"""Tests for pm.py. Run: python -m unittest discover -s scripts"""
import io
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pm  # noqa: E402


def write(root: Path, rel: str, text: str) -> Path:
    p = root / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8")
    return p


def task(name, status="open", deps="[]", conflicts="[]", parallel="true"):
    return (f"---\nname: {name}\nstatus: {status}\ncreated: 2026-01-01T00:00:00Z\n"
            f"depends_on: {deps}\nparallel: {parallel}\nconflicts_with: {conflicts}\n---\n\n# Task: {name}\n")


def run(*argv):
    buf = io.StringIO()
    with redirect_stdout(buf):
        code = pm.main(list(argv))
    return code, buf.getvalue()


class Helpers(unittest.TestCase):
    def test_as_list_variants(self):
        self.assertEqual(pm.as_list('[1, 2]'), ["1", "2"])
        self.assertEqual(pm.as_list('["1","2"]'), ["1", "2"])
        self.assertEqual(pm.as_list("[#1, #2]"), ["1", "2"])
        self.assertEqual(pm.as_list("[]"), [])

    def test_strip_frontmatter_keeps_body_and_plain_files(self):
        self.assertEqual(pm.strip_frontmatter("---\na: 1\n---\nbody\n"), "body\n")
        self.assertEqual(pm.strip_frontmatter("no fm\n"), "no fm\n")
        # A '---' rule inside the body must survive (the GNU sed bug of the source).
        self.assertEqual(pm.strip_frontmatter("---\na: 1\n---\nx\n---\ny\n"), "x\n---\ny\n")

    def test_find_cycle(self):
        self.assertEqual(pm.find_cycle({"a": [], "b": ["a"]}), [])
        self.assertTrue(pm.find_cycle({"a": ["b"], "b": ["a"]}))


class GithubLayout(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        e = ".claude/epics/auth"
        write(self.root, f"{e}/epic.md", "---\nname: auth\nstatus: in-progress\nprogress: 33%\n---\n")
        write(self.root, f"{e}/1.md", task("Schema", status="closed"))
        write(self.root, f"{e}/2.md", task("API", deps="[1]", conflicts="[3]"))
        write(self.root, f"{e}/3.md", task("UI", status="in-progress", deps="[1]"))
        write(self.root, f"{e}/4.md", task("E2E", deps="[2, 3]"))
        write(self.root, f"{e}/2-analysis.md", "---\nissue: 2\n---\n")
        write(self.root, ".claude/epics/archived/old/9.md", task("Old"))

    def tearDown(self):
        self.tmp.cleanup()

    def test_analysis_and_archive_files_are_not_tasks(self):
        names = [p.stem for p in pm.task_files(self.root)]
        self.assertEqual(names, ["1", "2", "3", "4"])

    def test_next_reports_conflict_wait(self):
        code, out = run("next", "--root", str(self.root))
        self.assertEqual(code, 0)
        self.assertIn("[wait] #2", out)
        self.assertNotIn("#4", out)

    def test_blocked(self):
        _, out = run("blocked", "--root", str(self.root))
        self.assertIn("#4", out)
        self.assertIn("#2, #3", out)

    def test_epic_status_counts(self):
        _, out = run("epic-status", "auth", "--root", str(self.root))
        self.assertIn("completed 1", out)
        self.assertIn("blocked 1", out)

    def test_validate_flags_missing_ref_and_cycle(self):
        code, _ = run("validate", "--root", str(self.root))
        self.assertEqual(code, 0)
        write(self.root, ".claude/epics/auth/5.md", task("Loop", deps="[6, 7]"))
        write(self.root, ".claude/epics/auth/6.md", task("Loop2", deps="[5]"))
        code, out = run("validate", "--root", str(self.root))
        self.assertEqual(code, 1)
        self.assertIn("missing task 7", out)
        self.assertIn("cycle", out)

    def test_validate_flags_missing_frontmatter(self):
        write(self.root, ".claude/prds/x.md", "# no frontmatter\n")
        code, out = run("validate", "--root", str(self.root))
        self.assertEqual(code, 1)
        self.assertIn("missing frontmatter", out)


ROADMAP = """# Roadmap: payments

**Created**: 2026-01-01
**Status**: In dev

## Objective
Charge and refund.

## Tasks
- [x] **schema** — tables
      depends-on: []
      plan: ✅ planned      status: done
- [ ] **charge-api** — charges
      depends-on: [schema]
      plan: ✅ planned      status: pending
- [ ] **refund-api** — refunds
      depends-on: [schema]
      plan: ✅ planned      status: pending
- [ ] **checkout-ui** — ui
      depends-on: [charge-api, refund-api]
      plan: ⬜ unplanned      status: pending

## Open decisions
- [ ] **D1** (grilling) — fixed refund window?
      blocks: [refund-api]

## Not yet specified
- Disputes flow.
"""


class LocalLayout(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        write(self.root, "docs/roadmaps/payments/roadmap.md", ROADMAP)
        write(self.root, "docs/tasks/schema/progress-tracker.md", "## Missions\n- [x] Mission 1: a\n")
        write(self.root, "docs/tasks/charge-api/progress-tracker.md",
              "## Missions\n- [x] Mission 1: a\n- [ ] Mission 2: b\n")
        write(self.root, "docs/tasks/refund-api/progress-tracker.md", "## Missions\n- [ ] Mission 1: a\n")

    def tearDown(self):
        self.tmp.cleanup()

    def test_states(self):
        rm = pm.parse_roadmap(ROADMAP)
        errors, state = pm.assess(self.root, rm, "docs/tasks")
        self.assertEqual(errors, [])
        self.assertEqual(state["schema"], "done")
        self.assertTrue(state["charge-api"].startswith("runnable"))
        self.assertEqual(state["refund-api"], "blocked by D1")
        self.assertEqual(state["checkout-ui"], "unplanned")

    def test_reopened_task_needs_work_despite_done_status(self):
        write(self.root, "docs/tasks/schema/progress-tracker.md",
              "- [x] Mission 1: a\n- [ ] Mission 2: extended\n")
        _, state = pm.assess(self.root, pm.parse_roadmap(ROADMAP), "docs/tasks")
        self.assertTrue(state["schema"].startswith("runnable"))
        self.assertTrue(state["charge-api"].startswith("waiting on schema"))

    def test_planned_flag_without_tracker(self):
        (self.root / "docs/tasks/charge-api/progress-tracker.md").unlink()
        _, state = pm.assess(self.root, pm.parse_roadmap(ROADMAP), "docs/tasks")
        self.assertIn("tracker missing", state["charge-api"])

    def test_malformed_roadmap_exits_1(self):
        bad = ROADMAP.replace("depends-on: [schema]\n      plan: ✅ planned      status: pending\n- [ ] **refund-api**",
                              "depends-on: [ghost]\n      plan: ✅ planned      status: pending\n- [ ] **refund-api**")
        write(self.root, "docs/roadmaps/bad/roadmap.md", bad)
        code, out = run("roadmap", "bad", "--root", str(self.root))
        self.assertEqual(code, 1)
        self.assertIn("ghost", out)

    def test_cli_ok(self):
        code, out = run("roadmap", "payments", "--root", str(self.root))
        self.assertEqual(code, 0)
        self.assertIn("Runnable now: charge-api", out)
        self.assertIn("D1", out)


if __name__ == "__main__":
    unittest.main()
