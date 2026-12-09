import { i18n } from "@/i18n"
import { useMemo, type ReactNode } from "react"
import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts"
import { CalendarDays, X } from "lucide-react"

import { EmptyState } from "@/components/empty-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CNY } from "@/components/copyable-number"

import type { CashFlowRecord } from "@/data/types"
import { buildDailyRows, summarizeDaily } from "@/lib/daily"
import { cn } from "@/lib/utils"

/** 图表一次最多画这么多天，再多只取最近的一段，避免柱子挤成一团 */
const CHART_DAYS = 31


function Metric({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  tone?: "default" | "positive" | "negative"
}) {
  return (
    <div className="rounded-lg border bg-muted/30 px-3 py-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div
        className={cn(
          "mt-0.5 text-base font-semibold tabular-nums",
          tone === "positive" && "text-chart-2",
          tone === "negative" && "text-destructive"
        )}
      >
        {value}
      </div>
      {hint ? <div className="text-xs text-muted-foreground">{hint}</div> : null}
    </div>
  )
}

export function DailyStats({
  records,
  month,
  scopeLabel,
  activeDate,
  onSelectDate,
}: {
  /** 已经过月份筛选的流水 */
  records: CashFlowRecord[]
  /** "all" 或 YYYY-MM */
  month: string
  scopeLabel: string
  /** 当前被点选的日期（明细表按这天过滤） */
  activeDate: string | null
  onSelectDate: (date: string | null) => void
}) {
const chartConfig = {
  inflow: { label: i18n.t("当日流入"), color: "var(--color-chart-2)" },
  outflow: { label: i18n.t("当日流出"), color: "var(--color-chart-5)" },
  net: { label: i18n.t("当日净额"), color: "var(--color-chart-1)" },
} satisfies ChartConfig
  const rows = useMemo(() => buildDailyRows(records), [records])
  const summary = useMemo(() => summarizeDaily(month, rows), [rows, month])

  const chartData = useMemo(() => {
    const window = rows.slice(-CHART_DAYS)
    return window.map((row) => ({ ...row, day: row.date.slice(8) }))
  }, [rows])

  const tableRows = useMemo(() => [...rows].reverse(), [rows])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarDays aria-hidden className="size-4 text-muted-foreground" />
          <span>{i18n.t("每日统计")}</span>
        </CardTitle>
        <CardDescription>
          {scopeLabel}{i18n.t("内按天汇总：流入 / 流出 / 净额与笔数。点任意一天可把下方明细筛到那天。")}</CardDescription>
        {activeDate ? (
          <CardAction>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onSelectDate(null)}
              aria-label={i18n.t("取消按日筛选")}
            >
              <X data-icon="inline-start" />
              {i18n.t("取消筛选")} {activeDate.slice(5)}
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {rows.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title={i18n.t("这个口径下还没有流水")}
            description={i18n.t("录入现金流入 / 流出后，这里会按天汇总出每日收支。")}
            className="py-8"
          />
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Metric
                label={i18n.t("有流水天数")}
                value={i18n.tpl("{0} 天", rows.length)}
                hint={
                  month === "all"
                    ? i18n.tpl("跨度 {0} 天", summary.days)
                    : i18n.tpl("当月已过 {0} 天", summary.days)
                }
              />
              <Metric
                label={i18n.t("日均流出")}
                value={<CNY value={summary.avgOutflow} />}
                hint={
                  <>
                    {i18n.t("合计")} <CNY value={summary.outflow} /> ÷ {summary.days} {i18n.t("天")}</>
                }
              />
              <Metric
                label={i18n.t("单日最高流出")}
                value={summary.peak ? <CNY value={summary.peak.outflow} /> : "—"}
                hint={summary.peak ? i18n.tpl("{0} · {1} 笔", summary.peak.date.slice(5), summary.peak.count) : undefined}
              />
              <Metric
                label={i18n.t("日均净额")}
                value={<CNY value={summary.avgNet} signed />}
                hint={
                  <>
                    {summary.surplusDays} {i18n.t("天为正 · 合计")}{" "}
                    <CNY value={summary.net} signed />
                  </>
                }
                tone={summary.avgNet >= 0 ? "positive" : "negative"}
              />
            </div>

            <ChartContainer
              config={chartConfig}
              className="aspect-auto h-[260px] w-full"
            >
              <ComposedChart data={chartData} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tickFormatter={(value) => String(value).slice(8)}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  width={64}
                  tickFormatter={(value) =>
                    Math.abs(Number(value)) >= 10000
                      ? i18n.tpl("{0}万", (Number(value) / 10000).toFixed(1))
                      : Number(value).toFixed(0)
                  }
                />
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      indicator="dot"
                      labelFormatter={(label) => String(label)}
                      formatter={(value) => <CNY value={Number(value)} />}
                    />
                  }
                />
                <Bar
                  dataKey="inflow"
                  fill="var(--color-chart-2)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={16}
                />
                <Bar
                  dataKey="outflow"
                  fill="var(--color-chart-5)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={16}
                />
                <Line
                  dataKey="net"
                  type="monotone"
                  stroke="var(--color-chart-1)"
                  strokeWidth={2}
                  dot={{ r: 2 }}
                />
                <ChartLegend content={<ChartLegendContent />} />
              </ComposedChart>
            </ChartContainer>

            <div className="max-h-[300px] overflow-auto rounded-lg border">
              <Table>
                <TableHeader className="sticky top-0 bg-background">
                  <TableRow>
                    <TableHead>{i18n.t("日期")}</TableHead>
                    <TableHead className="text-right">{i18n.t("笔数")}</TableHead>
                    <TableHead className="text-right">{i18n.t("流入")}</TableHead>
                    <TableHead className="text-right">{i18n.t("流出")}</TableHead>
                    <TableHead className="text-right">{i18n.t("净额")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tableRows.map((row) => {
                    const active = row.date === activeDate
                    return (
                      <TableRow
                        key={row.date}
                        data-active={active || undefined}
                        className={cn(
                          "cursor-pointer",
                          active && "bg-muted/60"
                        )}
                        onClick={() => onSelectDate(active ? null : row.date)}
                      >
                        <TableCell className="font-medium">
                          <span className="flex items-center gap-2">
                            {row.date}
                            {active ? <Badge variant="secondary">{i18n.t("筛选中")}</Badge> : null}
                          </span>
                        </TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">
                          {row.count}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {row.inflow > 0 ? <CNY value={row.inflow} /> : "—"}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {row.outflow > 0 ? <CNY value={row.outflow} /> : "—"}
                        </TableCell>
                        <TableCell
                          className={cn(
                            "text-right font-medium tabular-nums",
                            row.net > 0
                              ? "text-chart-2"
                              : row.net < 0
                                ? "text-destructive"
                                : "text-muted-foreground"
                          )}
                        >
                          <CNY value={row.net} signed />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>

            {rows.length > CHART_DAYS ? (
              <p className="text-xs text-muted-foreground">
                {i18n.t("共")} {rows.length} {i18n.t("天，图表只画最近")} {CHART_DAYS} {i18n.t("天；下方表格是完整清单。")}</p>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  )
}
