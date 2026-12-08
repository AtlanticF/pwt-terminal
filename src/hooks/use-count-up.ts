/**
 * 数字增长动效：挂载后 2s 内从 0 走到目标值，缓出曲线让速度逐渐递减。
 * 只在首次挂载时播放；之后目标值变化直接更新，避免拖拽/筛选时数字反复重跑。
 */
import { useEffect, useRef, useState } from "react"

export const COUNT_UP_DURATION = 2000

const reduceMotion =
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** easeOutQuart：起步快、尾部慢，最后一帧精确落在目标值 */
function easeOutQuart(t: number) {
  return 1 - Math.pow(1 - t, 4)
}

export function useCountUp(
  target: number,
  enabled = true,
  duration = COUNT_UP_DURATION
): number {
  const animate = enabled && !reduceMotion
  const [display, setDisplay] = useState(() => (animate ? 0 : target))
  const currentRef = useRef(animate ? 0 : target)
  const doneRef = useRef(!animate)

  useEffect(() => {
    if (doneRef.current) {
      currentRef.current = target
      // 播放结束后目标值变化：下一帧同步，不重播动画
      const frame = requestAnimationFrame(() => setDisplay(target))
      return () => cancelAnimationFrame(frame)
    }

    const from = currentRef.current
    const started = performance.now()
    let frame = 0

    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / duration)
      const next = from + (target - from) * easeOutQuart(t)
      currentRef.current = next
      setDisplay(next)
      if (t < 1) {
        frame = requestAnimationFrame(tick)
      } else {
        currentRef.current = target
        doneRef.current = true
        setDisplay(target)
      }
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, animate, duration])

  return display
}
