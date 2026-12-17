import { splitAmount } from "@/lib/cockpit"
import { useCountUp } from "@/hooks/use-count-up"
import { cn } from "@/lib/utils"

export type AmountTone = "primary" | "inflow" | "outflow" | "warning" | "muted"

const TONE: Record<AmountTone, string> = {
  primary: "text-[var(--text-primary)]",
  inflow: "text-[var(--finance-inflow)]",
  outflow: "text-[var(--finance-outflow)]",
  warning: "text-[var(--finance-warning)]",
  muted: "text-[var(--text-secondary)]",
}

export interface AmountProps {
  value: number
  tone?: AmountTone
  /** 前缀货币符号 */
  cny?: boolean
  /** 强制显示 + / − 号 */
  signed?: boolean
  className?: string
  /** 隐藏小数部分（用于超大标题） */
  hideFrac?: boolean
  /** 挂载时播放 2s 缓出增长动效（仅用于总览页的核心数字） */
  animate?: boolean
  /** 隐私遮罩，不展示具体数值 */
  masked?: boolean
}

/**
 * DESIGN.md §3：等宽 + tabular-nums，整数/小数/正负号三级视觉层级。
 * 所有金额必须经过此组件或 amt utility，禁止裸渲染数字。
 */
export function Amount({
  value,
  tone = "primary",
  cny = false,
  signed = false,
  className,
  hideFrac = false,
  animate = false,
  masked = false,
}: AmountProps) {
  if (masked) {
    return (
      <span
        className={cn("amt inline-flex items-baseline", TONE[tone], className)}
        aria-label="¥ ••••••"
      >
        {cny && (
          <span className="mr-[0.18em] text-[0.72em] font-normal opacity-55" aria-hidden>
            ¥
          </span>
        )}
        <span className="font-medium tracking-[0.12em] opacity-45" aria-hidden>
          ••••••
        </span>
      </span>
    )
  }
  const shown = useCountUp(value, animate)
  const { sign, int, frac } = splitAmount(shown)
  const plus = signed && value > 0 ? "+" : ""
  const minus = signed && value < 0 ? "−" : sign
  return (
    <span className={cn("amt inline-flex items-baseline", TONE[tone], className)}>
      {(plus || minus) && (
        <span className="amt-sign" aria-hidden>
          {plus || minus}
        </span>
      )}
      {cny && (
        <span className="mr-[0.18em] text-[0.72em] font-normal opacity-55" aria-hidden>
          ¥
        </span>
      )}
      <span className="font-medium">{int}</span>
      {!hideFrac && <span className="amt-frac">{frac}</span>}
    </span>
  )
}

