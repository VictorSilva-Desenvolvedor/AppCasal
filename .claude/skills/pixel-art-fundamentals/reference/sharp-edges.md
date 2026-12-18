# Sharp edges (failure modes)

Read when diagnosing a problem or explaining a risk. Each entry has id, severity, symptoms, detection pattern, cause and solution.

## Part 1 — Pixel art


### Rotating Pixel Art Destroys the Grid

#### **Id**
rotation-breaks-pixels
#### **Severity**
CRITICAL
#### **Description**
Any non-90-degree rotation interpolates pixels and breaks the art
#### **Symptoms**
  - Blurry rotated sprites
  - Some pixels larger than others
  - "Staircase" patterns become irregular
  - Art loses its crisp pixel quality
#### **Detection Pattern**
rotate|rotation|angle|transform|spin
#### **Why It Happens**
  Pixel art depends on the grid. When you rotate by 45 degrees (or any
  non-90 multiple), the computer must interpolate where pixels land.
  Since pixels are square and the grid is fixed, interpolation creates
  sub-pixel values that get anti-aliased or rounded incorrectly.
  
#### **Solution**
  APPROACHES TO ROTATION IN PIXEL ART:
  
  **Option 1: Pre-render rotation frames (best)**
  ```yaml
  # Create separate sprites for each angle
  angles:
    - 0    # Forward
    - 45   # Forward-right (manually drawn)
    - 90   # Right
    - 135  # Back-right (manually drawn)
    - 180  # Back
    - 225  # Back-left (manually drawn)
    - 270  # Left
    - 315  # Forward-left (manually drawn)
  
  # Each angle is a separate, hand-crafted sprite
  # Maintains pixel integrity at every angle
  ```
  
  **Option 2: 90-degree rotations only**
  ```javascript
  // Only rotate in 90-degree increments
  function safeRotate(sprite, degrees) {
    const safe = Math.round(degrees / 90) * 90;
    sprite.rotation = safe * (Math.PI / 180);
  }
  
  // 90-degree rotation just swaps axes - no interpolation
  ```
  
  **Option 3: Accept the blur for specific cases**
  ```yaml
  when_rotation_blur_is_acceptable:
    - Fast-spinning particles
    - Tiny projectiles (3x3 or smaller)
    - Background decorations
    - Items not critical to gameplay readability
    - When upscaled 4x+ (blur becomes less noticeable)
  
  never_accept_blur_on:
    - Main character
    - Enemies
    - Important UI elements
    - Any sprite the player needs to read
  ```
  
  **Option 4: Rotozoom technique**
  ```yaml
  # Work at 2x resolution, rotate, then downscale
  # Result is less blurry but still not perfect
  
  steps:
    1. Create sprite at 2x target resolution
    2. Rotate at 2x
    3. Downscale to 1x with nearest-neighbor
    4. Touch up any obvious artifacts manually
  ```
  

### Mixed Pixel Resolutions Destroy Cohesion

#### **Id**
mixed-resolution-disaster
#### **Severity**
CRITICAL
#### **Description**
Combining assets at different pixel densities breaks the illusion
#### **Symptoms**
  - Some objects look "zoomed in" compared to others
  - Art style feels inconsistent
  - Game looks like an "asset flip"
  - Players can't trust visual hierarchy
#### **Detection Pattern**
resolution|scale|upscale|downscale|size|import
#### **Why It Happens**
  If your character is 32x32 (1 pixel = 1 unit) but your background tiles
  were made at 16x16 and stretched 2x, pixels are now different sizes.
  The eye immediately notices this inconsistency.
  
#### **Solution**
  RESOLUTION DISCIPLINE:
  
  **Rule 1: Choose once, use everywhere**
  ```yaml
  project_resolution:
    base_unit: 1px
    character_size: 32x32
    tile_size: 16x16  # Must be same pixel density!
    UI_pixel_size: 1px  # Same as everything else
  
  # If tiles are 16x16, characters CAN be 32x32
  # But both use the SAME pixel size
  ```
  
  **Rule 2: Never upscale pixel art**
  ```javascript
  // WRONG - upscaling 16x16 to 32x32
  // Creates 2x2 pixel blocks
  sprite = sprite.resize(2x);
  
  // RIGHT - create at final resolution
  // If you need 32x32, draw at 32x32
  ```
  
  **Rule 3: Check imported assets**
  ```yaml
  import_checklist:
    - What was original resolution?
    - Was it scaled? By what factor?
    - Does pixel size match project?
    - Are there sub-pixel details?
  
  # If asset has pixels at different sizes = reject or redraw
  ```
  
  **Rule 4: Consistent UI**
  ```yaml
  # Even UI must match game pixel size
  correct:
    game_pixel: 1px
    UI_pixel: 1px
    font_pixel: 1px  # Use pixel fonts!
  
  wrong:
    game_pixel: 1px
    UI_uses: vector icons  # Breaks cohesion!
    font: TrueType smooth  # Breaks cohesion!
  ```
  

### Non-Integer Scaling Destroys Pixel Art

#### **Id**
scaling-artifacts
#### **Severity**
CRITICAL
#### **Description**
Scaling by 1.5x, 2.5x, or any non-integer breaks pixel alignment
#### **Symptoms**
  - Blurry sprites in game
  - Pixels appear different sizes
  - Some rows/columns thicker than others
  - Image-rendering CSS doesn't fix it
#### **Detection Pattern**
scale|zoom|resize|canvas|viewport|responsive
#### **Solution**
  INTEGER SCALING ONLY:
  
  **Why it happens:**
  ```yaml
  at_scale_2x:
    1 pixel -> 2x2 pixels  # Perfect!
    All pixels equal size
  
  at_scale_1.5x:
    1 pixel -> 1.5x1.5 = 2.25 pixels  # Impossible!
    Must round: some become 2x2, some become 1x2
    Result: uneven pixels
  ```
  
  **Solution: Lock to integer scales**
  ```javascript
  function getIntegerScale(gameWidth, screenWidth) {
    return Math.floor(screenWidth / gameWidth);
  }
  
  // Game is 320px wide, screen is 1920px
  // Scale = floor(1920/320) = 6
  // Game renders at exactly 320 * 6 = 1920 pixels
  
  // With letterboxing for remainder:
  const scale = Math.floor(window.innerWidth / gameWidth);
  const actualWidth = gameWidth * scale;
  const padding = (window.innerWidth - actualWidth) / 2;
  ```
  
  **Engine configurations:**
  ```javascript
  // Phaser 3
  const config = {
    scale: {
      mode: Phaser.Scale.FIT,
      autoRound: true,  // CRITICAL!
      width: 320,
      height: 240
    },
    render: {
      pixelArt: true,
      roundPixels: true,
      antialias: false
    }
  };
  
  // Unity
  // Set "Pixels Per Unit" consistently
  // Enable "Pixel Snap" in material
  
  // Godot
  // Set stretch mode to "viewport"
  // Set stretch aspect to "keep"
  // Enable GPU pixel snap
  ```
  
  **CSS for web:**
  ```css
  canvas {
    image-rendering: pixelated;
    image-rendering: crisp-edges;  /* Firefox */
    -ms-interpolation-mode: nearest-neighbor;  /* IE */
  }
  ```
  

### Software Anti-Aliasing Infecting Pixel Art

#### **Id**
anti-aliasing-contamination
#### **Severity**
HIGH
#### **Description**
Programs automatically adding smoothing to pixel art exports
#### **Symptoms**
  - Edges look slightly blurred
  - Semi-transparent pixels appear around sprites
  - Color count explodes with in-between colors
  - PNG has more colors than you created
#### **Detection Pattern**
export|save|photoshop|gimp|png|smooth|edge
#### **Solution**
  PREVENTING ANTI-ALIASING:
  
  **Aseprite (recommended):**
  ```yaml
  # Default settings are correct
  # But verify:
  
  Export as PNG:
    - File > Export Sprite Sheet
    - Or Ctrl+Shift+E for quick export
  
  Settings that matter:
    - "Output" uses .png (not jpg)
    - No "resize" options checked
    - No filters applied
  ```
  
  **Photoshop:**
  ```yaml
  DANGER: Photoshop loves to anti-alias
  
  Must disable:
    - Edit > Preferences > General
    - "Image Interpolation" = Nearest Neighbor
  
  When exporting:
    - File > Export > Save for Web (Legacy)
    - PNG-8 for indexed color
    - NO "Blur" or "Quality" options
    - NEVER use "Save As" for pixel art
  
  When resizing (if you must):
    - Image > Image Size
    - Resample = "Nearest Neighbor (hard edges)"
  ```
  
  **GIMP:**
  ```yaml
  Settings:
    - Image > Scale Image
    - Interpolation = "None"
  
  Export:
    - File > Export As
    - Choose PNG
    - No compression artifacts
  ```
  
  **Verification test:**
  ```yaml
  After export, open file and check:
    1. Zoom to 800%+
    2. Look at edges
    3. Are there any semi-transparent pixels you didn't create?
    4. Are there colors you didn't use in your palette?
  
  If yes: software added anti-aliasing
  Solution: Re-export with correct settings
  ```
  

### Color Count Exploding Without Control

#### **Id**
palette-bloat
#### **Severity**
HIGH
#### **Description**
Started with 16 colors, now have 64 "slightly different" shades
#### **Symptoms**
  - Can't easily palette swap
  - Colors look almost identical
  - Art style inconsistency
  - File sizes larger than expected
#### **Detection Pattern**
color|palette|shade|swatch|hue
#### **Solution**
  PALETTE DISCIPLINE:
  
  **Set limits BEFORE starting:**
  ```yaml
  palette_limits_by_project:
    gameboy_style: 4 colors
    nes_style: 16 colors (4 palettes x 4)
    snes_style: 48-64 colors
    modern_indie: 32 colors typical
  
  per_sprite_limits:
    small_prop: 4-6 colors
    character: 8-12 colors
    large_boss: 12-16 colors
  ```
  
  **Lock palette in Aseprite:**
  ```yaml
  steps:
    1. Sprite > Color Mode > Indexed
    2. This forces you to use only palette colors
    3. Any new color requires deliberately adding to palette
  
  adding_new_color:
    1. Really need it? Can existing color work?
    2. Is there a similar color already? (< 15% difference)
    3. Will this color be used elsewhere?
    4. Does adding it push you over limits?
  ```
  
  **Color similarity check:**
  ```javascript
  function isTooSimilar(color1, color2, threshold = 30) {
    const dr = color1.r - color2.r;
    const dg = color1.g - color2.g;
    const db = color1.b - color2.b;
  
    const distance = Math.sqrt(dr*dr + dg*dg + db*db);
    return distance < threshold;
  }
  
  // If two colors are within 30 units, they're probably
  // too similar to justify both existing
  ```
  
  **Palette swap benefits:**
  ```yaml
  with_clean_palette:
    - Enemy variants = swap 4 colors
    - Day/night = shift all colors
    - Player skins = simple palette swap
    - Damage flash = swap to white palette
  
  with_bloated_palette:
    - Each variant = redraw everything
    - Inconsistent colors
    - Harder to maintain
  ```
  

### Sprite Positions Jittering at Subpixel Levels

#### **Id**
subpixel-position-jitter
#### **Severity**
HIGH
#### **Description**
Sprites shake or shimmer as they move at non-integer positions
#### **Symptoms**
  - Sprites visibly vibrate during movement
  - Edges flicker between pixels
  - Movement looks "nervous" or unstable
  - More noticeable at slower speeds
#### **Detection Pattern**
position|move|x|y|transform|subpixel|jitter
#### **Solution**
  SUBPIXEL POSITIONING:
  
  **The problem:**
  ```yaml
  # Character moves 1.5 pixels per frame
  
  Frame 1: x = 0     -> renders at pixel 0
  Frame 2: x = 1.5   -> rounds to pixel 2
  Frame 3: x = 3.0   -> renders at pixel 3
  Frame 4: x = 4.5   -> rounds to pixel 4 or 5?
  
  # The rounding causes inconsistent jumps
  # Visual result: jittering
  ```
  
  **Solution 1: Round to integers for rendering**
  ```javascript
  // Track position with decimals
  character.subX += velocity.x * deltaTime;
  character.subY += velocity.y * deltaTime;
  
  // But render at integer position
  character.renderX = Math.floor(character.subX);
  character.renderY = Math.floor(character.subY);
  
  // Physics uses subX/subY, graphics use renderX/renderY
  ```
  
  **Solution 2: Use pixel-locked movement**
  ```javascript
  // Only move in whole pixels
  // Accumulate movement, apply when >= 1 pixel
  
  character.moveAccumulator += velocity * deltaTime;
  
  if (character.moveAccumulator >= 1) {
    character.x += Math.floor(character.moveAccumulator);
    character.moveAccumulator %= 1;  // Keep remainder
  }
  ```
  
  **Solution 3: Consistent rounding**
  ```javascript
  // ALWAYS use same rounding method
  // floor() is most common for pixel art
  
  // BAD: mixing floor, round, ceil
  x = Math.round(position.x);  // Sometimes 0, sometimes 1
  y = Math.floor(position.y);  // Inconsistent!
  
  // GOOD: always floor
  x = Math.floor(position.x);
  y = Math.floor(position.y);
  ```
  
  **Engine settings:**
  ```yaml
  Phaser 3:
    roundPixels: true  # In game config
  
  Unity:
    Pixel Snap: enabled
    # On SpriteRenderer or via shader
  
  Godot:
    Snap 2D transforms to pixel: ON
    # In Project Settings
  ```
  

### Too Much Dithering Creates Visual Noise

#### **Id**
dithering-overuse
#### **Severity**
MEDIUM
#### **Description**
Every surface uses dithering, making the image busy and unclear
#### **Symptoms**
  - Art looks "noisy" or "dirty"
  - Hard to focus on important elements
  - Gradients everywhere distract
  - Small sprites especially affected
#### **Detection Pattern**
dither|gradient|pattern|texture|shade
#### **Solution**
  DITHERING DISCIPLINE:
  
  **When TO use dithering:**
  ```yaml
  good_uses:
    - Large sky gradients
    - Water/lava surfaces
    - Atmospheric fog
    - Metal surfaces (subtle)
    - Fabric texture (very subtle)
    - Shadows on large surfaces
  ```
  
  **When NOT to use dithering:**
  ```yaml
  bad_uses:
    - Small sprites (< 32x32)
    - Character faces
    - UI elements
    - Text or readable elements
    - When you have enough palette colors
    - When sharp transition looks better
  ```
  
  **Rule of thumb:**
  ```yaml
  dither_threshold:
    if_area_smaller_than: 8x8 pixels
    then: DON'T dither
  
    if_transition_width: < 3 pixels
    then: Hard edge is cleaner
  ```
  
  **One pattern per piece:**
  ```yaml
  # Pick ONE dithering style and stick with it
  
  wrong:
    sky: checkerboard dither
    water: random dither
    ground: diagonal dither
    # Looks chaotic
  
  right:
    everything: checkerboard 50%
    or: everything hard edges
    # Consistent style
  ```
  
  **Clean alternative:**
  ```yaml
  # Instead of dithering, try:
    - Additional palette colors (if budget allows)
    - Hard color bands (stylistic choice)
    - Larger color steps (bolder look)
    - No gradient at all (flat shading)
  ```
  

### Aseprite Export Settings Causing Problems

#### **Id**
aseprite-export-mistakes
#### **Severity**
MEDIUM
#### **Description**
Common export setting mistakes that break sprite sheets
#### **Symptoms**
  - Frames in wrong order
  - Transparent pixels not transparent
  - Sprite sheet has wrong dimensions
  - Animation JSON doesn't match
#### **Detection Pattern**
aseprite|export|sprite.?sheet|json|atlas
#### **Solution**
  ASEPRITE EXPORT CHECKLIST:
  
  **Sprite Sheet Export:**
  ```yaml
  Ctrl+Shift+E or File > Export Sprite Sheet
  
  Sheet tab:
    Sheet Type: By Rows (most compatible)
    # Or "Packed" for optimal space
  
    Constraints:
      # Either set by columns/rows OR by size
      # Don't fight the automatic sizing
  
    Padding: 0 (unless engine needs it)
    Border: 0
    Inner Padding: 0
  
  Sprite tab:
    Layers: Visible layers (check this!)
    Frames: All frames
  
  Borders tab:
    Trim Sprite: OFF (keeps consistent frame sizes)
    Trim Cells: OFF
    Extrude: OFF (unless specifically needed)
  
  Output tab:
    Output File: .png
    JSON Data: Enable if engine uses it
  
    JSON format: Array or Hash (check engine docs)
  ```
  
  **Animation data export:**
  ```yaml
  For Phaser/Godot/Unity:
    Format: JSON Array (usually)
  
    Must include:
      - frameTags (animation names)
      - frame dimensions
      - duration per frame
  
    Check:
      - "from" and "to" frame numbers correct
      - Duration in milliseconds not frames
  ```
  
  **Common mistakes:**
  ```yaml
  mistake_1:
    problem: Transparent color showing as solid
    solution: Sprite > Color Mode > RGB Color
              Or check palette slot 0 = transparent
  
  mistake_2:
    problem: Animation plays wrong frames
    solution: Check frame order in timeline
              Check JSON "from"/"to" values
  
  mistake_3:
    problem: Sheet dimensions unexpected
    solution: Verify all frames same size
              Or use "Trim Cels" carefully
  
  mistake_4:
    problem: Colors look different in game
    solution: Export as PNG-8 indexed if < 256 colors
              Check color profile (should be sRGB)
  ```
  
  **Verification:**
  ```yaml
  after_export:
    1. Open sprite sheet in another program
    2. Verify all frames present
    3. Check transparency works
    4. Compare colors to original
    5. Load JSON in text editor, verify structure
    6. Test in actual game engine
  ```
  

### Character Slides Instead of Walking

#### **Id**
walk-cycle-sliding
#### **Severity**
MEDIUM
#### **Description**
Animation and movement speed are mismatched
#### **Symptoms**
  - Feet seem to slide on ground
  - Character "moonwalks"
  - Movement feels disconnected from animation
  - Looks like character is on ice
#### **Detection Pattern**
walk|run|animation|speed|move|slide
#### **Solution**
  SYNC ANIMATION TO MOVEMENT:
  
  **The math:**
  ```javascript
  // Calculate required frame time from movement
  
  function calcFrameTime(moveSpeed, stridePixels, frameCount) {
    // moveSpeed: pixels per second
    // stridePixels: how far one full walk cycle moves
    // frameCount: frames in full cycle
  
    const cycleTime = stridePixels / moveSpeed;  // seconds
    const frameTime = (cycleTime / frameCount) * 1000;  // ms
  
    return frameTime;
  }
  
  // Example:
  // Speed: 100 px/sec
  // Stride: 32 px (one step covers 32 pixels)
  // Frames: 6
  
  // cycleTime = 32 / 100 = 0.32 seconds
  // frameTime = (0.32 / 6) * 1000 = 53ms per frame
  ```
  
  **The formula:**
  ```yaml
  frame_time_ms = (stride_pixels / move_speed) / frame_count * 1000
  
  practical_ranges:
    walk:
      stride: 16-32 pixels
      speed: 60-100 px/sec
      frames: 4-6
      typical_frame_time: 100-150ms
  
    run:
      stride: 24-48 pixels
      speed: 150-250 px/sec
      frames: 6-8
      typical_frame_time: 50-80ms
  ```
  
  **Alternative: Lock step to pixels**
  ```javascript
  // Instead of time-based animation,
  // advance frame every N pixels moved
  
  class PixelLockedAnimation {
    constructor(pixelsPerFrame) {
      this.pixelsPerFrame = pixelsPerFrame;
      this.distanceTraveled = 0;
      this.currentFrame = 0;
    }
  
    update(distanceMoved) {
      this.distanceTraveled += distanceMoved;
  
      while (this.distanceTraveled >= this.pixelsPerFrame) {
        this.currentFrame = (this.currentFrame + 1) % this.frameCount;
        this.distanceTraveled -= this.pixelsPerFrame;
      }
    }
  }
  
  // Now animation is PERFECTLY synced to movement
  // No sliding possible
  ```
  
  **Contact frames are key:**
  ```yaml
  in_walk_cycle:
    frame_1_and_3: Contact poses (foot on ground)
    frame_2_and_4: Passing poses (feet moving)
  
  contact_frame_must:
    - Have foot clearly on ground
    - Foot position matches expected stride
    - If stride is 32px, contact foot is 16px from center
  ```
  

## Part 2 — Sprites


### Non-Integer Scaling Destroys Pixel Art

#### **Id**
scaling-destroys-pixel-art
#### **Severity**
CRITICAL
#### **Description**
Scaling by 1.5x, 2.3x, etc. blurs or distorts pixels
#### **Symptoms**
  - Blurry sprites in game
  - Some pixels larger than others
  - Aliasing artifacts on edges
  - Art looks "soft" or "muddy"
#### **Detection Pattern**
scale|zoom|resize|canvas
#### **Solution**
  Integer Scaling Only:
  
  **The Problem:**
  ```javascript
  // BAD: Non-integer scale
  sprite.setScale(1.5);  // Pixels become non-uniform
  canvas.scale(2.3, 2.3);  // Blur city
  
  // BAD: Fitting to arbitrary screen size
  const scale = window.innerWidth / gameWidth;  // Could be 2.37
  ```
  
  **The Solution:**
  ```javascript
  // GOOD: Integer scaling only
  function getIntegerScale(gameWidth, screenWidth) {
    return Math.floor(screenWidth / gameWidth);
  }
  
  // With minimum scale
  const scale = Math.max(1, Math.floor(window.innerWidth / 320));
  
  // Phaser config
  const config = {
    scale: {
      mode: Phaser.Scale.FIT,
      autoRound: true,  // Forces integer scaling
      width: 320,
      height: 240
    },
    render: {
      pixelArt: true,
      roundPixels: true,
      antialias: false
    }
  };
  ```
  
  **CSS Approach:**
  ```css
  canvas {
    image-rendering: pixelated;
    image-rendering: crisp-edges;
    /* Never use: image-rendering: auto */
  }
  
  .game-container {
    /* Scale to integer multiple of game resolution */
    width: calc(320px * 3);
    height: calc(240px * 3);
  }
  ```
  
  **High-DPI Displays:**
  ```javascript
  // Handle devicePixelRatio for crisp pixels
  const dpr = window.devicePixelRatio;
  const scale = Math.floor(maxScale / dpr) * dpr;
  
  // Canvas with proper high-DPI handling
  canvas.width = gameWidth * scale * dpr;
  canvas.height = gameHeight * scale * dpr;
  canvas.style.width = (gameWidth * scale) + 'px';
  canvas.style.height = (gameHeight * scale) + 'px';
  ctx.scale(dpr, dpr);
  ```
  
#### **References**
  - Pixel art scaling in games

### Pillow Shading Makes Sprites Look Flat

#### **Id**
pillow-shading-trap
#### **Severity**
HIGH
#### **Description**
Shading edges uniformly creates puffy, dimensionless sprites
#### **Symptoms**
  - Sprites look inflated or balloon-like
  - No clear light direction
  - Form doesn't read in silhouette
  - Everything looks like a pillow or sausage
#### **Detection Pattern**
shade|shadow|light|color
#### **Solution**
  Proper Light Source Shading:
  
  **The Problem: Pillow Shading**
  ```
  Every edge gets darker uniformly:
  ░░░░░░░░
  ░▒▒▒▒▒░░
  ░▒████▒░
  ░▒████▒░
  ░▒▒▒▒▒░░
  ░░░░░░░░
  
  Result: Looks like a puffy pillow, no depth
  ```
  
  **The Solution: Directional Light**
  ```
  Choose light from top-left (standard):
  ░░▒▒▒▒▒▒
  ░██████▒
  ░██████▒
  ░██████▓
  ░▒████▓▓
  ░▒▓▓▓▓▓▓
  
  Light side = highlights (top-left)
  Dark side = shadows (bottom-right)
  ```
  
  **Shading Rules:**
  ```yaml
  light_source:
    standard: "Top-left (45 degrees)"
    alternative: "Direct overhead (RPG/top-down)"
  
  shading_application:
    highlights:
      - Top surfaces
      - Surfaces facing light
      - Edges where light catches
  
    midtones:
      - Side surfaces
      - Transition areas
  
    shadows:
      - Bottom surfaces
      - Surfaces away from light
      - Under overhangs
  
    cast_shadows:
      - Ground beneath objects
      - Behind objects relative to light
  
  common_mistake:
    - Shading ALL edges dark (pillow)
    - Random dark spots (dirty shading)
    - No consistent light direction
  ```
  
  **Practice Exercise:**
  1. Draw a sphere with a clear light source
  2. Apply same logic to your sprites
  3. Check: Does it look 3D or puffy?
  
#### **References**
  - Pixel art shading techniques

### Anti-Aliasing Creates Background Halos

#### **Id**
anti-alias-halos
#### **Severity**
HIGH
#### **Description**
Anti-aliased sprites have ugly edges on different backgrounds
#### **Symptoms**
  - White or dark halos around sprites
  - Edges look correct on one background, wrong on others
  - Semi-transparent pixels cause blending issues
  - Sprites look "pasted on" rather than integrated
#### **Detection Pattern**
anti.?alias|smooth|edge|transparent
#### **Solution**
  Anti-Aliasing Strategy:
  
  **The Problem:**
  ```
  Sprite AA'd against white background:
  - Edge pixels are mix of sprite color + white
  - On dark background, white "halo" appears
  - On colored background, gray fringe shows
  ```
  
  **Solutions:**
  
  **1. No Anti-Aliasing (Safest)**
  ```yaml
  best_for:
    - Small sprites (16x16 or less)
    - Retro aesthetic
    - Variable backgrounds
  
  approach:
    - Hard 1-bit edges
    - No semi-transparent pixels
    - Works on any background
  ```
  
  **2. Anti-Alias to Transparent Only**
  ```yaml
  best_for:
    - Larger sprites
    - Softer look needed
  
  approach:
    - Edge pixels semi-transparent, not color-mixed
    - Alpha: 25%, 50%, 75% steps
    - Color stays pure, alpha handles softness
  ```
  
  **3. Selective Anti-Aliasing**
  ```yaml
  best_for:
    - Smooth curves needed
    - Consistent background
  
  approach:
    - Only AA internal color transitions
    - Keep hard edge to transparent
    - Curves smooth, outline sharp
  ```
  
  **Aseprite Settings:**
  ```
  For clean export:
  - Use indexed color mode
  - Export with no anti-aliasing on edges
  - If AA needed, use alpha-only method
  ```
  
  **In Code:**
  ```javascript
  // Check for halo-causing semi-transparent pixels
  function checkForHalos(imageData) {
    const data = imageData.data;
    const issues = [];
  
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3];
      // Flag semi-transparent pixels that have color
      if (alpha > 0 && alpha < 255) {
        const hasColor = data[i] > 0 || data[i + 1] > 0 || data[i + 2] > 0;
        if (hasColor) {
          issues.push(`Pixel at ${i/4}: has color with alpha ${alpha}`);
        }
      }
    }
  
    return issues;
  }
  ```
  
#### **References**
  - Pixel art anti-aliasing

### Animation Speed Doesn't Match Game Feel

#### **Id**
animation-speed-mismatch
#### **Severity**
HIGH
#### **Description**
Walk cycles at wrong speed, attacks feel slow or instant
#### **Symptoms**
  - Character slides or moonwalks
  - Attacks don't feel impactful
  - Animations feel "floaty"
  - Movement speed and animation out of sync
#### **Detection Pattern**
animation|frame|speed|timing|duration
#### **Solution**
  Animation Timing Guide:
  
  **Frame Duration Standards:**
  ```yaml
  very_fast:  50-80ms   # Combat impacts, particles
  fast:       80-120ms  # Running, quick actions
  normal:     120-180ms # Walking, idle
  slow:       180-300ms # Heavy attacks, dramatic
  very_slow:  300-500ms # Idle breathing, ambient
  
  typical_animations:
    idle:
      frames: 4
      frame_time: 200-300ms
      total: ~1 second loop
  
    walk:
      frames: 4-6
      frame_time: 100-150ms
      total: ~0.5 seconds per cycle
  
    run:
      frames: 6-8
      frame_time: 60-100ms
      total: ~0.4 seconds per cycle
  
    attack:
      windup: 100-150ms (1-2 frames)
      swing: 50-80ms (1-2 frames)
      impact: 80-120ms (1 frame, hold for feel)
      recovery: 100-150ms (1-2 frames)
  
    jump:
      anticipation: 80ms
      rise: per physics, 2-3 frame loop
      apex: 100ms hold
      fall: per physics, 2-3 frame loop
      land: 100ms
  ```
  
  **Sync Walk Speed to Movement:**
  ```javascript
  // Calculate frame time from movement speed
  function calculateWalkFrameTime(speed, strideLength, frameCount) {
    // strideLength: pixels moved per full cycle
    // frameCount: frames in full cycle
  
    const cycleTime = strideLength / speed;  // seconds per cycle
    const frameTime = (cycleTime / frameCount) * 1000;  // ms per frame
  
    return frameTime;
  }
  
  // Example:
  // Speed: 100 pixels/sec
  // Stride: 32 pixels (one step = 32px moved)
  // Frames: 6
  // = 32/100 = 0.32 sec per cycle
  // = 320ms / 6 = ~53ms per frame
  ```
  
  **Feel Adjustments:**
  ```yaml
  too_slow_feeling:
    - Reduce frame duration
    - Remove frames (especially in-betweens)
    - Add anticipation frames to attacks
  
  too_fast_feeling:
    - Increase frame duration
    - Add hold frames at key poses
    - Ensure anticipation exists
  
  floaty_feeling:
    - Add squash on land
    - Speed up fall frames
    - Add impact pause
  
  slidey_feeling:
    - Sync animation to movement speed
    - Ensure contact frames exist
    - Check for sub-pixel movement issues
  ```
  
#### **References**
  - Game animation timing

### Color Count Explodes Without Constraints

#### **Id**
palette-bloat
#### **Severity**
MEDIUM
#### **Description**
What started as 16 colors is now 64 with subtle variations
#### **Symptoms**
  - Art style becomes inconsistent
  - File sizes increase unnecessarily
  - Colors look almost identical
  - Can't easily recolor or palette swap
#### **Detection Pattern**
color|palette|hue|shade
#### **Solution**
  Palette Discipline:
  
  **Set Hard Limits:**
  ```yaml
  palette_limits:
    very_limited: 4-8 colors (GameBoy style)
    limited: 12-16 colors (NES-like)
    standard: 24-32 colors (SNES-like)
    expanded: 48-64 colors (modern pixel art)
  
  per_sprite_limits:
    small_props: 4-6 colors
    characters: 8-12 colors
    large_enemies: 12-16 colors
    backgrounds: 8-16 colors (excluding characters)
  ```
  
  **Palette Organization:**
  ```javascript
  // Structured palette approach
  const palette = {
    // Ramps (3-5 colors each)
    skin: ['#ffe5c9', '#ddb896', '#a67c52', '#6b4423'],
    clothing: ['#4a90d9', '#2d5a87', '#1a3a5c', '#0d1f30'],
    metals: ['#ffffff', '#c0c0c0', '#808080', '#404040'],
  
    // Accent colors (1-2 each)
    highlight: '#fff7e6',
    danger: '#ff4444',
  
    // Universal
    outline: '#1a1a2e',
    pure_black: '#000000',
    pure_white: '#ffffff'
  };
  
  // Validate before adding new color
  function addColor(newColor, purpose) {
    const existing = Object.values(palette).flat();
    const similar = existing.find(c => colorDistance(c, newColor) < 30);
  
    if (similar) {
      console.warn(`Color ${newColor} is similar to ${similar}. Use existing?`);
      return false;
    }
  
    return true;
  }
  ```
  
  **Palette Swapping Benefits:**
  ```javascript
  // With organized palette, recoloring is trivial
  const enemyVariants = {
    normal: { primary: '#4a90d9', secondary: '#2d5a87' },
    fire: { primary: '#d94a4a', secondary: '#872d2d' },
    ice: { primary: '#4ad9d9', secondary: '#2d8787' }
  };
  
  // At runtime, just swap the palette index
  function recolorSprite(sprite, variant) {
    sprite.setPalette(enemyVariants[variant]);
  }
  ```
  
  **Tools:**
  - Aseprite: Indexed color mode, palette editor
  - Lospec: Curated palettes to start from
  - GraphicsGale: Palette animation support
  
#### **References**
  - Pixel art color theory

### Outline Thickness Varies Across Sprites

#### **Id**
inconsistent-outline-weight
#### **Severity**
MEDIUM
#### **Description**
Some sprites have 1px outline, some 2px, some none
#### **Symptoms**
  - Art looks inconsistent
  - Some characters feel "heavier" than others
  - Style seems mixed
  - Professional look is lost
#### **Detection Pattern**
outline|border|edge|line
#### **Solution**
  Outline Consistency Rules:
  
  **Choose One Approach:**
  ```yaml
  no_outline:
    description: No black/dark outline
    style: "Softer, more painted look"
    best_for: Larger sprites, atmospheric games
    example: "painterly top-down action RPG"
  
  selective_outline:
    description: Outline only on outside edge
    style: "Clean, readable"
    best_for: Most games
    example: "modern precision platformer"
  
  full_outline:
    description: Outline on all edges including internal
    style: "Cartoon, bold"
    best_for: Action games, visibility important
    example: "retro NES-look platformer"
  
  colored_outline:
    description: Outline matches nearby colors (not black)
    style: "Soft, integrated"
    best_for: Artistic games
    example: "farming life-sim"
  ```
  
  **Implementation:**
  ```yaml
  if_using_outlines:
    weight: 1px always (at native resolution)
    color:
      option_1: Pure black (#000000)
      option_2: Near-black (#1a1a2e)
      option_3: Darkest shade of object's color
  
    apply_to:
      - All character sprites
      - All interactable objects
      - NOT: Backgrounds (usually)
      - NOT: Particle effects (usually)
  
    exceptions:
      glow_effects: No outline
      transparent_objects: Lighter outline or none
      distant_backgrounds: No outline
  ```
  
  **Checklist Before Export:**
  ```
  [ ] All characters have same outline style
  [ ] All enemies have same outline style
  [ ] All props have same outline style
  [ ] Outline weight is consistent (1px)
  [ ] Outline color is consistent or logically varied
  [ ] UI elements follow their own consistent rules
  ```
  
#### **References**
  - Pixel art outline techniques

### Wrong Export Format Destroys Pixel Art

#### **Id**
export-format-destroys-art
#### **Severity**
MEDIUM
#### **Description**
JPEG compression or wrong PNG settings ruin sprites
#### **Symptoms**
  - Artifacts around edges
  - Colors shifted from original
  - File size unexpectedly large or small
  - Transparency doesn't work correctly
#### **Detection Pattern**
export|save|format|png|jpeg|gif
#### **Solution**
  Correct Export Settings:
  
  **Never Use:**
  ```yaml
  jpeg: Never for pixel art (lossy compression adds artifacts)
  webp_lossy: Never for pixel art (same issue)
  gif: Limited to 256 colors, no semi-transparency
  svg: Wrong format entirely (vector, not raster)
  ```
  
  **Always Use:**
  ```yaml
  png:
    color_type: "Indexed (8-bit) if < 256 colors"
    alternative: "RGBA if need semi-transparency"
    compression: "Maximum (lossless, just smaller file)"
    interlace: "None (smaller file)"
  
  aseprite_settings:
    indexed_color_mode: true
    export_as: PNG
    trim_cels: false  # Keep consistent frame size
    split_layers: false  # Unless intentional
  ```
  
  **Sprite Sheet Export:**
  ```javascript
  // Aseprite CLI export (batch script)
  const asepriteExport = `
    aseprite -b input.ase \\
      --sheet output.png \\
      --sheet-type packed \\
      --sheet-pack \\
      --data output.json \\
      --format json-array \\
      --list-tags \\
      --list-slices
  `;
  
  // Verify export integrity
  function verifyExport(originalPath, exportedPath) {
    // Load both, compare pixel-by-pixel
    // Any difference = potential corruption
  }
  ```
  
  **File Size Expectations:**
  ```yaml
  typical_sizes:
    16x16_sprite: 0.5-2 KB (indexed PNG)
    32x32_sprite: 1-4 KB
    sprite_sheet_256x256: 10-30 KB
    sprite_sheet_512x512: 30-100 KB
  
  if_much_larger:
    - Check if saving as RGBA instead of indexed
    - Check for hidden layers/frames
    - Verify PNG compression level
  ```
  
#### **References**
  - Pixel art export best practices
