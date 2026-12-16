# exercise: module-02/1
# expect: Locator expected to have text '₱173,250.70'
from playwright.sync_api import Page, expect


def test_total_balance(page: Page):
    page.goto("/login?now=2026-01-15")
    page.get_by_label("Username").fill("alex.santos")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("button", name="Log in").click()
    expect(page.get_by_test_id("total-balance")).to_have_text("₱173,250.70")
