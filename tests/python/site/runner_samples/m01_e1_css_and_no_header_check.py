# exercise: module-01/1
# expect: Check the header shows "Alex Santos" (AC1).
import re
from playwright.sync_api import Page, expect


def test_login_success(page: Page):
    page.goto("/login")
    page.locator("#login-username").fill("alex.santos")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("button", name="Log in").click()
    expect(page).to_have_url(re.compile("/dashboard$"))
