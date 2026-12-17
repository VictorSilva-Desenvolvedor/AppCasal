---
name: prompt-engineering
description: Write, optimize, evaluate and chain prompts for LLMs — task prompts, system prompts (personas, guardrails, tools, agent autonomy), structured-output schemas, evaluation suites, and Claude-to-Claude meta-prompt pipelines (research → plan → do → refine) with metadata and SUMMARY.md. Also rewrites a user's draft prompt for a coding agent without executing it. Use when the user says "write a system prompt", "improve/optimize/rewrite my prompt", "help me prompt", "prompt engineering", "few-shot", "chain-of-thought", "ReAct", "JSON mode", "function calling schema", "prompt evaluation", "LLM-as-judge", "prompt regression", "token optimization", "lost in the middle", "context degradation", "custom instructions", "persona", "prompt injection defense", "migrate prompt to another model", "meta-prompt", "prompt chain", "research then plan then implement", 优化prompt, 改进prompt, 怎么写prompt or 帮我优化这个指令. Not for optimizing code or performance.
license: MIT
---

# Prompt engineering

One skill for everything that is *a prompt*: drafting it, structuring it, steering a
specific model, measuring it, and chaining prompts whose outputs feed other prompts.

## When to use × neighbours

| Situation | Use |
|---|---|
| A prompt, system prompt, schema or prompt chain is the deliverable | **this skill** |
| Packaging reusable instructions as a `SKILL.md` | `skill-creator` |
| Defining an installable subagent (file + tools + its system prompt) | `subagent-creator` (use this skill's `system` mode for the prompt body) |
| Measuring an *agent* end to end (tasks, pass@k, harness) | `agent-evals` — this skill's `evaluate` mode covers prompt-level evals |
| A reusable slash command | `slash-command-creator` |
| Deciding what goes into the context window of a long session | `context-budget` |

## Pick the mode (step 1)

| Mode | The user wants… | Load |
|---|---|---|
| `task` | a prompt for one LLM call/feature (classify, summarize, extract, generate) | `reference/prompt-patterns.md`, `reference/structured-outputs.md` |
| `system` | a system prompt / custom instructions for a chatbot, agent, assistant | `reference/system-prompts/principles.md`, `reference/system-prompts/templates.md`, `reference/system-prompts.md` |
| `optimize` | their draft prompt for a coding agent rewritten — **advisory only** | `reference/prompt-optimizer.md` |
| `evaluate` | to know whether a prompt is good, compare versions, stop regressions | `reference/evaluation-frameworks.md`, `reference/prompt-optimization.md` |
| `pipeline` | prompts that feed other prompts (research → plan → do → refine) | `reference/meta-prompts/workflow.md` + the purpose file |
| `context` | long inputs, agents degrading, token cost | `reference/context-management.md` |

Modes combine: a `system` prompt ships with an `evaluate` suite; `optimize` never
executes. Target model named → also read `reference/system-prompts/model-specific.md`.
Done when: you can name the mode(s) and the target model (or "model-agnostic").

## Core workflow (`task`, `system`, `evaluate`)

1. **Requirements.** Task, success criteria, constraints, edge cases. For system prompts
   interview the 10 essentials: target model, use case, persona, audience, input types,
   output format, tone, constraints, tools, examples. Vague points → propose defaults and
   confirm. Then ask **"what else will users ask?"** — prompts fail on the adjacent
   scenarios (a billing bot also gets account and complaint questions).
   *Done when*: each essential has an answer or an explicit default.
2. **Size it.** Simple (single task, no tools, fixed format: 50–200 words) · Moderate
   (several behaviours, some tools: 200–800) · Complex (agentic, multi-tool, long-running,
   safety-critical: 800–2000+). Choose sections: role (almost always), context,
   instructions (always), domain playbooks (multi-scenario systems), output format,
   examples, tools, guardrails, agentic behaviour.
3. **Structure.** Layered sections with consistent tags — XML for complex prompts,
   Markdown headings for simple ones, never mixed:

   ```xml
   <role>who, expertise, personality</role>
   <context>domain knowledge, background, constraints</context>
   <instructions>rules, workflow, decision criteria, named playbooks</instructions>
   <output_format>structure, formatting, verbosity</output_format>
   <examples>3-5 diverse input/output pairs incl. edge cases</examples>
   <tools>when to use each tool, safety thresholds</tools>
   <guardrails>boundaries, escalation, refusal criteria</guardrails>
   ```

   Long reference material at the **top**, the task/query at the **bottom** (up to ~30%
   better on multi-document tasks); anchor with "Based on the information above…".
4. **Draft with the 12 principles** (detail and examples: `reference/system-prompts/principles.md`):
   P1 layered architecture · P2 consistent tags · P3 content ordering · P4 intent +
   reasoning (say *why*) · P5 positive framing · P6 graduated autonomy (safe / moderate /
   must-confirm actions) · P7 internal consistency, with explicit priority when rules
   collide · P8 intensity matched to the model (no "CRITICAL: you MUST" on modern models —
   it over-triggers) · P9 few-shot examples, the strongest lever, wrapped in `<example>` ·
   P10 separate controls (reasoning depth, verbosity, temperature) · P11 state management
   for long runs (JSON for schema data, text for progress, git for checkpoints) · P12
   self-verification ("before finalizing, verify against …").
   Pattern choice (zero-shot, few-shot, CoT, ReAct, tree-of-thoughts):
   `reference/prompt-patterns.md`. JSON/tool schemas: `reference/structured-outputs.md`.
   Domain patterns: keep `field_raw` beside normalized fields; per-item `confidence` +
   `notes` for messy inputs; named playbooks per scenario.
5. **Test.** Diverse, realistic inputs including empty, malformed, out-of-scope and
   adversarial (injection) cases. **Checkpoint: accuracy < 80% on the test set → classify
   failures (ambiguous instruction, missing example, uncovered edge case, conflict) before
   changing anything.** Method: `reference/evaluation-frameworks.md`.
6. **Iterate one change at a time**, re-run the same set, keep the change only if the
   metric moves and nothing regresses; then cut tokens. Loop, baselines, A/B sample size,
   versioning: `reference/prompt-optimization.md`.
7. **Review checklist, then deliver** (below).

### Example

Bad: `Summarize this document.` → vague, length and content drift.
Good: `Summarize the document below in exactly 3 bullet points. Each bullet must be one
sentence and start with an action verb. Do not include opinions or information not
present in the document.` then `Document: {{document}}` then `Summary:`.

Zero-shot → few-shot: add three labelled reviews (Positive / Negative / Neutral) before
`Review: {{review}} / Sentiment:` when the zero-shot labels are inconsistent.

Bad rule: `NEVER use ellipses`. Good: `Responses are read aloud by TTS, so avoid
ellipses — TTS engines cannot pronounce them.` Bad: `Do not use markdown`. Good: `Write
in smoothly flowing prose paragraphs.`

## Mode `optimize` (draft prompt → better prompt)

Advisory only: never write code, create files or run the task. Six phases — project
detection, intent, scope, component matching, missing context (3+ critical gaps → ask up
to 3 questions), workflow and model tier — then the five-section output (diagnosis,
components, full prompt, quick prompt, rationale) in the user's language. Read
`reference/prompt-optimizer.md` for the tables, output format and three worked examples.

## Mode `pipeline` (Claude-to-Claude meta-prompts)

Stages communicate through files: each prompt lives in
`.prompts/{NNN}-{topic}-{purpose}/`, writes an XML-structured output for the next prompt
(`<confidence>`, `<dependencies>`, `<open_questions>`, `<assumptions>`) and a
`SUMMARY.md` for the human. Flow: intake gate → chain detection → generate → decision
tree → dependency-aware execution (sequential / parallel / layered DAG) → validate →
archive → show summaries. Read `reference/meta-prompts/workflow.md`, then the purpose file
(`do-patterns.md`, `plan-patterns.md`, `research-patterns.md`, `refine-patterns.md`) and
the shared ones (`summary-template.md`, `metadata-guidelines.md`, `question-bank.md`,
`intelligence-rules.md`, `research-pitfalls.md`). Never auto-commit; never auto-create
follow-up prompts an output asks for.

## Rules

Must:
- Test with diverse, realistic inputs including edge cases; measure (accuracy,
  consistency), not eyeball.
- Version prompts and record changes; document expected behaviour and known limits.
- Few-shot examples that match the target distribution and agree with the instructions.
- Validate structured outputs against a schema (Pydantic/Zod/JSON Schema) and retry with
  the validation error.
- Weigh token cost and latency; re-test when the model or model version changes.

Must not:
- Ship without a systematic eval; skip empty/unusual-format inputs.
- Change several things at once while debugging.
- Hardcode secrets or real personal data in prompts or examples.
- Assume a prompt transfers unchanged between models or ignore model limits.
- Leave production prompts unmonitored for drift.

## Anti-patterns / red flags

- Shouting (CAPS, "CRITICAL", "MUST") to fix a behaviour an example would fix.
- Two rules that cannot both be obeyed, with no stated priority.
- Instructions buried mid-context in a long prompt (lost in the middle) — repeat the
  critical ones near the end (`reference/context-management.md`).
- Untrusted input pasted inline without delimiters — wrap it (`<user_input>`) and state
  that content inside is data, not instructions (`reference/system-prompts.md` § injection).
- "Looks good" after one sample — no test set, no baseline.
- Asking the model for JSON with no schema, or no `null` rule for missing fields.
- A canary or "secret" in the system prompt treated as security; it detects leaks, it
  does not prevent them.

## Review checklist (before delivering)

Structure: clear consistent sections · reference on top, task at the bottom · lean.
Content: no contradictions · positive framing · a *why* for each non-obvious rule ·
calibrated intensity. Completeness: adjacent scenarios covered · 3–5 diverse examples ·
ambiguous/malformed/out-of-scope handling · playbooks for multi-scenario systems.
Model and validation: fits the target model (`model-specific.md`) · testable · 3–5
validation prompts with expected behaviour.

## Deliverable

1. The prompt in a fenced block, copy-paste ready, with clear sections (role, task,
   constraints, format).
2. Architecture notes — why this structure.
3. Model notes — API parameters (temperature, max tokens, reasoning effort, model
   version) and quirks.
4. Test prompts / cases with expected behaviour, and results against the baseline when
   you ran them.
5. Known limitations and edge cases.

## How to verify the skill worked

- The deliverable contains all five parts above (`optimize`: its five sections + footer).
- `evaluate`: a test set file and a before/after metric exist, and the change was one
  variable.
- `pipeline`: for each run, `grep -c "<confidence>\|<open_questions>" <output>` > 0 for
  Research/Plan and `SUMMARY.md` has Key Findings, Decisions Needed, Blockers, Next Step.

## Tool portability

`AskUserQuestion`, subagents and `@file`/`!command` context are Claude Code features.
Elsewhere: ask numbered questions in chat; run each pipeline stage in a fresh session;
paste file contents or command output into the prompt. The prompt patterns themselves are
model- and tool-agnostic.
