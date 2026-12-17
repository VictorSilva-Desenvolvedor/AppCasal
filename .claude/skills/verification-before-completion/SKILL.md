---
name: verification-before-completion
description: Use when about to claim work is complete, fixed, passing or ready - before committing, pushing, opening a PR, marking a task done, moving to the next task, or reporting a delegated agent's result. Requires running the verification commands fresh and reading their output before any success claim (evidence before assertions, always), and provides a build-check-fix loop that runs the repo's declared checks and tests until green without weakening tests. Triggers - "verify my change", "check my work", "run the checks", "make the tests pass", "make it green", "is it green", "are we done", "ready to ship", "it should work now", "the agent said it succeeded", "before I commit".
---

# Verification Before Completion

**Core principle:** evidence before claims, always.

**Violating the letter of this rule is violating the spirit of this rule.**

Two modes share one law:

- **Gate** (always) — before any statement that work is done, fixed, passing or ready, run the command that proves it and read the output.
- **Verify loop** (while building, before shipping) — detect the checks the repo declares, run them and the relevant tests, fix, repeat until green, then hand off with a status line. Read `reference/verify-loop.md` when running it.

## The Iron Law

```
NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE
```

If you haven't run the verification command in this message (this turn, against the current tree), you cannot claim it passes. A run from before your last edit is not fresh.

## The gate function

```
BEFORE claiming any status or expressing satisfaction:

1. IDENTIFY: What command proves this claim?
2. RUN:      Execute the FULL command (fresh, complete)
3. READ:     Full output, check exit code, count failures
4. VERIFY:   Does output confirm the claim?
             - If NO:  state the actual status with evidence
             - If YES: state the claim WITH evidence
5. ONLY THEN: make the claim

Skip any step = lying, not verifying
```

Done when: your message quotes the command and the decisive part of its output (e.g. `pytest → 128 passed, 0 failed, exit 0`).

## What each claim requires

| Claim | Requires | Not sufficient |
|---|---|---|
| Tests pass | Test command output: 0 failures | Previous run, "should pass" |
| Linter clean | Linter output: 0 errors | Partial check, extrapolation |
| Build succeeds | Build command: exit 0 | Linter passing, logs look good |
| Types check | Typecheck command: 0 errors | Build of one entry point, IDE showing no red |
| Bug fixed | Original symptom reproduced, now passes | Code changed, assumed fixed |
| Regression test works | Red-green cycle verified (revert fix → fails → restore → passes) | Test passes once |
| Agent completed | VCS diff shows the changes; you ran the checks | Agent reports "success" |
| Requirements met | Line-by-line checklist against the plan | Tests passing |
| Change is covered | A test exercises each touched source file | Suite green (it may never touch your file) |
| Ready to ship | Every check green at the exact current tree | Green before the last edit |

## Key patterns

**Tests**
```
GOOD: [run test command] [see: 34/34 pass] "All tests pass"
BAD:  "Should pass now" / "Looks correct"
```

**Regression tests (TDD red-green)**
```
GOOD: write → run (pass) → revert fix → run (MUST FAIL) → restore → run (pass)
BAD:  "I've written a regression test" (without red-green verification)
```
Revert safely: `git stash push -- <file>` then `git stash pop`, or comment out the fix; never lose the fix. See the `test-driven-development` skill.

**Build**
```
GOOD: [run build] [see: exit 0] "Build passes"
BAD:  "Linter passed" (linter doesn't check compilation)
```

**Requirements**
```
GOOD: reread the plan → create a checklist → verify each item → report gaps or completion
BAD:  "Tests pass, phase complete"
```

**Agent delegation**
```
GOOD: agent reports success → check the VCS diff (git status, git diff) → run the checks → report actual state
BAD:  trust the agent report
```

**Exit codes are evidence; pipes can hide them.** `cmd | tail` returns `tail`'s status. Use `set -o pipefail` (bash), or check `$?`/`$LASTEXITCODE` (PowerShell) right after the command, or redirect to a file and read it.

## When to apply

**Always before:**

- Any variation of a success or completion claim.
- Any expression of satisfaction.
- Any positive statement about work state.
- Committing, pushing, PR creation, task completion.
- Moving to the next task.
- Delegating to agents, and accepting their results.

**The rule applies to:** exact phrases, paraphrases and synonyms, implications of success, and any communication suggesting completion or correctness.

## The verify loop (summary)

Use it while building and before handing off to shipping (the `finishing-a-development-branch` skill). It runs checks and fixes code; it never reviews, bumps a version, edits a changelog, pushes, or opens a PR.

1. **See what will run.** Find the commands the repo declares — `python scripts/detect_checks.py` lists them (reads files only), or read CLAUDE.md/AGENTS.md, the README, CONTRIBUTING, `package.json` scripts, `pyproject.toml`, `Cargo.toml`, `go.mod`, `Makefile`, CI config. Nothing declared → say so and stop. **Never invent a command the repo does not declare.** Running repo commands is running code: in an interactive session show the commands and ask before the first run, unless the user already allowed it.
2. **Loop: run, fix, run.** Classify each result: `PASS`, `FAIL`, `UNMAPPED` (no test covers a touched file), `ZERO_RUN` (selection ran nothing), `TOO_BROAD`, `ENV`/`TIMEOUT`. Fix the code under test; rerun one check while fixing, then everything before you stop.
3. **Stop conditions.** After 5 runs, when the same failure returns twice after a fix, or on `ENV`/`TIMEOUT` — report what is still red and why. A stubborn red in your own change goes to the `systematic-debugging` skill.
4. **Hand off.** Report `READY` only when every check passed at the current tree (no edits since the last full run); otherwise `NOT READY`. Name what was not covered locally (platform tests, CI-only lanes).

Verdict handling, coverage mapping, the "pre-existing failure" rule and an optional stop-hook gate are in `reference/verify-loop.md`.

**Never weaken, skip, delete or edit a test, a checker config or a package script to get green.** No `.skip`, `xfail`, `test.todo`, `--no-verify`, lowered thresholds or `|| true`.

## Reporting status

End a verification with one status:

- **DONE** — completed with evidence valid for the final inputs; name anything reused or not independently verified.
- **DONE_WITH_CONCERNS** — completed, but list the concerns.
- **BLOCKED** — cannot proceed; state the blocker and what was tried.
- **NEEDS_CONTEXT** — missing information; state exactly what is needed.

Escalate after 3 failed attempts, on uncertain security-sensitive changes, or when scope cannot be verified. Format: `STATUS`, `REASON`, `ATTEMPTED`, `RECOMMENDATION`.

Example:

```text
STATUS: DONE_WITH_CONCERNS
REASON: lint, typecheck, build and 212 tests pass at tree 3f9c1e2 (npm run lint / tsc --noEmit / npm run build / npm test, all exit 0)
ATTEMPTED: 2 runs; fixed a type error in src/report.ts
RECOMMENDATION: e2e suite needs STATS_DB_URL and was not run locally; CI covers it
```

Before closing, note any durable learning (a project quirk, command fix or pitfall that would save 5+ minutes next time) where the project keeps them — the `compound-learning` skill, if installed, or the project's notes. If none, say "no durable learnings".

## Red flags — STOP

- Using "should", "probably", "seems to".
- Expressing satisfaction before verification ("Great!", "Perfect!", "Done!").
- About to commit, push or open a PR without verification.
- Trusting agent success reports.
- Relying on partial verification (one file's tests, one package).
- Thinking "just this once".
- Tired and wanting the work over.
- Calling a red "pre-existing" without having seen it red before your first edit.
- Editing a test or config to make it pass.
- **Any wording implying success without having run verification.**

## Rationalization prevention

| Excuse | Reality |
|---|---|
| "Should work now" | RUN the verification. |
| "I'm confident" | Confidence ≠ evidence. |
| "Just this once" | No exceptions. |
| "Linter passed" | Linter ≠ compiler. |
| "Agent said success" | Verify independently. |
| "I'm tired" | Exhaustion ≠ excuse. |
| "Partial check is enough" | Partial proves nothing. |
| "Different words, so the rule doesn't apply" | Spirit over letter. |
| "That failure was already there" | Only if it was red on your first run, before any edit. Otherwise it is yours. |
| "It needs a service I don't have, so I'll stub it" | Report the environment gap; don't stub or skip. |
| "No test covers this file, but the suite is green" | Green without coverage is not green. Add a test. |

## Verification of this skill

You applied it when every completion claim in your message is paired with the command and its decisive output from this turn, and any status other than DONE names what was not verified.
