# GET /api/analysis/{month}

**Resource:** [Analysis](../resources/analysis.md)

读取某月分析（仅已保存结果）

**Operation ID:** `get_api_analysis_month_`

## Parameters

| Name | In | Type | Required | Description |
|------|-----|------|----------|-------------|
| `month` | path | string | Yes | 月份，格式 YYYY-MM |

## Responses

| Status | Description |
|--------|-------------|
| 200 | 分析结果 |
| 404 | 该月还没有分析结果 |

**200 Response Schema:** [MonthAnalysis](../schemas/MonthAnalysis.md)

**404 Response Schema:** [Error](../schemas/Error.md)
