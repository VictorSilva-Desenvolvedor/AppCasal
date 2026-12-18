---
name: webapp-testing
description: "Use to drive a real browser against a web app and prove it works: start the dev server(s), navigate, click, fill forms, log in, read console errors and failed requests, take screenshots, extract data, and assert the result. Two engines: one-shot Python Playwright scripts (with a bundled server-lifecycle helper, any OS) and the dev-browser CLI for persistent named pages, ARIA snapshots with clickable refs, attaching to your own Chrome, and MCP. Use for checking a frontend change in the real app, debugging UI behavior, reproducing a bug in the browser, or automating a browser workflow. Triggers: 'test the web app', 'check it in the browser', 'open localhost', 'go to [url]', 'click on', 'fill out the form', 'take a screenshot', 'show me the console errors', 'log into the site', 'scrape this page', 'automate the browser', 'does the button work', 'e2e smoke test'."
license: "Apache-2.0 (Playwright part, anthropics/skills) and MIT (dev-browser part); see LICENSE-*.txt"
compatibility: "Python 3.8+ for scripts/with_server.py (stdlib only). Playwright engine: pip install playwright + playwright install chromium (Windows, macOS, Linux). dev-browser engine: npm install -g dev-browser (macOS and glibc Linux only; WSL2 on Windows)."
---

# Web App Testing

Drive a real browser against the app, **look before you act, and verify with evidence**. A test is done when you
can show the state that proves it (a URL, a text, an empty console-error list, a screenshot you opened) — not when
the script exits 0.

## 1. When to use this skill (and when not)

| You want to… | Use |
|---|---|
| Check that a feature works, a form submits, a flow completes, console is clean | **this skill** |
| Record a narrated or captioned product walkthrough video | the `video-demo` skill (it may use this skill's server helper) |
| Make the interface look better: design direction, polish, typography, critique and fix | the `impeccable` skill |
| Review the visual quality of a finished screen (spacing, hierarchy, consistency) | the `ui-reviewer` skill |

This skill answers "does it work?"; the others answer "does it look and read well?" and "show it to people".
A visual review can start from screenshots taken here.

## 2. Choose the engine

```
Task → Is it a static HTML file?
  ├─ Yes → read the HTML to find selectors → Playwright script on a file:// URL
  │         └─ selectors missing / JS builds the DOM → treat as dynamic (below)
  └─ No (dynamic app) → is the server running?
        ├─ No  → python scripts/with_server.py --help, then wrap your script with it
        └─ Yes → reconnaissance-then-action (§ 3)

Then pick the engine:
  one-shot check, CI-able, Windows, or a test file to keep  → playwright   (reference/playwright-python.md)
  many small exploratory steps, state kept between calls,
  a login that must persist, the user's own Chrome, MCP    → dev-browser  (reference/dev-browser.md)
```

| | `playwright` (Python) | `dev-browser` (CLI) |
|---|---|---|
| Install | `pip install playwright` + `python -m playwright install chromium` | `npm install -g dev-browser` (+ `dev-browser install` if no Chrome) |
| OS | Windows, macOS, Linux | macOS, glibc Linux (WSL2 on Windows) |
| State between runs | none (each script launches and closes a browser) | named pages and profiles persist; ~15 ms per call |
| Find elements | screenshot, `page.content()`, locators, `aria_snapshot()` | `page.snapshot()` ARIA tree with refs `ref/e12`, incremental diffs |
| Actions wait? | yes, auto-wait | **no** — `waitForSelector` first |
| Best for | repeatable checks, test files, CI | exploration, multi-step flows, real logins, MCP-only agents |

Neither installed? Ask before installing; Playwright is the smaller default. If nothing can be installed, say
the browser check was not run — do not claim the UI works from reading code.

## 3. Workflow

1. **Get the app serving.** Server not running → do not start it in the background by hand; wrap the check:
   ```bash
   python scripts/with_server.py --help                       # run it; do not read its source first
   python scripts/with_server.py --server "npm run dev" --port 5173 -- python check.py
   python scripts/with_server.py \
     --server "cd backend && python server.py" --port 3000 \
     --server "cd frontend && npm run dev" --port 5173 \
     -- python check.py
   ```
   It starts servers in order, waits until each port accepts connections (`--timeout`, default 30 s), runs your
   command, returns its exit code, and stops every server **and its child processes** (Windows included).
   A server that dies early fails fast with the tail of its log. Port already busy → it stops with an error
   unless you pass `--reuse`. dev-browser can also run inside it: `-- dev-browser run check.js`.
   *Done when:* "All N server(s) ready" printed and your command ran.
2. **Look (reconnaissance).** Navigate, let the page settle, then inspect the *rendered* state:
   - playwright: `page.wait_for_load_state("networkidle")`, then screenshot / `aria_snapshot()` / locators
     (`examples/element_discovery.py` lists buttons, links, inputs and saves a screenshot).
   - dev-browser: `page.waitForLoad()`, then `(await page.snapshot({ interactive: true, track: "x" })).full`.
   *Done when:* you can name the selector or ref of every element you will touch, from what you saw.
3. **Act** with the discovered selectors: role/label/test-id selectors over CSS paths; dev-browser refs from the
   latest snapshot only.
4. **Verify with the cheapest check that answers the question**: url/title < text of one element < incremental
   snapshot < full snapshot < screenshot. Assert, do not eyeball: `expect(locator).to_have_text(...)` in Playwright,
   return `({ url, heading, errors })` in dev-browser. Always collect console errors and uncaught exceptions
   (`examples/console_logging.py` exits 1 when there are any; dev-browser prints them as `[page:NAME] error:`).
   *Done when:* every claim in your report has a printed value or an opened screenshot behind it.
5. **Clean up.** Close the Playwright browser (`try/finally`); `browser.closePage(name)` / `dev-browser stop` for
   long dev-browser sessions; `with_server.py` stops servers itself.
6. **Report**: what was exercised, the evidence (values, screenshot paths), console errors found, and anything
   not checked (e.g. "mobile viewport not tested").

## 4. Rules that prevent most failures

- **Wait for the app before inspecting.** ❌ reading the DOM right after `goto` on a SPA; ✅
  `wait_for_load_state("networkidle")` (Playwright) or `waitForLoad()` (dev-browser). Pages with polling or
  WebSockets never go network-idle — wait for a selector or a response instead.
- **Selectors come from the rendered page,** not from guessing at the source. Re-inspect after navigation; in
  dev-browser refs reset on navigation — re-snapshot.
- **Use the bundled scripts as black boxes.** Run `--help`, then call them; read the source only if you must
  customize. They exist to keep your context small.
- **Headless for unattended runs** (Playwright `headless=True`, dev-browser `--headless`); headed only when a
  human watches. In dev-browser, headed and headless are different profiles — a login in one is absent in the other.
- **Waits have timeouts and are conditional.** `wait_for_selector`, `expect`, `waitForSelector(sel, { visible: true,
  timeout })`; fixed sleeps (`wait_for_timeout`) only as a last resort.
- **Output paths are arguments,** defaulting to the system temp dir; never hard-code `/tmp`. Print each artifact path
  and open screenshots you rely on.
- **Secrets stay out of scripts and logs**: read them from env or a file (`readFile("pw.txt")` in dev-browser),
  keep `auth.json` / storage state out of git.
- **One script per named page at a time** (dev-browser): two scripts on one page interleave.

## 5. Red flags — stop and re-check

- "The script ran without errors, so the feature works" — no assertion was made.
- A selector like `div:nth-child(3) > span` or a generated class name.
- Clicking coordinates read from a full-page screenshot.
- Screenshot taken but never opened; console never captured.
- `time.sleep(5)` / `wait_for_timeout(5000)` to "fix" flakiness.
- A server started with `&` and never stopped, or a port left busy for the next run.
- Dumping `page.content()` or a full snapshot of a big page into the conversation.

## 6. Files

- `scripts/with_server.py` — server lifecycle helper (stdlib; Windows/macOS/Linux). Tests: `python -m unittest
  discover -s scripts -p "test_*.py"`.
- `examples/element_discovery.py` — discover buttons, links, inputs; full-page screenshot.
- `examples/static_html_automation.py` — `file://` URL (portable), interact, submit, assert; runs against
  `examples/sample_form.html` by default.
- `examples/console_logging.py` — capture console + uncaught errors during interaction, save to a log, exit 1 on errors.
- Read `reference/playwright-python.md` when writing a Playwright script (install, skeleton, selectors table, waits,
  network/trace, auth state, viewports).
- Read `reference/dev-browser.md` when using dev-browser (install and platforms, look→act→verify, script runtime and
  ASI trap, pages/profiles, snapshot and refs, shots and coordinates, waits, forms, errors and exit codes, output cap
  and `--json`, attaching to your Chrome, config, MCP, recipes).

## 7. Verify this skill worked

```bash
python scripts/with_server.py --server "python -m http.server 8765 --directory examples" --port 8765 \
  -- python examples/console_logging.py http://localhost:8765/sample_form.html "Click Me"
```

Expected: "All 1 server(s) ready", `Console: [log] form revealed`, "0 errors", "All servers stopped", exit 0.
`python examples/static_html_automation.py` must print "Static HTML automation completed".
