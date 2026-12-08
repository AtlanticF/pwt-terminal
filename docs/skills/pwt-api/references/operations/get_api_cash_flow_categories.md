# GET /api/cash-flow-categories

**Resource:** [Categories](../resources/categories.md)

获取当前生效分类

**Operation ID:** `get_api_cash_flow_categories`

## Responses

| Status | Description |
|--------|-------------|
| 200 | 生效分类；某一侧为空时回落到内置默认 |

**200 Response Schema:** [CashFlowCategories](../schemas/CashFlowCategories.md)
