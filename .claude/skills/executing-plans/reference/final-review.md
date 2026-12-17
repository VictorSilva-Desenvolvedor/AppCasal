# Final review and the single fix pass (every mode)

Every task in the plan is complete.

## 1. Package and dispatch
```bash
python <skill-dir>/scripts/plan_run.py review-package PLAN_FILE MERGE_BASE HEAD
```
MERGE_BASE = the commit the branch started from (`git merge-base main HEAD`).
Include the printed path in the dispatch so the reviewer reads one file instead of
re-deriving the branch diff with git commands. Dispatch on the **most capable
available model** (name it explicitly), with `templates/final-reviewer-prompt.md`
(or the reviewer prompt of the `code-review` skill), the plan and spec paths, the
plan's Review Focus section verbatim (the input classes and failure modes the
plan's tests do not exercise — the reviewer checks each deliberately), and
pointers to the ledger's `Ruling:`, `parked` and `minor (deferred)` lines so it can
weigh the calls made and triage which deferred items must be fixed before merge.

No subagent tool: do the review yourself as a separate pass after the last task's
ledger line, from the package, following the same prompt; ledger
`Final review: self-review (no subagent tool)` and tell the user it is weaker.

## 2. Sort before acting
The reviewer's severity labels are advice; **the gate is yours.**

- **Declined to judge.** Every line on the reviewer's "Declined to judge" list is a
  ruling you make and ledger, like a plan conflict:
  `Final: Ruling: <behavior the reviewer set aside> — <what a reasonable person using this software gets, and why that stands or why it is now a finding> — <cost if wrong>`.
- **Re-grade by effect.** The spec is a vision document. A finding's grade is what a
  reasonable person using the software gets if it ships, not whether the spec names
  the input that triggers it. A reviewer who set a finding at Minor because the
  spec was silent graded the spec, not the effect.
- **Critical and Important** enter the fix pass.
- **Minor** goes to the ledger as `Final: minor (deferred): <one-liner>` and to the
  final message under "Deferred minors". Minors never enter the fix pass and never
  become rulings — a ruling is a decision about a conflict, not a note that you
  declined a polish suggestion.

## 3. ONE fix pass
**Inline mode — you are the implementer.** Fix Critical/Important yourself in one
pass. Each fix is verified by TDD, not by a second reviewer: write the test that
reproduces the finding, watch it fail, make it pass, run the whole suite. Ledger
`Final: fixed <finding> — <test name> RED→GREEN, suite <N>/<N>`. A fix without a
test that failed first is not verified; a suite that is not green means the pass is
not over. Do not dispatch a re-review — the covering tests answer "addressed" and
the suite run answers "broke nothing".

**Subagent-driven mode.** Dispatch **ONE** fix subagent with the complete findings
list — not one fixer per finding (per-finding fixers each rebuild context and re-run
suites; a real session's per-finding fix wave cost more than all its tasks
combined). Then exactly one scoped re-review of the fix wave
(`review-package PLAN_FILE FIX_BASE HEAD` + `templates/re-review-prompt.md`).
Adjudicate residual findings as in the fix loop's breaker: park with rulings, or
rule on the load-bearing ones and ledger the decision.

A finding you decide not to fix is a ruling —
`Final: Ruling: <finding> — <why the code stands> — <cost if wrong>` — and reaches
the user in the rulings list. **There is no second fix pass/wave.** Residual
load-bearing findings surface to the user when `finishing-a-development-branch`
presents its options. Only the four stops stop you here.

## 4. Finish
Before deleting anything, collect every ledger line containing `Ruling:` —
preflight rulings, parked findings, breaker adjudications, final rulings — into the
final message under **"Rulings I made"**, in order, each with its cost if wrong; and
every `minor (deferred)` line under **"Deferred minors"**. Both lists are
exhaustive: if the ledger holds it, the list holds it. That list is the only place
the decisions taken on the user's behalf reach them; a ruling that dies with the
workspace was a decision made in secret.

When the final review is clean and its fixes are committed, delete this plan's
workspace (`rm -rf <workspace>`; PowerShell: `Remove-Item -Recurse -Force <workspace>`)
— the git history is the record now. Sibling directories belong to other plans:
leave them. Then use `finishing-a-development-branch`.
