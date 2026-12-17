---
name: project-roadmap
description: Plans and runs multi-task delivery as a dependency graph - a roadmap (or epic) of tasks with depends-on edges, open decisions and fog, each task a tracker of one-line test-or-build missions - then executes it interactively or autonomously (subagent and commit per mission, tasks in dependency order, independent ones in parallel), extends tasks and goals, reconciles plans across tasks, and optionally mirrors everything to GitHub Issues (PRD to epic to issues to parallel agents, standup/next/blocked reports, per-writer database branches). Use when the user says "create a roadmap", "break this into tasks", "plan this feature", "create a task", "start the task", "resume/continue the task", "extend the task", "extend the goal", "start the roadmap", "reconcile the roadmap", "write a PRD", "parse the PRD", "decompose the epic", "sync the epic to GitHub", "start working on issue N", "standup", "what's next", "what's blocked", "merge the epic", "found a bug in issue N".
---

# Project roadmap

A delivery system for work bigger than one prompt: **idea → roadmap (DAG of tasks) → task
(tracker of missions) → execution**, with the files as the single source of truth so any session,
human or agent can pick it up. Two layouts share one discipline:

| Layout | Files | Choose when |
|---|---|---|
| **Local** (default) | `docs/roadmaps/<name>/roadmap.md`, `docs/tasks/<slug>/progress-tracker.md` | One person or agent; plans live in the repo |
| **GitHub** | `.claude/prds/`, `.claude/epics/<name>/{epic.md,<N>.md}` + Issues | A team tracks work in GitHub Issues; humans and agents hand work back and forth |

Honour the project's own path conventions first (an index such as `.ab-method/structure/index.yaml`,
a `docs/` layout note in `CLAUDE.md`/`AGENTS.md`); the paths here are defaults, relative to the
project root. Never hardcode them over the project's.

## When to use this — and when a neighbour fits better

| Situation | Use |
|---|---|
| Several tasks with real ordering; want the whole graph before building | **this skill**, create-roadmap |
| One focused task, planned to missions and run with TDD | **this skill**, create-task → resume-task / start-task |
| One step-by-step implementation plan for a single change, no task graph | `writing-plans`, then `executing-plans` |
| Only the requirements document (PRD, EARS spec, issue, goal prompt) | `spec-writing` (this skill's GitHub layout embeds a lean PRD step) |
| Exploring an idea before anything is decided | `brainstorming` |
| One continuous objective for an autonomous loop | goal from `spec-writing`, run by `ralph-loop`; **extend-goal** here |
| Fanning out independent work right now, no tracker | `dispatching-parallel-agents` |
| Saving the session to continue later | `session-handoff` |

## Modes

| Mode | Produces / does | Read |
|---|---|---|
| **create-roadmap** | Grills once, writes `roadmap.md` (DAG, open decisions, fog, out of scope), critiques the graph, hands per-task planning prompts in dependency order. Never executes | [reference/roadmap.md](reference/roadmap.md) |
| **create-task** | Grill → context → placement → UI prototype gate → test plan → tracker with `verify:` missions → critique + planned change map → confirm → interactive execution. Roadmap-aware | [reference/task.md](reference/task.md) |
| **resume-task** | Next mission, one at a time, prompting between | [reference/execution.md](reference/execution.md) |
| **start-task** | All remaining missions autonomously: subagent + commit per mission, review/sync/change map at the end | [reference/execution.md](reference/execution.md) |
| **start-roadmap** | Verifies the whole tree, then runs each planned task like start-task in dependency order; sequential or worktrees | [reference/execution.md](reference/execution.md) |
| **extend-task / extend-goal** | Adds missions (or broadens a goal) on top of what exists; resolves parked questions; reopens roadmap entries | [reference/extend.md](reference/extend.md) |
| **reconcile** | Read-only cross-plan critic over every planned tracker before execution; silent when coherent | [reference/reconcile.md](reference/reconcile.md) |
| **GitHub layout** | PRD → epic → task files → issues → parallel streams → close/merge/bug; tracking reports | [reference/github.md](reference/github.md) |
| **database isolation** | One database per writer when parallel work writes data (Neon script or any clonable DB) | [reference/database.md](reference/database.md) |

Pick the mode from the request; ambiguous → ask once with a recommendation. Producers
(create-roadmap, create-task's planning half, extend-*) never execute; executors (resume-task,
start-task, start-roadmap) never define or reshape work.

## The fractal shape

```
roadmap ──► tasks     depends-on edges; tasks with no edge between them may run in parallel
task    ──► missions  one line each, verify: test (UCn) | verify: build; [pp-x] = opt-in parallel group
```

## Core rules (all modes)

1. **The files are the truth.** `roadmap.md` holds graph, plan and execution state; the tracker
   holds missions and summaries. A task **needs work when its tracker has any unchecked mission** —
   `status:` fields are hints. Re-invoking a mode resumes from the files.
2. **Chart only what you can see.** A sharp question you can state but not answer is an **open
   decision** (blocks the tasks it names); a patch you can't phrase yet is **fog** (blocks
   nothing); work past the destination is **out of scope** (never graduates). Only planning modes
   graduate fog into tasks.
3. **Grill before planning, never mid-run.** One question at a time, each with a recommended
   answer. Autonomous runs pass a vagueness gate first and never stop to ask.
4. **Placement before code**: reuse, extend, or extract first (extraction = a `verify: build`
   refactor mission placed before the work). Never a second inline copy.
5. **Tests only where the Test Plan put them.** `verify: test` missions go through the
   `test-driven-development` skill (loaded first); `verify: build` missions add no test and run
   typecheck/lint/build + focused tests. Focused checks per mission; the **full suite once** at the end.
6. **Unresolved questions ship as black boxes**: a placeholder the user agreed to, behind one named
   `TODO(UQ-n)` seam, tested, reported. Nobody but the user answers one.
7. **Parallelism is permission, not obligation**: `[pp-x]` tags, worktrees and parallel streams only
   with the user's yes (or an explicit invocation); siblings touch disjoint files; the parent is the
   only writer of shared trackers; tasks in `conflicts_with` or with `parallel: false` never run together.
8. **Red stops.** Never commit red work; never start a downstream task on a broken dependency;
   report which mission failed, with the output.
9. **Commit per green mission** (per group), in the repo's convention (`git log --oneline` first).
   GitHub layout: `Issue #<N>: <change>`; never `--force`.
10. **Talk like an operator**: answer first, no recaps, one status line per meaningful step, paths
    and commands in backticks, failures stated plainly.

## Without subagents, worktrees or a goal loop

Every mode works inline: run each mission (or stream) yourself in order with the same brief as a
checklist, keep the tracker update and the commit after each one, verify once per group.
Worktrees → sequential (say so). Reconcile and critiques → a dedicated read-only pass. Goal loop →
`ralph-loop` or a fresh session per iteration until the end-state check passes.

## Scripts (stdlib Python, any OS; run from the project root)

```bash
python <skill>/scripts/pm.py roadmap [name]   # DAG state per task: done / runnable / waiting / unplanned / blocked by Dn; exit 1 on cycle or unknown edge
python <skill>/scripts/pm.py next|blocked|status|standup|in-progress|epic-list|epic-show <e>|epic-status <e>|prd-list|prd-status|search <q>|validate|init|body <file>
bash   <skill>/scripts/neon-branch.sh create|cleanup <epic> [--issue N] [--parent B]   # optional, no-op without Neon
python -m unittest discover -s <skill>/scripts                                         # tests
```

Deterministic reports always come from the script — never reconstruct a status or standup by hand.

## Anti-patterns

- Wrapping a single task in a roadmap; or a roadmap whose "tasks" are missions or whole epics.
- Inventing fog, decisions or out-of-scope lines to fill sections (all are omitted when empty).
- Pre-slicing fog into tickets; parking a graph-shaping question as a UQ.
- Trusting `plan: ✅` or `status: done` without opening the tracker.
- Planning several tasks' grills in one bloated session without warning the user.
- An autonomous run that asks questions, prototypes, answers a UQ, adds tasks or edits out of scope.
- Tests outside the Test Plan; running the full suite after every mission.
- Editing `## Planned` in a change map, or back-filling it from the diff.
- Shared temp files between parallel agents; two writers on one database; printing a connection string.

## Verification — the skill worked when

- `python scripts/pm.py roadmap <name>` exits 0 and its states match the trackers;
  `python scripts/pm.py validate` exits 0 on the GitHub layout.
- Every roadmap task has a one-line scope and edges; every mission has a `verify:` tag; every UQ
  has an entry, a seam and a test.
- Executed missions each have a summary in the tracker and one green commit; the full suite ran
  once and is green; `review.md` / change-map drift / black boxes are reported when present.
- GitHub layout: every task file has a `github:` URL after sync, `depends_on` uses real issue
  numbers, the epic's progress matches closed tasks.
