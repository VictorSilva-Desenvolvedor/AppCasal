# Multi-PR delivery

Read when the plan says the work ships as several PRs and this run is standalone,
before building the task list. A return-to-caller run does not use this file: it
builds every unit on one branch and returns; its caller splits the PRs.

**Outcome:** every PR group of the plan ends the run **merged**, in an **open PR**,
**built and waiting** on a dependency, or **not yet built** because a start wait is
unmet — and the report names each wait. The only things left for a person are
confirming a deployment and merging (when merging was not granted).

A run handed one named group by a coordinator builds and ships only that group, from
the branch it was given, and returns that group's state.

## Group identity and state
Identity = the plan's file name (no extension) + the group label (the `PR<N>` that
starts the group's heading). The group's PR description carries one line
`Plan group: <plan path> <label>`; its branch name ends with
`<plan file name>-<label>` (lowercased). Match the label as a whole token (`PR1` never
matches `PR10`, another plan's `PR1` never matches this one).

- **merged** — a merged PR carries the identity;
- **open** — an open PR carries it;
- **built** — an unpublished branch carries it *and* holds the group's finished work
  (every unit present, verification passes). A branch without finished work is a
  build in progress: resume its unfinished units there;
- **unbuilt** — otherwise.

Squash merges leave no ancestry, so commit history is not evidence of a merge. Skip
merged and open groups; never rebuild a built one. A branch is visible only in the
checkout/session that made it: treat a group with no PR and no visible branch as
unbuilt only when no session for this plan (this run or an earlier one) may still be
building it — an earlier run's report names those sessions; if you cannot rule one
out, stop and report. Conflicting evidence → stop and report: rebuilding duplicates a
PR, skipping ships a hole.

## Which groups to build
Each group's `Waits on:` line names the PRs it waits on and the kind of wait:
- **Merge order only** does not stop building. A group using an earlier group's code
  is built on top of that group's built branch (starts once it is built). Groups
  sharing no code are built at the same time.
- **Needed before start** holds the group until met: a merge wait is met when that PR
  merges; a deployment wait only when the user confirms the deploy (nothing observes
  deploys).

Build and verify each group with the normal loop, against its own units and the
requirements they trace to. Treat the plan's `Deferred / Open Questions` entries as
open review items for the group; when the group settles one, remove its entry (and
the subsection/section once empty).

## Publishing in merge order
- **Stacked PRs allowed:** open the built groups as one stack, bottom to top in merge
  order (via `finishing-a-development-branch` with explicit stack intent, one layer
  per group with its units, marker line and any deploy dependency).
- **Not allowed** (e.g. squash merges + fresh branch from default per PR, no
  force-push): publish a group once every group it waits on has merged, on a fresh
  branch from the updated default carrying only that group's changes; later groups
  stay built. Before publishing rerun the group's final validation and code review on
  that branch; if the merged predecessor broke the group, rebuild instead and say so.

Each group's PR gets its own code review (with the plan path and group label), its
own final validation, and a description naming any deployment that must be live
before it merges. **Never merge past a deploy dependency on the user's behalf.**

## Waiting and resuming
If your tool can wake the session on a PR change, watch each PR a waiting group
depends on and continue when it merges. Otherwise end with the report; re-running this
skill on the same plan continues, because the state rules read what exists.

## Separate sessions
Some tools can start a separate long-lived session in its own checkout that outlives
this turn (delegated worktree tasks, cloud tasks). Not a subagent: a subagent ends
with its turn, while a group's PR needs hours of CI, review and merge. Where offered
and allowed by the tool's rules, hand each group to its own session and coordinate
from here:
- **A session receives:** the plan path, its group label, the branch it builds on, the
  marker convention, the user's constraints and publishing authority for this run
  (e.g. leave changes local, open no PR), and the instruction to build only that group
  and ship it within that authority. It inherits nothing else — an unpassed limit does
  not exist for it.
- **The coordinator** keeps group states, starts a group's session once the group it
  builds on is built and its start waits are met, and watches PRs the session cannot.
- A chain building on a branch the sessions cannot reach (a local branch from a cloud
  session) is built in the main thread.

Without such sessions, or when the rules require asking first, the main thread does
all of it.

## Report
Every group with its label and state (merged; open + link; built and waiting;
building in a session — where; blocked), what it still waits on, and for a blocked
group what only the user can do. All merged → say the plan is complete.
