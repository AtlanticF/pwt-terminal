import { i18n } from "@/i18n"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { Copy } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  formatCNY,
  formatGroupedNumber,
  formatRawNumber,
  formatSignedCNY,
} from "@/lib/format"
import { cn } from "@/lib/utils"

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement("textarea")
    area.value = text
    area.setAttribute("readonly", "")
    area.style.position = "fixed"
    area.style.left = "-9999px"
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand("copy")
    document.body.removeChild(area)
    return ok
  }
}

async function copyText(text: string, label: string) {
  const ok = await writeClipboard(text)
  if (ok) toast.success(i18n.tpl("已复制{0}", label), { description: text })
  else toast.error(i18n.t("复制失败"))
}

export function CopyableNumber({
  value,
  digits,
  children,
  className,
}: {
  value: number
  digits?: number
  children: ReactNode
  className?: string
}) {
  if (!Number.isFinite(value)) return <span className={className}>{children}</span>
  return (
    <span
      data-copy-amount={formatRawNumber(value, digits)}
      data-copy-digits={digits == null ? "auto" : String(digits)}
      className={cn("copyable-number", className)}
    >
      {children}
    </span>
  )
}

/** 页面上的人民币金额，悬停后可复制带逗号 / 纯数字两种格式 */
export function CNY({
  value,
  signed = false,
  className,
}: {
  value: number
  signed?: boolean
  className?: string
}) {
  return (
    <CopyableNumber value={value} digits={2} className={className}>
      {signed ? formatSignedCNY(value) : formatCNY(value)}
    </CopyableNumber>
  )
}

/** 百分比等非金额数字 */
export function CopyablePercent({
  value,
  digits = 1,
  className,
}: {
  value: number
  digits?: number
  className?: string
}) {
  return (
    <CopyableNumber value={value} digits={digits} className={className}>
      {value.toFixed(digits)}%
    </CopyableNumber>
  )
}

/**
 * 全局悬停复制层：任意带 data-copy-amount 的数字，指针移上去后出现两种复制按钮。
 * 使用 portal，避免表格 overflow 裁剪。
 */
export function AmountCopyLayer() {
  const [target, setTarget] = useState<HTMLElement | null>(null)
  const [pos, setPos] = useState({ top: 0, left: 0, placeBelow: false })
  const hideTimer = useRef<number>(0)

  useEffect(() => {
    function isLayer(node: EventTarget | null): boolean {
      return node instanceof Element && Boolean(node.closest("[data-amount-copy-layer]"))
    }

    function amountEl(node: EventTarget | null): HTMLElement | null {
      if (!(node instanceof Element)) return null
      return node.closest("[data-copy-amount]")
    }

    function place(el: HTMLElement) {
      window.clearTimeout(hideTimer.current)
      const rect = el.getBoundingClientRect()
      const placeBelow = rect.top < 56
      setTarget(el)
      setPos({
        top: placeBelow ? rect.bottom + 6 : rect.top - 6,
        left: rect.left + rect.width / 2,
        placeBelow,
      })
    }

    function scheduleHide() {
      window.clearTimeout(hideTimer.current)
      hideTimer.current = window.setTimeout(() => setTarget(null), 180)
    }

    function onMove(event: MouseEvent) {
      const el = amountEl(event.target)
      if (el) place(el)
      else if (!isLayer(event.target)) scheduleHide()
    }

    function onScroll() {
      setTarget(null)
    }

    document.addEventListener("mousemove", onMove)
    window.addEventListener("scroll", onScroll, true)
    return () => {
      document.removeEventListener("mousemove", onMove)
      window.removeEventListener("scroll", onScroll, true)
      window.clearTimeout(hideTimer.current)
    }
  }, [])

  if (!target || typeof document === "undefined") return null

  const value = Number(target.dataset.copyAmount)
  if (!Number.isFinite(value)) return null
  const digitsAttr = target.dataset.copyDigits
  const digits = digitsAttr && digitsAttr !== "auto" ? Number(digitsAttr) : undefined
  const grouped = formatGroupedNumber(value, digits)
  const raw = formatRawNumber(value, digits)

  return createPortal(
    <div
      data-amount-copy-layer
      className="pointer-events-auto fixed z-[100] flex items-center gap-1 rounded-md border bg-popover p-0.5 text-popover-foreground shadow-md"
      style={{
        top: pos.top,
        left: pos.left,
        transform: pos.placeBelow ? "translate(-50%, 0)" : "translate(-50%, -100%)",
      }}
      onMouseEnter={() => window.clearTimeout(hideTimer.current)}
    >
      <Button
        type="button"
        variant="ghost"
        size="xs"
        className="font-mono tabular-nums"
        onClick={() => copyText(grouped, i18n.t("带千分位"))}
      >
        <Copy />
        {grouped}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="xs"
        className="font-mono tabular-nums"
        onClick={() => copyText(raw, i18n.t("纯数字"))}
      >
        <Copy />
        {raw}
      </Button>
    </div>,
    document.body
  )
}
