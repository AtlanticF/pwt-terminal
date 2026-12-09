import { i18n } from "@/i18n"
import { Languages } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useI18n } from "@/i18n"

/** 顶栏语言切换：中文 ↔ English（持久化到 localStorage）。 */
export function LanguageToggle({ className }: { className?: string }) {
  const { locale, setLocale } = useI18n()
  const next = locale === "zh" ? "en" : "zh"

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={locale === "zh" ? "Switch to English" : i18n.t("切换到中文")}
          className={className}
          onClick={() => setLocale(next)}
        >
          <Languages aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{locale === "zh" ? "English" : i18n.t("中文")}</TooltipContent>
    </Tooltip>
  )
}
