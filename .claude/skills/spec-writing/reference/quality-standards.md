# Spec quality standards

Read this while drafting (Phase 4). Apply the standards that fit the content
(Rule 6); each says what "good" looks like.

1. **Stakeholder context ("why this matters").** Who cares and why — end user,
   product and engineering. The implementer should understand the *value*, not just
   the mechanics.
2. **Verified current state.** What exists today, before any change: files, line
   numbers, observed behaviour. Add a verification date when the state can drift.
3. **Audit tables for landscape context.** When the change touches one member of a
   family (one worker, one endpoint, one service), show the whole family — what is
   already right, what needs work. Prevents tunnel vision and exposes related gaps.

   | Component | Has X | Has Y | Gap |
   |---|---|---|---|
   | Widget A | yes | no | Needs Y |
   | Widget B | no | yes | Needs X |
   | Widget C | yes | yes | None |

4. **Quantified impact.** Numbers, not adjectives: percentages, counts, money, time,
   row counts, before/after. "Several files" → "47 files across 12 directories";
   "improves performance" → "query from ~500 ms to ~50 ms (10×)". No numbers? Say so
   and say how to get them.
5. **Prioritized recommendations with rationale.** Tiers Critical / High / Medium /
   Low, one sentence of rationale per tier, plus the sequencing rationale — why this
   order.
6. **"What's working well" / "Do not touch".** For audits and refactors, state what is
   correct and must not change, so nobody "fixes" it into a regression.
7. **Dependency graph for multi-part work**, with the reason for the order:

   ```
   #1 Foundation ─┬─> #2 Core feature A
                  └─> #3 Core feature B ──> #4 Advanced feature
   #5 Independent (can start anytime)
   ```

8. **Schema, API shapes and data models.** Real SQL, real interfaces, real
   request/response shapes — close enough that the implementer makes zero design
   decisions. (PRD mode is the exception: decisions without code.)
9. **File reference table.** Full paths from repo root; line numbers for specific
   logic.

   | File | Change |
   |---|---|
   | `src/services/order.py` | Add expiry check |
   | `src/services/order.py:42` | Fix null handling in `get_by_id` |
   | `tests/test_order.py` | New tests for expiry |

10. **Testable acceptance criteria.** Numbered, pass/fail, no subjective language.
    - Good: "Orders older than 30 days return HTTP 410 for all 4 user roles"
    - Good: "Query time on the 10K-row table under 100 ms (EXPLAIN ANALYZE)"
    - Bad: "The feature works correctly" · Bad: "Edge cases are handled"
11. **Testing pyramid** — what to test at each layer and how many:

    | Layer | What | Count |
    |---|---|---|
    | Unit | `order_service.is_expired()` | +3 |
    | Integration | create order → expire → verify 410 | +2 |
    | E2E | login → view orders → see expired | +1 |

12. **Root-cause analysis** (bugs, quality issues). Why the problem exists, before the
    fix — so the fix can be validated and the same class of bug avoided elsewhere.
    The `systematic-debugging` skill finds it when it is unknown.
13. **Effort breakdown per component.** "~12h" → "2h schema + 3h service + 4h tests +
    3h frontend". Enables planning and splitting.
14. **Rollback strategy.** For anything touching data, infrastructure or shared state:
    how to undo. Even "revert the PR" is worth writing down.
15. **Non-functional requirements with numbers** (feature specs): performance
    (p95, throughput, data volume), security (authn, authz, data protection),
    scalability (concurrent users, peak handling, retention).
16. **Error-handling table** (feature specs): condition → status code → user message,
    covering at least invalid input, unauthenticated, forbidden, not found, conflict.
