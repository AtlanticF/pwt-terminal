# POST /api/reconcile

**Resource:** [Reconcile](../resources/reconcile.md)

保存某月对账标记（按 month upsert）

**Operation ID:** `post_api_reconcile`

## Request Body

- Required: Yes
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | No |  |
| `month` | string | Yes |  |
| `status` | string | Yes |  |
| `adjustment` | number | Yes | 对账调整（元），正数为「多了」 |
| `reason` | string | Yes |  |
| `note` | string | No |  |

## Responses

| Status | Description |
|--------|-------------|
| 200 | 保存成功 |
| 400 | 请求字段缺失或非法 |

**200 Response Schema:** [ReconcileRecord](../schemas/ReconcileRecord.md)

**400 Response Schema:** [Error](../schemas/Error.md)
