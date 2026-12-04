"""Builder-only helpers for the site smoke tests (marker: site)."""

import pytest
from playwright.sync_api import Page

# Every public page. Later tasks append their routes here.
PUBLIC_PAGES = ["/", "/learn", "/learn/module-00", "/login", "/playground/dynamic"]


@pytest.fixture(params=PUBLIC_PAGES)
def public_path(request) -> str:
    return request.param


@pytest.fixture(autouse=True)
def console_errors(page: Page):
    """Fail any site test whose page logged a console error or threw.

    Hydration warnings and uncaught errors make the practice site look broken
    to learners, so they are bugs even when the visible assertions pass.
    """
    errors: list[str] = []
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    yield errors
    assert errors == [], f"Console errors: {errors}"
