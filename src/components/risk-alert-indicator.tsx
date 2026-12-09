import { i18n } from "@/i18n"
import { AlertTriangle, Info, ShieldAlert } from "lucide-react"

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { RiskWarning } from "@/lib/risk"

/**
 * 页头标题右侧的警示指示器（风险分析 / 家庭风险共用）：
 * 无警示时不渲染；有警示时用 icon + 计数，hover 出摘要，点击展开完整清单。
 */
export function RiskAlertIndicator({
  warnings,
  label = i18n.t("风险提示"),
  tooltipLabel,
}: {
  warnings: RiskWarning[]
  label?: string
  tooltipLabel?: string
}) {
  if (warnings.length === 0) return null
  const dangerCount = warnings.filter((w) => w.danger).length
  const tone = dangerCount > 0 ? "danger" : "warning"
  const Icon = dangerCount > 0 ? ShieldAlert : AlertTriangle

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={i18n.tpl("{0} 条{1}", warnings.length, label)}
              className={cn(
                "focus-ring relative flex h-7 items-center gap-1 border px-2 text-[10px] font-semibold transition-colors",
                tone === "danger"
                  ? "border-[var(--finance-outflow)]/50 text-[var(--finance-outflow)] hover:bg-[var(--finance-outflow)]/10"
                  : "border-[var(--finance-warning)]/50 text-[var(--finance-warning)] hover:bg-[var(--finance-warning)]/10"
              )}
            >
              <Icon className="size-3.5" aria-hidden />
              <span className="amt">{warnings.length}</span>
            </button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {tooltipLabel ?? (tone === "danger" ? i18n.t("风险警示") : i18n.t("集中度提示"))} ·{" "}
          {warnings.length} {i18n.t("条，点击查看")}</TooltipContent>
      </Tooltip>

      <PopoverContent align="end" side="bottom" className="w-[340px] p-3">
        <div className="eyebrow mb-2.5 !text-[0.55rem]">{i18n.t("RISK SIGNALS / 风险信号")}</div>
        <ul className="flex flex-col gap-2">
          {warnings.map((w) => (
            <li
              key={w.id}
              className={cn(
                "flex gap-2 border-l-2 pl-2.5 text-[11px] leading-relaxed",
                w.danger
                  ? "border-[var(--finance-outflow)] text-[var(--text-primary)]"
                  : "border-[var(--finance-warning)] text-[var(--text-secondary)]"
              )}
            >
              {w.danger ? (
                <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-[var(--finance-outflow)]" aria-hidden />
              ) : (
                <Info className="mt-0.5 size-3.5 shrink-0 text-[var(--finance-warning)]" aria-hidden />
              )}
              <span>
                <span className="font-semibold">{w.title} · </span>
                {w.text}
              </span>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}
