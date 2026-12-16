# In-browser exercise runner, and clickable module cards — design

**Status:** DRAFT 2026-12-16, builder check answered in §6 · addendum to `2026-12-05-playwright-practice-site-design.md` (v1.2).

## Intent
Rod (and every learner) has nowhere on the site to write an exercise answer, run it, and find out whether it's
right. Today the only path is the local one: VS Code, `tests/python/attempts/`, `pytest`. That path stays (it's
what jobs use), but a learner should also be able to:

1. write the test for an exercise right under it,
2. press **Run** and watch it drive the practice page beside the lesson,
3. press **Submit** and get a clear verdict: passed, or what's wrong, why, and which hint to open.

Separately, on `/learn` the module cards don't look clickable. They should, without becoming loud.

## Who it's for
Manual testers on their first steps into automation, who may not have Python installed yet, and Rod's
portfolio: "write a Playwright test in the page and watch it run" is the thing a visitor remembers.

## Goals
- Each exercise gets an editor, **Run** and **Submit**, in Modules 0–3.
- Code runs in the learner's browser, with no server and no account, and drives the live practice panel.
- Feedback is written by us, per exercise, and is the same every time for the same code.
- Passing an exercise on Submit ticks "I've done this exercise" (the existing progress).
- `/learn` module cards are obviously clickable: the whole card is one link, with a visible hover and focus
  state, an "Open" cue, and the progress badge.

## Non-goals
- Real Playwright. The runner is a look-alike that covers what Modules 0–3 teach.
- AI feedback (Rod chose built-in checks).
- Replacing the local setup. Module 0 still teaches it; the README and lessons say both paths exist.
- Saving code anywhere except the learner's own browser.
- Modules 4+ (OTP, iframes, uploads, API); they get runner support when they are written.

## Anti-goals (failure even if it works)
- **A test passes in the browser but would fail with real Playwright, or the other way round,** for anything
  Modules 0–3 teach. The look-alike must be strict, as Playwright is: strict mode, auto-waiting, and the same
  timeouts.
- **Running a test changes the learner's own site state in a way they didn't ask for** (e.g. leaves them logged
  in as `locked.user` in the real tab without saying so).
- **Feedback that gives the answer away** before the learner has opened the hints. Feedback points to the hint
  tier; it doesn't paste the solution.
- **Anything loaded from another site.** Python and every library are served from our own domain (rule 3).
- **Rule 1:** nothing here reads or writes `tests/python/attempts/`.

## Approaches (decided with Rod)
| | Where code runs | Trade-off |
|---|---|---|
| **A (chosen)** | **In the browser:** Python via Pyodide (Python compiled to run inside a web page), with a Playwright look-alike that drives the practice panel | Free, no server, works for anyone, and you watch it run. It's a look-alike: only what we implement exists. |
| B | Real Playwright on a server | Exact behaviour, but needs paid servers, a sandbox for strangers' code, and sign-in. |
| C | Check the code without running it | Cheapest, but you never see your test run. |

**Feedback:** built-in checks per exercise (chosen) / checks + AI tutor / AI only.
**Local setup:** stays, alongside (chosen) / replaced.

## How it works

### 1. Where it appears
- **Exercise section, after the hints:** the editor, then **Run**, **Submit**, **Reset code**, then a result
  panel.
- **Starter code:** only the test's signature and a comment, e.g.
  `def test_login_success(page: Page):\n    # Write the steps from the test case here\n    ...`.
  No locators, no answer.
- **Saving:** code is kept per exercise in `localStorage` (`pg_code`). **Reset code** restores the starter.
- **Where the test runs:**
  - Wide screens: in the practice panel. If the panel is hidden, Run opens it.
  - Narrow screens (no panel): a frame appears under the editor while the test runs.

### 2. Running Python in the page
- **Pyodide:** pinned version from npm, copied to `public/pyodide/` at build time and served from our domain.
  - It loads only when the learner first presses Run (about 10 MB, then cached by the browser).
  - The button reads "Loading Python… (first time only)".
- **The worker:** Python runs in a Web Worker, a background thread, so a long test doesn't freeze the page.
  - Python's Playwright calls are synchronous, as in the real sync API. The worker sends each call to the page
    and waits for the answer with `SharedArrayBuffer` and `Atomics.wait`.
  - This needs the site to be "cross-origin isolated": the response headers
    `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` on every page
    (`next.config.ts` `headers()`). We load nothing from other sites, so nothing breaks. The panel frame is the
    same site and carries the same headers.
- **Imports:** the learner's code may `import re`, `import pytest` (a tiny shim: markers do nothing) and
  `from playwright.sync_api import Page, expect`. That last import gives them our look-alike.
- **Which tests run:** every `def test_*(page)` the learner wrote, each with a fresh page, the same way pytest
  calls them.

### 3. The Playwright look-alike (`playwright.sync_api` shim)
Python classes `Page`, `Locator`, `expect`, `Response` forward to a JavaScript engine in the page. That engine
acts on the panel's `iframe` document (same site, so it has full access).

- **Page:** `goto(path)`, `reload()`, `url`, `title()`, the `get_by_*` methods below, `locator(css)`,
  `expect_response(url_glob)` (as a `with` block with `.value.ok` / `.value.status`).
- **Locators:**
  - `get_by_role(role, name=, exact=, level=, checked=)`
  - `get_by_label`, `get_by_text`, `get_by_test_id`, `get_by_placeholder`
  - `.filter(has_text=, visible=)`, `.first`, `.last`, `.nth(i)`, chained `get_by_*`
  - `click`, `fill`, `check`, `uncheck`, `select_option(value|label)`, `press`
  - `count()`, `inner_text()`, `text_content()`, `is_visible()`, `get_attribute()`, `input_value()`
- **expect():** `to_have_url`, `to_have_title`, `to_have_text` (str, regex, list), `to_contain_text`,
  `to_have_count`, `to_be_visible`, `to_be_hidden`, `to_be_enabled`, `to_be_disabled`, `to_be_checked`,
  `to_have_attribute`, `to_have_value`, the `not_to_*` form of each, and `timeout=`.
- **Behaviour that must match Playwright:**
  - **Roles and accessible names** come from `dom-accessibility-api` (MIT), the same rules browsers use.
    Name matching is case-insensitive and substring by default, exact with `exact=True`.
  - **Strict mode:** an action on a locator that matches 2+ elements fails with Playwright's message shape:
    "strict mode violation: get_by_role("alert") resolved to 2 elements".
  - **Auto-wait:** actions wait for the element to be attached, visible, enabled and stable.
  - **Timeouts, the same as Playwright:**
    - `expect` retries for up to 5 s.
    - Actions, `goto` and `expect_response` wait up to 30 s.
    - `timeout=` is honoured everywhere.
    - So a long wait doesn't look frozen, the result panel shows `Waiting for get_by_label("Usernme")… (up to
      30 s)` with a **Stop** button.
  - **Errors** name the locator, the expectation and the actual value ("Expected: … Received: …"), as
    Playwright's do.
  - **Unsupported calls** (anything not listed) fail with: "`page.foo` isn't available in the browser runner
    yet. Run this test locally with pytest." They are never silently ignored.
- **Fresh state for each test.** Real Playwright gives every test an empty browser. The frame shares the
  learner's cookies and `localStorage`, so the runner saves and restores them around each run:
  1. **Save:** the learner's readable cookies (`pg_theme`, `pg_motion`, `pg_niche`, `pg_now`, `pg_panel`) and
     every `pg_*` key in `localStorage` (progress, OS choice, saved code).
  2. **Clear:**
     - Clear those cookies and remove the `pg_*` storage keys.
     - Call `POST /api/logout`. The session cookie is `httpOnly`, so only the server can clear it.
     - Load `about:blank` in the frame.
  3. **Run** each test, repeating step 2 between tests.
  4. **Restore:** put the saved cookies and storage back. Only then does Submit record the result in progress,
     so a run never overwrites the learner's own state.

  **What a run doesn't restore:**
  - The Kaha Bank login, because the runner can't read an `httpOnly` cookie. The result says "Tests run as a
    fresh visitor, so you were logged out of Kaha Bank."
  - Nothing else: the learner's motion, niche and clock settings survive a run.

  **Not used:** `/api/reset`. It would delete the learner's own preference cookies, and clearing the frame does
  its job here.
- **Page size, the same as Playwright:**
  - While a test runs, the frame renders at Playwright's default 1280×720 and is scaled down to fit the panel.
    Pages lay out exactly as they do in CI, with no different breakpoints.
  - When no test is running, the panel goes back to its normal responsive size.
- **Watching it run (added 2026-12-16 at Rod's request).** A login test takes about a second, which is too
  fast to follow, so Run shows its work:
  - **Highlight:** before each action and each `expect`, the element it found gets a mint outline and a small
    tag naming the locator, e.g. `get_by_label("Username")`.
    - The outline is drawn in the lesson page, over the frame, never inside the practice page. So it can't
      change what a locator finds, what is visible, or what a click hits.
    - A failed `expect` outlines in coral, on the element it checked, when there is exactly one.
  - **Speed toggle** next to Run, a three-way choice:
    - **Normal:** no pause.
    - **Slow (default):** 500 ms pause with the highlight shown before each step. The same idea as Playwright's
      `slow_mo`.
    - **Step:** waits before each step until the learner presses **Next step**. The test can't time out while
      it is paused.
  - The choice is remembered (`localStorage` `pg_run_speed`).
  - **Submit always runs at Normal speed, without highlights.** It's for checking, not watching.
  - **The pause never changes a result.** Timeouts count only the time spent waiting for the page, not the
    pause. So a test passes or fails the same way at every speed.

### 4. Submit and feedback
Submit = Run + checks. Checks run in Python using its own `ast` module, which reads code structure rather than
text, so formatting doesn't matter. The verdict shows, in order:

1. **Python errors**, with plain wording and the line number, e.g. "Line 4: Python expected the line to be
   indented (start with spaces), because it's inside the test."
2. **Run result:** each test passed or failed, with the look-alike's error.
3. **General checks** (every exercise), each with the reason it matters:
   - `time.sleep` or `wait_for_timeout` → why fixed waits make tests slow and flaky; point to Module 3.
   - No `expect(...)` in a test → "a test without an assertion passes even when the page is wrong".
   - A CSS or XPath locator (`locator("#…")`, `"//…"`) where a role or label works → why user-facing locators
     survive redesigns.
   - A plain `assert` on something that changes over time (`assert page.url == …`) → use `expect`, which waits.
   - A test function not named `test_*` → pytest won't find it.
4. **Exercise checks** live in `curriculum/module-NN/checks.md`, one block per exercise. Each check:
   - an `id`;
   - what to look for: "calls `get_by_label` with `Username`", "asserts text `₱173,250.75` exactly",
     "uses `expect_response` before the click";
   - severity: **must** (blocks a pass) or **tip** (shown, doesn't block);
   - a "why" sentence;
   - which hint tier to open: Nudge, Tool or Almost.

   The build script compiles `checks.md` into the curriculum JSON and fails the build on a malformed check, like
   `hints.md` today.

   **What checks read:** the whole editor, including helper functions such as the reference files' `log_in(...)`.
   A call made inside a helper counts.

   **Check kinds** are a fixed set, with no free-form Python, so the build can validate them:
   - `calls`: a method is called with a given argument, e.g. `get_by_label "Username"`.
   - `asserts-text`: an `expect(...)` checks an exact string or pattern.
   - `asserts`: a given `expect(...)` matcher is used.
   - `order`: call A comes before call B, e.g. `expect_response` before `click`.
   - `forbids`: a call must not appear.

   **Who writes them:** Claude writes every Module 0–3 check. Each one is proved against the reference solutions
   and the known-wrong samples. Rod reviews only the wording of the general checks, because the exercise checks
   reveal answers to exercises he is doing himself.

**Verdicts:**
- **Passed:** every test passed and no **must** check failed. The exercise is ticked, and tips are shown.
- **Not yet:** otherwise. The first failing item is shown first, plus "Open the Tool hint" as a link that opens
  that tier. It never shows the solution.

**When a passing submission is suspicious:** a passing test with a **must** failure is still "Not yet". For
example, the test passed but asserts nothing about the header name AC1 requires.

### 5. Learn page cards
- **One link per card:** each live module card is a single `<a>` covering the whole card. Its accessible name is
  "Module N: Title", and it keeps the existing test ID `learn-module-link-NN`.
- **Look:**
  - A card surface (glass and line border, like the lesson box).
  - On hover and keyboard focus: the border turns mint, the surface lifts slightly, the cursor is a pointer, and
    the focus ring is visible.
  - Bottom row: the progress badge on the left, and "Start", "Continue" or "Review" with an arrow icon on the
    right (the arrow is a lucide icon, not a text "→").
- **Roadmap modules** stay as the plain muted list with no card and no cue, so the difference is obvious.
- **The home page** course list uses the same cards.

### 6. Answers to the builder check
- **One submission is one exercise.**
  - The exercise's editor holds the learner's code: one or more `test_*` functions, plus any helpers.
  - Submit runs every test in that editor, and ticks only that exercise.
  - The starter names the test the exercise asks for. If that test is missing, Submit says: "Exercise 1 asks for a
    test named `test_login_success`."
- **Parity is checked per module file, not through Submit.**
  - A test-only page, `/learn/runner-check` (not linked, `noindex`), runs a whole reference file in the runner
    and reports each test.
  - The site test asserts every test passes. No progress is written.
- **Module 0, Exercise 3 (record a test with codegen):** it gets an editor, with the note "Record this one locally
  with `playwright codegen`, then paste the test here to check it". Its checks don't require code that only
  codegen writes.
- **Timeouts:** Playwright's own (see §3), because matching Playwright matters more than failing fast. The Stop
  button covers the long-wait case.

## Tests
- **Runner parity (the outside check):**
  - A site test loads each module's reference solution file into the browser runner, Submits it, and expects
    **Passed**. These files are the ones CI already runs with real Playwright, so both runners agree on the same
    code.
- **Known-wrong samples:** `tests/python/site/runner_samples/` holds one wrong answer per common mistake. Each
  must produce its specific feedback (check `id`) and verdict "Not yet":
  - `sleep`
  - no assert
  - a CSS locator
  - a strict-mode violation
  - the wrong text
  - a missing `expect_response`
  - a syntax error
- **Runner behaviour:**
  - The strict-mode message text.
  - An `expect` timeout message after 5 s.
  - An action with `timeout=1000` fails after 1 s.
  - Stop ends a long wait.
  - After a run, the learner's `pg_motion`, `pg_niche`, `pg_now` and `localStorage` progress are what they were
    before it.
  - The frame renders at 1280×720 while a test runs.
  - **Slow and Step:** the highlight appears over the right element with the locator tag. Step waits for
    **Next step**. Slow, Step and Normal give the same verdict on the same code.
  - The highlight is never inside the practice page's DOM: the page's element count is the same before and
    during a run.
  - An unsupported call gives a clear message.
  - The run logs the learner out (with the note shown).
  - Code persists after a reload; Reset code restores the starter.
- **Learn cards:**
  - Each card is one link with the right name and `href`.
  - Hover/focus styles exist (computed border colour changes).
  - The roadmap items have no links.
- All existing tests pass 3×. Lighthouse accessibility stays 100 on `/learn` and a lesson.
- With cross-origin isolation on, every page still loads, and the browser console has no errors.

## Decided by Claude (Rod can override)
- **Editor:** CodeMirror 6 (MIT, about 150 KB), for Python highlighting, Tab indents and line numbers. It is
  accessible (labelled "Your test for exercise N") and gets the test ID `exercise-editor-N`. A plain textarea
  fallback is used if it fails to load.
- **Worker and `SharedArrayBuffer`** rather than the newer JavaScript Promise Integration, which is Chrome-only
  today.
- **Pyodide** is pinned and self-hosted; a build step copies it from `node_modules/pyodide`.
- **Test IDs:** `exercise-run-N`, `exercise-submit-N`, `exercise-reset-N`, `exercise-result-N`; card test IDs
  unchanged.

## Left to the builder
- The internal message protocol between the worker and the page engine.
- How the look-alike computes "stable" (two animation frames with the same box is fine).
- Exact wording of the general checks, within the meaning above. Rod reviews the copy in the PR.
- Splitting into PRs. Suggested:
  1. Learn cards (small).
  2. Runner core: Pyodide, worker, look-alike, Run.
  3. Submit, checks and `checks.md` for Modules 0–3.
