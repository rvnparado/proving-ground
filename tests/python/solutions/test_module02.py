"""Module 2 reference solution: assertions.

Try the exercises yourself first (with the hints) before reading this file.
"""

import pytest
from playwright.sync_api import Page, expect

pytestmark = pytest.mark.module02


def log_in_with_practice_clock(page: Page):
    page.goto("/login?now=2026-01-15")
    page.get_by_label("Username").fill("alex.santos")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("button", name="Log in").click()


def test_total_balance(page: Page):
    # AC1: exact value, so a wrong digit anywhere fails the test
    log_in_with_practice_clock(page)
    expect(page.get_by_test_id("total-balance")).to_have_text("₱173,250.75")


def test_eight_transactions(page: Page):
    # AC2: 8 transactions + 1 header row
    log_in_with_practice_clock(page)
    table = page.get_by_role("table", name="Recent transactions")
    expect(table.get_by_role("row")).to_have_count(9)


def test_metro_power_bill_is_pending(page: Page):
    # AC3
    log_in_with_practice_clock(page)
    table = page.get_by_role("table", name="Recent transactions")
    bill = table.get_by_role("row").filter(has_text="Metro Power bill")
    expect(bill).to_contain_text("Pending")
    expect(bill).to_contain_text("Jan 14, 2026")


def test_credit_card_active(page: Page):
    # AC4
    log_in_with_practice_clock(page)
    accounts = page.get_by_role("region", name="Accounts")
    card = accounts.get_by_role("article").filter(has_text="Kaha Credit Card")
    expect(card).to_contain_text("••7756")
    expect(card).to_contain_text("Active")
    expect(card).not_to_contain_text("Frozen")
