# Resilience: Timeouts, Retries, Circuit Breakers

Read this when calling an unreliable dependency (HTTP API, database, queue,
third-party SDK) or when debugging cascading failures.

Order of defenses, outermost first: **timeout** (never wait forever) →
**retry** (only transient, only idempotent) → **circuit breaker** (stop calling
something that is down) → **fallback** (degraded answer, or a clear error).

## Timeouts

Every network call gets a deadline. Without one, a slow dependency holds a
connection, a thread and the caller's request until something else gives up.

```typescript
const res = await fetch(url, { signal: AbortSignal.timeout(5_000) })
```

```python
httpx.get(url, timeout=5.0)        # requests: requests.get(url, timeout=(3.05, 10))
```

```go
ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
defer cancel()
```

Pass the caller's deadline down (Go `context`, an `AbortSignal`) so work stops
when the user has already gone.

## Retry with exponential backoff and jitter

```typescript
interface RetryOptions {
  maxAttempts?: number
  baseDelayMs?: number
  maxDelayMs?: number
  retryIf?: (error: unknown) => boolean
  retryAfterMs?: (error: unknown) => number | undefined
}

async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const {
    maxAttempts = 3,
    baseDelayMs = 500,
    maxDelayMs = 10_000,
    retryIf = () => true,
    retryAfterMs = () => undefined,
  } = options

  let lastError: unknown

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      if (attempt === maxAttempts || !retryIf(error)) throw error

      // Full jitter: a random delay up to the exponential cap spreads retries out.
      const cap = Math.min(baseDelayMs * 2 ** (attempt - 1), maxDelayMs)
      const delay = retryAfterMs(error) ?? Math.random() * cap
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }

  throw lastError
}
```

`fetch` only rejects on network failure; a 404 or 503 resolves normally. Turn
HTTP status into errors **before** deciding what to retry, or the retry policy
never sees them:

```typescript
class HttpError extends AppError {
  constructor(status: number, public readonly retryAfterMs?: number) {
    super(`HTTP ${status}`, 'UPSTREAM_HTTP', status)
  }
}

async function getJson(url: string) {
  const r = await fetch(url, { signal: AbortSignal.timeout(5_000) })
  if (!r.ok) {
    const ra = Number(r.headers.get('retry-after'))
    throw new HttpError(r.status, Number.isFinite(ra) && ra > 0 ? ra * 1000 : undefined)
  }
  return r.json()
}

// Usage: retry network errors, 5xx and 429; never other 4xx
const data = await withRetry(() => getJson('/api/data'), {
  maxAttempts: 3,
  retryIf: (e) =>
    !(e instanceof AppError) ||              // network/abort errors
    e.statusCode >= 500 || e.statusCode === 429,
  retryAfterMs: (e) => (e instanceof HttpError ? e.retryAfterMs : undefined),
})
```

Retry rules:

- Retry only transient failures: network errors, timeouts, 502/503/504, 429 (honouring `Retry-After`), and 500 only for idempotent calls.
- Never retry other 4xx: the same request will fail the same way.
- Retry a non-idempotent call (POST that charges, sends, creates) only with an idempotency key the server deduplicates on.
- Cap attempts (3 is typical) and total time; retry at one layer only. Three layers each retrying 3 times turn one failure into 27 calls.
- Log each retry at debug and the final failure at error, with the attempt count.

Python: `tenacity` (`@retry(stop=stop_after_attempt(3), wait=wait_random_exponential(max=10), retry=retry_if_exception(is_transient))`).
Go: a small loop with `time.Sleep(rand.N(cap))` and `ctx.Done()` checked
between attempts, or `cenkalti/backoff`.

## Circuit breaker

When a dependency is down, retries make it worse: every caller keeps hammering
it and keeps waiting for timeouts. A circuit breaker fails fast instead.

States: **closed** (calls pass; count failures) → after N consecutive failures
→ **open** (calls fail immediately for a cool-down) → after the cool-down →
**half-open** (let one trial call through; success closes, failure reopens).

```typescript
type State = 'closed' | 'open' | 'half-open'

export class CircuitOpenError extends AppError {
  constructor(name: string) {
    super(`Circuit open: ${name}`, 'DEPENDENCY_UNAVAILABLE', 503)
  }
}

export class CircuitBreaker {
  private state: State = 'closed'
  private failures = 0
  private openedAt = 0
  private trialInFlight = false

  constructor(
    private readonly name: string,
    private readonly failureThreshold = 5,
    private readonly coolDownMs = 30_000,
    private readonly now: () => number = Date.now,
  ) {}

  async call<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'open') {
      if (this.now() - this.openedAt < this.coolDownMs) throw new CircuitOpenError(this.name)
      this.state = 'half-open'
    }
    if (this.state === 'half-open') {
      if (this.trialInFlight) throw new CircuitOpenError(this.name) // one trial at a time
      this.trialInFlight = true
    }
    try {
      const result = await fn()
      this.failures = 0
      this.state = 'closed'
      return result
    } catch (error) {
      this.failures++
      if (this.state === 'half-open' || this.failures >= this.failureThreshold) {
        this.state = 'open'
        this.openedAt = this.now()
      }
      throw error
    } finally {
      if (this.trialInFlight && this.state !== 'half-open') this.trialInFlight = false
    }
  }
}

// Usage: breaker outside, retry inside, so an open circuit skips the retries too
const payments = new CircuitBreaker('payments')
const charge = () => payments.call(() => withRetry(() => getJson(paymentsUrl)))
```

Count only failures that mean "the dependency is unhealthy" (timeouts, 5xx,
connection refused), not 4xx caused by bad input. Keep one breaker per
dependency (per host), not per call site. Expose the state as a metric and
alert on "open". Libraries: `opossum` (Node), `pybreaker` (Python),
`sony/gobreaker` (Go), Resilience4j (JVM), Polly (.NET). In a service mesh
(Envoy, Istio, Linkerd) outlier detection does this at the network layer.

## Fallbacks and bulkheads

- **Fallback:** a cached or default answer when degrading is acceptable (recommendations, avatars), or a clear, specific error when it is not (payments). Never a silent wrong answer.
- **Bulkhead:** limit concurrent calls per dependency (a semaphore or separate pool) so one slow dependency cannot exhaust every worker.
- **Fire-and-forget** work (emails, analytics) still needs an owner: a queue with retries and a dead-letter destination, or at least `.catch(logError)`. An unawaited promise that rejects is a silent failure, and in Node it can crash the process.

## Debugging cascading failures

Signs: latency rises everywhere at once; thread/connection pools exhausted;
one dependency's error rate leads the others.

1. Find the first dependency to degrade (traces, per-dependency latency metrics).
2. Check for missing timeouts on calls to it (the usual cause).
3. Count retries per original request (retry storms multiply load).
4. Add or tune the breaker and bulkhead for that dependency; verify with a fault-injection test (stop the dependency, confirm callers fail fast and recover after it returns).
