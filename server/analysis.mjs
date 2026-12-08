// 月度现金流分析引擎（服务端）
// ------------------------------------------------------------
// 设计原则：
// 1) AI 只做「定性判断」——每笔流出的必要性分级 + 一句话理由 + 月度叙事（发现/风险/建议）。
// 2) 所有数字（合计、占比、健康分、外推）一律由本文件的确定性公式计算，避免模型算错账。
// 3) 没有配置 AI_API_KEY 时，自动降级为本地规则引擎，返回完全相同的标准结构。
//
// 与前端共享的结构定义见 src/data/analysis.ts（字段一一对应）。

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { request as httpRequest } from "node:http"
import { request as httpsRequest } from "node:https"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = dirname(fileURLToPath(import.meta.url))

export const ANALYSIS_SCHEMA_VERSION = 1

/** 必要性三档（顺序 = 优先级由刚性到弹性） */
export const NECESSITY_LEVELS = ["necessary", "moderate", "unnecessary"]

export const LEVEL_LABELS = {
  necessary: "必要",
  moderate: "中等必要",
  unnecessary: "非必要",
}

/** AI 返回体的标准结构（schema）——prompt 与校验都以此为准 */
export const AI_OUTPUT_SCHEMA_HINT = `{
  "summary": "string, 80-180 字，对本月现金流的一句话到一段式总结",
  "score": "number, 0-100，你对该月财务健康度的主观打分",
  "highlights": ["string, 3-5 条，本月值得肯定的事实或结构性发现，每条 ≤40 字"],
  "risks": ["string, 2-4 条，本月暴露的风险或趋势隐患，每条 ≤40 字"],
  "actions": ["string, 3-5 条，下月可执行的具体动作（含金额或频次），每条 ≤40 字"]
}`

// —— 规则兜底引擎：关键词 + 分类基线 ——

const UNNECESSARY_KEYWORDS = [
  "游戏",
  "充值",
  "皮肤",
  "烟",
  "酒",
  "彩票",
  "盲盒",
  "手办",
  "打赏",
  "直播",
  "奢侈",
  "包包",
  "首饰",
  "冲动",
  "请客",
  "聚餐",
  "酒吧",
  "ktv",
  "夜宵",
  "演唱会",
]

const NECESSARY_KEYWORDS = [
  "房租",
  "房贷",
  "水费",
  "电费",
  "燃气",
  "物业",
  "取暖",
  "宽带",
  "话费",
  "医保",
  "医疗",
  "药",
  "看病",
  "医院",
  "体检",
  "还款",
  "贷款",
  "利息",
  "学费",
  "保险",
  "社保",
  "公积金",
  "赡养",
  "抚养",
  "生活费",
  "父母",
  "母亲",
  "父亲",
  "家用",
  "通勤",
  "地铁",
  "公交",
]

const MODERATE_KEYWORDS = [
  "外卖",
  "餐饮",
  "吃饭",
  "打车",
  "加油",
  "日用",
  "服饰",
  "衣服",
  "鞋",
  "理发",
  "会员",
  "订阅",
  "学习",
  "书籍",
  "培训",
]

// 分类基线：备注没有给出信号时按分类判档
const CATEGORY_BASE_LEVEL = {
  居住: "necessary",
  医疗: "necessary",
  还款: "necessary",
  家庭支出: "necessary",
  交通: "moderate",
  餐饮: "moderate",
  日常消费: "moderate",
  运动: "moderate",
  其他支出: "moderate",
}

function hitKeyword(text, keywords) {
  return keywords.some((k) => text.includes(k))
}

/** 本地规则判定单笔流出（无 AI 时的兜底，也是 AI 未覆盖记录时的补位） */
export function classifyOne(record) {
  const text = `${record.category ?? ""} ${record.note ?? ""}`.toLowerCase()
  if (hitKeyword(text, UNNECESSARY_KEYWORDS)) {
    return { level: "unnecessary", reason: "备注命中享乐/冲动型关键词" }
  }
  if (hitKeyword(text, NECESSARY_KEYWORDS)) {
    return { level: "necessary", reason: "备注命中刚性支出关键词" }
  }
  if (hitKeyword(text, MODERATE_KEYWORDS)) {
    return { level: "moderate", reason: "备注命中可压缩型消费关键词" }
  }
  const base = CATEGORY_BASE_LEVEL[record.category] ?? "moderate"
  return {
    level: base,
    reason: base === "necessary" ? "分类属于刚性支出" : "分类属于可压缩支出",
  }
}

export function classifyByRules(records) {
  return records.map((r) => ({ id: r.id, ...classifyOne(r) }))
}

// —— 数值计算（与 AI 无关，完全确定性）——

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100
}

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n))
}

export function daysInMonth(month) {
  const [y, m] = month.split("-").map(Number)
  if (!y || !m) return 30
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

/** 当月进度：已过天数 / 当月总天数（0-1） */
export function monthProgress(month, now = new Date()) {
  const current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  const total = daysInMonth(month)
  if (month > current) return { isPartial: true, passed: 0, total, ratio: 0 }
  if (month < current) return { isPartial: false, passed: total, total, ratio: 1 }
  const passed = now.getDate()
  return { isPartial: true, passed, total, ratio: passed / total }
}

/**
 * 健康分（0-100）四个维度：
 * - 结余率 30 分：净现金流 / 流入，30% 结余率拿满
 * - 支出结构 30 分：非必要支出占流出比例，≥25% 得 0 分
 * - 收入覆盖 20 分：流出超出流入的程度
 * - 弹性缓冲 20 分：可压缩空间相对刚性支出的倍数
 */
export function computeScore({ inflow, outflow, necessary, moderate, unnecessary }) {
  const net = inflow - outflow
  const savingsRate = inflow > 0 ? (net / inflow) * 100 : net >= 0 ? 15 : -100
  const scoreSavings = clamp((savingsRate / 30) * 30, 0, 30)

  const unnecessaryRatio = outflow > 0 ? (unnecessary / outflow) * 100 : 0
  const scoreStructure = outflow > 0 ? 30 * (1 - clamp(unnecessaryRatio / 25, 0, 1)) : 15

  const scoreCoverage =
    outflow <= inflow
      ? 20
      : 20 * clamp(1 - (outflow - inflow) / Math.max(inflow, 1), 0, 1)

  const flexible = moderate * 0.5 + unnecessary
  const rigid = necessary + moderate * 0.5
  const scoreBuffer = 20 * clamp(flexible / Math.max(rigid, 1), 0, 1)

  const raw = scoreSavings + scoreStructure + scoreCoverage + scoreBuffer
  return {
    score: Math.round(clamp(raw, 0, 100)),
    breakdown: {
      savings: round2(scoreSavings),
      structure: round2(scoreStructure),
      coverage: round2(scoreCoverage),
      buffer: round2(scoreBuffer),
    },
    savingsRate: round2(savingsRate),
  }
}

/**
 * 组装最终返回给前端的标准结构。
 * @param {object} args
 * @param {string} args.month YYYY-MM
 * @param {Array} args.records 当月全部现金流记录
 * @param {Array} args.classifications [{ id, level, reason }]
 * @param {object} args.narrative { summary, highlights, risks, actions, aiScore }
 * @param {"ai"|"rule"} args.engine
 * @param {string} [args.model]
 * @param {Array} [args.previous] 前几个月的 { month, inflow, outflow, net }
 */
export function buildMonthAnalysis({
  month,
  records,
  classifications,
  narrative,
  engine,
  model,
  previous = [],
}) {
  const levelMap = new Map(classifications.map((c) => [c.id, c]))
  const progress = monthProgress(month)

  let inflow = 0
  let outflow = 0
  const buckets = { necessary: 0, moderate: 0, unnecessary: 0 }
  const categoryMap = new Map()

  for (const r of records) {
    const amount = Number(r.amount) || 0
    if (r.type === "outflow") {
      outflow += amount
      const level =
        levelMap.get(r.id)?.level ?? classifyOne(r).level
      if (NECESSITY_LEVELS.includes(level)) buckets[level] += amount
      const prev = categoryMap.get(r.category) ?? {
        category: r.category || "未分类",
        amount: 0,
        levels: { necessary: 0, moderate: 0, unnecessary: 0 },
      }
      prev.amount += amount
      if (NECESSITY_LEVELS.includes(level)) prev.levels[level] += amount
      categoryMap.set(r.category, prev)
    } else {
      inflow += amount
    }
  }

  const net = inflow - outflow
  const { score: formulaScore, breakdown, savingsRate } = computeScore({
    inflow,
    outflow,
    necessary: buckets.necessary,
    moderate: buckets.moderate,
    unnecessary: buckets.unnecessary,
  })

  // AI 主观分与公式分各占一半，避免模型随意打分
  const aiScore = Number.isFinite(Number(narrative?.aiScore))
    ? clamp(Number(narrative.aiScore), 0, 100)
    : null
  const score = aiScore === null ? formulaScore : Math.round((formulaScore + aiScore) / 2)

  const categories = Array.from(categoryMap.values())
    .map((c) => {
      const dominant = NECESSITY_LEVELS.reduce(
        (best, lv) => (c.levels[lv] > c.levels[best] ? lv : best),
        "moderate"
      )
      return {
        category: c.category,
        amount: round2(c.amount),
        level: dominant,
        share: outflow > 0 ? round2((c.amount / outflow) * 100) : 0,
      }
    })
    .sort((a, b) => b.amount - a.amount)

  const flexibleCash = round2(buckets.moderate * 0.5 + buckets.unnecessary)
  const rigidCash = round2(buckets.necessary + buckets.moderate * 0.5)

  let projected = null
  if (progress.isPartial && progress.ratio >= 0.15) {
    const projectedOutflow = round2(outflow / progress.ratio)
    const projectedNet = round2(inflow - projectedOutflow)
    projected = {
      outflow: projectedOutflow,
      net: projectedNet,
      note: `按已过 ${progress.passed}/${progress.total} 天的节奏外推，全月流出约 ¥${projectedOutflow.toLocaleString(
        "zh-CN",
        { minimumFractionDigits: 2, maximumFractionDigits: 2 }
      )}`,
    }
  }

  // 取最近一个早于本月的月份做环比
  const prevMonth =
    previous
      .filter((p) => p.month < month)
      .sort((a, b) => (a.month < b.month ? 1 : -1))[0] ?? null
  const comparison = prevMonth
    ? {
        month: prevMonth.month,
        inflowDelta: round2(inflow - prevMonth.inflow),
        outflowDelta: round2(outflow - prevMonth.outflow),
        netDelta: round2(net - prevMonth.net),
      }
    : null

  const summary =
    typeof narrative?.summary === "string" ? narrative.summary.trim() : ""
  const highlights = sanitizeList(narrative?.highlights, 5)
  const risks = sanitizeList(narrative?.risks, 4)
  const actions = sanitizeList(narrative?.actions, 5)

  return {
    schemaVersion: ANALYSIS_SCHEMA_VERSION,
    month,
    generatedAt: new Date().toISOString(),
    // 数据指纹：用于前端判断"分析之后又改过流水，需要重新分析"
    signature: `${records.length}:${round2(inflow)}:${round2(outflow)}`,
    engine,
    model: model ?? "",
    isPartialMonth: progress.isPartial,
    progress: {
      passed: progress.passed,
      total: progress.total,
      ratio: round2(progress.ratio),
    },
    totals: {
      inflow: round2(inflow),
      outflow: round2(outflow),
      net: round2(net),
      necessary: round2(buckets.necessary),
      moderate: round2(buckets.moderate),
      unnecessary: round2(buckets.unnecessary),
      rigidCash,
      flexibleCash,
      savingsRate,
    },
    score,
    scoreFormula: formulaScore,
    scoreBreakdown: breakdown,
    classifications: records
      .filter((r) => r.type === "outflow")
      .map((r) => {
        const c = levelMap.get(r.id)
        const fallback = classifyOne(r)
        return {
          id: r.id,
          level: NECESSITY_LEVELS.includes(c?.level) ? c.level : fallback.level,
          reason: c?.reason || fallback.reason,
        }
      }),
    categories,
    // 模型没给到（或走了规则引擎）时用确定性文案补齐
    ...withFallback(
      { summary, highlights, risks, actions },
      ruleNarrative({
        month,
        totals: {
          inflow,
          outflow,
          net,
          necessary: buckets.necessary,
          moderate: buckets.moderate,
          unnecessary: buckets.unnecessary,
          flexibleCash,
          savingsRate,
        },
        categories,
        progress,
        projected,
        comparison,
      })
    ),
    projected,
    comparison,
  }
}

/** 逐字段兜底：模型给了就用模型的，没给就用规则的 */
function withFallback(narrative, fallback) {
  const summary = narrative.summary || fallback.summary
  return {
    summary,
    highlights: narrative.highlights.length ? narrative.highlights : fallback.highlights,
    risks: narrative.risks.length ? narrative.risks : fallback.risks,
    actions: narrative.actions.length ? narrative.actions : fallback.actions,
  }
}

function sanitizeList(value, max) {
  if (!Array.isArray(value)) return []
  return value
    .filter((x) => typeof x === "string" && x.trim())
    .slice(0, max)
    .map((x) => x.trim())
}

/**
 * 规则引擎的叙事兜底：用确定性公式拼出可读的中文结论，
 * 保证没有 AI / AI 失败时，前端依然拿到完整的诊断文案。
 */
function ruleNarrative({ month, totals, categories, progress, projected, comparison }) {
  const { inflow, outflow, net, necessary, moderate, unnecessary, savingsRate } = totals
  const pct = (part) => (outflow > 0 ? Math.round((part / outflow) * 100) : 0)
  const [y, m] = month.split("-")
  const label = `${y} 年 ${Number(m)} 月`
  const remainDays = Math.max(0, progress.total - progress.passed)

  const summary =
    `${label}${progress.isPartial ? "至今" : ""}流入 ¥${fmt(inflow)}、流出 ¥${fmt(
      outflow
    )}，净额 ¥${fmt(net)}（结余率 ${savingsRate.toFixed(1)}%）。` +
    `流出中必要 ¥${fmt(necessary)}（${pct(necessary)}%）、中等必要 ¥${fmt(
      moderate
    )}（${pct(moderate)}%）、非必要 ¥${fmt(unnecessary)}（${pct(unnecessary)}%），` +
    `可压缩空间约 ¥${fmt(totals.flexibleCash)}。` +
    (progress.isPartial && projected
      ? `该月还剩 ${remainDays} 天，按当前节奏全月流出约 ¥${fmt(projected.outflow)}。`
      : "")

  const highlights = []
  if (categories[0]) {
    highlights.push(
      `${categories[0].category}是本月最大支出，¥${fmt(
        categories[0].amount
      )}，占流出的 ${categories[0].share}%`
    )
  }
  if (unnecessary === 0) {
    highlights.push("本月没有明显可一次性砍掉的非必要支出，支出以刚性为主")
  }
  if (net > 0) {
    highlights.push(`本月实现结余 ¥${fmt(net)}，结余率 ${savingsRate.toFixed(1)}%`)
  }
  if (comparison) {
    const d = comparison.outflowDelta
    highlights.push(
      `较 ${comparison.month} 流出${d >= 0 ? "增加" : "减少"} ¥${fmt(Math.abs(d))}`
    )
  }

  const risks = []
  if (net < 0) {
    risks.push(
      `本月入不敷出 ¥${fmt(Math.abs(net))}，缺口相当于流入的 ${Math.round(
        (Math.abs(net) / Math.max(inflow, 1)) * 100
      )}%`
    )
  }
  if (pct(necessary) >= 70) {
    risks.push(`刚性支出占流出 ${pct(necessary)}%，可腾挪空间有限，抗风险能力偏弱`)
  }
  if (pct(unnecessary) >= 10) {
    risks.push(`非必要支出 ¥${fmt(unnecessary)}（${pct(unnecessary)}%），是最直接的压缩点`)
  }
  if (progress.isPartial) {
    risks.push(
      `该月尚未结束，剩 ${remainDays} 天，流出仍会继续累积，当前结论为阶段性快照`
    )
  }
  if (inflow === 0) {
    risks.push("本月没有任何现金流入记录，需确认收入是否已全部登记")
  }

  const actions = []
  if (unnecessary > 0) {
    actions.push(`优先暂停非必要支出，本月可直接省下 ¥${fmt(unnecessary)}`)
  }
  const topModerate = categories.find((c) => c.level === "moderate")
  if (topModerate && topModerate.amount > 0) {
    actions.push(
      `把「${topModerate.category}」降档 20%，预计每月省 ¥${fmt(topModerate.amount * 0.2)}`
    )
  }
  if (net < 0) {
    actions.push(
      `本月缺口 ¥${fmt(
        Math.abs(net)
      )}，可从可压缩空间 ¥${fmt(totals.flexibleCash)} 中补齐，或把大额非刚性支出推迟到下月`
    )
  }
  actions.push(`可压缩空间约 ¥${fmt(totals.flexibleCash)}，建议优先用于建立应急缓冲`)
  if (progress.isPartial && projected && projected.net < net) {
    actions.push(
      `按当前节奏外推全月净额 ¥${fmt(projected.net)}，需在剩余 ${remainDays} 天内主动节流`
    )
  }

  return { summary, highlights: highlights.slice(0, 5), risks: risks.slice(0, 4), actions: actions.slice(0, 5) }
}

// —— Prompt 构建 ——

export const SYSTEM_PROMPT = `你是一名严谨的个人财务分析师，服务于一个负债中、需要严格控支出的中国家庭。
你的唯一任务：根据一批现金流出流水（含分类与备注），把每一笔按必要性分级。

分级标准（务必一致）：
- necessary（必要）：不花就无法正常运转的刚性支出。房租/房贷/水电燃气/物业、基础伙食与日用、通勤交通、医疗与药品、债务还款与利息、赡养与家庭必需支持、学费与保险。
- moderate（中等必要）：能提升生活质量但可压缩、可降档的支出。外出就餐与外卖（高频则降档）、打车、服饰、订阅会员、一般社交、学习培训。
- unnecessary（非必要）：完全可以砍掉、且不影响正常运转的支出。烟酒、游戏充值与虚拟物品、彩票、盲盒手办、直播打赏、奢侈品、冲动购物、非必要聚餐请客、娱乐消费。

判定规则：
1. 优先采信"备注"里的语义（备注是用户自己写的动机），分类只作为兜底信号。
2. 同一分类里的不同笔可以判成不同档位，例如同样是"餐饮"，备注"公司楼下午饭"是 necessary，"周末火锅聚餐"是 moderate，"深夜冲动下单"是 unnecessary。
3. 备注缺失或看不出动机时，按分类基线判：居住/医疗/还款/家庭支出 → necessary；交通/餐饮/日常消费/其他支出 → moderate。
4. 不要修改任何金额，不要新增或遗漏记录，id 必须与输入完全一致。

输出要求（重要：为了速度，用极简的纯文本行格式，不要 JSON）：
- 每一笔输出一行，格式严格为：id|level|reason
  例如：CF-1790305949048-74|necessary|备注写明还款
- level 只能是 necessary / moderate / unnecessary 这三个英文词之一。
- reason 简体中文，≤12 字，优先引用备注；可省略，但不能出现 "|" 字符。
- 不要输出标题、序号、解释、总结、代码块围栏，也不要输出任何 JSON。
- 必须为输入的每一笔流出都给出一行，不能少也不能多。`

// 单批分级的输入：只带必要字段，日期缩到 MM-DD 省 token
export function buildClassifyPrompt({ month, batch, index, total, progress }) {
  const lines = batch
    .map(
      (r) =>
        `- id=${r.id} | ${String(r.date || "").slice(5)} | ${r.category} | ¥${fmt(
          Number(r.amount) || 0
        )} | 备注：${(r.note || "").trim() || "（无）"}`
    )
    .join("\n")

  return `【分析月份】${month}（${
    progress.isPartial ? `进行中，已过 ${progress.passed}/${progress.total} 天` : "已结束"
  }）
【本批任务】第 ${index}/${total} 批，共 ${batch.length} 笔流出，请逐笔分级

【现金流出明细】
${lines}

请按系统提示输出 JSON，classifications 必须正好 ${batch.length} 条。`
}

// 月度叙事：输入是聚合后的数据，输出短，单独一次调用
export const SUMMARY_SYSTEM_PROMPT = `你是严谨的个人财务分析师，服务一个负债中、需要严格控支出的中国家庭。
你会拿到某个月的汇总数据（收入、支出结构、必要性拆分、分类合计、大额明细、上月参照），
请给出该月诊断。不要复述数字表格，要讲清楚"这说明什么、该怎么做"。

输出要求：
- 只输出 JSON，不要 Markdown 代码围栏，不要解释性文字。
- 结构：${AI_OUTPUT_SCHEMA_HINT}
- summary 80-180 字；highlights 3-5 条、risks 2-4 条、actions 3-5 条，每条 ≤40 字。
- 全部简体中文，必须结合给定数字说话，禁止"建议合理消费"这类空话。
- 若当月尚未结束，必须在 summary 或 risks 中点明这是进行中的月份，并给出按当前节奏的外推判断。`

export function buildSummaryPrompt({
  month,
  progress,
  totals,
  categories,
  top,
  previous,
  projected,
}) {
  const pct = (part) =>
    totals.outflow > 0 ? ((part / totals.outflow) * 100).toFixed(1) : "0.0"

  const categoryLines = categories
    .slice(0, 12)
    .map((c) => `- ${c.category}：¥${fmt(c.amount)}（占流出 ${c.share}%，主导档位 ${LEVEL_LABELS[c.level]}）`)
    .join("\n")

  const topLines = top
    .map(
      (r) =>
        `- ${String(r.date || "").slice(5)} ${r.category} ¥${fmt(r.amount)} [${
          LEVEL_LABELS[r.level] ?? "—"
        }] 备注：${(r.note || "").trim() || "（无）"}`
    )
    .join("\n")

  const prevBlock = previous.length
    ? `\n【上月参照】${previous
        .map(
          (p) =>
            `${p.month}：流入 ¥${fmt(p.inflow)} / 流出 ¥${fmt(p.outflow)} / 净 ¥${fmt(p.net)}`
        )
        .join("；")}`
    : ""

  return `【月份】${month}（${
    progress.isPartial ? `进行中，已过 ${progress.passed}/${progress.total} 天` : "已结束"
  }）
【合计】流入 ¥${fmt(totals.inflow)} / 流出 ¥${fmt(totals.outflow)} / 净 ¥${fmt(
    totals.net
  )}，结余率 ${totals.savingsRate.toFixed(1)}%
【必要性拆分】必要 ¥${fmt(totals.necessary)}（${pct(
    totals.necessary
  )}%）/ 中等必要 ¥${fmt(totals.moderate)}（${pct(
    totals.moderate
  )}%）/ 非必要 ¥${fmt(totals.unnecessary)}（${pct(totals.unnecessary)}%）
【刚性现金】¥${fmt(totals.rigidCash)} 【可压缩空间】¥${fmt(totals.flexibleCash)}
【分类合计】
${categoryLines || "（无）"}
【大额流出 TOP ${top.length}】
${topLines || "（无）"}
${projected ? `\n【按当前节奏外推】全月流出约 ¥${fmt(projected.outflow)}，净额 ¥${fmt(projected.net)}` : ""}${prevBlock}

请按系统提示输出 JSON。`
}

function fmt(n) {
  return n.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// —— LLM 调用与接入配置 ——
// 配置优先级：界面保存（本次进程）> 环境变量 / server/.env > 界面保存（落盘文件）
// 落盘文件：server/data/ai-config.json（不进版本库，和 db.json 同级）

const DATA_DIR = join(__dirname, "data")
const CONFIG_FILE = join(DATA_DIR, "ai-config.json")

const DEFAULT_BASE_URL = "https://api.deepseek.com/v1"
const DEFAULT_MODEL = "deepseek-chat"

function readConfigFile() {
  try {
    if (!existsSync(CONFIG_FILE)) return {}
    const raw = JSON.parse(readFileSync(CONFIG_FILE, "utf-8"))
    return {
      baseUrl: typeof raw?.baseUrl === "string" ? raw.baseUrl : "",
      apiKey: typeof raw?.apiKey === "string" ? raw.apiKey : "",
      model: typeof raw?.model === "string" ? raw.model : "",
      updatedAt: typeof raw?.updatedAt === "string" ? raw.updatedAt : "",
    }
  } catch {
    return {}
  }
}

/** 界面保存下来的配置（文件版），启动时读一次 */
let fileConfig = readConfigFile()
/** 界面保存后立即生效的内存覆盖，避免重启才生效 */
let runtimeOverride = {}

/**
 * 发 JSON POST。刻意不用全局 fetch：Node 内置 undici 对同一域名默认只开 2 条连接，
 * 会把批次并发压回 2；走 node:http/https 才能真的并发起来。
 */
/**
 * 每次请求都新建 socket（agent: false）。
 * 共享连接池会把同一域名的并发压到 2 条，批次并发就失效了；
 * 分析是低频操作，多几次握手的代价比串行等待小得多。
 */
function postJson(urlStr, { headers, body, timeoutMs }) {
  return new Promise((resolve, reject) => {
    const target = new URL(urlStr)
    const isHttps = target.protocol === "https:"
    const transport = isHttps ? httpsRequest : httpRequest
    const req = transport(
      {
        protocol: target.protocol,
        hostname: target.hostname,
        port: target.port || (isHttps ? 443 : 80),
        path: `${target.pathname}${target.search}`,
        method: "POST",
        agent: false,
        headers: {
          "Content-Type": "application/json",
          ...headers,
          "Content-Length": Buffer.byteLength(body, "utf-8"),
        },
      },
      (res) => {
        let raw = ""
        res.setEncoding("utf-8")
        res.on("data", (chunk) => {
          raw += chunk
        })
        res.on("end", () => resolve({ status: res.statusCode ?? 0, text: raw }))
      }
    )

    const timer = setTimeout(() => {
      const err = new Error("timeout")
      err.name = "TimeoutError"
      req.destroy(err)
    }, timeoutMs)

    req.on("error", (err) => {
      clearTimeout(timer)
      reject(err)
    })
    req.on("close", () => clearTimeout(timer))
    req.write(body, "utf-8")
    req.end()
  })
}

// 界面字段名 → 环境变量名（不能简单 toUpperCase，否则会变成 AI_BASEURL）
const ENV_KEYS = {
  baseUrl: "AI_BASE_URL",
  apiKey: "AI_API_KEY",
  model: "AI_MODEL",
}

export function aiConfig(override = {}) {
  const pick = (key) => {
    const v =
      override[key] ?? runtimeOverride[key] ?? process.env[ENV_KEYS[key]] ?? ""
    if (typeof v === "string" && v.trim()) return v.trim()
    const f = fileConfig[key]
    return typeof f === "string" ? f : ""
  }
  return {
    baseUrl: (pick("baseUrl") || DEFAULT_BASE_URL).replace(/\/+$/, ""),
    apiKey: pick("apiKey"),
    model: pick("model") || DEFAULT_MODEL,
    jsonMode: (process.env.AI_JSON_MODE || "1") !== "0",
    // 默认 3 分钟：一次喂整月流水时，长输出很容易超过 60 秒
    timeoutMs: Number(
      override.timeoutMs ??
        runtimeOverride.timeoutMs ??
        process.env.AI_TIMEOUT_MS ??
        fileConfig.timeoutMs ??
        120000
    ),
  }
}

export function isAiConfigured() {
  return Boolean(aiConfig().apiKey)
}

function maskKey(key) {
  if (!key) return ""
  if (key.length <= 12) return "*".repeat(key.length)
  return `${key.slice(0, 6)}${"*".repeat(6)}${key.slice(-4)}`
}

/** 给前端看的脱敏配置摘要（不返回明文 Key） */
export function configSummary(override = {}) {
  const cfg = aiConfig(override)
  const source = runtimeOverride.apiKey
    ? "ui"
    : process.env.AI_API_KEY
      ? "env"
      : fileConfig.apiKey
        ? "ui"
        : "none"
  return {
    configured: Boolean(cfg.apiKey),
    hasKey: Boolean(cfg.apiKey),
    keyHint: maskKey(cfg.apiKey),
    baseUrl: cfg.baseUrl,
    model: cfg.model,
    source,
    updatedAt: fileConfig.updatedAt || "",
    timeoutMs: cfg.timeoutMs,
  }
}

/**
 * 保存界面配置。apiKey 传空字符串表示"沿用已有的 Key"，不会把已有 Key 清掉。
 */
export function saveAiConfig({ baseUrl, apiKey, model, timeoutMs }) {
  const current = aiConfig()
  const next = {
    baseUrl:
      typeof baseUrl === "string" && baseUrl.trim()
        ? baseUrl.trim().replace(/\/+$/, "")
        : current.baseUrl,
    apiKey:
      typeof apiKey === "string" && apiKey.trim() ? apiKey.trim() : current.apiKey,
    model:
      typeof model === "string" && model.trim() ? model.trim() : current.model,
    timeoutMs:
      Number.isFinite(Number(timeoutMs)) && Number(timeoutMs) > 0
        ? Math.round(Number(timeoutMs))
        : current.timeoutMs,
    updatedAt: new Date().toISOString(),
  }
  runtimeOverride = {
    baseUrl: next.baseUrl,
    apiKey: next.apiKey,
    model: next.model,
    timeoutMs: next.timeoutMs,
  }
  fileConfig = next
  try {
    if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
    writeFileSync(CONFIG_FILE, JSON.stringify(next, null, 2), "utf-8")
  } catch (err) {
    throw new Error(`配置写入失败：${err.message}`)
  }
  return configSummary()
}

/** 把各家错误码翻译成人话 */
function explainHttpError(status, detail) {
  const tail = detail ? ` · ${detail.slice(0, 200)}` : ""
  if (status === 401 || status === 403) {
    return `鉴权失败（${status}）：API Key 无效、已过期或没有该模型权限${tail}`
  }
  if (status === 404) {
    return `接口不存在（404）：BASE URL 可能填错，应为 ".../v1" 形式${tail}`
  }
  if (status === 429) {
    return `触发限流（429）：额度或速率受限，稍后再试${tail}`
  }
  return `模型服务返回 ${status}${tail}`
}

/**
 * 连通性测试：发一条 hello，看对方能否正常回话。
 * 判定标准是"拿到非空回复"，回复里是否真含 hello 只作为参考（很多模型会寒暄）。
 */
export async function testConnection(override = {}) {
  const cfg = aiConfig(override)
  if (!cfg.apiKey) {
    throw new Error("还没有 API Key，请先填写再测试")
  }

  const started = Date.now()
  const body = {
    model: cfg.model,
    messages: [{ role: "user", content: "hello" }],
    max_tokens: 64,
    temperature: 0,
    stream: false,
  }

  let res
  try {
    res = await postJson(`${cfg.baseUrl}/chat/completions`, {
      headers: { Authorization: `Bearer ${cfg.apiKey}` },
      body: JSON.stringify(body),
      timeoutMs: Math.min(cfg.timeoutMs, 30000),
    })
  } catch (err) {
    const seconds = Math.round(Math.min(cfg.timeoutMs, 30000) / 1000)
    const reason = err?.name === "TimeoutError" ? `请求超时（${seconds} 秒）` : err.message
    throw new Error(`连不上 ${cfg.baseUrl}：${reason}`)
  }

  if (res.status < 200 || res.status >= 300) {
    throw new Error(explainHttpError(res.status, res.text))
  }

  let json
  try {
    json = JSON.parse(res.text)
  } catch {
    throw new Error("服务端返回的不是合法 JSON，BASE URL 或模型名可能有误")
  }
  const message = json?.choices?.[0]?.message
  const reply =
    (typeof message?.content === "string"
      ? message.content
      : Array.isArray(message?.content)
        ? message.content.map((p) => p?.text ?? "").join("")
        : "") || ""

  if (!reply.trim()) {
    throw new Error("服务端返回 200 但没有内容，请确认模型名是否正确")
  }

  return {
    ok: true,
    endpoint: `${cfg.baseUrl}/chat/completions`,
    model: json?.model || cfg.model,
    reply: reply.trim().slice(0, 300),
    containsHello: /hello/i.test(reply),
    latencyMs: Date.now() - started,
    usage: json?.usage ?? null,
  }
}

const LEVEL_ALIASES = {
  necessary: "necessary",
  moderate: "moderate",
  unnecessary: "unnecessary",
  必要: "necessary",
  中等必要: "moderate",
  中等: "moderate",
  非必要: "unnecessary",
  不必要: "unnecessary",
}

/**
 * 解析分级结果。优先解析极简行格式 `id|level|reason`，
 * 模型仍然返回 JSON 时回退到 JSON 解析——两种都要能吃得下。
 */
export function parseClassifications(text, validIds) {
  if (typeof text !== "string") return []
  const allowed = validIds ? new Set(validIds) : null
  const out = []
  const seen = new Set()

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim().replace(/^[-*•]\s*/, "")
    if (!line || line.startsWith("{") || line.startsWith("```")) continue
    const parts = line.split(/[|｜]/)
    if (parts.length < 2) continue
    const id = parts[0].trim().replace(/^id=/i, "")
    const level = LEVEL_ALIASES[parts[1].trim().toLowerCase()] ?? LEVEL_ALIASES[parts[1].trim()]
    if (!id || !level) continue
    if (allowed && !allowed.has(id)) continue
    if (seen.has(id)) continue
    seen.add(id)
    out.push({
      id,
      level,
      reason: parts.slice(2).join(" ").trim().slice(0, 40),
    })
  }

  if (out.length > 0) return out

  const parsed = extractJson(text)
  const list = Array.isArray(parsed?.classifications) ? parsed.classifications : []
  for (const c of list) {
    if (!c || typeof c.id !== "string") continue
    const level = NECESSITY_LEVELS.includes(c.level) ? c.level : LEVEL_ALIASES[c.level]
    if (!level) continue
    if (allowed && !allowed.has(c.id)) continue
    if (seen.has(c.id)) continue
    seen.add(c.id)
    out.push({ id: c.id, level, reason: String(c.reason ?? "").slice(0, 40) })
  }
  return out
}

/** 从模型输出里剥离围栏 / 前后废话，取出 JSON 对象 */
export function extractJson(text) {
  if (typeof text !== "string") return null
  let raw = text.trim()
  raw = raw.replace(/^```(?:json)?/i, "").replace(/```$/, "")
  const start = raw.indexOf("{")
  const end = raw.lastIndexOf("}")
  if (start === -1 || end === -1 || end <= start) return null
  try {
    return JSON.parse(raw.slice(start, end + 1))
  } catch {
    return null
  }
}

/**
 * 一次 chat/completions 调用。超时可单独指定，默认取配置值。
 * 超时 / 5xx 会自动重试一次（重试前把输出上限压低，多数慢请求是输出太长）。
 */
export async function callChatCompletions({
  system,
  user,
  maxTokens = 4096,
  timeoutMs,
  json,
  retries = 1,
}) {
  const cfg = aiConfig()
  if (!cfg.apiKey) throw new Error("AI_API_KEY 未配置")

  const useJson = json ?? cfg.jsonMode
  const timeout = timeoutMs ?? cfg.timeoutMs
  let lastError

  for (let attempt = 0; attempt <= retries; attempt++) {
    const body = {
      model: cfg.model,
      temperature: 0.2,
      max_tokens: attempt === 0 ? maxTokens : Math.max(512, Math.round(maxTokens * 0.6)),
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }
    if (useJson) body.response_format = { type: "json_object" }

    try {
      const res = await postJson(`${cfg.baseUrl}/chat/completions`, {
        headers: { Authorization: `Bearer ${cfg.apiKey}` },
        body: JSON.stringify(body),
        timeoutMs: timeout,
      })

      if (res.status < 200 || res.status >= 300) {
        lastError = new Error(explainHttpError(res.status, res.text))
        // 4xx（除 429）是配置/权限问题，重试没有意义
        if (res.status >= 400 && res.status < 500 && res.status !== 429) break
        continue
      }

      let json = null
      try {
        json = JSON.parse(res.text)
      } catch {
        throw new Error("服务端返回的不是合法 JSON，BASE URL 或模型名可能有误")
      }
      const content =
        json?.choices?.[0]?.message?.content ??
        (Array.isArray(json?.choices?.[0]?.message?.content)
          ? json.choices[0].message.content.map((p) => p.text ?? "").join("")
          : "")
      if (!content) throw new Error("模型返回为空")
      return { content, model: json?.model || cfg.model }
    } catch (err) {
      if (err?.name === "TimeoutError") {
        lastError = new Error(`请求超时（${Math.round(timeout / 1000)} 秒）`)
      } else if (err instanceof Error && err.message.startsWith("模型返回为空")) {
        lastError = err
        break
      } else if (err instanceof Error && err.message.startsWith("服务端返回的不是合法 JSON")) {
        lastError = err
        break
      } else if (err instanceof Error) {
        lastError = err
      } else {
        lastError = new Error(String(err))
      }
    }
  }

  throw lastError ?? new Error("模型调用失败")
}

/** 把模型返回规整成 narrative 结构；任何字段缺失/非法都做兜底 */
export function normalizeNarrative(parsed) {
  return {
    summary: typeof parsed?.summary === "string" ? parsed.summary : "",
    aiScore: Number.isFinite(Number(parsed?.score)) ? Number(parsed.score) : null,
    classifications: Array.isArray(parsed?.classifications)
      ? parsed.classifications
          .filter((c) => c && typeof c.id === "string")
          .map((c) => ({
            id: c.id,
            level: NECESSITY_LEVELS.includes(c.level) ? c.level : null,
            reason: typeof c.reason === "string" ? c.reason.slice(0, 60) : "",
          }))
          .filter((c) => c.level)
      : [],
    highlights: Array.isArray(parsed?.highlights) ? parsed.highlights : [],
    risks: Array.isArray(parsed?.risks) ? parsed.risks : [],
    actions: Array.isArray(parsed?.actions) ? parsed.actions : [],
  }
}

// —— 分批执行与进度 ——
// 一次把整月流水塞给模型，输出会长到经常超时；改成按批分级 + 单独一次叙事调用。

// 并发跑多批：推理型模型单批常要 30-60 秒，串行会把总时长拉到几分钟
const AI_CONCURRENCY = Math.max(1, Number(process.env.AI_CONCURRENCY || 3))

/** 把流出记录切批：批数有上限，避免记录特别多时串行太久 */
export function planChunks(list) {
  if (!Array.isArray(list) || list.length === 0) return []
  // 批小一点：推理型模型（qwen3 / deepseek-reasoner 等）输出越多越慢
  const perChunk = Math.max(5, Number(process.env.AI_CHUNK_SIZE || 12))
  const maxChunks = Math.max(1, Number(process.env.AI_MAX_CHUNKS || 12))
  let count = Math.min(Math.ceil(list.length / perChunk), maxChunks)
  const size = Math.ceil(list.length / count)
  const out = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}

/** 固定并发地跑完所有任务，任何单个任务失败都不影响其它任务 */
async function runPool(items, limit, worker) {
  const queue = items.map((item, index) => [index, item])
  // 车道数必须先算好：queue 会在建车道的过程中被 shift 掉，
  // 用 queue.length 当循环条件会越建越少（3 批只能开出 2 条车道）
  const laneCount = Math.min(Math.max(1, limit), queue.length)
  const lanes = []
  for (let i = 0; i < laneCount; i++) {
    lanes.push(
      (async () => {
        while (queue.length) {
          const [index, item] = queue.shift()
          await worker(item, index)
        }
      })()
    )
  }
  await Promise.all(lanes)
}

/**
 * 完整跑一次月度分析，过程中通过 onProgress 上报进度。
 * 阶段：prepare → classify（每完成一批上报一次）→ summary → done
 */
export async function analyzeMonth({ month, records, previous = [], onProgress }) {
  const progress = monthProgress(month)
  const outflows = records.filter((r) => (r.type || "").toLowerCase() === "outflow")
  const batches = planChunks(outflows)
  const total = Math.max(batches.length, 1)
  const emit = (payload) => {
    try {
      onProgress?.(payload)
    } catch {
      // 进度上报失败不影响主流程
    }
  }

  emit({
    phase: "prepare",
    done: 0,
    total,
    message: `共 ${outflows.length} 笔流出，分 ${total} 批送模型（并发 ${AI_CONCURRENCY}）`,
    ratio: 0.02,
  })

  let engine = isAiConfigured() ? "ai" : "rule"
  let model = ""
  let warning = ""
  const aiMap = new Map()
  let failedBatches = 0
  let lastError = ""

  if (engine === "ai" && batches.length > 0) {
    let completed = 0
    await runPool(batches, AI_CONCURRENCY, async (batch, index) => {
      try {
        const { content, model: used } = await callChatCompletions({
          system: SYSTEM_PROMPT,
          user: buildClassifyPrompt({
            month,
            batch,
            index: index + 1,
            total: batches.length,
            progress,
          }),
          // 行格式每条约 30 token，给足余量即可
          maxTokens: Math.min(batch.length * 48 + 320, 2048),
          json: false,
        })
        const list = parseClassifications(
          content,
          batch.map((r) => r.id)
        )
        if (list.length === 0) throw new Error("模型没有返回可解析的分级结果")
        for (const c of list) aiMap.set(c.id, c)
        if (used) model = used
      } catch (err) {
        failedBatches++
        lastError = err?.message || String(err)
      } finally {
        completed++
        emit({
          phase: "classify",
          done: completed,
          total,
          message: `逐笔分级 ${completed}/${total} 批`,
          ratio: 0.05 + (completed / total) * 0.7,
        })
      }
    })

    if (failedBatches >= batches.length) {
      engine = "rule"
      warning = `AI 调用失败，已回退本地规则引擎：${lastError}`
    } else if (failedBatches > 0) {
      engine = "mixed"
      warning = `${failedBatches}/${batches.length} 批 AI 调用失败（${lastError}），缺失部分已用本地规则补位`
    }
  } else if (engine === "ai") {
    engine = "rule"
    warning = "未配置 AI_API_KEY，当前使用本地规则引擎（按备注关键词 + 分类基线判档）"
  } else {
    warning = "未配置 AI_API_KEY，当前使用本地规则引擎（按备注关键词 + 分类基线判档）"
  }

  // 每笔流出都要有档位：AI 没覆盖到的用规则补位
  const classifications = outflows.map((r) => aiMap.get(r.id) ?? classifyByRules([r])[0])

  // 叙事单独一次调用，输入是聚合结果，输出短、不容易超时
  let narrative = {
    summary: "",
    aiScore: null,
    classifications: [],
    highlights: [],
    risks: [],
    actions: [],
  }
  if ((engine === "ai" || engine === "mixed") && records.length > 0) {
    emit({
      phase: "summary",
      done: total,
      total,
      message: "汇总并生成月度诊断",
      ratio: 0.85,
    })
    try {
      const draft = buildMonthAnalysis({
        month,
        records,
        classifications,
        narrative: {},
        engine,
        model,
        previous,
      })
      const levelOf = new Map(classifications.map((c) => [c.id, c.level]))
      const top = [...outflows]
        .map((r) => ({ ...r, level: levelOf.get(r.id) ?? "moderate" }))
        .sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0))
        .slice(0, 10)

      const { content } = await callChatCompletions({
        system: SUMMARY_SYSTEM_PROMPT,
        user: buildSummaryPrompt({
          month,
          progress,
          totals: draft.totals,
          categories: draft.categories,
          top,
          previous,
          projected: draft.projected,
        }),
        maxTokens: 1200,
        retries: 0,
      })
      const parsed = extractJson(content)
      if (!parsed) throw new Error("模型输出不是合法 JSON")
      narrative = normalizeNarrative(parsed)
    } catch (err) {
      const reason = err?.message || String(err)
      warning = warning
        ? `${warning}；月度诊断生成失败，已用规则文案：${reason}`
        : `月度诊断生成失败，已用规则文案：${reason}`
    }
  }

  emit({ phase: "done", done: total, total, message: "分析完成", ratio: 1 })

  const analysis = buildMonthAnalysis({
    month,
    records,
    classifications,
    narrative,
    engine,
    model,
    previous,
  })
  if (warning) analysis.warning = warning
  return analysis
}
