# dev-browser engine — persistent named pages, ARIA snapshots with refs

Read this when you use the `dev-browser` engine (SKILL.md § 2): multi-step exploration, logins that must
persist, attaching to the user's own Chrome, or MCP. dev-browser is an external program
([SawyerHood/dev-browser](https://github.com/SawyerHood/dev-browser), MIT; this guide describes v1.x, the
Puppeteer/Bun implementation). Its built-in `dev-browser --help` is the source of truth for the installed
version — when it disagrees with this file, trust `--help`.

## Install

```bash
npm install -g dev-browser    # or: bun add -g dev-browser; the first run downloads the binary if install scripts were blocked
dev-browser install           # only if a run says "No Chrome found" (Chrome for Testing, ~150 MB)
dev-browser --version
```

- The release binary bundles Bun and Puppeteer; Node is not needed after install.
- **Platforms: macOS and glibc Linux. Windows and musl Linux are not supported yet** — on Windows use WSL2, or use
  the `playwright` engine instead.
- Blocked lifecycle scripts: `npm rebuild -g dev-browser`, `pnpm approve-builds -g dev-browser`, or
  `bun pm -g trust dev-browser`. Private mirror: `DEV_BROWSER_DOWNLOAD_BASE`; own binary: `DEV_BROWSER_SKIP_DOWNLOAD=1`.
- Snap Chromium (Ubuntu `/snap/bin`) cannot read `~/.dev-browser/v1`: run `dev-browser install` or set
  `DEV_BROWSER_CHROME` to a deb / Chrome for Testing binary.
- Upstream also ships its own skill (`dev-browser install-skill --claude|--codex|--agents`, all three without a
  flag) and a legacy Claude Code plugin (`/plugin marketplace add sawyerhood/dev-browser`, then
  `/plugin install dev-browser@sawyerhood/dev-browser`, restart). This skill already covers both; install them
  only if you want upstream's text verbatim.
- Upgrading from 0.2 (Playwright/QuickJS): state moved to `~/.dev-browser/v1`. `doobie stop` then
  `dev-browser migrate-from-doobie` copies config, profiles, page maps, downloaded Chrome, saved files and
  launch prefs from `~/.doobie` (or `DOOBIE_HOME`) without touching the source or overwriting v1 state. 0.2
  scripts must replace `snapshotForAI()` / `getByRef()` with `snapshot()` / `ref/eN`; `page.cua` and
  `page.domCua` are gone (use `page.mouse` + `shot`). Old 0.2 profiles in `~/.dev-browser` are incompatible.

### Allow it without permission prompts (optional)

Claude Code: add `"Bash(dev-browser *)"` to `permissions.allow` in `.claude/settings.json` (one project) or
`~/.claude/settings.json` (all). Do this only where you trust the scripts: each script runs in a fresh
`node:vm` context, which isolates globals but is **not a security sandbox**. Other agents: use their
command allowlist, or keep approving per call.

## Usage

```
dev-browser [flags] < script.js         script from stdin (heredoc)
dev-browser [flags] -e 'code'           inline code
dev-browser [flags] run FILE            script file
dev-browser pages | browsers | status | stop [NAME] | install [--force] | install-skill [--claude|--codex|--agents]
dev-browser chrome [--profile NAME] [--port N] [--chrome PATH] [--headless] [--list] [URL]
dev-browser help [topic]    topics: quickstart workflow scripts pages snapshot refs screenshots waiting forms
                            errors output connect chrome config migration json mcp examples tips
```

| Flag | Meaning |
|---|---|
| `-b, --browser NAME` | persistent named profile (default `default`), `~/.dev-browser/v1/browsers/NAME` |
| `-c, --connect [URL]` | attach to a running Chrome: bare = auto, `PORT`, `host:PORT`, `http://…`, `ws://…`, `unix:/path` (or `pipe:NAME`) |
| `--headless` / `--headed` | headless is 1280×720; headed (default) uses `viewport: null`; `--headed` overrides config |
| `--ignore-https-errors` | accept self-signed certs (own instance + profile dir) |
| `-t, --timeout S` | one deadline for connect + script + teardown (default 30, ≥ 1) |
| `--json` | NDJSON frames on stdout |
| `--idle-timeout D` | close a launched browser after D idle: `30s`, `5m`, `1h`, ms, `0` = never (default 30m) |
| `--quiet-page` | do not print page console errors/warnings/exceptions/dialogs |
| `--no-cap` | do not cap stdout at 50k chars |
| `-h` / `-V` | help / version |

Flags accept `--flag=value`, before or after the subcommand, except: everything after
`install`/`install-skill`/`chrome` belongs to it; `stop NAME` and `help TOPIC` take their argument immediately.
A TTY with no script prints help (exit 2). First run starts a daemon + Chrome (~0.5 s, cold ~280 ms in upstream
benchmarks); later runs reuse both (~15 ms).

## Workflow: look → act → verify, one decision per call

```bash
dev-browser <<'EOF'
const page = await browser.getPage("main");        // named page: persists across runs, created on first use
await page.goto("https://example.com");            // waits for domcontentloaded (not load) by default
(await page.snapshot({ interactive: true, track: "main" })).full
EOF
dev-browser -e 'const p = await browser.getPage("main"); await p.click("ref/e6"); await p.waitForLoad(); p.url()'
dev-browser -e 'const p = await browser.getPage("main"); (await p.shot()).path'   # then open the image
```

1. **Look**: print `(await page.snapshot({ interactive: true, track: "main" })).full` (interactive first on big pages).
2. **Act**: `page.click("ref/e12")`, `page.fill("ref/e7", "text")`, or `page.ref("e12")` for an ElementHandle.
3. **Verify**: print `.incremental` from the same track name **and the same options** — a diff of only what changed —
   plus `page.url()`.

- Batch look/act/verify in one script when the target is known; split when you must read output to decide.
- End every script by returning only what the next decision needs (url, title, a diff, one value). Never dump HTML.
- **Cheapest state check wins:** url/title < incremental snapshot < interactive snapshot < full snapshot < screenshot.
  Do not take both a snapshot and a screenshot by default.
- Named pages persist: do not re-navigate; `getPage("checkout")` resumes where the last script (or failure) stopped.
- A failed script leaves the page where it stopped; the error prints `[page NAME] url "title"` so you can resume.
- Never assume page structure: snapshot first. Known pages with stable CSS selectors may skip the snapshot.

## Script runtime

- Your code is the body of one async function in a fresh `node:vm` context inside the warm daemon, with real
  Puppeteer objects. Top-level `await` and `return x` work; if the last statement is an expression, its value is
  the result (a promise there is awaited, so `page.title()` alone prints the title). Code never runs twice.
- **ASI trap: end lines with semicolons.** A line starting with `(` or `[` continues the previous one:
  `const p = await browser.getPage("m")` + newline + `(await p.shot()).path` runs `getPage("m")(...)` →
  `ReferenceError: Cannot access 'p' before initialization`. Return objects as `({ a, b })` (a trailing
  `{ a: 1 }` is detected too, but parens are always safe).
- Result printing: `undefined` → nothing; string → raw; else pretty JSON. Map → object, Set → array, Error →
  `Name: message`, bigint → string; Puppeteer objects as `[ElementHandle]` / `[Page url]`. Non-serializable values
  (HTTPResponse from goto, DOM nodes, circular) print `{}` or nothing — return `.textContent`, attributes or
  `response.status()` instead. `console.log(JSON.stringify(x))` is the reliable structured output.
- `console.log/info/debug/table/dir` → stdout, live; `console.warn/error` → stderr.
- Globals: `browser`, `console`, `saveFile(name, data) → path`, `readFile(name) → string` (both jailed to
  `~/.dev-browser/v1/tmp`, names `[A-Za-z0-9._-]` only), `fetch`, `URL`, `URLSearchParams`, `Buffer`,
  `TextEncoder/Decoder`, `atob/btoa`, `crypto`, `performance`, `structuredClone`, `queueMicrotask`, timers,
  `AbortController/AbortSignal`, `Blob`, `FormData`, `Headers`, `Request`, `Response`.
- Not available: `require`, `import/export` (SyntaxError with a hint), `process`, `fs`, `page.waitForTimeout`
  (use `await new Promise(r => setTimeout(r, ms))`). Syntax errors cost no browser time. **Unhandled promise
  rejections are not reported: await your promises.**
- Inside `page.evaluate(...)` write plain browser JS: no TypeScript, no dev-browser globals, no closures over script
  variables — pass values as arguments: `page.evaluate((n) => ..., n)`.
- Timeouts: `--timeout` (30 s) is one absolute deadline → exit 124 `TimeoutError: Timed out after 30s (deadline)`
  (+ ` while in page.waitForSelector("#x")`). After it the script is a zombie: page/handle/frame calls reject
  (`script deadline passed`), timers and listeners are cleared. The deadline fires between awaits only; an infinite
  synchronous loop is ended by the client watchdog, which restarts the daemon and its Chrome (named pages lost).
  In-script waits default to 5 s (navigation 15 s); override per call with `{ timeout }`.
  `setDefaultTimeout`, `setDefaultNavigationTimeout` and `setRequestInterception(true)` are undone when a script ends.
- Concurrency: scripts may run in parallel; launch/connect, page creation and input on different tabs of one browser
  are serialized (bring-to-front lock). **Two scripts on one named page interleave: never run them in parallel.**

## Pages and browsers

| Call | Behavior |
|---|---|
| `browser.getPage(name)` | get-or-create a named tab; mapping in `~/.dev-browser/v1/pages/`, survives daemon restarts while Chrome lives; a closed tab is recreated |
| `browser.getPage(targetId)` | attach any open tab by its 32-hex CDP target id (from `listPages` / `dev-browser pages`) |
| `browser.newPage()` | anonymous tab, **not** auto-closed — close it yourself; prefer `getPage(name)` |
| `browser.listPages()` | `[{ id, name (or null), url, title }]`, one CDP call |
| `browser.closePage(name)` | close and forget; anonymous/attached: `(await browser.getPage(id)).close()` |

- Use descriptive names (`login`, `checkout`), not `page1`; reuse them across scripts.
- Names are per browser key (`default`, `default:headless`, `work`, `cdp:ws://...`) and die with that browser.
  **Headed and headless are two Chromes with separate profiles (`profile` vs `profile-headless`): logins do not
  carry over.** `-b NAME` is a separate Chrome with its own cookies — use it to isolate logins or parallel work.
- `dev-browser browsers` lists browsers; `dev-browser pages` lists tabs (with `-b`/`--connect` it launches/attaches
  that browser and lists only its tabs); `dev-browser stop NAME` closes one (profile kept; exit 1 if none matched; a
  running script fails with `BrowserStoppedError`); `dev-browser stop` closes all and exits the daemon.
- Restored-session tabs are closed at relaunch. Idle launched browsers close after `--idle-timeout` (only scripts
  reset the clock, not `pages`/`status`); the daemon exits 15 min after its last browser and restarts on the next call.
  Profiles, cookies and logins stay on disk.
- Background tabs are brought forward automatically when acted on; a long action (`type({ delay })`) delays other tabs.
  Popups and `page.browser().newPage()` get the helpers too.
- Downloads (launched browsers) land in `~/.dev-browser/v1/tmp/downloads/<name>`; `goto()` of an attachment URL
  throws `net::ERR_ABORTED` although the file still lands. Attached browsers keep Chrome's download dir.

## Snapshot

`await page.snapshot(opts?)` → string, or `{ full, incremental }` when `track` is set.
Options: `scope` (`"e12"` or CSS), `interactive`, `depth`, `track`, `boxes`, `urls` (default true), `maxChars`
(default 20000), `frames` (default true).

```yaml
- heading "Sign in" [level=1] [ref=e2]
- textbox "Email" [ref=e3]
- button "Continue" [ref=e4]
- generic "Toggle" [ref=e7] [cursor=pointer]     # clickable non-control
- link "Forgot password?" [ref=e5]:
  - /url: /reset
- checkbox "Remember me" [checked] [ref=e6]       # also [disabled] [expanded] [pressed] [selected] [active]
- iframe [ref=e9]: button "Pay" [ref=f1e5]        # all origins inlined; inaccessible: [unavailable]
- text: Plain text nodes appear like this
```

- ARIA YAML in Playwright's grammar; names fall back to placeholder, `::before/::after`, svg `<title>`,
  legend/caption; an unlabeled file input is `button "Choose File"`. Refs go on every visible element that receives
  pointer events (headings and generics too); plain text has none.
- `interactive: true` prunes to controls plus headings/landmarks, keeping alerts/status/live regions, dialog text and
  editor text — use it first on big pages. `scope` = subtree; `depth: N` cuts nesting (` […]`); `boxes: true` adds
  `[box=x,y,w,h]` in main-viewport CSS px for `page.mouse`; `urls: false` drops `/url` lines.
- `track: "name"`: incremental is a line diff vs the previous snapshot of that name (`+/-`, one context line per hunk,
  `…` between hunks, `(no changes)` when equal; full on first call and, prefixed
  `(page changed substantially; showing full snapshot)`, after navigation). Print `.full` first and `.incremental`
  after acting — the object itself prints as escaped JSON. Keep options identical per track or the diff is every line.
- Over `maxChars` the YAML ends with `# ... truncated at 20000 chars (N more lines)` and a narrowing hint.
- The snapshot does not scroll or wait: call `page.waitForLoad()` first on dynamic pages.

## Refs

- Refs (`e5`, or `f1e5` inside iframe `f1`) come from the latest snapshot; stable while the document lives, reset by
  navigation/reload. Use `await page.ref("e5")` (ElementHandle) or `"ref/e5"` as a selector in `click`, `type`,
  `hover`, `focus`, `select`, `tap`, `$`, `$$`, `$eval`, `$$eval`, `fill`, `waitForSelector`, `locator`.
- Stale ref: `Ref "e5" is stale or unknown. Take a new page.snapshot() and use a fresh ref.` (or
  `Frame f1 ... is gone/navigated.`). Exceptions: `page.$/$$` return null/[] (check before use);
  `page.locator("ref/e5")` only times out; `waitForSelector("ref/e5")` throws a normal TimeoutError.
- **After any navigation or big DOM change: re-snapshot, then use fresh refs.**

## Screenshots

`await page.shot(opts?)` → `{ path, width, height, scale }`; opts `name`, `fullPage`, `clip` (CSS px), `quality` (80),
`maxEdge` (1568), `type` (`jpeg`/`png`, inferred from name). Writes `~/.dev-browser/v1/tmp/shot-<ts>-<n>.jpg` and prints
`[image] PATH (WxH)`; open it with your image tool. `scale === 1` means image pixels = CSS pixels, so a point read off a
viewport/clip shot feeds `page.mouse.click(x, y)` directly; if `scale < 1`, divide by scale. **Never derive click
coordinates from a fullPage shot** — scroll, then shoot again, on a named page.

## Waiting

- `page.goto(url)` defaults to `waitUntil: "domcontentloaded"` (dev servers keep `load` pending forever); pass
  `"load" | "networkidle0" | "networkidle2"` to change it.
- `await page.waitForLoad(opts?)` → `{ ready, readyState, pending, ms }`, never throws, cap 3 s: ready when
  `readyState === "complete"`, no new request for 300 ms (streams older than 2 s ignored) and no DOM mutation for
  200 ms. Options `timeout`, `networkQuietMs`, `domQuietMs`. Use after clicks that fetch or navigate.
- **`page.click/fill/type/hover/select` do not wait and ignore `{ timeout }`** — they throw at once if the element is
  missing. If it may still be loading: `await page.waitForSelector(sel, { visible: true, timeout: 3000 })` first, or
  `page.locator(sel).setTimeout(3000).click()`. Keep waits short and `-t` small (`-t 15`) so failures return fast.
- Puppeteer waits, always with a timeout: `waitForSelector`, `waitForNavigation` (start it **before** the click:
  `Promise.all([page.waitForNavigation(), page.click(sel)])`), `waitForFunction`, `waitForNetworkIdle({ idleTime: 500 })`,
  `waitForResponse`. No action waits implicitly after a click.

## Forms and input

- `page.fill(sel, text)`: clear + type into inputs/textarea/contenteditable (React-safe: native setter + input/change
  events); sets date/time/month/week/number/range/color directly (`"2024-01-31"`, `"13:45"`); `{ delay }` per key.
  Throws for missing, readonly/disabled, checkbox/radio/file (use `click` / `uploadFile`) and `<select>` (`page.select`).
- `page.type` appends keystrokes; `page.select(sel, value)`; `page.click(sel, { count: 2 })` double-clicks;
  `page.keyboard.press("Enter")`; `page.$eval(sel, el => el.value)` reads a value.
- Files: `(await page.ref("e7")).uploadFile("/abs/path")` — **missing files pass silently**. Relative paths in
  `uploadFile`, `screenshot({ path })` and `pdf({ path })` resolve against your shell's cwd.
- No key chords (`"Control+a"` → Unknown key): `keyboard.down("Control"); keyboard.press("a"); keyboard.up("Control")`,
  all awaited (`"Meta"` on macOS).
- Dialogs are auto-dismissed and reported `[page:NAME] dialog alert: msg (auto-dismissed)`; `beforeunload` is accepted.
  Register `page.on("dialog", d => d.accept("text"))` **before** the action to handle one yourself.
- Selector prefixes `text/`, `aria/`, `xpath/`, `pierce/` work; known CSS selectors beat refs.

## Errors and exit codes

stderr on failure: `Name: message`, up to 5 frames `at <stdin>:LINE:COL`, then one line per touched page
`[page NAME] URL "Title"` (after a failed goto: `[page NAME] OLD-URL (goto "URL" failed)`). Recover by reopening
the same page name and checking state.

| Exit | Meaning |
|---|---|
| 0 | ok |
| 1 | script/daemon error, Chrome not found, bad `--connect`, `stop NAME` with no match, per-action TimeoutError |
| 2 | usage (also `help <unknown topic>`) |
| 124 | deadline hit |

- Page console: `console.error/warn`, uncaught exceptions and auto-dismissed dialogs from touched pages print at the end
  on stderr as `[page:NAME] error: …` / `warn:` / `uncaught:` / `dialog alert:` (max 20 lines, 500 chars each, favicon
  404s dropped). This is free console-error detection for app testing; `--quiet-page` disables it.
- "No Chrome found" → `dev-browser install` or `DEV_BROWSER_CHROME`. Daemon trouble → `dev-browser status` (log tail),
  `dev-browser stop`, retry. "profile … is in use by another Chrome (pid N)" → stop that Chrome or use another `-b NAME`.

## Output

stdout: console output and `[image] PATH (WxH)` lines live, return value last. stderr is never capped. After 50k chars
stdout spills to `~/.dev-browser/v1/tmp/out-<id>.txt` with a marker giving the path and a `sed -n '1,200p' PATH` hint,
plus the last ≤5k chars. `--no-cap` disables; better: return less, or `saveFile("big.json", text)`.

`--json` emits NDJSON frames: `stdout`, `stderr`, `image {path,width,height}`, `result {value, data}`,
`data {payload}` (pages/browsers/status/stop), `error {kind: script|timeout|daemon|version|usage, name, message,
stack, pages}`, and `done {exitCode, durationMs}` last. Exit code = `done.exitCode`; never capped.
`dev-browser --json -e '...' | jq -c 'select(.type=="result").data'`.

## Attach to an existing browser

- `dev-browser chrome [--profile NAME] [--port N] [--chrome PATH] [--headless] [URL]` launches your installed Chrome on a
  dedicated profile (`~/.dev-browser/v1/chrome-profiles/NAME`, default `chrome`) with a debugging port, verifies it answers
  `/json/version` within 3 s (else prints stderr tail + `chrome-logs/NAME.log`, exit 1), and remembers the port.
  Chrome 136+ ignores the port flag on the default profile — hence the dedicated profile. Binary preference: system
  Chrome, then `DEV_BROWSER_CHROME`/config, then Chrome for Testing, then Playwright's Chromium (with a warning that
  Google may reject those); `--list` prints detected Chromes. Linux sandbox failure is retried once with `--no-sandbox`.
- **This is the path for Google sign-in and other logins that reject automation-launched Chrome:** sign in by hand once,
  then `dev-browser --connect`.
- `--connect` bare probes remembered ports then 9222–9229 on 127.0.0.1 (400 ms each); `9222`/`host:9222`/`http://…` read
  `/json/version`; `ws://…/devtools/browser/<id>` connects directly; `unix:/path` (or `pipe:NAME`) speaks raw
  browser-level CDP, one JSON message per line.
- Attached browsers belong to the user: never closed by idle timeout, `stop <key>` only disconnects, only tabs you touch
  are extended (the user's other tabs keep their dialogs), new pages open in a window behind the user's, and touched tabs
  get focus emulation instead of being raised. Credentials in ws URLs are stripped from keys and logs.
- Host-owned Chromium (e.g. an Electron app's in-app browser) without a devtools port: the host listens on a Unix socket
  or Windows named pipe and proxies browser-level CDP as newline-delimited JSON (support `Target.setDiscoverTargets`,
  `setAutoAttach` flatten, `attachToTarget`, `getTargets`, `createTarget`, `closeTarget`, `Browser.getVersion`, session
  multiplexing; lines up to ~50 MB). Expose only views the agent may drive, never the trusted UI renderer. If
  `Frame.goto()` rejects with `TargetCloseError` while an out-of-process iframe moves renderer, set the iframe's `src`
  from the parent and wait for the destination frame.

## Config

`~/.dev-browser/v1/config.json`: `{ "headless": false, "idleTimeout": "30m", "chrome": "/path", "timeout": 30,
"ignoreHttpsErrors": false }`. Precedence: flag > env > config > default. Env: `DEV_BROWSER_HOME` (state dir),
`DEV_BROWSER_CHROME`, `DEV_BROWSER_IDLE_TIMEOUT` (legacy `_MS` accepted), `DEV_BROWSER_SOCKET`. Chrome lookup:
`DEV_BROWSER_CHROME` > `config.chrome` > `~/.dev-browser/v1/chrome` > system Chrome/Chromium/Edge/Brave > Playwright's
Chromium. Long jobs: `--idle-timeout 0`, then `dev-browser stop`. In tests or CI, point `DEV_BROWSER_HOME` at a temp dir
so you never touch the user's real profiles.

## MCP (agents without a shell)

`dev-browser mcp [-b NAME] [--headless] [--connect URL] [-t S]` is a stdio MCP server. Tools: `dev_browser_run { script,
browser?, headless?, connect?, timeout? }` (output, return value, errors, `shot()` images), `dev_browser_pages`,
`dev_browser_browsers`, `dev_browser_stop { browser? }`, `dev_browser_help { topic? }`. Same daemon and named pages as the
CLI. Claude Code: `claude mcp add dev-browser -- dev-browser mcp --headless`.

## Recipes

```bash
# Inspect an unknown page (interactive only; first tracked call prints the full tree)
dev-browser <<'EOF'
const page = await browser.getPage("shop");
await page.goto("https://shop.example.com", { timeout: 15000 });
await page.waitForLoad();
(await page.snapshot({ interactive: true, track: "shop" })).full
EOF

# Act by ref, verify with the incremental diff
dev-browser <<'EOF'
const page = await browser.getPage("shop");
await page.fill("ref/e7", "running shoes");
await page.click("ref/e8");
const load = await page.waitForLoad();
const snap = await page.snapshot({ interactive: true, track: "shop" });
console.log(page.url(), JSON.stringify(load));
snap.incremental
EOF

# Log in once; profile "work" keeps cookies across runs (password from a jailed file, never inline)
dev-browser -b work <<'EOF'
const page = await browser.getPage("login");
await page.goto("https://app.example.com/login");
await page.fill("#email", "me@example.com");
await page.fill("#password", readFile("pw.txt").trim());
await Promise.all([page.waitForNavigation({ timeout: 10000 }), page.click("button[type=submit]")]);
({ url: page.url(), title: await page.title() })
EOF

# Extract structured data
dev-browser --headless -e 'const p = await browser.getPage("hn"); await p.goto("https://news.ycombinator.com");
  await p.$$eval(".athing .titleline > a", as => as.slice(0, 5).map(a => ({ title: a.textContent, href: a.href })))'

# Visual check, then click coordinates measured on the viewport image (scale 1)
dev-browser -e 'const p = await browser.getPage("shop"); await p.shot({ name: "shop.jpg" })'
dev-browser -e 'const p = await browser.getPage("shop"); await p.mouse.click(412, 233); await p.waitForLoad(); p.url()'

# Your own Chrome: list tabs, attach by target id, scoped snapshot with boxes
dev-browser --connect -e 'await browser.listPages()'
dev-browser --connect -e 'const p = await browser.getPage("4F0C...32HEX"); await p.snapshot({ scope: "e42", boxes: true })'

# Test a local dev app; console errors also surface on stderr as [page:dev] lines
dev-browser -t 20 <<'EOF'
const page = await browser.getPage("dev");
await page.goto("http://localhost:3000/dashboard");
await page.waitForSelector("[data-testid=chart]", { visible: true, timeout: 5000 });
const errors = [];
page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
await page.click("text/Refresh").catch(e => console.log("no Refresh button:", e.message));
await page.waitForLoad();
({ url: page.url(), errors, heading: await page.$eval("h1", h => h.textContent) })
EOF

# Self-signed HTTPS · resume after a failure · iframe ref
dev-browser --ignore-https-errors -e 'const p = await browser.getPage("dev"); await p.goto("https://localhost:8443"); p.url()'
dev-browser -e 'const p = await browser.getPage("shop"); ({ url: p.url(), title: await p.title(), shot: (await p.shot()).path })'
dev-browser -e 'const p = await browser.getPage("embed"); await p.click("ref/f1e3"); (await p.ref("f1e3")).evaluate(e => e.textContent)'
```
