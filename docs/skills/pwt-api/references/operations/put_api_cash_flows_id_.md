# PUT /api/cash-flows/{id}

**Resource:** [CashFlows](../resources/cashflows.md)

更新一笔现金流

**Operation ID:** `put_api_cash_flows_id_`

编辑不改变记录时间：优先用请求带回的 `recordedAt`，其次沿用库中原值。请求省略 `accountId` 时沿用原值。

## Parameters

| Name | In | Type | Required | Description |
|------|-----|------|----------|-------------|
| `id` | path | string | Yes | 记录 ID（客户端生成） |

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
| 200 | 更新成功 |
| 400 | 请求字段缺失或非法 |
| 404 | 记录不存在 |

**200 Response Schema:** [CashFlowRecord](../schemas/CashFlowRecord.md)

**400 Response Schema:** [Error](../schemas/Error.md)

**404 Response Schema:** [Error](../schemas/Error.md)
