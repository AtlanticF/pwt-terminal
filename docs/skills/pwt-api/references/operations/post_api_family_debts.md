# POST /api/family-debts

**Resource:** [Family](../resources/family.md)

新增家庭债务档案

**Operation ID:** `post_api_family_debts`

## Request Body

- Required: Yes
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes |  |
| `sourcePerson` | string | Yes | 债务来源人（这笔债务原本属于谁） |
| `relationship` | string | Yes | 债务来源人与本人的亲属关系 |
| `creditor` | string | Yes |  |
| `category` | string | No |  |
| `principal` | number | Yes |  |
| `paid` | number | No |  |
| `monthlyPayment` | number | No |  |
| `startDate` | string | No | YYYY-MM-DD |
| `note` | string | No |  |

## Responses

| Status | Description |
|--------|-------------|
| 201 | 新增成功 |
| 400 | 请求字段缺失或非法 |

**201 Response Schema:** [FamilyDebt](../schemas/FamilyDebt.md)

**400 Response Schema:** [Error](../schemas/Error.md)
