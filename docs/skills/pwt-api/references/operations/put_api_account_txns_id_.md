# PUT /api/account-txns/{id}

**Resource:** [AccountTxns](../resources/accounttxns.md)

更新账户收支

**Operation ID:** `put_api_account_txns_id_`

## Parameters

| Name | In | Type | Required | Description |
|------|-----|------|----------|-------------|
| `id` | path | string | Yes | 记录 ID（客户端生成） |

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
| 200 | 更新成功 |
| 400 | 请求字段缺失或非法 |
| 404 | 记录不存在 |

**200 Response Schema:** [AccountTxn](../schemas/AccountTxn.md)

**400 Response Schema:** [Error](../schemas/Error.md)

**404 Response Schema:** [Error](../schemas/Error.md)
