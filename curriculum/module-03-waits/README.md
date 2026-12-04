# Module 3: Waits and dynamic content

When you test by hand, you wait without thinking about it: the spinner turns, you look away, the data appears,
you carry on. A test has to be told what it is waiting **for**. Get this wrong and you get the most expensive
kind of test there is: one that passes most of the time. A **flaky** test (one that passes and fails on the
same code) teaches a team to ignore red builds.

This module uses `slow.user`, whose dashboard data takes 2.5 seconds to arrive, and the
[dynamic content playground](/playground/dynamic), where everything is late on purpose.

{{ticket}}

{{test-case}}

## Concept: wait for the thing, never for the clock

The tempting fix for "the test was too fast" is to pause:

```python
import time
time.sleep(3)  # don't
```

That is wrong twice. When the page is quick, the test wastes three seconds every run. When the page is slow
(a busy CI server, a slow network) three seconds is not enough and the test fails. You will never pick a
number that is right every time.

Playwright already waits, in two places:

1. **Actions wait for the element.** Before `.click()`, Playwright waits until the element exists, is
   visible, is enabled and has stopped moving. This is called **auto-waiting**. It waits up to 30 seconds.
2. **Assertions wait for the expected result.** `expect(...)` re-checks until the condition is true, up to
   5 seconds by default.

So the fix for "too fast" is almost always: **assert on the thing you were going to wait for.**

| You want to wait for… | Write |
|---|---|
| Data to appear | `expect(page.get_by_test_id("total-balance")).to_have_text("₱173,250.75")` |
| A spinner to go away | `expect(page.get_by_role("status").filter(has_text="Loading")).to_be_hidden()` |
| A message to appear, then disappear | `expect(toast).to_be_visible()` then `expect(toast).to_be_hidden()` |
| A button to become clickable | `expect(button).to_be_enabled()` (or just `.click()` it: clicking waits too) |
| A specific network response | `with page.expect_response("**/api/...") as info:` around the action that triggers it |

### When 5 seconds is not enough

If something legitimately takes longer, say so for that one check:

```python
expect(results).to_have_count(3, timeout=12_000)  # milliseconds
```

Raise it only where the page really is slow, and leave a comment saying why. Raising every timeout hides real
performance problems.

### Waiting for a network response

A **network response** is the data the server sends back when the page asks for it. Sometimes the response
itself is what you want to check, or the moment you want to wait for:

```python
with page.expect_response("**/api/playground/items*") as response_info:
    page.get_by_role("button", name="Load data").click()
response = response_info.value
assert response.ok
```

The `with` block means: start listening, do the click, then wait until a matching response arrives. `**` and
`*` in the address pattern mean "anything here". Plain `assert` is fine for the response object: it is
already final, nothing on it will change.

## From manual step to code

| Manual step | Expected result | Code |
|---|---|---|
| Log in as slow.user | Placeholders show while loading | `expect(page.get_by_role("status").filter(has_text="Loading accounts")).to_be_visible()` |
| Wait for the dashboard data | Total ₱173,250.75 | `expect(page.get_by_test_id("total-balance")).to_have_text("₱173,250.75")` |
| On the playground, click **Load data** | Spinner, then Alpha, Bravo, Charlie | `expect(results).to_have_text(["Alpha", "Bravo", "Charlie"])` |
| Click **Show notification** | "Saved!" appears, then disappears | `expect(toast).to_be_visible()` then `expect(toast).to_be_hidden()` |

`to_have_text` with a list checks a whole list of elements at once, in order.

{{exercises}}

### Run them

```powershell
pytest tests/python/attempts/test_module03.py --headed
```

Now the real check: run it three times in a row. Then run it with `--slowmo 500`, which slows every action by
half a second. A test that waits for the right things still passes; a test that relied on luck often doesn't.

## AI round

> Using Playwright's sync Python API with pytest: (1) log in as slow.user / practice123 at
> /login?now=2026-01-15 and assert the dashboard total balance (test ID total-balance) is ₱173,250.75;
> (2) on /playground/dynamic click "Load data" and assert the list "Results" shows Alpha, Bravo, Charlie;
> (3) click "Show notification" and assert "Saved!" appears and then disappears; (4) assert the "Submit"
> button becomes enabled, click it and check "Submitted." is shown.

Review it:

- [ ] Any `time.sleep`, `page.wait_for_timeout` or `wait_for_load_state("networkidle")`? Each one is a guess
      about time. Replace it with an `expect` on the thing being waited for.
- [ ] Did it raise timeouts everywhere "to be safe"? Which checks actually need it?
- [ ] For the notification, does it check both that it appears **and** that it goes away?
- [ ] Run it three times. Then once with `--slowmo 500`. Still green?

## Done when

- [ ] All five exercises pass three times in a row: `pytest tests/python/attempts/test_module03.py`.
- [ ] They also pass with `--slowmo 500`.
- [ ] `time.sleep` and `wait_for_timeout` appear nowhere in your file.
- [ ] Your pull request is open and the `e2e` check is green.
