# PUT /api/friend-receivables/{id}

**Resource:** [Receivables](../resources/receivables.md)

更新朋友应收债权

**Operation ID:** `put_api_friend_receivables_id_`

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
| `date` | string | No |  |
| `originalAmount` | number | Yes | 账面原值 |
| `recoverableEstimate` | number | No | 保守可回收评估 |
| `note` | string | No |  |
| `repayments` | Repayment[] | No |  |

## Responses

| Status | Description |
|--------|-------------|
| 200 | 更新成功 |
| 400 | 请求字段缺失或非法 |
| 404 | 记录不存在 |

**200 Response Schema:** [FriendReceivable](../schemas/FriendReceivable.md)

**400 Response Schema:** [Error](../schemas/Error.md)

**404 Response Schema:** [Error](../schemas/Error.md)
