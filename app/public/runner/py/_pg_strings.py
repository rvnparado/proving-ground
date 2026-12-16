# Selector and expected-value helpers, ported from Playwright for Python 1.65
# (playwright/_impl/isomorphic/string_utils.py, locator_utils.py and assertions.py).
# Copyright (c) Microsoft Corporation. Licensed under the Apache License, Version 2.0.
# Changes: trimmed to what the Proving Ground browser runner uses; no typing imports.

import json
import math
import re


class Error(Exception):
    """playwright.sync_api.Error"""

    def __init__(self, message):
        super().__init__(message)
        self.message = message
        self.name = "Error"


class TimeoutError(Error):  # noqa: A001 - same name as Playwright's
    def __init__(self, message):
        super().__init__(message)
        self.name = "TimeoutError"


Pattern = re.Pattern


def escape_regex_flags(pattern):
    flags = ""
    if (pattern.flags & int(re.IGNORECASE)) != 0:
        flags += "i"
    if (pattern.flags & int(re.DOTALL)) != 0:
        flags += "s"
    if (pattern.flags & int(re.MULTILINE)) != 0:
        flags += "m"
    if pattern.flags & ~(int(re.MULTILINE) | int(re.IGNORECASE) | int(re.DOTALL) | int(re.UNICODE)) != 0:
        raise Error("Unexpected re.Pattern flag, only MULTILINE, IGNORECASE and DOTALL are supported.")
    return flags


def _js_regex_source(source):
    # Python named groups (?P<name>...) and (?P=name) are spelled differently in JavaScript.
    return source.replace("(?P<", "(?<").replace("(?P=", "\\k<").replace("\\Z", "$")


def escape_regex_for_selector(text):
    return (
        "/"
        + re.sub(r'(^|[^\\])(\\\\)*(["\'`])', r"\1\2\\\3", _js_regex_source(text.pattern)).replace(">>", "\\>\\>")
        + "/"
        + escape_regex_flags(text)
    )


def escape_for_text_selector(text, exact):
    if isinstance(text, Pattern):
        return escape_regex_for_selector(text)
    return json.dumps(text, ensure_ascii=False) + ("s" if exact else "i")


def escape_for_attribute_selector(value, exact):
    if isinstance(value, Pattern):
        return escape_regex_for_selector(value)
    return '"' + value.replace("\\", "\\\\").replace('"', '\\"') + '"' + ("s" if exact else "i")


def js_string(value):
    if isinstance(value, bool):
        return "true" if value else "false"
    if value is None:
        return "null"
    if isinstance(value, float):
        if math.isnan(value):
            return "NaN"
        if math.isinf(value):
            return "Infinity" if value > 0 else "-Infinity"
        if value.is_integer() and abs(value) < 1e21:
            return str(int(value))
    return str(value)


def get_by_test_id_selector(test_id):
    return f"internal:testid=[data-testid={escape_for_attribute_selector(test_id, True)}]"


def _get_by_attribute_text_selector(attr_name, text, exact=None):
    return f"internal:attr=[{attr_name}={escape_for_attribute_selector(text, exact=bool(exact))}]"


def get_by_label_selector(text, exact=None):
    return "internal:label=" + escape_for_text_selector(text, exact=bool(exact))


def get_by_alt_text_selector(text, exact=None):
    return _get_by_attribute_text_selector("alt", text, exact=exact)


def get_by_title_selector(text, exact=None):
    return _get_by_attribute_text_selector("title", text, exact=exact)


def get_by_placeholder_selector(text, exact=None):
    return _get_by_attribute_text_selector("placeholder", text, exact=exact)


def get_by_text_selector(text, exact=None):
    return "internal:text=" + escape_for_text_selector(text, exact=bool(exact))


def get_by_role_selector(
    role,
    checked=None,
    disabled=None,
    expanded=None,
    include_hidden=None,
    level=None,
    name=None,
    pressed=None,
    selected=None,
    exact=None,
    description=None,
):
    props = []
    if checked is not None:
        props.append(("checked", js_string(checked)))
    if disabled is not None:
        props.append(("disabled", js_string(disabled)))
    if selected is not None:
        props.append(("selected", js_string(selected)))
    if expanded is not None:
        props.append(("expanded", js_string(expanded)))
    if include_hidden is not None:
        props.append(("include-hidden", js_string(include_hidden)))
    if level is not None:
        props.append(("level", js_string(level)))
    if name is not None:
        props.append(("name", escape_for_attribute_selector(name, exact=bool(exact))))
    if description is not None:
        props.append(("description", escape_for_attribute_selector(description, exact=bool(exact))))
    if pressed is not None:
        props.append(("pressed", js_string(pressed)))
    return f"internal:role={role}" + "".join(f"[{k}={v}]" for k, v in props)


def expected_regex(pattern, match_substring, normalize_white_space, ignore_case=None):
    expected = {
        "regexSource": _js_regex_source(pattern.pattern),
        "regexFlags": escape_regex_flags(pattern),
        "matchSubstring": match_substring,
        "normalizeWhiteSpace": normalize_white_space,
    }
    if ignore_case is not None:
        expected["ignoreCase"] = ignore_case
    return expected


def to_expected_text_values(items, match_substring=False, normalize_white_space=False, ignore_case=None):
    out = []
    if not isinstance(items, (list, tuple)):
        raise Error("Expected a list or tuple of strings or patterns")
    for item in items:
        if isinstance(item, str):
            o = {"string": item, "matchSubstring": match_substring, "normalizeWhiteSpace": normalize_white_space}
            if ignore_case is not None:
                o["ignoreCase"] = ignore_case
            out.append(o)
        elif isinstance(item, Pattern):
            out.append(expected_regex(item, match_substring, normalize_white_space, ignore_case))
        else:
            raise Error("value must be a string or regular expression")
    return out
