import { useState } from "react"
import { CheckCircle2, Eye, EyeOff, Loader2, Send, ShieldCheck, XCircle } from "lucide-react"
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
import { Separator } from "@/components/ui/separator"

import { AI_PRESETS, type AiConfig, type AiTestResult } from "@/data/analysis"
import { saveAiConfig, testAiConnection } from "@/lib/api"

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
          className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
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
        toast.success("连通测试通过", {
          description: `${res.model} · ${res.latencyMs} ms`,
        })
      } else {
        toast.error("连通测试失败", { description: res.error })
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      setResult({ ok: false, endpoint: baseUrl, model, error: message })
      toast.error("连通测试失败", { description: message })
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
      toast.success("AI 接入配置已保存", {
        description: `${next.baseUrl} · ${next.model}`,
      })
      onOpenChange(false)
    } catch (err) {
      toast.error("保存失败", {
        description: err instanceof Error ? err.message : String(err),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>AI 接入配置</DialogTitle>
          <DialogDescription>
            使用 OpenAI 标准的 <code className="rounded bg-muted px-1">/chat/completions</code>{" "}
            接口。配置保存在本地
            <code className="rounded bg-muted px-1">server/data/ai-config.json</code>，不会上传。
          </DialogDescription>
        </DialogHeader>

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
            />
            <FieldDescription>
              以 <code>/v1</code> 结尾的服务地址，不要带 /chat/completions
            </FieldDescription>
            <PresetChips
              options={AI_PRESETS.map((p) => p.baseUrl)}
              onPick={setBaseUrl}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="ai-model">模型名称</FieldLabel>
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
                placeholder={keyHint ? `已保存：${keyHint}（留空则不变）` : "sk-..."}
                autoComplete="off"
                spellCheck={false}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? "隐藏 Key" : "显示 Key"}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
              >
                {showKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            <FieldDescription>
              {usingSavedKey
                ? "留空表示继续沿用已保存的 Key；填新的会覆盖它。"
                : "只会写入本地配置文件，接口返回的永远是掩码后的值。"}
            </FieldDescription>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="ai-timeout">单次请求超时（秒）</FieldLabel>
              <Input
                id="ai-timeout"
                type="number"
                min={15}
                max={600}
                value={timeoutSec}
                onChange={(e) => setTimeoutSec(e.target.value)}
                className="tabular-nums"
              />
              <FieldDescription>
                分析会分批并发调用，每批受这个超时限制；模型慢就调大（默认 120）
              </FieldDescription>
            </Field>
          </div>
        </FieldGroup>

        <Separator />

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-sm font-medium">连通测试</div>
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
              {testing ? "测试中…" : "发送 hello 测试"}
            </Button>
          </div>

          {result ? (
            result.ok ? (
              <Alert>
                <CheckCircle2 className="text-chart-2" />
                <AlertDescription>
                  <div className="flex flex-col gap-1">
                    <span className="font-medium text-chart-2">连通成功</span>
                    <span className="text-xs text-muted-foreground">
                      {result.endpoint} · {result.model} · {result.latencyMs} ms
                    </span>
                    <span className="rounded bg-muted px-2 py-1 text-xs">
                      模型回复：{result.reply}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {result.containsHello
                        ? "回复中包含 hello，接口与模型均正常。"
                        : "接口正常，但回复里没出现 hello（部分模型会寒暄），不影响使用。"}
                    </span>
                  </div>
                </AlertDescription>
              </Alert>
            ) : (
              <Alert variant="destructive">
                <XCircle />
                <AlertDescription>
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">连通失败</span>
                    <span className="text-xs">{result.error}</span>
                  </div>
                </AlertDescription>
              </Alert>
            )
          ) : (
            <p className="text-xs text-muted-foreground">
              测试会向当前 BASE URL 发送一条内容为 <code>hello</code> 的用户消息
              （temperature=0、max_tokens=64），拿到非空回复即视为连通。
            </p>
          )}
        </div>

        <DialogFooter>
          {config?.source === "env" ? (
            <span className="mr-auto flex items-center gap-1 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5" />
              当前生效的是 server/.env 里的配置，界面保存后会覆盖它
            </span>
          ) : null}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 data-icon="inline-start" className="animate-spin" /> : null}
            保存配置
          </Button>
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
      aria-label="AI 接入配置"
    >
      <ShieldCheck data-icon={compact ? undefined : "inline-start"} />
      {compact ? null : "AI 设置"}
    </Button>
  )
}
