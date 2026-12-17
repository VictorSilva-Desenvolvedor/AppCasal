"""Tests for plan_run.py. Run: python -m unittest discover -s scripts (from the skill folder)."""
from __future__ import annotations

import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import plan_run  # noqa: E402

SCRIPT = HERE / "plan_run.py"

PLAN = """# Plan

## Task Overview
not a task

### Task 1: first
do one
#### Task 1a: sub
sub of one

### Task 10: ten
do ten

## Task 2.1: dotted
dotted

```
### Task 3: hidden in fence
```

### Task 6b: letter
six b
"""


def run(args, cwd):
    return subprocess.run([sys.executable, str(SCRIPT), *args], cwd=cwd, capture_output=True, text=True)


class ExtractTask(unittest.TestCase):
    def ex(self, n, text=PLAN):
        return plan_run.extract_task(text.splitlines(), n, "plan.md")

    def test_subtask_stays_in_brief_and_task_10_is_not_task_1(self):
        brief, _, code = self.ex("1")
        self.assertEqual(code, 0)
        self.assertIn("#### Task 1a: sub", brief)
        self.assertNotIn("### Task 10: ten", brief)

    def test_dotted_and_letter_ids_match_whole_string(self):
        self.assertEqual(self.ex("2.1")[0][0], "## Task 2.1: dotted")
        self.assertEqual(self.ex("6b")[0][0], "### Task 6b: letter")
        self.assertEqual(self.ex("6")[0], [])

    def test_heading_without_digit_is_not_a_boundary(self):
        brief, _, _ = self.ex("Overview")
        self.assertEqual(brief, [])

    def test_task_inside_closed_fence_is_ignored(self):
        self.assertEqual(self.ex("3")[0], [])

    def test_unclosed_fence_hiding_next_task_refuses(self):
        text = "### Task 1: a\n```\ncode\n### Task 2: b\n"
        brief, err, code = self.ex("1", text)
        self.assertEqual(code, 4)
        self.assertTrue(any("never closes" in e for e in err))

    def test_unclosed_fence_hiding_nothing_warns(self):
        text = "### Task 1: a\n```\n"
        brief, err, code = self.ex("1", text)
        self.assertEqual(code, 0)
        self.assertTrue(any("warning" in e for e in err))

    def test_translated_headings_get_hint(self):
        _, err, _ = self.ex("1", "## Tarea 1: hacer\nx\n")
        self.assertTrue(any('English word "Task"' in e for e in err))


@unittest.skipUnless(subprocess.run(["git", "--version"], capture_output=True).returncode == 0, "git missing")
class Cli(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.repo = Path(self.tmp.name) / "repo"
        self.repo.mkdir()
        g = lambda *a: subprocess.run(["git", *a], cwd=self.repo, check=True, capture_output=True)
        self.g = g
        g("init", "-q")
        g("config", "user.email", "t@example.com")
        g("config", "user.name", "t")
        (self.repo / "plan.md").write_text(PLAN, encoding="utf-8")
        (self.repo / "a.txt").write_text("a\n", encoding="utf-8")
        g("add", "a.txt")
        g("commit", "-qm", "init")

    def tearDown(self):
        self.tmp.cleanup()

    def head(self):
        return subprocess.run(["git", "rev-parse", "HEAD"], cwd=self.repo, capture_output=True, text=True).stdout.strip()

    def test_outside_repo_fails_with_hint(self):
        r = run(["repo"], cwd=self.tmp.name)
        self.assertEqual(r.returncode, 2)
        self.assertIn("git working tree", r.stderr)

    def test_workspace_is_ignored_and_plan_scoped(self):
        r = run(["workspace", "plan.md"], cwd=self.repo)
        self.assertEqual(r.returncode, 0, r.stderr)
        ws = Path(r.stdout.strip())
        self.assertTrue((ws / "plan-path").exists())
        status = subprocess.run(["git", "status", "--porcelain"], cwd=self.repo, capture_output=True, text=True).stdout
        self.assertNotIn(".plan-runs", status)
        other = self.repo / "docs"
        other.mkdir()
        (other / "plan.md").write_text(PLAN, encoding="utf-8")
        r2 = run(["workspace", "docs/plan.md"], cwd=self.repo)
        self.assertNotEqual(Path(r2.stdout.strip()), ws)
        self.assertTrue(r2.stdout.strip().endswith("plan-docs"))

    def test_task_start_then_done_records_only_on_success(self):
        r = run(["task-start", "plan.md", "1"], cwd=self.repo)
        self.assertEqual(r.returncode, 0, r.stderr)
        base = [l.split(": ", 1)[1] for l in r.stdout.splitlines() if l.startswith("base: ")][0]
        (self.repo / "b.txt").write_text("b\n", encoding="utf-8")
        self.g("add", "b.txt")
        self.g("commit", "-qm", "b")
        fail = run(["task-done", "plan.md", "1", base, "--", sys.executable, "-c", "import sys; sys.exit(3)"], cwd=self.repo)
        self.assertEqual(fail.returncode, 3)
        ok = run(["task-done", "plan.md", "1", base, "--", sys.executable, "-c", "print('5 passed')"], cwd=self.repo)
        self.assertEqual(ok.returncode, 0, ok.stderr)
        ledger = (self.repo / ".plan-runs" / "plan" / "progress.md").read_text(encoding="utf-8")
        self.assertTrue(ledger.startswith("# Plan-run ledger — plan: plan.md"))
        self.assertEqual(ledger.count("Task 1: complete"), 1)
        self.assertIn("→ 5 passed", ledger)

    def test_review_package_guards_range(self):
        base = self.head()
        empty = run(["review-package", "plan.md", base, base], cwd=self.repo)
        self.assertEqual(empty.returncode, 3)
        (self.repo / "c.txt").write_text("c\n", encoding="utf-8")
        self.g("add", "c.txt")
        self.g("commit", "-qm", "c")
        ok = run(["review-package", "plan.md", base, "HEAD"], cwd=self.repo)
        self.assertEqual(ok.returncode, 0, ok.stderr)
        files = list((self.repo / ".plan-runs" / "plan").glob("review-*.diff"))
        self.assertEqual(len(files), 1)
        content = files[0].read_text(encoding="utf-8")
        self.assertIn("## Commits", content)
        self.assertIn("c.txt", content)
        backwards = run(["review-package", "plan.md", "HEAD", base], cwd=self.repo)
        self.assertEqual(backwards.returncode, 3)

    def test_missing_task_exits_3(self):
        r = run(["task-brief", "plan.md", "99"], cwd=self.repo)
        self.assertEqual(r.returncode, 3)


if __name__ == "__main__":
    unittest.main()
