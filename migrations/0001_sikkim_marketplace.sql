-- Azure Squid Properties (properties.azuresquid.in)
-- Cloudflare D1 (SQLite) Schema for Sikkim & Darjeeling Rental Marketplace

CREATE TABLE IF NOT EXISTS hosts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  town TEXT NOT NULL,
  headline TEXT NOT NULL,
  is_superhost INTEGER NOT NULL DEFAULT 0,
  years_hosting INTEGER NOT NULL DEFAULT 1,
  languages_json TEXT NOT NULL DEFAULT '["Nepali","English","Hindi"]',
  whatsapp_number TEXT NOT NULL,
  bio TEXT NOT NULL,
  response_time TEXT NOT NULL,
  trust_badges_json TEXT NOT NULL DEFAULT '["Verified Local Host"]'
);

CREATE TABLE IF NOT EXISTS listings (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  host_id TEXT NOT NULL REFERENCES hosts(id),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('homestay', 'workation', 'cottage', 'commercial', 'residential')),
  cluster_id TEXT NOT NULL CHECK (cluster_id IN ('east-sikkim', 'west-sikkim', 'south-sikkim', 'north-sikkim', 'foothills-transit')),
  locality TEXT NOT NULL,
  sub_locality TEXT,
  elevation_ft INTEGER NOT NULL DEFAULT 5000,
  rate INTEGER NOT NULL,
  cadence TEXT NOT NULL CHECK (cadence IN ('night', 'month')),
  security_deposit INTEGER NOT NULL DEFAULT 0,
  deposit_note TEXT NOT NULL,
  minimum_stay TEXT NOT NULL,
  capacity_label TEXT NOT NULL,
  bedrooms INTEGER,
  area_sqft INTEGER,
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
  featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS demands (
  id TEXT PRIMARY KEY,
  session_key TEXT NOT NULL,
  poster_name TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('homestay', 'workation', 'cottage', 'commercial', 'residential')),
  cluster_id TEXT NOT NULL,
  place TEXT NOT NULL,
  min_budget INTEGER,
  max_budget INTEGER,
  cadence TEXT NOT NULL DEFAULT 'month' CHECK (cadence IN ('night', 'month')),
  bedrooms INTEGER,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'fulfilled', 'closed')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS whatsapp_inquiries (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  guest_name TEXT NOT NULL,
  guest_whatsapp TEXT NOT NULL,
  inquiry_type TEXT NOT NULL,
  check_in_date TEXT,
  duration_label TEXT,
  guests_count INTEGER DEFAULT 1,
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS saved_listings (
  session_key TEXT NOT NULL,
  listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (session_key, listing_id)
);

CREATE TABLE IF NOT EXISTS listing_reports (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_listings_cluster ON listings(cluster_id, category, status);
CREATE INDEX IF NOT EXISTS idx_demands_status ON demands(status, category, created_at);
