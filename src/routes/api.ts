import { Env, Product, PriceHistory, PriceAlert } from "../types";
import { detectStore } from "../lib/scraper";
import { checkAllPrices } from "../lib/priceChecker";
import { scanAllRetailers } from "../lib/scanner";
import { getEnabledRetailers } from "../lib/retailers";

/**
 * Handle all API routes.
 */
export async function handleApiRequest(
  request: Request,
  path: string,
  env: Env
): Promise<Response> {
  const method = request.method;

  // POST /api/products — Add a product to track manually
  if (path === "/api/products" && method === "POST") {
    return addProduct(request, env);
  }

  // GET /api/products — List all tracked products
  if (path === "/api/products" && method === "GET") {
    return listProducts(request, env);
  }

  // DELETE /api/products/:id — Remove a product
  if (path.startsWith("/api/products/") && method === "DELETE") {
    const id = parseInt(path.split("/").pop()!);
    return deleteProduct(id, env);
  }

  // GET /api/products/:id/history — Price history for a product
  if (path.match(/^\/api\/products\/\d+\/history$/) && method === "GET") {
    const id = parseInt(path.split("/")[3]);
    return getHistory(id, env);
  }

  // GET /api/alerts — Recent price drop alerts
  if (path === "/api/alerts" && method === "GET") {
    return getAlerts(env);
  }

  // POST /api/scan — Manually trigger a full scan
  if (path === "/api/scan" && method === "POST") {
    const result = await scanAllRetailers(env);
    return json({ success: true, message: result });
  }

  // POST /api/check — Manually trigger full check (scan + recheck)
  if (path === "/api/check" && method === "POST") {
    const result = await checkAllPrices(env);
    return json({ success: true, message: result });
  }

  // GET /api/deals — Get best current deals
  if (path === "/api/deals" && method === "GET") {
    return getDeals(env);
  }

  // GET /api/retailers — List configured retailers
  if (path === "/api/retailers" && method === "GET") {
    const retailers = getEnabledRetailers().map((r) => ({
      name: r.name,
      slug: r.slug,
      feedUrls: r.feedUrls,
      needsRendering: r.needsRendering,
    }));
    return json({ retailers });
  }

  // GET /api/stats — Dashboard stats
  if (path === "/api/stats" && method === "GET") {
    return getStats(env);
  }

  // GET /api/coupons — Get coupon codes, optionally filtered by store
  if (path === "/api/coupons" && method === "GET") {
    return getCoupons(request, env);
  }

  // GET /api/coupons/:store — Get coupons for a specific store
  if (path.match(/^\/api\/coupons\/[a-z]+$/) && method === "GET") {
    const store = path.split("/").pop()!;
    return getCouponsByStore(store, env);
  }

  // POST /api/feeds — Manually trigger feed scan
  if (path === "/api/feeds" && method === "POST") {
    const { fetchAllFeeds } = await import("../lib/dealFeeds");
    const result = await fetchAllFeeds(env);
    return json({ success: true, message: result });
  }

  // POST /api/coupons/scan — Manually trigger coupon scrape
  if (path === "/api/coupons/scan" && method === "POST") {
    const url = new URL(request.url);
    const force = url.searchParams.get("force") === "1";
    const { scrapeAllCoupons } = await import("../lib/couponScraper");
    const result = await scrapeAllCoupons(env, force);
    return json({ success: true, message: result });
  }

  // GET /api/scan-log — Recent scan history
  if (path === "/api/scan-log" && method === "GET") {
    return getScanLog(env);
  }

  // GET /api/search — Search products by keyword
  if (path === "/api/search" && method === "GET") {
    return searchProducts(request, env);
  }

  return json({ error: "Not found" }, 404);
}

async function addProduct(request: Request, env: Env): Promise<Response> {
  const body = (await request.json()) as {
    url: string;
    name?: string;
    selector?: string;
  };

  if (!body.url) {
    return json({ error: "url is required" }, 400);
  }

  const detected = detectStore(body.url);

  try {
    const result = await env.DB.prepare(
      `INSERT INTO products (name, url, store, selector) 
       VALUES (?, ?, ?, ?)
       RETURNING *`
    )
      .bind(
        body.name || "Unnamed Product",
        body.url,
        detected.store,
        body.selector || detected.selector
      )
      .first<Product>();

    return json({ success: true, product: result }, 201);
  } catch (err: any) {
    if (err.message?.includes("UNIQUE")) {
      return json({ error: "Product URL already being tracked" }, 409);
    }
    throw err;
  }
}

async function listProducts(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const store = url.searchParams.get("store");
  const limit = parseInt(url.searchParams.get("limit") || "100");
  const offset = parseInt(url.searchParams.get("offset") || "0");

  let query = "SELECT * FROM products WHERE active = 1";
  const bindings: any[] = [];

  if (store) {
    query += " AND store = ?";
    bindings.push(store);
  }

  query += " ORDER BY last_checked DESC LIMIT ? OFFSET ?";
  bindings.push(limit, offset);

  const stmt = env.DB.prepare(query);
  const { results } = await stmt.bind(...bindings).all<Product>();

  return json({ products: results });
}

async function deleteProduct(id: number, env: Env): Promise<Response> {
  await env.DB.prepare("DELETE FROM products WHERE id = ?").bind(id).run();
  return json({ success: true });
}

async function getHistory(id: number, env: Env): Promise<Response> {
  const { results } = await env.DB.prepare(
    `SELECT * FROM price_history 
     WHERE product_id = ? 
     ORDER BY recorded_at DESC 
     LIMIT 500`
  )
    .bind(id)
    .all<PriceHistory>();

  return json({ history: results });
}

async function getAlerts(env: Env): Promise<Response> {
  const { results } = await env.DB.prepare(
    `SELECT a.*, p.name as product_name, p.url as product_url, p.store
     FROM price_alerts a
     JOIN products p ON p.id = a.product_id
     ORDER BY a.created_at DESC
     LIMIT 50`
  ).all();

  return json({ alerts: results });
}

async function getDeals(env: Env): Promise<Response> {
  const { results } = await env.DB.prepare(
    `SELECT *, 
       CASE WHEN original_price > 0 AND current_price IS NOT NULL AND current_price < original_price
         THEN ROUND((original_price - current_price) / original_price * 100, 1)
         ELSE 0 
       END as discount_pct
     FROM products 
     WHERE active = 1 
       AND current_price IS NOT NULL
     ORDER BY deal_score DESC, discount_pct DESC
     LIMIT 60`
  ).all();

  return json({ deals: results });
}

async function getCoupons(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const store = url.searchParams.get("store");
  const limit = parseInt(url.searchParams.get("limit") || "100");
  
  let query = "SELECT * FROM coupons WHERE active = 1";
  const bindings: any[] = [];
  
  if (store) {
    query += " AND store = ?";
    bindings.push(store);
  }
  
  query += " ORDER BY verified DESC, updated_at DESC LIMIT ?";
  bindings.push(limit);
  
  const { results } = await env.DB.prepare(query).bind(...bindings).all();
  return json({ coupons: results });
}

async function getCouponsByStore(store: string, env: Env): Promise<Response> {
  const { results } = await env.DB.prepare(
    "SELECT * FROM coupons WHERE store = ? AND active = 1 ORDER BY verified DESC, updated_at DESC LIMIT 50"
  ).bind(store).all();
  return json({ coupons: results });
}

async function getScanLog(env: Env): Promise<Response> {
  const { results } = await env.DB.prepare(
    "SELECT * FROM scan_log ORDER BY created_at DESC LIMIT 50"
  ).all();
  return json({ logs: results });
}

async function searchProducts(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const q = url.searchParams.get("q") || "";
  const category = url.searchParams.get("category");
  const limit = parseInt(url.searchParams.get("limit") || "50");
  
  if (!q && !category) {
    return json({ products: [] });
  }
  
  let query = "SELECT *, CASE WHEN original_price > 0 AND current_price IS NOT NULL THEN ROUND((original_price - current_price) / original_price * 100, 1) ELSE 0 END as discount_pct FROM products WHERE active = 1";
  const bindings: any[] = [];
  
  if (q) {
    query += " AND name LIKE ?";
    bindings.push(`%${q}%`);
  }
  if (category) {
    query += " AND category = ?";
    bindings.push(category);
  }
  
  query += " ORDER BY deal_score DESC, discount_pct DESC LIMIT ?";
  bindings.push(limit);
  
  const { results } = await env.DB.prepare(query).bind(...bindings).all();
  return json({ products: results });
}

async function getStats(env: Env): Promise<Response> {
  const totalProducts = await env.DB.prepare(
    "SELECT COUNT(*) as count FROM products WHERE active = 1"
  ).first<{ count: number }>();

  const totalAlerts = await env.DB.prepare(
    "SELECT COUNT(*) as count FROM price_alerts"
  ).first<{ count: number }>();

  const storeBreakdown = await env.DB.prepare(
    `SELECT store, COUNT(*) as count 
     FROM products WHERE active = 1 
     GROUP BY store ORDER BY count DESC`
  ).all();

  const recentGlitches = await env.DB.prepare(
    `SELECT COUNT(*) as count FROM price_alerts 
     WHERE drop_percentage >= 80 
       AND created_at > datetime('now', '-24 hours')`
  ).first<{ count: number }>();

  const totalCoupons = await env.DB.prepare(
    "SELECT COUNT(*) as count FROM coupons WHERE active = 1"
  ).first<{ count: number }>();

  const categoryBreakdown = await env.DB.prepare(
    `SELECT category, COUNT(*) as count 
     FROM products WHERE active = 1 
     GROUP BY category ORDER BY count DESC`
  ).all();

  const totalSavings = await env.DB.prepare(
    `SELECT COALESCE(SUM(original_price - current_price), 0) as total
     FROM products WHERE active = 1 AND current_price IS NOT NULL AND original_price IS NOT NULL AND current_price < original_price`
  ).first<{ total: number }>();

  const feedDeals = await env.DB.prepare(
    "SELECT COUNT(*) as count FROM products WHERE active = 1 AND source = 'feed'"
  ).first<{ count: number }>();

  return json({
    totalProducts: totalProducts?.count || 0,
    totalAlerts: totalAlerts?.count || 0,
    glitchesLast24h: recentGlitches?.count || 0,
    totalCoupons: totalCoupons?.count || 0,
    totalSavings: totalSavings?.total || 0,
    feedDeals: feedDeals?.count || 0,
    stores: storeBreakdown.results,
    categories: categoryBreakdown.results,
    retailers: getEnabledRetailers().map((r) => r.name),
  });
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
