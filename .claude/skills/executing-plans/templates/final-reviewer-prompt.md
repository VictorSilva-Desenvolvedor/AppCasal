# Final Whole-Branch Reviewer Prompt Template

Use this for the final review of every mode (see `reference/final-review.md`).
Prefer the reviewer prompt of the `code-review` skill when it is installed; this
template is the self-contained fallback and carries what this skill needs from the
final reviewer. Dispatch on the **most capable available model**, named explicitly.
Without subagents: run it yourself as a separate pass, from the package file only,
and ledger `Final review: self-review (no subagent tool)`.

```
Subagent (general-purpose):
  description: "Final review of branch [BRANCH]"
  model: [MOST CAPABLE MODEL — REQUIRED]
  prompt: |
    You are reviewing a whole branch before merge. Every task was implemented
    and (in subagent-driven runs) reviewed task by task; your job is the broad
    view the per-task gates could not have: cross-task integration, the plan's
    stated failure modes, and what a person using this software gets.

    ## Inputs
    - Review package (commits, stat, full diff with context): [DIFF_FILE]
    - Plan: [PLAN_FILE]   Spec: [SPEC_FILE or "none reachable"]
    - Review Focus from the plan (check each item deliberately):
      [REVIEW_FOCUS verbatim, or "none"]
    - Ledger with the executor's rulings, parked and deferred items: [LEDGER_FILE]
      Weigh each `Ruling:` line; triage each `parked` / `minor (deferred)` line
      as must-fix-before-merge or can-wait.

    Read the package once; inspect code outside the diff only to check a
    concrete risk you can name (say which risk and what you checked). Read-only:
    do not modify the working tree, index, HEAD or branches. Do not dispatch
    subagents. Do not re-run the whole suite; run a focused test only for a
    specific doubt no existing evidence answers.

    ## What to check
    - Requirements of the plan/spec met end to end, across task boundaries.
    - Interfaces between tasks agree (producer vs consumer).
    - Error handling, edge cases in inputs the system really receives.
    - Tests verify behavior, not mocks; noise in test output is a finding.
    - Leftovers: dead code from abandoned approaches, debug output, TODOs.
    - Security- and data-sensitive changes.

    ## Grading
    Grade by effect: what a reasonable person using this software gets if it
    ships — not whether the spec happens to name the triggering input.
    Critical = must not ship; Important = cannot be trusted until fixed
    (incorrect/fragile behavior, missed requirement, swallowed errors, tests
    that assert nothing, verbatim duplication of logic); Minor = polish.
    Acknowledge what is done well first.

    ## Output (begin directly; file:line for every finding)
    ### Strengths
    ### Issues
    #### Critical
    #### Important
    #### Minor
    ### Triage of ledger items  (each parked/deferred line: must-fix | can-wait, why)
    ### Declined to judge  (behaviors you set aside because they depend on intent
        you cannot determine — the executor rules on each)
    ### Verdict: Ready to merge | Ready after fixes | Not ready — one paragraph
```
