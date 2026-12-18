---
name: animated-gif-creator
description: Creates small animated GIFs drawn in code (Pillow) and optimized for where they will be posted — Slack emoji and message GIFs, Discord emoji, web pages, READMEs — with a frame builder, easing functions, frame helpers, a validator with destination presets and animation recipes (shake, pulse, bounce, spin, fade, slide, zoom, particle burst). Use when asked to "make a GIF", "animated emoji", "custom Slack emoji", "Discord emoji", "reaction GIF", "make this image move", "animate this logo", "a GIF of X doing Y", or to shrink/optimize a GIF's size.
license: Complete terms in LICENSE-anthropics-skills.txt
---

# animated-gif-creator — code-drawn GIFs for a destination

Knowledge (destination limits, animation concepts) + utilities (`scripts/gifkit`:
builder, validator, easing, frame helpers) + freedom (you write the animation logic
with Pillow primitives). No rigid templates, no emoji-font rendering, no bundled
graphics library.

## Destination presets

| Preset | Size | Notes |
|---|---|---|
| `slack-emoji` | 128×128 recommended (square 64–128) | 10–30 fps, 48–128 colors, keep under 3 s |
| `slack-message` | 480×480 (side 320–640, ≤ 2:1) | 10–30 fps, 48–128 colors |
| `discord-emoji` | 128×128 (square) | ≤ 256 KB — confirm current limit |
| `web` | any (≤ 4096 px) | keep ≲ 5 MB; prefer video for long clips |

FPS: lower is smaller. Colors: fewer is smaller. Confirm limits that are not from Slack
against the destination's current docs.

## Workflow

1. **Brief.** Destination (preset), subject and motion, duration. User uploaded an image?
   Decide whether they want it **used directly** ("animate this", "split into frames")
   or **as inspiration** ("make something like this"). *Done when:* preset, motion and
   frame count are fixed (e.g. 12 frames @ 10 fps = 1.2 s).
2. **Set up.** `pip install pillow numpy` (Windows, macOS, Linux). Put `scripts/` on the
   path: `import sys; sys.path.insert(0, "<skill>/scripts")`.
3. **Draw frames** with Pillow primitives:

   ```python
   from PIL import Image, ImageDraw
   from gifkit.gif_builder import GIFBuilder
   from gifkit.easing import interpolate
   from gifkit.frame_composer import create_gradient_background, draw_star

   builder = GIFBuilder(width=128, height=128, fps=10)
   for i in range(12):
       t = i / 11
       frame = create_gradient_background(128, 128, (255, 240, 200), (255, 180, 120))
       draw = ImageDraw.Draw(frame)
       y = interpolate(start=10, end=70, t=t, easing="bounce_out")
       draw.ellipse([44, y, 84, y + 40], fill=(230, 60, 80), outline=(60, 20, 30), width=3)
       builder.add_frame(frame)
   builder.save("bounce.gif", num_colors=48, optimize_for_emoji=True)
   ```

   Primitives: `draw.ellipse`, `draw.polygon` (stars, triangles, any shape),
   `draw.line`, `draw.rectangle` — all accept `fill`, `outline`, `width`. Uploaded
   images: `Image.open("file.png")`, then use directly or as a color/style reference.
4. **Make it look good** — read `reference/craft.md` (thick lines, depth, interesting
   shapes, color contrast, complex shapes). A good GIF looks polished, not placeholder.
5. **Pick the motion** — read `reference/animation-concepts.md` for the eight recipes and
   how to combine them (bouncing + rotating, pulsing + sliding…).
6. **Save and validate:**
   `python <skill>/scripts/gifkit/validators.py bounce.gif --preset slack-emoji`
   (exit 0 = passes). Open the GIF and watch it loop once. *Done when:* the validator
   passes and the loop has no jump at the seam (last frame flows into the first).
7. **Optimize only if asked to make it smaller** — see § Optimization.

## Utilities (`scripts/gifkit`)

- `GIFBuilder(width, height, fps)`: `add_frame(img)`, `add_frames(list)`,
  `save(path, num_colors=128, optimize_for_emoji=False, remove_duplicates=False)` →
  dict with path, size, dimensions, frame count, fps, duration, colors. Uses a global
  palette sampled from the frames; `clear()` to reuse. Emoji mode resizes to 128×128,
  caps colors at 48 and thins frames to ~12 while keeping the duration.
- `validators.validate_gif(path, is_emoji=True, verbose=True)` → `(passes, info)`;
  `is_slack_ready(path)`; `validate_for(path, preset)` with the presets above; CLI.
- `easing.interpolate(start, end, t, easing)` with `linear, ease_in, ease_out,
  ease_in_out, bounce_in, bounce_out, bounce, elastic_in, elastic_out, elastic,
  back_in, back_out, back_in_out` (+ cubic variants as functions,
  `apply_squash_stretch`, `calculate_arc_motion`).
- `frame_composer`: `create_blank_frame`, `create_gradient_background` (vertical),
  `draw_circle`, `draw_text` (Pillow default font), `draw_star` (5 points).

Tests: `python -m unittest discover -s <skill>/scripts`.

## Optimization (only when asked for a smaller file)

Apply a few of: 1. fewer frames (10 fps instead of 20, shorter); 2. fewer colors
(`num_colors=48`); 3. smaller size (128 instead of 480); 4. `remove_duplicates=True`;
5. `optimize_for_emoji=True`. Maximum for emoji: all of `num_colors=48,
optimize_for_emoji=True, remove_duplicates=True`.

## Red flags

- Emoji fonts for graphics (render differently per platform) or assuming bundled art.
- `width=1` outlines — choppy and amateur.
- Optimizing size before anyone asked (costs quality).
- Loop that visibly jumps on restart.
- Declaring it ready without running the validator.
