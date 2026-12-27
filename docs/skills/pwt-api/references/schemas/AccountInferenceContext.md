# AccountInferenceContext

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `prompt` | string | Yes | 英文单笔推断说明，含 instructions 与 few-shot。不含记账流程。与具体流水内容无关，每次返回同一段。 |
| `cashAccounts` | object[] | Yes | 当前可用于标注的现金账户 |
| `defaultPayAccountId` | string | Yes | 日常付款默认账户，空字符串表示未设置 |
| `defaultReceiveAccountId` | string | Yes | 日常收款默认账户，空字符串表示未设置 |
| `unspecified` | CashFlowRecord[] | Yes | 尚未标注资金账户的现金流，供 Agent 逐笔推断 |
