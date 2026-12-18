# Best practices and validation


### Image Requirements
- **Logos**: Should be square or nearly square for best results
- **High resolution**: Provide largest available version (scripts will downscale)
- **Transparent backgrounds**: PNG with transparency works best for favicons
- **Solid backgrounds**: Recommended for app icons and social images

### Text Content
- **Text length affects font size automatically**:
  - Short text (≤20 chars): 144px font - Large and impactful
  - Medium text (21-40 chars): 120px font - Standard readable size
  - Long text (41-60 chars): 102px font - Reduced for fit
  - Very long text (>60 chars): 84px font - Minimal size
- Keep text concise for maximum impact
- Use 2-3 lines of text maximum for social images
- Avoid special characters that may not render well

### Color Choices
- Ensure sufficient contrast (4.5:1 minimum for readability)
- Use brand colors consistently
- Consider both light and dark mode contexts

## Validation and Quality Checks

Both `generate_og_images.py` and `generate_favicons.py` support automated validation with the `--validate` flag.

### When to Use Validation

**Always recommend validation** when:
- User is generating for production/deployment
- User asks about file sizes or quality
- User mentions platform requirements (Facebook, Twitter, etc.)
- User is new to web assets and may not know requirements

**Validation is optional** for:
- Quick prototypes or testing
- Users who explicitly decline
- When time is a concern

### What Gets Validated

#### For Social Media Images (OG Images)

**File Size Validation**:
- Facebook/LinkedIn/WhatsApp: Must be <8MB
- Twitter: Must be <5MB
- Warning if within 80% of limit

**Dimension Validation**:
- Checks against platform-specific recommended sizes:
  - Facebook/LinkedIn: 1200x630 (1.91:1 ratio)
  - Twitter: 1200x675 (16:9 ratio)
  - Square: 1200x1200 (1:1 ratio)
- Warns if aspect ratio is >10% off target
- Errors if below minimum dimensions

**Format Validation**:
- Facebook/LinkedIn: PNG, JPG, JPEG
- Twitter: PNG, JPG, JPEG, WebP
- Errors if unsupported format

**Accessibility (Contrast Ratio)**:
- Only for text-based images
- Calculates WCAG 2.0 contrast ratio
- Reports compliance level:
  - WCAG AAA: 7.0:1 (normal text) or 4.5:1 (large text)
  - WCAG AA: 4.5:1 (normal text) or 3.0:1 (large text)
  - Fails if below AA minimum

#### For Favicons and App Icons

**File Size Validation**:
- Favicons: Warns if >100KB (recommended for fast loading)
- App icons: Warns if >500KB (recommended for mobile)
- No hard limits, but warnings help optimize performance

**Dimension Validation**:
- Verifies each icon matches expected size (16x16, 32x32, etc.)
- Ensures square aspect ratio

**Format Validation**:
- Checks all files are PNG (or ICO for favicon.ico)

### How to Use Validation

**In generate_og_images.py**:
```bash
python scripts/generate_og_images.py output/ --text "My Site" --validate
```

**In generate_favicons.py**:
```bash
python scripts/generate_favicons.py logo.png output/ all --validate
```

**Output Format**:
- ✓ Success (green): All checks passed
- ⚠ Warning (yellow): Issues to consider but not critical
- ❌ Error (red): Must be fixed before deployment

### Example Validation Output

```
======================================================================
Running validation checks...
======================================================================

og-image.png:

Facebook Validation:
======================================================================
  ✓ File size 0.3MB is within Facebook limits
  ✓ Dimensions 1200x630 match Facebook recommended size
  ✓ Format PNG is supported by Facebook

LinkedIn Validation:
======================================================================
  ✓ File size 0.3MB is within LinkedIn limits
  ✓ Dimensions 1200x630 match LinkedIn recommended size
  ✓ Format PNG is supported by LinkedIn

======================================================================
Accessibility Checks:
======================================================================
  ✓ Contrast ratio 8.6:1 meets WCAG AAA standards (4.5:1 required)

======================================================================
Summary: 9/9 checks passed
✓ All validations passed!
```

### Integrating Validation into Workflows

**After generating assets**, if validation was NOT run:
1. Show the tip message: "💡 Tip: Use --validate to check file sizes, dimensions, and accessibility"
2. Optionally ask: "Would you like me to run validation on these files now?"

**If validation was run and issues found**:
1. Explain any errors or warnings
2. Offer to fix issues (e.g., resize, recompress, adjust colors)
3. Re-run generation with fixes if user agrees

**If validation passes**:
1. Confirm: "✅ All validation checks passed!"
2. Proceed with code integration and testing links

