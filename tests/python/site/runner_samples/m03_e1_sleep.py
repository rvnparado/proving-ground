# exercise: module-03/1
# expect: waits for a fixed time (time.sleep)
import time
from playwright.sync_api import Page, expect


def test_slow_user_dashboard(page: Page):
    page.goto("/login?now=2026-01-15")
    page.get_by_label("Username").fill("slow.user")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("button", name="Log in").click()
    time.sleep(3)
    expect(page.get_by_role("status").filter(has_text="Loading accounts")).to_be_hidden()
    expect(page.get_by_test_id("total-balance")).to_have_text("₱173,250.75")
