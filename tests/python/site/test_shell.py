import re

import pytest
from playwright.sync_api import Page, expect

pytestmark = pytest.mark.site

BADGE_TEXT = "Practice environment — not a real bank"


def cookie(page: Page, name: str):
    return next((c["value"] for c in page.context.cookies() if c["name"] == name), None)


def test_badge_on_every_page(page: Page, public_path: str):
    page.goto(public_path)
    expect(page.get_by_test_id("practice-badge")).to_have_text(BADGE_TEXT)


def test_theme_toggle_persists(page: Page):
    page.goto("/")
    html = page.locator("html")
    expect(html).to_have_attribute("data-theme", "dark")
    page.get_by_role("button", name="Switch to light theme").click()
    expect(html).to_have_attribute("data-theme", "light")
    expect(page.get_by_role("button", name="Switch to dark theme")).to_be_visible()
    page.reload()
    expect(html).to_have_attribute("data-theme", "light")


def test_niche_switcher_options(page: Page):
    page.goto("/login")
    switcher = page.get_by_role("combobox", name="Niche")
    expect(switcher).to_have_value("fintech")
    expect(switcher.get_by_role("option", name="Fintech")).to_be_enabled()
    for name in ["E-commerce (coming soon)", "SaaS (coming soon)"]:
        expect(switcher.get_by_role("option", name=name)).to_be_disabled()


def test_disabled_niche_param_falls_back_to_fintech(page: Page):
    page.goto("/login?niche=ecommerce")
    expect(page.get_by_role("combobox", name="Niche")).to_have_value("fintech")
    expect(page.get_by_test_id("practice-badge")).to_have_text(BADGE_TEXT)


def test_motion_off_param(page: Page):
    page.goto("/?motion=off")
    expect(page.locator("html")).to_have_attribute("data-motion", "off")


def test_params_persist_across_navigation(page: Page):
    page.goto("/?motion=off&now=2026-01-15")
    page.goto("/")
    expect(page.locator("html")).to_have_attribute("data-motion", "off")
    assert cookie(page, "pg_now") == "2026-01-15"


def test_invalid_params_ignored(page: Page):
    page.goto("/?motion=sideways&now=yesterday&niche=<script>")
    expect(page.locator("html")).to_have_attribute("data-motion", "on")
    assert cookie(page, "pg_now") is None
    assert cookie(page, "pg_niche") is None


def test_landing_content(page: Page):
    page.goto("/")
    expect(page.get_by_role("heading", level=1)).to_be_visible()
    expect(page.get_by_role("link", name="Start Module 0")).to_have_attribute("href", "/learn/module-00")
    expect(page.get_by_role("link", name="View on GitHub")).to_have_attribute(
        "href", re.compile(r"^https://github\.com/")
    )
    modules = page.get_by_role("list", name="Course modules").get_by_role("listitem")
    expect(modules).to_have_count(4)
    for i in range(4):
        expect(modules.nth(i).get_by_role("link")).to_have_attribute("href", f"/learn/module-0{i}")
    expect(page.get_by_test_id("landing-roadmap-link")).to_have_attribute("href", "/learn#roadmap")


@pytest.mark.parametrize("path", ["/", "/learn", "/learn/module-01", "/about"])
def test_practice_controls_hidden_off_bank_pages(page: Page, path: str):
    page.goto(path)
    expect(page.get_by_role("combobox", name="Niche")).to_have_count(0)
    expect(page.get_by_role("button", name="Reset practice data")).to_have_count(0)
    expect(page.get_by_test_id("theme-toggle")).to_be_visible()


@pytest.mark.parametrize("path", ["/login", "/signup", "/playground/dynamic"])
def test_practice_controls_on_bank_pages(page: Page, path: str):
    page.goto(path)
    expect(page.get_by_role("combobox", name="Niche")).to_be_visible()
    expect(page.get_by_role("button", name="Reset practice data")).to_be_visible()


def test_reset_button(page: Page):
    page.goto("/login?now=2026-01-15&motion=off")
    page.get_by_role("button", name="Reset practice data").click()
    expect(page.get_by_role("status").filter(has_text="Practice data reset")).to_be_visible()
    expect(page.locator("html")).to_have_attribute("data-motion", "on")
    assert cookie(page, "pg_now") is None


def test_interactive_elements_have_testids(page: Page, public_path: str):
    page.goto(public_path)
    missing = page.evaluate(
        """() => [...document.querySelectorAll('a, button, input, select, textarea, summary')]
              .filter(el => !el.dataset.testid)
              .map(el => el.outerHTML.slice(0, 80))"""
    )
    assert missing == []


def test_motion_off_renders_final_state_immediately(page: Page):
    # With ?motion=off nothing fades in: the server HTML already has the final state.
    response = page.request.get("/?motion=off")
    assert "opacity:0" not in response.text().replace(" ", "")
