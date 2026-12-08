import { useCountUp } from "@/hooks/use-count-up"

interface Props {
  value: number
  /** 把中间值格式化成展示文本，例如百分比或带前缀金额 */
  format?: (value: number) => string
  className?: string
}

/** 非 Amount 的数字（笔数、百分比等）也走同一条增长曲线 */
export function AnimatedNumber({ value, format, className }: Props) {
  const shown = useCountUp(value)
  return (
    <span className={className}>
      {format ? format(shown) : Math.round(shown).toLocaleString("en-US")}
    </span>
  )
}
