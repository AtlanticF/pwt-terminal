import { i18n } from "@/i18n"
import { useState } from "react"
import { Bot, Copy, Sparkles, Terminal, X } from "lucide-react"
import { toast } from "sonner"

import { BrandMark } from "@/components/brand-mark"
import { Button } from "@/components/ui/button"
import { buildAgentSetupPrompt, resolveAgentGetStartedUrl } from "@/lib/agent-onboard"

/**
 * Vercel 风格的 Agent 接入条：收起为「接入 Agent」，展开为可复制提示词。
 */
export function AgentOnboardPill() {
  const [open, setOpen] = useState(false)
  const prompt = buildAgentSetupPrompt()

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(prompt)
      toast.success(i18n.t("已复制 Agent 提示词"))
    } catch {
      toast.error(i18n.t("复制失败，请手动选择文本"))
    }
  }

  if (!open) {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[250] flex justify-center px-4">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="border-[var(--border-active)] bg-[var(--bg-surface)]/95 pointer-events-auto flex h-11 max-w-full items-center gap-2.5 border px-3 py-2 shadow-lg backdrop-blur-sm transition-colors hover:bg-[var(--bg-elevated)] sm:gap-3 sm:px-4"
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
      </div>
    )
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[250] flex justify-center px-4">
      <div className="border-[var(--border-active)] bg-[var(--bg-surface)]/98 pointer-events-auto relative flex w-full max-w-xl flex-col gap-2 border p-3 shadow-xl backdrop-blur-sm sm:p-4">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] absolute -top-2.5 -right-2.5 flex size-7 items-center justify-center border"
          aria-label={i18n.t("关闭")}
        >
          <X className="size-3.5" aria-hidden />
        </button>

        <div className="flex items-center gap-2 pr-6">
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
  )
}