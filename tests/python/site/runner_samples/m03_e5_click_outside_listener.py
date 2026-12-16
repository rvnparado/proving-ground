# exercise: module-03/5
# expect: click inside its with block
from playwright.sync_api import Page, expect


def test_wait_for_items_response(page: Page):
    page.goto("/playground/dynamic?delay=3000")
    page.get_by_role("button", name="Load data").click()
    expect(page.get_by_role("list", name="Results").get_by_role("listitem")).to_have_count(3)
