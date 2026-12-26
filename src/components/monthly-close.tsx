import { i18n } from "@/i18n"
import { Fragment, useMemo, useState } from "react"
import { ChevronDown, ChevronRight, FileCheck, Plus, Trash2 } from "lucide-react"

import { ActionButton, RowActions } from "@/components/action-button"
import { EmptyState } from "@/components/empty-state"
import { TableCard } from "@/components/table-card"
import { useConfirm } from "@/components/confirm-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { MonthlyCloseDialog } from "@/components/monthly-close-dialog"
import { CNY } from "@/components/copyable-number"
import type {
  AccountTxn,
  AssetAccount,
  CashFlowRecord,
  MonthlyCloseRecord,
} from "@/data/types"

function deltaBadge(current: number, previous: number | undefined) {
  if (previous === undefined) return null
  const diff = current - previous
  if (diff > 0) {
    return <Badge variant="secondary"><CNY value={diff} signed /></Badge>
  }
  if (diff < 0) {
    return <Badge variant="destructive"><CNY value={diff} signed /></Badge>
  }
  return <Badge variant="outline">{i18n.t("持平")}</Badge>
}

export function MonthlyClose({
  records,
  onAdd,
  onDelete,
  accounts,
  suggestedLiabilities,
  cashFlows,
  closes,
  accountTxns,
}: {
  records: MonthlyCloseRecord[]
  onAdd: (record: MonthlyCloseRecord) => void
  onDelete: (month: string) => void
  accounts: AssetAccount[]
  suggestedLiabilities: number
  cashFlows: CashFlowRecord[]
  closes: MonthlyCloseRecord[]
  accountTxns: AccountTxn[]
}) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [expanded, setExpanded] = useState<string>()
  const { confirm, confirmDialog } = useConfirm()

  const sorted = useMemo(
    () => [...records].sort((a, b) => (a.month < b.month ? 1 : -1)),
    [records]
  )

  return (
    <TableCard
      title={i18n.t("月度扎账")}
      description={i18n.t("每月一次，按账户逐个登记期末余额快照。点击行首箭头查看当月各账户明细。")}
      icon={FileCheck}
      actions={
        <Button size="sm" data-tour="ledger-create" onClick={() => setDialogOpen(true)}>
          <Plus data-icon="inline-start" />
          {i18n.t("新建扎账")}</Button>
      }
    >
      <CardContent>
        {sorted.length === 0 ? (
          <EmptyState
            icon={FileCheck}
            title={i18n.t("还没有扎账记录")}
            description={i18n.t("录入第一个月的期末余额快照后，这里会形成环比视图。")}
            actionLabel={i18n.t("新建扎账")}
            onAction={() => setDialogOpen(true)}
            className="py-12"
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12" />
                  <TableHead>{i18n.t("月份")}</TableHead>
                  <TableHead className="text-right">{i18n.t("账户数")}</TableHead>
                  <TableHead className="text-right">{i18n.t("总资产")}</TableHead>
                  <TableHead className="text-right">{i18n.t("总负债")}</TableHead>
                  <TableHead className="text-right">{i18n.t("净资产")}</TableHead>
                  <TableHead className="text-right">{i18n.t("环比净资产")}</TableHead>
                  <TableHead>{i18n.t("扎账日期")}</TableHead>
                  <TableHead>{i18n.t("备注")}</TableHead>
                  <TableHead className="text-right">{i18n.t("操作")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map((r, index) => {
                  const previous = sorted[index + 1]
                  const isOpen = expanded === r.month
                  return (
                    <Fragment key={r.id}>
                      <TableRow
                        className="cursor-pointer"
                        onClick={() => setExpanded(isOpen ? undefined : r.month)}
                      >
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={isOpen ? i18n.t("收起明细") : i18n.t("展开明细")}
                            onClick={(e) => {
                              e.stopPropagation()
                              setExpanded(isOpen ? undefined : r.month)
                            }}
                          >
                            {isOpen ? (
                              <ChevronDown aria-hidden />
                            ) : (
                              <ChevronRight aria-hidden />
                            )}
                          </Button>
                        </TableCell>
                        <TableCell className="font-medium">{r.month}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {r.entries?.length ?? 0}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          <CNY value={r.assets} />
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          <CNY value={r.liabilities} />
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums">
                          <CNY value={r.netAssets} />
                        </TableCell>
                        <TableCell className="text-right">
                          {deltaBadge(r.netAssets, previous?.netAssets)}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {r.date}
                        </TableCell>
                        <TableCell className="max-w-40 truncate text-muted-foreground">
                          {r.note || "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <RowActions>
                            <ActionButton
                              icon={Trash2}
                              label={i18n.tpl("删除 {0} 的扎账记录", r.month)}
                              destructive
                              onClick={(e) => {
                                e.stopPropagation()
                                confirm({
                                  title: i18n.tpl("删除 {0} 的扎账记录？", r.month),
                                  description: i18n.t("该操作不可撤销。"),
                                  confirmText: i18n.t("删除"),
                                  variant: "destructive",
                                  onConfirm: () => onDelete(r.month),
                                })
                              }}
                            />
                          </RowActions>
                        </TableCell>
                      </TableRow>
                      {isOpen ? (
                        <TableRow className="bg-muted/40 hover:bg-muted/40">
                          <TableCell colSpan={10} className="p-4">
                            <div className="flex min-w-[560px] flex-col gap-2">
                              <p className="text-xs font-medium text-muted-foreground">
                                {r.month} {i18n.t("各账户余额快照（与上月同账户对比）")}</p>
                              {r.entries?.length ? (
                                <div className="overflow-x-auto rounded-lg border bg-background">
                                  <Table>
                                    <TableHeader>
                                      <TableRow>
                                        <TableHead>{i18n.t("账户")}</TableHead>
                                        <TableHead>{i18n.t("类别")}</TableHead>
                                        <TableHead>{i18n.t("币种")}</TableHead>
                                        <TableHead className="text-right">
                                          {i18n.t("当月余额（元）")}</TableHead>
                                        <TableHead className="text-right">
                                          {i18n.t("较上月")}</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {r.entries.map((entry) => {
                                        const prevEntry = previous?.entries?.find(
                                          (e) => e.accountId === entry.accountId
                                        )
                                        return (
                                          <TableRow key={entry.accountId}>
                                            <TableCell className="font-medium">
                                              {entry.name}
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">
                                              {entry.category}
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">
                                              {entry.currency}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                              <CNY value={entry.cnyValue} />
                                            </TableCell>
                                            <TableCell className="text-right">
                                              {deltaBadge(
                                                entry.cnyValue,
                                                prevEntry?.cnyValue
                                              )}
                                            </TableCell>
                                          </TableRow>
                                        )
                                      })}
                                    </TableBody>
                                  </Table>
                                </div>
                              ) : (
                                <p className="py-4 text-center text-sm text-muted-foreground">
                                  {i18n.t("该月扎账为旧版格式（只有总额），未保存账户明细。")}</p>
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

      <MonthlyCloseDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onAdd={onAdd}
        accounts={accounts}
        suggestedLiabilities={suggestedLiabilities}
        cashFlows={cashFlows}
        closes={closes}
        accountTxns={accountTxns}
      />
      {confirmDialog}
    </TableCard>
  )
}
