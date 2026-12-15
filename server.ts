import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { INITIAL_PROPERTIES } from './src/data/sikkimProperties.ts';
import { INITIAL_DEMANDS } from './src/data/sikkimDemands.ts';
import type { DemandItem, PropertyListing, WhatsAppInquiryRecord } from './src/types/property.ts';

interface LocalD1Store {
  listings: PropertyListing[];
  demands: DemandItem[];
  inquiries: WhatsAppInquiryRecord[];
  savedBySession: Record<string, string[]>;
  reports: Array<{ id: string; listingId: string; reason: string; details: string; createdAt: string }>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'sikkim-d1.json');

function loadStore(): LocalD1Store {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial: LocalD1Store = {
      listings: INITIAL_PROPERTIES,
      demands: INITIAL_DEMANDS,
      inquiries: [],
      savedBySession: {},
      reports: [],
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalD1Store>;
    const existingListings = parsed.listings && parsed.listings.length > 0 ? parsed.listings : [];
    const byId = new Map(existingListings.map((item) => [item.id, item]));
    const mergedListings: PropertyListing[] = INITIAL_PROPERTIES.map((seed) => byId.get(seed.id) ?? seed);
    for (const item of existingListings) {
      if (!INITIAL_PROPERTIES.some((seed) => seed.id === item.id)) {
        mergedListings.push(item);
      }
    }
    return {
      listings: mergedListings,
      demands: parsed.demands && parsed.demands.length > 0 ? parsed.demands : INITIAL_DEMANDS,
      inquiries: parsed.inquiries ?? [],
      savedBySession: parsed.savedBySession ?? {},
      reports: parsed.reports ?? [],
    };
  } catch {
    return {
      listings: INITIAL_PROPERTIES,
      demands: INITIAL_DEMANDS,
      inquiries: [],
      savedBySession: {},
      reports: [],
    };
  }
}

function saveStore(store: LocalD1Store): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(store, null, 2), 'utf8');
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, engine: 'cloudflare-d1-local-bridge' });
  });

  app.get('/api/listings', (req, res) => {
    const store = loadStore();
    const category = String(req.query.category || 'all');
    const cluster = String(req.query.cluster || 'all');
    const locality = String(req.query.locality || 'all');
    const cadence = String(req.query.cadence || 'all');
    const q = String(req.query.q || '').trim().toLowerCase();

    const items = store.listings.filter((item) => {
      if (item.status !== 'Active') return false;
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
          item.host.name,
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
    });

    res.json({ items });
  });

  app.get('/api/listings/:id', (req, res) => {
    const store = loadStore();
    const id = req.params.id;
    const item = store.listings.find((l) => l.id === id || l.slug === id);
    if (!item) {
      res.status(404).json({ error: 'Listing not found' });
      return;
    }
    const similar = store.listings
      .filter((l) => l.id !== item.id && l.status === 'Active' && (l.clusterId === item.clusterId || l.category === item.category))
      .slice(0, 6);
    res.json({ item, similar });
  });

  app.get('/api/places', (_req, res) => {
    const store = loadStore();
    const grouped = new Map<string, { locality: string; clusterId: string; category: string; cadence: string; count: number }>();
    for (const l of store.listings) {
      if (l.status !== 'Active') continue;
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
    res.status(201).json({ demand: newDemand });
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

  app.post('/api/inquiries', (req, res) => {
    const store = loadStore();
    const body = req.body as Partial<WhatsAppInquiryRecord>;
    if (!body.listingId || !body.guestName) {
      res.status(400).json({ error: 'Listing ID and guest name are required.' });
      return;
    }
    const record: WhatsAppInquiryRecord = {
      id: `wa-${crypto.randomUUID().slice(0, 8)}`,
      listingId: String(body.listingId),
      guestName: String(body.guestName).slice(0, 80),
      guestWhatsapp: String(body.guestWhatsapp || '').slice(0, 20),
      inquiryType: body.inquiryType || 'Book Stay Dates',
      checkInDate: String(body.checkInDate || ''),
      durationLabel: String(body.durationLabel || ''),
      guestsCount: Number(body.guestsCount || 1),
      notes: String(body.notes || '').slice(0, 400),
      createdAt: new Date().toISOString(),
    };
    store.inquiries.unshift(record);
    saveStore(store);
    res.status(201).json({ inquiry: record });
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
    const { listingId, reason, details } = req.body as { listingId?: string; reason?: string; details?: string };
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
