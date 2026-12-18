---
name: pixel-art-in-code
description: Use when pixel art should be made by code instead of painted in an editor - a Python/Pillow build script placing every pixel (bundled pixelstudio, no Aseprite or MCP), a pxl .px.js DSL with mirroring, outline, palette swaps and live viewer, a PixelSpec/SVG/rig/FX spec via codeart2d, sprite matrices for Canvas/HTML games, or hand-written SVG pixel illustrations for READMEs and slides. Also converts a photo or image into retro art with 28 era palettes (NES, Game Boy, PICO-8, C64, CGA) and loops it into an MP4/GIF with rain, snow, stars or fireflies; cleans AI-generated pixel art into palette-locked sprites; studies a reference sprite; fills the LPC sheet. Triggers: "pixel art in code", "sprite from a build script", "no Aseprite", "pxl", "sprite matrix", "canvas sprite", "PixelSpec", "turn this photo into pixel art", "Game Boy/NES style", "8-bit poster", "pixel art video", "README hero image", "SVG pixel art", "clean up this AI pixel art", "lock to my palette", "LPC sheet". Not for painterly or likeness art.
---

# Pixel Art in Code

The artwork's source of truth is **text**: a build script, a DSL file or a spec that
regenerates every output deterministically. You are the artist; the library is your hand.
Quality comes from one loop, never skipped: **render -> look with your own eyes ->
critique against a checklist -> fix the source -> re-render** (at least 2-3 passes
before showing the user).

Related skills: craft rules (palettes, ramps, dithering, AA, readability) -
`pixel-art-fundamentals`; drawing in an editor or via the Aseprite MCP -
`sprite-creation`; animation craft and the shared stdlib renderer -
[sprite-animation](../sprite-animation/SKILL.md); tilesets, maps and HTML scenes -
[tilesets-and-maps](../tilesets-and-maps/SKILL.md); export and upscaling -
`sprite-export-and-upscale`; image-model pipelines - `ai-2d-asset-pipeline`.

## Pick the engine

| Situation | Engine | Read |
|---|---|---|
| Default: Python available, any sprite, item, tile, animation, sheet | **pixelstudio** (bundled `scripts/`, Pillow only) | this file + `reference/patterns.md` |
| User has Node >= 22.18, wants a compact DSL, palette-swap families, scenes with lighting, or to **watch the painting live** | **pxl** (upstream CLI) | `reference/pxl-workflow.md`, `reference/pxl-api.md` |
| Art must live inside a JS/HTML game (Canvas, SVG, CSS UI) with no build step | **Canvas matrix sprites** | `reference/canvas-matrix-sprites.md` |
| Palette-exact PixelSpec, portable SVG, skeletal rig with planted feet, FX runtime, seam-proven autotiles, playable layouts, parallax | **codeart2d** (upstream scripts) | `reference/codeart2d/SKILL-codeart2d.md` |
| Messy or AI-generated PNG to clean and keep editing | **pixelpipe** (bundled) | `reference/cleanup.md` |
| Humanoid with full move set for an LPC engine template | **pixelstudio + lpc.py** | `reference/lpc.md` |
| Existing photo/image -> era pixel art (hardware palettes), optionally looped into MP4/GIF with weather/particle effects | **retro convert** (bundled `pixel_art.py`, `pixel_art_video.py`; ffmpeg for video) | `reference/retro-convert.md` |
| Illustration for a README, docs or slides (characters, chat bubbles, arrows) that must stay vector | **SVG pixel art** (hand-written `<rect>` grid) | `reference/svg-pixel-art.md` |

When the user names no engine, use pixelstudio and say so in one line. Whatever the
engine, always disclose code-drawn results as "code-drawn, no image model".

## 1. Brief

Decide and write down (one line of defaults is enough): canvas size (smallest that holds
the design - `reference/patterns.md` § Canvas sizes), palette with a **hard colour budget**
(`reference/palettes.md` § Budgets), style and proportions (chibi, heroic, tall tactical,
realistic), outline rule (selout, black, none, coloured), light direction (default
top-left), frame list and timings if animated (`reference/animation.md`). Check
`reference/learned/INDEX.md` for a studied style that matches; when one does, open its
card and follow its rules. For a larger brief file, use the shared format in
[brief.md](../sprite-animation/reference/brief.md).

## 2. pixelstudio loop (default engine)

Requirement: `python -c "import PIL"`; if it fails, `python -m pip install --user pillow`
(Windows, macOS and Linux alike; use `python3` only where `python` is Python 2).

1. **Build script.** Create `pixel-art/<slug>/build.py` in the user's working directory.
   Parametrize shapes (positions, squash, frame offsets) so animation frames become
   function calls, never hand-copied pixels.

   ```python
   import sys; sys.path.insert(0, r"<this skill>/scripts")   # absolute path to scripts/
   from pixelstudio import Sprite, PALETTES, ramp, mix

   BODY = ramp("#38b764", 5)            # hue-shifted 5-step ramp, dark -> light
   s = Sprite(32, 32, palette=BODY + ["#1a1c2c", "#f4f4f4"])

   def draw_slime(squash=0):            # parametric -> reuse for every frame
       s.ellipse(6, 12 + squash, 25, 27, BODY[0])                  # darkest first
       s.ellipse(6, 11 + squash, 24, 26, BODY[2], only="opaque")   # lighter, shifted to the light
       s.outline(BODY[0], where="inside")                          # selout
   draw_slime()

   s.preview("preview.png", scale=10)   # LOOK at this file
   s.stats()                            # and read these numbers
   ```
2. **Run** from the slug folder: `python build.py`.
3. **Look.** Read `preview.png`; add `s.save_silhouette()` and `s.zoom()` when unsure.
4. **Critique** point by point, in writing, with `reference/validations.md`; end with the
   verdict line `SHIP` or `FIX (list)`. Before finalizing, also check
   `reference/sharp_edges.md`.
5. **Fix** build.py and rerun. Minimum 2-3 passes.
6. **Deliver**: 1x master PNG **and** an integer display scale (4-8x); GIF and
   spritesheet + JSON if animated (`reference/export.md`). Report the 1x path. Open the
   files for the user when the host allows it (`open` on macOS, `start ""` on Windows,
   `xdg-open` on Linux); otherwise just list the paths.

Work at true pixel size; scale only at export and only by integers. Never hand-edit an
exported PNG - edit build.py and rerun. Randomness only through `noise(seed=)`.

### API summary (`scripts/pixelstudio.py`)

Colours: `"#hex"` | `(r,g,b[,a])` | palette index | `None` = erase. Most ops take
`only=` to clip: a colour (paint only over it), `"opaque"` or `"empty"` - the masking
system behind the shifted-shape shading recipe in `reference/techniques.md`.

| Area | Calls |
|---|---|
| Canvas | `Sprite(w, h, palette=None, snap=True)` · `s.layer(name)` · `s.frame(i)` · `s.use(frame=, layer=)` |
| Draw | `px` `line` `rect(fill=)` `circle(cx,cy,r,fill=)` (pixel-perfect) `ellipse` `polygon` `contour` `fill(x,y)` `clear` `get(x,y)` (None if transparent) `paste_png` |
| Pixel-art ops | `outline(c, where="outside"/"inside", diagonals=)` · `mirror_x` `mirror_y` · `shift(dx,dy,wrap=)` · `replace(old,new)` · `dither(box,c1,c2,mix,pattern)` · `gradient_dither(box,colors)` · `noise(box,c,density,seed)` |
| Colour | `ramp(base, steps, hue_shift)` · `mix(c1,c2,t)` · `PALETTES` · `s.set_palette(p, remap=)` · `s.to_palette(p, dither=)` · `s.quantize(n)` |
| Cleanup | `s.harden_alpha(threshold, steps)` · `s.despeckle(min_cluster)` · `s.dedupe_colors(tol)` · `s.dehalo()` · `s.clean(palette=, max_colors=, ...)` · `s.before_after(path)` |
| Animation | `s.add_frame(copy=True)` · `s.set_duration(ms, frames=None/"all"/[1-based])` · `s.tag(name, from, to, direction)` · `s.copy_cel(layer, from_frame, to_frames, link=)` · `s.del_frame` |
| Inspect | `s.preview(path, scale, grid=, labels=)` · `s.zoom(path, x0,y0,x1,y1)` · `s.save_silhouette(path)` · `s.stats()` · `s.save_swatch(path)` · `s.used_colors()` |
| Export | `s.save_png(path, frame, scale, bg)` · `s.save_gif(path, scale, tag, bg)` · `s.save_spritesheet(path, layout, scale, padding)` (+ Aseprite-style JSON) · `s.save_project` / `Sprite.load_project` / `Sprite.from_png(path, scale="auto", strip_bg=)` |

Worked examples in `examples/` (run from any folder; outputs land in the current
directory): `slime-build.py` (full API, 4-frame idle), `slime-bounce.py` (AI-generated 6-frame sheet → `from_png` + `clean` + colour-key → transparent GIF: `python slime-bounce.py <sheet.png> <out_dir> [height]`), `capybara-4dir.py` (4 directions x
4-frame walk), `anime-cast.py` (ten characters, ~20 lines each), `tactical-verdant-oracle.py`
(layered cloth, anatomy validation JSON), `tall-armored-hero-repulsor.py` (tall tactical
preset, oversized 120x72 attack cell), `lpc-catmage.py` and `lpc-knight-spear.py` (LPC
sheets), `knight-anim.py` / `knight-walkcycle.py` (puppet a pixelpipe-cleaned sprite:
`python knight-anim.py <clean.png> <out_dir>`).

### Knowledge routing

| Task | Read |
|---|---|
| Any new artwork: sizes, proportions, silhouette-first order, icons, tiles, scenes | `reference/patterns.md` |
| Ramps, shading, dithering, AA, outlines, textures, sub-pixel detail | `reference/techniques.md` |
| Frame counts, timing, walk construction, puppeting, oversized attack cells, loop hygiene | `reference/animation.md` |
| Humanoid full move set (walk/slash/thrust/spellcast/shoot/hurt) | `reference/lpc.md` + `scripts/lpc.py` |
| Palette choice, budgets, presets, swaps, learned palettes | `reference/palettes.md` |
| Export formats, Unity/Godot/Phaser import | `reference/export.md` |
| Cleaning generated or messy art, palette locking | `reference/cleanup.md` |
| Known failure modes and library gotchas | `reference/sharp_edges.md` |
| Per-iteration critique checklist | `reference/validations.md` |
| Studied styles | `reference/learned/INDEX.md` |
| Photo/image to era pixel art, hardware palettes, animated scene video | `reference/retro-convert.md` |
| Vector pixel illustrations for READMEs/docs/slides | `reference/svg-pixel-art.md` |

## 3. Hybrid path: clean generated or messy art

When the art comes from an image model, a screenshot or a sloppy upscale, pixelpipe is the
deterministic cleanup + lock layer:

```bash
python <skill>/scripts/pixelpipe.py gen.png --strip-checker --max-colors 24 --display 6
python <skill>/scripts/pixelpipe.py gen.png --palette my_game      # shared game palette
python <skill>/scripts/pixelpipe.py gen.png --strip-checker --study knight_style
```

It recovers the true grid (block sampling survives resampled upscales), strips baked-in
checkerboards, hardens alpha, despeckles, dedupes colours, locks the palette and writes
`clean.png`, `before_after.png`, `report.json` and a regenerable `build.py`. Then return to
the loop in § 2: edit, animate and palette-swap deterministically. Tuning per source type
and honest limits: `reference/cleanup.md`.

## 4. Learning from a reference sprite

Studying changes **this skill's** knowledge base. Resolve `<skill>` to the folder holding
this `SKILL.md`; write durable knowledge only there, never only in the caller's working
directory, `./pixel-art/` or `<file>_study/` (those are temporary).

1. `python <skill>/scripts/study.py <file> [--save-palette <name>] [--scale N] [--strip-checker]`
   -> `<file>_study/` with `zoom.png`, `swatch.png`, `silhouette.png`, `report.json`.
2. Read `zoom.png` and `swatch.png`. The report gives numbers (true size, palette, ramps,
   dither %, outline darkness); your eyes extract the techniques: cluster shapes, AA
   placement, where dither sits, how ramps map onto forms, outline on the light side.
3. Write `<skill>/reference/learned/NNN-<slug>.md` from `TEMPLATE.md`: pixel-level
   observations and **imperative rules**, not vibes, plus a "Do NOT copy" list.
4. Add one line to `<skill>/reference/learned/INDEX.md` in the same change.
5. If the lesson generalizes (animation, export, validation, cleanup), update that rule
   file and the routing table above too.
6. `--save-palette <name>` stores the palette in `<skill>/reference/learned/palettes.json`,
   auto-loaded as `Sprite(palette="<name>")`; confirm it landed under `<skill>`.
7. Before finishing, verify every new durable file resolves under `<skill>`.

Study styles and techniques, never trace a licensed character into a card or spec.

## 5. Other engines in one paragraph each

- **pxl** (`reference/pxl-workflow.md`): write `art.px.js`, `PXL build art.px.js --only a,b`,
  read `out/_preview/<name>.png`, patch with `PXL ascii` coordinates, rebuild; `PXL serve`
  for the live viewer. Install: `git clone https://github.com/crsolver/claude-pxl` (pinned
  `21fee41`) and use `node <clone>/bin/pxl.js`, or `npx github:crsolver/claude-pxl`.
  Full DSL: `reference/pxl-api.md`; lamps and normal maps: `reference/pxl-lighting.md`.
- **Canvas matrix sprites** (`reference/canvas-matrix-sprites.md`): semantic palette object,
  string-row matrices, a `drawPixelSprite` helper with `imageSmoothingEnabled = false`,
  `image-rendering: pixelated`, palette modes (flash, frozen, burn, poison, elite) as
  transforms, sprite registry, UI in the same border/highlight language.
- **codeart2d** (`reference/codeart2d/`): explicit-only in its own pipeline; specs in
  JSON/SVG, scripts from the pinned upstream
  (`https://github.com/0x0funky/agent-sprite-forge/tree/6b3da5c/skills/codeart2d`), numpy +
  Pillow, an SVG rasterizer (resvg-py preferred). Every tool writes a fresh `--output-dir`;
  quote every WARN/FAIL from the QA JSON verbatim.

- **Retro convert** (`reference/retro-convert.md`): confirm the style first (4 presets
  chosen for the request; skip the question when the era is named), at most one more
  question for an animation scene; `python <skill>/scripts/pixel_art.py in.jpg out.png
  --preset gameboy`, then `pixel_art_video.py out.png out.mp4 --scene night --gif`.
  14 presets, 28 named palettes, 12 scenes over 12 effects; verify colour count and that
  ffprobe opens the MP4. Output is a stylized picture, not an editable sprite: to keep
  editing, follow with pixelpipe (§ 3).
- **SVG pixel art** (`reference/svg-pixel-art.md`): 7-unit `<rect>` grid,
  `shape-rendering="crispEdges"`, 3-5 colours per character, 8-row character template,
  bubble and arrow recipes, tight viewBox, 2-4 iterations on user screenshots.

## Without vision or a GUI

If the host cannot read images, critique from `s.stats()` (colours used, isolated pixels,
semi-alpha, near-duplicate colours), `save_silhouette` bounding boxes and `PXL ascii`
grids, and tell the user the visual pass is theirs. Without Python, use pxl or Canvas
matrices; without Node, pixelstudio.

## Anti-patterns

| Do not | Do instead |
|---|---|
| Ship after one render | 2-3 see-critique-fix passes with the checklist written out |
| Edit the exported PNG | Edit the build script / DSL / spec and rerun |
| Hand-draw both halves or outlines | `mirror_x` / `mx: true`, `outline()` |
| Scale 1.5x or with smoothing on | Integer nearest-neighbour only; `imageSmoothingEnabled = false` |
| Sprinkle noise to make walls "less flat" | Marks with a cause (courses, stains, seams); noise only on granular materials |
| Gradients and blur inside tiny sprites | Ramps, cel bands, dither only on large spans |
| Deliver the preview contact sheet | Deliver the 1x master + integer display copy |
| Present code art as image-model output | Disclose "code-drawn, no image model" |

## Verify before delivering

- [ ] Validation checklist written with a SHIP verdict; sharp edges reviewed.
- [ ] Colour count within the brief's budget; no near-duplicate colours.
- [ ] 1x master + integer-scaled copy; animated: GIF watched for 3 loops, sheet JSON tags match.
- [ ] Output regenerates from source with one command; no randomness without a seed.
- [ ] Learned knowledge (if any) saved under this skill, indexed.

Tests for the bundled scripts: `cd scripts && python -m unittest test_pixelstudio test_retro -v`
(the video test skips without ffmpeg).
