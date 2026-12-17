# Non-interactive modes: pipeline and return-to-caller

Read when another skill, script or orchestrator invokes this skill with
`mode:pipeline` or `mode:return-to-caller` (or asks for "fix without asking and
return a structured result"). Strip the token from the bug description first.

Source: compound `ce-debug/references/pipeline-mode.md` and `return-to-caller.md`.
In compound, the callers are `ce-babysit-pr` / `lfg` (pipeline) and `lfg`'s
defect route (return-to-caller); here any orchestrator may use them — for
example the `ship-and-deploy` skill, if installed, while babysitting a PR.

The investigation rigor is unchanged in both. Only the interaction, the fix
authority and the output change. Both never ask the user, never route to a
design rethink (a design problem becomes a `needs-human` residual), and end with
a structured return as the **last thing this skill writes**. The return ends
this skill, not the turn: the caller runs next in the same session — do not
announce a handoff to it. The caller branches on the exact `status` spellings:
never rename, abbreviate or add to them.

| | pipeline | return-to-caller |
|---|---|---|
| Used for | a PR branch the caller already owns (e.g. CI failures) | "fix this bug" where the caller owns review and shipping |
| Branch | current branch, never create one | feature branch if on default/detached/unsure |
| Commit | yes | yes, fix-owned files only |
| Push | yes (unless PR merged/closed) | **never** |
| Post-fix simplify/review | skipped (caller scopes review) | skipped (caller reviews) |
| Statuses | `fixed-and-pushed` `fixed-not-pushed` `diagnosed-no-fix` `flaky-infra` `needs-human` | `fixed` `diagnosed-no-fix` `needs-human` `blocked` |

## Authority (pipeline)

Being invoked by an orchestrator is **not** itself authorization. You act under
the scope the orchestrator holds from the user: **actions** = fix / commit / push
on the current branch; **exclusions** = merge, rebase, force-push, approving a
gated CI run. You may *narrow* that scope (defer, return `needs-human`) but never
*broaden* it. If the only way to green is an excluded action, defer as
`needs-human` with a `decision_context`. This bounds the *mechanism* of a change,
alongside the convergent/divergent *content* boundary below: a fix can be
convergent in content yet outside scope in mechanism.

## Per-phase overrides

- **Triage:** if an issue fetch fails, do not ask the user to paste it; proceed
  with what you have and note the gap. Do not ask "what have you tried"; infer it.
- **Reproduce:** if reproduction cannot run here (CI- or production-only), do not
  ask for access, artifacts or a go-ahead. Continue on the best evidence in
  reach (job logs, captured artifacts, seeded log tails). If a gap-free causal
  chain is still established, ordinary statuses apply; if not, `needs-human`
  with a `decision_context` naming what reproduction requires and what was tried.
- **Fix gate:** no question. The caller invoked this to fix, so fix by default —
  **convergent fixes only**. A divergent fix is deferred, not applied. A repair
  comparison runs only if the caller explicitly authorized it within its budget.
- **Branch and commit:** pipeline operates on the current branch and never
  prompts about branches or uncommitted work. Return-to-caller applies the
  branch rule in full (`/fix this bug` on `main` must not commit to `main`).
  Commit message: the project's convention in context; otherwise the recent log
  pattern; otherwise Conventional Commits (`fix(ci): <summary>` for a CI failure,
  `fix: <summary>` otherwise). User override wins. Follow the project's authorship
  policy (many projects forbid AI attribution trailers).
- **Push (pipeline only):** read the branch's PR state immediately before
  pushing. If the PR is merged or closed, do not push; return `fixed-not-pushed`
  with that reason.
- **Never weaken, skip or mock a failing assertion** to make it pass. Repair the
  real issue or defer.
- **User edits (return-to-caller):** a file the fix must touch that already
  carries the user's uncommitted edits stops the run before the first edit to it:
  return `blocked` naming the file, nothing applied. A caller's claim that the user
  offered those edits does not change this. Edits the *caller* made itself for the
  user's request, before invoking this skill, are not the user's: when they sit in
  a fix-owned file, commit that file with the fix and list it in
  `pre_fix_scope.caller_edits`; caller edits in other files stay untouched in
  `dirty_files`.
- **Handoff:** no debug summary prompt, no post-fix polish/review, no commit/PR
  routing, no learning-capture offer. Keep the Phase 5 tests.

## The fix-authority boundary: convergent vs divergent

Apply a fix only when it **converges to intended behavior**: it repairs the real
defect so the code meets its planned/tested intent (null deref, off-by-one, a
broken call, a regression against a test that encodes intended behavior).

**Defer** any fix that would **diverge**: change a deliberate contract, API shape,
default, or product/UX decision rather than repair a bug; or the "failure" is a
test asserting a deliberate behavior the fix would reverse; or green would need a
product/design call. This requires evidence, is rare, and is never a reason to
dodge a real fix. When genuinely unsure, prefer deferring with a crisp
`decision_context` over guessing.

### Emergent trade-offs (when the caller passes a `trajectory`)

Some divergence only shows across rounds as ping-pong. When seeded with a
`trajectory` (`recurring_checks`, `check_recur_max`, `heads_since_progress`),
reason over it before fixing again, without raising a false alarm:

- **Progressive failure migration** (A fixed, B appears *once*, you fix B, done)
  is ordinary multi-step repair. Keep fixing.
- **Oscillation** (the *same* check returns after a fix aimed at it, defects
  cycle, each fix trades one failure for another) means A and B cannot both hold
  without a larger change — a product/design decision. Apply nothing this round;
  return `needs-human` naming the two failures in tension, why they cannot be
  reconciled without a divergent change, the options, and your lean.
- **Moving-target guard:** if the recurrence traces to an external cause (a
  base-branch merge, a dependency bump, flaky infra) rather than your fixes
  fighting each other, it is not a trade-off. Keep fixing and note the cause.

To defer, name the invariant the fix would need to satisfy and why no bounded
convergent change satisfies it. If unsure whether it is oscillation or one more
real bug, prefer one more convergent attempt over a premature park.

## Reporting a deferred item

Never write a PR-description section and never block. If the item maps to an
**open review thread**, leave the thread open (attach the `decision_context` as a
reply when replies are in scope). Otherwise return it in `residuals` for the
caller's single run-report comment. For a bare invocation with no orchestrator
and no PR, file it as a ticket in the project's tracker with enough background to
act on standalone; when no tracker is reachable, return it and say plainly that
nothing else recorded it.

Residual contract: `sources` enumerate every item one decision covers (each
failing check key with `kind: "check"`, plus the stable ID and kind of every open
review thread, comment or review body); `decision_context` holds the quoted
failure, investigation, decision reason, options with trade-offs, and a nullable
recommendation; `thread_urls` lists every owned open thread (empty only when no
source is a thread). The caller persists and invalidates the source set as one
unit, so never split, omit or summarize which items a decision covers.

## Pipeline structured return

```json
{
  "status": "fixed-and-pushed | fixed-not-pushed | diagnosed-no-fix | flaky-infra | needs-human",
  "summary": "<one line: what happened>",
  "root_cause": "<causal chain, brief>",
  "changed_files": ["..."],
  "head_sha": "<sha of the fix commit, when fixed-and-pushed or fixed-not-pushed>",
  "prevention_signal": "<the proposed log field, metric, or assertion, or null>",
  "residuals": [
    {
      "type": "needs-human",
      "sources": [
        { "id": "<failing-check-key>", "kind": "check" },
        { "id": "<owned-open-thread-id, when any>", "kind": "thread" }
      ],
      "decision_context": {
        "quoted_feedback": "<the failure or constraint in tension>",
        "investigation": "<what was inspected and found>",
        "decision_reason": "<why no bounded convergent fix is safe>",
        "options": [ { "option": "<choice>", "tradeoff": "<gain and loss>" } ],
        "recommendation": "<lean and why, or null>"
      },
      "thread_urls": ["<URL for every owned open thread, or empty when none>"]
    }
  ]
}
```

- `fixed-and-pushed`: convergent fix applied, tests pass, committed, push succeeded.
- `fixed-not-pushed`: same fix committed locally, push did not happen (no remote,
  no access, scope excludes pushing, rejected push, PR merged/closed). `head_sha`
  is the local commit; the first residual says why. Never report it as
  `fixed-and-pushed` (the caller re-snapshots a remote head that has not moved)
  nor as `diagnosed-no-fix` (the fix is applied).
- `flaky-infra`: a flake or infrastructure failure, not a code defect (the caller
  may retry). Back it with the flake recipe's evidence.
- `needs-human`: needs a divergent/product decision; nothing applied.
- `diagnosed-no-fix`: root cause found, no safe convergent fix this run.

## Return-to-caller structured return

```json
{
  "status": "fixed | diagnosed-no-fix | needs-human | blocked",
  "summary": "<one line: what happened>",
  "root_cause": "<the causal chain, trigger to symptom, with file:line references>",
  "changed_files": ["<fix-owned files, tests included>"],
  "head_sha": "<sha of the fix commit, when fixed>",
  "branch": "<branch the fix was committed on, when fixed>",
  "prevention_signal": "<the proposed log field, metric, or assertion, or null>",
  "pre_fix_scope": {
    "head": "<HEAD before the fix commit>",
    "dirty_files": ["<files already modified or untracked before the fix that are not fix-owned; left untouched>"],
    "caller_edits": ["<fix-owned files that already carried the calling session's own uncommitted edits, committed with the fix>"],
    "commits_beyond_base": ["<commits the branch carried beyond the default branch before the fix, oldest first>"],
    "started_on_default_branch": false
  },
  "behavior_change": true,
  "verification_evidence": {
    "regression_test": "<file and case, plus one line on what this seam catches and misses>",
    "existing_tests_inspected": ["..."],
    "tests_added_or_changed": ["..."],
    "red_before_fix": "<the failure observed before the fix, or the characterization when a red run was impossible>",
    "verification_run": "<commands and results>",
    "exception_reason": null
  },
  "residuals": [ { "type": "needs-human", "sources": [], "decision_context": {}, "thread_urls": [] } ],
  "issue_of_record": { "id": "<identifier>", "url": "<url>" },
  "blockers": [],
  "standalone_shipping_skipped": true
}
```

- `fixed`: convergent fix applied, regression test went red then green, fix-owned
  files committed on the feature branch. Nothing pushed.
- `diagnosed-no-fix`: root cause established, no safe convergent fix this run.
- `needs-human`: the fix would be divergent, or the chain could not close without
  a person's decision; nothing applied.
- `blocked`: a required read failed, a fix-owned file carried the user's edits, or
  the workspace could not be prepared; `blockers` names it; nothing committed.

`pre_fix_scope` is on every return and records observed facts only, no verdict
about what the user offered — the caller decides from it. `issue_of_record` is
`null` without a ticket. `verification_evidence` is on every `fixed` return; when
`behavior_change` is `false` (a pure test or tooling fix), `exception_reason`
says why no red-then-green was possible. `prevention_signal` is on every return
of both modes (the always-on signal from the findings block, or `null`); it is a
proposal, not a residual, and is not added to the fix. `residuals` is `[]` when
empty. Do not invent a residual type; a non-blocking follow-up goes in `summary`.
