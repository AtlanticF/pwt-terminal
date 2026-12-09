import { i18n } from "@/i18n"
import { useMemo, useState } from "react"
import { Cell, Label, Pie, PieChart, Sector } from "recharts"
import type { PieSectorShapeProps } from "recharts/types/polar/Pie"
import { ChartPie } from "lucide-react"

import { EmptyState } from "@/components/empty-state"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { CNY, CopyablePercent } from "@/components/copyable-number"

import type { CashFlowRecord, CashFlowType } from "@/data/types"
import { cn } from "@/lib/utils"

/** 最多显示这么多块，再多的合并成「其余 N 类」，避免饼图碎成一圈末屑 */
const MAX_SLICES = 8

const CHART_VARS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
]

/** 超过 5 类时把基础色按透明度再排一轮，保证相邻块颜色不撞 */
function paletteAt(index: number) {
  const base = CHART_VARS[index % CHART_VARS.length]
  const round = Math.floor(index / CHART_VARS.length)
  if (round === 0) return base
  return `color-mix(in oklab, ${base} ${Math.max(35, 100 - round * 30)}%, transparent)`
}

export interface CategorySlice {
  category: string
  value: number
  count: number
  ratio: number
  fill: string
  /** 「其余 N 类」是聚合出来的，点它没法筛明细 */
  virtual?: boolean
}


export function CategoryBreakdownChart({
  records,
  scopeLabel,
  activeCategory,
  onSelectCategory,
}: {
  /** 已经过月份筛选的流水 */
  records: CashFlowRecord[]
  scopeLabel: string
  activeCategory: string | null
  onSelectCategory: (category: string | null) => void
}) {
const SIDE_LABEL: Record<CashFlowType, string> = {
  inflow: i18n.t("流入"),
  outflow: i18n.t("流出"),
}
  const [side, setSide] = useState<CashFlowType>("outflow")
  const [focus, setFocus] = useState("")

  const slices = useMemo<CategorySlice[]>(() => {
    const map = new Map<string, { category: string; value: number; count: number }>()
    let total = 0
    for (const r of records) {
      if (r.type !== side) continue
      const row = map.get(r.category) ?? { category: r.category, value: 0, count: 0 }
      row.value += r.amount
      row.count += 1
      total += r.amount
      map.set(r.category, row)
    }
    const sorted = Array.from(map.values()).sort((a, b) => b.value - a.value)
    const head = sorted.slice(0, MAX_SLICES)
    if (sorted.length > MAX_SLICES) {
      const rest = sorted.slice(MAX_SLICES)
      head.push({
        category: i18n.tpl("其余 {0} 类", rest.length),
        value: rest.reduce((sum, r) => sum + r.value, 0),
        count: rest.reduce((sum, r) => sum + r.count, 0),
      })
    }
    return head.map((row, index) => ({
      ...row,
      ratio: total > 0 ? row.value / total : 0,
      fill: paletteAt(index),
      virtual: index >= MAX_SLICES || undefined,
    }))
  }, [records, side])

  const total = useMemo(
    () => slices.reduce((sum, s) => sum + s.value, 0),
    [slices]
  )

  // 高亮块：数据变了就回退到第一块，不用 effect 兜
  const focusExists = slices.some((s) => s.category === focus)
  const effectiveFocus = focusExists ? focus : (slices[0]?.category ?? "")
  const focusIndex = slices.findIndex((s) => s.category === effectiveFocus)
  const focusSlice = focusIndex >= 0 ? slices[focusIndex] : undefined

  const chartConfig = useMemo<ChartConfig>(() => {
    const config: ChartConfig = { value: { label: i18n.t("金额") } }
    for (const slice of slices) {
      config[slice.category] = {
        label: slice.category,
        color: slice.fill,
      }
    }
    return config
  }, [slices])

  const renderPieShape = ({ index, outerRadius = 0, ...props }: PieSectorShapeProps) => {
    if (index === focusIndex) {
      return (
        <g>
          <Sector {...props} outerRadius={outerRadius + 8} />
          <Sector
            {...props}
            outerRadius={outerRadius + 20}
            innerRadius={outerRadius + 10}
          />
        </g>
      )
    }
    return <Sector {...props} outerRadius={outerRadius} />
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ChartPie aria-hidden className="size-4 text-muted-foreground" />
          <span>{i18n.t("分类拆分")}</span>
        </CardTitle>
        <CardDescription>
          {scopeLabel}{i18n.t("内按")}{SIDE_LABEL[side]}{i18n.t("分类占比。点右侧分类可把下方明细筛到该分类。")}</CardDescription>
        <CardAction>
          <div className="flex rounded-md border p-0.5">
            {(["outflow", "inflow"] as CashFlowType[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setSide(key)
                  setFocus("")
                }}
                className={cn(
                  "rounded-[5px] px-2.5 py-1 text-xs transition-colors",
                  side === key
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {SIDE_LABEL[key]}
              </button>
            ))}
          </div>
        </CardAction>
      </CardHeader>

      <CardContent>
        {slices.length === 0 ? (
          <EmptyState
            icon={ChartPie}
            title={i18n.tpl("这个口径下没有{0}记录", SIDE_LABEL[side])}
            description={i18n.tpl("切换到{0}试试，或换个月份看看。", side === "outflow" ? i18n.t("流入") : i18n.t("流出"))}
            className="py-8"
          />
        ) : (
          <div className="flex flex-col items-center gap-6 lg:flex-row">
            <ChartContainer
              config={chartConfig}
              className="mx-auto aspect-square w-full max-w-[260px] shrink-0"
            >
              <PieChart>
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      hideLabel
                      formatter={(value) => <CNY value={Number(value)} />}
                    />
                  }
                />
                <Pie
                  data={slices}
                  dataKey="value"
                  nameKey="category"
                  innerRadius={58}
                  strokeWidth={3}
                  paddingAngle={2}
                  shape={renderPieShape}
                  onClick={(entry: unknown) => {
                    const row = entry as { category?: string } | undefined
                    if (row?.category) setFocus(row.category)
                  }}
                >
                  {slices.map((slice) => (
                    <Cell key={slice.category} fill={slice.fill} />
                  ))}
                  <Label
                    content={({ viewBox }) => {
                      if (
                        viewBox &&
                        "cx" in viewBox &&
                        "cy" in viewBox &&
                        focusSlice
                      ) {
                        return (
                          <text
                            x={viewBox.cx}
                            y={viewBox.cy}
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            <tspan
                              x={viewBox.cx}
                              y={viewBox.cy}
                              className="fill-foreground text-xl font-bold"
                            >
                              <CNY value={focusSlice.value} />
                            </tspan>
                            <tspan
                              x={viewBox.cx}
                              y={(viewBox.cy || 0) + 22}
                              className="fill-muted-foreground text-xs"
                            >
                              {focusSlice.category} ·{" "}
                              <CopyablePercent value={focusSlice.ratio * 100} />
                            </tspan>
                          </text>
                        )
                      }
                      return null
                    }}
                  />
                </Pie>
              </PieChart>
            </ChartContainer>

            <div className="flex w-full flex-col gap-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{i18n.t("分类 ·")} {slices.length} {i18n.t("项")}</span>
                <span>{SIDE_LABEL[side]}{i18n.t("合计")} <CNY value={total} /></span>
              </div>
              {slices.map((slice) => {
                const active = slice.category === activeCategory
                return (
                  <button
                    key={slice.category}
                    type="button"
                    disabled={slice.virtual}
                    aria-pressed={active}
                    onMouseEnter={() => !slice.virtual && setFocus(slice.category)}
                    onClick={() => {
                      setFocus(slice.category)
                      if (slice.virtual) return
                      onSelectCategory(active ? null : slice.category)
                    }}
                    className={cn(
                      "flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors",
                      slice.virtual
                        ? "cursor-default opacity-80"
                        : "hover:bg-muted",
                      active && "bg-muted"
                    )}
                  >
                    <span
                      className="size-2.5 shrink-0 rounded-xs"
                      style={{ backgroundColor: slice.fill }}
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {slice.category}
                      {active ? (
                        <Badge variant="secondary" className="ml-1.5">
                          {i18n.t("筛选中")}</Badge>
                      ) : null}
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                      {slice.count} {i18n.t("笔")}</span>
                    <span className="w-24 shrink-0 text-right tabular-nums">
                      <CNY value={slice.value} />
                    </span>
                    <span className="w-12 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                      <CopyablePercent value={slice.ratio * 100} />
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
