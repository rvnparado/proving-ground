# CLAUDE.md — Proving Ground

Project: a modern Playwright practice site (fintech skin first) + a curriculum that takes manual QA
testers with zero automation knowledge to writing and reviewing Playwright (Python) tests.

**Source of truth:** `docs/superpowers/specs/2026-12-05-playwright-practice-site-design.md`.
Read it before any work. If a request conflicts with the spec, say so before acting.

## Owner
Rod — QA engineer (manual → automation), Python is his strongest language. Learner #1 of this
curriculum. Communication: direct, no filler, lead with the answer. One decision at a time.

## Hard rules
1. **Never write, complete, or show code inside `tests/python/attempts/`.** That folder is Rod's
   own practice work. If Rod asks for help on an attempt, give the hint tier he asks for
   (Nudge → Tool → Almost) — never the full answer unless he explicitly says "show solution".
2. **Scope lock:** v1 = spec §3 Goals and §11 Definition of done. Anything else → open a GitHub
   Issue (`gh issue create`) labelled `later`, do not build it.
3. **Determinism:** no randomness, no real-time-dependent rendering, no external image/font/API
   URLs in the app unless behind an opt-in practice param (spec §6.3). Flaky by accident = bug.
4. **Skin invariant:** switching niche never changes routes, accessible roles/names keys, or
   `data-testid`s.
5. **Fictional brand only.** Every page shows the "Practice environment — not a real bank" badge.
   No real bank names/logos.
6. **Every interactive element** gets an accessible name (label/aria) AND a `data-testid`.
7. Write for a manual tester: define every technical term on first use in curriculum text.
   Windows-first setup instructions.

## Workflow
- Follow superpowers: spec (approved) → `superpowers:writing-plans` → execute in small tasks.
- Git: never commit to `main` directly. Branch per task (`feat/app-login`, `docs/module-01`),
  conventional commits, open PR with `gh pr create` using the PR template. Ask Rod before pushing.
- Before claiming done: run the checks below and paste the output (verification-before-completion).

## Commands
App (from `app/`):
- `npm run dev` — local site on http://localhost:3000
- `npm run build && npm run start` — production build (what CI uses)
- `npm run lint`

Tests (from repo root, venv active):
- `pip install -r tests/python/requirements.txt && playwright install --with-deps chromium`
- `pytest tests/python/solutions` — reference suite (base_url from pytest.ini)
- `pytest tests/python/solutions -m module01 --headed` — one module, visible browser
- `pytest ... --tracing retain-on-failure` then `playwright show-trace test-results/**/trace.zip`
- Flake check: run the module suite 3× in a row; all must pass.

## Tools in this project
- **Playwright MCP** (`.mcp.json`): use to visually verify pages and to explore locators.
  It is token-heavy — use it for verification passes, not while writing ordinary code.
- **shadcn MCP** (`.mcp.json`): browse/add shadcn/ui components.
- **Context7**: pull current docs for Next.js, Tailwind, shadcn, Playwright Python before using
  an API you're not sure is current.
- **frontend-design plugin**: apply for all UI work. Direction in spec §6.4.

## Done = verified
A page is done when: it renders on `npm run build && npm run start`, it was checked with
Playwright MCP (screenshot reviewed), every interactive element has role/label + testid, and the
module's reference tests pass 3× in a row.
