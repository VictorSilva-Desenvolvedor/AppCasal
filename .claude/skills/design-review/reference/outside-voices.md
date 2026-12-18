# Outside voices: an independent second opinion

Optional in every mode. Audit runs it after Phase 6, before triage; Plan offers it after Step 0.5, before the passes; Consult offers it after you drafted your own direction, before Q2. Explore does not use it.

## Consent and availability

- Audit: run without asking when a second reviewer is available and the user has not disabled outside reviews; say once that the source context will be sent. Plan and Consult: ask first ("Want outside design voices before the detailed review?" A) yes, B) no). Declined → skip both voices and record "skipped".
- **Voice 1, external model** (upstream: OpenAI Codex CLI `codex exec`, read-only sandbox, 5-minute timeout, high effort for reviews, medium for proposals). Any other CLI model you are authorised to use works the same way. Never substitute a provider the user did not configure.
- **Voice 2, fresh subagent** of your own host, with no prior context, run blocking.
- No subagents and no external CLI: do a self-review pass in a fresh context (or start a new session) using the Voice 2 prompt, and label the result `[single-model]`.
- Do not run Voice 1 from inside the same tool it would call (for example Codex calling Codex): report "outside review unavailable: harness mismatch" and run Voice 2 only.

## Sending context safely

Write the complete prompt **with the actual context** (plan text, product brief or relevant source, not only file paths) into a private temp file, and pipe that file to the CLI. Never interpolate user or page text into shell source. Delete only your private prompt afterwards. Ask each voice for a severity per finding (Critical, High, Medium, Low) and a closing `Recommendation: <action> because <specific reason>` line, including an explicit rationale when there are no findings.

## Prompts

**Audit, Voice 1 (source audit):**
"Review the frontend source code in this repo. Evaluate against these design hard rules: spacing systematic (tokens / CSS variables) or magic numbers; typography expressive and purposeful or default stacks; colour as CSS variables with a defined system, or hard-coded hex scattered; responsive breakpoints defined, `calc(100svh - header)` for heroes, mobile tested; a11y landmarks, alt text, contrast, 44px targets; motion as one authored moment plus state transitions that carry information, or zero / ornamental only; cards only when the card is the interaction. First classify as marketing/landing vs app UI vs hybrid and apply the matching rules. Answer the seven litmus checks YES/NO and flag any of the seven hard rejections (both lists from `design-rules.md`). Be specific; reference file:line for every finding."

**Audit, Voice 2 (consistency):**
"You are an independent senior product designer doing a source-code design audit. Focus on consistency patterns across files rather than individual violations: are spacing values systematic across the codebase; is there one colour system or scattered approaches; do breakpoints follow one set; is the accessibility approach consistent or spotty? For each finding: what is wrong, severity (critical/high/medium), file:line."

**Plan, Voice 1 (critique):** the Audit Voice 1 rules and litmus/hard-rejection lists, applied to the plan text.

**Plan, Voice 2 (completeness):**
"Read the plan at [path]. You are an independent senior product designer who has not seen any prior review. Evaluate: (1) information hierarchy, what the user sees first, second, third, and whether it is right; (2) missing states: loading, empty, error, success, partial; (3) the user journey and its emotional arc, and where it breaks; (4) specificity: does the plan describe specific UI ('48px Söhne Bold header, #1a1a1a on white') or generic patterns ('clean modern card-based layout')?; (5) which ambiguous design decisions will haunt the implementer. For each finding: what is wrong, severity, the fix."

**Consult, Voice 1 (direction):**
"Given this product context, propose a complete design direction: a one-sentence visual thesis (mood, material, energy); typography with specific faces in display/body/UI roles (no Inter, Roboto, Arial or system defaults; the parent verifies availability before adoption); a colour system with hex values and CSS variables for background, surface, primary text, muted text, accent; a composition-first layout, first viewport as poster, not document; two deliberate departures from category norms; none of: purple gradient palette, three-column feature grid, centred everything, decorative blobs and dividers, nested cards, kicker above heading, icon tile above every heading, dark-mode glow. Be opinionated and specific; do not hedge. End with Recommendation: <direction> because <product-specific reason>."

**Consult, Voice 2 (indie-studio direction):**
"Read the complete product brief at [absolute path]. Propose a surprising indie-studio direction beyond conventional enterprise UI: aesthetic direction, typography stack (specific faces), palette (hex), two deliberate departures from category norms, and the emotional reaction the user should have in the first 3 seconds. Do not fall back on: a cream ground with a high-contrast serif and terracotta accent; near-black with one neon accent and glowing edges; broadsheet hairlines with an italic display serif and tiny tracked mono labels; italic accent words inside headlines; numbered 01 / 02 / 03 section labels; pill-shaped buttons; purple gradients, three-column feature grid, centred everything, decorative blobs, nested cards, kicker above heading, icon tile above every heading, dark-mode glow. If your first idea is one of these, name it and choose again. Be bold and specific."

In Consult mode both voices get the **same product brief** and never your own draft direction; that keeps them independent.

## Failure handling (never blocking)

- Auth failure (stderr mentions auth, login, unauthorized, API key): "External reviewer authentication failed; sign in to that CLI and retry."
- Timeout: "External reviewer timed out after 5 minutes." Empty response: "External reviewer returned no response." Refusal, malformed output or missing severity/recommendation markers count as unavailable.
- Voice 1 fails → proceed with Voice 2, tagged `[single-model]`. Both fail → "Outside voices unavailable — continuing with the primary review."
- Missing outside coverage is never a clean pass. Critical/High outside findings block like your own.

Show each completed output in full under `EXTERNAL SAYS (design …):` and `SUBAGENT (design …):`.

## Synthesis

**Litmus scorecard** (Audit and Plan):

```
DESIGN OUTSIDE VOICES — LITMUS SCORECARD
  Check                                    Subagent  External  Consensus
  1. Brand unmistakable in first screen?   —         —         —
  2. One strong visual anchor?             —         —         —
  3. Scannable by headlines only?          —         —         —
  4. Each section has one job?             —         —         —
  5. Cards actually necessary?             —         —         —
  6. Motion improves hierarchy?            —         —         —
  7. Premium without decorative shadows?   —         —         —
  Hard rejections triggered:               —         —         —
```

CONFIRMED = both agree; DISAGREE = they differ; NOT SPEC'D = not enough information.

- Audit: merge findings into triage tagged `[external]`, `[subagent]` or `[cross-model]`.
- Plan: hard rejections become the first Pass 1 items tagged `[HARD REJECTION]`; DISAGREE items are raised in the relevant pass with both views; CONFIRMED failures are preloaded as known issues, so that pass can skip discovery.
- Consult: keep every completed proposal (two, one or none) with its source; do not choose here. Q2 compares them with your draft, explains agreements, differences and adopted ideas with attribution, re-verifies any new font, and ties the recommendation to the memorable-thing answer. Agreement is not a vote; never invent a missing proposal. Taste differences are alternatives, not issues.

Cross-model agreement is a recommendation, not a decision; the user decides. Record, if you keep a review log, one entry per voice: status (clean / issues_found / unavailable / skipped), source (external / in-host / none), and whether outside coverage actually completed.
