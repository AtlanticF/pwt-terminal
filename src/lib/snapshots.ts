import type { MonthlyCloseRecord } from "@/data/types"

export interface AccountSnapshot {
  month: string
  cnyValue: number
}

/** 每个账户最近一次扎账的资产快照。月份越晚越优先。 */
export function latestAccountSnapshots(
  closes: MonthlyCloseRecord[]
): Map<string, AccountSnapshot> {
  const sorted = [...closes].sort((a, b) => (a.month < b.month ? 1 : -1))
  const map = new Map<string, AccountSnapshot>()
  for (const close of sorted) {
    for (const entry of close.entries ?? []) {
      if (!entry.accountId || map.has(entry.accountId)) continue
      map.set(entry.accountId, {
        month: close.month,
        cnyValue: entry.cnyValue,
      })
    }
  }
  return map
}
