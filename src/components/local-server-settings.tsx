import { i18n } from "@/i18n"
import { useState } from "react"
import { Check, Copy, Database, PlugZap, RefreshCw } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useLocalServerContext } from "@/hooks/useLocalServer"

/** 顶栏连接微标：点击打开本地服务设置，可复制当前生效的数据目录 */
function badgeCopy(
  status: "checking" | "connected" | "disconnected",
  ledgerSync: "idle" | "loading" | "ready" | "error"
): { label: string; dotTone: string } {
  if (status !== "connected") {
    return {
      label: status === "checking" ? i18n.t("正在连接引擎") : i18n.t("引擎未连接"),
      dotTone:
        status === "checking" ? "bg-[var(--finance-warning)]" : "bg-[var(--finance-outflow)]",
    }
  }
  if (ledgerSync === "loading" || ledgerSync === "idle") {
    return {
      label: i18n.t("正在加载账本"),
      dotTone: "bg-[var(--finance-warning)] animate-pulse",
    }
  }
  if (ledgerSync === "error") {
    return {
      label: i18n.t("账本未加载"),
      dotTone: "bg-[var(--finance-outflow)]",
    }
  }
  return {
    label: i18n.t("引擎已连接"),
    dotTone: "bg-[var(--finance-inflow)]",
  }
}

export function LocalServerStatusBadge() {
  const { status, ledgerSync, dataDir, apiBase, retry, setBase, isCloudUi } = useLocalServerContext()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(apiBase)
  const { label, dotTone } = badgeCopy(status, ledgerSync)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 px-2 text-[10px]"
          aria-label={i18n.t("本地服务设置")}
        >
          <span className={`size-1.5 rounded-full ${dotTone}`} aria-hidden />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PlugZap className="size-4" aria-hidden /> {i18n.t("本地服务设置")}</DialogTitle>
          <DialogDescription>
            {isCloudUi
              ? i18n.t(
                  "云端页面通过浏览器访问你本机的引擎。若连接失败，请确认终端已运行 serve，并允许浏览器访问本地网络。"
                )
              : i18n.t("数据只留在你本机。云端页面仅负责展示，账本与 AI 密钥不会上传。")}
          </DialogDescription>
        </DialogHeader>

        {status === "connected" && ledgerSync === "error" ? (
          <div className="border border-[var(--finance-outflow)]/40 bg-[var(--finance-outflow)]/5 px-3 py-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
            {i18n.t("引擎健康检查已通过，但账本数据未能加载。可重试探活、检查浏览器对本机地址的访问权限，或查看引擎终端里的报错。")}
          </div>
        ) : null}

        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <span className="eyebrow !text-[0.55rem]">{i18n.t("DATA DIRECTORY / 数据目录")}</span>
            <div className="flex items-center gap-2 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <Database className="size-4 shrink-0 text-[var(--text-muted)]" aria-hidden />
              <code className="amt min-w-0 flex-1 break-all text-[11px] text-[var(--text-primary)]">
                {dataDir || i18n.t("尚未获取（等待引擎连接）")}
              </code>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 shrink-0 px-2 text-[10px]"
                disabled={!dataDir}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(dataDir)
                    toast.success(i18n.t("数据目录已复制"))
                  } catch {
                    toast.error(i18n.t("复制失败，请手动选择文本"))
                  }
                }}
              >
                <Copy aria-hidden /> {i18n.t("复制")}</Button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="pwt-settings-base" className="eyebrow !text-[0.55rem]">
              {i18n.t("LOCAL API / 本地服务地址")}</label>
            <div className="flex gap-2">
              <Input
                id="pwt-settings-base"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="amt h-9 flex-1 text-[11px]"
                placeholder="http://127.0.0.1:3001"
              />
              <Button
                size="sm"
                onClick={() => {
                  setBase(draft)
                  toast.success(i18n.t("地址已保存"), { description: draft })
                }}
              >
                <Check aria-hidden /> {i18n.t("保存")}</Button>
              <Button variant="outline" size="sm" onClick={retry} aria-label={i18n.t("重新探测")}>
                <RefreshCw aria-hidden />
              </Button>
            </div>
            <span className="text-[10px] text-[var(--text-muted)]">{i18n.t("当前生效：")}{apiBase}</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
