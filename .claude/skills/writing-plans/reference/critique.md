# Critique the plan against the domain model (pre-implementation gate)

Stress-test a **drafted plan** against the project's domain model **before** any code is written.
This step produces **pushbacks, not suggestions** — it never gold-plates a plan that is already sound.

> **Silence is the expected outcome.** A plan that speaks the canonical language and respects the
> documented decisions gets a one-line "No objections." Do not manufacture concerns to look thorough.

"The plan" is the drafted task list (this skill's plan), a roadmap's phase/task graph (project mode),
or whatever the user pastes in (standalone use: "critique this plan").

## 1. Load the domain model

Find where the project keeps it first: a project index/config that names the paths wins (paths are
user-configurable). Then read only what exists; skip missing files silently (don't flag them or offer
to create them):

- glossary / ubiquitous language (`UBIQUITOUS_LANGUAGE.md`, `CONCEPTS.md`, `GLOSSARY.md`);
- context docs (`CONTEXT.md`, or `CONTEXT-MAP.md` + each `src/<context>/CONTEXT.md`);
- decision records (`docs/adr/`, `docs/decisions/`);
- architecture notes (`docs/architecture/tech-stack.md`, each layer's `index.md`) — open a topic file
  only when the plan touches it.

Nothing exists? Say "No domain model found — critique skipped" in one line and move on.

## 2. Run ONE read-only domain critic

With subagents: spawn a single `domain-critic` with the plan verbatim, the files from step 1, and the
rule that it is **read-only** — it returns pushbacks as text and edits nothing. Isolating it keeps the
critique out of the planning context. Without subagents: do the pass yourself in a fresh section of
your notes, reading only the plan and those files, and apply the same rules.

**Fire ONLY on a genuine conflict**, one of:

| Conflict | What it looks like |
|---|---|
| Terminology drift | The plan names a concept differently from the glossary/context doc, or reuses a canonical term for a new meaning |
| Wrong bounded context | Work placed in the wrong context, or a unit that straddles a documented boundary |
| Contradicts an ADR | Reverses a recorded decision *and* the friction is real enough to reopen it. Cite `ADR-NNNN` |
| Bad graph seam (roadmap) | A `depends-on` edge crosses a seam the wrong way, two "independent" tasks share a domain concept, or a task is mis-scoped (an epic, or a single step dressed as a task) |
| Reinvents a named concept | Introduces a new abstraction for something the domain model names |

For each, return **What** (the task/decision), **Conflicts with** (exact term / context section /
`ADR-NNNN`), **Why it matters** (concrete cost, not taste), **Suggested resolution**.

Good pushback:
> "Task 3 calls it `archiveOrder`, but the glossary defines archiving as retention only — this task
> also stops billing, which is **Cancellation**. Rename to `cancelOrder` so the code matches the
> domain, or the two concepts will blur across the codebase."

Bad pushback (out of scope, not anchored): "Task 3 could use a faster data structure." / "Consider
adding more tests."

**A parked question is not a gap.** If the plan carries open-question markers (e.g. `⚠️ UQ-n`,
"Deferred to implementation", "Open Questions"), pass the recorded questions to the critic as context.
A recorded black box is a *decision the user made* — to ship a placeholder rather than guess — so the
critic must not fire on "this task is underspecified" or "the answer to UQ-1 should be X". It fires only
if the **placeholder itself** conflicts with the domain model: it contradicts an ADR, quietly redefines a
canonical term, or the parked question is a terminology question wearing a behaviour costume (those are
not parkable — they belong in the glossary). A marker with no matching entry is worth one line: the plan
claims a black box that isn't recorded anywhere.

**Out of scope:** implementation quality, performance, tests, code style, "you could also…" ideas —
anything not anchored in the domain model. Those belong to the post-implementation `code-review` skill.
With nothing anchored, the critic returns exactly:
`No objections — the plan is consistent with the domain model.`

## 3. Surface pushbacks — advisory, never blocking

Bring the pushbacks back into the planning session. The user resolves each their way:

- **Accept** → amend the plan (rename, re-scope, fix the edge, move contexts) right there.
- **Dismiss** → drop it. If the dismissal rests on a **load-bearing reason** a future planner would need
  in order not to re-raise it, offer to record an ADR (context, decision, consequences). Skip ephemeral
  ("not now") and self-evident reasons.

When a resolution sharpens a term, update the glossary/context doc inline, in its existing format.

If the critic returned "No objections," say so in one line and move on. Don't pad it.

This is a **single-pass, silent-by-default gate** — one critic, real conflicts only, then straight back
to the workflow. A full interactive re-grill of the design belongs to the `brainstorming` skill.
