import { i18n } from "@/i18n"
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts"

import {
  Card,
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
import { CNY } from "@/components/copyable-number"


export interface LiquidityBucket {
  level: "高" | "中" | "低"
  amount: number
  count: number
  fill: string
}


export function LiquidityChart({ data }: { data: LiquidityBucket[] }) {
const chartConfig = {
  amount: { label: i18n.t("金额") },
  高: { label: i18n.t("高流动性（可随时动用）"), color: "var(--color-chart-1)" },
  中: { label: i18n.t("中等流动性（短期可变现）"), color: "var(--color-chart-3)" },
  低: { label: i18n.t("低流动性（含应收债权）"), color: "var(--color-chart-5)" },
} satisfies ChartConfig
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle>{i18n.t("流动性分层")}</CardTitle>
        <CardDescription>
          {i18n.t("按账户流动性字段聚合。应收债权（家庭债务 + 朋友）一并按「低流动性」计入。")}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        <ChartContainer config={chartConfig} className="aspect-auto h-[220px] w-full">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ left: 8, right: 16, top: 8, bottom: 8 }}
          >
            <CartesianGrid horizontal={false} />
            <XAxis
              type="number"
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) =>
                v >= 10000 ? i18n.tpl("{0}万", Math.round(v / 10000)) : `${v}`
              }
            />
            <YAxis
              type="category"
              dataKey="level"
              tickLine={false}
              axisLine={false}
              width={64}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  hideLabel
                  formatter={(value, _name, item) => (
                    <div className="flex flex-col gap-1">
                      <div className="font-medium">{item.payload.level} {i18n.t("流动性")}</div>
                      <div className="text-muted-foreground">
                        {item.payload.count} {i18n.t("个账户")}</div>
                      <div className="font-mono tabular-nums">
                        <CNY value={Number(value)} />
                      </div>
                    </div>
                  )}
                />
              }
            />
            <Bar dataKey="amount" radius={[0, 6, 6, 0]}>
              {data.map((d) => (
                <Cell key={d.level} fill={d.fill} />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
