# Dithering reference

Read when choosing or drawing a dither pattern. Part 1 is the hand-dithering guide (claude-dev-suite); part 2 is the 8x8 tileable pattern library with selection guide and mix table (pixel-plugin); part 3 covers the algorithms (pixel-plugin reference). Pattern names in tool notes refer to the optional Aseprite MCP server (pixel-mcp); without it, place pixels by hand, with an Aseprite Lua script, or with Pillow.

## Part 1 — Hand dithering

## Dithering patterns reference

Dithering = placing pixels in a pattern to create the illusion of
intermediate colors between two palette entries.

### Basic ratios

#### 50% (checkerboard)
```
■ □ ■ □
□ ■ □ ■
■ □ ■ □
□ ■ □ ■
```
Half pixels of color A, half of color B. Most common dither pattern.

#### 25% B (sparse)
```
■ ■ ■ ■
■ □ ■ ■
■ ■ ■ ■
■ ■ □ ■
```
Few B pixels. Used for "almost A but slightly toward B" — surface
fading toward shadow.

#### 75% B (dense)
Inverse of 25%. Used near full B color but with few A pixels for
texture.

#### Bayer 4×4 (ordered)
```
 0  8  2 10
12  4 14  6
 3 11  1  9
15  7 13  5
```
Each cell lit if value < threshold. Threshold sweeps from 0 to 15
to fade A → 50/50 → B. Mathematically clean. Looks digital. Used in
NES.

#### Bayer 2×2 (small)
```
0 2
3 1
```
Tighter. Good for small areas where 4×4 looks coarse.

### Hand-placed shapes

For organic surfaces (rocks, water, cloth), use these patterns NOT in
strict mathematical ratio but placed by hand:

#### Vertical stripes (50%)
```
■ □ ■ □
■ □ ■ □
■ □ ■ □
```
Used for: vertical light/shadow gradients on cylinders.

#### Horizontal stripes (50%)
```
■ ■ ■ ■
□ □ □ □
■ ■ ■ ■
□ □ □ □
```
Used for: horizontal terrain bands, water surface.

#### Diagonal lines
```
■ □ □ ■
□ ■ ■ □
■ □ □ ■
□ ■ ■ □
```
Decorative pattern for mosaic / tile texture.

#### "Dots" (25% sparse)
```
□ □ ■ □
□ □ □ □
■ □ □ □
□ □ □ ■
```
Texture noise, dust, foam.

#### "Bricks" (50% offset)
```
■ ■ □ □
■ ■ □ □
□ □ ■ ■
□ □ ■ ■
```
2x2 block pattern. Used for masonry, larger texture.

### Where to place dithering

#### YES dither
- **Smooth gradients in restricted palettes**: sky from light blue to
  white — without dither, you see hard banding.
- **Implied texture**: rocky surface, smoke, foam.
- **Edges between two large flat regions** (transition gradient).

#### NO dither
- **Small sprites < 32×32**: dither pixels look like noise.
- **High-contrast edges**: makes silhouette jagged.
- **Frequently animated objects**: dither shimmers between frames
  → annoying flicker.
- **UI elements**: clean look needed.

### Dither + animation

If dither is on a moving sprite, the dither pattern must STAY ALIGNED
with the sprite, not the world. Otherwise the dither "scrolls" across
the sprite frame-to-frame, producing visible noise.

In code: dither generated procedurally in a shader needs sprite-local
coords, not screen-space coords.

### Tools

- **Aseprite**: brush with custom dither tip (define a 4×4 brush
  pattern, pressing paints in that pattern).
- **Photoshop**: noise filter with Bayer matrix, or custom pattern
  fill.
- **Hand**: just paint pixel by pixel.

### Common mistakes

- **Floyd-Steinberg dither in pixel art**: looks generated, not hand-
  crafted. Reserve for image conversion, not authoring.
- **Random scattering instead of pattern**: looks noisy / messy. Even
  hand-placed dither should follow a recognizable pattern locally.
- **Dither across silhouette edge**: breaks edge clarity. Stop dither
  at silhouette.
- **Dither on tiny sprites**: <32×32 → looks like dirty pixels, not
  dithering.


## Part 2 — Pattern library

## Dithering Patterns Library

Comprehensive reference of dithering patterns for pixel art.

### 2-Color Patterns (50% Mix)

#### Checkerboard
```
A B A B A B A B
B A B A B A B A
A B A B A B A B
B A B A B A B A
A B A B A B A B
B A B A B A B A
A B A B A B A B
B A B A B A B A
```

**Use**: Even 50/50 mix, very regular, obvious pattern.

#### Diagonal Lines
```
A B . . A B . .
B A . . B A . .
. . A B . . A B
. . B A . . B A
A B . . A B . .
B A . . B A . .
. . A B . . A B
. . B A . . B A
```

**Use**: Directional texture, fabric weave.

#### Crosshatch
```
A B A . A B A .
B . B A B . B A
A B A . A B A .
. A . B . A . B
A B A . A B A .
B . B A B . B A
A B A . A B A .
. A . B . A . B
```

**Use**: Rough texture, sketch-like appearance.

### 2-Color Patterns (25% Mix)

#### Sparse Dots
```
A A B A A A B A
A A A A A A A A
B A A A B A A A
A A A A A A A A
A A B A A A B A
A A A A A A A A
B A A A B A A A
A A A A A A A A
```

**Use**: Subtle texture, 25% darker/lighter.

#### Diagonal Sparse
```
A A A B A A A A
A A A A A A A B
A A B A A A A A
A A A A A B A A
B A A A A A A A
A A A B A A A A
A A A A A A B A
A B A A A A A A
```

**Use**: Gentle diagonal flow.

### 2-Color Patterns (75% Mix)

#### Dense Dots (Inverse of 25%)
```
B B A B B B A B
B B B B B B B B
A B B B A B B B
B B B B B B B B
B B A B B B A B
B B B B B B B B
A B B B A B B B
B B B B B B B B
```

**Use**: Mostly lighter color, subtle darkening.

### 3-Color Patterns

#### Smooth Gradient (A → B → C)
```
A A A A B B B B
A A A B B B B C
A A A B B B C C
A A B B B C C C
A B B B C C C C
B B B C C C C C
B B C C C C C C
B C C C C C C C
```

**Use**: Smooth transition between 3 colors.

#### Stepped Gradient
```
A A A A A A A A
A A A A B B B B
A A B B B B B B
B B B B B B C C
B B B B C C C C
B B C C C C C C
C C C C C C C C
C C C C C C C C
```

**Use**: Clear separation between color zones.

### Bayer Matrices

#### Bayer 2×2 (4 Threshold Levels)
```
Thresholds:
0 2
3 1

Pattern visualization (0=darkest, 3=lightest):
0/4  2/4
3/4  1/4
```

**Use**: Basic ordered dithering, very coarse.

#### Bayer 4×4 (16 Threshold Levels)
```
Thresholds:
 0  8  2 10
12  4 14  6
 3 11  1  9
15  7 13  5

Pattern visualization (0-15 scale):
 0/16  8/16  2/16 10/16
12/16  4/16 14/16  6/16
 3/16 11/16  1/16  9/16
15/16  7/16 13/16  5/16
```

**Use**: Standard ordered dithering, balanced regularity and smoothness.

#### Bayer 8×8 (64 Threshold Levels)
```
Thresholds:
 0 32  8 40  2 34 10 42
48 16 56 24 50 18 58 26
12 44  4 36 14 46  6 38
60 28 52 20 62 30 54 22
 3 35 11 43  1 33  9 41
51 19 59 27 49 17 57 25
15 47  7 39 13 45  5 37
63 31 55 23 61 29 53 21
```

**Use**: Fine ordered dithering, near-gradient quality.

### Artistic Patterns

#### Hatching (Single Direction)
```
A A A B A A A B
A A A B A A A B
A A A B A A A B
A A A B A A A B
A A A B A A A B
A A A B A A A B
A A A B A A A B
A A A B A A A B
```

**Use**: Pen-and-ink style, directional shading.

#### Cross-Hatching
```
A A B A A A B A
A A B A A A B A
B B A B B B A B
A A B A A A B A
A A B A A A B A
A A B A A A B A
B B A B B B A B
A A B A A A B A
```

**Use**: Heavier ink-style shading.

#### Stippling
```
A A B A A A A B
A A A A B A A A
B A A A A A B A
A A A B A A A A
A A A A A B A A
B A B A A A A A
A A A A B A A B
A B A A A A A A
```

**Use**: Random-looking texture, organic.

#### Vertical Lines (Fabric)
```
A B A B A B A B
A B A B A B A B
A B A B A B A B
A B A B A B A B
A B A B A B A B
A B A B A B A B
A B A B A B A B
A B A B A B A B
```

**Use**: Fabric weave, vertical texture.

#### Horizontal Lines (Metal Brushing)
```
A A A A A A A A
B B B B B B B B
A A A A A A A A
A A A A A A A A
B B B B B B B B
A A A A A A A A
A A A A A A A A
B B B B B B B B
```

**Use**: Brushed metal, horizontal grain.

#### Brick Pattern
```
A A B A A A B A
A A B A A A B A
B B A B B B A B
B B A B B B A B
A A B A A A B A
A A B A A A B A
B B A B B B A B
B B A B B B A B
```

**Use**: Masonry texture, tiled surfaces.

#### Woven Fabric
```
A A B B A A B B
A A B B A A B B
B B A A B B A A
B B A A B B A A
A A B B A A B B
A A B B A A B B
B B A A B B A A
B B A A B B A A
```

**Use**: Basket weave, cloth texture.

### Retro Console Dithering

#### NES-Style (Coarse Checkerboard)
```
A B A B A B A B
B A B A B A B A
A B A B A B A B
B A B A B A B A
A B A B A B A B
B A B A B A B A
A B A B A B A B
B A B A B A B A
```

**Use**: Classic 8-bit look, very visible pattern.

#### Game Boy-Style (Dense Stippling)
```
A A B A A B A A
A B A A B A A B
B A A B A A B A
A A B A A B A A
A B A A B A A B
B A A B A A B A
A A B A A B A A
A B A A B A A B
```

**Use**: 4-shade Game Boy aesthetic.

#### SNES-Style (Fine Bayer)
```
(Use Bayer 8×8 matrix)
```

**Use**: Smooth 16-bit era gradients.

### Pattern Selection Guide

| Desired Effect | Recommended Pattern |
|---|---|
| Smooth gradient | Floyd-Steinberg or Bayer 8×8 |
| Retro/obvious | Checkerboard or Bayer 2×2 |
| Fabric texture | Woven or Vertical Lines |
| Metal surface | Horizontal Lines |
| Stone/rough | Stippling or Sparse Dots |
| Ink drawing | Hatching or Cross-Hatching |
| Subtle shading | Bayer 4×4 or Diagonal Sparse |
| Dramatic contrast | Brick or Bold Checkerboard |

### Color Percentage Mix Table

| Pattern | % of Color A | % of Color B |
|---|---|---|
| Sparse Dots (25%) | 75% | 25% |
| Checkerboard (50%) | 50% | 50% |
| Dense Dots (75%) | 25% | 75% |
| Single Line (12.5%) | 87.5% | 12.5% |
| Double Line (25%) | 75% | 25% |
| Triple Line (37.5%) | 62.5% | 37.5% |

### Implementation Notes

**Tiling**: All patterns above are 8×8 and tile seamlessly. Repeat pattern across larger areas.

**Color Mixing**: "A" and "B" represent two colors being mixed. Use actual hex colors from palette.

**Customization**: Modify patterns by:
- Rotating 90°/180°/270° for directional change
- Inverting (swap A and B) for opposite density
- Combining patterns for complex textures

**Tool Support**:
- Manual: Use `draw_pixels` to place pattern pixels
- Automatic: Use `apply_dithering` with algorithm name


## Part 3 — Algorithms


#### Ordered Dithering (Bayer Matrix)

**Bayer 2x2 Matrix:**
```
0/4  2/4
3/4  1/4
```

**Bayer 4x4 Matrix:**
```
 0/16  8/16  2/16 10/16
12/16  4/16 14/16  6/16
 3/16 11/16  1/16  9/16
15/16  7/16 13/16  5/16
```

**Bayer 8x8 Matrix:**
```
 0 32  8 40  2 34 10 42
48 16 56 24 50 18 58 26
12 44  4 36 14 46  6 38
60 28 52 20 62 30 54 22
 3 35 11 43  1 33  9 41
51 19 59 27 49 17 57 25
15 47  7 39 13 45  5 37
63 31 55 23 61 29 53 21
```

**Usage**: For pixel at (x, y) with color value C (0-255):
1. Get threshold T from matrix[y % size][x % size]
2. If C > T, use lighter color; else use darker color

#### Error Diffusion Dithering

**Floyd-Steinberg Algorithm:**

Distributes quantization error to neighboring pixels:
```
        X   7/16
3/16  5/16  1/16
```

Where X is current pixel.

**Process:**
1. Quantize current pixel to nearest palette color
2. Calculate error = original_color - quantized_color
3. Distribute error to neighbors:
   - Right pixel: error × 7/16
   - Bottom-left: error × 3/16
   - Bottom: error × 5/16
   - Bottom-right: error × 1/16

**Jarvis-Judice-Ninke Algorithm:**

More distributed error diffusion:
```
          X   7/16  5/16
3/16  5/16  7/16  5/16  3/16
1/16  3/16  5/16  3/16  1/16
```

**Atkinson Algorithm:**

Simplified error diffusion (popularized by Apple):
```
      X  1/8  1/8
1/8  1/8  1/8
     1/8
```

Note: Only distributes 6/8 of error, allows some to "bleed off" for lighter appearance.
