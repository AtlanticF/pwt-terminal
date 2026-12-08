# POST /api/liabilities

**Resource:** [Liabilities](../resources/liabilities.md)

新增负债

**Operation ID:** `post_api_liabilities`

## Request Body

- Required: Yes
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes |  |
| `name` | string | Yes |  |
| `category` | string | No |  |
| `currency` | string | No |  |
| `amount` | number | No |  |
| `cnyValue` | number | No |  |
| `date` | string | No |  |
| `note` | string | No |  |

## Responses

| Status | Description |
|--------|-------------|
| 201 | 新增成功 |
| 400 | 请求字段缺失或非法 |

**201 Response Schema:** [LiabilityRecord](../schemas/LiabilityRecord.md)

**400 Response Schema:** [Error](../schemas/Error.md)
