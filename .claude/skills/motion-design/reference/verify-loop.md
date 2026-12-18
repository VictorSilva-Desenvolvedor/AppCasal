# Deliver-and-verify loop for motion

Read this when you have built an animation and must prove it looks right: freeze frames, tile a contact sheet, check the encoded file, or render a GIF for a README or PR.

Motion is the hardest thing to get right from a prompt: timing and easing, safe areas, frame-accurate rendering, on-brand type and color, a loop that actually loops. Do not hope; render a frame, look at it, check it. One image of start | mid | end beats flipping between three, and the encoded file's real spec beats what the render settings claimed ("renders lie; the file doesn't").

## The toolkit: `scripts/motion_verify.py`

Python 3.8+, stdlib only; shells out to `npx playwright` and `ffmpeg`/`ffprobe`. Same commands on Windows, macOS and Linux.

| Subcommand | Tier | What it does |
|---|---|---|
| `seek-shot <file.html> [t ...]` | Light (standalone HTML) | Opens `file.html?t=N` for each time (default 0, 1.5, 3) and screenshots the frozen frame to `frame-<t>.png` |
| `contact-sheet <out.png> <frames...>` | any | Tiles frames side by side (same height; frames from one render are) |
| `probe <file.mp4> [WxH] [fps]` | Heavy (Remotion, Manim, any video) | Prints resolution, codec, fps, duration; asserts WxH and fps (±0.5); warns when not h264; exit 1 on mismatch |
| `gif <file.html> <out.gif>` | Light | Seeks every frame at `--fps` (12) for `--duration` (8 s), builds a palette GIF at `--width` (720) from a `--vw`×`--vh` (1280×720) viewport |

Requirements: `npx` + Playwright Chromium (`npx playwright install chromium` once) for `seek-shot` and `gif`; `ffmpeg`/`ffprobe` (`winget install Gyan.FFmpeg`, `brew install ffmpeg`, `sudo apt install ffmpeg`) for the rest. Exit 2 means a missing file, bad argument or missing tool, with the install hint. Tests: `python -m unittest discover -s scripts -p "test_*.py"`.

## The `?t=N` seek harness (Light tier)

`seek-shot` and `gif` only work if the page freezes itself at `?t=<seconds>` on load. Add one of these to the deliverable HTML:

```html
<script>
  // GSAP: put every tween on one timeline `tl` (or use gsap.globalTimeline)
  const t = new URLSearchParams(location.search).get("t");
  if (t !== null) { tl.pause(); tl.seek(parseFloat(t)); }
</script>
```

```html
<script>
  // CSS animations / Web Animations API (also covers motion's WAAPI-backed animations)
  const t = new URLSearchParams(location.search).get("t");
  if (t !== null) {
    addEventListener("load", () => {
      for (const a of document.getAnimations()) { a.pause(); a.currentTime = parseFloat(t) * 1000; }
    });
  }
</script>
```

Infinite ambient loops seek correctly when they live on the same timeline (GSAP global timeline) or are CSS/WAAPI animations; `requestAnimationFrame` loops need their own clock read from `t`.

## Loop by tier

**Light: standalone HTML** (freeze, shoot, tile, look):

```bash
python scripts/motion_verify.py seek-shot anim.html 0 1.5 3
python scripts/motion_verify.py contact-sheet sheet.png frame-0.png frame-1.5.png frame-3.png
# inspect sheet.png: matches the brief? clipped text, off-canvas elements, flash of unstyled content?
```

**Heavy: Remotion** (stills with the real shipped props, tile, render, assert the MP4):

```bash
npx remotion still Short out/f-hook.png --frame=10 --props='{...}'
npx remotion still Short out/f-mid.png  --frame=N  --props='{...}'
npx remotion still Short out/f-end.png  --frame=L  --props='{...}'
python scripts/motion_verify.py contact-sheet sheet.png out/f-hook.png out/f-mid.png out/f-end.png
npx remotion render Short out/short.mp4 --props='{...}'
python scripts/motion_verify.py probe out/short.mp4 1080x1920 30     # vertical short contract
```

(Full Remotion workflow: the `remotion-video` skill.)

**Heavy: Manim** (last frame with `-s`, a range with `-n a,b`, tile, assert):

```bash
manim -s -ql scene.py MyScene                        # media/images/.../MyScene.png
python scripts/motion_verify.py probe media/videos/scene/480p15/MyScene.mp4
```

(Full Manim workflow: the `manim-animation` skill.)

## What to look at in the contact sheet

1. Start frame: nothing visible that should enter later; no flash of unstyled content.
2. Middle frame: the focal element is where attention should be; text is readable (not mid-blur, not clipped).
3. End frame: final state matches the design; for loops, end matches start (the seam).
4. Safe areas: on video, text inside title-safe margins (about 5–10% inset; platform UI overlays on vertical video).
5. Brand: type and colors match the tokens.

Done when: each of the five has a yes, and `probe` (for video) prints `ok spec`.

## Specialized motion packs (external)

The upstream hub links 19 separately installable packs (56 skills) by audience; install one when the job is squarely in its niche (`npx skills add iart-ai/<pack>` or `/plugin marketplace add iart-ai/<pack>` in Claude Code): tiktok-video-skills (TikTok/Reels/Shorts, 4), text-message-video-skills (1), youtube-video-skills (podcasters and YouTubers, 2), ecommerce-video-skills (3), ad-video-skills (3), data-animation-skills (analysts and PMs, 3), explainer-video-skills (5), map-animation-skills (editorial maps, 1), web-animation-skills (frontend, 9), motion-design-skills (motion designers, 9), kinetic-typography-skills (1), freelance-motion-skills (5), webgl-animation-skills (3D/WebGL, 3), manim-skills (1), generative-illustration-skills (1), javascript-animation-skills (zero-asset canvas films and code-made music, 2), lower-thirds-skills (transparent lower thirds for OBS/Premiere/Resolve, 1), b-roll-skills (b-roll for talking-head videos, 1), talking-head-skills (talking-head footage from photos and a voice, 1). These are third-party repositories not vetted here: read a pack before installing it.
