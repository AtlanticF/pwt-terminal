# POST /api/analysis/config

**Resource:** [Analysis](../resources/analysis.md)

保存 AI 接入配置（立即生效，无需重启）

**Operation ID:** `post_api_analysis_config`

无实际改动时返回 400。明文 Key 只写本地文件，接口永远只返回掩码。

## Request Body

- Required: Yes
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `baseUrl` | string | No |  |
| `apiKey` | string | No |  |
| `model` | string | No |  |
| `timeoutMs` | integer | No |  |

## Responses

| Status | Description |
|--------|-------------|
| 200 | 保存后的脱敏配置 |
| 400 | 请求字段缺失或非法 |

**200 Response Schema:** [AiConfig](../schemas/AiConfig.md)

**400 Response Schema:** [Error](../schemas/Error.md)
