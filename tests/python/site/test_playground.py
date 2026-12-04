import time

import pytest
from playwright.sync_api import Page, expect

pytestmark = pytest.mark.site


def api_login(page: Page, username: str):
    response = page.request.post("/api/login", data={"username": username, "password": "practice123"})
    assert response.ok


def test_load_data_shows_spinner_then_items(page: Page):
    page.goto("/playground/dynamic")
    page.get_by_role("button", name="Load data").click()
    spinner = page.get_by_role("status").filter(has_text="Loading")
    expect(spinner).to_be_visible()
    results = page.get_by_role("list", name="Results").get_by_role("listitem")
    expect(results).to_have_text(["Alpha", "Bravo", "Charlie"])
    expect(spinner).to_be_hidden()


def test_delayed_toast(page: Page):
    page.goto("/playground/dynamic")
    page.get_by_role("button", name="Show notification").click()
    toast = page.get_by_role("status").filter(has_text="Saved!")
    expect(toast).to_be_visible()
    expect(toast).to_be_hidden(timeout=8000)


def test_button_enabled_after_delay(page: Page):
    page.goto("/playground/dynamic")
    submit = page.get_by_role("button", name="Submit")
    expect(submit).to_be_disabled()
    expect(submit).to_be_enabled()
    submit.click()
    expect(page.get_by_test_id("playground-submit-result")).to_have_text("Submitted.")


def test_delay_param_shortens_load(page: Page):
    page.goto("/playground/dynamic?delay=0")
    page.get_by_role("button", name="Load data").click()
    expect(page.get_by_role("list", name="Results").get_by_role("listitem")).to_have_count(3, timeout=1000)


@pytest.mark.parametrize(
    "raw, applied",
    [("abc", "1500"), ("-5", "1500"), ("20", "20"), ("999999", "10000")],
)
def test_delay_param_clamped(page: Page, raw: str, applied: str):
    response = page.request.get(f"/api/playground/items?delay={raw}", timeout=15000)
    assert response.ok
    assert response.headers["x-applied-delay"] == applied
    assert response.json() == ["Alpha", "Bravo", "Charlie"]


def test_page_documents_params(page: Page):
    page.goto("/playground/dynamic")
    notes = page.get_by_role("region", name="Practice controls")
    expect(notes).to_contain_text("?delay=")
    expect(notes).to_contain_text("?motion=off")


def test_slow_user_requests_take_2500ms(page: Page):
    api_login(page, "slow.user")
    with page.expect_response("**/api/accounts") as info:
        started = time.monotonic()
        page.goto("/dashboard?now=2026-01-15")
    info.value.finished()
    assert time.monotonic() - started >= 2.4
    expect(page.get_by_test_id("total-balance")).to_have_text("₱173,250.75")


def test_slow_user_loading_state_announced(page: Page):
    api_login(page, "slow.user")
    page.goto("/dashboard?now=2026-01-15")
    loading = page.get_by_role("status").filter(has_text="Loading accounts")
    expect(loading).to_be_visible()
    expect(page.get_by_test_id("total-balance")).to_have_text("₱173,250.75")
    expect(loading).to_be_hidden()


def test_standard_user_is_not_delayed(page: Page):
    api_login(page, "alex.santos")
    started = time.monotonic()
    response = page.request.get("/api/accounts")
    assert response.ok
    assert time.monotonic() - started < 1.5
