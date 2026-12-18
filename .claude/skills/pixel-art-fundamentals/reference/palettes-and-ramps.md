# Palettes, ramps and hue shifting

Read when picking a project palette, building ramps, planning palette swaps or exporting palette files. Merges claude-dev-suite palettes (skill + both quick refs) with the ramp, material and classic-palette sections of pixel-plugin's reference.

## Color Palettes for 2D Games

> The hue-shift recipes and the Lospec palette list follow later in this file.

A pixel art project benefits from a **restricted palette**: limits creativity productively, ensures cohesion, eases palette swaps for character / time-of-day / status variants.

### Color theory cheat sheet

Practical rules for game art (not academic):

- **Complementary**: opposite on color wheel (red / cyan). High contrast,
  draws focus. Use for hero vs background, key UI elements.
- **Analogous**: adjacent on wheel (orange + yellow + red). Cohesive,
  natural. Use for environment palettes.
- **Triadic**: 3 evenly spaced (red / yellow / blue). Vibrant, balanced,
  classic cartoon look.
- **Split-complementary**: base + 2 colors adjacent to its complement.
  More forgiving than full complementary.

Mood mapping (rough):

| Mood | Palette feel |
|------|-------------|
| Cheerful, kid-friendly | Saturated triadic, warm dominant |
| Tense, horror | Desaturated, dark, narrow hue range |
| Mystical / magical | Analogous purples + blues with neon accents |
| Apocalyptic | Brown + orange + dark teal (Mad Max look) |
| Underwater | Cyan + teal + green dominant, warm accents on creatures |

### Restricted palettes (recommended starts)

| Palette | Colors | Source | Use case |
|---------|--------|--------|---------|
| **GameBoy DMG** | 4 (greens) | Hardware | Authentic GB look |
| **PICO-8** | 16 | Lexaloffle fantasy console | Modern lo-fi indie |
| **PICO-8 secret** | +16 (32 total) | Hidden in PICO-8 | Extended lo-fi |
| **DB16** | 16 | DawnBringer (Dan Hascome) | Versatile general use |
| **DB32** | 32 | DawnBringer | Farming life-sim / painterly action RPG style |
| **AAP-64** | 64 | adigun a. polack | Painterly pixel art |
| **NES** | 54 | Hardware (4 sub-palettes of 4) | Authentic NES |
| **C64** | 16 | Hardware | Authentic C64 |
| **MS-DOS / EGA** | 16 | IBM EGA hardware | DOS-era games |
| **Resurrect 64** | 64 | Kerrie Lake | Modern indie |
| **Sweetie 16** | 16 | GrafxKid | Friendly cartoony |

**Lospec.com** = the de-facto repository. Sortable by color count,
search keyword, download in any format.

### Color count tradeoffs

- **4-8 colors**: GameBoy / Atari look. Forces strong silhouettes.
  Animation cheap.
- **16 colors**: PICO-8 / DB16. Sweet spot for indie. Rich enough for
  shading + outlines + accent colors.
- **32-64 colors**: AAP-64 / DB32. Modern pixel art. Allows hue shifting
  without running out of slots.
- **128+ colors**: Painterly territory. No longer "restricted palette" —
  becomes texture-based art.

**Most modern indie pixel art** uses 32-48 colors total project-wide,
with sub-palettes of ~16 per scene/character.

### Hue shifting (the key technique)

Naive shading: take base color, decrease lightness for shadow, increase
for highlight (RGB straight-line).

```
shadow      base       highlight
##3a3a3a → #6e6e6e → #aaaaaa   (gray ramp - boring)
```

Hue shifting: rotate hue toward **cool** (blue/purple) for shadow,
toward **warm** (yellow/orange) for highlight. Result feels alive.

```
shadow      base       highlight
##3a3a6e → #5e6e6e → #aaaa6e   (subtle hue shift in shading ramp)
```

See the hue-shifting recipes section below for
canonical ramps (skin, foliage, stone, water).

**Rule of thumb**: shadow side hue rotates toward dominant
ambient/sky color (often cool blue), highlight side toward warm
(sunlight orange).

### Color ramps

A "ramp" = ordered list of N colors used for one material's shading.
Typical ramp length: 4-7 colors.

```
Foliage ramp (5 colors):
##1a3a18 → #2e5a2a → #4a7a3e → #7a9a52 → #aabd6a
darkest    shadow    base       lit       highlight

Stone ramp (5 colors, hue-shifted):
##2a2638 → #4a4252 → #6c6276 → #8e8896 → #b0b0b0

Skin ramp (warm bias):
##5a3232 → #8a5050 → #b87878 → #d8a070 → #f0c898

Water ramp (cool bias):
##1a2a4a → #2e4a76 → #5278a8 → #88a8d0 → #b8d8f0
```

Reuse a ramp across multiple objects of the same material → cohesion.

### Palette swap conventions

Replace the palette without redrawing the sprite. Used for:

- **Character variants** (red / blue / green hero in same outfit).
- **Faction colors** (good guys orange, enemies purple).
- **Status effects** (poisoned = purple tint, frozen = cyan tint).
- **Time of day** (day → dusk → night palette swap on the entire scene).
- **Damage flash** (full white palette for 2 frames on hit).

Two implementation strategies:

#### 1. Indexed mode (Aseprite + engine support)
Sprite stored as palette indices, engine looks up colors at render time.
Trivial swap: change palette LUT.
- Aseprite: Mode → Indexed.
- Unity: requires custom shader sampling palette texture.
- Godot: built-in via shader `texture(palette, vec2(index, 0.5))`.

#### 2. Color replacement shader
Sprite stored RGB, shader detects "base color N" → outputs "swap color N".
Works in any engine. Supports up to 8-16 colors (limited by shader
uniforms).

### Day / night palette shifts

Sample workflow:

1. Author the **day palette** as default.
2. Define a **night palette mapping**: each day color → corresponding
   night color (usually cooler + darker + slight purple tint).
3. Engine fades between palettes over X seconds at sunset/sunrise.
4. Optionally: emissive sprites (street lamps, fireflies) bypass the
   palette swap (always lit color).

### File formats

- **`.gpl`** (GIMP) — text format, widely supported.
- **`.ase` / `.aseprite`** — Aseprite native (binary).
- **`.pal`** (JASC / Microsoft) — text RGB list.
- **`.json`** — Lospec / custom (RGB array).
- **`.hex`** — Lospec text export, just hex codes one per line.
- **`.png`** — strip image (1px tall), sampled by engine.

Aseprite's **Edit → Convert Palette → Save Palette** exports any
combination.

### Common mistakes

- **Too many colors**: 200+ colors = painted, not pixel art. Restrict.
- **Not reusing ramps**: every object has its own colors → no cohesion.
- **Pure value gradient (no hue shift)**: looks dead.
- **Mid-tone gap**: ramp jumps from 30% → 70% lightness with no 50%
  → banding. Fix: paint mid-tones.
- **Outline always pure black**: looks heavy / cartoony. Use very dark
  variant of fill color instead.
- **Saturation crushed in shadows**: shadows shouldn't go gray; keep
  some chroma.
- **Over-saturated palette**: looks cheap. Pull saturation back ~80% from
  picker max.

### See also

- The `pixel-art-fundamentals` SKILL.md (this skill) — resolution, AA, dithering, outlines
- The `2d-textures-and-materials` skill — lighting for 2D art
- The `sprite-creation` skill — Aseprite indexed-mode workflow


## Hue shifting recipes

Shading without hue shifting = boring gray ramps. Shading WITH hue
shifting = alive, moody.

### The principle

Naive ramp:
```
darkest → mid → lightest    (just lightness change)
hue stays the same throughout
```

Hue-shifted ramp:
```
darkest:  hue shifted toward COOL (blue/purple), low S, low L
mid:      base hue, mid S, mid L
lightest: hue shifted toward WARM (yellow/orange), high S, high L
```

The "warm light, cool shadow" rule mimics natural light + ambient sky
fill.

### Standard recipes

#### Skin (warm bias overall)
```
Shadow:  warm red/brown (#5a3232) — hue 0°
Mid:     skin tone (#b07060) — hue 20°, mid S
Light:   peach (#f0c898) — hue 30°, low S
Hilight: pale yellow (#fde0a8) — hue 40°, very light
```
Hue shifts 0° → 40° (warmer) as you go lighter. Skin is warm-biased.

#### Foliage (green base)
```
Shadow:  deep teal/blue (#1a3a3a) — hue 180°
Mid:     forest green (#2e6a3a) — hue 130°
Light:   yellow-green (#7a9a4a) — hue 80°
Hilight: pale yellow (#dadc7a) — hue 60°
```
Hue rotates 180° → 60° as light increases (cool blue → warm yellow).
Maximum visual interest.

#### Stone / cliff (cool base)
```
Shadow:  dark purple (#2a2638) — hue 270°
Mid:     blue-gray (#4a4252) — hue 260°
Light:   warm gray (#8e8896) — hue 250°
Hilight: pale yellow-gray (#c2bda8) — hue 50° (warm flip!)
```
Most of the ramp stays cool; only highlight flips warm. Strong
"sunlit" feel.

#### Water (cool, more saturated)
```
Shadow:  deep navy (#1a2a4a) — hue 220°
Mid:     blue (#2e4a76) — hue 215°
Light:   sky blue (#5278a8) — hue 210°
Hilight: pale cyan (#b8d8f0) — hue 200°
```
All cool, but hue rotates slightly + saturation drops as light increases.
Crisp watery feel.

#### Fire / lava
```
Smoke:   dark red-brown (#3a1a0a) — hue 10°
Cool fire: dark red (#a02018) — hue 5°
Mid fire: orange (#e8801a) — hue 25°
Hot fire: yellow (#f8d020) — hue 50°
White-hot: pale yellow (#fff8c8) — hue 55°
```
Rotation 10° → 55°. Saturation peaks in mid orange. Whitehot at top.

#### Cloth (subtle, unsaturated)
```
Shadow:  warm dark (#2a2620) — hue 30°
Mid:     fabric color — your choice
Light:   slightly cool light variant
Hilight: clean off-white (#e8eee8) — hue 100° subtle
```
Subtle hue shift. Cloth doesn't need dramatic shading.

#### Metal
```
Body:    cool steel (#5e6878) — hue 220°
Shadow:  dark blue (#2e3848) — hue 220°
Light:   warm-tinted highlight (#a8b0a8) — hue 60° (warm flip)
Hilight: near-white (#f8f8f0) — neutral
```
Metal often has WARM specular highlight + cool base. Looks "polished".

### Practice tip

Pick any base color. In Aseprite color picker:
- Drop L by 30%, rotate hue 20° toward blue (cooler) → shadow
- Boost L by 20%, rotate hue 15° toward yellow (warmer) → highlight
- Repeat for 5-color ramp

Compare against straight-line ramp (just adjust L). The hue-shifted
version always looks better.

### When NOT to hue-shift

- **Monochrome game** (intentional): keep the strict-no-hue look.
- **Very saturated palettes** like PICO-8: pre-defined ramps; pick from
  palette only. Some PICO-8 ramps already hue-shift naturally
  (e.g., dark green → light yellow-green).
- **High-contrast graphic art**: hue-shifting reduces contrast in
  some cases. Direct color shift might be cleaner.

### Tooling

- **Aseprite**: drag ramp through HSV color picker manually.
- **GIMP**: Curves filter on hue channel.
- **Lospec ramps**: many palettes ALREADY have ramped colors. Use
  those instead of inventing.

### Common mistakes

- **Pure value gradient (no hue shift)**: "gray" feeling.
- **Over-aggressive hue shift**: ramps go from blue to red — looks
  rainbow / weird.
- **Saturation crushed in shadow**: fully gray shadow = lifeless. Keep
  some chroma.
- **Different ramps for each material in same scene**: looks
  uncoordinated. Use a project-wide ambient direction (warm light
  upper-left, cool shadow lower-right) and apply consistently.


## Recommended palettes (Lospec.com curated)

A curated list of widely-used restricted palettes. Lospec.com is the
de-facto repository (sortable by color count, search, download in any
format).

### Hardware-derived

#### GameBoy DMG (4 greens)
Colors:
```
##0f380f  darkest
##306230
##8bac0f
##9bbc0f  lightest
```
Use case: faithful GameBoy aesthetic.

#### GameBoy Pocket (4 grayscale)
Same as DMG but neutral grays.

#### NES (54 unique, 4 of 64 per palette)
Hardware constraint: 4 sub-palettes of 4 each per scene. Limited to
one of 64 master colors.

#### C64 (16)
Iconic Commodore 64 palette. Distinctive purple, magenta.

#### MSX / EGA (16)
Pre-VGA palette.

#### CGA (4 colors per mode, several modes)
Iconic teal+magenta+white "PC games of the 80s" mode 1.

### Modern indie favorites

#### PICO-8 (16)
Most popular fantasy-console palette. Used everywhere in modern indie.
```
##000000 #1d2b53 #7e2553 #008751
##ab5236 #5f574f #c2c3c7 #fff1e8
##ff004d #ffa300 #ffec27 #00e436
##29adff #83769c #ff77a8 #ffccaa
```

#### PICO-8 Secret Palette (32)
PICO-8 + 16 hidden alt colors. Hidden behind `poke(0x5f2e, 1)`.
Extends mood range.

#### DB16 (16)
DawnBringer 16 — versatile general-purpose palette.

#### DB32 (32)
Extended DawnBringer. Used (loosely) by painterly top-down action RPGs and many
indies.

#### Resurrect 64 (64)
Modern indie palette by Kerrie Lake. 64 colors, ramped well.

#### Endesga 32 (32)
By Endesga. Vibrant, well-balanced ramps.

#### Sweetie 16 (16)
GrafxKid. Cartoony, friendly. Great for kid-friendly aesthetics.

#### AAP-64 (64)
adigun a. polack. Painterly pixel-art focus.

#### Vinik24 (24)
Subdued, cohesive 24-color palette.

#### Pear36 (36)
Indie palette with strong ramps.

#### Apollo (46)
Adigun a. polack again. Great for fantasy.

### Choosing rationale

| Palette | When |
|--------|-----|
| 4-color (GB DMG) | Authentic retro, very small project, jam |
| 16-color (PICO-8 / DB16) | Modern lo-fi indie, sweet spot |
| 32-color (DB32 / Endesga 32) | Indie pixel art with rich ramping |
| 64-color (Resurrect 64 / AAP-64) | Painterly pixel art, modern style |
| 128+ | No longer "restricted" — texture-based |

### Workflow tips

1. Browse [lospec.com/palette-list](https://lospec.com/palette-list).
2. Filter by color count target.
3. Download in your tool's format (`.gpl` for GIMP/Aseprite, `.pal`,
   `.json`, `.png`).
4. In Aseprite: Edit → Convert Palette → Load Palette.
5. Pick swatches; build ramps (5-7 colors per material) from the
   palette.

### Modify, don't replace

Most teams pick a base palette but TUNE it for their project: shift
hues, replace one or two colors. The result is still cohesive (uses
ramping principles) but personalized.

### Don't reinvent the wheel

Picking 16 colors from scratch is HARD. Even pros struggle. Start with
a curated palette and modify. Lospec has decades of community
expertise distilled into the catalog.

### See also

- The hue-shifting recipes section above — derive ramps from base palette
- Lospec.com (canonical source).


## Ramps, materials, classic palettes and harmony swatches (pixel-plugin)



### Color Ramp Theory

#### Creating Smooth Ramps

**5-Step Ramp Example (Skin Tone):**
1. **Deep Shadow**: #3a2419 (dark brown, shifted toward cool)
2. **Shadow**: #5c3a28 (brown)
3. **Base/Midtone**: #8d5a3e (medium brown)
4. **Highlight**: #b8825c (light brown, shifted toward warm)
5. **Bright Highlight**: #e6b896 (very light, warm)

**Hue Shifting Pattern:**
- Deep shadow: Hue -10°, Saturation -10%, Value -40%
- Shadow: Hue -5°, Saturation -5%, Value -20%
- Base: Original color
- Highlight: Hue +5°, Saturation -5%, Value +20%
- Bright Highlight: Hue +10°, Saturation -10%, Value +40%

#### Metal Shading

**Characteristics:**
- High contrast (very dark shadows, very bright highlights)
- Sharp transitions
- Reflected environment colors
- Minimal mid-tones

**Example Ramp (Steel):**
1. Deep Shadow: #1a1a24 (dark blue-gray)
2. Shadow: #3a3a4a (medium blue-gray)
3. Base: #6a6a7a (light blue-gray)
4. Highlight: #aaaabb (very light blue-gray)
5. Specular: #ffffff (pure white reflection)

#### Fabric Shading

**Characteristics:**
- Soft transitions
- Subsurface scattering simulation (lighter shadows)
- Texture can be suggested with dithering
- Less contrast than metal

**Example Ramp (Red Fabric):**
1. Deep Shadow: #5a1a1a (dark red)
2. Shadow: #8a2a2a (medium-dark red)
3. Base: #c43a3a (medium red)
4. Highlight: #e66a6a (light red)
5. Bright Highlight: #ff9a9a (very light red)

### Classic Palettes

#### NES Palette

**Total Colors**: 54 usable colors (64 total, but some are identical or unusable)

**Sprite Limitation**: 3 colors + transparent per sprite (4 total palette entries)

**Common NES Palettes:**
- **Plumber hero**: #000000, #ff0000, #a64400, #ffc864
- **Blue robot hero**: #000000, #0078f8, #89d7ff, #ffffff
- **Gold cartridge adventure**: #000000, #b8b800, #fcfc00, #a8a080

#### Game Boy Palette

**Original Game Boy (DMG):**
- 4 shades of green
- Palette: #0f380f, #306230, #8bac0f, #9bbc0f

**Game Boy Pocket (MGB):**
- 4 shades of gray
- Palette: #000000, #555555, #aaaaaa, #ffffff

#### SNES Palette

**Capabilities**: 32,768 total colors (15-bit)
**Per Background**: 16-256 colors depending on mode
**Per Sprite**: 16 colors (15 + transparent)

**Common SNES Style:**
- Rich, vibrant colors
- Smooth gradients
- Up to 256 simultaneous colors on screen

#### Commodore 64 Palette

**Total Colors**: 16 fixed colors

**Palette**:
- Black: #000000
- White: #ffffff
- Red: #880000
- Cyan: #aaffee
- Purple: #cc44cc
- Green: #00cc55
- Blue: #0000aa
- Yellow: #eeee77
- Orange: #dd8855
- Brown: #664400
- Light Red: #ff7777
- Dark Gray: #333333
- Medium Gray: #777777
- Light Green: #aaff66
- Light Blue: #0088ff
- Light Gray: #bbbbbb


### Shading from Different Light Sources

#### Top-Left Light (Most Common)

```
    ☀️
   ↙
[Sprite]
  ↘
   (shadow)
```

- Highlights: top and left surfaces
- Shadows: bottom and right surfaces

#### Top-Down Light (Dramatic)

```
    ☀️
    ↓
[Sprite]
```

- Highlights: top surfaces
- Shadows: all vertical surfaces
- Strong cast shadows on ground

#### Rim Lighting (Backlit)

```
[Sprite] ← ☀️
```

- Highlights: edges facing light
- Most of sprite in shadow
- Dramatic silhouette effect

#### Multiple Light Sources

**Example: Fire + Moonlight**
- Fire (warm orange): bottom and left
- Moon (cool blue): top and right
- Mixing creates interesting color interplay

### Texture Suggestions with Dithering

#### Stone/Rock Texture

Use irregular dithering pattern:
```
A A B A A B A
A B A A B A A
B A A B A A B
A A B A B A A
```

Mix 2-3 related gray/brown tones.

#### Metal Texture

Use horizontal line dithering:
```
A A A A A A A
B B B B B B B
A A A A A A A
A A A A A A A
B B B B B B B
```

Creates brushed metal effect.

#### Fabric Texture

Use soft checkerboard:
```
A A B A A B A
A A A A A A A
B A A B A A B
A A A A A A A
```

Suggests woven or cloth texture.

#### Wood Grain

Use wavy vertical lines:
```
A B A A B A A
A A B A A B A
A B A A B A A
A A B A B A A
```

Suggests wood grain direction.

### Performance Benchmarks

**Color Quantization:**
- 64x64 sprite, 100 colors → 16 colors: ~150ms
- 128x128 sprite, 500 colors → 32 colors: ~400ms
- 256x256 sprite, 1000 colors → 64 colors: ~1200ms

**Dithering:**
- Floyd-Steinberg, 64x64: ~200ms
- Floyd-Steinberg, 128x128: ~600ms
- Bayer 4x4, 64x64: ~80ms
- Bayer 4x4, 128x128: ~250ms

**Manual Pixel Operations:**
- Drawing single pixel: <5ms
- Drawing 100 pixels (batch): ~20ms
- Palette update: ~15ms

### Common Mistakes and Fixes

#### Mistake: Pillow Shading

**Problem**: Shading around edges instead of from light source.

**Looks Like:**
```
. . . X X X . .
. X x x x x X .
X x o o o o x X
X x o o o o x X
. X x x x x X .
. . . X X X . .
```

Where o = base, x = shadow, X = dark shadow (all around edge).

**Fix**: Shade from consistent light direction:
```
. . H H H X X .
. H h o o x X .
H h o o o o x X
H h o o o o x X
. H h x x x X .
. . H X X X . .
```

Where H = highlight, h = light, o = base, x = shadow, X = dark shadow (directional).

#### Mistake: Pure Black Shadows

**Problem**: Using #000000 for shadows makes them look flat and dead.

**Fix**: Use dark version of base color with hue shift:
- Base: #ff6b6b (red)
- Bad shadow: #000000 (pure black)
- Good shadow: #5a1a1a (dark red with slight purple shift)

#### Mistake: Banding in Gradients

**Problem**: Visible steps in gradients due to too few colors.

**Fix**: Apply dithering between color steps:
```
Bad:
AAAABBBBCCCCDDDD

Good (with dithering):
AAAAA/BBA/BB/CCB/CCC/DCD/DDDD
```

Where / represents dithered transition.

#### Mistake: Over-Antialiasing

**Problem**: Too many AA pixels make edges blurry.

**Fix**: Use 1-pixel wide AA only where needed:
- Bad: 2-3 pixels of intermediate colors (blurry)
- Good: 1 pixel of intermediate color at steps only

### Color Harmony Examples

#### Monochromatic (Blue)

```
##001f3f (dark blue)
##0074D9 (medium blue)
##7FDBFF (light blue)
##aef3ff (very light blue)
```

#### Analogous (Red-Orange-Yellow)

```
##ff4136 (red)
##ff851b (orange)
##ffdc00 (yellow)
```

#### Complementary (Blue-Orange)

```
##0074D9 (blue)
##ff851b (orange)
```

#### Triadic (Red-Yellow-Blue)

```
##ff4136 (red)
##ffdc00 (yellow)
##0074D9 (blue)
```

#### Split Complementary (Blue + Red-Orange + Yellow-Orange)

```
##0074D9 (blue)
##ff4136 (red-orange)
##ffdc00 (yellow-orange)
```
