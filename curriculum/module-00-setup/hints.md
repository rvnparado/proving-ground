## Exercise 1: The home page opens

In `tests/python/attempts/test_module00.py`, write `test_home_page_title`: open the home page and check that
the title contains "Proving Ground" (AC1). Use the example in the Concept section as your starting point, then
change one letter in the expected title and run it again, so you see what a failure looks like.

### Nudge

A test is two parts: do something, then check something. Here the "do" is opening the page and the "check" is
the tab title. What address is the home page, given that the base URL is already set?

### Tool

- `page.goto(path)` opens a page. With the base URL set, `"/"` is the home page.
- `expect(page).to_have_title(...)` checks the tab title. Wrap the text in `re.compile(...)` to mean "contains".
- Don't forget `import re` and `from playwright.sync_api import Page, expect` at the top of the file.

### Almost

```python
import re

from playwright.sync_api import Page, expect


def test_home_page_title(page: Page):
    page.goto("/")
    expect(page).____(re.compile("Proving Ground"))
```

## Exercise 2: Start Module 0

Write `test_start_module_0`: on the home page, click **Start Module 0** and check you land on the Module 0
lesson (AC2).

### Nudge

How would you tell a colleague which thing to click? "The link called Start Module 0." Playwright lets you
find it in exactly those words. After the click, what tells you that you arrived: the address, the heading, or
both?

### Tool

- `page.get_by_role("link", name="Start Module 0")` finds the link. Add `.click()` to click it.
- `expect(page).to_have_url(re.compile("/learn/module-00"))` checks the address.
- Bonus check: `expect(page.get_by_role("heading", level=1)).to_contain_text("Module 0")`.

### Almost

```python
def test_start_module_0(page: Page):
    page.goto("/")
    page.get_by_role("link", name="Start Module 0").____()
    expect(page).to_have_url(re.compile("/learn/module-00"))
```

## Exercise 3: Record a test with codegen

Use codegen to record AC3: start on the home page, click **Learn** in the main navigation, and record an
assertion that the practice badge is visible. Clean the recording up into `test_learn_link_shows_badge`, using
`page.goto("/")` instead of the full address. Then run it with `--tracing on` and open the trace.

### Nudge

Codegen records clicks well and assertions only when you ask for them. Plan the three things to capture before
you start: open the page, click Learn, check the badge. Afterwards, compare what codegen wrote with how you
would describe each step out loud.

### Tool

- Start the recorder: `playwright codegen --target python-pytest http://localhost:3000`.
- In the Inspector toolbar, **Assert visibility** then click the green badge strip records an `expect(...)`.
- The badge has the test ID `practice-badge`, so `page.get_by_test_id("practice-badge")` finds it.
- The Learn link sits inside the navigation called "Main": `page.get_by_role("navigation", name="Main")`.

### Almost

```python
def test_learn_link_shows_badge(page: Page):
    page.goto("/")
    page.get_by_role("navigation", name="Main").get_by_role("link", name="Learn").click()
    expect(page).to_have_url(re.compile("/learn$"))
    expect(page.get_by_test_id("practice-badge")).____("Practice environment — not a real bank")
```
