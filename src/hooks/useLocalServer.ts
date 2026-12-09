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
  getApiBaseUrl,
  setApiBaseUrl,
} from "@/lib/api-config"

export type LocalServerStatus = "checking" | "connected" | "disconnected"

export interface LocalServerContextValue {
  status: LocalServerStatus
  dataDir: string
  apiBase: string
  retry: () => void
  setBase: (url: string) => void
}

export const LocalServerContext = createContext<LocalServerContextValue>({
  status: "checking",
  dataDir: "",
  apiBase: getApiBaseUrl(),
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

export function useLocalServer(): LocalServerContextValue & { probe: () => void } {
  const [apiBase, setApiBase] = useState(getApiBaseUrl)
  const [status, setStatus] = useState<LocalServerStatus>("checking")
  const [dataDir, setDataDir] = useState("")
  const statusRef = useRef<LocalServerStatus>("checking")
  const controllerRef = useRef<AbortController | null>(null)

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
      statusRef.current = "connected"
      setStatus("connected")
      if (typeof body.dataDir === "string") setDataDir(body.dataDir)
    } catch {
      statusRef.current = "disconnected"
      setStatus("disconnected")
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

  return {
    status,
    dataDir,
    apiBase,
    retry: () => void probe(),
    setBase,
    probe: () => void probe(),
  }
}
