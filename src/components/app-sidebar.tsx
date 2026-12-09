import { i18n } from "@/i18n"
import {
  ChevronDown,
  ChevronsUpDown,
  Database,
  Download,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Upload,
} from "lucide-react"
import { useTheme } from "next-themes"

import { BrandMark } from "@/components/brand-mark"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { localizedNavGroups, type ViewKey } from "@/config/navigation"
import { useLocalServerContext } from "@/hooks/useLocalServer"
import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"

export interface AppSidebarProps {
  view: ViewKey
  onViewChange: (view: ViewKey) => void
  /** 菜单项右侧的计数徽标，图标折叠时自动隐藏 */
  badges?: Partial<Record<ViewKey, number>>
  /** alert 用红色小标签，标识待处理（目前用于对账） */
  badgeTones?: Partial<Record<ViewKey, "alert">>
  /** 菜单项悬浮快捷操作（目前用于「资产账户」的 + 录入） */
  onQuickAdd?: (view: ViewKey) => void
  onImport?: () => void
  onExport?: () => void
  /** 重播三步浮层引导 */
  onReopenWelcome?: () => void
}

export function AppSidebar({
  view,
  onViewChange,
  badges,
  badgeTones,
  onQuickAdd,
  onImport,
  onExport,
  onReopenWelcome,
}: AppSidebarProps) {
  const { isMobile, setOpenMobile } = useSidebar()
  const { dataDir } = useLocalServerContext()
  // 移动端是抽屉式侧栏：选中导航后应自动收起，避免遮挡页面内容。
  function handleSelect(view: ViewKey) {
    onViewChange(view)
    if (isMobile) setOpenMobile(false)
  }

  return (
    <Sidebar collapsible="icon" variant="inset">
      {/* —— 品牌区：终端字标 + 极细边框徽记 —— */}
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" className="h-14 gap-3">
              <div className="border-[var(--border-active)] bg-[var(--bg-elevated)] flex aspect-square size-9 items-center justify-center border p-1.5">
                <BrandMark aria-hidden className="size-full" />
              </div>
              <div className="grid flex-1 text-left leading-tight">
                <span className="truncate text-[0.95rem] font-extrabold tracking-[-0.03em] text-[var(--text-primary)]">
                  PWT<span className="text-[var(--finance-inflow)]">.</span>TERMINAL
                </span>
                <span className="amt truncate text-[0.56rem] tracking-[0.14em] text-[var(--text-muted)]">
                  PRIVATE WEALTH TERMINAL
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      {/* —— 导航区：可折叠分组 + 菜单项（徽标 / 快捷操作）—— */}
      <SidebarContent>
        {localizedNavGroups().map((group) => (
          <Collapsible
            key={group.label}
            defaultOpen
            className="group/collapsible"
          >
            <SidebarGroup>
              <SidebarGroupLabel asChild>
                <CollapsibleTrigger className="tracking-[0.16em] text-[0.62rem] font-semibold uppercase opacity-70">
                  {group.label}
                  <ChevronDown className="ml-auto size-3.5 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180" />
                </CollapsibleTrigger>
              </SidebarGroupLabel>
              <CollapsibleContent>
                <SidebarGroupContent>
                  {/* 菜单项之间留白，避免 active 与 hover 两个高亮块首尾相连 */}
                  <SidebarMenu className="gap-1.5 py-0.5">
                    {group.items.map((item) => {
                      const badge = badges?.[item.value]
                      const alert = badgeTones?.[item.value] === "alert" && Boolean(badge)
                      return (
                        <SidebarMenuItem key={item.value}>
                          <SidebarMenuButton
                            isActive={view === item.value}
                            tooltip={item.hint}
                            data-tour={item.value === "ledger" ? "nav-ledger" : undefined}
                            onClick={() => handleSelect(item.value)}
                          >
                            <item.icon aria-hidden />
                            <span className="truncate">{item.label}</span>
                            {item.quickAdd && onQuickAdd ? (
                              <span
                                role="button"
                                tabIndex={0}
                                aria-label={i18n.t("新增") + item.label}
                                title={i18n.t("新增") + item.label}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  onQuickAdd(item.value)
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault()
                                    e.stopPropagation()
                                    onQuickAdd(item.value)
                                  }
                                }}
                                className={cn(
                                  "focus-ring -mr-1 ml-0.5 inline-flex size-5 shrink-0 items-center justify-center text-[var(--text-muted)] transition-opacity",
                                  "hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]",
                                  "group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 md:opacity-0 group-data-[collapsible=icon]:hidden"
                                )}
                              >
                                <Plus className="size-3.5" aria-hidden />
                              </span>
                            ) : null}
                          </SidebarMenuButton>
                          {badge ? (
                            <SidebarMenuBadge
                              className={
                                alert
                                  ? "bg-destructive text-white group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:right-0 group-data-[collapsible=icon]:top-0 group-data-[collapsible=icon]:size-2 group-data-[collapsible=icon]:min-w-2 group-data-[collapsible=icon]:overflow-hidden group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:text-[0px]"
                                  : undefined
                              }
                              title={alert ? `${i18n.t("有")} ${badge} ${i18n.t("项对账待处理")}` : undefined}
                              aria-label={alert ? `${i18n.t("有")} ${badge} ${i18n.t("项对账待处理")}` : undefined}
                            >
                              {badge}
                            </SidebarMenuBadge>
                          ) : null}
                        </SidebarMenuItem>
                      )
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        ))}
      </SidebarContent>

      {/* —— 底部区：官方 nav-user 组合（数据状态 + 快捷菜单）—— */}
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="group data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <div className="bg-sidebar-border text-sidebar-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                    <Database aria-hidden className="size-4" />
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{i18n.t("本地数据")}</span>
                    <span className="text-muted-foreground truncate text-xs" title={dataDir}>
                      {dataDir || "~/.pwt-terminal"}
                    </span>
                  </div>
                  <ChevronsUpDown
                    aria-hidden
                    className="ml-auto size-4 transition-transform duration-200 group-data-[state=open]:rotate-180"
                  />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                align="start"
                className="footer-menu-content w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
              >
                <DropdownMenuLabel className="text-muted-foreground p-0 font-normal">
                  <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <Database aria-hidden className="size-4" />
                    <div className="grid flex-1 leading-tight">
                      <span className="truncate font-medium">{i18n.t("本地数据")}</span>
                      <span className="text-muted-foreground text-xs break-all">
                        {dataDir ? `${dataDir}/db.json` : "~/.pwt-terminal/db.json"}</span>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem className="footer-menu-item" onSelect={onImport}>
                    <Upload aria-hidden />
                    {i18n.t("导入账单")}</DropdownMenuItem>
                  <DropdownMenuItem className="footer-menu-item" onSelect={onExport}>
                    <Download aria-hidden />
                    {i18n.t("导出备份")}</DropdownMenuItem>
                  {onReopenWelcome ? (
                    <DropdownMenuItem className="footer-menu-item" onSelect={onReopenWelcome}>
                      <RotateCcw aria-hidden />
                      {i18n.t("重新查看引导")}</DropdownMenuItem>
                  ) : null}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <LanguageMenuItems />
                <ThemeMenuItems />
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  )
}

/** 底部菜单里的语言切换（与顶栏按钮同源） */
function LanguageMenuItems() {
  const { locale, setLocale } = useI18n()

  return (
    <DropdownMenuGroup>
      <DropdownMenuItem className="footer-menu-item" onSelect={() => setLocale("zh")}>
        {i18n.t("中文")}{locale === "zh" ? <span className="ml-auto text-xs">{i18n.t("当前")}</span> : null}
      </DropdownMenuItem>
      <DropdownMenuItem className="footer-menu-item" onSelect={() => setLocale("en")}>
        English
        {locale === "en" ? <span className="ml-auto text-xs">{i18n.t("当前")}</span> : null}
      </DropdownMenuItem>
    </DropdownMenuGroup>
  )
}

/** 底部菜单里的外观切换（跟随 next-themes，与顶部按钮同源） */
function ThemeMenuItems() {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme !== "light"

  return (
    <DropdownMenuGroup>
      <DropdownMenuItem className="footer-menu-item" onSelect={() => setTheme("light")}>
        <Sun aria-hidden />
        {i18n.t("浅色主题")}{!isDark ? <span className="ml-auto text-xs">{i18n.t("当前")}</span> : null}
      </DropdownMenuItem>
      <DropdownMenuItem className="footer-menu-item" onSelect={() => setTheme("dark")}>
        <Moon aria-hidden />
        {i18n.t("深色主题")}{isDark ? <span className="ml-auto text-xs">{i18n.t("当前")}</span> : null}
      </DropdownMenuItem>
    </DropdownMenuGroup>
  )
}
