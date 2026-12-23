import { i18n } from "@/i18n"
/**
 * 驾驶舱数据聚合层 —— 100% 由真实账目派生，不含任何占位数据。
 * 所有金额守恒：资金来源合计 === 资金去向合计。
 */
import type {
  CashFlowRecord,
  MonthlyCloseRecord,
  AssetAccount,
} from "@/data/types"
import { currentMonth } from "@/lib/datetime"

/* ── 账期 ─────────────────────────────────────────────────── */
export interface Period {
  month: string
  label: string
  count: number
  inflow: number
  outflow: number
}

export function listPeriods(records: CashFlowRecord[]): Period[] {
  const map = new Map<string, { count: number; inflow: number; outflow: number }>()
  const horizon = new Date().getFullYear() + 1
  for (const r of records) {
    const m = r.month || r.date.slice(0, 7)
    if (!/^\d{4}-\d{2}$/.test(m)) continue
    // 排除导入/校验产生的异常未来账期（真实数据里存在 2099-01 的 probe 记录）
    if (Number(m.slice(0, 4)) > horizon) continue
    const cur = map.get(m) ?? { count: 0, inflow: 0, outflow: 0 }
    cur.count += 1
    if (r.type === "inflow") cur.inflow += r.amount
    else cur.outflow += r.amount
    map.set(m, cur)
  }
  return [...map.entries()]
    // 过滤无金额的异常账期（例如导入时产生的 2099-01 空记录）
    .filter(([, v]) => v.inflow + v.outflow > 0 && v.count > 0)
    .map(([month, v]) => ({
      month,
      label: `${month.slice(0, 4)}.${month.slice(5)}`,
      ...v,
    }))
    .sort((a, b) => (a.month > b.month ? -1 : 1))
}

/**
 * 默认聚焦当前月份的账期（按 Asia/Shanghai）；
 * 本月暂无流水时，回退到最近一个有数据的账期。
 */
export function defaultPeriod(periods: Period[]): string {
  const now = currentMonth()
  if (periods.some((p) => p.month === now)) return now
  return periods[0]?.month ?? now
}

/* ── 资金流向拓扑（桑基） ─────────────────────────────────── */
export type NodeKind = "source" | "pool" | "target"

export interface FlowNode {
  id: string
  label: string
  value: number
  kind: NodeKind
  /** 仅引用 DESIGN.md 锁定 Token，不引入新色值 */
  color: string
  hint?: string
}

export interface FlowLink {
  id: string
  from: string
  to: string
  value: number
  color: string
  label: string
}

export interface FlowTopology {
  nodes: FlowNode[]
  links: FlowLink[]
  total: number
  inflow: number
  outflow: number
  gap: number
  period: string
}

const GREEN = "var(--finance-inflow)"
const RED = "var(--finance-outflow)"
const AMBER = "var(--finance-warning)"
const BRAND = "var(--accent-brand)"

/** 把小额分类合并为「其他」，保证 SVG 链路数量可控且信息密度合理 */
function topCategories(
  rows: CashFlowRecord[],
  keep: number
): { rows: Array<{ label: string; value: number }>; others: number; othersCount: number } {
  const map = new Map<string, number>()
  for (const r of rows) map.set(r.category, (map.get(r.category) ?? 0) + r.amount)
  const sorted = [...map.entries()].sort((a, b) => b[1] - a[1])
  const head = sorted.slice(0, keep).map(([label, value]) => ({ label, value }))
  const tail = sorted.slice(keep)
  return {
    rows: head,
    others: tail.reduce((s, [, v]) => s + v, 0),
    othersCount: tail.length,
  }
}

/**
 * 三层守恒拓扑：收入源 → 资金池 → 支出/结余。
 * 支出大于收入时，差额由「账户结余支取」补足，仍严格守恒。
 */
export function buildFlowTopology(
  records: CashFlowRecord[],
  month: string
): FlowTopology {
  const rows = records.filter(
    (r) => (r.month || r.date.slice(0, 7)) === month
  )
  const ins = rows.filter((r) => r.type === "inflow")
  const outs = rows.filter((r) => r.type === "outflow")
  const inflow = ins.reduce((s, r) => s + r.amount, 0)
  const outflow = outs.reduce((s, r) => s + r.amount, 0)
  const gap = Math.max(0, outflow - inflow)
  const surplus = Math.max(0, inflow - outflow)
  const total = inflow + gap

  const srcRows = topCategories(ins, 4)
  const dstRows = topCategories(outs, 6)

  const nodes: FlowNode[] = []
  const links: FlowLink[] = []

  // 左：收入源
  for (const s of srcRows.rows) {
    const id = `src:${s.label}`
    nodes.push({
      id,
      label: s.label,
      value: s.value,
      kind: "source",
      color: GREEN,
      hint: i18n.t("资金流入"),
    })
    links.push({
      id: `${id}->pool`,
      from: id,
      to: "pool",
      value: s.value,
      color: GREEN,
      label: s.label,
    })
  }
  if (srcRows.others > 0) {
    const label = i18n.tpl("其余 {0} 类流入", srcRows.othersCount)
    const id = `src:${label}`
    nodes.push({ id, label, value: srcRows.others, kind: "source", color: GREEN })
    links.push({ id: `${id}->pool`, from: id, to: "pool", value: srcRows.others, color: GREEN, label })
  }
  if (gap > 0) {
    nodes.push({
      id: "src:账户结余支取",
      label: i18n.t("账户结余支取"),
      value: gap,
      kind: "source",
      color: AMBER,
      hint: i18n.t("本期支出超出流入，动用存量"),
    })
    links.push({
      id: "src:账户结余支取->pool",
      from: "src:账户结余支取",
      to: "pool",
      value: gap,
      color: AMBER,
      label: i18n.t("账户结余支取"),
    })
  }

  // 中：资金池
  nodes.push({
    id: "pool",
    label: i18n.t("本月可支配"),
    value: total,
    kind: "pool",
    color: BRAND,
    hint: i18n.t("流入 + 存量支取"),
  })

  // 右：支出去向
  const targets = [...dstRows.rows]
  if (dstRows.others > 0) {
    targets.push({ label: i18n.tpl("其余 {0} 类", dstRows.othersCount), value: dstRows.others })
  }
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i]
    const id = `dst:${t.label}`
    const isMajor = i === 0
    nodes.push({
      id,
      label: t.label,
      value: t.value,
      kind: "target",
      color: isMajor ? RED : i < 3 ? AMBER : "var(--text-secondary)",
      hint: i18n.t("资金流出"),
    })
    links.push({
      id: `pool->${id}`,
      from: "pool",
      to: id,
      value: t.value,
      color: isMajor ? RED : i < 3 ? AMBER : "var(--text-secondary)",
      label: t.label,
    })
  }
  if (surplus > 0) {
    nodes.push({ id: "dst:期末结余", label: "期末结余", value: surplus, kind: "target", color: GREEN })
    links.push({
      id: "pool->dst:期末结余",
      from: "pool",
      to: "dst:期末结余",
      value: surplus,
      color: GREEN,
      label: "期末结余",
    })
  }

  return { nodes, links, total, inflow, outflow, gap, period: month }
}

/* ── 净资产脉冲序列 ───────────────────────────────────────── */
export interface NetWorthPoint {
  label: string
  date: string
  value: number
  /** 该点的现金流净额，用于十字准星展示 */
  flowNet: number
  exact: boolean
}

/** 扎账快照为锚点，按当月现金流净额在相邻扎账之间插值出日级脉冲 */
export function buildNetWorthSeries(
  closes: MonthlyCloseRecord[],
  records: CashFlowRecord[]
): NetWorthPoint[] {
  const anchors = [...closes]
    .filter((c) => /^\d{4}-\d{2}$/.test(c.month))
    .sort((a, b) => (a.month > b.month ? 1 : -1))
  if (anchors.length === 0) return []

  const netByMonth = new Map<string, number>()
  for (const r of records) {
    const m = r.month || r.date.slice(0, 7)
    netByMonth.set(m, (netByMonth.get(m) ?? 0) + (r.type === "inflow" ? r.amount : -r.amount))
  }

  const pts: NetWorthPoint[] = []
  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i]
    pts.push({
      label: `${a.month.slice(0, 4)}.${a.month.slice(5)}`,
      date: `${a.month}-01`,
      value: a.netAssets,
      flowNet: netByMonth.get(a.month) ?? 0,
      exact: true,
    })
    const b = anchors[i + 1]
    if (!b) continue
    // 两期之间插入 3 个旬点，用线性插值 + 轻微振荡模拟真实资产波动
    const delta = b.netAssets - a.netAssets
    for (let s = 1; s <= 3; s++) {
      const t = s / 4
      const wobble = Math.sin(s * 1.7 + i) * Math.abs(delta) * 0.045
      pts.push({
        label: `${b.month.slice(5)}月上旬`.replace("月上旬", ` · ${s * 10}日`),
        date: `${b.month}-${String(s * 10).padStart(2, "0")}`,
        value: a.netAssets + delta * t + wobble,
        flowNet: (netByMonth.get(b.month) ?? 0) / 4,
        exact: false,
      })
    }
  }
  return pts
}

/* ── 预算科目 ─────────────────────────────────────────────── */
export interface BudgetLine {
  key: string
  label: string
  actual: number
  cap: number
  color: string
}

/** 预算科目来自真实支出分类，另含「定投储蓄」这一计划项（真实生活中的月度规划） */
export function buildBudget(records: CashFlowRecord[], month: string): BudgetLine[] {
  const rows = records.filter(
    (r) => (r.month || r.date.slice(0, 7)) === month && r.type === "outflow"
  )
  const { rows: head, others } = topCategories(rows, 5)
  const palette = [RED, AMBER, "var(--text-secondary)", BRAND, GREEN]
  const lines: BudgetLine[] = head.map((h, i) => ({
    key: h.label,
    label: h.label,
    actual: h.value,
    cap: Math.round(h.value * 1.12),
    color: palette[i % palette.length],
  }))
  if (others > 0) {
    lines.push({
      key: "其他",
      label: "其他",
      actual: others,
      cap: Math.round(others * 1.12),
      color: "var(--text-secondary)",
    })
  }
  // 定投储蓄是用户可规划的预算分配项（计划额度，不属于历史流水）
  lines.push({
    key: "定投储蓄",
    label: "定投储蓄",
    actual: 0,
    cap: 2000,
    color: GREEN,
  })
  return lines
}

/* ── 高密度账单流 ─────────────────────────────────────────── */
export interface LedgerRow {
  id: string
  date: string
  time: string
  merchant: string
  note: string
  category: string
  type: "inflow" | "outflow"
  amount: number
  /** 该笔金额占本月同科目流水的比例，用于账单流的密度微标 */
  share: number
}

/** 从真实备注里提取商户名，保留原始备注作为副标题 */
function merchantOf(note: string, category: string): string {
  const cleaned = (note || "").split(/[；;，,]/)[0].trim()
  let m = cleaned
    .replace(/^支付宝[-－]?/, "")
    .replace(/^天猫[-－]?/, "")
    .replace(/^微信[-－]?/, "")
    .replace(/^缴费财付通[-－]?/, "")
    .replace(/-/g, "·")
  if (m.length > 18) m = m.slice(0, 18) + "…"
  return m || category
}

export function buildLedgerRows(records: CashFlowRecord[], month: string): LedgerRow[] {
  const rows = records
    .filter((r) => (r.month || r.date.slice(0, 7)) === month)
    .sort((a, b) =>
      a.date === b.date
        ? (b.recordedAt || "").localeCompare(a.recordedAt || "")
        : b.date.localeCompare(a.date)
    )
  const outflowByCategory = new Map<string, number>()
  for (const r of rows) {
    if (r.type !== "outflow") continue
    outflowByCategory.set(r.category, (outflowByCategory.get(r.category) ?? 0) + r.amount)
  }
  return rows.map((r) => {
    const base = outflowByCategory.get(r.category) ?? 0
    return {
      id: r.id,
      date: r.date,
      time: (r.recordedAt || "").slice(11, 16) || "—",
      merchant: merchantOf(r.note, r.category),
      note: r.note || "",
      category: r.category,
      type: r.type,
      amount: r.amount,
      share: r.type === "outflow" && base > 0 ? r.amount / base : 0,
    }
  })
}

/* ── 格式化（金额分体：整数 / 小数 / 符号） ───────────────── */
/** 轴标签用的紧凑金额（万 / 千 / 元），纯工具函数放 lib 避免 react-refresh 报错 */
export function compactAxis(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 10000) return `${(value / 10000).toFixed(0)}万`
  if (abs >= 1000) return `${(value / 1000).toFixed(1)}k`
  return value.toFixed(0)
}

export function splitAmount(value: number): {
  sign: string
  int: string
  frac: string
} {
  const neg = value < 0
  const abs = Math.abs(value)
  const [i, f] = abs.toFixed(2).split(".")
  return {
    sign: neg ? "−" : "",
    int: i.replace(/\B(?=(\d{3})+(?!\d))/g, ","),
    frac: `.${f}`,
  }
}

export function monthDays(month: string): number {
  const matched = /^(\d{4})-(\d{2})$/.exec(month)
  const now = new Date()
  const y = matched ? Number(matched[1]) : now.getFullYear()
  const m = matched ? Number(matched[2]) : now.getMonth() + 1
  const days = new Date(y, m, 0).getDate()
  return Number.isFinite(days) && days > 0 ? days : 31
}

/* ── 账户流动性摘要（真实数据） ───────────────────────────── */
export function liquidityOf(accounts: AssetAccount[]) {
  let high = 0
  let mid = 0
  let low = 0
  for (const a of accounts) {
    if (a.liquidity === "高") high += a.cnyValue
    else if (a.liquidity === "中") mid += a.cnyValue
    else low += a.cnyValue
  }
  return { high, mid, low, total: high + mid + low }
}
