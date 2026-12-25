# POST /api/cash-flows/tag-accounts

**Resource:** [CashFlows](../resources/cashflows.md)

按确认清单给未指定流水补账户

**Operation ID:** `post_api_cash_flows_tag_accounts`

只给当前没有 `accountId` 的流水补账户。已标注、找不到记录、账户不存在的条目会计入 `skipped`，不会覆盖已有标注。
推断由本地 Agent 按 `GET /api/cash-flows/account-inference` 的 prompt 完成；本接口只写入用户确认过的清单。

## Request Body

- Required: Yes
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `items` | object[] | Yes |  |

## Responses

| Status | Description |
|--------|-------------|
| 200 | 写入完成 |
| 400 | 请求字段缺失或非法 |

**200 Response Schema:** [TagAccountsResult](../schemas/TagAccountsResult.md)

**400 Response Schema:** [Error](../schemas/Error.md)
