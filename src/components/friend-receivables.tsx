import { i18n } from "@/i18n"
import { Fragment, useMemo, useState } from "react"
import {
  ChevronDown,
  ChevronRight,
  Coins,
  HandCoins,
  Pencil,
  Plus,
  Trash2,
  Users,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CNY, CopyablePercent } from "@/components/copyable-number"

import type { FriendReceivable } from "@/data/types"
import { formatCNY } from "@/lib/format"

function today() {
  return new Date().toISOString().slice(0, 10)
}

function repaymentSum(record: FriendReceivable): number {
  return record.repayments.reduce((s, r) => s + r.amount, 0)
}

function balance(record: FriendReceivable): number {
  return record.originalAmount - repaymentSum(record)
}

// —— 新增 / 编辑债权 ——
function FriendDialog({
  open,
  onOpenChange,
  onSubmit,
  editing,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (record: FriendReceivable) => void
  editing?: FriendReceivable
}) {
  const [name, setName] = useState("")
  const [date, setDate] = useState("")
  const [originalAmount, setOriginalAmount] = useState("")
  const [recoverableEstimate, setRecoverableEstimate] = useState("")
  const [note, setNote] = useState("")
  const [submitted, setSubmitted] = useState(false)

  // 打开弹窗 / 切换编辑对象时在渲染期间同步重置表单（官方推荐的 props 派生状态模式）
  const [prevOpenKey, setPrevOpenKey] = useState<string | undefined>(undefined)
  const openKey = open ? (editing?.id ?? "__new__") : undefined
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey)
    if (open) {
      setSubmitted(false)
      setName(editing?.name ?? "")
      setDate(editing?.date ?? today())
      setOriginalAmount(editing ? String(editing.originalAmount) : "")
      setRecoverableEstimate(editing ? String(editing.recoverableEstimate) : "")
      setNote(editing?.note ?? "")
    }
  }

  const nameInvalid = submitted && !name.trim()
  const amountInvalid = submitted && !Number(originalAmount)

  function handleSubmit() {
    setSubmitted(true)
    const original = Number(originalAmount)
    if (!name.trim() || !original) return
    const estimate = Number(recoverableEstimate)
    onSubmit({
      id: editing?.id ?? `FR-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: name.trim(),
      date: date || today(),
      originalAmount: original,
      recoverableEstimate: Number.isNaN(estimate) ? 0 : estimate,
      note: note.trim(),
      repayments: editing?.repayments ?? [],
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{editing ? i18n.t("编辑朋友债权") : i18n.t("登记朋友欠款")}</DialogTitle>
          <DialogDescription>
            {i18n.t("科目：我的资产 → 其他应收款-朋友。账面原值与可回收评估分开记录。")}</DialogDescription>
        </DialogHeader>

        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={nameInvalid}>
              <FieldLabel htmlFor="fr-name">{i18n.t("借款人")}</FieldLabel>
              <Input
                id="fr-name"
                placeholder={i18n.t("如：张三")}
                value={name}
                aria-invalid={nameInvalid}
                onChange={(e) => setName(e.target.value)}
              />
              {nameInvalid ? <FieldError>{i18n.t("请填写借款人")}</FieldError> : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="fr-date">{i18n.t("出借日期")}</FieldLabel>
              <DatePicker id="fr-date" value={date} onChange={setDate} />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={amountInvalid}>
              <FieldLabel htmlFor="fr-original">{i18n.t("账面原值（元）")}</FieldLabel>
              <Input
                id="fr-original"
                type="number"
                inputMode="decimal"
                placeholder={i18n.t("累计借出金额")}
                value={originalAmount}
                aria-invalid={amountInvalid}
                onChange={(e) => setOriginalAmount(e.target.value)}
                className="tabular-nums"
              />
              {amountInvalid ? (
                <FieldError>{i18n.t("原值需大于 0")}</FieldError>
              ) : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="fr-estimate">{i18n.t("可回收评估（元）")}</FieldLabel>
              <Input
                id="fr-estimate"
                type="number"
                inputMode="decimal"
                placeholder={i18n.t("保守估计能收回的金额")}
                value={recoverableEstimate}
                onChange={(e) => setRecoverableEstimate(e.target.value)}
                className="tabular-nums"
              />
              <FieldDescription>{i18n.t("与账面的差额即风险敞口")}</FieldDescription>
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="fr-note">{i18n.t("备注")}</FieldLabel>
            <Input
              id="fr-note"
              placeholder={i18n.t("如：无固定还款计划，零散还款")}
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

// —— 登记回款 ——
function RepaymentDialog({
  open,
  onOpenChange,
  onSubmit,
  record,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (record: FriendReceivable) => void
  record?: FriendReceivable
}) {
  const [date, setDate] = useState("")
  const [amount, setAmount] = useState("")
  const [note, setNote] = useState("")
  const [submitted, setSubmitted] = useState(false)

  // 打开弹窗时在渲染期间同步重置表单（官方推荐的 props 派生状态模式）
  const [prevOpenKey, setPrevOpenKey] = useState<string | undefined>(undefined)
  const openKey = open && record ? (record.id ?? "__repay__") : undefined
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey)
    if (open && record) {
      setSubmitted(false)
      setDate(today())
      setAmount("1000")
      setNote("")
    }
  }

  const amountInvalid = submitted && !Number(amount)

  function handleSubmit() {
    setSubmitted(true)
    const value = Number(amount)
    if (!record || !value) return
    onSubmit({
      ...record,
      repayments: [
        {
          id: `RP-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          date: date || today(),
          amount: value,
          note: note.trim(),
        },
        ...record.repayments,
      ],
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{i18n.t("登记回款 ·")} {record?.name}</DialogTitle>
          <DialogDescription>
            {i18n.t("当前账面余额")} {record ? <CNY value={balance(record)} /> : "—"}
            {i18n.t("，回款后自动扣减。")}</DialogDescription>
        </DialogHeader>

        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="rp-date">{i18n.t("回款日期")}</FieldLabel>
              <DatePicker id="rp-date" value={date} onChange={setDate} />
            </Field>
            <Field data-invalid={amountInvalid}>
              <FieldLabel htmlFor="rp-amount">{i18n.t("回款金额（元）")}</FieldLabel>
              <Input
                id="rp-amount"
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
            <FieldLabel htmlFor="rp-note">{i18n.t("备注")}</FieldLabel>
            <Input
              id="rp-note"
              placeholder={i18n.t("如：微信转账还了 1000")}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
        </FieldGroup>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {i18n.t("取消")}</Button>
          <Button onClick={handleSubmit}>{i18n.t("保存回款")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function FriendReceivables({
  records,
  onAdd,
  onUpdate,
  onDelete,
}: {
  records: FriendReceivable[]
  onAdd: (record: FriendReceivable) => void
  onUpdate: (record: FriendReceivable) => void
  onDelete: (id: string) => void
}) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<FriendReceivable>()
  const [repayTarget, setRepayTarget] = useState<FriendReceivable>()
  const [repayOpen, setRepayOpen] = useState(false)
  const [expanded, setExpanded] = useState<string>()
  const { confirm, confirmDialog } = useConfirm()

  const sorted = useMemo(
    () => [...records].sort((a, b) => (a.date < b.date ? 1 : -1)),
    [records]
  )

  const stats = useMemo(() => {
    let original = 0
    let repaid = 0
    let estimate = 0
    for (const r of records) {
      original += r.originalAmount
      repaid += repaymentSum(r)
      estimate += r.recoverableEstimate
    }
    return { original, repaid, estimate, balance: original - repaid }
  }, [records])

  const cards = [
    {
      title: i18n.t("账面原值合计"),
      value: <CNY value={stats.original} />,
      description: i18n.t("累计借出（其他应收款-朋友）"),
      icon: HandCoins,
      tone: "accent" as const,
    },
    {
      title: i18n.t("已回款合计"),
      value: <CNY value={stats.repaid} />,
      description: i18n.t("零散回款累计"),
      icon: Coins,
      tone: "positive" as const,
    },
    {
      title: i18n.t("账面余额合计"),
      value: <CNY value={stats.balance} />,
      description: i18n.t("原值 − 已回款"),
      icon: Users,
      tone: "neutral" as const,
    },
    {
      title: i18n.t("可回收评估合计"),
      value: <CNY value={stats.estimate} />,
      description: (
        <>
          {i18n.t("保守估计 · 与账面的差额即风险敞口")}{" "}
          <CNY value={Math.max(0, stats.balance - stats.estimate)} />
        </>
      ),
      icon: ChevronRight,
      tone: "warning" as const,
    },
  ]

  function openCreate() {
    setEditing(undefined)
    setDialogOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <StatCard key={card.title} {...card} />
        ))}
      </div>

      <Alert>
        <Coins aria-hidden />
        <AlertTitle>{i18n.t("流动性提示")}</AlertTitle>
        <AlertDescription>
          <p>
            {i18n.t("朋友欠款无固定还款计划、回款极不稳定。")}<strong className="font-medium">{i18n.t("账面余额")}</strong>
            {i18n.t("只是名义数字，预算与应急资金规划请以")}<strong className="font-medium">{i18n.t("可回收评估")}</strong>
            {i18n.t("为准，不要把这些当成随时能用的现金。")}</p>
        </AlertDescription>
      </Alert>

      <TableCard
        title={i18n.t("朋友欠款明细")}
        description={i18n.t("账面原值 / 可回收评估分开记录，零散回款逐笔登记。点击行首箭头查看回款记录。")}
        icon={Users}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus data-icon="inline-start" />
            {i18n.t("登记欠款")}</Button>
        }
      >
        <CardContent>
          {sorted.length === 0 ? (
            <EmptyState
              icon={Users}
              title={i18n.t("还没有债权记录")}
              description={i18n.t("登记第一笔朋友欠款后，这里会显示账面余额与可回收评估的差额。")}
              actionLabel={i18n.t("登记欠款")}
              onAction={openCreate}
              className="py-12"
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12" />
                    <TableHead>{i18n.t("借款人")}</TableHead>
                    <TableHead>{i18n.t("出借日期")}</TableHead>
                    <TableHead className="text-right">{i18n.t("账面原值")}</TableHead>
                    <TableHead className="text-right">{i18n.t("已回款")}</TableHead>
                    <TableHead className="text-right">{i18n.t("账面余额")}</TableHead>
                    <TableHead className="text-right">{i18n.t("可回收评估")}</TableHead>
                    <TableHead className="text-right">{i18n.t("评估回收率")}</TableHead>
                    <TableHead>{i18n.t("备注")}</TableHead>
                    <TableHead className="text-right">{i18n.t("操作")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sorted.map((r) => {
                    const repaid = repaymentSum(r)
                    const bal = balance(r)
                    const rate =
                      bal > 0 ? (r.recoverableEstimate / bal) * 100 : 100
                    const isOpen = expanded === r.id
                    return (
                      <Fragment key={r.id}>
                        <TableRow
                          className="cursor-pointer"
                          onClick={() => setExpanded(isOpen ? undefined : r.id)}
                        >
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={isOpen ? i18n.t("收起回款记录") : i18n.t("展开回款记录")}
                              onClick={(e) => {
                                e.stopPropagation()
                                setExpanded(isOpen ? undefined : r.id)
                              }}
                            >
                              {isOpen ? (
                                <ChevronDown aria-hidden />
                              ) : (
                                <ChevronRight aria-hidden />
                              )}
                            </Button>
                          </TableCell>
                          <TableCell className="font-medium">{r.name}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {r.date}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            <CNY value={r.originalAmount} />
                          </TableCell>
                          <TableCell className="text-right tabular-nums text-chart-2">
                            <CNY value={repaid} />
                          </TableCell>
                          <TableCell className="text-right font-medium tabular-nums">
                            <CNY value={bal} />
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            <CNY value={r.recoverableEstimate} />
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge
                              variant={
                                rate >= 80
                                  ? "secondary"
                                  : rate >= 40
                                    ? "outline"
                                    : "destructive"
                              }
                            >
                              <CopyablePercent value={rate} digits={0} />
                            </Badge>
                          </TableCell>
                          <TableCell className="max-w-32 truncate text-muted-foreground">
                            {r.note || "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            <RowActions>
                              <Button
                                variant="ghost"
                                size="xs"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setRepayTarget(r)
                                  setRepayOpen(true)
                                }}
                              >
                                {i18n.t("回款")}</Button>
                              <ActionButton
                                icon={Pencil}
                                label={i18n.tpl("编辑 {0}", r.name)}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setEditing(r)
                                  setDialogOpen(true)
                                }}
                              />
                              <ActionButton
                                icon={Trash2}
                                label={i18n.tpl("删除 {0}", r.name)}
                                destructive
                                onClick={(e) => {
                                  e.stopPropagation()
                                  confirm({
                                    title: i18n.tpl("删除「{0}」的债权记录？", r.name),
                                    description: i18n.tpl("含 {0} 笔回款，该操作不可撤销。", r.repayments.length),
                                    confirmText: i18n.t("删除"),
                                    variant: "destructive",
                                    onConfirm: () => onDelete(r.id),
                                  })
                                }}
                              />
                            </RowActions>
                          </TableCell>
                        </TableRow>
                        {isOpen ? (
                          <TableRow className="bg-muted/40 hover:bg-muted/40">
                            <TableCell colSpan={10} className="p-4">
                              <div className="flex min-w-[480px] flex-col gap-2">
                                <p className="text-xs font-medium text-muted-foreground">
                                  {r.name} {i18n.t("的回款记录（")}{r.repayments.length} {i18n.t("笔）")}</p>
                                {r.repayments.length ? (
                                  <div className="overflow-x-auto rounded-lg border bg-background">
                                    <Table>
                                      <TableHeader>
                                        <TableRow>
                                          <TableHead>{i18n.t("回款日期")}</TableHead>
                                          <TableHead className="text-right">
                                            {i18n.t("金额")}</TableHead>
                                          <TableHead>{i18n.t("备注")}</TableHead>
                                          <TableHead className="text-right">
                                            {i18n.t("操作")}</TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                        {r.repayments.map((rep) => (
                                          <TableRow key={rep.id}>
                                            <TableCell>{rep.date}</TableCell>
                                            <TableCell className="text-right tabular-nums">
                                              <CNY value={rep.amount} />
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">
                                              {rep.note || "—"}
                                            </TableCell>
                                            <TableCell className="text-right">
                                              <RowActions>
                                                <ActionButton
                                                  icon={Trash2}
                                                  label={i18n.t("删除这笔回款")}
                                                  destructive
                                                  onClick={() =>
                                                    confirm({
                                                      title: i18n.tpl("删除这笔 {0} 的回款记录？", formatCNY(rep.amount)),
                                                      description:
                                                        i18n.t("该操作不可撤销。"),
                                                      confirmText: i18n.t("删除"),
                                                      variant: "destructive",
                                                      onConfirm: () =>
                                                        onUpdate({
                                                          ...r,
                                                          repayments:
                                                            r.repayments.filter(
                                                              (x) =>
                                                                x.id !== rep.id
                                                            ),
                                                        }),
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
                                ) : (
                                  <p className="py-4 text-center text-sm text-muted-foreground">
                                    {i18n.t("还没有回款记录。")}</p>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ) : null}
                      </Fragment>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </TableCard>

      <FriendDialog
        open={dialogOpen}
        onOpenChange={(v) => {
          setDialogOpen(v)
          if (!v) setEditing(undefined)
        }}
        editing={editing}
        onSubmit={editing ? onUpdate : onAdd}
      />

      <RepaymentDialog
        open={repayOpen}
        onOpenChange={(v) => {
          setRepayOpen(v)
          if (!v) setRepayTarget(undefined)
        }}
        record={repayTarget}
        onSubmit={onUpdate}
      />
      {confirmDialog}
    </div>
  )
}
