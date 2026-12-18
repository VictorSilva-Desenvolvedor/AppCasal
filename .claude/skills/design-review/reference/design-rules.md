# Design rules (shared by all four modes)

Read this before judging anything. Audit applies it to rendered pixels and computed values, Plan to what the plan specifies, Consult and Explore to what you propose.

## How users behave (Krug)

Observed behaviour, not preference. Apply before, during and after every decision.

**Three laws of usability**
1. **Don't make me think.** Self-evident beats self-explanatory beats needs explanation. If a user stops to ask "what do I click?" or "what does this mean?", the design failed.
2. **Clicks don't matter, thinking does.** Three mindless, unambiguous clicks beat one click that needs thought. Each step is an obvious choice (animal, vegetable or mineral), not a puzzle.
3. **Omit, then omit again.** Cut half the words, then half of what is left. Happy talk (self-congratulation) and instructions die; if they need reading, the design failed.

**Behaviour**
- Users **scan**, they don't read: prominence = importance, clearly defined areas, headings and lists, highlighted key terms. Billboards at 60 mph, not brochures.
- Users **satisfice**: they take the first reasonable option, so the right choice must be the most visible one.
- Users **muddle through**: once something works, however badly, they stick to it; the default path must be the right path.
- Users **don't read instructions**: guidance is brief, timely and unavoidable, or unseen.

**Billboard design**
- Use conventions (logo top-left, nav top or left, magnifier = search). Innovate only when you know you have a better idea; conventions work across languages and cultures.
- Visual hierarchy is everything: related things grouped, nested things contained, more important = more prominent. Assume everything is noise until proven otherwise; if everything shouts, nothing is heard.
- Clickable things look clickable by shape, location and format, never only on hover (mobile has no hover).
- Noise has three sources: shouting, disorganisation, clutter. Fix it by removal.
- Clarity trumps consistency: if being much clearer costs a little inconsistency, choose clarity.

**Navigation is wayfinding.** Every page answers: what site is this, what page am I on, what are the major sections, what are my options here, where am I (you-are-here, breadcrumbs for deep hierarchies), how do I search. Persistent navigation, current section indicated. **Trunk test:** cover everything but the navigation; you still know site, page and sections, or the navigation failed.

**Goodwill reservoir.** Drains: hiding what users want (pricing, contact, shipping), punishing them for not doing it your way (phone-format rules), asking for needless information, sizzle in the way (splash screens, forced tours, interstitials), sloppy appearance. Fills: make the top tasks obvious, say upfront what they want to know, save steps, make error recovery easy, apologise when in doubt.

**Mobile: same rules, higher stakes.** Never trade usability for space; affordances visible (no cursor, no hover); targets at least 44px; flat design can strip interactivity cues; things needed in a hurry go close at hand (thumb reach), the rest a few taps away on an obvious path.

## Design principles (judgment anchors)

1. Empty states are features: warmth, a primary action, context.
2. Every screen has a hierarchy: first, second, third.
3. Specificity over vibes: name the font, the spacing scale, the interaction pattern.
4. Edge cases are user experiences: long names, zero results, errors, first-time vs power user.
5. AI slop is the enemy: generic card grids, template heroes, three-column features.
6. Responsive is an intentional design per viewport, not "stacked on mobile".
7. Accessibility is specified (keyboard, screen reader, contrast, touch targets) or it will not exist.
8. Subtraction default: an element that does not earn its pixels is cut.
9. Trust is earned at the pixel level.

Trace every judgment to a broken principle. Simulate the user (bad signal, one hand, first vs 1000th visit) and storyboard the journey, not single screens.

## Classifier: name the mode before you judge a pixel

The mode is what the visitor's win looks like on **this surface**, not what the product is. A dev tool's landing page is Persuade; a fashion house's docs are Read.

| Mode | Surfaces | Visitor's win | Rules |
|---|---|---|---|
| **Persuade** | marketing, landing, pricing, campaigns, waitlists, comparisons | decide and act; design is the product | Landing rules |
| **Operate** | dashboards, admin, settings, editors, tools | finish a task; scanability and native expectations beat expression, the brand lives in details | App UI rules |
| **Read** | docs, articles, guides, changelogs | understand; structure for comprehension, then make staying worth it | Read rules |
| **Experience** | portfolios, galleries, showcases | be inside the work; the artifact owns the first viewport | Experience rules |
| **Hybrid** | marketing shell with app-like sections | classify per section, not per page | per section |

## Hard rejection criteria (instant fail if any applies)

1. Generic SaaS card grid as the first impression.
2. Beautiful image with a weak brand.
3. Strong headline with no clear action.
4. Busy imagery behind text.
5. Sections repeating the same mood statement.
6. Carousel with no narrative purpose.
7. App UI made of stacked cards instead of layout.

## Litmus checks (YES/NO with evidence; used for cross-model consensus)

1. Brand or product unmistakable in the first screen?
2. One strong visual anchor present?
3. Page understandable by scanning headlines only?
4. Each section has one job?
5. Are the cards actually necessary?
6. Does motion improve hierarchy or atmosphere?
7. Would the design feel premium with all decorative shadows removed?

Litmus answers support findings; they are not a numeric score.

## Landing page rules (Persuade)

- First viewport reads as one composition, not a dashboard; poster in stance, not in type size (display stays under 6rem).
- Brand-first hierarchy: brand > headline > body > CTA; brand is the loudest text.
- Typography expressive and purposeful; no default stacks (Inter, Roboto, Arial, system) as the display voice. Two text faces max, plus a mono for data and code.
- No flat single-colour background by default: texture from the brand or a real asset, never a halo, spotlight, stripe or grid-paper gradient.
- Hero full-bleed, edge to edge, no inset, tiled or rounded variants. Hero budget: brand, one headline, one supporting sentence, one CTA group, one image. No cards in the hero.
- Cards only when the card **is** the interaction; cardless by default.
- One job per section: one purpose, one headline, one short supporting sentence.
- Motion: one authored moment on the first viewport (an entrance or a scroll-linked reveal), ease-out from a visible default; hover effects only where they carry information.
- Colour: CSS variables, no purple-on-white defaults, one accent by default.
- Copy is product language, not design commentary.

## App UI rules (Operate)

- Calm surface hierarchy, strong typography, few colours; dense but readable, minimal chrome.
- Organise as primary workspace, navigation, secondary context, one accent.
- Avoid dashboard-card mosaics, thick borders, decorative gradients, ornamental icons.
- Copy is utility language: orientation, status, action; not mood, brand or aspiration.
- Cards only when the card is the interaction.
- Section headings say what the area is or what the user can do ("Selected KPIs", "Plan status").

## Read rules

- Measure 65-75ch, one reading column; headings closer to what follows than to what precedes.
- Wayfinding is a feature: where am I, what is next, where do I search.
- A docs index is Read, not Persuade: no hero, no CTA theatre.

## Experience rules

- The work fills the first viewport; chrome earns every pixel.
- One authored transition, not a scroll-jacked tour.
- Never crop the artifact to fit a template.

## Universal rules (every mode)

- CSS variables define the colour system.
- No default font stack as the display voice. For body or UI on an Operate or Read surface, DM Sans, Instrument Sans and IBM Plex Sans pass when the proposal or DESIGN.md assigns that role.
- One job per section; "if deleting 30% of the copy improves it, keep deleting"; cards earn their existence.
- NEVER small, low-contrast type (body under 16px or body contrast under 4.5:1).
- NEVER a placeholder as the only label (labels stay visible when the field has content).
- ALWAYS keep visited and unvisited links distinguishable.
- NEVER float a heading between paragraphs (it sits visibly closer to the section it introduces).

## Reflexes no detector catches (check by hand, every time)

- **Browser surfaces carry the design.** `::selection`, caret, scrollbars, focus ring, underline offset, tabular numerals are themed from the palette. Left at defaults, the page reads as assembled, not designed; models skip this most.
- **One authored motion moment.** Not the same entrance on every section, not a hover effect on everything; exponential ease-out from an already-visible default; content never hides behind animation timing.
- **Depth has an offset.** Shadows are offset plus soft blur; a zero-offset coloured halo is decoration.
- **Secondary text on a coloured surface is tinted from that hue**, never neutral grey.
- **More space above a heading than below it.** Read the computed values.
- **Light or dark comes from the use scene** (who, where, under what light, in one sentence), never from the category.

## Calibration: the three looks

AI-built interfaces land in one of three looks whatever the product: (1) cream ground, high-contrast serif display, terracotta or signal-red accent; (2) near-black, one neon accent, glowing edges; (3) broadsheet hairlines, italic display serif, tiny tracked mono labels. Each is fine when the brief asks for it. If the brief left the look open and you landed in one, you stopped looking. Test: could someone guess the look from the category alone, or from "the category, but avoiding the obvious"? Either way, start over. "It's about books, so cream and a serif" fails; book cloth and jackets come in every saturated colour there is.

## AI slop catalog

The test: would a human designer at a respected studio ship this? A scan hit and a judgment hit on the same element are **one** finding.

**Blacklist (11 classic patterns)**
1. Purple, violet or indigo gradient backgrounds, or blue-to-purple schemes.
2. The three-column feature grid: icon in a coloured circle + bold title + two-line description, three times, symmetric. The most recognisable AI layout.
3. Icons in coloured circles as section decoration (starter-template look).
4. Centred everything (`text-align: center` on headings, descriptions and cards).
5. Uniform bubbly border-radius on every element.
6. Decorative blobs, floating circles, wavy SVG dividers (an empty section needs content, not decoration).
7. Emoji as design elements (rockets in headings, emoji bullets).
8. Coloured left border on cards (`border-left: 3px solid <accent>`); signal state with a tint, icon or label instead.
9. Generic hero copy ("Welcome to [X]", "Unlock the power of…", "Your all-in-one solution for…").
10. Cookie-cutter rhythm: hero → 3 features → testimonials → pricing → CTA, every section the same height.
11. `system-ui` or `-apple-system` as the primary display or body face: the "gave up on typography" signal.

**Detector rule ids** (names a mechanical detector such as impeccable's engine prints; you confirm each in the rendered page): `border-accent-on-rounded` border accent on a rounded card; `overused-font` overused display face; `flat-type-hierarchy` headings within a step of body size; `gradient-text` gradient text as emphasis; `cream-palette` cream default palette (look one); `nested-cards` card inside a card; `shape-assembled-illustration` illustration built from CSS shapes; `dark-glow` glowing edges on dark (look two); `radial-halo` radial halo behind hero content; `radial-spotlight-glow` spotlight washing the page top; `marquee` infinitely scrolling logo strip; `icon-tile-stack` rounded-square icon above every heading; `italic-serif-display` italic display serif reaching for editorial credibility (look three); `hero-eyebrow-chip` pill label above the hero headline; `kicker-above-heading` kicker label above a heading; `marketing-buzzword` buzzwords ("seamless", "effortless", "supercharge", "streamline"); `aphoristic-cadence` "Short. Punchy. Fragments." slogan prose; `oversized-h1` display past 6rem on a non-poster; `theater-slop-phrase` launch-theatre phrases ("Built for the way you work", "Designed for teams like yours", "Meet your new…").

**Judgment tells (no detector; you are the detector)**
- Gradient buttons as the primary CTA (one solid colour the palette owns).
- Generic stock-photo hero, or a grey placeholder div standing in for one (show the product or nothing).
- Rounded cards with drop shadows as the container for everything.
- Testimonial row with avatars, five stars and quotes nobody said (real names with real claims, or cut).
- The cookie-cutter hero: headline left, screenshot right, two buttons.
- "Get Started" and "Learn More" as the only CTAs (name the outcome the click buys).
- Three big numbers with tiny labels under the hero ("10k+ users", "99.9%").
- A grid of identical cards giving unequal content equal boxes.
- Frosted glass with blurred backdrops as the default surface (one translucent layer where it explains depth).
- Generated SVG doodles and mascots instead of art direction (commission, license, or ship none).
- Every secondary action in a modal (inline, side panel or new page usually costs less).
- Sparklines, progress rings and fake avatars filling space (real data or an honest empty state).
- Content stand-ins: placeholder people and brands, round sample numbers.
- Mode picked by category: dark because dev tool, light because health.
- Missing states: only the happy path designed; empty, loading, error and long-content states are part of the component.

**Polish-level tells (note, do not grade):** `monotonous-spacing`, `bounce-easing`, `pulsing-dot`, `blinking-cursor`, `numbered-section-labels`, `em-dash-overuse`, `extreme-negative-tracking`, `gpt-thin-border-wide-shadow`, `repeating-stripes-gradient`, `codex-grid-background`, `image-hover-transform`, monospace as costume, unthemed browser surfaces.

## Typography lists

- **Overused as display** (never the display voice on any surface): Inter, Roboto, Arial, Helvetica, Open Sans, Lato, Montserrat, Poppins, Space Grotesk, Space Mono, Fraunces, Playfair Display, Cormorant, Lora, Crimson, Newsreader, Syne, IBM Plex Sans, IBM Plex Serif, DM Sans, DM Serif, Outfit, Plus Jakarta Sans, Instrument Sans, Geist.
- **Fine as body/UI on Operate or Read when assigned:** DM Sans, Instrument Sans, IBM Plex Sans. **Mono for data and code:** JetBrains Mono, IBM Plex Mono, Fira Code.
- **Banned in any role:** Papyrus, Comic Sans, Lobster, Impact, Jokerman, Bleeding Cowboys, Permanent Marker, Bradley Hand, Brush Script, Hobo, Trajan, Raleway, Clash Display, Courier New.
- A user who asks for a listed face by name gets it; state the tradeoff once.

## Critique phrasing

Phrase findings as "I notice…" (observation), "I wonder…" (question), "What if…" (suggestion) and "I think… because…" (reasoned opinion), tied to a user goal, each with a specific improvement: "change X to Y because Z".

Good: "The pricing CTA is 14px grey-on-white (3.1:1) under three equal-weight links; I think it loses the page because the eye lands on the nav first. Make it the one solid accent button, 16px, and demote the links."
Bad: "The CTA could be more prominent."

Source: the OpenAI "Designing Delightful Frontends with GPT-5.4" post (March 2026) plus the gstack design methodology, as distilled by the upstream skill.
