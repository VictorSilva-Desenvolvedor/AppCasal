# Generation commands

All paths are examples: `uploads/` is where the user's files are, `output/` your working folder.


### Generate Favicons and App Icons from Logo

When user has a logo image:

```bash
python scripts/generate_favicons.py <source_image> <output_dir> [icon_type]
```

Arguments:
- `source_image`: Path to the logo/image file
- `output_dir`: Where to save generated icons
- `icon_type`: Optional - 'favicon', 'app', or 'all' (default: 'all')

Example:
```bash
python scripts/generate_favicons.py uploads/logo.png output all
```

Generates:
- `favicon-16x16.png`, `favicon-32x32.png`, `favicon-96x96.png`
- `favicon.ico` (multi-resolution)
- `apple-touch-icon.png` (180x180)
- `android-chrome-192x192.png`, `android-chrome-512x512.png`

### Generate Favicons and App Icons from Emoji

**NEW FEATURE**: Create favicons from emoji characters with smart suggestions!

#### Step 1: Get Emoji Suggestions

When user wants emoji-based icons, first get suggestions:

```bash
python scripts/generate_favicons.py --suggest "coffee shop" output all
```

This returns 4 emoji suggestions based on the description:
```
1. ☕  Coffee               - coffee, cafe, beverage
2. 🌐  Globe                - web, website, global
3. 🏪  Store                - shop, store, retail
4. 🛒  Cart                 - shopping, cart, ecommerce
```

#### Step 2: Generate Icons from Selected Emoji

```bash
python scripts/generate_favicons.py --emoji "☕" <output_dir> [icon_type] [--emoji-bg COLOR]
```

Arguments:
- `--emoji`: Emoji character to use
- `output_dir`: Where to save generated icons
- `icon_type`: Optional - 'favicon', 'app', or 'all' (default: 'all')
- `--emoji-bg`: Optional background color (default: transparent for favicons, white for app icons)

Examples:
```bash
# Basic emoji favicon (transparent background)
python scripts/generate_favicons.py --emoji "🚀" output favicon

# Emoji with custom background for app icons
python scripts/generate_favicons.py --emoji "☕" --emoji-bg "#F5DEB3" output all

# Complete set with white background
python scripts/generate_favicons.py --emoji "💻" --emoji-bg "white" output all
```

Generates same files as logo-based generation:
- All standard favicon sizes (16x16, 32x32, 96x96)
- favicon.ico
- App icon sizes (180x180, 192x192, 512x512)

**Note**: Requires `pilmoji` library: `pip install pilmoji`

### Generate Social Media Meta Images from Logo

When user has a logo and needs Open Graph images:

```bash
python scripts/generate_og_images.py <output_dir> --image <source_image>
```

Example:
```bash
python scripts/generate_og_images.py output --image uploads/logo.png
```

Generates:
- `og-image.png` (1200x630 - Facebook, WhatsApp, LinkedIn)
- `twitter-image.png` (1200x675 - Twitter)
- `og-square.png` (1200x1200 - Square variant)

### Generate Social Media Meta Images from Text

When user provides a text slogan or tagline:

```bash
python scripts/generate_og_images.py <output_dir> --text "Your text here" [options]
```

Options:
- `--logo <path>`: Include a logo with the text
- `--bg-color <color>`: Background color (hex or name, default: '#4F46E5')
- `--text-color <color>`: Text color (default: 'white')

Example:
```bash
python scripts/generate_og_images.py output \
  --text "Transform Your Business with AI" \
  --logo uploads/logo.png \
  --bg-color "#4F46E5"
```

### Generate Everything

For users who want the complete package:

```bash
# Generate favicons and icons
python scripts/generate_favicons.py uploads/logo.png output all

# Generate social media images
python scripts/generate_og_images.py output --image uploads/logo.png
```

Or for text-based:
```bash
# Generate favicons from logo
python scripts/generate_favicons.py uploads/logo.png output all

# Generate social media images with text + logo
python scripts/generate_og_images.py output \
  --text "Your Tagline Here" \
  --logo uploads/logo.png
```

