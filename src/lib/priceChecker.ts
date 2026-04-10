import { Env, Product } from "../types";
import { scrapeProduct } from "./scraper";
import { sendDiscordAlert } from "./notifications";
import { scanAllRetailers } from "./scanner";
import { fetchAllFeeds } from "./dealFeeds";
import { scrapeAllCoupons } from "./couponScraper";

/**
 * Main entry point called by cron trigger.
 * 0. Pulls deals from aggregator feeds (fastest, highest value)
 * 1. Auto-scans retailer deal pages for new deals/glitches
 * 2. Re-checks existing tracked products for price changes
 * 3. Scrapes coupon codes
 */
export async function checkAllPrices(env: Env): Promise<string> {
  const results: string[] = [];

  // Phase 0: Pull deals from aggregator feeds (fastest, highest value)
  try {
    const feedResult = await fetchAllFeeds(env);
    results.push(`[FEEDS] ${feedResult}`);
  } catch (err) {
    results.push(`[FEEDS] Error: ${err instanceof Error ? err.message : "unknown"}`);
  }

  // Phase 1: Auto-scan retailer deal/clearance pages
  try {
    const scanResult = await scanAllRetailers(env);
    results.push(`[SCAN] ${scanResult}`);
  } catch (err) {
    results.push(`[SCAN] Error: ${err instanceof Error ? err.message : "unknown"}`);
  }

  // Phase 2: Re-check existing tracked products
  try {
    const recheckResult = await recheckExistingProducts(env);
    results.push(`[RECHECK] ${recheckResult}`);
  } catch (err) {
    results.push(`[RECHECK] Error: ${err instanceof Error ? err.message : "unknown"}`);
  }

  // Phase 3: Scrape coupon codes
  try {
    const couponResult = await scrapeAllCoupons(env);
    results.push(`[COUPONS] ${couponResult}`);
  } catch (err) {
    results.push(`[COUPONS] Error: ${err instanceof Error ? err.message : "unknown"}`);
  }

  return results.join(" | ");
}

/**
 * Re-checks products already in the database that haven't been checked recently.
 */
async function recheckExistingProducts(env: Env): Promise<string> {
  const threshold = parseInt(env.PRICE_DROP_THRESHOLD || "50", 10);

  // Only re-check products not checked in the last hour
  const { results: products } = await env.DB.prepare(
    `SELECT * FROM products 
     WHERE active = 1 
       AND (last_checked IS NULL OR last_checked < datetime('now', '-1 hour'))
     ORDER BY last_checked ASC
     LIMIT 20`
  ).all<Product>();

  if (!products || products.length === 0) {
    return "No products need rechecking.";
  }

  let checked = 0;
  let drops = 0;
  let errors = 0;

  const batchSize = 5;
  for (let i = 0; i < products.length; i += batchSize) {
    const batch = products.slice(i, i + batchSize);
    const results = await Promise.allSettled(
      batch.map((product) => checkSingleProduct(product, threshold, env))
    );

    for (const result of results) {
      checked++;
      if (result.status === "fulfilled") {
        if (result.value === "drop") drops++;
      } else {
        errors++;
      }
    }
  }

  return `Rechecked ${checked} products. ${drops} drops. ${errors} errors.`;
}

async function checkSingleProduct(
  product: Product,
  threshold: number,
  env: Env
): Promise<"ok" | "drop" | "error"> {
  const result = await scrapeProduct(product, env);

  if (result.price === null) {
    console.log(`Failed to scrape ${product.name}: ${result.error}`);
    return "error";
  }

  const newPrice = result.price;
  const oldPrice = product.current_price;

  // Record price in history
  await env.DB.prepare(
    "INSERT INTO price_history (product_id, price) VALUES (?, ?)"
  )
    .bind(product.id, newPrice)
    .run();

  const lowestPrice =
    product.lowest_price !== null
      ? Math.min(product.lowest_price, newPrice)
      : newPrice;

  const originalPrice = product.original_price ?? newPrice;

  await env.DB.prepare(
    `UPDATE products 
     SET current_price = ?, 
         original_price = COALESCE(original_price, ?),
         lowest_price = ?,
         last_checked = datetime('now')
     WHERE id = ?`
  )
    .bind(newPrice, originalPrice, lowestPrice, product.id)
    .run();

  if (oldPrice !== null && oldPrice > 0 && newPrice < oldPrice) {
    const dropPercentage = ((oldPrice - newPrice) / oldPrice) * 100;

    if (dropPercentage >= threshold) {
      await env.DB.prepare(
        `INSERT INTO price_alerts (product_id, old_price, new_price, drop_percentage)
         VALUES (?, ?, ?, ?)`
      )
        .bind(product.id, oldPrice, newPrice, dropPercentage)
        .run();

      await sendDiscordAlert(
        { product, oldPrice, newPrice, dropPercentage },
        env
      );

      return "drop";
    }
  }

  return "ok";
}
