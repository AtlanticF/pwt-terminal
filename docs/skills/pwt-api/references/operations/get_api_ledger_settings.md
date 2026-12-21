# GET /api/ledger-settings

**Resource:** [LedgerSettings](../resources/ledgersettings.md)

读取默认资金账户

**Operation ID:** `get_api_ledger_settings`

未设置时两个字段都是空字符串。不影响历史流水。

## Responses

| Status | Description |
|--------|-------------|
| 200 | 当前默认账户 |

**200 Response Schema:** [LedgerSettings](../schemas/LedgerSettings.md)
