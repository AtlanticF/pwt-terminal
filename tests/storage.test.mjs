// 账本存储回归测试：在临时目录里起一个独立引擎，不碰真实账本。
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { createServer, request } from "node:http"
import { networkInterfaces, tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const root = mkdtempSync(join(tmpdir(), "pwt-test-"))
const dataDir = join(root, "data")
const dataFile = join(dataDir, "db.json")
const backupDir = join(dataDir, "backups")
let engine
let model
let base
let onModelCall = async () => {}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function call(method, path, body, { delay = 0 } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? "" : JSON.stringify(body)
    const req = request(
      base + path,
      {
        method,
        agent: false,
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
        },
      },
      (res) => {
        let text = ""
        res.setEncoding("utf8")
        res.on("data", (c) => (text += c))
        res.on("end", () => resolve({ status: res.statusCode, text }))
      }
    )
    req.on("error", reject)
    req.flushHeaders()
    setTimeout(() => req.end(payload), delay)
  })
}

const flow = (id) => ({
  id,
  date: "2026-01-05",
  month: "2026-01",
  type: "outflow",
  category: "餐饮",
  amount: 10,
  note: "午饭",
})
const stored = () => JSON.parse(readFileSync(dataFile, "utf8"))
const ids = () => stored().cashFlows.map((c) => c.id)

before(async () => {
  // 假模型：收到请求后执行钩子，再返回 400 让分析回退到本地规则
  model = createServer(async (_req, res) => {
    await onModelCall()
    res.writeHead(400).end("{}")
  })
  model.listen(0, "127.0.0.1")
  await once(model, "listening")

  const probe = createServer().listen(0, "127.0.0.1")
  await once(probe, "listening")
  const { port } = probe.address()
  probe.close()
  base = `http://127.0.0.1:${port}`

  // 只复制代码，避免迁移仓库里的旧数据
  const src = fileURLToPath(new URL("../server/", import.meta.url))
  mkdirSync(join(root, "server"))
  for (const f of readdirSync(src).filter((f) => f.endsWith(".mjs"))) {
    copyFileSync(join(src, f), join(root, "server", f))
  }
  engine = spawn(process.execPath, [join(root, "server/index.mjs"), "--data-dir", dataDir], {
    env: {
      ...process.env,
      PORT: String(port),
      AI_BASE_URL: `http://127.0.0.1:${model.address().port}`,
      AI_API_KEY: "test",
    },
  })
  await new Promise((resolve, reject) => {
    engine.stdout.on("data", (c) => String(c).includes("ready") && resolve())
    engine.on("exit", (code) => reject(new Error(`engine exited ${code}`)))
  })
})

after(() => {
  engine?.kill()
  model?.close()
  model?.closeAllConnections?.()
  rmSync(root, { recursive: true, force: true })
})

test("overlapping writes are all kept", async () => {
  const slow = call("POST", "/api/cash-flows", flow("slow"), { delay: 150 })
  await sleep(50)
  await call("POST", "/api/cash-flows", flow("fast"))
  assert.equal((await slow).status, 201)
  assert.deepEqual(ids().sort(), ["fast", "slow"])
})

for (const [method, path] of [
  ["POST", "/api/analysis/2026-01"],
  ["GET", "/api/analysis/2026-01/stream?force=1"],
]) {
  test(`writes during analysis are kept (${method})`, async () => {
    const id = `during-${method}`
    onModelCall = async () => {
      onModelCall = async () => {}
      await call("POST", "/api/cash-flows", flow(id))
    }
    const res = await call(method, path, method === "POST" ? {} : undefined)
    assert.ok(res.status < 300, res.text)
    assert.equal(stored().monthlyAnalyses.length, 1)
    assert.ok(ids().includes(id))
  })
}

test("first write of the day keeps one backup and prunes old ones", async () => {
  const files = readdirSync(backupDir)
  assert.equal(files.length, 1)
  const original = readFileSync(join(backupDir, files[0]), "utf8")
  assert.deepEqual(JSON.parse(original).cashFlows, [])

  rmSync(join(backupDir, files[0]))
  for (let d = 1; d <= 31; d++) {
    writeFileSync(join(backupDir, `db-2020-01-${String(d).padStart(2, "0")}.json`), "{}")
  }
  writeFileSync(join(backupDir, "mine.json"), "{}")
  const before = readFileSync(dataFile, "utf8")
  await call("POST", "/api/cash-flows", flow("after-backup"))
  await call("POST", "/api/cash-flows", flow("after-backup-2"))

  const daily = readdirSync(backupDir).filter((f) => f.startsWith("db-"))
  assert.equal(daily.length, 30)
  assert.ok(!daily.includes("db-2020-01-01.json"))
  assert.equal(readFileSync(join(backupDir, files[0]), "utf8"), before)
  assert.ok(existsSync(join(backupDir, "mine.json")))
  assert.deepEqual(readdirSync(dataDir).sort(), ["backups", "db.json", "engine.lock"])
})

test("duplicate cash-flow id is rejected", async () => {
  const before = readFileSync(dataFile, "utf8")
  const first = await call("POST", "/api/cash-flows", flow("dup-once"))
  assert.equal(first.status, 201)
  const again = await call("POST", "/api/cash-flows", flow("dup-once"))
  assert.equal(again.status, 409)
  assert.equal(JSON.parse(again.text).code, "DUPLICATE_ID")
  assert.equal(ids().filter((id) => id === "dup-once").length, 1)
  assert.notEqual(readFileSync(dataFile, "utf8"), before)
})

test("import with an existing id is rejected and writes nothing", async () => {
  const before = readFileSync(dataFile, "utf8")
  const res = await call("POST", "/api/import", {
    cashFlows: [flow("dup-once"), flow("import-new")],
  })
  assert.equal(res.status, 409)
  assert.equal(readFileSync(dataFile, "utf8"), before)
  assert.ok(!ids().includes("import-new"))
})

test("engine listens on loopback only", async () => {
  const port = Number(new URL(base).port)
  const lan = Object.values(networkInterfaces())
    .flat()
    .find((n) => n && n.family === "IPv4" && !n.internal)
  if (!lan) return
  const blocked = await new Promise((resolve) => {
    const req = request(
      { host: lan.address, port, path: "/api/health", method: "GET", timeout: 500 },
      () => resolve(false)
    )
    req.on("error", () => resolve(true))
    req.on("timeout", () => {
      req.destroy()
      resolve(true)
    })
    req.end()
  })
  assert.equal(blocked, true)
  assert.equal((await call("GET", "/api/health")).status, 200)
})

test("second engine on the same data dir exits", async () => {
  const probe = createServer().listen(0, "127.0.0.1")
  await once(probe, "listening")
  const { port } = probe.address()
  probe.close()
  const second = spawn(
    process.execPath,
    [join(root, "server/index.mjs"), "--data-dir", dataDir],
    { env: { ...process.env, PORT: String(port) } }
  )
  const code = await new Promise((resolve) => second.on("exit", resolve))
  assert.equal(code, 1)
  assert.equal((await call("GET", "/api/health")).status, 200)
})

test("unreadable ledger is refused and left untouched", async () => {
  const good = readFileSync(dataFile, "utf8")
  for (const broken of ['{"cashFlows": [', "", "[]"]) {
    writeFileSync(dataFile, broken)
    assert.equal((await call("GET", "/api/state")).status, 500)
    assert.equal((await call("POST", "/api/cash-flows", flow("x"))).status, 500)
    assert.equal(readFileSync(dataFile, "utf8"), broken)
  }
  writeFileSync(dataFile, good)
  assert.equal((await call("GET", "/api/state")).status, 200)
})
