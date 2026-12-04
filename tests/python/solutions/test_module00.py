"""Module 0 reference solution: setup and your first test.

Try the exercises yourself first (with the hints) before reading this file.
"""

import re

import pytest
from playwright.sync_api import Page, expect

pytestmark = pytest.mark.module00


def test_home_page_title(page: Page):
    # AC1: the home page opens and the title contains "Proving Ground"
    page.goto("/")
    expect(page).to_have_title(re.compile("Proving Ground"))


def test_start_module_0(page: Page):
    # AC2: "Start Module 0" opens the Module 0 lesson
    page.goto("/")
    page.get_by_role("link", name="Start Module 0").click()
    expect(page).to_have_url(re.compile("/learn/module-00$"))
    expect(page.get_by_role("heading", level=1)).to_contain_text("Module 0")


def test_learn_link_shows_badge(page: Page):
    # AC3: "Learn" in the main navigation opens /learn and the practice badge is shown
    page.goto("/")
    page.get_by_role("navigation", name="Main").get_by_role("link", name="Learn").click()
    expect(page).to_have_url(re.compile("/learn$"))
    expect(page.get_by_test_id("practice-badge")).to_have_text("Practice environment — not a real bank")
