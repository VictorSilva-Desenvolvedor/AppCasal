#!/usr/bin/env python3
"""Deterministic read-only reports for project-roadmap (stdlib only, any OS).

Run from the project root. Two layouts are understood:

  local  : docs/roadmaps/<name>/roadmap.md + docs/tasks/<slug>/progress-tracker.md
  github : .claude/prds/<name>.md + .claude/epics/<name>/{epic.md,<N>.md}

Usage: python pm.py <command> [args]   (python pm.py help for the list)
Exit codes: 0 ok, 1 error / invalid state, 2 bad usage.
"""
from __future__ import annotations

import argparse
import re
import sys
import time
from pathlib import Path

DONE = {"closed", "completed", "done"}
IN_PROGRESS = {"in-progress", "in_progress"}
ARCHIVE_DIRS = {"archived", "archive"}

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except (ValueError, OSError):
        pass


# --------------------------------------------------------------------------- helpers
def read(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return ""


def frontmatter(path: Path) -> dict[str, str]:
    """Scalar fields of the leading --- block. No block -> {}."""
    lines = read(path).splitlines()
    if not lines or lines[0].strip() != "---":
        return {}
    out: dict[str, str] = {}
    for line in lines[1:]:
        if line.strip() == "---":
            break
        m = re.match(r"^([A-Za-z_][\w-]*):\s*(.*)$", line)
        if m and m.group(1) not in out:
            out[m.group(1)] = m.group(2).strip()
    return out


def as_list(value: str | None) -> list[str]:
    """'[1, 2]', '["1","2"]', '[#1, #2]' -> ['1', '2']."""
    if not value:
        return []
    cleaned = re.sub(r"[\[\]\"'#]", "", value)
    return [v.strip() for v in cleaned.split(",") if v.strip()]


def strip_frontmatter(text: str) -> str:
    lines = text.splitlines(keepends=True)
    if not lines or lines[0].strip() != "---":
        return text
    for i, line in enumerate(lines[1:], start=1):
        if line.strip() == "---":
            return "".join(lines[i + 1:])
    return ""


def is_task_file(path: Path) -> bool:
    return path.is_file() and path.suffix == ".md" and path.stem.isdigit()


def epic_dirs(root: Path) -> list[Path]:
    base = root / ".claude" / "epics"
    if not base.is_dir():
        return []
    return sorted(d for d in base.iterdir() if d.is_dir() and d.name not in ARCHIVE_DIRS)


def task_files(root: Path, epic: Path | None = None) -> list[Path]:
    dirs = [epic] if epic else epic_dirs(root)
    out: list[Path] = []
    for d in dirs:
        out.extend(sorted((p for p in d.glob("*.md") if is_task_file(p)), key=lambda p: int(p.stem)))
    return out


def unmet_deps(task: Path) -> list[str]:
    """Dependencies not done yet. A dependency with no file counts as not done."""
    out = []
    for dep in as_list(frontmatter(task).get("depends_on")):
        dep_file = task.parent / f"{dep}.md"
        if not dep_file.is_file() or frontmatter(dep_file).get("status", "") not in DONE:
            out.append(dep)
    return out


def active_conflicts(task: Path) -> list[str]:
    out = []
    for other in as_list(frontmatter(task).get("conflicts_with")):
        f = task.parent / f"{other}.md"
        if f.is_file() and frontmatter(f).get("status", "") in IN_PROGRESS:
            out.append(other)
    return out


def is_open(status: str) -> bool:
    return status in ("open", "")


def bar(part: int, total: int, width: int = 20) -> str:
    filled = (part * width // total) if total else 0
    return "#" * filled + "." * (width - filled)


def hashes(items: list[str]) -> str:
    return ", ".join(f"#{i}" for i in items)


# --------------------------------------------------------------------------- github layout
def cmd_status(root: Path, _args) -> int:
    prds = root / ".claude" / "prds"
    print("Project status\n==============\n")
    print("PRDs:", len(list(prds.glob("*.md"))) if prds.is_dir() else "none found")
    print("Epics:", len(epic_dirs(root)) if (root / ".claude" / "epics").is_dir() else "none found")
    tasks = task_files(root)
    closed = sum(frontmatter(t).get("status", "") in DONE for t in tasks)
    opened = sum(frontmatter(t).get("status", "") == "open" for t in tasks)
    print(f"Tasks: {opened} open, {closed} closed, {len(tasks)} total")
    return 0


def ready_tasks(root: Path) -> list[Path]:
    return [t for t in task_files(root)
            if is_open(frontmatter(t).get("status", "")) and not unmet_deps(t)]


def cmd_next(root: Path, _args) -> int:
    print("Next available tasks\n====================\n")
    found = 0
    for t in ready_tasks(root):
        fm = frontmatter(t)
        conflicts = active_conflicts(t)
        if conflicts:
            print(f"[wait] #{t.stem} - {fm.get('name', '')}  (epic: {t.parent.name})")
            print(f"       ready, but conflicts with work in progress: {hashes(conflicts)}\n")
            continue
        print(f"[ready] #{t.stem} - {fm.get('name', '')}  (epic: {t.parent.name})")
        if fm.get("parallel") == "true":
            print("        can run in parallel")
        if as_list(fm.get("conflicts_with")):
            print(f"        never at the same time as: {hashes(as_list(fm.get('conflicts_with')))}")
        print()
        found += 1
    if not found:
        print("No available tasks. Check `blocked` or `epic-list`.")
    print(f"Summary: {found} tasks ready to start")
    return 0


def cmd_blocked(root: Path, _args) -> int:
    print("Blocked tasks\n=============\n")
    found = 0
    for t in task_files(root):
        fm = frontmatter(t)
        if not is_open(fm.get("status", "")):
            continue
        deps = unmet_deps(t)
        if not deps:
            continue
        print(f"#{t.stem} - {fm.get('name', '')}  (epic: {t.parent.name})")
        print(f"   depends on: [{', '.join(as_list(fm.get('depends_on')))}]  waiting for: {hashes(deps)}\n")
        found += 1
    print(f"Total blocked: {found}" if found else "No blocked tasks.")
    return 0


def progress_dirs(root: Path) -> list[Path]:
    out = []
    for e in epic_dirs(root):
        upd = e / "updates"
        if upd.is_dir():
            out.extend(sorted(d for d in upd.iterdir() if (d / "progress.md").is_file()))
    return out


def cmd_in_progress(root: Path, _args) -> int:
    print("In-progress work\n================\n")
    for d in progress_dirs(root):
        fm = frontmatter(d / "progress.md")
        epic = d.parent.parent
        task = epic / f"{d.name}.md"
        name = frontmatter(task).get("name", "Unknown task") if task.is_file() else "Unknown task"
        print(f"Issue #{d.name} - {name}  (epic: {epic.name})")
        print(f"   progress: {fm.get('completion') or '0%'}" +
              (f"   last sync: {fm['last_sync']}" if fm.get("last_sync") else ""))
    print("\nActive epics:")
    for e in epic_dirs(root):
        fm = frontmatter(e / "epic.md")
        if fm.get("status") in ("in-progress", "active"):
            print(f"   {fm.get('name') or e.name} - {fm.get('progress') or '0%'} complete")
    if not progress_dirs(root):
        print("\nNo active work items. Start with `next`.")
    return 0


def cmd_standup(root: Path, _args) -> int:
    print(f"Daily standup - {time.strftime('%Y-%m-%d')}\n")
    cutoff = time.time() - 24 * 3600
    base = root / ".claude"
    recent = [p for p in base.rglob("*.md") if p.stat().st_mtime >= cutoff] if base.is_dir() else []
    rel = [p.relative_to(base).as_posix() for p in recent]
    counts = {
        "PRD(s) modified": sum(r.startswith("prds/") for r in rel),
        "epic(s) updated": sum(r.endswith("/epic.md") for r in rel),
        "task(s) worked on": sum(bool(re.match(r"^epics/[^/]+/\d+\.md$", r)) for r in rel),
        "progress update(s)": sum("/updates/" in r for r in rel),
    }
    print("Last 24 hours:")
    lines = [f"  - {n} {label}" for label, n in counts.items() if n]
    print("\n".join(lines) if lines else "  no activity recorded")
    print("\nIn progress:")
    for d in progress_dirs(root):
        print(f"  - Issue #{d.name} ({d.parent.parent.name}) - "
              f"{frontmatter(d / 'progress.md').get('completion') or '0%'} complete")
    print("\nNext available (top 3):")
    for t in [t for t in ready_tasks(root) if not active_conflicts(t)][:3]:
        print(f"  - #{t.stem} - {frontmatter(t).get('name', '')}")
    tasks = task_files(root)
    closed = sum(frontmatter(t).get("status", "") in DONE for t in tasks)
    opened = sum(frontmatter(t).get("status", "") == "open" for t in tasks)
    print(f"\nTasks: {opened} open, {closed} closed, {len(tasks)} total")
    return 0


def epic_bucket(status: str) -> str:
    s = status.lower()
    if s in ("in-progress", "in_progress", "active", "started"):
        return "In progress"
    if s in ("completed", "complete", "done", "closed", "finished"):
        return "Completed"
    return "Planning"  # planning, draft, backlog, empty, unknown


def cmd_epic_list(root: Path, _args) -> int:
    epics = [e for e in epic_dirs(root) if (e / "epic.md").is_file()]
    if not epics:
        print("No epics found. Parse a PRD into an epic first.")
        return 0
    groups: dict[str, list[str]] = {"Planning": [], "In progress": [], "Completed": []}
    for e in epics:
        fm = frontmatter(e / "epic.md")
        issue = re.search(r"/(\d+)$", fm.get("github", ""))
        n = len(task_files(root, e))
        groups[epic_bucket(fm.get("status", ""))].append(
            f"   {e.name}" + (f" (#{issue.group(1)})" if issue else "") +
            f" - {fm.get('progress') or '0%'} complete ({n} tasks)")
    for label, rows in groups.items():
        print(f"{label}:")
        print("\n".join(rows) if rows else "   (none)")
        print()
    print(f"Total epics: {len(epic_dirs(root))}   Total tasks: {len(task_files(root))}")
    return 0


def find_epic(root: Path, name: str) -> Path | None:
    e = root / ".claude" / "epics" / name
    if (e / "epic.md").is_file():
        return e
    print(f"Epic not found: {name}\nAvailable epics:")
    for d in epic_dirs(root):
        print(f"  - {d.name}")
    return None


def cmd_epic_show(root: Path, args) -> int:
    e = find_epic(root, args.name)
    if not e:
        return 1
    fm = frontmatter(e / "epic.md")
    print(f"Epic: {args.name}\n")
    print(f"  Status: {fm.get('status') or 'planning'}   Progress: {fm.get('progress') or '0%'}")
    if fm.get("github"):
        print(f"  GitHub: {fm['github']}")
    print(f"  Created: {fm.get('created') or 'unknown'}\n\nTasks:")
    tasks = task_files(root, e)
    closed = 0
    for t in tasks:
        tf = frontmatter(t)
        done = tf.get("status", "") in DONE
        closed += done
        par = " (parallel)" if not done and tf.get("parallel") == "true" else ""
        print(f"  [{'x' if done else ' '}] #{t.stem} - {tf.get('name', '')}{par}")
    if not tasks:
        print("  No tasks yet -> decompose the epic.")
    else:
        print(f"\n  Total {len(tasks)}, open {len(tasks) - closed}, closed {closed}, "
              f"completion {closed * 100 // len(tasks)}%")
    if tasks and not fm.get("github"):
        print("Next: sync the epic to GitHub.")
    elif fm.get("github") and fm.get("status") != "completed":
        print("Next: start the epic.")
    return 0


def cmd_epic_status(root: Path, args) -> int:
    e = find_epic(root, args.name)
    if not e:
        return 1
    tasks = task_files(root, e)
    closed = blocked = available = 0
    for t in tasks:
        if frontmatter(t).get("status", "") in DONE:
            closed += 1
        elif unmet_deps(t):
            blocked += 1
        else:
            available += 1
    print(f"Epic status: {args.name}\n")
    if tasks:
        pct = closed * 100 // len(tasks)
        print(f"Progress: [{bar(closed, len(tasks))}] {pct}%")
    else:
        print("Progress: no tasks created")
    print(f"Total {len(tasks)} | completed {closed} | available {available} | blocked {blocked}")
    gh = frontmatter(e / "epic.md").get("github")
    if gh:
        print(f"GitHub: {gh}")
    return 0


def prd_bucket(status: str) -> str:
    if status in ("in-progress", "active"):
        return "In progress"
    if status in ("implemented", "completed", "done"):
        return "Implemented"
    return "Backlog"  # backlog, draft, empty, unknown


def prd_files(root: Path) -> list[Path]:
    d = root / ".claude" / "prds"
    return sorted(d.glob("*.md")) if d.is_dir() else []


def cmd_prd_list(root: Path, _args) -> int:
    prds = prd_files(root)
    if not prds:
        print("No PRDs found. Write the first one (Plan phase).")
        return 0
    groups: dict[str, list[str]] = {"Backlog": [], "In progress": [], "Implemented": []}
    for p in prds:
        fm = frontmatter(p)
        groups[prd_bucket(fm.get("status", ""))].append(
            f"   {p.relative_to(root).as_posix()} - {fm.get('description') or 'No description'}")
    for label, rows in groups.items():
        print(f"{label}:")
        print("\n".join(rows) if rows else "   (none)")
        print()
    print("Total: " + ", ".join(f"{k} {len(v)}" for k, v in groups.items()) + f" ({len(prds)} PRDs)")
    return 0


def cmd_prd_status(root: Path, _args) -> int:
    prds = prd_files(root)
    if not prds:
        print("No PRDs found.")
        return 0
    counts = {"Backlog": 0, "In progress": 0, "Implemented": 0}
    for p in prds:
        counts[prd_bucket(frontmatter(p).get("status", ""))] += 1
    print("PRD distribution\n")
    for k, n in counts.items():
        print(f"  {k:<12} {n:<3} [{bar(n, len(prds))}]")
    print(f"\n  Total PRDs: {len(prds)}\n\nRecent (last 5 modified):")
    for p in sorted(prds, key=lambda p: p.stat().st_mtime, reverse=True)[:5]:
        print(f"  - {frontmatter(p).get('name') or p.stem}")
    if counts["Backlog"]:
        print("\nNext: parse backlog PRDs into epics.")
    if counts["In progress"]:
        print("Next: check the epic status of active PRDs.")
    return 0


def cmd_search(root: Path, args) -> int:
    q = args.query.lower()
    print(f"Search results for: '{args.query}'\n")

    def hits(p: Path) -> int:
        return read(p).lower().count(q)

    print("PRDs:")
    rows = [f"  - {p.stem} ({hits(p)} matches)" for p in prd_files(root) if hits(p)]
    print("\n".join(rows) if rows else "  no matches")
    print("\nEpics:")
    rows = [f"  - {e.name} ({hits(e / 'epic.md')} matches)" for e in epic_dirs(root)
            if (e / "epic.md").is_file() and hits(e / "epic.md")]
    print("\n".join(rows) if rows else "  no matches")
    print("\nTasks (first 10):")
    rows = [f"  - Task #{t.stem} in {t.parent.name}" for t in task_files(root) if hits(t)][:10]
    print("\n".join(rows) if rows else "  no matches")
    base = root / ".claude"
    total = sum(1 for p in base.rglob("*.md") if hits(p)) if base.is_dir() else 0
    print(f"\nTotal files with matches: {total}")
    return 0


def cmd_validate(root: Path, _args) -> int:
    errors = warnings = invalid = 0
    base = root / ".claude"
    print("Validating project state\n")
    if not base.is_dir():
        print("  ERROR .claude directory missing (run `init`)")
        errors += 1
    for sub in ("prds", "epics"):
        if not (base / sub).is_dir():
            print(f"  warn  .claude/{sub} missing")
    for e in epic_dirs(root):
        if not (e / "epic.md").is_file():
            print(f"  warn  missing epic.md in {e.name}")
            warnings += 1
    if base.is_dir():
        epics_root = base / "epics"
        orphans = [p for p in base.rglob("*.md") if is_task_file(p)
                   and not (p.parent.parent == epics_root and p.parent.name not in ARCHIVE_DIRS)
                   and "archived" not in p.parts and "archive" not in p.parts]
        if orphans:
            print(f"  warn  {len(orphans)} task file(s) outside an epic directory")
            warnings += 1
    for t in task_files(root):
        fm = frontmatter(t)
        for field in ("depends_on", "conflicts_with"):
            for ref in as_list(fm.get(field)):
                if not (t.parent / f"{ref}.md").is_file():
                    print(f"  warn  task {t.stem} ({field}) references missing task {ref}")
                    warnings += 1
        cycle = find_cycle({x.stem: as_list(frontmatter(x).get("depends_on")) for x in task_files(root, t.parent)})
        if cycle and t == task_files(root, t.parent)[0]:
            print(f"  ERROR dependency cycle in {t.parent.name}: {' -> '.join(cycle)}")
            errors += 1
    checked = prd_files(root) + [e / "epic.md" for e in epic_dirs(root) if (e / "epic.md").is_file()] + task_files(root)
    for f in checked:
        if not read(f).startswith("---"):
            print(f"  warn  missing frontmatter: {f.relative_to(root).as_posix()}")
            invalid += 1
    print(f"\nErrors: {errors}   Warnings: {warnings}   Invalid files: {invalid}")
    if not (errors or warnings or invalid):
        print("System is healthy.")
    # Warnings alone do not fail validation.
    return 1 if errors or invalid else 0


def find_cycle(graph: dict[str, list[str]]) -> list[str]:
    """Return one cycle as a path (first node repeated at the end), or []."""
    state: dict[str, int] = {}
    stack: list[str] = []

    def visit(n: str) -> list[str]:
        state[n] = 1
        stack.append(n)
        for m in graph.get(n, []):
            if m not in graph:
                continue
            if state.get(m) == 1:
                return stack[stack.index(m):] + [m]
            if not state.get(m):
                found = visit(m)
                if found:
                    return found
        stack.pop()
        state[n] = 2
        return []

    for node in graph:
        if not state.get(node):
            found = visit(node)
            if found:
                return found
    return []


def cmd_init(root: Path, _args) -> int:
    import shutil
    import subprocess
    print("Initializing project-roadmap (GitHub layout)\n")
    for sub in ("prds", "epics"):
        (root / ".claude" / sub).mkdir(parents=True, exist_ok=True)
    print("  created .claude/prds and .claude/epics")
    gh = shutil.which("gh")
    if not gh:
        print("  gh (GitHub CLI) not found: install from https://cli.github.com/ then run `gh auth login`")
        return 1
    ok = subprocess.run([gh, "auth", "status"], capture_output=True).returncode == 0
    print("  gh authenticated" if ok else "  gh not authenticated: run `gh auth login`")
    ext = subprocess.run([gh, "extension", "list"], capture_output=True, text=True).stdout
    if "gh-sub-issue" not in ext:
        print("  optional: `gh extension install yahsan2/gh-sub-issue` links tasks as sub-issues "
              "(without it, the epic body keeps a task list)")
    print("  labels: `gh label create epic --color 0E8A16` and `gh label create task --color 1D76DB` "
          "(sync creates the per-epic labels)")
    return 0 if ok else 1


# --------------------------------------------------------------------------- local layout (roadmap.md)
TASK_RE = re.compile(r"^- \[( |x|X)\] \*\*([^*]+)\*\*\s*(?:[-—–]+\s*(.*))?$")
DEC_RE = re.compile(r"^- \[( |x|X)\] \*\*(D\d+)\*\*\s*(?:\(([\w-]+)\))?\s*(?:[-—–]+\s*(.*))?$")
MISSION_RE = re.compile(r"^\s*- \[( |x|X)\] Mission\b")


def sections(text: str) -> dict[str, list[str]]:
    out: dict[str, list[str]] = {}
    current = ""
    for line in text.splitlines():
        if line.startswith("## "):
            current = line[3:].strip().lower()
            out[current] = []
        elif current:
            out[current].append(line)
    return out


def parse_roadmap(text: str) -> dict:
    sec = sections(text)
    tasks: dict[str, dict] = {}
    last = None
    for line in sec.get("tasks", []):
        m = TASK_RE.match(line.strip())
        if m:
            last = m.group(2).strip()
            tasks[last] = {"checked": m.group(1) != " ", "scope": (m.group(3) or "").strip(),
                           "deps": [], "planned": False, "status": "pending"}
            continue
        if last is None:
            continue
        d = re.search(r"depends-on:\s*(\[[^\]]*\])", line)
        if d:
            tasks[last]["deps"] = as_list(d.group(1))
        p = re.search(r"plan:\s*(\S+)\s*(\w+)?", line)
        if p:
            word = (p.group(2) or "").lower()
            tasks[last]["planned"] = "✅" in p.group(1) or word == "planned"
        s = re.search(r"status:\s*([\w-]+)", line)
        if s:
            tasks[last]["status"] = s.group(1)
    decisions: dict[str, dict] = {}
    last = None
    for line in sec.get("open decisions", []):
        m = DEC_RE.match(line.strip())
        if m:
            last = m.group(2)
            decisions[last] = {"resolved": m.group(1) != " ", "type": m.group(3) or "grilling",
                               "question": (m.group(4) or "").strip(), "blocks": []}
            continue
        b = re.search(r"blocks:\s*(\[[^\]]*\])", line)
        if b and last:
            decisions[last]["blocks"] = as_list(b.group(1))
    status = re.search(r"\*\*Status\*\*:\s*(.+)", text)
    return {"tasks": tasks, "decisions": decisions,
            "status": status.group(1).strip() if status else "",
            "fog": [l for l in sec.get("not yet specified", []) if l.startswith("- ")]}


def missions(tracker: Path) -> tuple[int, int]:
    """(total, unchecked) mission lines in a progress tracker."""
    total = unchecked = 0
    for line in read(tracker).splitlines():
        m = MISSION_RE.match(line)
        if m:
            total += 1
            unchecked += m.group(1) == " "
    return total, unchecked


def topo(tasks: dict[str, dict]) -> list[str]:
    order: list[str] = []
    seen: set[str] = set()

    def visit(n: str) -> None:
        if n in seen or n not in tasks:
            return
        seen.add(n)
        for d in tasks[n]["deps"]:
            visit(d)
        order.append(n)

    for n in tasks:
        visit(n)
    return order


def assess(root: Path, rm: dict, tasks_dir: str) -> tuple[list[str], dict[str, str]]:
    """Return (malformed errors, state per task) using the same gate as the executor."""
    tasks = rm["tasks"]
    errors = []
    for slug, t in tasks.items():
        for d in t["deps"]:
            if d not in tasks:
                errors.append(f"'{slug}' depends on '{d}', which is not in the roadmap")
    cycle = find_cycle({s: t["deps"] for s, t in tasks.items()})
    if cycle:
        errors.append("dependency cycle: " + " -> ".join(cycle) + " (merge them into one task)")
    done: dict[str, bool] = {}
    state: dict[str, str] = {}
    for slug in topo(tasks):
        t = tasks[slug]
        tracker = root / tasks_dir / slug / "progress-tracker.md"
        total, unchecked = missions(tracker)
        done[slug] = total > 0 and unchecked == 0  # the tracker is the truth, not status:
        blockers = [k for k, d in rm["decisions"].items() if not d["resolved"] and slug in d["blocks"]]
        if done[slug]:
            state[slug] = "done"
        elif not t["planned"]:
            state[slug] = "unplanned"
        elif total == 0:
            state[slug] = "plan flag set but tracker missing or has no missions"
        elif blockers:
            state[slug] = "blocked by " + ", ".join(blockers)
        elif any(not done.get(d, False) for d in t["deps"]):
            waiting = [d for d in t["deps"] if not done.get(d, False)]
            state[slug] = "waiting on " + ", ".join(waiting)
        else:
            state[slug] = f"runnable ({unchecked} mission(s) left)"
    return errors, state


def cmd_roadmap(root: Path, args) -> int:
    base = root / args.roadmaps_dir
    if not args.name:
        names = sorted(d.name for d in base.iterdir() if (d / "roadmap.md").is_file()) if base.is_dir() else []
        print("Roadmaps:" if names else f"No roadmaps under {args.roadmaps_dir}/")
        for n in names:
            print(f"  - {n}")
        return 0
    path = Path(args.name)
    if not path.is_file():
        path = base / args.name / "roadmap.md"
    if not path.is_file():
        print(f"Roadmap not found: {args.name}")
        return 1
    rm = parse_roadmap(read(path))
    errors, state = assess(root, rm, args.tasks_dir)
    print(f"Roadmap: {path.parent.name}   Status: {rm['status'] or '?'}\n")
    for slug in topo(rm["tasks"]):
        deps = rm["tasks"][slug]["deps"]
        print(f"  {slug:<28} {state.get(slug, '?')}" + (f"   <- {', '.join(deps)}" if deps else ""))
    open_dec = {k: d for k, d in rm["decisions"].items() if not d["resolved"]}
    if open_dec:
        print("\nOpen decisions:")
        for k, d in open_dec.items():
            print(f"  {k} ({d['type']}) {d['question']}   blocks: {', '.join(d['blocks']) or '-'}")
    if rm["fog"]:
        print(f"\nFog: {len(rm['fog'])} area(s) not yet specified (never a stop condition)")
    if errors:
        print("\nMALFORMED:")
        for e in errors:
            print(f"  {e}")
        return 1
    runnable = [s for s, v in state.items() if v.startswith("runnable")]
    print(f"\nRunnable now: {', '.join(runnable) or 'none'}")
    return 0


# --------------------------------------------------------------------------- cli
HELP = """project-roadmap reports (python pm.py <command>)

Local layout (docs/roadmaps, docs/tasks):
  roadmap [name|path]     DAG with per-task state, open decisions, fog; exit 1 if malformed

GitHub layout (.claude/prds, .claude/epics):
  init                    create .claude/prds + .claude/epics, check gh and auth
  status | standup        overview / last-24h report
  next | blocked | in-progress
  epic-list | epic-show <name> | epic-status <name>
  prd-list | prd-status
  search <query>
  body <file.md>          print a file without its frontmatter (issue bodies on sync)
  validate                frontmatter, references, cycles; exit 1 on errors

Options: --root DIR (default: current directory)
         --roadmaps-dir docs/roadmaps  --tasks-dir docs/tasks
"""


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(add_help=False)
    p.add_argument("command", nargs="?", default="help")
    p.add_argument("rest", nargs="*")
    p.add_argument("--root", default=".")
    p.add_argument("--roadmaps-dir", default="docs/roadmaps")
    p.add_argument("--tasks-dir", default="docs/tasks")
    p.add_argument("-h", "--help", action="store_true")
    a = p.parse_args(argv)
    root = Path(a.root).resolve()
    simple = {"status": cmd_status, "standup": cmd_standup, "next": cmd_next, "blocked": cmd_blocked,
              "in-progress": cmd_in_progress, "epic-list": cmd_epic_list, "prd-list": cmd_prd_list,
              "prd-status": cmd_prd_status, "validate": cmd_validate, "init": cmd_init}
    if a.help or a.command == "help":
        print(HELP)
        return 0
    if a.command in simple:
        return simple[a.command](root, a)
    if a.command in ("epic-show", "epic-status", "search"):
        if not a.rest:
            print(f"Usage: pm.py {a.command} <{'query' if a.command == 'search' else 'epic-name'}>")
            return 2
        a.name = a.query = " ".join(a.rest)
        return {"epic-show": cmd_epic_show, "epic-status": cmd_epic_status, "search": cmd_search}[a.command](root, a)
    if a.command == "body":
        if not a.rest:
            print("Usage: pm.py body <file.md>")
            return 2
        sys.stdout.write(strip_frontmatter(read(Path(a.rest[0]))))
        return 0
    if a.command == "roadmap":
        a.name = a.rest[0] if a.rest else ""
        return cmd_roadmap(root, a)
    print(f"Unknown command: {a.command}\n\n{HELP}")
    return 2


if __name__ == "__main__":
    sys.exit(main())
