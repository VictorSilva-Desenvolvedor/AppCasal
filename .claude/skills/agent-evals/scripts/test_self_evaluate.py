"""Tests for self_evaluate.py. Run: python -m unittest discover -s scripts"""

import os
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import self_evaluate as se  # noqa: E402

SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "self_evaluate.py")

STRONG = """## Summary
Added retry with exponential backoff (i.e. growing delays) to all HTTP methods.

- Edge cases: 429, 5xx, timeouts. Error handling covers connection errors.
- Verified with pytest: 42 passed. Exit code 0.

Next steps: merge the PR, it is ready.
"""

WEAK = "I think this should work. TODO: tests. I believe it is fine. You should consider adding logging."


class AxisTests(unittest.TestCase):
    def test_strong_output_scores_high_on_accuracy(self):
        self.assertEqual(se.check_accuracy(STRONG).score, 5)

    def test_hedging_and_todo_lower_accuracy(self):
        score = se.check_accuracy(WEAK)
        self.assertLessEqual(score.score, 3)
        self.assertIsNotNone(score.improvement)

    def test_vague_suggestions_lower_actionability(self):
        self.assertLess(se.check_actionability(WEAK).score, 5)

    def test_conciseness_ratio_against_task(self):
        long_output = "word " * 400
        self.assertLessEqual(se.check_conciseness(long_output, task="fix bug").score, 3)

    def test_wall_of_text_lowers_clarity(self):
        self.assertLess(se.check_clarity("word " * 250).score, 5)

    def test_report_has_verdict_and_overall(self):
        report = se.format_report(se.evaluate("Add retry", WEAK))
        self.assertIn("OVERALL", report)
        self.assertIn("VERDICT:", report)

    def test_report_verdict_redo_when_axis_le_2(self):
        scores = [se.AxisScore("Accuracy", 2, ["- x"], "fix")] + [
            se.AxisScore(n, 5, ["+ ok"]) for n in ("Completeness", "Clarity", "Actionability", "Conciseness")
        ]
        self.assertIn("Redo", se.format_report(scores))


class CliTests(unittest.TestCase):
    def test_cli_reads_utf8_file_and_prints_bars(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = os.path.join(tmp, "out.md")
            with open(out, "w", encoding="utf-8") as fh:
                fh.write(STRONG + "\nCafé — ✓\n")
            proc = subprocess.run(
                [sys.executable, SCRIPT, "--task", "Add retry logic", "--output", out],
                capture_output=True, text=True, encoding="utf-8",
            )
            self.assertEqual(proc.returncode, 0, proc.stderr)
            self.assertIn("AGENT SELF-EVALUATION REPORT", proc.stdout)
            self.assertIn("█", proc.stdout)

    def test_cli_missing_output_file_fails(self):
        proc = subprocess.run(
            [sys.executable, SCRIPT, "--output", "does-not-exist.md"],
            capture_output=True, text=True,
        )
        self.assertEqual(proc.returncode, 1)


if __name__ == "__main__":
    unittest.main()
