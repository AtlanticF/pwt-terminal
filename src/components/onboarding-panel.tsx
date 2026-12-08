import { Check, ChevronDown, Compass } from "lucide-react"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { countDone, type OnboardingStep } from "@/lib/onboarding"

interface OnboardingPanelProps {
  steps: OnboardingStep[]
  onNavigate: (view: OnboardingStep["view"]) => void
}

/**
 * 侧栏「上手进度」清单：默认展开，进度由真实数据派生。
 * 点任一步跳到对应模块；全部完成时收起为一行摘要。
 */
export function OnboardingPanel({ steps, onNavigate }: OnboardingPanelProps) {
  const done = countDone(steps)
  const total = steps.length
  const allDone = done === total

  return (
    <Collapsible
      defaultOpen={!allDone}
      className="group/onboarding px-2 pb-1"
    >
      <SidebarMenu>
        <SidebarMenuItem>
          <CollapsibleTrigger asChild>
            <SidebarMenuButton
              size="sm"
              tooltip={`上手进度 ${done}/${total}`}
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Compass aria-hidden />
              <span className="flex-1 truncate">上手进度</span>
              <span className="amt text-[0.62rem] opacity-70">{done}/{total}</span>
              <ChevronDown className="size-3.5 transition-transform duration-200 group-data-[state=open]/onboarding:rotate-180" />
            </SidebarMenuButton>
          </CollapsibleTrigger>
        </SidebarMenuItem>
      </SidebarMenu>

      <CollapsibleContent>
        <ul className="mb-1 ml-3.5 flex flex-col gap-0.5 border-l border-[var(--border-subtle)] pl-3 pt-0.5">
          {steps.map((step) => (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onNavigate(step.view)}
                title={step.hint}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex w-full items-center gap-2 rounded-sm px-1.5 py-1.5 text-left text-[0.72rem] transition-colors"
              >
                <span
                  className={`flex size-4 shrink-0 items-center justify-center border ${
                    step.done
                      ? "border-[var(--finance-inflow)] text-[var(--finance-inflow)]"
                      : "border-[var(--border-active)]"
                  }`}
                >
                  {step.done ? <Check className="size-3" aria-hidden /> : null}
                </span>
                <span className="truncate">{step.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  )
}
