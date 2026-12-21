import { i18n } from "@/i18n"
import { useMemo, useState } from "react"
import { Activity, ArrowUpRight, Database, Eye, EyeOff, Layers3 } from "lucide-react"
import {
  buildBudget,
  buildFlowTopology,
  buildLedgerRows,
  buildNetWorthSeries,
  defaultPeriod,
  listPeriods,
  liquidityOf,
  monthDays,
  type Period,
} from "@/lib/cockpit"
import type {
  AssetAccount,
  CashFlowCategories,
  CashFlowRecord,
  LedgerSettings,
  MonthlyCloseRecord,
} from "@/data/types"
import { Amount } from "./amount"
import { AnimatedNumber } from "./animated-number"
import { CapitalFlow } from "./capital-flow"
import { NetWorthPulse } from "./net-worth-pulse"
import { BudgetConsole } from "./budget-console"
import { LedgerStream } from "./ledger-stream"
import { cn } from "@/lib/utils"
import { useI18n } from "@/i18n"
import { useOverviewAmountsVisible } from "@/hooks/use-overview-amount-visibility"
import { Button } from "@/components/ui/button"

interface Props {
  records: CashFlowRecord[]
  closes: MonthlyCloseRecord[]
  accounts: AssetAccount[]
  totalAssets: number
  totalLiabilities: number
  netAssets: number
  categories: CashFlowCategories
  ledgerSettings: LedgerSettings
  onQuickAdd: (record: CashFlowRecord) => void
  onSplit: (record: CashFlowRecord) => void
}

export function WealthCockpit({
  records,
  closes,
  accounts,
  totalAssets,
  totalLiabilities,
  netAssets,
  categories,
  ledgerSettings,
  onQuickAdd,
  onSplit,
}: Props) {
  const { locale, t } = useI18n()
  const [amountsVisible, toggleAmountsVisible] = useOverviewAmountsVisible()
  const maskAmounts = !amountsVisible
  const periods = useMemo(() => listPeriods(records), [records])
  const [period, setPeriod] = useState<string>(() => defaultPeriod(periods))

  const topology = useMemo(() => {
    void locale
    return buildFlowTopology(records, period)
  }, [records, period, locale])
  const points = useMemo(() => buildNetWorthSeries(closes, records), [closes, records])
  const lines = useMemo(() => buildBudget(records, period), [records, period])
  const ledger = useMemo(() => buildLedgerRows(records, period), [records, period])
  const liquidity = useMemo(() => liquidityOf(accounts), [accounts])

  const dailyActual = useMemo(() => {
    const days = monthDays(period)
    const raw = new Array<number>(days).fill(0)
    for (const r of records) {
      if ((r.month || r.date.slice(0, 7)) !== period || r.type !== "outflow") continue
      const d = Number(r.date.slice(8, 10))
      if (d >= 1 && d <= days) raw[d - 1] += r.amount
    }
    // 纯函数式前缀和，避免在 render 派生阶段出现可变累加
    return raw.map((_, i) => raw.slice(0, i + 1).reduce((s, v) => s + v, 0))
  }, [records, period])

  const firstVal = points[0]?.value ?? netAssets
  const lastVal = points[points.length - 1]?.value ?? netAssets
  const delta = lastVal - firstVal
  const deltaPct = firstVal ? (delta / firstVal) * 100 : 0
  const up = delta >= 0

  return (
    <div className="cockpit-grid">
      {/* ── HERO：跨整行的巨型数字锚点，刻意不做成 KPI 卡片 ── */}
      <header className="cockpit-hero panel glass-top dot-matrix overflow-hidden">
        <div className="flex flex-col gap-5 px-6 py-5 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="inline-block h-px w-7 bg-[var(--accent-brand)]/60" aria-hidden />
              <span className="eyebrow">PWT · Net Worth</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="ml-0.5 size-7 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                onClick={toggleAmountsVisible}
                aria-pressed={amountsVisible}
                aria-label={amountsVisible ? t("隐藏顶部资产金额") : t("显示顶部资产金额")}
              >
                {amountsVisible ? (
                  <Eye className="size-3.5" aria-hidden />
                ) : (
                  <EyeOff className="size-3.5" aria-hidden />
                )}
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <Amount
                value={lastVal}
                cny
                animate={!maskAmounts}
                masked={maskAmounts}
                className="text-[clamp(2.6rem,6vw,4.6rem)] leading-none tracking-[-0.045em]"
              />
              <span
                className={cn(
                  "amt flex items-center gap-1 text-[13px]",
                  !maskAmounts && (up ? "text-[var(--finance-inflow)]" : "text-[var(--finance-outflow)]")
                )}
              >
                {!maskAmounts && !up && <ArrowUpRight className="size-3.5 rotate-90" />}
                {maskAmounts ? (
                  <span className="tracking-[0.08em] opacity-45">•••%</span>
                ) : (
                  <AnimatedNumber
                    value={deltaPct}
                    format={(v) => `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`}
                  />
                )}
                <span className="text-[10px] opacity-60">{i18n.t("较首期扎账")}</span>
              </span>
            </div>
            <p className="mt-2 text-[11px] text-[var(--text-secondary)]">
              {i18n.t("基于")} {points.filter((p) => p.exact).length} {i18n.t("期真实扎账快照与")} {records.length} {i18n.t("笔流水的资产轨迹")}</p>
          </div>

          {/* 账期切换 —— 真实账期，非占位 */}
          <div className="flex flex-col items-start gap-2 lg:items-end">
            <div className="eyebrow !text-[9px]">{i18n.t("账期 / PERIOD")}</div>
            <div className="flex flex-wrap gap-1">
              {periods.slice(0, 6).map((p: Period) => (
                <button
                  key={p.month}
                  type="button"
                  onClick={() => setPeriod(p.month)}
                  className={cn(
                    "focus-ring amt border px-2.5 py-1.5 text-[11px] transition-colors",
                    p.month === period
                      ? "border-[var(--accent-brand)] bg-[var(--accent-brand)] font-semibold text-[var(--bg-canvas)]"
                      : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-active)] hover:text-[var(--text-primary)]"
                  )}
                  title={i18n.tpl("{0} 笔账目", p.count)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="amt flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
              <span className="inline-block size-1.5 animate-pulse rounded-full bg-[var(--finance-inflow)]" />
              {period} · {topology.nodes.length} {i18n.t("个资金节点")}</div>
          </div>
        </div>

        {/* 内联指标带：细线分隔，绝不等宽卡片堆砌 */}
        <div className="grid grid-cols-2 border-t border-[var(--border-subtle)] sm:grid-cols-4">
          {[
            { icon: Layers3, label: i18n.t("总资产"), value: totalAssets, tone: "primary" as const },
            { icon: Activity, label: i18n.t("总负债"), value: totalLiabilities, tone: "outflow" as const },
            { icon: Database, label: i18n.t("高流动资产"), value: liquidity.high, tone: "inflow" as const },
            { icon: Layers3, label: i18n.t("账户数"), value: accounts.length, tone: "primary" as const, count: true },
          ].map((s, i) => (
            <div
              key={s.label}
              className={cn(
                "flex items-center gap-2.5 px-6 py-3",
                i % 2 === 1 && "border-l border-[var(--border-subtle)]",
                i >= 2 && "border-t border-[var(--border-subtle)] sm:border-t-0",
                i === 2 && "sm:border-l",
                i === 3 && "sm:border-l"
              )}
            >
              <s.icon className="size-3.5 shrink-0 text-[var(--text-muted)]" />
              <div className="min-w-0">
                <div className="eyebrow !text-[9px]">{s.label}</div>
                {s.count ? (
                  <span className="amt mt-0.5 block text-[15px] text-[var(--text-primary)]">
                    <AnimatedNumber value={s.value} format={(v) => String(Math.round(v))} />
                    <span className="amt-frac ml-1 text-[10px]">{i18n.t("个")}</span>
                  </span>
                ) : (
                  <Amount
                    value={s.value}
                    cny
                    tone={s.tone}
                    animate={!maskAmounts}
                    masked={maskAmounts}
                    className="mt-0.5 text-[15px]"
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      </header>

      {/* ── 左侧跨两行的大焦点：交互式资金流向 ── */}
      <div className="cockpit-focus min-h-0">
        <CapitalFlow topology={topology} />
      </div>

      {/* ── 右上：可拖拽预算控制台 ── */}
      <div className="cockpit-side-a min-h-0">
        <BudgetConsole
          key={period}
          lines={lines}
          inflow={topology.inflow}
          month={period}
          dailyActual={dailyActual}
        />
      </div>

      {/* ── 右下：净资产脉冲曲线 ── */}
      <div className="cockpit-side-b min-h-0">
        <NetWorthPulse points={points} />
      </div>

      {/* ── 全宽高密度账单流 ── */}
      <div className="cockpit-wide">
        <LedgerStream
          rows={ledger}
          month={period}
          categories={categories}
          accounts={accounts}
          settings={ledgerSettings}
          onQuickAdd={onQuickAdd}
          getRecord={(id) => records.find((r) => r.id === id)}
          onSplit={onSplit}
        />
      </div>
    </div>
  )
}
