import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    // 监听所有网卡，局域网设备才能通过 192.168.31.x:5174 访问；
    // 只想本机访问就改回 "127.0.0.1"
    host: true,
    // 允许通过局域网 IP / 主机名访问（Vite 默认的 host 检查会拦掉非 localhost 的请求）
    allowedHosts: true,
    // 固定前端端口；strictPort 保证被占用时直接报错，而不是悄悄换成 5175
    port: 5174,
    strictPort: true,
  },
  preview: {
    host: true,
    allowedHosts: true,
    port: 5174,
    strictPort: true,
  },
})
