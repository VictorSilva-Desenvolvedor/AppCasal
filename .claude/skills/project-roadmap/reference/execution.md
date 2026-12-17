# Execution — resume-task, start-task, start-roadmap

Read this before executing anything. Three executors, one discipline: the tracker is the truth,
tests only where the plan put them, focused checks per mission, full suite once, red stops.

| Mode | Shape | Prompts | Use when |
|---|---|---|---|
| **resume-task** | one mission at a time | asks before each mission | you want to stay in the loop |
| **start-task** | every remaining mission, a subagent each, a commit each | none unless red | the task is well defined (grilled at creation) and you'd rather review commits than missions |
| **start-roadmap** | every planned task in dependency order, each like start-task | none unless red | a roadmap's plans exist and you want it built |

Executors never define or reshape missions or tasks — that's create-task / extend-task /
create-roadmap.

## Shared: read the tracker

From `docs/tasks/<slug>/progress-tracker.md` identify: status; completed missions and summaries;
remaining missions in order with `[pp-x]` tags, `⚠️ UQ-n` markers and `verify:` tags (untagged =
`verify: test`); `## Placement`, `## Test Plan`, `## UI Spec`, Constraints / Notes; `## Planned`
in `change-map.md` (read only — never edit). Identify the task from what the user passed, else list
`docs/tasks/` and ask.

Context to load once (project paths): `UBIQUITOUS_LANGUAGE.md`, `CONTEXT.md`, `docs/adr/`,
`docs/architecture/tech-stack.md` (Testing + typecheck/lint/build commands), each layer's
`index.md` plus only the topic files touched; legacy pattern files → read them and suggest a
split once. Check `git log --oneline` for commit conventions.

## resume-task

1. Show the resume context:

   ```
   Resuming: <Task Name> (In dev)

   [x] Mission 1: [Name]
   [ ] Mission 2: [Name] — verify: build — next up
   [ ] Mission 3: [Name] — verify: test (UC1)

   Continue with Mission 2?
   ```

   Next mission in a `[pp-x]` group → show the remaining members and ask: parallel subagents, or
   one at a time? The tag records permission, not obligation.
2. **Open UQs — ask once, then move on:**

   ```
   2 open questions feed the remaining missions:
     UQ-1 Which currencies at launch?           → placeholder: USD only      (Mission 4)
     UQ-2 Refund window fixed or per-merchant?  → placeholder: fixed 30 days (Mission 6)
   Answer either now and I'll build the real thing — otherwise we ship the placeholders.
   ```

   Answered → mark `RESOLVED <date>` with the answer, drop the `⚠️ UQ-n` markers and the tracker
   line (remove the section when empty), build the real behaviour (bigger than a seam swap → use
   extend-task). Not answered → proceed on placeholders without re-asking.
3. `verify: test` → load `test-driven-development` **first**, before reading mission context,
   grilling or touching code (writing a test first is not the same thing as the playbook).
   `verify: build` skips it.
4. Load the mission context (above + its Placement lines, Test Plan entry, UI Spec and
   `prototype/` for UI missions, prior summaries).
5. Run it: vague → grill first; `⚠️ UQ-n` → recorded placeholder behind one `TODO(UQ-n)` seam with
   a test naming the UQ; `verify: test (UCn)` → red → green → refactor what you touched;
   `verify: build` → implement, run typecheck/lint/build and focused existing tests, no new test
   (an extraction leaves existing tests green). Code rules while writing; task-wide cleanup is the
   review's job. Optional subagent for a large or specialised mission (load TDD in the parent first).
   Approved `[pp-x]` group → parallel group execution ([task.md](task.md) § 10), then focused
   checks once in the parent.
6. Append the summary; ask "Mission N done. Start Mission N+1?" (one summary per mission, one
   prompt per group).
7. After the last mission: full suite once → review (`code-review`, interactive) → optional docs
   sync (interactive, in place) → actual change map + drift walk (route to
   `improve-codebase-architecture` or `domain-modeling`; never back-fill a missing `## Planned`)
   → delete `prototype/` → `Completed`.

## start-task (autonomous)

The invocation is the consent: announce and begin in the same turn — no "Proceed?".

**Pre-run gates (the only pause):**

- **Vagueness gate** — an autonomous run cannot stop to ask. A remaining mission too vague to run
  without judgment calls is grilled **before** the run, never mid-run.
- **An open UQ is not vagueness** — the placeholder was agreed; build it as recorded and keep
  going. Stop only if a `⚠️ UQ-n` mission has no entry (or no placeholder), or the entry says the
  placeholder can't carry the mission. Never answer a parked question or "improve" a placeholder.
- **No prototyping** — an autonomous run never prototypes. UI missions build to `## UI Spec` and the
  reference HTML in `prototype/`.

Announce:

```
Starting: <Task Name>

Remaining missions:
[ ] Mission 3: [Name] — verify: build
[ ] Mission 4: [Name] [pp-1] — verify: test (UC1)
[ ] Mission 5: [Name] [pp-1] — verify: build
[ ] Mission 6: [Name] ⚠️ UQ-2 — verify: test (UC2)

Open questions (building on placeholders, not stopping):
  UQ-2 Refund window fixed or per-merchant? → fixed 30 days (Mission 6)

Running now: one subagent per mission, one commit per mission (per [pp-x] group),
full suite once at the end, no prompts unless something goes red.
```

Drop the "Open questions" block when nothing is parked. Set `In dev`. Load TDD in the parent if
any remaining mission is `verify: test` (needed to judge summaries).

**The loop** — remaining missions top to bottom, no prompts:

- **Sequential mission** → one subagent whose prompt includes: objective, `verify:` tag,
  Constraints / Notes and Placement lines; the code rules; for `verify: test (UCn)` the TDD
  discipline at the boundary the plan named (red/green evidence and verification limits in the
  summary); for `verify: build` "no new test, run typecheck/lint/build + focused tests, report
  what ran"; UI Spec reference; doc paths and prior summaries; the UQ entry verbatim with the
  placeholder instruction; **"update `progress-tracker.md` yourself: check the mission and append
  its summary"**; "return a tight technical summary".
- **`[pp-x]` group** → parallel group execution, except siblings must **not** write the tracker or
  `unresolved-questions.md`: they write detail to `sub-agents-outputs/mission-N-<slug>.md` and
  return summaries; the parent checks off, appends, and fills reported `TODO(UQ-n)` paths into the
  **Marker** lines.
- **After each mission or group**: verify in the parent (focused tests + typecheck/build; for a
  group this is also the merge check). **Red stops the run**: fix forward in the parent; still red
  → stop, don't commit, don't start the next mission. Green → **commit** mission + tracker in the
  repo's convention, e.g. `feat(<task>): mission 3 — <description>` or
  `feat(<task>): missions 4-5 [pp-1] — <description>`.

No subagents in your tool? Run each mission inline with the same prompt content as a checklist,
keep the per-mission commit, and keep the tracker update after every mission.

**After the last mission:**

1. **Full suite** once (command from tech-stack). Red is a stop.
2. **Review, autonomous** (`code-review` skill): apply only safe fixes, one at a time, tests after
   each; a fix that goes red is reverted and left open; commit kept fixes as
   `refactor(<task>): post-review cleanup` (none → no commit); write `docs/tasks/<slug>/review.md`
   with every finding, applied ✅ or open ⬜ — even when clean.
3. **Docs sync, autonomous**: apply only safe in-place edits that keep the doc budget/check green;
   a delta that can't fit is reverted and deferred; commit `docs(<task>): sync architecture docs`;
   needs-judgment items (domain reshapes, ADR candidates, deferred deltas) go to `review.md` under
   **Architecture sync**.
4. **Actual change map** last (review and sync commits are part of the diff): append `## Actual` +
   `## Drift` without touching `## Planned`; commit `docs(<task>): change map`. Never prompts, never
   acts on drift, never back-fills a missing `## Planned` (records "no planned map — nothing to
   compare").
5. Delete `prototype/`; set `Completed` (last commit or a `chore` commit). Report:

```
Task completed: <Task Name>
Missions: 3, 4-5 [pp-1], 6 — <n> commits (<short hashes>)
Tests: <full-suite command> green
Review: docs/tasks/<task>/review.md — <k> applied, <m> open
Drift: platform/audit unplanned — mission 2 made every charge write an audit row
Black boxes: UQ-2 refund window → fixed 30 days, src/billing/refund.ts:14
```

Omit Drift / Black boxes when empty; when present always report them — an away user can't
reconstruct them from the log.

**On failure — stop loudly**: subagent failed, tests red, or an unresolvable merge conflict → stop
immediately, never commit red work, leave the tree for inspection, report which mission, what
failed (with output) and what was tried. Re-run start-task (or resume-task) after the fix; the
tracker carries everything forward.

## start-roadmap (autonomous)

Run `python scripts/pm.py roadmap <name>` first: it applies the same gate as below and prints each
task's state; then confirm by reading the trackers.

1. **Identify** the roadmap (name/path passed, else list `docs/roadmaps/` and ask). Read the
   Objective, tasks, edges, `plan:`/`status:`, and when present `## Open decisions`,
   `## Not yet specified`, `## Out of scope`. Build the DAG.
   **`status:` is a hint; the tracker is the truth**: a task needs work when its tracker has any
   unchecked mission — including a `done` task reopened by extend-task.
2. **Dependency-tree verification gate** — completes before a single task runs. A task is
   **runnable** only if it has a plan (`plan: ✅` **and** a tracker with missions), all its deps are
   truly done, and **no open decision `blocks:` it**. The executable set is the maximal planned
   prefix in topological order, restricted to tasks that need work. Stop loudly when:
   - a live dependency is unplanned:
     ```
     Cannot start roadmap: <Name>
     Task 'charge-api' has no plan yet, and 'checkout-ui' depends on it.
     Plan it first with create-task, then re-run start-roadmap <Name>.
     ```
   - an open decision blocks a frontier task:
     ```
     Cannot start roadmap: <Name>
     Task 'refund-api' is blocked by D1 (grilling) — fixed refund window, or per-merchant?
     Resolve it first (reference/roadmap.md § 2b), then re-run start-roadmap <Name>.
     ```
     A decision that blocks nothing on the frontier is mentioned in the announcement, not a stop.
   - a cycle, or a `depends-on` naming a task not in the roadmap (malformed).
   **Fog is never a stop**, and the run never graduates fog, adds tasks or edits `## Out of scope`;
   a finished task that sharpens fog is reported as a *candidate*. A partly planned tree is fine:
   run the planned prefix and stop cleanly where planning runs out.
3. **Announce, then start** (no "Proceed?"). Parallelism comes from the invocation:
   **sequential** (default, no git collisions) or **worktrees** (only when invoked that way or the
   user asks for parallel — never on your own; `using-git-worktrees` skill).

   ```
   Starting roadmap: <Name>   (mode: sequential | worktrees)
   Executable now: task-a → (task-b ∥ task-c) → task-d
   Not yet planned (will stop before): task-e
   Open questions (building on placeholders): checkout-ui UQ-1 currencies → USD only
   Running now — commit per mission, no prompts unless red.
   ```

   Set roadmap Status `In dev`.
4. **Execute in dependency order** — a task is eligible when all its deps are done.
   - Execution shape: where subagents can nest (e.g. Claude Code) run each eligible task in a
     **task-subagent** that runs the start-task loop and spawns mission-subagents
     (`roadmap → task-agent → mission-agents`) — keeps the orchestrator lean; go flat only for a
     trivially small roadmap. Where spawning is one level deep (e.g. Codex), go **flat**: the parent
     runs each task's loop and spawns mission-subagents. Unknown runtime → flat. No subagents →
     run each task's loop inline, sequentially.
   - Per task: `status: in-dev` → remaining missions per start-task (subagent per mission, TDD for
     `verify: test`, no new tests for `verify: build`, `[pp-x]` honoured, tracker per mission,
     commit per green mission, full suite once at task end; never prototype) → on green
     `status: done` and check its line.
   - Inherited per task from start-task: UQs built as recorded (surface all open UQs in the
     announcement and, with seam paths, in the final report; a `⚠️ UQ-n` with no entry is a
     planning gap → stop before that task); autonomous review → `review.md`; autonomous docs sync;
     actual change map + drift; `prototype/` deleted. Critic subagents follow the same nesting rule.
   - The orchestrator owes one thing tasks can't see: collect **unplanned modules across every
     task**. Several tasks reaching the same unmapped module is a locality finding for
     `improve-codebase-architecture` (or `domain-modeling` if it crosses a bounded context). Report;
     reshape nothing.
   - **Worktrees mode**: one worktree per independent eligible task, merged back in turn with the
     full suite after each merge as the integration check; an unclean merge stops the run. No
     worktree support → sequential, and say so.
   - No prompts between tasks. A reopened task runs only its unchecked missions; finished missions
     and commits stay. Fully checked again → `status: done`.
5. **Re-running after extension** — start-roadmap is re-runnable: it re-runs the gate, finds every
   task with unchecked missions (including reopened ones), executes them in dependency order (an
   extended upstream task's new missions before a downstream one's), skips genuinely done tasks.
   Extending a task does not reopen its dependents — extend them too if affected.
6. **On completion** set Status `Completed` and report (omit empty lines):

   ```
   Roadmap completed: <Name>
   Tasks: task-a, (task-b ∥ task-c), task-d — <n> commits
   Tests: <command> green
   Reviews: task-b/review.md — 2 open; task-d/review.md — 1 open
   Cross-task drift: platform/audit reached by task-b, task-c, task-d (unplanned)
   Still uncharted: fog "refund flow" likely sharpened by charge-api → create-roadmap
   ```

   Uncharted fog and open decisions are **candidates, not changes** — graduating them is the
   user's next planning session. Stopped at an unplanned frontier:

   ```
   Roadmap partially executed: <Name>
   Done: task-a, task-b, task-c
   Blocked: task-d needs task-e planned first → create-task, then start-roadmap <Name>
   ```
7. **On failure — stop loudly**: a red mission stops its task and the roadmap; never commit red
   work; never start a downstream task on a broken dependency; an unmergeable worktree stops the
   run and is left for inspection; completed tasks' commits are safe; report task, mission and the
   failing output. The user fixes or re-plans, then re-runs.

## Remember

- Confirm each runnable task's tracker truly exists — never trust `plan: ✅` alone.
- Starts on invocation; the only pre-run pause is the vagueness gate.
- Every mission in a subagent (when available); the parent verifies and commits.
- A black box is not a blocker — build the recorded placeholder; report every open UQ.
- Stopped runs resume by re-invoking the same mode; the tracker / `roadmap.md` carries the state.
- Follow the repo's commit conventions (`git log --oneline` first).
