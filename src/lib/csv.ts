// CSV 解析与标准化账单模板下载
// 模板列（现金流）：日期,类型,分类,金额,备注,记录时间（第 6 列可选，留空=导入时刻）
// 模板列（资产）：名称,类别,币种,金额,折合人民币,风险,流动性,标签,日期,备注
// 模板列（负债）：名称,类别,币种,金额,折合人民币,日期,备注

import { normalizeRecordedAt } from "@/lib/datetime"
import {
  categories,
  currencies,
  exchangeRates,
  inflowCategories,
  outflowCategories,
  type AssetAccount,
  type CashFlowCategories,
  type CashFlowRecord,
  type LiabilityRecord,
} from "@/data/types"

/** 解析一段 CSV 文本为二维数组（支持引号包裹、转义引号、BOM、\r\n） */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "")
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let inQuotes = false

  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
    } else {
      if (ch === '"') {
        inQuotes = true
      } else if (ch === ",") {
        row.push(field)
        field = ""
      } else if (ch === "\n") {
        row.push(field)
        rows.push(row)
        row = []
        field = ""
      } else if (ch === "\r") {
        // 跳过，等待 \n
      } else {
        field += ch
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""))
}

const HEADER_KEYWORDS = ["名称", "金额", "币种", "类别"]

/** 首行是否为表头 */
function isHeaderRow(cells: string[]): boolean {
  const trimmed = cells.map((c) => c.trim())
  return HEADER_KEYWORDS.filter((k) => trimmed.includes(k)).length >= 2
}

function toNumber(v: string | undefined): number {
  const cleaned = (v ?? "").replace(/[,，\s¥￥]/g, "")
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : NaN
}

function normalizeCurrency(v: string | undefined): string {
  const c = (v ?? "").trim().toUpperCase()
  return currencies.includes(c) ? c : "CNY"
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export interface ParsedImport {
  accounts: AssetAccount[]
  liabilities: LiabilityRecord[]
  cashFlows: CashFlowRecord[]
  errors: string[]
}

/**
 * 解析账单 CSV → 资产/负债记录
 * - 含「风险/流动性」列 → 资产账单
 * - 其余且列数 ≤ 7 → 负债账单；否则也按资产处理
 * - 折合人民币留空时按汇率自动换算
 * - customCategories 传入后，现金流分类按用户自定义的清单校验
 */
export function parseBillCsv(
  text: string,
  customCategories?: CashFlowCategories
): ParsedImport {
  const result: ParsedImport = {
    accounts: [],
    liabilities: [],
    cashFlows: [],
    errors: [],
  }
  const rows = parseCsv(text)
  if (rows.length === 0) return result

  const hasHeader = isHeaderRow(rows[0])
  const dataRows = hasHeader ? rows.slice(1) : rows
  if (dataRows.length === 0) return result

  const headerCells = hasHeader ? rows[0].map((c) => c.trim()) : []

  const isCashFlowTemplate =
    headerCells.includes("类型") ||
    headerCells.includes("流入流出") ||
    headerCells.includes("收支") ||
    headerCells.map((c) => c.toLowerCase()).includes("type")

  const assetTemplate =
    !isCashFlowTemplate &&
    (headerCells.includes("风险") ||
      headerCells.includes("流动性") ||
      dataRows.every((r) => r.length >= 8))

  const stamp = Date.now()

  if (isCashFlowTemplate) {
    dataRows.forEach((r, idx) => {
      // 模板列：日期, 类型, 分类, 金额, 备注, 记录时间（第 6 列可选）
      const [date, type, category, amount, note, recordedAt] = r.map((c) =>
        (c ?? "").trim()
      )
      const line = idx + 1
      const rawType = type.trim().toLowerCase()
      const isInflow = rawType === "inflow" || rawType === "流入" || rawType === "收入"
      const isOutflow = rawType === "outflow" || rawType === "流出" || rawType === "支出"
      if (!isInflow && !isOutflow) {
        result.errors.push(`第 ${line} 行：类型需为「流入/流出/收入/支出/inflow/outflow」，已跳过`)
        return
      }
      const amt = toNumber(amount)
      if (!Number.isFinite(amt) || amt <= 0) {
        result.errors.push(`第 ${line} 行：金额无效，已跳过`)
        return
      }
      const finalType = isInflow ? "inflow" : "outflow"
      const validCategories = isInflow
        ? (customCategories?.inflow ?? inflowCategories)
        : (customCategories?.outflow ?? outflowCategories)
      const cat = validCategories.includes(category) ? category : (isInflow ? "其他收入" : "其他支出")
      const d = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : today()
      result.cashFlows.push({
        id: `CF-IMP-${stamp}-${idx}`,
        date: d,
        month: d.slice(0, 7),
        type: finalType,
        category: cat,
        amount: amt,
        note: note ?? "",
        // 没填记录时间就按导入时刻算
        recordedAt: normalizeRecordedAt(recordedAt, d),
      })
    })
  } else if (assetTemplate) {
    dataRows.forEach((r, idx) => {
      const [name, category, currency, amount, cny, risk, liquidity, tags, date, note] =
        r.map((c) => (c ?? "").trim())
      const line = idx + 1
      if (!name) {
        result.errors.push(`第 ${line} 行：缺少名称，已跳过`)
        return
      }
      const amt = toNumber(amount)
      if (!Number.isFinite(amt) || amt <= 0) {
        result.errors.push(`第 ${line} 行「${name}」：金额无效，已跳过`)
        return
      }
      const cur = normalizeCurrency(currency)
      const cnyVal = toNumber(cny)
      result.accounts.push({
        id: `ACC-IMP-${stamp}-${idx}`,
        name,
        category: categories.includes(category) ? category : "其他",
        currency: cur,
        amount: amt,
        cnyValue:
          Number.isFinite(cnyVal) && cnyVal > 0
            ? cnyVal
            : Math.round(amt * (exchangeRates[cur] ?? 1)),
        risk: risk === "中" || risk === "高" ? risk : "低",
        liquidity: liquidity === "中" || liquidity === "低" ? liquidity : "高",
        tags: tags
          ? tags
              .split(/[,，;；|]/)
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
        date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : today(),
        note: note ?? "",
      })
    })
  } else {
    dataRows.forEach((r, idx) => {
      const [name, category, currency, amount, cny, date, note] = r.map((c) =>
        (c ?? "").trim()
      )
      const line = idx + 1
      if (!name) {
        result.errors.push(`第 ${line} 行：缺少名称，已跳过`)
        return
      }
      const amt = toNumber(amount)
      if (!Number.isFinite(amt) || amt <= 0) {
        result.errors.push(`第 ${line} 行「${name}」：金额无效，已跳过`)
        return
      }
      const cur = normalizeCurrency(currency)
      const cnyVal = toNumber(cny)
      result.liabilities.push({
        id: `LIA-IMP-${stamp}-${idx}`,
        name,
        category: category || "其他",
        currency: cur,
        amount: amt,
        cnyValue:
          Number.isFinite(cnyVal) && cnyVal > 0
            ? cnyVal
            : Math.round(amt * (exchangeRates[cur] ?? 1)),
        date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : today(),
        note: note ?? "",
      })
    })
  }

  return result
}

/** 生成带 BOM 的 CSV 文本（Excel 打开中文不乱码） */
function toCsv(header: string[], rows: (string | number)[][]): string {
  const esc = (v: string | number) => {
    const s = String(v ?? "")
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return "\uFEFF" + [header, ...rows].map((r) => r.map(esc).join(",")).join("\n")
}

/** 下载资产账单模板 */
export function downloadAssetTemplate() {
  const csv = toCsv(
    ["名称", "类别", "币种", "金额", "折合人民币", "风险", "流动性", "标签", "日期", "备注"],
    [
      ["招商银行活期", "现金与存款", "CNY", 86000, 86000, "低", "高", "应急金", "2026-09-01", "示例行，可删除"],
      ["比特币", "加密货币", "BTC", 0.5, 143750, "高", "高", "长期持有", "2026-09-01", "示例行，可删除"],
    ]
  )
  triggerDownload(csv, "资产账单模板.csv")
}

/** 下载负债账单模板 */
export function downloadLiabilityTemplate() {
  const csv = toCsv(
    ["名称", "类别", "币种", "金额", "折合人民币", "日期", "备注"],
    [["住房贷款", "房贷", "CNY", 320000, 320000, "2026-09-01", "示例行，可删除"]]
  )
  triggerDownload(csv, "负债账单模板.csv")
}

/** 下载现金流模板 */
export function downloadCashFlowTemplate() {
  const csv = toCsv(
    ["日期", "类型", "分类", "金额", "备注", "记录时间"],
    [
      ["2026-09-01", "流入", "工资收入", 25000, "9月工资 · 示例行，可删除", "2026-09-01 09:12:30"],
      ["2026-09-05", "流出", "居住", 4000, "房租 · 示例行，可删除", "2026-09-05 20:41:08"],
      ["2026-09-10", "流出", "餐饮", 300, "周末聚餐 · 示例行，可删除", "2026-09-10 21:05:00"],
    ]
  )
  triggerDownload(csv, "现金流模板.csv")
}

function triggerDownload(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
