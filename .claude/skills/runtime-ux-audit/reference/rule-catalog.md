# Rule catalog of the runtime UX scanner

Read this when you interpret a finding (what the rule flags, how severe it is, why it may be a false positive) or decide whether to suppress it.

Ids take the prefix `atelier/runtime-ux/`. (d) runs only with `--dynamic`; (h) only for http(s) inputs.

## Transitions

| Rule | Severity | Flags | Detection in the design spec (v0.1: method · reads brand · condition) |
|---|---|---|---|
| no-unload-handler | critical | unload listener on window or body | JS · no · `addEventListener('unload', …)` or `window.onunload = …` evicts bfcache. |
| no-beforeunload-always-attached | serious | beforeunload attached on every load | JS · no · `beforeunload` attached at script top level (should gate on dirty-state). |
| bfcache-not-restored (d) | serious | back navigation reloaded the page | TRACE · no · `--dynamic`: `notRestoredReasons` reports a blocker on back-nav probe. |
| vta-no-feature-check | serious | startViewTransition() without a support check | JS · no · `document.startViewTransition(` call without `'startViewTransition' in document` guard. |
| vta-duplicate-names | serious | one view-transition-name on two elements | CSS · no · Same `view-transition-name` value declared on more than one selector. |
| speculation-rules-csp-gap | serious | CSP blocks inline speculation rules | HTML · no · Inline `speculationrules` script present and response CSP `script-src` lacks `'inline-speculation-rules'`, nonce, or hash. |
| cache-control-no-store-on-html (h) | moderate | HTML sent with Cache-Control: no-store | HTML · no · Document response carries `Cache-Control: no-store` (evicts bfcache in non-updated browsers — flag for review). Dynamic-only (reads response headers). |
| vta-no-reduced-motion-guard | moderate | view transition motion without a reduce override | CSS · no · `@view-transition` or `::view-transition-*` animations defined without a `@media (prefers-reduced-motion: reduce)` sibling that neutralizes them. |
| vta-root-transformed | moderate | transform, filter or opacity on the root | CSS · no · `transform`, `filter`, `opacity < 1`, or `will-change: transform` on `:root`/`html`. |
| speculation-rules-immediate-abuse | moderate | immediate rule over Chromium's limits | HTML · no · `<script type="speculationrules">` with `"eagerness":"immediate"` and `>10` `href_matches` candidates. |
| analytics-without-prerender-guard | moderate | page view sent while prerendering | JS · no · Common analytics patterns (`gtag(`, `ga(`, `fbq(`, `_paq.push`) called at top level without `document.prerendering` check — double-counts on Chromium prerender. |

## INP

| Rule | Severity | Flags | Detection in the design spec (v0.1: method · reads brand · condition) |
|---|---|---|---|
| no-sync-xhr | serious | synchronous XMLHttpRequest | added after v0.1 (see below) |
| inp-estimate-over-budget (d) | serious | INP estimate above the budget | TRACE · yes · `--dynamic`: estimated INP p75 > `targets.inpBudgetMs`. |
| loaf-long-script (d) | serious | script over 100 ms in one frame | TRACE · no · `--dynamic`: any LoAF entry with `scripts[].duration > 100ms` during the interaction probe. |
| non-passive-scroll-listener | moderate | touch or wheel listener that could be passive | JS · no · `addEventListener('scroll'/'wheel'/'touchstart'/'touchmove', …)` on `window`/`document` without `{ passive: true }`. |
| settimeout-zero-as-yield | moderate | setTimeout(fn, 0) as a yield in a loop | JS · no · `setTimeout(fn, 0)` used inside a loop (heuristic: `setTimeout` inside `for`/`while`). Prefer `scheduler.yield()` with fallback. |
| click-handler-forced-layout | moderate | handler writes, then reads layout | JS · no · Handler reads layout (`offsetTop`, `getBoundingClientRect`, `scrollHeight`) then writes styles inline without `requestAnimationFrame` boundary. |
| scroll-listener-animates-transform | moderate | scroll handler drives transform or opacity | JS · no · Scroll listener writes `transform` / `opacity` — should be `animation-timeline: scroll()/view()` if `@supports` permits. |
| framework-hydration-on-static-page | moderate | hydration runtime on a page with no controls | HTML+JS · no · React/Vue/Svelte hydration runtime shipped and `<body>` interactive-element count is 0. Heuristic flag. |
| missing-webvitals-oninp | moderate | web-vitals used without onINP | JS · no · Page has RUM (common analytics libs loaded) but does not import/call `onINP` from `web-vitals`. (spec id `missing-webvitals-onINP`) |
| missing-content-visibility (d) | moderate | long below-fold list without content-visibility | DOM · no · Page has >20 repeated card-like blocks below the fold with no `content-visibility: auto`. Dynamic-only (DOM heuristic). |
| mouse-and-touch-pair | minor | mouse and touch listeners for one gesture | JS · no · Same element has both `mousedown`/`click` and `touchstart` listeners; should use `pointerdown`. |
| requestidlecallback-no-timeout | minor | requestIdleCallback without timeout | JS · no · `requestIdleCallback(fn)` without `{ timeout }` option. |
| longtask-without-loaf | minor | longtask observer without long-animation-frame | JS · no · `PerformanceObserver({ type: 'longtask' })` declared without an accompanying `'long-animation-frame'` observer. |

## Panels

| Rule | Severity | Flags | Detection in the design spec (v0.1: method · reads brand · condition) |
|---|---|---|---|
| dialog-missing-label | serious | dialog without an accessible name | DOM · no · `<dialog>` element without `aria-labelledby` or `aria-label`. |
| tooltip-focusable | serious | role=tooltip that takes focus | DOM · no · `role="tooltip"` with `tabindex="0"` or receives programmatic `focus()`. |
| menu-no-arrow-keys | serious | role=menu without arrow-key handling | JS+DOM · no · `role="menu"` ancestor with no `keydown` handler for `ArrowUp`/`ArrowDown`/`Home`/`End`/`Escape`. |
| destructive-dialog-closedby-any | serious | destructive dialog with closedby="any" | DOM · no · `<dialog>` whose label text matches `/delete|remove|destroy/i` with `closedby="any"`. Heuristic. |
| backdrop-filter-on-video-modal | serious | blur behind a modal that plays video | CSS+DOM · no · `backdrop-filter` declared on `.modal` / `[role="dialog"]` / `[aria-modal="true"]` / `<dialog>` that contains a descendant `<video>` or `<iframe>` (common trailer/player pattern). Per-frame blur re-evaluation on a playing video tanks playback FPS even when the MP4 itself is fine. Flag whenever both conditions hold. |
| focus-lost-after-close (d) | serious | focus not returned to the opener | TRACE · no · `--dynamic`: after opening + closing a modal via scripted interaction, `document.activeElement === <body>`. |
| z-index-literal-smell | moderate | z-index 9999 and similar literals | CSS · no · Literal `z-index: 9999` / `99999` / `2147483647`. |
| div-role-dialog | moderate | div role=dialog modal instead of dialog | DOM · no · `<div role="dialog">` with sibling `.backdrop`/`.overlay`; `<dialog>` would replace it. |
| backdrop-as-sibling-div | moderate | hand-made backdrop element | DOM · no · `.backdrop` / `.overlay` div sibling of a modal container (use `::backdrop`). |
| custom-outside-click-on-auto-popover | moderate | manual light dismiss for popover=auto | JS+DOM · no · Document-level `click`/`pointerdown` listener in the same module as a `[popover="auto"]` target. |
| no-starting-style-on-transitioned-popover | moderate | popover transition without @starting-style | CSS · no · `[popover]` / `dialog` selector with `transition` but no matching `@starting-style` block. |
| motion-no-reduced-motion-guard | moderate | panel motion without a reduce override | CSS · no · `transition` or `animation` on `[popover]` / `dialog` / `.modal` class without `@media (prefers-reduced-motion: no-preference)` wrapper. |
| anchor-name-no-supports | moderate | anchor positioning outside @supports | CSS · no · `anchor-name` / `position-anchor` declared outside an `@supports (anchor-name: --x)` block. |
| backdrop-filter-on-opaque-fill | moderate | blur behind an opaque fill | CSS · no · `backdrop-filter` on a selector whose same-rule `background` has alpha ≥ 0.9 (or is a hex/named opaque color). The blur is imperceptible and costs a compositor layer + per-frame blur eval. Deriving from the goneidle.com modal-stutter fix (2026-04-19): `.modal { background: rgba(2,3,7,0.96); backdrop-filter: blur(10px); }` — removing the filter and bumping to opaque was visually identical and fixed modal video FPS. |
| fixed-nav-backdrop-filter-under-modal | moderate | fixed blurred nav under a modal | CSS+DOM · no · Element matches `position: fixed` + `backdrop-filter` AND the document contains a `[z-index >= 100]` modal/dialog that doesn't hide the nav when open. Fixed `.nav` with `blur(16px)` stays layer-promoted under a full-viewport modal, re-evaluating per paint. Fix: `body:has(.modal.on) .nav { display: none }` or equivalent. |
| z-index-over-budget | minor | z-index above surfaces.zIndexMax | CSS · yes · `z-index > surfaces.zIndexMax` (default 100). Candidate for Popover API / `<dialog>` replacement. |
| transition-all-on-popover | minor | transition: all on a popover or dialog | CSS · no · `transition: all` on `[popover]` / `dialog`. |
| exit-not-faster-than-enter | minor | panel closes slower than it opens | CSS · no · Computed enter vs exit animation duration — exit ≥ enter. Heuristic; confidence-tagged. |
| stale-inset-area | minor | inset-area instead of position-area | CSS · no · `inset-area` keyword (renamed to `position-area`). |
| fixed-max-height-no-overflow | minor | px max-height without overflow | CSS · no · `max-height: <px>` on panel-like element without `overflow: auto`. |
| motion-duration-off-token | minor | duration off every brand token | CSS · yes · Panel `transition-duration` deviates >25% from `brand.motion.duration.short\|medium\|long`. Only runs if `brand.motion.duration` set. |
| focus-trap-library-near-dialog | minor | focus-trap library next to native dialog | JS · no · `focus-trap` / `react-focus-lock` import and any `<dialog open>` usage. |
| custom-escape-on-dialog-popover | minor | manual Escape handler for dialog or popover | JS+DOM · no · Custom `keydown` Escape handler on a `<dialog>` / `[popover]`. |
| inert-with-showmodal | minor | manual inert next to showModal() | DOM · no · `[inert]` on `<body>`/main landmark while a `<dialog open>` is in the tree. |

## Mobile

| Rule | Severity | Flags | Detection in the design spec (v0.1: method · reads brand · condition) |
|---|---|---|---|
| non-passive-touch-listener | critical | root touch listener with passive: false | JS · no · `touchstart`/`touchmove` listener with explicit `{ passive: false }`. |
| scroll-hijack | critical | root listener that always calls preventDefault() | JS · no · `e.preventDefault()` called inside a document- or window-level `wheel` / `touchmove` handler. |
| uses-vh-without-dvh | serious | 100vh height without a dvh or svh fallback | CSS · no · `100vh` / `min-height: 100vh` in a rule with no sibling `dvh` or `svh` declaration. |
| fixed-bottom-no-safe-area | serious | fixed bottom bar ignores the safe area | DOM · no · Element with `position: fixed; bottom: 0` and no `env(safe-area-inset-bottom)` in padding/margin. |
| tap-target-under-minimum (d) | serious | target under 24px (or targets.minTapPx) | DOM · yes · Interactive element computed bounding box < `targets.minTapPx` × `targets.minTapPx` (default 24 per WCAG 2.2 SC 2.5.8). Dynamic-only. |
| user-scalable-no | serious | viewport meta blocks zoom | HTML · no · Viewport meta contains `user-scalable=no` or `maximum-scale=1` (WCAG 1.4.4 fail). |
| viewport-meta-missing | serious | no width=device-width viewport meta | added after v0.1 (see below) |
| hover-only-affordance | serious | content revealed only by :hover | CSS · no · `:hover` rule toggles `display`/`visibility`/`opacity` with no matching `:focus-visible` or click state. |
| carousel-no-scroll-snap | moderate | horizontal carousel without scroll snap | CSS · no · `overflow-x: auto` container with children sized as a row but no `scroll-snap-type`. Heuristic. |
| modal-no-overscroll-behavior | moderate | modal scroll chains to the page | CSS · no · `role="dialog"`/`[aria-modal="true"]` container without `overscroll-behavior: contain`. |
| push-permission-no-display-mode-guard | moderate | push permission outside an installed app | JS · no · `Notification.requestPermission()` not gated on `matchMedia('(display-mode: standalone)').matches` (silently fails on iOS when not installed). |
| double-tap-js-override | moderate | double-tap timer or FastClick | JS · no · JS `touchend` handler that calls `preventDefault()` on second tap within 300 ms (should use `touch-action: manipulation`). Heuristic. |
| fixed-header-vh-sized | minor | fixed or sticky element sized in vh | CSS · no · `position: fixed`/`sticky` header sized in `vh` (jumps with iOS URL bar). |
| env-safe-area-without-viewport-fit-cover | minor | env() insets without viewport-fit=cover | HTML+CSS · no · Any `env(safe-area-inset-*)` in CSS but `<meta name="viewport">` lacks `viewport-fit=cover`. |
| pwa-no-apple-touch-icon | minor | installable page without a 180px icon | HTML · no · `<link rel="apple-touch-icon">` absent or image < 180×180. |
| missing-interactive-widget | minor | keyboard covers a fixed bottom text field | HTML+DOM · no · Viewport meta lacks `interactive-widget` and the page has a `position: fixed; bottom: …` form input. |
| webkit-overflow-scrolling-touch | minor | dead -webkit-overflow-scrolling | CSS · no · Dead `-webkit-overflow-scrolling: touch` declaration. |

## How the rules avoid false positives

These keep false positives down; each has tests with near misses.

- Transitions: body `onunload` and `onbeforeunload` properties count as window listeners. `vta-no-feature-check` follows one level of helper function whose call sites are all guarded. `vta-no-reduced-motion-guard` accepts a script guard (a script that reads `prefers-reduced-motion` and calls `startViewTransition` or `skipTransition`) and ignores durations of 1 ms or less; a global `*` reduce reset does not count, because `*` does not match `::view-transition` pseudo-elements. `vta-duplicate-names` resolves the cascade per element and per media condition set before grouping names, and under `--dynamic` confirms duplicates from rendered boxes. `speculation-rules-csp-gap` treats `'strict-dynamic'` as disabling `'unsafe-inline'` and prints the sha256 source to add, hashed over the element text the browser hashes.
- INP: the passive-listener rule treats any cancel (`preventDefault()`, `returnValue = false`, `return false` in attribute handlers) and an event passed to other code as a possible cancel. `click-handler-forced-layout` also flags a read and a write inside the same loop iteration. `scroll-listener-animates-transform` follows `requestAnimationFrame` hops and skips discrete toggles. `framework-hydration-on-static-page` needs real hydration calls, not text mentions.
- Panels: the z-index rules skip skip links and screen-reader text revealed on focus. `motion-no-reduced-motion-guard` ignores opacity and color-only fades (WCAG 2.3.3 is about motion). `menu-no-arrow-keys` passes when any script handles the arrow keys. The @starting-style, `transition: all` and `max-height` rules look at the selector subject, so `dialog .btn` and `[popovertarget]` invokers are not panels.
- Mobile: `viewport-meta-missing` also reads a viewport meta that scripts inject. `tap-target-under-minimum` ignores visually hidden 1x1 targets, checkboxes and radios, and links inside running text. `hover-only-affordance` accepts `:focus-within`, click-state classes and `(hover: none)` alternatives, including utility-class equivalents on the same element.


## Why some severities are lower than the original design

| Rule | Spec | 1.0 | Why |
|---|---|---|---|
| `non-passive-scroll-listener` | critical | moderate | Calibration. Root touch listeners are passive by default, so what is left (element listeners, or a root wheel listener with `passive: false` that never cancels) only delays scrolls that start on that element. It fired on 6 of 25 well-built sites, all in library code. Root opt-outs stay critical in `non-passive-touch-listener` and `scroll-hijack`. |
| `click-handler-forced-layout` | serious | moderate | Heuristic source analysis. |
| `scroll-listener-animates-transform` | serious | moderate | Heuristic; a scroll-driven CSS animation is an improvement, not a correctness fix. |
| `requestidlecallback-no-timeout` | moderate | minor | Often intentional for work that can wait. |
| `env-safe-area-without-viewport-fit-cover` | serious | minor | Calibration. Without `viewport-fit=cover` the browser keeps content inside the safe area, so the insets are dead code rather than a layout bug (4 of 25 sites, all harmless). |
| `z-index-over-budget` | moderate | minor | Calibration. With the default budget of 100 it flagged 16 of 25 sites (Bootstrap and design-system scales start at 1000). `z-index-literal-smell` keeps the 9999-style literals at moderate. |
| `fixed-header-vh-sized` | moderate | minor | vh follows the large viewport, so a fixed header sized in vh is a little taller than intended while the toolbar shows; it rarely hides content. |


## Rules considered and not shipped

The upstream catalog had 72 candidates; 65 ship. Not shipped, with the reason (useful when someone asks "why didn't it catch X"):

- `prefer-pageshow-for-restore`: nothing static can tell which init code must re-run after a restore, and most correct pages have no pageshow listener. `bfcache-not-restored` covers the measurable part.
- `close-idb-on-pagehide`: contradicted by measurement. Chromium 153 restored pages holding a Web Lock and an open BroadcastChannel.
- `sync-large-json-parse`: payload size is unknown statically; `loaf-long-script` shows the real cost with attribution.
- `combobox-focus-in-listbox`: needs a scripted open of each combobox; a candidate for a later dynamic probe.
- `video-missing-gpu-hint-in-modal`: no authoritative source; Chromium already composites video in its own layer.
- `tap-targets-spacing-under-24`: merged into `tap-target-under-minimum`, which applies the WCAG 2.5.8 spacing exception.
- `missing-touch-action-manipulation`: with `width=device-width` (enforced by `viewport-meta-missing`) no current engine has the 300 ms tap delay.
- `pwa-manifest-no-display-override`: `display_override` is optional, so the rule would flag every correct PWA.
- `sw-no-fetch-handler`: Chromium dropped the fetch-handler install requirement, and a no-op fetch handler slows navigations.

Added (2): `no-sync-xhr` (inp, serious) and `viewport-meta-missing` (mobile, serious).

Added beyond the original design: `no-sync-xhr` (inp, serious) and `viewport-meta-missing` (mobile, serious). `missing-webvitals-onINP` ships as `missing-webvitals-oninp` (lowercase id pattern).

## Calibration on real sites

The static pass ran over `examples/page.html`, `demos/storyboard/index.html`, the og-card template, every runtime-ux fixture, and 25 public pages fetched on 2026-09-22: web.dev, developer.mozilla.org, developer.chrome.com, gov.uk, nodejs.org, svelte.dev, astro.build, github.com, w3.org, css-tricks.com, smashingmagazine.com, en.wikipedia.org, news.ycombinator.com, bbc.com/news, react.dev, vuejs.org, tailwindcss.com, getbootstrap.com, apple.com, stripe.com, vercel.com, theverge.com, python.org, nextjs.org and docs.github.com. Changes made:

1. `menu-no-arrow-keys` goes to review when a script loads more scripts at run time (a `createElement('script')` loader, or `import()` of a computed specifier). web.dev and developer.chrome.com build their menus from JavaScript loaded that way.
2. `hover-only-affordance` goes to review when no element in the page HTML (or the rendered DOM) matches the revealed target, when every match is empty (no text, controls or media), when the reveal sits inside a link or button that a tap still reaches, or when it reveals `::before` or `::after` content. Cases: plugin CSS for markup the page lacks (css-tricks.com), a "View Theme" hint inside card links (astro.build), and decorative pseudo-elements (react.dev).
3. `uses-vh-without-dvh` goes to review when no element in the page uses the rule (framework utilities such as Bootstrap's `.vh-100` and unused Tailwind classes) or every match is an empty box (backdrops, decorative lines). A dvh utility on the same element now counts only when it wins the cascade.
4. `no-starting-style-on-transitioned-popover` accepts a keyframe animation on the open state as the entry animation (vercel.com and nextjs.org dialogs).
5. `settimeout-zero-as-yield` skips a call followed by `return`, `throw` or `break` out of the loop, which schedules one task rather than one per iteration (svelte.dev tooltip code).
6. The three severity changes marked "Calibration" in the table above.

After these changes 8 of the 25 sites fail the gate. The remaining blocking findings were reviewed: `uses-vh-without-dvh` on `body`, app shells and sticky panels that exist on the page (7 sites), a `width=1120` viewport (en.wikipedia.org) and `maximum-scale=1` (vercel.com). The 100vh findings are the pattern this spec was written for, so the rule stays serious.
