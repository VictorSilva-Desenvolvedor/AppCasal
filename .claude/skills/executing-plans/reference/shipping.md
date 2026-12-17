# Shipping — quality checks, review gate, residual work, hand-off

Standalone runs only (return-to-caller runs never enter this: the caller owns it).
Read when every task is complete and locally verified. The detailed commit/PR
mechanics live in `finishing-a-development-branch`; this file says what must be true
before handing off, and what the hand-off carries.

## Phase 3 — Quality check

1. **Core checks.** Run the project's full test suite and its configured linter on
   the finished change.
2. **Simplify** (separate from review). Use the project's threshold if it has one;
   otherwise at ≥30 substantive changed code lines (human-authored code, not total
   diff) use the `refactoring` skill if installed, or a brief manual pass for obvious
   duplicate/dead code. Skip for purely mechanical diffs (formatting, dependency
   bumps, lint-only, generated artifacts). Keep the proof tests untouched.
3. **Code review — the completion gate.** Shipping is **not done** until exactly one
   of these is recorded:
   - a **completed review receipt** from an actual run of the `code-review` skill
     (its verdict, findings and coverage) — or, for runs that already did the
     executing-plans final review, that review's ledger lines;
   - an explicit skip phrase, with a one-line reason:
     `Code review: skipped (mechanical diff)`,
     `Code review: skipped (review skill unavailable)`, or (interactive only)
     `Code review: tool-native fallback`.

   Silent omission is invalid. A failed, degraded or skipped review is not a receipt.
   **Never substitute** a mental self-review, "prior findings already applied", or
   skimming. Skip only for a purely mechanical diff (formatting, version bumps,
   lint-only, generated; multi-file mechanical included). Behavior-bearing edits,
   control-flow / error-class changes, tests-for-behavior and *applying review
   findings* are not mechanical. Pass a "deep/full review" request through when the
   plan, task or user asked for one.

   **Review is not fix — two steps.** 3a: run the review read-only and keep its
   receipt. 3b: the caller (you) applies fixes per § Applying findings.

   **Review skill unavailable** (its definition fails to load, or a top-level run
   ended without a usable receipt and no recovery remains): interactive session →
   use your tool's native review command if one exists, fix inline, write
   `Code review: tool-native fallback`. Non-interactive (pipeline, or nothing
   available) → write `Code review: skipped (review skill unavailable)` and add an
   explicit manual diff scan to Final validation. Never ship a non-mechanical change
   with no review of any kind.
4. **Residual Work Gate** (when the review left justified unresolved findings).
   Compare its findings with the fixes applied and the requested outcome. Close
   rejected claims — they are not unfinished work. Continue authorized fixes needed
   for completion without asking again. An unresolved problem that prevents the
   outcome, or shows an agreed decision cannot work, is not a leftover risk: resolve
   it within existing permission or stop as `blocked` with the missing evidence or
   decision, the consequence and a recommendation (autonomous runs return the
   blocker; group related decisions). Concerns that don't block completion need no
   menu. Before Final validation record each justified concern, why it is deferred
   and which review raised it — in the PR's `## Unapplied review findings` section,
   or in the tracker (§ Tracker deferral) when authorized. Neither available → return
   them in full and say they are recorded nowhere else. Recording a concern grants
   no permission to act on it. Skip the gate when nothing justified remains.
5. **Final validation.** Re-open the plan (context may have been compacted) and check
   the active tasks, requirements, verification section and Definition of Done
   against the diff (for one PR group, only that group's share). Ready when:
   - every task is complete and every `Deferred to Implementation` question resolved;
   - tests and lint pass, and new/changed behavior has coverage or a recorded reason;
   - each plan requirement is satisfied by the work;
   - code from approaches that didn't pan out is removed;
   - UI built from a design matches it;
   - after `Code review: skipped (review skill unavailable)`, a manual diff scan found
     nothing that blocks shipping.

**Gate details (do not skip):**
- Simplify: pass the plan path or a scope hint when the change was narrowed, and the
  path of each test the evidence record names as proof. Simplify never replaces review;
  review runs regardless.
- The review sizes itself: do not classify "lite vs. full" yourself; the only
  escalation you pass is an explicit deep-review request. Pass the plan path, the PR
  group label (multi-PR plans) and the resolved diff base when known. A generic
  `review` entry in your tool's catalog is not this step unless the review skill
  cannot load.
- Unavailability is proven only by the skill definition failing to load or the
  top-level run ending without a receipt; intermediate internal events, or a missing
  runner/binary while the definition loads, are not evidence — let the review own its
  recovery.
- Completed receipt with no actionable findings → record that and go straight to the
  Residual Work Gate. A reported finding count alone never decides whether to stop.
  The gate is also skipped when the dedicated review was legitimately skipped.

## Applying findings (after the review ran — do not re-run it)

Consume the review output already in hand (verdict, findings with stable `#`,
artifacts). Review failed → stop shipping and report why; degraded → note partial
coverage before applying. Only a caller that reached this point *without* a review
runs one, once.

The review step is **review-only** here: it reports findings and writes artifacts,
and never mutates the checkout, commits, pushes or files tickets — the caller (you)
decides what to apply. Inputs: the parsed result (`status`, actionable findings,
findings, artifact path, run id) or the markdown "Actionable findings" summary, plus
per-reviewer detail (why it matters, evidence) from the artifact directory. Reuse each
finding's stable `#` in commits, in the record of unapplied findings (PR section or
ticket) and in subagent prompts. A cold caller runs the `code-review` skill once,
explicitly (a casual "review my changes" is not a substitute), passing the plan path
when one was used and the diff base when already resolved (omit it for a PR
number/URL); machine-readable output for parsing, markdown when a human reads it.

**Check before applying.** You decide which findings are valid and which fixes you
may apply. Verify each against the evidence and the requested outcome. Reject
incorrect claims, unsupported problems, and preferences whose benefit doesn't
justify the change; record why (they are not carried as unfinished work). Apply
justified, reversible fixes within the agreed scope, choosing technical fixes from
project evidence — a design choice does not automatically need the user. Neither a
confidence score, an auto-fix label nor a concrete suggested fix proves benefit or
grants permission. A significant problem without a suggested fix gets investigated
before it is deferred. **Defer** when essential evidence is unavailable, a product
preference is the user's, the work would expand scope, or you lack permission.
Passing tests do not prove an unverified safety property or authorize changing an
agreed requirement. For an important, specific choice that ordinary inspection
cannot settle, an independent second opinion (another model/session) can inform —
never authorize — your decision; reviewer disagreement alone is not enough. Give it
the subject, the known constraints and where the evidence lives; it grants no
permission to edit and never auto-starts a panel of models. At the Residual Work Gate,
explain for each deferral what decision is needed and what depends on it. You may
investigate a small question directly; delegate broader research instead of loading
every cited file — you stay active through tests, commits and hand-off, so context
is the cost delegation avoids.

**Where each fix runs.** Apply inline the fixes whose code is already in your
context or is a small region; dispatch subagent batches when fixes need code you
have not read, or when disjoint files form a real parallel wave. Batching:
1. sort by severity (P0/Critical first);
2. **group by file** — all findings on one file → one subagent, in severity order;
3. disjoint file sets may run in parallel (`reference/parallel-waves.md` rules);
4. one file with many findings (>~8) → serial passes on that file, highest severity
   first, the next pass starting after the prior one returns (or merges);
5. never merge unrelated files into one batch to save agents; co-batch only findings
   that reference the same small related change.

Per-batch prompt: only its findings (`#`, severity, file, line, title, suggested
fix, whether it requires verification, why it matters); skip with a one-line reason
when the evidence no longer matches; follow the checking rules above; return
decisions that still need the user; do not re-run the review; in a shared directory,
do not stage or commit — return which `#` were applied/skipped and which files
changed.

After inline fixes and after each wave: review the diffs (scope = assigned `#`),
run tests (any finding requiring verification → targeted tests; multi-file →
broader suite), commit (`fix(review): apply findings #…`) unless worktree-isolated
subagents merge their own work per the parallel-waves rules; repeat until every batch
is done. **Summary (required):**
which `#` inline, which batches, applied vs. skipped, artifact path, verification results, what
justified work remains; keep rejection reasons with the review evidence. A skipped
low-value suggestion is not a deferred concern. Remaining justified findings are
residual work → Residual Work Gate. Re-review only if the diff changed materially.

## Tracker deferral (optional)

When authorized to file residual findings as tickets:
- **Detect** the tracker from the project instructions in context (then
  CONTRIBUTING, README, PR templates, tracker URLs). Record
  `{tracker_name, confidence (high when named explicitly), named_sink_available
  (you can actually invoke it: MCP tool loaded, CLI authenticated, API credentials
  present), any_sink_available}`. Probe at most once per session and only when a
  deferral is imminent (`gh auth status` + `gh repo view --json hasIssuesEnabled`
  for GitHub; discover MCP/connector tools before assuming they are absent).
- **Fallback chain:** named tracker → GitHub Issues via `gh` → no sink (findings stay
  in the report / are returned to the caller; never only in chat — that does not
  persist).
- **Interactive vs. non-interactive:** interactive confirms the first generic-label
  deferral and, on failure, asks *Retry / Fall back to next sink / Convert to skip*
  (numbered options in chat when there is no question tool). Non-interactive never
  prompts, falls through silently and returns
  `{filed: [{finding_id, tracker, url}], failed: [{finding_id, tracker, reason}], no_sink: [{finding_id, title, severity, file, line}]}`.
- Labels name the tracker only when confidence is high and it is invocable;
  otherwise generic wording; no sink → the defer option is not offered (say why).
- **Ticket:** title = finding title (≤10 words); body = plain-language problem (why it
  matters), suggested fix, evidence quotes, source (PR link, or branch + head SHA;
  back-fill the PR link later, best effort), metadata
  (`Severity`, `Confidence`, `Reviewer(s)`, `Finding ID`); severity label
  (P0–P3) when supported; truncate over-long bodies with a pointer to the review
  artifact. `finding_id = normalize(file) + line_bucket(line, ±3) + normalize(title)`.
- **Probe details.** Probe the `gh` fallback even when a named tracker was found but
  is unreachable, so a repo with no documented tracker but working `gh` still offers
  deferral. No routing question (zero residual findings) → no probes. A cached
  `named_sink_available = true` is never re-probed per deferral. For API trackers,
  look for credentials wherever the tool exposes them (environment, connector auth,
  a documented secrets location), not only shell variables. Detection is reasoning,
  not a fixed file checklist; when the obvious sources don't settle it, use generic
  labels and confirm with the user first (interactive only).
- **Ticket body sources.** Take *why it matters* from the reviewer's artifact for that
  finding (matched by the same `finding_id`); without a match, fall back to the
  finding's title, severity, file and suggested fix. Add a category label from the
  reviewer name when the tracker convention supports it. Put the `finding_id` in both
  the truncated body and the metadata so the artifact stays discoverable.
- **Failure prompt (interactive):** "Defer failed: <tracker> returned <error>. How
  should this finding be handled?" → *Retry on <tracker>* (once, for transient
  errors) / *Fall back to next sink* / *Convert to skip — record the failure* (noted in
  the completion report's failure section). Non-interactive: fall through; every tier
  failed → `failed` bucket; never any sink → `no_sink` bucket.
- Why there is no "in-session task" tier: in-session tasks do not outlive the session,
  so they are not durable filing.
- Question tool: use whatever blocking question tool your environment lists (match by
  capability; load it if listed but unloaded); fall back to numbered options in chat
  only when none exists or the call errors. Never silently skip the question.
- A tracker that fails at execution is marked unavailable for the rest of the session;
  `any_sink_available` drops to false only when every tier is confirmed broken (a
  failed Linear call that succeeds via `gh` keeps it true).
  When unsure, prefer an explicit user-facing notice over silent pass-through — a
  deferral with no durable artifact and no message is data loss.

| Tracker | Interface | Body | Severity |
|---|---|---|---|
| Linear | MCP (preferred) or API; project from the docs; assign to the reporter if the tool exposes user context | Markdown | priority field, else in body |
| GitHub Issues | `gh issue create` (label-less retry on first label failure) | Markdown | `--label P0…P3` when labels exist |
| Jira | MCP or API; project from the docs (its markdown dialect differs from GitHub's) | plain text unless the tool converts markdown | priority field |
| No sink | — | interactive: defer option omitted, findings stay in the report; non-interactive: `no_sink` bucket | — |

## Phase 4 — Ship it

1. **Validation context.** Note whether the work has observable behavior (UI, CLI
   output, runnable API/library example, generated artifacts, workflow output) and
   summarize any manual validation. Use your tool's own browser/screenshot/recording
   capabilities only when the user asks or the artifact already exists (do not launch
   a dedicated evidence-capture workflow); pass user-supplied evidence (URL, embed,
   local path) along as PR-description context.
2. **Ship-handoff gate.** Confirm the review gate is satisfied (receipt or exact skip
   phrase) before any commit/PR step — never "push and review later". **Do not
   publish what the user did not offer** (a push sends the whole branch and the PR
   spans every commit on it): if the branch carries pre-existing commits
   not on the remote (or you could not tell) and they are not already in an open PR,
   commit locally only (excluding the pre-work files), say in one line what stayed
   local and why, and offer to push/open the PR on request. Don't ask first: a local
   commit is reversible and one word gets the rest. No receipt and no skip phrase →
   stop and run step 3 (or write the legitimate skip). Carry the receipt summary or
   skip phrase into the shipping summary and PR context.
3. **Project-defined shipping process wins** (a named skill/command, a stacking tool,
   documented steps — conventions like message format are not a process). Precedence:
   the user's stated preference for this run > the project's process > the default.
   A skill folder merely existing is not a directive — the instructions must say so.
   Hand it the same context (state in the summary any piece it cannot take; for a
   mechanical diff, the "no post-PR watch needed" condition). The excluded paths are a
   constraint, not context: if it cannot keep them out of the commit, do not use it.
   The ship-handoff gate and the publish rule hold whichever process runs.
4. **Default:** use `finishing-a-development-branch` for commit, push and PR, passing:
   the plan summary and key decisions; testing notes; evidence context; design link;
   the review receipt or skip phrase; the excluded pre-work paths (every pre-work-scope
   file this run did not commit — untouched WIP and leave-uncommitted files alike); a "no post-PR watch
   needed" note for mechanical diffs; any stack arrangement already stated; and the
   accepted residual findings verbatim as `## Unapplied review findings`
   (`- [ ] <severity> — <file:line> — <title>`, suggested fix beneath). Back-fill the
   PR URL into any tickets filed. User wants commit without PR → commit locally after
   the same gate.
5. **Notify the user:** what was completed, the PR link, follow-up work, next steps,
   the multi-PR group report when applicable (`reference/multi-pr-delivery.md`), and
   the "Rulings I made" / "Deferred minors" lists.

*Optional, with the compound-engineering plugin installed:* its `ce-commit-push-pr`,
`ce-commit` and `ce-code-review` skills implement these steps; this file is the
tool-agnostic contract.
