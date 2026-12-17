# UBIQUITOUS_LANGUAGE.md format (mode `glossary`)

Write `UBIQUITOUS_LANGUAGE.md` in the working directory (project root unless the user names another place) with this structure:

```md
# Ubiquitous Language

## Order lifecycle

| Term        | Definition                                              | Aliases to avoid      |
| ----------- | ------------------------------------------------------- | --------------------- |
| **Order**   | A customer's request to purchase one or more items      | Purchase, transaction |
| **Invoice** | A request for payment sent to a customer after delivery | Bill, payment request |

## People

| Term         | Definition                                  | Aliases to avoid       |
| ------------ | ------------------------------------------- | ---------------------- |
| **Customer** | A person or organization that places orders | Client, buyer, account |
| **User**     | An authentication identity in the system    | Login, account         |

## Relationships

- An **Invoice** belongs to exactly one **Customer**
- An **Order** produces one or more **Invoices**

## Example dialogue

> **Dev:** "When a **Customer** places an **Order**, do we create the **Invoice** immediately?"
> **Domain expert:** "No — an **Invoice** is only generated once a **Fulfillment** is confirmed. A single **Order** can produce multiple **Invoices** if items ship in separate **Shipments**."
> **Dev:** "So if a **Shipment** is cancelled before dispatch, no **Invoice** exists for it?"
> **Domain expert:** "Exactly. The **Invoice** lifecycle is tied to the **Fulfillment**, not the **Order**."

## Flagged ambiguities

- "account" was used to mean both **Customer** and **User** — these are distinct concepts: a **Customer** places orders, while a **User** is an authentication identity that may or may not represent a **Customer**.
```

## Rules

- **Be opinionated.** When multiple words exist for the same concept, pick the best one and list the others as aliases to avoid.
- **Flag conflicts explicitly.** If a term is used ambiguously in the conversation, call it out in "Flagged ambiguities" with a clear recommendation.
- **Only include terms relevant for domain experts.** Skip the names of modules or classes unless they have meaning in the domain language.
- **Keep definitions tight.** One sentence max. Define what it IS, not what it does — no rationale, implementation paths or history.
- **Stay within budget** (3000 words by default) — run the gate in [doc-rules.md](doc-rules.md) and compact until it passes.
- **Show relationships.** Use bold term names and express cardinality where obvious.
- **Only include domain terms.** Skip generic programming concepts (array, function, endpoint) unless they have domain-specific meaning.
- **Group terms into multiple tables** when natural clusters emerge (by subdomain, lifecycle or actor). Each group gets its own heading and table. If all terms belong to one cohesive domain, one table is fine — don't force groupings.
- **Write an example dialogue.** A short conversation (3–5 exchanges) between a dev and a domain expert that shows the terms interacting naturally, clarifies boundaries between related concepts and uses terms precisely.
- **Escape pipes.** A `|` inside a definition breaks the table; write `\|` or rephrase.

A technical domain is still a domain — the dialogue can be about infrastructure:

> **Dev:** "How do I test the **sync service** without Docker?"
>
> **Domain expert:** "Provide the **filesystem layer** instead of the **Docker layer**. It implements the same **Sandbox service** interface but uses a local directory as the **sandbox**."
>
> **Dev:** "So **sync-in** still creates a **bundle** and unpacks it?"
>
> **Domain expert:** "Exactly. The **sync service** doesn't know which layer it's talking to. It calls `exec` and `copyIn` — the **filesystem layer** just runs those as local shell commands."

## Re-running

When invoked again (same conversation or later):

1. Read the existing `UBIQUITOUS_LANGUAGE.md`.
2. Incorporate new terms into the existing tables — edit in place, never append a duplicate or a "new terms" section.
3. Rewrite definitions whose meaning evolved; delete terms that no longer exist (no deprecated markers).
4. Re-flag any new ambiguities.
5. Rewrite the example dialogue to incorporate new terms.
6. Run the budget gate.

## Glossary vs CONTEXT.md

Both hold the same kind of entry. `UBIQUITOUS_LANGUAGE.md` is a one-shot table extracted from a conversation; `CONTEXT.md` is the living, per-context model the `grill` mode maintains. If the project already has `CONTEXT.md`, ask whether to write terms there instead of creating a second source of truth; never keep both diverging.
