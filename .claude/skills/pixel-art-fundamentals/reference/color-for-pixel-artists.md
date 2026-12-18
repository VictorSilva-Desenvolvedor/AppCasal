# Color science for pixel artists

Source: meodai/skill.color-expert by David Aerne (meodai), CC-BY-4.0 — https://github.com/meodai/skill.color-expert. Changes: files concatenated, headings demoted; commercial game titles and studio names replaced with generic descriptions (owner decision, 2026-11-12); text otherwise unchanged.

Read when you need the deeper why behind palettes, dithering mixes and palette cycling.

## Linear light for dithering (from color-expert SKILL.md)

Dithering / optical pixel mixing must be modelled in **linearized sRGB**: adjacent pixels add *light*, so model the device, not the eye. Yellow-over-blue lights the same emitters as white at half area = 50% gray; CIELAB predicts pale pink. The same rule applies to alpha compositing and downsampling.

Palette cycling / indexed color: store an index buffer and a small palette, then animate the palette (rotate, ease, or drive from an OKLCH trajectory) instead of the pixels. It only works if each cycle range is a perceptually even closed ramp.

## Pixel Art Color Palette Techniques

Three complementary resources on building color palettes for pixel art and game art.

---

### 1. Slynyrd — Color Ramps & the Mondo Palette

**Source:** https://www.slynyrd.com/blog/2018/1/10/pixelblog-1-color-palettes
**Author:** Raymond Schlitter

#### The Hue-Shifting Principle

The single most important pixel art color technique: **shift hue across a color ramp**, not just brightness. Ramps without hue-shifting look flat and monochromatic.

#### Building a Color Ramp (9 swatches)

1. **Middle color** = most vibrant (max combined S+B the artist deems appropriate)
2. **Hue assignment** = +20° shift per swatch (positive = warms toward highlights)
3. **Saturation** = peaks in middle, never 0 or 100; larger steps at ends, smaller in middle
4. **Brightness** = steady increase left→right; smaller steps near 100%
5. Goal: **even contrast between each swatch**

#### The Mondo Palette (128 colors)

- 8 ramps × 9 swatches (shifting hue 45° between ramps = full 360° cycle)
- Plus desaturated duplicates (flip middle section, desaturate) for naturals/grays
- "A little color goes a long way with pixel art"

#### Key Insight

> "I've tried to come up with mathematically precise formulas but it always seems to come down to trusting the eyeballs to some extent."

---

### 2. OpenGameArt — Xenodrogen Method

**Source:** https://opengameart.org/content/chapter-5-color-palettes

#### Core Rule

> "The palette is 50% of the quality of your work."

#### Hue-Shifting Rules (Natural Light)

- **Darker** → increase saturation, shift toward **blue** (sky/shadow influence)
- **Lighter** → decrease saturation, shift toward **yellow** (sun/highlight influence)

This mirrors actual outdoor lighting: blue sky fills shadows, yellow sun hits highlights. Same principle as Color Nerd's spectral bias / Fontana's "antique lights and darks."

#### The Xenodrogen Method

Hue, saturation, and brightness must each vary in a **single consistent direction** — their rates of change must also be consistent.

- Valid: 1, 5, 5, 12 (accelerating)
- Invalid: 2, 3, 2, 1, 4 ("yoyo" effect)
- More colors = subtler transitions; fewer colors = larger jumps (15–20 units)

#### Black & White Rules

- **Pure white (#FFF):** only for bright surfaces (spells, reflective metal/gems)
- **Pure black (#000):** only for outlines/silhouettes, NEVER for shadows or interior details

#### Common Beginner Mistakes

1. Over-saturated colors lacking realism
2. Assuming colors (grass=green, water=blue) instead of observing actual variation

---

### 3. Kiwinuptuo — Hue Change Rule (Visual Guide)

**Source:** Kiwinuptuo's Color Palette Tutorial (image guide by Steven Böger)

#### The Light Study Rule

- Sun (warm light source) on one side
- Moon/ambient (cool light source) on other side
- Colors shift hue toward the light source they face

#### The Hue Change Rule

When building a color gradient:

- **Brighter colors** → shift hue toward sun direction (yellow/warm)
- **Darker colors** → shift hue toward moon direction (purple/blue/cool)
- Good palettes always have **more dark purpleish colors AND more bright yellowish/greenish colors**
- This looks more realistic because it mimics natural light behavior

#### Sprite Examples (Wood, Plant)

**Wood ramp:**
| Brightest | Bright | Middle | Dark | Darkest | Outlines |
|-----------|--------|--------|------|---------|----------|
| Hue: +15 | +15 | 30 (start) | +15 | +15 | — |
| Brightness: +14 | +11 | 62 (start) | +15 | +15 | — |

Outline color is always consistent across all sprites. Choose dark blue or dark purple. Can have strong saturation.

#### Bad vs Good Palette

- **Bad:** no hue changes, colors not linked to each other
- **Good:** hue shifts create family relationships between all colors; consistent outline color; linked ramps

#### Pro Tips for the Right Version

- Linked colors reduce total count needed
- Linked colors "fit well together, the full image will look more harmonizing"
- Consistent outline color = consistent style across all sprites
- Saves time on longer projects

---

### Universal Principles Across All Three

1. **Always hue-shift** — never just adjust brightness alone
2. **Darks → cool (blue/purple), lights → warm (yellow)** — mimics natural light
3. **Saturation peaks in the mid-tones**, drops toward both extremes
4. **Consistent direction** — no yoyo-ing in any parameter
5. **Palette = identity** — consistent palette = consistent visual style
6. **Less is more** — limited palettes force harmony
7. **Trust your eyes** over formulas

### Links

- **Slynyrd Pixelblog:** https://www.slynyrd.com/blog/2018/1/10/pixelblog-1-color-palettes
- **OpenGameArt Ch.5:** https://opengameart.org/content/chapter-5-color-palettes
- **Lospec (palette database):** https://lospec.com/palette-list

---

### See Also

`kensler-palette-generation-mapping-dithering.md`
— the automated counterpart to these hand-crafted methods: generating pixel-art
palettes by simulated annealing on CIEDE2000, mapping an existing palette's ramps as a
GraphViz DAG (works on DB16/DB32, Arne, PICO-8, C64, EGA, NES, Solarized), and why
dithering must blend in linear RGB rather than CIELAB.


## Color Theory for Pixel Artists: It's All Relative

**Author:** Lux
**Source:** Pixel Parmesan
**Date:** 2020-11-09
**URL:** https://pixelparmesan.com/blog/color-theory-for-pixel-artists-its-all-relative

### Core Thesis

Lux's main argument is that pixel art does not need a separate, magical color theory. The same fundamentals still apply:

- color depends on light
- color is relative to surrounding colors
- palette choices should be judged in context, not by isolated rules

The medium changes how color is applied, especially because pixels do not blend smoothly, but it does not change the underlying logic of color.

### Key Ideas

#### Color Is Relative

The article emphasizes **chromatic adaptation** and **color constancy**: the same absolute sampled color can read very differently depending on lighting and neighboring colors. That is why symbolic shortcuts like "sky = blue" or "grass = green" are weak guides.

Lux distinguishes between:

- **local color** - the inferred color of the object itself
- **absolute color** - the literal sampled color in the image
- **relative color** - the color as perceived in context

This is a strong practical framing for sprite work, where the same sampled hue can plausibly stand in for different local colors under different lighting setups.

#### The Traditional Wheel Is Not Enough

The article argues that the standard RYB wheel is a poor guide for pixel-art palette construction because:

- its spacing does not reflect the real distribution of hues
- its primaries are historically contingent rather than universally correct
- it only describes **relative family relationships**, not which absolute colors to pick

Lux instead recommends a broader **YRMBCG / "yurmby"** wheel and treats gamut selection as more useful than formulaic harmony schemes. The key idea is to choose a constrained range of colors that share common chromatic ingredients rather than chasing abstract complement pairs.

#### Greys and Subjective Neutrals Matter

The article points out that neutral-looking colors often work as **relative complements** of surrounding hues. An absolute grey can read blue next to orange or orange next to blue. This explains why greys are useful in ramps as neutralizers and interpolators.

Lux also describes the **subjective neutral** at the center of a chosen gamut: the color that reads most neutral within the palette context, even if it is not objectively grey.

#### Hue-Shifting Is an Incomplete Explanation

Lux pushes back against simplistic pixel-art advice about "hue-shifting." Hue changes are real, but they are not a standalone trick. They result from lighting, material response, bounce light, and color relativity.

Important corrections:

- shadow does not always mean lower saturation
- highlights are not always the most saturated areas
- midtones often carry the strongest saturation
- hue, saturation, and perceived value all interact

This lines up with broader color-science ideas in the skill: the appearance of color shifts as part of a larger lighting and perception system, not as a simple warm-lights cool-shadows recipe.

#### Pixel Art Compresses Modeling Factors

Because pixel art cannot easily show smooth value gradations, artists often have to compress multiple modeling factors into a few tones. Lux argues that palette choices should therefore be made with imagined lighting in mind, not built as context-free ramps first.

That means the chosen shades need to preserve believable:

- local color
- relative value structure
- lighting mood
- material separation

#### Predefined Palettes Are Overrated

Lux is skeptical of building fixed palettes before knowing what the image actually needs. The article favors:

- sampling from related work or references
- building colors as the piece develops
- adjusting ramps in context
- experimenting instead of following formulas

The comparison is good: prebuilding ramps before knowing the piece is like buying ingredients before deciding what recipe you are making.

### Why This Matters for the Skill

- One of the better practical explanations of **color relativity for pixel art**
- Useful corrective to beginner advice that over-focuses on hue-shifting as a trick
- Strong link between studio pragmatism and formal color ideas like local color, luminance, gamut masking, and subjective neutrals
- Supports the repo's broader stance that **good palettes come from constraints, context, and intent**, not from wheel formulas alone

### Practical Takeaways

- Choose colors in context, not in isolation.
- Treat hue-shifting as a consequence of lighting and perception, not as a recipe.
- Use limited gamuts to build cohesion.
- Let greys and near-neutrals do structural work in ramps.
- Build palettes around the needs of the piece instead of worshipping predefined swatch sets.


## Andrew Kensler — Palette Generation, Palette Mapping, and Dithering

Six posts from Andrew Kensler's blog (Pixar rendering engineer; also known for the
business-card ray tracer). Together they form a small, self-consistent toolkit:
**generate** a small general-purpose palette by optimization, **visualize** its
internal structure as a graph, **quantize/dither** images into it correctly, and
**convert bit depths** without bias.

**Sources**

- [Pixel Art Palettes for Free](http://eastfarthing.com/blog/2016-05-06-palette/) — May 6, 2016
- [Mapping Pixel Art Palettes](http://eastfarthing.com/blog/2016-05-27-mapping/) — May 27, 2016
- [A 54-Color Palette](http://eastfarthing.com/blog/2016-09-19-palette/) — Sep 19, 2016
- [Blending for Dithering](http://eastfarthing.com/blog/2017-09-23-dithering/) — Sep 23, 2017
- [More on Palettes](http://eastfarthing.com/blog/2020-08-10-palette/) — Aug 10, 2020
- [Converting Color Depth](http://eastfarthing.com/blog/2015-12-19-color/) — Dec 19, 2015 (bonus, same toolkit)

Blog: <http://eastfarthing.com/blog/> · Topics: <http://eastfarthing.com/blog/topics.html>

---

### 1. Generating a palette by optimization (2016)

Motivation: DawnBringer's DB16/DB32 and Arne Niklas Jansson's 16-color palette are
hand-picked. Kensler's complaint about DB is that they are "a bit desaturated and
lacking in purples — you couldn't do a classic pirate point-and-click with them." So: can a short
program produce a good general-purpose palette from scratch?

**Optimizer:** simulated annealing. The interesting part is not the search, it is the
objective — which is where all the color science lives.

#### Two competing objectives

1. **Maximize the minimum CIEDE2000 distance** between the two closest colors in the
   palette (maximin separation).
2. **Minimize the RMS error** between evenly sampled points of the RGB cube and their
   nearest palette entry, again measured in CIEDE2000 (coverage / quantization error).

These pull in opposite directions, and the *reason* is the useful insight:

- Maximin separation drives colors onto the **faces of the RGB cube** — highly
  saturated colors measure as more different from each other.
- Minimizing coverage error drives colors **into the interior** — duller, desaturated
  colors each cover more volume of the cube.

So "spread the colors out" is not one criterion but two, and they disagree about
saturation.

#### How he combined them

- **Quality score = ratio** (min-distance ÷ RMS-error). Palettes with the best ratio
  quantized his test suite best.
- **Annealing target = difference** (min-distance − RMS-error). Optimizing the
  *difference* kept the annealer from getting stuck in local maxima, while he tracked
  and kept the best palette seen *by ratio*.

Two objectives, two different combinations, for two different jobs — search behavior
vs. selection. Worth stealing.

**Empirical constant:** the best ratios came out at roughly **2.34–2.37 regardless of
palette size** (16: 2.37, 32: 2.35, 48: reported via ratio, 54: 2.29 with much less
compute). A convenient convergence target — if your own optimizer lands far below
~2.3, you probably have not run it long enough.

A side effect noted in post 2: because of the maximin criterion, **every linked pair
in the resulting palette has nearly the same CIEDE2000 difference** — the palette is
perceptually evenly stepped by construction, not by hand-tuning.

#### The palettes (all CC-free to use; author asked only to hear about it)

Color names below are the nearest [xkcd color survey](http://xkcd.com/color/rgb/)
names by CIEDE2000 — Kensler's own labeling.

**aek-16** ([GIMP .gpl](http://eastfarthing.com/blog/2016-05-06-palette/aek-16.gpl), quality 2.37)

```text
##3f32ae sapphire      #e30ec2 hot magenta   #baaaff pale violet   #ffffff white
##ff949d rose pink     #e80200 red           #7a243d wine          #000000 black
##195648 dark blue grn #6a8927 mossy green   #16ed75 minty green   #32c1c3 topaz
##057fc1 cerulean      #6e4e23 mud brown     #c98f4c dull orange   #efe305 piss yellow
```

**aek-32** ([GIMP .gpl](http://eastfarthing.com/blog/2016-05-06-palette/aek-32.gpl), quality 2.35) — note it discovered *both* a warm and a cool gray family on its own

```text
##d6a090 #fe3b1e #a12c32 #fa2f7a #fb9fda #e61cf7 #992f7c #47011f
##051155 #4f02ec #2d69cb #00a6ee #6febff #08a29a #2a666a #063619
##000000 #4a4957 #8e7ba4 #b7c0ff #ffffff #acbe9c #827c70 #5a3b1c
##ae6507 #f7aa30 #f4ea5c #9b9500 #566204 #11963b #51e113 #08fdcc
```

**aek-48** ([GIMP .gpl](http://eastfarthing.com/blog/2020-08-10-palette/aek-48.gpl), 2020, lots of compute)

```text
##000000 #43290f #7d554d #8d226b #4a4053 #0f4078 #1c4c4b #1d4b18
##377f04 #248b6e #666c5e #5f540a #97833f #ab601b #f58e32 #f3bd2d
##e8c4a6 #aaa1a5 #facce1 #f892f6 #fb03b3 #db2753 #a77188 #e48b82
##fd3d0e #b21401 #740321 #290016 #180750 #3c06ce #984bca #9a8afa
##c4d0fc #ffffff #b3ffff #00c0b8 #9ab095 #e2f5b7 #faff04 #a9b835
##2ab64d #77f827 #45f6b7 #04c7f8 #3895ef #418898 #6c7192 #095ffc
```

**aek-54** ([GIMP .gpl](http://eastfarthing.com/blog/2016-09-19-palette/aek-54.gpl), quality 2.29 — matches the NES color count, requested by a reader)

```text
##05fec1 #32af87 #387261 #000000 #1c332a #2a5219 #2d8430 #00b716 #50fe34
##a2d18e #84926c #aabab3 #cdfff1 #05dcdd #499faa #2f6d82 #3894d7 #78cef8
##bbc6ec #8e8cfd #1f64f4 #25477e #72629f #a48db5 #f5b8f4 #df6ff1 #a831ee
##3610e3 #241267 #7f2387 #471a3a #93274e #976877 #e57ea3 #d5309d #dd385a
##f28071 #ee2911 #9e281f #4e211a #5b5058 #5e4d28 #7e751a #a2af22 #e0f53f
##fffbc6 #ffffff #dfb9ba #ab8c76 #eec191 #c19029 #f8cb1a #ea7924 #a15e30
```

He also built a **swatch tester**: hand-drawn 3- and 4-level grayscale swatch
templates, then a program that finds the nearest-matching color triples/quads in the
palette (CIEDE2000) and recolors the template. A cheap way to ask "can this palette
actually shade an object?" rather than only "are these colors distinct?"

---

### 2. Mapping a palette as a DAG (2016)

Pixel artists assess palettes via **color ramps** laid out crossword-style on a grid.
Kensler tried to automate that and hit two walls:

1. **Finding ramps is hard.** He tried interpolating each pair of colors in CIELAB and
   looking for other palette colors near the line. With small palettes this finds few
   long ramps — in practice **real ramps curve and meander** through color space
   rather than running straight.
2. **Laying ramps out on a grid is impossible in general.** A color shared by more
   than two ramps cannot be shown without duplicating it.

#### The alternative: a lightness-directed proximity graph

> Draw an arrow from each color to every color that is (a) **lighter** than it and
> (b) within a certain **color distance** of it.

- Lighter = higher **L\*** in CIELAB.
- Close = **CIEDE2000** below a threshold.
- The result is a **directed acyclic graph**; hand it to GraphViz **`dot`**, which
  lays it out well.

**Threshold heuristic (the clever bit):** compute the **minimum spanning tree** over
all palette colors with CIEDE2000 as edge weights, and use the **heaviest edge in that
MST** as the threshold. This is the smallest threshold that still yields a
single-component graph — no isolated colors, no arbitrary constant.

`dot` knows nothing about hue, lightness, or saturation, yet the edge constraints
alone are enough for it to arrange the palette into a legible, plausible structure;
ramps are read by following arrows.

**2020 addition:** edges are **shaded by CIEDE2000 distance** — black for the closest
linked pair, light gray for the farthest linked pair, interpolated between. Caveat he
states himself: a light-gray edge does not mean the two colors are dissimilar in
absolute terms, only that other linked pairs are closer.

**Palettes he mapped:** aek-16/32/48/54, Arne 16 and 32, DawnBringer DB16, DB32 and
Fun16, PICO-8 (and the extended 32-color secret palette), Commodore 64 (Pepto's
calculated version), default EGA, the NES 54, and **Solarized** — where the map
"definitely manages to find the desaturated spine of the palette."

**Documented failure case:** the extended PICO-8 palette. Its light blue is unusually
isolated, so the MST's heaviest edge is large, so the threshold is large, so almost
everything else gets connected to everything else and the map turns to spaghetti.
**The heuristic degrades whenever one palette color is a far outlier** — a real
limitation to check for before trusting the layout.

---

### 3. Blending for dithering: use linear RGB, not CIELAB (2017)

The single most transferable correction in the series.

Kensler's dithering code originally blended in **CIELAB**, on the reasonable-sounding
grounds that CIELAB is perceptually uniform. He got odd color casts and assumed a bug.
It was not a bug — it was the wrong color space.

#### The argument

Take a yellow pixel above a blue pixel. Yellow lights the red and green subpixel
elements; blue lights the blue element. **That is exactly the same set of emitters a
single white pixel has, spread over twice the area.** Below the eye's resolving limit
it must therefore look like white at half the brightness — a **50% gray**.

- **Linearized RGB (sRGB primaries)** predicts exactly that.
- **CIELAB** puts the yellow–blue midpoint at a **pale pinkish** color. Wrong.

#### The principle

> For dithering, even though it is the human visual system doing the blending, you do
> not want a color space that models the eye — you want one that **models the device**.

The optical mixing happens *before* perception, in linear light emitted by physical
subpixels. Perceptual uniformity is the right tool for measuring *differences* between
colors (which is why CIEDE2000 is used everywhere else in this series) and the wrong
tool for predicting the *result of mixing* light. Kensler notes he found this
counterintuitive; most people do.

He shipped an interactive widget on the post: pick two colors, compare a real
checkerboard dither against its 50% blend in linear RGB (left) and in CIELAB (right).

**Practical rule:** blend/average in **linearized sRGB** for dithering, alpha
compositing, image downsampling, and anything else where light physically adds. Use
OKLab/CIELAB/CIEDE2000 for *choosing* and *comparing* colors. Do not mix the two jobs.

**Dither pattern note (from post 1):** he remapped test images with an **8×8 positional
dither** for the chart, but used a **2×2 positional dither** for artwork because it is
"closer to how a human might dither an image by hand" — simpler color mixes, at the
cost of more banding.

---

### 4. Bonus — Converting color depth without bias (2015)

Same toolkit, earlier post. The near-universal 8-bit ↔ float conversion is

```c
float f32 = u8 / 255.0f;
u8 = (int)( 255.0f * f32 );      // truncating
```

Three complaints:

1. **255 is the wrong divisor** — a byte has 256 steps, not 255. And 1/255 is not
   exactly representable in binary floating point, so every input except 0 and 255
   maps to an inexact value.
2. **It is asymmetric.** Truncation lets you add nearly 1/255 without changing the
   output byte, but the smallest *decrease* drops it a step. Repeated processing
   passes therefore have a **bias toward black** and lose energy over time.
3. **It does not generalize** to other fixed-point depths. `u10 = u8 * 1023 / 255`
   round-trips 0 and 255 but not most values in between.

#### The fix: treat a color code as a cell, not a point

Apply Heckbert's discrete↔continuous pixel-coordinate convention (`d = floor(c)`,
`c = d + 0.5`) to color:

```c
f32 = ( u8 + 0.5f ) / 256.0f;
u8  = (int)( 256.0f * f32 );
```

Properties:

- Divisor is 256, so every byte maps to an **exactly representable** float.
- **Symmetric**: you can add anything in (−1/512, +1/512) and land on the same byte.
- The float range mapping cleanly to 0–255 is **exactly 0.0–1.0**.
- Generalizes: 8↔10 bit becomes `u10 = 4*u8 + 2; u8 = u10 / 4;`.

Downside he acknowledges: the darkest low-precision value no longer maps to the
darkest high-precision value. He argues this is *correct* — the original value was
merely quantized into that bucket, and the bucket center is the best guess.

#### It composes with dithering

```c
u8 = (int)( 256.0f * f32 + drand48() - 0.5f );   // now needs clamping
```

Breaks up banding where processing changed the image, and — crucially — **returns the
original file byte-for-byte where nothing changed**. Use **one shared dither value
across R, G, and B** to avoid introducing color shifts:

```c
float dither = drand48() - 0.5f;
r_u8 = (int)( 256.0f * r_f32 + dither );
g_u8 = (int)( 256.0f * g_f32 + dither );
b_u8 = (int)( 256.0f * b_f32 + dither );
```

Grays get dithered but stay neutral gray.

---

### What to take from this

- **Palette generation as constrained optimization** — same family as Ström's
  simulated-annealing `category-colors` (see
  `strom-least-wrong-colors-simulated-annealing.md`),
  but with a *general-purpose drawing palette* objective (separation + RGB-cube
  coverage) rather than a *categorical dataviz* objective (brand similarity + CVD
  separation). The loss function is the design decision in both cases.
- **Maximin separation and coverage error disagree about saturation.** Know which one
  you actually want, or ratio them.
- **MST heaviest edge** is a good parameter-free proximity threshold — and fails
  loudly when one color is an outlier.
- **Blend in linear RGB, compare in a perceptual space.** Model the device for mixing,
  model the eye for difference.
- **`(u8 + 0.5) / 256`** for depth conversion, plus a shared per-pixel dither.

Related: `pixel-art-color-palettes.md` (hue-shifted ramps,
the hand-crafted counterpart to this automated approach),
`colorsort-js.md` (the other "impose structure on an unordered
palette" approach — a smoothest path rather than a DAG).

---

### Links

| Link | What it is |
| ---- | ---------- |
| <http://eastfarthing.com/blog/> | Andrew Kensler's blog (Pixar; business-card ray tracer, Perlin noise, Luculent font) |
| <http://eastfarthing.com/blog/2016-05-06-palette/aek-16.gpl> | aek-16 GIMP palette |
| <http://eastfarthing.com/blog/2016-05-06-palette/aek-32.gpl> | aek-32 GIMP palette |
| <http://eastfarthing.com/blog/2020-08-10-palette/aek-48.gpl> | aek-48 GIMP palette |
| <http://eastfarthing.com/blog/2016-09-19-palette/aek-54.gpl> | aek-54 GIMP palette |
| <http://www.ece.rochester.edu/~gsharma/ciede2000/ciede2000noteCRNA.pdf> | Sharma et al. — CIEDE2000 implementation notes + test data. Kensler: essential for debugging an implementation |
| <http://pixeljoint.com/forum/forum_posts.asp?TID=12795> | DawnBringer DB16 |
| <http://pixeljoint.com/forum/forum_posts.asp?TID=16247> | DawnBringer DB32 |
| <http://pixeljoint.com/forum/forum_posts.asp?TID=22582&PID=201753#201753> | DawnBringer Fun16 |
| <http://androidarts.com/palette/16pal.htm> | Arne Niklas Jansson 16- and 32-color palettes |
| <http://www.lexaloffle.com/pico-8.php?page=faq> | PICO-8 palette |
| <https://lospec.com/palette-list/pico-8-secret-palette> | Extended (secret) PICO-8 32-color palette |
| <http://www.pepto.de/projects/colorvic/> | Pepto — calculated Commodore 64 palette (better than the Wikipedia values) |
| <https://ethanschoonover.com/solarized/> | Solarized |
| <http://xkcd.com/color/rgb/> | xkcd color survey names (used for labeling) |
| <http://www.graphviz.org/Documentation/dotguide.pdf> | GraphViz `dot` guide |
| <https://en.wikipedia.org/wiki/File:RGB_24bits_palette_color_test_chart.png> | Standard palette test chart |
| <http://dl.acm.org/citation.cfm?id=90823> | Heckbert — discrete vs. continuous coordinates (`d = floor(c)`, `c = d + 0.5`) |


## Color Cycling — Animating the Palette, Not the Pixels

**Source:** [Modern Vintage Gamer](https://www.youtube.com/@ModernVintageGamer) (YouTube)
**Title:** The Beauty of Color Cycling in Video Games
**Date:** 2026-09-14
**URL:** https://www.youtube.com/watch?v=k9i17JizmcU
**Duration:** 10:39
**Views:** ~154K (at capture)

### Description (from the video)

> Color Cycling is a classic technique that brought life to early video games and computer art. This episode we examine the mechanics behind Color Cycling, a method used to create animations and visual effects without using extra processing power or memory — and by looking at examples from games like a 16-bit mascot platformer and a modern retro platformer, we can see how developers maximized the limitations of their hardware. We also break down the technical side of things, specifically focusing on how Amiga bitplanes and computer color palettes functioned to produce these iconic visuals.

### The Technique

**Indexed color** stores a short index per pixel instead of an RGB triple. The index points into a palette (a colour look-up table, CLUT). Change one palette entry and every pixel using that index changes at once, with no pixel data rewritten.

**Color cycling** rotates a *range* of palette entries in sequence (entry 5 → 6 → 7 → … → 5). Because the pixels are laid out so that consecutive indices form a spatial sequence (bands of a waterfall, segments of a sphere, ripples on water), shifting the colors through the indices reads as motion. Zero extra frames, almost zero CPU, a fraction of the storage of frame animation.

**Palette swapping** is the related, discrete operation: replace some or all palette entries in one step. Same sprite data becomes player 2, a stronger enemy, a damaged variant, or a white "hit" flash. A mid-frame swap can tint everything below a waterline blue or green. 1990s fighting-game mirror matches and most 8/16-bit enemy variants are palette swaps.

#### Why the Amiga was the platform for it

- **Planar graphics.** Images are built from 1–5 bitplanes on the original chipset; the bits at one pixel position across the planes form the palette index. Common modes: 32 colors from 4,096 (12-bit). **Extra Half-Brite** adds a sixth plane giving 64 colors, the second 32 being automatically half-brightness copies of the first. AGA (A1200/A4000) raised this to 256 from 16.7M. The Amiga never got a native chunky mode.
- **The Copper co-processor** can rewrite palette registers per scanline with almost no CPU involvement, so cycling runs timed to the display, in the background.
- **Deluxe Paint** exposed the hardware directly to artists: multiple independent cycle ranges, each with its own speed and direction, previewed live with the Tab key. Water, fire and metallic shimmer "came for free" while the CPU stayed available for gameplay.

#### Canonical examples

| Example | Platform | What cycles |
| --- | --- | --- |
| Boing Ball demo | Amiga | Fixed checker pattern; rotation is a red/white palette range cycling while background and shadow entries stay fixed |
| Mark Ferrari's landscapes (backgrounds for classic point-and-click adventures; later a retro-styled adventure) | Amiga / PC (EGA/VGA) / HTML5 | Water, rain, snow, fire, time-of-day, entirely via ordered palette ranges; no animation frames exist |
| A 16-bit mascot platformer's special stage | Sega Genesis | Rolling checkerboard spheres — palette shifting, not real-time 3D |
| A licensed 16-bit cartoon platformer | Sega Genesis | Pseudo-3D cylindrical floor from cycling colors along single-pixel lines |
| Amiga strategy and trading games | Amiga | Title screen effects; water surfaces |
| A PC Engine shoot-'em-up | PC Engine | Background depth/motion via controlled palette shifts |
| A 1990s city-builder | PC (chunky) | Flowing rivers and coastlines via palette-driven animation |
| Windows 95 boot screen | PC | A simple cycle in the bottom bar indicates loading |
| A retro-styled shovel platformer (2014) | modern | Deliberate brief color-cycle flash on enemy damage, referencing 8/16-bit visual language |

#### Where it survives

Pro Motion NG (cosmigo) is one of the few modern pixel-art packages that supports genuine palette cycling out of the box. Deluxe Paint still runs under emulation. Joseph Huckaby's HTML5 "Canvas Cycle" demo (2010) reproduces Ferrari's 8-bit scenes with true cycling in the browser, and Ferrari's *Living Worlds* app ports twelve landscapes with their 24-hour time-of-day features to iOS/Android.

### Why This Matters for Color Work

- **It is a color technique, not a graphics hack.** The artist designs a *palette ramp* whose order is also a spatial order. Ferrari's skill is in building 32-entry palettes where each range is a smooth, hue-shifted ramp (dark→blue, light→yellow, as in `pixel-art palette practice`) so cycling reads as light moving over a surface instead of bands flickering. Dithering between adjacent indices lets one range serve two textures.
- **Ramp quality is what you see.** A cycling range is a closed loop through color space; if the perceptual steps are uneven, the animation stutters visually even at constant speed. The same flat-derivative test used for `sequential colormaps` applies. Ferrari's "blend" mode (interpolating between palette states) is the software fix for coarse steps.
- **Indexed color as a design constraint** is the same idea as a modern design-token system: pixels reference *roles*, and the palette maps roles to values. Swap the mapping and the whole scene retints consistently. See `Design Book` for the same structure applied to UI.
- **Generative/creative-coding use today:** store an index buffer and a small palette, then animate the palette (rotate, ease, or drive from OKLCH hue trajectories with `RampenSau`). One texture lookup per pixel — the same shape as `LUT color grading` — gives frame-independent motion for free.

### Transcript

I was messing around with my Amiga 1200 the other day, playing various scene demos and whatnot, and I stumbled across this slideshow of gorgeous hand-drawn art that was animated, otherworldly, striking, and just perfect. The attention to detail and clarity was impeccable. These pieces were created by artist Mark Ferrari, well known for his artwork in classic point-and-click adventure games. Despite his lack of computer experience, Ferrari would revolutionize the way video game backgrounds were rendered. He was very skilled at pixel dithering. But what he's best known for, and the topic of today's video, is color cycling: that is, the creation of moving animations without using any extra memory or frames.

Now, given what we know about an Amiga, it's a 7 MHz machine, although this one is a 1200 running at 14 MHz. But ultimately, how is it possible to animate a high-res image running at 640×480 with this level of animation? Well, back in the day, home computers and game consoles had limitations around memory and processing power. So developers and artists would constantly invent workarounds that would let them deliver moving images without the luxury of full-frame animations or large video files. These would come later. And one of the coolest techniques for animating still images was known as color cycling.

The idea itself is pretty straightforward. Instead of redrawing pixels, what you do is you just change the color that those pixels point to. On limited hardware like the Amiga, this was very efficient. A single static image could appear to move, shimmer, or flow, and there was almost zero CPU time and a fraction of the storage that a conventional animation would require.

The technique itself depends on indexed color, which means rather than storing a full RGB value for every pixel like a conventional frame buffer, each pixel holds a short index that refers to an entry in a color palette. Alter one palette entry and every pixel that uses that index updates at once. And when you cycle a range of these entries in sequence, the eye interprets shifting colors as movement.

The Amiga was particularly well suited for this approach because of the way its graphics system handled color. Unlike what we saw on the PC with its chunky format, the Amiga used a planar system. Images were built from multiple bitplanes, typically between one and five on the original chipset, and each combination of bits across these planes formed an index into a color palette. The most common low-resolution mode that artists could choose from was 32 colors from a palette of 4,096. There was a sixth bitplane, or an Extra Half-Brite mode, that extended to 64 colors by automatically generating a darker version of the first 32, and later machines like the Amiga 1200 raised that limit to a full 256 colors selected from more than 16 million. But the majority of Amiga games on the original chipset ran with just 16 or 32 colors. And for better or for worse, the Amiga would never see native chunky graphics, maintaining its planar format for the entire generation.

But this in turn would make color cycling on the Amiga a useful technique for both artists and developers. Because every visible pixel is just an index, changing the actual color values in the palette registers updated the entire screen instantly. The Amiga's co-processor, or Copper, made this even more powerful. It could rewrite palette entries on a per-scanline basis with almost no CPU involvement. So color changes could be timed precisely to the display and run in the background.

And one of the killer apps of the Amiga, Deluxe Paint, exposed this capability directly to artists. They could define multiple independent cycling ranges, set different speeds and directions for each, and with a simple press of the Tab key, these results could be previewed in real time. This effect came for free on the Amiga. Water could ripple, fire could flicker, and metallic surfaces could shimmer while the processor remained free for gameplay and other graphics work. The combination of a flexible indexed palette combined with Copper hardware register changes and artist-friendly software like Deluxe Paint is one of the reasons why so many memorable color cycling examples originated on the Amiga.

And perhaps one of the most popular demonstrations of continuous color cycling is the Boing Ball demo. What appears to be a three-dimensional sphere spinning across the screen is actually a fixed pattern. The rotation is produced entirely by cycling a block of red and white palette entries while a handful of background and shadow colors remain fixed.

But color cycling was not exclusive to the Amiga. The same approach also appears in various console games. For example, the special stage of a 16-bit mascot platformer on the Sega Genesis. The distinctive rolling checkerboard spheres rely on precisely the same palette-shifting method, which turns a static graphic into a convincing rotating surface on hardware that had no dedicated 3D capability — if you've convinced yourself all these years that this is a real-time technique.

Now, fellow YouTuber RobSmithDev did a very good breakdown about recreating this effect using AMOS on the Amiga: "If I re-render the ball and split each segment into eight strips, and then I give each of those eight strips a different color, then we can use a special trick to animate this. Loading this into AMOS and issuing the shift down command, you can instantly see it starts moving. This command is cycling the palette. If I stop it and change the palette to be black and red, you get this. And finally, white and red, and you get the familiar Boing Ball. I'll show you this in Deluxe Paint so you can see what's happening. First by setting the range and then hitting the Tab key to start the cycling. As you can see, nothing's actually moving. We're just changing the palette. By simply generating a strip of palette entries means that it's possible to cycle the colors. And then just by setting this palette to red and black, you can see that this effect has quickly come to life."

The color cycling technique would spread rapidly through games. An Amiga strategy game used it on its title screen and for the environmental effects throughout. A trading sim and other titles employed it for convincing water surfaces. On the Genesis, a licensed cartoon platformer contains a memorable sequence in which a pseudo-3D cylindrical floor is created by cycling colors along carefully arranged single-pixel lines. The PC Engine would also make effective use of this method. In one shoot-'em-up, some of the later background stages employ sequences that depend on controlled palette shifts to add depth and motion. Even on the PC with its chunky graphics, a 1990s city-builder employed palette-driven animation for its water to allow for rivers and coastlines to flow and reflect without the memory overhead and processing of traditional multi-frame sequences.

But we have to go back to Mark Ferrari. Across his background work for classic point-and-click adventures and later retro-styled projects, Ferrari would construct entire images with water and weather effects driven entirely by color cycling. His images contain no animation frames at all, only a precisely ordered palette. Did you even know the Windows 95 boot screen contains a simple cycle indicating that the operating system was loading?

Closely related but distinct is palette swapping. Where color cycling continuously rotates a range of colors to create ongoing motion, palette swapping replaces some or all of the palette entries in a single step. The underlying graphics data stays exactly the same; only the colors they point to will change. And this was also an extremely efficient way to create visual variety without storing extra artwork. The same sprite could become the second-player character, a stronger enemy, or a damaged version of itself by simply loading a different set of palette values. The famous mirror matches in 1990s fighting games indicate a second-player character that has its palette swapped. And on consoles, it could be used for environmental effects. A mid-frame palette swap could tint everything below a waterline to make it blue or green, or flash a character white when hit, all without altering a single pixel of the source art.

These days, of course, as hardware capacities increased, the need for techniques such as color cycling has diminished. However, there are some deliberate homages, such as a retro-styled shovel platformer whose developers trigger a brief color cycle flash when enemies take damage, a reference to the visual language of the 8- and 16-bit era. And today, very few tools still expose genuine palette cycling, but there are some websites where you can certainly tinker around with the effect and build your own color cycling techniques, which is pretty cool. Packages such as Pro Motion still remain among the few that support it out of the box. And of course, you can always use Deluxe Paint.

What remains striking is how much visual richness was extracted from such a minimal mechanism. The constraints of the time forced a particular kind of ingenuity, and the results can look absolutely incredible. But that's going to do it for today's episode. What is your favorite example of color cycling that you remember in a game or artwork that you've seen in the past? As always, thanks for watching, and we'll catch you in the next episode.

### Links

- Video: https://www.youtube.com/watch?v=k9i17JizmcU
- Channel: https://www.youtube.com/@ModernVintageGamer
- Mark Ferrari — site, Living Worlds app, adventure-game art: https://www.markferrari.com/
- Mark Ferrari — GDC 2016 talk "8 Bit & '8 Bitish' Graphics — Outside the Box" (the definitive first-person account of the technique): https://www.youtube.com/watch?v=aMcJ1Jvtef0
- Joseph Huckaby — Canvas Cycle: True 8-bit Color Cycling with HTML5 (Ferrari's scenes, live, with speed/blend controls): https://www.effectgames.com/demos/canvascycle/
- Amiga Graphics Archive — Color Cycling specials (dozens of IFF images with cycle ranges, Deluxe Paint 1989 onward, Boing Ball, Amiga game title screens): https://amiga.lychesis.net/specials/ColorCycling.html
- GameHut — a 16-bit cartoon platformer's "Impossible" 3D chase, how was it done? (cited in the video): https://www.youtube.com/watch?v=nt-AxAqlrOo
- RobSmithDev — How Bunny's "Boing Ball" Bounty was made (AMOS + Deluxe Paint cycling demo, cited in the video): https://www.youtube.com/watch?v=Mb1xrYORwuY&t=137s
- Pro Motion NG (cosmigo) — modern pixel-art editor with palette cycling: https://www.cosmigo.com/

### Related

- `Pixel Art Color Palettes` — hue-shifted ramps, the palettes that cycle well
- `Pixel Parmesan — Color Theory for Pixel Artists`
- `Kensler — Palette Generation, Mapping & Dithering` — building and mapping small palettes
- `glsl-lut — LUT Color Grading` — the same index→palette lookup on the GPU
- `Viridis — flat perceptual derivative`
- `Acerola — Your Colors Suck` — palette swapping in a modern pipeline
