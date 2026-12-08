# GET /api/analysis/{month}/stream

**Resource:** [Analysis](../resources/analysis.md)

SSE 进度流（边分析边推送）

**Operation ID:** `get_api_analysis_month_stream`

`Content-Type: text/event-stream`。事件：`progress` / `result` / `fail`。
前端用 EventSource 接收；失败时回退到同步 `POST /api/analysis/{month}`。

## Parameters

| Name | In | Type | Required | Description |
|------|-----|------|----------|-------------|
| `month` | path | string | Yes | 月份，格式 YYYY-MM |
| `force` | query | string | No | 传 1 表示忽略缓存重新分析（前端 EventSource 使用） |

## Responses

| Status | Description |
|--------|-------------|
| 200 | 事件流 |
| 400 | 请求字段缺失或非法 |

**400 Response Schema:** [Error](../schemas/Error.md)
