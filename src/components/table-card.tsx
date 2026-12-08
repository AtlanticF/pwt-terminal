import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export interface TableCardProps {
  title: string
  description?: ReactNode
  icon?: LucideIcon
  actions?: ReactNode
  /** 表格（或空状态）内容 */
  children: ReactNode
}

/** 列表页统一外壳：标题 + 描述 + 右上角操作区 */
export function TableCard({
  title,
  description,
  icon: Icon,
  actions,
  children,
}: TableCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {Icon ? (
            <Icon aria-hidden className="size-4 text-muted-foreground" />
          ) : null}
          <span>{title}</span>
        </CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
        {actions ? (
          <CardAction className="flex items-center gap-2">{actions}</CardAction>
        ) : null}
      </CardHeader>
      {children}
    </Card>
  )
}
