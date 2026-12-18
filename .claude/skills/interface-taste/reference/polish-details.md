# Polish details

Read this in Polish mode. Each principle: the rule, why, how, and the edge case.
Use it when the UI feels off, flat, generic, cramped, jumpy or unfinished; when
building controls, cards, lists, dashboards, navigation, forms or toolbars; when a
component needs hover, active, focus, enter, exit, loading or empty states; and
when a frontend review needs specific before/after recommendations.

## Concentric radius

For nearby nested rounded surfaces:

```text
outer radius = inner radius + padding
```

Bad: card `border-radius: 12px` with an image inside at `12px` and `8px` padding
(the corners look pinched). Good: card `20px`, image `12px`.

Edge case: if the padding is large (roughly more than the inner radius), the
layers no longer read as concentric; treat them as separate surfaces and pick
each radius on its own. The goal is optical coherence, not formula worship.

## Optical alignment

Geometric centring is not always visual centring. Play triangles, arrows, stars,
chevrons and other asymmetric icons inside buttons usually need a 1–2px offset
toward their visual mass's opposite side (a play triangle moves right).

Order of fixes: (1) fix the SVG's viewBox or path so the icon is optically
centred everywhere; (2) only if you cannot edit the asset, adjust margin or
padding on that one usage. Check at 200% zoom.

## Shadows and borders

- Borders: separation between adjacent regions and focus rings.
- Layered shadows: depth for cards, buttons, dropdowns, popovers.
- Shadows should be transparent (alpha black, not solid grey) and subtle enough
  to work across light, dark and coloured backgrounds.

```css
.popover {
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.06),
    0 4px 12px rgba(0, 0, 0, 0.08);
}
```

Anti-pattern: a border and a heavy shadow on the same card "for safety" — pick the
one whose job you need.

## Text wrapping and numerals

- `text-wrap: balance` on headings and short titles.
- `text-wrap: pretty` on short-to-medium body text, captions, descriptions and list items.
- Neither on long prose, code or preformatted content (cost and no benefit).
- `font-variant-numeric: tabular-nums` on counters, timers, prices, tables and any
  updating number, so width does not jitter as digits change.

Older browsers ignore `text-wrap` safely; no fallback needed.

## Font smoothing

On macOS, apply antialiased smoothing at the root when the project does not
already do so (check the global stylesheet or the framework's base layer first):

```css
html {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
```

It has no effect on Windows or Linux; that is expected, not a bug.

## Image outlines

Images need a subtle inset outline so their edges do not blur into the surface.

```css
img {
  outline: 1px solid rgba(0, 0, 0, 0.1);
  outline-offset: -1px;
}

@media (prefers-color-scheme: dark) {
  img {
    outline-color: rgba(255, 255, 255, 0.1);
  }
}
```

If the project toggles dark mode with a class or attribute instead of the media
query, use that selector too. Use neutral black or white alpha. Never tint image
outlines with the brand palette. Skip transparent PNG/SVG logos (the outline
draws a box around them).

## Motion

Use CSS transitions for interactive state changes because they can retarget when
the user changes intent mid-motion. Reserve keyframes for staged one-shot
entrances or loading sequences.

Defaults:

- **Enter:** opacity + small `translateY` (4–8px) + optionally a light blur.
- **Exit:** shorter and quieter than enter, usually 150ms.
- **Press:** `scale(0.96)` for tactile buttons, with a way to disable it (a class,
  a prop, or `prefers-reduced-motion`) when the movement distracts.
- **Icon swaps:** cross-fade with opacity, scale and blur instead of instant
  visibility toggles.

Respect `prefers-reduced-motion: reduce` by dropping transforms and keeping
opacity. For choreography beyond state changes, use the `motion-design` skill.

## Transition scope

Never `transition: all`. Name the changed properties:

```css
.button {
  transition-property: transform, background-color, box-shadow;
  transition-duration: 150ms;
  transition-timing-function: ease-out;
}
```

Use `will-change` only to fix first-frame stutter, only on compositor-friendly
properties (`transform`, `opacity`, `filter`), and remove it if there is no
stutter. Never `will-change: all`. Tailwind: replace `transition-all` with
`transition-[transform,background-color]` or `transition-colors`/`transition-transform`.

## Hit areas

Interactive controls need at least a 40×40px hit area, ideally 44×44px where the
layout allows. Expand with a pseudo-element when the visible icon is smaller:

```css
.icon-button { position: relative; }
.icon-button::after {
  content: "";
  position: absolute;
  inset: -10px; /* 20px icon -> 40px target */
}
```

Expanded hit areas must not overlap neighbours; if they would, add spacing
instead of shrinking the target.

## States

For each interactive component, confirm the states it needs exist and look
intentional: hover, active/pressed, focus-visible (border or ring, never removed
without replacement), disabled, loading, empty, and enter/exit if it mounts.
