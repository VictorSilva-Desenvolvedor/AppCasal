---
name: executing-plans
description: Executes a written implementation plan (or a concrete, sized work request) end to end — task by task, test-first, with a durable progress ledger that survives context compaction, rulings instead of stalls, per-task or whole-branch review, and a hand-off to finishing the branch. Three modes - inline (you implement every task, one fresh review at the end), subagent-driven (fresh implementer per task plus a spec-and-quality reviewer, fix loop with a cap) and parallel waves (independent units dispatched together, orchestrator integrates and commits). Use when the user says "execute the plan", "implement the plan", "run the plan", "go", "start Task 1", "continue/resume the plan", "build this from the spec", "subagent-driven development", "dispatch implementers", or after writing-plans hands off. Also use to resume a half-done plan from its ledger, or when an orchestrator needs implementation plus local verification only (return-to-caller).
---

# Executing Plans

The plan already did the thinking. Execute it exactly, prove each step with a
test you watched fail and then pass, and leave a record that survives your own
forgetting.

**Core principle:** brief = spec for the task · ledger = memory · TDD = per-task
gate · a fresh reviewer = the second pair of eyes. Every mode keeps all four; the
modes only differ in who implements and how often a fresh context reviews.

## The rules that hold in every mode

1. **Continuous execution.** Do not pause between tasks to ask "should I
   continue?" or post progress summaries. Execute every task in the plan.
   **Narration:** between tool calls, narrate at most one short line — the ledger
   and the tool results carry the record.
2. **Rulings, not stalls.** Conflicts, ambiguities, plan defects, a cap you would
   have asked to exceed — decide them. The spec is the binding authority, the
   plan is its argument, your judgment settles what neither answers. Record each
   decision in the ledger as
   `Ruling: <what you decided> — <why> — <what it costs if wrong>` and keep going.
   Deviating from the plan without a ledgered ruling is a decision made in secret.
3. **Only four things stop you** — then stop and ask:
   - an irreversible or destructive operation;
   - a security-sensitive action;
   - a side effect outside this worktree that norms say you ask about first
     (a merge, a push to a shared branch, a publish, a deploy);
   - a plan so broken that every path forward is a guess.
4. **Never start on main/master** (or the real default branch) without the
   user's explicit consent in this session. Use the `using-git-worktrees` skill or
   a feature branch.
5. **Do not commit or publish anything the user did not offer.** Pre-existing
   dirty files and unpushed commits are not yours (see `reference/intake-and-workspace.md`).
   Stage and commit by path (`git add -- <files>` + `git commit -F msg -- <files>`);
   a bare `git commit` can absorb the user's index and is forbidden.
6. **Narration:** at most one short line between tool calls. The ledger and the
   tool results carry the record.
7. **Never fabricate a dispatch.** If your tool has no subagents, you are in
   inline mode — say so, do not pretend a reviewer ran.

## Choose the mode

```dot
digraph mode {
  "Input?" [shape=diamond];
  "Plan sufficient?" [shape=diamond];
  "Units independent\n(Parallel Safety Check)?" [shape=diamond];
  "Subagent tool AND user wants\nper-task review, or plan is long?" [shape=diamond];
  "Clarify, or route to writing-plans / brainstorming" [shape=box];
  "Inline mode" [shape=box];
  "Subagent-driven mode" [shape=box];
  "Parallel waves" [shape=box];
  "Input?" -> "Plan sufficient?" [label="plan / spec / sized prompt"];
  "Input?" -> "Clarify, or route to writing-plans / brainstorming" [label="vague or large prompt"];
  "Plan sufficient?" -> "Clarify, or route to writing-plans / brainstorming" [label="no"];
  "Plan sufficient?" -> "Units independent\n(Parallel Safety Check)?" [label="yes"];
  "Units independent\n(Parallel Safety Check)?" -> "Parallel waves" [label="several independent units\n+ isolation or wave contract"];
  "Units independent\n(Parallel Safety Check)?" -> "Subagent tool AND user wants\nper-task review, or plan is long?" [label="chained / uncertain"];
  "Subagent tool AND user wants\nper-task review, or plan is long?" -> "Subagent-driven mode" [label="yes"];
  "Subagent tool AND user wants\nper-task review, or plan is long?" -> "Inline mode" [label="no / user chose inline"];
}
```

| Mode | Who implements | Review | Cost | Pick when |
|---|---|---|---|---|
| **Inline** | you, in this context | one fresh whole-branch review at the end | one context + one reviewer | user chose inline; no subagent tool; mostly mechanical, fully specified plan (runs well on a mid-tier model — tell the user so) |
| **Subagent-driven** | fresh implementer per task | spec + quality reviewer per task, fix loop, final review | a fresh context per task and per review | user wants a gate on every task; plan long enough that late tasks would run on a compacted context |
| **Parallel waves** | several fresh workers at once | orchestrator inspects, verifies and commits each result; final review | more tokens, less wall-clock | the dependency layer has ≥2 units that pass the Parallel Safety Check |

All modes share the same workspace and ledger format, so a plan can change
executor mid-flight and the new one resumes from the same ledger. Tightly coupled
tasks with no plan → go back to `writing-plans` (or `brainstorming`).

Other entry shapes — read the reference first:
- bare work prompt (no plan), tracker ticket, blank input ("latest plan"),
  "proceed" after a plan in this conversation → `reference/intake-and-workspace.md`;
- non-code deliverable (`execution: knowledge-work`) → `reference/non-code-execution.md`;
- an orchestrator wants implementation + local verification only →
  `reference/return-to-caller.md`;
- the plan ships as several PRs → `reference/multi-pr-delivery.md`;
- the user wants another model/CLI to write the code → `reference/cross-model.md`.

## Setup (every mode) — done when the ledger exists and the pre-flight table is in it

1. **Workspace.** Confirm a writable git checkout on a feature branch or worktree
   (`using-git-worktrees`). Record the pre-work scope:
   `git status --short --untracked-files=all` and `git log origin/<default>..HEAD`.
2. **Plan workspace + ledger.** Run, by absolute path, from the working tree you
   are executing in:
   ```bash
   python <skill-dir>/scripts/plan_run.py workspace PLAN_FILE
   ```
   It prints this plan's git-ignored directory (`<repo-root>/.plan-runs/<plan-basename>/`),
   home to every artifact for THIS plan: ledger, briefs, reports, review packages.
   Another plan's directory is never yours to read or write.
3. **Resume check.** If `<workspace>/progress.md` exists, read
   `reference/resuming.md` before anything else. After compaction trust the ledger
   and `git log` over your recollection — controllers that lost their place have
   re-dispatched entire completed task sequences, the single most expensive
   failure observed.
4. **Create the ledger** with its identity as the first line:
   `# Plan-run ledger — plan: <plan file path>`. `git clean -fdx` destroys the
   workspace (it is ignored scratch); if that happens, recover from `git log`.
5. **Read the plan once** (size the read for long plans — `reference/intake-and-workspace.md`),
   note its context, Global Constraints, Review Focus, `Execution note`s,
   `Deferred to Implementation` questions and Scope Boundaries. Create a task per
   plan task in your task-list tool (TodoWrite, `update_plan`, …; without one,
   the ledger is the list — do not simulate a list in chat). If the plan names a
   spec, read it: conflicts inside the plan resolve against it. No reachable spec
   → ledger note: rulings made without one are provisional.
6. **Load `test-driven-development` now**, before Task 1. It governs every step of
   every task; a plan that already says "write the failing test first" does not
   exempt you from reading it.
7. **Pre-flight scan** (`reference/preflight.md`): one ledger row per pair of
   tasks that share a file or interface and one per task for internal
   consistency; rule on each conflict before Task 1. Nothing shared → the single
   line `Pre-flight: no shared interfaces`.
8. **Already done?** If a task's work already exists and meets its Verification
   (shipped on an earlier branch or session), verify it, ledger it, and move on —
   never silently re-implement.

## Inline mode — the task loop

Everything you print and every tool result stays in your context for the rest of
the session: redirect long test output to a file in the workspace and read its
tail; read a brief, not the whole plan. Bookkeeping rides along with work — a
ledger append in the same call as the commit, never in a call of its own.

### 1. Take the task — done when you have read the brief and recorded BASE
```bash
python <skill-dir>/scripts/plan_run.py task-start PLAN_FILE N
```
Prints the brief path and BASE (the commit the task's review range is cut from).
Read the brief for every task, including ones you "remember": memory is a
summary, the brief has the exact values, signatures and test cases. Mark the
task in progress.

### 2. Work the steps — done when every `Expected:` line was compared with real output
Follow the plan's steps in their RED-GREEN order under `test-driven-development`.
A test step is written first and run first; watching it fail is a step, not a
formality — a test that passes before the implementation exists is a finding
about the test. For each command step, run it, read the output, compare:

| Outcome | Action |
|---|---|
| Matches `Expected:` | next step |
| **The code is wrong** | `systematic-debugging`: find the cause; never patch the symptom to make the output match. Two fixes for the same failing check did not work → stop patching, name the assumption both relied on, check it |
| **The plan is wrong** (step contradicts the spec, interface from an earlier task does not match, command cannot work) | rule on the smallest change that satisfies the spec, ledger `Task <N>: Ruling: <finding> — <decision and why> — <cost if wrong>`, continue. Later tasks touching that interface read the ruling from the ledger |

Commit as the plan's commit steps say (Conventional Commits unless the project
says otherwise; message in a file, path-limited commit). A task may span several
commits; BASE — never `HEAD~1` — is what the review range is cut from. Build
what was asked and nothing more (`reference/implementation-loop.md` § Build what
was asked); keep plan IDs (U3, R7, KTD2) out of the files you write.

### 3. The completion contract — all true, with evidence from this session
- Every test the brief names exists, ran in this task, and you read the output.
- The final test run for the task passed — `task-done` is that run.
- Every `Expected:` line was compared against real output.
- Every deviation from the brief has a `Ruling:` line in the ledger.
- Anything outside the task's own files that it touches (callers, hooks,
  observers, other interfaces exposing the changed behavior) still works — the
  System-Wide Test Check in `reference/implementation-loop.md`.

`verification-before-completion` governs the claim. A missing item means the task
is not complete: finish it.

### 4. Complete the task
```bash
python <skill-dir>/scripts/plan_run.py task-done PLAN_FILE N BASE -- <test command> [args...]
```
Runs the task's test command, keeps the full output in the workspace, prints the
tail and — only if it passes — appends
`Task <N>: complete (commits <base7>..<head7>, tests: <command> → <result>)`.
A failing run records nothing. Then mark the task complete and take the next.

**Without Python or the script:** do the same by hand — `git rev-parse HEAD`
before the task; run the tests redirected to `<workspace>/task-N-tests.log`;
append the completion line only after a green run.

## Subagent-driven mode

Fresh implementer subagent per task (never inheriting your history — you
construct exactly what it needs), a task reviewer that returns two verdicts
(spec compliance AND quality) after each, a capped fix loop, and one broad final
review. Read `reference/subagent-driven.md` before the first dispatch: model
selection, dispatch contents, report handling, the review gate, waiting on
children. Templates: `templates/implementer-prompt.md`,
`templates/task-reviewer-prompt.md`, `templates/re-review-prompt.md`.
Before every fix round re-read `reference/fix-loop.md`.

Non-negotiables of this mode: never skip the task review; never accept a review
missing either verdict; implementer self-review never replaces it; never
dispatch two implementers in parallel on a shared tree; never fix findings
yourself in the controller session; a worker that spawns its own reviewer is a
defect to flag.

## Parallel waves

Read `reference/parallel-waves.md` before scheduling: Parallel Safety Check,
isolated vs shared-workspace wave contract, dispatching a whole wave in one
response, integration in dependency order by the orchestrator (workers never
make canonical commits), and abort criteria. Cap at ~3–5 workers. Uncertainty
about one unit serializes that unit, not its layer.

## Final review — done when Critical/Important findings are fixed or ruled on

Build the package for the whole branch and review from the file it prints:
```bash
python <skill-dir>/scripts/plan_run.py review-package PLAN_FILE MERGE_BASE HEAD
# MERGE_BASE = where the branch started, e.g. $(git merge-base main HEAD)
```

- **With a subagent tool:** dispatch a reviewer on the **most capable available
  model** (specify it explicitly — an omitted model inherits the session's), using
  the reviewer prompt of the `code-review` skill (or `templates/final-reviewer-prompt.md`),
  with the package path, plan and spec paths, the plan's Review Focus verbatim,
  and a pointer to the ledger's `Ruling:`, `parked` and `minor (deferred)` lines.
  This is the one fresh context an inline run buys — never skip it or replace it
  with your own read of the diff.
- **Without a subagent tool:** perform that review yourself against the package
  as a separate pass after the last task's ledger line, write
  `Final review: self-review (no subagent tool)` to the ledger, and say so in your
  final message — an author's self-review is weaker, and the user decides whether
  it is enough before merge. (A second session or another model's CLI counts as a
  fresh reviewer — see `reference/cross-model.md`.)

Then follow `reference/final-review.md`: re-grade every finding by effect (what a
reasonable person using the software gets), rule on the reviewer's "declined to
judge" list, put Critical/Important through ONE fix pass (inline: each fix
RED→GREEN + green suite; subagent-driven: one fix subagent + one scoped
re-review), send Minors to the ledger as deferred, and never run a second pass.

## Finish

1. Collect every ledger line containing `Ruling:` into your final message under
   **"Rulings I made"** (in order, each with its cost if wrong) and every
   `minor (deferred)` / `parked` line under **"Deferred minors"**. Both lists are
   exhaustive — they are the only place decisions taken on the user's behalf
   reach them.
2. When the final review is clean and its fixes are committed, delete this plan's
   workspace directory (the git history is the record now). Sibling directories
   belong to other plans: leave them.
3. Hand off to `finishing-a-development-branch` (it runs the code-review gate,
   commit/PR and cleanup; `reference/shipping.md` lists what the hand-off must
   carry). In return-to-caller mode, return the structured result instead.

## How to verify this skill worked
- `progress.md` has the identity line, the pre-flight table or line, one
  `Task <N>: complete` line per task, every ruling, and a final-review line.
- `git log BASE..HEAD` per task matches the ledger ranges; the suite is green.
- The final message lists "Rulings I made" and "Deferred minors" (or says none).
- `python -m unittest discover -s scripts` passes inside the skill folder (tests
  for `plan_run.py`).

## Red flags — stop and correct

- About to ask "should I continue?" — only the four stops stop you.
- Writing code before reading the brief, or implementation before watching the test fail.
- Deviating from the plan with no `Ruling:` line.
- Marking a task done from "the diff looks right" without the test output.
- A review range computed from `HEAD~1`.
- Committing with `git add .` / `git commit -a`, or committing the user's pre-existing changes.
- Pasting prior-task history into a dispatch; making a subagent read the whole plan.
- Skipping the final review because "inline already removed per-task reviewers".
- Fixing Minors "while you're in there".

## Common rationalizations

| Excuse | Reality |
|---|---|
| "I remember what Task N says" | You remember a summary. The brief has the exact values. Read it. |
| "The plan's code is right, skip watching the test fail" | A test you never saw fail proves nothing. It is one step. Run it. |
| "I'll run the full suite at the end instead of per step" | Per-step runs show which step broke it. The end-of-task run is the contract, not a substitute. |
| "The plan is wrong here, I'll just do the right thing" | Do the right thing and ledger the ruling. Unledgered deviation is a decision made in secret. |
| "I'll write the ledger lines after a few tasks" | Compaction does not wait. One line per task, in the same message as the commit. |
| "Let me check in before the next task" | They chose this to spend less. Progress prompts spend their time. Only the four stops stop you. |
| "I read my own diff carefully; the final reviewer is redundant" | Same author, same blind spots. The reviewer is the only fresh context the run buys. |
| "Tests should pass, the change was trivial" | "Should" is not evidence. The contract requires the command and its output. |
| "Subagents are slow and expensive, I'll skip the final review too" | Inline already removed the per-task reviewers. One review of the whole branch is the floor, not the ceiling. |
| "The reviewer said Minor, so it's Minor" | The label graded the spec's silence. Grade what the person gets. Re-grade, then gate. |
| "The fix is obvious, no failing test needed" | The failing test is the only proof the finding was real and is now gone. Without it you have a diff and a hope. |
| "I'll fix the minors too while I'm in there" | Each is a test, a fix and a suite run nobody asked for. Ledger them; the user decides. |
| "Close enough on spec compliance" | Reviewer found spec gaps = not done. Fix, or hit the cap and adjudicate. |
| "I'll fix it myself, dispatching is overhead" | Controller fixes pollute your context and skip review. Resume the implementer. |
| "One more round will converge" | Past the cap, rounds don't converge — the failure is structural. Adjudicate and route. |
| "The reviewer will just find something new anyway" | Scoped re-reviews verify fixes; they cannot wander. New findings on untouched code go to the ledger. |
| "This finding is obviously wrong, I'll drop it" | You adjudicate only at the cap, and every ruling is a ledger entry. Silent discards are forbidden. |
| "The fix was small, skip the re-review" | Unreviewed fixes are how regressions land. Every round ends with a scoped re-review. |
| "Reviews slow the loop down" | The loop without reviews is unverified churn. |
| "Ledger bookkeeping is overhead" | The ledger is what survives compaction. |
| "The implementer spawned its own reviewer — free extra assurance" | A duplicate seat on the same diff; the task review is the gate. Flag it. |
| "Parallel is risky, I'll serialize the whole plan" | Blanket caution never justifies it; serialize exactly the units that contend. |
| "The worker said it changed files X and Y" | Reported paths are a hint. Inspect the actual tree before committing. |
| "This plan is big, let's do units 1–3 this session" | Do not re-scope into human-time phases; fresh workers handle context pressure. Too big → say so and send it back to `writing-plans`. |

## References
- `reference/intake-and-workspace.md` — input triage, bare prompts, sizing, branch and pre-work scope, task list, project rules.
- `reference/implementation-loop.md` — evidence strategy, build what was asked, test discovery, system-wide check, commits, simplify, UI checks, settled decisions.
- `reference/subagent-driven.md`, `reference/handling-reports.md`, `reference/cannot-verify.md`, `reference/batching.md`, `reference/fix-loop.md` — subagent-driven mode.
- `reference/parallel-waves.md` — scheduling and integrating waves.
- `reference/preflight.md`, `reference/resuming.md`, `reference/final-review.md`.
- `reference/shipping.md` — quality checks, review gate, applying findings, residual work, tracker deferral, hand-off.
- `reference/multi-pr-delivery.md`, `reference/non-code-execution.md`, `reference/return-to-caller.md`, `reference/cross-model.md`.
- `templates/` — implementer, task reviewer, re-reviewer, final reviewer, external worker, design-sync prompts, worker result schema.
