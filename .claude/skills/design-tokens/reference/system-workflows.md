# Design system workflows: extract, audit, slop check

Read this when you build a design system from an existing codebase, audit a UI for visual consistency, or check it for generic AI-generated patterns.

## Extract: generate a design system from the codebase

1. **Scan** the styling sources for existing patterns: CSS/SCSS, Tailwind config and class usage, CSS-in-JS (styled-components, Emotion), inline styles, design files if given.
   - Quick inventory commands (ripgrep works the same on Windows, macOS, Linux):
     ```bash
     rg -o --no-filename '#[0-9a-fA-F]{3,8}\b' src | sort | uniq -c | sort -rn      # hex colors by frequency
     rg -o --no-filename 'font-family:[^;]+' src | sort | uniq -c | sort -rn
     rg -o --no-filename '(margin|padding|gap)[^:]*:\s*[^;]+' src | sort | uniq -c | sort -rn
     rg -o --no-filename '(border-radius|box-shadow|z-index):\s*[^;]+' src | sort | uniq -c | sort -rn
     rg -o --no-filename '@media[^{]+' src | sort | uniq -c
     ```
   Done when: each category has a frequency list.
2. **Extract**: colors, typography (families, sizes, weights, line heights), spacing, border-radius, shadows, breakpoints (and z-index, motion durations when present). Cluster near-duplicates (`#333` vs `#343434`) and note which file uses the outlier.
3. **Research references** (optional): look at 3 comparable products for inspiration, with a browser tool or MCP if available, otherwise from screenshots the user provides. Record what you take from each and why; never copy a brand.
4. **Propose a token set**: `design-tokens.json` plus CSS custom properties. Put colors and fonts in the `palette` / `typography` shape (`reference/token-emitter.md`) so `sync-tokens.mjs` emits CSS, Tailwind, typed JS and Figma from it; add `spacing`, `radius`, `shadow`, `breakpoints`, `motion` sections alongside (the emitter ignores them; write those custom properties by hand or extend the emitter). Use a scale, not a list: spacing on 4/8 px, type on a ratio.
5. **Write `DESIGN.md`** with the rationale for each decision: what was kept, merged or dropped from the inventory, and the migration map (old value → token).
6. **Create `design-preview.html`**: one self-contained page (no dependencies) showing swatches with contrast ratios against the background, the type scale, spacing scale, radii, shadows and sample components in light and dark.

Output: `DESIGN.md` + `design-tokens.json` + `design-preview.html` (+ generated token files).

Done when: every value in the inventory maps to a token or is listed as dropped, and the preview opens offline.

## Audit: score visual consistency (10 dimensions, 0–10 each)

1. **Color consistency**: is the palette used, or random hex values? (count literals not in the tokens)
2. **Typography hierarchy**: clear h1 > h2 > h3 > body > caption?
3. **Spacing rhythm**: consistent scale (4px/8px/16px) or arbitrary values?
4. **Component consistency**: do similar elements look similar (buttons, cards, inputs)?
5. **Responsive behavior**: fluid, or broken at breakpoints?
6. **Dark mode**: complete or half-done?
7. **Animation**: purposeful or gratuitous?
8. **Accessibility**: contrast ratios, focus states, touch targets (for a full audit use the `accessibility-audit` skill).
9. **Information density**: cluttered or clean?
10. **Polish**: hover states, transitions, loading states, empty states.

Each dimension gets a score, specific examples and a fix with exact `file:line`. Scoring anchor: 10 = no exceptions found; 7 = a few local exceptions; 4 = no shared system for this dimension; 0 = actively contradictory. Report the total /100 and the three lowest dimensions first.

Typical scopes: one URL and a list of pages (for example `/`, `/pricing`, `/docs`), a PR diff that touches styling, or the whole `src/`.

## Slop check: generic AI-generated design patterns

Flag each occurrence with `file:line` and a concrete alternative:

- Gratuitous gradients on everything.
- Purple-to-blue defaults.
- Glassmorphism cards with no purpose.
- Rounded corners on things that should not be rounded.
- Excessive animations on scroll.
- Generic hero with centered text over a stock gradient.
- Sans-serif font stack with no personality.

For a deeper catalog of anti-patterns and a detector, use the `impeccable` skill; for an aesthetic direction to replace them, `frontend-design`.

## Invocation examples

The upstream exposed these as slash commands; in any tool, say the same thing in words:

```
design-tokens generate --style minimal --palette earth-tones
design-tokens audit --url http://localhost:3000 --pages / /pricing /docs
design-tokens slop-check
```
