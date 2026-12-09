import { useState, type ReactNode } from "react"
import { Check, ChevronDown, Copy, LockKeyhole, RefreshCw, Server } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  LocalServerContext,
  useLocalServer,
  useLocalServerContext,
} from "@/hooks/useLocalServer"

const COMMANDS = [
  { label: "临时运行（npx）", value: "npx pwt-terminal serve" },
  {
    label: "全局安装后运行",
    value: "npm install -g pwt-terminal && pwt-terminal serve",
  },
]

async function copy(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(`${label}已复制`)
  } catch {
    toast.error("复制失败，请手动选择文本")
  }
}

function GuideCard() {
  const { status, apiBase, dataDir, retry, setBase } = useLocalServerContext()
  const [customOpen, setCustomOpen] = useState(false)
  const [draft, setDraft] = useState(apiBase)
  const connected = status === "connected"
  const dotTone =
    status === "connected"
      ? "bg-[var(--finance-inflow)]"
      : status === "checking"
        ? "bg-[var(--finance-warning)]"
        : "bg-[var(--finance-outflow)]"

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] p-5">
      <div className="w-full max-w-[580px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 sm:p-9">
        <div className="eyebrow flex items-center gap-2.5 !text-[0.58rem]">
          <span className="inline-block h-px w-6 bg-[var(--text-muted)]" aria-hidden />
          LOCAL ENGINE / 本地数据引擎
        </div>

        <div className="mt-6 flex items-center gap-3">
          <span className="relative flex size-3 items-center justify-center" aria-hidden>
            <span className={`size-2.5 rounded-full animate-pulse ${dotTone}`} />
          </span>
          <h1 className="text-[1.6rem] leading-none font-bold tracking-[-0.03em] text-[var(--text-primary)]">
            {connected ? "已连接本地引擎" : "等待本地数据引擎"}
          </h1>
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-[var(--text-secondary)]">
          {status === "checking"
            ? "正在探测本机服务，启动后页面会自动进入，无需刷新。"
            : "未检测到本机服务。请在终端执行以下命令，页面会在 2 秒内自动连接。"}
        </p>

        {dataDir ? (
          <p className="mt-3 text-[11px] text-[var(--text-muted)]">
            上次探测到的数据目录：<span className="amt">{dataDir}</span>
          </p>
        ) : null}

        <div className="mt-7 flex flex-col gap-3">
          {COMMANDS.map((cmd) => (
            <div
              key={cmd.value}
              className="border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] tracking-wide text-[var(--text-muted)]">
                  {cmd.label}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-[10px]"
                  onClick={() => void copy(cmd.value, "命令")}
                >
                  <Copy aria-hidden /> 一键复制
                </Button>
              </div>
              <code className="amt block break-all text-[11px] leading-relaxed text-[var(--text-primary)]">
                {cmd.value}
              </code>
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-start gap-2 border-l-2 border-[var(--finance-inflow)] pl-3 text-[11px] leading-relaxed text-[var(--text-secondary)]">
          <LockKeyhole className="mt-0.5 size-3.5 shrink-0 text-[var(--finance-inflow)]" aria-hidden />
          <span>
            账本数据与 AI 密钥只保存在你本机的 <Server className="inline size-3" aria-hidden /> 数据目录，
            不会上传到云端；云端页面仅负责展示界面。
          </span>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Button size="sm" onClick={retry}>
            <RefreshCw aria-hidden /> 立即重试
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCustomOpen((v) => !v)}
            aria-expanded={customOpen}
          >
            <ChevronDown
              className={customOpen ? "rotate-180 transition-transform" : "transition-transform"}
              aria-hidden
            />
            自定义本地服务地址
          </Button>
        </div>

        {customOpen ? (
          <div className="mt-4 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-4">
            <label htmlFor="pwt-api-base" className="text-[10px] text-[var(--text-muted)]">
              本地服务地址（修改后自动保存到本机浏览器）
            </label>
            <div className="flex gap-2">
              <Input
                id="pwt-api-base"
                className="amt h-9 flex-1 text-[11px]"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="http://127.0.0.1:3001"
              />
              <Button
                size="sm"
                onClick={() => {
                  setBase(draft)
                  toast.success("本地服务地址已保存", { description: draft })
                }}
              >
                <Check aria-hidden /> 保存
              </Button>
            </div>
            <span className="text-[10px] text-[var(--text-muted)]">当前：{apiBase}</span>
          </div>
        ) : null}
      </div>
    </div>
  )
}

/** 仅在 connected 时挂载主应用，避免未连接时提前发起业务请求 */
export function LocalConnectionGuard({ children }: { children: ReactNode }) {
  const local = useLocalServer()
  return (
    <LocalServerContext.Provider value={local}>
      {local.status === "connected" ? children : <GuideCard />}
    </LocalServerContext.Provider>
  )
}
