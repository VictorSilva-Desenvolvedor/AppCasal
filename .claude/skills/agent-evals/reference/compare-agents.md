# Mode `compare` — head-to-head comparison of coding agents

"Which coding agent (or model, or agent setup) is best for us?" is usually answered on
vibes. This mode answers it with pass rate, cost, time and consistency on your own tasks.

Use it to: compare agents (Claude Code, Aider, Codex, …) on your codebase; measure
before adopting a new tool or model; regression-check when an agent updates its model or
tooling; give a team a data-backed selection decision. Also to compare two *setups* of
the same agent (with/without a skill, two system prompts, two models).

## Task definitions (YAML, one per task)

```yaml
name: add-retry-logic
description: Add exponential backoff retry to the HTTP client
repo: ./my-project
files:
  - src/http_client.py
prompt: |
  Add retry logic with exponential backoff to all HTTP requests.
  Max 3 retries. Initial delay 1s, max delay 30s.
judge:
  - type: pytest
    command: pytest tests/test_http_client.py -v
  - type: grep
    pattern: "exponential_backoff|retry"
    files: src/http_client.py
commit: "abc1234"  # pin for reproducibility
```

Judge types:

```yaml
judge:
  - type: pytest            # code-based, deterministic
    command: pytest tests/ -v
  - type: command
    command: npm run build
  - type: grep              # pattern-based
    pattern: "class.*Retry"
    files: src/**/*.py
  - type: llm               # model-based (LLM-as-judge)
    prompt: |
      Does this implementation correctly handle exponential backoff?
      Check for: max retries, increasing delays, jitter.
```

Every task needs at least one deterministic judge; LLM judges add noise.

## Option A — the upstream CLI

The source wraps this in the `agent-eval` CLI
(<https://github.com/joaquinhuigomez/agent-eval>). **Review its source before
installing** (it runs agents and commands on your machine), then follow its README.

```bash
agent-eval run --task tasks/add-retry-logic.yaml --agent claude-code --agent aider --runs 3
agent-eval report --format table
```

```
Task: add-retry-logic (3 runs each)
┌──────────────┬───────────┬────────┬────────┬─────────────┐
│ Agent        │ Pass Rate │ Cost   │ Time   │ Consistency │
├──────────────┼───────────┼────────┼────────┼─────────────┤
│ claude-code  │ 3/3       │ $0.12  │ 45s    │ 100%        │
│ aider        │ 2/3       │ $0.08  │ 38s    │  67%        │
└──────────────┴───────────┴────────┴────────┴─────────────┘
```

## Option B — the same protocol by hand (no install)

Each run gets its **own git worktree** from the pinned commit — no Docker needed, agents
cannot interfere with each other or corrupt the base repo.

For each task × agent × run (r = 1..N):

1. `git worktree add ../eval-<task>-<agent>-<r> <commit>` (fresh, detached).
2. Start the agent **in that directory** with the task `prompt`, nothing else. Record
   start time.
3. When it stops, record wall-clock seconds and API cost (from the agent's usage output
   or provider dashboard; write "n/a" when unavailable — never estimate silently).
4. Run each judge inside the worktree; pass = every judge passes.
5. Append one row to `results.csv`: `task,agent,run,pass,cost_usd,seconds,commit`.
6. `git worktree remove --force ../eval-<task>-<agent>-<r>`.

Report per task × agent: pass rate (passes/N), mean cost, median time, consistency
(passes/N — 3/3 = 100%). Show the table above. Clean up every worktree
(`git worktree list` must show only the main one).

## Metrics

| Metric | Measures |
|---|---|
| Pass rate | did the agent's code pass the judges? |
| Cost | API spend per task, when available |
| Time | wall-clock seconds to completion |
| Consistency | pass rate across repeated runs |

## Best practices

- Start with 3–5 tasks from your real workload, not toy examples.
- At least 3 runs per agent — agents are non-deterministic.
- Pin the commit so results are comparable across days and weeks.
- At least one deterministic judge per task.
- Track cost next to pass rate — 95% at 10× the cost may be the wrong choice.
- Version task definitions; they are test fixtures — treat them as code.
- Same machine, same network, same time window for all agents; note versions/models.
- Run agents with no access to secrets they do not need; a worktree isolates files, not
  network or credentials.
