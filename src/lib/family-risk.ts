// 家庭风险 — 纯计算层（组件文件不导出工具函数，避免 react-refresh 报警）
// 页头警示 icon 与页面内容共用同一份派生结果。

import { i18n } from "@/i18n"
import type { FamilyDebt, FamilyPayment } from "@/data/types"
import { formatCNY } from "@/lib/format"
import type { RiskWarning } from "@/lib/risk"

export function computeFamilyRiskWarnings(
  payments: FamilyPayment[],
  debts: FamilyDebt[]
): RiskWarning[] {
  const remaining = debts.reduce((sum, d) => sum + Math.max(0, d.principal - d.paid), 0)
  const monthly = debts.reduce((sum, d) => sum + d.monthlyPayment, 0)
  const compensated = payments
    .filter((p) => p.kind === "代偿家庭债务")
    .reduce((sum, p) => sum + p.amount, 0)
  const incomplete = debts.filter(
    (d) => !d.sourcePerson?.trim() || !d.relationship?.trim()
  ).length

  const warnings: RiskWarning[] = []

  if (debts.length > 0) {
    warnings.push({
      id: "family-debt-risk",
      danger: true,
      title: "家庭债务风险提示",
      text: "债务虽不在本人名下（不影响征信），但每月固定现金流出会直接削弱结余与自身偿债能力；代偿形成的应收债权，回款时间和金额均不确定，应按低流动性、低确定性资产对待，不计入可动用现金。",
    })
  }
  if (remaining > 0 && monthly > 0) {
    const months = Math.ceil(remaining / monthly)
    warnings.push({
      id: "family-debt-payoff",
      danger: false,
      title: "还款节奏",
      text: i18n.tpl("剩余本金 {0}，按当前月供 {1} 计算，预计还需 {2} 个月还清。", formatCNY(remaining), formatCNY(monthly), months),
    })
  }
  if (compensated > 0) {
    warnings.push({
      id: "family-receivable",
      danger: false,
      title: "应收债权",
      text: i18n.tpl("累计代偿 {0} 形成家庭应收债权，回款依赖来源人未来收入，勿视为随时可用现金。", formatCNY(compensated)),
    })
  }
  if (incomplete > 0) {
    warnings.push({
      id: "family-debt-incomplete",
      danger: false,
      title: "档案待完善",
      text: i18n.tpl("{0} 笔债务未填写来源人或亲属关系，建议补全以评估回款确定性。", incomplete),
    })
  }
  return warnings
}
