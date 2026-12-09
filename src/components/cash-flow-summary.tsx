import { i18n } from "@/i18n"
import type { ReactNode } from "react"
import { Activity, ArrowDownRight, ArrowUpRight, PiggyBank } from "lucide-react"

import { StatCard, type StatTone } from "@/components/stat-card"
import { CNY } from "@/components/copyable-number"

import type { CashFlowRecord } from "@/data/types"
import { currentMonth } from "@/lib/datetime"
import { monthLabel } from "@/lib/format"

export function CashFlowSummary({ records }: { records: CashFlowRecord[] }) {
  const latestMonth = currentMonth()

  let monthInflow = 0
  let monthOutflow = 0
  let totalInflow = 0
  let totalOutflow = 0

  for (const r of records) {
    if (r.type === "inflow") {
      totalInflow += r.amount
      if (r.month === latestMonth) monthInflow += r.amount
    } else {
      totalOutflow += r.amount
      if (r.month === latestMonth) monthOutflow += r.amount
    }
  }

  const monthNet = monthInflow - monthOutflow
  const totalNet = totalInflow - totalOutflow

  const cards: Array<{
    title: string
    value: ReactNode
    description: ReactNode
    icon: typeof Activity
    tone: StatTone
    coloredValue?: boolean
  }> = [
    {
      title: i18n.tpl("{0}流入", monthLabel(latestMonth)),
      value: <CNY value={monthInflow} />,
      description: i18n.t("当月现金流入合计"),
      icon: ArrowDownRight,
      tone: "positive",
    },
    {
      title: i18n.tpl("{0}流出", monthLabel(latestMonth)),
      value: <CNY value={monthOutflow} />,
      description: i18n.t("当月现金流出合计"),
      icon: ArrowUpRight,
      tone: "negative",
    },
    {
      title: i18n.tpl("{0}净现金流", monthLabel(latestMonth)),
      value: <CNY value={monthNet} signed />,
      description: monthNet >= 0 ? i18n.t("当月盈余") : i18n.t("当月缺口"),
      icon: Activity,
      tone: monthNet >= 0 ? "positive" : "negative",
      coloredValue: true,
    },
    {
      title: i18n.t("累计净现金流"),
      value: <CNY value={totalNet} signed />,
      description: i18n.t("自录入以来累计流入 − 流出"),
      icon: PiggyBank,
      tone: totalNet >= 0 ? "accent" : "negative",
      coloredValue: true,
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <StatCard key={card.title} {...card} />
      ))}
    </div>
  )
}
