# Polish Batch 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Proving Ground read as a finished product: roadmap instead of a coming-soon wall, brand and link preview, a calm header, footer/About/changelog, lesson upgrades, and progress kept in the browser.

**Architecture:** Three stacked PRs.
- **A** changes the shell: layout, header, footer, home, `/learn`, and two new pages.
- **B** changes lesson rendering: the Markdown component and the lesson page.
- **C** adds a small client progress store and the components that read it.

Each PR ships with its own tests.

**Tech Stack:** Next.js 16 App Router (`icon.svg`, `apple-icon.tsx`, `opengraph-image.tsx`, `robots.ts`, `sitemap.ts` file conventions; `next/og` `ImageResponse`), React 19 `useSyncExternalStore`, react-markdown, pytest-playwright.

**Spec:** `docs/superpowers/specs/2026-12-06-polish-batch-1-design.md` · mockups `docs/mockups/batch-1/`.

## Global Constraints
- Every interactive element has an accessible name AND a `data-testid`. `test_interactive_elements_have_testids` runs on every `PUBLIC_PAGES` entry.
- Existing test IDs keep their meaning. In particular `start-module-0`, `footer-github-link`, `niche-switcher` and `reset-practice-data` are unchanged.
- The practice badge stays on every page. No outside URLs for images or fonts.
- Fresh browser = no progress. The server never renders progress.
- Never touch `tests/python/attempts/`.
- Conventional commits ending in `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus
1. **Moving the niche picker and Reset** off `/` breaks `test_shell` tests that start at `/`. Move those tests to `/login`, keeping their assertions.
2. **Duplicate test IDs.** `code-copy` repeats on a page, which is fine for `get_by_test_id(...).first`. The OS tab IDs repeat per tab group too; tests scope to a group.
3. **Hydration mismatch.** Progress and OS choice come from `localStorage`. Use `useSyncExternalStore` with a server snapshot (no progress, Windows), so the first client render matches the server. The `console_errors` fixture catches hydration warnings.
4. **Module 0's reference tests** click "Start Module 0" on a fresh browser. The CTA must keep that name and `href` when there is no progress.
5. **`/learn` heading order** is 98 in Lighthouse today. Add an `h2` "Modules" above the course list.

---

### Task A: Looks like a product (branch `feat/polish-shell`)

**Files:**
- Modify: `app/src/components/landing/CourseList.tsx`, `app/src/app/page.tsx`, `app/src/app/learn/page.tsx`, `app/src/app/layout.tsx`, `app/src/components/shell/Header.tsx`, `app/src/lib/testids.ts`, `app/src/app/globals.css`, `app/package.json` (version 1.1.0), `app/scripts/build-curriculum.mjs` (also emit `src/generated/changelog.json` from `../CHANGELOG.md`)
- Create:
  - Shell: `app/src/components/shell/BankOnly.tsx`, `app/src/components/shell/Footer.tsx`, `app/src/components/shell/Mark.tsx`
  - Icons and preview: `app/src/app/icon.svg`, `app/src/app/apple-icon.tsx`, `app/src/app/opengraph-image.tsx`
  - Crawlers: `app/src/app/robots.ts`, `app/src/app/sitemap.ts`
  - Pages: `app/src/app/about/page.tsx`, `app/src/app/changelog/page.tsx`, `CHANGELOG.md`
- Delete: `app/src/app/favicon.ico`
- Test: `tests/python/site/test_shell.py`, `tests/python/site/test_learn.py`, new `tests/python/site/test_pages.py`, and `conftest.py` `PUBLIC_PAGES` (+ `/about`, `/changelog`)

**Interfaces:**
- `CourseList({ variant: "home" | "learn"; testId })`:
  - Renders list "Course modules" (available modules only).
  - `home`: then `<p>` with link "See the 7 modules on the roadmap" → `/learn#roadmap` (`landing-roadmap-link`).
  - `learn`: then `<section id="roadmap">`, h2 "On the roadmap", list "Roadmap" (no links).
- `BankOnly({ children })`: client; renders children only when `usePathname()` starts with `/login`, `/signup`, `/dashboard` or `/playground`.
- `Footer()`: server, in the layout after `<main>`.
  - Navs "Learn" (Modules, Roadmap, Changelog) and "Project" (About, GitHub, Report a problem, MIT licence).
  - Version `v{pkg.version}`.
  - Test IDs: `footer-modules`, `footer-roadmap`, `footer-changelog`, `footer-about`, `footer-github-link`, `footer-report`, `footer-license`, `footer-home`.
- `Mark()`: the SVG mark (tick inside a notched rounded square), used in the header wordmark and footer.
- `metadataBase`: `process.env.NEXT_PUBLIC_SITE_URL ?? "https://proving-ground-khaki.vercel.app"`.

- [ ] **A1: Tests first.**
  - Update `test_landing_content`: "Course modules" has 4 items, and `landing-roadmap-link` href is `/learn#roadmap`.
  - Update `test_learn_index_lists_modules`: 4 linked items; a "Roadmap" list of 7 items with 0 links; an h2 "Modules".
  - Move `test_niche_switcher_options`, `test_disabled_niche_param_falls_back_to_fintech` and `test_reset_button` to `/login`.
  - Add `test_practice_controls_only_on_bank_pages` (parametrized): absent on `/`, `/learn`, `/learn/module-01` and `/about`; present on `/login` and `/playground/dynamic`.
  - New `test_pages.py`:
    - The footer is on `/` with the 8 links and the version `v1.1.0`.
    - `/about` has h1 "About Proving Ground" and the badge.
    - `/changelog` has a heading "1.1.0".
    - `meta[property="og:image"]` exists on `/`.
    - `/robots.txt` and `/sitemap.xml` return 200, and the sitemap lists `/learn/module-03`.
- [ ] **A2: Run them against the current build.** Expected: the new and updated tests FAIL.
- [ ] **A3: Implement** as in the Interfaces, styled like the mockups.
  - `opengraph-image`: 1200×630, ink background, the mark, the headline "Turn the test cases you already write into Playwright tests.", and the site name. The font comes from `@fontsource/ibm-plex-sans/files/*-600-normal.woff` read with `fs`.
  - `apple-icon`: 180×180, the mark on ink.
  - Delete the old landing `<footer>`.
- [ ] **A4: Check.** Run lint and typecheck, then build + `pytest tests/python` (all pass). Commit `feat(shell): roadmap, brand mark, link preview, bank-only practice controls, footer, About and changelog`.

### Task B: Lesson upgrades (branch `feat/lesson-upgrades`, based on A)

**Files:**
- Create: `app/src/components/learn/CodeBlock.tsx`, `app/src/components/learn/OsTabs.tsx`, `app/src/lib/os.ts`
- Modify: `app/src/components/learn/Markdown.tsx`, `app/src/app/learn/[module]/page.tsx`, `app/src/lib/modules.ts` (`LESSON_META`), `app/src/lib/testids.ts`, `app/src/app/globals.css`, `curriculum/module-00-setup/README.md` (the venv block gets a following `bash` block; drop that macOS note)
- Test: `tests/python/site/test_learn.py`

**Interfaces:**
- `LESSON_META: Record<number, { minutes: number; level: "Beginner"; learn: [string, string, string] }>`
- `CodeBlock({ children })`: client; wraps a `<pre>` and adds the button "Copy code" (`code-copy`). It copies the `pre`'s `textContent`, then shows "Copied" for 2000 ms.
- `OsTabs({ win, mac })`: client.
  - A tablist "Operating system" with tabs "Windows (PowerShell)" (`os-tab-windows`) and "macOS (Terminal)" (`os-tab-macos`), each panel a `CodeBlock`.
  - `useOs()` from `lib/os.ts`: `localStorage` key `pg_os`, server snapshot `"windows"`, and a custom event so every group switches together.
- `Markdown`: splits text at each "```powershell … ```" immediately followed (whitespace only) by "```bash … ```" and renders that pair as `OsTabs`. All other `pre` go through `CodeBlock`.
- Lesson page:
  - `<section aria-label="About this module" data-testid="lesson-meta">` with a `dl` (Time, Level) and "You will learn".
  - At the end, a `lesson-end` row: link "Report a problem with this lesson" (`lesson-report-link`) →
    `${REPO_URL}/issues/new?template=lesson.md&title=${encodeURIComponent("[Module N] ")}`, `target=_blank`.

- [ ] **B1: Tests first:**
  - `test_copy_button_copies_code`: grant `clipboard-read`/`clipboard-write`. On `/learn/module-01`, the first copy button gives clipboard text equal to its block's text and shows the button "Copied".
  - `test_os_tabs_switch_and_persist`: on `/learn/module-00`, select macOS; the panel shows `source .venv/bin/activate`; after a reload, macOS is still selected.
  - `test_lesson_meta`: Module 1 shows "40 minutes" and "Beginner".
  - `test_report_link`: `href` contains `template=lesson.md` and `%5BModule%201%5D`.
- [ ] **B2: Run.** Expected: FAIL. **B3: Implement.** **B4: Check** as in A4. Commit `feat(learn): copy buttons, Windows/macOS tabs, lesson box, report link`.

### Task C: Progress and skip (branch `feat/progress`, based on B)

**Files:**
- Create: `app/src/lib/progress.ts`, `app/src/components/learn/Progress.tsx` (exports `ExerciseDone`, `ModuleSkip`, `ModuleDone`, `ModuleStatus`, `ContinueCta`, `MarkStarted`)
- Modify: `app/src/app/page.tsx` (CTA), `CourseList.tsx` (status badge), the lesson page, `testids.ts`, `globals.css`
- Test: new `tests/python/site/test_progress.py`

**Interfaces:**
- `progress.ts`:
  - `type ModuleProgress = { status: "started" | "done" | "skipped"; exercises: number[] }`
  - `useProgress(): Record<string, ModuleProgress>` (server snapshot `{}`; the client snapshot is cached by the raw string so it is referentially stable)
  - `setModule(slug, next | null)`, `toggleExercise(slug, n, done)`, `markStarted(slug)`
  - Key `pg_progress`, custom event `pg-progress`.
- Test IDs: `exercise-done-<n>` (checkbox "I've done this exercise"), `module-skip`, `module-skipped-note`, `module-reset`, `module-done`, `module-status-<NN>`. `start-module-0` stays on the CTA.
- `ContinueCta`:
  - No progress: "Start Module 0" → `/learn/module-00`.
  - Otherwise: "Continue Module N" for the first available module not done/skipped.
  - All done: "Review the course" → `/learn`.

- [ ] **C1: Tests first** (fresh context each):
  - Tick exercise 2 on module 01 and reload; it is still ticked.
  - Skip module 01; `/learn` shows `module-status-01` "Skipped"; Reset clears it.
  - Mark modules 00–03 done; the home CTA reads "Review the course".
  - Visit module 01, then go home; the CTA reads "Continue Module 0", and `module-status-01` reads "In progress · 0/4".
- [ ] **C2: Run.** Expected: FAIL. **C3: Implement.** **C4: Check** as in A4. Commit `feat(learn): progress ticks, skip and done, continue where you left off`.

### Task D: Verify and ship
- [ ] Run the full `pytest tests/python` 3× on the production build; all pass.
- [ ] Run Lighthouse accessibility on `/`, `/learn`, `/learn/module-01` and `/about`: 100 each.
- [ ] Screenshot home, `/learn`, a lesson and About at 1440 and 375 wide in the browser pane, and compare with the mockups.
- [ ] Add `CHANGELOG.md` entries (already part of A). Push the three branches and open three PRs (B based on A, C based on B).
  - Ask Rod before merging.
  - Merge in order without deleting the base branches until the next PR is retargeted to `main`.
