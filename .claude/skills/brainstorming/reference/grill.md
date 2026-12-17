# Grill mode — stress-test a plan or design

Use when the user wants their plan, design, or idea interrogated ("grill me", "poke holes in this", "stress-test my design", "devil's advocate"), or after a design doc exists and you want to find what it hasn't decided.

Interview the user relentlessly about every aspect of the plan until you reach a shared understanding. Walk down each branch of the design tree, resolving dependencies between decisions one by one (a decision that others depend on goes first). For each question, give your recommended answer.

- **One question at a time.** Wait for the answer before the next.
- **Explore instead of asking** when the codebase or material can answer it. Say what you looked at.
- **Track the tree.** Keep a running list of branches: open, resolved (with the answer), deferred. Show it when asked and at the end.
- **Stop condition:** every branch is resolved, explicitly deferred, or recorded as an assumption — or the user says stop. Close with the resolved decisions, the deferred ones, and what changes in the design doc.

## Brief before you ask

Assume the user did not write the code under discussion — an agent did — so every module is new to them until you have explained it in this session. Before the **first question on a branch** that touches such an area, brief, then ask. Build the picture in this order:

1. **The pieces** — the 2–4 concepts the decision rests on, each defined in one plain line. Name the domain thing ("a bot joins a workspace with a role"), not the code thing (`grant`, `#mutate`).
2. **How it works today** — walk one concrete case through the system: who does what, what gets checked, what happens. A small table or step diagram beats prose.
3. **What's wrong** — the symptom the user sees first, then the cause. If it splits into several problems, number them and say which one is the decision and which get fixed whatever is picked.
4. **What we're deciding** — one sentence. Then the question and its options.

Rules:

- **Every word in the question must already be explained.** A function name, flag, error code or internal term that the briefing did not introduce gets translated or cut. File references (`path:line`) are pointers for later, never the explanation.
- **Size it to the gap.** A full briefing for a module not yet explained this session; one line when it was. Never re-explain what is already explained.
- **Lead with one line saying what we're about to decide**, then the briefing, then the question. This is the one place a grill message doesn't open with the question itself.

## Presenting choices

When a question has options to pick from, the user should be able to choose without looking anything up. For **every** option:

1. **Say what changes** — one or two plain sentences on what happens differently for the user and the system: who can now do what, what users see, what gets easier or harder, when you'd pick it.
2. **Then show it in code** — a short, simplified snippet that makes the difference visible. Use only names the briefing already introduced; otherwise a tiny made-up example. A few lines, not a full implementation. Skip it when the sentence already makes the difference obvious. (Outside software: a two-line concrete scenario instead of code.)

Keep the language simple:

- No vague or buzzword-only terms ("more scalable", "cleaner", "decoupled", "idiomatic"). Say what actually happens instead: "adding a new payment type means editing one file instead of three".
- If a technical term is unavoidable, explain it in the same sentence.
- Make the options differ visibly — the snippets side by side should make the trade-off obvious.

Then give your recommendation and the one-line reason.

## Example (briefed question)

> **Deciding:** who may remove a bot from a workspace.
>
> *Pieces:* a **workspace** has members with roles (owner, admin, member); a **bot** joins a workspace like a member, with its own role.
> *Today:* any admin can remove any member — bots included — through the same "remove member" action; nothing records who added the bot.
> *What's wrong:* (1) an admin can remove a bot the owner depends on, silently; (2) nobody can tell who installed it. (2) gets fixed either way (we record the installer); (1) is the decision.
>
> **A — only the owner removes bots.** Admins see the bot but no remove button.
> ```
> canRemove(actor, bot) = actor.role == "owner"
> ```
> **B — admins can remove, owner gets notified.** Nothing is blocked; the owner learns about it.
> ```
> canRemove(actor, bot) = actor.role in ["owner","admin"]; notify(owner)
> ```
> **I'd pick B:** you said admins are trusted to manage members day to day, and the failure you care about is the silence, not the removal.

Bad version of the same question: "Should `grant#mutate` check `role >= ADMIN` for bot principals?" — every term unexplained, no options, no recommendation.
