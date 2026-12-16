import re

import pytest
from playwright.sync_api import Page, expect

pytestmark = pytest.mark.site


def test_learn_index_lists_modules(page: Page):
    page.goto("/learn")
    expect(page.get_by_role("heading", level=1)).to_be_visible()
    expect(page.get_by_role("heading", level=2, name="Modules")).to_be_visible()
    modules = page.get_by_role("list", name="Course modules").get_by_role("listitem")
    expect(modules).to_have_count(4)
    for i in range(4):
        expect(modules.nth(i).get_by_role("link")).to_have_attribute("href", f"/learn/module-0{i}")
    roadmap = page.get_by_role("list", name="Roadmap").get_by_role("listitem")
    expect(roadmap).to_have_count(7)
    expect(roadmap.get_by_role("link")).to_have_count(0)
    expect(roadmap.first).to_contain_text("Tricky UI")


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


# --- Practice panel (v1.1). pytest-playwright's default viewport is 1280x720, so the panel is open.

PANEL_FRAME = '[data-testid="learn-practice-frame"]'


def test_practice_panel_shows_module_page(page: Page):
    page.goto("/learn/module-01")
    expect(page.get_by_role("complementary", name="Practice page")).to_be_visible()
    expect(page.frame_locator(PANEL_FRAME).get_by_role("button", name="Log in")).to_be_visible()


def test_practice_picker_switches_page(page: Page):
    page.goto("/learn/module-01")
    page.get_by_role("combobox", name="Practice page").select_option("/signup")
    expect(page.frame_locator(PANEL_FRAME).get_by_role("button", name="Create account")).to_be_visible()
    expect(page.get_by_test_id("learn-practice-frame")).to_have_attribute("title", "Practice page: /signup")


def test_practice_panel_hide_persists(page: Page):
    page.goto("/learn/module-01")
    page.get_by_role("button", name="Hide practice page").click()
    page.reload()
    expect(page.get_by_test_id("learn-practice-panel")).to_have_count(0)
    expect(page.get_by_role("button", name="Show practice page")).to_be_visible()
    expect(page.get_by_test_id("learn-practice-toggle")).to_have_count(1)

    page.get_by_role("button", name="Show practice page").click()
    expect(page.get_by_test_id("learn-practice-panel")).to_be_visible()
    expect(page.get_by_test_id("learn-practice-toggle")).to_have_count(1)


def test_practice_link_on_narrow_screen(page: Page):
    page.set_viewport_size({"width": 1024, "height": 768})
    page.goto("/learn/module-01")
    link = page.get_by_role("link", name="Open practice page")
    expect(link).to_be_visible()
    expect(link).to_have_attribute("href", "/login")
    expect(link).to_have_attribute("target", "_blank")
    expect(page.get_by_test_id("learn-practice-panel")).to_be_hidden()


def test_lesson_inside_frame_has_no_panel(page: Page, base_url: str):
    page.set_content(f'<iframe src="{base_url}/learn/module-01" style="width:1400px;height:800px"></iframe>')
    framed = page.frame_locator("iframe")
    expect(framed.get_by_role("heading", level=1)).to_contain_text("Module 1")
    expect(framed.get_by_test_id("learn-practice-panel")).to_have_count(0)


# --- Lesson upgrades (v1.1)


def test_copy_button_copies_code(page: Page):
    page.context.grant_permissions(["clipboard-read", "clipboard-write"])
    page.goto("/learn/module-01")
    block = page.locator(".code-block").filter(visible=True).first
    block.get_by_role("button", name="Copy code").click()
    expect(block.get_by_role("button", name="Copied")).to_be_visible()
    copied = page.evaluate("navigator.clipboard.readText()")
    assert copied.strip() == block.locator("pre").inner_text().strip()
    expect(block.get_by_role("button", name="Copy code")).to_be_visible(timeout=4_000)


def test_os_tabs_switch_and_persist(page: Page):
    page.goto("/learn/module-00")
    tabs = page.get_by_role("tablist", name="Operating system").first
    expect(tabs.get_by_role("tab", name="Windows (PowerShell)")).to_have_attribute("aria-selected", "true")
    tabs.get_by_role("tab", name="macOS (Terminal)").click()
    panel = page.get_by_role("tabpanel", name="macOS (Terminal)").first
    expect(panel).to_contain_text("source .venv/bin/activate")
    page.reload()
    expect(
        page.get_by_role("tablist", name="Operating system").first.get_by_role("tab", name="macOS (Terminal)")
    ).to_have_attribute("aria-selected", "true")


def test_lesson_meta(page: Page):
    page.goto("/learn/module-01")
    meta = page.get_by_role("region", name="About this module")
    expect(meta).to_contain_text("40 minutes")
    expect(meta).to_contain_text("Beginner")
    expect(meta.get_by_role("listitem")).to_have_count(3)


def test_report_link(page: Page):
    page.goto("/learn/module-01")
    link = page.get_by_role("link", name="Report a problem with this lesson")
    expect(link).to_have_attribute("href", re.compile(r"/issues/new\?template=lesson\.md&title=%5BModule%201%5D"))
    expect(link).to_have_attribute("target", "_blank")


# --- Module cards (v1.2): the whole card is one link, and it looks clickable.


def test_module_cards_are_single_links(page: Page):
    page.goto("/learn")
    card = page.get_by_role("link", name="Module 1: Locators and actions", exact=True)
    expect(card).to_have_count(1)
    expect(card).to_have_attribute("data-testid", "learn-module-link-01")
    expect(card).to_have_attribute("href", "/learn/module-01")
    expect(card).to_contain_text("Find fields and buttons")
    expect(card.get_by_test_id("module-cue-01")).to_have_text("Start")


def test_module_card_hover_changes_border(page: Page):
    page.goto("/learn")
    card = page.get_by_test_id("learn-module-link-01")
    before = card.evaluate("el => getComputedStyle(el).borderTopColor")
    card.hover()
    expect(card).not_to_have_css("border-top-color", before)


def test_module_cue_follows_progress(page: Page):
    page.goto("/learn")
    page.evaluate(
        """localStorage.setItem('pg_progress', JSON.stringify({
            'module-00': {status: 'done', exercises: []},
            'module-01': {status: 'started', exercises: [1]},
            'module-02': {status: 'skipped', exercises: []}}))"""
    )
    page.reload()
    expect(page.get_by_test_id("module-cue-00")).to_have_text("Review")
    expect(page.get_by_test_id("module-cue-01")).to_have_text("Continue")
    expect(page.get_by_test_id("module-cue-02")).to_have_text("Open")
    expect(page.get_by_test_id("module-cue-03")).to_have_text("Start")
