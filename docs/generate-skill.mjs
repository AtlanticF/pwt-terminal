#!/usr/bin/env node
/**
 * 从 docs/openapi.yaml 生成 Agent Skill（openapi-to-skills 兼容布局）。
 *
 * 为什么有这个脚本：openapi-to-skills 官方 CLI 依赖 npx 安装，在受限环境里
 * 会被安全删除 shim 拦截 `.bin/yaml` 的 rename 而无法安装。本脚本用项目已有的
 * js-yaml，按官方产物格式（SKILL.md + references/resources|operations|schemas）
 * 生成等价结构，保证 agent 可按需加载。
 *
 * 用法：node docs/generate-skill.mjs
 * 输出：docs/skills/pwt-api/
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { createRequire } from "node:module"

const require = createRequire(import.meta.url)
const yaml = require("js-yaml")

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, "..")
const SPEC = join(__dirname, "openapi.yaml")
const OUT = join(__dirname, "skills", "pwt-api")

const doc = yaml.load(require("node:fs").readFileSync(SPEC, "utf-8"))
const ref = (p) => p?.startsWith("#/") ? p.slice(2).split("/") : null

function resolveRef(node) {
  if (!node || typeof node !== "object") return node
  if (typeof node.$ref === "string") {
    const parts = ref(node.$ref)
    let cur = doc
    for (const p of parts ?? []) cur = cur?.[p]
    return cur ?? node
  }
  return node
}

function schemaName(node) {
  const s = resolveRef(node)
  if (!s || typeof s !== "object") return ""
  if (s.title) return s.title
  if (node?.$ref) return node.$ref.split("/").pop()
  if (s.type === "array") return `${schemaName(s.items)}[]`
  if (s.type === "object") return "object"
  return s.type || "any"
}

function mdLink(text, target) {
  return `[${text}](${target})`
}

function escapeCell(text) {
  return String(text ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ")
}

function schemaAnchor(name) {
  // schemas/<Name>.md 对应的相对路径（从 operations/ 或 resources/ 出发）
  return `../schemas/${name}.md`
}

// —— 收集操作，按 tag 分组 ——
const HTTP_METHODS = ["get", "post", "put", "delete", "patch"]
const operations = []
for (const [path, pathItem] of Object.entries(doc.paths ?? {})) {
  for (const method of HTTP_METHODS) {
    const op = pathItem[method]
    if (!op) continue
    const params = [...(pathItem.parameters ?? []), ...(op.parameters ?? [])].map(resolveRef)
    const opId = op.operationId || `${method}${path.replace(/[^a-zA-Z0-9]+/g, "_")}`
    operations.push({ path, method, op, params, opId, tag: op.tags?.[0] ?? "System" })
  }
}

// 相对路径深度：operations/ 与 resources/ 都在 references/ 下，一致
function rel(to) {
  return to
}

// —— 生成 operations/*.md ——
function renderOperation(op) {
  const { path, method, op: spec, params, opId } = op
  const lines = []
  lines.push(`# ${method.toUpperCase()} ${path}`)
  lines.push("")
  lines.push(`**Resource:** ${mdLink(op.tag, `../resources/${slug(op.tag)}.md`)}`)
  lines.push("")
  if (spec.summary) { lines.push(escapeCell(spec.summary), "") }
  lines.push(`**Operation ID:** \`${opId}\``, "")
  if (spec.description) {
    lines.push(spec.description.trim(), "")
  }

  // Parameters
  if (params.length) {
    lines.push("## Parameters", "")
    lines.push("| Name | In | Type | Required | Description |")
    lines.push("|------|-----|------|----------|-------------|")
    for (const p of params) {
      const schema = resolveRef(p.schema ?? {})
      const type = schema.type ?? "string"
      const d = escapeCell(p.description ?? schema.description ?? "")
      lines.push(`| \`${p.name}\` | ${p.in} | ${type} | ${p.required ? "Yes" : "No"} | ${d} |`)
    }
    lines.push("")
  }

  // Request body
  const rb = resolveRef(spec.requestBody)
  if (rb) {
    lines.push("## Request Body", "")
    const content = rb.content ?? {}
    const json = resolveRef(content["application/json"]?.schema)
    lines.push(`- Required: ${rb.required ? "Yes" : "No"}`)
    if (json?.$ref) {
      const name = schemaName(json)
      lines.push(`- Schema: ${mdLink(name, schemaAnchor(name))}`)
    } else if (json?.properties) {
      lines.push("| Field | Type | Required | Description |")
      lines.push("|-------|------|----------|-------------|")
      for (const [k, v] of Object.entries(json.properties)) {
        const s = resolveRef(v)
        const required = (json.required ?? []).includes(k) ? "Yes" : "No"
        lines.push(`| \`${k}\` | ${schemaName(v) || s.type || "any"} | ${required} | ${escapeCell(s.description ?? "")} |`)
      }
    }
    lines.push("")
  }

  // Responses
  const responses = spec.responses ?? {}
  lines.push("## Responses", "")
  lines.push("| Status | Description |")
  lines.push("|--------|-------------|")
  for (const [status, rawResp] of Object.entries(responses)) {
    const resp = resolveRef(rawResp)
    lines.push(`| ${status} | ${escapeCell(resp?.description ?? "")} |`)
  }
  lines.push("")
  for (const [status, rawResp] of Object.entries(responses)) {
    const resp = resolveRef(rawResp)
    const schema = resp?.content?.["application/json"]?.schema
      ?? resp?.content?.["text/event-stream"]?.schema
    if (!schema?.$ref) continue
    const name = schemaName(schema)
    lines.push(`**${status} Response Schema:** ${mdLink(name, schemaAnchor(name))}`, "")
  }
  return lines.join("\n")
}

function slug(name) {
  return String(name).replace(/[^a-zA-Z0-9]+/g, "").toLowerCase()
}

// —— 生成 resources/<tag>.md ——
function renderResource(tag, ops) {
  const lines = []
  lines.push(`# ${tag}`, "")
  lines.push(`Operations for the **${tag}** API group.`, "")
  lines.push("| Method | Path | Operation |")
  lines.push("|--------|------|-----------|")
  for (const o of ops) {
    lines.push(`| ${o.method.toUpperCase()} | \`${o.path}\` | ${mdLink(o.op.summary ?? o.opId, `../operations/${o.opId}.md`)} |`)
  }
  lines.push("")
  return lines.join("\n")
}

// —— 生成 schemas/<Name>.md ——
function renderSchema(name, schema) {
  const s = resolveRef(schema)
  const lines = []
  lines.push(`# ${name}`, "")
  if (s.description) { lines.push(s.description, "") }
  if (s.properties) {
    lines.push("| Field | Type | Required | Description |")
    lines.push("|-------|------|----------|-------------|")
    for (const [k, v] of Object.entries(s.properties)) {
      const field = resolveRef(v)
      const required = (s.required ?? []).includes(k) ? "Yes" : "No"
      lines.push(`| \`${k}\` | ${schemaName(v) || field?.type || "any"} | ${required} | ${escapeCell(field?.description ?? "")} |`)
    }
    lines.push("")
  } else if (s.enum) {
    lines.push(`**Enum:** ${s.enum.map((e) => `\`${e}\``).join(" | ")}`, "")
  } else if (s.type) {
    lines.push(`**Type:** \`${s.type}\``, "")
  }
  return lines.join("\n")
}

// —— 生成 SKILL.md ——
function renderSkillMd(tagGroups) {
  const lines = []
  lines.push("---")
  lines.push(`name: pwt-api`)
  lines.push(`description: "Interact with the PWT (Private Wealth Terminal) local JSON API. Use when adding or querying assets, liabilities, cash flows, monthly closings, reconciliation, receivables, family payments, or running monthly cash-flow analysis via the /api endpoints. When recording or tagging cash flows, infer the funding account from GET /api/cash-flows/account-inference."`)
  lines.push(`license: "Apache-2.0"`)
  lines.push("metadata:")
  lines.push(`  api-version: "${doc.info.version}"`)
  lines.push(`  openapi-version: "${doc.openapi}"`)
  lines.push("---")
  lines.push("")
  lines.push(`# ${doc.info.title}`, "")
  lines.push(doc.info.summary ?? "", "")
  lines.push("## How to Use This Skill", "")
  lines.push("This API documentation is split into multiple files for on-demand loading.", "")
  lines.push("```")
  lines.push("references/")
  lines.push(`├── resources/   # ${tagGroups.size} resource index files`)
  lines.push(`├── operations/  # ${operations.length} operation detail files`)
  lines.push(`└── schemas/     # ${Object.keys(doc.components?.schemas ?? {}).length} schema files`)
  lines.push("```", "")
  lines.push("**Navigation flow:**")
  lines.push("1. Find the resource you need in the list below")
  lines.push("2. Read `references/resources/<name>.md` to see available operations")
  lines.push("3. Read `references/operations/<operationId>.md` for full details")
  lines.push("4. If an operation references a schema, read `references/schemas/<Name>.md`", "")
  lines.push("## Base URL", "")
  for (const s of doc.servers ?? []) lines.push(`- \`${s.url}\` — ${s.description ?? ""}`)
  lines.push("")
  lines.push("## Conventions", "")
  lines.push("- No authentication: the engine listens on `127.0.0.1` only; never expose it publicly.")
  lines.push("- One engine per data directory. A second process exits instead of sharing the ledger.")
  lines.push("- All writes take a client-generated `id`; the server never auto-increments.")
  lines.push("- `POST /api/cash-flows` and `POST /api/import` return 409 with `code: \"DUPLICATE_ID\"` when an `id` already exists. Do not retry the same id as a new record.")
  lines.push("- `GET /api/state` returns the entire database in one call.")
  lines.push("- A 500 with `code: \"LEDGER_UNREADABLE\"` means `db.json` cannot be read. Stop retrying and show the user the `error` message; do not overwrite or restore the file yourself.")
  lines.push("- Analysis progress streams over SSE at `GET /api/analysis/{month}/stream`.")
  lines.push("- The engine never infers cash-flow `accountId` from notes. When you record or backfill cash flows, `GET /api/cash-flows/account-inference` first and follow the returned `prompt`. The prompt does not depend on cash-flow history: judge each row from that row's own fields and the current cash-account list. Confirm with the user before `POST /api/cash-flows/tag-accounts`.", "")
  lines.push("## Cash flow account inference", "")
  lines.push("Only a local agent infers funding accounts. The UI and engine do not.", "")
  lines.push("1. `GET /api/cash-flows/account-inference` (optional `month=YYYY-MM`)")
  lines.push("2. Follow `prompt`. Do not scan other cash flows to invent keyword rules.")
  lines.push("3. New records: `POST /api/cash-flows` with the inferred `accountId`, or omit it when unsure and no default applies.")
  lines.push("4. History: show the proposed tags, wait for confirmation, then `POST /api/cash-flows/tag-accounts`.", "")
  lines.push("## Resources", "")
  for (const [tag, ops] of tagGroups) {
    lines.push(`- **${tag}** → ${mdLink(`references/resources/${slug(tag)}.md`, `references/resources/${slug(tag)}.md`)} (${ops.length} ops)`)
  }
  lines.push("")
  return lines.join("\n")
}

// —— 写出 ——
function ensureDir(p) { mkdirSync(p, { recursive: true }) }
function write(relPath, content) {
  const full = join(OUT, relPath)
  ensureDir(dirname(full))
  writeFileSync(full, content, "utf-8")
}

ensureDir(OUT)
const tagGroups = new Map()
for (const op of operations) {
  if (!tagGroups.has(op.tag)) tagGroups.set(op.tag, [])
  tagGroups.get(op.tag).push(op)
}

write("SKILL.md", renderSkillMd(tagGroups))
for (const [tag, ops] of tagGroups) {
  write(`references/resources/${slug(tag)}.md`, renderResource(tag, ops))
}
for (const op of operations) {
  write(`references/operations/${op.opId}.md`, renderOperation(op))
}
for (const [name, schema] of Object.entries(doc.components?.schemas ?? {})) {
  write(`references/schemas/${name}.md`, renderSchema(name, schema))
}

// 原始规范也随 skill 一起带上，方便 agent 查阅完整定义
write("references/openapi.yaml", require("node:fs").readFileSync(SPEC, "utf-8"))

const fileCount = operations.length + tagGroups.size + Object.keys(doc.components?.schemas ?? {}).length + 2
console.log(`[OK] 生成 skill: ${OUT}`)
console.log(`     ${operations.length} operations / ${tagGroups.size} resources / ${Object.keys(doc.components?.schemas ?? {}).length} schemas`)
console.log(`     ${fileCount} files total`)
