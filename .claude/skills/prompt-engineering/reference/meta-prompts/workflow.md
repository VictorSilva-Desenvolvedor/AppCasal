# Meta-prompt pipelines — full workflow

Use this file in **mode `pipeline`**: you are writing prompts whose output will be read by
*another* prompt (research → plan → do → refine), each stage in its own folder with
structured metadata and a human-readable `SUMMARY.md`.

Tool names below are Claude Code's (`AskUserQuestion`, `Task`/subagents). Without them:
ask the same questions as a numbered list in chat, and run each prompt yourself in a fresh
session (or sequentially in the same one), pasting the prompt file contents as the task.

## 0. Context probe (cross-platform)

Run before intake. Bash (Linux/macOS/Git Bash):

```bash
[ -d ./.prompts ] && echo exists || echo missing
find ./.prompts \( -name "*-research.md" -o -name "*-plan.md" \) 2>/dev/null | head -10
echo $(( $(ls -d ./.prompts/*/ 2>/dev/null | wc -l) + 1 ))   # next prompt number
```

PowerShell:

```powershell
Test-Path .\.prompts
Get-ChildItem .\.prompts -Recurse -Include *-research.md,*-plan.md -ErrorAction SilentlyContinue | Select-Object -First 10
(@(Get-ChildItem .\.prompts -Directory -ErrorAction SilentlyContinue).Count + 1)
```

Zero-pad the number to three digits (`001`, `002`…). Done when: you know whether
`.prompts/` exists, which research/plan outputs exist, and the next number.

## 1. Intake gate (adaptive requirements)

**Before analysing anything**, check whether the user gave context.

- **No context** (invoked bare): ask immediately — header "Purpose", question "What is
  the purpose of this prompt?", options:
  - **Do** — execute a task, produce an artifact
  - **Plan** — create an approach, roadmap, or strategy
  - **Research** — gather information or understand something
  - **Refine** — improve an existing research or plan output

  Then ask "Describe what you want to accomplish" (free text via "Other").
- **Context given**: infer purpose from keywords —

  | Keywords | Purpose |
  |---|---|
  | implement, build, create, fix, add, refactor | Do |
  | plan, roadmap, approach, strategy, decide, phases | Plan |
  | research, understand, learn, gather, analyze, explore | Research |
  | refine, improve, deepen, expand, iterate, update | Refine |

  Unclear (or two purposes match, e.g. "research and plan auth") → ask the Purpose
  question first, or propose a chain (one prompt per purpose).

**Adaptive analysis** — extract or infer:

- Purpose (Do / Plan / Research / Refine)
- Topic identifier, kebab-case (`auth`, `stripe-payments`). Not obvious → ask (header
  "Topic", "What topic/feature is this for? (used for file naming)"); convert spaces and
  underscores to hyphens, lowercase, ASCII only.
- Complexity: simple vs complex (drives prompt depth — see `intelligence-rules.md`)
- Structure: single vs multiple prompts
- Target (Refine only): which existing output under `.prompts/*/` to improve

**Chain detection** — scan `.prompts/*/` for `*-research.md` and `*-plan.md`. If found:
list them ("Found: auth-research.md (in 001-auth-research/), stripe-plan.md (in
005-stripe-plan/)") and ask (header "Reference", multi-select) which to reference,
options = the files + "None". Pre-select by topic keyword ("auth plan" → auth-research.md).

**Contextual questions** — 2–4 questions from `question-bank.md`, routed by purpose:
Do → artifact type, scope, approach; Plan → purpose, format, constraints; Research →
depth, sources, output format; Refine → target, feedback, preservation. Skip any question
the user already answered.

**Decision gate** — header "Ready", "Ready to create the prompt?", options **Proceed** /
**Ask more questions** / **Let me add context**. Loop until Proceed.

**Finalization** — state:

```
Creating a {purpose} prompt for: {topic}
Folder: .prompts/{number}-{topic}-{purpose}/
References: {chained files or "none"}
```

Done when: purpose, topic, references and the answers are fixed and the user chose Proceed.

## 2. Generate

Load the purpose pattern (`do-patterns.md`, `plan-patterns.md`, `research-patterns.md`,
`refine-patterns.md`) and `intelligence-rules.md`.

Every generated prompt contains, in this order:

1. **Objective** — what to accomplish and why it matters
2. **Context** — referenced files (`@path`) and dynamic context (`!command`, or
   "run X and read its output" for tools without that syntax)
3. **Requirements** — specific instructions
4. **Output specification** — where to save and with what structure
5. **Metadata requirements** — Research/Plan outputs carry `<confidence>`,
   `<dependencies>`, `<open_questions>`, `<assumptions>` (`metadata-guidelines.md`)
6. **SUMMARY.md requirement** — always (`summary-template.md`): one-liner, version, key
   findings, files created (Do only), decisions needed, blockers, next step
7. **Success criteria** — how to know it worked

Research prompts also carry the verification checklist, quality-assurance block,
pre-submission checklist and streaming-write instructions (`research-patterns.md`,
`research-pitfalls.md`).

**File creation**:

1. Folder `.prompts/{number}-{topic}-{purpose}/` with a `completed/` subfolder
2. Prompt at `.prompts/{number}-{topic}-{purpose}/{number}-{topic}-{purpose}.md`
3. The prompt tells the executor to write output to
   `.prompts/{number}-{topic}-{purpose}/{topic}-{purpose}.md` (Do prompts write code
   elsewhere and only the SUMMARY.md here)

Reference layout:

```
.prompts/
├── 001-auth-research/
│   ├── completed/001-auth-research.md   # prompt, archived after run
│   ├── auth-research.md                 # full output (XML, for the next prompt)
│   └── SUMMARY.md                       # executive summary (for the human)
├── 002-auth-plan/ …
├── 003-auth-implement/
│   ├── completed/003-auth-implement.md
│   └── SUMMARY.md                       # Do prompts create code elsewhere
└── 004-auth-research-refine/
    ├── completed/004-auth-research-refine.md
    ├── archive/auth-research-v1.md      # previous version
    └── SUMMARY.md
```

Done when: the prompt file exists and contains all seven parts (plus the research extras
when applicable).

## 3. Present the decision tree (inline, not a question widget)

Single prompt:

```
Prompt created: .prompts/{number}-{topic}-{purpose}/{number}-{topic}-{purpose}.md

What's next?
1. Run prompt now
2. Review/edit prompt first
3. Save for later
4. Other
```

Several prompts: list them, then "Detected execution order: Sequential (002 references
001 output, 003 references 002 output)", then options "Run all prompts (sequential) /
Review/edit first / Save for later / Other".

## 4. Execute

### Dependency detection

1. Parse each prompt for `@.prompts/{number}-{topic}…` references.
2. Build the dependency graph; **detect cycles and stop with an error** if any.
3. No explicit reference → infer by purpose: Research has none (parallel-safe); Plan
   depends on same-topic Research; Do depends on same-topic Plan. Explicit references
   always win over inference.
4. Missing dependency: is it created in this session? already completed in
   `.prompts/*/`? If truly missing, warn ("002-auth-plan references auth-research.md which
   doesn't exist") and offer: create the missing research prompt first / continue anyway /
   cancel.

### Modes

- **Single**: read the prompt → run it in a fresh agent (subagent `general-purpose`, or a
  new session) with the full prompt plus its output location → wait → validate → archive →
  report with next-step options.
- **Sequential** (chain): queue in dependency order; for each: read, run, wait, validate;
  on failure stop and offer recovery; on success archive and continue. Show progress:

  ```
  Executing 1/3: 001-auth-research... ✓
  Executing 2/3: 002-auth-plan... ✓
  Executing 3/3: 003-auth-implement... (running)
  ```

- **Parallel** (independent): read all; **launch every agent in a single message** —
  that is what makes them actually parallel; wait; validate all; archive all; report
  successes and failures. Parallel continues when some fail: collect, archive the
  successes, report failures, offer retry.
- **Mixed DAG** (e.g. two research → one plan): group into layers (layer 1 = no deps,
  layer 2 = depends only on layer 1, …); parallel inside a layer, sequential between
  layers; if a dependency fails, its downstream prompts do not run.

  ```
  Layer 1 (parallel): 001-api-research, 002-db-research
  Layer 2 (after layer 1): 003-architecture-plan
  Layer 3 (after layer 2): 004-implement
  ```

Without subagents: run the layers yourself, one prompt at a time, starting each from a
clean context (new chat) so stages do not contaminate each other.

### Validation (after every prompt)

1. Output file exists
2. Not empty (> 100 characters)
3. Research/Plan: tags `<confidence>`, `<dependencies>`, `<open_questions>`,
   `<assumptions>` present
4. `SUMMARY.md` exists
5. `SUMMARY.md` has Key Findings, Decisions Needed, Blockers, Next Step
6. One-liner is substantive — not "Research completed"

Checks 1–5 are mechanical (`grep -c "<confidence>" file`, `Select-String`); check 6 is
judgement against `summary-template.md`. On failure: report what is missing; offer retry /
continue anyway (non-critical only) / stop and investigate.

### Failure reports

Sequential:

```
✗ Failed at 2/3: 002-auth-plan
Completed: 001-auth-research ✓ (archived)
Failed:    002-auth-plan: Output file not created
Not started: 003-auth-implement
What's next? 1. Retry 002  2. View error details  3. Stop here (keep completed work)  4. Other
```

Parallel:

```
Parallel execution completed with errors:
✓ 001-api-research (archived)
✗ 002-db-research: Validation failed - missing <confidence> tag
✓ 003-ui-research (archived)
What's next? 1. Retry 002  2. View error details  3. Continue without 002  4. Other
```

### Archiving

- Sequential: archive each prompt **right after** it succeeds (clear state if the chain
  stops midway). Parallel: archive all **at the end** (keeps prompts handy for retry).
- Move only the prompt; the output stays in place:
  `mv .prompts/N-topic-purpose/N-topic-purpose.md .prompts/N-topic-purpose/completed/`
  (PowerShell: `Move-Item`).

### Results

Show the actual `SUMMARY.md` inline so the user does not have to open files:

```
✓ Executed: 001-auth-research
✓ Created: .prompts/001-auth-research/SUMMARY.md
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# Auth Research Summary
**JWT with jose library and httpOnly cookies recommended**
## Key Findings
• jose outperforms jsonwebtoken with better TypeScript support
• httpOnly cookies required (localStorage is XSS vulnerable)
• Refresh rotation is OWASP standard
## Decisions Needed
None - ready for planning
## Blockers
None
## Next Step
Create auth-plan.md
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
What's next? 1. Create planning prompt (auth-plan)  2. View full research output  3. Done  4. Other
```

For a chain, show one condensed block per prompt — the one-liner plus
"Decisions: … • Blockers: …" — e.g. `002-auth-plan — 4-phase implementation: types → JWT
core → refresh → tests — Decisions: Approve 15-min token expiry • Blockers: None` — then
"All prompts archived. Full summaries in .prompts/*/SUMMARY.md" and options (review
implementation / run tests / new chain / other).

## 5. Special cases

- **Re-running a completed prompt**: move it back from `completed/` to its folder;
  optionally back up the output as `{output}.bak`; execute normally.
- **Output conflict**: re-run → back up to `.bak`; new run → should not happen (unique
  numbering); otherwise ask Overwrite / Rename / Cancel.
- **Commits**: never auto-commit; list files created/modified. Only if the user asks,
  stage and commit outputs, archived prompts and (Do) implementation changes — naming the
  paths, never "add everything".
- **Recursive prompts** (an output asks for more prompts): do not auto-detect or
  auto-create; show the output and let the user invoke the skill again. Keeps the human
  in control of prompt creation.

## Success criteria

Creation: intake done (purpose + topic); chain detection done and references set; correct
structure for the purpose; folder named correctly; output location stated in the prompt;
SUMMARY.md requirement present; metadata required for Research/Plan; research quality
controls (verification checklist, QA, pre-submission) and streaming writes present for
Research; decision tree shown.

Execution: dependencies detected and ordered; correct mode (sequential/parallel/mixed);
every output validated; SUMMARY.md complete with a substantive one-liner; failures handled
with recovery options; successes archived; SUMMARY shown inline with decisions/blockers
flagged.

Research quality: verification checklist done; quality report separates verified from
assumed claims; sources listed with URLs; confidence per finding; critical claims checked
against official documentation.
