# Per-tool migration workflows

Commands run the same on Windows, macOS and Linux; on Windows PowerShell write env vars
as `$env:DATABASE_URL` instead of `"$DATABASE_URL"`. Tool flags change between major
versions: confirm with `<tool> --help` before relying on one.

A recurring pitfall: most tools wrap each migration file in a transaction, and
`CREATE INDEX CONCURRENTLY` (and a `DO` block that `COMMIT`s) cannot run inside one.
Each section says how to handle that.

## Prisma (TypeScript/Node.js)

```bash
# Create migration from schema changes (dev)
npx prisma migrate dev --name add_user_avatar
# Apply pending migrations in production / CI
npx prisma migrate deploy
# Reset database (dev only — drops all data)
npx prisma migrate reset
# Generate client after schema changes
npx prisma generate
# Check which migrations are applied
npx prisma migrate status
```

Schema example:

```prisma
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String?
  avatarUrl String?  @map("avatar_url")
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")
  orders    Order[]

  @@map("users")
  @@index([email])
}
```

Custom SQL migration, for operations Prisma cannot express (concurrent indexes, data
backfills, NOT VALID constraints):

```bash
# Create an empty migration, then edit the SQL by hand
npx prisma migrate dev --create-only --name add_email_index
```

```sql
-- prisma/migrations/20240115000000_add_email_index/migration.sql
-- Prisma cannot generate CONCURRENTLY, so we write it manually.
-- Keep it the ONLY statement in this file so it is not run inside a transaction.
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_email ON users (email);
```

Pitfalls: never edit a `migration.sql` after it ran (checksum mismatch); a failed
migration must be resolved with `npx prisma migrate resolve --rolled-back <name>` or
`--applied <name>` after fixing the schema by hand.

## Drizzle (TypeScript/Node.js)

```bash
# Generate migration from schema changes
npx drizzle-kit generate
# Apply migrations
npx drizzle-kit migrate
# Push schema directly (dev only, no migration file — never against shared DBs)
npx drizzle-kit push
```

Schema example:

```typescript
import { pgTable, text, timestamp, uuid, boolean } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
```

Custom SQL: `npx drizzle-kit generate --custom --name=backfill_x` creates an empty file
to edit. Generated SQL separates statements with `--> statement-breakpoint`; review the
generated file before committing — Drizzle may emit a drop + add where you meant a
rename (it asks interactively; answer carefully). Concurrent indexes: run them in a
separate step outside the migrator (or in a migration that your runner executes without
a transaction).

## Kysely (TypeScript/Node.js)

Workflow with `kysely-ctl`:

```bash
kysely init                        # create config file (kysely.config.ts)
kysely migrate make add_user_avatar # create a new migration file
kysely migrate latest              # apply all pending migrations
kysely migrate down                # roll back the last migration
kysely migrate list                # show migration status
```

Migration file:

```typescript
// migrations/2024_01_15_001_create_user_profile.ts
import { type Kysely, sql } from 'kysely'

// IMPORTANT: always use Kysely<any>, not your typed DB interface.
// Migrations are frozen in time and must not depend on current schema types.
export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable('user_profile')
    .addColumn('id', 'serial', (col) => col.primaryKey())
    .addColumn('email', 'varchar(255)', (col) => col.notNull().unique())
    .addColumn('avatar_url', 'text')
    .addColumn('created_at', 'timestamp', (col) =>
      col.defaultTo(sql`now()`).notNull()
    )
    .execute()

  // Fine inline here: the table is new and empty. On an existing large table,
  // use sql`CREATE INDEX CONCURRENTLY ...` in its own non-transactional migration.
  await db.schema
    .createIndex('idx_user_profile_avatar')
    .on('user_profile')
    .column('avatar_url')
    .execute()
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropTable('user_profile').execute()
}
```

Programmatic migrator:

```typescript
import { Migrator, FileMigrationProvider } from 'kysely'
import { promises as fs } from 'fs'
import * as path from 'path'
// ESM only — CJS can use __dirname directly
import { fileURLToPath } from 'url'
const migrationFolder = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  './migrations',
)

// `db` is your Kysely<any> database instance
const migrator = new Migrator({
  db,
  provider: new FileMigrationProvider({ fs, path, migrationFolder }),
  // WARNING: only enable in development. Disables timestamp-ordering
  // validation, which can cause schema drift between environments.
  // allowUnorderedMigrations: true,
})

const { error, results } = await migrator.migrateToLatest()

results?.forEach((it) => {
  if (it.status === 'Success') {
    console.log(`migration "${it.migrationName}" executed successfully`)
  } else if (it.status === 'Error') {
    console.error(`failed to execute migration "${it.migrationName}"`)
  }
})

if (error) {
  console.error('migration failed', error)
  process.exit(1)   // non-zero exit so CI/deploy stops
}
```

## Django (Python)

```bash
python manage.py makemigrations                          # generate from model changes
python manage.py migrate                                 # apply
python manage.py showmigrations                          # status
python manage.py makemigrations --empty app_name -n description   # empty, for custom SQL / data
python manage.py sqlmigrate app_name 0016                # print the SQL before running it
```

Data migration (batched, terminates, uses the historical model):

```python
from django.db import migrations

def backfill_display_names(apps, schema_editor):
    # Historical model: never import the current model class in a migration.
    User = apps.get_model("accounts", "User")
    batch_size = 5000
    # Exclude rows the update cannot fix (empty username) or the loop never ends.
    pending = User.objects.filter(display_name="").exclude(username="").order_by("pk")
    last_pk = 0
    while True:
        batch = list(pending.filter(pk__gt=last_pk)[:batch_size])
        if not batch:
            break
        for user in batch:
            user.display_name = user.username
        User.objects.bulk_update(batch, ["display_name"], batch_size=batch_size)
        last_pk = batch[-1].pk

def reverse_backfill(apps, schema_editor):
    pass  # data migration: nothing to undo; the column is dropped by its own migration

class Migration(migrations.Migration):
    atomic = False  # commit per batch instead of one huge transaction (Postgres)
    dependencies = [("accounts", "0015_add_display_name")]

    operations = [
        migrations.RunPython(backfill_display_names, reverse_backfill),
    ]
```

`SeparateDatabaseAndState` — remove a field from the model without dropping it from the
database yet:

```python
class Migration(migrations.Migration):
    operations = [
        migrations.SeparateDatabaseAndState(
            state_operations=[
                migrations.RemoveField(model_name="user", name="legacy_field"),
            ],
            database_operations=[],  # don't touch the DB yet; drop in a later migration
        ),
    ]
```

Concurrent index on Postgres: `from django.contrib.postgres.operations import
AddIndexConcurrently` in a migration with `atomic = False`.

## golang-migrate (Go)

```bash
# Create migration pair (up + down)
migrate create -ext sql -dir migrations -seq add_user_avatar
# Apply all pending migrations
migrate -path migrations -database "$DATABASE_URL" up
# Roll back the last migration
migrate -path migrations -database "$DATABASE_URL" down 1
# Show current version (and whether it is dirty)
migrate -path migrations -database "$DATABASE_URL" version
# Force version (fix dirty state) — edits the version row only, runs no SQL
migrate -path migrations -database "$DATABASE_URL" force VERSION
```

Migration files. A file is sent as one multi-statement query (an implicit transaction),
so the concurrent index goes in its own pair:

```sql
-- migrations/000003_add_user_avatar.up.sql
ALTER TABLE users ADD COLUMN avatar_url TEXT;

-- migrations/000003_add_user_avatar.down.sql
ALTER TABLE users DROP COLUMN IF EXISTS avatar_url;

-- migrations/000004_index_user_avatar.up.sql
CREATE INDEX CONCURRENTLY idx_users_avatar ON users (avatar_url) WHERE avatar_url IS NOT NULL;

-- migrations/000004_index_user_avatar.down.sql
DROP INDEX CONCURRENTLY IF EXISTS idx_users_avatar;
```

Dirty state: the version is marked dirty when a migration fails midway. Inspect the
real schema, repair it by hand to match the last good version (or finish the failed
one), then `force` that version and re-run `up`.
