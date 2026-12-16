# In-browser exercise runner and clickable module cards: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for
> tracking.

**Goal:** a learner writes an exercise's test under the exercise, runs it against the practice page and watches
it run, then submits it for a verdict with explanations. Separately, the `/learn` module cards look clickable.

**Architecture:**
- **Python in a Web Worker.** Python runs in a Web Worker via Pyodide.
  - Its `playwright.sync_api` builds Playwright's own selector strings.
  - It makes synchronous calls to the page through a `SharedArrayBuffer` bridge.
- **Playwright's engine in the practice frame.** The page evaluates **Playwright's own in-page engine**
  (`InjectedScript`) inside the practice frame.
  - The engine is extracted at build time from the pinned `playwright-core` npm package.
  - It answers the calls: locators, strict mode, actionability, `fill`/`selectOptions`, every `expect`
    matcher.
  - Only the retry loop, the timeouts, event dispatch for clicks, navigation and the highlight are ours.

**Tech stack:**
- Next.js 16.5 (App Router), React 19
- `pyodide@314.0.8` (self-hosted)
- `playwright-core@1.65.2`, build-time only. It matches the Python `playwright==1.65.3` driver.
- CodeMirror 6 (`codemirror`, `@codemirror/lang-python`)
- pytest-playwright site tests

**Spec:** `docs/superpowers/specs/2026-12-16-in-browser-runner-design.md`.

**Change from the spec, decided while planning:** §3 planned a JS look-alike built on `dom-accessibility-api`.
Using Playwright's own `InjectedScript` instead gives exact parity for locators, names and matchers, which is the
spec's first anti-goal. Everything else in §3 stands.

## Global constraints
- Never read or write `tests/python/attempts/`.
- Everything is served from our own origin. Pyodide, the injected script and the Python runtime are copied into
  `app/public/` at build time and git-ignored.
- `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` are set on every
  route.
- Every interactive element gets an accessible name and a `data-testid`.
- Timeouts:
  - `expect`: 5000 ms.
  - Actions, `goto` and `expect_response`: 30000 ms.
  - A pause (Slow/Step) never counts toward a timeout.
- The frame is 1280×720 while a test runs. The highlight lives in the lesson page, never in the frame's DOM.
- **Speed** is stored in `localStorage` `pg_run_speed`:
  - Values: `normal` | `slow` | `step`. Default `slow`.
  - Slow pauses for 500 ms.
- **Saved state:**
  - The learner's code is stored in `localStorage` `pg_code` as `{ "module-01": { "1": "…" } }`.
  - Around a run, the runner saves, clears and restores the readable cookies `pg_theme`, `pg_motion`,
    `pg_niche`, `pg_now` and `pg_panel`, plus every `localStorage` key starting with `pg_`.
  - It logs out through `POST /api/logout` before each test and after the run.
- Copy uses sentence case, active voice, and no apologies.

## Review focus
1. **The practice frame navigates during an action**, e.g. a click that logs in. The next call must re-resolve
   against the new document and must not throw "not connected". Test: `test_run_login_then_assert` (Task 3).
2. **The learner presses Stop mid-wait, then runs again.** The second run must work. Test:
   `test_stop_then_run_again` (Task 3).
3. **An infinite Python loop** (`while True: pass`). Stop must interrupt it. Test: `test_stop_interrupts_loop`
   (Task 3).
4. **A run on a narrow screen** (no panel). The inline frame appears and the run passes. Test:
   `test_run_on_narrow_screen` (Task 3).
5. **The learner's own state survives a run that logs in and sets the niche.** Test:
   `test_run_preserves_learner_state` (Task 3).

---

### Task 1: Clickable module cards (PR 1, branch `feat/learn-cards`)

**Files:**
- Modify: `app/src/components/landing/CourseList.tsx`
- Modify: `app/src/components/learn/Progress.tsx` (add `ModuleCue`)
- Modify: `app/src/app/globals.css` (`.course-item` block)
- Test: `tests/python/site/test_learn.py`

**Interfaces:**
- Produces: `ModuleCue({ slug })`, which renders `Start` | `Continue` | `Review` | `Open` plus an arrow icon.
  - Status mapping: none → Start, started → Continue, done → Review, skipped → Open.
  - Test ID: `module-cue-NN`.

- [ ] **Step 1: Write the failing tests.**
  - `test_module_cards_are_single_links`:
    - On `/learn`, `get_by_role("link", name="Module 1: Locators and actions")` has count 1.
    - It has the test ID `learn-module-link-01` and `href` `/learn/module-01`.
    - It contains the summary text and the cue "Start".
  - `test_module_card_hover_changes_border`:
    - The computed `border-color` of `learn-module-link-01` differs before and after `hover()`.
  - `test_module_cue_follows_progress`:
    - With `pg_progress` `{"module-00":{"status":"done","exercises":[]}}`, `module-cue-00` reads "Review".
- [ ] **Step 2:** Run against the current build and confirm they fail.
- [ ] **Step 3: Implement the card.**
  - The card is a `<Link className="module-card">` covering the card, with `aria-labelledby` pointing to its
    `h3` id, so its name is "Module N: Title".
  - The `p` summary is linked by `aria-describedby`.
  - The foot row holds `ModuleStatus` and `ModuleCue`.
  - CSS:
    - Card surface (glass, line border).
    - Hover and `:focus-visible`: mint border, `translateY(-2px)`, a light mint tint, and the arrow nudges 3 px.
    - Respect `prefers-reduced-motion` and the `pg_motion` off attribute: no transform.
  - The roadmap list is unchanged.
- [ ] **Step 4:** Run `pytest tests/python/site -m site` 3× and the Lighthouse accessibility check on `/learn`
  (100).
- [ ] **Step 5:** Commit `feat(learn): whole module card is one clickable link`.

### Task 2: Runtime assets and cross-origin isolation (PR 2, branch `feat/runner-core`)

**Files:**
- Create:
  - `app/scripts/build-runtime.mjs`
  - `app/public/runner/NOTICE.md` (Apache-2.0 attribution for Playwright)
- Modify:
  - `app/package.json` (devDependencies `pyodide@314.0.8` and `playwright-core@1.65.2`; `predev`/`prebuild` also
    run `build-runtime.mjs`)
  - `app/next.config.ts` (`headers()`)
  - `.gitignore`

**What `build-runtime.mjs` does:**
- Copies these from `node_modules/pyodide` to `public/pyodide/`:
  - `pyodide.mjs`
  - `pyodide.asm.js`
  - `pyodide.asm.wasm`
  - `python_stdlib.zip`
  - `pyodide-lock.json`
- Extracts the injected script source:
  - Find the string assigned inside `"packages/playwright-core/src/generated/injectedScriptSource.ts"() {` in
    `node_modules/playwright-core/lib/coreBundle.js` (fall back to `lib/generated/injectedScriptSource.js` if
    that file exists).
  - Evaluate the string literal and write it to `public/runner/injected.js`.
- Fails the build if either piece is missing.

- [ ] **Step 1: Failing test `test_cross_origin_isolated`.** On `/learn/module-01`:
  - `page.evaluate("crossOriginIsolated")` is `True`.
  - `GET /runner/injected.js` returns 200.
  - `GET /pyodide/pyodide.asm.wasm` returns 200 with `application/wasm`.
- [ ] **Step 2:** Implement the script and the headers. Run the full site suite: no console errors anywhere from
  COEP.
- [ ] **Step 3:** Commit `build(runner): self-host Pyodide and Playwright's injected script; cross-origin isolate`.

### Task 3: Runner core with Run, highlight and speed (PR 2)

**Files:**
- Create:
  - `app/public/runner/worker.mjs`: a module worker. It loads Pyodide, writes the Python runtime into its file
    system, and owns the bridge.
  - `app/public/runner/py/playwright/__init__.py`
  - `app/public/runner/py/playwright/sync_api.py`: `Page`, `Locator`, `expect`, `Error`, `TimeoutError`,
    `Response`.
  - `app/public/runner/py/_pg_strings.py`: a port of Playwright's `isomorphic/string_utils.py` and
    `locator_utils.py`, with the license header.
  - `app/public/runner/py/pytest.py`: `mark.*` returns identity decorators; anything else raises "isn't
    available".
  - `app/public/runner/py/pg_runner.py`: `run(code: str) -> dict`.
  - `app/src/lib/runner/driver.ts`: `PageDriver`.
  - `app/src/lib/runner/client.ts`: `RunnerClient`, a per-page singleton.
  - `app/src/lib/runner/state.ts`: `saveLearnerState()`, `clearForTest()`, `restoreLearnerState()`.
  - `app/src/components/learn/CodeEditor.tsx`
  - `app/src/components/learn/ExerciseRunner.tsx`
  - `app/src/app/learn/runner-check/page.tsx`: test-only, `noindex`, not linked.
- Modify:
  - `PracticePanel.tsx`: wrap the iframe in `.run-stage`, and export `getPanelStage()`.
  - The lesson page: `<ExerciseRunner>` after `HintTiers`.
  - `build-curriculum.mjs` and `curriculum.ts`: an `Exercise.test` name.
  - `testids.ts`, `globals.css`
- Test: `tests/python/site/test_runner.py`

**Interfaces:**
- **Bridge protocol, worker → page:** each Python call is one JSON message `{ op, ...args }`; the reply is
  `{ ok: true, value }` or `{ ok: false, name, message }`. Ops:
  - Lifecycle:
    - `test_start {name, line}`
    - `test_end {name, status, message?, line?}`
  - Navigation:
    - `goto {url, timeout}`
    - `reload {timeout}`
  - Page reads:
    - `url {}`
    - `title {}`
  - `count {selector}`
  - `read {selector, what: "inner_text"|"text_content"|"input_value"|"is_visible"|"is_enabled"|"is_checked"|"get_attribute", arg?, timeout}`
  - `action {selector, kind: "click"|"fill"|"check"|"uncheck"|"select_option"|"press", arg?, timeout, desc, line}`
  - `expect {selector|null, options: FrameExpectOptions, timeout, desc, line}`, which returns
    `{matches, received, log}`.
  - `response_start {glob}`, which returns `{token}`.
  - `response_wait {token, timeout}`, which returns `{url, status, ok}`.
  - `wait {ms}`
- **`PageDriver`:**
  - Constructor: `new PageDriver(stage: { frame: HTMLIFrameElement; host: HTMLElement }, opts: { speed: Speed; highlight: boolean; onStep(e: StepEvent): void; waitForNext(): Promise<void>; signal: AbortSignal })`.
  - `call(msg): Promise<Reply>`.
- **`StepEvent`:** `{ id, label: string, line?: number, state: "running"|"passed"|"failed", error?: string }`.
- **`RunnerClient.run(code, { mode: "run"|"submit", stage, speed, onStep, onTest }) -> Promise<RunResult>`:**
  - `RunResult = { tests: TestResult[], error?: string, stopped?: boolean }`
  - `TestResult = { name, status: "passed"|"failed"|"error", message?, line? }`
- **`getPanelStage()`:** returns the panel's `{frame, host}` when the panel is visible (`offsetWidth > 0`), or
  null.
- **Python side:** `Locator` keeps `_selector`, built exactly as Playwright's Python client builds it:
  - `get_by_*` use the ported builders and chain with ` >> `.
  - `filter(has_text=)` → ` >> internal:has-text=…`
  - `has_not_text` → `internal:has-not-text`
  - `has=` → `internal:has=` with JSON
  - `visible=` → `visible=true|false`
  - `first`/`last`/`nth(i)` → `nth=0|-1|i`
- **Expect options:** built the way `playwright/_impl/assertions.py` builds them, with expressions
  `to.have.text`, `to.have.text.array`, `to.have.count`, `to.be.visible` and so on. `to_contain_text` uses
  `matchSubstring=True`. Failure messages copy the client's format:
  `"{message} '{expected}'\nActual value: {actual}"`.

**What the page does per op:**
- **Finding elements:**
  - Resolve with `injected.querySelector(parsed, doc, strict=true)` for single-element ops, and
    `querySelectorAll` for `count` and array expects.
  - Poll every 100 ms until the deadline.
  - A strict-mode violation is thrown at once with the injected message.
- **Actions:**
  - Wait for `checkElementStates(['visible','enabled','stable'])` (`fill`: also `editable`).
  - Scroll into view, then highlight.
  - Pause, extending the deadline by the pause.
  - **click/check:** check the hit target with `expectHitTarget(centre, el)`. Then dispatch
    `pointerdown`, `mousedown`, focus, `pointerup` and `mouseup`, then call `el.click()`.
  - **fill:** `injected.fill(el, value)`. On `"needsinput"`, use the native value setter, then fire an `input`
    `InputEvent`.
  - **select_option:** `injected.selectOptions(el, [{valueOrLabel}])`. Retry while it returns
    `error:optionsnotfound`.
  - **press:** fire key events; for `Enter` in a form, call `requestSubmit()`.
- **`goto`:**
  - Call `frame.contentWindow.location.replace(abs)` and wait for the iframe `load`.
  - Then wait until `document.body` has a `__reactFiber` key, up to 3 s, so React has hydrated.
- **Failures:**
  - On deadline: `TimeoutError` with "`{Method}: Timeout {ms}ms exceeded.`" and a call log of
    `waiting for {asLocator}`.
- **`expect_response`:**
  - Patch the frame's `fetch` on every new document.
  - Record `{url, status, ok}` and match a glob converted to a regex: `**` → `.*`, `*` → `[^/]*`,
    `{a,b}` → `(a|b)`.
- **Highlight:**
  - A `div.run-highlight` in `host`, positioned from the element's rect × scale.
  - The tag text is `injected.utils.asLocator("python", selector)`.
  - Coral on a failed expect.
- **Frame size:** `host[data-running]` sets the iframe to 1280×720 with `transform: scale(hostWidth / 1280)`.

- [ ] **Step 1: Write the failing tests** in `test_runner.py`. Each test opens `/learn/module-01`, fills
  `exercise-editor-1` (a CodeMirror content element) with code, and clicks `exercise-run-1`:
  - `test_run_passes_reference_exercise`: the result shows "Passed" (`exercise-result-1`), and the steps list
    shows `get_by_label("Username").fill("alex.santos")`.
  - `test_run_shows_strict_mode_violation`: code using `get_by_role("alert")` after locked login gives
    "strict mode violation" and "resolved to 2 elements".
  - `test_run_timeout_option`: `get_by_label("Usernme").fill("x", timeout=1000)` fails within 4 s with
    "Timeout 1000ms exceeded".
  - `test_unsupported_call_is_named`: `page.pause()` gives "page.pause isn't available in the browser runner".
  - `test_run_preserves_learner_state`:
    - Set `pg_motion=off` and `pg_niche=health` cookies, and `pg_progress` with module-00 done.
    - Run a test that goes to `/login?niche=fintech` and logs in.
    - After the run, the cookies and progress are unchanged, and `/api/me` returns 401.
  - `test_run_frame_is_playwright_size`: during a Step run, the practice frame's `clientWidth` is 1280 and its
    `clientHeight` is 720.
  - `test_step_mode_waits_and_highlights`:
    - Select Step. Run.
    - `run-highlight` is visible and contains `get_by_label("Username")`.
    - The frame's `document.querySelectorAll('*').length` is unchanged while highlighted.
    - Press `exercise-next-1` until done. The verdict is Passed.
  - `test_speed_choice_persists`: choose Normal, reload, and Normal is still selected.
  - `test_code_persists_and_resets`: code survives a reload; `exercise-reset-1` restores the starter, which
    contains `def test_login_success(page: Page):`.
  - `test_stop_then_run_again`: run `get_by_label("Nope").click()`, press `exercise-stop-1` and see "Stopped";
    then run passing code and see Passed.
  - `test_stop_interrupts_loop`: `while True: pass`, then Stop, gives "Stopped" within 3 s.
  - `test_run_on_narrow_screen`: at viewport 1024×800, the panel is absent, `exercise-stage-1` appears, and the
    run passes.
  - `test_runner_parity[module00..03]`:
    - Open `/learn/runner-check`.
    - Fill `runner-check-code` with the reference file's source and click `runner-check-run`.
    - Every row in `runner-check-results` reads "passed", and the count equals the file's `def test_` count.
- [ ] **Step 2:** Run against the current build. All fail (no editor).
- [ ] **Step 3:** Implement the worker and the bridge. Check by hand on `/learn/runner-check` with `print("hi")`.
- [ ] **Step 4:** Implement the Python runtime and the driver. Make the parity tests pass first, then the rest.
- [ ] **Step 5:** Implement `ExerciseRunner`:
  - Editor, Run, Stop, speed segmented control, Reset code.
  - Steps list, Next step, inline stage on narrow screens.
  - The "fresh visitor" note.
- [ ] **Step 6:** Full suite 3×; Lighthouse accessibility 100 on `/learn/module-01`.
- [ ] **Step 7:** Commit `feat(runner): run exercise tests in the browser against the practice page`.

### Task 4: Submit and feedback checks (PR 3, branch `feat/runner-submit`)

**Files:**
- Create:
  - `curriculum/module-0N-*/checks.md` (all four modules)
  - `app/public/runner/py/pg_checks.py`: `check(code: str, exercise: dict) -> list[Finding]`.
  - `tests/python/site/runner_samples/*.py`
- Modify:
  - `build-curriculum.mjs` (parse and validate `checks.md`)
  - `curriculum.ts` (`Exercise.checks`)
  - `ExerciseRunner.tsx` (Submit, verdict, findings, "Open the X hint")
  - `HintTiers.tsx` (listen for `pg-open-hint` `{n, tier}`)
  - `progress.ts` (`setExerciseDone(slug, n)`)
  - `CHANGELOG.md` (1.2.0)
  - `app/package.json` (version 1.2.0)
  - `curriculum/module-00-setup/README.md` (one paragraph on trying exercises in the browser)

**`checks.md` format:**
```
## Exercise 1
test: test_login_success
- must calls get_by_label "Username" | Find the username field by its label. | Labels are what users read, so the test survives a redesign. | tool
- tip forbids locator | … | … | tool
```
- **Fields:** `- <must|tip> <kind> <args…> | <message> | <why> | <nudge|tool|almost>`.
- **Kinds:**
  - `calls <method> ["literal"]`
  - `asserts <matcher>`
  - `asserts-text <matcher> "literal"`
  - `within <context-method> <method>`
  - `forbids <method>`
- The build rejects an unknown kind, a wrong argument count, or an unknown tier.

**`Finding`:** `{ id, severity: "must"|"tip", message, why, tier?, line? }`.

**General checks** (ids prefixed `general.`):
- `general.no-test` (must): no `def test_*`.
- `general.wrong-name` (must): the exercise's test name is missing.
- `general.no-expect` (must): a test without any `expect(`.
- `general.sleep` (must): `time.sleep` or `wait_for_timeout`.
- `general.css-locator` (tip): `locator("#…"|".…"|"//…")`.
- `general.plain-assert` (tip): `assert page.url` or `assert …inner_text()`.

**Python errors in plain words:** `SyntaxError` and `IndentationError` map to a sentence with the line number,
before anything runs.

**Verdict:**
- **Passed** when every test passed and no `must` finding.
- **Not yet** otherwise, with the first failing item first.

- [ ] **Step 1: Write the failing tests** in `test_runner.py`:
  - `test_submit_reference_per_exercise[m.e]`: for each of the 16 exercises, the helpers plus that exercise's
    reference test give "Passed", and `exercise-done-N` is checked.
  - `test_submit_wrong_samples[name]`: each `runner_samples/*.py` file declares `# exercise: module-01/1` and
    `# expect: <finding id>`. Submit gives "Not yet" and shows that finding's message.
  - `test_submit_syntax_error_in_plain_words`: "Line 6" and "indented".
  - `test_open_hint_button_opens_tier`: clicking "Open the Tool hint" shows `hint-1-tool-body`.
  - `test_checks_md_is_validated`: run `node scripts/build-curriculum.mjs` on a temporary copy with an unknown
    kind; it exits 1 with "unknown check kind".
- [ ] **Step 2:** Confirm they fail.
- [ ] **Step 3:** Implement the parser, `pg_checks.py`, the Submit UI and the hint opening. Author the 16
  exercises' checks and prove each one against its reference test.
- [ ] **Step 4:** Full suite 3×; Lighthouse accessibility 100 on a lesson.
- [ ] **Step 5:** Commit `feat(runner): submit with built-in feedback checks`, plus the changelog and version
  bump.

### Task 5: Ship

- [ ] Push the three branches and open stacked PRs: cards → core → submit.
- [ ] Watch CI.
- [ ] Merge in order only after Rod says so, retargeting each next PR to `main` before merging.
