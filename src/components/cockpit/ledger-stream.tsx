import { i18n } from "@/i18n"
import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowDownRight, ArrowUpRight, CornerDownLeft, Search, Split, X } from "lucide-react"
import { toast } from "sonner"
import { Amount } from "./amount"
import { AnimatedNumber } from "./animated-number"
import type { LedgerRow } from "@/lib/cockpit"
import type {
  AssetAccount,
  CashFlowCategories,
  CashFlowRecord,
  LedgerSettings,
} from "@/data/types"
import { resolveAccountId } from "@/lib/cash-account"
import { nowRecordedAt, todayDate } from "@/lib/datetime"
import { cn } from "@/lib/utils"

const PILL_COLORS = [
  "var(--finance-inflow)",
  "var(--finance-warning)",
  "var(--text-secondary)",
  "var(--finance-outflow)",
  "var(--accent-brand)",
]

interface Props {
  rows: LedgerRow[]
  month: string
  categories: CashFlowCategories
  accounts: AssetAccount[]
  settings: LedgerSettings
  onQuickAdd: (record: CashFlowRecord) => void
  /** 从展示行 id 取回原始流水，供拆分弹窗使用 */
  getRecord: (id: string) => CashFlowRecord | undefined
  onSplit: (record: CashFlowRecord) => void
}

export function LedgerStream({ rows, month, categories, accounts, settings, onQuickAdd, getRecord, onSplit }: Props) {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<"all" | "inflow" | "outflow">("all")
  const [selected, setSelected] = useState<number | null>(null)
  const [quickOpen, setQuickOpen] = useState(false)
  const [limit, setLimit] = useState(14)
  const [qType, setQType] = useState<"outflow" | "inflow">("outflow")
  const [qAmount, setQAmount] = useState("")
  const [qCategory, setQCategory] = useState(categories.outflow[0] ?? i18n.t("日常消费"))
  const [qNote, setQNote] = useState("")
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter((r) => {
      if (filter !== "all" && r.type !== filter) return false
      if (!q) return true
      return (
        r.merchant.toLowerCase().includes(q) ||
        r.note.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      )
    })
  }, [rows, query, filter])

  const visible = filtered.slice(0, limit)

  // 快捷键：N 记账 / J·K 或 ↑↓ 导航 / Esc 关闭 / "/" 聚焦搜索
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = document.activeElement
      const typing = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement
      if (e.key === "Escape") {
        setQuickOpen(false)
        setSelected(null)
        if (typing) (el as HTMLElement).blur()
        return
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (k === "n") { e.preventDefault(); setQuickOpen(true); return }
      if (k === "/") { e.preventDefault(); searchRef.current?.focus(); return }
      if (k === "j" || e.key === "ArrowDown") {
        e.preventDefault()
        setSelected((s) => Math.min(visible.length - 1, s === null ? 0 : s + 1))
        return
      }
      if (k === "k" || e.key === "ArrowUp") {
        e.preventDefault()
        setSelected((s) => Math.max(0, s === null ? 0 : s - 1))
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [visible.length])

  function submitQuick(e: React.FormEvent) {
    e.preventDefault()
    const amount = Number(qAmount)
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error(i18n.t("请输入有效金额"))
      return
    }
    const date = todayDate()
    const cats = qType === "inflow" ? categories.inflow : categories.outflow
    const category = cats.includes(qCategory) ? qCategory : (cats[0] ?? i18n.t("其他支出"))
    const note = qNote.trim() || i18n.t("终端快速记一笔")
    const accountId = resolveAccountId({
      note,
      type: qType,
      accounts,
      settings,
    })
    onQuickAdd({
      id: `CF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      date,
      month: date.slice(0, 7),
      type: qType,
      category,
      amount,
      note,
      recordedAt: nowRecordedAt(),
      ...(accountId ? { accountId } : {}),
    })
    setQuickOpen(false)
    setQAmount("")
    setQNote("")
    toast.success(i18n.t("已记入流水"), { description: `${category} · ¥${amount.toFixed(2)}` })
  }

  function changeType(t: "outflow" | "inflow") {
    setQType(t)
    setQCategory((t === "inflow" ? categories.inflow : categories.outflow)[0] ?? "")
  }

  const totalIn = filtered.filter((r) => r.type === "inflow").reduce((s, r) => s + r.amount, 0)
  const totalOut = filtered.filter((r) => r.type === "outflow").reduce((s, r) => s + r.amount, 0)

  return (
    <section className="panel glass-top overflow-hidden" aria-label={i18n.t("高密度账单流")}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3">
        <div className="flex items-baseline gap-4">
          <div>
            <div className="eyebrow">{i18n.t("Ledger Stream / 账单流")}</div>
            <h2 className="mt-1 text-[14px] font-semibold text-[var(--text-primary)]">
              {month} · <AnimatedNumber value={filtered.length} format={(v) => String(Math.round(v))} /> {i18n.t("笔真实账目")}</h2>
          </div>
          <div className="hidden items-center gap-3 sm:flex">
            <span className="amt text-[11px] text-[var(--finance-inflow)]">
              <AnimatedNumber value={totalIn} format={(v) => `+¥${v.toFixed(2)}`} />
            </span>
            <span className="amt text-[11px] text-[var(--finance-outflow)]">
              <AnimatedNumber value={totalOut} format={(v) => `−¥${v.toFixed(2)}`} />
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[140px] flex-1 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => { setQuery(e.target.value); setSelected(null) }}
              placeholder={i18n.t("搜索商户 / 备注")}
              className="focus-ring h-8 w-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-7 pr-2 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] sm:w-[168px]"
            />
          </div>
          {(["all", "inflow", "outflow"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => { setFilter(f); setSelected(null) }}
              className={cn(
                "focus-ring h-8 border px-2.5 text-[10px] font-semibold transition-colors",
                filter === f
                  ? "border-[var(--border-active)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                  : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              {f === "all" ? i18n.t("全部") : f === "inflow" ? i18n.t("流入") : i18n.t("流出")}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setQuickOpen((v) => !v)}
            className="focus-ring ml-auto flex h-8 min-w-[84px] items-center justify-center gap-1.5 border border-[var(--accent-brand)] bg-[var(--accent-brand)] px-2.5 text-[10px] font-bold text-[var(--bg-canvas)] transition-opacity hover:opacity-85"
          >
            {i18n.t("记一笔")}<kbd className="amt border border-[var(--bg-canvas)]/30 px-1 text-[9px] leading-4">N</kbd>
          </button>
        </div>
      </div>

      {/* 快速记账面板：N 键唤起，真实写入后端 */}
      {quickOpen && (
        <form onSubmit={submitQuick} className="border-b border-[var(--border-active)] bg-[var(--bg-elevated)] px-5 py-3">
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex gap-1">
              {(["outflow", "inflow"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => changeType(t)}
                  className={cn(
                    "focus-ring h-8 border px-2 text-[10px]",
                    qType === t ? "border-[var(--border-active)] text-[var(--text-primary)]" : "border-[var(--border-subtle)] text-[var(--text-muted)]"
                  )}
                >
                  {t === "outflow" ? i18n.t("支出") : i18n.t("收入")}
                </button>
              ))}
            </div>
            <label className="flex flex-col gap-1">
              <span className="eyebrow whitespace-nowrap !text-[8px]">{i18n.t("金额")}</span>
              <input
                autoFocus
                type="number"
                step="0.01"
                value={qAmount}
                onChange={(e) => setQAmount(e.target.value)}
                placeholder="0.00"
                className="amt focus-ring h-8 w-[110px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-[12px] text-[var(--text-primary)]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="eyebrow whitespace-nowrap !text-[8px]">{i18n.t("分类")}</span>
              <select
                value={qCategory}
                onChange={(e) => setQCategory(e.target.value)}
                className="focus-ring h-8 border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-[11px] text-[var(--text-primary)]"
              >
                {(qType === "inflow" ? categories.inflow : categories.outflow).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="flex min-w-[180px] flex-1 shrink-0 flex-col gap-1">
              <span className="eyebrow whitespace-nowrap !text-[8px]">{i18n.t("备注")}</span>
              <input
                value={qNote}
                onChange={(e) => setQNote(e.target.value)}
                placeholder={i18n.t("商户 / 用途")}
                className="focus-ring h-8 border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </label>
            <button type="submit" className="focus-ring flex h-8 items-center gap-1.5 border border-[var(--finance-inflow)] px-3 text-[10px] font-bold text-[var(--finance-inflow)] transition-colors hover:bg-[var(--finance-inflow)]/10">
              <CornerDownLeft className="size-3" /> {i18n.t("保存")}</button>
            <button type="button" onClick={() => setQuickOpen(false)} className="focus-ring flex h-8 items-center px-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]" aria-label={i18n.t("关闭")}>
              <X className="size-3.5" />
            </button>
          </div>
        </form>
      )}

      {/* 表头：移动端收敛为 3 列，桌面恢复 5 列高密度 */}
      <div className="grid grid-cols-[62px_1fr_96px] items-center gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-4 py-1.5 md:grid-cols-[92px_1fr_110px_150px_110px] md:px-5">
        <span className="eyebrow !text-[9px]">{i18n.t("日期 / 时间")}</span>
        <span className="eyebrow !text-[9px]">{i18n.t("商户与备注")}</span>
        <span className="eyebrow hidden !text-[9px] md:block">{i18n.t("科目")}</span>
        <span className="eyebrow !text-[9px] text-right">{i18n.t("金额 CNY")}</span>
        <span className="eyebrow hidden !text-[9px] text-right md:block">{i18n.t("快捷操作")}</span>
      </div>

      <div ref={listRef} className="max-h-[340px] overflow-y-auto">
        {visible.length === 0 ? (
          <div className="px-5 py-10 text-center text-[12px] text-[var(--text-muted)]">{i18n.t("该账期下没有匹配的流水")}</div>
        ) : (
          visible.map((r, i) => {
            const color = PILL_COLORS[r.category.length % PILL_COLORS.length]
            const isSel = selected === i
            return (
              <div
                key={r.id}
                onMouseEnter={() => setSelected(i)}
                onClick={() => setSelected(i)}
                className={cn(
                  "group relative grid grid-cols-[62px_1fr_96px] items-center gap-2 border-b border-[var(--border-subtle)] px-4 py-2 transition-colors md:grid-cols-[92px_1fr_110px_150px_110px] md:px-5",
                  isSel ? "bg-[var(--bg-elevated)]" : "hover:bg-[var(--bg-elevated)]/60"
                )}
              >
                {isSel && <span className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent-brand)]" aria-hidden />}
                <div className="amt text-[10px] leading-tight text-[var(--text-muted)]">
                  <div>{r.date.slice(5)}</div>
                  <div className="opacity-60">{r.time}</div>
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[11.5px] font-medium text-[var(--text-primary)]">{r.merchant}</div>
                  {/* 备注吸收剩余宽度，行尾补一笔占该科目的比例微标，提升横向信息密度 */}
                  <div className="flex items-center gap-2">
                    <div className="min-w-0 flex-1 truncate text-[10px] text-[var(--text-muted)]">{r.note || "—"}</div>
                    {r.share > 0 && (
                      <span className="amt hidden shrink-0 text-[9px] text-[var(--text-muted)] sm:inline">
                        {i18n.t("占")}{r.category} {(r.share * 100).toFixed(1)}%
                      </span>
                    )}
                  </div>
                  {/* 移动端把分类胶囊内联到商户行，避免与金额列争抢宽度 */}
                  <span
                    className="mt-1 inline-flex items-center gap-1 border px-1.5 py-0.5 text-[9px] font-semibold md:hidden"
                    style={{ color, borderColor: `color-mix(in srgb, ${color} 38%, transparent)` }}
                  >
                    <span className="size-1 rounded-full" style={{ background: color }} />
                    {r.category}
                  </span>
                </div>
                <div className="hidden md:block">
                  <span
                    className="inline-flex items-center gap-1 border px-1.5 py-0.5 text-[9.5px] font-semibold whitespace-nowrap"
                    style={{ color, borderColor: `color-mix(in srgb, ${color} 38%, transparent)` }}
                  >
                    <span className="size-1 rounded-full" style={{ background: color }} />
                    {r.category}
                  </span>
                </div>
                <div className="flex items-baseline justify-end gap-1">
                  {r.type === "inflow" ? (
                    <ArrowDownRight className="size-3 text-[var(--finance-inflow)]" />
                  ) : (
                    <ArrowUpRight className="size-3 text-[var(--finance-outflow)]" />
                  )}
                  <Amount
                    value={r.type === "inflow" ? r.amount : -r.amount}
                    signed
                    cny
                    tone={r.type === "inflow" ? "inflow" : "outflow"}
                    className="text-[12.5px]"
                  />
                </div>
                <div className="hidden items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 md:flex">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      const record = getRecord(r.id)
                      if (record) onSplit(record)
                      else toast.error(i18n.t("找不到原始流水，无法拆分"))
                    }}
                    className="focus-ring flex items-center gap-1 border border-[var(--border-subtle)] px-1.5 py-1 text-[9px] text-[var(--text-secondary)] hover:border-[var(--border-active)] hover:text-[var(--text-primary)]"
                    title={i18n.t("拆分账单")}
                  >
                    <Split className="size-3" /> {i18n.t("拆分")}</button>
                </div>
              </div>
            )
          })
        )}
        {filtered.length > limit && (
          <button
            type="button"
            onClick={() => setLimit((n) => n + 20)}
            className="focus-ring w-full py-2.5 text-[10px] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            {i18n.t("继续加载（还有")} {filtered.length - limit} {i18n.t("笔）")}</button>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-5 py-2 text-[10px] text-[var(--text-muted)]">
        <span>
          {i18n.t("快捷键")} <kbd className="amt mx-0.5 border border-[var(--border-subtle)] px-1">N</kbd> {i18n.t("记账 ·")}<kbd className="amt mx-0.5 border border-[var(--border-subtle)] px-1">J</kbd>
          <kbd className="amt mx-0.5 border border-[var(--border-subtle)] px-1">K</kbd> {i18n.t("导航 ·")}<kbd className="amt mx-0.5 border border-[var(--border-subtle)] px-1">/</kbd> {i18n.t("搜索 ·")}<kbd className="amt mx-0.5 border border-[var(--border-subtle)] px-1">Esc</kbd> {i18n.t("关闭")}</span>
        <span className="amt">{filtered.length} / {rows.length}</span>
      </div>
    </section>
  )
}
