import { Env, ScrapeResult, Product } from "../types";

/**
 * Detects the store from a URL and returns a config for scraping.
 */
export function detectStore(url: string): { store: string; selector: string } {
  const hostname = new URL(url).hostname.toLowerCase();

  if (hostname.includes("amazon")) {
    return {
      store: "amazon",
      // Amazon price selectors - tries multiple common ones
      selector:
        "#priceblock_ourprice, #priceblock_dealprice, .a-price .a-offscreen, #corePrice_feature_div .a-offscreen, #tp_price_block_total_price_ww .a-offscreen",
    };
  }
  if (hostname.includes("walmart")) {
    return {
      store: "walmart",
      selector: '[itemprop="price"], [data-testid="price-wrap"] span',
    };
  }
  if (hostname.includes("target")) {
    return {
      store: "target",
      selector: '[data-test="product-price"]',
    };
  }
  if (hostname.includes("bestbuy")) {
    return {
      store: "bestbuy",
      selector: ".priceView-customer-price span, .priceView-hero-price span",
    };
  }
  if (hostname.includes("ebay")) {
    return {
      store: "ebay",
      selector: ".x-price-primary span, #prcIsum",
    };
  }
  if (hostname.includes("costco")) {
    return {
      store: "costco",
      selector: '[automation-id="itemPriceOutput"], .price, #pull-right-price span',
    };
  }
  if (hostname.includes("macys")) {
    return {
      store: "macys",
      selector: '.lowest-sale-price, .regular-price, [data-auto="price-display"]',
    };
  }
  if (hostname.includes("nordstrom")) {
    return {
      store: "nordstrom",
      selector: '[class*="Price"] span, .sale-price, .regular-price',
    };
  }
  if (hostname.includes("nike")) {
    return {
      store: "nike",
      selector: '[data-test="product-price"], .product-price, .css-1emn094',
    };
  }
  if (hostname.includes("adidas")) {
    return {
      store: "adidas",
      selector: '.gl-price-item, [data-auto-id="sale-price"], [data-auto-id="price"]',
    };
  }
  if (hostname.includes("kohls")) {
    return {
      store: "kohls",
      selector: '.sale-price, .regular-price, [class*="prodPriceAmt"]',
    };
  }
  if (hostname.includes("samsclub")) {
    return {
      store: "samsclub",
      selector: '[class*="Price-charPrice"], .Price-group, [data-testid="price"]',
    };
  }
  if (hostname.includes("newegg")) {
    return {
      store: "newegg",
      selector: '.price-current, .price-was, li[class*="price-current"]',
    };
  }
  if (hostname.includes("bhphotovideo")) {
    return {
      store: "bhphoto",
      selector: '[data-selenium="pricingPrice"], .price_1DPoE',
    };
  }
  if (hostname.includes("staples")) {
    return {
      store: "staples",
      selector: '.price-info__final_price, [data-product-price], .price-info span',
    };
  }
  if (hostname.includes("gamestop")) {
    return {
      store: "gamestop",
      selector: '.actual-price, .old-price, [class*="priceCol"]',
    };
  }
  if (hostname.includes("wayfair")) {
    return {
      store: "wayfair",
      selector: '[class*="SFPrice"], .BasePriceBlock, [data-enzyme-id="PriceBlock"]',
    };
  }
  if (hostname.includes("overstock")) {
    return {
      store: "overstock",
      selector: '.monetary-price-value, [itemprop="price"], .product-price',
    };
  }
  if (hostname.includes("microcenter")) {
    return {
      store: "microcenter",
      selector: '#pricing, .price span, [itemprop="price"]',
    };
  }
  if (hostname.includes("jcpenney")) {
    return {
      store: "jcpenney",
      selector: '.price-sale, .price-original, [data-automation-id="price"]',
    };
  }

  // Generic fallback - looks for common price patterns
  return {
    store: "other",
    selector: '[class*="price"], [id*="price"], [data-price]',
  };
}

/**
 * Extracts a numeric price from text like "$1,234.56" or "1.234,56 €"
 */
export function parsePrice(text: string): number | null {
  if (!text) return null;

  // Remove currency symbols and whitespace
  let cleaned = text.replace(/[^0-9.,]/g, "").trim();
  if (!cleaned) return null;

  // Handle formats: "1,234.56" or "1.234,56"
  const lastComma = cleaned.lastIndexOf(",");
  const lastDot = cleaned.lastIndexOf(".");

  if (lastComma > lastDot) {
    // European format: 1.234,56 → 1234.56
    cleaned = cleaned.replace(/\./g, "").replace(",", ".");
  } else {
    // US format: 1,234.56 → 1234.56
    cleaned = cleaned.replace(/,/g, "");
  }

  const price = parseFloat(cleaned);
  return isNaN(price) ? null : price;
}

/**
 * Scrapes a product page using Cloudflare Browser Rendering REST API.
 * Uses the /content endpoint (single page) to get HTML and parse the price.
 */
export async function scrapeProduct(
  product: Product,
  env: Env
): Promise<ScrapeResult> {
  try {
    // First try a lightweight fetch (no browser rendering)
    const quickResult = await scrapeWithFetch(product);
    if (quickResult.price !== null) {
      return quickResult;
    }

    // Fall back to Browser Rendering API for JS-heavy pages
    if (env.CF_ACCOUNT_ID && env.CF_API_TOKEN) {
      return await scrapeWithBrowserRendering(product, env);
    }

    return quickResult;
  } catch (err) {
    return {
      price: null,
      error: err instanceof Error ? err.message : "Unknown scrape error",
    };
  }
}

/**
 * Quick scrape using plain fetch — works for sites with prices in the HTML.
 */
async function scrapeWithFetch(product: Product): Promise<ScrapeResult> {
  const response = await fetch(product.url, {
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
    return { price: null, error: `HTTP ${response.status}` };
  }

  const html = await response.text();
  return extractPriceFromHTML(html, product.selector);
}

/**
 * Scrape using Cloudflare Browser Rendering API for JS-rendered pages.
 */
async function scrapeWithBrowserRendering(
  product: Product,
  env: Env
): Promise<ScrapeResult> {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/browser-rendering/content`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.CF_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: product.url,
        gotoOptions: { waitUntil: "networkidle2", timeout: 30000 },
        rejectResourceTypes: ["image", "media", "font"],
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    return {
      price: null,
      error: `Browser Rendering error: ${response.status} - ${errText}`,
    };
  }

  const html = await response.text();
  return extractPriceFromHTML(html, product.selector);
}

/**
 * Extract price from HTML string using regex-based selector matching.
 * Workers don't have DOM parsing, so we use regex patterns.
 */
function extractPriceFromHTML(
  html: string,
  selector: string
): ScrapeResult {
  // Try to find price patterns near selector-matching areas
  const selectors = selector.split(",").map((s) => s.trim());

  for (const sel of selectors) {
    // Convert CSS selector to a rough regex to find the area
    const pattern = selectorToPattern(sel);
    if (!pattern) continue;

    const match = html.match(pattern);
    if (match) {
      // Look for price-like text in the matched area
      const area = match[0];
      const priceMatch = area.match(
        /\$[\d,]+\.?\d*|[\d,]+\.?\d*\s*(?:USD|dollars?)/i
      );
      if (priceMatch) {
        const price = parsePrice(priceMatch[0]);
        if (price !== null && price > 0) {
          return { price };
        }
      }
    }
  }

  // Fallback: find any price-like pattern in the page
  const prices = findAllPrices(html);
  if (prices.length > 0) {
    // Return the most common/likely price (smallest reasonable one)
    const validPrices = prices.filter((p) => p >= 0.01 && p < 100000);
    if (validPrices.length > 0) {
      return { price: Math.min(...validPrices) };
    }
  }

  return { price: null, error: "Could not find price on page" };
}

/**
 * Convert a CSS selector into a rough regex pattern.
 */
function selectorToPattern(selector: string): RegExp | null {
  // Handle class selectors like .a-price or .priceView-customer-price
  const classMatch = selector.match(/\.([a-zA-Z0-9_-]+)/);
  if (classMatch) {
    const className = classMatch[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(
      `class="[^"]*${className}[^"]*"[^>]*>[^<]{0,200}`,
      "i"
    );
  }

  // Handle ID selectors like #priceblock_ourprice
  const idMatch = selector.match(/#([a-zA-Z0-9_-]+)/);
  if (idMatch) {
    const id = idMatch[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`id="${id}"[^>]*>[^<]{0,200}`, "i");
  }

  // Handle attribute selectors like [itemprop="price"]
  const attrMatch = selector.match(
    /\[([a-zA-Z-]+)="([^"]+)"\]/
  );
  if (attrMatch) {
    const attr = attrMatch[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const val = attrMatch[2].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`${attr}="${val}"[^>]*>[^<]{0,200}`, "i");
  }

  return null;
}

/**
 * Find all dollar-formatted prices in HTML.
 */
function findAllPrices(html: string): number[] {
  const priceRegex = /\$\s?([\d,]+\.?\d{0,2})/g;
  const prices: number[] = [];
  let match;

  while ((match = priceRegex.exec(html)) !== null) {
    const price = parsePrice(match[1]);
    if (price !== null) {
      prices.push(price);
    }
  }

  return prices;
}
