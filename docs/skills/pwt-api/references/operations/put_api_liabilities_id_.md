# PUT /api/liabilities/{id}

**Resource:** [Liabilities](../resources/liabilities.md)

更新负债（整条替换）

**Operation ID:** `put_api_liabilities_id_`

## Parameters

| Name | In | Type | Required | Description |
|------|-----|------|----------|-------------|
| `id` | path | string | Yes | 记录 ID（客户端生成） |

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
| 200 | 更新成功 |
| 400 | 请求字段缺失或非法 |
| 404 | 记录不存在 |

**200 Response Schema:** [LiabilityRecord](../schemas/LiabilityRecord.md)

**400 Response Schema:** [Error](../schemas/Error.md)

**404 Response Schema:** [Error](../schemas/Error.md)
