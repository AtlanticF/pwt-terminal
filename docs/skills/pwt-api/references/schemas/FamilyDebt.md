# FamilyDebt

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes |  |
| `sourcePerson` | string | Yes | 债务来源人（这笔债务原本属于谁） |
| `relationship` | string | Yes | 债务来源人与本人的亲属关系 |
| `creditor` | string | Yes |  |
| `category` | string | No |  |
| `principal` | number | Yes |  |
| `paid` | number | No |  |
| `monthlyPayment` | number | No |  |
| `startDate` | string | No | YYYY-MM-DD |
| `note` | string | No |  |
