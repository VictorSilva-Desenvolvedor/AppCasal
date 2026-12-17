# Implementation loop — evidence, scope, commits

Read before the first implementation write, including on the Trivial route. Applies
to every mode (in subagent-driven mode the implementer follows it; the template
points here).

## 1. Mark a task complete only when these hold, in this order

1. **Completion signal checked first.** If part of the task's completion depends on
   out-of-repo state (a console setting, DNS record, CMS object, live rows), decide
   that part from the observed state of the deliverable — never from a clean tree or
   a tracker write. Already satisfied → complete. Observably unsatisfied and
   re-applying is safe or authorized → execute. Otherwise ask or block. If the
   whole completion signal is repository-derived and the work is already present and
   matches the plan's intent (files exist with the capability, or the Verification
   is already met), it likely shipped earlier: verify, mark complete, move on — never
   silently re-implement.
2. **Evidence chosen before behavior changes.** Find the existing tests for the
   files you will change (Test discovery). Choose the evidence strategy (table
   below) before changing behavior. For behavior-bearing changes, default to
   test-first or characterization-first whenever practical, even without an
   `Execution note`; capture the expected failure or baseline **before** touching
   production code.
3. **Built to the plan.** Follow existing conventions and the task's
   `Patterns to follow`. Add, update or remove the remaining tests needed to match.
4. **Nothing that worked is broken.** Run the System-Wide Test Check (below) and the
   tests. **Two fixes for the same failing check have not worked → stop patching:**
   name the assumption both fixes relied on and check it, so the next change targets
   the root cause (`systematic-debugging`). If that assumption came from the plan and
   correcting it stays within the agreed scope, correct it and ledger a ruling;
   report a blocker only when correcting it would change a settled decision, need
   authority you lack, or need input only the user can give.
5. **Evidence recorded.** Did this change behavior? Were existing tests inspected?
   Tests added / changed / strengthened / deliberately unchanged (with reason)? If no
   test changed, is the justification deliberate (pure config, no behavior change,
   manual-only surface) and paired with replacement verification? Record:
   `behavior_changed`, tests inspected, tests added/changed/used unchanged, red
   failure or characterization observed, verification command + result, exception
   reason.

Then mark the task complete and decide whether to commit (§ 6).

## 2. Evidence strategy

| Situation | Action |
|---|---|
| An existing test already fails for the intended behavior | use it as the red evidence; no duplicate test |
| An existing test covers the contract but asserts the old/wrong expectation | update it, run it, see the expected failure, then implement |
| An existing test is over-mocked or misses the real chain | strengthen/refactor it narrowly, see it fail for the right reason |
| No test covers the behavior | add the smallest focused failing test or characterization test for the slice |
| Testing is inappropriate (trivial rename, pure config/styling, generated artifact, manual-only surface) | record the no-test exception and the replacement verification before marking complete |

Guardrails (with `test-driven-development`):
- Do not write the test and the implementation in the same step when working proof-first.
- Do not skip verifying that a new/changed test fails **for the expected reason**.
- Do not over-implement beyond the current behavior slice.
- No duplicate regression test when an existing test is the right home — strengthen
  that one, then watch it fail.
- A test must fail when the behavior it names breaks, and keep passing when only the
  implementation changes. It fails that bar when its expected value comes from the
  code under test, when a mock/fixture supplies the result the code should produce,
  or when it asserts calls between internal parts instead of what the code returns,
  stores or sends across its boundary.
- No production export, flag, wrapper or hook that only tests use when the real
  entry point can drive the behavior.

Honor an `Execution note`'s intent: proof-first → failing test first; characterize →
capture existing behavior first; "not unit tests" → run the named replacement
verification and record why.

**Test discovery.** Before changing a file, find its tests (search for test/spec
files that import, reference or share naming with it). Start from the plan's test
files/scenarios, then look for coverage it did not enumerate. New behavior → new
tests; changed behavior → modified tests; deleted behavior → removed/updated tests.

**Test scenario completeness.** Tests prove the behavior the task builds. Make vague
scenarios concrete ("validates correctly" → named inputs and expected outcomes).
Draw from the categories the task really has: happy path; edge cases in inputs it
really receives; error paths for failure handling it builds; integration across a
layer it changes, exercised without mocks. A category the plan left out is not a gap
to fill — do not add scenarios (or build handling) for failure paths, validation or
edge cases the task does not build.

**System-Wide Test Check.** Before marking done, trace what the change touches
beyond its own files — callbacks, middleware, observers, hooks up to two levels out,
and any other interface that already exposes the changed behavior. Read the code,
not the docs. What worked through those paths must still work: run or update their
tests. A leaf change touching none of them passes at once.

## 3. Build what was asked

The plan's tasks and scope (or the request, without a plan) define what gets built.
Add a mechanism nobody asked for — guard, retry, fallback, validation layer, option,
mode, abstraction, support on another interface — only when an existing contract
requires it or:
- leaving it out lets harm land before anyone catches it (trace that the failure can
  actually happen here; something that *notices* the failure counts, an instruction
  asking a person to avoid it does not); or
- adding it later would be expensive: stored data or its format, a public/shared
  interface, money, security.

Give a mechanism that passes its smallest form. One that fails is not built: report
it as *considered, not built* with one line on why. When you cannot tell, build it.
A plan non-goal stays unbuilt unless implementation turns up evidence the plan did
not have — then build it and say what the evidence was. **Never narrow requested
behavior to fit a safeguard** (delaying, gating, capping, skipping part of it). A
real conflict between a needed safeguard and requested behavior: if the plan/request
already specified the design carrying the risk, build it as specified and report the
risk; if it is left open, stop before building either side and ask (or return it as
a blocker).

Replacing a function, type or module whose callers are all in this repository →
update the callers and remove the old version in the same change (no wrapper or
alias). An interface used outside the repository, or one the plan says to keep, is
an existing contract and keeps working.

**Plan IDs stay out of written files.** U-, R-, A-, F-, AE-, KTD- and task numbers
mean something only with the plan open. Keep them out of code, comments, docs,
scripts and skills; write what the requirement says instead
(`# allowlist read-only tools`, not `# (R7)`). Use them in blockers, deferred-work
notes, task summaries and final verification — not in routine status updates — and
never invent IDs the plan does not supply.

Batch independent reads within a task (the plan's referenced files, pattern
searches, test discovery) into one response; only write-and-verify is sequential.

## 4. Settled decisions

A decision the plan labels as settled by the user (e.g. `session-settled:`
user-directed / user-approved) is not yours to improve. Details the plan leaves open
remain your judgment, and a real defect inside a settled approach is still reported
at full strength. If implementation shows a settled decision is unworkable
(infeasible, wrong thing, destructive), that is a blocker to report — never a silent
workaround.

## 5. Simplify as you go

After a cluster of related tasks (every 2–3, or at a phase boundary), review the
recently changed files for duplicated patterns, shared helpers, reuse and efficiency
— especially with subagents, which cannot see patterns emerging across tasks. Not
after every task: early patterns may diverge intentionally later. Preserve the tests
the evidence record names as proof (red-before-fix tests, characterization coverage)
and every structure the plan marks as settled (deliberate duplication stays). Use
the `refactoring` skill, if installed, at boundaries where the substantive
(human-authored, non-generated, non-fixture) changed code is ≥30 lines; otherwise
review the files yourself. In return-to-caller mode, commit the pass once its checks
pass and record that commit as `simplified_through`.

## 6. Incremental commits

Never commit while its tests fail. Heuristic: *can I write a message that describes
a complete, valuable change?* Yes → commit. "WIP"/"partial X" → wait. Tasks/units
are the starting guide for boundaries; a large task may need several commits, small
related ones may land together.

Message: project convention in context → the recent log's pattern → Conventional
Commits (`type(scope): description`); the user's override wins. Preserve the full
message; if the commit owner cannot take it, stop and report rather than truncate.
Write the message to a file outside the repo and pass it with `-F` so the shell
never interprets it:

```bash
<project test command>                      # e.g. npm test, pytest, go test ./...
git add -- <files of this unit>             # never `git add .` / `-A`
git commit -F <message-file> -- <files of this unit>
```

No tool-generated attribution in commits — follow the project's authorship policy
(many projects forbid AI attribution trailers). Workers never make canonical commits
(see `reference/parallel-waves.md`).

## 7. UI verification (when applicable)

- **Built from a design file (e.g. Figma):** dispatch a generic subagent seeded with
  `templates/design-sync-prompt.md` to compare implementation vs. design; apply the
  fixes that hold up against project conventions; compare again until it reports a
  match or only differences you judge intentional. No subagent → run the prompt
  yourself.
- **Other user-visible UI changes:** check the changed UI in a browser at desktop and
  mobile widths when browser tooling exists. None → review the layout code for
  overflow and responsive breakage and record that browser verification was
  unavailable.
