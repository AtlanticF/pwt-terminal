import { i18n } from "@/i18n"
import { ArrowLeftRight, Pencil, Plus, Trash2, Wallet } from "lucide-react"
import { RatesDialog } from "@/components/rates-dialog"
import { useState } from "react"

import { ActionButton, RowActions } from "@/components/action-button"
import { TableCard } from "@/components/table-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import { EmptyState } from "@/components/empty-state"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useConfirm } from "@/components/confirm-dialog"
import { CNY } from "@/components/copyable-number"

import type { AssetAccount } from "@/data/types"
import {
  isCrypto,
  LIQUIDITY_BADGE,
  RISK_BADGE,
} from "@/lib/labels"
import type { AccountSnapshot } from "@/lib/snapshots"

export function AccountsTable({
  accounts,
  snapshots,
  onAdd,
  onEdit,
  onDelete,
  onRecord,
}: {
  accounts: AssetAccount[]
  snapshots: Map<string, AccountSnapshot>
  onAdd: () => void
  onEdit: (account: AssetAccount) => void
  onDelete: (id: string) => void
  onRecord: (account: AssetAccount) => void
}) {
  const { confirm, confirmDialog } = useConfirm()
  const [ratesOpen, setRatesOpen] = useState(false)

  return (
    <TableCard
      title={i18n.t("账户资产记录")}
      description={i18n.tpl("共 {0} 个账户 · 金额为最后一次扎账快照，不能在这里修改", accounts.length)}
      icon={Wallet}
      actions={
        <>
          <Button size="sm" variant="outline" onClick={() => setRatesOpen(true)}>
            {i18n.t("汇率")}
          </Button>
          <Button size="sm" data-tour="accounts-entry" onClick={onAdd}>
            <Plus data-icon="inline-start" />
            {i18n.t("录入资产")}</Button>
        </>
      }
    >
      <CardContent>
        {accounts.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title={i18n.t("还没有资产记录")}
            description={i18n.t("录入账户后，金额会在月度扎账里登记，这里只展示最后一次快照。")}
            actionLabel={i18n.t("录入资产")}
            onAction={onAdd}
            className="py-12"
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{i18n.t("账户 / 资产")}</TableHead>
                  <TableHead>{i18n.t("类别")}</TableHead>
                  <TableHead>{i18n.t("币种")}</TableHead>
                  <TableHead className="text-right">{i18n.t("扎账资产")}</TableHead>
                  <TableHead>{i18n.t("风险")}</TableHead>
                  <TableHead>{i18n.t("流动性")}</TableHead>
                  <TableHead>{i18n.t("标签")}</TableHead>
                  <TableHead>{i18n.t("扎账月份")}</TableHead>
                  <TableHead className="min-w-40">{i18n.t("备注")}</TableHead>
                  <TableHead className="text-right">{i18n.t("操作")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((a) => {
                  const snap = snapshots.get(a.id)
                  return (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{a.category}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={isCrypto(a.currency) ? "secondary" : "outline"}>
                        {a.currency}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-col items-end gap-1">
                        <span className="font-medium tabular-nums">
                          {snap ? <CNY value={snap.cnyValue} /> : "—"}
                        </span>
                        <Badge variant={snap ? "secondary" : "outline"}>
                          {snap ? i18n.t("最后一次扎账") : i18n.t("尚未扎账")}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={RISK_BADGE[a.risk]}>{a.risk}{i18n.t("风险")}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={LIQUIDITY_BADGE[a.liquidity]}>
                        {a.liquidity}{i18n.t("流动")}</Badge>
                    </TableCell>
                    <TableCell>
                      {a.tags.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {a.tags.map((t) => (
                            <Badge key={t} variant="ghost">
                              {t}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {snap ? snap.month : "—"}
                    </TableCell>
                    <TableCell className="max-w-48 truncate text-muted-foreground">
                      {a.note || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <RowActions>
                        <ActionButton
                          icon={ArrowLeftRight}
                          label={i18n.tpl("为 {0} 记一笔", a.name)}
                          onClick={() => onRecord(a)}
                        />
                        <ActionButton
                          icon={Pencil}
                          label={i18n.tpl("编辑 {0}", a.name)}
                          onClick={() => onEdit(a)}
                        />
                        <ActionButton
                          icon={Trash2}
                          label={i18n.tpl("删除 {0}", a.name)}
                          destructive
                          onClick={() =>
                            confirm({
                              title: i18n.tpl("删除「{0}」？", a.name),
                              description:
                                i18n.t("该操作不可撤销，资产记录与其历史快照会被一并移除。"),
                              confirmText: i18n.t("删除"),
                              variant: "destructive",
                              onConfirm: () => onDelete(a.id),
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
      {confirmDialog}
      <RatesDialog open={ratesOpen} onOpenChange={setRatesOpen} />
    </TableCard>
  )
}
