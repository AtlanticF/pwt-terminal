import { i18n, useI18n } from "@/i18n"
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
  const { t } = useI18n()
  const COMMANDS = [
    { label: t("临时运行（npx）"), value: "npx pwt-terminal serve" },
    {
      label: t("全局安装后运行"),
      value: "npm install -g pwt-terminal && pwt-terminal serve",
    },
  ]
  const CLOUD_STEPS = [
    t("在本机终端运行下方命令，保持窗口不要关闭"),
    t("确认你正在打开本页的电脑与运行终端的是同一台机器"),
    t("若浏览器弹出「访问本地网络」或类似权限，请选择允许"),
    t("服务地址应为 http://127.0.0.1:3001（可在下方自定义）"),
  ]
  const { apiBase, dataDir, retry, setBase, disconnectedHint } = useLocalServerContext()
  const cloudMode = disconnectedHint === "cloud_troubleshoot"
  const [customOpen, setCustomOpen] = useState(false)
  const [draft, setDraft] = useState(apiBase)
  // 此卡片只在本次健康检查明确失败后渲染
  const dotTone = "bg-[var(--finance-outflow)]"

  const title = cloudMode ? t("无法连接本机引擎") : t("等待本地数据引擎")
  const lead = cloudMode
    ? dataDir
      ? t(
          "云端页面无法访问本机服务。若引擎已在运行，多半是浏览器拦截了本地网络请求；请按下列清单排查。"
        )
      : t(
          "你正在通过 HTTPS 打开界面，数据仍在本机。请先启动引擎，并允许浏览器访问本地网络；页面会在连接成功后自动进入。"
        )
    : t("未检测到本机服务。请在终端执行以下命令，页面会在 2 秒内自动连接。")

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] p-5">
      <div className="w-full max-w-[580px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 sm:p-9">
        <div className="eyebrow flex items-center gap-2.5 !text-[0.58rem]">
          <span className="inline-block h-px w-6 bg-[var(--text-muted)]" aria-hidden />
          {cloudMode
            ? t("CLOUD UI · LOCAL ENGINE / 云端界面 · 本机引擎")
            : t("LOCAL ENGINE / 本地数据引擎")}</div>

        <div className="mt-6 flex items-center gap-3">
          <span className="relative flex size-3 items-center justify-center" aria-hidden>
            <span className={`size-2.5 rounded-full animate-pulse ${dotTone}`} />
          </span>
          <h1 className="text-[1.6rem] leading-none font-bold tracking-[-0.03em] text-[var(--text-primary)]">
            {title}
          </h1>
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-[var(--text-secondary)]">{lead}</p>

        {cloudMode ? (
          <ol className="mt-5 flex list-decimal flex-col gap-2.5 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 pl-8 text-[11px] leading-relaxed text-[var(--text-secondary)]">
            {CLOUD_STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        ) : null}

        {dataDir ? (
          <p className="mt-3 text-[11px] text-[var(--text-muted)]">
            {t("上次探测到的数据目录：")}<span className="amt">{dataDir}</span>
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
                  onClick={() => void copy(cmd.value, t("命令"))}
                >
                  <Copy aria-hidden /> {t("一键复制")}</Button>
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
            {t("账本数据与 AI 密钥只保存在你本机的")} <Server className="inline size-3" aria-hidden />{" "}
            {t("数据目录，\n            不会上传到云端；云端页面仅负责展示界面。")}</span>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Button size="sm" onClick={retry}>
            <RefreshCw aria-hidden /> {t("立即重试")}</Button>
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
            {t("自定义本地服务地址")}</Button>
        </div>

        {customOpen ? (
          <div className="mt-4 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-4">
            <label htmlFor="pwt-api-base" className="text-[10px] text-[var(--text-muted)]">
              {t("本地服务地址（修改后自动保存到本机浏览器）")}</label>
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
                  toast.success(t("本地服务地址已保存"), { description: draft })
                }}
              >
                <Check aria-hidden /> {t("保存")}</Button>
            </div>
            <span className="text-[10px] text-[var(--text-muted)]">{t("当前：")}{apiBase}</span>
          </div>
        ) : null}
      </div>
    </div>
  )
}

/** 首帧 loading：本次健康检查未出结果前只显示加载动画，绝不显示引导卡片 */
function LoadingScreen() {
  const { t } = useI18n()
  const phases = [t("探测本机服务"), t("挂载数据目录"), t("准备终端界面")]
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-7 bg-[var(--bg-canvas)] px-6">
      {/* 双层反向环：精密计时器式启动指示 */}
      <div
        className="relative flex size-32 items-center justify-center sm:size-40"
        role="status"
        aria-label={t("正在检查本地数据引擎")}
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
        <div className="eyebrow !text-[0.58rem]">{t("LOCAL ENGINE / 启动序列")}</div>
        <div className="text-[13px] font-medium text-[var(--text-primary)]">
          {t("正在检查本地数据引擎…")}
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
        {t("检查完成后将自动进入系统或显示启动指引")}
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
