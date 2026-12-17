# TypeScript / JavaScript

Read this when writing error types, a Result type, an API error handler or a
React error boundary in TypeScript or JavaScript.

## Typed error classes

```typescript
// Define an error hierarchy for your domain
export class AppError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 500,
    public readonly details?: unknown,
    options?: { cause?: unknown }, // ES2022: keeps the original error attached
  ) {
    super(message, options)
    this.name = new.target.name
    // Maintain correct prototype chain in transpiled ES5 JavaScript.
    // Required for `instanceof` checks (e.g., `error instanceof NotFoundError`)
    // to work correctly when extending the built-in Error class.
    Object.setPrototypeOf(this, new.target.prototype)
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id: string) {
    super(`${resource} not found: ${id}`, 'NOT_FOUND', 404)
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details: { field: string; message: string }[]) {
    super(message, 'VALIDATION_ERROR', 422, details)
  }
}

export class UnauthorizedError extends AppError {
  constructor(reason = 'Authentication required') {
    super(reason, 'UNAUTHORIZED', 401)
  }
}

export class ForbiddenError extends AppError {
  constructor(reason = 'Access denied') {
    super(reason, 'FORBIDDEN', 403)
  }
}

export class RateLimitError extends AppError {
  constructor(public readonly retryAfterMs: number) {
    super('Rate limit exceeded', 'RATE_LIMITED', 429)
  }
}
```

Notes:

- `this.name = new.target.name` survives minification better than
  `this.constructor.name` only when class names are kept; if your bundler
  mangles names, set `name` explicitly in each subclass (`override name = 'NotFoundError'`).
- `statusCode` on a domain error couples the domain to HTTP. Acceptable in a
  small service; in a layered codebase keep `code` in the domain and map code →
  status in the HTTP adapter (one table, see `handleApiError` below).
- Wrap, don't replace: `throw new AppError('Database error', 'DB_ERROR', 500, undefined, { cause: e })`.
  Loggers that understand `cause` (pino, Node's `util.inspect`) print the whole chain.

## Result pattern (no-throw style)

For operations where failure is expected and common (parsing, external calls):

```typescript
type Result<T, E = AppError> =
  | { ok: true; value: T }
  | { ok: false; error: E }

function ok<T>(value: T): Result<T, never> {
  return { ok: true, value }
}

function err<E>(error: E): Result<never, E> {
  return { ok: false, error }
}

// Usage
async function fetchUser(id: string): Promise<Result<User>> {
  try {
    const user = await db.users.findUnique({ where: { id } })
    if (!user) return err(new NotFoundError('User', id))
    return ok(user)
  } catch (e) {
    // Keep the cause: the original driver error is what you debug with.
    return err(new AppError('Database error', 'DB_ERROR', 500, undefined, { cause: e }))
  }
}

const result = await fetchUser('abc-123')
if (!result.ok) {
  // TypeScript knows result.error here
  logger.error('Failed to fetch user', { error: result.error })
  return
}
// TypeScript knows result.value here
console.log(result.value.email)
```

Choose per boundary, not per mood: Result for expected, recoverable outcomes
the caller must branch on (not found, parse failure, business rule rejected);
exceptions for bugs and infrastructure failures the caller cannot fix.
Mixing both for the same failure in one module is the anti-pattern.

## API error handler (Next.js; same shape in Express middleware)

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

function handleApiError(error: unknown, requestId: string): NextResponse {
  // Known application error
  if (error instanceof AppError) {
    const headers: Record<string, string> = {}
    if (error instanceof RateLimitError) {
      headers['Retry-After'] = String(Math.ceil(error.retryAfterMs / 1000))
    }
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
          request_id: requestId,
        },
      },
      { status: error.statusCode, headers },
    )
  }

  // Zod validation error
  if (error instanceof z.ZodError) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          details: error.issues.map(i => ({
            field: i.path.join('.'),
            message: i.message,
          })),
          request_id: requestId,
        },
      },
      { status: 422 },
    )
  }

  // Unexpected error: log details, return generic message
  logger.error('Unexpected error', { err: error, requestId })
  return NextResponse.json(
    { error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred', request_id: requestId } },
    { status: 500 },
  )
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get('x-request-id') ?? crypto.randomUUID()
  try {
    // ... handler logic
  } catch (error) {
    return handleApiError(error, requestId)
  }
}
```

The envelope above is `{ error: { code, message, details } }`. For a new public
API, the `api-design` skill recommends RFC 9457 Problem Details
(`application/problem+json`); the handler structure is identical, only the
body changes. Whichever you use, use one.

Express: register the same logic as the last middleware,
`app.use((err, req, res, next) => { ... })` (four arguments, or Express will
not treat it as an error handler). Express 4 does not catch rejected promises
from async handlers; wrap them or use Express 5.

## React error boundary

```typescript
import { Component, ErrorInfo, ReactNode } from 'react'

interface Props {
  fallback: ReactNode | ((reset: () => void) => ReactNode)
  onError?: (error: Error, info: ErrorInfo) => void
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    this.props.onError?.(error, info) // send to your error tracker here
    console.error('Unhandled React error:', error, info)
  }

  reset = () => this.setState({ hasError: false, error: null })

  render() {
    if (this.state.hasError) {
      const { fallback } = this.props
      return typeof fallback === 'function' ? fallback(this.reset) : fallback
    }
    return this.props.children
  }
}

// Usage
<ErrorBoundary fallback={(reset) => (
  <p>Something went wrong. <button onClick={reset}>Try again</button></p>
)}>
  <MyComponent />
</ErrorBoundary>
```

What a boundary does **not** catch: errors in event handlers, in async code
(`setTimeout`, promises), in server-side rendering, and in the boundary itself.
Handle those with `try/catch` in the handler, or by setting state that throws
during render. Place boundaries per feature area (a broken widget should not
blank the page) plus one at the root. Frameworks provide their own
(`error.tsx` in the Next.js App Router, `errorElement` in React Router); use
them where they exist.

## Process-level safety nets (Node.js)

```typescript
process.on('unhandledRejection', (reason) => {
  logger.fatal('Unhandled rejection', { reason })
  process.exitCode = 1
})
process.on('uncaughtException', (err) => {
  logger.fatal('Uncaught exception', { err })
  process.exit(1) // state is unknown; let the supervisor restart the process
})
```

These are last-resort logging, not handling. A process that caught an unknown
exception should exit and be restarted (systemd, Kubernetes, PM2).
