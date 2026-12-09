import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"

import {
  I18nContext,
  LOCALE_STORAGE_KEY,
  loadLocale,
  setCurrentLocale,
  t,
  type I18nValue,
  type Locale,
} from "./index"

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(loadLocale)

  const setLocale = useCallback((next: Locale) => {
    setCurrentLocale(next)
    setLocaleState(next)
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next)
    } catch {
      // 隐私模式下 localStorage 可能不可写，忽略即可
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en"
    setCurrentLocale(locale)
  }, [locale])

  const value = useMemo<I18nValue>(() => ({ locale, setLocale, t }), [locale, setLocale])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
