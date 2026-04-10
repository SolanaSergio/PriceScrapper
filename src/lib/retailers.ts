/**
 * Retailer configurations for auto-scanning deal/clearance pages.
 * Each retailer has multiple feed URLs targeting clearance, deals, and sale sections.
 */

export interface RetailerConfig {
  name: string;
  slug: string;
  enabled: boolean;
  /** URLs to scan for deals — clearance pages, deal feeds, sale sections */
  feedUrls: string[];
  /** Whether pages need JS rendering (React/Next.js sites) */
  needsRendering: boolean;
  /** Regex patterns to extract product links from feed pages */
  productLinkPatterns: RegExp[];
  /** Regex/patterns to extract price from product HTML */
  pricePatterns: RegExp[];
  /** Pattern to extract product name */
  namePatterns: RegExp[];
}

export const RETAILERS: RetailerConfig[] = [
  {
    name: "Amazon",
    slug: "amazon",
    enabled: true,
    feedUrls: [
      "https://www.amazon.com/deals",
      "https://www.amazon.com/gp/goldbox",
      "https://www.amazon.com/gp/bestsellers",
      "https://www.amazon.com/s?k=clearance&s=price-asc-rank",
      "https://www.amazon.com/s?k=deal+of+the+day",
    ],
    needsRendering: false,
    productLinkPatterns: [
      /href="(\/(?:dp|gp\/product)\/[A-Z0-9]{10}[^"]*?)"/g,
      /href="(https:\/\/www\.amazon\.com\/(?:dp|gp\/product)\/[A-Z0-9]{10}[^"]*?)"/g,
    ],
    pricePatterns: [
      /class="a-offscreen">\s*\$([\d,]+\.?\d*)/g,
      /priceAmount":\s*"?([\d.]+)"?/g,
      /"price":\s*"?\$?([\d,.]+)"?/g,
    ],
    namePatterns: [
      /class="a-size-medium[^"]*"[^>]*>\s*([^<]+)/g,
      /class="a-text-normal"[^>]*>\s*<span[^>]*>([^<]+)/g,
      /"name"\s*:\s*"([^"]+)"/g,
    ],
  },
  {
    name: "Walmart",
    slug: "walmart",
    enabled: true,
    feedUrls: [
      "https://www.walmart.com/shop/deals",
      "https://www.walmart.com/shop/deals/flash-deals",
      "https://www.walmart.com/browse/clearance/0/0/?facet=special_offers%3AClearance",
      "https://www.walmart.com/shop/deals/rollbacks",
    ],
    needsRendering: false,
    productLinkPatterns: [
      /href="(\/ip\/[^"]+)"/g,
      /href="(https:\/\/www\.walmart\.com\/ip\/[^"]+)"/g,
    ],
    pricePatterns: [
      /currentPrice":\s*\{[^}]*"price":\s*([\d.]+)/g,
      /\$\s*([\d,]+\.?\d{0,2})/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /aria-label="([^"]{10,150})"/g,
    ],
  },
  {
    name: "Target",
    slug: "target",
    enabled: true,
    feedUrls: [
      "https://www.target.com/c/clearance",
      "https://www.target.com/c/top-deals",
      "https://www.target.com/c/sale",
    ],
    // Target requires browser rendering — returns empty shell with plain fetch
    needsRendering: true,
    productLinkPatterns: [
      /href="(\/p\/[^"]+\/-\/A-\d+[^"]*)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"current_retail":\s*([\d.]+)/g,
    ],
    namePatterns: [
      /"title"\s*:\s*"([^"]{10,150})"/g,
      /data-test="product-title"[^>]*>([^<]+)/g,
    ],
  },
  {
    name: "Lowe's",
    slug: "lowes",
    enabled: true,
    feedUrls: [
      // Lowe's blocks plain fetch (403). Requires browser rendering.
      "https://www.lowes.com/l/shop/clearance-702",
      "https://www.lowes.com/l/shop/deals-of-the-day",
      "https://www.lowes.com/l/shop/weekly-deals",
    ],
    // Lowe's returns 403 on plain fetch — requires browser rendering
    needsRendering: true,
    productLinkPatterns: [
      /href="(\/pd\/[^"]+)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"sellingPrice":\s*([\d.]+)/g,
    ],
    namePatterns: [
      /"productName"\s*:\s*"([^"]+)"/g,
      /alt="([^"]{10,150})"/g,
    ],
  },
  {
    name: "Home Depot",
    slug: "homedepot",
    enabled: true,
    feedUrls: [
      // Home Depot blocks plain fetch (connection refused/403). Requires browser rendering.
      "https://www.homedepot.com/b/Savings-Center/N-5yc1vZ1z0u4ne",
      "https://www.homedepot.com/b/Savings-Center-Special-Buy-Of-The-Day/N-5yc1vZc89p",
      "https://www.homedepot.com/b/Savings-Center-Clearance/N-5yc1vZbx1v",
    ],
    // Home Depot returns 403/connection refused on plain fetch — requires browser rendering
    needsRendering: true,
    productLinkPatterns: [
      /href="(\/p\/[^"]+\/\d{9}[^"]*)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"price":\s*([\d.]+)/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /data-testid="product-header"[^>]*>([^<]+)/g,
    ],
  },
  {
    name: "Best Buy",
    slug: "bestbuy",
    enabled: true,
    feedUrls: [
      // Best Buy blocks plain fetch (403). Requires browser rendering.
      "https://www.bestbuy.com/site/misc/deal-of-the-day/pcmcat248000050016.c",
      "https://www.bestbuy.com/site/misc/clearance-outlet/pcmcat1563299784498.c",
      "https://www.bestbuy.com/site/top-deals/all-deals/pcmcat343000050004.c",
    ],
    // Best Buy returns 403 on plain fetch — requires browser rendering
    needsRendering: true,
    productLinkPatterns: [
      /href="(\/site\/[^"]*\/\d+\.p[^"]*)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"currentPrice":\s*([\d.]+)/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /class="sku-title"[^>]*><a[^>]*>([^<]+)/g,
    ],
  },
  {
    name: "eBay",
    slug: "ebay",
    enabled: true,
    feedUrls: [
      "https://www.ebay.com/deals",
      "https://www.ebay.com/globaldeals",
      "https://www.ebay.com/e/daily-deals/todays-deals",
    ],
    needsRendering: false, // eBay deals pages work without JS
    productLinkPatterns: [
      /href="(https:\/\/www\.ebay\.com\/itm\/[^"]+)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"price"\s*:\s*"?([\d.]+)"?/g,
    ],
    namePatterns: [
      /class="[^"]*title[^"]*"[^>]*>([^<]{10,150})/g,
      /"name"\s*:\s*"([^"]{10,150})"/g,
    ],
  },
  {
    name: "Costco",
    slug: "costco",
    enabled: true,
    feedUrls: [
      "https://www.costco.com/CatalogSearch?dept=All&keyword=clearance",
      "https://www.costco.com/savings.html",
      "https://www.costco.com/warehouse-hot-buys.html",
    ],
    needsRendering: true,
    productLinkPatterns: [
      /href="(\/p\/[^"]+)"/g,
      /href="(https:\/\/www\.costco\.com\/[^"]*\.product\.\d+\.html[^"]*)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"price":\s*"?([\d.]+)"?/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /class="description"[^>]*>([^<]{10,150})/g,
    ],
  },
  {
    name: "Macy's",
    slug: "macys",
    enabled: true,
    feedUrls: [
      "https://www.macys.com/shop/sale",
      "https://www.macys.com/shop/sale/clearance",
      "https://www.macys.com/shop/featured/deal-of-the-day",
    ],
    needsRendering: true,
    productLinkPatterns: [
      /href="(\/shop\/product\/[^"]+)"/g,
      /href="(https:\/\/www\.macys\.com\/shop\/product\/[^"]+)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"price":\s*"?([\d.]+)"?/g,
      /"salePrice":\s*([\d.]+)/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /class="productDescription"[^>]*>[^<]*<a[^>]*>([^<]+)/g,
    ],
  },
  {
    name: "Nordstrom",
    slug: "nordstrom",
    enabled: true,
    feedUrls: [
      "https://www.nordstrom.com/browse/sale",
      "https://www.nordstrom.com/browse/sale/clearance",
      "https://www.nordstrom.com/browse/anniversary-sale",
    ],
    needsRendering: true,
    productLinkPatterns: [
      /href="(\/s\/[^"]+)"/g,
      /href="(https:\/\/www\.nordstrom\.com\/s\/[^"]+)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"price":\s*"?([\d.]+)"?/g,
      /"currentPrice":\s*([\d.]+)/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /class="[^"]*product-title[^"]*"[^>]*>([^<]+)/g,
    ],
  },
  {
    name: "Nike",
    slug: "nike",
    enabled: true,
    feedUrls: [
      "https://www.nike.com/w/sale-3yaep",
      "https://www.nike.com/w/mens-sale-3yaepznik1",
      "https://www.nike.com/w/womens-sale-3yaepz5e1x6",
    ],
    needsRendering: true,
    productLinkPatterns: [
      /href="(\/t\/[^"]+)"/g,
      /href="(https:\/\/www\.nike\.com\/t\/[^"]+)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"currentPrice":\s*([\d.]+)/g,
      /"price":\s*"?([\d.]+)"?/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /class="product-card__title"[^>]*>([^<]+)/g,
    ],
  },
  {
    name: "Adidas",
    slug: "adidas",
    enabled: true,
    feedUrls: [
      "https://www.adidas.com/us/sale",
      "https://www.adidas.com/us/men-sale",
      "https://www.adidas.com/us/women-sale",
    ],
    needsRendering: true,
    productLinkPatterns: [
      /href="(\/us\/[^"]*\.html[^"]*)"/g,
      /href="(https:\/\/www\.adidas\.com\/us\/[^"]*\.html[^"]*)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"price":\s*"?([\d.]+)"?/g,
      /"salePrice":\s*([\d.]+)/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /class="[^"]*product-card__title[^"]*"[^>]*>([^<]+)/g,
    ],
  },
  {
    name: "Kohl's",
    slug: "kohls",
    enabled: true,
    feedUrls: [
      "https://www.kohls.com/sale-event/deals.jsp",
      "https://www.kohls.com/sale-event/clearance.jsp",
      "https://www.kohls.com/sale-event/wow-deals.jsp",
    ],
    needsRendering: true,
    productLinkPatterns: [
      /href="(\/product\/prd-[^"]+)"/g,
      /href="(https:\/\/www\.kohls\.com\/product\/prd-[^"]+)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"price":\s*"?([\d.]+)"?/g,
      /"salePrice":\s*([\d.]+)/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /class="[^"]*prod_nameBlock[^"]*"[^>]*>([^<]+)/g,
    ],
  },
  {
    name: "Sam's Club",
    slug: "samsclub",
    enabled: true,
    feedUrls: [
      "https://www.samsclub.com/b/instant-savings/12520",
      "https://www.samsclub.com/b/clearance/12560",
      "https://www.samsclub.com/b/whats-new-surprise-savings/12550",
    ],
    needsRendering: true,
    productLinkPatterns: [
      /href="(\/p\/[^"]+)"/g,
      /href="(https:\/\/www\.samsclub\.com\/p\/[^"]+)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"price":\s*"?([\d.]+)"?/g,
      /"finalPrice":\s*\{[^}]*"amount":\s*([\d.]+)/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /class="[^"]*ProductTitle[^"]*"[^>]*>([^<]+)/g,
    ],
  },
  {
    name: "Newegg",
    slug: "newegg",
    enabled: true,
    feedUrls: [
      "https://www.newegg.com/Shell-Shocker/EventSaleStore/ID-5",
      "https://www.newegg.com/todays-deals",
      "https://www.newegg.com/d/daily-deals",
    ],
    needsRendering: false,
    productLinkPatterns: [
      /href="(https:\/\/www\.newegg\.com\/[^"]*\/p\/[^"]+)"/g,
      /href="(\/p\/[^"]+)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"price":\s*"?([\d.]+)"?/g,
      /"finalPrice":\s*"?([\d.]+)"?/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /class="item-title"[^>]*>([^<]{10,150})/g,
    ],
  },
  {
    name: "B&H Photo",
    slug: "bhphoto",
    enabled: true,
    feedUrls: [
      "https://www.bhphotovideo.com/c/browse/deal-zone/ci/17590/N/4294548091",
      "https://www.bhphotovideo.com/c/browse/deal-zone-new-deals/ci/17590/N/4294548091+4294180702",
    ],
    needsRendering: false,
    productLinkPatterns: [
      /href="(\/c\/product\/\d+[^"]*)"/g,
      /href="(https:\/\/www\.bhphotovideo\.com\/c\/product\/\d+[^"]*)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"price":\s*"?([\d.]+)"?/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /data-selenium="miniProductPageDescription"[^>]*>([^<]+)/g,
    ],
  },
  {
    name: "Staples",
    slug: "staples",
    enabled: true,
    feedUrls: [
      "https://www.staples.com/deals",
      "https://www.staples.com/deals/clearance/BI1634771",
      "https://www.staples.com/deals/weekly-deals/BI1634782",
    ],
    needsRendering: true,
    productLinkPatterns: [
      /href="(\/[^"]*\/product_[^"]+)"/g,
      /href="(https:\/\/www\.staples\.com\/[^"]*\/product_[^"]+)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"price":\s*"?([\d.]+)"?/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /class="[^"]*product-title[^"]*"[^>]*>([^<]+)/g,
    ],
  },
  {
    name: "GameStop",
    slug: "gamestop",
    enabled: true,
    feedUrls: [
      "https://www.gamestop.com/deals",
      "https://www.gamestop.com/collection/clearance",
      "https://www.gamestop.com/deals/deal-of-the-day",
    ],
    needsRendering: true,
    productLinkPatterns: [
      /href="(\/[^"]*\/[\w-]+-\d+\.html[^"]*)"/g,
      /href="(https:\/\/www\.gamestop\.com\/[^"]*\/[\w-]+-\d+\.html[^"]*)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"price":\s*"?([\d.]+)"?/g,
      /"salePrice":\s*([\d.]+)/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /class="[^"]*product-name[^"]*"[^>]*>([^<]+)/g,
    ],
  },
  {
    name: "Wayfair",
    slug: "wayfair",
    enabled: true,
    feedUrls: [
      "https://www.wayfair.com/daily-sales",
      "https://www.wayfair.com/daily-sales/clearance",
      "https://www.wayfair.com/deals",
    ],
    needsRendering: true,
    productLinkPatterns: [
      /href="(\/[^"]*\.html[^"]*)"/g,
      /href="(https:\/\/www\.wayfair\.com\/[^"]*\.html[^"]*)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"price":\s*"?([\d.]+)"?/g,
      /"salePrice":\s*([\d.]+)/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /class="[^"]*ProductName[^"]*"[^>]*>([^<]+)/g,
    ],
  },
  {
    name: "Overstock",
    slug: "overstock",
    enabled: true,
    feedUrls: [
      "https://www.overstock.com/clearance",
      "https://www.overstock.com/deals",
      "https://www.overstock.com/flash-deals",
    ],
    needsRendering: false,
    productLinkPatterns: [
      /href="(\/[^"]*\/product\/\d+[^"]*)"/g,
      /href="(https:\/\/www\.overstock\.com\/[^"]*\/product\/\d+[^"]*)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"price":\s*"?([\d.]+)"?/g,
      /"salePrice":\s*([\d.]+)/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /class="[^"]*product-title[^"]*"[^>]*>([^<]+)/g,
    ],
  },
  {
    name: "Micro Center",
    slug: "microcenter",
    enabled: true,
    feedUrls: [
      "https://www.microcenter.com/site/content/specialoffers.aspx",
      "https://www.microcenter.com/search/search_results.aspx?Ntk=all&sortby=pricelow&N=4294966937",
      "https://www.microcenter.com/site/brands/open-box.aspx",
    ],
    needsRendering: false,
    productLinkPatterns: [
      /href="(\/product\/\d+\/[^"]+)"/g,
      /href="(https:\/\/www\.microcenter\.com\/product\/\d+\/[^"]+)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"price":\s*"?([\d.]+)"?/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /class="[^"]*ProductTitle[^"]*"[^>]*>([^<]+)/g,
      /data-name="([^"]{10,150})"/g,
    ],
  },
  {
    name: "JCPenney",
    slug: "jcpenney",
    enabled: true,
    feedUrls: [
      "https://www.jcpenney.com/g/clearance",
      "https://www.jcpenney.com/g/sales-and-coupons",
      "https://www.jcpenney.com/g/doorbusters",
    ],
    needsRendering: true,
    productLinkPatterns: [
      /href="(\/p\/[^"]+)"/g,
      /href="(https:\/\/www\.jcpenney\.com\/p\/[^"]+)"/g,
    ],
    pricePatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /"price":\s*"?([\d.]+)"?/g,
      /"salePrice":\s*([\d.]+)/g,
    ],
    namePatterns: [
      /"name"\s*:\s*"([^"]{10,150})"/g,
      /class="[^"]*product_title[^"]*"[^>]*>([^<]+)/g,
    ],
  },
];

/**
 * Get all enabled retailers.
 */
export function getEnabledRetailers(): RetailerConfig[] {
  return RETAILERS.filter((r) => r.enabled);
}
