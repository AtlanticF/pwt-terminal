import { useCallback, useEffect, useState } from "react"

const COPIED_KEY = "pwt:agent-onboard-copied"
const DISMISSED_KEY = "pwt:agent-onboard-dismissed"

function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1"
  } catch {
    return false
  }
}

function writeFlag(key: string, value: boolean) {
  try {
    localStorage.setItem(key, value ? "1" : "0")
  } catch {
    // ignore
  }
}

export function useAgentOnboardPrefs() {
  const [copied, setCopied] = useState(() => readFlag(COPIED_KEY))
  const [dismissed, setDismissed] = useState(() => readFlag(DISMISSED_KEY))
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 32)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const markCopied = useCallback(() => {
    writeFlag(COPIED_KEY, true)
    setCopied(true)
  }, [])

  const dismissBar = useCallback(() => {
    writeFlag(DISMISSED_KEY, true)
    setDismissed(true)
  }, [])

  const restoreBar = useCallback(() => {
    writeFlag(DISMISSED_KEY, false)
    setDismissed(false)
  }, [])

  const barFaded = copied && scrolled

  return {
    copied,
    dismissed,
    scrolled,
    barFaded,
    markCopied,
    dismissBar,
    restoreBar,
  }
}