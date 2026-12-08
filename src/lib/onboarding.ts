// 新手引导 — 纯计算层（不导出组件，避免 react-refresh 规则报警）
// 进度完全由真实数据派生：不做假勾选，用户做完一步就自动亮一步。

import type { ViewKey } from "@/config/navigation"

export interface OnboardingStep {
  id: string
  label: string
  /** 列表里的单行说明 */
  detail: string
  /** 选中时展示的完整说明 */
  hint: string
  view: ViewKey
  done: boolean
}

export interface OnboardingSource {
  welcomeSeen: boolean
  accountCount: number
  cashFlowCount: number
  closeCount: number
  reconcileCount: number
}

/** 四步闭环：欢迎页的流程图和侧栏清单共用同一份定义 */
export function buildOnboardingSteps(src: OnboardingSource): OnboardingStep[] {
  return [
    {
      id: "welcome",
      label: "认识这台终端",
      detail: "本地存储 · 四步闭环",
      hint: "先看清数据放在哪、账怎么记，再开始录入。",
      view: "overview",
      done: src.welcomeSeen,
    },
    {
      id: "assets",
      label: "录入资产账户",
      detail: "现金 / 投资 / 房产",
      hint: "把已有账户登记进来，月末按账户拍一张余额快照。",
      view: "accounts",
      done: src.accountCount > 0,
    },
    {
      id: "cashflow",
      label: "记录现金流",
      detail: "日常收入与支出",
      hint: "每笔收支按分类记一笔，月度分析与每日统计会自动汇总。",
      view: "cashflow",
      done: src.cashFlowCount > 0,
    },
    {
      id: "close",
      label: "月度扎账",
      detail: "逐账户期末余额",
      hint: "每月给每个账户登记一次期末余额，作为净资产的基准。",
      view: "ledger",
      done: src.closeCount > 0,
    },
    {
      id: "reconcile",
      label: "对账核验",
      detail: "净资产变动归因",
      hint: "核对净资产变化是否等于现金流净额加上账户收支净额。",
      view: "reconcile",
      done: src.reconcileCount > 0,
    },
  ]
}

export function countDone(steps: readonly OnboardingStep[]): number {
  return steps.reduce((sum, step) => sum + (step.done ? 1 : 0), 0)
}

/** 欢迎页流程四步 = 去掉「认识终端」后的数据动作 */
export function flowSteps(steps: readonly OnboardingStep[]): OnboardingStep[] {
  return steps.filter((step) => step.id !== "welcome")
}
