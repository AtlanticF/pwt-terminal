# GET /api/cash-flows/account-inference

**Resource:** [CashFlows](../resources/cashflows.md)

给本地 Agent 的资金账户推断上下文

**Operation ID:** `get_api_cash_flows_account_inference`

引擎和界面都不会根据备注推断账户。本地 Agent 记账或补历史账户时必须先读本接口，
按返回的 `prompt` 推断 `accountId`。`prompt` 只描述单笔判断，记账流程见 skill。
推断与流水历史无关：只根据当前这一笔自己的字段和当前现金账户名单判断。
服务端只提供上下文，不写入推断结果。
`month` 可空；传入时只返回该月未指定账户的流水。

## Parameters

| Name | In | Type | Required | Description |
|------|-----|------|----------|-------------|
| `month` | query | string | No | 可选月份 YYYY-MM，只筛选未指定流水 |

## Responses

| Status | Description |
|--------|-------------|
| 200 | 推断 prompt、账户名单、默认账户和未指定流水 |
| 400 | 请求字段缺失或非法 |

**200 Response Schema:** [AccountInferenceContext](../schemas/AccountInferenceContext.md)

**400 Response Schema:** [Error](../schemas/Error.md)
