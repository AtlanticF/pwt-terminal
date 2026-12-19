import { useI18n } from "@/i18n"
import { useState } from "react"
import { format } from "date-fns"
import { enUS, zhCN } from "date-fns/locale"
import { CalendarIcon } from "lucide-react"
import { enUS as enUSDayPicker, zhCN as zhCNDayPicker } from "react-day-picker/locale"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { todayDate } from "@/lib/datetime"

function parseDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return undefined
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(date.getTime()) ? undefined : date
}

function toDateValue(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

export function DatePicker({
  id,
  value,
  onChange,
  placeholder,
}: {
  id?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  const { locale, t } = useI18n()
  const [open, setOpen] = useState(false)
  const date = parseDate(value)
  const dfLocale = locale === "en" ? enUS : zhCN
  const dpLocale = locale === "en" ? enUSDayPicker : zhCNDayPicker
  const resolvedPlaceholder = placeholder ?? t("选择日期")

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          data-empty={!date}
          className="w-full justify-start text-left font-normal data-[empty=true]:text-muted-foreground"
        >
          <CalendarIcon data-icon="inline-start" />
          {date ? format(date, "PPP", { locale: dfLocale }) : resolvedPlaceholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={dpLocale}
          selected={date}
          defaultMonth={date}
          onSelect={(next) => {
            if (!next) return
            onChange(toDateValue(next))
            setOpen(false)
          }}
        />
        <div className="border-t p-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={() => {
              onChange(todayDate())
              setOpen(false)
            }}
          >
            {t("今天")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}