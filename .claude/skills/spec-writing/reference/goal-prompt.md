# Goal mode (`--goal`) — a ready-to-run prompt for an autonomous loop

Read this when the user wants to hand **one continuous objective with a verifiable
stop condition** to an autonomous loop and walk away (Claude Code or Codex `/goal`,
the `ralph-loop` skill, or any "keep going until done" runner). Examples: migrations,
large refactors, "make all tests pass", build-and-verify a feature.

This mode is a **producer**: it writes the files and stops. The loop does the work.

**Goal vs issue/plan.** A good goal is bigger than one prompt but smaller than an
open-ended backlog. Several unrelated pieces of work, or the user wants to review each
step and run red → green themselves → use issue mode plus the `writing-plans` skill.

## 1. Define the goal — always interrogate

Run the interview on **every** invocation — no "the request looks clear, skip it". A
vague goal handed to an unattended loop burns hours in the wrong direction; the
interview is the cheapest insurance there is. Walk the decision tree one question at
a time, recommend an answer for each, explore the code instead of asking when the
answer is there, and use the project's canonical domain terms (glossary/`CONTEXT.md`
— the `domain-modeling` skill maintains them; update them inline as terms resolve).

Pin down, before moving on:

- **Objective** — the work, in one line.
- **Measurable end state** — "done", *verifiably*: a test command exits 0, a build is
  clean, a route returns 200. No verifiable end state → the goal is not ready: keep
  asking, or recommend issue mode.
- **Feedback loops** — the signals the loop runs *every iteration* to steer itself,
  not only at the end: test, type-check, build, lint, screenshot/visual check, smoke
  request. Ask which exist, which to trust, what each means. Unsure user → propose the
  obvious ones from the stack (test + type-check + build) and confirm.
- **Constraints** — files/dirs not to touch, libraries to avoid, patterns to follow,
  performance budgets.
- **Existing-code anchors** — similar implementations to mirror, types/services to
  reuse.

### Parking a question the user can't answer yet

A genuinely unanswerable question can be parked as a black box: record it in
`docs/goals/<name>/unresolved-questions.md` as `UQ-n`, and build the agreed
placeholder behind one named seam marked `TODO(UQ-n)`. Because the loop runs for
hours with nobody watching, two extra rules apply:

- **The measurable end state may never depend on an open question.** If "done" can't
  be defined without the answer, resolve it or fall back to issue mode.
- **`goal.md` must brief the loop on every black box** — the `UQ-n`, its placeholder,
  and the instruction to *build the placeholder and keep going, never answer the
  question or upgrade the placeholder*. An unbriefed loop will invent the answer and
  build an hour of work on it.

**Proceed when:** every branch is resolved or parked with a user-approved placeholder
the end state doesn't depend on; objective, end state, feedback loops and constraints
are concrete; the end state is checkable by a command or observable check; the user
confirmed the summary.

## 2. Ground it in the project

Read the domain glossary/context docs, the stack doc (or manifest), prior decisions
(ADRs), and the pattern docs for the layers the goal touches. Find similar
implementations, reusable services/types, and the **test command and framework** —
the loop needs it to verify its own end state. Paths: use the project's configured
doc locations if it has them; otherwise the defaults below.

## 3. Create the folder

```
docs/goals/<goal-name>/          # kebab-case from the objective
  goal.md                        # paste into the loop
  progress-tracker.md            # the loop maintains it
  unresolved-questions.md        # ONLY if something was parked
```

## 4. Write `goal.md`

Keep it tight — every line must change what the loop does. Reference docs by path
(the loop runs in the same repo); inline only the sharp, non-obvious constraints.

```markdown
# Goal: <Goal Name>

## Objective
<The work, in one line.>

## Measurable end state
<Verifiable "done" — e.g. `npm test` exits 0; `npm run build` is clean;
GET /api/orders/:id returns 200 with the new field. Name the exact command or check.>

## Feedback loops
Run these after every meaningful change — not just at the end. Each: check — what
pass/fail means — action on failure.
- `npm test -- src/billing` — focused tests for what you touched are green — fix before
  continuing (the full suite belongs to the end state, not every iteration)
- `npm run typecheck` — no type errors — fix immediately
- visual check of /dashboard vs the design — layout matches — adjust styles
A red feedback loop takes priority: stop adding scope and fix it first.

## Constraints
- <Real rules only: dirs/files not to touch, libs to avoid, patterns, perf budgets.>

## Black boxes — build the placeholder, do NOT decide these
<Only if something was parked; omit the section otherwise.>
- **UQ-1 <question>** — build exactly: <agreed placeholder>, behind one named seam,
  marked `// TODO(UQ-1): <question> — docs/goals/<goal-name>/unresolved-questions.md`.
  Test the placeholder behaviour and name the UQ in the test.
Do not answer these, do not "improve" a placeholder mid-loop, never fabricate data to
route around one. If you cannot progress without the answer, stop and say so — better
than an invented decision buried in an hour of work. Full entries:
`./unresolved-questions.md`.

## Context
Read before starting and whenever unsure:
- <domain glossary / CONTEXT.md> — use canonical domain terms
- <stack doc or manifest> — stack, entry points, test command
- <pattern docs for the touched layers only>
- <code rules: reuse / extend / extract before adding inline; write less; comments only
  for the why>
- <ADR folder> — prior decisions; do not contradict without flagging
- Anchors: "mirror src/auth/UserForm.tsx"

## Progress tracking — DO THIS AS YOU LOOP
Append to the **Notes** section of `./progress-tracker.md` ONLY important, non-obvious
discoveries: a constraint hit, a gotcha, an assumption made, an interface contract
another part depends on. Short specific sentences. No narration ("working on X"), no
restating the objective, no filler. Nothing important → write nothing. There is no
checklist — notes record what happened, not a plan.

## Keep going until
The measurable end state holds and its verification passes. Do not stop early: loop,
fix and re-verify until it is genuinely satisfied.
```

## 5. Write `progress-tracker.md` exactly like this

```markdown
# Goal Progress: <Goal Name>

**Status**: Not started
**Goal**: ./goal.md

## Notes
_Maintained by the loop. Append important, non-obvious discovered facts as you work —
short specific sentences. No checklist, no generic progress narration. Decision-grade
facts only: a constraint hit, a gotcha, an assumption made, an interface another part
depends on._
```

## 6. Hand off

```
Goal ready: docs/goals/<goal-name>/goal.md

Run it autonomously by pasting goal.md into your loop, e.g.:
  /goal <contents of goal.md>
The loop works toward the measurable end state, logs important notes in
progress-tracker.md, and keeps going until everything works. Stop it with /goal clear
(or your loop's stop command).
```

## Principles

- Always interrogate — no skip.
- Verifiable end state, or it is not a goal.
- A black box never defines "done".
- Feedback loops steer the loop; they are how it self-corrects instead of drifting.
- Producer only — write the files and stop.
- The loop must be told about the tracker (`goal.md` carries the instruction).
- No checklist — the tracker is a notes log; the loop runs until the end state holds.
- Notes are signal, not narration.
- Reference docs, don't inline them.
- Name the exact verification command in the end state.
