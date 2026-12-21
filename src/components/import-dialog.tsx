import { i18n } from "@/i18n"
import { useRef, useState } from "react"
import { FileText, FileUp } from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { CNY } from "@/components/copyable-number"

import { type AssetAccount, type CashFlowCategories, type CashFlowRecord } from "@/data/types"
import { skipDuplicateCashFlows } from "@/lib/wallet-csv"
import {
  downloadAssetTemplate,
  downloadCashFlowTemplate,
  downloadLiabilityTemplate,
  parseBillCsv,
  type ParsedImport,
} from "@/lib/csv"


function sumCny(records: { cnyValue?: number; amount?: number }[]) {
  return records.reduce((sum, r) => sum + (r.cnyValue ?? r.amount ?? 0), 0)
}

export function ImportDialog({
  open,
  onOpenChange,
  onImported,
  categories,
  accounts = [],
  existingCashFlows = [],
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImported: (parsed: ParsedImport) => void
  categories?: CashFlowCategories
  accounts?: AssetAccount[]
  existingCashFlows?: CashFlowRecord[]
}) {
const TEMPLATES = [
  { label: i18n.t("资产账单模板"), download: downloadAssetTemplate },
  { label: i18n.t("负债账单模板"), download: downloadLiabilityTemplate },
  { label: i18n.t("现金流模板"), download: downloadCashFlowTemplate },
]
  const [parsed, setParsed] = useState<ParsedImport | null>(null)
  const [fileName, setFileName] = useState("")
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // 打开弹窗时在渲染期间同步重置状态（官方推荐的 props 派生状态模式）
  const [prevOpen, setPrevOpen] = useState(false)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setParsed(null)
      setFileName("")
      setError("")
      setSubmitting(false)
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setError("")
    setFileName(file.name)
    try {
      const buffer = await file.arrayBuffer()
      const utf8 = new TextDecoder("utf-8").decode(buffer)
      const text = utf8.includes("\uFFFD")
        ? new TextDecoder("gbk").decode(buffer)
        : utf8
      const result = parseBillCsv(text, categories, accounts)
      if (result.wallet) {
        const deduped = skipDuplicateCashFlows(result.cashFlows, existingCashFlows)
        result.cashFlows = deduped.kept
        if (deduped.skipped > 0) {
          result.errors.push(i18n.tpl("已跳过 {0} 条重复流水", deduped.skipped))
        }
      }
      const count =
        result.accounts.length +
        result.liabilities.length +
        result.cashFlows.length
      if (count === 0) {
        setError(
          result.errors.length > 0
            ? i18n.tpl("没有解析到有效记录：{0}", result.errors[0])
            : i18n.t("没有解析到有效记录，请检查文件内容或先下载模板查看格式。")
        )
        setParsed(null)
      } else {
        setParsed(result)
      }
    } catch {
      setError(i18n.t("读取文件失败，请确认是 UTF-8 编码的 CSV 文件。"))
      setParsed(null)
    }
    // 允许重复选择同一个文件
    e.target.value = ""
  }

  async function handleConfirm() {
    if (!parsed) return
    setSubmitting(true)
    try {
      await onImported(parsed)
      onOpenChange(false)
    } catch (err) {
      setError(i18n.tpl("导入失败：{0}", err instanceof Error ? err.message : String(err)))
      toast.error(i18n.t("导入失败"), {
        description: err instanceof Error ? err.message : String(err),
      })
    } finally {
      setSubmitting(false)
    }
  }

  const previewRows = parsed
    ? [...parsed.accounts, ...parsed.liabilities, ...parsed.cashFlows]
    : []
  const inflow = parsed
    ? parsed.cashFlows
        .filter((c) => c.type === "inflow")
        .reduce((s, c) => s + c.amount, 0)
    : 0
  const outflow = parsed
    ? parsed.cashFlows
        .filter((c) => c.type === "outflow")
        .reduce((s, c) => s + c.amount, 0)
    : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{i18n.t("导入账单")}</DialogTitle>
          <DialogDescription>
            {i18n.t("可导入标准化模板，也可直接上传支付宝 / 微信导出的 CSV。账户列可空，旧模板仍然可用。")}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {TEMPLATES.map((template) => (
              <Button
                key={template.label}
                variant="outline"
                size="sm"
                onClick={template.download}
              >
                <FileText data-icon="inline-start" />
                {template.label}
              </Button>
            ))}
          </div>

          <Separator />

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-28 w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed text-sm transition-colors hover:bg-muted"
          >
            <FileUp aria-hidden className="size-6 text-muted-foreground" />
            <span className={fileName ? "font-medium" : "text-muted-foreground"}>
              {fileName || i18n.t("点击选择 CSV 文件")}
            </span>
            <span className="text-xs text-muted-foreground">
              {i18n.t("含「风险 / 流动性」按资产，含「类型」按现金流，其余按负债导入")}</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={handleFileChange}
          />

          {error ? (
            <Alert variant="destructive">
              <FileUp aria-hidden />
              <AlertTitle>{i18n.t("无法导入")}</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          {parsed ? (
            <Card size="sm">
              <CardHeader>
                <CardTitle>{i18n.t("解析结果预览")}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-2">
                  {parsed.accounts.length > 0 ? (
                    <Badge variant="outline">
                      {i18n.t("资产 ×")} {parsed.accounts.length}
                    </Badge>
                  ) : null}
                  {parsed.liabilities.length > 0 ? (
                    <Badge variant="destructive">
                      {i18n.t("负债 ×")} {parsed.liabilities.length}
                    </Badge>
                  ) : null}
                  {parsed.cashFlows.length > 0 ? (
                    <Badge variant="secondary">
                      {i18n.t("现金流 ×")} {parsed.cashFlows.length}
                    </Badge>
                  ) : null}
                </div>

                <dl className="grid gap-2 text-xs sm:grid-cols-3">
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-muted-foreground">{i18n.t("资产合计")}</dt>
                    <dd className="font-medium tabular-nums">
                      <CNY value={sumCny(parsed.accounts)} />
                    </dd>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-muted-foreground">{i18n.t("负债合计")}</dt>
                    <dd className="font-medium tabular-nums">
                      <CNY value={sumCny(parsed.liabilities)} />
                    </dd>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-muted-foreground">{i18n.t("流入 / 流出")}</dt>
                    <dd className="font-medium tabular-nums">
                      <CNY value={inflow} /> / <CNY value={outflow} />
                    </dd>
                  </div>
                </dl>

                <div className="flex max-h-40 flex-col gap-1 overflow-y-auto text-xs text-muted-foreground">
                  {previewRows.slice(0, 8).map((r) => (
                    <div key={r.id} className="truncate">
                      {"name" in r ? (
                        <>
                          · {r.name}（{r.currency}{" "}
                          {r.amount.toLocaleString("zh-CN", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 4,
                          })}{" "}
                          → <CNY value={r.cnyValue} />）
                        </>
                      ) : (
                        <>
                          · {r.date} {r.type === "inflow" ? i18n.t("流入") : i18n.t("流出")}{" "}
                          {r.category} <CNY value={r.amount} />
                        </>
                      )}
                    </div>
                  ))}
                  {previewRows.length > 8 ? (
                    <div>{i18n.t("… 其余")} {previewRows.length - 8} {i18n.t("条")}</div>
                  ) : null}
                </div>

                {parsed.errors.length > 0 ? (
                  <p className="text-xs text-destructive">
                    {parsed.errors.length} {i18n.t("行被跳过：")}{parsed.errors[0]}
                    {parsed.errors.length > 1 ? i18n.t(" 等") : ""}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {i18n.t("取消")}</Button>
          <Button onClick={handleConfirm} disabled={!parsed || submitting}>
            {submitting ? (
              <>
                <Spinner data-icon="inline-start" />
                {i18n.t("正在导入…")}</>
            ) : (
              i18n.t("确认导入")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
