import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export type StatTone = "neutral" | "accent" | "positive" | "warning" | "negative"

const TONE_CLASS: Record<StatTone, string> = {
  neutral: "text-[var(--text-primary)]",
  accent: "text-[var(--accent-brand)]",
  positive: "text-[var(--finance-inflow)]",
  warning: "text-[var(--finance-warning)]",
  negative: "text-[var(--finance-outflow)]",
}

export interface StatCardProps {
  title: string
  value: ReactNode
  description?: ReactNode
  icon: LucideIcon
  tone?: StatTone
  coloredValue?: boolean
  footer?: ReactNode
}

/** 终端指标块：明度阶梯 + 1px 细边框，零阴影；数字强制等宽对齐 */
export function StatCard({
  title,
  value,
  description,
  icon: Icon,
  tone = "neutral",
  coloredValue = false,
  footer,
}: StatCardProps) {
  return (
    <div className="panel glass-top flex flex-col gap-2.5 px-4 py-3.5">
      <div className="flex items-start justify-between gap-2">
        <span className="eyebrow">{title}</span>
        <Icon aria-hidden className={cn("size-3.5", TONE_CLASS[tone])} />
      </div>
      <div
        className={cn(
          "amt text-[1.4rem] leading-none font-medium text-[var(--text-primary)]",
          coloredValue && TONE_CLASS[tone]
        )}
      >
        {value}
      </div>
      {description ? (
        <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">{description}</p>
      ) : null}
      {footer ? <div className="mt-auto pt-1">{footer}</div> : null}
    </div>
  )
}
