---
name: architecture-decision-records
description: Captures architectural decisions as numbered ADR markdown files (Nygard format, docs/adr/NNNN-title.md) with context, alternatives considered, consequences and an index README, and answers "why is it like this?" from existing ADRs. Detects decision moments in conversation, drafts the ADR, writes only after approval, and keeps status/supersession links current. Use when the user says "record this decision", "ADR this", "write an ADR", "we decided to…", "let's go with X", "X instead of Y because…", chooses between frameworks, libraries, databases, patterns or API styles, discusses trade-offs, supersedes or deprecates a past decision, or asks "why did we choose X?" or why the codebase is shaped this way.
---

# Architecture Decision Records

Capture architectural decisions **as they happen**, so they live next to the code
instead of in chat threads, PR comments or someone's memory. An ADR records the
*why*: what forced the decision, what was rejected, and what it costs.

## When to activate

- Explicit: "let's record this decision", "ADR this", "write an ADR".
- A choice between significant alternatives — framework, library, pattern,
  database, API design, auth strategy, deployment model.
- "We decided to…", "the reason we're doing X instead of Y is…".
- "Why did we choose X?" → **read** existing ADRs (workflow B).
- Planning, when architectural trade-offs are discussed — e.g. while using the
  `writing-plans`, `spec-writing` or `improve-codebase-architecture` skills.
- A previous decision is being reversed → new ADR that supersedes it (workflow C).

Not an ADR: variable naming, formatting, a one-off bug fix, anything reversible in
minutes with no ripple. See § Worth recording.

### Detection signals

**Explicit** — "Let's go with X", "We should use X instead of Y", "The trade-off is
worth it because…", "Record this as an ADR". → Draft immediately.

**Implicit** — two frameworks/libraries compared and a conclusion reached; a schema
design choice with stated rationale; monolith vs microservices, REST vs GraphQL; an
authn/authz strategy chosen; deployment infrastructure picked after evaluating
options. → **Suggest** recording one in a single line ("This looks like an ADR-worthy
decision — record it?"). Never create files without confirmation.

## Workflow A — capture a new ADR

1. **Initialize (first time only).** If the ADR folder doesn't exist, ask before
   creating it. Default `docs/adr/`; honour an existing convention
   (`doc/adr`, `docs/decisions`, `adr/`) if the repo has one. With consent create:
   the folder, `README.md` with the index header, and `template.md` (copy of
   [templates/adr-template.md](templates/adr-template.md)) for manual use.
   No consent → no files.
2. **Identify the decision** — the core architectural choice, in one sentence.
3. **Gather context** — the problem that prompted it, constraints, forces. Read the
   code/config involved instead of asking when you can.
4. **Document alternatives** — at least one real rejected option, each with pros,
   cons and a *specific* "why not". "We just picked it" is not a rationale; if there
   truly was no alternative, say why (e.g. mandated by the platform).
5. **State consequences** — positive, negative, risks with mitigation.
6. **Assign the number** — highest existing `NNNN` + 1 (gaps are fine, never reuse a
   number): `python scripts/adr.py next --dir docs/adr`.
7. **Confirm, then write.** Show the full draft. Only after explicit approval write
   `docs/adr/NNNN-kebab-title.md` (`python scripts/adr.py new "<title>" --status
   accepted` creates it from the template without overwriting; then fill it). If the
   user declines, discard the draft — no files.
8. **Update the index** — append the row to `README.md`, or regenerate it:
   `python scripts/adr.py index --dir docs/adr`.

Done when: the ADR file exists, the index lists it, and its status is right.

## Workflow B — answer "why did we choose X?"

1. No ADR folder → "No ADRs found in this project. Would you like to start recording
   architectural decisions?"
2. Otherwise scan the index (`README.md`) for relevant entries; if the index is
   missing or stale, search the ADR files directly (`rg -i "<term>" docs/adr`).
3. Read the matches and present **Context** and **Decision** (plus status — say so
   if it was superseded, and follow the link to the current one).
4. No match → "No ADR found for that decision. Would you like to record one now?"
   If the answer can be reconstructed (git log, PR), offer to backfill it (marked).

## Workflow C — change an existing decision

- **Never rewrite an accepted ADR's decision.** Write a new ADR; set the old one's
  status to `superseded by ADR-NNNN` and add a link both ways ("Supersedes
  ADR-0002"). Update both rows in the index.
- No longer relevant (feature removed) → status `deprecated`, with one line saying why.
- Typos and clarifications in an accepted ADR are fine; changes of substance are not.

## Format

Lightweight ADR after Michael Nygard, adapted for AI-assisted work — full skeleton
in [templates/adr-template.md](templates/adr-template.md):

```markdown
# ADR-NNNN: [Decision Title]

**Date**: YYYY-MM-DD
**Status**: proposed | accepted | deprecated | superseded by ADR-NNNN
**Deciders**: [who was involved]

## Context            — 2–5 sentences: situation, constraints, forces
## Decision           — 1–3 sentences, stated plainly
## Alternatives Considered
### Alternative 1: [Name] — Pros / Cons / Why not
## Consequences
### Positive · ### Negative · ### Risks (with mitigation)
```

Layout:

```
docs/adr/
  README.md                    ← index of all ADRs
  0001-use-nextjs.md
  0002-postgres-over-mongo.md
  0003-rest-over-graphql.md
  template.md                  ← blank template for manual use
```

Index:

```markdown
# Architecture Decision Records

| ADR | Title | Status | Date |
|-----|-------|--------|------|
| [0001](0001-use-nextjs.md) | Use Next.js as frontend framework | accepted | 2026-01-15 |
| [0002](0002-postgres-over-mongo.md) | PostgreSQL over MongoDB for primary datastore | accepted | 2026-01-20 |
| [0003](0003-rest-over-graphql.md) | REST API over GraphQL | accepted | 2026-02-01 |
```

## Lifecycle

```
proposed → accepted → [deprecated | superseded by ADR-NNNN]
```

- **proposed** — under discussion, not committed.
- **accepted** — in effect and being followed.
- **deprecated** — no longer relevant (e.g. feature removed).
- **superseded** — a newer ADR replaces it; always link the replacement.

## What makes a good ADR

| Do | Don't |
|---|---|
| Be specific — "Use Prisma ORM", not "use an ORM" | Record trivial decisions (naming, formatting) |
| Record the why — rationale beats the what | Write essays — Context over 10 lines is too long |
| Include rejected alternatives | Omit alternatives — "we just picked it" is not a rationale |
| State consequences honestly — every decision costs something | Backfill without marking it — note the original date and "recorded retroactively" |
| Keep it readable in 2 minutes | Let ADRs go stale — superseded ones link their replacement |
| Present tense — "We use X", not "We will use X" | Edit the decision of an accepted ADR — supersede it |

Bad × good decision line:
- Bad: "We will probably use some kind of queue for this."
- Good: "We use PostgreSQL `LISTEN/NOTIFY` for job fan-out instead of Redis Streams,
  because we already run Postgres and peak load is < 50 msg/s."

## Worth recording

| Category | Examples |
|---|---|
| Technology choices | framework, language, database, cloud provider |
| Architecture patterns | monolith vs microservices, event-driven, CQRS |
| API design | REST vs GraphQL, versioning strategy, auth mechanism |
| Data modeling | schema design, normalization, caching strategy |
| Infrastructure | deployment model, CI/CD pipeline, monitoring stack |
| Security | auth strategy, encryption approach, secret management |
| Testing | test framework, coverage targets, E2E vs integration balance |
| Process | branching strategy, review process, release cadence |

Rule of thumb: worth an ADR if reversing it would take more than a day or would
surprise a new team member.

## Integration with other work

- **Planning**: when a plan proposes an architectural change, suggest an ADR (the
  `writing-plans` and `spec-writing` skills).
- **Code review**: flag PRs that introduce architectural changes without an ADR
  (the `code-review` skill).
- **CI (optional)**: `python scripts/adr.py index --check --dir docs/adr` fails when
  the index is out of date.

## Verify

- [ ] The user approved the draft before any file was written.
- [ ] File name `NNNN-kebab-title.md`, number not reused, heading `# ADR-NNNN: …` matches.
- [ ] At least one alternative with a specific "why not".
- [ ] Negative consequences are not empty.
- [ ] Index row present (or `adr.py index --check` exits 0).
- [ ] Superseded/deprecated ADRs link both ways.

`scripts/adr.py` is stdlib-only (Windows/macOS/Linux) and tested by
`python -m unittest discover -s scripts`. Without Python, do steps 6–8 by hand: list
the folder, take the highest number + 1, copy the template, add the index row.
