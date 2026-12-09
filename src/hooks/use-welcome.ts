import { useCallback, useEffect, useState } from "react"

const WELCOME_KEY = "pwt:welcome-seen"

function readSeen(): boolean {
  try {
    return window.localStorage.getItem(WELCOME_KEY) === "1"
  } catch {
    // 隐私模式 / 禁用存储时，欢迎页每次都出现，不影响主流程
    return false
  }
}

function writeSeen(value: boolean) {
  try {
    window.localStorage.setItem(WELCOME_KEY, value ? "1" : "0")
  } catch {
    // 忽略写入失败
  }
}

/** 浮层引导是否已完成（localStorage `pwt:welcome-seen` === "1"）。 */
export function useWelcome() {
  const [dismissed, setDismissed] = useState(readSeen)
  const [replay, setReplay] = useState(false)

  // 其它标签页改掉存储时同步；本页删除 key 后需刷新，或点「重新查看引导」
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== WELCOME_KEY && event.key !== null) return
      setDismissed(readSeen())
      setReplay(false)
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  const tourActive = replay || !dismissed

  const finish = useCallback(() => {
    writeSeen(true)
    setDismissed(true)
    setReplay(false)
  }, [])

  const reopen = useCallback(() => {
    setReplay(true)
  }, [])

  return { tourActive, finish, reopen }
}
