# Parallel waves — scheduling, dispatch and integration

Read after the mode is chosen and before dispatching any worker or scheduling a
wave. A spawned worker starts a new context; it does not continue your conversation.

## Strategy

When a plan has structured independent units, **run each dependency layer's
independent units together as a parallel wave of fresh workers**: a wave spends
more tokens than inline work to finish sooner, and that is the intended trade.
Serialize only where the dependency graph demands it, and only for the units that
demand it. Serializing a whole plan is justified only by a genuinely linear chain,
or by units that can neither meet the shared-workspace contract nor get isolation.
Blanket caution never justifies it. (This is a different trade-off from
subagent-driven mode, which serializes for a per-task review gate; pick per plan.)

| Strategy | When |
|---|---|
| **Inline** | trivial work (1–2 files); units the dependency graph chains; work needing user interaction mid-flight; bare prompts without structured units |
| **Parallel subagents** | the default for structured multi-unit plans: each layer's independent units together, then the next layer |
| **Serial subagents** | a chained unit when your context is crowded enough that a fresh window would materially help |

A unit that must run in sequence gains no time from a worker: run it inline unless
your context is crowded.

## Parallel Safety Check (before every wave)

1. Start only with units whose dependencies are committed and whose peers in the
   layer do not depend on one another.
2. Map declared files to units, then reason beyond them. File overlap is necessary,
   not sufficient: shared types/APIs/interfaces, migrations, lockfiles, generated
   artifacts/clients, registry or config/schema surfaces, and environment singletons
   (one dev server/port, shared database, browser session, package install, rate
   limit) all create contention.
3. Estimate merge and verification cost. Even isolated workers serialize when they
   share a contract or when reconciling their outputs is not obviously cheaper and
   safer than serial authoring.
4. Dispatch together only when dependencies, files, semantic surfaces, runtime
   resources and merge cost all support independence. **Resolve uncertainty by
   inspection** — read the files and contracts in question (minutes of reading beat
   hours of serial waiting). Contention survives inspection → decline parallelism
   for exactly those units; dispatch the rest of the layer.
5. Every concurrent worker gets an isolated workspace or membership in a
   shared-workspace wave that meets the contract below.
6. Cap concurrency at ~3–5 workers.
7. Weigh cold start: a unit too small to outweigh its ramp-up is batched with related
   small units (`reference/batching.md`) or done inline.
8. **Abort criteria:** broad unplanned edits, semantic overlap, out-of-scope failures
   or repeated collision disable further waves; finish affected work serially.

## Isolation

Probe what your tool really provides — never infer isolation from the mere presence
of a subagent API:
- **Tool-managed isolated workers** (e.g. a subagent with worktree isolation): being
  inside a worktree already does not block this. But an isolated copy is not
  automatically a faithful snapshot: it may be cut from the primary checkout or the
  default branch, and uncommitted state never survives. Dispatch each worker **with
  the intended base commit SHA**; the worker verifies its `HEAD` equals it before
  editing and on mismatch stops and reports; you then run that unit on the shared
  workspace (under the contract) or serially. A unit depending on uncommitted state
  cannot use this route. Isolation makes recovery possible, not overlap safe.
- **Shared workspace only:** a wave only under the contract below; others run serially.
- **No subagent mechanism:** run inline. You may also create isolation yourself with
  the `using-git-worktrees` skill — one worktree per worker session.

## Shared-workspace wave contract
A wave in one working directory is allowed only while all of these hold:
- **Clean committed baseline** — dispatch from a committed tree so each output is
  attributable and an aborted wave restores to the baseline.
- **Exclusive ownership, including hidden write surfaces** — lockfiles, generated
  artifacts, snapshots, formatter sweeps, package manifests are excluded from all
  workers or assigned to exactly one.
- **No worker Git operations** — workers never `git add`/commit/write the index
  (concurrent index writes corrupt it). You stage and commit after the batch.
- **Orchestrator-owned verification** — workers run no mutating verification (full
  suites, installs, builds writing shared state); a single focused test touching no
  shared state is fine. The authoritative run is yours, on the integrated tree.
- **Abort on unowned writes** — a write outside every worker's set aborts the wave
  and disables further shared waves. Restore only worker-attributable changes; a
  change no worker accounts for may be the user's — preserve it and stop.

## Dispatch

- **Dispatch a wave in one response:** list every dispatch-ready unit privately, then
  issue every independent dispatch as multiple tool calls in a single message —
  never one per turn.
- Use a **generic** subagent (its whole brief is your prompt). If the tool makes you
  name an agent, use only names it lists (list them first); never a specialist whose
  role prompt, output format or tool limits would replace yours.
- Omit permission-mode overrides so the user's configured permissions apply.
- A rejected dispatch: correct a pre-launch argument error once; leave
  capacity-limited work queued; if another launch failure survives correction, run
  that unit inline under the same packet and verification contract.
- **Fresh worker invariant:** each unit gets a new worker context with no prior
  unit transcript; a worker handle is bound to exactly one unit (it may continue or
  recover that unit, never receive another); retire it after its unit is
  integrated — never retask or pool idle workers. Close it explicitly only when your
  tool exposes that and assigns it to you.

**Each worker gets** (a bounded packet, never "read the whole plan"):
- the plan path for reference plus the unit's own section: goal, files, approach,
  execution note, patterns, test scenarios, verification, resolved deferred
  questions; the relevant parts of the plan's verification section and Definition
  of Done; cited requirement/decision excerpts, including any decision the plan
  marks as settled that governs those requirements;
- matched project rules for its files (as team rules that never widen its scope);
- the active unit's prototype/design citations with their qualifications, and the
  instruction to inspect them before implementing affected behavior; edits and
  tests stay inside its workspace;
- the *Build what was asked* and *Plan IDs stay out of written files* rules
  (`reference/implementation-loop.md`) verbatim, and: tests prove the behavior the
  unit builds — make vague scenarios concrete, add none for paths it does not build;
  report anything considered and not built;
- the instruction to choose the evidence strategy and **capture** it (red failure or
  characterization baseline before production code) — the worker is the only witness;
- the instruction to report (a) every changed path and (b) the verification
  evidence: `behavior_changed`, tests inspected, tests added/changed/unchanged, red
  or baseline observed, verification run + result, any no-test exception. Paths are
  re-derivable; evidence is not;
- **no canonical commits** — workers may run their own focused tests; you own
  staging, commits and authoritative runs. A worker in a tool-isolated worktree may
  commit on its own branch only when results come back as a branch; you still verify
  and make the canonical commit.

## After each serial unit
Review the diff against the unit's scope and files, run the relevant tests, fix
before starting the next (never on a broken tree), record its evidence, update the
task list, commit, retire the worker, then dispatch the next in a new context.

## After a parallel batch — you integrate; never trust the summary alone
1. Wait for every worker in the batch.
2. **Inspect the actual tree**, not reported paths (`git status`/diff per workspace
   or shared dir); declared files are often incomplete.
3. Detect real collisions and semantic contention (paths, shared contracts,
   generated/config surfaces, verification effects). A clean merge is not proof of
   compatibility. Re-run or preserve colliding units on the advancing base; never
   blind-merge.
4. In dependency order: integrate one result, inspect scope, run authoritative
   verification, make its canonical commit, retire its worker; revalidate the
   remaining results against the advancing tree. Clean up an isolated workspace only
   when your tool assigns that to you and only after proving the work was integrated.
   Roll up each worker's evidence; if a worker omitted it, re-derive what the tree
   allows and mark the rest *unverified* — never fabricate a red observation.
5. Update the task list (progress lives in commits and the ledger).
6. Dispatch the next layer only after every unit in the batch is integrated and its
   worker retired.

Per integration shape:
- **Tool-owned worktree/branch:** integrate one branch at a time in dependency
  order, verify, commit; on conflict abort and re-run or resolve against the
  advanced tree.
- **Uploaded change set:** accept one result, inspect, verify, commit, release.
- **Shared workspace:** ownership says who *may* write a path, not what a delta *is*:
  attribute each delta from the worker's report confirmed by inspection; commit or
  roll back only worker-attributed changes; an unaccounted delta may be the user's —
  preserve it and stop.
- **External model worker:** `reference/cross-model.md`.

In parallel mode the per-task fresh review of subagent-driven mode is replaced by
your inspection + authoritative verification per unit; the final whole-branch review
(`reference/final-review.md`) and the code-review gate (`reference/shipping.md`) are
still required.
