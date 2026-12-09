# PUT /api/family-debts/{id}

**Resource:** [Family](../resources/family.md)

更新家庭债务档案

**Operation ID:** `put_api_family_debts_id_`

## Parameters

| Name | In | Type | Required | Description |
|------|-----|------|----------|-------------|
| `id` | path | string | Yes | 记录 ID（客户端生成） |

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
| 200 | 更新成功 |
| 400 | 请求字段缺失或非法 |
| 404 | 记录不存在 |

**200 Response Schema:** [FamilyDebt](../schemas/FamilyDebt.md)

**400 Response Schema:** [Error](../schemas/Error.md)

**404 Response Schema:** [Error](../schemas/Error.md)
