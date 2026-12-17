# Roadmap — create, resolve decisions, hand off

Read this when running **create-roadmap** or resolving an **open decision**. A roadmap turns a
larger idea into a dependency-ordered graph of tasks. It is the layer above a task: a task
decomposes into missions, a roadmap decomposes into tasks with explicit edges.

```
roadmap ──► tasks    (roadmap.md; depends-on edges; independent tasks parallelize)
task    ──► missions (progress-tracker.md; [pp-x] groups; untagged = barrier)
```

`create-roadmap` is a **producer**: it grills once, writes `roadmap.md`, hands back per-task
planning prompts and stops. It never executes — `start-roadmap` does that.

## When a roadmap, when not

| The work is… | Use |
|---|---|
| Several distinct tasks with real ordering (schema before the API that uses it, API before the UI that calls it) | **create-roadmap** |
| One focused task | **create-task** — never wrap one task in a roadmap |
| One continuous objective for an autonomous loop, not a graph | a goal (`spec-writing` skill, goal mode) |

Bad: a roadmap with one task "build refunds". Good: `refund-schema → (refund-api ∥ refund-emails) → refund-ui`.

## 1. Grill the idea — once — to draw the graph

Use the `brainstorming` skill's one-question-at-a-time interrogation (or ask the questions
yourself, one per message, each with your recommended answer), aimed at **decomposition**, not at
any task's internals. Grill **breadth-first**: fan out across the whole space; depth belongs to
each task's own grill later. This is the only grill in the main session.

1. **Name the destination first** — what reaching the end looks like. It goes in `## Objective`
   and fixes the scope, which is what makes "out of scope" decidable later. Settle it before
   drawing any edge.
2. Answer:
   - What are the discrete tasks? Each independently plannable and shippable — a natural
     create-task unit, not an epic and not a single mission.
   - What are the **seams**? Where does one task hand types, data or endpoints to another?
   - What **depends on** what? `A depends-on B` = B must be done before A runs.
   - Which tasks are **independent** (no edge, disjoint areas)? Parallel candidates.
3. Read `UBIQUITOUS_LANGUAGE.md` / `CONTEXT.md` (if present) so slugs and scopes use canonical
   domain terms.
4. Keep tasks coarse: one line of scope each. **No missions now.**

Done when: destination stated, every task has a one-line scope and its edges, and the user agreed.

### Chart what you can see — the rest is fog

A roadmap does not have to be complete to be correct. Charting the invisible part produces
confident-looking tasks nobody can plan — worse than admitting the fog.

| What you've got | Where it goes |
|---|---|
| A task you can scope in one line | `## Tasks` |
| A question you can phrase sharply now, whose answer shapes the graph | `## Open decisions` |
| A patch you can tell is coming but **can't phrase sharply yet** | `## Not yet specified` (fog) |
| Work consciously ruled beyond the destination | `## Out of scope` — closed, never graduates |

**Decision vs fog test: can you state the question precisely now?** (not: can you answer it). A
sharp question you can't answer is a decision; "something about refunds needs figuring out" is
fog. Don't pre-slice fog into ticket-sized pieces — one patch may graduate into several tasks, or
none. Fog only gathers *toward* the destination; past it is out of scope.

**Nothing fogged is the normal case.** Every section except `## Tasks` is omitted when empty.
Never invent fog to fill one.

### Unresolved questions belong to tasks, not to the roadmap

- **Unresolved question** — nobody can answer it yet (blocked on a person, a contract, data that
  doesn't exist). Note it in the affected task's scope line; that task's own grill parks it as
  `UQ-n` with a placeholder ([task.md](task.md) § Unresolved questions).
- **Open decision** — answerable *now* by grilling, research or a prototype; the graph can't be
  drawn until it is. Lives on the roadmap.

A question that changes the **shape of the graph** (whether a task exists, which task depends on
which) can never be parked as a UQ. Resolve it as an open decision, or stop.

## 2. Write `roadmap.md`

Path: the project's convention, default `docs/roadmaps/<name>/roadmap.md`. It is the
roadmap-level **single source of truth**, the counterpart of `progress-tracker.md` one level up.
Tasks stay in the normal `docs/tasks/<slug>/` (referenced by slug, never nested), so every task
mode still works on them.

```markdown
# Roadmap: Payments v2

**Created**: YYYY-MM-DD
**Status**: Planning

## Objective
[1–3 sentences: what reaching the end looks like. Every later session orients to this first.]

## Tasks
- [ ] **charge-schema** — tables for charges and captures
      depends-on: []
      plan: ⬜ unplanned      status: pending
- [ ] **charge-api** — create/capture charges
      depends-on: [charge-schema]
      plan: ⬜ unplanned      status: pending
- [ ] **refund-api** — partial refunds inside the window
      depends-on: [charge-schema]
      plan: ⬜ unplanned      status: pending
- [ ] **checkout-ui** — pay and refund from the app
      depends-on: [charge-api, refund-api]
      plan: ⬜ unplanned      status: pending

## Open decisions
- [ ] **D1** (grilling) — fixed refund window, or per-merchant?
      blocks: [refund-api]
- [ ] **D2** (research) — does the payment provider expose partial captures per line item?
      blocks: [charge-api, refund-api]

## Decisions
- **D3** — settled on event-sourced charges → `docs/adr/0007-event-sourced-charges.md`

## Not yet specified
- Refund flow details — depend on how `charge-api` models partial captures. Revisit once planned.

## Out of scope
- Multi-currency — past this destination; USD-only is the goal here.
```

Graph rules:

- `depends-on: []` = a root.
- Tasks with no edge between them are **independent** → parallelizable at execution.
- **DAG only.** Two tasks that depend on each other are really one task: merge them.
  `python scripts/pm.py roadmap <name>` reports cycles and edges to unknown slugs (exit 1).
- `plan:` = has a real create-task plan (`⬜ unplanned` → `✅ planned`). `status:` = execution
  (`pending` → `in-dev` → `done`). `status:` is a hint; the task's tracker is the truth.
- `## Decisions` is an **index**: one line pointing at where the answer lives. Never restate it.
- Roadmap **Status**: `Planning → Ready → In dev → Completed`. `Ready` once every task is
  `✅ planned` **and no open decision blocks a task**. Fog never holds a roadmap back; an
  unanswered blocking decision does.

## 2b. Resolve open decisions — one per session

| Type | How it resolves | With the user? |
|---|---|---|
| `grilling` (default) | One focused grill on that single question | Yes — the decision is theirs |
| `research` | Read docs, a third-party API, the codebase; hand to a subagent if you have them | No — run it and report |
| `prototype` | Build something cheap to react to: a stub, a throwaway script, or for UI disposable HTML variants side by side (never in the codebase). Link it from the decision | Yes — they react to it |
| `task` | Manual work that makes the decision *possible*: sign up for the service, provision access, move data so its shape is visible | Either — do it if you can, otherwise hand a precise checklist |

**At most one `grilling` or `prototype` decision per session** (`research` is exempt: cheap and
parallel). One per session keeps each grill sharp — the same reason each task is planned in its
own session.

When a decision resolves:

1. Put the answer where it belongs — an **ADR** if it clears the bar (hard to reverse, surprising,
   a real trade-off; `architecture-decision-records` skill), a **term** in `CONTEXT.md`
   (`domain-modeling` skill), or the affected task's **scope line**. The roadmap is an index.
2. Move the line from `## Open decisions` to `## Decisions`, one line, **pointing** at the answer.
3. **Graduate the fog it cleared**: each now-specifiable patch becomes a task (or a new open
   decision) and leaves `## Not yet specified`. Several, one or none.
4. If the answer shows a task or decision lies **past the destination**, move it to
   `## Out of scope` with one line of why — don't resolve it on the route.

**Graduation is a planning act.** create-roadmap and create-task may graduate fog and add tasks;
start-roadmap never does — an autonomous run that invents tasks mid-flight is a run nobody
approved. It reports graduation candidates instead.

## 2.5 Critique the graph before per-task planning

Run the task graph past the domain model (the `writing-plans` skill's plan critique, or a
read-only critic subagent; without subagents, do it yourself in a separate pass). At roadmap
level the pushbacks are graph-shaped:

- a `depends-on` edge that crosses a documented seam the wrong way;
- two "independent" tasks that actually share a domain concept;
- a task mis-scoped as an epic or as a single mission;
- a slug that reinvents a canonical term.

Advisory and silent when sound ("No objections."). Resolve real pushback with the user (redraw an
edge, re-scope or rename a task, move work to the right context) and update `roadmap.md`.

## 3. Plan each task — dependency order, own session

Plan **foundational-first**: a task is planned only after its dependencies are, so its grill
builds on their real plans and mission summaries. Walk the DAG topologically (roots first).

For each task hand the user a ready-to-paste create-task prompt seeded with:

- the slug and one-line scope;
- the roadmap **Objective**;
- names + mission summaries of its already-planned upstream deps;
- "this task belongs to roadmap `<name>`" (so create-task recognises it and flips `plan:` to ✅).

Example prompt:

```
Use the project-roadmap skill, create-task mode, for roadmap task `refund-api` (roadmap: payments-v2).
Scope: partial refunds inside the window.
Objective: Merchants charge and refund from the app; USD only.
Upstream planned: charge-schema — Mission Summaries: tables `charges`, `captures`; `Money` type in src/billing/money.ts.
```

Two ways to run it:

- **Fresh session per task (recommended).** Deep, isolated grilling and clean context each.
- **Inline in this session (discouraged — warn first).** Several grills in one context bloat it and
  degrade later grills. Say so explicitly and do it only if the user insists.

The user may plan as many or as few now as they want — start-roadmap verifies plans exist and stops
cleanly where planning runs out.

## 4. Hand off

```
Roadmap created: Payments v2
Tasks: 4 (1 planned, 3 unplanned)
Graph: charge-schema → (charge-api ∥ refund-api) → checkout-ui

Open decisions: 2 — D1 (grilling) blocks refund-api, D2 (research) blocks charge-api, refund-api
Fog: 1 area not yet specified (refund flow)

Plan the remaining tasks with the prompts above (fresh session each),
then run start-roadmap payments-v2 to execute in dependency order.
```

Drop the "Open decisions" / "Fog" lines when empty; when present, say which tasks they block — a
blocked task can't be planned, so the decision comes first.

Recommended once all tasks are planned: **reconcile** ([reconcile.md](reconcile.md)) before
start-roadmap. Where the graph critique judged the coarse DAG, reconcile checks the actual missions
line up.

Done when: `roadmap.md` written, prompts delivered in dependency order, nothing executed.

## Staying in sync with create-task

create-task is **roadmap-aware** ([task.md](task.md) § 0): for an entry marked `plan: ⬜`, it
seeds its grill with the Objective and upstream summaries and flips `plan:` to ✅ when the
tracker is written. Nobody hand-edits the roadmap after planning a task.

## Remember

- Check the project's path conventions first (an index file such as `.ab-method/structure/index.yaml`
  or `docs/` layout notes); never hardcode paths when the project declares its own.
- One decomposition grill, breadth-first. Destination first.
- A sharp unanswered question is an open decision; a patch you can't phrase is fog; neither is a
  task. An incomplete roadmap that says so beats a complete-looking one built on guesses.
- Fog graduates; out-of-scope never does — redrawing the destination is a fresh roadmap.
- Coarse tasks, no missions. DAG, not a list. Plan foundational-first. Producer only.
