-- Migration 0002: Add coupons, scan_log tables and new product columns

CREATE TABLE IF NOT EXISTS coupons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  store TEXT NOT NULL,
  code TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  discount_text TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'unknown',
  verified INTEGER NOT NULL DEFAULT 0,
  success_rate REAL DEFAULT NULL,
  expires_at TEXT DEFAULT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  active INTEGER NOT NULL DEFAULT 1,
  UNIQUE(store, code)
);

CREATE TABLE IF NOT EXISTS scan_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,
  retailer TEXT DEFAULT NULL,
  deals_found INTEGER NOT NULL DEFAULT 0,
  coupons_found INTEGER NOT NULL DEFAULT 0,
  errors INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

ALTER TABLE products ADD COLUMN category TEXT NOT NULL DEFAULT 'other';
ALTER TABLE products ADD COLUMN deal_score REAL NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN source TEXT NOT NULL DEFAULT 'scrape';
ALTER TABLE products ADD COLUMN image_url TEXT DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_coupons_store ON coupons(store);
CREATE INDEX IF NOT EXISTS idx_coupons_active ON coupons(active);
CREATE INDEX IF NOT EXISTS idx_scan_log_created ON scan_log(created_at);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_deal_score ON products(deal_score);
CREATE INDEX IF NOT EXISTS idx_products_source ON products(source);
