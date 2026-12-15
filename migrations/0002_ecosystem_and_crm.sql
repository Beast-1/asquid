-- Azure Squid Properties (properties.azuresquid.in)
-- Migration 0002: Full Marketplace (PGs, Plots, Sales) + Managed CRM & Ecosystem Tables

PRAGMA defer_foreign_keys = on;

-- Rebuild listings to support pg, plot, sale, vertical, owner workflow, and verification metadata
CREATE TABLE IF NOT EXISTS listings_v2 (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  host_id TEXT NOT NULL,
  owner_id TEXT NOT NULL DEFAULT 'usr-own-1',
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('homestay', 'workation', 'cottage', 'pg', 'commercial', 'residential', 'plot')),
  vertical TEXT NOT NULL DEFAULT 'stays' CHECK (vertical IN ('stays', 'monthly', 'sale')),
  listing_type TEXT NOT NULL DEFAULT 'stay' CHECK (listing_type IN ('stay', 'rental', 'pg', 'sale')),
  cluster_id TEXT NOT NULL CHECK (cluster_id IN ('east-sikkim', 'west-sikkim', 'south-sikkim', 'north-sikkim', 'foothills-transit')),
  locality TEXT NOT NULL,
  sub_locality TEXT,
  elevation_ft INTEGER NOT NULL DEFAULT 5000,
  rate INTEGER NOT NULL,
  cadence TEXT NOT NULL CHECK (cadence IN ('night', 'month', 'sale')),
  security_deposit INTEGER NOT NULL DEFAULT 0,
  deposit_note TEXT NOT NULL,
  minimum_stay TEXT NOT NULL,
  capacity_label TEXT NOT NULL,
  bedrooms INTEGER,
  area_sqft INTEGER,
  distance_tag TEXT,
  meals_included INTEGER NOT NULL DEFAULT 0,
  zero_brokerage INTEGER NOT NULL DEFAULT 0,
  plot_size_label TEXT,
  road_access TEXT,
  docs_status TEXT,
  renovation_potential INTEGER NOT NULL DEFAULT 0,
  image_url TEXT NOT NULL,
  secondary_images_json TEXT NOT NULL DEFAULT '[]',
  amenities_json TEXT NOT NULL DEFAULT '[]',
  fiber_speed_mbps INTEGER,
  house_rules_json TEXT NOT NULL DEFAULT '[]',
  permit_note TEXT,
  transit_distance TEXT NOT NULL,
  description TEXT NOT NULL,
  latitude REAL,
  longitude REAL,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Occupied', 'Seasonal Pause')),
  approval_status TEXT NOT NULL DEFAULT 'approved',
  featured INTEGER NOT NULL DEFAULT 0,
  host_json TEXT NOT NULL DEFAULT '{}',
  trust_badges_json TEXT NOT NULL DEFAULT '["Verified Local Host"]',
  verification_json TEXT NOT NULL DEFAULT '{}',
  pg_details_json TEXT,
  rental_details_json TEXT,
  sale_details_json TEXT,
  pending_edit_summary TEXT,
  pending_status_request TEXT,
  owner_hidden INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT OR IGNORE INTO listings_v2 (
  id, slug, host_id, owner_id, title, subtitle, category, vertical, listing_type,
  cluster_id, locality, sub_locality, elevation_ft, rate, cadence, security_deposit,
  deposit_note, minimum_stay, capacity_label, bedrooms, area_sqft, image_url,
  secondary_images_json, amenities_json, fiber_speed_mbps, house_rules_json,
  permit_note, transit_distance, description, latitude, longitude, status,
  approval_status, featured, created_at, updated_at
)
SELECT
  id, slug, host_id, 'usr-own-1', title, subtitle, category,
  CASE WHEN cadence = 'night' THEN 'stays' ELSE 'monthly' END,
  CASE WHEN cadence = 'night' THEN 'stay' ELSE 'rental' END,
  cluster_id, locality, sub_locality, elevation_ft, rate, cadence, security_deposit,
  deposit_note, minimum_stay, capacity_label, bedrooms, area_sqft, image_url,
  secondary_images_json, amenities_json, fiber_speed_mbps, house_rules_json,
  permit_note, transit_distance, description, latitude, longitude, status,
  'approved', featured, created_at, updated_at
FROM listings;

DROP TABLE IF EXISTS listings;
ALTER TABLE listings_v2 RENAME TO listings;

-- Rebuild demands to allow pg, plot, and sale cadence
CREATE TABLE IF NOT EXISTS demands_v2 (
  id TEXT PRIMARY KEY,
  session_key TEXT NOT NULL,
  poster_name TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('homestay', 'workation', 'cottage', 'pg', 'commercial', 'residential', 'plot')),
  cluster_id TEXT NOT NULL,
  place TEXT NOT NULL,
  min_budget INTEGER,
  max_budget INTEGER,
  cadence TEXT NOT NULL DEFAULT 'month' CHECK (cadence IN ('night', 'month', 'sale')),
  bedrooms INTEGER,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'fulfilled', 'closed')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT OR IGNORE INTO demands_v2
SELECT id, session_key, poster_name, whatsapp_number, category, cluster_id, place, min_budget, max_budget, cadence, bedrooms, note, status, created_at
FROM demands;

DROP TABLE IF EXISTS demands;
ALTER TABLE demands_v2 RENAME TO demands;

-- Ecosystem users & RBAC
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('customer', 'owner', 'admin', 'ops_manager', 'verification_agent', 'sales_agent')),
  is_super_admin INTEGER NOT NULL DEFAULT 0,
  town TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  kyc_status TEXT DEFAULT 'verified',
  active INTEGER NOT NULL DEFAULT 1
);

-- Managed CRM Enquiry Leads
CREATE TABLE IF NOT EXISTS crm_leads (
  id TEXT PRIMARY KEY,
  enquiry_code TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  property_id TEXT NOT NULL,
  property_title TEXT NOT NULL,
  locality TEXT NOT NULL,
  cluster_id TEXT NOT NULL,
  listing_type TEXT NOT NULL,
  inquiry_type TEXT NOT NULL,
  preferred_date TEXT NOT NULL DEFAULT '',
  duration_label TEXT NOT NULL DEFAULT '',
  guests_count INTEGER NOT NULL DEFAULT 1,
  customer_notes TEXT NOT NULL DEFAULT '',
  stage TEXT NOT NULL,
  follow_up_due_at TEXT,
  assigned_agent_id TEXT,
  assigned_agent_name TEXT,
  matched_property_ids_json TEXT NOT NULL DEFAULT '[]',
  customer_id TEXT NOT NULL,
  customer_name TEXT,
  customer_phone TEXT,
  customer_email TEXT,
  owner_id TEXT NOT NULL DEFAULT '',
  owner_name TEXT,
  owner_phone TEXT,
  internal_timeline_json TEXT NOT NULL DEFAULT '[]',
  customer_steps_json TEXT NOT NULL DEFAULT '[]'
);

-- Property Visit Appointments
CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  lead_id TEXT NOT NULL,
  enquiry_code TEXT NOT NULL,
  property_id TEXT NOT NULL,
  property_title TEXT NOT NULL,
  locality TEXT NOT NULL,
  proposed_date TEXT NOT NULL,
  proposed_slot TEXT NOT NULL,
  status TEXT NOT NULL,
  owner_note TEXT,
  agent_note TEXT,
  customer_id TEXT NOT NULL,
  customer_name TEXT,
  customer_phone TEXT
);

-- Deal & Commission Records
CREATE TABLE IF NOT EXISTS deals (
  id TEXT PRIMARY KEY,
  lead_id TEXT NOT NULL,
  enquiry_code TEXT NOT NULL,
  property_id TEXT NOT NULL,
  property_title TEXT NOT NULL,
  listing_type TEXT NOT NULL,
  deal_value INTEGER NOT NULL,
  commission_rate_pct REAL NOT NULL,
  commission_amount INTEGER NOT NULL,
  payment_status TEXT NOT NULL,
  outcome TEXT NOT NULL,
  closed_at TEXT
);

-- Role-targeted Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0,
  category TEXT NOT NULL
);

-- Support Tickets
CREATE TABLE IF NOT EXISTS support_tickets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_role TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL
);

-- Operations Audit Log
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  timestamp TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details TEXT NOT NULL
);

-- Key/value store for sequential enquiry numbering and metadata
CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_listings_cluster_status ON listings(cluster_id, category, status, approval_status);
CREATE INDEX IF NOT EXISTS idx_demands_status_cat ON demands(status, category, created_at);
CREATE INDEX IF NOT EXISTS idx_crm_leads_stage ON crm_leads(stage, updated_at);
CREATE INDEX IF NOT EXISTS idx_crm_leads_customer ON crm_leads(customer_id, created_at);
CREATE INDEX IF NOT EXISTS idx_appointments_property ON appointments(property_id, status);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at);
