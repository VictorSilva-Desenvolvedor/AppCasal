# Return-to-caller mode

Enter when the input starts with `mode:return-to-caller` (an outer orchestrator —
e.g. a plan → work → review → ship pipeline — wants implementation and local
verification only). Read this when triage enters the mode, and again right before
returning if its text is no longer in context (after compaction).

**What this mode does:** implementation and local verification only — including
simplify-as-you-go — then returns a structured result. It still makes the canonical
commit for each completed unit (a work statement counts as one unit: commit it before
returning); the caller commits only what remains. A multi-PR plan is built on one
branch; the caller splits it. The result ends this skill, not the turn: the caller's
next step follows in the same session.

**What it never does:** final simplify, code review, PR creation, CI watching,
babysitting or any other shipping step; asking the user (where standalone would ask or
route to planning, return `status: blocked`); editing a pre-existing dirty file (return
blocked naming it).

**Grammar** (validated before any workspace action): optional carriers after the
token, in this fixed order — one compact JSON object prefixed `implementation_engine:`
with exactly four fields (`mode`: `prefer|require`; `target`: the external model/CLI;
`model`: string or `null`; `source`: non-empty provenance string), then one run id
prefixed `implementation_run:` (safe id `^[A-Za-z0-9._-]{1,128}$` with at least one
non-period). Reject malformed JSON, missing/extra fields, bad types, unsafe ids,
out-of-order or duplicate carriers. The rest is the plan path or a sized work
statement (executed as a bare prompt, never routed back to planning). A run carrier
means recovery wins (`reference/cross-model.md` § Recovery).

## Result fields
- `status`: `complete` | `blocked` | `failed`
- `plan_path` (or `null` for a work statement — "the plan" below then means the statement)
- `changed_files`, `u_ids_attempted`, `u_ids_completed` (the plan's unit IDs, if any)
- `verification_results`
- `verification_evidence`: one entry per attempted behavior-bearing unit, plus any
  non-behavioral unit where tests were intentionally skipped — unit, `behavior_changed`,
  `existing_tests_inspected`, `tests_added_or_changed`, tests used unchanged, red failure
  or characterization observed, commands/results, exception reason. For subagent units
  it comes from each worker's report, not reconstructed from the diff.
- `implementation_engine_binding`, `requested_route`, `actual_route`,
  `requested_model`, `actual_model` (`unverified` without a trustworthy receipt),
  `requested_effort`, `fallback_reason`, `run_id`, `source_kind`, `source_digest`,
  `unit_receipts`, `plan_checkpoint` — see `reference/cross-model.md`
- `blockers` (every named blocker, or `[]`; stop early only for a named blocker — a
  finished intake or a progress point is not one)
- `recovery_path` (preserved run/workspace location, or `null`)
- `settled_decision_conflicts`: each settled decision hit, the evidence, and how it was
  routed (proceeded-and-flagged vs. blocker); `[]` when none
- `behavior_change`
- `simplified_through` (only when a simplify pass ran: the commit it covered)
- `standalone_shipping_skipped: true`

Native execution without a binding: write the route fields in one line without
explanation — `actual_route: native`, and `implementation_engine_binding`,
`requested_route`, `requested_model`, `requested_effort`, `fallback_reason`, `run_id`,
`source_digest`, `unit_receipts`, `plan_checkpoint` all `null`. Do not compute digests
or build receipts for such a run.

## Before `status: complete`
Behavior-bearing work has verification evidence or a deliberate exception. Re-open the
plan and re-check its active units, verification section and Definition of Done
against the diff (context may have been compacted). Remove code from approaches that
did not pan out. If an earlier same-plan run implemented code but omitted evidence,
inspect the existing work, complete the evidence, and return without re-implementing.

## If this file cannot be read
After planning or implementation created state: preserve every changed file, commit,
workspace and record, and return the minimum blocked result — `status: blocked`,
`plan_path`, `run_id` when known, `changed_state`, `blockers` naming the missing
reference, `recovery_path`. Never erase partial state, report success, or fall into
the standalone shipping path. Before any mutation: stop.
