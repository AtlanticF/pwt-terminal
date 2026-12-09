/** 写入剪贴板：优先 Clipboard API，失败时用 execCommand 回退（HTTP / 旧浏览器）。 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof document === "undefined") return false

  if (window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // fall through
    }
  }

  try {
    const area = document.createElement("textarea")
    area.value = text
    area.setAttribute("readonly", "")
    area.style.position = "fixed"
    area.style.top = "0"
    area.style.left = "0"
    area.style.width = "2em"
    area.style.height = "2em"
    area.style.padding = "0"
    area.style.border = "none"
    area.style.outline = "none"
    area.style.boxShadow = "none"
    area.style.background = "transparent"
    document.body.appendChild(area)
    area.focus()
    area.select()
    area.setSelectionRange(0, text.length)
    const ok = document.execCommand("copy")
    document.body.removeChild(area)
    return ok
  } catch {
    return false
  }
}