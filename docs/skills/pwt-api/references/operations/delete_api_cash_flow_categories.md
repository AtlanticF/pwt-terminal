# DELETE /api/cash-flow-categories

**Resource:** [Categories](../resources/categories.md)

恢复内置默认分类

**Operation ID:** `delete_api_cash_flow_categories`

仅把配置置空；已录入流水上的分类名不会被改写。

## Responses

| Status | Description |
|--------|-------------|
| 200 | 内置默认分类 |

**200 Response Schema:** [CashFlowCategories](../schemas/CashFlowCategories.md)
