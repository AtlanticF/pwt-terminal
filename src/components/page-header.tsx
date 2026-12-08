export interface PageHeaderProps {
  title: string
  description?: string
  actions?: React.ReactNode
  eyebrow?: string
}

/** 精密终端页头：模块编号眉标 + 紧凑无衬线标题 + 极细分割线 */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow = "MODULE / PERSONAL FINANCE",
}: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1.5">
        <div className="eyebrow flex items-center gap-2.5">
          <span className="inline-block h-px w-6 bg-[var(--text-muted)]" aria-hidden />
          {eyebrow}
        </div>
        <h1 className="text-[1.75rem] leading-none font-bold tracking-[-0.03em] text-[var(--text-primary)]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 max-w-[70ch] text-[12px] leading-relaxed text-[var(--text-secondary)]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  )
}
