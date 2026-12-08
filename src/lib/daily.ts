// 现金流按天汇总的纯计算（不依赖 React，方便单独复用 / 测试）

import type { CashFlowRecord } from "@/data/types"

export interface DailyRow {
  date: string // YYYY-MM-DD
  inflow: number
  outflow: number
  net: number
  count: number
}

/** 逐日汇总：流入 / 流出 / 净额 / 笔数，按日期升序 */
export function buildDailyRows(records: CashFlowRecord[]): DailyRow[] {
  const map = new Map<string, DailyRow>()
  for (const r of records) {
    const day = String(r.date || "").slice(0, 10)
    if (!day) continue
    const row = map.get(day) ?? { date: day, inflow: 0, outflow: 0, net: 0, count: 0 }
    row.count += 1
    if (r.type === "inflow") {
      row.inflow += r.amount
      row.net += r.amount
    } else {
      row.outflow += r.amount
      row.net -= r.amount
    }
    map.set(day, row)
  }
  return Array.from(map.values()).sort((a, b) => (a.date < b.date ? -1 : 1))
}

/**
 * 口径内的自然日数：
 * - 单月 → 当月天数；当月未结束按已过天数算
 * - 全部月份 → 首末流水的日期跨度
 */
export function naturalDays(month: string, rows: DailyRow[]): number {
  if (month && month !== "all") {
    const [y, m] = month.split("-").map(Number)
    if (!y || !m) return rows.length
    const daysInMonth = new Date(y, m, 0).getDate()
    const now = new Date()
    const isCurrent = now.getFullYear() === y && now.getMonth() + 1 === m
    return isCurrent
      ? Math.min(daysInMonth, Math.max(1, now.getDate()))
      : daysInMonth
  }
  if (rows.length === 0) return 0
  const first = Date.parse(`${rows[0].date}T00:00:00`)
  const last = Date.parse(`${rows[rows.length - 1].date}T00:00:00`)
  if (Number.isNaN(first) || Number.isNaN(last)) return rows.length
  return Math.max(1, Math.round((last - first) / 86_400_000) + 1)
}

export interface DailySummary {
  days: number // 自然日数
  activeDays: number // 有流水的天数
  inflow: number
  outflow: number
  net: number
  avgOutflow: number
  avgNet: number
  peak: DailyRow | null // 单日流出最高
  surplusDays: number // 净额为正的天数
}

export function summarizeDaily(month: string, rows: DailyRow[]): DailySummary {
  let inflow = 0
  let outflow = 0
  let peak: DailyRow | null = null
  let surplusDays = 0
  for (const row of rows) {
    inflow += row.inflow
    outflow += row.outflow
    if (!peak || row.outflow > peak.outflow) peak = row
    if (row.net > 0) surplusDays += 1
  }
  const days = naturalDays(month, rows)
  return {
    days,
    activeDays: rows.length,
    inflow,
    outflow,
    net: inflow - outflow,
    avgOutflow: days > 0 ? outflow / days : 0,
    avgNet: days > 0 ? (inflow - outflow) / days : 0,
    peak,
    surplusDays,
  }
}
