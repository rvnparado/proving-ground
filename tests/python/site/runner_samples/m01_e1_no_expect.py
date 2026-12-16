# exercise: module-01/1
# expect: has no expect(...) check.
from playwright.sync_api import Page


def test_login_success(page: Page):
    page.goto("/login")
    page.get_by_label("Username").fill("alex.santos")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("button", name="Log in").click()
