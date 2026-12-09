# PWT · Private Wealth Terminal

> 本地优先的个人财富终端 —— 资产、现金流、月度扎账与对账，一台机器上闭环。
> 英文缩写 **PWT**，仓库与包名统一为 `pwt-terminal`。

架构：**云端静态 UI + 本地数据引擎**。前端是纯静态 Vite 构建产物，可部署到 Vercel；
后端是零依赖的 Node 服务（`server/index.mjs`，默认端口 3001），数据只存在本机
`~/.pwt-terminal/db.json` 与 `ai-config.json`。浏览器通过完整地址直连本机引擎，
无需 Vite 代理；未启动本地服务时页面显示引导卡片，启动后 2 秒内自动进入，无需刷新。

> [!IMPORTANT]
> 数据目录默认在用户主目录 `~/.pwt-terminal/`，不在代码仓库内；密钥文件含明文 API Key，
> 仓库里没有任何真实账目。旧 `server/data/` 数据会在首次启动时自动复制迁移（原文件保留）。
> 目录优先级：`--data-dir <path>` > `PWT_DATA_DIR` > `~/.pwt-terminal/`。

```bash
npm run dev                       # 同时起后端(3001) 与前端(5174)，打开 http://127.0.0.1:5174
npm run build && npm run serve    # 离线单包：打开 http://127.0.0.1:3001 即可使用完整界面
npx pwt-terminal serve            # 临时运行本地引擎（未发布时需 npm link）
npm install -g pwt-terminal && pwt-terminal serve  # 全局安装后运行
node server/index.mjs --data-dir ./custom-data     # 自定义数据目录
```

## 首次上手（欢迎页 + 上手进度）

- 首次打开会显示**欢迎页**：讲清「数据只在本地、四步闭环」，右侧四步图可 hover 查看每步说明；点「进入终端」后写入 localStorage，不再重复出现。
- 侧栏底部常驻**「上手进度」**清单，5 个步骤的完成状态**完全由真实数据派生**（不是假勾选）：
  认识终端 / 录入资产 / 记录现金流 / 月度扎账 / 对账核验。点任一步直达对应模块。
- 侧栏底部菜单 →「重新查看引导」可随时再看欢迎页。

## 给 Agent 接入：OpenAPI + Skill

服务端接口按 **OpenAPI 3.1** 规范维护在 [`docs/openapi.yaml`](docs/openapi.yaml)
（28 个路径 / 39 个操作 / 27 个 schema，全部 `$ref` 已校验可解析），涵盖全部 `/api/*` 路由、
请求/响应结构、SSE 进度流约定与错误模型。修改后端路由后请同步更新此文件。

可用 [openapi-to-skills](https://github.com/neutree-ai/openapi-to-skills) 把它转成 Agent Skill，
让 agent 按需读取接口文档而非一次性吞下整份规范：

```bash
# 方式一：官方 CLI（需要网络）
npx openapi-to-skills ./docs/openapi.yaml -o ./docs/skills
```

若受限环境装不上官方 CLI（安全删除 shim 会拦截 npm 对 `.bin/yaml` 的 rename），
用仓库自带的等价生成器，产物布局与官方一致，可重复运行：

```bash
node docs/generate-skill.mjs          # 生成 docs/skills/pwt-api/
cp -R docs/skills/pwt-api ~/.workbuddy/skills/pwt-api   # 安装到 WorkBuddy
```

生成结果：`SKILL.md` + `references/{resources(12),operations(39),schemas(27)}`，
共 77 个按需加载文件 + 一份原始规范副本，agent 加载 SKILL.md 后按导航逐级读取。

## 账单拆分

驾驶舱「账单流」里，鼠标悬停某笔流水会出现「拆分」按钮：把一笔账按用途切成多笔，
分别归类与写备注，便于月度分析把「必要 / 非必要」算准。

- 弹窗默认均分为 2 笔，可增删行、改分类 / 金额 / 备注
- 合计必须**严格等于原金额**（按「分」比较），否则提交按钮禁用并提示还差 / 超出多少
- 拆分后原记录被原子替换；新记录沿用原日期、类型与记录时间 `recordedAt`
- 后端接口 `POST /api/cash-flows/{id}/split`，任一笔非法则整批拒绝、不落盘

## 现金流分类自定义

现金流页「现金流入 / 流出明细」右上角的「分类管理」可以自己维护分类：

- **新增**：流入 / 流出各自一行输入框，回车或点「添加」即可（单侧最多 60 个，名称 ≤ 16 字）
- **重命名**：铅笔图标就地改；改名会**同步改写历史流水**的分类值，不会留下孤儿分类
- **排序**：上下箭头调整下拉里的展示顺序
- **删除**：显示「N 笔 / 未使用」的使用量；删除时把在用流水自动转移到「其他收入 / 其他支出」
  （列表里没有「其他」时落到第一个分类），因此永远不会出现流水指向已删除分类
- **恢复默认**：一键回到内置分类（已录入流水的分类名保持原样，不改写）
- 分类存在 `~/.pwt-terminal/db.json` 的 `cashFlowCategories`；为 `null` 即表示使用内置默认

CSV 导入（导入账单 → 现金流模板）也按当前生效的自定义分类校验，
不在清单里的分类会退回「其他收入 / 其他支出」。

接口：`GET / PUT / DELETE /api/cash-flow-categories`，
PUT 可带 `rename: { type, from, to }`，返回 `renamed` 表示改写了多少笔流水。

## 分类拆分

现金流页还有一块**分类拆分**（环形图），口径同样跟随月份筛选：

- 右上角可切 **流出 / 流入**
- 环形图默认高亮第一块，鼠标移到右侧列表或点扇区会切换高亮；圆心显示该分类金额与占比
- 右侧列表给出：分类 / 笔数 / 金额 / 占比，最多 8 项，多出来的合并成「其余 N 类」（不可筛选）
- **点列表里的分类**，下方明细表就只显示该分类（再点一次取消）；切换月份会自动清掉
- 配色用 `--color-chart-1..5`，超过 5 类时用 `color-mix` 调透明度再排一轮，避免相邻块撞色

## 每日统计

现金流页在「月度分析」和「明细表」之间有一块**每日统计**，口径跟随上方的月份筛选：

- 四个指标：有流水天数、**日均流出**（合计流出 ÷ 口径内自然日数）、
  **单日最高流出**（哪天、几笔）、日均净额（附带「净额为正的天数」）
- 折柱混合图：每日流入 / 流出（柱）与当日净额（线）；超过 31 天只画最近 31 天
- 逐日清单：日期 / 笔数 / 流入 / 流出 / 净额，按日期倒序，可滚动
- **点任意一天**，下方「现金流入 / 流出明细」就只显示那天的流水（再点一次取消）；
  切换月份会自动清掉这个按日筛选

自然日数的口径：单月取当月天数，当月未结束按已过天数算；
「全部月份」取首末流水的日期跨度。计算在 `src/lib/daily.ts`，UI 在 `src/components/daily-stats.tsx`。

## 记录时间（`recordedAt`）

每笔现金流除了业务发生日期 `date`，还带一个**记录时间** `recordedAt`，格式 `YYYY-MM-DD HH:mm:ss`
（本地时区），表示这笔流水「什么时候被录进系统」。

- 录入弹窗里默认填当前时刻，可以手动改（`datetime-local`，秒位补 00）
- 编辑已有记录时不改动记录时间，后端也会优先沿用库里的原值
- 表格里新增「记录时间」一列
- CSV 模板第 6 列是可选的「记录时间」，留空按导入时刻算
- **历史数据自动回填**：老记录的 id 形如 `CF-<13位毫秒时间戳>[-<随机>]`，
  后端启动时按这个时间戳补一次；补不出来的退回业务日期 00:00:00。
  回填逻辑在 `server/index.mjs` 的 `ensureRecordedAt()`，只写一次。

## 月度现金流分析（AI / 本地规则）

现金流页顶部可切换「统计月份」，选中某个月后可生成该月分析：

- 每笔现金流出按 **必要 / 中等必要 / 非必要** 三档分级（结合备注语义）
- 给出结余率、刚性现金、可压缩空间、分类拆解与「发现 / 风险 / 动作」
- **月中未结束也能分析**：会按已过天数外推全月，并标注为阶段性快照
- 结果按月份存在 `~/.pwt-terminal/db.json` 的 `monthlyAnalyses` 里，可随时「重新分析」

### 接入大模型

两种方式，二选一即可（界面保存的优先）：

1. **界面配置（推荐）**：现金流页右上角或月度分析卡片右上角的「AI 设置」，
   填写 BASE URL / 模型名 / API Key，点「发送 hello 测试」验证连通后保存。
   配置写入 `~/.pwt-terminal/ai-config.json`，立即生效，无需重启。
   API Key 只写本地，接口返回的永远是掩码（如 `sk-tes******abcd`）。
2. **环境变量**：复制 `server/.env.example` 为 `server/.env` 并填写（重启后端生效）：

```
AI_BASE_URL=https://api.deepseek.com/v1   # 也支持 moonshot / 通义兼容模式 / OpenAI
AI_API_KEY=sk-xxx
AI_MODEL=deepseek-chat
```

优先级：界面保存（本次进程）> 环境变量 / `.env` > 界面保存（落盘文件）。

### 为什么不会超时（性能设计）

早期版本把整月流水一次性塞给模型，输出很长，重推理模型（qwen3-max / deepseek-reasoner）
经常 90 秒超时。现在拆成四层：

1. **分批分级**：默认每批 12 笔流出（`AI_CHUNK_SIZE`），批数上限 12（`AI_MAX_CHUNKS`）。
2. **批次并发**：默认 3 条车道同时跑（`AI_CONCURRENCY`），总耗时≈单批时间。
3. **紧凑输出**：分级阶段不要求 JSON，模型按 `id|level|reason` 每行一条输出，
   输出 token 大幅减少；解析同时兼容 JSON 回退。叙事阶段才用 JSON，且输入是聚合数据。
4. **超时与重试**：单次默认 120 秒（界面可调），超时自动重试一次（4xx 不重试），
   仍失败则该批用本地规则补位，其余批次照常——不会整份结果丢掉。

进度通过 SSE 推送：`GET /api/analysis/{month}/stream?force=1`，
事件为 `progress` / `result` / `fail`，前端用 EventSource 收，失败自动回退同步 POST。

未配置 Key 时自动使用**本地规则引擎**（备注关键词 + 分类基线），返回完全相同的结构，
只是文案为模板生成；模型调用失败（非法 JSON、401、404、超时）也会自动回退并在结果里给出提示。

所有金额、占比、健康分由服务端确定性公式计算，模型只负责定性判断与文案，
避免模型算错账。结构定义：`src/data/analysis.ts`（前端）× `server/analysis.mjs`（服务端）。

---

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
