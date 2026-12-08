# PUT /api/accounts/{id}

**Resource:** [Accounts](../resources/accounts.md)

更新资产账户（整条替换）

**Operation ID:** `put_api_accounts_id_`

## Parameters

| Name | In | Type | Required | Description |
|------|-----|------|----------|-------------|
| `id` | path | string | Yes | 记录 ID（客户端生成） |

## Request Body

- Required: Yes
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes |  |
| `name` | string | Yes | 账户 / 资产名称 |
| `category` | string | No | 现金与存款 / 基金 / 股票 / 加密货币 / 房产 / 债券 / 其他 |
| `currency` | string | No | CNY / USD / HKD / BTC / ETH / USDT |
| `amount` | number | No | 原币种金额 |
| `cnyValue` | number | No | 折合人民币 |
| `risk` | string | No |  |
| `liquidity` | string | No |  |
| `tags` | string[] | No |  |
| `date` | string | No | 录入 / 更新日期 |
| `note` | string | No |  |

## Responses

| Status | Description |
|--------|-------------|
| 200 | 更新成功 |
| 400 | 请求字段缺失或非法 |
| 404 | 记录不存在 |

**200 Response Schema:** [AssetAccount](../schemas/AssetAccount.md)

**400 Response Schema:** [Error](../schemas/Error.md)

**404 Response Schema:** [Error](../schemas/Error.md)
