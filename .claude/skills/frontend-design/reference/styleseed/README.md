# StyleSeed mode

StyleSeed is a design method that keeps a project's design choices across screens,
sessions and teammates: a **design lock** (`STYLESEED.md` or a `.styleseed/` registry), a
**compiled rule bundle** per artifact, a **0–100 scored code gate**, a **rendered pixel
gate**, and 22 task workflows. Read this file when the project already uses StyleSeed or
the person wants a persisted, gated design system rather than a one-off screen.

## Install the engine (upstream program)

The executable part (context compiler, palette generator, checker, evidence gate, Studio
runner, updater — ~10k lines of Node scripts plus the rules catalog and handbook
`engine/*.md`) is an external program. It is **not** copied here; install it from the
source and let the workflows call it:

```bash
# project-local copy for Claude Code and Codex (Node 18+, macOS / Linux / Windows)
npx -y skills add bitjaru/styleseed -a codex claude-code -y --copy
# one agent only:   -a claude-code   |   -a codex
# Claude plugin:    claude plugin install styleseed@styleseed
```

Source: <https://github.com/bitjaru/styleseed> (MIT). Without an install you can read the
portable guidance at `https://styleseed-demo.vercel.app/llms.txt`, but no local check runs.

Path conventions inside the workflow files:

- `<installed-ss-resolve>`, `<installed-ss-score>`, `<skill-dir>` … = the installed
  upstream `styleseed` skill directory (`…/styleseed/workflows/ss-<name>/`). Resolve it from
  where the installer put it; never assume `.agents/skills` or `.claude/skills`, and never
  download a missing sibling on your own.
- "the `build` workflow" = [workflows/build.md](workflows/build.md) here (upstream:
  `/ss-build`, `$ss-build`, `/styleseed build`). Old `/ss-*` names in a project's own docs
  mean the same workflow.
- Upstream handbook files cited by name (`RULESETS.md`, `ADAPTERS.md`, `BRAND-RECIPES.md`,
  `PALETTE-RECIPES.md`, `PRESETS.md`, `DESIGN-LANGUAGE.md`, `VISUAL-CRAFT.md`,
  `UX-WRITING.md`, `PRODUCT-PRINCIPLES.md`, `REFERENCE-COMPILER.md`, `STUDIO-PIPELINE.md`,
  `engine/motion/*`, `engine/rules/catalog.json`) live in the installed engine.

## Registry-first artifact boundary

When `.styleseed/project.json` and `.styleseed/artifacts/index.json` exist, resolve the
requested artifact first, then read only `.styleseed/bundles/<artifact-id>.md` and
`.styleseed/manifests/<artifact-id>.json`. A partial or invalid registry is an **error** —
never fall back to the global legacy bundle, create `STYLESEED.md` or restart setup. Legacy
projects may use `.styleseed/effective-rules.md` only when no registry exists.

Before the first workflow in a project/task session, run the
[update preflight](refs/update-preflight.md) (read-only).

## Working contract

- Preserve approved project design choices. Support expert judgment; a score is not human
  acceptance.
- Resolve the current artifact first. With several plausible artifacts, ask **one** bounded
  clarification question.
- Never fan out to run every workflow. Choose **exactly one** first workflow; it may call the
  gates it requires (score, verify).
- Honor the authorized scope. Audit, score, verify and status requests **do not authorize
  edits**. The `allowed-tools` line atop each workflow records its intended boundary (it is
  documentation, not host registration).
- Learning is optional and separate: only for an explicit capture request use
  [learning](../learning/learn.md); if its upstream CLI is absent, report the dependency and
  never auto-install it.
- Bounded loops everywhere: at most three correction passes per gate, counting delegated
  passes; switching workflows does not reset the budget.

## Choose exactly one first workflow

| Request | Read |
|---|---|
| Build or redesign a screen, page or component | [build](workflows/build.md) |
| First setup or missing design lock | [setup](workflows/setup.md) |
| Explore creative directions; direction not yet selected | [studio](workflows/studio.md) |
| Use a screenshot, URL, Figma export or existing UI as a reference | [reference](workflows/reference.md) |
| What is wrong with this screen; UX critique | [audit](workflows/audit.md) |
| Review implementation against project design rules | [review](workflows/review.md) |
| Score implementation or run code/evidence gates | [score](workflows/score.md) |
| Inspect rendered output, screenshot or spacing in pixels | [verify](workflows/verify.md) |
| Change spacing/density or another single design axis | [dial](workflows/dial.md) |
| Apply an aesthetic profile | [restyle](workflows/restyle.md) |
| Brand color, semantic palette or design tokens | [tokens](workflows/tokens.md) |
| Named animation or motion treatment | [motion](workflows/motion.md) |
| Specifically scaffold a page | [page](workflows/page.md) |
| Specifically generate a reusable component | [component](workflows/component.md) |
| Compose existing primitives into a UI pattern | [pattern](workflows/pattern.md) |
| Accessibility audit and requested fixes | [a11y](workflows/a11y.md) |
| Quick design lint | [lint](workflows/lint.md) |
| Navigation and user flows | [flow](workflows/flow.md) |
| UX microcopy | [copy](workflows/copy.md) |
| Loading, empty, success or error states | [feedback](workflows/feedback.md) |
| Update installation or consolidate old skill entries | [update](workflows/update.md) |
| Compile rules, inspect local install / bundle / evidence health | [resolve](workflows/resolve.md) |

For status-only requests use resolve's read-only `styleseed-doctor.mjs`; do not update,
recompile or visually inspect instead. For vague requests infer the first step from project
state and the goal; ask only when an unresolved choice materially changes the work.

## Without the engine (manual use)

These workflows carry their value as checklists even when nothing is installed — skip the
`node …` commands, say which gate is therefore manual, and never label a manual check as
the deterministic one:

| Workflow | Manual use |
|---|---|
| [score](workflows/score.md) | the 8-category, 100-point rubric with deductions and the letter bands |
| [verify](workflows/verify.md) | render recipes and the 10-item pixel checklist; states and sequence variants |
| [audit](workflows/audit.md) | Nielsen's 10 heuristics + mobile + dark-pattern checks |
| [review](workflows/review.md), [a11y](workflows/a11y.md), [lint](workflows/lint.md) | code checklists and `grep` hints (Tailwind/React conventions apply only if the project uses them) |
| [dial](workflows/dial.md), [restyle](workflows/restyle.md) | axis ramps and guardrail tables |
| [motion](workflows/motion.md) | vibe → seed table, use-case → motion map, keyword library, reduced-motion wiring |
| [copy](workflows/copy.md), [feedback](workflows/feedback.md), [flow](workflows/flow.md) | patterns and the four-state implementation |
| [refs/applied-checks.md](refs/applied-checks.md) | contrast/typography checks in real use; observe-before-reconciling procedure |

## Supporting references

- [refs/update-preflight.md](refs/update-preflight.md) — once-per-session revision check.
- [refs/spacing.md](refs/spacing.md) — six spatial roles, persistence, inspection.
- [refs/tokens.md](refs/tokens.md) — import an existing DTCG / Tokens Studio / Figma
  Variables file as the canon.
- [refs/migration.md](refs/migration.md) — reviewed legacy-lock → registry migration.
- [refs/applied-checks.md](refs/applied-checks.md), [refs/functional-checks.md](refs/functional-checks.md).
- [refs/artifact-contract.md](refs/artifact-contract.md), [refs/provider-adapters.md](refs/provider-adapters.md) — Studio run files and media providers.
- `refs/*.schema.json`, `refs/upgrade-notice.json` — JSON contracts the engine validates.
