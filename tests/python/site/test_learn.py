import re

import pytest
from playwright.sync_api import Page, expect

pytestmark = pytest.mark.site


def test_learn_index_lists_modules(page: Page):
    page.goto("/learn")
    expect(page.get_by_role("heading", level=1)).to_be_visible()
    modules = page.get_by_role("list", name="Course modules").get_by_role("listitem")
    expect(modules).to_have_count(11)
    for i in range(4):
        expect(modules.nth(i).get_by_role("link")).to_have_attribute("href", f"/learn/module-0{i}")
    for i in range(4, 11):
        expect(modules.nth(i)).to_contain_text("Coming soon")
        expect(modules.nth(i).get_by_role("link")).to_have_count(0)


@pytest.mark.parametrize("n", [0, 1, 2, 3])
def test_module_page_renders_markdown(page: Page, n: int):
    page.goto(f"/learn/module-0{n}")
    expect(page.get_by_role("heading", level=1)).to_contain_text(f"Module {n}")
    lesson = page.get_by_role("article")
    expect(lesson.get_by_role("table").first).to_be_visible()
    expect(lesson.locator("pre code").filter(visible=True).first).to_be_visible()
    expect(page.get_by_role("region", name="Ticket")).to_be_visible()
    expect(page.get_by_role("region", name="Manual test case")).to_be_visible()
    expect(page.get_by_role("region", name="Your turn")).to_be_visible()


def test_hints_unlock_in_order(page: Page):
    page.goto("/learn/module-00")
    exercise = page.get_by_role("region", name=re.compile(r"^Exercise 1"))
    nudge = exercise.get_by_role("button", name="Nudge")
    tool = exercise.get_by_role("button", name="Tool")
    almost = exercise.get_by_role("button", name="Almost")

    expect(nudge).to_have_attribute("aria-expanded", "false")
    expect(tool).to_be_disabled()
    expect(almost).to_be_disabled()

    nudge.click()
    expect(nudge).to_have_attribute("aria-expanded", "true")
    expect(exercise.get_by_test_id("hint-1-nudge-body")).to_be_visible()
    expect(tool).to_be_enabled()
    expect(almost).to_be_disabled()

    tool.click()
    expect(exercise.get_by_test_id("hint-1-tool-body")).to_be_visible()
    expect(almost).to_be_enabled()

    almost.click()
    expect(exercise.get_by_test_id("hint-1-almost-body")).to_contain_text("____")


def test_show_solution_warns_first(page: Page):
    page.goto("/learn/module-01")
    page.get_by_role("button", name="Show solution").click()
    dialog = page.get_by_role("dialog", name="Before you look")
    expect(dialog).to_contain_text("This shows the full answer")
    link = dialog.get_by_role("link", name="Open the reference solution")
    expect(link).to_have_attribute(
        "href", re.compile(r"^https://github\.com/.+/blob/main/tests/python/solutions/test_module01\.py$")
    )
    expect(link).to_have_attribute("target", "_blank")
    expect(link).to_have_attribute("rel", re.compile("noopener"))
    dialog.get_by_role("button", name="Keep trying").click()
    expect(dialog).to_be_hidden()


@pytest.mark.expects_http_error
def test_unknown_module_is_404(page: Page):
    response = page.goto("/learn/module-99")
    assert response is not None and response.status == 404
    expect(page.get_by_test_id("practice-badge")).to_be_visible()
    expect(page.get_by_role("heading", level=1)).to_have_text("Page not found")


@pytest.mark.expects_http_error
def test_coming_soon_module_is_404(page: Page):
    response = page.goto("/learn/module-04")
    assert response is not None and response.status == 404
