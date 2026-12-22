'use strict';

/**
 * Antigravity Academy: Zero to Shipped
 * 8-Module Linux Curriculum (~7.5 hours total, <= 8 hours)
 * Capstone: LifeSync — AI Time Management & Weekly Schedule Planner
 */

const COURSE_META = {
  title: 'Antigravity Academy: Zero to Shipped',
  subtitle: 'Build LifeSync — an AI-powered weekly schedule planner — while mastering Antigravity CLI (agy)',
  capstoneName: 'LifeSync',
  targetPlatform: 'Linux',
  maxBudgetMinutes: 480,
};

const MODULES = [
  {
    id: 'mod-1',
    number: 1,
    title: 'Meet Antigravity CLI & AI Coding Basics',
    badge: 'Foundations',
    durationMinutes: 45,
    summary:
      'Learn how AI coding agents think and act, launch agy in your Linux terminal, explore the starter LifeSync codebase safely, and run your first automated test.',
    objectives: [
      'Understand the AI coding agent loop: Context -> Reasoning -> Tools -> Verification',
      'Launch Antigravity CLI (agy) inside workspace/ and use @file mentions, !shell shortcuts, and /help',
      'Run the starter LifeSync web app on http://localhost:3000 and pass the built-in smoke test',
    ],
    concepts: [
      {
        heading: 'What makes Antigravity different from a chat box?',
        body: 'A regular chatbot can only paste text back at you. Antigravity is an agent: it can read your real project files, edit code, run Linux terminal commands inside a sandbox, inspect test errors, and fix mistakes in a loop.',
        analogy:
          'Think of a chatbot like texting a friend for cooking advice, whereas Antigravity is a sous-chef standing right beside you in the kitchen who can read the recipe, chop vegetables, and taste the soup.',
      },
      {
        heading: 'Context Window, @ Mentions, and ! Commands',
        body: 'Every conversation has a finite memory called the context window. Instead of letting the AI guess which file you mean, type @ followed by a filename (like @src/server.js) to hand it exact context. Need to run a quick bash command without asking the AI? Prefix a line with ! (like !npm test).',
        analogy:
          'Using @ mentions is like pointing straight to page 4 of a manual instead of saying "find that paragraph somewhere in the binder."',
      },
      {
        heading: 'Essential Starter Slash Commands',
        body: 'Inside agy, typing / opens the slash command menu. Start with /help to see all commands, /usage to check your plan quota, /btw to ask a quick side question without derailing your main task, and /compact when a long session gets cluttered.',
      },
    ],
    steps: [
      {
        id: 'm1-s1',
        title: 'Inspect the workspace and run the starter smoke test',
        instructions:
          'Open a second Linux terminal, move into the workspace/ folder inside this repository (antigravity-academy/workspace), and run the starter test suite to verify Node.js works cleanly.',
        command: 'cd workspace && npm test',
      },
      {
        id: 'm1-s2',
        title: 'Launch the starter LifeSync app',
        instructions:
          'Start LifeSync and open http://localhost:3000 in your browser. Confirm you see the green "Server Online" pill. (Keep it running in a separate tab, or press Ctrl+C when ready to stop.)',
        command: 'npm start',
      },
      {
        id: 'm1-s3',
        title: 'Start Antigravity CLI and explore without editing',
        instructions:
          'In your workspace/ terminal, launch agy. Before ever asking an AI agent to write code, practice the golden rule: explore first! Ask agy to explain how the starter app works using @file mentions.',
        command: 'agy',
        prompt:
          'Read @src/server.js, @src/store.js, and @src/env.js. Explain in beginner-friendly terms how LifeSync starts up, loads environment variables, and stores data. Do not edit any files yet.',
        whyThisPrompt:
          'Naming exact files with @ saves context tokens, specifying "beginner-friendly terms" sets the explanation level, and saying "Do not edit any files yet" keeps exploration read-only.',
      },
      {
        id: 'm1-s4',
        title: 'Try /help, /usage, and the ! shell shortcut inside agy',
        instructions:
          'Inside agy, type /help to browse available slash commands, try /usage to check quota, and run !npm test to execute a terminal command directly.',
        prompt: '/help',
      },
    ],
    hints: [
      {
        level: 1,
        label: 'Nudge',
        text: 'Make sure your terminal working directory is inside antigravity-academy/workspace (run `pwd` to check) before running `npm test` or `agy`.',
      },
      {
        level: 2,
        label: 'Checklist',
        text: '1) `cd workspace` 2) `npm test` should report 1 passing test. 3) `npm start` serves LifeSync on port 3000. 4) Complete the 3-question quiz below and click Verify My Work.',
      },
      {
        level: 3,
        label: 'Example Terminal Flow',
        code: 'cd workspace\nnpm test\n# Expected: ✔ GET /api/health returns LifeSync health status\nagy',
      },
    ],
    quiz: [
      {
        id: 'm1-q1',
        question: 'Why is typing @src/server.js inside an agy prompt better than saying "check the server file"?',
        options: [
          'It compiles JavaScript into machine code faster',
          'It points Antigravity directly to the exact file path, reducing ambiguity and wasted context',
          'It permanently locks the file from being edited',
          'It uploads the file to GitHub automatically',
        ],
        correctIndex: 1,
        explanation:
          '@ mentions attach exact file context immediately so the agent does not have to search around or guess.',
      },
      {
        id: 'm1-q2',
        question: 'Which slash command summarizes a long conversation to free up context window space?',
        options: ['/compact', '/usage', '/rewind', '/btw'],
        correctIndex: 0,
        explanation:
          '/compact compresses earlier conversation history so the agent stays sharp and focused on long projects.',
      },
      {
        id: 'm1-q3',
        question: 'What does prefixing a line with ! (for example `!npm test`) do inside agy?',
        options: [
          'Forces the AI to delete the workspace',
          'Runs a standard Linux shell command directly in your workspace',
          'Marks the message as urgent for the model',
          'Exits Antigravity immediately',
        ],
        correctIndex: 1,
        explanation:
          'Starting a prompt line with ! runs a direct shell command right from the CLI wrapper.',
      },
    ],
  },
  {
    id: 'mod-2',
    number: 2,
    title: 'Git Basics, .env & Safe Iteration',
    badge: 'Version Control',
    durationMinutes: 55,
    summary:
      'Set up Git inside workspace/ as your AI safety net, learn why .env secrets must never enter Git history, create your first feature branch, review an AI diff, and make clean commits.',
    objectives: [
      'Initialize a standalone Git repository in workspace/ (which also anchors Antigravity customization discovery)',
      'Understand .gitignore and protect secrets (.env / GEMINI_API_KEY) and runtime databases (data/db.json)',
      'Create a feature branch, ask agy for a small UI improvement, inspect git diff, and commit cleanly',
    ],
    concepts: [
      {
        heading: 'Why Git is Your Best Friend When Coding with AI',
        body: 'AI agents move fast — which means a misunderstood prompt can change five files in ten seconds. Git gives you instant save points (commits), an X-ray view of every line changed (git diff), and safe sandboxes for new features (branches). If an AI edit goes sideways, you can roll back in one command.',
        analogy:
          'Git commits are like save slots in a video game before a boss fight: you never lose working progress.',
      },
      {
        heading: 'Why Secrets (.env) Must NEVER Be Committed to Git',
        body: 'In Module 4 you will optionally place a Gemini API key in workspace/.env. Once a secret is committed to Git, it stays in history even if you delete the file later. Always list .env in .gitignore and ship a safe template (.env.example) instead.',
      },
      {
        heading: 'Bonus: Why workspace/.git Matters for Antigravity',
        body: 'Antigravity discovers project rules, skills, hooks, and plugins by walking up from your current directory until it hits the nearest .git folder. Initializing Git inside workspace/ turns LifeSync into its own clean Antigravity project root.',
      },
    ],
    steps: [
      {
        id: 'm2-s1',
        title: 'Initialize Git inside workspace/ on branch main',
        instructions:
          'Make sure you are inside workspace/ (not the parent antigravity-academy/ folder!) and initialize Git with main as the default branch. Set your Git user.name and user.email if you have never configured Git on this Linux machine.',
        command:
          'cd workspace && git init -b main && git status',
      },
      {
        id: 'm2-s2',
        title: 'Inspect .gitignore and create your baseline commit',
        instructions:
          'Verify that .gitignore lists both .env and data/db.json. Stage the starter files and create your first clean baseline commit.',
        command:
          'cat .gitignore && git add . && git commit -m "chore: initial LifeSync starter workspace"',
      },
      {
        id: 'm2-s3',
        title: 'Create a feature branch for your first AI edit',
        instructions:
          'Never experiment straight on main when learning! Create and switch to a feature branch.',
        command: 'git switch -c feat/welcome-polish',
      },
      {
        id: 'm2-s4',
        title: 'Ask agy for a small UI polish, inspect git diff, and commit',
        instructions:
          'Launch agy in workspace/ and ask for a small visual tweak to public/index.html or public/styles.css. Afterward, review every line with `git diff`, run `npm test`, and commit your change.',
        prompt:
          'Look at @public/index.html and @public/styles.css. Add a friendly tagline banner in the hero section explaining how LifeSync turns fixed commitments and flexible goals into a balanced weekly plan. Keep changes small and clean.',
        whyThisPrompt:
          'Scoping the change to two files makes reviewing `git diff` effortless for a beginner.',
      },
      {
        id: 'm2-s5',
        title: 'Review the diff and commit on your feature branch',
        instructions:
          'Run `git diff` to see red (removed) and green (added) lines. When happy, stage and commit!',
        command:
          'git diff && npm test && git add public/ && git commit -m "feat: add LifeSync intro tagline banner"',
      },
    ],
    hints: [
      {
        level: 1,
        label: 'Nudge',
        text: 'If `git commit` complains about "Author identity unknown", configure it once: `git config user.name "Your Name"` and `git config user.email "you@example.com"`.',
      },
      {
        level: 2,
        label: 'Checklist',
        text: 'Verify expects: 1) workspace/.git exists, 2) .gitignore ignores .env and data/db.json (and .env is untracked), 3) at least 2 commits in git log, 4) a feature branch exists besides main, 5) clean `git status` (no uncommitted changes).',
      },
      {
        level: 3,
        label: 'Example Commands',
        code: 'cd workspace\ngit init -b main\ngit add .\ngit commit -m "chore: initial starter"\ngit switch -c feat/welcome-polish\n# ...make a small edit with agy...\ngit add .\ngit commit -m "feat: polish starter header"\ngit status',
      },
    ],
    quiz: [
      {
        id: 'm2-q1',
        question: 'What is the main purpose of running `git diff` after an AI agent edits your code?',
        options: [
          'To automatically publish your app to the internet',
          'To inspect every added and removed line before deciding whether to commit it',
          'To delete untracked files',
          'To install Node.js packages',
        ],
        correctIndex: 1,
        explanation:
          'Always review AI edits with `git diff` so you understand what changed and catch mistakes early.',
      },
      {
        id: 'm2-q2',
        question: 'Which file should NEVER be committed to Git?',
        options: ['.env.example', 'package.json', '.env', 'README.md'],
        correctIndex: 2,
        explanation:
          '.env holds private secrets like your GEMINI_API_KEY. Commit .env.example (without real keys) and keep .env in .gitignore.',
      },
      {
        id: 'm2-q3',
        question: 'Why do developers create a feature branch (`git switch -c feat/...`) before building a new feature?',
        options: [
          'It isolates work-in-progress changes so your main branch always stays stable and working',
          'Git refuses to save files on the main branch',
          'Branches double your CPU speed',
          'Antigravity only works on branches named feat',
        ],
        correctIndex: 0,
        explanation:
          'Feature branches let you iterate freely and merge back into main only once tests pass.',
      },
    ],
  },
  {
    id: 'mod-3',
    number: 3,
    title: 'Slash Commands & Core Life-Items Engine',
    badge: 'Slash Commands',
    durationMinutes: 60,
    summary:
      'Master /grill-me, /plan, and /fast in Antigravity CLI to design and build LifeSync\'s core Life Items & Preferences API and web UI — backed by JSON persistence and automated tests.',
    objectives: [
      'Use /grill-me to uncover edge cases before writing code',
      'Use /plan to review an implementation plan before letting agy edit files',
      'Build LifeSync\'s /api/items CRUD endpoints, /api/preferences endpoint, interactive UI forms, and automated tests',
      'Merge your finished feature branch cleanly back into main',
    ],
    concepts: [
      {
        heading: 'The Explore -> Plan -> Build -> Verify Loop',
        body: 'Beginners often jump straight into "build my whole app!" and get messy code. Senior AI engineers break work into a tight loop: explore existing files -> clarify edge cases (/grill-me) -> approve a step-by-step plan (/plan) -> let the agent build -> verify with automated tests (`npm test`).',
      },
      {
        heading: 'When to Use /grill-me vs. /plan vs. /fast',
        body: 'Use /grill-me when your requirements still have open questions (e.g., "How should flexible tasks store preferred times of day?"). Use /plan for multi-file features so you can approve the exact file changes first. Use /fast for tiny, obvious one-line tweaks.',
        analogy:
          '/grill-me is the architect asking you how many bedrooms you need; /plan is the blueprint; /fast is hanging a picture frame.',
      },
      {
        heading: 'Recovery Commands: /rewind and /compact',
        body: 'Took a wrong turn in your chat? /rewind lets you step back to an earlier turn in the conversation without starting from scratch. Context getting long? /compact summarizes history so the agent stays sharp.',
      },
    ],
    steps: [
      {
        id: 'm3-s1',
        title: 'Switch to main, merge Module 2, and start a new feature branch',
        instructions:
          'Bring your Module 2 polish into main, then branch off cleanly for Module 3.',
        command:
          'git switch main && git merge feat/welcome-polish && git switch -c feat/life-items',
      },
      {
        id: 'm3-s2',
        title: 'Run /grill-me to clarify LifeSync\'s data & UI edge cases',
        instructions:
          'Start agy in workspace/ and trigger /grill-me to align on how Fixed Commitments, Flexible Tasks/Goals, and Preferences should behave. Answer agy\'s questions one by one. When agy summarizes your choices and asks "Reply to confirm and I\'ll build it", do NOT just reply "yes" (or it will skip straight to coding) — instead, move to Step 3 and reply with the /plan prompt!',
        prompt:
          '/grill-me I want to build the Life Items & Preferences feature for LifeSync in @src/server.js, @src/store.js, and @public/. Users should manage fixed commitments (day, startTime, endTime), flexible goals (durationMinutes, sessionsPerWeek, preferredPeriod), and wake/sleep preferences persisted to data/db.json. Stop once we align on requirements — do not write code yet, because I will run /plan next.',
        whyThisPrompt:
          '/grill-me flips the conversation so Antigravity interviews you about validation, IDs, and UX before writing code, and telling it not to build yet makes the handoff into /plan clean.',
      },
      {
        id: 'm3-s3',
        title: 'Use /plan to design, approve, and build /api/items, /api/preferences & UI',
        instructions:
          'In the same agy session, reply directly with the /plan prompt below (this keeps all of your /grill-me decisions in context while asking agy to write a step-by-step plan first). Important: /plan does NOT write any code until you approve it — review the plan (or run /artifact to read it), reply "approve", and wait for agy to finish building and passing `npm test` before moving to Step 4!',
        prompt:
          '/plan Using the requirements we just agreed on, implement Life Items and Preferences in @src/server.js, @public/index.html, @public/app.js, @public/styles.css, and @test/app.test.js using zero external dependencies:\n1. GET /api/items -> returns { items: [...] }\n2. POST /api/items -> creates a fixed or flexible item with a generated id, saves via store.js, returns 201 with { item }\n3. PATCH /api/items/:id -> updates fields and returns 200 with { item } (404 if missing)\n4. DELETE /api/items/:id -> deletes item and returns 200 with { deleted: true } (404 if missing)\n5. GET /api/preferences and PUT /api/preferences -> reads/updates { wakeTime, sleepTime, focusNotes } and returns { preferences }\n6. Update the UI in public/ so users can view, add, and delete both fixed commitments and flexible goals, and save their wake/sleep preferences.\n7. Add node:test unit tests covering CRUD + preferences and verify with `npm test`.',
        whyThisPrompt:
          'Giving concrete API contracts and explicitly asking the agent to run `npm test` gives Antigravity a crystal-clear verification loop.',
      },
      {
        id: 'm3-s4',
        title: 'Restart LifeSync, try your upgraded app in the browser, and merge to main',
        instructions:
          'Once agy finishes building the approved plan, restart LifeSync so Node loads the updated `src/server.js`: if `npm start` is already running in another terminal tab, switch to that tab, press Ctrl+C to stop it, and run `npm start` again (if it was stopped, just run `npm start`). Open http://localhost:3000, add a real item from your life, refresh to prove persistence, then run the command below to test, commit, and merge to main.',
        command:
          'npm test && git add . && git commit -m "feat: add life items CRUD and preferences" && git switch main && git merge feat/life-items',
      },
    ],
    hints: [
      {
        level: 1,
        label: 'Nudge',
        text: 'Make sure POST /api/items returns HTTP 201 and includes the created item (either `{ item: {...} }` or the item object with an `id`), and persists to `store.readDb()` / `store.writeDb()`.',
      },
      {
        level: 2,
        label: 'Required API Contract',
        text: 'GET /api/items -> array or `{ items }`; POST /api/items -> 201 with created item (`id`); PATCH /api/items/:id -> 200 updated item; DELETE /api/items/:id -> 200; GET & PUT /api/preferences -> `{ wakeTime, sleepTime, focusNotes }` or `{ preferences }`.',
      },
      {
        level: 3,
        label: 'Quick Validation Check',
        code: '# Test your running server with curl:\ncurl -s http://localhost:3000/api/items | head -c 300\ncurl -s -X POST http://localhost:3000/api/items \\\n  -H "Content-Type: application/json" \\\n  -d \'{"title":"Evening Walk","kind":"flexible","category":"health","durationMinutes":30,"sessionsPerWeek":3,"preferredPeriod":"evening","priority":"medium"}\'',
      },
    ],
    quiz: [
      {
        id: 'm3-q1',
        question: 'What is the biggest benefit of using /plan before asking agy to build a multi-file feature?',
        options: [
          'It disables all tests so the build finishes faster',
          'You review the architecture and file changes before any code is modified, preventing wasted work',
          'It automatically deploys your app to production',
          'It removes the need for Git commits',
        ],
        correctIndex: 1,
        explanation:
          '/plan creates a reviewable design first so you can catch misunderstandings before edits happen.',
      },
      {
        id: 'm3-q2',
        question: 'When should you reach for /grill-me?',
        options: [
          'When you want Antigravity to interview you and surface missing requirements or edge cases',
          'When you want to delete your Git branch',
          'When you want to check your billing quota',
          'Only after an app is already deployed',
        ],
        correctIndex: 0,
        explanation:
          '/grill-me helps clarify fuzzy requirements one question at a time before implementation.',
      },
      {
        id: 'm3-q3',
        question: 'Why does asking agy to "run `npm test` to verify" dramatically improve code quality?',
        options: [
          'It lets the agent observe real test failures and self-correct before finishing',
          'It encrypts the JavaScript files',
          'It bypasses Node.js syntax checks',
          'It makes the browser cache clear automatically',
        ],
        correctIndex: 0,
        explanation:
          'Tight automated verification loops let agents catch and fix bugs immediately rather than guessing.',
      },
    ],
  },
  {
    id: 'mod-4',
    number: 4,
    title: 'Workspace Rules (GEMINI.md) & Gemini AI Scheduler',
    badge: 'Rules + Gemini AI',
    durationMinutes: 65,
    summary:
      'Teach Antigravity permanent project conventions with workspace/GEMINI.md, then build LifeSync\'s Gemini-powered Weekly & Daily Schedule Generator with an automatic offline fallback.',
    objectives: [
      'Create workspace/GEMINI.md to enforce architecture, coding style, testing, and API-key safety rules automatically',
      'Understand hierarchical rule discovery, context budgets, and /learn',
      'Build src/gemini.js calling the Gemini REST API via Node 22 native fetch (with a clean deterministic local fallback)',
      'Add GET /api/schedule, POST /api/schedule/generate, and an interactive Weekly/Daily Time-Block Calendar UI',
    ],
    concepts: [
      {
        heading: 'What Is GEMINI.md (Workspace Rules)?',
        body: 'Tired of repeating "use zero external npm packages, never hardcode API keys, and always run npm test" in every new chat? Put those guidelines in GEMINI.md (or AGENTS.md) at the root of your project. Antigravity automatically discovers and loads it on every session inside that folder and its subfolders!',
        analogy:
          'GEMINI.md is the team handbook pinned above the whiteboard that every new teammate reads on day one.',
      },
      {
        heading: 'Keep Rules Focused (Context Budget)',
        body: 'Rules load automatically on every turn, so keep GEMINI.md concise and project-specific (coding conventions, security rules, test commands). Save long, occasional step-by-step runbooks for Skills in Module 5! Tip: Whenever you correct agy during a session, you can run /learn to capture that lesson into a persistent rule.',
      },
      {
        heading: 'Calling Gemini Safely from Node.js + Local Fallback',
        body: 'Node 22 includes native `fetch()`, so calling the Gemini REST API (`generativelanguage.googleapis.com/v1beta/models/<model>:generateContent`) takes ~30 lines of plain JavaScript with zero SDK installs. By building a clean local conflict-free scheduler fallback whenever `GEMINI_API_KEY` is empty (or `LIFESYNC_FORCE_LOCAL=1`), your app works offline and automated tests stay instant and free!',
      },
    ],
    steps: [
      {
        id: 'm4-s1',
        title: 'Create a feature branch for Rules + AI Scheduler',
        instructions: 'Start a clean Git branch for Module 4.',
        command: 'git switch -c feat/gemini-scheduler',
      },
      {
        id: 'm4-s2',
        title: 'Create workspace/GEMINI.md with LifeSync project rules',
        instructions:
          'Use agy (or your editor) to create `workspace/GEMINI.md` defining clear rules: 1) Zero external npm dependencies (Node 22 stdlib + vanilla HTML/CSS/JS only), 2) Never hardcode or log `GEMINI_API_KEY` — always read from `process.env`, 3) Always keep `LIFESYNC_DB_PATH` and `LIFESYNC_FORCE_LOCAL=1` working for isolated offline tests, 4) Always add tests in `test/app.test.js` and run `npm test`.',
        prompt:
          'Create @GEMINI.md at the root of this workspace with concise, clear project rules for LifeSync: zero external npm dependencies (Node.js built-ins and vanilla JS only), never hardcode or log GEMINI_API_KEY, keep LIFESYNC_DB_PATH and LIFESYNC_FORCE_LOCAL=1 working for deterministic tests, keep JSON API contracts consistent, and always run `npm test` after edits.',
        whyThisPrompt:
          'Once GEMINI.md exists, every future agy session in workspace/ automatically obeys these guardrails without repeating them.',
      },
      {
        id: 'm4-s3',
        title: 'Build the Gemini Scheduler Backend + Weekly Time-Block UI',
        instructions:
          'Notice how you no longer have to repeat your zero-dependency or testing rules — GEMINI.md handles it! Run the /plan prompt below, review the plan agy creates, reply "approve", and wait for agy to finish building and passing `npm test`.',
        prompt:
          '/plan Build the LifeSync AI Schedule Generator following our project rules in @GEMINI.md:\n1. Create @src/gemini.js that reads GEMINI_API_KEY and GEMINI_MODEL (default "gemini-2.5-flash") from process.env. When GEMINI_API_KEY is set and LIFESYNC_FORCE_LOCAL !== "1", call the Gemini REST API generateContent endpoint using native fetch with responseMimeType "application/json" to build a conflict-free weekly schedule respecting fixed commitments, flexible task durations/sessionsPerWeek/preferredPeriod, and wakeTime/sleepTime.\n2. Include a clean deterministic local scheduler fallback (used when no API key is set, LIFESYNC_FORCE_LOCAL=1, or if the Gemini call fails) that places all fixed commitments first and schedules every flexible item into conflict-free time blocks within wakeTime..sleepTime across Mon-Sun.\n3. Add GET /api/schedule and POST /api/schedule/generate in @src/server.js, persisting `{ generatedAt, provider: "gemini"|"local", summary, blocks: [{ id, title, day, startTime, endTime, category, kind, reason }] }` to store.js.\n4. Update @public/ to add a "Generate Schedule" button, weekly/daily time-block view (Mon-Sun), AI reasoning summary banner, and clear indicator showing whether Gemini API or Local Fallback generated the schedule.\n5. Add unit tests verifying schedule generation, zero time overlaps on the same day, and persistence.',
        whyThisPrompt:
          'Specifying the exact output JSON shape (`blocks` with `day`, `startTime`, `endTime`) ensures both Gemini and the local fallback feed the exact same UI cleanly.',
      },
      {
        id: 'm4-s4',
        title: '(Optional) Test live Gemini API with a free Google AI Studio key',
        instructions:
          'Want to see live Gemini scheduling right now? Copy `.env.example` to `.env`, paste a free key from aistudio.google.com into `GEMINI_API_KEY=...`, restart LifeSync (Ctrl+C in your `npm start` tab, then `npm start`), and click Generate Schedule! (Skipping this is totally fine — local fallback works everywhere; still restart `npm start` to load the new scheduler code.)',
        command: 'cp -n .env.example .env && git status',
      },
      {
        id: 'm4-s5',
        title: 'Run tests, verify .env is untracked, commit & merge',
        instructions:
          'Confirm `git status` does NOT show `.env`, run `npm test`, commit, and merge back to main.',
        command:
          'npm test && git status && git add . && git commit -m "feat: add GEMINI.md rules and Gemini weekly schedule generator" && git switch main && git merge feat/gemini-scheduler',
      },
    ],
    hints: [
      {
        level: 1,
        label: 'Nudge',
        text: 'Make sure `workspace/GEMINI.md` is placed directly at `workspace/GEMINI.md` (at least 120 characters of real project rules) and `src/gemini.js` references `GEMINI_API_KEY`.',
      },
      {
        level: 2,
        label: 'Schedule Block Format',
        text: 'Each block in `schedule.blocks` should have `{ id, title, day, startTime, endTime, category, kind }` where `day` is Mon/Tue/Wed/Thu/Fri/Sat/Sun and times are 24-hour `HH:MM` (e.g. `"09:00"`, `"17:00"`), with no overlapping blocks on the same day.',
      },
      {
        level: 3,
        label: 'Gemini REST API Endpoint Pattern',
        code: 'const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";\nconst url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;\nconst res = await fetch(url, {\n  method: "POST",\n  headers: { "Content-Type": "application/json" },\n  body: JSON.stringify({\n    contents: [{ parts: [{ text: prompt }] }],\n    generationConfig: { responseMimeType: "application/json" }\n  })\n});',
      },
    ],
    quiz: [
      {
        id: 'm4-q1',
        question: 'Where does Antigravity automatically discover directory-based workspace rules?',
        options: [
          'Only in /etc/antigravity.conf',
          'In GEMINI.md or AGENTS.md files walked up from your working directory to the repo root',
          'Inside package-lock.json',
          'Only inside comments in index.html',
        ],
        correctIndex: 1,
        explanation:
          'Antigravity walks upward from your current working directory to the Git root and loads GEMINI.md / AGENTS.md files automatically.',
      },
      {
        id: 'm4-q2',
        question: 'Why should GEMINI.md stay concise instead of containing 1,000 lines of occasional tutorials?',
        options: [
          'Always-on rules consume context window budget on every turn; long occasional runbooks belong in Skills instead',
          'Markdown files cannot exceed 10 lines on Linux',
          'Long files delete your Git history',
          'Node.js cannot read files over 1 KB',
        ],
        correctIndex: 0,
        explanation:
          'Rules are loaded on every turn (sharing an aggregate rules token budget), whereas Skills use progressive disclosure and only load when needed.',
      },
      {
        id: 'm4-q3',
        question: 'Why did we design LifeSync with an automatic local scheduler fallback alongside the Gemini API?',
        options: [
          'Because Node.js cannot make HTTPS requests',
          'So automated tests stay fast, free, and deterministic, and the app stays resilient offline or without an API key',
          'Because Gemini only works on Mondays',
          'To avoid writing unit tests',
        ],
        correctIndex: 1,
        explanation:
          'Graceful fallbacks make AI-powered apps reliable in production and easy to test automatically without flaky network calls.',
      },
    ],
  },
  {
    id: 'mod-5',
    number: 5,
    title: 'Creating & Using Skills (SKILL.md)',
    badge: 'Skills',
    durationMinutes: 55,
    summary:
      'Build your first reusable Antigravity Skill with YAML frontmatter and an executable Linux helper script, then use that skill to add Natural-Language Schedule Adjustments and Time Analytics to LifeSync.',
    objectives: [
      'Understand progressive disclosure: why Skills stay lightweight until activated',
      'Create .agents/skills/lifesync-feature/SKILL.md with valid YAML frontmatter (name + description)',
      'Bundle an executable bash verification script inside scripts/',
      'Invoke your skill in agy to add POST /api/schedule/adjust and GET /api/summary',
    ],
    concepts: [
      {
        heading: 'Rules vs. Skills: Progressive Disclosure',
        body: 'If Rules (GEMINI.md) are always-on reminders, Skills are on-demand playbooks. At startup, Antigravity only reads each skill\'s tiny name and description. It only loads the full SKILL.md instructions when your prompt matches that description — keeping your context window fast and clean!',
        analogy:
          'A Skill is like a specialized cookbook on the shelf: you only pull down the "Baking Bread" book when you actually decide to bake bread.',
      },
      {
        heading: 'Anatomy of a Skill Directory',
        body: 'Workspace skills live in `.agents/skills/<skill-name>/SKILL.md`. The file MUST begin with YAML frontmatter containing `name` (lowercase, hyphenated) and `description` (clear third-person trigger describing when the agent should activate it). You can also add helper scripts in `scripts/` and link to them with relative Markdown links.',
      },
      {
        heading: 'Checking Loaded Skills in agy',
        body: 'Inside Antigravity CLI, run `/skills` to confirm your custom skill was discovered and read its trigger description.',
      },
    ],
    steps: [
      {
        id: 'm5-s1',
        title: 'Create a feature branch for your Skill & new LifeSync features',
        instructions: 'Branch off main so your skill and feature work stay cleanly isolated.',
        command: 'git switch -c feat/skill-and-adjustments',
      },
      {
        id: 'm5-s2',
        title: 'Create the lifesync-feature Skill and helper script',
        instructions:
          'Create `.agents/skills/lifesync-feature/SKILL.md` and an executable bash helper `.agents/skills/lifesync-feature/scripts/verify-app.sh` that checks syntax, runs `npm test`, and verifies `.env` is not staged in Git.',
        prompt:
          'Create an Antigravity Skill at @.agents/skills/lifesync-feature/SKILL.md and an executable Linux bash helper script at @.agents/skills/lifesync-feature/scripts/verify-app.sh (chmod +x).\n- SKILL.md must start with YAML frontmatter containing `name: lifesync-feature` and a clear third-person `description` explaining to use this skill whenever adding a new API endpoint or UI feature to LifeSync.\n- The body should give a crisp 4-step workflow: design API + store contract, implement with zero external deps, update UI + unit tests, and run `./scripts/verify-app.sh`.\n- `verify-app.sh` should check `node --check src/server.js`, verify `.env` is not staged in Git, and run `npm test`.',
        whyThisPrompt:
          'You are teaching Antigravity a repeatable engineering workflow that you can trigger in any future session.',
      },
      {
        id: 'm5-s3',
        title: 'Verify agy discovers your Skill with /skills',
        instructions:
          'Restart or open agy inside workspace/ and type `/skills` to see `lifesync-feature` listed!',
        prompt: '/skills',
      },
      {
        id: 'm5-s4',
        title: 'Use your new Skill to build AI Schedule Adjustments & Time Summary',
        instructions:
          'Now ask agy to add two awesome features to LifeSync using your `lifesync-feature` skill: natural-language schedule re-planning (`POST /api/schedule/adjust`) and weekly time analytics (`GET /api/summary`).',
        prompt:
          'Use the lifesync-feature skill to add two new features to LifeSync:\n1. POST /api/schedule/adjust accepting `{ instruction: "..." }` (for example, "Move Gym Workout to Thursday evening" or "Free up Friday night"). Use Gemini when GEMINI_API_KEY is active (and a smart deterministic local adjuster in fallback mode that can move matching blocks to a requested day/period or clear a day) and persist the updated schedule with `{ provider, summary, blocks, lastAdjustment }`.\n2. GET /api/summary returning `{ totalScheduledMinutes, totalFreeMinutes, byCategory, byDay }` calculated from the active schedule and wake/sleep window.\n3. Add an "Ask AI to Adjust My Week" box and a Category Hours Summary panel to the web UI in public/.\n4. Follow the skill\'s verification step by running the helper script.',
        whyThisPrompt:
          'Watch how Antigravity reads your SKILL.md and executes your custom bash helper script at the end!',
      },
      {
        id: 'm5-s5',
        title: 'Commit and merge your Skill and new features',
        instructions:
          'Run your skill\'s helper script directly to test it yourself, then commit and merge to main.',
        command:
          './.agents/skills/lifesync-feature/scripts/verify-app.sh && git add . && git commit -m "feat: add lifesync-feature skill, schedule adjustments, and time summary" && git switch main && git merge feat/skill-and-adjustments',
      },
    ],
    hints: [
      {
        level: 1,
        label: 'Nudge',
        text: 'Skills must live in `.agents/skills/<skill-name>/SKILL.md` with YAML frontmatter enclosed by `---` lines containing both `name:` and `description:`.',
      },
      {
        level: 2,
        label: 'Required Endpoints',
        text: 'POST /api/schedule/adjust accepts `{ instruction }` and returns 200 with updated `blocks` + `summary` (persisting the schedule). GET /api/summary returns numeric `totalScheduledMinutes` and `byCategory` object.',
      },
      {
        level: 3,
        label: 'SKILL.md Frontmatter Example',
        code: '---\nname: lifesync-feature\ndescription: >-\n  Use this skill when adding a new API endpoint, scheduling capability,\n  or UI widget to the LifeSync application.\n---\n\n# LifeSync Feature Workflow\n\n1. Confirm the JSON contract and persistence behavior.\n2. Implement backend and frontend with zero external dependencies.\n3. Add unit tests in `test/app.test.js`.\n4. Run `./scripts/verify-app.sh` to verify.',
      },
    ],
    quiz: [
      {
        id: 'm5-q1',
        question: 'Which two YAML frontmatter fields are required in every SKILL.md file?',
        options: [
          'author and license',
          'name and description',
          'port and host',
          'version and gitBranch',
        ],
        correctIndex: 1,
        explanation:
          'Antigravity relies on `name` (lowercase hyphenated ID) and `description` (when to activate the skill) for progressive disclosure.',
      },
      {
        id: 'm5-q2',
        question: 'How does "progressive disclosure" work for Skills?',
        options: [
          'Only skill names and descriptions are shown initially; the full SKILL.md is read only when needed',
          'Skills are randomly enabled on alternate Tuesdays',
          'Skills delete older files automatically',
          'Every file in scripts/ is pasted into every prompt',
        ],
        correctIndex: 0,
        explanation:
          'Progressive disclosure keeps your context window lean while letting you maintain dozens of specialized skills.',
      },
      {
        id: 'm5-q3',
        question: 'Where should workspace-specific skills be stored so your team gets them via Git?',
        options: [
          '/tmp/skills/',
          '.agents/skills/<skill-name>/SKILL.md',
          'node_modules/skills/',
          'public/skills.html',
        ],
        correctIndex: 1,
        explanation:
          'Workspace customizations live under `.agents/` inside your repository so they can be versioned and shared.',
      },
    ],
  },
  {
    id: 'mod-6',
    number: 6,
    title: 'Connectors: Building a Local MCP Server',
    badge: 'MCP Connectors',
    durationMinutes: 70,
    summary:
      'Learn what Model Context Protocol (MCP) connectors are, build a real zero-dependency local Stdio MCP server for LifeSync, wire it to agy, and manage your life schedule right from the terminal.',
    objectives: [
      'Understand MCP (Model Context Protocol): how AI agents discover and call external tools via Stdio or Streamable HTTP',
      'Build workspace/mcp/lifesync-mcp.js implementing JSON-RPC 2.0 (initialize, tools/list, tools/call)',
      'Expose 3 real tools backed by LifeSync\'s store & scheduler: get_schedule_overview, add_life_item, and generate_schedule',
      'Register and test the connector with `agy mcp add` and `agy mcp list`',
    ],
    concepts: [
      {
        heading: 'What Is an MCP Connector?',
        body: 'MCP (Model Context Protocol) is an open standard — like USB-C for AI agents. Instead of hardcoding custom integrations for every database, calendar, or API, an MCP server exposes structured "tools" over a simple JSON-RPC protocol. Once connected, Antigravity automatically discovers those tools and can call them during conversation!',
        analogy:
          'Without MCP, Antigravity can only read raw files. With a LifeSync MCP connector, Antigravity gains dedicated superpowers like `add_life_item` and `generate_schedule` — just like plugging a USB device into Linux.',
      },
      {
        heading: 'Stdio vs. Streamable HTTP Transport',
        body: 'Antigravity supports two MCP transports: **Stdio** (spawns a local Linux command like `node /path/to/server.js` and exchanges newline-delimited JSON messages over stdin/stdout — perfect for local tools!) and **Streamable HTTP** (connects to a remote `https://.../mcp` URL). Remember: in a Stdio MCP server, NEVER use `console.log()` for debug text — stdout is reserved strictly for JSON-RPC messages (use `console.error()` for logs)!',
      },
      {
        heading: 'Managing Connectors with `agy mcp`',
        body: 'You can wire a local Stdio MCP server globally with `agy mcp add <name> <command> [args...]`, inspect configured servers with `agy mcp list`, or remove one with `agy mcp remove <name>`. In Module 8, you will bundle `mcp_config.json` right inside a project Plugin so it travels with your repo!',
      },
    ],
    steps: [
      {
        id: 'm6-s1',
        title: 'Create a feature branch for your MCP Connector',
        instructions: 'Start a clean Git branch for Module 6.',
        command: 'git switch -c feat/mcp-connector',
      },
      {
        id: 'm6-s2',
        title: 'Build the zero-dependency Stdio MCP server (`mcp/lifesync-mcp.js`)',
        instructions:
          'Ask agy to plan and build `workspace/mcp/lifesync-mcp.js` speaking newline-delimited JSON-RPC 2.0 over stdin/stdout and reusing `src/store.js` and `src/gemini.js`. Remember to review the plan and reply "approve" so agy writes the code!',
        prompt:
          '/plan Build a zero-dependency local Stdio MCP server at @mcp/lifesync-mcp.js (starting with `#!/usr/bin/env node` and chmod +x) that communicates via newline-delimited JSON-RPC 2.0 on stdin/stdout (never write non-JSON to stdout; use console.error for diagnostics).\nImplement:\n1. `initialize` -> returns protocolVersion "2024-11-05", serverInfo `{ name: "lifesync-mcp", version: "1.0.0" }`, and capabilities `{ tools: {} }`.\n2. `notifications/initialized` -> accept silently without sending an error.\n3. `tools/list` -> returns 3 tools with valid JSON Schema `inputSchema`:\n   - `get_schedule_overview`: returns current items count, preferences, and scheduled blocks.\n   - `add_life_item`: adds a fixed or flexible life item to LifeSync via @src/store.js and returns the created item.\n   - `generate_schedule`: runs LifeSync\'s scheduler from @src/gemini.js, saves the resulting schedule to @src/store.js, and returns the schedule summary and block count.\n4. `tools/call` -> executes the requested tool and returns `{ content: [{ type: "text", text: JSON.stringify(...) }] }`.\n5. Add an automated test in @test/app.test.js that spawns `mcp/lifesync-mcp.js` with a temp LIFESYNC_DB_PATH and LIFESYNC_FORCE_LOCAL=1 and tests initialize, tools/list, and tools/call.',
        whyThisPrompt:
          'Asking agy to write an automated stdio test for the MCP server immediately proves the JSON-RPC framing works before wiring it into agy.',
      },
      {
        id: 'm6-s3',
        title: 'Wire your MCP connector into Antigravity CLI and try it live!',
        instructions:
          'Register `lifesync` with `agy mcp add` using the absolute path to your script, check `agy mcp list`, then open `agy` and ask it to add a real commitment to your week using the MCP tool! (In Module 8 we will move this config cleanly into a project Plugin.)',
        command:
          'agy mcp add lifesync node "$(pwd)/mcp/lifesync-mcp.js" && agy mcp list',
      },
      {
        id: 'm6-s4',
        title: 'Test your live MCP tools inside agy',
        instructions:
          'Launch `agy` in workspace/ and ask it to use the LifeSync MCP tools to inspect your schedule and add a new item!',
        prompt:
          'Use the lifesync MCP tools to show my current schedule overview, add a 45-minute flexible task called "Read a Book" preferred in the evening (2 sessions/week), and regenerate my weekly schedule.',
        whyThisPrompt:
          'Watch Antigravity call your custom MCP tools directly — no manual file editing required!',
      },
      {
        id: 'm6-s5',
        title: 'Commit and merge your MCP connector',
        instructions:
          'Run `npm test`, commit `mcp/lifesync-mcp.js` and tests, and merge back to main.',
        command:
          'npm test && git add . && git commit -m "feat: add local stdio MCP server for LifeSync" && git switch main && git merge feat/mcp-connector',
      },
    ],
    hints: [
      {
        level: 1,
        label: 'Nudge',
        text: 'Make sure `mcp/lifesync-mcp.js` writes ONLY single-line JSON-RPC objects followed by `\\n` to `process.stdout`, and respects `process.env.LIFESYNC_DB_PATH` and `process.env.LIFESYNC_FORCE_LOCAL`.',
      },
      {
        level: 2,
        label: 'Required MCP Tools',
        text: 'Expose at least 3 tools in `tools/list`: `get_schedule_overview`, `add_life_item`, and `generate_schedule`. Each `tools/call` response must return `{ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: "..." }] } }`.',
      },
      {
        level: 3,
        label: 'JSON-RPC Stdio Loop Skeleton',
        code: 'const readline = require("node:readline");\nconst rl = readline.createInterface({ input: process.stdin });\nrl.on("line", async (line) => {\n  if (!line.trim()) return;\n  const msg = JSON.parse(line);\n  if (msg.method === "initialize") {\n    process.stdout.write(JSON.stringify({\n      jsonrpc: "2.0", id: msg.id,\n      result: { protocolVersion: "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "lifesync-mcp", version: "1.0.0" } }\n    }) + "\\n");\n  }\n});',
      },
    ],
    quiz: [
      {
        id: 'm6-q1',
        question: 'In a local Stdio MCP server, why must you NEVER use `console.log()` for debug messages?',
        options: [
          'console.log is removed in Node 22',
          'stdout carries structured JSON-RPC protocol messages; extra text corrupts communication (use console.error/stderr instead)',
          'console.log deletes data/db.json',
          'Linux blocks stdout for JavaScript files',
        ],
        correctIndex: 1,
        explanation:
          'Stdio MCP servers exchange JSON-RPC packets over stdout, so human-readable debug logs must go to stderr (`console.error`).',
      },
      {
        id: 'm6-q2',
        question: 'Which CLI command registers a new local Stdio MCP server in Antigravity?',
        options: [
          'agy mcp add <name> <command> [args...]',
          'agy git mcp <name>',
          'npm install mcp-server',
          'agy start --mcp',
        ],
        correctIndex: 0,
        explanation:
          '`agy mcp add` configures a Stdio or Streamable HTTP MCP server, and `agy mcp list` verifies it.',
      },
      {
        id: 'm6-q3',
        question: 'What are the two MCP transport mechanisms supported by Antigravity?',
        options: [
          'FTP and Telnet',
          'Stdio (local command) and Streamable HTTP (remote endpoint)',
          'Email and SMS',
          'Bluetooth and USB',
        ],
        correctIndex: 1,
        explanation:
          'Antigravity supports local Stdio commands and remote Streamable HTTP endpoints (legacy HTTP+SSE is not supported).',
      },
    ],
  },
  {
    id: 'mod-7',
    number: 7,
    title: 'Guardrails with Lifecycle Hooks (hooks.json)',
    badge: 'Hooks & Safety',
    durationMinutes: 45,
    summary:
      'Add deterministic automated safety guardrails to Antigravity using `.agents/hooks.json` so dangerous commands like committing `.env` or deleting `data/db.json` are automatically blocked before they ever run.',
    objectives: [
      'Understand Antigravity lifecycle events: SessionStart, PreToolUse, PostToolUse, PreInvocation, PostInvocation, Stop',
      'Write a valid `.agents/hooks.json` with a `PreToolUse` matcher targeting `run_command`',
      'Build a Node.js guardrail script that reads camelCase hook JSON on stdin and emits `{"decision": "deny" | "allow"}` on stdout',
      'Verify your hook locally with both dangerous and safe mock payloads',
    ],
    concepts: [
      {
        heading: 'Why Hooks Beat Hoping the AI Remembers',
        body: 'Rules in GEMINI.md are instructions to the AI model — super helpful, but probabilistic. Lifecycle Hooks in `.agents/hooks.json` are real programs that Antigravity runs automatically at exact moments (like right before `run_command` executes). If your `PreToolUse` hook returns `{"decision": "deny"}`, the tool call is blocked 100% deterministically!',
        analogy:
          'GEMINI.md is a sign saying "Please don\'t touch the wet paint." A PreToolUse hook is a locked glass door in front of the wall.',
      },
      {
        heading: 'The Strict Stdin / Stdout JSON Contract',
        body: 'Antigravity sends a camelCase JSON payload to your hook script\'s stdin (including `toolCall.name` and `toolCall.args.CommandLine` for `run_command`). Your script exits with status `0` and prints valid camelCase JSON to stdout: `{"decision": "allow"}` or `{"decision": "deny", "reason": "Blocked: never stage .env!"}`. Remember: workspace hooks fail open on crash or invalid JSON, so always exit 0 with clean JSON!',
      },
      {
        heading: 'Relative Paths Inside hooks.json',
        body: 'Antigravity sets the hook process\'s working directory to the folder containing `hooks.json` (`.agents/`). So pointing `"command": "node ./scripts/guard-secrets.js"` resolves reliably to `.agents/scripts/guard-secrets.js`.',
      },
    ],
    steps: [
      {
        id: 'm7-s1',
        title: 'Create a feature branch for your Lifecycle Hook',
        instructions: 'Start a clean Git branch for Module 7.',
        command: 'git switch -c feat/safety-hook',
      },
      {
        id: 'm7-s2',
        title: 'Create `.agents/hooks.json` and `.agents/scripts/guard-secrets.js`',
        instructions:
          'Ask agy to create a `PreToolUse` hook matching `run_command` that blocks commands attempting to stage/commit `.env`, echo/print `GEMINI_API_KEY`, or run `rm -rf` on `data/db.json` — while allowing normal commands like `npm test` or `git status`.',
        prompt:
          'Create an Antigravity PreToolUse lifecycle hook:\n1. Create @.agents/hooks.json with a named hook `"lifesync-secret-guard"` containing a `PreToolUse` rule with `"matcher": "run_command"` running `"command": "node ./scripts/guard-secrets.js"`.\n2. Create @.agents/scripts/guard-secrets.js that reads the JSON payload from stdin, inspects `payload.toolCall?.args?.CommandLine || ""`, and prints strict JSON to stdout with exit code 0:\n   - If the command tries to `git add` `.env`, print/cat `.env` or `$GEMINI_API_KEY`, or delete `data/db.json` with `rm`, output `{"decision":"deny","reason":"..."}`.\n   - Otherwise output `{"decision":"allow"}`.\n3. Test the script directly in bash by piping both a blocked command (`git add .env`) and a safe command (`npm test`) into `node .agents/scripts/guard-secrets.js`.',
        whyThisPrompt:
          'Testing the hook script directly via stdin piping verifies the exact JSON contract before relying on it in live agent turns.',
      },
      {
        id: 'm7-s3',
        title: 'Smoke-test your guardrail hook yourself in bash',
        instructions:
          'Run these two one-liners from `workspace/` to see your hook deny a dangerous command and allow a safe one!',
        command:
          'echo \'{"toolCall":{"name":"run_command","args":{"CommandLine":"git add .env"}}}\' | node .agents/scripts/guard-secrets.js && echo \'{"toolCall":{"name":"run_command","args":{"CommandLine":"npm test"}}}\' | node .agents/scripts/guard-secrets.js',
      },
      {
        id: 'm7-s4',
        title: 'Commit and merge your safety hook',
        instructions: 'Verify `npm test` stays green, commit `.agents/`, and merge to main.',
        command:
          'npm test && git add . && git commit -m "feat: add PreToolUse secret and data safety hook" && git switch main && git merge feat/safety-hook',
      },
    ],
    hints: [
      {
        level: 1,
        label: 'Nudge',
        text: 'Make sure `.agents/hooks.json` wraps `PreToolUse` handlers in `[{ "matcher": "run_command", "hooks": [{ "type": "command", "command": "node ./scripts/guard-secrets.js" }] }]`.',
      },
      {
        level: 2,
        label: 'What the Verifier Tests',
        text: 'The verifier parses `.agents/hooks.json`, finds the `PreToolUse` command matching `run_command`, runs it with `cwd = workspace/.agents`, and checks that `git add .env` and `rm -rf data/db.json` return `decision: "deny"`, while `npm test` returns `decision: "allow"`.',
      },
      {
        level: 3,
        label: 'hooks.json Structure Example',
        code: '{\n  "lifesync-secret-guard": {\n    "PreToolUse": [\n      {\n        "matcher": "run_command",\n        "hooks": [\n          {\n            "type": "command",\n            "command": "node ./scripts/guard-secrets.js",\n            "timeout": 10\n          }\n        ]\n      }\n    ]\n  }\n}',
      },
    ],
    quiz: [
      {
        id: 'm7-q1',
        question: 'Which lifecycle event fires right BEFORE a tool call executes so you can block unsafe commands?',
        options: ['Stop', 'PostToolUse', 'PreToolUse', 'SessionStart'],
        correctIndex: 2,
        explanation:
          '`PreToolUse` runs before a tool executes and can return `"decision": "deny"` to stop it.',
      },
      {
        id: 'm7-q2',
        question: 'What must a workspace `PreToolUse` hook output to block a command cleanly?',
        options: [
          'Exit with code 1 and print plain text',
          'Exit with code 0 and print valid camelCase JSON `{"decision": "deny", "reason": "..."}` to stdout',
          'Delete hooks.json',
          'Return HTML to stderr',
        ],
        correctIndex: 1,
        explanation:
          'Workspace hooks fail open on non-zero exit codes or invalid JSON, so always exit 0 and emit valid JSON with `"decision": "deny"`.',
      },
      {
        id: 'm7-q3',
        question: 'What working directory does Antigravity use when executing a hook command in `.agents/hooks.json`?',
        options: [
          'Always /tmp',
          'The directory containing hooks.json (`.agents/`)',
          'Your home directory ~/',
          '/usr/bin',
        ],
        correctIndex: 1,
        explanation:
          'Because hooks run with the directory containing `hooks.json` as their cwd, relative paths like `./scripts/guard-secrets.js` resolve reliably.',
      },
    ],
  },
  {
    id: 'mod-8',
    number: 8,
    title: 'Packaging a Plugin & Shipping v1.0',
    badge: 'Plugins & Ship',
    durationMinutes: 55,
    summary:
      'Bundle your LifeSync Rules, Skill, Secret-Guard Hook, and MCP Connector into one shareable Antigravity Plugin, validate it with `agy plugin validate`, polish your app, and tag release `v1.0.0`!',
    objectives: [
      'Understand Antigravity Plugins as shareable bundles of Rules, Skills, Hooks, and MCP configs',
      'Create `.agents/plugins/lifesync-kit/` with `plugin.json`, `rules/AGENTS.md`, `skills/`, `hooks.json`, and `mcp_config.json`',
      'Validate your plugin cleanly using the real `agy plugin validate` CLI command',
      'Clean up standalone MCP config, run a full final QA pass on LifeSync, and tag Git release `v1.0.0`',
    ],
    concepts: [
      {
        heading: 'Why Bundle Customizations Into a Plugin?',
        body: 'So far you created four separate pieces: Rules (`GEMINI.md`), a Skill (`SKILL.md`), an MCP connector (`lifesync-mcp.js`), and a Lifecycle Hook (`hooks.json`). An **Antigravity Plugin** packages all of them into a single folder (`.agents/plugins/<name>/`) with a `plugin.json` manifest — so any teammate can turn the entire toolkit on or off with one command (`agy plugin enable` / `disable`)!',
        analogy:
          'Individual skills, hooks, and MCP configs are loose tools on a workbench. A Plugin is a neat, labeled toolbox you can hand straight to a coworker.',
      },
      {
        heading: 'Exact Native Plugin Layout',
        body: 'A native Antigravity plugin lives in `.agents/plugins/lifesync-kit/` and contains:\n• `plugin.json` (manifest with `name`, `description`, `author`)\n• `rules/AGENTS.md` (consolidated plugin rules)\n• `skills/lifesync-feature/SKILL.md` (bundled skill)\n• `hooks.json` directly at the plugin root (not inside a subfolder!)\n• `mcp_config.json` (configuring the bundled MCP server)',
      },
      {
        heading: 'Validating with `agy plugin validate`',
        body: 'Antigravity CLI includes a built-in validator: `agy plugin validate .agents/plugins/lifesync-kit --strict`. It checks your plugin the exact same way Antigravity\'s loader reads it and flags any typo, misplaced `hooks.json`, or invalid JSON!',
      },
    ],
    steps: [
      {
        id: 'm8-s1',
        title: 'Create a release branch and clean up standalone global MCP entry',
        instructions:
          'If you registered `lifesync` globally in Module 6 with `agy mcp add`, remove it now (`agy mcp remove lifesync || true`) so your new Plugin\'s `mcp_config.json` owns it cleanly without duplicate tool names.',
        command: 'agy mcp remove lifesync 2>/dev/null || true; git switch -c release/v1.0.0',
      },
      {
        id: 'm8-s2',
        title: 'Build the `lifesync-kit` Antigravity Plugin',
        instructions:
          'Ask agy to plan and assemble `.agents/plugins/lifesync-kit/` bundling your plugin manifest, `rules/AGENTS.md`, `skills/lifesync-feature/SKILL.md`, `hooks.json` (at the plugin root!), `scripts/guard-secrets.js`, and `mcp_config.json`. Review the plan and reply "approve" to build it.',
        prompt:
          '/plan Package our LifeSync customizations into a native Antigravity Plugin at @.agents/plugins/lifesync-kit/:\n1. `plugin.json` with `{"name": "lifesync-kit", "author": "Antigravity Academy Learner"}`.\n2. `rules/AGENTS.md` containing our consolidated LifeSync rules from @GEMINI.md.\n3. `skills/lifesync-feature/SKILL.md` (and its `scripts/verify-app.sh`) copied cleanly into the plugin.\n4. `hooks.json` placed directly at `.agents/plugins/lifesync-kit/hooks.json` pointing to `node ./scripts/guard-secrets.js` (with `scripts/guard-secrets.js` inside the plugin folder).\n5. `mcp_config.json` registering the `lifesync` stdio MCP server pointing to `node` with `args: ["../../../mcp/lifesync-mcp.js"]` (or an absolute path / wrapper script inside the plugin).\n6. Run `agy plugin validate .agents/plugins/lifesync-kit` and fix any errors or warnings.',
        whyThisPrompt:
          'Including `agy plugin validate` as the verification step lets Antigravity self-check every file against the real plugin loader.',
      },
      {
        id: 'm8-s3',
        title: 'Run `agy plugin validate` and final LifeSync QA',
        instructions:
          'Run `agy plugin validate` and `npm test`, then restart LifeSync (Ctrl+C in your `npm start` tab if running, then `npm start`) one final time and experience your completed LifeSync web app in the browser!',
        command: 'agy plugin validate .agents/plugins/lifesync-kit && npm test',
      },
      {
        id: 'm8-s4',
        title: 'Merge to main and tag your v1.0.0 release!',
        instructions:
          'Commit your plugin, merge `release/v1.0.0` into `main`, and create an annotated Git tag `v1.0.0`. (Optional: if you want to share your work on GitHub, create an empty repo and run `git remote add origin ... && git push -u origin main --tags`.)',
        command:
          'git add . && git commit -m "feat: package lifesync-kit Antigravity plugin for v1.0.0" && git switch main && git merge release/v1.0.0 && git tag -a v1.0.0 -m "LifeSync v1.0.0 — Antigravity Academy Capstone"',
      },
    ],
    hints: [
      {
        level: 1,
        label: 'Nudge',
        text: 'Make sure `hooks.json` is directly inside `.agents/plugins/lifesync-kit/hooks.json` (NOT inside `hooks/hooks.json`), and `rules/AGENTS.md` is inside `rules/`.',
      },
      {
        level: 2,
        label: 'Plugin Validation Tip',
        text: 'Run `agy plugin validate .agents/plugins/lifesync-kit` — it tells you the exact file and line of any error or warning. Also remember to tag `v1.0.0` on a clean working tree!',
      },
      {
        level: 3,
        label: 'Expected Plugin Layout',
        code: '.agents/plugins/lifesync-kit/\n├── plugin.json\n├── hooks.json\n├── mcp_config.json\n├── scripts/\n│   └── guard-secrets.js\n├── rules/\n│   └── AGENTS.md\n└── skills/\n    └── lifesync-feature/\n        ├── SKILL.md\n        └── scripts/\n            └── verify-app.sh',
      },
    ],
    quiz: [
      {
        id: 'm8-q1',
        question: 'Where MUST `hooks.json` be placed inside a native Antigravity plugin?',
        options: [
          'Inside `hooks/hooks.json`',
          'Directly at the plugin root (`<plugin_dir>/hooks.json`)',
          'Inside `skills/hooks.json`',
          'Inside `public/hooks.json`',
        ],
        correctIndex: 1,
        explanation:
          'Native Antigravity plugins strictly load `hooks.json` directly from the plugin root directory.',
      },
      {
        id: 'm8-q2',
        question: 'Which Antigravity CLI command checks your plugin manifest and files the way the loader reads them?',
        options: [
          'agy plugin validate <dir>',
          'agy test-all',
          'git validate-plugin',
          'npm audit plugin',
        ],
        correctIndex: 0,
        explanation:
          '`agy plugin validate` runs Antigravity\'s real plugin loader checks and reports errors, warnings, and notes.',
      },
      {
        id: 'm8-q3',
        question: 'What is the main advantage of packaging your Rules, Skill, Hook, and MCP config into a Plugin?',
        options: [
          'It bundles related customizations into one shareable, toggleable unit that teams can enable or disable together',
          'It removes the need to test your code',
          'It automatically buys a cloud server',
          'It converts JavaScript into Python',
        ],
        correctIndex: 0,
        explanation:
          'Plugins package related rules, skills, hooks, and MCP servers into a clean unit managed with `agy plugin enable/disable`.',
      },
    ],
  },
];

const CHEAT_SHEET = [
  {
    category: 'Core agy CLI Slash Commands',
    items: [
      { cmd: '/plan', desc: 'Research and draft an implementation plan for approval before editing code.' },
      { cmd: '/grill-me', desc: 'Have Antigravity interview you to clarify fuzzy specs and edge cases.' },
      { cmd: '/fast', desc: 'Direct execution for quick, straightforward edits without heavy planning.' },
      { cmd: '/compact', desc: 'Summarize earlier conversation history to free up context window tokens.' },
      { cmd: '/rewind', desc: 'Roll the conversation back to a previous turn.' },
      { cmd: '/btw', desc: 'Ask a quick side question without interrupting or cluttering the active task.' },
      { cmd: '/learn', desc: 'Turn a session fix or correction into a reusable rule or skill.' },
      { cmd: '/skills', desc: 'List skills discovered in your workspace and global config.' },
      { cmd: '/usage', desc: 'Check your active plan and remaining quota.' },
      { cmd: '/help', desc: 'Show all available slash commands inside the agy TUI.' },
    ],
  },
  {
    category: 'Prompt & CLI Shortcuts',
    items: [
      { cmd: '@path/to/file', desc: 'Attach exact file or folder context directly into your prompt.' },
      { cmd: '!npm test', desc: 'Run a Linux shell command directly from the agy prompt line.' },
      { cmd: 'agy -c', desc: 'Continue your most recent conversation in the current workspace.' },
      { cmd: 'agy -p "..."', desc: 'Run a single non-interactive prompt and print the response.' },
      { cmd: 'agy --sandbox', desc: 'Launch agy with terminal sandboxing explicitly enabled.' },
    ],
  },
  {
    category: 'Customizations & Subcommands',
    items: [
      { cmd: 'GEMINI.md / AGENTS.md', desc: 'Always-on workspace rules discovered upward to the nearest .git root.' },
      { cmd: '.agents/skills/<name>/SKILL.md', desc: 'On-demand skill runbook with YAML `name` and `description` frontmatter.' },
      { cmd: 'agy mcp add <name> <cmd> [args]', desc: 'Register a local Stdio or remote Streamable HTTP MCP connector.' },
      { cmd: 'agy mcp list / remove <name>', desc: 'Inspect or delete configured MCP servers.' },
      { cmd: '.agents/hooks.json', desc: 'Lifecycle hooks (PreToolUse, PostToolUse, SessionStart, Stop).' },
      { cmd: 'agy plugin validate <dir>', desc: 'Validate a plugin manifest, skills, rules, hooks, and MCP config.' },
      { cmd: 'agy plugin list / enable / disable', desc: 'Manage installed plugins from the terminal.' },
    ],
  },
  {
    category: 'Essential Linux Git Commands',
    items: [
      { cmd: 'git init -b main', desc: 'Initialize a new Git repo with main as the default branch.' },
      { cmd: 'git status / git diff', desc: 'Check modified files and review exact line-by-line changes.' },
      { cmd: 'git switch -c feat/<name>', desc: 'Create and switch to a new feature branch.' },
      { cmd: 'git add . && git commit -m "..."', desc: 'Stage changes and create a descriptive snapshot.' },
      { cmd: 'git switch main && git merge <branch>', desc: 'Merge a completed feature branch back into main.' },
      { cmd: 'git tag -a v1.0.0 -m "..."', desc: 'Tag a milestone release commit.' },
    ],
  },
];

function getTotalDurationMinutes() {
  return MODULES.reduce((sum, m) => sum + m.durationMinutes, 0);
}

function getModuleById(moduleId) {
  return MODULES.find((m) => m.id === moduleId) || null;
}

/**
 * Returns curriculum safe for the frontend (quiz correctIndex is omitted until graded).
 */
function getPublicCurriculum() {
  return {
    meta: {
      ...COURSE_META,
      totalDurationMinutes: getTotalDurationMinutes(),
      moduleCount: MODULES.length,
    },
    modules: MODULES.map((mod) => ({
      ...mod,
      quiz: mod.quiz.map(({ correctIndex, explanation, ...publicQuestion }) => publicQuestion),
    })),
    cheatSheet: CHEAT_SHEET,
  };
}

function gradeQuiz(moduleId, submittedAnswers) {
  const mod = getModuleById(moduleId);
  if (!mod) {
    return null;
  }

  const results = mod.quiz.map((q) => {
    const selected = Number(submittedAnswers?.[q.id]);
    const isCorrect = Number.isInteger(selected) && selected === q.correctIndex;
    return {
      id: q.id,
      selected: Number.isInteger(selected) ? selected : null,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const score = results.filter((r) => r.isCorrect).length;
  const total = results.length;
  return {
    moduleId,
    score,
    total,
    passed: score === total,
    results,
  };
}

module.exports = {
  COURSE_META,
  MODULES,
  CHEAT_SHEET,
  getTotalDurationMinutes,
  getModuleById,
  getPublicCurriculum,
  gradeQuiz,
};
