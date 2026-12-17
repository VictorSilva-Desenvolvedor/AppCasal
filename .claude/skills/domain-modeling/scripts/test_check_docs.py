import contextlib
import io
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import check_docs as cd  # noqa: E402


def write(root, rel, text):
    p = os.path.join(root, *rel.split("/"))
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as fh:
        fh.write(text)


def run(root, *extra):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        code = cd.run(["--root", root, *extra])
    return code, buf.getvalue()


class CheckDocsTest(unittest.TestCase):
    def test_clean_repo_passes(self):
        with tempfile.TemporaryDirectory() as r:
            write(r, "CONTEXT.md", "# Ordering\n\n**Order**:\nA request.\n")
            self.assertEqual(run(r)[0], 0)

    def test_over_budget_and_long_line(self):
        with tempfile.TemporaryDirectory() as r:
            write(r, "CONTEXT-MAP.md", ("word " * 70 + "\n") * 12)
            code, out = run(r)
            self.assertEqual(code, 1)
            self.assertIn("budget 800", out)
            self.assertIn("70 words", out)

    def test_tables_fences_and_adrs_exempt_from_line_rule(self):
        with tempfile.TemporaryDirectory() as r:
            long = "w " * 80
            write(r, "CONTEXT.md", f"| {long} |\n```\n{long}\n```\n")
            write(r, "docs/adr/0001-x.md", long + "\n")
            self.assertEqual(run(r)[0], 0)

    def test_deprecated_and_task_slug(self):
        with tempfile.TemporaryDirectory() as r:
            os.makedirs(os.path.join(r, "docs", "tasks", "charge-api"))
            write(r, "CONTEXT.md", "**X** [DEPRECATED]\nadded in charge-api\nsee src/charge-api.ts\n")
            code, out = run(r)
            self.assertEqual(code, 1)
            self.assertIn("[DEPRECATED]", out)
            self.assertIn("names task `charge-api`", out)
            self.assertEqual(out.count("names task"), 1)  # a path is not a leak

    def test_nested_context_glob_and_history_skipped(self):
        with tempfile.TemporaryDirectory() as r:
            write(r, "src/billing/CONTEXT.md", "word " * 2100)
            write(r, "docs/tasks/a-b/notes.md", "word " * 5000)
            code, out = run(r)
            self.assertEqual(code, 1)
            self.assertIn("src/billing/CONTEXT.md", out)
            self.assertNotIn("notes.md", out)

    def test_yaml_and_json_config(self):
        with tempfile.TemporaryDirectory() as r:
            write(r, ".ab-method/structure/index.yaml",
                  'doc_budgets:\n  max_line_words: 5\n  files:\n    "CONTEXT.md": 10\nother: 1\n')
            write(r, "CONTEXT.md", "one two three four five six\n")
            self.assertIn("6 words (max 5)", run(r)[1])
            write(r, "b.json", '{"max_line_words": 100, "files": {"CONTEXT.md": 100}}')
            self.assertEqual(run(r, "--config", os.path.join(r, "b.json"))[0], 0)

    def test_glob_regex(self):
        self.assertTrue(cd.glob_to_regex("**/CONTEXT.md").match("CONTEXT.md"))
        self.assertTrue(cd.glob_to_regex("**/CONTEXT.md").match("a/b/CONTEXT.md"))
        self.assertFalse(cd.glob_to_regex("docs/adr/*.md").match("docs/adr/x/y.md"))


if __name__ == "__main__":
    unittest.main()
