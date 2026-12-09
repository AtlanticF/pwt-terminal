import { i18n } from "@/i18n"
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


async function copy(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(i18n.tpl("{0}已复制", label))
  } catch {
    toast.error(i18n.t("复制失败，请手动选择文本"))
  }
}

function GuideCard() {
const COMMANDS = [
  { label: i18n.t("临时运行（npx）"), value: "npx pwt-terminal serve" },
  {
    label: i18n.t("全局安装后运行"),
    value: "npm install -g pwt-terminal && pwt-terminal serve",
  },
]
  const { apiBase, dataDir, retry, setBase } = useLocalServerContext()
  const [customOpen, setCustomOpen] = useState(false)
  const [draft, setDraft] = useState(apiBase)
  // 此卡片只在本次健康检查明确失败后渲染
  const dotTone = "bg-[var(--finance-outflow)]"

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] p-5">
      <div className="w-full max-w-[580px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 sm:p-9">
        <div className="eyebrow flex items-center gap-2.5 !text-[0.58rem]">
          <span className="inline-block h-px w-6 bg-[var(--text-muted)]" aria-hidden />
          {i18n.t("LOCAL ENGINE / 本地数据引擎")}</div>

        <div className="mt-6 flex items-center gap-3">
          <span className="relative flex size-3 items-center justify-center" aria-hidden>
            <span className={`size-2.5 rounded-full animate-pulse ${dotTone}`} />
          </span>
          <h1 className="text-[1.6rem] leading-none font-bold tracking-[-0.03em] text-[var(--text-primary)]">
            {i18n.t("等待本地数据引擎")}
          </h1>
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-[var(--text-secondary)]">
          {i18n.t("未检测到本机服务。请在终端执行以下命令，页面会在 2 秒内自动连接。")}
        </p>

        {dataDir ? (
          <p className="mt-3 text-[11px] text-[var(--text-muted)]">
            {i18n.t("上次探测到的数据目录：")}<span className="amt">{dataDir}</span>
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
                  onClick={() => void copy(cmd.value, i18n.t("命令"))}
                >
                  <Copy aria-hidden /> {i18n.t("一键复制")}</Button>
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
            {i18n.t("账本数据与 AI 密钥只保存在你本机的")} <Server className="inline size-3" aria-hidden /> {i18n.t("数据目录，\n            不会上传到云端；云端页面仅负责展示界面。")}</span>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Button size="sm" onClick={retry}>
            <RefreshCw aria-hidden /> {i18n.t("立即重试")}</Button>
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
            {i18n.t("自定义本地服务地址")}</Button>
        </div>

        {customOpen ? (
          <div className="mt-4 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-4">
            <label htmlFor="pwt-api-base" className="text-[10px] text-[var(--text-muted)]">
              {i18n.t("本地服务地址（修改后自动保存到本机浏览器）")}</label>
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
                  toast.success(i18n.t("本地服务地址已保存"), { description: draft })
                }}
              >
                <Check aria-hidden /> {i18n.t("保存")}</Button>
            </div>
            <span className="text-[10px] text-[var(--text-muted)]">{i18n.t("当前：")}{apiBase}</span>
          </div>
        ) : null}
      </div>
    </div>
  )
}

/** 首帧 loading：本次健康检查未出结果前只显示加载动画，绝不显示引导卡片 */
function LoadingScreen() {
  const phases = [
    i18n.t("探测本机服务"),
    i18n.t("挂载数据目录"),
    i18n.t("准备终端界面"),
  ]
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-7 bg-[var(--bg-canvas)] px-6">
      {/* 双层反向环：精密计时器式启动指示 */}
      <div
        className="relative flex size-32 items-center justify-center sm:size-40"
        role="status"
        aria-label={i18n.t("正在检查本地数据引擎")}
      >
        <div
          className="absolute inset-0 animate-spin rounded-full border border-[var(--border-subtle)] border-t-[var(--accent-brand)]"
          style={{ animationDuration: "1.8s" }}
          aria-hidden
        />
        <div
          className="absolute inset-3 animate-spin rounded-full border border-[var(--border-subtle)] border-b-[var(--finance-inflow)]"
          style={{ animationDuration: "1.2s", animationDirection: "reverse" }}
          aria-hidden
        />
        <div className="absolute inset-7 rounded-full border border-[var(--border-subtle)]" aria-hidden />
        <span className="amt text-sm tracking-[0.2em] text-[var(--text-primary)] sm:text-base">
          PWT
        </span>
      </div>

      <div className="flex flex-col items-center gap-2 text-center">
        <div className="eyebrow !text-[0.58rem]">
          LOCAL ENGINE / BOOT SEQUENCE
        </div>
        <div className="text-[13px] font-medium text-[var(--text-primary)]">
          {i18n.t("正在检查本地数据引擎…")}
        </div>
        <div className="flex items-center gap-2">
          {phases.map((phase, index) => (
            <span
              key={phase}
              className="flex items-center gap-2 text-[10px] text-[var(--text-secondary)] animate-[pwt-phase_1.5s_ease-in-out_infinite]"
              style={{ animationDelay: `${index * 0.45}s` }}
            >
              <span className="size-1 rounded-full bg-[var(--finance-inflow)]" aria-hidden />
              {phase}
            </span>
          ))}
        </div>
      </div>

      <div className="h-[2px] w-56 overflow-hidden bg-[var(--border-subtle)] sm:w-72" aria-hidden>
        <div className="h-full w-1/4 bg-[var(--accent-brand)] animate-[pwt-scan_1.5s_ease-in-out_infinite]" />
      </div>

      <p className="text-[10px] text-[var(--text-muted)]">
        {i18n.t("检查完成后将自动进入系统或显示启动指引")}
      </p>
    </div>
  )
}

/**
 * 三态：checking → loading；connected → 主应用；disconnected → 引导卡片。
 * 引导卡片只在本次健康检查明确失败后出现，不会在首帧闪现。
 */
export function LocalConnectionGuard({ children }: { children: ReactNode }) {
  const local = useLocalServer()
  return (
    <LocalServerContext.Provider value={local}>
      {local.status === "connected"
        ? children
        : local.status === "checking"
          ? <LoadingScreen />
          : <GuideCard />}
    </LocalServerContext.Provider>
  )
}
