# Making graphics look good

Read in step 4. Verbatim from the source ("a good Slack GIF" generalized to "a good GIF").


Graphics should look polished and creative, not basic. Here's how:

**Use thicker lines** - Always set `width=2` or higher for outlines and lines. Thin lines (width=1) look choppy and amateurish.

**Add visual depth**:
- Use gradients for backgrounds (`create_gradient_background`)
- Layer multiple shapes for complexity (e.g., a star with a smaller star inside)

**Make shapes more interesting**:
- Don't just draw a plain circle - add highlights, rings, or patterns
- Stars can have glows (draw larger, semi-transparent versions behind)
- Combine multiple shapes (stars + sparkles, circles + rings)

**Pay attention to colors**:
- Use vibrant, complementary colors
- Add contrast (dark outlines on light shapes, light outlines on dark shapes)
- Consider the overall composition

**For complex shapes** (hearts, snowflakes, etc.):
- Use combinations of polygons and ellipses
- Calculate points carefully for symmetry
- Add details (a heart can have a highlight curve, snowflakes have intricate branches)

Be creative and detailed! A good GIF should look polished, not like placeholder graphics.

## Before you save

- [ ] Every outline/line has `width` ≥ 2.
- [ ] Background has depth (gradient or layered shapes), not flat default white.
- [ ] Main shape has at least one detail (highlight, ring, glow, pattern).
- [ ] Outline contrasts with fill; palette is complementary.
- [ ] Readable at the real display size (128 px emoji is tiny — check at 1×).
