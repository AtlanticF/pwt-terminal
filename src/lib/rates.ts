import { currencies, exchangeRates as DEFAULT_RATES } from "@/data/types"

const STORAGE_KEY = "pwt:exchange-rates"

export function getExchangeRates(): Record<string, number> {
  const next = { ...DEFAULT_RATES }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return next
    const saved = JSON.parse(raw) as Record<string, unknown>
    for (const code of currencies) {
      const value = Number(saved[code])
      if (Number.isFinite(value) && value > 0) next[code] = value
    }
  } catch {
    // localStorage 不可用时退回内置汇率
  }
  next.CNY = 1
  return next
}

export function saveExchangeRates(rates: Record<string, number>) {
  const next: Record<string, number> = { CNY: 1 }
  for (const code of currencies) {
    const value = Number(rates[code])
    next[code] = Number.isFinite(value) && value > 0 ? value : DEFAULT_RATES[code] ?? 1
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
}

export function resetExchangeRates() {
  window.localStorage.removeItem(STORAGE_KEY)
}
