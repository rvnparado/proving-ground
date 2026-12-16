"""A small stand-in for pytest in the browser runner.

Markers (`pytestmark = pytest.mark.module01`, `@pytest.mark.slow`) are accepted and do nothing.
Anything else explains that it needs real pytest.
"""


class _Mark:
    def __call__(self, *args, **kwargs):
        if len(args) == 1 and callable(args[0]) and not kwargs:
            return args[0]
        return _Mark()

    def __getattr__(self, name):
        if name.startswith("__"):
            raise AttributeError(name)
        if name in ("parametrize", "usefixtures", "skip", "skipif", "xfail"):
            raise RuntimeError(
                f"pytest.mark.{name} isn't available in the browser runner. Run this test locally with pytest."
            )
        return _Mark()


mark = _Mark()


def fixture(*args, **kwargs):
    raise RuntimeError("Fixtures aren't available in the browser runner. Tests here get `page` only.")


def __getattr__(name):
    if name.startswith("__"):
        raise AttributeError(name)
    raise AttributeError(f"pytest.{name} isn't available in the browser runner. Run this test locally with pytest.")
