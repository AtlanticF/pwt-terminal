# POST /api/family-payments

**Resource:** [Family](../resources/family.md)

新增家庭流出（代偿家庭债务 / 家庭日常支持）

**Operation ID:** `post_api_family_payments`

## Request Body

- Required: Yes
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes |  |
| `month` | string | Yes |  |
| `date` | string | Yes |  |
| `kind` | string | Yes |  |
| `amount` | number | Yes |  |
| `creditor` | string | No |  |
| `note` | string | No |  |

## Responses

| Status | Description |
|--------|-------------|
| 201 | 新增成功 |
| 400 | 请求字段缺失或非法 |

**201 Response Schema:** [FamilyPayment](../schemas/FamilyPayment.md)

**400 Response Schema:** [Error](../schemas/Error.md)
