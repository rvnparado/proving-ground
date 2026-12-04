# Proving Ground — Playwright Practice Site + Curriculum

**Design spec · 2026-12-05 · Owner: Rod (rvnparado) · Status: APPROVED 2026-12-05**

> Working name "Proving Ground" is a placeholder. Rename freely before the repo goes public.

---

## 1. Intent — why this exists

Manual QA testers want to move into automation, but the practice sites they find are either
ugly/dated (the-internet.herokuapp.com), shallow (single-widget pages), or modern demo stores
with no teaching layer. Nobody bridges **"I write Zephyr-style manual test cases"** →
**"I write Playwright tests that survive CI"** → **"I can review AI-written tests."**

Proving Ground is:

1. **A modern, realistic web app under test** — looks and behaves like a real fintech product
   (async data, modals, OTP, tables, uploads), built specifically to be automated against.
2. **A step-by-step curriculum** for manual testers with **zero automation knowledge**, where every
   lesson starts from a manual test case and ends with a passing Playwright (Python) test.
3. **A real-team workflow** — every lesson is a GitHub Issue (ticket), solved on a branch, merged via
   PR with CI green.
4. **Rod's portfolio piece** — public GitHub repo + LinkedIn post. It must look good in screenshots.

Rod is also learner #1. He works through every module himself before it is published.

## 2. Audience

- **Primary:** manual QA tester. Knows test cases, steps, expected results, Jira/Zephyr.
  Has never written automation. May never have used a terminal, Git, or Python packages.
- **Secondary:** QA engineers who know some automation and want realistic business-flow practice
  and AI-assisted testing practice.

Writing rule: assume the reader is smart but has never seen any of this. Define every term on first
use. No unexplained jargon ("fixture", "locator", "assertion" all get a one-line plain explanation).

## 3. Goals, non-goals, anti-goals

### Goals (v1)
- G1. Public, hosted practice site (no install needed to *look* at it) that also runs locally.
- G2. Fintech skin ("Kaha Bank" — fictional) with the pages needed for Modules 0–3.
- G3. Modules 0–3 written: ticket, manual test case, 3-tier hints, reference solution.
- G4. Python test suite (pytest-playwright) for modules 0–3, green in GitHub Actions on every PR.
- G5. Looks genuinely modern — screenshot-worthy for LinkedIn.

### Non-goals (v1 — later, tracked as GitHub Issues)
- Modules 4–10 (pages may be stubbed in nav as "Coming soon").
- Other niches (e-commerce, SaaS). **Architecture must support them; v1 ships fintech only.**
- TypeScript test track.
- Learner accounts, progress tracking, databases, leaderboards.

### Anti-goals (would make this a failure even if it "works")
- **A1. Flaky by accident.** Every non-determinism must be intentional, documented, and confined
  to clearly labelled pages. A beginner's correct test must pass 100% of the time.
- **A2. AI did the learning.** If Claude Code writes Rod's practice attempts, the project failed its
  first goal. Claude builds the app and reference material; Rod writes his own attempts.
- **A3. Looks like a phishing kit.** The bank is fictional, branded as a practice site on every page
  (persistent "Practice environment — not a real bank" badge). No real bank names, logos, or
  realistic credential-capture flows that could be lifted and abused.
- **A4. Pretty but untestable.** Animation, lazy loading, and glassmorphism must never make the
  basic exercises harder than intended. Motion respects `prefers-reduced-motion` and can be
  disabled via `?motion=off`.
- **A5. Scope creep before v1 ships.** Anything outside §3 Goals becomes an Issue, not code.

## 4. Approaches considered

| | Stack | Verdict |
|---|---|---|
| **A (chosen)** | Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + Framer Motion, built-in API route handlers, deployed on Vercel (Hobby, free, non-commercial) | Best visual result; behaves like the React apps testers face at work (async render, client-side routing); real HTTP API exists for Module 7; one deploy. Learners never need to touch the TS app code. |
| B | FastAPI + Jinja + HTMX + Tailwind (all Python) | Rod could edit app code, but free hosts sleep → 30s+ cold starts look broken and cause flaky first tests. Less "modern SPA" realism. Rejected. |
| C | Vite React SPA + in-browser mock API (MSW) on GitHub Pages | Free and simple, but no real HTTP endpoints → Module 7 (API testing via `APIRequestContext`) impossible. Rejected. |

**Rod picked A** (2026-12-05).

## 5. Decisions already made (Rod's)

- Test language: **Python** (pytest-playwright). Folder layout leaves room for `tests/typescript/` later.
- Niche switcher: yes, as **skins** — same pages, components, roles and test IDs; only data, copy,
  images and theme change. v1 ships **fintech only**.
- Public GitHub repo from day one; Rod owns it; developed on Rod's own time/machine/account.
- Team-style workflow: Issues as tickets → branch → PR → CI → merge. Branch protection on `main`.
- Curriculum: 11 modules (0–10) as listed in §8; **v1 = Modules 0–3**.
- AI-assisted learning order per lesson: (1) write it yourself with hints, (2) ask AI to write it,
  (3) review the AI's version like a PR reviewer.
- Time box: v1 ships by end of weekend 2026-12-06. "Done" = §11.

## 6. Architecture

### 6.1 Repo layout (monorepo)

```
/
├── app/                      # Next.js app (the site under test)
│   ├── src/app/              # routes
│   ├── src/components/       # shadcn/ui + custom
│   ├── src/niches/           # skin definitions (fintech.ts, later ecommerce.ts, saas.ts)
│   ├── src/data/             # deterministic seed data per niche
│   ├── src/app/api/          # route handlers (mock fintech API)
│   └── public/               # ALL images/assets local — no hotlinking
├── curriculum/
│   ├── module-00-setup/
│   │   ├── README.md         # lesson
│   │   ├── ticket.md         # user story + acceptance criteria (mirrored as GitHub Issue)
│   │   ├── test-case.md      # Zephyr-style manual test case table
│   │   └── hints.md          # 3 tiers
│   └── ...
├── tests/
│   └── python/
│       ├── conftest.py
│       ├── pytest.ini        # base_url, markers
│       ├── requirements.txt
│       ├── solutions/        # reference solutions, one file per module
│       └── attempts/         # learner's own work (Rod's attempts live here on his branches)
├── .github/
│   ├── workflows/e2e.yml     # build app → start → run pytest → upload traces on failure
│   ├── ISSUE_TEMPLATE/lesson.md
│   └── pull_request_template.md
└── docs/
```

### 6.2 Niche skin system
- A skin = `{ brand, theme tokens, copy dictionary, seed data, images }`.
- Selected via `?niche=fintech` and a header switcher (persisted in a cookie).
- **Invariant:** switching skin must not change any accessible role, label key, route, or
  `data-testid`. A role-based test passes on every skin. This invariant is itself a lesson
  (Module 1: "why `get_by_role` beats CSS selectors").
- v1: switcher visible, non-fintech options disabled with "Coming soon".

### 6.3 Determinism & test controls
- All seed data deterministic. Dates relative to a frozen clock when `?now=2026-01-15` is passed
  (default: real time, but tests use the param).
- `POST /api/reset` and a "Reset practice data" button restore seed state.
- State: no external DB. Builder chooses session-scoped state (cookie/localStorage + stateless API
  routes) that behaves **identically on `localhost` and Vercel** (serverless memory is not
  persistent — do not rely on it).
- Practice users (pattern popularised by saucedemo), password shown on the login page:
  - `alex.santos` — standard user
  - `locked.user` — login rejected with clear error
  - `slow.user` — every API call delayed ~2.5s (teaches waiting)
  - `otp.user` — requires OTP; OTP code displayed in a "dev inbox" panel on the page
- Every interactive element has a sensible accessible name **and** a `data-testid`.
  Lessons teach role/label locators first, test IDs second, CSS/XPath last.
- Intentional difficulty (delays, flakiness, random order) is **opt-in per page** via documented
  query params (e.g. `?delay=3000`, `?chaos=on`) — never on by default.

### 6.4 Visual direction (Claude's call — Rod can override)
- Dark-first fintech dashboard with light-mode toggle (the toggle is itself a testable control).
- Deep ink/navy base, one bold accent (e.g. electric lime or mint), large confident numerals for
  balances, generous spacing, subtle glass cards, tasteful micro-motion (Framer Motion).
- Avoid generic AI look (purple gradients, default Inter everywhere). Use the frontend-design
  plugin's guidance.
- Imagery: original SVG illustrations, generated avatars (e.g. DiceBear, open license) and icon set
  (lucide). All committed under `app/public/`. **No external image URLs** — they make tests flaky.
- Landing page (`/`) is the portfolio shot: hero explaining the project, module map, niche
  switcher, "Start Module 0" CTA, GitHub link.
- Mobile-responsive (a later module can teach viewport/device emulation).

### 6.5 Lessons on the site
- Curriculum Markdown is rendered on the site at `/learn/module-XX`.
- Hints are collapsible, three tiers: **Nudge** (what to think about) → **Tool** (which Playwright
  API) → **Almost** (near-complete code with one gap).
- Reference solution: link to `tests/python/solutions/` on GitHub, behind a "Show solution" warning.
  Honor system — the repo is public.

## 7. Python test stack
- Python 3.10+, `pytest`, `pytest-playwright`, `pytest-html` (Playwright's built-in HTML reporter is
  Node-only), tracing on failure (`--tracing retain-on-failure`).
- `pytest.ini` sets `--base-url` default to `http://localhost:3000`; override with
  `--base-url https://<vercel-url>` to test the hosted site.
- Markers per module: `@pytest.mark.module01` etc.
- Module 0 must cover: install Python, VS Code + Python extension, create venv, `pip install`,
  `playwright install`, run first test, run `playwright codegen`, open a trace.
  Windows-first instructions (most PH QA testers are on Windows), macOS notes second.

## 8. Curriculum map (v1 = 0–3)

| # | Module | Site pages (fintech skin) | v1? |
|---|---|---|---|
| 0 | Setup & first test (Python, VS Code, terminal, codegen, trace) | `/learn` welcome + `/` | ✅ |
| 1 | Locators & actions | `/login`, `/signup` (text, email, password, checkbox, radio, select, date) | ✅ |
| 2 | Assertions (`expect`) = the "Expected Result" column | `/dashboard` (balances, cards, recent transactions, status badges) | ✅ |
| 3 | Waits & dynamic content (never `sleep`) | `/dashboard` with `slow.user`, `/playground/dynamic` (spinner, delayed toast, button enabled after delay, content appears after fetch) | ✅ |
| 4 | Tricky UI: OTP modal, iframe card widget, new tab, file upload (KYC), download (statement), dialogs, hover | stubs | ❌ |
| 5 | Organizing: Page Object Model, fixtures, test data | refactor 1–4 | ❌ |
| 6 | E2E business flows: transfer funds, transactions filter/sort/paginate | stubs | ❌ |
| 7 | API & network mocking: `APIRequestContext`, `page.route`, force 500 / slow / empty | stubs | ❌ |
| 8 | Debugging & flakiness: trace viewer, `?chaos=on` pages | stubs | ❌ |
| 9 | CI: GitHub Actions + PR workflow | repo | ❌ |
| 10 | AI-assisted testing: Playwright MCP + Claude Code; generate → review | any page | ❌ |

Note for Module 10: Playwright's built-in Test Agents (planner/generator/healer, `init-agents`) target
the TypeScript runner only; Python support is an open feature request. Python track uses
Playwright MCP + Claude Code + codegen instead. Re-check before writing Module 10.

### Lesson template (every module)
1. **Ticket** — user story + acceptance criteria (also a GitHub Issue using `lesson.md` template).
2. **Manual test case** — Zephyr-style table (Step | Action | Test data | Expected result).
3. **Concept** — the one or two Playwright ideas this module needs, in plain language.
4. **Step → code bridge** — each manual step shown next to the line of code that does it.
5. **Your turn** — exercises (3–5 per module), each with 3-tier hints.
6. **AI round** — prompt to give an AI assistant, then a review checklist (bad locators, missing
   assertions, `sleep`, hard-coded data, no cleanup).
7. **Done when** — the exercise's tests pass locally and in CI on your PR.

## 9. Workflow (real-team simulation)
- `main` protected: PR required, `e2e` check must pass.
- Each lesson exercise = Issue → branch `module-01/login-happy-path` → PR using template
  (what/why/how tested) → CI → merge.
- Conventional commits (`feat:`, `test:`, `docs:`, `fix:`).
- Vercel preview deploy per PR (free).

## 10. Constraints & costs
- $0 infra: Vercel Hobby (personal/non-commercial), GitHub public repo + Actions (free for public
  repos), all MCP servers free tiers.
- Claude usage: Rod is on Claude Max 5x. Playwright MCP returns large page snapshots — enable it
  only during UI verification, not during general coding, to save usage.
- Time: ~14 h this weekend: ~6 h app build (Rod reviews each page), ~6 h Rod works Modules 0–3,
  ~2 h CI/README/deploy/screenshots.

## 11. Definition of done (v1)
- [ ] Site live on a public Vercel URL; fintech skin; pages for Modules 0–3; practice badge on every page.
- [ ] Runs locally with `npm run dev` (from `app/`).
- [ ] Modules 0–3 written (ticket, test case, concept, bridge, exercises, hints, AI round).
- [ ] Reference solutions in `tests/python/solutions/` pass locally and in CI.
- [ ] **Rod's own attempts** for Modules 1–3 exist on his branches and pass — written without
      viewing solutions.
- [ ] README: what it is, screenshot, quick start, module map, roadmap, license (MIT).
- [ ] Branch protection on, CI green on the merge PR.
- [ ] Lighthouse accessibility ≥ 90 on `/`, `/login`, `/dashboard`.

## 12. Left to the builder
- Exact component choices, color values, fonts (within §6.4).
- State mechanism (within §6.3 constraints).
- Exact API route shapes (document them in `docs/api.md`).
- Exact exercise list per module (3–5 each, mapped to acceptance criteria).
- How `/learn` reads `curriculum/` (outside `app/`) at build time on Vercel when Root Directory =
  `app` — e.g. a prebuild copy step or Vercel's "include files outside root directory" setting.
  Must be verified on a real Vercel preview, not assumed. *(Builder-check finding.)*
- CI job must be named `e2e` so branch protection can require it. *(Builder-check finding.)*

## 13. Verification (beyond "it looks done")
- `pytest tests/python/solutions -m "module01 or module02 or module03"` green **3 runs in a row**
  locally and in CI (catches accidental flakiness — anti-goal A1).
- Run the same suite against `?niche=fintech` and, once a 2nd skin exists, against it unchanged
  (skin invariant §6.2).
- One real manual tester (not Rod) attempts Module 0 using only the written instructions;
  every place they get stuck becomes a fix. (Post-weekend, before the LinkedIn post if possible.)
