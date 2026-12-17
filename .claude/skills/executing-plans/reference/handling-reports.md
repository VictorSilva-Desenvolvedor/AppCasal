# Handling an implementer report that isn't DONE (subagent-driven mode)

Read this every time an implementer returns anything other than `DONE`.

**DONE_WITH_CONCERNS** — the work is complete but the implementer flagged doubts.
Read the concerns before proceeding. Concerns about correctness or scope: address
them before review. Observations (e.g. "this file is getting large"): note them
(ledger) and proceed to review.

**NEEDS_CONTEXT** — information was missing. Provide it and re-dispatch.

**BLOCKED** — the implementer cannot complete the task. Assess the blocker:
1. Context problem → provide more context, re-dispatch with the same model.
2. Needs more reasoning → re-dispatch with a more capable model.
3. Task too large → break it into smaller pieces.
4. The plan itself is wrong → rule on the correction, ledger it
   (`Task <N>: Ruling: …`), re-dispatch with the ruling carried in the dispatch.

**Never** ignore an escalation or force the same model to retry without changes.
If the implementer said it is stuck, something needs to change.

If the implementer asks questions — before starting or mid-task — answer clearly
and completely, provide additional context if needed, and don't rush it into
implementation.
