import { i18n } from "@/i18n"
import { Fragment, useMemo, useState } from "react"
import { Check, ChevronDown, ChevronRight, CircleHelp, Scale, TrendingDown, TrendingUp } from "lucide-react"
import { toast } from "sonner"

import { TableCard } from "@/components/table-card"
import { EmptyState } from "@/components/empty-state"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
  type AssetAccount,
  type CashFlowRecord,
  type MonthlyCloseRecord,
  type ReconcileReason,
  type ReconcileRecord,
  type ReconcileStatus,
} from "@/data/types"
import { unspecifiedNet } from "@/lib/cash-account"
import { monthLabel } from "@/lib/format"
import { nowRecordedAt } from "@/lib/datetime"
import {
  buildReconcileMonths,
  plugAdjustment,
  type GapKind,
  type ReconcileMonth,
} from "@/lib/reconcile"
import { cn } from "@/lib/utils"

function getReasonLabel(): Record<Exclude<ReconcileReason, "">, string> {
  return {
  valuation: i18n.t("估值变动"),
  liability: i18n.t("负债变动"),
}
}


function getKindLabel(): Record<GapKind, string> {
  return {
  matched: i18n.t("对齐"),
  short: i18n.t("少了"),
  over: i18n.t("多了"),
}
}




function isSettled(row: ReconcileMonth) {
  return row.status === "matched" || row.status === "pending" || row.adjustment !== 0
}

function resultLabel(row: ReconcileMonth) {
  if (row.status === "matched" && row.kind === "matched") return i18n.t("已对平")
  if (row.status === "pending") return i18n.t("待查")
  if (row.kind !== "matched") return i18n.t("待确认")
  if (row.reason) return getReasonLabel()[row.reason]
  return getKindLabel()[row.kind]
}

function Line({
  label,
  value,
  muted,
  indent,
  emphasis,
}: {
  label: string
  value: number
  muted?: boolean
  indent?: boolean
  emphasis?: boolean
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-4 tabular-nums",
        emphasis ? "text-sm font-medium" : "text-sm",
        muted && "text-muted-foreground",
        indent && "pl-4 text-xs"
      )}
    >
      <span>{label}</span>
      <CNY value={value} signed />
    </div>
  )
}

function FillDialog({
  open,
  onOpenChange,
  row,
  accounts,
  onCash,
  onAccount,
  onDone,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  row: ReconcileMonth
  accounts: AssetAccount[]
  onCash: (record: CashFlowRecord) => void
  onAccount: (record: AccountTxn) => void
  onDone?: () => void
}) {
  const income = row.kind === "over"
  const [target, setTarget] = useState("cash")
  const [amount, setAmount] = useState("")
  const [note, setNote] = useState("")
  const [submitted, setSubmitted] = useState(false)

  const [prevKey, setPrevKey] = useState<string | undefined>(undefined)
  const openKey = open ? `${row.month}:${row.kind}:${row.gap}` : undefined
  if (openKey !== prevKey) {
    setPrevKey(openKey)
    if (open) {
      setTarget("cash")
      setAmount(Math.abs(row.gap).toFixed(2))
      setNote(income ? i18n.t("对账补记收入") : i18n.t("对账补记支出"))
      setSubmitted(false)
    }
  }

  const parsed = Number(amount)
  const amountInvalid = submitted && (!parsed || parsed <= 0)

  function handleSubmit() {
    setSubmitted(true)
    if (!parsed || parsed <= 0) return
    const date = `${row.month}-28`
    if (target === "cash") {
      onCash({
        id: `CF-${Date.now()}`,
        date,
        month: row.month,
        type: income ? "inflow" : "outflow",
        category: income ? i18n.t("其他收入") : i18n.t("其他支出"),
        amount: parsed,
        note: note.trim(),
        recordedAt: nowRecordedAt(),
      })
    } else {
      onAccount({
        id: `AT-${Date.now()}`,
        date,
        month: row.month,
        kind: income ? "income" : "expense",
        accountId: target,
        counterAccountId: "",
        amount: parsed,
        note: note.trim(),
      })
    }
    onOpenChange(false)
    onDone?.()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{income ? i18n.t("补记收入") : i18n.t("补记支出")}</DialogTitle>
          <DialogDescription>
            {i18n.t("待确认")} <CNY value={row.gap} signed />{i18n.t("。补进现金流或某一个资产账户，只补一边。")}</DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="recon-target">{i18n.t("记到")}</FieldLabel>
            <Select value={target} onValueChange={setTarget}>
              <SelectTrigger id="recon-target" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>{i18n.t("记到哪里")}</SelectLabel>
                  <SelectItem value="cash">{i18n.t("现金流")}</SelectItem>
                  {accounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
          <Field data-invalid={amountInvalid}>
            <FieldLabel htmlFor="recon-amount">{i18n.t("金额（元）")}</FieldLabel>
            <Input
              id="recon-amount"
              type="number"
              inputMode="decimal"
              value={amount}
              aria-invalid={amountInvalid}
              onChange={(e) => setAmount(e.target.value)}
              className="tabular-nums"
            />
            {amountInvalid ? <FieldError>{i18n.t("金额需大于 0")}</FieldError> : null}
          </Field>
          <Field>
            <FieldLabel htmlFor="recon-note">{i18n.t("备注")}</FieldLabel>
            <Input
              id="recon-note"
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

function periodOf<T extends { month: string; date: string }>(
  items: T[],
  row: ReconcileMonth
) {
  return items
    .filter((item) => item.month > row.previousMonth && item.month <= row.month)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
}

function ReconcileDetail({
  row,
  cashFlows,
  accountTxns,
  accounts,
  onSave,
  onAddCashFlow,
  onAddAccountTxn,
  onCollapse,
}: {
  row: ReconcileMonth
  cashFlows: CashFlowRecord[]
  accountTxns: AccountTxn[]
  accounts: AssetAccount[]
  onSave: (record: ReconcileRecord) => void
  onAddCashFlow: (record: CashFlowRecord) => void
  onAddAccountTxn: (record: AccountTxn) => void
  onCollapse: () => void
}) {
  const [fillOpen, setFillOpen] = useState(false)
  const flows = periodOf(cashFlows, row)
  const txns = periodOf(accountTxns, row)
  const unspecified = unspecifiedNet(flows)
  const staleConfirm = row.status === "matched" && row.kind !== "matched"
  const hasValuationRows = row.valuationItems.some(
    (item) => item.closeDelta !== 0 || item.bookedNet !== 0 || item.transferNet !== 0 || item.valuation !== 0
  )

  function nameOf(id: string) {
    return accounts.find((a) => a.id === id)?.name ?? i18n.t("已删除账户")
  }

  function save(patch: Partial<ReconcileRecord> & { status: ReconcileStatus }) {
    onSave({
      id: `RC-${row.month}`,
      month: row.month,
      status: patch.status,
      adjustment: patch.adjustment ?? row.storedAdjustment,
      reason: patch.reason ?? row.storedReason,
      note: patch.note ?? row.note,
    })
  }

  function explainWith(reason: Exclude<ReconcileReason, "">) {
    const amount = plugAdjustment(row)
    save({
      status: "open",
      adjustment: amount,
      reason,
      note: getReasonLabel()[reason],
    })
    toast.success(i18n.tpl("已用{0}填平", getReasonLabel()[reason]), {
      description: <CNY value={amount} signed />,
    })
    onCollapse()
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <div className="flex max-w-md flex-col gap-1">
        <Line label={i18n.t("环比净资产")} value={row.netAssetDelta} emphasis />
        <Line label={i18n.t("现金流净额")} value={row.cashNet} muted />
        <Line label={i18n.t("账户收支净额")} value={row.accountNet} muted />
        <Line label={i18n.t("估值变动")} value={row.autoValuation} muted />
        {row.valuationApplied
          ? row.valuationItems
              .filter((item) => item.valuation !== 0)
              .map((item) => (
                <Line
                  key={item.accountId}
                  label={item.name}
                  value={item.valuation}
                  muted
                  indent
                />
              ))
          : null}
        <Line label={i18n.t("对账调整")} value={row.adjustment} muted />
        <div className="flex items-baseline justify-between gap-4 border-t pt-1 text-sm font-medium tabular-nums">
          <span>{i18n.t("待确认")}</span>
          <CNY value={row.gap} signed />
        </div>
      </div>
      <p className="text-xs text-pretty text-muted-foreground">
        {monthLabel(row.previousMonth)} → {monthLabel(row.month)}
        {i18n.t("。等式为环比净资产 = 现金流净额 + 账户收支净额 + 估值变动 + 对账调整\n        。现金流 流入")}<CNY value={row.cashIn} /> {i18n.t("− 流出")} <CNY value={row.cashOut} />
        {i18n.t("，账户收支 收入")} <CNY value={row.accountIn} /> {i18n.t("− 支出")} <CNY value={row.accountOut} />
        {row.reason ? i18n.tpl("，调整为{0}", getReasonLabel()[row.reason]) : ""}
        {i18n.t("。估值变动按投资账户月末扎账差额，减去已记收支和转账后自动计算；现金账户不计入。\n        转账")}<CNY value={row.transferTotal} /> {i18n.t("不计入账户收支。")}</p>
      {unspecified.count > 0 ? (
        <p className="text-xs text-pretty text-muted-foreground">
          {i18n.tpl(
            "这期间有 {0} 笔现金流未指定账户，净额",
            unspecified.count
          )}{" "}
          <CNY value={unspecified.net} signed />
          {i18n.t("。账户标注只用于扎账建议，不改变上面的对账等式。")}
        </p>
      ) : null}
      {row.supersededValuationAdjustment !== 0 ? (
        <p className="text-xs text-pretty text-muted-foreground">
          {i18n.t("原先把")} <CNY value={row.supersededValuationAdjustment} signed /> {i18n.t("整笔记成估值变动，已改为按账户自动拆出，这笔填平不再计入等式。")}</p>
      ) : null}
      {!row.valuationApplied && row.valuationTotal !== 0 ? (
        <p className="text-xs text-pretty text-muted-foreground">
          {i18n.t("投资账户扎账与已记收支相差")} <CNY value={row.valuationTotal} signed />
          {i18n.t("，但本月等式已经对齐，这笔残差没有计入估值变动。")}</p>
      ) : null}

      {row.kind === "matched" ? (
        <Alert>
          <Check />
          <AlertTitle>{i18n.t("对齐")}</AlertTitle>
          <AlertDescription>
            {row.autoValuation !== 0
              ? i18n.t("扎账变动已经被现金流、账户收支和自动估值解释完。")
              : i18n.t("扎账变动已经被流水解释完。")}
          </AlertDescription>
        </Alert>
      ) : null}
      {row.kind === "short" ? (
        <Alert variant="destructive">
          <TrendingDown />
          <AlertTitle>
            {i18n.t("待确认")} <CNY value={Math.abs(row.gap)} />
          </AlertTitle>
          <AlertDescription>
            {i18n.t("去掉自动算出的估值变动后，还少这些钱。漏记了支出，或现金账户有未入账的变动。")}</AlertDescription>
        </Alert>
      ) : null}
      {row.kind === "over" ? (
        <Alert>
          <TrendingUp />
          <AlertTitle>
            {i18n.t("待确认")} <CNY value={row.gap} />
          </AlertTitle>
          <AlertDescription>
            {i18n.t("去掉自动算出的估值变动后，还多这些钱。漏记了收入，或现金账户有未入账的变动，或还款只记了现金流出、负债也减少了。")}</AlertDescription>
        </Alert>
      ) : null}
      {staleConfirm ? (
        <Alert variant="destructive">
          <CircleHelp />
          <AlertTitle>{i18n.t("之前确认过，但数字又对不上了")}</AlertTitle>
          <AlertDescription>{i18n.t("撤销标记后按现在的差额重新处理。")}</AlertDescription>
        </Alert>
      ) : null}

      {hasValuationRows ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-muted-foreground">{i18n.t("估值变动明细")}</p>
          <div className="overflow-x-auto rounded-lg border bg-background">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{i18n.t("账户")}</TableHead>
                  <TableHead className="text-right">{i18n.t("上月末")}</TableHead>
                  <TableHead className="text-right">{i18n.t("本月末")}</TableHead>
                  <TableHead className="text-right">{i18n.t("扎账变动")}</TableHead>
                  <TableHead className="text-right">{i18n.t("已记收支")}</TableHead>
                  <TableHead className="text-right">{i18n.t("转账")}</TableHead>
                  <TableHead className="text-right">{i18n.t("估值变动")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {row.valuationItems.map((item) => (
                  <TableRow key={item.accountId}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      <CNY value={item.previous} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <CNY value={item.current} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <CNY value={item.closeDelta} signed />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <CNY value={item.bookedNet} signed />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <CNY value={item.transferNet} signed />
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      <CNY value={item.valuation} signed />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {row.kind === "short" ? (
          <Button size="sm" onClick={() => setFillOpen(true)}>
            {i18n.t("补记支出")}</Button>
        ) : null}
        {row.kind === "over" ? (
          <Button size="sm" onClick={() => setFillOpen(true)}>
            {i18n.t("补记收入")}</Button>
        ) : null}
        {row.kind !== "matched" ? (
          <>
            <Button size="sm" variant="outline" onClick={() => explainWith("liability")}>
              {i18n.t("记为负债变动")}</Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                save({ status: "pending", note: i18n.t("待查") })
                toast.success(i18n.t("已标为待查"))
                onCollapse()
              }}
            >
              {i18n.t("标为待查")}</Button>
          </>
        ) : null}
        {row.kind === "matched" && row.status !== "matched" ? (
          <Button
            size="sm"
            onClick={() => {
              save({ status: "matched", note: row.note || i18n.t("已对齐") })
              toast.success(i18n.tpl("{0} 已确认对齐", monthLabel(row.month)))
              onCollapse()
            }}
          >
            <Check data-icon="inline-start" />
            {i18n.t("确认对平")}</Button>
        ) : null}
        {row.adjustment !== 0 ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              save({ status: "open", adjustment: 0, reason: "", note: "" })
              toast.success(i18n.t("已撤销调整"))
            }}
          >
            {i18n.t("撤销调整")}</Button>
        ) : null}
        {row.supersededValuationAdjustment !== 0 ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              save({ status: "open", adjustment: 0, reason: "", note: "" })
              toast.success(i18n.t("已撤销原估值填平"))
            }}
          >
            {i18n.t("撤销原估值填平")}</Button>
        ) : null}
        {row.status !== "open" ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              save({ status: "open" })
              toast.success(i18n.t("已撤销标记"))
            }}
          >
            {i18n.t("撤销标记")}</Button>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium text-muted-foreground">
          {i18n.t("现金流")} {flows.length} {i18n.t("笔")}</p>
        {flows.length === 0 ? (
          <p className="text-sm text-muted-foreground">{i18n.t("这期间没有现金流。")}</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border bg-background">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{i18n.t("日期")}</TableHead>
                  <TableHead>{i18n.t("分类")}</TableHead>
                  <TableHead className="text-right">{i18n.t("金额")}</TableHead>
                  <TableHead>{i18n.t("备注")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {flows.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-muted-foreground">{item.date}</TableCell>
                    <TableCell>{item.category}</TableCell>
                    <TableCell
                      className={cn(
                        "text-right font-medium tabular-nums",
                        item.type === "inflow" ? "text-chart-2" : "text-destructive"
                      )}
                    >
                      <CNY value={item.type === "inflow" ? item.amount : -item.amount} signed />
                    </TableCell>
                    <TableCell className="max-w-48 truncate text-muted-foreground">
                      {item.note || "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium text-muted-foreground">
          {i18n.t("账户收支")} {txns.length} {i18n.t("笔")}{row.transferTotal > 0 ? <> {i18n.t("· 转账")} <CNY value={row.transferTotal} /> {i18n.t("不计")}</> : null}
        </p>
        {txns.length === 0 ? (
          <p className="text-sm text-muted-foreground">{i18n.t("这期间没有账户收支。")}</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border bg-background">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{i18n.t("日期")}</TableHead>
                  <TableHead>{i18n.t("类型")}</TableHead>
                  <TableHead>{i18n.t("账户")}</TableHead>
                  <TableHead className="text-right">{i18n.t("金额")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {txns.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-muted-foreground">{item.date}</TableCell>
                    <TableCell>
                      <Badge variant={item.kind === "transfer" ? "outline" : "secondary"}>
                        {accountTxnKindLabel[item.kind]}
                        {item.kind === "transfer" ? i18n.t(" · 不计") : ""}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {item.kind === "transfer"
                        ? `${nameOf(item.accountId)} → ${nameOf(item.counterAccountId)}`
                        : nameOf(item.accountId)}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right font-medium tabular-nums",
                        item.kind === "income" && "text-chart-2",
                        item.kind === "expense" && "text-destructive"
                      )}
                    >
                      {item.kind === "transfer"
                        ? <CNY value={item.amount} />
                        : <CNY value={item.kind === "income" ? item.amount : -item.amount} signed />}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <FillDialog
        open={fillOpen}
        onOpenChange={setFillOpen}
        row={row}
        accounts={accounts}
        onCash={onAddCashFlow}
        onAccount={onAddAccountTxn}
        onDone={onCollapse}
      />
    </div>
  )
}

export function Reconcile({
  closes,
  cashFlows,
  accountTxns,
  accounts,
  marks,
  onSave,
  onAddCashFlow,
  onAddAccountTxn,
}: {
  closes: MonthlyCloseRecord[]
  cashFlows: CashFlowRecord[]
  accountTxns: AccountTxn[]
  accounts: AssetAccount[]
  marks: ReconcileRecord[]
  onSave: (record: ReconcileRecord) => void
  onAddCashFlow: (record: CashFlowRecord) => void
  onAddAccountTxn: (record: AccountTxn) => void
}) {
  const rows = useMemo(
    () => buildReconcileMonths(closes, cashFlows, accountTxns, marks, accounts),
    [closes, cashFlows, accountTxns, marks, accounts]
  )
  const [expanded, setExpanded] = useState<string | undefined>(
    () => rows.find((row) => !isSettled(row))?.month
  )

  const openMonth =
    expanded && rows.some((row) => row.month === expanded) ? expanded : undefined

  if (rows.length === 0) {
    return (
      <div data-tour="reconcile-board">
        <EmptyState
          icon={Scale}
          title={i18n.t("还不能对账")}
          description={i18n.t("至少要有两个月的扎账，才能算环比净资产。")}
          className="py-16"
        />
      </div>
    )
  }

  return (
    <div data-tour="reconcile-board">
      <TableCard
        title={i18n.t("月度对账")}
        description={i18n.t("每个月一行。估值变动由投资账户自动算出，剩余差额待确认。")}
        icon={Scale}
      >
        <div className="overflow-x-auto px-(--card-spacing) pb-(--card-spacing)">
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12" />
                <TableHead>{i18n.t("月份")}</TableHead>
                <TableHead className="text-right">{i18n.t("环比净资产")}</TableHead>
                <TableHead className="text-right">{i18n.t("估值变动")}</TableHead>
                <TableHead className="text-right">{i18n.t("已解释")}</TableHead>
                <TableHead className="text-right">{i18n.t("待确认")}</TableHead>
                <TableHead>{i18n.t("结果")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((item) => {
                const isOpen = openMonth === item.month
                return (
                  <Fragment key={item.month}>
                    <TableRow
                      className="cursor-pointer"
                      onClick={() => setExpanded(isOpen ? undefined : item.month)}
                    >
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={isOpen ? i18n.t("收起明细") : i18n.t("展开明细")}
                          onClick={(e) => {
                            e.stopPropagation()
                            setExpanded(isOpen ? undefined : item.month)
                          }}
                        >
                          {isOpen ? <ChevronDown aria-hidden /> : <ChevronRight aria-hidden />}
                        </Button>
                      </TableCell>
                      <TableCell className="font-medium">{monthLabel(item.month)}</TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        <CNY value={item.netAssetDelta} signed />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <CNY value={item.autoValuation} signed />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <CNY value={item.explained} signed />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <CNY value={item.gap} signed />
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.kind === "matched"
                              ? "secondary"
                              : item.kind === "short"
                                ? "destructive"
                                : "outline"
                          }
                        >
                          {resultLabel(item)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                    {isOpen ? (
                      <TableRow className="bg-muted/40 hover:bg-muted/40">
                        <TableCell colSpan={7} className="p-4 whitespace-normal">
                          <ReconcileDetail
                            row={item}
                            cashFlows={cashFlows}
                            accountTxns={accountTxns}
                            accounts={accounts}
                            onSave={onSave}
                            onAddCashFlow={onAddCashFlow}
                            onAddAccountTxn={onAddAccountTxn}
                            onCollapse={() => setExpanded(undefined)}
                          />
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                )
              })}
            </TableBody>
          </Table>
        </div>
        </div>
      </TableCard>
    </div>
  )
}
