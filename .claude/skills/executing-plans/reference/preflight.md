# The pre-flight scan (every mode)

Run it once, before Task 1 (before dispatching Task 1 in subagent-driven mode).
Write down what you checked **as you check it**.

Look for:
- tasks that contradict each other or the plan's Global Constraints;
- anything the plan explicitly mandates that the review rubric treats as a defect
  (a test that asserts nothing, verbatim duplication of a logic block);
- a consumer task whose expected interface differs from what the producer task
  declares (the plan's `Interfaces` blocks tell you where to look).

The scan's output is a **table, not a verdict**:
- one row for every pair of tasks that share a file or an interface — the two
  tasks, what one produces against what the other consumes, and what you found;
- one row for every task — whether its own text agrees with itself (the tests it
  specifies against the code it specifies, the files it creates against the files
  it later touches).

"The scan is clean" without those rows is not a scan you ran. A plan whose tasks
share nothing gets the single line `Pre-flight: no shared interfaces` (and still
the per-task rows when tasks are non-trivial).

Example row:

| Tasks | Produces → consumes | Found | Ruling |
|---|---|---|---|
| T2 → T5 | `parse(text) -> Doc` → `parse(text, strict)` | arity mismatch | T5 calls `parse(text)`; strictness is T5-local — spec §3 never asks for a flag — cost if wrong: one signature change |

Write the table to the ledger. Rule on everything you find before execution
begins — each finding against the plan text that mandates it, with the spec as the
binding authority (the plan is its argument) — and record each ruling beside its row. If the scan is clean,
proceed without comment. The review loop remains the net for conflicts that only
emerge from implementation. Each task's own text is checked again when you read its
brief.
