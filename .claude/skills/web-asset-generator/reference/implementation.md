# How the generators work

> From the skill's `CLAUDE.md` (alonw0/web-asset-generator@c6d56dc, "Implementation
> Architecture" and "Dependencies"). Read this when a result looks wrong, or before
> changing a script.

## Dependencies

- Python 3.8+ and Pillow.
- Fonts: the OG text generator tries DejaVu (Linux), Arial (macOS), Arial/Segoe UI
  (Windows), then Pillow's default font (`scripts/generate_og_images.py`, `_load_font`).
- **pilmoji** (emoji rendering, optional): `pip install pilmoji`.
- **emoji** (emoji suggestions, optional): `pip install 'emoji<2.0.0'` — it **must** be below
  2.0.0, or pilmoji breaks. `scripts/check_dependencies.py` reports an incompatible version.

## generate_favicons.py

- **Image mode:** converts the source to RGBA (keeps transparency), LANCZOS resampling.
- **Emoji mode:** renders the emoji with pilmoji and scales it to each icon size.
- Outputs `favicon.ico` (multi-resolution) plus PNGs at 16, 32, 96, 180, 192 and 512 px,
  and prints the HTML `<link>` tags.
- Background with an emoji: transparent for favicons, solid (white by default) for app icons.

## emoji_utils.py

- `suggest_emojis(description, count=4)`: 4 suggestions by keyword match.
- `generate_emoji_icon(emoji, size, bg_color)`: renders the emoji to a PIL image.
- Database: 60+ curated emojis with keywords in 10 categories (tech, business, food,
  health…); scoring = keyword match with category diversity.

## generate_og_images.py

- Two modes: text-based (draws the image) or image-based (resizes an existing one).
- Outputs `og-image.png` (1200×630), `twitter-image.png` (1200×675), `og-square.png` (1200×1200).
- Text: font size by length (short 144 px, medium 120, long 102, very long 84), wrapped at
  85 % of the width; a logo sits 15 % from the top, at most 20 % of the height.
- Image resizing: `cover` with center crop, LANCZOS.
- `--validate`: file size, dimensions, format and contrast checks (`reference/validation.md`).
- Prints the Open Graph and Twitter `<meta>` tags.

## lib/validators.py

- Platform specs for Facebook, Twitter, LinkedIn and WhatsApp.
- `validate_file_size()` (8 MB Facebook, 5 MB Twitter), `validate_dimensions()` (sizes and
  aspect ratios), `validate_format()` (PNG, JPG, JPEG, WebP).
- `calculate_contrast_ratio()` (WCAG 2.0 relative luminance) and `validate_contrast()`
  (AA 4.5:1, AAA 7.0:1).
- `ValidationResult`: `passed`, `message`, `level` (success / warning / error).

## Developing the skill (from CLAUDE.md "Skill Development Notes")

- Keep the description triggering on the real requests ("create a favicon", "make social
  sharing images", "generate Open Graph images") and the SKILL.md body under 500 lines.
- `name` must match the folder name (kebab-case).
- Test: run each script on a sample logo and a sample text, then
  `python -m unittest discover -s scripts`.
- Regenerating example images (from `docs/examples/README.md`):
  `python scripts/generate_favicons.py --emoji "🚀" --emoji-bg "#4F46E5" out/ favicon` and
  `python scripts/generate_og_images.py out/ --text "Welcome to My Site" --bg-color "#4F46E5"`.
