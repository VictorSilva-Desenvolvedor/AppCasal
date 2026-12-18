---
name: pixel-art-fundamentals
description: Use when starting, judging or polishing pixel art — choosing native resolution and integer scale, picking or reducing a limited palette (PICO-8, Game Boy, NES, SNES, C64, DB16/DB32, Endesga, AAP-64, Lospec), building hue-shifted color ramps, shading from a light source (avoiding pillow shading and banding), selective anti-aliasing, selective outlines (selout), dithering (Bayer, Floyd-Steinberg, checkerboard, hand-placed), subpixel animation and jitter, retro hardware limits, HD-2D, palette swaps and day/night palettes. Triggers: "pixel art", "sprite looks blurry/soft", "dither", "reduce colors", "quantize", "color ramp", "hue shifting", "AA", "smooth the edges", "pillow shading", "8-bit", "16-bit", "retro look", "make it look professional", "polish", "add depth", "metal/fabric/stone/wood texture", "pixel perfect camera", "texture filter point". Works with any editor (Aseprite, LibreSprite, Pixelorama, GIMP); the Aseprite MCP server is optional. Not for painterly/vector 2D art.
---

# Pixel Art Fundamentals

Pixel art is not low-resolution painting. It is a medium where **every pixel is a
deliberate decision**, constraints are creative tools, and the test is simple: *if you
cannot tell what it is at 1x zoom, it has failed.* Fewer colors, fewer frames, more
impact.

This skill is the theory and quality bar shared by the other pixel-art skills
(`sprite-creation`, `sprite-animation`, `tilesets-and-maps`, `sprite-export-and-upscale`).

## Tooling (no MCP required)

| You have | Use it for |
|---|---|
| Any pixel editor (Aseprite, LibreSprite, Pixelorama, GIMP with pencil tool) | Drawing, indexed mode, palette load/save |
| Aseprite CLI / Lua (`aseprite -b --script x.lua`) | Batch quantize, palette conversion, scripted dither |
| Python + Pillow (`pip install pillow`) | `Image.quantize(palette=..., dither=Image.Dither.NONE/FLOYDSTEINBERG)`, nearest-neighbour resize |
| `scripts/pixel_audit.py` (stdlib only) | Verify colour count, stray semi-transparent pixels, off-palette colours, hidden upscale |
| Aseprite MCP server ([pixel-mcp](https://github.com/willibrandon/pixel-mcp), optional) | `quantize_palette`, `apply_auto_shading`, `draw_with_dither`, `get_palette`… driven by the agent |

With the MCP server: **remap with `quantize_palette`, never `set_palette`** — `set_palette`
only swaps the colour table without remapping pixels, which yields wrong colours in
indexed mode. The same trap exists in every editor: "replace palette" ≠ "convert to palette".

## Workflow

Each step has a done-criterion; do not move on until it holds.

1. **Fix the canvas.** Pick the native resolution (table below) and one pixels-per-unit
   for the whole project. *Done:* every asset uses the same grid; display scale is an
   integer.
2. **Pick the palette before drawing.** Start from a curated palette and tune it; don't
   invent 16 colours from scratch. Build ramps of 4–7 colours per material with hue
   shift (`reference/palettes-and-ramps.md`). *Done:* palette file saved (`.gpl`/`.hex`),
   ramps named per material.
3. **Silhouette** in one colour at target size. *Done:* recognisable at 1x, readable as a
   solid black shape.
4. **Block flat colours** from the ramps.
5. **Shade from one light source** (default top-left): shadows on surfaces facing away,
   1–2 darker hue-shifted shades; highlights sparingly on the lit edge; optional subtle
   reflected light in deep shadow. *Done:* covering the light side and the shadow side
   tells you where the light is.
6. **Outline** — choose the style once for the game (full, selout, inline/none,
   gradient). Full = 1 px dark edge everywhere, classic and most
   readable, for low-res sprites where readability beats subtlety; selout = outline only
   where the sprite would blend into the background (modern indie default); inline/none =
   edge is a darker shade of the fill, or no line (painterly); gradient = outline hue shifts
   warm/cool along the sprite (high quality, expensive to author). *Done:* the sprite separates from the backgrounds it will sit on.
7. **AA pass** — only diagonals and curves, only with ramp colours
   (`reference/antialiasing.md`). *Done:* no AA on straight edges, none against an unknown
   background.
8. **Dither** only where a gradient or texture needs it (`reference/dithering.md`).
9. **Verify** at 1x and zoomed, on the real background, then run
   `python scripts/pixel_audit.py art.png --max-colors N --palette project.hex`.
   *Done:* exit code 0.

## Resolution and display

```
Native res    Use case                         Examples
160 x 144     Game Boy / handheld retro        top-down handheld adventures
240 x 160     GBA-era handheld                 monster-collector RPGs, gothic action
256 x 224     SNES original                    16-bit JRPGs
320 x 180     Modern lo-fi 16:9 (1080p / 6)    precision platformers
320 x 240     Modern lo-fi 4:3 (480p / 2)      farming life-sims
384 x 216     1.2x SNES-ish                    top-down action RPGs (rendered higher)
480 x 270     1080p / 4 (clean integer scale)  many indies
```

- Smaller = retro, cheaper per frame; larger = more expressive characters, more work.
- **Integer scale only**: 320x180 x6 = 1920x1080 (crisp); x5 = 1600x900 (fine);
  x4.5 = blur. Letterbox instead of fractional scaling.
- Engine settings: Unity — Pixel Perfect Camera (`com.unity.2d.pixel-perfect`), texture
  Filter Mode *Point*, Compression *None*; Godot — Stretch Mode `canvas_items`/`viewport`,
  texture filter *Nearest*; web — `image-rendering: pixelated`,
  `ctx.imageSmoothingEnabled = false`, WebGL `NEAREST`; Phaser `pixelArt: true`.
  Full rule list with detection patterns: `reference/validations.md`.
- **Never rotate** pixel art by non-90° angles at runtime: pre-draw rotations (8
  directions at 45°) or accept a rotation shader with nearest sampling knowingly.

## Palette size guide

| Colours | Hardware / style | Good for |
|---|---|---|
| 4 | Game Boy, ZX per sprite | authentic retro, jams; forces strong silhouettes |
| 8 | CGA, early arcade | iconic, cheap animation |
| 16 | NES-ish, Master System, PICO-8, DB16 | indie sweet spot: shading + outline + accents |
| 32–64 | SNES per background, Amiga, Genesis, DB32, AAP-64 | rich ramps with hue shift |
| 128+ | — | painterly; no longer "restricted" |

Most modern indie pixel art uses 32–48 colours project-wide with ~16 per scene or
character. Hardware palettes (NES, Game Boy, SNES, C64 hex values), Lospec favourites and
mood mapping: `reference/palettes-and-ramps.md`.

## Shading styles

| Style | Look | Use for |
|---|---|---|
| Flat | one colour per surface | UI icons, minimal sprites |
| Cell (hard) | 2–3 bands with hard edges | cartoon, readable game sprites |
| Soft (dithered) | gradual via dithering | smooth surfaces, skies, realism |
| Clusters | hand-placed pixel groups | metal, fabric, organic texture |

Hue shift: shadows toward cool (blue/purple or the ambient/sky colour), highlights toward
warm (yellow/orange or the light colour); keep chroma in shadows; saturation peaks in the
midtones. No pure-black shadows, no pure-white highlights.

## Anti-aliasing — decision tree

```
Edge is ...
  diagonal / curved                          -> AA yes (1 px, ramp colour)
  vertical / horizontal                      -> no
  outer silhouette, background known & fixed -> maybe (test)
  outer silhouette, background varies       -> no (halo risk)
  inside a flat region                       -> no
Sprite <= 16x16, 1-bit/2-colour palette, or deliberately sharp style -> skip AA entirely
```

## Dithering — when

Yes: smooth gradients in restricted palettes (sky, water, lighting), implied texture
(rock, foam, smoke), transitions between two large flat regions, retro look (Bayer).
No: sprites < 32x32, high-contrast or silhouette edges, frequently animated objects (it
shimmers — keep the pattern in sprite-local space), UI. Floyd-Steinberg is for *image
conversion*; for authored art prefer ordered or hand-placed patterns. Model optical
mixing in **linear light**, not perceptual space (`reference/color-for-pixel-artists.md`).

## Subpixel rules (motion)

- Snap the camera to whole pixels every frame; round sprite positions when drawing.
- Floor eased animation positions; never let floats reach the renderer.
- *Subpixel animation* is a technique, not a bug: shift **colour** of edge pixels to
  suggest sub-pixel motion (breathing, bobbing) — see `reference/craft-patterns.md`.

## Request recipes

| Request | Do |
|---|---|
| "Reduce to N colours (with dithering)" | Inspect palette size → quantize to N (median-cut/k-means) with dither on or off → review ramps → audit with `--max-colors N` |
| "Add shading, light from top-left" | Quick: auto-shading (MCP `apply_auto_shading`, style smooth/hard, hue_shift on, intensity 0.3–0.7) then refine by hand. Precise: derive shadow/highlight per base colour, add to palette, paint shadows bottom-right, highlights top-left, reflected light |
| "Smooth the edges" | Find jaggies on diagonals/curves → 1–2 intermediate ramp colours → 1 px AA at steps → stop before it gets fuzzy |
| "Convert to NES / Game Boy / C64" | *Convert/remap* to the target palette (nearest colour), optional Bayer dither, remove AA, verify every pixel is in palette with `--palette` |
| "Make it look better / professional" | Reduce palette if bloated → shading from one light → selective AA on curves → contrast check |
| "Make it retro" | 4/8/16 colours → ordered (Bayer) dither → remove AA → pixel-perfect alignment |
| "Smooth out the colours" | Analyse colour distribution → Floyd-Steinberg → light quantize to clean → check transitions |

Fifteen step-by-step versions (gradients, unified palette, palette-swap setup, cell and
soft shading, ambient occlusion, full draft-to-polish): `reference/worked-examples.md`.

## Anti-patterns (quick list)

Pillow shading (dark rim, light centre regardless of light) · banding (parallel
same-width stripes) · jaggies / doubles in lines · PSD-soft rendering (downscaled photo
look) · AA colours outside the ramp · AA to the background (halos) · blanket AA ·
mixed pixel scales · non-integer scaling · too many colours / one-off colours per object ·
mid-tone gaps · pure-black outlines everywhere (use a dark of the fill) · over-saturated
palette (pull back ~20% from max) · thin 1-px protrusions that vanish · insufficient
contrast · frame-count obsession · detail that disappears at game scale · JPEG export.
Every one has cause and fix in `reference/craft-patterns.md` and
`reference/sharp-edges.md`.

## Errors and edge cases

- Quantize fails: target must be 2–256 colours and the sprite must not be blank.
- Converting to indexed with more than 256 colours needs a quantize first.
- Dithering with a 2–4 colour palette may look like noise; prefer flat or hatching.
- AA authored against transparency then shown on varied backgrounds: test in game.

## Reference map

| Read | When |
|---|---|
| `reference/palettes-and-ramps.md` | palette choice, ramps, hue-shift recipes per material, palette swaps, day/night, file formats, classic palettes |
| `reference/antialiasing.md` | where to AA, AA colour, selout, single/double/selective AA |
| `reference/dithering.md` | pattern library (8x8, 2/3-colour, hatching, retro console styles), selection guide, algorithms |
| `reference/craft-patterns.md` | creation playbook: clusters, hue shifting, subpixel, selout, hardware limits, HD-2D, tiles/autotile, proportions, frame economy, walk/attack cycles, sprite sheets |
| `reference/sharp-edges.md` | diagnosing a failure (rotation, mixed resolutions, scaling, filtering, colour explosion, jitter, dithering noise, export settings, sliding walk, halos, outline thickness) |
| `reference/validations.md` | reviewing engine/web code and project settings |
| `reference/worked-examples.md` | a full worked example to imitate |
| `reference/color-for-pixel-artists.md` | colour-science depth (CC-BY-4.0, meodai) |

## Verification

The skill worked when: the art reads at 1x; the audit exits 0 (no semi-transparent
pixels, colour count within limit, all colours in the palette); the display path scales
by an integer with nearest filtering; shading follows one light; AA appears only on
diagonals/curves; dithering produces a gradient or texture, not noise.
