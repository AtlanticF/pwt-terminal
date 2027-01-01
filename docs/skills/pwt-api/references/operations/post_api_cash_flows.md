# POST /api/cash-flows

**Resource:** [CashFlows](../resources/cashflows.md)

新增一笔现金流

**Operation ID:** `post_api_cash_flows`

必填 `id` / `month` / `type` / `amount`；`recordedAt` 缺失时服务端自动取当前时刻。`accountId` 可空，空值不落盘。
服务端不根据备注推断账户。本地 Agent 应先读 `GET /api/cash-flows/account-inference`，按 prompt 决定是否带上 `accountId`。
若 `id` 已存在，返回 409，不写入第二条。

## Request Body

- Required: Yes
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes |  |
| `date` | string | Yes | 业务发生日期 YYYY-MM-DD |
| `month` | string | Yes | 月份 YYYY-MM，由 date 派生 |
| `type` | string | Yes |  |
| `category` | string | Yes |  |
| `amount` | number | Yes | 金额（元） |
| `note` | string | No |  |
| `recordedAt` | string | No | 记录时间 YYYY-MM-DD HH:mm:ss（本地时区），与业务日期相区分 |
| `accountId` | string | No | 资金账户 id，可空。老数据没有该字段，表示未指定。只做标注，不改对账等式。 |

## Responses

| Status | Description |
|--------|-------------|
| 201 | 新增成功（返回补齐 recordedAt 后的记录） |
| 400 | 请求字段缺失或非法 |
| 409 | 记录 id 已存在 |

**201 Response Schema:** [CashFlowRecord](../schemas/CashFlowRecord.md)

**400 Response Schema:** [Error](../schemas/Error.md)

**409 Response Schema:** [Error](../schemas/Error.md)
