import { i18n } from "@/i18n"
import { useMemo, useState } from "react"
import {
  ArrowDown,
  ArrowUp,
  Check,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Tags,
  Trash2,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { useConfirm } from "@/components/confirm-dialog"
import { useLocalServerContext } from "@/hooks/useLocalServer"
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
import { Separator } from "@/components/ui/separator"

import type { CashFlowCategories, CashFlowRecord, CashFlowType } from "@/data/types"
import { resetCashFlowCategories, saveCashFlowCategories } from "@/lib/api"
import { cn } from "@/lib/utils"

const MAX_LENGTH = 16

type Side = CashFlowType


export function CategoryManagerDialog({
  open,
  onOpenChange,
  categories,
  records,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  categories: CashFlowCategories
  records: CashFlowRecord[]
  onSaved: (next: CashFlowCategories) => void
}) {
  const { dataDir } = useLocalServerContext()
const SIDE_META: Record<Side, { title: string; fallback: string }> = {
  inflow: { title: i18n.t("流入分类"), fallback: i18n.t("其他收入") },
  outflow: { title: i18n.t("流出分类"), fallback: i18n.t("其他支出") },
}
  const { confirm, confirmDialog } = useConfirm()
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<{ side: Side; index: number } | null>(null)
  const [editName, setEditName] = useState("")
  const [draft, setDraft] = useState<Record<Side, string>>({
    inflow: "",
    outflow: "",
  })

  // 打开弹窗时清空所有编辑态（渲染期派生重置）
  const [prevOpen, setPrevOpen] = useState(false)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setEditing(null)
      setEditName("")
      setDraft({ inflow: "", outflow: "" })
    }
  }

  const usage = useMemo(() => {
    const map = new Map<string, number>()
    for (const r of records) {
      const key = `${r.type}:${r.category}`
      map.set(key, (map.get(key) ?? 0) + 1)
    }
    return map
  }, [records])

  async function persist(
    next: { inflow: string[]; outflow: string[] },
    rename?: { type: Side; from: string; to: string }
  ) {
    setSaving(true)
    try {
      const saved = await saveCashFlowCategories({ ...next, rename })
      onSaved(saved)
      if (rename && saved.renamed && saved.renamed > 0) {
        toast.success(i18n.tpl("已把 {0} 笔流水的分类改为「{1}」", saved.renamed, rename.to))
      }
      return saved
    } catch (err) {
      toast.error(i18n.t("保存分类失败"), {
        description: err instanceof Error ? err.message : String(err),
      })
      return null
    } finally {
      setSaving(false)
    }
  }

  function list(side: Side): string[] {
    return side === "inflow" ? categories.inflow : categories.outflow
  }

  function withList(side: Side, next: string[]) {
    return side === "inflow"
      ? { inflow: next, outflow: categories.outflow }
      : { inflow: categories.inflow, outflow: next }
  }

  function handleAdd(side: Side) {
    const name = draft[side].trim()
    if (!name) return
    if (name.length > MAX_LENGTH) {
      toast.error(i18n.tpl("分类名最多 {0} 个字", MAX_LENGTH))
      return
    }
    const current = list(side)
    if (current.includes(name)) {
      toast.error(i18n.tpl("「{0}」已经存在", name))
      return
    }
    void persist(withList(side, [...current, name])).then((saved) => {
      if (saved) setDraft((prev) => ({ ...prev, [side]: "" }))
    })
  }

  function handleStartEdit(side: Side, index: number) {
    setEditing({ side, index })
    setEditName(list(side)[index] ?? "")
  }

  function handleCommitEdit() {
    if (!editing) return
    const { side, index } = editing
    const oldName = list(side)[index]
    const name = editName.trim()
    setEditing(null)
    setEditName("")
    if (!name || name === oldName) return
    if (name.length > MAX_LENGTH) {
      toast.error(i18n.tpl("分类名最多 {0} 个字", MAX_LENGTH))
      return
    }
    const current = list(side)
    if (current.includes(name)) {
      toast.error(i18n.tpl("「{0}」已经存在", name))
      return
    }
    const next = current.map((c, i) => (i === index ? name : c))
    void persist(withList(side, next), { type: side, from: oldName, to: name })
  }

  function handleMove(side: Side, index: number, delta: number) {
    const current = list(side)
    const target = index + delta
    if (target < 0 || target >= current.length) return
    const next = [...current]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    void persist(withList(side, next))
  }

  function handleDelete(side: Side, index: number) {
    const current = list(side)
    const name = current[index]
    if (!name) return
    if (current.length <= 1) {
      toast.error(i18n.t("至少要保留一个分类"))
      return
    }
    const used = usage.get(`${side}:${name}`) ?? 0
    const rest = current.filter((_, i) => i !== index)
    // 删除后把历史流水转移到「其他收入 / 其他支出」，没有就落到列表里第一个
    const { fallback } = SIDE_META[side]
    const target = rest.includes(fallback) ? fallback : rest[0]

    confirm({
      title: i18n.tpl("删除{0}「{1}」？", SIDE_META[side].title.slice(0, 2), name),
      description:
        used > 0
          ? i18n.tpl("有 {0} 笔流水在用这个分类，删除后这些记录会改为「{1}」。", used, target)
          : i18n.t("该分类还没有被任何流水使用，可以安全删除。"),
      confirmText: i18n.t("删除"),
      variant: "destructive",
      onConfirm: () => {
        void persist(withList(side, rest), { type: side, from: name, to: target })
      },
    })
  }

  async function handleReset() {
    confirm({
      title: i18n.t("恢复内置默认分类？"),
      description:
        i18n.t("自定义的分类会被清掉，回到系统内置的一套。已录入流水的分类名不受影响（仍保留原值）。"),
      confirmText: i18n.t("恢复默认"),
      variant: "destructive",
      onConfirm: async () => {
        setSaving(true)
        try {
          const next = await resetCashFlowCategories()
          onSaved(next)
          toast.success(i18n.t("已恢复内置默认分类"))
        } catch (err) {
          toast.error(i18n.t("恢复失败"), {
            description: err instanceof Error ? err.message : String(err),
          })
        } finally {
          setSaving(false)
        }
      },
    })
  }

  function renderSide(side: Side) {
    const items = list(side)
    const { title } = SIDE_META[side]
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">{title}</span>
          <span className="text-xs text-muted-foreground">{items.length} {i18n.t("个")}</span>
        </div>

        <div className="flex flex-col divide-y rounded-lg border">
          {items.map((name, index) => {
            const used = usage.get(`${side}:${name}`) ?? 0
            const isEditing = editing?.side === side && editing.index === index
            if (isEditing) {
              return (
                <div key={name} className="flex items-center gap-1.5 p-1.5">
                  <Input
                    autoFocus
                    value={editName}
                    maxLength={MAX_LENGTH}
                    className="h-8"
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleCommitEdit()
                      if (e.key === "Escape") {
                        setEditing(null)
                        setEditName("")
                      }
                    }}
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8"
                    aria-label={i18n.t("保存分类名")}
                    disabled={saving}
                    onClick={handleCommitEdit}
                  >
                    <Check className="size-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8"
                    aria-label={i18n.t("取消重命名")}
                    onClick={() => {
                      setEditing(null)
                      setEditName("")
                    }}
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              )
            }
            return (
              <div key={name} className="flex items-center gap-2 px-2.5 py-1.5">
                <span className="min-w-0 flex-1 truncate text-sm">{name}</span>
                <span
                  className={cn(
                    "shrink-0 rounded px-1.5 py-0.5 text-xs tabular-nums",
                    used > 0
                      ? "bg-muted text-muted-foreground"
                      : "text-muted-foreground/60"
                  )}
                >
                  {used > 0 ? i18n.tpl("{0} 笔", used) : i18n.t("未使用")}
                </span>
                <div className="flex shrink-0 items-center">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    aria-label={i18n.t("上移")}
                    disabled={saving || index === 0}
                    onClick={() => handleMove(side, index, -1)}
                  >
                    <ArrowUp className="size-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    aria-label={i18n.t("下移")}
                    disabled={saving || index === items.length - 1}
                    onClick={() => handleMove(side, index, 1)}
                  >
                    <ArrowDown className="size-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    aria-label={i18n.tpl("重命名「{0}」", name)}
                    disabled={saving}
                    onClick={() => handleStartEdit(side, index)}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7 text-destructive"
                    aria-label={i18n.tpl("删除「{0}」", name)}
                    disabled={saving}
                    onClick={() => handleDelete(side, index)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <Input
            value={draft[side]}
            maxLength={MAX_LENGTH}
            placeholder={i18n.tpl("新增{0}，如：宠物", title.slice(0, 2))}
            className="h-8"
            onChange={(e) => setDraft((prev) => ({ ...prev, [side]: e.target.value }))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                handleAdd(side)
              }
            }}
          />
          <Button
            size="sm"
            variant="outline"
            className="h-8 shrink-0"
            disabled={saving || !draft[side].trim()}
            onClick={() => handleAdd(side)}
          >
            <Plus className="size-3.5" />
            {i18n.t("添加")}</Button>
        </div>
      </div>
    )
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>{i18n.t("分类管理")}</DialogTitle>
            <DialogDescription>
              {i18n.t("自定义现金流入 / 流出的分类。重命名或删除时会同步改写已录入的流水，\n              分类保存在本地")}<code className="rounded bg-muted px-1">{dataDir ? `${dataDir}/db.json` : "~/.pwt-terminal/db.json"}</code>。
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-5 sm:grid-cols-2">
            {renderSide("inflow")}
            {renderSide("outflow")}
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {categories.customized ? (
                <>{i18n.t("当前是自定义分类")}</>
              ) : (
                <>{i18n.t("当前是内置默认分类")}</>
              )}
              {saving ? <Loader2 className="size-3.5 animate-spin" /> : null}
            </div>
            <Button
              variant="ghost"
              size="sm"
              disabled={saving || !categories.customized}
              onClick={handleReset}
            >
              <RotateCcw data-icon="inline-start" />
              {i18n.t("恢复默认")}</Button>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {i18n.t("完成")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {confirmDialog}
    </>
  )
}

/** 打开分类管理的按钮 */
export function CategoryManagerButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="outline" size="sm" onClick={onClick}>
      <Tags data-icon="inline-start" />
      {i18n.t("分类管理")}</Button>
  )
}
