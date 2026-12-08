import type {
  AccountTxn,
  AssetAccount,
  CashFlowRecord,
  MonthlyCloseEntry,
  MonthlyCloseRecord,
  ReconcileRecord,
  ReconcileReason,
} from "@/data/types"

/** 差额绝对值小于这个数（元）就视为对齐，避免分位抖动。 */
export const RECONCILE_TOLERANCE = 1

/** 这些类别按市值记账。月末扎账差额扣掉已记收支和转账后，视为自动估值变动。 */
export const VALUATION_CATEGORIES = new Set([
  "基金",
  "股票",
  "加密货币",
  "债券",
  "房产",
])

const PLACEHOLDER_CATEGORY = new Set(["", "asset"])

export type GapKind = "matched" | "short" | "over"

export interface ValuationItem {
  accountId: string
  name: string
  category: string
  previous: number
  current: number
  closeDelta: number
  bookedNet: number
  transferNet: number
  /** closeDelta − bookedNet − transferNet */
  valuation: number
}

export interface ReconcileMonth {
  month: string
  previousMonth: string
  previousNet: number
  currentNet: number
  /** 本月扎账净资产 − 上月扎账净资产 */
  netAssetDelta: number
  cashIn: number
  cashOut: number
  /** 流入 − 流出 */
  cashNet: number
  accountIn: number
  accountOut: number
  /** 收入 − 支出。转账不计入 */
  accountNet: number
  transferTotal: number
  /**
   * 计入等式的自动估值变动。
   * 已对平的月份若只剩账户残差，不拉进等式，以免拆开原本对齐的账。
   */
  autoValuation: number
  /** 各投资账户估值明细（含未拉进等式的残差） */
  valuationItems: ValuationItem[]
  /** 明细合计，可能与 autoValuation 不同（见 valuationApplied） */
  valuationTotal: number
  /** 是否把 valuationTotal 计入了等式 */
  valuationApplied: boolean
  /** 计入等式的对账调整（历史「估值变动」填平会被置 0） */
  adjustment: number
  reason: ReconcileReason
  /** 账上保存的调整金额，可能已被自动估值取代 */
  storedAdjustment: number
  storedReason: ReconcileReason
  /** 被自动估值取代、不再计入等式的历史「估值变动」填平 */
  supersededValuationAdjustment: number
  /** 现金流净额 + 账户收支净额 + 估值变动 + 对账调整 */
  explained: number
  /** 环比净资产 − 已解释。负 = 少了，正 = 多了。此即待确认 */
  gap: number
  kind: GapKind
  status: ReconcileRecord["status"]
  note: string
}

export function gapKind(gap: number): GapKind {
  if (Math.abs(gap) < RECONCILE_TOLERANCE) return "matched"
  return gap < 0 ? "short" : "over"
}

/** 还没对平，或已标记但对不上，或仍待查 / 未确认 —— 侧栏红点与待办口径 */
export function needsReconcileAttention(
  row: Pick<ReconcileMonth, "status" | "kind">
) {
  return !(row.status === "matched" && row.kind === "matched")
}

function inPeriod(month: string, previousMonth: string, currentMonth: string) {
  return month > previousMonth && month <= currentMonth
}

function money(value: number) {
  return Math.round(value * 100) / 100
}

function isRealCategory(category: string | undefined) {
  return Boolean(category && !PLACEHOLDER_CATEGORY.has(category))
}

export function isValuationCategory(category: string) {
  return VALUATION_CATEGORIES.has(category)
}

/**
 * 把这笔调整设成当前待确认差额，等式就会对齐。
 * 估值变动已经自动拆出，这里只填剩余待确认。
 */
export function plugAdjustment(
  row: Pick<ReconcileMonth, "netAssetDelta" | "cashNet" | "accountNet" | "autoValuation">
) {
  return money(row.netAssetDelta - row.cashNet - row.accountNet - row.autoValuation)
}

function buildCategoryIndex(
  closes: MonthlyCloseRecord[],
  accounts: AssetAccount[]
) {
  const categories = new Map<string, string>()
  const names = new Map<string, string>()
  for (const close of closes) {
    for (const entry of close.entries) {
      if (isRealCategory(entry.category) && !categories.has(entry.accountId)) {
        categories.set(entry.accountId, entry.category)
      }
      if (entry.name && !names.has(entry.accountId)) {
        names.set(entry.accountId, entry.name)
      }
    }
  }
  for (const account of accounts) {
    if (isRealCategory(account.category)) {
      categories.set(account.id, account.category)
    }
    if (account.name) names.set(account.id, account.name)
  }
  return { categories, names }
}

function entryMap(entries: MonthlyCloseEntry[]) {
  return new Map(entries.map((entry) => [entry.accountId, entry]))
}

function buildValuationItems(
  previous: MonthlyCloseRecord,
  current: MonthlyCloseRecord,
  accountTxns: AccountTxn[],
  categoryIndex: ReturnType<typeof buildCategoryIndex>
): ValuationItem[] {
  const prevEntries = entryMap(previous.entries)
  const currEntries = entryMap(current.entries)
  const flows = new Map<string, { bookedNet: number; transferNet: number }>()

  const bump = (id: string) => {
    let row = flows.get(id)
    if (!row) {
      row = { bookedNet: 0, transferNet: 0 }
      flows.set(id, row)
    }
    return row
  }

  for (const txn of accountTxns) {
    if (!inPeriod(txn.month, previous.month, current.month)) continue
    if (txn.kind === "income") bump(txn.accountId).bookedNet += txn.amount
    else if (txn.kind === "expense") bump(txn.accountId).bookedNet -= txn.amount
    else {
      bump(txn.accountId).transferNet -= txn.amount
      if (txn.counterAccountId) bump(txn.counterAccountId).transferNet += txn.amount
    }
  }

  const ids = new Set<string>([
    ...prevEntries.keys(),
    ...currEntries.keys(),
    ...flows.keys(),
  ])

  const items: ValuationItem[] = []
  for (const accountId of ids) {
    const prev = prevEntries.get(accountId)
    const curr = currEntries.get(accountId)
    const snapshotCategory = isRealCategory(curr?.category)
      ? curr!.category
      : isRealCategory(prev?.category)
        ? prev!.category
        : ""
    const category = categoryIndex.categories.get(accountId) || snapshotCategory
    if (!isValuationCategory(category)) continue

    const previousValue = prev?.cnyValue ?? 0
    const currentValue = curr?.cnyValue ?? 0
    const closeDelta = money(currentValue - previousValue)
    const flow = flows.get(accountId)
    const bookedNet = money(flow?.bookedNet ?? 0)
    const transferNet = money(flow?.transferNet ?? 0)
    const valuation = money(closeDelta - bookedNet - transferNet)
    if (!prev && !curr && bookedNet === 0 && transferNet === 0) continue

    items.push({
      accountId,
      name: curr?.name || prev?.name || categoryIndex.names.get(accountId) || accountId,
      category,
      previous: previousValue,
      current: currentValue,
      closeDelta,
      bookedNet,
      transferNet,
      valuation,
    })
  }

  items.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"))
  return items
}

export function buildReconcileMonths(
  closes: MonthlyCloseRecord[],
  cashFlows: CashFlowRecord[],
  accountTxns: AccountTxn[],
  marks: ReconcileRecord[],
  accounts: AssetAccount[] = []
): ReconcileMonth[] {
  const sorted = [...closes].sort((a, b) => (a.month > b.month ? 1 : -1))
  const markByMonth = new Map(marks.map((m) => [m.month, m]))
  const categoryIndex = buildCategoryIndex(sorted, accounts)
  const rows: ReconcileMonth[] = []

  for (let i = 1; i < sorted.length; i++) {
    const previous = sorted[i - 1]
    const current = sorted[i]
    const mark = markByMonth.get(current.month)

    let cashIn = 0
    let cashOut = 0
    for (const row of cashFlows) {
      if (!inPeriod(row.month, previous.month, current.month)) continue
      if (row.type === "inflow") cashIn += row.amount
      else cashOut += row.amount
    }

    let accountIn = 0
    let accountOut = 0
    let transferTotal = 0
    for (const row of accountTxns) {
      if (!inPeriod(row.month, previous.month, current.month)) continue
      if (row.kind === "income") accountIn += row.amount
      else if (row.kind === "expense") accountOut += row.amount
      else transferTotal += row.amount
    }

    const cashNet = money(cashIn - cashOut)
    const accountNet = money(accountIn - accountOut)
    const netAssetDelta = money(current.netAssets - previous.netAssets)

    const valuationItems = buildValuationItems(
      previous,
      current,
      accountTxns,
      categoryIndex
    )
    const valuationTotal = money(
      valuationItems.reduce((sum, item) => sum + item.valuation, 0)
    )

    const storedAdjustment = money(mark?.adjustment ?? 0)
    const storedReason: ReconcileReason = mark?.reason ?? ""
    // 历史把整段差额填成「估值变动」的，改为自动拆出，不再计入等式
    const supersededValuationAdjustment =
      storedReason === "valuation" ? storedAdjustment : 0
    const adjustment = storedReason === "valuation" ? 0 : storedAdjustment
    const reason: ReconcileReason = storedReason === "valuation" ? "" : storedReason

    const rawGap = money(netAssetDelta - cashNet - accountNet - adjustment)
    // 已对平的月份不把账户残差拉进等式，以免拆开原本对齐的账。
    // 未对齐时按全额计入，不把剩余待确认填进估值来强行轧平。
    const valuationApplied = gapKind(rawGap) !== "matched"
    const autoValuation = valuationApplied ? valuationTotal : 0
    const explained = money(cashNet + accountNet + autoValuation + adjustment)
    const gap = money(netAssetDelta - explained)

    rows.push({
      month: current.month,
      previousMonth: previous.month,
      previousNet: previous.netAssets,
      currentNet: current.netAssets,
      netAssetDelta,
      cashIn,
      cashOut,
      cashNet,
      accountIn,
      accountOut,
      accountNet,
      transferTotal,
      autoValuation,
      valuationItems,
      valuationTotal,
      valuationApplied,
      adjustment,
      reason,
      storedAdjustment,
      storedReason,
      supersededValuationAdjustment,
      explained,
      gap,
      kind: gapKind(gap),
      status: mark?.status ?? "open",
      note: mark?.note ?? "",
    })
  }

  return rows.reverse()
}
