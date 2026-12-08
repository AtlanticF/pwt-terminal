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
      title="负债记录"
      description={
        <>
          共 {liabilities.length} 笔负债，合计 <CNY value={total} />
        </>
      }
      icon={Scale}
      actions={
        onCreate ? (
          <Button size="sm" variant="outline" onClick={onCreate}>
            <Plus data-icon="inline-start" />
            录入负债
          </Button>
        ) : null
      }
    >
      <CardContent>
        {liabilities.length === 0 ? (
          <EmptyState
            icon={Scale}
            title="还没有负债记录"
            description="房贷、消费贷、信用卡等都可以录入，用于计算净资产与资产负债率。"
            actionLabel={onCreate ? "录入负债" : undefined}
            onAction={onCreate}
            className="py-12"
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>名称</TableHead>
                  <TableHead>类别</TableHead>
                  <TableHead className="text-right">金额</TableHead>
                  <TableHead className="text-right">折合人民币</TableHead>
                  <TableHead>日期</TableHead>
                  <TableHead className="min-w-40">备注</TableHead>
                  <TableHead className="text-right">操作</TableHead>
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
                          label={`编辑 ${l.name}`}
                          onClick={() => onEdit(l)}
                        />
                        <ActionButton
                          icon={Trash2}
                          label={`删除 ${l.name}`}
                          destructive
                          onClick={() =>
                            confirm({
                              title: `删除「${l.name}」？`,
                              description: "该操作不可撤销。",
                              confirmText: "删除",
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
