# MonthAnalysis

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `schemaVersion` | integer | Yes |  |
| `month` | string | Yes |  |
| `generatedAt` | string | Yes |  |
| `signature` | string | Yes | 数据指纹，流水变动后提示重新分析 |
| `engine` | string | Yes |  |
| `model` | string | Yes |  |
| `isPartialMonth` | boolean | Yes |  |
| `progress` | object | Yes |  |
| `totals` | object | Yes |  |
| `score` | number | Yes |  |
| `scoreFormula` | number | Yes |  |
| `scoreBreakdown` | object | Yes |  |
| `classifications` | FlowClassification[] | Yes |  |
| `categories` | CategoryBreakdown[] | Yes |  |
| `highlights` | string[] | Yes |  |
| `risks` | string[] | Yes |  |
| `actions` | string[] | Yes |  |
| `summary` | string | Yes |  |
| `projected` | any | No |  |
| `comparison` | any | No |  |
| `warning` | string | No | 降级 / 失败提示 |
