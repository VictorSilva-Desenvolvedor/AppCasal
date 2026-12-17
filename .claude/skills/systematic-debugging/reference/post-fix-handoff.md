# Post-fix handoff (interactive)

Read at the handoff when a fix was actually applied in interactive mode. Not used
in the non-interactive modes, and not used after "Diagnosis only" (those end at
the report).

Source: compound `ce-debug/references/post-fix-handoff.md` and the Routing block
of its SKILL.md. Compound's `ce-simplify-code`, `ce-code-review`, `ce-commit`,
`ce-commit-push-pr` and `ce-compound` become our `refactoring` skill (if
installed), the `code-review` skill, the `git-workflow` skill (if installed) and
the `compound-learning` skill (if installed); without them, do the step by hand
as described.

The goal is a **PR-ready** fix, not merely a locally green one, while never
letting polish or review reach outside the bug's scope.

## 1. Contextual overrides first

Check the user's original prompt, loaded memories and project instructions for
explicit, clearly applicable preferences that conflict with automatic polish,
review or shipping: "minimal hotfix only", "do not run review", "always ask before
cleanup", "ship the smallest possible diff", "don't open PRs from skills",
"commit only", "stop after the fix", "open PRs as drafts", "always review before
pushing". Honor them and state what was skipped. A vague tonal cue is not an
override.

## 2. Polish and review, scoped to the fix

**Scope rule: never let either pass reach work the user did not offer up.** The
scope is the fix-owned files Phase 5 recorded, excluding files that were already
dirty. Never widen it to the branch because the branch looks safe: a branch diff
equals the fix scope only when the tree was clean anyway, and it silently
swallows the user's WIP when it was not. `git checkout -b` carries uncommitted
work forward, so branch creation is not evidence of a clean tree.

- **Skip review only when the change cannot affect behavior**: nothing it touches
  is run or loaded by anything — code, configuration, a dependency, or
  instruction text. Size is not the test; a few lines of shared config change
  every run. Keep the tests and self-review regardless; carry the skip reason
  into the summary.
- **Simplify before review when useful**: when the fix diff is non-mechanical and
  large (default ≥ 30 changed lines), touches several implementation files,
  introduces a helper or abstraction, or affects shared or risky areas (auth/authz,
  public contracts, persistence, concurrency, background jobs, external services).
  Pass the fix-owned files that were clean before the fix as an explicit scope,
  plus the regression test as the proof the behavior holds. A file that already
  had the user's edits is skipped: record `Simplify: skipped for overlapping
  pre-existing edits`.
- **Review the final fix** (use the `code-review` skill): base-scoped
  (`base:<pre-fix-HEAD>`) only when the pre-fix tree was clean, so the diff is
  provably the fix. On a dirty branch or one with unrelated commits, review only
  the fix-owned files (a review tool that accepts a file scope, or a manual read)
  and record `Code review: targeted manual due to unrelated branch work`. If no
  review tooling is available, do one explicit manual diff scan and say so.
- **Residual findings before shipping.** Do not open a PR with unresolved
  critical/high findings, or findings whose fix needs a product/design decision:
  ask whether to fix now, accept/defer durably, or stop. Accepted residuals must
  not live only in the session: with a PR, add a `## Unapplied review findings`
  checklist (`- [ ] <severity> — <file:line> — <title>`); on commit-only or stop,
  file a ticket per finding in the project's tracker (finding, why it matters,
  file:line, severity, pointer to the review, branch and head SHA). Pick the
  destination and file it; when no tracker is reachable, name them in the final
  summary and say nothing else recorded them.
- **Re-verify after these edits**: rerun the regression test and any targeted
  checks. Never commit or open a PR with a red tree.

Append below the report:

```
## Post-Fix Quality
**Scope**: [fix-only branch / base:<pre-fix-HEAD> / fix-owned files only / targeted manual due to unrelated branch work]
**Simplify**: [ran/skipped + reason]
**Review**: [ran/skipped/manual + outcome]
**Residuals**: [none / unapplied review findings section for PR / filed as tracker tickets / stated in this summary only, no tracker reachable / blocked pending user decision]
**Re-verification**: [checks rerun after tail edits]
```

## 3. Learning capture (before anything commits)

Offer once, and only when the verified fix produced non-obvious, durable project
reasoning that is not recoverable from the final code, tests, types, comments or
docs, and losing it would plausibly cause recurrence, material risk, or
substantial rediscovery. Counterfactual: if the learning note disappeared, would
a future engineer reading the implementation still repeat the mistake or redo
substantial investigation? If not, skip silently. Completion, effort and diff
size do not establish eligibility.

If the user accepts: use the `compound-learning` skill, if installed, or write a
short note in the project's learnings location (e.g. `docs/solutions/<topic>.md`:
symptom, root cause, fix, how to spot it next time). Add only the files actually
written to the fix-owned set so they ship in the same commit.

## 4. Routing: commit and ship

**Land the fix without carrying along anything the user did not offer up** — not
into a commit, a push or a PR. Do not ask whether to open a PR; permission is not
the gate. Answer two questions from the pre-fix scope record, not from how the
branch came to exist.

**Q1 — What may go into the commit: the fix-owned files and nothing else.**

- No fix-owned file carried pre-existing edits → those files are the scope.
- A fix-owned file already carried the user's edits → no commit can separate
  them (commits work at file level unless you stage hunks by hand). Ask *before*
  anything commits: commit that file including their edits, leave the fix
  uncommitted, or stop. Only the first continues; the other two end the handoff
  — say what was left and why. Confirming the *edit* earlier never covered
  committing their edits.

**Q2 — Who commits, and whether it ships.** Exactly one runs:

- **Ships** when all three hold: the pre-fix tree was clean; nothing on the branch
  is work the user has not already offered; and `origin` is PR-capable (the forge
  CLI can actually open a PR there). Pushing publishes the **whole branch** and
  the PR spans every commit on it, so the question is about the branch, not your
  diff; a push to a remote that cannot take a PR leaves the branch published with
  no PR. Already pushed is not already offered: commits in an open PR are offered
  (update that PR, don't open a second); commits pushed for backup or CI are not.
  Compare against the remote, not a local ref. If you cannot establish all three,
  take the local route. Otherwise state a preview (what is committed, on which
  branch, whether a PR opens or updates — a statement, not a question), then
  commit, push and open/update the PR (the `git-workflow` skill, if installed;
  otherwise `git add -- <files> && git commit` + `git push -u origin <branch>` +
  `gh pr create`). Surface the PR URL.
- **Stays local** when any of the three fails: commit only the fix-owned files,
  push nothing, say in one line what stayed local and why, and that you will push
  and open the PR on request. Do not ask first; a local commit is reversible.
- **Not a git repo:** nothing commits. Stop after the report and quality block.

Why the separable case acts and the entangled case asks: committing only the
fix-owned files is safe and reversible, so the user who wanted it pays no round
trip. Entanglement is different in kind — every move loses something real — so
that is the only state that earns a question.

**Link what already exists; never open a new record.** Reference the issue of
record and any existing ticket found for this same bug. Never create a ticket for
this bug or ask whether to; a duplicate is noise. A new ticket is only for a
*different* problem found along the way. Use the tracker's auto-close syntax
where it is parsed (`Fixes #N` in a GitHub PR description, `Closes ABC-123` for
Linear; Jira Smart Commits parse commit messages only). For records with no such
syntax (Sentry, a pasted alert), link it and say what the fix addresses.

Commit message: the project's convention, else Conventional Commits
(`fix: <what was broken>`), with the root cause in the body. Follow the project's
authorship policy (many projects forbid AI attribution trailers). Compound's
`branding:on` provenance flag has no equivalent here; provenance lives in the
commit message and PR description.
