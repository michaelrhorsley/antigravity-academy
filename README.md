# Antigravity Academy: Zero to Shipped

An interactive, hands-on Linux training course (**7.5 hours**, under the 8-hour mark) designed for **beginner coders** to master **Google Antigravity CLI (`agy`)** and modern AI-assisted software engineering.

By the end of the course, you will have built and shipped **LifeSync** — a working weekly & daily **AI Time Management and Schedule Planner** backed by the **Gemini API** (with an automatic offline local scheduler fallback) — and created a complete suite of Antigravity customizations:

- **Git Basics & Secret Hygiene** (`git init`, branching, diffs, `.gitignore`, protecting `.env`)
- **Slash Commands & Workflows** (`/plan`, `/grill-me`, `/fast`, `/compact`, `/rewind`, `/learn`, `@`, `!`)
- **Workspace Rules** (`GEMINI.md` / `AGENTS.md`)
- **Custom Skills** (`.agents/skills/<name>/SKILL.md` + helper scripts)
- **Connectors / MCP Servers** (a real local Stdio Model Context Protocol server wired to `agy`)
- **Lifecycle Hooks** (`.agents/hooks.json` `PreToolUse` safety guardrail protecting `.env` and data)
- **Shareable Plugins** (`.agents/plugins/lifesync-kit/plugin.json` verified with `agy plugin validate`)

---

## Prerequisites (Linux)

- **Node.js 18+** (tested on Node.js 22 LTS — zero external `npm` packages needed!)
- **Git** (`git --version`)
- **Antigravity CLI (`agy`)** installed and signed in (`agy --help`)
- *(Optional)* A free **Gemini API key** from [Google AI Studio](https://aistudio.google.com/) for live AI scheduling in Module 4+ (the app includes a built-in deterministic local scheduler fallback so every lesson and test works offline even without a key).

---

## Quick Start (2 Minutes)

### 1. Clone the Repository
```bash
git clone https://github.com/michaelrhorsley/antigravity-academy.git
cd antigravity-academy
```

### 2. Launch the Course Portal
From the `antigravity-academy/` directory:

```bash
npm start
```

Open your browser to **http://localhost:4321**.

### 3. Open a Second Terminal for Your Workspace
All of your hands-on coding happens inside this repository's `workspace/` folder:

```bash
cd antigravity-academy/workspace
agy
```

Follow the interactive modules in the Course Portal, run `agy` in `workspace/`, and click **Verify My Work** at the end of each module for instant automated feedback!

---

## Useful Commands

| Command | What it does |
| --- | --- |
| `npm start` | Starts the Course Portal on `http://localhost:4321` (`PORT=4321`) |
| `npm test` | Runs the Course Portal & validator test suite |
| `npm run workspace:start` | Starts the LifeSync app on `http://localhost:3000` |
| `npm run workspace:test` | Runs LifeSync's unit tests inside `workspace/` |
