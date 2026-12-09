// PWT 本地数据目录配置（前后端分离架构的单一事实来源）
// 优先级：--data-dir <path> > PWT_DATA_DIR > ~/.pwt-terminal

import { copyFileSync, existsSync, mkdirSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, isAbsolute, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

export const SERVER_DIR = dirname(fileURLToPath(import.meta.url))
export const PROJECT_ROOT = resolve(SERVER_DIR, "..")

/** 解析生效的数据目录；相对路径按当前工作目录解析（CLI 习惯） */
export function resolveDataDir(argv = process.argv, env = process.env) {
  const flag = argv.indexOf("--data-dir")
  if (flag !== -1) {
    const value = argv[flag + 1]
    if (value && !value.startsWith("-")) {
      return isAbsolute(value) ? value : resolve(process.cwd(), value)
    }
  }
  if (env.PWT_DATA_DIR) {
    const value = env.PWT_DATA_DIR
    return isAbsolute(value) ? value : resolve(process.cwd(), value)
  }
  return join(homedir(), ".pwt-terminal")
}

export const DATA_DIR = resolveDataDir()
export const DATA_FILE = join(DATA_DIR, "db.json")
export const AI_CONFIG_FILE = join(DATA_DIR, "ai-config.json")
export const ENV_FILE = join(SERVER_DIR, ".env")
export const DIST_DIR = join(PROJECT_ROOT, "dist")

/**
 * 建目录，并从旧代码目录 server/data 复制历史数据（旧文件保留作备份）。
 * 返回本次迁移的文件名列表，供启动日志打印。
 */
export function ensureDataDir() {
  mkdirSync(DATA_DIR, { recursive: true })
  const legacyDir = join(SERVER_DIR, "data")
  const pairs = [
    [join(legacyDir, "db.json"), DATA_FILE],
    [join(legacyDir, "ai-config.json"), AI_CONFIG_FILE],
  ]
  const migrated = []
  for (const [from, to] of pairs) {
    if (!existsSync(to) && existsSync(from)) {
      copyFileSync(from, to)
      migrated.push(from)
    }
  }
  return migrated
}
