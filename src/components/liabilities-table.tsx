import { i18n } from "@/i18n"
import { Pencil, Plus, Scale, Trash2 } from "lucide-react"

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
import { CNY, CopyableNumber } from "@/components/copyable-number"

import type { LiabilityRecord } from "@/data/types"

export function LiabilitiesTable({
  liabilities,
  onCreate,
  onEdit,
  onDelete,
}: {
  liabilities: LiabilityRecord[]
  onCreate?: () => void
  onEdit: (liability: LiabilityRecord) => void
  onDelete: (id: string) => void
}) {
  const { confirm, confirmDialog } = useConfirm()
  const total = liabilities.reduce((sum, l) => sum + l.cnyValue, 0)

  return (
    <TableCard
      title={i18n.t("负债记录")}
      description={
        <>
          {i18n.t("共")} {liabilities.length} {i18n.t("笔负债，合计")} <CNY value={total} />
        </>
      }
      icon={Scale}
      actions={
        onCreate ? (
          <Button size="sm" variant="outline" onClick={onCreate}>
            <Plus data-icon="inline-start" />
            {i18n.t("录入负债")}</Button>
        ) : null
      }
    >
      <CardContent>
        {liabilities.length === 0 ? (
          <EmptyState
            icon={Scale}
            title={i18n.t("还没有负债记录")}
            description={i18n.t("房贷、消费贷、信用卡等都可以录入，用于计算净资产与资产负债率。")}
            actionLabel={onCreate ? i18n.t("录入负债") : undefined}
            onAction={onCreate}
            className="py-12"
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{i18n.t("名称")}</TableHead>
                  <TableHead>{i18n.t("类别")}</TableHead>
                  <TableHead className="text-right">{i18n.t("金额")}</TableHead>
                  <TableHead className="text-right">{i18n.t("折合人民币")}</TableHead>
                  <TableHead>{i18n.t("日期")}</TableHead>
                  <TableHead className="min-w-40">{i18n.t("备注")}</TableHead>
                  <TableHead className="text-right">{i18n.t("操作")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {liabilities.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-medium">{l.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{l.category}</Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <CopyableNumber value={l.amount} digits={2}>
                        {l.amount.toLocaleString("zh-CN", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 4,
                        })}
                      </CopyableNumber>
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      <CNY value={l.cnyValue} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {l.date}
                    </TableCell>
                    <TableCell className="max-w-48 truncate text-muted-foreground">
                      {l.note || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <RowActions>
                        <ActionButton
                          icon={Pencil}
                          label={i18n.tpl("编辑 {0}", l.name)}
                          onClick={() => onEdit(l)}
                        />
                        <ActionButton
                          icon={Trash2}
                          label={i18n.tpl("删除 {0}", l.name)}
                          destructive
                          onClick={() =>
                            confirm({
                              title: i18n.tpl("删除「{0}」？", l.name),
                              description: i18n.t("该操作不可撤销。"),
                              confirmText: i18n.t("删除"),
                              variant: "destructive",
                              onConfirm: () => onDelete(l.id),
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
      {confirmDialog}
    </TableCard>
  )
}
