"""Progress lives in the learner's own browser (localStorage). Every test starts with a fresh browser."""

import pytest
from playwright.sync_api import Page, expect

pytestmark = pytest.mark.site


def test_fresh_browser_has_no_progress(page: Page):
    page.goto("/")
    expect(page.get_by_role("link", name="Start Module 0")).to_have_attribute("href", "/learn/module-00")
    page.goto("/learn")
    for n in range(4):
        expect(page.get_by_test_id(f"module-status-0{n}")).to_have_text("")


def test_exercise_tick_survives_reload(page: Page):
    page.goto("/learn/module-01")
    tick = page.get_by_test_id("exercise-done-2")
    expect(tick).to_have_accessible_name("I've done this exercise")
    tick.check()
    page.reload()
    expect(page.get_by_test_id("exercise-done-2")).to_be_checked()
    expect(page.get_by_test_id("exercise-done-1")).not_to_be_checked()


def test_visiting_a_lesson_marks_it_in_progress(page: Page):
    page.goto("/learn/module-01")
    expect(page.get_by_role("heading", level=1)).to_contain_text("Module 1")
    page.get_by_test_id("exercise-done-1").check()
    page.goto("/learn")
    expect(page.get_by_test_id("module-status-01")).to_have_text("In progress · 1/4")
    page.goto("/")
    expect(page.get_by_test_id("start-module-0")).to_have_text("Continue Module 0")


def test_skip_then_reset(page: Page):
    page.goto("/learn/module-01")
    page.get_by_role("button", name="Skip this module").click()
    note = page.get_by_test_id("module-skipped-note")
    expect(note).to_contain_text("You skipped this module")
    expect(note.get_by_role("link", name="Next: Module 2")).to_have_attribute("href", "/learn/module-02")
    page.goto("/learn")
    expect(page.get_by_test_id("module-status-01")).to_have_text("Skipped")
    page.goto("/learn/module-01")
    page.get_by_role("button", name="Reset this module").click()
    expect(page.get_by_role("button", name="Skip this module")).to_be_visible()
    page.goto("/learn")
    expect(page.get_by_test_id("module-status-01")).to_have_text("In progress · 0/4")


def test_all_done_reads_review_the_course(page: Page):
    for n in range(4):
        page.goto(f"/learn/module-0{n}")
        page.get_by_role("button", name="Mark module done").click()
        expect(page.get_by_role("button", name="Done. Reset this module")).to_be_visible()
    page.goto("/")
    cta = page.get_by_test_id("start-module-0")
    expect(cta).to_have_text("Review the course")
    expect(cta).to_have_attribute("href", "/learn")
    page.goto("/learn")
    expect(page.get_by_test_id("module-status-03")).to_have_text("Done")
