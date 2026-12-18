---
name: sprite-animation
description: Use when animating pixel-art sprites frame by frame — idle/breathing, walk and run cycles, jump/fall/land, attack (anticipation, smear, impact, recovery), hurt, death, blinks, bobbing coins, secondary motion and sub-pixel motion, in 1, 4 or 8 directions or isometric; planning key poses, frame counts, per-frame millisecond timing and holds, animation tags (forward, reverse, ping-pong), linked cels for static parts, and laying out sprite sheets for RPG Maker MZ ($ single-character sheets), Godot, Unity, Phaser, GameMaker or PICO-8. Triggers: "animate this sprite", "make it move", "walk cycle", "run cycle", "idle animation", "attack animation", "jump", "frames", "keyframes", "frame rate", "FPS", "frame timing", "duration", "loop", "ping-pong", "sequence", "duplicate frame", "linked cel", "sprite sheet", "4-direction walking character", "stiff walk", "floaty jump", "loop hitch", "foot sliding". Aseprite (MCP optional) or a stdlib Python renderer. Not for skeletal (Spine).
---

# Sprite Animation

Timing is the performance. Plan **key poses and milliseconds first**, draw the keys,
look at them, only then in-between; hold impact frames, cut frames rather than add
them, keep volume and clusters constant, and tag every frame an engine must play.

Before animating, the sprite must exist and be **rigged** onto named layers (head,
torso, arms, legs) — `sprite-creation` (rig mode). Theory of palettes/AA/subpixel
colour: `pixel-art-fundamentals`. Exporting the finished sheet for an engine or
upscaling: `sprite-export-and-upscale`. Putting the character into a scene:
`tilesets-and-maps`.

## Tooling — pick one

| You have | Frames, timing, tags, review |
|---|---|
| **pixel-mcp** | `add_frame` / `duplicate_frame` / `delete_frame` (1-indexed, last frame cannot be deleted), `set_frame_duration` (ms), `create_tag` (from, to inclusive, direction), `delete_tag`, `link_cel`, `get_sprite_info`, drawing tools. `reference/pixel-mcp-animator-workflow.md` |
| **aseprite-ai-artist MCP** | `frame` (`add`, `duplicate`, `durations` for a whole cycle), `tag`, `cel` (`move` a limb, `link`, `tween`, `oscillate`), `look op="filmstrip"` / `"onion"` / `"diff"`, `validate expect={layerFrames, mustNotOverlap}`. Workflow in `sprite-creation`: `reference/modes/animate.md` |
| **No MCP** (any editor or none) | Write a spec (palette + frame rows + animations) or a procedural generator → `python scripts/backends.py spec.json --out out --scale 4` writes `sheet.png` (1x), `sheet.json` (Aseprite json-hash: rects, durations, tags), `preview.png`, one GIF per animation; `python scripts/gallery.py out` builds an `index.html`. Optional Aseprite CLI backend: `--backend aseprite`. `reference/melodic-animate-workflow.md`, `reference/backends.md` |

A vision model reads only the **first frame of a GIF**: review motion from the filmstrip
/ `preview.png` (all frames side by side), not from the GIF.

## Workflow

1. **Brief the motion.** Extend the sprite's brief (`reference/brief.md`): cycles and
   their purpose (player actions need responsiveness; enemies and cutscenes can afford
   anticipation), directions (1 side-scroller, 4, 8, isometric), target layout from
   `reference/engine-layouts.md` (fixes frame size, frames per cycle, direction order,
   columns — e.g. RPG Maker MZ: 3 patterns x 4 directions at 48x48, played 0-1-2-1),
   2–6 done criteria a picture can fail. An existing `brief.md` is extended, not
   re-asked. *Done:* brief written beside the spec before the first render.
2. **Plan as a table** — per cycle: key poses, frame count, per-frame ms, loop direction.
   The table is the review rubric later. Engine layouts override craft defaults.
   *Done:* table written (use the `animation-director` agent from `sprite-creation` if
   available).
3. **Create the frames** (duplicate the base or the previous key), and link static cels
   (background, unchanged parts) so an edit lands everywhere.
4. **Block the key poses** only. Move limbs by moving cels/rows, not by redrawing.
   For anything beyond a couple of frames prefer a **procedural generator**: one
   `draw(direction, pose)` whose parameters (limb angles, step phase, bob, arm swing,
   squash) produce every frame, so frames stay on-model and a fix lands everywhere —
   `scripts/kit.py` (presets `chibi`/`standard`/`tall`, head and hair shapes, material
   ramps, `extra` callback) and `examples/walker/blacksmith.py` (4-direction walker),
   `examples/campfire/hero_mz.py` (hand-written MZ sheet). Copy the example with
   `kit.py` beside it before running.
5. **Look at the keys before in-betweens** (filmstrip / onion skin). *Done:* the keys
   alone read as the action.
6. **In-betweens**, then **timing**: holds on impact and apex, brisk transitions.
   *Done:* timing is not uniform unless the cycle is a mechanical walk/idle.
7. **Tag** every cycle (`idle`, `walk`, `attack` …; direction forward / reverse /
   ping-pong). Untagged frames are unusable by an engine. Frame names
   `<cycle>_<direction><index>` or the engine's own; list them in `sheet.order`.
8. **Review** (2–4 rounds): each done criterion pass/fail with a one-line reason, plus
   the cycle checks below. Fix the generator or the key, re-render, re-read. Stop when
   all pass, or at the budget with the failing criteria named.
9. **Deliver** `sheet.png` at 1x, `sheet.json`, GIFs, gallery path; under the engine's
   filename (MZ single character: `$<name>.png`, otherwise MZ reads an 8-character sheet).

## Frame counts and timing (starting points)

| Animation | Frames | Timing | Notes |
|---|---|---|---|
| Idle (subtle) | 2 (3rd middle frame smooths the fall) | 150–500 ms/frame, hold the low frame | down 1 px knees bent arms open → up 1 px; mass never changes; avoid 1 frame |
| Idle (active) | 4–8 | 6–8 fps | 6+ adds hair lag, sub-pixel; blink/look-around as occasional variants |
| Walk | 12 fluid · 8 balanced · 6 low-res · 4 keys only | ~100 ms at 8 frames (10–12 fps) | contact, down, passing, up; arms opposite legs; head path a triangle wave |
| Run | 6 (most cases) or 8 | 8 x 80 ms or 4 x 160 ms | contact + pass never cut; lean forward, extend limbs |
| Sprint | 4–6 | 15–20 fps | stretched legs, hair flow |
| Jump | 3–6 | apex hold ~200 ms | anticipation (skip for player control), up, invert at apex, fall (arms up, cloth flaps), contact squash; dust on takeoff/landing |
| Attack (light) | 3–6 | strike 40–60 ms, impact hold 100–150 ms | stance → anticipation → strike/smear → impact → recovery; player attacks: little or no anticipation |
| Attack (heavy) | 6–10 | 8–12 fps | more wind-up, slower recovery |
| Hurt | 2–4 | 100–200 ms total | one overshooting impact frame, slow recovery; small enemies squish |
| Death | 4–8, one-shot | 500–1000 ms | strongest frame first, partial recovery, give up, hit ground (1 px overshoot), rest |

Rough numbers: a heavy character is slower and weightier, a kid snappier; consistency of
counts across the cast matters more than the numbers. Removing a frame means lengthening
the rest. Conversions: 100 ms = 10 fps, 50 = 20, 33 ≈ 30, 16 ≈ 60. GIF delays are whole
hundredths and floor at 20 ms. Detail and sources: `reference/craft-animation.md`,
`reference/animation-frames-core.md`, `reference/pixel-mcp-animator-reference.md`
(retro console frame limits, timing patterns, engine import notes).

## Walk cycle — the poses

Contact (front foot lands, widest stance) → down (weight on front leg, body **lowest**)
→ passing (legs together) → up (push-off, rising); second half mirrors the first. For a
6-frame walk drop the second down pose of each half. The planted leg always moves back;
fix mirrored halves per frame when clothing is asymmetric. Top-down: 6 frames, draw 3 and
flip. Canonical sequence with arm and bob notation: `reference/cds-walk-cycle-keyframes.md`;
anticipation poses: `reference/cds-attack-anticipation.md`.

## Principles that survive at 16 px

- **Squash and stretch:** mass never changes (narrower = taller); 1–2 px always works,
  4+ px is cartoon and may break the silhouette; whole-pixel deformation only.
- **Smears:** one non-key frame at the fastest timing, connected to the previous frame;
  lines work as smears in tight palettes.
- **Overshoot / follow-through:** a stopping object passes its stop point, then settles;
  recovery may bounce past rest.
- **Secondary motion:** face and contents move one frame after the silhouette; hair and
  capes lag.
- **Sub-pixel animation:** shift colour/value of edge pixels to fake motion smaller than
  a pixel; needs ramp shades between colours — plan ramps first. Rendering-side
  sub-pixel **shimmer** is a different bug: snap positions to integers.
- **Directions:** 4 still allow 8-way movement; 8 symmetric = 5 unique facings (3 mirrored),
  asymmetric gear needs all 8. Top-down layering: feet behind legs behind torso behind head.
- **Mirroring** flips the light (top-left → top-right): repaint highlights or keep light
  overhead; swapped weapon hands pass in play but not in a standing rotation.
- **Isometric 2:1:** move 2 px across per 1 px vertical so motion stays on the grid.

## Cycle checks (every review round)

- Contact and passing poses are distinct; the stride reads in every direction.
- Body bob present and consistent; contact frames land at the same foot position
  (onion-skin frame 1 vs 5).
- Limbs separated from the torso (a separate material per limb draws the edge).
- Volume constant between frames — no swelling heads or shrinking feet; height constant.
- Seamless loop: last → first feels like 4 → 5 (play F1–F8–F1 with onion skin).
- Timing: impacts held; player attacks free of long anticipation; not a metronome.
- No root motion baked in: the cycle stays anchored; movement comes from game code.
- Fits the gameplay window (6 frames x 60 ms = 360 ms is too long for a 200 ms attack).
- With aseprite-ai-artist: `validate expect` with `layerFrames` (an effect only on its
  frames) and `mustNotOverlap` (blade never crosses the face).

## Anti-patterns → cause

Stiff walk → too few frames or a mirror without weight shift · floaty jump → no
anticipation, no apex pause, no impact frame · loop hitch → last frame drawn as an end
pose · cycle drift → root motion in the sprite · foot sliding → stride and game speed
disagree · shimmer → fractional positions · uniform timing → no holds · drawing every
frame from scratch → off-model frames (use cels or a generator) · judging motion from a
GIF's first frame.

## Sprite sheet layout

Aseprite: one tag per animation, export rows or columns with padding and a JSON sidecar
(tags, durations, slices); Unity's Aseprite Importer makes a clip per tag. TexturePacker:
trim, pad, rotate, engine-specific JSON/XML. Manual grid: rows = animations, columns =
frames (simple, wastes space). Atlas beats per-frame textures at runtime. Engine-exact
layouts (MZ characters, side-view battlers, Godot SpriteFrames, PICO-8, Pyxel) with
verification records: `reference/engine-layouts.md`.

## Verification

Done when: every done criterion passes (or the failures are named after the round
budget); `preview.png`/filmstrip shows distinct keys and constant volume; every frame
belongs to a tag; `sheet.json` durations match the plan table; the scripts' own tests
pass (`python -m unittest discover -s scripts`, 32 tests).

## Reference map

| Read | When |
|---|---|
| `reference/craft-animation.md` | sourced rules per cycle (Saint11, Slynyrd, Pixel Logic) |
| `reference/animation-frames-core.md` | frame-count table, 3-beat actions, easing, sub-pixel camera problem, sheet layouts, common bugs |
| `reference/cds-walk-cycle-keyframes.md`, `reference/cds-attack-anticipation.md` | pose-by-pose walk and attack |
| `reference/pixel-mcp-animator-workflow.md`, `…-reference.md`, `…-examples.md` | pixel-mcp step by step; 8 worked examples (breathing, coin, blink, 4- and 8-frame walk, jump, linked background, idle+walk+attack) |
| `reference/melodic-animate-workflow.md`, `reference/brief.md`, `reference/backends.md` | spec → sheet with the stdlib renderer; brief fields and done criteria; backend contract |
| `reference/engine-layouts.md` | engine sheet shapes |
| `reference/craft-static.md` | static craft the brief defaults to |
| `assets/palettes/README.md` | palette presets, key assignment, `render.py --snap` (with optional Bayer dither) |
