import { i18n } from "@/i18n"
import { useMemo, useState } from "react"
import {
  AlertTriangle,
  CheckCircle2,
  CircleAlert,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react"

import { AiConfigButton } from "@/components/ai-config-dialog"
import { EmptyState } from "@/components/empty-state"
import { useConfirm } from "@/components/confirm-dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { CNY, CopyablePercent } from "@/components/copyable-number"

import {
  LEVEL_COLORS,
  LEVEL_DESCRIPTIONS,
  LEVEL_LABELS,
  PHASE_LABELS,
  scoreGrade,
  type AiConfig,
  type AnalysisProgress,
  type MonthAnalysis,
  type NecessityLevel,
} from "@/data/analysis"
import type { CashFlowRecord } from "@/data/types"
import { formatCNY, monthLabel } from "@/lib/format"
import { cn } from "@/lib/utils"

/** 与后端 signature 保持一致：条数 + 流入 + 流出 */
function signatureOf(records: CashFlowRecord[]) {
  let inflow = 0
  let outflow = 0
  for (const r of records) {
    if (r.type === "outflow") outflow += r.amount
    else inflow += r.amount
  }
  return `${records.length}:${Math.round(inflow * 100) / 100}:${
    Math.round(outflow * 100) / 100
  }`
}

function LevelBadge({ level }: { level: NecessityLevel }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium"
      style={{
        color: LEVEL_COLORS[level],
        backgroundColor: `color-mix(in oklab, ${LEVEL_COLORS[level]} 16%, transparent)`,
      }}
      title={i18n.t(LEVEL_DESCRIPTIONS[level])}
    >
      <span
        aria-hidden
        className="size-1.5 rounded-full"
        style={{ backgroundColor: LEVEL_COLORS[level] }}
      />
      {i18n.t(LEVEL_LABELS[level])}
    </span>
  )
}

/** 必要性拆分：一条堆叠横条 + 图例 */
function NecessityBar({ totals }: { totals: MonthAnalysis["totals"] }) {
  const { necessary, moderate, unnecessary, outflow } = totals
  const segments = [
    { level: "necessary" as const, value: necessary },
    { level: "moderate" as const, value: moderate },
    { level: "unnecessary" as const, value: unnecessary },
  ]
  const total = segments.reduce((s, x) => s + x.value, 0) || 1

  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
        {outflow > 0 ? (
          segments.map((s) => (
            <div
              key={s.level}
              style={{
                width: `${(s.value / total) * 100}%`,
                backgroundColor: LEVEL_COLORS[s.level],
              }}
              title={`${i18n.t(LEVEL_LABELS[s.level])} ${formatCNY(s.value)}`}
            />
          ))
        ) : null}
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {segments.map((s) => (
          <div key={s.level} className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span
                aria-hidden
                className="size-2 rounded-full"
                style={{ backgroundColor: LEVEL_COLORS[s.level] }}
              />
              {LEVEL_LABELS[s.level]}
            </div>
            <div className="text-sm font-semibold tabular-nums">
              <CNY value={s.value} />
            </div>
            <div className="text-xs text-muted-foreground tabular-nums">
              {i18n.t("占流出")} <CopyablePercent value={outflow > 0 ? (s.value / outflow) * 100 : 0} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ScoreDial({ analysis }: { analysis: MonthAnalysis }) {
  const grade = scoreGrade(analysis.score)
  const toneClass =
    grade.tone === "positive"
      ? "text-chart-2"
      : grade.tone === "warning"
        ? "text-chart-4"
        : "text-destructive"
  const items = [
    { key: "savings", label: i18n.t("结余率"), max: 30 },
    { key: "structure", label: i18n.t("支出结构"), max: 30 },
    { key: "coverage", label: i18n.t("收入覆盖"), max: 20 },
    { key: "buffer", label: i18n.t("弹性缓冲"), max: 20 },
  ] as const

  return (
    <div className="flex flex-col gap-3 rounded-xl border p-4">
      <div className="flex items-baseline gap-2">
        <span className={cn("text-3xl font-semibold tabular-nums", toneClass)}>
          {analysis.score}
        </span>
        <span className="text-sm text-muted-foreground">/ 100</span>
        <Badge variant="secondary" className="ml-auto">
          {grade.label}
        </Badge>
      </div>
      <div className="text-xs text-muted-foreground">
        {i18n.t("公式分")} {analysis.scoreFormula}
        {analysis.engine === "ai" ? i18n.t(" · 已与模型主观分取平均") : ""}
      </div>
      <Separator />
      <div className="flex flex-col gap-1.5">
        {items.map((it) => {
          const value = analysis.scoreBreakdown[it.key] ?? 0
          return (
            <div key={it.key} className="flex items-center gap-2 text-xs">
              <span className="w-16 shrink-0 text-muted-foreground">
                {it.label}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-chart-1"
                  style={{ width: `${(value / it.max) * 100}%` }}
                />
              </div>
              <span className="w-12 shrink-0 text-right tabular-nums text-muted-foreground">
                {value.toFixed(1)}/{it.max}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function InsightList({
  icon: Icon,
  title,
  items,
  tone,
}: {
  icon: typeof CheckCircle2
  title: string
  items: string[]
  tone: string
}) {
  if (items.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      <div className={cn("flex items-center gap-1.5 text-sm font-medium", tone)}>
        <Icon aria-hidden className="size-4" />
        {title}
      </div>
      <ul className="flex flex-col gap-1.5">
        {items.map((text) => (
          <li
            key={text}
            className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-foreground/90"
          >
            {text}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** 分析进行中的进度条：批次 + 阶段 + 百分比 */
function RunningProgress({ progress }: { progress: AnalysisProgress }) {
  const percent = Math.round(Math.min(Math.max(progress.ratio, 0), 1) * 100)
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-dashed bg-muted/30 p-4">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Loader2 aria-hidden className="size-4 animate-spin text-chart-1" />
        {i18n.t(PHASE_LABELS[progress.phase] ?? "分析中")}
        <span className="ml-auto text-xs font-normal tabular-nums text-muted-foreground">
          {percent}%
        </span>
      </div>
      <Progress value={percent} />
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{progress.message}</span>
        {progress.total > 1 && progress.phase === "classify" ? (
          <span className="tabular-nums">
            {progress.done}/{progress.total} {i18n.t("批")}</span>
        ) : null}
      </div>
      <div className="text-xs text-muted-foreground">
        {i18n.t("模型逐批处理，通常需要十几秒到一分钟，别关页面；中途失败会自动用本地规则补位。")}</div>
    </div>
  )
}

export function MonthAnalysisPanel({
  month,
  records,
  analysis,
  loading,
  running,
  progress,
  aiConfig,
  onRun,
  onDelete,
  onOpenSettings,
}: {
  month: string
  records: CashFlowRecord[]
  analysis: MonthAnalysis | null
  loading: boolean
  running: boolean
  progress: AnalysisProgress | null
  aiConfig: AiConfig | null
  onRun: (force: boolean) => void
  onDelete: () => void
  onOpenSettings: () => void
}) {
  const { confirm, confirmDialog } = useConfirm()
  const [showLevels, setShowLevels] = useState(false)

  const outflowCount = useMemo(
    () => records.filter((r) => r.type === "outflow").length,
    [records]
  )

  const stale = analysis ? analysis.signature !== signatureOf(records) : false
  const canAnalyze = Boolean(month) && records.length > 0

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles aria-hidden className="size-4 text-chart-1" />
          <span>{monthLabel(month)}{i18n.t("现金流分析")}</span>
          {analysis ? (
            <Badge variant={analysis.engine === "ai" ? "secondary" : "outline"}>
              {analysis.engine === "ai"
                ? `AI${analysis.model ? ` · ${analysis.model}` : ""}`
                : analysis.engine === "mixed"
                  ? i18n.t("AI（部分规则补位）")
                  : i18n.t("本地规则")}
            </Badge>
          ) : null}
          {analysis?.isPartialMonth ? (
            <Badge variant="outline">{i18n.t("进行中 · 已过")} {analysis.progress.passed}/{analysis.progress.total} {i18n.t("天")}</Badge>
          ) : null}
        </CardTitle>
        <CardDescription>
          {i18n.t("按「必要 / 中等必要 / 非必要」拆解当月流出，结余率、支出结构与可压缩空间一并给出")}</CardDescription>
        <CardAction className="flex items-center gap-2">
          <AiConfigButton compact onClick={onOpenSettings} />
          {analysis ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onRun(true)}
                disabled={running || !canAnalyze}
              >
                {running ? (
                  <Loader2 data-icon="inline-start" className="animate-spin" />
                ) : (
                  <RefreshCw data-icon="inline-start" />
                )}
                {running ? i18n.t("分析中…") : i18n.t("重新分析")}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={i18n.t("删除该月分析结果")}
                onClick={() =>
                  confirm({
                    title: i18n.tpl("删除 {0} 的分析结果？", monthLabel(month)),
                    description: i18n.t("删除后可随时重新分析。"),
                    confirmText: i18n.t("删除"),
                    variant: "destructive",
                    onConfirm: onDelete,
                  })
                }
              >
                <Trash2 />
              </Button>
            </>
          ) : null}
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        {aiConfig && !aiConfig.configured ? (
          <Alert>
            <CircleAlert />
            <AlertDescription>
              {i18n.t("未检测到模型 API Key，当前使用本地规则引擎（按备注关键词 + 分类基线判档）。\n              点右上角「AI 设置」填入 BASE URL、模型名与 Key，测试连通后即可切换为 AI 分析。")}</AlertDescription>
          </Alert>
        ) : null}

        {analysis?.warning ? (
          <Alert>
            <AlertTriangle />
            <AlertDescription>{analysis.warning}</AlertDescription>
          </Alert>
        ) : null}

        {loading ? (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,260px)_1fr]">
            <Skeleton className="h-[180px] rounded-xl" />
            <Skeleton className="h-[180px] rounded-xl" />
          </div>
        ) : running ? (
          <RunningProgress
            progress={
              progress ?? {
                phase: "prepare",
                done: 0,
                total: 1,
                message: i18n.t("准备中"),
                ratio: 0.02,
              }
            }
          />
        ) : !analysis ? (
          <EmptyState
            icon={Sparkles}
            title={
              canAnalyze
                ? i18n.tpl("{0}还没有分析结论", monthLabel(month))
                : i18n.tpl("{0}没有现金流记录", monthLabel(month))
            }
            description={
              canAnalyze
                ? i18n.tpl("共 {0} 笔流水（其中流出 {1} 笔）。分析会结合备注逐笔判定必要性，并给出当月诊断；月中未结束也能随时分析。", records.length, outflowCount)
                : i18n.t("先录入该月的收支记录，再回来生成分析。")
            }
            actionLabel={canAnalyze ? i18n.t("开始分析") : undefined}
            onAction={canAnalyze ? () => onRun(false) : undefined}
            className="py-10"
          />
        ) : (
          <>
            {stale ? (
              <Alert>
                <AlertTriangle />
                <AlertDescription>
                  {i18n.t("分析之后该月流水有变动，结论可能已过期，建议重新分析。")}</AlertDescription>
              </Alert>
            ) : null}

            <div className="grid gap-4 lg:grid-cols-[minmax(0,240px)_1fr]">
              <ScoreDial analysis={analysis} />
              <div className="flex flex-col gap-4">
                <NecessityBar totals={analysis.totals} />
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border p-3">
                    <div className="text-xs text-muted-foreground">{i18n.t("刚性现金")}</div>
                    <div className="text-base font-semibold tabular-nums">
                      <CNY value={analysis.totals.rigidCash} />
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {i18n.t("必要 + 中等必要×50%")}</div>
                  </div>
                  <div className="rounded-lg border p-3">
                    <div className="text-xs text-muted-foreground">{i18n.t("可压缩空间")}</div>
                    <div className="text-base font-semibold tabular-nums text-chart-1">
                      <CNY value={analysis.totals.flexibleCash} />
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {i18n.t("中等必要×50% + 非必要")}</div>
                  </div>
                  <div className="rounded-lg border p-3">
                    <div className="text-xs text-muted-foreground">{i18n.t("结余率")}</div>
                    <div
                      className={cn(
                        "text-base font-semibold tabular-nums",
                        analysis.totals.savingsRate >= 0
                          ? "text-chart-2"
                          : "text-destructive"
                      )}
                    >
                      <CopyablePercent value={analysis.totals.savingsRate} />
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {i18n.t("净额")} <CNY value={analysis.totals.net} signed />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {analysis.summary ? (
              <p className="rounded-xl border bg-muted/40 p-4 text-sm leading-relaxed">
                {analysis.summary}
              </p>
            ) : null}

            {analysis.projected ? (
              <div className="rounded-xl border border-dashed p-3 text-xs text-muted-foreground">
                {analysis.projected.note} {i18n.t("· 外推全月净额")}{" "}
                <span className="font-medium tabular-nums">
                  <CNY value={analysis.projected.net} signed />
                </span>
              </div>
            ) : null}

            {analysis.comparison ? (
              <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                <span>{i18n.t("较")} {monthLabel(analysis.comparison.month)}：</span>
                <span>
                  {i18n.t("流出")}{" "}
                  <span className="tabular-nums">
                    <CNY value={analysis.comparison.outflowDelta} signed />
                  </span>
                </span>
                <span>
                  {i18n.t("流入")}{" "}
                  <span className="tabular-nums">
                    <CNY value={analysis.comparison.inflowDelta} signed />
                  </span>
                </span>
                <span>
                  {i18n.t("净额")}{" "}
                  <span className="tabular-nums">
                    <CNY value={analysis.comparison.netDelta} signed />
                  </span>
                </span>
              </div>
            ) : null}

            <div className="grid gap-4 md:grid-cols-3">
              <InsightList
                icon={CheckCircle2}
                title={i18n.t("本月发现")}
                items={analysis.highlights}
                tone="text-chart-2"
              />
              <InsightList
                icon={AlertTriangle}
                title={i18n.t("风险提示")}
                items={analysis.risks}
                tone="text-destructive"
              />
              <InsightList
                icon={Lightbulb}
                title={i18n.t("可执行动作")}
                items={analysis.actions}
                tone="text-chart-1"
              />
            </div>

            <Separator />

            <div className="flex flex-col gap-3">
              <button
                type="button"
                className="flex items-center gap-1.5 text-sm font-medium"
                onClick={() => setShowLevels((v) => !v)}
              >
                <Target aria-hidden className="size-4 text-muted-foreground" />
                {i18n.t("分类拆解（")}{analysis.categories.length} {i18n.t("个分类）")}<span className="text-xs text-muted-foreground">
                  {showLevels ? i18n.t("收起") : i18n.t("展开")}
                </span>
              </button>
              {showLevels ? (
                <div className="flex flex-col gap-2">
                  {analysis.categories.map((c) => (
                    <div
                      key={c.category}
                      className="flex flex-col gap-1 rounded-lg border px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{c.category}</span>
                          <LevelBadge level={c.level} />
                        </div>
                        <span className="tabular-nums"><CNY value={c.amount} /></span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${c.share}%`,
                            backgroundColor: LEVEL_COLORS[c.level],
                          }}
                        />
                      </div>
                      <div className="text-xs text-muted-foreground tabular-nums">
                        {i18n.t("占流出")} <CopyablePercent value={c.share} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>
                {i18n.t("生成于")} {new Date(analysis.generatedAt).toLocaleString("zh-CN")}
              </span>
              <span>·</span>
              <span>
                {analysis.engine === "ai"
                  ? i18n.t("AI 分析")
                  : analysis.engine === "mixed"
                    ? i18n.t("AI 分析（部分规则补位）")
                    : i18n.t("本地规则引擎")}
                {analysis.model ? `（${analysis.model}）` : ""}
              </span>
              <span>·</span>
              <span>{i18n.t("已分级")} {analysis.classifications.length} {i18n.t("笔流出")}</span>
            </div>
          </>
        )}
      </CardContent>
      {confirmDialog}
    </Card>
  )
}

export { LevelBadge }
