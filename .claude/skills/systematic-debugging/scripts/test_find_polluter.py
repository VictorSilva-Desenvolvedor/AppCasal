"""Tests for find_polluter.py. Run: python -m unittest discover -s scripts"""
import io
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import find_polluter as fp  # noqa: E402


class ListFilesTest(unittest.TestCase):
    def test_double_star_matches_zero_dirs_and_dot_prefix(self):
        with tempfile.TemporaryDirectory() as d:
            os.makedirs(os.path.join(d, "src", "deep"))
            for p in ("src/top.test.ts", "src/deep/a.test.ts", "src/other.ts"):
                open(os.path.join(d, p), "w").close()
            got = fp.list_test_files("./src/**/*.test.ts", d)
            self.assertEqual(got, ["src/deep/a.test.ts", "src/top.test.ts"])


class BuildCommandTest(unittest.TestCase):
    def test_placeholder_and_append(self):
        q = fp.quote("t.py")
        self.assertEqual(fp.build_command("pytest -q {file}", "t.py"), "pytest -q " + q)
        self.assertEqual(fp.build_command("go test", "t.py"), "go test " + q)


class FindPolluterTest(unittest.TestCase):
    def _runner(self, d, polluter):
        def run(cmd, cwd, timeout):
            if cmd.endswith(fp.quote(polluter)):
                os.makedirs(os.path.join(d, ".git"))
            return 0
        return run

    def test_finds_first_polluter(self):
        with tempfile.TemporaryDirectory() as d:
            files = ["a.test", "b.test", "c.test"]
            got = fp.find_polluter(".git", files, "x {file}", d, runner=self._runner(d, "b.test"), out=io.StringIO())
            self.assertEqual(got, "b.test")

    def test_none_when_clean(self):
        with tempfile.TemporaryDirectory() as d:
            got = fp.find_polluter(".git", ["a"], "x {file}", d, runner=lambda c, w, t: 0, out=io.StringIO())
            self.assertIsNone(got)

    def test_preexisting_pollution_skips(self):
        with tempfile.TemporaryDirectory() as d:
            os.makedirs(os.path.join(d, ".git"))
            out = io.StringIO()
            got = fp.find_polluter(".git", ["a"], "x {file}", d, runner=lambda c, w, t: 0, out=out)
            self.assertIsNone(got)
            self.assertIn("already exists", out.getvalue())

    def test_real_subprocess(self):
        with tempfile.TemporaryDirectory() as d:
            for n in ("one.py", "two.py"):
                with open(os.path.join(d, n), "w") as f:
                    f.write("import os\nos.makedirs('junk')\n" if n == "two.py" else "pass\n")
            cmd = f'"{sys.executable}" {{file}}'
            got = fp.find_polluter("junk", ["one.py", "two.py"], cmd, d, timeout=60, out=io.StringIO())
            self.assertEqual(got, "two.py")


if __name__ == "__main__":
    unittest.main()
