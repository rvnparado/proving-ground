"""Module 3 reference solution: waits and dynamic content.

Try the exercises yourself first (with the hints) before reading this file.
Note what is missing: no time.sleep, no wait_for_timeout. Every wait is an expect().
"""

import pytest
from playwright.sync_api import Page, expect

pytestmark = pytest.mark.module03


def test_slow_user_dashboard(page: Page):
    # AC1: slow.user's data takes 2.5 s, inside expect's default 5 s retry window
    page.goto("/login?now=2026-01-15")
    page.get_by_label("Username").fill("slow.user")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("button", name="Log in").click()
    expect(page.get_by_role("status").filter(has_text="Loading accounts")).to_be_visible()
    expect(page.get_by_test_id("total-balance")).to_have_text("₱173,250.75")


def test_load_data(page: Page):
    # AC2
    page.goto("/playground/dynamic")
    page.get_by_role("button", name="Load data").click()
    spinner = page.get_by_role("status").filter(has_text="Loading")
    expect(spinner).to_be_visible()
    results = page.get_by_role("list", name="Results").get_by_role("listitem")
    expect(results).to_have_text(["Alpha", "Bravo", "Charlie"])
    expect(spinner).to_be_hidden()


def test_notification_appears_and_disappears(page: Page):
    # AC3: appears after ~1 s, stays ~4 s. 8 s gives the "gone" check room on a slow CI machine.
    page.goto("/playground/dynamic")
    page.get_by_role("button", name="Show notification").click()
    toast = page.get_by_role("status").filter(has_text="Saved!")
    expect(toast).to_be_visible()
    expect(toast).to_be_hidden(timeout=8_000)


def test_submit_becomes_enabled(page: Page):
    # AC4
    page.goto("/playground/dynamic")
    submit = page.get_by_role("button", name="Submit")
    expect(submit).to_be_disabled()
    expect(submit).to_be_enabled()
    submit.click()
    expect(page.get_by_test_id("playground-submit-result")).to_have_text("Submitted.")


def test_wait_for_items_response(page: Page):
    # AC5: listen first, then click; the response object is final, so a plain assert is fine
    page.goto("/playground/dynamic?delay=3000")
    with page.expect_response("**/api/playground/items*") as response_info:
        page.get_by_role("button", name="Load data").click()
    assert response_info.value.ok
    expect(page.get_by_role("list", name="Results").get_by_role("listitem")).to_have_count(3)
