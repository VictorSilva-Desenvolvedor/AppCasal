---
name: design-tokens
description: Build and keep a design system's tokens in sync. Extracts colors, typography, spacing, radii, shadows and breakpoints from an existing codebase into design-tokens.json with DESIGN.md rationale and a self-contained HTML preview; generates CSS custom properties, a Tailwind theme preset, typed JS constants (tokens.js + tokens.d.ts) and a Figma Variables REST body from one palette + typography file; audits a UI for visual consistency across 10 scored dimensions and flags AI-slop patterns. Use when starting a design system, creating or regenerating design tokens, CSS variables, a Tailwind config, TypeScript color constants or Figma variables after brand colors or fonts change, auditing visual consistency before a redesign, when the UI looks "off", or reviewing a PR that touches styling.
license: MIT (see LICENSE-EthanY33-atelier.txt and LICENSE-affaan-m-ECC.txt)
---

# Design tokens

One source of truth for colors and fonts (plus the rest of the scale), emitted to every place that needs them, and an audit that tells you where the code drifts from it.

## When to use this skill and when another

| Situation | Skill |
|---|---|
| Tokens: extract, define, regenerate, sync to CSS/Tailwind/TS/Figma; visual-consistency audit | **design-tokens** (this) |
| Choose an aesthetic direction or build a new interface | `frontend-design`, `ui-craft` or `impeccable` |
| A ready-made theme applied to an artifact | `theme-factory` |
| Brand rules and voice for a company | `brand-guidelines` |
| Contrast, focus and WCAG compliance in depth | `accessibility-audit` |
| Review of finished UI quality | `design-review` or `ui-reviewer` |

## Choose the mode

| Mode | Input | Output | Read |
|---|---|---|---|
| **Extract** | a codebase (and optional references) | `DESIGN.md`, `design-tokens.json`, `design-preview.html` | `reference/system-workflows.md` § Extract |
| **Emit** | the token source JSON | `tokens.css`, `tailwind.config.js`, `tokens.js`, `tokens.d.ts`, `figma-variables.json` | `reference/token-emitter.md` |
| **Audit** | a URL + pages, a PR diff or `src/` | 10 scores with `file:line` fixes | `reference/system-workflows.md` § Audit |
| **Slop check** | same as audit | list of generic patterns with alternatives | `reference/system-workflows.md` § Slop check |

A new system usually runs Extract → Emit → Audit. A brand change runs Emit only.

## Flow

### 1. Find or create the token source

Look for an existing source (`design-tokens.json`, `.atelier/brand.json`, a `tokens/` folder, Tailwind `theme`). If none, run Extract. The emitter needs `palette` (name → hex) and `typography` (`body` required, `display` and `mono` optional); see `reference/token-emitter.md` § The token source.

Done when: one file is the declared source and every other token file is generated from it.

### 2. Emit

```bash
node scripts/sync-tokens.mjs --brand design-tokens.json --out src/styles/tokens
```

Pick targets with `--targets css,tailwind,dts,figma`. Generated files carry a "Do not edit by hand" header; change the source and re-run instead. Exit 0 = written, 2 = usage error or invalid source (nothing written, the message names the JSON path).

No Node? Write `tokens.css` by hand from the source with the same naming (`--color-<key>`, `--font-<slot>`) and quote family names; keep the source as the only place values are edited.

Done when: the generated files exist, the app imports them (CSS `@import`, Tailwind `presets: [tokens]` or v4 `@config`, TS `import { colors }`), and a grep for literal hex values outside the token files shows only justified exceptions.

### 3. Push to Figma (optional)

Post `figma-variables.json` once to a Figma file with the Variables REST API (Enterprise full members, `file_variables:write` scope; every post creates, so posting twice duplicates). Command in `reference/token-emitter.md` § Notes.

Done when: the `palette` and `typography` collections appear in the file once.

### 4. Audit and fix drift

Run the 10-dimension audit and the slop check. Fix the three lowest dimensions first by replacing literals with tokens; re-run the audit.

Done when: each dimension has a score with examples and `file:line` fixes, and the re-run shows the change.

## Anti-patterns and red flags

| Red flag | Why it is wrong | Do instead |
|---|---|---|
| Editing `tokens.css` or `tailwind.config.js` by hand | Next run overwrites it; source and output diverge | Edit the source, re-run |
| Two sources of truth (Tailwind theme and a JSON) | They drift | One source, the other generated |
| A token per used value (`gray-347`) | Inventory, not a system | Cluster and use a scale |
| Naming tokens by value (`blue-button`) for semantic use | Breaks on rebrand | Semantic names (`accent`, `danger`) mapped to palette |
| Posting the Figma body twice | Duplicated collections | Post once into a clean file |
| Font stacks without a generic family | Fallback is the browser default | End stacks with `serif`, `sans-serif` or `monospace` |
| Scoring the audit without `file:line` | Not actionable | Every finding has a location and fix |
| Copying a competitor's palette | Brand confusion | Take principles, not values |

## Verification

- `node --test scripts/test_sync_tokens.mjs` passes (12 tests, no install).
- Re-running the emitter on an unchanged source produces byte-identical files (`git diff --exit-code` on the output folder).
- The app has no literal colors or font stacks outside the generated files, except ones listed in `DESIGN.md` with a reason.
