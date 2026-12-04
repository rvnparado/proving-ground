# Module 2: Assertions

The **Expected result** column is the part of a test case that actually tests something. Everything before it
just gets the page into position. In Playwright the Expected result becomes an **assertion**: a line that
checks the page and fails the test, with a clear message, if the page is wrong.

This module uses the Kaha Bank **dashboard**: a total balance, three account cards and a table of recent
transactions.

{{ticket}}

{{test-case}}

## Concept: `expect` checks, and keeps checking

```python
expect(page.get_by_test_id("total-balance")).to_have_text("₱173,250.75")
```

Read it as a sentence: *expect the total balance to have the text ₱173,250.75*.

The important part: `expect` does not look once and give up. It keeps re-checking for up to **5 seconds**
until the page matches. Web pages load in pieces (the dashboard first shows grey placeholders, then the numbers
arrive), so a check that looked only once would fail at random. That is the main reason not to use Python's
plain `assert` for things on the page: `assert` looks exactly once.

### The assertions you will use most

| Expected result in a test case | Assertion |
|---|---|
| "X is shown" | `expect(locator).to_be_visible()` |
| "X is not shown" | `expect(locator).to_be_hidden()` |
| "X says exactly …" | `expect(locator).to_have_text("…")` |
| "X includes …" | `expect(locator).to_contain_text("…")` |
| "There are 8 rows" | `expect(locator).to_have_count(8)` |
| "The page is …" | `expect(page).to_have_url(re.compile("/dashboard$"))` |
| "The button is disabled" | `expect(locator).to_be_disabled()` |
| "X does **not** say …" | `expect(locator).not_to_contain_text("…")` (every assertion has a `not_` version) |

`to_have_text` versus `to_contain_text`: "have" means the whole text must match, "contain" means it appears
somewhere inside. Prefer `to_have_text` for exact values like amounts, so `₱173,250.75` doesn't pass when the
page shows `₱1,173,250.75`.

### Frozen dates: `?now=`

The dashboard shows transaction dates like "Jan 15, 2026". On a real site those change every day and your
test would fail tomorrow. This site has a practice clock: add `?now=2026-01-15` to any address and every
date is calculated from that day. The site remembers it while you click around, so you only add it once.

### Narrow down first, then check

The dashboard has several amounts and several "Active" badges. To check one, first find its container, then
the thing inside it:

```python
accounts = page.get_by_role("region", name="Accounts")
credit_card = accounts.get_by_role("article").filter(has_text="Kaha Credit Card")
expect(credit_card).to_contain_text("••7756")
```

`filter(has_text=...)` keeps only the matches that contain that text. A **region** is a section of the page
with a name; an **article** is a self-contained block such as a card.

## From manual step to code

| Manual step | Expected result | Code |
|---|---|---|
| Log in as alex.santos (practice clock 2026-01-15) | Dashboard opens | `page.goto("/login?now=2026-01-15")`, then fill and click as in Module 1 |
| Look at the total balance | ₱173,250.75 | `expect(page.get_by_test_id("total-balance")).to_have_text("₱173,250.75")` |
| Count the transactions | 8 rows | `expect(table.get_by_role("row")).to_have_count(9)` (8 plus the header row) |
| Find "Metro Power bill" | Status Pending | `expect(table.get_by_role("row").filter(has_text="Metro Power bill")).to_contain_text("Pending")` |

{{exercises}}

### Run them

```powershell
pytest tests/python/attempts/test_module02.py --headed
```

Make one assertion fail on purpose (change `173,250.75` to `173,250.76`) and read the failure message: it shows
what was expected, what the page actually had, and every attempt Playwright made. That message is what you
will paste into a bug report.

## AI round

> With Playwright's sync Python API and pytest, log in at /login?now=2026-01-15 as alex.santos / practice123,
> then on /dashboard assert: total balance (test ID total-balance) is ₱173,250.75; the table "Recent
> transactions" has 8 transactions; the "Metro Power bill" row shows Pending; the "Kaha Credit Card" account
> card shows ••7756 and is not Frozen.

Review it:

- [ ] Does it use `assert page.inner_text(...) == ...` (checks once, flaky) instead of `expect(...)` (retries)?
- [ ] Did it count 8 or 9 rows, and did it think about the header row? Run it and see.
- [ ] Does it use `to_contain_text` where an exact `to_have_text` would catch more bugs?
- [ ] Did it check that the card is **not** Frozen, or only that it exists?
- [ ] Did it forget `?now=`, so the test only passes today?

## Done when

- [ ] All four exercises pass three times in a row: `pytest tests/python/attempts/test_module02.py`.
- [ ] You saw a failing assertion message and can explain each line of it.
- [ ] No plain `assert` on page content.
- [ ] Your pull request is open and the `e2e` check is green.
