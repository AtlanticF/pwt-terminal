// 个人财务系统 - 数据类型与常量定义

export type RiskLevel = "低" | "中" | "高"
export type Liquidity = "高" | "中" | "低"

export interface AssetAccount {
  id: string
  name: string // 账户/资产名称
  category: string // 资产类别
  currency: string // 币种（支持虚拟货币）
  amount: number // 金额（原币种）
  cnyValue: number // 折合人民币
  risk: RiskLevel
  liquidity: Liquidity
  tags: string[]
  date: string // 录入/更新日期
  note: string // 备注
}

export interface LiabilityRecord {
  id: string
  name: string
  category: string
  currency: string
  amount: number
  cnyValue: number
  date: string
  note: string
}

// 扎账时单个账户的余额快照
export interface MonthlyCloseEntry {
  accountId: string // 对应 AssetAccount.id（账户删除后快照仍保留名称/类别）
  name: string // 账户名称快照
  category: string // 资产类别快照
  currency: string // 币种快照
  cnyValue: number // 扎账时折合人民币金额
}

export interface MonthlyCloseRecord {
  id: string
  month: string // 扎账月份，格式 YYYY-MM
  entries: MonthlyCloseEntry[] // 各账户当月余额快照（逐账户扎账）
  assets: number // 当月总资产（元）= entries 合计
  liabilities: number // 当月总负债（元）
  netAssets: number // 当月净资产（元）
  date: string // 扎账操作日期
  note: string
}

// —— 家庭风险附表 ——

export type FamilyPaymentKind = "代偿家庭债务" | "家庭日常支持"

export interface FamilyPayment {
  id: string
  month: string // 月份 YYYY-MM
  date: string // 实际支出日期
  kind: FamilyPaymentKind // 代偿家庭债务（形成家庭应收债权）/ 家庭日常支持
  amount: number // 流出金额（元）
  creditor: string // 债权人（如：某银行 / 网贷平台），仅代偿家庭债务时有意义
  note: string
}

// 家庭债务档案（不在本人名下，由本人代还；来源人/关系由用户自行填写）
export interface FamilyDebt {
  id: string
  sourcePerson: string // 债务来源人（这笔债务原本属于谁）
  relationship: string // 债务来源人与本人的亲属关系
  creditor: string // 债权人：某银行 / 某网贷 / 某人
  category: string // 银行贷款 / 消费金融 / 网贷 / 信用卡 / 民间借贷 / 其他
  principal: number // 初始债务本金（元）
  paid: number // 已偿还金额（元，截至登记时）
  monthlyPayment: number // 每月本人代还金额（元）
  startDate: string // 开始偿还日期 YYYY-MM-DD
  note: string
}

// 家庭应收债权的保守可回收率（默认 30% — 来源人收入不确定、长期摊销）
// 1.0 = 100% 能收回；0 = 全部泡汤
export const FAMILY_RECEIVABLE_RECOVERY_RATE = 0.3

// —— 朋友应收债权（其他应收款-朋友）——

export interface Repayment {
  id: string
  date: string // 回款日期
  amount: number // 回款金额
  note: string
}

export interface FriendReceivable {
  id: string
  name: string // 借款人
  date: string // 出借日期
  originalAmount: number // 账面原值（累计借出）
  recoverableEstimate: number // 可回收评估（保守估计能收回的金额）
  note: string
  repayments: Repayment[] // 零散回款记录（余额 = 原值 − 已回款）
}

// —— 现金流量（现金流入 / 流出） ——

export type CashFlowType = "inflow" | "outflow"

export interface CashFlowRecord {
  id: string
  date: string // 收支日期 YYYY-MM-DD
  month: string // 月份 YYYY-MM（由 date 派生，便于按月聚合筛选）
  type: CashFlowType // inflow 流入 / outflow 流出
  category: string // 分类（见下方 inflowCategories / outflowCategories）
  amount: number // 金额（元，CNY）
  note: string
  /**
   * 记录时间 YYYY-MM-DD HH:mm:ss（本地时区）——这笔流水被录入系统的时刻，
   * 和业务发生日期 date 是两回事。老数据由后端按 id 里的时间戳自动回填。
   */
  recordedAt: string
  /**
   * 资金账户（AssetAccount.id）。可空：老数据没有这个字段，表示未指定。
   * 只做标注，不改写对账等式，也不自动生成账户收支。
   */
  accountId?: string
}

/** 日常收付款的默认资金账户。空字符串 = 未设置，记账时账户可空。 */
export interface LedgerSettings {
  defaultPayAccountId: string
  defaultReceiveAccountId: string
}

export const DEFAULT_LEDGER_SETTINGS: LedgerSettings = {
  defaultPayAccountId: "",
  defaultReceiveAccountId: "",
}

/** 现金类账户才作为日常收付款账户；没有现金类时退回全部账户。 */
export const CASH_ACCOUNT_CATEGORY = "现金与存款"

// —— 资产账户收支（收入 / 支出 / 账户间转账）——
// 只做流水记录，不改写扎账快照。期末余额仍由月度扎账登记。

export type AccountTxnKind = "income" | "expense" | "transfer"

export interface AccountTxn {
  id: string
  date: string // YYYY-MM-DD
  month: string // YYYY-MM
  kind: AccountTxnKind
  /** 收入：入账账户；支出：出账账户；转账：转出账户 */
  accountId: string
  /** 转账的转入账户；收入 / 支出为空字符串 */
  counterAccountId: string
  amount: number // 元
  note: string
}

export const accountTxnKindLabel: Record<AccountTxnKind, string> = {
  income: "收入",
  expense: "支出",
  transfer: "转账",
}

// —— 月度对账 ——
// 等式：环比净资产 = 现金流净额 + 账户收支净额 + 自动估值变动 + 对账调整
// 转账不计入账户收支净额（左手倒右手，净资产不变）。
// 自动估值变动由投资账户扎账差额减去已记收支和转账得出；
// 不把剩余待确认差额填进估值来强行轧平。现金账户不计入估值。

export type ReconcileStatus = "open" | "matched" | "pending"
export type ReconcileReason = "" | "valuation" | "liability"

export interface ReconcileRecord {
  id: string
  month: string // 被对的扎账月 YYYY-MM
  status: ReconcileStatus // open 未结 / matched 已确认对齐 / pending 待查
  adjustment: number // 对账调整（元）。正数解释「多了」，负数解释「少了」
  reason: ReconcileReason // valuation 估值 / liability 负债 / 空
  note: string
}

// 内置默认分类（用户可在界面里自定义，自定义结果存在本地数据目录的 db.json）
export const inflowCategories = [
  "工资收入",
  "理财收益",
  "投资回报",
  "朋友回款",
  "其他收入",
]

export const outflowCategories = [
  "日常消费",
  "运动",
  "餐饮",
  "交通",
  "居住",
  "医疗",
  "家庭支出",
  "还款",
  "其他支出",
]

/** 后端返回的生效分类 */
export interface CashFlowCategories {
  inflow: string[]
  outflow: string[]
  /** 是否被自定义过（false = 当前就是内置默认） */
  customized: boolean
}

export const DEFAULT_CASH_FLOW_CATEGORIES: CashFlowCategories = {
  inflow: inflowCategories,
  outflow: outflowCategories,
  customized: false,
}

/**
 * 分类 → 本地规则引擎的必要性基线（与 server/analysis.mjs 的 CATEGORY_BASE_LEVEL 对应）。
 * 只用于界面提示：自定义分类不在表里，一律按"中等必要"。
 */
export const CATEGORY_BASE_LEVEL: Record<string, string> = {
  居住: "必要",
  医疗: "必要",
  还款: "必要",
  家庭支出: "必要",
  交通: "中等必要",
  餐饮: "中等必要",
  日常消费: "中等必要",
  运动: "中等必要",
  其他支出: "中等必要",
}

// 资产类别
export const categories = [
  "现金与存款",
  "基金",
  "股票",
  "加密货币",
  "房产",
  "债券",
  "其他",
]

// 支持的币种（含虚拟货币）
export const currencies = ["CNY", "USD", "HKD", "BTC", "ETH", "USDT"]

// 汇率（相对 CNY），用于录入时自动换算折合人民币
export const exchangeRates: Record<string, number> = {
  CNY: 1,
  USD: 7.25,
  HKD: 0.93,
  BTC: 287500,
  ETH: 11100,
  USDT: 7.25,
}

// 类别 → 图表颜色（与 shadcn chart 色板对齐）
export const categoryColors: Record<string, string> = {
  "现金与存款": "var(--color-chart-1)",
  基金: "var(--color-chart-2)",
  股票: "var(--color-chart-3)",
  加密货币: "var(--color-chart-4)",
  房产: "var(--color-chart-5)",
  债券: "var(--color-chart-3)",
  其他: "var(--color-chart-3)",
  应收债权: "var(--color-chart-5)",
}
