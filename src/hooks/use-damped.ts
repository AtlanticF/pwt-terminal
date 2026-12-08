import { useEffect, useRef, useState } from "react"

/**
 * 带物理阻尼的数值缓动：目标值变化时用弹簧积分逼近，而非瞬间跳变。
 * 用于预算拖拽时的数字与曲线重算，产生「机械阻尼」手感。
 */
export function useDamped(target: number, stiffness = 0.16, damping = 0.74): number {
  const [current, setCurrent] = useState(target)
  const state = useRef({ v: 0, x: target, target, raf: 0 })

  useEffect(() => {
    const s = state.current
    s.target = target
    const tick = () => {
      const force = (s.target - s.x) * stiffness
      s.v = (s.v + force) * damping
      s.x += s.v
      if (Math.abs(s.target - s.x) < 0.02 && Math.abs(s.v) < 0.02) {
        s.x = s.target
        s.v = 0
        setCurrent(s.target)
        return
      }
      setCurrent(s.x)
      s.raf = requestAnimationFrame(tick)
    }
    cancelAnimationFrame(s.raf)
    s.raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(s.raf)
  }, [target, stiffness, damping])

  return current
}
