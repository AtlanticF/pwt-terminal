// PWT — 本地数据引擎（零依赖）
// 运行：node server/index.mjs [--data-dir <path>]，或 npx pwt-terminal serve
// 数据目录：~/.pwt-terminal/（可通过 PWT_DATA_DIR / --data-dir 覆盖）

import { createServer } from "node:http"
import {
  closeSync,
  createReadStream,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs"
import { extname, join, resolve, sep } from "node:path"

import {
  DATA_DIR,
  DATA_FILE,
  DIST_DIR,
  ENV_FILE,
  ensureDataDir,
} from "./config.mjs"
import {
  aiConfig,
  analyzeMonth,
  configSummary,
  saveAiConfig,
  testConnection,
} from "./analysis.mjs"

const PORT = Number(process.env.PORT || 3001)

// —— 极简 .env 加载（零依赖）：只补充进程里缺失的变量 ——
function loadEnvFile() {
  if (!existsSync(ENV_FILE)) return
  try {
    const raw = readFileSync(ENV_FILE, "utf-8")
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith("#")) continue
      const eq = trimmed.indexOf("=")
      if (eq === -1) continue
      const key = trimmed.slice(0, eq).trim()
      let value = trimmed.slice(eq + 1).trim()
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1)
      }
      if (key && process.env[key] === undefined) process.env[key] = value
    }
  } catch {
    // .env 读取失败忽略，回落到真实环境变量
  }
}
loadEnvFile()

const EMPTY_DB = {
  accounts: [],
  liabilities: [],
  monthlyClose: [],
  familyPayments: [],
  friendReceivables: [],
  familyDebts: [],
  cashFlows: [],
  accountTxns: [],
  reconciles: [],
  monthlyAnalyses: [],
  cashFlowCategories: null, // null = 未自定义，用内置默认分类
  ledgerSettings: {
    defaultPayAccountId: "",
    defaultReceiveAccountId: "",
  },
}

// —— 现金流分类（用户在界面里自定义）——
const DEFAULT_CASH_FLOW_CATEGORIES = {
  inflow: ["工资收入", "理财收益", "投资回报", "朋友回款", "其他收入"],
  outflow: [
    "日常消费",
    "运动",
    "餐饮",
    "交通",
    "居住",
    "医疗",
    "家庭支出",
    "还款",
    "其他支出",
  ],
}

const MAX_CATEGORY_LENGTH = 16
const MAX_CATEGORY_COUNT = 60

function cleanCategoryList(value) {
  if (!Array.isArray(value)) return []
  const seen = new Set()
  const out = []
  for (const raw of value) {
    if (typeof raw !== "string") continue
    const name = raw.trim().slice(0, MAX_CATEGORY_LENGTH)
    if (!name || seen.has(name)) continue
    seen.add(name)
    out.push(name)
    if (out.length >= MAX_CATEGORY_COUNT) break
  }
  return out
}

/** 清洗成生效分类；某一侧为空就退回该侧的默认值，保证下拉永远有东西可选 */
function normalizeCategories(value) {
  const inflow = cleanCategoryList(value?.inflow)
  const outflow = cleanCategoryList(value?.outflow)
  const customized = Boolean(
    value && (Array.isArray(value.inflow) || Array.isArray(value.outflow))
  )
  return {
    inflow: inflow.length ? inflow : [...DEFAULT_CASH_FLOW_CATEGORIES.inflow],
    outflow: outflow.length ? outflow : [...DEFAULT_CASH_FLOW_CATEGORIES.outflow],
    customized,
  }
}

// —— 记录时间（recordedAt）——
// 语义：这条流水「被录入系统」的时刻，格式 YYYY-MM-DD HH:mm:ss（本地时区），
// 与业务发生日期 date（只有年月日）区分开。

const RECORDED_AT_RE = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/

function pad2(n) {
  return String(n).padStart(2, "0")
}

function stampToRecordedAt(input, fallbackDate) {
  const date = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(date.getTime())) {
    return `${fallbackDate ?? todayText()} 00:00:00`
  }
  return (
    `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ` +
    `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`
  )
}

function todayText() {
  return stampToRecordedAt(new Date()).slice(0, 10)
}

function nowRecordedAt() {
  return stampToRecordedAt(new Date())
}

/** 非法 / 缺失就用当前时刻兜底 */
function normalizeRecordedAt(value, fallbackDate) {
  if (typeof value === "string" && RECORDED_AT_RE.test(value)) return value
  // 也兼容 datetime-local 的 YYYY-MM-DDTHH:mm（界面输入控件没秒）
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) {
    const stamp = Date.parse(value.slice(0, 16))
    if (!Number.isNaN(stamp)) return stampToRecordedAt(stamp, fallbackDate)
  }
  return value ? stampToRecordedAt(value, fallbackDate) : nowRecordedAt()
}

/**
 * 老数据没有 recordedAt：id 形如 CF-<13位毫秒时间戳>[-<随机>]，可以精确还原；
 * 还原不了（比如导入的 CF-IMP-xxx）就退回业务日期当天 0 点。
 */
function deriveRecordedAt(record) {
  const matched = /^CF-(\d{13})(?:-\d+)?$/.exec(String(record?.id ?? ""))
  if (matched) return stampToRecordedAt(Number(matched[1]), record?.date)
  return `${/^\d{4}-\d{2}-\d{2}$/.test(record?.date ?? "") ? record.date : todayText()} 00:00:00`
}

/** 启动时给历史流水补齐记录时间，只写一次（补完就不再动文件） */
function ensureRecordedAt() {
  if (!existsSync(DATA_FILE)) return
  try {
    const raw = JSON.parse(readFileSync(DATA_FILE, "utf-8"))
    if (!Array.isArray(raw.cashFlows)) return
    let changed = 0
    for (const r of raw.cashFlows) {
      if (!r || (typeof r.recordedAt === "string" && r.recordedAt)) continue
      r.recordedAt = deriveRecordedAt(r)
      changed++
    }
    if (changed > 0) {
      saveDataFile(raw)
      console.log(`[finance] 已为 ${changed} 条历史流水补上记录时间（recordedAt）`)
    }
  } catch {
    // 文件读不动 / 解析失败就原样放着，交给 readDB 报错，不做任何写入
  }
}

function ensureDataFile() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
  if (!existsSync(DATA_FILE)) {
    writeFileAtomic(DATA_FILE, JSON.stringify(EMPTY_DB, null, 2))
  }
}

const BACKUP_DIR = join(DATA_DIR, "backups")
const BACKUP_KEEP = 30
const BACKUP_RE = /^db-\d{4}-\d{2}-\d{2}\.json$/
const LOCK_FILE = join(DATA_DIR, "engine.lock")
const LISTEN_HOST = "127.0.0.1"

function pidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (err) {
    return err.code === "EPERM"
  }
}

function readLockPid() {
  try {
    const pid = Number(readFileSync(LOCK_FILE, "utf8").trim())
    return Number.isInteger(pid) ? pid : null
  } catch {
    return null
  }
}

/** 同一数据目录只允许一个引擎；进程已退出的旧锁可以接管 */
function acquireLedgerLock() {
  mkdirSync(DATA_DIR, { recursive: true })
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = openSync(LOCK_FILE, "wx")
      writeFileSync(fd, `${process.pid}\n`)
      closeSync(fd)
      return
    } catch (err) {
      if (err.code !== "EEXIST") throw err
      const pid = readLockPid()
      if (pid && pidAlive(pid) && pid !== process.pid) {
        console.error(`[PWT] 数据目录已被进程 ${pid} 占用：${DATA_DIR}`)
        process.exit(1)
      }
      rmSync(LOCK_FILE, { force: true })
    }
  }
  console.error(`[PWT] 无法锁定数据目录：${DATA_DIR}`)
  process.exit(1)
}

function releaseLedgerLock() {
  try {
    if (readLockPid() === process.pid) rmSync(LOCK_FILE, { force: true })
  } catch {
    // 退出阶段忽略清理失败
  }
}

function duplicateId(id) {
  return { error: `记录已存在：${id}`, code: "DUPLICATE_ID" }
}

function findDuplicateId(rows, existing) {
  const seen = new Set()
  for (const row of rows) {
    const id = row?.id
    if (typeof id !== "string" || !id) continue
    if (seen.has(id) || existing.some((item) => item.id === id)) return id
    seen.add(id)
  }
  return null
}

/** 先写临时文件再改名替换，进程中途退出也不会留下半截文件 */
function writeFileAtomic(file, content, defaultMode = 0o666) {
  const exists = existsSync(file)
  // 跟随符号链接并沿用原权限
  const target = exists ? realpathSync(file) : file
  const mode = exists ? statSync(target).mode & 0o777 : defaultMode
  const tmp = `${target}.${process.pid}.tmp`
  try {
    const fd = openSync(tmp, "w", mode)
    try {
      writeFileSync(fd, content)
      fsyncSync(fd)
    } finally {
      closeSync(fd)
    }
    renameSync(tmp, target)
  } catch (err) {
    rmSync(tmp, { force: true })
    throw err
  }
}

/** 每天第一次写入前，把改动前的账本存一份，只保留最近 BACKUP_KEEP 份 */
function backupDaily() {
  const file = join(BACKUP_DIR, `db-${todayText()}.json`)
  if (existsSync(file)) return
  mkdirSync(BACKUP_DIR, { recursive: true })
  writeFileAtomic(file, readFileSync(DATA_FILE), statSync(DATA_FILE).mode & 0o777)
  const old = readdirSync(BACKUP_DIR)
    .filter((f) => BACKUP_RE.test(f))
    .sort()
    .slice(0, -BACKUP_KEEP)
  for (const f of old) rmSync(join(BACKUP_DIR, f), { force: true })
}

function saveDataFile(data) {
  backupDaily()
  writeFileAtomic(DATA_FILE, JSON.stringify(data, null, 2))
}

/** 接口探测留下的测试流水：id / 备注 / 日期都对上才删，避免误伤真实账。 */
function isLeftoverProbe(record) {
  return (
    record &&
    record.id === "__probe" &&
    record.note === "probe" &&
    record.date === "2099-01-01"
  )
}

function ensureProbeRemoved() {
  if (!existsSync(DATA_FILE)) return
  try {
    const raw = JSON.parse(readFileSync(DATA_FILE, "utf-8"))
    if (!Array.isArray(raw.cashFlows)) return
    const next = raw.cashFlows.filter((r) => !isLeftoverProbe(r))
    if (next.length === raw.cashFlows.length) return
    raw.cashFlows = next
    saveDataFile(raw)
    console.log("[finance] 已移除探测用测试流水")
  } catch {
    // 文件读不动 / 解析失败就原样放着，交给 readDB 报错，不做任何写入
  }
}

/**
 * 旧版家庭债务数据迁移：
 * - motherDebts → familyDebts，并补齐来源人/亲属关系空字段（由用户在界面补全）
 * - 家庭流水的旧类型「代母偿债」→「代偿家庭债务」
 * 首次写库后即以新口径落盘。
 */
function normalizeFamilyData(db) {
  const debts = Array.isArray(db.familyDebts)
    ? db.familyDebts
    : Array.isArray(db.motherDebts)
      ? db.motherDebts
      : []
  return {
    familyDebts: debts.map((d) => ({
      ...d,
      sourcePerson: typeof d?.sourcePerson === "string" ? d.sourcePerson : "",
      relationship: typeof d?.relationship === "string" ? d.relationship : "",
    })),
    familyPayments: (Array.isArray(db.familyPayments) ? db.familyPayments : []).map(
      (p) =>
        p?.kind === "代母偿债" ? { ...p, kind: "代偿家庭债务" } : p
    ),
  }
}

/** 账本读不出来就报错：当成空账本的话，下一次写入会覆盖原文件 */
function readDB() {
  ensureDataFile()
  try {
    const db = JSON.parse(readFileSync(DATA_FILE, "utf-8"))
    if (!db || typeof db !== "object" || Array.isArray(db)) {
      throw new Error("内容不是 JSON 对象")
    }
    const family = normalizeFamilyData(db)
    return {
      accounts: Array.isArray(db.accounts) ? db.accounts : [],
      liabilities: Array.isArray(db.liabilities) ? db.liabilities : [],
      monthlyClose: (Array.isArray(db.monthlyClose) ? db.monthlyClose : []).map(
        (r) => ({ ...r, entries: Array.isArray(r.entries) ? r.entries : [] })
      ),
      familyPayments: family.familyPayments,
      friendReceivables: (
        Array.isArray(db.friendReceivables) ? db.friendReceivables : []
      ).map((r) => ({ ...r, repayments: Array.isArray(r.repayments) ? r.repayments : [] })),
      familyDebts: family.familyDebts,
      cashFlows: (Array.isArray(db.cashFlows) ? db.cashFlows : []).map((r) =>
        r && typeof r.recordedAt === "string" && r.recordedAt
          ? r
          : { ...r, recordedAt: deriveRecordedAt(r) }
      ),
      accountTxns: Array.isArray(db.accountTxns) ? db.accountTxns : [],
      reconciles: Array.isArray(db.reconciles) ? db.reconciles : [],
      monthlyAnalyses: Array.isArray(db.monthlyAnalyses) ? db.monthlyAnalyses : [],
      cashFlowCategories: db.cashFlowCategories ?? null,
      ledgerSettings: normalizeLedgerSettings(db.ledgerSettings),
    }
  } catch (err) {
    const error = new Error(
      `无法读取账本 ${DATA_FILE}（${err.message}），已停止读写。请修复该文件，或用 ${BACKUP_DIR} 里的备份恢复。`
    )
    error.code = "LEDGER_UNREADABLE"
    throw error
  }
}

function normalizeAccountId(value) {
  return typeof value === "string" ? value.trim() : ""
}

function normalizeLedgerSettings(value) {
  return {
    defaultPayAccountId: normalizeAccountId(value?.defaultPayAccountId),
    defaultReceiveAccountId: normalizeAccountId(value?.defaultReceiveAccountId),
  }
}

const CASH_ACCOUNT_CATEGORY = "现金与存款"

/**
 * 只做单笔账户判断。记账流程留给 skill，不写进 prompt。
 * 规则与流水历史无关：每次只看当前这一笔和当前账户名单。
 */
const ACCOUNT_INFERENCE_PROMPT = `You assign a funding account to one cash-flow row.

<instructions>
Use only this row and the cash-account list. Ignore other cash flows.
Return a listed id, or "" if unsure. Never invent or overwrite an id.
</instructions>

<examples>
<example>
accounts: A1 Wallet; A2 Savings
note: moved cash into Wallet
A1
</example>
<example>
accounts: A1 Wallet; A2 Savings
note: from Savings
A2
</example>
<example>
accounts: A1 Wallet; A2 Savings
note: lunch
""
</example>
<example>
accounts: A1 Card 1111; A2 Card 2222
note: card payment
""
</example>
</examples>`

function cashAccountsOf(accounts) {
  const list = Array.isArray(accounts) ? accounts : []
  const cash = list.filter((a) => a.category === CASH_ACCOUNT_CATEGORY)
  return cash.length > 0 ? cash : list
}

function unspecifiedCashFlows(cashFlows, month) {
  return (cashFlows ?? []).filter((record) => {
    if (normalizeAccountId(record.accountId)) return false
    if (!month) return true
    const recordMonth = record.month || String(record.date || "").slice(0, 7)
    return recordMonth === month
  })
}

/** 可空账户：空值不落盘，老记录保持原样。 */
function withOptionalAccountId(record, accountId) {
  const next = { ...record }
  const id = normalizeAccountId(accountId)
  if (id) next.accountId = id
  else delete next.accountId
  return next
}

function writeDB(db) {
  ensureDataFile()
  const settings = normalizeLedgerSettings(db.ledgerSettings)
  const out = { ...db, ledgerSettings: settings }
  if (!settings.defaultPayAccountId && !settings.defaultReceiveAccountId) {
    delete out.ledgerSettings
  }
  saveDataFile(out)
}

/** 分析可能跑几分钟，落盘前重新读取，避免覆盖期间的其他写入 */
function saveAnalysis(month, analysis) {
  const db = readDB()
  db.monthlyAnalyses = [
    ...db.monthlyAnalyses.filter((a) => a.month !== month),
    analysis,
  ].sort((a, b) => (a.month < b.month ? 1 : -1))
  writeDB(db)
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    ...corsHeaders(res.pwtOrigin),
  })
  res.end(body)
}

/** 先收完请求体；错误留到路由真正读取时再抛，保持原有的响应顺序 */
function bufferBody(req) {
  req.setEncoding("utf-8")
  req.bodyResult = new Promise((resolve, reject) => {
    let raw = ""
    req.on("data", (chunk) => {
      raw += chunk
      if (raw.length > 1e6) reject(new Error("body too large"))
    })
    req.on("end", () => resolve(raw))
    req.on("error", reject)
  })
  return req.bodyResult.catch(() => {})
}

async function readBody(req) {
  const raw = await req.bodyResult
  try {
    return raw ? JSON.parse(raw) : {}
  } catch {
    throw new Error("invalid json")
  }
}

function parseId(url) {
  // /api/accounts/:id  => 取最后一个路径段
  const parts = url.pathname.split("/").filter(Boolean)
  return decodeURIComponent(parts[parts.length - 1] ?? "")
}

function isValidReconcile(body) {
  if (!body || typeof body.month !== "string" || !/^\d{4}-\d{2}$/.test(body.month)) return false
  if (body.status !== "open" && body.status !== "matched" && body.status !== "pending") return false
  if (typeof body.adjustment !== "number" || !Number.isFinite(body.adjustment)) return false
  if (body.reason !== "" && body.reason !== "valuation" && body.reason !== "liability") return false
  return true
}

function isValidAccountTxn(body) {
  if (!body || !body.id || !body.date || !body.kind || !body.accountId) return false
  if (typeof body.amount !== "number" || !(body.amount > 0)) return false
  if (body.kind !== "income" && body.kind !== "expense" && body.kind !== "transfer") {
    return false
  }
  if (body.kind === "transfer") {
    if (!body.counterAccountId || body.counterAccountId === body.accountId) return false
  }
  return true
}

// —— 月度分析辅助 ——

function monthOf(record) {
  return record?.month || String(record?.date || "").slice(0, 7)
}

function monthTotals(records) {
  let inflow = 0
  let outflow = 0
  for (const r of records) {
    const amount = Number(r?.amount) || 0
    if (r?.type === "outflow") outflow += amount
    else inflow += amount
  }
  return { inflow, outflow, net: inflow - outflow }
}

/** 目标月之前最近的 N 个月合计，供模型做环比参考（由远及近） */
function previousMonths(db, month, limit = 3) {
  const buckets = new Map()
  for (const r of db.cashFlows) {
    const m = monthOf(r)
    if (!m || m >= month) continue
    if (!buckets.has(m)) buckets.set(m, [])
    buckets.get(m).push(r)
  }
  return Array.from(buckets.entries())
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .slice(0, limit)
    .map(([m, list]) => ({ month: m, ...monthTotals(list) }))
    .reverse()
}

// —— 跨源与 PNA：云端静态页面直连本机数据引擎 ——
// Origin 动态回显（无 Origin 时 *）；PNA 头解决 HTTPS 页面请求 127.0.0.1 的拦截。
function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Private-Network": "true",
    Vary: "Origin",
  }
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".map": "application/json; charset=utf-8",
}

/** 离线单包兜底：非 /api 请求由 dist/ 提供静态文件，未命中回退 index.html */
function serveStatic(pathname, res) {
  const indexFile = join(DIST_DIR, "index.html")
  if (!existsSync(indexFile)) {
    res.writeHead(404, {
      "Content-Type": "text/plain; charset=utf-8",
      ...corsHeaders(res.pwtOrigin),
    })
    return res.end("PWT: 未找到 dist/，请先运行 npm run build，或使用 npm run dev 启动前端。")
  }
  let rel = decodeURIComponent(pathname).replace(/^\/+/, "")
  if (!rel) rel = "index.html"
  let file = resolve(DIST_DIR, rel)
  if (file !== DIST_DIR && !file.startsWith(DIST_DIR + sep)) file = indexFile
  if (!existsSync(file) || !statSync(file).isFile()) file = indexFile
  res.writeHead(200, {
    "Content-Type": MIME[extname(file).toLowerCase()] || "application/octet-stream",
    ...corsHeaders(res.pwtOrigin),
  })
  return createReadStream(file).pipe(res)
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`)
  const path = url.pathname
  // 每个响应独立记录来源，避免并发请求串头
  res.pwtOrigin = req.headers.origin

  if (req.method === "OPTIONS") {
    res.writeHead(204, corsHeaders(req.headers.origin))
    return res.end()
  }

  if (path === "/api/health") {
    return sendJson(res, 200, {
      status: "ok",
      version: "1.0.0",
      dataDir: DATA_DIR,
      ok: true,
    })
  }

  if (!path.startsWith("/api/")) {
    return serveStatic(path, res)
  }

  try {
    // 收完请求体再读账本：之后到写盘之间没有等待，并发请求不会互相覆盖
    if (req.method !== "GET") await bufferBody(req)
    const db = readDB()

    // —— 整体读取 ——
    if (req.method === "GET" && path === "/api/state") {
      return sendJson(res, 200, db)
    }

    // —— 现金流分类（可自定义）——
    if (req.method === "GET" && path === "/api/ledger-settings") {
      return sendJson(res, 200, normalizeLedgerSettings(db.ledgerSettings))
    }
    if (req.method === "PUT" && path === "/api/ledger-settings") {
      const body = await readBody(req)
      db.ledgerSettings = normalizeLedgerSettings(body)
      writeDB(db)
      return sendJson(res, 200, db.ledgerSettings)
    }

    if (req.method === "GET" && path === "/api/cash-flow-categories") {
      return sendJson(res, 200, normalizeCategories(db.cashFlowCategories))
    }

    if (req.method === "PUT" && path === "/api/cash-flow-categories") {
      const body = await readBody(req)
      if (
        !body ||
        (!Array.isArray(body.inflow) && !Array.isArray(body.outflow))
      ) {
        return sendJson(res, 400, { error: "分类列表格式不正确" })
      }
      const next = normalizeCategories(body)

      // 可选的联动改名：重命名 / 删除后转移都走这里，
      // 避免历史流水里留下已经不存在的分类名（孤儿值）
      let renamed = 0
      const rename = body.rename
      if (
        rename &&
        (rename.type === "inflow" || rename.type === "outflow") &&
        typeof rename.from === "string" &&
        typeof rename.to === "string" &&
        rename.from &&
        rename.to &&
        rename.from !== rename.to
      ) {
        for (const r of db.cashFlows ?? []) {
          if (r.type !== rename.type || r.category !== rename.from) continue
          r.category = rename.to
          renamed++
        }
      }

      db.cashFlowCategories = { inflow: next.inflow, outflow: next.outflow }
      writeDB(db)
      return sendJson(res, 200, { ...next, customized: true, renamed })
    }

    // 恢复内置默认分类
    if (req.method === "DELETE" && path === "/api/cash-flow-categories") {
      db.cashFlowCategories = null
      writeDB(db)
      return sendJson(res, 200, normalizeCategories(null))
    }

    // —— 资产 ——
    if (req.method === "POST" && path === "/api/accounts") {
      const body = await readBody(req)
      if (!body || !body.id || !body.name) {
        return sendJson(res, 400, { error: "缺少必要字段" })
      }
      db.accounts.unshift(body)
      writeDB(db)
      return sendJson(res, 201, body)
    }
    if (req.method === "PUT" && path.startsWith("/api/accounts/")) {
      const id = parseId(url)
      const body = await readBody(req)
      if (!body || !body.id || !body.name) {
        return sendJson(res, 400, { error: "缺少必要字段" })
      }
      const index = db.accounts.findIndex((a) => a.id === id)
      if (index === -1) {
        return sendJson(res, 404, { error: "记录不存在" })
      }
      db.accounts[index] = body
      writeDB(db)
      return sendJson(res, 200, body)
    }
    if (req.method === "DELETE" && path.startsWith("/api/accounts/")) {
      const id = parseId(url)
      const before = db.accounts.length
      db.accounts = db.accounts.filter((a) => a.id !== id)
      writeDB(db)
      return sendJson(res, 200, { deleted: before - db.accounts.length })
    }

    // —— 负债 ——
    if (req.method === "POST" && path === "/api/liabilities") {
      const body = await readBody(req)
      if (!body || !body.id || !body.name) {
        return sendJson(res, 400, { error: "缺少必要字段" })
      }
      db.liabilities.unshift(body)
      writeDB(db)
      return sendJson(res, 201, body)
    }
    if (req.method === "PUT" && path.startsWith("/api/liabilities/")) {
      const id = parseId(url)
      const body = await readBody(req)
      if (!body || !body.id || !body.name) {
        return sendJson(res, 400, { error: "缺少必要字段" })
      }
      const index = db.liabilities.findIndex((l) => l.id === id)
      if (index === -1) {
        return sendJson(res, 404, { error: "记录不存在" })
      }
      db.liabilities[index] = body
      writeDB(db)
      return sendJson(res, 200, body)
    }
    if (req.method === "DELETE" && path.startsWith("/api/liabilities/")) {
      const id = parseId(url)
      const before = db.liabilities.length
      db.liabilities = db.liabilities.filter((l) => l.id !== id)
      writeDB(db)
      return sendJson(res, 200, { deleted: before - db.liabilities.length })
    }

    // —— 月度扎账（按月 upsert，含逐账户快照） ——
    if (req.method === "POST" && path === "/api/monthly-close") {
      const body = await readBody(req)
      if (!body || !body.month) {
        return sendJson(res, 400, { error: "缺少扎账月份" })
      }
      body.entries = Array.isArray(body.entries) ? body.entries : []
      db.monthlyClose = [
        ...db.monthlyClose.filter((r) => r.month !== body.month),
        body,
      ].sort((a, b) => (a.month < b.month ? 1 : -1))
      writeDB(db)
      return sendJson(res, 201, body)
    }
    if (req.method === "DELETE" && path.startsWith("/api/monthly-close/")) {
      const month = parseId(url)
      const before = db.monthlyClose.length
      db.monthlyClose = db.monthlyClose.filter((r) => r.month !== month)
      writeDB(db)
      return sendJson(res, 200, { deleted: before - db.monthlyClose.length })
    }

    // —— 家庭风险附表（代偿家庭债务 / 家庭日常支持） ——
    if (req.method === "POST" && path === "/api/family-payments") {
      const body = await readBody(req)
      if (!body || !body.id || !body.month || typeof body.amount !== "number") {
        return sendJson(res, 400, { error: "缺少必要字段（月份 / 金额）" })
      }
      db.familyPayments.unshift(body)
      writeDB(db)
      return sendJson(res, 201, body)
    }
    if (req.method === "DELETE" && path.startsWith("/api/family-payments/")) {
      const id = parseId(url)
      const before = db.familyPayments.length
      db.familyPayments = db.familyPayments.filter((p) => p.id !== id)
      writeDB(db)
      return sendJson(res, 200, { deleted: before - db.familyPayments.length })
    }

    // —— 家庭债务档案（不在本人名下，由本人代还；旧路径 mother-debts 兼容保留） ——
    const isFamilyDebtPath =
      path === "/api/family-debts" || path === "/api/mother-debts"
    const isFamilyDebtIdPath =
      path.startsWith("/api/family-debts/") ||
      path.startsWith("/api/mother-debts/")
    const validFamilyDebt = (body) =>
      body &&
      body.id &&
      typeof body.sourcePerson === "string" &&
      body.sourcePerson.trim() &&
      typeof body.relationship === "string" &&
      body.relationship.trim() &&
      body.creditor &&
      typeof body.principal === "number"

    if (req.method === "POST" && isFamilyDebtPath) {
      const body = await readBody(req)
      if (!validFamilyDebt(body)) {
        return sendJson(res, 400, { error: "缺少必要字段（来源人 / 亲属关系 / 债权人 / 本金）" })
      }
      db.familyDebts.unshift(body)
      writeDB(db)
      return sendJson(res, 201, body)
    }
    if (req.method === "PUT" && isFamilyDebtIdPath) {
      const id = parseId(url)
      const body = await readBody(req)
      if (!validFamilyDebt(body)) {
        return sendJson(res, 400, { error: "缺少必要字段（来源人 / 亲属关系 / 债权人）" })
      }
      const index = db.familyDebts.findIndex((d) => d.id === id)
      if (index === -1) {
        return sendJson(res, 404, { error: "记录不存在" })
      }
      db.familyDebts[index] = body
      writeDB(db)
      return sendJson(res, 200, body)
    }
    if (req.method === "DELETE" && isFamilyDebtIdPath) {
      const id = parseId(url)
      const before = db.familyDebts.length
      db.familyDebts = db.familyDebts.filter((d) => d.id !== id)
      writeDB(db)
      return sendJson(res, 200, { deleted: before - db.familyDebts.length })
    }

    // —— 朋友应收债权（其他应收款-朋友） ——
    if (req.method === "POST" && path === "/api/friend-receivables") {
      const body = await readBody(req)
      if (!body || !body.id || !body.name || typeof body.originalAmount !== "number") {
        return sendJson(res, 400, { error: "缺少必要字段（姓名 / 账面原值）" })
      }
      body.repayments = Array.isArray(body.repayments) ? body.repayments : []
      db.friendReceivables.unshift(body)
      writeDB(db)
      return sendJson(res, 201, body)
    }
    if (req.method === "PUT" && path.startsWith("/api/friend-receivables/")) {
      const id = parseId(url)
      const body = await readBody(req)
      if (!body || !body.id || !body.name) {
        return sendJson(res, 400, { error: "缺少必要字段" })
      }
      const index = db.friendReceivables.findIndex((r) => r.id === id)
      if (index === -1) {
        return sendJson(res, 404, { error: "记录不存在" })
      }
      body.repayments = Array.isArray(body.repayments) ? body.repayments : []
      db.friendReceivables[index] = body
      writeDB(db)
      return sendJson(res, 200, body)
    }
    if (req.method === "DELETE" && path.startsWith("/api/friend-receivables/")) {
      const id = parseId(url)
      const before = db.friendReceivables.length
      db.friendReceivables = db.friendReceivables.filter((r) => r.id !== id)
      writeDB(db)
      return sendJson(res, 200, { deleted: before - db.friendReceivables.length })
    }

    // —— 现金流量（现金流入 / 流出） ——
    // 推断上下文只给本地 Agent：引擎自己不根据备注写 accountId。
    if (req.method === "GET" && path === "/api/cash-flows/account-inference") {
      const month = url.searchParams.get("month") || ""
      if (month && !/^\d{4}-\d{2}$/.test(month)) {
        return sendJson(res, 400, { error: "月份格式应为 YYYY-MM" })
      }
      const settings = normalizeLedgerSettings(db.ledgerSettings)
      return sendJson(res, 200, {
        prompt: ACCOUNT_INFERENCE_PROMPT,
        cashAccounts: cashAccountsOf(db.accounts).map((account) => ({
          id: account.id,
          name: account.name,
          category: account.category,
        })),
        defaultPayAccountId: settings.defaultPayAccountId,
        defaultReceiveAccountId: settings.defaultReceiveAccountId,
        unspecified: unspecifiedCashFlows(db.cashFlows, month),
      })
    }
    if (req.method === "POST" && path === "/api/cash-flows") {
      const body = await readBody(req)
      if (
        !body ||
        !body.id ||
        !body.month ||
        !body.type ||
        typeof body.amount !== "number"
      ) {
        return sendJson(res, 400, { error: "缺少必要字段（月份 / 类型 / 金额）" })
      }
      if (db.cashFlows.some((c) => c.id === body.id)) {
        return sendJson(res, 409, duplicateId(body.id))
      }
      db.cashFlows.unshift(
        withOptionalAccountId(
          {
            ...body,
            recordedAt: normalizeRecordedAt(body.recordedAt, body.date),
          },
          body.accountId
        )
      )
      writeDB(db)
      return sendJson(res, 201, db.cashFlows[0])
    }
    if (req.method === "PUT" && path.startsWith("/api/cash-flows/")) {
      const id = parseId(url)
      const body = await readBody(req)
      if (!body || !body.id || !body.type) {
        return sendJson(res, 400, { error: "缺少必要字段" })
      }
      const index = db.cashFlows.findIndex((c) => c.id === id)
      if (index === -1) {
        return sendJson(res, 404, { error: "记录不存在" })
      }
      // 编辑不该改记录时间：优先用前端原样带回的值，其次用库里原有的值
      const prev = db.cashFlows[index]
      // 老客户端不带 accountId 时沿用原值，避免编辑把已标注账户抹掉
      const nextAccountId =
        body.accountId === undefined ? prev.accountId : body.accountId
      db.cashFlows[index] = withOptionalAccountId(
        {
          ...body,
          recordedAt: normalizeRecordedAt(body.recordedAt ?? prev.recordedAt, body.date ?? prev.date),
        },
        nextAccountId
      )
      writeDB(db)
      return sendJson(res, 200, db.cashFlows[index])
    }
    if (req.method === "DELETE" && path.startsWith("/api/cash-flows/")) {
      const id = parseId(url)
      const before = db.cashFlows.length
      db.cashFlows = db.cashFlows.filter((c) => c.id !== id)
      writeDB(db)
      return sendJson(res, 200, { deleted: before - db.cashFlows.length })
    }

    // —— 拆分一笔现金流：原子替换为多笔，合计必须等于原金额 ——
    // 路径形如 /api/cash-flows/CF-xxx/split，parseId 取最后一段会得到 "split"，
    // 所以这里直接从 path 里抠出 id。
    if (
      req.method === "POST" &&
      /^\/api\/cash-flows\/[^/]+\/split$/.test(path)
    ) {
      const id = decodeURIComponent(path.split("/")[3])
      const body = await readBody(req)
      const index = db.cashFlows.findIndex((c) => c.id === id)
      if (index === -1) {
        return sendJson(res, 404, { error: "记录不存在" })
      }
      const original = db.cashFlows[index]
      const parts = Array.isArray(body?.parts) ? body.parts : []
      if (parts.length < 2) {
        return sendJson(res, 400, { error: "至少需要拆成 2 笔" })
      }

      // 金额一律按「分」比较，避免浮点误差导致合法拆分被拒
      const toCents = (n) => Math.round((Number(n) || 0) * 100)
      const originalCents = toCents(original.amount)
      let sumCents = 0
      const cleaned = []
      for (const part of parts) {
        const cents = toCents(part?.amount)
        if (!Number.isFinite(cents) || cents <= 0) {
          return sendJson(res, 400, { error: "每笔拆分金额必须大于 0" })
        }
        if (typeof part?.category !== "string" || !part.category.trim()) {
          return sendJson(res, 400, { error: "每笔拆分都必须指定分类" })
        }
        sumCents += cents
        cleaned.push({
          category: part.category.trim().slice(0, MAX_CATEGORY_LENGTH),
          amount: cents / 100,
          note: typeof part.note === "string" ? part.note.trim() : "",
        })
      }
      if (sumCents !== originalCents) {
        return sendJson(res, 400, {
          error: `拆分合计 ¥${(sumCents / 100).toFixed(2)} 与原金额 ¥${(originalCents / 100).toFixed(2)} 不一致`,
        })
      }

      // 新 id 沿用原 id 的时间戳前缀，保证 recordedAt 语义可追溯
      const stamp = /^CF-(\d{13})/.exec(id)?.[1] ?? String(Date.now())
      const records = cleaned.map((part, i) => ({
        ...original,
        id: `CF-${stamp}-s${i + 1}-${Math.floor(Math.random() * 1000)}`,
        category: part.category,
        amount: part.amount,
        note: part.note || `${original.note || original.category}（拆分 ${i + 1}/${cleaned.length}）`,
        // 记录时间沿用原流水：拆的是账目，不是录入动作
        recordedAt: original.recordedAt ?? nowRecordedAt(),
        ...(normalizeAccountId(original.accountId)
          ? { accountId: normalizeAccountId(original.accountId) }
          : {}),
      }))

      // 原位插入多笔，替换掉原记录；一次 writeDB 保证原子性
      db.cashFlows = [
        ...db.cashFlows.slice(0, index),
        ...records,
        ...db.cashFlows.slice(index + 1),
      ]
      writeDB(db)
      return sendJson(res, 201, {
        replaced: id,
        parts: records,
        total: originalCents / 100,
      })
    }

    // —— 按确认清单给未指定流水补账户：已标注的不覆盖 ——
    if (req.method === "POST" && path === "/api/cash-flows/tag-accounts") {
      const body = await readBody(req)
      const items = Array.isArray(body?.items) ? body.items : null
      if (!items) {
        return sendJson(res, 400, { error: "缺少 items" })
      }
      const accountIds = new Set(db.accounts.map((a) => a.id))
      const indexById = new Map(db.cashFlows.map((c, i) => [c.id, i]))
      let updated = 0
      let skipped = 0
      for (const item of items) {
        const id = typeof item?.id === "string" ? item.id : ""
        const accountId = normalizeAccountId(item?.accountId)
        const index = indexById.get(id)
        if (
          index === undefined ||
          !accountId ||
          !accountIds.has(accountId) ||
          normalizeAccountId(db.cashFlows[index].accountId)
        ) {
          skipped++
          continue
        }
        db.cashFlows[index] = withOptionalAccountId(db.cashFlows[index], accountId)
        updated++
      }
      if (updated > 0) writeDB(db)
      return sendJson(res, 200, { updated, skipped })
    }

    // —— 资产账户收支（收入 / 支出 / 转账），不改写扎账快照 ——
    if (req.method === "POST" && path === "/api/account-txns") {
      const body = await readBody(req)
      if (!isValidAccountTxn(body)) {
        return sendJson(res, 400, { error: "缺少必要字段（账户 / 类型 / 金额）" })
      }
      db.accountTxns.unshift(body)
      writeDB(db)
      return sendJson(res, 201, body)
    }
    if (req.method === "PUT" && path.startsWith("/api/account-txns/")) {
      const id = parseId(url)
      const body = await readBody(req)
      if (!isValidAccountTxn(body)) {
        return sendJson(res, 400, { error: "缺少必要字段（账户 / 类型 / 金额）" })
      }
      const index = db.accountTxns.findIndex((r) => r.id === id)
      if (index === -1) {
        return sendJson(res, 404, { error: "记录不存在" })
      }
      db.accountTxns[index] = body
      writeDB(db)
      return sendJson(res, 200, body)
    }
    if (req.method === "DELETE" && path.startsWith("/api/account-txns/")) {
      const id = parseId(url)
      const before = db.accountTxns.length
      db.accountTxns = db.accountTxns.filter((r) => r.id !== id)
      writeDB(db)
      return sendJson(res, 200, { deleted: before - db.accountTxns.length })
    }

    // —— 月度对账标记（按月 upsert）——
    if (req.method === "POST" && path === "/api/reconcile") {
      const body = await readBody(req)
      if (!isValidReconcile(body)) {
        return sendJson(res, 400, { error: "对账记录不完整" })
      }
      db.reconciles = [
        ...db.reconciles.filter((r) => r.month !== body.month),
        body,
      ]
      writeDB(db)
      return sendJson(res, 200, body)
    }
    if (req.method === "DELETE" && path.startsWith("/api/reconcile/")) {
      const month = parseId(url)
      const before = db.reconciles.length
      db.reconciles = db.reconciles.filter((r) => r.month !== month)
      writeDB(db)
      return sendJson(res, 200, { deleted: before - db.reconciles.length })
    }

    // —— 批量导入（CSV 解析后的账单） ——
    if (req.method === "POST" && path === "/api/import") {
      const body = await readBody(req)
      const accounts = Array.isArray(body?.accounts) ? body.accounts : []
      const liabilities = Array.isArray(body?.liabilities) ? body.liabilities : []
      const cashFlows = Array.isArray(body?.cashFlows) ? body.cashFlows : []
      if (
        accounts.length === 0 &&
        liabilities.length === 0 &&
        cashFlows.length === 0
      ) {
        return sendJson(res, 400, { error: "没有可导入的记录" })
      }
      const validAccounts = accounts.filter(
        (a) => a && typeof a.name === "string" && a.name && typeof a.amount === "number"
      )
      const validLiabilities = liabilities.filter(
        (l) => l && typeof l.name === "string" && l.name && typeof l.amount === "number"
      )
      const validCashFlows = cashFlows
        .filter(
          (c) =>
            c &&
            typeof c.date === "string" &&
            c.date &&
            typeof c.type === "string" &&
            c.type &&
            typeof c.amount === "number"
        )
        .map((c) =>
          withOptionalAccountId(
            {
              ...c,
              recordedAt: normalizeRecordedAt(c.recordedAt, c.date),
            },
            c.accountId
          )
        )
      if (
        validAccounts.length === 0 &&
        validLiabilities.length === 0 &&
        validCashFlows.length === 0
      ) {
        return sendJson(res, 400, {
          error: "记录缺少必要字段（名称 / 日期 / 类型 / 金额）",
        })
      }
      const dupId =
        findDuplicateId(validAccounts, db.accounts) ||
        findDuplicateId(validLiabilities, db.liabilities) ||
        findDuplicateId(validCashFlows, db.cashFlows)
      if (dupId) return sendJson(res, 409, duplicateId(dupId))
      db.accounts = [...validAccounts, ...db.accounts]
      db.liabilities = [...validLiabilities, ...db.liabilities]
      db.cashFlows = [...validCashFlows, ...db.cashFlows]
      writeDB(db)
      return sendJson(res, 201, {
        imported: {
          accounts: validAccounts.length,
          liabilities: validLiabilities.length,
          cashFlows: validCashFlows.length,
        },
        skipped: {
          accounts: accounts.length - validAccounts.length,
          liabilities: liabilities.length - validLiabilities.length,
          cashFlows: cashFlows.length - validCashFlows.length,
        },
      })
    }

    // —— 月度现金流分析（AI / 本地规则）——
    if (req.method === "GET" && path === "/api/analysis/config") {
      return sendJson(res, 200, configSummary())
    }

    // 保存界面里的接入配置（BASE URL / 模型名 / API Key）
    if (req.method === "POST" && path === "/api/analysis/config") {
      const body = await readBody(req)
      const baseUrl = typeof body?.baseUrl === "string" ? body.baseUrl : ""
      const apiKey = typeof body?.apiKey === "string" ? body.apiKey : ""
      const model = typeof body?.model === "string" ? body.model : ""
      const timeoutMs = Number(body?.timeoutMs)
      if (!baseUrl.trim() && !model.trim() && !apiKey.trim() && !Number.isFinite(timeoutMs)) {
        return sendJson(res, 400, { error: "没有需要保存的改动" })
      }
      const summary = saveAiConfig({ baseUrl, apiKey, model, timeoutMs })
      return sendJson(res, 200, summary)
    }

    // 连通性测试：发一条 hello，看对方能否回话
    if (req.method === "POST" && path === "/api/analysis/test") {
      const body = await readBody(req)
      const override = {}
      if (typeof body?.baseUrl === "string" && body.baseUrl.trim()) {
        override.baseUrl = body.baseUrl.trim()
      }
      if (typeof body?.apiKey === "string" && body.apiKey.trim()) {
        override.apiKey = body.apiKey.trim()
      }
      if (typeof body?.model === "string" && body.model.trim()) {
        override.model = body.model.trim()
      }
      try {
        const result = await testConnection(override)
        return sendJson(res, 200, result)
      } catch (err) {
        return sendJson(res, 200, {
          ok: false,
          endpoint: `${aiConfig(override).baseUrl}/chat/completions`,
          model: aiConfig(override).model,
          error: err?.message || "连通测试失败",
        })
      }
    }

    if (req.method === "GET" && path === "/api/analysis") {
      return sendJson(res, 200, db.monthlyAnalyses)
    }

    // 进度流（SSE）：边分析边把进度推给前端
    if (req.method === "GET" && /^\/api\/analysis\/\d{4}-\d{2}\/stream$/.test(path)) {
      const month = path.split("/")[3]
      const force = url.searchParams.get("force") === "1"
      const cached = db.monthlyAnalyses.find((a) => a.month === month)
      const records = db.cashFlows.filter((r) => monthOf(r) === month)

      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
        ...corsHeaders(res.pwtOrigin),
      })
      const send = (event, data) =>
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)

      if (cached && !force) {
        send("progress", {
          phase: "done",
          done: 1,
          total: 1,
          message: "使用已保存的结果",
          ratio: 1,
        })
        send("result", cached)
        return res.end()
      }
      if (records.length === 0) {
        send("fail", { error: `${month} 没有现金流记录，无法分析` })
        return res.end()
      }

      try {
        const analysis = await analyzeMonth({
          month,
          records,
          previous: previousMonths(db, month),
          onProgress: (p) => send("progress", p),
        })
        saveAnalysis(month, analysis)
        send("result", analysis)
      } catch (err) {
        send("fail", { error: err?.message || "分析失败" })
      }
      return res.end()
    }

    if (req.method === "GET" && path.startsWith("/api/analysis/")) {
      const month = parseId(url)
      const found = db.monthlyAnalyses.find((a) => a.month === month)
      if (!found) {
        return sendJson(res, 404, { error: "该月还没有分析结果" })
      }
      return sendJson(res, 200, found)
    }

    if (req.method === "DELETE" && path.startsWith("/api/analysis/")) {
      const month = parseId(url)
      const before = db.monthlyAnalyses.length
      db.monthlyAnalyses = db.monthlyAnalyses.filter((a) => a.month !== month)
      writeDB(db)
      return sendJson(res, 200, { deleted: before - db.monthlyAnalyses.length })
    }

    if (req.method === "POST" && path.startsWith("/api/analysis/")) {
      const month = parseId(url)
      if (!/^\d{4}-\d{2}$/.test(month)) {
        return sendJson(res, 400, { error: "月份格式应为 YYYY-MM" })
      }
      const body = await readBody(req)
      const cached = db.monthlyAnalyses.find((a) => a.month === month)
      if (cached && !body?.force) {
        return sendJson(res, 200, cached)
      }

      const records = db.cashFlows.filter((r) => monthOf(r) === month)
      if (records.length === 0) {
        return sendJson(res, 400, { error: `${month} 没有现金流记录，无法分析` })
      }

      // 同步通道：分批并发 + 重试，UI 走上面的 SSE，这里是回退路径
      const analysis = await analyzeMonth({
        month,
        records,
        previous: previousMonths(db, month),
      })

      saveAnalysis(month, analysis)
      return sendJson(res, 201, analysis)
    }

    return sendJson(res, 404, { error: "not found" })
  } catch (err) {
    return sendJson(res, 500, {
      error: err.message || "server error",
      ...(err.code === "LEDGER_UNREADABLE" ? { code: err.code } : {}),
    })
  }
})

ensureDataDir()
acquireLedgerLock()
process.on("exit", releaseLedgerLock)
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    releaseLedgerLock()
    process.exit(0)
  })
}

server.on("error", (err) => {
  releaseLedgerLock()
  console.error(`[PWT] ${err.message}`)
  process.exit(1)
})

server.listen(PORT, LISTEN_HOST, () => {
  const migrated = ensureDataDir()
  ensureDataFile()
  // 历史流水没有记录时间字段，启动时按 id 里的时间戳补一次
  ensureRecordedAt()
  ensureProbeRemoved()
  console.log(`[PWT] Data directory: ${DATA_DIR}`)
  if (migrated.length > 0) {
    console.log(
      `[PWT] Migrated ${migrated.length} data file(s) from the legacy directory (originals kept):`
    )
    for (const file of migrated) console.log(`       ${file}`)
  }
  console.log(`[PWT] Data file: ${DATA_FILE}`)
  try {
    readDB()
  } catch (err) {
    console.error(`[PWT] ${err.message}`)
  }
  console.log(`[PWT] Local engine ready: http://127.0.0.1:${PORT}`)
  if (existsSync(join(DIST_DIR, "index.html"))) {
    console.log(`[PWT] Offline UI: http://127.0.0.1:${PORT} (dist/ built)`)
  }
})
