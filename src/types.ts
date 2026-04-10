export interface Env {
  DB: D1Database;
  CACHE: KVNamespace;
  DISCORD_WEBHOOK_URL: string;
  PRICE_DROP_THRESHOLD: string;
  CF_ACCOUNT_ID: string;
  CF_API_TOKEN: string;
}

export interface Product {
  id: number;
  name: string;
  url: string;
  store: string;
  selector: string;
  current_price: number | null;
  original_price: number | null;
  lowest_price: number | null;
  last_checked: string | null;
  created_at: string;
  active: number;
  category: string;
  deal_score: number;
  source: string;
  image_url: string | null;
}

export interface PriceHistory {
  id: number;
  product_id: number;
  price: number;
  recorded_at: string;
}

export interface PriceAlert {
  id: number;
  product_id: number;
  old_price: number;
  new_price: number;
  drop_percentage: number;
  alerted: number;
  created_at: string;
}

export interface ScrapeResult {
  price: number | null;
  name?: string;
  error?: string;
}

export interface Coupon {
  id: number;
  store: string;
  code: string;
  description: string;
  discount_text: string;
  source: string;
  verified: number;
  success_rate: number | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
  active: number;
}

export interface ScanLog {
  id: number;
  source: string;
  retailer: string | null;
  deals_found: number;
  coupons_found: number;
  errors: number;
  duration_ms: number;
  created_at: string;
}
