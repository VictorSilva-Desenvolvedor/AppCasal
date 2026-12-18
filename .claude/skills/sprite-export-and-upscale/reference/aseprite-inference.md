# Aseprite inference: .ase/.aseprite -> JSON for engines and tools

An `.ase`/`.aseprite` file is a structured timeline of layered pixel (or tilemap) cels.
**Read and verify the file** rather than hard-coding expectations, and output what you
know *and* what you assumed. This works without Aseprite installed: the parser is a
standalone Node script.

Tools (bundled, MIT, from kyh/vibedgames):

- `scripts/aseprite/aseprite-inspect.mjs` - binary parser -> JSON; optional cel/tile decode.
  Needs only `node` (18+). `_lib/asset-tools.mjs` is the upstream generated build; do not
  edit it by hand.
- `scripts/ase_to_engine.py` - turns that JSON into runtime metadata (clips, frameMs,
  per-frame slices with pivot, bounds, empty frames, render order, `assumptions[]`).
  Python standard library only.
- Format details: `reference/aseprite-format-cheatsheet.md`.

## Before inferring, ask

- **Authoring intent** (tags / slices / user data) or **render intent** (visible pixels,
  bounds, ordering)?
- Do you need pixels (decompress cel images) or is structure only (layers, timing, tags)
  enough?
- Is the sprite RGBA, Grayscale, Indexed or Tilemap - and does that change the
  transparency/bounds logic?

## Core principles

1. **Chunk-driven**: skip unknown chunks by `chunk_size`; never crash on them.
2. **Per-frame timing**: `header.speed` is deprecated; each frame has its own duration.
   Fall back to speed only when a frame duration is 0.
3. **Separate decode modes**: fast metadata pass first; pixel/tile decode only when needed.

## Quick start

```bash
# <skill> = folder holding this skill's SKILL.md
node <skill>/scripts/aseprite/aseprite-inspect.mjs path/to/sprite.aseprite --json
node <skill>/scripts/aseprite/aseprite-inspect.mjs path/to/sprite.aseprite --json --decode-cels --pretty > sprite.inspect.json
python <skill>/scripts/ase_to_engine.py sprite.inspect.json -o sprite.runtime.json
```

Options of the inspector: `--pretty` (indent), `--decode-cels` (zlib-decompress cel and
tilemap data for bounds/summaries), `--max-decompress-mib N` (default 64: a hostile file
cannot make it allocate more; the run fails instead), `--palette-entries N` (palette
preview size, default 16), `--treat-index0-transparent` (indexed sprites: also treat index
0 as transparent - heuristic, off by default). Any path is read by content (magic number), so a file saved with the common typo `.aes` works too.
Exit code: 0 ok, 1 parse error (bad magic, underrun, size mismatch), 2 usage error.

On Windows use the same commands in PowerShell or Git Bash; in PowerShell, `>` writes
UTF-16 in Windows PowerShell 5.1 - prefer `| Out-File -Encoding utf8` or run from Git Bash.

## What you can infer reliably

Structure only: frame count + per-frame durations + total timeline; layer hierarchy
(child levels), blend modes, opacities, flags, optional UUIDs; per-frame / per-layer cel
placement, linked cels, z-index, opacity; tags (ranges + direction/repeat); slices
(frame-keyed rects, optional 9-slice + pivot); tilesets/tilemaps (tile size, count, masks
with ID + flips); palettes + transparency index; user data on layers / cels / tags /
tilesets; colour profile and external files.

With `--decode-cels`: tight per-cel bounds (non-transparent extents); then
`ase_to_engine.py` adds per-frame union bounds, **empty-frame detection** and the inputs
for sheet packing (bounds per frame).

## Common workflows

1. **Build engine metadata (JSON).** Inspect structure only; add `--decode-cels` when you
   need tight bounds. Emit `frames[]`, `layers[]`, `tags[]`/clips, `slices[]` and
   normalized `frameMs[]` (`ase_to_engine.py` does all of it). For deterministic render
   order use the z-index rule below plus layer order. For character grounding, emit the
   authoring anchors (slice / pivot / user data) but **validate the final foot placement
   against the exported PNG alpha bounds** before locking runtime offsets.
2. **Debug "why is this invisible?"** Check layer visibility and opacity; whether the
   cel is **linked** to another frame; for indexed sprites, the transparent index and
   background-layer semantics; whether the cel is on a hidden group.
3. **Slices -> hitboxes/anchors.** Use slice keys per frame for runtime hitboxes. Use the
   pivot when present; otherwise infer (slice centre, bottom-centre) and record it as a
   fallback (`pivotSource: "fallback:<kind>"`).

## Inference recipes (what to compute, and how to avoid lying)

1. **Effective timeline** - `frameMs[]` and `totalMs`: start with per-frame `durationMs`;
   a 0 ms frame takes `header.speedDeprecatedMs` (compat fallback); `totalMs = sum`.
   Keep both `rawDurationMs` and the effective value when debugging timing.
2. **Layer paths** - layer chunks carry `childLevel` (indent relative to previous
   layers). Keep a stack of names by level and build `"Group/Subgroup/Layer"` as a stable
   id. Do not treat groups as render folders: group blend/opacity depends on header flags.
3. **Render order (z-index)** - layer order is the order of layer chunks. Each cel has a
   `zIndex` that shifts it relative to its layer index. Deterministic order per frame:
   sort by `layerIndex + zIndex`, then `zIndex` as tie-break.
4. **Tight bounds per frame** (packing, hit-testing, overdraw): decode type-2 cels with
   zlib; RGBA/Grayscale pixel visible when `alpha > 0`; Indexed visible when
   `index != transparentIndex` (if your pipeline also treats index 0 as transparent,
   record it as a heuristic). Cel local bounds + cel `(x, y)` = sprite-space bounds;
   frame bounds = union over **visible** layers. Always say whether bounds came from
   pixel decode or only from cel width/height.
5. **Linked cels** carry no pixels: post-pass - look up the referenced frame's cel for
   the same layer and reuse its decoded bounds, dimensions and position.
6. **Tags -> runtime clips**: `from`, `to`, direction (forward / reverse / ping-pong /
   ping-pong reverse), repeat count -> `{name, from, to, direction, repeat, frameMs[]
   subset}`.
7. **Slices -> hitboxes/anchors**: keys become active "from this frame onward"; carry the
   latest key `<=` frame forward. Pivot when present; otherwise an explicit fallback
   (centre, bottom-centre...) recorded as such.
8. **Tilemaps** decode to a tile stream, not pixels: count unique non-zero tile IDs per
   frame/tag; track flips separately from the ID (`tileId = tileVal & idMask`). Do not
   treat tile ID 0 as empty unless the tileset flags say so (empty-tile semantics).

## Exporting for Phaser (`load.aseprite` + `createFromAseprite`)

`aseprite -b` -> `spritesheet.png` + `spritesheet.json`, then
`this.load.aseprite(key, png, json)` + `this.anims.createFromAseprite(key)`. The rules that
keep it correct:

- **Hide editor-only layers with a Lua script, not `--ignore-layer`**: the CLI flag
  silently no-ops on some files. Usual suspects: `bg`, `BG`, `Background`, `Text`,
  `Reflection`, `Layer 1`.

  ```lua
  -- hide-editor-layers.lua
  local spr = app.activeSprite
  local hide = { bg = true, BG = true, Background = true, Text = true, Reflection = true, ["Layer 1"] = true }
  for _, layer in ipairs(spr.layers) do
    if hide[layer.name] then layer.isVisible = false end
  end
  ```

  ```bash
  aseprite -b hero.aseprite --script hide-editor-layers.lua \
    --sheet-type packed --format json-array \
    --sheet hero.png --data hero.json        # NO --trim: feet origins hold only on a fixed canvas
  ```

  The loop covers top-level layers only; for layers inside groups recurse into
  `layer.layers` when `layer.isGroup`. The script changes visibility in the batch session
  only (it does not save the file).
- **Frame 0 is often a blank guide spacer.** Check `emptyFrames` (or the empty-frame
  note in `assumptions`) and drop it from the tag range or the export, or every clip
  starts with a hole.
- **`--format json-array`, `--sheet-type packed` or `rows`, NO `--trim`.**
  `createFromAseprite` looks frames up by index (`frames[i.toString()]`), which only the
  array layout gives; trim moves the feet per frame, so bottom-anchored origins drift.
  Keep the canvas fixed.
- **Build anims from the exported per-frame `duration`s** - `createFromAseprite` does it;
  hand-rolled anims pass `frames: [{ key, frame, duration }]` with no `frameRate`.
- **Never pass `duration` to `play()`** - it freezes on frame 1. Retime with
  `sprite.anims.timeScale`.
- Check before wiring: `hero.json` `frames` is an array with a `duration` per frame;
  load with `this.load.aseprite("hero", "hero.png", "hero.json")`,
  `this.anims.createFromAseprite("hero")`, `sprite.play("attack")`.

## Anti-patterns

| Wrong belief | Reality / do instead |
|---|---|
| "speed" is authoritative | Deprecated; frame duration is the timeline; speed only for 0 ms frames |
| A palette always exists with 256 entries | Parse palette chunks when present; indexed sprites still need transparent-index handling |
| Hard-fail on unknown chunks | Skip by chunk size; keep a summary (`unknownChunks`) for debugging |
| Decompress everything by default | Decode only what you need; cap large sprites |
| Indexed pixels are RGBA | They are palette indices; transparency is the header's transparent index. Map to RGBA only after parsing a palette, and record missing-palette cases |
| Linked cels can be ignored | You lose frames or get empty bounds: resolve links in a post-pass first |
| UI grouping = render grouping | Group compositing depends on header flags + blend/opacity validity; groups are structural unless you are writing a renderer |
| Authoring and render intent agree | Tags/slices/user data describe intent, pixels describe appearance; output both, never "correct" one with the other unless asked |

## Verify

- [ ] `timeline.frameMs` matches what Aseprite shows per frame (0 ms frames flagged).
- [ ] Every clip's range exists and contains no unintended `emptyFrames`.
- [ ] Pivots: `pivotSource` is `file` for anything the runtime relies on, or the fallback
      is accepted explicitly; foot placement checked against exported PNG alpha.
- [ ] `assumptions[]` read and passed on to the user / engine team.
