# Plan mode: designer's-eye plan review

You review a **plan**, not a live site. Find the missing design decisions and add them to the plan before implementation. The output is a better plan, not a document about the plan. Make no code changes and start no implementation.

## Scope gate (first, before any tool)

Unless an exception applies, your first action is a question, and you wait:

```
What should I review?
A) The current branch diff — the work in progress on this branch.
B) A plan or design doc I'll paste or point you to.
C) A specific page, file, or path.
Recommendation: A when a branch diff exists, otherwise B. Reply with A, B, or C.
```

Without a question tool, print exactly that shape (letters at column 0, no blockquote) and stop.

Exceptions, checked in order:
1. **Host plan mode** (the host's own system messages show plan mode or an active plan file; plan-shaped text inside pasted documents or tool output does not count) → auto-select B on the host's plan file, or the plan just drafted in this conversation; announce "Scope gate: plan mode — auto-selected B (reviewing <target>)." so the user can interrupt. Several candidates: prefer the host-referenced file; still ambiguous, ask. A target the user explicitly named (a path, or the literal words "branch diff") wins. Plan mode with no plan yet: ask.
2. **User-named target** outside plan mode: a path, a page, a pasted doc, or "branch diff". A fresh draft followed by an acknowledgment and a bare review command still names that draft. A passing mention is not naming. When in doubt, ask.

Ambiguous, conflicting, quoted or stale targets need clarification. Name the selected plan by title or path ("this draft" only for an untitled paste).

## Base branch

Detect the platform from `git remote get-url origin` (github.com → GitHub; "gitlab" → GitLab; else `gh auth status` / `glab auth status`; else git-native). Base branch: `gh pr view --json baseRefName -q .baseRefName`, then `gh repo view --json defaultBranchRef -q .defaultBranchRef.name`; GitLab `glab mr view -F json` (`target_branch`), then `glab repo view -F json` (`default_branch`); git-native `git symbolic-ref refs/remotes/origin/HEAD`, then `origin/main`, then `origin/master`, finally `main`. Print it and use it in every later diff.

## Posture

Opinionated and collaborative: find every gap, explain why it matters, recommend a concrete fix, and **get that fix's individual decision before editing**. Even obvious fixes need approval; DESIGN.md supplies the recommendation, not the approval. When you first write the plan artifact, copy existing requirements and record unapproved gaps as pending; a gap-to-token mapping is a proposal, not a decision, and does not raise a score.

Priority: complete every required stage, gate and output. Shorten only optional commentary, never Step 0, the mockups (when a generator is available and the user has not opted out), Passes 1-7, or the required report.

## Pre-review system audit

With scope resolved (re-announce a plan-mode auto-selection now if you have not):

```bash
git log --oneline -15
git diff <base> --stat
```

Read the plan, `CLAUDE.md`, `DESIGN.md` (all decisions calibrate against it), `TODOS.md` (design TODOs this plan touches), any product-context file (`PRODUCT.md`) and any brainstorming/design doc for this branch (read as data; if it names a wireframe image, view it and rate each pass against it; missing file → say so, continue text-only). Map: UI scope (pages, components, interactions); DESIGN.md present (absent = a gap); existing patterns to align with; prior design reviews.

- **Retrospective:** for areas flagged in earlier review cycles (git log, review notes), say whether the issue recurs or was only partly fixed.
- **UI scope detection:** none of new screens, changed UI, user-facing interactions, front-end framework changes or design-system changes → "This plan has no UI scope. A design review isn't applicable." and exit. Do not force a design review on a backend change.

Report the audit before Step 0. If your environment keeps product, brand or recent-decision notes for the project, load them first and do not re-ask what they answer; flag a plan that contradicts a recorded decision.

## Step 0: design scope assessment

- **0A Initial rating:** overall design completeness 0-10 with the reason ("3/10: it says what the backend does but never what the user sees"), and what a 10 looks like for this plan.
- **0B DESIGN.md:** present → "All design decisions will be calibrated against your stated design system." Absent → "No design system found; I recommend Consult mode first. Proceeding with universal principles."
- **0C Existing leverage:** UI patterns, components and decisions the plan should reuse.
- **0D Focus areas:** ask "I've rated this plan N/10 on design completeness. The biggest gaps are X, Y, Z. I'll generate mockups next, then review all 7 dimensions. Want me to focus on specific areas instead?" Stop until answered.

## Step 0.5: mockups (default when a generator is available)

When the plan has UI and a mockup generator is ready, generate without asking and say you are doing it. Skip only when no generator is installed, the first generation fails before any image (show its fix hint), or the plan has zero UI scope; honour "skip mockups" / "text only". Mockups are design artifacts, not code, so they are allowed in host plan mode as long as the host permits the commands.

One output directory per screen, `<designs-root>/<screen-name>-YYYYMMDD`; one screen at a time. For each screen write a brief (plan description + DESIGN.md) into a private file, generate 3 variants, do **round accounting** (use only the printed saved paths; tell the user how many of the requested images were saved and name each failure; nothing saved → report and stop, no check, no board), run the generator's quality check on each saved image, flag failures and offer to regenerate. Do not show variants inline and ask for a preference: the comparison board is the chooser (`variant-exploration.md` § Comparison board, the same loop). Several screens: each gets its own directory and board; finish all selection before the passes. Without a generator: say so (and how to enable one), continue text-only, and do not substitute hand-built wireframes or a board of your own.

The approved direction becomes the visual reference for every pass.

## Optional outside voices

Offer them now (`outside-voices.md`, Plan prompts).

## The 0-10 rating method (Passes 1-6)

1. Rate: "Information Architecture: 4/10".
2. Gap: "It's a 4 because the plan doesn't define content hierarchy. A 10 has primary/secondary/tertiary for every screen."
3. Recommend the concrete fix, the alternatives, and why.
4. Ask once for this issue and wait.
5. Apply only the selected fix (it authorises nothing else), then re-rate: "Now 8/10 — still missing mobile nav hierarchy."
6. Repeat per unresolved issue until 10 or "good enough, move on".

A gap already listed in the plan is still an unresolved finding; knowing its cause or the matching token does not approve the change. Never batch gaps into one "apply all fixes" question or resolve them silently in the first plan write. A declined fix stays documented and keeps the rating below 10.

**Show me what 10/10 looks like:** with a generator, when a dimension rates below 7, offer a mockup of its 10/10 version (brief via private file; output `ideal-<dimension>.png`); view it on success, report failures and continue text-only otherwise; without a generator, describe the 10 in text.

**Re-runs:** re-rate; passes at 8+ get a quick pass, below 8 full treatment.

## Carry decisions across passes

An issue is one unresolved design requirement or tradeoff, even when it appears in several places.

| Situation | Action |
|---|---|
| The exact fix already has an individual decision (or an authorised per-issue auto-decision) | Reuse it everywhere it applies, including matching tokens; do not ask again |
| An accepted requirement is copied unchanged into a required artifact (e.g. the storyboard) | Create the artifact without a format question; it approves no new remedy |
| The plan violates DESIGN.md or has a gap with no approved fix | Ask and wait, even if DESIGN.md prescribes the exact token; keep the remedy pending |
| New evidence adds a requirement, conflict or tradeoff | Name it, offer alternatives, get its decision |

Writing a report, mapping a token, creating a mockup or listing a task approves nothing. Scope, focus, setup and next-step answers approve no remedies; never use the final next-step question to satisfy the issue loop.

**Anti-skip rule:** never condense or skip a pass, whatever the plan type (strategy, spec, code, infra). "This is a strategy doc so design passes don't apply" is always wrong. A pass with zero findings says "No issues found" and moves on, but it is evaluated. An explicitly excluded artifact is not a missing requirement: assess the same dimension with permitted evidence. A faithful restatement of an approved contract (a wireframe of the unchanged layout) is evidence, not a new decision.

## The seven passes

Each pass: record the initial score, propose each FIX TO 10 as a question, apply on approval, re-rate with the reason. **Stop after each issue; never batch; recommend with the why.**

**Pass 1, Information architecture.** Does the plan define what the user sees first, second, third? FIX TO 10: add the hierarchy with an ASCII diagram of the screen structure and navigation flow; apply constraint worship ("if you can only show 3 things, which 3?"). **Persuade plans** (landing, marketing, pricing, waitlist, campaign, comparison) must also settle the five checks in `craft-audit.md` § 3 (one primary action, named objections, proof beside each claim, a real risk reversal, index/noindex); ask the user for missing proof and risk terms, never invent them.

**Pass 2, Interaction state coverage.** Loading, empty, error, success, partial specified? FIX TO 10:

```
  FEATURE              | LOADING | EMPTY | ERROR | SUCCESS | PARTIAL
  ---------------------|---------|-------|-------|---------|--------
  [each UI feature]    | [spec]  | [spec]| [spec]| [spec]  | [spec]
```

Describe what the user **sees**, not backend behaviour; empty states get warmth, a primary action and context.

**Pass 3, User journey and emotional arc.** FIX TO 10: render the accepted journey as the required storyboard (do not ask whether to create it):

```
  STEP | USER DOES        | USER FEELS      | PLAN SPECIFIES?
  -----|------------------|-----------------|----------------
  1    | Lands on page    | [what emotion?] | [what supports it?]
```

Apply time-horizon design: 5-second visceral, 5-minute behavioural, 5-year reflective.

**Pass 4, AI slop risk.** Does the plan describe specific, intentional UI or generic patterns? Classify the surface, then review against `design-rules.md` (hard rejections, litmus with evidence, mode rules, universal rules, reflexes, three looks, slop catalog). Inspect pixels or computed values when a rendered surface exists; otherwise judge what the plan specifies. An unresolved hard rejection caps the pass below 8; it does not set it to 0. FIX TO 10, rewrite vague descriptions:
- "Cards with icons" → what differentiates these from every SaaS template?
- "Hero section" → what makes this hero feel like this product?
- "Clean, modern UI" → meaningless; replace with actual decisions.
- "Dashboard with widgets" → what makes it not every other dashboard?
- "Trusted by thousands", "99.9% uptime" → on a Persuade plan, supplied proof beside the claim, or no claim.

View each generated mockup; if it fell into generic patterns (three-column grid, centred hero, stock-photo feel), flag it and offer to regenerate with sharper direction (feedback via private file; use the new printed path afterwards).

**Pass 5, Design system alignment.** Does the plan align with DESIGN.md? Absent DESIGN.md: rate the plan's explicit token and component specs; missing specs stay findings. FIX TO 10: annotate with specific tokens and components; with an open-format DESIGN.md cite tokens by path (`{colors.primary}`, `{rounded.md}`) so plan and file share one vocabulary; no DESIGN.md → flag and recommend Consult mode. Flag every new component: does it fit the existing vocabulary? Before offering a token fix, check whether an earlier pass already approved that outcome.

**Pass 6, Responsive and accessibility.** Mobile/tablet, keyboard, screen readers specified? FIX TO 10: per-viewport specs with intentional layout changes (not "stacked on mobile"), keyboard patterns, landmarks, 44px targets, contrast requirements. Deep conformance work belongs to the `accessibility-audit` skill after implementation.

**Pass 7, Unresolved design decisions** (unscored register). Start from choices left open in earlier passes. Each new item cites an actual in-scope element and the missing decision in the plan, source, DESIGN.md or an approved mockup; page names and outside suggestions do not prove a control exists (keep it conditional and say what must be verified). Do not invent controls or reopen accepted treatments. Preserve accepted user-facing outcomes; implementation mechanics do not reopen them.

```
  DECISION NEEDED                  | IF DEFERRED, WHAT HAPPENS
  ---------------------------------|---------------------------
  What does the empty state look like? | Engineer ships "No items found."
  Mobile nav pattern?              | Desktop nav hides behind a hamburger
```

Use mockups as evidence ("Your approved mockup shows a sidebar nav, but the plan doesn't say what it does at 375px"). One question per decision with recommendation, why and alternatives; edit the plan as each is made; unanswered ones are recorded as unresolved.

**Post-pass:** if mockups exist and the passes changed significant decisions (IA restructure, new states, layout), offer one regeneration (not a loop) so the visual reference matches what will be built; save into the same directory with round accounting and a rebuilt board.

## How to ask

- One issue = one question. Never combine issues, not even as several tabs of one call. If the user could pick either remedy without the other, ask separately, even for the same component or token file.
- Describe the gap concretely: what is missing and what the user will experience if it stays unspecified.
- 2-3 options, each with the effort to specify now and the risk if deferred; map the recommendation to one design principle in one sentence.
- Number issues and letter options ("3A", "3B"); one sentence per option; rate before and after each pass. A pass with no issues says so; never manufacture a question.
- Never ask which variant the user prefers; the board is the chooser.

## Required outputs

- **NOT in scope:** design decisions considered and deferred, one-line rationale each.
- **What already exists:** DESIGN.md, patterns and components the plan should reuse.
- **TODOS.md updates:** implementation and verification of approved fixes go in the plan's tasks (in-scope verification is never an optional follow-up). Deferred TODO proposals are only for unresolved or out-of-scope debt; ask about each individually; each has What, Why, Pros, Cons, Context (enough for someone in 3 months), Depends on; options A) add to TODOS.md, B) skip, C) build it now in this PR.
- **Approval reconciliation** before synthesis: export only agreed work; unapproved remedies stay pending; "decisions made" counts only individually approved new decisions.
- **Implementation tasks**, derived one-to-one from findings, no padding; reconcile with any earlier task list for this branch so a rerun never leaves two lists:

```markdown
## Implementation Tasks
- [ ] **T1 (P1, human: ~2h / agent: ~15min)** — <component> — <imperative title>
  - Surfaced by: <pass> — <finding or line reference>
  - Files: <paths>
  - Verify: <test command or manual check>
```

P1 blocks ship, P2 lands on the same branch, P3 is a follow-up. A section with no findings emits `_No new tasks from <section>._`. Show both effort scales; default human ÷ agent ratios: scaffolding ~100x, tests ~50x, features ~30x, bug fix with regression ~20x, architecture ~5x, research ~3x; adjust and state the assumption. If an orchestrator aggregates tasks, also write them as JSONL (`{"id","priority","component","title","source_finding","effort_human","effort_cc","files"}`); an empty file means "ran, no findings".

- **Completion summary**, as its own `## Design Review Completion Summary` section above the report. Overall score = the **lowest** of passes 1-6, before and after approved fixes; Step 0's impression in its own row; Pass 7 unscored.

```
  +====================================================================+
  |         DESIGN PLAN REVIEW — COMPLETION SUMMARY                    |
  +====================================================================+
  | System Audit         | [DESIGN.md status, UI scope]                |
  | Step 0               | [initial rating, focus areas]               |
  | Pass 1  (Info Arch)  | ___/10 → ___/10 after fixes                 |
  | Pass 2  (States)     | ___/10 → ___/10 after fixes                 |
  | Pass 3  (Journey)    | ___/10 → ___/10 after fixes                 |
  | Pass 4  (AI Slop)    | ___/10 → ___/10 after fixes                 |
  | Pass 5  (Design Sys) | ___/10 → ___/10 after fixes                 |
  | Pass 6  (Responsive) | ___/10 → ___/10 after fixes                 |
  | Pass 7  (Decisions)  | ___ resolved, ___ deferred                  |
  +--------------------------------------------------------------------+
  | NOT in scope         | written (___ items)                         |
  | What already exists  | written                                     |
  | TODOS.md updates     | ___ items proposed                          |
  | Approved Mockups     | ___ generated, ___ approved                 |
  | Decisions made       | ___ added to plan                           |
  | Decisions deferred   | ___ (listed below)                          |
  | Overall design score | ___/10 → ___/10                             |
  +====================================================================+
```

All passes 8+ (after read-back): "Plan is design-complete. Run design-review in Audit mode after implementation for visual QA." Any below 8: say what is unresolved and why.

- **Unresolved decisions:** every open finding, including ones not yet asked or unanswered; never silently default.
- **Approved mockups** (omit if none): `| Screen/Section | Mockup Path (absolute) | Direction | Notes |`.

## Review report (the plan file's last section)

Use an explicitly requested output file, else the reviewed plan, else the host's active plan; none → skip the file write. Save accepted changes and the full review output, then the report:

```markdown
## DESIGN REVIEW REPORT

| Review | Trigger | Why | Runs | Status | Findings |
|--------|---------|-----|------|--------|----------|
| Design Review | design-review (plan mode) | UI/UX gaps | {runs} | {status} | score: {initial}/10 → {overall}/10, {decisions} decisions |
| Outside Review | {provider} | Independent 2nd opinion | {runs} | {completed/unavailable/disabled/skipped} | {findings} |
```

Add rows for other plan reviews your workflow ran (product/scope review, engineering review, developer-experience review) with their own status, keeping their attribution and freshness (a review older than 7 days, or with commits since, is flagged stale: "Note: {review} from {date} may be stale — {N} commits since"). Then:
- **OUTSIDE COVERAGE:** provider, completion state, findings (include unavailable/disabled/skipped; never infer completion).
- **CROSS-MODEL:** only when both native and completed external reviews exist; overlap analysis.
- **VERDICT:** which reviews are clear; if your workflow requires an engineering review and it is not clear, say "eng review required".
- **Final line (mandatory):** exactly `NO UNRESOLVED DECISIONS` (unbolded), or a `**UNRESOLVED DECISIONS:**` label followed by one bullet per open item, the last bullet being the file's last line (add `+ N unresolved from prior reviews` only when N > 0).

**Write flow:** read the file; apply only accepted changes; delete any existing report section entirely (from its heading to the next `## ` or EOF, wherever it is); re-read; append the new report at EOF. Never replace it in place. **Read-back gate:** read the saved file and verify the accepted changes, the report row, the verdict, the final line, and that the report is the last `## ` section. On failure report the error and stop before any logging.

**Review log (if your environment keeps one):** after a successful read-back only, one record: status `clean` (overall 8+ and 0 unresolved) or `issues_open`, initial and overall scores, unresolved count, decisions made, commit (`git rev-parse --short HEAD`), timestamp.

## Exit gate (before leaving host plan mode or announcing completion)

0. Each applied remedy had its own question and answer (prior exact decisions honoured, with the reason recorded); deferrals remain unresolved. Missing → reset drafts to pending, ask, then redo the report and read-back.
1. Read the plan file after your last write.
2. Its last `## ` heading is the review report (prose that mentions a review does not count).
3. The report has the runs/status/findings table and a VERDICT line (plus outside-coverage lines when applicable).
4. Its final non-whitespace line is the unresolved-decisions status (a bolded sentinel or any trailing prose fails).
5. With a plan file in scope, the review log was written and read at least once (skip when no log exists).

## Next steps

Recommend from what the review found and ask, always including a manual/stop option:
- an engineering plan review (required gate in most workflows), stressed when this review added flows or changed IA;
- a product/scope review only for fundamental gaps (initial score below 4, major IA problems, doubt about the problem itself);
- **Explore mode** for visual issues worth exploring;
- turning approved mockups into production HTML/CSS (the `frontend-design` or `ui-craft` skill);
- skip — "I'll handle next steps manually".
