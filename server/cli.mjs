#!/usr/bin/env node
// PWT 本地数据引擎 CLI 入口
//   npx pwt-terminal serve [--data-dir <path>]
//   npm install -g pwt-terminal && pwt-terminal serve

const command = process.argv[2]

if (command === "--help" || command === "-h") {
  console.log(`PWT · Private Wealth Terminal — 本地数据引擎

用法：
  pwt-terminal serve [--data-dir <path>]   启动本地服务（默认端口 3001）
  node server/index.mjs [--data-dir <path>] 等效的直接启动方式

数据目录优先级：--data-dir > PWT_DATA_DIR > ~/.pwt-terminal`)
  process.exit(0)
}

if (command === "serve") {
  // 去掉子命令，让 config.mjs 按 --data-dir 的绝对位置解析参数
  process.argv.splice(2, 1)
} else if (command && !command.startsWith("-")) {
  console.error(`[PWT] 未知命令：${command}（可用命令：serve）`)
  process.exit(1)
}

await import("./index.mjs")
