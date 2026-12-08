# POST /api/analysis/{month}

**Resource:** [Analysis](../resources/analysis.md)

同步生成某月分析（分批并发 + 重试）

**Operation ID:** `post_api_analysis_month_`

未配置 API Key 时自动使用本地规则引擎，返回结构相同，只是文案为模板生成。
已有缓存且 `force` 不为真时直接返回缓存。

## Parameters

| Name | In | Type | Required | Description |
|------|-----|------|----------|-------------|
| `month` | path | string | Yes | 月份，格式 YYYY-MM |

## Request Body

- Required: No
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `force` | boolean | No | 为 true 时忽略缓存重新分析 |

## Responses

| Status | Description |
|--------|-------------|
| 200 | 命中缓存 |
| 201 | 分析完成 |
| 400 | 请求字段缺失或非法 |

**200 Response Schema:** [MonthAnalysis](../schemas/MonthAnalysis.md)

**201 Response Schema:** [MonthAnalysis](../schemas/MonthAnalysis.md)

**400 Response Schema:** [Error](../schemas/Error.md)
