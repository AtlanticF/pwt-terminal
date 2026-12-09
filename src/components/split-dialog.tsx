import { i18n } from "@/i18n"
import { useState } from "react"
import { Plus, Split, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { CashFlowCategories, CashFlowRecord } from "@/data/types"
import { splitCashFlow, type SplitResult } from "@/lib/api"

interface SplitDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 被拆分的原始流水；null 表示当前没有选中 */
  record: CashFlowRecord | null
  categories: CashFlowCategories
  /** 拆分成功后回调，由父层刷新全量数据 */
  onSplit: (result: SplitResult) => void
}

interface DraftPart {
  key: number
  category: string
  amount: string
  note: string
}

const toCents = (n: number) => Math.round(n * 100)

/**
 * 账单拆分弹窗：把一笔流水按分类/金额/备注切成多笔。
 * 金额按「分」对齐，合计必须等于原金额才能提交。
 */
export function SplitDialog({
  open,
  onOpenChange,
  record,
  categories,
  onSplit,
}: SplitDialogProps) {
  const [parts, setParts] = useState<DraftPart[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [seq, setSeq] = useState(0)

  // 渲染期派生重置：打开或切换拆分对象时重建草稿，避免 useEffect setState
  const openKey = open && record ? record.id : undefined
  const [prevOpenKey, setPrevOpenKey] = useState<string | undefined>(undefined)
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey)
    setSubmitting(false)
    if (record) {
      const cats = record.type === "inflow" ? categories.inflow : categories.outflow
      const half = toCents(record.amount) / 2
      setParts([
        {
          key: 0,
          category: record.category,
          amount: (half / 100).toFixed(2),
          note: "",
        },
        {
          key: 1,
          category: cats.find((c) => c !== record.category) ?? cats[0] ?? record.category,
          amount: ((toCents(record.amount) - half) / 100).toFixed(2),
          note: "",
        },
      ])
      setSeq(2)
    }
  }

  const cats = record?.type === "inflow" ? categories.inflow : categories.outflow
  const originalCents = record ? toCents(record.amount) : 0
  const sumCents = parts.reduce((s, p) => s + (toCents(Number(p.amount)) || 0), 0)
  const diffCents = originalCents - sumCents
  const balanced = parts.length >= 2 && diffCents === 0 &&
    parts.every((p) => toCents(Number(p.amount)) > 0 && p.category.trim())

  function updatePart(key: number, patch: Partial<DraftPart>) {
    setParts((prev) => prev.map((p) => (p.key === key ? { ...p, ...patch } : p)))
  }

  function addPart() {
    const catsNow = record?.type === "inflow" ? categories.inflow : categories.outflow
    setParts((prev) => [
      ...prev,
      {
        key: seq,
        category: catsNow[0] ?? i18n.t("其他支出"),
        amount: "0.00",
        note: "",
      },
    ])
    setSeq((n) => n + 1)
  }

  async function handleSubmit() {
    if (!record || !balanced || submitting) return
    setSubmitting(true)
    try {
      const result = await splitCashFlow(
        record.id,
        parts.map((p) => ({
          category: p.category,
          amount: Number(p.amount),
          note: p.note.trim(),
        }))
      )
      onSplit(result)
      onOpenChange(false)
      toast.success(i18n.t("拆分完成"), {
        description: i18n.tpl("原 ¥{0} → {1} 笔", record.amount.toFixed(2), result.parts.length),
      })
    } catch (err) {
      toast.error(i18n.t("拆分失败"), {
        description: err instanceof Error ? err.message : String(err),
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[680px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Split className="size-4" aria-hidden /> {i18n.t("拆分账单")}</DialogTitle>
          <DialogDescription>
            {i18n.t("把一笔账按用途拆成多笔，拆完每笔都能单独归类和分析。合计必须等于原金额。")}</DialogDescription>
        </DialogHeader>

        {record && (
          <div className="border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-2 border px-3 py-2 text-[11px]">
            <span className="text-[var(--text-secondary)] truncate">
              {record.date} · <span className="text-[var(--text-primary)] font-medium">{record.note || record.category}</span>
              <span className="text-[var(--text-muted)]"> · {record.category}</span>
            </span>
            <span className="amt text-[var(--text-primary)] font-semibold">{i18n.t("原 ¥")}{record.amount.toFixed(2)}</span>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-[1fr_110px_1fr_32px] gap-2 px-1">
            <span className="eyebrow !text-[8px]">{i18n.t("分类")}</span>
            <span className="eyebrow !text-[8px]">{i18n.t("金额（元）")}</span>
            <span className="eyebrow !text-[8px]">{i18n.t("备注")}</span>
            <span />
          </div>
          {parts.map((p) => (
            <div key={p.key} className="grid grid-cols-[1fr_110px_1fr_32px] items-center gap-2">
              <Select
                value={p.category}
                onValueChange={(v) => updatePart(p.key, { category: v })}
              >
                <SelectTrigger className="h-9 w-full text-[11px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {cats.map((c) => (
                    <SelectItem key={c} value={c} className="text-[11px]">{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={p.amount}
                onChange={(e) => updatePart(p.key, { amount: e.target.value })}
                className="amt h-9 text-[12px]"
                aria-label={i18n.t("拆分金额")}
              />
              <Input
                value={p.note}
                onChange={(e) => updatePart(p.key, { note: e.target.value })}
                placeholder={i18n.t("用途说明")}
                className="h-9 text-[11px]"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                disabled={parts.length <= 2}
                onClick={() => setParts((prev) => prev.filter((x) => x.key !== p.key))}
                aria-label={i18n.t("删除该笔")}
              >
                <Trash2 className="size-3.5" aria-hidden />
              </Button>
            </div>
          ))}

          <button
            type="button"
            onClick={addPart}
            className="focus-ring flex w-full items-center justify-center gap-1.5 border border-dashed border-[var(--border-active)] py-2 text-[11px] text-[var(--text-secondary)] hover:border-[var(--finance-inflow)] hover:text-[var(--finance-inflow)]"
          >
            <Plus className="size-3.5" aria-hidden /> {i18n.t("加一笔")}</button>
        </div>

        <div className="rule-top flex items-center justify-between pt-3 text-[11px]">
          <span className="text-[var(--text-secondary)]">
            {i18n.t("已拆")} <span className="amt text-[var(--text-primary)]">{parts.length}</span> {i18n.t("笔 · 合计")}{" "}
            <span className="amt text-[var(--text-primary)]">¥{(sumCents / 100).toFixed(2)}</span>
          </span>
          <span className={`amt font-semibold ${diffCents === 0 ? "text-[var(--finance-inflow)]" : "text-[var(--finance-outflow)]"}`}>
            {diffCents === 0
              ? i18n.t("✓ 已对齐")
              : diffCents > 0
                ? i18n.tpl("还差 ¥{0}", (diffCents / 100).toFixed(2))
                : i18n.tpl("超出 ¥{0}", (-diffCents / 100).toFixed(2))}
          </span>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{i18n.t("取消")}</Button>
          <Button onClick={handleSubmit} disabled={!balanced || submitting}>
            {submitting ? i18n.t("拆分中…") : i18n.tpl("确认拆成 {0} 笔", parts.length)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
