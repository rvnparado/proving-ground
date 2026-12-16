"""Runs a learner's test code the way pytest would: every `test*` function, each with a fresh page.

`run(code)` returns a JSON string: {"tests": [...], "syntax": {...}?, "error": {...}?, "stopped": bool}.
"""

import builtins
import inspect
import io
import json
import sys
import traceback

from playwright import sync_api
from playwright.sync_api import Page, Stopped as _Stopped, _call

# Stop interrupts pure-Python loops with KeyboardInterrupt (Pyodide's interrupt buffer).
Stopped = (_Stopped, KeyboardInterrupt)

FILENAME = sync_api.FILENAME


def _exercise_line(tb):
    line = None
    for frame, lineno in traceback.walk_tb(tb):
        if frame.f_code.co_filename == FILENAME:
            line = lineno
    return line


def _source_line(code, line):
    lines = code.split("\n")
    if line and 0 < line <= len(lines):
        return lines[line - 1].strip()
    return ""


def _failure(code, exc):
    line = _exercise_line(exc.__traceback__)
    if isinstance(exc, AssertionError):
        message = str(exc)
        if not message:
            message = f"assert failed: {_source_line(code, line)}"
        return "failed", message, line
    if isinstance(exc, sync_api.Error):
        return "failed", f"{exc.name}: {exc.message}", line
    return "error", f"{type(exc).__name__}: {exc}", line


def _setup_modules():
    # Each run starts from a clean module state: no `expect.set_options` left over from an earlier run.
    sync_api.EXPECT_TIMEOUT = 5000.0


def run(code, base_url):
    sync_api.BASE_URL = base_url
    _setup_modules()
    result = {"tests": [], "stopped": False}
    try:
        compiled = compile(code, FILENAME, "exec")
    except SyntaxError as exc:
        result["syntax"] = {
            "kind": type(exc).__name__,
            "msg": exc.msg,
            "line": exc.lineno,
            "offset": exc.offset,
            "text": (exc.text or "").rstrip("\n"),
        }
        return json.dumps(result)

    namespace = {"__name__": "exercise", "__builtins__": builtins}
    out = io.StringIO()
    old_stdout = sys.stdout
    sys.stdout = out
    try:
        exec(compiled, namespace)
    except Stopped:
        result["stopped"] = True
        return json.dumps(result)
    except BaseException as exc:  # noqa: BLE001 - every error is reported to the learner
        status, message, line = _failure(code, exc)
        result["error"] = {"message": message, "line": line}
        return json.dumps(result)
    finally:
        sys.stdout = old_stdout

    tests = [
        (name, fn)
        for name, fn in namespace.items()
        if name.startswith("test")
        and inspect.isfunction(fn)
        and fn.__code__.co_filename == FILENAME
    ]
    for name, fn in tests:
        line = fn.__code__.co_firstlineno
        params = [p for p in inspect.signature(fn).parameters]
        missing = [p for p in params if p != "page"]
        if missing:
            _call("test_start", name=name, line=line)
            message = (
                f"fixture '{missing[0]}' not found. The browser runner gives tests a `page` only; "
                "run this test locally with pytest to use other fixtures."
            )
            result["tests"].append({"name": name, "status": "error", "message": message, "line": line})
            _call("test_end", name=name, status="error", message=message, line=line)
            continue
        try:
            _call("test_start", name=name, line=line)
        except Stopped:
            result["stopped"] = True
            break
        out = io.StringIO()
        sys.stdout = out
        status, message, fail_line = "passed", None, None
        try:
            fn(**({"page": Page()} if params else {}))
        except Stopped:
            result["stopped"] = True
            sys.stdout = old_stdout
            result["tests"].append({"name": name, "status": "stopped", "line": line, "output": out.getvalue()})
            break
        except BaseException as exc:  # noqa: BLE001
            status, message, fail_line = _failure(code, exc)
        finally:
            sys.stdout = old_stdout
        entry = {"name": name, "status": status, "line": fail_line or line, "output": out.getvalue()}
        if message:
            entry["message"] = message
        result["tests"].append(entry)
        try:
            _call("test_end", name=name, status=status, message=message, line=fail_line or line)
        except Stopped:
            result["stopped"] = True
            break
    return json.dumps(result)
