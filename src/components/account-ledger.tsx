import { i18n } from "@/i18n"
import { useMemo, useState } from "react"
import { ArrowLeftRight, Pencil, Plus, Trash2 } from "lucide-react"

import { ActionButton, RowActions } from "@/components/action-button"
import { DatePicker } from "@/components/date-picker"
import { EmptyState } from "@/components/empty-state"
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
import { CNY } from "@/components/copyable-number"

import {
  accountTxnKindLabel,
  type AccountTxn,
  type AccountTxnKind,
  type AssetAccount,
} from "@/data/types"
import { todayDate } from "@/lib/datetime"
import { formatCNY } from "@/lib/format"
import { cn } from "@/lib/utils"

const today = todayDate

const KINDS: AccountTxnKind[] = ["income", "expense", "transfer"]

function AccountTxnDialog({
  open,
  onOpenChange,
  accounts,
  editing,
  presetAccountId,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  accounts: AssetAccount[]
  editing?: AccountTxn
  presetAccountId?: string
  onSubmit: (record: AccountTxn) => void
}) {
  const [kind, setKind] = useState<AccountTxnKind>("transfer")
  const [accountId, setAccountId] = useState("")
  const [counterAccountId, setCounterAccountId] = useState("")
  const [amount, setAmount] = useState("")
  const [date, setDate] = useState("")
  const [note, setNote] = useState("")
  const [submitted, setSubmitted] = useState(false)

  const [prevOpenKey, setPrevOpenKey] = useState<string | undefined>(undefined)
  const openKey = open
    ? `${editing?.id ?? "__new__"}:${presetAccountId ?? ""}`
    : undefined
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey)
    if (open) {
      setSubmitted(false)
      setKind(editing?.kind ?? "transfer")
      setAccountId(editing?.accountId ?? presetAccountId ?? accounts[0]?.id ?? "")
      setCounterAccountId(editing?.counterAccountId ?? "")
      setAmount(editing ? String(editing.amount) : "")
      setDate(editing?.date ?? today())
      setNote(editing?.note ?? "")
    }
  }

  const parsedAmount = Number(amount)
  const amountInvalid = submitted && (!parsedAmount || parsedAmount <= 0)
  const accountInvalid = submitted && !accountId
  const counterInvalid =
    kind === "transfer" &&
    submitted &&
    (!counterAccountId || counterAccountId === accountId)

  function handleSubmit() {
    setSubmitted(true)
    const value = Number(amount)
    if (!accountId || !value || value <= 0) return
    if (kind === "transfer" && (!counterAccountId || counterAccountId === accountId)) {
      return
    }
    const d = date || today()
    onSubmit({
      id: editing?.id ?? `AT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      date: d,
      month: d.slice(0, 7),
      kind,
      accountId,
      counterAccountId: kind === "transfer" ? counterAccountId : "",
      amount: value,
      note: note.trim(),
    })
    onOpenChange(false)
  }

  const accountLabel =
    kind === "transfer" ? i18n.t("转出账户") : kind === "income" ? i18n.t("入账账户") : i18n.t("支出账户")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{editing ? i18n.t("编辑账户收支") : i18n.t("记一笔账户收支")}</DialogTitle>
          <DialogDescription>
            {i18n.t("针对某个资产账户记收入、支出，或在两个账户之间转账。例如从支付宝余额宝转入\n            1800 到基金账户。流水只做记录，不会改写扎账快照。")}</DialogDescription>
        </DialogHeader>

        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="at-kind">{i18n.t("类型")}</FieldLabel>
              <Select
                value={kind}
                onValueChange={(v) => setKind(v as AccountTxnKind)}
              >
                <SelectTrigger id="at-kind" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>{i18n.t("类型")}</SelectLabel>
                    {KINDS.map((k) => (
                      <SelectItem key={k} value={k}>
                        {accountTxnKindLabel[k]}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field data-invalid={accountInvalid}>
              <FieldLabel htmlFor="at-account">{accountLabel}</FieldLabel>
              <Select value={accountId} onValueChange={setAccountId}>
                <SelectTrigger id="at-account" className="w-full">
                  <SelectValue placeholder={i18n.t("选择账户")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>{i18n.t("资产账户")}</SelectLabel>
                    {accounts.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {accountInvalid ? <FieldError>{i18n.t("请选择账户")}</FieldError> : null}
            </Field>
          </div>

          {kind === "transfer" ? (
            <Field data-invalid={counterInvalid}>
              <FieldLabel htmlFor="at-counter">{i18n.t("转入账户")}</FieldLabel>
              <Select value={counterAccountId} onValueChange={setCounterAccountId}>
                <SelectTrigger id="at-counter" className="w-full">
                  <SelectValue placeholder={i18n.t("选择转入账户")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>{i18n.t("资产账户")}</SelectLabel>
                    {accounts
                      .filter((a) => a.id !== accountId)
                      .map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.name}
                        </SelectItem>
                      ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {counterInvalid ? (
                <FieldError>{i18n.t("请选择另一个账户")}</FieldError>
              ) : null}
            </Field>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={amountInvalid}>
              <FieldLabel htmlFor="at-amount">{i18n.t("金额（元）")}</FieldLabel>
              <Input
                id="at-amount"
                type="number"
                inputMode="decimal"
                placeholder="1800"
                value={amount}
                aria-invalid={amountInvalid}
                onChange={(e) => setAmount(e.target.value)}
                className="tabular-nums"
              />
              {amountInvalid ? <FieldError>{i18n.t("金额需大于 0")}</FieldError> : null}
            </Field>

            <Field>
              <FieldLabel htmlFor="at-date">{i18n.t("日期")}</FieldLabel>
              <DatePicker id="at-date" value={date} onChange={setDate} />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="at-note">{i18n.t("备注")}</FieldLabel>
            <Input
              id="at-note"
              placeholder={i18n.t("如：余额宝转入基金")}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
        </FieldGroup>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {i18n.t("取消")}</Button>
          <Button onClick={handleSubmit} disabled={accounts.length === 0}>
            {editing ? i18n.t("保存修改") : i18n.t("保存")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function AccountLedger({
  accounts,
  records,
  onAdd,
  onUpdate,
  onDelete,
  openRequest,
}: {
  accounts: AssetAccount[]
  records: AccountTxn[]
  onAdd: (record: AccountTxn) => void
  onUpdate: (record: AccountTxn) => void
  onDelete: (id: string) => void
  /** 从账户行点「记一笔」时带上账户，id 变化即打开弹窗 */
  openRequest?: { id: string; accountId: string } | null
}) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<AccountTxn | undefined>()
  const [presetAccountId, setPresetAccountId] = useState<string | undefined>()
  const { confirm, confirmDialog } = useConfirm()

  const [prevRequestId, setPrevRequestId] = useState<string | undefined>()
  if (openRequest && openRequest.id !== prevRequestId) {
    setPrevRequestId(openRequest.id)
    setEditing(undefined)
    setPresetAccountId(openRequest.accountId)
    setOpen(true)
  }

  const names = useMemo(() => {
    const map = new Map(accounts.map((a) => [a.id, a.name]))
    return (id: string) => map.get(id) ?? i18n.t("已删除账户")
  }, [accounts])

  const sorted = useMemo(
    () => [...records].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    [records]
  )

  function openCreate() {
    setEditing(undefined)
    setPresetAccountId(undefined)
    setOpen(true)
  }

  function describe(record: AccountTxn) {
    if (record.kind === "transfer") {
      return `${names(record.accountId)} → ${names(record.counterAccountId)}`
    }
    return names(record.accountId)
  }

  return (
    <>
      <TableCard
        title={i18n.t("账户收支")}
        description={i18n.t("按资产账户记收入、支出，或账户之间的转账。不改写扎账快照。")}
        icon={ArrowLeftRight}
        actions={
          <Button size="sm" onClick={openCreate} disabled={accounts.length === 0}>
            <Plus data-icon="inline-start" />
            {i18n.t("记一笔")}</Button>
        }
      >
        <CardContent>
          {sorted.length === 0 ? (
            <EmptyState
              icon={ArrowLeftRight}
              title={i18n.t("还没有账户收支")}
              description={i18n.t("例如：从支付宝余额宝转入 1800 到基金账户。期末余额仍在月度扎账里更新。")}
              actionLabel={accounts.length > 0 ? i18n.t("记一笔") : undefined}
              onAction={accounts.length > 0 ? openCreate : undefined}
              className="py-12"
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{i18n.t("日期")}</TableHead>
                    <TableHead>{i18n.t("类型")}</TableHead>
                    <TableHead>{i18n.t("账户")}</TableHead>
                    <TableHead className="text-right">{i18n.t("金额")}</TableHead>
                    <TableHead>{i18n.t("备注")}</TableHead>
                    <TableHead className="text-right">{i18n.t("操作")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sorted.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="text-muted-foreground">{r.date}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            r.kind === "expense"
                              ? "outline"
                              : r.kind === "transfer"
                                ? "secondary"
                                : "default"
                          }
                        >
                          {accountTxnKindLabel[r.kind]}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">{describe(r)}</TableCell>
                      <TableCell
                        className={cn(
                          "text-right font-medium tabular-nums",
                          r.kind === "income" && "text-chart-2",
                          r.kind === "expense" && "text-destructive"
                        )}
                      >
                        {r.kind === "transfer"
                          ? <CNY value={r.amount} />
                          : <CNY value={r.kind === "income" ? r.amount : -r.amount} signed />}
                      </TableCell>
                      <TableCell className="max-w-48 truncate text-muted-foreground">
                        {r.note || "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <RowActions>
                          <ActionButton
                            icon={Pencil}
                            label={i18n.t("编辑这笔收支")}
                            onClick={() => {
                              setPresetAccountId(undefined)
                              setEditing(r)
                              setOpen(true)
                            }}
                          />
                          <ActionButton
                            icon={Trash2}
                            label={i18n.t("删除这笔收支")}
                            destructive
                            onClick={() =>
                              confirm({
                                title: i18n.t("删除这笔账户收支？"),
                                description: `${r.date} · ${describe(r)} · ${formatCNY(r.amount)}`,
                                confirmText: i18n.t("删除"),
                                variant: "destructive",
                                onConfirm: () => onDelete(r.id),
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

      <AccountTxnDialog
        open={open}
        onOpenChange={setOpen}
        accounts={accounts}
        editing={editing}
        presetAccountId={presetAccountId}
        onSubmit={(record) => {
          if (editing) onUpdate(record)
          else onAdd(record)
        }}
      />
      {confirmDialog}
    </>
  )
}
