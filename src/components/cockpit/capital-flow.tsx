import { i18n } from "@/i18n"
import { useMemo, useRef, useState } from "react"
import { Amount } from "./amount"
import { useCountUp } from "@/hooks/use-count-up"
import type { FlowLink, FlowNode, FlowTopology } from "@/lib/cockpit"
import { cn } from "@/lib/utils"

/** 桌面 / 移动各自一套拓扑几何：移动端不是删除可视化，而是紧凑重排。 */
interface LayoutCfg {
  W: number
  H: number
  TOP: number
  BOTTOM: number
  GAP: number
  NODE_W: number
  X: { source: number; pool: number; target: number }
  labelSize: number
  valueSize: number
  patternId: string
}

const DESKTOP: LayoutCfg = {
  W: 720, H: 500, TOP: 30, BOTTOM: 26, GAP: 16, NODE_W: 9,
  X: { source: 118, pool: 348, target: 574 },
  labelSize: 10.5, valueSize: 9, patternId: "hatch-stock-desktop",
}
const MOBILE: LayoutCfg = {
  W: 380, H: 430, TOP: 26, BOTTOM: 20, GAP: 14, NODE_W: 8,
  X: { source: 78, pool: 188, target: 296 },
  labelSize: 9.5, valueSize: 8.5, patternId: "hatch-stock-mobile",
}

interface PlacedNode extends FlowNode {
  x: number
  y: number
  h: number
}
interface Ribbon {
  link: FlowLink
  d: string
  share: number
}
interface Geometry {
  nodes: PlacedNode[]
  nodeById: Map<string, PlacedNode>
  ribbons: Ribbon[]
  pool: PlacedNode
}
interface Related {
  links: Set<string>
  nodes: Set<string>
}

function buildGeometry(topo: FlowTopology, c: LayoutCfg): Geometry {
  const sources = topo.nodes.filter((n) => n.kind === "source")
  const targets = topo.nodes.filter((n) => n.kind === "target")
  const maxCount = Math.max(sources.length, targets.length, 1)
  const usable = c.H - c.TOP - c.BOTTOM
  const scale = (usable - c.GAP * (maxCount - 1)) / Math.max(topo.total, 1)

  const place = (list: FlowNode[], x: number): PlacedNode[] => {
    const totalH = list.reduce((s, n) => s + n.value * scale, 0) + c.GAP * (list.length - 1)
    let y = c.TOP + (usable - totalH) / 2
    return list.map((n) => {
      const h = Math.max(2, n.value * scale)
      const placed = { ...n, x, y, h }
      y += h + c.GAP
      return placed
    })
  }

  const placedSources = place(sources, c.X.source)
  const placedTargets = place(targets, c.X.target)
  const totalH = Math.max(2, topo.total * scale)
  const pool: PlacedNode = {
    id: "pool", label: i18n.t("本月可支配"), value: topo.total, kind: "pool",
    color: "var(--accent-brand)", x: c.X.pool,
    y: c.TOP + (usable - totalH) / 2, h: totalH,
  }
  const nodeById = new Map<string, PlacedNode>()
  for (const n of [...placedSources, ...placedTargets, pool]) nodeById.set(n.id, n)

  const inLinks = topo.links.filter((l) => l.to === "pool")
  const outLinks = topo.links.filter((l) => l.from === "pool")
  let inCursor = pool.y
  let outCursor = pool.y

  const ribbonOf = (link: FlowLink, y1: number, y2: number, reverse: boolean): Ribbon => {
    const h = Math.max(1.5, link.value * scale)
    const x1 = reverse ? c.X.pool + c.NODE_W : c.X.source + c.NODE_W
    const x2 = reverse ? c.X.target : c.X.pool
    const ctrl = (x2 - x1) * 0.5
    const d = [
      `M ${x1} ${y1 - h / 2}`,
      `C ${x1 + ctrl} ${y1 - h / 2}, ${x2 - ctrl} ${y2 - h / 2}, ${x2} ${y2 - h / 2}`,
      `L ${x2} ${y2 + h / 2}`,
      `C ${x2 - ctrl} ${y2 + h / 2}, ${x1 + ctrl} ${y1 + h / 2}, ${x1} ${y1 + h / 2}`,
      "Z",
    ].join(" ")
    return { link, d, share: link.value / Math.max(topo.total, 1) }
  }

  const ribbons: Ribbon[] = []
  for (const link of inLinks) {
    const src = nodeById.get(link.from)!
    const h = Math.max(1.5, link.value * scale)
    ribbons.push(ribbonOf(link, src.y + src.h / 2, inCursor + h / 2, false))
    inCursor += h
  }
  for (const link of outLinks) {
    const dst = nodeById.get(link.to)!
    const h = Math.max(1.5, link.value * scale)
    ribbons.push(ribbonOf(link, outCursor + h / 2, dst.y + dst.h / 2, true))
    outCursor += h
  }

  return { nodes: [...placedSources, ...placedTargets, pool], nodeById, ribbons, pool }
}

interface FlowSvgProps {
  cfg: LayoutCfg
  geo: Geometry
  topology: FlowTopology
  active: string | null
  related: Related | null
  setActive: (id: string | null) => void
  /** 桌面 hover 跟随卡；移动端不传，改用底部固定追踪卡 */
  showTip?: (e: React.MouseEvent, label: string, value: number, share: number, hint: string) => void
}

function FlowSvg({ cfg, geo, topology, related, setActive, showTip }: FlowSvgProps) {
  const poolTotal = useCountUp(topology.total)
  const focus = (id: string, label: string, value: number, share: number, hint: string) =>
    (e: React.MouseEvent) => {
      setActive(id)
      showTip?.(e, label, value, share, hint)
    }

  return (
    <svg viewBox={`0 0 ${cfg.W} ${cfg.H}`} className="h-full w-full" role="img" aria-label={i18n.t("资金流向桑基图")}>
      <defs>
        <pattern id={cfg.patternId} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="7" fill="var(--finance-warning)" opacity="0.09" />
          <line x1="0" y1="0" x2="0" y2="7" stroke="var(--finance-warning)" strokeWidth="1.5" opacity="0.32" />
        </pattern>
      </defs>

      <text x={cfg.X.source - 8} y={15} textAnchor="end" className="eyebrow" fill="var(--text-muted)" fontSize="8.5">SOURCES</text>
      <text x={cfg.X.pool + 4} y={15} textAnchor="middle" className="eyebrow" fill="var(--text-secondary)" fontSize="8.5">
        POOL · ¥{Math.round(poolTotal).toLocaleString("en-US")}
      </text>
      {/* 窄视口右对齐，避免 ALLOCATION 末尾字母被 viewBox 右边界裁切 */}
      <text
        x={cfg.W < 500 ? cfg.W - 8 : cfg.X.target + cfg.NODE_W + 8}
        y={15}
        textAnchor={cfg.W < 500 ? "end" : undefined}
        className="eyebrow"
        fill="var(--text-muted)"
        fontSize="8.5"
      >
        ALLOCATION
      </text>

      {geo.ribbons.map(({ link, d, share }) => {
        const dim = related && !related.links.has(link.id)
        const on = related?.links.has(link.id)
        return (
          <path
            key={link.id}
            d={d}
            fill={link.label === i18n.t("账户结余支取") ? `url(#${cfg.patternId})` : link.color}
            opacity={dim ? 0.06 : on ? 0.92 : 0.5}
            className="cursor-pointer transition-opacity duration-200"
            onMouseEnter={focus(link.id, link.label, link.value, share, i18n.t("资金路径"))}
            onMouseMove={(e) => showTip?.(e, link.label, link.value, share, i18n.t("资金路径"))}
            onClick={focus(link.id, link.label, link.value, share, i18n.t("资金路径"))}
          />
        )
      })}

      {geo.nodes.map((n) => {
        const dim = related && !related.nodes.has(n.id)
        const isPool = n.kind === "pool"
        const share = n.value / Math.max(topology.total, 1)
        const handler = focus(n.id, n.label, n.value, share, n.hint ?? i18n.t("账期节点"))
        return (
          <g key={n.id} className="cursor-pointer" onMouseEnter={handler} onMouseMove={handler} onClick={handler}>
            <rect
              x={n.x} y={n.y}
              width={isPool ? cfg.NODE_W + 4 : cfg.NODE_W}
              height={n.h} rx="1"
              fill={isPool ? "var(--accent-brand)" : n.label === i18n.t("账户结余支取") ? `url(#${cfg.patternId})` : n.color}
              opacity={dim ? 0.18 : isPool ? 0.6 : 1}
              className="transition-opacity duration-200"
            />
            {n.kind !== "pool" && (
              <>
                <text
                  x={n.kind === "source" ? n.x - 8 : n.x + cfg.NODE_W + 8}
                  y={n.y + n.h / 2 - 2}
                  textAnchor={n.kind === "source" ? "end" : "start"}
                  fill="var(--text-primary)"
                  fontSize={cfg.labelSize}
                  fontWeight="600"
                  opacity={dim ? 0.28 : 1}
                  className="transition-opacity duration-200"
                >
                  {n.label}
                </text>
                <text
                  x={n.kind === "source" ? n.x - 8 : n.x + cfg.NODE_W + 8}
                  y={n.y + n.h / 2 + cfg.valueSize}
                  textAnchor={n.kind === "source" ? "end" : "start"}
                  fill="var(--text-secondary)"
                  fontSize={cfg.valueSize}
                  opacity={dim ? 0.2 : 0.95}
                  className="amt"
                >
                  ¥{Math.round(n.value).toLocaleString("en-US")}
                </text>
              </>
            )}
          </g>
        )
      })}
    </svg>
  )
}

interface TipState {
  x: number
  y: number
  label: string
  value: number
  share: number
  hint: string
}

export function CapitalFlow({ topology }: { topology: FlowTopology }) {
  const [active, setActive] = useState<string | null>(null)
  const [tip, setTip] = useState<TipState | null>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const geoDesktop = useMemo(() => buildGeometry(topology, DESKTOP), [topology])
  const geoMobile = useMemo(() => buildGeometry(topology, MOBILE), [topology])

  const related = useMemo<Related | null>(() => {
    if (!active) return null
    const links = new Set<string>()
    const nodes = new Set<string>([active])
    for (const l of topology.links) {
      if (l.from === active || l.to === active || l.id === active) {
        links.add(l.id)
        nodes.add(l.from)
        nodes.add(l.to)
      }
    }
    return { links, nodes }
  }, [active, topology.links])

  const activeInfo = useMemo(() => {
    if (!active) return null
    const node = geoDesktop.nodeById.get(active)
    const link = topology.links.find((l) => l.id === active)
    if (node) return { label: node.label, value: node.value, hint: node.hint ?? i18n.t("账期节点") }
    if (link) return { label: link.label, value: link.value, hint: i18n.t("资金路径") }
    return null
  }, [active, geoDesktop, topology.links])

  function showTip(e: React.MouseEvent, label: string, value: number, share: number, hint: string) {
    const rect = wrapRef.current?.getBoundingClientRect()
    if (!rect) return
    setTip({ x: e.clientX - rect.left, y: e.clientY - rect.top, label, value, share, hint })
  }

  return (
    <section className="panel glass-top flex h-full flex-col overflow-hidden" aria-label={i18n.t("资金流向拓扑")}>
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
        <div>
          <div className="eyebrow">{i18n.t("Capital Flow / 资金流向")}</div>
          <h2 className="mt-1.5 text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
            {i18n.t("收入如何被分配")}</h2>
          <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
            <span className="hidden md:inline">{i18n.t("悬停任一节点或路径，追踪资金来源与去向")}</span>
            <span className="md:hidden">{i18n.t("点按任一分类追踪资金去向")}</span>
            <span> · {topology.period}</span>
          </p>
        </div>
        <div className="flex items-center gap-1.5 pt-1 text-[10px] text-[var(--text-muted)]">
          <span className="inline-block size-1.5 animate-pulse rounded-full bg-[var(--finance-inflow)]" />
          LIVE
        </div>
      </div>

      {/* 桌面：沉浸式大焦点 SVG 桑基图 */}
      <div
        ref={wrapRef}
        className="dot-matrix relative hidden min-h-0 flex-1 md:block"
        onMouseLeave={() => { setActive(null); setTip(null) }}
      >
        <FlowSvg
          cfg={DESKTOP} geo={geoDesktop} topology={topology}
          active={active} related={related} setActive={setActive} showTip={showTip}
        />
        {tip && (
          <div
            className="panel-raised pointer-events-none absolute z-20 min-w-[168px] px-3 py-2.5"
            style={{
              left: Math.min(Math.max(tip.x + 14, 8), 430),
              top: Math.min(Math.max(tip.y - 12, 8), 350),
              borderColor: "var(--border-active)",
            }}
          >
            <div className="eyebrow !text-[9px]">{tip.hint}</div>
            <div className="mt-1 text-[13px] font-semibold text-[var(--text-primary)]">{tip.label}</div>
            <div className="mt-1.5 flex items-baseline justify-between gap-4">
              <Amount value={tip.value} cny className="text-[15px]" />
              <span className="amt text-[11px] text-[var(--text-secondary)]">
                {(tip.share * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 移动：同一套守恒拓扑的紧凑重排 + tap 追踪，不是普通列表 */}
      <div className="md:hidden">
        <div className="dot-matrix border-b border-[var(--border-subtle)] px-1 py-1">
          <FlowSvg
            cfg={MOBILE} geo={geoMobile} topology={topology}
            active={active} related={related} setActive={setActive}
          />
        </div>
        {activeInfo ? (
          <div className="sticky bottom-0 z-20 flex items-center justify-between gap-3 border-y border-[var(--border-active)] bg-[var(--bg-elevated)] px-4 py-2.5">
            <div>
              <div className="eyebrow !text-[9px]">{activeInfo.hint}</div>
              <div className="mt-0.5 text-[12px] font-semibold text-[var(--text-primary)]">{activeInfo.label}</div>
            </div>
            <div className="flex items-baseline gap-2">
              <Amount value={activeInfo.value} cny className="text-[14px]" />
              <span className="amt text-[11px] text-[var(--text-secondary)]">
                {((activeInfo.value / Math.max(topology.total, 1)) * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        ) : (
          <div className="border-b border-[var(--border-subtle)] px-4 py-2 text-[10px] text-[var(--text-muted)]">
            {i18n.t("点按上方任一节点或流带，查看金额与占比 · 其余路径自动变暗")}</div>
        )}
      </div>

      {/* 守恒校验条 */}
      <div className="grid grid-cols-3 border-t border-[var(--border-subtle)]">
        {[
          { k: i18n.t("流入合计"), v: topology.inflow, tone: "inflow" as const },
          { k: i18n.t("流出合计"), v: topology.outflow, tone: "outflow" as const },
          {
            k: topology.gap > 0 ? i18n.t("存量支取") : i18n.t("期末结余"),
            v: topology.gap > 0 ? topology.gap : topology.inflow - topology.outflow,
            tone: "warning" as const,
          },
        ].map((s, i) => (
          <div key={s.k} className={cn("px-4 py-3", i > 0 && "border-l border-[var(--border-subtle)]")}>
            <div className="eyebrow !text-[9px]">{s.k}</div>
            <Amount value={s.v} cny tone={s.tone} animate className="mt-1.5 text-[15px]" />
          </div>
        ))}
      </div>
    </section>
  )
}
