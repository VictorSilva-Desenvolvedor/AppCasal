# Mode `edd` — eval-driven development for agent tasks

Evals are the unit tests of AI-assisted work: define expected behaviour **before**
implementing, run them continuously, track regressions on every change, and measure
reliability with pass@k / pass^k.

## Eval types

Capability eval — can the agent now do something it could not before:

```markdown
[CAPABILITY EVAL: feature-name]
Task: Description of what the agent should accomplish
Success Criteria:
  - [ ] Criterion 1
  - [ ] Criterion 2
  - [ ] Criterion 3
Expected Output: Description of expected result
```

Regression eval — nothing that worked broke:

```markdown
[REGRESSION EVAL: feature-name]
Baseline: SHA or checkpoint name
Tests:
  - existing-test-1: PASS/FAIL
  - existing-test-2: PASS/FAIL
  - existing-test-3: PASS/FAIL
Result: X/Y passed (previously Y/Y)
```

## Graders (prefer the top of the list)

1. **Code grader** — deterministic assertions:

   ```bash
   grep -q "export function handleAuth" src/auth.ts && echo PASS || echo FAIL
   npm test -- --testPathPattern="auth" && echo PASS || echo FAIL
   npm run build && echo PASS || echo FAIL
   ```

   PowerShell: `if (Select-String -Quiet 'export function handleAuth' src/auth.ts) {'PASS'} else {'FAIL'}`;
   for commands, `npm test; if ($LASTEXITCODE -eq 0) {'PASS'} else {'FAIL'}`.
2. **Rule grader** — regex or schema constraints (JSON Schema, a linter rule).
3. **Model grader** (LLM-as-judge) — for open-ended output:

   ```markdown
   [MODEL GRADER PROMPT]
   Evaluate the following code change:
   1. Does it solve the stated problem?
   2. Is it well-structured?
   3. Are edge cases handled?
   4. Is error handling appropriate?
   Score: 1-5 (1=poor, 5=excellent)
   Reasoning: [explanation]
   ```

   Reduce judge noise: fixed rubric with anchors, reasoning before score, a different
   model than the one under test when possible, and spot-check 10% by hand. Rubric and
   bias techniques: the `prompt-engineering` skill, `reference/evaluation-frameworks.md`.
4. **Human grader** — ambiguous outputs and anything security-relevant:

   ```markdown
   [HUMAN REVIEW REQUIRED]
   Change: Description of what changed
   Reason: Why human review is needed
   Risk Level: LOW/MEDIUM/HIGH
   ```

## Metrics

- **pass@k** — at least one success in k attempts. pass@1 = first-attempt success;
  pass@3 = success within 3 attempts. Target: capability evals pass@3 ≥ 0.90.
- **pass^k** — all k trials succeed (stability). pass^3 = three in a row. Target:
  release-critical regression evals pass^3 = 1.00.
- From n trials with c successes, estimate per-task pass@k as `1 - C(n-c, k)/C(n, k)`
  (unbiased; needs n ≥ k) and pass^k as `(c/n)^k` — or just run exactly k trials and
  report the observed result, saying which you did.

## Workflow

1. **Define (before coding)**

   ```markdown
   ## EVAL DEFINITION: feature-xyz
   ### Capability Evals
   1. Can create new user account
   2. Can validate email format
   3. Can hash password securely
   ### Regression Evals
   1. Existing login still works
   2. Session management unchanged
   3. Logout flow intact
   ### Success Metrics
   - pass@3 > 90% for capability evals
   - pass^3 = 100% for regression evals
   ```

2. **Implement** to pass the evals.
3. **Evaluate** — run each capability eval and record PASS/FAIL per attempt; run the
   regression suite; generate the report.
4. **Report**

   ```
   EVAL REPORT: feature-xyz
   ========================
   Capability Evals:
     create-user:     PASS (pass@1)
     validate-email:  PASS (pass@2)
     hash-password:   PASS (pass@1)
     Overall:         3/3 passed
   Regression Evals:
     login-flow:      PASS
     session-mgmt:    PASS
     logout-flow:     PASS
     Overall:         3/3 passed
   Metrics:
     pass@1: 67% (2/3)
     pass@3: 100% (3/3)
   Status: READY FOR REVIEW
   ```

## Worked example — adding authentication

```markdown
## EVAL: add-authentication
### Phase 1: Define (10 min)
Capability Evals:
- [ ] User can register with email/password
- [ ] User can login with valid credentials
- [ ] Invalid credentials rejected with proper error
- [ ] Sessions persist across page reloads
- [ ] Logout clears session
Regression Evals:
- [ ] Public routes still accessible
- [ ] API responses unchanged
- [ ] Database schema compatible
### Phase 2: Implement (varies)
### Phase 3: Evaluate — run every eval, record attempts
### Phase 4: Report
Capability: 5/5 passed (pass@3: 100%)
Regression: 3/3 passed (pass^3: 100%)
Status: SHIP IT
```

## Integration points (define / check / report)

The source exposed `/eval define|check|report <feature>`. Without that command, the same
three moments are: write the definition file before coding; re-run it during
implementation; write the report at the end. A slash command wrapping them can be made
with the `slash-command-creator` skill.

## Storage

```
.evals/                 # or .claude/evals/ in Claude Code projects
  feature-xyz.md        # eval definition
  feature-xyz.log       # run history (append one line per run: date, sha, results)
  baseline.json         # regression baselines
docs/releases/<version>/eval-summary.md   # release snapshot
```

Version evals with the code — they are first-class artifacts.

## Product evals

Use when quality cannot be captured by unit tests alone (tone, helpfulness, extraction
accuracy on real documents). Same four graders; same pass@k thresholds; keep a frozen
dataset of real (anonymised) inputs.

## Best practices

1. Define evals before coding — it forces clear success criteria.
2. Run them often — catch regressions early.
3. Track pass@k over time — reliability trends, not one number.
4. Code graders whenever possible — deterministic beats probabilistic.
5. Human review for security — never fully automate security checks.
6. Keep evals fast — slow evals do not get run.
7. Version evals with the code.

## Anti-patterns

- Overfitting prompts to the known eval examples (keep a held-out set).
- Measuring only happy-path outputs.
- Ignoring cost and latency drift while chasing pass rate.
- Flaky graders in release gates (a grader that disagrees with itself on re-run is a
  bug — fix or remove it).
- Presenting static checks, a passing utility test or a signed receipt as proof that an
  untrusted candidate was safely executed. Running candidate code needs real isolation
  (container/VM, or at least a disposable worktree with no secrets); without it, inspect
  — do not execute.

## About the source's local utilities

The source repository also shipped Node utilities (hash-linked run journal "capsules",
fixture replay, offline receipts, capsule grouping) that refuse to run candidates without
a verified OS containment backend. They are internal to that repository and not copied;
the transferable rules are kept above: record runs append-only with the commit SHA,
replay from pinned fixtures, fail closed when a fixture is missing, and never treat
inspection as execution evidence. A record (non-replay) mode calls the real registered implementation,
so register only functions you trust; grouping is read-only counting of 1–100 explicitly
selected, verified snapshots from one task family (repeats count once; a conflicting
identity or invalid record rejects the whole report) and never creates rollouts, scores
or promotions.
