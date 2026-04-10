import { Env } from "../types";
import { RetailerConfig, getEnabledRetailers } from "./retailers";
import { parsePrice } from "./scraper";
import { sendDiscordAlert } from "./notifications";

interface ScannedDeal {
  name: string;
  url: string;
  price: number;
  originalPrice: number | null;
  store: string;
}

/**
 * Main auto-scanner — crawls all retailer deal pages and finds price drops/glitches.
 * Called by the cron trigger.
 */
export async function scanAllRetailers(env: Env): Promise<string> {
  const retailers = getEnabledRetailers();
  let totalDeals = 0;
  let totalGlitches = 0;
  let errors = 0;

  for (const retailer of retailers) {
    try {
      const result = await scanRetailer(retailer, env);
      totalDeals += result.deals;
      totalGlitches += result.glitches;
    } catch (err) {
      console.error(`Error scanning ${retailer.name}:`, err);
      errors++;
    }
  }

  const summary = `Scanned ${retailers.length} retailers. Found ${totalDeals} deals, ${totalGlitches} potential glitches. ${errors} errors.`;
  console.log(summary);
  return summary;
}

async function scanRetailer(
  retailer: RetailerConfig,
  env: Env
): Promise<{ deals: number; glitches: number }> {
  let deals = 0;
  let glitches = 0;
  const threshold = parseInt(env.PRICE_DROP_THRESHOLD || "50", 10);

  for (const feedUrl of retailer.feedUrls) {
    try {
      const html = await fetchPage(feedUrl, retailer, env);
      if (!html) continue;

      // Extract deals directly from the feed/listing page
      const scannedDeals = extractDealsFromPage(html, feedUrl, retailer);

      for (const deal of scannedDeals) {
        // Skip unreasonable prices
        if (deal.price <= 0 || deal.price > 50000) continue;

        // Check if we've seen this product before
        const existing = await env.DB.prepare(
          "SELECT * FROM products WHERE url = ?"
        )
          .bind(deal.url)
          .first<any>();

        if (existing) {
          // We've seen it — check for price drop
          const oldPrice = existing.current_price;
          if (
            oldPrice !== null &&
            oldPrice > 0 &&
            deal.price < oldPrice
          ) {
            const dropPct =
              ((oldPrice - deal.price) / oldPrice) * 100;

            if (dropPct >= threshold) {
              glitches++;
              await env.DB.prepare(
                `INSERT INTO price_alerts (product_id, old_price, new_price, drop_percentage)
                 VALUES (?, ?, ?, ?)`
              )
                .bind(existing.id, oldPrice, deal.price, dropPct)
                .run();

              await sendDiscordAlert(
                {
                  product: existing,
                  oldPrice,
                  newPrice: deal.price,
                  dropPercentage: dropPct,
                },
                env
              );
            }
          }

          // Update price
          const lowestPrice =
            existing.lowest_price !== null
              ? Math.min(existing.lowest_price, deal.price)
              : deal.price;

          await env.DB.prepare(
            `UPDATE products 
             SET current_price = ?, lowest_price = ?, last_checked = datetime('now')
             WHERE id = ?`
          )
            .bind(deal.price, lowestPrice, existing.id)
            .run();

          // Record history
          await env.DB.prepare(
            "INSERT INTO price_history (product_id, price) VALUES (?, ?)"
          )
            .bind(existing.id, deal.price)
            .run();
        } else {
          // New product — insert it
          const result = await env.DB.prepare(
            `INSERT OR IGNORE INTO products (name, url, store, selector, current_price, original_price, lowest_price, last_checked)
             VALUES (?, ?, ?, '', ?, ?, ?, datetime('now'))
             RETURNING id`
          )
            .bind(
              deal.name,
              deal.url,
              retailer.slug,
              deal.price,
              deal.originalPrice ?? deal.price,
              deal.price
            )
            .first<{ id: number }>();

          if (result) {
            await env.DB.prepare(
              "INSERT INTO price_history (product_id, price) VALUES (?, ?)"
            )
              .bind(result.id, deal.price)
              .run();

            // If it already has a big discount from original, flag it
            if (deal.originalPrice && deal.originalPrice > 0) {
              const dropPct =
                ((deal.originalPrice - deal.price) / deal.originalPrice) *
                100;
              if (dropPct >= threshold) {
                deals++;
                // Alert for first-seen glitches
                if (dropPct >= 80) {
                  glitches++;
                  await env.DB.prepare(
                    `INSERT INTO price_alerts (product_id, old_price, new_price, drop_percentage)
                     VALUES (?, ?, ?, ?)`
                  )
                    .bind(result.id, deal.originalPrice, deal.price, dropPct)
                    .run();

                  await sendDiscordAlert(
                    {
                      product: {
                        id: result.id,
                        name: deal.name,
                        url: deal.url,
                        store: retailer.slug,
                        current_price: deal.price,
                        original_price: deal.originalPrice,
                      } as any,
                      oldPrice: deal.originalPrice,
                      newPrice: deal.price,
                      dropPercentage: dropPct,
                    },
                    env
                  );
                }
              }
            }
          }
        }
      }
    } catch (err) {
      console.error(`Error scanning ${feedUrl}:`, err);
    }
  }

  return { deals, glitches };
}

/**
 * Fetch a page — tries plain fetch first, then Browser Rendering if needed.
 */
async function fetchPage(
  url: string,
  retailer: RetailerConfig,
  env: Env
): Promise<string | null> {
  // Always try plain fetch first (faster, no cost)
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
        "Accept-Encoding": "gzip",
      },
      redirect: "follow",
    });

    if (response.ok) {
      const html = await response.text();
      // Check if we got meaningful content (not just a shell)
      if (html.length > 5000 && containsPriceData(html)) {
        return html;
      }
    }
  } catch (err) {
    console.log(`Plain fetch failed for ${url}, trying Browser Rendering`);
  }

  // Fall back to Browser Rendering for JS-heavy sites
  if (retailer.needsRendering && env.CF_ACCOUNT_ID && env.CF_API_TOKEN) {
    try {
      const response = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/browser-rendering/content`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.CF_API_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            url,
            gotoOptions: { waitUntil: "networkidle2", timeout: 30000 },
            rejectResourceTypes: ["image", "media", "font", "stylesheet"],
          }),
        }
      );

      if (response.ok) {
        return await response.text();
      }
    } catch (err) {
      console.error(`Browser Rendering failed for ${url}:`, err);
    }
  }

  return null;
}

/**
 * Check if HTML contains price-like data (not just a loading shell).
 */
function containsPriceData(html: string): boolean {
  return /\$\s*\d+[.,]\d{2}/.test(html) || /"price"/.test(html);
}

/**
 * Extract deals from a retailer listing/deals page.
 */
function extractDealsFromPage(
  html: string,
  feedUrl: string,
  retailer: RetailerConfig
): ScannedDeal[] {
  const deals: ScannedDeal[] = [];
  const seenUrls = new Set<string>();
  const baseUrl = new URL(feedUrl).origin;

  // Strategy 1: Extract structured JSON-LD product data
  const jsonLdDeals = extractFromJsonLd(html, baseUrl, retailer);
  for (const deal of jsonLdDeals) {
    if (!seenUrls.has(deal.url)) {
      seenUrls.add(deal.url);
      deals.push(deal);
    }
  }

  // Strategy 2: Find product links and extract prices near them
  const linkDeals = extractFromLinks(html, baseUrl, retailer);
  for (const deal of linkDeals) {
    if (!seenUrls.has(deal.url)) {
      seenUrls.add(deal.url);
      deals.push(deal);
    }
  }

  // Strategy 3: Extract from inline JSON data blobs (many retailers embed product data)
  const jsonDeals = extractFromInlineJson(html, baseUrl, retailer);
  for (const deal of jsonDeals) {
    if (!seenUrls.has(deal.url)) {
      seenUrls.add(deal.url);
      deals.push(deal);
    }
  }

  return deals.slice(0, 100); // Cap per page to stay within limits
}

/**
 * Extract product data from JSON-LD script tags.
 */
function extractFromJsonLd(
  html: string,
  baseUrl: string,
  retailer: RetailerConfig
): ScannedDeal[] {
  const deals: ScannedDeal[] = [];
  const jsonLdRegex =
    /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi;
  let match;

  while ((match = jsonLdRegex.exec(html)) !== null) {
    try {
      const data = JSON.parse(match[1]);
      const items = Array.isArray(data) ? data : [data];

      for (const item of items) {
        if (item["@type"] === "Product" || item["@type"] === "Offer") {
          const offer = item.offers || item;
          const price =
            typeof offer.price === "number"
              ? offer.price
              : parsePrice(String(offer.price || offer.lowPrice || ""));
          const name = item.name || "";
          const url = item.url || item["@id"] || "";

          if (price && price > 0 && name) {
            deals.push({
              name: cleanName(name),
              url: normalizeUrl(url, baseUrl),
              price,
              originalPrice: offer.highPrice
                ? parsePrice(String(offer.highPrice))
                : null,
              store: retailer.slug,
            });
          }
        }

        // Handle ItemList (common on deal pages)
        if (item["@type"] === "ItemList" && item.itemListElement) {
          for (const listItem of item.itemListElement) {
            const product = listItem.item || listItem;
            const offer = product.offers || product;
            const price =
              typeof offer.price === "number"
                ? offer.price
                : parsePrice(String(offer.price || ""));

            if (price && price > 0 && product.name) {
              deals.push({
                name: cleanName(product.name),
                url: normalizeUrl(product.url || "", baseUrl),
                price,
                originalPrice: null,
                store: retailer.slug,
              });
            }
          }
        }
      }
    } catch {
      // Invalid JSON-LD, skip
    }
  }

  return deals;
}

/**
 * Extract deals by finding product links and nearby price text.
 */
function extractFromLinks(
  html: string,
  baseUrl: string,
  retailer: RetailerConfig
): ScannedDeal[] {
  const deals: ScannedDeal[] = [];

  for (const pattern of retailer.productLinkPatterns) {
    // Reset regex state
    const regex = new RegExp(pattern.source, pattern.flags);
    let match;

    while ((match = regex.exec(html)) !== null) {
      const productUrl = normalizeUrl(match[1], baseUrl);
      // Get a window of text around the link to find the price
      const start = Math.max(0, match.index - 500);
      const end = Math.min(html.length, match.index + match[0].length + 500);
      const context = html.substring(start, end);

      // Find prices in context
      const prices = findPricesInContext(context);
      // Find a name near the link
      const name = findNameInContext(context, retailer);

      if (prices.length > 0 && name) {
        // Use the lowest price found near this product link
        const currentPrice = Math.min(...prices.filter((p) => p > 0.01));
        // If there are multiple prices, the higher one is likely the "was" price
        const originalPrice =
          prices.length > 1
            ? Math.max(...prices.filter((p) => p > 0.01))
            : null;

        if (currentPrice > 0) {
          deals.push({
            name: cleanName(name),
            url: productUrl,
            price: currentPrice,
            originalPrice:
              originalPrice !== currentPrice ? originalPrice : null,
            store: retailer.slug,
          });
        }
      }
    }
  }

  return deals;
}

/**
 * Extract from inline JSON data that retailers embed in their pages.
 */
function extractFromInlineJson(
  html: string,
  baseUrl: string,
  retailer: RetailerConfig
): ScannedDeal[] {
  const deals: ScannedDeal[] = [];

  // Look for common patterns: __NEXT_DATA__, window.__INITIAL_STATE__, etc.
  const dataPatterns = [
    /window\.__NEXT_DATA__\s*=\s*(\{[\s\S]*?\});?\s*<\/script>/,
    /window\.__INITIAL_STATE__\s*=\s*(\{[\s\S]*?\});?\s*<\/script>/,
    /window\.__PRELOADED_STATE__\s*=\s*(\{[\s\S]*?\});?\s*<\/script>/,
    /"itemStacks":\s*(\{[\s\S]{100,10000}?\})\s*[,}]/,
  ];

  for (const pattern of dataPatterns) {
    const match = html.match(pattern);
    if (!match) continue;

    try {
      // Try to find product-like objects in the JSON
      const jsonStr = match[1];
      // Look for price+name patterns in the raw JSON
      const productPattern =
        /"name"\s*:\s*"([^"]{5,200})"[\s\S]{0,500}?"price"\s*:\s*"?\$?([\d,.]+)"?/g;
      let prodMatch;

      while ((prodMatch = productPattern.exec(jsonStr)) !== null) {
        const name = prodMatch[1];
        const price = parsePrice(prodMatch[2]);
        if (price && price > 0.01 && price < 50000) {
          // Try to find a URL near this product
          const context = jsonStr.substring(
            Math.max(0, prodMatch.index - 300),
            prodMatch.index + prodMatch[0].length + 300
          );
          const urlMatch = context.match(/"(?:url|href|canonicalUrl|productUrl)"\s*:\s*"([^"]+)"/);
          const url = urlMatch
            ? normalizeUrl(urlMatch[1], baseUrl)
            : `${baseUrl}/product/${encodeURIComponent(name.substring(0, 50))}`;

          deals.push({
            name: cleanName(name),
            url,
            price,
            originalPrice: null,
            store: retailer.slug,
          });
        }
      }
    } catch {
      // Invalid JSON, skip
    }
  }

  return deals;
}

/**
 * Find dollar prices in a text context.
 */
function findPricesInContext(text: string): number[] {
  const priceRegex = /\$\s*([\d,]+\.?\d{0,2})/g;
  const prices: number[] = [];
  let match;

  while ((match = priceRegex.exec(text)) !== null) {
    const price = parsePrice(match[1]);
    if (price !== null && price > 0) {
      prices.push(price);
    }
  }

  return prices;
}

/**
 * Find a product name near a link context.
 */
function findNameInContext(
  context: string,
  retailer: RetailerConfig
): string | null {
  for (const pattern of retailer.namePatterns) {
    const regex = new RegExp(pattern.source, pattern.flags);
    const match = regex.exec(context);
    if (match && match[1]) {
      const name = cleanName(match[1]);
      if (name.length >= 5) return name;
    }
  }

  // Fallback: find text in title-like tags
  const titleMatch = context.match(
    /(?:title|aria-label|alt)="([^"]{10,150})"/i
  );
  if (titleMatch) return cleanName(titleMatch[1]);

  // Last resort: find text between > and < that looks like a product name
  const textMatch = context.match(/>([A-Z][^<]{15,120})</);
  if (textMatch) return cleanName(textMatch[1]);

  return null;
}

/**
 * Clean up a product name.
 */
function cleanName(name: string): string {
  return name
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\\u[\dA-Fa-f]{4}/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .substring(0, 200);
}

/**
 * Normalize a URL to absolute.
 */
function normalizeUrl(url: string, baseUrl: string): string {
  if (!url) return baseUrl;
  if (url.startsWith("http")) return url.split("?")[0]; // strip tracking params
  if (url.startsWith("/")) return baseUrl + url.split("?")[0];
  return url;
}
