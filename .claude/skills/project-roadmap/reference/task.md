# Task — create and plan one focused task

Read this when running **create-task**: turn a problem into one focused task — a grilled problem
statement, placement decisions, a short test plan and an ordered list of one-line missions —
then (interactively) run them. The tracker `docs/tasks/<slug>/progress-tracker.md` is the single
source of truth: there are no mission docs.

Communication rules for every task mode: answer first; no recaps; one status line per meaningful
step during long runs; short reports; ask only questions that change what you do next, with a
recommended option; name paths and commands exactly in backticks; say plainly what failed.

## 0. Roadmap awareness

Scan `docs/roadmaps/*/roadmap.md` before grilling.

- **Roadmap task** — the request matches an entry marked `plan: ⬜ unplanned` (by slug or clearly
  by scope):
  1. Read the **Objective** and the entry's `depends-on`.
  2. If an `## Open decisions` entry `blocks:` this task, say so and offer to resolve it first
     ([roadmap.md](roadmap.md) § 2b). Planning anyway is the user's call, never a silent default.
  3. Read `## Not yet specified`; if a patch touches this task, the grill may sharpen it.
  4. Seed the grill with the Mission Summaries of each planned upstream dep. A dep still
     unplanned → say so and ask whether to continue.
  5. Run the steps below, writing to `docs/tasks/<slug>/`.
  6. On completion flip the entry to `plan: ✅ planned`. If every task is planned and no open
     decision blocks one, set the roadmap **Status** to `Ready`.
  7. Graduate fog the grill cleared: a patch now statable as a task → `## Tasks` (`plan: ⬜`, with
     edges); one that became a question → `## Open decisions`; one past the destination →
     `## Out of scope`. Tell the user what moved.
- **Standalone** — no match: ignore roadmaps.
- **Ambiguous** — ask once: "'payments' has an unplanned task 'charge-api' — is this that task,
  or a standalone one?"

## 1. Grill — every invocation

Run a one-question-at-a-time grill (`brainstorming` skill if installed). When the user was already
specific it confirms and probes edges instead of re-asking, so it stays short. Before exiting it
covers: **problem framing, scope (in/out), behaviour (flow, data, validation, errors),
constraints, existing-code anchors.**

- **Tangents** that deserve their own task: freeze them with the `session-handoff` skill (or a
  self-contained note under `docs/handoffs/<topic>.md`), tell the user how to resume it later as a
  task, return to the grill.
- **Questions the user genuinely can't answer yet** (rare): park them (§ Unresolved questions).
  Never park on the user's behalf; anything with a sane default is a default noted in Constraints.
  Parking is an open question inside this task; a handoff is a separate task.

Proceed when every branch is resolved or explicitly parked and the user confirmed the
understanding, including any placeholders.

## 2. Project context

Read, using the project's paths:

- `UBIQUITOUS_LANGUAGE.md` and `CONTEXT.md` (or `CONTEXT-MAP.md` + the relevant per-context
  `CONTEXT.md`). Use their terms verbatim in missions.
- `docs/architecture/tech-stack.md`, including its Testing section and typecheck/lint/build commands.
- Patterns: `docs/architecture/<layer>/index.md`, then **only the topic files this task touches**.
  Legacy single files (`frontend-patterns.md` / `backend-patterns.md`): read those and suggest
  splitting them by topic once.
- `docs/adr/` for the area. Don't contradict an ADR without flagging it.
- Missing docs: skip silently and lean on the code.

Then search the code: similar implementations to mirror, modules that already own this concern,
types and services to reuse, inline logic the task would duplicate.

## 3. Placement decision

For every capability the task adds, decide where it lives:

- **Reuse** — something already does it. Call it.
- **Extend** — a module owns the concern. Add to it, behind its interface.
- **Extract** — the logic exists inline (or would get a second copy). Move it into one module
  first, point existing callers at it, then build on it.

Record each decision in `## Placement`. Every extraction becomes a **refactor mission placed
first**, `verify: build`: existing tests stay green, no new tests. Be ambitious: if the right
move is to pull a concern into its own module before building on it, plan that instead of adding
the feature inline. Never plan a second inline copy of logic that exists ("make the change easy,
then make the easy change").

Code rules every mission applies while writing (not only at review): deletion test (if removing a
line, parameter, wrapper or branch loses nothing, don't write it); no speculative generality; no
defensive checks for impossible states — validate at trust boundaries; match surrounding code;
comment only the non-obvious *why*; names in domain words; short single-purpose functions, early
returns.

## 4. UI prototype gate

If the task adds **new UI** (page, component or flow), prototype before writing missions:
disposable self-contained HTML variants in `docs/tasks/<slug>/prototype/` (gitignored), shown
side by side so the user picks one; record the pick in the tracker's `## UI Spec`. Missions
implement that spec with the project's real components and tokens. Skip for tweaks to existing
UI, backend-only work, or when the user supplied a design (Figma, screenshot, mockup).

## 5. Test plan

`## Test Plan` lists every use case worth a test, and nothing else:

- domain rules and calculations;
- critical user flows (frontend: one integration or E2E test for the main flow);
- reproduced bugs.

Each entry names its **boundary** and the **mission** that writes it. No test is written outside
this list. Styling, wiring, config and refactors are verified by typecheck, lint, build and the
existing tests. A plain feature usually needs two or three entries.

## 6. Write the tracker

`docs/tasks/<slug>/progress-tracker.md` (+ `unresolved-questions.md` only if something was
parked; never create it empty):

```markdown
# Task: Admin partial refunds

**Status**: Brainstormed
**Type**: Full-stack
**Created**: YYYY-MM-DD

## Problem
Admins can only refund whole orders; support issues partial refunds by hand in the provider console.

## Outcome
An admin refunds part of an order from the orders table, inside the refund window.

## Constraints / Notes
Only the non-obvious ones from the grill. Omit when empty.

## Unresolved Questions
⚠️ UQ-1 — refund window fixed or per-merchant? Placeholder: fixed 30 days. See unresolved-questions.md
(Omit when nothing was parked — the common case.)

## Placement
- refund calc → extract `src/billing/refund.ts` from checkout + admin (mission 1)
- refund button → reuse `ui/ConfirmButton`

## Test Plan
- UC1 partial refund past the window is rejected → service boundary (mission 2)
- UC2 admin refunds an order end to end → e2e (mission 4)

## UI Spec
Picked "Dense": inline row action, no modal. Reference: docs/tasks/admin-partial-refunds/prototype/
(Only when the prototype gate ran.)

## Missions
- [ ] Mission 1: Backend — extract refund calc into billing module — verify: build
- [ ] Mission 2: Backend — enforce refund window ⚠️ UQ-1 — verify: test (UC1)
- [ ] Mission 3: Frontend — refund row action in orders table — verify: build
- [ ] Mission 4: Full-stack — wire admin refund flow — verify: test (UC2)

## Mission Summaries
_Filled in as each mission completes._
```

Mission rules:

- One line: layer, a concrete objective in domain terms, then `— verify: test (UCn)` or
  `— verify: build`. Styling, wiring, config and refactor missions are `verify: build`.
- Simple task → one mission. Complex → logical sequential missions derived from the real code
  structure, not a template.
- Full-stack defaults to backend first (types and data exist for the frontend) unless the user
  prefers otherwise.
- Missions building on a parked question carry `⚠️ UQ-n`.
- No mission docs, no empty placeholder sections.
- Untagged missions in older trackers are treated as `verify: test`.

Status flow: `Brainstormed → Validated → In dev → Testing → Completed`.

Bad mission: `- [ ] Mission 2: do the backend`. Good: `- [ ] Mission 2: Backend — reject refunds
past the window in RefundService — verify: test (UC1)`.

## 7. Parallel groups `[pp-x]` — opt-in only

If some missions are independent (disjoint files, no shared types, none consumes another's
output), **ask** whether to tag them as a group. Never tag without a yes.

- Same tag = may run concurrently. Untagged = barrier: `1 → (2 ∥ 3) → 4`.
- Siblings touch disjoint files and never depend on each other. In doubt, keep it sequential.
- Number groups in execution order (`pp-1`, `pp-2`…). Markers combine:
  `... [pp-1] ⚠️ UQ-2 — verify: build`.

## 8. Critique and planned change map

1. Critique the missions against the domain model (`writing-plans` skill's plan critique, or a
   read-only pass of your own). Silent when sound. Resolve each pushback with the user (amend, or
   dismiss with a reason worth an ADR) and update the tracker.
2. Draw the **planned** change map (`improve-codebase-architecture` skill, change-map mode):
   `## Planned` in `docs/tasks/<slug>/change-map.md`, from the plan alone. A module no mission
   accounts for, or a mission it can't place → fix the missions now. `## Planned` is never edited
   afterwards.

## 9. Confirm

Show briefly: missions with `verify:` tags, placement, test plan, blast radius ("6 modules, 1
new"), and any placeholders with the missions that build on them. Ask to validate; on yes set
`Validated`.

Done when: tracker written and validated; roadmap entry flipped if it is a roadmap task.

## 10. Execute missions (interactive)

Set `In dev` and walk the missions top to bottom; a `[pp-x]` mission starts a group (below).

**`verify: test`** (and untagged missions):
1. Load the `test-driven-development` skill **before anything else** — the playbook drives the
   mission, not instinct.
2. Load domain docs, tech-stack Testing, the pattern topics this mission touches, relevant ADRs,
   prior Mission Summaries.
3. Write the test for the mission's Test Plan entry: meaningful red, smallest change to green,
   local refactor under the code rules.

**`verify: build`**:
1. Load the same context. 2. Implement; no new test. 3. Run typecheck, lint, build and the
existing tests closest to the change. A refactor mission leaves them green unchanged.

**Every mission:**

- Fuzzy description → grill it first.
- `⚠️ UQ-n` → read the entry and ask once whether the answer has landed. Landed → mark it
  `RESOLVED` and build the real thing. Not → build the **recorded placeholder** exactly, behind one
  named seam marked `// TODO(UQ-n): <question> — docs/tasks/<slug>/unresolved-questions.md`, test
  the placeholder naming the UQ, update the entry's **Marker** line with the path. Never fabricate
  data to route around it; if the mission can't proceed, say the question is blocking.
- UI Spec present → implement the picked variant in `prototype/` with real components and tokens.
- Focused tests only; the full suite runs once after the last mission.
- Subagent only when warranted (large surface, specialised domain); for `verify: test` load TDD in
  the parent first.
- Append the summary (skip empty bullets):

  ```markdown
  ### Mission N: [Description]
  - **Files**: changed paths
  - **Built**: what now exists
  - **Verified**: `test` — protected use case + red/green evidence | `build` — checks run
  - **Integrates with**: what later missions need
  - **Placeholders**: `UQ-n → <seam>` at `<path:line>` (only if any)
  - **Gotchas**: only real ones
  ```
- Update the agent instructions file (`CLAUDE.md`/`AGENTS.md`) only for new features or pages,
  structural changes, new tech or major API changes.
- Ask: "Mission N done. Start Mission N+1?"

### Parallel group execution

1. Load TDD in the parent if any sibling is `verify: test`. Confirm: parallel now, or one at a time?
2. Load shared context once, then spawn **one subagent per mission in a single message** (see the
   `dispatching-parallel-agents` skill). Each prompt carries: objective, `verify:` tag and Test
   Plan entry, relevant constraints and doc paths, the code rules, "touch only your own files",
   and for `⚠️ UQ-n` the entry verbatim plus "build the recorded placeholder behind a `TODO(UQ-n)`
   seam, report its path, don't edit `unresolved-questions.md`". Detail goes to
   `docs/tasks/<slug>/sub-agents-outputs/mission-N-<slug>.md`; each returns a tight summary.
3. Run the tests once in the parent; fix cross-mission breakage.
4. Append every summary, tick the group, write reported seam paths into
   `unresolved-questions.md`. **The parent is the only writer** of the tracker and that file.
5. Prompt once per group.

No subagents? Run the group's missions one after another in this session, same isolation rules
(own files only), and verify once at the end of the group.

## 11. Post-implementation

1. **Full suite** once; fix red before reviewing. Status `Testing`.
2. **Review** the task diff (`code-review` skill, interactive): apply what the user approves,
   tests green.
3. **Docs sync** (interactive): find what the diff introduced that the architecture docs don't
   capture (endpoints, patterns, deps, terms, ADR candidates) and propose **in-place** edits —
   merge into or replace the closest entry, never append; respect the project's doc budgets.
   Domain reshapes and ADRs go to `domain-modeling` / `architecture-decision-records`.
4. **Actual change map**: append `## Actual` + `## Drift` from the real commit range; walk the
   drift with the user (unplanned modules, predicted-but-untouched ones, heavier verdicts) and
   route it. It fixes nothing itself. `## Actual` heads the PR body.
5. Delete `docs/tasks/<slug>/prototype/` if it exists.
6. Status `Completed`.

Open `UQ-n` entries don't block completion: they ship as recorded placeholders. List them in the
closing message with their seams and point at extend-task to swap answers in.

## Unresolved questions (UQ) — the black box format

`docs/tasks/<slug>/unresolved-questions.md`, written only when the grill parked something:

```markdown
# Unresolved questions — admin-partial-refunds

## UQ-1 — Is the refund window fixed or per-merchant?
- **Status**: OPEN            (→ RESOLVED YYYY-MM-DD: <answer>, applied in <where>)
- **Blocked on**: finance team policy decision
- **Placeholder**: fixed 30 days
- **Marker**: `TODO(UQ-1)` at src/billing/refund.ts:14
- **If the answer differs**: per-merchant needs a `merchant.refund_window` column + admin setting (real work)
- **Missions**: 2
```

Rules: parked only with the user's agreement; one named seam per UQ; the placeholder is tested and
the test names the UQ; nobody but the user answers it; `grep -rn 'TODO(UQ-n)'` is the blast radius.

## Remember

- Path conventions first; communication and code rules always.
- Placement before missions; extractions first.
- Tests only for Test Plan entries; full suite once at the end.
- New UI gets a disposable prototype before any mission; the codebase never holds prototype code.
- `[pp-x]` and parked questions exist only because the user said yes.
