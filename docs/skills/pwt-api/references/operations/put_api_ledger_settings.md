# PUT /api/ledger-settings

**Resource:** [LedgerSettings](../resources/ledgersettings.md)

保存默认资金账户

**Operation ID:** `put_api_ledger_settings`

空字符串表示取消默认。不会改写已有现金流。

## Request Body

- Required: Yes
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `defaultPayAccountId` | string | Yes | 日常付款默认账户，空字符串表示未设置 |
| `defaultReceiveAccountId` | string | Yes | 日常收款默认账户，空字符串表示未设置 |

## Responses

| Status | Description |
|--------|-------------|
| 200 | 保存后的设置 |

**200 Response Schema:** [LedgerSettings](../schemas/LedgerSettings.md)
