---
name: typescript-patterns
description: Write, review and refactor strict, type-safe TypeScript and JavaScript - strict tsconfig baselines, unknown over any, explicit public types, interfaces vs type aliases, discriminated unions with exhaustive checks, branded types, generics and constraints, conditional, mapped and template literal types, custom utility types, type guards and assertion functions, runtime validation at the boundary (Zod), Result types, async concurrency and cancellation, module boundaries, project references and build speed, declaration files, type-level tests, satisfies, and tRPC end-to-end type safety. Use when writing or reviewing .ts/.tsx code, removing any, tightening types, designing generics or module boundaries, setting up or upgrading tsconfig, debugging cascading type errors, or wiring monorepo/full-stack type safety. Triggers - "TypeScript", "generics", "type safety", "conditional types", "mapped types", "type guard", "discriminated union", "branded type", "tsconfig", "strict mode", "tRPC", "remove any", "type error".
license: MIT
---

# TypeScript Patterns

Push the type system to do real work instead of fighting it: the compiler is most useful
when it can prove your program's shape. This skill is both the **how** (patterns) and
the **when** (decision rules below).

## When to use

- Writing new TypeScript or JavaScript code, or reviewing a PR touching `.ts`/`.tsx`.
- Refactoring to remove `any`, tighten types, or add strictness.
- Designing types, generics or module boundaries for a feature; type-first API design.
- Setting up a project or upgrading `tsconfig.json`; monorepo project references.
- Debugging type errors that cascade through a codebase (usually a design problem, not an
  annotation problem).
- Full-stack type safety between a TS server and client (tRPC).

| Neighbour need | Use instead / as well |
|---|---|
| React components, hooks, rendering performance | `react-patterns` |
| HTTP contract, OpenAPI, versioning | `api-design` |
| Domain/use-case boundaries and ports | `hexagonal-architecture` |
| Test strategy and red-green loop | `test-driven-development` |

## Workflow

1. **Analyze the type architecture** - read `tsconfig*.json`, run `npx tsc --noEmit`, note
   type coverage and build time. *Done:* you know the current error count and which strict
   flags are off.
2. **Design type-first** - write the public types (inputs, outputs, states, IDs) before the
   implementation: discriminated unions for states, brands for IDs that must not mix,
   generics where the caller decides the type. *Done:* the signatures compile and read as
   the spec.
3. **Implement with type safety** - guards, exhaustive switches, validation at the edge.
   Run `npx tsc --noEmit` before moving on. *Done:* zero new errors, no new `any`/`as`
   without a comment justifying it.
4. **Optimize the build** - project references, `incremental`, tree shaking, declaration
   output for libraries. Re-run `npx tsc --noEmit`. *Done:* zero errors; build time not worse.
5. **Test the types** - type-level tests for the public API (`expectTypeOf`), type
   coverage (e.g. `npx type-coverage --at-least 95`), explicit return types on every
   export. Iterate 3-4 until all pass. *Done:* the checks in "Verify" pass.

## Core rules

1. **Strict mode is the baseline.** `strict: true` is not optional; a codebase that cannot
   compile under strict has a migration task, not an excuse. Never disable
   `strictNullChecks`.
2. **`any` is a bug, not a tool.** Use `unknown` and narrow it. When a loosening is truly
   needed, make it explicit with a comment (`// eslint-disable-next-line ... reason`).
3. **Public APIs get explicit types; locals get inference.** Exported functions declare
   parameter and return types; local variables are inferred.
4. **Validate at the boundary, trust inside.** Parse untrusted data (API bodies, messages,
   files, env) once with a schema; carry the refined type through the domain.
5. **`as` only after a check you actually performed**, and inside the module that did it.
6. **Discriminated unions are the default state machine**, with an exhaustive `never` check.
7. **String-literal unions or `as const` objects over `enum`** (no runtime artifact, no
   reverse-mapping footguns). Keep `enum` only for interop that requires it.
8. **`satisfies`** to validate a value against a shape without widening its literals.
9. **Separate type-only imports** (`import type`) - enforced by `verbatimModuleSyntax`.
10. **Libraries emit declaration files** (`declaration`, `declarationMap`).
11. **Optimize for inference**: design generics so callers rarely write type arguments.
12. **Do not ignore compiler performance warnings** ("type instantiation is excessively
    deep", slow `tsc`): simplify the type, do not suppress it.

Brands are for IDs and units that are genuinely confusable (`UserId` vs `OrderId`,
cents vs dollars) - not for every string.

## Strict tsconfig baseline

```jsonc
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",            // "ESNext" + "moduleResolution": "bundler" for Vite/esbuild apps
    "moduleResolution": "NodeNext",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noPropertyAccessFromIndexSignature": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "forceConsistentCasingInFileNames": true,
    "verbatimModuleSyntax": true,    // implies the isolatedModules safety for type imports
    "isolatedModules": true,
    "declaration": true,             // libraries; drop for apps that use noEmit
    "declarationMap": true,
    "incremental": true,
    "skipLibCheck": true             // see note
  }
}
```

`skipLibCheck`: the sources disagree (`false` in one, `true` in the other). Use `true` for
day-to-day speed; for a **published library**, run one CI job with `skipLibCheck: false` so
broken `.d.ts` output or conflicting `@types` are caught before consumers see them.

`noUncheckedIndexedAccess` makes indexed access possibly `undefined`. If it is noisy, lift
the element and check it - do not remove the flag:

```typescript
const [first] = items
if (first === undefined) {
  throw new Error("expected at least one item")
}
```

Read `reference/configuration.md` for every flag, project references, module-resolution
strategies, path mapping, framework configs (React+Vite, Node, Next), `.d.ts` authoring,
the Compiler API and `--extendedDiagnostics` / `--generateTrace`.

## Key patterns (short form)

### unknown + narrowing at the edge

```typescript
// Bad: any disables checking on the public API
export function parseConfig(raw: any): Config {
  return raw.config ?? {}
}

interface Config { timeout: number; retries: number }
const DEFAULT_CONFIG: Config = { timeout: 30_000, retries: 3 }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function toPositiveInt(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new TypeError(`Expected ${field} to be a positive integer`)
  }
  return value
}

// Good: every consumed field validated, defaults declared up front
export function parseConfig(raw: unknown): Config {
  if (!isRecord(raw)) return { ...DEFAULT_CONFIG }
  return {
    timeout: raw['timeout'] === undefined ? DEFAULT_CONFIG.timeout : toPositiveInt(raw['timeout'], 'timeout'),
    retries: raw['retries'] === undefined ? DEFAULT_CONFIG.retries : toPositiveInt(raw['retries'], 'retries'),
  }
}
```

With a schema library the schema is both the runtime check and the type:

```typescript
import { z } from 'zod'
const userInputSchema = z.object({ email: z.string().email(), age: z.number().int().min(0).max(150) })
export type UserInput = z.infer<typeof userInputSchema>
const input: UserInput = userInputSchema.parse(rawBody)   // once, at the edge
```

Pick one validation model (schema-first like Zod, or type-first validators) and use it
consistently.

### Explicit public contract

```typescript
// Bad
export function formatUser(user) { return `${user.firstName} ${user.lastName}` }
// Good
interface User { firstName: string; lastName: string }
export function formatUser(user: User): string { return `${user.firstName} ${user.lastName}` }
```

### Interfaces vs type aliases

`interface` for object shapes that may be extended or implemented; `type` for unions,
intersections, tuples, mapped and utility types.

```typescript
interface User { id: string; email: string }
type UserRole = 'admin' | 'member'
type AdminUser = User & { role: 'admin' }
```

### Discriminated union + exhaustive check

```typescript
type RequestState =
  | { status: 'loading' }
  | { status: 'success'; data: string[] }
  | { status: 'error'; error: Error }

function isSuccess(s: RequestState): s is Extract<RequestState, { status: 'success' }> {
  return s.status === 'success'
}

function assertNever(value: never): never {
  throw new Error(`Unhandled member: ${JSON.stringify(value)}`)
}

function render(s: RequestState): string {
  switch (s.status) {
    case 'loading': return 'Loading...'
    case 'success': return s.data.join(', ')
    case 'error':   return s.error.message
    default:        return assertNever(s)   // new member => compile error
  }
}
```

A second example with richer states (`draft` / `submitted` / `paid`) and the guard catalogue
are in `reference/type-guards.md`.

### Branded types

Two equivalent encodings; prefer the `unique symbol` one for public types (the brand key
cannot collide or be forged by an object literal):

```typescript
// Simple, readable
type Brand<T, B extends string> = T & { readonly __brand: B }
type UserId  = Brand<string, 'UserId'>
type OrderId = Brand<number, 'OrderId'>
function getOrder(userId: UserId, orderId: OrderId) { /* ... */ }   // ids cannot be swapped

// Stronger: unique symbol key + validating constructor
declare const brand: unique symbol
export type CustomerId = string & { [brand]: 'CustomerId' }
export function ensureCustomerId(value: string): CustomerId {
  if (!/^cus_[a-z0-9]+$/.test(value)) throw new TypeError(`Invalid customer id: ${value}`)
  return value as CustomerId
}
```

Bad: `const toUserId = (id: string): UserId => id as UserId` exported everywhere - a cast
with no validation is a brand in name only. Keep the cast helper next to the check that
justifies it, inside one boundary module.

### Generics, options objects, readonly

```typescript
// Bad: caller must cast
export function getCached(key: string): unknown { return cache.get(key) }
// Good: caller's type flows through
export function getCached<T>(key: string, parse: (raw: string) => T): T | undefined {
  const raw = cache.get(key)
  return raw === undefined ? undefined : parse(raw)
}

interface FetchOptions { timeoutMs?: number; retries?: number; signal?: AbortSignal }
export async function fetchWithRetry(url: string, options: FetchOptions = {}): Promise<Response> { /* ... */ }

export function totalAmount(items: readonly LineItem[]): number {
  return items.reduce((sum, item) => sum + item.amountCents, 0)
}
```

Constrain generics (`T extends SomeShape`) whenever a shape assumption exists. More than a
couple of knobs => one options object. `readonly` on parameters the function does not
mutate; `Object.freeze` only at hot application boundaries.

### Type predicates and assertion functions

```typescript
function isConfig(value: unknown): value is Config {
  if (typeof value !== 'object' || value === null) return false
  if (!('timeout' in value) || !('retries' in value)) return false
  const { timeout, retries } = value
  return typeof timeout === 'number' && Number.isInteger(timeout) && timeout > 0 &&
         typeof retries === 'number' && Number.isInteger(retries) && retries > 0
}

function assertIsStringArray(value: unknown): asserts value is string[] {
  if (!Array.isArray(value)) throw new TypeError('Expected an array of strings')
  // for..of visits sparse positions as undefined instead of skipping them
  for (const item of value) {
    if (typeof item !== 'string') throw new TypeError('Expected an array of strings')
  }
}
```

### satisfies and type-level tests

```typescript
const statusByAction = {
  new: 'open', reopen: 'open', close: 'closed',
} as const satisfies Record<Action, Status>

import { expectTypeOf } from 'vitest'
expectTypeOf<Result<User, ValidationIssue[]>>().toEqualTypeOf<
  | { ok: true; value: User } | { ok: false; error: ValidationIssue[] }
>()
```

## Where the detail lives

| Topic | Read | When |
|---|---|---|
| Generics constraints, conditional (distributive vs not), mapped, template literal, recursive types, HKT simulation, variance, type-level programming | `reference/advanced-types.md` | designing reusable type machinery |
| Type predicates, discriminated unions, built-in guards, assertion functions, control-flow analysis, brands, advanced narrowing | `reference/type-guards.md` | narrowing, state machines, validation |
| Built-in and custom utility types (DeepReadonly, RequireExactlyOne, tuple/string/function utilities) | `reference/utility-types.md` | transforming types |
| tsconfig, strict flags, project references, module resolution, paths, incremental, `.d.ts`, framework configs, Compiler API, diagnostics | `reference/configuration.md` | setting up or speeding up a project |
| Builder, factory, repository, type-safe API client, state machine, decorators, Result/Either, singleton | `reference/patterns.md` | implementing a design pattern with strong types |
| Errors (boundary/edge, Result, `cause`), async (allSettled, bounded concurrency, timeouts/AbortSignal), null discipline, module boundaries, dependencies, build speed, performance, type tests | `reference/runtime-patterns.md` | runtime behaviour, not just types |
| tRPC router/client, input validation, type-only router import | `reference/trpc.md` | full-stack TS type safety |

## Output template

When implementing a TypeScript feature, deliver:
1. Type definitions (interfaces, types, generics).
2. Implementation with guards / validation at the edge.
3. `tsconfig` changes, if any.
4. A short explanation of the type design decisions (why a union, why a brand, why generic).

## Anti-patterns

- **`any` as a speed hack** - converts the compiler's proof into a runtime guess.
- **`as` casts that lie** - a cast bypassing a check you did not perform is where shape bugs
  are born. Validate, then cast, inside the validating module.
- **Deeply nested callbacks / promise chains** - prefer async/await; flat code is narrowable.
- **`enum` coercion bugs** - literal unions give the same safety without runtime artifacts.
- **Giant god types** - one interface modelling unrelated shapes should be a union or
  several interfaces.
- **Optional-only option objects** - all-optional config swallows typos; make the fields the
  function depends on required.
- **Silent catch** - `catch {}` hides failures the caller assumed were handled.
- **Mixing sync and async error paths** - an `async` function always surfaces throws as
  rejections; a non-async function returning a promise can throw synchronously, forcing two
  error shapes on callers. Prefer `async` throughout:

```typescript
async function asyncFails(): Promise<never> {
  throw new Error('becomes a rejection, never a sync throw')
}
function lazyFails(): Promise<never> {
  throw new Error('throws synchronously - needs try/catch AND .catch')
}
```

- **Type circus in the public API** - keep heavy conditional/mapped types inside boundary
  modules.
- **Mixing type-only and value imports**, skipping `.d.ts` for libraries, untyped exports.
- **Disabling a strict flag to silence errors** instead of fixing the pattern.

When a type error resists a reasonable annotation, the design - not the compiler - is usually
what should change. Prefer boring, explicit, well-scoped TypeScript over clever type engines.

## Tooling

```bash
npx tsc --noEmit              # type-check the whole project
npx tsc --noEmit --watch      # fast feedback
npx vitest run                # tests (incl. expectTypeOf type tests)
npx eslint .                  # typescript-eslint, type-aware rules
npx prettier --write .        # formatting
npx type-coverage --detail    # find remaining any
npx tsc --extendedDiagnostics # when the build is slow
```

Linter baseline: `typescript-eslint` **recommended-type-checked** - it turns
`no-unsafe-assignment`, `no-unsafe-member-access`, `no-unsafe-argument` and `no-unsafe-call`
into compiler-like guarantees. If it is slow, that is a project-structure signal, not a reason
to disable it. Commands are the same on Windows, macOS and Linux (`npx` resolves locally).

## Verify the skill worked

- `npx tsc --noEmit` exits 0.
- No new `any`: `npx type-coverage --at-least <current>` passes, or
  `git diff | grep -nE ": any\b|as any"` prints nothing unjustified.
- Every exported function has an explicit return type
  (`@typescript-eslint/explicit-module-boundary-types` clean).
- Each discriminated union has an exhaustive `never` branch; adding a member breaks the build.
- Untrusted input is validated exactly once, at the boundary.
