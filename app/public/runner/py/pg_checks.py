"""Submit's checks: read the learner's code (with Python's own `ast`, so formatting doesn't matter)
and report what an exercise needs, with the reason and the hint tier to open.

check(code, exercise_json) -> JSON list of findings:
{"id", "severity": "must"|"tip", "message", "why", "tier", "line"}.
Exercise checks come from curriculum/module-NN/checks.md; general checks apply to every exercise.
"""

import ast
import json

TEXT_MATCHERS = {
    "to_have_text", "to_contain_text", "to_have_title", "to_have_url", "to_have_value",
    "to_have_attribute", "to_have_accessible_name", "to_have_values",
}
NOT_TEXT_MATCHERS = {"not_to_have_text", "not_to_contain_text"}
STATE_READS = {"inner_text", "text_content", "is_visible", "is_hidden", "is_enabled", "is_checked", "input_value"}


def _name(func):
    if isinstance(func, ast.Attribute):
        return func.attr
    if isinstance(func, ast.Name):
        return func.id
    return None


def _chain_has_expect(node):
    """True when a call like expect(x).to_have_text(...) has expect(...) as its receiver."""
    func = node.func
    while isinstance(func, ast.Attribute):
        value = func.value
        if isinstance(value, ast.Call) and _name(value.func) == "expect":
            return True
        func = value.func if isinstance(value, ast.Call) else value
        if not isinstance(func, (ast.Attribute, ast.Call)):
            break
    return False


def _literal(node):
    try:
        return ast.literal_eval(node)
    except Exception:  # noqa: BLE001 - not a literal
        pass
    # re.compile("...") counts as its pattern text.
    if isinstance(node, ast.Call) and _name(node.func) == "compile" and node.args:
        try:
            return ast.literal_eval(node.args[0])
        except Exception:  # noqa: BLE001
            return None
    return None


def _texts(value):
    if isinstance(value, (list, tuple)):
        out = []
        for v in value:
            out.extend(_texts(v))
        return out
    if isinstance(value, (str, int, float)):
        return [str(value)]
    return []


class _Code:
    def __init__(self, tree):
        self.tree = tree
        self.calls = [n for n in ast.walk(tree) if isinstance(n, ast.Call)]
        self.strings = [n for n in ast.walk(tree) if isinstance(n, ast.Constant) and isinstance(n.value, str)]
        self.functions = {n.name: n for n in ast.walk(tree) if isinstance(n, ast.FunctionDef)}

    def expects(self):
        return [c for c in self.calls if _name(c.func) and _name(c.func).startswith(("to_", "not_to_")) and _chain_has_expect(c)]

    def calls_named(self, names):
        return [c for c in self.calls if _name(c.func) in names]

    def reachable_calls(self, fn):
        """Calls in a function and in the helper functions it calls (one file, any depth)."""
        seen, todo, out = set(), [fn], []
        while todo:
            f = todo.pop()
            if f.name in seen:
                continue
            seen.add(f.name)
            for n in ast.walk(f):
                if isinstance(n, ast.Call):
                    out.append(n)
                    callee = self.functions.get(_name(n.func) or "")
                    if callee is not None and isinstance(n.func, ast.Name):
                        todo.append(callee)
        return out


def _line(node):
    return getattr(node, "lineno", None)


def _run_check(code, check):
    kind, args = check["kind"], check["args"]
    if kind == "uses-text":
        hit = next((s for s in code.strings if any(a in s.value for a in args)), None)
        return hit is not None, None
    if kind == "calls":
        names = set(args[0].split("/"))
        for c in code.calls_named(names):
            if len(args) == 1:
                return True, None
            if c.args and _literal(c.args[0]) == args[1]:
                return True, None
        return False, None
    if kind == "asserts":
        names = set(args[0].split("/"))
        return any(_name(c.func) in names for c in code.expects()), None
    if kind == "asserts-text":
        for c in code.expects():
            if _name(c.func) in TEXT_MATCHERS and c.args:
                texts = _texts(_literal(c.args[-1] if _name(c.func) == "to_have_attribute" else c.args[0]))
                if any(str(a) in t for a in args for t in texts):
                    return True, None
        return False, None
    if kind == "asserts-count":
        for c in code.expects():
            if _name(c.func) == "to_have_count" and c.args and _literal(c.args[0]) == args[0]:
                return True, None
        return False, None
    if kind == "asserts-not-text":
        for c in code.expects():
            if _name(c.func) in NOT_TEXT_MATCHERS and c.args:
                if any(str(args[0]) in t for t in _texts(_literal(c.args[0]))):
                    return True, None
        return False, None
    if kind == "within":
        context, inner = args
        for node in ast.walk(code.tree):
            if isinstance(node, ast.With):
                if any(isinstance(item.context_expr, ast.Call) and _name(item.context_expr.func) == context for item in node.items):
                    if any(isinstance(n, ast.Call) and _name(n.func) == inner for s in node.body for n in ast.walk(s)):
                        return True, None
        return False, None
    if kind == "forbids":
        names = set(args[0].split("/"))
        hit = next(iter(code.calls_named(names)), None)
        return hit is None, _line(hit) if hit else None
    if kind == "uses-attr":
        names = set(args[0].split("/"))
        return any(isinstance(n, ast.Attribute) and n.attr in names for n in ast.walk(code.tree)), None
    raise ValueError(f"unknown check kind {kind}")


def _general(code, exercise):
    findings = []
    tests = {name: fn for name, fn in code.functions.items() if name.startswith("test")}
    if not tests:
        findings.append({
            "id": "general.no-test", "severity": "must", "tier": "nudge", "line": None,
            "message": f"Write a test function: def {exercise['test']}(page: Page):",
            "why": "pytest only runs functions whose names start with test.",
        })
        return findings
    if exercise["test"] not in tests:
        findings.append({
            "id": "general.wrong-name", "severity": "must", "tier": "nudge", "line": None,
            "message": f"This exercise asks for a test named {exercise['test']}.",
            "why": "A clear, agreed name is how the team finds the test for a ticket.",
        })
    for name, fn in tests.items():
        calls = code.reachable_calls(fn)
        if not any(_name(c.func) == "expect" for c in calls):
            findings.append({
                "id": "general.no-expect", "severity": "must", "tier": "tool", "line": fn.lineno,
                "message": f"{name} has no expect(...) check.",
                "why": "A test without a check passes even when the page is wrong: it only proves nothing crashed.",
            })
    for c in code.calls:
        n = _name(c.func)
        is_time_sleep = n == "sleep" and isinstance(c.func, ast.Attribute) and _name(c.func.value) == "time"
        if n == "wait_for_timeout" or is_time_sleep:
            findings.append({
                "id": "general.sleep", "severity": "must", "tier": "tool", "line": _line(c),
                "message": f"Line {_line(c)} waits for a fixed time ({'time.sleep' if is_time_sleep else 'wait_for_timeout'}).",
                "why": "A fixed wait is too short on a slow day and wastes time on a fast one. expect() waits exactly as long as needed.",
            })
            break
    for c in code.calls:
        if _name(c.func) in ("locator", "click", "fill") and c.args:
            value = _literal(c.args[0])
            if isinstance(value, str) and value.lstrip().startswith(("#", ".", "//", "xpath=", "css=")):
                findings.append({
                    "id": "general.css-locator", "severity": "tip", "tier": "tool", "line": _line(c),
                    "message": f"Line {_line(c)} finds an element by CSS or XPath ({value!r}).",
                    "why": "Ids and classes change when developers rework a page. A label or role is what users see, so get_by_label or get_by_role survives redesigns.",
                })
                break
    for node in ast.walk(code.tree):
        if isinstance(node, ast.Assert):
            reads = [n for n in ast.walk(node.test)
                     if (isinstance(n, ast.Attribute) and n.attr == "url")
                     or (isinstance(n, ast.Call) and _name(n.func) in STATE_READS)]
            if reads:
                findings.append({
                    "id": "general.plain-assert", "severity": "tip", "tier": "tool", "line": node.lineno,
                    "message": f"Line {node.lineno} checks the page with a plain assert.",
                    "why": "assert reads the page once, maybe before it has updated. expect(...) retries until it passes or times out.",
                })
                break
    return findings


def check(code_text, exercise_json):
    exercise = json.loads(exercise_json)
    try:
        tree = ast.parse(code_text)
    except SyntaxError:
        return json.dumps([])  # Run reports Python errors in plain words
    code = _Code(tree)
    findings = _general(code, exercise)
    for i, check_ in enumerate(exercise.get("checks", [])):
        ok, line = _run_check(code, check_)
        if not ok:
            findings.append({
                "id": f"exercise.{i + 1}",
                "severity": check_["severity"],
                "message": check_["message"],
                "why": check_["why"],
                "tier": check_["tier"],
                "line": line,
            })
    return json.dumps(findings)
