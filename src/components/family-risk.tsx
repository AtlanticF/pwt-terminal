import { useMemo, useState, type ReactNode } from "react"
import {
  AlertTriangle,
  HandCoins,
  HeartHandshake,
  Pencil,
  Plus,
  Scale,
  Trash2,
} from "lucide-react"

import { ActionButton, RowActions } from "@/components/action-button"
import { DatePicker } from "@/components/date-picker"
import { EmptyState } from "@/components/empty-state"
import { StatCard } from "@/components/stat-card"
import { TableCard } from "@/components/table-card"
import { useConfirm } from "@/components/confirm-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
import { Progress } from "@/components/ui/progress"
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
import { CNY, CopyablePercent } from "@/components/copyable-number"

import type {
  FamilyPayment,
  FamilyPaymentKind,
  MotherDebt,
} from "@/data/types"
import { formatCNY } from "@/lib/format"

const DEBT_CATEGORIES = [
  "银行贷款",
  "消费金融",
  "网贷",
  "信用卡",
  "民间借贷",
  "其他",
]

function today() {
  return new Date().toISOString().slice(0, 10)
}

function addMonths(yyyyMm: string, delta: number): string {
  const [yStr, mStr] = yyyyMm.split("-")
  let y = Number(yStr)
  let m = Number(mStr) + delta
  while (m > 12) {
    m -= 12
    y += 1
  }
  while (m < 1) {
    m += 12
    y -= 1
  }
  return `${y}-${String(m).padStart(2, "0")}`
}

function FamilyPaymentDialog({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdd: (payment: FamilyPayment) => void
}) {
  const [month, setMonth] = useState("")
  const [date, setDate] = useState("")
  const [kind, setKind] = useState<FamilyPaymentKind>("代母偿债")
  const [amount, setAmount] = useState("3000")
  const [creditor, setCreditor] = useState("")
  const [note, setNote] = useState("")
  const [submitted, setSubmitted] = useState(false)

  // 打开弹窗时在渲染期间同步重置表单（官方推荐的 props 派生状态模式）
  const [prevOpen, setPrevOpen] = useState(false)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setSubmitted(false)
      const now = today()
      setMonth(now.slice(0, 7))
      setDate(now)
      setKind("代母偿债")
      setAmount("3000")
      setCreditor("")
      setNote("")
    }
  }

  const amountInvalid = submitted && !Number(amount)

  function handleSubmit() {
    setSubmitted(true)
    const value = Number(amount)
    if (!month || !value) return
    onAdd({
      id: `FP-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      month,
      date: date || today(),
      kind,
      amount: value,
      creditor: creditor.trim(),
      note: note.trim(),
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>登记家庭流出</DialogTitle>
          <DialogDescription>
            代母偿债会形成「对母亲的应收债权」；家庭日常支持仅统计现金流出。
          </DialogDescription>
        </DialogHeader>

        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="fp-month">月份</FieldLabel>
              <Input
                id="fp-month"
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="fp-date">支出日期</FieldLabel>
              <DatePicker id="fp-date" value={date} onChange={setDate} />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="fp-kind">类型</FieldLabel>
              <Select
                value={kind}
                onValueChange={(v) => setKind(v as FamilyPaymentKind)}
              >
                <SelectTrigger id="fp-kind" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>流出类型</SelectLabel>
                    <SelectItem value="代母偿债">代母偿债</SelectItem>
                    <SelectItem value="家庭日常支持">家庭日常支持</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field data-invalid={amountInvalid}>
              <FieldLabel htmlFor="fp-amount">金额（元）</FieldLabel>
              <Input
                id="fp-amount"
                type="number"
                inputMode="decimal"
                value={amount}
                aria-invalid={amountInvalid}
                onChange={(e) => setAmount(e.target.value)}
                className="tabular-nums"
              />
              {amountInvalid ? <FieldError>金额需大于 0</FieldError> : null}
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="fp-creditor">债权人（可选）</FieldLabel>
            <Input
              id="fp-creditor"
              placeholder="如：某银行 / 某网贷平台（代母亲偿还的对象）"
              value={creditor}
              onChange={(e) => setCreditor(e.target.value)}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="fp-note">备注</FieldLabel>
            <Input
              id="fp-note"
              placeholder="如：替母亲偿还 8 月分期"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
        </FieldGroup>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleSubmit}>保存</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function MotherDebtDialog({
  open,
  onOpenChange,
  editing,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing?: MotherDebt
  onSave: (debt: MotherDebt) => void
}) {
  const [creditor, setCreditor] = useState("")
  const [category, setCategory] = useState("银行贷款")
  const [principal, setPrincipal] = useState("")
  const [paid, setPaid] = useState("")
  const [monthlyPayment, setMonthlyPayment] = useState("3000")
  const [startDate, setStartDate] = useState("")
  const [note, setNote] = useState("")
  const [submitted, setSubmitted] = useState(false)

  // 打开弹窗 / 切换编辑对象时在渲染期间同步重置表单（官方推荐的 props 派生状态模式）
  const [prevOpenKey, setPrevOpenKey] = useState<string | undefined>(undefined)
  const openKey = open ? (editing?.id ?? "__new__") : undefined
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey)
    if (open) {
      setSubmitted(false)
      setCreditor(editing?.creditor ?? "")
      setCategory(editing?.category ?? "银行贷款")
      setPrincipal(editing ? String(editing.principal) : "")
      setPaid(editing ? String(editing.paid) : "0")
      setMonthlyPayment(editing ? String(editing.monthlyPayment) : "3000")
      setStartDate(editing?.startDate ?? today())
      setNote(editing?.note ?? "")
    }
  }

  const creditorInvalid = submitted && !creditor.trim()
  const principalInvalid = submitted && !Number(principal)
  const monthlyInvalid = submitted && !Number(monthlyPayment)

  function handleSubmit() {
    setSubmitted(true)
    const p = Number(principal)
    const mp = Number(monthlyPayment)
    if (!creditor.trim() || !p || !mp || !startDate) return
    onSave({
      id: editing?.id ?? `MD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      creditor: creditor.trim(),
      category,
      principal: p,
      paid: Number(paid) || 0,
      monthlyPayment: mp,
      startDate,
      note: note.trim(),
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>
            {editing ? "编辑" : "新增"}母亲的债务档案
          </DialogTitle>
          <DialogDescription>
            登记母亲名下的某笔债务：债权人、本金、已还金额、每月本人代还金额。
            建议把所有能想到的债务都录一遍。
          </DialogDescription>
        </DialogHeader>

        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={creditorInvalid}>
              <FieldLabel htmlFor="md-creditor">债权人</FieldLabel>
              <Input
                id="md-creditor"
                placeholder="如：招行 / 蚂蚁借呗 / 张某某"
                value={creditor}
                aria-invalid={creditorInvalid}
                onChange={(e) => setCreditor(e.target.value)}
              />
              {creditorInvalid ? (
                <FieldError>请填写债权人</FieldError>
              ) : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="md-category">债务类别</FieldLabel>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="md-category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>债务类别</SelectLabel>
                    {DEBT_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={principalInvalid}>
              <FieldLabel htmlFor="md-principal">初始债务本金（元）</FieldLabel>
              <Input
                id="md-principal"
                type="number"
                inputMode="decimal"
                value={principal}
                aria-invalid={principalInvalid}
                onChange={(e) => setPrincipal(e.target.value)}
                className="tabular-nums"
              />
              {principalInvalid ? (
                <FieldError>本金需大于 0</FieldError>
              ) : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="md-paid">已偿还（元）</FieldLabel>
              <Input
                id="md-paid"
                type="number"
                inputMode="decimal"
                value={paid}
                onChange={(e) => setPaid(e.target.value)}
                className="tabular-nums"
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={monthlyInvalid}>
              <FieldLabel htmlFor="md-monthly">每月代还金额（元）</FieldLabel>
              <Input
                id="md-monthly"
                type="number"
                inputMode="decimal"
                value={monthlyPayment}
                aria-invalid={monthlyInvalid}
                onChange={(e) => setMonthlyPayment(e.target.value)}
                className="tabular-nums"
              />
              <FieldDescription>用于推算「预计还清月」</FieldDescription>
              {monthlyInvalid ? (
                <FieldError>月供需大于 0</FieldError>
              ) : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="md-start">开始偿还日期</FieldLabel>
              <DatePicker id="md-start" value={startDate} onChange={setStartDate} />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="md-note">备注</FieldLabel>
            <Input
              id="md-note"
              placeholder="如：本金 5 万、24 期等额本息"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
        </FieldGroup>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleSubmit}>保存</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function SummaryTile({
  label,
  value,
  className,
}: {
  label: string
  value: ReactNode
  className?: string
}) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border bg-muted/40 p-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={className}>{value}</span>
    </div>
  )
}

export function FamilyRisk({
  payments,
  motherDebts,
  onAdd,
  onDelete,
  onSaveDebt,
  onUpdateDebt,
  onDeleteDebt,
}: {
  payments: FamilyPayment[]
  motherDebts: MotherDebt[]
  onAdd: (payment: FamilyPayment) => void
  onDelete: (id: string) => void
  onSaveDebt: (debt: MotherDebt) => void
  onUpdateDebt: (debt: MotherDebt) => void
  onDeleteDebt: (id: string) => void
}) {
  const [payDialogOpen, setPayDialogOpen] = useState(false)
  const [debtDialogOpen, setDebtDialogOpen] = useState(false)
  const [editingDebt, setEditingDebt] = useState<MotherDebt | undefined>()
  const { confirm, confirmDialog } = useConfirm()

  const sortedPayments = useMemo(
    () => [...payments].sort((a, b) => (a.month < b.month ? 1 : -1)),
    [payments]
  )

  const stats = useMemo(() => {
    const total = payments.reduce((s, p) => s + p.amount, 0)
    const forMother = payments
      .filter((p) => p.kind === "代母偿债")
      .reduce((s, p) => s + p.amount, 0)
    const months = new Set(payments.map((p) => p.month))
    const monthlyAvg = months.size > 0 ? total / months.size : 0
    const latest = sortedPayments[0]
    return { total, forMother, monthlyAvg, latest }
  }, [payments, sortedPayments])

  // 债务档案派生：剩余本金 / 预计还清月 / 合计
  const debtRows = useMemo(
    () =>
      motherDebts.map((d) => {
        const remaining = Math.max(0, d.principal - d.paid)
        let monthsLeft = "—"
        if (d.monthlyPayment > 0) {
          const m = Math.ceil(remaining / d.monthlyPayment)
          monthsLeft = m > 0 ? `${m} 个月` : "即将还清"
        }
        let clearMonth = "—"
        if (d.monthlyPayment > 0 && remaining > 0 && d.startDate) {
          const m = Math.ceil(remaining / d.monthlyPayment)
          clearMonth = addMonths(d.startDate.slice(0, 7), m)
        } else if (remaining === 0) {
          clearMonth = "已结清"
        }
        const progress = d.principal > 0 ? (d.paid / d.principal) * 100 : 0
        return { ...d, remaining, monthsLeft, clearMonth, progress }
      }),
    [motherDebts]
  )

  const debtSummary = useMemo(() => {
    const totalPrincipal = motherDebts.reduce((s, d) => s + d.principal, 0)
    const totalPaid = motherDebts.reduce((s, d) => s + d.paid, 0)
    const totalRemaining = motherDebts.reduce(
      (s, d) => s + d.principal - d.paid,
      0
    )
    const totalMonthly = motherDebts.reduce((s, d) => s + d.monthlyPayment, 0)
    // 按当前月还款节奏，预计还清月 = max(各笔预计还清月)
    const futureMonths = debtRows
      .map((r) => r.clearMonth)
      .filter((m) => /^\d{4}-\d{2}$/.test(m))
      .sort()
    const finalMonth = futureMonths[futureMonths.length - 1] ?? "—"
    const overallProgress =
      totalPrincipal > 0 ? (totalPaid / totalPrincipal) * 100 : 0
    return {
      totalPrincipal,
      totalPaid,
      totalRemaining: Math.max(0, totalRemaining),
      totalMonthly,
      finalMonth,
      overallProgress,
    }
  }, [motherDebts, debtRows])

  const cards = [
    {
      title: "累计家庭流出",
      value: <CNY value={stats.total} />,
      description: (
        <>
          {payments.length} 笔 · 月均 <CNY value={stats.monthlyAvg} />
        </>
      ),
      icon: HandCoins,
      tone: "negative" as const,
    },
    {
      title: "对母亲应收债权（账面）",
      value: <CNY value={stats.forMother} />,
      description: "代母偿债累计 · 回款依赖母亲未来收入",
      icon: HeartHandshake,
      tone: "warning" as const,
    },
    {
      title: "最近月流出",
      value: stats.latest ? <CNY value={stats.latest.amount} /> : "—",
      description: stats.latest
        ? `${stats.latest.month} · ${stats.latest.kind}`
        : "暂无记录",
      icon: AlertTriangle,
      tone: "warning" as const,
    },
    {
      title: "母亲债务总剩余",
      value:
        motherDebts.length > 0 ? <CNY value={debtSummary.totalRemaining} /> : "—",
      description:
        motherDebts.length > 0
          ? (
              <>
                本金 <CNY value={debtSummary.totalPrincipal} /> · 已还{" "}
                <CNY value={debtSummary.totalPaid} /> · 月供{" "}
                <CNY value={debtSummary.totalMonthly} />
              </>
            )
          : "尚未登记债务档案",
      icon: Scale,
      tone: "negative" as const,
      coloredValue: true,
    },
  ]

  function handleEditDebt(d: MotherDebt) {
    setEditingDebt(d)
    setDebtDialogOpen(true)
  }

  function handleNewDebt() {
    setEditingDebt(undefined)
    setDebtDialogOpen(true)
  }

  function handleSaveDebt(d: MotherDebt) {
    if (editingDebt) onUpdateDebt(d)
    else onSaveDebt(d)
    setEditingDebt(undefined)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <StatCard key={card.title} {...card} />
        ))}
      </div>

      <Alert variant="destructive">
        <AlertTriangle aria-hidden />
        <AlertTitle>家庭债务风险提示</AlertTitle>
        <AlertDescription>
          <p>
            该债务虽不在本人名下（不影响征信），但每月固定现金流出会直接削弱结余
            与自身偿债能力；代母偿债形成的应收债权，回款时间和金额均不确定，应按
            <strong className="font-medium">低流动性、低确定性</strong>
            资产对待，不计入可动用现金。
          </p>
        </AlertDescription>
      </Alert>

      {/* 母亲的债务档案 */}
      <TableCard
        title="母亲的债务档案"
        description="逐笔登记母亲名下的债务（不在你名下）。系统会按每月代还金额自动算「预计还清月」和「整体进度」。"
        icon={AlertTriangle}
        actions={
          <Button size="sm" variant="outline" onClick={handleNewDebt}>
            <Plus data-icon="inline-start" />
            新增债务
          </Button>
        }
      >
        <CardContent>
          {debtRows.length === 0 ? (
            <EmptyState
              icon={Scale}
              title="还没有登记债务档案"
              description="点击「新增债务」把每笔母亲名下的负债都录一遍，这是估算「代母还要还多久」的基础。"
              actionLabel="新增债务"
              onAction={handleNewDebt}
              className="py-12"
            />
          ) : (
            <div className="flex flex-col gap-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <SummaryTile
                  label="债务本金合计"
                  value={<CNY value={debtSummary.totalPrincipal} />}
                  className="text-base font-semibold tabular-nums"
                />
                <SummaryTile
                  label="已偿还"
                  value={<CNY value={debtSummary.totalPaid} />}
                  className="text-base font-semibold tabular-nums text-chart-2"
                />
                <SummaryTile
                  label="剩余本金"
                  value={<CNY value={debtSummary.totalRemaining} />}
                  className="text-base font-semibold tabular-nums text-destructive"
                />
                <SummaryTile
                  label="按当前节奏预计还清"
                  value={debtSummary.finalMonth}
                  className="text-base font-semibold tabular-nums"
                />
              </div>

              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>债权人</TableHead>
                      <TableHead>类别</TableHead>
                      <TableHead className="text-right">本金</TableHead>
                      <TableHead className="text-right">已还</TableHead>
                      <TableHead className="text-right">剩余</TableHead>
                      <TableHead className="text-right">月供</TableHead>
                      <TableHead>预计还清</TableHead>
                      <TableHead>进度</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {debtRows.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell className="font-medium">
                          {d.creditor}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{d.category}</Badge>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          <CNY value={d.principal} />
                        </TableCell>
                        <TableCell className="text-right tabular-nums text-chart-2">
                          <CNY value={d.paid} />
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums text-destructive">
                          <CNY value={d.remaining} />
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          <CNY value={d.monthlyPayment} />
                        </TableCell>
                        <TableCell>{d.clearMonth}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress
                              value={Math.min(100, d.progress)}
                              aria-label={`${d.creditor} 还款进度`}
                              className="w-16"
                            />
                            <span className="text-xs tabular-nums text-muted-foreground">
                              <CopyablePercent value={d.progress} digits={0} />
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <RowActions>
                            <ActionButton
                              icon={Pencil}
                              label={`编辑 ${d.creditor}`}
                              onClick={() => handleEditDebt(d)}
                            />
                            <ActionButton
                              icon={Trash2}
                              label={`删除 ${d.creditor}`}
                              destructive
                              onClick={() =>
                                confirm({
                                  title: `删除「${d.creditor}」的债务档案？`,
                                  description: "该操作不可撤销。",
                                  confirmText: "删除",
                                  variant: "destructive",
                                  onConfirm: () => onDeleteDebt(d.id),
                                })
                              }
                            />
                          </RowActions>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </CardContent>
      </TableCard>

      {/* 家庭流出明细 */}
      <TableCard
        title="家庭流出明细"
        description="逐笔登记每月家庭现金流出与代母偿债，形成附表留档。"
        icon={HandCoins}
        actions={
          <Button size="sm" onClick={() => setPayDialogOpen(true)}>
            <Plus data-icon="inline-start" />
            登记流出
          </Button>
        }
      >
        <CardContent>
          {sortedPayments.length === 0 ? (
            <EmptyState
              icon={HandCoins}
              title="还没有记录"
              description="登记第一笔家庭流出后，这里会按月份倒序列出明细。"
              actionLabel="登记流出"
              onAction={() => setPayDialogOpen(true)}
              className="py-12"
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>月份</TableHead>
                    <TableHead>类型</TableHead>
                    <TableHead className="text-right">金额</TableHead>
                    <TableHead>债权人</TableHead>
                    <TableHead>日期</TableHead>
                    <TableHead>备注</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedPayments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.month}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            p.kind === "代母偿债" ? "destructive" : "secondary"
                          }
                        >
                          {p.kind}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        <CNY value={p.amount} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {p.creditor || "—"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {p.date}
                      </TableCell>
                      <TableCell className="max-w-40 truncate text-muted-foreground">
                        {p.note || "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <RowActions>
                          <ActionButton
                            icon={Trash2}
                            label={`删除 ${p.month} 的记录`}
                            destructive
                            onClick={() =>
                              confirm({
                                title: `删除 ${p.month} 的「${p.kind} ${formatCNY(p.amount)}」记录？`,
                                description: "该操作不可撤销。",
                                confirmText: "删除",
                                variant: "destructive",
                                onConfirm: () => onDelete(p.id),
                              })
                            }
                          />
                        </RowActions>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </TableCard>

      <FamilyPaymentDialog
        open={payDialogOpen}
        onOpenChange={setPayDialogOpen}
        onAdd={onAdd}
      />

      <MotherDebtDialog
        open={debtDialogOpen}
        onOpenChange={(v) => {
          setDebtDialogOpen(v)
          if (!v) setEditingDebt(undefined)
        }}
        editing={editingDebt}
        onSave={handleSaveDebt}
      />
      {confirmDialog}
    </div>
  )
}
