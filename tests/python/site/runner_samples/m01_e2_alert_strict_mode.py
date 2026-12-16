# exercise: module-01/2
# expect: strict mode violation
import re
from playwright.sync_api import Page, expect


def test_locked_user_is_rejected(page: Page):
    page.goto("/login")
    page.get_by_label("Username").fill("locked.user")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("button", name="Log in").click()
    expect(page.get_by_role("alert")).to_have_text("This account is locked. Please contact support.")
    expect(page).to_have_url(re.compile("/login$"))
