import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { INITIAL_DEMANDS } from '../src/data/sikkimDemands';
import {
  buildInitialManagedProperties,
  buildCustomerSteps,
  INITIAL_APPOINTMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CRM_LEADS,
  INITIAL_DEALS,
  INITIAL_ECOSYSTEM_USERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SUPPORT_TICKETS,
  inferListingType,
} from '../src/data/ecosystemSeed';
import {
  buildSessionCookieHeader,
  constantTimeEqualStrings,
  hashPassword,
  parseCookieValue,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from '../src/lib/authCrypto';
import type { DemandItem, HimalayanAmenity, PropertyListing, TrustBadge } from '../src/types/property';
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
  PropertyApprovalStatus,
  PropertyVerificationRecord,
  SupportTicket,
  UserRole,
  WorkspaceBootstrapPayload,
} from '../src/types/ecosystem';

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean; meta?: { changes?: number } }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(
    statements: D1PreparedStatement[]
  ): Promise<Array<{ results: T[]; success: boolean }>>;
}

interface Fetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  AUTH_TOKEN_SECRET?: string;
  ADMIN_ACCESS_PASSCODE?: string;
}

type WorkerVariables = {
  authActor?: EcosystemUser;
};

interface ListingRow {
  id: string;
  slug: string;
  host_id: string;
  owner_id: string;
  title: string;
  subtitle: string;
  category: PropertyListing['category'];
  vertical: NonNullable<PropertyListing['vertical']>;
  listing_type: ListingWorkflowType;
  cluster_id: PropertyListing['clusterId'];
  locality: string;
  sub_locality: string | null;
  elevation_ft: number;
  rate: number;
  cadence: PropertyListing['cadence'];
  security_deposit: number;
  deposit_note: string;
  minimum_stay: string;
  capacity_label: string;
  bedrooms: number | null;
  area_sqft: number | null;
  distance_tag: string | null;
  meals_included: number;
  zero_brokerage: number;
  plot_size_label: string | null;
  road_access: string | null;
  docs_status: string | null;
  renovation_potential: number;
  image_url: string;
  secondary_images_json: string;
  amenities_json: string;
  fiber_speed_mbps: number | null;
  house_rules_json: string;
  permit_note: string | null;
  transit_distance: string;
  description: string;
  latitude: number;
  longitude: number;
  status: PropertyListing['status'];
  approval_status: PropertyApprovalStatus;
  featured: number;
  host_json: string;
  trust_badges_json: string;
  verification_json: string;
  pg_details_json: string | null;
  rental_details_json: string | null;
  sale_details_json: string | null;
  pending_edit_summary: string | null;
  pending_status_request: ManagedProperty['pendingStatusRequest'] | null;
  owner_hidden: number;
  created_at: string;
  updated_at: string;
}

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function rowToManagedProperty(row: ListingRow): ManagedProperty {
  const defaultVerification: PropertyVerificationRecord = {
    propertyId: row.id,
    ownerId: row.owner_id || 'usr-own-1',
    ownerKycStatus: 'verified',
    addressVerified: true,
    ownershipDocStatus: 'verified',
    docReference: 'Owner Submitted Record',
    verificationNotes: 'Verified record',
  };
  const host = safeJsonParse<PropertyListing['host']>(row.host_json, {
    name: 'Local Host',
    town: row.locality,
    headline: `Hosted in ${row.locality}`,
    isSuperhost: false,
    yearsHosting: 2,
    languages: ['English', 'Hindi', 'Nepali'],
    whatsappNumber: '',
    bio: '',
    responseTime: 'Coordinated by Asquid Operations',
  });

  const prop: ManagedProperty = {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    category: row.category,
    vertical: row.vertical,
    clusterId: row.cluster_id,
    locality: row.locality,
    subLocality: row.sub_locality ?? undefined,
    elevationFt: row.elevation_ft,
    rate: row.rate,
    cadence: row.cadence,
    securityDeposit: row.security_deposit,
    depositNote: row.deposit_note,
    minimumStay: row.minimum_stay,
    capacityLabel: row.capacity_label,
    bedrooms: row.bedrooms ?? undefined,
    areaSqFt: row.area_sqft ?? undefined,
    distanceTag: row.distance_tag ?? undefined,
    mealsIncluded: Boolean(row.meals_included),
    zeroBrokerage: Boolean(row.zero_brokerage),
    plotSizeLabel: row.plot_size_label ?? undefined,
    roadAccess: row.road_access ?? undefined,
    docsStatus: row.docs_status ?? undefined,
    renovationPotential: Boolean(row.renovation_potential),
    imageUrl: row.image_url,
    secondaryImages: safeJsonParse<string[]>(row.secondary_images_json, []),
    amenities: safeJsonParse<HimalayanAmenity[]>(row.amenities_json, []),
    fiberSpeedMbps: row.fiber_speed_mbps ?? undefined,
    trustBadges: safeJsonParse<TrustBadge[]>(row.trust_badges_json, ['Verified Local Host']),
    host,
    houseRules: safeJsonParse<string[]>(row.house_rules_json, []),
    permitNote: row.permit_note ?? undefined,
    transitDistance: row.transit_distance,
    description: row.description,
    latitude: row.latitude,
    longitude: row.longitude,
    status: row.status,
    featured: Boolean(row.featured),
    createdAt: row.created_at,
    listingType:
      row.listing_type ||
      inferListingType({ category: row.category, cadence: row.cadence } as PropertyListing),
    ownerId: row.owner_id || 'usr-own-1',
    approvalStatus: row.approval_status || 'approved',
    verification: safeJsonParse<PropertyVerificationRecord>(row.verification_json, defaultVerification),
    pgDetails: row.pg_details_json ? safeJsonParse(row.pg_details_json, undefined) : undefined,
    rentalDetails: row.rental_details_json ? safeJsonParse(row.rental_details_json, undefined) : undefined,
    saleDetails: row.sale_details_json ? safeJsonParse(row.sale_details_json, undefined) : undefined,
    pendingEditSummary: row.pending_edit_summary ?? undefined,
    pendingStatusRequest: row.pending_status_request ?? undefined,
    ownerHidden: Boolean(row.owner_hidden),
  };
  return prop;
}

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
      whatsappNumber: '',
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

function rowToUser(r: Record<string, unknown>): EcosystemUser {
  return {
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    phone: String(r.phone),
    role: r.role as UserRole,
    isSuperAdmin: Boolean(r.is_super_admin),
    town: String(r.town || ''),
    title: String(r.title || ''),
    kycStatus: (r.kyc_status as EcosystemUser['kycStatus']) || 'verified',
    active: Boolean(r.active),
  };
}

function rowToLead(r: Record<string, unknown>): CrmEnquiryLead {
  const stage = String(r.stage) as CrmLeadStage;
  const storedSteps = safeJsonParse<CrmEnquiryLead['customerSteps']>(
    String(r.customer_steps_json || '[]'),
    []
  );
  return {
    id: String(r.id),
    enquiryCode: String(r.enquiry_code),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
    propertyId: String(r.property_id),
    propertyTitle: String(r.property_title),
    locality: String(r.locality),
    clusterId: String(r.cluster_id) as CrmEnquiryLead['clusterId'],
    listingType: String(r.listing_type) as ListingWorkflowType,
    inquiryType: String(r.inquiry_type),
    preferredDate: String(r.preferred_date || ''),
    durationLabel: String(r.duration_label || ''),
    guestsCount: Number(r.guests_count || 1),
    customerNotes: String(r.customer_notes || ''),
    stage,
    followUpDueAt: r.follow_up_due_at ? String(r.follow_up_due_at) : undefined,
    assignedAgentId: r.assigned_agent_id ? String(r.assigned_agent_id) : undefined,
    assignedAgentName: r.assigned_agent_name ? String(r.assigned_agent_name) : undefined,
    matchedPropertyIds: safeJsonParse<string[]>(String(r.matched_property_ids_json || '[]'), []),
    customerId: String(r.customer_id),
    customerName: r.customer_name ? String(r.customer_name) : undefined,
    customerPhone: r.customer_phone ? String(r.customer_phone) : undefined,
    customerEmail: r.customer_email ? String(r.customer_email) : undefined,
    ownerId: String(r.owner_id || ''),
    ownerName: r.owner_name ? String(r.owner_name) : undefined,
    ownerPhone: r.owner_phone ? String(r.owner_phone) : undefined,
    internalTimeline: safeJsonParse(String(r.internal_timeline_json || '[]'), []),
    customerSteps: storedSteps.length ? storedSteps : buildCustomerSteps(stage),
  };
}

function rowToAppointment(r: Record<string, unknown>): AppointmentRecord {
  return {
    id: String(r.id),
    leadId: String(r.lead_id),
    enquiryCode: String(r.enquiry_code),
    propertyId: String(r.property_id),
    propertyTitle: String(r.property_title),
    locality: String(r.locality),
    proposedDate: String(r.proposed_date),
    proposedSlot: String(r.proposed_slot),
    status: String(r.status) as AppointmentRecord['status'],
    ownerNote: r.owner_note ? String(r.owner_note) : undefined,
    agentNote: r.agent_note ? String(r.agent_note) : undefined,
    customerId: String(r.customer_id),
    customerName: r.customer_name ? String(r.customer_name) : undefined,
    customerPhone: r.customer_phone ? String(r.customer_phone) : undefined,
  };
}

function rowToDeal(r: Record<string, unknown>): DealRecord {
  return {
    id: String(r.id),
    leadId: String(r.lead_id),
    enquiryCode: String(r.enquiry_code),
    propertyId: String(r.property_id),
    propertyTitle: String(r.property_title),
    listingType: String(r.listing_type) as ListingWorkflowType,
    dealValue: Number(r.deal_value || 0),
    commissionRatePct: Number(r.commission_rate_pct || 0),
    commissionAmount: Number(r.commission_amount || 0),
    paymentStatus: String(r.payment_status) as DealRecord['paymentStatus'],
    outcome: String(r.outcome) as DealRecord['outcome'],
    closedAt: r.closed_at ? String(r.closed_at) : undefined,
  };
}

function rowToNotification(r: Record<string, unknown>): NotificationItem {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    title: String(r.title),
    body: String(r.body),
    createdAt: String(r.created_at),
    read: Boolean(r.read),
    category: String(r.category) as NotificationItem['category'],
  };
}

function rowToTicket(r: Record<string, unknown>): SupportTicket {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    userName: String(r.user_name),
    userRole: String(r.user_role) as UserRole,
    subject: String(r.subject),
    message: String(r.message),
    status: String(r.status) as SupportTicket['status'],
    createdAt: String(r.created_at),
  };
}

function rowToAudit(r: Record<string, unknown>): AuditLogEntry {
  return {
    id: String(r.id),
    timestamp: String(r.timestamp),
    actorId: String(r.actor_id),
    actorName: String(r.actor_name),
    actorRole: String(r.actor_role) as UserRole,
    action: String(r.action),
    targetId: String(r.target_id),
    details: String(r.details),
  };
}

function insertPropertyStmt(db: D1Database, prop: ManagedProperty): D1PreparedStatement {
  const now = new Date().toISOString();
  return db
    .prepare(
      `INSERT OR IGNORE INTO listings (
        id, slug, host_id, owner_id, title, subtitle, category, vertical, listing_type,
        cluster_id, locality, sub_locality, elevation_ft, rate, cadence, security_deposit,
        deposit_note, minimum_stay, capacity_label, bedrooms, area_sqft, distance_tag,
        meals_included, zero_brokerage, plot_size_label, road_access, docs_status,
        renovation_potential, image_url, secondary_images_json, amenities_json,
        fiber_speed_mbps, house_rules_json, permit_note, transit_distance, description,
        latitude, longitude, status, approval_status, featured, host_json,
        trust_badges_json, verification_json, pg_details_json, rental_details_json,
        sale_details_json, pending_edit_summary, pending_status_request, owner_hidden,
        created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?
      )`
    )
    .bind(
      prop.id,
      prop.slug,
      prop.ownerId || 'usr-own-1',
      prop.ownerId || 'usr-own-1',
      prop.title,
      prop.subtitle,
      prop.category,
      prop.vertical || 'stays',
      prop.listingType,
      prop.clusterId,
      prop.locality,
      prop.subLocality ?? null,
      prop.elevationFt,
      prop.rate,
      prop.cadence,
      prop.securityDeposit,
      prop.depositNote,
      prop.minimumStay,
      prop.capacityLabel,
      prop.bedrooms ?? null,
      prop.areaSqFt ?? null,
      prop.distanceTag ?? null,
      prop.mealsIncluded ? 1 : 0,
      prop.zeroBrokerage ? 1 : 0,
      prop.plotSizeLabel ?? null,
      prop.roadAccess ?? null,
      prop.docsStatus ?? null,
      prop.renovationPotential ? 1 : 0,
      prop.imageUrl,
      JSON.stringify(prop.secondaryImages ?? []),
      JSON.stringify(prop.amenities ?? []),
      prop.fiberSpeedMbps ?? null,
      JSON.stringify(prop.houseRules ?? []),
      prop.permitNote ?? null,
      prop.transitDistance,
      prop.description,
      prop.latitude,
      prop.longitude,
      prop.status,
      prop.approvalStatus,
      prop.featured ? 1 : 0,
      JSON.stringify(prop.host),
      JSON.stringify(prop.trustBadges ?? ['Verified Local Host']),
      JSON.stringify(prop.verification),
      prop.pgDetails ? JSON.stringify(prop.pgDetails) : null,
      prop.rentalDetails ? JSON.stringify(prop.rentalDetails) : null,
      prop.saleDetails ? JSON.stringify(prop.saleDetails) : null,
      prop.pendingEditSummary ?? null,
      prop.pendingStatusRequest ?? null,
      prop.ownerHidden ? 1 : 0,
      prop.createdAt || now,
      now
    );
}

let seededInIsolate = false;
let seedingPromise: Promise<void> | null = null;

async function ensureSeeded(db: D1Database): Promise<void> {
  if (seededInIsolate) return;
  if (seedingPromise) return seedingPromise;

  seedingPromise = (async () => {
    try {
      await db
        .prepare(
          `CREATE TABLE IF NOT EXISTS auth_credentials (
            user_id TEXT PRIMARY KEY,
            password_hash TEXT NOT NULL,
            token_version INTEGER NOT NULL DEFAULT 1,
            updated_at TEXT NOT NULL
          )`
        )
        .run();

      const credCols = await db.prepare('PRAGMA table_info(auth_credentials)').all<{ name: string }>();
      if (!credCols.results.some((col) => col.name === 'token_version')) {
        await db
          .prepare('ALTER TABLE auth_credentials ADD COLUMN token_version INTEGER NOT NULL DEFAULT 1')
          .run();
      }

      const marker = await db
        .prepare("SELECT value FROM app_meta WHERE key = 'seeded_v1'")
        .first<{ value: string }>();
      if (marker?.value === '1') {
        const twoPersonDone = await db
          .prepare("SELECT value FROM app_meta WHERE key = 'seeded_v3_gaurav_darpan'")
          .first<{ value: string }>();
        if (twoPersonDone?.value !== '1') {
          await db.batch([
            db
              .prepare(
                "UPDATE users SET name = 'Gaurav Timsina', email = 'gaurav@azuresquid.in', town = 'Gangtok · East & West Sikkim', title = 'Co-Lead · Supply, Verification & Revenue' WHERE id = 'usr-admin-1'"
              ),
            db
              .prepare(
                "UPDATE users SET name = 'Darpan Dahal', email = 'darpan@azuresquid.in', town = 'Gangtok · Namchi · Darjeeling', title = 'Co-Lead · Client CRM, Visits & Support' WHERE id = 'usr-ops-1'"
              ),
            db.prepare("DELETE FROM users WHERE id IN ('usr-ver-1', 'usr-sales-1')"),
            db.prepare(
              "UPDATE crm_leads SET assigned_agent_id = 'usr-ops-1', assigned_agent_name = 'Darpan Dahal' WHERE (assigned_agent_id = 'usr-sales-1' AND id != 'lead-123') OR assigned_agent_id = 'usr-ops-1'"
            ),
            db.prepare(
              "UPDATE crm_leads SET assigned_agent_id = 'usr-admin-1', assigned_agent_name = 'Gaurav Timsina' WHERE (id = 'lead-123' AND assigned_agent_id = 'usr-sales-1') OR assigned_agent_id = 'usr-admin-1'"
            ),
            db.prepare(
              "UPDATE audit_logs SET actor_name = 'Gaurav Timsina', details = REPLACE(REPLACE(details, 'Passang Lama', 'Gaurav Timsina'), 'Nima Sherpa', 'Darpan Dahal') WHERE actor_id = 'usr-admin-1'"
            ),
            db.prepare(
              "UPDATE audit_logs SET actor_name = 'Darpan Dahal', details = REPLACE(REPLACE(details, 'Passang Lama', 'Gaurav Timsina'), 'Nima Sherpa', 'Darpan Dahal') WHERE actor_id = 'usr-ops-1'"
            ),
            db.prepare(
              "UPDATE listings SET verification_json = REPLACE(REPLACE(REPLACE(verification_json, 'Passang Lama', 'Gaurav Timsina'), 'Pema Bhutia', 'Gaurav Timsina'), 'usr-ver-1', 'usr-admin-1')"
            ),
            db.prepare(
              "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded_v3_gaurav_darpan', '1')"
            ),
          ]);
        }
        seededInIsolate = true;
        return;
      }

      const existingCount = await db
        .prepare('SELECT COUNT(*) AS cnt FROM listings')
        .first<{ cnt: number }>();

      const stmts: D1PreparedStatement[] = [];

      if (!existingCount || Number(existingCount.cnt) === 0) {
        for (const prop of buildInitialManagedProperties()) {
          stmts.push(insertPropertyStmt(db, prop));
        }
      }

      for (const d of INITIAL_DEMANDS) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO demands (
                id, session_key, poster_name, whatsapp_number, category, cluster_id,
                place, min_budget, max_budget, cadence, bedrooms, note, status, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
              d.id,
              d.sessionKey,
              d.posterName,
              d.whatsappNumber,
              d.category,
              d.clusterId,
              d.place,
              d.minBudget,
              d.maxBudget,
              d.cadence,
              d.bedrooms,
              d.note,
              d.status,
              d.createdAt
            )
        );
      }

      for (const u of INITIAL_ECOSYSTEM_USERS) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO users (
                id, name, email, phone, role, is_super_admin, town, title, kyc_status, active
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
              u.id,
              u.name,
              u.email,
              u.phone,
              u.role,
              u.isSuperAdmin ? 1 : 0,
              u.town,
              u.title,
              u.kycStatus || 'verified',
              u.active ? 1 : 0
            )
        );
      }

      for (const l of INITIAL_CRM_LEADS) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO crm_leads (
                id, enquiry_code, created_at, updated_at, property_id, property_title,
                locality, cluster_id, listing_type, inquiry_type, preferred_date,
                duration_label, guests_count, customer_notes, stage, follow_up_due_at,
                assigned_agent_id, assigned_agent_name, matched_property_ids_json,
                customer_id, customer_name, customer_phone, customer_email,
                owner_id, owner_name, owner_phone, internal_timeline_json, customer_steps_json
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
              l.id,
              l.enquiryCode,
              l.createdAt,
              l.updatedAt,
              l.propertyId,
              l.propertyTitle,
              l.locality,
              l.clusterId,
              l.listingType,
              l.inquiryType,
              l.preferredDate,
              l.durationLabel,
              l.guestsCount,
              l.customerNotes,
              l.stage,
              l.followUpDueAt ?? null,
              l.assignedAgentId ?? null,
              l.assignedAgentName ?? null,
              JSON.stringify(l.matchedPropertyIds ?? []),
              l.customerId,
              l.customerName ?? null,
              l.customerPhone ?? null,
              l.customerEmail ?? null,
              l.ownerId,
              l.ownerName ?? null,
              l.ownerPhone ?? null,
              JSON.stringify(l.internalTimeline ?? []),
              JSON.stringify(l.customerSteps ?? [])
            )
        );
      }

      for (const a of INITIAL_APPOINTMENTS) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO appointments (
                id, lead_id, enquiry_code, property_id, property_title, locality,
                proposed_date, proposed_slot, status, owner_note, agent_note,
                customer_id, customer_name, customer_phone
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
              a.id,
              a.leadId,
              a.enquiryCode,
              a.propertyId,
              a.propertyTitle,
              a.locality,
              a.proposedDate,
              a.proposedSlot,
              a.status,
              a.ownerNote ?? null,
              a.agentNote ?? null,
              a.customerId,
              a.customerName ?? null,
              a.customerPhone ?? null
            )
        );
      }

      for (const deal of INITIAL_DEALS) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO deals (
                id, lead_id, enquiry_code, property_id, property_title, listing_type,
                deal_value, commission_rate_pct, commission_amount, payment_status, outcome, closed_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
              deal.id,
              deal.leadId,
              deal.enquiryCode,
              deal.propertyId,
              deal.propertyTitle,
              deal.listingType,
              deal.dealValue,
              deal.commissionRatePct,
              deal.commissionAmount,
              deal.paymentStatus,
              deal.outcome,
              deal.closedAt ?? null
            )
        );
      }

      for (const n of INITIAL_NOTIFICATIONS) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO notifications (
                id, user_id, title, body, created_at, read, category
              ) VALUES (?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(n.id, n.userId, n.title, n.body, n.createdAt, n.read ? 1 : 0, n.category)
        );
      }

      for (const t of INITIAL_SUPPORT_TICKETS) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO support_tickets (
                id, user_id, user_name, user_role, subject, message, status, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(t.id, t.userId, t.userName, t.userRole, t.subject, t.message, t.status, t.createdAt)
        );
      }

      for (const log of INITIAL_AUDIT_LOGS) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO audit_logs (
                id, timestamp, actor_id, actor_name, actor_role, action, target_id, details
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
              log.id,
              log.timestamp,
              log.actorId,
              log.actorName,
              log.actorRole,
              log.action,
              log.targetId,
              log.details
            )
        );
      }

      stmts.push(
        db
          .prepare("INSERT OR IGNORE INTO app_meta (key, value) VALUES ('enquiry_counter', '126')")
      );
      stmts.push(
        db
          .prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded_v1', '1')")
      );
      stmts.push(
        db
          .prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded_v3_gaurav_darpan', '1')")
      );

      for (let i = 0; i < stmts.length; i += 25) {
        await db.batch(stmts.slice(i, i + 25));
      }

      seededInIsolate = true;
    } finally {
      seedingPromise = null;
    }
  })();

  return seedingPromise;
}

async function getWorkerSigningSecret(env: Env): Promise<string> {
  const fromEnv = (env.AUTH_TOKEN_SECRET || '').trim();
  if (fromEnv) return fromEnv;
  const row = await env.DB.prepare("SELECT value FROM app_meta WHERE key = 'auth_signing_secret'")
    .first<{ value: string }>();
  if (row?.value) return row.value;
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const generated = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  await env.DB.prepare("INSERT OR IGNORE INTO app_meta (key, value) VALUES ('auth_signing_secret', ?)")
    .bind(generated)
    .run();
  const persisted = await env.DB.prepare("SELECT value FROM app_meta WHERE key = 'auth_signing_secret'")
    .first<{ value: string }>();
  return persisted?.value || generated;
}

function isWorkerHttps(req: Request): boolean {
  const xfProto = (req.headers.get('x-forwarded-proto') || '').toLowerCase();
  if (xfProto) return xfProto.includes('https');
  try {
    return new URL(req.url).protocol === 'https:';
  } catch {
    return true;
  }
}

function verifyWorkerCookieOriginOrHeader(req: Request): boolean {
  if (req.headers.get('x-requested-with')) return true;
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || new URL(req.url).host)
    .split(',')[0]
    .trim()
    .toLowerCase();
  const origin = (req.headers.get('origin') || req.headers.get('referer') || '').trim();
  if (!origin || !host) return false;
  try {
    return new URL(origin).host.toLowerCase() === host;
  } catch {
    return false;
  }
}

function extractWorkerToken(req: Request): { token: string; viaCookie: boolean } {
  const authHeader = (req.headers.get('authorization') || '').trim();
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return { token: bearer, viaCookie: false };
  }
  const cookieToken = parseCookieValue(req.headers.get('cookie'), 'asquid_session');
  if (cookieToken) return { token: cookieToken, viaCookie: true };
  return { token: '', viaCookie: false };
}

const workerAuthRateBuckets = new Map<string, number[]>();

function checkWorkerAuthRateLimit(
  key: string,
  maxAttempts = 12,
  windowMs = 15 * 60 * 1000
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const recent = (workerAuthRateBuckets.get(key) ?? []).filter((ts) => now - ts < windowMs);
  if (recent.length >= maxAttempts) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    workerAuthRateBuckets.set(key, recent);
    return { allowed: false, retryAfterSec };
  }
  recent.push(now);
  workerAuthRateBuckets.set(key, recent);
  if (workerAuthRateBuckets.size > 1000) {
    for (const [k, list] of workerAuthRateBuckets.entries()) {
      if (list.every((ts) => now - ts >= windowMs)) workerAuthRateBuckets.delete(k);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

function getWorkerClientIp(req: Request): string {
  return (
    req.headers.get('cf-connecting-ip') ||
    (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
    'unknown'
  );
}

async function resolveAuthenticatedActor(
  env: Env,
  req: Request
): Promise<{ actor: EcosystemUser | null; viaCookie: boolean }> {
  const { token, viaCookie } = extractWorkerToken(req);
  if (!token) return { actor: null, viaCookie: false };
  const secret = await getWorkerSigningSecret(env);
  const payload = await verifySessionToken(token, secret);
  if (!payload) return { actor: null, viaCookie };

  const row = await env.DB.prepare('SELECT * FROM users WHERE id = ? AND active = 1 LIMIT 1')
    .bind(payload.uid)
    .first<Record<string, unknown>>();
  if (!row) return { actor: null, viaCookie };

  const cred = await env.DB.prepare(
    'SELECT token_version FROM auth_credentials WHERE user_id = ? LIMIT 1'
  )
    .bind(payload.uid)
    .first<{ token_version?: number }>();
  const currentVer = typeof cred?.token_version === 'number' && cred.token_version >= 1 ? cred.token_version : 1;
  if ((payload.ver ?? 1) !== currentVer) {
    return { actor: null, viaCookie };
  }

  return { actor: rowToUser(row), viaCookie };
}

async function getWorkerAuthSetupState(env: Env): Promise<{
  needsAdminSetup: boolean;
  passcodeConfigured: boolean;
}> {
  const envPasscode = (env.ADMIN_ACCESS_PASSCODE || '').trim();
  if (envPasscode.length > 0) {
    return { needsAdminSetup: false, passcodeConfigured: true };
  }
  const existing = await env.DB.prepare(
    `SELECT c.user_id FROM auth_credentials c
     INNER JOIN users u ON u.id = c.user_id
     WHERE u.role IN ('admin', 'ops_manager')
     LIMIT 1`
  ).first<{ user_id: string }>();
  return { needsAdminSetup: !existing, passcodeConfigured: false };
}

async function appendAudit(
  db: D1Database,
  actor: EcosystemUser,
  action: string,
  targetId: string,
  details: string
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO audit_logs (id, timestamp, actor_id, actor_name, actor_role, action, target_id, details)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      `aud-${crypto.randomUUID().slice(0, 8)}`,
      new Date().toISOString(),
      actor.id,
      actor.name,
      actor.role,
      action,
      targetId,
      details
    )
    .run();
}

async function pushNotification(
  db: D1Database,
  userId: string,
  title: string,
  body: string,
  category: NotificationItem['category']
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO notifications (id, user_id, title, body, created_at, read, category)
       VALUES (?, ?, ?, ?, ?, 0, ?)`
    )
    .bind(
      `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId,
      title,
      body,
      new Date().toISOString(),
      category
    )
    .run();
}

async function nextEnquiryCode(db: D1Database): Promise<string> {
  const row = await db
    .prepare("SELECT value FROM app_meta WHERE key = 'enquiry_counter'")
    .first<{ value: string }>();
  const nextVal = (row ? Number(row.value) : 126) + 1;
  await db
    .prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('enquiry_counter', ?)")
    .bind(String(nextVal))
    .run();
  return `ASQ-2026-${String(nextVal).padStart(5, '0')}`;
}

async function createCrmEnquiry(
  db: D1Database,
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
): Promise<{ lead?: CrmEnquiryLead; error?: string }> {
  const propRow = await db
    .prepare('SELECT * FROM listings WHERE id = ? OR slug = ? LIMIT 1')
    .bind(String(body.listingId || ''), String(body.listingId || ''))
    .first<ListingRow>();
  if (!propRow) {
    return { error: 'Selected property could not be found.' };
  }
  const property = rowToManagedProperty(propRow);
  const enquiryCode = await nextEnquiryCode(db);

  const ownerRow = await db
    .prepare('SELECT * FROM users WHERE id = ? LIMIT 1')
    .bind(property.ownerId)
    .first<Record<string, unknown>>();
  const owner = ownerRow ? rowToUser(ownerRow) : null;

  const agentRow = await db
    .prepare("SELECT * FROM users WHERE role IN ('ops_manager', 'admin') ORDER BY CASE role WHEN 'ops_manager' THEN 0 ELSE 1 END LIMIT 1")
    .first<Record<string, unknown>>();
  const defaultAgent = agentRow ? rowToUser(agentRow) : null;

  const now = new Date().toISOString();
  const customerId = actor.role === 'customer' ? actor.id : 'usr-cust-1';
  const customerName = String(body.guestName || actor.name || 'Guest').slice(0, 80);
  const customerPhone = String(body.guestWhatsapp || actor.phone || '').slice(0, 24);
  const steps = buildCustomerSteps('enquiry_received');
  const timeline = [
    {
      id: `act-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: now,
      actorId: customerId,
      actorName: customerName,
      actorRole: 'customer' as UserRole,
      kind: 'status_change' as const,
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
  ];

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
    internalTimeline: timeline,
    customerSteps: steps,
  };

  await db
    .prepare(
      `INSERT INTO crm_leads (
        id, enquiry_code, created_at, updated_at, property_id, property_title,
        locality, cluster_id, listing_type, inquiry_type, preferred_date,
        duration_label, guests_count, customer_notes, stage, follow_up_due_at,
        assigned_agent_id, assigned_agent_name, matched_property_ids_json,
        customer_id, customer_name, customer_phone, customer_email,
        owner_id, owner_name, owner_phone, internal_timeline_json, customer_steps_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      lead.id,
      lead.enquiryCode,
      lead.createdAt,
      lead.updatedAt,
      lead.propertyId,
      lead.propertyTitle,
      lead.locality,
      lead.clusterId,
      lead.listingType,
      lead.inquiryType,
      lead.preferredDate,
      lead.durationLabel,
      lead.guestsCount,
      lead.customerNotes,
      lead.stage,
      lead.followUpDueAt ?? null,
      lead.assignedAgentId ?? null,
      lead.assignedAgentName ?? null,
      JSON.stringify(lead.matchedPropertyIds),
      lead.customerId,
      lead.customerName ?? null,
      lead.customerPhone ?? null,
      lead.customerEmail ?? null,
      lead.ownerId,
      lead.ownerName ?? null,
      lead.ownerPhone ?? null,
      JSON.stringify(lead.internalTimeline ?? []),
      JSON.stringify(lead.customerSteps)
    )
    .run();

  await pushNotification(
    db,
    customerId,
    `Enquiry received · ${enquiryCode}`,
    `Your enquiry for ${property.title} is now in Asquid Operations. An advisor will contact you shortly.`,
    'enquiry'
  );
  await pushNotification(
    db,
    property.ownerId,
    `New enquiry logged for ${property.title}`,
    `Asquid Operations received a new buyer/tenant enquiry and is qualifying requirements before scheduling a visit.`,
    'enquiry'
  );
  if (defaultAgent) {
    await pushNotification(
      db,
      defaultAgent.id,
      `New Lead Assigned · ${enquiryCode}`,
      `${customerName} enquired on ${property.title} (${property.locality}).`,
      'enquiry'
    );
  }
  await appendAudit(
    db,
    actor,
    'CREATE_ENQUIRY',
    enquiryCode,
    `Created CRM lead ${enquiryCode} for ${property.id}`
  );

  return { lead };
}

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const app = new Hono<{ Bindings: Env; Variables: WorkerVariables }>();

app.use('/api/*', async (c, next) => {
  await ensureSeeded(c.env.DB);
  await next();
});

const PUBLIC_CORS_PATHS = [
  '/api/health',
  '/api/listings',
  '/api/listings/*',
  '/api/places',
  '/api/demands',
  '/api/demands/*',
  '/api/saved',
  '/api/saved/*',
  '/api/reports',
];
for (const p of PUBLIC_CORS_PATHS) {
  app.use(p, cors());
}

app.get('/api/health', (c) => c.json({ ok: true, engine: 'cloudflare-d1' }));

// ── Authentication & Session Endpoints ──

app.get('/api/auth/me', async (c) => {
  const { actor } = await resolveAuthenticatedActor(c.env, c.req.raw);
  const { needsAdminSetup, passcodeConfigured } = await getWorkerAuthSetupState(c.env);
  let teamMembers: Array<{ id: string; name: string; email: string; role: UserRole; title: string }> | undefined;
  if (needsAdminSetup) {
    const { results } = await c.env.DB.prepare(
      "SELECT id, name, email, role, title FROM users WHERE role IN ('admin', 'ops_manager') ORDER BY id ASC"
    ).all<{ id: string; name: string; email: string; role: UserRole; title: string }>();
    teamMembers = results;
  }
  return c.json({
    authenticated: Boolean(actor),
    user: actor,
    needsAdminSetup,
    passcodeConfigured,
    teamMembers,
  });
});

app.post('/api/auth/register', async (c) => {
  const rate = checkWorkerAuthRateLimit(`register:${getWorkerClientIp(c.req.raw)}`, 8, 15 * 60 * 1000);
  if (!rate.allowed) {
    c.header('Retry-After', String(rate.retryAfterSec));
    return c.json({ error: 'Too many registration attempts. Please try again shortly.' }, 429);
  }

  const body = await c.req.json<{
    name?: string;
    email?: string;
    phone?: string;
    town?: string;
    role?: string;
    password?: string;
  }>();

  const role = body.role === 'owner' ? 'owner' : body.role === 'customer' ? 'customer' : null;
  if (!role) {
    return c.json({ error: 'Account type must be Customer or Property Owner.' }, 400);
  }

  const name = String(body.name || '').trim().slice(0, 80);
  const email = String(body.email || '').trim().toLowerCase().slice(0, 120);
  const phone = String(body.phone || '').trim().slice(0, 24);
  const town = String(body.town || 'Gangtok, Sikkim').trim().slice(0, 80);
  const password = String(body.password || '');

  if (name.length < 2) return c.json({ error: 'Please enter your full name.' }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: 'Please enter a valid email address.' }, 400);
  }
  if (phone.replace(/\D/g, '').length < 7) {
    return c.json({ error: 'Please enter a valid phone or WhatsApp number.' }, 400);
  }
  if (password.length < 8) {
    return c.json({ error: 'Password must be at least 8 characters.' }, 400);
  }

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1')
    .bind(email)
    .first<{ id: string }>();
  if (existing) {
    return c.json({ error: 'An account with this email already exists. Please sign in.' }, 409);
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
  const now = new Date().toISOString();

  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO users (id, name, email, phone, role, is_super_admin, town, title, kyc_status, active)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, 1)`
    ).bind(
      newUser.id,
      newUser.name,
      newUser.email,
      newUser.phone,
      newUser.role,
      newUser.town,
      newUser.title,
      newUser.kycStatus || 'verified'
    ),
    c.env.DB.prepare(
      'INSERT INTO auth_credentials (user_id, password_hash, token_version, updated_at) VALUES (?, ?, 1, ?)'
    ).bind(newUser.id, passwordHash, now),
  ]);

  await pushNotification(
    c.env.DB,
    newUser.id,
    `Welcome to Azure Squid · ${newUser.name}`,
    role === 'owner'
      ? 'Your owner workspace is ready. Submit a property listing to begin verification.'
      : 'Your workspace is ready. Shortlist properties, submit enquiries, and track visits.',
    'system'
  );
  await appendAudit(c.env.DB, newUser, 'REGISTER_ACCOUNT', newUser.id, `Registered ${role} account (${email})`);

  const secret = await getWorkerSigningSecret(c.env);
  const token = await signSessionToken(newUser, secret, 1);
  c.header('Set-Cookie', buildSessionCookieHeader(token, isWorkerHttps(c.req.raw)));
  return c.json({ token, user: newUser }, 201);
});

app.post('/api/auth/login', async (c) => {
  const body = await c.req.json<{ email?: string; password?: string; passcode?: string }>();
  const email = String(body.email || '').trim().toLowerCase();
  const rate = checkWorkerAuthRateLimit(`login:${getWorkerClientIp(c.req.raw)}:${email}`, 12, 15 * 60 * 1000);
  if (!rate.allowed) {
    c.header('Retry-After', String(rate.retryAfterSec));
    return c.json({ error: 'Too many sign-in attempts. Please wait a few minutes and try again.' }, 429);
  }

  const password = String(body.password || '');
  const passcode = String(body.passcode || '');

  if (!email || (!password && !passcode)) {
    return c.json({ error: 'Email and password are required.' }, 400);
  }

  const userRow = await c.env.DB.prepare(
    'SELECT * FROM users WHERE LOWER(email) = LOWER(?) AND active = 1 LIMIT 1'
  )
    .bind(email)
    .first<Record<string, unknown>>();
  if (!userRow) {
    return c.json({ error: 'Invalid email or password.' }, 401);
  }
  const user = rowToUser(userRow);

  const credRow = await c.env.DB.prepare(
    'SELECT password_hash, token_version FROM auth_credentials WHERE user_id = ? LIMIT 1'
  )
    .bind(user.id)
    .first<{ password_hash: string; token_version?: number }>();
  const storedHash = credRow?.password_hash || '';
  const tokenVer = typeof credRow?.token_version === 'number' && credRow.token_version >= 1 ? credRow.token_version : 1;
  const envPasscode = (c.env.ADMIN_ACCESS_PASSCODE || '').trim();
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
    return c.json(
      {
        error:
          isOps && !storedHash && !envPasscode
            ? 'Operations account has not been claimed yet. Complete Initial Team Setup first.'
            : 'Invalid email or password.',
      },
      401
    );
  }

  const secret = await getWorkerSigningSecret(c.env);
  const token = await signSessionToken(user, secret, tokenVer);
  c.header('Set-Cookie', buildSessionCookieHeader(token, isWorkerHttps(c.req.raw)));
  return c.json({ token, user });
});

app.post('/api/auth/claim-admin', async (c) => {
  const rate = checkWorkerAuthRateLimit(`claim:${getWorkerClientIp(c.req.raw)}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    c.header('Retry-After', String(rate.retryAfterSec));
    return c.json({ error: 'Too many setup attempts. Please wait a few minutes.' }, 429);
  }

  const { needsAdminSetup, passcodeConfigured } = await getWorkerAuthSetupState(c.env);
  if (passcodeConfigured) {
    return c.json(
      { error: 'Operations sign-in is configured via environment passcode. Use Team Sign In.' },
      409
    );
  }
  if (!needsAdminSetup) {
    return c.json(
      { error: 'Initial team setup is already locked. Please sign in with your password.' },
      409
    );
  }

  const body = await c.req.json<{
    userId?: string;
    password?: string;
    partnerPassword?: string;
  }>();
  const userId = String(body.userId || '').trim();
  const password = String(body.password || '');
  const partnerPassword = String(body.partnerPassword || '');

  const targetRow = await c.env.DB.prepare(
    "SELECT * FROM users WHERE id = ? AND role IN ('admin', 'ops_manager') LIMIT 1"
  )
    .bind(userId)
    .first<Record<string, unknown>>();
  if (!targetRow) {
    return c.json({ error: 'Select a valid operations lead account.' }, 400);
  }
  if (password.length < 8) {
    return c.json({ error: 'Password must be at least 8 characters.' }, 400);
  }
  if (partnerPassword && partnerPassword.length < 8) {
    return c.json({ error: 'Co-lead password must be at least 8 characters if provided.' }, 400);
  }

  const target = rowToUser(targetRow);
  const now = new Date().toISOString();
  const hash1 = await hashPassword(password);
  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      'INSERT OR IGNORE INTO auth_credentials (user_id, password_hash, token_version, updated_at) VALUES (?, ?, 1, ?)'
    ).bind(target.id, hash1, now),
  ];

  if (partnerPassword) {
    const peerRow = await c.env.DB.prepare(
      "SELECT id FROM users WHERE id != ? AND role IN ('admin', 'ops_manager') LIMIT 1"
    )
      .bind(target.id)
      .first<{ id: string }>();
    if (peerRow) {
      const hash2 = await hashPassword(partnerPassword);
      stmts.push(
        c.env.DB.prepare(
          'INSERT OR IGNORE INTO auth_credentials (user_id, password_hash, token_version, updated_at) VALUES (?, ?, 1, ?)'
        ).bind(peerRow.id, hash2, now)
      );
    }
  }

  await c.env.DB.batch(stmts);
  await appendAudit(c.env.DB, target, 'CLAIM_ADMIN_ACCESS', target.id, 'Completed one-time initial operations setup');

  const secret = await getWorkerSigningSecret(c.env);
  const token = await signSessionToken(target, secret, 1);
  c.header('Set-Cookie', buildSessionCookieHeader(token, isWorkerHttps(c.req.raw)));
  return c.json({ token, user: target }, 201);
});

app.post('/api/auth/logout', (c) => {
  const { viaCookie } = extractWorkerToken(c.req.raw);
  if (viaCookie && !verifyWorkerCookieOriginOrHeader(c.req.raw)) {
    return c.json({ error: 'Invalid request origin.' }, 403);
  }
  c.header('Set-Cookie', buildSessionCookieHeader('', isWorkerHttps(c.req.raw), true));
  return c.json({ ok: true });
});

app.post('/api/auth/change-password', async (c) => {
  const { actor, viaCookie } = await resolveAuthenticatedActor(c.env, c.req.raw);
  if (!actor) return c.json({ error: 'Authentication required.' }, 401);
  if (viaCookie && !verifyWorkerCookieOriginOrHeader(c.req.raw)) {
    return c.json({ error: 'Invalid request origin.' }, 403);
  }

  const rate = checkWorkerAuthRateLimit(`pwd:${actor.id}`, 8, 15 * 60 * 1000);
  if (!rate.allowed) {
    c.header('Retry-After', String(rate.retryAfterSec));
    return c.json({ error: 'Too many password change attempts. Please wait a few minutes.' }, 429);
  }

  const body = await c.req.json<{ currentPassword?: string; newPassword?: string }>();
  const currentPassword = String(body.currentPassword || '');
  const newPassword = String(body.newPassword || '');
  if (newPassword.length < 8) {
    return c.json({ error: 'New password must be at least 8 characters.' }, 400);
  }

  const credRow = await c.env.DB.prepare(
    'SELECT password_hash, token_version FROM auth_credentials WHERE user_id = ? LIMIT 1'
  )
    .bind(actor.id)
    .first<{ password_hash: string; token_version?: number }>();
  const storedHash = credRow?.password_hash || '';
  const envPasscode = (c.env.ADMIN_ACCESS_PASSCODE || '').trim();
  const isOps = actor.role === 'admin' || actor.role === 'ops_manager';

  let verifiedCurrent = false;
  if (storedHash && currentPassword) {
    verifiedCurrent = await verifyPassword(currentPassword, storedHash);
  }
  if (!verifiedCurrent && isOps && envPasscode.length > 0 && currentPassword) {
    verifiedCurrent = constantTimeEqualStrings(currentPassword, envPasscode);
  }
  if (!verifiedCurrent) {
    return c.json({ error: 'Current password is incorrect.' }, 401);
  }

  const nextHash = await hashPassword(newPassword);
  const nextVersion = (typeof credRow?.token_version === 'number' && credRow.token_version >= 1 ? credRow.token_version : 1) + 1;
  const now = new Date().toISOString();

  await c.env.DB.prepare(
    `INSERT INTO auth_credentials (user_id, password_hash, token_version, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET password_hash = excluded.password_hash, token_version = excluded.token_version, updated_at = excluded.updated_at`
  )
    .bind(actor.id, nextHash, nextVersion, now)
    .run();

  await appendAudit(c.env.DB, actor, 'CHANGE_PASSWORD', actor.id, 'Updated account password and rotated active sessions');

  const secret = await getWorkerSigningSecret(c.env);
  const token = await signSessionToken(actor, secret, nextVersion);
  c.header('Set-Cookie', buildSessionCookieHeader(token, isWorkerHttps(c.req.raw)));
  return c.json({ token, user: actor });
});

app.patch('/api/auth/profile', async (c) => {
  const { actor, viaCookie } = await resolveAuthenticatedActor(c.env, c.req.raw);
  if (!actor) return c.json({ error: 'Authentication required.' }, 401);
  if (viaCookie && !verifyWorkerCookieOriginOrHeader(c.req.raw)) {
    return c.json({ error: 'Invalid request origin.' }, 403);
  }
  const body = await c.req.json<{ name?: string; phone?: string; town?: string; title?: string }>();
  const nextName = body.name && body.name.trim().length >= 2 ? body.name.trim().slice(0, 80) : actor.name;
  const nextPhone = body.phone && body.phone.trim().length >= 7 ? body.phone.trim().slice(0, 24) : actor.phone;
  const nextTown = body.town && body.town.trim().length >= 2 ? body.town.trim().slice(0, 80) : actor.town;
  const nextTitle = body.title !== undefined ? body.title.trim().slice(0, 80) : actor.title;

  await c.env.DB.prepare('UPDATE users SET name = ?, phone = ?, town = ?, title = ? WHERE id = ?')
    .bind(nextName, nextPhone, nextTown, nextTitle, actor.id)
    .run();

  const updated: EcosystemUser = {
    ...actor,
    name: nextName,
    phone: nextPhone,
    town: nextTown,
    title: nextTitle,
  };
  return c.json({ user: updated });
});

// ── Public Marketplace Routes ──

app.get('/api/listings', async (c) => {
  const category = c.req.query('category') || 'all';
  const cluster = c.req.query('cluster') || 'all';
  const locality = c.req.query('locality') || 'all';
  const cadence = c.req.query('cadence') || 'all';
  const q = (c.req.query('q') || '').trim().toLowerCase();

  const clauses = ["status = 'Active'", "approval_status = 'approved'"];
  const params: unknown[] = [];

  if (category !== 'all') {
    clauses.push('category = ?');
    params.push(category);
  }
  if (cluster !== 'all') {
    clauses.push('cluster_id = ?');
    params.push(cluster);
  }
  if (locality !== 'all') {
    clauses.push('LOWER(locality) = LOWER(?)');
    params.push(locality);
  }
  if (cadence !== 'all') {
    clauses.push('cadence = ?');
    params.push(cadence);
  }

  const sql = `SELECT * FROM listings WHERE ${clauses.join(' AND ')} ORDER BY featured DESC, created_at DESC`;
  const stmt = params.length ? c.env.DB.prepare(sql).bind(...params) : c.env.DB.prepare(sql);
  const { results } = await stmt.all<ListingRow>();
  let items = results.map(rowToManagedProperty);

  if (q) {
    items = items.filter((item) => {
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
      return haystack.includes(q);
    });
  }

  return c.json({ items: items.map(sanitizeListingForPublic) });
});

app.get('/api/listings/:id', async (c) => {
  const id = c.req.param('id');
  const row = await c.env.DB.prepare(
    'SELECT * FROM listings WHERE id = ? OR slug = ? LIMIT 1'
  )
    .bind(id, id)
    .first<ListingRow>();

  if (!row || row.approval_status !== 'approved') {
    return c.json({ error: 'Listing not found' }, 404);
  }
  const item = rowToManagedProperty(row);
  const { results: similarRows } = await c.env.DB.prepare(
    `SELECT * FROM listings
     WHERE id != ? AND status = 'Active' AND approval_status = 'approved'
       AND (cluster_id = ? OR category = ?)
     LIMIT 6`
  )
    .bind(item.id, item.clusterId, item.category)
    .all<ListingRow>();

  return c.json({
    item: sanitizeListingForPublic(item),
    similar: similarRows.map((r) => sanitizeListingForPublic(rowToManagedProperty(r))),
  });
});

app.get('/api/places', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT locality, cluster_id AS clusterId, category, cadence, COUNT(*) AS count
     FROM listings
     WHERE status = 'Active' AND approval_status = 'approved'
     GROUP BY locality, cluster_id, category, cadence`
  ).all();
  return c.json({ places: results });
});

app.get('/api/demands', async (c) => {
  const category = c.req.query('category') || 'all';
  const sessionKey = c.req.query('sessionKey') || '';
  let sql = 'SELECT * FROM demands WHERE status = ?';
  const params: unknown[] = ['open'];
  if (category !== 'all') {
    sql += ' AND category = ?';
    params.push(category);
  }
  sql += ' ORDER BY created_at DESC LIMIT 60';
  const { results } = await c.env.DB.prepare(sql)
    .bind(...params)
    .all<Record<string, unknown>>();
  const demands = results.map((d) => ({
    id: d.id,
    sessionKey: sessionKey && d.session_key === sessionKey ? d.session_key : undefined,
    posterName: d.poster_name,
    whatsappNumber: undefined,
    category: d.category,
    clusterId: d.cluster_id,
    place: d.place,
    minBudget: d.min_budget,
    maxBudget: d.max_budget,
    cadence: d.cadence,
    bedrooms: d.bedrooms,
    note: d.note,
    status: d.status,
    createdAt: d.created_at,
  }));
  return c.json({ demands });
});

app.post('/api/demands', async (c) => {
  const body = await c.req.json<Partial<DemandItem>>();
  if (!body.place || String(body.place).trim().length < 2) {
    return c.json({ error: 'Please specify a Sikkim locality.' }, 400);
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

  await c.env.DB.prepare(
    `INSERT INTO demands (
      id, session_key, poster_name, whatsapp_number, category, cluster_id,
      place, min_budget, max_budget, cadence, bedrooms, note, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`
  )
    .bind(
      newDemand.id,
      newDemand.sessionKey,
      newDemand.posterName,
      newDemand.whatsappNumber,
      newDemand.category,
      newDemand.clusterId,
      newDemand.place,
      newDemand.minBudget,
      newDemand.maxBudget,
      newDemand.cadence,
      newDemand.bedrooms,
      newDemand.note,
      newDemand.createdAt
    )
    .run();

  return c.json({ demand: { ...newDemand, whatsappNumber: undefined } }, 201);
});

app.patch('/api/demands/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json<{ status?: string; sessionKey?: string }>();
  const status = body.status === 'fulfilled' ? 'fulfilled' : 'closed';
  const res = await c.env.DB.prepare(
    'UPDATE demands SET status = ? WHERE id = ? AND session_key = ?'
  )
    .bind(status, id, String(body.sessionKey || ''))
    .run();

  if (!res.meta?.changes) {
    return c.json({ error: 'Requirement not found' }, 404);
  }
  return c.json({ ok: true });
});

app.get('/api/saved', async (c) => {
  const sessionKey = c.req.query('sessionKey') || '';
  if (!sessionKey) return c.json({ ids: [] });
  const { results } = await c.env.DB.prepare(
    'SELECT listing_id FROM saved_listings WHERE session_key = ? ORDER BY created_at DESC'
  )
    .bind(sessionKey)
    .all<{ listing_id: string }>();
  return c.json({ ids: results.map((r) => r.listing_id) });
});

app.post('/api/saved/toggle', async (c) => {
  const body = await c.req.json<{ sessionKey?: string; listingId?: string }>();
  const sessionKey = String(body.sessionKey || '');
  const listingId = String(body.listingId || '');
  if (!sessionKey || !listingId) {
    return c.json({ error: 'Missing sessionKey or listingId' }, 400);
  }

  const existing = await c.env.DB.prepare(
    'SELECT 1 FROM saved_listings WHERE session_key = ? AND listing_id = ?'
  )
    .bind(sessionKey, listingId)
    .first();

  if (existing) {
    await c.env.DB.prepare(
      'DELETE FROM saved_listings WHERE session_key = ? AND listing_id = ?'
    )
      .bind(sessionKey, listingId)
      .run();
  } else {
    await c.env.DB.prepare(
      'INSERT INTO saved_listings (session_key, listing_id) VALUES (?, ?)'
    )
      .bind(sessionKey, listingId)
      .run();
  }

  const { results } = await c.env.DB.prepare(
    'SELECT listing_id FROM saved_listings WHERE session_key = ? ORDER BY created_at DESC'
  )
    .bind(sessionKey)
    .all<{ listing_id: string }>();

  return c.json({ saved: !existing, ids: results.map((r) => r.listing_id) });
});

app.post('/api/reports', async (c) => {
  const body = await c.req.json<{ listingId?: string; reason?: string; details?: string }>();
  const id = `rep-${crypto.randomUUID().slice(0, 8)}`;
  await c.env.DB.prepare(
    'INSERT INTO listing_reports (id, listing_id, reason, details) VALUES (?, ?, ?, ?)'
  )
    .bind(
      id,
      String(body.listingId || ''),
      String(body.reason || 'Other'),
      String(body.details || '').slice(0, 400)
    )
    .run();
  return c.json({ ok: true, id }, 201);
});

// ── Central Managed Enquiry Submission ──

app.post('/api/enquiries', async (c) => {
  const { actor: authedActor } = await resolveAuthenticatedActor(c.env, c.req.raw);
  const body = await c.req.json<Record<string, unknown>>();
  if (!body.listingId || !body.guestName || String(body.guestName).trim().length < 2) {
    return c.json({ error: 'Property and your name are required.' }, 400);
  }
  const actor: EcosystemUser = authedActor ?? {
    id: 'guest-public',
    name: String(body.guestName || 'Marketplace Visitor').slice(0, 80),
    email: 'guest@azuresquid.in',
    phone: '',
    role: 'customer',
    town: 'Sikkim',
    title: 'Visitor',
    active: true,
  };
  const { lead, error } = await createCrmEnquiry(c.env.DB, actor, {
    listingId: String(body.listingId),
    guestName: String(body.guestName),
    guestWhatsapp: String(body.guestWhatsapp || ''),
    inquiryType: String(body.inquiryType || 'Managed Enquiry'),
    checkInDate: String(body.checkInDate || ''),
    durationLabel: String(body.durationLabel || ''),
    guestsCount: Number(body.guestsCount || 1),
    notes: String(body.notes || ''),
  });
  if (error || !lead) {
    return c.json({ error: error || 'Property not found' }, 404);
  }
  return c.json({ lead: sanitizeLeadForCustomer(lead) }, 201);
});

app.post('/api/inquiries', async (c) => {
  const { actor: authedActor } = await resolveAuthenticatedActor(c.env, c.req.raw);
  const body = await c.req.json<Record<string, unknown>>();
  if (!body.listingId || !body.guestName) {
    return c.json({ error: 'Listing ID and guest name are required.' }, 400);
  }
  const actor: EcosystemUser = authedActor ?? {
    id: 'guest-public',
    name: String(body.guestName || 'Marketplace Visitor').slice(0, 80),
    email: 'guest@azuresquid.in',
    phone: '',
    role: 'customer',
    town: 'Sikkim',
    title: 'Visitor',
    active: true,
  };
  const { lead, error } = await createCrmEnquiry(c.env.DB, actor, {
    listingId: String(body.listingId),
    guestName: String(body.guestName),
    guestWhatsapp: String(body.guestWhatsapp || ''),
    inquiryType: String(body.inquiryType || 'Managed Enquiry'),
    checkInDate: String(body.checkInDate || ''),
    durationLabel: String(body.durationLabel || ''),
    guestsCount: Number(body.guestsCount || 1),
    notes: String(body.notes || ''),
  });
  if (error || !lead) {
    return c.json({ error: error || 'Property not found' }, 404);
  }
  return c.json(
    {
      inquiry: { id: lead.id, enquiryCode: lead.enquiryCode, createdAt: lead.createdAt },
      lead: sanitizeLeadForCustomer(lead),
    },
    201
  );
});

// ── Role-Scoped Workspace Auth Guard & Bootstrap ──

app.use('/api/workspace/*', async (c, next) => {
  const { actor, viaCookie } = await resolveAuthenticatedActor(c.env, c.req.raw);
  if (!actor) {
    return c.json({ error: 'Authentication required. Please sign in.' }, 401);
  }
  if (
    viaCookie &&
    !['GET', 'HEAD', 'OPTIONS'].includes(c.req.method.toUpperCase()) &&
    !verifyWorkerCookieOriginOrHeader(c.req.raw)
  ) {
    return c.json({ error: 'Invalid request origin.' }, 403);
  }
  c.set('authActor', actor);
  await next();
});

app.get('/api/workspace/bootstrap', async (c) => {
  const db = c.env.DB;
  const actor = c.get('authActor')!;
  const sessionKey = c.req.query('sessionKey') || '';

  const savedIds = sessionKey
    ? (
        await db
          .prepare('SELECT listing_id FROM saved_listings WHERE session_key = ? ORDER BY created_at DESC')
          .bind(sessionKey)
          .all<{ listing_id: string }>()
      ).results.map((r) => r.listing_id)
    : [];

  const notifications = (
    await db
      .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 80')
      .bind(actor.id)
      .all<Record<string, unknown>>()
  ).results.map(rowToNotification);

  const supportTickets = (
    actor.role === 'admin' || actor.role === 'ops_manager'
      ? await db.prepare('SELECT * FROM support_tickets ORDER BY created_at DESC LIMIT 80').all<Record<string, unknown>>()
      : await db
          .prepare('SELECT * FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC LIMIT 80')
          .bind(actor.id)
          .all<Record<string, unknown>>()
  ).results.map(rowToTicket);

  const visibleTeamList =
    actor.role === 'admin' || actor.role === 'ops_manager'
      ? (
          await db
            .prepare("SELECT * FROM users WHERE role IN ('admin', 'ops_manager') AND active = 1")
            .all<Record<string, unknown>>()
        ).results.map(rowToUser)
      : [actor];

  const payload: WorkspaceBootstrapPayload = {
    actor,
    availableDemoUsers: visibleTeamList,
    notifications,
    supportTickets,
  };

  if (actor.role === 'customer') {
    const customerLeads = (
      await db
        .prepare('SELECT * FROM crm_leads WHERE customer_id = ? ORDER BY created_at DESC')
        .bind(actor.id)
        .all<Record<string, unknown>>()
    ).results.map((r) => sanitizeLeadForCustomer(rowToLead(r)));

    const customerApts = (
      await db
        .prepare('SELECT * FROM appointments WHERE customer_id = ? ORDER BY proposed_date DESC')
        .bind(actor.id)
        .all<Record<string, unknown>>()
    ).results.map((r) => sanitizeAppointmentForCustomer(rowToAppointment(r)));

    const recommended = (
      await db
        .prepare("SELECT * FROM listings WHERE status = 'Active' AND approval_status = 'approved' LIMIT 6")
        .all<ListingRow>()
    ).results.map((r) => sanitizeListingForPublic(rowToManagedProperty(r)));

    payload.customerData = {
      enquiries: customerLeads,
      appointments: customerApts,
      recommendedProperties: recommended,
      savedIds,
    };
  } else if (actor.role === 'owner') {
    const ownerProperties = (
      await db
        .prepare('SELECT * FROM listings WHERE owner_id = ? ORDER BY created_at DESC')
        .bind(actor.id)
        .all<ListingRow>()
    ).results.map(rowToManagedProperty);

    const allLeads = (
      await db.prepare('SELECT property_id FROM crm_leads').all<{ property_id: string }>()
    ).results;
    const allApts = (
      await db.prepare('SELECT * FROM appointments').all<Record<string, unknown>>()
    ).results.map(rowToAppointment);

    const propSummaries: OwnerPropertySummary[] = ownerProperties.map((prop) => ({
      property: prop,
      aggregateEnquiriesCount: allLeads.filter((l) => l.property_id === prop.id).length,
      upcomingVisitsCount: allApts.filter(
        (a) =>
          a.propertyId === prop.id &&
          (a.status === 'pending_owner' || a.status === 'confirmed')
      ).length,
    }));

    const ownerPropIds = new Set(ownerProperties.map((p) => p.id));
    const visitRequests: OwnerLimitedVisitRequest[] = allApts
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
  } else {
    const allListings = (
      await db.prepare('SELECT * FROM listings ORDER BY created_at DESC').all<ListingRow>()
    ).results.map(rowToManagedProperty);
    const allUsers = (
      await db.prepare('SELECT * FROM users').all<Record<string, unknown>>()
    ).results.map(rowToUser);

    if (actor.role === 'verification_agent') {
      payload.opsData = {
        properties: allListings,
        verifications: allListings.map((l) => l.verification),
        leads: [],
        appointments: [],
        agents: [],
        owners: allUsers.filter((u) => u.role === 'owner'),
      };
    } else if (actor.role === 'sales_agent') {
      const visibleLeads = (
        await db
          .prepare(
            'SELECT * FROM crm_leads WHERE assigned_agent_id IS NULL OR assigned_agent_id = ? ORDER BY created_at DESC'
          )
          .bind(actor.id)
          .all<Record<string, unknown>>()
      ).results.map(rowToLead);
      const visibleLeadIds = new Set(visibleLeads.map((l) => l.id));
      const allApts = (
        await db.prepare('SELECT * FROM appointments ORDER BY proposed_date DESC').all<Record<string, unknown>>()
      ).results.map(rowToAppointment);
      const allDeals = (
        await db.prepare('SELECT * FROM deals ORDER BY closed_at DESC').all<Record<string, unknown>>()
      ).results.map(rowToDeal);

      payload.opsData = {
        properties: allListings,
        verifications: [],
        leads: visibleLeads,
        appointments: allApts.filter((a) => visibleLeadIds.has(a.leadId)),
        agents: allUsers.filter((u) => u.role === 'sales_agent'),
        deals: allDeals.filter((d) => visibleLeadIds.has(d.leadId)),
      };
    } else if (actor.role === 'ops_manager' || actor.role === 'admin') {
      const allLeads = (
        await db.prepare('SELECT * FROM crm_leads ORDER BY created_at DESC').all<Record<string, unknown>>()
      ).results.map(rowToLead);
      const allApts = (
        await db.prepare('SELECT * FROM appointments ORDER BY proposed_date DESC').all<Record<string, unknown>>()
      ).results.map(rowToAppointment);
      const allAudits = (
        await db
          .prepare(`SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT ${actor.role === 'admin' ? 100 : 40}`)
          .all<Record<string, unknown>>()
      ).results.map(rowToAudit);
      const allReports = (
        await db.prepare('SELECT * FROM listing_reports ORDER BY created_at DESC LIMIT 60').all<{
          id: string;
          listing_id: string;
          reason: string;
          details: string;
          created_at: string;
        }>()
      ).results.map((r) => ({
        id: r.id,
        listingId: r.listing_id,
        reason: r.reason,
        details: r.details,
        createdAt: r.created_at,
      }));

      const twoPersonTeam = allUsers.filter(
        (u) => u.role === 'admin' || u.role === 'ops_manager'
      );
      const allDeals = (
        await db.prepare('SELECT * FROM deals ORDER BY closed_at DESC').all<Record<string, unknown>>()
      ).results.map(rowToDeal);

      if (actor.role === 'ops_manager') {
        payload.opsData = {
          properties: allListings,
          verifications: allListings.map((l) => l.verification),
          leads: allLeads,
          appointments: allApts,
          agents: twoPersonTeam,
          customers: allUsers.filter((u) => u.role === 'customer'),
          owners: allUsers.filter((u) => u.role === 'owner'),
          deals: allDeals,
          auditLogs: allAudits,
          reports: allReports,
          allUsers: twoPersonTeam,
        };
      } else {
        payload.opsData = {
          properties: allListings,
          verifications: allListings.map((l) => l.verification),
          leads: allLeads,
          appointments: allApts,
          agents: twoPersonTeam,
          customers: allUsers.filter((u) => u.role === 'customer'),
          owners: allUsers.filter((u) => u.role === 'owner'),
          deals: allDeals,
          auditLogs: allAudits,
          reports: allReports,
          allUsers,
        };
      }
    }
  }

  return c.json(payload);
});

// ── Owner Endpoints ──

app.post('/api/workspace/properties/submit', async (c) => {
  const db = c.env.DB;
  const actor = c.get('authActor')!;
  if (!['owner', 'admin', 'sales_agent'].includes(actor.role)) {
    return c.json({ error: 'Only property owners or authorized staff can submit listings.' }, 403);
  }

  const body = await c.req.json<{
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
  }>();

  if (!body.title || String(body.title).trim().length < 4 || !body.rate) {
    return c.json({ error: 'Title and monthly/nightly/sale price are required.' }, 400);
  }

  const sampleRow = await db.prepare('SELECT image_url, secondary_images_json FROM listings LIMIT 1').first<{
    image_url: string;
    secondary_images_json: string;
  }>();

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
    capacityLabel: String(
      body.capacityLabel || (listingType === 'pg' ? 'Shared & Private Beds' : '2 BHK')
    ).slice(0, 60),
    imageUrl: sampleRow?.image_url || '/src/assets/images/listing_pelling_cottage_1797239766716.jpg',
    secondaryImages: safeJsonParse<string[]>(sampleRow?.secondary_images_json, []),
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
    description: String(
      body.description || 'Submitted through Property Owner Dashboard for verification.'
    ).slice(0, 500),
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
            occupancyMode: 'Single / Twin' as const,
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
            propertyStatus: 'Available' as const,
          },
        }
      : {}),
  };

  await insertPropertyStmt(db, newProperty).run();
  await pushNotification(
    db,
    'usr-admin-1',
    `New property awaiting verification · ${newProperty.title}`,
    `Submitted by ${actor.name}. Check KYC, address, and ownership records.`,
    'verification'
  );
  await appendAudit(db, actor, 'SUBMIT_PROPERTY', newId, `Submitted ${newProperty.title} for verification`);

  return c.json({ property: newProperty }, 201);
});

app.patch('/api/workspace/properties/:id/owner-update', async (c) => {
  const db = c.env.DB;
  const actor = c.get('authActor')!;
  const row = await db
    .prepare('SELECT * FROM listings WHERE id = ? LIMIT 1')
    .bind(c.req.param('id'))
    .first<ListingRow>();
  if (!row) return c.json({ error: 'Property not found' }, 404);

  const prop = rowToManagedProperty(row);
  if (actor.role !== 'admin' && actor.role !== 'ops_manager' && prop.ownerId !== actor.id) {
    return c.json({ error: 'Forbidden: you can only manage your own property inventory.' }, 403);
  }

  const body = await c.req.json<{
    action: 'update_pg_beds' | 'request_status_change' | 'request_edit' | 'request_removal';
    occupiedBeds?: number;
    totalBeds?: number;
    requestedStatus?: ManagedProperty['pendingStatusRequest'];
    editSummary?: string;
  }>();

  if (body.action === 'update_pg_beds' && prop.pgDetails) {
    const total = Math.max(1, Number(body.totalBeds ?? prop.pgDetails.totalBeds));
    const occupied = Math.min(total, Math.max(0, Number(body.occupiedBeds ?? prop.pgDetails.occupiedBeds)));
    prop.pgDetails.totalBeds = total;
    prop.pgDetails.occupiedBeds = occupied;
    await appendAudit(db, actor, 'UPDATE_PG_BEDS', prop.id, `Updated beds: ${occupied}/${total} occupied`);
  } else if (body.action === 'request_status_change' && body.requestedStatus) {
    prop.pendingStatusRequest = body.requestedStatus;
    await appendAudit(db, actor, 'REQUEST_STATUS_CHANGE', prop.id, `Requested status: ${body.requestedStatus}`);
    await pushNotification(
      db,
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
    await appendAudit(db, actor, 'REQUEST_LISTING_EDIT', prop.id, `Submitted edit for reapproval: ${prop.pendingEditSummary}`);
  } else if (body.action === 'request_removal') {
    prop.pendingStatusRequest = 'Remove Listing';
    await appendAudit(db, actor, 'REQUEST_REMOVAL', prop.id, 'Requested removal of verified listing');
  }

  await db
    .prepare(
      `UPDATE listings
       SET pg_details_json = ?, pending_status_request = ?, pending_edit_summary = ?, approval_status = ?, updated_at = ?
       WHERE id = ?`
    )
    .bind(
      prop.pgDetails ? JSON.stringify(prop.pgDetails) : null,
      prop.pendingStatusRequest ?? null,
      prop.pendingEditSummary ?? null,
      prop.approvalStatus,
      new Date().toISOString(),
      prop.id
    )
    .run();

  return c.json({ property: prop });
});

app.patch('/api/workspace/appointments/:id/owner-response', async (c) => {
  const db = c.env.DB;
  const actor = c.get('authActor')!;
  const aptRow = await db
    .prepare('SELECT * FROM appointments WHERE id = ? LIMIT 1')
    .bind(c.req.param('id'))
    .first<Record<string, unknown>>();
  if (!aptRow) return c.json({ error: 'Appointment not found' }, 404);
  const apt = rowToAppointment(aptRow);

  const propRow = await db
    .prepare('SELECT owner_id FROM listings WHERE id = ? LIMIT 1')
    .bind(apt.propertyId)
    .first<{ owner_id: string }>();
  if (actor.role !== 'admin' && actor.role !== 'ops_manager' && propRow?.owner_id !== actor.id) {
    return c.json({ error: 'Only the property owner or operations staff can respond.' }, 403);
  }

  const { decision, ownerNote } = await c.req.json<{
    decision: 'confirm' | 'reschedule';
    ownerNote?: string;
  }>();
  const nextStatus = decision === 'confirm' ? 'confirmed' : 'rescheduled';
  const nextNote = ownerNote ? ownerNote.slice(0, 200) : apt.ownerNote ?? null;

  await db
    .prepare('UPDATE appointments SET status = ?, owner_note = ? WHERE id = ?')
    .bind(nextStatus, nextNote, apt.id)
    .run();

  if (decision === 'confirm') {
    const leadRow = await db
      .prepare('SELECT * FROM crm_leads WHERE id = ? LIMIT 1')
      .bind(apt.leadId)
      .first<Record<string, unknown>>();
    if (leadRow) {
      const lead = rowToLead(leadRow);
      const now = new Date().toISOString();
      const steps = buildCustomerSteps('visit_scheduled');
      const timeline = lead.internalTimeline ?? [];
      timeline.push({
        id: `act-${crypto.randomUUID().slice(0, 8)}`,
        timestamp: now,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        kind: 'appointment',
        summary: `Owner confirmed visit slot (${apt.proposedDate} · ${apt.proposedSlot}).`,
        internalOnly: true,
      });
      await db
        .prepare(
          'UPDATE crm_leads SET stage = ?, updated_at = ?, customer_steps_json = ?, internal_timeline_json = ? WHERE id = ?'
        )
        .bind('visit_scheduled', now, JSON.stringify(steps), JSON.stringify(timeline), lead.id)
        .run();

      await pushNotification(
        db,
        lead.customerId,
        `Property visit confirmed · ${lead.enquiryCode}`,
        `Visit for ${apt.propertyTitle} is confirmed for ${apt.proposedDate} (${apt.proposedSlot}).`,
        'visit'
      );
    }
  }

  await appendAudit(db, actor, 'OWNER_VISIT_RESPONSE', apt.id, `Owner marked appointment ${nextStatus}`);
  return c.json({ ok: true, status: nextStatus });
});

// ── Verification Agent & Admin Approval Endpoints ──

app.patch('/api/workspace/verifications/:propertyId', async (c) => {
  const db = c.env.DB;
  const actor = c.get('authActor')!;
  if (!['verification_agent', 'admin', 'ops_manager'].includes(actor.role)) {
    return c.json({ error: 'Verification permissions required.' }, 403);
  }

  const row = await db
    .prepare('SELECT * FROM listings WHERE id = ? LIMIT 1')
    .bind(c.req.param('propertyId'))
    .first<ListingRow>();
  if (!row) return c.json({ error: 'Property not found' }, 404);
  const prop = rowToManagedProperty(row);

  const body = await c.req.json<{
    ownerKycStatus?: 'verified' | 'pending' | 'rejected';
    addressVerified?: boolean;
    ownershipDocStatus?: 'verified' | 'pending' | 'rejected';
    verificationNotes?: string;
    rejectionReason?: string;
    decision:
      | 'approve_verification'
      | 'admin_publish'
      | 'request_changes'
      | 'reject'
      | 'suspend'
      | 'approve_status_request';
  }>();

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
      return c.json({ error: 'Only Admin / Founder can publish approved properties.' }, 403);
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
      return c.json({ error: 'Only Admin / Founder can suspend listings.' }, 403);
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

  await db
    .prepare(
      `UPDATE listings
       SET status = ?, approval_status = ?, verification_json = ?, pending_edit_summary = ?, pending_status_request = ?, updated_at = ?
       WHERE id = ?`
    )
    .bind(
      prop.status,
      prop.approvalStatus,
      JSON.stringify(prop.verification),
      prop.pendingEditSummary ?? null,
      prop.pendingStatusRequest ?? null,
      new Date().toISOString(),
      prop.id
    )
    .run();

  await pushNotification(
    db,
    prop.ownerId,
    `Listing verification update · ${prop.title}`,
    `Status updated to "${prop.approvalStatus.replace(/_/g, ' ')}" by ${actor.name}.`,
    'verification'
  );
  await appendAudit(db, actor, 'VERIFY_PROPERTY', prop.id, `Decision: ${body.decision} -> ${prop.approvalStatus}`);

  return c.json({ property: prop });
});

app.patch('/api/workspace/verifications/:propertyId/assign', async (c) => {
  const db = c.env.DB;
  const actor = c.get('authActor')!;
  if (!['admin', 'ops_manager', 'verification_agent'].includes(actor.role)) {
    return c.json({ error: 'Operations permissions required.' }, 403);
  }
  const row = await db
    .prepare('SELECT * FROM listings WHERE id = ? LIMIT 1')
    .bind(c.req.param('propertyId'))
    .first<ListingRow>();
  if (!row) return c.json({ error: 'Property not found' }, 404);
  const prop = rowToManagedProperty(row);

  const { operatorId } = await c.req.json<{ operatorId: string }>();
  const opRow = await db
    .prepare('SELECT * FROM users WHERE id = ? LIMIT 1')
    .bind(operatorId)
    .first<Record<string, unknown>>();
  if (!opRow) return c.json({ error: 'Operator not found' }, 400);
  const operator = rowToUser(opRow);

  prop.verification.assignedToId = operator.id;
  prop.verification.assignedToName = operator.name;

  await db
    .prepare('UPDATE listings SET verification_json = ?, updated_at = ? WHERE id = ?')
    .bind(JSON.stringify(prop.verification), new Date().toISOString(), prop.id)
    .run();

  await pushNotification(
    db,
    operator.id,
    `Verification assigned · ${prop.title}`,
    `${actor.name} routed field/document verification for ${prop.title} (${prop.locality}) to you.`,
    'verification'
  );
  await appendAudit(db, actor, 'ASSIGN_VERIFICATION', prop.id, `Assigned verification to ${operator.name}`);

  return c.json({ property: prop });
});

// ── CRM Operations Endpoints ──

app.patch('/api/workspace/leads/:id/assign', async (c) => {
  const db = c.env.DB;
  const actor = c.get('authActor')!;
  if (!['admin', 'ops_manager'].includes(actor.role)) {
    return c.json({ error: 'Only Admin or Operations Manager can reassign leads.' }, 403);
  }
  const leadRow = await db
    .prepare('SELECT * FROM crm_leads WHERE id = ? LIMIT 1')
    .bind(c.req.param('id'))
    .first<Record<string, unknown>>();
  if (!leadRow) return c.json({ error: 'Lead not found' }, 404);
  const lead = rowToLead(leadRow);

  const { agentId } = await c.req.json<{ agentId: string }>();
  const agentRow = await db
    .prepare('SELECT * FROM users WHERE id = ? LIMIT 1')
    .bind(agentId)
    .first<Record<string, unknown>>();
  if (!agentRow) return c.json({ error: 'Agent not found' }, 400);
  const agent = rowToUser(agentRow);

  const now = new Date().toISOString();
  lead.assignedAgentId = agent.id;
  lead.assignedAgentName = agent.name;
  lead.updatedAt = now;
  lead.internalTimeline = lead.internalTimeline ?? [];
  lead.internalTimeline.push({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: now,
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    kind: 'assignment',
    summary: `Assigned lead to ${agent.name}.`,
    internalOnly: true,
  });

  await db
    .prepare(
      'UPDATE crm_leads SET assigned_agent_id = ?, assigned_agent_name = ?, updated_at = ?, internal_timeline_json = ? WHERE id = ?'
    )
    .bind(agent.id, agent.name, now, JSON.stringify(lead.internalTimeline), lead.id)
    .run();

  await pushNotification(
    db,
    agent.id,
    `Lead Assigned · ${lead.enquiryCode}`,
    `${lead.propertyTitle} (${lead.locality}) assigned to you by ${actor.name}.`,
    'enquiry'
  );
  await appendAudit(db, actor, 'ASSIGN_LEAD', lead.enquiryCode, `Assigned to ${agent.name}`);

  return c.json({ lead });
});

app.patch('/api/workspace/leads/:id/stage', async (c) => {
  const db = c.env.DB;
  const actor = c.get('authActor')!;
  if (!['admin', 'ops_manager', 'sales_agent'].includes(actor.role)) {
    return c.json({ error: 'Sales or Operations role required.' }, 403);
  }
  const leadRow = await db
    .prepare('SELECT * FROM crm_leads WHERE id = ? LIMIT 1')
    .bind(c.req.param('id'))
    .first<Record<string, unknown>>();
  if (!leadRow) return c.json({ error: 'Lead not found' }, 404);
  const lead = rowToLead(leadRow);

  const { stage, internalNote, matchPropertyId } = await c.req.json<{
    stage: CrmLeadStage;
    internalNote?: string;
    matchPropertyId?: string;
  }>();

  const now = new Date().toISOString();
  lead.stage = stage;
  lead.updatedAt = now;
  lead.customerSteps = buildCustomerSteps(stage);

  if (matchPropertyId && !lead.matchedPropertyIds.includes(matchPropertyId)) {
    lead.matchedPropertyIds.push(matchPropertyId);
  }

  lead.internalTimeline = lead.internalTimeline ?? [];
  lead.internalTimeline.push({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: now,
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    kind: 'status_change',
    summary: internalNote ? `Stage -> ${stage}. Note: ${internalNote}` : `Moved stage to ${stage}.`,
    internalOnly: true,
  });

  await db
    .prepare(
      `UPDATE crm_leads
       SET stage = ?, updated_at = ?, matched_property_ids_json = ?, customer_steps_json = ?, internal_timeline_json = ?
       WHERE id = ?`
    )
    .bind(
      stage,
      now,
      JSON.stringify(lead.matchedPropertyIds),
      JSON.stringify(lead.customerSteps),
      JSON.stringify(lead.internalTimeline),
      lead.id
    )
    .run();

  const propRow = await db
    .prepare('SELECT * FROM listings WHERE id = ? LIMIT 1')
    .bind(lead.propertyId)
    .first<ListingRow>();
  if (propRow) {
    const prop = rowToManagedProperty(propRow);
    if (stage === 'closed_won') {
      if (prop.listingType === 'pg' && prop.pgDetails) {
        prop.pgDetails.occupiedBeds = Math.min(
          prop.pgDetails.totalBeds,
          prop.pgDetails.occupiedBeds + 1
        );
      } else if (prop.listingType === 'sale') {
        prop.status = 'Occupied';
        prop.approvalStatus = 'rented_or_sold';
        if (prop.saleDetails) prop.saleDetails.propertyStatus = 'Sold';
      } else {
        prop.status = 'Occupied';
        prop.approvalStatus = 'rented_or_sold';
      }
      await db
        .prepare(
          'UPDATE listings SET status = ?, approval_status = ?, pg_details_json = ?, sale_details_json = ?, updated_at = ? WHERE id = ?'
        )
        .bind(
          prop.status,
          prop.approvalStatus,
          prop.pgDetails ? JSON.stringify(prop.pgDetails) : null,
          prop.saleDetails ? JSON.stringify(prop.saleDetails) : null,
          now,
          prop.id
        )
        .run();

      const existingDeal = await db
        .prepare('SELECT id FROM deals WHERE lead_id = ? LIMIT 1')
        .bind(lead.id)
        .first<{ id: string }>();
      if (!existingDeal) {
        const pct = prop.listingType === 'sale' ? 2 : 8;
        const val = prop.rate;
        await db
          .prepare(
            `INSERT INTO deals (
              id, lead_id, enquiry_code, property_id, property_title, listing_type,
              deal_value, commission_rate_pct, commission_amount, payment_status, outcome, closed_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'closed_won', ?)`
          )
          .bind(
            `deal-${crypto.randomUUID().slice(0, 8)}`,
            lead.id,
            lead.enquiryCode,
            prop.id,
            prop.title,
            prop.listingType,
            val,
            pct,
            Math.round((val * pct) / 100),
            now
          )
          .run();
      } else {
        await db
          .prepare("UPDATE deals SET outcome = 'closed_won', closed_at = ? WHERE id = ?")
          .bind(now, existingDeal.id)
          .run();
      }
    } else if (stage === 'closed_lost') {
      const nextApproval = prop.approvalStatus === 'rented_or_sold' ? 'approved' : prop.approvalStatus;
      await db
        .prepare("UPDATE listings SET status = 'Active', approval_status = ?, updated_at = ? WHERE id = ?")
        .bind(nextApproval, now, prop.id)
        .run();
    }
  }

  await pushNotification(
    db,
    lead.customerId,
    `Enquiry update · ${lead.enquiryCode}`,
    `Status updated: ${lead.customerSteps.find((s) => s.state === 'current')?.title ?? stage}.`,
    'enquiry'
  );
  await appendAudit(db, actor, 'UPDATE_LEAD_STAGE', lead.enquiryCode, `Stage -> ${stage}`);

  return c.json({ lead });
});

app.post('/api/workspace/leads/:id/notes', async (c) => {
  const db = c.env.DB;
  const actor = c.get('authActor')!;
  if (!['admin', 'ops_manager', 'sales_agent'].includes(actor.role)) {
    return c.json({ error: 'Only Sales or Operations staff can add internal CRM notes.' }, 403);
  }
  const leadRow = await db
    .prepare('SELECT * FROM crm_leads WHERE id = ? LIMIT 1')
    .bind(c.req.param('id'))
    .first<Record<string, unknown>>();
  if (!leadRow) return c.json({ error: 'Lead not found' }, 404);
  const lead = rowToLead(leadRow);

  const { kind, summary } = await c.req.json<{
    kind: 'call' | 'message' | 'note';
    summary: string;
  }>();
  if (!summary || summary.trim().length < 2) {
    return c.json({ error: 'Note summary cannot be empty.' }, 400);
  }
  const now = new Date().toISOString();
  lead.internalTimeline = lead.internalTimeline ?? [];
  lead.internalTimeline.push({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: now,
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    kind: kind || 'note',
    summary: summary.trim().slice(0, 400),
    internalOnly: true,
  });
  lead.updatedAt = now;

  await db
    .prepare('UPDATE crm_leads SET updated_at = ?, internal_timeline_json = ? WHERE id = ?')
    .bind(now, JSON.stringify(lead.internalTimeline), lead.id)
    .run();

  return c.json({ lead }, 201);
});

app.post('/api/workspace/appointments', async (c) => {
  const db = c.env.DB;
  const actor = c.get('authActor')!;
  if (!['admin', 'ops_manager', 'sales_agent'].includes(actor.role)) {
    return c.json({ error: 'Only Sales or Operations staff can schedule visits.' }, 403);
  }
  const { leadId, propertyId, proposedDate, proposedSlot, agentNote } = await c.req.json<{
    leadId: string;
    propertyId: string;
    proposedDate: string;
    proposedSlot: string;
    agentNote?: string;
  }>();

  const leadRow = await db
    .prepare('SELECT * FROM crm_leads WHERE id = ? LIMIT 1')
    .bind(leadId)
    .first<Record<string, unknown>>();
  if (!leadRow) return c.json({ error: 'Lead or property not found.' }, 404);
  const lead = rowToLead(leadRow);

  const propRow =
    (await db.prepare('SELECT * FROM listings WHERE id = ? LIMIT 1').bind(propertyId).first<ListingRow>()) ??
    (await db.prepare('SELECT * FROM listings WHERE id = ? LIMIT 1').bind(lead.propertyId).first<ListingRow>());
  if (!propRow) return c.json({ error: 'Lead or property not found.' }, 404);
  const prop = rowToManagedProperty(propRow);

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

  await db
    .prepare(
      `INSERT INTO appointments (
        id, lead_id, enquiry_code, property_id, property_title, locality,
        proposed_date, proposed_slot, status, owner_note, agent_note,
        customer_id, customer_name, customer_phone
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?)`
    )
    .bind(
      apt.id,
      apt.leadId,
      apt.enquiryCode,
      apt.propertyId,
      apt.propertyTitle,
      apt.locality,
      apt.proposedDate,
      apt.proposedSlot,
      apt.status,
      apt.agentNote ?? null,
      apt.customerId,
      apt.customerName ?? null,
      apt.customerPhone ?? null
    )
    .run();

  const now = new Date().toISOString();
  const steps = buildCustomerSteps('visit_scheduled');
  lead.internalTimeline = lead.internalTimeline ?? [];
  lead.internalTimeline.push({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: now,
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    kind: 'appointment',
    summary: `Scheduled visit on ${proposedDate} (${proposedSlot}) — awaiting owner slot confirmation.`,
    internalOnly: true,
  });

  await db
    .prepare(
      'UPDATE crm_leads SET stage = ?, updated_at = ?, customer_steps_json = ?, internal_timeline_json = ? WHERE id = ?'
    )
    .bind('visit_scheduled', now, JSON.stringify(steps), JSON.stringify(lead.internalTimeline), lead.id)
    .run();

  await pushNotification(
    db,
    prop.ownerId,
    `New Visit Request · ${prop.title}`,
    `Asquid Operations proposed ${proposedDate} (${proposedSlot}). Confirm slot in Visit Requests.`,
    'visit'
  );
  await pushNotification(
    db,
    lead.customerId,
    `Visit requested · ${lead.enquiryCode}`,
    `Proposed viewing for ${prop.title} on ${proposedDate} (${proposedSlot}).`,
    'visit'
  );
  await appendAudit(db, actor, 'SCHEDULE_VISIT', apt.id, `Scheduled ${lead.enquiryCode} on ${proposedDate}`);

  return c.json({ appointment: apt }, 201);
});

app.patch('/api/workspace/deals/:id', async (c) => {
  const db = c.env.DB;
  const actor = c.get('authActor')!;
  if (actor.role !== 'admin') {
    return c.json({ error: 'Only Admin / Founder can update commission settlement records.' }, 403);
  }
  const dealRow = await db
    .prepare('SELECT * FROM deals WHERE id = ? LIMIT 1')
    .bind(c.req.param('id'))
    .first<Record<string, unknown>>();
  if (!dealRow) return c.json({ error: 'Deal not found' }, 404);
  const deal = rowToDeal(dealRow);

  const { paymentStatus } = await c.req.json<{ paymentStatus: DealRecord['paymentStatus'] }>();
  deal.paymentStatus = paymentStatus;
  await db
    .prepare('UPDATE deals SET payment_status = ? WHERE id = ?')
    .bind(paymentStatus, deal.id)
    .run();

  await appendAudit(db, actor, 'UPDATE_COMMISSION_PAYMENT', deal.id, `Marked payment ${paymentStatus}`);
  return c.json({ deal });
});

app.post('/api/workspace/tickets', async (c) => {
  const db = c.env.DB;
  const actor = c.get('authActor')!;
  const { subject, message } = await c.req.json<{ subject?: string; message?: string }>();
  if (!subject || !message) {
    return c.json({ error: 'Subject and message are required.' }, 400);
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

  await db
    .prepare(
      `INSERT INTO support_tickets (id, user_id, user_name, user_role, subject, message, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`
    )
    .bind(
      ticket.id,
      ticket.userId,
      ticket.userName,
      ticket.userRole,
      ticket.subject,
      ticket.message,
      ticket.createdAt
    )
    .run();

  return c.json({ ticket }, 201);
});

app.patch('/api/workspace/tickets/:id', async (c) => {
  const db = c.env.DB;
  const actor = c.get('authActor')!;
  if (!['admin', 'ops_manager'].includes(actor.role)) {
    return c.json({ error: 'Operations permissions required.' }, 403);
  }
  const ticketRow = await db
    .prepare('SELECT * FROM support_tickets WHERE id = ? LIMIT 1')
    .bind(c.req.param('id'))
    .first<Record<string, unknown>>();
  if (!ticketRow) return c.json({ error: 'Ticket not found' }, 404);
  const ticket = rowToTicket(ticketRow);

  const { status } = await c.req.json<{ status?: SupportTicket['status'] }>();
  if (status && ['open', 'in_review', 'resolved'].includes(status)) {
    ticket.status = status;
    await db
      .prepare('UPDATE support_tickets SET status = ? WHERE id = ?')
      .bind(status, ticket.id)
      .run();
    await appendAudit(db, actor, 'UPDATE_TICKET', ticket.id, `Updated support ticket ${ticket.id} -> ${status}`);
  }
  return c.json({ ticket });
});

app.patch('/api/workspace/users/:id', async (c) => {
  const db = c.env.DB;
  const actor = c.get('authActor')!;
  if (actor.role !== 'admin') {
    return c.json({ error: 'Only Admin / Founder can govern account access and credentials.' }, 403);
  }
  const targetRow = await db
    .prepare('SELECT * FROM users WHERE id = ? LIMIT 1')
    .bind(c.req.param('id'))
    .first<Record<string, unknown>>();
  if (!targetRow) {
    return c.json({ error: 'User account not found.' }, 404);
  }
  const target = rowToUser(targetRow);

  const body = await c.req.json<{
    active?: boolean;
    kycStatus?: 'verified' | 'pending' | 'rejected';
    role?: UserRole;
    newPassword?: string;
  }>();

  if (target.id === actor.id && body.active === false) {
    return c.json({ error: 'You cannot deactivate your own active admin account.' }, 400);
  }
  if (target.id === actor.id && body.role && body.role !== 'admin') {
    return c.json({ error: 'You cannot downgrade your own admin role.' }, 400);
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

  await db
    .prepare('UPDATE users SET active = ?, kyc_status = ?, role = ? WHERE id = ?')
    .bind(target.active ? 1 : 0, target.kycStatus || 'verified', target.role, target.id)
    .run();

  const existingCred = await db
    .prepare('SELECT password_hash, token_version FROM auth_credentials WHERE user_id = ? LIMIT 1')
    .bind(target.id)
    .first<{ password_hash: string; token_version?: number }>();
  const currentVersion =
    typeof existingCred?.token_version === 'number' && existingCred.token_version >= 1
      ? existingCred.token_version
      : 1;
  const nextVersion = currentVersion + 1;
  const now = new Date().toISOString();

  if (body.newPassword !== undefined && body.newPassword !== '') {
    if (body.newPassword.length < 8) {
      return c.json({ error: 'Password must be at least 8 characters.' }, 400);
    }
    const nextHash = await hashPassword(body.newPassword);
    await db
      .prepare(
        `INSERT INTO auth_credentials (user_id, password_hash, token_version, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET password_hash = excluded.password_hash, token_version = excluded.token_version, updated_at = excluded.updated_at`
      )
      .bind(target.id, nextHash, nextVersion, now)
      .run();
    changes.push('reset password');
  } else if (shouldBumpVersion && existingCred) {
    await db
      .prepare('UPDATE auth_credentials SET token_version = ?, updated_at = ? WHERE user_id = ?')
      .bind(nextVersion, now, target.id)
      .run();
  }

  await appendAudit(
    db,
    actor,
    'GOVERN_USER_ACCOUNT',
    target.id,
    changes.length > 0 ? `${target.name}: ${changes.join(', ')}` : `Reviewed ${target.name}`
  );
  return c.json({ user: target });
});

app.post('/api/workspace/notifications/read', async (c) => {
  const db = c.env.DB;
  const actor = c.get('authActor')!;
  await db
    .prepare('UPDATE notifications SET read = 1 WHERE user_id = ?')
    .bind(actor.id)
    .run();
  return c.json({ ok: true });
});

// ── Dynamic Server-Side SEO, OpenGraph, Twitter Cards & Schema.org JSON-LD ──

interface RouteSeoMeta {
  title: string;
  description: string;
  canonicalPath: string;
  image?: string;
  imageAlt?: string;
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function injectPageSeo(html: string, origin: string, meta: RouteSeoMeta): string {
  const canonicalUrl = `${origin}${meta.canonicalPath}`;
  const imageUrl = meta.image
    ? meta.image.startsWith('http')
      ? meta.image
      : `${origin}${meta.image.startsWith('/') ? meta.image : `/${meta.image}`}`
    : `${origin}/og-cover.jpg`;
  const imageAlt =
    meta.imageAlt || 'Kanchenjunga valley homestay and architectural mountain retreat in Sikkim';
  const robotsValue = meta.noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  const stripped = html
    .replace(/<title>[\s\S]*?<\/title>/gi, '')
    .replace(/<link[^>]+rel=["']canonical["'][^>]*\/?>/gi, '')
    .replace(/<meta[^>]+name=["'](?:description|robots|twitter:[^"']+)["'][^>]*\/?>/gi, '')
    .replace(/<meta[^>]+property=["']og:[^"']+["'][^>]*\/?>/gi, '')
    .replace(/<script[^>]+id=["']asquid-seo-jsonld["'][^>]*>[\s\S]*?<\/script>/gi, '');

  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<link rel="canonical" href="${esc(canonicalUrl)}" />`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    `<meta name="robots" content="${esc(robotsValue)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Azure Squid Properties" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    `<meta property="og:url" content="${esc(canonicalUrl)}" />`,
    `<meta property="og:image" content="${esc(imageUrl)}" />`,
    `<meta property="og:image:alt" content="${esc(imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(meta.title)}" />`,
    `<meta name="twitter:description" content="${esc(meta.description)}" />`,
    `<meta name="twitter:image" content="${esc(imageUrl)}" />`,
    `<meta name="twitter:image:alt" content="${esc(imageAlt)}" />`,
  ];

  if (meta.jsonLd) {
    tags.push(
      `<script id="asquid-seo-jsonld" type="application/ld+json">${JSON.stringify(meta.jsonLd)}</script>`
    );
  }

  return stripped.replace(/<\/head>/i, `    ${tags.join('\n    ')}\n  </head>`);
}

async function serveSeoHtml(
  c: { req: { url: string }; env: Env; body: (data: string, status?: number, headers?: Record<string, string>) => Response },
  meta: RouteSeoMeta,
  cacheControl = 'public, max-age=60, s-maxage=300, stale-while-revalidate=600'
) {
  const assetRes = await c.env.ASSETS.fetch(new Request(new URL('/index.html', c.req.url)));
  const html = await assetRes.text();
  const origin = new URL(c.req.url).origin;
  return c.body(injectPageSeo(html, origin, meta), 200, {
    'Content-Type': 'text/html; charset=UTF-8',
    'Cache-Control': meta.noindex ? 'private, no-store' : cacheControl,
  });
}

app.get('/listing/:id', async (c) => {
  await ensureSeeded(c.env.DB);
  const id = c.req.param('id');
  const row = await c.env.DB.prepare(
    "SELECT * FROM listings WHERE (id = ? OR slug = ?) AND approval_status = 'approved' LIMIT 1"
  )
    .bind(id, id)
    .first<ListingRow>();
  if (!row) {
    return serveSeoHtml(
      c,
      {
        title: 'Listing Unavailable | Azure Squid Properties',
        description: 'Explore active verified homestays, workations, PGs, and land across Sikkim and Darjeeling.',
        canonicalPath: `/listing/${id}`,
        noindex: true,
      },
      'public, max-age=30'
    );
  }

  const prop = rowToManagedProperty(row);
  const origin = new URL(c.req.url).origin;
  const unitSuffix = prop.cadence === 'sale' ? '' : `/${prop.cadence}`;
  const title = `${prop.title} — ₹${prop.rate.toLocaleString('en-IN')}${unitSuffix} in ${prop.locality} | Azure Squid`;
  const desc = `${prop.subtitle} · ${prop.capacityLabel} in ${prop.locality}. Verified by Azure Squid Properties.`.slice(0, 160);
  const schemaType = prop.cadence === 'night' ? 'LodgingBusiness' : 'RealEstateListing';
  const allPhotos = [prop.imageUrl, ...prop.secondaryImages].map((u) =>
    u.startsWith('http') ? u : `${origin}${u}`
  );

  return serveSeoHtml(c, {
    title,
    description: desc,
    canonicalPath: `/listing/${prop.id}`,
    image: prop.imageUrl,
    imageAlt: `${prop.title} in ${prop.locality}`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': schemaType,
          name: prop.title,
          description: prop.description,
          url: `${origin}/listing/${prop.id}`,
          image: allPhotos,
          address: {
            '@type': 'PostalAddress',
            addressLocality: prop.locality,
            addressRegion: 'Sikkim',
            addressCountry: 'IN',
          },
          geo: {
            '@type': 'GeoCoordinates',
            latitude: prop.latitude,
            longitude: prop.longitude,
          },
          offers: {
            '@type': 'Offer',
            price: prop.rate,
            priceCurrency: 'INR',
            availability:
              prop.status === 'Active'
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
            url: `${origin}/listing/${prop.id}`,
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: prop.locality,
              item: `${origin}/explore?cluster=${prop.clusterId}`,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: prop.title,
              item: `${origin}/listing/${prop.id}`,
            },
          ],
        },
      ],
    },
  });
});

app.get('/explore', (c) =>
  serveSeoHtml(c, {
    title: 'Explore Stays, PGs & Land in Sikkim | Azure Squid',
    description:
      'Filter verified homestays, fiber-ready workation suites, student PGs, long-term flats, and surveyed land across Sikkim & Darjeeling.',
    canonicalPath: '/explore',
  })
);

app.get('/locations', (c) =>
  serveSeoHtml(c, {
    title: 'Sikkim & Darjeeling Locations & Permits | Azure Squid',
    description:
      'Explore East, West, South & North Sikkim and Darjeeling foothills with elevation ranges, transit hubs, and PAP/ILP permit guidance.',
    canonicalPath: '/locations',
  })
);

app.get('/demands', (c) =>
  serveSeoHtml(c, {
    title: 'Sikkim & Darjeeling Property Demand Board | Azure Squid',
    description:
      'Post your stay, PG, flat, or plot requirements in Sikkim and Darjeeling so verified local hosts and owners can respond directly.',
    canonicalPath: '/demands',
  })
);

app.get('/terms', (c) =>
  serveSeoHtml(c, {
    title: 'Terms & Platform Norms | Azure Squid Properties',
    description:
      'Intermediary platform terms, mountain stay safety advisories, and listing guidelines for Azure Squid Properties.',
    canonicalPath: '/terms',
  })
);

app.get('/privacy', (c) =>
  serveSeoHtml(c, {
    title: 'Privacy Policy | Azure Squid Properties',
    description:
      'How Azure Squid Properties handles shortlists, Demand Board posts, and managed property enquiries.',
    canonicalPath: '/privacy',
  })
);

app.get('/saved', (c) =>
  serveSeoHtml(c, {
    title: 'Saved Shortlist | Azure Squid Properties',
    description: 'Your personal shortlist of saved Sikkim & Darjeeling spaces.',
    canonicalPath: '/saved',
    noindex: true,
  })
);

app.get('/dashboard', (c) =>
  serveSeoHtml(c, {
    title: 'Operations Portal | Azure Squid Properties',
    description: 'Role-scoped Azure Squid workspace.',
    canonicalPath: '/dashboard',
    noindex: true,
  })
);

app.get('/login', (c) =>
  serveSeoHtml(c, {
    title: 'Sign In | Azure Squid Properties',
    description: 'Sign in or create an Azure Squid Properties account.',
    canonicalPath: '/login',
    noindex: true,
  })
);

app.get('/robots.txt', (c) => {
  const origin = new URL(c.req.url).origin;
  return c.text(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      'Disallow: /dashboard',
      'Disallow: /saved',
      `Sitemap: ${origin}/sitemap.xml`,
      '',
    ].join('\n'),
    200,
    { 'Cache-Control': 'public, max-age=3600, s-maxage=3600' }
  );
});

app.get('/sitemap.xml', async (c) => {
  await ensureSeeded(c.env.DB);
  const origin = new URL(c.req.url).origin;
  const { results } = await c.env.DB.prepare(
    "SELECT id, title, image_url, updated_at FROM listings WHERE status = 'Active' AND approval_status = 'approved'"
  ).all<{ id: string; title: string; image_url: string; updated_at: string }>();

  const staticPages = [
    { path: '', changefreq: 'daily', priority: '1.0' },
    { path: '/explore', changefreq: 'daily', priority: '0.9' },
    { path: '/locations', changefreq: 'weekly', priority: '0.8' },
    { path: '/demands', changefreq: 'daily', priority: '0.7' },
    { path: '/terms', changefreq: 'monthly', priority: '0.3' },
    { path: '/privacy', changefreq: 'monthly', priority: '0.3' },
  ];

  const staticXml = staticPages.map(
    (p) =>
      `  <url>\n    <loc>${esc(`${origin}${p.path}`)}</loc>\n    <changefreq>${p.changefreq}</changefreq>\n    <priority>${p.priority}</priority>\n  </url>`
  );

  const listingXml = results.map((r) => {
    const imgUrl = r.image_url?.startsWith('http') ? r.image_url : `${origin}${r.image_url}`;
    const lastmod = r.updated_at ? `<lastmod>${esc(r.updated_at.slice(0, 10))}</lastmod>` : '';
    return [
      '  <url>',
      `    <loc>${esc(`${origin}/listing/${r.id}`)}</loc>`,
      lastmod ? `    ${lastmod}` : '',
      '    <changefreq>weekly</changefreq>',
      '    <priority>0.85</priority>',
      r.image_url
        ? `    <image:image>\n      <image:loc>${esc(imgUrl)}</image:loc>\n      <image:title>${esc(r.title)}</image:title>\n    </image:image>`
        : '',
      '  </url>',
    ]
      .filter(Boolean)
      .join('\n');
  });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...staticXml,
    ...listingXml,
    '</urlset>',
  ].join('\n');

  return c.body(xml, 200, {
    'Content-Type': 'application/xml; charset=UTF-8',
    'Cache-Control': 'public, max-age=300, s-maxage=900',
  });
});

app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;

