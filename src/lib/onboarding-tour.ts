/** 浮层引导：目标节点用 data-tour 标记，并切到对应页面 */

import type { ViewKey } from "@/config/navigation"

export interface TourStepDef {
  id: string
  target: string
  title: string
  description: string
  view: ViewKey
}

export const ONBOARDING_TOUR_STEPS: TourStepDef[] = [
  {
    id: "engine",
    view: "overview",
    target: '[data-tour="local-engine"]',
    title: "数据留在本机",
    description:
      "账本写在本地 db.json，云端页面只负责展示。请确认顶栏显示「引擎已连接」；若未连接可点此配置本地 API。",
  },
  {
    id: "accounts",
    view: "accounts",
    target: '[data-tour="accounts-entry"]',
    title: "先建资产账户",
    description:
      "在「资产账户」登记银行卡、余额宝这些账户。后面的流水、扎账和对账都围着这些账户转。",
  },
  {
    id: "cashflow",
    view: "cashflow",
    target: '[data-tour="cashflow-entry"]',
    title: "记下日常收支",
    description:
      "日常进出记在「现金流」。可以顺手选资金账户；没选就用默认账户。备注推断只在本地 Agent 记账时发生。",
  },
  {
    id: "close",
    view: "ledger",
    target: '[data-tour="ledger-create"]',
    title: "月末扎账",
    description:
      "每月在「月度扎账」登记各账户期末余额。现金账户会给出建议余额，点一下才填入。",
  },
  {
    id: "reconcile",
    view: "reconcile",
    target: '[data-tour="reconcile-board"]',
    title: "核对账是否做平",
    description:
      "有两个月扎账后，到「对账」看环比净资产是否等于现金流净额加账户收支。对不上再补记或标原因。",
  },
  {
    id: "agent",
    view: "overview",
    target: '[data-tour="agent-onboard"]',
    title: "需要时代 Agent 记账",
    description:
      "底部「接入 Agent」可以复制上手说明。本地 Agent 能按接口记账，并在需要时推断资金账户。",
  },
]
