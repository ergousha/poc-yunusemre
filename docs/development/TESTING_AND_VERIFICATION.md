# Testing and verification

> **Purpose.** How Luminati is verified: the headless check harness in depth (its own Vite server,
> Chrome on the real GPU, `report.json`, exit codes), how to write action scripts with keys, real
> mouse drags, tabs and assertions, the sandbox pages and scripted suites, how to measure
> performance without fooling yourself, how to review screenshots, the visual-regression
> techniques used during the build, the JSDoc type check and what it catches, and a pre-commit
> checklist. Every command and snippet on this page was run against the current code.
>
> **Audience:** developers and AI agents who change anything and need to prove it still works.
>
> **Source of truth:** [`tools/check.mjs`](../../tools/check.mjs) (the harness),
> [`sandbox/`](../../sandbox/) (module pages, action scripts, helpers
> [`editor_shell.helpers.js`](../../sandbox/editor_shell.helpers.js) and
> [`editor_perf.helpers.js`](../../sandbox/editor_perf.helpers.js)), the automation hooks in
> [`src/game/Game.js`](../../src/game/Game.js) (`_exposeGlobal`, `state`), [`src/main.js`](../../src/main.js)
> (`window.__luminati`), [`src/editor/EditorApp.js`](../../src/editor/EditorApp.js) (`window.__editor`,
> set in the `EditorApp` constructor), [`src/engine/core/Engine.js`](../../src/engine/core/Engine.js)
> (`window.__engine`), [`src/engine/render/PostFX.js`](../../src/engine/render/PostFX.js)
> (`enableTimings`, `sceneInfo`), [`src/engine/ui/DebugPanel.js`](../../src/engine/ui/DebugPanel.js)
> (`DebugStats`), and for the type check [`tools/typecheck.mjs`](../../tools/typecheck.mjs) with
> [`tsconfig.json`](../../tsconfig.json) and [`tools/tsconfig.json`](../../tools/tsconfig.json).
>
> **Related:** [DEVELOPMENT_WORKFLOW.md](DEVELOPMENT_WORKFLOW.md) (the daily loop and regression
> matrix) · [specs/AUTOMATION_API.md](../specs/AUTOMATION_API.md) (every `window.__*` hook) ·
> [architecture/PERFORMANCE.md](../architecture/PERFORMANCE.md) (budgets and measured numbers) ·
> [CONVENTIONS.md](CONVENTIONS.md) · [ai/TASK_PLAYBOOKS.md](../ai/TASK_PLAYBOOKS.md)

---

## 1. Overview

There is **no unit-test runner and no linter**. Verification means running the real pages in a
real browser on the real GPU and checking three things: nothing threw, the numbers are right, and
the screenshots look right. Beside it, a static **type check** of the JavaScript against its JSDoc
(`npm run typecheck`, [§8.4](#84-the-type-check)) catches renamed members, wrong shapes and arities
before anything runs.

| Kind of check | Tool | Typical use |
| --- | --- | --- |
| Types | `npm run typecheck` (0 errors in both programs) | every change |
| Page runs clean | `npm run check` (0 page errors, 0 console errors, 0 warnings, 0 failed requests) | every change |
| Behaviour | action scripts with `eval` steps reading `window.__game`, `__editor`, sandbox hooks | gameplay, editor, module APIs |
| Look | screenshots in `.check/<out>/*.png`, read and judged | rendering, art, UI |
| Performance | GPU timer minima, CPU timings, draw calls, program counts, frame pacing | engine, big levels, editor strokes |
| "Nothing changed" | world fingerprint, frozen-frame image diff, editor exactness check, old and new post shaders on one scene render | refactors, big-level work, post shaders |
| Data | level round-trip byte check, generator determinism and validation (Node) | level format, generators |
| Story language | `npm run story:test` (Node self-tests, 713 + 409 assertions on 2026-10-17, ~10 s: the language, files and checks, then the runtime on a stub game) | story scripts and files, story and campaign checks, the story's party commands, conditions, presence, talk and saves (a stub party), the scripts' `#line:` keys, the set-piece commands (`shot`, `slowmo`, `flash`, `title`, `pose`, `effect`) on a stage with a real camera rig |
| Vanquish scores | `npm run vq:test` (Node, ~1 s: the six score tracks built twice, 173 checks on the 13 sections — 169 before the score kit's additions for *The Bells of Evermere*, 2026-10-22 — the kinds, the holds and pedals, ranges, the low-interval and lane rules, lines at once, the modes, the character guard; [§8.3](#83-checks-outside-the-browser)) and `node tools/check-chunks.mjs` (the build's chunks: each campaign's audio dynamic-only and alone, the game chunk and game.html's whole static JavaScript within their budgets) | `src/engine/audio/vanquish/` (`ScoreKit.js`, `Scores.js`), what the game chunk imports |
| Evermere scores | `npm run ev:test` (Node, < 1 s: *The Bells of Evermere*'s nine score tracks built twice, 385 checks on 24 sections — the kinds and the bells, the ranges, the holds and pedals where sections switch at a bar line, the low-interval and lane rules, lines at once, the moods as numbers, the motif; [§8.3](#83-checks-outside-the-browser)) | `src/engine/audio/evermere/` (`Scores.js`, `Bells.js`) and the score kit it shares with Vanquish |
| Resolution governor | `npm run governor:test` (Node, < 1 s: the governor's decision on synthetic frames, 48 scenarios, the defaults asserted as literals); `sandbox/governor.json` in the game, alone on the GPU (every window judged by the documented thresholds written into the check: every standard view at scale 1 with +0 / +3 ms, the overload steps — +20 ms must step within 6 s at both sizes — and the climb back to 1, the timer window's per-stage minimum, CPU-bound frames and a 30 Hz cadence at 1, traces of every window) | `src/game/ResolutionGovernor.js`, PostFX's timer (`takeTimingsWindow`) |
| Level checks | `npm run level:test` (Node self-test of `checkLevel` in story states on in-memory levels, ~125 assertions, ~1 s) | `tools/lib/levelcheck.mjs`, `src/engine/level/StoryStates.js`: overlaps and reachability per story state, comparisons read either way, whole-number values, groups and samples, the reused state work against checking every state from scratch; the villagers' sprite names (`specIssues`: the mirror `SPEC_NAMES` against the character sprites' own tables, read from their source; untrusted specs; the warning, also with strict, once for a villager there in some states) |
| Level API | `npm run api:test` (Node self-test: a throwaway Vite server with only the level-API plugin on a temporary folder, then one under a sub-path; 42 checks, ~1 s) | `tools/vite-level-api.js`: status codes, bytes, names, origin check, campaign routes |
| Languages | `npm run i18n:check` (every content table against the units and terms its readers show: untranslated, changed, orphans, texts with no key, markup errors, the UI glossary; one key with two Englishes and a table that is not version 3 are errors; the shipped tables pass `--strict --complete`: 0 errors, 0 warnings, 0 untranslated) and `npm run i18n:test` (Node self-test of the tables, lookup chain, extractor, checker, worklist, PO and the real data, 317 assertions, ~10 s) | `public/i18n/`, `ContentText.js`, `ContentStrings.js`, the string tables, `tools/check-i18n.mjs`, `tools/i18n-worklist.mjs` ([I18N.md](../specs/I18N.md)) |
| Text keys | `npm run i18n:keys` (every text of the shipped level, campaign and story files keyed, 0 problems: missing, stray and repeated keys, one key with two Englishes per table; 32 files, 1 232 texts on 2026-10-15, with *Vanquish the Evil Dragon*; 51 files, 1 888 texts on 2026-10-22, with *The Bells of Evermere*) and `npm run keys:test` (Node self-test of the key library, the cleaners, the extractor's keys and `i18n:keys` on a temp tree, 256 checks, ~2 s) | `ContentKeys.js`, `TextKeys.js`, the generators' `keyLevel`, `tools/i18n-keys.mjs`, a new translatable field (`TEXT_KEY_FIELDS`) |
| Content text on screen | the tours `sandbox/i18n.tour.json` (a single level) and `sandbox/i18n.campaign.json` (the campaigns, the story, the party) with `--lang=ja` / `zh`: they fail on any text shown untranslated (`window.__luminati.content.misses`, [§8.5](#85-languages-and-fonts)) | display sites, keys, level and story text, tables |
| Other languages and fonts | the same harness runs with `--lang=ja` / `--lang=zh` and `--fonts=…` ([§3 Options](#options), [§8.5](#85-languages-and-fonts)) | the pixel UI in Japanese and Chinese, the font fallback |

```mermaid
flowchart LR
  CLI["npm run check -- --page … --script …"] --> V["Vite dev server<br/>own port 5200–5899<br/>own dep cache"]
  CLI --> B["headless Chrome<br/>real GPU (ANGLE / D3D11)"]
  B -->|goto page?query| V
  B --> W["wait --wait ms"] --> S0["shot initial.png<br/>fps window"] --> STEPS["action script steps<br/>keys · mouse · eval · shot · fps · goto · tab"]
  B -.->|"console · pageerror · requestfailed · HTTP ≥ 400"| R["report.json"]
  STEPS --> R
  STEPS --> PNG[".check/(out)/*.png"]
  R --> OUT["console summary<br/>exit 0 / 1 / 2"]
```

---

## 2. Quick start

```bash
# The game (Emberfall), skipping the title screen (game.html and autostart=1 are the defaults)
npm run check -- --page=game.html --out=game --wait=6000

# Another level: quote the query because of the '&'
npm run check -- --page=game.html "--query=level=starfall-vale&autostart=1" --out=sv --wait=9000

# The editor on a project level, no fps window
npm run check -- --page=editor.html --query=open=emberfall --out=ed --fps=0

# One engine module in isolation
npm run check -- --page=sandbox/terrain.html --out=terrain --script=sandbox/terrain.quick.json

# Editor stroke performance with real mouse drags
npm run check -- --page=editor.html --query=new --out=perf --fps=0 --script=sandbox/editor_perf.json

# The type check (no browser; ~2 s)
npm run typecheck
```

Then read the console summary, open `.check/<out>/report.json` if needed, and **look at the
screenshots** (`.check/<out>/initial.png` and every `shot`).

---

## 3. How the harness works

`tools/check.mjs`, in order:

1. **Parses arguments** of the form `--name=value` (a bare `--name` becomes `true`).
2. **Finds a browser**: `CHROME_PATH` if set, else the first that exists of
   `C:/Program Files (x86)/Google/Chrome/Application/chrome.exe`,
   `C:/Program Files/Google/Chrome/Application/chrome.exe`,
   `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`,
   `C:/Program Files/Microsoft/Edge/Application/msedge.exe`. None → prints
   `No Chrome/Edge found; set CHROME_PATH` and exits with code **2**. On macOS or Linux, set
   `CHROME_PATH`.
3. **Cleans the output folder** `.check/<out>/`: deletes `*.png` and `report.json` only; other files
   you put there survive.
4. **Starts its own Vite dev server** with `createServer` on a port the system picks (port 0: a random one fell in ranges Windows reserves),
   host `127.0.0.1`, HMR off, `logLevel: 'error'`, using the project's `vite.config.js` — so the
   **level API is active** and scripts can write into `public/levels/` (`--base`: under that sub-path;
   `--dist`: `vite preview` on `dist/` instead, without the API). The dependency-optimizer
   cache is `node_modules/.vite-check/<out>-<pid>` (every character of `<out>` other than letters,
   digits, `_` and `-` replaced by `_`), one per run, so several checks can run **in parallel**
   without racing, and the run **deletes it when it ends** — also after a failure, an uncaught
   error or Ctrl+C. Only a hard-killed run (a tool timeout) leaves its cache behind; delete
   `node_modules/.vite-check/` any time no check is running. A cold cache costs under a second
   per run (5.7 vs 4.8 s on `sandbox/terrain.html`). Before 2026-10-01 the caches were kept, one per
   `--out` name, 5–20 MB each: 36 GB had piled up. `--keep-cache` keeps that behaviour (a cache
   named `<out>`, kept and reused by the next run with the same `--out`).
5. **Launches Chrome** (headless `'new'`, or visible with `--headful`) with
   `--window-size=<w>,<h> --ignore-gpu-blocklist --enable-gpu --enable-webgl --use-angle=d3d11
   --autoplay-policy=no-user-gesture-required --no-first-run --no-default-browser-check` and a
   `<w> × <h>` viewport. `--use-angle=d3d11` is Windows-specific. Each launch uses a fresh
   temporary profile, so **the GPU shader cache is cold** on the first load of every run.
6. **Watches the page** — and every tab the page opens, from its first request — for console
   messages, page errors (uncaught exceptions and unhandled rejections), failed requests and
   HTTP responses ≥ 400.
7. **Navigates** to `http://127.0.0.1:<port>/<page>?<query>` (`…:<port>/project/<page>…` with `--base=project`) and waits for the `load` event
   (60 s timeout), then records the GPU renderer string (`UNMASKED_RENDERER_WEBGL`).
8. **Sleeps `--wait` ms**, takes `initial.png`, and — unless `--fps=0` — measures fps over `--fps`
   ms (label `initial`).
9. **Runs the action script** steps in order ([§5](#5-writing-action-scripts)). An exception in a
   step (a timeout, a missing tab, a `tab: "last"` that saw no new tab open) is recorded as a page
   error `HARNESS: …` and stops the script.
10. **Closes** Chrome and the server, writes `report.json`, prints the summary, exits.

### Options

| Option | Default | Meaning |
| --- | --- | --- |
| `--page=<path>` | `game.html` | Page relative to the project root (`editor.html`, `index.html` — the launcher —, `sandbox/props.html`, `docs/user/shortcuts.html` …). |
| `--query=<query>` | `autostart=1` | Query string without `?`. **Pass `--query=` for none** (a bare `--query` would send `true`). Quote it when it contains `&`. |
| `--out=<name>` | page file name without `.html` | Output folder `.check/<name>/` and cache folder name. Use a new name per concurrent run. |
| `--wait=<ms>` | `4000` | Sleep after `load`, before `initial.png`. The game needs ~4–6 s to reach gameplay (Starfall Vale longer) — or use `--wait=0` and a readiness eval ([§5.4](#54-waiting-for-readiness)). |
| `--width=<px>` `--height=<px>` | `1600` `900` | Window and viewport size (the performance target is 1600 × 900). |
| `--script=<file>` | none | JSON action script, path relative to the project root (absolute paths work too). |
| `--fps=<ms>` | `3000` | Length of the initial fps window; `0` skips it. |
| `--headful` | off | Show the browser window. |
| `--keep-cache` | off | Keep the Vite dependency cache (`node_modules/.vite-check/<out>`) for the next run with the same `--out`; by default each run deletes its own. |
| `--strict` | off | Also exit 1 on console errors, console warnings, failed requests and `eval` steps that throw (each listed on a `Strict:` line and in `report.json` `strictFailures`). Without it only page errors fail the run ([§4](#4-output-reportjson-console-summary-and-exit-codes)). |
| `--lang=<en\|ja\|zh>` | none (English) | The page's language, written to the origin's `localStorage['luminati.lang']` before the first script runs (once per run, so `goto` steps and tabs the page opens inherit it, and a page that saves another language keeps it); `?lang=` in `--query` works for the first page only ([I18N.md §1](../specs/I18N.md#1-choosing-the-language)). |
| `--fonts=<mode>` | `local` | How the page loads its UI fonts, written to `localStorage['luminati.fonts']` the same way: `local` (the `@fontsource` copies built into `dist/`: no network, the same CJK glyphs every run — keep it for screenshots), `google`, `auto` (the game's default: Google first, then `dist/`), `google-fail` / `gstatic-fail` (Google's stylesheet / its font files unreachable: the fallback runs; expected failed requests and console errors, so not `--strict`) ([I18N.md §5](../specs/I18N.md#5-fonts)). `report.json` records `fonts` and `lang`. |
| `--base=<path>` | none (the site root) | Serve the project under a sub-path (Vite's `base`, slashes added: `--base=project` is `/project/` — write it so in Git Bash, which turns an argument `/project/` into a Windows path that the harness refuses): the page opens at `http://127.0.0.1:<port>/project/<page>` and `goto` steps resolve under it — the check that nothing loads from the site root (CLAUDE.md, *Nothing loads from the site root*). Root paths an `eval` writes itself (`import('/sandbox/…')`, `fetch('/levels/…')`) do not follow it ([KNOWN_ISSUES TOOL-22](../ai/KNOWN_ISSUES.md#tooling-and-harness)), so the action scripts that use them run without it. |
| `--dist` | off | Check the build instead of the sources: `dist/` served by `vite preview` (run `npm run build` first; `index.html`, `game.html` and `editor.html` only, no level API; the launcher's list is the one baked in at build time). With `--base` it is the build deployed under a sub-path (its URLs are relative, `base: './'`). `report.json` records `base` and `dist`. |

---

## 4. Output: `report.json`, console summary and exit codes

`.check/<out>/report.json`:

| Field | Content |
| --- | --- |
| `page`, `query` | What was opened. |
| `gl` | GPU renderer string, e.g. `ANGLE (<vendor>, <GPU> Direct3D11 vs_5_0 ps_5_0, D3D11)`: the last part is ANGLE's backend (D3D11, Vulkan, OpenGL…); `SwiftShader` means no GPU — software rendering, timings meaningless. `NO WEBGL2` when WebGL 2 is unavailable. |
| `console` | Every console message `{ type, text }`. |
| `errors` | Texts of `console.error` messages, **except** those matching `favicon` or `status of 404 (Not Found)`. |
| `warnings` | Texts of `console.warn` messages. |
| `pageErrors` | Uncaught exceptions (with stack) and `HARNESS: …` step failures. |
| `failedRequests` | Network failures and HTTP ≥ 400 responses (except `/favicon.ico`), e.g. a 404 from the level API or a missing module. |
| `evals` | `{ code, result }` or `{ code, error }` per `eval` step, plus `{ code: 'tab last' \| 'tab <n>', result: <url> }` for every `tab` step (the URL gets ` (not loaded after <ms> ms)` when a tab opened during the run had not finished loading). |
| `fps` | `{ label, fps, p50ms, p95ms }` per fps window. |
| `shots` | Paths of the screenshots, relative to the project root. |
| `base`, `dist` | The sub-path the project was served under (`/` without `--base`) and whether `dist/` was checked (`--dist`). |
| `strict`, `strictFailures` | Whether the run had `--strict`, and with it why it exits 1 besides page errors (`"2 console errors"`, `"1 eval step threw"` …); empty without `--strict`. |

The console summary prints the URL, the GPU, every fps window, then the total count and the
first unique entries of page errors (20, first 6 lines of each stack), console errors (20, each
cut to 500 characters), console warnings (10, cut to 300) and failed requests (10), every eval with
its result (truncated to 400 characters; `report.json` has the full value; an eval that threw is
marked `THREW`), the screenshot list and, with `--strict`, a last line `Strict: passed …` or
`Strict: FAILED — <reasons>`. The harness's own Vite server may add a line before the summary: Vite
forwards uncaught page errors to the terminal as `[vite] (client) [Unhandled error] …`.

| Exit code | When |
| --- | --- |
| `0` | No page errors (with `--strict`: and no console errors, warnings, failed requests or throwing evals). |
| `1` | At least one page error (including `HARNESS:` step failures); with `--strict` also any console error, console warning, failed request or `eval` that threw. Also when the harness itself crashes before the page opens — for example an unreadable or invalid `--script` JSON file (parsed first) or a Vite server that cannot start; Node prints the stack and no `report.json` is written. |
| `2` | No Chrome / Edge found, an invalid option (`--fonts`, `--lang`, `--base`), or `--dist` without `dist/<page>`. |

**What does *not* fail a run** (without `--strict`) — you must read the output for these: console
errors, console warnings, failed requests, an `eval` that throws (recorded as `error`), and wrong
results; `--strict` turns the first four into exit code 1 (wrong results still need an assertion,
[§5.3](#53-assertions-that-fail-the-run)). "Clean"
in this project means all four counts are zero, not just the exit code. The only expected warnings
are deliberate ones (for example the `game_levels` cases log the spawn move and the unknown-script
warning on purpose, and the `hostile` case 36: its 15 load warnings, unknown textures, the two prototype colour
names, particle areas and scripts, in the game and the editor).

A missing level is a good example: `game.html?level=zz-missing-level` exits with code 0, 0 page
errors and 0 failed requests — the Vite dev server answers the unknown `/levels/…json` path with
`index.html` (the launcher, HTTP 200), `loadProjectLevel` rejects the HTML, and the only trace is
one warning, `[Luminati] Could not load level "zz-missing-level": Level "zz-missing-level" not found`,
plus the error text on the loading screen (re-checked during the fact-check). `npm run preview`
behaves the same way (its SPA fallback also answers `/levels/<missing>.json` with `index.html`,
HTTP 200). Only a plain static host of `dist/` returns a real 404, which then also appears under
failed requests.

---

## 5. Writing action scripts

A script is a JSON array of step objects run in order after the initial wait. Each step does
**one** thing; the harness checks the keys in the order of the table and runs the first one it
finds (so `{ "wait": 0 }` does nothing).

### 5.1 Step reference

| Step | Fields | What it does |
| --- | --- | --- |
| `{ "wait": 1000 }` | ms | Sleep. |
| `{ "key": "KeyW", "hold": 800 }` | key name, `hold` ms (default 300) | Hold a key down, then release. |
| `{ "press": "Space" }` | key name | Tap a key. |
| `{ "eval": "…" }` | JS source | Evaluate in the page ([§5.2](#52-eval-semantics)). |
| `{ "shot": "night" }` | name | Save `.check/<out>/night.png`. |
| `{ "fps": 2000, "label": "night" }` | ms, optional label | Measure frame rate over the window with `requestAnimationFrame`: fps, p50 and p95 frame time. |
| `{ "click": [x, y], "button": "left", "count": 1 }` | viewport px; `left` / `right` / `middle`; count | Real mouse click (`count: 2` sends a real `dblclick`). |
| `{ "dblclick": [x, y] }` | viewport px | Real double click. |
| `{ "move": [x, y], "steps": 1 }` | viewport px, interpolation steps | Move the mouse (hover). |
| `{ "mouse": "down", "button": "left" }` | `down` / `up` | Press or release at the current mouse position. |
| `{ "drag": [[x0, y0], [x1, y1], …], "button": "left", "steps": 8, "pause": 0, "modifiers": ["Shift"] }` | points, button, moves per segment, ms pause after each segment, held keys | Real drag: move to the first point, press, move through the others, release. |
| `{ "wheel": [x, y], "deltaY": -240 }` | viewport px, delta (default −240) | Move there and scroll. |
| `{ "type": "text", "selector": "input.name", "delay": 10 }` | text, optional CSS selector, ms per key (default 10) | With `selector`: triple-click that element first (selects its text). Then type into whatever has focus. |
| `{ "combo": ["Control", "KeyZ"] }` | keys | Hold all but the last key, tap the last, release. |
| `{ "goto": "editor.html?open=x" }` | path relative to the dev server, or a full `http…` URL | Navigate; waits for `load`. |
| `{ "tab": "last", "timeout": 10000 }` or `{ "tab": 1 }` | `last` or an index; ms to wait (default 10000) | Continue in another tab; `last` waits for a new tab when the newest is the current one (see [§5.6](#56-tabs-and-navigation)). |

The coordinates of `click`, `dblclick`, `move`, `wheel` and `drag` may also be a **string**: a JS
expression evaluated in the page whose value (or its JSON text) gives them — `"drag": "P.path('2d',
[[30, 30], [31.5, 30.5]])"` aims at world points ([§5.5](#55-real-mouse-input)).

Key names are Puppeteer key names; use the `KeyboardEvent.code` form the game binds (`KeyW`,
`ShiftLeft`, `Space`, `Enter`, `ArrowDown`, `Escape`, `Tab`, `Backquote`, `F5`, `Control`,
`Shift`, `Alt`).

### 5.2 Eval semantics

- The string is evaluated in the page like a script; the value of the **last expression** is the
  result. Statement sequences work: `"__game.setTime(21); 'ok'"`.
- A returned **Promise is awaited** — use this for waits, async checks and async IIFEs
  (`"(async () => { … })()"`).
- The result is JSON-serialised; `undefined` becomes `null`. Return strings or
  `JSON.stringify(…)` for objects with cycles, DOM nodes or three.js objects.
- A thrown exception is recorded as `{ code, error }` and **does not fail the run** (unless the run
  has `--strict`).
- An eval that returns a promise which only settles when a dialog closes (for example calling an
  editor command that opens a dialog) blocks the script; wrap it: `"(app.commands.x.run(), 'ok')"`.
- Every page served by the dev server can `import()` any module under the project root, so helper
  libraries can live in `sandbox/` (versioned) or `.check/` (local): 
  `"import('/sandbox/editor_shell.helpers.js').then((m) => m.install())"`.

### 5.3 Assertions that fail the run

Throw **asynchronously** so the exception becomes a page error (exit code 1):

```json
{ "eval": "(() => { const s = __game.state(); if (s.pointLights !== 12) setTimeout(() => { throw new Error('ASSERT expected 12 point lights, got ' + s.pointLights); }); return s.pointLights; })()" }
```

A synchronous `throw` inside the eval is only recorded in `evals[].error`. `console.assert` is not
counted as an error either (Puppeteer reports it as type `assert`, not `error`). (Checked twice,
the second time during the fact-check: one eval that throws synchronously *and* schedules an
asynchronous throw produced `evals[].error: "Error: sync"`, one page error `Error: ASSERT …` and
exit code 1; a failing `console.assert` left 0 console errors.)

Such an assertion may be the script's **last step**: before it closes the browser the harness lets
every open tab settle (a macrotask, then a frame — or 100 ms in a background tab —, then 250 ms for
the events to arrive), so a `setTimeout(() => { throw … })` scheduled by the last eval is still
counted. Until 2026-10-10 the browser closed first and such a failure exited 0 (a one-step script
that schedules a throw: exit 0 with 0 page errors three times; with the settle: exit 1 with 1 page
error, on `sandbox/index.html` and `index.html` — the game's page then, `game.html` now). A throw
scheduled further ahead (a `setTimeout`
of more than about 300 ms) still needs a `{ "wait": … }` step after it.

### 5.4 Waiting for readiness

`goto` and the initial navigation only wait for the `load` event; the game then generates
textures, builds the world and compiles shaders. Instead of guessing `--wait`, poll:

```json
[
  { "eval": "new Promise((r) => { const t = setInterval(() => { if (window.__luminati?.loadMs) { clearInterval(t); r(window.__luminati.loadMs); } }, 100); })" }
]
```

`__luminati.loadMs` (navigation start → first gameplay frame) is set only after the warm-up frames,
so the game is fully ready when it resolves (Starfall Vale in a cold harness profile: 5,691 ms).
For the title flow (no `autostart`) the loader lifts to the title screen at the same point.

For the editor: `__editor.app.ready` (level loaded and 3D preview created), `__editor.ready3d`
(the preview's first full build), then wait until `__editor.view3d.busy` is `false` before reading
`view3d.stats`:

```json
{ "eval": "(async () => { const E = window.__editor; await E.ready3d; while (E.view3d.busy) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 1500)); return JSON.stringify(E.view3d.stats); })()" }
```

### 5.5 Real mouse input

Coordinates are **viewport pixels** (1600 × 900 by default). For the editor, work out the pixel of
a world point once and then hard-code it, or make the layout deterministic first:

- `__editor.view2d.worldToScreen(x, z)` plus the 2D canvas's `getBoundingClientRect()` gives the
  2D map pixel; `editor_shell.helpers.js` wraps this (`T.drag([[x, z], …])` dispatches synthetic
  pointer events in world coordinates, which is fine for logic tests).
- `editor_perf.helpers.js` exposes `P.s2d(x, z)`, `P.s3d(x, z)` and `P.path(view, points)` to turn
  world points into viewport points. A step's coordinates can be such an expression, computed in
  the page when the step runs: `{ "drag": "P.path('2d', [[30, 30], [31.5, 30.5]])", "steps": 3 }`
  (`P.path` returns JSON text, which the harness parses). `editor_perf.json` and
  `editor_perf.stress.json` draw their strokes this way since 2026-10-07 (KNOWN_ISSUES TOOL-07).
  They used fixed pixels of the 1600 × 900 split layout before; the world points were recorded from
  those pixels, so at 1600 × 900 both versions leave the same level byte for byte. At 1280 × 720 the
  old version's three 2D strokes missed the map (no undo step) and its level differed in 261 tiles;
  the new one lands every stroke where it does at 1600 × 900 (the same tiles; 9 of 4 096 height
  cells at stroke edges and the 0.5 u snap of a moved house differ by pixel rounding).
- Fixed pixel coordinates are brittle: they depend on the window size and layout. Several review
  scripts broke when the object palette moved.

Real drags matter: the 2026-09-26 reviews with real mouse input found stroke, focus and
transaction bugs that synthetic events had hidden.

### 5.6 Tabs and navigation

- `goto` is relative to the server's base (the site root, or `--base`'s sub-path). In the editor,
  navigating away from unsaved work triggers the browser's "Leave site?" dialog and the harness
  hangs for 60 s. Save, discard, or make the state clean first.
- **`tab: "last"` waits for the tab being opened.** The browser lists the launch's `about:blank`
  (tab 0) and the checked page (tab 1) from the start. `last` takes the newest tab; when that is the
  current page — right after the editor's Play / F5, whose pop-up (the named window
  `luminati-playtest`) is usually not listed yet — the step waits up to `timeout` ms (10 s) for a new
  tab and fails the run (`HARNESS: tab last: no new tab opened …`) if none opens. A tab opened
  during the run is then given the rest of `timeout` to load. A number waits up to `timeout` for
  that tab to exist. Every `tab` step is logged in `evals`. No `wait` is needed:

```json
[
  { "eval": "(async () => { await window.__editor.app.ready; return window.__editor.state.level.name; })()" },
  { "press": "F5" },
  { "tab": "last" },
  { "eval": "(async () => { for (let k = 0; k < 300 && !(window.__luminati && window.__luminati.loadMs); k++) await new Promise((r) => setTimeout(r, 100)); return JSON.stringify({ url: location.search, name: window.name, mode: window.__game.state().mode }); })()" }
]
```

  [`sandbox/editor_shell.playtest.json`](../../sandbox/editor_shell.playtest.json) checks exactly
  this (and `tab 1` back to the editor, then `tab last` to the pop-up again, which switches at
  once). Before 2026-10-07 `last` never waited (KNOWN_ISSUES TOOL-11): placed directly after F5 it
  silently stayed on the editor page. Loading the play-test in the same tab also works: `goto`
  `game.html?level=local:__playtest__&autostart=1` after pressing F5.

### 5.7 Timing pitfalls

- **Two taps in the same frame count as one** (Input keeps per-frame press edges). Put a `wait`
  of ~100–400 ms between repeated `press` steps.
- **Slow frames slow the world.** `Engine` clamps a frame's delta to 1/20 s, so on a busy GPU the
  player walks fewer units per real second. For walk and dialogue scripts, disable the resolution
  governor and speed up the typewriter:
  `__game.game.resolution.enabled = false; __game.ui.dialog.speed = 400`.
- While a dialog is open, gameplay keys (T, R, movement) are ignored.
- `talkTo(id)` returns `false` for an unknown id and whenever the game is busy — a conversation
  or a rest is running, a dialog is open, photo mode is on, or the title screen is still up. After
  a conversation closes, the *confirm key* has a 0.8 s cooldown (`TALK_COOLDOWN` in `Game.js`) so
  the key that closed it does not start the next one, and a confirm pressed during it keeps at
  least 0.4 s of it (`TALK_QUIET`): a script that taps Space on past a talk's end must leave 0.4 s
  without a press before the next talk by key; `talkTo` itself is not delayed.
- Audio only unlocks on the first real key press or click; `state().audioReady` tells you.
- **A long eval may run for minutes.** The harness raises puppeteer's protocol timeout to 30 min
  (`protocolTimeout` in `tools/check.mjs`, since 2026-10-22): before, an `eval` over CDP's default
  180 s threw, the run went on while the page kept running, and the later steps failed one after
  another. Cutscenes, story waits and *The Bells of Evermere*'s thaw fronts run on the game's clock,
  so on a GPU shared with other runs a page drawing a few frames a second plays them several times
  slower than real time: a suite whose waits are wall-clock (the Evermere smoke's 90 s a scene) then
  times out — run it alone before calling it a failure ([§8.2.2](#822-the-bells-of-evermere)).
- **World labels show their wall-clock age.** Since 2026-10-28 each label's motion counts from its
  spawn (`WorldLabels._pin`): a screenshot after a stretch of manual stepping shows each label at
  its real age, and one more than 0.8 s old is gone, so stills taken that way (`king.look.json`'s 03
  and 05, `dragon.fix.json`'s 01) often show fewer labels than before — expected. The same word at
  the same anchor within 0.52 s is drawn once: two quick guarded hits show one Guard.
- **The autofocus eases on drawn frames only.** PostFX moves the depth of field's focus toward its
  target by each drawn frame's dt, so a fixture stepping by hand that draws every n-th frame
  (`run(frames)`'s default in `guardians.js` draws every 4th) leaves the focus behind what a player
  sees: `guardians.look.json`'s Rimehart intro was shot with the focus at 42.3 u, the player at 28.4
  and the stag at 31.7 (the whole frame soft). Draw every frame before a shot, or step until the
  focus is near its target (`guardians.js` `settleFocus`, since 2026-10-28).
- **A teleport can start a scene, and a held player holds the frost.** A teleport into an `enter`
  event's rect sets it off like a walk (Amberfield's Reeve's Farm starts Brother Fallow's meeting);
  a suite that answers nothing leaves the player held, and on a frozen level a bell's flag set
  meanwhile releases the frost only when that run ends (`LevelStates`), so the level stays in
  `frost`. Skip the run and check nothing holds the player before a shot or a flag (`EVL.stop`,
  `EVL.thawBy`, since 2026-10-28).

---

## 6. Worked examples

All four were run for this page and passed with 0 page errors, console errors, warnings and failed
requests; all four were re-run during the fact-check (code of `8ae4ad8`) with the same results.

### 6.1 Game: walk with real keys, change the time, open a dialogue

```json
[
  { "eval": "__game.game.resolution.enabled = false; __game.ui.dialog.speed = 400; __game.setTime(17.2); JSON.stringify(__game.teleport(19.5, 24.2))" },
  { "wait": 500 },
  { "key": "KeyW", "hold": 1000 },
  { "eval": "JSON.stringify(__game.state().player)" },
  { "press": "KeyT" },
  { "wait": 2500 },
  { "eval": "JSON.stringify({ time: __game.state().time, phase: __game.state().phase })" },
  { "eval": "__game.talkTo('elder')" },
  { "wait": 1200 },
  { "shot": "elder_talk" },
  { "eval": "(() => { const open = __game.state().dialogOpen; if (!open) setTimeout(() => { throw new Error('ASSERT: the elder dialog did not open'); }); return open; })()" }
]
```

```bash
npm run check -- --page=game.html --out=walk --wait=5000 --fps=0 --script=<file>.json
```

Observed: the player walked from z 24.2 to z ≈ 21.5 (`walk_up`, speed 3.2); `T` moved the clock
from 17.2 to 18.9 (`purple dusk`); `talkTo('elder')` returned `true` and the dialog was open.

### 6.2 Editor: paint with a real drag, then undo

```json
[
  { "eval": "__editor.app.ready.then(() => { __editor.state.setView({ layout: '2d' }); return new Promise((r) => setTimeout(r, 500)); }).then(() => { __editor.view2d.frameLevel(false); return __editor.state.level.width + 'x' + __editor.state.level.depth; })" },
  { "wait": 300 },
  { "press": "KeyB" },
  { "eval": "__editor.state.setToolOption('tile', '.'); __editor.state.setToolOption('brushSize', 2); __editor.state.toolId" },
  { "drag": [[650, 450], [800, 450], [950, 470]], "steps": 10 },
  { "eval": "JSON.stringify({ canUndo: __editor.state.canUndo, dirty: __editor.state.dirty, paths: __editor.state.level.tiles.join('').split('.').length - 1 })" },
  { "shot": "painted" },
  { "combo": ["Control", "KeyZ"] },
  { "eval": "(() => { const n = __editor.state.level.tiles.join('').split('.').length - 1; if (n !== 0) setTimeout(() => { throw new Error('ASSERT undo left ' + n + ' path tiles'); }); return n; })()" }
]
```

```bash
npm run check -- --page=editor.html --query=new --out=paint --wait=5000 --fps=0 --script=<file>.json
```

Observed on the blank 32 × 24 level: the drag painted 26 dirt-path tiles as **one** undo step;
Ctrl+Z restored all of them.

### 6.3 Editor → game: the Play button

See the script in [§5.6](#56-tabs-and-navigation).

### 6.4 Performance probe

See [§9.5](#95-a-complete-measurement-script).

---

## 7. Page hooks for scripts

| Global | Page | What it offers |
| --- | --- | --- |
| `window.__game` | `game.html` | Engine handles (`engine, rig, postfx, lighting, ui, audio, tileMap, textures, particles, godRays, player, npcs, world, weather, game, level, levelSource`) and actions (`setTime, teleport, talkTo, setWeather, cycleTime, cycleWeather, setMusic, photo, map, state`). |
| `window.__luminati` | `game.html` | `level, source, warnings, loadMs, storage, playLocal(level, slot, query)` — `playLocal` saves a level to browser storage and reloads into `?level=local:<slot>`; `content` (the content tables: `misses`, `missCount`, `missDropped`, `clearMisses()`, [§8.5](#85-languages-and-fonts)). |
| `window.IT` / `window.CT` | `game.html` after `import('/sandbox/i18n_tour.js')` / `i18n_campaign.js` | the content-text tours: `IT.ready`, `enter`, `start`, `wait`, `finish`, `last`, `tour`, `talkThrough` …; `CT.go(part)`, `wait`, `check(label)`. |
| `window.VQ` / `window.FS` / `window.CINE` | `game.html` after `import('/sandbox/vanquish_story.js')` / `fix_siege.js` / `story_cine.js` (`setup()`) | *Vanquish the Evil Dragon*'s checks ([§8.2.1](#821-vanquish-the-evil-dragon)): `VQ.ready`, `skip`, `talkThrough`, `next(speaker)`, `killPacks`, `wave`, `info`, `samePrograms` …; `FS.boot`, `fresh`, `barks`, `watchBarks`, `scenario` …; `CINE.run`, `cam`, `cine`, `idle`, `expect` …. |
| `window.EV` / `window.EVL` / `window.RG` / `window.FIN` | `game.html` after `import('/sandbox/evermere_story.js')`, then `evermere_lead.js` / `evermere_regions.js` (they call `EV`: import it first) / `evermere_finale.js` (imports it itself) | *The Bells of Evermere*'s checks ([§8.2.2](#822-the-bells-of-evermere)): `EV.ready`, `skip`, `idle`, `travelTo`, `visit`, `ring(eventId, { flag, arrives, ending, ms })`, `killGroups`, `samePrograms`, `info` …; `EVL.record`, `readThrough`, `checkOpening`, `cardClear`, `parked`, `region`, `xp` …; `RG.reader`, `film` / `filmReport` / `filmWait`, `stageTrack`, `use`, `packs`, `kill` …; `FIN.scene`, `faults`, `warmth`, `brazier`, `enterArena`, `screenX` …. |
| `window.TH` / `window.EVP` / `window.KING` | `game.html` after `import('/sandbox/thaw.js')` / `props_ev.js` `install()` / `king.js` | the Thaw's fixture checks (`TH.ready`, `toll`, `melt`, `at(t)` — game time —, `meter`, `report`, `snow95`); the architecture's views (`EVP.frame`, `bell`, `ring`, `thaw(on)`, `stats`); the Hushed King's (`KING.tests.*`, `toll()`, `warmAt`, `joinAll` …). |
| `window.__eva` / `__seasons` / `__propsEv` / `__guardians` / `__gulletArt` / `KING_SHEET` | `sandbox/ev_audio.html` / `seasons.html` / `props_ev.html` / `guardians.html` / `gullet.html` / `king.html` | Evermere's audio QA (`ready`, `results`, `play`, `stop`, `clarityMap`); the season textures painted; the architecture's textures; the guardians' sheets (`sheet`, `stats`, `cell`); Old Gullet's sheets; the King's sheet and FX frames. |
| `window.__editor` | `editor.html` | `app, state, tools, view3d, view2d, textures, ready3d`. |
| `window.__engine` | pages that create an `Engine` (the game, most sandboxes) when the URL has `?debug` or `?autostart` | the `Engine` instance (`exposeGlobal` option; the editor's 3D view and `lighting_engine.html` pass `exposeGlobal: false`). |
| `window.__core` | `sandbox/core.html` | `runAllTests()`, `tests.*`, `analyzeAudio`, `exerciseAudio`, `teardown` … |
| `window.__tex` | `sandbox/textures.html` | `check()`, `setView`, `setLightAngle` … |
| `window.__sprites` | `sandbox/sprite_art.html` | `sheets`, `creatures`, `props`, `buildMs` … |
| `window.__sb` | `sandbox/sprite_runtime.html` | `stats()`, `setView`, `setNight`, `testPlaySemantics()`, `testRegistryAndWarnings()`, `freeze` … |
| `window.__lighting` / `__lightEngine` | `sandbox/lighting.html` / `lighting_engine.html` | `setTime`, `setView`, `info()`, `shadowLag()` … |
| `window.__postfx` | `sandbox/postfx.html` | `info()`, `set(path, value)`, `freeze`, `flickerTest`, `nanTest`, `zoom`, `postfx` … |
| `window.__props` | `sandbox/props.html` | `info()`, `check()`, `furnitureCheck()`, `disposeTest()`, `frame(view)`, `setNight` … |
| `window.__terrain` | `sandbox/terrain.html` | `runTests()`, `stats()`, `setView`, `setTime`, `setClock` … |
| `window.__ui`, `window.__sandbox` | `sandbox/ui.html` | the `UI` instance and sandbox controls. |
| `window.__vp` | `sandbox/editor3d.html` | `vp` (the `Viewport3D`), `state`, `view()`, `frames(n)`, `hoverWorld()`, `info()` … |
| `window.__levelCases` | `sandbox/game_levels.html` | `CASES`, `runCase(name)`. |
| `window.__dragon` / `__siege` / `__arid` / `__vqa` | `sandbox/dragon.html` / `siege.html` / `arid.html` / `vq_audio.html` | Vorthrax's sheet (`sheet`, `stats`, `cell(name, dir)`); the siege cases (`CASES`, `runCase`, `levelOf`, `sheets`); the arid textures and sprites painted; the Vanquish audio QA (`ready`, `results`, `summary()`, `renders`). |
| `window.__smoke` | `sandbox/level_builder.html` | build counts and timings. |

Details and return shapes: [specs/AUTOMATION_API.md](../specs/AUTOMATION_API.md). The sandbox
hooks are documented in the header comment of each `sandbox/*.js`.

---

## 8. Sandbox pages and scripted suites

### 8.1 Sandbox pages

`http://127.0.0.1:5173/sandbox/` (dev server) is a gallery linking all of them. Each page tests one
module against raw three.js ([ARCHITECTURE.md §6](../../ARCHITECTURE.md)).

| Page | Module(s) | Query parameters |
| --- | --- | --- |
| `sandbox/smoke.html` | three.js / WebGL2 smoke test | — |
| `sandbox/core.html` | Engine, Input, CameraRig, AudioSystem | — (its first eval expects `window.__engine`, which the default `autostart=1` query provides) |
| `sandbox/textures.html` | TextureLibrary | `view=gallery0` (default) · `gallery1` · `gallery2` · `gallery3` · `atlas` · `diorama`; `night=1`; `only=a,b`; `group=`; `scale=`; `tiles=` (2); `aux=0` |
| `sandbox/sprite_art.html` | CharacterSprites, PropSprites; MonsterSprites, FxSprites, Sprite3D `combatFx` | `mode=gallery` (default) · `focus` · `frames` · `walk` · `creatures` · `props` · `combat` (the 8 enemy sheets of COMBAT.md §10 — *Vanquish the Evil Dragon*'s kinds have their own checks, [§8.2.1](#821-vanquish-the-evil-dragon) —, player combat sheet, FX atlas, flash / glow diorama; `focus=`, `z=`, `cols=`) · `hashes` (prints the existing-sheet canvas hashes); `z=` zoom; `t=` frozen time; `names=a,b`; `cols=`; `rows=`; `dir=` |
| `sandbox/sprite_runtime.html` | Sprite3D, SpriteManager, Foliage, Particles | — |
| `sandbox/terrain.html` | TileMap, Water, createWaterfall | `view=diorama` (default) · `overview` · `cliffs` · `waterfall` · `edge` · `pond` · `terrace` · `fringe` …; `time=day` (default) · `golden` · `night` |
| `sandbox/props.html` | PropFactory | `mode=lot` (default) · `gallery` · `interior` (three furnished rooms and every furniture option); `merge=1`; `night=1`; `view=overview` (default; `interior` in that mode) or a named view |
| `sandbox/lighting.html` | LightingSystem, Sky, GodRays | `t=17.2` (start hour); `speed=0` (hours per second); `post=0` (no bloom); `view=default` · `far` · `wide` · `low` · `sky` · `close` |
| `sandbox/lighting_engine.html` | lighting through the real Engine + PostFX | — |
| `sandbox/postfx.html` | PostFX | `gui`; `label`; `freeze`; `samples=4`; `scale=0.5` (dofScale) |
| `sandbox/ui.html` | UI components | `combat=1` (the combat UI: vitals, skills, loot, boss bar, 40 numbers, 30 bars, edge arrows, announcer, death screen, title destinations; `window.__sandbox.combat`) |
| `sandbox/ui_art.html` | the pixel UI kit (`src/engine/ui/art/`, `layout/`, `UiScale.js`, the fonts), every painter hashed against the baseline `sandbox/ui_art.hashes.json` | `page=frames` · `pieces` · `type` · `logo` · `titles`; `lang=` (`window.__uiArt`) |
| `sandbox/title_ui.html` | TitleScreen over the title backdrop (`docs/assets/screenshots/ui-backdrop-title.jpg`) | `state=menu` (default) · `chooser` · `changed` · `plain`; `langs=1` (the language row), `focus=1`; `name=cinderwatch\|ferryman\|interiors\|brightwater\|long` (`window.__titleUi`) |
| `sandbox/map_ui.html` | Minimap and WorldMap fed from a shipped level | `case=emberfall` (default) · `cinderwatch` · `campaign` · `painted`; `map=1` opens the world map (`window.__map`) |
| `sandbox/story_ui.html` | the story UI (journal, emotes and barks, letterbox and skip hint, end card) | — (`window.__story`) |
| `sandbox/party_ui.html` | the party UI (tactics panel, party frames, the maps' party dots) | `combat=1` (the frames under the vitals, with bars) (`window.__party`) |
| `sandbox/combat_fx.html` | FxQuads, GroundMarkers, combat bursts, combat SFX / music, Input mouse buttons | `view=overview` (default) · `gallery` · `galleryNear` · `stepped` · `steppedYaw` · `steppedYawL` · `quads` · `probe` · `probeYaw` · `bursts`; `t=` hour. Self-test: `window.__cfx.results.allOk` |
| `sandbox/ice_crystals.html` | `IceCrystals` (the ice mage's Glacial Tomb spikes, [fx.md §9.5](../architecture/modules/fx.md#95-icecrystals)): 14 crystals round Lyra's combat sheet on lit grass, the game's lighting, shadows and post, a cold point light | `cam=game` (default) · `near` · `close` · `low` · `top`; `time=golden` · `afternoon` · `noon` · `dusk` · `night` (or hours); `light=1`; `t=` (s after the eruption; 0.9 standing); `anim=1`; `ground=`; `look=cinematic`; `hud=0` (`window.__ice`: `set`, `frames(n)`, `info()`, `glStatus()`) |
| `sandbox/ground_frost.html` | `GroundFrost` and FxQuads `soft` / the opt-in halo ([fx.md §9.6](../architecture/modules/fx.md#96-groundfrost)): terrain with a step and a stair through the Tomb's ring, the game's lighting, post and fog, Lyra's combat sheet, foes, one spell light; the racing cracks, the Blizzard's spread, the fade; a row of soft 0 / 0.35 / 0.7 / 1 quads | `view=game` (default) · `close` · `blizzard` · `step` · `soft` · `overview`; `t=` hour; `at=` (s: both timelines held there); `crystals=0`; `light=0`; `fx=0`; `clean=1` (`window.__gf`: `setView`, `setTime`, `at`, `info()`, `programs()`) |
| `sandbox/combat_audio.html` | the combat audio QA and listening page: every combat SFX, stinger, music section and dense scene rendered offline and measured, with waveform, spectrogram and live playback per row | — (`window.__caudio`: `results.allOk`, `identity()`, `compare(url)`) |
| `sandbox/enemy_ai.html` | Enemy + the eight brains against a scripted player with a mock `CombatContext` (with the real walk grid, `Nav`) | — (scenarios via `window.__sb`; `assertAll()`) |
| `sandbox/level_builder.html` | LevelFormat, ObjectCatalog, ObjectBuilder | — |
| `sandbox/game_levels.html` | the game's level loading | `case=tiny` · `bare` · `wetspawn` · `stormnight` · `everything` · `hamlet` · `moved` · `hostile` (`Object.prototype` names and `{"toString": 1}` values in level data, KNOWN_ISSUES LVL-17); `autostart=0` |
| `sandbox/editor3d.html` | the editor's Viewport3D on a generated 64 × 64 valley | `level=<name>`; `empty`; `size=64`; `time=14`; `postfx`; `atmosphere`; `realtools` |
| `sandbox/arid.html` | the arid world's textures (the sixteen, tiled with their normal maps) and ground sprites ([ARID_LOOK.md](../design/ARID_LOOK.md)); `sandbox/arid.js` also exports the test valley `aridValley({ hour })` for `__luminati.playLocal` | `scale=` (3) (`window.__arid`) |
| `sandbox/siege.html` | the burning village and the festival ([SIEGE_AND_FESTIVAL.md §10](../design/SIEGE_AND_FESTIVAL.md#10-testing)): a test village built in the page and played in the game from a browser slot | `case=burning` · `siege` · `festival` · `intact` · `big` · `gallery` · `gallery-night`; `to=editor` (open the case in the editor); `autostart=0`; `mode=sheets` (`z=`: every preset's festival sheet beside its plain sheet) (`window.__siege`) |
| `sandbox/dragon.html` | Vorthrax's sheet ([DRAGON_CAMPAIGN.md §6.6](../contracts/DRAGON_CAMPAIGN.md#66-the-dragon-boss-dragon)); `sandbox/dragon.js` also builds the dragon fixture level the `dragon.*.json` checks play | `view=sheet` (default; `scale=` 1) · `poses` (`set=` pose prefixes or `all`, `dir=left,right,down`, `scale=` 3); `bg=ash` · `grass` · `sand` (`window.__dragon`) |
| `sandbox/vq_audio.html` | *Vanquish the Evil Dragon*'s audio QA and listening page: the six tracks, the 31 sounds, the crowd and blaze layers, two dense scenes, rendered offline and measured, and a character report per section ([audio.md §7](../architecture/modules/audio.md#7-testing-and-offline-rendering)) | `only=music` · `sfx` · `amb` · `stop` · `probes` · `cost` (the timing gates); `stems=1`; `sec=<s>` (seconds per music section; default one loop); `leak=<bus>` (the stop probe's own test); `par=<n>` (renders at once, 4); `old=<dir>` (the compare mode: a full copy of `src/engine/audio` at another commit; `&diff=1`, `k=<n>`; [audio.md §7](../architecture/modules/audio.md#7-testing-and-offline-rendering)) (`window.__vqa`) |
| `sandbox/thaw.html` | the Thaw ([EVERMERE_CAMPAIGN.md §6.1](../contracts/EVERMERE_CAMPAIGN.md#61-the-frozen-year-thaw); `src/game/thaw/`, `ThawField.js`): a frozen test valley built in the page — a belfry on a terrace, a river and its falls, an icicled village, a windmill, every tree kind and stone, a wayside chime — saved to the browser slot `zz-thaw-<case>` and played in the game under the cinematic look | `case=valley` · `small` (without one: buttons); `extra=` more query for the game, appended as given (URL-encode it) (`window.TH` in the game after `import('/sandbox/thaw.js')`) |
| `sandbox/seasons.html` | the seasons' textures, trees' textures and ground sprites ([SEASONS_LOOK.md](../design/SEASONS_LOOK.md)); `sandbox/seasons.js` also exports the 48 × 40 test plots (`seasonPlot`) the `seasons.*.json` checks play | `scale=` (3); `case=spring` · `summer` · `autumn` · `winter` · `aurora` · `winterday` plays that plot (slot `seasons-<case>`; `frozen=1`: under the frost, slot `seasons-<case>-frozen`) (`window.__seasons`) |
| `sandbox/props_ev.html` | *The Bells of Evermere*'s architecture's 17 textures tiled, and buttons that play its test level (`propsEvLevel`: every belfry, ship, monument and smithy piece, icicles, ice crags and rocks, snow drifts, the frozen windmill) at 7.5, 12, 16.6 and 22.5 h (slots `props-ev-<h>`, the dot a dash: `props-ev-7-5`) | `scale=` (3) (`window.__propsEv`; in the game `install()` → `window.EVP`) |
| `sandbox/guardians.html` | Rimehart's and the Harvest Mawkin's sheets; `sandbox/guardians.js` also builds the guardians' fight fixture (slot `guardians`) | `kind=rimehart` (default) · `mawkin`; `view=sheet` (default; `scale=` 1) · `poses` (`set=` poses, prefixes or `all`, `dir=left,right,down,up`, `scale=` 3); `bg=snow` · `shade` · `wheat` · `stubble` · `ash` (`window.__guardians`) |
| `sandbox/gullet.html` | Old Gullet's head and arms sheets and FX frames, zoomed on pale ice and dark water (`gullet_art.js`; the bay fixture is `gullet.js`'s) | `view=sheets` (default) · `head` · `arm` · `fx`; `zoom=` (2, 1–6); `poses=` (a comma list) (`window.__gulletArt`) |
| `sandbox/king.html` | the Hushed King's sheet in its four direction rows and the king package's FX frames in their game tints (`king_sheet.js`; the fixtures are `king.js`'s) | `view=poses` (default) · `fx`; `zoom=` (3); `bg=` (`snow,ice,night`); `set=` (a comma list of poses) (`window.KING_SHEET`) |
| `sandbox/ev_audio.html` | *The Bells of Evermere*'s audio QA and listening page: the nine tracks, the 36 sounds and the three layers rendered offline and measured ([audio.md §7](../architecture/modules/audio.md#7-testing-and-offline-rendering)) | `only=music` · `sfx` · `amb` (one part) · `cost` (the timing gates alone); any other value (`only=flow`) runs none of the parts, only what every run does — the sections asked for before the pack, the race, the flow, CombatMusic and the director (`window.__eva`) |
| `sandbox/sky_textures.html` | the sky city's 26 textures (`pixel/textures/sky.js`, `SKY_TEXTURE_NAMES`) and its materials (`world/sky/materials.js`, [§8.2.3](#823-the-sky-city--aurelis)) | `view=atlas` (default: each texture tiled zoomed and at 1:1 with its emissive mask and normal map; `group=marble` · `islands` · `glow` · `plants`, `only=a,b`, `scale=`) · `lit` (every material of `skyMaterials` on a box, a cylinder and a sphere under the sky palette, the sheen's environment bound to the page's dome, PostFX as the game's under the sky level's post and dome look — `SKY_POST` with the plain camera's exposure and grade base, `SKY_DOME`; no floor reflections: the page sets no stage) · `scene` (a terrace over the void at the game's framing); `time=day` (10 h) · `night` (22.5) · `noon` · `golden` · `dusk` · `morning` or hours (`window.__skytex`: `ready`, `info()` — draw calls, programs, triangles, the painting time —, `frames(n)`, `setTime(h)`) |
| `sandbox/sky_props.html` | the sky city's props in the game's own pipeline: a marble platform over the void built by `World` (the sky kit, the undersides, the cloud sea and scenery, batching, emissives, the light pool, particles) under the sky palette and post look (`SKY_POST` with an opened view's exposure, as a vista shows it) | `type=` one type the sky city owns, or `lamppost` / `signpost` (their gilded style, §15 of SKY_CITY.md; without it: a grid of every type and kind, the street furniture in its front row) · `kind=` (`opts.kind`; the cathedral's `roof`, the beam's `color`) · `opts=<json>` over the catalog's defaults · `view=front` · `high` · `low` · `top` · `under` · `far` · `game`, `yaw=` `dist=` `pitch=` · `hour=` (10) · `dof=` (× the blur) · `style=viaduct` · `balustrade` · `fall=1` (a fall into the void) · `clean=1` (`window.SKY`: `ready`, `items`, `frame(id, view)`, `rebuild(params)`, `setHour(h)`, `stats()`) |
| `sandbox/sky_world.html` | a 72 × 60 sky level built in the page — three islands, two viaducts, every sky type and kind, two falls into the void, two vistas, `environment.sky` with distant islands and peaks — stored in the browser slot `skytest` and played in the game (`game.html?level=local:skytest&autostart=1`) | the page's own query goes on to the game (`?look=cinematic`, `&fixedstep=1`); `sandbox/sky_world.js` exports `skyWorldLevel()` and `SKY_WORLD_SPOTS` (named places for `__game.teleport`) |

### 8.2 Scripted suites

| Suite(s) | Run with | Checks |
| --- | --- | --- |
| `core.actions.json` (+ `core.audio.actions.json`, `core.audio2.actions.json`) | `--page=sandbox/core.html` | 12 sync self-tests (`runAllTests().allOk`; `moveVector` — up, a diagonal of length 1, none — replaced the simulated-gamepad test on 2026-10-14), real W / Q / E presses, resize and delayed-sfx tests, offline audio analysis |
| `textures.actions.json` | `--page=sandbox/textures.html` | `check()` (colour spaces, cache keys), galleries and dioramas |
| `sprite_art.actions.json` | `--page=sandbox/sprite_art.html` | sheet counts, robustness evals, galleries |
| `sprite_runtime.actions.json` | `--page=sandbox/sprite_runtime.html` | play / setFrame semantics, day and night views, particles; `testRegistryAndWarnings()`: `SpriteManager` removals from inside an update skip no sprite (SPR-06), one warning per unknown animation name (SPR-13), `parseColor` numbers / CSS names / hex / the unknown-colour warning (PROP-11) — a failure throws a page error |
| `terrain.actions.json` (+ `.quick`, `.detail`, `.perf`) | `--page=sandbox/terrain.html` | `runTests()` (36 assertions), views and hours, build timings |
| `props.interior.json` | `--page=sandbox/props.html --query=mode=interior --fps=0 --wait=2500` | the interior furniture: `check()`, `furnitureCheck()` (every piece's colliders equal its catalog footprint, `interiorFootprint`), the three rooms at the room camera by day and night, the gallery rows |
| `interior_room.game.json` | `--page=game.html --query= --wait=1500 --fps=0` | a furnished test room (`sandbox/interior_room.js`, `environment.interior`) played through `__luminati.playLocal` (browser slot `furniture-test`, removed at the end): by day, at the north wall, at night |
| `editor_shell.furniture.json` | `--page=editor.html --query=new --fps=0` (saves nothing) | the same room in the editor: every piece built in the 3D view, picked on the 2D map, the 2D sketches, the Interior palette group |
| `props.actions.json`, `props.flame.json`, `props.wind.json`; `props.gallery.json`; `props.merge.json` | `--page=sandbox/props.html`; `--query=mode=gallery`; `--query=merge=1` | `check()`, `disposeTest()`, flames, wind, merged batches |
| `lighting.actions.json` (+ `.quick`, `.shadow`) | `--page=sandbox/lighting.html` | the day cycle, shadows |
| `lighting_engine.actions.json` | `--page=sandbox/lighting_engine.html` | shadow-frustum lag through the real Engine |
| `postfx.actions.json` (+ `.flicker`, `.nan`, `.perf`, `.robust`) | `--page=sandbox/postfx.html` | DOF, bloom, grade, the cinematic stage (`warmup()` with it switched on makes it and compiles exactly its 4 programs, and drawing it adds none — a page error otherwise; shots `cinematic` — the engine defaults with the stage on — and `cinematic_no_streaks`: no streaks or oval bokeh, only its grade); temporal flicker; NaN resistance; GPU timings; refocus robustness |
| `ui_art.json` | `--page=sandbox/ui_art.html --query= --fps=0 --width=1280 --height=720` (also `--lang=ja` / `zh`, `--width=1920 --height=1080`) | the pixel UI kit ([PIXEL_UI.md](../specs/PIXEL_UI.md)): every frame style, glyph, keycap, bar, icon, portrait, the logo of every shipped title and every type role, drawn at the page's `--px`; checks every painter case's hash (FNV-1a over size and RGBA) against the baseline `sandbox/ui_art.hashes.json` — recorded while the cases matched mockup G's own code; a changed or missing hash fails; after an intentional art change re-record it from `__uiArt.hashes()` in en, ja and zh, merged as its `comment` says; the portrait, sprite-crop and minimap cases read `public/levels/cinderwatch-pass.json` and the traveler preset, so a change to either means re-recording those cases —, the palette tokens, the Jersey aliases' widths, the scale table, `fitScale`, the shipped titles and `canLogo` (`?page=logo`, `?page=titles` for single sheets) — a failure throws a page error |
| `ui.actions.json` | `--page=sandbox/ui.html` | title, banner, dialog, choices (ArrowDown then F picks answer 1: `results` `[1]`, the dialog closed), HUD, animations stopped after the title; toasts hit-tested over the banner and the dialog (UI-06), `DEFAULT_CONTROLS` with the world map and zoom keys (UI-07), drawn arrow keycaps (UI-03) — a failure throws a page error |
| `game.look.json` | `--page=game.html --query=autostart=1 --wait=0 --fps=0 --strict` (it `goto`s its other pages; ≈ 40 s) | the page's post look ([CINEMATIC_LOOK.md](../design/CINEMATIC_LOOK.md); helpers `sandbox/game_look.js`, `window.LK`): Emberfall without `?look=` — `state().look` `diorama`, the stage off and never made, 57 programs; with `?look=cinematic` — every `CINEMATIC_LOOK` value in the settings (the grade's temperature and saturation in Weather's tuning), 61 programs at load (+ the stage's 4) and still 61 after a night by the lamps, the grade reading the streak target and adding it, the streak target holding light; *Emberfall — Open Doors* with it — a travel into the inn arrives and keeps the same PostFX, the same stage and the look. Also at `--width=1366 --height=768` (an odd half width: the streak prefilter's corner tap). A failed check is a console error and a page error |
| `governor.json` | `--page=game.html "--query=level=aurelis&autostart=1" --wait=0 --fps=0 --strict` (also at `--width=1920 --height=1080`; Emberfall `--query=autostart=1`, Cinderwatch Pass `"--query=level=cinderwatch-pass&autostart=1"`, a title `--query=level=aurelis`): run it **alone** on the GPU (`nvidia-smi` ≈ 0 % first — another run's GPU work makes the frames late without stepping the governor, so the tours could not see a wrong step, and it moves the driver's clock, which sets the readings and the climb); its first step imports `/sandbox/governor_check.js` from the site root: no `--base`; ≈ 7–8 min on Aurelis (428–469 s), 3.4–5 min on the others (204–287 s) | the resolution governor in the game ([GAME.md §11.2](../architecture/GAME.md#112-resolutiongovernor), [PERFORMANCE.md §3.9](../architecture/PERFORMANCE.md#39-resolutiongovernor); helpers `sandbox/governor_check.js`, `window.GOV`): every window judged by the governor's documented defaults written into the check as literals (`RULE`: `slowMs` 13.5, `lateMs` 1.1 × 1000 / 60, `busyShare` 0.85, the 0.7 floor), never by its own fields — `ready()` fails when those differ, so a governor whose thresholds moved cannot pass by its own measure —; the scale still 1 after the load; `postfx.takeTimingsWindow()` (0 after `enableTimings(true)`, the window's stage minima summed and a new window begun, `timings` / `timingsMin` untouched, a stage that stops drawing gone from the next window while its EMA stays, and a window reads each stage's cheapest frame: with the pass alternating ≈ +0 / +6 ms frame by frame and each window closed by 0.3 s of the dear frames, `extra` must read under a quarter of the way from the cheap frame alone to the dear one — a mean or the last reading fails); every standard view — Aurelis's 22 QA views, another level's spawn at its own hour, noon and night, its golden-hour photo view and three villagers' spots, a title's title for 20 s — 6 s each from scale 1 with +0 and +3 ms of a full-screen ALU pass timed as the stage `extra` (per pixel: × 1.44 at 1080p): no step; +12 and +20 ms from scale 1 at the start view for 20 s: no sustained overload left above the floor (the last 6 windows — 3 s: the cooldown, the samples' refill and the count of 4 — all late, slow and busy without a step fail; frames that hover at `lateMs`, a GPU-bound 54.5–60 fps whose windows alternate around it, pass: reactive only), and +20 ms must step: a first step within 6 s of the load at both sizes on every page (the rule's own pace is its 6th window, 3.05–3.29 s measured; one window out of the count restarts it, ≈ 2 s more — 6 s allows that once); the load off: back to 1 within 50 s — a stall fails, with its last medians and their projections; 25 ms of CPU work a frame in an engine `update` listener for 30 s (`GOV.cpu(25)`: outside the GPU's queries, every window late, the GPU's share low) and a 30 Hz cadence for 45 s (`GOV.cadence(2)`: the engine stepped on every other animation frame, no load): no step — each probe fails if it did not make the frames late; one row per window (`GOV.trace(phase)`: the reading, its median, the frame interval, the scale; each probe begins its phase before it sets its load or moves the camera, so no phase's trace holds another's windows, and starts the governor afresh at its own start, `start` in its result, after 1.5 s at the start view). A failed check is a console error and a page error. Measured alone on the GPU on the final code (two batches, 2026-10-30 and 2026-11-04, all 16 runs exit 0 with `--strict`): no step in any tour (Aurelis 22 views, Emberfall and Cinderwatch 7 each, the title; both sizes; the readings 4.4–11.6 ms unloaded, 7.4–13.2 ms with +3 ms — ≤ 14.9 in the earlier batches —; the frames 16.67–17.7 ms on average, by the sitting's cadence); +20 ms → 0.8 at 1600 × 900 (by 6.1–6.3 s) and the 0.7 floor at 1080p (by 9.25–9.34 s, the frames there still late); +12 ms → 0.8 at 1080p (by 6.1–6.2 s), no step at 1600 × 900 (its frames 17.7–18.2 ms on average: at or under `lateMs`, never 4 late windows in a row); the late slow windows' busy share 0.89–1.3; back to 1 in all 24 back phases — 22.26–23.15 s from 0.8, 33.45–34.11 s from 0.7 (the rule's own pace) —, 13 of the 56 steps up through medians over `fastMs` (up to 10.77 ms on a downclocked GPU, 0.16 ms under the projection's bar: [KNOWN_ISSUES REN-16](../ai/KNOWN_ISSUES.md#resolved-2026-10-30); with the old up-step 19 of 26 such climbs had stalled); the CPU and 30 Hz probes never stepped (the GPU 0.17–0.50 and 0.18–0.56 of their intervals; the cadence's median over 13.5 ms in 175 windows, the CPU probe's in 8). With the check as it stands — the documented thresholds, the +20 ms step and the window's minimum asserted —, a third batch on 2026-11-04 (8 runs, all exit 0 with `--strict`): no step in any tour (1,867 windows, none late; the readings 4.6–8.4 ms unloaded, 7.7–12.9 ms with +3 ms; the frames 17.28–17.67 ms on average); +20 ms first stepped at 3.11–3.22 s, settled at 0.8 at 1600 × 900 (by 6.19–6.31 s) and at the 0.7 floor at 1080p (by 9.23–9.41 s); +12 ms stepped at 1080p on every page (0.9 at 3.06–3.17 s, 0.8 by 6.12–6.23 s) and nowhere at 1600 × 900 (its frames 17.70–17.77 ms on average); every late slow window the governor judged counted (123, at 0.91–1.03 of their interval); back to 1 in 22.9–23.12 s from 0.8 and 34.01–34.09 s from 0.7; `api()`'s alternating windows read the cheap frame (0.03–0.04 ms, the dear one 5.7–8.4 ms); the CPU and 30 Hz probes never stepped (the GPU 0.21–0.40 and 0.19–0.38 of their intervals). The pass is one test-only program, compiled by `ready()` (on a combat level `CombatSystem.programsAtLoad` is raised by it, so the watchdog of programs compiled mid-game stays quiet). |
| `game.contextmenu.json` | `--page=game.html --query= --wait=4000 --fps=0 --strict` (≈ 20 s) | the browser's context menu stays shut in the game: real right clicks (puppeteer) on the title, the world (the canvas) and an open dialog window raise `contextmenu` events that are cancelled; one in a text field of the debug panel is not (its menu stays). A failed check is a console error and a page error |
| `ui.cursor.json` | `--page=game.html --query=autostart=1 --fps=0 --strict` (also at `--width=1920 --height=1080` and `--width=1024 --height=768`; ≈ 15 s) | the mouse cursors ([PIXEL_UI.md §3](../specs/PIXEL_UI.md#3-the-root-uijs-f-core), D29): the page has `lu-cursors` and the 3D view's computed cursor is the gilt arrow (`image-set(…)`); the arrow's image is 10 × 16 cursor pixels of `cursorScale` device px; for px 2–5 at DPR 1–3 both cursors stay within 32 CSS px and use 1 … `px` device px a pixel; a dialog answer and the dialog window show the gauntlet, not the arrow. Headless screenshots draw no mouse cursor: the shot `01_cursors_over_the_game` paints both, magnified, over the game. A failed check is a console error and a page error |
| `ui.choice.json` | `--page=sandbox/ui.html --query= --fps=0 --strict` (also `--lang=ja` / `zh`, at `--width=1280 --height=720`, `--width=1920 --height=1080` and `--width=1024 --height=768`; ≈ 1–2.5 min) | a dialog's mash-proof answers (DialogBox `choose`, `choiceQuiet`, `choiceReact`, `isChoiceReady`; [ui.md §3](../architecture/modules/ui.md#3-dialogbox)), helpers `sandbox/dialog_choice.js` (`window.DC`), real key events and real mouse clicks: Space every 120 ms through the typing and onto the answers for 2 s never picks; quiet → ready in ≈ `choiceQuiet` + `choiceReact`; armed answers ignore Space (the F keycap hops; a second Space restarts the hop) and Esc; a hover moves the cursor without arming; F inside the quiet restarts it, F / Enter after it pick the cursor's answer; an F within `choiceReact` (0.2 s) of arming picks nothing and locks the list again — look hidden, the quiet restarted — and it is ready ≥ 0.45 s later (`DC.react()`); answers that appear under a resting pointer keep the cursor on the first and F picks the first (`DC.restMeasure()`, a harness `move` onto `DC.restAt`, `DC.restOpen()`); ArrowDown while locked moves and arms (F picks index 1); ArrowUp wraps; a click on an answer picks it even locked; a window click picks nothing (locked: the quiet restarts; armed: the keycap hops) and pages on through text; a one-item list; a held window carrying a question; band, cursor and keycap hidden while locked and shown when armed (computed style); the keycap 11 × 11 at whole art px, inside the window, clear of every label. Shots `01_answers_locked`, `02_answers_armed`, `03_menu_locked`, `04_menu_armed_moved`. A failure is a console error and a page error. Its first step imports `/sandbox/dialog_choice.js` from the site root: run it without `--base` |
| `title_ui.json` | `--page=sandbox/title_ui.html --query=state=plain --fps=0 --wait=1500` (also `--lang=ja` / `zh`, at `--width=1280 --height=720`, `--width=1920 --height=1080` and `--width=1024 --height=768`) | the title screen ([PIXEL_UI.md §5](../specs/PIXEL_UI.md#5-component-recipes)): every key and pointer path of the level chooser (the changed prompt shows the Enter keycap alone), the menu (Continue / New journey) and the language row (L focus, ← →, Enter, Esc; a click), texts inside their plates, nothing over another, the logo and the rows inside the screen, the logo's fits, no group shrunk from 512 × 360 art px up; shots of each state — a failure throws a page error |
| `map_ui.json` | `--page=sandbox/map_ui.html --query=case=cinderwatch --fps=0` (also `case=emberfall`, `case=campaign`; `--lang=ja` / `zh`; the three sizes) | the minimap and the world map: the minimap's party hashes, the *Companion* legend row, the world map not laid out before it opens, the markers drawn over the region names (`at()` moves the player onto a marker), both maps shot |
| `story_ui.json` | `--page=sandbox/story_ui.html --query= --fps=0` (also at `--width=1280 --height=720`, `--width=1920 --height=1080` and `--width=1024 --height=768`; also `--lang=ja` / `zh`: `sandbox/story_ui.js` compares the UI's words in the page's language) | the story UI: journal (keys, clicks, wheel, closes, empty and hostile data), emotes (pool, expiry, culling), cutscene letterbox with a dialog, the skip ring, `setHudVisible`, toast kinds, the end card's guard and dismissal, `disableStoryUI`; a failed check throws a page error (exit 1) |
| `story_ui.bark.json` | `--page=sandbox/story_ui.html --query= --fps=0` | the barks' placement: lifted over a shown interaction prompt, turned over under the speaker's feet when there is no room above (`is-flipped`), a bark from before a conversation stepping aside in it while one the conversation says stays |
| `party_ui.shots.json` | `--page=sandbox/party_ui.html --query=combat=1 --fps=0` (also `--lang=ja` / `zh`, `--width=1280 --height=720` / `1920 × 1080` / `1024 × 768`) | shots of the party states: Sela's frame, the frame when down, the tactics panel |
| `party_ui.timing.json` | `--page=sandbox/party_ui.html --query=combat=1 --fps=0` | report only: the tactics panel's open cost (first and later opens) and its input costs |
| `party_ui.json` | `--page=sandbox/party_ui.html --query= --fps=0` and `--query=combat=1` (also at `--width=1280 --height=720`, `--width=1024 --height=768`, `--width=1920 --height=1080`, and the short windows `--width=1366 --height=640`, `--width=1280 --height=600`, `--width=1024 --height=600`; also `--lang=ja` / `zh`) | the party UI (docs/specs/PARTY.md §6): the tactics panel by keys and mouse (rows, cards, values, members, presets, the focused row scrolled into view where the body scrolls, every `onRule` a full valid rule, `setRule`, `open()` while open keeping the member and the row, Esc / a click outside / the game closing it, `onClose`, the four sounds, hostile and no members), the party frames (placement under the location plate or the vitals, clear of the controls legend — compact without MP bars on short or wide windows —, no DOM write without a change, list changes, `setVisible`, `setHudVisible`, the dialog dim; low HP, down, fighting on combat), the maps with no / an empty / a party (canvas hashes), `dispose`; a failed check throws a page error (exit 1) |
| `launcher.json` | `--page=index.html --query= --fps=0` (dev server only: it reads the level API; also with `--base=project`) | the launcher ([`tools/vite-launcher.js`](../../tools/vite-launcher.js), the list written into `index.html`): its links against the level API's lists (`api/levels`, `api/campaigns`) — a Play (`game.html?level=`) and an Edit link (`editor.html?open=`) per file in `public/levels/`, a Play link (`game.html?campaign=`) per campaign and an Edit link (`editor.html?open=<c>/<level>`) per file in its `levels/` folder —, the editor links (`editor.html`, `?new`, `?new=room`) and the dev links (`sandbox/index.html`, `docs/INTRODUCTION.md`), no link from the site root, no *Not listed* note; then a real click on Willowmere's Play opens it in the game (`game.html?level=sample-hamlet`) and one on a campaign level's Edit (`ferrymans-lantern/mill-cellar`) opens it in the editor — each link scrolled to at once (`behavior: 'instant'`), clicked only once it stands still (its place alike over three 50 ms reads) and is the element under the click's point (since 2026-10-28: a smooth scroll still ran ≈ 520 ms, so the old 300 ms wait clicked beside the link under `--base=project`). A failed check throws a page error (exit 1). Screenshots: the launcher, the game, the editor |
| `gallery.json` | `--page=sandbox/index.html --query= --fps=0` (also at `--width=375 --height=812`) | the sandbox gallery ([`sandbox/index.html`](../../sandbox/index.html), KNOWN_ISSUES TOOL-26): every card in a group, one card per page, each card's links to its own page only, no link from the site root, every link resolving to a page (status 200, HTML, not the dev server's fallback for a missing file — the launcher excepted, which is that fallback), no sideways scroll; shots of the top and the UI, Vanquish and Evermere groups. That every `sandbox/*.html` has a card is checked outside the page (the harness cannot list the folder): `comm -3 <(ls sandbox/*.html \| xargs -n1 basename \| grep -v '^index.html$' \| sort) <(grep -o 'href="\./[a-z_0-9]*\.html' sandbox/index.html \| sed 's/href="\.\///' \| sort -u)` prints nothing. A failure throws a page error |
| `editor3d.actions.json`, `editor3d.audit.actions.json` | `--page=sandbox/editor3d.html --query=` | 3D viewport tour, stroke robustness |
| `editor3d.real.actions.json` | `--page=sandbox/editor3d.html "--query=level=emberfall&realtools"` | the real tools on Emberfall |
| `editor3d.tilemap.actions.json` | `--page=sandbox/editor3d.html --query=level=emberfall` | incremental terrain rebuilds equal full builds |
| `editor3d.app.actions.json` | `--page=editor.html --query=open=emberfall` | the viewport inside the real editor |
| `editor_shell.{build,io,tools,keys,map2d,inspector,perf,perf2,audit}.json` | `--page=editor.html --query=open=emberfall --fps=0` | menus, tools, keys, 2D map, inspector, file I/O, stroke timing, audit regressions |
| `editor_shell.small.json` | same, plus `--width=1280 --height=720` | inspector and dialogs at 1280 × 720 |
| `editor_shell.playtest.json` | `--page=editor.html --query=open=sample-hamlet --fps=0` | the harness `tab` step following the play-test: F5, then `{ "tab": "last" }` with no `wait` lands in the `luminati-playtest` tab with the game loaded on the play-test slot (`?level=local:__playtest__&autostart=1`, plus `&i18n=<origin>` for a level outside a campaign: the table of the file it was opened from; mode `play`, the level's name), `{ "tab": 1 }` returns to the editor, `last` switches back; a failed check throws a page error (exit 1; with the pre-2026-10-07 harness it exits 1) |
| `editor_shell.cancel.json` | `--page=editor.html --query=open=emberfall --fps=0` (saves nothing) | interrupted strokes (KNOWN_ISSUES ED-16), in the split layout, in the 2D map (`T.fire`, pointer 7) and the 3D view (projected world points, pointer 41). Each case is ended by a `pointercancel`, a lost pointer capture and a window blur (3D: the blur, then a move without the button — a blur alone does not end a 3D stroke), then gets a late pointerup that must change nothing, and has a normal-release control: box select and click-narrowing leave the selection unchanged; Rectangle, Place region and fence apply nothing (no undo step, no open transaction; the next click does not finish the dropped fence); a Paint stroke, an object move and a player-start drag keep what was applied as one undo step (an interrupted spawn drag leaves the selection alone); in 2D also a switch to *3D only* mid-drag. The last step checks the level JSON against the opened one, no open transaction, no undo steps left, not dirty. A failed check throws a page error (exit 1; the old code exits 1). Screenshots `01`–`10`: held and cancelled previews |
| `editor_shell.issues.json` | `--page=editor.html --query=open=emberfall --fps=0` (saves nothing) | the editor fixes of 2026-10-07 (KNOWN_ISSUES ED-03 … ED-27), in the split layout: a lost release in the 2D map — a Rectangle ended by a move without the button applies nothing, a Paint stroke keeps what it painted as one step and stops painting, a second press of the same pointer drops the stale rectangle and runs its own, a right-drag pan stops (ED-27); a tool exception in the 3D view commits and shows "Tool error" (ED-17); F with nothing selected focuses the hovered 3D point and is not prevented, Escape / Delete are not, Ctrl+R is (ED-15); Alt / Shift / plain arrows nudge 0.1 / 2 / 0.5 with the Place tool (ED-19); a cancelled file picker resolves `null` and File › Open file from disk ends (ED-20); Ctrl+R turns a villager's `talkOffset` and chase `area`, the chickens' yard and the birds' `spotOffsets`, a 15° group turn keeps them with a notice (ED-03); the region *Only above height, world units* field (ED-21); a long region's label clamped into the view on both sides, picked where drawn, centred when its point is in view, hidden out of view, no unplaced label shown (ED-05); the 2D critter dots equal the 3D critters for every group, including a group scattered over the inn, in the split and the 2D-only layout (ED-11); the shortcut dialog lists every command key and a command added at run time (ED-22). Ends with the level as opened, not dirty. A failed check throws a page error (exit 1); the old code exits 1 with 32 page errors. Screenshots: the hovered-point focus, the clamped region labels, the critter dots |
| `editor_perf.json`, `editor_perf.stress.json` | `--page=editor.html --query=new --fps=0` (add `&perf=ember` for Emberfall at 64 × 64) | real-drag stroke frame times + the exactness check; the strokes are world points (`"drag": "P.path(…)"`), so they work at any window size |
| `sprite_art.combat.json` | `--page=sandbox/sprite_art.html --query=mode=combat --fps=0` | `__spriteCombat.verify()`: the 86 existing-sheet hashes equal `sprite_art.hashes.json`, every sheet of the 8 enemy kinds of COMBAT.md §10 (`COMBAT_KINDS`: slime … golem) × pose × direction, the player combat sheet, the FX atlas, value contrast ≥ 1.6, glow texels survive upload. Since 2026-10-15 the atlas is 1024² ([DRAGON_CAMPAIGN.md §8](../contracts/DRAGON_CAMPAIGN.md#8-the-foundations-stubs-what-exists-when-wave-1-starts)): it checks that size and the FNV-1a hash of its base region — the top-left 512², where the frames of §10.4 lie — against `58faf4d5` (`FX_ATLAS_BASE_HASH`, taken on the 512² atlas before it grew). *Vanquish the Evil Dragon*'s seven kinds are checked by their packages' checks ([§8.2.1](#821-vanquish-the-evil-dragon)) |
| `combat_fx.actions.json` | `--page=sandbox/combat_fx.html --query= --fps=0` | 11 checks (`__cfx.results.allOk`): quads and markers API, the draped height texture (and a deliberately slow 128 × 128 bake: still 4 texels per unit, sliced, no long task, the forced finish), one burst pool (the three victory / level-up presets share existing pools and sit at the bloom threshold), one program + one draw call per batch, input on / off the canvas, stick zoom, 35 combat SFX, battle / boss music; a second burst row shows the boss-death bursts before / after |
| `ice_crystals.json` | `--page=sandbox/ice_crystals.html --query= --fps=0 --wait=1500 --strict` | the ice mage's crystals: one draw call for 14, no GL or shader error; shots at the game, close and low cameras, golden hour / afternoon / noon / night, with and without the cold light, rising, the glint, the cracks |
| `ground_frost.json` | `--page=sandbox/ground_frost.html --query=clean=1 --fps=0 --wait=1500 --strict` | the ground frost and the soft / halo quads: shots of the racing cracks, the hold, the step and stair, the Blizzard's frost, the soft row with its halo, the hold at night (the halo mesh shown) |
| `combat_audio.actions.json` | `--page=sandbox/combat_audio.html --query= --fps=0 --wait=1000` (the analysis takes 35–80 s) | 12 checks (`__caudio.results.allOk`): no NaN, true peak ≤ −1 dBTP, truncation cuts ≤ −50 dB, no gain steps or leaks, role loudness windows, 2–6 kHz ≤ the brightest peaceful sound + 3 dB, < 40 Hz ≤ 20 %, tracks within ±3 LU of the song, the stress / pack / boss scenes, the victory sequence; `identity().ok` (the peaceful audio against recorded numbers) and the live victory path through `CombatMusic`; a console error when `identity()` does not hold (so `--strict` fails). Screenshots: waveforms, spectrograms, the table |
| `ui.combat.actions.json` | `--page=sandbox/ui.html --query=combat=1` | the combat UI components (the skill slots' keycaps: `__sandbox.combat.keycaps()` must give `U1 \| I2 \| O3 \| C4`, one group per slot — a console error otherwise), the title destination rules (D then W does not travel; ArrowRight + Enter travels; glyph and label clicks), the death screen by a key after `armDelay` and by a pointer, and its priming; the world labels' HUD keep-out (`panelOverlaps()`: 0 with every panel shown and with the legend hidden; the drift in the open within 2 px — 0.56 px on 2026-10-28; 0 layout reads in the frame loop); *report only*: `WorldLabels.update`'s cost with 30 bars, 8 edge arrows, the reticle and 40 numbers set at once — on 2026-10-28 0.11–0.17 ms mean and 4.5–7.9 ms max, the max in the first frame, whose style update carries the new labels' recalc since the motions are pinned to their spawn (≈ 0.4 ms max before; [ui.md §10](../architecture/modules/ui.md#10-combat-ui-combat-levels-only)) |
| `enemy_ai.actions.json` | `--page=sandbox/enemy_ai.html --query= --fps=0` | `__sb.assertAll()` → 143 checks of the brains (incl. which player actions start a goblin back-hop), telegraphs, ledge shots, the off-screen rule, paths on the walk grid (chase up the stair to a ledge, the walled-off give-up with its calm, the walk home), zones, determinism, the per-sub-step cost |
| `combat.fight.json`, `combat.iframes.json`, `combat.death.json`, `combat.boss.json` | `--page=sandbox/index.html --query= --fps=0` (they save the fixture level of `combat_fixture.js` into browser storage and `goto` the game; run `combat.boss.json` **alone**: its greedy run steps ≈ 5 900 frames in one `eval`, which a loaded GPU took minutes to run — past the harness's protocol limit while it was 180 s; 30 min since 2026-10-22, §5.7) | the stepped combo (golden 21 / 13 / 23 = 57 at seed 1), costs, zones (`zoneAt` with `minY`), level-up, the shop (menu, *Tell me again*, *(not enough)*, the engaged refusal, the upgrade toast — read from the texts passed to `HUD.toast`, not the DOM, where it expires on a real timer — a menu screenshot — since 2026-10-14 the menu is answered with F once armed, and a Space on the locked and on the armed menu buys nothing; `05_shop_menu` shows the armed menu with its F keycap), ledge shots, photo freeze, resume guard, the legend (`tests.legend`: the 13 combat rows with *Choose an answer* plus Journal / Party, the same with `lastDevice = 'mouse'`, one keycap group per skill slot; shot `04_legend`; it replaced `tests.padLegend` on 2026-10-14) (each test's `fresh()` also pins the resume state, `_wasActive`, so a test right after a conversation does not lose its first press to the resume guard: KNOWN_ISSUES TOOL-19); perfect-dodge i-frames; death and respawn; the boss intro, phases, kneel cap, brazier stun, rim skid, ring roll (moves forced through `combat.boss.force`), victory, the results card after 100 stepped frames and the greedy-run length (≥ 30 s, phase 3 ≥ 7 s; 99.8 s — phases 29.4 / 37.1 / 33.4 s — since Cinderheart's HP went 1800 → 5200; 38.9 s before) |
| `combat.fight.cw.json`, `combat.boss.cw.json` | `--page=game.html "--query=level=cinderwatch-pass&autostart=1" --wait=6000 --fps=0` (`combat.boss.cw.json` **alone**, as `combat.boss.json`) | the same checks on Cinderwatch Pass, plus `tests.nav()` (the Ruins ledge archer walks home from the stair foot, a court goblin climbs to the ledge edge without winding up below, stair kiting without give-ups), the greedy run (96.6 s: 29.5 / 33.3 / 33.8 s; 39.9 s at HP 1800) and the equipped greedy run with every chest and shop ware (83.5 s: 24.8 / 30.1 / 28.6 s; 34.7 s at HP 1800), `tests.labelsBoss` (numbers on their anchors in the boss fight) |
| `combat.navrect.json` | `--page=game.html "--query=level=cinderwatch-pass&autostart=1" --wait=6000 --fps=0` (it `goto`s Gildhaven and Starfall Vale) | the enemies' walk grid rebuilt in part (`Nav.buildRect`, KNOWN_ISSUES STORY-04; helpers in `sandbox/nav_rect.js`): `equivalence()` makes random TileMap changes — box and circle colliders and walk surfaces added and removed, bridges with posts, half of them at a cliff, stair or water edge, some in the boss arena or across the map edge — and compares `flags`, `h` and the open / tight counts after each `buildRect` byte for byte with a fresh full build (`mismatches` must be 0; Cinderwatch's own grid with its arena test, a new `Nav` on the peaceful levels); `timing()`: full build against a 10 × 3 u bridge coming and going (medians, and a 200-run batch mean: `performance.now` is coarse). 2026-10-07: 0 / 300, 0 / 150, 0 / 150; full 5 / 14 / 20 ms, the bridge 0.05–0.1 ms |
| `party.combat.json` | `--page=game.html "--query=level=cinderwatch-pass&autostart=1" --wait=6000 --fps=0` | the party's companions in combat ([PARTY.md §5](../specs/PARTY.md#5-companions-in-combat-party-combat), [COMBAT.md §28](../contracts/COMBAT.md#28-party-allies); helpers `sandbox/party_combat.js`, manual stepping from `ready()`: every run repeats frame for frame): Pip joins as a warden, a ranger and a mystic and fights a glade pack alone (the player in god mode never attacks — every kill is the companion's, the player's XP and the kill count credited; the warden's goblins turn on it and hit back — the glade goblins are a pack of three since the party-of-four rebalance (2026-10-11): the warden's 3 kills in 531 frames; a mid-fight screenshot per class), `passive` never attacks in 10 s, `guardian` stays within leash + reach (3.96 u of 6.45), Mend by threshold (the player at 25 %, then itself; mystic and warden), evade (a filling circle and lane under it: a roll within a frame, outside after it; none with `evade: off`), the Ruins shaman's hex forced onto it (`allyTarget`: 4 rolls, 151 damage against 167 with evade off), down at 0 HP (foes back to the player at once) and up with 30 % 2 s after the fight (`ALLY.calm`; 5 s before PC27: after the combat's linger on top), then full, and talked to while the combat still lingers; `talkAfterFight` (PARTY.md §11 PC27, KNOWN_ISSUES PARTY-17): Pip on Hold Back in a settled slime fight (the pack's neighbours joined, Pip's AI holding) is refused a talk while the fight is on, then — every foe killed (`kill`) or sent home with the game's give-up calm (`home`) — talked to by `talkTo` on the next frame, the combat's linger running and paused by the talk, and the fight stays over; `space`: a pace from before the fight dropped while the combat holds him, then the Talk prompt where the fight left him and a real Space; `natural` (a warden on Balanced fighting the slimes and the pack's neighbours to the end: talkable 13 frames after the last death, the end of its thrust); `mend` (a Support mystic with a Mend due when the last foe falls casts that one Mend in the linger, 30 frames, then is talkable); `far` (the last foe frozen aggroed 20 u away: the fight is on, Pip held for the linger's 180 frames, then talkable) — all but `far` fail on the code before PC27; a rest, `healAllies` and the player's death (it stops, invulnerable) and respawn (full, 1.1 u from the player, placed by the party); the review fixes (PARTY.md §11 PC15–PC26) — `healStack` (three Support healers, the player knocked to 55 % four times: one Mend begun each time; before: all three, then two), `holdSteady` (three on Hold Back beside the still player for 10 s: 8–11 animation changes, none undone at once, 2–5 facing changes; before: 30–39 / 13–20 undone / 21–35), `leash` (Guard Me shooters while the player walks off twice: 24 attacks begun ≤ 4.78 u from the player — the bound is the leash 4 + 0.75 + the player's step —; before up to 6.9 u), `lead` (a goblin carried across the line of fire at 4 u/s, the pack's other two placed out of the way: ranger 13 of 16 hits, mystic 9 of 13; before 2 of 16, 1 of 13), `partyLevel` (`setPlayer` / `importProgress` keep the HP and MP fractions), `sleepingElite` (`target: strongest` never takes the quarry's sleeping elite boar), `ledgeAndPinned` (an archer on a ledge given up after ≈ 2 s under it, then the goblin; the warden right behind the player attacks in 65 frames; before: 846 of 900 frames under the archer, no attack in 600 frames) —; the boss arena — placed inside and held there 900 frames, 13 hits on the boss, the boss never on it; one left 14 u out waits 2.29 u from the gate; the gate opens at the kill and the companion leaves the fight after the boss's slow motion, before the combat's linger ends —; determinism (one fight twice: one digest, `f63d48d7` on every page load since 2026-10-21 — before, `Enemy.reset()` left the side of a foe's next detour, so the digest followed how many detours a glade slime made in the seconds of real-time play before `ready()`: `beacde39` for an odd count, `ee08f9ab` for an even one, flipping between loads once the load time put `ready()` near that slime's second detour, [KNOWN_ISSUES COMBAT-26](../ai/KNOWN_ISSUES.md#resolved-2026-10-21)); programs 63 before the join = after everything. A failed check throws a page error (exit 1). 2026-10-08 (after the review fixes and the balance pass): all pass, no console noise; 2026-10-11 (the level's table for a party of four; `lead` and `ledgeAndPinned` move the glade pack's third goblin too): all pass with the numbers above |
| `party.combat.balance.json` | `--page=sandbox/index.html --query= --wait=0 --fps=0` (≈ 3 min; every fight `goto`s `game.html?level=cinderwatch-pass&autostart=1&fixedstep=1`) | report only (PARTY.md §11 PC25; helpers `balance*` in `sandbox/party_combat.js`): the fixed-step bot of `combat_play.js` plays as a careful human (its `human` preset, seed 1) through the Ruins (Lv 2) and the quarry (Lv 3) beside one companion — warden, ranger, mystic on Balanced, warden and mystic on Support — and beside all three; the last step prints a row per fight: the companions' share of the kills and the damage, damage they took, downs, foes turned on them, HP healed, and how often a member's sprite covered more than a quarter of the player's body (nearer the camera). Deterministic; compare runs before and after a tuning change. Its player levels (`BALANCE_ZONES` in `party_combat.js`: Lv 2 in the Ruins, Lv 3 in the quarry) date from the solo table: since the party-of-four rebalance (2026-10-11) the packs there are Lv 7–8, so its rows do not compare with those recorded before; the play-through bot with the party (`combat.play.*.json`) is the balance measure now |
| `combat.programs.json`, `combat.perf.json` | `--page=game.html "--query=level=cinderwatch-pass&autostart=1" --wait=6000 --fps=0` (run them **alone**: frame gaps and tick times need an unshared GPU — under load the gap assertion fails even on known-good code, KNOWN_ISSUES TOOL-18) | programs after load == after a full tour and fight, no frame > 45 ms; draw calls ≤ 300 in the busiest zones, tick p95 ≤ 1 ms. 2026-10-11 (the companions and the party-of-four table): 63 = 63 programs; worst 240 draw calls, tick p95 0.4 ms. The frame-gap assertion of `combat.programs.json` is still flaky on a shared GPU (seen again during the *Vanquish the Evil Dragon* work, 2026-10-15, with the packages' checks running side by side): a gap failure beside other runs says nothing — run it again alone |
| `combat.peaceful.json` | `--page=game.html --query=autostart=1 --wait=5000 --fps=0` | Emberfall and Starfall: no `state().combat`, no combat DOM or bindings, combat keys do nothing, programs 57 / 59 |
| `game_levels.hostile.json` | `--page=sandbox/game_levels.html --query=case=hostile --fps=0` | the `hostile` level (KNOWN_ISSUES LVL-17: `Object.prototype` names — `HOSTILE_NAMES` in `game_levels.js` — in every field that is looked up, and `{"toString": 1}` values where the load converts) loads in the game and then in the editor (`goto editor.html?local=test-hostile`). Game: exactly the 15 expected load warnings (12 *Unknown object type … skipped*: the 10 names plus an object and an array `type`; 2 legend keys; 1 row count), the defaults for the unconvertible values (`region_2`, `subtitle` "", `version` 1, `waterLevel` 0.4, 24 rows of 32), and where the load keeps values (LVL-18: no value `String()` cannot convert left anywhere; an NPC's `name` / `portraitColor`, a legend `top` / `riser`, a house's `opts.roof`, environment `backdrop` / `title.title` dropped for their defaults; the NPC talks), the colour names three.js resolves through `Object.prototype` (LVL-19: two `light` colours → #ffb46b, a particle area's `color` / `colorEnd` / `colors` → white, none black), the fallbacks (flat stairs tiles, magenta textures, both falls toward +Z with frozen direction vectors and no NaN vertex, chickens, villager / wander / down, the scripts' NPCs on their own dialogue, the shop inventory `{ constructor, __proto__ }`), two screenshots. Editor: the *Opened with warnings* list, the paint palette without the long legend keys, painting them changes nothing, paste and `insertObjects` with prototype types (level unchanged, no open transaction), the Inspector on every hostile object, picking over the flat stairs tiles, the particle preview with an unknown preset (a warning, no console error), character-sheet hashes for prototype colour names, a paste of hostile `textKeys` (prototype names, wrong shapes, repeated keys, tags on lines with no text, lower-case tags: cleaned, nothing kept that is not an own well-formed key) and the inspector's read-only key lines and Edit › *Find by text key…* on them. A format step checks the default `waterLevel` 0.4 (LVL-06), the ford rule of `isWalkablePoint` / `validateLevel` (LVL-13) and `normalizeLevel` dropping unconvertible legend / environment / water values. A failed check throws a page error (exit 1); with the old code it exits 1 (since 2026-10-07 the old game does not even start: a legend texture name `{"toString": 1}` threw in `TextureLibrary.has`) |
| `cinderwatch.tour.json` | `--page=game.html "--query=level=cinderwatch-pass&autostart=1" --wait=6000 --fps=0` | every zone at yaw 0 / ±60 (≤ 200 calls with enemies hidden), draped lanes, waystones, night shots |
| `combat.hud.tour.json` | `--page=game.html "--query=level=cinderwatch-pass&autostart=1" --wait=7000 --fps=0` (also `--lang=ja` / `zh`, at `--width=1280 --height=720`, `--width=1920 --height=1080` and `--width=1024 --height=768`) | the combat UI in the game, shot for review (cooldowns and the loot feed, the level-up card, the boss bar, the results card, edge arrows, the death screen); fails on the legend beside the boss bar, beside the results card (it comes back once the card has gone) or under the death screen, a level or results card over the area banner, the banner's keep-out, skill names running into each other, edge arrows closer than 19 art px |
| `hud.help-tab.json` | `--page=game.html --query=autostart=1 --wait=0 --fps=0 --strict` (also `--lang=ja` / `zh`, at `--width=1280 --height=720`, `--width=1920 --height=1080` and `--width=1024 --height=768`) | the folded controls legend's tab (`.lu-help-tab`, helpers `sandbox/hud_help_tab.js`): sampled every frame from the page's first frames to 2.5 s into play, the tab never shows while the game opens the legend; H folds the legend into the tab — the H keycap and its label, 10 art px in from the left and above the bottom — and opens it again; the tab steps aside during a dialogue and comes back after it; `showHelp(false, { tab: false })` folds without the tab |
| `hud.help-tab.campaign.json` | `--page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1" --wait=0 --fps=0 --strict` | on a campaign that opens with a cutscene: neither the legend nor the tab during the opening; after it the legend stays folded and its tab shows; the tab steps aside under `lu-root--boss`, `--results`, `--death`, `--dialog` and `--nohud` and comes back; H opens the legend |
| `gildhaven.tour.json` | `--page=game.html "--query=level=gildhaven&autostart=1" --wait=8000 --fps=0` | 26 views of the town at the default camera (fails above 300 draw calls), and no shader program compiled after load (KNOWN_ISSUES REN-13) |
| `gildhaven.shadows.json` | `--page=game.html --query= --wait=500 --fps=0` (its first step saves Gildhaven **without** the two pines by its spawn to browser storage and opens it with `__luminati.playLocal`) | the load-time shadow primer (KNOWN_ISSUES REN-13): with no pine near the spawn, the program count at load (59) does not grow at High Town and five more districts; without the primer it went 58 → 59 at the Abbey Plaza (exit 1) |
| `campaign.travel.json` | `--page=game.html "--query=campaign=ferrymans-lantern&autostart=1&new=1" --wait=500 --fps=0` | the demo campaign: a walk across the seam (arrival past the way back), the bridge and its debris by flag, the locked cellar door (`locked` text, then the key), the interior, the combat level (combat HUD and bindings on, `showcase()` compiles nothing: 63 = 63) and back (combat gone: no HUD class, no `attack` binding, no `__game.combat`), chapter two's variant, save and continue after a reload; the program count before and after 2.5 s of play in each level |
| `campaign.title.json` | same query | a saved game → the title's Continue / New journey row (hint, verb), New journey travels to the start with no flags |
| `campaign.cleared.json` | same query (`--wait=5000`) | defeated enemy groups stay defeated (KNOWN_ISSUES CMP-03): the quarry's floor pack killed with `combat.kill` (the `cleared` event runs), the save's `cleared` after a travel out, back in the quarry the pack is not there — no kill, drop, XP or story run, its slimes fallen and hidden —, a waystone rest brings it back (the list emptied), killed again, saved, and after a reload's Continue it is gone again. A failed check throws a page error (exit 1) |
| `combat.presence.json` | `--page=game.html --query= --wait=0 --fps=0` (its first step plays the combat fixture with `when` / `unless` on the slimes, the goblins, the boss, a chest and a waystone, plus an event for a story, through `__luminati.playLocal`) | live combat objects (KNOWN_ISSUES CMP-04): at load the absent ones out of play (hidden, dormant, `enemies.absent` 4, the boss's arena open on the walk grid with no map marker, the chest and the waystone without prompt, collider, paint or marker); `story.set` brings the slimes (at home, no reward; before / after screenshots), takes the goblins mid-fight (lock-on, aggro, tokens and the minimap dots gone, home at full HP, engaged off after the linger) and back, keeps a fallen slime fallen, a rest revives an absent group without showing it, the boss comes (arena closed on the grid) and goes mid-fight (gate open, fight over, adds hidden), the chest comes, is opened, goes and comes back offering nothing, the waystone comes, is attuned and goes (the checkpoint back to the spawn, no rest there), `markGroupsCleared` on the boss (defeated, off the map, no kill or XP; a rest keeps it); 54 programs at load = after all of it; `applyPresence` 0.1 ms median. A failed check throws a page error (exit 1) |
| `campaign.prepare.json` | same query | the next level built ahead (KNOWN_ISSUES CMP-01): four rounds of millbrook → mill-road → old-quarry → mill-road → millbrook, each travel after a walk toward its exit; per travel the times (`travelMs`, `buildMs`), the preparation (`prepUsed`: used, CPU ms, slices, longest slice / step), the world's hash right after the build, draw calls, programs; per walk the rAF gaps (`max`, frames over 25 / 34 ms); `CP.summary()` at the end. Run it on the code before a change for the comparison (`prep` fields are null there) |
| `campaign.prepare.big.json` | same query | the same for a 128 × 128 level: Gildhaven saved to a browser slot and played as `mill-road` (`&level=local:cmp01-gildhaven&as=mill-road`), four rounds of a travel to millbrook and back after a walk toward the exit |
| `campaign.prepare.checks.json` | same query | a flag set just before the travel (the level built ahead is not used; the bridge is there), the level built again with the flag (used), a story change that moves nothing (kept), a prepared world that fails to attach and a build that fails (both rolled back to the level left; two `could not enter` console errors are expected), the next travels |
| `campaign.interior.json` | same query | rooms (`environment.interior`, CAMPAIGN_FORMAT.md §6.3 — the levels set aside; helpers `sandbox/campaign_interior.js`, `window.CI`): Millbrook in the rain → the mill cellar (built; Millbrook set aside as the parent; no rain, snow, snow cover or grey sky inside, the rain going on outside) → R in the cellar (the weather changes outside — toast "… outside" —, none shows) → Millbrook leaving at once (attached again, not built; its world hashes as when it was left; the cellar kept as the last room; the rain back) → the cellar and back after waiting 2.5 s by the door (a flag set in the cellar: Hollis gone on return) → at once again. Per travel the times, `kept`, programs at the arrival = after 1.5 s of play, lights 12, the GPU memory and scene size (the same on every return: no leak), the villagers present, animated and walking, nothing built ahead toward a level set aside, travel ≤ 0.65 s and swap ≤ 0.3 s. Then a level set aside that fails to attach and a build that fails with the town set aside (rolled back, nothing set aside after, no ghost copy in the scene, no more memory; two `could not enter` console errors are expected), the travel to mill-road (everything set aside dropped, every geometry and material of the dropped level disposed, the same memory as a mill-road visit with nothing set aside), and a chapter that swaps Millbrook's file while it is set aside (`lantern-found` set in the cellar: Millbrook built from `millbrook-dusk`, not attached; the cellar kept); then a save in the cellar in the rain and Continue after a reload (the rain kept outside, none inside, nothing set aside, the town built on the way out), and a room with a running clock and `weather: snow` played from the browser slot `ci-room-clock` as `mill-cellar` (no weather of its own, rain set there not shown, shown outside, attached again on return; the slot removed). A failed check throws a page error (exit 1) |
| `campaign.interior.big.json` | same query | the same with a 128 × 128 town: Gildhaven (plus a door to the cellar, its entrance, a crate stack `when: ci-crates` and a lamp `unless: ci-crates`) saved to the browser slot `ci-gildhaven` and played as `millbrook`; first four round trips with `campaign.keepRooms = false` (the old path: the "before" times, at once and after waiting 2 s), then seven travels with the levels set aside (attached again, the same hash, memory, scene and programs on every return; the flag set in the cellar brings the crates — shown, colliders in — and takes the lamp, its light hidden in the pool); the slot is removed at the end |
| `campaign.exit-prompt.json` | `--page=game.html "--query=campaign=emberfall-interiors&autostart=1&new=1" --wait=3000 --fps=0 --strict` (≈ 20 s) | a room's Space exit at its far end (KNOWN_ISSUES CMP-21): into the inn, S held with real key events through the door gap to the far end of *Go out* (past its centre, facing out) — the prompt is on; Space there travels to Emberfall. Shot `01-far-end-of-the-exit` |
| `campaign.open-doors.json` | `--page=game.html "--query=campaign=emberfall-interiors&autostart=1&new=1" --wait=1500 --fps=0` (≈ 2½ min; English only — it compares villagers' English lines, KNOWN_ISSUES I18N-10) | the rooms demo *Emberfall — Open Doors* ([design page](../design/campaigns/emberfall-interiors.md); helpers `sandbox/campaign_open_doors.js`, `window.OD`, on top of `campaign_interior.js`): the campaign starts in the town; Corporal Hale's hand-written script (its second-visit line) and a room villager's dialogue; the inn's door, *Go out* and the stairs walked with real key presses (W / S / D, the prompt `Enter` / `Go out` / `Go upstairs` / `Go downstairs`, Space); then every building's door and every staircase there and back through `__game.campaign.exit`: each arrival in the right level at the exit's entrance (< 0.6 u), 12 point lights for ≤ 12 descriptors and beside them the 4 combat VFX lights parked (`state().vfxLights` `{ count: 4, held: 0, lit: 0 }`, 16 point lights in the scene), no program compiled after the arrival, `kept` as expected (the first visit built — from the level built ahead while the player stood by the door —, the town, the last room and the other floor attached again with the hash they were left with); a screenshot per room (`01-inn` … `10-lodge`). Then a second tour of every building and the town alone after each (nothing set aside, nothing built ahead): the same GPU memory, programs and scene size (no leak); travel times: every level set aside back in ≤ 0.65 s (measured ≈ 0.38–0.42 s), every first visit built ahead in ≤ 0.7 s (≈ 0.44–0.47 s). A failed check is a page error (exit 1) |
| `story.play.json` | `--page=game.html "--query=campaign=ferrymans-lantern&autostart=1&new=1" --wait=500 --fps=0` | the demo **story** played through with `__game.story.auto(true)` (choices answered, no windows) and real cutscenes: Bran's `enter` event, Wren's quest, Hollis's planks (the `use` event, the journal's goal), his walk-off (a directed camera, the villager gone live), the ford cutscene with the letterbox (the bridge built live: the deck walkable, the debris gone, programs 58 = 58), the quarry's `arrive` and `cleared` events, Ilse's lantern (chapter two), the chapter-two welcome cutscene (`home ilse`), the version-2 save and Continue (Ilse at her home); every step's `info` has `errors: 0` — read the lines, it asserts nothing itself |
| `party.story.json` | `--page=game.html --query=autostart=1 --fps=0 --wait=2000` | the story's party commands (docs/specs/PARTY.md §7) on a small level it builds and plays from a browser slot (`playLocal`): no party before a join (`game.party` null, no `state().party`), nor after two refused joins (`party join ghost` …: no party, no G binding, no party DOM — their two console warnings are expected); Sela's talk script joins her from a choice (`__game.story.auto([0])`: `party join sela as warden balanced`) — warden, balanced, `party:sela` and `party = 1` hold, her villager hidden, a rock `when: party:sela` there; a script with `if party:sela`, `party rule sela support`, `party set sela evade off` (Custom), `walk sela lookout` (the member walks), an emote; a background event (`change`, `party:sela and lip`) barks and sets `party rule sela guardian` while nobody is held; `party menu sela` opens the tactics panel (a stand-in with its interface while the UI package's is not there) and the run waits until it closes; the panel opened by the hook (not a script): a foreground and a background event set off meanwhile wait (no run, no window) and run once it closed; a `choice` right after an `if` / `else` block puts its options on the line the block left in the window (its speaker and text, not a page of its own; the answers come up locked — a Space would only restart their quiet — and F picks once they are armed); talking to the member runs her villager's script — *Part ways* (`party leave sela`): the villager back, the rock gone, `party = 0`; `story.errors` 0. Screenshots: joined, the walk, the background bark with the rule's toast, the choice after the `if` block, left. A failed check throws a page error (exit 1) |
| `party.answers.json` | `--page=game.html "--query=level=cinderwatch-pass&autostart=1" --wait=3000 --fps=0 --strict` (≈ 25 s) | the mash-proof answers in the real game (helpers in the script, `window.PA`): Space every 120 ms (real key events) through Sister Ilse's whole first talk (`talkTo('ilse')`) leaves her offer up, locked, and her out of the party; after a pause the list arms (the band and the F keycap shown); a Space then takes nothing (the keycap hops); F takes *Walk with me* and she joins; then Captain Maren's talk (pages, no answers) mashed with Space every 120 ms on past its end for 2.5 s starts no new talk (`TALK_QUIET`), and after a 0.7 s pause a Space talks again. Shots `01-mashed-onto-the-offer-locked`, `02-paused-armed`, `03-ilse-joined`, `04-maren-talk-again`. A failed check is a console error and a page error |
| `party.follow.json` | `--page=game.html --query=autostart=1 --fps=0 --wait=2000` | the party core (docs/specs/PARTY.md §4) on Emberfall, with the helpers `sandbox/party_follow.js` (`window.PF`): nothing of the party before a join (`game.party` null, no `state().party`, no G binding, no party module requested); three villagers join (by id and by name, a class and a preset), a 4th, a member again and an unknown villager are refused; the villagers hidden (not drawn, no collider, off the maps), one map dot per member, *G — Party* in the legend; no program compiled by the joins (57); members walking up to the standing player never through them (≥ 0.5 u); a teleport places them behind the player (standable, apart, facing the player's way, waiting; facing north — up the screen — beside it, none in front of it on the screen); drives with `player.moveOverride` — east over the bridge, north from (40, 28.5) (the trail toward the camera: the first member walks to the side, the members in front of the player cover ≤ 10 % of its body on average; measured ≈ 3 %), then (running) back over the bridge, up the stairs to Windmill Hill and west along it — every frame every member on walkable ground, out of the water, on the ground's height, within 1 u (1.2 u running) of the trail point it follows (a beat late, braking, to the side: `follow.gx / gz`), no jump (≤ 0.9 u in a frame), no halt from a walk in one frame, no snap, running while the player runs, up at the hill's height; resting idle on its spot (never within 0.7 u of the player — also after the player turned back into the party, the members making way —, apart, facing the player's way, none in front of the player on the screen: `PF.coverage` ≤ 0.02); set off and stop (`PF.stopStart`: away from the party, each member a beat after the player and the one before it, easing into its stand over ≥ 3 frames); catch-up straight and round by the stairs on the walk grid (no snap), along the trail where the walk grid has no way (a member held in the plaza while the player squeezes between the lamppost and the brick house and climbs the stairs: back the way the player went, no snap), the snap from 25 u, no follow while the world map is open, a directed member walking and released; the party conversation (Tactics… / Part ways / Carry on), *Tactics…* opening the tactics panel on the member and pausing play, G closing / opening it, a preset picked in the panel by keys, Esc, no reopening in the frame it closed, none in a dialog or over the map; the HUD frames (class, tactic) hidden in photo mode; *Part ways* (asked again) and the hook's `leave` (the villager where the member stood), a rejoin, nobody left: the legend line, the scene and the programs as before. Screenshots: placed, the bridge, the stairs, the rest on the hill, the talk, the tactics panel, parted. A failed check throws a page error (exit 1) |
| `party.follow.review.json` | `--page=game.html --query=autostart=1 --fps=0 --wait=2000` | the review's fixes on Emberfall (docs/specs/PARTY.md §11 C9 – C15): a refused join makes no party (no code, no binding, no state key); a villager named by a number (5) looked up and joined by it, the party's lookups throw nothing; the first join builds the party's walk grid ahead; a post villager who leaves away from home stays there (its home now); the tactics panel open: `talkTo` refuses (a member, a villager), a member leaving or joining keeps the panel on the member it showed; a member placed 1.1 u in front of the player (toward the camera) and another 1.7 u: the player's x-ray silhouette faded out (opacity 0, no colour / depth write), no program compiled, drawn again once they stand aside; `PF.sweep(1)`: three members placed behind the player on every standable spot, four facings (≈ 4 000 placements) — none bad, on the player's own spot only in pockets too small for three (< 1 %). Screenshots: `ghost-faded`, `ghost-off` (silhouette disabled: the same), `ghost-old` (the fade switched off: the pale ghost over the member) |
| `party.follow.combat.json` | `--page=game.html --query="level=cinderwatch-pass&autostart=1" --fps=0 --wait=3000` | the party core on a combat level (batched): three villagers join as the classes their weapons make (warden / mystic / ranger), one 38 u away snapped behind the player; a member's blob drawn by the level's batch and its sun quad only in the shadow pass, its sprite the player's material kind (lit, `combatFx`); no program compiled by the joins (63); *G — Party* in the combat legend; a short drive followed on the trail, the rest; members who left out of the blob batch and the scene; a ranger put behind the player whom a fight takes over at once follows the trail from then on and rests near the player after the fight (it ran back to where it was placed; the fight is the glade goblins, every goblin of the pack — three since the party-of-four rebalance (2026-10-11) — woken and then killed). Screenshot: the party at the Waystone Camp |
| `party.follow.campaign.json` | `--page=game.html --query="campaign=emberfall-interiors&autostart=1&new=1" --fps=0 --wait=3000` (it goes on to Continue and to `campaign=ferrymans-lantern&autostart=1&new=1` itself) | the party across levels: two town villagers join (the records in the story state with their level); into the inn and out (the town attached again): the members come along both ways, placed behind the player, once each in the scene, no program after an arrival, the inn set aside without them; a member who leaves in the town is its villager again; one who leaves in the inn goes and its villager is home when the town comes back; a travel whose build fails after the members attached to it: back in the town with the member once; hostile records from a save (a bad id, a second id, a bad class / rule / preset / colour, five records) synced as three checked ones and written back, then none (the villagers back); save → Continue: the member back behind the player (`StoryState` saves the party); *The Ferryman's Lantern*: Hollis and Pip join, a story change does not show their villagers, the Mill Road's Hollis (the same actor, another id) hidden though the story shows him, the members follow on the Mill Road and back in Millbrook. The inn's corner facing the counter: every member placed on standable ground reachable from the player (none inside the counter), and `PF.sweep(0.5)` over the inn: no bad placement; a member who leaves in the town: its home there, in the story's memory of the level too; *The Ferryman's Lantern* anew: a party made on the old quarry (a combat level) keeps G on the Mill Road (the combat put back its saved bindings) and G opens the panel there. One console error is expected: the injected failed build (`[Luminati] could not enter "inn"`). Screenshots: the inn, the town again, the Mill Road |
| `story.journal.json` | `--page=game.html "--query=campaign=ferrymans-lantern&autostart=1&new=1" --fps=0 --wait=1500 --width=1280 --height=720 --strict` (also `--lang=ja` / `zh`, `--width=1920 --height=1080`, `--width=1024 --height=768`) | the story UI in the demo campaign, per language: the journal's tabs (日誌 / 日志 in Japanese / Chinese) with every text inside its box, a bark, the skip hint, the end card (the campaign's name in the page's language); the content misses `[]` |
| `i18n.tour.json` | `--page=game.html "--query=level=<name>&autostart=1" --fps=0 --lang=ja` (and `--lang=zh`; every shipped level; without `autostart` (`--query=level=<name>`) it checks the title screen first; Starfall Vale ≈ 5 min, Gildhaven ≈ 7 min) | the content-text tour of a single level ([I18N.md §4.8](../specs/I18N.md); helpers `sandbox/i18n_tour.js`, `window.IT`): what the story runs at the start paged through, every villager talked to three times through every page with real key presses (choices answered with the first option, once more with the last where a talk asked a question — with Enter, only once `ui.dialog.isChoiceReady`: after an arrow move, or the 0.4 s quiet), every sign, door and well read, every region entered, the world map opened; a combat level's chests and waystones only prompted. Fails on any miss (`window.__luminati.content.misses`), on a villager there but not talked to (`notTalked`) and on a talk that ended the story or left the level (villagers whose talk may do so are talked to last, `IT.last()`). Its English-leak scan only reports. 2026-10-10: 0 misses on all six levels in both languages (Emberfall 8 villagers / 27 visits / 83 pages, Gildhaven 68 / 221 / 476); 2026-10-11, Cinderwatch Pass with Sister Ilse and Rook: 7 villagers / 26 visits, 0 misses in ja and zh |
| `i18n.campaign.json` | `--page=game.html --query= --wait=0 --fps=0 --lang=ja` (and `--lang=zh`; it `goto`s its pages itself; ≈ 40 min, the first three parts ≈ 8–10) | the content-text check of the campaigns, the story and the party (helpers `sandbox/i18n_campaign.js`, `window.CT`; a choice is answered with Enter once `ui.dialog.isChoiceReady`): *The Ferryman's Lantern* from its title to its ending (every level file toured, events, cutscenes, quests, the journal, the chapter-two variant's own file and keys, the end card, the title's Continue line), *Emberfall — Open Doors* (the town and every room through its door), the party on Cinderwatch Pass — Sela's talks, the tactics panel, her background events; then Sister Ilse's and Rook's offers, *Not yet*, their joins, every member option (*Tactics…*, *Lead on*, *Part ways* → stay: each line of their orders), Rook's bark in the Bramble Ruins (`ev_rook_ruins`, his rule set) and Ilse's on the caldera stair (`ev_ilse_caldera`), Sela joining a party that has members (her "the watch marches" line), and a full party (Pip added by the hook) turning each of the three away with their full-party lines after they part ways. Shots `09`–`15` hold the new windows and barks open (`CT.peek`, `CT.enterBark`). Asserts no English text: only the misses and where the story stands (flags, levels, the files played, the party). Then *Vanquish the Evil Dragon* (part 4, 2026-10-15) and *The Bells of Evermere* (part 5, its steps in `sandbox/i18n_evermere.js`, 2026-10-28), each from its title to its end card on the real path, with the names and barks shown checked ([I18N.md §4.8](../specs/I18N.md#48-call-sites)). In English it must run without a page error. 2026-10-28: 0 misses in ja and zh; en, ja and zh exit 0 with `--strict` |
| `party.cinderwatch.json` | `--page=game.html "--query=level=cinderwatch-pass&autostart=1" --wait=3000 --fps=0` (1280 × 720 for the docs' frames: `--width=1280 --height=720`; ≈ 3 min) | the party demo, the three companions ([PARTY.md §9](../specs/PARTY.md#9-the-demo-the-companions-of-cinderwatch-pass); English only — it compares the companions' English lines, KNOWN_ISSUES I18N-10) with the helpers `sandbox/party_cinderwatch.js` (`window.PC`), driven by real input (`talkTo`, Space, clicks on choices, G / Q / E / ← / Space / Esc in the tactics panel, walks with `moveOverride`; key presses held for two drawn frames; the enemies frozen and the player in god mode until the fights); the party hooks only where a player could not (the fourth join, Pip as the third member). Steps `s01`–`s14`, Sela: at her post with her look, a story on the level (the journal key B) and no party before a join; the first talk and *Not yet* (no party made, one visit); the short second talk and the join (warden, Balanced, her villager hidden, the toast, *G — Party*); a walk up the glade road on her trail point (its rest checked after 2.2 s of the game's clock, `PC.settle`); *Tactics…* (the panel on her, the run waits, Esc); the quarry-lip and caldera-stair background events (bark, toast, *Guard Me* / *Support*, nobody held, `done:`); the player picking Balanced back (no toast); *Part ways* twice (she stays; she leaves — her villager where the member stood, keeping that post); the join again; fights with the glade goblins (Balanced) and the terrace goblins after `party rule sela guardian` (healed first; with `allyGod` on — alone against a pack balanced for a party of four she can go down, PARTY.md §11 PC25, and a downed companion would leave the pack to a player who never attacks —; her own kills and hits, within the Guard Me leash + reach; timeouts 30 s to begin, 120 s to finish; when the last foe dies, a probe on every drawn frame reads the combat clock: she can be talked to within 0.5 s, or on the frame the thrust she was in ends — 0.28 s and 0.22 s on 2026-10-14, KNOWN_ISSUES PARTY-17 —, and then is: a talk to her, *Lead on*, while the combat still lingers, with no wait). Every talk to a member fails if it had to wait for the combat's linger alone (a member nobody fights, no action, not down, no Mend due). Steps `s15`–`s22`, Sister Ilse and then Rook at the Waystone Camp, each with Sela in the party: at the post with the preset and a talk script, name plate and title, the first talk's pages and the offer, *Not yet* (one visit), the short second talk and the join (`mystic` Support / `ranger` Balanced, the toast, fighting beside the player, the villager hidden), a talk as a member (one of the orders' lines, *Tactics…* opens the panel on them), *Part ways* twice. `s23` the full party: Sela leaves by the hook, then Ilse, Rook and Sela join by their talks (Sela's "Then the watch marches with you" line for a company), three members with their classes and presets, a walk across the camp followed and rested; `s24` G opens the panel on three members, E E E steps through them and wraps, Q back, each with its own preset marked; `s25` a fourth join refused (`__game.party.join('pip')` → null), Ilse's full-party line and no offer (Pip in her place by the hook); `s26` Rook into the Bramble Ruins: `ev_rook_ruins` (an emote, his bark, *Hunt Casters* and its toast; Sela's rule untouched); `s27` Ilse joins again and the caldera stair: `ev_ilse_caldera` barks, and `ev_sela_caldera` does not run with Ilse there (its guard `party:sela and not party:ilse`, its `once` key taken out for the check and put back). No story error, 63 programs throughout. Shots `01`–`17` |
| `story.presence.json` | `--page=game.html --query=autostart=1 --fps=0` | live story groups on a small level it builds and plays from a browser slot (`playLocal`): a campfire and a wall torch (no flame drawn while absent, out of `world.fires` and the ambience, the fire marker hidden), a lamp, a sign (its marker), a crate (`mapChanged` false for those three), a bridge over a river with a rock in it (`unless`): the shore equal to a full bake after each change, the deck walkable, the player moved off it when it goes; every group owns vertex ranges in the level's batches and no story change shows or hides a batch (the visible meshes outside the props' own roots stay the same: KNOWN_ISSUES STORY-03); then `settings.backdrop` replaced and changed in place (the clear colour follows) and `LightPool.setDescriptors` with a hidden lamp (stays dark; forgotten when it leaves the set); no new programs. Then Emberfall twice from `__luminati.level` with an event (so it has a story): once without conditions — the reference — and once with its inn (door lantern), windmill, well, both waterfalls, chickens and two particle areas `unless: gone`, two lit houses, the cat and the leaves `when: built`. On entering `built`'s group is absent (ranges collapsed, colliders out, doors and markers off, lanterns hidden, smoke and leaves off, the cat hidden); with everything there each frame draws exactly what the reference draws (every draw of the colour, shadow and post passes by object and material, one-shot bursts aside; the same triangles, lights and programs), by day and at night; `gone` set: every range collapsed, the sails hidden and still, no collider, no prompt at the door step or the well (`state().nearest`), markers hidden, smoke / mists / areas off, the falls hidden with no roar and no spray bursts, the chickens hidden, still and out of `chickens`, the lantern hidden and (at night) dark, programs and point lights unchanged; back: the chickens at their start points, every range restored and the world byte for byte as before (geometry, roots, colliders as a set, prompts, emitters, falls, lamps, markers), the same draws; `built` off and on again the same. Screenshots of the square and the windmill / falls gone and back, day and night. A failed check throws a page error (exit 1) |
| `editor_shell.story.json` | `--page=editor.html --query=open=emberfall --fps=0` | the editor's story support: event and marker placed and drawn, the script field (live errors, Tab, the pop-out editor and its reference; scripts are compared without their `#line:` tags, and which lines carry a tag is checked apart), the condition field, *Check for problems* with story issues (and a campaign's story files, stubbed), a cleared optional field removing its key, View › Story preview hiding `when` objects in 2D and 3D (Mill Road's bridge and debris), undo to the file's bytes; saves six shipped levels unchanged under a temporary name and compares the bytes (deleted again) |
| `editor_shell.story2.json` | `--page=editor.html --query=open=emberfall --fps=0` | the story editing review fixes (scripts compared without their `#line:` tags, as the field shows them): the pop-out editor asks *Discard changes?* on Esc / × after an edit (Keep editing / Discard; unchanged: closes at once), Esc in its command filter clears the filter; an *Apply* / Ctrl+Enter without an edit writes nothing (a trailing blank line, a string script kept; no undo step); a cleared optional key typed again returns to its place (the same JSON); a mixed selection's empty pop-out text keeps every script, Esc in a mixed field brings the blank back; objects the story preview or the outliner's eye hides leave the selection, and `select()` itself leaves them out (Delete and the arrows act on the shown ones); hidden props' smoke / embers stop (story preview, hidden type, *Show objects* off, rebuilt while hidden); Tab with real key presses (reached by keyboard: passes on; indents at a line's start or on several lines; moves on after text, also onto a problem button that keeps the focus; the same in the pop-out); the preview's stage rule (29 cases); the debounced values box (8 keystrokes → one view change); a campaign's story context arriving late, re-read by *Check for problems* and overtaken by a newer read (stubbed); a chapter variant's `level`; undo to the files' bytes. With the old code it exits 1 |
| `editor_shell.story3.json` | `--page=editor.html --query=open=emberfall --fps=0` (saves nothing; opens Mill Road and Millbrook at dusk of the demo campaign) | KNOWN_ISSUES STORY-05 and STORY-06. The condition hint by the field's rule, in the words of *Check for problems* (`storyIssues`): `when: gold` / `Day` / `unless: weather` (a reserved word: a flag that can never be set), a text that does not parse, a flag name, `done:` of nothing, of a `once` block, of an event that is not `once`; an event's `if: gold` fine (the script rule); an exit's *Open only with story flag* is a condition field (`requires: gold`). A campaign level's story context (`storyCheckContext`): every level file's events (a variant's under its base level), the story files' events and `once` keys; nine `done:` keys on Mill Road where the hint and the check agree, the open level's events as edited (ev_ford deleted), a level file that cannot be read (stubbed 404: no events, no `done:` warnings, the hint follows the re-read by itself), *Check for problems* listing the warning, Millbrook at dusk checking as `millbrook`. A hidden object is never selected: a click, Ctrl / Shift + click on its dimmed outliner row (the status message), the group's Shift+click, Ctrl+A, `select()`, a click and Ctrl+click on its place in the 2D map, a box; an edit of `when` that hides the selected tree deselects it (status, inspector), undo / redo of that edit and of a delete taken while shown, the weather, a paste (not selected, said); the eye's drop message, double-click on a dimmed row (type shown again; story preview off; both), a tree placed while trees are hidden. A background event's tag `(background)` in 2D and 3D. Ends with the file's bytes. With the old code it exits 1 |
| `editor_shell.story4.json` | `--page=editor.html --query=open=emberfall --fps=0` (writes only a browser slot, deleted again; opens Mill Road with `campaign.json`, `millbrook.json` and `story/main.json` stubbed) | the review fixes of the hidden-object rule, the condition hint and the campaign story context: undo / redo / a cancelled stroke that leave hidden objects out of the selection say so (`selectionFiltered`); the context menu's *Place Tree here* with trees hidden says why; *View › Show objects* / *Show markers* off hide as the 2D map does (a selected prop leaves, Ctrl+A takes only what the map shows and Delete removes none of the rest, the dimmed row, a click on a hidden prop's place, a double-click turning the switch on); the hint and *Check for problems* from one per-field function (a house — live — whose `when` reads a flag a villager sets: nothing; an entry-only type, while one is left — a chest today —, whose `when` / only `unless` does: a warning filed under that field —, a change event with a blank condition, the trigger changed); the hint's cost (getters count the reads of 60 villagers' scripts: none for a condition without `done:` keys, none per stroke frame, one read after an object edit inside the stroke); the outliner from the keyboard (Home, ↓, ← / →, Enter, Shift+Enter, Ctrl+Space, ← to the header, Enter on a dimmed row, F revealing it, ↓ from the filter, real key presses); a filtered group header's Shift+click; the "is hidden" message dropped once shown; a campaign level before its context arrives (no `done:` warning), a level saved since read again on open, a failed refresh keeping the context, an unreadable story file declaring nothing; Save As into a browser slot (the preview's `level` follows: deselected, said, views redrawn, Delete removes nothing) and into a campaign (its context read, the hint follows). Ends with the files' bytes. With the old code it exits 1 |
| `editor_shell.travel.json` | `--page=editor.html --query=open=emberfall --fps=0` | exits and entrances placed, drawn in 2D and 3D, their inspector fields and story fields, *Check for problems* (duplicate names, an exit without a target), undo to the file's bytes |
| `editor_shell.campaign.json` | `--page=editor.html --query=open=ferrymans-lantern/mill-road --fps=0` | a campaign level opened (`?open=<c>/<level>`), the Open dialog's campaign group, Save As into the campaign folder (a temporary level, deleted again), the play-test of a chapter variant inside its campaign (its welcome-home cutscene skipped until nothing runs) and the travel out of it to `mill-road`, asserted in play mode — a page error if it does not happen (since 2026-10-28: before, the cutscene held the player and the travel was never checked, [KNOWN_ISSUES TOOL-38](../ai/KNOWN_ISSUES.md#resolved-2026-10-28)) |
| `editor_shell.textkeys.json` | `--page=editor.html --query=open=emberfall --fps=0` (writes and deletes `public/levels/zz-textkeys-rt.json`, `zz-textkeys-a.json` and `zz-textkeys-b.json`; opens `ferrymans-lantern/millbrook-dusk` and `emberfall-interiors/emberfall` without saving) | the editor's text keys ([I18N.md §4.10](../specs/I18N.md); helpers `sandbox/editor_textkeys.js`, `window.K`; keys asserted exactly through `__editor.seedTextKeys`): a level from before keys (Emberfall without its keys and tags, saved under the temporary name), Level › *Assign text keys* (one undo step); the read-only key lines under each field (a dialogue behind *Text keys (n)*, closed; no key shown inside a field); edits — a page edited keeps its key, a page inserted gets a new one, swapped choices and swapped script lines keep theirs, a keyless text the edit left alone stays keyless —, keys an edit brings in (a pasted `#line:` tag, a patch writing another text's key: not kept), a duplicated page, a field cleared and retyped, an id rename; the subtitle's key; Edit › *Find by text key…* on a script line's tag; *Check for problems* with key lines; the round trip (opened and saved unchanged: the same bytes, read through the level API, KNOWN_ISSUES ED-29); copy-on-write in a campaign (millbrook-dusk's shared texts) and after a *Save As* (the file left keeps the keys; a text typed back takes the shared key back), *Assign* on a campaign's copy of a shipped level (Open Doors' Emberfall: 45 of 45 keys shared), the play-test's `&i18n=<origin>` after a Save As; `K.fails` empty at the end |
| `editor_shell.interior.json` | `--page=editor.html --query=open=emberfall --fps=0` (saves `public/levels/zz-interior-test.json` and deletes it; ends with a play-test of the new room in the same tab) | rooms (`environment.interior`, [EDITOR.md §3.8](../architecture/EDITOR.md#38-rooms-interiors)): Emberfall's round trip, *Level settings › Environment* with Interior off (no dimmed rows, no offer; an unchanged *Apply* writes nothing, no undo step); outdoor rain as the comparison (rain particles, grey light, sky, scenery); Interior switched on (the *Weather* / *Map border* / *Outer scenery* / *God rays* rows dimmed, the room-look offer), *Use the room look* (border none, outer scenery and god rays off, clock stopped, minimap off, backdrop `#0d0b12`; Emberfall's camera with bounds left alone), *Apply* as one undo step (undo gives the file's bytes back, redo the room); the room with rain and with snow set: no precipitation, overcast or snow cover, no scenery or god rays, the sky hidden behind the backdrop (clear and fog colour `#0d0b12`), the inspector's room hint; Interior switched off in the dialog removes only the key (undo / redo); the flag alone on Emberfall (no border trees, outer scenery, god rays or rain; the sky kept); File › New › *Room (interior)* (its rows and defaults, the level equal to `createRoomLevel` — the mill cellar's walls —, valid, one room-worded edge warning and no "no villagers", the preview's backdrop, the game camera 20 / 38°), saved to the project folder, round-tripped, reopened and deleted; `?new=room`; the room in the game (play-test slot). A failed check throws a page error (exit 1). Screenshots `01`–`11`: the dialogs, outdoor rain, the room in rain, the flag alone, the new room in both cameras, the game |
| `editor_shell.combat.json` | `--page=editor.html --query=open=cinderwatch-pass --fps=0` | round trip, enemy previews and their draw cost (the batch: `enemyCalls`, calls per sprite), place / edit / move / delete an enemy group, chest and waystone, boss-arena handles (the gate stays on a dragged edge: `gateGap` 0), Ctrl+R turning the arena and gate, the boss *Count* (field max 1, clamp on Kind → golem, hint and warning), the 2D-only dots against the 3D test (and a rock placed in 2D only), the 2D hit grades (the islet chest picked at zooms 3–36; all 212 dots pick their own group), the Combat setting, a browser-slot save (deleted again), the play-test; step 5: the batch's look (frozen frames batched / unbatched / enemies hidden in three scenes, ≤ 4 pixels off by more than 8) and the far-view cost (= enemies hidden) |
| `combat.play.json` | any page — its first step is a `goto` to `game.html?level=cinderwatch-pass&autostart=1&fixedstep=1`: `--page=sandbox/index.html --query= --wait=0 --fps=0` (≈ 2.5 min on a quiet GPU, 4–8 min shared; ≈ 10–11 min with the three bot scripts side by side) | the **fixed-step** bot (`combat_play.js`) plays the whole level with real key events: the drill and its reward, the party — Rook and Sister Ilse join at the camp, Sela at the Crossroads Waystone after the rest (`join` tasks: the talk paged through, *Walk with me*; the level is balanced for that party of four) —, 5 chests, a rest, the Ruins, the quarry and Odo's wares, a planned death and the respawn (the members hold back and heal no one meanwhile — `__game.party.rule(id, 'passive')` and `__game.party.set(id, 'heal', 'never')`, as a player would pick Hold Back and Heal: Never — and get their rules back at the respawn; with no Old Ironhide left to fall beside, the fall is skipped with a note; a planned fall that times out skips its respawn check too), Cinderheart and the results card; after a fight the bot walks over the pickups the game would take and leaves those it refuses (`CombatSystem.wantsPickup`: a heart at full HP, a mana mote at full MP, a draught at the cap — it used to stand on one until its 40 s lifetime ran out); `verify()` fails the run on a missed goal (with the party: three members at the end). Deterministic: the same tree gives the same `summary` line and `digest` on any GPU load — the party's chunk, loaded at the first join, is waited for between two frames (`chunkLoads`), so it lands on the same frame however fast the frames go (before that, `.json` and `.fast` parted: `f0646668` / `60e442e4`). A talk's answers are taken with F once `ui.dialog.isChoiceReady` (Space never answers; while answers are locked the bot presses nothing). The tree of 2026-10-14 after the mash-proof answers and their review (PARTY.md §11 D7): `ok \| fixed done \| f 18067 (301.117 s) \| Lv 6 xp 483 gold 322 potions 5 hp 135 \| kills 39 deaths 1 chests 5 pickups 131 \| party 3 kills 12 downs 0 \| boss down 61.300 s [16.367 23.683 21.250] \| hurts 20 dmg 403 rolls 39 keys 637 \| failed 0 \| digest 978c16d7` (39 kills, 12 of them the companions'; the solo run gives `ok \| fixed ruins/expert/solo done \| f 36453 (607.550 s) \| Lv 6 xp 483 gold 266 potions 3 hp 40 \| kills 57 deaths 4 chests 5 pickups 134 \| boss down 107.683 s [24.933 43.750 39.000] \| hurts 90 dmg 1180 rolls 125 keys 1933 \| failed 0 \| digest d8d773df`; the run is shorter than the one below mostly because of the planned fall — 109.6 s there with Ilse mending the held-back player, ≈ 19 s with *Heal: Never*). The tree before them, of the same day (companions out of the fight when it ends, PARTY.md §11 PC27; the gamepad's removal left it unchanged): `ok \| fixed done \| f 24575 (409.583 s) \| Lv 6 xp 483 gold 283 potions 5 hp 164 \| kills 39 deaths 1 chests 5 pickups 117 \| party 3 kills 10 downs 0 \| boss down 67.983 s [16.650 24.383 26.950] \| hurts 43 dmg 1305 rolls 39 keys 629 \| failed 0 \| digest 30e63b5f` (39 kills, 10 of them the companions'; the solo run `start({ party: false })` kept `cc3395ac`, unchanged by PC27 and by the gamepad's removal, verdict FAIL "no death / respawn"). The tree of 2026-10-11 (the party of four): `ok \| fixed done \| f 21924 (365.400 s) \| Lv 6 xp 483 … \| kills 39 deaths 1 chests 5 pickups 133 \| party 3 kills 9 downs 0 \| boss down 57.917 s [16.083 22.000 19.833] \| … \| digest cf165213` (39 kills, 9 of them the companions'; the one death is the planned fall). Solo before it: `1d81f069` (the tree of 2026-10-07: 361.7 s, Lv 6, 36 kills, boss down in 44.4 s — unchanged by Sela and the level's story, 2026-10-08, since the bot reads a villager's visits from the story on a level with one; `54c13fa2` and 304.35 s before the stall and crate-stack colliders changed — KNOWN_ISSUES PROP-14 — which moves the route a little at the camp and the fights after it) — compare the line with the previous run's; `trace` locates where two runs part. `start({ party: false })` plays alone (report only, `/solo` in the line: alone the level is hard by design — the expert fell once to Cinderheart before winning). Need not run alone |
| `combat.play.fast.json` | same (≈ 1.7 min) | the same run drawing every 4th frame (`renderEvery: 4`): the same digest (`978c16d7` — unchanged by *Vanquish the Evil Dragon*, 2026-10-15, whose combat additions are inert on Cinderwatch Pass; `30e63b5f` before the mash-proof answers, `cf165213` before PC27). Keep the program check on the full script |
| `combat.play.human.json` | same | the seeded human model (`skill: 'human'`, every 4th frame drawn) beside the party: 338.583 s (20 315 frames), Lv 6, 39 kills (17 of them the companions'), one death (the planned fall), 139 pickups, the boss down in 88.200 s (21.133 / 34.567 / 32.500 s) at the first try, no companion down (digest `fe4f3190` since the mash-proof answers and their review, 2026-10-14 — with them alone it timed out in its planned fall, Sister Ilse's mending keeping the player up, until the fall set *Heal: Never*; `8295fcc7` — 416.2 s, the boss in 85.4 s — since PC27 the same day, the companions leaving a fight when it ends; `8c4ef71b` — 477.1 s, the boss in 85.1 s — since the party of four, 2026-10-11; solo before it `920a4269` — 390.2 s, the boss down in 98.5 s after one fall — since the PROP-14 colliders, 2026-10-07; `d99e2c65` — 378.5 s, the boss first try in 63.5 s — before them; `171d83e6` before the COMBAT-24 fix) |
| `combat.play.realtime.json` | `--page=game.html "--query=level=cinderwatch-pass&autostart=1" --wait=5000 --fps=0` (**alone**; ≈ 6 min) | the real-time run through the engine loop, for feel checks; frame pacing changes its path (another digest every run) |

**Suites that touch files:** `editor_shell.io.json` saves `public/levels/zz-editor-test.json` through
the dev API and deletes it at the end, `editor_shell.interior.json` does the same with
`public/levels/zz-interior-test.json`, `editor_shell.campaign.json` saves
`public/campaigns/ferrymans-lantern/levels/zz-campaign-test.json` and `editor_shell.story.json`
saves `zz-story-rt` copies (`public/levels/`, `public/campaigns/ferrymans-lantern/levels/`) and
deletes them — if a run aborts, delete the leftover. Suites that call
`saveAs` with the project API mocked away write to browser storage only (fresh profile per run).
Never let a script overwrite an untracked local level or a shipped level; note that `slugify` turns a blank name into the file name `untitled` (names
with no Latin letters or digits get a stable `level-<hash>` name instead).

Checked for this page (twice, the second time at `8ae4ad8`): `editor_shell.keys.json` (editor,
Emberfall), `terrain.quick.json` and `editor3d.audit.actions.json` ran in parallel, all with exit
code 0 and zero errors or warnings. `core.html`'s `runAllTests()` returns 12 named test results
plus `allOk: true`; `terrain.html`'s `runTests()` returns `{ passed: 36, failed: [], total: 36,
results }` (`failed` lists the failing checks). Both were re-run during the fact-check.

#### 8.2.1 Vanquish the Evil Dragon

The third demo campaign and the engine features built for it (2026-10-15; the build contract
[DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md), what each package verifies in its
[§9](../contracts/DRAGON_CAMPAIGN.md#9-verification-each-package-owes-in-its-report)) came with
the suites below, grouped by the package that wrote them. Where a package's own document already
lists its checks, the rows give the query and the gist and link there; the others are described
here in full.

- **Queries.** **VQ** stands for `--page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1" --wait=0 --fps=0`
  (a new journey: the opening cutscene first); **VQ+`<preset>`** for the same query with
  `&story=<preset>` — `wyrmspine` (the trailhead of the climb), `lair` (below the Ashen Throne),
  `festival` (the bonfire). The campaign's suites pass `--strict`.
- **Root imports.** Every suite imports its helpers by a root path (`import('/sandbox/…')`): run
  them without `--base` ([KNOWN_ISSUES TOOL-22](../ai/KNOWN_ISSUES.md#tooling-and-harness)).
- **Nothing written to `public/`.** The fixtures are built in the page and played from browser
  slots (`combat-vq`, `brutes-fixture`, `swarm-fixture`, `dragon-fixture`, `party-vq`, the siege
  cases', the cine level's; `arid.editor.json`'s `zz-arid-valley-editor` is deleted again).
- **Failures.** A failed check is a console error and a page error (exit 1); rows marked *report
  only* print numbers to compare, rows marked *shots* are for reading the screenshots.

**The campaign** (the author; helpers [`sandbox/vanquish_story.js`](../../sandbox/vanquish_story.js),
`window.VQ`; what each asserts, in detail: the
[design page](../design/campaigns/vanquish-the-evil-dragon.md))

| Suite | Run with | Checks |
| --- | --- | --- |
| `vanquish.opening.json` | VQ `--strict` | the companions joined before the first frame, the cinematic look, noon; the opening to its end; the battle on (26 foes, the music `siege`); programs as after the warm-up |
| `vanquish.siege.json` | VQ `--strict` | every pack killed by hooks → the victory cutscene, `village-saved` → the travel to the Wyrmspine at golden hour (chapter `ascent`), its arrival cutscene; programs per level; no chapter banner shown over a scene, *Chapter Two*'s banner within 6 s once play resumes after the ascent (every banner and villager bark recorded by `VQ.watchScreen()`; notes until the engine's banner hold landed, failures since 2026-10-17) |
| `vanquish.waves.json` | VQ+`wyrmspine` `--strict` | 99 foes away at the start; each of the six triggers brings its wave (killed by hooks); programs as at load |
| `vanquish.boss.json` | VQ+`lair` `--strict` | the lair cutscene, Vorthrax there after `dragon-descends`; while the *Vorthrax* title card shows the dragon stays right of it — its projected x, sampled every 100 ms (≥ 25 samples), ≥ 0.82 of the width (0.876–0.919 on 2026-10-17; the card's text ends at 0.78 in Japanese; [KNOWN_ISSUES VQ-11](../ai/KNOWN_ISSUES.md#resolved-2026-10-17)); the fight starting with the music `dragon` (a failure since 2026-10-17: the theme plays from the touchdown on); the kill → the death cutscene → the festival file at 21.0 |
| `vanquish.festival.json` | VQ+`festival` `--strict` | the festival variant at night, no combat; the bonfire, the fireworks, the credits (music `triumph`), the end card, `ending: victory`, back at the title; no villager bark started under a title card or the end card (a failure since the villagers' quiet under a card landed, 2026-10-17) |
| `vanquish.journey.json` | VQ `--strict` | the real path from a new journey to the festival (no preset): the villagers' homes carried through (the opening's, the victory's), the festival's close-ups framed on Mira and Hesk; no chapter banner shown over a scene on the whole path (a failure since 2026-10-17) |
| `vanquish.streaks.json` | VQ+`festival` `--strict` (it `goto`s its other pages; ≈ 1 min) | the level's own lens streaks on the cinematic look (`environment.cinematic`, [CINEMATIC_LOOK.md §2](../design/CINEMATIC_LOOK.md#2-how-a-page-gets-it)): the festival `postfx.settings.cinematic.streaks` 0.27 and the streak composite drawing 0.27; `&look=diorama` on the festival — the stage off and never made, the streaks at PostFX's default 1 (the level's value not applied); VQ+`wyrmspine` — the Wyrmspine's own 1.1 (`environment.cinematic`, since 2026-10-17), the combat look's baseline 1.1; then `dragon-slain` set, the festival's arrival event marked run, a travel to the festival file (0.27) and back to the trailhead (1.1, the combat look's baseline 1.1); VQ — Sunhallow, which sets none, at the look's 2.2 |
| `vanquish.tour.json` | VQ | *shots*: ten views of Sunhallow and nine of the Wyrmspine with their draw calls |
| `fix_author.frames.json`, `fix_author.frames2.json`, `fix_author.frames3.json` | VQ · VQ+`lair` · VQ+`wyrmspine` | *shots* of every shot the author's fix round (`03ff605`) and the cutscene revision after the promo (2026-10-17) changed: the opening (the crane under the fade in, the title hit, the four from the front, the fire answering Mira), the victory (Lyra close, the escape over the square, each speaker's single, the four abreast) and the ascent; the lair (the wordless caldera, the four from the throne, the touchdown behind them, the card beside the dragon), the death's push in, the festival (the card above the fire, Lyra's cast, the toast in one row) and its credits; the first and the sixth wave's cutscenes (the canyon floor, Brannoc out in front; the crane into the vents, the imps, the two singles). They fail when the run ends before a speaker's line, and on a missing beat: no title card after the opening's establishing shot, no shot of the empty caldera, no *Vorthrax* card after the touchdown, no card after the festival's arrival, a wave's first line later than 8 s. English only: they find each speaker by the name the dialog window shows |

**The combat core** (helpers [`sandbox/combat_vq.js`](../../sandbox/combat_vq.js); in detail:
[COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) V14 and V24)

| Suite | Run with | Checks |
| --- | --- | --- |
| `combat.vq.json` | `--page=game.html --query= --wait=0 --fps=0 --strict` | a 64 × 56 fixture built in the page, stepped and repeatable: set-piece levels and the ambient step (nothing lands in a scene), besiegers and swarms, the status effects (a boss's chill capped), taunt and ward, `respawn: false` and the fallen kept, the dragon's intro on appearing, `Brain.dead`, frame effects and projectile looks, at most two sky dragons, one gold line for a pack's coins, interactables before a companion's talk; programs. `ambientSplash` fails at least since `f8d8a14` (2026-10-21; again at `b4926bf`): its scene never starts ([KNOWN_ISSUES VQ-35](../ai/KNOWN_ISSUES.md#set-pieces--vanquish-the-evil-dragon)); every other test passes |
| `combat.vq.looks.json` | same | *shots*: plain, chilled, frozen and stunned foes side by side; an ambient scene over a besieged house |
| `fix_core.fallen.json` | same | Sunhallow: three of a pack of five killed, saved, Continue after a reload: three fallen, two alive (`respawn: false` across a reload, the save's `fallen`) |
| `fix_core.streaks.json` | same | *shots*: the Cinder Vents calm, in a fight with the old streaks and with the eased ones (× 0.35 while engaged), and the same at Vorthrax (the baseline is the level's: the Wyrmspine's 1.1 since 2026-10-17) |

**The brutes** — the Drakeborn Ravager, the Ashen Hellhound, the Wyrmcult Pyromancer (helpers
[`sandbox/brutes.js`](../../sandbox/brutes.js): their sheets, and a 64 × 52 fixture at noon with a
group of each besieging a house — 4 drakeborn, 5 ashhounds, 3 wyrmcallers — and three villagers who
join as cleric, ice mage and greatshield; [DRAGON_CAMPAIGN.md §6.7](../contracts/DRAGON_CAMPAIGN.md#67-monsters-brutes-swarm)).
All run with `--page=sandbox/index.html --query= --wait=500 --fps=0`: the first step saves the
fixture and `goto`s `game.html?level=local:brutes-fixture&autostart=1` (`brutes.art.json` stays on
the page). Every game suite ends with the program count after play = after the warm-up.

| Suite | Checks |
| --- | --- |
| `brutes.art.json` | `checkArt()`: every pose a brain shows exists on its sheet, no frame's art reaches the clip margin, every sheet ≤ 4096 px wide, glow texels present; each kind's poses zoomed and the brutes' FX frames (*shots*) |
| `brutes.besiege.json` | besieging (7 s): every brute walks to its own spot round its house (standable, ≥ 1.3 u from the others'), faces it and strikes in turn; nobody aggroes, nobody is hurt; each group up close (*shots*) |
| `brutes.attacks.json` | *shots*: each brute alone against the player, its next move forced (`e.ai.force`, [AUTOMATION_API.md §3.4](../specs/AUTOMATION_API.md#34-window__gamecombat-combat-levels-only)) and stopped at its wind-up and its strike — the Ravager's cleave, slam and gore, the Hellhound's bite, pounce and breath, the Pyromancer's fireball, pillars and blink — and each death |
| `brutes.scene.json` | the besiegers in a story scene (the ambient step), per group: the player 2.5 u from the pack for 240 frames — the packs strike their houses and the pyromancers fling their bolts, nobody notices the player, nobody is hurt, no marker or token is taken; after the scene the pack turns on the player |
| `brutes.fight.json` | *report only*: the party joins; each group fought by the bot beside the party, in god mode and then without — the time, the damage the player and the party took, draw calls |
| `brutes.perf.json` | *report only*: the worst view — the three groups woken at once round the player and the party, the bot fighting: GPU stage minima and the most draw calls |
| `brutes.lineup.json` | *shots*: each group's foes in a row, AI frozen, in chosen poses and facings, for art review |

**The swarm** — the Scalekin Skirmisher (`kobold`), the Ashwing Whelp, the Ember Imp (helpers
[`sandbox/swarm.js`](../../sandbox/swarm.js): a 56 × 48 arid flat at golden hour, three swarm groups
of 8 at level 10 that appear on the story flag `swarm-wave` round the spawn; `m.art({ z })` from any
page replaces it with the sheets for art review). All run with `--page=game.html --query=autostart=1 --wait=3000 --fps=0`.

| Suite | Checks |
| --- | --- |
| `swarm.fight.json` | `tests.appear` (the 24 away before the flag, all there and awake after it; programs), `approach` (the packs fan out and close in, no conga line), `surround` (the foes hold places in most 45° sectors round the player), `realtime` (combat CPU, GPU stage timings and draw calls with the waves fighting), `telegraphs` (stepped: every wind-up ≥ 18 frames, the tokens bound the attackers, the marker pool's head-room), `cpu` (24 active foes), `danger` (without god mode the swarm hurts but does not melt the player at once), `clear` (every foe killed, nothing compiled); *shots* of each stage |
| `swarm.look.json` | *shots*: the rush, the arrival and the fight up close, frozen, then wide |
| `swarm.gallery.json` | *shots*: the three kinds' poses in rows facing down, left and up, at noon and at golden hour |

**The dragon** — the sky dragon and Vorthrax, the Ashen Tyrant (helpers
[`sandbox/dragon.js`](../../sandbox/dragon.js): the sheet viewer and a 64 × 60 caldera fixture at
golden hour — a 28 × 22 u arena with Vorthrax, a sky dragon over the approach, two houses for its
fireballs, three villagers who join, a waystone; the lair suites play the campaign with
`vanquish_story.js`; [DRAGON_CAMPAIGN.md §6.5](../contracts/DRAGON_CAMPAIGN.md#65-the-sky-dragon-dragon),
[§6.6](../contracts/DRAGON_CAMPAIGN.md#66-the-dragon-boss-dragon)). **DF** stands for
`--page=sandbox/dragon.html "--query=view=poses&set=idle0" --wait=500 --fps=0` (the first step saves
the fixture and `goto`s `game.html?level=local:dragon-fixture&autostart=1`).

| Suite | Run with | Checks |
| --- | --- | --- |
| `dragon.sheet.json` | `--page=sandbox/dragon.html --query=view=sheet --wait=800 --fps=0` | `sheetCheck()`: 54 poses in three strips of 3 rows of 21 cells, 192 × 176 frames, every cell painted, the two side views mirror images, glow texels, the paint time; every pose set in both side views and the front (*shots*, `goto`s of the viewer) |
| `dragon.sky.json` | DF | `tests.sky`: it flies (≈ 9 u/s) with its shadow, head first (`shadowHeads()`: the silhouette sampled through the grid's uv — nothing 5.5 u ahead of its centre, the tail's blade 5.5 u behind, for four headings); a fireball at the hero (god mode off) hurts and knocks down and frees its marker; a volley on its interval; taken away it flies off and fades, back it returns; no burst pool or program added; `tests.escape` (2026-10-17, [COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) V28): an escape from north-west past the look point, level with it and 4 u behind it starts 20 u behind the look point (dark, ≤ 3 u to a side), one 8 u behind starts where it is; each sweeps within 6 u of the look point, ≥ 2 s in `dragon.escape.json`'s view window, then off north, faded; the shadow overhead and ahead, a fireball in flight and landing (*shots*) |
| `dragon.fight.json` | DF | *shots*: the intro (the descent, the touchdown, the roar), every move at its wind-up and its strike, the phase roars, the flight's stages (circle, lane, swoop, the crash's stun), the death throes from 0.5 to 9 s; the GPU and CPU cost of the breath, the barrage and the stomp (`perf`); `tests.programs`: the programs and burst pools after it all = at set-up |
| `dragon.balance.json` | DF | *report only*: 120 s in fixed steps of the hero (god mode, level 10) and the immortal companions against Vorthrax — HP lost, the seconds it spent in the air, the DPS on the ground |
| `dragon.fix.json` | DF | the dragon's fix round (`dc95442`): `tests.skyFix` — each fireball of a volley keeps its own circle on its own target, one that got no marker slot still hurts; out of a fight the volleys are a harmless spectacle (no circle, no strike) in the camera's view, ≥ 5.5 u from the hero and every companion; armed again in a fight —; `tests.outside` — a boss whose descent starts with the hero outside its open arena comes to the edge and lobs fire within 24 u every 4.5 s, climbs back to dormant after 10 s out of reach, comes down again when the hero walks in; killed in the air, its ground shadow goes too —; programs (its first screenshot often shows fewer world labels since 2026-10-28, [§5.7](#57-timing-pitfalls)) |
| `dragon.lair.json` | VQ+`lair` | the campaign's lair: a sky dragon over the Wyrmspine, its dive at the throne as Vorthrax comes down, the moves and phases forced in the real arena, their cost, programs, the death in the story's slow motion (`ev_slain`), the travel to the festival |
| `dragon.lair.balance.json` | VQ+`lair` | *report only*: the balance probe in the lair, with the campaign's swordmaster and companions |
| `dragon.look.json` | VQ+`lair` | *shots*: Vorthrax still in the lair's light and the campaign's look (`still(pose, dir)`: the front idle, roar, claw, tail, breath and death; the side walk, idle and roar); programs |
| `dragon.escape.json` | VQ | the victory's escape: from `village-saved` the sky dragon's shadow, sampled every 250 ms, starts behind the camera's look point (its `leave` is north: z − focus z > 0 on the first sample) and is in the camera's view for at least 4 s (16 samples; 2 s before 2026-10-17) — it comes in from 20 u behind the look point, sweeps over it at 12 u/s, stays dark 2.5 s, fades over 5 s; *shots* at 0.9 to 6 s |
| `dragon.village.json` | VQ | out of a fight the sky dragon wears nobody down: with the four near packs killed the south road stays calm for a minute — no fight, the player's and the companions' HP unchanged (all refilled at its start, once no fireball is in flight: until 2026-10-17 a ball armed in the last fight could land in the settle before the minute and the companion's regeneration failed the check), ≥ 8 fireballs, none armed, each ≥ 5.5 u from the party and ≤ 21 u from the camera's look point —; in a fight by the inn its fireballs are armed |

**The heroes** — the cleric, the ice mage and the greatshield (helpers
[`sandbox/party_vq.js`](../../sandbox/party_vq.js): a 56 × 44 proving ground, slot `party-vq`, with
the three as villagers and packs of goblins, slimes, drakeborn, boars and archers; the campaign
probes `waveProbe`, `bossProbe`, `carry`; in detail:
[PARTY.md §12.7](../specs/PARTY.md#127-state-and-tests)). Each companion's combat look has a
suite of three — the look in the campaign, beside Vorthrax, and none where its hero cannot fight —
with its own helpers: the ice mage's [`sandbox/party_ice.js`](../../sandbox/party_ice.js), the
cleric's [`sandbox/party_holy.js`](../../sandbox/party_holy.js) and the greatshield's
[`sandbox/party_earth.js`](../../sandbox/party_earth.js) (the ice mage's since 2026-10-19, the
others' since 2026-10-21; the method of [COMBAT_VFX.md](../design/COMBAT_VFX.md)). Each stages a
pack held still (AI frozen, god modes, the heroes holding back, manual stepping; the cleric's and
the greatshield's also lock the render scale), forces the hero's moves, holds them at their
moments for *shots* and asserts what can break: the look made only where its hero
can fight, programs at load = after, the point lights the lamps + 4 with none of a spell's lights
refused, the look ending by itself, a travel leaving nothing; the cleric's and the greatshield's
also a story scene settling it (the greatshield's settles Lyra's look too) and the map only
holding it.

| Suite | Run with | Checks |
| --- | --- | --- |
| `party.vq.fight.json` | `--page=sandbox/index.html --query= --wait=500 --fps=0` | the three join; a natural fight per pack (the AI's choices logged), the raise, ward and taunt, the statuses on their hits, determinism, GPU timings and draw calls, programs |
| `party.vq.spells.json` | same | *shots*: every move of the three cast on a pack |
| `party.vq.sheets.json` | same, `--width=1920 --height=2000` | every preset's plain sheet and its combat sheet with each weapon from before the heroes' (none, sword, staff, spear, bow, cane, lute) against the 218 hashes of [`sandbox/party.vq.hashes.json`](../../sandbox/party.vq.hashes.json) (data, not a script: the baseline taken before the party package drew its weapons); the heroes' sheets zoomed |
| `party.vq.ui.json` | `--page=sandbox/party_ui.html --query=combat=1 --fps=0` (also `--lang=ja` / `zh`, the three sizes) | the tactics panel and the frames with the three classes |
| `fix_party.waves.json` | VQ+`wyrmspine` | *report only*: each wave played in fixed steps by a careless player (no roll, no draught; `waveProbe`) — the seconds, the player's worst HP, the companions' downs, who killed what; programs as at load. A player who falls is reported (`died`) and risen at the checkpoint for the next wave (until 2026-10-17 a fall failed the waves after it). On 2026-10-15 a wave took 17–44 s and ≈ 40 % of the player's HP (6–81 %); the per-wave figures vary by about ±20 % between runs |
| `fix_party.boss.json` | VQ+`lair` | *report only* (`bossProbe`): Vorthrax against the careless player kept alive — per phase the cleric's MP, how often the boss is chilled, downs, raises, what each hero cast |
| `fix_party.look.json` | VQ+`wyrmspine` | *shots*: waves 2 and 4 held mid-fight (`carry`), the companions' effects over the foes |
| `party.ice.json` | VQ+`wyrmspine` `--strict` (`--width=1280 --height=720`) | the ice mage's look ([COMBAT.md §28 A13](../contracts/COMBAT.md#28-party-allies); helpers [`sandbox/party_ice.js`](../../sandbox/party_ice.js), manual stepping): the stage, the halo and her director made; wave 2's kobolds held (AI frozen, god modes, the heroes holding back), Lyra's Frost Lance, Blizzard and Glacial Tomb forced (`_startShot` / `_startHeroSkill`) with *shots* of each moment — the charge with the star at her staff, the lance in flight and its impact, the storm at 1 s and 2.7 s, the Tomb's cracks, eruption, hold with the shells, shatter, the shells shattered, the Tomb and the storm at night; then everything ends (no crystal, frost patch, shell, held light or gust; the point lights 12 lamps + 4 combat VFX lights — `state().pointLights` 12, `state().vfxLights.count` 4, the scene's THREE point lights 16, the VFX lights in their own group — with none held or lit; every lamp handle still the pool's, drawing one of its descriptors or parked (the Wyrmspine is pooled: its lamps follow the camera), never a VFX light; programs = after the warm-up — 75 since the other heroes' looks (2026-10-22; 70 before), and 82 when the Wyrmspine is reached by a travel from Sunhallow, at load = after either way; every spell of hers lit — `asks`: a spell's light never refused, `fieldRefused` 0); spells up when the party travels to the festival (`gone()`: no ice mesh, no VFX light held or lit, 12 lamps + 4 still, the new world handing out the game's VFX lights, no gust) and back to the Wyrmspine (a fresh, empty stage; programs as at its load) |
| `party.ice.lair.json` | VQ+`lair` `--strict` | the same beside Vorthrax (the lair cutscene, the fight held): the lance, the storm, the Tomb (no shell on the boss: only chilled), shots; the look ends; programs as at load; 12 lamps + 4 VFX lights throughout, every lamp handle still the pool's (never a VFX light); every spell of hers lit beside the lair's braziers (`fieldRefused` 0) |
| `party.ice.none.json` | `--page=game.html "--query=level=cinderwatch-pass&autostart=1" --wait=3000 --fps=0 --strict` (also `--query=autostart=1`: Emberfall) | no ice look where no ice mage can fight: `combat.system.ice` null (Emberfall: no combat), no halo on the FX batch, none of its modules fetched (Cinderwatch 63 programs, Emberfall 57); the 4 combat VFX lights there all the same — `state().vfxLights` `{ count: 4, held: 0, lit: 0 }`, the scene's point lights the lamps + 4, the world handing out the game's lights. It imports `party_ice.js` by a root path, so it cannot run with `--dist` (the three suites below are self-contained; [KNOWN_ISSUES TOOL-25](../ai/KNOWN_ISSUES.md#tooling-and-harness)). Her scene settle (2026-10-22) is checked by `party.earth.json`'s `scene()` |
| `party.holy.json` | VQ `--strict` (`--width=1280 --height=720`; it travels to the Wyrmspine and the festival itself) | the cleric's look ([`HolySpellFx.js`](../../src/game/party/HolySpellFx.js); helpers [`sandbox/party_holy.js`](../../sandbox/party_holy.js)): the stage (`combat.system.holy`), the halo and her director made; Sunhallow at noon, `pack_smithy` held, the camera 15 u: Holy Bolt (the star and glow at her sun, the bolt flying lit, its impact), Judgement (the wind-up's star, the pillars with her field light lit, the payoff, the hold, the release), Sanctuary (≥ 3 ward rings, a hero's shimmer), Mend (the tether, the pulse on the healed player), the raise (charging lit, raised) — *shots* of each; `lightsOk` at the payoff and in Sanctuary (at most 1 field + 1 minor light of hers, none lower than 2 u, none refused, the lamps + 4); after each case `settled()` (her look emptied — no quad, field, bolt, mote, ward, tether, raise or star —, no light held or lit, her sun's glow and every hero's highlight 0, the stage holding no highlight, her quads ≤ 70 at their peak, programs as at load). The edge cases, each ending settled: `mendFizzle` (nobody to heal: the tether gone, no light asked, no pulse), `mendSwitch` (a Mend that lands on Lyra: the pulse on her, not on the player), `raiseFail` (the fallen gets up first: the raise burns out, no warmth left), `staggered` (Judgement's and the raise's wind-ups broken), `downedMidSanctuary` (her glow out, the circle goes on), `sceneMidJudgement` (a story scene during Judgement and Sanctuary — the ambient step: her lights dark at once but still hers, her glow and every highlight off; within 0.3 s of frames every one-shot gone and her held marks — Sanctuary's ring and glyph, the ward rings, the Judgement glyph — faded out, both spells still up; after the scene the marks and the lights come back), `deathReset` (`resetEncounter`: lights given back and never asked again, the ward's look and highlights gone), `mapHold` (the map only holds her look: lights dark but held, nothing faded), `leaveWarded` (a warded member leaves the party: his ward ring and stars go at once, no highlight of hers stays on his sprite; he joins again); Sanctuary up at a travel to the Wyrmspine (`gone()`: no VFX light held or lit, no hero highlight or sprite glow, the lamps + 4, the new stage empty); wave 2 at golden hour (Judgement's pillars and hold, Sanctuary) and at 21:00 (the bolt's impact, Judgement's hold) — *shots*; programs as at load; Sanctuary up at a travel to the festival (no combat) and back to the Wyrmspine (`gone()`, programs as at load). Programs 79 on Sunhallow, 82 on the Wyrmspine reached by travel, at load = after |
| `party.holy.lair.json` | VQ+`lair` `--strict` | the same beside Vorthrax (the lair cutscene talked through, the fight engaged, the boss held by `boss.force(null)`): the bolt at Vorthrax, Judgement lit at its pillars (`lightsOk` at the payoff), the hold, Sanctuary, the raise — *shots*; settled; programs as at load (75) |
| `party.holy.none.json` | `--page=game.html "--query=level=cinderwatch-pass&autostart=1" --wait=3000 --fps=0 --strict` (also `--query=autostart=1`: Emberfall; self-contained, so also `--dist` and `--dist --base=project`) | no holy look where no cleric can fight: `combat.system.holy` null (Emberfall: no combat), no halo on the FX batch, `HolySpellFx` not fetched; the VFX lights `{ count: 4, held: 0, lit: 0 }`, the point lights the lamps + 4; reports the programs (Cinderwatch 63, Emberfall 57) and `fetchCheck` — `sure`, or `buffer full: sure only with --dist` when the page holds ≥ 250 resource-timing entries (the dev server's modules can fill Chrome's buffer; under `--dist` they are a few dozen) |
| `party.earth.json` | VQ `--strict` (`--width=1280 --height=720`; it travels to the Wyrmspine, then `goto`s VQ+`wyrmspine`) | the greatshield's look ([`EarthSpellFx.js`](../../src/game/party/EarthSpellFx.js), `RockSpikes`, `WardDome`; helpers [`sandbox/party_earth.js`](../../sandbox/party_earth.js)): the stage (`combat.system.earth`), the halo and his director made; Sunhallow at noon, `pack_baker` moved onto open ground and held, the camera 15 u: the bash's clang, the mace's smear, the block's glint (his super armour holding), Bulwark's cry (its look and field light), the dome, its sweep, the ward's end (the dome gone, the ward rings still there), Earthshatter's slam (its field light), the ring hit, the spikes standing and cracking — *shots*; `noPop` frame by frame from the slam (no spike standing inside a character's clearance — `spikesClear` —, no spike's height factor changing by more than 0.3 in a frame) and every spike gone after; `hold` (the map opened mid-Earthshatter: the VFX lights dark, the spikes as they were, the field's clock still, no settle; it goes on after); `scene` (a story scene with his Earthshatter and Bulwark and Lyra's Glacial Tomb up — the ambient step: from the frame the run holds the player no VFX light lit; frame by frame no quad brighter, no spike or crystal taller, no frost denser; within 0.25 s + 2 frames — 17 frames, 15 measured — every one-shot over: his slam, spikes, dome and cues, her fields, crystals, frost, lances, flakes, drifts and star; his ward rings and her ice shells kept unseen; after the scene those two come back and nothing else); at 21:00 the spikes and the dome (*shots*); `settled()` (no quake, spike, dome, ward ring, cue, quad or held light; the lamps + 4 with none held or lit; programs as at load; his skills lit, no field ask refused); a Bulwark up at a travel to the Wyrmspine (`gone()`: only the new level's own empty spike and dome meshes, no VFX light held or lit; programs as at load); then wave 2 at golden hour: the ring hit with the foes' AI live among the spikes (`noPop(…, live)`), the spikes, the dome (*shots*), settled, and `memberLeaves` (the cleric leaves the party under his ward: her ward ring goes at once, 4 → 3). Programs 79 on Sunhallow, 75 on the Wyrmspine, at load = after |
| `party.earth.lair.json` | VQ+`lair` `--strict` | beside Vorthrax (Brannoc 1.4 u from the boss's edge, facing it): Earthshatter by the boss (`noPop`: the spikes round it, none inside its footprint), the slam's crack dark by 0.4 s next to a magma marker (`crackBy`: heat < 0.05 — a lingering glowing crack is the foes' language), Bulwark's dome by the boss — *shots*; settled; programs as at load |
| `party.earth.none.json` | `--page=game.html "--query=level=cinderwatch-pass&autostart=1" --wait=3000 --fps=0 --strict` (also `--query=autostart=1`: Emberfall; self-contained, so also `--dist`) | no earth look where no greatshield can fight: `combat.system.earth` null, no `fx:rockSpikes` / `fx:wardDome` mesh in the scene, none of `EarthSpellFx`, `RockSpikes`, `WardDome` fetched; the VFX lights `{ count: 4, held: 0, lit: 0 }`, the point lights the lamps + 4; reports the programs and the resource count, and **fails** at ≥ 250 resource-timing entries (the not-fetched check cannot be sure: run it with `--dist`). On 2026-10-22 in dev: Cinderwatch 231 entries / 63 programs, Emberfall 161 / 57; `--dist` Cinderwatch 30 / 63 |

**The swordmaster** — the player kit of `campaign.json` `player.kit: "swordmaster"` (helpers
[`sandbox/combat_hero.js`](../../sandbox/combat_hero.js): on the combat fixture,
`swordmaster()` sets the game's `playerKit` and `playerLook` and swaps the fixture in again, the hero
at level 10; [DRAGON_CAMPAIGN.md §6.8](../contracts/DRAGON_CAMPAIGN.md#68-heroes-party-player));
his combat look (2026-10-21: [`SwordmasterFx.js`](../../src/game/combat/SwordmasterFx.js) and
`SpectralBlades`, made where the player's kit is the swordmaster's) in the campaign by
[`sandbox/combat_sword.js`](../../sandbox/combat_sword.js)

| Suite | Run with | Checks |
| --- | --- | --- |
| `combat.hero.json` | `--page=game.html --query= --fps=0 --strict` | `tests.kit` (the rules and the HUD's slots — names, icons, all three open at level 10 and shut at 9 —, the MP regeneration), `tempest` (Tempest Edge: three hits on every foe within r 3.6, none beyond, super armour; after it his quads, 3D swords and lights run out), `fang` (Dragonfang Wave: every foe in its lane hit once, none beside it or past its 10 u, a cliff breaks it), `skyfall` (Skyfall Judgement: the leap, invulnerable and lifted; the slam hits every foe within r 5.5 once and knocks it down; its quads, ground rings, sword and light run out; cut short before its i-frames, its glyph, plates and star go at once, no sword falls, no light is held), `determinism`, `programs` (the programs and burst pools after every skill = after the warm-up; draw calls in budget at each skill's peak; since 2026-10-22 his look adds 3 programs here — the absolute count varies between runs, on the commit before too (84 → 87 in one pair of runs, 89 → 92 in another) —, at load = after); each skill at its peak frame (*shots*); the GPU cost of two peaks (`gpuAt`, with the GPU kept busy: [§9.2](#92-gpu-timings)) |
| `combat.hero.ui.json` | same (also `--lang=ja` / `zh`, at 1280 × 720, 1920 × 1080 and 1024 × 768) | the skill bar with the swordmaster's slots in its states (*shots*) |
| `combat.sword.json` | VQ `--strict` (`--width=1280 --height=720`; it travels to the Wyrmspine itself) | the swordmaster's look (helpers [`sandbox/combat_sword.js`](../../sandbox/combat_sword.js), manual stepping, the sky dragon paused): the stage (`combat.system.sword`), the halo, the `fx:spectralBlades` mesh and the player's director (`pc.look`) made; Sunhallow at noon, a pack held round the player: each move cast (`cast`: the combo A1 → A3, Tempest Edge, Dragonfang Wave, Skyfall Judgement) and its look ended after it — no quad, 3D sword or held light of his, the VFX lights free, Skyfall's ground rings gone —, at most 2 lights of his at once (one move light, one spark); `chain` (Fang, then Skyfall from the Fang's first free frame: ≤ 32 quads, ≤ 2 lights, all of it ends); `settle` (a story scene during Skyfall's hold — the ambient step: the look settles, his lights dark at once, every effect gone within 0.4 s of frames; after the scene the move runs to its end with nothing back); `mapHold` (the map while the sword falls: the sword holds where it was, its light held but dark; with the fight back the light, the landing, the end); `screen` (a foe moved behind the falling sword as the camera sees it: the sword turns to a cut-out ghost, `screened` and ghost > 0.3; the foe moved away, solid again); `screenStruck` (Skyfall onto a lone foe: the sword never ghosts over the foe it strikes — review decision D-6); `skyScene` (a scene between Skyfall's crouch and its slam: the slam after it lands without its ornaments, no crack still glowing 0.45 s after the slam); `waveScene` (a scene while the Fang flies: its quads veiled within 20 frames, shown again after the scene, the wave hitting on); held moments for *shots* (Tempest f20, Fang f15, Skyfall in the air f22 and standing f36), then the same casts and *shots* at 21:00; programs as at load (`programs`), every move lit (`asks`: a move asked for a light, none refused); Skyfall standing at a travel to the Wyrmspine (`gone()`: only the new level's own `fx:spectralBlades` mesh, hidden; no VFX light held or lit; the lamps + 4); wave 1 at golden hour: the casts, the chain, *shots*, programs, `asks`; last `tempestDeath` (Tempest Edge cut short by the player's death at its frame 20: within 0.5 s its blades flown out and its light given back; the player stays dead). Programs 79 on Sunhallow, 82 on the Wyrmspine reached by travel, at load = after |
| `combat.sword.none.json` | `--page=game.html "--query=level=cinderwatch-pass&autostart=1" --wait=3000 --fps=0 --strict` (also `--query=autostart=1`: Emberfall; the check is inline, so also `--dist`) | no swordmaster look where the player's kit is another: `combat.system.sword` and `pc.look` null, no halo on the FX batch, no `fx:spectralBlades` mesh, neither `SwordmasterFx` nor `SpectralBlades` fetched; the VFX lights `{ count: 4, held: 0, lit: 0 }`, the point lights the lamps + 4; checked at once and after 60 more frames; reports the programs (Cinderwatch 63, Emberfall 57) and the resource count, and **fails** at ≥ 250 resource-timing entries (run it with `--dist` then) |

**The four heroes together** (helpers [`sandbox/vq_vfx_stack.js`](../../sandbox/vq_vfx_stack.js),
2026-10-22; what to compare: [COMBAT_VFX.md §8](../design/COMBAT_VFX.md#8-how-to-judge-and-measure)) —
Aldric, Seraphine, Lyra and Brannoc in one fight on a staged pack, every companion's AI on, with
forced casts timed in three volleys so that four payoffs land on one frame (Judgement + Glacial
Tomb + Earthshatter + Skyfall; Judgement + Blizzard + Earthshatter + Tempest; Judgement + Glacial
Tomb + Bulwark + Dragonfang), each followed by forced fillers of every hero move. Deterministic from
the staging on (manual stepping and a clean slate: foes, companions, clocks, seeds, the lamps'
flicker, the sky dragons sent away, Vorthrax held at home): two runs give the same gameplay numbers
and white figures within ± 0.01.

| Suite | Run with | Checks |
| --- | --- | --- |
| `vq_vfx.stack.json` | VQ `--strict --width=1280 --height=720` | Sunhallow at noon, `pack_smithy`. **Asserted**: every hero's look and director there; no field light of any hero refused (`fieldRefused` 0 per hero, each ask told by its package in the stack of `VfxLights.acquire`) and each hero asked for one; the scene's point lights the lamps (12) + 4 at every check (each 30th frame, each moment, after settling) and every VFX light held 0 / lit 0 once settled; the FX batch under 450 quads (of 512); draw calls ≤ 300 on every frame; programs after the fight = at load; no story run holding the player in the fight; every forced cast started. **Reported** (`report()`, `whiteBrief()`): white235 / white215 — the share of the fight box's pixels whose smallest channel is ≥ 235 / ≥ 215 — on the stacked frames (≥ 3 VFX lights lit) and at each volley's payoff, at the game camera and at zoom 15, the same frame redrawn per layer (all; the VFX lights off; the foes' hit flash off; both off); the peaks of the quads per hero, draw calls, the 3D swords, spikes and crystals, the lights each hero held at once, each hero's field light at the payoff and its peak within ± 6 frames. *Shots* at volleys 1 and 2, game camera and zoom 15. On 2026-10-22 after the merges: `fieldRefused` 0, at most 1 field + 1 minor light per hero, quads peak 185 (Sunhallow) and 210 (the lair), draw calls ≤ 168 and 88 (≈ 185–257 quads and ≤ 179 draw calls over the review's runs). `calibrate()` (a run of its own) measures the cast → payoff frames again when a hero's timing changes; `stageWave(4)` after `&story=wyrmspine` stages wave 4 (no suite) |
| `vq_vfx.stack.lair.json` | VQ+`lair` `--strict --width=1280 --height=720` | the same beside Vorthrax (the lair cutscene talked through, the fight engaged, the boss held at home: no move of its own) |

**The arid world** (in detail: [ARID_LOOK.md §9.2](../design/ARID_LOOK.md#92-checks))

| Suite | Run with | Checks |
| --- | --- | --- |
| `arid.valley.json` | `--page=game.html --query=autostart=1 --wait=3000 --fps=0` | the test valley (`aridValley`) at noon, golden hour and night, three places at two camera distances: draw calls, GPU timings, programs after a day = after load |
| `arid.editor.json` | `--page=editor.html --query=new --wait=2500 --fps=0` | the editor's 3D preview of the valley with the arid climate on and off |

**The burning village and the festival** (in detail, with the queries of the `sandbox/siege.html`
cases: [SIEGE_AND_FESTIVAL.md §10](../design/SIEGE_AND_FESTIVAL.md#10-testing); helpers of the
`fix_siege` suites [`sandbox/fix_siege.js`](../../sandbox/fix_siege.js), `window.FS`)

| Suite | Run with | Checks |
| --- | --- | --- |
| `siege.burning.json`, `siege.festival.json`, `siege.panic.json`, `siege.combos.json`, `siege.gallery.json` | `--page=sandbox/siege.html --query=case=burning` (also `case=big`) · `case=festival` · `case=siege` · `case=intact` · `case=gallery`, each `--fps=0` | the flame batch, emitters, lights, draw calls and programs through a noon and night tour; the festival's villagers, lanterns and bonfire; barks, fleeing villagers and the story's poses; every house option and set-piece kind with hostile numbers; the houses up close (*shots*) |
| `siege.sheets.json` | `--page=sandbox/siege.html --query=mode=sheets --fps=0` | the festival sheets' plain columns equal the plain sheets byte for byte |
| `siege.editor.json` | `--page=editor.html --query=new --fps=0` | the set pieces in the editor's 3D view and 2D map |
| `fix_siege.relief.json` | `--page=sandbox/siege.html --query=case=siege --wait=0 --fps=0` (also `--lang=ja` / `zh`) | every foe killed: nobody panicking, relief barks; the foes back: panic again |
| `fix_siege.determinism.json` | VQ with `&fixedstep=1` added to the query (also `--lang=ja` / `zh`) | fixed step: Sunhallow built afresh and played 900 frames, twice, the two hashes equal; then with the granary's pack killed at frame 420. At `fd041a5`: `ba6ddf71`, and `55b4e611` with the pack killed; at `aa92fdc` — moved since by something before the cutscenes' revision, which leaves them as they are (its campaign files and `aa92fdc`'s give the same) —: `2bab434c`, and `86696ec8` with the pack killed, the same in en, ja and zh — compare between runs and languages |
| `fix_siege.facing.json` | VQ | a villager's world facing through shots that turn the camera (Mira toward the hero at yaw 0, 180 and 90, her `pose … cheer` row); Emberfall's villagers' rows after a Q turn |
| `fix_siege.calm.json` | VQ (also `--lang=ja` / `zh`) | barks in free play and in a cutscene without a dialog window, none while a window is open, back after; every pack killed: nobody panicking, no villager bark over the victory's lines; the victory's shot stops on Elder Hesk, found by his name plate in the page's language (`VQ.plate`) — a failed check if his line never comes (since 2026-10-28; in ja and zh it never stopped there before) |

**Cinematics** — the set-piece story commands (helpers [`sandbox/story_cine.js`](../../sandbox/story_cine.js),
`window.CINE`: a 40 × 30 village green it builds; [`sandbox/fix_director.js`](../../sandbox/fix_director.js);
in detail: [STORY_SCRIPT.md §10](../specs/STORY_SCRIPT.md#10-checks-the-editor-tests))

| Suite | Run with | Checks |
| --- | --- | --- |
| `story.cine.json` | `--page=game.html --query= --fps=0 --wait=500` | every command: the camera values a `shot` reaches and gives back, Esc held in a shot, slow motion, the flash, `fade … white`, the title card, every effect with the programs before and after, poses (`state().story.cine`); *shots* |
| `story.cine.title.json` | same (also `--lang=ja` / `zh`, the three sizes) | a title card, for the screenshots |
| `story.cine.open.json` | same | the opening on black, every frame recorded from the title screen on |
| `fix_director.green.json` | `--page=game.html --query= --fps=0 --wait=1500` | the director's fix round (`70f2f61`) on the cine level: the set-piece DOM made on first use, a title above the fader, no x-ray silhouette under a story camera, region banners held through a run, `shot on <group>` following its foes, the lock-on let go, a skip dropping the effects to come, the end card |
| `fix_director.travel.json` | VQ+`lair` with `--wait=3000` | `fade out … white` kept white through the travel into the festival; the end card over the celebration, back to the title |
| `fix_director.legend.json` | VQ with `--wait=500` | the controls legend folded through a campaign that opens on black; H opens it |
| `story.banners.json` | `--page=game.html --query= --fps=0 --wait=500` | the staging round a cutscene (2026-10-17, helpers [`sandbox/story_staging.js`](../../sandbox/story_staging.js), `window.STAGING`; [STORY_SCRIPT.md §9.2](../specs/STORY_SCRIPT.md#92-staging)), on the cine level with its regions: an area banner raised 0.5 s before a `cutscene` gone within 0.2 s of it (taken down at once, no fade-out over the first shot), counted as not shown, gone through the scene and shown again after the run; one up for 2 s left up; programs |
| `story.cine.cut.json` | same | the depth of field's focus distance on every frame drawn against the camera's: on the frame after each cut (`shot` without seconds) the new shot's within 0.05 u, a move still easing behind it; *shots* of the first frames after a cut; programs |
| `story.chapter.json` | VQ (it `goto`s VQ+`lair`) | a chapter begun in a cutscene: *Chapter Two* in force at `village-saved` (`state().campaign.chapterBanner` `ascent`), no banner over the victory, its travel or the Wyrmspine's arrival scene, then shown once at the trailhead after the ascent with no run, travel or held player; *Chapter Three* begun at `dragon-slain`, never shown through the death, the festival and its end card (dropped by `ending`); *shots* |
| `story.barks.json` | VQ (it `goto`s VQ+`festival`) | the villagers' own barks (their table's lines, told from the story's `bark` lines) under the cards: none started and no bubble of theirs standing on any frame while a title card or the end card is up — the opening played through its title card (weak there: no villager barks near the camera under it), the festival's *Bonfire* card, the credits and the end card (≥ 600 card frames); *shots* |
| `story.fallen-boss.json` | VQ+`lair` | `shot on vorthrax` after the kill, the boss moved off its home first: the camera follows the fallen body (within 1.5 u of it, > 5 u from the group's home), still on it 2 s later; once the body has faded, the group's home ([COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) V29); *shots* |

**Audio** (in detail: [audio.md §7](../architecture/modules/audio.md#7-testing-and-offline-rendering))

| Suite | Run with | Checks |
| --- | --- | --- |
| `vq_audio.json` | `--page=sandbox/vq_audio.html --query= --fps=0 --wait=500 --strict` (the analysis ≈ 2.5 min; alone on the GPU) | **38 checks** (`window.__vqa.results.allOk`, each failure a console error): every track primed before its first note (≤ 16 MiB a track, the longest main-thread block < 8 ms, no note `missed`, the keys played = the keys primed); per section over one loop — no NaN, the bar lines and events inside their sections, true peak ≤ −1 dBTP, ±3 LU of Emberfall, below 250 Hz ≤ 45 % dark / 30 % bright, the centroid ≥ 330 / 480 Hz, the lead clear of the rest (200 Hz–4 kHz, median ≥ 6 dB, 10th percentile ≥ 2 dB), ≤ 48 voices, ≤ 300 voice nodes and ≤ 100 instance nodes (the crossfades too), every node made accounted for (no leak); every score kind with a stem group; CombatMusic's role sections and phases; the stop probe (≤ −90 dB left after `stopMusic` with a unit-impulse reverb, the hall's tail falling ≥ 20 dB in a second); the regression probes — a slurred join dips ≤ 3 dB (solo cello, horn, violins), a slur cut by a section switch ends on its own pitch (± 50 cents), a far great drum ≥ 6 dB under a near one, the cymbals' and the tam-tam's buffers and a crash and a swell as played ≤ −40 dB where their end fade starts with no step over 0.5 dB at the head's hand-over, a timpani roll's last stroke ≤ 2 ms from its hit and the stroke that takes it over ≥ 1 dB above the roll alone; the 31 sounds (start, ≤ 6 nodes, true peak, role windows, tails, fade-outs, < 40 Hz, 2–6 kHz); the AudioDirector; the sections AudioSystem accepts before its module; the ambience; the dense scenes (≤ −1 dBTP, the music pushed down ≤ 3 dB); then the live smoke test. It prints each section's numbers, stems, the cost, the probes and its character (`summary().character`) — [audio.md §6.5, §7](../architecture/modules/audio.md#65-vanquishs-music-measured) |
| `vq_audio.json` modes | the same, with `--query=only=cost` (12 checks, ≈ 4 min, alone on the machine) · `"--query=only=music&stems=1"` · `"--query=only=music&sec=52"` · `"--query=only=stop&leak=trim"` (≈ 30 s) | `only=cost`: each section's render cost ≤ 2.75 × Emberfall's in the same run, rendered **paced** as in play (best of 2; the crossfades over their 10 s), the longest single `_scheduleMusic` call ≤ 3 ms (best of 2 call by call), the ungated whole-loop RTF beside them; `stems=1`: the melody, harmony, bass and drums stems against the mix (12 s from the lead's first note); `sec=52`: 52 s of every section instead of one loop; `only=stop&leak=trim`: the stop probe's own test — a bus sent past the faders, **must exit 1** |
| `vq_audio.compare.json` | `--page=sandbox/vq_audio.html "--query=old=../.check/vq_old/<sha>/src/engine/audio" --fps=0 --wait=500` (≈ 5 min; `&diff=1` ≈ 9 min) | the compare mode: a full copy of `src/engine/audio` at another commit (`git archive <sha> src/engine/audio`, the current `src/engine/utils` copied beside it: the header of [`sandbox/vq_compare.js`](../../sandbox/vq_compare.js)) rendered with its own AudioSystem — old scores through old instruments — side by side with the current code: every row and the character report, old and now; `&diff=1` the identity proof (each render's WebAudio call trace hashed, the best of `k` old / new sample matches against each code's own drift) |
| `vq_lazy.json` | `--page=game.html --query=autostart=1 --fps=0 --wait=0 --strict` (it `goto`s the other two) | on Emberfall, *The Ferryman's Lantern* and Cinderwatch Pass no `VanquishAudio` or `vanquish/` resource is fetched, with the level's and the combat tracks primed, kept and played (`vq_compare.js` `lazyCheck`) |
| `combat_audio.actions.json` | `--page=sandbox/combat_audio.html --query= --fps=0 --wait=1000 --strict` | the peaceful audio, the song and the combat tracks unchanged: `identity()` logs a console error when it does not hold, so `--strict` fails ([§8.2](#82-scripted-suites)) |

The **music watch** of the campaign's suites (`vanquish.opening`, `siege`, `boss`, `festival`,
`journey` and `fix_director.travel`, all `--strict`): their first step arms it and their last
reports it (`vq_compare.js` `armMusicWatch` / `musicReport`, the audio started at the first music
request as the title screen would) — the track each story `music` line names plays within 0.5 s of
the line (dread within 0.2 s on the opening), no note missed (`vqRenders.music.missed` 0), the
rendered music resident no more than the sets kept, playing or released within their grace (each
track's bytes, a shared key once), and no render block of 8 ms or more outside a level load (long
tasks against the loads). On 2026-10-16: every line within 0–9 ms, 0 missed, the longest render
block 4.1–5.9 ms. **Run these suites alone on the GPU**, as `vq_audio.json`: beside another harness
run a render can hold the main thread past 8 ms (10.6 ms in `fix_director.travel` on 2026-10-17,
6.2 ms alone; KNOWN_ISSUES VQ-23 / VQ-24).

**Outside the browser:** `npm run vq:test` (the six scores' structure and rules in Node, 173
checks — 169 before the score kit's additions for *The Bells of Evermere*) and
`node tools/check-chunks.mjs` (the build's chunks: the Vanquish chunk dynamic-only and alone, the
game chunk ≤ 382.31 kB) — [§8.3](#83-checks-outside-the-browser).

#### 8.2.2 The Bells of Evermere

The fourth demo campaign and the engine features built for it (2026-10-22; the build contract
[EVERMERE_CAMPAIGN.md](../contracts/EVERMERE_CAMPAIGN.md), what each package verifies in its
[§12](../contracts/EVERMERE_CAMPAIGN.md#12-verification-each-package-owes-in-its-report)) came with
the suites below, grouped by the package that wrote them, as in §8.2.1. Where a package's own
document lists its checks, the rows give the query and the gist and link there.

- **Queries.** **EV** stands for `--page=game.html "--query=campaign=bells-of-evermere&autostart=1&new=1" --wait=0 --fps=0`
  (a new journey: the cold open first); **EV+`<preset>`** for the same query with
  `&story=<preset>` — a start preset of the campaign's `story/main.json` (`starts`: the flags,
  items and quests of that point, its entrance, and the combat level the journey reaches there):
  `waking` (the Blossomwood's entry, Lv 3), `waking-chimes` (4), `waking-stag` (`bw-shrine`, 5),
  `tides` (Saltcombe, 6), `tides-gullet` (`sc-mole`, 7), `harvest` (Amberfield, 8),
  `harvest-mawkin` (`af-close-entry`, 9), `harvest-toll` (10), `rest` (Rimeholt, 10), `court` (the
  Bell Court, 10), `spring` (the epilogue, 10) and the hub between the chapters — `hub-tides` (6),
  `hub-harvest` (8), `hub-rest` (10). The campaign's suites pass `--strict` and run at
  `--width=1280 --height=720`.
- **Root imports.** Every suite imports its helpers by a root path: run them without `--base`
  ([KNOWN_ISSUES TOOL-22](../ai/KNOWN_ISSUES.md#tooling-and-harness)).
- **Nothing written to `public/`.** The fixtures are built in the page and played from browser
  slots (`zz-frozen-year-smoke`, `zz-thaw-<case>`, `seasons-<case>` and `seasons-<case>-frozen`, `props-ev`, `combat-ev`,
  `combat-ev-core`, `combat-fixture` and `bell-frost`, `foes-ev`, `guardians`, `zz-gullet-bay`,
  `king-court`, `king-rime`; the editor suites' `zz-thaw-editor` and `zz-seasons-editor`).
- **Failures.** A failed check is a console error and a page error (exit 1); rows marked *report
  only* print numbers to compare, rows marked *shots* are for reading the screenshots.
- **A shared GPU.** Scenes, story waits and the thaw's fronts run on the game's clock (frames of at
  most 1/20 s): on a GPU shared with other harness runs the page draws a few frames a second and a
  toll scene takes several times its length in wall-clock time. The suites whose waits are
  wall-clock — the smoke suites above all (`EV.ring`: 90 s a scene, the crown 600 s) — then time
  out; that is load, not logic (on 2026-10-22 every such timeout passed when re-run alone). The
  regions' and the finale's helpers measure on the game's clock and wait in slices, and the harness
  allows an eval 30 min ([§5.7](#57-timing-pitfalls)). GPU timings and frame gaps mean something
  only alone on the GPU (`thaw.timing.json`, `props_ev.gpu.json`, `ev_audio.json`): the GPU was
  shared in nearly every run of the build, so its frame-gap and timing numbers are noise until
  re-measured alone.

**The campaign** (the authors and the foundation; helpers
[`sandbox/evermere_story.js`](../../sandbox/evermere_story.js) `window.EV`,
[`evermere_lead.js`](../../sandbox/evermere_lead.js) `window.EVL`,
[`evermere_regions.js`](../../sandbox/evermere_regions.js) `window.RG`,
[`evermere_finale.js`](../../sandbox/evermere_finale.js) `window.FIN`; what the lead's suites assert,
in detail: the [design page](../design/campaigns/bells-of-evermere.md#checks))

| Suite | Run with | Checks |
| --- | --- | --- |
| `evermere.smoke.json` | EV `--strict` (the foundation's) | every level visited — a new journey (the opening run, the forge, back out to Evermere: the square's bell, the raid of three killed by hooks, `set-out`, chapter `waking`), then the presets `waking`, `tides`, `harvest`, `rest`, `court`, `spring`, each with its bell's scene played in real time with the story answering (`EV.ring`: the bell's flag after it; a Rimeholt brazier lit; the crown → the arrival in Evermere in spring; the fifth toll → the ending) —, each level with 0 story errors, the companions the preset's rally owes, programs at load = after a second look, a screenshot. Each scene may take 90 s of wall clock (the crown 600 s): **run it alone on the GPU** |
| `evermere.opening.json` | `--page=game.html "--query=campaign=bells-of-evermere&new=1" --wait=0 --fps=0 --strict --width=1280 --height=720` (the title first) | the opening on black from the title: no frame of play before the cold open fades in nor between it and the forge's, no banner, no music through the cold open and the forge (a written silence); the strike framed close; the title card beside the bell blank; no line over a parked camera; the clues; the first step out ("Night, Tin." with the lens streaks at most a tenth of the look's own; Tin not turning); the hub's music after it; programs |
| `evermere.hub.json` | EV (it `goto`s EV+`hub-tides`, `hub-harvest`, `hub-rest`) | the square's bell (the bell from below 0.4 s after it rings, the camera on the belfry; each knight still, then turning its head; Tin's one step), the raid and its keys hinted once, the set-out, the grave; the lanterns lit and the roads opening per chapter through the real exits, the ice shove broken, the knight gone from the door; the Frost Gate on black — the three tolls, the arch gone, the north road; programs at every stop |
| `evermere.spring.json` | EV+`spring` (also `--lang=ja` and `--lang=zh`, `--width=1920 --height=1080` and `--width=1024 --height=768`) | language-neutral since 2026-10-28: each line found by its English through the story's own script and compared as the page shows it, by its key (`EVL.says`, `lineText`), the fork by its item id (`EVL.itemToasts`), the waits for "should have stood", "Morning, Tin" and "Go on, Bellkeeper" failing when the line never comes — `--strict` passes in en, ja and zh at 1280 × 720, ja also at 1920 × 1080 and zh at 1024 × 768 (the grave's two-shot reframed for 4 : 3, `c4737b9`); the epilogue on black at dawn (6.7); the great Thaw (`spring-came`), the hour gliding to 7.6, the card *Day One* clear of the belfry, the board turned over; the gate's ice standing at the frozen dawn and gone with the front; the payoffs; the grave; the fifth toll, the ending `first-spring` and its end card clear of the tower, at once and turning |
| `evermere.journey.json` | `--page=game.html "--query=campaign=bells-of-evermere&new=1" --wait=0 --fps=0 --strict --width=1280 --height=720` | the real path, no presets: from the title through the forge, the hub, every region (scenes read through, foes killed by hooks, each bell's own event fired), every travel through the real exits, the court, to the end card; 0 story errors; the player's level and XP noted along the way (`EVL.xp`: Lv 9 at 1005 / 1009 XP before the King on 2026-10-22 — its hooks ring the Blossomwood's and Amberfield's bells past Rimehart, the mills and the Mawkin, `story.fire` ignoring an event's `if`; `king.xp.json` fights them) |
| `evermere.tour.json` | EV (it `goto`s each preset) | *shots*: every level at its hour, frozen and thawed, with its draw calls — and since 2026-10-28 each stop's state asserted: `EVL.stop(k, want)` skips a scene its teleport sets off (the Reeve's Farm starts Brother Fallow's meeting, `af_fallow`) and puts the player back at the stop, then fails if the scene took the level elsewhere, a run still holds the player at the shot, the level is not `want` there (`frozen` / `thawed`: the thaw field, the weather's frost hold, the weather off `frost` when thawed) or `k` lies past the level's stops (one shot per region: Amberfield has four); `EVL.thawBy(flag)` sets a region's bell flag only with no run holding the player (a held scene defers the frost's release, [§5.7](#57-timing-pitfalls)) and fails unless within 30 s the weather is off `frost`, the field thawed and melted, the hold gone and `frostAmount` 0 |
| `evermere.blossomwood.json`, `evermere.saltcombe.json`, `evermere.amberfield.json` | EV+`waking` · EV+`tides` · EV+`harvest` (≈ 2–4 min each on a quiet GPU) | each scene filmed at reading pace (`RG.reader`, `film`: the camera every frame, the lines and speakers, the title cards against their subject); the joins (Corin, Wenna, Tin); the chimes out of order and in order, the gate (the Blossomwood); the holds and the swarm (Saltcombe); the mills and their ambushes, the wish, the choice shown twice (Amberfield); every pack reachable and killed; the boss (its card beside it); the toll and the thaw (the front through the landmark shot, the weather clear, the frost foes gone, staged); the exit, travel back and Continue (the hour and weather kept); programs at load = after the toll. Amberfield goes on with EV+`harvest-toll` (no live Mawkin, level 10, Fallow not replayed) |
| `evermere.rimeholt.json` | EV+`rest` | the arrival filmed at real speed and measured at reading pace (the gate and its fires in the opening shot, its music from the fade-in); the preset's level (10); every pack reachable; the lens streaks at the causeway and the gate (≤ ¼ of the look's default threshold's); the braziers dark at load, relit by their `use` events beside play, their warmth in `world.warmth`; the barracks scene, the Long Stair's swarm, the last waystone's scene, each measured; the climb's XP (from level 8 it reaches 10); the great doors → the Bell Court; programs at load = after |
| `evermere.finale.json` | EV+`court` | the King's intro (filmed, measured, the card beside him, no fire on a face, the music on after it); the braziers put out and relit by flag; the fight's theme; the third phase's scene (the Hush Bell in frame as it cracks); the kill → the crown and the great thaw (the crown and Tin's fall clear of the party, Osmund on his marks, the written silence until the song, the dawn, the card after the thaw) → white → Evermere in spring → the court kept at dawn → Rimeholt in spring (morning, no foe) |
| `frozen_year.smoke.json` | `--page=game.html --query= --wait=0 --fps=0 --strict` | the foundation's smoke level of the world names ([`frozen_year.js`](../../sandbox/frozen_year.js); slot `zz-frozen-year-smoke`, removed at the end): every new type and kind built — 6 belfries, 3 ships, 10 monuments, 6 smithy pieces, 5 season trees, 2 rocks, an ice crag, an icicled house, a fall —, `world.bells` (the six belfries, the chime, the bell blank) and `world.warmth` (two warm braziers), frozen at load (`snowHold` 0.85, `frost` weather, 7.5 h), `game.season` made; a story run (`toll`, `set`, `thaw belfry_town 2`, `wait thaw`) releases it: thawed and clear, the state's hour 9 and soundtrack, the warm brazier gone with its group; programs at load = after |

**The frozen year** (the thaw package; helpers [`sandbox/thaw.js`](../../sandbox/thaw.js),
`window.TH`; the case pages: `sandbox/thaw.html?case=valley|small`, [§8.1](#81-sandbox-pages))

| Suite | Run with | Checks |
| --- | --- | --- |
| `thaw.valley.json` | `--page=sandbox/thaw.html --query=case=valley --wait=0 --fps=0 --strict` (also `case=small`) | frozen at load (`snowHold` 1, `frostAmount` 1, `frost` weather, 7.5 h, the walkable ice laid, the falls frozen and silent); lit snow ≤ 1.5 at its 95th percentile (`TH.snow95()`); the toll and the front (*shots* 0.9–10 s after it), the story groups staged as it passes; the village, the falls and the crane thawed; the snow a state keeps once thawed (`states[].cover`); programs at load = after the arrival and the tour. On 2026-10-22: 62 = 62 programs, the front over in 12.6 s of game time, the lit snow's p95 0.474 (the lamps 3.6) |
| `thaw.melt.json` | same (`case=valley`) | a chime's local thaw (`toll chime 0.6`, `set fx-chime`): the patch grows and leaves the level frozen; a release without a front melts the level as a whole in ≈ 8 s (*shots* 0.7–10 s); programs |
| `thaw.timing.json` | same, **alone on the GPU** | no frame gap over 50 ms from the toll to the front's end (`TH.meter`), the weather's and the thaw's CPU per frame; programs at load = after. The one run alone (2026-10-22): the longest gap 20.7 ms, 0 of 897 frames over 50 ms |
| `thaw.hostile.json` | `--page=sandbox/thaw.html --query=case=small --wait=0 --fps=0 --strict` | fronts from points off the level (a hostile `frost.at`, a `thaw` line far outside) start at its edge within a frame (EV-15); programs |
| `thaw.campaign.json` | EV+`waking` | the Blossomwood frozen at 7.5; its toll scene (*shots* 1.2–11 s), `bell-waking`, the hour gliding to 9; Continue and a travel to Evermere (still frozen) and back build it thawed with the state's hour; last a skipped toll: thawed on its first frame (`frostAmount` 0, the weather), no melt after it (EV-20) |
| `thaw.stage.json` | EV+`waking-stag` | each story group of the Blossomwood that `bell-waking` brings or takes (keyed by its 8-u cell on a frozen level, review decision D1) switches as the front reaches it — not well before, not well after; programs |
| `thaw.tour.json` | EV+`tides` (it `goto`s EV+`harvest` and EV+`rest`) | lit snow ≤ 1.5 in Saltcombe (10.5) and Amberfield (16.6); a mill's patch; Rimeholt frozen (*shots*) |
| `thaw.editor.json` | `--page=editor.html --query=new --fps=0 --strict` (it saves the small valley to `zz-thaw-editor`, opens it and deletes it) | the editor's 3D view of a frozen level with the atmosphere on: the thaw kit loaded, the frost's snow cover 1, the water iced, the frost uniform on, the thaw field frozen (`active`, `frozen`, `melt` 0, `at` 0), every house's icicles shown and the windmill's sails still (KNOWN_ISSUES EVM-25); with it off, no snow and no ice, the field inactive (`at` 1), the icicles gone and the sails turning |

**Seasons** (the seasons package; in detail, with every command:
[SEASONS_LOOK.md §9.1](../design/SEASONS_LOOK.md#91-checks); helpers
[`sandbox/seasons.js`](../../sandbox/seasons.js))

| Suite | Run with | Checks |
| --- | --- | --- |
| `seasons.spring.json`, `.summer`, `.autumn`, `.winter`, `.winterday` | `--page=game.html --query= --wait=0 --fps=0` | each season's 48 × 40 plot at its level's hour under the cinematic look: programs at load = after its views and an hour's sweep, draw calls, GPU timings, the snow's HDR (`hdrStats`); the autumn one also hostile crop fields (`hostileCrops`) |
| `seasons.aurora.json` | same | the aurora: the sky band, its light on the snow, easing out |
| `seasons.frozen.json` | same | spring, summer and autumn under the frost |
| `seasons.editor.json` | `--page=editor.html --query=new --wait=2500 --fps=0` | the editor's preview of a season plot (slot `zz-seasons-editor`) |
| `seasons.campaign.json` | EV+`waking` `--width=1280 --height=720` | the Blossomwood frozen, tolled and thawed (the minimap's palette too: `mapTint`), the hub's close-ups (*shots*) |
| `seasons.hub.json` | same (it travels to Evermere) | the hub's blue hour at the play camera (*shots*, the HDR read back) |
| `seasons.bluehour.json` | same, `--strict` (also `--width=1920 --height=1080`) | *report only*: the hub's warm and cold pixels at six views (the square, its west side, the quay, the lake, the mill, the graves), the whole frame and near the lamps (`sandbox/seasons_bluehour.js` `warmStats`; EVM-04's measure) |
| `seasons.streaks.json` | EV+`rest` `--width=1280 --height=720 --strict` | a level state's lens streaks (EVM-24): Rimeholt's epilogue morning 0.25 → 0.6 live and back, and at an arrival (the combat look's baseline too); then Emberfall and Sunhallow unchanged |

**The architecture** (helpers [`sandbox/props_ev.js`](../../sandbox/props_ev.js): `propsEvLevel({ hour })`,
a 72 × 60 level frozen for good with every kind and option of the four new types, icicles, the ice
stone and drifts, played from slot `props-ev`; `install()` → `window.EVP`)

| Suite | Run with | Checks |
| --- | --- | --- |
| `props_ev.gallery.json` | `--page=game.html --query= --wait=0 --fps=0` (`--query=evhour=<h>`: 7.5, 12 — the default —, 16.6, 22.5) | the gallery's views frozen and thawed (`EVP.thaw(on)` sets the field by hand), each bell rung (*shots*); eight bells (six belfries, the chime, the bell blank), one warm brazier; no program after the rings, the thaw and the frost back (62 programs, draw calls 70–132 on 2026-10-28) |
| `props_ev.gpu.json` | same, **alone on the GPU** | *report only*: GPU stage minima and draw calls of six views at 22.5 h |
| `props_ev.kits.json` | any game page (`--query= --wait=0 --fps=0`: it `goto`s EV+`rest`, then EV+`court`) | Rimeholt and the Bell Court fetch no set-piece kit (their ice crags are the season kit's); their bells, warmth and merged flames (*shots*) |
| `props_ev.scene.json` | `--page=game.html --wait=0 --fps=0` on a shipped level (`--query=autostart=1`, `"--query=level=starfall-vale&autostart=1"`) | *report only*: the scene's meshes, vertices and a hash of their positions — compare with a run on the commit before (existing houses, crags, rocks and windmills unchanged) |
| `props_ev.textures.json` | `--page=sandbox/props_ev.html --query= --fps=0` | the 17 textures painted, tiled (*shots*) |

**The combat core** (helpers [`sandbox/combat_ev.js`](../../sandbox/combat_ev.js); in detail:
[COMBAT.md §30](../contracts/COMBAT.md#30-the-bells-of-evermere) E11, E13)

| Suite | Run with | Checks |
| --- | --- | --- |
| `combat.ev.pack.json` | `--page=game.html --query= --wait=0 --fps=0 --strict` (it navigates itself) | Cinderwatch Pass and the Vanquish fixture register no pack and fetch none of the pack's or the bellwarden's modules (`notHere`, a resource log); on an 80 × 64 fixture (slot `combat-ev`: a pack of each foe, the four bosses in their arenas, the Mawkin and Old Gullet brought by flags): the pack registered once, every kind with its def, brain and sheet, spawned, the adds pooled; the bellwarden's kit (Peal / Toll / Carillon at 3 / 5 / 8, MP 1.0/s, her own moves and look); a few stepped seconds of every pack and boss, each boss killed; no program since the warm-up; every sound, track and layer name accepted without a warning; the FX atlas: a later generation's test frames (4) leave every packed frame where it was (run last) |
| `combat.ev.core.json` | same | the core's part on the fixture's core variant (slot `combat-ev-core`: the Hush Bell, a warm and a cold brazier, a `cleared` event and `unless: crown-broken` on Rimehart's group): the ice gate, the adds lists, marks (two consumed at 0.5: 19 → 37 damage on 2026-10-28), submerged, the pulse and its safe discs, a pulse and a release in a scene, Rimehart released; since the fix round `engagedPending`, `restoreReleased`, `release`; programs at load = after |
| `combat.ev.core.look.json` | EV+`rest` `--strict` | *shots*: the marker styles on Rimeholt's snow at night, the King's arena closed by the ice gate in the Bell Court; programs as at load |
| `combat.ev.continue.json` | EV+`waking` `--strict` | Rimehart released — the gate open (`bw-gate-open`) and the party put in his arena (his home + 4 z) before the kill, as in play, so the scene's walks find their way (since 2026-10-28) —, a save inside the `bw-stag-down` scene, Continue: the scene replays on his body at opacity 1 (EV-52) |
| `combat.ev.editor.json` | `--page=editor.html --query=open=emberfall --fps=0 --strict` | the editor's pack API (`EDITOR_PACK_API`): the pack loaded twice harmlessly, the eight kinds' sheets and defs, no FX frame registered, `loadedEnemyPacks()` = `['evermere']` |

**The hero** — Linnet's kit `bellwarden` and the cast's art (helpers
[`sandbox/bellwarden.js`](../../sandbox/bellwarden.js): on the combat fixture, `bellwarden()` sets the
game's `playerKit` and `playerLook` and swaps the fixture in again)

| Suite | Run with | Checks |
| --- | --- | --- |
| `bellwarden.json` | `--page=game.html --query= --wait=0 --fps=0 --strict` | `tests.kit` (the slots, the HUD, the unlocks at 3 / 5 / 8, her eight FX frames in the atlas), `combo` (the hammer's three blows and their marks), `peal`, `toll` (planted, tolling, struck, its warmth), `carillon` (the drops, the chord, the stun, the boss's 300-poise blow), `determinism`, `programs` (programs, pools and draw calls per skill: 90 = 90 on the hero's run, 2026-10-28), `settle`; each skill at its peak (*shots*) |
| `bellwarden.look.json` | same | the skills on snow under the cinematic look at 7.5 and 22.5 h (frost weather); the GPU minima of two peaks |
| `bellwarden.frost.json` | same | the skills on a frozen level (`saveFrostFixture`, slot `bell-frost`: the fixture under the hub's frost, snow falling) at 7.5 and 22.5 h, cinematic (*shots*) |
| `bellwarden.dps.json` | same | *report only*: her DPS against the swordmaster's on a pack over 30 s at levels 3 / 5 / 8 / 10 (within ± 15 % at 5 / 8 / 10, 0.91× at 3 on the hero's run) |
| `bellwarden.art.json` | same | *shots*: the cast's art up close (`castSheets`: Linnet's hammer, the Hushed King's crown, Corin's fur-rimmed hood, Wenna's door-shield, Tin's greathelm) |
| `bellwarden.ui.json` | same (also `--lang=ja` / `zh`, the three sizes) | the skill bar in its states (*shots*) |
| `bellwarden.cast.json` | `--page=game.html --query=autostart=1 --fps=0 --strict` (Emberfall) | the cast's sprite parts live in `CharacterKit.js` (review EV-24·c): Emberfall fetches no `CharacterKit`, a crown asked for before the kit loads throws, `usesCharacterKit` tells which specs need it; the 96 sheets drawn with the parts (the cast, Linnet as the player, the campaign's villagers whose specs use them, the companions as members) against [`sandbox/bellwarden.cast.hashes.json`](../../sandbox/bellwarden.cast.hashes.json), taken before the parts moved |
| `bellwarden.none.json` | `--page=game.html "--query=level=cinderwatch-pass&autostart=1" --wait=3000 --fps=0 --strict` (also `--query=autostart=1`: Emberfall; inline, so also `--dist`) | no bellwarden where the player's kit is another: `combat.system.bell` and `kitModule` null, no `pc.bell` / `bellLook`, none of her frames in the atlas, no `fx:spectralBells` mesh, none of `BellwardenFx`, `SpectralBells`, `CharacterKit` or her kit module fetched; the VFX lights `{ count: 4, held: 0, lit: 0 }`, the point lights the lamps + 4; checked at once and after 60 more frames; **fails** at ≥ 250 resource-timing entries (run it with `--dist` then) |

**The foes** — the Hushguard, the Frost Wolf, the Rime Crow, the Hush Cantor (helpers
[`sandbox/foes_ev.js`](../../sandbox/foes_ev.js): a fixture on snow, slot `foes-ev`, stepped by hand;
[`sandbox/foes_ev_field.js`](../../sandbox/foes_ev_field.js): the regions' real packs)

| Suite | Run with | Checks |
| --- | --- | --- |
| `foes_ev.art.json` | `--page=sandbox/index.html --query= --wait=300 --fps=0 --strict` | `checkArt()`: every pose a brain shows on its sheet, no art at the clip margin, every sheet ≤ 4096 px, glow texels, the Hushguard's core glowing only in its core columns; the sheets and FX frames zoomed (*shots*) |
| `foes_ev.fight.json` | `--page=sandbox/index.html --query= --wait=0 --fps=0 --strict` (it saves the fixture at 7.5 h and `goto`s the game) | every move forced (`e.ai.force`) at its wind-up and its strike (*shots*); the Hushguard's break → core → seal cycle (armour × 0.35, the open core × 1.6 for 3 s), the cantor's re-seal and ward, the howl pressing the pack in, the head turning to Linnet, the deaths; Tin beside his kin; programs at load = after |
| `foes_ev.night.json` | same (22.5 h, aurora 0.8) | the same at night: three value steps on every body against the snow (`nightValues`, review EV-46), the moves and the brawl (*shots*) |
| `foes_ev.probe.json` | same | *report only*: fixed-step pack probes for the parties the regions offer |
| `foes_ev.field.bw.json`, `.sc`, `.af`, `.rh` | EV+`waking-chimes` · EV+`tides-gullet` · EV+`harvest` · EV+`rest` | *report only* (EV-23): each region's real packs fought by a fixed-step bot that plays like the review's real-key player — careful and careless, three seeds each — the seconds, the worst % HP lost, draughts, swings, the companions' share; the Blossomwood's also `fieldCut` (the roots' wolves cut off on a ledge and across the stream: none stands stuck) |

**The guardians, Old Gullet, the King** — the four bosses and the Hush Bell's toll (helpers
[`sandbox/guardians.js`](../../sandbox/guardians.js), [`sandbox/gullet.js`](../../sandbox/gullet.js),
[`sandbox/king.js`](../../sandbox/king.js) `window.KING`: in-page fixtures — slots `guardians`,
`zz-gullet-bay`, `king-court`, `king-rime` — stepped by hand). The fixtures' suites run with
`--page=game.html --query= --wait=0 --fps=0 --strict` (each saves its fixture and navigates itself)
unless the row says otherwise; the targets they probe against are the contract's
[§10](../contracts/EVERMERE_CAMPAIGN.md#10-numeric-targets) (flawless / careless: Rimehart 60 / 90 s,
Old Gullet 80 / 120, the Mawkin 90 / 140, the King 120 / 180).

| Suite | Run with | Checks |
| --- | --- | --- |
| `guardians.sheet.json` | `--page=sandbox/guardians.html --query=kind=rimehart --wait=800 --fps=0 --strict` (it `goto`s `kind=mawkin`) | `sheetCheck()` for each: within 4096 px, every cell painted, the right strip the left mirrored, glow texels where the kind has them, the paint time (*shots*) |
| `guardians.rimehart.json` | fixture | the intro, phase 1's moves forced and dodged, the charge into a trunk (stunned 150 f, × 1.5), the transition, phase 2's moves (the leap, the bellow's patches — one hit a tick on an overlap, EV-50 — the double charge), the release in its shell and the thaw in a story scene (its walk north set off 4 u south of a trunk: round it, never through its collider — EVM-29); programs |
| `guardians.mawkin.json` | fixture | the intro with its crows, the moves (the swap's submerged frames, the push east), phase 2 with its crows and the North Wind, phase 3's Reaping and full reap, the heap and the thaw; programs |
| `guardians.probe.json` | fixture | *report only*: each guardian against the party it faces (Rimehart: Lv 5 with Corin; the Mawkin: Lv 8 with Corin and Wenna), flawless (god mode) and careless (no roll), seeds 1–3, and the Mawkin once more at Lv 9 (seed 4), as ranges (`bossProbe`, resumable: it runs in slices; `probeSummary`); the Mawkin at Lv 8 on 2026-10-28: flawless 86.1–93.9 s, careless 103.1–114.4 s |
| `guardians.look.json` | EV+`waking` (it `goto`s EV+`harvest`) | each guardian woken by the flags play sets (Rimehart: `bw-gate-open`, `bw-stag-wakes`, 120 frames; the Mawkin: `af-arrived`, `af-fallow-met`, `af-mill-1` – `3`, `af-mawkin-rises`, 170 frames), what they start skipped with its choices answered (`story.auto(true)`); every shot asserts its guardian there, present, its sprite shown at opacity ≥ 0.5 and inside the view (`guardians.js` `inShot`, since 2026-10-28) and in focus — the depth of field's blur at its body ≤ 2 px (`dofAt`; the tilt-shift's reported, not checked) —, with `onLevel`'s frames all drawn and each `pose` taken once the focus has settled (`settleFocus`: the autofocus eases on drawn frames only, [§5.7](#57-timing-pitfalls)); the Mawkin's shots show no companions ([KNOWN_ISSUES TOOL-36](../ai/KNOWN_ISSUES.md#tooling-and-harness)); *shots*: both guardians in their levels' light and the campaign's look — the intro, the phases, Rimehart's shell and last look, the Mawkin's heap |
| `gullet.fight.json` | fixture (the bay, slot `zz-gullet-bay`) | the intro (cracks, up, guarded, back under, the arena closed); the slam and its arm (a pooled arm rises with no alert mark and no `enemyAlert`, EVM-29); the burst's holes and their 8 s; a hole's tick and push (and a foe pushed and chilled); swings at the submerged head find nothing; the surfacing window; phase 2's lasting holes, arms, sweep and ink; phase 3's barrage and shorter window; the release (sunk, the holes thawing out); programs |
| `gullet.levelup.json` | fixture | a level-up the release grants is announced after the scene (a boss with `results: false` shows no results card) |
| `gullet.probe.json`, `gullet.probe.careless.json` | fixture (≈ 6–10 min each) | *report only*: Old Gullet against Linnet at Lv 7 with Corin and Wenna — flawless, seeds 1–3 (`gullet.probe`); careful and careless, seeds 1–2 (`.careless`) — resumable (`probe`, `probeMore`); each companion's damage to the head (`allyDmg`) |
| `gullet.trace.json` | fixture | *report only*: `probe({ trace: true })`, seed 1 flawless — what the companions do while the head is up and while it is under (their AI's mode, action and target, how far from the head, in a hole, in reach, stepping aside; shares in %), the probe behind EVM-06 |
| `gullet.look.json` | fixture | *shots*: the holes, the head and its arms on the ice at 10.5 h, cinematic |
| `gullet.arena.json` | EV+`tides-gullet` | on the real arena (EV-22): its telegraphs' contrast on the ice in the `enemy`, `frost` and warm styles (`contrast`, *shots*); three careless and three flawless fights (`arena`), exact replays since 2026-10-28 — `arena()` seeds, then runs the combat's whole `reset` (every foe home and asleep, the player's kit and the companions fresh, no projectile, marker, pickup or engagement, the counters at zero) and marks the groups a journey fights before the basin's event can fire fallen (`BASIN.cleared`: `sc_guards_mole`, `sc_swarm`; `markFoesFallen`, no drop or XP), so the fight is Old Gullet's alone; `basin()` settles the arrival, the party is placed alike; a result's `atStart` holds the fight's start state ([KNOWN_ISSUES TOOL-32, COMBAT-31](../ai/KNOWN_ISSUES.md#resolved-2026-10-28)) —; `verdict()`: the careless bot wins ≥ 2 of 3 seeds within 120 s, the flawless mean 72–88 s (the 80 s target ± 10 %) with every fight 55–110 s, and every fight starts from one place (`atStart.sceneEnd` alike; the verdict returns it); no banner over the probes. Every run with `be33dd8`'s suite gave the same numbers (six on 2026-10-28, one of them on `e0715cb`'s region; again on 2026-10-29): careless 3 / 3 at 93.0 / 81.5 / 87.9 s, flawless 74.2 / 74.1 / 82.6 s (mean 77.0), start (59.8945, 47.5977) after 782 frames; flawless seeds 1–10 74.1–89.7 s (mean 79.4, sd 4.7), careless seeds 4–6 won at 81.4 / 72.0 / 83.3 s. Before, the preset's skirmish reached the fights: single fights moved by up to 14 s between page loads and a run's flawless mean by 71.7–79.7 s |
| `gullet.html` | `--page=sandbox/gullet.html "--query=view=sheets" --wait=500 --fps=0 --strict` (no script) | *shots*: the head's and the arms' sheets (also `view=head`, `arm`, `fx`) |
| `king.fight.json` | fixture (the court, slot `king-court`) | every move forced: a wind-up ≥ 18 f with its marker, a hit on a player standing in it, none on one who steps out; the leap landing on the player; the kneel after his Carillon (4 s, every hit critical) |
| `king.toll.json` | fixture (the court, then `king-rime`) | the Hush Bell's toll: harmless out of a fight; in phase 2 a flat hit and a knock-down outside warmth, none at a lit brazier, a brazier's flag set after each landing, a reset relighting all six; in phase 3 every brazier out and only `sys.addWarmth`'s disc safe; no toll under a story scene; the phase changes (the adds, `bc-crown-phase` and its scene); on Rimeholt's shape a hit outside warmth, none at a lit brazier, no brazier put out |
| `king.release.json` | fixture | the release: the King visible at full opacity, the fight over, the toll silent, `crown-broken` taking the group away |
| `king.review.json` | fixture (the court, then `king-rime`) | the review's fixes: a planted black bell silent with the crown (no `tollBell` in the 6 s after `crownShatter`, EV-19), braziers a save caught dark burning again at the next fight's start (EV-43), a scene not dropping the court's pending douse (EV-54); the Hush Bell silent on Rimeholt once `crown-broken` holds (EV-59) |
| `king.probe.json`, `king.probe.careless.json` | fixture | *report only*: the party of four at Lv 10 on the real kit, three seeds — flawless (god mode) and careless (no dodge): flawless 102.2 / 106.3 / 108.8 s (mean 105.8) on 2026-10-28, careless 116–146 s on 2026-10-22 |
| `king.xp.json` | `--page=game.html "--query=campaign=bells-of-evermere&new=1" --wait=0 --fps=0 --strict --width=1280 --height=720` (no fixture; ≈ the journey's time) | the XP the real path gives on the way to the King (EVM-03): `evermere.journey.json`'s journey with the fights the path makes the player fight — Rimehart (the chimes' gate opened by its flag), Old Gullet, Amberfield's three mills and their ambushes, the Mawkin; Lv ≥ 5 before Rimehart, ≥ 8 on reaching Amberfield, 10 at the King; the curve in its last step (2026-10-28: Lv 5 262 / 394 before Rimehart, 8 39 / 836 on reaching Amberfield, 9 909 / 1009 after the Mawkin, 10 in Rimeholt) |
| `king.look.json` | fixture | *shots*: the gate, the Hush Bell, the Black Peal and bell, the toll rolling, the Black Carillon, the kneel, the crown shattering, the kneel uncrowned (03 and 05 often show fewer world labels since 2026-10-28, [§5.7](#57-timing-pitfalls)) |
| `king.html` | `--page=sandbox/king.html "--query=view=poses&bg=snow,ice&zoom=3" --fps=0` (or `view=fx`; no script) | *shots*: the King's sheet, or the FX frames tinted as the game draws them |

**Audio** (the composer; in detail: [audio.md §7](../architecture/modules/audio.md#7-testing-and-offline-rendering))

| Suite | Run with | Checks |
| --- | --- | --- |
| `ev_audio.json` | `--page=sandbox/ev_audio.html --query= --fps=0 --wait=500 --strict` (≈ 2 min on 2026-10-28, **alone on the GPU**) | every check of `__eva.results.checks` — each failure a console error: the nine tracks primed (≤ 16 MiB a track, a level's set ≤ 32 MiB, the longest render block < 8 ms); every section over one loop (± 3 LU of the song, true peak ≤ −1 dBTP, the dark / bright limits, the lead's clarity, voices and nodes, no note missed, each fight through a 200 Hz highpass at least its region's exploring section − 1 LU); the stop probe; the bells' tails; the flow (frozen ↔ season at the next bar, a section in a name), CombatMusic, the director; the race (`musicStopped`); the 36 sounds (the fork D5 ± 3 cents, the motif's notes ± 10 cents); the layers; none of Vanquish's audio fetched. `--query=only=cost` the timing gates alone (alone on the machine; the longest `_scheduleMusic` call measured 3.2–4.6 ms against its 3 ms gate under load, never on a quiet machine); `only=music`, `sfx`, `amb` one part; any other value (`only=flow`) none of them, only what every run does (the sections asked for before the pack, the race, the flow, CombatMusic, the director) |
| `ev_lazy.json` | `--page=game.html --query=autostart=1 --fps=0 --wait=0 --strict` (it `goto`s the others; ≈ 2 min) | nothing of Evermere's audio fetched on Emberfall, *The Ferryman's Lantern*, Cinderwatch Pass and Vanquish; on the Blossomwood (EV+`waking`) nothing of Vanquish's scores or recipes, its tracks primed and played, the region's track in its `frozen` section with the howl and the ice's bed up and no birds — after the toll its season's section, the birds back, every note in time (`ev_audio.js` `evLazyCheck`, `evGameCheck`) |

Nobody has listened to the campaign's audio: every judgement above is a number.

**Outside the browser:** `node tools/make-bells-of-evermere.mjs --check` (the generator's own strict
level checks, `coverage()`, `checkCampaign`, then the 19 files byte for byte),
`npm run level:check -- --campaign=bells-of-evermere` (0 errors; 10 warnings on 2026-10-28, the
regions' gating, as the generator's), `npm run ev:test`
(385 checks) and `node tools/check-chunks.mjs` (the Evermere audio chunk dynamic-only and alone, the
shared score kit, game.html's static JavaScript) — [§8.3](#83-checks-outside-the-browser).

**What must not change** (the contract's
[§12](../contracts/EVERMERE_CAMPAIGN.md#12-verification-each-package-owes-in-its-report); every
package ran it, each command is in this section): every generator's `--check` (the seven before and
Evermere's); the Emberfall fingerprint and its 57 programs ([§11.1](#111-world-fingerprint),
TASK_PLAYBOOKS §16); `combat.peaceful.json`; the bot's digest `978c16d7` (`combat.play.fast.json`);
`party.combat.json` `f63d48d7`; `party.vq.fight.json` `c690fe24`; `sprite_art.combat.json` (86
hashes); `party.vq.sheets.json` (218 hashes); `combat.programs.json` alone (Cinderwatch 63);
Vanquish's suites — `vanquish.{opening,siege,boss,festival,journey}.json`, `story.cine*.json`,
`combat.vq.json`, the looks' `.none` suites, `vq_vfx.stack.json` ([§8.2.1](#821-vanquish-the-evil-dragon));
`fix_siege.determinism.json` against a run on master; `npm run vq:test` and `vq_lazy.json`;
`npm run story:test`, `level:test`, `keys:test`, `i18n:test`, `api:test`; `npm run i18n:keys` and
`npm run i18n:check -- --strict --complete`; `npm run build`; `npm run docs:check`. The review's
decision D4 (a boss whose intro fired counts toward the fight only within 16 u of the player,
COMBAT.md §30 E13) changes one thing in Vanquish: while Vorthrax's arena waits, the sky dragon's
volleys harm the party only near him. Separately, on 2026-10-22 on a shared GPU,
`dragon.lair.json`'s dive at the throne failed on master both before and after D4, and
`vanquish.boss.json` failed only its music render-block timing. Re-run both alone.

#### 8.2.3 The sky city — Aurelis

The sky city's proof of concept (2026-10-28; the build contract
[SKY_CITY.md](../contracts/SKY_CITY.md), the level [aurelis.md](../design/levels/aurelis.md)) was
built without a review or a test round: its builders proved their parts with
throwaway scripts that were not kept (the rig's bit-identity against the commit before, the vistas'
unit test, the viaduct against `buildBridge`, the undersides' watertight and determinism tests —
[KNOWN_ISSUES SKY-13](../ai/KNOWN_ISSUES.md#the-sky-city--aurelis)). Its look pass (2026-10-29:
the sky level's post look, the title camera's own framing, the opened vistas;
[SKY_CITY.md §12](../contracts/SKY_CITY.md#12-the-look-pass))
was checked the same way by two QA rounds against `5e559b2` run in the same sitting: their probes
lived in the gitignored `.check/` and are described below as *recommended checks*, not kept. So was
its materials-and-light pass (2026-10-29: the sky sheen, the floor reflections, the sky city's own
plants, a bounce-dominant daylight; [SKY_CITY.md §13](../contracts/SKY_CITY.md#13-the-materials-and-light-pass)):
QA rounds against `0654786`, the first round's tree and, for its third round (on `fff2eb6`), round
2's commit, their probes not kept either (below). Its gilding pass (2026-11-04 – 05: the gold doubled in
bold trims, the polished gold, the marble's crease and warm bounce;
[SKY_CITY.md §14](../contracts/SKY_CITY.md#14-the-gilding-pass))
kept one of its checks, `sky_gold.json`, the gold's shares and widths against the painting's measured
the same way; its deterministic walks and GPU runners were not kept (below). The
repository has the suites and pages below and the generator's checks
([§8.3](#83-checks-outside-the-browser)).

- **Query.** **AU** stands for `--page=game.html "--query=level=aurelis&autostart=1"`; the level is
  in `public/levels/` (the launcher lists it; it is not on the title's level row).
- **Root imports.** `vista.json` imports `GlobalUniforms.js` by a root path: run it without
  `--base` ([KNOWN_ISSUES TOOL-22](../ai/KNOWN_ISSUES.md#tooling-and-harness)).
- **Nothing written to `public/`.** `sky_world.html` keeps its level in the browser slot `skytest`.
- **Hooks.** `__game.game.vistas` (`info()`: each vista's weight and target, `held`, `weight`;
  `snap()`; null on a level without `vista` markers), the rig's `distanceScale`, `yawOffset`,
  `viewDistance` and `viewYaw`, `__game.state().camera.view` / `.yawOffset`, `__game.world.stats.sky`
  (`{ undersideMeshes, sceneMeshes }`), `__game.world.undersides` / `.skyScene`; the sky look's live
  values: `__game.weather.vistaWeight`, `.levelExposure`, `.levelGrade` and, since the
  materials-and-light pass's third round, `.levelFill` and `.levelRain` and, since the gilding pass,
  `.levelShade` and `.levelLift` (null off a sky level and under `?look=cinematic`),
  `__game.postfx.settings.grade.highlightsWarm` (1 on a sky level's diorama look, 0 elsewhere) and
  `.highlightsLift` (the gilding pass: the lift by the view on a sky level, 1 elsewhere), `__game.lighting.sky.horizonExponent` / `.cloudBand`,
  `__game.engine.renderer.toneMapping` (7, Neutral, on a sky level; 4, ACES, elsewhere); since the
  materials-and-light pass `__game.game.reflections` (null until a sky level; `.settings`, live —
  `debug` 1 the reflections alone, 2 false colour, 3 the mask, 4 the far floor and the steep boost's
  weight; `farTexel`, `steepWidth`, `along`, `across` since the third round; since the gilding pass
  `crease`, `upFacing` and `bounce`, `debug` 5 the crease and 6 the bounce's key, `setCity(box)` and
  the measurement hook `strip({ crease, bounce })`, which recompiles the composite without a term),
  `__game.postfx.sceneStage` (the stage on a sky level, null elsewhere), its GPU timer `reflect` (`postfx.enableTimings(true)`,
  `timingsMin.reflect`), `__game.lighting.haze` and `.shadowRadius.day` (null and 2.5 off a sky
  level), and the sheen's live numbers through `sheenOf(material)` (import
  `/src/engine/world/sky/Sheen.js`: a root path, so no `--base`; `SHEEN_MASK.value` is 0 outside the
  stage's scene pass).

| Suite / page | Run with | Checks |
| --- | --- | --- |
| `vista.json` | AU `--out=vista --wait=6000 --fps=0 --strict` (≈ 1–2 min) | the camera vistas on Aurelis (helpers in the script, `window.VI`): every `vista` marker read (`vistas.info().count`); at a spot outside every vista the camera is exactly the level's own framing (`distanceScale` 1, `yawOffset` 0, lift 0, the fov, `maxBlur`, `tiltCenter`, the fog start at the distance − 7); at a standable spot inside each of the eighteen the camera is the blend the data gives (pitch, view distance, lift, fov, yaw offset, blur, fog start), and for the first six a teleport snaps the weights to the data's; shots of the Grand Viaduct, the cathedral's front, the Court, a lookout and the western crystal islet; a walk north into the Grand Viaduct's vista with real key presses (W): no frame-to-frame jump (pitch ≤ 1°, view distance ≤ 0.5, lift ≤ 0.25, fov and yaw ≤ 0.6°, blur ≤ 0.3, fog start ≤ 0.5) and the vista's weight above 0.9 (it walks no span or landing: the held-key walk below does); a story framing inside a vista (`setFraming`, `resetFraming`) eases back to the vista's view (within 0.06 u) with its fov, lift and scale standing; photo mode holds the vistas still, leaving it eases back (no snap) and outside every vista returns exactly to the level's framing; then Emberfall: `game.vistas` null and the plain camera (scale 1, yaw offset 0, lift 0, fov 28, the fog start at its distance − 7, `viewDistance` = `distance`) |
| `sky_gold.json` | AU `--out=sky-gold --wait=0 --fps=0 --width=1600 --height=900 --strict` (≈ 2 min, 125 s; `sky_gold.js`, `window.SKYGOLD`; root-path imports: no `--base`) | Aurelis's gold since the gilding pass, measured as the painting was (one gold mask on the architecture of an exact ID pass, bands by px/u from an exact depth pass: [SKY_CITY.md §14.1](../contracts/SKY_CITY.md#141-why)), the governor pinned at render scale 1 and time frozen at 10 h: programs at load = after its own 22-view tour (`SKYGOLD.TOUR`: the standard tour's views and hours without its rain and clear-again stops), ≤ 300 draw calls a view (the golden-hour establishing framing ≤ 306), 16 point lights, the canvas's alpha 255 over 6 frames; then at the standard views of [SKY_CITY.md §14.5](../contracts/SKY_CITY.md#145-the-numbers) — V the Grand Viaduct's vista (64, 84), F the cathedral's front (64, 38), C the Court (64, 52), L the Court at eye level (from (64, 57)), S and E the south and south-west establishing views (from (64, 104)), P the plain spot (108, 56), G the Gardens' plain camera (18, 57) — the one mask's shares and widths against `TARGETS`, of two kinds (settled by the gilding's QA, 2026-11-05). **The painting's targets**, which the gilded city meets, fail when missed: the mid band's walls at V, S and E 17.05–25.57 % (the painting's 21.31 ± 20 %), the near band's at P 14.80–22.20 % (18.50 ± 20 %), the median gold line ≥ 2 px and one-pixel lines ≤ 25 % at V, ≥ 3 px and ≤ 25 % at L, the Gardens ≤ 28 %, and the in-range side of each trade-off (the cathedral at the painting's scale ≥ 6.38 %, the mid band's walls ≤ 25.57 %, L's near band ≥ 14.80 %). **The accepted trade-offs** ([SKY_CITY.md §14.6](../contracts/SKY_CITY.md#146-what-stays-open); `trade` in `TARGETS`) are rows of the check's JSON `reported` (`view`, `set`, `what`, `measured`, `painting`, `meetsPainting`, `bound`, `src`, `trade`) with no console error, and fail only past a regression bound round `ab9e2d7`'s own value (`SKYGOLD.G3`: the mean of 3 runs, their spread ≤ 0.03 points on a share, 0.05 on the one-pixel share, 0 px on a median) ± `SKYGOLD.TOL` (a share 1 point, an over-cap share 1.5, the one-pixel share 2 points, a median 0.5 px: each ≥ 30 × that spread): the cathedral at the painting's scale (`cathedral13`) F ≤ 14.00 % and C ≤ 15.14 % (G3 12.50 / 13.64), the mid band's walls (`midW`) F ≥ 13.96, C ≥ 14.36 and L ≥ 13.37 % (14.96 / 15.36 / 14.37), L's near band ≤ 26.38 % (24.88), the whole frame's median line F ≥ 2.33 and C ≥ 1.50 px (2.83 / 2.00) and its one-pixel share F ≤ 29.35 and C ≤ 32.98 % (27.35 / 30.98). On `ab9e2d7` it exits 0 with the 10 trade-offs reported; on `523da2d` (the two files copied into an export) it fails 16 assertions, 9 of them these bounds. A failed check is a console error and a page error. *Shots*: the eight views |
| `sky_textures.json` | `--page=sandbox/sky_textures.html --query= --out=sky_tex --fps=0 --strict` | *shots*: the 26 textures in four groups (`group=marble`, `islands`, `glow`, `plants`; a texture in no group is a console error, which fails `--strict` — it did when the plants' five arrived without a group), every material lit by day (10 h) and night (22.5 h) under the sky post and dome look, the sheen on the gold, marble and floors and its environment bound to the page's dome (`view=lit`; 25 programs since the materials-and-light pass, `shaderErrors` [], `paintMs` 84–86), the terrace scene by day and night (`view=scene`); `__skytex.info()` after each; passes `--strict` (0 console errors, the lit view's floors unclipped) |
| `sky_props.html` | `--page=sandbox/sky_props.html "--query=type=<type>&view=front" --fps=0 --wait=2000 --strict` (the grid: `--query= --wait=6000`) | *shots*: one prop or the grid of every type and kind built by the game's `World` over the void, under the sky post look with an opened view's exposure (as a vista shows it); the panel (and `SKY.stats()`) gives the items, draw calls, triangles and programs; `rebuild(params)` and `frame(id, view)` for a scripted tour |
| `sky_world.html` | `--page=sandbox/sky_world.html --query= --wait=9000 --strict` (it goes on to the game) | *shots*: the small sky level in the game — the spawn on the Arrival Terrace; tour it with `__game.teleport` at `SKY_WORLD_SPOTS` (import `/sandbox/sky_world.js`), `__game.setTime`, the vistas on its north viaduct and its lookout |
| `game_levels.html?case=everything` | `--page=sandbox/game_levels.html --query=case=everything --wait=8000` | every object type on a small level, the sky types among them (at compact sizes), a viaduct, a balustrade, a fall into the void and a vista: the game loads the sky kit for them; only the case's intended warnings |

**What must not change** (the contract's [§7](../contracts/SKY_CITY.md#7-invariants-the-build-must-keep-them);
the builders, the integration and the look pass's QA ran it): every generator's `--check` (the eight
before and Aurelis's); the round trip of every shipped level file (33, the campaigns' included), none
of which needs the sky kit; the Emberfall fingerprint (57 programs, 12 lights, 230–233 draw calls —
233 and 336 532 triangles on 2026-10-29, as at `5e559b2`; no sky kit fetched, `lowerClouds` 0.25,
`edgeAO` 0.24, `game.vistas` null — `vista.json`'s last step); Cinderwatch 63 programs, Starfall 59;
`game_levels.html?case=hostile` with its script; `npm run story:test` (the catalog's owners against
`OWNED`), `level:test`, `keys:test`; `npm run i18n:keys` (0 problems: 51 files, 1 888 texts —
Aurelis is not in the shipped tree; by name, `npm run i18n:keys -- public/levels/aurelis.json`: 138
texts, all keyed) and `npm run i18n:check -- --strict --complete`; `npm run typecheck`. Since the look
pass also: off a sky level the renderer's tone curve stays ACES and the grade the page's (a renderer
or post settings object that never showed a sky level is never touched; after one, every field comes
back exactly, into the same tint arrays — the QA's restore test), Weather's `levelGrade` and
`levelExposure` are null, the dome's `horizonExponent` is 0.5 and its `cloudBand` 0 — Sky.js at
those defaults rendered bit-identical to `5e559b2`'s shader (0 of 331 776 floats differ, 5 views
at four hours, on Emberfall) —, and the world geometry of Emberfall, Cinderwatch, Willowmere,
Brightwater, Starfall and Gildhaven hashed identical to `5e559b2`'s (every mesh's attributes, index,
visibility, shadow flags and render order).
Since the materials-and-light pass also: Emberfall and Cinderwatch fetch none of the sky chunks
(`SkyKitParts`, `Sheen`, `FloorReflections`: read the resource list), `__game.postfx.sceneStage` and
`game.reflections` stay null, `lighting.haze` null and `shadowRadius.day` 2.5, the TileMap's materials
carry no `luminati:sky-sheen` key; Emberfall's frozen frames (time fixed; villagers, critters,
particles and blobs hidden; 10 h twice, 17.2, 21.5, 6.5 h, the west side at 13 h, rain) against a
`git archive` export of the commit before, run in the same sitting with `--fonts=google` on both,
differ by at most 1–2 LSB (0 pixels over 2; one run's own noise ≤ 1 LSB); `sandbox/thaw.html?case=valley`
plants only the tree kinds a frozen level may use (a census: 32 trees of 13 kinds, the same FNV hash
as the commit before, 62 programs at load = after, no sky chunk). After its third round (whose grade
term and weather bases are engine-wide, gated): `postfx.settings.grade.highlightsWarm` 0 and
`weather.levelFill` / `levelRain` null off a sky level; Emberfall's fingerprint as round 2's and its
frozen frames against a `fff2eb6` export within 1 LSB (0 pixels over 2) at 10 h twice, 21.5, 6.5 h,
the west side and an instant rain — two noises shared by two runs of the same export left out
([KNOWN_ISSUES TOOL-31](../ai/KNOWN_ISSUES.md#tooling-and-harness)) —, its output stage 0.221 / 0.222
ms in both trees; Cinderwatch and the thaw valley as before.
After the gilding pass (its grade lift and branch, Weather's two bases and Game's `setCity` line, all
gated on a sky level; its QA against a `523da2d` export in the same sitting, the governor pinned at
scale 1): `postfx.settings.grade.highlightsLift` 1 and `weather.levelShade` / `levelLift` null off a
sky level and under `?look=cinematic`; in both trees Emberfall 57 programs, 231 draw calls and
336,592 triangles, Cinderwatch Pass 63 programs, 171 / 172 draw calls and 611,902 / 611,904
triangles (the villagers' wobble); the fingerprint script, with a first eval pinning the governor,
gave the export's stats on Emberfall, sample-hamlet, brightwater-crossing, starfall-vale and
Cinderwatch Pass in a first load, and their frozen frames' world geometry hashed alike, their frames
at 10 h identical or within each tree's own load noise; the thaw valley 62 = 62, no sky module
fetched but the static `SkyKit.js`; the editor 77 programs and no stage
([SKY_CITY.md §14.4](../contracts/SKY_CITY.md#144-the-invariants-it-kept)).
On Aurelis: programs at load = after a tour — 59 after the title, the glide, 22 vista spots and three
hours (17.3, 21.5, 6.5) on 2026-10-29 after the look pass, 63 under `?look=cinematic` (63 = 63 at
`5e559b2`); 66 = 66 after the materials-and-light pass (the standard tour and the title tour;
`?look=cinematic` 70 = 70: the sheen's 4 programs and the floor reflections' 3; the third round added
none); **68 = 68 after the gilding pass** (`?look=cinematic` 72 = 72: the warm bounce's key and
blur) —, 12 pooled lamps lit (of 18 descriptors) + the 4 parked VFX lights, every vista and the title
≤ 300 draw calls (the table below; KNOWN_ISSUES SKY-01), the canvas's alpha 255 on every path
(below).
`node tools/check-chunks.mjs` passes its game-chunk line and fails its static line since the sky
city (accepted for the proof of concept: KNOWN_ISSUES SKY-02).

**Draw calls on the look pass's final tree** (scene, shadow pass included; 1600 × 900, GTX 1060,
the dev server, 2026-10-29; at 10 h unless the row gives an hour):

| View | Draw calls | View | Draw calls |
| --- | --- | --- | --- |
| the title | 296 | the Cloister Terrace's lookout | 258 |
| the title's drift | 295 | the Dawn landing | 253 |
| settled at the spawn | 292 | the Lantern landing | 237 |
| the Arrival Terrace | 292 | the Aster Viaduct | 215 |
| the Pendant Lookout | 288 | the Athenaeum Viaduct | 202 |
| Captain Ewan's lookout | 284 | the Court of Radiance | 201 |
| the Morning Span | 281 | the South Lookout | 180 |
| the Grand Viaduct, south end | 278 | the cathedral's front | 172 |
| the Quay Span | 274 | the Morning Terrace's lookout | 137 |
| the Grand Viaduct, middle | 266 | the Observatory | 134 |
| the Arrival at dawn (6.5 h) | 293 | the Crystal Islets (west / east) | 81 / 85 |
| the Grand Viaduct at golden hour (17.3 h) | 277 | a plain spot, (20, 55) | 125 |
| the cathedral's front at night (21.5 h) | 176 | | |

At `5e559b2` the same spots measured: the Grand Viaduct 295, the front 192, the Court 185, the spawn
276, the Pendant 137 (its vista then looked down at the void).

**After the materials-and-light pass** (its second round's QA, 2026-10-29; the sheen adds no draw call, the
pools' mask one where the water is on screen): the south-west establishing view 297, the title 296
(its drift 295), the south establishing view 294, the Arrival at dawn 293, settled at the spawn and
the Arrival 292, the Pendant 288, Captain Ewan's 283, the Morning Span 280, a plain spot (40, 100)
279, the Grand Viaduct 278 at its south end, 272 in the QA's view and 266 at its middle, the west side
268, the Court 207, the front 174, the Gardens' plain camera 120, a plain spot (108, 56) 106; golden
hour 275–276 at the viaduct and 176 at the front, night 267 / 208 / 178 (viaduct / Court / front),
dusk 280, blue hour 273, dawn at the viaduct 272, rain 275 / 212 (viaduct / Court). Only the QA's
own golden-hour establishing framing, which is neither a vista nor the title, reads 304 (305 at
`0654786`). The third round's final QA read the same in every view (the title tour's 22 spots
81–293).

**After the gilding pass** (its final QA's tours against a `523da2d` export, 2026-11-05; the gold is
merged into the existing batches): −2 to +2 a view — the Court 205 (207; 206 at night, 210 in rain),
the front 175 (179 at night, 177 at golden hour), the plain spot (108, 56) 108, the west side 269, on
the title tour 0 to +1 (the front 174, the Aster Viaduct 216, the Athenaeum 203, the Lantern landing
239, the Quay Span 274, the Observatory 136, the eastern islet 87) —, the rest as before: the
south-west establishing view 297, the title 296 (its drift 295), every view of the title tour ≤ 296,
the QA's golden-hour establishing framing 304.

**Recommended checks** (the look pass's QA probes; write them as action scripts of your own — `key`
steps with `hold`, `eval` steps reading `__game` — run AU at 1600 × 900 with `--strict`, and compare
each with the same script on the commit before, run in the same sitting):

- **A held-key walk across every vista with a bridge.** From a spot inside each vista whose box or
  blend band holds a bridge or a bridge's mouth, hold one direction key with real key presses
  (`{ "key": "KeyD", "hold": 7000 }`) and read how far the player went; every walk keeps ≥ 95 % of
  the same walk's distance on the commit before. The look pass's 18 walks (the spans both ways, the
  four landings and their viaducts, the Grand Viaduct, the Court's way to it and its footbridges,
  the islets' spans; e.g. from (37, 98) D for 7 s ≥ 20.9 u east, from (24.5, 93) W for 5 s ≥ 15.2 u
  north) kept 99.7–100.6 % at 3.17–3.20 u/s at the second QA, drifting ≤ 1.1 u sideways under the
  ±6° yaws. `vista.json` walks only from the Arrival onto the viaduct, so it missed the first
  round's stalls at four bridge mouths ([KNOWN_ISSUES SKY-15](../ai/KNOWN_ISSUES.md#the-sky-city--aurelis)).
- **The hidden-player check.** For each vista, settle the camera at a spot inside and take its
  offset from the player; over every walkable point of the box, cast rays from that point plus the
  offset to the player's points 0.9 and 1.6 u up (three's `Raycaster` on the scene) and count the
  points where a mesh stands in between. At most 10 % of a box may hide the player; at the second
  QA the worst was 7.9 % (the Lantern landing), most others ≤ 4.8 %, mostly behind villagers — who
  wander, so the numbers move a few points between runs
  ([SKY-16](../ai/KNOWN_ISSUES.md#the-sky-city--aurelis)).
- **The glide.** A per-frame record of the title → play glide — the rig's pitch, `viewDistance` and
  `viewYaw`, the fov, `lift`, the depth of field's `maxBlur` and `tiltCenter`, the exposure —: every
  series moves one way only, with no jump between frames (at the second QA the pitch 8, the fov 52
  and the blur 1.95 stayed constant and the view distance went 60 → 44 in ≤ 0.17 u a frame: 0
  reversals in two runs).
- **The look at its spots.** Image statistics (mean luminance, p99, the share ≥ 235 and ≥ 245,
  saturation, corner-to-centre brightness) at the Grand Viaduct's vista from (64, 84) as played —
  on the final tree 195.5 / 252.1 / 18.7 % / 6.8 % / 0.199 / 0.77 against the painting's 184.5 /
  254.1 / 20.4 % / 11.5 % / 0.241 / 1.19 and `5e559b2`'s 172.1 / 237.3 / 2.6 % / 0.1 % / 0.216 /
  0.54 —, the plain camera at (108, 56) (mean 208, 1.8 % ≥ 245, saturation 0.16), the floors in
  the opened vistas at 10 h unclipped, and the same spots at golden hour, night and Midday (12.5 h:
  [SKY-21](../ai/KNOWN_ISSUES.md#the-sky-city--aurelis)).

**Recommended checks of the materials-and-light pass** (its QAs' probes; the same rules — scripts of
your own, AU at 1600 × 900, `--strict`, compared with the commit before in the same sitting). Two
traps first ([KNOWN_ISSUES TOOL-30](../ai/KNOWN_ISSUES.md#tooling-and-harness), [REN-14](../ai/KNOWN_ISSUES.md#resolved-2026-10-30)):
the GTX 1060 idles at 1.1–1.6 GHz under the harness's 60 fps load and every pass reads ≈ 1.8 × slower
than at its boost clock (≈ 1.92 GHz, held by an extra render a frame), so report the clock state and
compare ratios; and the resolution governor dropped most of a run to render scale 0.7 until its fix
of 2026-10-30, which blurs per-pixel looks — it now holds 1 on a quiet GPU, and another run sharing
the GPU, a CPU-bound page or a slower cadence makes the frames late without stepping it, but a
probe's own GPU load (an extra pass) or a CPU stall inside a timed stage can still move it
(KNOWN_ISSUES REN-17), so for those looks still set `__game.game.resolution.enabled = false` and
`__game.engine.renderScale = 1`.

- **The sheen's cost, by program stripping.** Never by uniforms (a uniform branch costs as much on
  ANGLE / D3D11). Recompile the patched materials without the code between `// sheen:begin` and
  `// sheen:end` (wrap their `onBeforeCompile`, `needsUpdate`), freeze the time, the governor off,
  scale 1, `postfx.enableTimings(true)`, and compare `timingsMin.scene` with and without it over 3–6
  alternated rounds per view (the Grand Viaduct, the Court, the plain spot (108, 56), the Court at eye
  level, the Arrival, the viaduct at night). After the third round: 0.30–0.38 ms at the boost clock
  (10–11 % of the scene pass; 0.27–0.34 after the second), 0.53–0.78 ms in a slow harness-clock
  state (budget ≈ 0.4, ceiling 0.6); the gold's programs 0.01–0.04, the stone's 0.25–0.34 (the
  marble's lit sheen in them). At the boost clock the scene timer settles in one of two states,
  ± 0.3–0.5 ms, whenever the programs change — the final QA resolved only the viaduct, the Court and
  the Court at eye level —: alternate many times with the timer reset per variant, or time several
  scene renders inside one timer, and report the medians of the per-pair differences
  ([KNOWN_ISSUES TOOL-30](../ai/KNOWN_ISSUES.md#tooling-and-harness)).
- **The stage's cost**: `timingsMin.reflect` on the same frozen frames — after the third round
  0.32–0.65 ms at the boost clock (the plain spot (108, 56) the dearest, 0.648; 0.32–0.55 after the
  second), 0.35–0.73 ms (REFLECT's) to 0.40–1.08 ms (the final QA's, at a median 1.25 GHz) at the
  harness's clock, which moves between runs — compare within one sitting (budget 0.8); at 1920 ×
  1080 0.53–1.21 (KNOWN_ISSUES SKY-36).
- **The canvas's alpha.** Wrap the engine's render step and read the whole drawing buffer with
  `gl.readPixels` right after real frames (4–6 a case: the context is `alpha: true`,
  `premultipliedAlpha: true`, `preserveDrawingBuffer: false`), and screenshot over a pure green page
  background: in play, with `postfx.settings.enabled = false` (the stage still set), the grade, DOF
  and bloom off (the output pass to the screen), the stage's debug views 1–4, the CoC view, photo
  mode (a real P), at night, at golden hour in rain, on the title and through its glide, under
  `?look=cinematic`, and in the editor's preview (`editor.html?open=aurelis`). Every alpha is 255
  and no pixel green.
- **The mask.** The stage's debug view 3 with the DOF and bloom off: the rune circles' rings and
  discs, the crystals' auras, the beam's foot and the obelisks' auras reflective (no black holes),
  only the metal texels at 0; nothing magenta in the air (round 2's orbs were:
  [SKY-24](../ai/KNOWN_ISSUES.md#resolved-2026-10-29)). The pools A/B: the same frozen frame with
  `poolStrength` 1 and 0 at render scale 1, pixels changed by more than 6 counted outside the water
  dilated 3 px — the water taken from the exact ID pass **and** the stage's own flag (scene alpha
  ≥ 9: the ID pass misses water seen between balusters) —: 0 pixels in eight views by day and night
  after the third round (max 1 LSB; 185–9,765 after the second), 783–27,171 water pixels changed.
  The scene-alpha census: a proxy stage that reads the scene target on a real frame before the
  stage's render — the pool flag (≥ 9) only on the water, additive glows under 3 (the statues' orbs
  2 ≤ a < 3), 3 … 9 only at the pools' MSAA-blended edges; the stage's targets free of NaN, Inf,
  negative values and values ≥ 64.
- **Motion.** Real key walks (the Court at eye level from (64, 62) W, the Grand Viaduct from (64, 94)
  W, the plain from (110, 56) A, the front façade, the Court at night; 3–6 s, 44 frames), each frame
  drawn three times — everything on; the sheen (identity uniforms) and the stage off; the stage off —
  and the one-frame luma spikes over 20 per Mpx per frame compared: the stage's own share ≤ +3 %
  (after the third round ≤ 0 % on every day walk, the night Court +1.5–2.4 % at scale 1 and
  +7.6–8.5 % at 0.7: [SKY-29](../ai/KNOWN_ISSUES.md#the-sky-city--aurelis)), the sheen's on the front
  walk ≤ +10 % (+5.7–6.0 % at 0.7, +6.7–6.8 % at 0.85 on a scaled crop and +13.3–14.4 % on round 2's,
  −5.0 % at 1: [SKY-26](../ai/KNOWN_ISSUES.md#the-sky-city--aurelis)). Run each walk at scale 1, 0.85
  and 0.7, the crop scaled to the render scale (`drawingBufferWidth / 1600`: the crops are
  drawing-buffer pixels). **The deterministic walk** (the third round's): `engine.manualStep` steps of
  1/60 or 1/30 s with the walk key held through a synthetic `keydown` on the game's Input, every frame
  drawn with each variant — the same frames for all, repeating to ± 0.3 % whatever the GPU load
  (real-time walks vary ± 5 % on the shared GPU and move 0.12–7 u in their 44 frames); give its
  motion per frame with the result, as a 1/60 s step moves half as far as a real walk's frame
  ([TOOL-31](../ai/KNOWN_ISSUES.md#tooling-and-harness)). **A texture's motion A/B** (PLANTS'): the
  live textures repainted in place by parameterised copies of the painters (with no parameters they
  reproduce the shipped ones byte for byte), each frame of a deterministic walk drawn with every
  set and once with the textures flat magenta for that frame's mask (the cypresses'), the spikes
  counted inside the mask and over the crop.
- **Against the painting** (the brief's reference image, not in the repository). Per material class on an
  exact ID pass (each class's materials drawn in a flat colour on the same frame): the tone bands'
  ΔE, the gold's hue, p50 and shares below L 100 and at L ≥ 200, the floors' luma std and mean |dx|,
  the plants' hue and saturation, the cypresses' lit share; for the whole frame the luma EMD (the
  sum over 256 one-unit bins of |CDF(frame) − CDF(painting)| on the Rec.601 luma of the 1600 × 900
  frame), the mean luminance, the share at L ≥ 245 and the saturation, at the Grand Viaduct (no DOF),
  the front, the Court, the title (no UI), play after the title, the establishing views, the plain
  spots (108, 56) and (40, 100) and the Gardens (18, 57); then the hours (golden hour's and dawn's
  p95, the nights' means, rain's mean at the viaduct and the Court). Tune on frozen frames with
  uniform sets or repainted textures applied in the page, each frame drawn with every variant, and
  confirm on the official tour; set the weather with `{ instant: true }` on a frozen frame and force
  the render scale for per-view numbers (TOOL-31). The final numbers: [SKY_CITY.md
  §13.5](../contracts/SKY_CITY.md#135-the-numbers).

**Recommended checks of the gilding pass** (its packages' probes, not kept in the repository but for
`sky_gold.json`; the same rules — AU at 1600 × 900, `--strict`, the governor pinned at render scale
1, or 0.7 where a check says, against a `git archive` export of the commit before, run in the same
sitting with `--fonts=google` on both and a `node_modules` junction in the export):

- **The gold's share and widths.** `sky_gold.json` (above); offline, the same mask on the same
  frames. The target was recalibrated: never the material-class pass's gold boxes (hue 18–52°,
  saturation over 0.5: 61 % plants) or the painting's "metal arch" bands (its gold mixed with the peach
  marble beside it), but the painting through the one mask — 15.29 % of the architecture, the mid
  band's walls 21.31 %, the cathedral 7.98 %, its gold's p50 144.5, hue 31.5°, saturation 0.64
  ([SKY_CITY.md §14.1](../contracts/SKY_CITY.md#141-why)).
- **Motion: the deterministic walk** (a frozen-frame walk; the measuring script is not kept in the
  repository): a 0.15 u teleport a frame with time frozen, the actors
  hidden and every animated clock fixed or rewound ([KNOWN_ISSUES TOOL-31](../ai/KNOWN_ISSUES.md#tooling-and-harness)),
  one-frame luma spikes over 20 per Mpx per frame on a crop scaled to the render scale, the export
  and the tree alternated three times (every load reads the same to ≤ 0.003 %). The walks: the front
  (crop 480, 60, 640 × 380), the Grand Viaduct (480, 430, 640 × 300) and the play camera from
  (104, 56) toward +x (300, 100, 1000 × 600). The gates against the commit before the gilding: the
  front and the viaduct ≤ +3 % at scale 1 and ≤ +10 % at 0.7, the play camera ≤ +5 / +8 %; each new
  term on its own (in-page, its uniform at 0 against its value: the crease, the bounce, the glints)
  ≤ +3 %. Part 3 read −2.05 / +2.65, −8.31 / −2.42 and +2.19 / +1.22 %. The metric scales with the
  step (the front reads ≈ 12.8 k on a 0.15 u walk, ≈ 2.4 k on a 0.1 u one): compare walks of one step
  and crop. The gilding's QA added the front at render scale 0.85 (+0.12 % against `523da2d`, 3
  alternations; KNOWN_ISSUES SKY-26) and round 3's real-key night Court streak walk at 0.7 (21.5 h,
  real key presses, 3 loads × 2 walks a tree, alternated; the stage's own share — the stage on
  against off on the same frames — `523da2d` +6.75 %, `ab9e2d7` +9.81 %, where ≤ +3 % is aimed at).
  That walk reads the stage as a whole; the deterministic night Court walk (the stage package's: the
  Court at eye level at 21.5 h from (64, 62), framed yaw 0, pitch 7, distance 22, fov 46, lift 3,
  46 frames of 0.15 u toward −z, the crop 480, 560, 640 × 300, every frame read again with the stage
  off, a term set in-page) takes a term alone: on `ab9e2d7` the whole flicker under `523da2d`'s and
  the crease's own share under 1 % ([SKY_CITY.md §14.5](../contracts/SKY_CITY.md#145-the-numbers);
  KNOWN_ISSUES SKY-29, SKY-37). After a change to the stage's terms, run both night walks.
- **The stage's terms' cost.** `__game.game.reflections.strip({ crease: true })`, `strip({ bounce:
  true })` and `strip()` recompile the composite; compare `timingsMin.reflect` at the boost clock over
  many alternations, time frozen, and report the medians of the per-pair differences. The gilding's
  QA (the stage's passes in GPU queries of their own on the frame's scene target, 40 rotating rounds
  at the boost clock): the crease 0.043–0.079 ms, the bounce 0.065–0.101, both with the gate they
  share 0.200–0.251; on its alternated A/B (three holds, the `523da2d` export and the tree,
  `nvidia-smi` logged) the
  stage `reflect` +0.14 … +0.23 ms over `523da2d`'s and 0.783 ms at the plain spot (108, 56), its
  0.8 budget (KNOWN_ISSUES SKY-36). Hold the boost clock (two extra post renders a frame), or compare
  harness-clock windows only where the clock held within 15 MHz in both trees (TOOL-30).
- **The gold untouched by the bounce.** On the exact ID gold eroded by 1 px, the frame with
  `bounce.strength` 0 against the default: p50, hue and saturation within 0.4, 0.04° and 0.004 after
  part 3 (its QA, at V, F, C, P, L, E, S, G and the title). Compare within one tree, never with
  another tree's gold: part 2's colour-keyed bounce had tinted its own.
- **The marble beside the gold** (the ID pass's marble within 2 px of its gold): saturation ≥ .14, a
  warm share ≥ 20 % and a luma of 205–220 at V, F, C, P, L and the title; away from the gold (over
  6 px) the saturation at most the commit before's + 0.02; the whites at L ≥ 240 at least its − 1.5
  points; the tone bands' ΔE at most its + 0.15. Run them at render scale 0.7 too (pinned there,
  the screenshot upscaled by the browser and read against the scale-1 maps, as E0's offline kit —
  not kept in the repository — does),
  against the commit before at 0.7: the gilding's QA found the near-gold luma 203 at F, C and P and
  the whites 1.7–2.6 points under `523da2d`'s at V, F, C and L there, where scale 1 passes (a
  trade-off accepted at the governor's floor: KNOWN_ISSUES SKY-45).
- **The gold's mark.** The stage's debug view 6 (red: a pixel's own mark share — the gold 1, the
  statues' orbs 0.25); the key's recall of the exact ID gold (90.5–99.5 % after part 3); a frame diff
  of the floor class against the commit before, the gold's 2-px edge masked
  ([SKY-38](../ai/KNOWN_ISSUES.md#the-sky-city--aurelis)); the canvas's alpha 255.

### 8.3 Checks outside the browser

```bash
# every shipped level survives parse → serialize byte for byte
node --input-type=module -e "
import fs from 'node:fs';
import { parseLevel, serializeLevel } from './src/engine/level/LevelFormat.js';
for (const f of fs.readdirSync('public/levels').filter((f) => f.endsWith('.json'))) {
  const text = fs.readFileSync('public/levels/' + f, 'utf8');
  console.log(f, serializeLevel(parseLevel(text).level) === text ? 'byte-identical' : 'CHANGED');
}"

# the Starfall generator validates and reproduces its file (writes nothing; exit 0 = byte-identical)
node tools/make-starfall-vale.mjs --check
# (or write to a scratch path, then compare)
node tools/make-starfall-vale.mjs --out=.check/sv.json --quiet && git hash-object .check/sv.json public/levels/starfall-vale.json

# the Willowmere generator reproduces its file (writes nothing; exit 0 = byte-identical)
node tools/make-sample-hamlet.mjs --check

# the Cinderwatch generator validates (20 rules) and reproduces its file
node tools/make-cinderwatch-pass.mjs --check

# the Gildhaven generator validates (routes, roofs, sightlines) and reproduces its file
node tools/make-gildhaven.mjs --check

# the demo campaign's generator checks the whole campaign and reproduces its files
node tools/make-ferrymans-lantern.mjs --check

# the rooms demo's generator (the town read from emberfall.json, keys and all) reproduces its files
node tools/make-emberfall-interiors.mjs --check

# Vanquish the Evil Dragon's generator: its own strict level checks, coverage() of every set-piece
# name, checkCampaign, then all six files byte for byte (≈ 3 s; --quiet prints only the verdict)
node tools/make-vanquish-the-evil-dragon.mjs --check

# The Bells of Evermere's generator (its level modules in tools/evermere/): its own strict level
# checks (0 errors; its warnings — 10 on 2026-10-22 and on 2026-10-28 — are the regions' gating: ground and entrances
# reached only in some story states), coverage() of every name the campaign owns, checkCampaign,
# then all 19 files byte for byte (≈ 20 s)
node tools/make-bells-of-evermere.mjs --check

# Aurelis, the sky city's level (tools/make-aurelis.mjs, < 1 s): the shared level checks with its
# 14 routes and the sky level's rules (0 errors; one warning, 9.2 % of the path tiles behind roofs —
# a composition rule; --strict makes it an error), its plan (islands apart, the void margin, every
# viaduct's banks at level 12, every tree of a kind the sky city owns), coverage() of every type and
# tree kind the sky city owns with each kind and colour, the bridge / fence / waterfall extensions,
# opts.y, environment.sky's parts and the sky tile textures (the lawns' too), the text keys and
# the round trip, then the file byte for byte
node tools/make-aurelis.mjs --check

# the same level checks on any level file — e.g. one made in the editor (read-only; exit 1 on errors)
npm run level:check -- brightwater-crossing emberfall sample-hamlet
npm run level:check -- aurelis   # 0 errors, 1 warning: 17.6 % of the path tiles behind roofs (it counts the paving under buildings too; the generator's own count 9.2 %) (2026-10-29, ≈ 1 s)

# a whole campaign: every level file, the links between them and its story files
npm run level:check -- --campaign=ferrymans-lantern
npm run level:check -- --campaign=vanquish-the-evil-dragon   # 0 errors, 0 warnings (2026-10-15)
npm run level:check -- --campaign=bells-of-evermere          # 0 errors, 0 warnings: 7 levels, 8 files, 17 exit links, 6 chapters (2026-10-22, ≈ 10 s)

# the level checks' self-test: story states (a bridge `when: mended` and its debris `unless: mended`
# never overlap; the far bank reached only with `mended`; bounds, wording) on in-memory levels
npm run level:test

# the story system's self-test: conditions, scripts, story files, story conditions on objects,
# campaign.json and the campaign check's story rules on in-memory fixtures — the party's commands,
# `party` / `party:<who>` and their checks too (section P), the format ids the files are written
# with (section Q) —, then the runtime on a stub game (a
# stub party: join / leave / rule / set / menu, presence, a member staged and talked to, heal, the
# save, hostile saves and saves of an older version or none (not read, written over; a newer one
# kept); the scripts' keys from their `#line:` tags, story files' `textKeys`, a chapter variant
# sharing its base's keys, stage keys that are no GUID dropped with their English, misses only for lines shown, parse errors reported once, shop item names;
# the set-piece commands on a stage with a real camera rig — STORY_SCRIPT.md §10)
# (713 + 409 assertions on 2026-10-17; exit 1 on a failure)
npm run story:test

# Vanquish the Evil Dragon's six scores in Node (≈ 1 s): every track built twice (identical), the
# kinds, every event inside its section, the switching tracks' holds and pedals, the instruments'
# ranges, the low-interval rule (LOW_LIMIT) and the lane rule, ≤ 7 lines at once, the modes (no A
# natural in ascent B, the dragon's grind in C locrian, no G natural in dragon A / B, no major chord
# but D-flat in the dragon), doubled strokes, a held top doubling the tune, the cadence on its root,
# `lead`, `rr` and `jitter` stamped, the dark sections' character within 5 points of 8eae8ff; a table
# per section with its event hash (169 checks on 2026-10-16, 173 since the score kit's additions for
# The Bells of Evermere, 2026-10-22; --verbose: every lane / interval miss)
npm run vq:test

# The Bells of Evermere's nine scores in Node (< 1 s; tools/test-ev-scores.mjs): every track built
# twice (identical), the kinds and the bells, every event inside its section, the ranges (the bells'
# too), where sections switch at a bar line no held note over a bar and no pedal over 2 bars and a
# beat, the low-interval and
# lane rules, ≤ 7 lines at once, the moods as numbers (MOOD: tempo, meter, the lead's register, the
# mode, onsets a second; each fight at least as dense as its region's exploring section), the motif
# (its first three notes in every track or the Hush Bell's retrograde, all four only in firstspring A),
# the full cadence on D; a table per section with its event hash (385 checks on 24 sections, 2026-10-22)
npm run ev:test

# the resolution governor's decision in Node (< 1 s; tools/test-governor.mjs, the real class through
# stubs of the engine and of PostFX's takeTimingsWindow): 48 scenarios of synthetic frames — Aurelis's
# stages at 1600 × 900 scaled by the render scale and the buffer, the driver's downclock, spikes, a
# CPU wait a query spans, the real frame interval: the documented defaults asserted as literals (13.5 /
# 8.5 / 0.85 / 1.1 × 1000/60 / 0.7 / 2.1e6; the scenarios are built on those literals, never on the
# class's fields) and the constructor's options honoured; frames keeping 60 fps never step (a downclocked GPU,
# many spikes, 1080p + 3 ms reading 16.6 ms, a GPU-bound 55 fps — reactive only —, one whose windows
# alternate 17.9 / 18.5 ms around lateMs, never 4 late in a row, each window closed by a 25 ms frame: the
# window's mean decides); +20 ms steps down within 4.5 s, then six windows apart,
# until the frames keep time, 1080p + 12 ms to 0.8, 1080p + 30 ms to the floor, where it holds still
# (nothing settled, the slow count running on), and it climbs back to 1 once the load goes — also
# at 1080p out of a downclock that holds every lower scale at ≈ 9.7 ms, over fastMs (the projection,
# KNOWN_ISSUES REN-16) —, never climbs into an overload (+12 ms at 0.8, projecting 20.1 ms), climbs to
# the projection's edge without stepping back, stays just over it, and at the bar at 0.9 itself (10.935 ms)
# a median of 10.88 ms climbs while one of 10.965 ms — under 11 ms, so only while fastMs is 8.5 — stays;
# holds 0.9 under a load back every 6 s (never 20 counted windows in a row); a story's slow motion leaves the
# windows in real time; a 30 Hz display whose GPU fills the interval steps once; the down-step's gate
# at busyShare (0.86 of the interval steps, 0.84 does not; the measured low end 0.86 steps; one cheap
# frame every third window does not reset the count: the median decides), and slowMs as the down-step's
# own bar where the gate lets it show (a governor made with busyShare 0.7, late 18.6 ms frames: 13.4 ms
# holds, 13.62 ms steps once); 4 windows without timer data mid-overload read gpuMs 0 and leave the median
# and the count as they were (the first step at the 10th window, 4 late); one window's burst and a
# 2.5 s one do not step, a 3.5 s one steps once; late frames the GPU is not busy across do not step
# (CPU-bound outside the GPU's queries, also at 1080p under a downclock reading 14.5 ms; another app
# holding the GPU; a 30 Hz cadence on a quiet GPU reading 15.7 / 18.3 ms, REN-18); a hand-back from
# manual / disabled waits 3 s, discards the window held through the pause and, mid-window, resets the
# window's timer and frames, the counts, the samples and the PostFX window; the slider's off-grid
# scales handed back step to the floor (0.75 → 0.7) and to 1 (0.55 → 0.65 … 0.95 → 1; 0.95 reading
# 11.6 ms climbs), never past them; from 0.7 three steps of exactly 22 windows each (2 refilling the
# samples, 20 counted) back to 1, also with a +10 ms burst in every sixth window (the median decides);
# a median straddling 10 ms climbs (the samples sort as numbers); fastMs alone at a script's 0.3 (8 ms
# climbs to 0.4, 9 ms holds); three known limitations pinned as they behave (a CPU wait inside a query
# in every frame steps down for nothing, REN-17, accepted; a GPU-bound frame held for a whole extra vsync
# keeps its scale, REN-20; a load on every other frame hides, REN-19); manual, disabled and timer-less
# never step; the pixel budget (exit 1 on a failure)
npm run governor:test

# the build's chunks around the campaigns' audio (≈ 1 min: builds with a manifest into
# .check/chunks-<pid>/, removed unless --keep; --dist=<dir> reads a build made with --manifest): each
# pack — VanquishAudio.js, EvermereAudio.js — a dynamic entry of its own chunk, imported statically by
# none; no manifest key a module of vanquish/ or evermere/; at most one chunk named after a vanquish/
# module, the shared score kit's, imported by the two packs alone; each pack's track titles in its
# chunk alone; the game chunk ≤ 382.31 kB (5f1528d's 367.31 + 15 kB since 2026-10-21) and, since
# 2026-10-22 (review decision D2), game.html's whole static JavaScript ≤ 1671.39 kB (1ca3898) + 25 kB
# — on 2026-10-28 the game chunk 358.77 kB after the fix round, the static JavaScript 12 files 1694.35 kB
# (2.04 kB left); after the polish round 358.74 kB (118.30 kB gzip) and 1694.32 kB; on 2026-10-22 358.34 kB and 1693.92 kB; on 2026-10-21 the game chunk 371.31 kB, the Vanquish chunk 119.15 kB (41.90 kB gzip).
# Since the sky city (2026-10-28) the static line FAILS (exit 1): 1722.57 kB, 26.18 kB over its limit,
# and since its look pass (2026-10-29) 1731.04 kB in 16 files, 34.64 kB over, since its
# materials-and-light pass (the same day) 1734.39 kB, 38.00 kB over, and since its third round
# 1735.18 kB in 15 files, 38.79 kB over, and since the resolution governor's fix (2026-10-30)
# 1735.82 kB in 15 files, 39.43 kB over, since the gilding pass (2026-11-04 – 05) 1736.65 kB in
# 15 files, 40.26 kB over, since its street furniture (2026-11-05) 1737.32 kB, 40.92 kB over, and since the merge with master 1737.34 kB, 40.95 kB over — accepted for that proof of concept, not a passing
# budget (KNOWN_ISSUES SKY-02); the game chunk passes (372.14 kB, gzip 122.69 kB, since the merge with master; 372.12 kB since the gilding
# pass; 371.59 kB, gzip 122.51 kB, after the governor's fix; 371.15 after the third round, 370.87
# after the second round, 370.39 kB before the materials-and-light pass, 365.13 kB before the look
# pass); the sky kit's own chunk (SkyKitParts) is 254.50 kB (96.55 kB gzip) since the street furniture,
# 249.13 kB (94.56 kB gzip) since the gilding pass
# (241.35 kB, 91.02 kB gzip, before it; 251.17 / 94.60 kB before Sheen.js and CloudSea.js moved to
# the chunk it shares with the floor reflections, Sheen: 42.32 kB, 15.45 kB gzip since the gilding
# pass, 37.35 / 13.83 kB before), the floor reflections' FloorReflections, GoldBounce.js in it,
# 33.97 kB (11.83 kB gzip; 23.13 / 8.18 kB before the gilding pass, 17.23 / 6.36 kB after the
# second round)
node tools/check-chunks.mjs

# the dev-server level API's self-test: a throwaway Vite server with only the plugin, on a temporary
# folder (never public/): bytes, 400 / 403 / 404 / 405 / 415 / 422, campaigns, then the routes under a
# sub-path and none at the site root (exit 1 on a failure)
npm run api:test

# the text keys of the shipped level, campaign and story files (read-only by default; nothing
# named: the shipped tree): every text keyed, no stray or repeated key, no key with two Englishes
# in one table's sources (51 files, 1 888 texts, 0 problems on 2026-10-22; exit 1 on a problem)
npm run i18n:keys                  # [<file|campaign> …] [--shipped] [--check | --assign | --fix]

# the text keys' self-test (256 checks, ~2 s): the readers and cleaners, tags, minting, alignTexts,
# the carry functions (objects, level roots, campaign and story files, scripts, .story files),
# assignTextKeys, textKeyIssues, the extractor's keys, TEXT_KEY_FIELDS against the catalog, and
# npm run i18n:keys (--check, --assign, --fix) on a temp tree
npm run keys:test

# the content translations: every table in public/i18n against the units and terms its readers
# show — untranslated, changed (the same key, other English), orphans, texts with no key, markup
# errors, the UI glossary; one key with two Englishes in a table's sources and a table that is not
# version 3 are errors (exit 1 on errors; --strict: warnings too; --complete: anything untranslated too;
# exit 2 on a usage error). The shipped tables pass --strict --complete
npm run i18n:check                 # [--lang=ja] [--table=levels/emberfall] [--strict] [--complete] [--json] [--verbose]

# the i18n self-test (317 assertions, ~10 s): the lookup chain (recorded English, the misses —
# missing, stale, nokey —, terms), loading, extraction, loc() in code, markup, PO files, the checker and
# the worklist on fixtures (write, merge, --prune, refusals, a translator's round trip), and the
# real data: every shipped unit and term translated through the real loader in ja and zh with no
# miss
npm run i18n:test
```

`make-starfall-vale.mjs` exits with code 1 and writes nothing when a validation check fails
(`--force` writes anyway, still exit 1). `make-sample-hamlet.mjs` writes
`public/levels/sample-hamlet.json` unless given `--out=<path>`; `--check` compares without writing
(exit 1 when the file differs, with whether the data or only the key order / formatting differs).

### 8.4 The type check

```bash
npm run typecheck                    # both programs; exit 1 on any error
npm run typecheck -- --pretty false  # one "file(line,col): error TSnnnn: …" line per error
npx tsc -p tools/tsconfig.json       # one program alone
```

[`tools/typecheck.mjs`](../../tools/typecheck.mjs) runs `tsc` (TypeScript 7, `noEmit`) on
[`tsconfig.json`](../../tsconfig.json) — `src/` and `sandbox/` with DOM and `vite/client`
types — and on [`tools/tsconfig.json`](../../tools/tsconfig.json) — `tools/` with Node types, plus
the `src/` modules the generators import — about a second each, and prints
`typecheck <config>: ok` or `FAILED` per program. Both report **0 errors** (from 1 927 + 274 when
the check was introduced on 2026-09-30). Vite does not type-check, so a type error never shows in
the browser: run it with the other checks. The rules for writing typed code are in
[CONVENTIONS.md §3.1](CONVENTIONS.md#31-the-type-check); the recipe for an error is
[TASK_PLAYBOOKS §21](../ai/TASK_PLAYBOOKS.md#21-fix-a-failing-type-check).

**What it catches — measured.** A mutation test on 2026-09-30 applied 88 deliberate breakages, one
at a time, to a copy of the tree and ran both programs: **87 were caught (98.9 %)**. They were
renamed or removed members of typed classes and contracts (`Enemy`, `CombatContext` as the brains
read it, `CombatHUD.refuse` / `Announcer.clear` including their `?.()` calls, `PointerEv`, `Tool`,
`EditorState`, `PropResult`, `LightPool` handles, `GlobalUniforms`, three.js members); misspelt
literal-union values (enemy states, hit and marker shapes, SFX, input actions, particle presets,
editor events); call arities, including the brain methods and a parameter that lost its default
while its JSDoc still called it optional; renamed automation hooks on either side — the `GameHooks`
/ `EditorHooks` / `CombatHooks` objects and the sandbox code that reads them; Node and puppeteer API
misuse (`fs.rename` without a destination, `clickCount`); wrongly shaped level spawns, environment
keys and generator option bags; and a catalog prop type without a builder `case` or `PropFactory`
method (KNOWN_ISSUES PROP-10). Before 20 comment-only follow-up fixes (typed helper parameters,
closed brain-state typedefs, typed names, the builder and catalog assertions) the same set scored 55
of 88.

**What it does not catch** ([KNOWN_ISSUES § Type check](../ai/KNOWN_ISSUES.md#type-check)): the
`eval` strings of the JSON action scripts (the one miss: `__game.teleprot` — only a harness run
sees it); anything that flows through an `any` (`strict` is off: an unannotated parameter, an
unknown member of a plain object literal, a value looked up by a plain string); missing null
checks; and behaviour — the light count, warm-up, determinism, byte-stable levels and peaceful
levels are what the harness, the fingerprints and the generators' validators are for.

**Proving a types-only change changed nothing.** A change that touches only comments, JSDoc,
parenthesised casts or `.d.ts` files must build to the same bytes: build the tree before and after
into two scratch folders (`npx vite build --outDir <scratch>/a --emptyOutDir`) and `diff -r`
them. That was the final gate of the type-check pass.

### 8.5 Languages and fonts

Every page check can run in Japanese or Chinese and with another font source ([I18N.md](../specs/I18N.md)).
English stays the default, so every suite runs unchanged; suites whose assertions compare English
text (arrow keycaps' `aria-label`s, villagers' lines, toasts: `ui.actions`, `party.cinderwatch`,
`campaign.open-doors`; speakers' shown names: `fix_author.frames*`) are English-only, and the others
are checked in the three languages.

```bash
# the game in Japanese / Chinese (the harness seeds localStorage['luminati.lang']; ?lang= works too)
npm run check -- --page=game.html --out=game_ja --wait=6000 --lang=ja
npm run check -- --page=game.html "--query=level=cinderwatch-pass&autostart=1" --out=cw_zh --wait=7000 --lang=zh

# the three reference sizes of the pixel UI: px 2, px 3 and a small screen with unscaled corners
npm run check -- --page=game.html --out=game_1280 --width=1280 --height=720
npm run check -- --page=game.html --out=game_1920 --width=1920 --height=1080
npm run check -- --page=game.html --out=game_1024 --width=1024 --height=768

# the fonts from Google instead of dist/, and the fallback (Google unreachable: expected failed
# requests and console errors — check window.__luminati.fonts.sources, not --strict; KNOWN_ISSUES I18N-01)
npm run check -- --page=game.html --out=fonts_google --fonts=google --lang=ja
npm run check -- --page=game.html --out=fonts_fail --fonts=google-fail --lang=zh

# a dialogue in another language or size (the window's question line too)
#   eval: __game.ui.dialog.open({ speaker: 'Sela', sheet: __game.npcs[0].sheet.canvas, title: 'Warden',
#                                 lines: [{ text: 'Ready?', ask: 'Shall we go on?', choices: ['Yes', 'Not yet'] }] })

# the language switch end to end: __game.setLanguage('ja') saves the choice and reloads the page

# content text on screen: a single level's tour (each shipped level; --query=level=<name> without
# autostart checks the title screen first), then the campaigns, the story and the party
npm run check -- --page=game.html "--query=level=emberfall&autostart=1" --out=tour_ja --fps=0 --lang=ja --script=sandbox/i18n.tour.json
npm run check -- --page=game.html --query= --out=i18n_campaign_zh --wait=0 --fps=0 --lang=zh --script=sandbox/i18n.campaign.json
```

- **Misses.** On a page in Japanese or Chinese, `loc()` and `term()` record each text they could not
  translate (`missing` — no table holds the key —, `stale` — the English was edited —, `nokey` —
  the data holds no key for the text —, `term`), each key, name or keyless English once, at most
  500: `window.__luminati.content.misses` (live; `missCount`, `missDropped`, `clearMisses()`).
  Every miss is shown in English: nothing is translated by its English. Both tours fail on any, a
  keyless text shown among them; a probe of your own reads the same list. Lookups of text not shown
  (the glyph preload, a skipped cutscene's lines) record nothing. Run both tours in ja and zh after
  touching level, campaign or story text, the tables or a display site.
- `__game.state().lang` and `state().fonts` (`{ mode, px, sources, ms }`) say what a run used;
  `report.json` records the harness's `lang` and `fonts`.
- Compare CJK screenshots only within one font source: Google serves newer Noto builds than
  `@fontsource` (KNOWN_ISSUES I18N-02). The harness's default `--fonts=local` keeps them stable.
- The editor's play-test of a level outside a campaign opens
  `game.html?level=local:__playtest__&autostart=1&i18n=<origin>`, where `<origin>` is the table of
  the file the level was opened from (`levels/<name>`; a copy saved under another name keeps its
  original's). `&i18n=` only adds that table to the chain: the keys are in the level's data, so the
  play-test is translated like the level itself (`editor_shell.playtest.json` accepts the suffix;
  `editor_shell.textkeys.json` checks it after a Save As).

---

## 9. Measuring performance correctly

### 9.1 Frame rate is not the metric

Headless Chrome presents frames at the compositor's cadence, ~57–60 Hz on the reference hardware (a blank
page measures the same), so `fps` and `p50ms` say only "no worse than the cap". Use fps windows to
spot **hitches** (`p95ms`, maximum frame time), not to compare costs. Budgets are judged with GPU
timers, CPU timings and draw calls.

### 9.2 GPU timings

`PostFX` measures each stage with `EXT_disjoint_timer_query_webgl2`:

- `postfx.enableTimings(true)` — starts (and resets) the timers; returns `false` if unsupported.
  In the game the resolution governor has already enabled them.
- `postfx.takeTimingsWindow()` — each stage's minimum over the frames timed since the last call,
  summed (0 without data), and a new window begun: the resolution governor's reading every 0.5 s
  (`state().gpuMs`). A script calling it while the governor runs splits the governor's window —
  pause the governor first (`__game.game.resolution.enabled = false`).
- `postfx.timings` — smoothed milliseconds per stage: `scene` (includes the shadow pass), `dof`,
  `bloom`, `streaks` (the cinematic stage only), `output` (OutputPass + grade).
- `postfx.timingsMin` — minimum per stage since the last `enableTimings(true)`. **Report the
  minima**: other processes share the GPU (during this project it was often 26–98 % busy), which
  inflates averages but not minima. Example from the documentation run below: `timingsMin`
  scene 3.51 ms vs `timings` scene 6.02 ms in the same window.
- Hold the resolution fixed while measuring: `__game.game.resolution.enabled = false;
  __game.engine.renderScale = 1`.
- **A frozen frame's cost: keep the GPU busy.** Redrawing a held frame once per animation frame
  lets the GPU clock drop between redraws, and the minima then follow the clock, not the frame:
  five reads of one frozen frame gave a scene of 2.70–3.42 ms paced by animation frames and
  2.39–2.43 ms with the GPU kept busy (the heroes' review, 2026-10-22). Keep it busy as
  [`sandbox/combat_hero.js`](../../sandbox/combat_hero.js) `gpuAt` does — 3 `engine.redraw()` per
  macrotask (`setTimeout(0)`) for 20 batches, a 1-pixel `readPixels` to sync the GPU, two more
  redraws to poll the last queries, then `timingsMin` —, and compare a skill's frame with the same
  place without it read the same way.

### 9.3 CPU timings

Record in the page. A probe system registered with a very low order runs first each frame, and
the engine's `beforeRender` / `afterRender` events bracket the render submission:

```js
(() => {
  const E = __game.engine;
  const cpu = window.__cpu = { update: [], render: [] };
  let t0 = 0, t1 = 0;
  E.addSystem({ name: 'probe-start', update: () => { t0 = performance.now(); } }, -1000);
  E.events.on('beforeRender', () => { t1 = performance.now(); cpu.update.push(t1 - t0); });
  E.events.on('afterRender', () => { cpu.render.push(performance.now() - t1); });
  return 'recording';
})()
```

`update` covers every system's update and late update (game logic, lighting, particles, UI);
`render` is the CPU cost of submitting the scene, shadow and post passes.

**Manual stepping** (`engine.manualStep`, the stepped suites): timing `engine.step()` from a script
measures GPU back-pressure, not the frame's CPU work — the heroes' review read 100–310 ms "cast
frames" that way on both trees. Sync the GPU first (a 1-pixel `readPixels`), then time the step,
and report the update phase apart from the render submission.

### 9.4 Draw calls, triangles and shader programs

- **Do not read `renderer.info.render` from a script.** three.js resets it at the start of every
  `renderer.render()` call when `info.autoReset` is `true` (the default), and PostFX renders the
  scene and then ~20 full-screen passes, so in a sandbox it shows only the last pass. In the game
  it is worse: `Game` calls `ui.debug.stats.update(renderer)` on every `'afterRender'` (whether or
  not the debug panel is open), and `DebugStats` switches `autoReset` off and resets the counters
  after each frame — an eval between frames reads **0 calls** (measured twice; the fact-check run
  read `renderer.info.render.calls` 0, `autoReset` false, `postfx.sceneInfo.calls` 233).
- **Use `postfx.sceneInfo`** (`{ calls, triangles, points, lines }` of the scene render, which
  includes the shadow pass; correct whether `autoReset` is on or off) — `__game.state().drawCalls`
  and `.triangles` report exactly that. The budget is ≤ ~300 at the default camera distance.
- The debug panel's stats overlay (`__game.ui.debug.stats.calls`) counts the whole frame: 258
  against a scene figure of 237 in one sample and 254 against 233 in another, i.e. ~21 post-pass
  calls more.
- The editor reports its own `view3d.stats.drawCalls` (it switches `autoReset` off around its
  frame).
- **Shader programs:** `renderer.info.programs.length`. It must be stable after load — through time
  of day, weather, dialogs, the world map and photo mode. Growth means a runtime compile (a hitch).
  Reference: 57 on Emberfall, 59 on Starfall Vale. The count cannot show a program that is released
  and compiled again (the count stays the same): to prove that an action compiles nothing, compare
  the *set* of program ids (`renderer.info.programs.map((p) => p.id)`) before and after it. Editor
  reference (`__editor.view3d.renderer`, since 2026-09-27): 60 in the default view and 87 with
  PostFX and the atmosphere preview on Emberfall and Brightwater (Starfall 62 / 89), constant
  through weather switches, undo and redo. Combat levels (at load = after a full fight; since the
  heroes' looks of 2026-10-22): Cinderwatch Pass 63; Vanquish's Sunhallow 79, the Wyrmspine and the
  lair 75 on a fresh load (82 when the Wyrmspine is reached by a travel from Sunhallow), the
  `party-vq` fixture 56. Compare a count with one taken the same way.

### 9.5 A complete measurement script

```json
[
  { "eval": "__game.game.resolution.enabled = false; __game.engine.renderScale = 1; __game.setTime(17.2); __game.teleport(20, 19.4); 'ok'" },
  { "wait": 1500 },
  { "eval": "__game.postfx.enableTimings(true)" },
  { "eval": "(() => { const E = __game.engine; const cpu = window.__cpu = { update: [], render: [] }; let t0 = 0, t1 = 0; E.addSystem({ name: 'probe-start', update: () => { t0 = performance.now(); } }, -1000); E.events.on('beforeRender', () => { t1 = performance.now(); cpu.update.push(t1 - t0); }); E.events.on('afterRender', () => { cpu.render.push(performance.now() - t1); }); return 'recording'; })()" },
  { "fps": 3000, "label": "plaza" },
  { "eval": "(() => { const med = (a) => { const s = [...a].sort((x, y) => x - y); return +s[s.length >> 1].toFixed(2); }; const s = __game.state(); return JSON.stringify({ gpuMin: __game.postfx.timingsMin, drawCalls: s.drawCalls, triangles: s.triangles, cpuUpdateMedian: med(__cpu.update), cpuRenderMedian: med(__cpu.render), programs: __game.engine.renderer.info.programs.length }); })()" }
]
```

Results on the GTX 1060 at 1600 × 900 (Emberfall plaza, 17:12), three runs of the same engine code
during the documentation pass, hours apart and with different background load:

| | Run 1 | Run 2 (`8ae4ad8`) | Run 3 (fact-check) |
| --- | --- | --- | --- |
| fps (p95) | 60.1 (16.8 ms) | 56.3 (18.1 ms) | 60.2 (16.8 ms) — all just the compositor cadence |
| `gpuMin` scene / dof / bloom / output | 3.51 / 1.34 / 0.30 / 0.25 ms | 3.63 / 1.39 / 0.30 / 0.25 ms | 3.45 / 1.32 / 0.29 / 0.24 ms |
| `timings` (smoothed) scene | 6.02 ms | 5.34 ms | — |
| draw calls / triangles | 215 / 336,622 | 212 / 336,652 | 213 / 336,662 |
| CPU update / render submission (medians) | 0.6 / 2.7 ms | 0.3 / 2.0 ms | 0.4 / 2.2 ms |
| programs | 57 | 57 | 57 |

The scene minima agree within 0.2 ms while the smoothed averages differ by 0.7 ms — which is why
the minima are the figure to report.

### 9.6 Frame pacing, loading and memory

- **Frame pacing:** `fps` steps give p50 / p95. For strokes in the editor, `editor_perf.helpers.js`
  has an in-page recorder: `P.start()` … `P.stop(label)` returns rAF frame times, long tasks and
  per-phase costs of the 3D view.
- **Loading:** `__luminati.loadMs` (navigation → first gameplay frame), `__game.game.loadStats`
  (`engine`, `world`, `characters`, `compile`, `map` in ms; `fontsWait` and `glyphsWait`: what the
  build still waited for the UI fonts and, in Japanese and Chinese, the glyphs of the first texts)
  and `__game.world.stats.phases` (`textures`, `terrain`, `props`, `trees`, `water`, `foliage`,
  `lights`, `merge`, `snow`, plus `shoreWait` and `culling` when those steps run — on Emberfall
  they do not appear); `state().fonts.ms` is the fonts' own time. Emberfall measured on a quiet GPU
  (2026-10-10, `bd3aa62`, cold harness runs, `--fonts=local`): `loadMs` 3,306–3,381 in English
  (`loadStats` engine 191–203, world 730–788, characters 155–405, compile 945–1,207, map 36–42,
  `fontsWait` 0; the fonts in 456–533 ms), 3,438 in Japanese and 4,094 in Chinese (`fontsWait` and
  `glyphsWait` 0: the fonts and glyphs arrive while the world builds); with `--fonts=google` 3,272
  (English) and 3,894 (Japanese). With four harness runs sharing the GPU the same load took 6,850 ms,
  so compare load times only between runs made under the same conditions. (Until 2026-09-28 a large
  `.check/` also delayed every cold load by seconds: the dev server's file watcher walked it —
  [KNOWN_ISSUES TOOL-16](../ai/KNOWN_ISSUES.md#tooling-and-harness).) The first load of a
  harness run is **cold** (fresh profile, empty shader
  cache); add a `goto` to the same URL to measure a warm reload. Starfall Vale measured
  4.0–4.4 s cold and 2.4–2.5 s warm in the final verification; 5.7 s cold in the readiness example
  above on a busier GPU.
- **Leaks:** `renderer.info.memory.geometries` / `.textures` and the program count must return to
  the same numbers after repeated open / close cycles (the editor reviews used 4 open cycles and
  50 × undo / redo bursts).

### 9.7 Discipline

- Compare **interleaved** before / after runs (A, B, A, B) on the same machine state.
- Record the conditions with the numbers: resolution, render scale, governor on or off, camera
  spot and hour, whether the GPU was shared.
- Measure at fixed teleports and times (`__game.teleport(x, z)`, `__game.setTime(h)`); the
  resolution governor and wandering villagers otherwise change the scene between runs.

---

## 10. Screenshot review practice

Agents judge the look by reading the PNGs (an image-capable Read tool shows them). What worked
during the build:

- **Name shots by content** (`t1720_golden`, `night_long_pier_end`) and keep a fixed set of
  positions, hours and weathers per area so runs are comparable.
- **Cover the time of day and weather grid** for visual work: dawn 6.5, midday 12.5, golden hour
  17.2, dusk 18.9, night 22.5; clear, rain, snow. Several of the worst art bugs only showed at one
  hour (dusk darker than night; the lake at golden hour).
- **Cover the camera range:** zoom 18 and 42, yaw ±60°, map edges and corners (look for voids,
  sky gaps, orange fog, the player hidden or out of the DOF band).
- **Check more than one resolution** when UI is involved: 1280 × 720, 1600 × 900, 1920 × 1080,
  2560 × 1440, and 640 × 360 for overlap.
- **Crop and zoom** when judging pixels (`__postfx.zoom(x, y, factor)` in the PostFX sandbox;
  otherwise crop the PNG), and compare crops side by side.
- **Look for the known failure modes:** near-black cliff faces, blown-out sprites or white hair
  blooming, muddy red-brown shadows, flat lavender water, fog washing the frame, blurred player,
  UI overlapping, text clipped, lantern glass lit at noon, bokeh flicker between frames.
- **Numbers help:** mean luminance per shot, share of dark pixels and clipped highlights (the art
  reviewers kept a small stats script), before / after montages.
- **A/B live:** change a parameter in an `eval` (`__game.postfx.settings.bloom.threshold = 1.2`,
  `__game.lighting…`) and shoot both variants in one run before touching code.
- **Freeze a combat moment:** real-time fights never repeat, so shoot them in stepped mode —
  `c.seed(n); c.reset(); c.god(true)`, place the player, `c.wake(…)`, then step one frame at a time
  (`c.step(1)`, with `aim` / `press` in between) until a condition holds (a wind-up, a marker, a few
  damage numbers) and leave the loop stopped (`__game.engine.stop()`) for the `shot`; restart it
  with `engine.start()`. DOM banners and bars animate on the wall clock, so add a real `wait`
  after an intro before the frame you shoot. The combat screenshots in `docs/assets/screenshots/`
  were taken this way at 1280 × 720 before the pixel UI.
- **Documentation screenshots** (`docs/assets/screenshots/*.jpg`, re-taken for the pixel UI on
  2026-10-10): shot from the real game with the harness at its default 1600 × 900 (the party
  frames with `party.cinderwatch.json` at 1280 × 720, as its row says), `--fonts=local`, each view
  set up by an `eval` that turns the resolution governor off (`game.resolution.enabled = false`,
  `engine.renderScale = 1`), stops the clock (`lighting.timeSpeed = 0`), sets the hour and
  weather (`__game.weather.setWeather(name, { instant: true })`),
  teleports, snaps the rig and waits ≈ 2.5 s (a region's banner shows on the first entry: wait
  ≈ 5 s to shoot without it). Titles: a run with `--query=` (no `autostart`), shot ≈ 3.5 s after
  `mode` turns `title`, then `{ "press": "Space" }` into play. Other languages: the same with
  `--lang=ja` / `zh`, saved as `<name>-ja.jpg` / `<name>-zh.jpg`. Read every PNG, then save
  1280 × 720 JPEGs at quality 84 under the same file names (links stay valid) and run
  `npm run docs:check`.

---

## 11. Visual regression techniques used in this project

Screenshots of the game are never pixel-identical between runs — villagers wander, particles,
wind, the windmill and the clock move. These techniques made "nothing changed" provable.

### 11.1 World fingerprint

Hash the static content of the built world. This compact version was checked for this page (two
runs produced identical `lights`, `colliders` and `meshes`):

```json
{ "eval": "(() => { const g = window.__game, W = g.world; const r = (v) => Math.round(v * 1000) / 1000; const h = (s) => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(16); }; const lights = W.lights.map((l) => [l.light.position.toArray().map(r), l.light.color.getHexString(), l.light.distance].join()); const cols = W.tileMap.colliders.filter((c) => !c.dynamic).map((c) => c.type === 'circle' ? `c${r(c.x)},${r(c.z)},${r(c.r)}` : `b${r(c.minX)},${r(c.maxX)},${r(c.minZ)},${r(c.maxZ)}`); const meshes = []; W.root.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.getAttribute('position'); let s = 0; if (p) for (let i = 0; i < p.count; i++) s += p.getX(i) + 2 * p.getY(i) + 3 * p.getZ(i); o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements; meshes.push(`${o.material?.name ?? ''}|${p ? p.count : 0}|${Math.round(s)}|${r(e[12])},${r(e[13])},${r(e[14])}`); }); meshes.sort(); const s = g.state(); return JSON.stringify({ lights: `${lights.length}:${h(lights.join('|'))}`, colliders: `${cols.length}:${h(cols.join('|'))}`, meshes: `${meshes.length}:${h(meshes.join('|'))}`, interactables: W.interactables.length, drawCalls: s.drawCalls, triangles: s.triangles, programs: g.engine.renderer.info.programs.length }); })()" }
```

**Emberfall baseline** (2026-10-16, at `822ce4c` and `9d3dda8`, after `teleport(19.5, 24.2)` at
17.2 h): `lights 12:b5a82211`, `colliders 151:f9600382`, `meshes 100:5862b16`, `interactables 11`,
`programs 57`, draw calls 233, triangles 336,532. The mesh hash moved somewhere after `bd3aa62`
(2026-10-10: `meshes 100:c800aee1`, draw calls 230, triangles 336,530 — the same in English,
Japanese and Chinese: the UI is DOM) and before `822ce4c`, which changed only audio; the commit that
moved it was not pinned down. The lights and colliders are unchanged. Earlier baselines (`584fbc5`, `8ae4ad8`: `colliders
150:55d60d2f`, `meshes 100:82b0b920`) predate the stall and crate colliders and the world changes
of 2026-10-07. (The hash is printed unpadded: `5862b16` is `0x05862b16`.)
Draw calls (229–233) and triangles vary by a few between runs because of particles and birds; the
hashes must not. The
same runs showed the program count staying at 57 after T (time), R (weather), N (world map, opened
and closed) and P (photo mode on and off). `colliders` counts only static colliders (the
villagers' `dynamic` ones move).

The build workflows used a longer version of the same idea (per
light seeds and flicker, emitters, NPC definitions, critter spawns, walk surfaces, god rays, camera
bounds, audio mix) with a comparison script that also checked *order*; it proved the Emberfall →
JSON conversion and every big-level change exact for the small levels.

### 11.2 Frozen-frame image diffs

Freeze the world, remove the noise, then compare PNGs:

```json
[
  { "eval": "__game.setTime(17.2); __game.teleport(20, 19.4); 'ok'" },
  { "wait": 1500 },
  { "eval": "__game.engine.time.timeScale = 0; __game.postfx.settings.grade.grain = 0; __game.particles.object.visible = false; 'frozen'" },
  { "wait": 500 },
  { "shot": "plaza_frozen" }
]
```

`timeScale = 0` stops `uTime`, animation, wind, villagers and the clock; grain and particles are the
remaining per-frame noise. A small Node helper computes the mean absolute RGB difference per PNG
pair (save it as `.check/tools/imgdiff.mjs`, which is gitignored, or promote it into `tools/`):

```js
// node .check/tools/imgdiff.mjs <dirA> <dirB>  — mean absolute RGB difference (0–255) per PNG pair
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const [A, B] = process.argv.slice(2);
const executablePath = [process.env.CHROME_PATH,
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && fs.existsSync(p));
const browser = await puppeteer.launch({ executablePath, headless: 'new' });
const page = await browser.newPage();
const url = (f) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
for (const f of fs.readdirSync(A).filter((n) => n.endsWith('.png'))) {
  if (!fs.existsSync(path.join(B, f))) continue;
  const r = await page.evaluate(async (a, b) => {
    const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const c = Object.assign(document.createElement('canvas'), { width: ia.width, height: ia.height });
    const x = c.getContext('2d');
    x.drawImage(ia, 0, 0); const da = x.getImageData(0, 0, c.width, c.height).data;
    x.drawImage(ib, 0, 0); const db = x.getImageData(0, 0, c.width, c.height).data;
    let sum = 0, big = 0;
    for (let i = 0; i < da.length; i += 4) {
      const d = (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2])) / 3;
      sum += d; if (d > 40) big++;
    }
    const n = c.width * c.height;
    return { mean: +(sum / n).toFixed(2), over40: +((100 * big) / n).toFixed(2) };
  }, url(path.join(A, f)), url(path.join(B, f)));
  console.log(`${f.padEnd(32)} mean ${r.mean}  pixels >40: ${r.over40}%`);
}
await browser.close();
```

**Noise floor, measured for this page** (two runs of the same code, Emberfall plaza):
unfrozen mean 5.5–6.6 with 2.3–3.1 % of pixels differing by more than 40; frozen mean 0.37–0.45
with ~0.07 %. The build reports quote run-to-run means of 3–22 unfrozen (the elder dialog shot
depends on where the wandering elder stood) and 0–0.23 frozen, where the remaining differences
were villagers that had walked before the freeze. A real change shows up well above these floors,
and the heat map of differing pixels tells you where.

### 11.3 Exactness checks in the editor

The editor's 3D preview updates incrementally, so it carries its own proof: `P.fingerprint()` and
`P.exactCheck()` in [`editor_perf.helpers.js`](../../sandbox/editor_perf.helpers.js) compare the
current scene (terrain meshes, water mesh, shore texture bytes, every prop) with a forced full
rebuild. `editor_perf.json` runs it after every stroke series; it must report *identical*.
Refactors of `TileMap` were checked the same way: geometry attributes, indices, materials and
height queries bit-identical at chunk sizes 64, 32 and 16.

### 11.4 Byte-level data checks

- Level round trip: [§8.3](#83-checks-outside-the-browser); in the editor, open a level, press
  Ctrl+S, and `git diff public/levels` must be empty.
- Generator determinism: two runs (or a run and the committed file) have the same hash
  (`bfeb767fc9c4a6c61c125eeca4a42a35` md5 for the current `starfall-vale.json`).

### 11.5 Old and new post shaders on one scene render

When a change to a post shader must leave the default look untouched (the cinematic stage,
2026-10-15: the grade's `CINEMATIC` blocks and the bokeh sprites' `uSquash`), compare the shaders
themselves, not two runs of the game — two scene renders already differ in a few half-float
values.

1. In the running page (Emberfall, the default look), freeze the game
   (`engine.time.timeScale = 0`) and, in one synchronous eval, render the scene **once** into
   `postfx.sceneTarget` as `PostFX.render` does.
2. Run the rest of the chain by hand on that render — `_renderDof(false)`, `_updateBloom()`,
   `_bloom.render(renderer, null, _hdrRT, 0, false)`, `_output.render(renderer, _ldrRT, _hdrRT)`,
   `_updateGrade(_gradeMat)`, `_blit(_gradeMat, null)` — and read the frame back
   (`gl.readPixels`), and the half-float stages if wanted (`readRenderTargetPixels`). `postfx._time`
   holds still inside the call, so the grain seed is the same in every run.
3. Swap the old fragment sources (`git show HEAD:<file>`, fetched into the page) into the same
   materials (`material.fragmentShader = old; material.needsUpdate = true`), run step 2 again on
   the same render, then swap back; interleave new, old, old, new, new.
4. **Warm first:** draw the chain a few times with each program before comparing. A newly
   compiled program's first draws can differ from its later ones by 1 LSB in a few bytes (the
   driver), with the same source.

Measured for the cinematic stage at 1600 × 900, in four scenes (day, noon, dusk, night): 0 of
5,760,000 bytes differ between the old and the new shaders, every half-float stage bit-identical,
and new against new and old against old 0 bytes too; a control (`uSquash` 1.6) changed up to
666 k bytes, so the comparison sees real changes.

---

## 12. Pre-commit verification checklist

Run what matches your change; "clean" means 0 page errors, 0 console errors, 0 warnings, 0 failed
requests (`--strict` makes the exit code say so: 0 only when all four are zero and no eval threw).

**Every change**
- [ ] `npm run typecheck` reports 0 errors in both programs ([§8.4](#84-the-type-check)).
- [ ] `npm run build` succeeds.
- [ ] `npm run check -- --page=game.html --out=pre_game --wait=6000` is clean and the screenshot looks right.
- [ ] `npm run check -- --page=editor.html --query=open=emberfall --out=pre_editor --fps=0` is clean.
- [ ] `git status`: no temporary levels in `public/levels/`; untracked local levels (if any) untouched and not staged.

**Engine module**
- [ ] The module's sandbox page and its action script(s) are clean; screenshots reviewed.
- [ ] Emberfall fingerprint unchanged ([§11.1](#111-world-fingerprint)) unless the change is meant to alter the world.
- [ ] Shader program count unchanged after load and after cycling time (T) and weather (R).
- [ ] Draw calls ≤ ~300 at the default camera; GPU minima not worse (interleaved A/B).

**Rendering / look**
- [ ] Shots at dawn, midday, golden hour, dusk and night, plus rain and snow, at a few spots.
- [ ] Frozen-frame diffs against the previous build where the change should be invisible.

**Level format, catalog or storage**
- [ ] Round trip byte-identical for every shipped level ([§8.3](#83-checks-outside-the-browser)).
- [ ] Open + Ctrl+S in the editor leaves `git diff` empty.
- [ ] `npm run level:check -- <level>` for a level you changed in the editor: no new errors or warnings.
- [ ] `sandbox/game_levels.html` cases run with only their intended warnings (`case=hostile` with
      its script: exit 0, 0 console errors).
- [ ] After touching the dev-server level API (`tools/vite-level-api.js`): `npm run api:test` passes.
- [ ] After touching the resolution governor (`ResolutionGovernor.js`) or PostFX's timer
      (`GpuTimer`, `enableTimings`, `takeTimingsWindow`): `npm run governor:test` passes, and
      `sandbox/governor.json` run **alone** on the GPU on Aurelis, Emberfall, Cinderwatch Pass and a
      title at 1600 × 900 and 1920 × 1080 exits 0 with `--strict` (no step in any tour, +20 ms
      stepping within 6 s, back to 1 after each overload, no step on CPU-bound frames or at 30 Hz);
      after a change to its thresholds, `RULE` in `governor_check.js` and the literals in
      `tools/test-governor.mjs` change with the docs; other levels' fingerprints with the governor
      pinned off are unchanged.
- [ ] After touching the launcher (`index.html`, `tools/vite-launcher.js`, `src/launcher/`), the
      level / campaign fields it lists or a page it links to: `sandbox/launcher.json` clean (also
      with `--base=project`).
- [ ] After touching a URL a page loads (an HTML `src`, a `fetch`, a dynamic `import`, `BASE_URL`,
  `base` in `vite.config.js`): the page with `--base=project`, and after `npm run build` with
  `--dist --base=project` — 0 failed requests.
- [ ] After touching the level checks (`tools/lib/levelcheck.mjs`, `StoryStates.js`, `storyExclusive`): `npm run level:test` passes, and `npm run level:check` on the six shipped levels, `--campaign=ferrymans-lantern` and `--campaign=vanquish-the-evil-dragon` reports what it did before (or only the intended change); `node tools/make-vanquish-the-evil-dragon.mjs --check` (it runs `checkLevel` strictly, with the set pieces' colliders of `tools/lib/levelgen.mjs`).
- [ ] `node tools/make-starfall-vale.mjs --check` passes: the file matches byte for byte (or regenerate it deliberately).

**Editor**
- [ ] Relevant `editor_shell.*.json` suites and `editor3d.app.actions.json` clean.
- [ ] `editor_perf.json`: strokes at the display rate and the exactness check *identical*.
- [ ] Play-test (F5) opens the level in the game (`editor_shell.playtest.json`).

**Combat**
- [ ] `combat.peaceful.json` clean (the peaceful levels stay combat-free, programs 57 / 59).
- [ ] The combat scripts of [§8.2](#82-scripted-suites) for the area you touched; `combat.programs.json` and `combat.perf.json` alone.
- [ ] Gameplay changes: `combat.play.json` (or `.fast`) still passes; compare its `summary` line with the previous run and say why the digest moved. Audio changes: `combat_audio.actions.json`.
- [ ] Balance changes on Cinderwatch Pass (its enemy table in `tools/make-cinderwatch-pass.mjs`, `ENEMY_DEFS`, `scaledDef`): the level is balanced for a party of four, so re-run the bot with the party (its default: `combat.play.json` / `.fast` and `combat.play.human.json`) and compare the digests and `report()`'s `zones` / `party` with the previous run; a solo run (`start({ party: false })`) for the report; `combat.boss.json` / `combat.boss.cw.json` alone (the greedy floor); `party.combat.json`; the generator's `--check` (rule 15, the start-spot density; rule 16, the banners' `Lv` against the packs).
- [ ] After a change to a plain sprite sheet: `sprite_art.html?mode=hashes` re-taken into `sandbox/sprite_art.hashes.json` in the same commit.
- [ ] `node tools/make-cinderwatch-pass.mjs --check` passes.
- [ ] After touching the combat core's set-piece additions (the ambient step, `besiege`, `swarm`, the status effects, taunt, ward, `respawn: false`, `strike`, the sky dragons, `fallen`; [COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon)): `combat.vq.json` and `fix_core.fallen.json` with `--strict`, and the regression set above unchanged — `combat.peaceful.json`, `combat.fight.json`, the bot's digest `978c16d7`, `party.combat.json`'s `f63d48d7` (`beacde39` / `ee08f9ab` before 2026-10-21, KNOWN_ISSUES COMBAT-26), `sprite_art.combat.json` (the FX atlas's base region `58faf4d5`).

**Big-level systems**
- [ ] Emberfall, sample-hamlet and brightwater-crossing: draw calls, triangles and light lists identical to before.
- [ ] Starfall Vale: draw calls at several town spots, load time, program count, night light pool (every lamp within ~9 units lit).
- [ ] Gildhaven: `gildhaven.tour.json` clean (≤ 300 calls at every view, programs at load = programs after the tour) and `gildhaven.shadows.json` clean (the shadow primer); `node tools/make-gildhaven.mjs --check` passes.

**Campaigns** (after touching `Game` init / `swapLevel`, `World`, combat setup or teardown, `src/game/campaign/`)
- [ ] `campaign.travel.json`, `campaign.title.json` and `story.play.json` clean: no errors or warnings, the program count steady after every arrival and every story change, `state().story.errors` 0.
- [ ] After touching `swapLevel`, `World.attach` / `detach`, the weather or the travel policy: `campaign.interior.json` and `campaign.interior.big.json` exit 0 (the two expected `could not enter` errors of the failure tests aside).
- [ ] After touching the story runtime, `World` story groups, `LightPool.setHidden` or the story UI: `story.presence.json`, `editor_shell.story.json`, `story_ui.json`, `combat.peaceful.json`, and the fingerprints of the small levels with [`sandbox/fingerprint.json`](../../sandbox/fingerprint.json) (no `story`, no `journal` binding, the same numbers as before; it waits up to 60 s for `loadMs` and `__game.world`, run it with `--wait=0`).
- [ ] After touching the party UI (`PartyPanel`, `PartyFrames`, `party.css`, `UI.usePartyUI`, the maps' `party` dots): `party_ui.json` in both variants at 1600 × 900, 1280 × 720 and a short window (1366 × 640 or 1280 × 600), `story_ui.json`, `ui.actions.json`, and the Emberfall fingerprint with [`sandbox/fingerprint.json`](../../sandbox/fingerprint.json) (no party node, rule or module; the same numbers as before).
- [ ] `node tools/make-ferrymans-lantern.mjs --check` and `npm run level:check -- --campaign=ferrymans-lantern` pass.
- [ ] After touching rooms, furniture, `World.attach` / `detach`, the travel policy or Emberfall itself: `node tools/make-emberfall-interiors.mjs --check`, `npm run level:check -- --campaign=emberfall-interiors` (0 errors; the town's 39 warnings are Emberfall's own) and `campaign.open-doors.json` exit 0 — and read its room screenshots.
- [ ] After touching the story language, story files or the story / campaign checks (`StoryCondition.js`, `StoryScript.js`, `StoryFormat.js`, `StoryChecks.js`, `Travel.js`, `CampaignFormat.js`, `tools/lib/campaigncheck.mjs`): `npm run story:test` passes (extend it with the new behaviour).
- [ ] After touching the story's party commands (`party …`, `party:<who>`, `StoryRunner` presence / talk, `StoryState.party`): `npm run story:test` and `sandbox/party.story.json` clean.
- [ ] After touching the party core (`Party`, `PartyMember`, the party's wiring in `Game`): `sandbox/party.follow.json`, `party.follow.review.json`, `party.follow.combat.json` and `party.follow.campaign.json` clean, `party.story.json`, the Emberfall fingerprint (57 programs, no `state().party`) and the combat bot's digest (`combat.play.fast.json`; the bot plays beside the party it recruits, so a party change can move it). After touching the companions' combat (`MemberCombat`, `src/game/party/rules.js`'s `ALLY` / `KIT` / `VQ_AI`) or their sheets and weapons: `party.combat.json` (digest `f63d48d7`), `party.vq.fight.json` (digest `c690fe24`), `party.vq.sheets.json` (the 218 hashes of the sheets from before the heroes) and the campaign probes `fix_party.waves.json` / `fix_party.boss.json` compared with the previous run ([§8.2.1](#821-vanquish-the-evil-dragon)).
- [ ] After touching Cinderwatch's party demo (Sela, Sister Ilse, Rook, their talk scripts, `ev_sela_lip` / `ev_sela_caldera` / `ev_rook_ruins` / `ev_ilse_caldera` in `tools/make-cinderwatch-pass.mjs`): the generator's `--check` (its `coverage()` wants a villager who joins as each class), `npm run level:check -- cinderwatch-pass` (0 errors, no `story:` line), `sandbox/party.cinderwatch.json` clean, `sandbox/i18n.campaign.json` in ja and zh after a text change (0 misses), the combat bot's digest (its `join` tasks recruit all three) and `sandbox/ui_art.json` (its portraits read Sela's spec: re-record those cases if it changed).
- [ ] Single levels unchanged: the fingerprints above and the combat bot's digest.

**Vanquish the Evil Dragon** (after touching the campaign, its generator, or what was built for it — the arid world, the set pieces and villager behaviours, the seven new enemy kinds and the dragons, the swordmaster, the three hero classes, the set-piece story commands, `VanquishAudio.js` and `audio/vanquish/`; the suites: [§8.2.1](#821-vanquish-the-evil-dragon))
- [ ] `node tools/make-vanquish-the-evil-dragon.mjs --check` and `npm run level:check -- --campaign=vanquish-the-evil-dragon` pass (0 errors, 0 warnings); a set-piece type, kind, behaviour or enemy kind added to the catalog makes the generator's `coverage()` fail until the campaign uses it.
- [ ] The campaign's story or levels: the `vanquish.*.json` suites with `--strict` (opening, siege, waves, boss, festival, journey) and `vanquish.tour.json`'s screenshots read; a changed shot: the `fix_author.frames*.json` screenshots.
- [ ] The package's own suites, by its table in §8.2.1; the dragon's and the heroes' balance probes (`dragon.balance.json`, `dragon.lair.balance.json`, `fix_party.waves.json`, `fix_party.boss.json`) compared with the previous run after a balance change.
- [ ] Villagers in the siege or the festival (barks, panic, calm, facing, festival poses): `fix_siege.determinism.json` in en, ja and zh (the same hash in all three; `2bab434c` / `86696ec8` at `aa92fdc` and after the cutscenes' revision of 2026-10-17 — say why it moved), `fix_siege.calm.json`, `fix_siege.relief.json`, `siege.panic.json`.
- [ ] The story's set-piece commands, the camera's framing, the title card or the flash: `story.cine.json`, `story.cine.open.json`, `fix_director.*.json`, `npm run story:test`, and `story.play.json` (the other campaign's story unchanged); the staging round a scene (chapter and area banners, villagers' barks under cards, the focus on a cut, the fallen boss as a look target): `story.banners.json`, `story.cine.cut.json`, `story.chapter.json`, `story.barks.json`, `story.fallen-boss.json`, and `dragon.sky.json` / `dragon.escape.json` for the sky dragon's escape.
- [ ] The Vanquish audio: `npm run vq:test`; `vq_audio.json` with `--strict` (38 checks), `only=cost` alone on the GPU (12) and `only=music&stems=1`; the compare mode against the commit before for a score or instrument change (`vq_audio.compare.json`); the campaign's suites with their music watch; `vq_lazy.json`; `node tools/check-chunks.mjs`; `combat_audio.actions.json` with `--strict` (the peaceful and combat audio unchanged) — [TASK_PLAYBOOKS §30](../ai/TASK_PLAYBOOKS.md#30-change-a-vanquish-score-or-instrument).
- [ ] A hero's combat look (`SwordmasterFx` / `SpectralBlades`, `HolySpellFx`, `IceSpellFx`, `EarthSpellFx` / `RockSpikes` / `WardDome`, their presets and atlas frames, `glowSpots`, `mayFight.js`, the look stages in `CombatSystem`, the hook sites in `PlayerCombat` / `MemberCombat`; [TASK_PLAYBOOKS §31](../ai/TASK_PLAYBOOKS.md#31-improve-or-add-a-combat-effect)): that hero's suites with `--strict` (`combat.sword` / `party.holy` / `party.ice` / `party.earth`, the companions' `.lair`, `.none` — the `.none` ones also with `--dist`, all but `party.ice.none`, TOOL-25), `vq_vfx.stack.json` with its white figures compared with the run before, `combat.hero.json` (determinism `same`), the digests unchanged — `party.vq.fight.json` `c690fe24`, `party.combat.json` `f63d48d7`, the bot `978c16d7` —, `sprite_art.combat.json`, `node tools/check-chunks.mjs` (the game chunk unchanged: a look loads with `import()`), and the screenshots read at noon, golden hour and in the lair at 1280 × 720 and 1920 × 1080 against the commit before ([COMBAT_VFX.md §8](../design/COMBAT_VFX.md#8-how-to-judge-and-measure)).
- [ ] Peaceful and other levels unaffected: the Emberfall fingerprint (57 programs, the same numbers as before; `world.flames` null — no burning house or set-piece fire) and `combat.peaceful.json`.

**The Bells of Evermere** (after touching the campaign, its generator and `tools/evermere/`, or what was built for it — the frozen year (`src/game/thaw/`, `ThawField.js`, the frost in `Weather.js`, `WeatherLook.js`, `SnowCover.js` and `LevelLook.js`), the seasons and the aurora, the belfries, ships, monuments and smithy, the enemy pack (`packs/evermere/`) and the core's additions of COMBAT.md §30, the bellwarden and the cast's sprite parts, `EvermereAudio.js` and `audio/evermere/`; the suites: [§8.2.2](#822-the-bells-of-evermere))
- [ ] `node tools/make-bells-of-evermere.mjs --check` and `npm run level:check -- --campaign=bells-of-evermere` pass (0 errors; the campaign check 0 warnings); a name the campaign owns (`Owners.js`) added to the catalog makes the generator's `coverage()` fail until the campaign uses it.
- [ ] The campaign's story or levels: `evermere.smoke.json` (alone on the GPU), the lead's (`evermere.{opening,hub,spring,journey}.json`), the regions' and the finale's suites with `--strict`, and `evermere.tour.json`'s screenshots read; then `npm run i18n:keys` and `npm run i18n:check -- --strict --complete`.
- [ ] The thaw, the frost or the level states: the `thaw.*.json` suites (`thaw.timing.json` alone), `frozen_year.smoke.json`, `thaw.campaign.json` and `thaw.stage.json`; the season look: the `seasons.*.json` suites; a prop: `props_ev.gallery.json`, `props_ev.kits.json` and `props_ev.scene.json` against a run on the commit before.
- [ ] The core's additions, a foe, a boss or the bellwarden: that package's suites with `--strict` (`combat.ev.*`, `foes_ev.*`, `guardians.*`, `gullet.*`, `king.*`, `bellwarden.*` with `.none` and `.cast`), its probes compared with the previous run after a balance change, and the digests unchanged — the bot `978c16d7`, `party.combat.json` `f63d48d7`, `party.vq.fight.json` `c690fe24` —, `sprite_art.combat.json` (86) and `party.vq.sheets.json` (218).
- [ ] The audio: `npm run ev:test`, `ev_audio.json` with `--strict` alone on the GPU (`only=cost` alone on the machine), `ev_lazy.json`, `vq_lazy.json`, `npm run vq:test`, `node tools/check-chunks.mjs`.
- [ ] Every other level and campaign unaffected: the list *What must not change* of [§8.2.2](#822-the-bells-of-evermere) (Emberfall 57 programs, Cinderwatch 63, Sunhallow 79, the Wyrmspine 75).

**The sky city** (after touching Aurelis, its generator, or what was built for it — `SkyKit.js` / `SkyKitParts.js` and `src/engine/world/sky/` (the sheen, the floor reflections and the plants among them), the sky textures, `environment.sky` and `normalizeSkyEnv`, `OWNED.skycity`, the viaduct / balustrade / fall / sky-tree routes, the TileMap's `edgeAO`, `SkyLook.js` and the sky post look and light in `Climate.js` / `Weather.js` / `WeatherLook.js`, the lighting's haze, PostFX's scene stage, the sky meadow in `GroundDetail.js`, the dome's uniforms in `Sky.js`, `CameraVistas.js` and the rig's view extras, the title camera's framing and glide and the stage's wiring in `Game.js`; the suites: [§8.2.3](#823-the-sky-city--aurelis))
- [ ] `node tools/make-aurelis.mjs --check` and `npm run level:check -- aurelis` (0 errors, its one warning); a type added to `OWNED.skycity` makes the generator's `coverage()` fail until Aurelis uses it; every other generator's `--check` unchanged.
- [ ] `vista.json` with `--strict` after touching the vistas, the rig, the title camera or `Game._updatePlayCamera`; after moving a vista or placing anything near one, the held-key walks across every vista with a bridge and the hidden-player check (§8.2.3's recommended checks); the props gallery (`sky_props.html`) and `sky_textures.json` (`--strict`) for a builder, a material or a texture — screenshots read at 10 h and at night.
- [ ] On Aurelis: programs at load = after a tour (68; `?look=cinematic` 72), every vista and the title ≤ 300 draw calls (the south-west establishing view, the title and the Arrival the widest), 12 lamps + 4 VFX lights; after a change to the sky look, the plain camera at (108, 56), the title's glide and the hours (Midday, golden hour, night); after a change to a sky material, a transparent effect over a floor or the post chain, the canvas's alpha (255 on every path) and the stage's mask view, and the sheen's or the stage's cost by program stripping against the budgets (≈ 0.4 / 0.8 ms; §8.2.3's recommended checks); after a change to the gold's geometry or shading, `sandbox/sky_gold.json` and the deterministic walks at 1 and 0.7 against the commit before, the governor pinned; a transparent effect over the gold keeps the destination's alpha (the gold's mark).
- [ ] Every other level unaffected: the list *What must not change* of [§8.2.3](#823-the-sky-city--aurelis) (Emberfall 57 programs and its fingerprint, no sky chunk fetched, `game.vistas` null, no scene stage, no haze, the ACES curve and the page's grade, the dome's defaults; Cinderwatch 63; the thaw valley's trees); `node tools/check-chunks.mjs` read on both lines (the static one fails since the sky city, accepted for the proof of concept: KNOWN_ISSUES SKY-02).

**UI and languages** (after touching `src/engine/ui/`, a string table, `public/i18n/`, the fonts or a text the game shows)
- [ ] The component's sandbox suite — `ui.actions.json`, `ui.choice.json` (the dialog's answers), `ui.combat.actions.json`, `story_ui.json`, `party_ui.json`, `title_ui.json`, `map_ui.json`, `ui_art.json` — clean with `--strict` at 1280 × 720, 1920 × 1080 and 1024 × 768, in English and (where it does not compare English text) with `--lang=ja` and `--lang=zh`; the PNGs read against [PIXEL_UI.md](../specs/PIXEL_UI.md); after an intentional art change, `sandbox/ui_art.hashes.json` re-recorded from `__uiArt.hashes()` in en, ja and zh (merged, as its `comment` says).
- [ ] After touching the title card (`TitleCard.js`), the screen flash (`ScreenFlash.js`), the end card, the skill bar's swordmaster slots or the tactics panel's class names: `story.cine.title.json`, `combat.hero.ui.json` and `party.vq.ui.json` in en, ja and zh at the three sizes, and `fix_director.green.json` (the title over the fader, the end card) ([§8.2.1](#821-vanquish-the-evil-dragon)).
- [ ] After touching `DialogBox.js` / `dialog.css` or the `confirm` / `choose` bindings: `ui.choice.json` (en / ja / zh at the three sizes), `ui.actions.json`, `story_ui.json`, `party.answers.json`, `combat.fight.json` (the shop menu) and the bot (`combat.play.fast.json`: every talk's timing moves its digest; `combat.play.human.json` too).
- [ ] In the game: `combat.hud.tour.json` (combat UI), `story.journal.json` (story UI), `party_ui.shots.json` (party UI), and Emberfall / Cinderwatch Pass in the three languages and sizes ([§8.5](#85-languages-and-fonts)); no text over another, nothing clipped.
- [ ] `npm run i18n:check -- --strict --complete` exits 0 (0 errors, 0 warnings, nothing untranslated), `npm run i18n:test` passes; a new UI string has its ja and zh entries.
- [ ] After touching level, campaign or story text, the tables, `ContentKeys.js` / `ContentText.js` / `ContentStrings.js` or a display site: `npm run i18n:keys` (0 problems), `sandbox/i18n.tour.json` on the levels concerned and `sandbox/i18n.campaign.json`, each with `--lang=ja` and `--lang=zh`: 0 misses ([§8.5](#85-languages-and-fonts)). After changing a shipped level's text: the worklist for what is changed or untranslated ([TASK_PLAYBOOKS §26](../ai/TASK_PLAYBOOKS.md#26-translate-or-fix-content-text-with-the-worklist)). *Vanquish the Evil Dragon*'s text lives in its generator (`STORY_MAIN`, `STORY_TEXT`): regenerate, `--check`, then `npm run i18n:keys` and `npm run i18n:check`; its content tables (ja, zh) and its part of `i18n.campaign.json` exist since 2026-10-15.
- [ ] After touching the text keys (`ContentKeys.js`, `TextKeys.js`, `src/editor/textKeys.js`, `ui/keyView.js`, `tools/i18n-keys.mjs`, a generator's `keyLevel`, `TEXT_KEY_FIELDS`): `npm run keys:test`, `npm run i18n:test`, `npm run story:test`, `npm run i18n:keys` (0 problems), the nine generators' `--check`, `editor_shell.textkeys.json` and `game_levels.hostile.json` clean, and `TextKeys.js` still only in the editor's chunk (`npx vite build --outDir <scratch> --emptyOutDir --manifest`, then read `<scratch>/.vite/manifest.json`).
- [ ] The fonts: a run with `--fonts=google` requests only Jersey 10, Jersey 15, Tiny5 and the language's CJK set; `--fonts=google-fail` falls back (`__luminati.fonts.sources` all `local`).
- [ ] The Emberfall fingerprint unchanged (the UI is DOM: draw calls and programs must not move; 57 programs).

**Docs**
- [ ] Contracts, reference pages and `README.md` updated for new behaviour ([contracts/README.md](../contracts/README.md)).
- [ ] `npm run docs:check` passes (every relative link, image and anchor in `docs/`, `README.md`, `CLAUDE.md` resolves); HTML docs rendered with `npm run check -- --page=docs/<file>.html --query= --out=<name> --wait=1000 --fps=0`.
