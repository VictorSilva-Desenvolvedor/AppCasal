# Mode `autoplan` — all reviews, one approval gate

Run the full ceo, design, devex and eng reviews over one plan, **at full interactive
depth**, answering the intermediate questions with six principles, and surface only
taste decisions and user challenges at one final gate. One command, fully reviewed
plan out.

## The six decision principles

1. **Choose completeness** — ship the whole thing; pick the approach covering more edge cases.
2. **Boil lakes** — fix everything in the blast radius (files the plan modifies + direct importers). Auto-approve expansions that are in the blast radius AND < 1 day of AI-assisted effort (< 5 files, no new infra).
3. **Pragmatic** — two options fix the same thing? pick the cleaner one, in seconds.
4. **DRY** — duplicates existing functionality? reject; reuse.
5. **Explicit over clever** — a 10-line obvious fix beats a 200-line abstraction.
6. **Bias toward action** — merge > review cycles > stale deliberation; flag concerns, don't block.

Tiebreakers: ceo phase P1 + P2 dominate; eng phase P5 + P3; design phase P5 + P1.

## Decision classification

- **Mechanical** — one right answer; decide silently (run the outside reviewer: yes;
  run evals: yes; reduce scope on a complete plan: no).
- **Taste** — reasonable people disagree; decide with the recommendation, surface at the
  gate. Sources: close approaches; borderline scope (in radius but 3–5 files, or unclear
  radius); outside-voice disagreements with a valid point.
- **User Challenge** — the native and outside reviewers *both* recommend changing the
  user's stated direction (merge, split, add or remove features/workflows), or a
  premise is clearly wrong. **Never auto-decide.** At the gate give: what you said, what
  both recommend, why, blind spots, cost of being wrong; flag agreed security or
  feasibility risks. The user's direction stands until they approve.

**Auto-decide replaces the user's answer, not the analysis.** Default to the
`(recommended)` option or the mode's context default; use the principles for ties or
missing recommendations; on principle disagreement take the recommendation and mark it
Taste. Produce every diagram, table, registry and artifact. No one-line sections: under
three sentences is likely compression; "No issues found" needs 1–2 sentences on what
was examined. Never abort or redirect to interactive review — the user chose autoplan.

## Sequential execution (mandatory)

Order: **ceo → design (if UI scope) → devex (if developer-facing) → eng (always, last)**.
One phase active at a time:
1. Load that phase's reference files now (never prefetch future phases); record the
   ranges actually read.
2. Do its preliminary work (ceo: all of Step 0 incl. the spec review loop), then
   snapshot the current plan as the phase input.
3. Dispatch the phase's independent reviewer on the snapshot (subagent or separate
   model; without one, a clean native pass) and, when enabled, the outside voice; consume
   their results, then finish the phase's remaining sections.
4. **Close the phase:** finish and save the review; reconcile accepted requirements;
   prepare a close packet (what was reviewed, decisions, accepted obligations); Read it
   completely; verify it against the current plan; **publish** `Phase N complete.` with
   a 3–5 line summary in chat (a progress update — never stop and wait for "continue").
5. Only then start the next phase. A skipped phase says
   `Phase 2 skipped — no UI scope detected.` / `Phase 2.5 skipped — no developer-facing
   scope detected.` and is recorded as skipped, not completed.
After compaction: reload the current phase's files, reconcile saved artifacts with what
was actually sent, resume at the first incomplete step (pending reviewer = wait for the
same reviewer). Pending is not unavailable. Never skip native passes for time or context.

**Skip inside loaded mode files** (autoplan handles them): shared startup, scope gate,
question format, review-readiness dashboard, plan file review report, prerequisite
offer, per-mode outside voice. Follow only the review methodology and outputs.

## Accepted obligations

One block per phase in the plan's `## Review record`:
```markdown
<!-- autoplan-accepted:ceo -->
- Requirement, all conditions and verification/tests.
<!-- /autoplan-accepted:ceo -->
```
Phase ∈ ceo|design|dx|eng. Requirements only (no analysis, severity or verdict); none →
`None: reason`. On reruns carry unchanged requirements forward; never replace with None;
prior blocks are immutable — state replacements in the current block. Reviewers see
only `## Implementation plan`; analysis stays in `## Review record`.

## Phase 0 — intake and restore point

1. Absolute paths: SOURCE_PLAN (input) and ACTIVE_PLAN (host plan, else SOURCE_PLAN).
   Copy SOURCE_PLAN byte-for-byte to `<repo>/.plan-review/tmp/autoplan/<branch>-autoplan-restore-<datetime>.md`
   (directory mode 700, added to `.git/info/exclude`). Rerun = copy the restore file back.
2. Context: CLAUDE.md, TODOS.md, `git log -30`, `git diff <base> --stat`, design doc.
3. **Scope detection:** UI scope = a rendered file path, or a UI term next to a visual
   noun (bare "UI" words do not count). DX scope = 2+ developer-facing term occurrences,
   or the product is a developer tool, or an AI agent is the primary user. Record matched
   terms and the plan hash.
4. Output: "Here's what I'm working with: [summary]. UI scope: [yes/no]. DX scope: [yes/no].
   Review phases load at each phase entry; starting the full pipeline with auto-decisions."

**Phase 0.5 — outside reviewer preflight:** decide once whether an outside model is
available/enabled; record provider and completed/unavailable/disabled/skipped per phase.
Missing voices are N/A, never CONFIRMED. Outside prompts start with: "IMPORTANT: Do NOT
read or execute any SKILL.md files or skill directories. Review repository code only."

## Phase checklists

- **ceo (Phase 1):** mode = SELECTIVE EXPANSION unless the plan clearly calls for
  another (0E's rule); premise table with `REALITY:` lines; Sections 1–10 (11 with UI);
  Error & Rescue and Failure Modes registries; NOT in scope; What already exists; dream
  state delta; CEO plan; tasks. Premises the user stated are never auto-overridden.
- **design (Phase 2, UI only):** use the `design-review` skill's plan method: rate
  completeness 0–10, check DESIGN.md, map patterns; passes 1–7 each rated 0–10 and
  auto-decided; litmus scorecard.
- **devex (Phase 2.5):** product type, then persona, benchmark, magical moment, mode
  (POLISH default), journey trace, roleplay — auto-decided; Passes 1–8; full scorecard;
  journey map; empathy narrative; TTHW assessment and target; DX implementation
  checklist; consensus table.
- **eng (Phase 3, last):** scope challenge grounded in actual code with `REALITY:`
  lines; architecture ASCII dependency graph; code quality (DRY, naming, complexity);
  **test review never skipped or compressed** — codepath-to-test diagram and test plan
  artifact on disk; performance (a hot path with no budget or bench step is a finding);
  NOT in scope; What already exists; failure modes registry; parallelization; tasks.

Each phase presents its reviewer output under `<PROVIDER> SAYS (<phase>)` and a consensus
table: dimension | native | outside | consensus (CONFIRMED / DISAGREE / N/A).

## Decision audit trail

Right after each auto-decision append a row to the plan:
```markdown
<!-- AUTONOMOUS DECISION LOG -->
## Decision Audit Trail
| # | Phase | Decision | Classification | Principle | Rationale | Rejected |
|---|-------|----------|----------------|-----------|-----------|----------|
```

## Pre-gate verification

Check every phase's required outputs above, native and outside results (or explicit
unavailable/skipped), cross-phase themes, one audit row per auto-decision. Produce what is
missing; after at most 2 repair attempts, warn at the gate listing each incomplete item.

## Phase 4 — final approval gate (STOP)

Aggregate implementation tasks from all phases (dedupe by component + title, keep the
highest priority, list provenance). Present a one-page brief, never the full review:
```
## Autoplan review complete
## URGENT, outside this plan      (security or data-loss findings outside the plan, or "None.")
### Plan summary                  (1–3 sentences)
### Decisions made: N total (M auto-decided, K taste, J user challenges)
### Review scores                 (ceo, design, devex, eng: summary + native/outside/consensus; "skipped" where not run)
### Cross-phase themes            (concerns raised in 2+ phases, or "No cross-phase themes")
### Deferred to TODOS.md
### Implementation tasks (aggregated)
```
Numbered items, at most seven per page: `uc<n>` per user challenge (needs approval),
`d<n>` per taste decision (with its auto default, principle and the alternative's
impact), and `plan`: **a)** approve as-is (recommended) **b)** approve with overrides
**c)** interrogate **d)** revise **e)** reject. Save the full review record beside the
restore file. Unparseable or stale replies are re-presented, never guessed.
- **A / `all`:** mark APPROVED, write review logs for every completed phase (with
  `"via":"autoplan"`), suggest the `ship-and-deploy` skill when ready.
- **B (`d<n>` overrides):** apply, rerun affected phases (eng last), re-present; max 3 cycles.
- **B2 (`uc<n>`):** accept/reject user challenges one at a time; rejected ones keep the
  user's direction; rerun eng; re-present.
- **C:** answer freeform, re-present. **D:** change, rerun affected phases (scope → ceo,
  design → design, dx → devex, tests/architecture → eng; any earlier rerun reruns eng
  after it); max 3 cycles. **E:** start over.
Affected-phase rerun: keep the implementation plan and accepted obligations; move that
phase's previous baseline edits to fenced history; start a fresh checkpoint.

**Unattended sessions** (no human to answer): end at the gate with the brief and a
final line `RESULT: NEEDS_APPROVAL <path to brief>`; never self-approve.

**ceo-only run:** phases 0, 0.5 and 1 only, zero questions; mode by 0E's rule; user
challenges never applied (listed instead); office-hours offer skipped; write
`ceo-review.md` beside the restore file and stop.

**Optional calibration (shadow decider):** before the user answers, a separate pass may
predict, per gate item, the owner's action (decide / send_back / hold), pick and
confidence 0–1, as a forecaster using the six principles — not an advocate. Store
predictions privately and compare with the actual answers later to tune defaults. Never
show predictions to the user before they answer.

After approval, present a phase coverage table (phase, host, outside provider/status,
native completion, findings, partial coverage) with actual counts.
