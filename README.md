# Proving Ground

**A Playwright practice site and course for manual QA testers.** Every lesson starts from a test case you would
write in Zephyr and ends with a Python test that passes in CI. You practise on **Kaha Bank**, a fictional bank
built to be tested: realistic login, a dashboard with live-loading data, slow users and late content, all
deterministic so a correct test passes every time.

![Proving Ground home page](docs/screenshots/landing.png)

> **Practice environment — not a real bank.** Kaha Bank is fictional. No real bank, money or personal data is
> involved, and nothing you type is stored.

**Live site:** <https://proving-ground-khaki.vercel.app> — open it in a browser, or point your tests at it
(see the end of the quick start).

## What's inside

| | |
|---|---|
| **The site** (`app/`) | Next.js app: landing page, Kaha Bank login, signup and dashboard, a dynamic-content playground, and the lessons at `/learn`. Every control has an accessible name and a `data-testid`. |
| **The course** (`curriculum/`) | Modules 0–3 today. Each has a ticket, a manual test case, the concept, a step-to-code bridge, 3–5 exercises with three hint levels (Nudge → Tool → Almost), an AI round and a "done when" checklist. |
| **Reference solutions** (`tests/python/solutions/`) | One pytest file per module. They run in CI on every pull request, three times in a row. |
| **Your work** (`tests/python/attempts/`) | Where you write your own tests. Not included: that's the point. |

![Kaha Bank dashboard](docs/screenshots/dashboard.png)

## Quick start (Windows)

You need [Python 3.12+](https://www.python.org/downloads/) (tick **Add python.exe to PATH**),
[Node.js LTS](https://nodejs.org/), [Git](https://git-scm.com/downloads) and [VS Code](https://code.visualstudio.com/).
Module 0 walks through all of this slowly; this is the short version.

```powershell
git clone https://github.com/rvnparado/proving-ground.git
cd proving-ground

# 1. Run the site (leave this terminal open)
cd app
npm install
npm run dev            # http://localhost:3000

# 2. In a second terminal, from the project folder: set up the tests
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r tests/python/requirements.txt
playwright install chromium

# 3. Run the reference suite
pytest tests/python/solutions
```

macOS: use `python3` instead of `py` and `source .venv/bin/activate`.

To test the hosted site instead of your own copy: `pytest tests/python/solutions --base-url https://proving-ground-khaki.vercel.app`.

## The course

| # | Module | Practice pages | Status |
|---|---|---|---|
| 0 | Setup and your first test | `/`, `/learn` | ✅ [Start here](curriculum/module-00-setup/README.md) |
| 1 | Locators and actions | `/login`, `/signup` | ✅ |
| 2 | Assertions | `/dashboard` | ✅ |
| 3 | Waits and dynamic content | `/dashboard` with `slow.user`, `/playground/dynamic` | ✅ |
| 4 | Tricky UI: OTP, iframes, tabs, uploads, downloads, dialogs | | [Roadmap](https://github.com/rvnparado/proving-ground/issues?q=is%3Aissue+label%3Alater) |
| 5 | Organising tests: page objects, fixtures, test data | | Roadmap |
| 6 | End-to-end business flows | | Roadmap |
| 7 | API testing and network mocking | | Roadmap |
| 8 | Debugging and flaky tests | | Roadmap |
| 9 | Continuous integration | | Roadmap |
| 10 | AI-assisted testing | | Roadmap |

The lessons read best on the site itself at `/learn`, where hints open one at a time.

![A lesson with hints](docs/screenshots/learn.png)

### How to work through a module

1. Open an Issue from the module's ticket (template: **Lesson exercise**).
2. Create a branch, for example `module-01/login-happy-path`.
3. Write your tests in `tests/python/attempts/test_module01.py`. Use the hints in order before peeking at the solution.
4. Run them three times in a row. All green? Open a pull request; the `e2e` check must pass.
5. Do the **AI round**: ask an AI assistant for the same tests and review its answer like a pull request.

## Practice users and controls

Password for every user: `practice123`.

| Username | Behaviour |
|---|---|
| `alex.santos` | Standard user |
| `locked.user` | Login is rejected |
| `slow.user` | Every data request takes 2.5 seconds |
| `otp.user` | Needs one-time code `246810` (shown on the page) |

| Add to any address | Effect |
|---|---|
| `?now=2026-01-15` | Freezes the practice clock so dates never change. Tests should always use it. |
| `?motion=off` | Turns off every animation. |
| `?delay=3000` | On `/playground/dynamic`: how long **Load data** takes (0–10000 ms). |

Full API and seed values: [docs/api.md](docs/api.md).

## Project layout

```
app/                   Next.js site under test (TypeScript, Tailwind, shadcn/ui)
  src/niches/          skins: same pages, roles and test IDs; different brand, copy and data
  src/app/api/         the practice API (stateless, cookie-based)
  scripts/             compiles curriculum/ into the site at build time
curriculum/            lessons, one folder per module
tests/python/
  site/                checks on the site itself
  solutions/           reference solutions, one file per module
  attempts/            your work
docs/                  design spec, plan, API reference, screenshots
.github/               CI workflow (job e2e), issue and PR templates
```

## Development

```powershell
cd app
npm run dev        # local site
npm run lint
npm run typecheck
npm run build; npm run start   # production build, what CI tests
```

```powershell
pytest tests/python                          # everything (site checks + solutions)
pytest tests/python/solutions -m module01 --headed
pytest tests/python --tracing retain-on-failure
```

CI (`.github/workflows/e2e.yml`) builds the site, starts it and runs the whole suite three times; any failure
uploads traces and HTML reports.

Design decisions live in [the spec](docs/superpowers/specs/2026-12-05-playwright-practice-site-design.md).

## License

[MIT](LICENSE). Kaha Bank, its people and merchants are fictional.
