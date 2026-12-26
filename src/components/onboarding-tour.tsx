import { i18n } from "@/i18n"
import { useCallback, useEffect, useLayoutEffect, useState } from "react"
import { createPortal } from "react-dom"
import { ArrowLeft, ArrowRight, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  ONBOARDING_TOUR_STEPS,
  type TourStepDef,
} from "@/lib/onboarding-tour"

interface OnboardingTourProps {
  active: boolean
  onComplete: () => void
  onStepChange?: (step: TourStepDef) => void
}

type Placement = "bottom" | "top"

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function OnboardingTour({
  active,
  onComplete,
  onStepChange,
}: OnboardingTourProps) {
  const steps = ONBOARDING_TOUR_STEPS
  const [stepIndex, setStepIndex] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const [placement, setPlacement] = useState<Placement>("bottom")

  const step = steps[stepIndex]
  const isLast = stepIndex >= steps.length - 1

  const measure = useCallback(() => {
    if (!active || !step) {
      setRect(null)
      return
    }
    const el = document.querySelector(step.target)
    if (!(el instanceof HTMLElement)) {
      setRect(null)
      return
    }
    el.scrollIntoView({ block: "nearest", behavior: "smooth" })
    const next = el.getBoundingClientRect()
    setRect(next)
    const spaceBelow = window.innerHeight - next.bottom
    setPlacement(spaceBelow < 240 && next.top > 260 ? "top" : "bottom")
  }, [active, step])

  useEffect(() => {
    if (active) setStepIndex(0)
  }, [active])

  useEffect(() => {
    if (!active || !step) return
    onStepChange?.(step)
  }, [active, step, onStepChange])

  useLayoutEffect(() => {
    measure()
    if (!active) return

    const frame = requestAnimationFrame(() => measure())
    const retry = window.setTimeout(() => measure(), 80)
    const onLayout = () => measure()
    window.addEventListener("resize", onLayout)
    window.addEventListener("scroll", onLayout, true)
    const ro = new ResizeObserver(onLayout)
    const el = step ? document.querySelector(step.target) : null
    if (el instanceof HTMLElement) ro.observe(el)

    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(retry)
      window.removeEventListener("resize", onLayout)
      window.removeEventListener("scroll", onLayout, true)
      ro.disconnect()
    }
  }, [active, step, measure])

  if (!active || !step) return null

  const pad = 8
  const hole = rect
    ? {
        x: rect.left - pad,
        y: rect.top - pad,
        w: rect.width + pad * 2,
        h: rect.height + pad * 2,
      }
    : null

  const cardWidth = Math.min(340, window.innerWidth - 32)
  const cardHeight = 220
  const cardLeft = hole
    ? clamp(hole.x + hole.w / 2 - cardWidth / 2, 16, window.innerWidth - cardWidth - 16)
    : (window.innerWidth - cardWidth) / 2
  const cardTop = hole
    ? placement === "bottom"
      ? clamp(hole.y + hole.h + 14, 16, window.innerHeight - cardHeight)
      : clamp(hole.y - 14 - cardHeight, 16, window.innerHeight - cardHeight)
    : (window.innerHeight - cardHeight) / 2

  const finish = () => onComplete()

  const ui = (
    <div className="fixed inset-0 z-[300]" role="dialog" aria-modal aria-labelledby="onboarding-tour-title">
      <svg className="pointer-events-none absolute inset-0 size-full" aria-hidden>
        <defs>
          <mask id="pwt-tour-mask">
            <rect width="100%" height="100%" fill="white" />
            {hole ? (
              <rect
                x={hole.x}
                y={hole.y}
                width={hole.w}
                height={hole.h}
                rx={6}
                fill="black"
              />
            ) : null}
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(2, 6, 14, 0.72)"
          mask="url(#pwt-tour-mask)"
        />
      </svg>

      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label={i18n.t("关闭引导")}
        onClick={finish}
      />

      {hole ? (
        <div
          aria-hidden
          className="pointer-events-none absolute border-2 border-[var(--finance-inflow)] shadow-[0_0_0_1px_rgba(0,0,0,0.35)]"
          style={{
            left: hole.x,
            top: hole.y,
            width: hole.w,
            height: hole.h,
            borderRadius: 6,
          }}
        />
      ) : null}

      <p className="sr-only" id="onboarding-tour-title">
        {i18n.t(step.title)}
      </p>

      <div
        className="border-[var(--border-active)] bg-[var(--bg-surface)] pointer-events-auto absolute border p-4 shadow-lg"
        style={{ left: cardLeft, top: cardTop, width: cardWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-2">
          <span className="eyebrow text-[var(--finance-inflow)] !text-[0.55rem]">
            {i18n.t("新手引导")} · {stepIndex + 1}/{steps.length}
          </span>
          <button
            type="button"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] -mr-1 -mt-1 p-1"
            aria-label={i18n.t("跳过")}
            onClick={finish}
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <h2 className="mb-2 text-base font-semibold tracking-tight">{i18n.t(step.title)}</h2>
        <p className="text-[var(--text-secondary)] mb-4 text-[0.82rem] leading-relaxed">
          {i18n.t(step.description)}
        </p>
        <div className="flex items-center justify-between gap-2">
          <Button type="button" variant="ghost" size="sm" className="text-[0.75rem]" onClick={finish}>
            {i18n.t("跳过")}
          </Button>
          <div className="flex items-center gap-1.5">
            {stepIndex > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => setStepIndex((i) => i - 1)}
              >
                <ArrowLeft className="size-3.5" aria-hidden />
                {i18n.t("上一步")}
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              className="gap-1.5"
              onClick={() => {
                if (isLast) finish()
                else setStepIndex((i) => i + 1)
              }}
            >
              {isLast ? i18n.t("开始使用") : i18n.t("下一步")}
              {!isLast ? <ArrowRight className="size-3.5" aria-hidden /> : null}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )

  return createPortal(ui, document.body)
}
