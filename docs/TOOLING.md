# Tooling — what to install and why

Everything here is **free** except Claude itself (you're on Max 5x). Commands verified 2026-12-05.
Install in this order. Don't install anything not on this list during the v1 weekend.

## 1. Machine prerequisites (one-time)

| Tool | Why | Install / check |
|---|---|---|
| Node.js LTS (20+) | Runs the Next.js app and MCP servers | https://nodejs.org → `node -v` |
| Python 3.10+ | Test suite (pytest-playwright requires 3.10+) | https://python.org → `python --version` |
| Git | Version control | `git --version` |
| GitHub CLI (`gh`) | Claude Code creates Issues/PRs with it | https://cli.github.com → `gh auth login` |
| VS Code + Python extension | Where learners write tests | https://code.visualstudio.com |
| Vercel account | Free hosting (Hobby = personal, non-commercial) | sign up with GitHub; connect repo later |
| Claude Code | The builder | already installed |

## 2. Claude Code plugins (run inside Claude Code)

| Plugin | Why | Command |
|---|---|---|
| **superpowers** | Spec → plan → small verified tasks; TDD, debugging, code review, verification-before-completion. Keeps Claude from "it's done" without proof. | `/plugin install superpowers@claude-plugins-official` |
| **frontend-design** | Anthropic's official plugin that pushes UI away from generic AI look. This is what makes it "cool". | `/plugin install frontend-design@claude-plugins-official` |
| **context7** | Pulls current docs for Next.js / Tailwind / shadcn / Playwright Python so Claude doesn't code against outdated APIs. | `/plugin install context7@claude-plugins-official` |

After installing: `/reload-plugins` (or restart Claude Code), then `/plugin` to confirm enabled.

## 3. MCP servers (already declared in `.mcp.json` — project scope, committed)

| Server | Why | Notes |
|---|---|---|
| **Playwright MCP** (`@playwright/mcp`) | Claude opens the site in a real browser to verify pages, inspect the accessibility tree, find locators. Also the core of Module 10. | Token-heavy. Use for verification passes only. Needs browsers: `npx playwright install chromium` |
| **shadcn MCP** | Claude browses and installs shadcn/ui components correctly. | Auto-starts via `npx shadcn@latest mcp` |

First launch: Claude Code asks you to approve project MCP servers → approve both. Check with `/mcp`.

Manual alternative (if you prefer per-user install instead of the committed `.mcp.json`):
```
claude mcp add playwright npx @playwright/mcp@latest
npx shadcn@latest mcp init --client claude
```

## 4. Python test stack (installed by Claude during the build; listed so you know what's what)

| Package | Why |
|---|---|
| `pytest` | Test runner |
| `pytest-playwright` | Official Playwright ↔ pytest integration (the `page` fixture, CLI flags) |
| `pytest-html` | HTML report — Playwright's own HTML reporter is Node-only |
| `playwright` | Browser automation library; `playwright codegen` records clicks into Python |

## 5. Deliberately NOT included (and why)

- **Playwright Test Agents** (`npx playwright init-agents`): TypeScript runner only right now;
  Python support is an open feature request. Revisit for Module 10.
- **GitHub MCP server**: `gh` CLI already covers Issues/PRs with less context cost.
- **Database (Supabase, etc.)**: not needed for v1; adds cost, setup, and flakiness.
- **Allure**: nicer reports, but Java dependency is a beginner trap. `pytest-html` first.

## 6. Cost check

| Item | Cost |
|---|---|
| GitHub public repo + Actions | $0 |
| Vercel Hobby | $0 (non-commercial) |
| MCP servers / plugins | $0 (Context7 free tier has rate limits; fine for this) |
| Claude | your existing Max 5x — biggest burn is Playwright MCP snapshots; keep it to verification |
