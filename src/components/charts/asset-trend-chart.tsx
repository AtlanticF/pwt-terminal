import { i18n } from "@/i18n"
import { useMemo } from "react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { TrendingUp } from "lucide-react"

import { EmptyState } from "@/components/empty-state"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { cn } from "@/lib/utils"

import type { MonthlyCloseRecord } from "@/data/types"


export function AssetTrendChart({
  records,
  className,
}: {
  records: MonthlyCloseRecord[]
  className?: string
}) {
const chartConfig = {
  assets: { label: i18n.t("总资产"), color: "var(--color-chart-1)" },
  liabilities: { label: i18n.t("总负债"), color: "var(--color-chart-5)" },
  netAssets: { label: i18n.t("净资产"), color: "var(--color-chart-2)" },
} satisfies ChartConfig
  const data = useMemo(
    () =>
      [...records]
        .sort((a, b) => (a.month > b.month ? 1 : -1))
        .map((r) => ({
          month: r.month,
          assets: r.assets,
          liabilities: r.liabilities,
          netAssets: r.netAssets,
        })),
    [records]
  )

  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader>
        <CardTitle>{i18n.t("资产变化趋势")}</CardTitle>
        <CardDescription>{i18n.t("基于月度扎账记录（元）")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 items-center justify-center">
        {data.length === 0 ? (
          <EmptyState
            icon={TrendingUp}
            title={i18n.t("还没有扎账记录")}
            description={i18n.t("完成月度扎账后，这里会展示资产、负债与净资产的变化趋势。")}
            className="py-10"
          />
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-[280px] w-full"
          >
            <AreaChart data={data} margin={{ left: 8, right: 8, top: 8 }}>
              <defs>
                <linearGradient id="fillAssets" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-chart-1)"
                    stopOpacity={0.25}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-chart-1)"
                    stopOpacity={0.02}
                  />
                </linearGradient>
                <linearGradient id="fillNet" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-chart-2)"
                    stopOpacity={0.25}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-chart-2)"
                    stopOpacity={0.02}
                  />
                </linearGradient>
                <linearGradient id="fillLiab" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-chart-5)"
                    stopOpacity={0.2}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-chart-5)"
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                width={48}
                tickFormatter={(value) =>
                  value >= 10000 ? i18n.tpl("{0}万", Math.round(value / 10000)) : `${value}`
                }
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="dot" />}
              />
              <Area
                dataKey="assets"
                type="natural"
                fill="url(#fillAssets)"
                fillOpacity={1}
                stroke="var(--color-chart-1)"
                strokeWidth={2}
              />
              <Area
                dataKey="netAssets"
                type="natural"
                fill="url(#fillNet)"
                fillOpacity={1}
                stroke="var(--color-chart-2)"
                strokeWidth={2}
              />
              <Area
                dataKey="liabilities"
                type="natural"
                fill="url(#fillLiab)"
                fillOpacity={1}
                stroke="var(--color-chart-5)"
                strokeWidth={2}
              />
              <ChartLegend content={<ChartLegendContent />} />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
