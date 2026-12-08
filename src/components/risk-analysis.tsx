import { useMemo } from "react"
import {
  AlertTriangle,
  Banknote,
  Coins,
  Droplets,
  Gauge,
  ShieldAlert,
} from "lucide-react"

import { TableCard } from "@/components/table-card"
import { EmptyState } from "@/components/empty-state"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
import { LEVEL_FILL, LIQUIDITY_BADGE, RISK_BADGE } from "@/lib/labels"
import {
  LiquidityChart,
  type LiquidityBucket,
} from "@/components/charts/liquidity-chart"
import { RiskChart, type RiskBucket } from "@/components/charts/risk-chart"
import { CNY, CopyablePercent } from "@/components/copyable-number"

const CONCENTRATION_WARN_THRESHOLD = 30 // 单账户超过 30% 总资产触发警告
const HIGH_RISK_WARN_THRESHOLD = 40 // 高风险超过 40% 总资产触发警告

export function RiskAnalysis({
  accounts,
  receivablesBook,
}: {
  accounts: AssetAccount[]
  receivablesBook: number
}) {
  const totalAssets = useMemo(
    () => accounts.reduce((s, a) => s + a.cnyValue, 0) + receivablesBook,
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
      map[a.liquidity].amount += a.cnyValue
      map[a.liquidity].count += 1
    }
    // 应收债权全部按「低」流动性计入
    if (receivablesBook > 0) {
      map.低.amount += receivablesBook
      map.低.count += 1
    }
    return (["高", "中", "低"] as Liquidity[]).map((lv) => ({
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
      map[a.risk].amount += a.cnyValue
      map[a.risk].count += 1
    }
    // 应收债权按「高」风险计入（回款极不稳定）
    if (receivablesBook > 0) {
      map.高.amount += receivablesBook
      map.高.count += 1
    }
    return (["低", "中", "高"] as RiskLevel[]).map((lv) => ({
      level: lv,
      amount: map[lv].amount,
      count: map[lv].count,
      fill: LEVEL_FILL[lv],
    }))
  }, [accounts, receivablesBook])

  // Top 集中度（按账户金额占比 + 应收债权单独一行）
  const concentration = useMemo(() => {
    const rows = accounts
      .map((a) => ({
        name: a.name,
        category: a.category,
        risk: a.risk,
        liquidity: a.liquidity,
        amount: a.cnyValue,
        pct: totalAssets > 0 ? (a.cnyValue / totalAssets) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 6)
    if (receivablesBook > 0) {
      rows.push({
        name: "应收债权（合并）",
        category: "应收债权",
        risk: "高",
        liquidity: "低",
        amount: receivablesBook,
        pct: totalAssets > 0 ? (receivablesBook / totalAssets) * 100 : 0,
      })
    }
    return rows.sort((a, b) => b.amount - a.amount).slice(0, 7)
  }, [accounts, receivablesBook, totalAssets])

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

  // 警告项
  const warnings: { id: string; danger: boolean; text: string }[] = []
  if (highLiquidAmount === 0) {
    warnings.push({
      id: "no-cash",
      danger: true,
      text: "无任何高流动性资产，紧急情况下可动用资金为 0。",
    })
  } else if (cashAvailablePct < 15) {
    warnings.push({
      id: "low-cash",
      danger: true,
      text: `高流动性资产仅占 ${cashAvailablePct.toFixed(1)}%（应急资金建议 ≥15%）。`,
    })
  }
  if (highRiskPct > HIGH_RISK_WARN_THRESHOLD) {
    warnings.push({
      id: "high-risk",
      danger: true,
      text: `高风险敞口占 ${highRiskPct.toFixed(1)}%（含应收债权），超过 ${HIGH_RISK_WARN_THRESHOLD}% 警戒线。`,
    })
  }
  for (const r of concentration) {
    if (r.pct >= CONCENTRATION_WARN_THRESHOLD && r.category !== "应收债权") {
      warnings.push({
        id: `conc-${r.name}`,
        danger: false,
        text: `「${r.name}」单账户占比 ${r.pct.toFixed(1)}%，集中度过高。`,
      })
    }
  }

  const statCards = [
    {
      title: "高流动性 · 可随时动用",
      value: <CNY value={highLiquidAmount} />,
      description: (
        <>
          占比 <CopyablePercent value={cashAvailablePct} /> · 真正能立刻花的钱
        </>
      ),
      icon: Banknote,
      tone: "accent" as const,
      coloredValue: true,
      footer: (
        <Progress
          value={Math.min(100, cashAvailablePct)}
          aria-label="高流动性占比"
        />
      ),
    },
    {
      title: "中流动性 · 短期可变现",
      value: <CNY value={midLiquidAmount} />,
      description: "基金 / 股票等 1-3 个交易日可卖出到账",
      icon: Coins,
      tone: "neutral" as const,
    },
    {
      title: "低流动性 · 含应收债权",
      value: <CNY value={lowLiquidAmount} />,
      description: (
        <>
          含应收债权 <CNY value={receivablesBook} />，勿视为可用现金
        </>
      ),
      icon: Droplets,
      tone: "warning" as const,
    },
    {
      title: "高风险敞口",
      value: <CNY value={highRiskAmount} />,
      description: (
        <>
          占比 <CopyablePercent value={highRiskPct} /> · 含应收债权
        </>
      ),
      icon: ShieldAlert,
      tone: "negative" as const,
      coloredValue: true,
      footer: (
        <Progress
          value={Math.min(100, highRiskPct)}
          aria-label="高风险占比"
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

      {warnings.length > 0 ? (
        <div className="flex flex-col gap-2">
          {warnings.map((w) => (
            <Alert key={w.id} variant={w.danger ? "destructive" : "default"}>
              <AlertTriangle aria-hidden />
              <AlertTitle>
                {w.danger ? "风险警示" : "集中度提示"}
              </AlertTitle>
              <AlertDescription>{w.text}</AlertDescription>
            </Alert>
          ))}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <LiquidityChart data={liquidityBuckets} />
        <RiskChart data={riskBuckets} />
      </div>

      <TableCard
        title="资产集中度（Top 7）"
        description={`单一账户占比超过 ${CONCENTRATION_WARN_THRESHOLD}% 会触发集中度警告。应收债权单独列出供参考。`}
        icon={Gauge}
      >
        <CardContent>
          {concentration.length === 0 ? (
            <EmptyState
              icon={Gauge}
              title="还没有数据"
              description="录入资产账户后，这里会列出占比最高的前 7 项。"
              className="py-12"
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>账户</TableHead>
                    <TableHead>类别</TableHead>
                    <TableHead>流动性</TableHead>
                    <TableHead>风险</TableHead>
                    <TableHead className="text-right">金额</TableHead>
                    <TableHead>占比</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {concentration.map((r, idx) => {
                    const isConcentrated =
                      r.pct >= CONCENTRATION_WARN_THRESHOLD &&
                      r.category !== "应收债权"
                    return (
                      <TableRow key={`${r.name}-${idx}`}>
                        <TableCell className="font-medium">
                          <span className="flex items-center gap-2">
                            {r.name}
                            {isConcentrated ? (
                              <Badge variant="destructive">集中</Badge>
                            ) : null}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{r.category}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={LIQUIDITY_BADGE[r.liquidity]}>
                            {r.liquidity}流动
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={RISK_BADGE[r.risk]}>{r.risk}风险</Badge>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          <CNY value={r.amount} />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress
                              value={Math.min(100, r.pct)}
                              aria-label={`${r.name} 占比`}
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
