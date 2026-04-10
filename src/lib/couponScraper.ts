import { Env } from "../types";

// --- Types ---

interface CouponSource {
  name: string;
  urlTemplate: string; // {store} will be replaced with store slug
  type: "retailmenot" | "couponscom" | "dealspotr";
}

interface ScrapedCoupon {
  code: string;
  description: string;
  discountText: string;
  expiresAt: string | null;
}

// --- Coupon Sources ---

const COUPON_SOURCES: CouponSource[] = [
  {
    name: "RetailMeNot",
    urlTemplate: "https://www.retailmenot.com/view/{store}",
    type: "retailmenot",
  },
  {
    name: "Coupons.com",
    urlTemplate: "https://www.coupons.com/coupon-codes/{store}/",
    type: "couponscom",
  },
  {
    name: "Dealspotr",
    urlTemplate: "https://dealspotr.com/promo-codes/{store}",
    type: "dealspotr",
  },
];

// --- Store Slug Mappings ---

const STORE_COUPON_SLUGS: Record<string, string[]> = {
  amazon: ["amazon.com", "amazon"],
  walmart: ["walmart.com", "walmart"],
  target: ["target.com", "target"],
  bestbuy: ["bestbuy.com", "best-buy"],
  ebay: ["ebay.com", "ebay"],
  macys: ["macys.com", "macys"],
  nordstrom: ["nordstrom.com", "nordstrom"],
  nike: ["nike.com", "nike"],
  adidas: ["adidas.com", "adidas"],
  kohls: ["kohls.com", "kohls"],
  newegg: ["newegg.com", "newegg"],
  gamestop: ["gamestop.com", "gamestop"],
  wayfair: ["wayfair.com", "wayfair"],
  jcpenney: ["jcpenney.com", "jcpenney"],
  staples: ["staples.com", "staples"],
};

// --- KV Cache Key ---

const CACHE_PREFIX = "coupon_scrape:";
const CACHE_TTL_SECONDS = 6 * 60 * 60; // 6 hours

// --- Main Entry Point ---

export async function scrapeAllCoupons(env: Env, force = false): Promise<string> {
  const stores = Object.keys(STORE_COUPON_SLUGS);
  let totalInserted = 0;
  let totalUpdated = 0;
  let totalErrors = 0;
  const skippedStores: string[] = [];

  for (const store of stores) {
    // Rate-limit: skip if scraped within the last 6 hours
    const cacheKey = `${CACHE_PREFIX}${store}`;
    if (!force) {
      const cached = await env.CACHE.get(cacheKey);
      if (cached) {
        skippedStores.push(store);
        continue;
      }
    }

    const slugs = STORE_COUPON_SLUGS[store];
    const allCoupons: ScrapedCoupon[] = [];

    for (const source of COUPON_SOURCES) {
      // Try each slug variant for this source
      for (const slug of slugs) {
        const url = source.urlTemplate.replace("{store}", slug);
        try {
          const html = await fetchPage(url);
          if (!html) continue;

          const coupons = extractCoupons(html, source.type);
          if (coupons.length > 0) {
            allCoupons.push(...coupons);
            break; // Got results for this source, no need to try other slugs
          }
        } catch (err) {
          console.log(
            `[couponScraper] Error fetching ${source.name} for ${store} (${slug}):`,
            err instanceof Error ? err.message : err
          );
          totalErrors++;
        }
      }
    }

    // Deduplicate by code
    const uniqueCoupons = deduplicateCoupons(allCoupons);

    // Upsert into DB
    for (const coupon of uniqueCoupons) {
      try {
        const result = await upsertCoupon(env, store, coupon);
        if (result === "inserted") totalInserted++;
        else if (result === "updated") totalUpdated++;
      } catch (err) {
        console.log(
          `[couponScraper] DB error for ${store} code=${coupon.code}:`,
          err instanceof Error ? err.message : err
        );
        totalErrors++;
      }
    }

    // Mark this store as scraped in cache
    await env.CACHE.put(cacheKey, new Date().toISOString(), {
      expirationTtl: CACHE_TTL_SECONDS,
    });
  }

  const summary = [
    `Coupon scrape complete.`,
    `Inserted: ${totalInserted}, Updated: ${totalUpdated}, Errors: ${totalErrors}.`,
    `Stores scraped: ${stores.length - skippedStores.length}/${stores.length}.`,
    skippedStores.length > 0
      ? `Skipped (cached): ${skippedStores.join(", ")}.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  console.log(`[couponScraper] ${summary}`);
  return summary;
}

// --- Fetch ---

async function fetchPage(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
      },
      redirect: "follow",
    });

    if (!response.ok) {
      console.log(`[couponScraper] HTTP ${response.status} for ${url}`);
      return null;
    }

    return await response.text();
  } catch (err) {
    console.log(
      `[couponScraper] Fetch failed for ${url}:`,
      err instanceof Error ? err.message : err
    );
    return null;
  }
}

// --- Extraction Router ---

function extractCoupons(html: string, type: CouponSource["type"]): ScrapedCoupon[] {
  switch (type) {
    case "retailmenot":
      return extractRetailMeNotCoupons(html);
    case "couponscom":
      return extractCouponsComCoupons(html);
    case "dealspotr":
      return extractDealspotrCoupons(html);
  }
}

// --- RetailMeNot Extraction ---

function extractRetailMeNotCoupons(html: string): ScrapedCoupon[] {
  const coupons: ScrapedCoupon[] = [];

  // Pattern: data-code="SAVE20" or similar data attributes
  const dataCodeRegex = /data-code="([A-Z0-9]{4,20})"/gi;
  let match: RegExpExecArray | null;
  while ((match = dataCodeRegex.exec(html)) !== null) {
    const code = match[1];
    const context = extractSurroundingText(html, match.index, 500);
    coupons.push({
      code,
      description: extractDescription(context),
      discountText: extractDiscountText(context),
      expiresAt: extractExpiryDate(context),
    });
  }

  // Pattern: class="code" or coupon-code elements
  const codeElementRegex =
    /class="[^"]*(?:coupon-code|code-text|code-value|offer-code)[^"]*"[^>]*>([A-Z0-9]{4,20})<\//gi;
  while ((match = codeElementRegex.exec(html)) !== null) {
    const code = match[1];
    if (!coupons.some((c) => c.code === code)) {
      const context = extractSurroundingText(html, match.index, 500);
      coupons.push({
        code,
        description: extractDescription(context),
        discountText: extractDiscountText(context),
        expiresAt: extractExpiryDate(context),
      });
    }
  }

  // Generic coupon code pattern in visible text blocks
  appendGenericCodes(html, coupons);

  return coupons;
}

// --- Coupons.com Extraction ---

function extractCouponsComCoupons(html: string): ScrapedCoupon[] {
  const coupons: ScrapedCoupon[] = [];

  // Pattern: data-coupon-code, data-code, or similar
  const dataAttrRegex =
    /data-(?:coupon-code|promo-code|code)="([A-Z0-9]{4,20})"/gi;
  let match: RegExpExecArray | null;
  while ((match = dataAttrRegex.exec(html)) !== null) {
    const code = match[1];
    const context = extractSurroundingText(html, match.index, 500);
    coupons.push({
      code,
      description: extractDescription(context),
      discountText: extractDiscountText(context),
      expiresAt: extractExpiryDate(context),
    });
  }

  // Pattern: elements with class containing "promo", "coupon", "code"
  const promoCodeRegex =
    /class="[^"]*(?:promo-code|coupon-code|deal-code|code-display)[^"]*"[^>]*>([A-Z0-9]{4,20})<\//gi;
  while ((match = promoCodeRegex.exec(html)) !== null) {
    const code = match[1];
    if (!coupons.some((c) => c.code === code)) {
      const context = extractSurroundingText(html, match.index, 500);
      coupons.push({
        code,
        description: extractDescription(context),
        discountText: extractDiscountText(context),
        expiresAt: extractExpiryDate(context),
      });
    }
  }

  appendGenericCodes(html, coupons);

  return coupons;
}

// --- Dealspotr Extraction ---

function extractDealspotrCoupons(html: string): ScrapedCoupon[] {
  const coupons: ScrapedCoupon[] = [];

  // Dealspotr often uses data-clipboard-text for copy-to-clipboard codes
  const clipboardRegex = /data-clipboard-text="([A-Z0-9]{4,20})"/gi;
  let match: RegExpExecArray | null;
  while ((match = clipboardRegex.exec(html)) !== null) {
    const code = match[1];
    const context = extractSurroundingText(html, match.index, 500);
    coupons.push({
      code,
      description: extractDescription(context),
      discountText: extractDiscountText(context),
      expiresAt: extractExpiryDate(context),
    });
  }

  // Pattern: code display areas
  const codeDisplayRegex =
    /class="[^"]*(?:deal-code|promo-code|coupon-code|code-text|code-box)[^"]*"[^>]*>([A-Z0-9]{4,20})<\//gi;
  while ((match = codeDisplayRegex.exec(html)) !== null) {
    const code = match[1];
    if (!coupons.some((c) => c.code === code)) {
      const context = extractSurroundingText(html, match.index, 500);
      coupons.push({
        code,
        description: extractDescription(context),
        discountText: extractDiscountText(context),
        expiresAt: extractExpiryDate(context),
      });
    }
  }

  appendGenericCodes(html, coupons);

  return coupons;
}

// --- Generic Code Extraction ---

/**
 * Looks for coupon-code-like strings in visible text near coupon-related context.
 * Coupon codes are typically 4-20 chars, all uppercase alphanumeric.
 */
function appendGenericCodes(html: string, coupons: ScrapedCoupon[]): void {
  // Look for codes near coupon-related keywords
  const couponContextRegex =
    /(?:code|promo|coupon|discount|voucher|offer)\s*(?::|is|=)?\s*"?\b([A-Z][A-Z0-9]{3,19})\b"?/gi;
  let match: RegExpExecArray | null;

  while ((match = couponContextRegex.exec(html)) !== null) {
    const code = match[1];
    // Filter out common false positives
    if (isLikelyCouponCode(code) && !coupons.some((c) => c.code === code)) {
      const context = extractSurroundingText(html, match.index, 500);
      coupons.push({
        code,
        description: extractDescription(context),
        discountText: extractDiscountText(context),
        expiresAt: extractExpiryDate(context),
      });
    }
  }
}

/**
 * Filters out strings that look like HTML/CSS/JS identifiers rather than coupon codes.
 */
function isLikelyCouponCode(code: string): boolean {
  if (code.length < 4 || code.length > 20) return false;

  // Must contain at least one digit (most real coupon codes do)
  if (!/\d/.test(code)) return false;

  // Filter out common false positives
  const falsePositives = new Set([
    "UTF8",
    "HTML",
    "HTTP",
    "HTTPS",
    "JSON",
    "TRUE",
    "FALSE",
    "NULL",
    "NONE",
    "AUTO",
    "BODY",
    "HEAD",
    "META",
    "LINK",
    "SPAN",
    "FONT",
    "BOLD",
    "POST",
  ]);
  return !falsePositives.has(code);
}

// --- Text Extraction Helpers ---

/**
 * Gets surrounding text around a match position for context extraction.
 */
function extractSurroundingText(
  html: string,
  position: number,
  radius: number
): string {
  const start = Math.max(0, position - radius);
  const end = Math.min(html.length, position + radius);
  return html.slice(start, end);
}

/**
 * Extracts a human-readable description from nearby HTML context.
 */
function extractDescription(context: string): string {
  // Aggressively strip all HTML/SVG/CSS artifacts
  const text = context
    .replace(/<svg[\s\S]*?<\/svg>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<path[^>]*?\/?\s*>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\b\w+="[^"]*"/g, "")            // all attr="value" pairs
    .replace(/[MLHVCSQTAZ][\d.,\s-]{4,}/g, "")  // SVG path data
    .replace(/\b[a-z]\d+,\d+[,\d.a-z-]*/gi, "") // more SVG coords
    .replace(/<path\b[^>]*/gi, "")              // leftover path fragments
    .replace(/(?:grid-row|@media|min-width|max-width|display|padding|margin)[^;]*;?/gi, "") // CSS
    .replace(/=\d+px\)?:?/g, "")               // CSS breakpoint residue
    .replace(/\bShow Code\b/gi, "")
    .replace(/\bcopy-coupon\b/gi, "")
    .replace(/\btype="button"/gi, "")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  // Look for descriptive text patterns
  const descPatterns = [
    /(\d+%\s*[Oo]ff\b.{0,80})/,
    /(\$\d+\.?\d*\s*[Oo]ff\b.{0,80})/,
    /(?:get|save|enjoy|take|receive)\s+.{10,80}?(?:\.|$)/i,
    /(?:free shipping|free delivery|buy one get one|bogo).{0,60}/i,
  ];

  for (const pattern of descPatterns) {
    const match = text.match(pattern);
    if (match) {
      return match[0].replace(/\s+/g, " ").trim().slice(0, 200);
    }
  }

  // Fallback: grab text that looks like human-readable content
  const sentences = text.match(/[A-Z][a-z].{10,120}/);
  if (sentences) return sentences[0].trim().slice(0, 150);

  const cleaned = text.replace(/[^a-zA-Z0-9$%., -]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned.slice(0, 150) || "Coupon code";
}

/**
 * Extracts discount text like "20% off" or "$10 off".
 */
function extractDiscountText(context: string): string {
  const text = context.replace(/<[^>]+>/g, " ");

  const discountPatterns = [
    /(\d+%\s*off)/i,
    /(\$\d+\.?\d*\s*off)/i,
    /(buy\s+\d+\s+get\s+\d+\s*(?:free)?)/i,
    /(free\s+shipping)/i,
    /(bogo)/i,
    /(\d+%\s*(?:discount|savings?))/i,
    /(\$\d+\.?\d*\s*(?:discount|savings?))/i,
  ];

  for (const pattern of discountPatterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }

  return "";
}

/**
 * Extracts an expiry date from context text.
 */
function extractExpiryDate(context: string): string | null {
  const text = context.replace(/<[^>]+>/g, " ");

  // Match date patterns near "expires", "valid until", "ends", "exp"
  const expiryPatterns = [
    /(?:expires?|valid\s+(?:until|through|thru)|ends?)\s*:?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
    /(?:expires?|valid\s+(?:until|through|thru)|ends?)\s*:?\s*(\w+\s+\d{1,2},?\s*\d{4})/i,
    /(?:expires?|valid\s+(?:until|through|thru)|ends?)\s*:?\s*(\d{4}-\d{2}-\d{2})/i,
  ];

  for (const pattern of expiryPatterns) {
    const match = text.match(pattern);
    if (match) {
      const parsed = tryParseDate(match[1]);
      if (parsed) return parsed;
    }
  }

  return null;
}

/**
 * Attempts to parse a date string into ISO format (YYYY-MM-DD).
 */
function tryParseDate(dateStr: string): string | null {
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split("T")[0];
    }
  } catch {
    // ignore
  }
  return null;
}

// --- Deduplication ---

function deduplicateCoupons(coupons: ScrapedCoupon[]): ScrapedCoupon[] {
  const seen = new Map<string, ScrapedCoupon>();
  for (const coupon of coupons) {
    const key = coupon.code.toUpperCase();
    if (!seen.has(key)) {
      seen.set(key, coupon);
    } else {
      // Keep the one with more info
      const existing = seen.get(key)!;
      if (
        coupon.description.length > existing.description.length ||
        (coupon.discountText && !existing.discountText)
      ) {
        seen.set(key, coupon);
      }
    }
  }
  return Array.from(seen.values());
}

// --- Database ---

async function upsertCoupon(
  env: Env,
  store: string,
  coupon: ScrapedCoupon
): Promise<"inserted" | "updated" | "skipped"> {
  // Check if coupon already exists
  const existing = await env.DB.prepare(
    "SELECT id, description, discount_text FROM coupons WHERE store = ? AND code = ?"
  )
    .bind(store, coupon.code)
    .first<{ id: number; description: string; discount_text: string }>();

  if (existing) {
    // Update if we have better data
    const hasNewData =
      (coupon.description.length > existing.description.length) ||
      (coupon.discountText && !existing.discount_text);

    if (hasNewData) {
      await env.DB.prepare(
        `UPDATE coupons
         SET description = ?, discount_text = ?, expires_at = ?, updated_at = datetime('now'), active = 1
         WHERE id = ?`
      )
        .bind(
          coupon.description,
          coupon.discountText,
          coupon.expiresAt,
          existing.id
        )
        .run();
      return "updated";
    }
    return "skipped";
  }

  // Insert new coupon
  await env.DB.prepare(
    `INSERT INTO coupons (store, code, description, discount_text, source, expires_at, active)
     VALUES (?, ?, ?, ?, 'scrape', ?, 1)`
  )
    .bind(
      store,
      coupon.code,
      coupon.description,
      coupon.discountText,
      coupon.expiresAt
    )
    .run();
  return "inserted";
}
