"""Module 1 reference solution: locators and actions.

Try the exercises yourself first (with the hints) before reading this file.
"""

import re

import pytest
from playwright.sync_api import Page, expect

pytestmark = pytest.mark.module01

PASSWORD = "practice123"


def log_in(page: Page, username: str):
    page.get_by_label("Username").fill(username)
    page.get_by_label("Password").fill(PASSWORD)
    page.get_by_role("button", name="Log in").click()


def test_login_success(page: Page):
    # AC1
    page.goto("/login")
    log_in(page, "alex.santos")
    expect(page).to_have_url(re.compile("/dashboard$"))
    expect(page.get_by_test_id("header-user")).to_have_text("Alex Santos")


def test_locked_user_is_rejected(page: Page):
    # AC2: note get_by_role("alert") alone would also match Next.js's hidden route announcer
    page.goto("/login")
    log_in(page, "locked.user")
    expect(page.get_by_test_id("login-error")).to_have_text("This account is locked. Please contact support.")
    expect(page).to_have_url(re.compile("/login$"))


def test_signup_success(page: Page):
    # AC3
    page.goto("/signup")
    page.get_by_label("Full name").fill("Maria Cruz")
    page.get_by_label("Email").fill("maria@example.com")
    page.get_by_label("Password").fill(PASSWORD)
    page.get_by_role("radio", name="Personal").check()
    page.get_by_role("combobox", name="Country").select_option("Philippines")
    page.get_by_label("Date of birth").fill("1995-03-14")
    page.get_by_role("checkbox", name="I agree to the practice terms").check()
    page.get_by_role("button", name="Create account").click()
    expect(page.get_by_role("status").filter(has_text="Account created")).to_have_text(
        "Account created (practice only). Your reference is PG-0001."
    )


def test_login_on_fintech_skin(page: Page):
    # AC4: role and label locators do not depend on the skin
    page.goto("/login?niche=fintech")
    log_in(page, "alex.santos")
    expect(page.get_by_test_id("header-user")).to_have_text("Alex Santos")
