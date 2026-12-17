# End-to-end type safety with tRPC

Read this when a TypeScript server and client live in the same repo (or monorepo) and you
want the client to get the server's types without code generation. If the API has
non-TypeScript consumers or a public contract, use OpenAPI instead (see the `api-design`
skill): tRPC types are a build-time link, not a published contract.

## Server: router with validated input

```typescript
// server/trpc.ts
import { initTRPC, TRPCError } from '@trpc/server'
import { z } from 'zod'

type Context = { userId: string | undefined }
const t = initTRPC.context<Context>().create()

const authed = t.procedure.use(({ ctx, next }) => {
  if (ctx.userId === undefined) throw new TRPCError({ code: 'UNAUTHORIZED' })
  return next({ ctx: { userId: ctx.userId } })   // narrowed: string
})

export const appRouter = t.router({
  user: t.router({
    byId: t.procedure
      .input(z.object({ id: z.string().min(1) }))
      .query(async ({ input }) => findUser(input.id)),
    rename: authed
      .input(z.object({ name: z.string().min(1).max(80) }))
      .mutation(async ({ ctx, input }) => renameUser(ctx.userId, input.name)),
  }),
})

export type AppRouter = typeof appRouter   // export the TYPE only
```

## Client: import the type, never the server code

```typescript
// client/api.ts
import { createTRPCClient, httpBatchLink } from '@trpc/client'
import type { AppRouter } from '../server/trpc'   // type-only import

export const api = createTRPCClient<AppRouter>({
  links: [httpBatchLink({ url: '/trpc' })],
})

const user = await api.user.byId.query({ id: 'u_1' })   // typed result
// api.user.byId.query({ id: 1 })  -> compile error
```

## Rules

- Every procedure validates `input` with a runtime schema (Zod, Valibot...): the client
  types are a convenience, the server must not trust them.
- `import type` for `AppRouter` so no server code (or secrets) is bundled into the client;
  `verbatimModuleSyntax` makes this enforceable.
- Narrow context in middleware (as `authed` does) instead of `ctx.userId!` in handlers.
- Map domain errors to `TRPCError` codes at the router edge; keep the domain free of tRPC.
- In a monorepo, put the router in its own package referenced with project references
  (see `configuration.md`) so the client type-checks against built declarations.

## Verify

- `npx tsc --noEmit -p client` fails when a server procedure's input shape changes.
- The client bundle contains no server module (`grep` the build output for a server-only
  identifier, or inspect the bundle analyzer).
