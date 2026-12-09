import { i18n } from "@/i18n"
import * as React from "react"
import { Label, Pie, PieChart, Sector } from "recharts"
import type { PieSectorShapeProps } from "recharts/types/polar/Pie"
import { PieChart as PieChartIcon } from "lucide-react"

import { EmptyState } from "@/components/empty-state"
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { CNY } from "@/components/copyable-number"

import { cn } from "@/lib/utils"

export interface AllocationSlice {
  category: string
  value: number
  fill: string
}

export function AssetAllocationChart({
  data,
  className,
}: {
  data: AllocationSlice[]
  className?: string
}) {
  const id = "asset-allocation"

  const [activeCategory, setActiveCategory] = React.useState(
    data[0]?.category ?? ""
  )

  // 当前选中类别在数据中不存在时（数据更新后），直接派生回退值，无需 effect
  const activeExists = data.some((d) => d.category === activeCategory)
  const effectiveActive = activeExists
    ? activeCategory
    : (data[0]?.category ?? "")

  const activeIndex = React.useMemo(
    () => data.findIndex((item) => item.category === effectiveActive),
    [data, effectiveActive]
  )
  const categories = React.useMemo(
    () => data.map((item) => item.category),
    [data]
  )
  const total = React.useMemo(
    () => data.reduce((sum, d) => sum + d.value, 0),
    [data]
  )

  // 动态构建 chartConfig：资产类别来自用户录入，无法写死
  const chartConfig = React.useMemo<ChartConfig>(() => {
    const config: ChartConfig = { value: { label: i18n.t("金额") } }
    for (const slice of data) {
      config[slice.category] = { label: slice.category }
    }
    return config
  }, [data])

  const renderPieShape = React.useCallback(
    ({ index, outerRadius = 0, ...props }: PieSectorShapeProps) => {
      if (index === activeIndex) {
        return (
          <g>
            <Sector {...props} outerRadius={outerRadius + 10} />
            <Sector
              {...props}
              outerRadius={outerRadius + 25}
              innerRadius={outerRadius + 12}
            />
          </g>
        )
      }

      return <Sector {...props} outerRadius={outerRadius} />
    },
    [activeIndex]
  )

  const activeSlice = activeIndex >= 0 ? data[activeIndex] : undefined
  const activePct =
    activeSlice && total > 0 ? (activeSlice.value / total) * 100 : 0

  // 空数据占位
  if (data.length === 0) {
    return (
      <Card className={cn("flex flex-col", className)}>
        <CardHeader>
          <CardTitle>{i18n.t("资产配置")}</CardTitle>
          <CardDescription>{i18n.t("按类别占比（折合人民币）")}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-1 items-center justify-center py-10">
          <EmptyState
            icon={PieChartIcon}
            title={i18n.t("暂无资产数据")}
            description={i18n.t("录入资产账户后，这里会按类别展示占比。")}
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card data-chart={id} className={cn("flex flex-col", className)}>
      <CardHeader>
        <CardTitle>{i18n.t("资产配置")}</CardTitle>
        <CardDescription>{i18n.t("按类别占比（折合人民币）")}</CardDescription>
        <CardAction>
          <Select value={effectiveActive} onValueChange={setActiveCategory}>
            <SelectTrigger className="w-[150px]" aria-label={i18n.t("选择资产类别")}>
              <SelectValue placeholder={i18n.t("选择类别")} />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectGroup>
                <SelectLabel>{i18n.t("资产类别")}</SelectLabel>
                {categories.map((key) => {
                  const slice = data.find((d) => d.category === key)
                  const config = chartConfig[key]
                  if (!slice || !config) return null
                  return (
                    <SelectItem key={key} value={key}>
                      <span className="flex items-center gap-2 text-xs">
                        <span
                          className="size-2.5 shrink-0 rounded-xs"
                          style={{ backgroundColor: slice.fill }}
                        />
                        {config.label}
                      </span>
                    </SelectItem>
                  )
                })}
              </SelectGroup>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 justify-center">
        <ChartContainer
          id={id}
          config={chartConfig}
          className="mx-auto aspect-square w-full max-w-[300px]"
        >
          <PieChart>
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel />}
            />
            <Pie
              data={data}
              dataKey="value"
              nameKey="category"
              innerRadius={60}
              strokeWidth={4}
              paddingAngle={2}
              shape={renderPieShape}
            >
              <Label
                content={({ viewBox }) => {
                  if (
                    viewBox &&
                    "cx" in viewBox &&
                    "cy" in viewBox &&
                    activeSlice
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
                          className="fill-foreground text-2xl font-bold"
                        >
                          <CNY value={activeSlice.value} />
                        </tspan>
                        <tspan
                          x={viewBox.cx}
                          y={(viewBox.cy || 0) + 24}
                          className="fill-muted-foreground text-xs"
                        >
                          {activeSlice.category} · {activePct.toFixed(1)}%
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
      </CardContent>
    </Card>
  )
}
