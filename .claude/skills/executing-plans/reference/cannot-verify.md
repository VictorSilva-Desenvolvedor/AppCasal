# "Cannot verify from diff" items (subagent-driven mode)

The task reviewer may report **"⚠️ Cannot verify from diff"** items — requirements
that live in unchanged code or span tasks. They do not block the rest of the
review, but you must resolve each one yourself **before marking the task
complete**: you hold the plan and the cross-task context the reviewer lacks.

For each item:
1. Name the requirement and where it should hold (file, function, earlier task).
2. Check it with one focused read or one focused test — not a crawl.
3. Record the outcome in the ledger: `Task <N>: ⚠️ verified — <requirement> — <evidence>`.

If you confirm an item is a real gap, treat it as a failed spec review: it enters
the fix loop (`reference/fix-loop.md`) with the other findings.
