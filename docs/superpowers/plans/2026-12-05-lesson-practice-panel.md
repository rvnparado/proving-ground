# Lesson Practice Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lesson pages show a live, clickable practice page in a panel on the right, so learners can see and use the page while reading the steps.

**Architecture:** The server lesson page reads a `pg_panel` cookie and wraps the lesson in a client `PracticeLayout`. That component holds the open/closed state in a React context and renders the panel: a same-site `iframe` with a page picker, "open in new tab" and "hide". A small client `PracticeTopline` in the lesson reads the same context to show "Show practice page" (wide screens) or "Open practice page" (narrow). CSS does the 1181 px split.

**Tech Stack:** Next.js 16 App Router, React 19, lucide-react, plain CSS in `globals.css`, pytest-playwright.

**Spec:** `docs/superpowers/specs/2026-12-05-lesson-practice-panel-design.md` (mockup: `docs/mockups/practice-panel.html`).

## Global Constraints
- Every interactive element has an accessible name AND a `data-testid` (CLAUDE.md rule 6).
- No route, existing accessible name or existing `data-testid` changes (rule 4).
- The practice badge stays on every page, the framed page included (rule 5).
- Determinism: no randomness or time-dependent rendering (rule 3).
- Never touch `tests/python/attempts/`.
- Wide layout from **1181 px**; the existing header breakpoint is `max-width: 1180px`.

## Review Focus
1. **Duplicate test IDs.** "Hide" (in the panel) and "Show" (in the lesson) share `learn-practice-toggle`. Only one may exist in the DOM at a time, or `get_by_test_id` hits strict mode. The test checks `to_have_count(1)` in both states.
2. **A lesson opened inside the panel.** It must render without its own panel. The test frames a lesson page and checks the panel count is 0.
3. **Console errors from the framed page.** Playwright's `console` event includes iframes, so the existing `console_errors` fixture now covers the framed page too. Every learn test must stay green.
4. **Hidden state survives a reload** without the layout jumping: the server reads the cookie, not only client state. The test reloads and checks.
5. **Module 2's panel sets the practice clock.** Its page is `/dashboard?now=2026-01-15`, so the proxy stores `pg_now` for the whole site. This is intended (Module 2 needs that clock) and the Reset button clears it. It's documented in the design; no test.

---

### Task 1: Practice panel

**Files:**
- Modify: `app/src/lib/modules.ts` (add `PRACTICE_PAGES`)
- Modify: `app/src/lib/prefs.ts` (add `COOKIE.panel = "pg_panel"`)
- Modify: `app/src/lib/testids.ts` (6 IDs under `learn`)
- Create: `app/src/components/learn/PracticePanel.tsx`
- Modify: `app/src/app/learn/[module]/page.tsx`
- Modify: `app/src/app/globals.css` (lesson section)
- Modify: `app/src/app/api/reset/route.ts` (also clear `pg_panel`)
- Test: `tests/python/site/test_learn.py`

**Interfaces:**
- `PRACTICE_PAGES: Record<number, string[]>`:
  - `0: ["/", "/learn"]`
  - `1: ["/login", "/signup"]`
  - `2: ["/dashboard?now=2026-01-15"]`
  - `3: ["/playground/dynamic", "/dashboard?now=2026-01-15"]`
- `TESTIDS.learn`:
  - `practicePanel: "learn-practice-panel"`
  - `practiceFrame: "learn-practice-frame"`
  - `practiceSelect: "learn-practice-select"`
  - `practiceOpen: "learn-practice-open"`
  - `practiceToggle: "learn-practice-toggle"`
  - `practiceLink: "learn-practice-link"`
- `PracticeLayout({ pages: string[]; initialOpen: boolean; children: ReactNode })`: renders `<div className="lesson-layout" data-panel="open|closed">{children}<aside …/></div>`.
- `PracticeTopline()`: the "Show practice page" button and the "Open practice page" link. It must be used inside `PracticeLayout`.

- [ ] **Step 1: Write the failing tests** in `test_learn.py`. pytest-playwright's default viewport is 1280×720, so the panel is open.
  - `test_practice_panel_shows_module_page`: on `/learn/module-01`, the complementary landmark "Practice page" is visible, and `page.frame_locator('[data-testid="learn-practice-frame"]').get_by_role("button", name="Log in")` is visible.
  - `test_practice_picker_switches_page`: select `/signup` in combobox "Practice page". The frame then shows the button "Create account", and the frame `title` is "Practice page: /signup".
  - `test_practice_panel_hide_persists`: click "Hide practice page", then reload. The panel has count 0, the button "Show practice page" is visible, and `get_by_test_id("learn-practice-toggle")` has count 1. Click Show; the panel is visible, again with toggle count 1.
  - `test_practice_link_on_narrow_screen`: `page.set_viewport_size({"width": 1024, "height": 768})` on `/learn/module-01`. The link "Open practice page" is visible with `href="/login"` and `target="_blank"`, and the panel is hidden.
  - `test_lesson_inside_frame_has_no_panel` (uses the `base_url` fixture): `page.set_content(f'<iframe src="{base_url}/learn/module-01" style="width:1400px;height:800px"></iframe>')`. The framed lesson's h1 contains "Module 1", and its `learn-practice-panel` count is 0.
- [ ] **Step 2: Run** `pytest tests/python/site/test_learn.py -k practice` against the running build. Expected: 5 FAIL.
- [ ] **Step 3: Implement.**
  - Cookie: `pg_panel=closed` is written with the same options as the theme cookie. Opening sets `max-age=0`.
  - The lesson page reads `pg_panel` through `cookies()`, wraps `<article>` in `PracticeLayout`, and replaces the kicker `<p>` with `<div className="lesson-topline">` holding the kicker and `<PracticeTopline/>`.
  - `PracticeLayout` sets `framed` in a `useEffect` (`window.self !== window.top`). When framed, it renders only `children`, inside `lesson-layout data-panel="closed"`.
  - The panel `aside` has `aria-labelledby` pointing to an h2 "Practice page".
  - The picker is a native `select` with a visually hidden label "Practice page".
  - "Open in new tab" opens `frame.contentWindow.location.href`, falling back to `src`.
  - The iframe has `title="Practice page: <path>"` and `loading="lazy"`.
  - Conditional rendering ensures only one toggle button exists at a time.
  - CSS: port it from the mockup.
    - `@media (min-width: 1181px)`: `.site-main:has(> .lesson-layout[data-panel="open"])` gets `max-width: none`, and the layout becomes a grid of `minmax(0,42rem) minmax(0,1fr)` with `2.5rem` gap. The panel is sticky at `top: calc(4.1rem + 1.25rem)` with height `calc(100vh - 4.1rem - 2.5rem)`.
    - `@media (max-width: 1180px)`: hide `.practice-panel` and `.practice-show`.
    - At 1181 px and above, hide `.practice-link`.
  - Reset clears `pg_panel` along with the other preference cookies, if reset already clears preferences; otherwise leave reset alone.
- [ ] **Step 4: Run** `npm run lint && npm run typecheck`, then build, start, and run `pytest tests/python/site/test_learn.py`. Expected: all PASS.
- [ ] **Step 5: Full check.** Run `pytest tests/python` (site and solutions) **3×**. All must pass.
- [ ] **Step 6: Visual check.** Screenshot `/learn/module-01` at 1440×900 (open, scrolled to the manual test case), hidden, and 1024×768 in the browser pane, and compare against the mockup. Run Lighthouse accessibility on `/learn/module-01`; it must stay at 100.
- [ ] **Step 7: Commit, push** `feat/learn-practice-panel`, **open the PR** with the template, and merge when `e2e` is green.
