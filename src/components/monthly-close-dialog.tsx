import { i18n } from "@/i18n"
import { useMemo, useState } from "react"

import { DatePicker } from "@/components/date-picker"
import { EmptyState } from "@/components/empty-state"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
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
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { CNY, CopyableNumber } from "@/components/copyable-number"
import { Wallet } from "lucide-react"

import type {
  AccountTxn,
  AssetAccount,
  CashFlowRecord,
  MonthlyCloseEntry,
  MonthlyCloseRecord,
} from "@/data/types"
import { suggestCashBalances } from "@/lib/cash-account"
import { todayDate } from "@/lib/datetime"
import { formatCNY } from "@/lib/format"

export function MonthlyCloseDialog({
  open,
  onOpenChange,
  onAdd,
  accounts,
  suggestedLiabilities,
  cashFlows,
  closes,
  accountTxns,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdd: (record: MonthlyCloseRecord) => void
  accounts: AssetAccount[]
  suggestedLiabilities: number
  cashFlows: CashFlowRecord[]
  closes: MonthlyCloseRecord[]
  accountTxns: AccountTxn[]
}) {
  const [month, setMonth] = useState("")
  const [date, setDate] = useState("")
  // 每个账户一条快照金额（元，折合人民币），key = accountId
  const [amounts, setAmounts] = useState<Record<string, string>>({})
  const [included, setIncluded] = useState<Record<string, boolean>>({})
  const [liabilities, setLiabilities] = useState("")
  const [note, setNote] = useState("")

  // 打开弹窗 / 账户或建议值变化时，在渲染期间同步重建快照（官方推荐的 props 派生状态模式）
  const [prevKey, setPrevKey] = useState<string | undefined>(undefined)
  const openKey = open ? accounts.map((a) => a.id).join(",") : undefined
  if (openKey !== prevKey) {
    setPrevKey(openKey)
    if (open) {
      const now = new Date()
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      setMonth(
        `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, "0")}`
      )
      setDate(todayDate())
      const nextAmounts: Record<string, string> = {}
      const nextIncluded: Record<string, boolean> = {}
      for (const acc of accounts) {
        nextAmounts[acc.id] = String(Math.round(acc.cnyValue))
        nextIncluded[acc.id] = true
      }
      setAmounts(nextAmounts)
      setIncluded(nextIncluded)
      setLiabilities(Math.round(suggestedLiabilities).toString())
      setNote("")
    }
  }

  const totalAssets = useMemo(
    () =>
      accounts.reduce((sum, acc) => {
        if (!included[acc.id]) return sum
        const value = Number(amounts[acc.id])
        return sum + (Number.isNaN(value) ? 0 : value)
      }, 0),
    [accounts, amounts, included]
  )

  const suggestions = useMemo(
    () =>
      month
        ? suggestCashBalances({
            month,
            accounts,
            closes,
            cashFlows,
            accountTxns,
          })
        : null,
    [month, accounts, closes, cashFlows, accountTxns]
  )
  const suggestionById = useMemo(
    () => new Map((suggestions?.items ?? []).map((item) => [item.accountId, item])),
    [suggestions]
  )

  const cashFlowStats = useMemo(() => {
    let inflow = 0
    let outflow = 0
    for (const c of cashFlows) {
      if (c.month !== month) continue
      if (c.type === "inflow") inflow += c.amount
      else outflow += c.amount
    }
    return { inflow, outflow, net: inflow - outflow }
  }, [cashFlows, month])

  const totalLiabilities = Number(liabilities) || 0
  const netAssets = totalAssets - totalLiabilities
  const hasRecords = cashFlowStats.inflow > 0 || cashFlowStats.outflow > 0

  function handleSubmit() {
    if (!month) return
    const entries: MonthlyCloseEntry[] = accounts
      .filter((acc) => included[acc.id])
      .map((acc) => ({
        accountId: acc.id,
        name: acc.name,
        category: acc.category,
        currency: acc.currency,
        cnyValue: Number(amounts[acc.id]) || 0,
      }))
    onAdd({
      id: `MC-${month.replace("-", "")}`,
      month,
      entries,
      assets: entries.reduce((sum, e) => sum + e.cnyValue, 0),
      liabilities: totalLiabilities,
      netAssets,
      date: date || todayDate(),
      note: note.trim(),
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>{i18n.t("月度扎账（按账户逐个扎）")}</DialogTitle>
          <DialogDescription>
            {i18n.t("每月一次，对每个账户单独登记期末余额快照；与日常收支记账区分。")}</DialogDescription>
        </DialogHeader>

        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="mc-month">{i18n.t("扎账月份")}</FieldLabel>
              <Input
                id="mc-month"
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="mc-date">{i18n.t("扎账日期")}</FieldLabel>
              <DatePicker id="mc-date" value={date} onChange={setDate} />
            </Field>
          </div>

          <Field>
            <FieldLabel>{i18n.t("各账户期末余额（元，折合人民币）")}</FieldLabel>
            <FieldDescription>
              {i18n.t("已默认带出最后一次扎账金额，逐个核对后修改。现金账户会给出建议余额，不会自动覆盖。")}</FieldDescription>
            {accounts.length === 0 ? (
              <EmptyState
                icon={Wallet}
                title={i18n.t("还没有资产账户")}
                description={i18n.t("请先在「资产账户」中录入账户，再回来做月度扎账。")}
                className="py-8"
              />
            ) : (
              <div className="flex max-h-64 flex-col gap-1 overflow-y-auto rounded-lg border p-2">
                {accounts.map((acc) => {
                  const checked = included[acc.id] ?? false
                  return (
                    <label
                      key={acc.id}
                      className="flex items-center gap-3 rounded-md p-2 transition-colors hover:bg-muted/50"
                    >
                      <Checkbox
                        id={`mc-account-${acc.id}`}
                        checked={checked}
                        aria-label={i18n.tpl("纳入扎账：{0}", acc.name)}
                        onCheckedChange={(next) =>
                          setIncluded((prev) => ({
                            ...prev,
                            [acc.id]: next === true,
                          }))
                        }
                      />
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="truncate text-sm font-medium">
                          {acc.name}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Badge variant="outline" className="text-[10px]">
                            {acc.category}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {acc.currency}
                          </span>
                        </span>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Input
                          type="number"
                          inputMode="decimal"
                          aria-label={i18n.tpl("{0} 期末余额", acc.name)}
                          className="w-36 text-right tabular-nums"
                          value={amounts[acc.id] ?? ""}
                          disabled={!checked}
                          onChange={(e) =>
                            setAmounts((prev) => ({
                              ...prev,
                              [acc.id]: e.target.value,
                            }))
                          }
                        />
                        {suggestionById.get(acc.id) ? (
                          <button
                            type="button"
                            className="text-[11px] text-muted-foreground underline-offset-2 hover:underline"
                            disabled={!checked}
                            onClick={() =>
                              setAmounts((prev) => ({
                                ...prev,
                                [acc.id]: String(
                                  Math.round(suggestionById.get(acc.id)!.suggested)
                                ),
                              }))
                            }
                          >
                            {i18n.tpl("建议 {0}", formatCNY(suggestionById.get(acc.id)!.suggested))}
                          </button>
                        ) : null}
                      </div>
                    </label>
                  )
                })}
              </div>
            )}
          </Field>

          {month ? (
            <Card size="sm">
              <CardContent className="flex flex-col gap-2">
                <Alert>
                  <AlertTitle>{month} {i18n.t("本月现金流参考")}</AlertTitle>
                  <AlertDescription>
                    {i18n.t("流入")} <CNY value={cashFlowStats.inflow} /> {i18n.t("· 流出")}{" "}
                    <CNY value={cashFlowStats.outflow} /> {i18n.t("· 净")}{" "}
                    <CNY value={cashFlowStats.net} signed />
                    {!hasRecords
                      ? i18n.t(" — 当月暂无现金流记录，可在「现金流」模块补录后再来扎账。")
                      : ""}
                    {suggestions && suggestions.unspecifiedCount > 0
                      ? i18n.tpl(
                          " 另有 {0} 笔未指定账户，未计入建议余额。",
                          suggestions.unspecifiedCount
                        )
                      : ""}
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="mc-assets">{i18n.t("总资产（元）")}</FieldLabel>
              <Input
                id="mc-assets"
                value={Math.round(totalAssets)}
                readOnly
                className="bg-muted tabular-nums"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="mc-liabilities">{i18n.t("总负债（元）")}</FieldLabel>
              <Input
                id="mc-liabilities"
                type="number"
                inputMode="decimal"
                value={liabilities}
                onChange={(e) => setLiabilities(e.target.value)}
                className="tabular-nums"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="mc-net">{i18n.t("净资产（元）")}</FieldLabel>
              <CopyableNumber value={netAssets} digits={2}>
                <Input
                  id="mc-net"
                  value={formatCNY(netAssets)}
                  readOnly
                  className="bg-muted tabular-nums"
                />
              </CopyableNumber>
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="mc-note">{i18n.t("备注")}</FieldLabel>
            <Input
              id="mc-note"
              placeholder={i18n.t("如：根据 8 月标准化账单录入")}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
        </FieldGroup>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {i18n.t("取消")}</Button>
          <Button onClick={handleSubmit} disabled={!month || accounts.length === 0}>
            {i18n.t("保存扎账")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
