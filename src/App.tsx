import { i18n } from "@/i18n"
import { useEffect, useMemo, useState } from "react"
import { Download, Ellipsis, Plus, Upload } from "lucide-react"
import { toast } from "sonner"

import { AppSidebar } from "@/components/app-sidebar"
import { LocalConnectionGuard } from "@/components/local-connection-guard"
import { LocalServerStatusBadge } from "@/components/local-server-settings"
import { useLocalServerContext } from "@/hooks/useLocalServer"
import {
  AgentOnboardBar,
  AgentOnboardHeaderChip,
  AgentOnboardProvider,
} from "@/components/agent-onboard-pill"
import { OnboardingTour } from "@/components/onboarding-tour"
import { SplitDialog } from "@/components/split-dialog"
import type { SplitResult } from "@/lib/api"
import { PageHeader } from "@/components/page-header"
import { ThemeToggle } from "@/components/theme-toggle"
import { LanguageToggle } from "@/components/language-toggle"
import { useI18n } from "@/i18n"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"

import { WealthCockpit } from "@/components/cockpit/wealth-cockpit"
import { AccountLedger } from "@/components/account-ledger"
import { AccountsTable } from "@/components/accounts-table"
import { LiabilitiesTable } from "@/components/liabilities-table"
import { EntryDialog, type EntryType } from "@/components/entry-dialog"
import { ImportDialog } from "@/components/import-dialog"
import { MonthlyClose } from "@/components/monthly-close"
import { Reconcile } from "@/components/reconcile"
import { FamilyRisk } from "@/components/family-risk"
import { FriendReceivables } from "@/components/friend-receivables"
import { CashFlow } from "@/components/cash-flow"
import { RiskAnalysis } from "@/components/risk-analysis"

import { localizedNavItem, type ViewKey } from "@/config/navigation"

import {
  DEFAULT_CASH_FLOW_CATEGORIES,
  DEFAULT_LEDGER_SETTINGS,
  type AccountTxn,
  type AssetAccount,
  type CashFlowCategories,
  type CashFlowRecord,
  type LedgerSettings,
  type FamilyPayment,
  type FriendReceivable,
  type LiabilityRecord,
  type MonthlyCloseRecord,
  type FamilyDebt,
  type ReconcileRecord,
} from "@/data/types"
import { buildReconcileMonths, needsReconcileAttention } from "@/lib/reconcile"
import { computeFamilyRiskWarnings } from "@/lib/family-risk"
import {
  computeConcentration,
  computeRiskWarnings,
  riskTotalAssets,
} from "@/lib/risk"
import { RiskAlertIndicator } from "@/components/risk-alert-indicator"
import { useWelcome } from "@/hooks/use-welcome"
import { currentMonth, todayDate } from "@/lib/datetime"
import { latestAccountSnapshots } from "@/lib/snapshots"
import {
  createAccount,
  createAccountTxn,
  createCashFlow,
  createFamilyPayment,
  createFriendReceivable,
  createLiability,
  createMonthlyClose,
  createFamilyDebt,
  deleteAccount,
  deleteAccountTxn,
  deleteCashFlow,
  deleteFamilyPayment,
  deleteFriendReceivable,
  deleteLiability,
  deleteMonthlyClose,
  deleteFamilyDebt,
  fetchCashFlowCategories,
  fetchState,
  saveLedgerSettings,
  importRecords,
  saveReconcile,
  tagCashFlowAccounts,
  updateAccount,
  updateAccountTxn,
  updateCashFlow,
  updateFriendReceivable,
  updateLiability,
  updateFamilyDebt,
} from "@/lib/api"

/** 每个视图的标题、副标题与编辑式眉标编号 */

export function PwtApp() {
const VIEW_META: Record<ViewKey, { description: string; eyebrow: string }> = {
  overview: { description: i18n.t("总资产、总负债、净资产与现金流的整体视图"), eyebrow: "MODULE 01 / OVERVIEW" },
  risk: { description: i18n.t("流动性分层、风险分层与资产集中度预警"), eyebrow: "MODULE 02 / RISK" },
  accounts: { description: i18n.t("账户金额取最后一次扎账快照；期间收支单独记账"), eyebrow: "MODULE 03 / ACCOUNTS" },
  cashflow: { description: i18n.t("日常现金流入 / 流出的流水账"), eyebrow: "MODULE 04 / CASHFLOW" },
  ledger: { description: i18n.t("每月一次，按账户登记期末余额快照"), eyebrow: "MODULE 05 / CLOSING" },
  reconcile: { description: i18n.t("环比净资产是否等于现金流净额加上账户收支净额"), eyebrow: "MODULE 06 / RECONCILE" },
  receivables: { description: i18n.t("朋友欠款的账面原值与可回收评估"), eyebrow: "MODULE 07 / CLAIMS" },
  family: { description: i18n.t("家庭现金流出与由你代还的家庭债务档案"), eyebrow: "MODULE 08 / FAMILY" },
}
  const { locale } = useI18n()
  const { dataDir, reportLedgerSync } = useLocalServerContext()
  const [accounts, setAccounts] = useState<AssetAccount[]>([])
  const [liabilities, setLiabilities] = useState<LiabilityRecord[]>([])
  const [monthlyClose, setMonthlyClose] = useState<MonthlyCloseRecord[]>([])
  const [familyPayments, setFamilyPayments] = useState<FamilyPayment[]>([])
  const [friendReceivables, setFriendReceivables] = useState<FriendReceivable[]>([])
  const [familyDebts, setFamilyDebts] = useState<FamilyDebt[]>([])
  const [cashFlows, setCashFlows] = useState<CashFlowRecord[]>([])
  const [accountTxns, setAccountTxns] = useState<AccountTxn[]>([])
  const [reconciles, setReconciles] = useState<ReconcileRecord[]>([])
  const [cashFlowCategories, setCashFlowCategories] =
    useState<CashFlowCategories>(DEFAULT_CASH_FLOW_CATEGORIES)
  const [ledgerSettings, setLedgerSettings] = useState<LedgerSettings>(
    DEFAULT_LEDGER_SETTINGS
  )
  const [ledgerRequest, setLedgerRequest] = useState<{
    id: string
    accountId: string
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [entryOpen, setEntryOpen] = useState(false)
  const [entryType, setEntryType] = useState<EntryType>("asset")
  const [splitOpen, setSplitOpen] = useState(false)
  const [splitRecord, setSplitRecord] = useState<CashFlowRecord | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [editingAccount, setEditingAccount] = useState<AssetAccount | undefined>()
  const [editingLiability, setEditingLiability] =
    useState<LiabilityRecord | undefined>()
  const [view, setView] = useState<ViewKey>("overview")
  const { tourActive, finish: finishWelcome, reopen: reopenWelcome } = useWelcome()

  useEffect(() => {
    let cancelled = false
    reportLedgerSync("loading")
    fetchCashFlowCategories()
      .then((next) => {
        if (!cancelled) setCashFlowCategories(next)
      })
      .catch((err) => {
        console.error(i18n.t("加载现金流分类失败："), err)
      })
    fetchState()
      .then((state) => {
        if (cancelled) return
        setAccounts(state.accounts)
        setLiabilities(state.liabilities)
        setMonthlyClose(state.monthlyClose)
        setFamilyPayments(state.familyPayments ?? [])
        setFriendReceivables(state.friendReceivables ?? [])
        setFamilyDebts(state.familyDebts ?? [])
        setCashFlows(state.cashFlows ?? [])
        setAccountTxns(state.accountTxns ?? [])
        setReconciles(state.reconciles ?? [])
        setLedgerSettings(state.ledgerSettings ?? DEFAULT_LEDGER_SETTINGS)
        reportLedgerSync("ready")
      })
      .catch((err) => {
        console.error(i18n.t("加载数据失败："), err)
        reportLedgerSync("error")
        toast.error(i18n.t("加载数据失败"), {
          description: err instanceof Error ? err.message : String(err),
        })
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reportLedgerSync])

  // —— 应收债权汇总 ——
  const familyReceivable = useMemo(
    () =>
      familyPayments
        .filter((p) => p.kind === i18n.t("代偿家庭债务"))
        .reduce((sum, p) => sum + p.amount, 0),
    [familyPayments]
  )

  const friendStats = useMemo(() => {
    let original = 0
    let repaid = 0
    let estimate = 0
    for (const r of friendReceivables) {
      original += r.originalAmount
      repaid += r.repayments.reduce((s, x) => s + x.amount, 0)
      estimate += r.recoverableEstimate
    }
    return { original, repaid, estimate, balance: original - repaid }
  }, [friendReceivables])

  const receivablesBook = familyReceivable + friendStats.balance

  const snapshots = useMemo(
    () => latestAccountSnapshots(monthlyClose),
    [monthlyClose]
  )

  // 总览 / 风险用扎账快照，没有扎账的账户按 0
  const valuedAccounts = useMemo(
    () =>
      accounts.map((a) => ({
        ...a,
        cnyValue: snapshots.get(a.id)?.cnyValue ?? 0,
      })),
    [accounts, snapshots]
  )

  // 扎账弹窗预填：有快照用快照，否则保留账户上已存的金额
  const closeAccounts = useMemo(
    () =>
      accounts.map((a) => {
        const snap = snapshots.get(a.id)
        return snap ? { ...a, cnyValue: snap.cnyValue } : a
      }),
    [accounts, snapshots]
  )

  const totalAssets = useMemo(
    () => valuedAccounts.reduce((sum, a) => sum + a.cnyValue, 0) + receivablesBook,
    [valuedAccounts, receivablesBook]
  )
  const totalLiabilities = useMemo(
    () => liabilities.reduce((sum, l) => sum + l.cnyValue, 0),
    [liabilities]
  )
  const netAssets = totalAssets - totalLiabilities

  const reportError = (action: string) => (err: unknown) => {
    const message = err instanceof Error ? err.message : String(err)
    toast.error(i18n.tpl("{0}失败", action), { description: message })
  }

  async function handleAddAsset(asset: AssetAccount) {
    try {
      await createAccount(asset)
      setAccounts((prev) => [asset, ...prev])
      toast.success(i18n.t("资产已录入"), { description: asset.name })
    } catch (err) {
      reportError(i18n.t("保存"))(err)
    }
  }

  async function handleAddLiability(liability: LiabilityRecord) {
    try {
      await createLiability(liability)
      setLiabilities((prev) => [liability, ...prev])
      toast.success(i18n.t("负债已录入"), { description: liability.name })
    } catch (err) {
      reportError(i18n.t("保存"))(err)
    }
  }

  async function handleEditAccount(asset: AssetAccount) {
    try {
      await updateAccount(asset)
      setAccounts((prev) => prev.map((a) => (a.id === asset.id ? asset : a)))
      setEditingAccount(undefined)
      toast.success(i18n.t("资产已更新"), { description: asset.name })
    } catch (err) {
      reportError(i18n.t("更新"))(err)
    }
  }

  async function handleEditLiability(liability: LiabilityRecord) {
    try {
      await updateLiability(liability)
      setLiabilities((prev) =>
        prev.map((l) => (l.id === liability.id ? liability : l))
      )
      setEditingLiability(undefined)
      toast.success(i18n.t("负债已更新"), { description: liability.name })
    } catch (err) {
      reportError(i18n.t("更新"))(err)
    }
  }

  async function handleAddMonthlyClose(record: MonthlyCloseRecord) {
    try {
      await createMonthlyClose(record)
      setMonthlyClose((prev) =>
        [...prev.filter((r) => r.month !== record.month), record].sort(
          (a, b) => (a.month > b.month ? 1 : -1)
        )
      )
      toast.success(i18n.tpl("{0} 扎账已保存", record.month))
    } catch (err) {
      reportError(i18n.t("保存"))(err)
    }
  }

  async function handleDeleteAccount(id: string) {
    try {
      await deleteAccount(id)
      setAccounts((prev) => prev.filter((a) => a.id !== id))
      toast.success(i18n.t("资产已删除"))
    } catch (err) {
      reportError(i18n.t("删除"))(err)
    }
  }

  async function handleDeleteLiability(id: string) {
    try {
      await deleteLiability(id)
      setLiabilities((prev) => prev.filter((l) => l.id !== id))
      toast.success(i18n.t("负债已删除"))
    } catch (err) {
      reportError(i18n.t("删除"))(err)
    }
  }

  async function handleDeleteMonthlyClose(month: string) {
    try {
      await deleteMonthlyClose(month)
      setMonthlyClose((prev) => prev.filter((r) => r.month !== month))
      toast.success(i18n.tpl("{0} 扎账已删除", month))
    } catch (err) {
      reportError(i18n.t("删除"))(err)
    }
  }

  // —— 家庭风险附表 ——
  async function handleAddFamilyPayment(payment: FamilyPayment) {
    try {
      await createFamilyPayment(payment)
      setFamilyPayments((prev) => [payment, ...prev])
      toast.success(i18n.t("家庭流出已登记"), { description: `${payment.month} · ${payment.kind}` })
    } catch (err) {
      reportError(i18n.t("保存"))(err)
    }
  }

  async function handleDeleteFamilyPayment(id: string) {
    try {
      await deleteFamilyPayment(id)
      setFamilyPayments((prev) => prev.filter((p) => p.id !== id))
      toast.success(i18n.t("记录已删除"))
    } catch (err) {
      reportError(i18n.t("删除"))(err)
    }
  }

  // —— 朋友应收债权 ——
  async function handleAddFriend(record: FriendReceivable) {
    try {
      await createFriendReceivable(record)
      setFriendReceivables((prev) => [record, ...prev])
      toast.success(i18n.t("债权已登记"), { description: record.name })
    } catch (err) {
      reportError(i18n.t("保存"))(err)
    }
  }

  async function handleUpdateFriend(record: FriendReceivable) {
    try {
      await updateFriendReceivable(record)
      setFriendReceivables((prev) =>
        prev.map((r) => (r.id === record.id ? record : r))
      )
      toast.success(i18n.t("债权已更新"), { description: record.name })
    } catch (err) {
      reportError(i18n.t("更新"))(err)
    }
  }

  async function handleDeleteFriend(id: string) {
    try {
      await deleteFriendReceivable(id)
      setFriendReceivables((prev) => prev.filter((r) => r.id !== id))
      toast.success(i18n.t("债权已删除"))
    } catch (err) {
      reportError(i18n.t("删除"))(err)
    }
  }

  // —— 家庭债务档案 ——
  async function handleAddFamilyDebt(debt: FamilyDebt) {
    try {
      await createFamilyDebt(debt)
      setFamilyDebts((prev) => [debt, ...prev])
      toast.success(i18n.t("债务档案已新增"), { description: debt.creditor })
    } catch (err) {
      reportError(i18n.t("保存"))(err)
    }
  }

  async function handleUpdateFamilyDebt(debt: FamilyDebt) {
    try {
      await updateFamilyDebt(debt)
      setFamilyDebts((prev) => prev.map((d) => (d.id === debt.id ? debt : d)))
      toast.success(i18n.t("债务档案已更新"), { description: debt.creditor })
    } catch (err) {
      reportError(i18n.t("更新"))(err)
    }
  }

  async function handleDeleteFamilyDebt(id: string) {
    try {
      await deleteFamilyDebt(id)
      setFamilyDebts((prev) => prev.filter((d) => d.id !== id))
      toast.success(i18n.t("债务档案已删除"))
    } catch (err) {
      reportError(i18n.t("删除"))(err)
    }
  }

  // —— 现金流量 ——
  async function handleAddCashFlow(record: CashFlowRecord) {
    try {
      const saved = await createCashFlow(record)
      setCashFlows((prev) => [saved, ...prev])
      toast.success(i18n.t("流水已录入"), { description: `${record.date} · ${record.category}` })
    } catch (err) {
      reportError(i18n.t("保存"))(err)
    }
  }

  async function handleUpdateCashFlow(record: CashFlowRecord) {
    try {
      const saved = await updateCashFlow(record)
      setCashFlows((prev) =>
        prev.map((c) => (c.id === record.id ? saved : c))
      )
      toast.success(i18n.t("流水已更新"))
    } catch (err) {
      reportError(i18n.t("更新"))(err)
    }
  }

  // 拆分成功后从后端重新拉全量流水：原记录被替换，本地直接替换容易漏
  async function handleSplitDone(result: SplitResult) {
    try {
      const state = await fetchState()
      setCashFlows(state.cashFlows ?? [])
      setSplitRecord(null)
      void result
    } catch (err) {
      reportError(i18n.t("刷新流水"))(err)
    }
  }

  async function handleDeleteCashFlow(id: string) {
    try {
      await deleteCashFlow(id)
      setCashFlows((prev) => prev.filter((c) => c.id !== id))
      toast.success(i18n.t("流水已删除"))
    } catch (err) {
      reportError(i18n.t("删除"))(err)
    }
  }

  async function handleTagCashFlowAccounts(
    items: Array<{ id: string; accountId: string }>
  ) {
    try {
      const result = await tagCashFlowAccounts(items)
      const state = await fetchState()
      setCashFlows(state.cashFlows ?? [])
      toast.success(i18n.tpl("已补上 {0} 笔账户", result.updated))
    } catch (err) {
      reportError(i18n.t("补账户"))(err)
    }
  }

  // —— 现金流分类（自定义）——
  // renamed > 0 说明服务端把历史流水的分类名一并改了，重新拉一次流水保持同步
  async function handleCategoriesChange(
    next: CashFlowCategories & { renamed?: number }
  ) {
    setCashFlowCategories({
      inflow: next.inflow,
      outflow: next.outflow,
      customized: next.customized,
    })
    if (next.renamed && next.renamed > 0) {
      try {
        const state = await fetchState()
        setCashFlows(state.cashFlows ?? [])
      } catch (err) {
        reportError(i18n.t("刷新流水"))(err)
      }
    }
  }

  async function handleAddAccountTxn(record: AccountTxn) {
    try {
      await createAccountTxn(record)
      setAccountTxns((prev) => [record, ...prev])
      toast.success(i18n.t("账户收支已记录"))
    } catch (err) {
      reportError(i18n.t("保存"))(err)
    }
  }

  async function handleUpdateAccountTxn(record: AccountTxn) {
    try {
      await updateAccountTxn(record)
      setAccountTxns((prev) => prev.map((r) => (r.id === record.id ? record : r)))
      toast.success(i18n.t("账户收支已更新"))
    } catch (err) {
      reportError(i18n.t("更新"))(err)
    }
  }

  async function handleSaveReconcile(record: ReconcileRecord) {
    try {
      await saveReconcile(record)
      setReconciles((prev) => [
        ...prev.filter((r) => r.month !== record.month),
        record,
      ])
    } catch (err) {
      reportError(i18n.t("保存对账"))(err)
    }
  }

  async function handleDeleteAccountTxn(id: string) {
    try {
      await deleteAccountTxn(id)
      setAccountTxns((prev) => prev.filter((r) => r.id !== id))
      toast.success(i18n.t("账户收支已删除"))
    } catch (err) {
      reportError(i18n.t("删除"))(err)
    }
  }

  async function handleImport(parsed: {
    accounts: AssetAccount[]
    liabilities: LiabilityRecord[]
    cashFlows: CashFlowRecord[]
  }) {
    const result = await importRecords(parsed)
    // 导入后从后端重新拉取全量数据，保证与 db.json 一致
    const state = await fetchState()
    setAccounts(state.accounts)
    setLiabilities(state.liabilities)
    setMonthlyClose(state.monthlyClose)
    setFamilyPayments(state.familyPayments ?? [])
    setFriendReceivables(state.friendReceivables ?? [])
    setFamilyDebts(state.familyDebts ?? [])
    setCashFlows(state.cashFlows ?? [])
    setAccountTxns(state.accountTxns ?? [])
    setReconciles(state.reconciles ?? [])
    setLedgerSettings(state.ledgerSettings ?? DEFAULT_LEDGER_SETTINGS)
    const total =
      result.imported.accounts +
      result.imported.liabilities +
      result.imported.cashFlows
    const skipped =
      result.skipped.accounts +
      result.skipped.liabilities +
      result.skipped.cashFlows
    toast.success(i18n.tpl("成功导入 {0} 条记录", total), {
      description: i18n.tpl("资产 {0} / 负债 {1} / 现金流 {2}", result.imported.accounts, result.imported.liabilities, result.imported.cashFlows) + (
        skipped > 0 ? i18n.tpl("· 跳过 {0} 条无效记录", skipped) : ""
      ),
    })
  }

  async function handleExportBackup() {
    try {
      const state = await fetchState()
      const blob = new Blob([JSON.stringify(state, null, 2)], {
        type: "application/json",
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `finance-backup-${todayDate()}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(i18n.t("备份已导出"))
    } catch (err) {
      reportError(i18n.t("导出"))(err)
    }
  }

  function openEntry(type: EntryType = "asset") {
    setEditingAccount(undefined)
    setEditingLiability(undefined)
    setEntryType(type)
    setEntryOpen(true)
  }

  const navItem = localizedNavItem(view)

  // 风险警示：与风险分析页共用同一套计算，挂在页头 icon 上
  const riskWarnings = useMemo(() => {
    void locale
    if (view !== "risk") return []
    const total = riskTotalAssets(accounts, receivablesBook)
    return computeRiskWarnings(
      accounts,
      receivablesBook,
      computeConcentration(accounts, receivablesBook, total)
    )
  }, [view, accounts, receivablesBook, locale])

  // 家庭债务风险：同样挂在「家庭风险」页头标题右侧
  const familyWarnings = useMemo(
    () => {
      void locale
      return view === "family"
        ? computeFamilyRiskWarnings(familyPayments, familyDebts)
        : []
    },
    [view, familyPayments, familyDebts, locale]
  )

  // 侧边栏菜单项右侧的计数徽标；对账用红色提醒，口径与对账页「已对平」相反
  const monthNow = currentMonth()
  const pendingReconcile = useMemo(
    () =>
      buildReconcileMonths(
        monthlyClose,
        cashFlows,
        accountTxns,
        reconciles,
        accounts
      ).filter(needsReconcileAttention).length,
    [monthlyClose, cashFlows, accountTxns, reconciles, accounts]
  )
  const navBadges = useMemo<Partial<Record<ViewKey, number>>>(() => {
    return {
      accounts: accounts.length + liabilities.length,
      cashflow: cashFlows.filter((r) => (r.month || r.date.slice(0, 7)) === monthNow)
        .length,
      ledger: monthlyClose.length,
      reconcile: pendingReconcile,
      receivables: friendReceivables.length,
      family: familyPayments.length + familyDebts.length,
    }
  }, [
    accounts,
    liabilities,
    cashFlows,
    monthNow,
    pendingReconcile,
    monthlyClose,
    friendReceivables,
    familyPayments,
    familyDebts,
  ])
  const badgeTones = useMemo<Partial<Record<ViewKey, "alert">>>(
    () => (pendingReconcile > 0 ? { reconcile: "alert" } : {}),
    [pendingReconcile]
  )

  const toolbar = (
    <>
      <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
        <Download data-icon="inline-start" />
        {i18n.t("导入账单")}</Button>
      <Button variant="outline" size="sm" onClick={handleExportBackup}>
        <Upload data-icon="inline-start" />
        {i18n.t("导出备份")}</Button>
    </>
  )

  function renderView() {
    if (loading) {
      return (
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-[104px] rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-[320px] rounded-xl" />
        </div>
      )
    }

    switch (view) {
      case "overview":
        return (
          <WealthCockpit
            records={cashFlows}
            closes={monthlyClose}
            accounts={valuedAccounts}
            totalAssets={totalAssets}
            totalLiabilities={totalLiabilities}
            netAssets={netAssets}
            categories={cashFlowCategories}
            ledgerSettings={ledgerSettings}
            onQuickAdd={handleAddCashFlow}
            onSplit={(record) => {
              setSplitRecord(record)
              setSplitOpen(true)
            }}
          />
        )
      case "accounts":
        return (
          <>
            <AccountsTable
              accounts={accounts}
              snapshots={snapshots}
              onAdd={() => openEntry("asset")}
              onEdit={(a) => {
                setEditingAccount(a)
                setEditingLiability(undefined)
                setEntryOpen(true)
              }}
              onDelete={handleDeleteAccount}
              onRecord={(a) =>
                setLedgerRequest({ id: `${a.id}-${Date.now()}`, accountId: a.id })
              }
            />
            <AccountLedger
              accounts={accounts}
              records={accountTxns}
              onAdd={handleAddAccountTxn}
              onUpdate={handleUpdateAccountTxn}
              onDelete={handleDeleteAccountTxn}
              openRequest={ledgerRequest}
            />
            <LiabilitiesTable
              liabilities={liabilities}
              onEdit={(l) => {
                setEditingLiability(l)
                setEditingAccount(undefined)
                setEntryOpen(true)
              }}
              onDelete={handleDeleteLiability}
            />
          </>
        )
      case "cashflow":
        return (
          <CashFlow
            records={cashFlows}
            categories={cashFlowCategories}
            accounts={accounts}
            settings={ledgerSettings}
            onAdd={handleAddCashFlow}
            onUpdate={handleUpdateCashFlow}
            onDelete={handleDeleteCashFlow}
            onCategoriesChange={handleCategoriesChange}
            onSettingsChange={async (next) => {
              try {
                const saved = await saveLedgerSettings(next)
                setLedgerSettings(saved)
                toast.success(i18n.t("默认账户已保存"))
              } catch (err) {
                reportError(i18n.t("保存"))(err)
              }
            }}
            onTagAccounts={handleTagCashFlowAccounts}
          />
        )
      case "receivables":
        return (
          <FriendReceivables
            records={friendReceivables}
            onAdd={handleAddFriend}
            onUpdate={handleUpdateFriend}
            onDelete={handleDeleteFriend}
          />
        )
      case "family":
        return (
          <FamilyRisk
            payments={familyPayments}
            familyDebts={familyDebts}
            onAdd={handleAddFamilyPayment}
            onDelete={handleDeleteFamilyPayment}
            onSaveDebt={handleAddFamilyDebt}
            onUpdateDebt={handleUpdateFamilyDebt}
            onDeleteDebt={handleDeleteFamilyDebt}
          />
        )
      case "risk":
        return (
          <RiskAnalysis accounts={valuedAccounts} receivablesBook={receivablesBook} />
        )
      case "reconcile":
        return (
          <Reconcile
            closes={monthlyClose}
            cashFlows={cashFlows}
            accountTxns={accountTxns}
            accounts={accounts}
            marks={reconciles}
            onSave={handleSaveReconcile}
            onAddCashFlow={handleAddCashFlow}
            onAddAccountTxn={handleAddAccountTxn}
          />
        )
      case "ledger":
        return (
          <MonthlyClose
            records={monthlyClose}
            onAdd={handleAddMonthlyClose}
            onDelete={handleDeleteMonthlyClose}
            accounts={closeAccounts}
            suggestedLiabilities={totalLiabilities}
            cashFlows={cashFlows}
            closes={monthlyClose}
            accountTxns={accountTxns}
          />
        )
      default:
        return null
    }
  }

  return (
    <AgentOnboardProvider>
    <SidebarProvider>
      <AppSidebar
        view={view}
        onViewChange={setView}
        badges={navBadges}
        badgeTones={badgeTones}
        onReopenWelcome={reopenWelcome}
        onQuickAdd={(target) => {
          setView(target)
          if (target === "accounts") openEntry("asset")
        }}
        onImport={() => setImportOpen(true)}
        onExport={handleExportBackup}
      />
      <SidebarInset>
        <header className="bg-background/85 flex h-16 shrink-0 items-center gap-2 border-b border-border/80 backdrop-blur-sm transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex w-full items-center gap-2 px-4 lg:px-6">
          <SidebarTrigger className="-ml-1" />
          <Separator
            orientation="vertical"
            className="mr-2 data-vertical:h-4 data-vertical:self-auto"
          />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="hidden md:block">
                <BreadcrumbLink asChild>
                  <button type="button" onClick={() => setView("overview")}>
                    PWT Terminal
                  </button>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem>
                <BreadcrumbPage>{navItem.label}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <div className="ml-auto flex items-center gap-2">
            <div className="hidden items-center gap-2 md:flex">{toolbar}</div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="md:hidden"
                  aria-label={i18n.t("更多操作")}
                >
                  <Ellipsis />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  <DropdownMenuItem onSelect={() => setImportOpen(true)}>
                    <Download data-icon="inline-start" />
                    {i18n.t("导入账单")}</DropdownMenuItem>
                  <DropdownMenuItem onSelect={handleExportBackup}>
                    <Upload data-icon="inline-start" />
                    {i18n.t("导出备份")}</DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button size="sm" data-tour="quick-entry" onClick={() => openEntry("asset")}>
              <Plus data-icon="inline-start" />
              {i18n.t("录入资产")}</Button>
            <Separator
              orientation="vertical"
              className="data-vertical:h-4 data-vertical:self-auto"
            />
            <div data-tour="local-engine" className="inline-flex">
              <LocalServerStatusBadge />
            </div>
            <AgentOnboardHeaderChip />
            <LanguageToggle />
            <ThemeToggle />
          </div>
          </div>
        </header>

        <main className="flex flex-1 flex-col gap-5 p-4 lg:p-6">
          {/* 驾驶舱自带 HERO 视觉锚点，不叠加通用页头 */}
          {view !== "overview" ? (
            <PageHeader
              title={navItem.label}
              description={VIEW_META[view].description}
              eyebrow={VIEW_META[view].eyebrow}
              titleSuffix={
                view === "risk" ? (
                  <RiskAlertIndicator warnings={riskWarnings} />
                ) : view === "family" ? (
                  <RiskAlertIndicator
                    warnings={familyWarnings}
                    label={i18n.t("家庭债务风险提示")}
                    tooltipLabel={i18n.t("家庭债务风险提示")}
                  />
                ) : undefined
              }
            />
          ) : null}
          {renderView()}
          <div className="rule-top flex items-center gap-2 pt-3 text-[10px] text-[var(--text-muted)]">
            <span className="inline-block size-1 rounded-full bg-[var(--finance-inflow)]" aria-hidden />
            <span className="eyebrow !text-[9px] normal-case tracking-normal">
              {i18n.t("本地数据引擎 ·")} {dataDir || i18n.t("数据目录未知")} {i18n.t("· 录入即时生效")}</span>
          </div>
        </main>
      </SidebarInset>

      <EntryDialog
        open={entryOpen}
        onOpenChange={(v) => {
          setEntryOpen(v)
          if (!v) {
            setEditingAccount(undefined)
            setEditingLiability(undefined)
          }
        }}
        onAddAsset={handleAddAsset}
        onEditAsset={handleEditAccount}
        onAddLiability={handleAddLiability}
        onEditLiability={handleEditLiability}
        defaultType={entryType}
        editingAsset={editingAccount}
        editingLiability={editingLiability}
      />

      <ImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onImported={handleImport}
        categories={cashFlowCategories}
        accounts={accounts}
        existingCashFlows={cashFlows}
      />

      <SplitDialog
        open={splitOpen}
        onOpenChange={(v) => {
          setSplitOpen(v)
          if (!v) setSplitRecord(null)
        }}
        record={splitRecord}
        categories={cashFlowCategories}
        onSplit={handleSplitDone}
      />

      <OnboardingTour active={tourActive} onComplete={finishWelcome} />
      <AgentOnboardBar />
    </SidebarProvider>
    </AgentOnboardProvider>
  )
}

/** 外层守卫：未连接本地引擎时不挂载主应用，杜绝提前发出的业务请求 */
export default function App() {
  return (
    <LocalConnectionGuard>
      <PwtApp />
    </LocalConnectionGuard>
  )
}
