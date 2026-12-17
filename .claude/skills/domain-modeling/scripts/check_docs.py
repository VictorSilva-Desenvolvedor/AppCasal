#!/usr/bin/env python3
"""Enforce word budgets on domain and architecture docs (stdlib only, any OS).

Checks every budgeted Markdown file under --root:
  * total words over the file's budget;
  * a prose line longer than max_line_words (tables, fenced code and ADRs exempt);
  * a "[DEPRECATED" marker (delete instead; git keeps history);
  * a task/goal/roadmap slug named in the doc (task history belongs in its tracker).

Budgets: --config <file> (JSON {"max_line_words": 60, "files": {"glob": words}}),
else a `doc_budgets:` block in .ab-method/structure/index.yaml if present,
else the defaults below. Exit 1 when any doc fails.
"""
import argparse
import json
import os
import re
import sys

DEFAULT_MAX_LINE_WORDS = 60
DEFAULT_FILES = [
    ("UBIQUITOUS_LANGUAGE.md", 3000),
    ("**/CONTEXT.md", 2000),
    ("CONTEXT-MAP.md", 800),
    ("docs/architecture/tech-stack.md", 1500),
    ("docs/architecture/*/index.md", 300),
    ("docs/architecture/**/*.md", 600),
    ("docs/adr/*.md", 1000),
]
SKIP_DIRS = {"node_modules", ".git", "dist", "build", ".next", "coverage", ".turbo",
             ".sst", ".ab-method", ".venv", "venv"}
HISTORY_DIRS = ["docs/tasks", "docs/goals", "docs/roadmaps"]


def parse_yaml_budgets(text):
    lines = text.splitlines()
    start = next((i for i, l in enumerate(lines) if re.match(r"^doc_budgets:", l)), None)
    if start is None:
        return None
    max_words, files = DEFAULT_MAX_LINE_WORDS, []
    for line in lines[start + 1:]:
        if re.match(r"^\S", line):
            break
        m = re.match(r"^\s+max_line_words:\s*(\d+)", line)
        if m:
            max_words = int(m.group(1))
        m = re.match(r'^\s+"([^"]+)":\s*(\d+)', line)
        if m:
            files.append((m.group(1), int(m.group(2))))
    return max_words, files or list(DEFAULT_FILES)


def load_budgets(root, config):
    if config:
        with open(config, encoding="utf-8") as fh:
            data = json.load(fh)
        files = data.get("files") or dict(DEFAULT_FILES)
        return int(data.get("max_line_words", DEFAULT_MAX_LINE_WORDS)), list(files.items())
    idx = os.path.join(root, ".ab-method", "structure", "index.yaml")
    if os.path.exists(idx):
        with open(idx, encoding="utf-8") as fh:
            parsed = parse_yaml_budgets(fh.read())
        if parsed:
            return parsed
    return DEFAULT_MAX_LINE_WORDS, list(DEFAULT_FILES)


def glob_to_regex(glob):
    parts = [re.escape(p).replace(r"\*", "[^/]*") for p in glob.split("**/")]
    return re.compile("^" + "(?:.*/)?".join(parts) + "$")


def walk(root):
    out = []
    for dirpath, dirnames, filenames in os.walk(root):
        rel_dir = os.path.relpath(dirpath, root).replace(os.sep, "/")
        keep = []
        for d in dirnames:
            rel = d if rel_dir == "." else rel_dir + "/" + d
            if d in SKIP_DIRS or rel in HISTORY_DIRS:
                continue
            keep.append(d)
        dirnames[:] = sorted(keep)
        for f in sorted(filenames):
            if f.endswith(".md"):
                out.append(f if rel_dir == "." else rel_dir + "/" + f)
    return out


def history_slugs(root):
    slugs = []
    for d in HISTORY_DIRS:
        p = os.path.join(root, d)
        if os.path.isdir(p):
            slugs += [e for e in sorted(os.listdir(p))
                      if "-" in e and os.path.isdir(os.path.join(p, e))]
    return slugs


def check_file(root, rel, budget, max_line_words, slug_re):
    with open(os.path.join(root, rel), encoding="utf-8", errors="replace") as fh:
        lines = fh.read().splitlines()
    problems, words, in_fence = [], 0, False
    is_adr = rel.startswith("docs/adr/")
    for i, line in enumerate(lines, 1):
        if re.match(r"^\s*(```|~~~)", line):
            in_fence = not in_fence
            continue
        count = len(line.split())
        words += count
        if is_adr or in_fence or re.match(r"^\s*\|", line):
            continue
        if count > max_line_words:
            problems.append(f"line {i}: {count} words (max {max_line_words}) - split or cut")
        if re.search(r"\[DEPRECATED", line, re.I):
            problems.append(f"line {i}: [DEPRECATED] entry - delete it, git keeps history")
        m = slug_re.search(line) if slug_re else None
        if m:
            problems.append(f"line {i}: names task `{m.group(1)}` - task history belongs in its tracker, not the docs")
    if words > budget:
        problems.insert(0, f"{words} words, budget {budget} - compact or split by topic")
    return rel, words, problems


def run(argv=None):
    ap = argparse.ArgumentParser(description="Enforce word budgets on domain and architecture docs.")
    ap.add_argument("--root", default=".", help="project root (default: current directory)")
    ap.add_argument("--config", help="JSON budgets file")
    a = ap.parse_args(argv)
    root = os.path.abspath(a.root)
    max_words, files = load_budgets(root, a.config)
    rules = [(glob_to_regex(g), w) for g, w in files]
    slugs = history_slugs(root)
    slug_re = (re.compile(r"(?<![\w/.-])(" + "|".join(map(re.escape, slugs)) + r")(?![\w/.-])")
               if slugs else None)
    results = []
    for rel in walk(root):
        budget = next((w for r, w in rules if r.match(rel)), None)
        if budget is not None:
            results.append(check_file(root, rel, budget, max_words, slug_re))
    failing = [r for r in results if r[2]]
    for rel, _, probs in failing:
        print(f"FAIL {rel}")
        for p in probs[:8]:
            print(f"    {p}")
        if len(probs) > 8:
            print(f"    ... {len(probs) - 8} more")
    print(f"\n{len(results)} docs, {sum(r[1] for r in results)} words total, {len(failing)} failing")
    return 1 if failing else 0


if __name__ == "__main__":
    sys.exit(run())
