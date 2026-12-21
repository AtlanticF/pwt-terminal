# CashFlowRecord

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes |  |
| `date` | string | Yes | 业务发生日期 YYYY-MM-DD |
| `month` | string | Yes | 月份 YYYY-MM，由 date 派生 |
| `type` | string | Yes |  |
| `category` | string | Yes |  |
| `amount` | number | Yes | 金额（元） |
| `note` | string | No |  |
| `recordedAt` | string | No | 记录时间 YYYY-MM-DD HH:mm:ss（本地时区），与业务日期相区分 |
| `accountId` | string | No | 资金账户 id，可空。老数据没有该字段，表示未指定。只做标注，不改对账等式。 |
