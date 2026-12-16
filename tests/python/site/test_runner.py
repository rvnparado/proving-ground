"""The in-browser exercise runner (v1.2): Python in the page, Playwright's own engine in the practice frame."""

import re
from pathlib import Path

import pytest
from playwright.sync_api import Page, expect

pytestmark = pytest.mark.site

SOLUTIONS = Path(__file__).resolve().parents[1] / "solutions"
LOAD = 60_000  # the first run loads Python (about 10 MB)

PASSING = '''import re
from playwright.sync_api import Page, expect


def test_login_success(page: Page):
    page.goto("/login")
    page.get_by_label("Username").fill("alex.santos")
    page.get_by_label("Password").fill("practice123")
    page.get_by_role("button", name="Log in").click()
    expect(page).to_have_url(re.compile("/dashboard$"))
    expect(page.get_by_test_id("header-user")).to_have_text("Alex Santos")
'''


def write_code(page: Page, n: int, code: str):
    editor = page.get_by_test_id(f"exercise-editor-{n}")
    editor.fill(code)
    expect(editor).to_contain_text(code.strip().split("\n")[-1].strip())


def result(page: Page, n: int = 1):
    return page.get_by_test_id(f"exercise-result-{n}")


def run(page: Page, code: str, n: int = 1, speed: str = "normal"):
    write_code(page, n, code)
    page.get_by_test_id(f"exercise-speed-{n}-{speed}").check()
    page.get_by_test_id(f"exercise-run-{n}").click()


# --- parity: whole reference files pass in the browser runner, as they do with real Playwright


@pytest.mark.parametrize("module", ["module00", "module01", "module02", "module03"])
def test_runner_parity(page: Page, module: str):
    source = (SOLUTIONS / f"test_{module}.py").read_text(encoding="utf8")
    expected = len(re.findall(r"^def test_", source, re.M))
    page.goto("/learn/runner-check")
    page.get_by_test_id("runner-check-code").fill(source)
    page.get_by_test_id("runner-check-run").click()
    expect(page.get_by_test_id("runner-check-done")).to_be_visible(timeout=LOAD + 60_000)
    rows = page.get_by_test_id("runner-check-results").locator("tbody tr")
    expect(rows).to_have_count(expected)
    statuses = rows.locator("td:nth-child(2)").all_inner_texts()
    assert statuses == ["passed"] * expected, rows.all_inner_texts()


# --- running one exercise on a lesson page


def test_run_passes_and_lists_steps(page: Page):
    page.goto("/learn/module-01")
    run(page, PASSING)
    expect(result(page)).to_contain_text("Passed: 1 test", timeout=LOAD)
    steps = page.get_by_test_id("exercise-steps-1")
    expect(steps).to_contain_text('page.get_by_label("Username").fill("alex.santos")')
    expect(steps).to_contain_text('expect(page.get_by_test_id("header-user")).to_have_text("Alex Santos")')
    expect(result(page)).to_contain_text("you were logged out of Kaha Bank")


def test_run_shows_strict_mode_violation(page: Page):
    page.goto("/learn/module-01")
    code = PASSING.replace(
        'expect(page.get_by_test_id("header-user")).to_have_text("Alex Santos")',
        'expect(page.get_by_role("alert")).to_have_text("x")',
    ).replace('fill("alex.santos")', 'fill("locked.user")').replace(
        '    expect(page).to_have_url(re.compile("/dashboard$"))\n', ""
    )
    run(page, code)
    expect(result(page)).to_contain_text("Failed: 1 of 1 test", timeout=LOAD)
    expect(result(page)).to_contain_text("strict mode violation")
    expect(result(page)).to_contain_text("resolved to 2 elements")


def test_run_timeout_option(page: Page):
    page.goto("/learn/module-01")
    run(page, PASSING.replace('get_by_label("Username").fill("alex.santos")', 'get_by_label("Usernme").fill("x", timeout=1000)'))
    expect(result(page)).to_contain_text("Timeout 1000ms exceeded", timeout=LOAD)
    expect(result(page)).to_contain_text('waiting for get_by_label("Usernme")')


def test_unsupported_call_is_named(page: Page):
    page.goto("/learn/module-01")
    run(page, PASSING.replace('page.goto("/login")', "page.pause()"))
    expect(result(page)).to_contain_text("page.pause isn't available in the browser runner", timeout=LOAD)


def test_python_error_shows_line(page: Page):
    page.goto("/learn/module-01")
    run(page, "def test_login_success(page):\npage.goto('/login')\n")
    expect(result(page)).to_contain_text("Python could not read line 2", timeout=LOAD)
    expect(result(page)).to_contain_text("IndentationError")


def test_run_preserves_learner_state(page: Page):
    page.goto("/learn/module-01")
    page.context.add_cookies(
        [
            {"name": "pg_motion", "value": "off", "url": page.url},
            {"name": "pg_niche", "value": "health", "url": page.url},
        ]
    )
    page.evaluate(
        "localStorage.setItem('pg_progress', JSON.stringify({'module-00': {status: 'done', exercises: [1]}}))"
    )
    page.reload()
    run(page, PASSING.replace('page.goto("/login")', 'page.goto("/login?niche=fintech")'))
    expect(result(page)).to_contain_text("Passed", timeout=LOAD)
    cookies = {c["name"]: c["value"] for c in page.context.cookies()}
    assert cookies.get("pg_motion") == "off"
    assert cookies.get("pg_niche") == "health"
    progress = page.evaluate("JSON.parse(localStorage.getItem('pg_progress'))")
    assert progress["module-00"]["status"] == "done"
    assert page.request.get("/api/me").status == 401


def test_step_mode_waits_highlights_and_uses_playwright_size(page: Page):
    page.goto("/learn/module-01")
    frame = page.get_by_test_id("learn-practice-frame")
    run(page, PASSING, speed="step")
    next_step = page.get_by_test_id("exercise-next-1")
    expect(next_step).to_be_visible(timeout=LOAD)  # paused before page.goto
    next_step.click()
    expect(next_step).to_be_visible()  # paused before the first fill, with its highlight
    highlight = page.get_by_test_id("run-highlight")
    expect(highlight).to_be_visible()
    expect(highlight).to_contain_text('get_by_label("Username")')
    assert frame.evaluate("f => [f.clientWidth, f.clientHeight]") == [1280, 720]
    # The highlight is drawn in the lesson page, not inside the practice page.
    assert frame.evaluate("f => f.contentDocument.querySelectorAll('[data-testid=run-highlight]').length") == 0
    while next_step.is_visible():
        next_step.click()
        page.wait_for_timeout(150)
    expect(result(page)).to_contain_text("Passed", timeout=15_000)


def test_speed_choice_persists(page: Page):
    page.goto("/learn/module-01")
    expect(page.get_by_test_id("exercise-speed-1-slow")).to_be_checked()  # the default
    page.get_by_test_id("exercise-speed-1-normal").check()
    page.reload()
    expect(page.get_by_test_id("exercise-speed-1-normal")).to_be_checked()
    expect(page.get_by_test_id("exercise-speed-2-normal")).to_be_checked()


def test_code_persists_and_resets(page: Page):
    page.goto("/learn/module-01")
    editor = page.get_by_test_id("exercise-editor-1")
    expect(editor).to_contain_text("def test_login_success(page: Page):")
    write_code(page, 1, PASSING)
    page.reload()
    expect(page.get_by_test_id("exercise-editor-1")).to_contain_text('fill("alex.santos")')
    page.get_by_test_id("exercise-reset-1").click()
    expect(editor).not_to_contain_text("alex.santos")
    expect(editor).to_contain_text("# Write the steps from the manual test case here.")


def test_stop_then_run_again(page: Page):
    page.goto("/learn/module-01")
    run(page, 'def test_login_success(page):\n    page.goto("/login")\n    page.get_by_label("Nope").click()\n')
    stop = page.get_by_test_id("exercise-stop-1")
    expect(result(page)).to_contain_text("Running", timeout=LOAD)
    page.wait_for_timeout(1500)
    stop.click()
    expect(result(page)).to_contain_text("Stopped", timeout=5_000)
    run(page, PASSING)
    expect(result(page)).to_contain_text("Passed", timeout=LOAD)


def test_stop_interrupts_python_loop(page: Page):
    page.goto("/learn/module-01")
    run(page, "def test_login_success(page):\n    while True:\n        pass\n")
    expect(page.get_by_test_id("exercise-stop-1")).to_be_visible()
    page.wait_for_function("document.querySelector('[data-testid=exercise-result-1]')?.textContent.includes('Running')", timeout=LOAD)
    page.wait_for_timeout(500)
    page.get_by_test_id("exercise-stop-1").click()
    expect(result(page)).to_contain_text("Stopped", timeout=5_000)


def test_run_on_narrow_screen(page: Page):
    page.set_viewport_size({"width": 1024, "height": 800})
    page.goto("/learn/module-01")
    expect(page.get_by_test_id("learn-practice-panel")).to_be_hidden()
    run(page, PASSING)
    expect(page.get_by_test_id("exercise-stage-1")).to_be_visible(timeout=LOAD)
    expect(result(page)).to_contain_text("Passed", timeout=LOAD)


def test_page_is_cross_origin_isolated(page: Page):
    page.goto("/learn/module-01")
    assert page.evaluate("crossOriginIsolated") is True
    assert page.request.get("/runner/injected.js").ok
    wasm = page.request.get("/pyodide/pyodide.asm.wasm")
    assert wasm.ok and wasm.headers["content-type"] == "application/wasm"
