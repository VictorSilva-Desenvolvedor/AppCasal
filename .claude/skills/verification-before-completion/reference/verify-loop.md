# The Verify Loop — build, check, fix, repeat

Read when running the verify loop: while building, after each change, and before handing off to shipping.

Scope: it runs checks and fixes code. It never reviews, bumps a version, edits a changelog, pushes, or opens a PR — that belongs to the `finishing-a-development-branch` skill (and the `ship-and-deploy` skill, if installed). Code review belongs to the `code-review` skill.

## 1. See what will run

Find the commands the repository **declares**, in this order of authority (first match wins for non-test checks):

| # | Source | Example |
|---|---|---|
| 1 | A one-line declaration in CLAUDE.md or AGENTS.md | `<!-- verify: make check -->` |
| 2 | A `## Health Stack` section with `- name: command` rows | `- lint: ruff check .` |
| 3 | Manifests | see table below |

| Manifest | Checks it declares |
|---|---|
| `package.json` | `typecheck` script, else `tsc --noEmit` when TypeScript + `tsconfig.json`; `lint` script, else Biome or ESLint when installed and configured; `build` script. Run with the repo's package manager (bun/pnpm/yarn/npm, by lockfile). |
| `pyproject.toml` | `ruff check .` when ruff is configured; `mypy .` when mypy is |
| `Cargo.toml` | `cargo check --all-targets`; `cargo clippy --all-targets` when clippy lints are configured |
| `go.mod` | `go vet ./...`; `go build -o /dev/null ./...` (`-o NUL` on Windows) |

Tests: the `test` script, `pytest`, `cargo test`, `go test ./...` — and, when the project has one, its **test selection** for the change (a mapping from source files to test files, a `--changed`/`--findRelatedTests` mode, or CI lanes).

`python scripts/detect_checks.py [repo]` prints exactly this (reads files only, runs nothing). Also read the README, CONTRIBUTING and CI config — CI is the most faithful list of what "green" means.

- `CHECKS: none` (no declaration, no manifest check, no tests) → there is nothing to run: say so and stop. **Never invent a command the repo does not declare.**
- **Consent.** Repo commands are code. In an interactive session, show the user the commands and ask before the first run. In a session launched explicitly to run repo commands (the user said so, or an autonomous run with that permission), run them. Never both skip asking and lack permission. If a declared command changes later, ask again.

Done when: you have a named list of checks and the test command, each with its source.

## 2. Loop: run, fix, run

Run every check and the selected tests. Keep one line per check — `CHECK <name> <VERDICT> <secs>` — and keep at most ~40 failing lines in view, with the full log saved to a file (e.g. `cmd > .verify-logs/<name>.log 2>&1`, in a git-ignored path). Exit 0 is green; only `PASS` is green.

| Verdict | Meaning | Do |
|---|---|---|
| `PASS` | exit 0 | nothing |
| `FAIL` | the check or a test failed | Fix the code under test. A changed source file breaking an untouched test is **your bug**, not a pre-existing one. Call a red "possibly pre-existing" only if it was already red on your **first** run this session, before any edit. |
| `UNMAPPED` | no test covers a touched source file | Add a test that does (use the `test-driven-development` skill), or record the mapping the project uses so selection picks it up. Never green when no test covers a change. |
| `ZERO_RUN` | the selected tests ran nothing (0 collected) | Fix the selector or the test file. |
| `TOO_BROAD` | the change selects a huge share of the suite (e.g. > 300 test files) | Leave the full run to CI / the shipping gate and say so. |
| `ENV` / `TIMEOUT` | missing tool, service, secret or network; ran out of time | Report it with the log line; **do not** fix the environment or work around it. A `FAIL` whose own error says a service, secret or env var is missing is the same: report it, don't stub or skip it. |

- While fixing, rerun only the failing check (`--only <name>`, or the single command); then a **full run** before you stop.
- **Never weaken, skip, delete or edit a test, a checker config or a package script to get green.** Forbidden shortcuts: `.skip(`, `xit`, `@pytest.mark.skip`/`xfail`, `test.todo(`, `#[ignore]`, `--no-verify`, lowered coverage thresholds, `|| true`, deleting an assertion.

### Stop conditions

Stop and report what is still red and why when any of these happens:

- 5 runs done;
- the same failure comes back twice after a fix;
- an `ENV` or `TIMEOUT`.

A stubborn red in your own change goes to the `systematic-debugging` skill.

## 3. Hand off

Status is about the **exact current tree**. Get a tree identifier (`git rev-parse HEAD` plus `git status --porcelain` empty, or `git stash create` / `git write-tree` for uncommitted work) and compare it with the tree of your last full green run.

- `READY tree=<id> not_covered=<lanes>` — every check passed at this tree. Print that line, name the lanes not covered locally (platform tests, CI-only jobs), and stop with "ready to ship".
- `NOT READY` — anything changed since the last full run, or anything is red: run again. **Never claim green from a stale run.**

Then report with the status protocol in `SKILL.md` § Reporting status.

## Optional: an automatic gate at the end of each turn

Some tools can block a turn from ending until a command passes (e.g. a Claude Code `Stop` hook). If yours can:

- Declare the command on one line in CLAUDE.md/AGENTS.md (`<!-- verify: npm test -->`). No declaration → no gate. The gate fails open on every absence (no file, no declaration, empty value).
- **Trust boundary:** hooks bypass the permission system, so the declared command must never run until the user explicitly trusts it for this repo — store a hash of the command per repository root and require re-trust whenever the command changes. Untrusted commands never block.
- Exit 0 lets the turn end (print a one-line reason); a blocking exit (2 in Claude Code) feeds the failure back to the agent.

Without hooks, do the same by hand: run the declared command as the last step of every turn that changed code.

## Examples of the loop's decisions

| Situation | Right call |
|---|---|
| Build fails with a type error in the file you edited | `FAIL` → fix, rerun build, then full run → `READY` |
| Only lint fails (`no console.log in library code`) | Remove the log line; don't edit the lint script |
| A focused test fails after your change to its module | Fix the code, not the test |
| A test needs `STATS_DB_URL` and fails with "missing env var" | `ENV` → report the variable; no stub, no skip; status `BLOCKED` or `DONE_WITH_CONCERNS` |
| Repo has no checks and no tests | Say "no checks or tests declared; nothing to verify" and stop; suggest adding one |
| Everything already green | Run once, report `READY tree=<id>` with the evidence |
