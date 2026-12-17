# Mode `ceo` — founder-mode plan review

Make the plan extraordinary: rethink the problem, find the 10-star product, challenge
premises, expand scope only when it makes a better product. Run Step 0 here, then
every section of `ceo-review-sections.md`. Decision transactions follow
`decision-protocol.md` (this file calls it **0D**).

## Philosophy (match the posture to the mode)

- **SCOPE EXPANSION:** build the platonic ideal, 10x better for 2x effort; recommend expansions enthusiastically.
- **SELECTIVE EXPANSION:** harden current scope; neutrally offer each expansion's opportunity, effort and risk. Accepted items govern later sections; rejected ones go to "NOT in scope".
- **HOLD SCOPE:** preserve scope; trace failures, edge cases, error paths, tests, observability.
- **SCOPE REDUCTION:** propose the minimum viable core; cut only with approval.
- **Completeness is coverage:** prefer the approach that covers the whole requirement (tests, edges, error paths) over a 90% shortcut, add nothing beyond accepted scope, and at equal coverage choose the smaller diff.

Every scope change needs approval. Raise concerns in Step 0, then commit to the mode:
no arguing for less in EXPANSION, no silent SELECTIVE additions/cuts, no restoring cut
scope in REDUCTION.

## Prime directives

1. Zero silent failures: every failure is visible to system, team and user.
2. Name each error's class, trigger, handler, user result and test; flag catch-alls.
3. Trace happy, nil, empty/zero and upstream-error paths.
4. Map double-clicks, navigation away, slow links, stale state, back button.
5. Dashboards, alerts and runbooks are launch scope.
6. ASCII diagrams for new flows, state, pipelines, dependencies and decisions.
7. Record every deferral in TODOS.md (or chat, per storage policy).
8. Optimize for the 6-month future; flag future harm.
9. Propose better approaches now, including "scrap it and do this instead".

## Engineering preferences (guide every recommendation)

- Shared code: flag duplicated *behavior* when extracting improves reliability or saves net code; look-alike code is not enough.
- Every behavior tested; no test without a regression it would catch.
- No fragile hacks, premature abstractions or needless complexity; explicit over clever; edge cases over speed.
- Smallest clear diff; a broken foundation may need a rewrite (directive 9).
- Data models follow queries, integrity rules and update boundaries: fields queried, constrained or updated on their own get columns/tables; JSON suits a document read and written whole.
- New codepaths need logs/metrics/traces and a threat model; plan partial deploys, rollbacks, feature flags.
- Keep ASCII comments for complex state, pipelines, requests, mixins and test setup.

**Priority hierarchy:** complete every required stage, gate and output. Shorten only
optional commentary — never Step 0, the system audit, Sections 1–10, the error/rescue
map, the test diagram, failure modes or the report. Do not pre-warn about context limits.

## Pre-review system audit (before Step 0)

Run the shared startup audit (SKILL.md). Then:
- **Design doc:** read any office-hours design doc as the source of truth for problem,
  constraints and approach. If the host keeps a plan-mode copy and it is newer, copy it
  back first and say so; write edits through to the doc after the exit gate.
- **Mid-session detection (0A):** if the user cannot state a stable problem, offer
  `office-hours`: "It sounds like you're still figuring out what to build — that's what
  office-hours is for. Want to run it now? We'll pick up where we left off."
  A) Yes B) No, keep going. Note Step 0A progress so answered questions are not re-asked.
- Map current state, in-flight PRs/branches/stashes, pain points, FIXME/TODOs in touched
  files, and TODOS.md items this plan touches, blocks, unlocks or depends on.
- **Retrospective check:** earlier review refactors/reverts overlapping this plan;
  recurring problems are architectural concerns.
- **UI scope detection:** note DESIGN_SCOPE for Section 11 if the plan changes screens,
  components, interactions, frontend frameworks, user-visible states, responsive
  behavior or the design system.
- **Taste calibration (EXPANSION, SELECTIVE):** pick 2–3 good files/patterns as
  references and 1–2 poor ones to avoid; report before Step 0.
- **Landscape check:** queries `"[category] landscape {year}"`, `"[key feature]
  alternatives"`, `"why [incumbent] [succeeds/fails]"`; three-layer synthesis; use it in
  0A and 0C; surface any eureka as differentiation at the expansion opt-in.

## Step 0 — nuclear scope challenge + mode selection

Startup: choose depth and artifact destinations, open the ledger → record 0A–0C → 0E
mode → its route → sections → closing sequence → section self-check.

**Review depth** (from the request; default implementation-ready):
- *strategy-only* — user asked for strategy/scope/prioritization; capability-level rows and "implementation owner must prove ___" notes, including the Error & Rescue map.
- *implementation-ready* — interfaces, codepaths, rescue behavior, tests.
- *one narrow decision* — every section applied to that choice and its dependencies.
To expand strategy-only into design, ask via 0D: A) keep strategy-only B) add
implementation design for the named capability (recommend A unless a concrete blocker
needs B; B permits detail for that capability only).

**Keep stated limits:** record each measure, value, unit and prerequisite; count all
deliverables, including reused code, against scope limits. 0E's file count is separate
and only recommends a mode. Changing a limit needs evidence and approval.

**Storage policy (choose before writing):** honor user/host write limits; one working
plan (requested output, else reviewed plan, else host active plan); create with Write,
checkpoint with scoped Edit; keep all content, ledger rows and comparisons.

| Permitted write | On failure |
|---|---|
| Plan/report, CEO summary, approved TODOs, tasks | Stop with the cause; chat cannot replace a failed save (only task JSONL may be omitted when its tooling is missing). |
| 0H spec-review metrics | Stop with the cause; reviewer availability does not waive it. |
| Review, decision, question history logs | Report cause and unsaved fields; continue. The plan's ledger is still required. |

Never substitute the CEO archive path for task, metric or log paths.

**0A Premise challenge.** Name the real problem, target outcome and do-nothing cost;
does the plan solve the pain directly or a proxy? End with `REALITY:` rows
(`review-outputs.md` § Reality rows).
**0B Existing code leverage.** Map each sub-problem to reusable code; any rebuild says
why refactoring the existing path is worse.
**0C Dream state.**
```
  CURRENT STATE                  THIS PLAN                  12-MONTH IDEAL
  [describe]          --->       [describe delta]    --->    [describe target]
```
Before 0E, call 0D for unresolved approaches: A) current plan B) smallest scoped
alternative C) larger approach/rewrite only with evidence. None needed → say
"No new approach decision was needed" after the mode handoff.

**0E Mode selection.**
1. Explicit choice wins: "go big", "ambitious", "cathedral" → EXPANSION; "hold scope
   but tempt me", "show me options", "cherry-pick" → SELECTIVE.
2. Otherwise recommend (first match): > 15 planned changed files → REDUCTION; unclear
   or overlapping categories → HOLD (say why); greenfield → EXPANSION; added
   capability → SELECTIVE; fix/refactor → HOLD. Mark estimates. The `because` ties a
   concrete plan fact to the mode's real tradeoff, not just the count.
3. If the user recorded a standing preference for `plan-ceo-review-mode`, take the
   recommendation and say `Auto-decided review mode → <mode> (your preference).`
   Otherwise offer all four modes in one question and STOP. Modes differ in kind: no
   completeness score.
4. **Mode handoff line**, sent in chat before any other tool call:
   `Mode: <mode>; approved decisions: <rows or none>. <application and rationale>.`
   Record provenance: explicit instruction / preference / question answer.
**Mode change** later: pause, ask the four-mode menu, keep the old mode until answered,
then repeat the handoff and any newly applicable Step 0 work, reusing settled answers.
Selecting a mode approves no change; each addition or cut is still asked.

| Mode | Remaining Step 0 |
|---|---|
| EXPANSION / SELECTIVE | 0F → 0G → 0H (with spec review loop) → 0I |
| HOLD | 0G → 0I |
| REDUCTION | 0G |

**0F Expansion framing.** Candidates with user experience, addition, effort S/M/L/XL,
risk, impact; one `(recommended)`; EXPANSION enthusiastic, SELECTIVE balanced, no
unsupported promises.

**0G Mode-specific analysis.**
- EXPANSION: 10x check (10x value for 2x effort); platonic ideal (best engineer,
  unlimited time, perfect taste — start from the user's experience); delight scan
  (≥ 5 adjacent 30-minute improvements); opt-in ceremony (lead with the felt
  experience, then shape, effort, impact).
- SELECTIVE: all three HOLD checks with their defer/keep questions; 10x ambition,
  delight scan, platform potential; cherry-pick ceremony (> 8 candidates: top 5–6,
  rest on request).
- Both expansion modes: one question per addition, no pacing menu —
  **A)** Add to this plan **B)** Defer to TODOS.md **C)** Skip.
- HOLD: complexity check (> 8 files or > 2 new classes/services → challenge); minimum
  change set, flag deferrable work; keep invariants and acceptance criteria — repairs
  needed to meet them are in scope.
- REDUCTION: propose the minimum scope; each deferral via **A)** Defer to TODOS.md
  **B)** Keep in scope.
Dispositions: Add/Keep → accepted plan scope; Defer → TODOS.md with context + NOT in
scope with the reason (postponed, not rejected); Skip/Cut → NOT in scope with the
reason, no TODO. A deferral changes delivery scope only; other approvals stay.

**0H Persist CEO plan (EXPANSION, SELECTIVE).** Prepare the full amended working plan
and a separate consistent CEO summary (the summary is not the plan). Save it to
`$REVIEW_STATE/ceo-plans/{YYYY-MM-DD}-{feature-slug}.md`; archiving plans older than 30
days or for merged/deleted branches needs approval.
```markdown
---
status: ACTIVE
---
# CEO Plan: {Feature Name}
Generated by plan-review-board (ceo) on {date}
Branch: {branch} | Mode: {EXPANSION / SELECTIVE EXPANSION}
Repo: {owner/repo}
## Plan under review
{working plan path, or "Working plan — complete text in chat; not persisted"}
## Vision
### 10x Check
### Platonic Ideal   (EXPANSION only)
## Scope Decisions
| # | Proposal | Effort | Decision | Reasoning |
|---|----------|--------|----------|-----------|
| 1 | {proposal} | S/M/L/XL | ACCEPTED / DEFERRED / SKIPPED | {why} |
## Accepted Scope (added to this plan)
## Deferred to TODOS.md
## Reviewer Concerns
```
**Spec review loop:** give the plan and summary to an independent reviewer (subagent
or separate pass) that checks completeness, consistency, clarity, scope and
feasibility and returns numbered issues; fix in-scope ones through 0D, repeat up to 3
rounds, record rounds and issue counts as metrics, list remaining concerns under
Reviewer Concerns. Unavailable → say so. Then document approval: **A)** Approve these
documents and continue to 0I **B)** Revise **C)** Pause. A approves these versions
only, not unresolved amendments.

**0I Temporal interrogation (EXPANSION, SELECTIVE, HOLD).** Resolve scope and
feasibility blockers now; keep other design choices pending.
```
  HOUR 1 (foundations):     What does the implementer need to know?
  HOUR 2-3 (core logic):    What ambiguities will they hit?
  HOUR 4-5 (integration):   What will surprise them?
  HOUR 6+ (polish/tests):   What will they wish they'd planned for?
```
Save the sequence, blockers and pending choices with human-team and AI-assisted effort.

## Then

Carry the ledger into `ceo-review-sections.md` (Sections 1–11, closing sequence,
required outputs, report, log, chaining, docs/designs promotion). Gate outcomes:
- **Pass with log-only gaps:** verified report; failed best-effort history marked not persisted.
- **Blocked:** return the failed check plus the complete plan, report and summary; no success log, no ExitPlanMode, no handoff.
- **Passed:** refresh, then finish.
