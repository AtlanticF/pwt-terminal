# GET /api/state

**Resource:** [System](../resources/system.md)

读取全量状态

**Operation ID:** `get_api_state`

一次性返回所有集合，前端启动时调用；读取时会自动为缺失 recordedAt 的流水兜底。

## Responses

| Status | Description |
|--------|-------------|
| 200 | 全量数据快照 |

**200 Response Schema:** [State](../schemas/State.md)
