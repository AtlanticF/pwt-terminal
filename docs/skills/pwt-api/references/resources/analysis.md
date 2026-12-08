# Analysis

Operations for the **Analysis** API group.

| Method | Path | Operation |
|--------|------|-----------|
| GET | `/api/analysis/config` | [读取 AI 接入配置（Key 已掩码）](../operations/get_api_analysis_config.md) |
| POST | `/api/analysis/config` | [保存 AI 接入配置（立即生效，无需重启）](../operations/post_api_analysis_config.md) |
| POST | `/api/analysis/test` | [连通性测试（发一条 hello）](../operations/post_api_analysis_test.md) |
| GET | `/api/analysis` | [列出所有已保存的月度分析](../operations/get_api_analysis.md) |
| GET | `/api/analysis/{month}` | [读取某月分析（仅已保存结果）](../operations/get_api_analysis_month_.md) |
| POST | `/api/analysis/{month}` | [同步生成某月分析（分批并发 + 重试）](../operations/post_api_analysis_month_.md) |
| DELETE | `/api/analysis/{month}` | [删除某月分析](../operations/delete_api_analysis_month_.md) |
| GET | `/api/analysis/{month}/stream` | [SSE 进度流（边分析边推送）](../operations/get_api_analysis_month_stream.md) |
