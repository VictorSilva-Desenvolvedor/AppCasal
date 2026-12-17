# GitHub layout — PRD → epic → issues → parallel agents

Read this when the team tracks work in **GitHub Issues** (the shared, visible source of truth:
humans and agents hand work back and forth, comments are the audit trail, no GitHub Projects API
needed). Same discipline as the local layout — DAG, parallel only when safe, trace every line of
code to a spec — with an epic in place of a roadmap and issues in place of trackers.

Principle: **no vibe coding — every line of code traces back to a specification**: brainstorm →
document → plan → execute → track. Requirements live in files, not heads.

| Local layout | GitHub layout |
|---|---|
| `docs/roadmaps/<name>/roadmap.md` | `.claude/epics/<name>/epic.md` (+ epic issue) |
| task `docs/tasks/<slug>/` | `.claude/epics/<name>/<N>.md` (+ task issue `#N`) |
| missions in the tracker | streams in `<N>-analysis.md` |
| `depends-on`, independent tasks | `depends_on`, `parallel`, `conflicts_with` |

| Operation | Local | GitHub |
|---|---|---|
| PRD, implementation plan, execution | ✅ | — |
| Task breakdown, progress updates | ✅ | ✅ on sync |
| Final deliverables | — | ✅ |

The source reports, from its own users and evals (unaudited): less context-switching time, 5–8
parallel tasks instead of 1, fewer bugs thanks to detailed breakdown before coding, and agents
with the workflow passing its PRD/issue/standup scenarios far more often than without it. Treat
these as motivation, not as a guarantee.

## Conventions (all phases)

```
.claude/
├── prds/<feature>.md                 PRD
└── epics/
    ├── <feature>/
    │   ├── epic.md                   technical epic
    │   ├── <N>.md                    tasks (001.md… before sync, issue number after)
    │   ├── <N>-analysis.md           parallel stream analysis
    │   ├── github-mapping.md         generated issue index (no frontmatter)
    │   ├── execution-status.md       active agents
    │   ├── neon-branches.txt, database.md   (optional, database isolation)
    │   └── updates/<N>/{progress.md, stream-<X>.md, execution.md}
    └── archived/<feature>/           merged epics
(.claude/context/ — project context docs, a separate system; untouched here)
```

The `.claude/` root is the source's default; any root works if you use it consistently (the
scripts read `.claude/`).

Frontmatter:

```yaml
# PRD
name: <feature>            # kebab-case, = filename
description: <one-liner>
status: backlog | active | completed
created: <ISO 8601>
# Epic
name: <feature>
status: backlog | in-progress | completed
created: <ISO 8601>
updated: <ISO 8601>
progress: 0%               # recalculated when tasks close
prd: .claude/prds/<feature>.md
github: https://github.com/<owner>/<repo>/issues/<N>   # set on sync
# Task
name: <Task Title>
status: open | in-progress | closed
created: <ISO 8601>
updated: <ISO 8601>
github: <issue url>        # set on sync
depends_on: []             # task/issue numbers that must finish first
parallel: true             # may run with tasks it doesn't conflict with
conflicts_with: []         # tasks touching the same files; never together
# Progress (updates/<N>/progress.md)
issue: <N>
started: <ISO 8601>
last_sync: <ISO 8601>
completion: 0%
```

Rules:

- **Real datetimes only**, never placeholder text: `date -u +"%Y-%m-%dT%H:%M:%SZ"` (PowerShell:
  `(Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")`; Python:
  `datetime.now(timezone.utc).strftime(...)`).
- **Update one frontmatter field** with an exact edit of that line (editor tool, or
  `sed -i.bak "/^<field>:/c\\<field>: <value>" <file> && rm <file>.bak` on GNU/BSD sed). Always bump
  `updated:`.
- **Strip frontmatter** for issue bodies with `python scripts/pm.py body <file>` (or
  `awk 'NR==1 && $0!="---" {fm=2} fm<2 && $0=="---" {fm++; next} fm>=2' <file>`). Never
  `sed '1,/^---$/d; 1,/^---$/d'`: on GNU sed it deletes the whole file and the issue gets an empty body.
- **Feature names**: kebab-case, lowercase letters/digits/hyphens, starts with a letter — else
  "❌ Feature name must be kebab-case. Example: user-auth, payment-v2".
- **Labels**: epics `epic`, `epic:<name>`, `feature`; tasks `task`, `epic:<name>`; bugs `bug`, `epic:<name>`.
- **Git**: one branch per epic `epic/<name>`; worktree at `../epic-<name>/` (sibling of the root),
  always from an up-to-date main (`git checkout main && git pull origin main && git worktree add
  ../epic-<name> -b epic/<name>`); commits inside epics `Issue #<N>: <description>`; **never
  `--force`**.
- **Repository safety check before any GitHub write** — refuse when `origin` points at a template
  or upstream repository you don't own (the source checked for its own template repo):

  ```bash
  remote_url=$(git remote get-url origin 2>/dev/null || echo "")
  [ -n "$remote_url" ] || { echo "❌ No origin remote"; exit 1; }
  # case "$remote_url" in *"<template-owner>/<template-repo>"*) echo "❌ origin is the template repo — git remote set-url origin <yours>"; exit 1;; esac
  REPO=$(echo "$remote_url" | sed 's|.*github.com[:/]||' | sed 's|\.git$||')
  ```
- **Auth**: don't pre-check; run `gh` and handle failure (`gh … || echo "❌ GitHub CLI failed. Run: gh auth login"`).
- **Issue number from a task file**: `grep 'github:' <file> | grep -oE '[0-9]+$'`.
- **Epic progress** = closed tasks × 100 / total tasks (task files are digits-only names, so
  `12-analysis.md` doesn't count); update the epic frontmatter whenever a task closes.

## 1. Plan — PRD, then epic

**Write a PRD** (trigger: "I want to build X", "create a PRD for X", "scope this out").
Preflight: `.claude/prds/<name>.md` exists → confirm overwrite; create `.claude/prds/`; validate
the name. **Brainstorm for real before writing** — ask: what problem does this solve? who is
affected? what does success look like? what's explicitly out of scope? what are the constraints
(tech, time, resources)? (`spec-writing` skill for the deep version.) Then:

```markdown
---
name: <feature>
description: <one-line summary>
status: backlog
created: <real datetime>
---

# PRD: <feature>

## Executive Summary
## Problem Statement
## User Stories
## Functional Requirements
## Non-Functional Requirements
## Success Criteria
## Constraints & Assumptions
## Out of Scope
## Dependencies
```

Quality gates before saving: no placeholder text; user stories carry acceptance criteria; success
criteria are measurable; out of scope is explicit. Then: "✅ PRD created: `.claude/prds/<name>.md`
— ready to create the technical epic? Say: parse the <name> PRD".

**Parse the PRD into an epic.** Preflight: PRD exists with valid frontmatter (name, description,
status, created); `epic.md` exists → confirm overwrite. Read the PRD fully, write:

```markdown
---
name: <feature>
status: backlog
created: <real datetime>
progress: 0%
prd: .claude/prds/<feature>.md
github: (set on sync)
---

# Epic: <feature>

## Overview
## Architecture Decisions
## Technical Approach
### Frontend Components
### Backend Services
### Infrastructure
## Implementation Strategy
## Task Breakdown Preview
## Dependencies
## Success Criteria (Technical)
## Estimated Effort
```

Constraints: **≤ 10 tasks** — simplicity over completeness; leverage existing functionality before
new code; mark parallelization opportunities in the preview. Then: "✅ Epic created — ready to
decompose? Say: decompose the <name> epic". Editing a PRD or epic: read first, targeted edits,
keep all frontmatter, bump `updated`.

## 2. Structure — decompose the epic

Preflight: `epic.md` valid; numbered task files already exist → list them and confirm deletion
before recreating; epic `completed` → warn first. Read the epic and analyse parallelism (what can
happen simultaneously without file conflicts?). Task types to consider: setup (environment,
scaffolding, dependencies), data (models, schemas, migrations), API (endpoints, services,
integration), UI (components, pages, styling), tests (unit, integration, e2e), docs (README, API
docs, changelog).

Creation strategy by size: < 5 tasks sequentially; 5–10 in 2–3 batches with parallel subagents;
> 10 analyse dependencies first, then parallel subagents (max 5 at once), dependent tasks after
their prerequisites. Subagent brief: "Create task files for epic <name>: [3–4 tasks]. Save to
.claude/epics/<name>/00N.md. Follow the task format exactly. Return the files created." No
subagents → create them sequentially yourself.

```markdown
---
name: <Task Title>
status: open
created: <real datetime>
updated: <same>
github: (set on sync)
depends_on: []
parallel: true
conflicts_with: []
---

# Task: <Task Title>

## Description
## Acceptance Criteria
- [ ] <observable criterion>
## Technical Details
## Dependencies
## Effort Estimate
- Size: XS/S/M/L/XL
- Hours: N
## Definition of Done
- [ ] Code implemented
- [ ] Tests written and passing
- [ ] Code reviewed
```

Numbering `001.md`, `002.md`…; files are renamed to issue numbers on sync, so express
dependencies only through `depends_on`, never by filename. Then append to the epic:

```markdown
## Tasks Created
- [ ] 001.md - <Title> (parallel: true/false)

Total tasks: N   Parallel: N   Sequential: N   Estimated total effort: N hours
```

Dependency rules: `depends_on` must finish first; `parallel: true` may run beside non-conflicting
tasks; `conflicts_with` (same files) never together; **circular dependencies are an error** —
`python scripts/pm.py validate` finds them. Then: "✅ Created N tasks — ready to push? Say: sync the
<name> epic".

## 3. Sync — push to GitHub

**Epic sync.** Preflight: `epic.md` exists; task files exist (else "❌ No tasks to sync. Decompose
the epic first."); safety check.

1. **Epic issue**: `gh issue create` has no `--json` — it prints the URL; take the number from it.
   ```bash
   body_file=$(mktemp); python scripts/pm.py body .claude/epics/<name>/epic.md > "$body_file"
   epic_url=$(gh issue create --repo "$REPO" --title "Epic: <name>" --body-file "$body_file" --label "epic,epic:<name>,feature")
   epic_number=$(echo "$epic_url" | grep -oE '[0-9]+$'); rm -f "$body_file"
   ```
   Write `github: $epic_url` into `epic.md` **right away**, so an interrupted sync never creates the
   epic twice.
2. **Task issues**: skip any task that already has a `github:` URL (re-runs after an interruption
   are safe). Sub-issues when `gh extension list | grep -q yahsan2/gh-sub-issue`
   (`gh sub-issue add "$epic_number" "$task_number" --repo "$REPO"`); without the extension the
   epic body's task list is the link. < 5 tasks sequentially; ≥ 5 parallel subagents in batches of
   3–4, **each with its own `mktemp` file** (never a shared `/tmp/task-body.md`). Per task: create
   with `--label "task,epic:<name>"`, take the number from the URL, write `github:` into that task
   file immediately — don't wait for the batch.
3. **Rename and remap**: `001.md → <issue>.md`, and rewrite every `depends_on` / `conflicts_with`
   to real issue numbers (whole-number matches only, e.g. `\b001\b`).
4. **Frontmatter**: `github:` and `updated:` (real datetime) in the epic and every task.
5. **Worktree** for the epic (conventions above), then the optional database branch
   (`bash scripts/neon-branch.sh create <name>`, [database.md](database.md)); stop if it exits non-zero.
6. **`github-mapping.md`** (generated, no frontmatter):
   ```markdown
   # GitHub Issue Mapping
   Epic: #<N> - https://github.com/<repo>/issues/<N>
   Tasks:
   - #<N>: <title> - https://github.com/<repo>/issues/<N>
   Synced: <datetime>
   ```

Output: `✅ Synced epic <name> — Epic #N, N sub-issues, worktree ../epic-<name>. Next: "start
working on issue <N>" or "start the <name> epic"`.

**Issue sync** (post progress as a comment). Preflight: `gh issue view <N> --json state`;
`updates/<N>/progress.md` exists; `last_sync` < 5 minutes ago → confirm. Gather `progress.md`,
`notes.md`, `commits.md` from `updates/<N>/` and post with `gh issue comment <N> --body-file <tmp>`:

```markdown
## 🔄 Progress Update - <date>
### ✅ Completed Work
### 🔄 In Progress
### 📝 Technical Notes
### 📊 Acceptance Criteria Status
### 🚀 Next Steps
### ⚠️ Blockers
---
*Progress: N% | Synced at <timestamp>*
```

Then update `last_sync` (progress) and `updated` (task) and add `<!-- SYNCED: <datetime> -->` to
the local files so the same update is never posted twice.

**Close an issue** (task complete): task file `status: closed`, `updated: <now>`; comment
"✅ Task completed — all acceptance criteria met." and `gh issue close <N>`; tick it in the epic
issue body (`gh issue view <epic> --json body -q .body` → replace `- [ ] #<N>` with `- [x] #<N>` →
`gh issue edit <epic> --body-file`); recalculate epic progress; delete this issue's database
branch if it had one (`neon-branch.sh cleanup <epic> --issue <N>`, no-op without Neon).

**Merge an epic.** Preflight: worktree exists; **block if it has uncommitted changes**; warn if task
issues are still open. Run the project's tests in the worktree (detect: `npm test`, `pytest`,
`cargo test`, `go test ./...`…). Then from the main checkout: `git checkout main && git pull origin
main && git merge epic/<name> --no-ff -m "Merge epic: <name>" && git push origin main`; database
cleanup (`neon-branch.sh cleanup <name>`; **non-zero → stop**, don't remove the worktree); `git
worktree remove ../epic-<name>`, `git branch -d epic/<name>`, `git push origin --delete
epic/<name>`; archive `.claude/epics/<name>` → `.claude/epics/archived/`; close the epic issue
("Epic completed and merged to main"); epic `status: completed`. Pushing to main is a shared-state
action: confirm with the user first if the repository's rules require review (see the
`finishing-a-development-branch` skill for the PR route).

**Report a bug against a completed issue** ("found a bug in issue 42"): read the original
(`gh issue view <orig> --json title,body,labels` + local file); write
`.claude/epics/<same-epic>/bug-<orig>-<slug>.md`:

```markdown
---
name: Bug: <short description>
status: open
created: <real datetime>
updated: <same>
github: (set on sync)
depends_on: []
parallel: false
conflicts_with: []
bug_for: <orig>
---

# Bug: <short description>

## Context
Found while working on / testing issue #<orig>: <original title>
## Description
## Steps to Reproduce
## Expected vs Actual
- Expected:
- Actual:
## Acceptance Criteria
- [ ] Bug is fixed
- [ ] Original issue #<orig> behaviour is unaffected
## Effort Estimate
- Size: XS/S
```

Create the issue with `--label "bug,epic:<epic>"`, body opening with `Fixes / follow-up to #<orig>`
(GitHub auto-links); write the number back and rename to `<new>.md`. Output: `✅ Bug issue created:
#<new> — linked to #<orig> — start fixing it: "start working on issue <new>"`. Reproduce it first
with the `bug-reproduction` skill when the cause isn't obvious.

## 4. Execute — parallel streams

**Issues aren't atomic**: "implement user authentication" is really database, service, API, UI and
tests — streams that can run at once in the same worktree, each agent in its own context while the
main conversation conducts.

**Analyse an issue.** Find the task file (`.claude/epics/*/<N>.md`, else search for
`github:.*issues/<N>`; none → "❌ No local task for issue #<N>. Run a sync first."). `gh issue view
<N> --json title,body,labels`. Ask: which files change? what can change simultaneously without
conflict? what depends on what? Common streams: database (schema, migrations, models), service
(business logic, data access), API (endpoints, validation, middleware), UI (components, pages,
styles), tests. Write `<N>-analysis.md`:

```markdown
---
issue: <N>
title: <title>
analyzed: <real datetime>
estimated_hours: <total>
parallelization_factor: <1.0-5.0>
---

# Parallel Work Analysis: Issue #<N>
## Overview
## Parallel Streams
### Stream A: <Name>
**Scope**: …  **Files**: …  **Can Start**: immediately  **Estimated Hours**: …  **Dependencies**: none
### Stream B: <Name>
**Scope**: …  **Files**: …  **Can Start**: after Stream A  **Dependencies**: Stream A
## Coordination Points
### Shared Files
### Sequential Requirements
## Conflict Risk Assessment
## Parallelization Strategy
## Expected Timeline
- With parallel execution: <max stream hours>h wall time
- Without: <sum>h
- Efficiency gain: <pct>%
```

Output: "✅ Analysis complete for issue #<N> — N parallel streams. Ready? Say: start issue <N>".

**Start an issue.** Preflight: issue exists and is open; task file found; analysis exists (else run
it first, or analyse then start); epic worktree exists (`git worktree list | grep epic-<name>`,
else "❌ No worktree. Sync the epic first."); if the issue writes to the database, give it its own
branch ([database.md](database.md)) and load `.env.issue-<N>` for this agent only.

1. Read the analysis: which streams start now, which wait.
2. `mkdir -p .claude/epics/<epic>/updates/<N>`; write `progress.md` (frontmatter above; read by
   issue sync and `in-progress`); task `status: in-progress`, `updated`; one
   `stream-<X>.md` per stream (`issue`, `stream`, `started`, `status: in_progress`; `## Scope`,
   `## Progress`).
3. Launch one agent per startable stream (parallel subagents; `dispatching-parallel-agents`
   skill). Brief:

   ```
   You are working on Issue #<N> in the epic worktree ../epic-<name>/.
   Your stream: <name>. Files you may modify: <patterns>. Work: <description>.
   1. Read .claude/epics/<epic>/<N>.md and <N>-analysis.md.
   2. Work ONLY in your files; need another file → note it in your progress file and wait.
   3. Commit often: "Issue #<N>: <specific change>". Never --force.
   4. Update .claude/epics/<epic>/updates/<N>/stream-<X>.md; mark status: completed when done.
   Database: if .env.issue-<N> exists, load DATABASE_URL and DATABASE_URL_UNPOOLED from it,
   otherwise use the worktree .env. Never edit the shared .env; never print a connection string.
   ```

   Streams with unmet dependencies are queued and launched as their dependencies complete. No
   subagents → run the streams one after another yourself, same file boundaries and commits.
4. `gh issue edit <N> --add-assignee @me --add-label "in-progress"`.
5. `updates/<N>/execution.md` with `## Active Streams`, `## Queued` (with what each waits on),
   `## Completed`.

Output lists each stream started or waiting, where to monitor (`updates/<N>/`) and "sync issue <N>"
for updates.

**Start a full epic.** Preflight: `epic.md` has `github:` (synced); `git status --porcelain` clean
(block if dirty); branch `epic/<name>` exists. Read every task file (`<N>.md` only), categorise:
**ready** (open, every dependency closed), **blocked**, **in progress** (has an execution file),
**complete**. Analyse ready tasks lacking an analysis; launch agents per the issue pattern —
**never two tasks at once when one lists the other in `conflicts_with` or either has
`parallel: false`**; queue the second until the first closes. Keep `execution-status.md` current;
as agents finish, launch what became free (`python scripts/pm.py next`).

**Agent coordination rules** (several agents in one worktree): only your stream's files; commit
often as `Issue #<N>: …`; before touching a shared file `git status <file>` — modified by another
agent → wait and pull first; sync through commits (`git pull --rebase origin epic/<name>` before new
file work); **conflicts are never auto-resolved** — report and pause; no `--force`; shared files
(types, config, package manifests) belong to one designated stream, others pull after its commit.
Agents share the worktree's database too — see [database.md](database.md).

## 5. Track — run the script, don't reconstruct

Deterministic reads run as a script — fast, consistent, no tokens spent guessing. From the project
root:

| User says | Run |
|---|---|
| "status", "overview" | `python scripts/pm.py status` |
| "standup", "what did we do", "morning update" | `python scripts/pm.py standup` |
| "list epics" | `python scripts/pm.py epic-list` |
| "show the X epic" | `python scripts/pm.py epic-show <name>` |
| "how far along is X" | `python scripts/pm.py epic-status <name>` |
| "list PRDs", "show backlog" | `python scripts/pm.py prd-list` |
| "PRD status", "which PRDs are parsed" | `python scripts/pm.py prd-status` |
| "search for X", "find issues about X" | `python scripts/pm.py search "<query>"` |
| "what's in progress", "active work" | `python scripts/pm.py in-progress` |
| "what's next", "what should I work on" | `python scripts/pm.py next` |
| "what's blocked", "any blockers" | `python scripts/pm.py blocked` |
| "validate", "is everything consistent" | `python scripts/pm.py validate` (exit 1 on errors) |
| first use (no `.claude/`) | `python scripts/pm.py init` |

`scripts/` is relative to this skill's folder; pass `--root <project>` when not running from the
project root. Script failed or output needs interpretation → then explain, but always run it first;
never guess what a status or standup would say.

## Example flow

```
"I want to build a notification system — where do we start?"  → brainstorm + PRD
"break down the notification-system epic"                      → task files with dependencies
"sync the notification-system epic to GitHub"                  → epic issue + sub-issues + worktree
"start working on issue 42"                                    → stream analysis + agents launched
"what's our standup for today?"                                → python scripts/pm.py standup
"merge the notification-system epic"                           → tests, merge, cleanup, archive
"found a bug in issue 42"                                      → linked bug issue
```
