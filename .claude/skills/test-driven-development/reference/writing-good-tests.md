# Writing Good Tests

**Load this reference when:** writing or changing tests, adding mocks, or adding cleanup/helper methods for tests.

A test exists to catch a specific break. Two principles govern everything here:

```
1. Every test names the break it catches
2. Every test exercises the real thing
```

Strict TDD produces both naturally: a test written first and watched failing against real code has already proven it can fail, and only earns a mock when the real dependency proves slow or external.

## Principle 1: Name the break

Before writing the test body, answer: **what production change should make this test fail — and is that change a bug or a decision?** A test earns its place by catching a wrong branch, missing side effect, wrong argument, boundary case, or broken contract.

**Derive expectations independently.** Use literals and hand-checked fixtures; table-driven tests with literal `want` values are the preferred shape. An expectation computed by the code under test — or its helpers, or the same algorithm re-typed in the test — passes no matter what that code does:

```typescript
// BAD - mirror assertion: the same builder computes both sides, always true
const expected = buildSearchQuery({ tag: 'urgent' });
expect(buildSearchQuery({ tag: 'urgent' })).toBe(expected);

// BAD - expected value recomputed the way the code computes it
const total = items.reduce((sum, i) => sum + i.price, 0);
expect(calculateTotal(items)).toBe(total);

// GOOD - hand-derived literals from the use case
expect(buildSearchQuery({ tag: 'urgent' })).toBe('tag:"urgent"');
expect(calculateTotal([{ price: 10 }, { price: 5 }])).toBe(15);
```

**No change detectors.** If only intentional decisions can fail a test — a constant's value, exact message wording, private structure — it fires on redesign and sleeps through bugs. Test the behavior that depends on the decision: not `expect(MAX_RETRIES).toBe(5)` but "a failing call is retried 5 times and the 6th attempt never happens." Exception: **exactness where exactness is the contract** (prompt text that must be preserved verbatim, a wire format, a public error code) — then assert the exact value.

**Behavior, not text.** Asserting that a script, skill, or config contains an exact line proves only that the source is the source. Run scripts against controlled inputs and assert outputs, side effects, or exit codes. Documents that instruct agents are tested by the consuming agent's behavior (pressure-test them as the `skill-creator` skill describes, if installed); prose for humans earns no test at all.

**Your code, not the framework.** Test the contract your code makes at its boundaries — the route you register, the query you emit, the payload you produce. Upstream mechanics are their maintainers' tests to write (the classic: asserting your router invokes a registered handler — that is the framework's test, not yours). When upstream behavior genuinely surprised you, write one narrow characterization test naming the assumption. The same boundary applies inside your code: constructors, getters, constants, and trivial forwarding earn tests only when they validate, normalize, default, derive, enforce, or cause side effects — otherwise assert the first consumer-visible result that depends on them.

**Assert what the user can observe.** The submitted value, the visible result, the persisted state, or a meaningful interaction:

```typescript
// WEAK - asserts an internal call: survives a wrong total, breaks on a harmless refactor
expect(mockPayment.process).toHaveBeenCalledWith(cart.total);

// STRONG - asserts persisted, observable state through the interface
const saved = await getOrder(order.id);
expect(saved.total).toBe(15);
```

## Principle 2: Exercise the real thing

**The mock earns no assertions.** A mock assertion passes when the mock is present and fails when it is absent — it says nothing about the component. Assert the real component's behavior; if the mock is what you are checking, unmock it or delete the assertion.

```typescript
// GOOD - real behavior
expect(screen.getByRole('navigation')).toBeInTheDocument();

// BAD - mock existence
expect(screen.getByTestId('sidebar-mock')).toBeInTheDocument();
```

Your human partner's correction to remember: **"Are we testing the behavior of a mock?"**

**Mock at system boundaries only.**

| Mock | Don't mock |
|---|---|
| External APIs (payment, email, third-party services) | Your own classes and modules |
| Databases — sometimes; prefer a test database | Internal collaborators |
| Time and randomness | Anything you control |
| File system — sometimes; prefer a temp directory | |

**Mock at the right level.** Learn every side effect of the real method before replacing it; mock the slow or external operation and keep what the test depends on real. When unsure, run the test against the real implementation first and observe what actually needs to happen.

```typescript
// BAD - the mock swallows the config write that duplicate detection reads
vi.mock('ToolCatalog', () => ({
  discoverAndCacheTools: vi.fn().mockResolvedValue(undefined)
}));

// GOOD - mock only the slow server startup; the config write stays real
vi.mock('MCPServerManager');
```

**Make doubles specific.** When arguments, call counts, or ordering are part of the contract, assert them — a fake that accepts anything verifies nothing. Give each branch (success, error, malformed) its own fixture or spy, so the wrong branch cannot satisfy the expectation.

**Mirror real data completely.** Mock the complete structure as it exists in reality — all documented fields — not just the ones your test reads. Partial mocks fail silently when downstream code reads an omitted field: the test passes while integration breaks. Prefer recording one real response as a fixture.

**Production classes carry production methods only.** Cleanup that only tests need lives in test utilities, never as a `destroy()` on the production class. Ask: is this method called only from tests? Does this class own this resource's lifecycle? Wrong answers → test utility.

**Prefer real components over complex mocks.** When mock setup outgrows the test logic, mocks miss methods the real components have, or tests break when the mock changes, switch to an integration test with real components. Your human partner's question: **"Do we need to be using a mock here?"**

### Designing for mockability

At system boundaries, design interfaces that are easy to replace.

**1. Use dependency injection** — pass external dependencies in rather than creating them inside:

```typescript
// Easy to mock
function processPayment(order, paymentClient) {
  return paymentClient.charge(order.total);
}

// Hard to mock
function processPayment(order) {
  const client = new PaymentProviderClient(process.env.PAYMENT_KEY);
  return client.charge(order.total);
}
```

**2. Prefer SDK-style interfaces over generic fetchers** — one function per external operation instead of one generic function with conditional logic:

```typescript
// GOOD: each function is independently mockable
const api = {
  getUser: (id) => fetch(`/users/${id}`),
  getOrders: (userId) => fetch(`/users/${userId}/orders`),
  createOrder: (data) => fetch('/orders', { method: 'POST', body: data }),
};

// BAD: mocking requires conditional logic inside the mock
const api = {
  fetch: (endpoint, options) => fetch(endpoint, options),
};
```

The SDK shape means each mock returns one specific shape, there is no conditional logic in test setup, it is easy to see which endpoints a test exercises, and you get type safety per endpoint.

## Deterministic execution

- Control external data and time (fake clock, seeded randomness, fixed fixtures).
- Wait for observable outcomes instead of sleeping.
- Account for platform differences: path separators, line endings (`\r\n` on Windows), case-insensitive file systems, time zones and locale. Build paths with the language's path API; normalize line endings before comparing text output.

```typescript
// FLAKY: depends on the wall clock and an arbitrary sleep
await new Promise((r) => setTimeout(r, 500));
expect(screen.getByText("Expired")).toBeVisible();

// DETERMINISTIC: control time, wait for the observable outcome
vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
expect(await screen.findByText("Expired")).toBeVisible();
```

## Gate functions

```
BEFORE writing the test body:
  Name the production change that would make this test fail.

  Cannot name one            → redesign around an observable behavior
  "The source text changed"  → run the artifact and assert its effects
  Only intentional decisions → change detector; test the behavior
                               that depends on the decision

  Confirm the expected value is derived without the code under test.
  IF it reuses the code's logic or helpers:
    Replace it with a literal or hand-checked fixture
```

```
BEFORE adding a mock or test helper:
  Is this a system boundary (external API, DB, time, randomness, FS)?
    No → don't mock; use the real collaborator.
  List the real method's side effects; keep the ones the test
  depends on real — mock the slow/external level below them.

  Mock responses mirror the complete real structure.

  A method only tests call lives in test utilities, not production.

  About to assert on the mock itself?
    Unmock it or delete the assertion.
```

## Tests ship with the implementation

The TDD cycle — failing test, minimal implementation, refactor — is what "complete" means. Ship the tests the behavior needs and only those: trivial code and human prose earn none, and a test written to satisfy process costs maintenance forever.

## The mutation check

Before finishing, mentally (or with a mutation-testing tool, if the project has one) mutate the production code; at least one test should fail for each realistic mutation:

- Wrong constant or argument
- Wrong branch handler
- Missing state change or side effect
- Empty or default return
- Missing validation for zero, empty, nil, unauthorized, or malformed input

A mutation nothing catches marks the behavior as unprotected — or the test as tautological.

Worked example — challenging a weak test:

```typescript
test("formatPrice returns a string", () => {
  expect(typeof formatPrice(1999)).toBe("string");
});
```

- Plausible broken implementation that still passes: `() => ""` → weak.
- Rewrite against the use case: `expect(formatPrice(1999)).toBe("$19.99")`.
- If another test already asserts `"$19.99"`, delete this one — it adds no distinct protection.

## Quick reference

| When you... | Do |
|---|---|
| Write any test | Name the break it catches — a bug, not a decision |
| Build an expected value | Derive it by hand; never with the code under test |
| Test a script or document | Run it / pressure-test its consumer; never grep its text |
| Reach for a dependency test | Test your boundary contract, not their documented mechanics |
| Want to assert on a mocked element | Test the real component, or unmock it |
| Are about to mock a method | Is it a boundary? Learn its side effects; mock the slow/external level |
| Build a mock response | Mirror the real structure completely |
| Need cleanup only tests use | Put it in test utilities |
| Watch mock setup balloon | Switch to an integration test with real components |
| Need time or randomness | Control it; never sleep |
| Finish a test file | Run the mutation check and the three value questions |

## Warning signs

- Setup and assertion share the same object, guaranteeing equality
- The test can fail only through a panic, crash, or missing selector
- The test fails on every intentional change, never on accidental breakage
- Expected values are hidden behind loops, builders, or helpers
- The test greps source text, or asserts a removed symbol stays removed
- The test would still matter if only the framework remained
- The test exists for coverage, checking no side effect or outcome
- An assertion checks a `*-mock` test ID, or fails if you remove the mock
- A method is called only from test files
- Mock setup is more than half the test, or you can't explain why the mock is needed
- Mocking "just to be safe"
- Mocking your own modules or internal collaborators
- `sleep`/`setTimeout` used to wait for a result
