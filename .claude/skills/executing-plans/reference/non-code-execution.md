# Non-code execution (knowledge-work plans)

Use when the plan carries `execution: knowledge-work`: a **production plan** for a
non-code deliverable (a synthesized document, study artifact, research write-up),
typically from `writing-plans`' approach-level flow. Uncommon; the code lifecycle
does not apply.

## What this skips
- No branch/worktree setup.
- No task list from implementation units; no subagent dispatch keyed on files.
- No test discovery, scenario completeness or system-wide test check.
- No incremental code commits, no `reference/shipping.md` (no PR, no CI).

## Execute
1. **Read the plan fully.** It is a decision artifact: which sources to read, how to
   mine each, how they combine, the deliverable's shape, and forks the user already
   confirmed. Honor those decisions.
2. **Read the sources it names** (PDFs, transcripts, docs, links). User-named
   resources are authoritative — read them, don't work from memory. A missing source
   is said plainly, never substituted.
3. **Synthesize and produce** the deliverable in the intended shape with the
   confirmed forks.
4. **Save and report.** Write it to a durable, repo-tracked location (default a
   sensible `docs/` subpath, or the path the user named) and report its absolute
   path. Whether to commit is the user's call: offer, don't force.

## Stay scoped
If producing the deliverable legitimately needs code (a script, config, data
transform), send that sub-step back through the normal code path so its safeguards
(test discovery, review, commit hygiene) apply. Never produce code silently under
this carve-out.

**Done when** the deliverable exists at the reported path, follows the plan's shape,
and every named source was read (or its absence reported).
