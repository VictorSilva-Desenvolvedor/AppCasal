---
name: sprite-export-and-upscale
description: Use when a finished pixel-art sprite or animation must leave the editor as files - PNG (frame, layer, background), animated GIF (timing, loop, exact palette, 1-bit transparency), spritesheets (strip, grid, packed, padding, trim) with JSON (Aseprite array/hash, TexturePacker, Unity, Godot) and import settings for Unity, Godot, Phaser, GameMaker or a custom engine; when an .ase/.aseprite file must be read without Aseprite (layers, cels, tags, slices, pivots, tilesets, palettes, per-frame durations) into engine JSON; or when art must be upscaled: integer nearest-neighbour, or Scale2x/EPX, Scale3x, hq2x/hq4x and xBR for retina and promo. Triggers: "export", "save as PNG/GIF", "animated GIF", "spritesheet", "texture atlas", "atlas JSON", "export for Unity/Godot/Phaser", "createFromAseprite", "parse .aseprite", "frame durations", "slices to hitboxes", "2x", "4x", "upscale", "pixel-perfect", "retina", "Scale2x", "hq4x", "xBR", "blurry when scaled", "for itch.io". Aseprite CLI, pixel-mcp, Node or Pillow.
---

# Sprite Export and Upscale

The 1x source is the master. Everything else — scaled PNGs, GIFs, sheets, JSON — is a
**derived file you regenerate**, never edit. Scale only by whole numbers, keep the
palette exact, and verify every output by numbers (size, frame count, colours) before
reporting it.

Upstream: drawing - `sprite-creation`; animation, tags and frame timing -
`sprite-animation`; palettes, colour limits and dithering - `pixel-art-fundamentals`;
tiles - `tilesets-and-maps`; procedural art scripts (whose own export notes live in
[pixel-art-in-code](../pixel-art-in-code/SKILL.md)). For a GIF drawn from scratch in
code for chat emoji or a README (size presets, easing), use
[animated-gif-creator](../../../animacao/animated-gif-creator/SKILL.md); this skill exports
GIFs from existing sprite frames. Engine-side import detail: `unity-2d`.

## Tooling (pick what exists; all three produce the same files)

| Need | Aseprite CLI (`aseprite -b`) | pixel-mcp (optional MCP) | `scripts/sprite_export.py` (Pillow) |
|---|---|---|---|
| Inspect | `--list-layers --list-tags` on the file | `get_sprite_info` | open the frames; `python -c` with Pillow |
| Read a `.ase`/`.aseprite` without Aseprite (layers, tags, slices, durations, bounds) -> engine JSON | `--list-layers --list-tags --list-slices` + `--data` | `get_sprite_info` | `node scripts/aseprite/aseprite-inspect.mjs f.aseprite --json --decode-cels` then `python scripts/ase_to_engine.py` (`reference/aseprite-inference.md`) |
| PNG, scaled | `in.aseprite --scale 4 --save-as out.png` | `export_sprite` / `export_png` (`scale`, `frame_number`, `layer`) | `scale in.png out.png --factor 4` |
| One PNG per frame | `--save-as out_{frame}.png` | loop `export_png` per frame | already have frames |
| Per layer | `--split-layers --save-as {layer}.png` or `--layer NAME` | `export_png layer=` | export layers from the editor first |
| GIF | `--tag run --save-as run.gif` | `export_gif` (`animation_tag`, `loop`, `scale`) | `gif frames/ out.gif --fps 10 --factor 2` |
| Sheet + JSON | `--sheet s.png --data s.json --sheet-type rows\|columns\|horizontal\|vertical\|packed --format json-array --list-tags --shape-padding 1 --trim` | `export_spritesheet` (`layout`, `padding`, `include_json`) | `sheet frames/ s.png --layout grid --padding 1 --json aseprite-array --tag run:4-11` |
| Edge-aware upscale | no (nearest only) | no | `scale --method scale2x\|scale3x\|scale4x`; hqx/xBR via ffmpeg (below) |

Install and the full CLI flag list: `reference/aseprite-cli.md`. pixel-mcp workflow,
examples and the former quick-export command are kept whole in
`reference/pixel-mcp-exporter-workflow.md`, `reference/pixel-mcp-exporter-examples.md`
and `reference/quick-export-command.md`. Without Python Pillow:
`python -m pip install Pillow`. Run tests with `python -m unittest discover -s scripts` (the `.aseprite` parser tests
skip without Node 18+).

## Workflow

1. **Inspect before exporting.** Get canvas size, frame count, per-frame durations,
   tag names and layer names (from a raw `.aseprite` with the bundled inspector when
   Aseprite is absent; empty guide frames and 0 ms frames show up in its
   `assumptions[]`). A requested frame, tag or layer that does not exist: list
   what does and ask - never export a guess. Frame numbering differs by tool
   (Aseprite UI and pixel-mcp are 1-based in some calls, CLI `{frame}` and JSON are
   0-based): say which you use.
2. **Pin the destination** (ask once if unstated) - it decides everything below:

   | Destination | Format | Scale | Layout / extras |
   |---|---|---|---|
   | Game engine (any) | PNG sheet + JSON | **1x**; engine scales the camera | grid or rows per tag, padding 1-2, point filter |
   | Phaser animated sprite (`load.aseprite` + `createFromAseprite`) | PNG + JSON **array** | 1x | packed or rows, **no trim** (fixed canvas keeps feet still), editor layers hidden by Lua |
| Phaser / web atlas of static frames | PNG + JSON hash (TexturePacker) | 1x or 2x | packed + trim |
   | Web page / docs | PNG at 2x-4x (or 1x + CSS `image-rendering: pixelated`) | integer | transparent |
   | Social, itch.io page, forum | GIF 2x-4x, loop forever | integer | under 2 MB; 10-15 fps |
   | Retina icons / app icons / promo | PNG via Scale2x/3x/4x, hqx or xBR | 2x-4x | compare first |
   | Print / poster | PNG 8x+ nearest | integer | solid background if printing |
   | Portfolio | PNG 1x **and** a scaled copy; sheet to show frames | 1x + 4x | |

3. **Export** with the tool row above. Name outputs by content and scale
   (`hero_run_4x.png`, `hero.json` next to `hero.png`); never overwrite the master;
   create the output folder first; use absolute paths with the MCP. Files overwrite
   without warning - check first when the name exists.
4. **Scale** (step 5 decides how). Scale before export or in the exporter, never by
   resizing a PNG in an image editor with its default (bilinear) filter.
5. **Verify** (§ Verification) and **report**: path, format, dimensions
   (`32x32 -> 128x128, 4x`), frame count, layout and cell size, colours, file size,
   JSON path, and the engine import snippet. Offer next steps (other scales, import,
   size optimisation).

Detailed format specs (PNG colour depth and compression, GIF timing in centiseconds,
disposal, delta frames, quantization, layouts, every JSON format, engine import):
`reference/export-formats.md`.

## Upscaling: which algorithm

Nearest-neighbour by an integer is the **default and the only correct choice for game
assets and pixel-perfect delivery** - the art is meant to be seen as square pixels.
Edge-aware upscalers add sub-pixels at diagonals; they *change the art* and suit
display-only copies (retina icons, store art, thumbnails), never the game's own sheet.

| Situation | Use | Why |
|---|---|---|
| Game sheet, tiles, anything the engine scales | nearest, 1x export | the engine or camera scales; filters stay point |
| Display at exact multiple, "keep it pixelated" | nearest Nx | identical pixels, no new colours |
| Fast pass over 100+ icons, transparent sprites | Scale2x / Scale4x | crisp, only source colours, alpha-safe |
| 3x target | Scale3x | full 8-neighbour rule set |
| Gradients, dithering, smooth final render | hq2x / hq4x | YUV pattern matching, anti-aliased edges (adds colours) |
| Hero / promo image, fine detail | xBR / Super-xBR | best diagonals, slowest, adds colours |
| Non-integer size (1.5x) | don't; scale to the next integer and let CSS/engine downsample | uneven pixel widths |
| Photo, painting, vector | not this skill (AI super-resolution / SVG) | |
| Screenshot of pixel art | xBR first, then optional light AI pass | |

Run `python scripts/sprite_export.py compare sprite.png compare.html` and look before
choosing: sometimes Scale2x at 2x beats hq4x. hqx and xBR are available through
ffmpeg's built-in filters: `ffmpeg -i in.png -vf hqx=4 out.png`,
`ffmpeg -i in.png -vf xbr=4 out.png` (n = 2, 3, 4). Algorithm detail, history,
benchmarks and anti-patterns: `reference/upscaling-algorithms.md`.

Upscaler gotchas: run it on the **1x original** (rerunning on an already-scaled image
just makes blur); indexed PNGs are converted to RGBA first (the output is RGBA - requantize
if you need indexed); hqx/xBR outputs can exceed a GIF's 256 colours.

## GIF rules

- Durations are stored in **centiseconds**: 100 ms = 10 cs. Under 20 ms browsers slow
  the frame to ~100 ms - the script raises them to 20 ms and warns.
- One **global exact palette** (no dithering) for pixel art; more than 255 colours
  means reduce the palette first (`pixel-art-fundamentals`), not let the encoder dither.
- Transparency is **1-bit**: semi-transparent pixels snap. Soft glows need a solid
  `--background`, PNG frames or WebP/APNG.
- Loop: 0 = forever (default for sprites), N = N times, play-once = no loop block.
  Some viewers loop anyway.
- Big file (GIF over ~2 MB, PNG over ~10 MB, or scale over 4x): warn before export and
  offer fewer frames, smaller scale, cropping to the animation bounds, or a sheet/video.

## Spritesheet rules

- **Padding 1-2 px** (Aseprite `--shape-padding`, plus `--inner-padding 1` when the
  engine filters) stops texture bleeding; 0 is fine only for point-filtered, unmipped
  grids that are sliced by exact cell size.
- Grid cells all take the largest frame's size; keep frames uniform or use trim+packed
  with JSON (`spriteSourceSize` keeps the original offset so the sprite does not jump).
- Tags travel in the JSON (`frameTags` name/from/to/direction); one row per tag is the
  easiest layout to slice by hand.
- Power-of-two sheet sizes only matter for old/mobile targets with mipmaps; say so,
  don't pad by default.
- Unity's rects are bottom-left origin; our `--json unity` writes both top-left `rect`
  and `rectBottomLeft`. Godot `AnimatedSprite2D` uses seconds or FPS, not ms.

Engine import settings (point filter, no compression, pixels-per-unit, Sprite Mode
Multiple, SpriteFrames, `this.load.atlas`) are in `reference/export-formats.md` and
`reference/pixel-mcp-exporter-workflow.md` § Game Engine Integration.

## Verification

- [ ] Output exists, extension matches the format, opens without error.
- [ ] Dimensions are exactly source x factor (sheet: cells x cell size + padding).
- [ ] Frame count of GIF/sheet equals the frames or tag requested; JSON frame count matches.
- [ ] No new colours from nearest/Scale2x/Scale3x (count unique colours before and after).
- [ ] GIF: timing and loop as intended; no dither noise; transparency edges acceptable.
- [ ] JSON sits next to the PNG with the same base name and `meta.image` points at it.
- [ ] Viewed at 1x and at the delivery scale with pixelated rendering (the compare
      page, or the engine with point filtering).

## Anti-patterns

| Don't | Do |
|---|---|
| Export the game sheet at 4x | 1x; scale the camera (integer) in the engine |
| Bilinear/bicubic/Lanczos to resize | nearest by an integer; edge-aware only for display copies |
| Upscale the already-upscaled file | always from the 1x master |
| JPEG anything | PNG / GIF / WebP lossless |
| Dithered GIF quantization | exact global palette |
| Edit the exported PNG | edit the source and re-export |
| AI upscaler on sprites | Scale2x / hqx / xBR; AI invents texture |
| "Always the highest-quality algorithm" | match the context; compare first |
| `--ignore-layer` to drop editor layers | Lua `layer.isVisible = false` in the batch session (the flag silently no-ops on some files) |
| `play({ duration })` to retime a Phaser anim | `sprite.anims.timeScale` (duration freezes on frame 1) |
| Trust `header.speed` or a guessed pivot | per-frame durations; pivot from the file or a recorded fallback |
| Sheet without JSON or with mismatched name | `name.png` + `name.json`, tags included |
