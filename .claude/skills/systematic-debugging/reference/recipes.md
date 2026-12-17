# Recipes for intermittent, order-dependent, racy and scored failures

Read the matching recipe **before** you settle on a cause for: a test that fails
only sometimes or only in CI (flake), a test that passes alone and fails in the
suite (polluter), a timing-dependent failure or corrupted shared state (race),
or a judged/scored metric that regressed between two revisions (eval bisect).

A rerun, a wider timeout or a skip is never a hypothesis.

Source: gstack `investigate` sections, generalized (gstack's `ship-measure`
runner, `free-tests.yml`, `bun run eval:bg:pr` and its policy files become "your
project's equivalent"; the gstack commands are kept as labelled examples).

---

## Flake recipe

A flake is a test whose verdict depends on something other than the code it
guards. The Iron Law holds here: no rerun, no wider timeout, no retry and no
skip until the cause is named and probed.

1. **Reproduce on the base branch.** Check out the base in a separate worktree
   (`git worktree add ../base-check origin/<base>`) and run the failing file alone
   N times (N ≥ 10) with a loop over the project's single-file test command:
   ```bash
   # POSIX
   fails=0; for i in $(seq 1 10); do npm test -- path/to/file.test.ts >/dev/null 2>&1 || fails=$((fails+1)); done; echo "failed $fails/10"
   ```
   ```powershell
   # PowerShell
   $f=0; 1..10 | % { npm test -- path/to/file.test.ts *> $null; if ($LASTEXITCODE) { $f++ } }; "failed $f/10"
   ```
   (gstack example: `bun run scripts/ship-measure.ts free --files <file> --reruns N`.)
   Record `failed/N` on base, then the same on the branch. A failure that
   reproduces on base is outside the change; one that appears only on the branch
   is inside it.
2. **Cause inside or outside the change.** Diff the two runs' logs at the first
   divergence and name the dependency: timing, file order, shared state, network,
   clock, a resource limit. "Flaky" is a symptom, never a cause.
3. **Compare the metric with the last N green CI runs**, once for base and once
   for the branch, against the workflow that ran the failing shard; read the
   duration or retry count next to the test (GitHub example):
   ```bash
   gh run list --branch <base> --workflow <workflow-file> --status success --limit 20 --json databaseId,headSha,createdAt,updatedAt
   gh run view <run-id> --log | grep -F -- "<failing-test-file>"
   ```
   The run where the duration, retry count or failing test first moved dates the
   regression; cite its `headSha`. Other CI systems: use their run-history API.
4. **Forced probe.** Build the smallest change that makes the test fail
   deterministically for the stated cause (inject the delay, pin the file order,
   freeze the clock, exhaust the resource). Show the probe output failing before
   the fix and passing after. No probe, no cause.
5. **Never loosen.** A wider timeout, a retry, a looser assertion or a skip is a
   gate relaxation; the fix lives in the code or in the test's isolation, not in
   its threshold.
   **The flake-fix number.** A fix that touches only the test (wider timeout,
   retry, looser assertion, skip) must state `P(fail | regression)`: the
   probability the test still fails when the behavior it guards regresses, before
   and after the change. Derive it from the forced probe (break the behavior on
   purpose, run the test N times, count failures). A number that drops is a gate
   relaxation and needs the owner's decision, not a merge.
6. **A rerun only when the cause is known and outside the change**
   (infrastructure, a polluter already fixed on base, a provider outage), stated
   in the PR description. Reruns are bounded, counted and logged, with automatic
   flaky-retry off; a rerun is diagnostic, never the green. Paid evaluations
   (anything that costs money per run) are never retried.
7. **`## Flake evidence` in the PR description (required for any flake fix):**
   the probe's before and after output, `failed/N` on base and on the branch,
   the CI-history comparison with the first-moved `headSha`, and a routing note
   for the owner: `fix in this PR` | `rerun; cause outside the PR: <what>` |
   `owner decision needed: <the relaxation and its P(fail | regression) before/after>`.

### Timing flakes

When the failing line compares an elapsed time with a bound, or sleeps and then
asserts:

1. **Same-load distributions.** Log the asserted value on every run and run the
   file N ≥ 20 times on base and on the branch under the same load (same machine,
   same concurrency, beside the same shard). Report min, p50, p95, max and
   failures against the bound for both. A distribution that moved on the branch
   is a regression in the change; the same distribution on both is a test that
   depends on machine load.
2. **Forced probe.** Inject the delay the load causes (a sleep inside the
   measured span behind a test-only hook, or a starved CPU) and show the
   assertion failing every time.
3. **Fix the measurement, never the bound.** Assert on the outcome, an injected
   clock, a forced deadline, or a poll with a deadline instead of a fixed sleep
   (see [condition-based-waiting.md](condition-based-waiting.md)); a complexity
   bound measures thread CPU time against a same-run baseline. When a bound stays
   the contract, the line carries a comment explaining why (gstack uses the
   marker `gstack-timing-ok: <reason>`). Raising the bound is not a fix.
4. **Rerun only with outside-cause evidence:** the same-load distributions show
   no regression in the change and the failed run's load is on record (CI log,
   runner metrics). Put both in `## Flake evidence`.

---

## Polluter recipe

A polluter is an earlier test that leaks state the victim depends on: the victim
passes alone and fails in the suite or in one shard.

1. **File order from the CI log.** The shard runner usually prints its file list
   in execution order (`gh run view <run-id> --log`, or your runner's local shard
   listing). Take the files that ran before the victim in the failing shard.
2. **Confirm the dependency.** The victim alone passes; the earlier files then
   the victim fails. Run each three times to rule out a plain flake.
3. **Bisect the earlier files.** Halve the earlier list, keep the half that still
   fails the victim, repeat until one file remains. Each step is one run; log the
   list at every step.
4. **Name what leaked.** Read the polluter for state that outlives it: an env
   var, the working directory (`process.cwd()`, `os.getcwd()`), the process exit
   code, a module-level cache or singleton, a mock or spy left installed, a
   server or watcher left listening, a temp file under a shared path, a state
   file under the home directory, a global timer.
5. **Fix the polluter, not the victim.** Restore or isolate the state where it is
   created (`afterEach`, `mkdtemp`, a private env); an order-dependent
   `beforeEach` added to the victim hides the leak for the next victim.
6. **Report:** `POLLUTER: <file> leaked <what> into <victim>; fixed by <change>`,
   with the bisect log. If the polluter is on base, the victim's failure is
   outside the change (route it with the flake recipe's evidence section).

When the symptom is an artifact left on disk (a stray `.git`, a file in the
source tree) rather than a failing victim, `scripts/find_polluter.py` automates
the search: it runs each test file alone and stops at the first that creates it.

---

## Race recipe

A race is two actors touching shared state with an ordering nobody enforces.
Make it deterministic before fixing it.

1. **Timing probes.** Log a monotonic timestamp (`performance.now()`,
   `time.monotonic()`) and the actor id at every read and write of the shared
   state (file, row, map, lock). A race shows as interleaved writes or a read
   between another actor's check and its write. Keep the probe output as
   evidence.
2. **Forced interleaving.** Inject an `await` or sleep at the suspected point in
   one actor (behind a test-only hook or env var) so the other actor runs in the
   window. The bug must now appear every time; if it does not, the window is
   elsewhere.
3. **Concurrent-writer template.** Drive N writers at once and assert the
   invariant, not the absence of an error:
   ```ts
   const results = await Promise.allSettled(Array.from({ length: N }, (_, i) => writer(i)));
   // exactly one winner | all N applied | file or row intact | lock released and owner recorded
   ```
   ```python
   with concurrent.futures.ThreadPoolExecutor(N) as ex:
       results = list(ex.map(writer, range(N)))
   # assert the invariant, e.g. exactly one winner
   ```
   Run with N ≥ 8 under the forced interleaving; the template becomes the
   regression test with the interleaving still injected.
4. **Fix shape.** An atomic primitive: create with `wx` / `O_EXCL`,
   compare-and-swap, `UPDATE … WHERE old_value = ?`, a lock with an owner token
   and a stale-owner rule. A check-then-act with a smaller window is not a fix.
   Rerun step 3 after the change and paste both outputs.

---

## Eval bisect recipe

A judged or scored metric (LLM eval, benchmark score, quality judge) regressed
between two revisions. Bisect inputs, not commits, and spend the paid judge last.

1. **Distinct revisions only.** `git log --oneline <good>..<bad> -- <prompt and
   resolver paths>`; collapse commits that leave the expanded input bytes
   identical (build the prompt with the actual builder at each revision and
   compare hashes; a template edit that renders the same bytes is not a
   candidate).
2. **A cached cheap scorer first.** Score every distinct revision with the
   deterministic or cheap check (a structural judge, a token count, the quality
   judge at its lowest tier) and cache results per `(revision, case)` in a
   scratch directory. Bisect on the cheap score; spend the paid judge only on the
   two revisions where the cheap scorer disagrees with the reported regression.
3. **Detached runs.** Launch paid cases in the background through the project's
   documented runner, poll its log for the exit marker, and hold whatever lock
   the project uses for evals. Never retry a paid case; a failed launch is a
   launch failure in the report, not a second sample.
4. **Report.** The first bad revision with its input diff, the cheap and paid
   scores per revision (cached hits marked), the pre-registered panel size and
   every trial, and the cases that were not run.
