# AccountTxn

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
