# POST /api/mother-debts

**Resource:** [Family](../resources/family.md)

新增母亲债务档案

**Operation ID:** `post_api_mother_debts`

## Request Body

- Required: Yes
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes |  |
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

**201 Response Schema:** [MotherDebt](../schemas/MotherDebt.md)

**400 Response Schema:** [Error](../schemas/Error.md)
