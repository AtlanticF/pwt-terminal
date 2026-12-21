# State

全量数据快照

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `accounts` | AssetAccount[] | Yes |  |
| `liabilities` | LiabilityRecord[] | Yes |  |
| `monthlyClose` | MonthlyCloseRecord[] | Yes |  |
| `familyPayments` | FamilyPayment[] | Yes |  |
| `friendReceivables` | FriendReceivable[] | Yes |  |
| `familyDebts` | FamilyDebt[] | Yes |  |
| `cashFlows` | CashFlowRecord[] | Yes |  |
| `accountTxns` | AccountTxn[] | Yes |  |
| `reconciles` | ReconcileRecord[] | Yes |  |
| `monthlyAnalyses` | MonthAnalysis[] | Yes |  |
| `cashFlowCategories` | any | Yes |  |
| `ledgerSettings` | LedgerSettings | No |  |
