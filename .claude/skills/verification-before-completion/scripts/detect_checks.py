#!/usr/bin/env python3
"""List the verification commands a repository declares. Reads files only; runs nothing.

Order of authority (first match wins for non-test checks):
  1. A `verify:` declaration line in CLAUDE.md or AGENTS.md, e.g. `<!-- verify: npm test -->`
     (the gstack form `gstack:verify:` is accepted too).
  2. A `## Health Stack` section in CLAUDE.md/AGENTS.md with `- name: command` rows.
  3. Manifests: package.json scripts / typescript / biome / eslint, pyproject.toml (ruff, mypy),
     Cargo.toml (cargo check, clippy), go.mod (go vet, go build).
The test command is reported separately (package.json "test", pytest, cargo test, go test).
Never invents a command: a tool is listed only when the project declares it.

Usage: python detect_checks.py [repo_root]
Output: one line per check `CHECK <name> <command>  (<source>)`, then `TESTS <command>  (<source>)`
or `CHECKS: none ...`. Exit 0 always (3 when nothing is declared).
"""
from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

DECL = re.compile(r"^[ \t]*(?:<!--[ \t]*)?(?:gstack:)?verify:[ \t]*(.*)$")


def _read(p: Path) -> str | None:
    try:
        return p.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError):
        return None


def declared_verify(text: str) -> str | None:
    for line in text.splitlines():
        m = DECL.match(line)
        if not m:
            continue
        cmd = m.group(1).split("-->")[0].replace("`", "").rstrip()
        return cmd or None
    return None


def health_stack(text: str) -> list[tuple[str, str, str]]:
    lines = text.splitlines()
    try:
        start = next(i for i, l in enumerate(lines) if re.match(r"^##\s+Health Stack\s*$", l))
    except StopIteration:
        return []
    out: list[tuple[str, str, str]] = []
    seen: dict[str, int] = {}
    for line in lines[start + 1:]:
        if re.match(r"^#{1,2}\s", line):
            break
        m = re.match(r"^\s*[-*]\s*([A-Za-z0-9_-]+)\s*:\s*(.+?)\s*$", line)
        if not m:
            continue
        name, cmd = m.group(1).lower(), m.group(2).replace("`", "")
        if name in ("test", "tests"):
            continue
        seen[name] = seen.get(name, 0) + 1
        if seen[name] > 1:
            name = f"{name}-{seen[name]}"
        out.append((name, cmd, "Health Stack"))
    return out


def package_manager(root: Path) -> tuple[str, str]:
    if (root / "bun.lockb").exists() or (root / "bun.lock").exists():
        return "bun run", "bunx"
    if (root / "pnpm-lock.yaml").exists():
        return "pnpm run", "pnpm exec"
    if (root / "yarn.lock").exists():
        return "yarn", "yarn"
    return "npm run", "npx"


def manifest_checks(root: Path) -> list[tuple[str, str, str]]:
    checks: list[tuple[str, str, str]] = []
    pkg_text = _read(root / "package.json")
    if pkg_text:
        try:
            pkg = json.loads(pkg_text)
        except ValueError:
            pkg = {}
        scripts = pkg.get("scripts") or {}
        deps = {**(pkg.get("dependencies") or {}), **(pkg.get("devDependencies") or {})}
        run, exe = package_manager(root)
        if scripts.get("typecheck"):
            checks.append(("typecheck", f"{run} typecheck", "package.json"))
        elif "typescript" in deps and (root / "tsconfig.json").exists():
            checks.append(("typecheck", f"{exe} tsc --noEmit", "tsconfig.json"))
        if scripts.get("lint"):
            checks.append(("lint", f"{run} lint", "package.json"))
        elif "@biomejs/biome" in deps and any((root / f).exists() for f in ("biome.json", "biome.jsonc")):
            checks.append(("lint", f"{exe} biome check .", "biome.json"))
        elif "eslint" in deps and any(re.match(r"^(eslint\.config\.[cm]?[jt]s|\.eslintrc(\..+)?)$", f) for f in os.listdir(root)):
            checks.append(("lint", f"{exe} eslint .", "eslint config"))
        if scripts.get("build"):
            checks.append(("build", f"{run} build", "package.json"))
    py = _read(root / "pyproject.toml")
    if py:
        if re.search(r"\bruff\b", py):
            checks.append(("lint", "ruff check .", "pyproject.toml"))
        if re.search(r"\bmypy\b", py):
            checks.append(("typecheck", "mypy .", "pyproject.toml"))
    cargo = _read(root / "Cargo.toml")
    if cargo is not None:
        checks.append(("build", "cargo check --all-targets", "Cargo.toml"))
        if re.search(r"^\[(workspace\.)?lints\.clippy\]", cargo, re.M) or any((root / f).exists() for f in ("clippy.toml", ".clippy.toml")):
            checks.append(("lint", "cargo clippy --all-targets", "Cargo.toml"))
    if (root / "go.mod").exists():
        null = "NUL" if os.name == "nt" else "/dev/null"
        checks.append(("vet", "go vet ./...", "go.mod"))
        checks.append(("build", f"go build -o {null} ./...", "go.mod"))
    seen: set[str] = set()
    return [c for c in checks if not (c[0] in seen or seen.add(c[0]))]


def test_command(root: Path) -> tuple[str, str] | None:
    pkg_text = _read(root / "package.json")
    if pkg_text:
        try:
            t = (json.loads(pkg_text).get("scripts") or {}).get("test")
        except ValueError:
            t = None
        if isinstance(t, str) and t.strip() and "no test specified" not in t:
            return f"{package_manager(root)[0]} test", "package.json"
    py = _read(root / "pyproject.toml") or ""
    if "pytest" in py or (root / "pytest.ini").exists():
        return "pytest", "pyproject.toml/pytest.ini"
    if (root / "Cargo.toml").exists():
        return "cargo test", "Cargo.toml"
    if (root / "go.mod").exists():
        return "go test ./...", "go.mod"
    return None


def detect(root: Path) -> tuple[list[tuple[str, str, str]], tuple[str, str] | None]:
    for doc in ("CLAUDE.md", "AGENTS.md"):
        text = _read(root / doc)
        if text is None:
            continue
        cmd = declared_verify(text)
        if cmd:
            return [("verify", cmd, f"{doc} verify:")], test_command(root)
    for doc in ("CLAUDE.md", "AGENTS.md"):
        text = _read(root / doc)
        if text:
            stack = health_stack(text)
            if stack:
                return stack, test_command(root)
    return manifest_checks(root), test_command(root)


def main(argv: list[str]) -> int:
    root = Path(argv[1] if len(argv) > 1 else ".").resolve()
    checks, tests = detect(root)
    if not checks and not tests:
        print("CHECKS: none (no verify: line, Health Stack section, manifest check or test command); nothing to run")
        return 3
    for name, cmd, src in checks:
        print(f"CHECK {name} {cmd}  ({src})")
    if tests:
        print(f"TESTS {tests[0]}  ({tests[1]})")
    else:
        print("TESTS none declared")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
