## Exercise 1: The total balance

Write `test_total_balance`: log in as `alex.santos` with the practice clock and check the total balance (AC1).

### Nudge

Two parts: getting to the dashboard (you did this in Module 1) and one Expected result. Should the check
accept `₱173,250.75` appearing anywhere inside a longer text, or only that exact value?

### Tool

- Start at `/login?now=2026-01-15` so the practice clock is set before you log in.
- The total has the test ID `total-balance`.
- `to_have_text("…")` matches the whole text exactly.

### Almost

```python
def test_total_balance(page: Page):
    page.goto("/login?now=2026-01-15")
    page.get_by_label("Username").fill("alex.santos")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("button", name="Log in").click()
    expect(page.get_by_test_id("total-balance")).____("₱173,250.75")
```

## Exercise 2: Eight recent transactions

Write `test_eight_transactions` (AC2). Find the table by its name and count its rows.

### Nudge

What exactly does "row" include in a table? Look at the table on the page: is the line with the column
headings a row too? Count by hand first, then write the number you expect.

### Tool

- `page.get_by_role("table", name="Recent transactions")` finds the table by its heading.
- `table.get_by_role("row")` finds every row inside it, the heading row included.
- `expect(locator).to_have_count(n)` checks how many elements match.

### Almost

```python
def test_eight_transactions(page: Page):
    # ...log in as in exercise 1...
    table = page.get_by_role("table", name="Recent transactions")
    expect(table.get_by_role("row")).to_have_count(____)  # 8 transactions + 1 header row
```

## Exercise 3: The pending bill

Write `test_metro_power_bill_is_pending` (AC3): find the "Metro Power bill" row and check its status. Add a
second check for its date, Jan 14, 2026.

### Nudge

You don't need to know which row number it is. Describe it the way you would to a colleague: "the row that
says Metro Power bill". Then check what that row contains.

### Tool

- `table.get_by_role("row").filter(has_text="Metro Power bill")` keeps only the matching row.
- `to_contain_text("Pending")` checks that text appears somewhere in the row.

### Almost

```python
def test_metro_power_bill_is_pending(page: Page):
    # ...log in as in exercise 1...
    table = page.get_by_role("table", name="Recent transactions")
    bill = table.get_by_role("row").____(has_text="Metro Power bill")
    expect(bill).to_contain_text("Pending")
    expect(bill).to_contain_text("Jan 14, 2026")
```

## Exercise 4: The credit card is not frozen

Write `test_credit_card_active` (AC4): on the **Kaha Credit Card** card check the last four digits, that it
says Active, and that it does **not** say Frozen.

### Nudge

There are three cards and each has a status badge. Narrow down to the right card first. How do you write an
Expected result that something is *not* there?

### Tool

- The cards are articles inside the region named "Accounts":
  `page.get_by_role("region", name="Accounts").get_by_role("article")`.
- `.filter(has_text="Kaha Credit Card")` picks the card.
- Every assertion has a `not_` version, for example `not_to_contain_text("Frozen")`.

### Almost

```python
def test_credit_card_active(page: Page):
    # ...log in as in exercise 1...
    accounts = page.get_by_role("region", name="Accounts")
    card = accounts.get_by_role("article").filter(has_text="Kaha Credit Card")
    expect(card).to_contain_text("••7756")
    expect(card).to_contain_text("Active")
    expect(card).____("Frozen")
```
