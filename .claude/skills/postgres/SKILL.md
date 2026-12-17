---
name: postgres
description: Design, query, index, tune and operate PostgreSQL from measured evidence, with portable SQL and MySQL/SQL Server/Oracle notes - schema and data types, B-tree/GIN/GiST/BRIN/partial/covering indexes, EXPLAIN (ANALYZE, BUFFERS), rewrites (CTEs, window functions, recursive, LATERAL, keyset pagination, upsert, SKIP LOCKED), JSONB, RLS, extensions (pg_stat_statements, pg_trgm, PostGIS, pgvector), VACUUM and bloat, config and pooling, locks, partitioning, replication, failover, PITR, MySQL tuning. Use when a query is slow, designing tables or indexes, writing complex joins or aggregations, reading a plan, tuning a server, fixing lock contention or bloat, setting up replication, or porting SQL between dialects. Triggers - "PostgreSQL", "Postgres", "SQL", "slow query", "EXPLAIN ANALYZE", "index", "pg_stat_statements", "JSONB", "RLS", "VACUUM", "window function", "CTE", "replication", "pgvector", "MySQL optimization", "database tuning".
license: MIT
---

# Postgres

Databases get fast and stay correct the same way: **measure, change one thing, measure again.**
This file is the workflow and the decisions; the SQL lives in `reference/` (PostgreSQL first,
portable SQL and MySQL where the sources had them).

## When to use

- A query or endpoint is slow, CPU/IO on the database is high, or `pg_stat_statements` shows a hot statement.
- Designing tables, keys, constraints, data types, indexes, RLS policies or JSONB columns.
- Writing non-trivial SQL: joins, aggregations, CTEs, recursive queries, window functions, pivots, upserts, queues, pagination.
- Reading `EXPLAIN` output, refreshing statistics, choosing an index type.
- Tuning memory, WAL, checkpoints, autovacuum, timeouts, parallelism, connection pooling.
- Lock contention, deadlocks, idle-in-transaction sessions, bloat, transaction ID wraparound.
- Replication (streaming, logical, synchronous, delayed), failover, backups and point-in-time recovery.
- Porting queries between PostgreSQL, MySQL, SQL Server and Oracle; MySQL/InnoDB tuning.

| Neighbour | Use it instead when |
|---|---|
| `database-migrations` | The change must reach production safely: ALTER on a big table, backfill, rename, `NOT NULL`, rollback plan, migration tool (Prisma, Drizzle, Django, golang-migrate). This skill decides *what* index/schema; that one ships it. |
| `api-design` | The question is the HTTP contract (pagination shape, filters, errors). Come back here for the SQL behind it. |
| `python-patterns`, `go-patterns`, `typescript-patterns` | Driver, ORM, connection-pool code and tests in that language. This skill owns the SQL and the plan. |
| `observability-config` | Dashboards, exporters and alert rules for the metrics this skill tells you to watch. |
| `benchmarking` | A reproducible load test (pgbench, k6) is the deliverable rather than one query plan. |
| `systematic-debugging` | The bug is wrong results, not slowness, and the cause is not yet located. |
| `secure-code-review` | Wider application security; this skill covers SQL injection, RLS and database privileges only. |

## Workflow

1. **Establish context.** Server version (`SELECT version();`), managed or self-hosted, table sizes
   (`pg_total_relation_size`), row counts, read/write mix, and which queries matter (top of
   `pg_stat_statements` by `total_exec_time`, not by `mean`).
   *Done:* you can name the version, the 1–3 target queries and their call frequency.
2. **Capture the baseline.** `EXPLAIN (ANALYZE, BUFFERS)` for each target query with realistic
   parameters, on production-like data volume, saved verbatim; note `Execution Time`, rows
   estimated vs actual, `Buffers` read vs hit. For writes, wrap in `BEGIN; ... ROLLBACK;`.
   *Done:* a saved plan + timing per query. **No change before this exists.**
3. **Find the bottleneck** with the plan table below: the node where time or buffers concentrate,
   or where estimates are off by 10× or more. Check statistics freshness first (`last_analyze`).
   *Done:* one sentence naming the node and the evidence ("Seq Scan on orders, 2.1M rows read, 12 returned").
4. **Design one change.** Pick from: refresh/extend statistics, rewrite the query, add/replace an
   index, change the schema, tune a setting. Prefer the cheapest change that addresses the evidence;
   weigh write amplification of every new index and check for an existing index it duplicates.
   *Done:* the change and why it addresses step 3, written before applying it.
5. **Apply incrementally, in non-production first.** One change at a time; `CREATE INDEX
   CONCURRENTLY` on live tables; config with before/after values; production DDL goes through the
   `database-migrations` skill. *Done:* change applied in a test environment, nothing else changed.
6. **Verify.** Re-run the same `EXPLAIN (ANALYZE, BUFFERS)`; confirm the planner uses the new
   index/plan, compare time and buffers, and watch writes and replication lag. If it is not
   meaningfully better (the source's working target: sub-100 ms for OLTP reads), revert it and go
   back to step 3. *Done:* before/after numbers side by side, or the change reverted.
7. **Document and keep watching.** Record decision, evidence and numbers; leave a monitoring query
   (index usage, lag, dead tuples) for the thing you changed. *Done:* the Output template is filled.

## Read the plan

| Pattern in `EXPLAIN (ANALYZE, BUFFERS)` | Usually means | Typical remedy |
|---|---|---|
| `Seq Scan` on a large table returning few rows | No usable index, or index defeated by a function/cast | B-tree / expression index; match types |
| `rows=1` estimated, `rows=50000` actual | Stale or insufficient statistics, correlated columns | `ANALYZE t`; `SET STATISTICS`; `CREATE STATISTICS` |
| `Nested Loop` with a large outer side | Misestimate pushed the planner to loops | Fix estimates first; index the inner join key |
| `Buffers: shared read` ≫ `hit` | Working set not cached, or reading far more than needed | Narrower/covering index; then memory |
| `Sort Method: external merge` | Sort spilled to disk | Index that provides the order, or `SET LOCAL work_mem` |
| `Index Scan` + many `Heap Fetches` | Index-only scan blocked by visibility map | VACUUM; covering `INCLUDE` |
| `Rows Removed by Filter` large | Index on the wrong column or order | Composite index: equality columns, then range |
| `loops=N` on a subplan | Correlated subquery runs per row | Join + aggregate, LATERAL, or window function |

Read `reference/postgres/performance.md` for the anatomy of a plan node, `reference/sql/optimization.md`
for MySQL and SQL Server plan commands, and `reference/optimizer/query-optimization.md` for the
rewrite catalogue.

## Decisions

### Index type

| Query pattern | Index | Example |
|---|---|---|
| `col = v`, `col > v`, `ORDER BY col` | B-tree (default) | `CREATE INDEX ON t (col)` |
| `a = x AND b > y` | Composite, equality first | `CREATE INDEX ON t (a, b)` |
| Same filter always present (`deleted_at IS NULL`, `status = 'pending'`) | Partial | `... (email) WHERE deleted_at IS NULL` |
| Query reads only a few extra columns | Covering | `... (email) INCLUDE (name, created_at)` |
| `lower(email) = ...`, `(data->>'k') = ...` | Expression | `... (lower(email))` |
| `jsonb @> '{}'`, `?`, arrays `@>`, `tsv @@ query` | GIN (`jsonb_path_ops` if only `@>`) | `... USING gin (col)` |
| `ILIKE '%term%'`, fuzzy match | GIN/GiST `gin_trgm_ops` (pg_trgm) | `... USING gin (col gin_trgm_ops)` |
| Ranges, overlap, geometry, nearest neighbour | GiST | `... USING gist (during)` |
| Huge append-only table, column correlated with insert order | BRIN | `... USING brin (created_at)` |
| Embeddings similarity | HNSW / IVFFlat (pgvector) | `... USING hnsw (embedding vector_cosine_ops)` |

Read `reference/optimizer/index-strategies.md` for column-order rules, MySQL equivalents and the
anti-pattern table; `reference/postgres/jsonb.md` for JSONB indexing choices.

### Data types (PostgreSQL)

| Use case | Use | Avoid | Why |
|---|---|---|---|
| Keys | `bigint GENERATED ALWAYS AS IDENTITY` | `int`, `serial`, random UUIDv4 as clustered-ish key | int overflows; v4 scatters inserts across the index |
| Public / distributed IDs | `uuid` (v7 when available, `gen_random_uuid()` otherwise) | `text` holding UUIDs | 16 bytes vs 37, validated |
| Strings | `text` (+ `CHECK (length(x) <= n)` if a limit is a rule) | `varchar(255)` by habit | same performance; the limit is then explicit |
| Timestamps | `timestamptz` | `timestamp` | stores an instant; no time-zone guessing |
| Money | `numeric(p,s)` sized for the domain, or integer minor units | `float`, `money` | exact arithmetic |
| Flags | `boolean` | `varchar`, `int` | three-valued only if NULL is meaningful |
| Semi-structured | `jsonb` | `json` (unless exact text must be kept) | indexable, de-duplicated keys |

Where `reference/sql/database-design.md` uses portable `SERIAL`/`VARCHAR`/`TIMESTAMP`, this table wins
for PostgreSQL.

### Which tool for the SQL problem

| Problem | Reach for | Reference |
|---|---|---|
| Latest / top-N per group, dedupe | `ROW_NUMBER()` (or `DISTINCT ON`), `LATERAL ... LIMIT n` | `sql/window-functions.md`, `sql/query-patterns.md` |
| Running totals, moving averages, period-over-period | `SUM/AVG OVER`, `LAG/LEAD`, frames | `sql/window-functions.md` |
| Hierarchies, bill of materials | `WITH RECURSIVE` with cycle guard | `sql/query-patterns.md` |
| Rows in A not in B | `NOT EXISTS` (never `NOT IN` with a nullable subquery) | `sql/query-patterns.md` |
| Insert-or-update | `INSERT ... ON CONFLICT ... DO UPDATE` | below, `sql/dialect-differences.md` |
| Paging deep lists | Keyset `WHERE (k, id) > ($1, $2)` | below, `optimizer/query-optimization.md` |
| Job queue in the database | `FOR UPDATE SKIP LOCKED` | below |
| Expensive repeated aggregate | Materialized view refreshed on a schedule | `sql/optimization.md` |
| Pivot / unpivot | `FILTER (WHERE ...)` / `crosstab` / `UNION ALL` | `sql/query-patterns.md` |

## Key patterns

```sql
-- Composite: equality first, then range.  Serves: WHERE status = 'pending' AND created_at > $1
CREATE INDEX CONCURRENTLY idx_orders_status_created ON orders (status, created_at);

-- Upsert (needs a UNIQUE constraint or index on the conflict target)
INSERT INTO settings (user_id, key, value) VALUES ($1, $2, $3)
ON CONFLICT (user_id, key) DO UPDATE SET value = EXCLUDED.value;

-- Keyset pagination: index (created_at, id); cost does not grow with page depth like OFFSET
SELECT id, created_at, name FROM products
WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT 20;

-- Queue: each worker claims one job without blocking the others
UPDATE jobs SET status = 'processing', started_at = now()
WHERE id = (SELECT id FROM jobs WHERE status = 'pending'
            ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED)
RETURNING *;

-- RLS: wrap the per-request lookup in a sub-SELECT so it runs once per query, not per row,
-- and index the policy column (orders.user_id)
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY orders_owner ON orders
  USING (user_id = (SELECT current_setting('app.user_id')::bigint));
-- Supabase form of the same rule: USING ((SELECT auth.uid()) = user_id)
```

Bad × good, from the sources:

```sql
-- BAD: correlated subquery executes once per order
SELECT o.id, (SELECT SUM(quantity) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
FROM orders o;
-- GOOD: aggregate once, join; supported by a covering index
SELECT o.id, COALESCE(agg.item_count, 0) AS item_count
FROM orders o
LEFT JOIN (SELECT order_id, SUM(quantity) AS item_count FROM order_items GROUP BY order_id) agg
  ON agg.order_id = o.id;
CREATE INDEX CONCURRENTLY idx_order_items_order_qty ON order_items (order_id) INCLUDE (quantity);
```

End-to-end slow-query fix (the loop of the Workflow on one query):

```sql
-- 1. Find it
SELECT query, calls, round(total_exec_time::numeric, 1) AS total_ms,
       round(mean_exec_time::numeric, 2) AS mean_ms, rows
FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 10;
-- 2. Baseline
EXPLAIN (ANALYZE, BUFFERS) SELECT id, total FROM orders WHERE customer_id = 42 AND status = 'pending';
--    -> Seq Scan on orders ... Rows Removed by Filter: 2099988 ... Execution Time: 412 ms
-- 3. One targeted change
CREATE INDEX CONCURRENTLY idx_orders_customer_pending ON orders (customer_id) WHERE status = 'pending';
-- 4. Verify the planner uses it and the time dropped
EXPLAIN (ANALYZE, BUFFERS) SELECT id, total FROM orders WHERE customer_id = 42 AND status = 'pending';
--    -> Index Scan using idx_orders_customer_pending ... Execution Time: 0.09 ms
-- 5. After bulk loads or big deletes, refresh statistics
ANALYZE orders;
```

## Health checks

```sql
-- Foreign keys without an index whose LEADING column is the FK column (deletes on the parent scan the child)
SELECT c.conrelid::regclass AS tbl, a.attname AS fk_column
FROM pg_constraint c
JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
WHERE c.contype = 'f' AND cardinality(c.conkey) = 1
  AND NOT EXISTS (SELECT 1 FROM pg_index i
                  WHERE i.indrelid = c.conrelid AND i.indkey[0] = c.conkey[1]);

-- Slow statements (requires pg_stat_statements in shared_preload_libraries)
SELECT query, calls, mean_exec_time FROM pg_stat_statements
WHERE mean_exec_time > 100 ORDER BY mean_exec_time DESC;

-- Dead tuples / autovacuum lag
SELECT relname, n_dead_tup, n_live_tup,
       round(100.0 * n_dead_tup / NULLIF(n_live_tup + n_dead_tup, 0), 2) AS dead_pct,
       last_autovacuum
FROM pg_stat_user_tables ORDER BY n_dead_tup DESC LIMIT 20;

-- Who is blocking whom
SELECT pid, pg_blocking_pids(pid) AS blocked_by, now() - xact_start AS xact_age, left(query, 100)
FROM pg_stat_activity WHERE cardinality(pg_blocking_pids(pid)) > 0;

-- Replication lag on the primary
SELECT client_addr, state, sync_state, pg_wal_lsn_diff(sent_lsn, replay_lsn) AS lag_bytes
FROM pg_stat_replication;
```

Read `reference/postgres/maintenance.md` for VACUUM, bloat, wraparound, every `pg_stat_*` view and the
daily/weekly/monthly/quarterly checklist; `reference/optimizer/monitoring-analysis.md` for alert
thresholds (PostgreSQL and MySQL).

## Baseline configuration

Starting point for a small OLTP server; values are examples to adjust, one at a time, with
measurement. `max_connections` and `shared_preload_libraries` need a **restart**; the rest apply with
`SELECT pg_reload_conf();`.

```sql
ALTER SYSTEM SET max_connections = 100;                          -- restart; put a pooler in front
ALTER SYSTEM SET work_mem = '8MB';                               -- per sort/hash node, per backend
ALTER SYSTEM SET idle_in_transaction_session_timeout = '30s';
ALTER ROLE app_user SET statement_timeout = '30s';               -- per role, not global: migrations and dumps need longer
ALTER SYSTEM SET shared_preload_libraries = 'pg_stat_statements'; -- restart, then:
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
REVOKE ALL ON SCHEMA public FROM PUBLIC;                         -- already the default from PG 15
```

Read `reference/optimizer/postgresql-tuning.md` (memory, planner, WAL, checkpoints, autovacuum,
locks, partitioning, a full `postgresql.conf`), `reference/postgres/performance.md` (16 GB example,
PgBouncer), `reference/optimizer/mysql-tuning.md` (InnoDB, `my.cnf`).

## Rules

**Do**
- Capture `EXPLAIN (ANALYZE, BUFFERS)` and timing **before** optimizing; compare after every change.
- Verify the planner actually uses a new index (plan + `pg_stat_user_indexes.idx_scan` later).
- `CREATE INDEX CONCURRENTLY` / `REINDEX ... CONCURRENTLY` / `DROP INDEX CONCURRENTLY` on live tables.
- `ANALYZE` after bulk loads, big deletes and restores.
- Keep autovacuum on; tune `autovacuum_vacuum_scale_factor` per high-churn table.
- Put a connection pooler (PgBouncer, pgpool-II, or the provider's) in front of many short-lived clients.
- Monitor replication lag and inactive replication slots.
- Bind parameters (prepared statements / driver placeholders) for every value: never concatenate input into SQL.
- Use set-based statements; filter early, aggregate late; handle NULLs explicitly (`COALESCE`, `IS DISTINCT FROM`, `NOT EXISTS`).
- Use `EXISTS` for existence checks, not `COUNT(*) > 0`.
- Create covering indexes only for frequent queries whose plan shows heap fetches as the cost.
- Test with production-scale data volume and realistic parameter values (skew matters).
- Use the `uuid` type for UUIDs, never `text`.
- When targeting one dialect, use its features (`DISTINCT ON`, `FILTER`, partial indexes in PostgreSQL); when portability is a requirement, say so and check `reference/sql/dialect-differences.md`.

**Don't**
- Optimize without a measured baseline, or make several changes at once (impact cannot be attributed).
- Disable autovacuum globally, or skip VACUUM on high-churn tables.
- Create indexes without the query pattern that needs them; create redundant or unused indexes; ignore their write cost.
- `SELECT *` in production queries (breaks index-only scans and column changes).
- Use cursors or row-by-row loops when a set-based statement works.
- Ignore data volume and cardinality when choosing a plan or index.
- Ignore replication lag alerts.
- Store large BLOBs in the database: put files in object storage and keep the key.
- Deploy index changes without verifying the planner uses them.
- Tune in production first; if writes slow down or replication lag rises after a change, revert it.

## Red flags

- "Add an index on every column in the WHERE" without a plan.
- A fix justified by cost units alone (`cost=`) with no `actual time`.
- `OFFSET 100000`; `NOT IN (SELECT ...)`; `WHERE date(created_at) = ...`; `lower(col)` with no expression index.
- `idle in transaction` sessions older than a minute; `SET work_mem = '1GB'` globally.
- `VACUUM FULL` or `CLUSTER` on a live table during business hours.
- Replication slot `active = false` and `retained_wal` growing.
- `xid_age` approaching `autovacuum_freeze_max_age` (200M default).
- Statistics reset yesterday and "unused" indexes about to be dropped.

## Where the detail lives

| Read | When |
|---|---|
| `reference/postgres/performance.md` | Plan anatomy, B-tree/GIN/GiST/BRIN examples, statistics, index-not-used, COUNT(*), pooling, 16 GB config |
| `reference/postgres/jsonb.md` | JSONB operators, path queries, GIN vs `jsonb_path_ops` vs B-tree expression, validation, migration |
| `reference/postgres/extensions.md` | pg_stat_statements, uuid-ossp, pg_trgm, PostGIS, pgvector, pgcrypto, postgres_fdw, pg_repack, TimescaleDB, by-use-case list |
| `reference/postgres/maintenance.md` | VACUUM variants, autovacuum, ANALYZE, bloat, `pg_stat_*` views, locks, wraparound, maintenance checklist |
| `reference/postgres/replication.md` | Streaming/sync/logical/cascading/delayed replication, failover, pg_auto_failover, Patroni, PgBouncer, HAProxy, PITR |
| `reference/sql/query-patterns.md` | CTEs, recursive CTEs, LATERAL, anti-joins, subquery rewrites, pivot/unpivot, set operations |
| `reference/sql/window-functions.md` | Ranking, running/moving aggregates, LAG/LEAD, frames, percentiles, cohorts, gap filling |
| `reference/sql/optimization.md` | Plans in PostgreSQL/MySQL/SQL Server, index maintenance, rewrites, partitioning, materialized views, hints |
| `reference/sql/database-design.md` | Normalization, keys, constraints, exclusion constraints, polymorphism, SCD2, soft delete, audit trigger |
| `reference/sql/dialect-differences.md` | PostgreSQL × MySQL × SQL Server × Oracle: identity, strings, dates, paging, booleans, JSON, upsert, types |
| `reference/optimizer/query-optimization.md` | Rewrite catalogue (before/after), CTE materialization, keyset pagination, red-flag table |
| `reference/optimizer/index-strategies.md` | Finding candidates, column order, covering/partial/expression/GIN/GiST, MySQL full-text, anti-patterns |
| `reference/optimizer/postgresql-tuning.md` | Memory, planner, parallelism, WAL/checkpoints, commit, autovacuum, timeouts, locks, partitioning, logging |
| `reference/optimizer/mysql-tuning.md` | InnoDB buffer pool, redo log, flushing, I/O, threads, slow log, performance_schema, partitioning, binlog |
| `reference/optimizer/monitoring-analysis.md` | Query/lock/IO monitoring, health checks and alert thresholds for PostgreSQL and MySQL |

Lines marked **[fix]** in the references correct the source (invalid SQL, removed columns, wrong
defaults); **[add]** marks extensions. Knowledge baseline: PostgreSQL 12–17 (notes for 18), MySQL 8.0/8.4.

## Without database access

If you cannot run SQL against the target (no credentials, only code), say so, write the exact
`EXPLAIN (ANALYZE, BUFFERS)` and catalog queries for the person to run, and mark every recommendation
as *unverified* until the output comes back. Reason from schema and query text only to rank
hypotheses, never to claim an improvement. A throwaway local server (`docker run -e
POSTGRES_PASSWORD=x -p 5432:5432 postgres:17`, or a native install on Windows/macOS/Linux) with
generated data (`generate_series`) is enough to check syntax and plan shape, not production timings.

## Output when implementing

1. Context: version, table sizes, target queries.
2. Baseline: query + `EXPLAIN (ANALYZE, BUFFERS)` excerpt + interpretation (bottleneck node and evidence).
3. Change: optimized query with inline comments, and/or index DDL with rationale, and/or config with before → after values.
4. Validation: the same plan after, before/after metrics (time, buffers, rows), index-usage check.
5. Impact and risks: write amplification, locks, replication, platform-specific notes.
6. Monitoring queries to keep after the change.

## Verify the skill worked

- Every recommendation cites a plan line or statistic; none rests on "usually faster".
- A before and an after plan exist for the same query and parameters, and the after shows the intended node.
- Only one variable changed between them; anything that did not help was reverted.
- DDL for live tables is concurrent or routed through `database-migrations`.
- The SQL runs on the stated version (no `pg_stat_bgwriter` checkpoint columns on 17, no `NOW()` in index predicates).
