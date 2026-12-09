import { i18n } from "@/i18n"
import { createContext, useCallback, useContext, useState, type ReactNode } from "react"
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

/** 主界面底部：收起 / 展开 Agent 接入条 */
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

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(prompt)
      markCopied()
      toast.success(i18n.t("已复制 Agent 提示词"))
    } catch {
      toast.error(i18n.t("复制失败，请手动选择文本"))
    }
  }, [markCopied, prompt])

  const handleDismiss = useCallback(() => {
    requestDismiss(confirm, () => {
      dismissBar()
      setOpen(false)
    })
  }, [confirm, dismissBar, setOpen])

  if (dismissed) return confirmDialog

  const shellClass = cn(
    "pointer-events-none fixed inset-x-0 bottom-5 z-[250] flex justify-center px-4 transition-opacity duration-300",
    barFaded && "opacity-40"
  )

  const pulseClass = !copied ? "animate-pwt-agent-glow" : ""

  if (!open) {
    return (
      <>
        <div className={shellClass}>
          <div className="pointer-events-auto relative flex max-w-full items-center">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className={cn(
                "border-[var(--border-active)] bg-[var(--bg-surface)]/95 flex h-11 items-center gap-2.5 border px-3 py-2 shadow-lg backdrop-blur-sm transition-colors hover:bg-[var(--bg-elevated)] sm:gap-3 sm:px-4",
                pulseClass
              )}
              aria-expanded={false}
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
        {confirmDialog}
      </>
    )
  }

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-[240] cursor-default bg-black/20 backdrop-blur-[1px]"
        aria-label={i18n.t("收起")}
        onClick={() => setOpen(false)}
      />
      <div className={shellClass}>
        <div
          className={cn(
            "border-[var(--border-active)] bg-[var(--bg-surface)]/98 pointer-events-auto relative flex w-full max-w-xl flex-col gap-2 border p-3 shadow-xl backdrop-blur-sm sm:p-4",
            pulseClass
          )}
        >
          <div className="absolute -top-2.5 -right-2.5 flex gap-1">
            <button
              type="button"
              onClick={handleDismiss}
              className="border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] flex size-7 items-center justify-center border"
              aria-label={i18n.t("关闭 Agent 条")}
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </div>

          <div className="flex items-center gap-2 pr-8">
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
              onClick={() => void handleCopy()}
            >
              <Copy className="size-3.5" aria-hidden />
              {i18n.t("复制")}
            </Button>
          </div>

          <code className="amt border-[var(--border-subtle)] bg-[var(--bg-elevated)] block max-h-28 overflow-auto border p-2.5 text-[0.68rem] leading-relaxed text-[var(--text-primary)] sm:text-[0.72rem]">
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
      </div>
      {confirmDialog}
    </>
  )
}

/** 顶栏右侧：底部条关闭后的缩略入口 */
export function AgentOnboardHeaderChip() {
  const { dismissed, copied, restoreBar, setOpen } = useAgentOnboard()

  if (!dismissed) return null

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className={cn(
            "size-8 shrink-0",
            !copied && "animate-pwt-agent-glow border-[var(--finance-inflow)]/60"
          )}
          aria-label={i18n.t("接入 Agent")}
          onClick={() => {
            restoreBar()
            setOpen(true)
          }}
        >
          <Bot className="size-4" aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{i18n.t("接入 Agent")}</TooltipContent>
    </Tooltip>
  )
}