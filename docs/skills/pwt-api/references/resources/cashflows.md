# CashFlows

Operations for the **CashFlows** API group.

| Method | Path | Operation |
|--------|------|-----------|
| GET | `/api/cash-flows/account-inference` | [给本地 Agent 的资金账户推断上下文](../operations/get_api_cash_flows_account_inference.md) |
| POST | `/api/cash-flows` | [新增一笔现金流](../operations/post_api_cash_flows.md) |
| PUT | `/api/cash-flows/{id}` | [更新一笔现金流](../operations/put_api_cash_flows_id_.md) |
| DELETE | `/api/cash-flows/{id}` | [删除一笔现金流](../operations/delete_api_cash_flows_id_.md) |
| POST | `/api/cash-flows/{id}/split` | [拆分一笔现金流为多笔（原子替换）](../operations/post_api_cash_flows_id_split.md) |
| POST | `/api/cash-flows/tag-accounts` | [按确认清单给未指定流水补账户](../operations/post_api_cash_flows_tag_accounts.md) |
