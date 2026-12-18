# SVG pixel art: illustrations for READMEs, docs and slides

Hand-written SVG where every pixel is a `<rect>`. Good for README hero images, doc
diagrams with cute characters, badges and slide art: it scales crisply, diffs as text and
needs no build tool. For game sprites prefer pixelstudio (PNG) or Canvas matrices; for a
palette-exact sprite pipeline with lint, codeart2d's SVG profile
(`reference/codeart2d/svg-profile.md`).

## Design principles

### Pixel grid

- Each "pixel" is a `<rect>` of **7x7** user units; grid spacing 7 (no gaps). Pick another
  unit if needed, but keep one unit per file.
- Characters are typically 8-10 pixels wide and 8-12 tall.
- Position and reuse characters with `<g transform="translate(x,y)">`; translate by
  multiples of the unit so pixels stay on the grid.
- Add `shape-rendering="crispEdges"` on the root `<svg>` so viewers never anti-alias the
  seams between rects (otherwise hairline gaps appear at fractional zoom).
- Many same-colour rects can merge into one `<path d="M0 0h7v7h-7z...">` per colour once
  the design is final: smaller file, identical look.

### Colour palette

Keep it simple: **3-5 colours per character**.

| Part | Colours |
|---|---|
| Skin | `#FFDAB9` (light), `#E8967A` / `#D4956A` (blush/shadow) |
| Eyes | `#333` |
| Hair | `#8B5E3C` brown, `#2C2C2C` black, `#FFD700` blonde, `#C0392B` red |
| Clothes | the project's brand colour (e.g. `#4A9EDA` blue, `#74AA63` green) |
| Shoes / pants | `#444` |
| Accessories | `#555` glasses frames, `#FFD700` crown |

### Character template (7px grid)

```
Row 0 (hair top):  4 pixels centred
Row 1 (hair):      6 pixels wide
Row 2 (face top):  6 pixels - all skin
Row 3 (eyes):      6 pixels - skin, eye, skin, skin, eye, skin
Row 4 (mouth):     6 pixels - skin, skin, mouth, mouth, skin, skin
Row 5 (body top):  8 pixels - hand, 6 shirt, hand
Row 6 (body):      6 pixels - all shirt
Row 7 (legs):      2 + 2 pixels with a gap in the middle
```

Good: the template above, two eye pixels separated by two skin pixels, mouth centred.
Bad: eyes touching (reads as a visor), 1-pixel legs at this scale (reads as a skirt).

### Scene composition

- **Chat dialogue layout** (README hero): two characters on the left and right,
  vertically centred; chat bubbles between them alternating left/right; bubble tails
  point toward the speaker; arrows between bubbles show the direction of communication
  (`orient="auto"` markers); a tagline or decoration at the bottom.
- **Single character with label**: character centred, label text below, optional speech
  bubble above.
- **Group scene**: characters spaced evenly, optional ground line and background
  elements; keep the viewBox tight.

### SVG structure

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 W H" font-family="monospace"
     shape-rendering="crispEdges">
  <defs><!-- arrow markers if needed --></defs>
  <rect width="W" height="H" fill="#fafbfc" rx="12"/>   <!-- background -->
  <!-- characters: <g transform="translate(...)"> -->
  <!-- dialogue bubbles: <rect> + <polygon> tail + <text> -->
  <!-- arrows: <line> with marker-end -->
  <!-- labels: <text text-anchor="middle"> -->
</svg>
```

Put `shape-rendering="geometricPrecision"` back on bubbles and text groups if their
rounded corners look jagged (crispEdges is for the pixel rects).

### Chat bubble recipe

```xml
<!-- Blue bubble (left character speaks) -->
<rect x="110" y="29" width="280" height="26" fill="#e8f4fd" stroke="#4a9eda" stroke-width="1.5" rx="8"/>
<!-- Tail pointing left toward the character -->
<polygon points="108,41 99,47 108,46" fill="#e8f4fd" stroke="#4a9eda" stroke-width="1.5"/>
<rect x="107" y="40" width="3" height="7" fill="#e8f4fd"/>  <!-- covers the stroke at the junction -->
<text x="123" y="46" font-size="13px">Message here</text>

<!-- Orange bubble (right character responds) -->
<rect x="490" y="71" width="280" height="26" fill="#fdf2e8" stroke="#da8a4a" stroke-width="1.5" rx="8"/>
<polygon points="772,83 781,89 772,88" fill="#fdf2e8" stroke="#da8a4a" stroke-width="1.5"/>
<rect x="770" y="82" width="3" height="7" fill="#fdf2e8"/>
<text x="503" y="88" font-size="13px">Response here</text>
```

Emoji inside `<text>` are allowed (the source uses them as icons) but render differently
per OS and are wider than letters; budget for that (see pitfalls).

### Arrow recipe

```xml
<defs>
  <marker id="ar" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
    <polygon points="0 0, 8 3, 0 6" fill="#4a9eda"/>
  </marker>
</defs>
<!-- Right arrow: x1 < x2 -->
<line x1="392" y1="42" x2="465" y2="42" stroke="#4a9eda" stroke-width="2" marker-end="url(#ar)"/>
<!-- Left arrow: x1 > x2 (needs its own marker for the second colour) -->
<line x1="488" y1="84" x2="420" y2="84" stroke="#da8a4a" stroke-width="2" marker-end="url(#ar-o)"/>
```

Define one marker per arrow colour (`#ar`, `#ar-o`...); the source example references
`#ar-o` without showing it - copy `#ar` and change the fill.

## Workflow

1. **Understand the request**: which characters/objects, which scene (dialogue,
   portrait, group, diagram), which colours/brand, what size (compact badge vs wide
   README hero).
2. **Generate the SVG**: write it to a temp file or the project directory. Preview by
   opening it (`open f.svg` macOS, `start "" f.svg` Windows, `xdg-open f.svg` Linux) or,
   when you can read images, rasterize it (any SVG rasterizer, e.g. resvg or a browser
   screenshot) and look at the PNG yourself. Keep the viewBox tight: measure the actual
   content bounds.
3. **Iterate with the user**: they give feedback on a screenshot. Common fixes: overlap,
   arrow direction, spacing, sizing. Small tweaks with Edit, major redesigns rewrite the
   file. Typical: 2-4 iterations.
4. **Finalize**: no personal information in the SVG (names, e-mails, internal URLs);
   remove unused `<defs>`; tighten the viewBox; suggest the README line
   `![Alt text](filename.svg)` with a real alt text.

## Common pitfalls

- **Arrow direction**: `orient="auto"` follows the line; a line drawn right-to-left gets
  a left-pointing head.
- **Bubble overlap**: keep 38-44 px vertical spacing between bubble rows.
- **Text overflow**: monospace 13 px is about 7.8 px per character, an emoji about 14 px;
  measure before setting the bubble width.
- **Character overlapping bubbles**: keep the character x-zone and the bubble x-zone at
  least 10 px apart.
- **viewBox too large**: match it to the content plus ~10 px padding.
- **Tail stroke artifact**: always add the small `<rect>` at the bubble-tail junction to
  cover the stroke line.
- **Hairline gaps between pixels**: missing `shape-rendering="crispEdges"` or a
  non-integer `translate`.
- **GitHub rendering**: README SVGs are served as images - no external fonts, scripts or
  `<foreignObject>`; stick to `monospace` and inline shapes.

## Verify

- [ ] Opens in a browser with no hairline gaps at 100% and 200% zoom.
- [ ] Every arrow points the intended way; every marker id referenced is defined.
- [ ] Text fits inside its bubble with the widths above.
- [ ] viewBox = content + ~10 px; no unused defs; no personal info.
