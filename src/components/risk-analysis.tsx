import { i18n } from "@/i18n"
import { useMemo } from "react"
import {
  Banknote,
  Coins,
  Droplets,
  Gauge,
  ShieldAlert,
} from "lucide-react"

import { TableCard } from "@/components/table-card"
import { EmptyState } from "@/components/empty-state"
import { Badge } from "@/components/ui/badge"
import { CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { StatCard } from "@/components/stat-card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import type { AssetAccount, Liquidity, RiskLevel } from "@/data/types"

const LIQUIDITY_LEVELS: Liquidity[] = ["高", "中", "低"]
const RISK_LEVELS: RiskLevel[] = ["低", "中", "高"]
import { LEVEL_FILL, LIQUIDITY_BADGE, RISK_BADGE } from "@/lib/labels"
import {
  computeConcentration,
  CONCENTRATION_WARN_THRESHOLD,
  riskTotalAssets,
} from "@/lib/risk"
import {
  LiquidityChart,
  type LiquidityBucket,
} from "@/components/charts/liquidity-chart"
import { RiskChart, type RiskBucket } from "@/components/charts/risk-chart"
import { CNY, CopyablePercent } from "@/components/copyable-number"

export function RiskAnalysis({
  accounts,
  receivablesBook,
}: {
  accounts: AssetAccount[]
  receivablesBook: number
}) {
  const totalAssets = useMemo(
    () => riskTotalAssets(accounts, receivablesBook),
    [accounts, receivablesBook]
  )

  // 流动性分层
  const liquidityBuckets = useMemo<LiquidityBucket[]>(() => {
    const map: Record<Liquidity, { amount: number; count: number }> = {
      高: { amount: 0, count: 0 },
      中: { amount: 0, count: 0 },
      低: { amount: 0, count: 0 },
    }
    for (const a of accounts) {
      const bucket = map[a.liquidity]
      if (!bucket) continue
      bucket.amount += a.cnyValue
      bucket.count += 1
    }
    // 应收债权全部按「低」流动性计入
    if (receivablesBook > 0) {
      map.低.amount += receivablesBook
      map.低.count += 1
    }
    return LIQUIDITY_LEVELS.map((lv) => ({
      level: lv,
      amount: map[lv].amount,
      count: map[lv].count,
      fill: LEVEL_FILL[lv],
    }))
  }, [accounts, receivablesBook])

  // 风险分层
  const riskBuckets = useMemo<RiskBucket[]>(() => {
    const map: Record<RiskLevel, { amount: number; count: number }> = {
      低: { amount: 0, count: 0 },
      中: { amount: 0, count: 0 },
      高: { amount: 0, count: 0 },
    }
    for (const a of accounts) {
      const bucket = map[a.risk]
      if (!bucket) continue
      bucket.amount += a.cnyValue
      bucket.count += 1
    }
    // 应收债权按「高」风险计入（回款极不稳定）
    if (receivablesBook > 0) {
      map.高.amount += receivablesBook
      map.高.count += 1
    }
    return RISK_LEVELS.map((lv) => ({
      level: lv,
      amount: map[lv].amount,
      count: map[lv].count,
      fill: LEVEL_FILL[lv],
    }))
  }, [accounts, receivablesBook])

  // Top 集中度（按账户金额占比 + 应收债权单独一行）
  const concentration = useMemo(
    () => computeConcentration(accounts, receivablesBook, totalAssets),
    [accounts, receivablesBook, totalAssets]
  )

  const highLiquidAmount =
    liquidityBuckets.find((b) => b.level === "高")?.amount ?? 0
  const midLiquidAmount =
    liquidityBuckets.find((b) => b.level === "中")?.amount ?? 0
  const lowLiquidAmount =
    liquidityBuckets.find((b) => b.level === "低")?.amount ?? 0
  const highRiskAmount = riskBuckets.find((b) => b.level === "高")?.amount ?? 0

  const cashAvailablePct =
    totalAssets > 0 ? (highLiquidAmount / totalAssets) * 100 : 0
  const highRiskPct = totalAssets > 0 ? (highRiskAmount / totalAssets) * 100 : 0

  const statCards = [
    {
      title: i18n.t("高流动性 · 可随时动用"),
      value: <CNY value={highLiquidAmount} />,
      description: (
        <>
          {i18n.t("占比")} <CopyablePercent value={cashAvailablePct} /> {i18n.t("· 真正能立刻花的钱")}</>
      ),
      icon: Banknote,
      tone: "accent" as const,
      coloredValue: true,
      footer: (
        <Progress
          value={Math.min(100, cashAvailablePct)}
          aria-label={i18n.t("高流动性占比")}
        />
      ),
    },
    {
      title: i18n.t("中流动性 · 短期可变现"),
      value: <CNY value={midLiquidAmount} />,
      description: i18n.t("基金 / 股票等 1-3 个交易日可卖出到账"),
      icon: Coins,
      tone: "neutral" as const,
    },
    {
      title: i18n.t("低流动性 · 含应收债权"),
      value: <CNY value={lowLiquidAmount} />,
      description: (
        <>
          {i18n.t("含应收债权")} <CNY value={receivablesBook} />{i18n.t("，勿视为可用现金")}</>
      ),
      icon: Droplets,
      tone: "warning" as const,
    },
    {
      title: i18n.t("高风险敞口"),
      value: <CNY value={highRiskAmount} />,
      description: (
        <>
          {i18n.t("占比")} <CopyablePercent value={highRiskPct} /> {i18n.t("· 含应收债权")}</>
      ),
      icon: ShieldAlert,
      tone: "negative" as const,
      coloredValue: true,
      footer: (
        <Progress
          value={Math.min(100, highRiskPct)}
          aria-label={i18n.t("高风险占比")}
          className="[&_[data-slot=progress-indicator]]:bg-destructive"
        />
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => (
          <StatCard key={card.title} {...card} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <LiquidityChart data={liquidityBuckets} />
        <RiskChart data={riskBuckets} />
      </div>

      <TableCard
        title={i18n.t("资产集中度（Top 7）")}
        description={i18n.tpl("单一账户占比超过 {0}% 会触发集中度警告。应收债权单独列出供参考。", CONCENTRATION_WARN_THRESHOLD)}
        icon={Gauge}
      >
        <CardContent>
          {concentration.length === 0 ? (
            <EmptyState
              icon={Gauge}
              title={i18n.t("还没有数据")}
              description={i18n.t("录入资产账户后，这里会列出占比最高的前 7 项。")}
              className="py-12"
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{i18n.t("账户")}</TableHead>
                    <TableHead>{i18n.t("类别")}</TableHead>
                    <TableHead>{i18n.t("流动性")}</TableHead>
                    <TableHead>{i18n.t("风险")}</TableHead>
                    <TableHead className="text-right">{i18n.t("金额")}</TableHead>
                    <TableHead>{i18n.t("占比")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {concentration.map((r, idx) => {
                    const isConcentrated =
                      r.pct >= CONCENTRATION_WARN_THRESHOLD &&
                      r.category !== i18n.t("应收债权")
                    return (
                      <TableRow key={`${r.name}-${idx}`}>
                        <TableCell className="font-medium">
                          <span className="flex items-center gap-2">
                            {r.name}
                            {isConcentrated ? (
                              <Badge variant="destructive">{i18n.t("集中")}</Badge>
                            ) : null}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{r.category}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={LIQUIDITY_BADGE[r.liquidity]}>
                            {r.liquidity}{i18n.t("流动")}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={RISK_BADGE[r.risk]}>{r.risk}{i18n.t("风险")}</Badge>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          <CNY value={r.amount} />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress
                              value={Math.min(100, r.pct)}
                              aria-label={i18n.tpl("{0} 占比", r.name)}
                              className="w-24"
                            />
                            <span className="w-12 text-right text-xs tabular-nums text-muted-foreground">
                              <CopyablePercent value={r.pct} />
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </TableCard>
    </div>
  )
}
