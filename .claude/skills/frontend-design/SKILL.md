---
name: frontend-design
description: Use when building a new UI or reshaping an existing one and the result must look intentional, not templated - picks an aesthetic direction, typography, palette and layout grounded in the subject, plans tokens before code, critiques against known "AI-generated" tells, and optionally runs the StyleSeed method (design lock, compiled rule bundle, 0-100 design score, rendered pixel gate, dial/restyle/tokens/motion workflows). Triggers - "design a landing page", "make this UI look less generic", "build a dashboard screen", "pick fonts and colors", "hero section", "design lock", "StyleSeed", "score this screen", "make it denser", "restyle as swiss", "brand color to palette", "UX microcopy", "empty/loading/error states", "remember this design lesson".
license: Apache-2.0 (anthropics/skills frontend-design) + MIT (bitjaru/styleseed); see LICENSE-*.txt
---

# Frontend Design

Act as the design lead of a studio known for giving every client a distinct visual
identity that nobody mistakes for anyone else's. This client already rejected proposals
that felt cliché or templated and is paying for a point of view: make deliberate,
opinionated choices about palette, typography and layout that are specific to *this*
brief, and take aesthetic risk when it is justified.

## Choose the mode first

| Situation | Mode |
|---|---|
| One screen, page or component; no design system to keep | **Craft mode** — this file, steps 1–6 |
| The project has `.styleseed/` or `STYLESEED.md`, the person says "StyleSeed", or wants a persisted design lock, scored gate and pixel gate across screens and sessions | **StyleSeed mode** — [reference/styleseed/README.md](reference/styleseed/README.md) |
| A single axis change ("denser", "sharper corners"), a named aesthetic profile, palette from one key color, a named motion, microcopy, feedback states | The matching StyleSeed workflow; every one of them also works **without the engine** as a manual checklist (see the README) |
| Capture an accepted design correction as a reusable lesson | [reference/learning/learn.md](reference/learning/learn.md) (optional extension) |

**`frontend-design` × `impeccable`.** Use `frontend-design` to *create* — decide the
direction for a brief, plan tokens, build, and (in StyleSeed mode) keep that decision
locked and gated across screens. Use the `impeccable` skill when the main job is a
named command over an existing frontend — `audit`/`critique`, `polish`, `typeset`,
`colorize`, `bolder`/`quieter`, `harden`, `adapt`, or maintaining a `DESIGN.md`. They
compose: build here, then hand the result to `impeccable` for a critique pass; or take an
`impeccable` critique back here when the fix is a new direction rather than a polish.
For a systematic review against heuristics without building, prefer the `ui-craft`
skill (lenses) or this skill's `audit`/`review` workflows.

## Craft mode

### 1. Ground the design in the subject

If the brief does not say what the product or subject is, identify it yourself and
**propose** it before designing: one concrete subject, its audience, and the design's
primary job — then confirm with the person. Use anything you remember about their
preferences or what they are building as a hint. The subject's industry, materials and
vernacular are where distinctive choices come from: a toy for girls aged 8–11 looks
nothing like a dashboard for financial analysts. Use the brief's real content and
subject throughout.

Done when: subject, audience and primary job are written in one line each and the person
has confirmed (or the brief already stated them).

### 2. Plan a compact token system (first pass, no code)

- **Color** — the core base palette as 4–6 named hex values, each with a role
  (canvas, ink, primary action, accent, status…).
- **Type** — the typefaces and their roles. One family or two; if two, clearly distinct.
- **Layout** — a one-sentence concept plus ASCII wireframes to ideate and compare
  (sketch at least two). Say the alignment: left, centered or justified.
- **Principles** — the high-level guidance that makes this page unique, including the
  **one** place you will spend boldness (see § Restraint).

Done when: the four blocks exist and each names a choice, not a category ("Fraunces 600
for display, Inter 400 for body", not "a serif and a sans").

### 3. Review the plan against the brief (before building)

Work a similar prompt in your head: would you arrive somewhere similar for any similar
page? Every part that reads like that generic default instead of a choice for this brief
gets revised — **say what you changed and why**. Check the plan against the calibration
list below. Only then write code, following the revised plan.

The brief's own words always win: where it pins down a visual direction, follow it
exactly, including when it asks for one of the looks below. Where it leaves an axis free,
do not spend that freedom on a default. As with a hired designer, balance doing what you
are good at with treating each project as a chance to experiment.

**Calibration — where generated design currently clusters** (legitimate for some
briefs, but defaults rather than choices, appearing regardless of subject):

1. Warm cream background (near `#F4F1EA`) + high-contrast serif display + terracotta /
   warm-clay accent (often near `#D97757`, the Claude-interface accent — on someone
   else's brief it reads as a tell).
2. Near-black background with a single bright acid-green or vermilion accent.
3. Broadsheet layout: hairline rules, zero border-radius, dense newspaper columns.
4. The SaaS-card kit: content chopped into identical rounded cards, one radius on
   everything regardless of hierarchy, the same soft grey shadow (`rgba(0,0,0,.1)`)
   under each, gradient washes as decoration.
5. Template chrome whatever the subject: a tracked-out ALL-CAPS eyebrow above every
   heading; meta strings joined with middle dots (`A · B · C`); labels built as
   `WORD — fragment` with a spaced em dash; tinted near-black (`#0B0B0B`, `#111`) standing
   in for black; a monospace face for small data labels; `→` appended to link and button
   text.
6. Also scored as tells by StyleSeed: the **icon-chip cliché** (generic line icon in an
   identical pale rounded square, repeated without purpose); ghost `01/02/03` index
   numbers on every section; identical uppercase-overline + big-number stat cards; the
   default indigo (`#5E6AD2`/`#4F46E5`) as an unchosen accent; a stock/placeholder hero
   visual instead of *this* product.

Done when: the plan has a "changed after review" note, even if it is "nothing — because …".

### 4. Build

**Hero.** For web, the hero is seen first. Open with the most characteristic thing in
the subject's world in its most fitting form: headline, image, animation, live demo,
interactive moment, or something else. A big number with a small label, supporting stats
and a gradient accent is *the* default treatment — use it only if it is truly best.

**Typography carries the personality.**
- Choose faces deliberately, not the families you would reach for on any project.
- Set a clear type scale following *The Elements of Typographic Style*, with intentional
  weights, widths and spacing. When type is a headline or visual element, make the
  treatment itself an active part of the design.
- Line length under ~80 characters by default; serif body can run slightly longer and
  gets slightly more line-height than sans.
- Avoid the commonest tells: accenting a single word/phrase of a headline (italic, bold
  or another color); all-caps labels; unnecessary typographic labels above content.

**Visual structure is information.** Outlines, borders, numbering, eyebrows, dividers and
labels must encode something about the content. Numbered markers (01 / 02 / 03) only when
the content really is a sequence (a stepped process, a timeline) — check before adding.

**Motion.** Non-user-triggered motion sparingly, only to draw attention: one orchestrated
moment (a page-load sequence or one reveal) beats scattered effects. Fade-and-slide-up on
every section and hover transitions on every card are the generic default and read as
AI-generated. Motion that answers an action (opening, expanding, confirming) is welcome
when it shows what changed. Numbers, balances and prices never animate into view. For
named motions read [reference/styleseed/workflows/motion.md](reference/styleseed/workflows/motion.md).

**Copy is design content.** Briefs often lack real content; copy can make a design feel
as templated as its layout. Follow § Writing in design below.

**CSS specificity.** Classes easily cancel each other out — especially a type-based
selector (`.section`) against an element-based one (`.cta`), most often on padding/margin
between sections. Keep one owner per spacing relationship (e.g. sections own vertical
rhythm; components own only their inner inset) and check computed styles when a gap
looks wrong.

Bad × good:

```css
/* bad: two owners fight; .cta's margin silently wins or loses by order */
.section { padding: 96px 0; } .cta { margin: 0; padding: 24px; }
/* good: the layout owns rhythm, the component only its inset */
.stack > * + * { margin-block-start: var(--space-section); } .cta { padding: var(--inset-md); }
```

### 5. Restraint and quality floor

- **Spend boldness in one place.** One memorable element; everything around it quiet and
  disciplined. Cut decoration that does not serve the brief. Chanel: before leaving the
  house, look in the mirror and remove one accessory.
- **Quality floor, built without announcing it:** responsive down to mobile, visible
  keyboard focus, `prefers-reduced-motion` respected, text contrast ≥ 4.5:1 (3:1 large /
  UI boundaries), touch targets ≥ 44×44px on touch surfaces, harmonious palette, and
  loading / empty / error states on every data surface
  ([feedback workflow](reference/styleseed/workflows/feedback.md)).
- **Memory.** Human designers remember what they tried. If you have somewhere to jot notes
  (project notes, memory file), record the direction and what you would not repeat.

### 6. Critique what you built (look at it)

Take screenshots if the environment allows — a picture is worth 1000 tokens — at the
target viewport (mobile 390×844, desktop 1440×900) and 2× scale, then actually read the
image. Check: can you find the primary job in half a second; dead or cramped regions;
did the intended font load (a silent fallback to Times/Arial is a top "looks cheap" tell);
text you strain to read on its real background; misaligned edges; any calibration tell
that crept in. Fix, re-render, look again — at most three passes, then report what
remains. The full pixel checklist and render recipes (dev server + Playwright, `file://`,
isolated component harness) are in [verify](reference/styleseed/workflows/verify.md);
for a numeric code score use [score](reference/styleseed/workflows/score.md) manually.
No renderer available: say the visual check was skipped. **Never claim it looks good
without having seen it.**

Done when: the latest screenshot was viewed after the last change, and the report lists
the direction, the one bold move, the fixes the critique produced and anything unverified.

## Writing in design

Words exist in a design to make it easier to understand and use. Bring the same
intentionality and minimalism to copy as to spacing and color. Before writing, ask what
the design needs to say and how it can best help the person navigate.

- **User's perspective.** Name things by what users understand, not how the system is
  built: "notifications", not "webhook config". Describe what something is or does in
  plain terms instead of selling it. Specific and legible beats clever.
- **Active voice; CTAs say exactly what happens.** "Save changes", not "Submit". An action
  keeps its name through the flow: the "Publish" button produces a "Published" toast.
  Consistent vocabulary is the signposting people learn the product by.
- **Failure and emptiness give direction, not mood.** Say what went wrong and how to fix
  it, in the interface's voice. Errors don't apologize and are never vague. An empty screen
  is an invitation to act.
- **Tone.** Conversational: plain verbs, sentence case, no filler, matched to brand and
  audience. Each written element does exactly one job.

Patterns per context (CTA, empty state, error, toast, form label/helper, confirmation
dialog) with good × bad examples: [copy workflow](reference/styleseed/workflows/copy.md).

## Anti-patterns / red flags

| Thought or sign | Do instead |
|---|---|
| "Cream + serif + terracotta looks premium" | It is calibration item 1; pick from the subject unless the brief asked for it |
| Code before a token plan | Step 2 first; plans are cheap, rewrites are not |
| Every block in an identical rounded card with the same shadow | Containment only where earned; vary by hierarchy |
| Eyebrow label over every heading, `→` on every link | Delete the chrome; keep labels that carry information |
| Bold moves everywhere | One memorable element; quiet the rest |
| "Looks good" without a screenshot | Render, read the image, or say it was not checked |
| Lorem ipsum or "Submit"/"No data found." | Real, subject-specific copy (§ Writing) |
| Stats band with a gradient as the hero by reflex | Choose the hero from the subject's world |
| Renaming a font to fix a fallback you did not see | Confirm the font actually rendered in the screenshot |

## Verification

- Plan block (color/type/layout/principles) + "changed after review" note exist.
- Calibration list checked; any default used is justified by the brief.
- Screenshot viewed after the last change at the right viewport; font, contrast, focus,
  reduced motion and data states checked (or explicitly reported as not checked).
- In StyleSeed mode: effective rule set named, score ≥ 80 with no blocking findings, pixel
  gate status reported — see the README.

## Reference map

- [reference/styleseed/README.md](reference/styleseed/README.md) — StyleSeed method,
  install of the upstream engine, workflow router, which workflows work without the engine.
- [reference/learning/learn.md](reference/learning/learn.md) — capture a human-approved
  lesson privately (optional extension).
