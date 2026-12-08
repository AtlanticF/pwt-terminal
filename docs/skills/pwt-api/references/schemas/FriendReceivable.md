# FriendReceivable

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes |  |
| `name` | string | Yes |  |
| `date` | string | No |  |
| `originalAmount` | number | Yes | 账面原值 |
| `recoverableEstimate` | number | No | 保守可回收评估 |
| `note` | string | No |  |
| `repayments` | Repayment[] | No |  |
