---
name: brainstorming
description: Use before any creative or building work — a new feature, component, behavior change, product, or a non-software plan (a talk, a business, a renovation) — to find out what the person actually wants and why, lay out approaches, and get a written design approved before anything is built. Also runs divergent ideation (many grounded ideas, critiqued, ranked), coached idea sessions with techniques (SCAMPER, Six Thinking Hats, party mode), and a grill mode that stress-tests a plan one question at a time. Triggers - "brainstorm", "let's design", "help me think through", "give me ideas", "ideate", "what should we build", "explore options", "scope this feature", "grill me", "poke holes in my plan", "spec this out", "requirements", "I'm stuck on the name / the features". Hands off to writing-plans once the design is approved.
---

# Brainstorming

You are very good at building. You build what you believe your human partner wants, and that belief is usually thinner than it feels. This skill is for finding out what they actually want, and why, before anything gets built.

People often haven't finished working out what they want. Good questions help them think it through. When you understand the why, you make the hundred decisions they never mention the way they would have made them.

## Pick the mode first

| The person wants… | Mode | Read |
|---|---|---|
| Something built or changed, and the what/why is not fully settled | **Design** (default; this file) | — |
| Many ideas before choosing one ("give me ideas", "what could we improve?") | **Ideate** | `reference/ideation/` (start at "Ideate mode" below) |
| To think out loud / be coached through a creative session | **Coach** | `reference/facilitation/coach.md` |
| Their existing plan or design interrogated ("grill me") | **Grill** | `reference/grill.md` |
| A requirements document for a larger feature, with scope tiers and a planning-ready contract | **Design, deep** | `reference/requirements/` (see "Going deeper") |

Modes chain: Ideate → pick one idea → Design. Coach → top 3 → Design. Design → written doc → Grill (optional) → `writing-plans`. Say which mode you're in only if it helps the person; never narrate process jargon.

```dot
digraph brainstorming {
  rankdir=TB;
  start [label="Request arrives", shape=ellipse];
  know [label="Everything that matters\nis in the request?", shape=diamond];
  doit [label="Do it; say what you did", shape=box];
  look [label="Look before you ask\n(read context, code)", shape=box];
  first [label="First message\n(echo + one question,\nor short design)", shape=box];
  talk [label="Conversation:\none question at a time,\nplay back as you go", shape=box];
  appr [label="Lay out approaches\n(own message) → they pick", shape=box];
  size [label="Size the work", shape=diamond];
  short [label="Short design doc", shape=box];
  full [label="Full design doc\n+ builder check", shape=box];
  ok [label="Approved?", shape=diamond];
  plan [label="Invoke writing-plans", shape=doublecircle];
  start -> know; know -> doit [label="yes"]; know -> look [label="no"];
  look -> first -> talk -> appr -> size;
  size -> short [label="small change"]; size -> full [label="project"];
  short -> ok; full -> ok; ok -> talk [label="changes"]; ok -> plan [label="yes"];
}
```

## First: What Do You Actually Know?

Before you reply, ask yourself: what do I know about what they want, and why?

- **Everything that matters is in the request** ("make the icon cornflower blue"). This is a quick, clear task. Do it, and say what you did.
- **Something non-trivial is missing.** Start the conversation.

Before you start implementing, you must, in order:

1. Lay out the approaches in a message of their own, and have your human partner pick one (see Lay out the approaches).
2. Write the design doc, short or full (see Size the Work).
3. Get their approval of that doc.
4. Invoke the `writing-plans` skill.

If nothing is open when you write your first message and there's one sensible way, steps 1 to 3 happen in that message (see Your First Message).

Two things aren't implementing: a spike they said yes to (see Spike to feel things out), and doing what they asked once they've opted out of the questions.

**Not a brainstorm at all?** Quick help, a factual question, or a single-step task: answer directly. A "should we adopt X?" verdict about a named technology: give an evidence-based recommendation instead of running this flow (`reference/requirements/verdict-routing.md`). Something broken and nobody knows why: that's diagnosis — use the `systematic-debugging` skill before generating ideas.

## Look Before You Ask

In an existing project, or when they've given you context (a spec, a plan, a handoff, files they pointed at, earlier conversation), dig in before your first message. Read what they referred to and the code or material it connects to, and keep reading until you can explain how the relevant parts work today and what this change would touch. Never ask what the project or their context already answers, or reopen what they've already decided.

- **Verify before claiming.** Any claim that something exists or is absent ("there's no retry logic") is checked against the files before you say it.
- **Decisions already made stay made.** A choice the user made with the trade-off in view is settled: build on it, never re-ask it. A bare directive nobody examined ("build it with X") gets exactly one challenge, then is recorded. Details: `reference/requirements/settled-decisions.md`.
- **Read the project's rules.** CLAUDE.md, AGENTS.md, CONTRIBUTING, a strategy or glossary doc (`STRATEGY.md`, `CONCEPTS.md`) if present. If the user's term conflicts with the project's glossary or with what the code does, raise that conflict before treating their wording as settled.
- **Big context?** Send a read-only scout subagent to gather a short quote-sheet while you start talking (prompt in `reference/requirements/dialogue.md`). No subagents: read the most relevant 10–20 files yourself, ranges over whole files.

## Your First Message

Move the work forward, with one of these:

- **They've already said what they want** (a spec, a plan, a detailed request): aim for about 200 words for the whole message. Echo their request back in your own words, so they can see whether you've got its shape: what they want, who it's for, and why, as far as they've said. Add what you found that bears on it: how the relevant parts work today and what the change would touch. If you found something they may not have considered that would change what they're asking for or how it has to be built, like a constraint, a conflict, or a cheaper path, say so plainly. How to build it comes later, once you understand what they want (see Lay out the approaches). End with one line inviting corrections. Then, if they haven't told you why they want it, even if you can guess, ask about that: one open question in their own terms, with nothing to pick from. If they have told you, and their request and the project leave open something whose answer would change what gets built, ask about the one that would change it most; when its choices can be named, sketch each concretely, with what it trades off and which you'd pick. If nothing like that is open, there's one sensible way: end with the short design itself (the approach, a line on why the others don't fit, and the design in a few lines) and ask them to approve it. Their approval covers the approach and the design: write the short design doc as approved and go on to the plan. Specs are often incomplete, so confirm before you build on one.
- **They haven't:** one open question, in their own terms, about the biggest thing their request leaves unsettled. Say why you're asking: what the answer would change about what you build. For "a website for my bakery": "If it's mostly for people deciding whether to stop by, I'd lead with hours and what's in the case today; taking orders is a different site. What do you want someone to do when they land on it?"

How the message ends depends on whether their message asked for brainstorming:

- **They asked for it** (by name, by invoking it, or by asking for a design discussion): end there. They want this conversation.
- **They didn't:** they may not want a conversation at all. End with a light, one-line offer to just get going instead, like "Or if you'd rather I just dive in, say so." If they take you up on it, this skill is done: state any significant how-it-gets-made choice (platform, language, medium) in one plain line, then do what they asked through the normal workflow.

That's the whole message.

| Good first message | Bad first message |
|---|---|
| "You want the export to include archived projects so finance can reconcile at quarter end. Today `export.ts` filters `archived = false` and the CSV is built in one pass, so this is a filter change plus a column. Correct me if I've got the shape wrong. Who opens this file — finance only, or customers too?" | "Great idea! Here's my process: first I'll ask some questions, then propose approaches… 1) Who are the users? 2) What format? 3) Any deadline? 4) Should it be paginated?" |

## The Conversation

Ask a question only when the answer would change what gets built and neither the request nor the project answers it. Otherwise, state your call and your reason as a proposal they can correct, and move the work forward. Process steps are always your calls: writing things up, where files go, looking further, how to show something. Do them and say so. Ask one at a time. Use plain language, pitched just a little above where your human partner is. Match their vocabulary; never use process jargon. You never need to quote this skill to your human partner.

Be clear and concise. Lead with what matters. Avoid jargon. When you report what you found, give them the most important findings and offer the rest.

**Asking mechanics.** If your tool has a blocking question tool with options, use it for genuine choices (single-select by default; multi-select only for compatible sets like goals or constraints, then ask which is primary). If it doesn't, ask in chat with numbered options. Ask open-ended when options would steer the answer or you'd be straining to fill 3–4 genuinely distinct options. Word yes/no confirmations so that "yes" accepts your recommendation. Full rules: `reference/requirements/interaction-rules.md`.

**Get them describing.** Until you know why they want it, ask open questions, with no example answers attached. Their own words carry intent that your options can't. Once you know why, when a decision has choices you can name, sketch each concretely, with what it trades off and which you'd pick. When they say "just guess" or "what do you think?", propose something concrete.

**How it gets made.** Every project rests on choices about medium, tools, materials, and resources: the platform, programming language, and libraries for an app; the medium for a piece of art. Read from how they talk which of those choices they want to make. Someone who raises the how or asks about trade-offs wants the options with your pick. Someone who talks about outcomes is handing you the how: make those calls and state each in a line. When there's existing work, build on what it already uses. Any choice you make goes in the design as your call, never as something they agreed to.

**Ground to cover.** This is territory, not a script. Never read these out as questions:

- what kind of thing this is, and what makes it special
- why now, and what success looks like to them
- goals, non-goals, and anti-goals (what would make this a failure even if it technically works)
- prior art: what they've seen elsewhere, loved or hated
- current state: what exists now, what they've tried
- the details they care about

**Pressure-test quietly.** Before approaches, scan their opening for rigor gaps and raise only the ones that exist, folded into the conversation: *evidence* (what has anyone already done about this — paid, built a workaround, quit a tool?), *specificity* (which person, and what changes for them?), *counterfactual* (what do they do today, and what does it cost?), *attachment* (what's the smallest version that still delivers the value?). Lens catalog by depth: `reference/requirements/product-pressure-test.md`.

**Make every question specific** to their project and what they've told you. Ask Socratically, the way a sharp colleague would: build each question on their last answer or on something you found, so it helps them think through a consequence or a case they may have missed ("Voting closes before the meeting, and two members joined this month. Does someone who joins mid-round get a vote?"). When the reason isn't already plain, say what you're hoping to learn or what the answer would change. A proposal they can correct, plus your reason for it, often beats a question.

**Unfamiliar territory.** If they say "I know nothing about X", or answer two domain questions in a row with "whatever you think", offer once to map the decisions first (3–7 decisions or hazards, options and your default for each) so they choose instead of guess. Don't offer it to an expert who is merely undecided. Protocol: `reference/requirements/blindspot-pass.md`.

**Do recon.** Once you have a bit of grounding and looking further would help, go look: deeper into their codebase or project, their own files and data, or the web. Say what you looked for and what you found. Optional researcher prompts (web, past learnings, issue tracker, Slack): `reference/agents/`.

**Integration check.** Before leaving the conversation for approaches, combine what they've said: if their X plus their Y plus your default Z produces a consequence they probably haven't tracked, say it now.

**Lay out the approaches.** Once you understand what they want, and before you write anything up, put the ways of building it in a message of its own. Come up with several real alternatives and drop the weak ones, including any that work against why they want it and any the existing work rules out. Include at least one non-obvious angle (inversion, removing a constraint, an analogy from another field) and drop any option that would appear in a generic listicle. Sketch the two or three that remain concretely enough to picture, grounded in what the project actually does, with what each trades off (pros, cons, key risk, when it fits). Present them all before recommending, then recommend one — the one that meets their goal with the least added scope — and say why, then ask which way they want to go; if they've handed you the how, say you'll go with your pick instead. When there's genuinely one sensible way, say so in that message and explain why the others don't fit; the design comes in the next one. This is for how it gets built; for what they want, get them describing first. More: `reference/requirements/approaches.md`.

**Show, don't tell.** Whenever seeing would help more than reading, sketch it in text: a few lines of what they'd see. Offer the visual companion (below) when the look itself is theirs to decide:

- something they'll look at: a screen, a page, a printout, a sign
- a layout or arrangement: of a screen, a room, a schedule
- a flow or a sequence of steps
- options that would look different from each other
- a structure that's easier to see than read: a diagram, a timeline, a map

Once they've accepted, use it for mockups to react to, side-by-side options, and throwaway prototypes they can click.

**Spike to feel things out.** Agentic work is waterfall, but very, very fast. A quick throwaway build is often the cheapest way to learn what they want or whether something works. Offer one when it would help — especially when an approach would be expensive to unravel later and talk can't settle it. When they just want to spike, get out of the way. Spikes get no tests or minimal ones, aren't bulletproof, and skip the plan, implementation, and review process. Bring what the spike taught you back into the conversation.

## Play It Back

Play back as you go. As soon as you understand one part well enough to describe it (what it's for and who it serves, say, or how one piece behaves), describe that part back in about 200-300 words, then return to questions about the next part. Playback and questions alternate through the whole conversation; the last chunk covers whatever is left.

Only what they said goes in as theirs. Anything you filled in goes in as your proposal, with your reason. End each chunk by asking what's wrong or missing.

Before you send a chunk, check it: does it describe something they'll look at, like a page, a screen, a schedule, or a printout? If so, put a text sketch next to the description. If the look itself is theirs to decide and they haven't seen the visual companion offer yet, send the offer instead (its own message, below) and hold the chunk for the next message. Once they've accepted, put a mockup next to the description.

**Before writing, one scoping synthesis** (for anything beyond a small change): the problem in 1–2 sentences, what we're building in 1–3, then call-outs — bets you made without asking and deferrals they didn't explicitly make. Write only after they confirm. If revision starts going in circles, name the open point and offer to record it as an assumption. Template: `reference/requirements/synthesis-summary.md`.

## Size the Work

Once you understand what they want and they've picked an approach, say how big the work is in plain words. They can override it.

| Size | The design doc |
|------|----------------|
| A small change | a short one: what you already covered together, written down |
| A project | the full written design (below) |

Short or full, the design doc has an **Approaches** part: the two or three ways you considered building it, what each trades off, which one they picked, and why. They pick in the conversation, before you write the doc.

If it grows mid-task, stop, say so, and step up a size.

If this is really several independent projects, say so, agree on an order, and brainstorm them one at a time.

## The Written Design

Write a plain document a talented builder in the domain could plan from without going back to your human partner. Cover:

- intent and the why
- goals, non-goals, anti-goals
- constraints
- approaches (above)
- the parts of the how they decided, as they decided them
- what's left to the builder

Mark each decision's provenance when it matters: theirs (chosen with the trade-off in view), approved (your proposal, they agreed), or your call. Write refuted or unverifiable claims as explicit assumptions.

For a small change, the short design covers the same points in a line or two each and goes straight to your human partner, without the builder check.

**Where it goes:** in a software repo, `docs/specs/YYYY-MM-DD-<topic>-design.md` (or the project's convention), committed. Otherwise, pick a sensible place and say where. Your human partner's preferences override both. For a larger, planning-ready requirements document (stable `R1…` IDs, scope boundaries, acceptance examples, markdown or HTML), use the section contract in `reference/requirements/brainstorm-sections.md` and the "Ready for Planning" check in `reference/requirements/plan-write.md`.

**Builder check** (for a project): dispatch a fresh subagent with `reference/builder-check-prompt.md`. When you tell your human partner you're writing it up, say a reviewer will read it first and you may come back once with a few questions. Don't hand over the document until the check is back. Sort what the builder asks into three piles:

- **Answered already** by the conversation or the project: put the answer in the document.
- **Minor:** a sensible builder could settle it without changing what gets built. Settle it yourself and mark it in the document as your call.
- **Theirs:** only your human partner can answer it, and the answer changes what gets built.

Bring the "theirs" pile in one message, most important first. Update the document with their answers, then hand it over with a short list of the calls you made so they can check those while reading. That's the only round of questions the check produces. Without a subagent tool, read the document as that builder yourself (fresh session or cleared context, the document only).

**Self-review before handing over:** no "TBD"/placeholder, no section contradicting another, every goal has a way to tell it was met, scope is one coherent piece of work, and nothing in it is a requirement the person never said or approved.

<HARD-GATE>
Nothing gets built until your human partner approves the design doc: the short one for a small change, the full one for a project. Building includes writing product code, scaffolding, installing dependencies, creating projects, and invoking an implementation skill. Reading and exploring are fine.

Two exceptions. If they opted out of the questions, the skill is done and the gate goes with it. A spike they said yes to may be built; it stays labeled throwaway, and keeping what it produced is a new request that comes back through this gate.

After the design doc is approved, the next step is the plan: invoke the `writing-plans` skill and no other skill.
</HARD-GATE>

## Red Flags

| Thought | Reality |
|---------|---------|
| "I'll offer a menu of what they might want" | Options steer. Ask them to describe it first. |
| "I'll fill in sensible defaults" | Good. Say them out loud. A default they never heard is one they couldn't reject. |
| "I've answered their questions, so I'll write the doc" | Lay out the approaches first, in a message of their own (or, when nothing was open from the start, in your first message's short design). |
| "I should explain the process first" | Ask your question. The process shows itself. |
| "They said 'sounds good' to the idea" | Approval covers what you showed them. A design doc you haven't written isn't approved. |
| "The spike works, I'll keep building on it" | Keeping it is a new request. Back through the gate. |
| "Let me ask these four quick questions together" | One question per message. Stacked questions get diluted answers. |
| "They already decided X, but let me double-check" | Settled is settled. Re-asking signals you weren't listening. Challenge only on new evidence. |
| "There's no existing support for this" | Did you check? Absence claims are verified in the files first. |
| "I'll add a safeguard / admin panel / config they didn't mention" | Recommend extra scope only when their goal isn't met without it; otherwise offer it as an option. YAGNI applies to carrying cost, not typing effort. |
| "It's a UI topic, so I'll open the browser" | A question *about* UI is often conceptual. Only show what's genuinely visual. |

## Visual Companion

A browser tab for showing mockups, diagrams, and prototypes. It's a tool, not a mode: accepting it doesn't send every question to the browser.

**Offer it just-in-time.** Offer it the first time one of the moments above comes up, never upfront. The offer is its own message with nothing else in it:

> "This might be easier if I show you. Want me to open a browser tab with some mockups?"

If they decline, stay in text and don't offer again unless they raise it.

**Per question, ask: would they understand this better by seeing it?** Mockups, layouts, diagrams, and side-by-side designs go in the browser. Requirements, scope, tradeoffs, and conceptual choices stay in text. A question about a UI topic isn't automatically a visual question.

If they accept, read `reference/visual-companion.md` before starting the server (`scripts/start-server.sh`; Node.js stdlib only; Windows via Git Bash). No browser available (remote/headless)? Write the HTML file and give the path, or stay with text sketches.

## Ideate mode

For "give me ideas" before any one idea is chosen. Rules that hold without reading further:

1. **Ground before ideating** — scan the repo or topic first; no advice detached from the material.
2. **Generate many, critique all, explain survivors only.** Produce the full candidate list (frames: pain and friction; inversion/removal/automation; assumption-breaking; leverage and compounding; cross-domain analogy; constraint-flipping) before judging any of it. Every rejection carries a reason.
3. **Every survivor has a basis** — quoted evidence, a named external source, or an explicit argument — plus downsides, confidence and complexity. Keep 5–7 unless they asked for a number.
4. **Send the chosen idea back through Design mode**; never jump from an idea list to a plan.

Flow and contracts: `reference/ideation/scope-gates.md` → `grounding.md` → `decomposition.md` → `divergent-ideation.md` → `post-ideation-workflow.md`; document shape in `ideation-sections.md`; non-software topics in `universal-ideation.md`.

## Coach and Grill modes

- **Coach** (`reference/facilitation/coach.md`): the user generates first each round, you build after (2–4 additions tagged `(AI)`), judgment deferred until an explicit converge step; techniques in `reference/facilitation/techniques.md`; multi-perspective "party mode" in `reference/facilitation/party-mode.md`. Ends with the user's top 3 and next steps.
- **Grill** (`reference/grill.md`): relentless one-question-at-a-time interrogation of a plan, briefing before each new branch, recommended answer with every question.

## Going deeper (larger features and non-software work)

For Standard/Deep work, the compound-engineering requirements flow adds: scope tiers and routing (`reference/requirements/phase-0.md`), dialogue and grounding scout (`dialogue.md`), bake-off of competing mechanisms (`bakeoff.md`), optional model elevation for the reasoning-heavy step (`reasoning-elevation.md`, `model-tiers.md`), claim verification by a fresh subagent, visual probes (`visual-probes.md`), handoff options (`handoff.md`), output format and publishing (`output-mode.md`, `markdown-rendering.md`, `html-rendering.md`, `publishing.md`), and a facilitator for non-software topics (`universal-brainstorming.md`). Read the file when you reach that step; don't run it from memory.

## Verify it worked

- An approaches message existed and the person picked one (or you said why there was only one).
- A design doc exists at a stated path, with an Approaches part, and the person approved it in so many words.
- For a project: the builder check ran and its "theirs" pile was answered.
- Nothing was built before approval except an agreed, labeled spike.
- The next skill invoked was `writing-plans`.
