import { cn } from "@/lib/utils"

/**
 * PWT 品牌标 —— 精密终端方框内的几何「P」字标，右下角是绿色数据光标。
 * 全部走 DESIGN.md 锁定的 CSS Token，跟随明暗主题；不用硬编码色值。
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={cn("size-full", className)}
    >
      {/* 终端视口边框 */}
      <rect
        x="3"
        y="3"
        width="42"
        height="42"
        rx="5"
        stroke="var(--accent-brand)"
        strokeWidth="1.6"
      />
      {/* 几何 P：竖笔 + 顶横 + 圆弧碗 */}
      <path
        d="M15 36 V12 H27 C33 12 36 15 36 18.5 C36 22 33 25 27 25 H15"
        stroke="var(--accent-brand)"
        strokeWidth="3.4"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      {/* 数据光标：终端提示符 / 净流入绿 */}
      <rect
        x="31"
        y="30"
        width="7"
        height="7"
        fill="var(--finance-inflow)"
      />
    </svg>
  )
}
