import { useCallback, useState } from "react"

const STORAGE_KEY = "pwt:overview-amounts-visible"

function readVisible(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1"
  } catch {
    return false
  }
}

function writeVisible(visible: boolean): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, visible ? "1" : "0")
  } catch {
    // ignore
  }
}

/** 总览 Hero 区金额默认隐藏，可通过顶栏小眼睛切换 */
export function useOverviewAmountsVisible(): [boolean, () => void] {
  const [visible, setVisible] = useState(readVisible)
  const toggle = useCallback(() => {
    setVisible((prev) => {
      const next = !prev
      writeVisible(next)
      return next
    })
  }, [])
  return [visible, toggle]
}