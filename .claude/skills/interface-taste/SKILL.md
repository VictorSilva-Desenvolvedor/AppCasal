---
name: interface-taste
description: Use when an interface works but feels off, flat, generic, cramped, jumpy, unfinished or "AI-slop", and needs taste - a decided visual direction plus the small design-engineering details that compound into polish. Direction mode picks one primary aesthetic family and at most one accent before anything is built, so every surface stays coherent. Polish mode fixes concentric radius, optical alignment, shadows vs borders, text-wrap, tabular numbers, font smoothing, image outlines, enter/exit/press motion, transition scope and 40-44px hit areas, with before/after rows. For music videos, reels, AI b-roll or style packs of reference clips, use video-direction instead. Triggers - "make it feel better", "polish this UI", "feels off", "give it a direction", "taste", "make it feel like X", hover/active/focus states, "transition all", hit area, "AI-slop UI", "add an accent colour", "tactile button".
---

# Interface Taste

Taste is two things done in the right order: **a direction decided first**, and
**details executed last**. Skipping the first makes every later choice a guess;
skipping the second makes a good direction feel unfinished.

## Pick the mode

| The request | Mode | Read |
|---|---|---|
| Nothing built yet, or it "has no identity", or surfaces disagree with each other | **Direction** | `reference/direction.md` |
| It is built and mostly right, but feels off, flat, cramped, jumpy, unfinished | **Polish** | `reference/polish-details.md` |

Several apply? Run them in table order: direction, then polish.

### This skill versus its neighbours

| Use instead | When |
|---|---|
| `frontend-design` | You are building a whole new UI and need typography, palette and layout chosen from the subject. This skill's Direction mode is the short version; use it when the build is already under way. |
| `ui-craft` / `impeccable` | You want a full design system pass, surface recipes or many critique lenses. This skill is narrower: one direction plus a fixed polish checklist. |
| `design-review` | A designer's audit of a live site or a plan, with scores. Polish mode is what you run to *fix* the findings. |
| `accessibility-audit` | Contrast, focus order, screen readers, WCAG. Polish touches hit areas and focus rings only. |
| `motion-design` | Choreography, springs, scroll and page transitions. Polish covers only state-change motion defaults. |
| `design-tokens` | Turning the chosen direction into a token set synced with code. |
| `video-direction` | The work is a video (music video, reel, AI b-roll, style pack from reference clips, TasteForge). Same genre families and direction-first rules, applied to shots and cuts. |

## Rules that hold in every mode

1. **Decide the direction before the first artifact** (component, prompt, mockup).
   Taste is decided first and judged last; set it, then defend it on every change.
2. **Coherence beats novelty.** One look executed across thirty surfaces beats
   thirty looks. A named family is a constraint that buys coherence for free.
3. **One accent per surface** (screen region, card, shot). Two accents compete.
4. **Generate selectively, cut ruthlessly.** Variants are cheap; keep the 20%
   that fit the direction and throw away the rest.
5. **Measure what you can.** Pixel offsets, durations, contrast, cadence, chroma:
   a number in the review beats an adjective.

## Workflow

1. **Classify** the request with the table above. Done when you can name the mode.
2. **Direction** (if needed): name one primary family and at most one accent,
   with the palette, type, light/texture and motion they imply. Write it in 5–8
   lines at the top of the work (or in `DESIGN.md` if the project has one).
   Done when someone else could reject an off-direction choice using only those lines.
3. **Polish** (if needed): walk the checklist in `reference/polish-details.md`
   against the real files. Change only what fails. Done when every checklist line
   is either passing or has a stated reason it does not apply.
4. **Report** with before/after rows (format below). Done when every changed
   principle has a row with file path and property.
5. **Verify** (section below).

## Polish checklist (summary; detail and code in `reference/polish-details.md`)

- [ ] Nested rounded elements are optically coherent (`outer = inner + padding`).
- [ ] Icons are visually centred, not just geometrically.
- [ ] Borders separate and ring focus; layered transparent shadows give depth.
- [ ] Headings use `text-wrap: balance`; short body text uses `pretty`; long prose and code use neither.
- [ ] Dynamic numbers use `font-variant-numeric: tabular-nums`.
- [ ] Font smoothing set at the root (macOS) unless the project already does it.
- [ ] Images have neutral black/white alpha outlines where they meet the surface.
- [ ] Enter and exit are split; exit is shorter (about 150ms); state changes use interruptible transitions.
- [ ] Pressable buttons have a subtle tactile active state (`scale(0.96)`) that can be disabled.
- [ ] Icon swaps cross-fade (opacity + scale + blur), never pop.
- [ ] `transition: all` and `will-change: all` are absent.
- [ ] Every control has a 40×40px hit area, 44×44px where layout allows, without overlaps.
- [ ] Hover, active, focus-visible, disabled, loading and empty states exist where the component needs them.

## Review output

Report concrete changes, never adjectives:

| Principle | Before | After |
| --- | --- | --- |
| Concentric radius | Same 12px radius on card and inner image | Card 20px = image 12px + 8px padding |
| Tabular numbers | Counter shifts as digits change | `tabular-nums` on `.counter` |
| Transition scope | `transition: all 0.3s` | `transition-property: transform, background-color` |

Include file paths and properties when the snippet does not make them obvious.
Omit principles you checked and did not change (list them once as "checked, unchanged").

## Anti-patterns

| Don't | Instead |
|---|---|
| Polish before a direction exists | Decide primary + one accent, then polish |
| "Make it pop" with a second accent colour | Keep one accent; raise contrast or space instead |
| `transition: all` "to be safe" | Name the changed properties |
| Treat `outer = inner + padding` as law at large padding | Treat far-apart layers as separate surfaces |
| Brand-tinted image outlines | Neutral black/white alpha only |
| Exit as long and loud as enter | Exit quieter and shorter |
| Keyframes for hover/press | Transitions (they retarget mid-motion); keyframes only for staged one-shots |
| Shrinking hit areas to match small icons | Expand with a pseudo-element |
| Report "improved spacing and feel" | Before/after row with the property |

## Verify

- Polish: re-run the checklist on the changed files; `grep -rn "transition: all\|will-change: all"` returns nothing in what you touched; measure one icon button's hit area in devtools (≥40px); toggle a counter and confirm no width jitter; check images in light and dark mode.
- Direction: hold three random surfaces side by side; each shows the same family and no more than one accent.
- No browser or devtools available? State which checks were done by reading code only.
