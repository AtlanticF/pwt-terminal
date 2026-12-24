import { i18n } from "@/i18n"
import { useEffect, useMemo, useState } from "react"
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Filter,
  Pencil,
  Plus,
  Trash2,
  TrendingUp,
} from "lucide-react"
import { toast } from "sonner"

import { ActionButton, RowActions } from "@/components/action-button"
import { DatePicker } from "@/components/date-picker"
import { AiConfigButton, AiConfigDialog } from "@/components/ai-config-dialog"
import { CategoryManagerButton, CategoryManagerDialog } from "@/components/category-manager-dialog"
import { CategoryBreakdownChart } from "@/components/category-breakdown-chart"
import { DailyStats } from "@/components/daily-stats"
import { EmptyState } from "@/components/empty-state"
import { LevelBadge, MonthAnalysisPanel } from "@/components/month-analysis-panel"
import { StatCard } from "@/components/stat-card"
import { TableCard } from "@/components/table-card"
import { useConfirm } from "@/components/confirm-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { CashFlowChart, type CashFlowMonth } from "@/components/charts/cash-flow-chart"
import { CNY } from "@/components/copyable-number"
import { LedgerSettingsDialog } from "@/components/ledger-settings-dialog"
import { NoteAccountDialog } from "@/components/note-account-dialog"
import {
  CATEGORY_BASE_LEVEL,
  type AssetAccount,
  type CashFlowCategories,
  type CashFlowRecord,
  type CashFlowType,
  type LedgerSettings,
} from "@/data/types"
import {
  accountIdOf,
  accountNameOf,
  cashAccounts,
  inferAccountId,
  resolveAccountId,
} from "@/lib/cash-account"
import type {
  AiConfig,
  AnalysisProgress,
  MonthAnalysis,
  NecessityLevel,
} from "@/data/analysis"
import {
  deleteMonthAnalysis,
  fetchAiConfig,
  fetchMonthAnalysis,
  runMonthAnalysisWithProgress,
} from "@/lib/api"
import { formatCNY, monthLabel } from "@/lib/format"
import {
  currentMonth,
  fromRecordedAtInput,
  nowRecordedAt,
  todayDate,
  toRecordedAtInput,
} from "@/lib/datetime"
import { cn } from "@/lib/utils"

const today = todayDate

// —— 录入 / 编辑现金流 ——
function CashFlowDialog({
  open,
  onOpenChange,
  onSubmit,
  editing,
  categories,
  accounts,
  settings,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (record: CashFlowRecord) => void
  editing?: CashFlowRecord
  categories: CashFlowCategories
  accounts: AssetAccount[]
  settings: LedgerSettings
}) {
  const [type, setType] = useState<CashFlowType>("outflow")
  const [category, setCategory] = useState(categories.outflow[0])
  const [amount, setAmount] = useState("")
  const [date, setDate] = useState("")
  const [recordedAt, setRecordedAt] = useState("")
  const [note, setNote] = useState("")
  const [accountId, setAccountId] = useState("")
  const [accountTouched, setAccountTouched] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const payAccounts = cashAccounts(accounts)

  // 打开弹窗 / 切换编辑对象时，在渲染期间同步重置表单（官方推荐的 props 派生状态模式）
  const [prevOpenKey, setPrevOpenKey] = useState<string | undefined>(undefined)
  const openKey = open ? (editing?.id ?? "__new__") : undefined
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey)
    if (open) {
      setSubmitted(false)
      const nextType = editing?.type ?? "outflow"
      setType(nextType)
      setCategory(
        editing?.category ??
          (nextType === "inflow" ? categories.inflow[0] : categories.outflow[0])
      )
      setAmount(editing ? String(editing.amount) : "")
      setDate(editing?.date ?? today())
      // 记录时间：新记录用当前时刻，编辑时沿用原来的（后端也会保护这个值）
      setRecordedAt(
        toRecordedAtInput(editing?.recordedAt) || toRecordedAtInput(nowRecordedAt())
      )
      setNote(editing?.note ?? "")
      setAccountTouched(Boolean(editing))
      setAccountId(
        editing
          ? accountIdOf(editing)
          : resolveAccountId({
              note: "",
              type: nextType,
              accounts,
              settings,
            })
      )
    }
  }

  // 当前类型下的分类选项；编辑历史记录时若原分类已被删掉，补进选项里避免显示成空
  const options = useMemo(() => {
    const base = type === "inflow" ? categories.inflow : categories.outflow
    return base.includes(category) ? base : [category, ...base]
  }, [categories, type, category])

  const parsedAmount = Number(amount)
  const amountInvalid = submitted && (!parsedAmount || parsedAmount <= 0)

  function handleTypeChange(v: string) {
    const t = v as CashFlowType
    setType(t)
    setCategory(t === "inflow" ? categories.inflow[0] : categories.outflow[0])
    if (!editing && !accountTouched) {
      setAccountId(
        resolveAccountId({
          note,
          type: t,
          accounts,
          settings,
        })
      )
    }
  }

  function handleNoteChange(value: string) {
    setNote(value)
    if (!editing && !accountTouched) {
      setAccountId(
        inferAccountId(value, accounts) ||
          resolveAccountId({
            note: "",
            type,
            accounts,
            settings,
          })
      )
    }
  }

  function handleSubmit() {
    setSubmitted(true)
    const value = Number(amount)
    if (!value || value <= 0) return
    const d = date || today()
    onSubmit({
      id: editing?.id ?? `CF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      date: d,
      month: d.slice(0, 7),
      type,
      category,
      amount: value,
      note: note.trim(),
      recordedAt: fromRecordedAtInput(recordedAt),
      accountId: accountId || undefined,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>
            {editing ? i18n.t("编辑现金流记录") : i18n.t("录入现金流入 / 流出")}
          </DialogTitle>
          <DialogDescription>
            {i18n.t("记录日常现金收支流水。流入（进钱）与流出（出钱）分开记录。")}</DialogDescription>
        </DialogHeader>

        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="cf-type">{i18n.t("收支类型")}</FieldLabel>
              <Select value={type} onValueChange={handleTypeChange}>
                <SelectTrigger id="cf-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>{i18n.t("收支类型")}</SelectLabel>
                    <SelectItem value="inflow">{i18n.t("现金流入")}</SelectItem>
                    <SelectItem value="outflow">{i18n.t("现金流出")}</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel htmlFor="cf-category">{i18n.t("分类")}</FieldLabel>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="cf-category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>{i18n.t("分类")}</SelectLabel>
                    {options.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                  {type === "inflow" ? null : (
                    <div className="border-t px-2 py-1.5 text-xs text-muted-foreground">
                      {CATEGORY_BASE_LEVEL[category] ?? i18n.t("中等必要")}{i18n.t("（规则引擎基线，AI 分析会按备注重判）")}</div>
                  )}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={amountInvalid}>
              <FieldLabel htmlFor="cf-amount">{i18n.t("金额（元）")}</FieldLabel>
              <Input
                id="cf-amount"
                type="number"
                inputMode="decimal"
                placeholder="0"
                value={amount}
                aria-invalid={amountInvalid}
                onChange={(e) => setAmount(e.target.value)}
                className="tabular-nums"
              />
              {amountInvalid ? <FieldError>{i18n.t("金额需大于 0")}</FieldError> : null}
            </Field>

            <Field>
              <FieldLabel htmlFor="cf-date">{i18n.t("收支日期")}</FieldLabel>
              <DatePicker id="cf-date" value={date} onChange={setDate} />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="cf-recorded-at">{i18n.t("记录时间")}</FieldLabel>
              <Input
                id="cf-recorded-at"
                type="datetime-local"
                step={1}
                value={recordedAt}
                onChange={(e) => setRecordedAt(e.target.value)}
                className="tabular-nums"
              />
              <FieldDescription>
                {i18n.t("这笔流水录入系统的时刻，默认当前时间；编辑旧记录时沿用原值。")}</FieldDescription>
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="cf-account">{i18n.t("账户")}</FieldLabel>
            <Select
              value={accountId || "__none__"}
              onValueChange={(v) => {
                setAccountTouched(true)
                setAccountId(v === "__none__" ? "" : v)
              }}
            >
              <SelectTrigger id="cf-account" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>{i18n.t("资金账户")}</SelectLabel>
                  <SelectItem value="__none__">{i18n.t("未指定")}</SelectItem>
                  {payAccounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <FieldDescription>
              {i18n.t("可选。备注里的余额宝、工行尾号会自动带上；不影响对账等式。")}
            </FieldDescription>
          </Field>

          <Field>
            <FieldLabel htmlFor="cf-note">{i18n.t("备注")}</FieldLabel>
            <Input
              id="cf-note"
              placeholder={i18n.t("如：发工资 / 交房租 / 朋友还了 2000")}
              value={note}
              onChange={(e) => handleNoteChange(e.target.value)}
            />
          </Field>
        </FieldGroup>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {i18n.t("取消")}</Button>
          <Button onClick={handleSubmit}>{i18n.t("保存")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function CashFlow({
  records,
  categories,
  accounts,
  settings,
  onAdd,
  onUpdate,
  onDelete,
  onCategoriesChange,
  onSettingsChange,
  onTagAccounts,
}: {
  records: CashFlowRecord[]
  categories: CashFlowCategories
  accounts: AssetAccount[]
  settings: LedgerSettings
  onAdd: (record: CashFlowRecord) => void
  onUpdate: (record: CashFlowRecord) => void
  onDelete: (id: string) => void
  onCategoriesChange: (next: CashFlowCategories) => void
  onSettingsChange: (next: LedgerSettings) => void
  onTagAccounts: (items: Array<{ id: string; accountId: string }>) => void
}) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<CashFlowRecord>()
  const [typeFilter, setTypeFilter] = useState<"all" | CashFlowType>("all")
  // 每日统计里点中的那一天；非空时下方明细只显示这天
  const [dayFilter, setDayFilter] = useState<string | null>(null)
  // 分类拆分里点中的分类；非空时下方明细只显示该分类
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null)
  const [accountFilter, setAccountFilter] = useState<string>("all")
  const [categoryOpen, setCategoryOpen] = useState(false)
  const [ledgerSettingsOpen, setLedgerSettingsOpen] = useState(false)
  const [noteAccountOpen, setNoteAccountOpen] = useState(false)
  const { confirm, confirmDialog } = useConfirm()

  // —— 月份筛选：可选某个单独月份，也可看全部 ——
  const monthOptions = useMemo(() => {
    const set = new Set(records.map((r) => r.month || r.date?.slice(0, 7)))
    set.add(currentMonth())
    return Array.from(set).filter(Boolean).sort((a, b) => (a < b ? 1 : -1))
  }, [records])

  const [selectedMonth, setSelectedMonth] = useState<string>(() => currentMonth())

  const months = useMemo(
    () => Array.from(new Set(records.map((r) => r.month))).sort((a, b) => (a < b ? 1 : -1)),
    [records]
  )

  const monthRecords = useMemo(
    () =>
      selectedMonth === "all"
        ? records
        : records.filter((r) => (r.month || r.date?.slice(0, 7)) === selectedMonth),
    [records, selectedMonth]
  )

  const monthStats = useMemo(() => {
    let inflow = 0
    let outflow = 0
    for (const r of monthRecords) {
      if (r.type === "inflow") inflow += r.amount
      else outflow += r.amount
    }
    return { inflow, outflow, net: inflow - outflow }
  }, [monthRecords])

  const totalStats = useMemo(() => {
    let inflow = 0
    let outflow = 0
    for (const r of records) {
      if (r.type === "inflow") inflow += r.amount
      else outflow += r.amount
    }
    return { inflow, outflow, net: inflow - outflow }
  }, [records])

  // —— 月度分析 ——
  // 带上 month 一起存，避免切月瞬间把上一个月的结果渲染出来
  const [analysisEntry, setAnalysisEntry] = useState<{
    month: string
    data: MonthAnalysis | null
  }>({ month: "", data: null })
  const [analyzing, setAnalyzing] = useState(false)
  const [progress, setProgress] = useState<AnalysisProgress | null>(null)
  const [aiConfig, setAiConfig] = useState<AiConfig | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchAiConfig()
      .then((cfg) => {
        if (!cancelled) setAiConfig(cfg)
      })
      .catch(() => {
        if (!cancelled) setAiConfig(null)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (selectedMonth === "all") return
    let cancelled = false
    fetchMonthAnalysis(selectedMonth)
      .then((result) => {
        if (!cancelled) setAnalysisEntry({ month: selectedMonth, data: result })
      })
      .catch(() => {
        if (!cancelled) setAnalysisEntry({ month: selectedMonth, data: null })
      })
    return () => {
      cancelled = true
    }
  }, [selectedMonth, records])

  const analysis = analysisEntry.month === selectedMonth ? analysisEntry.data : null
  // 还没拿到当前月份的结果时视为加载中（避免用 state 在 effect 里同步置位）
  const analysisLoading = analysisEntry.month !== selectedMonth

  const necessityMap = useMemo(() => {
    const map = new Map<string, NecessityLevel>()
    for (const c of analysis?.classifications ?? []) map.set(c.id, c.level)
    return map
  }, [analysis])

  async function handleRunAnalysis(force: boolean) {
    if (selectedMonth === "all") return
    setAnalyzing(true)
    setProgress({
      phase: "prepare",
      done: 0,
      total: 1,
      message: i18n.t("准备数据"),
      ratio: 0.02,
    })
    try {
      const result = await runMonthAnalysisWithProgress(
        selectedMonth,
        force,
        setProgress
      )
      setAnalysisEntry({ month: selectedMonth, data: result })
      const desc =
        result.engine === "ai"
          ? i18n.tpl("AI 分析 · {0}", result.model || i18n.t("已配置模型"))
          : result.engine === "mixed"
            ? i18n.t("部分批次走了本地规则补位")
            : i18n.t("本地规则引擎（未配置 AI Key）")
      if (result.warning) toast.warning(i18n.tpl("{0}分析完成", monthLabel(selectedMonth)), { description: desc })
      else toast.success(i18n.tpl("{0}分析完成", monthLabel(selectedMonth)), { description: desc })
    } catch (err) {
      toast.error(i18n.t("分析失败"), {
        description: err instanceof Error ? err.message : String(err),
      })
    } finally {
      setAnalyzing(false)
      setProgress(null)
    }
  }

  async function handleDeleteAnalysis() {
    if (selectedMonth === "all") return
    try {
      await deleteMonthAnalysis(selectedMonth)
      setAnalysisEntry({ month: selectedMonth, data: null })
      toast.success(i18n.t("分析结果已删除"))
    } catch (err) {
      toast.error(i18n.t("删除失败"), {
        description: err instanceof Error ? err.message : String(err),
      })
    }
  }

  // 按记录时间倒序（最近录入的排最前）；格式定长，直接字符串比较即可，
  // 时间相同再按业务日期倒序，老数据缺 recordedAt 时退回当天 0 点。
  const filtered = useMemo(
    () =>
      [...monthRecords]
        .sort((a, b) => {
          const ra = a.recordedAt || `${a.date} 00:00:00`
          const rb = b.recordedAt || `${b.date} 00:00:00`
          if (ra !== rb) return ra < rb ? 1 : -1
          return a.date < b.date ? 1 : -1
        })
        .filter((r) => (typeFilter === "all" ? true : r.type === typeFilter))
        .filter((r) => (dayFilter ? r.date === dayFilter : true))
        .filter((r) => (categoryFilter ? r.category === categoryFilter : true))
        .filter((r) => {
          if (accountFilter === "all") return true
          if (accountFilter === "none") return !accountIdOf(r)
          return accountIdOf(r) === accountFilter
        }),
    [monthRecords, typeFilter, dayFilter, categoryFilter, accountFilter]
  )

  const chartData = useMemo<CashFlowMonth[]>(
    () =>
      months
        .filter((m) => m <= currentMonth())
        .slice(0, 6)
        .reverse()
        .map((m) => {
          let inflow = 0
          let outflow = 0
          for (const r of records) {
            if (r.month !== m) continue
            if (r.type === "inflow") inflow += r.amount
            else outflow += r.amount
          }
          return { month: m, inflow, outflow, net: inflow - outflow }
        }),
    [months, records]
  )

  const scopeLabel = selectedMonth === "all" ? i18n.t("全部月份") : monthLabel(selectedMonth)

  // 明细表正在被按日 / 按分类筛选时，把口径写在卡片描述里
  const scopeDesc = (() => {
    const parts = [
      dayFilter ? i18n.tpl("只看 {0}", dayFilter) : null,
      categoryFilter ? i18n.tpl("只看分类「{0}」", categoryFilter) : null,
      accountFilter === "none"
        ? i18n.t("只看未指定账户")
        : accountFilter !== "all"
          ? i18n.tpl("只看账户「{0}」", accountNameOf(accounts, accountFilter) || accountFilter)
          : null,
    ].filter(Boolean)
    if (parts.length === 0) return ""
    return i18n.tpl("{0} · 按记录时间倒序，在上方图表里再点一次即可取消。", parts.join(" · "))
  })()

  const cards =
    selectedMonth === "all"
      ? [
          {
            title: i18n.t("累计流入"),
            value: <CNY value={totalStats.inflow} />,
            description: i18n.tpl("{0} 笔流水合计", records.length),
            icon: ArrowDownRight,
            tone: "positive" as const,
          },
          {
            title: i18n.t("累计流出"),
            value: <CNY value={totalStats.outflow} />,
            description: i18n.t("自录入以来流出合计"),
            icon: ArrowUpRight,
            tone: "negative" as const,
          },
          {
            title: i18n.t("累计净现金流"),
            value: <CNY value={totalStats.net} signed />,
            description: totalStats.net >= 0 ? i18n.t("整体盈余") : i18n.t("整体缺口"),
            icon: TrendingUp,
            tone: (totalStats.net >= 0 ? "positive" : "negative") as
              | "positive"
              | "negative",
            coloredValue: true,
          },
          {
            title: i18n.t("覆盖月份"),
            value: i18n.tpl("{0} 个月", months.length),
            description: i18n.t("选择单个月份可查看月度分析"),
            icon: TrendingUp,
            tone: "accent" as const,
          },
        ]
      : [
          {
            title: i18n.tpl("{0}流入", scopeLabel),
            value: <CNY value={monthStats.inflow} />,
            description: i18n.tpl("当月 {0} 笔流水", monthRecords.length),
            icon: ArrowDownRight,
            tone: "positive" as const,
          },
          {
            title: i18n.tpl("{0}流出", scopeLabel),
            value: <CNY value={monthStats.outflow} />,
            description: i18n.t("所选月份流出合计"),
            icon: ArrowUpRight,
            tone: "negative" as const,
          },
          {
            title: i18n.tpl("{0}净现金流", scopeLabel),
            value: <CNY value={monthStats.net} signed />,
            description: monthStats.net >= 0 ? i18n.t("当月盈余") : i18n.t("当月缺口"),
            icon: TrendingUp,
            tone: (monthStats.net >= 0 ? "positive" : "negative") as
              | "positive"
              | "negative",
            coloredValue: true,
          },
          {
            title: i18n.t("累计净现金流"),
            value: <CNY value={totalStats.net} signed />,
            description: i18n.t("自录入以来累计流入 − 流出"),
            icon: TrendingUp,
            tone: (totalStats.net >= 0 ? "accent" : "negative") as
              | "accent"
              | "negative",
            coloredValue: true,
          },
        ]

  // 月份左右翻页（在候选项里前后移动）
  const monthIndex = monthOptions.indexOf(selectedMonth)
  function shiftMonth(delta: number) {
    const next = monthOptions[monthIndex + delta]
    if (!next) return
    setSelectedMonth(next)
    setDayFilter(null)
    setCategoryFilter(null)
    setAccountFilter("all")
  }

  function handleMonthChange(value: string) {
    setSelectedMonth(value)
    // 换月份就撤掉按日 / 按分类筛选，否则容易对着空列表发呆
    setDayFilter(null)
    setCategoryFilter(null)
    setAccountFilter("all")
  }

  function openCreate() {
    setEditing(undefined)
    setDialogOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/30 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{i18n.t("统计月份")}</span>
          <Button
            variant="outline"
            size="icon"
            aria-label={i18n.t("上一月")}
            disabled={selectedMonth === "all" || monthIndex >= monthOptions.length - 1}
            onClick={() => shiftMonth(1)}
          >
            <ChevronLeft />
          </Button>
          <Select value={selectedMonth} onValueChange={handleMonthChange}>
            <SelectTrigger className="w-40" aria-label={i18n.t("月份筛选")}>
              <SelectValue placeholder={i18n.t("选择月份")} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>{i18n.t("月份")}</SelectLabel>
                <SelectItem value="all">{i18n.t("全部月份")}</SelectItem>
                {monthOptions.map((m) => (
                  <SelectItem key={m} value={m}>
                    {monthLabel(m)}
                    {m === currentMonth() ? i18n.t("（本月）") : ""}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            aria-label={i18n.t("下一月")}
            disabled={selectedMonth === "all" || monthIndex <= 0}
            onClick={() => shiftMonth(-1)}
          >
            <ChevronRight />
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden text-xs text-muted-foreground sm:inline">
            {i18n.t("选择单个月份可做必要性拆解与 AI 分析")}</span>
          <Badge variant="secondary">{monthRecords.length} {i18n.t("笔")}</Badge>
          <AiConfigButton onClick={() => setSettingsOpen(true)} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <StatCard key={card.title} {...card} />
        ))}
      </div>

      <CashFlowChart data={chartData} />

      {selectedMonth === "all" ? (
        <EmptyState
          icon={Filter}
          title={i18n.t("选择单个月份后生成分析")}
          description={i18n.t("月度分析按「必要 / 中等必要 / 非必要」拆解当月流出。把上方月份切到具体某个月（含进行中的当月）即可开始。")}
          className="rounded-xl border py-10"
        />
      ) : (
        <MonthAnalysisPanel
          month={selectedMonth}
          records={monthRecords}
          analysis={analysis}
          loading={analysisLoading}
          running={analyzing}
          progress={progress}
          aiConfig={aiConfig}
          onRun={handleRunAnalysis}
          onDelete={handleDeleteAnalysis}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      <DailyStats
        records={monthRecords}
        month={selectedMonth}
        scopeLabel={scopeLabel}
        activeDate={dayFilter}
        onSelectDate={setDayFilter}
      />

      <CategoryBreakdownChart
        records={monthRecords}
        scopeLabel={scopeLabel}
        activeCategory={categoryFilter}
        onSelectCategory={setCategoryFilter}
      />

      <TableCard
        title={i18n.t("现金流入 / 流出明细")}
        description={
          scopeDesc ||
          i18n.tpl("按记录时间倒序（最近录入在最前），当前口径：{0}。切换上方月份可单独看某个月。", scopeLabel)
        }
        icon={TrendingUp}
        actions={
          <>
            <Select
              value={typeFilter}
              onValueChange={(v) => setTypeFilter(v as "all" | CashFlowType)}
            >
              <SelectTrigger className="w-28" aria-label={i18n.t("类型筛选")}>
                <SelectValue placeholder={i18n.t("全部类型")} />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>{i18n.t("类型")}</SelectLabel>
                  <SelectItem value="all">{i18n.t("全部类型")}</SelectItem>
                  <SelectItem value="inflow">{i18n.t("流入")}</SelectItem>
                  <SelectItem value="outflow">{i18n.t("流出")}</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select value={accountFilter} onValueChange={setAccountFilter}>
              <SelectTrigger className="w-32" aria-label={i18n.t("账户筛选")}>
                <SelectValue placeholder={i18n.t("全部账户")} />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>{i18n.t("账户")}</SelectLabel>
                  <SelectItem value="all">{i18n.t("全部账户")}</SelectItem>
                  <SelectItem value="none">{i18n.t("未指定")}</SelectItem>
                  {cashAccounts(accounts).map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setLedgerSettingsOpen(true)}
            >
              {i18n.t("默认账户")}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setNoteAccountOpen(true)}
            >
              {i18n.t("按备注补账户")}
            </Button>

            <CategoryManagerButton onClick={() => setCategoryOpen(true)} />

            <Button size="sm" onClick={openCreate}>
              <Plus data-icon="inline-start" />
              {i18n.t("录入收支")}</Button>
          </>
        }
      >
        <CardContent>
          {filtered.length === 0 ? (
            <EmptyState
              icon={Filter}
              title={i18n.t("没有符合条件的记录")}
              description={
                records.length === 0
                  ? i18n.t("记下第一笔收入或支出，这里会显示逐笔流水。")
                  : i18n.t("试着切换筛选条件，或把月份切回「全部月份」查看全部记录。")
              }
              actionLabel={records.length === 0 ? i18n.t("录入收支") : undefined}
              onAction={records.length === 0 ? openCreate : undefined}
              className="py-12"
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{i18n.t("日期")}</TableHead>
                    <TableHead>{i18n.t("类型")}</TableHead>
                    <TableHead>{i18n.t("分类")}</TableHead>
                    <TableHead>{i18n.t("账户")}</TableHead>
                    <TableHead className="text-right">{i18n.t("金额")}</TableHead>
                    <TableHead>{i18n.t("备注")}</TableHead>
                    <TableHead
                      className="whitespace-nowrap"
                      title={i18n.t("按记录时间倒序：最近录入的排最前")}
                    >
                      {i18n.t("记录时间 ↓")}</TableHead>
                    {necessityMap.size > 0 ? <TableHead>{i18n.t("必要性")}</TableHead> : null}
                    <TableHead className="text-right">{i18n.t("操作")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((r) => {
                    const isInflow = r.type === "inflow"
                    const level = necessityMap.get(r.id)
                    return (
                      <TableRow key={r.id}>
                        <TableCell className="text-muted-foreground">
                          {r.date}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={isInflow ? "secondary" : "outline"}
                          >
                            {isInflow ? (
                              <ArrowDownRight data-icon="inline-start" />
                            ) : (
                              <ArrowUpRight data-icon="inline-start" />
                            )}
                            {isInflow ? i18n.t("流入") : i18n.t("流出")}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">{r.category}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {accountNameOf(accounts, r.accountId) || i18n.t("未指定")}
                        </TableCell>
                        <TableCell
                          className={cn(
                            "text-right font-medium tabular-nums",
                            isInflow ? "text-chart-2" : "text-destructive"
                          )}
                        >
                          <CNY value={isInflow ? r.amount : -r.amount} signed />
                        </TableCell>
                        <TableCell className="max-w-48 truncate text-muted-foreground">
                          {r.note || "—"}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
                          {r.recordedAt || "—"}
                        </TableCell>
                        {necessityMap.size > 0 ? (
                          <TableCell>
                            {level ? <LevelBadge level={level} /> : <span className="text-muted-foreground">—</span>}
                          </TableCell>
                        ) : null}
                        <TableCell className="text-right">
                          <RowActions>
                            <ActionButton
                              icon={Pencil}
                              label={i18n.t("编辑这笔流水")}
                              onClick={() => {
                                setEditing(r)
                                setDialogOpen(true)
                              }}
                            />
                            <ActionButton
                              icon={Trash2}
                              label={i18n.t("删除这笔流水")}
                              destructive
                              onClick={() =>
                                confirm({
                                  title: i18n.tpl("删除这笔 {0} 的{1}记录？", formatCNY(r.amount), isInflow ? i18n.t("流入") : i18n.t("流出")),
                                  description: i18n.t("该操作不可撤销。"),
                                  confirmText: i18n.t("删除"),
                                  variant: "destructive",
                                  onConfirm: () => onDelete(r.id),
                                })
                              }
                            />
                          </RowActions>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </TableCard>

      <CashFlowDialog
        open={dialogOpen}
        onOpenChange={(v) => {
          setDialogOpen(v)
          if (!v) setEditing(undefined)
        }}
        editing={editing}
        categories={categories}
        accounts={accounts}
        settings={settings}
        onSubmit={editing ? onUpdate : onAdd}
      />

      <LedgerSettingsDialog
        open={ledgerSettingsOpen}
        onOpenChange={setLedgerSettingsOpen}
        accounts={accounts}
        settings={settings}
        onSave={onSettingsChange}
      />

      <NoteAccountDialog
        open={noteAccountOpen}
        onOpenChange={setNoteAccountOpen}
        records={records}
        accounts={accounts}
        month={selectedMonth}
        onConfirm={onTagAccounts}
      />

      <CategoryManagerDialog
        open={categoryOpen}
        onOpenChange={setCategoryOpen}
        categories={categories}
        records={records}
        onSaved={onCategoriesChange}
      />

      <AiConfigDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        config={aiConfig}
        onSaved={setAiConfig}
      />
      {confirmDialog}
    </div>
  )
}
