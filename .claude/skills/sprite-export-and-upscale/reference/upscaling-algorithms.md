# Upscaling pixel art: algorithms, trade-offs, anti-patterns

Adapted from curiositech/some_claude_skills@d47e2e5 `.claude/skills/pixel-art-scaler`
(MIT). The source documented hq2x and xBR scripts and four reference files that do not
exist in the repository; here hqx/xBR run through ffmpeg filters and the missing
reference material is written out below.

## Use / don't use

Use edge-aware upscaling for retro sprites, icons and pixel art shown larger than
1x on high-DPI screens: 8x8, 16x16, 32x32, 48x48 sources at 2x, 3x or 4x; and to compare
deterministic against AI results.

Not for: photographs or realistic paintings (AI super-resolution), geometric
pixel-perfect scaling (nearest-neighbour), vector art (SVG), text (font hinting), or
non-integer factors (these algorithms are defined for 2x, 3x, 4x).

## The algorithms

### Nearest-neighbour

`out[x, y] = in[floor(x / n), floor(y / n)]`. Each pixel becomes an n x n block; no
new colours, no detail added. Correct for game assets and any pixel-perfect context
(1:1 reference, engine camera scaling). It looks blocky only when the goal is a
smoothed display copy.

### EPX / Scale2x (fast, good)

Eric Johnston, at an adventure-game studio (~1992, EPX); rediscovered and formalised by Andrea
Mazzoleni as Scale2x (2001). With centre `E` and neighbours `B` (up), `D` (left),
`F` (right), `H` (down):

```
if B != H and D != F:
    E0 = D if D == B else E      E1 = F if B == F else E
    E2 = D if D == H else E      E3 = F if H == F else E
else: E0 = E1 = E2 = E3 = E
```

Only source colours appear; alpha is handled because fully transparent pixels compare
equal. Scale4x = Scale2x twice. Best for quick iteration, many icons, transparent
sprites, crisp edges with no anti-aliasing.

The source script used a looser 2x condition (`left == up and left != down and up != right`)
and a "simplified" 3x that ignored the official guard and the diagonal tests;
`scripts/sprite_export.py` implements Mazzoleni's published rules for both.

### Scale3x / AdvMAME3x

Uses all eight neighbours (`A B C / D E F / G H I`) under the same `B != H and D != F`
guard; edge cells take B/D/F/H only when the matching corner differs from `E`. The
centre cell is always `E`.

### hq2x / hq3x / hq4x (high quality, slower)

Maxim Stepin (2003), for emulators. Classifies each 3x3 neighbourhood into one of 256
patterns by comparing colours in YUV with thresholds (Y = 48, U = 7, V = 6) and blends
per pattern. Smooth anti-aliased edges, handles gradients and dithering; **adds new
colours**. Roughly 5-10x slower than EPX. Run: `ffmpeg -i in.png -vf hqx=4 out.png`.

### xBR / Super-xBR (best, slowest)

Hyllian (xBR 2011, Super-xBR 2015). Weighted edge detection along diagonals with
luminance weighting, multiple passes in Super-xBR; best diagonals and fine detail,
most anti-aliasing, adds colours. ~20x slower than EPX. Run:
`ffmpeg -i in.png -vf xbr=4 out.png`; Python alternative:
[py-super-xbr](https://github.com/n0spaces/py-super-xbr).

### Colour space and alpha

EPX: RGB(A) equality, binary. hqx: YUV thresholds. xBR: RGB with luminance weighting.
ffmpeg's hqx/xbr work on RGB32 - transparent areas may be filled; keep a copy of the
alpha (or composite on a flat key colour and key it out after) when transparency
matters. Output stays RGBA when input had alpha in our script.

## Choosing

```
Need to scale pixel art?
├── It goes into a game / must stay pixel-perfect? → nearest, integer
├── Transparency important?                     → Scale2x / Scale4x
├── Fast iteration over many files?             → Scale2x
├── Complex gradients / dithering?              → hq2x or hq4x
├── Hero asset, maximum quality?                → xBR
└── Not sure?                                   → compare page, look
```

| Context | Algorithm | Why |
|---|---|---|
| Iteration / prototyping | Scale2x | ~10x faster, good enough |
| Production web assets | hq2x | balance of quality and size |
| Hero images, marketing | xBR | maximum quality |
| Transparent sprites | Scale2x | exact alpha handling |
| Complex gradients | hq4x | best gradient interpolation |

| Source type | Approach |
|---|---|
| Pixel art (sprites, icons) | EPX / hqx / xBR (this skill) |
| Screenshots of pixel art | xBR first, then light AI if needed |
| Photos, realistic art | AI super-resolution |
| Mixed content | try both, compare |

## Typical workflow

1. Prototype everything with Scale2x (`scale dir/ out/ --method scale2x`).
2. Review; mark the assets that need more.
3. Reprocess heroes with hq4x or xBR.
4. Compare side by side (`compare sprite.png compare.html`).
5. Test 2x against 4x - sometimes the smaller one looks better.

## Anti-patterns

- **"Nearest-neighbour 4x for the retina copy, it preserves pixels."** It does - and
  shows crude blocks on a high-DPI display when the goal was a smooth display image.
  Edge-aware algorithms add valid sub-pixels: diagonals get in-between pixels, straight
  edges stay crisp. (Nearest *is* correct for game assets and exact-multiple viewing.)
  History: nearest only before 2000s; Scale2x 2001; hq2x 2003; xBR 2011.
- **"Real-ESRGAN / Waifu2x will look better."** Models trained on photos and anime
  invent textures and smooth edges that never existed, destroying deliberate
  pixel-level decisions. LLMs repeat "upscaling = use AI" from photo-editing advice.
- **"Always the highest quality."** Pick by context (table above); always compare.

## Benchmarks (source's, M4 Max, 48x48 input; ours is pure Python, slower)

| Algorithm | 1 image | 100 images |
|---|---|---|
| EPX 2x | 0.01 s | 1 s |
| EPX 3x | 0.02 s | 2 s |
| hq2x | 0.10 s | 10 s |
| hq4x | 0.30 s | 30 s |
| xBR 2x | 0.15 s | 15 s |
| xBR 4x | 0.50 s | 50 s |

Rule of thumb: EPX ~10x faster than hq2x, ~20x faster than xBR. `sprite_export.py`
runs ~20-50 ms per 48x48 icon at 2x; fine for hundreds of icons.

## Validating output

- Dimensions exactly 2x/3x/4x the input:
  `python -c "from PIL import Image; print(Image.open('out.png').size)"`
  (or ImageMagick `magick identify out.png`).
- Open it (Windows `start out.png`, macOS `open out.png`, Linux `xdg-open out.png`)
  and the compare HTML; look for artifacts.
- Jagged diagonals -> try hq2x or xBR instead of EPX.
- Blurry edges -> the input was already scaled; start from the original.
- Wrong colours -> input was indexed/paletted; it is converted to RGBA first, requantize
  after if you need indexed.

## Sources

- [Pixel-art scaling algorithms - Wikipedia](https://en.wikipedia.org/wiki/Pixel-art_scaling_algorithms)
- [Scale2x & EPX](https://www.scale2x.it/scale2xandepx) and [Scale2x algorithm](https://www.scale2x.it/algorithm)
- [hqx overview](https://every-algorithm.github.io/2024/10/30/hqx.html)
- [py-super-xbr](https://github.com/n0spaces/py-super-xbr)
- [ffmpeg filters: hqx, xbr](https://ffmpeg.org/ffmpeg-filters.html)
