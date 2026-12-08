# PUT /api/mother-debts/{id}

**Resource:** [Family](../resources/family.md)

更新母亲债务档案

**Operation ID:** `put_api_mother_debts_id_`

## Parameters

| Name | In | Type | Required | Description |
|------|-----|------|----------|-------------|
| `id` | path | string | Yes | 记录 ID（客户端生成） |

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
| 200 | 更新成功 |
| 400 | 请求字段缺失或非法 |
| 404 | 记录不存在 |

**200 Response Schema:** [MotherDebt](../schemas/MotherDebt.md)

**400 Response Schema:** [Error](../schemas/Error.md)

**404 Response Schema:** [Error](../schemas/Error.md)
