# The fix loop (subagent-driven mode)

Re-read this file before **every** round, even if you read it earlier in the
session: it holds the round cap, the breaker and the ledger line each round
writes, and your memory of it does not survive compaction.

The loop triggers when the task review reports spec ❌, any Critical or Important
finding, or a ⚠️ item you confirmed as a real gap.

## Two routes leave it immediately
- **Minor findings** go to the ledger as you go —
  `Task <N>: minor (deferred): <one-liner>` — and the final whole-branch review is
  pointed at that list to triage which must be fixed before merge. A roll-up
  nobody reads is a silent discard. Minor findings never enter the loop.
- **Plan-mandated findings** (labeled so, or any finding that conflicts with what
  the plan's text requires) are yours to rule on: weigh the finding against the
  plan text, decide with the spec as the binding authority, ledger the ruling
  before you act. Do not dismiss the finding because the plan mandates it, and do
  not dispatch a fix that contradicts the plan without a recorded ruling.

Everything else enters the loop. **A fix round = one fix dispatch + one scoped
re-review. Five rounds maximum per task.**

## Rounds 1–3 — resume the original implementer
Send it the open findings verbatim. Its context is intact: it knows the task, the
code and its own choices. If your tool cannot send another message to a live
subagent, dispatch a fresh implementer carrying the brief path, the report-file
path and the findings — the report file is the persistent memory either way.

## Rounds 4–5 — fresh implementer, more capable model
At least one tier above the implementer that got stuck (see
`reference/subagent-driven.md` § Model selection), with the brief path, the
report-file path, the open findings and this framing: *"A prior implementer
attempted this task [N] times; you own it now. Read the report file for what was
tried."* A loop that survives three resumes usually means the implementer cannot
see its own problem — fresh eyes and a capability bump in one move.

## Every round, either way
The implementer fixes, re-runs the tests covering the amended code, appends its
fix report to the same report file and returns the short contract. Before
re-dispatching the reviewer, confirm the fix report contains **the covering tests,
the command run and the output**; dispatch the re-review once all three are
present. Name the covering test files in the fix message — a one-line fix does not
need the whole suite.

## The re-review is scoped
```bash
python <skill-dir>/scripts/plan_run.py review-package PLAN_FILE FIX_BASE HEAD
```
FIX_BASE = the head the previous review saw. Dispatch `templates/re-review-prompt.md`
with the findings list, the brief, the report file and the printed diff path. The
re-reviewer verdicts each finding ADDRESSED / NOT ADDRESSED and flags new breakage
**in the fix diff only**. New Critical/Important breakage in the fix diff joins the
open list. Out-of-scope observations go to the ledger as deferred minors — they
never extend the loop.

After each round append:
`Task <N>: fix round <R>/5 (<X> addressed, <Y> open — <finding one-liners>; commits <a7>..<b7>)`

**Never fix findings yourself in the controller session** — your context stays
clean for coordination, and controller fixes skip review.

## The breaker (round 5's re-review still leaves findings open)
Stop dispatching. Adjudicate each open finding yourself — you hold the plan and the
cross-task context the reviewer lacks:

| Situation | Ledger line |
|---|---|
| Reviewer is wrong, or the point is contestable | `Task <N>: parked — <finding> — Ruling: <why the code stands>` (the final review sees both sides) |
| Real, but nothing downstream builds on it | same, with a ruling saying it is real and deferred |
| Real and load-bearing (a later task builds on it, or it reveals a plan defect) | `Task <N>: Ruling: <finding> — <smallest change that unblocks the dependent work, and why>`; carry it into the next task's dispatch |

Parking a structural failure silently lets every dependent task build on it. Stop
only when the defect leaves every path forward a guess.

**Adjudicate only at the cap.** Adjudicating earlier to end a loop is pre-judging
with a different name. Every adjudication is a ledger entry — a silent discard is
forbidden.

Then complete the task: `Task <N>: complete (commits <base7>..<head7>, <K> parked)`.
Never move to the next task while the review has open Critical/Important issues
that are neither fixed nor parked-with-ruling at the cap.
