import type { Liquidity, RiskLevel } from "@/data/types"

export type BadgeVariant =
  | "default"
  | "secondary"
  | "destructive"
  | "outline"
  | "ghost"
  | "link"

export type Level = Extract<RiskLevel, Liquidity>

/** 风险等级 → Badge 变体（全站统一） */
export const RISK_BADGE: Record<RiskLevel, BadgeVariant> = {
  低: "outline",
  中: "secondary",
  高: "destructive",
}

/** 流动性 → Badge 变体（全站统一） */
export const LIQUIDITY_BADGE: Record<Liquidity, BadgeVariant> = {
  高: "outline",
  中: "secondary",
  低: "destructive",
}

/** 等级 → 图表色板 token（全站统一） */
export const LEVEL_FILL: Record<Level, string> = {
  高: "var(--color-chart-5)",
  中: "var(--color-chart-3)",
  低: "var(--color-chart-1)",
}

/** 是否为虚拟货币 */
export function isCrypto(currency: string): boolean {
  return ["BTC", "ETH", "USDT"].includes(currency)
}
