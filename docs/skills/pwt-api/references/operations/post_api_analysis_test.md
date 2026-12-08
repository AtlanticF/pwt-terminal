# POST /api/analysis/test

**Resource:** [Analysis](../resources/analysis.md)

连通性测试（发一条 hello）

**Operation ID:** `post_api_analysis_test`

可选覆盖 baseUrl / apiKey / model；失败也返回 200，用 `ok: false` 与 `error` 表达。

## Request Body

- Required: No
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `baseUrl` | string | No |  |
| `apiKey` | string | No |  |
| `model` | string | No |  |

## Responses

| Status | Description |
|--------|-------------|
| 200 | 测试结果 |

**200 Response Schema:** [AiTestResult](../schemas/AiTestResult.md)
