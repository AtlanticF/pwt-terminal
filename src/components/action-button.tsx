import type { LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

export interface ActionButtonProps
  extends React.ComponentProps<typeof Button> {
  icon: LucideIcon
  /** 无障碍名称 + Tooltip 文案 */
  label: string
  /** 危险操作：hover / focus 时变红 */
  destructive?: boolean
}

/** 表格行内的图标按钮：统一尺寸、Tooltip 与危险态配色 */
export function ActionButton({
  icon: Icon,
  label,
  destructive = false,
  className,
  ...props
}: ActionButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          className={cn(
            "text-muted-foreground hover:text-foreground",
            destructive && "hover:text-destructive",
            className
          )}
          {...props}
        >
          <Icon aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

/** 横向排列的行内操作区 */
export function RowActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-0.5 whitespace-nowrap">
      {children}
    </div>
  )
}
