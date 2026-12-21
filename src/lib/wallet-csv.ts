import type { AssetAccount, CashFlowCategories, CashFlowRecord } from "@/data/types"
import { inflowCategories, outflowCategories } from "@/data/types"
import { normalizeRecordedAt } from "@/lib/datetime"
import { matchAccountByChannel } from "@/lib/cash-account"
import { parseCsv } from "@/lib/parse-csv"

function cell(row: string[], index: number): string {
  return (row[index] ?? "").trim()
}

function findHeaderIndex(rows: string[][], keys: string[]): number {
  return rows.findIndex((row) => {
    const set = new Set(row.map((c) => c.trim()))
    return keys.every((k) => set.has(k))
  })
}

function col(header: string[], names: string[]): number {
  return header.findIndex((h) => names.includes(h.trim()))
}

function parseAmount(raw: string): number {
  const n = Number((raw || "").replace(/[,，\s¥￥]/g, ""))
  return Number.isFinite(n) ? Math.abs(n) : NaN
}

function parseDate(raw: string): string {
  const m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec((raw || "").trim())
  if (!m) return ""
  return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`
}

function skipStatus(status: string): boolean {
  return /关闭|失败|取消|未支付|等待/.test(status)
}

function mapCategory(
  type: "inflow" | "outflow",
  hint: string,
  categories?: CashFlowCategories
): string {
  const list =
    type === "inflow"
      ? (categories?.inflow ?? inflowCategories)
      : (categories?.outflow ?? outflowCategories)
  if (list.includes(hint)) return hint
  if (type === "inflow") {
    if (/工资/.test(hint) && list.includes("工资收入")) return "工资收入"
    if (/收益|利息/.test(hint) && list.includes("理财收益")) return "理财收益"
    return list.includes("其他收入") ? "其他收入" : list[0] ?? "其他收入"
  }
  if (/餐|饭|食/.test(hint) && list.includes("餐饮")) return "餐饮"
  if (/交通|出行|地铁|单车/.test(hint) && list.includes("交通")) return "交通"
  return list.includes("其他支出") ? "其他支出" : list[0] ?? "其他支出"
}

export function isWalletBill(rows: string[][]): boolean {
  return (
    findHeaderIndex(rows, ["收/支", "金额"]) >= 0 ||
    findHeaderIndex(rows, ["收/支", "金额(元)"]) >= 0 ||
    findHeaderIndex(rows, ["收/支", "金额（元）"]) >= 0
  )
}

export function parseWalletCsv(
  text: string,
  accounts: AssetAccount[],
  categories?: CashFlowCategories
): { cashFlows: CashFlowRecord[]; errors: string[] } {
  const rows = parseCsv(text)
  const headerIndex =
    findHeaderIndex(rows, ["收/支", "金额"]) >= 0
      ? findHeaderIndex(rows, ["收/支", "金额"])
      : findHeaderIndex(rows, ["收/支", "金额(元)"]) >= 0
        ? findHeaderIndex(rows, ["收/支", "金额(元)"])
        : findHeaderIndex(rows, ["收/支", "金额（元）"])
  const cashFlows: CashFlowRecord[] = []
  const errors: string[] = []
  if (headerIndex < 0) return { cashFlows, errors }

  const header = rows[headerIndex].map((c) => c.trim())
  const iTime = col(header, ["交易时间", "交易创建时间", "付款时间"])
  const iSide = col(header, ["收/支"])
  const iAmount = col(header, ["金额", "金额(元)", "金额（元）"])
  const iChannel = col(header, ["收/付款方式", "支付方式", "资金渠道"])
  const iPeer = col(header, ["交易对方", "商品", "商品名称", "商品说明"])
  const iNote = col(header, ["备注", "商品说明", "商品"])
  const iStatus = col(header, ["交易状态", "当前状态"])
  const iKind = col(header, ["交易分类", "交易类型", "类型"])
  const stamp = Date.now()

  rows.slice(headerIndex + 1).forEach((row, idx) => {
    const side = cell(row, iSide)
    if (!side || side === "不计收支" || side === "/") return
    const inflow = side.includes("收入") || side === "收"
    const outflow = side.includes("支出") || side === "支"
    if (!inflow && !outflow) return
    if (iStatus >= 0 && skipStatus(cell(row, iStatus))) return

    const amount = parseAmount(cell(row, iAmount))
    const date = parseDate(cell(row, iTime))
    if (!Number.isFinite(amount) || amount <= 0 || !date) {
      errors.push(`第 ${headerIndex + idx + 2} 行：日期或金额无效，已跳过`)
      return
    }

    const type = inflow ? "inflow" : "outflow"
    const peer = iPeer >= 0 ? cell(row, iPeer) : ""
    const extra = iNote >= 0 ? cell(row, iNote) : ""
    const kind = iKind >= 0 ? cell(row, iKind) : ""
    const channel = iChannel >= 0 ? cell(row, iChannel) : ""
    const note = [peer, extra, channel].filter(Boolean).join(" · ")
    const accountId = matchAccountByChannel(`${channel} ${note}`, accounts)

    cashFlows.push({
      id: `CF-WALLET-${stamp}-${idx}`,
      date,
      month: date.slice(0, 7),
      type,
      category: mapCategory(type, `${kind} ${peer} ${extra}`, categories),
      amount,
      note,
      recordedAt: normalizeRecordedAt("", date),
      ...(accountId ? { accountId } : {}),
    })
  })

  return { cashFlows, errors }
}

export function skipDuplicateCashFlows(
  incoming: CashFlowRecord[],
  existing: CashFlowRecord[]
): { kept: CashFlowRecord[]; skipped: number } {
  const seen = new Set(
    existing.map((r) => `${r.date}|${r.type}|${r.amount}|${(r.note || "").trim()}`)
  )
  const kept: CashFlowRecord[] = []
  let skipped = 0
  for (const row of incoming) {
    const key = `${row.date}|${row.type}|${row.amount}|${(row.note || "").trim()}`
    if (seen.has(key)) {
      skipped += 1
      continue
    }
    seen.add(key)
    kept.push(row)
  }
  return { kept, skipped }
}
