import { ArrowLeftRight, Pencil, Plus, Trash2, Wallet } from "lucide-react"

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

  return (
    <TableCard
      title="账户资产记录"
      description={`共 ${accounts.length} 个账户 · 金额为最后一次扎账快照，不能在这里修改`}
      icon={Wallet}
      actions={
        <Button size="sm" onClick={onAdd}>
          <Plus data-icon="inline-start" />
          录入资产
        </Button>
      }
    >
      <CardContent>
        {accounts.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="还没有资产记录"
            description="录入账户后，金额会在月度扎账里登记，这里只展示最后一次快照。"
            actionLabel="录入资产"
            onAction={onAdd}
            className="py-12"
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>账户 / 资产</TableHead>
                  <TableHead>类别</TableHead>
                  <TableHead>币种</TableHead>
                  <TableHead className="text-right">扎账资产</TableHead>
                  <TableHead>风险</TableHead>
                  <TableHead>流动性</TableHead>
                  <TableHead>标签</TableHead>
                  <TableHead>扎账月份</TableHead>
                  <TableHead className="min-w-40">备注</TableHead>
                  <TableHead className="text-right">操作</TableHead>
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
                          {snap ? "最后一次扎账" : "尚未扎账"}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={RISK_BADGE[a.risk]}>{a.risk}风险</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={LIQUIDITY_BADGE[a.liquidity]}>
                        {a.liquidity}流动
                      </Badge>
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
                          label={`为 ${a.name} 记一笔`}
                          onClick={() => onRecord(a)}
                        />
                        <ActionButton
                          icon={Pencil}
                          label={`编辑 ${a.name}`}
                          onClick={() => onEdit(a)}
                        />
                        <ActionButton
                          icon={Trash2}
                          label={`删除 ${a.name}`}
                          destructive
                          onClick={() =>
                            confirm({
                              title: `删除「${a.name}」？`,
                              description:
                                "该操作不可撤销，资产记录与其历史快照会被一并移除。",
                              confirmText: "删除",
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
    </TableCard>
  )
}
