# Reconcile — cross-plan coherence check before execution

Read this when running **reconcile**: stress-test that **all the finished task plans of a roadmap
cohere as a system** — that the seams promised by `depends-on` edges are honoured by the missions on
both sides — before start-roadmap executes anything. It produces **pushbacks, not suggestions**,
and never gold-plates plans that already fit together.

> **Silence is the expected outcome.** Plans whose seams line up, coverage is complete and terms
> agree get one line: `No discrepancies — the plans cohere.` Don't manufacture concerns.

## Where it sits

```
plan critique (writing-plans)  → ONE plan vs the domain model   (per task / coarse DAG, pre-plan)
reconcile                      → ALL plans vs EACH OTHER        (whole roadmap, pre-execution)  ← this
code-review                    → one task's diff vs critics     (post-implementation)
```

The roadmap-time critique saw only the coarse DAG; each task's critique saw only its own missions.
Neither reads the whole **set** of trackers together, so discrepancies that exist only *between*
plans slip through. Reconcile is the plan-level counterpart of an integration test. **Read-only and
advisory**: it never edits a plan, reshapes a task or blocks a run. **Standalone**: invoked
manually, typically after planning and before start-roadmap.

## Process

1. **Identify** the roadmap (name or path given, else list `docs/roadmaps/` and ask).
2. **Load** (skip missing files silently — don't flag them or offer to create them):
   - `roadmap.md` — Objective, tasks, every edge, and when present `## Open decisions`,
     `## Not yet specified`, `## Out of scope`;
   - every `plan: ✅` task's `docs/tasks/<slug>/progress-tracker.md` — **confirm it exists with
     missions; don't trust the flag** (`python scripts/pm.py roadmap <name>` flags this);
   - every planned task's `unresolved-questions.md`, where one exists (black boxes are exactly the
     assumptions that misbehave *across* plans);
   - the domain model that exists: `UBIQUITOUS_LANGUAGE.md`, `CONTEXT.md` (or `CONTEXT-MAP.md` +
     per-context files), `docs/adr/`, `docs/architecture/*` — to judge terms and seam ownership,
     not to re-critique each plan.
3. **Partial planning is fine** — reconcile only the planned subset. Tasks still `plan: ⬜` (or with
   no tracker) are reported as **"couldn't check"**; any seam touching one is **unverifiable**, not
   assumed fine.
4. **One read-only reconciler** — a single subagent holding the roadmap, all planned trackers and
   the domain files, told it is read-only and returns discrepancies as text. Isolation keeps the
   cross-plan analysis out of the main context. A very large roadmap *may* fan out one reconciler
   per seam, but the default is one reader for the whole set — the discrepancies live in the
   relationships. No subagents → do it yourself in one dedicated pass, writing nothing.

   **Fire only on a genuine cross-plan discrepancy:**

   1. **Broken seam / contract mismatch** — B `depends-on` A and B's missions consume a type,
      endpoint, table or interface A's missions never produce, or produce under another name/shape.
   2. **Coverage gap** — part of the Objective, or a seam implied by an edge, that **no** task's
      missions implement.
   3. **Overlap / duplication** — two tasks plan the same artifact (file, table, function,
      endpoint): a double build or a merge collision.
   4. **Ordering / edge defect** — an upstream mission needs an artifact produced only downstream
      (reversed or missing edge), grounded in the actual missions.
   5. **Cross-task terminology drift** — one concept, two names (`cancelOrder` vs `voidOrder`).
   6. **Conflicting assumptions** — incompatible beliefs about a shared entity or contract (soft- vs
      hard-delete, sync vs async on one boundary, different auth or ownership models).
   7. **The map contradicts the plans** — never fire on fog merely existing. Fire when a
      `## Not yet specified` patch is already covered by planned missions (it graduated and nobody
      cleared it); an `## Out of scope` item is implemented by a task (the boundary was crossed
      without redrawing the destination); an `## Open decisions` entry blocks a task that is
      nonetheless `plan: ✅` (say which missions would change if it resolves the other way); a
      `## Decisions` line points at an ADR or term that doesn't exist.
   8. **Black boxes that leak across tasks** — never fire on a UQ existing. Fire when a downstream
      task builds real logic on the answer an upstream task left open; two tasks park the same
      question with **different** placeholders; or a UQ's *If the answer differs* blast radius
      names work another task owns. Don't propose the answer — say which plans collide and that
      resolving it before execution is cheaper than after.

   Each finding: **What** (tasks/missions), **Discrepancy** (exact mismatch citing *both* sides:
   slug + mission each), **Why it matters** (concrete cost at execution, not taste), **Suggested
   resolution**.

   > *"**Broken seam.** `checkout-ui` (mission 2, "call POST /charges") depends-on `charge-api`, but
   > `charge-api`'s missions only plan `POST /payments` — no `/charges` endpoint is ever produced.
   > At execution `checkout-ui` builds against a route that doesn't exist. Rename `charge-api`'s
   > endpoint to `/charges`, or fix `checkout-ui` to call `/payments` — and align the glossary term."*

   **Not this critic's job**: single-plan domain conflicts (plan critique), implementation quality,
   tests, performance, style (`code-review`), reshaping or re-scoping tasks (create-task /
   extend-task).
5. **Surface findings — advisory, never blocking.** The user resolves each their way:
   - **Amend a tracker** (extend-task, or inline in that `progress-tracker.md`);
   - **Redraw an edge** in `roadmap.md` (add, remove, reverse);
   - **Rename to the canonical term** across affected trackers;
   - **Dismiss** — if the reason is load-bearing (a future reader would re-raise it otherwise),
     offer an ADR; skip ephemeral ("not now") and self-evident reasons.

   Always report the **"couldn't check"** list so the user knows the coverage, not just the
   findings. Clean result → one line (plus couldn't-check, if any) and stop. Don't pad it.

Done when: every planned tracker was read, each finding cites both sides, and coverage is stated.
