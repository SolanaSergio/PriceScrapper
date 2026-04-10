# 🔍 PriceScrapper — Deal & Price Glitch Finder

A serverless price monitoring system built on **Cloudflare Workers** that automatically scrapes product prices, detects massive price drops and pricing glitches, and sends real-time alerts to Discord.

## Architecture

```
┌─────────────────────────────────────────────────┐
│  Cloudflare Workers (Free Tier)                 │
│                                                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────────┐  │
│  │ Dashboard │  │ REST API │  │ Cron Trigger  │  │
│  │  (HTML)   │  │ /api/*   │  │ (every 2hrs) │  │
│  └──────────┘  └──────────┘  └──────┬───────┘  │
│                                      │          │
│  ┌──────────────────────────────────┐│          │
│  │         Price Checker            ││          │
│  │  ┌─────────┐ ┌────────────────┐ ││          │
│  │  │  Fetch   │ │  Browser       │ ││          │
│  │  │ (fast)   │ │  Rendering API │ ││          │
│  │  └─────────┘ └────────────────┘ ││          │
│  └──────────────────────────────────┘│          │
│                                      │          │
│  ┌──────────┐  ┌──────────┐         │          │
│  │ D1 (SQL) │  │ KV Cache │         │          │
│  │ 5GB free │  │ 1GB free │         │          │
│  └──────────┘  └──────────┘         │          │
└─────────────────────────────────────┼──────────┘
                                      │
                              ┌───────▼────────┐
                              │ Discord/Telegram│
                              │   Webhook       │
                              └────────────────┘
```

## Free Tier Limits

| Service               | Free Limit                   | Our Usage          |
|------------------------|-----------------------------|--------------------|
| Workers Requests       | 100,000/day                 | ~hundreds/day      |
| D1 Database            | 5GB, 5M reads/day           | Well within limits |
| KV Storage             | 1GB, 100K reads/day         | Minimal            |
| Cron Triggers          | 5 per account               | 1 (every 2 hours)  |
| Browser Rendering      | 10 min/day                  | Only for JS sites  |

## Setup

### 1. Install Wrangler & Login

```bash
npm install
npx wrangler login
```

### 2. Create D1 Database

```bash
npm run db:create
```

Copy the `database_id` from the output and paste it into `wrangler.toml`.

### 3. Create KV Namespace

```bash
npx wrangler kv namespace create CACHE
```

Copy the `id` from the output and paste it into `wrangler.toml`.

### 4. Run Database Migration

```bash
# For local dev
npm run db:migrate:local

# For production
npm run db:migrate
```

### 5. Configure Notifications (Optional)

1. Create a Discord webhook in your server (Server Settings → Integrations → Webhooks)
2. Add the webhook URL to `wrangler.toml` under `DISCORD_WEBHOOK_URL`

### 6. Configure Browser Rendering (Optional)

For JavaScript-heavy sites (React/Next.js), add your Cloudflare credentials:

1. Get your Account ID from the Cloudflare dashboard
2. Create an API token with "Browser Rendering - Edit" permission
3. Set `CF_ACCOUNT_ID` and `CF_API_TOKEN` in `wrangler.toml` (or use secrets)

```bash
npx wrangler secret put CF_API_TOKEN
```

### 7. Deploy

```bash
# Local development
npm run dev

# Deploy to production
npm run deploy
```

## Usage

### Web Dashboard

Visit your Worker URL to see the dashboard. From there you can:
- Add product URLs to track
- View current prices and historical data
- See best deals and price glitch alerts
- Manually trigger price checks

### API Endpoints

| Method | Endpoint                     | Description                |
|--------|------------------------------|----------------------------|
| POST   | `/api/products`              | Add a product to track     |
| GET    | `/api/products`              | List all tracked products  |
| DELETE | `/api/products/:id`          | Remove a product           |
| GET    | `/api/products/:id/history`  | Get price history          |
| GET    | `/api/deals`                 | Get best current deals     |
| GET    | `/api/alerts`                | Get recent price alerts    |
| POST   | `/api/check`                 | Manually trigger check     |

### Adding a Product

```bash
curl -X POST https://your-worker.workers.dev/api/products \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.amazon.com/dp/B0EXAMPLE", "name": "Cool Gadget"}'
```

## How Price Glitch Detection Works

1. **Cron trigger** runs every 2 hours
2. For each tracked product, it fetches the page and extracts the price
3. Compares the new price to the last known price
4. If the drop exceeds the threshold (default 50%), it:
   - Records a price alert in D1
   - Sends a Discord notification with details
   - Highlights it on the dashboard
5. A 90%+ drop is flagged as a **PRICE GLITCH** 🚨

## Supported Stores

Auto-detected with optimized selectors:
- **Amazon** — product pages
- **Walmart** — product pages
- **Target** — product pages
- **Best Buy** — product pages
- **eBay** — listings
- **Any website** — generic price detection fallback

## Tips for Finding Glitches

- Track **high-value items** ($100+) — glitches are more impactful
- Add items from **multiple stores** — different stores glitch differently
- Monitor **new listings** — they sometimes have placeholder prices
- Check during **overnight hours** — system updates can cause brief glitches
- Set a **lower threshold** (30%) to catch moderate deals too
