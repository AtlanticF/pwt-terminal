import { i18n } from "@/i18n"

// 风险分析 — 纯计算层（组件文件不导出工具函数，避免 react-refresh 报警）

import type { AssetAccount } from "@/data/types"

export const CONCENTRATION_WARN_THRESHOLD = 30 // 单账户超过 30% 总资产触发警告
export const HIGH_RISK_WARN_THRESHOLD = 40 // 高风险超过 40% 总资产触发警告

export interface RiskWarning {
  id: string
  danger: boolean
  title: string
  text: string
}

export interface ConcentrationRow {
  name: string
  category: string
  risk: "低" | "中" | "高"
  liquidity: "高" | "中" | "低"
  amount: number
  pct: number
}

export function riskTotalAssets(
  accounts: AssetAccount[],
  receivablesBook: number
): number {
  return accounts.reduce((s, a) => s + a.cnyValue, 0) + receivablesBook
}

/** Top 集中度（按账户金额占比 + 应收债权单独一行） */
export function computeConcentration(
  accounts: AssetAccount[],
  receivablesBook: number,
  totalAssets: number
): ConcentrationRow[] {
  const rows: ConcentrationRow[] = accounts
    .map((a) => ({
      name: a.name,
      category: a.category,
      risk: a.risk,
      liquidity: a.liquidity,
      amount: a.cnyValue,
      pct: totalAssets > 0 ? (a.cnyValue / totalAssets) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6)
  if (receivablesBook > 0) {
    rows.push({
      name: "应收债权（合并）",
      category: "应收债权",
      risk: "高",
      liquidity: "低",
      amount: receivablesBook,
      pct: totalAssets > 0 ? (receivablesBook / totalAssets) * 100 : 0,
    })
  }
  return rows.sort((a, b) => b.amount - a.amount).slice(0, 7)
}

/**
 * 风险警示 + 集中度提示。PageHeader 的 icon 与页面内表格共用同一份计算，
 * 保证图标数字与表格里的「集中」徽标始终一致。
 */
export function computeRiskWarnings(
  accounts: AssetAccount[],
  receivablesBook: number,
  concentration: ConcentrationRow[]
): RiskWarning[] {
  const totalAssets = riskTotalAssets(accounts, receivablesBook)
  const highLiquidAmount = accounts
    .filter((a) => a.liquidity === "高")
    .reduce((s, a) => s + a.cnyValue, 0)
  const highRiskAmount =
    accounts.filter((a) => a.risk === "高").reduce((s, a) => s + a.cnyValue, 0) +
    receivablesBook
  const cashAvailablePct = totalAssets > 0 ? (highLiquidAmount / totalAssets) * 100 : 0
  const highRiskPct = totalAssets > 0 ? (highRiskAmount / totalAssets) * 100 : 0

  const warnings: RiskWarning[] = []
  if (highLiquidAmount === 0) {
    warnings.push({
      id: "no-cash",
      danger: true,
      title: "风险警示",
      text: "无任何高流动性资产，紧急情况下可动用资金为 0。",
    })
  } else if (cashAvailablePct < 15) {
    warnings.push({
      id: "low-cash",
      danger: true,
      title: "风险警示",
      text: i18n.tpl("高流动性资产仅占 {0}%（应急资金建议 ≥15%）。", cashAvailablePct.toFixed(1)),
    })
  }
  if (highRiskPct > HIGH_RISK_WARN_THRESHOLD) {
    warnings.push({
      id: "high-risk",
      danger: true,
      title: "风险警示",
      text: i18n.tpl("高风险敞口占 {0}%（含应收债权），超过 {1}% 警戒线。", highRiskPct.toFixed(1), HIGH_RISK_WARN_THRESHOLD),
    })
  }
  for (const r of concentration) {
    if (r.pct >= CONCENTRATION_WARN_THRESHOLD && r.category !== "应收债权") {
      warnings.push({
        id: `conc-${r.name}`,
        danger: false,
        title: "集中度提示",
        text: i18n.tpl("「{0}」单账户占比 {1}%，集中度过高。", r.name, r.pct.toFixed(1)),
      })
    }
  }
  return warnings
}
