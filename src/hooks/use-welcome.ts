import { useCallback, useState } from "react"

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

/**
 * 欢迎页是否已确认。用 lazy initializer 读取，避免在 effect 里 setState。
 * finish / reopen 都是事件回调里写存储 + setState，符合 hooks 规则。
 */
export function useWelcome() {
  const [seen, setSeen] = useState(readSeen)

  const finish = useCallback(() => {
    writeSeen(true)
    setSeen(true)
  }, [])

  const reopen = useCallback(() => {
    setSeen(false)
  }, [])

  return { seen, finish, reopen }
}
