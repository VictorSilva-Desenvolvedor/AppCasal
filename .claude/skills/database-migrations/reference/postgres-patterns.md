# PostgreSQL migration patterns (with MySQL notes)

All examples assume a large, busy table. Start every DDL migration with:

```sql
SET lock_timeout = '5s';        -- fail fast instead of queueing every query behind us
SET statement_timeout = '15min'; -- omit for CONCURRENTLY builds that may take longer
```

## Adding a column

```sql
-- GOOD: nullable column, metadata only
ALTER TABLE users ADD COLUMN avatar_url TEXT;

-- GOOD: constant default (Postgres 11+ is instant, no rewrite)
ALTER TABLE users ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true;

-- BAD: NOT NULL without default on an existing table
ALTER TABLE users ADD COLUMN role TEXT NOT NULL;
-- Fails outright if the table has rows; where allowed, locks and rewrites every row.

-- BAD on big tables: volatile default rewrites every row
ALTER TABLE users ADD COLUMN token UUID NOT NULL DEFAULT gen_random_uuid();
-- GOOD: add nullable, backfill in batches, then set default + NOT NULL (below)
```

Postgres 10 or older: any default rewrites the table — add nullable, backfill, then
`ALTER COLUMN ... SET DEFAULT`.

## Making an existing column NOT NULL

```sql
-- BAD: full scan under ACCESS EXCLUSIVE lock
ALTER TABLE users ALTER COLUMN role SET NOT NULL;

-- GOOD (Postgres 12+): prove it with a NOT VALID check first
ALTER TABLE users ADD CONSTRAINT users_role_not_null CHECK (role IS NOT NULL) NOT VALID;
ALTER TABLE users VALIDATE CONSTRAINT users_role_not_null;   -- weaker lock, writes continue
ALTER TABLE users ALTER COLUMN role SET NOT NULL;            -- uses the valid check, no scan
ALTER TABLE users DROP CONSTRAINT users_role_not_null;
```

Run the backfill (all rows non-null) before `VALIDATE`, or it fails.

## Foreign keys and unique constraints

```sql
-- Foreign key without blocking writes on both tables for the scan
ALTER TABLE orders ADD CONSTRAINT orders_user_fk
  FOREIGN KEY (user_id) REFERENCES users (id) NOT VALID;
ALTER TABLE orders VALIDATE CONSTRAINT orders_user_fk;

-- Unique constraint backed by a concurrently built index
CREATE UNIQUE INDEX CONCURRENTLY users_email_key ON users (email);
ALTER TABLE users ADD CONSTRAINT users_email_key UNIQUE USING INDEX users_email_key;
```

## Adding and dropping indexes

```sql
-- BAD: blocks writes on large tables for the whole build
CREATE INDEX idx_users_email ON users (email);

-- GOOD: non-blocking, allows concurrent writes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_email ON users (email);

-- Partial index: smaller and faster when most rows are NULL
CREATE INDEX CONCURRENTLY idx_users_avatar ON users (avatar_url) WHERE avatar_url IS NOT NULL;

DROP INDEX CONCURRENTLY IF EXISTS idx_users_email;
```

Rules for `CONCURRENTLY`:

- It **cannot run inside a transaction block**, and a multi-statement file sent as one
  query is an implicit transaction. Put each concurrent statement in its own migration
  file and disable the tool's transaction wrapper (see `tools.md`).
- A failed build leaves an `INVALID` index that still slows writes. Find it with
  `SELECT indexrelid::regclass FROM pg_index WHERE NOT indisvalid;`, drop it
  concurrently, retry.
- `IF NOT EXISTS` makes a retry safe only if you also check the existing index is valid.

## Renaming a column (zero-downtime)

Never rename directly in production. Expand-contract:

```sql
-- Step 1 (migration 001, schema): add the new column
ALTER TABLE users ADD COLUMN display_name TEXT;

-- Step 2 (migration 002, data): backfill — batched, see below
UPDATE users SET display_name = username WHERE display_name IS NULL;  -- small tables only

-- Step 3: deploy application code that reads/writes BOTH columns

-- Step 4 (migration 003, schema): after code stops using username
ALTER TABLE users DROP COLUMN username;
```

Optional bridge while old and new code coexist: a trigger that copies writes from the
old column into the new one, dropped in step 4. Changing a column's type follows the
same four steps (new column of the new type, dual write, backfill with a cast, switch,
drop).

## Removing a column safely

```sql
-- Step 1: remove all application references to the column (including ORM models,
--         raw SQL, SELECT * consumers, views, reports)
-- Step 2: deploy the application without the column reference
-- Step 3: drop the column in the next migration
ALTER TABLE orders DROP COLUMN legacy_status;
```

Django: remove the field from the model with `SeparateDatabaseAndState` so
`makemigrations` does not generate `DROP COLUMN` yet; drop it in the next migration.

## Large data migrations (batched backfill)

```sql
-- BAD: updates every row in one transaction (row locks, WAL spike, bloat)
UPDATE users SET normalized_email = LOWER(email);
```

GOOD — batch with progress. `COMMIT` inside a `DO` block works only on Postgres 11+
and only when the block is **not** inside a transaction (most migration tools wrap
files in one: disable it for this file, or run the backfill as a separate job):

```sql
DO $$
DECLARE
  batch_size INT := 10000;
  rows_updated INT;
BEGIN
  LOOP
    UPDATE users
    SET normalized_email = LOWER(email)
    WHERE id IN (
      SELECT id FROM users
      WHERE normalized_email IS NULL AND email IS NOT NULL
      LIMIT batch_size
      FOR UPDATE SKIP LOCKED
    );
    GET DIAGNOSTICS rows_updated = ROW_COUNT;
    RAISE NOTICE 'Updated % rows', rows_updated;
    EXIT WHEN rows_updated = 0;
    COMMIT;
  END LOOP;
END $$;
```

Backfill rules:

- The `WHERE` must exclude rows that the update cannot fix, or the loop never ends
  (here `email IS NOT NULL`: `LOWER(NULL)` stays NULL).
- Prefer keyset batches (`WHERE id > :last_id ORDER BY id LIMIT n`) on very large
  tables; `IS NULL` scans get slower as the table fills.
- Make it idempotent and resumable: re-running after a crash continues where it stopped.
- Throttle (short sleep between batches) if replicas lag.
- Verify: `SELECT count(*) FROM users WHERE normalized_email IS NULL AND email IS NOT NULL;` → 0.

## MySQL notes

- DDL is not transactional: a failed multi-statement migration leaves a partial schema.
  One DDL statement per migration.
- Use `ALGORITHM=INSTANT` (8.0+, add column) or `ALGORITHM=INPLACE, LOCK=NONE` and let
  MySQL error out if it cannot honor them, instead of silently copying the table.
- For big tables where online DDL is not available, use an online schema change tool
  such as `gh-ost` or `pt-online-schema-change`.
- Set `lock_wait_timeout` low for the session, same reason as `lock_timeout`.

## SQLite notes

Most `ALTER TABLE` forms are unsupported; tools rebuild the table (create new, copy,
drop, rename). Fine for embedded databases; plan for the copy time on large files.
