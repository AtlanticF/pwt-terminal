# POST /api/monthly-close

**Resource:** [MonthlyClose](../resources/monthlyclose.md)

保存某月扎账（按 month upsert）

**Operation ID:** `post_api_monthly_close`

同月份重复提交会覆盖旧记录；记录按月份倒序存放。

## Request Body

- Required: Yes
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes |  |
| `month` | string | Yes |  |
| `entries` | MonthlyCloseEntry[] | Yes |  |
| `assets` | number | No | 当月总资产 = entries 合计 |
| `liabilities` | number | No |  |
| `netAssets` | number | No |  |
| `date` | string | No |  |
| `note` | string | No |  |

## Responses

| Status | Description |
|--------|-------------|
| 201 | 保存成功 |
| 400 | 请求字段缺失或非法 |

**201 Response Schema:** [MonthlyCloseRecord](../schemas/MonthlyCloseRecord.md)

**400 Response Schema:** [Error](../schemas/Error.md)
