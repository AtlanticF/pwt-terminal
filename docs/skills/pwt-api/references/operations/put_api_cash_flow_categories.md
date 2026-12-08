# PUT /api/cash-flow-categories

**Resource:** [Categories](../resources/categories.md)

保存自定义分类（可联动改名）

**Operation ID:** `put_api_cash_flow_categories`

可带 `rename` 字段，把历史流水里来自 `from` 的分类值改写成 `to`，避免留下孤儿分类。
单侧最多 60 项、名称最多 16 字，重复与空白会被去重 / 丢弃。

## Request Body

- Required: Yes
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `inflow` | string[] | No |  |
| `outflow` | string[] | No |  |
| `rename` | object | No | 可选：联动改写历史流水的分类名 |

## Responses

| Status | Description |
|--------|-------------|
| 200 | 保存后的生效分类 |
| 400 | 请求字段缺失或非法 |

**400 Response Schema:** [Error](../schemas/Error.md)
