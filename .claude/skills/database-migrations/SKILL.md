---
name: database-migrations
description: "Plans, writes and reviews safe database schema and data migrations: forward-only production changes, expand-contract zero-downtime renames and column removals, concurrent indexes, NOT NULL and constraints without long locks, batched backfills, lock timeouts, and per-tool workflows for PostgreSQL, Prisma, Drizzle, Kysely, Django and golang-migrate (with MySQL notes). Use when writing a schema or data migration, adding a column or index to a large table, renaming or dropping a column, backfilling data, planning a rollback, fixing a dirty or failed migration, setting up migration tooling for a new project, or preparing a zero-downtime deploy. Triggers: migration, schema change, ALTER TABLE, add column, create index concurrently, backfill, rollback migration, zero-downtime deploy, expand-contract, prisma migrate, drizzle-kit, kysely migrate, makemigrations, golang-migrate, dirty database version."
---

# Database Migrations

Change a production database schema without downtime, data loss or an unrecoverable
state. The output is a set of migration files (plus the app deploy order) that a
reviewer can check against the safety checklist below.

## When to use

- Creating or altering tables; adding or removing columns or indexes.
- Data migrations: backfill, transform, normalize.
- Planning zero-downtime schema changes or a rollback.
- Setting up migration tooling in a new project.
- Recovering from a failed / "dirty" migration.

Not for: query tuning on an unchanged schema, or choosing a database.

## Core principles

1. **Every change is a migration.** Never alter a production database by hand: no audit
   trail, not repeatable across environments. Emergency hotfix done by hand? Capture it
   as a migration the same day (marked as already applied) so environments do not drift.
2. **Forward-only in production.** A rollback is a *new* forward migration. DOWN scripts
   are for development and for rehearsing; never assume DOWN is safe on live data
   (dropping a column you just backfilled destroys data).
3. **Schema and data migrations are separate.** Never mix DDL and DML in one migration:
   long transactions, hard to roll back, and a lock held while rows are rewritten.
4. **Test against production-sized data.** A migration that takes 5 ms on 100 rows can
   lock a 10M-row table for minutes. Rehearse on a restored copy or a staging snapshot
   and record the duration.
5. **Deployed migrations are immutable.** Never edit a migration that ran anywhere
   shared; tools checksum them and environments diverge. Fix with a new migration.
6. **The app and the schema must be compatible in both directions during a deploy.**
   Old code runs against the new schema while instances roll; new code may run before
   the migration finishes. Every step below exists to keep that true.

## Workflow

1. **Classify the change.** Read the table in § Change cookbook and decide: instant,
   needs a special form (concurrent, NOT VALID), or needs expand-contract.
   Done when: each change has a class and the target table's row count / size is known
   (`SELECT reltuples::bigint FROM pg_class WHERE relname = 'users';` on Postgres).
2. **Write the migrations,** one concern per file, using your tool's workflow
   (read `reference/tools.md` for Prisma, Drizzle, Kysely, Django, golang-migrate).
   Done when: schema files and data files are separate; each has UP and DOWN or is
   explicitly marked irreversible with the reason.
3. **Add lock protection.** On Postgres start DDL with `SET lock_timeout = '5s';`
   (and a `statement_timeout` for non-concurrent DDL) so a blocked ALTER fails fast
   instead of queueing every query behind it. Retry on failure.
   Done when: every DDL on a busy table runs under a lock timeout.
4. **Order the deploy.** Write the sequence: migration → app version → migration
   (§ Zero-downtime strategy). Done when: at every step both the running and the next
   app version work against the schema.
5. **Rehearse.** Apply UP on a production-sized copy, time it, run the app's tests, then
   apply DOWN (or the forward fix) and UP again. Done when: duration is recorded and
   UP is re-runnable after DOWN.
6. **Run the safety checklist** and paste it into the PR.

## Safety checklist

Before applying any migration:

- [ ] Has both UP and DOWN, or is explicitly marked irreversible (and why).
- [ ] No full-table lock on a large table (concurrent / NOT VALID / batched forms used).
- [ ] New columns are nullable or have a constant default; never `NOT NULL` without a
      default on an existing table.
- [ ] Indexes on existing tables are created concurrently, not inline.
- [ ] Concurrent index statements run outside a transaction (tool-specific; see
      `reference/tools.md`).
- [ ] Data backfill is a separate migration from the schema change, and batched.
- [ ] DDL runs with `lock_timeout` set.
- [ ] Tested against a copy of production-sized data; duration recorded.
- [ ] Rollback plan documented (which forward migration undoes it, data implications).
- [ ] Deploy order written; no step drops something the running code still reads.

## Change cookbook (PostgreSQL)

| Change | Safe form | Why |
|---|---|---|
| Add nullable column | `ADD COLUMN x TEXT` | metadata only |
| Add column with constant default | `ADD COLUMN x BOOLEAN NOT NULL DEFAULT true` | instant on Postgres 11+; before 11 it rewrote the table |
| Add column with volatile default (`now()`, `gen_random_uuid()`) | add nullable, backfill, then set default | volatile default rewrites every row |
| Add `NOT NULL` to existing column | CHECK `NOT VALID` → `VALIDATE` → `SET NOT NULL` | plain `SET NOT NULL` scans under an exclusive lock |
| Add foreign key | `ADD CONSTRAINT ... NOT VALID` → `VALIDATE CONSTRAINT` | validation takes a weaker lock |
| Add unique constraint | `CREATE UNIQUE INDEX CONCURRENTLY` → `ADD CONSTRAINT ... USING INDEX` | avoids blocking writes |
| Add index | `CREATE INDEX CONCURRENTLY` | plain `CREATE INDEX` blocks writes |
| Drop index | `DROP INDEX CONCURRENTLY` | plain drop takes an exclusive lock |
| Rename column / table | expand-contract | old code still uses the old name |
| Change column type | expand-contract (new column, dual write, backfill, switch) | most type changes rewrite the table |
| Drop column | remove code first, then drop | running code errors on a missing column |
| Large UPDATE | batched backfill | one transaction locks rows and bloats the table |

Read `reference/postgres-patterns.md` for the SQL of every row above, good × bad
examples, the batched backfill, and MySQL equivalents.

### The three most common cases, inline

```sql
-- GOOD: nullable column, no rewrite
ALTER TABLE users ADD COLUMN avatar_url TEXT;
-- GOOD: constant default, instant on Postgres 11+
ALTER TABLE users ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true;
-- BAD: NOT NULL without default on an existing table: fails if rows exist,
-- and on engines that allow it, locks the table and rewrites every row
ALTER TABLE users ADD COLUMN role TEXT NOT NULL;

-- BAD: blocks writes for the whole build on a large table
CREATE INDEX idx_users_email ON users (email);
-- GOOD: non-blocking; cannot run inside a transaction block
CREATE INDEX CONCURRENTLY idx_users_email ON users (email);
-- If it fails it leaves an INVALID index: DROP INDEX CONCURRENTLY and retry.
```

## Zero-downtime strategy (expand-contract)

```
Phase 1: EXPAND
  - Add new column/table (nullable or with default)
  - Deploy: app writes to BOTH old and new
  - Backfill existing data (batched, separate migration)
Phase 2: MIGRATE
  - Deploy: app reads from NEW, writes to BOTH
  - Verify data consistency (query: rows where old <> new must be 0)
Phase 3: CONTRACT
  - Deploy: app only uses NEW
  - Drop old column/table in a separate, later migration
```

Timeline example (status → new_status):

```
Day 1: migration adds new_status (nullable)
Day 1: deploy app v2 — writes to both status and new_status
Day 2: backfill migration for existing rows
Day 3: deploy app v3 — reads new_status only
Day 7: migration drops old status column (after v2 can no longer be rolled back to)
```

Rename example: add `display_name` (001) → backfill from `username` (002, data) →
deploy code that reads/writes both → stop writing `username`, then drop it (003).
Never `RENAME COLUMN` on a table that live code reads. Removing a column: remove all
code references, deploy, then drop in the next migration (Django: hide it from the
model first with `SeparateDatabaseAndState`, see `reference/tools.md`).

Wait before the contract step until the previous app version can no longer be deployed
(rollback window). Dropping early removes your app rollback.

## Recovering from a failed migration

- **Transactional DDL (Postgres):** a failed migration rolled back; fix and re-run.
- **Non-transactional (MySQL DDL, `CONCURRENTLY`):** the schema may be half-applied.
  Inspect the real state first (`\d table`, `SHOW CREATE TABLE`), finish or undo by
  hand-written forward migration, then mark the version.
- **golang-migrate "dirty" state:** inspect, repair the schema, then
  `migrate ... force <last good version>` — `force` only edits the version row, it
  runs no SQL. Never force before the schema matches that version.
- Invalid concurrent index: `DROP INDEX CONCURRENTLY` it, then recreate.

## Anti-patterns

| Anti-pattern | Why it fails | Better approach |
|---|---|---|
| Manual SQL in production | No audit trail, unrepeatable | Always use migration files |
| Editing deployed migrations | Drift between environments, checksum errors | Create a new migration |
| NOT NULL without default | Locks table, rewrites rows (or fails) | Add nullable, backfill, then add constraint |
| Inline index on a large table | Blocks writes during the build | `CREATE INDEX CONCURRENTLY` |
| Schema + data in one migration | Hard to roll back, long transactions | Separate migrations |
| Dropping a column before removing code | App errors on missing column | Remove code first, drop next deploy |
| DDL without `lock_timeout` | ALTER waits for a lock and every query queues behind it: outage | `SET lock_timeout` and retry |
| Migrations importing current app models/types | Old migrations break when the model changes | Use frozen/historical models (`Kysely<any>`, `apps.get_model`) |
| `db push` / `migrate reset` against shared DBs | Destroys data or skips history | Dev only |
| Trusting DOWN on live data | DOWN may drop backfilled data | Forward fix; DOWN only rehearsed |

## Red flags (stop and rethink)

- "It's only one column, I'll just rename it."
- "The table is small" — without checking the row count.
- "We'll run the backfill in the same migration, it's simpler."
- A migration that needs the new app code and the new app code that needs the migration
  (circular) — split it with expand-contract.

## Verification

Show evidence, not assertion:

- Output of applying UP on a production-sized copy, with duration.
- Output of DOWN (or the forward fix) followed by UP again.
- The completed safety checklist and the written deploy order.
- For backfills: a count query before (rows to fix) and after (0).
- `migrate status` / `showmigrations` / `kysely migrate list` showing the expected
  state in each environment.

If you could not run against a real database, say so explicitly in the PR.

## Reference

- Read `reference/postgres-patterns.md` when writing any SQL for a change in the
  cookbook, a batched backfill, or working on MySQL.
- Read `reference/tools.md` when using Prisma, Drizzle, Kysely, Django or
  golang-migrate: commands, file layout, custom SQL and tool pitfalls.
