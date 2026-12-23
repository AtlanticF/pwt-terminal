---
name: pwt-api
description: "Interact with the PWT (Private Wealth Terminal) local JSON API. Use when adding or querying assets, liabilities, cash flows, monthly closings, reconciliation, receivables, family payments, or running monthly cash-flow analysis via the /api endpoints."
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
├── operations/  # 42 operation detail files
└── schemas/     # 30 schema files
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

- No authentication: local/trusted network only; never expose publicly.
- All writes take a client-generated `id`; the server never auto-increments.
- `GET /api/state` returns the entire database in one call.
- Analysis progress streams over SSE at `GET /api/analysis/{month}/stream`.

## Resources

- **System** → [references/resources/system.md](references/resources/system.md) (2 ops)
- **LedgerSettings** → [references/resources/ledgersettings.md](references/resources/ledgersettings.md) (2 ops)
- **Categories** → [references/resources/categories.md](references/resources/categories.md) (3 ops)
- **Accounts** → [references/resources/accounts.md](references/resources/accounts.md) (3 ops)
- **Liabilities** → [references/resources/liabilities.md](references/resources/liabilities.md) (3 ops)
- **MonthlyClose** → [references/resources/monthlyclose.md](references/resources/monthlyclose.md) (2 ops)
- **CashFlows** → [references/resources/cashflows.md](references/resources/cashflows.md) (5 ops)
- **AccountTxns** → [references/resources/accounttxns.md](references/resources/accounttxns.md) (3 ops)
- **Reconcile** → [references/resources/reconcile.md](references/resources/reconcile.md) (2 ops)
- **Family** → [references/resources/family.md](references/resources/family.md) (5 ops)
- **Receivables** → [references/resources/receivables.md](references/resources/receivables.md) (3 ops)
- **Import** → [references/resources/import.md](references/resources/import.md) (1 ops)
- **Analysis** → [references/resources/analysis.md](references/resources/analysis.md) (8 ops)
