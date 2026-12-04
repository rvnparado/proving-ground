import re

import pytest
from playwright.sync_api import Page, expect

pytestmark = pytest.mark.site


def test_home_loads(page: Page):
    page.goto("/")
    expect(page).to_have_title(re.compile("Proving Ground"))
