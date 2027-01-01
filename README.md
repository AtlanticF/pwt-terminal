<div align="center">

![PWT · Private Wealth Terminal](docs/assets/banner.svg)

# PWT · Private Wealth Terminal

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js ≥ 18](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](https://nodejs.org/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB.svg?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF.svg?logo=vite&logoColor=white)](https://vite.dev/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/AtlanticF/pwt-terminal/pulls)

**Local-first personal wealth terminal.** Assets, cash flow, monthly closing and reconciliation — all in one private ledger on your own machine.

[English](#features) · [中文](docs/README.zh-CN.md) · [OpenAPI](docs/openapi.yaml) · [Agent Skill](docs/skills/pwt-api/SKILL.md)

</div>

---

## Why PWT?

Most money apps want your data in their cloud. PWT flips that around: the UI is a **static bundle** you can host anywhere (Vercel, GitHub Pages, a CDN), while your ledger stays in a tiny **zero-dependency Node service on your own computer**. The browser talks directly to `127.0.0.1:3001`. No account, no upload, no network dependency for your books.

- **Private by design** — data lives in `~/.pwt-terminal/db.json`; API keys in `~/.pwt-terminal/ai-config.json`. The repository contains no real financial data.
- **Zero runtime dependencies** — the backend is a single Node file using only built-ins. `npm install -g pwt-terminal` ships `dist/` plus the server.
- **Cloud UI + local engine** — deploy the frontend once; every user connects to their own local engine. Works offline via the bundled single-package mode too.
- **Bilingual** — switch between 中文 and English from the top bar or sidebar; the choice persists in `localStorage`.
- **AI optional** — monthly cash-flow analysis uses an OpenAI-compatible model if configured, and falls back to a deterministic local rule engine otherwise.

## Features

| Module | What it does |
| --- | --- |
| **Overview** | Net worth pulse, asset allocation, liquidity / risk tiers, concentration alerts |
| **Cash Flow** | Daily ledger with custom categories, optional cash-account tags, split transactions, category breakdown donut, daily stats |
| **Asset Accounts** | Account registry; balances come from the last monthly closing snapshot |
| **Monthly Closing** | Record each account's period-end balance; auto-derive valuation changes |
| **Reconciliation** | Check whether MoM net worth = net cash flow + net account activity + valuation change + adjustments |
| **Receivables** | Friend loans with book value, recovery estimate and repayment history |
| **Family Risk** | Family outflows and debts you repay on another person's behalf, with payoff projection |
| **Monthly Analysis** | Necessary / moderate / unnecessary classification with savings rate and actionable findings |
| **Budget Console** | Drag-to-allocate budget categories with live projected month-end balance |
| **Backup & Import** | Automatic daily backups and one-click JSON backup; standard CSV templates with validation and preview |

## Architecture

```
┌────────────────────────────┐         ┌─────────────────────────────────┐
│  Static UI (Vite + React)  │  HTTP  │  Local engine (Node, no deps)   │
│  deploy to any CDN          │ ─────► │  127.0.0.1:3001                 │
│  i18n · dark theme · charts │  SSE   │  db.json · ai-config.json      │
└────────────────────────────┘ ◄───── └─────────────────────────────────┘
```

The frontend builds `http://127.0.0.1:3001` URLs at runtime via `buildApiUrl()`; there is no Vite `/api` proxy. When the engine is not running, the UI shows a connection guide and automatically enters the terminal once it responds. The backend can also serve `dist/` itself, so `npm run build && npm run serve` gives you a fully offline single-package app.

## Quick Start

```bash
# Development: backend :3001 + frontend :5174
npm install
npm run dev
# open http://127.0.0.1:5174

# Offline single package: frontend served by the local engine
npm run build && npm run serve
# open http://127.0.0.1:3001

# Install as a CLI and run the engine from anywhere
npm install -g pwt-terminal
pwt-terminal serve
```

### Deploy the UI to Vercel

The repository is connected to Vercel: every push to `main` creates a production deployment, other branches and PRs get preview deployments. Build settings live in `vercel.json` (Vite, `npm ci`, `npm run build`, output `dist/`).

The deployed UI is static and expects your own local engine at `http://127.0.0.1:3001`. Keep the engine running on the same computer as the browser:

```bash
pwt-terminal serve
# or: npm run build && npm run serve
```

If your engine listens on a different address, open the top-bar server status badge in the deployed UI and set the API base URL (stored in `localStorage` as `pwt_local_api_base`). The local engine echoes CORS origins and returns `Access-Control-Allow-Private-Network: true`, so a Vercel HTTPS page can talk to it. Chrome may show a one-time "allow local network access" permission prompt for loopback requests — accept it to connect.

Never put a real API key in Vercel environment variables: AI keys stay in `~/.pwt-terminal/ai-config.json` on the machine running the engine.

Custom data directory (priority: `--data-dir` > `PWT_DATA_DIR` > `~/.pwt-terminal/`):

```bash
pwt-terminal serve --data-dir /path/to/your/data
```

> [!IMPORTANT]
> The data directory is **outside the repository**. Legacy `server/data/` files are copied to `~/.pwt-terminal/` on first start (originals are kept). `ai-config.json` stores your API key in plain text locally — do not commit it.

### Automatic backups

Before the first write of each day, the engine copies the current ledger to `backups/db-YYYY-MM-DD.json` in the data directory and keeps the latest 30 copies. Writes replace `db.json` atomically. If `db.json` cannot be read, the engine refuses ledger requests and leaves the file untouched. The engine listens on `127.0.0.1` only, and one data directory accepts a single engine process. Creating a cash flow or importing records with an existing `id` returns 409.

To restore a backup, stop the engine, copy the chosen backup over `db.json`, and start the engine again.

## AI Analysis

Set the endpoint, model and key in **AI Settings** (or copy `server/.env.example` to `server/.env`). Any OpenAI-compatible API works — DeepSeek, Moonshot, Tongyi compatible mode, OpenAI.

The engine splits a month into batches (12 outflows by default, 3 concurrent workers, 120 s per-request timeout), asks the model for compact `id|level|reason` lines, and computes every number on the server. Failed batches fall back to local rules, so you never lose an entire analysis. Progress is streamed over `GET /api/analysis/{month}/stream` (SSE). Without a key, the local rule engine returns the same structure with template-based text.

## For Agents: OpenAPI + Skill

The full API is specified in [`docs/openapi.yaml`](docs/openapi.yaml) (OpenAPI 3.1). A ready-to-use Agent Skill generated from it lives in [`docs/skills/pwt-api/`](docs/skills/pwt-api/SKILL.md). Funding-account inference is agent-only: the skill tells the local agent to call `GET /api/cash-flows/account-inference` and follow the returned prompt. After changing a backend route, regenerate with:

```bash
node docs/generate-skill.mjs
```

## Documentation

- [中文文档](docs/README.zh-CN.md) — full feature walkthrough in Chinese
- [Design notes](DESIGN.md) — visual language and layout decisions
- [OpenAPI 3.1 spec](docs/openapi.yaml)
- [Agent Skill](docs/skills/pwt-api/SKILL.md)

## Tech Stack

React 19 · TypeScript 6 · Vite 8 · Tailwind CSS v4 · shadcn/ui (Radix) · recharts 3 · next-themes · sonner · zero-dependency Node backend

## Contributing

Issues and pull requests are welcome. Please keep the OpenAPI spec and the generated Skill in sync when you change an API route, and run `npm test && npm run build && npm run lint` before submitting.

## License

[MIT](LICENSE) © 2026 PWT contributors
