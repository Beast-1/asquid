import { Hono } from 'hono';
import { cors } from 'hono/cors';

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface Fetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
}

interface JoinedListingRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  cluster_id: string;
  locality: string;
  sub_locality: string | null;
  elevation_ft: number;
  rate: number;
  cadence: string;
  security_deposit: number;
  deposit_note: string;
  minimum_stay: string;
  capacity_label: string;
  bedrooms: number | null;
  area_sqft: number | null;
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
  status: string;
  featured: number;
  created_at: string;
  host_name: string;
  host_town: string;
  host_headline: string;
  host_superhost: number;
  host_years: number;
  host_languages_json: string;
  host_whatsapp: string;
  host_bio: string;
  host_response_time: string;
  host_badges_json: string;
}

function mapListing(row: JoinedListingRow) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    category: row.category,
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
    imageUrl: row.image_url,
    secondaryImages: JSON.parse(row.secondary_images_json || '[]'),
    amenities: JSON.parse(row.amenities_json || '[]'),
    fiberSpeedMbps: row.fiber_speed_mbps ?? undefined,
    trustBadges: JSON.parse(row.host_badges_json || '[]'),
    host: {
      name: row.host_name,
      town: row.host_town,
      headline: row.host_headline,
      isSuperhost: Boolean(row.host_superhost),
      yearsHosting: row.host_years,
      languages: JSON.parse(row.host_languages_json || '[]'),
      whatsappNumber: row.host_whatsapp,
      bio: row.host_bio,
      responseTime: row.host_response_time,
    },
    houseRules: JSON.parse(row.house_rules_json || '[]'),
    permitNote: row.permit_note ?? undefined,
    transitDistance: row.transit_distance,
    description: row.description,
    latitude: row.latitude,
    longitude: row.longitude,
    status: row.status,
    featured: Boolean(row.featured),
    createdAt: row.created_at,
  };
}

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const BASE_LISTING_SELECT = `
  SELECT l.*,
    h.name AS host_name,
    h.town AS host_town,
    h.headline AS host_headline,
    h.is_superhost AS host_superhost,
    h.years_hosting AS host_years,
    h.languages_json AS host_languages_json,
    h.whatsapp_number AS host_whatsapp,
    h.bio AS host_bio,
    h.response_time AS host_response_time,
    h.trust_badges_json AS host_badges_json
  FROM listings l
  JOIN hosts h ON h.id = l.host_id
`;

const app = new Hono<{ Bindings: Env }>();

app.use('/api/*', cors());

app.get('/api/health', (c) => c.json({ ok: true, engine: 'cloudflare-d1' }));

app.get('/api/listings', async (c) => {
  const category = c.req.query('category') || 'all';
  const cluster = c.req.query('cluster') || 'all';
  const locality = c.req.query('locality') || 'all';
  const cadence = c.req.query('cadence') || 'all';
  const q = (c.req.query('q') || '').trim().toLowerCase();

  const clauses = ["l.status = 'Active'"];
  const params: unknown[] = [];

  if (category !== 'all') {
    clauses.push('l.category = ?');
    params.push(category);
  }
  if (cluster !== 'all') {
    clauses.push('l.cluster_id = ?');
    params.push(cluster);
  }
  if (locality !== 'all') {
    clauses.push('LOWER(l.locality) = LOWER(?)');
    params.push(locality);
  }
  if (cadence !== 'all') {
    clauses.push('l.cadence = ?');
    params.push(cadence);
  }

  const sql = `${BASE_LISTING_SELECT} WHERE ${clauses.join(' AND ')} ORDER BY l.featured DESC, l.created_at DESC`;
  const stmt = params.length ? c.env.DB.prepare(sql).bind(...params) : c.env.DB.prepare(sql);
  const { results } = await stmt.all<JoinedListingRow>();
  let items = results.map(mapListing);

  if (q) {
    items = items.filter((item) =>
      [item.title, item.subtitle, item.locality, item.subLocality ?? '', item.host.name, item.description]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }

  return c.json({ items });
});

app.get('/api/listings/:id', async (c) => {
  const id = c.req.param('id');
  const row = await c.env.DB.prepare(`${BASE_LISTING_SELECT} WHERE l.id = ? OR l.slug = ? LIMIT 1`)
    .bind(id, id)
    .first<JoinedListingRow>();
  if (!row) return c.json({ error: 'Listing not found' }, 404);
  const item = mapListing(row);
  const { results: similarRows } = await c.env.DB.prepare(
    `${BASE_LISTING_SELECT} WHERE l.id != ? AND l.status = 'Active' AND (l.cluster_id = ? OR l.category = ?) LIMIT 6`
  )
    .bind(row.id, row.cluster_id, row.category)
    .all<JoinedListingRow>();
  return c.json({ item, similar: similarRows.map(mapListing) });
});

app.get('/api/places', async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT locality, cluster_id AS clusterId, category, cadence, COUNT(*) AS count FROM listings WHERE status = 'Active' GROUP BY locality, cluster_id, category, cadence"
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
  const { results } = await c.env.DB.prepare(sql).bind(...params).all<Record<string, unknown>>();
  const demands = results.map((d) => ({
    id: d.id,
    sessionKey: sessionKey && d.session_key === sessionKey ? d.session_key : undefined,
    posterName: d.poster_name,
    whatsappNumber: d.whatsapp_number,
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
  const body = await c.req.json<Record<string, unknown>>();
  const id = `dem-${crypto.randomUUID().slice(0, 8)}`;
  const createdAt = new Date().toISOString();
  await c.env.DB.prepare(
    `INSERT INTO demands (id, session_key, poster_name, whatsapp_number, category, cluster_id, place, min_budget, max_budget, cadence, bedrooms, note, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`
  )
    .bind(
      id,
      String(body.sessionKey || 'anon'),
      String(body.posterName || 'Guest').slice(0, 60),
      String(body.whatsappNumber || '').replace(/\D/g, '').slice(0, 15),
      String(body.category || 'homestay'),
      String(body.clusterId || 'east-sikkim'),
      String(body.place || 'Gangtok').slice(0, 80),
      body.minBudget ?? null,
      body.maxBudget ?? null,
      String(body.cadence || 'month'),
      body.bedrooms ?? null,
      String(body.note || '').slice(0, 320),
      createdAt
    )
    .run();
  return c.json({ id, createdAt }, 201);
});

app.patch('/api/demands/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json<{ status?: string; sessionKey?: string }>();
  const status = body.status === 'fulfilled' ? 'fulfilled' : 'closed';
  await c.env.DB.prepare('UPDATE demands SET status = ? WHERE id = ? AND session_key = ?')
    .bind(status, id, String(body.sessionKey || ''))
    .run();
  return c.json({ ok: true });
});

app.post('/api/inquiries', async (c) => {
  const body = await c.req.json<Record<string, unknown>>();
  const id = `wa-${crypto.randomUUID().slice(0, 8)}`;
  const createdAt = new Date().toISOString();
  await c.env.DB.prepare(
    `INSERT INTO whatsapp_inquiries (id, listing_id, guest_name, guest_whatsapp, inquiry_type, check_in_date, duration_label, guests_count, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      String(body.listingId || ''),
      String(body.guestName || 'Guest').slice(0, 80),
      String(body.guestWhatsapp || '').slice(0, 20),
      String(body.inquiryType || 'Book Stay Dates'),
      String(body.checkInDate || ''),
      String(body.durationLabel || ''),
      Number(body.guestsCount || 1),
      String(body.notes || '').slice(0, 400),
      createdAt
    )
    .run();
  return c.json({ id, createdAt }, 201);
});

app.get('/api/saved', async (c) => {
  const sessionKey = c.req.query('sessionKey') || '';
  if (!sessionKey) return c.json({ ids: [] });
  const { results } = await c.env.DB.prepare('SELECT listing_id FROM saved_listings WHERE session_key = ? ORDER BY created_at DESC')
    .bind(sessionKey)
    .all<{ listing_id: string }>();
  return c.json({ ids: results.map((r) => r.listing_id) });
});

app.post('/api/saved/toggle', async (c) => {
  const body = await c.req.json<{ sessionKey?: string; listingId?: string }>();
  const sessionKey = String(body.sessionKey || '');
  const listingId = String(body.listingId || '');
  if (!sessionKey || !listingId) return c.json({ error: 'Missing parameters' }, 400);

  const existing = await c.env.DB.prepare('SELECT 1 FROM saved_listings WHERE session_key = ? AND listing_id = ?')
    .bind(sessionKey, listingId)
    .first();

  if (existing) {
    await c.env.DB.prepare('DELETE FROM saved_listings WHERE session_key = ? AND listing_id = ?')
      .bind(sessionKey, listingId)
      .run();
    return c.json({ saved: false });
  }
  await c.env.DB.prepare('INSERT INTO saved_listings (session_key, listing_id) VALUES (?, ?)')
    .bind(sessionKey, listingId)
    .run();
  return c.json({ saved: true });
});

app.post('/api/reports', async (c) => {
  const body = await c.req.json<{ listingId?: string; reason?: string; details?: string }>();
  const id = `rep-${crypto.randomUUID().slice(0, 8)}`;
  await c.env.DB.prepare('INSERT INTO listing_reports (id, listing_id, reason, details) VALUES (?, ?, ?, ?)')
    .bind(id, String(body.listingId || ''), String(body.reason || 'Other'), String(body.details || '').slice(0, 400))
    .run();
  return c.json({ id, ok: true }, 201);
});

// Dynamic OpenGraph meta tags for WhatsApp link previews on /listing/:id
app.get('/listing/:id', async (c) => {
  const assetRes = await c.env.ASSETS.fetch(new URL('/index.html', c.req.url));
  const html = await assetRes.text();
  const id = c.req.param('id');
  const row = await c.env.DB.prepare(`${BASE_LISTING_SELECT} WHERE l.id = ? OR l.slug = ? LIMIT 1`)
    .bind(id, id)
    .first<JoinedListingRow>();
  if (!row) return c.html(html);

  const origin = new URL(c.req.url).origin;
  const title = `${row.title} — ₹${row.rate.toLocaleString('en-IN')}/${row.cadence} in ${row.locality} | Azure Squid Properties`;
  const desc = `${row.subtitle} · ${row.host_headline}`;
  const withoutTitle = html.replace(/<title>.*?<\/title>/i, '');
  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:image" content="${esc(`${origin}${row.image_url}`)}" />`,
  ].join('\n    ');
  return c.html(withoutTitle.replace(/<\/head>/i, `${tags}\n</head>`));
});

export default app;
