# POST /api/import

**Resource:** [Import](../resources/import.md)

批量导入（CSV 解析后的记录）

**Operation ID:** `post_api_import`

逐条校验必要字段，无效行跳过；现金流会自动补 recordedAt。

## Request Body

- Required: Yes
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `accounts` | object[] | No |  |
| `liabilities` | object[] | No |  |
| `cashFlows` | object[] | No |  |

## Responses

| Status | Description |
|--------|-------------|
| 201 | 导入结果统计 |
| 400 | 请求字段缺失或非法 |

**201 Response Schema:** [ImportResult](../schemas/ImportResult.md)

**400 Response Schema:** [Error](../schemas/Error.md)
