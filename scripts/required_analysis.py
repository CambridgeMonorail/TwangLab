"""Run analysis discovery in CI without accepting missing suites or skips."""
from pathlib import Path
import sys
import unittest


def test_modules(suite):
    for test in suite:
        if isinstance(test, unittest.TestSuite):
            yield from test_modules(test)
        else:
            yield type(test).__module__


if __name__ == "__main__":
    suite = unittest.defaultTestLoader.discover(str(Path(__file__).resolve().parent))
    required = {"test_recognition_edits", "test_sevenths", "test_thirds"}
    missing = required.difference(test_modules(suite))
    if missing:
        sys.exit(f"Missing required analysis tests in {sorted(missing)}")
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    if not result.wasSuccessful() or result.skipped:
        sys.exit("Required analysis checks must pass without skips.")
