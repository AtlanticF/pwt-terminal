import { i18n } from "@/i18n"
import { useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Send,
  Settings,
  ShieldCheck,
  XCircle,
} from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import { AI_PRESETS, type AiConfig, type AiTestResult } from "@/data/analysis"
import { saveAiConfig, testAiConnection } from "@/lib/api"

function getSteps() {
  return [
  { id: 0, label: i18n.t("服务端点"), hint: i18n.t("选服务商或填 BASE URL") },
  { id: 1, label: i18n.t("模型与密钥"), hint: i18n.t("模型名、API Key、超时") },
  { id: 2, label: i18n.t("测试并保存"), hint: i18n.t("连通测试后落盘") },
]
}



function StepRail({ step }: { step: number }) {
  return (
    <ol className="flex items-stretch gap-1.5 border-b border-[var(--border-subtle)] pb-3">
      {getSteps().map((s, i) => {
        const done = i < step
        const active = i === step
        return (
          <li key={s.id} className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div
              className={cn(
                "h-[2px] w-full transition-colors",
                done || active
                  ? "bg-[var(--finance-inflow)]"
                  : "bg-[var(--border-subtle)]"
              )}
            />
            <div className="flex items-baseline gap-1.5">
              <span
                className={cn(
                  "amt text-[0.62rem] font-semibold",
                  done || active
                    ? "text-[var(--finance-inflow)]"
                    : "text-[var(--text-muted)]"
                )}
              >
                {done ? "✓" : String(i + 1).padStart(2, "0")}
              </span>
              <span
                className={cn(
                  "truncate text-[10px] font-semibold",
                  active
                    ? "text-[var(--text-primary)]"
                    : done
                      ? "text-[var(--text-secondary)]"
                      : "text-[var(--text-muted)]"
                )}
              >
                {s.label}
              </span>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function PresetChips({
  options,
  onPick,
}: {
  options: string[]
  onPick: (value: string) => void
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onPick(option)}
          className="rounded-sm border border-[var(--border-subtle)] px-2 py-1 text-[10px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-active)] hover:text-[var(--text-primary)]"
        >
          {option}
        </button>
      ))}
    </div>
  )
}

export function AiConfigDialog({
  open,
  onOpenChange,
  config,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  config: AiConfig | null
  onSaved: (config: AiConfig) => void
}) {
  const [step, setStep] = useState(0)
  const [baseUrl, setBaseUrl] = useState("")
  const [model, setModel] = useState("")
  const [apiKey, setApiKey] = useState("")
  const [timeoutSec, setTimeoutSec] = useState("")
  const [showKey, setShowKey] = useState(false)
  const [testing, setTesting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState<AiTestResult | null>(null)

  // 打开弹窗时用当前生效配置预填（渲染期派生重置，不用 useEffect）
  const [prevOpen, setPrevOpen] = useState(false)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setStep(0)
      setBaseUrl(config?.baseUrl ?? "")
      setModel(config?.model ?? "")
      setApiKey("")
      setTimeoutSec(
        config?.timeoutMs ? String(Math.round(config.timeoutMs / 1000)) : "120"
      )
      setShowKey(false)
      setResult(null)
    }
  }

  const keyHint = config?.keyHint ?? ""
  const usingSavedKey = !apiKey.trim() && Boolean(keyHint)
  const canNext = step === 0 ? Boolean(baseUrl.trim()) : step === 1 ? Boolean(model.trim()) : true

  async function handleTest() {
    setTesting(true)
    setResult(null)
    try {
      const res = await testAiConnection({
        baseUrl: baseUrl.trim(),
        apiKey: apiKey.trim(),
        model: model.trim(),
      })
      setResult(res)
      if (res.ok) {
        toast.success(i18n.t("连通测试通过"), {
          description: `${res.model} · ${res.latencyMs} ms`,
        })
      } else {
        toast.error(i18n.t("连通测试失败"), { description: res.error })
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      setResult({ ok: false, endpoint: baseUrl, model, error: message })
      toast.error(i18n.t("连通测试失败"), { description: message })
    } finally {
      setTesting(false)
    }
  }

  async function handleSave() {
    setSaving(true)
    try {
      const next = await saveAiConfig({
        baseUrl: baseUrl.trim(),
        apiKey: apiKey.trim(),
        model: model.trim(),
        timeoutMs: Math.round((Number(timeoutSec) || 120) * 1000),
      })
      onSaved(next)
      toast.success(i18n.t("AI 接入配置已保存"), {
        description: `${next.baseUrl} · ${next.model}`,
      })
      onOpenChange(false)
    } catch (err) {
      toast.error(i18n.t("保存失败"), {
        description: err instanceof Error ? err.message : String(err),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="size-4" aria-hidden /> {i18n.t("AI 接入配置")}</DialogTitle>
          <DialogDescription>
            {i18n.t("三步完成：填端点 → 配模型与密钥 → 测试保存。OpenAI 兼容接口，配置只存本地。")}</DialogDescription>
        </DialogHeader>

        <StepRail step={step} />

        {/* —— Step 1：服务端点 —— */}
        {step === 0 ? (
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="ai-base-url">BASE URL</FieldLabel>
              <Input
                id="ai-base-url"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="https://api.deepseek.com/v1"
                autoComplete="off"
                spellCheck={false}
                className="amt"
              />
              <FieldDescription>
                {i18n.t("以")} <code>/v1</code> {i18n.t("结尾，不要带 /chat/completions。可从下面预设选一个。")}</FieldDescription>
              <PresetChips
                options={AI_PRESETS.map((p) => p.baseUrl)}
                onPick={setBaseUrl}
              />
            </Field>
          </FieldGroup>
        ) : null}

        {/* —— Step 2：模型与密钥 —— */}
        {step === 1 ? (
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="ai-model">{i18n.t("模型名称")}</FieldLabel>
              <Input
                id="ai-model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="deepseek-chat"
                autoComplete="off"
                spellCheck={false}
              />
              <PresetChips
                options={Array.from(new Set(AI_PRESETS.flatMap((p) => p.models)))}
                onPick={setModel}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="ai-key">API Key</FieldLabel>
              <div className="relative">
                <Input
                  id="ai-key"
                  type={showKey ? "text" : "password"}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={keyHint ? i18n.tpl("已保存：{0}（留空则不变）", keyHint) : "sk-..."}
                  autoComplete="off"
                  spellCheck={false}
                  className="amt pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  aria-label={showKey ? i18n.t("隐藏 Key") : i18n.t("显示 Key")}
                  className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {showKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              <FieldDescription>
                {usingSavedKey
                  ? i18n.t("留空表示继续沿用已保存的 Key；填新的会覆盖它。")
                  : i18n.t("只写入本地配置文件，接口永远返回掩码后的值。")}
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="ai-timeout">{i18n.t("单次请求超时（秒）")}</FieldLabel>
              <Input
                id="ai-timeout"
                type="number"
                min={15}
                max={600}
                value={timeoutSec}
                onChange={(e) => setTimeoutSec(e.target.value)}
                className="amt w-28"
              />
              <FieldDescription>{i18n.t("分批并发调用，每批受此超时限制；模型慢就调大（默认 120）。")}</FieldDescription>
            </Field>
          </FieldGroup>
        ) : null}

        {/* —— Step 3：测试并保存 —— */}
        {step === 2 ? (
          <div className="flex flex-col gap-3">
            <div className="border-[var(--border-subtle)] bg-[var(--bg-elevated)] grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 border p-3 text-[11px]">
              <span className="text-[var(--text-muted)]">{i18n.t("端点")}</span>
              <span className="amt truncate text-[var(--text-primary)]">{baseUrl.trim() || "—"}</span>
              <span className="text-[var(--text-muted)]">{i18n.t("模型")}</span>
              <span className="amt text-[var(--text-primary)]">{model.trim() || "—"}</span>
              <span className="text-[var(--text-muted)]">{i18n.t("密钥")}</span>
              <span className="text-[var(--text-secondary)]">
                {usingSavedKey ? i18n.tpl("沿用已保存 {0}", keyHint) : i18n.t("使用新填的 Key")}
              </span>
              <span className="text-[var(--text-muted)]">{i18n.t("超时")}</span>
              <span className="amt text-[var(--text-primary)]">{timeoutSec || "120"} {i18n.t("秒")}</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-semibold text-[var(--text-primary)]">{i18n.t("连通测试")}</div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleTest}
                disabled={testing || (!apiKey.trim() && !keyHint)}
              >
                {testing ? (
                  <Loader2 data-icon="inline-start" className="animate-spin" />
                ) : (
                  <Send data-icon="inline-start" />
                )}
                {testing ? i18n.t("测试中…") : i18n.t("发送 hello 测试")}
              </Button>
            </div>

            {result ? (
              result.ok ? (
                <Alert>
                  <CheckCircle2 className="text-[var(--finance-inflow)]" />
                  <AlertDescription>
                    <div className="flex flex-col gap-1 text-[11px]">
                      <span className="font-semibold text-[var(--finance-inflow)]">{i18n.t("连通成功")}</span>
                      <span className="text-[var(--text-muted)]">
                        {result.endpoint} · {result.model} · {result.latencyMs} ms
                      </span>
                      {result.reply ? (
                        <span className="border-[var(--border-subtle)] bg-[var(--bg-elevated)] rounded-sm border px-2 py-1">
                          {i18n.t("模型回复：")}{result.reply}
                        </span>
                      ) : null}
                    </div>
                  </AlertDescription>
                </Alert>
              ) : (
                <Alert variant="destructive">
                  <XCircle />
                  <AlertDescription>
                    <div className="flex flex-col gap-1 text-[11px]">
                      <span className="font-semibold">{i18n.t("连通失败")}</span>
                      <span>{result.error}</span>
                    </div>
                  </AlertDescription>
                </Alert>
              )
            ) : (
              <p className="text-[10px] leading-relaxed text-[var(--text-muted)]">
                {i18n.t("测试会向当前端点发送一条")} <code>hello</code>{i18n.t("（temperature=0、max_tokens=64），拿到非空回复即视为连通。可跳过测试直接保存。")}</p>
            )}

            {config?.source === "env" ? (
              <span className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                <ShieldCheck className="size-3.5" />
                {i18n.t("当前生效的是 server/.env 里的配置，界面保存后会覆盖它")}</span>
            ) : null}
          </div>
        ) : null}

        <DialogFooter>
          {step > 0 ? (
            <Button variant="outline" onClick={() => setStep((n) => n - 1)}>
              <ArrowLeft data-icon="inline-start" /> {i18n.t("上一步")}</Button>
          ) : (
            <Button variant="outline" onClick={() => onOpenChange(false)}>{i18n.t("取消")}</Button>
          )}
          {step < 2 ? (
            <Button onClick={() => setStep((n) => n + 1)} disabled={!canNext}>
              {i18n.t("下一步")} <ArrowRight data-icon="inline-end" />
            </Button>
          ) : (
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 data-icon="inline-start" className="animate-spin" /> : null}
              {i18n.t("保存配置")}</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** 打开配置弹窗的按钮：compact 用在卡片右上角，否则是带文字的按钮 */
export function AiConfigButton({
  onClick,
  compact = false,
}: {
  onClick: () => void
  compact?: boolean
}) {
  return (
    <Button
      variant={compact ? "ghost" : "outline"}
      size={compact ? "icon" : "sm"}
      onClick={onClick}
      aria-label={i18n.t("AI 接入配置")}
      title={i18n.t("AI 接入配置")}
    >
      <Settings data-icon={compact ? undefined : "inline-start"} />
      {compact ? null : i18n.t("AI 设置")}
    </Button>
  )
}
