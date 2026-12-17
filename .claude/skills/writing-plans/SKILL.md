---
name: writing-plans
description: Turns a spec, requirements doc, brainstorm output or bug-fix scope into an implementation plan an engineer with zero context can execute task by task - exact files, interfaces, failing tests first, verification commands, frequent commits - then self-reviews it, critiques it against the domain model and hands it to execution. Scales from a few-sentence direct plan to a durable researched plan with deepening, and to a multi-phase project plan (brief, roadmap, phase plans, checkpoints, summaries, milestones, handoffs). Use before touching code on any multi-step task, and when the user says "write a plan", "plan this feature", "break this down", "implementation plan", "plan from the spec", "deepen the plan", "roadmap", "phase plan", "critique this plan", "plan the approach", or "what are the tasks".
---

# Writing Plans

## Overview

Write implementation plans for an engineer who has not seen this codebase or this spec. Assume they
write idiomatic code in the project's language once they know the exact interface and the exact test,
and that they will make a reasonable choice wherever the plan leaves one open. What they cannot know is
what you decided: which files, which names and signatures, which values from the spec, which tests prove
each task. Document those. Give them the whole plan as bite-sized tasks. DRY. YAGNI. TDD. Frequent commits.

**Research, decide, and write the plan — never implement.** No production code, no running the feature
to "see what happens". Directional pseudo-code and grammar sketches may communicate design; changing
code belongs to the `executing-plans` skill.

**Announce at start:** "I'm using the writing-plans skill to create the implementation plan."

**Context:** if work will run in an isolated worktree, it is created with the `using-git-worktrees`
skill at execution time, not now.

**Save plans to:** `docs/plans/YYYY-MM-DD-<feature-name>.md` (user preference or project convention for
plan location overrides this default; project mode uses `.planning/`).

## Choose the mode first

```dot
digraph mode {
  rankdir=TB;
  start [label="Request arrives", shape=ellipse];
  existing [label="Existing plan named\nor 'deepen'?", shape=diamond];
  multi [label="Whole project / many phases /\n'roadmap', 'brief', 'milestone'?", shape=diamond];
  tier [label="Can it be stated, done and\nverified in one pass, no decision\nthe user would weigh?", shape=diamond];
  small [label="Bounded, <=1 decision,\nno risk surface?", shape=diamond];
  resume [label="Resume / Deepen\n(reference/deep/resume.md)", shape=box];
  project [label="Project mode\n(reference/project/)", shape=box];
  direct [label="Direct", shape=box];
  brief [label="Chat brief", shape=box];
  durable [label="Durable plan\n(this file)", shape=box];
  start -> existing;
  existing -> resume [label="yes"];
  existing -> multi [label="no"];
  multi -> project [label="yes"];
  multi -> tier [label="no"];
  tier -> direct [label="yes"];
  tier -> small [label="no"];
  small -> brief [label="yes"];
  small -> durable [label="no"];
}
```

| Mode | What you deliver | Done when |
|---|---|---|
| **Direct** | A few sentences in chat: what changes, where, how it is verified | Statement + one-line handoff offer in chat |
| **Chat brief** | Summary, implementation units (files + test expectations), one decisions line if a choice was settled | Brief + "save it or hand to `executing-plans`?" in chat |
| **Durable** | A plan file following this document | Self-review + critique done, handoff question asked and answered |
| **Project** | `.planning/` hierarchy: BRIEF → ROADMAP → phase PLANs → SUMMARYs | The selected workflow's success criteria met |
| **Approach** | A plan for *how the deliverable will be made*, held there | User approves the approach |

Rules for picking:
- **An explicit invocation always produces a plan.** Never route out as "not a planning task"; the
  smallest valid plan is a few sentences in chat.
- When the tier is uncertain, take the heavier one. A read that surfaces a decision the user would
  weigh, a risk surface, or multi-pass verification moves you up a tier.
- **Durable regardless of size:** no synchronous user (pipeline, headless, scheduled), the wording asks
  for a plan/plan file/format, it continues an existing plan's item, or it touches a risk surface —
  authentication, payments, migrations, external contracts.
- **Approach altitude:** honour it always when asked ("plan the approach", "plan for a plan", "don't do
  it yet"); offer it proactively only when method uncertainty AND cost of being wrong are both clearly
  high, as one dismissible line. Read `reference/deep/approach-altitude.md`.
- Non-software work (a trip, a study plan, a migration of documents): read
  `reference/deep/universal-planning.md` and follow it instead of the software sections.

Read `reference/deep/output-contracts.md` when Direct or Chat brief is selected. Read
`reference/project/overview.md` (and `README-overview.md`) and then the routed workflow when Project mode is selected.

## Interaction

Ask one question at a time, with your host's question tool if it has one (multiple choice when the
answers are enumerable); otherwise numbered choices in chat. Never silently skip a required question.
Word yes/no confirmations so that agreeing accepts the recommendation. If nothing to plan was supplied,
ask what to plan and wait.

## Durable plan workflow

Each step has a done criterion. Do not pass a step whose criterion is unmet.

1. **Find the source.** Locate the spec / requirements / brainstorm output (`docs/specs/`, the path the
   user gave, or the conversation). Preserve its decisions verbatim; do not re-litigate settled
   decisions (`reference/deep/settled-decisions.md`). *Done:* you can name the spec path, or you have
   written the scoping synthesis the user confirmed. Details: `reference/deep/intake.md`.
2. **Scope check.** If the spec covers multiple independent subsystems, it should have been split
   during brainstorming. If it wasn't, propose separate plans — one per subsystem, each producing
   working, testable software on its own. *Done:* one plan = one shippable subsystem.
3. **Research (proportional).** Read the code the plan touches, existing patterns, tests, project rules
   (CLAUDE.md, AGENTS.md, CONTRIBUTING), past learnings. For risky or unfamiliar work, run the research
   prompts in `reference/agents/` (repo, learnings, framework docs, best practices, git history, web).
   *Done:* every file in the plan was opened or confirmed absent. Read `reference/deep/research.md`
   before dispatching research.
4. **File structure.** Before defining tasks, map which files will be created or modified and what each
   one is responsible for — this is where decomposition decisions get locked in:
   - Design units with clear boundaries and well-defined interfaces; one clear responsibility per file.
   - You reason best about code you can hold in context at once, and edits are more reliable when files
     are focused. Prefer smaller, focused files over large ones that do too much.
   - Files that change together live together. Split by responsibility, not by technical layer.
   - In existing codebases, follow established patterns. If the codebase uses large files, don't
     unilaterally restructure — but if a file you're modifying has grown unwieldy, a split in the plan is
     reasonable.
   *Done:* a file map with one line of responsibility each. More: `reference/deep/structure.md`.
5. **Tasks.** Right-size them (below), write each in the task structure (below). *Done:* every spec
   requirement points to a task.
6. **Self-review** (below). *Done:* the five checks pass with fixes applied inline.
7. **Critique** against the domain model with `reference/critique.md`. *Done:* "No objections" or each
   pushback accepted/dismissed by the user.
8. **Confidence check / deepen** when the plan is high-risk or thin on evidence:
   `reference/deep/final-review.md` and `reference/deep/deepening-workflow.md`. *Done:* deepened or
   explicitly skipped with a reason.
9. **Save and hand off** (Execution Handoff). *Done:* the user chose what happens next and it happened.

Full section catalogue for large plans (requirements trace, key technical decisions, risks, rollout,
open questions): `reference/deep/plan-sections.md` with `reference/deep/markdown-rendering.md` or
`reference/deep/html-rendering.md` (output format rules: `reference/deep/output-mode.md`; sharing:
`reference/deep/publishing.md`; second-model authoring: `reference/deep/reasoning-elevation.md`).

## Task right-sizing

A task is the smallest unit that carries its own test cycle and is worth a fresh reviewer's gate. Fold
setup, configuration, scaffolding and documentation steps into the task whose deliverable needs them;
split only where a reviewer could meaningfully reject one task while approving its neighbor. Each task
ends with an independently testable deliverable.

**Each step is one action with a checkable result (2–5 minutes):**
- "Write the failing test" — step
- "Run it to make sure it fails" — step
- "Implement the minimal code to make the test pass" — step
- "Run the tests and make sure they pass" — step
- "Commit" — step

Context budget: if one executor will run several tasks in one session, keep a plan small enough to
finish within about half of its context; split large phases into several plans
(`reference/project/scope-estimation.md`).

## Plan document header

**Every plan MUST start with this header:**

```markdown
# [Feature Name] Implementation Plan

> **For agentic workers:** REQUIRED SKILL: use `executing-plans` (subagent-driven mode recommended,
> or native mode) to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** [One sentence describing what this builds]

**Architecture:** [2-3 sentences about approach]

**Tech Stack:** [Key technologies/libraries]

**Spec:** [path to the spec/design doc this plan implements — the plan argues from the spec, so the
spec travels with it; executors read both]

## Global Constraints

[The spec's project-wide requirements — version floors, dependency limits, naming and copy rules,
platform requirements — one line each, with exact values copied verbatim from the spec. Every task's
requirements implicitly include this section.]

## Review Focus

[The five input classes or failure modes the spec implies but no task's tests exercise that are most
likely to bite a person using this software — one line each, naming the input or condition and the
behavior a reasonable person would expect, most likely first. The spec is a vision document: it says
what the software must do, not everything it will meet, and its silence on an input is not permission
for that input to break the program. Write the list here, once, with the spec in front of you. Then,
for each line, add the test that pins it to the task that owns the code, in that task's own step style.]

---
```

## Task structure

````markdown
### Task N: [Component Name]

**Files:**
- Create: `exact/path/to/file.py`
- Modify: `exact/path/to/existing.py:123-145`
- Test: `tests/exact/path/to/test.py`

**Interfaces:**
- Consumes: [what this task uses from earlier tasks — exact signatures]
- Produces: [what later tasks rely on — exact function names, parameter and return types. A task's
  implementer sees only their own task; this block is how they learn the names and types neighboring
  tasks use.]

- [ ] **Step 1: Write the failing test**

```python
def test_specific_behavior():
    result = function(input)
    assert result == expected
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/path/test.py::test_name -v`
Expected: FAIL with "function not defined"

- [ ] **Step 3: Implement `function(input: InputType) -> ResultType` in `exact/path/to/file.py`**

One line on the approach when the signature and the test leave a choice (which library call, which data
structure); a code block only for an algorithm they do not determine.

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/path/test.py::test_name -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add tests/path/test.py src/path/file.py
git commit -m "feat(scope): add specific behavior"
```
````

Commit messages follow the project's convention (Conventional Commits by default) and its authorship
policy — do not add AI attribution trailers unless the project asks for them.

## What a step contains

A step is done when the implementer can write exactly one reasonable thing from it. That is the whole
requirement: unambiguous, not complete. Each kind of step carries what makes it unambiguous and nothing more:

- **A test step:** the test's name and its assertions, as code, with the spec's exact values in them.
- **A code step:** the exact signature (name, parameters, return type), the file it lives in, and the
  specific values the spec pins. The implementer writes the body. A body appears only for an algorithm
  the signature and tests do not determine, or for exact copy the spec fixes.
- **A verification step:** the command to run and the output that means it passed.
- **A reference to another task:** that task's Interfaces block says what to use; the plan does not
  repeat that task's code.

A plan is the set of decisions the implementer cannot make alone. A plan longer than the code it
describes has written the code instead. Lines that decide nothing are the opposite failure:

| Bad (decides nothing) | Good (one reasonable thing) |
|---|---|
| "TBD" / "handle edge cases" | "Empty list returns `[]`; `None` raises `ValueError('items required')` — test `test_empty_and_none`" |
| "add appropriate validation" | "Reject `qty < 1` with HTTP 422 and body `{"error":"qty"}`" |
| "write tests for the above" | the test name and its assertions, as code |
| a type or function no task defines | the Interfaces block of the task that produces it |

## Self-review

After writing the complete plan, look at the spec with fresh eyes and check the plan against it. This is
a checklist you run yourself — not a subagent dispatch.

1. **Spec coverage:** skim each section/requirement in the spec. Can you point to a task that implements
   it? List any gaps.
2. **Step scan:** every step must let the implementer write exactly one reasonable thing, and no step may
   carry more than that: a line that decides nothing is a gap, a function body the signature and tests
   already determine is a transcript. Fix both.
3. **Type consistency:** do the types, method signatures and property names used in later tasks match
   what earlier tasks defined? `clearLayers()` in Task 3 but `clearFullLayers()` in Task 7 is a bug.
4. **Review Focus:** for each input class or failure mode the spec implies, is there a task whose tests
   exercise it? The five uncovered ones most likely to bite a person go in Review Focus, and each line
   gets its test added to the owning task. An empty section means you checked and found none, not that
   you skipped the check.
5. **Proportion:** compare the plan's length to the spec's. A plan several times longer than the spec is
   a transcript of the program, not a plan. If code blocks are most of the document, replace bodies with
   signatures, test names and assertions, and check each step is still unambiguous.

Fix issues inline. No need to re-review — just fix and move on. A spec requirement with no task gets a task.

## Execution handoff

After saving, self-reviewing and critiquing the plan, link it for your human partner to read. If they
already supplied an execution method, ask them to review the plan and confirm it captures what they
want; wait for that review, then use the preserved method. Otherwise ask them to review and choose.

**When no execution method was supplied:**

> "Plan complete and saved to `docs/plans/<filename>.md`. Please review the plan. Which execution
> approach would you prefer?
> - **Subagent-driven** — a fresh subagent implements each task and a fresh reviewer checks it before the
>   next one starts, then a whole-branch review at the end. Most thorough; costs a fresh context per task
>   and per review.
> - **Native** — I implement every task myself in this session, then one fresh reviewer on the most
>   capable model checks the whole branch. Cheapest and fastest; no independent review until the end.
>   Runs well with a mid-tier session model, since the plan carries the design.
>
> For this plan I recommend <one of the two>, because <one sentence from the plan: how much the tasks
> depend on each other's interfaces, how many there are, what a shipped mistake would cost>. Does the
> plan capture what you want, and which approach should we use?"

**When an execution method was supplied:** "Plan complete and saved to `docs/plans/<filename>.md`.
Please review the plan. Does it capture what you want?"

Either choice → **REQUIRED SKILL:** `executing-plans` (its subagent-driven or native mode). No subagents
in your tool → native mode. Rendering the question or announcing a route is not completion: execute the
selected action. Fuller post-plan menu (document review, deepen, share, start work):
`reference/deep/plan-handoff.md`.

Pipeline / headless runs: return the plan path, the confidence-check result and the review state to the
caller; if evidence invalidates a decision settled earlier, stop and return
`settled-decision-invalidated` with the decision and the reason instead of resolving it silently. A
required reference you cannot read stops the action it governs: report `blocked`, the phase, the
blocker and the recovery path — never reconstruct its rules from memory.

## Project mode (multi-phase)

For whole projects planned for one person plus one agent implementer. Key ideas, detailed in
`reference/project/`:

- **Plans are prompts.** `PLAN.md` IS the execution prompt: objective, context (file references), tasks
  (type, files, action, verify, done), verification, success criteria, output (`SUMMARY.md` spec).
  Template: `templates/project/phase-prompt.md`.
- **Hierarchy:** BRIEF → ROADMAP → (RESEARCH → FINDINGS) → PLAN → SUMMARY; `SUMMARY.md` existing marks
  the plan done; each level looks up for context (`reference/project/hierarchy-rules.md`).
- **Scope control:** 2–3 tasks per plan; quality degrades well before the context is full, so split
  aggressively (`reference/project/scope-estimation.md`).
- **Checkpoints:** `checkpoint:human-verify`, `checkpoint:decision`, rarely `checkpoint:human-action`. If
  the agent can do it with a CLI/API, it must — never ask the human to deploy, create webhooks, run
  builds or write `.env` files (`reference/project/checkpoints.md`, `reference/project/cli-automation.md`).
- **Deviation rules during execution:** auto-fix bugs, auto-add missing critical pieces, auto-fix
  blockers, **ask** about architectural changes, log enhancements to `ISSUES.md`; every deviation goes in
  the summary (`reference/project/workflows/execute-phase.md`).
- **Milestones:** ship v1.0 → mark milestone → extend the roadmap (`reference/project/milestone-management.md`).
- **Anti-enterprise:** no RACI, ceremonies, multi-week estimates or documentation for its own sake.
- **Context awareness:** at ~25% context left mention it, at ~15% offer a handoff, at ~10% write the
  handoff and stop (`reference/project/context-management.md`, `reference/project/workflows/handoff.md`).
- **User gates:** before writing PLAN.md, after low-confidence research, on verification failure, after
  a phase completes with issues (`reference/project/user-gates.md`).
- **Git:** commit outcomes, not process (`reference/project/git-integration.md`).
- **Domain expertise:** if the user keeps domain skills installed, load only the references relevant to
  the phase (`reference/project/domain-expertise.md`); none installed → proceed without.

Routing (each workflow in `reference/project/workflows/`): new project → `create-brief.md`; phases →
`create-roadmap.md`; plan a phase → `plan-phase.md`; next tasks only → `plan-chunk.md`; unknowns →
`research-phase.md`; run a phase → `execute-phase.md` (or the `executing-plans` skill); pause →
`handoff.md`; continue → `resume.md`; phase done → `transition.md`; release → `complete-milestone.md`;
unsure → `get-guidance.md`. Start every invocation with the context scan in `reference/project/overview.md`
(git repo? `.planning/`? any `.continue-here*.md`?), present findings, then ask.

## Red flags — stop and fix the plan

- A step says "TBD", "similar to Task N", "add error handling", "write tests" without the test.
- A file path you have not opened or confirmed absent.
- A function used in one task that no task produces, or produced with another name.
- No failing test before the implementation step of a behavior task.
- The plan is longer than the code it describes, or most of it is code bodies.
- The plan re-decides something the spec or user already settled.
- You started editing production code "to check something" — that is execution, not planning.
- Asking the human to do something a CLI could do.

## Verify this skill worked

- The plan file exists at the announced path and starts with the header (Goal, Architecture, Tech
  Stack, Spec, Global Constraints, Review Focus).
- `grep -nE "TBD|TODO|handle edge cases|appropriate" <plan>` returns nothing meaningful.
- Every spec requirement maps to a task; every task has Files, Interfaces, a failing test, a run command
  with expected output, and a commit step.
- The user answered the handoff question and the chosen execution started (or the brief/statement and
  offer are in chat for Direct/Chat brief).
