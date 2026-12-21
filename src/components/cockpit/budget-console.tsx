import { i18n } from "@/i18n"
import { useCallback, useMemo, useRef, useState } from "react"
import { RotateCcw } from "lucide-react"
import { Amount } from "./amount"
import { useDamped } from "@/hooks/use-damped"
import { compactAxis, monthDays, type BudgetLine } from "@/lib/cockpit"
import { cn } from "@/lib/utils"

const CW = 420
const CH = 92
const CPAD = { l: 4, r: 4, t: 8, b: 12 }

interface Props {
  lines: BudgetLine[]
  inflow: number
  month: string
  /** 按日累计的真实支出（索引 0 = 第 1 天） */
  dailyActual: number[]
}

const BUDGET_STORAGE_KEY = "pwt:budget-caps"

function loadCaps(month: string, lines: BudgetLine[]): number[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem(BUDGET_STORAGE_KEY) || "{}") as Record<
      string,
      Record<string, number>
    >
    const saved = raw[month]
    if (!saved) return lines.map((l) => l.cap)
    return lines.map((l) =>
      typeof saved[l.key] === "number" ? saved[l.key] : l.cap
    )
  } catch {
    return lines.map((l) => l.cap)
  }
}

function saveCaps(month: string, lines: BudgetLine[], caps: number[]) {
  try {
    const raw = JSON.parse(window.localStorage.getItem(BUDGET_STORAGE_KEY) || "{}") as Record<
      string,
      Record<string, number>
    >
    raw[month] = Object.fromEntries(lines.map((l, i) => [l.key, caps[i] ?? l.cap]))
    window.localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(raw))
  } catch {
    // 隐私模式写不进去就只留在当前会话
  }
}

export function BudgetConsole({ lines, inflow, month, dailyActual }: Props) {
  const [caps, setCaps] = useState<number[]>(() => loadCaps(month, lines))
  const [dragging, setDragging] = useState<number | null>(null)
  // 用 ref 记录实时拖拽目标，避免快速 pointermove 落在 state 更新前丢失
  const draggingRef = useRef<number | null>(null)
  const trackRefs = useRef<Array<HTMLDivElement | null>>([])

  const days = monthDays(month)
  const budgetTotal = caps.reduce((s, c) => s + c, 0)
  const actualTotal = lines.reduce((s, l) => s + l.actual, 0)
  const dampedTotal = useDamped(budgetTotal, 0.14, 0.76)
  const projected = inflow - dampedTotal
  const maxCap = Math.max(14000, ...lines.map((l) => Math.round(l.actual * 2.2)))

  // 结余曲线：预算累计 vs 真实累计，随拖拽阻尼重绘
  const curve = useMemo(() => {
    const budgetPath: string[] = []
    const actualPath: string[] = []
    const maxV = Math.max(dampedTotal, actualTotal, inflow, 1) * 1.08
    const x = (d: number) => CPAD.l + (d / (days - 1)) * (CW - CPAD.l - CPAD.r)
    const y = (v: number) => CH - CPAD.b - (v / maxV) * (CH - CPAD.t - CPAD.b)
    for (let d = 0; d < days; d++) {
      const bv = (dampedTotal * (d + 1)) / days
      budgetPath.push(`${d ? "L" : "M"} ${x(d).toFixed(1)} ${y(bv).toFixed(1)}`)
      const av = (dailyActual[d] ?? 0) + (d / days) * (actualTotal - (dailyActual[days - 1] ?? 0))
      actualPath.push(`${d ? "L" : "M"} ${x(d).toFixed(1)} ${y(Math.min(av, actualTotal)).toFixed(1)}`)
    }
    return { budget: budgetPath.join(" "), actual: actualPath.join(" "), x, y, maxV }
  }, [dampedTotal, actualTotal, inflow, days, dailyActual])

  const lineKeys = lines.map((l) => l.key).join("|")
  const capsKey = `${month}|${lineKeys}`
  const [prevCapsKey, setPrevCapsKey] = useState(capsKey)
  if (capsKey !== prevCapsKey) {
    setPrevCapsKey(capsKey)
    setCaps(loadCaps(month, lines))
  }

  const setCap = useCallback((idx: number, value: number) => {
    setCaps((prev) => {
      const next = prev.map((c, i) => (i === idx ? Math.max(0, Math.round(value)) : c))
      saveCaps(month, lines, next)
      return next
    })
  }, [lines, month])

  const fromPointer = useCallback(
    (idx: number, clientX: number) => {
      const el = trackRefs.current[idx]
      if (!el) return
      const rect = el.getBoundingClientRect()
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
      setCap(idx, ratio * maxCap)
    },
    [maxCap, setCap]
  )

  const reset = () => {
    const next = lines.map((l) => l.cap)
    setCaps(next)
    saveCaps(month, lines, next)
  }

  return (
    <section className="panel glass-top flex h-full flex-col overflow-hidden" aria-label={i18n.t("预算控制台")}>
      <div className="flex items-start justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
        <div>
          <div className="eyebrow">{i18n.t("Budget Console / 预算分配")}</div>
          <h2 className="mt-1 text-[13px] font-semibold text-[var(--text-primary)]">
            {i18n.t("拖拽调整额度 · 结余实时重算")}</h2>
        </div>
        <button
          type="button"
          onClick={reset}
          className="focus-ring flex items-center gap-1 border border-[var(--border-subtle)] px-2 py-1 text-[10px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-active)] hover:text-[var(--text-primary)]"
        >
          <RotateCcw className="size-3" />
          {i18n.t("重置")}</button>
      </div>

      {/* 预计结余 + 实时重算曲线 */}
      <div className="border-b border-[var(--border-subtle)] px-4 pt-2 pb-0.5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="eyebrow !text-[9px]">{i18n.t("预计月末结余 / PROJECTED")}</div>
            <Amount
              value={projected}
              signed
              cny
              animate
              tone={projected >= 0 ? "inflow" : "outflow"}
              className="mt-1 text-[22px]"
            />
          </div>
          <div className="text-right">
            <div className="eyebrow !text-[9px]">{i18n.t("预算总额")}</div>
            <Amount value={dampedTotal} cny animate className="mt-1 text-[14px]" tone="warning" />
          </div>
        </div>
        <svg viewBox={`0 0 ${CW} ${CH}`} className="mt-0.5 h-[48px] w-full" role="img" aria-label={i18n.t("预算累计与真实累计支出对比曲线")}>
          {[0.5, 1].map((t) => (
            <line key={t} x1={CPAD.l} y1={CPAD.t + t * (CH - CPAD.t - CPAD.b)} x2={CW - CPAD.r} y2={CPAD.t + t * (CH - CPAD.t - CPAD.b)} stroke="var(--border-subtle)" strokeWidth="1" />
          ))}
          <path d={curve.budget} fill="none" stroke="var(--finance-warning)" strokeWidth="1.6" strokeDasharray="4 3" />
          <path d={curve.actual} fill="none" stroke="var(--finance-outflow)" strokeWidth="1.6" />
          <text x={CW - CPAD.r} y={CH - 2} textAnchor="end" fill="var(--text-muted)" fontSize="8" className="amt">
            {days}{i18n.t("天 · 上限")} {compactAxis(curve.maxV)}
          </text>
        </svg>
        <div className="flex gap-3 pb-1 text-[9px] text-[var(--text-muted)]">
          <span className="flex items-center gap-1"><span className="inline-block h-px w-4 border-t border-dashed border-[var(--finance-warning)]" />{i18n.t("预算累计")}</span>
          <span className="flex items-center gap-1"><span className="inline-block h-px w-4 bg-[var(--finance-outflow)]" />{i18n.t("真实累计")}</span>
        </div>
      </div>

      {/* 可拖拽预算科目：桌面双列紧凑排布，7 类默认全部可见；移动单列便于拖拽 */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-1.5">
        <div className="grid grid-cols-1 gap-x-4 md:grid-cols-2">
        {lines.map((line, idx) => {
          const ratio = Math.min(1, caps[idx] / maxCap)
          const over = line.actual > caps[idx]
          return (
            <div
              key={line.key}
              className={cn(
                "py-1",
                // 奇数项时让末项跨两列，消除双列网格最后一行右侧留白
                lines.length % 2 === 1 && idx === lines.length - 1 && "md:col-span-2"
              )}
              style={{ borderTop: idx >= 2 ? "1px solid var(--border-subtle)" : "none" }}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-primary)]">
                  <span className="inline-block size-1.5" style={{ background: line.color }} />
                  {line.label}
                  {over && <span className="amt text-[9px] text-[var(--finance-outflow)]">{i18n.t("超支")}</span>}
                </span>
                <span className="flex items-baseline gap-1.5">
                  <span
                    className="amt text-[9px] text-[var(--text-muted)] md:hidden"
                    title={i18n.tpl("实际支出 ¥{0}", line.actual.toFixed(2))}
                  >
                    {i18n.t("实 ¥")}{Math.round(line.actual).toLocaleString("en-US")}
                  </span>
                  <Amount value={caps[idx]} cny className="text-[11px]" tone={over ? "outflow" : "primary"} />
                </span>
              </div>
              <div
                ref={(el) => { trackRefs.current[idx] = el }}
                role="slider"
                tabIndex={0}
                aria-label={i18n.tpl("{0}预算额度", line.label)}
                aria-valuemin={0}
                aria-valuemax={maxCap}
                aria-valuenow={caps[idx]}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  draggingRef.current = idx
                  setDragging(idx)
                  fromPointer(idx, e.clientX)
                }}
                onPointerMove={(e) => { if (draggingRef.current === idx) fromPointer(idx, e.clientX) }}
                onPointerUp={() => { draggingRef.current = null; setDragging(null) }}
                onPointerCancel={() => { draggingRef.current = null; setDragging(null) }}
                onKeyDown={(e) => {
                  const step = Math.round(maxCap / 40)
                  if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); setCap(idx, caps[idx] + step) }
                  if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); setCap(idx, caps[idx] - step) }
                }}
                className={cn(
                  "focus-ring relative mt-1.5 h-[7px] w-full cursor-ew-resize touch-none bg-[var(--bg-elevated)]",
                  dragging === idx && "ring-1 ring-[var(--border-active)]"
                )}
              >
                <div
                  className="absolute inset-y-0 left-0"
                  style={{ width: `${ratio * 100}%`, background: line.color, opacity: 0.42 }}
                />
                {/* 实际支出刻度 */}
                <div
                  className="absolute inset-y-[-2px] w-px bg-[var(--text-secondary)]"
                  style={{ left: `${Math.min(1, line.actual / maxCap) * 100}%` }}
                  aria-hidden
                />
                <div
                  className={cn(
                    "absolute top-1/2 size-[11px] -translate-x-1/2 -translate-y-1/2 border border-[var(--bg-canvas)] transition-transform",
                    dragging === idx && "scale-125"
                  )}
                  style={{ left: `${ratio * 100}%`, background: line.color }}
                  aria-hidden
                />
              </div>
            </div>
          )
        })}
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-1.5">
        <span className="eyebrow !text-[9px]">{lines.length} {i18n.t("类预算 · 拖拽或方向键微调")}</span>
        <span className="amt text-[9px] text-[var(--text-muted)]">
          {i18n.t("已用 ¥")}{Math.round(actualTotal).toLocaleString("en-US")}
        </span>
      </div>
    </section>
  )
}
