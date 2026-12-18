# Direction mode

Read this before building, or when surfaces disagree with each other. It adapts
the creative-direction discipline of the video `taste` source to interfaces; the
video version is the `video-direction` skill.

## Thesis

1. **Taste is the last layer, and it must be decided first.** If taste is only
   judged in the final pass, every component and prompt upstream was a guess.
2. **Coherence beats novelty.** One look across every surface beats one look per
   surface.
3. **A named family is a complete preset.** Picking one inherits palette, texture,
   light and subject matter as a unit (see `genre-taxonomy.md`; its families apply
   to UI as well as video).
4. **Generate selectively, edit ruthlessly.** Generated layouts, illustrations or
   palettes do not make taste; rejection does. Expect to discard most variants.

## Steps

1. Pick **one primary family** and **at most one accent family**. Example for a
   product dashboard: primary *Systemic / data* (gridded, schematic), accent
   *Retro / print* (one halftone illustration style for empty states).
2. Write the direction card (5–8 lines):
   - Palette: base(s) + the single accent and where it is allowed.
   - Type: display and text faces, numeral style.
   - Light/texture: flat, glossy, grain, depth model (borders vs shadows).
   - Motion: weightless and slow, or snappy; where bursts are allowed.
   - Do-nots: 3–5 explicit bans.
3. Apply the **one-accent-per-surface rule**: decide which surfaces get the accent
   and which never do.
4. Hand the card to the build (`frontend-design`, `design-tokens`) and to Polish.

Done when a reviewer could reject an off-direction choice citing a line of the card.

## Signals the direction is missing

- Two cards on one screen use different radius, shadow or accent logic.
- Every new screen "tries something".
- Reviews say generic, flat, AI-slop, incoherent — and no one can say against what.
