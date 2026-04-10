import { Env } from "../types";
import { parsePrice } from "./scraper";

interface FeedSource {
  name: string;
  slug: string;
  url: string;
  type: "rss" | "atom";
}

const DEAL_FEEDS: FeedSource[] = [
  {
    name: "Slickdeals Frontpage",
    slug: "slickdeals",
    url: "https://slickdeals.net/newsearch.php?mode=frontpage&searcharea=deals&searchin=first&rss=1",
    type: "rss",
  },
  {
    name: "Slickdeals Popular",
    slug: "slickdeals",
    url: "https://slickdeals.net/newsearch.php?mode=popdeals&searcharea=deals&searchin=first&rss=1",
    type: "rss",
  },
  {
    name: "DealNews Recent",
    slug: "dealnews",
    url: "https://www.dealnews.com/?rss=1&sort=time",
    type: "rss",
  },
  {
    name: "DealNews Editors Choice",
    slug: "dealnews",
    url: "https://www.dealnews.com/f1682/Staff-Pick/?rss=1",
    type: "rss",
  },
  {
    name: "DealNews Popular",
    slug: "dealnews",
    url: "https://www.dealnews.com/?rss=1&sort=hotness",
    type: "rss",
  },
];

interface FeedItem {
  title: string;
  link: string;
  description: string;
  guid: string;
  pubDate: string;
}

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  electronics: [
    "tv", "laptop", "phone", "tablet", "headphones", "speaker", "camera",
    "monitor", "earbuds", "charger", "cable", "bluetooth", "wireless",
    "smartwatch", "kindle", "ipad", "macbook", "chromebook", "roku",
    "firestick", "echo", "alexa", "sonos", "airpods",
  ],
  home: [
    "furniture", "kitchen", "appliance", "mattress", "vacuum", "garden",
    "tool", "bedding", "pillow", "towel", "rug", "curtain", "blender",
    "instant pot", "air fryer", "cookware", "dyson", "roomba",
  ],
  fashion: [
    "clothing", "shoes", "jacket", "dress", "shirt", "pants", "sneakers",
    "boots", "sandals", "hoodie", "jeans", "coat", "sweater", "nike",
    "adidas", "puma", "levis",
  ],
  sports: [
    "fitness", "workout", "bike", "camping", "outdoor", "yoga", "running",
    "hiking", "tent", "backpack", "kayak", "weights", "treadmill",
  ],
  gaming: [
    "game", "console", "playstation", "xbox", "nintendo", "steam", "ps5",
    "switch", "controller", "gpu", "graphics card", "gaming",
  ],
  grocery: [
    "food", "snack", "coffee", "drink", "vitamin", "protein", "cereal",
    "candy", "chocolate", "tea", "supplement",
  ],
  beauty: [
    "skincare", "makeup", "perfume", "hair", "lotion", "shampoo",
    "conditioner", "serum", "moisturizer", "sunscreen", "cologne",
  ],
  auto: [
    "car", "tire", "motor", "dash cam", "automotive", "oil", "wiper",
    "battery", "jumper", "gps",
  ],
};

export function detectCategoryFromTitle(title: string): string {
  const lower = title.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lower.includes(keyword)) {
        return category;
      }
    }
  }
  return "other";
}

function getDealScore(feedName: string): number {
  if (feedName === "Slickdeals Frontpage") return 90;
  if (feedName === "DealNews Editors Choice") return 85;
  if (feedName === "Slickdeals Popular") return 80;
  if (feedName === "DealNews Popular") return 75;
  if (feedName === "DealNews Recent") return 70;
  return 60;
}

function detectRetailer(link: string): string {
  const lower = link.toLowerCase();
  if (lower.includes("amazon.com")) return "amazon";
  if (lower.includes("walmart.com")) return "walmart";
  if (lower.includes("target.com")) return "target";
  if (lower.includes("bestbuy.com")) return "bestbuy";
  if (lower.includes("ebay.com")) return "ebay";
  if (lower.includes("homedepot.com")) return "homedepot";
  if (lower.includes("lowes.com")) return "lowes";
  if (lower.includes("costco.com")) return "costco";
  if (lower.includes("newegg.com")) return "newegg";
  if (lower.includes("bhphoto") || lower.includes("b&h")) return "bhphoto";
  if (lower.includes("macys.com")) return "macys";
  if (lower.includes("kohls.com")) return "kohls";
  if (lower.includes("nordstrom.com")) return "nordstrom";
  try {
    const host = new URL(link).hostname.replace("www.", "").split(".")[0];
    return host || "unknown";
  } catch {
    return "unknown";
  }
}

function extractPriceFromText(text: string): number | null {
  const pricePattern = /\$\s?([\d,]+\.?\d{0,2})/g;
  const matches = [...text.matchAll(pricePattern)];
  if (matches.length === 0) return null;

  const prices: number[] = [];
  for (const m of matches) {
    const p = parsePrice(m[1]);
    if (p !== null && p > 0 && p < 100000) {
      prices.push(p);
    }
  }
  return prices.length > 0 ? Math.min(...prices) : null;
}

function stripCdata(text: string): string {
  return text.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
}

function extractTag(xml: string, tag: string): string {
  const pattern = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i");
  const match = xml.match(pattern);
  if (!match) return "";
  return stripCdata(match[1]).trim();
}

function parseRssFeed(xml: string): FeedItem[] {
  const items: FeedItem[] = [];
  const itemPattern = /<item[\s>]([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;

  while ((match = itemPattern.exec(xml)) !== null) {
    const block = match[1];
    const title = extractTag(block, "title");
    let link = extractTag(block, "link");

    // Handle <link> that might be empty with the URL on the next line
    if (!link) {
      const linkMatch = block.match(/<link[^>]*\/?\s*>\s*(https?:\/\/[^\s<]+)/i);
      if (linkMatch) link = linkMatch[1].trim();
    }

    const description = extractTag(block, "description");
    let guid = extractTag(block, "guid");
    if (!guid) guid = link || title;
    const pubDate = extractTag(block, "pubDate");

    if (title && link) {
      items.push({
        title: title.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"'),
        link: link.trim(),
        description: description.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">"),
        guid,
        pubDate,
      });
    }
  }

  return items;
}

export async function fetchAllFeeds(env: Env): Promise<string> {
  let totalNew = 0;
  let totalUpdated = 0;
  let totalSkipped = 0;
  let errors = 0;
  const startTime = Date.now();

  for (const feed of DEAL_FEEDS) {
    try {
      const result = await processFeed(feed, env);
      totalNew += result.newDeals;
      totalUpdated += result.updated;
      totalSkipped += result.skipped;
    } catch (err) {
      console.error(`Error fetching feed "${feed.name}":`, err);
      errors++;
    }
  }

  const duration = Date.now() - startTime;

  await env.DB.prepare(
    `INSERT INTO scan_log (source, deals_found, errors, duration_ms) VALUES (?, ?, ?, ?)`
  )
    .bind("feed", totalNew + totalUpdated, errors, duration)
    .run();

  const summary = `Feed scan complete in ${duration}ms. New: ${totalNew}, Updated: ${totalUpdated}, Skipped: ${totalSkipped}, Errors: ${errors}`;
  console.log(summary);
  return summary;
}

async function processFeed(
  feed: FeedSource,
  env: Env
): Promise<{ newDeals: number; updated: number; skipped: number }> {
  let newDeals = 0;
  let updated = 0;
  let skipped = 0;

  const response = await fetch(feed.url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      Accept: "application/rss+xml, application/xml, text/xml, */*;q=0.1",
      "Accept-Language": "en-US,en;q=0.5",
    },
    redirect: "follow",
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} fetching ${feed.name}`);
  }

  const xml = await response.text();
  const items = parseRssFeed(xml);
  const dealScore = getDealScore(feed.name);

  for (const item of items) {
    try {
      const cacheKey = `feed:guid:${item.guid}`;
      const cached = await env.CACHE.get(cacheKey);
      if (cached) {
        skipped++;
        continue;
      }

      const price = extractPriceFromText(item.title) ?? extractPriceFromText(item.description);
      const store = detectRetailer(item.link);
      const category = detectCategoryFromTitle(item.title);

      const existing = await env.DB.prepare(
        "SELECT id, deal_score FROM products WHERE url = ?"
      )
        .bind(item.link)
        .first<{ id: number; deal_score: number }>();

      if (existing) {
        if (dealScore > existing.deal_score) {
          await env.DB.prepare(
            "UPDATE products SET deal_score = ?, last_checked = datetime('now') WHERE id = ?"
          )
            .bind(dealScore, existing.id)
            .run();
          updated++;
        } else {
          skipped++;
        }
      } else {
        await env.DB.prepare(
          `INSERT OR IGNORE INTO products
           (name, url, store, selector, current_price, original_price, lowest_price, category, deal_score, source, last_checked)
           VALUES (?, ?, ?, '', ?, ?, ?, ?, ?, 'feed', datetime('now'))`
        )
          .bind(
            item.title,
            item.link,
            store,
            price,
            price,
            price,
            category,
            dealScore
          )
          .run();
        newDeals++;
      }

      // Cache the GUID for 24 hours to avoid re-processing
      await env.CACHE.put(cacheKey, "1", { expirationTtl: 86400 });
    } catch (err) {
      console.error(`Error processing feed item "${item.title}":`, err);
    }
  }

  return { newDeals, updated, skipped };
}
