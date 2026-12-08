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
    // 忽略后端数据文件：每次保存都会写 db.json，
    // 若不忽略会触发 Vite 整页刷新（视图被重置、表单状态丢失）
    watch: {
      ignored: ["**/server/data/**"],
    },
    proxy: {
      "/api": "http://127.0.0.1:3001",
    },
  },
  preview: {
    host: true,
    allowedHosts: true,
    port: 5174,
    strictPort: true,
    // preview 不会继承 server.proxy，单独配一份，否则 npm run preview 时接口全 404
    proxy: {
      "/api": "http://127.0.0.1:3001",
    },
  },
})
