#!/usr/bin/env node
// PWT local data engine CLI
//   pwt-terminal serve [--data-dir <path>]
//   pwt-terminal version | update

import { spawn } from "node:child_process"
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = dirname(fileURLToPath(import.meta.url))
const PKG = JSON.parse(readFileSync(join(__dirname, "../package.json"), "utf8"))

function printHelp() {
  console.log(`PWT · Private Wealth Terminal — local data engine

Usage:
  pwt-terminal serve [--data-dir <path>]   Start local API (default port 3001)
  pwt-terminal version                     Print CLI version
  pwt-terminal update                      Upgrade global install via npm

Aliases:
  pwt-terminal -v | --version              Same as version
  pwt-terminal -h | --help                 Show this help

Data directory: --data-dir > PWT_DATA_DIR > ~/.pwt-terminal`)
}

function runUpdate() {
  console.log("[PWT] Updating global pwt-terminal via npm…")
  const child = spawn(
    "npm",
    ["install", "-g", `${PKG.name}@latest`],
    { stdio: "inherit", shell: process.platform === "win32" }
  )
  child.on("error", (err) => {
    console.error(`[PWT] update failed: ${err.message}`)
    process.exit(1)
  })
  child.on("exit", (code) => {
    process.exit(code === 0 ? 0 : code ?? 1)
  })
}

const argv = process.argv.slice(2)
const command = argv[0]

if (!command || command === "serve") {
  if (command === "serve") process.argv.splice(2, 1)
  await import("./index.mjs")
} else if (command === "version" || command === "-v" || command === "--version") {
  console.log(`${PKG.name} ${PKG.version}`)
  process.exit(0)
} else if (command === "update") {
  runUpdate()
} else if (command === "--help" || command === "-h" || command === "help") {
  printHelp()
  process.exit(0)
} else if (command.startsWith("-")) {
  console.error(`[PWT] Unknown option: ${command} (try --help)`)
  process.exit(1)
} else {
  console.error(`[PWT] Unknown command: ${command} (try: serve, version, update)`)
  process.exit(1)
}