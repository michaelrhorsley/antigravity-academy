# Reference Contracts & Troubleshooting Guide

If you get stuck on a verification check during **Antigravity Academy**, use this reference to double-check the exact file paths and JSON contracts expected by the Course Portal's live verifier.

---

## 1. LifeSync HTTP API Contracts (`workspace/src/server.js`)

| Module | Endpoint | Expected Behavior |
| --- | --- | --- |
| 1 | `GET /api/health` | Returns `200` with `{ ok: true, app: "LifeSync", aiMode: "gemini" \| "local" }` |
| 3 | `GET /api/items` | Returns `200` with `{ items: [...] }` read via `store.readDb()` |
| 3 | `POST /api/items` | Creates a fixed or flexible item with an `id`, saves via `store.writeDb()`, returns `201` with `{ item }` |
| 3 | `PATCH /api/items/:id` | Updates item fields, saves, returns `200` with `{ item }` (`404` if not found) |
| 3 | `DELETE /api/items/:id` | Removes item, saves, returns `200` with `{ deleted: true }` (`404` if not found) |
| 3 | `GET /api/preferences` | Returns `200` with `{ preferences: { wakeTime, sleepTime, focusNotes } }` |
| 3 | `PUT /api/preferences` | Updates preferences, saves, returns `200` with `{ preferences }` |
| 4 | `POST /api/schedule/generate` | Generates conflict-free weekly blocks via `src/gemini.js` (respecting `LIFESYNC_FORCE_LOCAL=1`), saves to `store.writeDb()`, returns `200` with `{ schedule: { generatedAt, provider, summary, blocks } }` |
| 4 | `GET /api/schedule` | Returns `200` with `{ schedule }` |
| 5 | `POST /api/schedule/adjust` | Accepts `{ instruction }`, updates blocks without overlaps via Gemini or local fallback, persists, returns `200` with `{ schedule }` |
| 5 | `GET /api/summary` | Returns `200` with `{ totalScheduledMinutes, totalFreeMinutes, byCategory, byDay }` |

---

## 2. Antigravity Customization Paths (`workspace/`)

- **Module 4 — Rules:** `workspace/GEMINI.md`
- **Module 5 — Skill:** `workspace/.agents/skills/lifesync-feature/SKILL.md` + `scripts/verify-app.sh`
- **Module 6 — Stdio MCP Server:** `workspace/mcp/lifesync-mcp.js`
  - Must respond to JSON-RPC `initialize`, ignore `notifications/initialized`, list `get_schedule_overview`, `add_life_item`, and `generate_schedule` in `tools/list`, and execute them in `tools/call`.
  - Never write non-JSON text to `stdout` (use `console.error()` for debug logs).
- **Module 7 — Lifecycle Hook:** `workspace/.agents/hooks.json` + `workspace/.agents/scripts/guard-secrets.js`
  - `PreToolUse` matcher: `"run_command"`
  - Reads stdin JSON (`payload.toolCall?.args?.CommandLine`), exits `0`, writes `{"decision":"deny","reason":"..."}` for `git add .env` / `rm -rf data/db.json` and `{"decision":"allow"}` for safe commands like `npm test`.
- **Module 8 — Native Antigravity Plugin:** `workspace/.agents/plugins/lifesync-kit/`
  ```text
  .agents/plugins/lifesync-kit/
  ├── plugin.json          # {"name": "lifesync-kit", "author": "..."}
  ├── hooks.json           # MUST be at plugin root (not inside hooks/)
  ├── mcp_config.json      # {"mcpServers": {"lifesync": {"command": "node", "args": [...]}}}
  ├── scripts/
  │   └── guard-secrets.js
  ├── rules/
  │   └── AGENTS.md
  └── skills/
      └── lifesync-feature/
          ├── SKILL.md
          └── scripts/
              └── verify-app.sh
  ```
  Validate anytime with:
  ```bash
  agy plugin validate .agents/plugins/lifesync-kit
  ```
