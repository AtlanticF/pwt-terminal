import { i18n } from "@/i18n"
// 前端 → 本地数据引擎的 API 封装（容器内路径，由 buildApiUrl 拼接完整地址）
import { buildApiUrl } from "@/lib/api-config"
import type {
  AiConfig,
  AiTestResult,
  AnalysisProgress,
  MonthAnalysis,
} from "@/data/analysis"
import type {
  AccountTxn,
  AssetAccount,
  CashFlowCategories,
  CashFlowType,
  ReconcileRecord,
  CashFlowRecord,
  FamilyDebt,
  FamilyPayment,
  FriendReceivable,
  LedgerSettings,
  LiabilityRecord,
  MonthlyCloseRecord,
} from "@/data/types"

export interface FinanceState {
  accounts: AssetAccount[]
  liabilities: LiabilityRecord[]
  monthlyClose: MonthlyCloseRecord[]
  familyPayments: FamilyPayment[]
  friendReceivables: FriendReceivable[]
  familyDebts: FamilyDebt[]
  cashFlows: CashFlowRecord[]
  accountTxns: AccountTxn[]
  reconciles: ReconcileRecord[]
  ledgerSettings?: LedgerSettings
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(buildApiUrl(url), {
    headers: { "Content-Type": "application/json" },
    ...options,
  })
  if (!res.ok) {
    if (res.status === 500) {
      const body = await res.json().catch(() => null)
      if (body?.code === "LEDGER_UNREADABLE") {
        throw new Error(i18n.t("无法读取数据目录里的 db.json，已暂停读写以保护原文件。请修复该文件，或用 backups 目录里的备份替换它，然后刷新页面。"))
      }
    }
    throw new Error(i18n.tpl("请求失败（{0}）", res.status))
  }
  return res.json() as Promise<T>
}

export async function fetchState(): Promise<FinanceState> {
  return request<FinanceState>("/api/state")
}

// —— 现金流分类（可自定义）——

export async function fetchCashFlowCategories(): Promise<CashFlowCategories> {
  return request<CashFlowCategories>("/api/cash-flow-categories")
}

export interface CategoryRename {
  type: CashFlowType
  from: string
  to: string
}

/** 保存自定义分类；rename 会把历史流水里的旧分类名一并改成新名字（重命名 / 删除转移） */
export async function saveCashFlowCategories(payload: {
  inflow: string[]
  outflow: string[]
  rename?: CategoryRename
}): Promise<CashFlowCategories & { renamed?: number }> {
  return request<CashFlowCategories & { renamed?: number }>(
    "/api/cash-flow-categories",
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  )
}

export async function fetchLedgerSettings(): Promise<LedgerSettings> {
  return request<LedgerSettings>("/api/ledger-settings")
}

export async function saveLedgerSettings(
  settings: LedgerSettings
): Promise<LedgerSettings> {
  return request<LedgerSettings>("/api/ledger-settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  })
}

/** 恢复内置默认分类 */
export async function resetCashFlowCategories(): Promise<CashFlowCategories> {
  return request<CashFlowCategories>("/api/cash-flow-categories", {
    method: "DELETE",
  })
}

export async function createAccount(account: AssetAccount): Promise<AssetAccount> {
  return request<AssetAccount>("/api/accounts", {
    method: "POST",
    body: JSON.stringify(account),
  })
}

export async function updateAccount(account: AssetAccount): Promise<AssetAccount> {
  return request<AssetAccount>(`/api/accounts/${encodeURIComponent(account.id)}`, {
    method: "PUT",
    body: JSON.stringify(account),
  })
}

export async function deleteAccount(id: string): Promise<void> {
  await request(`/api/accounts/${encodeURIComponent(id)}`, { method: "DELETE" })
}

export async function createLiability(
  liability: LiabilityRecord
): Promise<LiabilityRecord> {
  return request<LiabilityRecord>("/api/liabilities", {
    method: "POST",
    body: JSON.stringify(liability),
  })
}

export async function updateLiability(
  liability: LiabilityRecord
): Promise<LiabilityRecord> {
  return request<LiabilityRecord>(`/api/liabilities/${encodeURIComponent(liability.id)}`, {
    method: "PUT",
    body: JSON.stringify(liability),
  })
}

export async function deleteLiability(id: string): Promise<void> {
  await request(`/api/liabilities/${encodeURIComponent(id)}`, { method: "DELETE" })
}

export async function createMonthlyClose(
  record: MonthlyCloseRecord
): Promise<MonthlyCloseRecord> {
  return request<MonthlyCloseRecord>("/api/monthly-close", {
    method: "POST",
    body: JSON.stringify(record),
  })
}

export async function deleteMonthlyClose(month: string): Promise<void> {
  await request(`/api/monthly-close/${encodeURIComponent(month)}`, {
    method: "DELETE",
  })
}

export async function createFamilyPayment(
  payment: FamilyPayment
): Promise<FamilyPayment> {
  return request<FamilyPayment>("/api/family-payments", {
    method: "POST",
    body: JSON.stringify(payment),
  })
}

export async function deleteFamilyPayment(id: string): Promise<void> {
  await request(`/api/family-payments/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
}

export async function createFriendReceivable(
  record: FriendReceivable
): Promise<FriendReceivable> {
  return request<FriendReceivable>("/api/friend-receivables", {
    method: "POST",
    body: JSON.stringify(record),
  })
}

export async function updateFriendReceivable(
  record: FriendReceivable
): Promise<FriendReceivable> {
  return request<FriendReceivable>(
    `/api/friend-receivables/${encodeURIComponent(record.id)}`,
    {
      method: "PUT",
      body: JSON.stringify(record),
    }
  )
}

export async function deleteFriendReceivable(id: string): Promise<void> {
  await request(`/api/friend-receivables/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
}

export async function createFamilyDebt(debt: FamilyDebt): Promise<FamilyDebt> {
  return request<FamilyDebt>("/api/family-debts", {
    method: "POST",
    body: JSON.stringify(debt),
  })
}

export async function updateFamilyDebt(debt: FamilyDebt): Promise<FamilyDebt> {
  return request<FamilyDebt>(
    `/api/family-debts/${encodeURIComponent(debt.id)}`,
    {
      method: "PUT",
      body: JSON.stringify(debt),
    }
  )
}

export async function deleteFamilyDebt(id: string): Promise<void> {
  await request(`/api/family-debts/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
}

export async function createCashFlow(record: CashFlowRecord): Promise<CashFlowRecord> {
  return request<CashFlowRecord>("/api/cash-flows", {
    method: "POST",
    body: JSON.stringify(record),
  })
}

export async function updateCashFlow(record: CashFlowRecord): Promise<CashFlowRecord> {
  return request<CashFlowRecord>(
    `/api/cash-flows/${encodeURIComponent(record.id)}`,
    {
      method: "PUT",
      body: JSON.stringify(record),
    }
  )
}

export async function deleteCashFlow(id: string): Promise<void> {
  await request(`/api/cash-flows/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
}

export interface SplitPart {
  category: string
  amount: number
  note: string
}

export interface SplitResult {
  replaced: string
  parts: CashFlowRecord[]
  total: number
}

/** 把一笔流水拆成多笔（合计必须等于原金额），后端原子替换 */
export async function splitCashFlow(
  id: string,
  parts: SplitPart[]
): Promise<SplitResult> {
  return request<SplitResult>(
    `/api/cash-flows/${encodeURIComponent(id)}/split`,
    { method: "POST", body: JSON.stringify({ parts }) }
  )
}

export interface TagAccountsResult {
  updated: number
  skipped: number
}

/** 按确认清单给未指定流水补账户；已标注的记录会被跳过 */
export async function tagCashFlowAccounts(
  items: Array<{ id: string; accountId: string }>
): Promise<TagAccountsResult> {
  return request<TagAccountsResult>("/api/cash-flows/tag-accounts", {
    method: "POST",
    body: JSON.stringify({ items }),
  })
}

export async function createAccountTxn(record: AccountTxn): Promise<AccountTxn> {
  return request<AccountTxn>("/api/account-txns", {
    method: "POST",
    body: JSON.stringify(record),
  })
}

export async function updateAccountTxn(record: AccountTxn): Promise<AccountTxn> {
  return request<AccountTxn>(
    `/api/account-txns/${encodeURIComponent(record.id)}`,
    {
      method: "PUT",
      body: JSON.stringify(record),
    }
  )
}

export async function deleteAccountTxn(id: string): Promise<void> {
  await request(`/api/account-txns/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
}

export async function saveReconcile(record: ReconcileRecord): Promise<ReconcileRecord> {
  return request<ReconcileRecord>("/api/reconcile", {
    method: "POST",
    body: JSON.stringify(record),
  })
}

// —— 月度现金流分析 ——

export async function fetchAiConfig(): Promise<AiConfig> {
  return request<AiConfig>("/api/analysis/config")
}

/** 保存接入配置；apiKey 传空表示沿用已有的 Key */
export async function saveAiConfig(payload: {
  baseUrl: string
  apiKey: string
  model: string
  timeoutMs?: number
}): Promise<AiConfig> {
  return request<AiConfig>("/api/analysis/config", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

/** 连通性测试：发一条 hello，看对方能否回话 */
export async function testAiConnection(payload: {
  baseUrl: string
  apiKey: string
  model: string
}): Promise<AiTestResult> {
  return request<AiTestResult>("/api/analysis/test", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

/** 读取已保存的分析结果；该月还没分析过返回 null。
 *  走列表接口查月份，避免对「尚无分析结果」的月份发起必然 404 的单月探测。 */
export async function fetchMonthAnalysis(
  month: string
): Promise<MonthAnalysis | null> {
  const list = await request<MonthAnalysis[]>("/api/analysis")
  return list.find((a) => a.month === month) ?? null
}

/** 触发一次分析；force = true 时忽略已有结果重新分析 */
export async function runMonthAnalysis(
  month: string,
  force = false
): Promise<MonthAnalysis> {
  return request<MonthAnalysis>(`/api/analysis/${encodeURIComponent(month)}`, {
    method: "POST",
    body: JSON.stringify({ force }),
  })
}

/** 进度流失败但不该重试的标记（业务错误，重试只会再花一次钱） */
export class AnalysisFailedError extends Error {}

/**
 * 走 SSE 边分析边收进度。连接类中断会抛出普通 Error，
 * 让调用方回退到同步 POST；业务失败抛 AnalysisFailedError。
 */
export function streamMonthAnalysis(
  month: string,
  force: boolean,
  onProgress: (progress: AnalysisProgress) => void
): Promise<MonthAnalysis> {
  return new Promise<MonthAnalysis>((resolve, reject) => {
    const source = new EventSource(
      buildApiUrl(
        `/api/analysis/${encodeURIComponent(month)}/stream?force=${force ? "1" : "0"}`
      )
    )
    let settled = false
    const done = (fn: () => void) => {
      if (settled) return
      settled = true
      source.close()
      fn()
    }

    source.addEventListener("progress", (event) => {
      try {
        onProgress(JSON.parse((event as MessageEvent<string>).data))
      } catch {
        // 进度解析失败不影响主流程
      }
    })
    source.addEventListener("result", (event) => {
      try {
        const data = JSON.parse((event as MessageEvent<string>).data) as MonthAnalysis
        done(() => resolve(data))
      } catch {
        done(() => reject(new AnalysisFailedError(i18n.t("分析结果解析失败"))))
      }
    })
    source.addEventListener("fail", (event) => {
      let message = i18n.t("分析失败")
      try {
        message = JSON.parse((event as MessageEvent<string>).data)?.error ?? message
      } catch {
        // 保留默认文案
      }
      done(() => reject(new AnalysisFailedError(message)))
    })
    source.onerror = () => {
      done(() => reject(new Error(i18n.t("进度流中断"))))
    }
  })
}

/** 带进度地跑分析；SSE 不可用时自动回退到同步 POST */
export async function runMonthAnalysisWithProgress(
  month: string,
  force: boolean,
  onProgress: (progress: AnalysisProgress) => void
): Promise<MonthAnalysis> {
  try {
    return await streamMonthAnalysis(month, force, onProgress)
  } catch (err) {
    if (err instanceof AnalysisFailedError) throw err
    onProgress({
      phase: "classify",
      done: 0,
      total: 1,
      message: i18n.t("进度流不可用，改为一次性分析"),
      ratio: 0.1,
    })
    return runMonthAnalysis(month, force)
  }
}

export async function deleteMonthAnalysis(month: string): Promise<void> {
  await request(`/api/analysis/${encodeURIComponent(month)}`, {
    method: "DELETE",
  })
}

export interface ImportResult {
  imported: { accounts: number; liabilities: number; cashFlows: number }
  skipped: { accounts: number; liabilities: number; cashFlows: number }
}

export async function importRecords(payload: {
  accounts: AssetAccount[]
  liabilities: LiabilityRecord[]
  cashFlows: CashFlowRecord[]
}): Promise<ImportResult> {
  return request<ImportResult>("/api/import", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}
