---
name: react-patterns
description: Write, review, test and speed up React 18/19 (.jsx/.tsx, Next.js App Router, CRA) - pure render, hooks discipline, custom hooks, state location (useState, lifted, Context, Zustand, Redux Toolkit, TanStack Query/SWR), Server vs Client Components, Server Actions, Suspense and error boundaries, useActionState / useOptimistic / use() forms, composition, accessibility-first JSX, class-to-hooks migration, React Testing Library + Vitest/Jest + MSW + axe, and the Vercel-derived performance ruleset (waterfalls, bundle size, re-renders, hydration, Web Vitals). Use when building React components or features, debugging rendering issues or re-renders, choosing state management, migrating class components, writing component or hook tests, or auditing React/Next.js performance. Triggers - "React", "JSX", "hooks", "useState", "useEffect", "useContext", "Server Components", "React 19", "Suspense", "TanStack Query", "Redux", "Zustand", "component", "frontend", "React Testing Library", "re-render", "bundle size", "LCP/INP".
license: MIT
---

# React Patterns

React that stays boring: render is a pure function of props and state, effects only
synchronize with the outside world, state lives as low as it can, and tests drive the UI
the way a user does. This file is the **when** (workflow, decisions, rules); the **how**
(code) lives in `reference/`.

## When to use

- Writing or modifying function components, custom hooks or component trees; reviewing JSX/TSX.
- Designing state shape, composition, or choosing local state × Context × store × server cache.
- Server / Client Components, Server Actions, Suspense, error boundaries (Next.js App Router, RSC).
- Forms with React 19 actions, controlled inputs or a form library.
- Migrating class components, HOCs, render props or `forwardRef` code.
- Writing or fixing tests for components, hooks or pages; mocking the network.
- Slow loads, slow interactions, bundle or Web Vitals regressions, excess re-renders, long lists, hydration.

| Neighbour need | Use instead / as well |
|---|---|
| Types, generics, `strict` config, typing props beyond the basics | `typescript-patterns` |
| A full user flow across pages in a real browser | `e2e-testing` (this skill covers RTL and the RTL × Playwright boundary) |
| Look and feel: layout, typography, colour, visual polish | `frontend-design`, `ui-craft` |
| WCAG audit of a finished screen | `accessibility-audit` |
| Red-green-refactor discipline itself | `test-driven-development` |
| HTTP API contract behind the UI | `api-design` |

## Workflow

1. **Analyze** - read `package.json` (React version, framework, test runner, whether React
   Compiler is on), the component hierarchy, the state that exists and where data comes from.
   *Done:* you can name the version, the framework, the runner and each piece of state's owner.
2. **Choose patterns** - place each piece of state with the decision tree below; pick the
   data-fetching tool from the matrix; decide Server vs Client per component.
   *Done:* every state slice and fetch has a written home, and every `"use client"` has a reason.
3. **Implement** - TypeScript components with typed props; derive during render; effects
   only for subscriptions/sync, each with cleanup; semantic HTML first.
   *Done:* no `useEffect` that only computes state from other state.
4. **Validate types and lint** - `npx tsc --noEmit` and the project's ESLint with
   `eslint-plugin-react-hooks`. On failure fix every error and rerun.
   *Done:* both exit 0 with no new `eslint-disable`.
5. **Optimize (only with evidence)** - profile with React DevTools Profiler or Lighthouse,
   then apply `reference/performance.md` top-down by priority; check accessibility
   (keyboard, labels, focus). New type errors -> back to step 4.
   *Done:* a before/after number (render count, ms, KB, LCP/INP), or the change is reverted.
6. **Test** - React Testing Library with accessible queries and `userEvent`, MSW for the
   network, `axe` for interactive components. Failing assertion -> debug the component, do
   not loosen the query. *Done:* tests pass and fail when the behaviour is broken.

## Decisions

**Where state lives**

```
Used by one component?                         -> useState inside it
Used by a parent + a few descendants?          -> lift to the nearest common ancestor
Distant branches, low-frequency (theme, auth)? -> Context (one per concern, memoized value)
High-frequency, shared across the tree?        -> external store (Zustand, Jotai, Redux Toolkit)
Comes from a server?                           -> server-state lib (TanStack Query, SWR) or RSC fetch
Belongs in the URL (filters, tab, page)?       -> search params / router state
```

Most pages need neither Context nor a global store; wait until duplicated lifting hurts.
Redux Toolkit when you need middleware, devtools time-travel or a large team convention;
Zustand for medium complexity with little boilerplate.

**Data fetching**

| Need | Tool |
|---|---|
| Per-request data in Next.js App Router | RSC `await fetch()` / DB call, `Promise.all` for independent calls |
| Client cache + mutations + invalidation | TanStack Query |
| Lightweight client cache + revalidation | SWR |
| Real-time | SSE, WebSockets, or the library's subscription API |
| One-off fire-and-forget | `fetch()` in the event handler |

Never `useEffect` + `fetch` for application data: races, no cache, no retry, no Suspense.

**Server or Client Component** - interactivity, state, effects or browser APIs -> Client.
Data access, secrets, heavy dependencies, SEO-critical content -> Server. Pass serializable
props or `children` across the boundary; never import a Server Component into a Client file.

**Forms** - React 19 `useActionState` + a Server Action for new code; controlled inputs when
the value drives other UI, formats per keystroke or validates live; React Hook Form /
TanStack Form for multi-step, field arrays or cross-field validation.

## Rules

**Do**
- TypeScript in `strict` mode; typed props; `tsc --noEmit` clean.
- Derive values during render; use the functional updater when new state depends on old.
- Clean up every effect (subscriptions, intervals, listeners, abort controllers).
- Stable, unique `key`s (database id), never the array index for lists that reorder or change.
- Error boundaries around independent regions in production; Suspense close to the data.
- Semantic HTML before `role`; every interactive element keyboard-reachable; inputs labelled;
  focus managed on route change and modal open/close.
- Authenticate and authorize inside every Server Action - it is a public endpoint.
- Memoize (`memo`, `useMemo`, `useCallback`) only when a profiler or a memoized child proves
  it matters; with React Compiler on, leave it to the compiler.

**Don't**
- Mutate state or props directly.
- Store derived state in `useState` + `useEffect`.
- Define components inside components (new type each render, children remount).
- Call hooks conditionally, in loops or after an early return (`use()` excepted).
- Ignore Strict Mode double-invocation warnings or `act()` warnings - they are real bugs.
- Ship to production without error boundaries.
- Keep mutable module-level state in server code (shared across users).
- Render `{count && <X/>}` with a number (`0` renders); use a ternary.

Inline functions and objects in JSX are **not** a problem on their own; they only break a
child wrapped in `memo`. Fix them there, not everywhere.

## Key pattern (bad -> good)

```tsx
// Bad: extra render, can desync, hides the data flow
const [total, setTotal] = useState(0);
useEffect(() => setTotal(items.reduce((s, i) => s + i.price * i.qty, 0)), [items]);

// Good: derive during render
const total = items.reduce((s, i) => s + i.price * i.qty, 0);
```

```tsx
// Custom hook with cleanup
function useWindowWidth(): number {
  const [width, setWidth] = useState(() => window.innerWidth);
  useEffect(() => {
    const handler = () => setWidth(window.innerWidth);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);
  return width;
}
```

Server Component, `useActionState` form and the rest are in `reference/patterns.md` and
`reference/react-19.md`.

## Red flags

- A `useEffect` whose body is only `setX(...)` from props/state.
- `useEffect(() => { fetch(...) }, [])` for data other components also need.
- `eslint-disable-next-line react-hooks/exhaustive-deps` without a reason.
- Tests using `container.querySelector`, counting renders, or mocking React.
- `"use client"` at the top of a page "to make it work".
- `memo` on everything, or a custom comparator that ignores fields the render reads.
- A Suspense boundary at the route root only (whole page spins).
- Context value built inline (`value={{ a, b }}`) feeding many consumers.

## Where the detail lives

| Topic | File | Read when |
|---|---|---|
| Core principles, RSC boundaries, Suspense, forms, composition recipes, a11y, routing, examples | `reference/patterns.md` | writing or reviewing any component |
| Custom hooks (useApi, useDebounce, useLocalStorage, useMediaQuery), cleanup, rules of hooks | `reference/hooks.md` | writing a hook or an effect |
| Local state, Context, Zustand, Redux Toolkit, TanStack Query | `reference/state-management.md` | choosing or wiring state |
| Server Components, streaming, Server Actions | `reference/server-components.md` | Next.js App Router / RSC |
| `use()`, useActionState, useFormStatus, useOptimistic, ref as prop | `reference/react-19.md` | React 19 APIs, forms |
| 70+ performance rules by priority, Web Vitals map, memo/lazy/virtualization | `reference/performance.md` | slow page, slow interaction, bundle audit |
| RTL, userEvent, MSW, providers, hooks, axe, snapshots, RTL × Playwright, coverage, TDD | `reference/testing.md` | writing or fixing tests |
| Lifecycle map, 8 migration patterns, pitfalls, checklist, phased strategy | `reference/migration-class-to-modern.md` | converting class components |

Knowledge covered: React 19, Server Components, `use()`, Suspense, TypeScript, TanStack
Query, Zustand, Redux Toolkit, React Router / TanStack Router / Remix, React Testing
Library, Vitest/Jest, Next.js App Router, accessibility (WCAG). Router- and
framework-specific APIs (loaders, Route Handlers, Middleware, parallel routes) follow the
framework docs; the rules here are React core.

## Output when implementing

1. Component file(s) with TypeScript types (`"use client"` only where needed, one per file).
2. A test file when there is non-trivial logic (behaviour, error state, a11y).
3. A short note on key decisions: where each state lives, Server vs Client, anything memoized and the measurement behind it.

## Verify the skill worked

- `npx tsc --noEmit` and ESLint (with react-hooks rules) exit 0.
- `npx vitest run` (or `npx jest`) passes; Windows PowerShell: `$env:CI='true'; npx vitest run`.
- Each red flag above searched for in the diff and absent.
- For performance work: the before/after number is in the PR description.
