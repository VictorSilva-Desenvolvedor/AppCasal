# Reverse mode (`--reverse`) — mine a spec from existing code

Read this for legacy, undocumented or inherited systems: documenting what exists,
onboarding, planning an enhancement, or extracting requirements from an
implementation. Hats: **Arch** (structure, data flows) and **QA** (observable
behaviour, edge cases). Read-only: this mode never edits code.

## Workflow

1. **Scope** — full system or one feature? Write the boundary down.
2. **Explore** — map the structure (searches below).
   *Checkpoint:* do not write until entry points, configuration and core modules have
   been read. If any remain unread, keep exploring.
3. **Trace** — follow data flows and request paths end to end
   (request → guard → controller → service → repository → database / external API).
4. **Document** — write observed requirements in EARS (`OBS-<AREA>-NNN`, see
   [ears-and-acceptance.md](ears-and-acceptance.md)), each with its code location.
5. **Flag** — everything you could not confirm goes into Uncertainties.

## Rules

- Ground every observation in code evidence and give its location (`path:line`).
- Separate **observed** facts from **inferences**; label inferences and say what
  would confirm them (a test, a log, asking an owner).
- Uncertainties get their own section — never smooth them over.
- Never skip the security pass or the error-handling pass.
- No spec before the exploration checkpoint is met.

## Searches (adapt globs to the stack)

Use the host's file-search and content-search tools, or `rg`/`git grep` (portable on
Windows, macOS, Linux).

| Area | What to find | Example patterns |
|---|---|---|
| Entry points | main/app/index | `**/main.{ts,js,py,go}`, `**/app.{ts,js,py}`, `**/index.{ts,js}`, `cmd/*/main.go` |
| Routes | controllers, route files | `**/routes/**`, `**/controllers/**`, `@Controller\|@Get\|@Post`, `router\.\|app\.get`, `@app\.route\|@router\.` |
| Models | entities, schemas, migrations | `**/models/**`, `**/schema*.{ts,js,py,sql}`, `**/migrations/**`, `@Entity\|class.*Model\|schema\s*=` |
| Business logic | services | `**/services/**`, `async.*function\|export.*class` |
| Auth | guards, middleware, JWT | `**/auth/**`, `**/guards/**`, `@Guard\|middleware\|passport\|jwt` |
| Validation | DTOs, validators, pipes | `**/dto/**`, `@IsString`, `zod\|pydantic\|Joi` |
| Error handling | exception filters, catch blocks | `ExceptionFilter`, `catch`, `except` |
| External calls | HTTP clients, SDKs | `fetch\(\|axios\.\|HttpService\|request\(\|requests\.`, `**/integrations/**`, `**/clients/**` |
| Config | env, config modules | `**/*.config.{ts,js}`, `**/.env*` (read names only, never copy values), `**/config/**`, `os\.environ\|config\[\|settings\.\|ConfigService` |
| Tests | tests reveal intended behaviour | `**/*.spec.ts`, `**/*.test.ts`, `**/test_*.py` |
| Background jobs | queues, cron, workers | `@Cron`, `Bull`, `Queue`, `celery`, `sidekiq` |
| Debt markers | known gaps | `TODO\|FIXME\|HACK\|XXX` |

Exclude tests, vendored code and caches (`__pycache__`, `node_modules`, `dist`) when
mapping the production surface; include tests when inferring intended behaviour.

## Analysis checklist

- **Structure:** stack identified · directory map · entry points · all modules/packages listed
- **API surface:** every endpoint · method and path · request/response formats · auth requirements
- **Data layer:** every model · relationships · migrations · validation rules
- **Business logic:** main flows traced · business rules · state transitions · external integrations
- **Security:** authentication method · authorization patterns · input validation · security config
- **Quality:** existing tests · coverage (if measurable) · error handling · logging patterns

Before finalizing: all endpoints documented? all models mapped? auth flow clear?
error responses documented? external dependencies listed? uncertainties flagged?

## Template — save as `specs/<project>_reverse_spec.md`

```markdown
# Reverse-Engineered Specification: <System/Feature>

## Overview
<High-level description based on the analysis>

## Architecture Summary
### Technology Stack
- Language: <e.g. TypeScript 5.x> · Framework: <NestJS 10.x> · Database: <PostgreSQL 15> · ORM: <Prisma 5.x>
### Module Structure
src/
├── auth/     # authentication (JWT, guards)
├── users/    # user CRUD
├── orders/   # order processing
└── common/   # shared utilities
### Data Flow
Request → Guard → Controller → Service → Repository → Database
                                   ↓
                             External APIs

## Observed Functional Requirements
### <Module>
**OBS-XXX-001** <Feature> — <EARS requirement> (`path:line`)

## Observed Non-Functional Requirements
### Security
- e.g. JWT signed with RS256 · bcrypt (12 rounds) · rate limit 100 req/min per IP
### Performance
- e.g. DB pool 10 connections · response timeout 30 s · pagination default 20, max 100
### Error Handling
| Code | Condition | Response |
|---|---|---|
| 400 | Validation failure | `{ error, details }` |
| 401 | Invalid/missing token | `{ error: "Unauthorized" }` |
| 404 | Not found | `{ error: "Not found" }` |
| 500 | Unhandled error | `{ error: "Internal server error" }` |

## Inferred Acceptance Criteria
### AC-001: <Feature>
Given <precondition> When <action> Then <result>   (inferred from <location>)

## Uncertainties and Questions
- [ ] What triggers order status transitions?
- [ ] Is soft delete implemented for users?
- [ ] Which external APIs are called?
- [ ] Are there background jobs?

## Recommendations
1. e.g. Add OpenAPI docs to controllers
2. e.g. PATCH endpoints lack input validation
3. e.g. Add request tracing
```

| Section | Purpose |
|---|---|
| Overview | High-level summary |
| Architecture | Stack, structure, data flow |
| Functional requirements | Observed EARS lines with locations |
| Non-functional | Security, performance, errors |
| Acceptance criteria | Inferred Given/When/Then |
| Uncertainties | Questions to clarify |
| Recommendations | Improvements found |

The example values are illustrations of the level of precision expected — replace
them with what you observed. Turning a reverse spec into new work? Feed its
Uncertainties into Phase 1–2 of issue mode. For a guided tour of the code instead of
a spec, use the `codebase-onboarding` skill.
