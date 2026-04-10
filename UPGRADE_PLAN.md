# PriceScrapper — Full Upgrade Plan

## Current State Analysis

### What Exists
- **Stack**: Cloudflare Workers + D1 (SQLite) + KV cache + Browser Rendering API
- **Retailers**: Amazon, Walmart, Target, Lowe's, Home Depot, Best Buy, eBay (7 total)
- **Scraping**: HTML regex-based extraction (JSON-LD, inline JSON, link context)
- **Dashboard**: Single-file inline HTML, basic dark theme, tables only
- **Notifications**: Discord webhooks only
- **Scheduling**: Cron every 2 hours
- **Manual tracking**: Paste a URL to track a single product

### What's Missing
- No coupon code discovery
- No deal aggregator feeds (Slickdeals, DealNews)
- Missing major retailers (Costco, Macy's, Nordstrom, Nike, etc.)
- No category filtering or search
- No deal scoring/ranking intelligence
- Dashboard is basic tables — no visual appeal, no charts, no deal cards
- No autonomous deal discovery beyond scraping retailer pages
- No price history charts
- No "deal quality" scoring

---

## Upgrade Architecture

### 1. Expanded Retailer Coverage (7 → 20+)
New retailers to add:
- **Costco** (costco.com) — clearance, warehouse deals
- **Macy's** (macys.com) — clearance, flash sales
- **Nordstrom** (nordstrom.com) — sale, clearance rack
- **Nike** (nike.com) — sale section
- **Adidas** (adidas.com) — sale outlet
- **Kohl's** (kohls.com) — clearance, coupons
- **Sam's Club** (samsclub.com) — instant savings
- **Costco** (costco.com) — deals
- **Newegg** (newegg.com) — shell shockers, daily deals
- **B&H Photo** (bhphotovideo.com) — deal zone
- **Staples** (staples.com) — deals
- **GameStop** (gamestop.com) — deals, clearance
- **Micro Center** (microcenter.com) — deals
- **Wayfair** (wayfair.com) — daily sales
- **Overstock** (overstock.com) — clearance

### 2. Deal Aggregator Feeds (NEW — autonomous discovery)
Instead of only scraping retailer pages, pull from deal aggregators:
- **Slickdeals RSS** — frontpage deals, popular deals, trending
- **DealNews RSS** — most recent, editors' choice, most popular
- These are free, public RSS feeds that surface community-vetted deals
- This is the #1 way to find deals autonomously without scraping every retailer

### 3. Coupon Code Scraping (NEW)
Scrape coupon sites for active codes:
- **RetailMeNot** — scrape store pages for coupon codes
- **Coupons.com** — scrape for printable/digital coupons  
- **Honey-style approach**: maintain a database of known coupon codes per store
- Store coupon codes in a new `coupons` table
- Display relevant coupons alongside deals on the dashboard

### 4. Deal Scoring Engine (NEW)
Score each deal on quality:
- **Discount depth**: deeper discount = higher score
- **Source credibility**: Slickdeals frontpage > random scrape
- **Time sensitivity**: flash deals scored higher
- **Historical context**: price at all-time low = highest score
- **Community signal**: if from Slickdeals with high votes = better

### 5. Dashboard UI Overhaul
Complete redesign:
- **Hero section** with live deal count and savings stats
- **Deal cards** instead of tables (image placeholder, price, discount badge)
- **Category tabs**: Electronics, Home, Fashion, Sports, Gaming, etc.
- **Search bar** for finding deals by keyword
- **Price history sparkline charts** (inline SVG)
- **Coupon code section** with copy-to-clipboard
- **Real-time scan status** with progress indicator
- **Responsive mobile-first design**
- **Glass-morphism / modern dark UI** with gradients
- **Toast notifications** for new deals found
- **Settings panel** for configuring thresholds, notifications, retailers

### 6. Database Schema Updates
New tables needed:
- `coupons` — store, code, description, expiry, verified, source
- `deal_scores` — product_id, score, factors
- `scan_log` — timestamp, retailer, deals_found, errors, duration

### 7. Smarter Scheduling
- Stagger retailer scans to avoid rate limits
- Priority scan: aggregator feeds every 30min, retailer pages every 2h
- "Hot deal" re-check: if a deal looks like a glitch, verify within 5 minutes

---

## Implementation Order
1. Database migration (new tables)
2. Deal aggregator feeds (Slickdeals + DealNews RSS)
3. Coupon scraper module
4. Expanded retailers
5. Deal scoring engine
6. New API endpoints
7. Full dashboard UI overhaul
8. Settings/configuration panel

---

## Data Sources Summary

| Source | Type | Update Frequency | Free? |
|--------|------|-------------------|-------|
| Slickdeals RSS | Deal aggregator | Every 15min | ✅ |
| DealNews RSS | Deal aggregator | Every 15min | ✅ |
| Amazon deals page | Direct scrape | Every 2h | ✅ |
| Walmart deals page | Direct scrape | Every 2h | ✅ |
| Target clearance | Direct scrape (needs rendering) | Every 2h | ✅ |
| Best Buy deals | Direct scrape (needs rendering) | Every 2h | ✅ |
| eBay deals | Direct scrape | Every 2h | ✅ |
| RetailMeNot | Coupon scrape | Every 6h | ✅ |
| Coupons.com | Coupon scrape | Every 6h | ✅ |
| + 15 more retailers | Direct scrape | Every 2h | ✅ |
