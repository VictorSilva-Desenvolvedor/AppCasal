---
name: error-handling
description: Patterns for robust error handling in TypeScript/JavaScript, Python and Go - typed errors and exception hierarchies, error wrapping with cause, the Result pattern, global API error handlers, React error boundaries, timeouts, retries with exponential backoff and jitter, circuit breakers, fallbacks, and user-facing error messages separated from developer detail. Use when designing error types for a module or service, adding retry logic or a circuit breaker around an unreliable dependency, reviewing endpoints or a PR for missing or swallowed errors, writing user-facing failure messages, or debugging cascading failures and silent error swallowing. Triggers - "error handling", "exception hierarchy", "custom error class", "try/catch", "swallowed error", "retry with backoff", "circuit breaker", "error boundary", "unhandled rejection", "error message for users", "errors.Is", "cascading failure".
license: MIT
---

# Error Handling

Make every failure visible to the right audience: structured and complete for
developers and logs, short and actionable for users, and bounded for the
system (no hung calls, no retry storms).

## When to use

- Designing error types or exception hierarchies for a new module or service.
- Adding retry logic or circuit breakers for unreliable external dependencies.
- Reviewing API endpoints (or any PR) for missing error handling.
- Implementing user-facing error messages and feedback.
- Debugging cascading failures or silent error swallowing.

## Core principles

1. **Fail fast and loudly.** Surface errors at the boundary where they occur; don't bury them. Validate input at the edge and stop there.
2. **Typed errors over string messages.** Errors are first-class values with structure: a stable `code`, a message, optional details, and the original `cause`.
3. **User messages ≠ developer messages.** Show friendly text to users; log full context (stack, cause chain, request id, inputs that are safe to log) server-side.
4. **Never swallow errors silently.** Every `catch` must handle (recover with a defined behaviour), re-throw (wrapped with context), or log *and* convert into a defined outcome. An empty catch is a bug.
5. **Errors are part of your API contract.** Document every error code a client may receive; changing one is a breaking change.
6. **Bound every external call.** Timeout always; retry only transient failures; stop calling a dependency that is down.

## Workflow

1. **Classify the failures** of the code in front of you. *Done:* each failure is labelled
   *expected* (not found, validation, conflict, rate limited: the caller branches on it),
   *transient* (timeout, 503, connection reset: worth retrying), or
   *bug/unknown* (null dereference, invariant broken: log, fail, fix the code).
2. **Define the error types.** A base error with `code` (and optionally an
   HTTP status, or a code → status table at the edge), and one subclass or
   sentinel per expected failure the caller handles differently. *Done:* no
   caller compares error message strings.
3. **Choose throw or Result per boundary.** Result (or Go's `error` return)
   for expected outcomes the caller must handle; exceptions for bugs and
   infrastructure. *Done:* one style per failure, written down in the module.
4. **Wrap at each layer.** Add the context that layer knows (`querying user
   abc`), keep the cause (`{ cause }`, `raise ... from e`, `%w`). *Done:* the
   final log line shows the whole chain.
5. **Handle once, at the edge.** One global handler per entry point (HTTP
   handler, queue consumer, CLI main, UI boundary) maps codes to responses,
   logs unknown errors with a request id, and returns a generic message for
   them. *Done:* no stack trace or driver message can reach a client.
6. **Add resilience to external calls.** Timeout → retry (transient only) →
   circuit breaker → fallback. *Done:* every network call has a deadline and
   a documented failure behaviour.
7. **Write the user-facing messages.** Map codes to plain-language messages
   that say what happened and what to do next. *Done:* every code a user can
   see has a message; unknown codes fall back to a generic one.
8. **Test the failure paths.** One test per expected error (right code,
   right status, nothing leaked), one for an unknown error (generic message,
   logged), and one for retry/breaker behaviour with a fake clock or stub.

## Language references

| Read | When |
|---|---|
| [reference/typescript.md](reference/typescript.md) | TypeScript/JavaScript: `AppError` hierarchy, `cause`, Result type, Next.js/Express error handler, React error boundary (and what it misses), Node process-level handlers |
| [reference/python-and-go.md](reference/python-and-go.md) | Python exception hierarchy, chaining, FastAPI/DRF/Flask global handlers; Go sentinel errors, `%w` wrapping, `errors.Is`/`errors.As`, handler mapping |
| [reference/resilience.md](reference/resilience.md) | timeouts, retry with backoff and jitter, turning HTTP status into errors, circuit breaker implementation, fallbacks, bulkheads, debugging cascading failures |

For the wire format of API errors (status codes, RFC 9457 Problem Details,
error code catalog, retry headers), use the `api-design` skill. This skill
covers the code that produces those responses.

## Good × bad

```typescript
// BAD: swallowed, untyped, cause lost, internal detail sent to the user
try {
  await chargeCard(order)
} catch (e) {
  console.log(e)
  return res.status(500).json({ message: e.message })
}

// GOOD: expected failure handled, unknown failure wrapped, logged once, generic to the user
try {
  await chargeCard(order)
} catch (e) {
  if (e instanceof CardDeclinedError) {
    return res.status(402).json({ error: { code: 'CARD_DECLINED', message: getUserMessage('CARD_DECLINED') } })
  }
  throw new AppError('Charging card failed', 'PAYMENT_FAILED', 502, undefined, { cause: e })
  // the global handler logs it with the request id and returns the generic message
}
```

## User-facing error messages

Map error codes to human-readable messages. Keep technical details out of
user-visible text.

```typescript
const USER_ERROR_MESSAGES: Record<string, string> = {
  NOT_FOUND: 'The requested item could not be found.',
  UNAUTHORIZED: 'Please sign in to continue.',
  FORBIDDEN: "You don't have permission to do that.",
  VALIDATION_ERROR: 'Please check your input and try again.',
  RATE_LIMITED: 'Too many requests. Please wait a moment and try again.',
  INTERNAL_ERROR: 'Something went wrong on our end. Please try again later.',
}

export function getUserMessage(code: string): string {
  return USER_ERROR_MESSAGES[code] ?? USER_ERROR_MESSAGES.INTERNAL_ERROR
}
```

A good message says what happened, whether it is the user's to fix, and what
to do next ("Your card was declined. Try another card or contact your bank.").
For validation, show the message next to the field, not only in a banner. For
unknown errors, show the request id so support can find the log line.
Messages are UI text: route them through your i18n layer (the `i18n` skill).

## Review checklist

Before merging any code that touches error handling:

- [ ] Every `catch` block handles, re-throws, or logs and converts: no silent swallowing.
- [ ] API errors follow the project's one standard format (`{ error: { code, message } }` or Problem Details).
- [ ] User-facing messages contain no stack traces or internal details.
- [ ] Full error context (cause chain, request id) is logged server-side, once.
- [ ] Custom error classes extend a base `AppError` (or equivalent) with a `code` field; nobody branches on message text.
- [ ] Async functions surface errors to callers: no fire-and-forget without a `.catch` or a queue.
- [ ] Every network call has a timeout.
- [ ] Retry logic only retries retriable errors (not 4xx client errors other than 429), is capped, and lives at one layer.
- [ ] Non-idempotent operations are retried only with an idempotency key.
- [ ] Unreliable dependencies have a circuit breaker or an explicit decision not to.
- [ ] React components (per feature area and at the root) are wrapped in an `ErrorBoundary` for rendering errors; event-handler and async errors are handled separately.
- [ ] Each expected error and one unknown error have a test.

## Red flags

| Thought | Reality |
|---|---|
| "I'll log it and move on." | Logged-and-continued usually means the next line runs on bad state. Decide the outcome. |
| "`catch (e) {}` — it never fails anyway." | Then the catch is unnecessary; if it can fail, you just hid it. |
| "Retry everything three times, it's safer." | Retrying 4xx wastes calls; retrying a POST double-charges; retrying at every layer multiplies load. |
| "Return `e.message` so the user knows what went wrong." | Driver and library messages leak schema, paths and secrets. Map to a code. |
| "Check `if (err.message.includes('not found'))`." | Message text changes with library versions and locale. Use types or codes. |
| "The error boundary covers the whole app." | It does not catch event handlers or async errors. |
| "No timeout — the dependency is fast." | It is fast until it isn't; then every caller hangs with it. |

## Verify the skill worked

- `grep` for empty catches: `rg -n "catch\s*(\([^)]*\))?\s*\{\s*\}"` (TypeScript/JS), `rg -n "except.*:\s*pass"` (Python), `rg -n "_ = err|if err != nil \{\s*\}"` (Go) returns nothing unjustified.
- Tests for each expected error assert code and status, and that the body has no stack trace.
- Killing or stubbing the dependency to fail shows: bounded latency (timeout), capped retries, breaker opens, user sees a defined message, and the log has one entry with the cause chain.
