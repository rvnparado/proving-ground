# Proving Ground — UI, flow and product audit

**Date:** 2026-12-06 · **Judged as:** a portfolio piece that should look polished and feel like a real product
· **Rules:** suggestions may break the spec's no-accounts rule; those are marked **[accounts]** or **[infra]**.

## How this was done
- **Our site:** the live pages (`/`, `/learn`, a lesson, `/playground/dynamic`) at 1440×900 and phone size
  (375×812); page source checks (share tags, favicon, sitemap); Lighthouse in all four categories.
- **Compared with, opened live on 2026-12-06:**
  - Test practice sites: Practice Software Testing (Toolshop), the-internet, UI Testing Playground (UITAP),
    SauceDemo, ParaBank
  - Learning platforms: Test Automation University (TAU), freeCodeCamp, Exercism
  - Official docs: Playwright Python docs
  - Interactive playgrounds: try.playwright.tech, CSS Diner, regex101, Playwright Trace Viewer
- **Evidence:** every item names the site that does it, so it can be checked.
- **Effort:** S = an afternoon, M = a day or two, L = a week or more.

## What we already do better than most
- **Each lesson is a real ticket and a manual test case,** turned into code. None of the compared sites
  start from the manual tester's own artefact.
- **Hints in three levels, and the solution behind a warning.** Others show the answer or nothing.
- **Deterministic data, a practice clock and controllable delays.** Others are flaky by accident
  (e.g. ParaBank's shared public database).
- **Accessibility 100,** test IDs on every control, and a live practice page beside each lesson.

## Lighthouse (live site, desktop)
| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| `/` | 92 (Speed Index 3.5 s) | 100 | 100 | 100 |
| `/learn` | 95 (Speed Index 2.3 s) | **98**: heading order (module titles are `h3` with no `h2` above) | 100 | 100 |

The runs for `/learn/module-01`, `/login` and `/playground/dynamic` did not finish within 3 minutes each on this machine; earlier runs had accessibility at 100 on `/login` and `/learn/module-01`.

## Findings, ranked
### A. Looks like a real product
| # | Finding (what we have today → what to add) | Seen at | Effort |
|---|---|---|---|
| 1 | **The "Coming soon" wall.** 7 of the 11 module cards on the home page and `/learn` say "Coming soon", so 64 % of the course looks missing. Lead with the 4 live modules and move the rest to one "Roadmap" line. | Exercism's track page counts what exists ("146 exercises", "17 concepts"), not what's missing | S |
| 2 | **No link preview and no brand mark.** The page has 0 Open Graph / Twitter tags, so a link shared on LinkedIn or Slack shows a bare URL. The favicon hasn't changed since the scaffold. Add a logo mark, a favicon and a share image (Next.js `opengraph-image`). | Every compared learning site | S |
| 3 | **Practice controls in the main header everywhere.** The niche select has one option ("Fintech"); with "Reset practice data" next to it, both show on the home page and lessons, where they mean nothing. On a phone they take a whole row. Show them only on Kaha Bank pages, or behind one "Practice tools" menu. | Toolshop keeps test tools in a thin top strip; SauceDemo keeps them off the app | M |
| 4 | **The footer is one line.** Add About, Roadmap, GitHub, Report a problem, licence and version. | UITAP and Toolshop footers; Toolshop puts its version ("v5.0") in the title | S |
| 5 | **The home page never shows a lesson.** Add a short looping demo (self-hosted, still image when motion is off) or screenshots: ticket → test case → code → green test. | Exercism (intro video), TAU (course previews) | M |
| 6 | **No About page or author story.** For a portfolio this is the most important page: who built it, why (manual → automation), and what's in it. | TAU instructor pages, Exercism maintainers | S |
| 7 | **Kaha Bank has no front door.** "Kaha Bank" in the nav jumps straight to `/login`. A fictional bank home page (products, rates, FAQ, contact form) makes it feel like a real app and gives more to test. | ParaBank home with services, Toolshop catalogue | M |

### B. The learning flow
| # | Finding | Seen at | Effort |
|---|---|---|---|
| 8 | **No outline inside a lesson.** Lessons are long, with no "On this page" list. Add a small sticky outline (Ticket, Test case, Concept, Exercises) that collapses beside the practice panel. | Playwright docs (left nav and right "On this page") | M |
| 9 | **No copy buttons on code (0 today),** and the Windows and macOS commands are mixed in one block. Add copy buttons and OS tabs. | Playwright docs (copy button; pip/conda tabs) | S |
| 10 | **No time, level or goals at the top of a lesson.** Add "about 40 min · beginner · you will learn…". | Playwright docs "You will learn" box; TAU chapter durations | S |
| 11 | **No progress.** Add ticks for exercises and modules, done/skipped on `/learn`, and "continue where you left off". Kept in the browser, so no accounts; this includes your skip-a-module idea. | CSS Diner ("Level 1 of 32", ticks), freeCodeCamp | M |
| 12 | **"Already know this?" check** to skip a module: 3 questions, and if you fail, it points to the section to read. | freeCodeCamp and Exercism let learners jump ahead | M |
| 13 | **No knowledge check.** Add a 3–5 question quiz with instant feedback at the end of each module. | TAU (quiz per chapter) | M |
| 14 | **No certificate or badge.** A downloadable completion card works without accounts; one others can verify needs **[accounts]**. | TAU certificates and badges | M / L |
| 15 | **No search.** Add Ctrl+K search over lessons, built at build time (no outside service). | Playwright docs, freeCodeCamp | M |
| 16 | **No glossary.** Rule 7 says to define every term; collect them on one Glossary page and link the first use in each lesson. | Exercism concept pages | S |
| 17 | **Traces are only described.** Ship a ready-made failing trace per module and open it in Playwright's trace viewer with one click. The viewer runs in the browser; the file is ours. | trace.playwright.dev | S |

### C. Practice-site depth
| # | Finding | Seen at | Effort |
|---|---|---|---|
| 18 | **"Playground" is one page.** Make it a catalogue of scenarios, each saying what it teaches, with a filter box. | the-internet (about 44 examples, filter box); UITAP (24 cards) | M |
| 19 | **Few single-lesson challenge pages.** Add dynamic IDs, overlays, shadow DOM, non-breaking spaces in text, a progress bar, scrolling, visibility. Each gets "why tests break here" plus a task. | UITAP ("Scenario" + "Playground" on every page) | L (each S) |
| 20 | **No bug-hunting mode.** Add `?bugs=on` with planted bugs and a hidden list to check against. It suits manual testers and proves tests catch regressions. | Toolshop "Bug Hunting" (a with-bugs copy of the site) | M |
| 21 | **Few misbehaving users.** We have locked, slow and OTP users. Add a glitch user (wrong total, broken images) and an error user (a button that fails). | SauceDemo: problem_user, error_user, visual_user, performance_glitch_user | S / M |
| 22 | **Thin banking flows.** Add transfer, bill pay, transaction search with filters and paging, and a statement download. These are already planned for Modules 4 and 6. | ParaBank (transfer, bill pay, find transactions, loans) | L |
| 23 | **API docs live only on GitHub.** Add an on-site API page with "try it". | ParaBank (REST/SOAP docs), Toolshop (API docs) | M |
| 24 | **Practice controls are scattered.** One "Practice controls" page: clock, delay, motion, users, bug mode, reset. | ParaBank admin page | S |

### D. Interactive playground
| # | Finding | Seen at | Effort |
|---|---|---|---|
| 25 | **No locator tester.** Type `get_by_role(...)` and see matches highlighted, with the count and why strict mode fails; or click an element to get its locator. Runs in the browser. | CSS Diner (type a selector, matches light up), regex101 (live matches plus an explanation) | L |
| 26 | **Tests only run on your own machine.** A "Run" button needs a server that runs browsers. | try.playwright.tech (editor + Run + screenshots) | L **[infra]** |

### E. Trust and community
| # | Finding | Seen at | Effort |
|---|---|---|---|
| 27 | **No changelog or version.** Add "What's new" with dates and a version in the footer. | Toolshop (v5.0) | S |
| 28 | **No "report a problem" or community link.** Add a per-lesson "Suggest an edit / report a problem" link (a prefilled GitHub Issue) and GitHub Discussions. | Playwright docs "Edit this page"; TAU Slack | S |
| 29 | **No usage numbers.** Privacy-friendly page-view counts (Vercel Web Analytics, served from our own domain) give real numbers for the portfolio. | Exercism shows student counts | S (check rule 3) |

## Suggested first batch (polish and product, about a week)
1 Coming-soon wall · 2 Brand, favicon and share image · 3 Header clean-up · 4 Footer · 6 About page ·
9 Copy buttons and OS tabs · 10 Time and level box · 11 Progress (with skip) · 27 Changelog · 28 Report a problem.
