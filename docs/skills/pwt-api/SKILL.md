---
name: pwt-api
description: "Interact with the PWT (Private Wealth Terminal) local JSON API. Use when adding or querying assets, liabilities, cash flows, monthly closings, reconciliation, receivables, family payments, or running monthly cash-flow analysis via the /api endpoints. When recording or tagging cash flows, infer the funding account from GET /api/cash-flows/account-inference."
license: "Apache-2.0"
metadata:
  api-version: "1.0.0"
  openapi-version: "3.1.0"
---

# PWT · Private Wealth Terminal API

本地优先的个人财务终端后端接口

## How to Use This Skill

This API documentation is split into multiple files for on-demand loading.

```
references/
├── resources/   # 13 resource index files
├── operations/  # 43 operation detail files
└── schemas/     # 31 schema files
```

**Navigation flow:**
1. Find the resource you need in the list below
2. Read `references/resources/<name>.md` to see available operations
3. Read `references/operations/<operationId>.md` for full details
4. If an operation references a schema, read `references/schemas/<Name>.md`

## Base URL

- `http://127.0.0.1:3001` — 本地后端（npm run dev 时由 concurrently 启动）
- `http://localhost:5174` — 前端开发服务器，/api 会被代理到 3001

## Conventions

- No authentication: the engine listens on `127.0.0.1` only; never expose it publicly.
- One engine per data directory. A second process exits instead of sharing the ledger.
- All writes take a client-generated `id`; the server never auto-increments.
- `POST /api/cash-flows` and `POST /api/import` return 409 with `code: "DUPLICATE_ID"` when an `id` already exists. Do not retry the same id as a new record.
- `GET /api/state` returns the entire database in one call.
- A 500 with `code: "LEDGER_UNREADABLE"` means `db.json` cannot be read. Stop retrying and show the user the `error` message; do not overwrite or restore the file yourself.
- Analysis progress streams over SSE at `GET /api/analysis/{month}/stream`.
- The engine never infers cash-flow `accountId` from notes. When you record or backfill cash flows, `GET /api/cash-flows/account-inference` first and follow the returned `prompt`. The prompt does not depend on cash-flow history: judge each row from that row's own fields and the current cash-account list. Confirm with the user before `POST /api/cash-flows/tag-accounts`.

## Cash flow account inference

Only a local agent infers funding accounts. The UI and engine do not.

1. `GET /api/cash-flows/account-inference` (optional `month=YYYY-MM`)
2. Follow `prompt`. Do not scan other cash flows to invent keyword rules.
3. New records: `POST /api/cash-flows` with the inferred `accountId`, or omit it when unsure and no default applies.
4. History: show the proposed tags, wait for confirmation, then `POST /api/cash-flows/tag-accounts`.

## Resources

- **System** → [references/resources/system.md](references/resources/system.md) (2 ops)
- **LedgerSettings** → [references/resources/ledgersettings.md](references/resources/ledgersettings.md) (2 ops)
- **Categories** → [references/resources/categories.md](references/resources/categories.md) (3 ops)
- **Accounts** → [references/resources/accounts.md](references/resources/accounts.md) (3 ops)
- **Liabilities** → [references/resources/liabilities.md](references/resources/liabilities.md) (3 ops)
- **MonthlyClose** → [references/resources/monthlyclose.md](references/resources/monthlyclose.md) (2 ops)
- **CashFlows** → [references/resources/cashflows.md](references/resources/cashflows.md) (6 ops)
- **AccountTxns** → [references/resources/accounttxns.md](references/resources/accounttxns.md) (3 ops)
- **Reconcile** → [references/resources/reconcile.md](references/resources/reconcile.md) (2 ops)
- **Family** → [references/resources/family.md](references/resources/family.md) (5 ops)
- **Receivables** → [references/resources/receivables.md](references/resources/receivables.md) (3 ops)
- **Import** → [references/resources/import.md](references/resources/import.md) (1 ops)
- **Analysis** → [references/resources/analysis.md](references/resources/analysis.md) (8 ops)
