# Fold composition classes

<!-- Source: educlopez/ui-craft scripts/fold/classes.mjs @ 9dd5f45 (data and rules ported as prose; MIT) -->

Load in the `craft` lens for landing surfaces when the `fold_candidates` / `check_fold`
MCP tools are not wired. The catalogue exists for one reason: **variety cannot be requested
in prose.** Ten blind builds produced the same fold whether it was prescribed, permitted or
explicitly forbidden. So the fold class is *drawn*, not chosen — from the classes the
project has not spent yet — and the result is classified back from geometry to confirm what
was actually built.

A class says what the fold IS structurally. It never says what it contains.

## The six classes

| id | Name | Structure (what makes a fold belong) | Demands (what it must earn) | Sacrifices (the cost that makes it distinct) |
|---|---|---|---|---|
| `type-only` | Type-only | No visual occupies meaningful area in the fold. Language carries the whole composition. | The words must be worth the space. Weak copy has nothing to hide behind. | Any product demonstration above the fold. |
| `full-bleed-overlay` | Full-bleed with overlay | One visual spans the fold edge to edge; text sits over it. | Legibility against a surface you do not fully control, and a visual good enough to survive being looked at. | Fine typographic control — the type must stay simple to stay readable. |
| `split` | Split | Text on one side, a visual on the other, side by side, neither overlapping. | Almost nothing. This is the default every generator reaches for — ten blind builds produced it ten times, across two unrelated briefs. | Distinctiveness. Only 3 of 18 reference landing pages use a split fold, so it reads as generic unless something else carries the page. |
| `stacked` | Stacked | A text block, then the visual beneath it, in one column. Vertical reading order. | Ruthless economy in the text block, or the visual never gets seen. | Density — one idea above the fold, not two. |
| `product-dominant` | Product-dominant | The product itself occupies most of the fold; text is a narrow band above or below it, not over it. | A product that reads instantly at a glance. Complex UI fails here. | Narrative. No room to explain, only to show. |
| `band` | Horizontal band | A row of sibling elements of equal height runs across the fold as the dominant structure — a sequence, a ticker, a strip. | The order has to mean something. A strip of unrelated items is a card grid lying down. | A single focal point — attention is distributed by design. |

## Drawing without the MCP tool

The upstream `drawClasses({ used, count = 3, seed })` ranks every class and returns the top
`count` (clamped to 1–6). Do the same by hand:

1. Read `## Fold classes used` in `.ui-craft/brief.md` → the **spent** set.
2. Rank each class: **+2** if spent, **+1** if it is `split`. Lower rank first. `split` is
   held back on purpose — never a first suggestion — because it is the shape everything
   collapses into when nothing is chosen.
3. Tie-break **per project, reproducibly**: upstream hashes `"<project root>\0<class id>"`
   with 32-bit FNV-1a (offset `0x811c9dc5`, prime `0x01000193`) and sorts ascending. Same
   project → same order across runs; the next project starts somewhere else. Without a
   seed the table order above is used — which means every fresh project draws
   `type-only, full-bleed-overlay, stacked`; prefer the seeded order.
4. Take the first three, commit to one, and state its **sacrifice** in the plan. Never
   average candidates, never fall back to `split` because it "fits".

## Classifying the fold you built (manual `check_fold`)

Measure the fold (viewport), the largest visual's box and the text block's box (devtools or
a screenshot), then apply in order — first match wins:

1. No visual, or visual < 8% of the fold area → `type-only`. Confidence **low** if the
   visual is ≥ 3% or ≥ 40 textless structural boxes sit in the fold (a CSS-drawn product mock
   the eye sees but a detector misses — check the screenshot); otherwise high.
2. ≥ 3 equal-height siblings run across the fold → `band`.
3. Visual > 85% of the width and > 50% of the text box over it → `full-bleed-overlay`.
4. Visual > 50% of the fold and < 20% of the text over it → `product-dominant`.
5. Text and visual share a horizontal band and one sits clear of the other on x (24 px
   tolerance) → `split`; they share no band → `stacked`; overlap without covering → `split`
   (low confidence).
6. Anything unresolved → `split` (low confidence).

Report the drawn class next to the classified one, so "we asked for type-only and built a
split" is visible rather than a matter of opinion. Then append the built class to
`## Fold classes used`.
