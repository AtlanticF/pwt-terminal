import {
  CASH_ACCOUNT_CATEGORY,
  DEFAULT_LEDGER_SETTINGS,
  type AccountTxn,
  type AssetAccount,
  type CashFlowRecord,
  type CashFlowType,
  type LedgerSettings,
  type MonthlyCloseRecord,
} from "@/data/types"

export function cashAccounts(accounts: AssetAccount[]): AssetAccount[] {
  const cash = accounts.filter((a) => a.category === CASH_ACCOUNT_CATEGORY)
  return cash.length > 0 ? cash : accounts
}

export function normalizeAccountId(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

export function accountIdOf(record: Pick<CashFlowRecord, "accountId">): string {
  return normalizeAccountId(record.accountId)
}

export function normalizeLedgerSettings(value: unknown): LedgerSettings {
  const raw = value && typeof value === "object" ? (value as Partial<LedgerSettings>) : {}
  return {
    defaultPayAccountId: normalizeAccountId(raw.defaultPayAccountId),
    defaultReceiveAccountId: normalizeAccountId(raw.defaultReceiveAccountId),
  }
}

export function accountNameOf(
  accounts: AssetAccount[],
  accountId: string | undefined
): string {
  const id = normalizeAccountId(accountId)
  if (!id) return ""
  return accounts.find((a) => a.id === id)?.name ?? ""
}

/** 从备注猜资金账户。猜不中返回空字符串，不打断记账。 */
export function inferAccountId(note: string, accounts: AssetAccount[]): string {
  const text = note || ""
  const cash = cashAccounts(accounts)
  if (!text || cash.length === 0) return ""

  if (/余额宝/.test(text)) {
    const hit = cash.find((a) => a.name.includes("余额宝"))
    if (hit) return hit.id
  }

  if (/工行|工商银行|银行卡|尾号\s*\d{4}/.test(text)) {
    const bank = cash.find((a) => /银行/.test(a.name))
    if (bank) return bank.id
  }

  const byName = cash.find((a) => a.name && text.includes(a.name))
  return byName?.id ?? ""
}

export function defaultAccountId(
  type: CashFlowType,
  settings: LedgerSettings = DEFAULT_LEDGER_SETTINGS
): string {
  return type === "inflow"
    ? normalizeAccountId(settings.defaultReceiveAccountId)
    : normalizeAccountId(settings.defaultPayAccountId)
}

/** 新建流水时解析账户：手选 > 备注推断 > 默认账户 > 未指定 */
export function resolveAccountId(input: {
  explicit?: string
  note: string
  type: CashFlowType
  accounts: AssetAccount[]
  settings?: LedgerSettings
}): string {
  const explicit = normalizeAccountId(input.explicit)
  if (explicit) return explicit
  return (
    inferAccountId(input.note, input.accounts) ||
    defaultAccountId(input.type, input.settings)
  )
}

export function unspecifiedCashFlows(records: CashFlowRecord[]): CashFlowRecord[] {
  return records.filter((r) => !accountIdOf(r))
}

export interface NoteAccountPreview {
  record: CashFlowRecord
  accountId: string
}

/** 未指定账户、且备注能认出资金账户的流水。认不出的保持原样。 */
export function previewNoteAccountTags(
  records: CashFlowRecord[],
  accounts: AssetAccount[]
): NoteAccountPreview[] {
  const out: NoteAccountPreview[] = []
  for (const record of records) {
    if (accountIdOf(record)) continue
    const accountId = inferAccountId(record.note, accounts)
    if (!accountId) continue
    out.push({ record, accountId })
  }
  return out
}

export function unspecifiedNet(records: CashFlowRecord[]): {
  count: number
  net: number
} {
  let net = 0
  let count = 0
  for (const r of records) {
    if (accountIdOf(r)) continue
    count += 1
    net += r.type === "inflow" ? r.amount : -r.amount
  }
  return { count, net: Math.round(net * 100) / 100 }
}

function inClosePeriod(month: string, previousMonth: string, currentMonth: string) {
  return month > previousMonth && month <= currentMonth
}

export interface SuggestedCashBalance {
  accountId: string
  previous: number
  suggested: number
  taggedNet: number
  transferNet: number
  bookedNet: number
}

/**
 * 现金账户建议余额 = 上月扎账 + 已标注现金流净额 + 转账净额 + 账户收支净额。
 * 未指定账户的流水不计入，避免建议值看起来像已经算全。
 */
export function suggestCashBalances(input: {
  month: string
  accounts: AssetAccount[]
  closes: MonthlyCloseRecord[]
  cashFlows: CashFlowRecord[]
  accountTxns: AccountTxn[]
}): {
  previousMonth: string
  unspecifiedCount: number
  items: SuggestedCashBalance[]
} {
  const previous = [...input.closes]
    .filter((c) => c.month < input.month)
    .sort((a, b) => (a.month < b.month ? 1 : -1))[0]
  const previousMonth = previous?.month ?? ""
  const prevMap = new Map(
    (previous?.entries ?? []).map((e) => [e.accountId, e.cnyValue])
  )
  const cash = cashAccounts(input.accounts)
  const unspecifiedCount = input.cashFlows.filter((r) => {
    const m = r.month || r.date.slice(0, 7)
    if (previousMonth) return inClosePeriod(m, previousMonth, input.month) && !accountIdOf(r)
    return m === input.month && !accountIdOf(r)
  }).length

  const items = cash.flatMap((acc) => {
    // 上月扎账没有这个账户时，不要用 0 当建议，避免一点就把余额清掉
    if (previous && !prevMap.has(acc.id)) return []
    let taggedNet = 0
    for (const r of input.cashFlows) {
      if (accountIdOf(r) !== acc.id) continue
      const m = r.month || r.date.slice(0, 7)
      const inPeriod = previousMonth
        ? inClosePeriod(m, previousMonth, input.month)
        : m === input.month
      if (!inPeriod) continue
      taggedNet += r.type === "inflow" ? r.amount : -r.amount
    }

    let transferNet = 0
    let bookedNet = 0
    for (const txn of input.accountTxns) {
      const inPeriod = previousMonth
        ? inClosePeriod(txn.month, previousMonth, input.month)
        : txn.month === input.month
      if (!inPeriod) continue
      if (txn.kind === "income" && txn.accountId === acc.id) bookedNet += txn.amount
      else if (txn.kind === "expense" && txn.accountId === acc.id) bookedNet -= txn.amount
      else if (txn.kind === "transfer") {
        if (txn.accountId === acc.id) transferNet -= txn.amount
        if (txn.counterAccountId === acc.id) transferNet += txn.amount
      }
    }

    const previousValue = prevMap.get(acc.id) ?? 0
    const suggested =
      Math.round((previousValue + taggedNet + transferNet + bookedNet) * 100) / 100
    return {
      accountId: acc.id,
      previous: previousValue,
      suggested,
      taggedNet: Math.round(taggedNet * 100) / 100,
      transferNet: Math.round(transferNet * 100) / 100,
      bookedNet: Math.round(bookedNet * 100) / 100,
    }
  })

  return { previousMonth, unspecifiedCount, items }
}

/** 账单付款方式 → 自己的现金账户 */
export function matchAccountByChannel(
  channel: string,
  accounts: AssetAccount[]
): string {
  const text = (channel || "").trim()
  if (!text) return ""
  const inferred = inferAccountId(text, accounts)
  if (inferred) return inferred
  const cash = cashAccounts(accounts)
  const hit = cash.find((a) => text.includes(a.name) || a.name.includes(text))
  return hit?.id ?? ""
}
