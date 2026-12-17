#!/usr/bin/env python3
"""Find which test file creates an unwanted file or directory (test pollution).

Runs each matching test file alone, in sorted order, and stops at the first one
after which the pollution path exists.

Usage:
    python find_polluter.py --check .git --glob "src/**/*.test.ts"
    python find_polluter.py --check tmp/leftover.db --glob "tests/**/test_*.py" --cmd "pytest -q {file}"

Exit codes: 0 = no polluter found, 1 = polluter found, 2 = usage error / no files.
Python 3.8+, stdlib only; works on Windows, macOS and Linux.
Port of obra/superpowers find-polluter.sh (MIT), generalized.
"""
from __future__ import annotations

import argparse
import glob
import os
import shlex
import subprocess
import sys
from typing import Callable, List, Optional, Sequence


def list_test_files(pattern: str, root: str = ".") -> List[str]:
    """Files matching a glob; `**/` also matches zero directories."""
    pattern = pattern[2:] if pattern.startswith("./") else pattern
    found = set()
    for p in {pattern, pattern.replace("**/", "")}:
        for f in glob.glob(os.path.join(root, p), recursive=True):
            if os.path.isfile(f):
                found.add(os.path.relpath(f, root).replace(os.sep, "/"))
    return sorted(found)


def quote(path: str) -> str:
    return f'"{path}"' if os.name == "nt" else shlex.quote(path)


def build_command(template: str, test_file: str) -> str:
    """Shell command line for one file; {file} is replaced, else the file is appended."""
    q = quote(test_file)
    return template.replace("{file}", q) if "{file}" in template else f"{template} {q}"


def run_one(cmd: str, cwd: str, timeout: Optional[float]) -> int:
    # shell=True so the template works as typed in the user's shell (npm, npx, .cmd shims on Windows).
    try:
        r = subprocess.run(cmd, cwd=cwd, shell=True, stdout=subprocess.DEVNULL,
                           stderr=subprocess.DEVNULL, timeout=timeout)
        return r.returncode
    except subprocess.TimeoutExpired:
        return -1


def find_polluter(check: str, files: Sequence[str], template: str, cwd: str = ".",
                  timeout: Optional[float] = None,
                  runner: Callable[[str, str, Optional[float]], int] = run_one,
                  out=sys.stdout) -> Optional[str]:
    check_path = os.path.join(cwd, check)
    total = len(files)
    for i, test_file in enumerate(files, 1):
        if os.path.exists(check_path):
            print(f"Pollution already exists before test {i}/{total}; skipping: {test_file}", file=out)
            continue
        print(f"[{i}/{total}] Testing: {test_file}", file=out)
        runner(build_command(template, test_file), cwd, timeout)
        if os.path.exists(check_path):
            print(f"\nFOUND POLLUTER: {test_file}\n   Created: {check}", file=out)
            print(f"To investigate: run only this test, then read its setup/teardown.", file=out)
            return test_file
    print("\nNo polluter found - all tests clean.", file=out)
    return None


def main(argv: Optional[Sequence[str]] = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", required=True, help="file or directory that should not appear")
    ap.add_argument("--glob", required=True, help="glob of test files, e.g. 'src/**/*.test.ts'")
    ap.add_argument("--cmd", default="npm test -- {file}",
                    help="single-file test command; {file} is replaced (default: 'npm test -- {file}')")
    ap.add_argument("--cwd", default=".", help="project root (default: current directory)")
    ap.add_argument("--timeout", type=float, default=None, help="seconds per test file")
    a = ap.parse_args(argv)
    files = list_test_files(a.glob, a.cwd)
    print(f"Searching for test that creates: {a.check}\nPattern: {a.glob}\nFound {len(files)} test files\n")
    if not files:
        print("No test files matched; check --glob and --cwd.", file=sys.stderr)
        return 2
    return 1 if find_polluter(a.check, files, a.cmd, a.cwd, a.timeout) else 0


if __name__ == "__main__":
    sys.exit(main())
