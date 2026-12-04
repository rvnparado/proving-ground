# Proving Ground v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship v1 of Proving Ground: a hosted, deterministic fintech practice site ("Kaha Bank") with pages for Modules 0–3, the Module 0–3 curriculum rendered at `/learn`, and a green pytest-playwright reference suite in GitHub Actions.

**Architecture:** One Next.js App Router app in `app/` with stateless route handlers and cookie-only state, so it behaves the same on localhost and Vercel. A skin registry (`app/src/niches/`) supplies brand, theme tokens, copy and seed data; components read only skin keys, so routes, roles and `data-testid`s never change between skins. Curriculum Markdown lives in `curriculum/` and is copied into `app/content/` before `dev`/`build` so `/learn` can read it with Root Directory = `app`.

**Tech Stack:** Next.js (App Router, latest stable at scaffold time) + TypeScript + Tailwind + shadcn/ui + `motion` (Framer Motion) + `react-markdown`/`remark-gfm` + `@fontsource/*` (self-hosted fonts) + lucide icons · Python 3.10+ (CI: 3.12) + pytest + pytest-playwright + pytest-html · GitHub Actions · Vercel Hobby.

**Spec:** `docs/superpowers/specs/2026-12-05-playwright-practice-site-design.md` (approved 2026-12-05). Read with `CLAUDE.md`.

## Global Constraints

- Scope lock: v1 = spec §3 Goals + §11 Definition of done. Anything else → `gh issue create --label later`, not code.
- **Never create, edit or read-for-hints anything in `tests/python/attempts/`.** Not even a `.gitkeep`.
- Determinism: no randomness, no external image/font/API URLs. All assets under `app/public/` or bundled packages. Intentional difficulty only via documented params (`?delay=`, `?chaos=`), never by default.
- Skin invariant: switching niche never changes routes, accessible roles/names keys, or `data-testid`s.
- Every page shows the badge text exactly: `Practice environment — not a real bank`.
- Every interactive element has an accessible name AND a `data-testid`.
- Motion respects `prefers-reduced-motion` and is off with `?motion=off`.
- No real bank names/logos. Brand: "Kaha Bank" (fictional).
- CI job name: `e2e`. Python markers: `module00`…`module03`, plus `site` for builder smoke tests.
- `pytest.ini` base_url default `http://localhost:3000`.
- Curriculum text: define every technical term on first use; Windows-first, macOS notes second.
- Git: branch per task, conventional commits, PR via `gh pr create` with the template, **ask Rod before every push**. Never commit to `main`.
- Done = verified: renders on `npm run build && npm run start`, Playwright MCP screenshot reviewed, role/label + testid on every control, module tests pass 3× in a row.

## Decisions this plan makes (spec §12 "left to builder")

| Topic | Decision |
|---|---|
| State | Cookies only. `pg_session` = base64url JSON `{"u":"alex.santos"}` (unsigned — practice site). `pg_niche`, `pg_theme`, `pg_motion`, `pg_now`. No server memory. |
| Param persistence | `app/src/middleware.ts` copies `?niche`, `?now`, `?motion` into cookies on any request, so client-side navigation keeps them. `?delay` is per-page, not persisted. |
| Clock | `getNow(): Date` = `pg_now` cookie (ISO date, noon Asia/Manila) else real time. All formatting uses locale `en-PH`, timeZone `Asia/Manila`, currency `PHP`. Tests always pass `?now=2026-01-15`. |
| Practice password | `practice123` for all four users, shown on `/login`. |
| `otp.user` | Minimal v1: after password, `/login` shows an OTP field; dev inbox panel shows code `246810`. Modal/polish is Module 4 → Issue `later`. |
| `/signup` outcome | Client validation + `POST /api/signup` validates again, returns 201; page shows success panel. Nothing persisted. |
| slow.user | Every `/api/*` data call (not login) awaits exactly 2500 ms when session user is `slow.user`. |
| Reset | `POST /api/reset` clears `pg_now`, `pg_motion`, `pg_niche` cookies, returns `{ "ok": true }`. Header button "Reset practice data" calls it and shows toast "Practice data reset". |
| Fonts / colours | `@fontsource/space-grotesk` (display, numerals), `@fontsource/ibm-plex-sans` (body), `@fontsource/ibm-plex-mono` (codes). Ink `#0A0F1E`, surface `#121A2E`, accent lime `#C6FF3D`, text `#E8ECF5`; light theme inverts surfaces, keeps accent darkened to `#5A7A00` for contrast. |
| Avatars | DiceBear SVGs generated once on the dev machine with a fixed seed per user, committed as `app/public/avatars/*.svg`. No runtime generation. |
| `/learn` content | `app/scripts/copy-curriculum.mjs` copies `../curriculum/**` → `app/content/curriculum/` (gitignored); wired as `predev` and `prebuild`. Verified on a real Vercel preview in Task 9. |
| Builder tests | `tests/python/site/` (marker `site`): smoke/invariant tests for the app, separate from teaching solutions. |
| Same-named test files | `pytest.ini` uses `--import-mode=importlib` so `solutions/test_module01.py` and Rod's `attempts/test_module01.py` both collect. |

## API (document in `docs/api.md`, Task 4)

| Route | Request | Responses |
|---|---|---|
| `POST /api/login` | `{username, password}` | 200 `{ok:true}` + session cookie · 200 `{otpRequired:true}` for otp.user (no cookie yet) · 401 `{error:"Username or password is incorrect."}` · 403 `{error:"This account is locked. Please contact support."}` |
| `POST /api/login/otp` | `{username, code}` | 200 + cookie · 401 `{error:"That code is not valid."}` |
| `POST /api/logout` | – | 200, clears `pg_session` |
| `GET /api/me` | – | 200 `{username, displayName}` · 401 |
| `GET /api/accounts` | – | 200 `Account[]` · 401 (slow.user: +2500 ms) |
| `GET /api/transactions?limit=8` | – | 200 `Transaction[]` (dates relative to `getNow()`) · 401 (slow.user: +2500 ms) |
| `POST /api/signup` | form fields | 201 `{ok:true, id:"PG-0001"}` · 422 `{errors:{field:msg}}` |
| `POST /api/reset` | – | 200 `{ok:true}` |
| `GET /api/playground/items?delay=1500` | – | 200 `["Alpha","Bravo","Charlie"]` after `clamp(delay,0,10000)` ms |

## File Structure

```
app/
  src/middleware.ts                 # param → cookie persistence
  src/app/layout.tsx                # shell: header, badge, theme, skin provider
  src/app/page.tsx                  # landing /
  src/app/login/page.tsx            src/app/signup/page.tsx
  src/app/dashboard/page.tsx        src/app/playground/dynamic/page.tsx
  src/app/learn/page.tsx            src/app/learn/[module]/page.tsx
  src/app/api/**/route.ts           # table above
  src/components/shell/{Header,PracticeBadge,ThemeToggle,NicheSwitcher,ResetButton}.tsx
  src/components/learn/{Markdown,HintTiers,ShowSolution}.tsx
  src/niches/{types.ts,fintech.ts,index.ts}
  src/data/fintech.ts               # users, accounts, transactions (dayOffset based)
  src/lib/{session.ts,clock.ts,format.ts,curriculum.ts,testids.ts,delay.ts}
  scripts/copy-curriculum.mjs
  public/{avatars,illustrations}/
curriculum/module-0{0..3}-*/{README.md,ticket.md,test-case.md,hints.md}
tests/python/{pytest.ini,conftest.py,requirements.txt}
tests/python/site/test_*.py         tests/python/solutions/test_module0{0..3}.py
.github/{workflows/e2e.yml,ISSUE_TEMPLATE/lesson.md,pull_request_template.md}
docs/api.md   README.md   LICENSE
```

## Review Focus

1. **Timezone/locale drift** — CI runs in UTC, Rod's laptop in Asia/Manila; with `?now=2026-01-15` both must render identical dates/amounts, and no hydration mismatch. → Task 4 `test_dates_identical_across_tz`.
2. **Practice params lost on client navigation** — `?now`/`?motion=off` passed once must survive clicking Login → Dashboard. → Task 2 `test_params_persist_across_navigation`, Task 4 reuses it.
3. **Console/hydration errors** — a React hydration warning makes the site look broken to learners and pollutes traces. → Task 2 `console_errors` fixture asserting zero `error` messages, applied to every `site` test.
4. **Unauthenticated or garbage session** — `/dashboard` with no cookie or `pg_session=garbage` must redirect to `/login`, not 500. → Task 4 `test_dashboard_redirects_without_session`, `test_garbage_session_cookie`.
5. **Solutions vs attempts name collision** — Rod's `attempts/test_module01.py` must not break collection on his PRs. → Task 1 collision verification step.

---

### Task 1 (a): Repo scaffold + CI skeleton

Branch: `chore/scaffold-ci`. Prereq (Rod): repo created and kit copied per START-HERE steps 1–4.

**Files:** Create `app/` (create-next-app), `tests/python/{pytest.ini,conftest.py,requirements.txt}`, `tests/python/site/test_smoke.py`, `.github/workflows/e2e.yml`, `.github/ISSUE_TEMPLATE/lesson.md`, `.github/pull_request_template.md`, `.gitignore`, `LICENSE` (MIT; ask Rod for the copyright-holder name, don't guess). Modify spec header `Status:` → `APPROVED 2026-12-05`.

**Interfaces — Produces:** `npm run dev|build|start|lint` in `app/`; pytest markers `module00..module03, site`; CI job `e2e`.

- [ ] **Step 1:** `npx create-next-app@latest app --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm`. Run `npx shadcn@latest init` in `app/`. Add scripts `"typecheck": "tsc --noEmit"`.
- [ ] **Step 2:** Write `tests/python/requirements.txt` with pinned current versions of `pytest`, `pytest-playwright`, `pytest-html`. `pytest.ini`:
  ```ini
  [pytest]
  addopts = --base-url http://localhost:3000 --import-mode=importlib
  markers =
      site: builder smoke tests for the app
      module00: Module 0 — setup & first test
      module01: Module 1 — locators & actions
      module02: Module 2 — assertions
      module03: Module 3 — waits & dynamic content
  ```
  (If `--base-url` in addopts blocks CLI override, use `base_url = http://localhost:3000` ini key instead; verify `pytest --base-url https://example.com --collect-only` takes the override.)
- [ ] **Step 3: Failing test.** `tests/python/site/test_smoke.py`:
  ```python
  import re
  import pytest
  from playwright.sync_api import Page, expect
  pytestmark = pytest.mark.site
  def test_home_loads(page: Page):
      page.goto("/")
      expect(page).to_have_title(re.compile("Proving Ground"))
  ```
  Run `pytest tests/python/site` with the default Next page running → FAIL (title is "Create Next App").
- [ ] **Step 4:** Set `metadata.title = "Proving Ground"` in `app/src/app/layout.tsx`. Run → PASS.
- [ ] **Step 5:** `e2e.yml` — trigger `pull_request` + `push: main`; one job `e2e` on `ubuntu-latest`: setup-node (LTS, npm cache, `app/package-lock.json`) → `npm ci && npm run lint && npm run typecheck && npm run build` in `app/` → `npm run start &` → poll `curl -sf http://localhost:3000` up to 60 s → setup-python 3.12 → `pip install -r tests/python/requirements.txt` → `python -m playwright install --with-deps chromium` → loop 3×: `pytest tests/python --tracing retain-on-failure --html=report/run-$i.html --self-contained-html` (fail job if any run fails) → on failure upload `test-results/` and `report/`.
- [ ] **Step 6: Collision check (Review Focus 5).** Copy `site/test_smoke.py` to `tests/python/tmp_dup/test_smoke.py`, run `pytest tests/python --collect-only -q` → expect 2 tests, no "import file mismatch". Delete `tmp_dup/`.
- [ ] **Step 7:** Templates: `lesson.md` (User story / Acceptance criteria / Manual test case link / Done when), PR template (What / Why / How tested / Checklist: role locators, no `sleep`, passes 3×).
- [ ] **Step 8:** Local Python check: `python -m venv .venv` → install → if Python 3.14 has no wheel for a dependency, install 3.12 via `py install 3.12` and note it in Module 0. Commit, ask Rod, push, `gh pr create`. **Done when:** PR shows `e2e` green.

### Task 2 (b): App shell, theme, practice badge, skin system, landing `/`

Branch: `feat/app-shell`. Apply frontend-design skill (spec §6.4).

**Files:** Create `src/niches/{types.ts,fintech.ts,index.ts}`, `src/lib/{testids.ts,clock.ts}`, `src/middleware.ts`, `src/components/shell/*`, `src/app/page.tsx`, `public/illustrations/hero.svg`, `public/avatars/*.svg`. Modify `layout.tsx`, `globals.css`. Test: `tests/python/site/test_shell.py`, `tests/python/conftest.py`.

**Interfaces — Produces:**
- `type NicheId = "fintech" | "ecommerce" | "saas"`; `interface Skin { id: NicheId; brand: { name: string; tagline: string; logo: string }; theme: { dark: Record<string,string>; light: Record<string,string> }; copy: Record<CopyKey,string>; data: SeedData; enabled: boolean }`
- `getSkin(id?: string): Skin` (unknown/disabled → fintech); `t(skin, key: CopyKey): string`
- `TESTIDS` const object (single source of every `data-testid` string), e.g. `TESTIDS.shell.badge = "practice-badge"`.
- `getNow(cookies): Date` in `clock.ts`.
- Python fixture `console_errors(page) -> list[str]` in `tests/python/conftest.py` (autouse for `site` marker: fails test if non-empty at teardown).

- [ ] **Step 1: Failing tests** in `test_shell.py` (parametrize `PAGES = ["/"]`, extended by later tasks):
  - `test_badge_on_every_page`: `expect(page.get_by_test_id("practice-badge")).to_have_text("Practice environment — not a real bank")`
  - `test_theme_toggle`: click `get_by_role("button", name="Switch to light theme")` → `html` has `data-theme="light"`; reload → still light.
  - `test_niche_switcher_options`: `get_by_role("combobox", name="Niche")` shows option "Fintech"; "E-commerce" and "SaaS" disabled with "Coming soon".
  - `test_motion_off_param`: `goto("/?motion=off")` → `html[data-motion="off"]`.
  - `test_params_persist_across_navigation`: `goto("/?motion=off&now=2026-01-15")`, click "Start Module 0" link → `html[data-motion="off"]` still and `pg_now` cookie == `2026-01-15`.
  - `test_landing_content`: heading level 1 visible, link "Start Module 0" → `/learn/module-00`, link "GitHub" has `href` starting `https://github.com/`, module map lists 11 items, items 4–10 marked "Coming soon".
  - `test_reset_button`: click "Reset practice data" → toast "Practice data reset"; `pg_now` cookie gone.
- [ ] **Step 2:** Run `pytest tests/python/site -m site` → FAIL.
- [ ] **Step 3:** Implement skin registry, middleware (whitelist values: niche ∈ NicheId, motion ∈ {on,off}, now matches `^\d{4}-\d{2}-\d{2}$`), layout with `data-theme`/`data-motion` set server-side from cookies (no flash, no hydration mismatch), header (logo, nav: Learn, Dashboard, Playground; NicheSwitcher; ThemeToggle; ResetButton), PracticeBadge, landing page (hero, module map from a `MODULES` const of 11 entries, CTA, GitHub link from `NEXT_PUBLIC_REPO_URL`, default `https://github.com/rvnparado/proving-ground`). Motion wrapper: `MotionConfig reducedMotion` = `"always"` when `data-motion=off`, else `"user"`.
- [ ] **Step 4:** Run → PASS. `npm run lint && npm run typecheck && npm run build`.
- [ ] **Step 5: Verify:** `npm run start`, Playwright MCP screenshot of `/` dark + light, desktop + 375 px. Rod reviews.
- [ ] **Step 6:** Commit `feat(app): shell, skins, landing`, ask Rod, push, PR.

### Task 3 (c): `/login` + practice users, `/signup`

Branch: `feat/app-login-signup`.

**Files:** Create `src/data/fintech.ts` (users part), `src/lib/session.ts`, `src/app/api/{login,login/otp,logout,me,signup}/route.ts`, `src/app/login/page.tsx`, `src/app/signup/page.tsx`. Test: `tests/python/site/test_auth.py`; add `/login`, `/signup` to `PAGES`.

**Interfaces — Produces:** `readSession(cookies): { username: PracticeUser } | null` (invalid base64/JSON/unknown user → null); `writeSession(res, username)`; `type PracticeUser = "alex.santos" | "locked.user" | "slow.user" | "otp.user"`; `PRACTICE_PASSWORD = "practice123"`; `OTP_CODE = "246810"`.

- [ ] **Step 1: Failing tests:**
  - `test_login_page_lists_practice_users`: credentials panel shows all 4 usernames and `practice123`.
  - `test_login_success_redirects`: fill `get_by_label("Username")` / `get_by_label("Password")`, click button "Log in" → `expect(page).to_have_url(re.compile("/dashboard$"))`.
  - `test_login_wrong_password`: alert role text `Username or password is incorrect.`
  - `test_locked_user`: alert `This account is locked. Please contact support.`; URL stays `/login`.
  - `test_otp_user_flow`: after password, `get_by_label("One-time code")` visible; dev inbox (`get_by_test_id("dev-inbox")`) contains `246810`; enter it → `/dashboard`. Wrong code → alert `That code is not valid.`
  - `test_logout`: from dashboard click "Log out" → `/login`.
  - `test_signup_fields_have_roles`: textbox "Full name", "Email", "Password"; checkbox "I agree to the practice terms"; radios "Personal"/"Business" in group "Account type"; combobox "Country"; date input labelled "Date of birth".
  - `test_signup_validation`: submit empty → each required field shows an error message linked via `aria-describedby`; invalid email → `Enter a valid email address.`
  - `test_signup_success`: valid data → status region text `Account created (practice only) — reference PG-0001`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement per API table; native `<input type="date">`, shadcn Select for country (options: Philippines, Singapore, United States). Login button disabled while request in flight (no double submit). **Step 4:** Run → PASS + lint/typecheck/build.
- [ ] **Step 5:** Playwright MCP screenshots of `/login`, `/signup` (error + success states). **Step 6:** Commit, ask, push, PR. Open Issue `later`: "Module 4: OTP modal polish".

### Task 4 (d): `/dashboard`

Branch: `feat/app-dashboard`.

**Files:** Extend `src/data/fintech.ts`; create `src/lib/format.ts`, `src/app/api/{accounts,transactions,reset}/route.ts`, `src/app/dashboard/page.tsx`, `docs/api.md`. Test: `tests/python/site/test_dashboard.py`; add `/dashboard` to `PAGES` (logged-in fixture).

**Interfaces — Produces:** Python fixture `logged_in_page(page, user="alex.santos") -> Page` in conftest (logs in via UI with `?now=2026-01-15`). `formatMoney(n: number): string` (en-PH/PHP), `formatDate(d: Date): string` (`MMM d, yyyy`, Asia/Manila). Seed (exact):
- Accounts: Everyday Account ••4821 `48,250.75`; Savings ••1093 `125,000.00`; Kaha Credit Card ••7756 balance `-6,480.20`, status "Active". Total balance shown = sum of non-credit = `₱173,250.75`.
- Transactions (dayOffset from now, all merchants fictional): 0 "Kape Corner" −385.00 Completed · −1 "Metro Power bill" −3,214.60 Pending · −1 "Salary — Acme Corp" +45,000.00 Completed · −2 "Transfer to Mia R." −2,000.00 Completed · −3 "StreamFlix" −549.00 Failed · −4 "Palengke Mart" −2,876.45 Completed · −6 "Interest" +62.50 Completed · −7 "Sakay ride" −215.00 Completed.

- [ ] **Step 1: Failing tests:**
  - `test_total_balance`: `get_by_test_id("total-balance")` has text `₱173,250.75`.
  - `test_account_cards`: 3 `article` roles in region "Accounts"; card "Kaha Credit Card" contains `••7756`.
  - `test_recent_transactions`: table "Recent transactions" has 8 body rows; row "Metro Power bill" status badge text `Pending`; first row date `Jan 15, 2026`.
  - `test_dates_identical_across_tz` (Review Focus 1): new context with `timezone_id="UTC"` and another with `"Asia/Manila"`; both show first row `Jan 15, 2026` and identical total.
  - `test_dashboard_redirects_without_session`: fresh context → `/dashboard` → URL `/login`.
  - `test_garbage_session_cookie`: add cookie `pg_session=garbage` → `/dashboard` → `/login`, no console error.
  - `test_loading_state_announced`: while fetching, a `status` role "Loading accounts" exists (assert via `page.route` delay in the test).
- [ ] **Step 2:** FAIL. **Step 3:** Server component checks session (redirect), client component fetches `/api/accounts` and `/api/transactions` (skeletons with `role="status"`). Big numerals (Space Grotesk), glass cards. **Step 4:** PASS + lint/typecheck/build. Write `docs/api.md` from the API table.
- [ ] **Step 5:** MCP screenshots (dark/light, mobile). **Step 6:** Commit, ask, push, PR.

### Task 5 (e): `/playground/dynamic` + slow.user

Branch: `feat/app-playground`.

**Files:** Create `src/lib/delay.ts`, `src/app/api/playground/items/route.ts`, `src/app/playground/dynamic/page.tsx`; modify accounts/transactions routes to apply slow.user delay. Test: `tests/python/site/test_playground.py`; add `/playground/dynamic` to `PAGES`.

**Interfaces — Produces:** `sleep(ms)`, `clampDelay(raw: string|null, fallback: number): number` (NaN/negative → fallback, max 10000); `SLOW_USER_DELAY_MS = 2500`. Page timings (defaults, override with `?delay=` for the list only): list fetch 1500 ms; toast appears 1000 ms after click, auto-hides 4000 ms later; "Submit" enabled 2000 ms after mount.

- [ ] **Step 1: Failing tests:**
  - `test_load_data_shows_spinner_then_items`: click "Load data" → `status` "Loading…" visible → list "Results" has 3 items `Alpha`,`Bravo`,`Charlie`; spinner hidden.
  - `test_delayed_toast`: click "Show notification" → `get_by_role("status").filter(has_text="Saved!")` visible, then hidden.
  - `test_button_enabled_after_delay`: "Submit" disabled at load, then `to_be_enabled()`.
  - `test_delay_param_clamped`: the items route returns header `X-Applied-Delay`. `page.request.get` with `delay=abc` → `1500`, `delay=-5` → `1500`, `delay=20` → `20`, `delay=999999` → `10000` (request timeout 15000).
  - `test_slow_user_dashboard`: login as slow.user → total balance appears; measured `/api/accounts` response time ≥ 2400 ms via `page.expect_response`.
  - `test_page_documents_params`: page shows a "Practice controls" note listing `?delay=`.
- [ ] **Step 2–4:** FAIL → implement → PASS + lint/typecheck/build. **Step 5:** MCP screenshot. **Step 6:** Commit, ask, push, PR.

### Task 6 (f): `/learn` rendering curriculum Markdown with 3-tier hints

Branch: `feat/app-learn`.

**Files:** Create `app/scripts/copy-curriculum.mjs`, `src/lib/curriculum.ts`, `src/components/learn/{Markdown,HintTiers,ShowSolution}.tsx`, `src/app/learn/page.tsx`, `src/app/learn/[module]/page.tsx`, placeholder `curriculum/module-00-setup/{README.md,hints.md}` (real content in Task 7). Modify `app/package.json` (`predev`, `prebuild`), `.gitignore` (`app/content/`). Test: `tests/python/site/test_learn.py`.

**Interfaces — Produces:**
- Hints file format (contract for Task 7/8 authors):
  ```md
  ## Exercise 1: <title>
  ### Nudge
  ...
  ### Tool
  ...
  ### Almost
  ...
  ```
- `listModules(): ModuleMeta[]` (`{ slug: "module-00", dir: "module-00-setup", title, available: boolean }`, all 11, 4–10 unavailable); `getModule(slug): { meta, sections: { readme, ticket, testCase }, exercises: Exercise[] } | null`; `parseHints(md: string): Exercise[]` where `Exercise = { n: number; title: string; nudge: string; tool: string; almost: string }`. Malformed hints file → throw at build (fail loud).
- Testids: `hint-{n}-nudge|tool|almost`, `show-solution-{n}`.

- [ ] **Step 1: Failing tests:**
  - `test_learn_index_lists_modules`: 11 links/items; 0–3 links; 4–10 "Coming soon" not links.
  - `test_module_page_renders_markdown`: `/learn/module-00` heading level 1 contains "Module 0"; a code block (`code` element) is rendered; tables rendered as `table` role.
  - `test_hints_are_collapsed_and_ordered`: for exercise 1, "Nudge" button `aria-expanded="false"`; expanding shows text; "Tool" disabled until Nudge opened; "Almost" until Tool opened.
  - `test_show_solution_warns`: click "Show solution" → dialog with text "This shows the full answer" + link to `.../blob/main/tests/python/solutions/test_module00.py` opening in new tab (`target="_blank"`, `rel` includes `noopener`).
  - `test_unknown_module_404`: `/learn/module-99` → 404 page with badge.
- [ ] **Step 2–4:** FAIL → implement (server-side `fs` read of `app/content/curriculum`, `react-markdown` + `remark-gfm`, `generateStaticParams` for 0–3) → PASS + build.
- [ ] **Step 5:** MCP screenshot. **Step 6:** Commit, ask, push, PR. Vercel preview check of `/learn/module-00` happens in Task 9 (first deploy); if Rod connects Vercel earlier, verify here.

### Task 7 (g1): Curriculum Modules 0–1 + reference solutions

Branch: `docs/modules-00-01`.

**Files:** `curriculum/module-00-setup/*`, `curriculum/module-01-locators/*` (all 4 files each, lesson template §8 steps 1–7), `tests/python/solutions/test_module00.py`, `tests/python/solutions/test_module01.py`.

Exercises (each = one test function, one hints section, one acceptance criterion):
- **M0** (marker `module00`): 1 open `/`, expect title "Proving Ground" · 2 click "Start Module 0" → URL `/learn/module-00` · 3 record the niche switcher with `playwright codegen`, keep an assertion that the badge is visible. README covers: terminal basics, install Python (Windows `py` launcher, macOS notes), VS Code + Python ext, venv, `pip install -r`, `playwright install chromium`, run first test, codegen, `--tracing retain-on-failure` + `playwright show-trace`.
- **M1** (marker `module01`): 1 log in as alex.santos → dashboard · 2 locked.user error text · 3 fill and submit `/signup` (text, email, password, checkbox, radio, select, date) · 4 same login test with `?niche=fintech` and a CSS-selector version; explain why the role version is the one that survives a reskin.

- [ ] **Step 1:** Write `ticket.md` + `test-case.md` per module (Step | Action | Test data | Expected result); acceptance criteria numbered AC1…; every exercise maps to one AC.
- [ ] **Step 2:** Write solution tests (role/label locators first, `expect` assertions, no `sleep`, `?now=2026-01-15` where dates show). Run `pytest tests/python/solutions -m "module00 or module01"` 3× → all PASS.
- [ ] **Step 3:** Write README (concept, step→code bridge, Your turn, AI round prompt + review checklist: bad locators, missing assertions, `sleep`, hard-coded data, no cleanup, Done when) and `hints.md` (Nudge/Tool/Almost; Almost has exactly one `____` gap). Every term (terminal, venv, fixture, locator, assertion, trace…) defined on first use.
- [ ] **Step 4:** Verify `/learn/module-00` and `/learn/module-01` render (MCP screenshot), hints parse.
- [ ] **Step 5:** Ask Rod before creating lesson Issues: `gh issue create --template lesson.md` one per exercise. Commit, ask, push, PR.

### Task 8 (g2): Curriculum Modules 2–3 + reference solutions

Branch: `docs/modules-02-03`. Same steps as Task 7.

- **M2** (marker `module02`, `/dashboard`): 1 total balance `₱173,250.75` (`to_have_text`) · 2 8 rows (`to_have_count`) · 3 "Metro Power bill" badge `Pending` · 4 credit card `••7756` visible and not "Frozen" (`not_to_have_text`). README maps "Expected result" column → `expect`.
- **M3** (marker `module03`): 1 slow.user dashboard total appears — no `sleep`, explain auto-waiting · 2 playground spinner → items · 3 toast appears then disappears (`to_be_hidden`) · 4 "Submit" `to_be_enabled` · 5 explain why `time.sleep(3)` is wrong (fixed delay vs actual condition), show `page.expect_response`.

- [ ] **Steps 1–5** as Task 7; run `pytest tests/python/solutions -m "module02 or module03"` 3× → PASS; then full `pytest tests/python/solutions -m "module01 or module02 or module03"` 3× (spec §13).

### Task 9 (h): README, Vercel deploy, screenshots, DoD sweep

Branch: `docs/readme-launch`.

**Files:** `README.md`, `docs/screenshots/{landing,dashboard,learn}.png`, `LICENSE` (if not done).

- [ ] **Step 1 (Rod):** Connect Vercel (Root Directory `app`, setting "Include files outside the root directory" ON). Claude cannot do account steps.
- [ ] **Step 2:** Open the preview URL; verify `/learn/module-00` renders hints (proves curriculum copy works on Vercel). If it fails, fallback: commit `app/content/curriculum` generated by a CI check that fails on drift. Run `pytest tests/python/solutions -m "module01 or module02 or module03" --base-url <preview-url>` → PASS.
- [ ] **Step 3:** Lighthouse a11y: `npx lighthouse <url> --only-categories=accessibility --output=json --chrome-flags="--headless"` for `/`, `/login`, `/dashboard` (dashboard via cookie header). Each ≥ 0.90; fix findings.
- [ ] **Step 4:** Screenshots via Playwright MCP (1440×900, dark) → `docs/screenshots/`.
- [ ] **Step 5:** README: what it is, screenshot, quick start (Windows first), module map, roadmap (link `later` Issues), license MIT, practice-site disclaimer.
- [ ] **Step 6:** Commit, ask, push, PR. After merge, Rod turns on branch protection (require PR + check `e2e`).
- [ ] **Step 7: §11 sweep** — tick each DoD item with evidence. Rod's own attempts (DoD item 5) are Rod's work and are reported as open, not done by Claude.

## Notes found during execution

- **Next.js route announcer** (Task 3): every page has a hidden `<div role="alert" id="__next-route-announcer__">`. A bare `page.get_by_role("alert")` hits strict mode (2 elements). Module 1 must teach this: scope to the form's region, filter by text, or use the test ID.
- **Playwright MCP** isn't loaded in the session that started outside the repo; visual checks for Tasks 2–5 used the desktop app's built-in browser instead.
- **Curriculum delivery changed** (Task 6): instead of copying `curriculum/` into `app/content/` and reading it with `fs`, `app/scripts/build-curriculum.mjs` compiles it into `app/src/generated/curriculum.json` (gitignored) before dev/build/typecheck. The JSON is bundled, so pages never read files outside `app/` at runtime. README markers `{{ticket}}`, `{{test-case}}`, `{{exercises}}` place the generated sections. Still to verify on a real Vercel build: that `../curriculum` is readable during the build step (Root Directory = `app`).
- **Stacked PRs** (Tasks 3–5): deleting a merged base branch made GitHub close the PRs stacked on it (#4, #6). They were re-opened against `main` as #7–#9. From Task 6 on, each PR is merged when green before the next one is opened, so every PR targets `main`.
- **Lighthouse** (Task 9): Lighthouse can't spawn Chrome on this Windows machine (`spawn UNKNOWN`); audits ran against a Playwright-launched Chromium via `--port`. Accessibility: `/` 100, `/login` 100, `/dashboard` 100 (logged in, `?now=2026-01-15&motion=off`) after adding the `<main>` landmark (was 98).
- **Vercel** (Task 9, Rod): Add New Project → import repo → Root Directory `app` → keep "Include files outside the root directory in the Build Step" ON (the prebuild script reads `../curriculum`). Then run `pytest tests/python/solutions --base-url <url>`.
