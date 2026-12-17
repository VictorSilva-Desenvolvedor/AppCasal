#!/usr/bin/env python3
"""Small ADR helper: next number, new file from the template, rebuild the index.

Stdlib only; works on Windows, macOS and Linux.

    python adr.py next  [--dir docs/adr]
    python adr.py new   "Use PostgreSQL over MongoDB" [--dir docs/adr] [--status proposed] [--date YYYY-MM-DD]
    python adr.py index [--dir docs/adr] [--check]

`new` never overwrites an existing file. `index --check` exits 1 when README.md is
out of date (useful in CI).
"""
from __future__ import annotations

import argparse
import datetime as _dt
import re
import sys
import unicodedata
from pathlib import Path

ADR_FILE = re.compile(r"^(\d{4})-[a-z0-9-]+\.md$")
TITLE = re.compile(r"^#\s*ADR-(\d{4}):\s*(.+?)\s*$", re.MULTILINE)
STATUS = re.compile(r"^\*\*Status\*\*:\s*(.+?)\s*$", re.MULTILINE)
DATE = re.compile(r"^\*\*Date\*\*:\s*(.+?)\s*$", re.MULTILINE)
INDEX_HEADER = (
    "# Architecture Decision Records\n\n"
    "| ADR | Title | Status | Date |\n"
    "|-----|-------|--------|------|\n"
)
TEMPLATE = Path(__file__).resolve().parent.parent / "templates" / "adr-template.md"


def slugify(title: str, limit: int = 60) -> str:
    norm = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode()
    slug = re.sub(r"[^a-z0-9]+", "-", norm.lower()).strip("-")
    return (slug[:limit].rstrip("-")) or "decision"


def adr_files(adr_dir: Path) -> list[Path]:
    if not adr_dir.is_dir():
        return []
    return sorted(p for p in adr_dir.iterdir() if p.is_file() and ADR_FILE.match(p.name))


def next_number(adr_dir: Path) -> int:
    nums = [int(ADR_FILE.match(p.name).group(1)) for p in adr_files(adr_dir)]
    return (max(nums) + 1) if nums else 1


def parse(path: Path) -> dict:
    text = path.read_text(encoding="utf-8")
    num = ADR_FILE.match(path.name).group(1)
    t = TITLE.search(text)
    s = STATUS.search(text)
    d = DATE.search(text)
    return {
        "num": num,
        "file": path.name,
        "title": t.group(2) if t else path.stem[5:].replace("-", " "),
        "status": s.group(1) if s else "unknown",
        "date": d.group(1) if d else "",
    }


def render_index(adr_dir: Path) -> str:
    rows = [parse(p) for p in adr_files(adr_dir)]
    body = "".join(
        f"| [{r['num']}]({r['file']}) | {r['title'].replace('|', '/')} | {r['status']} | {r['date']} |\n"
        for r in rows
    )
    return INDEX_HEADER + body


def cmd_new(adr_dir: Path, title: str, status: str, date: str) -> Path:
    adr_dir.mkdir(parents=True, exist_ok=True)
    num = next_number(adr_dir)
    path = adr_dir / f"{num:04d}-{slugify(title)}.md"
    if path.exists():  # defensive: never overwrite
        raise FileExistsError(path)
    tpl = TEMPLATE.read_text(encoding="utf-8")
    text = (
        tpl.replace("ADR-NNNN: [Decision Title]", f"ADR-{num:04d}: {title}", 1)
        .replace("**Date**: YYYY-MM-DD", f"**Date**: {date}", 1)
        .replace(
            "**Status**: proposed | accepted | deprecated | superseded by ADR-NNNN",
            f"**Status**: {status}",
            1,
        )
    )
    with open(path, "x", encoding="utf-8", newline="\n") as fh:
        fh.write(text)
    return path


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ("next", "new", "index"):
        sp = sub.add_parser(name)
        sp.add_argument("--dir", default="docs/adr")
        if name == "new":
            sp.add_argument("title")
            sp.add_argument("--status", default="proposed")
            sp.add_argument("--date", default=_dt.date.today().isoformat())
        if name == "index":
            sp.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    adr_dir = Path(a.dir)
    if a.cmd == "next":
        print(f"{next_number(adr_dir):04d}")
        return 0
    if a.cmd == "new":
        print(cmd_new(adr_dir, a.title, a.status, a.date))
        return 0
    want = render_index(adr_dir)
    readme = adr_dir / "README.md"
    have = readme.read_text(encoding="utf-8") if readme.exists() else ""
    if a.check:
        if have.replace("\r\n", "\n") != want:
            print(f"{readme} is out of date; run: python adr.py index --dir {adr_dir}", file=sys.stderr)
            return 1
        return 0
    adr_dir.mkdir(parents=True, exist_ok=True)
    with open(readme, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(want)
    print(readme)
    return 0


if __name__ == "__main__":
    sys.exit(main())
