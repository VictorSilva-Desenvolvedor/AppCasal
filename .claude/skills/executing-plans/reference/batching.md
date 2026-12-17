# Batching small same-shape work (subagent-driven mode)

**Batch small same-shape work.** When the plan lists several tasks that are each a
small, independent edit of the same kind — the same one-line fix, constant change,
or field addition repeated across files — do not dispatch one subagent per task.
Compose ONE dispatch brief listing every file and its change, send the whole batch
to a single subagent, and review its diff as one unit.

Reserve one-dispatch-per-task for work that needs its own judgment, its own tests,
or its own review surface.

Why: every dispatched worker pays a context ramp-up before its first write; a unit
too small to outweigh its own ramp-up belongs in a batch (or inline).

Checks that keep a batch honest:
- The brief lists **every** file with its exact change; the task reviewer checks
  the diff file by file against that list — a listed file the diff never touches
  is a Missing finding (see `templates/task-reviewer-prompt.md`).
- Batch only edits that are truly the same shape. One file needing a judgment call
  leaves the batch and gets its own dispatch.
- Good: "rename `getUser` → `fetchUser` in these 7 call sites". Bad: "fix the 7
  TODOs" (seven different judgments).
