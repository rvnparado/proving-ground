"""playwright.sync_api for the Proving Ground browser runner.

Locators build the same selector strings as Playwright for Python, and every action and
expect() is answered in the page by Playwright's own injected script. What is not listed
here fails with a clear message instead of doing nothing.
"""

import json
import re
import sys
from urllib.parse import urljoin

import pg_bridge
from _pg_strings import (
    Error,
    Pattern,
    TimeoutError,
    escape_for_text_selector,
    get_by_alt_text_selector,
    get_by_label_selector,
    get_by_placeholder_selector,
    get_by_role_selector,
    get_by_test_id_selector,
    get_by_text_selector,
    get_by_title_selector,
    to_expected_text_values,
)

__all__ = ["Page", "Locator", "expect", "Error", "TimeoutError", "Response"]

BASE_URL = "http://localhost/"
EXPECT_TIMEOUT = 5000.0
DEFAULT_TIMEOUT = 30000.0
FILENAME = "<exercise>"


class Stopped(BaseException):
    """The learner pressed Stop. BaseException, so `except Exception` in a test cannot swallow it."""


def _line():
    frame = sys._getframe(1)
    while frame is not None:
        if frame.f_code.co_filename == FILENAME:
            return frame.f_lineno
        frame = frame.f_back
    return None


def _call(op, **args):
    args["op"] = op
    if "line" not in args:
        args["line"] = _line()
    reply = json.loads(pg_bridge.call(json.dumps(args, ensure_ascii=False)))
    if reply.get("ok"):
        return reply.get("value")
    name = reply.get("name")
    if name == "Stopped":
        raise Stopped()
    if name == "TimeoutError":
        raise TimeoutError(reply.get("message", "Timeout"))
    raise Error(reply.get("message", "Error"))


def _fmt(value):
    if isinstance(value, str):
        return json.dumps(value, ensure_ascii=False)
    if isinstance(value, Pattern):
        flags = ", re.IGNORECASE" if value.flags & re.IGNORECASE else ""
        return f"re.compile({json.dumps(value.pattern, ensure_ascii=False)}{flags})"
    if isinstance(value, (list, tuple)):
        return "[" + ", ".join(_fmt(v) for v in value) + "]"
    if isinstance(value, bool) or value is None:
        return repr(value)
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value)


def _args(*args, **kwargs):
    parts = [_fmt(a) for a in args]
    parts += [f"{k}={_fmt(v)}" for k, v in kwargs.items() if v is not None]
    return ", ".join(parts)


def _unsupported(owner, name):
    return Error(
        f"{owner}.{name} isn't available in the browser runner yet. Run this test locally with pytest."
    )


class _Response:
    def __init__(self, data):
        self.url = data.get("url")
        self.status = data.get("status")
        self.ok = bool(data.get("ok"))
        self.status_text = data.get("statusText", "")

    def __getattr__(self, name):
        if name.startswith("_"):
            raise AttributeError(name)
        raise _unsupported("response", name)

    def __repr__(self):
        return f"<Response url={self.url!r} status={self.status}>"


Response = _Response


class _EventInfo:
    def __init__(self):
        self._value = None
        self._done = False

    @property
    def value(self):
        if not self._done:
            raise Error("The response is only known after the `with` block ends.")
        return self._value

    def is_done(self):
        return self._done


class _ExpectResponse:
    def __init__(self, page, url_or_predicate, timeout):
        if callable(url_or_predicate):
            raise Error(
                "expect_response with a function isn't available in the browser runner yet. "
                "Pass a URL pattern such as \"**/api/items*\"."
            )
        self._page = page
        self._timeout = timeout if timeout is not None else page._timeout
        self._info = _EventInfo()
        if isinstance(url_or_predicate, Pattern):
            self._match = {"regex": url_or_predicate.pattern, "flags": "i" if url_or_predicate.flags & re.I else ""}
        else:
            self._match = {"glob": urljoin(BASE_URL, url_or_predicate) if url_or_predicate.startswith("/") else url_or_predicate}
        self._desc = f"expect_response({_args(url_or_predicate)})"

    def __enter__(self):
        self._token = _call("response_start", match=self._match)
        return self._info

    def __exit__(self, exc_type, exc, tb):
        if exc_type is not None:
            return False
        data = _call("response_wait", token=self._token, timeout=self._timeout, desc=self._desc)
        self._info._value = _Response(data)
        self._info._done = True
        return False


class Page:
    def __init__(self):
        self._timeout = DEFAULT_TIMEOUT
        self._navigation_timeout = None

    # --- navigation and page facts
    def goto(self, url, timeout=None, wait_until=None, referer=None):
        if wait_until not in (None, "load", "domcontentloaded", "networkidle", "commit"):
            raise Error(f"wait_until: expected one of (load|domcontentloaded|networkidle|commit)")
        data = _call(
            "goto",
            url=urljoin(BASE_URL, url),
            timeout=self._nav_timeout(timeout),
            desc=f"goto({_args(url)})",
        )
        return _Response(data) if data else None

    def reload(self, timeout=None, wait_until=None):
        data = _call("reload", timeout=self._nav_timeout(timeout), desc="reload()")
        return _Response(data) if data else None

    def _nav_timeout(self, timeout):
        if timeout is not None:
            return timeout
        return self._navigation_timeout if self._navigation_timeout is not None else self._timeout

    @property
    def url(self):
        return _call("url")

    def title(self):
        return _call("title")

    def wait_for_timeout(self, timeout):
        _call("wait", ms=timeout, desc=f"wait_for_timeout({_args(timeout)})")

    def wait_for_load_state(self, state=None, timeout=None):
        _call("load_state", timeout=self._nav_timeout(timeout), desc="wait_for_load_state()")

    def wait_for_url(self, url, timeout=None, wait_until=None):
        expected = urljoin(BASE_URL, url) if isinstance(url, str) else url
        result = _call(
            "expect",
            selector=None,
            options={"expression": "to.have.url", "expectedText": to_expected_text_values([expected]), "isNot": False},
            timeout=self._nav_timeout(timeout),
            desc=f"wait_for_url({_args(url)})",
            kind="wait",
        )
        if not result["matches"]:
            raise TimeoutError(f"Timeout {_fmt(self._nav_timeout(timeout))}ms exceeded.\n=========================== logs ===========================\nwaiting for navigation to {_fmt(url)}")

    def set_default_timeout(self, timeout):
        self._timeout = timeout

    def set_default_navigation_timeout(self, timeout):
        self._navigation_timeout = timeout

    def expect_response(self, url_or_predicate, timeout=None):
        return _ExpectResponse(self, url_or_predicate, timeout)

    # --- locators
    def locator(self, selector, has_text=None, has_not_text=None, has=None, has_not=None):
        return Locator(self, selector, has_text=has_text, has_not_text=has_not_text, has=has, has_not=has_not)

    def get_by_role(self, role, checked=None, disabled=None, expanded=None, include_hidden=None, level=None,
                    name=None, pressed=None, selected=None, exact=None, description=None):
        return self.locator(get_by_role_selector(role, checked=checked, disabled=disabled, expanded=expanded,
                                                 include_hidden=include_hidden, level=level, name=name,
                                                 pressed=pressed, selected=selected, exact=exact,
                                                 description=description))

    def get_by_text(self, text, exact=None):
        return self.locator(get_by_text_selector(text, exact=exact))

    def get_by_label(self, text, exact=None):
        return self.locator(get_by_label_selector(text, exact=exact))

    def get_by_placeholder(self, text, exact=None):
        return self.locator(get_by_placeholder_selector(text, exact=exact))

    def get_by_alt_text(self, text, exact=None):
        return self.locator(get_by_alt_text_selector(text, exact=exact))

    def get_by_title(self, text, exact=None):
        return self.locator(get_by_title_selector(text, exact=exact))

    def get_by_test_id(self, test_id):
        return self.locator(get_by_test_id_selector(test_id))

    # --- the older selector-first API: page.click("css"), page.fill("css", "text")
    def click(self, selector, **kwargs):
        return self.locator(selector).click(**kwargs)

    def dblclick(self, selector, **kwargs):
        return self.locator(selector).dblclick(**kwargs)

    def fill(self, selector, value, **kwargs):
        return self.locator(selector).fill(value, **kwargs)

    def check(self, selector, **kwargs):
        return self.locator(selector).check(**kwargs)

    def uncheck(self, selector, **kwargs):
        return self.locator(selector).uncheck(**kwargs)

    def select_option(self, selector, value=None, **kwargs):
        return self.locator(selector).select_option(value, **kwargs)

    def press(self, selector, key, **kwargs):
        return self.locator(selector).press(key, **kwargs)

    def hover(self, selector, **kwargs):
        return self.locator(selector).hover(**kwargs)

    def inner_text(self, selector, **kwargs):
        return self.locator(selector).inner_text(**kwargs)

    def text_content(self, selector, **kwargs):
        return self.locator(selector).text_content(**kwargs)

    def get_attribute(self, selector, name, **kwargs):
        return self.locator(selector).get_attribute(name, **kwargs)

    def is_visible(self, selector, **kwargs):
        return self.locator(selector).is_visible(**kwargs)

    def __getattr__(self, name):
        if name.startswith("_"):
            raise AttributeError(name)
        raise _unsupported("page", name)

    def __repr__(self):
        return "<Page>"


class Locator:
    def __init__(self, page, selector, has_text=None, has_not_text=None, has=None, has_not=None, visible=None):
        self._page = page
        self._selector = selector
        if has_text is not None:
            self._selector += f" >> internal:has-text={escape_for_text_selector(has_text, exact=False)}"
        if has_not_text is not None:
            self._selector += f" >> internal:has-not-text={escape_for_text_selector(has_not_text, exact=False)}"
        if has is not None:
            self._selector += f" >> internal:has={json.dumps(has._selector, ensure_ascii=False)}"
        if has_not is not None:
            self._selector += f" >> internal:has-not={json.dumps(has_not._selector, ensure_ascii=False)}"
        if visible is not None:
            self._selector += f" >> visible={'true' if visible else 'false'}"

    def __repr__(self):
        return f"<Locator selector={self._selector!r}>"

    # --- building
    def locator(self, selector_or_locator, has_text=None, has_not_text=None, has=None, has_not=None):
        if isinstance(selector_or_locator, Locator):
            sel = f"internal:chain={json.dumps(selector_or_locator._selector, ensure_ascii=False)}"
        else:
            sel = selector_or_locator
        return Locator(self._page, f"{self._selector} >> {sel}", has_text=has_text, has_not_text=has_not_text,
                       has=has, has_not=has_not)

    def get_by_role(self, role, **kwargs):
        return self.locator(get_by_role_selector(role, **kwargs))

    def get_by_text(self, text, exact=None):
        return self.locator(get_by_text_selector(text, exact=exact))

    def get_by_label(self, text, exact=None):
        return self.locator(get_by_label_selector(text, exact=exact))

    def get_by_placeholder(self, text, exact=None):
        return self.locator(get_by_placeholder_selector(text, exact=exact))

    def get_by_alt_text(self, text, exact=None):
        return self.locator(get_by_alt_text_selector(text, exact=exact))

    def get_by_title(self, text, exact=None):
        return self.locator(get_by_title_selector(text, exact=exact))

    def get_by_test_id(self, test_id):
        return self.locator(get_by_test_id_selector(test_id))

    def filter(self, has_text=None, has_not_text=None, has=None, has_not=None, visible=None):
        return Locator(self._page, self._selector, has_text=has_text, has_not_text=has_not_text, has=has,
                       has_not=has_not, visible=visible)

    def and_(self, locator):
        return Locator(self._page, f"{self._selector} >> internal:and={json.dumps(locator._selector, ensure_ascii=False)}")

    def or_(self, locator):
        return Locator(self._page, f"{self._selector} >> internal:or={json.dumps(locator._selector, ensure_ascii=False)}")

    @property
    def first(self):
        return Locator(self._page, f"{self._selector} >> nth=0")

    @property
    def last(self):
        return Locator(self._page, f"{self._selector} >> nth=-1")

    def nth(self, index):
        return Locator(self._page, f"{self._selector} >> nth={index}")

    @property
    def page(self):
        return self._page

    # --- reading
    def count(self):
        return _call("count", selector=self._selector)

    def all(self):
        return [self.nth(i) for i in range(self.count())]

    def _read(self, what, arg=None, timeout=None, wait=True):
        return _call("read", selector=self._selector, what=what, arg=arg,
                     timeout=self._t(timeout), wait=wait)

    def _t(self, timeout):
        return timeout if timeout is not None else self._page._timeout

    def inner_text(self, timeout=None):
        return self._read("inner_text", timeout=timeout)

    def text_content(self, timeout=None):
        return self._read("text_content", timeout=timeout)

    def inner_html(self, timeout=None):
        return self._read("inner_html", timeout=timeout)

    def input_value(self, timeout=None):
        return self._read("input_value", timeout=timeout)

    def get_attribute(self, name, timeout=None):
        return self._read("get_attribute", arg=name, timeout=timeout)

    def all_inner_texts(self):
        return _call("read_all", selector=self._selector, what="inner_text")

    def all_text_contents(self):
        return _call("read_all", selector=self._selector, what="text_content")

    def is_visible(self, timeout=None):
        return self._read("is_visible", wait=False)

    def is_hidden(self, timeout=None):
        return not self._read("is_visible", wait=False)

    def is_enabled(self, timeout=None):
        return self._read("is_enabled", timeout=timeout)

    def is_disabled(self, timeout=None):
        return not self._read("is_enabled", timeout=timeout)

    def is_checked(self, timeout=None):
        return self._read("is_checked", timeout=timeout)

    def is_editable(self, timeout=None):
        return self._read("is_editable", timeout=timeout)

    # --- acting
    def _act(self, kind, desc, arg=None, timeout=None, force=None):
        return _call("action", selector=self._selector, kind=kind, arg=arg, timeout=self._t(timeout),
                     force=bool(force), desc=desc)

    def click(self, timeout=None, force=None, **kwargs):
        self._reject(kwargs, "click", allowed=("no_wait_after", "trial"))
        self._act("click", "click()", timeout=timeout, force=force)

    def dblclick(self, timeout=None, force=None, **kwargs):
        self._reject(kwargs, "dblclick", allowed=("no_wait_after", "trial"))
        self._act("dblclick", "dblclick()", timeout=timeout, force=force)

    def hover(self, timeout=None, force=None, **kwargs):
        self._reject(kwargs, "hover", allowed=("no_wait_after", "trial"))
        self._act("hover", "hover()", timeout=timeout, force=force)

    def focus(self, timeout=None):
        self._act("focus", "focus()", timeout=timeout)

    def fill(self, value, timeout=None, force=None, no_wait_after=None):
        if not isinstance(value, str):
            raise Error(f"value: expected string, got {type(value).__name__}")
        self._act("fill", f"fill({_args(value)})", arg=value, timeout=timeout, force=force)

    def clear(self, timeout=None, force=None, no_wait_after=None):
        self._act("fill", "clear()", arg="", timeout=timeout, force=force)

    def check(self, timeout=None, force=None, **kwargs):
        self._reject(kwargs, "check", allowed=("no_wait_after", "trial", "position"))
        self._act("check", "check()", timeout=timeout, force=force)

    def uncheck(self, timeout=None, force=None, **kwargs):
        self._reject(kwargs, "uncheck", allowed=("no_wait_after", "trial", "position"))
        self._act("uncheck", "uncheck()", timeout=timeout, force=force)

    def set_checked(self, checked, timeout=None, force=None, **kwargs):
        (self.check if checked else self.uncheck)(timeout=timeout, force=force)

    def select_option(self, value=None, index=None, label=None, element=None, timeout=None, force=None,
                      no_wait_after=None):
        if element is not None:
            raise _unsupported("locator.select_option", "element")
        options = []
        for v in _to_list(value):
            options.append({"valueOrLabel": v})
        for i in _to_list(index):
            options.append({"index": i})
        for lab in _to_list(label):
            options.append({"label": lab})
        desc = f"select_option({_args(value, index=index, label=label)})"
        return self._act("select_option", desc, arg=options, timeout=timeout, force=force)

    def press(self, key, delay=None, timeout=None, no_wait_after=None):
        self._act("press", f"press({_args(key)})", arg=key, timeout=timeout)

    def press_sequentially(self, text, delay=None, timeout=None, no_wait_after=None):
        self._act("type", f"press_sequentially({_args(text)})", arg=text, timeout=timeout)

    def type(self, text, delay=None, timeout=None, no_wait_after=None):
        self._act("type", f"type({_args(text)})", arg=text, timeout=timeout)

    def wait_for(self, state=None, timeout=None):
        state = state or "visible"
        expression = {"visible": "to.be.visible", "hidden": "to.be.hidden", "attached": "to.be.attached",
                      "detached": "to.be.detached"}.get(state)
        if expression is None:
            raise Error(f"state: expected one of (attached|detached|visible|hidden)")
        result = _call("expect", selector=self._selector, options={"expression": expression, "isNot": False},
                       timeout=self._t(timeout), desc=f"wait_for({_args(state=state if state != 'visible' else None)})",
                       kind="wait")
        if not result["matches"]:
            raise TimeoutError(
                f"Locator.wait_for: Timeout {_fmt(self._t(timeout))}ms exceeded.\nCall log:\n"
                f"  - waiting for {result.get('locator', self._selector)} to be {state}"
            )

    @staticmethod
    def _reject(kwargs, method, allowed=()):
        for key in kwargs:
            if key not in allowed:
                raise Error(f"locator.{method}({key}=...) isn't available in the browser runner yet. "
                            "Run this test locally with pytest.")

    def __getattr__(self, name):
        if name.startswith("_"):
            raise AttributeError(name)
        raise _unsupported("locator", name)


def _to_list(value):
    if value is None:
        return []
    if isinstance(value, (list, tuple)):
        return list(value)
    return [value]


# --- expect()


class _Assertions:
    def __init__(self, target, timeout=None, is_not=False, message=None):
        self._target = target
        self._timeout = timeout
        self._is_not = is_not
        self._message = message

    def _selector(self):
        return None if isinstance(self._target, Page) else self._target._selector

    def _subject(self):
        return "page" if isinstance(self._target, Page) else None

    def _expect(self, expression, options, expected, message, call):
        options = dict(options)
        options["expression"] = expression
        options["isNot"] = self._is_not
        timeout = options.pop("timeout", None)
        if timeout is None:
            timeout = self._timeout if self._timeout is not None else EXPECT_TIMEOUT
        if options.get("useInnerText") is None:
            options.pop("useInnerText", None)
        if self._is_not:
            message = message.replace("expected to", "expected not to")
            call = call.replace("to_", "not_to_", 1)
        result = _call("expect", selector=self._selector(), options=options, timeout=timeout,
                       desc=call, kind="expect")
        if result["matches"] == self._is_not:
            received = result.get("received")
            actual = received if received is not None else "<element(s) not found>"
            if isinstance(actual, list):
                actual = "[" + ", ".join(_fmt(a) if isinstance(a, str) else str(a) for a in actual) + "]"
            if self._message:
                out = self._message + (f"\nExpected value: '{expected}'" if expected is not None else "")
            else:
                out = f"{message} '{_plain(expected)}'" if expected is not None else message
            log = "\n".join("  - " + line for line in result.get("log", []))
            raise AssertionError(f"{out}\nActual value: {actual}\nCall log:\n{log}")

    def __getattr__(self, name):
        if name.startswith("_"):
            raise AttributeError(name)
        raise _unsupported("expect(...)", name)


def _plain(value):
    if isinstance(value, Pattern):
        return value.pattern
    if isinstance(value, (list, tuple)):
        return "[" + ", ".join(repr(_plain(v)) for v in value) + "]"
    return value


class PageAssertions(_Assertions):
    @property
    def _not(self):
        return PageAssertions(self._target, self._timeout, not self._is_not, self._message)

    def to_have_title(self, title_or_reg_exp, timeout=None):
        self._expect("to.have.title", {"expectedText": to_expected_text_values([title_or_reg_exp], normalize_white_space=True),
                                       "timeout": timeout},
                     title_or_reg_exp, "Page title expected to be", f"to_have_title({_args(title_or_reg_exp)})")

    def not_to_have_title(self, title_or_reg_exp, timeout=None):
        self._not.to_have_title(title_or_reg_exp, timeout)

    def to_have_url(self, url_or_reg_exp, timeout=None, ignore_case=None):
        expected = urljoin(BASE_URL, url_or_reg_exp) if isinstance(url_or_reg_exp, str) else url_or_reg_exp
        self._expect("to.have.url", {"expectedText": to_expected_text_values([expected], ignore_case=ignore_case),
                                     "timeout": timeout},
                     expected, "Page URL expected to be", f"to_have_url({_args(url_or_reg_exp)})")

    def not_to_have_url(self, url_or_reg_exp, timeout=None, ignore_case=None):
        self._not.to_have_url(url_or_reg_exp, timeout, ignore_case)


def _is_list(value):
    return isinstance(value, (list, tuple))


class LocatorAssertions(_Assertions):
    @property
    def _not(self):
        return LocatorAssertions(self._target, self._timeout, not self._is_not, self._message)

    def to_have_text(self, expected, use_inner_text=None, timeout=None, ignore_case=None):
        if _is_list(expected):
            values = to_expected_text_values(expected, normalize_white_space=True, ignore_case=ignore_case)
            expression = "to.have.text.array"
        else:
            values = to_expected_text_values([expected], normalize_white_space=True, ignore_case=ignore_case)
            expression = "to.have.text"
        self._expect(expression, {"expectedText": values, "useInnerText": use_inner_text, "timeout": timeout},
                     expected, "Locator expected to have text", f"to_have_text({_args(expected)})")

    def to_contain_text(self, expected, use_inner_text=None, timeout=None, ignore_case=None):
        if _is_list(expected):
            values = to_expected_text_values(expected, match_substring=True, normalize_white_space=True,
                                             ignore_case=ignore_case)
            expression = "to.contain.text.array"
        else:
            values = to_expected_text_values([expected], match_substring=True, normalize_white_space=True,
                                             ignore_case=ignore_case)
            expression = "to.have.text"
        self._expect(expression, {"expectedText": values, "useInnerText": use_inner_text, "timeout": timeout},
                     expected, "Locator expected to contain text", f"to_contain_text({_args(expected)})")

    def to_have_count(self, count, timeout=None):
        self._expect("to.have.count", {"expectedNumber": count, "timeout": timeout}, count,
                     "Locator expected to have count", f"to_have_count({_args(count)})")

    def to_have_attribute(self, name, value=None, ignore_case=None, timeout=None):
        if value is None:
            self._expect("to.have.attribute", {"expressionArg": name, "timeout": timeout}, None,
                         "Locator expected to have attribute", f"to_have_attribute({_args(name)})")
            return
        self._expect("to.have.attribute.value",
                     {"expressionArg": name, "expectedText": to_expected_text_values([value], ignore_case=ignore_case),
                      "timeout": timeout},
                     value, "Locator expected to have attribute", f"to_have_attribute({_args(name, value)})")

    def to_have_value(self, value, timeout=None):
        self._expect("to.have.value", {"expectedText": to_expected_text_values([value]), "timeout": timeout}, value,
                     "Locator expected to have Value", f"to_have_value({_args(value)})")

    def to_have_values(self, values, timeout=None):
        self._expect("to.have.values", {"expectedText": to_expected_text_values(values), "timeout": timeout}, values,
                     "Locator expected to have Values", f"to_have_values({_args(values)})")

    def to_have_id(self, id, timeout=None):  # noqa: A002 - Playwright's parameter name
        self._expect("to.have.id", {"expectedText": to_expected_text_values([id]), "timeout": timeout}, id,
                     "Locator expected to have ID", f"to_have_id({_args(id)})")

    def to_have_class(self, expected, timeout=None):
        expression = "to.have.class.array" if _is_list(expected) else "to.have.class"
        values = to_expected_text_values(expected if _is_list(expected) else [expected])
        self._expect(expression, {"expectedText": values, "timeout": timeout}, expected,
                     "Locator expected to have class", f"to_have_class({_args(expected)})")

    def to_contain_class(self, expected, timeout=None):
        expression = "to.contain.class.array" if _is_list(expected) else "to.contain.class"
        values = to_expected_text_values(expected if _is_list(expected) else [expected])
        self._expect(expression, {"expectedText": values, "timeout": timeout}, expected,
                     "Locator expected to contain class", f"to_contain_class({_args(expected)})")

    def to_have_css(self, name, value, timeout=None, pseudo=None):
        self._expect("to.have.css", {"expressionArg": name, "expectedText": to_expected_text_values([value]),
                                     "timeout": timeout, "pseudo": pseudo},
                     value, "Locator expected to have CSS", f"to_have_css({_args(name, value)})")

    def to_have_accessible_name(self, name, ignore_case=None, timeout=None):
        self._expect("to.have.accessible.name",
                     {"expectedText": to_expected_text_values([name], ignore_case=ignore_case), "timeout": timeout},
                     name, "Locator expected to have accessible name", f"to_have_accessible_name({_args(name)})")

    def to_have_accessible_description(self, description, ignore_case=None, timeout=None):
        self._expect("to.have.accessible.description",
                     {"expectedText": to_expected_text_values([description], ignore_case=ignore_case),
                      "timeout": timeout},
                     description, "Locator expected to have accessible description",
                     f"to_have_accessible_description({_args(description)})")

    def to_have_role(self, role, timeout=None):
        self._expect("to.have.role", {"expectedText": to_expected_text_values([role]), "timeout": timeout}, role,
                     "Locator expected to have accessible role", f"to_have_role({_args(role)})")

    def to_be_visible(self, visible=None, timeout=None):
        visible = True if visible is None else visible
        self._expect("to.be.visible" if visible else "to.be.hidden", {"timeout": timeout}, None,
                     f"Locator expected to be {'visible' if visible else 'hidden'}", "to_be_visible()")

    def to_be_hidden(self, timeout=None):
        self._expect("to.be.hidden", {"timeout": timeout}, None, "Locator expected to be hidden",
                     f"to_be_hidden({_args(timeout=timeout)})")

    def to_be_enabled(self, enabled=None, timeout=None):
        enabled = True if enabled is None else enabled
        self._expect("to.be.enabled" if enabled else "to.be.disabled", {"timeout": timeout}, None,
                     f"Locator expected to be {'enabled' if enabled else 'disabled'}", "to_be_enabled()")

    def to_be_disabled(self, timeout=None):
        self._expect("to.be.disabled", {"timeout": timeout}, None, "Locator expected to be disabled",
                     "to_be_disabled()")

    def to_be_editable(self, editable=None, timeout=None):
        editable = True if editable is None else editable
        self._expect("to.be.editable" if editable else "to.be.readonly", {"timeout": timeout}, None,
                     f"Locator expected to be {'editable' if editable else 'readonly'}", "to_be_editable()")

    def to_be_checked(self, timeout=None, checked=None, indeterminate=None):
        expected_value = {}
        if indeterminate is not None:
            expected_value["indeterminate"] = indeterminate
        if checked is not None:
            expected_value["checked"] = checked
        state = "indeterminate" if indeterminate else ("unchecked" if checked is False else "checked")
        self._expect("to.be.checked", {"timeout": timeout, "expectedValue": expected_value}, None,
                     f"Locator expected to be {state}", "to_be_checked()")

    def to_be_attached(self, attached=None, timeout=None):
        attached = True if attached is None else attached
        self._expect("to.be.attached" if attached else "to.be.detached", {"timeout": timeout}, None,
                     f"Locator expected to be {'attached' if attached else 'detached'}", "to_be_attached()")

    def to_be_empty(self, timeout=None):
        self._expect("to.be.empty", {"timeout": timeout}, None, "Locator expected to be empty", "to_be_empty()")

    def to_be_focused(self, timeout=None):
        self._expect("to.be.focused", {"timeout": timeout}, None, "Locator expected to be focused",
                     "to_be_focused()")

    def to_be_in_viewport(self, ratio=None, timeout=None):
        self._expect("to.be.in.viewport", {"timeout": timeout, "expectedNumber": ratio}, None,
                     "Locator expected to be in viewport", "to_be_in_viewport()")


def _make_not(name):
    positive = name[len("not_"):]

    def method(self, *args, **kwargs):
        return getattr(self._not, positive)(*args, **kwargs)

    method.__name__ = name
    return method


for _cls in (LocatorAssertions,):
    for _name in [n for n in vars(_cls) if n.startswith("to_")]:
        setattr(_cls, "not_" + _name, _make_not("not_" + _name))


class _APIResponseAssertions(_Assertions):
    def to_be_ok(self):
        if not self._target.ok:
            raise AssertionError(f"Response status expected to be within [200..299] range, was '{self._target.status}'")

    def not_to_be_ok(self):
        if self._target.ok:
            raise AssertionError(f"Response status expected not to be within [200..299] range, was '{self._target.status}'")


class _Expect:
    def __call__(self, actual, message=None):
        if isinstance(actual, Page):
            return PageAssertions(actual, None, False, message)
        if isinstance(actual, Locator):
            return LocatorAssertions(actual, None, False, message)
        if isinstance(actual, _Response):
            return _APIResponseAssertions(actual, None, False, message)
        raise ValueError(f"Unsupported type: {type(actual)}")

    def set_options(self, timeout=None):
        global EXPECT_TIMEOUT
        if timeout is not None:
            EXPECT_TIMEOUT = timeout


expect = _Expect()


def __getattr__(name):
    # `from playwright.sync_api import sync_playwright` and friends: explain instead of a bare ImportError.
    if name.startswith("__"):
        raise AttributeError(name)
    raise ImportError(
        f"`{name}` isn't available in the browser runner. Tests here get a ready `page`, the way "
        "pytest-playwright gives you one: write `def test_something(page: Page):`."
    )
