import { i18n } from "@/i18n"
import type { ReactNode } from "react"
import {
  HandCoins,
  Landmark,
  PiggyBank,
  Scale,
  ShieldCheck,
  TrendingUp,
} from "lucide-react"

import { StatCard, type StatTone } from "@/components/stat-card"
import { CNY, CopyablePercent } from "@/components/copyable-number"

interface OverviewCardsProps {
  totalAssets: number
  totalLiabilities: number
  netAssets: number
  debtRatio: number
  receivablesBook: number
  familyReceivable: number
  familyEstimate: number
  friendBalance: number
  friendEstimate: number
}

export function OverviewCards({
  totalAssets,
  totalLiabilities,
  netAssets,
  debtRatio,
  receivablesBook,
  familyReceivable,
  familyEstimate,
  friendBalance,
  friendEstimate,
}: OverviewCardsProps) {
  // 审慎口径：把债权按保守可回收率折算
  const prudentAssets =
    totalAssets - receivablesBook + familyEstimate + friendEstimate
  const prudentNetAssets = prudentAssets - totalLiabilities
  const riskGap = netAssets - prudentNetAssets

  interface StatItem {
    title: string
    value: ReactNode
    description: ReactNode
    icon: typeof Landmark
    tone: StatTone
    coloredValue?: boolean
  }

  const stats: StatItem[] = [
    {
      title: i18n.t("总资产"),
      value: <CNY value={totalAssets} />,
      description: i18n.t("最近一次扎账的账户资产 + 应收债权"),
      icon: Landmark,
      tone: "accent",
    },
    {
      title: i18n.t("总负债"),
      value: <CNY value={totalLiabilities} />,
      description: i18n.t("房贷、消费贷、信用卡等"),
      icon: Scale,
      tone: "negative",
    },
    {
      title: i18n.t("净资产（账面）"),
      value: <CNY value={netAssets} />,
      description: (
        <>
          {i18n.t("总资产 − 总负债 · 含债权账面")} <CNY value={receivablesBook} />
        </>
      ),
      icon: PiggyBank,
      tone: "accent",
    },
    {
      title: i18n.t("审慎净资产"),
      value: <CNY value={prudentNetAssets} />,
      description: (
        <>
          {i18n.t("家庭债务按")} <CNY value={familyEstimate} />{i18n.t("、朋友按")} <CNY value={friendEstimate} />{" "}
          {i18n.t("可回收")}{riskGap > 0 ? (
            <>
              {" "}
              {i18n.t("· 风险敞口")} <CNY value={riskGap} />
            </>
          ) : null}
        </>
      ),
      icon: ShieldCheck,
      tone: "positive",
    },
    {
      title: i18n.t("资产负债率"),
      value: <CopyablePercent value={debtRatio} />,
      description: i18n.t("负债 / 资产，越低越健康"),
      icon: TrendingUp,
      tone: debtRatio > 50 ? "negative" : "neutral",
      coloredValue: debtRatio > 50,
    },
    {
      title: i18n.t("应收债权（账面）"),
      value: <CNY value={receivablesBook} />,
      description: (
        <>
          {i18n.t("家庭债务")} <CNY value={familyReceivable} /> {i18n.t("· 朋友")} <CNY value={friendBalance} />
          {i18n.t("，勿视为随时可用现金")}</>
      ),
      icon: HandCoins,
      tone: "warning",
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
      {stats.map((stat) => (
        <StatCard key={stat.title} {...stat} />
      ))}
    </div>
  )
}
