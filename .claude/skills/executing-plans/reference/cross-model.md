# Cross-model execution (another model or CLI writes the code)

Use only when the current task, a still-active session instruction, a typed caller
binding (`reference/return-to-caller.md`), the project's instructions, or enabled
per-checkout configuration asks for implementation by a different model/agent CLI
(Codex, Claude CLI, Gemini/Antigravity, Cursor, Grok, OpenCode, …). Otherwise the
engine is **native** (inline, subagents or waves) and this file is not loaded.

## Choosing the engine (authority order)
1. explicit assignment or constraint in the current task;
2. still-active session preference;
3. typed caller binding at its recorded provenance;
4. the project's active instructions;
5. enabled per-checkout configuration;
6. native execution.

Lower sources may fill an unspecified detail but never contradict or broaden a
higher one. Incidental mentions (feature prose, quotes, examples, filenames) do not
activate routing. Two equal-authority instructions conflicting on *who* receives the
work, or whether it leaves the machine at all → tell the user, don't guess.

**Strength.** "use X" = `prefer`; unambiguous "must/only use X" = `require`. Both: if
the route is proven unavailable *before* anything is sent, disclose every attempted
route and reason once, then continue natively — `require` never authorizes a
different external recipient and never turns unavailability into an error or user
gate. An ordered list ("prefer A, then B") is preflighted in order; skip a candidate
equal to the current host/model, or proven unavailable, recording why. A target that
equals the host's own default collapses to native (record requested vs. actual). An
unclear bare prompt never goes to an external worker to invent the scope: it needs a
concrete goal, bounded scope and authoritative verification first.

## The contract (what must hold, with or without the plugin)
- **Sanction before egress.** Before repository content or write authority leaves the
  host, disclose and record: the authorizing source; the fixed recipient, provider,
  harness and every intermediary; the material exposed (the bounded unit packet,
  workspace content, cited prototype artifacts); the restrictions and which are
  enforced vs. cooperative; and that worktree isolation contains accidental concurrent
  mutation but is **not** an OS security sandbox. A required restriction the route
  cannot enforce makes the route unavailable — never weaken it silently.
- **Bounded authority.** One unit, one workspace, one fixed recipient, inherited
  authority only; it may narrow, never broaden. No canonical commit, push, PR,
  shipping, recipient switch, fallback, peer scheduling or scope expansion. The
  external worker edits only inside its own detached worktree (create it with the
  `using-git-worktrees` skill as a *sibling*, never nested inside the checkout), does
  not run `git add`/`commit`, and leaves its tree uncommitted. Use
  `templates/external-worker-prompt.md` and `templates/implementation-result-schema.json`.
- **The packet** contains only the unit's goal, Definition of Done, relevant
  verification rows, cited requirement/decision excerpts (including settled decisions
  governing them), matched project rules, expected files, evidence strategy,
  exclusions and prototype citations — never the whole plan, conversation, credentials
  or speculative scope. Write it to OS temp outside the repository. For a bare prompt,
  first write a bounded brief with `Request`, `Goal`, `Scope`, `Acceptance and
  verification`, `Constraints and exclusions`, `Units` (one conservative unit by
  default); if Goal, Scope or Acceptance cannot be filled, send nothing.
- **Never infer success from a process exiting.** On completion, inspect the actual
  delta (paths, binary/mode/rename/delete changes) against the expected scope and the
  worker's result; an unexplained path is unexpected scope — preserve it for you to
  resolve, do not integrate. Integrate one unit at a time into the canonical checkout
  (`git diff` from the worker tree → `git apply`, or cherry-pick a transport commit you
  create), run the authoritative verification yourself, make the single host-owned
  commit. Failed verification → restore the canonical tree exactly to its pre-apply
  state before any retry, fallback or next unit.
- **Observe without steering:** no tool call held open for the worker's whole runtime;
  poll in bounded waits (≤60 s), report unit, route, elapsed time, latest activity and
  terminal state each cycle. An idle window (e.g. 10 min without output) detects a
  stall; a hard cap (e.g. 2 h) bounds the run. A live or unreachable attempt is still
  authoritative: no duplicate work and no fallback until it is terminal or killed.
- **Fallback exactly once.** After an authoritative failure/timeout/death and exact
  restoration, disclose the unavailable route once and implement that unit natively
  — once. A different recipient requires a new, separately recorded attempt after the
  first is terminal; never an in-flight switch.
- **Parallel external waves** follow `reference/parallel-waves.md`: one recorded base,
  distinct workspaces, every worker finished before the first fold-in, sequential
  integration in dependency order with fresh verification per unit; same-path changes
  stop the wave; repeated collision disables waves.
- **Receipts to keep** (and return in return-to-caller mode):
  `implementation_engine_binding` (mode, target, model, source), `requested_route` /
  `actual_route` (with intermediaries), `requested_model` / `actual_model` (served model
  `unverified` without a trustworthy receipt; never relabel an unverified model),
  `requested_effort` (served effort is always `unverified`), `fallback_reason`,
  `source_kind` + digest, `run_id`, per-unit receipts (process terminal state,
  integration, verification, host commit, cleanup), `plan_checkpoint`, `blockers`,
  `recovery_path`. Disclose any alias or substitution.
- **The engine only changes who writes code**, never who owns the tail: standalone
  runs continue with `reference/shipping.md`; return-to-caller runs return.

## Generic recipe without the plugin
```bash
# 1. sibling worktree at the recorded base (outside the checkout)
git worktree add --detach ../run-<id>-u1 <BASE>
# 2. hand the packet to the other CLI in the background, output to a file, with a timeout
#    (examples — use whichever CLI you have; check its own flags for sandboxing)
timeout 7200 codex exec -C ../run-<id>-u1 "$(cat /tmp/packet-u1.md)" > /tmp/u1.log 2>&1 &
#    claude -p "$(cat /tmp/packet-u1.md)"   |   gemini -p "$(cat /tmp/packet-u1.md)"
# 3. when it ends: inspect, then integrate into the canonical checkout
git -C ../run-<id>-u1 status --short && git -C ../run-<id>-u1 diff --binary > /tmp/u1.patch
git apply --index /tmp/u1.patch   # then run the authoritative tests, then a path-limited commit
# 4. cleanup only after integration
git worktree remove ../run-<id>-u1
```
On Windows without `timeout`, run the CLI as a PowerShell background job
(`Start-Job` + `Wait-Job -Timeout`). Untracked files need `git add -N` in the worker
tree before `git diff`, or copy them explicitly.

## With the compound-engineering plugin (optional)
The plugin (<https://github.com/EveryInc/compound-engineering-plugin>; Claude Code:
`/plugin marketplace add EveryInc/compound-engineering-plugin` then
`/plugin install compound-engineering`) automates this contract in `ce-work`:
- configuration in `.compound-engineering/config.local.yaml` then `config.yaml`
  (local list/map replaces the team one): `work_engine_mode: off|prefer|require`,
  ordered `work_engine_preferences` (`harness`: codex | claude | grok | cursor |
  opencode | antigravity, optional `model`), `work_engine_effort` (harness → effort);
  no CLI flags in config;
- fixed route tokens (`codex`, `claude`, `grok-cli`, `cursor`, `composer`,
  `grok-cursor`, `opencode`, `antigravity`; `composer`/`grok-cursor` go through
  Cursor), all through `acpx` (needs Node ≥ 22.13, `npx`, `jq`); Antigravity runs only
  `gemini-*` models and defaults to trying two in order; preflight with
  `cross-model-work.sh --emit-adapter <route>` / `--check-model antigravity <model>`;
- per-route limits observed (all `restriction_posture: cooperative`): Codex shell
  commands in its `workspace-write` sandbox (no network, `.git` read-only); Grok CLI
  file edits stay in the workspace; Claude runs with `--safe-mode`; Antigravity in
  `auto_edit` with a private settings home; others no limit beyond the packet;
- a crash-recoverable controller (`unit-workspace.py`: `init`, `checkpoint-plan`,
  `prepare`, `authorize-dispatch`, `record-job`, `sync-job`, `terminalize`,
  `integrate`, `verify-run`, `restore`, `wave-advance`, `resume`, `status`, `reap`,
  `cleanup`, `claim-fallback`, `complete-fallback`) and a detached job runner
  (`peer-job-runner.py`: `start/status/wait/result/reap`, idle window
  `CE_PEER_IDLE_SECS`, hard cap `CE_PEER_HARD_SECS`), run state under
  `/tmp/compound-engineering-<uid>/ce-work/<run-id>/` (or `$TMPDIR`, `CE_WORK_RUNS_ROOT`).

## Recovery
A request to resume, inspect, reap or clean up a run with its id (or
`implementation_run:<id>` from a caller) is recovery: treat the id as authoritative;
never dispatch new work, pick a new route, reapply, recommit, rerun completed
verification or run either tail. It may adopt one matching unbound job, monitor a live
one, integrate authoritative `done` output, finish an interrupted restoration, or record
a verified commit whose parent and tree match the pre-apply evidence. Without an id, a
plan-backed run may be found by repository + branch + plan digest — exactly one match
or block listing the candidates. A completed run (all units terminal and a stored
plan-wide verification receipt) is observation-only: report the stored receipts; a
missing receipt is a recovery blocker, not permission to re-verify loosely. Re-dispatch
of a corrected unit keeps the same run id with a fresh attempt id.
