// 本地数据引擎连接探测：未连接 2s 轮询，已连接 10s 保活
// 云端静态 UI 与本地单包模式共用同一套状态。

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react"

import {
  cacheDataDir,
  getApiBaseUrl,
  getCachedDataDir,
  isCloudHostedUi,
  setApiBaseUrl,
} from "@/lib/api-config"

export type LocalServerStatus = "checking" | "connected" | "disconnected"

/** 断连时引导文案侧重：本机起服务 vs 云端浏览器权限排查 */
export type DisconnectedHint = "start_engine" | "cloud_troubleshoot"

export type LedgerSyncStatus = "idle" | "loading" | "ready" | "error"

export interface LocalServerContextValue {
  status: LocalServerStatus
  disconnectedHint: DisconnectedHint
  ledgerSync: LedgerSyncStatus
  reportLedgerSync: (sync: LedgerSyncStatus) => void
  dataDir: string
  apiBase: string
  isCloudUi: boolean
  retry: () => void
  setBase: (url: string) => void
}

export const LocalServerContext = createContext<LocalServerContextValue>({
  status: "checking",
  disconnectedHint: "start_engine",
  ledgerSync: "idle",
  reportLedgerSync: () => undefined,
  dataDir: "",
  apiBase: getApiBaseUrl(),
  isCloudUi: false,
  retry: () => undefined,
  setBase: () => undefined,
})

export function useLocalServerContext(): LocalServerContextValue {
  return useContext(LocalServerContext)
}

interface HealthResponse {
  status?: string
  dataDir?: string
}

function disconnectedHintFor(): DisconnectedHint {
  if (!isCloudHostedUi()) return "start_engine"
  return "cloud_troubleshoot"
}

export function useLocalServer(): LocalServerContextValue & { probe: () => void } {
  const [apiBase, setApiBase] = useState(getApiBaseUrl)
  // 首帧统一 loading，等本次健康检查出结果再决定进系统还是显示引导卡片
  const [status, setStatus] = useState<LocalServerStatus>("checking")
  const [disconnectedHint, setDisconnectedHint] = useState<DisconnectedHint>(disconnectedHintFor)
  const [ledgerSync, setLedgerSync] = useState<LedgerSyncStatus>("idle")
  const [dataDir, setDataDir] = useState(getCachedDataDir)
  const [isCloudUi] = useState(isCloudHostedUi)
  const statusRef = useRef<LocalServerStatus>(status)
  const controllerRef = useRef<AbortController | null>(null)
  // 首次探测失败先保持 loading，连续两次失败才判定断连（服务稍慢启动不闪引导卡片）
  const failuresRef = useRef(0)

  const probe = useCallback(async () => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    const timer = setTimeout(() => controller.abort(), 1500)
    try {
      const res = await fetch(`${apiBase}/api/health`, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      })
      if (!res.ok) throw new Error(`health ${res.status}`)
      const body = (await res.json()) as HealthResponse
      if (body.status !== "ok") throw new Error("health status != ok")
      // 首次连接保留最短 loading 时长，让启动动画完整可见
      if (statusRef.current !== "connected") {
        await new Promise((resolve) => setTimeout(resolve, 500))
        if (controllerRef.current !== controller) return
      }
      failuresRef.current = 0
      statusRef.current = "connected"
      setStatus("connected")
      setDisconnectedHint(disconnectedHintFor())
      if (typeof body.dataDir === "string") {
        setDataDir(body.dataDir)
        cacheDataDir(body.dataDir)
      }
    } catch {
      failuresRef.current += 1
      const failed = failuresRef.current >= 2
      statusRef.current = failed ? "disconnected" : "checking"
      setStatus(statusRef.current)
      if (failed) {
        setDisconnectedHint(disconnectedHintFor())
        setLedgerSync("idle")
      }
    } finally {
      clearTimeout(timer)
      if (controllerRef.current === controller) controllerRef.current = null
    }
  }, [apiBase])

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    const tick = async () => {
      await probe()
      if (!cancelled) {
        timer = setTimeout(tick, statusRef.current === "connected" ? 10000 : 2000)
      }
    }
    void tick()
    return () => {
      cancelled = true
      clearTimeout(timer)
      controllerRef.current?.abort()
    }
  }, [probe])

  const setBase = useCallback((url: string) => {
    setApiBaseUrl(url)
    setApiBase(getApiBaseUrl())
  }, [])

  const reportLedgerSync = useCallback((sync: LedgerSyncStatus) => {
    setLedgerSync(sync)
  }, [])

  return {
    status,
    disconnectedHint,
    ledgerSync,
    reportLedgerSync,
    dataDir,
    apiBase,
    isCloudUi,
    retry: () => void probe(),
    setBase,
    probe: () => void probe(),
  }
}
