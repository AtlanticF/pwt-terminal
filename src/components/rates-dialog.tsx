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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { currencies } from "@/data/types"
import {
  getExchangeRates,
  resetExchangeRates,
  saveExchangeRates,
} from "@/lib/rates"

export function RatesDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [rates, setRates] = useState<Record<string, string>>({})
  const [prevOpen, setPrevOpen] = useState(false)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      const current = getExchangeRates()
      const next: Record<string, string> = {}
      for (const code of currencies) next[code] = String(current[code] ?? 1)
      setRates(next)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{i18n.t("汇率")}</DialogTitle>
          <DialogDescription>
            {i18n.t("只影响之后新录入或导入时的折合人民币，已经扎账的金额不会改写。")}
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          {currencies
            .filter((code) => code !== "CNY")
            .map((code) => (
              <Field key={code}>
                <FieldLabel htmlFor={`rate-${code}`}>
                  {code} → CNY
                </FieldLabel>
                <Input
                  id={`rate-${code}`}
                  type="number"
                  inputMode="decimal"
                  value={rates[code] ?? ""}
                  onChange={(e) =>
                    setRates((prev) => ({ ...prev, [code]: e.target.value }))
                  }
                  className="tabular-nums"
                />
              </Field>
            ))}
        </FieldGroup>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              resetExchangeRates()
              onOpenChange(false)
            }}
          >
            {i18n.t("恢复默认")}
          </Button>
          <Button
            onClick={() => {
              const next: Record<string, number> = { CNY: 1 }
              for (const code of currencies) next[code] = Number(rates[code])
              saveExchangeRates(next)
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
