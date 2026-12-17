# Callisto - Portfolio Tracker

<table>
  <tr>
    <td width="35%" valign="top" rowspan="2">
      <p>A minimalistic, local-first desktop portfolio tracker built with Tauri, React, and Rust. Track multi-currency stocks and ETFs, allocation, open P/L, dividends, and watchlists using live Yahoo Finance data, with all transactions stored locally in SQLite database.</p>
    </td>
    <td width="65%" colspan="2">
      <img src="docs/screenshots/screen1_dash.png" alt="Main Dashboard" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="32.5%">
      <img src="docs/screenshots/screen2_alloc.png" alt="Allocation Tab" width="100%" />
    </td>
    <td width="32.5%">
      <img src="docs/screenshots/screen3_div.png" alt="Dividends Tab" width="100%" />
    </td>
  </tr>
</table>

## Features

- **Dashboard** — Total portfolio value, daily & unrealized P/L cards, interactive historical value chart (`3M`, `6M`, `YTD`, `1Y`, `5Y`), and recent transactions feed.
- **Allocation & Open Positions P/L** — Holdings donut chart, full asset breakdown, scrollable Open Positions P/L table (average purchase price, total cost, market value, profit/loss in value & `%`, and totals), and a Currency Exposure chart.
- **Dividends** — Monthly income bar chart, annual/monthly/daily income estimates, portfolio yield & yield on cost, top payers, upcoming projections, and received dividend history.
- **Watchlist** — Live ticker search with exchange flags, current price, daily change, P/E, dividend yield, 7-day trend sparklines, drag-and-drop / chevron reordering, and one-click transaction entry.
- **Transactions & Local Storage** — Add, edit, and delete `BUY`/`SELL` transactions stored locally in SQLite, with chronological moving-average cost basis calculation.
- **Multi-Currency Support** — Switch base currency (`PLN`, `USD`, `EUR`, `GBP`) with live FX rates, automatic sub-unit normalization (e.g. `GBp` → `GBP`), and dynamic FX fetching for additional market currencies.
- **Privacy, Themes & Backups** — One-click Privacy Mode to mask balances, Dark & Light themes, JSON portfolio export/import, and Yahoo Finance API status diagnostics.

## Tech Stack

- **Desktop & Backend:** Tauri 2, Rust, SQLite (`tauri-plugin-sql`), Yahoo Finance API
- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Recharts, Zustand, Lucide Icons

## Getting Started

**Prerequisites:** [Node.js](https://nodejs.org/) and [Rust](https://www.rust-lang.org/tools/install) (Tauri 2 prerequisites).

```bash
# Install dependencies
npm install

# Run in development mode
npm run tauri dev

# Build production installer
npm run tauri build
```

---

Author: [Jakub Nowakowski](https://jakubnowakowski.com) · Market data via Yahoo Finance
