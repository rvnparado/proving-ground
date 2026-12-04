# Module 1: Locators and actions

In a manual test case you write "Enter the username" or "Click Log in" and any tester knows which field and
which button you mean. A test needs the same thing spelled out: a **locator**, which is a description of how
to find one element on the page. Then it performs an **action** on it: type, click, tick, choose.

This module uses Kaha Bank's **Log in** and **Create an account** pages. The practice users and their shared
password are listed on the login page itself.

{{ticket}}

{{test-case}}

## Concept: find it the way a user would

Playwright can find elements in several ways. Prefer them in this order:

| Order | Locator | Finds | Example |
|---|---|---|---|
| 1 | `get_by_role(role, name=...)` | An element by what it **is** (button, link, checkbox, textbox…) and its **accessible name** (the name a screen reader reads out) | `page.get_by_role("button", name="Log in")` |
| 2 | `get_by_label(text)` | A form field by the text of its label | `page.get_by_label("Username")` |
| 3 | `get_by_text(text)` | Any element by its visible text | `page.get_by_text("This account is locked.")` |
| 4 | `get_by_test_id(id)` | An element by its `data-testid` attribute, a name developers add just for tests | `page.get_by_test_id("login-error")` |
| 5 | `locator(css)` | Anything, by a CSS selector (the same patterns used to style web pages) | `page.locator("#login-username")` |

Why this order? Roles, labels and text are what a user sees, so they only change when the page really
changes for users. CSS selectors describe how the page is built (ids, classes, nesting), which developers
change all the time without anyone noticing, and then your test breaks for no reason.

**Accessible name:** for a button it is usually its text; for a text field it is its label. In Chrome you can
see it: right-click an element → **Inspect** → **Accessibility** tab → *Name*.

### Actions

| Manual step | Action |
|---|---|
| Type into a field | `.fill("alex.santos")` (replaces what is there) |
| Click | `.click()` |
| Tick a checkbox / choose a radio button | `.check()` |
| Choose from a dropdown | `.select_option("Philippines")` (by visible text or value) |
| Press a key | `.press("Enter")` |

Every action **waits automatically** until the element is visible, enabled and not moving, then acts. You never
need to add your own waiting before an action.

### Strict mode: one locator, one element

If a locator matches more than one element, the action fails with a **strict mode violation** and lists what
it found. That is Playwright protecting you from clicking the wrong thing. Make the locator more specific:
add `name=`, use `exact=True`, or search inside a smaller area first, for example
`page.get_by_role("navigation", name="Main").get_by_role("link", name="Learn")`.

> **Watch out:** this site, like every Next.js site, has a hidden `role="alert"` element that announces page
> changes to screen readers. So `page.get_by_role("alert")` matches **two** elements on every page. For the
> login error use `page.get_by_test_id("login-error")`, or the visible text with `get_by_text(...)`, or filter:
> `page.get_by_role("alert").filter(has_text="locked")`.

## From manual step to code

| Manual step | Test data | Code |
|---|---|---|
| Open the login page | – | `page.goto("/login")` |
| Enter the username | alex.santos | `page.get_by_label("Username").fill("alex.santos")` |
| Enter the password | practice123 | `page.get_by_label("Password").fill("practice123")` |
| Click **Log in** | – | `page.get_by_role("button", name="Log in").click()` |
| The dashboard opens | – | `expect(page).to_have_url(re.compile("/dashboard$"))` |
| Alex's name is in the header | – | `expect(page.get_by_test_id("header-user")).to_have_text("Alex Santos")` |

Not sure what locator to use? Run `playwright codegen http://localhost:3000/login`, click the **Pick locator**
button (the target icon) in the Inspector and hover over the page. It shows the best locator for whatever you
point at.

{{exercises}}

### Run them

```powershell
pytest tests/python/attempts/test_module01.py --headed
```

## AI round

Give an AI assistant this prompt:

> Using Playwright's sync Python API with pytest and a base URL already configured, write tests for:
> (1) logging in at /login with username alex.santos and password practice123 lands on /dashboard;
> (2) logging in as locked.user shows "This account is locked. Please contact support.";
> (3) the /signup form (Full name, Email, Password, Account type radio, Country select, Date of birth,
> "I agree to the practice terms" checkbox, "Create account" button) shows
> "Account created (practice only). Your reference is PG-0001." when filled in correctly.

Review it:

- [ ] Locators: role and label first? Any `#id`, `.class` or XPath (`//div[2]/...`) that would break after a redesign?
- [ ] Does test 2 use `page.get_by_role("alert")` on its own? Run it: you will see the strict mode violation
      described above. How would you fix it?
- [ ] Is every test checking an outcome with `expect`, not just clicking?
- [ ] Any `time.sleep`? Remove it and confirm the test still passes.
- [ ] Hard-coded data repeated in many places (the password in every test)? Would a constant at the top be clearer?

## Done when

- [ ] All four exercises pass three times in a row: `pytest tests/python/attempts/test_module01.py`.
- [ ] None of your locators use CSS or XPath.
- [ ] Your pull request is open and the `e2e` check is green.
