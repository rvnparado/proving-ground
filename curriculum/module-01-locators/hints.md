## Exercise 1: Log in as the standard user

Write `test_login_success`: log in as `alex.santos` and check the dashboard opens with "Alex Santos" in the
header (AC1).

### Nudge

Four manual steps: open, type username, type password, click. One expected result, checked two ways (the
address and the name). Which locator would a user's description match for each field?

### Tool

- `page.get_by_label("Username")` and `page.get_by_label("Password")` find the fields by their labels.
- `.fill(text)` types into a field; `.click()` clicks.
- The button: `page.get_by_role("button", name="Log in")`.
- The name in the header has the test ID `header-user`.

### Almost

```python
def test_login_success(page: Page):
    page.goto("/login")
    page.get_by_label("Username").fill("alex.santos")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("button", name="Log in").click()
    expect(page).to_have_url(re.compile("/dashboard$"))
    expect(page.____("header-user")).to_have_text("Alex Santos")
```

## Exercise 2: The locked user is rejected

Write `test_locked_user_is_rejected`: log in as `locked.user` and check the error message and that you are
still on the login page (AC2).

### Nudge

Try `page.get_by_role("alert")` first and read the failure carefully: it tells you exactly how many elements
it found and what they are. What else identifies the message uniquely?

### Tool

- The error has the test ID `login-error`: `page.get_by_test_id("login-error")`.
- Or filter the alerts by text: `page.get_by_role("alert").filter(has_text="locked")`.
- `expect(locator).to_have_text("...")` checks the full text; `to_contain_text` checks part of it.

### Almost

```python
def test_locked_user_is_rejected(page: Page):
    page.goto("/login")
    page.get_by_label("Username").fill("locked.user")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("button", name="Log in").click()
    expect(page.get_by_test_id("login-error")).to_have_text("____")
    expect(page).to_have_url(re.compile("/login$"))
```

## Exercise 3: Create an account

Write `test_signup_success`: fill in every field on `/signup` and submit (AC3). This exercise uses a text field,
an email field, a password field, a radio button, a dropdown, a date and a checkbox.

### Nudge

Go field by field, top to bottom, the way you would in a manual run. Different kinds of field need different
actions: which ones do you type into, and which ones do you choose or tick?

### Tool

- Text, email, password, date: `.fill(...)`. A date field takes the format `"YYYY-MM-DD"`.
- Radio button: `page.get_by_role("radio", name="Personal").check()`.
- Dropdown: `page.get_by_role("combobox", name="Country").select_option("Philippines")`.
- Checkbox: `page.get_by_role("checkbox", name="I agree to the practice terms").check()`.
- The success message is a `status` region: `page.get_by_role("status").filter(has_text="Account created")`.

### Almost

```python
def test_signup_success(page: Page):
    page.goto("/signup")
    page.get_by_label("Full name").fill("Maria Cruz")
    page.get_by_label("Email").fill("maria@example.com")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("radio", name="Personal").check()
    page.get_by_role("combobox", name="Country").____("Philippines")
    page.get_by_label("Date of birth").fill("1995-03-14")
    page.get_by_role("checkbox", name="I agree to the practice terms").check()
    page.get_by_role("button", name="Create account").click()
    expect(page.get_by_role("status").filter(has_text="Account created")).to_have_text(
        "Account created (practice only). Your reference is PG-0001."
    )
```

## Exercise 4: Locators that survive a reskin

Write `test_login_on_fintech_skin`: the same login as exercise 1, but starting at `/login?niche=fintech` (AC4).
Then, just to see the difference, write the same steps with CSS selectors (`#login-username`, `#login-password`,
`button[type=submit]`) in a scratch test, and compare how readable the two are.

### Nudge

A skin changes the brand, colours, copy and data, but never the roles, labels or test IDs. Which of your two
versions depends only on those things? Which one would break if a developer renamed an `id`?

### Tool

- `page.goto("/login?niche=fintech")`. The `?niche=` part is a query parameter: extra information in the address.
- Reuse exactly the locators from exercise 1: role and label locators do not care which skin is active.

### Almost

```python
def test_login_on_fintech_skin(page: Page):
    page.goto("/login?niche=____")
    page.get_by_label("Username").fill("alex.santos")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("button", name="Log in").click()
    expect(page.get_by_test_id("header-user")).to_have_text("Alex Santos")
```
