/**
 * Serves the dashboard HTML — full-featured deal finder UI.
 */
export function serveDashboard(): Response {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>PriceScrapper — Autonomous Deal & Coupon Finder</title>
  <style>
    :root {
      --bg-primary: #06060a;
      --bg-card: #0d0d14;
      --bg-card-hover: #12121c;
      --bg-input: #0a0a12;
      --border: #1a1a2e;
      --border-hover: #2a2a4e;
      --text-primary: #e8e8f0;
      --text-secondary: #8888a0;
      --text-muted: #555570;
      --accent: #00e87b;
      --accent-dim: #00c466;
      --accent-glow: rgba(0, 232, 123, 0.15);
      --hot: #ff5544;
      --hot-glow: rgba(255, 85, 68, 0.15);
      --warn: #ffaa22;
      --info: #4488ff;
      --info-dim: #3366cc;
      --purple: #aa66ff;
    }

    * { margin: 0; padding: 0; box-sizing: border-box; }

    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: var(--bg-primary);
      color: var(--text-primary);
      min-height: 100vh;
      line-height: 1.5;
    }

    /* ─── Layout ─── */
    .app { max-width: 1400px; margin: 0 auto; padding: 20px 24px; }

    /* ─── Header ─── */
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 0 24px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 24px;
      flex-wrap: wrap;
      gap: 16px;
    }
    .logo {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .logo-icon {
      width: 40px;
      height: 40px;
      background: linear-gradient(135deg, var(--accent), #00b4d8);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
    }
    .logo h1 {
      font-size: 1.5rem;
      font-weight: 700;
      background: linear-gradient(135deg, var(--accent), #00b4d8);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }
    .logo .tagline {
      font-size: 12px;
      color: var(--text-muted);
      margin-top: -2px;
    }
    .header-actions {
      display: flex;
      gap: 8px;
      align-items: center;
    }

    /* ─── Search ─── */
    .search-wrap {
      position: relative;
      width: 100%;
      max-width: 500px;
      margin: 0 16px;
    }
    .search-wrap input {
      width: 100%;
      padding: 10px 16px 10px 40px;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 12px;
      color: var(--text-primary);
      font-size: 14px;
      outline: none;
      transition: border-color 0.2s;
    }
    .search-wrap input:focus { border-color: var(--accent); }
    .search-wrap input::placeholder { color: var(--text-muted); }
    .search-wrap::before {
      content: '🔍';
      position: absolute;
      left: 14px;
      top: 50%;
      transform: translateY(-50%);
      font-size: 14px;
    }

    /* ─── Stats Grid ─── */
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 12px;
      margin-bottom: 24px;
    }
    .stat {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 20px;
      position: relative;
      overflow: hidden;
      transition: transform 0.2s, border-color 0.2s;
    }
    .stat:hover { transform: translateY(-2px); border-color: var(--border-hover); }
    .stat .icon {
      font-size: 28px;
      margin-bottom: 8px;
    }
    .stat .value {
      font-size: 2rem;
      font-weight: 800;
      background: linear-gradient(135deg, var(--accent), #00b4d8);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      line-height: 1.2;
    }
    .stat .label {
      font-size: 12px;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-top: 4px;
    }
    .stat.glitch .value {
      background: linear-gradient(135deg, var(--hot), #ff8844);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }
    .stat.purple .value {
      background: linear-gradient(135deg, var(--purple), #ff66aa);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }
    .stat::after {
      content: '';
      position: absolute;
      top: 0;
      right: 0;
      width: 80px;
      height: 80px;
      background: var(--accent-glow);
      border-radius: 50%;
      transform: translate(30px, -30px);
      pointer-events: none;
    }
    .stat.glitch::after { background: var(--hot-glow); }

    /* ─── Retailer Chips ─── */
    .retailers-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 20px;
      padding: 16px;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 16px;
    }
    .retailers-bar .label {
      font-size: 12px;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      width: 100%;
      margin-bottom: 6px;
    }
    .chip {
      padding: 4px 12px;
      background: rgba(68, 136, 255, 0.08);
      border: 1px solid rgba(68, 136, 255, 0.2);
      border-radius: 20px;
      font-size: 12px;
      color: var(--info);
      white-space: nowrap;
    }

    /* ─── Navigation Tabs ─── */
    .nav-tabs {
      display: flex;
      gap: 0;
      margin-bottom: 20px;
      border-bottom: 1px solid var(--border);
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
    }
    .nav-tab {
      padding: 12px 20px;
      background: none;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      font-size: 14px;
      font-weight: 500;
      border-bottom: 2px solid transparent;
      transition: all 0.2s;
      white-space: nowrap;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .nav-tab:hover { color: var(--text-secondary); }
    .nav-tab.active { color: var(--accent); border-bottom-color: var(--accent); }
    .nav-tab .badge-count {
      background: var(--accent-glow);
      color: var(--accent);
      padding: 1px 7px;
      border-radius: 10px;
      font-size: 11px;
      font-weight: 600;
    }

    /* ─── Buttons ─── */
    .btn {
      padding: 10px 20px;
      border: none;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.2s;
    }
    .btn-primary {
      background: linear-gradient(135deg, var(--accent), var(--accent-dim));
      color: #000;
    }
    .btn-primary:hover { filter: brightness(1.1); transform: translateY(-1px); }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
    .btn-secondary {
      background: var(--bg-card);
      color: var(--text-secondary);
      border: 1px solid var(--border);
    }
    .btn-secondary:hover { border-color: var(--border-hover); color: var(--text-primary); }
    .btn-danger {
      background: rgba(255, 68, 68, 0.1);
      color: var(--hot);
      border: 1px solid rgba(255, 68, 68, 0.2);
      padding: 6px 12px;
      font-size: 12px;
    }
    .btn-danger:hover { background: rgba(255, 68, 68, 0.2); }
    .btn-sm { padding: 6px 12px; font-size: 12px; }

    /* ─── Action Bar ─── */
    .action-bar {
      display: flex;
      gap: 8px;
      margin-bottom: 16px;
      flex-wrap: wrap;
      align-items: center;
    }
    .action-bar .spacer { flex: 1; }

    /* ─── Filter Pills ─── */
    .filter-pills {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }
    .pill {
      padding: 6px 14px;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 20px;
      color: var(--text-muted);
      cursor: pointer;
      font-size: 12px;
      transition: all 0.2s;
    }
    .pill:hover { border-color: var(--border-hover); color: var(--text-secondary); }
    .pill.active { background: var(--accent-glow); border-color: var(--accent); color: var(--accent); }

    /* ─── Tab Content ─── */
    .tab-panel { display: none; }
    .tab-panel.active { display: block; }

    /* ─── Deal Cards Grid ─── */
    .deals-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 14px;
    }
    .deal-card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 20px;
      transition: all 0.2s;
      position: relative;
      overflow: hidden;
    }
    .deal-card:hover {
      border-color: var(--border-hover);
      transform: translateY(-2px);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    }
    .deal-card.glitch {
      border-color: rgba(255, 68, 68, 0.3);
      background: linear-gradient(135deg, var(--bg-card) 80%, rgba(255, 68, 68, 0.05));
    }
    .deal-card.hot {
      border-color: rgba(255, 170, 34, 0.3);
    }
    .deal-card .card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 12px;
    }
    .deal-card .store-badge {
      padding: 3px 10px;
      border-radius: 8px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      background: rgba(68, 136, 255, 0.1);
      color: var(--info);
      border: 1px solid rgba(68, 136, 255, 0.2);
    }
    .deal-card .discount-badge {
      padding: 3px 10px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 700;
    }
    .discount-green { background: rgba(0, 232, 123, 0.12); color: var(--accent); }
    .discount-hot { background: rgba(255, 170, 34, 0.12); color: var(--warn); }
    .discount-glitch { background: rgba(255, 68, 68, 0.15); color: var(--hot); animation: glitch-pulse 2s infinite; }
    @keyframes glitch-pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.7; } }

    .deal-card .product-name {
      font-size: 14px;
      font-weight: 500;
      color: var(--text-primary);
      margin-bottom: 12px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      line-height: 1.4;
    }
    .deal-card .price-row {
      display: flex;
      align-items: baseline;
      gap: 10px;
      margin-bottom: 12px;
    }
    .deal-card .current-price {
      font-size: 1.6rem;
      font-weight: 800;
      color: var(--accent);
    }
    .deal-card.glitch .current-price { color: var(--hot); }
    .deal-card .original-price {
      font-size: 14px;
      color: var(--text-muted);
      text-decoration: line-through;
    }
    .deal-card .savings {
      font-size: 12px;
      color: var(--accent);
      font-weight: 600;
    }
    .deal-card .card-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 12px;
      border-top: 1px solid var(--border);
    }
    .deal-card .meta {
      font-size: 11px;
      color: var(--text-muted);
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .deal-card .buy-link {
      padding: 6px 16px;
      background: linear-gradient(135deg, var(--accent), var(--accent-dim));
      color: #000;
      text-decoration: none;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 700;
      transition: all 0.2s;
    }
    .deal-card .buy-link:hover { filter: brightness(1.1); transform: scale(1.02); }
    .deal-card .source-tag {
      position: absolute;
      top: 12px;
      right: 12px;
      font-size: 10px;
      padding: 2px 6px;
      border-radius: 4px;
      background: rgba(170, 102, 255, 0.1);
      color: var(--purple);
    }
    .deal-card .category-tag {
      font-size: 10px;
      padding: 2px 8px;
      border-radius: 4px;
      background: rgba(68, 136, 255, 0.08);
      color: var(--info-dim);
      text-transform: capitalize;
    }

    /* ─── Coupon Cards ─── */
    .coupons-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 12px;
    }
    .coupon-card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 16px 20px;
      display: flex;
      align-items: center;
      gap: 16px;
      transition: all 0.2s;
    }
    .coupon-card:hover { border-color: var(--border-hover); }
    .coupon-card .coupon-code {
      background: var(--bg-input);
      border: 1px dashed var(--accent);
      border-radius: 8px;
      padding: 8px 14px;
      font-family: 'Courier New', monospace;
      font-size: 14px;
      font-weight: 700;
      color: var(--accent);
      letter-spacing: 1px;
      min-width: 100px;
      text-align: center;
      cursor: pointer;
      transition: all 0.2s;
      position: relative;
    }
    .coupon-card .coupon-code:hover { background: var(--accent-glow); }
    .coupon-card .coupon-code.copied {
      background: var(--accent-glow);
      border-color: var(--accent);
    }
    .coupon-card .coupon-info { flex: 1; }
    .coupon-card .coupon-desc {
      font-size: 13px;
      color: var(--text-primary);
      margin-bottom: 4px;
    }
    .coupon-card .coupon-meta {
      font-size: 11px;
      color: var(--text-muted);
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .coupon-card .coupon-store {
      text-transform: capitalize;
      color: var(--info);
      font-weight: 600;
    }

    /* ─── Alerts Table ─── */
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    .data-table th {
      text-align: left;
      padding: 10px 14px;
      color: var(--text-muted);
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-bottom: 1px solid var(--border);
      font-weight: 600;
    }
    .data-table td {
      padding: 12px 14px;
      border-bottom: 1px solid rgba(26, 26, 46, 0.5);
      vertical-align: middle;
    }
    .data-table tr:hover { background: var(--bg-card-hover); }
    .data-table a { color: var(--info); text-decoration: none; }
    .data-table a:hover { text-decoration: underline; }

    .truncate {
      max-width: 260px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      display: inline-block;
      vertical-align: middle;
    }

    .price-drop { color: var(--accent); font-weight: 700; }
    .price-glitch { color: var(--hot); font-weight: 700; }

    /* ─── Manual Add Form ─── */
    .add-form {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 24px;
    }
    .add-form h3 {
      font-size: 16px;
      margin-bottom: 4px;
    }
    .add-form .subtitle {
      color: var(--text-muted);
      font-size: 13px;
      margin-bottom: 16px;
    }
    .form-row {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }
    .form-row input {
      flex: 1;
      min-width: 200px;
      padding: 10px 16px;
      background: var(--bg-input);
      border: 1px solid var(--border);
      border-radius: 10px;
      color: var(--text-primary);
      font-size: 14px;
      outline: none;
      transition: border-color 0.2s;
    }
    .form-row input:focus { border-color: var(--accent); }
    .form-row input::placeholder { color: var(--text-muted); }

    /* ─── Status Toast ─── */
    .toast {
      position: fixed;
      bottom: 24px;
      right: 24px;
      padding: 14px 20px;
      border-radius: 12px;
      font-size: 13px;
      font-weight: 500;
      z-index: 1000;
      transform: translateY(100px);
      opacity: 0;
      transition: all 0.3s ease;
      max-width: 400px;
    }
    .toast.show { transform: translateY(0); opacity: 1; }
    .toast.success { background: rgba(0, 232, 123, 0.15); border: 1px solid rgba(0, 232, 123, 0.3); color: var(--accent); }
    .toast.error { background: rgba(255, 68, 68, 0.15); border: 1px solid rgba(255, 68, 68, 0.3); color: var(--hot); }
    .toast.loading { background: rgba(68, 136, 255, 0.15); border: 1px solid rgba(68, 136, 255, 0.3); color: var(--info); }

    /* ─── Empty State ─── */
    .empty-state {
      text-align: center;
      padding: 60px 20px;
      color: var(--text-muted);
    }
    .empty-state .icon { font-size: 48px; margin-bottom: 16px; opacity: 0.5; }
    .empty-state h3 { font-size: 16px; color: var(--text-secondary); margin-bottom: 8px; }
    .empty-state p { font-size: 13px; }

    /* ─── Scan Progress ─── */
    .scan-progress {
      display: none;
      background: var(--bg-card);
      border: 1px solid rgba(68, 136, 255, 0.3);
      border-radius: 12px;
      padding: 14px 20px;
      margin-bottom: 16px;
      align-items: center;
      gap: 12px;
    }
    .scan-progress.active { display: flex; }
    .scan-progress .spinner {
      width: 20px;
      height: 20px;
      border: 2px solid var(--border);
      border-top-color: var(--info);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .scan-progress .text { font-size: 13px; color: var(--info); }

    /* ─── Settings Panel ─── */
    .settings-panel {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 24px;
    }
    .settings-group {
      margin-bottom: 20px;
    }
    .settings-group h3 {
      font-size: 14px;
      color: var(--text-primary);
      margin-bottom: 10px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .settings-group .desc {
      font-size: 12px;
      color: var(--text-muted);
      margin-bottom: 8px;
    }
    .settings-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      gap: 6px;
    }
    .retailer-toggle {
      padding: 8px 12px;
      background: var(--bg-input);
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 12px;
      color: var(--text-secondary);
      cursor: pointer;
      transition: all 0.2s;
      text-align: center;
    }
    .retailer-toggle.enabled {
      background: rgba(0, 232, 123, 0.08);
      border-color: rgba(0, 232, 123, 0.3);
      color: var(--accent);
    }

    /* ─── Responsive ─── */
    @media (max-width: 768px) {
      .app { padding: 12px 16px; }
      .header { flex-direction: column; align-items: flex-start; }
      .search-wrap { max-width: 100%; margin: 0; }
      .stats-grid { grid-template-columns: repeat(2, 1fr); }
      .deals-grid { grid-template-columns: 1fr; }
      .coupons-grid { grid-template-columns: 1fr; }
      .nav-tab { padding: 10px 14px; font-size: 13px; }
      .deal-card .price-row { flex-wrap: wrap; }
    }

    /* ─── Scrollbar ─── */
    ::-webkit-scrollbar { width: 6px; height: 6px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }
    ::-webkit-scrollbar-thumb:hover { background: var(--border-hover); }
  </style>
</head>
<body>
  <div class="app">
    <!-- Header -->
    <header class="header">
      <div class="logo">
        <div class="logo-icon">⚡</div>
        <div>
          <h1>PriceScrapper</h1>
          <div class="tagline">Autonomous deal & coupon finder — scanning <span id="retailer-count">0</span> retailers</div>
        </div>
      </div>
      <div class="search-wrap">
        <input type="text" id="search-input" placeholder="Search deals, products, stores..." onkeyup="handleSearch(event)">
      </div>
      <div class="header-actions">
        <button class="btn btn-primary" id="scan-btn" onclick="triggerScan()">⚡ Scan Now</button>
        <button class="btn btn-secondary" onclick="triggerFeedScan()">📡 Pull Feeds</button>
      </div>
    </header>

    <!-- Scan Progress -->
    <div class="scan-progress" id="scan-progress">
      <div class="spinner"></div>
      <span class="text" id="scan-text">Scanning retailers...</span>
    </div>

    <!-- Stats -->
    <div class="stats-grid" id="stats-grid">
      <div class="stat">
        <div class="icon">📦</div>
        <div class="value" id="stat-products">—</div>
        <div class="label">Products Tracked</div>
      </div>
      <div class="stat">
        <div class="icon">🔥</div>
        <div class="value" id="stat-deals">—</div>
        <div class="label">Active Deals</div>
      </div>
      <div class="stat glitch">
        <div class="icon">🚨</div>
        <div class="value" id="stat-glitches">—</div>
        <div class="label">Glitches (24h)</div>
      </div>
      <div class="stat purple">
        <div class="icon">🎟️</div>
        <div class="value" id="stat-coupons">—</div>
        <div class="label">Coupon Codes</div>
      </div>
      <div class="stat">
        <div class="icon">💰</div>
        <div class="value" id="stat-savings">—</div>
        <div class="label">Total Savings</div>
      </div>
      <div class="stat">
        <div class="icon">📡</div>
        <div class="value" id="stat-feeds">—</div>
        <div class="label">Feed Deals</div>
      </div>
    </div>

    <!-- Retailers Bar -->
    <div class="retailers-bar">
      <div class="label">🏪 Scanning These Retailers</div>
      <div id="retailer-chips"></div>
    </div>

    <!-- Navigation -->
    <nav class="nav-tabs">
      <button class="nav-tab active" data-tab="deals" onclick="showTab('deals')">🔥 Best Deals</button>
      <button class="nav-tab" data-tab="coupons" onclick="showTab('coupons')">🎟️ Coupons</button>
      <button class="nav-tab" data-tab="alerts" onclick="showTab('alerts')">🚨 Alerts</button>
      <button class="nav-tab" data-tab="all" onclick="showTab('all')">📦 All Products</button>
      <button class="nav-tab" data-tab="manual" onclick="showTab('manual')">➕ Manual Track</button>
      <button class="nav-tab" data-tab="settings" onclick="showTab('settings')">⚙️ Settings</button>
    </nav>

    <!-- Tab: Deals -->
    <div class="tab-panel active" id="tab-deals">
      <div class="action-bar">
        <div class="filter-pills" id="category-filters"></div>
      </div>
      <div id="deals-content">
        <div class="empty-state"><div class="icon">🔍</div><h3>Loading deals...</h3></div>
      </div>
    </div>

    <!-- Tab: Coupons -->
    <div class="tab-panel" id="tab-coupons">
      <div class="action-bar">
        <button class="btn btn-secondary btn-sm" onclick="triggerCouponScan()">🔄 Refresh Coupons</button>
        <div class="spacer"></div>
        <div class="filter-pills" id="coupon-store-filters"></div>
      </div>
      <div id="coupons-content">
        <div class="empty-state"><div class="icon">🎟️</div><h3>Loading coupons...</h3></div>
      </div>
    </div>

    <!-- Tab: Alerts -->
    <div class="tab-panel" id="tab-alerts">
      <div id="alerts-content">
        <div class="empty-state"><div class="icon">🚨</div><h3>Loading alerts...</h3></div>
      </div>
    </div>

    <!-- Tab: All Products -->
    <div class="tab-panel" id="tab-all">
      <div class="action-bar">
        <div class="filter-pills" id="store-filters"></div>
      </div>
      <div id="products-content">
        <div class="empty-state"><div class="icon">📦</div><h3>Loading products...</h3></div>
      </div>
    </div>

    <!-- Tab: Manual Track -->
    <div class="tab-panel" id="tab-manual">
      <div class="add-form">
        <h3>➕ Track a Product</h3>
        <div class="subtitle">Paste any product URL from a supported retailer to track its price</div>
        <div class="form-row">
          <input type="text" id="add-url" placeholder="https://www.amazon.com/dp/...">
          <input type="text" id="add-name" placeholder="Product name (optional)">
          <button class="btn btn-primary" onclick="addProduct()">Track Price</button>
        </div>
      </div>
    </div>

    <!-- Tab: Settings -->
    <div class="tab-panel" id="tab-settings">
      <div class="settings-panel">
        <div class="settings-group">
          <h3>🏪 Retailers</h3>
          <div class="desc">All enabled retailers are scanned every 2 hours on the cron schedule. Manual scans check all.</div>
          <div class="settings-grid" id="retailer-toggles"></div>
        </div>
        <div class="settings-group">
          <h3>📡 Data Sources</h3>
          <div class="desc">Deal aggregator feeds are checked alongside retailer scans for autonomous discovery.</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <div class="retailer-toggle enabled">Slickdeals Frontpage</div>
            <div class="retailer-toggle enabled">Slickdeals Popular</div>
            <div class="retailer-toggle enabled">DealNews Recent</div>
            <div class="retailer-toggle enabled">DealNews Editors' Choice</div>
            <div class="retailer-toggle enabled">DealNews Popular</div>
          </div>
        </div>
        <div class="settings-group">
          <h3>🎟️ Coupon Sources</h3>
          <div class="desc">Coupon codes are scraped from these sites for all tracked stores.</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <div class="retailer-toggle enabled">RetailMeNot</div>
            <div class="retailer-toggle enabled">Coupons.com</div>
            <div class="retailer-toggle enabled">Dealspotr</div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Toast -->
  <div class="toast" id="toast"></div>

  <script>
    let currentCategory = '';
    let currentStore = '';
    let currentCouponStore = '';
    let searchTimeout = null;

    // ─── API Helper ───
    async function api(path, opts = {}) {
      const res = await fetch(path, opts);
      return res.json();
    }

    // ─── Toast ───
    function toast(msg, type = 'success') {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.className = 'toast show ' + type;
      if (type !== 'loading') {
        setTimeout(() => el.classList.remove('show'), 4000);
      }
    }

    // ─── Tabs ───
    function showTab(name) {
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
      document.getElementById('tab-' + name).classList.add('active');
      document.querySelector('.nav-tab[data-tab="' + name + '"]')?.classList.add('active');
      if (name === 'deals') loadDeals();
      if (name === 'coupons') loadCoupons();
      if (name === 'alerts') loadAlerts();
      if (name === 'all') loadProducts();
    }

    // ─── Stats ───
    async function loadStats() {
      const data = await api('/api/stats');
      document.getElementById('stat-products').textContent = data.totalProducts || 0;
      document.getElementById('stat-deals').textContent = data.totalAlerts || 0;
      document.getElementById('stat-glitches').textContent = data.glitchesLast24h || 0;
      document.getElementById('stat-coupons').textContent = data.totalCoupons || 0;
      document.getElementById('stat-savings').textContent = '$' + Math.round(data.totalSavings || 0).toLocaleString();
      document.getElementById('stat-feeds').textContent = data.feedDeals || 0;
      document.getElementById('retailer-count').textContent = data.retailers?.length || 0;

      // Retailer chips
      const chips = document.getElementById('retailer-chips');
      chips.innerHTML = (data.retailers || []).map(r => '<span class="chip">' + r + '</span>').join('');

      // Retailer toggles in settings
      const toggles = document.getElementById('retailer-toggles');
      toggles.innerHTML = (data.retailers || []).map(r => '<div class="retailer-toggle enabled">' + r + '</div>').join('');

      // Category filters
      const catFilters = document.getElementById('category-filters');
      let catHtml = '<button class="pill active" onclick="filterCategory(this, \\'\\')">All</button>';
      (data.categories || []).forEach(c => {
        catHtml += '<button class="pill" onclick="filterCategory(this, \\'' + c.category + '\\')">' + capitalize(c.category) + ' (' + c.count + ')</button>';
      });
      catFilters.innerHTML = catHtml;

      // Store filters
      const storeFilters = document.getElementById('store-filters');
      let storeHtml = '<button class="pill active" onclick="filterStore(this, \\'\\')">All</button>';
      (data.stores || []).forEach(s => {
        storeHtml += '<button class="pill" onclick="filterStore(this, \\'' + s.store + '\\')">' + capitalize(s.store) + ' (' + s.count + ')</button>';
      });
      storeFilters.innerHTML = storeHtml;

      // Coupon store filters
      loadCouponStoreFilters();
    }

    async function loadCouponStoreFilters() {
      const data = await api('/api/coupons');
      const stores = [...new Set((data.coupons || []).map(c => c.store))];
      const el = document.getElementById('coupon-store-filters');
      let html = '<button class="pill active" onclick="filterCouponStore(this, \\'\\')">All</button>';
      stores.forEach(s => {
        html += '<button class="pill" onclick="filterCouponStore(this, \\'' + s + '\\')">' + capitalize(s) + '</button>';
      });
      el.innerHTML = html;
    }

    // ─── Filters ───
    function filterCategory(btn, cat) {
      currentCategory = cat;
      document.querySelectorAll('#category-filters .pill').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      loadDeals();
    }

    function filterStore(btn, store) {
      currentStore = store;
      document.querySelectorAll('#store-filters .pill').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      loadProducts();
    }

    function filterCouponStore(btn, store) {
      currentCouponStore = store;
      document.querySelectorAll('#coupon-store-filters .pill').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      loadCoupons();
    }

    // ─── Search ───
    function handleSearch(e) {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        const q = e.target.value.trim();
        if (q.length >= 2) searchProducts(q);
        else loadDeals();
      }, 400);
    }

    async function searchProducts(q) {
      showTab('deals');
      const data = await api('/api/search?q=' + encodeURIComponent(q));
      renderDealCards(data.products || [], document.getElementById('deals-content'), 'No results for "' + q + '"');
    }

    // ─── Deals ───
    async function loadDeals() {
      const params = currentCategory ? '?category=' + currentCategory : '';
      const data = currentCategory 
        ? await api('/api/search?category=' + currentCategory)
        : await api('/api/deals');
      const items = currentCategory ? (data.products || []) : (data.deals || []);
      renderDealCards(items, document.getElementById('deals-content'), 'No deals yet — hit ⚡ Scan Now to start discovering!');
    }

    function renderDealCards(items, container, emptyMsg) {
      if (!items.length) {
        container.innerHTML = '<div class="empty-state"><div class="icon">🔍</div><h3>' + emptyMsg + '</h3><p>Deals will appear here after scanning retailers and aggregator feeds.</p></div>';
        return;
      }
      container.innerHTML = '<div class="deals-grid">' + items.map(d => {
        const pct = d.discount_pct || (d.original_price && d.current_price ? ((d.original_price - d.current_price) / d.original_price * 100).toFixed(1) : 0);
        const isGlitch = pct >= 90;
        const isHot = pct >= 60;
        const cardClass = isGlitch ? 'deal-card glitch' : isHot ? 'deal-card hot' : 'deal-card';
        const discountClass = isGlitch ? 'discount-glitch' : isHot ? 'discount-hot' : 'discount-green';
        const badgeLabel = isGlitch ? '🚨 GLITCH' : pct >= 70 ? '🔥 HOT' : pct > 0 ? pct + '% OFF' : '';
        const savings = d.original_price && d.current_price ? (d.original_price - d.current_price) : 0;
        const source = d.source === 'feed' ? 'Feed' : d.source === 'manual' ? 'Manual' : '';

        return '<div class="' + cardClass + '">' +
          (source ? '<span class="source-tag">' + source + '</span>' : '') +
          '<div class="card-header">' +
            '<span class="store-badge">' + (d.store || 'unknown') + '</span>' +
            (badgeLabel ? '<span class="discount-badge ' + discountClass + '">' + badgeLabel + '</span>' : '') +
          '</div>' +
          '<div class="product-name">' + escHtml(d.name || 'Unknown Product') + '</div>' +
          '<div class="price-row">' +
            '<span class="current-price">' + (d.current_price != null ? '$' + Number(d.current_price).toFixed(2) : '—') + '</span>' +
            (d.original_price && d.original_price !== d.current_price ? '<span class="original-price">$' + Number(d.original_price).toFixed(2) + '</span>' : '') +
            (savings > 0 ? '<span class="savings">Save $' + savings.toFixed(2) + '</span>' : '') +
          '</div>' +
          '<div class="card-footer">' +
            '<div class="meta">' +
              (d.category && d.category !== 'other' ? '<span class="category-tag">' + d.category + '</span>' : '') +
              (d.last_checked ? '<span>Checked ' + timeAgo(d.last_checked) + '</span>' : '') +
            '</div>' +
            '<a href="' + escAttr(d.url) + '" target="_blank" rel="noopener" class="buy-link">View Deal →</a>' +
          '</div>' +
        '</div>';
      }).join('') + '</div>';
    }

    // ─── Coupons ───
    async function loadCoupons() {
      const params = currentCouponStore ? '?store=' + currentCouponStore : '';
      const data = await api('/api/coupons' + params);
      const coupons = data.coupons || [];
      const el = document.getElementById('coupons-content');
      if (!coupons.length) {
        el.innerHTML = '<div class="empty-state"><div class="icon">🎟️</div><h3>No coupons found yet</h3><p>Coupons are scraped from RetailMeNot, Coupons.com, and Dealspotr.</p></div>';
        return;
      }
      el.innerHTML = '<div class="coupons-grid">' + coupons.map(c => {
        return '<div class="coupon-card">' +
          '<div class="coupon-code" onclick="copyCoupon(this, \\'' + escAttr(c.code) + '\\')" title="Click to copy">' + escHtml(c.code) + '</div>' +
          '<div class="coupon-info">' +
            '<div class="coupon-desc">' + escHtml(c.description || c.discount_text || 'Discount code') + '</div>' +
            '<div class="coupon-meta">' +
              '<span class="coupon-store">' + c.store + '</span>' +
              '<span>via ' + c.source + '</span>' +
              (c.expires_at ? '<span>Exp: ' + c.expires_at + '</span>' : '') +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('') + '</div>';
    }

    function copyCoupon(el, code) {
      navigator.clipboard.writeText(code);
      el.classList.add('copied');
      el.textContent = '✓ Copied!';
      toast('Coupon code "' + code + '" copied!');
      setTimeout(() => { el.classList.remove('copied'); el.textContent = code; }, 2000);
    }

    // ─── Alerts ───
    async function loadAlerts() {
      const data = await api('/api/alerts');
      const alerts = data.alerts || [];
      const el = document.getElementById('alerts-content');
      if (!alerts.length) {
        el.innerHTML = '<div class="empty-state"><div class="icon">🚨</div><h3>No alerts yet</h3><p>Price drop alerts will appear when scans detect significant drops.</p></div>';
        return;
      }
      el.innerHTML = '<table class="data-table"><thead><tr><th>Product</th><th>Store</th><th>Was</th><th>Now</th><th>Drop</th><th>When</th></tr></thead><tbody>' +
        alerts.map(a => {
          const cls = a.drop_percentage >= 90 ? 'price-glitch' : 'price-drop';
          return '<tr>' +
            '<td><a href="' + escAttr(a.product_url) + '" target="_blank" class="truncate">' + escHtml(a.product_name) + '</a></td>' +
            '<td><span class="store-badge" style="font-size:10px">' + a.store + '</span></td>' +
            '<td>$' + Number(a.old_price).toFixed(2) + '</td>' +
            '<td class="' + cls + '">$' + Number(a.new_price).toFixed(2) + '</td>' +
            '<td class="' + cls + '">' + Number(a.drop_percentage).toFixed(1) + '%</td>' +
            '<td style="color:var(--text-muted);font-size:11px">' + timeAgo(a.created_at) + '</td></tr>';
        }).join('') + '</tbody></table>';
    }

    // ─── Products ───
    async function loadProducts() {
      const params = currentStore ? '?store=' + currentStore : '';
      const data = await api('/api/products' + params);
      const products = data.products || [];
      const el = document.getElementById('products-content');
      if (!products.length) {
        el.innerHTML = '<div class="empty-state"><div class="icon">📦</div><h3>No products tracked' + (currentStore ? ' for ' + currentStore : '') + '</h3></div>';
        return;
      }
      el.innerHTML = '<table class="data-table"><thead><tr><th>Product</th><th>Store</th><th>Price</th><th>Original</th><th>Lowest</th><th>Source</th><th>Checked</th><th></th></tr></thead><tbody>' +
        products.map(p => {
          const drop = p.original_price && p.current_price ? ((p.original_price - p.current_price) / p.original_price * 100) : 0;
          const cls = drop >= 90 ? 'price-glitch' : drop >= 30 ? 'price-drop' : '';
          return '<tr>' +
            '<td><a href="' + escAttr(p.url) + '" target="_blank" class="truncate">' + escHtml(p.name || 'Unknown') + '</a></td>' +
            '<td><span class="store-badge" style="font-size:10px">' + p.store + '</span></td>' +
            '<td class="' + cls + '">' + (p.current_price != null ? '$' + Number(p.current_price).toFixed(2) : '—') + '</td>' +
            '<td>' + (p.original_price != null ? '$' + Number(p.original_price).toFixed(2) : '—') + '</td>' +
            '<td>' + (p.lowest_price != null ? '$' + Number(p.lowest_price).toFixed(2) : '—') + '</td>' +
            '<td style="font-size:11px;color:var(--text-muted)">' + (p.source || 'scrape') + '</td>' +
            '<td style="font-size:11px;color:var(--text-muted)">' + (p.last_checked ? timeAgo(p.last_checked) : 'Never') + '</td>' +
            '<td><button class="btn btn-danger btn-sm" onclick="deleteProduct(' + p.id + ')">✕</button></td></tr>';
        }).join('') + '</tbody></table>';
    }

    // ─── Actions ───
    async function triggerScan() {
      const btn = document.getElementById('scan-btn');
      btn.disabled = true;
      btn.textContent = '⏳ Scanning...';
      showProgress('Scanning all retailers, feeds, and coupon sources...');
      try {
        const data = await api('/api/check', { method: 'POST' });
        hideProgress();
        toast(data.message || 'Scan complete!');
        loadStats();
        loadDeals();
      } catch(e) {
        hideProgress();
        toast('Scan failed: ' + e.message, 'error');
      }
      btn.disabled = false;
      btn.textContent = '⚡ Scan Now';
    }

    async function triggerFeedScan() {
      toast('Pulling deal feeds...', 'loading');
      try {
        const data = await api('/api/feeds', { method: 'POST' });
        toast(data.message || 'Feeds updated!');
        loadStats();
        loadDeals();
      } catch(e) {
        toast('Feed pull failed: ' + e.message, 'error');
      }
    }

    async function triggerCouponScan() {
      toast('Scraping coupon codes...', 'loading');
      try {
        const data = await api('/api/coupons/scan', { method: 'POST' });
        toast(data.message || 'Coupons updated!');
        loadStats();
        loadCoupons();
      } catch(e) {
        toast('Coupon scan failed: ' + e.message, 'error');
      }
    }

    async function addProduct() {
      const url = document.getElementById('add-url').value.trim();
      const name = document.getElementById('add-name').value.trim();
      if (!url) return toast('Enter a product URL', 'error');
      try {
        const data = await api('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url, name: name || undefined })
        });
        if (data.error) return toast(data.error, 'error');
        toast('Product added for tracking!');
        document.getElementById('add-url').value = '';
        document.getElementById('add-name').value = '';
        loadStats();
      } catch(e) {
        toast('Failed to add product', 'error');
      }
    }

    async function deleteProduct(id) {
      if (!confirm('Remove this product from tracking?')) return;
      await api('/api/products/' + id, { method: 'DELETE' });
      toast('Product removed');
      loadProducts();
      loadStats();
    }

    // ─── Progress ───
    function showProgress(text) {
      const el = document.getElementById('scan-progress');
      document.getElementById('scan-text').textContent = text;
      el.classList.add('active');
    }
    function hideProgress() {
      document.getElementById('scan-progress').classList.remove('active');
    }

    // ─── Helpers ───
    function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }

    function escHtml(s) {
      const d = document.createElement('div');
      d.textContent = s || '';
      return d.innerHTML;
    }

    function escAttr(s) {
      return (s || '').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/'/g,'&#39;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    }

    function timeAgo(dateStr) {
      if (!dateStr) return '';
      const now = Date.now();
      const then = new Date(dateStr + (dateStr.includes('Z') ? '' : 'Z')).getTime();
      const diff = Math.max(0, now - then);
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return 'just now';
      if (mins < 60) return mins + 'm ago';
      const hrs = Math.floor(mins / 60);
      if (hrs < 24) return hrs + 'h ago';
      const days = Math.floor(hrs / 24);
      return days + 'd ago';
    }

    // ─── Init ───
    loadStats();
    loadDeals();
  </script>
</body>
</html>`;

  return new Response(html, {
    headers: { "Content-Type": "text/html;charset=utf-8" },
  });
}
