---
name: sprite-creation
description: Makes or edits a pixel-art sprite end to end: canvas (16x16/32x32/64x64, RGB/indexed/grayscale, palette, layers), brief, concept, silhouette-first text grid, shade, outline, rig, cold review, measured checks (edit diff, palette conformance, loop), safe fixes, handoff to animation/export; or a user's reference image pixelated step by step with check-ins. Characters, portraits, props, creatures, items, icons, tiles, scenes, text. Triggers: "draw a sprite", "make pixel art", "create a 32x32 knight", "new canvas", "from scratch", "pixel art of X", "pixelate this image", "item icons", "RPG Maker face", "character portrait", "Game Boy/NES/PICO-8 style", "draw a circle/line", "outline", "rig this character", "split into layers", "review this sprite", "why does it look off", "looks AI-generated", "fix the hands", "more menacing", "concept sheet", "did my edit work", "check the loop", "headless batch", "Aseprite Lua script", ".aseprite file". Aseprite/LibreSprite/Pixelorama, Node or Python; MCP optional.
---

# Sprite Creation

A sprite is made in an order that keeps mistakes cheap: **decide → silhouette →
look → materials → shade → outline → look precisely → get judged by someone who
did not draw it → fix only what was named.** Every stage that changes pixels ends
by *looking* at the result; a tool saying "412 pixels changed" is not evidence.

Theory (palettes, ramps, AA, dithering, resolution) lives in `pixel-art-fundamentals`;
do not restate it here, apply it. Cycles go to `sprite-animation`, files for engines to
`sprite-export-and-upscale`, tilesets and composed or animated scenes (title screens,
cutscenes) to `tilesets-and-maps`. Hand-inked or brush illustration is not pixel art: do not
force it into a sprite grid.

## Tooling — pick one before the first pixel

| You have | How the stages map |
|---|---|
| **aseprite-ai-artist MCP** (live window or `--headless`; [install](reference/aseprite-ai-artist-install.md)) | Native: `preflight`, `sprite_info`, `draw` (kind `grid`), `look` (`preview`/`ascii`/`compare`/`filmstrip`), `recolor`, `transform`, `validate`, `export`. Full tool list: `reference/aseprite-ai-artist-tools.md` |
| **pixel-mcp** (willibrandon) | `create_canvas`, `add_layer`, `draw_pixels` (batch), `draw_line`, `draw_rectangle`, `draw_circle`, `draw_contour`, `fill_area`, `set_palette`/`get_palette`, `get_sprite_info`; look = `export_sprite` then view the PNG. `reference/pixel-mcp-creator-workflow.md` |
| **No MCP** — any editor, or Aseprite CLI/Lua, or Python | Write the grid by hand → `python scripts/pixel_grid.py write sprite.md sprite.png` → import; read back with `pixel_grid.py read sprite.png --region x,y,w,h`; preview with `render --scale 12`; palettes with `pixel_grid.py palette endesga-32 --format gpl`; mechanical audit with `pixel-art-fundamentals`' `pixel_audit.py` |
| **No MCP, engine sheet wanted** — stdlib renderer | Brief + spec (hand grid up to ~24x24, or a procedural generator; full-body humanoids adapt `sprite-animation`'s `kit.py`) → `python "<sprite-animation>/scripts/backends.py" spec.json --out out --scale 8` writes `sheet.png` (1x engine asset), `sheet.json`, `preview.png`; `gallery.py out`. Workflow: `reference/melodic-sprite-workflow.md` |
| **Node, a reference image** (no MCP) | `scripts/codixel/pixel.js`: background removal, pixelate, rig, animate, sheets, GIF, effects — reference-image mode below |
| **mattt aseprite-mcp** (`execute_lua`, `inspect_export`) or just the **Aseprite 1.3+ CLI** | Whole-sprite Lua mode below: one script builds and exports everything, then you look and correct |

The copied workflows (`reference/modes/*.md`) and rulebooks (`reference/rules/*.md`)
speak the aseprite-ai-artist vocabulary. Translate when you lack it:
`look op="preview"` = view a nearest-neighbour upscale (`render --scale`);
`look op="ascii"` = `pixel_grid.py read`; `draw` kind `grid` = `pixel_grid.py write`
then paste/import onto the right layer; `validate` = `pixel_audit.py` plus the
by-eye checklist in `reference/rules/07-review-checklist.md`.

**Live vs headless.** Live = the user's open window: they watch and can Ctrl+Z.
Headless = batch Aseprite with no window: the only results are your previews and the
files you save. Choose from the request (`--headless`, "in the background", a batch, CI
→ headless; "in my Aseprite", "this sprite" → live), **never from a failure**: if the
window is not attached, say so and offer headless as one question. Never fall back to
editing the user's `.aseprite`/`.png` on disk behind their back.

## Workflow

Done-criteria are in *italics*; do not move on until they hold.

1. **Connect and read the room.** `preflight` / open the file; `sprite_info` (real layer
   names, frames, palette). Not ready → stop and say what to fix (aseprite-ai-artist:
   `npx @pebbly/aseprite-ai-artist doctor`; its bridge listens on 127.0.0.1:9932; headless
   has no bridge by design). *Done:* you know what is open — "make it bigger" refers to it.
2. **Classify and plan the chain** with the routing table below; write it down.
   *Done:* a stage list you will report against.
3. **Brief — only for open-ended requests**, in **one** message stated as decisions
   (size, palette, view, light, outline, use), not a questionnaire. Defaults that are not
   worth a round trip: light upper-left, selective outline, PICO-8 when nothing is said.
   `reference/modes/brief.md`. *Done:* brief recorded; later stages obey it.
4. **Concept — for anything new.** Write the art spec, turn it into a ready-to-paste
   image-model prompt (concept sheet / storyboard), offer "I'll generate references" or
   "continue without" in the same message as the brief. Imported references are a guide
   on a locked layer, **never pixelised onto the canvas** — unless you are in
   reference-image mode (below), where pixelising is the method. `reference/modes/concept.md`.
   *Done:* a PixelSpec (landmarks, palette mapping, deviations) or an explicit "without".
5. **New document.** Canvas from the size table, colour mode (RGB modern; Indexed retro;
   Grayscale value studies), palette **before** drawing, layers in one batch
   (`base`, materials, `outline`, `fx`, or the rig), save immediately.
   `reference/modes/new.md`. *Done:* one-line confirmation of size, mode, palette, layers.
6. **Palette** if not settled: named game/palette → preset; era ("8-bit" → PICO-8,
   "Game Boy" → gameboy); joining a project → sample its palette; nothing → PICO-8.
   `reference/modes/palette.md` (or the `palette-smith` agent). *Done:* ramps per material.
7. **Draw.** Read the 2–3 subject rule files first (table below) and transcribe their
   ` ```grid ` templates instead of inventing shapes. Block the silhouette in one flat
   colour **as a text grid** (≤32x32 one grid; bigger: one grid per part/layer), look,
   fix the silhouette, separate materials (still flat), then shade, outline, text.
   `reference/modes/draw.md`. *Done:* silhouette readable as one flat shape at 1x.
8. **Shade** one step at a time: state the light, one shadow step (hue-shifted, not just
   darker), look, one light step, look — most sprites stop here; deep shadow only for
   32px+. `reference/modes/shade.md`. *Done:* reads as volume, not a stain.
9. **Rig** before any animation: split head, torso, arms, legs onto named layers with
   overlap at joints. `reference/modes/rig.md` (or `rig-builder`). Animation itself →
   `sprite-animation` (the copied `reference/modes/animate.md` stays as its source).
10. **Look precisely.** Preview for the read, ASCII/grid read-back for the pixel one row too
    low and the 3-run among 2s. Fix by editing the rows of that region and writing them
    back — only the region you send is touched.
    Then **measure** (step below). *Done:* `validate`/audit has no errors and the
    measurements below pass.
11. **Review cold.** A critic who did not draw it (the `pixel-critic` agent, a fresh
    subagent, or yourself running `reference/modes/review.md` *cold read first*) gets only
    the document and the brief. Ship when **no BLOCKING finding and score ≥ 7/10**.
    Otherwise fix loop (below), at most three rounds.
12. **Report** in a few lines: what exists (document, layers, tags, files), what you
    decided for the user, what you compromised and why, which mode (live/headless) —
    and show it (preview or file path), not an adjective.

## Reference-image mode (pixelate → rig → animate, one check-in per step)

Why: an agent writes code, it does not paint. Complex organic subjects (a dragon, a
character, wings, a face, a vehicle) drawn from imagination look bad; the same subject
converted from a real picture looks good. Small and simple things (crate, rock, icon,
tile) are still drawn directly with the chain above.

1. **Ask before drawing a complex subject**, in the user's language: "From scratch it
   won't look good — do you have a reference image, or should I still draw it from
   scratch?" Also ask size and use if unknown. From scratch anyway → keep it small and
   simple and show it at once. Look for an earlier approved version and match it.
2. **References come from the user.** Do not search for or download one unless asked.
   Someone else's artwork for a published game → say once that it needs permission (or
   use it only for pose and colours, or find a CC0/CC BY one), then do what they decide.
3. **One step, one image, one question** ("Is it right, or should I change
   something?"); go on only on a yes. Steps: remove background (`P.removeBg`, `erode:
   1–2` for a halo; busy photo → ask for a clean one or use an installed remover) and
   trim → pixelate (`P.resize` → `P.quantize` with `dither: true` → `P.cleanup` `tol:
   20` → `P.smoothEdge`; eyes turn grey → quantize at full size, then `resize` with
   `mode: true`) → bones (`P.Rig` for joints, `P.bend` for spines; read joints off
   `P.ruler`, check `rig.ownerMap()` + `legend()` before animating; under ~64 px or big
   turns → rig the full-size image and pixelate each frame) → animate with `P.ease`,
   numbered frame sheet + GIF → place in the scene → pack for the game (`P.pack`; state
   frame size, count, columns, delay). Outline only if asked, after the bones.
4. **"Skip the questions"** → run every step, show one sheet with all of them, then ask.
5. **Preview first, always:** GIF + checked frame sheet; sprite sheet, per-frame files
   and scripts only after the user likes the preview (also for effects, also when
   working alone).

"Show" in a terminal = save one PNG sheet (`P.sheet`, overwritten per version) in the
user's folder, open it yourself, give the full path; check motion on the numbered
sheet, not the GIF (a viewer shows only frame 1). Library:
`scripts/codixel/pixel.js` (Node, no dependencies; `const P = require(".../pixel.js")`;
tests `node --test scripts/codixel/pixel.test.js`). Its style rules (bands with a dither
strip only where two meet, `P.hueRamp`, flat vs round shading, pixel-perfect veins,
balanced repeated parts), effects (`P.Flame`, `P.Smoke`, `P.Flow`, `P.Breath`,
`P.HellFire`, beams, nova smoke), scenes (sky, rock, trees, water, gems), realistic
materials, real physics, motion-speed measurement and the self-critic checklist are in
`reference/codixel-reference-workflow.md` — read it whole before the first step of this
mode. Without Node: the same steps with Pillow or an editor, and `pixel_grid.py read`
to inspect the result.

## Measure, don't eyeball (review step for every pixel-changing pass)

An agent cannot watch a GIF or trust a tool that says "412 pixels changed". After each
pass, export the frame(s) to PNG and measure (`scripts/sprite_verify.py`, Pillow; the
MalloyTheDev aseprite-mcp server has the same checks natively as `diff_sprites`,
`assess_sprite`, `validate_loop`). Method and thresholds: `reference/verification-method.md`.

| Check | Command | Fails / warns when |
|---|---|---|
| Did my edit land where I meant? | `diff before.png after.png --expect interior` | **nothing changed** (wrong layer, stale selection, off canvas); change in the wrong bucket (a shading pass that moved the silhouette) |
| Palette conformance | `assess out.png --ramp "#..,#.."` | any drawn pixel off the declared ramp (a filter, blend or AA leaked); < 1.0 is a finding |
| Drawing health | `assess out.png` | stray pixels with no same-colour neighbour, art touching the canvas border, one tone over half the drawing, off-centre |
| Tile wraps | `assess tile.png --tile` | wrap seam > 2x interior contrast |
| Form and balance | `assess out.png --standing` | masses fused (few rows with air between limbs, many welded rows); a standing figure's mass centroid outside its feet |
| Ramp and colour-blindness | `assess out.png --ramp "#..,#.." --cvd` | the ramp's middle steps fall below 0.10 HLS saturation (hue crossed grey); touching colours that collapse under deuteranopia/protanopia |
| Built vs spec | `spec spec.json out.png --frame 32x32 --data out.json` (or `out.aseprite` with the Aseprite CLI) | canvas, layers, frame count, tags, slices or palette capacity differ from the spec; nothing verifiable |
| Loop / cycle | `loop f1.png f2.png ...` or `loop --sheet s.png --frame 32x32 --durations 120,80,...` (`--one-shot` for attack/hurt/death) | **error:** last frame repeats the first, empty frame. **warn:** duplicated adjacent pose (lengthen a duration instead), uniform timing, wobbling spacing, drifting contact row, a step changing > 20% of pixels (too fast / pop) |

Run the diff **per layer** when you can export layers: a composite can hide a change on
the layer underneath, and the reverse. Exit 1 means fix before review; quote the numbers
in the report. Tests: `python -m unittest test_sprite_verify` from `scripts/`.

## Whole-sprite Lua mode (optional; Aseprite batch)

When the sprite is fully specified (or a batch/CI job), skip the many small calls:
**one Lua program builds the whole sprite** (layers, frames, palette, tags), saves the
editable `.aseprite`, exports a flat PNG and an 8x preview; then look and correct the
script. Checklist: read the one `reference/aseprite-lua/*.md` the step needs (core-api,
drawing, animation, export, headless) → write one script → run → look at the scaled
PNG → correct and rerun. Start from `scripts/build_sprite.lua` (grid + legend + frames,
validates the grid, transaction, `pcall`, sheet + JSON with tags).

- Run with mattt/aseprite-mcp: `execute_lua` (script text; the workspace arrives as
  `app.params["aseprite_mcp_workspace"]`), then `inspect_export` on the PNG. Install:
  `go install github.com/mattt/aseprite-mcp/cmd/aseprite-mcp@latest`, then
  `aseprite-mcp --workspace <dir>` (`ASEPRITE_PATH` if not found). Without it:
  `aseprite -b --script-param out=<dir> --script-param name=hero --script scripts/build_sprite.lua`.
- Rules: `saveAs` the `.aseprite` and `saveCopyAs` the PNG (never work from the PNG);
  risky edits inside `app.transaction`; end with one `print` status line; no
  `Dialog`/`app.alert` (no GUI in batch); no text API (draw glyphs or import an image);
  if an `app.useTool` shape does not appear, use `image:drawPixel`; save in steps on long
  scripts; write only inside the workspace — the script has full file-system access, so
  run only code you trust.
- Then measure with `scripts/sprite_verify.py` (loop on the sheet, conformance on the
  PNG). Full upstream text: `reference/aseprite-lua.md`.

## The fix loop (step 11, and every `fix` request)

- **Snapshot first:** export the frame (PNG/GIF) and an exact copy of each layer you will
  touch (an `.aseprite` copy or the layer's grid rows).
- **Fix, don't redraw:** change only the pixels the finding points at. Changed more than
  ~¼ of a layer's opaque pixels? That was a redraw — restore and make the smaller fix.
- **Decide by blind comparison, not by score:** scores from separate critic calls are not
  on one scale. Show one critic both versions as `a.png`/`b.png` in coin-flipped order;
  keep the fix only if it wins and the BLOCKING finding is gone. Two rejected rounds in a
  row end the loop.
- Rounds exhausted with a BLOCKING finding or < 7/10: report it and ask whether to run
  more (headless/batch with nobody to ask: stop and say so). Nothing changes after the
  last critique. A cold read that does not name your subject is the most important finding.
- Editing someone's art: never assume layer names; say the plan in one line before
  palette changes, resizes, merges or edits to layers you did not create; scope with a
  selection or layer. Vague requests ("more menacing", "off / uncanny") are interpreted
  per `reference/modes/fix.md`.

## Routing

| The user wants | Chain (each name is `reference/modes/<name>.md`) |
|---|---|
| Something new, loosely described | brief + concept (one message) → new → palette (if open) → draw → shade → review |
| Something new, fully specified | concept → new → draw → shade → review |
| A picture they supplied turned into a sprite | reference-image mode (above), then review; or, if they want it redrawn rather than converted: brief → concept (reference step) → new → draw → review |
| A complex organic subject with no picture | ask for a reference first (reference-image mode, step 1) |
| A character to animate | the drawing chain (storyboard in the concept prompt) → rig → `sprite-animation` → review |
| Tiles, terrain, level art | brief → concept (environment sheet) → `tilesets-and-maps` (source: tileset) → review |
| A retro look, colours changed, cleanup | palette → review |
| "It looks flat", light, volume | shade → review |
| A change to existing art | fix → review |
| An opinion ("is this good?") | review only — report, do not edit unless asked |
| Files for an engine | review → `sprite-export-and-upscale` (source: export; nine-slice/pivot slices there) |
| Words on the art | draw (Text section, bitmap font `assets/fonts/pixel5x7.json`) → review |
| Share in the upstream community gallery (optional) | review → submit |
| Fits no row ("rename the layer") | do it directly, look if pixels changed, say what you did |

## Subject rules — read 2–3, not all

| Drawing | Read `reference/rules/…` |
|---|---|
| Any character | `30-proportions-by-size`, `31-anatomy-and-pose`, `36-character-design` |
| Face, eyes, expression / portrait | `32-heads-and-faces`, `33-eyes-and-expressions` / `38-portraits` |
| Hands, feet, held weapon | `34-hands-and-feet` |
| Hair, clothing, armour, capes | `35-hair-and-clothing`, `23-materials-soft` |
| Turnaround, top-down, 8 directions | `37-views-and-directions`, `47-top-down-animation`, `75-rotation-and-turnarounds` |
| Animals / monsters | `50-quadrupeds`…`53-small-creatures` / `54-monster-design` |
| Sky, landscape, background | `60-skies-and-atmosphere`, `61-landscapes-and-terrain`, `62-parallax-backgrounds` |
| Trees, water, ground | `63-trees-and-foliage`, `64-water`, `65-ground-rocks-grass` |
| Tiles, buildings, rooms | `66-tiles-and-autotiling`, `67-architecture-and-interiors` |
| Depth: perspective, isometric, solids | `70-perspective`, `71-isometric`, `72-3d-forms` |
| Items, weapons, vehicles | `73-props-and-items`, `74-vehicles-and-machines` |
| Fire, smoke, magic, hits, weather | `80-vfx-fire-smoke-magic`, `81-impacts-and-game-feel`, `82-particles-and-weather` |
| UI, icons, text | `83-ui-and-icons`, `84-bitmap-fonts` |
| Colour, materials, light | `20-color-for-pixel-art`, `22-materials-hard`, `23-materials-soft`, `24-lighting-scenarios` |
| Retro platform look | `21-limited-and-platform-palettes`, `90-platform-styles` |
| Lines, clusters, AA, dither, small sizes | `10-…` to `14-readability-and-scale` |
| Whole scene | `91-composition-and-scenes` |
| Review, "looks AI-made" | `92-generated-art-tells`, `07-review-checklist` |
| Any animation | `05-animation`, `40-timing-and-spacing` … `46-subpixel-animation` |

Core discipline every stage assumes: `00-core-principles` … `07-review-checklist`.
Index: `reference/rules/README.md`. Each subject file has *Rules, By size, Templates,
Procedure, Mistakes, Review, Sources*. Check any template before use:
`python scripts/pixel_grid.py check reference/rules/34-hands-and-feet.md`.

## Canvas quick table

| Use | Sizes |
|---|---|
| Icons / items | 8x8 (one idea), 16x16, 24x24, 32x32 |
| Characters | 16x16 (3 px head, no nose), 32x32 (face suggestion, armour pieces), 48x48, 64x64 (risk becomes noise) |
| Tiles | 16x16, 32x32, 64x64 |
| Scenes | 128x128, 256x256, 320x240 / 320x180 (see `pixel-art-fundamentals`) |

Coordinates: origin (0,0) top-left, x right, y down. Unspecified "create a sprite":
64x64 RGB plus a placeholder, then ask for refinements. Indexed: set the palette first
(≤ 256 colours). A document always keeps at least one layer.

## Specialists (optional)

`agents/` holds four installable subagents: `palette-smith` (palette + ramps),
`rig-builder` (layer rig), `animation-director` (key poses, ms timing, tags, storyboard
panels), `pixel-critic` (read-only scored critique, blind A/B mode). Their tool lists
assume the aseprite-ai-artist server registered as `aseprite-artist`. Run them one at a
time — they edit the same document. Brief each with the brief, the PixelSpec, the
document name and the stage it owns. Without subagents: run the matching mode yourself
and, for review, start a fresh context or at least do the cold read before rereading
the brief. `templates/AGENTS.section.md` is a ready section for a project's AGENTS.md. Claude Code
users can add a `PostToolUse` hook on the draw/recolor/transform tools that injects, once
per session: *"You just changed pixels. Call `look` before deciding whether it worked."*
Without hooks, the rule in step 10 is the reminder.

## Anti-patterns

- Skipping the brief on an open-ended request, or asking about what a default covers.
- Skipping the concept offer on something new; pixelising a reference and calling it
  art without the cleanup, rig and check-in steps of reference-image mode.
- Searching the web for a subject reference the user did not give; handing over game
  files before the preview was approved.
- Drawing with forty one-pixel calls (forty undo steps) instead of one batched grid.
- Detail before the silhouette reads; shading a bad silhouette.
- Turning the palette lock off when a colour snaps far (ΔE > 12) — say the palette lacks it.
- Grading your own work; polishing on a fresh critic's whim; redrawing instead of fixing.
- Declaring done without a look and a review; changing pixels after the last critique.
- Leaving scratch layers, a changed active frame or unannounced palette additions.
- Guessing layer names; resizing, re-indexing, flattening or overwriting without a request.
- Generic AI tells (equal detail everywhere, soft AA, pillow shading, noise as texture):
  catalogue with detection in `reference/rules/92-generated-art-tells.md`.

## Verification

The skill worked when: the critic's cold read names the subject; no BLOCKING finding
and ≥ 7/10 (or the outstanding finding is reported); `validate` / `pixel_audit.py`
exits clean; `sprite_verify.py` passes (conformance 1.0 on a declared ramp, loop
without errors); the silhouette reads at 1x; layers and palette match the brief; the report
lists decisions, compromises and file paths. For grids: `pixel_grid.py check` exits 0.

## Reference map

| Read | When |
|---|---|
| `reference/modes/<stage>.md` | running that stage: studio, brief, concept, new, palette, draw, shade, rig, animate, tileset, review, fix, export, submit |
| `reference/rules/*.md` | before drawing a subject (table above) |
| `reference/aseprite-ai-artist-tools.md` | exact ops and parameters of the 18 tools |
| `reference/aseprite-ai-artist-install.md` | installing the server/extension per agent, headless, Windows/Steam paths, `run_lua` gate |
| `reference/aseprite-mcp-landscape.md` | choosing among Aseprite MCP servers |
| `reference/palette-presets.md` + `assets/palettes.json` | the 2006 bundled presets and their provenance |
| `reference/pixel-mcp-creator-workflow.md`, `…-tools.md`, `…-examples.md` | working with pixel-mcp; 10 worked examples (heart, star, sword, gem, character, coin, Game Boy, NES enemy, grass tile, chest) |
| `reference/codixel-reference-workflow.md` + `scripts/codixel/pixel.js` | reference-image mode; effects, scenes, realistic materials, physics, motion speed |
| `reference/verification-method.md` + `scripts/sprite_verify.py` | measuring edits, drawings and loops (diff buckets, conformance, loop faults) |
| `reference/aseprite-lua.md` + `reference/aseprite-lua/*.md` + `scripts/build_sprite.lua` | whole-sprite Lua mode: API summaries, batch-mode limits, export and Godot handoff |
| `reference/melodic-sprite-workflow.md` | brief → spec → render → review loop with the stdlib renderer; output-folder rule; project palette rule; RPG Maker faces and icons |
