import { i18n } from "@/i18n"
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react"
import { Bot, Copy, Sparkles, Terminal, X } from "lucide-react"
import { toast } from "sonner"

import { BrandMark } from "@/components/brand-mark"
import { useConfirm } from "@/components/confirm-dialog"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useAgentOnboardPrefs } from "@/hooks/use-agent-onboard-prefs"
import { buildAgentSetupPrompt, resolveAgentGetStartedUrl } from "@/lib/agent-onboard"
import { copyToClipboard } from "@/lib/copy-text"
import { cn } from "@/lib/utils"

type AgentOnboardCtx = ReturnType<typeof useAgentOnboardPrefs> & {
  open: boolean
  setOpen: (open: boolean) => void
}

const Ctx = createContext<AgentOnboardCtx | null>(null)

function useAgentOnboard() {
  const value = useContext(Ctx)
  if (!value) throw new Error("AgentOnboardProvider missing")
  return value
}

export function AgentOnboardProvider({ children }: { children: ReactNode }) {
  const prefs = useAgentOnboardPrefs()
  const [open, setOpen] = useState(false)

  return (
    <Ctx.Provider value={{ ...prefs, open, setOpen }}>{children}</Ctx.Provider>
  )
}

function requestDismiss(confirm: ReturnType<typeof useConfirm>["confirm"], onConfirm: () => void) {
  confirm({
    title: i18n.t("不再显示底部 Agent 条？"),
    description: i18n.t("仍可在顶栏右侧通过小按钮打开接入提示与复制指引。"),
    confirmText: i18n.t("不再显示"),
    cancelText: i18n.t("取消"),
    onConfirm,
  })
}

function AgentOnboardPromptPanel({
  prompt,
  onCopy,
  pulse,
}: {
  prompt: string
  onCopy: () => void
  pulse: boolean
}) {
  const codeRef = useRef<HTMLElement>(null)

  return (
    <div
      className={cn(
        "border-[var(--border-active)] bg-[var(--bg-surface)]/98 flex w-full max-w-xl flex-col gap-2 border p-3 shadow-xl backdrop-blur-sm sm:p-4",
        pulse && "animate-pwt-agent-glow"
      )}
    >
      <div className="flex items-center gap-2">
        <span className="bg-[var(--bg-elevated)] flex size-8 items-center justify-center rounded-full border border-[var(--border-subtle)]">
          <Bot className="size-4 text-[var(--text-primary)]" aria-hidden />
        </span>
        <span className="text-[0.82rem] font-medium text-[var(--text-secondary)] sm:text-sm">
          {i18n.t("粘贴给你的 Agent")}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto h-8 gap-1.5 px-2 text-[0.7rem]"
          onClick={onCopy}
        >
          <Copy className="size-3.5" aria-hidden />
          {i18n.t("复制")}
        </Button>
      </div>

      <code
        ref={codeRef}
        tabIndex={0}
        className="amt border-[var(--border-subtle)] bg-[var(--bg-elevated)] block max-h-32 cursor-text overflow-auto border p-2.5 text-[0.68rem] leading-relaxed text-[var(--text-primary)] select-all sm:text-[0.72rem]"
        onClick={(e) => {
          const range = document.createRange()
          range.selectNodeContents(e.currentTarget)
          const sel = window.getSelection()
          sel?.removeAllRanges()
          sel?.addRange(range)
        }}
      >
        {prompt}
      </code>
      <p className="text-[0.62rem] text-[var(--text-muted)]">
        {i18n.t("Playbook：")}
        <a
          href={resolveAgentGetStartedUrl()}
          target="_blank"
          rel="noreferrer"
          className="text-[var(--finance-inflow)] ml-1 underline-offset-2 hover:underline"
        >
          get-started.md
        </a>
      </p>
    </div>
  )
}

/** 底部条 + 居中浮层（顶栏入口打开时） */
export function AgentOnboardBar() {
  const { confirm, confirmDialog } = useConfirm()
  const {
    copied,
    dismissed,
    barFaded,
    open,
    setOpen,
    markCopied,
    dismissBar,
  } = useAgentOnboard()
  const prompt = buildAgentSetupPrompt()
  const pulseClass = !copied ? "animate-pwt-agent-glow" : ""

  const handleCopy = useCallback(async () => {
    const ok = await copyToClipboard(prompt)
    if (ok) {
      markCopied()
      toast.success(i18n.t("已复制 Agent 提示词"))
      return
    }
    toast.error(i18n.t("复制失败，请手动选择文本"))
  }, [markCopied, prompt])

  const handleDismiss = useCallback(() => {
    requestDismiss(confirm, () => {
      dismissBar()
      setOpen(false)
    })
  }, [confirm, dismissBar, setOpen])

  const closePanel = useCallback(() => setOpen(false), [setOpen])

  const panel = (
    <AgentOnboardPromptPanel prompt={prompt} onCopy={() => void handleCopy()} pulse={!copied} />
  )

  return (
    <>
      {open ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-[240] cursor-default bg-black/25 backdrop-blur-[2px]"
            aria-label={i18n.t("收起")}
            onClick={closePanel}
          />
          {dismissed ? (
            <div className="pointer-events-none fixed inset-0 z-[250] flex items-center justify-center p-4 sm:p-6">
              <div className="pointer-events-auto w-full max-w-xl">{panel}</div>
            </div>
          ) : (
            <div
              className={cn(
                "pointer-events-none fixed inset-x-0 bottom-5 z-[250] flex justify-center px-4 transition-opacity duration-300",
                barFaded && "opacity-40"
              )}
            >
              <div className="pointer-events-auto w-full max-w-xl">{panel}</div>
            </div>
          )}
        </>
      ) : null}

      {!dismissed && !open ? (
        <div
          className={cn(
            "pointer-events-none fixed inset-x-0 bottom-5 z-[250] flex justify-center px-4 transition-opacity duration-300",
            barFaded && "opacity-40"
          )}
        >
          <div className="pointer-events-auto relative flex max-w-full items-center">
            <button
              type="button"
              data-tour="agent-onboard"
              onClick={() => setOpen(true)}
              className={cn(
                "border-[var(--border-active)] bg-[var(--bg-surface)]/95 flex h-11 items-center gap-2.5 border px-3 py-2 shadow-lg backdrop-blur-sm transition-colors hover:bg-[var(--bg-elevated)] sm:gap-3 sm:px-4",
                pulseClass
              )}
              aria-expanded={open}
            >
              <span className="flex -space-x-1.5" aria-hidden>
                <span className="border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex size-7 items-center justify-center border">
                  <Sparkles className="size-3.5 text-[var(--finance-warning)]" />
                </span>
                <span className="border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex size-7 items-center justify-center border p-1">
                  <BrandMark className="size-full" />
                </span>
                <span className="border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex size-7 items-center justify-center border">
                  <Terminal className="size-3.5 text-[var(--finance-inflow)]" />
                </span>
              </span>
              <span className="truncate text-[0.8rem] font-medium tracking-tight text-[var(--text-primary)] sm:text-sm">
                {i18n.t("接入 Agent")}
              </span>
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] -right-2 -top-2 absolute flex size-6 items-center justify-center border shadow-sm"
              aria-label={i18n.t("关闭 Agent 条")}
            >
              <X className="size-3" aria-hidden />
            </button>
          </div>
        </div>
      ) : null}

      {confirmDialog}
    </>
  )
}

/** 顶栏右侧：底部条关闭后的缩略入口 */
export function AgentOnboardHeaderChip() {
  const { dismissed, copied, setOpen } = useAgentOnboard()

  if (!dismissed) return null

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          data-tour="agent-onboard"
          className={cn(
            "size-8 shrink-0",
            !copied && "animate-pwt-agent-glow border-[var(--finance-inflow)]/60"
          )}
          aria-label={i18n.t("接入 Agent")}
          onClick={() => setOpen(true)}
        >
          <Bot className="size-4" aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{i18n.t("接入 Agent")}</TooltipContent>
    </Tooltip>
  )
}