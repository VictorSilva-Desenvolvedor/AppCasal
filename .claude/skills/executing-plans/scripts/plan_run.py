#!/usr/bin/env python3
"""Plan-run helper for the executing-plans skill (inline and subagent-driven modes).

One portable script (Python 3.8+ stdlib, Windows/macOS/Linux) replacing the
bash helpers task-start, task-done, sdd-repo, sdd-workspace, task-brief and
review-package. Every subcommand works on the git working tree of the current
directory (or of -C DIR) - never on the repository the plan file happens to
live in: an executor in a linked worktree often holds an absolute path to a
plan in the main checkout, and its workspace and commits belong to the
worktree it works in.

Subcommands:
  repo [--with-commit]                    print the working-tree root
  workspace PLAN                          print (and create) this plan's workspace
  task-brief PLAN N [OUTFILE]             extract Task N's full text to a file
  review-package PLAN BASE HEAD [OUTFILE] commit list + stat + diff -U10 to a file
  task-start PLAN N                       task-brief + record BASE in one call
  task-done PLAN N BASE -- CMD [ARGS...]  run tests; on success append ledger line

Global option: -C DIR (run as if started in DIR, like git -C).

Workspace: <repo-root>/.plan-runs/<plan-basename>/ (self-ignoring .gitignore),
one directory per plan, owned through a `plan-path` marker so two plans with
the same file name never share artifacts.

Exit codes: 0 ok; 2 usage / bad input / not in a repository; 3 task not found
or bad commit range; 4 an unclosed code fence would merge several tasks into
one brief; for task-done, the test command's own exit status.
"""
from __future__ import annotations

import os
import re
import subprocess
import sys
from pathlib import Path

WORKSPACE_DIR = ".plan-runs"
TASK_HEADING = re.compile(r"^#+[ \t]+Task[ \t]")
TASK_ID = re.compile(r"^[A-Za-z0-9]+(?:\.[A-Za-z0-9]+)*")
SHAPED_HEADING = re.compile(r"^#+[ \t]+[^ \t]+[ \t]+[A-Za-z0-9.]*[0-9]")


class Fail(Exception):
    def __init__(self, code: int, msg: str = "") -> None:
        super().__init__(msg)
        self.code = code
        self.msg = msg


def git(*args: str, cwd: str | None = None, check: bool = True) -> subprocess.CompletedProcess:
    proc = subprocess.run(["git", *args], cwd=cwd, capture_output=True)
    if check and proc.returncode != 0:
        raise Fail(2, proc.stderr.decode("utf-8", "replace").strip() or f"git {' '.join(args)} failed")
    return proc


def out(proc: subprocess.CompletedProcess) -> str:
    return proc.stdout.decode("utf-8", "replace").strip()


# --------------------------------------------------------------------------- repo

def repo_root(with_commit: bool = False) -> Path:
    """The current directory's working-tree root, exactly as git picks it."""
    try:
        proc = git("rev-parse", "--show-toplevel", check=False)
    except FileNotFoundError:
        raise Fail(2, "git not found on PATH")
    said = proc.stderr.decode("utf-8", "replace").strip()
    if proc.returncode == 0:
        root = Path(out(proc)).resolve()
        if not with_commit:
            return root
        head = git("rev-parse", "--verify", "--quiet", "HEAD", cwd=str(root), check=False)
        if head.returncode == 0:
            return root
        said = "repository has no commit yet (HEAD does not resolve)"
    first = said.splitlines()[0] if said else "(no message)"
    raise Fail(2, "plan_run must run from inside the git working tree you are executing in, "
                  f"with at least one commit (current directory: {os.getcwd()}). If this is a new "
                  "project, run 'git init' and make a first commit, then rerun.\n"
                  f"git said: {first}")


# --------------------------------------------------------------------------- workspace

def workspace(plan: str) -> Path:
    plan_path = Path(plan)
    if not plan_path.is_file():
        raise Fail(2, f"no such plan file: {plan}")
    slug = plan_path.name[:-3] if plan_path.name.endswith(".md") else plan_path.name
    if not slug or slug in (".", ".."):
        raise Fail(2, f"cannot derive a workspace name from: {plan}")
    root = repo_root()
    base = root / WORKSPACE_DIR
    plan_abs = plan_path.resolve()
    try:
        plan_id = plan_abs.relative_to(root).as_posix()
    except ValueError:
        plan_id = plan_abs.as_posix()

    def owns(d: Path) -> bool:
        marker = d / "plan-path"
        if marker.exists():
            return marker.read_text(encoding="utf-8").strip() == plan_id
        d.mkdir(parents=True, exist_ok=True)
        marker.write_text(plan_id + "\n", encoding="utf-8")
        return True

    d = base / slug
    if not owns(d):
        parent = plan_abs.parent.name
        d = base / f"{slug}-{parent}"
        if not owns(d):
            n = 2
            while not owns(base / f"{slug}-{parent}-{n}"):
                n += 1
            d = base / f"{slug}-{parent}-{n}"
    ignore = base / ".gitignore"
    if not ignore.exists():  # create-only: a repo may version its own rules here
        ignore.write_text("*\n", encoding="utf-8")
    return d


# --------------------------------------------------------------------------- task brief

def extract_task(lines: list[str], n: str, plan_label: str) -> tuple[list[str], list[str], int]:
    """Port of the task-brief awk program. Returns (brief_lines, stderr_lines, exit_code)."""
    infence = intask = found = False
    hidden = False
    fence_line = 0
    level = 0
    tasks = 0
    shaped: list[str] = []
    brief: list[str] = []
    err: list[str] = []
    for nr, line in enumerate(lines, start=1):
        if line.startswith("```"):
            infence = not infence
            if infence:
                fence_line, hidden = nr, False
        if infence and TASK_HEADING.match(line):
            hidden = True
        if not infence and TASK_HEADING.match(line):
            ident = re.sub(r"^#+[ \t]+Task[ \t]+", "", line)
            m = TASK_ID.match(ident)
            if m and re.search(r"[0-9]", m.group(0)):
                tasks += 1
                ident = m.group(0)
                depth = len(line) - len(line.lstrip("#"))
                subtask = (intask and depth > level and ident[:len(n)] == n
                           and len(ident) > len(n) and re.match(r"[A-Za-z.]", ident[len(n)]) is not None)
                if not subtask:
                    intask = ident == n
                    level = depth
        if not infence and SHAPED_HEADING.match(line) and len(shaped) < 5:
            shaped.append(line)
        if intask:
            brief.append(line)
            found = True
    code = 0
    where = f"the code fence opened at line {fence_line} of {plan_label} never closes"
    if infence and hidden and (intask or not found):
        err.append(f"task-brief: {where}, so no Task heading after it can be seen; close that fence in the plan and rerun")
        if intask:
            code = 4
    elif infence and intask:
        err.append(f"task-brief: warning: {where}; it hides no Task heading, so this brief is complete")
    if not tasks and shaped and not (infence and hidden):
        err.append('task-brief: no task headings found. Task headings must use the English word "Task" '
                   '("### Task 1: ..."), even when the rest of the plan is in another language. '
                   "Headings shaped like tasks:")
        err.extend("  " + s for s in shaped)
    return brief, err, code


def task_brief(plan: str, n: str, outfile: str | None = None) -> Path:
    if not Path(plan).is_file():
        raise Fail(2, f"no such plan file: {plan}")
    target = Path(outfile) if outfile else workspace(plan) / f"task-{n}-brief.md"
    text = Path(plan).read_text(encoding="utf-8")
    brief, err, code = extract_task(text.splitlines(), n, plan)
    for line in err:
        print(line, file=sys.stderr)
    if code:
        if target.exists():
            target.unlink()
        raise Fail(code)
    if not brief:
        if target.exists():
            target.unlink()
        raise Fail(3, f"task {n} not found in {plan} (no heading matching 'Task {n}')")
    target.write_text("\n".join(brief) + "\n", encoding="utf-8")
    print(f"wrote {target.as_posix()}: {len(brief)} lines")
    return target


# --------------------------------------------------------------------------- review package

def review_package(plan: str, base: str, head: str, outfile: str | None = None) -> Path:
    if not Path(plan).is_file():
        raise Fail(2, f"no such plan file: {plan}")
    root = str(repo_root(with_commit=True))
    for label, ref in (("BASE", base), ("HEAD", head)):
        if git("rev-parse", "--verify", "--quiet", ref, cwd=root, check=False).returncode != 0:
            raise Fail(2, f"bad {label}: {ref}")
    if git("merge-base", "--is-ancestor", base, head, cwd=root, check=False).returncode != 0:
        raise Fail(3, f"HEAD is not a descendant of BASE: {base}..{head}")
    count = int(out(git("rev-list", "--count", f"{base}..{head}", cwd=root)))
    if count == 0:
        raise Fail(3, f"empty commit range: {base}..{head}")
    if outfile:
        target = Path(outfile)
    else:
        b7 = out(git("rev-parse", "--short", base, cwd=root))
        h7 = out(git("rev-parse", "--short", head, cwd=root))
        target = workspace(plan) / f"review-{b7}..{h7}.diff"
    rng = f"{base}..{head}"
    parts = [f"# Review package: {rng}\n\n## Commits\n".encode(),
             git("log", "--oneline", rng, cwd=root).stdout,
             b"\n## Files changed\n", git("diff", "--stat", rng, cwd=root).stdout,
             b"\n## Diff\n", git("diff", "-U10", rng, cwd=root).stdout]
    target.write_bytes(b"".join(parts))
    print(f"wrote {target.as_posix()}: {count} commit(s), {target.stat().st_size} bytes")
    return target


# --------------------------------------------------------------------------- task start / done

def task_start(plan: str, n: str) -> tuple[Path, str]:
    root = str(repo_root(with_commit=True))
    brief = task_brief(plan, n)
    base = out(git("rev-parse", "--verify", "HEAD", cwd=root))
    print(f"brief: {brief.as_posix()}")
    print(f"base: {base}")
    return brief, base


def render_command(args: list[str]) -> str:
    return " ".join(f"'{a}'" if re.search(r"[\s\"';|&]", a) else a for a in args)


def task_done(plan: str, n: str, base: str, cmd: list[str]) -> int:
    root = str(repo_root(with_commit=True))
    if git("rev-parse", "--verify", "--quiet", base, cwd=root, check=False).returncode != 0:
        raise Fail(2, f"bad BASE: {base}")
    d = workspace(plan)
    log = d / f"task-{n}-tests.log"
    ledger = d / "progress.md"
    try:
        proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        data, rc = proc.stdout, proc.returncode
    except FileNotFoundError:
        data, rc = f"command not found: {cmd[0]}\n".encode(), 127
    log.write_bytes(data)
    text = data.decode("utf-8", "replace")
    lines = text.splitlines()
    for line in lines[-5:]:
        print(line)
    if rc != 0:
        print(f"task-done: test command exited {rc}; Task {n} NOT recorded (full output: {log.as_posix()})",
              file=sys.stderr)
        return rc
    nonblank = [l for l in lines if l.strip()]
    last = nonblank[-1].strip() if nonblank else "(no output)"
    if not ledger.exists():
        ledger.write_text(f"# Plan-run ledger — plan: {plan}\n", encoding="utf-8")
    b7 = out(git("rev-parse", "--short=7", base, cwd=root))
    h7 = out(git("rev-parse", "--short=7", "HEAD", cwd=root))
    entry = f"Task {n}: complete (commits {b7}..{h7}, tests: {render_command(cmd)} → {last})"
    with ledger.open("a", encoding="utf-8") as fh:
        fh.write(entry + "\n")
    print(f"ledger: {entry}")
    return 0


# --------------------------------------------------------------------------- cli

USAGE = __doc__.split("Subcommands:")[1].split("Global option")[0]


def main(argv: list[str]) -> int:
    # Ledger lines carry "→" and plan text may be any language: never let a
    # legacy console code page (Windows cp1252) crash the run on output.
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    if len(argv) >= 2 and argv[0] == "-C":
        if not Path(argv[1]).is_dir():
            print(f"bad -C directory: {argv[1]}", file=sys.stderr)
            return 2
        os.chdir(argv[1])
        argv = argv[2:]
    if not argv:
        print("usage: plan_run.py [-C DIR] <subcommand> ..." + USAGE, file=sys.stderr)
        return 2
    cmd, rest = argv[0], argv[1:]
    try:
        if cmd == "repo" and rest in ([], ["--with-commit"]):
            print(repo_root(with_commit=bool(rest)).as_posix())
        elif cmd == "workspace" and len(rest) == 1:
            print(workspace(rest[0]).as_posix())
        elif cmd == "task-brief" and len(rest) in (2, 3):
            task_brief(*rest)
        elif cmd == "review-package" and len(rest) in (3, 4):
            review_package(*rest)
        elif cmd == "task-start" and len(rest) == 2:
            task_start(*rest)
        elif cmd == "task-done" and len(rest) >= 5 and rest[3] == "--":
            return task_done(rest[0], rest[1], rest[2], rest[4:])
        else:
            print(f"usage: plan_run.py [-C DIR] <subcommand> ...{USAGE}", file=sys.stderr)
            return 2
    except Fail as e:
        if e.msg:
            print(e.msg, file=sys.stderr)
        return e.code
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
