import json
import os
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import detect_checks as dc  # noqa: E402


class DetectChecksTest(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.root = Path(self._tmp.name)

    def tearDown(self):
        self._tmp.cleanup()

    def write(self, name, text):
        (self.root / name).write_text(text, encoding="utf-8")

    def test_declaration_wins_over_manifests(self):
        self.write("CLAUDE.md", "# x\n<!-- verify: `make check` -->\n")
        self.write("package.json", json.dumps({"scripts": {"lint": "eslint .", "test": "jest"}}))
        checks, tests = dc.detect(self.root)
        self.assertEqual(checks, [("verify", "make check", "CLAUDE.md verify:")])
        self.assertEqual(tests, ("npm run test", "package.json"))

    def test_gstack_form_accepted(self):
        self.assertEqual(dc.declared_verify("<!-- gstack:verify: bun test -->"), "bun test")

    def test_empty_declaration_is_none(self):
        self.assertIsNone(dc.declared_verify("verify:   "))

    def test_health_stack_skips_tests_and_numbers_repeats(self):
        self.write("AGENTS.md", "## Health Stack\n- lint: ruff check .\n- test: pytest\n- lint: black --check .\n## Other\n- build: no\n")
        checks, _ = dc.detect(self.root)
        self.assertEqual(checks, [("lint", "ruff check .", "Health Stack"), ("lint-2", "black --check .", "Health Stack")])

    def test_package_json_with_pnpm(self):
        self.write("pnpm-lock.yaml", "")
        self.write("package.json", json.dumps({"scripts": {"typecheck": "tsc", "build": "vite build", "test": "vitest"}}))
        checks, tests = dc.detect(self.root)
        self.assertEqual([c[1] for c in checks], ["pnpm run typecheck", "pnpm run build"])
        self.assertEqual(tests[0], "pnpm run test")

    def test_npm_placeholder_test_script_ignored(self):
        self.write("package.json", json.dumps({"scripts": {"test": "echo \"Error: no test specified\" && exit 1"}}))
        self.assertIsNone(dc.test_command(self.root))

    def test_go_and_cargo(self):
        self.write("go.mod", "module x\n")
        checks, tests = dc.detect(self.root)
        self.assertEqual(checks[0], ("vet", "go vet ./...", "go.mod"))
        self.assertEqual(tests, ("go test ./...", "go.mod"))

    def test_nothing_declared(self):
        self.write("README.md", "hi")
        self.assertEqual(dc.detect(self.root), ([], None))
        self.assertEqual(dc.main(["x", str(self.root)]), 3)

    def test_malformed_package_json_declares_nothing(self):
        self.write("package.json", "{not json")
        self.assertEqual(dc.detect(self.root), ([], None))


if __name__ == "__main__":
    unittest.main()
