import { i18n } from "@/i18n"

import {
  Activity,
  FileCheck,
  HandCoins,
  Scale,
  HeartHandshake,
  LayoutDashboard,
  ShieldAlert,
  Wallet,
  type LucideIcon,
} from "lucide-react"

/**
 * 侧边栏导航的唯一数据源：
 * App 用它渲染视图，AppSidebar 用它渲染菜单，Breadcrumb 用它取标题。
 */
export type ViewKey =
  | "overview"
  | "risk"
  | "accounts"
  | "cashflow"
  | "ledger"
  | "reconcile"
  | "receivables"
  | "family"

export interface NavItem {
  value: ViewKey
  label: string
  icon: LucideIcon
  /** 图标折叠时显示的简短说明，用于 tooltip */
  hint: string
  /** 菜单项悬浮时显示「+」快捷新增 */
  quickAdd?: boolean
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "分析",
    items: [
      {
        value: "overview",
        label: "总览",
        icon: LayoutDashboard,
        hint: "资产、负债、净资产与现金流概览",
      },
      {
        value: "risk",
        label: "风险分析",
        icon: ShieldAlert,
        hint: "流动性分层、风险分层与集中度",
      },
    ],
  },
  {
    label: "记账",
    items: [
      {
        value: "accounts",
        label: "资产账户",
        icon: Wallet,
        hint: "扎账快照与账户收支",
        quickAdd: true,
      },
      {
        value: "cashflow",
        label: "现金流",
        icon: Activity,
        hint: "月度现金流入 / 流出明细",
      },
      {
        value: "ledger",
        label: "月度扎账",
        icon: FileCheck,
        hint: "按账户逐个登记期末余额快照",
      },
      {
        value: "reconcile",
        label: "对账",
        icon: Scale,
        hint: "环比净资产是否等于现金流加账户收支",
      },
    ],
  },
  {
    label: "债权与家庭",
    items: [
      {
        value: "receivables",
        label: "应收债权",
        icon: HandCoins,
        hint: "朋友欠款的账面原值与可回收评估",
      },
      {
        value: "family",
        label: "家庭风险",
        icon: HeartHandshake,
        hint: "家庭流出与家庭债务档案",
      },
    ],
  },
]

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items)

export function getNavItem(value: ViewKey): NavItem {
  const found = NAV_ITEMS.find((item) => item.value === value)
  return found ?? NAV_ITEMS[0]
}


/** 渲染时翻译导航文案，保证切换语言后立即生效。 */
export function localizedNavGroups(): NavGroup[] {
  return NAV_GROUPS.map((group) => ({
    ...group,
    label: i18n.t(group.label),
    items: group.items.map((item) => ({
      ...item,
      label: i18n.t(item.label),
      hint: i18n.t(item.hint),
    })),
  }))
}

export function localizedNavItem(value: ViewKey): NavItem {
  const item = getNavItem(value)
  return { ...item, label: i18n.t(item.label), hint: i18n.t(item.hint) }
}
