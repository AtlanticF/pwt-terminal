import { i18n } from "@/i18n"
import { useMemo, useRef, useState } from "react"
import { Amount } from "./amount"
import { AnimatedNumber } from "./animated-number"
import { compactAxis, type NetWorthPoint } from "@/lib/cockpit"
import { cn } from "@/lib/utils"

const W = 460
const H = 168
const PAD = { l: 6, r: 6, t: 14, b: 20 }

interface Props {
  points: NetWorthPoint[]
  title?: string
}

export function NetWorthPulse({ points }: Props) {
  const [hover, setHover] = useState<number | null>(null)
  const [range, setRange] = useState<{ a: number | null; b: number | null }>({ a: null, b: null })
  const wrapRef = useRef<HTMLDivElement>(null)

  const geo = useMemo(() => {
    if (points.length < 2) return null
    const vals = points.map((p) => p.value)
    const min = Math.min(...vals)
    const max = Math.max(...vals)
    const span = Math.max(max - min, 1)
    const lo = min - span * 0.16
    const hi = max + span * 0.16
    const x = (i: number) => PAD.l + (i / (points.length - 1)) * (W - PAD.l - PAD.r)
    const y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b)
    const line = points.map((p, i) => `${i ? "L" : "M"} ${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(" ")
    const area = `${line} L ${x(points.length - 1).toFixed(1)} ${H - PAD.b} L ${x(0).toFixed(1)} ${H - PAD.b} Z`
    return { min, max, lo, hi, x, y, line, area }
  }, [points])

  const first = points[0]?.value ?? 0
  const last = points[points.length - 1]?.value ?? 0
  const totalDelta = last - first
  const totalPct = first ? (totalDelta / first) * 100 : 0

  const rangeDelta = useMemo(() => {
    if (range.a === null || range.b === null) return null
    const va = points[range.a]?.value ?? 0
    const vb = points[range.b]?.value ?? 0
    return { delta: vb - va, pct: va ? ((vb - va) / va) * 100 : 0 }
  }, [range, points])

  function onMove(e: React.MouseEvent<SVGSVGElement>) {
    if (!geo) return
    const rect = e.currentTarget.getBoundingClientRect()
    const rx = ((e.clientX - rect.left) / rect.width) * W
    const idx = Math.round(((rx - PAD.l) / (W - PAD.l - PAD.r)) * (points.length - 1))
    setHover(Math.max(0, Math.min(points.length - 1, idx)))
  }

  function onClick() {
    if (hover === null) return
    if (range.a === null || range.b !== null) setRange({ a: hover, b: null })
    else if (hover !== range.a) setRange({ a: range.a, b: hover })
  }

  const hp = hover !== null ? points[hover] : null
  const up = totalDelta >= 0

  return (
    <section className="panel glass-top flex h-full flex-col overflow-hidden" aria-label={i18n.t("净资产脉冲曲线")}>
      <div className="flex items-start justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
        <div>
          <div className="eyebrow">{i18n.t("Net Worth Pulse / 资产脉冲")}</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <Amount value={last} cny animate className="text-[19px]" />
            <span
              className={cn(
                "amt text-[11px]",
                up ? "text-[var(--finance-inflow)]" : "text-[var(--finance-outflow)]"
              )}
            >
              <AnimatedNumber
                value={totalPct}
                format={(v) => `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`}
              />
            </span>
          </div>
        </div>
        <div className="text-right">
          <div className="eyebrow !text-[9px]">{i18n.t("区间对比")}</div>
          <div className="mt-1 text-[10px] leading-tight text-[var(--text-muted)]">
            {range.a === null
              ? i18n.t("点击曲线设起点")
              : range.b === null
                ? i18n.t("再点击设终点")
                : `${points[range.a]?.label} → ${points[range.b]?.label}`}
          </div>
        </div>
      </div>

      <div ref={wrapRef} className="relative min-h-0 flex-1 px-2 pt-1">
        {geo && (
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-full w-full cursor-crosshair"
            onMouseMove={onMove}
            onMouseLeave={() => setHover(null)}
            onClick={onClick}
            role="img"
            aria-label={i18n.t("净资产走势，鼠标移动可十字准星追踪，点击可设定对比区间")}
          >
            {/* 水平参考线 */}
            {[0, 0.5, 1].map((t) => {
              const yy = PAD.t + t * (H - PAD.t - PAD.b)
              return (
                <g key={t}>
                  <line x1={PAD.l} y1={yy} x2={W - PAD.r} y2={yy} stroke="var(--border-subtle)" strokeWidth="1" />
                  <text x={W - PAD.r - 2} y={yy - 3} textAnchor="end" fill="var(--text-muted)" fontSize="8" className="amt">
                    {compactAxis(geo.hi - t * (geo.hi - geo.lo))}
                  </text>
                </g>
              )
            })}

            {/* 区间高亮 */}
            {range.a !== null && range.b !== null && (
              <rect
                x={geo.x(Math.min(range.a, range.b))}
                y={PAD.t}
                width={Math.abs(geo.x(range.b) - geo.x(range.a))}
                height={H - PAD.t - PAD.b}
                fill="var(--accent-brand)"
                opacity="0.06"
              />
            )}

            <path d={geo.area} fill="var(--finance-inflow)" opacity="0.07" />
            <path d={geo.line} fill="none" stroke="var(--finance-inflow)" strokeWidth="1.8" strokeLinejoin="round" />

            {/* 扎账锚点 */}
            {points.map((p, i) =>
              p.exact ? (
                <circle key={i} cx={geo.x(i)} cy={geo.y(p.value)} r="2.6" fill="var(--bg-canvas)" stroke="var(--accent-brand)" strokeWidth="1.4" />
              ) : null
            )}

            {/* 十字准星 */}
            {hover !== null && (
              <g pointerEvents="none">
                <line x1={geo.x(hover)} y1={PAD.t} x2={geo.x(hover)} y2={H - PAD.b} stroke="var(--border-active)" strokeWidth="1" strokeDasharray="3 3" />
                <line x1={PAD.l} y1={geo.y(points[hover].value)} x2={W - PAD.r} y2={geo.y(points[hover].value)} stroke="var(--border-active)" strokeWidth="1" strokeDasharray="3 3" />
                <circle cx={geo.x(hover)} cy={geo.y(points[hover].value)} r="4.5" fill="var(--finance-inflow)" stroke="var(--bg-canvas)" strokeWidth="2" />
              </g>
            )}
          </svg>
        )}
        {hp && geo && (
          <div
            className="panel-raised pointer-events-none absolute z-20 px-2.5 py-1.5"
            style={{
              left: `min(calc(${(geo.x(hover!) / W) * 100}% + 8px), calc(100% - 140px))`,
              top: 4,
              borderColor: "var(--border-active)",
            }}
          >
            <div className="eyebrow !text-[8px]">{hp.label}</div>
            <Amount value={hp.value} cny className="mt-0.5 text-[12px]" />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-4 py-2">
        <div className="flex items-center gap-3 text-[10px] text-[var(--text-muted)]">
          <span className="flex items-center gap-1"><span className="inline-block size-1.5 rounded-full bg-[var(--finance-inflow)]" />{i18n.t("扎账锚点")}</span>
          <span className="flex items-center gap-1"><span className="inline-block size-1.5 rounded-full border border-[var(--border-active)]" />{i18n.t("旬度插值")}</span>
        </div>
        {rangeDelta && (
          <Amount
            value={rangeDelta.delta}
            signed
            cny
            tone={rangeDelta.delta >= 0 ? "inflow" : "outflow"}
            className="text-[12px]"
          />
        )}
      </div>
    </section>
  )
}
