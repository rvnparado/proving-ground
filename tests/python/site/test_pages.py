import json
import re
from pathlib import Path

import pytest
from playwright.sync_api import Page, expect

pytestmark = pytest.mark.site

FOOTER_LINKS = {
    "Modules": "/learn",
    "Roadmap": "/learn#roadmap",
    "Changelog": "/changelog",
    "About": "/about",
    "GitHub": re.compile(r"^https://github\.com/[^/]+/proving-ground$"),
    "Report a problem": re.compile(r"/issues/new/choose$"),
    "MIT licence": re.compile(r"/blob/main/LICENSE$"),
}


def test_footer_links_and_version(page: Page):
    page.goto("/")
    footer = page.get_by_role("contentinfo")
    for name, href in FOOTER_LINKS.items():
        expect(footer.get_by_role("link", name=name, exact=True)).to_have_attribute("href", href)
    version = json.loads((Path(__file__).resolve().parents[3] / "app" / "package.json").read_text(encoding="utf8"))["version"]
    expect(footer).to_contain_text(f"v{version}")


def test_footer_on_lesson_pages(page: Page):
    page.goto("/learn/module-02")
    expect(page.get_by_role("contentinfo").get_by_role("link", name="About", exact=True)).to_be_visible()


def test_about_page(page: Page):
    page.goto("/about")
    expect(page).to_have_title(re.compile("About"))
    expect(page.get_by_role("heading", level=1)).to_have_text("About Proving Ground")
    expect(page.get_by_test_id("practice-badge")).to_be_visible()


def test_changelog_page(page: Page):
    page.goto("/changelog")
    expect(page.get_by_role("heading", level=1)).to_have_text("Changelog")
    expect(page.get_by_role("heading", level=2, name=re.compile(r"^1\.1\.0"))).to_be_visible()
    expect(page.get_by_role("heading", level=2, name=re.compile(r"^1\.0\.0"))).to_be_visible()


def test_link_preview_tags(page: Page):
    page.goto("/")
    expect(page.locator('meta[property="og:image"]')).to_have_attribute("content", re.compile(r"^https://.+/opengraph-image"))
    expect(page.locator('meta[property="og:title"]')).to_have_attribute("content", re.compile("Proving Ground"))
    expect(page.locator('link[rel="icon"]').first).to_have_attribute("href", re.compile(r"/icon"))


def test_robots_and_sitemap(page: Page):
    assert page.request.get("/robots.txt").ok
    sitemap = page.request.get("/sitemap.xml")
    assert sitemap.ok
    assert "/learn/module-03" in sitemap.text()
    image = page.request.get("/opengraph-image")
    assert image.ok and image.headers["content-type"] == "image/png"
