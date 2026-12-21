# POST /api/cash-flows/{id}/split

**Resource:** [CashFlows](../resources/cashflows.md)

拆分一笔现金流为多笔（原子替换）

**Operation ID:** `post_api_cash_flows_id_split`

把原流水替换成一组新流水，合计金额必须等于原金额（按「分」比较，允许浮点误差）。
新记录沿用原记录的日期、月份、类型、`recordedAt` 与可空的 `accountId`；备注为空时自动填「原备注（拆分 i/n）」。
至少 2 笔、每笔金额 > 0、每笔必须有分类；任一条不满足即返回 400 且不修改任何数据。

## Parameters

| Name | In | Type | Required | Description |
|------|-----|------|----------|-------------|
| `id` | path | string | Yes | 记录 ID（客户端生成） |

## Request Body

- Required: Yes
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `parts` | object[] | Yes | 拆分后的明细；金额合计必须等于原流水金额 |

## Responses

| Status | Description |
|--------|-------------|
| 201 | 拆分完成 |
| 400 | 请求字段缺失或非法 |
| 404 | 记录不存在 |

**201 Response Schema:** [SplitResult](../schemas/SplitResult.md)

**400 Response Schema:** [Error](../schemas/Error.md)

**404 Response Schema:** [Error](../schemas/Error.md)
