# Polish batch 1 — short design

**Status:** DRAFT 2026-12-06 · addendum to `2026-12-05-playwright-practice-site-design.md`. Source: audit
`docs/audits/2026-12-06-ui-product-audit.md`, items 1, 2, 3, 4, 6, 9, 10, 11, 27, 28.

## Intent
Proving Ground is a portfolio piece. Today it works, but it looks unfinished and less polished than the sites
it's compared with. This batch makes it read as a finished product on first visit, and makes lessons easier to
follow and come back to.

## Goals
- A first-time visitor sees a finished course: four real modules, not a wall of "Coming soon".
- The site has its own brand mark, favicon and link preview.
- The header is calm on learning pages. Practice controls appear only where they do something.
- A real footer, an About page, a changelog and a version number.
- Lessons have copy buttons, Windows/macOS tabs, a time/level/goals box, and a "report a problem" link.
- Learners can tick off exercises, mark a module done or skipped, and continue where they left off.

## Non-goals
- Accounts, server-side progress, certificates, quizzes, search (later audit items).
- The "Already know this?" check before skipping (audit item 12). Skipping is one click.
- New lessons or practice pages.

## Anti-goals (failure even if it works)
- Any existing route, accessible name or `data-testid` changes meaning. Moved controls keep theirs.
- The practice badge disappears from any page (hard rule 5).
- Progress shows something different from what the learner did, or nags them.
- Personal details (name, photo, links) on the About page. Rod chose story-only.

## Approaches (decided with Rod)
- **About page:** story only, no name or personal links (chosen) / name + story + links / leave out.
- **Practice controls:** on Kaha Bank pages only (chosen) / one "Practice tools" menu everywhere.
- **Skipping:** a plain Skip button (chosen) / skip after a 3-question check.
- **Progress storage:** the learner's own browser (`localStorage`, a small store the browser keeps per site).
  No accounts. Clearing browser data clears progress; the page says so.

This overrides one line of spec §6.4: the niche switcher leaves the landing page (Rod's call).

## Decided
### PR A — Looks like a product (items 1, 2, 3, 4, 6, 27)
- **Coming-soon wall:**
  - Home shows the 4 live modules as cards, then one line: "7 more modules on the roadmap" → `/learn#roadmap`.
  - `/learn` shows the live modules as cards, then a compact, muted **On the roadmap** list (title and summary
    only, no cards, no links) for modules 4–10.
  - Lists: "Course modules" (live) and "Roadmap" (later).
  - `/learn` gets an `h2` "Modules" above the list. Lighthouse scores `/learn` 98 today because the module titles are
    `h3` straight under the `h1` (heading order).
- **Brand mark:**
  - An original SVG mark: a tick inside a rounded square, cut by one corner notch (a "passed" stamp).
  - Used as the wordmark icon, `app/icon.svg` (favicon) and `apple-icon.png`.
- **Link preview:**
  - `opengraph-image` (1200×630), generated at build from our own fonts (no outside URLs).
  - `metadataBase` is the production URL, with per-page titles and descriptions.
  - Add `robots.txt` and `sitemap.xml`.
- **Header:**
  - The niche picker and **Reset practice data** render only on `/login`, `/signup`, `/dashboard` and
    `/playground/*`, decided in the browser from the current path.
  - Theme toggle, user name and **Log out** stay everywhere.
  - Test IDs are unchanged. `test_shell` tests for these controls move from `/` to `/login`.
- **Footer**, in three short columns:
  - Proving Ground: one-line description and the version, e.g. "v1.1.0".
  - Learn: Modules, Roadmap, Changelog.
  - Project: About, GitHub, Report a problem (`/issues/new/choose`), MIT licence.
  - Plus the line "Kaha Bank is fictional…".
- **About page (`/about`):** story only.
  - What it is, who it's for (manual testers moving to automation), and why it exists.
  - How it's built: deterministic data, three hint levels, tests run 3× in CI, accessibility 100.
  - What's next: the roadmap.
  - Claude drafts it; Rod edits.
- **Changelog (`/changelog`):** compiled at build from a root `CHANGELOG.md`, newest first.
  - Entries: 1.0.0 (v1), 1.1.0 (practice panel + this batch).
  - `app/package.json` goes to 1.1.0, and the footer reads the version from it.

### PR B — Lesson upgrades (items 9, 10, 28)
- **Copy button on every code block**, top right.
  - Accessible name "Copy code". After a click it shows "Copied" for 2 s, the same rhythm as the toast.
  - Test ID `code-copy`. There can be many on a page, so tests use `.first` or scope to a block.
- **OS tabs:**
  - A `powershell` block followed directly by a `bash` block renders as tabs: "Windows (PowerShell)" and
    "macOS (Terminal)".
  - Windows is the default (rule 7). The choice is remembered in `localStorage` and applies to every tab group.
  - Module 0's two "> **macOS:** …" notes become `bash` blocks.
- **Lesson box** under the title:
  - Time, level and "You will learn" (3 bullets), from new fields in `lib/modules.ts`.
  - M0 45 min, M1 40, M2 35, M3 40, all Beginner.
- **Report a problem with this lesson:** at the end of the lesson. It opens GitHub's new-issue form with the
  `lesson.md` template and the title "[Module N] ".

### PR C — Progress and skip (item 11)
- **Stored** in one `localStorage` key `pg_progress`: `{ "module-01": { "status": "done" | "skipped" | "started",
  "exercises": [1, 3] } }`.
- **Each exercise** gets a checkbox "I've done this exercise" (test ID `exercise-done-<n>`).
- **Module actions:**
  - Beside the lesson box: **Skip this module** (`module-skip`), which marks it skipped and offers "Next:
    Module N+1".
  - At the end: **Mark module done** (`module-done`).
  - Both can be undone with **Reset this module** (`module-reset`).
  - Opening a lesson marks it "started" unless it is already done or skipped.
- **Status shown:**
  - Each card on `/learn` and home gets a small badge: Done, Skipped, or "In progress · 2/4"
    (`module-status-<NN>`).
- **Home CTA:**
  - "Start Module 0" when there is no progress.
  - Otherwise "Continue Module N", for the first module that isn't done or skipped.
  - All done: "Review the course".
- **Determinism:** the server renders no progress. The browser fills it in after load; badges keep their space
  so nothing jumps. A fresh browser (every test) has no progress.

## Tests (each PR)
- **PR A:**
  - Home lists 4 modules plus a roadmap link; `/learn` has a "Roadmap" list of 7 with no links.
  - The niche picker and Reset are absent on `/` and `/learn/module-01`, and present on `/login`.
  - The footer links work; `/about` and `/changelog` render with the badge.
  - The `og:image` meta tag is present; `/robots.txt` and `/sitemap.xml` return 200.
- **PR B:**
  - Copy puts the code on the clipboard (the browser context is granted clipboard permission) and shows "Copied".
  - The OS tab switches the visible block, and the choice persists after a reload.
  - The lesson box shows the time and level.
  - The report link `href` contains `template=lesson.md`.
- **PR C:**
  - Ticking an exercise survives a reload.
  - Skip, then `/learn` shows "Skipped".
  - Done on modules 0–3 makes the home CTA read "Review the course".
  - Reset clears it.
- All existing tests stay green, 3 runs in a row. Lighthouse stays 100 for accessibility on `/`, `/learn` and a
  lesson.

## Left to the builder
- Exact visual styling within spec §6.4 and the frontend-design guidance; the mockups set the direction.
- Wording of the About page and the "You will learn" bullets (Rod reviews the copy in the PR).
