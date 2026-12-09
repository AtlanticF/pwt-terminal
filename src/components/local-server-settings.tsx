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
export function LocalServerStatusBadge() {
  const { status, dataDir, apiBase, retry, setBase } = useLocalServerContext()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(apiBase)
  const dotTone =
    status === "connected"
      ? "bg-[var(--finance-inflow)]"
      : status === "checking"
        ? "bg-[var(--finance-warning)]"
        : "bg-[var(--finance-outflow)]"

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
          {status === "connected" ? i18n.t("引擎已连接") : i18n.t("引擎未连接")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PlugZap className="size-4" aria-hidden /> {i18n.t("本地服务设置")}</DialogTitle>
          <DialogDescription>
            {i18n.t("数据只留在你本机。云端页面仅负责展示，账本与 AI 密钥不会上传。")}</DialogDescription>
        </DialogHeader>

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
