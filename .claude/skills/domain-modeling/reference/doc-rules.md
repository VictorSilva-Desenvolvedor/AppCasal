# Doc rules — keep domain docs small enough to read in full

Rules for every write to the domain and architecture docs (`CONTEXT.md`, `CONTEXT-MAP.md`, `UBIQUITOUS_LANGUAGE.md`, `docs/architecture/**`, `docs/adr/**`).

## What a doc may hold

- **A rule and one example.** A pattern is the rule plus one exemplar path. Never list every place it is used; `grep` finds those.
- **The current state only.** No task names, no "added in", no "X added three more", no dated update blocks. History lives in git and in the task's tracker.
- **No `[DEPRECATED]` entries.** When something stops being true, delete it. Git keeps the old version.
- **The why goes in an ADR.** A doc links it in one line (`see ADR-0007`). Write an ADR only when the decision clears the ADR bar ([adr-format.md](adr-format.md)); otherwise cut the rationale.
- **Nothing the code already says.** If reading the file is quicker than reading the doc entry, cut the entry.
- **Glossary terms are short.** At most two sentences in `CONTEXT.md` (one in `UBIQUITOUS_LANGUAGE.md`), plus the `_Avoid_:` line.

## How to edit

- **Edit in place, never append.** Find the closest existing entry and merge into it or replace it. A new section is the last resort.
- **Net zero near budget.** When a file is within 10% of its budget, every addition removes at least as many words.
- **Split by topic.** Architecture patterns live as `docs/architecture/<layer>/index.md` (one line per topic) plus one small file per topic. Read the index, then only the topics you need.

## Default budgets (words)

| File glob | Budget |
|---|---|
| `UBIQUITOUS_LANGUAGE.md` | 3000 |
| `**/CONTEXT.md` | 2000 |
| `CONTEXT-MAP.md` | 800 |
| `docs/architecture/tech-stack.md` | 1500 |
| `docs/architecture/*/index.md` | 300 |
| `docs/architecture/**/*.md` | 600 |
| `docs/adr/*.md` | 1000 (line-length, deprecated and task-name checks do not apply: ADRs record provenance by design) |
| any prose line (tables and fenced code exempt) | 60 |

A project overrides them with a JSON file (`{"max_line_words": 60, "files": {"CONTEXT.md": 1500}}`) passed as `--config`, or with a `doc_budgets:` block in `.ab-method/structure/index.yaml` if it uses that workflow.

## The gate

After any doc write, run from the project root (Python 3.8+, stdlib only, Windows/macOS/Linux):

```bash
python <path-to-this-skill>/scripts/check_docs.py --root .
```

It fails (exit 1) on: a file over budget; a prose line over the limit; a `[DEPRECATED` marker; a task/goal/roadmap slug (a hyphenated folder under `docs/tasks`, `docs/goals`, `docs/roadmaps`) named as a standalone word — inside a path or identifier it is fine. It skips `node_modules`, `.git`, build output, virtualenvs and the history folders themselves.

A doc write is not done until the check passes. If it fails, compact the failing file under these rules. An autonomous run that cannot get under budget without a judgment call reverts its doc change and records the proposed delta in its run report instead.

No Python? Count words with `wc -w CONTEXT.md` (PowerShell: `(Get-Content CONTEXT.md -Raw | Measure-Object -Word).Words`) and check the other rules by eye.
