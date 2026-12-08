// 月度现金流分析 —— 前后端共享的数据结构与展示常量
// 结构定义的服务端实现见 server/analysis.mjs（字段名一一对应，改动需同步）

/** 必要性三档 */
export type NecessityLevel = "necessary" | "moderate" | "unnecessary"

/** 分析来源：ai = 大模型；mixed = 部分批次走规则补位；rule = 本地规则兜底 */
export type AnalysisEngine = "ai" | "mixed" | "rule"

export const NECESSITY_LEVELS: NecessityLevel[] = ["necessary", "moderate", "unnecessary"]

export const LEVEL_LABELS: Record<NecessityLevel, string> = {
  necessary: "必要",
  moderate: "中等必要",
  unnecessary: "非必要",
}

export const LEVEL_DESCRIPTIONS: Record<NecessityLevel, string> = {
  necessary: "不花就转不动的刚性支出：房租房贷、水电、通勤、医疗、还款、家庭必需",
  moderate: "可压缩可降档：外出就餐、打车、服饰、订阅会员、一般社交",
  unnecessary: "可以整笔砍掉：烟酒、游戏充值、彩票、冲动消费、非必要聚餐",
}

/** 图表配色，走 chart token，跟随主题 */
export const LEVEL_COLORS: Record<NecessityLevel, string> = {
  necessary: "var(--color-chart-1)",
  moderate: "var(--color-chart-4)",
  unnecessary: "var(--color-chart-5)",
}

export interface FlowClassification {
  id: string
  level: NecessityLevel
  reason: string
}

export interface CategoryBreakdown {
  category: string
  amount: number
  level: NecessityLevel
  share: number // 占当月流出的百分比
}

export interface MonthAnalysisTotals {
  inflow: number
  outflow: number
  net: number
  necessary: number
  moderate: number
  unnecessary: number
  /** 刚性现金 = 必要 + 中等必要 × 50% */
  rigidCash: number
  /** 可压缩空间 = 中等必要 × 50% + 非必要 */
  flexibleCash: number
  savingsRate: number
}

export interface MonthAnalysis {
  schemaVersion: number
  month: string // YYYY-MM
  generatedAt: string
  /** 数据指纹：分析之后流水有变动时提示重新分析 */
  signature: string
  engine: AnalysisEngine
  model: string
  /** 该月是否尚未结束（月中也能分析） */
  isPartialMonth: boolean
  progress: { passed: number; total: number; ratio: number }
  totals: MonthAnalysisTotals
  /** 最终健康分（AI 主观分与公式分各占一半） */
  score: number
  /** 纯公式分，便于对照 */
  scoreFormula: number
  scoreBreakdown: {
    savings: number
    structure: number
    coverage: number
    buffer: number
  }
  classifications: FlowClassification[]
  categories: CategoryBreakdown[]
  highlights: string[]
  risks: string[]
  actions: string[]
  summary: string
  projected: { outflow: number; net: number; note: string } | null
  comparison: {
    month: string
    inflowDelta: number
    outflowDelta: number
    netDelta: number
  } | null
  /** 降级 / 失败提示（如未配置 API Key、模型调用失败） */
  warning?: string
}

/** 后端返回的脱敏接入配置（不含明文 Key） */
/** SSE 推送的分析进度 */
export interface AnalysisProgress {
  phase: "prepare" | "classify" | "summary" | "done"
  done: number
  total: number
  message: string
  /** 0-1 */
  ratio: number
}

export const PHASE_LABELS: Record<AnalysisProgress["phase"], string> = {
  prepare: "准备数据",
  classify: "逐笔分级",
  summary: "生成诊断",
  done: "完成",
}

export interface AiConfig {
  configured: boolean
  hasKey: boolean
  /** 掩码后的 Key，如 sk-abc1****3x9z；未配置为空串 */
  keyHint: string
  baseUrl: string
  model: string
  /** ui = 界面保存；env = 环境变量 / server/.env；none = 未配置 */
  source: "ui" | "env" | "none"
  updatedAt: string
  timeoutMs: number
}

/** 连通性测试结果 */
export interface AiTestResult {
  ok: boolean
  endpoint: string
  model: string
  reply?: string
  containsHello?: boolean
  latencyMs?: number
  error?: string
}

/** 常用 OpenAI 兼容端点与模型，供表单快速填充 */
export const AI_PRESETS: {
  label: string
  baseUrl: string
  models: string[]
}[] = [
  {
    label: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    models: ["deepseek-chat", "deepseek-reasoner"],
  },
  {
    label: "月之暗面 Kimi",
    baseUrl: "https://api.moonshot.cn/v1",
    models: ["moonshot-v1-8k", "moonshot-v1-32k", "kimi-k2-0711-preview"],
  },
  {
    label: "阿里通义（兼容模式）",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    models: ["qwen-plus", "qwen-max", "qwen-turbo"],
  },
  {
    label: "智谱 GLM",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    models: ["glm-4-flash", "glm-4.6", "glm-4-plus"],
  },
  {
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    models: ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini"],
  },
  {
    label: "本地 Ollama",
    baseUrl: "http://127.0.0.1:11434/v1",
    models: ["qwen2.5:7b", "llama3.1:8b"],
  },
]

/** 健康分 → 评级文案 */
export function scoreGrade(score: number): { label: string; tone: "positive" | "warning" | "negative" } {
  if (score >= 75) return { label: "健康", tone: "positive" }
  if (score >= 50) return { label: "尚可", tone: "warning" }
  return { label: "承压", tone: "negative" }
}
