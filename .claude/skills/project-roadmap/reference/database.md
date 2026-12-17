# Database isolation for parallel agents

Read this when parallel tasks or streams **write to a database**. Worktrees keep agents off the same
files; they do not isolate data. Agents in one worktree share its `.env`; with the same
`DATABASE_URL` they share tables, sequences and migration history.

## One database per writer

| Unit | Database |
|---|---|
| Epic/roadmap worktree (`../epic-<name>/`, branch `epic/<name>`) | One database, branched from the one you develop against |
| A task or stream that runs `INSERT`/`UPDATE`/`DELETE` or a migration while another writer is active | Its own database, created from the epic database **after** the shared schema is in place |
| Work that doesn't touch the database (docs, UI against a mock, type-only change) | None extra |

Give a writer its own database when two tasks are both `parallel: true` and both write rows or run
migrations, or when one issue's analysis has two writing streams allowed to start together.
Read-only work stays on the epic database.

**Migrations in order**: the schema is its own task, `parallel: false`; every task that queries the
new tables lists it in `depends_on`; anything editing the same migration files goes in
`conflicts_with`. Inside one issue the database stream is the only one that applies migrations,
on the epic database (shared `.env`), and the other streams depend on it. Create per-writer
databases **after** the migration lands so each starts from the new schema.

## Without Neon (any database you can clone)

- One database per epic (`CREATE DATABASE epic_order_status`) plus one per parallel writer — or one
  schema per writer with its own `search_path`.
- Or one container per worktree with its own port and volume, started from the worktree directory.
- Connection string in an env var for that worktree or that agent.
- Schema change = a `parallel: false` task; dependents point at it with `depends_on`.
- Drop the writer database when its issue closes; drop the epic database when the epic merges.

Leave `NEON_PROJECT_ID` unset and `scripts/neon-branch.sh` skips its work.

## With Neon — `scripts/neon-branch.sh`

Neon branches are copy-on-write copies of a parent created in about a second; writes on a branch
stay there. Requirements: a Neon account and project, Node.js 20.19+, the Neon CLI (`neon`;
`neonctl` is an alias — the script prefers `neon`):

```bash
npm i -g neon          # or: brew install neonctl
neon login             # CI / no browser: export NEON_API_KEY=<key>  (never commit it)
export NEON_PROJECT_ID=<id>       # the opt-in switch; find it with `neon projects list`
export NEON_PARENT_BRANCH=main    # optional; CLI/API projects default to `main`, Console ones to `production`
```

`neon branches list --project-id "$NEON_PROJECT_ID"` marks the default branch. Bash is required
(Git Bash or WSL on Windows).

```
bash scripts/neon-branch.sh create  <epic> [--parent <branch>] [--issue <N>]
bash scripts/neon-branch.sh cleanup <epic> [--issue <N>]
```

**create `<epic>`** (after the worktree exists, from the project root):

1. Creates Neon branch `epic/<epic>` (parent: `--parent`, else `NEON_PARENT_BRANCH`, else the
   project default).
2. Writes `../epic-<epic>/.env` (mode 600), keeping existing lines and replacing `DATABASE_URL`
   (pooled, for the app), `DATABASE_URL_UNPOOLED` (direct, for migrations) and `NEON_BRANCH` (the
   name, not a secret).
3. **Refuses to write** if that `.env` is tracked by git.
4. Branch already exists → keeps it and refreshes the env file.
5. Adds `.env`, `.env.local`, `.env.*.local`, `.env.issue-*`, `.neon` to `.gitignore` in the worktree
   and the main checkout when not already ignored — commit that change, never the env file.
6. Records names (never connection strings) in `.claude/epics/<epic>/neon-branches.txt` and
   `database.md`. Passes `--project-id` on every call, so a sibling worktree needs no `.neon` file.

**create `<epic>` --issue `<N>`** — after the epic branch exists and shared migrations are applied:
child `epic/<epic>/issue-<N>`, cut from `epic/<epic>` unless `--parent`. Strings go to
`../epic-<epic>/.env.issue-<N>`; the shared `.env` is untouched. Pass that file **only** to that
issue's agent; never copy it over `.env`; never print it into a commit, a progress file or a GitHub
comment.

**cleanup `<epic>` --issue `<N>`** when that issue closes; **cleanup `<epic>`** when the epic merges
(before removing the worktree): deletes every recorded child, plus children discovered from
`neon branches list` when Python is available (so a child created by hand is still removed),
longest names first, then `epic/<epic>`. `database.md` stays as a note that the branches were
deleted. **Cleanup exits non-zero → stop**; don't remove the worktree until the branches are gone.
Deleting a branch deletes its databases, roles and compute. The project's default branch is never
named `epic/<name>`, so it is never targeted.

Exit 0 without changes when the CLI is missing or `NEON_PROJECT_ID` is unset. The script never
prints a connection string (if `branches create` fails and its output contains one, the output is
withheld). Validation: epic names kebab-case, issue numeric, parent `[A-Za-z0-9._/-]+`.

**Pooled vs direct.** `DATABASE_URL` goes through Neon's pooler (PgBouncer, transaction mode;
hostname contains `-pooler`) — for the app. `DATABASE_URL_UNPOOLED` — for migrations, `pg_dump`
and anything needing session state (`SET`, `LISTEN/NOTIFY`, advisory locks, temp tables). Prisma
Migrate, Drizzle Kit and Django `migrate` need the direct one: Prisma 7 → datasource URL in the
Prisma config `env("DATABASE_URL_UNPOOLED")`; Prisma ≤ 6 → `directUrl = env("DATABASE_URL_UNPOOLED")`.

```bash
cd ../epic-order-status
set -a; . ./.env; set +a
export DATABASE_URL="$DATABASE_URL_UNPOOLED"
# the project's own migrator, one of: npx prisma migrate dev | npx drizzle-kit migrate | alembic upgrade head | rails db:migrate
```

## Worked example — order status history

Three tasks: `001` schema (`parallel: false`, no deps), `002` append-status API (`parallel: true`,
`depends_on: [001]`), `003` integration test inserting rows (`parallel: true`, `depends_on: [001]`).
002 and 003 don't share files (`conflicts_with` empty) but both insert rows, so they must not share
a database. After sync (say `#1235`, `#1236`, `#1237`) and `create order-status`, start 1235 and
apply the migration on the epic branch with `DATABASE_URL_UNPOOLED`; then
`create order-status --issue 1236` and `--issue 1237`; start both with their own `.env.issue-<N>`.
Track as usual (`standup`, `updates/<N>/`); branch names are in `database.md`. Close an issue →
`cleanup order-status --issue <N>`; merge → `cleanup order-status`.

## By hand (what the script runs)

These commands print connection strings — never paste their output into git.

```bash
neon branches create --name epic/order-status --parent main --project-id "$NEON_PROJECT_ID" --no-secrets
neon connection-string epic/order-status --pooled --project-id "$NEON_PROJECT_ID"   # DATABASE_URL
neon connection-string epic/order-status --project-id "$NEON_PROJECT_ID"            # DATABASE_URL_UNPOOLED
neon branches create --name epic/order-status/issue-1236 --parent epic/order-status --project-id "$NEON_PROJECT_ID" --no-secrets
neon branches delete epic/order-status/issue-1236 --project-id "$NEON_PROJECT_ID"   # children first
neon branches delete epic/order-status --project-id "$NEON_PROJECT_ID"
neon branches get <name> --project-id "$NEON_PROJECT_ID"                            # existence check
```

`--no-secrets` (CLI 4.9.0+) keeps the URI out of create output; older releases ignore it and print it.

Not done by the script — use the CLI:

- **Expiry** for short-lived epics (CLI branches never expire otherwise): `--expires-at "$(date -u
  -d '+7 days' +%Y-%m-%dT%H:%M:%SZ)"` (GNU) or `"$(date -u -v+7d +%Y-%m-%dT%H:%M:%SZ)"` (BSD/macOS);
  change or clear later with `neon branches set-expiration <branch> [--expires-at <ts>] --project-id …`.
- **Reset a child** created before the migration landed: `neon branches reset <child> --parent
  --project-id …` — replaces schema and data with the parent's (connection string unchanged; not a
  merge; local rows lost; fails while the child has children).
- **Schema-only epic branch** when the parent holds data you shouldn't copy (beta; copies tables,
  views, roles, no rows; a root branch, so `reset --parent` doesn't apply; plan limits vary; if the
  flag is rejected, create it in the Console with "Schema only"): `neon branches create --name
  epic/<e> --schema-only --project-id … --no-secrets`, then children with `--parent epic/<e>`.

**Optional Neon MCP** — for local development and testing only, never against production; read every
action before allowing it. `npx neon@latest mcp` writes the config for the agents you pick
(`https://mcp.neon.tech/mcp`; `npx neon@latest init` also links the project; OAuth by default, API
key possible — keep it out of the repo). `?readonly=true` blocks branch creation and hides
`get_connection_string`, so leave it off for this workflow or run the script yourself. Tools:
`create_branch` (optional `expiresAt`), `get_connection_string`, `delete_branch`.

References: neon.com/docs — guides/branching-neon-cli, cli/branches, cli/connection-string,
connect/connection-pooling, guides/branching-schema-only, guides/reset-from-parent,
ai/neon-mcp-server, guides/prisma-migrations.
