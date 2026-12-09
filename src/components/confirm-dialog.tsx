import { i18n } from "@/i18n"
import * as React from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export interface ConfirmOptions {
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  variant?: "default" | "destructive"
  onConfirm: () => void
}

/**
 * 用 AlertDialog 替代 window.confirm，风格与主题保持一致。
 *
 * 用法：
 * ```tsx
 * const { confirmDelete, confirmDialog } = useConfirm()
 * // JSX 末尾渲染 {confirmDialog}
 * ```
 */
export function useConfirm() {
  const [options, setOptions] = React.useState<ConfirmOptions | null>(null)

  const confirm = React.useCallback((next: ConfirmOptions) => {
    setOptions(next)
  }, [])

  const handleConfirm = React.useCallback(() => {
    const onConfirm = options?.onConfirm
    setOptions(null)
    onConfirm?.()
  }, [options])

  const confirmDialog = (
    <AlertDialog
      open={options !== null}
      onOpenChange={(open) => {
        if (!open) setOptions(null)
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{options?.title ?? ""}</AlertDialogTitle>
          {options?.description ? (
            <AlertDialogDescription>{options.description}</AlertDialogDescription>
          ) : null}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{options?.cancelText ?? i18n.t("取消")}</AlertDialogCancel>
          <AlertDialogAction
            variant={options?.variant ?? "default"}
            onClick={handleConfirm}
          >
            {options?.confirmText ?? i18n.t("确定")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )

  return { confirm, confirmDialog }
}
