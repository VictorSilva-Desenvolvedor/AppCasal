# Verification method (MalloyTheDev/aseprite-mcp)

Verbatim excerpts from MalloyTheDev/aseprite-mcp@ebf1f2b (MIT, see `../LICENSE-MalloyTheDev-aseprite-mcp.txt`): the README bullets that state the method and the TOOLS.md entries of the measuring tools. Our Pillow port for exported PNGs is `scripts/sprite_verify.py` (`diff`, `assess` with `--standing`/`--cvd`, `loop`, `spec`); the MCP tools themselves need the upstream server (Aseprite 1.3+, Python 3.10+, `git clone https://github.com/MalloyTheDev/aseprite-mcp && cd aseprite-mcp && uv sync`).

## Ported measures and thresholds (our `sprite_verify.py`)

| Upstream | Port | Numbers (same as upstream) |
|---|---|---|
| `row_structure` | `assess` -> `row_structure` | welded row: one run >= 70% of the bbox width; finding when rows with air < 40% or welded rows > 30%, only for an articulated shape (a row with air or a waist >= 2px) with no full-height gutter (a sheet of panels is skipped) |
| `ramp_chroma` | `assess --ramp` -> `ramp_chroma` | hue span (max pairwise), HLS saturation floor over the interior (ends excluded when >= 4 steps), grey step = saturation < 0.10 |
| `standing=True` (`base_of_support`) | `assess --standing` -> `support` | base = contact runs >= 2px wide in the bottom 6% of the drawn height; margin = min(cx - left, right - cx); negative = falling; `naive_base` shows what a 1px dangling limb would have done |
| `check_cvd` (`cvd_recheck`) | `assess --cvd` -> `cvd` | touching pairs with CIEDE2000 >= 2.3 normally and < 1.3 after the Vienot deuteranopia/protanopia matrix (linear RGB). Not ported: the notan under simulation (upstream calls it the weaker of the two) |
| `validate_asset_against_spec` | `spec SPEC ASSET` | checks canvas, layers, frames (sum of `frame_count`), tags, slices, palette capacity; `checked`, `unverifiable`, `verifiable`. PNG gives canvas (or `--frame WxH` cell) and non-empty cell count; indexed PNG gives palette size; `--data` (Aseprite `--data` JSON with `--list-layers --list-tags --list-slices`) gives layers/tags/slices; `.aseprite` runs the Aseprite CLI (PATH or `$ASEPRITE`) and, without it, exits 2 telling you to export PNG + JSON. JSON spec always; YAML needs PyYAML |

## README: the checks

- **Work you can check** - `assess_sprite` measures the drawing itself: pixels with no
  neighbour of their own colour, jagged diagonals, how much of the canvas the art fills,
  whether it is centred, and what fraction of it sits exactly on a declared ramp. An agent
  cannot look at its own sprite, so every fault comes back as a line saying what it is and
  which tool puts it right, and `remove_stray_pixels` is the one that answers for noise.
- **Edits you can check** - `diff_sprites` compares two frames and says what changed, in
  buckets that mean different things: pixels that entered or left the *silhouette*, pixels
  repainted inside it, and pixels that changed only their alpha. An edit that silently went
  nowhere, to the wrong layer, inside a stale selection, off the canvas, looks exactly like
  an edit that was not needed, so "nothing changed" is reported loudly rather than quietly.
  Pass `expect=` to turn the measurement into a check.
- **Animation you can check** - `offset_cels` moves a cel along a line or an arc across
  any number of frames in one launch, with the spacing distributed so it reads as speed
  rather than as a limp; `tween_cels` does the other three things an inbetween does,
  scaling, turning and fading one drawn cel across frames, with the anchor on the contact
  edge so a squash lands on the ground; `smear_frame` draws one frame's subject along its
  own movement, stepping down a declared ramp so the trail stays on the palette;
  `apply_timing_curve` gives the cycle a shape in time by setting durations, never by
  duplicating a frame; and `validate_loop` measures the result and names the faults a
  still frame hides: a wrap frame repeating the first, a pose held by duplication,
  placeholder timing, a contact edge that drifts.
- **Calls you can check** - the three bullets above measure the artwork; this one measures
  the call. A tool that did something other than what it was asked for is the failure this
  server keeps finding, and it is always quiet, so the result says *what* happened rather
  than that it happened. A write whose selection excluded every pixel reports
  `pixels_outside_selection` rather than a bare `ok`. `shade_region_by_light` and
  `specular_highlight` report `region_components` and `region_bounds`, because `base_color`
  scopes by colour *distance* and two materials' ramps are routinely closer than the
  default tolerance: every step of a gold ramp is within it of a step of a brass one, so a
  pass can land somewhere its caller never looked. `generate_ramp` reports `distinct` and,
  when lightness clamping has collapsed two steps onto one colour, the `light_range` that
  would not have. `dither_band` names the two colours its 1-based steps resolved to.
  Every one of those exists because its absence cost a debugging session, and the
  [showcase generators](https://github.com/MalloyTheDev/aseprite-mcp/blob/ebf1f2bc16d8a59211e03a7ed44b545699697270/scripts/showcase/README.md) are where they were spent.
  Pixel art is authored, not rendered, and the server now takes it that way:
  `draw_pixel_map` accepts the same character grid `get_pixels(format="map")` emits, so
  per-pixel intent can be written down and read back. A caller handed only a
  thousand-entry coordinate list does not write a thousand considered pixels, it writes a
  formula that emits them, and a formula produces the smooth monotone surfaces that make
  generated pixel art look generated.
  The shape is uniform rather than nearly uniform: **every result that describes a
  sprite carries `ok`**, which thirty of them did not until the key moved into the one
  function they all return through, and a workflow manifest reports the same pixel
  counters at its top level as a bare call does, so one check reads both.

## README: animate it, then measure the animation


<p align="center">
  <img src="https://raw.githubusercontent.com/MalloyTheDev/aseprite-mcp/ebf1f2bc16d8a59211e03a7ed44b545699697270/docs/assets/showcase/throw.gif" width="420" alt="A shaded ball thrown along an arc with its shadow tracking along the ground">
</p>
<p align="center">
  <sub>One <code>offset_cels</code> call for the arc, one for the shadow, one
  <code>apply_timing_curve</code> for the timing, then <code>validate_loop</code> to check it.</sub>
</p>

```python
frames = list(range(1, 13))
offset_cels("throw.aseprite", "ball",   frames, dx=46, arc_height=20)   # the arc
offset_cels("throw.aseprite", "shadow", frames, dx=46)                  # straight along the ground
apply_timing_curve("throw.aseprite", curve="hold_extremes", base_ms=70)
validate_loop("throw.aseprite", layer="ball", loops=False)
```

```text
spacing      8.06  6.4  6.4  5.0  4.03  4.0  4.03  5.0  6.4  6.4  8.06
contact_row    32   25   20   16    13   12    12   13   16   20   25   32
durations     175   70   70   70    70   70   175   70   70   70   70   70
passed: true
```

An agent cannot watch a GIF play. It can read that the spacing is symmetric about the
apex, that the ball slows as it rises and speeds as it falls, and that the extremes are
held two and a half times as long as the passing frames.

## TOOLS.md entries

### `assess_sprite`

Measure the drawing itself and say what is worth fixing.

`get_sprite_info` says what a sprite contains and `render_preview` returns a picture
a text-only model cannot read. This answers the question in between: is the art any
good, in the ways that can be counted.

Reports how many colours are in use and roughly how many ramps they form, pixels with
no neighbour of their own colour (noise), jagged corners on diagonals, the drawn
bounding box, how much of the canvas it fills, whether it sits centred, and how far
the silhouette is from its own mirror.

It also reports five things about whether the drawing has *form*, which were added
because every measurement above passed on a figure that read as one grey slab:

* `row_structure`: how many drawn rows have background between two parts of the
  silhouette, how many are a single run across most of the width, and the widest run.
  A creature reads because air cuts between its limbs, and nothing else here notices
  when it does not.
* `edge_contact`: drawn pixels sitting on the canvas border, where a silhouette is cut
  off and cannot take an outline.
* `tone_shares`: the most-used colour and what share of the drawing it covers. One
  tone over a large share of a surface is a fill, not a form.
* `separator`: what share of the drawing is its darkest colour, and how dark that is.
  In this medium the dark keyline is structural rather than a fallback.
* `ramp_chroma`, when a `ramp` is declared: its hue span, its saturation floor, and
  how many of its steps are below the chroma at which hue is visible at all. The
  floor is an HLS saturation, the same scale `generate_ramp`'s `chroma` takes, and
  not the HSV saturation a colour picker shows: #ff8080 reads 1.00 here and 0.50
  there. A ramp
  interpolated between two endpoints on opposite sides of the colour wheel routes
  through the neutral axis, so it can rotate hue a long way and render as greys.

The silhouette and form readings are withheld for art that fills its canvas (a scene
has no silhouette) and for art using fewer than three colours (a flat shape is not a
surface without form), because a reading that cannot be acted on is noise.

Each measurement that is worth acting on comes back with a line saying why, so the
numbers do not have to be interpreted.

Args:
    ramp: Declare the ramp the art should be on and the report adds palette
        conformance: the fraction of drawn pixels sitting exactly on it. This is the
        measurement that separates shading from filtering, and it is omitted rather
        than reported as a meaningless 1.0 when no ramp is given. On an **indexed**
        sprite the readings also say how much of the ramp the palette can actually
        hold, because conformance cannot see a ramp step that collapsed onto its
        neighbour: the colour it collapsed to is still on the ramp, so banded
        shading still scores 1.0.
    check_tiling: For a tile, also measure how much worse the wrapping edge looks
        than the interior, per axis. Near 1.0 wraps; much above 1.0 has a seam.
    layer: Measure one layer instead of the flattened frame.
    standing: Say that the subject is a figure standing on its feet, and the report
        adds whether its mass sits over them: the signed margin between the mass
        centroid and the support base. There is no sensible answer for an item, a
        tile or a scene, so this is asked for rather than guessed.
    check_cvd: Also re-measure the drawing through red-green and blue-yellow colour
        vision deficiency, and report where two colours that are distinct to most
        viewers collapse into one. Off by default because it is the one measurement
        here that costs about half again as much as everything else at the size cap.

Reads the whole frame in one Aseprite launch. None of the pixels are returned, only
the measurements, so this is cheap to call after every pass.

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `filename` | string | yes |  |
| `frame` | integer | no | 1 |
| `layer` | string | no | _none_ |
| `ramp` | array<string> | no | _none_ |
| `check_tiling` | boolean | no | False |
| `standing` | boolean | no | False |
| `check_cvd` | boolean | no | False |

### `diff_sprites`

Compare two frames pixel for pixel and say what changed.

This is the tool for the question an editing agent cannot otherwise answer: *did my
last call do what I meant?* `assess_sprite` judges one frame on its own and
`render_preview` returns a picture a text-only model cannot read. This reports the
difference between two frames as counts, which is the only form in which "the shading
pass moved the outline" is visible without eyes.

**Nothing changed is the loudest result, not the quiet one.** An edit that silently
went nowhere, to the wrong layer, inside a stale selection, off the canvas, looks
exactly like an edit that was not needed. When the two frames are identical this says
so first and names the usual causes.

A difference is never reported as a fault, because different is not wrong. Pass
`expect` to turn the measurement into a check.

Args:
    filename: The sprite to compare, and the "before" side of the report.
    frame: Which frame of it (1-based).
    layer: Compare this layer alone instead of the composite, on both sides unless
        `other_layer` says otherwise. Worth reaching for: drawing tools write to ONE
        layer, so a composite diff can show nothing while the layer underneath
        changed completely, and the reverse.
    other: The sprite to compare against. Defaults to `filename`, which is what makes
        a frame-to-frame diff inside one animation this same call.
    other_frame: Which frame of `other` (1-based).
    other_layer: The layer to read on the `other` side, when it is named differently.
    expect: What the change should be: "identical", "silhouette", "interior",
        "coverage" or "mixed". Adds a verdict block with a pass or a fail, and is
        omitted rather than guessed at.

Returns counts in four buckets that add up to `changed_pixels`, so a change is never
reported as a single number that could mean two different things:

* `silhouette_added` / `silhouette_removed`: pixels that entered or left the shape.
  These are the ones that move a collision box, an outline and a trimmed export box.
* `interior_changed`: pixels that were visible before and after and changed colour.
* `coverage_changed`: pixels that kept their colour and changed only their alpha,
  which is an opacity or anti-aliasing change rather than a repaint.

Both frames must be the same size; a mismatch is refused with both canvas sizes and
both content boxes, because a diff of differently sized frames is an offset question
in disguise. Different colour modes compare fine: both sides are read as RGBA, so an
indexed sprite and its RGB export can be checked against each other.

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `filename` | string | yes |  |
| `frame` | integer | no | 1 |
| `layer` | string | no | _none_ |
| `other` | string | no | _none_ |
| `other_frame` | integer | no | 1 |
| `other_layer` | string | no | _none_ |
| `expect` | string | no | _none_ |

### `validate_loop`

Measure an animation and report what is wrong with it, without playing it.

Renders each frame once (one Aseprite launch), then reports per-frame hashes, content
bounding boxes, centroids, the bottom row of the drawn content, the spacing series
between frames, and the durations. On top of the numbers it checks for: a last frame
identical to the first (a loop's wrap showing one image twice), identical adjacent
frames (a pose held by repeating a frame instead of lengthening one), uniform frame
durations, a spacing series that wobbles rather than eases, a contact edge that moves,
and frames with nothing drawn on them.

Args:
    tag: Limit the check to one animation tag's frames. Its repeat setting also
        decides whether the seam is treated as a loop's wrap.
    layer: Measure one layer's cels instead of the flattened frame, so a moving
        character can be measured without the background it sits on.
    loops: Override whether these frames are a cycle. One-shots (attack, hurt, death)
        do not wrap, so a repeated last frame is only a warning for them.
    jitter_tolerance: Pixels of spacing wobble to ignore. Integer cel positions make
        1px unavoidable, so that is the default; pass 0 to see every reversal.

Returns a ``workflow_manifest.v1`` manifest (kind "validation") whose `validation`
section is `{passed, checks[], errors[], warnings[]}` and whose `animation` section
carries every measurement. `validation.passed` is the verdict and is false only for
faults that are wrong whatever the animation is doing; the rest are warnings, because
a bouncing ball is meant to leave the ground and a flicker is meant to go blank.

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `filename` | string | yes |  |
| `tag` | string | no | _none_ |
| `layer` | string | no | _none_ |
| `loops` | boolean | no | _none_ |
| `jitter_tolerance` | number | no | 1.0 |

### `validate_asset_against_spec`

Does a built sprite actually match the spec it was built from.

The loop closer. `validate_asset_spec` asks whether a document is well formed and
`plan_asset_spec` asks what it would do; this asks the question that bites, which is
whether the artifact and the declaration agree.

That gap is where this project's worst bugs have lived. A figure shipped with no
keyline at all because the outline was drawn onto an empty layer, and every count in
the result reported success. Three ramps clipped to pure black and beat their own
outline while passing every check that existed. Nothing was comparing what was asked
for against what arrived.

**Structure only, like `build_asset_from_spec`:** canvas size, layer names, frame
count, tag names, slice names and palette capacity. The spec layer declares no pixels,
so this verifies no pixels; `assess_sprite` is where the drawing itself is judged.

Args:
    filename: The sprite to check. Defaults to the spec's own ``<name>.aseprite``,
        which is what `build_asset_from_spec` would have written.

Returns `ok`, the list of fields `checked`, and a `mismatches` list naming the
declared value, the observed one and what the difference means. `verifiable` is false
when the spec declares nothing this can check, so an empty result is never mistaken
for a passing one.

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `spec` | object | yes |  |
| `filename` | string | no | _none_ |
