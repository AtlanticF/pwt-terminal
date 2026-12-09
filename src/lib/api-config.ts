// 本地数据引擎地址：云端静态 UI 通过完整 URL 直连用户本机服务
// localStorage key: pwt_local_api_base

export const DEFAULT_API_BASE = "http://127.0.0.1:3001"
export const API_BASE_STORAGE_KEY = "pwt_local_api_base"

function normalizeBase(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, "")
  return trimmed || DEFAULT_API_BASE
}

export function getApiBaseUrl(): string {
  if (typeof window === "undefined") return DEFAULT_API_BASE
  try {
    const saved = window.localStorage.getItem(API_BASE_STORAGE_KEY)
    return saved ? normalizeBase(saved) : DEFAULT_API_BASE
  } catch {
    return DEFAULT_API_BASE
  }
}

export function setApiBaseUrl(value: string): void {
  try {
    window.localStorage.setItem(API_BASE_STORAGE_KEY, normalizeBase(value))
  } catch {
    // 隐私模式等场景无法写入时静默降级为默认地址
  }
}

export function clearApiBaseUrl(): void {
  try {
    window.localStorage.removeItem(API_BASE_STORAGE_KEY)
  } catch {
    // ignore
  }
}

/** 把 /api/xxx 拼成完整的本地服务地址 */
export function buildApiUrl(path: string): string {
  return `${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`
}
