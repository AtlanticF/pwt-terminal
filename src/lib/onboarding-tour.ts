/** 三步浮层引导：目标节点用 data-tour 标记 */

export interface TourStepDef {
  id: string
  target: string
  title: string
  description: string
}

export const ONBOARDING_TOUR_STEPS: TourStepDef[] = [
  {
    id: "engine",
    target: '[data-tour="local-engine"]',
    title: "数据留在本机",
    description:
      "账本写在本地 db.json，云端页面只负责展示。请确认顶栏显示「引擎已连接」；若未连接可点此配置本地 API。",
  },
  {
    id: "record",
    target: '[data-tour="quick-entry"]',
    title: "先记一笔账",
    description:
      "用「录入资产」登记账户，或在侧栏打开「资产账户」「现金流」记录日常收支。",
  },
  {
    id: "close-loop",
    target: '[data-tour="nav-ledger"]',
    title: "月末扎账与对账",
    description:
      "每月在「月度扎账」登记各账户期末余额，再到「对账核验」核对净资产变动是否说得通。",
  },
]