/** Agent 一键接入：公开 playbook 地址与粘贴给 coding agent 的提示词 */

export const AGENT_GET_STARTED_PRODUCTION =
  "https://pwt.toymusic.cn/get-started.md"

export function resolveAgentGetStartedUrl(): string {
  if (typeof window === "undefined") return AGENT_GET_STARTED_PRODUCTION
  if (import.meta.env.DEV) {
    return `${window.location.origin}/get-started.md`
  }
  return AGENT_GET_STARTED_PRODUCTION
}

export function buildAgentSetupPrompt(url = resolveAgentGetStartedUrl()): string {
  return `Set up PWT for me. Fetch ${url} and follow it.`
}