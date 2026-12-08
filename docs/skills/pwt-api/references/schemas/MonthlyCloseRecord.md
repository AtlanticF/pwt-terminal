# MonthlyCloseRecord

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes |  |
| `month` | string | Yes |  |
| `entries` | MonthlyCloseEntry[] | Yes |  |
| `assets` | number | No | 当月总资产 = entries 合计 |
| `liabilities` | number | No |  |
| `netAssets` | number | No |  |
| `date` | string | No |  |
| `note` | string | No |  |
