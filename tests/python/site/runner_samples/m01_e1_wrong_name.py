# exercise: module-01/1
# expect: This exercise asks for a test named test_login_success.
from playwright.sync_api import Page, expect


def test_login(page: Page):
    page.goto("/login")
    page.get_by_label("Username").fill("alex.santos")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("button", name="Log in").click()
    expect(page.get_by_test_id("header-user")).to_have_text("Alex Santos")
