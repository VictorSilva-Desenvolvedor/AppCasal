# ab-method handoff and create-task-from-handoff (verbatim)

> `.ab-method/structure/index.yaml` and `/create-task-from-handoff` belong to the AB Method; outside it, save in `docs/handoffs/` only if the project tracks handoffs, else in the OS temp dir.


Write a handoff document summarising the current conversation (or a specific side-topic that surfaced) so a fresh agent can continue the work without re-deriving context.

## Where to save it

**Check `.ab-method/structure/index.yaml` first** — the project's own copy if it has one; otherwise (a plugin install) the bundled default at `../../../.ab-method/structure/index.yaml` relative to this `SKILL.md`, whose paths are still relative to the project root. In an AB Method project, handoffs are a tracked artifact, not throwaway scratch — save to `docs/handoffs/[slug].md` (the location the index defines). The slug is a short kebab-case summary of the topic, e.g. `rate-limit-redis-vs-token-bucket.md`.

If the project is **not** an AB Method project (no `.ab-method/`, and none of the index's `docs/` folders — tasks, roadmaps, goals, handoffs — exist), fall back to the temporary directory of the user's OS — do not pollute the workspace.

## The spin-off-mid-grill case

The most common trigger here: you are in the middle of a `grill-with-docs` / `grill-me` session and a tangent emerges that clearly deserves its own task. **Do not derail the current grill.** Instead:

1. Write the tangent up as a handoff under `docs/handoffs/`.
2. Capture only the tangent — the question that opened it, the constraints already established, the decisions still open, and why it was deferred.
3. Tell the user: "Captured `<slug>` as a handoff — resume it any time with `/create-task-from-handoff <slug>`." Then continue grilling the original topic.

## What the document must contain

- **Goal** — what the next session is meant to accomplish (use the passed argument verbatim if given).
- **Context** — the minimum a fresh agent needs: what's been decided, what's still open, what was explicitly ruled out and why.
- **Suggested skills** — which skills the next agent should invoke (e.g. `grill-with-docs`, `tdd`). For a deferred-task spin-off, the suggested next step is `/create-task-from-handoff`.
- **References** — link to existing artifacts (PRDs, plans, ADRs, issues, commits, diffs, the parent task's `progress-tracker.md`) by path or URL. Do **not** duplicate their content.

## Rules

- Do not duplicate content already captured elsewhere — reference it by path or URL instead.
- Redact any sensitive information (API keys, passwords, PII).
- If the user passed arguments, treat them as a description of what the next session will focus on and tailor the doc accordingly.

---

## create-task-from-handoff

This skill runs the AB Method **create-task-from-handoff** workflow.

Follow the workflow defined in `.ab-method/core/create-task-from-handoff.md` exactly — it loads the handoff, continues the grill where it left off, then hands off to the standard create-task flow (project analysis → missions → TDD).

Before doing anything, check `.ab-method/structure/index.yaml`. It defines where handoffs are read from (`docs/handoffs/`) and where task documents are written. Paths are user-configurable; never hardcode them.

**Locating `.ab-method/`.** Every `.ab-method/...` path — here and inside the workflow files — is resolved in this order:

1. **The project root (the current working directory) first.** If `<project>/.ab-method/...` exists, use it. A project's own `.ab-method/structure/index.yaml` is how it customises its paths, so it always wins — check for it even when the bundled copy is right there.
2. **Only if the project has no such file** (AB Method installed as a plugin rather than with `npx ab-method`), read the bundled copy: `../../../.ab-method/` relative to this `SKILL.md`.

The bundled copy is read-only reference material. Every path the index or a workflow names (`docs/...`, `CONTEXT.md`, `UBIQUITOUS_LANGUAGE.md`, ...) is relative to the **project root** — never to the folder the bundled files live in. Never write inside that folder.
