# Module 0: Setup and your first test

You already know how to test. You read a requirement, write steps, run them by hand and compare what
happens with the expected result. This course keeps all of that. The only new thing is who clicks: instead
of you, a small Python program does it, the same way every time, in a few seconds.

By the end of this module you will have the tools installed, one test passing on your machine, a test
recorded for you by Playwright's recorder, and you will have opened a trace (a step-by-step replay of a
test run).

{{ticket}}

{{test-case}}

## Words you will meet

| Word | Plain meaning |
|---|---|
| **Terminal** | A window where you type commands instead of clicking. On Windows this is **PowerShell** (or the terminal panel inside VS Code). On macOS it is **Terminal**. |
| **Python** | The programming language the tests are written in. You only need a small part of it. |
| **Package** | A ready-made piece of software for Python that you install with one command. |
| **pip** | Python's installer for packages. `pip install something` downloads and installs it. |
| **Virtual environment (venv)** | A private folder of packages for one project, so this project's packages don't clash with anything else on your computer. |
| **Playwright** | The library that opens a real browser and clicks, types and checks things for you. |
| **pytest** | The test runner: it finds your test functions, runs them and prints which passed or failed. |
| **Test function** | A Python function whose name starts with `test_`. Each one is one test case. |
| **Fixture** | Something pytest prepares for your test before it runs. You will use the `page` fixture: a fresh browser tab, ready to go. |
| **Assertion** | The automated version of the Expected result column: a check that fails the test if the page is not as expected. |
| **Base URL** | The address of the site under test. It is set once in `tests/python/pytest.ini` (`http://localhost:3000`), so tests can write `page.goto("/")` instead of the full address. |

## Set up your computer (Windows first)

Do these once. Each step ends with a check so you know it worked.

### 1. Install the tools

| Tool | Get it from | Check (type in PowerShell) |
|---|---|---|
| Python 3.12 or newer | [python.org/downloads](https://www.python.org/downloads/). In the installer, tick **Add python.exe to PATH**. | `py --version` |
| Git | [git-scm.com](https://git-scm.com/downloads) | `git --version` |
| Node.js LTS (only to run the site on your own computer) | [nodejs.org](https://nodejs.org/) | `node --version` |
| VS Code | [code.visualstudio.com](https://code.visualstudio.com/) and then the **Python** extension from the Extensions panel | Open VS Code; Python appears under Extensions as installed |

> **macOS:** use the same links. In the commands below, type `python3` where Windows says `py`.

### 2. Get the project

Fork the repository on GitHub (the **Fork** button on the project page), then in PowerShell:

```powershell
cd $HOME
git clone https://github.com/<your-username>/proving-ground.git
cd proving-ground
code .
```

The last command opens the project in VS Code. Use **Terminal → New Terminal** inside VS Code from now on.

### 3. Start the practice site

You can test the hosted site, or run it on your own computer. Running it yourself is faster and works offline:

```powershell
cd app
npm install
npm run dev
```

Leave this terminal open. Open [http://localhost:3000](http://localhost:3000) in your browser: you should see the
Proving Ground home page with the green **Practice environment — not a real bank** strip at the top. Open a
second terminal (the **+** in VS Code's terminal panel) for the next steps.

### 4. Create a virtual environment and install the test packages

From the project folder (not `app`):

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r tests/python/requirements.txt
playwright install chromium
```

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r tests/python/requirements.txt
playwright install chromium
```

Your prompt now starts with `(.venv)`. That means the virtual environment is active. You need to activate it
again (`.venv\Scripts\Activate.ps1`) every time you open a new terminal.

> **If PowerShell says "running scripts is disabled on this system"**, run this once and try again:
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

## Concept: what a Playwright test looks like

```python
import re

from playwright.sync_api import Page, expect


def test_home_page_opens(page: Page):
    page.goto("/")
    expect(page).to_have_title(re.compile("Proving Ground"))
```

Line by line:

- `from playwright.sync_api import Page, expect` brings in the two things you need: `Page` (a browser tab) and
  `expect` (for assertions).
- `def test_home_page_opens(page: Page):` defines a test. The name starts with `test_`, so pytest finds it.
  `page: Page` asks pytest for the `page` fixture.
- `page.goto("/")` is step 1 of a manual test case: "Open the home page". `/` means the base URL itself.
- `expect(page).to_have_title(...)` is the Expected result. If the title does not contain "Proving Ground"
  within 5 seconds, the test fails and tells you what the title was instead.

`re.compile("Proving Ground")` means "contains this text" rather than "is exactly this text". `re` is Python's
pattern-matching module. That is all you need to know about it for now.

## From manual step to code

| Manual step | Code |
|---|---|
| Open the home page | `page.goto("/")` |
| Check the browser tab title shows Proving Ground | `expect(page).to_have_title(re.compile("Proving Ground"))` |
| Click the **Start Module 0** link | `page.get_by_role("link", name="Start Module 0").click()` |
| Check the lesson page opened | `expect(page).to_have_url(re.compile("/learn/module-00"))` |
| Check the practice badge is shown | `expect(page.get_by_test_id("practice-badge")).to_be_visible()` |

`get_by_role("link", name="Start Module 0")` finds the element the way a person would describe it: "the link
called Start Module 0". Module 1 is all about these **locators** (ways to find an element).

{{exercises}}

### How to run your tests

Your work goes in `tests/python/attempts/test_module00.py`. Create that file in VS Code, write the test, then:

```powershell
pytest tests/python/attempts/test_module00.py --headed
```

`--headed` shows the browser while the test runs. Leave it off and the browser runs invisibly, which is
faster. A green `1 passed` means it worked. If it fails, pytest prints the step that failed and what it found
instead.

### Or try it right here first

Every exercise also has a **Try it here** box. Write the test in it, press **Run** to watch it drive the
practice page beside the lesson, and press **Submit** to have it checked: you get "Passed", or what to fix,
why, and which hint to open. Python runs inside your browser, so this works before you have installed anything.
It is practice, not a replacement: at work, tests live in files and run with pytest, so do each exercise
locally too.

### Let Playwright write a test for you: codegen

**Codegen** (code generator) is a recorder. It opens a browser, you click around, and it writes the Python for
each click.

```powershell
playwright codegen --target python-pytest http://localhost:3000
```

Two windows open: a browser and the **Playwright Inspector** with the code. Click through what you want to test
and copy the code into your test file. Codegen records actions but not your expected results: you still add
the `expect(...)` lines yourself. Use the **Assert visibility** and **Assert text** buttons in the toolbar to
record them.

### When a test fails: open the trace

A **trace** is a recording of the run: every step, a screenshot before and after, and what the page looked
like. Run with tracing on:

```powershell
pytest tests/python/attempts/test_module00.py --tracing on
playwright show-trace test-results\<test-folder>\trace.zip
```

`<test-folder>` is the folder pytest created inside `test-results` (VS Code's file explorer shows it). The trace
viewer opens; click any step on the left to see the page at that moment. In everyday use, choose
`--tracing retain-on-failure` so traces are only kept for failing tests.

## AI round

Now ask an AI assistant (Claude, ChatGPT, Copilot) to write the same tests. Give it this prompt:

> Write pytest tests using Playwright's sync Python API for a site at base URL http://localhost:3000.
> Test 1: the home page title contains "Proving Ground". Test 2: clicking the link "Start Module 0" opens
> /learn/module-00. Test 3: clicking "Learn" in the main navigation opens /learn and the element with test ID
> "practice-badge" says "Practice environment — not a real bank". Use the `page` fixture and `expect`.

Review its answer like a pull request reviewer. Check:

- [ ] Does it use `page.goto("/")` with the base URL, or did it hard-code `http://localhost:3000` in every test?
- [ ] Does every test have an `expect(...)` assertion? A test that only clicks proves nothing.
- [ ] Does it use `time.sleep(...)` or `page.wait_for_timeout(...)`? It should not: `expect` already waits.
- [ ] Does it find elements by role and name, or by fragile CSS like `div > a:nth-child(2)`?
- [ ] Does it run? Paste it into your attempts file and run it.

## Done when

- [ ] All three exercises pass: `pytest tests/python/attempts/test_module00.py` shows `3 passed`.
- [ ] They pass three times in a row (run the command three times). A test that passes "most of the time" is
      broken.
- [ ] You opened one trace and found the step where the page changed.
- [ ] You pushed your branch and opened a pull request; the `e2e` check is green.
