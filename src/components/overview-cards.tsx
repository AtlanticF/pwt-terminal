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
      title: "总资产",
      value: <CNY value={totalAssets} />,
      description: "最近一次扎账的账户资产 + 应收债权",
      icon: Landmark,
      tone: "accent",
    },
    {
      title: "总负债",
      value: <CNY value={totalLiabilities} />,
      description: "房贷、消费贷、信用卡等",
      icon: Scale,
      tone: "negative",
    },
    {
      title: "净资产（账面）",
      value: <CNY value={netAssets} />,
      description: (
        <>
          总资产 − 总负债 · 含债权账面 <CNY value={receivablesBook} />
        </>
      ),
      icon: PiggyBank,
      tone: "accent",
    },
    {
      title: "审慎净资产",
      value: <CNY value={prudentNetAssets} />,
      description: (
        <>
          家庭债务按 <CNY value={familyEstimate} />、朋友按 <CNY value={friendEstimate} />{" "}
          可回收
          {riskGap > 0 ? (
            <>
              {" "}
              · 风险敞口 <CNY value={riskGap} />
            </>
          ) : null}
        </>
      ),
      icon: ShieldCheck,
      tone: "positive",
    },
    {
      title: "资产负债率",
      value: <CopyablePercent value={debtRatio} />,
      description: "负债 / 资产，越低越健康",
      icon: TrendingUp,
      tone: debtRatio > 50 ? "negative" : "neutral",
      coloredValue: debtRatio > 50,
    },
    {
      title: "应收债权（账面）",
      value: <CNY value={receivablesBook} />,
      description: (
        <>
          家庭债务 <CNY value={familyReceivable} /> · 朋友 <CNY value={friendBalance} />
          ，勿视为随时可用现金
        </>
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
