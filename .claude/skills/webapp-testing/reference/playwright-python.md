# Playwright (Python) engine — patterns and pitfalls

Read this when you write a Playwright script for the `playwright` engine (SKILL.md § 2).

## Install

```bash
python -m pip install playwright
python -m playwright install chromium        # browser binary (~150 MB), once per machine
# Linux CI without system libs: python -m playwright install --with-deps chromium
```

Check: `python -c "from playwright.sync_api import sync_playwright as s; b=s().start().chromium.launch(); print(b.version)"`.
Node users can use `npx playwright` with the same API names in camelCase; the patterns below carry over.

## Script skeleton

Servers are managed by `scripts/with_server.py`, so the script contains only browser logic:

```python
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)   # always headless for unattended runs
    try:
        page = browser.new_page()
        page.goto("http://localhost:5173")         # server already running and ready
        page.wait_for_load_state("networkidle")    # CRITICAL on dynamic apps: let JS execute
        # ... automation logic ...
    finally:
        browser.close()                            # always close, even when an assertion fails
```

- Use `sync_playwright()` for plain scripts; `async_playwright()` only inside existing asyncio code.
- `try/finally` (or `with browser:`) guarantees the browser closes; a crashed script otherwise leaks a Chromium.
- `headless=False` plus `slow_mo=250` only when a human wants to watch.

## Reconnaissance-then-action

1. **Inspect the rendered DOM** after the page settles:
   ```python
   page.screenshot(path=str(out / "inspect.png"), full_page=True)   # then open the image
   html = page.content()                                             # rendered HTML (grep it; do not dump it whole)
   page.locator("button").all()                                      # enumerate candidates
   print(page.locator("body").aria_snapshot())                       # ARIA YAML: roles + names, compact (Playwright 1.49+)
   ```
   `examples/element_discovery.py` does this for buttons, links and inputs in one run.
2. **Identify selectors** from what was actually rendered — never from guesses about the source.
3. **Execute actions** with the discovered selectors, then **verify** the result (step 4 of SKILL.md).

## Selectors (most to least robust)

| Prefer | Example | Why |
|---|---|---|
| Role + name | `page.get_by_role("button", name="Save")` / `role=button[name="Save"]` | matches what users and screen readers see |
| Label / placeholder | `page.get_by_label("Email")` | survives markup refactors |
| Test id | `page.get_by_test_id("submit")` / `[data-testid=submit]` | explicit contract |
| Text | `text=Dashboard`, `page.get_by_text("Dashboard")` | readable; breaks on copy changes |
| ID / CSS | `#email`, `form button[type=submit]` | fine for stable markup |
| Avoid | `div:nth-child(3) > span` | breaks on any layout change |

Bad × good:

```python
page.click("div.sc-1x9 > div:nth-child(2) button")          # bad: generated class + position
page.get_by_role("button", name="Add to cart").click()      # good
```

## Waiting

| Situation | Use |
|---|---|
| After `goto` on a SPA | `page.wait_for_load_state("networkidle")` |
| An element appears | `page.wait_for_selector("#chart", state="visible", timeout=5000)` |
| Assert a final state | `expect(locator).to_have_text(...)` / `.to_be_visible()` / `expect(page).to_have_url(...)` (auto-retry) |
| A request finishes | `with page.expect_response("**/api/items") as r: page.click(...)` |
| Navigation from a click | `with page.expect_navigation(): page.click(...)` |
| Last resort | `page.wait_for_timeout(500)` — fixed sleeps make tests slow and flaky |

`networkidle` never settles on pages with long polling, WebSockets or analytics beacons; there, wait for a
selector or a response instead. Playwright actions (`click`, `fill`) already auto-wait for the element to be
actionable — unlike Puppeteer/dev-browser, where `click` does not wait.

## Logs, errors, network

- `page.on("console", ...)` for `console.*`; `page.on("pageerror", ...)` for uncaught exceptions (they do not
  reach `console`). Register **before** `goto`. `examples/console_logging.py` saves both and exits 1 on errors.
- `page.on("requestfailed", lambda r: print(r.url, r.failure))` and `page.on("response", ...)` with
  `r.status >= 400` catch broken API calls the UI hides.
- `context.tracing.start(screenshots=True, snapshots=True)` … `context.tracing.stop(path="trace.zip")` and
  `python -m playwright show-trace trace.zip` give a step-by-step replay of a failing run.

## Static HTML

Read the file to find selectors first. Then open it with `Path(file).resolve().as_uri()` — `f"file://{path}"`
is wrong on Windows. See `examples/static_html_automation.py` (runs against `examples/sample_form.html`).
If the page loads modules or fetches JSON, `file://` blocks them: serve the folder with
`python scripts/with_server.py --server "python -m http.server 8000 --directory DIR" --port 8000 -- ...`.

## State, auth, viewports

- Log in once, save `context.storage_state(path="auth.json")`, reuse with `browser.new_context(storage_state="auth.json")`.
  Keep `auth.json` out of git.
- Mobile check: `browser.new_context(**p.devices["iPhone 13"])`; desktop default is 1280×720.
- Dialogs: Playwright auto-dismisses `alert/confirm`; handle with `page.on("dialog", lambda d: d.accept())` before the action.
- Self-signed HTTPS: `browser.new_context(ignore_https_errors=True)`.

## Output paths

Never hard-code `/tmp` or `/mnt/user-data/outputs`: take the output directory as an argument and default to
`tempfile.gettempdir()`, as the examples do. Print every artifact path so the caller can open it.
