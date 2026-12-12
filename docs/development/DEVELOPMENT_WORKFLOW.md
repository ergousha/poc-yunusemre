# Development workflow

> **Purpose.** How to work on Luminati day to day: setup, the project layout, running and building,
> the sandbox-first approach for engine work, how levels are edited or generated, the regression
> practice that keeps Emberfall and the level files stable, the git conventions used so far,
> Windows specifics, and how the multi-agent build was organised — with a recipe to run such a
> workflow again.
>
> **Audience:** developers and AI agents starting work on the repository.
>
> **Source of truth:** [`package.json`](../../package.json), [`vite.config.js`](../../vite.config.js),
> [`tools/`](../../tools/) (`check.mjs`, `vite-level-api.js`, `vite-launcher.js`, `make-starfall-vale.mjs`,
> `make-sample-hamlet.mjs`, `make-cinderwatch-pass.mjs`, `make-gildhaven.mjs`, `make-ferrymans-lantern.mjs`,
> `make-emberfall-interiors.mjs`, `make-vanquish-the-evil-dragon.mjs`, `check-docs-links.mjs`), [`sandbox/`](../../sandbox/),
> [`.gitattributes`](../../.gitattributes), [`.gitignore`](../../.gitignore),
> [`.claude/launch.json`](../../.claude/launch.json) and `git log`.
>
> **Related:** [TESTING_AND_VERIFICATION.md](TESTING_AND_VERIFICATION.md) (the harness in depth) ·
> [CONVENTIONS.md](CONVENTIONS.md) · [contracts/README.md](../contracts/README.md) ·
> [ai/AGENT_ONBOARDING.md](../ai/AGENT_ONBOARDING.md) · [ai/TASK_PLAYBOOKS.md](../ai/TASK_PLAYBOOKS.md) ·
> [user/GETTING_STARTED.md](../user/GETTING_STARTED.md)

---

## 1. At a glance

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies (three 0.186.1, vite 8.3.1, puppeteer-core 25.12.0, lil-gui 0.21.0, the `@fontsource` fonts; for the type check typescript 7.0.2, @types/three 0.186.0, @types/node 24.19.0). |
| `npm run dev` | Vite dev server on **http://127.0.0.1:5173** with the level-save API; `/` is the launcher (every campaign and level, the editor), the game is `/game.html`. |
| `npm run build` | Production build of `index.html` (the launcher, its list baked in), `game.html` and `editor.html` into `dist/`; `public/levels/` is copied to `dist/levels/`. |
| `npm run preview` | Serve `dist/` (Vite's default preview port, 4173). |
| `npm run check -- --page=… [--query=… --out=… --script=… --wait=… --fps=… --strict --base=project --dist]` | Headless real-GPU check: errors, evals, fps, screenshots → `.check/<out>/`. The project's "test". Exit 1 on page errors; with `--strict` also on console errors, warnings, failed requests and throwing evals. `--base` serves the project under a sub-path, `--dist` checks the build (`dist/`, through `vite preview`) instead of the sources. |
| `npm run typecheck` | Type-check the JavaScript through its JSDoc (`tsc`, both programs, ~2 s; exit 1 on any error). Nothing is emitted and Vite never type-checks ([CONVENTIONS.md §3.1](CONVENTIONS.md#31-the-type-check)). |
| `npm run docs:check` | Validate every relative link, image and anchor in `docs/`, `README.md` and `CLAUDE.md`. |
| `npm run api:test` | Self-test of the dev-server level API (`tools/test-level-api.mjs`): a throwaway Vite server with only the plugin, on a temporary folder — never `public/`; exit 1 on a failed check ([LEVEL_STORAGE_API §5.5](../specs/LEVEL_STORAGE_API.md#55-self-test)). |
| `npm run level:check -- <level> [--strict] [--routes=<file>]` | Run the generators' level checks on any level file (a name in `public/levels/` or a path) — e.g. after saving a level in the editor. Read-only; exit 1 on errors ([LEVEL_DESIGN_GUIDE §14](../design/LEVEL_DESIGN_GUIDE.md#from-the-command-line-any-level)). |
| `npm run level:test` | Self-test of the level checks' story states (`tools/test-levelcheck.mjs`): `checkLevel` on small in-memory levels with `when` / `unless` — overlaps, reachability per state, the wording; exit 1 on a failed assertion ([CAMPAIGN_FORMAT §9](../specs/CAMPAIGN_FORMAT.md#9-checks)). |
| `npm run story:test` | Self-tests of the story language, files and checks, then the runtime on a stub game (`tools/test-story.mjs`, `tools/test-story-runtime.mjs`; 713 + 387 assertions on 2026-10-16). |
| `npm run vq:test` | The structural test of *Vanquish the Evil Dragon*'s six scores in Node (`tools/test-vq-scores.mjs`; 169 checks): the kinds, the low-interval and lane rules, ranges, holds and pedals, the modes, the character guard; a table per section ([audio.md §7](../architecture/modules/audio.md#7-testing-and-offline-rendering)). |
| `node tools/check-chunks.mjs` | The build's chunks around Vanquish's audio: builds with a manifest into a scratch folder and checks that `VanquishAudio.js` stays a chunk of its own, imported only dynamically, and that the game chunk stays within its budget (≤ 369.31 kB). |
| `npm run i18n:check` | The content tables (`public/i18n/`) against what the data shows: untranslated, changed, orphans, texts with no key, markup; one key with two Englishes and a table that is not version 3 are errors (`tools/check-i18n.mjs`; [I18N.md §4.7](../specs/I18N.md#47-checker-worklist-and-exchange)). |
| `npm run i18n:test` | Self-test of the tables, lookup chain, extractor, checker, worklist and PO (`tools/test-i18n.mjs`; 314 assertions). |
| `npm run i18n:keys -- [<file\|campaign> …] [--check\|--assign\|--fix]` | The text keys of level, campaign and story files (`tools/i18n-keys.mjs`): `--check` (the default; nothing named: the shipped tree) lists missing, stray and repeated keys and keys with two Englishes; `--assign` keys keyless texts; `--fix` splits a copy edited apart. Never writes a generated file ([TASK_PLAYBOOKS §28](../ai/TASK_PLAYBOOKS.md#28-key-a-new-level-or-campaign)). |
| `npm run keys:test` | Self-test of the text keys (`tools/test-text-keys.mjs`; 256 checks): the library, the cleaners, the extractor's keys and `i18n:keys` on a temp tree. |
| `npm run governor:test` | Self-test of the resolution governor's decision on synthetic frames (`tools/test-governor.mjs`; 48 scenarios, < 1 s): the documented defaults asserted as literals and the options honoured; frames keeping 60 fps never step, an overload whose late frames keep the GPU busy steps down after 2 s and climbs back in 20 counted windows a step on the median (also out of a deep downclock and right at the projection's bar at 0.9, never into an overload), windows without timer data neither count nor reset, late frames the GPU is not busy across (CPU-bound, a 30 Hz cadence, another app) do not step, the gate's boundary at `busyShare` and `slowMs` as the down-step's own bar, a hand-back starts afresh (also from the slider's off-grid scales), three known limitations pinned (KNOWN_ISSUES REN-17, REN-19, REN-20); the in-game check is `sandbox/governor.json` (alone on the GPU). |
| `node tools/make-starfall-vale.mjs` | Regenerate and validate `public/levels/starfall-vale.json` (128 × 128); `--check` writes nothing and exits 1 unless the file matches byte for byte. |
| `node tools/make-gildhaven.mjs` | Regenerate and validate `public/levels/gildhaven.json` (the 128 × 128 town); `--check` writes nothing and exits 1 unless the file matches byte for byte. |
| `node tools/make-ferrymans-lantern.mjs` | Regenerate the demo campaign `public/campaigns/ferrymans-lantern/` (`campaign.json` + five level files), checked as a whole (`checkCampaign`) before writing; `--check` compares all six files. |
| `node tools/make-emberfall-interiors.mjs` | Regenerate the rooms demo `public/campaigns/emberfall-interiors/` (`campaign.json`, the town read from `public/levels/emberfall.json`, ten rooms), checked as a whole before writing; `--check` compares all twelve files. |
| `node tools/make-vanquish-the-evil-dragon.mjs` | Regenerate *Vanquish the Evil Dragon* `public/campaigns/vanquish-the-evil-dragon/` (`campaign.json`, `levels/sunhallow.json`, `wyrmspine.json`, `sunhallow-festival.json`, `story/main.json`, `story/dialogue.story`; ≈ 3 s): each level checked strictly (`checkLevel` with its own path tiles and the set pieces' colliders), `coverage()` of every set-piece name, then `checkCampaign`; it writes nothing on an error. `--check` writes nothing and exits 1 unless all six files match byte for byte; `--out=<folder>` writes elsewhere; `--force` writes despite errors (for inspection; exit 1); `--ascii=<level>` also prints that level's tiles and heights (`sunhallow`, `wyrmspine`, `sunhallow-festival`; pair it with `--check` or `--out=`, or it writes); `--quiet` prints only the verdict ([its page](../design/campaigns/vanquish-the-evil-dragon.md)). |
| `node tools/make-sample-hamlet.mjs` | Regenerate `public/levels/sample-hamlet.json` (Willowmere). `--out=<path>` writes elsewhere; `--check` writes nothing and exits 1 unless the file matches byte for byte. |

---

## 2. Setup

- **Node.js** — the project was built with Node 24 (npm 11). It needs a version that runs Vite 8
  and supports `import.meta.dirname` (used in `vite.config.js`).
- **A Chromium browser for the harness** — Chrome or Edge in a standard Windows location, or set
  `CHROME_PATH` to any Chrome / Chromium / Edge executable
  ([TESTING_AND_VERIFICATION.md §3](TESTING_AND_VERIFICATION.md#3-how-the-harness-works)).
- **A GPU with WebGL2.** The performance target is 60 fps at 1600 × 900 on a GTX 1060-class GPU,
  [the reference hardware](../architecture/PERFORMANCE.md#reference-hardware).
- `npm install`, then `npm run dev` and open http://127.0.0.1:5173/ (the launcher: every
  campaign and level with Play and Edit links), `/game.html` (the game), `/editor.html` (the level
  editor), `/sandbox/` (module test pages) or `/docs/` (this documentation's HTML pages).

There is no environment configuration, no backend, no database and no secret. Everything the game
shows is generated at runtime.

---

## 3. Project layout

```
.
├─ index.html                  the launcher: campaigns, levels, editor links (no script; list by tools/vite-launcher.js)
├─ game.html                   game page: loading screen, #app, boots src/main.js
├─ editor.html                 level editor page: boot splash, boots src/editor/main.js
├─ src/
│  ├─ main.js                  game entry: resolves ?level=, shows load errors, exposes window.__luminati
│  ├─ globals.d.ts             types of the window.__* hooks (type check only; folders add a types.d.ts)
│  ├─ engine/                  the engine (public API: engine/index.js), ~28 k lines
│  │  ├─ constants.js · utils/math.js · render/GlobalUniforms.js     shared foundation files
│  │  ├─ core/  audio/  render/  pixel/  sprite/  fx/  lighting/  world/  level/  ui/
│  ├─ game/                    the game layer: Game, World, Player, Npc, Critters, Weather, dialogue, combat/, campaign/ …
│  ├─ editor/                  the level editor: EditorApp, EditorState, tools/, map2d/, viewport3d/, ui/ (~16 k lines)
│  └─ launcher/launcher.css    the launcher's styles (the sandbox gallery's look)
├─ public/levels/*.json        shipped levels (served as /levels/<name>.json, copied into dist/)
├─ public/campaigns/<c>/       campaigns: campaign.json + levels/<id>.json
├─ sandbox/                    per-module test pages (*.html + *.js), action scripts (*.json), test helpers (~12.6 k lines)
├─ tools/
│  ├─ check.mjs                the headless check harness (npm run check)
│  ├─ typecheck.mjs            the type check (npm run typecheck); tools/tsconfig.json = the Node program
│  ├─ vite-level-api.js        dev-server plugin: GET/PUT/DELETE /api/levels
│  ├─ vite-launcher.js         Vite plugin: writes the launcher's list into index.html (each dev request; once in a build)
│  ├─ make-starfall-vale.mjs   deterministic generator + validator for starfall-vale.json
│  ├─ make-sample-hamlet.mjs   generator for sample-hamlet.json
│  ├─ make-cinderwatch-pass.mjs  generator + validator for cinderwatch-pass.json (the combat level)
│  ├─ make-gildhaven.mjs       generator + validator for gildhaven.json (the 128 × 128 town)
│  ├─ make-ferrymans-lantern.mjs  generator of the demo campaign (checked with lib/campaigncheck.mjs)
│  ├─ make-emberfall-interiors.mjs  generator of the rooms demo (Emberfall + ten rooms; checkCampaign)
│  ├─ make-vanquish-the-evil-dragon.mjs  generator of Vanquish the Evil Dragon (strict checkLevel, coverage, checkCampaign)
│  ├─ lib/levelgen.mjs         helpers shared by the generators (grids, placers, keyLevel, the set pieces' colliders)
│  ├─ lib/levelcheck.mjs       the level checks (checkLevel): make-gildhaven, make-emberfall-interiors, make-vanquish-the-evil-dragon, check-level.mjs
│  ├─ lib/campaigncheck.mjs    the campaign checks (checkCampaign): the campaign generators, check-level.mjs --campaign
│  ├─ check-level.mjs          the level checks on any level file (npm run level:check)
│  ├─ test-story.mjs           the story system's self-test (npm run story:test)
│  ├─ test-levelcheck.mjs      the level checks' self-test: story states (npm run level:test)
│  ├─ test-vq-scores.mjs       Vanquish's six scores' structural test (npm run vq:test)
│  ├─ check-chunks.mjs         the build's chunks around Vanquish's audio (node tools/check-chunks.mjs)
│  ├─ test-level-api.mjs       the level API's self-test (npm run api:test)
│  ├─ check-i18n.mjs           the content tables' checker (npm run i18n:check; lib/i18n.mjs)
│  ├─ i18n-keys.mjs            the text keys of level / campaign / story files (npm run i18n:keys)
│  ├─ i18n-worklist.mjs        translators' worklists: write (JSON / PO), --merge, --prune, --init
│  ├─ test-i18n.mjs            the content-text self-test (npm run i18n:test)
│  ├─ test-text-keys.mjs       the text keys' self-test (npm run keys:test)
│  ├─ test-governor.mjs        the resolution governor's self-test (npm run governor:test)
│  └─ check-docs-links.mjs     docs link / image / anchor checker (npm run docs:check)
├─ docs/                       this documentation; docs/contracts/ holds the binding contracts (LEVEL_EDITOR.md, COMBAT.md, …)
├─ ARCHITECTURE.md             binding engine contract and visual target
├─ README.md · CLAUDE.md       overview · guidance for Claude Code sessions
├─ vite.config.js              dev server 127.0.0.1:5173, level API and launcher plugins, relative three-page build (base './')
├─ tsconfig.json               the type check of src/ + sandbox/ (allowJs, checkJs, noEmit, strict off)
├─ .claude/launch.json         "emberfall" preview server config (npm run dev, port 5173)
├─ dist/                       build output (gitignored)
├─ .check/                     harness output: screenshots + report.json per --out (gitignored)
└─ node_modules/.vite-check/   Vite dependency caches of running harness checks (each run deletes its own)
```

Module-by-module detail: [architecture/OVERVIEW.md](../architecture/OVERVIEW.md) and
[architecture/modules/](../architecture/modules/README.md).

---

## 4. Running and building

### 4.1 Dev server

`npm run dev` serves the whole project root, so every page and module is reachable:

| URL | Page |
| --- | --- |
| `/` or `/index.html` | The launcher: every campaign (`public/campaigns/<c>/campaign.json`) and level (`public/levels/*.json`) with Play and Edit links, the editor, the sandboxes and these docs. A plain English page without script; `tools/vite-launcher.js` writes the list on every request (a level the editor saves shows on the next reload) and names a file it cannot list in a *Not listed* note. It takes no query. |
| `/game.html` | The game; Emberfall by default, title screen first. |
| `/game.html?autostart=1` | Skip the title screen (`?autostart` without a value works too; `autostart=0` does not skip). |
| `/game.html?level=<name>` | Play `public/levels/<name>.json` (`starfall-vale`, `brightwater-crossing`, `sample-hamlet`, `emberfall`). |
| `/game.html?level=local:<slot>` | Play a level stored in this browser; the editor's play-test uses `local:__playtest__`. |
| `/game.html?campaign=<name>` | Play a campaign (`ferrymans-lantern`, `emberfall-interiors`, `vanquish-the-evil-dragon`): its title screen continues the saved journey or starts one (`&new=1` starts over; `&new=1&story=<preset>` starts a new game at a story start preset — *Vanquish the Evil Dragon*'s `wyrmspine`, `lair`, `festival`). |
| `/game.html?look=cinematic` | Play with the cinematic look, a film look (with any `level=` / `campaign=`; [CINEMATIC_LOOK.md](../design/CINEMATIC_LOOK.md)). Without `look` a campaign's own `look` applies (*Vanquish the Evil Dragon* is cinematic); `?look=diorama` turns it off. |
| `/editor.html` | The editor (restores the last layout and offers an autosaved copy). |
| `/editor.html?open=<name>` · `?new` · `?local=<slot>` | Open a project level (`open=<campaign>/<level>`: a campaign's level) · start blank (`new=room`: a room) · open a browser-stored level. |
| `/sandbox/` | Gallery of the module test pages. |
| `/docs/` | This documentation's HTML pages ([`user/shortcuts.html`](../user/shortcuts.html), [`architecture/diagrams.html`](../architecture/diagrams.html)); they also work opened from `file://`. The Markdown files are served as text; read them in an editor or on the repository's host. |
| `/api/levels`, `/api/levels/<name>` | The level API (dev only): list, read, write, delete. Under the server's base like everything else: `npm run dev -- --base=/project/` serves the pages at `/project/…` and the API at `/project/api/levels`. |

Full parameter lists: [specs/INPUT_AND_CONTROLS.md](../specs/INPUT_AND_CONTROLS.md),
[specs/LEVEL_STORAGE_API.md](../specs/LEVEL_STORAGE_API.md) and
[user/GETTING_STARTED.md](../user/GETTING_STARTED.md).

### 4.2 Build and preview

`npm run build` bundles the three pages (`rollupOptions.input`: `launcher` = `index.html`, `game` =
`game.html`, `editor` = `editor.html`; target `es2022`; chunk-size warning raised to 2,000 kB; the
game's entry chunk is `assets/game-*.js`) and copies `public/` — including **every** file in
`public/levels/`, also untracked scratch levels (for example an `untitled.json` saved from the
editor). The launcher's list is written once, from what `public/` holds at build time, into
`dist/index.html` (rebuild after adding a level; the built list has no sandbox or docs links). The
sandboxes and `docs/` are not part of the build.
Bundling takes about half a second to a second (Vite reported 0.37 s, 0.45 s and 1.20 s in three
runs during the documentation pass) and emits the shore worker as a separate asset
(`dist/assets/shoreWorker-*.js`); the largest chunk is ~840 kB (three.js plus the shared engine
code), under the raised 2,000 kB warning limit. Its URLs are relative (`base: './'`: `./assets/…`,
`BASE_URL` `./`), so the same `dist/` works at the site root and under any sub-path
([GETTING_STARTED §5](../user/GETTING_STARTED.md#5-build-and-deploy));
`npm run check -- --dist --base=project` checks it there.

In `npm run preview` (and any static hosting of `dist/`) the level API does not exist
(`apply: 'serve'`): the game still loads `levels/<name>.json`, but the editor cannot save to the
project folder — it offers browser storage and downloads instead. (`vite preview` answers
`/api/levels` with its `index.html` fallback — the launcher —, HTTP 200;
`LevelStorage.hasProjectApi` checks for a JSON content type, so the editor correctly treats the API
as absent.)

### 4.3 Preview tooling

`.claude/launch.json` defines one configuration, `emberfall` (`npm run dev`, port 5173), for
IDE preview panes; it opens `/`, the launcher (the game is `/game.html`). Remember that a game or
editor tab left open in such a pane renders continuously and competes for the GPU with harness
measurements.

---

## 5. The daily loop

```mermaid
flowchart TD
  A["Read: CLAUDE.md, the contract section,<br/>the module reference page"] --> B["Find the code<br/>(module header comments explain the why)"]
  B --> C{"Engine module?"}
  C -- yes --> D["Change it in its sandbox page first<br/>sandbox/(module).html + actions script"]
  C -- no --> E["Change the game / editor / tool"]
  D --> F["npm run check … (0 errors, 0 warnings)"]
  E --> F
  F --> G["Read the screenshots"]
  G --> T["npm run typecheck (0 errors)"]
  T --> H{"Looks, measures and type-checks right?"}
  H -- no --> B
  H -- yes --> I["Regression checks (§8)<br/>Emberfall fingerprint · level round trip · generator"]
  I --> J["Update docs + contracts (additive)"]
  J --> K["Commit (§9)"]
```

1. **Read before editing.** [`CLAUDE.md`](../../CLAUDE.md) (invariants), the contract section for the
   area ([contracts/README.md](../contracts/README.md)), and the module reference page. Every
   source file starts with a header comment that explains its rules — read it.
2. **Make the change** following [CONVENTIONS.md](CONVENTIONS.md).
3. **Check it in the real renderer** with `npm run check` and read the PNGs. Use `--headful` or
   `npm run dev` in a browser when you need to look interactively.
4. **Run `npm run typecheck`** (0 errors) and **the regression checks** that match the change
   ([§8](#8-regression-practice)).
5. **Update the docs** in the same change and commit.

---

## 6. Sandbox-first engine work

Every engine module was built and audited in isolation before any integration
(ARCHITECTURE §6): *each module author creates `sandbox/<module>.html` (+ `.js`) that exercises
the module with raw three.js and the shared foundation files only … A module is not done until its
sandbox renders correctly with zero errors.* Keep working that way:

- **Reproduce in the sandbox first.** It isolates the module from the game's weather, time,
  post-processing and 100+ other meshes, and it loads in a second. The sandbox pages have views and
  query parameters that frame the interesting cases
  ([TESTING_AND_VERIFICATION.md §8](TESTING_AND_VERIFICATION.md#8-sandbox-pages-and-scripted-suites)).
- **Expose a hook** (`window.__<module>`) with setters and self-tests (`runTests()`, `check()`,
  `info()`), and add assertions to the module's action script when you fix a bug — the audits
  added regression evals for their fixes (for example `interruptedResolvedWith` in the UI
  sandbox, `disposeTest()` in the props sandbox).
- **Then check the integration**: the game (`game.html`), the editor preview when the module is
  used there (`editor.html?open=emberfall`), and the big level if performance is involved.
- New module? Create `sandbox/<name>.html`, `sandbox/<name>.js` and `sandbox/<name>.actions.json`,
  and link the page from `sandbox/index.html`.

---

## 7. Working with levels

| Level | Source of truth | How to change it |
| --- | --- | --- |
| `emberfall.json` (48 × 40, 136 objects) | the JSON file itself | In the editor (`editor.html?open=emberfall`, Ctrl+S saves back through the dev API) or by hand in the JSON. NPC `script` ids point to hand-written conversations in `src/game/dialogue.js`. |
| `brightwater-crossing.json` (36 × 28, 68 objects) | the JSON file (built through the editor UI) | In the editor. |
| `sample-hamlet.json` (Willowmere, 28 × 22, 38 objects) | `tools/make-sample-hamlet.mjs` | Edit the script, run `node tools/make-sample-hamlet.mjs`. See the note below. |
| `starfall-vale.json` (128 × 128, 875 objects) | `tools/make-starfall-vale.mjs` | Edit the generator, run it; **never hand-edit the JSON**. To continue it by hand, copy it to a new name first. |
| `gildhaven.json` (128 × 128, 518 objects) | `tools/make-gildhaven.mjs` | The same: edit the generator, run it (`--check` confirms the file is up to date); see [its page](../design/levels/gildhaven.md). |
| `public/campaigns/ferrymans-lantern/` (a campaign: five level files) | `tools/make-ferrymans-lantern.mjs` | The same; the whole campaign is checked before it is written; see [its page](../design/campaigns/ferrymans-lantern.md). |
| `public/campaigns/emberfall-interiors/` (a campaign: the town + ten rooms) | `tools/make-emberfall-interiors.mjs` | The same; its town is read from `emberfall.json`, so an edit to Emberfall needs a re-run; see [its page](../design/campaigns/emberfall-interiors.md). |
| `public/campaigns/vanquish-the-evil-dragon/` (a campaign: Sunhallow 88 × 96, the Wyrmspine 96 × 128, the festival variant; its story files) | `tools/make-vanquish-the-evil-dragon.mjs` | The same — the levels, the story (`STORY_MAIN`, `STORY_TEXT`) and the cutscenes are in the generator; never hand-edit its output (`editor.html?open=vanquish-the-evil-dragon/sunhallow` to look); its generator also covers the set-piece catalog (`coverage()` fails on a set-piece type, kind, villager behaviour or enemy kind it does not use); see [its page](../design/campaigns/vanquish-the-evil-dragon.md). |
| any untracked `*.json` | local scratch levels (e.g. an `untitled.json` saved from the editor) | Do not touch, do not commit. |

Every shipped level and campaign file is **keyed**: each translatable text carries its text key
(`textKeys`, `#line:` tags; [I18N.md §4.2](../specs/I18N.md#42-keys-and-lookup)). The editor and
the generators keep the keys through every edit; never hand-edit a key or tag. After a hand edit of
Emberfall's or Brightwater's text, run `npm run i18n:keys` (`-- --assign <file>` keys new texts;
`--fix` splits a copy whose English now differs) and `npm run i18n:check`
([TASK_PLAYBOOKS §13](../ai/TASK_PLAYBOOKS.md#13-change-an-existing-level)). The interiors
generator fails on a town text without a key: key Emberfall first.

- **Generators are deterministic.** `make-starfall-vale.mjs` validates the level (reachability,
  routes, bridges, stairs, sightlines, coverage, round trip) and writes nothing if a check fails.
  Options: `--out=<path>` (write elsewhere), `--ascii` (print the tile map), `--quiet`, `--force`
  (write a failing level for inspection; still exits 1), `--check` (write nothing; exit 1 unless the
  file matches byte for byte). It runs in under a second. Changing an early scatter rule reshuffles
  every tree placed after it — re-run your checks afterwards. Every generator keys its output
  (`keyLevel`: the keys of its last output at the default path carried over, new ones seeded by the
  file) and fails on any text-key issue.
- **`make-sample-hamlet.mjs`** writes `public/levels/sample-hamlet.json` (`--out=<path>` writes
  elsewhere, relative to the repository root). `--check` writes nothing and compares: exit 0 when
  the file matches byte for byte, else exit 1 saying whether the data or only the key order /
  formatting differs. It pins each object's key order itself and refuses to write unless the output
  round-trips byte-identically, so an unchanged script reproduces the committed file exactly.
- **New levels**: editor *File › New*, build, *Save as › Project folder* → `public/levels/<name>.json`,
  play with `game.html?level=<name>`. Format reference: [specs/LEVEL_FORMAT.md](../specs/LEVEL_FORMAT.md);
  workflow: [user/LEVEL_EDITOR_GUIDE.md](../user/LEVEL_EDITOR_GUIDE.md); design advice:
  [design/LEVEL_DESIGN_GUIDE.md](../design/LEVEL_DESIGN_GUIDE.md).
- **Scripted editor tests can write levels** through the dev API. Delete any temporary level you
  create (`zz-…`, `rv-…` names were used) and check `git status public/levels` before committing.

---

## 8. Regression practice

### 8.1 What to run for which change

| You changed… | Run |
| --- | --- |
| anything | `npm run typecheck`; `npm run build`; the game and the editor clean in the harness; screenshots read |
| an engine module | its sandbox suite; Emberfall fingerprint ([§8.2](#82-emberfall-fingerprint-and-screenshots)); shader-program count; draw calls |
| rendering or look | shots across hours and weather; frozen-frame image diffs where nothing should change |
| the level format, catalog or storage | round trip ([§8.3](#83-byte-stable-level-round-trip)); editor open + Ctrl+S + `git diff`; `sandbox/game_levels.html` cases |
| a generator or anything it imports | determinism and validation ([§8.4](#84-generator-determinism)) |
| big-level code | small levels identical ([§8.5](#85-small-levels-must-not-change)); Starfall draw calls, load time, light pool |
| the editor | the editor suites, `editor_perf.json` exactness, play-test |
| a campaign or its generator | the generator's `--check`; `npm run level:check -- --campaign=<name>`; the campaign's scripted suites (`campaign.*.json`, `story.play.json`; *Vanquish the Evil Dragon*: `vanquish.*.json`) |
| what *Vanquish the Evil Dragon* brought (the arid world, set pieces, the new enemy kinds and the dragons, the swordmaster and the hero classes, the set-piece story commands, its audio) | the package's suites ([TESTING_AND_VERIFICATION.md §8.2.1](TESTING_AND_VERIFICATION.md#821-vanquish-the-evil-dragon)); the campaign's generator `--check`; the regression set — Emberfall's fingerprint, `combat.peaceful.json`, the combat bot's digest, `party.combat.json` |

The complete checklist is in
[TESTING_AND_VERIFICATION.md §12](TESTING_AND_VERIFICATION.md#12-pre-commit-verification-checklist).

### 8.2 Emberfall fingerprint and screenshots

Emberfall is the reference scene: every engine change during the build was checked against it.
Two techniques, both documented with working snippets in
[TESTING_AND_VERIFICATION.md §11](TESTING_AND_VERIFICATION.md#11-visual-regression-techniques-used-in-this-project):

- **World fingerprint** — hashes of the 12 point lights, all static colliders and all 100 world
  meshes, plus interactables and the program count. Current baseline (2026-10-16):
  `lights 12:b5a82211`, `colliders 151:f9600382`, `meshes 100:5862b16`, 11 interactables,
  57 programs (the earlier ones: [TESTING_AND_VERIFICATION.md §11.1](TESTING_AND_VERIFICATION.md#111-world-fingerprint)).
  If a change is not meant to alter the world, these must not change.
- **Frozen-frame screenshot diffs** — `timeScale = 0`, grain off, particles hidden, then a mean
  absolute pixel difference. Two runs of the same code differ by a mean of ~0.4; unfrozen runs by
  ~5–7.

### 8.3 Byte-stable level round trip

Parsing and re-serialising a level must reproduce the file byte for byte:

```bash
node --input-type=module -e "
import fs from 'node:fs';
import { parseLevel, serializeLevel } from './src/engine/level/LevelFormat.js';
for (const f of fs.readdirSync('public/levels').filter((f) => f.endsWith('.json'))) {
  const text = fs.readFileSync('public/levels/' + f, 'utf8');
  console.log(f, serializeLevel(parseLevel(text).level) === text ? 'byte-identical' : 'CHANGED');
}"
```

All six shipped levels print `byte-identical` (re-checked 2026-10-15; the campaigns' level files,
under `public/campaigns/<c>/levels/`, round-trip the same way and are compared byte for byte by
their generators' `--check`). The in-editor version: open a level
(`editor.html?open=emberfall`), press Ctrl+S, and `git diff public/levels` must be empty.

### 8.4 Generator determinism

```bash
node tools/make-starfall-vale.mjs --out=.check/sv.json --quiet \
  && git hash-object .check/sv.json public/levels/starfall-vale.json
```

`git hash-object` prints the blob id of each file; the two lines must be equal. For the committed
file both are `499a8bd382ce98fce59ab5ca3d8e3d826952ccf4` (md5 `bfeb767fc9c4a6c61c125eeca4a42a35`),
re-checked at `8ae4ad8`; the generator ran in 0.8 s. If you changed the generator on purpose, run
it without `--out`, review the diff and the in-game result, and commit the regenerated file with
the generator change.

### 8.5 Small levels must not change

Big-level systems are gated at 64 tiles. After touching them, compare Emberfall, sample-hamlet and
brightwater-crossing before and after at fixed teleports and hours: draw calls, triangles and the
light list must be identical (the build workflows reported e.g. Emberfall 202 / 335,238,
sample-hamlet 138 / 160,850, brightwater-crossing 192 / 222,638 at their comparison spots), and
frozen screenshots must differ only where villagers walked.

### 8.6 Shader programs and hitches

`renderer.info.programs.length` after load (57 Emberfall, 59 Starfall Vale) must not grow while
cycling time (T), weather (R), opening the world map (N) or photo mode (P). A new program at
runtime is a visible hitch.

---

## 9. Git conventions

- **Branch.** Changes land on `master` as finished, verified commits.
- **Line endings are LF.** `.gitattributes` has `* text=auto eol=lf` and `*.png binary`. Some editors
  and tools save files with CRLF on Windows; git normalises them on commit, so diffs stay small. Do not
  commit CRLF-only changes.
- **Ignored:** `node_modules/`, `dist/`, `.check/`, `*.log`. Harness output, ad-hoc scripts and the
  build history all live in `.check/` and are never committed — copy anything worth keeping into
  `docs/`.
- **Never commit untracked local levels** in `public/levels/` or temporary test levels.
- **Commit style** (from the history):
  - Subject: imperative or descriptive summary in sentence case, no trailing period, naming the
    feature area first when useful — `Level editor: apply all review findings; Brightwater
    Crossing showcase level`, `Add CLAUDE.md with commands, architecture and invariants for Claude Code`,
    `Docs: first draft of the docs/ tree (…)`. Subjects run long (up to ~130 characters) rather than
    dropping an area.
  - Body (optional): a blank line, then either short `- ` bullets, one per area (`dadfcd6`,
    `30290d0`, `1643b2c`, `ef71917`, `db41c62`), or one prose paragraph (`807bfe4`, `8e36884`,
    `8ec4849`, `8ae4ad8`), wrapped near 80 columns.
  - Trailer: AI-assisted commits carry a `Co-Authored-By:` line naming the model (for example
    `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`).
  - One commit per completed phase or workflow; an interrupted pass is committed as
    `WIP: … (interrupted … pass)` so the work can be resumed from it (`9dadcf8`). A draft that
    still needs checking says so in the body (`8ae4ad8`: "Fact-checking pending.").

Example (abridged from `db41c62`):

```
Starfall Vale: apply 50 review findings; Starfall night event, sightline and light-pool fixes

- LightPool favours nearby lamps; waterfall burst shaders warmed at load;
  shore bake reused from the worker; editor draw calls 2872 -> 915
- Dawn/dusk grading, lake colour at golden hour, world-map label placement,
  minimap outer ground; docs and README updated

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

Agents inside a parallel multi-agent workflow ([§11](#11-how-the-multi-agent-work-was-organised))
do **not** commit on their own; the orchestrator makes the commits after each workflow.

---

## 10. Windows notes

- **Shells.** On Windows the documented commands run in Git Bash (POSIX syntax: `/dev/null`,
  forward slashes, `$VAR`); PowerShell works too. A path like `D:\code\luminati` appears as
  `/d/code/luminati` in Git Bash. Tools and AI coding agents whose working directory resets between
  calls should use absolute paths.
- **Quote `&` in queries:** `npm run check -- --page=game.html "--query=level=starfall-vale&autostart=1"`.
- **Chrome location.** The harness looks in `C:/Program Files (x86)/Google/Chrome/…` first, then `C:/Program Files/…`, then Edge; override with
  `CHROME_PATH`. It launches Chrome with `--use-angle=d3d11`, so rendering goes through ANGLE /
  Direct3D 11 on the real GPU.
- **Reserved file names.** `con`, `nul`, `prn`, `aux`, `com0`–`com9` and `lpt0`–`lpt9` cannot be
  file names on Windows. `slugify` gives such level names a `-level` suffix and the level API refuses
  them (a review repro once created `con.json`).
- **Locked or read-only files.** A save to a file that is read-only or open elsewhere fails with
  `EPERM` / `EACCES` / `EBUSY`; the API answers "the file is read-only or in use by another program"
  and removes its `.tmp`.
- **Disk.** Each harness run deletes its Vite dependency cache in `node_modules/.vite-check/`
  when it ends (since 2026-10-01; before that the caches were kept and reached 36 GB); only a
  hard-killed run leaves one behind, so delete the folder any time no check is running. The
  screenshots and reports in `.check/` are kept, one folder per `--out` name, and grow with every
  run — delete old ones from time to time.
- **GPU sharing.** Other desktop apps, an IDE browser pane and parallel harness runs all share the
  GPU; measure with GPU minima and interleaved runs
  ([TESTING_AND_VERIFICATION.md §9](TESTING_AND_VERIFICATION.md#9-measuring-performance-correctly)).

---

## 11. How the multi-agent work was organised

Much of Luminati was built with contract-first **multi-agent workflows**: an orchestrator writes
the shared foundation files, the check harness and a binding contract first, then builders work in
parallel, each owning its own files, so that many agents can work at once without colliding on
shared files and every part is still audited and reviewed. This section describes that
organisation and how to run such a workflow again.

### 11.1 Roles

| Role | Input | Job | Output |
| --- | --- | --- | --- |
| **Orchestrator** | the task | Write the foundation files, the binding contract and the harness; design the workflow; start agents; merge results; commit. | contract docs, foundations, commits |
| **Builder** | the contract + ownership of one area | Build it against the contract, with its own sandbox page and action scripts; report deviations. | code + a structured report |
| **Auditor** | a builder's area | Independently and sceptically re-check the contract, the look and robustness; **fix** what it finds; add regression evals. | fixes + audit report |
| **Integrator / polish** | all modules | Wire everything into the product (the demo, the editor preview, the big level) and make it perform. | integration + measurements |
| **Reviewer** (per lens) | the integrated product | Find problems through one lens — runtime, art direction, performance, gameplay / UX, data integrity, exploration — with real input; **change nothing**. | findings with severity, files, evidence, repro, suggested fix |
| **Fixer** | all findings | Triage every finding, confirm it with a baseline run, fix it, re-run the repro. | per-finding status and notes |
| **Verifier** | the fixed product | Replay everything end to end with real input; fix what is left; record final measurements and best screenshots. | checks, fixed, remaining, measurements |

```mermaid
flowchart LR
  O["Orchestrator<br/>foundations · contract · harness"] --> B1["Builder A"] & B2["Builder B"] & B3["Builder C"]
  B1 --> A1["Auditor A"]
  B2 --> A2["Auditor B"]
  B3 --> A3["Auditor C"]
  A1 & A2 & A3 --> I["Integrator / polish"]
  I --> R1["Reviewer: runtime"] & R2["Reviewer: art"] & R3["Reviewer: perf"] & R4["Reviewer: gameplay / data"]
  R1 & R2 & R3 & R4 --> F["Fixer<br/>triage all findings"]
  F --> V["Verifier<br/>end-to-end replay"]
  V --> C["Orchestrator commits"]
```

### 11.2 Rules every agent got

The prompts shared a project header (what Luminati is, the Windows / Git Bash environment, what
already exists), a *read first* list (`ARCHITECTURE.md` or the level/editor contract — then at
`docs/LEVEL_EDITOR.md`, now [`docs/contracts/LEVEL_EDITOR.md`](../contracts/LEVEL_EDITOR.md) — as
"the binding contract", `README.md`), the role, and these rules:

- The contract is binding; additions are fine, never rename or change the meaning of a member.
  Report any foundation change.
- Write only the files you own; another agent is changing the rest at the same time.
- Verify in the real renderer with `npm run check`, read the screenshots, reach zero page errors,
  console errors, warnings and failed requests. Use your own `--out` names and keep your scripts in
  your own namespace (`sandbox/<module>.*`, `.check/<role>/`).
- Measure GPU minima and CPU times; the GPU is shared.
- Never touch an untracked level you did not create;
  delete the temporary levels you create; no git commits.
- Finish with a structured report (JSON) in the fields the orchestrator asked for.

### 11.3 Structured results

Structured outputs made the orchestration mechanical. The shapes used:

| Role | Fields |
| --- | --- |
| Builder + auditor (per module) | `key, build_status, files, api_summary, deviations, foundation_changes, limitations, audit_status, audit_fixed[], audit_remaining[], visual, integrator_notes, screenshots[]` |
| Builder / integrator | `status, summary, files, measurements, notes_for_integrator, problems, screenshots` |
| Reviewer | `lens, summary, count`, and per finding `severity (critical/major/minor/polish), title, files, evidence, repro, suggested_fix` |
| Fixer | `triage[] { finding, status, note }, files_changed, notes` — status `fixed_before` / `fixed_now` |
| Verifier | `status, checks[], fixed[], remaining[], best_screenshots[]`, plus `measurements` (and a `tour` or a showcase level where one was asked for) |

What lasts of the reports goes into the module reference pages
([architecture/modules/](../architecture/modules/README.md)) and the contracts.

### 11.4 Scheduling and dependencies

- Start independent builders together; start dependent ones as soon as their dependency is built
  (terrain and props waited for the texture library, then ran while the texture audit ran).
- Pair every builder with an auditor that starts when that builder finishes.
- Review lenses run in parallel; there is one fixer (findings overlap — the NPC jitter bug was
  reported by two lenses — and one agent resolves conflicts).
- Two parallel builders can own complementary halves of one feature (the big-level engine work and
  the level design), followed by one integrator who owns the combination.
- **The combat workflow (2026-09-28)** went further: the lead wrote the whole design as a binding
  contract ([COMBAT.md](../contracts/COMBAT.md), reviewed twice before any code) with a table of
  **disjoint file ownership** for seven packages (§22.2) and a *foundation* commit of
  **shape-complete placeholders** — real exports with the final signatures and return shapes — so
  every package could run its sandbox, and combat-core the game against an in-page fixture level,
  from the first minute. Packages wrote change requests for files they did not own into their
  reports; the integrator applied them and recorded every kept deviation in the contract (§27).
  After integration a code and play review fed three fix passes on disjoint areas (game, art and
  level, editor), then a final regression pass.
- **Vanquish the Evil Dragon (2026-10-15)** scaled that up: a build contract
  ([DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md) §4: every package's owned and created
  files) and a foundation commit that **split the shared registries by owner** (enemy defs, brains,
  monster sheets, FX frames, particle presets, textures: one file per package, spread into the
  shared tables) with working stubs; then eleven packages, each in **its own git worktree**
  (`npm ci` first), merged by the orchestrator as each reported, master merged back into the
  branches that built on another's work; three reviewers with different lenses (technical, play
  feel with a real-key bot, cinematography and writing) on the merged result; six fixers on
  disjoint files in worktrees again, each proving its fixes with its own `sandbox/fix_<pkg>.*.json`;
  translations after the content freeze; then one documentation pass.

### 11.5 Interruptions

An agent can be stopped mid-task (a usage or time limit); this happened to integrators, fixers,
verifiers and documentation writers during the build. What worked:

1. Commit the partial work as a WIP commit so nothing is lost and the next agent sees the tree.
2. Keep the reviewers' findings (with evidence and repro) in a file.
3. Start a fresh fixer that triages every finding as *fixed before* or *fixed now*, re-runs each
   repro against the current code, and reviews the interrupted agent's changes — the replacement
   fixer found three bugs in them.
4. Run the verifier only after that.
5. For writing work (the documentation pass): commit the drafts as they are, mark the commit
   ("Fact-checking pending."), and resume each writer on its *own* files with the instruction to
   review against the code and fix, not to start over.

### 11.6 Repeating it

1. **Write the contract first.** Names, signatures, units, ownership, the visual or behavioural
   target, and the performance budget. Put shared helpers in foundation files before anyone starts.
2. **Make verification possible first.** The harness, a sandbox per module, `window.__*` hooks.
3. **Split by ownership, not by layer.** Each builder owns a directory and a sandbox namespace.
4. **Give every prompt** the project header, the read-first list, the rules of §11.2 and the exact
   result fields.
5. **Audit every builder**, independently and sceptically, with permission to fix.
6. **Integrate**, then **review through lenses** with real input and numbers, then **fix** with
   triage, then **verify** end to end.
7. **Record** — condense the reports into the docs (the module reference pages), update the
   contracts additively, commit per phase.

---

## 12. Before you finish

- The harness is clean for the pages you touched, and you have looked at the screenshots.
- The regression checks for your change pass ([§8](#8-regression-practice)).
- Contracts and docs are updated ([contracts/README.md](../contracts/README.md)), and
  `npm run docs:check` reports no broken link.
- `git status` shows no temporary levels and no `.check/` files, and nothing stages an
  untracked level you did not create.
- Full list: [TESTING_AND_VERIFICATION.md §12](TESTING_AND_VERIFICATION.md#12-pre-commit-verification-checklist).
