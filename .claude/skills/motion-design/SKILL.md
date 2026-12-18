---
name: motion-design
description: Design, build and verify interface motion. Decides whether something should move, picks the medium (CSS, Web Animations, motion/react, GSAP, Lottie, WebGL), and supplies a React/Next.js motion system on motion/react: tokens, five spring presets, a shouldAnimate gate, reduced-motion and SSR safety, patterns (button, modal, toast, stagger, page transition, scroll reveal, layout and shared-element transitions, accordion) and advanced ones (drag, reorder, swipe, long press, text reveal, counter, SVG draw and morph, progress ring, useAnimate sequences, loaders). Closes with a deliver-and-verify loop: seek-and-screenshot frames, contact sheet, MP4 spec probe, GIF export. Use when adding animation, transitions, micro-interactions, springs, easing, prefers-reduced-motion, framer-motion or motion/react, AnimatePresence, layoutId, scroll animations, GSAP timelines, or when an animation janks, causes a hydration mismatch or needs checking frame by frame.
license: MIT (see LICENSE-affaan-m-ECC.txt and LICENSE-iart-ai-motion-skills.txt)
---

# Motion design

Motion must earn its place: it guides attention, communicates state or preserves spatial continuity, or it goes. Responsiveness always outranks smoothness: a 60 fps animation that delays input is worse than no animation.

## When to use this skill and when another

| Situation | Skill |
|---|---|
| UI motion: transitions, micro-interactions, springs, scroll, gestures; checking animation frames | **motion-design** (this) |
| Programmatic video in React | `remotion-video` (verify with this skill's `probe`) |
| Math / explainer animation in Python | `manim-animation` |
| Animated GIF for chat (Slack) | `animated-gif-creator` |
| Product demo video of a real app | `video-demo` or `showreel` |
| Overall aesthetic, of which motion is one part | `frontend-design`, `ui-craft`, `impeccable`, `interface-taste` |
| Motion runtime bugs (view transitions without reduce guard, panel motion, INP) | `runtime-ux-audit` |
| Reduced motion as part of a WCAG audit | `accessibility-audit` |
| Duration/easing tokens shared with the rest of the system | `design-tokens` |

## Flow

### 1. Decide whether it should move

For each proposed animation write its job: guide attention, communicate state, or preserve spatial continuity. No job → remove it. Disable entirely when the user prefers reduced motion, when the device is low-end and the motion is non-essential, when the element will never enter the viewport, or when it is purely decorative.

Done when: every animation in the brief has a one-line job.

### 2. Choose the medium

| Need | Medium |
|---|---|
| Hover, focus, simple enter/exit, no JS framework | CSS transitions / `@keyframes`, `@starting-style`, `prefers-reduced-motion` media query |
| Page-to-page or state-to-state morph | View Transitions API (with a reduce guard) |
| React/Next.js component motion, gestures, layout | `motion/react` → step 3 |
| Long choreographed timeline, marketing page, scrubbing | GSAP timeline (one `tl`, seekable) |
| Designer-made vector animation | Lottie |
| 3D, shaders, particles | Three.js / WebGL (keep a static fallback) |
| Video deliverable | `remotion-video` or `manim-animation` |

Done when: the medium is chosen with its reason.

### 3. Build (React / Next.js with `motion/react`)

1. Set up the foundation once: `motionTokens`, `springs`, `motionConfig.shouldAnimate()`, `useSafeMotion`, SSR guard. Read `reference/foundations.md`.
2. For a standard element (button, modal, toast, stagger, page transition, scroll reveal, layout, accordion) copy the pattern from `reference/patterns.md`.
3. For drag, gestures, text, SVG, custom hooks, `useAnimate` sequences or loaders use `reference/advanced.md`.

The non-negotiables (details and anti-pattern tables in the references):

- Import from `motion/react`, never `framer-motion`; `"use client"` on every file that imports it; never touch `window`/`navigator` at module level.
- `initial` matches the server render.
- Reduced motion overrides everything: no transforms, opacity fades ≤ 0.2 s only.
- Animate `transform` and `opacity`, not `width`/`height`/`top`/`left`/`margin`/`padding`.
- Every duration, easing, distance, scale, stagger and spring comes from the tokens; no inline numbers.
- Conditional renders: `AnimatePresence` + `key` on the direct child + `exit`.
- Infinite animations pause when the tab is hidden; every listener is cleaned up.
- motion writes the `transform` style: it overrides Tailwind `translate-*`/`scale-*` classes on the same element (center with a wrapper or animate `x: "-50%"`).

**CSS and vanilla JS** (no React): the same rules apply. Put tokens in custom properties (`--dur-fast: 180ms; --ease-smooth: cubic-bezier(0.22, 1, 0.36, 1)`), wrap motion in `@media (prefers-reduced-motion: no-preference)` or override in `reduce`, prefer `@starting-style` for entry, `transition-behavior: allow-discrete` for `display`/overlay, and `element.animate()` for JS-driven sequences.

Done when: the component works with reduced motion on and off, and there is no hydration warning in the console.

### 4. Verify

Read `reference/verify-loop.md`. Add the `?t=N` seek harness to standalone HTML, then:

```bash
python scripts/motion_verify.py seek-shot anim.html 0 1.5 3
python scripts/motion_verify.py contact-sheet sheet.png frame-0.png frame-1.5.png frame-3.png
python scripts/motion_verify.py probe out/video.mp4 1080x1920 30
```

For components inside an app, record the same three moments with browser DevTools (Animations panel: pause and scrub; Performance panel: no long tasks during the animation) or Playwright screenshots.

Done when: the contact sheet passes the five checks in the reference, the MP4 spec is `ok`, and the Performance trace shows no layout/paint storms during the animation.

## Anti-patterns and red flags

| Red flag | Fix |
|---|---|
| Animation with no stated job | Remove it |
| Fade-and-slide on every section by default | One orchestrated moment; the rest static |
| Animating `width`/`height`/`top` | `transform` (`scaleX`, `x`, `y`) or `layout` for small shifts |
| `initial={{ opacity: 0 }}` on server-rendered content | Mount guard, or CSS entrance |
| Exit never fires | `AnimatePresence` + `key` + `exit`; in App Router use `template.tsx` or View Transitions |
| Stagger > 0.10 s or < 0.05 s | Use `motionTokens.stagger` |
| Hover-only cursor followers / magnetic effects on touch | Gate on `(pointer: fine)` and reduced motion |
| Infinite loop running in a background tab | Pause on `visibilitychange` |
| Numbers, prices or balances that animate on change | Show the value immediately; animate only the container |
| "It looked fine in my head" | Seek-shot and contact sheet |

## Verification

- `python -m unittest discover -s scripts -p "test_*.py"` passes (10 tests, no ffmpeg or browser needed).
- Reduced motion checked with the OS setting or DevTools > Rendering > "Emulate CSS prefers-reduced-motion".
- A contact sheet (or DevTools screenshots) of start | mid | end is attached to the PR or delivery.
