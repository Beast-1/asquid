import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { INITIAL_DEMANDS } from './src/data/sikkimDemands.ts';
import {
  buildCustomerSteps,
  buildInitialManagedProperties,
  INITIAL_APPOINTMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CRM_LEADS,
  INITIAL_DEALS,
  INITIAL_ECOSYSTEM_USERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SUPPORT_TICKETS,
  inferListingType,
} from './src/data/ecosystemSeed.ts';
import {
  buildSessionCookieHeader,
  constantTimeEqualStrings,
  hashPassword,
  parseCookieValue,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './src/lib/authCrypto.ts';
import type { DemandItem, PropertyListing, WhatsAppInquiryRecord } from './src/types/property.ts';
import type {
  AppointmentRecord,
  AuditLogEntry,
  CrmEnquiryLead,
  CrmLeadStage,
  DealRecord,
  EcosystemUser,
  ListingWorkflowType,
  ManagedProperty,
  NotificationItem,
  OwnerLimitedVisitRequest,
  OwnerPropertySummary,
  SupportTicket,
  UserRole,
  WorkspaceBootstrapPayload,
} from './src/types/ecosystem.ts';

interface LocalD1Store {
  listings: ManagedProperty[];
  demands: DemandItem[];
  inquiries: WhatsAppInquiryRecord[];
  savedBySession: Record<string, string[]>;
  reports: Array<{ id: string; listingId: string; reason: string; details: string; createdAt: string }>;
  users: EcosystemUser[];
  leads: CrmEnquiryLead[];
  appointments: AppointmentRecord[];
  deals: DealRecord[];
  notifications: NotificationItem[];
  supportTickets: SupportTicket[];
  auditLogs: AuditLogEntry[];
  enquiryCounter: number;
  credentials?: Record<string, string>;
  tokenVersions?: Record<string, number>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'sikkim-d1.json');
const SESSION_SIGNING_SECRET =
  process.env.AUTH_TOKEN_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const authRateBuckets = new Map<string, number[]>();

function checkAuthRateLimit(
  key: string,
  maxAttempts = 12,
  windowMs = 15 * 60 * 1000
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const recent = (authRateBuckets.get(key) ?? []).filter((ts) => now - ts < windowMs);
  if (recent.length >= maxAttempts) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    authRateBuckets.set(key, recent);
    return { allowed: false, retryAfterSec };
  }
  recent.push(now);
  authRateBuckets.set(key, recent);
  if (authRateBuckets.size > 1000) {
    for (const [k, list] of authRateBuckets.entries()) {
      if (list.every((ts) => now - ts >= windowMs)) authRateBuckets.delete(k);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

function getClientIp(req: express.Request): string {
  const xf = String(req.header('x-forwarded-for') || '').split(',')[0].trim();
  return xf || req.ip || 'local';
}

function seedStore(): LocalD1Store {
  return {
    listings: buildInitialManagedProperties(),
    demands: INITIAL_DEMANDS,
    inquiries: [],
    savedBySession: {},
    reports: [],
    users: INITIAL_ECOSYSTEM_USERS,
    leads: INITIAL_CRM_LEADS,
    appointments: INITIAL_APPOINTMENTS,
    deals: INITIAL_DEALS,
    notifications: INITIAL_NOTIFICATIONS,
    supportTickets: INITIAL_SUPPORT_TICKETS,
    auditLogs: INITIAL_AUDIT_LOGS,
    enquiryCounter: 126,
    credentials: {},
    tokenVersions: {},
  };
}

function loadStore(): LocalD1Store {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = seedStore();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalD1Store>;
    const defaults = seedStore();

    const seedById = new Map(defaults.listings.map((item) => [item.id, item]));
    const existingListings = Array.isArray(parsed.listings) ? parsed.listings : [];
    const existingById = new Map(existingListings.map((item) => [item.id, item]));

    const mergedListings: ManagedProperty[] = defaults.listings.map((seed) => {
      const existing = existingById.get(seed.id);
      if (!existing) return seed;
      return {
        ...seed,
        ...existing,
        listingType: existing.listingType ?? seed.listingType,
        ownerId: existing.ownerId ?? seed.ownerId,
        approvalStatus: existing.approvalStatus ?? seed.approvalStatus,
        verification: existing.verification ?? seed.verification,
      };
    });

    for (const item of existingListings) {
      if (!seedById.has(item.id)) {
        mergedListings.push({
          ...item,
          listingType: item.listingType ?? inferListingType(item),
          ownerId: item.ownerId ?? 'usr-own-1',
          approvalStatus: item.approvalStatus ?? 'approved',
          verification: item.verification ?? {
            propertyId: item.id,
            ownerId: item.ownerId ?? 'usr-own-1',
            ownerKycStatus: 'verified',
            addressVerified: true,
            ownershipDocStatus: 'verified',
            docReference: 'Owner Submitted Record',
            verificationNotes: 'Seeded record',
          },
        });
      }
    }

    const parsedUsers = Array.isArray(parsed.users) ? parsed.users : [];
    const parsedUserMap = new Map(parsedUsers.map((u) => [u.id, u]));
    const defaultUserIds = new Set(defaults.users.map((u) => u.id));
    const mergedUsers: EcosystemUser[] = [
      ...defaults.users.map((seedUser) => {
        const existing = parsedUserMap.get(seedUser.id);
        if (!existing) return seedUser;
        return {
          ...seedUser,
          name: existing.name || seedUser.name,
          phone: existing.phone ?? seedUser.phone,
          town: existing.town ?? seedUser.town,
          title: existing.title ?? seedUser.title,
          kycStatus: existing.kycStatus ?? seedUser.kycStatus,
          active: existing.active ?? seedUser.active,
        };
      }),
      ...parsedUsers.filter((u) => !defaultUserIds.has(u.id)),
    ];

    const normalizedLeads = (parsed.leads && parsed.leads.length > 0 ? parsed.leads : defaults.leads).map((l) => {
      if (l.assignedAgentId === 'usr-sales-1' || l.assignedAgentName === 'Nima Sherpa' || l.assignedAgentName === 'Passang Lama') {
        const toGaurav = l.id === 'lead-123' || l.assignedAgentId === 'usr-admin-1';
        return {
          ...l,
          assignedAgentId: toGaurav ? 'usr-admin-1' : 'usr-ops-1',
          assignedAgentName: toGaurav ? 'Gaurav Timsina' : 'Darpan Dahal',
        };
      }
      return l;
    });

    return {
      listings: mergedListings,
      demands: parsed.demands && parsed.demands.length > 0 ? parsed.demands : defaults.demands,
      inquiries: parsed.inquiries ?? [],
      savedBySession: parsed.savedBySession ?? {},
      reports: parsed.reports ?? [],
      users: mergedUsers,
      leads: normalizedLeads,
      appointments:
        parsed.appointments && parsed.appointments.length > 0
          ? parsed.appointments
          : defaults.appointments,
      deals: parsed.deals && parsed.deals.length > 0 ? parsed.deals : defaults.deals,
      notifications:
        parsed.notifications && parsed.notifications.length > 0
          ? parsed.notifications
          : defaults.notifications,
      supportTickets:
        parsed.supportTickets && parsed.supportTickets.length > 0
          ? parsed.supportTickets
          : defaults.supportTickets,
      auditLogs:
        parsed.auditLogs && parsed.auditLogs.length > 0 ? parsed.auditLogs : defaults.auditLogs,
      enquiryCounter: typeof parsed.enquiryCounter === 'number' ? parsed.enquiryCounter : 126,
      credentials: parsed.credentials ?? {},
      tokenVersions: parsed.tokenVersions ?? {},
    };
  } catch {
    return seedStore();
  }
}

function saveStore(store: LocalD1Store): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function isHttpsRequest(req: express.Request): boolean {
  const xfProto = String(req.header('x-forwarded-proto') || '').toLowerCase();
  return req.secure || xfProto.includes('https');
}

function verifyCookieOriginOrHeader(req: express.Request): boolean {
  if (req.header('x-requested-with')) return true;
  const host = String(req.header('x-forwarded-host') || req.header('host') || '').split(',')[0].trim().toLowerCase();
  const origin = String(req.header('origin') || req.header('referer') || '').trim();
  if (!origin || !host) return false;
  try {
    return new URL(origin).host.toLowerCase() === host;
  } catch {
    return false;
  }
}

function extractSessionToken(req: express.Request): { token: string; viaCookie: boolean } {
  const authHeader = String(req.header('authorization') || '').trim();
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return { token: bearer, viaCookie: false };
  }
  const cookieToken = parseCookieValue(req.header('cookie'), 'asquid_session');
  if (cookieToken) return { token: cookieToken, viaCookie: true };
  return { token: '', viaCookie: false };
}

function getUserTokenVersion(store: LocalD1Store, userId: string): number {
  const v = store.tokenVersions?.[userId];
  return typeof v === 'number' && v >= 1 ? v : 1;
}

function bumpUserTokenVersion(store: LocalD1Store, userId: string): number {
  store.tokenVersions = store.tokenVersions ?? {};
  const next = getUserTokenVersion(store, userId) + 1;
  store.tokenVersions[userId] = next;
  return next;
}

async function resolveAuthenticatedActor(
  req: express.Request,
  store: LocalD1Store
): Promise<{ actor: EcosystemUser | null; viaCookie: boolean }> {
  const { token, viaCookie } = extractSessionToken(req);
  if (!token) return { actor: null, viaCookie: false };
  const payload = await verifySessionToken(token, SESSION_SIGNING_SECRET);
  if (!payload) return { actor: null, viaCookie };
  const user = store.users.find((u) => u.id === payload.uid && u.active !== false);
  if (!user) return { actor: null, viaCookie };
  const currentVersion = getUserTokenVersion(store, user.id);
  if ((payload.ver ?? 1) !== currentVersion) {
    return { actor: null, viaCookie };
  }
  return { actor: user, viaCookie };
}

function getAuthSetupState(store: LocalD1Store): {
  needsAdminSetup: boolean;
  passcodeConfigured: boolean;
} {
  const envPasscode = String(process.env.ADMIN_ACCESS_PASSCODE || '').trim();
  if (envPasscode.length > 0) {
    return { needsAdminSetup: false, passcodeConfigured: true };
  }
  const creds = store.credentials ?? {};
  const hasAnyAdminCred = store.users.some(
    (u) => (u.role === 'admin' || u.role === 'ops_manager') && Boolean(creds[u.id])
  );
  return { needsAdminSetup: !hasAnyAdminCred, passcodeConfigured: false };
}

interface AuthenticatedRequest extends express.Request {
  authActor?: EcosystemUser;
}

// Public API sanitizer: strictly removes private owner phone numbers & internal ops data
function sanitizeListingForPublic(item: ManagedProperty): PropertyListing {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    subtitle: item.subtitle,
    category: item.category,
    vertical: item.vertical,
    clusterId: item.clusterId,
    locality: item.locality,
    subLocality: item.subLocality,
    elevationFt: item.elevationFt,
    rate: item.rate,
    cadence: item.cadence,
    securityDeposit: item.securityDeposit,
    depositNote: item.depositNote,
    minimumStay: item.minimumStay,
    capacityLabel: item.capacityLabel,
    bedrooms: item.bedrooms,
    areaSqFt: item.areaSqFt,
    distanceTag: item.distanceTag,
    mealsIncluded: item.mealsIncluded,
    zeroBrokerage: item.zeroBrokerage,
    plotSizeLabel: item.plotSizeLabel,
    roadAccess: item.roadAccess,
    docsStatus: item.docsStatus,
    renovationPotential: item.renovationPotential,
    imageUrl: item.imageUrl,
    secondaryImages: item.secondaryImages,
    amenities: item.amenities,
    fiberSpeedMbps: item.fiberSpeedMbps,
    trustBadges: item.trustBadges,
    host: {
      ...item.host,
      whatsappNumber: '', // Redacted: customers enquire via Asquid Operations CRM
    },
    houseRules: item.houseRules,
    permitNote: item.permitNote,
    transitDistance: item.transitDistance,
    description: item.description,
    latitude: item.latitude,
    longitude: item.longitude,
    status: item.status,
    featured: item.featured,
    createdAt: item.createdAt,
  };
}

// Customer sanitizer: strips internal CRM timeline, owner private phone/name, and internal notes
function sanitizeLeadForCustomer(lead: CrmEnquiryLead): CrmEnquiryLead {
  return {
    id: lead.id,
    enquiryCode: lead.enquiryCode,
    createdAt: lead.createdAt,
    updatedAt: lead.updatedAt,
    propertyId: lead.propertyId,
    propertyTitle: lead.propertyTitle,
    locality: lead.locality,
    clusterId: lead.clusterId,
    listingType: lead.listingType,
    inquiryType: lead.inquiryType,
    preferredDate: lead.preferredDate,
    durationLabel: lead.durationLabel,
    guestsCount: lead.guestsCount,
    customerNotes: lead.customerNotes,
    stage: lead.stage,
    assignedAgentId: lead.assignedAgentId,
    assignedAgentName: lead.assignedAgentName,
    matchedPropertyIds: lead.matchedPropertyIds,
    customerId: lead.customerId,
    customerName: lead.customerName,
    ownerId: '',
    customerSteps: buildCustomerSteps(lead.stage),
  };
}

function sanitizeAppointmentForCustomer(apt: AppointmentRecord): AppointmentRecord {
  return {
    id: apt.id,
    leadId: apt.leadId,
    enquiryCode: apt.enquiryCode,
    propertyId: apt.propertyId,
    propertyTitle: apt.propertyTitle,
    locality: apt.locality,
    proposedDate: apt.proposedDate,
    proposedSlot: apt.proposedSlot,
    status: apt.status,
    ownerNote: apt.ownerNote,
    customerId: apt.customerId,
  };
}

function appendAudit(
  store: LocalD1Store,
  actor: EcosystemUser,
  action: string,
  targetId: string,
  details: string
) {
  store.auditLogs.unshift({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action,
    targetId,
    details,
  });
}

function pushNotification(
  store: LocalD1Store,
  userId: string,
  title: string,
  body: string,
  category: NotificationItem['category']
) {
  store.notifications.unshift({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId,
    title,
    body,
    createdAt: new Date().toISOString(),
    read: false,
    category,
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, engine: 'cloudflare-d1-local-bridge' });
  });

  // ── Authentication & Session Endpoints ──

  app.get('/api/auth/me', async (req, res) => {
    const store = loadStore();
    const { actor } = await resolveAuthenticatedActor(req, store);
    const { needsAdminSetup, passcodeConfigured } = getAuthSetupState(store);
    const teamMembers = needsAdminSetup
      ? store.users
          .filter((u) => u.role === 'admin' || u.role === 'ops_manager')
          .map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role,
            title: u.title,
          }))
      : undefined;
    res.json({
      authenticated: Boolean(actor),
      user: actor,
      needsAdminSetup,
      passcodeConfigured,
      teamMembers,
    });
  });

  app.post('/api/auth/register', async (req, res) => {
    const rate = checkAuthRateLimit(`register:${getClientIp(req)}`, 8, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({ error: 'Too many registration attempts. Please try again shortly.' });
      return;
    }
    const store = loadStore();
    const body = req.body as {
      name?: string;
      email?: string;
      phone?: string;
      town?: string;
      role?: string;
      password?: string;
    };

    const role = body.role === 'owner' ? 'owner' : body.role === 'customer' ? 'customer' : null;
    if (!role) {
      res.status(400).json({ error: 'Account type must be Customer or Property Owner.' });
      return;
    }

    const name = String(body.name || '').trim().slice(0, 80);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 120);
    const phone = String(body.phone || '').trim().slice(0, 24);
    const town = String(body.town || 'Gangtok, Sikkim').trim().slice(0, 80);
    const password = String(body.password || '');

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      res.status(400).json({ error: 'Please enter a valid phone or WhatsApp number.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }

    const duplicate = store.users.find((u) => u.email.toLowerCase() === email);
    if (duplicate) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const newUser: EcosystemUser = {
      id: `usr-${role === 'owner' ? 'own' : 'cust'}-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      phone,
      role,
      town,
      title: role === 'owner' ? 'Property Owner & Host' : 'Verified Member',
      kycStatus: role === 'owner' ? 'pending' : 'verified',
      active: true,
    };

    const passwordHash = await hashPassword(password);
    store.users.push(newUser);
    store.credentials = store.credentials ?? {};
    store.credentials[newUser.id] = passwordHash;
    store.tokenVersions = store.tokenVersions ?? {};
    store.tokenVersions[newUser.id] = 1;
    pushNotification(
      store,
      newUser.id,
      `Welcome to Azure Squid · ${newUser.name}`,
      role === 'owner'
        ? 'Your owner workspace is ready. Submit a property listing to begin verification.'
        : 'Your workspace is ready. Shortlist properties, submit enquiries, and track visits.',
      'system'
    );
    appendAudit(store, newUser, 'REGISTER_ACCOUNT', newUser.id, `Registered ${role} account (${email})`);
    saveStore(store);

    const token = await signSessionToken(newUser, SESSION_SIGNING_SECRET, 1);
    res.setHeader('Set-Cookie', buildSessionCookieHeader(token, isHttpsRequest(req)));
    res.status(201).json({ token, user: newUser });
  });

  app.post('/api/auth/login', async (req, res) => {
    const body = req.body as {
      email?: string;
      password?: string;
      passcode?: string;
    };
    const email = String(body.email || '').trim().toLowerCase();
    const rate = checkAuthRateLimit(`login:${getClientIp(req)}:${email}`, 12, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait a few minutes and try again.' });
      return;
    }

    const store = loadStore();
    const password = String(body.password || '');
    const passcode = String(body.passcode || '');

    if (!email || (!password && !passcode)) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = store.users.find((u) => u.email.toLowerCase() === email && u.active !== false);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const creds = store.credentials ?? {};
    const storedHash = creds[user.id] || '';
    const envPasscode = String(process.env.ADMIN_ACCESS_PASSCODE || '').trim();
    const isOps = user.role === 'admin' || user.role === 'ops_manager';

    let valid = false;
    if (isOps && envPasscode.length > 0 && passcode) {
      valid = constantTimeEqualStrings(passcode, envPasscode);
    } else if (isOps && envPasscode.length > 0 && password && constantTimeEqualStrings(password, envPasscode)) {
      valid = true;
    }
    if (!valid && storedHash && password) {
      valid = await verifyPassword(password, storedHash);
    }

    if (!valid) {
      res.status(401).json({
        error:
          isOps && !storedHash && !envPasscode
            ? 'Operations account has not been claimed yet. Complete Initial Team Setup first.'
            : 'Invalid email or password.',
      });
      return;
    }

    const ver = getUserTokenVersion(store, user.id);
    const token = await signSessionToken(user, SESSION_SIGNING_SECRET, ver);
    res.setHeader('Set-Cookie', buildSessionCookieHeader(token, isHttpsRequest(req)));
    res.json({ token, user });
  });

  app.post('/api/auth/claim-admin', async (req, res) => {
    const rate = checkAuthRateLimit(`claim:${getClientIp(req)}`, 10, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({ error: 'Too many setup attempts. Please wait a few minutes.' });
      return;
    }
    const store = loadStore();
    const { needsAdminSetup, passcodeConfigured } = getAuthSetupState(store);
    if (passcodeConfigured) {
      res.status(409).json({
        error: 'Operations sign-in is configured via environment passcode. Use Team Sign In.',
      });
      return;
    }
    if (!needsAdminSetup) {
      res.status(409).json({
        error: 'Initial team setup is already locked. Please sign in with your password.',
      });
      return;
    }

    const body = req.body as {
      userId?: string;
      password?: string;
      partnerPassword?: string;
    };
    const userId = String(body.userId || '').trim();
    const password = String(body.password || '');
    const partnerPassword = String(body.partnerPassword || '');

    const target = store.users.find(
      (u) => u.id === userId && (u.role === 'admin' || u.role === 'ops_manager')
    );
    if (!target) {
      res.status(400).json({ error: 'Select a valid operations lead account.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }
    if (partnerPassword && partnerPassword.length < 8) {
      res.status(400).json({ error: 'Co-lead password must be at least 8 characters if provided.' });
      return;
    }

    store.credentials = store.credentials ?? {};
    store.credentials[target.id] = await hashPassword(password);
    store.tokenVersions = store.tokenVersions ?? {};
    store.tokenVersions[target.id] = 1;

    if (partnerPassword) {
      const peer = store.users.find(
        (u) => u.id !== target.id && (u.role === 'admin' || u.role === 'ops_manager')
      );
      if (peer) {
        store.credentials[peer.id] = await hashPassword(partnerPassword);
        store.tokenVersions[peer.id] = 1;
      }
    }

    appendAudit(store, target, 'CLAIM_ADMIN_ACCESS', target.id, 'Completed one-time initial operations setup');
    saveStore(store);

    const token = await signSessionToken(target, SESSION_SIGNING_SECRET, 1);
    res.setHeader('Set-Cookie', buildSessionCookieHeader(token, isHttpsRequest(req)));
    res.status(201).json({ token, user: target });
  });

  app.post('/api/auth/logout', (req, res) => {
    const { viaCookie } = extractSessionToken(req);
    if (viaCookie && !verifyCookieOriginOrHeader(req)) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
    res.setHeader('Set-Cookie', buildSessionCookieHeader('', isHttpsRequest(req), true));
    res.json({ ok: true });
  });

  app.post('/api/auth/change-password', async (req, res) => {
    const store = loadStore();
    const { actor, viaCookie } = await resolveAuthenticatedActor(req, store);
    if (!actor) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (viaCookie && !verifyCookieOriginOrHeader(req)) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
    const rate = checkAuthRateLimit(`pwd:${actor.id}`, 8, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({ error: 'Too many password change attempts. Please wait a few minutes.' });
      return;
    }

    const body = req.body as { currentPassword?: string; newPassword?: string };
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');

    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters.' });
      return;
    }

    const storedHash = store.credentials?.[actor.id] || '';
    const envPasscode = String(process.env.ADMIN_ACCESS_PASSCODE || '').trim();
    const isOps = actor.role === 'admin' || actor.role === 'ops_manager';

    let verifiedCurrent = false;
    if (storedHash && currentPassword) {
      verifiedCurrent = await verifyPassword(currentPassword, storedHash);
    }
    if (!verifiedCurrent && isOps && envPasscode.length > 0 && currentPassword) {
      verifiedCurrent = constantTimeEqualStrings(currentPassword, envPasscode);
    }
    if (!verifiedCurrent) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    store.credentials = store.credentials ?? {};
    store.credentials[actor.id] = await hashPassword(newPassword);
    const nextVersion = bumpUserTokenVersion(store, actor.id);
    appendAudit(store, actor, 'CHANGE_PASSWORD', actor.id, 'Updated account password and rotated active sessions');
    saveStore(store);

    const token = await signSessionToken(actor, SESSION_SIGNING_SECRET, nextVersion);
    res.setHeader('Set-Cookie', buildSessionCookieHeader(token, isHttpsRequest(req)));
    res.json({ token, user: actor });
  });

  app.patch('/api/auth/profile', async (req, res) => {
    const store = loadStore();
    const { actor, viaCookie } = await resolveAuthenticatedActor(req, store);
    if (!actor) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (viaCookie && !verifyCookieOriginOrHeader(req)) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
    const body = req.body as {
      name?: string;
      phone?: string;
      town?: string;
      title?: string;
    };
    const user = store.users.find((u) => u.id === actor.id);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    if (body.name && body.name.trim().length >= 2) user.name = body.name.trim().slice(0, 80);
    if (body.phone && body.phone.trim().length >= 7) user.phone = body.phone.trim().slice(0, 24);
    if (body.town && body.town.trim().length >= 2) user.town = body.town.trim().slice(0, 80);
    if (body.title !== undefined) user.title = body.title.trim().slice(0, 80);
    saveStore(store);
    res.json({ user });
  });

  // ── Public Marketplace Routes (Only approved + active listings, PII stripped) ──

  app.get('/api/listings', (req, res) => {
    const store = loadStore();
    const category = String(req.query.category || 'all');
    const cluster = String(req.query.cluster || 'all');
    const locality = String(req.query.locality || 'all');
    const cadence = String(req.query.cadence || 'all');
    const q = String(req.query.q || '').trim().toLowerCase();

    const items = store.listings
      .filter((item) => {
        if (item.status !== 'Active' || item.approvalStatus !== 'approved') return false;
        if (category !== 'all' && item.category !== category) return false;
        if (cluster !== 'all' && item.clusterId !== cluster) return false;
        if (locality !== 'all' && item.locality.toLowerCase() !== locality.toLowerCase()) return false;
        if (cadence !== 'all' && item.cadence !== cadence) return false;
        if (q) {
          const haystack = [
            item.title,
            item.subtitle,
            item.locality,
            item.subLocality ?? '',
            item.host.headline,
            item.distanceTag ?? '',
            item.plotSizeLabel ?? '',
            item.roadAccess ?? '',
            item.docsStatus ?? '',
            item.description,
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .map(sanitizeListingForPublic);

    res.json({ items });
  });

  app.get('/api/listings/:id', (req, res) => {
    const store = loadStore();
    const id = req.params.id;
    const item = store.listings.find((l) => l.id === id || l.slug === id);
    if (!item || item.approvalStatus !== 'approved') {
      res.status(404).json({ error: 'Listing not found' });
      return;
    }
    const similar = store.listings
      .filter(
        (l) =>
          l.id !== item.id &&
          l.status === 'Active' &&
          l.approvalStatus === 'approved' &&
          (l.clusterId === item.clusterId || l.category === item.category)
      )
      .slice(0, 6)
      .map(sanitizeListingForPublic);
    res.json({ item: sanitizeListingForPublic(item), similar });
  });

  app.get('/api/places', (_req, res) => {
    const store = loadStore();
    const grouped = new Map<
      string,
      { locality: string; clusterId: string; category: string; cadence: string; count: number }
    >();
    for (const l of store.listings) {
      if (l.status !== 'Active' || l.approvalStatus !== 'approved') continue;
      const key = `${l.locality}::${l.clusterId}::${l.category}::${l.cadence}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        grouped.set(key, {
          locality: l.locality,
          clusterId: l.clusterId,
          category: l.category,
          cadence: l.cadence,
          count: 1,
        });
      }
    }
    res.json({ places: [...grouped.values()] });
  });

  app.get('/api/demands', (req, res) => {
    const store = loadStore();
    const category = String(req.query.category || 'all');
    const sessionKey = String(req.query.sessionKey || '');

    const demands = store.demands
      .filter((d) => d.status === 'open' && (category === 'all' || d.category === category))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((d) => ({
        ...d,
        whatsappNumber: undefined, // Redacted from public listing; coordinated via Asquid Ops
        sessionKey: sessionKey && d.sessionKey === sessionKey ? d.sessionKey : undefined,
      }));

    res.json({ demands });
  });

  app.post('/api/demands', (req, res) => {
    const store = loadStore();
    const body = req.body as Partial<DemandItem>;
    if (!body.place || String(body.place).trim().length < 2) {
      res.status(400).json({ error: 'Please specify a Sikkim locality.' });
      return;
    }
    const newDemand: DemandItem = {
      id: `dem-${crypto.randomUUID().slice(0, 8)}`,
      sessionKey: String(body.sessionKey || 'anon'),
      posterName: String(body.posterName || 'Guest').slice(0, 60),
      whatsappNumber: String(body.whatsappNumber || '').replace(/\D/g, '').slice(0, 15),
      category: body.category || 'homestay',
      clusterId: body.clusterId || 'east-sikkim',
      place: String(body.place).trim().slice(0, 80),
      minBudget: body.minBudget != null ? Number(body.minBudget) : null,
      maxBudget: body.maxBudget != null ? Number(body.maxBudget) : null,
      cadence: body.cadence === 'night' ? 'night' : body.cadence === 'sale' ? 'sale' : 'month',
      bedrooms: body.bedrooms != null ? Number(body.bedrooms) : null,
      note: String(body.note || '').trim().slice(0, 320),
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    store.demands.unshift(newDemand);
    saveStore(store);
    res.status(201).json({ demand: { ...newDemand, whatsappNumber: undefined } });
  });

  app.patch('/api/demands/:id', (req, res) => {
    const store = loadStore();
    const id = req.params.id;
    const { status, sessionKey } = req.body as { status?: string; sessionKey?: string };
    const idx = store.demands.findIndex((d) => d.id === id && d.sessionKey === sessionKey);
    if (idx === -1) {
      res.status(404).json({ error: 'Requirement not found' });
      return;
    }
    store.demands[idx].status = status === 'fulfilled' ? 'fulfilled' : 'closed';
    saveStore(store);
    res.json({ ok: true });
  });

  app.get('/api/saved', (req, res) => {
    const store = loadStore();
    const sessionKey = String(req.query.sessionKey || '');
    res.json({ ids: sessionKey ? store.savedBySession[sessionKey] ?? [] : [] });
  });

  app.post('/api/saved/toggle', (req, res) => {
    const store = loadStore();
    const { sessionKey, listingId } = req.body as { sessionKey?: string; listingId?: string };
    if (!sessionKey || !listingId) {
      res.status(400).json({ error: 'Missing sessionKey or listingId' });
      return;
    }
    const current = store.savedBySession[sessionKey] ?? [];
    const exists = current.includes(listingId);
    const next = exists ? current.filter((id) => id !== listingId) : [listingId, ...current];
    store.savedBySession[sessionKey] = next;
    saveStore(store);
    res.json({ saved: !exists, ids: next });
  });

  app.post('/api/reports', (req, res) => {
    const store = loadStore();
    const { listingId, reason, details } = req.body as {
      listingId?: string;
      reason?: string;
      details?: string;
    };
    const report = {
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      listingId: String(listingId || ''),
      reason: String(reason || 'Other'),
      details: String(details || '').slice(0, 400),
      createdAt: new Date().toISOString(),
    };
    store.reports.unshift(report);
    saveStore(store);
    res.status(201).json({ ok: true, id: report.id });
  });

  // ── Central Managed Enquiry Submission ("Enquire Now" -> Asquid CRM) ──

  function createCrmEnquiryFromRequest(
    store: LocalD1Store,
    actor: EcosystemUser,
    body: {
      listingId?: string;
      guestName?: string;
      guestWhatsapp?: string;
      inquiryType?: string;
      checkInDate?: string;
      durationLabel?: string;
      guestsCount?: number;
      notes?: string;
    }
  ): { lead: CrmEnquiryLead; error?: string } {
    const property = store.listings.find((l) => l.id === body.listingId || l.slug === body.listingId);
    if (!property) {
      return { lead: null as unknown as CrmEnquiryLead, error: 'Selected property could not be found.' };
    }

    store.enquiryCounter += 1;
    const padded = String(store.enquiryCounter).padStart(5, '0');
    const enquiryCode = `ASQ-2026-${padded}`;
    const owner = store.users.find((u) => u.id === property.ownerId);
    const defaultAgent =
      store.users.find((u) => u.role === 'ops_manager') ??
      store.users.find((u) => u.role === 'admin');
    const now = new Date().toISOString();

    const customerId = actor.role === 'customer' ? actor.id : 'usr-cust-1';
    const customerName = String(body.guestName || actor.name || 'Guest').slice(0, 80);
    const customerPhone = String(body.guestWhatsapp || actor.phone || '').slice(0, 24);

    const lead: CrmEnquiryLead = {
      id: `lead-${crypto.randomUUID().slice(0, 8)}`,
      enquiryCode,
      createdAt: now,
      updatedAt: now,
      propertyId: property.id,
      propertyTitle: property.title,
      locality: property.locality,
      clusterId: property.clusterId,
      listingType: property.listingType,
      inquiryType: String(body.inquiryType || 'Managed Enquiry'),
      preferredDate: String(body.checkInDate || ''),
      durationLabel: String(body.durationLabel || property.minimumStay || 'Flexible'),
      guestsCount: Number(body.guestsCount || 1),
      customerNotes: String(body.notes || '').slice(0, 400),
      stage: 'enquiry_received',
      followUpDueAt: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
      assignedAgentId: defaultAgent?.id,
      assignedAgentName: defaultAgent?.name,
      matchedPropertyIds: [property.id],
      customerId,
      customerName,
      customerPhone,
      customerEmail: actor.role === 'customer' ? actor.email : 'guest@azuresquid.demo',
      ownerId: property.ownerId,
      ownerName: owner?.name || property.host.name,
      ownerPhone: owner?.phone || property.host.whatsappNumber,
      internalTimeline: [
        {
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          timestamp: now,
          actorId: customerId,
          actorName: customerName,
          actorRole: 'customer',
          kind: 'status_change',
          summary: `Submitted ${enquiryCode} for ${property.title}. Routed to Asquid Operations CRM.`,
          internalOnly: false,
        },
        ...(defaultAgent
          ? [
              {
                id: `act-${crypto.randomUUID().slice(0, 8)}`,
                timestamp: now,
                actorId: 'usr-ops-1',
                actorName: 'Asquid Auto-Router',
                actorRole: 'ops_manager' as UserRole,
                kind: 'assignment' as const,
                summary: `Auto-queued to ${defaultAgent.name} (${defaultAgent.title}).`,
                internalOnly: true,
              },
            ]
          : []),
      ],
      customerSteps: buildCustomerSteps('enquiry_received'),
    };

    store.leads.unshift(lead);
    pushNotification(
      store,
      customerId,
      `Enquiry received · ${enquiryCode}`,
      `Your enquiry for ${property.title} is now in Asquid Operations. An advisor will contact you shortly.`,
      'enquiry'
    );
    pushNotification(
      store,
      property.ownerId,
      `New enquiry logged for ${property.title}`,
      `Asquid Operations received a new buyer/tenant enquiry and is qualifying requirements before scheduling a visit.`,
      'enquiry'
    );
    if (defaultAgent) {
      pushNotification(
        store,
        defaultAgent.id,
        `New Lead Assigned · ${enquiryCode}`,
        `${customerName} enquired on ${property.title} (${property.locality}).`,
        'enquiry'
      );
    }
    appendAudit(store, actor, 'CREATE_ENQUIRY', enquiryCode, `Created CRM lead ${enquiryCode} for ${property.id}`);
    saveStore(store);

    return { lead };
  }

  app.post('/api/enquiries', async (req, res) => {
    const store = loadStore();
    const { actor: authedActor } = await resolveAuthenticatedActor(req, store);
    const guestActor: EcosystemUser = authedActor ?? {
      id: 'guest-public',
      name: String((req.body as Record<string, unknown>)?.guestName || 'Marketplace Visitor').slice(0, 80),
      email: 'guest@azuresquid.in',
      phone: '',
      role: 'customer',
      town: 'Sikkim',
      title: 'Visitor',
      active: true,
    };
    const body = req.body as Record<string, unknown>;
    if (!body.listingId || !body.guestName || String(body.guestName).trim().length < 2) {
      res.status(400).json({ error: 'Property and your name are required.' });
      return;
    }
    const { lead, error } = createCrmEnquiryFromRequest(store, guestActor, {
      listingId: String(body.listingId),
      guestName: String(body.guestName),
      guestWhatsapp: String(body.guestWhatsapp || ''),
      inquiryType: String(body.inquiryType || 'Managed Enquiry'),
      checkInDate: String(body.checkInDate || ''),
      durationLabel: String(body.durationLabel || ''),
      guestsCount: Number(body.guestsCount || 1),
      notes: String(body.notes || ''),
    });
    if (error) {
      res.status(404).json({ error });
      return;
    }
    res.status(201).json({ lead: sanitizeLeadForCustomer(lead) });
  });

  // Legacy endpoint alias routes cleanly into CRM leads too
  app.post('/api/inquiries', async (req, res) => {
    const store = loadStore();
    const { actor: authedActor } = await resolveAuthenticatedActor(req, store);
    const body = req.body as Partial<WhatsAppInquiryRecord>;
    if (!body.listingId || !body.guestName) {
      res.status(400).json({ error: 'Listing ID and guest name are required.' });
      return;
    }
    const guestActor: EcosystemUser = authedActor ?? {
      id: 'guest-public',
      name: String(body.guestName || 'Marketplace Visitor').slice(0, 80),
      email: 'guest@azuresquid.in',
      phone: '',
      role: 'customer',
      town: 'Sikkim',
      title: 'Visitor',
      active: true,
    };
    const { lead, error } = createCrmEnquiryFromRequest(store, guestActor, body);
    if (error) {
      res.status(404).json({ error });
      return;
    }
    res.status(201).json({ inquiry: { id: lead.id, enquiryCode: lead.enquiryCode, createdAt: lead.createdAt }, lead: sanitizeLeadForCustomer(lead) });
  });

  // ── Role-Scoped Workspace Auth Guard & Bootstrap ──

  app.use('/api/workspace', async (req: AuthenticatedRequest, res, next) => {
    const store = loadStore();
    const { actor, viaCookie } = await resolveAuthenticatedActor(req, store);
    if (!actor) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    if (
      viaCookie &&
      !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase()) &&
      !verifyCookieOriginOrHeader(req)
    ) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
    req.authActor = actor;
    next();
  });

  app.get('/api/workspace/bootstrap', (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const actor = req.authActor!;
    const sessionKey = String(req.query.sessionKey || '');
    const savedIds = sessionKey ? store.savedBySession[sessionKey] ?? [] : [];

    const notifications = store.notifications.filter((n) => n.userId === actor.id);
    const supportTickets =
      actor.role === 'admin' || actor.role === 'ops_manager'
        ? store.supportTickets
        : store.supportTickets.filter((t) => t.userId === actor.id);

    const visibleTeamList =
      actor.role === 'admin' || actor.role === 'ops_manager'
        ? store.users.filter((u) => u.role === 'admin' || u.role === 'ops_manager')
        : [actor];

    const payload: WorkspaceBootstrapPayload = {
      actor,
      availableDemoUsers: visibleTeamList,
      notifications,
      supportTickets,
    };

    if (actor.role === 'customer') {
      const customerLeads = store.leads
        .filter((l) => l.customerId === actor.id)
        .map(sanitizeLeadForCustomer);
      const customerApts = store.appointments
        .filter((a) => a.customerId === actor.id)
        .map(sanitizeAppointmentForCustomer);
      const recommended = store.listings
        .filter((l) => l.status === 'Active' && l.approvalStatus === 'approved')
        .slice(0, 6)
        .map(sanitizeListingForPublic);

      payload.customerData = {
        enquiries: customerLeads,
        appointments: customerApts,
        recommendedProperties: recommended,
        savedIds,
      };
    } else if (actor.role === 'owner') {
      const ownerProperties = store.listings.filter((l) => l.ownerId === actor.id);
      const propSummaries: OwnerPropertySummary[] = ownerProperties.map((prop) => {
        const aggEnquiries = store.leads.filter((l) => l.propertyId === prop.id).length;
        const upcomingVisits = store.appointments.filter(
          (a) =>
            a.propertyId === prop.id &&
            (a.status === 'pending_owner' || a.status === 'confirmed')
        ).length;
        return {
          property: {
            ...prop,
            verification: {
              ...prop.verification,
            },
          },
          aggregateEnquiriesCount: aggEnquiries,
          upcomingVisitsCount: upcomingVisits,
        };
      });

      const ownerPropIds = new Set(ownerProperties.map((p) => p.id));
      // Strictly strip customerName & customerPhone from owner visit requests!
      const visitRequests: OwnerLimitedVisitRequest[] = store.appointments
        .filter((a) => ownerPropIds.has(a.propertyId))
        .map((a) => ({
          id: a.id,
          enquiryCode: a.enquiryCode,
          propertyId: a.propertyId,
          propertyTitle: a.propertyTitle,
          locality: a.locality,
          proposedDate: a.proposedDate,
          proposedSlot: a.proposedSlot,
          status: a.status,
          ownerNote: a.ownerNote,
        }));

      payload.ownerData = {
        properties: propSummaries,
        visitRequests,
        metrics: {
          totalSubmitted: ownerProperties.length,
          activeCount: ownerProperties.filter(
            (p) => p.approvalStatus === 'approved' && p.status === 'Active'
          ).length,
          pendingVerificationCount: ownerProperties.filter(
            (p) =>
              p.approvalStatus === 'pending_verification' ||
              p.approvalStatus === 'pending_admin_approval' ||
              p.approvalStatus === 'changes_requested'
          ).length,
          inactiveOrClosedCount: ownerProperties.filter(
            (p) =>
              p.status !== 'Active' ||
              p.approvalStatus === 'rented_or_sold' ||
              p.approvalStatus === 'suspended' ||
              p.approvalStatus === 'rejected'
          ).length,
          totalEnquiriesAggregate: propSummaries.reduce(
            (acc, p) => acc + p.aggregateEnquiriesCount,
            0
          ),
          upcomingVisitsCount: visitRequests.filter(
            (v) => v.status === 'pending_owner' || v.status === 'confirmed'
          ).length,
        },
      };
    } else if (actor.role === 'verification_agent') {
      // Verification Agent: properties + verification records ONLY. No customer phone/conversations or commission financials!
      payload.opsData = {
        properties: store.listings,
        verifications: store.listings.map((l) => l.verification),
        leads: [],
        appointments: [],
        agents: [],
        owners: store.users.filter((u) => u.role === 'owner'),
      };
    } else if (actor.role === 'sales_agent') {
      // Sales Agent: assigned & new leads + appointments + approved properties for matching. No staff config or revenue reports.
      const visibleLeads = store.leads.filter(
        (l) => !l.assignedAgentId || l.assignedAgentId === actor.id
      );
      const visibleLeadIds = new Set(visibleLeads.map((l) => l.id));
      payload.opsData = {
        properties: store.listings,
        verifications: [],
        leads: visibleLeads,
        appointments: store.appointments.filter((a) => visibleLeadIds.has(a.leadId)),
        agents: store.users.filter((u) => u.role === 'sales_agent'),
        deals: store.deals.filter((d) => visibleLeadIds.has(d.leadId)),
      };
    } else if (actor.role === 'ops_manager') {
      const twoPersonTeam = store.users.filter(
        (u) => u.role === 'admin' || u.role === 'ops_manager'
      );
      payload.opsData = {
        properties: store.listings,
        verifications: store.listings.map((l) => l.verification),
        leads: store.leads,
        appointments: store.appointments,
        agents: twoPersonTeam,
        customers: store.users.filter((u) => u.role === 'customer'),
        owners: store.users.filter((u) => u.role === 'owner'),
        deals: store.deals,
        auditLogs: store.auditLogs.slice(0, 60),
        reports: store.reports,
        allUsers: twoPersonTeam,
      };
    } else if (actor.role === 'admin') {
      const twoPersonTeam = store.users.filter(
        (u) => u.role === 'admin' || u.role === 'ops_manager'
      );
      payload.opsData = {
        properties: store.listings,
        verifications: store.listings.map((l) => l.verification),
        leads: store.leads,
        appointments: store.appointments,
        agents: twoPersonTeam,
        customers: store.users.filter((u) => u.role === 'customer'),
        owners: store.users.filter((u) => u.role === 'owner'),
        deals: store.deals,
        auditLogs: store.auditLogs,
        reports: store.reports,
        allUsers: store.users,
      };
    }

    res.json(payload);
  });

  // ── Owner Endpoints (Inventory submission, PG beds, edit/status requests) ──

  app.post('/api/workspace/properties/submit', (req, res) => {
    const store = loadStore();
    const actor = (req as AuthenticatedRequest).authActor!;
    if (!['owner', 'admin', 'sales_agent'].includes(actor.role)) {
      res.status(403).json({ error: 'Only property owners or authorized staff can submit listings.' });
      return;
    }

    const body = req.body as {
      title?: string;
      locality?: string;
      clusterId?: ManagedProperty['clusterId'];
      listingType?: ListingWorkflowType;
      rate?: number;
      securityDeposit?: number;
      capacityLabel?: string;
      description?: string;
      pgRoomType?: string;
      pgTotalBeds?: number;
      pgFoodIncluded?: boolean;
      pgGenderPreference?: 'Co-living' | 'Boys' | 'Girls';
      rentalFurnishing?: 'Fully Furnished' | 'Semi-Furnished' | 'Unfurnished';
      saleOwnershipType?: 'Freehold' | 'Sikkim Subject / Parja' | 'Leasehold';
      plotSizeLabel?: string;
      docReference?: string;
    };

    if (!body.title || String(body.title).trim().length < 4 || !body.rate) {
      res.status(400).json({ error: 'Title and monthly/nightly/sale price are required.' });
      return;
    }

    const listingType: ListingWorkflowType = body.listingType || 'rental';
    const category: PropertyListing['category'] =
      listingType === 'pg'
        ? 'pg'
        : listingType === 'sale'
        ? 'plot'
        : listingType === 'stay'
        ? 'homestay'
        : 'residential';
    const cadence: PropertyListing['cadence'] =
      listingType === 'sale' ? 'sale' : listingType === 'stay' ? 'night' : 'month';

    const ownerId = actor.role === 'owner' ? actor.id : 'usr-own-1';
    const newId = `prop-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    const newProperty: ManagedProperty = {
      id: newId,
      slug: newId,
      title: String(body.title).trim().slice(0, 100),
      subtitle: `${body.locality || 'Gangtok'} · Submitted by ${actor.name} · Pending Asquid Verification`,
      category,
      vertical: listingType === 'stay' ? 'stays' : listingType === 'sale' ? 'sale' : 'monthly',
      clusterId: body.clusterId || 'east-sikkim',
      locality: String(body.locality || 'Gangtok').trim(),
      elevationFt: 5400,
      rate: Number(body.rate),
      cadence,
      securityDeposit: Number(body.securityDeposit || 0),
      depositNote:
        cadence === 'sale'
          ? 'Title verification in progress'
          : Number(body.securityDeposit || 0) > 0
          ? `₹${Number(body.securityDeposit).toLocaleString('en-IN')} refundable deposit`
          : 'Zero security deposit',
      minimumStay: cadence === 'night' ? '2 nights' : cadence === 'sale' ? 'Immediate transfer' : '6 months',
      capacityLabel: String(body.capacityLabel || (listingType === 'pg' ? 'Shared & Private Beds' : '2 BHK')).slice(0, 60),
      imageUrl: store.listings[0].imageUrl,
      secondaryImages: store.listings[0].secondaryImages,
      amenities: ['Mountain View', 'High-Speed Fiber Wifi'],
      trustBadges: ['Verified Local Host'],
      host: {
        name: actor.name,
        town: actor.town,
        headline: `Hosted by ${actor.name}`,
        isSuperhost: false,
        yearsHosting: 1,
        languages: ['English', 'Hindi', 'Nepali'],
        whatsappNumber: actor.phone,
        bio: 'Onboarded via Asquid Owner Portal.',
        responseTime: 'Coordinated by Asquid Operations',
      },
      houseRules: ['Verification pending with Asquid field team'],
      transitDistance: `${body.locality || 'Gangtok'} access`,
      description: String(body.description || 'Submitted through Property Owner Dashboard for verification.').slice(0, 500),
      latitude: 27.3314,
      longitude: 88.6138,
      status: 'Seasonal Pause',
      createdAt: now,
      listingType,
      ownerId,
      approvalStatus: 'pending_verification',
      verification: {
        propertyId: newId,
        ownerId,
        ownerKycStatus: actor.kycStatus || 'verified',
        addressVerified: false,
        ownershipDocStatus: 'pending',
        docReference: String(body.docReference || 'Submitted via Owner Portal'),
        verificationNotes: 'Newly submitted listing awaiting verification agent review.',
      },
      ...(listingType === 'pg'
        ? {
            pgDetails: {
              roomType: String(body.pgRoomType || 'Twin Sharing'),
              totalBeds: Number(body.pgTotalBeds || 8),
              occupiedBeds: 0,
              foodIncluded: Boolean(body.pgFoodIncluded),
              genderPreference: body.pgGenderPreference || 'Co-living',
              occupancyMode: 'Single / Twin',
            },
          }
        : {}),
      ...(listingType === 'rental'
        ? {
            rentalDetails: {
              furnishing: body.rentalFurnishing || 'Semi-Furnished',
              leaseDuration: '11 months',
              depositMonths: 1,
            },
          }
        : {}),
      ...(listingType === 'sale'
        ? {
            saleDetails: {
              ownershipType: body.saleOwnershipType || 'Sikkim Subject / Parja',
              areaSqFt: 2400,
              plotSizeLabel: String(body.plotSizeLabel || '4 Decimals'),
              propertyStatus: 'Available',
            },
          }
        : {}),
    };

    store.listings.unshift(newProperty);
    pushNotification(
      store,
      'usr-admin-1',
      `New property awaiting verification · ${newProperty.title}`,
      `Submitted by ${actor.name}. Check KYC, address, and ownership records.`,
      'verification'
    );
    appendAudit(store, actor, 'SUBMIT_PROPERTY', newId, `Submitted ${newProperty.title} for verification`);
    saveStore(store);

    res.status(201).json({ property: newProperty });
  });

  app.patch('/api/workspace/properties/:id/owner-update', (req, res) => {
    const store = loadStore();
    const actor = (req as AuthenticatedRequest).authActor!;
    const prop = store.listings.find((l) => l.id === req.params.id);
    if (!prop) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }
    if (actor.role !== 'admin' && actor.role !== 'ops_manager' && prop.ownerId !== actor.id) {
      res.status(403).json({ error: 'Forbidden: you can only manage your own property inventory.' });
      return;
    }

    const body = req.body as {
      action: 'update_pg_beds' | 'request_status_change' | 'request_edit' | 'request_removal';
      occupiedBeds?: number;
      totalBeds?: number;
      requestedStatus?: ManagedProperty['pendingStatusRequest'];
      editSummary?: string;
    };

    if (body.action === 'update_pg_beds' && prop.pgDetails) {
      const total = Math.max(1, Number(body.totalBeds ?? prop.pgDetails.totalBeds));
      const occupied = Math.min(total, Math.max(0, Number(body.occupiedBeds ?? prop.pgDetails.occupiedBeds)));
      prop.pgDetails.totalBeds = total;
      prop.pgDetails.occupiedBeds = occupied;
      appendAudit(store, actor, 'UPDATE_PG_BEDS', prop.id, `Updated beds: ${occupied}/${total} occupied`);
    } else if (body.action === 'request_status_change' && body.requestedStatus) {
      prop.pendingStatusRequest = body.requestedStatus;
      appendAudit(store, actor, 'REQUEST_STATUS_CHANGE', prop.id, `Requested status: ${body.requestedStatus}`);
      pushNotification(
        store,
        'usr-ops-1',
        `Owner status request · ${prop.title}`,
        `Owner requested marking listing as "${body.requestedStatus}".`,
        'verification'
      );
    } else if (body.action === 'request_edit' && body.editSummary) {
      prop.pendingEditSummary = body.editSummary.slice(0, 280);
      if (prop.approvalStatus === 'approved') {
        prop.approvalStatus = 'pending_admin_approval';
      }
      appendAudit(store, actor, 'REQUEST_LISTING_EDIT', prop.id, `Submitted edit for reapproval: ${prop.pendingEditSummary}`);
    } else if (body.action === 'request_removal') {
      prop.pendingStatusRequest = 'Remove Listing';
      appendAudit(store, actor, 'REQUEST_REMOVAL', prop.id, 'Requested removal of verified listing');
    }

    saveStore(store);
    res.json({ property: prop });
  });

  // ── Owner Visit Request Confirmation (No customer phone exposed) ──

  app.patch('/api/workspace/appointments/:id/owner-response', (req, res) => {
    const store = loadStore();
    const actor = (req as AuthenticatedRequest).authActor!;
    const apt = store.appointments.find((a) => a.id === req.params.id);
    if (!apt) {
      res.status(404).json({ error: 'Appointment not found' });
      return;
    }
    const prop = store.listings.find((l) => l.id === apt.propertyId);
    if (actor.role !== 'admin' && actor.role !== 'ops_manager' && prop?.ownerId !== actor.id) {
      res.status(403).json({ error: 'Only the property owner or operations staff can respond.' });
      return;
    }

    const { decision, ownerNote } = req.body as {
      decision: 'confirm' | 'reschedule';
      ownerNote?: string;
    };
    apt.status = decision === 'confirm' ? 'confirmed' : 'rescheduled';
    if (ownerNote) apt.ownerNote = ownerNote.slice(0, 200);

    const lead = store.leads.find((l) => l.id === apt.leadId);
    if (lead && decision === 'confirm') {
      lead.stage = 'visit_scheduled';
      lead.updatedAt = new Date().toISOString();
      lead.customerSteps = buildCustomerSteps('visit_scheduled');
      lead.internalTimeline?.push({
        id: `act-${crypto.randomUUID().slice(0, 8)}`,
        timestamp: new Date().toISOString(),
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        kind: 'appointment',
        summary: `Owner confirmed visit slot (${apt.proposedDate} · ${apt.proposedSlot}).`,
        internalOnly: true,
      });
      pushNotification(
        store,
        lead.customerId,
        `Property visit confirmed · ${lead.enquiryCode}`,
        `Visit for ${apt.propertyTitle} is confirmed for ${apt.proposedDate} (${apt.proposedSlot}).`,
        'visit'
      );
    }

    appendAudit(store, actor, 'OWNER_VISIT_RESPONSE', apt.id, `Owner marked appointment ${apt.status}`);
    saveStore(store);
    res.json({ ok: true, status: apt.status });
  });

  // ── Verification Agent & Admin Approval Endpoints ──

  app.patch('/api/workspace/verifications/:propertyId', (req, res) => {
    const store = loadStore();
    const actor = (req as AuthenticatedRequest).authActor!;
    if (!['verification_agent', 'admin', 'ops_manager'].includes(actor.role)) {
      res.status(403).json({ error: 'Verification permissions required.' });
      return;
    }

    const prop = store.listings.find((l) => l.id === req.params.propertyId);
    if (!prop) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }

    const body = req.body as {
      ownerKycStatus?: 'verified' | 'pending' | 'rejected';
      addressVerified?: boolean;
      ownershipDocStatus?: 'verified' | 'pending' | 'rejected';
      verificationNotes?: string;
      rejectionReason?: string;
      decision: 'approve_verification' | 'admin_publish' | 'request_changes' | 'reject' | 'suspend' | 'approve_status_request';
    };

    if (body.ownerKycStatus) prop.verification.ownerKycStatus = body.ownerKycStatus;
    if (typeof body.addressVerified === 'boolean') prop.verification.addressVerified = body.addressVerified;
    if (body.ownershipDocStatus) prop.verification.ownershipDocStatus = body.ownershipDocStatus;
    if (body.verificationNotes !== undefined) prop.verification.verificationNotes = body.verificationNotes.slice(0, 400);
    if (body.rejectionReason !== undefined) prop.verification.rejectionReason = body.rejectionReason.slice(0, 240);

    prop.verification.reviewedByAgentId = actor.id;
    prop.verification.reviewedByAgentName = actor.name;
    prop.verification.reviewedAt = new Date().toISOString();

    if (body.decision === 'approve_verification') {
      prop.verification.ownerKycStatus = 'verified';
      prop.verification.addressVerified = true;
      prop.verification.ownershipDocStatus = 'verified';
      prop.approvalStatus = actor.role === 'admin' ? 'approved' : 'pending_admin_approval';
      if (actor.role === 'admin') prop.status = 'Active';
    } else if (body.decision === 'admin_publish') {
      if (actor.role !== 'admin') {
        res.status(403).json({ error: 'Only Admin / Founder can publish approved properties.' });
        return;
      }
      prop.approvalStatus = 'approved';
      prop.status = 'Active';
      prop.pendingEditSummary = undefined;
    } else if (body.decision === 'request_changes') {
      prop.approvalStatus = 'changes_requested';
    } else if (body.decision === 'reject') {
      prop.approvalStatus = 'rejected';
      prop.status = 'Seasonal Pause';
    } else if (body.decision === 'suspend') {
      if (actor.role !== 'admin') {
        res.status(403).json({ error: 'Only Admin / Founder can suspend listings.' });
        return;
      }
      prop.approvalStatus = 'suspended';
      prop.status = 'Seasonal Pause';
    } else if (body.decision === 'approve_status_request') {
      if (prop.pendingStatusRequest === 'Rented / Sold') {
        prop.approvalStatus = 'rented_or_sold';
        prop.status = 'Occupied';
      } else if (prop.pendingStatusRequest === 'Occupied') {
        prop.status = 'Occupied';
      } else if (prop.pendingStatusRequest === 'Remove Listing') {
        prop.approvalStatus = 'suspended';
        prop.status = 'Seasonal Pause';
      } else {
        prop.status = 'Active';
      }
      prop.pendingStatusRequest = undefined;
    }

    pushNotification(
      store,
      prop.ownerId,
      `Listing verification update · ${prop.title}`,
      `Status updated to "${prop.approvalStatus.replace(/_/g, ' ')}" by ${actor.name}.`,
      'verification'
    );
    appendAudit(store, actor, 'VERIFY_PROPERTY', prop.id, `Decision: ${body.decision} -> ${prop.approvalStatus}`);
    saveStore(store);

    res.json({ property: prop });
  });

  app.patch('/api/workspace/verifications/:propertyId/assign', (req, res) => {
    const store = loadStore();
    const actor = (req as AuthenticatedRequest).authActor!;
    if (!['admin', 'ops_manager', 'verification_agent'].includes(actor.role)) {
      res.status(403).json({ error: 'Operations permissions required.' });
      return;
    }
    const prop = store.listings.find((l) => l.id === req.params.propertyId);
    if (!prop) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }
    const { operatorId } = req.body as { operatorId: string };
    const operator = store.users.find((u) => u.id === operatorId);
    if (!operator) {
      res.status(400).json({ error: 'Operator not found' });
      return;
    }
    prop.verification.assignedToId = operator.id;
    prop.verification.assignedToName = operator.name;
    pushNotification(
      store,
      operator.id,
      `Verification assigned · ${prop.title}`,
      `${actor.name} routed field/document verification for ${prop.title} (${prop.locality}) to you.`,
      'verification'
    );
    appendAudit(store, actor, 'ASSIGN_VERIFICATION', prop.id, `Assigned verification to ${operator.name}`);
    saveStore(store);
    res.json({ property: prop });
  });

  // ── CRM Operations Endpoints (Lead assignment, stages, notes, matching, visits, deals) ──

  app.patch('/api/workspace/leads/:id/assign', (req, res) => {
    const store = loadStore();
    const actor = (req as AuthenticatedRequest).authActor!;
    if (!['admin', 'ops_manager'].includes(actor.role)) {
      res.status(403).json({ error: 'Only Admin or Operations Manager can reassign leads.' });
      return;
    }
    const lead = store.leads.find((l) => l.id === req.params.id);
    if (!lead) {
      res.status(404).json({ error: 'Lead not found' });
      return;
    }
    const { agentId } = req.body as { agentId: string };
    const agent = store.users.find((u) => u.id === agentId);
    if (!agent) {
      res.status(400).json({ error: 'Agent not found' });
      return;
    }
    lead.assignedAgentId = agent.id;
    lead.assignedAgentName = agent.name;
    lead.updatedAt = new Date().toISOString();
    lead.internalTimeline = lead.internalTimeline ?? [];
    lead.internalTimeline.push({
      id: `act-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: lead.updatedAt,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      kind: 'assignment',
      summary: `Assigned lead to ${agent.name}.`,
      internalOnly: true,
    });
    pushNotification(
      store,
      agent.id,
      `Lead Assigned · ${lead.enquiryCode}`,
      `${lead.propertyTitle} (${lead.locality}) assigned to you by ${actor.name}.`,
      'enquiry'
    );
    appendAudit(store, actor, 'ASSIGN_LEAD', lead.enquiryCode, `Assigned to ${agent.name}`);
    saveStore(store);
    res.json({ lead });
  });

  app.patch('/api/workspace/leads/:id/stage', (req, res) => {
    const store = loadStore();
    const actor = (req as AuthenticatedRequest).authActor!;
    if (!['admin', 'ops_manager', 'sales_agent'].includes(actor.role)) {
      res.status(403).json({ error: 'Sales or Operations role required.' });
      return;
    }
    const lead = store.leads.find((l) => l.id === req.params.id);
    if (!lead) {
      res.status(404).json({ error: 'Lead not found' });
      return;
    }

    const { stage, internalNote, matchPropertyId } = req.body as {
      stage: CrmLeadStage;
      internalNote?: string;
      matchPropertyId?: string;
    };

    lead.stage = stage;
    lead.updatedAt = new Date().toISOString();
    lead.customerSteps = buildCustomerSteps(stage);

    if (matchPropertyId && !lead.matchedPropertyIds.includes(matchPropertyId)) {
      lead.matchedPropertyIds.push(matchPropertyId);
    }

    lead.internalTimeline = lead.internalTimeline ?? [];
    lead.internalTimeline.push({
      id: `act-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: lead.updatedAt,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      kind: 'status_change',
      summary: internalNote
        ? `Stage -> ${stage}. Note: ${internalNote}`
        : `Moved stage to ${stage}.`,
      internalOnly: true,
    });

    // Business workflow post-closure inventory automation (Screenshot 3, Section 5 "After closure")
    const prop = store.listings.find((p) => p.id === lead.propertyId);
    if (prop) {
      if (stage === 'closed_won') {
        if (prop.listingType === 'pg' && prop.pgDetails) {
          prop.pgDetails.occupiedBeds = Math.min(prop.pgDetails.totalBeds, prop.pgDetails.occupiedBeds + 1);
        } else if (prop.listingType === 'sale') {
          prop.status = 'Occupied';
          prop.approvalStatus = 'rented_or_sold';
          if (prop.saleDetails) prop.saleDetails.propertyStatus = 'Sold';
        } else {
          prop.status = 'Occupied';
          prop.approvalStatus = 'rented_or_sold';
        }
        const existingDeal = store.deals.find((d) => d.leadId === lead.id);
        if (!existingDeal) {
          const pct = prop.listingType === 'sale' ? 2 : 8;
          const val = prop.rate;
          store.deals.unshift({
            id: `deal-${crypto.randomUUID().slice(0, 8)}`,
            leadId: lead.id,
            enquiryCode: lead.enquiryCode,
            propertyId: prop.id,
            propertyTitle: prop.title,
            listingType: prop.listingType,
            dealValue: val,
            commissionRatePct: pct,
            commissionAmount: Math.round((val * pct) / 100),
            paymentStatus: 'pending',
            outcome: 'closed_won',
            closedAt: lead.updatedAt,
          });
        } else {
          existingDeal.outcome = 'closed_won';
          existingDeal.closedAt = lead.updatedAt;
        }
      } else if (stage === 'closed_lost') {
        // Failed deal: return property to active inventory if still available
        if (prop.approvalStatus === 'rented_or_sold') {
          prop.approvalStatus = 'approved';
        }
        prop.status = 'Active';
      }
    }

    pushNotification(
      store,
      lead.customerId,
      `Enquiry update · ${lead.enquiryCode}`,
      `Status updated: ${lead.customerSteps.find((s) => s.state === 'current')?.title ?? stage}.`,
      'enquiry'
    );
    appendAudit(store, actor, 'UPDATE_LEAD_STAGE', lead.enquiryCode, `Stage -> ${stage}`);
    saveStore(store);

    res.json({ lead });
  });

  app.post('/api/workspace/leads/:id/notes', (req, res) => {
    const store = loadStore();
    const actor = (req as AuthenticatedRequest).authActor!;
    if (!['admin', 'ops_manager', 'sales_agent'].includes(actor.role)) {
      res.status(403).json({ error: 'Only Sales or Operations staff can add internal CRM notes.' });
      return;
    }
    const lead = store.leads.find((l) => l.id === req.params.id);
    if (!lead) {
      res.status(404).json({ error: 'Lead not found' });
      return;
    }
    const { kind, summary } = req.body as {
      kind: 'call' | 'message' | 'note';
      summary: string;
    };
    if (!summary || summary.trim().length < 2) {
      res.status(400).json({ error: 'Note summary cannot be empty.' });
      return;
    }
    lead.internalTimeline = lead.internalTimeline ?? [];
    lead.internalTimeline.push({
      id: `act-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: new Date().toISOString(),
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      kind: kind || 'note',
      summary: summary.trim().slice(0, 400),
      internalOnly: true,
    });
    lead.updatedAt = new Date().toISOString();
    saveStore(store);
    res.status(201).json({ lead });
  });

  app.post('/api/workspace/appointments', (req, res) => {
    const store = loadStore();
    const actor = (req as AuthenticatedRequest).authActor!;
    if (!['admin', 'ops_manager', 'sales_agent'].includes(actor.role)) {
      res.status(403).json({ error: 'Only Sales or Operations staff can schedule visits.' });
      return;
    }
    const { leadId, propertyId, proposedDate, proposedSlot, agentNote } = req.body as {
      leadId: string;
      propertyId: string;
      proposedDate: string;
      proposedSlot: string;
      agentNote?: string;
    };
    const lead = store.leads.find((l) => l.id === leadId);
    const prop = store.listings.find((p) => p.id === propertyId) ?? store.listings.find((p) => p.id === lead?.propertyId);
    if (!lead || !prop) {
      res.status(404).json({ error: 'Lead or property not found.' });
      return;
    }

    const apt: AppointmentRecord = {
      id: `apt-${crypto.randomUUID().slice(0, 8)}`,
      leadId: lead.id,
      enquiryCode: lead.enquiryCode,
      propertyId: prop.id,
      propertyTitle: prop.title,
      locality: prop.locality,
      proposedDate,
      proposedSlot,
      status: 'pending_owner',
      agentNote: agentNote?.slice(0, 240),
      customerId: lead.customerId,
      customerName: lead.customerName,
      customerPhone: lead.customerPhone,
    };
    store.appointments.unshift(apt);
    lead.stage = 'visit_scheduled';
    lead.customerSteps = buildCustomerSteps('visit_scheduled');
    lead.updatedAt = new Date().toISOString();
    lead.internalTimeline = lead.internalTimeline ?? [];
    lead.internalTimeline.push({
      id: `act-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: lead.updatedAt,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      kind: 'appointment',
      summary: `Scheduled visit on ${proposedDate} (${proposedSlot}) — awaiting owner slot confirmation.`,
      internalOnly: true,
    });

    pushNotification(
      store,
      prop.ownerId,
      `New Visit Request · ${prop.title}`,
      `Asquid Operations proposed ${proposedDate} (${proposedSlot}). Confirm slot in Visit Requests.`,
      'visit'
    );
    pushNotification(
      store,
      lead.customerId,
      `Visit requested · ${lead.enquiryCode}`,
      `Proposed viewing for ${prop.title} on ${proposedDate} (${proposedSlot}).`,
      'visit'
    );
    appendAudit(store, actor, 'SCHEDULE_VISIT', apt.id, `Scheduled ${lead.enquiryCode} on ${proposedDate}`);
    saveStore(store);

    res.status(201).json({ appointment: apt });
  });

  app.patch('/api/workspace/deals/:id', (req, res) => {
    const store = loadStore();
    const actor = (req as AuthenticatedRequest).authActor!;
    if (actor.role !== 'admin') {
      res.status(403).json({ error: 'Only Admin / Founder can update commission settlement records.' });
      return;
    }
    const deal = store.deals.find((d) => d.id === req.params.id);
    if (!deal) {
      res.status(404).json({ error: 'Deal not found' });
      return;
    }
    const { paymentStatus } = req.body as { paymentStatus: DealRecord['paymentStatus'] };
    deal.paymentStatus = paymentStatus;
    appendAudit(store, actor, 'UPDATE_COMMISSION_PAYMENT', deal.id, `Marked payment ${paymentStatus}`);
    saveStore(store);
    res.json({ deal });
  });

  app.post('/api/workspace/tickets', (req, res) => {
    const store = loadStore();
    const actor = (req as AuthenticatedRequest).authActor!;
    const { subject, message } = req.body as { subject?: string; message?: string };
    if (!subject || !message) {
      res.status(400).json({ error: 'Subject and message are required.' });
      return;
    }
    const ticket: SupportTicket = {
      id: `TKT-${Math.floor(400 + Math.random() * 599)}`,
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      subject: subject.slice(0, 120),
      message: message.slice(0, 500),
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    store.supportTickets.unshift(ticket);
    saveStore(store);
    res.status(201).json({ ticket });
  });

  app.patch('/api/workspace/tickets/:id', (req, res) => {
    const store = loadStore();
    const actor = (req as AuthenticatedRequest).authActor!;
    if (!['admin', 'ops_manager'].includes(actor.role)) {
      res.status(403).json({ error: 'Operations permissions required.' });
      return;
    }
    const ticket = store.supportTickets.find((t) => t.id === req.params.id);
    if (!ticket) {
      res.status(404).json({ error: 'Ticket not found' });
      return;
    }
    const { status, assignedToId } = req.body as {
      status?: SupportTicket['status'];
      assignedToId?: string;
    };
    if (status && ['open', 'in_review', 'resolved'].includes(status)) {
      ticket.status = status;
    }
    if (assignedToId) {
      const op = store.users.find((u) => u.id === assignedToId);
      if (op) {
        ticket.assignedToId = op.id;
        ticket.assignedToName = op.name;
      }
    }
    appendAudit(
      store,
      actor,
      'UPDATE_TICKET',
      ticket.id,
      `Ticket ${ticket.id} updated (${ticket.status}${ticket.assignedToName ? ` · ${ticket.assignedToName}` : ''})`
    );
    saveStore(store);
    res.json({ ticket });
  });

  app.patch('/api/workspace/users/:id', async (req, res) => {
    const store = loadStore();
    const actor = (req as AuthenticatedRequest).authActor!;
    if (actor.role !== 'admin') {
      res.status(403).json({ error: 'Only Admin / Founder can govern account access and credentials.' });
      return;
    }
    const target = store.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User account not found.' });
      return;
    }

    const body = req.body as {
      active?: boolean;
      kycStatus?: 'verified' | 'pending' | 'rejected';
      role?: UserRole;
      newPassword?: string;
    };

    if (target.id === actor.id && body.active === false) {
      res.status(400).json({ error: 'You cannot deactivate your own active admin account.' });
      return;
    }
    if (target.id === actor.id && body.role && body.role !== 'admin') {
      res.status(400).json({ error: 'You cannot downgrade your own admin role.' });
      return;
    }

    const changes: string[] = [];
    let shouldBumpVersion = false;

    if (typeof body.active === 'boolean' && body.active !== target.active) {
      target.active = body.active;
      changes.push(body.active ? 'activated account' : 'suspended account');
      if (!body.active) shouldBumpVersion = true;
    }
    if (body.kycStatus && ['verified', 'pending', 'rejected'].includes(body.kycStatus)) {
      target.kycStatus = body.kycStatus;
      changes.push(`kyc=${body.kycStatus}`);
    }
    if (
      body.role &&
      ['customer', 'owner', 'ops_manager', 'admin'].includes(body.role) &&
      body.role !== target.role
    ) {
      target.role = body.role;
      changes.push(`role=${body.role}`);
      shouldBumpVersion = true;
    }
    if (body.newPassword !== undefined && body.newPassword !== '') {
      if (body.newPassword.length < 8) {
        res.status(400).json({ error: 'Password must be at least 8 characters.' });
        return;
      }
      store.credentials = store.credentials ?? {};
      store.credentials[target.id] = await hashPassword(body.newPassword);
      changes.push('reset password');
      shouldBumpVersion = true;
    }

    if (shouldBumpVersion) {
      bumpUserTokenVersion(store, target.id);
    }

    appendAudit(
      store,
      actor,
      'GOVERN_USER_ACCOUNT',
      target.id,
      changes.length > 0 ? `${target.name}: ${changes.join(', ')}` : `Reviewed ${target.name}`
    );
    saveStore(store);
    res.json({ user: target });
  });

  app.post('/api/workspace/notifications/read', (req, res) => {
    const store = loadStore();
    const actor = (req as AuthenticatedRequest).authActor!;
    for (const n of store.notifications) {
      if (n.userId === actor.id) n.read = true;
    }
    saveStore(store);
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Azure Squid Properties server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
