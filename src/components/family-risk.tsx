import { i18n } from "@/i18n"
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
  FamilyDebt,
  FamilyPayment,
  FamilyPaymentKind,
} from "@/data/types"
import { formatCNY } from "@/lib/format"

function getDebtCategories() {
  return [
  i18n.t("银行贷款"),
  i18n.t("消费金融"),
  i18n.t("网贷"),
  i18n.t("信用卡"),
  i18n.t("民间借贷"),
  i18n.t("其他"),
]
}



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
  const [kind, setKind] = useState<FamilyPaymentKind>("代偿家庭债务")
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
      setKind("代偿家庭债务")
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
          <DialogTitle>{i18n.t("登记家庭流出")}</DialogTitle>
          <DialogDescription>
            {i18n.t("代偿家庭债务会形成「家庭应收债权」；家庭日常支持仅统计现金流出。")}</DialogDescription>
        </DialogHeader>

        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="fp-month">{i18n.t("月份")}</FieldLabel>
              <Input
                id="fp-month"
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="fp-date">{i18n.t("支出日期")}</FieldLabel>
              <DatePicker id="fp-date" value={date} onChange={setDate} />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="fp-kind">{i18n.t("类型")}</FieldLabel>
              <Select
                value={kind}
                onValueChange={(v) => setKind(v as FamilyPaymentKind)}
              >
                <SelectTrigger id="fp-kind" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>{i18n.t("流出类型")}</SelectLabel>
                    <SelectItem value={i18n.t("代偿家庭债务")}>{i18n.t("代偿家庭债务")}</SelectItem>
                    <SelectItem value={i18n.t("家庭日常支持")}>{i18n.t("家庭日常支持")}</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field data-invalid={amountInvalid}>
              <FieldLabel htmlFor="fp-amount">{i18n.t("金额（元）")}</FieldLabel>
              <Input
                id="fp-amount"
                type="number"
                inputMode="decimal"
                value={amount}
                aria-invalid={amountInvalid}
                onChange={(e) => setAmount(e.target.value)}
                className="tabular-nums"
              />
              {amountInvalid ? <FieldError>{i18n.t("金额需大于 0")}</FieldError> : null}
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="fp-creditor">{i18n.t("债权人（可选）")}</FieldLabel>
            <Input
              id="fp-creditor"
              placeholder={i18n.t("如：某银行 / 某网贷平台（代偿的对象）")}
              value={creditor}
              onChange={(e) => setCreditor(e.target.value)}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="fp-note">{i18n.t("备注")}</FieldLabel>
            <Input
              id="fp-note"
              placeholder={i18n.t("如：代还 8 月分期")}
              value={note}
              onChange={(e) => setNote(e.target.value)}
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

function FamilyDebtDialog({
  open,
  onOpenChange,
  editing,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing?: FamilyDebt
  onSave: (debt: FamilyDebt) => void
}) {
  const [sourcePerson, setSourcePerson] = useState("")
  const [relationship, setRelationship] = useState("")
  const [creditor, setCreditor] = useState("")
  const [category, setCategory] = useState(i18n.t("银行贷款"))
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
      setSourcePerson(editing?.sourcePerson ?? "")
      setRelationship(editing?.relationship ?? "")
      setCreditor(editing?.creditor ?? "")
      setCategory(editing?.category ?? i18n.t("银行贷款"))
      setPrincipal(editing ? String(editing.principal) : "")
      setPaid(editing ? String(editing.paid) : "0")
      setMonthlyPayment(editing ? String(editing.monthlyPayment) : "3000")
      setStartDate(editing?.startDate ?? today())
      setNote(editing?.note ?? "")
    }
  }

  const sourceInvalid = submitted && !sourcePerson.trim()
  const relationshipInvalid = submitted && !relationship.trim()
  const creditorInvalid = submitted && !creditor.trim()
  const principalInvalid = submitted && !Number(principal)
  const monthlyInvalid = submitted && !Number(monthlyPayment)

  function handleSubmit() {
    setSubmitted(true)
    const p = Number(principal)
    const mp = Number(monthlyPayment)
    if (
      !sourcePerson.trim() ||
      !relationship.trim() ||
      !creditor.trim() ||
      !p ||
      !mp ||
      !startDate
    )
      return
    onSave({
      id: editing?.id ?? `FD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      sourcePerson: sourcePerson.trim(),
      relationship: relationship.trim(),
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
            {editing ? i18n.t("编辑") : i18n.t("新增")}{i18n.t("家庭债务档案")}</DialogTitle>
          <DialogDescription>
            {i18n.t("登记一笔由你代还的家庭债务：来源人及其与你的亲属关系、债权人、本金与每月代还金额。\n            建议把所有能想到的债务都录一遍。")}</DialogDescription>
        </DialogHeader>

        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={sourceInvalid}>
              <FieldLabel htmlFor="md-source">{i18n.t("债务来源人")}</FieldLabel>
              <Input
                id="md-source"
                placeholder={i18n.t("如：这笔债务原本属于谁")}
                value={sourcePerson}
                aria-invalid={sourceInvalid}
                onChange={(e) => setSourcePerson(e.target.value)}
              />
              {sourceInvalid ? (
                <FieldError>{i18n.t("请填写债务来源人")}</FieldError>
              ) : null}
            </Field>
            <Field data-invalid={relationshipInvalid}>
              <FieldLabel htmlFor="md-relationship">{i18n.t("债务来源人亲属关系")}</FieldLabel>
              <Input
                id="md-relationship"
                placeholder={i18n.t("如：父亲 / 配偶 / 兄弟姐妹 / 朋友")}
                value={relationship}
                aria-invalid={relationshipInvalid}
                onChange={(e) => setRelationship(e.target.value)}
              />
              {relationshipInvalid ? (
                <FieldError>{i18n.t("请填写亲属关系")}</FieldError>
              ) : null}
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={creditorInvalid}>
              <FieldLabel htmlFor="md-creditor">{i18n.t("债权人")}</FieldLabel>
              <Input
                id="md-creditor"
                placeholder={i18n.t("如：招行 / 蚂蚁借呗 / 张某某")}
                value={creditor}
                aria-invalid={creditorInvalid}
                onChange={(e) => setCreditor(e.target.value)}
              />
              {creditorInvalid ? (
                <FieldError>{i18n.t("请填写债权人")}</FieldError>
              ) : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="md-category">{i18n.t("债务类别")}</FieldLabel>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="md-category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>{i18n.t("债务类别")}</SelectLabel>
                    {getDebtCategories().map((c) => (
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
              <FieldLabel htmlFor="md-principal">{i18n.t("初始债务本金（元）")}</FieldLabel>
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
                <FieldError>{i18n.t("本金需大于 0")}</FieldError>
              ) : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="md-paid">{i18n.t("已偿还（元）")}</FieldLabel>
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
              <FieldLabel htmlFor="md-monthly">{i18n.t("每月代还金额（元）")}</FieldLabel>
              <Input
                id="md-monthly"
                type="number"
                inputMode="decimal"
                value={monthlyPayment}
                aria-invalid={monthlyInvalid}
                onChange={(e) => setMonthlyPayment(e.target.value)}
                className="tabular-nums"
              />
              <FieldDescription>{i18n.t("用于推算「预计还清月」")}</FieldDescription>
              {monthlyInvalid ? (
                <FieldError>{i18n.t("月供需大于 0")}</FieldError>
              ) : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="md-start">{i18n.t("开始偿还日期")}</FieldLabel>
              <DatePicker id="md-start" value={startDate} onChange={setStartDate} />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="md-note">{i18n.t("备注")}</FieldLabel>
            <Input
              id="md-note"
              placeholder={i18n.t("如：本金 5 万、24 期等额本息")}
              value={note}
              onChange={(e) => setNote(e.target.value)}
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
  familyDebts,
  onAdd,
  onDelete,
  onSaveDebt,
  onUpdateDebt,
  onDeleteDebt,
}: {
  payments: FamilyPayment[]
  familyDebts: FamilyDebt[]
  onAdd: (payment: FamilyPayment) => void
  onDelete: (id: string) => void
  onSaveDebt: (debt: FamilyDebt) => void
  onUpdateDebt: (debt: FamilyDebt) => void
  onDeleteDebt: (id: string) => void
}) {
  const [payDialogOpen, setPayDialogOpen] = useState(false)
  const [debtDialogOpen, setDebtDialogOpen] = useState(false)
  const [editingDebt, setEditingDebt] = useState<FamilyDebt | undefined>()
  const { confirm, confirmDialog } = useConfirm()

  const sortedPayments = useMemo(
    () => [...payments].sort((a, b) => (a.month < b.month ? 1 : -1)),
    [payments]
  )

  const stats = useMemo(() => {
    const total = payments.reduce((s, p) => s + p.amount, 0)
    const compensated = payments
      .filter((p) => p.kind === i18n.t("代偿家庭债务"))
      .reduce((s, p) => s + p.amount, 0)
    const months = new Set(payments.map((p) => p.month))
    const monthlyAvg = months.size > 0 ? total / months.size : 0
    const latest = sortedPayments[0]
    return { total, compensated, monthlyAvg, latest }
  }, [payments, sortedPayments])

  // 债务档案派生：剩余本金 / 预计还清月 / 合计
  const debtRows = useMemo(
    () =>
      familyDebts.map((d) => {
        const remaining = Math.max(0, d.principal - d.paid)
        let monthsLeft = "—"
        if (d.monthlyPayment > 0) {
          const m = Math.ceil(remaining / d.monthlyPayment)
          monthsLeft = m > 0 ? i18n.tpl("{0} 个月", m) : i18n.t("即将还清")
        }
        let clearMonth = "—"
        if (d.monthlyPayment > 0 && remaining > 0 && d.startDate) {
          const m = Math.ceil(remaining / d.monthlyPayment)
          clearMonth = addMonths(d.startDate.slice(0, 7), m)
        } else if (remaining === 0) {
          clearMonth = i18n.t("已结清")
        }
        const progress = d.principal > 0 ? (d.paid / d.principal) * 100 : 0
        return { ...d, remaining, monthsLeft, clearMonth, progress }
      }),
    [familyDebts]
  )

  const debtSummary = useMemo(() => {
    const totalPrincipal = familyDebts.reduce((s, d) => s + d.principal, 0)
    const totalPaid = familyDebts.reduce((s, d) => s + d.paid, 0)
    const totalRemaining = familyDebts.reduce(
      (s, d) => s + d.principal - d.paid,
      0
    )
    const totalMonthly = familyDebts.reduce((s, d) => s + d.monthlyPayment, 0)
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
  }, [familyDebts, debtRows])

  const cards = [
    {
      title: i18n.t("累计家庭流出"),
      value: <CNY value={stats.total} />,
      description: (
        <>
          {payments.length} {i18n.t("笔 · 月均")} <CNY value={stats.monthlyAvg} />
        </>
      ),
      icon: HandCoins,
      tone: "negative" as const,
    },
    {
      title: i18n.t("家庭应收债权（账面）"),
      value: <CNY value={stats.compensated} />,
      description: i18n.t("代偿家庭债务累计 · 回款依赖来源人未来收入"),
      icon: HeartHandshake,
      tone: "warning" as const,
    },
    {
      title: i18n.t("最近月流出"),
      value: stats.latest ? <CNY value={stats.latest.amount} /> : "—",
      description: stats.latest
        ? `${stats.latest.month} · ${stats.latest.kind}`
        : i18n.t("暂无记录"),
      icon: AlertTriangle,
      tone: "warning" as const,
    },
    {
      title: i18n.t("家庭债务总剩余"),
      value:
        familyDebts.length > 0 ? <CNY value={debtSummary.totalRemaining} /> : "—",
      description:
        familyDebts.length > 0
          ? (
              <>
                {i18n.t("本金")} <CNY value={debtSummary.totalPrincipal} /> {i18n.t("· 已还")}{" "}
                <CNY value={debtSummary.totalPaid} /> {i18n.t("· 月供")}{" "}
                <CNY value={debtSummary.totalMonthly} />
              </>
            )
          : i18n.t("尚未登记债务档案"),
      icon: Scale,
      tone: "negative" as const,
      coloredValue: true,
    },
  ]

  function handleEditDebt(d: FamilyDebt) {
    setEditingDebt(d)
    setDebtDialogOpen(true)
  }

  function handleNewDebt() {
    setEditingDebt(undefined)
    setDebtDialogOpen(true)
  }

  function handleSaveDebt(d: FamilyDebt) {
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

      {/* 家庭债务档案 */}
      <TableCard
        title={i18n.t("家庭债务档案")}
        description={i18n.t("逐笔登记由你代还的家庭债务（不在你名下），记录来源人与亲属关系。系统会按每月代还金额自动算「预计还清月」和「整体进度」。")}
        icon={AlertTriangle}
        actions={
          <Button size="sm" variant="outline" onClick={handleNewDebt}>
            <Plus data-icon="inline-start" />
            {i18n.t("新增债务")}</Button>
        }
      >
        <CardContent>
          {debtRows.length === 0 ? (
            <EmptyState
              icon={Scale}
              title={i18n.t("还没有登记债务档案")}
              description={i18n.t("点击「新增债务」把每笔由你代还的家庭债务都录一遍，这是估算「还要代还多久」的基础。")}
              actionLabel={i18n.t("新增债务")}
              onAction={handleNewDebt}
              className="py-12"
            />
          ) : (
            <div className="flex flex-col gap-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <SummaryTile
                  label={i18n.t("债务本金合计")}
                  value={<CNY value={debtSummary.totalPrincipal} />}
                  className="text-base font-semibold tabular-nums"
                />
                <SummaryTile
                  label={i18n.t("已偿还")}
                  value={<CNY value={debtSummary.totalPaid} />}
                  className="text-base font-semibold tabular-nums text-chart-2"
                />
                <SummaryTile
                  label={i18n.t("剩余本金")}
                  value={<CNY value={debtSummary.totalRemaining} />}
                  className="text-base font-semibold tabular-nums text-destructive"
                />
                <SummaryTile
                  label={i18n.t("按当前节奏预计还清")}
                  value={debtSummary.finalMonth}
                  className="text-base font-semibold tabular-nums"
                />
              </div>

              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{i18n.t("债务来源人")}</TableHead>
                      <TableHead>{i18n.t("债权人")}</TableHead>
                      <TableHead>{i18n.t("类别")}</TableHead>
                      <TableHead className="text-right">{i18n.t("本金")}</TableHead>
                      <TableHead className="text-right">{i18n.t("已还")}</TableHead>
                      <TableHead className="text-right">{i18n.t("剩余")}</TableHead>
                      <TableHead className="text-right">{i18n.t("月供")}</TableHead>
                      <TableHead>{i18n.t("预计还清")}</TableHead>
                      <TableHead>{i18n.t("进度")}</TableHead>
                      <TableHead className="text-right">{i18n.t("操作")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {debtRows.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell className="font-medium">
                          <div>{d.sourcePerson || "—"}</div>
                          <div className="text-[11px] font-normal text-muted-foreground">
                            {d.relationship || i18n.t("关系未填")}
                          </div>
                        </TableCell>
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
                              aria-label={i18n.tpl("{0} 还款进度", d.creditor)}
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
                              label={i18n.tpl("编辑 {0}", d.creditor)}
                              onClick={() => handleEditDebt(d)}
                            />
                            <ActionButton
                              icon={Trash2}
                              label={i18n.tpl("删除 {0}", d.creditor)}
                              destructive
                              onClick={() =>
                                confirm({
                                  title: i18n.tpl("删除「{0}」的债务档案？", d.creditor),
                                  description: i18n.t("该操作不可撤销。"),
                                  confirmText: i18n.t("删除"),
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
        title={i18n.t("家庭流出明细")}
        description={i18n.t("逐笔登记每月家庭现金流出与代偿家庭债务，形成附表留档。")}
        icon={HandCoins}
        actions={
          <Button size="sm" onClick={() => setPayDialogOpen(true)}>
            <Plus data-icon="inline-start" />
            {i18n.t("登记流出")}</Button>
        }
      >
        <CardContent>
          {sortedPayments.length === 0 ? (
            <EmptyState
              icon={HandCoins}
              title={i18n.t("还没有记录")}
              description={i18n.t("登记第一笔家庭流出后，这里会按月份倒序列出明细。")}
              actionLabel={i18n.t("登记流出")}
              onAction={() => setPayDialogOpen(true)}
              className="py-12"
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{i18n.t("月份")}</TableHead>
                    <TableHead>{i18n.t("类型")}</TableHead>
                    <TableHead className="text-right">{i18n.t("金额")}</TableHead>
                    <TableHead>{i18n.t("债权人")}</TableHead>
                    <TableHead>{i18n.t("日期")}</TableHead>
                    <TableHead>{i18n.t("备注")}</TableHead>
                    <TableHead className="text-right">{i18n.t("操作")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedPayments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.month}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            p.kind === i18n.t("代偿家庭债务") ? "destructive" : "secondary"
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
                            label={i18n.tpl("删除 {0} 的记录", p.month)}
                            destructive
                            onClick={() =>
                              confirm({
                                title: i18n.tpl("删除 {0} 的「{1} {2}」记录？", p.month, p.kind, formatCNY(p.amount)),
                                description: i18n.t("该操作不可撤销。"),
                                confirmText: i18n.t("删除"),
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

      <FamilyDebtDialog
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
