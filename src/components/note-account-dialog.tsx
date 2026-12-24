import { i18n } from "@/i18n"
import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { AssetAccount, CashFlowRecord } from "@/data/types"
import {
  accountNameOf,
  previewNoteAccountTags,
} from "@/lib/cash-account"
import { CNY } from "@/components/copyable-number"

export function NoteAccountDialog({
  open,
  onOpenChange,
  records,
  accounts,
  month,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  records: CashFlowRecord[]
  accounts: AssetAccount[]
  month: string
  onConfirm: (items: Array<{ id: string; accountId: string }>) => void
}) {
  const scoped = useMemo(() => {
    if (month === "all") return records
    return records.filter((r) => (r.month || r.date.slice(0, 7)) === month)
  }, [records, month])
  const preview = useMemo(
    () => previewNoteAccountTags(scoped, accounts),
    [scoped, accounts]
  )
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [prevOpen, setPrevOpen] = useState(false)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      const next: Record<string, boolean> = {}
      for (const item of preview) next[item.record.id] = true
      setSelected(next)
    }
  }

  const chosen = preview.filter((item) => selected[item.record.id])
  const allChecked = preview.length > 0 && chosen.length === preview.length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>{i18n.t("按备注补账户")}</DialogTitle>
          <DialogDescription>
            {i18n.t("只列出备注能认出账户的未指定流水。确认后才写入，已标注的不会改。")}
          </DialogDescription>
        </DialogHeader>

        {preview.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {i18n.t("当前范围里没有能从备注认出账户的未指定流水。")}
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={allChecked}
                onCheckedChange={(value) => {
                  const on = value === true
                  const next: Record<string, boolean> = {}
                  for (const item of preview) next[item.record.id] = on
                  setSelected(next)
                }}
              />
              {i18n.tpl("全选 {0} 笔", preview.length)}
            </label>
            <div className="max-h-80 overflow-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10" />
                    <TableHead>{i18n.t("日期")}</TableHead>
                    <TableHead>{i18n.t("备注")}</TableHead>
                    <TableHead>{i18n.t("账户")}</TableHead>
                    <TableHead className="text-right">{i18n.t("金额")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.map((item) => {
                    const inflow = item.record.type === "inflow"
                    return (
                      <TableRow key={item.record.id}>
                        <TableCell>
                          <Checkbox
                            checked={Boolean(selected[item.record.id])}
                            onCheckedChange={(value) =>
                              setSelected((prev) => ({
                                ...prev,
                                [item.record.id]: value === true,
                              }))
                            }
                          />
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {item.record.date}
                        </TableCell>
                        <TableCell className="max-w-48 truncate">
                          {item.record.note || "—"}
                        </TableCell>
                        <TableCell>
                          {accountNameOf(accounts, item.accountId)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          <CNY
                            value={inflow ? item.record.amount : -item.record.amount}
                            signed
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {i18n.t("取消")}
          </Button>
          <Button
            disabled={chosen.length === 0}
            onClick={() => {
              onConfirm(
                chosen.map((item) => ({
                  id: item.record.id,
                  accountId: item.accountId,
                }))
              )
              onOpenChange(false)
            }}
          >
            {i18n.tpl("确认补上 {0} 笔", chosen.length)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
