import { i18n } from "@/i18n"
import { useState } from "react"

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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { AssetAccount, LedgerSettings } from "@/data/types"
import { cashAccounts } from "@/lib/cash-account"

const NONE = "__none__"

export function LedgerSettingsDialog({
  open,
  onOpenChange,
  accounts,
  settings,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  accounts: AssetAccount[]
  settings: LedgerSettings
  onSave: (next: LedgerSettings) => void
}) {
  const options = cashAccounts(accounts)
  const [pay, setPay] = useState(settings.defaultPayAccountId)
  const [receive, setReceive] = useState(settings.defaultReceiveAccountId)
  const [prevOpen, setPrevOpen] = useState(false)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setPay(settings.defaultPayAccountId)
      setReceive(settings.defaultReceiveAccountId)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{i18n.t("默认账户")}</DialogTitle>
          <DialogDescription>
            {i18n.t("新建流水时自动带上。可以留空，不影响已有账目。")}
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <FieldLabel>{i18n.t("日常付款账户")}</FieldLabel>
            <Select
              value={pay || NONE}
              onValueChange={(v) => setPay(v === NONE ? "" : v)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>{i18n.t("现金账户")}</SelectLabel>
                  <SelectItem value={NONE}>{i18n.t("未指定")}</SelectItem>
                  {options.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <FieldDescription>
              {i18n.t("餐饮、交通等日常流出默认从这里出。")}
            </FieldDescription>
          </Field>
          <Field>
            <FieldLabel>{i18n.t("日常收款账户")}</FieldLabel>
            <Select
              value={receive || NONE}
              onValueChange={(v) => setReceive(v === NONE ? "" : v)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>{i18n.t("现金账户")}</SelectLabel>
                  <SelectItem value={NONE}>{i18n.t("未指定")}</SelectItem>
                  {options.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
        </FieldGroup>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {i18n.t("取消")}
          </Button>
          <Button
            onClick={() => {
              onSave({
                defaultPayAccountId: pay,
                defaultReceiveAccountId: receive,
              })
              onOpenChange(false)
            }}
          >
            {i18n.t("保存")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
