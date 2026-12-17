# Extend — extend-task and extend-goal

Read this when work grows after planning: requirements change, scope grows, follow-up work
surfaces, or a parked question (UQ) finally gets answered.

## extend-task — add missions to an existing task

1. **Identify** the task (ask; list `docs/tasks/` if unsure). Show current missions with `verify:`
   tags (untagged = `verify: test`) and status; note `## Placement`, `## Test Plan`, `## UI Spec`.
2. **Resolving a UQ — swapping the black box.** If `unresolved-questions.md` has `OPEN` entries,
   show them with their shipped placeholders:

   ```
   Open questions:
     UQ-1 Which currencies at launch?  → shipped placeholder: USD only, src/billing/currency.ts:8
   ```

   This is the main reason tasks get extended. When the user is resolving one:
   1. **Grill the answer** — late answers bring their own branches.
   2. **Size the swap** with the entry's *If the answer differs* line:
      - **Constant swap** — the seam takes the real value, the placeholder test becomes the real
        test, the `TODO(UQ-n)` goes. One mission, or none if it's a one-liner done here.
      - **Real work** — the answer changes the shape: draft proper missions;
        `grep -rn 'TODO(UQ-n)'` gives the blast radius.
   3. **Close the entry**: `RESOLVED <date>`, the answer, where it was applied. Keep the entry; drop
      the `⚠️ UQ-n` markers and the tracker's Unresolved Questions line (remove the section when
      empty).
   4. **Consider an ADR** when the answer is hard to reverse, surprising and a real trade-off
      (`architecture-decision-records` skill).

   Extending for other reasons never obliges the user to resolve anything. Never resolve one on
   their behalf.
3. **Gather requirements**: clear → draft missions; vague → grill first (read domain docs and code
   so missions land in canonical terms).
4. **Plan the new missions** with the same steps as create-task ([task.md](task.md)), scoped to the
   new work:
   - **Placement** — reuse / extend / extract per capability, a line in `## Placement`; an
     extraction is a refactor mission placed **before** the missions that build on it, `verify: build`.
   - **Test Plan** — append new use cases (`UCn` numbering continues); everything else `verify: build`.
   - **Prototype gate** — new UI (not a tweak, not a supplied design, not backend-only) → prototype
     before finalising; the pick updates `## UI Spec`.
5. **Append missions** — continue numbering, every mission with a `verify:` tag, no mission docs:

   ```markdown
   ## Missions
   - [x] Mission 1: ... — verify: test (UC1)
   - [ ] Mission 2: ... — verify: build
   - [ ] Mission 3: Extract refund calc into billing module — verify: build   ← NEW
   - [ ] Mission 4: Enforce refund window — verify: test (UC3)                ← NEW
   ```

   Optional `[pp-x]` on new independent missions (same rules as create-task § 7); they may also join
   a **pending** group they're independent of. Never tag without asking; continue from the highest
   tag; never retag completed or running groups.
6. **Status**: `Completed` → `Validated` (or `In dev` if work on the new missions started).
   **Roadmap task → reopen it there too**: if the slug is in `docs/roadmaps/*/roadmap.md`, flip its
   entry `status: done → pending` and uncheck its line (leave `plan: ✅`); a `Completed` roadmap
   goes back to `In dev`. Downstream tasks are not auto-reopened — extend them too if affected.
7. **Critique the new missions** against the domain model (existing ones as context); silent when
   sound; resolve pushback (amend, or dismiss with a load-bearing reason → ADR) before continuing.
8. **Extend the planned change map** with a dated block:

   ```markdown
   ## Planned (extension 1) — YYYY-MM-DD, missions 3–4
   ```

   **Never edit the original `## Planned` or merge into it** — each block is the prediction made at
   that moment; drift is computed against their union. The extension reaches a module the original
   never named → ask whether this is still one task (a handoff to a new task is often the honest
   answer). No `change-map.md` → skip; never back-fill one.
9. **Confirm**: "Added N missions. Start Mission X?" Standalone task → resume-task (TDD for
   `verify: test`, no new test for `verify: build`). Roadmap task → resume-task here, or re-run
   start-roadmap to execute every extended task in dependency order.

Done when: missions appended with tags, placement/test plan/UI spec updated, roadmap entry
reopened if any, dated change-map block appended if the task has one.

## extend-goal — broaden an autonomous-loop goal

A goal (`docs/goals/<name>/goal.md` + `progress-tracker.md`, created with the `spec-writing` skill's
goal mode) is one continuous objective for an autonomous loop, not a graph. extend-goal is a
**producer**: it updates the goal files and stops; the loop executes.

1. **Identify** the goal ("Which goal should we extend?"; list `docs/goals/`).
2. **Read the state**: `goal.md` (objective, measurable end state, constraints, **Black boxes**),
   `progress-tracker.md` (the **Notes** log: what the earlier run discovered and implemented),
   `unresolved-questions.md` if present. Then **check the code**: the Notes are a record, not a
   guarantee — confirm what genuinely exists so the extension builds on reality.
3. **Grill — every invocation** (a vague extension handed to an autonomous loop burns tokens). One
   question at a time, canonical terms from `UBIQUITOUS_LANGUAGE.md` / `CONTEXT.md`. Pin down:
   - what the extension adds;
   - the **new measurable end state** — verifiable (a command exits 0, a build is clean, a route
     returns 200). Can't name one → keep grilling;
   - **feedback loops** — existing ones still apply, plus new steering signals (a new test command,
     a visual check);
   - new constraints.

   **Open black boxes — offer, don't force**: surface `OPEN` entries with their placeholders at the
   start (an extension is a natural moment for a late answer). Resolving one follows extend-task
   step 2; then drop it from `goal.md`'s Black boxes. Still open → carry the section forward
   unchanged so the next loop is briefed.

   Proceed when every branch is resolved (or parked with an approved placeholder **and** the new
   end state doesn't depend on it), everything above is concrete, the end state is verifiable by a
   command or observable check, and the user confirmed.
4. **Update `goal.md` in place** — never a second goal file. It states the new Objective and
   Measurable end state, carries forward and extends Feedback loops and Constraints, keeps the
   Context, Progress tracking and Keep going until blocks, and adds:

   ```markdown
   ## Already implemented
   [What the earlier run completed and verified. The loop treats this as done and builds on it.]
   ```

   Sourced from the Notes and the confirmed code state.

   Goal file shape (for reference): `# Goal`, `## Objective` (one line), `## Measurable end state`
   (exact command or check), `## Feedback loops` (check — what pass/fail means — action on failure;
   a red loop takes priority over new scope; focused tests per iteration, full suite in the end
   state), `## Constraints` (real ones only), `## Black boxes` (only if parked: build the
   placeholder behind one `TODO(UQ-n)` seam, test it, never answer it, stop and say so if blocked),
   `## Context` (doc paths to read, code anchors to mirror), `## Progress tracking` (append only
   important non-obvious discoveries to the Notes — no narration, no checklist), `## Keep going
   until` (the end state holds; loop, fix, re-verify).
5. **Keep the same `progress-tracker.md`** — never reset it; the Notes carry forward and the next
   run keeps appending. Update its `**Status**` line if appropriate.
6. **Hand off**:

   ```
   Goal extended: docs/goals/<goal-name>/goal.md

   Paste the updated goal.md into your autonomous loop (/goal or equivalent) again. It builds on
   what is already implemented and keeps going until the new measurable end state holds.
   ```

   No `/goal` command in your tool? Use the `ralph-loop` skill, or paste `goal.md` as the opening
   prompt of a fresh session and re-run until the end-state check passes.

Principles: always grill; update in place; build on, don't rebuild; Notes carry forward; no
checklist — the loop runs until the measurable end state holds; name the exact verification command.
