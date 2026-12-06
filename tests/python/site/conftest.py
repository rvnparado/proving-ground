"""Builder-only helpers for the site smoke tests (marker: site)."""

import re

import pytest
from playwright.sync_api import Page

EXPECTED_HTTP_ERROR = re.compile(r"status of (401|403|422) ")

# Every public page. Later tasks append their routes here.
PUBLIC_PAGES = [
    "/",
    "/learn",
    "/learn/module-00",
    "/learn/module-01",
    "/learn/module-02",
    "/learn/module-03",
    "/login",
    "/signup",
    "/playground/dynamic",
    "/about",
    "/changelog",
]


@pytest.fixture(params=PUBLIC_PAGES)
def public_path(request) -> str:
    return request.param


@pytest.fixture(autouse=True)
def console_errors(page: Page, request):
    """Fail any site test whose page logged a console error or threw.

    Hydration warnings and uncaught errors make the practice site look broken
    to learners, so they are bugs even when the visible assertions pass.
    """
    errors: list[str] = []

    def on_console(msg):
        # 401/403/422 are deliberate API answers (wrong password, locked user,
        # invalid form); Chrome logs them, but they are not bugs. 404/500 are.
        if msg.type == "error" and not EXPECTED_HTTP_ERROR.search(msg.text):
            errors.append(msg.text)

    page.on("console", on_console)
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    yield errors
    if request.node.get_closest_marker("expects_http_error"):
        return
    assert errors == [], f"Console errors: {errors}"
