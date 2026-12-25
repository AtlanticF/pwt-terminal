# Set up PWT for your AI coding agent

Use this playbook so the agent can run the **local data engine**, call the **JSON API**, and optionally work on the **static UI** in this repository. The ledger never leaves the user's machine (`~/.pwt-terminal/db.json`).

## How to run

Perform steps yourself when shell or file access is available. Pause only for user authentication, approval, or UI actions you cannot perform. Do not merely return commands for the user to copy.

Data directory priority: `--data-dir` > `PWT_DATA_DIR` > `~/.pwt-terminal/`.

## 1. Install and run the local engine

Check Node.js (≥ 18), then install the CLI:

```sh
node --version
npm install -g pwt-terminal@latest
pwt-terminal version
```

Start the engine (default `http://127.0.0.1:3001`):

```sh
pwt-terminal serve
```

Verify health:

```sh
curl -s http://127.0.0.1:3001/api/health
```

Custom data directory:

```sh
pwt-terminal serve --data-dir /path/to/data
```

Upgrade global install later:

```sh
pwt-terminal update
```

## 2. Add the `pwt-api` Agent Skill

The skill lives in the repository at `docs/skills/pwt-api/` (OpenAPI-derived, on-demand `references/`).

From a clone of [pwt-terminal](https://github.com/AtlanticF/pwt-terminal):

1. Read `docs/skills/pwt-api/SKILL.md` — navigation and conventions.
2. Install or symlink that folder into the user's agent skills path (Cursor, Codex, Claude, etc.) without removing unrelated skills.
3. For API changes, regenerate with `node docs/generate-skill.mjs` and keep `docs/openapi.yaml` in sync.

Base URL for all `/api/*` calls while developing: `http://127.0.0.1:3001`.

## 3. OpenAPI (machine-readable contract)

Full spec (fetch as needed):

```text
https://raw.githubusercontent.com/AtlanticF/pwt-terminal/main/docs/openapi.yaml
```

High-signal endpoints:

- `GET /api/health` — probe engine, returns data directory path
- `GET /api/state` — full ledger snapshot
- `GET /api/cash-flows/account-inference` — prompt and context for funding-account inference; the engine never infers `accountId` itself
- Writes use client-generated `id` fields; no auth (local trust only)

Never expose the local engine to the public internet.

## 4. Static UI (optional)

Production UI: `https://pwt.toymusic.cn` — static Vite build; it expects the user's own engine on loopback. CORS and `Access-Control-Allow-Private-Network` are enabled for browser → `127.0.0.1` access.

Develop UI + API together:

```sh
git clone https://github.com/AtlanticF/pwt-terminal.git
cd pwt-terminal
npm ci
npm run dev
```

Offline single package:

```sh
npm run build && npm run serve
# open http://127.0.0.1:3001
```

## 5. AI analysis (optional)

Model config is stored locally at `~/.pwt-terminal/ai-config.json` on the machine running the engine — not in cloud env vars. Without a key, monthly analysis falls back to local rules.

## Completion

Report verified state:

```text
▲ PWT agent setup is ready
CLI: <version> (`pwt-terminal version`)
Engine: <reachable|not running> http://127.0.0.1:3001/api/health
Data dir: <path from health>
Skill: pwt-api installed at <path|blocked: reason>
OpenAPI: fetched|local docs/openapi.yaml
UI: https://pwt.toymusic.cn + local engine on same machine
```

## Sources

- Repository: https://github.com/AtlanticF/pwt-terminal
- Agent skill: `docs/skills/pwt-api/SKILL.md`
- OpenAPI: `docs/openapi.yaml`
- Human docs: `README.md`, `docs/README.zh-CN.md`