# Lesson practice panel (v1.1) — short design

**Status:** APPROVED 2026-12-05 (after the mockup in `docs/mockups/practice-panel.html`) · addendum to `2026-12-05-playwright-practice-site-design.md` (v1 is shipped;
this is the first v1.1 change).

## Intent
While reading a lesson's steps, the learner sees the practice page those steps are about, right beside them.
They can click and type in it, so they can work the manual test case by hand before automating it.

## Goals
- On every lesson page (`/learn/module-NN`), a panel on the right shows a live practice page.
- Each module opens on its own page: Module 0 → `/`, 1 → `/login`, 2 → `/dashboard?now=2026-01-15`,
  3 → `/playground/dynamic`.
- A picker switches the panel between the practice pages a lesson uses. A button opens the page in a new tab.
  Another button hides or shows the panel.

## Non-goals
- Running Playwright or Python in the browser.
- Anything to do with skipping modules or progress. That gets its own design later.
- Resizing the panel by dragging.

## Anti-goals (a failure even if it works)
- The page in the panel differs from what the learner's test sees (no special "embed" version).
- A lesson opens inside the panel, showing a panel inside a panel.
- Any existing route, accessible name or `data-testid` changes (skin invariant, hard rule 4).

## Approaches
| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | A live practice page shown inside the lesson (a same-site `iframe`, meaning a page displayed inside another page) | Interactive and never out of date. Costs about half the screen width. |
| B | Static screenshots beside the steps | Cheap, but goes stale and can't be clicked. |
| C | A button that opens a half-screen window | No layout work, but the learner arranges the windows themselves; poor on laptops. |

Rod picked A.

## Decided
- **Layout, at 1181 px wide and above:** the lesson column (about 42rem) is on the left. The panel fills the
  rest and stays in view while the lesson scrolls (sticky, the height of the viewport minus the header).
  Lesson pages may use the full window width.
- **Below 1181 px:** no panel. An "Open practice page" link (new tab) replaces it, so phones stay readable.
- **Open by default** on wide screens. The hide/show choice is remembered in a cookie (`pg_panel=closed`),
  like the theme, so the page renders the same way every time and doesn't jump.
- **The full practice page is shown,** with the header and the "Practice environment — not a real bank"
  badge (hard rule 5).
- **Logging in inside the panel** sets the real session, the same as in a normal tab. The site sends no
  headers that block framing, and cookies are `SameSite=Lax` on the same site, so this works today.
- **No nesting:** if a lesson page is itself inside a frame, it renders without the panel.
- **The picker lists** the module's pages: Module 0 `/`, `/learn`; Module 1 `/login`, `/signup`; Module 2
  `/dashboard?now=2026-01-15`; Module 3 `/playground/dynamic`, `/dashboard?now=2026-01-15`. "Open in new tab"
  opens whatever page the panel is currently showing.
- **Accessible names and test IDs (hard rule 6):**

  | Element | Accessible name | `data-testid` |
  |---|---|---|
  | Panel region | "Practice page" | `learn-practice-panel` |
  | Frame | title "Practice page: <path>" | `learn-practice-frame` |
  | Page picker (native select) | "Practice page" | `learn-practice-select` |
  | Open in new tab | "Open practice page in a new tab" | `learn-practice-open` |
  | Hide/show | "Hide practice page" / "Show practice page" | `learn-practice-toggle` |
  | Narrow-screen link | "Open practice page" | `learn-practice-link` |

- **Tests** (`tests/python/site/test_learn.py`, default viewport 1280×720, so the panel is open):
  - The Module 1 panel shows the Log in button via `frame_locator`.
  - The picker switches the panel to `/signup`.
  - Hide, reload and the panel stays hidden; show brings it back.
  - At 1024 px wide, the link is shown and the panel isn't.
  - A lesson loaded inside a frame has no panel.
  - Existing learn tests still pass. Lighthouse accessibility stays at 100 on `/learn/module-01`.

## Left to the builder
- Whether the module→pages list lives in `lib/modules.ts` or the curriculum front matter.
- Exact panel styling within the existing theme. Follow the frontend-design guidance and spec §6.4.
- Whether the frame keeps its own address after the learner clicks around (it may; "Open in new tab" reads
  the frame's current address).

## Notes found while building
- "Hide" (in the panel) and "Show" (beside the breadcrumb) share `learn-practice-toggle`, so only one of
  them is ever in the page. Two would break `get_by_test_id` with a strict-mode error.
- Module 2's panel opens `/dashboard?now=2026-01-15`, which stores the practice clock for the whole site.
  That's the clock Module 2's ticket assumes; **Reset practice data** clears it.
- Reset does not reopen a hidden panel: `pg_panel` is a display preference, like the theme.
