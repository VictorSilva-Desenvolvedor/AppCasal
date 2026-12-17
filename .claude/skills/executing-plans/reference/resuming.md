# Resuming from an existing ledger (every mode)

This plan's workspace already has a ledger at `<workspace>/progress.md`.

- If the ledger's **first line names your plan file**, tasks with a
  `Task <N>: complete` line are DONE — do not redo or re-dispatch them; resume at
  the first task without one. Their commits exist in git even when your context
  no longer remembers making them: trust the ledger and `git log` over your
  recollection.
- A task whose last line is a **fix round** is mid-loop: resume the loop at the
  next round (`reference/fix-loop.md`).
- A task with a `Ruling:` or `⚠️` line but no `complete` line: re-read the brief,
  check `git log BASE..HEAD` for its commits, finish the completion contract.
- A ledger whose first line names a **different plan file** — or a stray ledger
  from another plan — is another plan's progress: leave it in place and start your
  own, fresh (the workspace script already gives each plan its own directory).
- The workspace was wiped (`git clean -fdx`): rebuild the completion lines from
  `git log` (commit subjects per task), write a ledger note that it was
  reconstructed, and continue.

Re-read the plan's Global Constraints and the ledger's rulings before the next
task — rulings are carried, not remembered.

When the input is a recovery request for a cross-model run (run id), see
`reference/cross-model.md` § Recovery: recovery never dispatches new work or
reruns completed verification.
