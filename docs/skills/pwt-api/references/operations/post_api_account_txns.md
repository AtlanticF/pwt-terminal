# POST /api/account-txns

**Resource:** [AccountTxns](../resources/accounttxns.md)

新增账户收支

**Operation ID:** `post_api_account_txns`

转账必须提供与 `accountId` 不同的 `counterAccountId`；金额必须为正数。

## Request Body

- Required: Yes
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes |  |
| `date` | string | Yes | YYYY-MM-DD |
| `month` | string | Yes | YYYY-MM |
| `kind` | string | Yes |  |
| `accountId` | string | Yes | 收入入账账户 / 支出出账账户 / 转账转出账户 |
| `counterAccountId` | string | No | 转账的转入账户；非转账为空串 |
| `amount` | number | Yes |  |
| `note` | string | No |  |

## Responses

| Status | Description |
|--------|-------------|
| 201 | 新增成功 |
| 400 | 请求字段缺失或非法 |

**201 Response Schema:** [AccountTxn](../schemas/AccountTxn.md)

**400 Response Schema:** [Error](../schemas/Error.md)
