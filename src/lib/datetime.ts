// 记录时间相关的格式化工具（YYYY-MM-DD HH:mm:ss，本地时区）

const FULL_RE = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/
const INPUT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/

function pad2(n: number) {
  return String(n).padStart(2, "0")
}

function toText(date: Date) {
  return (
    `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ` +
    `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`
  )
}

/** 当前时刻，直接作为一笔新记录的记录时间 */
export function nowRecordedAt(): string {
  return toText(new Date())
}

/** `YYYY-MM-DD HH:mm:ss` → `YYYY-MM-DDTHH:mm`，喂给 datetime-local 控件 */
export function toRecordedAtInput(value: string | undefined): string {
  if (typeof value !== "string" || !FULL_RE.test(value)) return ""
  return `${value.slice(0, 10)}T${value.slice(11, 16)}`
}

/**
 * 控件值 → 存储格式。datetime-local 只到分钟，秒补 00；
 * 拿不到值时用当前时刻兜底。
 */
export function fromRecordedAtInput(value: string | undefined): string {
  if (typeof value === "string" && FULL_RE.test(value)) return value
  if (typeof value === "string" && INPUT_RE.test(value)) {
    return `${value.slice(0, 10)} ${value.slice(11, 16)}:00`
  }
  const parsed = value ? new Date(value) : new Date()
  return Number.isNaN(parsed.getTime()) ? nowRecordedAt() : toText(parsed)
}

/**
 * 宽松解析 → 存储格式。能识别完整格式、`YYYY-MM-DDTHH:mm` 与只有日期的值；
 * 拿不到值（空串 / 无法解析）时用当前时刻兜底。与服务端保持一致。
 */
export function normalizeRecordedAt(
  value: string | undefined,
  fallbackDate?: string
): string {
  if (typeof value === "string" && FULL_RE.test(value)) return value
  const cleaned = typeof value === "string" ? value.trim().replace("T", " ") : ""
  if (!cleaned) return nowRecordedAt()
  if (INPUT_RE.test(value ?? "")) return `${cleaned.slice(0, 16)}:00`
  const parsed = new Date(cleaned)
  if (!Number.isNaN(parsed.getTime())) return toText(parsed)
  return `${/^\d{4}-\d{2}-\d{2}$/.test(fallbackDate ?? "") ? fallbackDate : cleaned.slice(0, 10)} 00:00:00`
}

/** 展示用：分成「日期 / 时分秒」两行时各自的部分；非法值返回 null */
export function splitRecordedAt(
  value: string | undefined
): { date: string; time: string } | null {
  if (typeof value !== "string" || !FULL_RE.test(value)) return null
  return { date: value.slice(0, 10), time: value.slice(11) }
}

const APP_TIME_ZONE = "Asia/Shanghai"

/** 今天的日历日期 `YYYY-MM-DD`，按 Asia/Shanghai，不受 UTC 的 toISOString 影响 */
export function todayDate(timeZone = APP_TIME_ZONE): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
}

/** 当前日历月 `YYYY-MM`，按 Asia/Shanghai */
export function currentMonth(timeZone = APP_TIME_ZONE): string {
  return todayDate(timeZone).slice(0, 7)
}
