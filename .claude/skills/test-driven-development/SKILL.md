---
name: test-driven-development
description: Use when implementing any feature, bugfix, refactor or behavior change, before writing implementation code. Enforces test-first red-green-refactor - write one failing test, watch it fail for the right reason, write the minimal code to pass, refactor while green - and keeps tests honest (no mock assertions, no mirror assertions, no change detectors). Works from a spec with Given/When/Then criteria, a task file, a test plan, or a plain description. Triggers - "TDD", "test-driven", "test first", "red-green-refactor", "write a failing test", "fix this bug with a regression test", "add tests for this feature", "integration tests", "property-based test", "my tests pass but the bug is still there", "should I mock this".
---

# Test-Driven Development (TDD)

Write the test first. Watch it fail. Write the minimal code to pass. Refactor while green.

**Core principle:** if you didn't watch the test fail, you don't know whether it tests the right thing.

**Violating the letter of the rules is violating the spirit of the rules.** Every test must protect a real use case, fail for the right reason before the change, and pass because the production code now does the right thing.

## When to use

**Always:** new features, bug fixes, refactoring, behavior changes.

**Exceptions — ask your human partner first:** throwaway prototypes, generated code, configuration files. Inside a task that has an explicit test plan, also see step 0 below.

Thinking "skip TDD just this once"? Stop. That is rationalization (see § Common rationalizations).

## The Iron Law

```
NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST
```

Wrote code before the test? Delete it. Start over. No exceptions:

- Don't keep it as "reference".
- Don't "adapt" it while writing tests.
- Don't look at it.
- Delete means delete (`git stash` is not deletion; `git checkout -- <file>` or removing the hunk is).

Implement fresh from the tests. Period.

Exploration is allowed — as a spike you then throw away. Pure refactors have no red: see step 4.

## The cycle at a glance

```
RED: write one failing test ──► VERIFY RED: fails, for the expected reason?
   ▲                              │ no (passes / errors / wrong reason) → fix the TEST, rerun
   │                              ▼ yes
   │                         GREEN: minimal code ──► VERIFY GREEN: this test + whole suite green, output pristine?
   │                                                   │ no → fix the CODE (not the test), rerun
   │                                                   ▼ yes
   └──── NEXT behavior ◄──── REFACTOR: clean up, rerun after each change, stay green
```

## Workflow

Work through the steps once per use case (behavior). Each step has a done-criterion.

### 0. Context and scope

1. **Pick the input mode** — spec with Given/When/Then, task file, test plan, or plain description. Read `reference/input-modes.md` when the input is a spec or task file, or when the project uses a test plan / autonomous run.
2. **Read the project's conventions first**: domain glossary and context docs if they exist (so test names use the domain's language), the testing section of the tech-stack or contributing docs (framework, commands), and any architecture decision records for the area you touch.
3. **Discover test patterns** next to the target code: list test files, read 2–3 relevant ones, mirror their layout, naming, assertion style, fixtures and helpers (`reference/input-modes.md` § Pattern discovery has commands per stack).
4. **Test plan gate.** If the task has an explicit test plan and this use case is not on it, don't write a test silently: verify through typecheck/build and existing tests, and say so. If the case clearly deserves a test, propose adding it to the plan first.

Done when: you know the test command, where the test goes, and which conventions it mirrors.

### 1. Define the use case

State it in four lines before any test code:

```text
Starting condition: a cart holding one item priced 10 and one priced 5
Action:             the user checks out with a valid card
Observable result:  the order is confirmed with total 15
What breaks if it regresses: the user is charged the wrong amount, or can't buy at all
```

Ground it in a requirement, real usage, or a reproduced bug — never in what the code happens to do. Not done until you can say concretely what breaks for the user if it regresses.

### 2. Check existing coverage

Read nearby tests and the implementation. Extend an existing test when it already exercises the scenario; add a new one only when it protects a distinct failure mode. Existing code has no tests? You are improving it — add tests for the existing behavior you touch.

Done when: you can name the test you will add or extend, and why it is not a duplicate.

### 3. RED — write one failing test

One minimal test showing what should happen. Choose the **smallest realistic boundary**: calculations directly, component interactions through the component, critical wiring through an integration or end-to-end test. Exercise the real production code responsible for the behavior — never a copy, a stub of it, or a private helper reached around the interface. When the shape of the boundary itself is in question (how deep the module is, where the seam belongs), consult the `improve-codebase-architecture` skill, if installed, for vocabulary — a reference, not a session.

<Good>

```typescript
test('retries failed operations 3 times', async () => {
  let attempts = 0;
  const operation = () => {
    attempts++;
    if (attempts < 3) throw new Error('fail');
    return 'success';
  };

  const result = await retryOperation(operation);

  expect(result).toBe('success');
  expect(attempts).toBe(3);
});
```
Clear name, tests real behavior, one thing.
</Good>

<Bad>

```typescript
test('retry works', async () => {
  const mock = jest.fn()
    .mockRejectedValueOnce(new Error())
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce('success');
  await retryOperation(mock);
  expect(mock).toHaveBeenCalledTimes(3);
});
```
Vague name, tests the mock, not the code.
</Bad>

**Requirements:** one behavior · clear name that describes the behavior · real code (mocks only at system boundaries, when unavoidable). Before writing the body, **name the production change that would make it fail** (`reference/writing-good-tests.md` § Gate functions). Several assertions are fine when together they prove one use case.

### 4. VERIFY RED — watch it fail (mandatory, never skip)

Run only this test:

```bash
npm test path/to/test.test.ts      # or: pytest path::test_name / cargo test name / go test -run Name ./pkg
```

Confirm:

- The test **fails** (an assertion), it does not **error**.
- The failure message is the expected one.
- It fails because the behavior is missing or broken — not a typo, missing import, bad fixture or wrong path.

```text
✗ Expected: 15  Received: 10              ← good red: behavior is broken
✗ TypeError: checkout is not a function   ← not red yet: fix the test and rerun
```

- **Test passes?** You are testing existing behavior, or the test is wrong. Fix the test.
- **Test errors?** Fix the error, rerun until it fails correctly.
- **Pure refactor?** There is no red: first establish passing coverage of the behavior, then change the implementation and keep it green.
- **Spec stubs** (`todo!()`, `pytest.fail`, `it.todo`) must compile/collect and fail; see `reference/input-modes.md`.

Done when: you have the failing output and can explain why it failed.

### 5. GREEN — minimal code

Write the simplest code that passes the test.

<Good>

```typescript
async function retryOperation<T>(fn: () => Promise<T>): Promise<T> {
  for (let i = 0; i < 3; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i === 2) throw e;
    }
  }
  throw new Error('unreachable');
}
```
Just enough to pass.
</Good>

<Bad>

```typescript
async function retryOperation<T>(
  fn: () => Promise<T>,
  options?: {
    maxRetries?: number;
    backoff?: 'linear' | 'exponential';
    onRetry?: (attempt: number) => void;
  }
): Promise<T> {
  // YAGNI
}
```
Over-engineered.
</Bad>

Don't add features, refactor other code, or "improve" beyond the test.

### 6. VERIFY GREEN — watch it pass (mandatory)

Rerun the test, then confirm:

- The test passes.
- Other tests still pass.
- Output is pristine (no errors, warnings, stray logs).

**Test fails?** Fix the code, not the test. **Other tests fail?** Fix now.

**"Other tests" means the project's suite, not just your file.** Before you call the change done, run the project's test command (bare `pytest`, `npm test`, `cargo test`, `go test ./...` — whatever the repo uses) even when your task named only one test file. A scope statement bounds the deliverable, not your verification. Any failure that run shows — including one you didn't cause — goes in your report by name; a red test you watched scroll past and didn't mention is a report falsified by omission.

Pacing: during the loop run the focused tests plus the relevant integration checks; run the full suite at least once at the end of the task (and before any completion claim — see the `verification-before-completion` skill), not necessarily after every keystroke.

### 7. REFACTOR — clean up

Only after green: remove duplication, improve names, extract helpers, align with surrounding conventions. Improve the tests too. Rerun after every change; stay green; don't add behavior.

### 8. Challenge each test's value

For every test you wrote or changed, ask:

- What plausible broken implementation would still pass it? (Run the mutation check in `reference/writing-good-tests.md`.)
- Does another test already catch the same failure?
- Would a harmless refactor break it?

Rewrite weak assertions; delete tests with no distinct protection. For substantial changes, have a second reviewer challenge the grouped findings against source evidence — a subagent, another model's CLI, or (without either) a fresh pass in a new session that rereads the tests cold.

### 9. Repeat, then report

Next failing test for the next behavior. When the task is done, state three things:

1. The behavior now protected.
2. Evidence of red and green — the failing output, then the passing run (focused and full suite).
3. Verification limits — what you could not run or observe, and why (e.g., coverage tool unavailable → targeted test evidence instead).

If the project wants coverage evidence, include it (`reference/input-modes.md` § Coverage and completion evidence).

## Good tests

| Quality | Good | Bad |
|---|---|---|
| **Minimal** | One thing. "and" in the name? Split it. | `test('validates email and domain and whitespace')` |
| **Clear** | Name describes behavior | `test('test1')` |
| **Shows intent** | Demonstrates the desired API | Obscures what the code should do |
| **Independent** | Expected value derived by hand from the use case | Expected value computed by the code under test |
| **Deterministic** | Controls time/data; waits for observable outcomes | Wall clock, `sleep(500)`, order-dependent |

When writing or changing **any** test, adding a mock, or adding a test-only helper, read `reference/writing-good-tests.md` — the rules that keep tests honest:

- Name the production change that would make the test fail — before writing it.
- Derive expected values independently; no mirror assertions, no change detectors.
- Assert on real behavior, never on mock behavior; mock only at system boundaries.
- Keep test-only code in test utilities, out of production classes.
- Understand a dependency's side effects before mocking it.
- Keep execution deterministic (control time and data, no sleeps, mind platform differences).

For full worked examples (use case → test, meaningful red, weak vs strong assertions, deterministic time) read `reference/worked-examples.md`. For property-based tests read `reference/input-modes.md` § Property-based tests.

## Common rationalizations

| Excuse | Reality |
|---|---|
| "Too simple to test" | Simple code breaks. The test takes 30 seconds. |
| "I'll test after" | Tests written after pass immediately — which proves nothing. They may test the wrong thing, test the implementation instead of the behavior, or miss the edge case you forgot. You never watched it fail, so you never proved it can catch the bug. |
| "Tests after achieve the same goals (spirit, not ritual)" | Tests-after answer "what does this do?"; tests-first answer "what should this do?" Tests written after are biased by the code you already wrote — you verify the cases you remembered, not the ones you would have discovered. Coverage without proof the tests work. |
| "Already manually tested" | Manual testing is ad hoc: no record of what you covered, no way to rerun it when the code changes, easy to forget cases under pressure. "Worked when I tried it" ≠ comprehensive. |
| "Deleting X hours is wasteful" | Sunk cost. The time is spent either way. The real choice: rewrite with TDD (high confidence) vs keep it and bolt tests on (low confidence, likely bugs). Keeping code you can't trust is the waste. |
| "Keep as reference, write tests first" | You'll adapt it. That's testing after. Delete means delete. |
| "Need to explore first" | Fine. Throw the exploration away, then start with TDD. |
| "Test hard = design unclear" | Listen to the test. Hard to test = hard to use. |
| "TDD will slow me down" | TDD is the pragmatic path: catches bugs before commit, prevents regressions, lets you refactor without fear. "Pragmatic" shortcuts mean debugging in production. |
| "Manual test is faster" | Manual doesn't prove edge cases. You'll retest every change. |
| "Existing code has no tests" | You're improving it. Add tests for the existing code you touch. |
| "I'll mock it just to be safe" | A mock you can't justify hides the behavior you meant to test. Mock only the slow/external boundary. |
| "The test passed on the first run, great" | A test that never failed hasn't proved anything. Break the code on purpose and watch it fail. |

## Red flags — STOP and start over

- Code before test; test after implementation; tests added "later".
- Test passes immediately; you can't explain why it failed.
- Rationalizing "just this once", "this is different because…".
- "I already manually tested it"; "tests after achieve the same purpose"; "it's about spirit, not ritual".
- "Keep as reference" or "adapt existing code"; "already spent X hours, deleting is wasteful".
- "TDD is dogmatic, I'm being pragmatic".
- Generated tests that pass without the implementation.
- Tests copied from another module/package without adapting to local patterns.
- Reporting done without red/green evidence (or coverage evidence the project requires).
- Adding a property-based testing library when a simple example test suffices.

**All of these mean: delete the code. Start over with TDD.**

## Example: bug fix

**Bug:** empty email accepted.

**RED**
```typescript
test('rejects empty email', async () => {
  const result = await submitForm({ email: '' });
  expect(result.error).toBe('Email required');
});
```

**Verify RED**
```bash
$ npm test
FAIL: expected 'Email required', got undefined
```

**GREEN**
```typescript
function submitForm(data: FormData) {
  if (!data.email?.trim()) {
    return { error: 'Email required' };
  }
  // ...
}
```

**Verify GREEN**
```bash
$ npm test
PASS
```

**REFACTOR** — extract validation for multiple fields if needed. Then ask step 8: would `submitForm` that rejects *every* email still pass? Add `accepts a valid email` if no other test covers it.

## When stuck

| Problem | Solution |
|---|---|
| Don't know how to test | Write the wished-for API. Write the assertion first. Ask your human partner. |
| Test too complicated | Design too complicated. Simplify the interface. |
| Must mock everything | Code too coupled. Use dependency injection (`reference/writing-good-tests.md` § Designing for mockability). |
| Test setup huge | Extract helpers. Still complex? Simplify the design. |
| Flaky test | Control time/randomness, wait for the observable outcome instead of sleeping. |

## Debugging integration

Bug found? Write a failing test reproducing it, follow the cycle; the test proves the fix and prevents regression. Never fix a bug without a test. For finding the root cause first, use the `systematic-debugging` skill.

## Autonomous runs

When nobody is there to confirm (a loop, a scheduled job, a subagent working a mission), the mission's objective and its acceptance criteria are the source of the use case and the boundary. If you need a boundary the plan never named, take the narrowest public interface that exposes the behavior and name it in the summary so review can challenge it. Red/green evidence and verification limits go in that summary too. Details in `reference/input-modes.md` § Autonomous runs.

## Verification checklist

Before marking work complete:

- [ ] Every new function/method has a test (or is trivial forwarding covered by its first consumer-visible result).
- [ ] Watched each test fail before implementing.
- [ ] Each test failed for the expected reason (behavior missing, not a typo).
- [ ] Wrote minimal code to pass each test.
- [ ] Focused tests and the project's full suite pass; any pre-existing failure is reported by name.
- [ ] Output pristine (no errors, warnings).
- [ ] Tests use real code (mocks only at system boundaries, never asserted on).
- [ ] Edge cases and errors covered; mutation check run.
- [ ] Report states behavior protected, red/green evidence, and verification limits.

Can't check all boxes? You skipped TDD. Start over.

## Final rule

```
Production code → a test exists and failed first
Otherwise       → not TDD
```

No exceptions without your human partner's permission.
