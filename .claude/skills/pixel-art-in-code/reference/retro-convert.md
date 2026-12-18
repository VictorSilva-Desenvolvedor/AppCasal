# Retro convert: image -> era pixel art -> animated MP4/GIF

Engine for turning an **existing image** (photo, render, generated picture) into retro
pixel art snapped to a hardware or artistic palette, then optionally looping it into a
short MP4/GIF with procedural pixel effects (rain, fireflies, snow, embers...).
Use it for posters, album covers, social posts, avatars, title screens and mood shots.
For sprites drawn pixel by pixel use pixelstudio; to *clean* generated pixel art into an
editable sprite use pixelpipe (`reference/cleanup.md`). This engine is a stylizer, not a
sprite editor: its output is a flat picture at the source size.

Scripts (bundled, Pillow only; video also needs `ffmpeg` on PATH):

- `scripts/pixel_art.py` - image -> pixel-art PNG (Floyd-Steinberg dithering)
- `scripts/pixel_art_video.py` - pixel-art PNG -> animated MP4 (+ optional GIF)
- `scripts/palettes.py` - the 28 named palettes and `build_palette_image()`

Each is importable or runnable directly. Presets snap to hardware palettes when the user
wants era-accurate colours (NES, Game Boy, PICO-8...), or use adaptive N-colour
quantization for arcade/SNES-style looks.

## Workflow

Confirm the style **before** generating: presets look very different and regenerating
costs time. Ask with the host's question tool (a multiple-choice prompt if it has one,
otherwise a short numbered list in chat).

1. **Offer a style** - 4 representative presets picked for the request, never all 14.
   Default menu when intent is unclear:
   - `arcade` - bold, chunky 80s cabinet feel (16 colours, 8px)
   - `nes` - Nintendo 8-bit hardware palette (54 colours, 8px)
   - `gameboy` - 4-shade green handheld (DMG)
   - `snes` - cleaner 16-bit look (32 colours, 4px)

   When the user already named an era ("80s arcade", "Gameboy"), skip the question and
   use the matching preset.
2. **Offer animation (optional)** - only if a video/GIF was asked for or motion would
   clearly help: `night` (stars + fireflies + leaves), `urban` (rain + neon pulse),
   `snow` (falling snowflakes), or `skip` (image only).

   At most **two** questions in a row (style, then scene). If the message already named
   both, ask nothing.
3. **Generate** - run `pixel_art()`; if animation was chosen, chain `pixel_art_video()`
   on its result.
4. **Verify** (below) and deliver the PNG (and MP4/GIF) paths.

## Preset catalog

| Preset | Era | Palette | Block | Best for |
|---|---|---|---|---|
| `arcade` | 80s arcade | adaptive 16 | 8px | Bold posters, hero art |
| `snes` | 16-bit | adaptive 32 | 4px | Characters, detailed scenes |
| `nes` | 8-bit | NES (54) | 8px | True NES look |
| `gameboy` | DMG handheld | 4 green shades | 8px | Monochrome handheld |
| `gameboy_pocket` | Pocket handheld | 4 grey shades | 8px | Mono Pocket |
| `pico8` | PICO-8 | 16 fixed | 6px | Fantasy-console look |
| `c64` | Commodore 64 | 16 fixed | 8px | 8-bit home computer |
| `apple2` | Apple II hi-res | 6 fixed | 10px | Extreme retro, 6 colours |
| `teletext` | BBC Teletext | 8 pure | 10px | Chunky primary colours |
| `mspaint` | Classic desktop paint | 24 fixed | 8px | Nostalgic desktop |
| `mono_green` | CRT phosphor | 2 green | 6px | Terminal/CRT aesthetic |
| `mono_amber` | CRT amber | 2 amber | 6px | Amber monitor look |
| `neon` | Cyberpunk | 10 neons | 6px | Vaporwave/cyber |
| `pastel` | Soft pastel | 10 pastels | 6px | Kawaii / gentle |

Every preset also fixes the enhancers (`contrast`, `color`, `sharpness`,
`posterize_bits`); all fields can be overridden:

```python
pixel_art("in.png", "out.png", preset="snes", palette="PICO_8", block=6)
pixel_art("in.png", "out.png", preset="arcade", palette=8)      # adaptive 8 colours
```

## Named palettes (28, `scripts/palettes.py`)

Hardware (18):

| Name | Colours | Source |
|---|---|---|
| `NES` | 54 | Nintendo NES |
| `C64` | 16 | Commodore 64 |
| `COMMODORE_64` | 16 | Commodore 64 (alternative measurement) |
| `ZX_SPECTRUM` | 8 | Sinclair ZX Spectrum |
| `APPLE_II_LO` | 16 | Apple II lo-res |
| `APPLE_II_HI` | 6 | Apple II hi-res |
| `GAMEBOY_ORIGINAL` | 4 | Game Boy DMG (green) |
| `GAMEBOY_POCKET` | 4 | Game Boy Pocket (grey) |
| `GAMEBOY_VIRTUALBOY` | 4 | Virtual Boy (red) |
| `PICO_8` | 16 | PICO-8 fantasy console |
| `TELETEXT` | 8 | BBC Teletext |
| `CGA_MODE4_PAL1` | 4 | IBM CGA |
| `MSX` | 15 | MSX |
| `MICROSOFT_WINDOWS_16` | 16 | Windows 3.x default |
| `MICROSOFT_WINDOWS_PAINT` | 24 | Classic MS Paint |
| `MONO_BW` | 2 | Black and white |
| `MONO_AMBER` | 2 | Amber monochrome |
| `MONO_GREEN` | 2 | Green monochrome |

Artistic (10 colours each): `PASTEL_DREAM` (soft pastels), `NEON_CYBER` (cyberpunk neon),
`RETRO_WARM` (warm 70s), `OCEAN_DEEP` (blue gradient), `FOREST_MOSS` (green naturals),
`SUNSET_FIRE` (red to yellow), `ARCTIC_ICE` (cool blues and whites), `VINTAGE_ROSE`
(rose mauves), `EARTH_CLAY` (terracotta browns), `ELECTRIC_VIOLET` (violet gradient).

These hardware palettes also work for pixelstudio sprites:
`Sprite(..., palette=[f"#{r:02x}{g:02x}{b:02x}" for r, g, b in PALETTES["PICO_8"]])`.

## Scene catalog (video)

| Scene | Effects |
|---|---|
| `night` | Twinkling stars + fireflies + drifting leaves |
| `dusk` | Fireflies + sparkles |
| `tavern` | Dust motes + warm sparkles |
| `indoor` | Dust motes |
| `urban` | Rain + neon pulse |
| `nature` | Leaves + fireflies |
| `magic` | Sparkles + fireflies |
| `storm` | Rain + lightning |
| `underwater` | Bubbles + light sparkles |
| `fire` | Embers + sparkles |
| `snow` | Snowflakes + sparkles |
| `desert` | Heat shimmer + dust |

The 12 effects (`stars`, `fireflies`, `leaves`, `dust_motes`, `sparkles`, `rain`,
`lightning`, `bubbles`, `embers`, `snowflakes`, `neon_pulse`, `heat_shimmer`) are
`init_<name>(rng, W, H)` / `draw_<name>(draw, state, t, W, H)` pairs in `_LAYERS`. A new
scene is one line in `SCENES`; a new effect is one init/draw pair plus its `_LAYERS` entry.

## Invocation

Python (import):

```python
import sys; sys.path.insert(0, r"<this skill>/scripts")
from pixel_art import pixel_art
from pixel_art_video import pixel_art_video

pixel_art("photo.jpg", "out/pixel.png", preset="nes")
pixel_art_video("out/pixel.png", "out/pixel.mp4", scene="night",
                duration=6, fps=15, seed=42, export_gif=True)   # -> (mp4, gif)
```

CLI (any OS; run from anywhere with the script path):

```bash
python <skill>/scripts/pixel_art.py in.jpg out.png --preset gameboy
python <skill>/scripts/pixel_art.py in.jpg out.png --preset snes --palette PICO_8 --block 6
python <skill>/scripts/pixel_art_video.py out.png out.mp4 --scene night --duration 6 --gif
```

## Pipeline rationale

Pixel conversion:

1. Boost contrast / colour / sharpness (stronger for smaller palettes).
2. Posterize to simplify tonal regions before quantization.
3. Downscale by `block` with nearest-neighbour (hard pixels, no interpolation).
4. Quantize with Floyd-Steinberg dithering against an adaptive N-colour palette **or** a
   named palette.
5. Upscale back to the source size with nearest-neighbour.

Quantizing **after** the downscale keeps the dither aligned with the final pixel grid;
quantizing before wastes error diffusion on detail that disappears.

Video overlay: copy the base frame each tick (static background), overlay per-frame
particle draws (one function per effect), encode with ffmpeg
`libx264 -pix_fmt yuv420p -crf 18`; optional GIF via `palettegen` + `paletteuse`
(scaled to 320 px wide with `flags=neighbor`). Frames go to a temporary directory that is
removed afterwards; ffmpeg runs via `subprocess.run(check=True)`, never a shell string.

Not included (left out upstream on purpose): Wu colour quantization (Pillow's quantize
suffices), Sobel edge-aware downsampling (needs scipy), Bayer/Atkinson dither (use
pixelstudio `to_palette(dither=)` or `gradient_dither` for ordered dither), and
text-to-image generation (use any image generator, then this pipeline).

## Dependencies

- Python 3.9+, Pillow (`python -m pip install --user pillow`).
- ffmpeg on PATH, only for video: `winget install Gyan.FFmpeg` (Windows),
  `brew install ffmpeg` (macOS), `sudo apt install ffmpeg` (Debian/Ubuntu).
  Without ffmpeg, `pixel_art_video` raises a clear error; deliver the PNG only.

## Pitfalls

- Palette names are case-sensitive (`"NES"`, `"PICO_8"`, `"GAMEBOY_ORIGINAL"`); a wrong
  name now fails fast with the list of valid names.
- Very small sources (< ~128 px at block 8) collapse; the script warns when fewer than 16
  art pixels remain per side. Upscale the source first or lower `block`.
- `block` must be a positive int and an adaptive `palette` an int in 2..256 (validated).
- Particle counts are tuned for ~640x480 canvases. On large images run a second pass with
  another seed for density, or downscale the base first.
- `mono_green` / `mono_amber` force `color=0.0` (desaturate). Overriding it and keeping
  chroma makes the 2-colour palette stripe on smooth regions.
- `lightning` keeps a frame counter in its state: reuse of a state across videos changes
  flash timing; always build layers fresh (the function does).
- Do not ask more than two style questions per turn.

## Verification

- [ ] PNG exists at the output path; square blocks visible at the preset's block size.
- [ ] Colour count matches the preset: `Image.open(p).convert("RGB").getcolors()` - with a
      named palette, every colour belongs to it (no stray black - fixed padding bug).
- [ ] MP4 is valid (`ffprobe out.mp4` opens it) with non-zero size; GIF loops.
- [ ] Seed recorded when the user may want the same animation again.
- [ ] Tests: `cd scripts && python -m unittest test_retro -v`.
