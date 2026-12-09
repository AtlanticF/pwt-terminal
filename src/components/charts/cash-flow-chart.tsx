import { i18n } from "@/i18n"
import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts"
import { Activity } from "lucide-react"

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
import { CNY } from "@/components/copyable-number"


export interface CashFlowMonth {
  month: string // YYYY-MM
  inflow: number
  outflow: number
  net: number
}


export function CashFlowChart({ data }: { data: CashFlowMonth[] }) {
const chartConfig = {
  inflow: { label: i18n.t("现金流入"), color: "var(--color-chart-2)" },
  outflow: { label: i18n.t("现金流出"), color: "var(--color-chart-5)" },
  net: { label: i18n.t("净现金流"), color: "var(--color-chart-1)" },
} satisfies ChartConfig
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle>{i18n.t("现金流趋势")}</CardTitle>
        <CardDescription>
          {i18n.t("近")} {data.length} {i18n.t("个月流入 / 流出（柱）与净现金流（线），单位：元")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 items-center justify-center">
        {data.length === 0 ? (
          <EmptyState
            icon={Activity}
            title={i18n.t("还没有现金流数据")}
            description={i18n.t("录入现金流入 / 流出后，这里会展示月度现金流趋势。")}
            className="py-10"
          />
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-[280px] w-full"
          >
            <ComposedChart data={data} margin={{ left: 8, right: 8, top: 8 }}>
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
                width={64}
                tickFormatter={(value) =>
                  value >= 10000
                    ? i18n.tpl("{0}万", (value / 10000).toLocaleString("zh-CN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      }))
                    : value.toLocaleString("zh-CN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })
                }
              />
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    indicator="dot"
                    formatter={(value) => <CNY value={Number(value)} />}
                  />
                }
              />
              <Bar
                dataKey="inflow"
                fill="var(--color-chart-2)"
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
              />
              <Bar
                dataKey="outflow"
                fill="var(--color-chart-5)"
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
              />
              <Line
                dataKey="net"
                type="monotone"
                stroke="var(--color-chart-1)"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
              <ChartLegend content={<ChartLegendContent />} />
            </ComposedChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
