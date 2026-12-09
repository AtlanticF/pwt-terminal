import { createContext, useContext } from "react"

import { en } from "./en"

/** 支持的语言。中文为源语言（key 即中文原文），英文为译文。 */
export type Locale = "zh" | "en"

export const LOCALE_STORAGE_KEY = "pwt:locale"

/** 读取浏览器偏好：按 languages 顺序匹配，zh* → 中文，否则默认英文。 */
export function detectLocale(): Locale {
  if (typeof navigator === "undefined") return "en"
  const candidates =
    navigator.languages?.length > 0
      ? navigator.languages
      : [navigator.language].filter(Boolean)
  for (const raw of candidates) {
    const tag = String(raw).toLowerCase()
    if (tag.startsWith("zh")) return "zh"
  }
  return "en"
}

/** 读取持久化语言，缺失时按浏览器偏好回退。 */
export function loadLocale(): Locale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY)
    if (saved === "zh" || saved === "en") return saved
  } catch {
    // localStorage 不可用时静默降级
  }
  return detectLocale()
}

/** 模块级当前语言，供全局 t() 使用。 */
let currentLocale: Locale = loadLocale()

/** 切换语言时同步更新全局值；Provider 的状态变化负责触发组件重渲染。 */
export function setCurrentLocale(locale: Locale): void {
  currentLocale = locale
}

/** 纯函数翻译器，便于测试与非组件环境复用。 */
export function translate(locale: Locale, text: string): string {
  if (locale === "zh") return text
  return en[text] ?? text
}

/**
 * 全局翻译函数：以中文原文为 key，英文环境返回译文，未收录时回退中文。
 * 可在组件、事件回调、工具函数中任意调用；切换语言后随 Provider 重渲染生效。
 */
export function t(text: string): string {
  return translate(currentLocale, text)
}

/** 命名空间式调用，避免与局部变量 t（时间参数）冲突。 */
export const i18n = {
  t,
  /** 带 {0} {1} 占位符的模板翻译，用于含变量的句子。 */
  tpl(key: string, ...args: Array<string | number>): string {
    return t(key).replace(/\{(\d+)\}/g, (_, n: string) => String(args[Number(n)] ?? ""))
  },
  get locale(): Locale {
    return currentLocale
  },
}

export interface I18nValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (text: string) => string
}

export const I18nContext = createContext<I18nValue>({
  locale: currentLocale,
  setLocale: () => {},
  t,
})

export function useI18n(): I18nValue {
  return useContext(I18nContext)
}
