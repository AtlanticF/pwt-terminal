# POST /api/friend-receivables

**Resource:** [Receivables](../resources/receivables.md)

新增朋友应收债权

**Operation ID:** `post_api_friend_receivables`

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
| 201 | 新增成功 |
| 400 | 请求字段缺失或非法 |

**201 Response Schema:** [FriendReceivable](../schemas/FriendReceivable.md)

**400 Response Schema:** [Error](../schemas/Error.md)
