## Exercise 1: The slow user's dashboard

Write `test_slow_user_dashboard` (AC1): log in as `slow.user` with the practice clock, check the loading
announcement is shown, then check the total balance. No sleeping.

### Nudge

The data takes 2.5 seconds. How long does `expect` keep trying by default? If that is longer than 2.5 seconds,
what do you need to add to wait for the data? (Possibly nothing.)

### Tool

- The loading announcement is a `status` element: `page.get_by_role("status").filter(has_text="Loading accounts")`.
- `expect(...)` retries for 5 seconds by default, which is longer than the 2.5-second delay.

### Almost

```python
def test_slow_user_dashboard(page: Page):
    page.goto("/login?now=2026-01-15")
    page.get_by_label("Username").fill("slow.user")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("button", name="Log in").click()
    expect(page.get_by_role("status").filter(has_text="Loading accounts")).to_be_visible()
    expect(page.get_by_test_id("total-balance")).____("₱173,250.75")
```

## Exercise 2: Spinner, then data

Write `test_load_data` (AC2) on `/playground/dynamic`.

### Nudge

There are three Expected results here: something appears, the real content appears, and the first thing goes
away. Which of those would a user complain about if it went wrong?

### Tool

- Spinner: `page.get_by_role("status").filter(has_text="Loading")`.
- Results: `page.get_by_role("list", name="Results").get_by_role("listitem")`.
- `to_have_text([...])` with a list checks every item, in order.
- `to_be_hidden()` waits until the element is gone.

### Almost

```python
def test_load_data(page: Page):
    page.goto("/playground/dynamic")
    page.get_by_role("button", name="Load data").click()
    spinner = page.get_by_role("status").filter(has_text="Loading")
    expect(spinner).to_be_visible()
    results = page.get_by_role("list", name="Results").get_by_role("listitem")
    expect(results).to_have_text(["Alpha", "Bravo", "Charlie"])
    expect(spinner).____()
```

## Exercise 3: A notification that comes and goes

Write `test_notification_appears_and_disappears` (AC3).

### Nudge

The message appears about 1 second after the click and stays for about 4 seconds. `expect` waits 5 seconds by
default, starting from when that line runs. Is that enough for each check?

### Tool

- The notification is a `status` element: `page.get_by_role("status").filter(has_text="Saved!")`.
- Check `to_be_visible()`, then `to_be_hidden()`.
- If a check needs longer, pass `timeout=` in milliseconds to that one check.

### Almost

```python
def test_notification_appears_and_disappears(page: Page):
    page.goto("/playground/dynamic")
    page.get_by_role("button", name="Show notification").click()
    toast = page.get_by_role("status").filter(has_text="Saved!")
    expect(toast).to_be_visible()
    expect(toast).to_be_hidden(timeout=____)  # it stays about 4 s
```

## Exercise 4: The button that wakes up

Write `test_submit_becomes_enabled` (AC4).

### Nudge

Write the Expected result for the start (disabled) and for later (enabled). Then think: would `.click()` on
its own also have waited?

### Tool

- `expect(button).to_be_disabled()` and `expect(button).to_be_enabled()`.
- The result text has the test ID `playground-submit-result`.

### Almost

```python
def test_submit_becomes_enabled(page: Page):
    page.goto("/playground/dynamic")
    submit = page.get_by_role("button", name="Submit")
    expect(submit).to_be_disabled()
    expect(submit).____()
    submit.click()
    expect(page.get_by_test_id("playground-submit-result")).to_have_text("Submitted.")
```

## Exercise 5: Wait for the response, not the clock

Write `test_wait_for_items_response` (AC5) on `/playground/dynamic?delay=3000`: wait for the items request to
finish, check it succeeded, then check the three items.

### Nudge

You want to start listening *before* the click, because the request is sent the moment you click. Which
Python construct lets you say "while doing this, watch for that"?

### Tool

- `with page.expect_response("**/api/playground/items*") as response_info:` then the click, indented.
- After the block, `response_info.value` is the response; `response_info.value.ok` is `True` for a success.

### Almost

```python
def test_wait_for_items_response(page: Page):
    page.goto("/playground/dynamic?delay=3000")
    with page.expect_response("**/api/playground/items*") as response_info:
        page.get_by_role("button", name="Load data").click()
    assert response_info.value.____
    expect(page.get_by_role("list", name="Results").get_by_role("listitem")).to_have_count(3)
```
