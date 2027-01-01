# POST /api/import

**Resource:** [Import](../resources/import.md)

批量导入（CSV 解析后的记录）

**Operation ID:** `post_api_import`

逐条校验必要字段，无效行跳过；现金流会自动补 recordedAt。任一有效记录的 `id` 已存在或在本次导入中重复时，整批返回 409，账本不改。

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
| 409 | 记录 id 已存在 |

**201 Response Schema:** [ImportResult](../schemas/ImportResult.md)

**400 Response Schema:** [Error](../schemas/Error.md)

**409 Response Schema:** [Error](../schemas/Error.md)
