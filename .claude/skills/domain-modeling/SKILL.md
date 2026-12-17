---
name: domain-modeling
description: Use when the user wants to stress-test a plan against the project's domain language and documented decisions, sharpen terminology, or build a DDD-style ubiquitous language glossary. Grill mode interviews relentlessly one question at a time, challenges terms against CONTEXT.md, invents edge-case scenarios, cross-checks claims against the code, and updates CONTEXT.md / CONTEXT-MAP.md and ADRs inline as decisions crystallise. Glossary mode extracts domain terms from the conversation into UBIQUITOUS_LANGUAGE.md, flags ambiguities and synonyms and proposes canonical terms. Includes a stdlib word-budget gate for domain docs. Triggers - "domain model", "DDD", "ubiquitous language", "bounded context", "define domain terms", "build a glossary", "harden terminology", "grill me on this plan", "challenge my plan against our docs", "what do we call this", "update CONTEXT.md".
disable-model-invocation: true
---

# Domain Modeling

The *active* discipline of changing the domain model: challenging terms, inventing edge-case scenarios, and writing the glossary and decisions down the moment they crystallise. Merely *reading* `CONTEXT.md` for vocabulary is not this skill — any workflow can do that in one line. Reach for it when the model is changing, not just being consumed.

`disable-model-invocation: true` — run it when the user asks, not on your own initiative.

## Pick the mode

| Mode | Use when | Writes |
|---|---|---|
| `grill` (default) | A plan or design needs stress-testing against the domain and its decisions | `CONTEXT.md` / `CONTEXT-MAP.md` inline, ADRs when the bar is met |
| `glossary` | "Build a glossary", "define our terms", "ubiquitous language" from the current conversation | `UBIQUITOUS_LANGUAGE.md` + inline summary |

If the project already has `CONTEXT.md` and the user asks for a glossary, ask whether the terms go into `CONTEXT.md` instead — one source of truth, never two diverging.

## Find the domain docs (both modes)

Most repos have a single context:

```
/
├── CONTEXT.md
├── docs/
│   └── adr/
│       ├── 0001-event-sourced-orders.md
│       └── 0002-postgres-for-write-model.md
└── src/
```

If `CONTEXT-MAP.md` exists at the root, the repo has multiple contexts; the map points to each:

```
/
├── CONTEXT-MAP.md
├── docs/
│   └── adr/                          ← system-wide decisions
├── src/
│   ├── ordering/
│   │   ├── CONTEXT.md
│   │   └── docs/adr/                 ← context-specific decisions
│   └── billing/
│       ├── CONTEXT.md
│       └── docs/adr/
```

- `CONTEXT-MAP.md` exists → read it to find contexts; infer which one the topic belongs to, ask if unclear.
- Only a root `CONTEXT.md` → single context.
- Neither → create a root `CONTEXT.md` lazily when the first term is resolved. Create `docs/adr/` only when the first ADR is needed. Never create empty files up front.

Formats: **read `reference/context-format.md`** before writing `CONTEXT.md`/`CONTEXT-MAP.md`; `reference/glossary-format.md` for `UBIQUITOUS_LANGUAGE.md`; `reference/adr-format.md` for an ADR; `reference/doc-rules.md` for what a doc may hold and the budget gate.

## Mode `grill`

### The interview

1. Interview the user relentlessly about every aspect of the plan until you reach a shared understanding. Walk down each branch of the design tree, resolving dependencies between decisions one by one.
2. **One question at a time**, each with **your recommended answer**, then wait. Several questions at once is bewildering.
3. If a **fact** can be found by exploring the environment (filesystem, tools, codebase), look it up instead of asking. **Decisions** are the user's — put each one to them and wait.
4. Do not act on the plan until the user confirms shared understanding.

Example question: "Can an **Order** be partially cancelled, or only whole? I recommend whole-order only — `cancelOrder()` in `ordering/cancel.ts` already works that way and refunds are per **Invoice**. Which is it?"

### During the session

- **Challenge against the glossary.** When the user's term conflicts with `CONTEXT.md`, say so immediately: "Your glossary defines 'cancellation' as X, but you seem to mean Y — which is it?"
- **Sharpen fuzzy language.** Propose a precise canonical term for vague or overloaded words: "You're saying 'account' — do you mean the **Customer** or the **User**? Those are different things."
- **Discuss concrete scenarios.** Stress-test relationships with specific invented scenarios that probe edge cases and force precision about the boundaries between concepts (zero items, two currencies, the same customer in two contexts, an event arriving twice, a reversal after close).
- **Cross-reference with code.** When the user states how something works, check whether the code agrees and surface contradictions: "Your code cancels entire Orders, but you just said partial cancellation is possible — which is right?"
- **Update `CONTEXT.md` inline.** When a term is resolved, write it right there — don't batch. Edit the existing entry in place rather than appending; run the budget gate after writing. Keep implementation details out: only terms meaningful to domain experts.
- **Offer ADRs sparingly.** Only when all three hold: **hard to reverse**, **surprising without context**, **the result of a real trade-off**. Missing any one → skip. Use `reference/adr-format.md`; for the full ADR workflow (numbering script, index) use the `architecture-decision-records` skill.

Done when: the user confirmed shared understanding, every resolved term is in `CONTEXT.md`, every ADR offered was accepted or declined, and the budget gate passes.

## Mode `glossary`

1. **Scan the conversation** (and, if the user points at them, docs or code) for domain-relevant nouns, verbs and concepts.
2. **Identify problems**: the same word for different concepts (ambiguity); different words for the same concept (synonyms); vague or overloaded terms.
3. **Propose a canonical glossary** with opinionated term choices.
4. **Write `UBIQUITOUS_LANGUAGE.md`** in the working directory using `reference/glossary-format.md`.
5. **Output a summary inline**: terms added/changed, ambiguities flagged, the canonical choices you made and why.
6. Run the budget gate.

Re-running (same conversation or later): read the existing file, merge new terms into the existing tables in place, rewrite evolved definitions, delete terms that no longer exist, re-flag new ambiguities, rewrite the dialogue, re-run the gate (details in `reference/glossary-format.md`).

Done when: the file exists, every table row has a term, a one-sentence definition and aliases, there is a relationships list, a 3–5 exchange dialogue and a flagged-ambiguities section (or "none"), and the gate passes.

## Budget gate

```bash
python <path-to-this-skill>/scripts/check_docs.py --root .
```

Fails on over-budget files, prose lines over 60 words, `[DEPRECATED` markers and task slugs leaking into the docs. Defaults and overrides in `reference/doc-rules.md`. Tests: `python -m unittest discover -s <path-to-this-skill>/scripts`.

## Anti-patterns

- Asking several questions in one message, or asking the user for a fact the code answers.
- Acting on the plan before the user confirms shared understanding.
- Batching `CONTEXT.md` updates to the end of the session (they get lost or mis-remembered).
- Appending a second entry, a "new terms" section or a `[DEPRECATED]` marker instead of editing in place.
- Definitions that explain rationale, implementation paths or history; generic programming terms (timeout, array, endpoint) in the glossary.
- An ADR for an easy-to-reverse or obvious choice; rationale pasted into `CONTEXT.md` instead of an ADR link.
- Creating `CONTEXT.md`, `docs/adr/` or a glossary before there is anything to write.
- Keeping `UBIQUITOUS_LANGUAGE.md` and `CONTEXT.md` as two diverging sources.

## Verify the skill worked

- `git diff -- CONTEXT.md CONTEXT-MAP.md '**/CONTEXT.md' docs/adr UBIQUITOUS_LANGUAGE.md` shows only in-place edits for terms actually resolved.
- `python <skill>/scripts/check_docs.py --root .` exits 0.
- Every flagged ambiguity has a resolution; every new ADR meets all three criteria.
- The `improve-codebase-architecture` skill or a planning skill can now name modules with the new terms.
