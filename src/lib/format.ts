// 金额格式化工具
import { i18n } from "@/i18n"

// 金额统一保留 2 位小数（精确到分），整数补 .00
export function formatCNY(value: number): string {
  return "¥" + value.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

// 万元格式化（用于图表坐标轴 / 大额展示）
export function formatWan(value: number): string {
  const n = value / 10000
  if (i18n.locale === "en") {
    return n.toLocaleString("en-US", { maximumFractionDigits: 1 }) + "k"
  }
  return n.toLocaleString("zh-CN", { maximumFractionDigits: 1 }) + "万"
}

// YYYY-MM → 中文 YYYY年M月 / 英文 MMM YYYY（用于月度标签）
export function monthLabel(month?: string): string {
  if (!month) return i18n.t("本月")
  const [y, m] = month.split("-")
  if (i18n.locale === "en") {
    const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    return `${names[Number(m) - 1] ?? m} ${y}`
  }
  return `${y}年${Number(m)}月`
}

// 带正负号的金额，保留 2 位小数
export function formatSignedCNY(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "-" : ""
  return sign + "¥" + Math.abs(value).toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function decimalPlaces(value: number): number {
  if (!Number.isFinite(value)) return 0
  const snapped = Number(value.toPrecision(12))
  const text = String(Math.abs(snapped))
  const index = text.indexOf(".")
  return index === -1 ? 0 : text.length - index - 1
}

/** 复制用的小数位：显式传入则尊重页面；否则整数不补 .00 */
export function resolveFractionDigits(value: number, digits?: number): number {
  if (digits != null) return digits
  if (!Number.isFinite(value) || Number.isInteger(value)) return 0
  return Math.min(8, decimalPlaces(value))
}

/** 带千分位逗号的纯数字，不含货币符号 */
export function formatGroupedNumber(value: number, digits?: number): string {
  const d = resolveFractionDigits(value, digits)
  return value.toLocaleString("en-US", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  })
}

/** 不带千分位的纯数字，不含货币符号 */
export function formatRawNumber(value: number, digits?: number): string {
  const d = resolveFractionDigits(value, digits)
  if (!Number.isFinite(value)) return String(value)
  return d === 0 ? String(Math.round(value)) : value.toFixed(d)
}
