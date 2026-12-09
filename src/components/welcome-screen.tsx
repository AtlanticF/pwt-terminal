import { i18n } from "@/i18n"
import { useState } from "react"
import { ArrowRight, Database, LockKeyhole, ShieldCheck } from "lucide-react"

import { BrandMark } from "@/components/brand-mark"
import { Button } from "@/components/ui/button"
import { countDone, flowSteps, type OnboardingStep } from "@/lib/onboarding"

interface WelcomeScreenProps {
  steps: OnboardingStep[]
  onEnter: () => void
}

/**
 * 首次进入的欢迎页（land page）：讲清「数据在哪、四步怎么走」。
 * 右侧四步闭环可 hover，联动下方读数窗，让用户理解闭环而非读一段说明。
 */
export function WelcomeScreen({ steps, onEnter }: WelcomeScreenProps) {
  const loop = flowSteps(steps)
  const done = countDone(steps)
  const [active, setActive] = useState(0)
  const current = loop[active] ?? loop[0]

  return (
    <div className="bg-[var(--bg-canvas)] text-[var(--text-primary)] fixed inset-0 z-50 overflow-y-auto">
      {/* 极淡点阵底纹，DESIGN.md §4 允许的微质感 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(var(--border-active) 0.6px, transparent 0.6px)",
          backgroundSize: "22px 22px",
          maskImage: "linear-gradient(to bottom right, black, transparent 78%)",
        }}
      />

      <div className="relative mx-auto grid min-h-full max-w-6xl grid-cols-1 items-center gap-10 px-6 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-10 lg:py-16">
        {/* —— 左：品牌叙事 —— */}
        <section className="flex flex-col gap-8">
          <div className="flex items-center gap-3">
            <div className="border-[var(--border-active)] bg-[var(--bg-surface)] flex size-11 items-center justify-center border">
              <BrandMark className="size-7" />
            </div>
            <div className="grid leading-tight">
              <span className="text-[0.98rem] font-extrabold tracking-[-0.03em]">
                PWT<span className="text-[var(--finance-inflow)]">.</span>TERMINAL
              </span>
              <span className="eyebrow !text-[0.55rem] normal-case">
                PRIVATE WEALTH TERMINAL
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <span className="eyebrow text-[var(--finance-inflow)]">
              {i18n.t("LOCAL-FIRST / 本地优先")}</span>
            <h1 className="text-[clamp(2.1rem,5vw,3.4rem)] leading-[1.06] font-extrabold tracking-[-0.045em]">
              {i18n.t("把财务，")}<br />
              {i18n.t("装进一台")}<span className="text-[var(--finance-inflow)]">{i18n.t("终端")}</span>。
            </h1>
            <p className="text-[var(--text-secondary)] max-w-[54ch] text-sm leading-relaxed">
              {i18n.t("PWT 是一台本地运行的私人财富终端：资产、现金流、月度扎账与对账在同一套账里闭环。\n              数据只写进你这台机器的")}{" "}
              <code className="bg-[var(--bg-elevated)] border-[var(--border-subtle)] amt border px-1.5 py-0.5 text-[0.8em]">
                db.json
              </code>
              {i18n.t("，不上传、不联网、不需要账号。")}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={onEnter} className="gap-2 px-6">
              {i18n.t("进入终端")}<ArrowRight data-icon="inline-end" />
            </Button>
            <span className="text-[var(--text-muted)] amt text-[0.68rem]">
              {done}/{steps.length} {i18n.t("步已完成 · 随时可从侧栏继续")}</span>
          </div>

          <div className="rule-top flex flex-wrap gap-x-6 gap-y-2 pt-5 text-[0.68rem]">
            <span className="text-[var(--text-secondary)] inline-flex items-center gap-1.5">
              <LockKeyhole className="size-3.5 text-[var(--finance-inflow)]" aria-hidden />
              {i18n.t("数据仅在本地")}</span>
            <span className="text-[var(--text-secondary)] inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-[var(--finance-inflow)]" aria-hidden />
              {i18n.t("备份可一键导出")}</span>
            <span className="text-[var(--text-secondary)] inline-flex items-center gap-1.5">
              <Database className="size-3.5 text-[var(--finance-inflow)]" aria-hidden />
              {i18n.t("录入即时生效")}</span>
          </div>
        </section>

        {/* —— 右：四步闭环交互图 —— */}
        <section
          className="border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col border"
          aria-label={i18n.t("上手闭环")}
        >
          <header className="border-[var(--border-subtle)] flex items-baseline justify-between border-b px-5 py-4">
            <span className="eyebrow !text-[0.58rem]">THE CLOSED LOOP</span>
            <span className="text-[var(--text-muted)] amt text-[0.62rem]">01 — 04</span>
          </header>

          <ol className="flex flex-col px-5 py-3">
            {loop.map((step, index) => {
              const isActive = index === active
              return (
                <li key={step.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(index)}
                    onFocus={() => setActive(index)}
                    onClick={() => setActive(index)}
                    className={`group border-[var(--border-subtle)] flex w-full items-center gap-4 border-b py-4 text-left transition-colors last:border-b-0 ${
                      isActive ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span
                      className={`amt flex size-9 shrink-0 items-center justify-center border text-[0.72rem] transition-colors ${
                        isActive
                          ? "border-[var(--finance-inflow)] text-[var(--finance-inflow)]"
                          : step.done
                            ? "border-[var(--border-active)]"
                            : "border-[var(--border-subtle)]"
                      }`}
                    >
                      {step.done ? "✓" : String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="grid min-w-0 gap-0.5">
                      <span className="truncate text-sm font-semibold tracking-tight">
                        {i18n.t(step.label)}
                      </span>
                      <span className="text-[var(--text-muted)] truncate text-[0.7rem]">
                        {i18n.t(step.detail)}
                      </span>
                    </span>
                    <ArrowRight
                      aria-hidden
                      className={`ml-auto size-4 shrink-0 transition-all ${
                        isActive
                          ? "translate-x-0 text-[var(--finance-inflow)] opacity-100"
                          : "-translate-x-1 opacity-0"
                      }`}
                    />
                  </button>
                </li>
              )
            })}
          </ol>

          {/* 读数窗：hover 步骤联动说明 */}
          <div className="border-[var(--border-subtle)] bg-[var(--bg-elevated)] m-3 mt-0 border p-4">
            <div className="eyebrow mb-2 !text-[0.55rem]">
              READOUT / {String(active + 1).padStart(2, "0")}
            </div>
            <p className="text-[var(--text-secondary)] min-h-[2.5rem] text-[0.78rem] leading-relaxed">
              {current ? i18n.t(current.hint) : null}
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
