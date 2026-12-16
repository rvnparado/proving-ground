"""The in-browser exercise runner (v1.2): Python in the page, Playwright's own engine in the practice frame."""

import ast
import re
import shutil
import subprocess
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
    expect(result(page)).to_contain_text("Line 2: Python expected this line to be indented", timeout=LOAD)
    expect(result(page)).to_contain_text("belongs to line 1")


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
    # Keep pressing Next step until the result says Passed. Each step can take a while on a slow
    # connection, so wait for whichever shows up next instead of a fixed pause.
    passed = result(page).get_by_role("heading", name=re.compile("^Passed"))
    for _ in range(12):
        expect(next_step.or_(passed)).to_be_visible(timeout=15_000)
        if passed.is_visible():
            break
        next_step.click()
    expect(passed).to_be_visible()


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


# --- Submit: run at full speed, then built-in checks (v1.2)

SAMPLES = Path(__file__).resolve().parent / "runner_samples"


def exercise_source(source: str, test_name: str) -> str:
    """The reference file with only one exercise's test kept (helpers and imports stay)."""
    tree = ast.parse(source)
    keep = [
        ast.get_source_segment(source, node)
        for node in tree.body
        if not (isinstance(node, ast.FunctionDef) and node.name.startswith("test") and node.name != test_name)
    ]
    return "\n\n\n".join(keep) + "\n"


def submit(page: Page, code: str, n: int):
    write_code(page, n, code)
    page.get_by_test_id(f"exercise-submit-{n}").click()


REFERENCE_EXERCISES = {
    "module-00": ["test_home_page_title", "test_start_module_0", "test_learn_link_shows_badge"],
    "module-01": ["test_login_success", "test_locked_user_is_rejected", "test_signup_success", "test_login_on_fintech_skin"],
    "module-02": ["test_total_balance", "test_eight_transactions", "test_metro_power_bill_is_pending", "test_credit_card_active"],
    "module-03": [
        "test_slow_user_dashboard",
        "test_load_data",
        "test_notification_appears_and_disappears",
        "test_submit_becomes_enabled",
        "test_wait_for_items_response",
    ],
}


@pytest.mark.parametrize("slug", list(REFERENCE_EXERCISES))
def test_submit_reference_per_exercise(page: Page, slug: str):
    source = (SOLUTIONS / f"test_{slug.replace('-', '')}.py").read_text(encoding="utf8")
    page.goto(f"/learn/{slug}")
    for n, name in enumerate(REFERENCE_EXERCISES[slug], start=1):
        submit(page, exercise_source(source, name), n)
        expect(result(page, n)).to_contain_text("Passed", timeout=LOAD + 30_000)
        expect(page.get_by_test_id(f"exercise-done-{n}")).to_be_checked()


@pytest.mark.parametrize("sample", sorted(p.name for p in SAMPLES.glob("m*.py")))
def test_submit_wrong_samples(page: Page, sample: str):
    text = (SAMPLES / sample).read_text(encoding="utf8")
    slug, n = re.search(r"# exercise: (module-\d\d)/(\d)", text).groups()
    expected = re.search(r"# expect: (.+)", text).group(1).strip()
    page.goto(f"/learn/{slug}")
    submit(page, text, int(n))
    box = result(page, int(n))
    expect(box).to_contain_text("Not yet", timeout=LOAD + 30_000)
    expect(box).to_contain_text(expected)
    expect(page.get_by_test_id(f"exercise-done-{n}")).not_to_be_checked()


def test_submit_syntax_error_in_plain_words(page: Page):
    page.goto("/learn/module-01")
    submit(page, PASSING.replace('    page.goto("/login")', 'page.goto("/login")'), 1)
    box = result(page, 1)
    expect(box).to_contain_text("Not yet", timeout=LOAD)
    expect(box).to_contain_text("Line 6")
    expect(box).to_contain_text("indented")


def test_open_hint_button_opens_tier(page: Page):
    page.goto("/learn/module-01")
    submit(page, (SAMPLES / "m01_e1_css_and_no_header_check.py").read_text(encoding="utf8"), 1)
    box = result(page, 1)
    expect(box).to_contain_text("Not yet", timeout=LOAD)
    box.get_by_role("button", name="Open the Tool hint").first.click()
    expect(page.get_by_test_id("hint-1-tool-body")).to_be_visible()


def test_checks_md_is_validated(tmp_path: Path):
    app = Path(__file__).resolve().parents[3] / "app"
    curriculum = tmp_path / "curriculum"
    shutil.copytree(app.parent / "curriculum", curriculum)
    (curriculum / "module-01-locators" / "checks.md").write_text(
        "## Exercise 1\n- must teleports \"x\" | Fix it. | Because. | tool\n", encoding="utf8"
    )
    work = tmp_path / "app"
    (work / "scripts").mkdir(parents=True)
    shutil.copy(app / "scripts" / "build-curriculum.mjs", work / "scripts")
    shutil.copy(app.parent / "CHANGELOG.md", tmp_path / "CHANGELOG.md")
    done = subprocess.run(["node", str(work / "scripts" / "build-curriculum.mjs")], capture_output=True, text=True)
    assert done.returncode == 1
    assert 'unknown check kind "teleports"' in done.stderr
