---
name: agent-evals
description: Measure AI coding agents instead of trusting impressions — compare agents, models or setups head-to-head on your own pinned tasks (pass rate, cost, time, consistency, isolated git worktrees); run eval-driven development with capability and regression evals graded by code, rules, LLM-as-judge or humans and tracked with pass@k / pass^k; and self-evaluate a finished deliverable on a 5-axis evidence-based scorecard (accuracy, completeness, clarity, actionability, conciseness). Use when the user says "which coding agent is better", "compare Claude Code vs Aider vs Codex", "benchmark agents", "agent eval", "eval harness", "eval-driven development", "pass@k", "pass^k", "regression suite for prompts or agents", "benchmark across model versions", "define pass/fail criteria for an agent task", "rate yourself", "how good was that", "self-evaluate", or after a non-trivial task (3+ files, multi-step workflow, long debugging, design doc).
license: MIT
---

# Agent evals

Three ways to replace "it seems better" with evidence about an agent's work.

## When to use × neighbours

| Situation | Use |
|---|---|
| Which agent/model/setup does our real work best? | **this skill**, mode `compare` |
| Define success before an agent builds a feature; track reliability | **this skill**, mode `edd` |
| Score a deliverable you just produced before handing it over | **this skill**, mode `self-check` |
| Is *one prompt* good? test sets, LLM-judge rubrics, A/B of prompt versions | `prompt-engineering` (mode `evaluate`) |
| Does a *skill* trigger and get followed? | `skill-audit` |
| Prove a claim of "done" with fresh command output | `verification-before-completion` |
| Unit/integration tests of the product code itself | `test-driven-development` |

## Pick the mode (step 1)

| Mode | Question it answers | Read |
|---|---|---|
| `compare` | A vs B on our tasks — pass rate, cost, time, consistency | `reference/compare-agents.md` |
| `edd` | Did the agent reach the defined capability without regressions, how reliably? | `reference/eval-driven-development.md` |
| `self-check` | How good is this output, axis by axis, with evidence? | this file + `reference/self-evaluation-criteria.md` |

Done when: one mode is chosen and you can state the decision the result will inform
("adopt agent X", "ship feature", "deliver as-is or fix").

## Mode `compare` (summary)

1. 3–5 YAML tasks from the real workload, each with a pinned `commit`, a `prompt`, and at
   least one deterministic judge (tests/build) — grep and LLM judges only as extras.
2. ≥ 3 runs per agent per task, each in a fresh `git worktree` of the pinned commit.
3. Record pass, cost, seconds per run; report pass rate, cost, time and consistency.
4. Decide with cost next to pass rate. Upstream CLI or the by-hand protocol: see the
   reference. *Done when*: a table exists with N runs per cell and every worktree is removed.

## Mode `edd` (summary)

1. **Define before coding**: capability evals (new behaviour) + regression evals
   (baseline SHA), with targets — capability pass@3 ≥ 0.90, release-critical regression
   pass^3 = 1.00.
2. **Pick graders**, most deterministic first: code → rule (regex/schema) → model
   (LLM-as-judge with a rubric) → human (ambiguous or security-relevant; never fully
   automate security).
3. **Implement**, re-running the evals as you go.
4. **Evaluate and report**: per-eval PASS/FAIL with attempt number, pass@1 / pass@3 /
   pass^3, status (READY FOR REVIEW / SHIP IT / BLOCKED).
5. **Store** definition, run log and baselines with the code.
   *Done when*: the report exists and each number traces to a logged run.

## Mode `self-check` — 5-axis self-evaluation

A reflection step, not a pass/fail gate: catch omissions and overconfidence before the
user does.

**When**: after code spanning 3+ files or 50+ lines; a multi-step workflow (implement →
test → review); debugging that took 3+ attempts; a design doc, ADR or written analysis;
when asked "how good was that?" / "rate yourself"; at session end if a reminder hook is
configured (`reference/self-evaluation-hooks.md`).
**Skip**: single tool call; "don't evaluate" / "just do it"; small talk; intermediate
steps the user will judge at the end.

| Axis | Question | Catches |
|---|---|---|
| Accuracy | Are facts, claims and outputs correct? | hallucinations, wrong API names, bad syntax, false statements |
| Completeness | Did it cover everything requested? | missed edge cases, unhandled errors, forgotten requirements, skipped subtasks |
| Clarity | Understandable and well structured? | confusing explanations, undefined jargon, missing context, rambling |
| Actionability | Can the user act right now? | vague suggestions, missing steps, "you should X" without how, no verification path |
| Conciseness | Minimum words needed? | redundancy, over-explanation, echoing the question, filler |

Scale: **5** exceptional, no reasonable improvement · **4** minor nits only · **3**
meets the request with one notable weakness · **2** a clear gap hurting usability or
correctness · **1** misses the request or has significant errors. Anchors per axis:
`reference/self-evaluation-criteria.md`.

**Evidence rule**: every score below 5 cites the specific gap — "show the gap, don't
just name it". A 5 needs proof there is nothing to improve.

Steps:

1. **Collect**: the original request (re-read it), your final output, tool outputs that
   verify it (tests, exit codes, lint), and any user corrections during the task.
2. **Score each axis independently**: read the question, find evidence, score, and for
   < 5 write a one-sentence improvement citing the gap. Do not decide an average first
   and work backwards.
3. **Report** with `templates/self-evaluation-report.md`: one-line summary, scorecard
   with evidence, overall (simple mean, 1 decimal), 1–3 improvements ranked by user
   impact, and the self-check "would the user agree with this assessment?".
4. **Act on it**:

   | Overall | Action |
   |---|---|
   | ≥ 4.5 | deliver as-is |
   | 3.5–4.4 | deliver, flag the top improvement; fix now if < 30 s |
   | 2.5–3.4 | say what you would change; ask "redo [axis] or deliver as-is?" |
   | < 2.5 | do not deliver; "this scored X because [evidence]; redoing with [fix]" — then redo |

   Any axis ≤ 3: state what you would do differently; fix now if < 30 seconds (missing
   link, unclear phrasing); otherwise flag "this axis scored N because [evidence];
   re-running with [fix] would likely raise it to M". An axis ≤ 2 is a critical issue
   regardless of the mean.

Edge cases: ambiguous request → do not penalise for not reading minds; state the
interpretation chosen and the score under the other one. Simple task done perfectly → 5
is legitimate; do not invent gaps. Error caught and fixed before delivery → judge the
final output (self-correction is evidence of thoroughness). Tool output contradicts a
claim ("tests pass" but the log shows a failure) → Accuracy ≤ 2 automatically; tool
output is ground truth.

Good × bad: see `reference/examples/high-score-example.md` (4.6 — one gap, fix before
merge) and `reference/examples/low-score-example.md` (2.8 — wrong library, partial
coverage, no tests).

### Heuristic first pass (optional script)

`scripts/self_evaluate.py` scores the five axes with keyword and structure heuristics
(hedging, TODOs, missing test evidence, wall-of-text, vague suggestions, output/task
length ratio) and prints the report skeleton. It is a lint, not a judge — pair it with
your own evidence-based scoring.

```bash
python scripts/self_evaluate.py --task "Add retry logic" --output response.md
some-command | python scripts/self_evaluate.py --task task.txt
python scripts/self_evaluate.py --interactive
python -m unittest discover -s scripts      # the script's tests
```

## Anti-patterns / red flags

- **All 5s, no evidence** — self-congratulation, not evaluation.
- **Penalising scope you were not asked for** (WebSocket/gRPC when the user asked for
  HTTP) — judge against the actual request.
- **Re-litigating** settled design decisions inside the evaluation.
- **Preference as evidence** ("I don't like decorators") — cite a concrete readability,
  testability or correctness concern, or score 4+.
- One run per agent, unpinned commit, or only an LLM judge in `compare`.
- Overfitting to the known eval examples; only happy paths; ignoring cost/latency drift;
  flaky graders in release gates (`edd`).
- Treating a static check or heuristic score as proof that untrusted code ran safely.

## Best practices

- Evaluate the output, not the process. One improvement per weak axis — the
  highest-impact one. Tie improvements to user impact ("the API call will crash
  silently" beats "add error handling"). Say what "fixed" looks like. Use tool output as
  evidence — grep for the proof, do not guess. No gaps found? Ask "what would annoy me as
  the user?".
- Evals are code: versioned, reviewed, fast enough to run often.

## How to verify the skill worked

- `compare`: results table with N ≥ 3 runs per cell and the pinned SHA;
  `git worktree list` shows only the main worktree.
- `edd`: definition file dated before the implementation commit; report numbers match
  the run log.
- `self-check`: every axis < 5 has a concrete evidence line; the action taken matches the
  overall-score table.

## Tool portability

Hooks are Claude Code's; elsewhere run `self-check` manually at the end of the task (the
recommended way anyway). Worktrees need only git. The script needs Python 3.9+ and the
standard library; it forces UTF-8 output so it works in Windows consoles.
