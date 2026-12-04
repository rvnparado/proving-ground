import re

import pytest
from playwright.sync_api import Page, expect

pytestmark = pytest.mark.site

PASSWORD = "practice123"


def log_in(page: Page, username: str, password: str = PASSWORD):
    page.goto("/login")
    page.get_by_label("Username").fill(username)
    page.get_by_label("Password").fill(password)
    page.get_by_role("button", name="Log in").click()


def test_login_page_lists_practice_users(page: Page):
    page.goto("/login")
    panel = page.get_by_test_id("practice-users")
    for name in ["alex.santos", "locked.user", "slow.user", "otp.user", PASSWORD]:
        expect(panel).to_contain_text(name)


def test_login_success_redirects(page: Page):
    log_in(page, "alex.santos")
    expect(page).to_have_url(re.compile(r"/dashboard$"))
    expect(page.get_by_test_id("header-user")).to_have_text("Alex Santos")


def test_login_wrong_password(page: Page):
    log_in(page, "alex.santos", "wrong-password")
    expect(page.get_by_test_id("login-error")).to_have_text("Username or password is incorrect.")
    expect(page).to_have_url(re.compile(r"/login$"))


def test_login_unknown_user(page: Page):
    log_in(page, "nobody")
    expect(page.get_by_test_id("login-error")).to_have_text("Username or password is incorrect.")


def test_locked_user(page: Page):
    log_in(page, "locked.user")
    expect(page.get_by_test_id("login-error")).to_have_text("This account is locked. Please contact support.")
    expect(page).to_have_url(re.compile(r"/login$"))


def test_otp_user_flow(page: Page):
    log_in(page, "otp.user")
    code = page.get_by_label("One-time code")
    expect(code).to_be_visible()
    expect(page.get_by_test_id("dev-inbox")).to_contain_text("246810")
    code.fill("000000")
    page.get_by_role("button", name="Verify code").click()
    expect(page.get_by_test_id("login-error")).to_have_text("That code is not valid.")
    code.fill("246810")
    page.get_by_role("button", name="Verify code").click()
    expect(page).to_have_url(re.compile(r"/dashboard$"))


def test_otp_endpoint_needs_password_step(page: Page):
    response = page.request.post("/api/login/otp", data={"code": "246810"})
    assert response.status == 401


def test_logout(page: Page):
    log_in(page, "alex.santos")
    expect(page).to_have_url(re.compile(r"/dashboard$"))
    page.get_by_role("button", name="Log out").click()
    expect(page).to_have_url(re.compile(r"/login$"))
    expect(page.get_by_role("button", name="Log out")).to_have_count(0)


def test_signup_fields_have_roles(page: Page):
    page.goto("/signup")
    expect(page.get_by_role("textbox", name="Full name")).to_be_visible()
    expect(page.get_by_role("textbox", name="Email")).to_be_visible()
    expect(page.get_by_label("Password")).to_have_attribute("type", "password")
    group = page.get_by_role("group", name="Account type")
    expect(group.get_by_role("radio", name="Personal")).to_be_visible()
    expect(group.get_by_role("radio", name="Business")).to_be_visible()
    expect(page.get_by_role("combobox", name="Country")).to_be_visible()
    expect(page.get_by_label("Date of birth")).to_have_attribute("type", "date")
    expect(page.get_by_role("checkbox", name="I agree to the practice terms")).not_to_be_checked()


def test_signup_validation(page: Page):
    page.goto("/signup?now=2026-01-15")
    page.get_by_role("button", name="Create account").click()
    expected = {
        "Full name": "Enter your full name.",
        "Email": "Enter your email address.",
        "Password": "Use at least 8 characters.",
        "Country": "Choose a country.",
        "Date of birth": "Enter your date of birth.",
    }
    for label, message in expected.items():
        field = page.get_by_label(label, exact=True)
        expect(field).to_have_attribute("aria-invalid", "true")
        expect(field).to_have_accessible_description(message)
    expect(page.get_by_test_id("signup-account-type-error")).to_have_text("Choose an account type.")
    expect(page.get_by_test_id("signup-terms-error")).to_have_text("Accept the practice terms to continue.")

    page.get_by_label("Email").fill("not-an-email")
    page.get_by_label("Date of birth").fill("2015-05-01")
    page.get_by_role("button", name="Create account").click()
    expect(page.get_by_label("Email")).to_have_accessible_description("Enter a valid email address.")
    expect(page.get_by_label("Date of birth")).to_have_accessible_description("You must be 18 or older.")


def test_signup_success(page: Page):
    page.goto("/signup?now=2026-01-15")
    page.get_by_label("Full name").fill("Maria Cruz")
    page.get_by_label("Email").fill("maria@example.com")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("radio", name="Personal").check()
    page.get_by_role("combobox", name="Country").select_option("Philippines")
    page.get_by_label("Date of birth").fill("1995-03-14")
    page.get_by_role("checkbox", name="I agree to the practice terms").check()
    page.get_by_role("button", name="Create account").click()
    expect(page.get_by_role("status").filter(has_text="Account created")).to_have_text(
        "Account created (practice only). Your reference is PG-0001."
    )


def test_signup_api_rejects_bad_data(page: Page):
    response = page.request.post("/api/signup", data={"email": "x"})
    assert response.status == 422
    assert response.json()["errors"]["email"] == "Enter a valid email address."
