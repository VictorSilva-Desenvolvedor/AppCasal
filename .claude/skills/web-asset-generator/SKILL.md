---
name: web-asset-generator
description: Generates web assets from a logo, an emoji or a text slogan — favicons (16/32/96 px + multi-size favicon.ico), PWA/app icons (180 apple-touch, 192/512 android-chrome) and Open Graph / social share images (1200×630 Facebook/LinkedIn/WhatsApp, 1200×675 Twitter/X, 1200×1200 square) — with validation of size, dimensions, format and text contrast, the matching HTML meta tags, and optional insertion into the project's framework (Next.js, Astro, SvelteKit, Nuxt, Gatsby, plain HTML). Use when asked for a "favicon", "app icon", "PWA icons", "apple-touch-icon", "Open Graph image", "og:image", "social sharing image", "Twitter card image", "meta tags for sharing", or "icons from my logo".
---

# web-asset-generator — icons and share images, with tags

Two scripts do the work; the skill decides what to generate, delivers the HTML and
offers to wire it in.

## Workflow

1. **Clarify** what's missing, with a multiple-choice question tool if available
   (`AskUserQuestion`), else one numbered message. Read `reference/question-patterns.md`
   for the 8 patterns: asset type, source (logo / emoji / text / logo + text),
   platforms (multi-select), colors, icon type, emoji selection (+ background), code
   integration, testing — and for the common requests ("favicon for my site", "social
   sharing images", "everything", logo + tagline layouts). *Done when:* asset type,
   source and (for social) platforms are known.
2. **Check dependencies:** `python <skill>/scripts/check_dependencies.py`. Required:
   Python 3.8+ and Pillow (`pip install Pillow`). Emoji features: `pip install pilmoji
   'emoji<2.0.0'` (emoji 2.x breaks pilmoji). How each generator works:
   `reference/implementation.md`.
3. **Generate** (exact commands and options in `reference/commands.md`):
   - Logo → icons: `python scripts/generate_favicons.py logo.png output/ all` (`favicon`
     | `app` | `all`).
   - Emoji → icons: `--suggest "coffee shop"` (4 suggestions), then
     `--emoji "☕" [--emoji-bg white]`.
   - Social images: `python scripts/generate_og_images.py output/ --image logo.png`, or
     `--text "Your tagline" [--logo logo.png] [--bg-color "#4F46E5"] [--text-color white]`.
   - Add `--validate` for anything going to production.
4. **Validate** — read `reference/validation.md` (limits per platform, contrast
   levels, best practices for logos, text length → font size, colors). Errors must be
   fixed; warnings explained. *Done when:* the run prints all checks passed, or every
   warning is accepted by the user.
5. **Deliver** — read `reference/delivery.md`: copy the files to the deliverables
   folder, show the generated `<link>`/`<meta>` tags, offer integration (auto-detect
   framework → confirm file → show diff → edit only after confirmation; or the file
   the user names; or manual instructions), offer testing links, and give the final
   reminders (files in `public/`, absolute HTTPS URLs, real `og:title/description/url`,
   descriptive alt text, test after deploy).

Platform specifications (sizes, ratios, limits, manifest): `reference/specifications.md`.
Scripts' tests: `python -m unittest discover -s <skill>/scripts`.

## Red flags

- Relative or `localhost` URLs in `og:image` — crawlers need absolute HTTPS.
- Editing the user's layout file without showing the diff and getting a yes.
- Text images with contrast under 4.5:1.
- Using a wide wordmark as the favicon source (unreadable at 16 px) — use the square mark.
- Shipping without `--validate`.
