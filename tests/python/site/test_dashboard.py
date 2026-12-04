import re

import pytest
from playwright.sync_api import Browser, Page, expect

pytestmark = pytest.mark.site

NOW = "2026-01-15"


def api_login(page: Page, username: str = "alex.santos"):
    response = page.request.post("/api/login", data={"username": username, "password": "practice123"})
    assert response.ok


@pytest.fixture
def dashboard(page: Page) -> Page:
    api_login(page)
    page.goto(f"/dashboard?now={NOW}")
    return page


def test_total_balance(dashboard: Page):
    expect(dashboard.get_by_test_id("total-balance")).to_have_text("₱173,250.75")


def test_account_cards(dashboard: Page):
    accounts = dashboard.get_by_role("region", name="Accounts")
    expect(accounts.get_by_role("article")).to_have_count(3)
    credit = accounts.get_by_role("article").filter(has_text="Kaha Credit Card")
    expect(credit).to_contain_text("••7756")
    expect(credit).to_contain_text("Active")


def test_recent_transactions(dashboard: Page):
    table = dashboard.get_by_role("table", name="Recent transactions")
    rows = table.get_by_role("row").filter(has=dashboard.get_by_role("cell"))
    expect(rows).to_have_count(8)
    expect(rows.first).to_contain_text("Jan 15, 2026")
    expect(rows.first).to_contain_text("Kape Corner")
    bill = rows.filter(has_text="Metro Power bill")
    expect(bill.get_by_test_id(re.compile(r"^txn-status-"))).to_have_text("Pending")
    expect(bill).to_contain_text("Jan 14, 2026")


@pytest.mark.parametrize("timezone_id", ["UTC", "Asia/Manila", "America/Los_Angeles"])
def test_dates_identical_across_timezones(browser: Browser, base_url: str, timezone_id: str):
    context = browser.new_context(base_url=base_url, timezone_id=timezone_id, locale="en-US")
    page = context.new_page()
    api_login(page)
    page.goto(f"/dashboard?now={NOW}")
    expect(page.get_by_test_id("total-balance")).to_have_text("₱173,250.75")
    first_row = page.get_by_role("table", name="Recent transactions").get_by_role("row").nth(1)
    expect(first_row).to_contain_text("Jan 15, 2026")
    context.close()


def test_now_param_survives_login(page: Page):
    page.goto(f"/login?now={NOW}")
    page.get_by_label("Username").fill("alex.santos")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("button", name="Log in").click()
    expect(page).to_have_url(re.compile(r"/dashboard$"))
    first_row = page.get_by_role("table", name="Recent transactions").get_by_role("row").nth(1)
    expect(first_row).to_contain_text("Jan 15, 2026")


def test_dashboard_redirects_without_session(page: Page):
    page.goto("/dashboard")
    expect(page).to_have_url(re.compile(r"/login$"))


def test_garbage_session_cookie(page: Page, base_url: str):
    page.context.add_cookies([{"name": "pg_session", "value": "garbage", "url": base_url}])
    page.goto("/dashboard")
    expect(page).to_have_url(re.compile(r"/login$"))


def test_api_requires_session(page: Page):
    assert page.request.get("/api/accounts").status == 401
    assert page.request.get("/api/transactions").status == 401


def test_transactions_api_limit(page: Page):
    api_login(page)
    assert len(page.request.get("/api/transactions?limit=3").json()) == 3
    assert len(page.request.get("/api/transactions?limit=abc").json()) == 8
    assert len(page.request.get("/api/transactions?limit=999").json()) == 8


def test_dashboard_controls_have_testids(dashboard: Page):
    expect(dashboard.get_by_test_id("total-balance")).to_be_visible()
    missing = dashboard.evaluate(
        """() => [...document.querySelectorAll('a, button, input, select, textarea, summary')]
              .filter(el => !el.dataset.testid)
              .map(el => el.outerHTML.slice(0, 80))"""
    )
    assert missing == []
