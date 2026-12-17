# Subagent-driven mode

Execute the plan by dispatching a **fresh implementer subagent per task**, a
**task review (spec compliance + code quality)** after each, and a **broad
whole-branch review** at the end.

**Why subagents:** you delegate tasks to agents with isolated context. By crafting
their instructions and context precisely, you keep them focused. They never inherit
your session's context or history — you construct exactly what they need. This
also preserves your own context for coordination.

**vs. inline mode:** fresh subagent per task (no context pollution) instead of one
context doing every task; a review after each task instead of only at the end;
costs a fresh context per task and per review (inline: one context plus one final
reviewer). Both run in this session, share the plan workspace and ledger, and never
pause between tasks.

**No subagent tool?** Use inline mode. Never fabricate a dispatch. (A second
terminal session or another model's CLI can stand in for the *reviewer* seats —
`reference/cross-model.md` — but then you hand it files, not your history.)

## Per-task flow

```dot
digraph sdd {
  "Record BASE; task-brief" [shape=box];
  "Dispatch implementer (templates/implementer-prompt.md)" [shape=box];
  "Implementer asks questions?" [shape=diamond];
  "Answer, add context" [shape=box];
  "Implementer implements, tests, commits, self-reviews" [shape=box];
  "Status DONE?" [shape=diamond];
  "reference/handling-reports.md" [shape=box];
  "review-package; dispatch task reviewer" [shape=box];
  "Spec ✅ and quality approved?" [shape=diamond];
  "Fix loop (re-read reference/fix-loop.md)" [shape=box];
  "Ledger: complete; mark task done" [shape=box];
  "Record BASE; task-brief" -> "Dispatch implementer (templates/implementer-prompt.md)";
  "Dispatch implementer (templates/implementer-prompt.md)" -> "Implementer asks questions?";
  "Implementer asks questions?" -> "Answer, add context" [label="yes"];
  "Answer, add context" -> "Implementer implements, tests, commits, self-reviews";
  "Implementer asks questions?" -> "Implementer implements, tests, commits, self-reviews" [label="no"];
  "Implementer implements, tests, commits, self-reviews" -> "Status DONE?";
  "Status DONE?" -> "reference/handling-reports.md" [label="no"];
  "reference/handling-reports.md" -> "Dispatch implementer (templates/implementer-prompt.md)" [label="re-dispatch"];
  "Status DONE?" -> "review-package; dispatch task reviewer" [label="yes"];
  "review-package; dispatch task reviewer" -> "Spec ✅ and quality approved?";
  "Spec ✅ and quality approved?" -> "Ledger: complete; mark task done" [label="yes"];
  "Spec ✅ and quality approved?" -> "Fix loop (re-read reference/fix-loop.md)" [label="no"];
  "Fix loop (re-read reference/fix-loop.md)" -> "Ledger: complete; mark task done" [label="addressed, or parked at the cap"];
}
```

## Model selection

Use the least powerful model that can handle each role, to save cost and time.

| Role | Model |
|---|---|
| Mechanical implementation (isolated functions, clear spec, 1–2 files; plan text contains the complete code = transcription + testing) | cheapest tier |
| Single-file mechanical fixes | cheapest tier |
| Integration and judgment (multi-file coordination, pattern matching, debugging); implementers working from prose descriptions | standard / mid tier |
| Architecture, design, broad codebase understanding | most capable |
| Task reviews | scaled to the diff's size, complexity and risk; mid-tier is the floor; a subtle concurrency change earns the top tier |
| Scoped re-reviews of small fix diffs | cheap-to-mid tier |
| Fix-loop escalation (rounds 4–5) | at least one tier above the implementer that got stuck |
| Final whole-branch review | most capable available, not the session default |

**Always specify the model explicitly.** An omitted model inherits your session's
model — often the most capable and most expensive — which silently defeats this
table. **Turn count beats token price:** wall-clock and context cost scale with
turns, and the cheapest models routinely take 2–3× the turns on multi-step work,
costing more overall. Complexity signals: 1–2 files with a complete spec → cheap;
multiple files with integration concerns → standard; design judgment or broad
understanding → most capable. Without per-dispatch model choice in your tool, note
it once and use what you have.

## Context hygiene

- Everything you paste into a dispatch — and everything a subagent prints back —
  stays resident in your context and is re-read on every later turn. **Hand
  artifacts over as files.**
- **Small same-shape work:** read `reference/batching.md` before dispatching it.
- **Waiting on dispatched subagents:** never poll a wait interface with short
  timeouts, and never sit in one silent open-ended wait. While you have local work
  (ledger updates, packaging the next review, reading reports) keep working; results
  arrive on their own. When genuinely idle, wait in bounded stretches (5–10 minutes
  where your platform allows) and between stretches post one status line and
  reconcile your live children: list them and chase any that finished without
  reporting. A stuck or lost child is then noticed within minutes, not at the end.

## 1. Dispatch the implementer

Record BASE (`git rev-parse HEAD`) before dispatching — the review package and
fix-round diffs need it. Then:

```bash
python <skill-dir>/scripts/plan_run.py task-brief PLAN_FILE N
```
It extracts the task's full text to `<workspace>/task-N-brief.md` and prints the
path. (`task-start` does brief + BASE in one call.) Your dispatch contains:
1. one line on where this task fits in the project;
2. the brief path, introduced as "read this first — it is your requirements, with
   the exact values to use verbatim";
3. interfaces and decisions from earlier tasks that the brief cannot know (and any
   ledger ruling on them);
4. your resolution of any ambiguity you noticed in the brief;
5. the report-file path and the report contract.

Rules:
- Exact values (numbers, magic strings, signatures, test cases) appear **only in
  the brief**. Never make a subagent read the whole plan file.
- **Report file** named after the brief (`task-N-brief.md` → `task-N-report.md`).
  The implementer writes the full report there and returns only status, commits, a
  one-line test summary and concerns.
- A dispatch describes one task, not the session's history. Do not paste
  accumulated summaries ("state after Tasks 1–3") — a real session's dispatch hit
  42k characters of which 99% was pasted history. A fresh subagent needs its task,
  the interfaces it touches and the global constraints. Nothing else.
- The dispatch carries the **no-subagents contract** (it is in the template): the
  implementer never dispatches subagents — not helpers, and never a reviewer.
  Every reviewer a worker spawned in real sessions duplicated the task review the
  controller dispatched anyway.
- If an earlier task parked a finding in the area this task touches, carry a
  pointer to that ledger entry.
- Record the implementer's agent identity from the dispatch result — fix-loop
  rounds 1–3 resume this agent.
- **Never dispatch multiple implementation subagents in parallel on the same
  tree** (conflicts). Parallelism is the parallel-waves mode, with its own
  contract (`reference/parallel-waves.md`).
- Pick a generic subagent type (one whose whole brief is your prompt); never a
  specialist whose own role prompt, output format or tool limits would replace or
  narrow yours. Omit permission-mode overrides so the user's settings apply.

Template: `templates/implementer-prompt.md`.

## 2. Handle the report

- **DONE:** generate the review package and dispatch the task reviewer:
  ```bash
  python <skill-dir>/scripts/plan_run.py review-package PLAN_FILE BASE HEAD
  ```
  BASE is the commit recorded before dispatching — never `HEAD~1`, which silently
  drops all but the last commit of a multi-commit task.
- **Any other status** (DONE_WITH_CONCERNS, NEEDS_CONTEXT, BLOCKED): read
  `reference/handling-reports.md` and follow it, every time.
- Questions from the implementer (before or mid-task): answer clearly and
  completely; don't rush it into implementation.

## 3. Review the task

Per-task reviews are task-scoped gates; the broad review happens once at the end.
**Never skip the task review, never accept a report missing either verdict** (spec
compliance AND task quality). Implementer self-review never replaces it.

- Hand the reviewer its diff **as a file** — the review package. Without the
  script: `git log --oneline`, `git diff --stat` and `git diff -U10` for the range,
  redirected to one uniquely named file. The output never enters your own context.
  Never dispatch a task reviewer without a diff file.
- **Reviewer inputs:** three paths — the same brief file, the report file, the
  review package — plus the global constraints that bind the task.
- The global-constraints block is the reviewer's attention lens. Copy the binding
  requirements verbatim from the plan's Global Constraints or the spec: exact
  values, exact formats, stated relationships between components ("same layout as
  X", "matches Y"). The template already carries the process rules (YAGNI, test
  hygiene, review method).
- Do not add open-ended directives ("check all uses", "run race tests if useful")
  without a concrete, task-specific reason.
- Do not ask a reviewer to re-run tests the implementer already ran on the same
  code — the report carries the test evidence.
- **Do not pre-judge findings.** Never tell a reviewer to ignore or not flag a
  specific issue. If you think a finding would be a false positive, let it be raised
  and adjudicate it in the loop. If your prompt contains "do not flag", "don't treat
  X as a defect", "at most Minor" or "the plan chose" — stop: you are pre-judging,
  usually to spare yourself a review loop.
- "⚠️ Cannot verify from diff" items → `reference/cannot-verify.md` before marking
  the task complete.

Template: `templates/task-reviewer-prompt.md`.

## 4. The fix loop
Triggers on spec ❌, any Critical/Important finding, or a ⚠️ item confirmed as a real
gap. Read `reference/fix-loop.md` and follow it — again before every round.

## 5. Complete the task
When the review is clean — or every open finding is parked with a ruling at the
cap — append in the same message as your other bookkeeping:
- `Task <N>: complete (commits <base7>..<head7>, review clean)`
- `Task <N>: complete (commits <base7>..<head7>, <K> parked)` after a tripped breaker

Mark the task complete and move on. Never move to the next task while the review
has open Critical/Important issues that are neither fixed nor parked-with-ruling.

## 6. Final review
When every task is complete, read `reference/final-review.md` and follow it.
