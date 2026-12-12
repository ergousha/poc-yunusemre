# Automation API

> **Purpose.** Everything a script, test or AI agent can use to drive Luminati without a human: the
> page globals (`window.__game`, `window.__luminati`, `window.__engine`, `window.__editor` and the
> sandbox hooks), the URL query parameters of every page, and the headless check harness
> (`npm run check`, [`tools/check.mjs`](../../tools/check.mjs)) with every action-script step. It
> ends with worked recipes: scripting a playthrough, driving the editor, play-testing a level,
> measuring performance.
>
> **Audience.** AI agents and developers who verify changes, write regression scripts or capture
> screenshots; anyone extending the hooks.
>
> **Source of truth.** [`src/game/Game.js`](../../src/game/Game.js) (`_exposeGlobal`, `state`),
> [`src/main.js`](../../src/main.js) (`exposeHook`, query parameters),
> [`src/engine/core/Engine.js`](../../src/engine/core/Engine.js) (`window.__engine`),
> [`src/editor/EditorApp.js`](../../src/editor/EditorApp.js) (`window.__editor`, editor query
> parameters), [`tools/check.mjs`](../../tools/check.mjs) (the harness), the sandbox pages in
> [`sandbox/`](../../sandbox/) and their helper modules; the hook types (`GameHooks`,
> `EditorHooks`, `LuminatiHooks`, `CombatHooks`, `CampaignHooks`, [`src/globals.d.ts`](../../src/globals.d.ts)). The `__game` return values, the recipes
> and the `tab` behaviour on this page were checked with the harness against the current code.
>
> **Related.** [../development/TESTING_AND_VERIFICATION.md](../development/TESTING_AND_VERIFICATION.md)
> (when and what to verify) · [INPUT_AND_CONTROLS.md](INPUT_AND_CONTROLS.md) (key codes and
> actions) · [LEVEL_FORMAT.md](LEVEL_FORMAT.md) · [LEVEL_STORAGE_API.md](LEVEL_STORAGE_API.md) ·
> [../ai/AGENT_ONBOARDING.md](../ai/AGENT_ONBOARDING.md) ·
> [../architecture/GAME.md](../architecture/GAME.md) · [../architecture/EDITOR.md](../architecture/EDITOR.md)

---

## Contents

1. [Pages and globals at a glance](#1-pages-and-globals-at-a-glance)
2. [Query parameters](#2-query-parameters)
3. [`window.__game`](#3-window__game) (… [3.8 `__game.party`](#38-window__gameparty-every-level), [3.9 the frozen year and the bells](#39-the-frozen-year-and-the-bells-the-bells-of-evermere), [3.10 camera vistas and sky levels](#310-camera-vistas-and-sky-levels))
4. [`window.__luminati`](#4-window__luminati)
5. [`window.__engine`](#5-window__engine)
6. [`window.__editor`](#6-window__editor)
7. [Sandbox hooks](#7-sandbox-hooks)
8. [The check harness (`npm run check`)](#8-the-check-harness-npm-run-check)
9. [Action scripts](#9-action-scripts)
10. [Recipes](#10-recipes)
11. [Pitfalls](#11-pitfalls)

---

## 1. Pages and globals at a glance

| Page | Global | Set when | Wait for readiness with |
| --- | --- | --- | --- |
| `game.html` (game) | `window.__luminati` | at boot (storage helpers), updated after the level loads and after warm-up | `window.__luminati.loadMs` (set when the first gameplay-ready frames are drawn and the loading screen starts to fade) |
| `game.html` | `window.__game` | at the end of `Game.init()`, before the title / play starts | `window.__game.state().mode === 'play'` |
| `game.html` | `window.__engine` | only with `?debug` or `?autostart` in the URL | — |
| `editor.html` | `window.__editor` | in the `EditorApp` constructor | `await __editor.app.ready` (first level loaded, 3D view created), then `await __editor.ready3d` (first full 3D build) |
| `sandbox/*.html` | `window.__core`, `__terrain`, `__props`, … | per page | see [§7](#7-sandbox-hooks) |
| `index.html` (the launcher) | none (no script) | — | the `load` event: its list is in the HTML |

All hooks are plain properties on `window`; `page.evaluate` / the harness `eval` step can use them
directly. They are for automation and debugging, not a stable public API for shipped games — but
agents and the sandbox scripts rely on them, so keep them backward compatible.

**Types.** Each hook object is typed next to the code that builds it — `GameHooks` (and
`GameState` for `state()`) above `Game._exposeGlobal` in [`Game.js`](../../src/game/Game.js),
`CombatHooks` in [`combat/types.d.ts`](../../src/game/combat/types.d.ts), `LuminatiHooks` above
`exposeHook` in [`main.js`](../../src/main.js), `EditorHooks` above the `EditorApp` class in
[`EditorApp.js`](../../src/editor/EditorApp.js), and every sandbox handle by a typedef in its sandbox
file — and [`src/globals.d.ts`](../../src/globals.d.ts) gives `window` those members.
`npm run typecheck` checks the objects against their typedefs (a member added without its typedef
line, or listed but never set, is an error) and the JavaScript that reads them — the game, the
editor and the sandbox helpers (`combat_fixture.js`, `editor_shell.helpers.js`,
`editor_perf.helpers.js`, `combat_play.js`). The `eval` strings of the JSON action scripts are not
checked: a typo there shows only when the harness runs the script (KNOWN_ISSUES TC-01). A new hook
needs its typedef line, then a row here.

## 2. Query parameters

### Launcher (`index.html`)

No parameters: a plain page without script that lists every campaign and level with links into
the game and the editor (`game.html?campaign=<name>`, `game.html?level=<name>`,
`editor.html?open=<name>` / `?open=<campaign>/<level>`, `editor.html?new` / `?new=room`; on the dev
server also `sandbox/index.html` and `docs/INTRODUCTION.md`). The list is written into the page by
[`tools/vite-launcher.js`](../../tools/vite-launcher.js) — on the dev server at every request, in a
build once — and a file it cannot list is named in a *Not listed* note (`.lu-skipped`). A query is
ignored, so a script that still opens `index.html?level=…` lands here, with no `window.__game`.

### Game (`game.html` → [`src/main.js`](../../src/main.js))

| Parameter | Effect |
| --- | --- |
| *(none)* | Plays Emberfall (`public/levels/emberfall.json`). |
| `level=<name>` | Plays `public/levels/<slugify(name)>.json` (served as `levels/<slug>.json`, also in production builds). |
| `level=local:<slot>` | Plays the level in browser storage slot `<slot>` (`localStorage["luminati.level.<slot>"]`). The editor's play-test uses `local:__playtest__`. |
| `autostart` | Skips the title screen and enters play at once. `autostart=0` counts as off (but still exposes `window.__engine`). Audio unlocks at the first key or click. |
| `debug` | Exposes `window.__engine` (also done by `autostart`). |
| `fixedstep` | Together with `autostart` or `debug` (alone it is ignored; `fixedstep=0` counts as off): the engine starts in **manual-step mode** (`Engine#manualStep`) — no animation loop, frames advance only through `engine.step()`. The fixed-step play-through bot loads the level this way ([§10.6](#106-the-fixed-step-play-through-bot)). A page in this mode stands still until a script steps it. |
| `lang=en\|ja\|zh` | The language for this load (also `ja-JP`, `zh-CN` …), not saved; else the saved choice (`localStorage['luminati.lang']`), else English — never the browser's locale ([I18N.md §1](I18N.md#1-choosing-the-language)). |
| `look=cinematic` | Plays the page with the cinematic look, a film look on top of the diorama look (any level or campaign, through its travels; [CINEMATIC_LOOK.md](../design/CINEMATIC_LOOK.md)). Any other value (`look=diorama` too) plays the diorama, also on a campaign whose `campaign.json` asks for the cinematic look. Without `look` the page takes the campaign's own `look` (*Vanquish the Evil Dragon* and *The Bells of Evermere*: `cinematic`), else the diorama (`postLookFrom` in [`CinematicLook.js`](../../src/game/CinematicLook.js) returns null; `src/main.js` decides). `state().look` reports it. |
| `fonts=auto\|google\|local\|google-fail\|gstatic-fail` | How the UI fonts load ([I18N.md §5](I18N.md#5-fonts)): `auto` (default) Google Fonts first, then the copies in `dist/`; `google` / `local` one source only; `google-fail` / `gstatic-fail` force a Google failure (tests of the fallback). Also `localStorage['luminati.fonts']`. |
| `i18n=<table>` | One more content table to load, by id (`levels/<name>`, [I18N.md §4.3](I18N.md#43-loader-api)). The editor's play-test of a level outside a campaign adds `&i18n=<origin>`, the table of the project file the level was opened from (a copy saved under another name keeps it: `EditorState#origin`), so a browser-slot level is translated like its file. It only adds the table: the keys are in the level's data ([I18N.md §4.2](I18N.md#42-keys-and-lookup)). Ignored in English. |
| `campaign=<name>` | Plays the campaign `public/campaigns/<name>/` ([CAMPAIGN_FORMAT.md §6.1](CAMPAIGN_FORMAT.md#61-starting)): the saved game in this browser, else its start. With it: `new=1` forgets the saved game; `level=<id>[&entrance=<name>]` starts in that level of the campaign (a fresh story; a chapter variant id plays as its level); `level=local:<slot>&as=<id>` plays a browser-slot level as level `<id>` (the editor's play-test; a `level=` start saves under `luminati.campaign.<name>.test`, never over the real game); `story=<preset>` starts a new game from a story start preset ([STORY_SCRIPT.md §8](STORY_SCRIPT.md#8-story-files); *Vanquish the Evil Dragon*'s: `wyrmspine` — the trailhead of the climb —, `lair` — below the Ashen Throne —, `festival` — the bonfire; its checks start there with `&new=1&story=<preset>`; *The Bells of Evermere*'s, each with the combat level the journey reaches there (`progress`, a preset's since 2026-10-22): `waking` (the Blossomwood's entry, Lv 3), `waking-chimes` (4), `waking-stag` (5), `tides` (Saltcombe, 6), `tides-gullet` (7), `harvest` (Amberfield, 8), `harvest-mawkin` (9), `harvest-toll` (10), `rest` (Rimeholt, 10), `court` (the Bell Court, 10), `spring` (the epilogue in Evermere, 10), and the hub between the chapters `hub-tides` (6), `hub-harvest` (8), `hub-rest` (10)). |

A level that cannot be loaded shows the reason on the loading screen (e.g.
`Could not load level "nope-level": Level "nope-level" not found`, or `… the file is not valid level
JSON (…)`) with links "Play Emberfall", "Play Cinderwatch Pass" (each unless it is the level that
failed) and "Open the level editor"; no `window.__game` is created
(scripts can read `#loading .label`). The bar is hidden in the error state; the message and the links
are in the page's language (`t('game.error.*')`; the console's English). On a Japanese or Chinese page
the loading screen's static English texts are hidden (`#loading .is-pending`) until `src/main.js`
writes the translated ones, at most 2.5 s. Normalisation warnings and validation errors go to the
console as `[Luminati] <source>: <message>` warnings.

### Editor (`editor.html` → [`EditorApp._openFirst`](../../src/editor/EditorApp.js))

| Parameter | Effect |
| --- | --- |
| `open=<name>` | Opens `public/levels/<slugify(name)>.json`. If this browser holds an autosave of that same project level from another session, the restore prompt is offered. `open=<campaign>/<name>` opens a campaign's level, `public/campaigns/<campaign>/levels/<name>.json`. |
| `local=<slot>` | Opens browser slot `<slot>` (same restore rule for that slot). |
| `new` | Starts an empty "Untitled" 32 × 24 level; no restore prompt. `new=room` starts a new room instead, as File › New › *Room (interior)* makes it. |
| *(none)* | Offers to restore an unresolved autosave from an earlier session, otherwise starts empty. |

A start through `open` / `local` / `new` never destroys an earlier session's autosave: it moves to
File › Open › This browser › Recovered unsaved work once this session autosaves
([LEVEL_STORAGE_API.md §3](LEVEL_STORAGE_API.md#3-browser-storage-localstorage)).

### Sandbox pages

| Page | Parameters |
| --- | --- |
| `sandbox/game_levels.html` | `case=<tiny\|bare\|wetspawn\|stormnight\|everything\|hamlet\|moved\|hostile>` builds a test level, saves it to slot `test-<case>` and opens `game.html?level=local:test-<case>&autostart=1`; `autostart=0` shows the title. Without `case`: a list of buttons. |
| `sandbox/editor3d.html` | `level=<name>` (a project level; default, or when it cannot be loaded: a generated test valley of `size=<n>` × `<n>` tiles, default 64), `empty` (a blank 32 × 24 level), `time=<hour>` (default 14), `postfx`, `atmosphere`, `realtools` (use the editor's real tools). |
| `sandbox/terrain.html` | `time=<day\|golden\|night>` (default `day`), `view=<diorama\|overview\|cliffs\|waterfall\|edge\|pond\|terrace\|fringe\|lip>` (default `diorama`) |
| `sandbox/props.html` | `mode=<lot\|gallery>`, `night=1`, `merge=1`, `view=<name>` |
| `sandbox/textures.html` | `view=<gallery0…3\|atlas\|diorama>`, `night=1`, `only=`, `group=`, `scale=`, `aux=0`, `tiles=` |
| `sandbox/sprite_art.html` | `mode=<gallery\|focus\|frames\|walk\|creatures\|props>` (default `gallery`), `names=a,b`, `z=<zoom>`, `t=<time>`, `cols=`, `rows=`, `dir=` |
| `sandbox/lighting.html` | `t=<hour>`, `post=0`, `speed=<h/s>`, `view=<name>` |
| `sandbox/postfx.html` | `samples=`, `scale=`, `gui`, `freeze`, `label` |
| `sandbox/ui_art.html` | `page=frames\|pieces\|type\|logo\|titles`; `lang=` |
| `sandbox/title_ui.html` | `state=menu\|chooser\|changed\|plain`; `langs=1`, `focus=1`; `name=cinderwatch\|ferryman\|interiors\|brightwater\|long`; `lang=` |
| `sandbox/map_ui.html` | `case=emberfall\|cinderwatch\|campaign\|painted`; `map=1`; `lang=` |
| `sandbox/party_ui.html` | `combat=1` |
| `sandbox/siege.html` | `case=burning\|siege\|festival\|intact\|big\|gallery\|gallery-night` builds the test village, saves it to the browser slot `siege-<case>` and opens it in the game (`to=editor`: in the editor; `autostart=0` shows the title; `extra=` more query for the game, URL-encoded: `extra=%26fixedstep%3D1`); `mode=sheets` (`z=`) the festival sheets beside the plain ones ([SIEGE_AND_FESTIVAL.md §10](../design/SIEGE_AND_FESTIVAL.md#10-testing)) |
| `sandbox/dragon.html` | `view=sheet` (default; `scale=`, 1) \| `poses` (`set=` comma-separated pose prefixes or `all`, `dir=left,right,down`, `scale=`, 3); `bg=ash\|grass\|sand` |
| `sandbox/arid.html` | `scale=` (3) |
| `sandbox/vq_audio.html` | `only=music\|sfx\|amb\|stop\|probes\|cost` (one part analysed; `cost`: the timing gates alone — the render cost paced as in play against Emberfall's, the longest `_scheduleMusic` call); `stems=1` (each section's stems against its mix); `sec=<s>` (seconds rendered per music section; default one full loop); `leak=<bus>` (with `only=stop`: that bus also sent past the faders into the reverb — the stop probe's own test, it must fail); `par=<n>` (offline renders at once, 4); `old=<dir>` (the compare mode, script `vq_audio.compare.json`: a full copy of `src/engine/audio` at another commit, with its own AudioSystem, rendered beside the current code — how to make one: the header of `sandbox/vq_compare.js`), `&diff=1` (the identity proof: call traces, the best of `k=<n>` sample matches) — [audio.md §7](../architecture/modules/audio.md#7-testing-and-offline-rendering) |
| `sandbox/thaw.html` | `case=valley\|small` builds the Thaw's frozen test valley, saves it to the browser slot `zz-thaw-<case>` and opens `game.html?level=local:zz-thaw-<case>&autostart=1&look=cinematic` (`extra=` more query for the game, appended as given: URL-encode it, `extra=%26fixedstep%3D1`); without `case`: buttons |
| `sandbox/seasons.html` | without `case`: the season textures, the trees' textures and the ground sprites (`scale=`, 3); `case=spring\|summer\|autumn\|winter\|aurora\|winterday` plays that season's 48 × 40 plot from the slot `seasons-<case>` under `look=cinematic` (`frozen=1`: under the frost, slot `seasons-<case>-frozen`) |
| `sandbox/props_ev.html` | `scale=` (3): The Bells of Evermere's architecture textures, and buttons that play its test level at 7.5, 12, 16.6 and 22.5 h (slots `props-ev-<h>`, the dot a dash: `props-ev-7-5`) |
| `sandbox/guardians.html` | `kind=rimehart\|mawkin`; `view=sheet` (default; `scale=`, 1) \| `poses` (`set=` poses or prefixes, or `all`; `dir=left\|right\|down\|up`, several comma-separated; `scale=`, 3); `bg=snow\|shade\|wheat\|stubble\|ash` (default snow for Rimehart, wheat for the Mawkin) |
| `sandbox/gullet.html` | `view=sheets` (default) \| `head` \| `arm` \| `fx`; `zoom=` (2; 1–6); `poses=` (a comma list: only those) |
| `sandbox/king.html` | `view=poses` (default) \| `fx`; `zoom=` (3); `bg=` (`snow,ice,night`: the backgrounds shown); `set=` (a comma list of poses) |
| `sandbox/ev_audio.html` | `only=music\|sfx\|amb\|cost` (one part; `cost`: the timing gates alone); any other value (`only=flow`) runs none of the parts — only what every run does: the sections before the pack, the race, the flow, CombatMusic and the director — [audio.md §7](../architecture/modules/audio.md#7-testing-and-offline-rendering) |
| `sandbox/sky_props.html` | The sky city's props gallery, built by the game's `World` on a marble platform over the void: `type=<sky type>` (one type, or `lamppost` / `signpost`: the sky city's gilded street furniture; without it every sky type and kind in a grid, each labelled in the console, with a viaduct, a balustrade and a fall), `kind=` (its `opts.kind`; the cathedral's `roof`, the beam's `color`), `opts=<json>` (merged over the catalog's defaults: `opts={"height":30,"spires":12}`), `view=front\|high\|low\|top\|under\|far\|game` (default `front`; the grid `high`), `yaw=`, `pitch=`, `dist=` (over the view's), `hour=` (10), `dof=` (the blur × k: 1; the grid 0.35), `style=viaduct\|balustrade` (a viaduct to a second platform / a balustrade on the rim), `fall=1` (a canal off the south rim into a 30-u fall), `clean=1` (no panel). It previews the sky look as an opened view shows it: the Neutral tone curve and the dome's look (`Climate.showLevelSky`), `SKY_POST`'s grade (exposure 1, a faint vignette, no grain or chromatic aberration, saturation 1.28, temperature 0) and its `viewExposure.open` by day |
| `sandbox/sky_world.html` | Builds the sky test level (72 × 60: three islands, two viaducts, every sky type and kind, two vistas), saves it to the browser slot `skytest` and opens `game.html?level=local:skytest&autostart=1` with the page's own query appended (`?look=cinematic`, `?fixedstep=1`) |
| `sandbox/sky_textures.html` | `view=atlas\|lit\|scene` (default `atlas`: every sky texture tiled, its emissive mask and normal map — `sky_crystal_facet` in the `glow` group —; `lit`: every sky material on a box, a cylinder and a sphere under the game's light with the sky palette; `scene`: a small terrace at the game's framing); `atlas`: `group=marble\|islands\|glow` (all three by default), `only=<name,…>`, `scale=`; `lit` / `scene`: `time=day\|night\|noon\|golden\|dusk\|morning\|<h>` (day 10 h, night 22.5 h), under the sky look as the plain diorama camera shows it: `SKY_POST`'s tone curve and grade with its `plainGrade` (saturation 1.3, temperature 0.04), `SKY_DOME`, and `viewExposure.plain` by day |

[`sandbox/index.html`](../../sandbox/index.html) links every sandbox with its useful views (the
three pages of the sky city above in its last group, *The sky city — Aurelis*).

## 3. `window.__game`

Created by `Game._exposeGlobal()` ([`Game.js`](../../src/game/Game.js)) and removed when the game
is disposed. Typed by `GameHooks` (`state()` by `GameState`), the full member list.

### 3.1 Objects

| Member | What it is |
| --- | --- |
| `game` | the `Game` instance (everything below is also reachable from it) |
| `engine` | `Engine` (renderer, scene, camera, `input`, `time`, systems) |
| `rig` | `CameraRig` (`yaw`, `pitch`, `distance` in radians / units, `focusPoint`, `bounds`, `setAngles(yawDeg, pitchDeg)`, `snap()`; the view extras a level's camera vistas write — `distanceScale`, `yawOffset` — and where the camera is placed, `viewDistance`, `viewYaw`: [§3.10](#310-camera-vistas-and-sky-levels)) |
| `postfx` | `PostFX` (settings, `sceneInfo`, `enableTimings(true)` + `timings` / `timingsMin`; `takeTimingsWindow()` — each stage's minimum since the last call, summed, a new window begun: the resolution governor's reading, [render.md §3.3](../architecture/modules/render.md#33-methods-and-getters)) |
| `game.resolution` | the `ResolutionGovernor` ([`ResolutionGovernor.js`](../../src/game/ResolutionGovernor.js), [PERFORMANCE.md §3.9](../architecture/PERFORMANCE.md#39-resolutiongovernor)): `enabled` (false: the render scale stays where it is; the pixel budget still applies), `manual` (the debug panel's render-scale slider sets it), `gpuMs` — the governor's GPU-time estimate: the last 0.5 s window's GPU time, each PostFX stage's minimum over the window, summed (`postfx.takeTimingsWindow()`; 0 without timer data) —, `medianMs` (the median of the last 5 windows', which the decisions read), `frameMs` (the last window's mean real frame interval, ms), and the options `slowMs` 13.5 (a step down needs a median over it with late frames the GPU is busy across; a step up, the median projected to the next step's pixels — × ((s + 0.1) / s)² — under it), `fastMs` 8.5 (a median under it counts toward the climb as it is; at the defaults the projection decides), `lateMs` (1.1 × 1000 / 60 ≈ 18.33: a window's frames count as late above it, whatever the display's cadence), `busyShare` 0.85 (a late window counts toward a step down only with its median at least this share of `frameMs`: the GPU busy across the interval; a GPU overload's late slow windows measured 0.89–1.3 on the final code with the synthetic test pass (above 1 just after a step), median 0.97, 99 % of them in every batch at least 0.89; on real content less — with the pixel budget lifted at 3840 × 2160, Emberfall 0.83–1.07 (median 0.90: one window under 0.85 put its first step at 5.27 s instead of 3.1–3.3 s) and Aurelis 0.82 / 0.93–0.99; the CPU's work outside the GPU's queries and a 30 Hz cadence on a quiet GPU 0.17–0.56, so neither steps it, KNOWN_ISSUES REN-17, REN-18; one window under it restarts the count of 4), `minScale` 0.7, `pixelBudget` 2.1e6. Setting `manual` or `enabled` back starts it afresh (a new window, the samples cleared, 3 s before its first step). Since 2026-10-30 `gpuMs` and `medianMs` read window minima, below the summed EMAs they read before by how much the EMA's spans held besides the stage's own cost — on the same frames by 7 % on Aurelis, 45 % on Emberfall and 44 % on Cinderwatch Pass at 1080p, and by nothing under a GPU overload (+12 ms) — say so when comparing across that change ([GAME.md §11.2](../architecture/GAME.md#112-resolutiongovernor)). For per-pixel numbers pin it: `enabled = false; __game.engine.renderScale = 1` |
| `lighting` | `LightingSystem` (`timeOfDay`, `nightFactor`, `phaseName`, `timeSpeed`, `paused`; `sky`, the dome — a sky level's `horizonExponent` and `cloudBand`: [§3.10](#310-camera-vistas-and-sky-levels)) |
| `ui` | the DOM overlay (`dialog`, `hud`, `banner`, `title`, `prompt`, `minimap`, `worldMap`, `debug`; `combat`, `journal` / `emotes` / `endCard`, `party` where they exist; the scale `px`, `fpx`, `cornerShrink`, `artW`, `artH`; `lang`, `fonts`). Test hooks there: `ui.title.language` → `{ current, selected, focused }` or null (the title's language row); `ui.banner.box` → the area banner's keep-out `{ x, y, w, h, fit }` (art px) while it shows, else null; legend rows carry `data-id` (`.lu-help [data-id="map"]`) |
| `audio` | `AudioSystem` (`ready`, `musicPlaying`, `playSfx(name)`; *Vanquish the Evil Dragon*'s sounds: `primeSfx(names?)` — renders those of `VQ_SFX_NAMES` (default: all, and the crowd / blaze voices) now instead of on first use, importing `VanquishAudio.js` once; works before `unlock()`; → `Promise` of the ms it took —, `vqRenders` — `{ buffers, bytes, mainMs, maxBlockMs, slow, music }`, what the sound renders made and cost the main thread, and `music` the score's renders: `{ buffers, bytes, mainMs, maxBlockMs, missed, waitMs, primed, renderMs, slow, retained, tracks }` — resident buffers and bytes, the main thread's time and longest block, notes skipped for a missing buffer, this system's last score-track start's wait (ms), the tracks fully resident, render time, blocks over 6 ms (labels ending in "N ms"), each owner's tracks, per track `{ keys, bytes, ms, ok }` (before the module arrived only the first seven, zero or empty); the music-render API: `primeMusic(track)` → `Promise<{ ok, failed }>` (every buffer of a score track rendered, its score built and, live, the track warmed; never rejects), `musicReady(track)` → boolean, `retainMusic(owner, tracks)` (`'level'`, `'next'`, `'story'`); `musicTrack`, `musicSection`; [audio.md §2.2, §6.4](../architecture/modules/audio.md#22-members), [§4.2](../architecture/modules/audio.md#42-vanquish-the-evil-dragons-sound-effects-vq_sfx_names)). *The Bells of Evermere*'s: `playSfx` takes the 36 `EV_SFX_NAMES`, `startMusic({ track, section, fade })` the nine `EV_MUSIC_TRACKS` (`hush`, `waking`, `tides`, `harvest`, `rimeholt`, `hushfight`, `guardian`, `hushedking`, `firstspring`) and a section — `section`, or the track's name with one (`'hushedking.rest'`): the new track starts there, the playing one moves there at the next bar; without one a region's track starts in its `frozen` section while the level is frozen —, `setAmbience` the layers `surf`, `howl`, `icebed`; `evPack` — Evermere's audio pack (`EvermereAudio.js`) once it has arrived, else null, asking for it (once); `musicStopped` — the last music wish was a stop (`stopMusic`: a story's `music off`, the player's toggle) and nothing started since: a written silence the game's own level-track start leaves alone; `vqRenders` reports either pack's renders (their caches are the shared score kit's) |
| `tileMap` | `TileMap` (`getHeight(x, z)`, `isWalkable(x, z)`, `tileAt(i, j)`, colliders) |
| `textures`, `particles`, `godRays` | `TextureLibrary`, `Particles`, `GodRays` |
| `player` | `Player` (`position`, `facing`, `speed`, `sprite`) |
| `npcs` | `Npc[]` (each has `id`, `name`, `position`, `behaviour`, `talking`; `facing` — its world facing, a unit vector the sprite's row follows as the camera turns —; `panicking` — a `panic` villager fleeing now, not calmed, talking or directed ([SIEGE_AND_FESTIVAL.md §6](../design/SIEGE_AND_FESTIVAL.md#6-villagers))) |
| `world` | `World` (`built`, `interactables`, `lights`, `lightPool`, `stats`, `falls`, `fires`, `fallAnchors`, `batching`; with a story `storyGroups`, `storyRanges`; `flames` — the level's set-piece flames in one instanced batch, or null without a burning house or a `fire` —, `blazes` — the big fires (`fire` objects, burning houses) that feed the blaze ambience; *The Bells of Evermere*'s `bells`, `warmth`, `thawIce` and `thawGate`, [§3.9](#39-the-frozen-year-and-the-bells-the-bells-of-evermere); a sky level's `undersides`, `skyScene` and `stats.sky`, [§3.10](#310-camera-vistas-and-sky-levels)). Each `interactables` entry is `{ id, position, radius, label, kind, prompt, lookSpan, text }`; `lookSpan` is `{ a, b }` (two `THREE.Vector3`, the door leaf's edges) for house doors and `null` otherwise ([GAME.md §3.5](../architecture/GAME.md#35-interactions-and-the-conversation-flow)) |
| `weather` | `Weather` (`weather`, `time`, `snowCover`, `tuning`; `indoors` and `shown`: in a room — `environment.interior` — the weather goes on but shows clear skies; a frozen level's frost — `snowHold`, `frostCover`, `frostAmount`, `snowFloor`, `thaw`, `settleSnow()` —: [§3.9](#39-the-frozen-year-and-the-bells-the-bells-of-evermere); a sky level's look by the camera's view — `vistaWeight`, `skyLevel`, `levelExposure`, `levelGrade`, `levelFill`, `levelRain` —: [§3.10](#310-camera-vistas-and-sky-levels)) |
| `level` | the normalised level object being played |
| `levelSource` | where it came from: `levels/<slug>.json` or `local:<slot>` |
| `combat` | **combat levels only** (a level with `enemy` objects or `environment.combat: true`): the combat test hooks of [§3.4](#34-window__gamecombat-combat-levels-only); absent on peaceful levels |
| `party` | every level: the party hooks of [§3.8](#38-window__gameparty-every-level) (the party itself is made on the first `join`) |

On the game itself (`__game.game`), from a campaign's `campaign.json` `player` and `controls`
([CAMPAIGN_FORMAT.md](CAMPAIGN_FORMAT.md); *Vanquish the Evil Dragon* sets both): `playerName` (the
name the speaker `player` shows, a term; `''` without one), `playerLook` (`{ preset?, spec? }`, or
null: the traveler), `playerKit` (`'traveler'`, `'swordmaster'` or `'bellwarden'` — *The Bells of
Evermere*'s Linnet; the combat's player kit reads it) and `controls` (`{ time, weather }`, frozen; false: T / R do nothing and the controls legend
leaves the key out — the `cycleTime` / `cycleWeather` hooks still work). Per level, `posed`: a `Set`
of who the level's and the campaign's scripts `pose` (ids, actors, names or `player`, lower-cased) —
those villagers, party members and, on a peaceful level, the player are built on the festival
sheet so the poses exist (`FestivalPoses.js`). The frozen year's members — `envNow`, `on('env')`,
`thaw`, `levelStates`, `season`, `applyLevelStates()`, `levelStatesChanged()` — are in
[§3.9](#39-the-frozen-year-and-the-bells-the-bells-of-evermere); the level's camera vistas,
`vistas`, in [§3.10](#310-camera-vistas-and-sky-levels).

### 3.2 Methods

| Method | Returns | Behaviour |
| --- | --- | --- |
| `state()` | object ([§3.3](#33-state-shape)) | Snapshot of the game for assertions. |
| `teleport(x, z)` | `{ x, y, z }` or `null` | Moves the player to `(x, z)`, or to the nearest standable spot within 3 units (water, walls, off-map points snap); `null` (and no move) when there is none. Snaps the camera, the point-light pool and the focus. |
| `talkTo(id)` | `boolean` | Walk-free talk: places the player beside the NPC (side by side, then in front, then behind), faces it and starts its conversation. `false` for an unknown id, or while busy, talking, in photo mode or not in play. Closes the world map first. |
| `setTime(h)` | current hour (number) | Jumps to hour `h` (wrapped to 0–24). Non-numbers are ignored. |
| `cycleTime()` | the preset's hour | Glides (2 s) to the next time preset (6.5, 12.5, 17.2, 18.9, 22.5) and toasts its name. |
| `setWeather(name)` | the current weather name | `"clear"`, `"rain"` or `"snow"` (blended over a few seconds), or `"frost"` (*The Bells of Evermere*'s: a clear, cold sky over settled snow, no flakes — not in the R cycle; levels and the story set it); an unknown name changes nothing and returns the current weather. |
| `cycleWeather()` | the new weather name | clear → rain → snow → clear, with a toast (in a room: "… outside" — the weather changes, none shows inside). |
| `setMusic(on)` | `boolean` (music wanted / playing) | Starts or stops the procedural music (it starts sounding once audio is unlocked). |
| `photo(on = !photoMode)` | `boolean` (photo mode) | Enters / leaves photo mode with the UI hidden **at once** (no hint toast). Refused (returns `false`) while talking, with the map open or not in play — and on combat levels while engaged or dead (toast "Not while foes are near"). On combat levels photo mode also freezes the player and pauses combat. |
| `map(on = !mapOpen)` | `boolean` (map open) | Opens / closes the world map. Refused while talking, in photo mode or not in play (combat levels: also while dead or in the boss intro). The open map pauses combat and releases the lock-on. |
| `setLanguage(code)` | the language saved (`'en'` \| `'ja'` \| `'zh'`; anything else: English) | The title's language switch: saves the choice (`localStorage['luminati.lang']`), drops `?lang=` from the address and **reloads the page** — unsaved play is lost, and `window.__game` goes with the page. The page's own language with no `?lang=` to drop changes nothing. ([I18N.md §1](I18N.md#1-choosing-the-language)) |

Talking is asynchronous: `talkTo` returns `true` as soon as the conversation starts. Advance it
with key presses (`confirm`: Space / Enter / F) and poll `state().dialogOpen`
([§10.1](#101-script-a-playthrough)). Answer a line's choices with `choose` (F / Enter) once
`window.__game.ui.dialog.isChoiceReady`: Space never answers, a confirm or choose press while the
answers are locked restarts their 0.4 s quiet (`choiceQuiet`), and once the quiet has armed them
they take a press only after a further 0.2 s (`choiceReact`) — a press in it locks them again and
restarts the quiet. `isChoiceReady` covers both: wait for it, not for the armed look (the
`is-armed` class, the keycap shown). ArrowDown / ArrowUp move the cursor and make the answers
ready at once ([INPUT_AND_CONTROLS.md §4](INPUT_AND_CONTROLS.md#4-what-the-game-does-with-each-action)).
`ui.dialog.isChoosing` is true while answers show, locked or armed. After a talk ends, a `confirm`
during the 0.8 s talk cooldown keeps at least 0.4 s of it (`TALK_QUIET`): leave 0.4 s without a
confirm press before the next talk by key (`talkTo` is not delayed).

### 3.3 `state()` shape

Captured on Emberfall at night in the rain:

```json
{
  "mode": "play",
  "level": "Emberfall",
  "player": { "x": 19.45, "y": 1, "z": 20.1, "tile": { "i": 19, "j": 20 }, "facing": "left", "animation": "idle_left", "speed": 0 },
  "region": "Village Square",
  "time": 21.556,
  "phase": "night",
  "night": 1,
  "weather": "rain",
  "weatherShown": "rain",
  "look": "diorama",
  "dialogOpen": false,
  "busy": false,
  "photoMode": false,
  "mapOpen": false,
  "music": true,
  "audioReady": true,
  "nearest": "elder",
  "drawCalls": 218,
  "triangles": 341358,
  "fps": 60,
  "pointLights": 12,
  "activeLights": 12,
  "vfxLights": { "count": 4, "held": 0, "lit": 0 },
  "renderScale": 1,
  "pixelRatio": 1,
  "gpuMs": 7.21,
  "camera": { "yaw": 0, "pitch": 32, "distance": 30, "view": 30, "yawOffset": 0, "focus": [19.45, 2, 20.1] },
  "inventory": { "apples": 0 },
  "lang": "en",
  "fonts": { "mode": "local", "px": 2, "sources": { "latin": "local" }, "ms": 160 }
}
```

| Field | Meaning |
| --- | --- |
| `mode` | `"loading"`, `"title"` or `"play"` |
| `level` | `level.name` |
| `player` | position (3 decimals), tile indices, facing (`down`/`up`/`left`/`right`), sprite animation (`idle_*`, `walk_*`, `run_*`), measured speed (units/s) |
| `region` | name of the current `region` object ("" before the first one is entered) |
| `time`, `phase`, `night` | hour (0–24), nearest lighting keyframe name (`night`, `late night`, `pre-dawn`, `pink dawn`, `sunrise`, `morning`, `noon`, `afternoon`, `golden hour`, `sunset`, `purple dusk`, `blue hour`), night factor 0–1 |
| `weather` | `clear` / `rain` / `snow` / `frost` — the weather (a campaign's goes on through its rooms) |
| `weatherShown` | the weather the level shows: `weather`, or `clear` in a room (`environment.interior`, LevelLook.shownWeather) |
| `look` | the page's post look: `"diorama"`, or `"cinematic"` with `?look=cinematic` |
| `dialogOpen`, `busy` | a dialog is open; the player is frozen by a conversation or a fade |
| `photoMode`, `mapOpen` | UI states |
| `music`, `audioReady` | music wanted / playing; AudioContext running |
| `nearest` | id of the interactable the prompt points at, or `null`: an NPC id, a signpost / well id, or `door:<house id>` (also while the player stands against the wall facing the door) |
| `drawCalls`, `triangles` | of the last scene render (shadow pass included) |
| `fps` | smoothed frame rate |
| `pointLights`, `activeLights` | the lamps' lights (`LightPool`: ≤ 12; a campaign's fixed pool 12) and how many descriptors they draw now |
| `vfxLights` | the game's combat VFX lights (`VfxLights.js`; every level, peaceful ones too): `{ count, held, lit }` — always `count` 4, beside the lamps (the scene's THREE point lights are `pointLights` + 4); `held` / `lit` the lights an effect holds / lights now (the ice mage's spells) |
| `renderScale`, `pixelRatio`, `gpuMs` | resolution governor state and its GPU-time estimate (`gpuMs`: the last 0.5 s window's per-stage minima, summed — `game.resolution.gpuMs`, [§3.1](#31-objects); before 2026-10-30 the sum of the stages' EMAs, which read higher on the same frames: the minima are 7 % below it on Aurelis, 45 % on Emberfall, 44 % on Cinderwatch Pass at 1080p, 0 % under a GPU overload) |
| `camera` | yaw and pitch in degrees, distance, `view`, `yawOffset`, focus point — `yaw` and `distance` are the rig's own (the player's turn and zoom); `view` is the distance the camera is placed at (`rig.viewDistance`: a camera vista's `distanceScale` included) and `yawOffset` a vista's yaw offset in degrees — while no vista holds the camera `view` = `distance` and `yawOffset` 0 ([§3.10](#310-camera-vistas-and-sky-levels)) |
| `inventory` | items received (`apples` from Emberfall's merchant; a `shop` NPC adds the lower-cased item name — any name, `constructor` or `__proto__` too, is an ordinary key: the game's inventory has no prototype) |
| `lang` | the page's language: `'en'`, `'ja'` or `'zh'` ([I18N.md §1](I18N.md#1-choosing-the-language)) |
| `fonts` | the UI fonts: `{ mode, px, sources: { latin, ja?, zh? } ('google' \| 'local' \| 'none' \| 'pending'), ms }` (`ms` null until every set is in; `null` without a font loader); the full report is `window.__luminati.fonts` |
| `combat` | **combat levels only** (the key is absent otherwise): the combat state of [§3.5](#35-statecombat-combat-levels-only) |
| `campaign` | **campaigns only**: where the campaign stands ([§3.6](#36-window__gamecampaign-campaigns-only)) |
| `story` | **a story only**: the story's values, runs and events ([§3.7](#37-window__gamestory-a-story-only)); with a story, the generic shop's items are the story's (`story.items`), not `inventory` |
| `party` | **once a party exists** (the first join, or a save that holds members; the key is absent otherwise): the members and the tactics panel ([§3.8](#38-window__gameparty-every-level)) |

### 3.4 `window.__game.combat` (combat levels only)

The combat test hooks ([`src/game/combat/hooks.js`](../../src/game/combat/hooks.js), contract:
[COMBAT.md §20.1](../contracts/COMBAT.md#201-window__gamecombat-combat-levels-only-hooks-of-91)).
They work in real time and in **stepped mode**: `step(n)` stops the engine loop, advances `n`
engine frames of `dt` (default 1/60 s) and restarts the loop if it was running, so a sequence of
`seed(n); reset(); press(…); step(…)` is exactly repeatable (identical `state()` JSON on every
run). Virtual presses obey the resume and respawn guards like real input.

| Hook | Effect |
| --- | --- |
| `state()` | the combat state ([§3.5](#35-statecombat-combat-levels-only)) |
| `seed(n)` | combat RNG = `new RNG(n >>> 0)`, every enemy's RNG = `new RNG((hashString(uid) ^ n) >>> 0)`, loot seed input `n` |
| `reset()` | full reset to a reproducible state: player Lv 1 at full HP / MP / SP, gold 0, 3 draughts, no action, combo 0, cooldowns 0, checkpoint = the spawn, lock released; every enemy home / full HP / idle / not aggro, `deathCount` 0, token budgets full; the boss reset (phase 1, dormant, adds hidden, arena open, not defeated); projectiles, markers, pickups, effects, edge arrows cleared; hit-stop, time scales, look offsets, input buffer, virtual queue, guards cleared; counters, tutorial flags, combat clock and frame 0; music back to the level track; every RNG re-created from the current seed. Chests stay as they are. `god`, `freezeAI`, `move` and `aim` are left as set. |
| `step(n = 1, dt = 1/60)` | stepped frames (see above); returns `state()` |
| `stepUntil(pred, maxFrames = 600, dt = 1/60)` | steps one engine frame at a time until `pred(hooks)` is true, at most `maxFrames` frames (stopping and restarting the loop like `step`); returns the frames stepped (0: already true) or −1 if it never held. Hit-stop freezes whole sub-steps, so wait for a state rather than a frame count (e.g. `stepUntil((c) => c.state().player.action === null, 120)`). |
| `press(action, frames = 1)` / `hold(action, frames = 30)` | a virtual edge, held for `frames` engine frames: `attack`, `dodge`, `skill1`–`skill3`, `draught`, `lock` (`lock`: released within 0.35 s = tap, held 0.35 s = release) |
| `move(x, z)` / `move(null)` | world-space move vector for the player (`player.moveOverride`); `null` = real input |
| `aim(x, z)` / `aim(null)` | aim-point override, like the mouse pointer for every action (attacks, skills, the roll without move input) |
| `place(uid, x, z)` | moves an enemy **and its home** to (x, z) (`uid` or `'all'`) |
| `wake(uid)`, `kill(uid)`, `damage(uid, n)` | force aggro / kill through the normal path (XP, loot, events) / deal `n` damage without RNG or boss floors (`uid` or `'all'`) |
| `damagePlayer(n)` | direct damage to the player (ignores i-frames and `god`); HP 0 starts the death sequence |
| `setPlayer({ hp, mp, sp, level, xp, gold, potions, upgrades })` | sets player values (a new `level` refills HP / MP / SP — and the party's companions, who level with the player, keep their HP / MP fractions of the new maxima; `xp` is set as is, the next kill levels up); `upgrades` (`{ maxHp, maxMp, attack, def }`, each optional) replaces those upgrade totals and refills HP / MP — e.g. the equipped greedy run's every chest and shop ware |
| `god(on = true)` | the player ignores every enemy hit (no damage, no reaction) |
| `freezeAI(on = true)` | enemies stop updating (they still take hits, die and fade) |
| `bossPhase(n)` | jumps the boss to phase `n` (1–3) without its transition (the brain's `jumpPhase`, which signals `bossPhase`); HP drops to that phase's threshold if above it |
| `setBossHp(frac)` | sets the boss's HP fraction (no floors: the brain starts the transition itself, e.g. `0.69` → phase 2 with adds) |
| `boss.force(move \| null)` | only `move` may be picked next, at once (every other move waits); `null`: no move at all. The golem's moves: `'slam'`, `'sweep'`, `'toss'`, `'rain'`, `'charge'`; Vorthrax's (`ai/dragon.js`): `'claw'`, `'bite'`, `'tail'`, `'breath'`, `'gust'`, `'stomp'`, `'flight'` (its `'rise'` — getting up after the dive's stun — shows in `info().move` but cannot be forced: any name not a move means no move). *The Bells of Evermere*'s (`packs/evermere/`): Rimehart's `'charge'`, `'sweep'`, `'stomp'`, `'leap'`, `'bellow'` (`HART_MOVES`; two phases: `bossPhase` clamps to 1–2); the Harvest Mawkin's `'reap'`, `'volley'`, `'swap'`, `'wind'`, `'reaping'`, `'spin'` (`MAWKIN_MOVES`); Old Gullet's `'slam'`, `'burst'`, `'sweep'`, `'barrage'` and `'surface'` (the head rises at its next choice); the Hushed King's `'peal'`, `'toll'`, `'leap'`, `'sweep'`, `'lane'`, `'carillon'`, `'ring'` (he rings the Hush Bell). Returns false without a living boss (the one present now). Scripts force moves through this instead of the brains' internals |
| `boss.info()` | `{ uid, state, t (frames in the state), phase, alive, hazards (count), move, pending, skid }` of the boss (or `null`); Vorthrax adds `stage` (the flight's `'up'` \| `'circle'` \| `'lane'` \| `'swoop'` while `move` is `flight`, else null), `lift` (its height above the ground), `lava` (lava pools open, phase 3) and `adds` (its whelps alive) — its `pending` is always null and `skid` false. *The Bells of Evermere*'s (each `pending` null): Rimehart's `skid` (the charge's); the Mawkin adds `adds` (its crows alive); Old Gullet `lift`, `adds` (its arms up), `up` (the head surfaced), `pain` (slams and cut arms toward its surfacing), `ink` (the frost-ink cone: `'none'` \| `'wind'` \| `'spray'` \| `'done'`), `holes`, `lasting` (phase 2's holes) and `spot` (`{ x, z }`, its surfacing's spot); the Hushed King `bells` (his black bells standing), `released`, `adds` (his Hushguard and cantor alive) and `trans` (the phase whose transition runs, 0 none). On a level with several bosses it is the focus boss: the one whose fight runs or ran last, else the first |
| `boss.hazards(type?)` | snapshots of the boss's live delayed hazards `[{ type, x, z, r (current), rInner, delay, t, dur, mv, kb }]` (`type`: `'circle'`, `'ring'`, `'magma'`, `'fade'`) |
| `path(x0, z0, x1, z1, maxU = 80)` | a path on the enemies' walk grid (`Nav`): waypoints `[[x, z], …]`, or `null` when there is none within `maxU` units |
| `checkpoint(id)` | attunes a waystone (`'spawn'` = the level start) silently |
| `rest(id?)` | rests at once (no fade, not refused while engaged) at `id` or the current checkpoint |
| `respawn()` | runs the death reset at once (no screen): enemies, boss, pickups, the player at the checkpoint. A death screen already up is dismissed and stops there (it does not reset or cut gold a second time) |
| `showcase()` | fires every named effect, marker shape / style, projectile kind, pickup kind, burst and combat SFX once near the player |
| `enemies()` | `[{ uid, kind, hp, hpMax, state, x, z, aggro, dormant, zone }]` (hidden boss adds and the foes of groups the story has away excluded; `zone`: the id of the `region` the group belongs to, or `null`). `wake`, `kill` and `damage` skip a foe the story has away |
| `stats()` | `{ programs, programsAtLoad, drawCalls, tickMsP50, tickMsP95, pools: { fx, markers, projectiles, pickups }, nav: { searches, found, failed, expanded, maxExpanded, open, tight, cells, buildMs } }` — `tickMs` is the CPU time of `combat.update + afterPlayer` (the last 240 frames in which combat was active: title, map, dialog and photo frames are not sampled; it reads 0 in a fixed-step run, whose `performance.now()` is virtual); `nav` counts the walk grid's path searches and its build |
| `system` | the `CombatSystem` itself (events: `system.events.on('hit' \| 'kill' \| 'playerHurt' \| 'purchase' \| …)`, enemies, the player kit `system.pc`, the shop: `buy(item)` → `{ ok, reason: 'gold' \| 'full' \| 'item' \| 'sold' }`, `priceOf(item)`, `shopOffers()` → `[{ id, name, price, gain, once, upgrade, sold, available, reason, label, gainLabel }]` — `name` and `gain` are the English (`buy(name)` looks a ware up by it), `label` and `gainLabel` what a menu shows in the page's language; `wareLabel(item)` → a ware's shown name; `displayName(e)` → an enemy's shown name (an elite's bar); `upgradeText(what)` → an upgrade's toast sentence). `hit` also fires for the player as the target: `('player', damage, false, 'melee' \| 'projectile' \| 'hazard')`, before `playerHurt`; `engaged(false)` also fires when a death reset, a rest or `reset()` ends an engagement |
| `allies()` | the party's companions fighting here ([PARTY.md §5](PARTY.md#5-companions-in-combat-party-combat), [COMBAT.md §28](../contracts/COMBAT.md#28-party-allies)), join order: `[{ id, name, cls, preset, level, hp, hpMax, mp, mpMax, atk, def, down, active, mode, action, actionFrame, target, targetedBy, kills, x, z, invulnerable, cooldowns: { attack, skill, heal, roll }, counts: { attacks, hits, crits, skills, heals, healed, rolls, hurts, damageDealt, damageTaken, downs } }]` (`active`: the combat drives it — a fight on, `combat.fightOn()`, not the combat's linger after its last foe, PARTY.md §11 PC27; `mode`: `idle` — the follow drives it —, `hold`, `attack`, `retreat`, `heal`, `evade`, `wait` — outside a closed boss arena —, `down`, `stop` — the player fell; `target`: the foe's uid); `[]` without a party |
| `allyHurt(id, n)` | `n` damage to a companion (member id or name; no RNG, no reaction; at 0 HP it goes down and the foes after it turn to the player) → its HP, `null` when there is no such companion |
| `allyTarget(uid, who?)` | whom enemy `uid` fights: a companion's id or `'player'` (`null`: no such enemy); with `who` (a companion's id or name, `'player'` / `null`) it is set first, held 2.5 s as after a companion's hit (the boss and its adds stay on the player) |
| `allySet(id, { hp, mp })` | sets a companion's HP / MP (`hp` 0: down; a downed one set above 0 is up again) → its `allies()` row |
| `allyGod(on = true)` | no enemy hit reaches a companion |
| `healAllies()` | every companion full HP / MP and up again (what the story's `heal` calls) → how many |
| `ward(frac?, seconds?)` | the party's ward ([COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) V7, V12): with `frac` / `seconds` a new ward first (`CombatSystem.ward`; the party takes damage × (1 − the strongest `frac`)) → `{ frac, wards: [{ frac, t }] }` (`t`: seconds left) |
| `statusOf(uid)` | an enemy's status effects (`EnemyStatusState`, V5): `{ uid, state, chill, slow, freeze, stun, held, timeScale, chillRest, taunt, tauntT, target, aggro, swarm, besiege }` — seconds left of each, `chillRest` a boss's rest from the cold (no chill takes until it ends: a boss is chilled at most 0.2 for 3 s, then rests 6 s), `taunt` the companion that taunted it (its id) while it lasts, `target` `'player'` or a companion's id, `besiege` its group's `{ x, z, r }` or null; since *The Bells of Evermere* (COMBAT.md §30 E10) also `marks` (its resonance marks, 0–3), `submerged`, `released`; `null` for no such enemy |
| `status(uid, st)` | puts status effects (`HitStatus`: `{ chill, slow, freeze, stun }`, seconds and a slow fraction) on an enemy (`uid` or `'all'`) as a player-side hit does → false: no such enemy (a foe the story has away is skipped) |
| `taunt(id, x, z, r, seconds)` | a companion's taunt at (x, z) (`CombatSystem.taunt`, the greatshield's Bulwark): every foe within `r` (+ its radius) — not a boss, an add, a passive kind, a foe walking home or one the story has away; idle ones woken — fights the companion for `seconds` → the foes drawn; `null` for no such companion |
| `strike(spec)` | `CombatSystem.strike(StrikeSpec)`: one enemy-side area hit from no enemy (a sky dragon's fireball), resolved at once against the player and every companion → `{ player, allies }` (hit or not; how many companions) |
| `marks(uid, n?)` | an enemy's resonance marks ([COMBAT.md §30](../contracts/COMBAT.md#30-the-bells-of-evermere) E4); with `n` (0–3) set first, the 6 s decay renewed → the count, `null` for no such enemy |
| `submerge(uid, on, x?, z?)` | submerges an enemy (`true`: untargetable, out of every hit loop and the lock-on, guarded, faded out over 12 f) or surfaces it (`false`, at (x, z) when given) → its `submerged`, `null` for no such enemy; only where the Evermere pack is loaded (E5) |
| `pulse(spec)` | `CombatSystem.pulse(PulseSpec)` (E8): flat `power` damage and a `knock` from `at` on the player and every companion within `radius` outside every `safe` disc — only while the fight is engaged in an active frame (never in a scene, god mode or a dodge) — its ring drawn either way → `{ harmful, player, allies, spared }`; only with the pack |
| `release(uid)` | releases an enemy now (`CombatSystem.release`, E7): a kill that is no death — XP, loot, the `kill` event and a group's `cleared`, a boss's victory —, `e.released` set, its brain holding the body → false when there is none or it is not alive |

`seed(n)` also reseeds every companion's RNG and `reset()` resets them (full, no kills or counters,
cooldowns and plans cleared, facing +z); since *Vanquish the Evil Dragon* it also clears the wards,
arms the set pieces again (intros on appearing, swarms), makes the first boss the focus one and
restarts the level's own track (its `environment.soundtrack`). `system.events` adds `allyHit (id,
enemy, damage, crit)`, `allyKill (id, enemy)`, `allyHurt (id, damage)`, `allyTargeted (enemy,
id)`, `allyDown (id)`, `allyUp (id)`, `allyHeal (id, whom, hp)` (the cleric's Sanctuary emits one
per member it healed, as Mend does), `allyRevive (id, whom)` (a cleric raised a fallen member; its
`allyUp` comes first); `state().combat.allies` holds the `allies()` rows once a companion was added.
A hero class's row (`cleric`, `icemage`, `greatshield`; [PARTY.md §12](PARTY.md#12-the-heroes-of-vanquish-the-evil-dragon-party-package))
adds `hero` (`HeroState`: `move` — the running move, null between moves —, the cooldowns `skill2`,
`revive`, `gap`, `casts` by move id, the live `missiles`, `fields` and `quads`, `reviving` — the
fallen member it goes to raise, or null; an ice mage on a level where her look exists also `ice`:
`IceLookState` — `effects`, `glow`, `star`, `lances`, `fields`, `flakes`, `drifts`, `shards`,
`shells`, `crystals`, `frost`, `gust`, `lights { acquired, refused, held }` — the combat VFX lights her look acquired so far, was refused (none free), holds now); the companion itself
(`system.allies[i]`, a `MemberCombat`) has `heroInfo()` (that object alone) and
`revive(frac, iframes)` (up at once with `frac` of its max HP and `iframes` s of i-frames; false
unless it was down). Where an ice mage can fight `system.ice` is the `IceStage` (`info()`:
`directors`, `crystals`, `frost`, `gust`, `halo`), else null
([COMBAT.md §28 A13](../contracts/COMBAT.md#28-party-allies)).

On *Vanquish the Evil Dragon*'s levels `system` also has: `skyDragons` (the `SkyDragon`s; `fireAt(x,
z, harmless?)` throws one fireball now), `releaseLock()` (lets the player's lock-on go — what a
cutscene does as it begins —; a running boss fight's framing stays), `pc.kit` (the player kit's rules, `PLAYER_KIT_RULES`: `{ id, skills,
mpRegen }`), `pc.skills` (its skill slots in slot order) and `pc.hfx` (the swordmaster's effects,
`HeroFx`; null for the traveler). The brutes' brains take a forced next move on the enemy itself:
`system.enemies[i].ai.force = 'cleave' | 'slam' | 'gore'` (drakeborn), `'bite' | 'pounce' |
'breath'` (ashhound), `'fireball' | 'pillars' | 'blink'` (wyrmcaller) — picked as soon as its range
allows, cooldowns ignored; `null`: the brain's own choice.

On *The Bells of Evermere*'s levels ([COMBAT.md §30](../contracts/COMBAT.md#30-the-bells-of-evermere);
the enemy pack `packs/evermere/`, loaded by `CombatSystem.load` only where a level uses its kinds)
`system` also has: `ev` (the pack's core part, `EvCore`: the pulse's rings and the marks drawn;
`info()` → `{ rings, markQuads, fades }`; null elsewhere); `systems` (the pack's level systems, in
the order registered: `core`'s `EvCore`; Old Gullet's ice where his head is — `info()` → `{ holes,
cracks, shadow, quads }`; the Hush Bell's toll where a `belfry` of kind `hush` stands — `info()` →
`{ id, mode ('base' | 'held' | 'court' | 'crown' | 'silent'), stage, t, R, wait, period, tolls,
lands, landed, candidates, lit, doused, set, safe }`: `candidates` how many braziers it can put out
(a warm one whose `unless` is one bare flag), `lit` how many of those burn now, `doused` and `set`
the flags it set, `safe` the safe zones of its last pulse; there is no `stats().systems`, whatever
the toll's comment says); `marksLook` (the marks' look over a foe, `{ frame, color, scale, lift, spacing }`;
null: a hero draws its own); `consumeMarks(e)` → the marks it had; `submerge(e)` / `surface(e, x?,
z?)`; `release(e)`; `pulse(spec)`; `addWarmth({ x, z, r })` → a remover (a warm disc the combat
holds: the bellwarden's Toll bell); `warmthZones()` (the world's lit braziers and those discs, as
`{ x, z, r }`); `setFlag(name, value = 1)` (a story variable from a brain or a system, a no-op
without a story); and in its context `ctx.bells` (`world.bells`, [§3.9](#39-the-frozen-year-and-the-bells-the-bells-of-evermere)).
Where the player's kit is the bellwarden's: `bell` (her look, `BellStage`: `info()` → `{ directors,
bells, triangles, frames, lights: { held, asks, refused }, look }`) and `kitModule` (her kit's lazy
module, `kits/bellwarden.js`), both null for every other kit; on the player kit `pc.kit` (`id`
`'bellwarden'`, slots Peal / Toll / Carillon, `mpRegen` 1.0), `pc.bell` (her moves, `BellKit`:
`info()` → `{ kit, warm, toll: { alive, falling, x, z, age, tolls }, carillon: { on, landed, chord },
counts }`), `pc.bellLook` (her look's director: `info()` → `{ effects, rings, marks, toll, carillon … }`)
and `pc.comboSteps` / `pc.comboMeta` (the hammer's three blows). The foes' brains take a forced
next move on the enemy itself, as the brutes' do: `system.enemies[i].ai.force = 'cut' | 'heavy' |
'lunge'` (hushguard), `'bite' | 'pounce' | 'breath' | 'howl'` (frostwolf), `'dive' | 'spit'`
(rimecrow), `'call' | 'hush'` (cantor); their state for tests on `e.ai` — the Hushguard's `arms`
(`'sword'` or `'halberd'`), `coreOpen`, `breaks`, `seals`, `sealsByCantor`; the wolf's `howled`,
`pressEnd`; the cantor's `calls`, `sealed`.

Enemy uids are `<group id>#<index>` (index in `enemyStartPoints` order); boss adds are
`<boss uid>:add#<i>`.

### 3.5 `state().combat` (combat levels only)

Absent while the level's combat is still loading (`CombatSystem.loaded`: a travel to a combat level
builds it). Captured on the combat fixture after the stepped combo:

```json
{
  "player": { "hp": 100, "hpMax": 100, "mp": 40, "mpMax": 40, "sp": 88.75, "spMax": 100, "level": 1, "xp": 0,
    "xpNext": 30, "gold": 0, "potions": 3, "atk": 12, "def": 4, "action": null, "actionFrame": 0,
    "invulnerable": false, "combo": 0, "winded": false, "lock": null, "checkpoint": "spawn", "kit": "traveler",
    "cooldowns": [0, 0, 0], "deaths": 0, "perfectDodges": 0 },
  "engaged": false, "time": 1.483, "frame": 89, "seed": 1, "kills": 0, "bossDefeated": false, "device": "keyboard",
  "enemies": { "total": 15, "alive": 15, "active": 15, "aggro": 0, "absent": 0 },
  "boss": { "uid": "cinderheart#0", "hp": 5200, "hpMax": 5200, "phase": 1, "state": "dormant", "broken": false,
    "defeated": false, "fightTime": 0, "phaseTimes": [0, 0, 0] },
  "projectiles": 0, "markers": 0, "pickups": 0, "fx": 0, "edgeArrows": 0,
  "tokens": { "melee": 0, "ranged": 0 },
  "guards": { "resume": false, "respawn": false },
  "tutorial": { "combo": true, "dodge": false, "rewarded": false },
  "shop": { "purchased": [] },
  "wardFrac": 0, "setpiece": false, "ambient": false
}
```

(`kit`, `wardFrac`, `setpiece` and `ambient` came with *Vanquish the Evil Dragon*, 2026-10-15, and
hold these values on the fixture, which is no set-piece level; a level with companions adds
`allies`, one with a sky dragon `sky`, both before `wardFrac`.)

| Field | Meaning |
| --- | --- |
| `player.action` | `null` (locomotion), `attack`, `roll`, `backstep`, `skill1`–`skill3`, `draught`, `hitstun`, `knockdown`, `dead`; `actionFrame` its frame (60 Hz) |
| `player.combo` | the current combo step (1–3; 0 = the next attack is A1) |
| `player.lock` | uid of the lock-on target or `null`; `checkpoint` the attuned waystone id or `spawn` |
| `player.kit` | the player's combat kit: `traveler`, `swordmaster` (a campaign's `player.kit`: Tempest Edge, Dragonfang Wave, Skyfall Judgement) or `bellwarden` (*The Bells of Evermere*'s: Peal, Toll, Carillon, unlocked at 3 / 5 / 8; the hammer's combo leaves resonance marks) — `__game.game.playerKit` |
| `time`, `frame` | combat clock (real combat seconds while active) and sub-step counter |
| `enemies` | counts (hidden boss adds excluded): alive, active (not dormant), aggroed; `absent`: the foes of the groups the story has away (`when` / `unless`, [STORY_SCRIPT.md §9.5](STORY_SCRIPT.md#95-objects-that-come-and-go)), counted there only |
| `boss` | the focus boss (or `null`): the one whose fight runs or ran last, else the level's first boss (a golem, or Vorthrax); `broken` = Broken (poise spent); `fightTime` since the intro; `phaseTimes` per phase (s) |
| `projectiles`, `markers`, `pickups`, `fx`, `edgeArrows` | live pool entries |
| `tokens` | attack-token budgets in use (melee ≤ 3, ranged ≤ 2) |
| `guards` | the resume guard ignores a held action / the 0.25 s respawn guard runs |
| `tutorial` | the drillmaster's tasks: a full combo on a dummy, a dodge; `rewarded` once |
| `shop` | `purchased`: the ids of the one-time wares bought this session (`whetstone`, `tonic`, `charm`; `reset()` restocks them) |
| `allies` | once a companion was added: the `allies()` rows ([§3.4](#34-window__gamecombat-combat-levels-only)) |
| `sky` | only on a level with a `skyDragon` (at most 2 a level): one row per sky dragon (`SkyDragonState`, [DRAGON_CAMPAIGN.md §6.5](../contracts/DRAGON_CAMPAIGN.md#65-the-sky-dragon-dragon)) — `id` (its object's), `present` (there as the story stands), `x`, `z` (its shadow), `volleys` (fireballs thrown so far), `heading` (radians), `alpha` (its shadow's strength, 0–1), `leaving` (flying off), `diving` (to a boss's landing point), `live` (fireballs in flight) |
| `wardFrac` | the strongest ward over the party now (damage × (1 − `wardFrac`); 0: none) |
| `setpiece` | a set-piece level (a sky dragon, a set-piece enemy kind, a `besiege` or `swarm` group): its world goes on in a story scene |
| `ambient` | the last frame ran the **ambient step** — a story run holds the player on a set-piece level, so the foes idle and besiege, the sky dragons fly and the effects play, but no hit, splash or aggro lands ([COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) V2, V17) |

### 3.6 `window.__game.campaign` (campaigns only)

Present while a campaign plays (`?campaign=`; [CAMPAIGN_FORMAT.md](CAMPAIGN_FORMAT.md)); typed by
`CampaignHooks` in [`CampaignRuntime.js`](../../src/game/campaign/CampaignRuntime.js).
`window.__game` is replaced after every travel (new world, player, villagers): read it again after
a `travel`, never keep the old object.

| Hook | Effect / result |
| --- | --- |
| `info()` | Where the story stands (the same as `state().campaign`, below). |
| `travel(to, entrance?)` | Switch to level `to` (a base id; the chapter picks the file) at `entrance`, else across the seam, else its player start → `Promise<boolean>` (false: the file could not be loaded, the level failed to build — the player is put back —, or a travel runs). A story script that is running ends first (up to 10 s). |
| `exit(id)` | Use exit `id` of the current level as the player would (its `requires` check and `locked` text included) → `Promise<boolean>`. |
| `setFlag(flag)` | Set a story flag → true when it was new (a new chapter shows its banner — once the player has the screen: after a story run going on —; variants apply from the next travel). |
| `has(flag)` | Is a flag set. |
| `save()` | Save now → false when browser storage refused (or before the game has started). |
| `newGame()` | Forget the saved game and travel to the start → `Promise<boolean>`. |

On the runtime itself (`__game.game.campaign`, not in the hook object): `titleOptions()` → the
title screen's options, translated — `title`, `titleSource` (the English name), `subtitle`,
`prompt`, `credit`, and with a saved game `menu: true`, `destinations` (`continue` with its
`detail`, then `new`) and `current: 'continue'`; `saveLine()` → the Continue entry's second line:
the place of the saved spot (its region, else the level), `Lv n` once combat progress exists and
the time played (`h:mm:ss`), e.g. `Millbrook · Lv 3 · 0:12:40`; the place alone for a save without a
play time. (`state().campaign` and the save keep English identities in every language.)

`state().campaign`:

```json
{ "name": "ferrymans-lantern", "title": "The Ferryman's Lantern", "level": "mill-road", "file": "mill-road",
  "chapter": "the-flood", "chapterBanner": "", "flags": ["hollis-at-ford"],
  "exits": [{ "id": "exit_west", "to": "millbrook", "entrance": "", "mode": "walk", "requires": "", "open": true }],
  "armed": true, "traveling": false, "visited": ["millbrook", "mill-road"], "mapLevels": ["millbrook", "mill-road", "old-quarry"],
  "started": true, "test": false,
  "stats": { "travels": 1, "lastMs": 548, "lastBuildMs": 171, "prepared": 1,
             "lastPrep": { "to": "mill-road", "file": "mill-road", "state": "taken", "cpuMs": 147.2, "slices": 21,
                           "maxSliceMs": 8.5, "steps": 3045, "maxStepMs": 2.8, "maxStepAt": "Planting the forest",
                           "ms": 352, "used": true },
             "kept": 0, "lastKept": false, "lastAside": "", "dropped": 0 },
  "prep": null,
  "aside": [] }
```

`level` is the base id, `file` the file played for it (a chapter's variant; a start on a variant
with `&level=` / `&as=` plays the variant's text under the base `file`, and the game's `source`
names the variant's file — [§4](#4-window__luminati)); `chapterBanner`: the chapter begun in a
story run whose banner waits until the player has the screen again — and, since 2026-10-22, until
20 s after the last story title card came up (`CHAPTER_AFTER_CARD_MS`; the runtime's
`game.story.cardShownAt`, a `performance.now()` time) — (`""` none;
[CAMPAIGN_FORMAT.md §5](CAMPAIGN_FORMAT.md#5-story-flags-conditions-chapters)); `armed`: walk exits
fire (false until the player has stood outside every exit since arriving or a refusal); `flags`:
the story variables that are not 0; `open`: the exit is there as the story stands and its
`requires` holds; `started`: saves are allowed (after the warm-up); `test`: the play-test save key;
`stats`:
the last travel from the fade-out to the fade-in (`lastMs`) and its `swapLevel` part
(`lastBuildMs`), the travels that used a level built ahead (`prepared`) and the last travel's
preparation (`lastPrep`, null when it had none; `used`: false when the story or the file had
changed since); the levels set aside around rooms
([CAMPAIGN_FORMAT.md §6.3](CAMPAIGN_FORMAT.md#rooms-the-levels-set-aside)): `kept`, the travels
that attached a level set aside again instead of building it, `lastKept` whether the last one did,
`lastAside` where the last travel set the level it left aside (`parent`, `room`, `""` none),
`dropped` the levels set aside released since (replaced, dropped by a travel elsewhere, stale).
`prep`: the level being built ahead now (KNOWN_ISSUES CMP-01,
[GAME.md §3.9](../architecture/GAME.md#39-campaigns-the-level-half-and-swaplevel)), or null —
`state` (`loading`, `building`, `ready`, `failed`, then `taken` / `disposed`), its CPU
milliseconds, the idle slices that did some work, the longest slice and step (`maxStepAt`: the
build phase it was in, or `parse`), the build steps run and the wall milliseconds from its start to
ready (or now) — never a level set aside. `aside`: the levels set aside now, `[{ slot, level, file
}]` (`slot` `parent`: the level the player came from while they are in rooms; `room`: the last
room). `__game.game.campaign.prepareAhead = false` stops building levels ahead,
`__game.game.campaign.keepRooms = false` stops setting levels aside and releases those set aside
now (every travel builds its level and releases the one left, as before — A/B checks),
`__game.game.campaign.dropAside()` releases the
levels set aside now. Scripted checks: [`sandbox/campaign.travel.json`](../../sandbox/campaign.travel.json)
(travel, seams, the locked door, the combat level and back, the chapter variant, save and continue,
program counts after each arrival), [`sandbox/campaign.title.json`](../../sandbox/campaign.title.json)
(Continue / New journey), [`sandbox/campaign.prepare.json`](../../sandbox/campaign.prepare.json) /
[`campaign.prepare.big.json`](../../sandbox/campaign.prepare.big.json) (travel times, the frames
of the walks toward the exits while the next level is built ahead, the built worlds' hashes; the
helpers in [`campaign_prepare.js`](../../sandbox/campaign_prepare.js), `window.CP`) and
[`campaign.prepare.checks.json`](../../sandbox/campaign.prepare.checks.json) (a story change before
the travel, the rollback of a failed attach and of a failed build),
[`campaign.interior.json`](../../sandbox/campaign.interior.json) /
[`campaign.interior.big.json`](../../sandbox/campaign.interior.big.json) (rooms: the levels set
aside and attached again — times, hashes, memory, programs, weather, the failure rollbacks; the
helpers in [`campaign_interior.js`](../../sandbox/campaign_interior.js), `window.CI`).

### 3.7 `window.__game.story` (a story only)

Present when the game plays a story — a campaign, or a level with an `event` or a villager with a
talk script or an actor ([STORY_SCRIPT.md](STORY_SCRIPT.md)); typed by `StoryHooks` in
[`StoryRunner.js`](../../src/game/story/StoryRunner.js). The story runtime belongs to the game's
persistent half: its state (and `auto`) carries over a campaign's travel, though `window.__game`
itself is replaced.

| Hook | Effect / result |
| --- | --- |
| `info()` | The story now (the same as `state().story`, below). |
| `get(name)` · `set(name, value = 1)` · `holds(cond)` | A flag / variable · set one (→ changed; with 1 or 0 also a flag of the older free form, `met hollis`) · does a condition hold (the `when` rule: one bare name is a flag). |
| `give(item, n = 1)` | Give (n < 0: take) an item, `gold` too → the count. |
| `run(lines)` | Queue a script (a string or lines) as if an event ran it → `Promise<boolean>` once it ended (false: it does not parse). Its lines have no content keys: they stay English in every language and record a `nokey` miss each ([I18N.md §4.2](I18N.md#42-keys-and-lookup)). |
| `fire(id)` | Queue level event `id`'s script, whatever its trigger and its `if` (its `once` is honoured; a `background` event goes to the background lane) → false for an unknown id. |
| `seed(n?)` | The journey's seed for `pick` (`story.seed`); a positive `n` sets it. The page's `&seed=<n>` gives a new journey that seed. |
| `auto(answers = true)` | Tests: dialogue opens no window; a choice takes the next of `answers` (`true`: always the first option); `false`: the player answers again. |
| `skip()` | Skip the cutscene running now (as holding Esc does) → false when there is none. |
| `trace()` | The last 60 executed lines (`<run>:<line> <command>`, dialogue as `“speaker: text”`, picks as `> label`) — always the **source** (English) text, in every language, so a trace compares across languages. |
| `journal()` | What the journal shows: `{ quests: [{ id, title, state, text, log, goals }], items: [{ id, name, count, text, key }], gold }`. |

`state().story`:

```json
{ "level": "mill-road", "vars": { "hollis-at-ford": 1, "bridge-mended": 1 }, "items": { "plank": 3 }, "gold": 0,
  "quests": { "find-ilse": { "state": "active", "stage": "bridge" } }, "day": 1,
  "done": ["millbrook.ev_planks", "once:hollis-asks"], "running": "", "queued": [],
  "background": [], "backgroundQueued": [],
  "events": [{ "id": "ev_ford", "on": "enter", "present": true, "done": true }],
  "ownsCamera": false, "errors": 0, "ending": "" }
```

`running` / `queued`: the run going on and those waiting (`talk:<level>/<npc>`,
`event:<level>.<id>`, `story:<id>`, `test:…`); `background` / `backgroundQueued`: the background
lane's runs and those waiting (`background: true` events; bark lines show in `trace()` as
`‹who: text›`); `errors`: script errors so far (parse errors and
failed commands; 0 in a clean run; a script text's parse errors count once: a parse is cached by
its source and its text with the `#line:` tags, so a chapter variant's unchanged talk is its base's
parse). `cine` (`StoryRunner.cineInfo()`, the set-piece direction of
[STORY_SCRIPT.md](STORY_SCRIPT.md): `shot`, `slowmo`, `flash`, `title`, `pose`, `effect`):
`{ framed, orbit, timeScale, title, titleTexts, flash, poses, effects, follows }` — a story framing
owns the camera (`rig.framed`); its orbit (degrees per second, 0 none); the engine's time scale
(below 1 in slow motion); the title card's phase (`'gone'`, `'wait'` — for its fonts —, `'in'`,
`'hold'`, `'out'`) and its `{ title, subtitle }` (null once it is gone); the flash's colour (`''` none);
the poses playing, `'<who>:<pose>'` (`who` a villager's id or `player`); the effect jobs waiting;
the uid of the enemy group's foe a `shot on <group>` follows (`''` none). The game
itself: `game.story` (the StoryRunner),
`game.toggleJournal(open)`, `game.journalOpen`. Scripted checks:
[`sandbox/story.play.json`](../../sandbox/story.play.json) (the demo story from the first
conversation to chapter two, with `auto(true)`: events, talk scripts, the walk-off, the bridge
cutscene, the cleared event, the welcome cutscene, the save, Continue), and the editor's
[`sandbox/editor_shell.story.json`](../../sandbox/editor_shell.story.json); the set-piece
commands: [`sandbox/story.cine.json`](../../sandbox/story.cine.json) and the director's
`fix_director.*.json` ([TESTING_AND_VERIFICATION.md §8.2.1](../development/TESTING_AND_VERIFICATION.md#821-vanquish-the-evil-dragon)).
*The Bells of Evermere*'s commands run through `run(lines)` like any other — `toll <bell id>
[strength]`, `thaw [<who|place|x z>] [seconds]`, `wait thaw`, `time <hour> <seconds>` (a glide),
`weather frost` ([§3.9](#39-the-frozen-year-and-the-bells-the-bells-of-evermere); e.g.
`run(['toll belfry_town', 'toll monument_chime 0.6', 'set smoke-bell', 'thaw belfry_town 2', 'wait thaw'])` in
`frozen_year.smoke.json`); its suites:
[TESTING_AND_VERIFICATION.md §8.2.2](../development/TESTING_AND_VERIFICATION.md#822-the-bells-of-evermere).

The combat fixture ([`sandbox/combat_fixture.js`](../../sandbox/combat_fixture.js)) builds a small
test level in-page (`makeCombatFixture()`, saved by `saveCombatFixture()` to the browser slot
`combat-fixture`) with named coordinates (`FIXTURE`), and holds the scripted checks the
`sandbox/combat.*.json` scripts call (`tests.combo()`, `tests.boss()` …; `use(cinderwatch)` runs
them on Cinderwatch Pass; `tests.nav()`, `tests.zones()`, `tests.shop()` … added on 2026-09-28).

### 3.8 `window.__game.party` (every level)

The player's party ([PARTY.md](PARTY.md)); typed by `PartyHooks` in
[`src/game/party/types.d.ts`](../../src/game/party/types.d.ts) (the party core's two additions in
[`src/game/types.d.ts`](../../src/game/types.d.ts)). Present on every level: the party itself
(`game.party`, its chunk, the G binding, the party UI) is made on the first `join` — on a level
nobody joined `game.party` is null and `state()` has no `party` key. The party belongs to the
game's persistent half (it follows a campaign's travel); `window.__game` is replaced after a travel,
`__game.party` with it.

| Hook | Effect / result |
| --- | --- |
| `join(who, { cls, preset })` | A villager of this level joins (id, actor or name, case-insensitive; `cls` a class — `warden`, `ranger`, `mystic`, and the heroes of *Vanquish the Evil Dragon* `cleric`, `icemage`, `greatshield` ([PARTY.md §12](PARTY.md#12-the-heroes-of-vanquish-the-evil-dragon-party-package)) —, `preset` a rule preset) → `Promise` of `info()`, or null: the party is full (3), it is a member already, no such villager is here (or the story has it away), a travel goes on. The villager is looked up first (`game.canJoin(who)`): a refused join makes no party. Its villager is hidden; the member appears where it stood and walks to the player. |
| `leave(who)` | A member leaves (id, actor or name) → false when it is none. On its own level its villager appears where it stood — its home from then on (with a story also in the story's memory of the level, as a script's `home`); elsewhere it goes (its villager is back home). |
| `rule(who, presetOrRule)` · `set(who, field, value)` | Its combat rule: a preset name or a partial rule merged over its own · one field → the rule now, or null (no member, a bad preset / field / value). |
| `menu(open = toggle, who)` | Open (on member `who`) / close the tactics panel → open now (`Game.togglePartyMenu` with `force`: also during a dialog; never outside play). |
| `info()` | `state().party`, or null without a party. |
| `trail(who?, max = 60)` | *(party core)* the follow as tests read it, or null: `{ n, total, length, points: [[x, z, y, run], …] (newest first), members: [{ id, k, mode, held, x, y, z, target: { x, z, short }, off, goal: { x, z }, gap, v, lat, side, hang, spacing, rest, anim, speed, snaps, catchups }], spacing, covers, stats: { snaps, catchups, placements, jumps, plans, unplaced } }` — `target` is the member's trail point at `spacing · (k + 1)` behind the player and `off` its distance from it (the follow lags it on purpose: a beat late, braking, to the side); `goal` is where it walked to this frame (its trail point a beat late, to the side; its rest spot; the catch-up's goal) and `gap` its distance from it; `v` its eased pace, `lat` / `side` its offset beside the trail, `hang` how far it hangs back, `spacing` its own (jitter and sway); `rest` its rest spot while the player stands; `covers`: a member in front covers the player on screen (the silhouette fades); `unplaced`: placements with no spot near (put on the player's). |
| `sync()` | *(party core)* `Game.syncParty()` (the party brought in line with the story's records, checked as a save's) → `Promise` of `info()` or null. |

`state().party` (once a party exists):

```json
{ "members": [{ "id": "elder", "name": "Elder Maren", "cls": "warden", "preset": "balanced",
    "rule": { "target": "leader", "distance": "mid", "attack": "free", "skills": "free", "heal": "low", "evade": "on", "retreat": "low" },
    "x": 18.942, "y": 1, "z": 23.211, "mode": "follow", "follow": "trail", "attached": true, "dist": 1.135 }],
  "menuOpen": false }
```

`mode`: `follow` · `combat` (the combat drives it) · `script` (a story directs it) · `talk`;
`follow` (the follow's own state): `placed` (put behind the player, waiting until they walk on) ·
`trail` · `catchup`; `attached`: it has a sprite on this level; `hp` / `hpMax` / `down` on combat
levels. The game itself: `game.party` (Party: `members`, `records`, `trail`, `find`, `holds`,
`canTake`, `join`, `leave`, `setRule`, `coversPlayer` …), `game.ensureParty()`, `game.syncParty()`,
`game.findVillager(who)` (a villager of this level by id, actor or name, or null),
`game.canJoin(who)` (that villager when it could join now, else null — asks nothing of a party not
made yet), `game.togglePartyMenu(open, who, { force })`, `game.partyMenuOpen`; `talkTo(id)` talks
to a member when its villager is hidden, and refuses while the tactics panel is open. A member
(`game.party.members[i]`, a `PartyMember`) has `posedBy(posed)` — whether a story poses it
(`game.posed`, [§3.1](#31-objects), by its id, actor or name) — and `festivalSheet()` — its festival
sheet, made once per look; a posed member on a peaceful level is built on it (its `cast` and `wind`
poses map to the festival frames `cheer0` and `dance2`); the heroes' combat state is in
`__game.combat.allies()` ([§3.4](#34-window__gamecombat-combat-levels-only)). Scripted checks: [`sandbox/party.follow.json`](../../sandbox/party.follow.json)
(Emberfall), [`party.follow.review.json`](../../sandbox/party.follow.review.json) (Emberfall: the
review's fixes), [`party.follow.combat.json`](../../sandbox/party.follow.combat.json) (Cinderwatch
Pass) and [`party.follow.campaign.json`](../../sandbox/party.follow.campaign.json) (the demo
campaigns), with the helpers [`sandbox/party_follow.js`](../../sandbox/party_follow.js)
(`window.PF`: `drive`, `checkDrive`, `checkRest`, `checkPlaced`, `checkHidden`, `coverage`,
`stopStart`, `sweep`, `talk`, `travel`). Cinderwatch Pass's three companions
([PARTY.md §9](PARTY.md#9-the-demo-the-companions-of-cinderwatch-pass)):
[`sandbox/party.cinderwatch.json`](../../sandbox/party.cinderwatch.json) with the helpers
[`sandbox/party_cinderwatch.js`](../../sandbox/party_cinderwatch.js) (`window.PC`, beside `PF`:
`talk(id, answers, { stop })` / `go(answers)` — a conversation with real keys, recorded in `talks`
with its speaker, title, pages, questions and options, and what a talk to a busy member waited
for —, `villagerOf(id)`, `memberOf(id)`, `infoOf(id)` (its `state().party` entry), `allyOf(id)`
(its `MemberCombat`), `ids()`, `count()`, `holds(cond)`, `put(x, z)`, `walk(points)`,
`settle(ms)` (until the game's clock has moved on `ms`: a slow frame holds it back), `calm(on)`,
`fight(gid)` / `fightEnd()`, a companion's talk steps `offer(id)`, `notYet(id)`, `join(id)`,
`memberTalk(id)`, `partWays(id)`, the recorded `toasts` and `barks`, and the script's steps
`s01_before` … `s27b_calderaDone`).

### 3.9 The frozen year and the bells (*The Bells of Evermere*)

The runtime of a level's `environment.frost` and `environment.states`, the season's light and the
bells ([EVERMERE_CAMPAIGN.md §7](../contracts/EVERMERE_CAMPAIGN.md#7-interfaces-between-packages);
typed beside the code: `Game.js`, `World.js`, `Weather.js`, `ThawField.js`). A level with neither a
frost nor states loads none of it: `game.thaw` stays null, `envNow` is the level's environment, the
thaw field reads thawed and `world.bells` / `world.warmth` are empty. `state()` holds none of it:
read the members below (the thaw fixture's `TH.report()`, [§7](#7-sandbox-hooks), collects them).

On the game (`__game.game`):

| Member | What it is |
| --- | --- |
| `envNow` | the level's `environment` with its holding `states` applied — a frozen copy, replaced on every change (the level data is never written); the level's own until its arrival applies them. The music's soundtrack, the aurora and the lens-streak threshold read it |
| `on('env', fn)` | `fn(envNow)` whenever it changes (an arrival, a state that came or went) → an unsubscribe function (`on` / `emit` are the game's event emitter) |
| `thaw` | the frozen year's runtime, `src/game/thaw/LevelStates.js` (a chunk of its own), imported by `_buildLevel` for the first level with a frost or states and kept for the page; null until then. Its exports: `evaluateLevelStates(level, holds)` → `{ frozen, frost, states, key, env }` (what the frost and states make of the environment as `holds` — the story's test — has it), `applyLevelStates(game, level?)`, `levelStatesChanged(game)`, `runFront(game, { at, seconds, run, wait }, handle)` (the `thaw` command's front), `gate(game, present)` (the story's presence test as a running front stages it) |
| `levelStates` | `{ level, frozen, key }`: the frost and states as applied to the running level (`key` one character a state, `1` while it holds); null before the arrival |
| `applyLevelStates(level?)` | applies them at once as the story stands — what the start, Continue, a campaign's travel and a room attached again do; without `thaw` it only sets `envNow` and emits `env` |
| `levelStatesChanged()` | the story changed (StoryRunner calls it before `World.applyStory`): a frost whose `until` came to hold is released — staged by a running front, held while a story run holds the player until a `thaw` starts or the run ends, else a uniform melt in ≈ 8 s —; a state that came or went blends its weather (≈ 3 s) and moves its hour (over the front's run, else at the run's end) |
| `season` | the season's per-frame work (`SeasonLight`, `src/game/season/SeasonLook.js`), made by `applyClimate` only for a level with `environment.season` or `aurora` (null elsewhere): `aurora` (its eased strength, 0–1, toward `envNow.aurora`, × the night into the sky's `uAurora`), `t` (the colour drift's clock, s), `frozenMap` (the minimap in its frozen palette while the thaw field is frozen) |

On the world (`__game.world`):

| Member | What it is |
| --- | --- |
| `bells` | a new `Map` each read: object id → `Bell` `{ ring(power = 1), mouth: [x, y, z], kind }` (`PropResult.bell`) of every belfry, wayside chime and bell blank whose story group is there now. `ring` swings it (power 0.1–2) and plays nothing: the caller sounds it — the story's `toll <id>` plays `bellToll` (`bellTollBlack` for a `hush` belfry, `waysideChime` for a chime) and the `toll` effect at `mouth`; the King's toll rings the Hush Bell |
| `warmth` | a new list each read: the warm braziers' safe zones there now, `{ at: [x, z], r }` (r 3.5) — the Hush Bell's toll harms nobody inside one (the combat adds its own discs: `warmthZones()`, [§3.4](#34-window__gamecombat-combat-levels-only)) |
| `thawIce` | a frozen level with `frost.ice` and water: `{ chunks: [{ rect, on }], test, at }` — the walkable ice, rects of one surface height and at most 8 × 8 tiles, `on` while the water under it is frozen; absent otherwise |
| `thawGate` | set by the thaw runtime on a level with a frost: holds a live story group's switch until the front reaches it (`applyStory`; absent otherwise). On such a level `storyGroups` key a group whose `when` / `unless` reads a name of `frost.until` by an 8-u cell as well (`_frostCell`), so the front switches it cell by cell (no draw call added) |

On the weather (`__game.weather`):

| Member | What it is |
| --- | --- |
| `snowHold` | the frost's cover while the level is held frozen (and while a front runs); null once released |
| `frostCover` | the level's `frost.cover` (0.2–1; 0 without a frost) |
| `frostAmount` | how frozen the level is as a whole: rises to 1 while held, falls to 0 over ≈ 8 s once released unless a front thawed it. `snowCover` reads the larger of the weather's own snow and `frostCover` × `frostAmount`; set on a frozen level, it sets `frostAmount` |
| `snowFloor` | the snow a holding state keeps whatever the weather (`states[].cover`: the Bell Court's ≈ 0.35 at dawn); 0 without |
| `thaw` | the runtime's per-frame work (the rings, the front, the patch's uniforms), run at the end of `update`; null on a page that never had a frost or states |
| `frozenMist` | the mist emitters of the frozen falls (`frost.falls`): no mist while frozen |
| `settleSnow()` | the weather's own snow at its settled cover at once |

**The thaw field** — `src/engine/world/ThawField.js`, the frozen year's shared state, which the
props, the music and the season's light read. It is no page global: a script imports the page's
own module, `const { thawField } = await import('/src/engine/world/ThawField.js')` (a root path:
no `--base`). On a level without a frost `frozen` and `active` are false and `at` is 1 everywhere.

| Member | What it is |
| --- | --- |
| `frozen`, `active` | the level is frozen (its `frost.until` does not hold); the level has a frost at all |
| `version` | bumps whenever the field changes (cheap polling) |
| `at(x, z)` | 0 frozen … 1 thawed there, through the melt edge and the wet band (the front, the patches, the level-wide melt) |
| `inside(x, z, lead = 0)` | how far (u) the point lies inside the thawed area: < 0 frozen, 0–0.75 the dithered melt edge, then ≈ 4 u of wet ground, the colour back from `THAW_DEPTH` (8.75 u); `lead` widens every ring (water runs 3 u ahead) |
| `reached(x, z, lead = 0)` | the front's melt edge is half past the point (`THAW_REACHED`, 0.375 u) |
| `nearest(x, z, out?)` | the running front's nearest point to (x, z) into `out`, or null without a front |
| `rings` | `Float32Array` of 4 × `[x, z, radius, —]`: 0 the front, 1–3 the patches; a radius < 0 is no ring |
| `melt`, `ice`, `front` | the level-wide melt (0 frozen … 1); the iced water (1 frozen … 0 open); the running front `{ x, z, r }` or null |
| `onPass(fn)`, `register(x, z, kind)` | `fn(x, z, kind)` when the front crosses a registered point → an unsubscribe; a point's registration → its id (the thaw runtime registers the level's trees, roofs, falls and walkable ice for its one-shots; nothing listens with `onPass` today, and the props poll `at`) |
| `pass(p)`, `reset(active, frozen)` | the thaw package's writers (a new level, a crossed point); the architecture's gallery sets `frozen` and `at` by hand for its thawed shots (`EVP.thaw(on)`) |

A thaw from a script runs as the story's does — on the Blossomwood (`&story=waking`):
`await __game.story.run(['toll belfry', 'set bell-waking', 'thaw belfry', 'wait thaw'])` (the order of `set` and `thaw` does not matter — a
release waits for the run's `thaw`); then `__game.game.levelStates.frozen` is false and
`__game.weather.snowHold` null. The front runs on the game's clock: on a loaded GPU it takes several
times its seconds of wall clock ([TESTING_AND_VERIFICATION.md §8.2.2](../development/TESTING_AND_VERIFICATION.md#822-the-bells-of-evermere)).

### 3.10 Camera vistas and sky levels

The dynamic camera of a level's `vista` markers ([OBJECT_CATALOG.md § vista](OBJECT_CATALOG.md#vista))
and what a sky level (`environment.sky`, [LEVEL_FORMAT.md §9.5](LEVEL_FORMAT.md#95-environmentsky-the-sky-city))
builds and how it looks ([SKY_CITY.md](../contracts/SKY_CITY.md) §4.7, §6; typed beside the code:
`CameraVistas.js`, `CameraRig.js`, `World.js`, `Weather.js`, `Sky.js`). A level without vista
markers has `game.vistas === null` and the rig's extras at 1 and 0: its camera is exactly the one
before.

On the game (`__game.game`):

| Member | What it is |
| --- | --- |
| `vistas` | the level's camera vistas (`CameraVistas`, [`src/game/CameraVistas.js`](../../src/game/CameraVistas.js)), made by `_applyLevel` from its `vista` markers (at most `MAX_VISTAS`, 128) and disposed when the level is left; `null` on a level without one. `weight`: how much of the view is the vistas' now (the sum of the eased weights, 0–1). `info()` → `{ count, held, weight, vistas: [{ name, weight, target }] }` — `held`: a vista holds the camera (the level's fov, lift, blur and tilt centre were read when it took hold and come back when it lets go); `target`: the weight it is pulled toward where the player stands (normalised when the weights sum above 1). `list`: the vistas as read (rectangle, `blend`, `minY`, the framing with angles in radians, `null` where it keeps the level's). `apply(dt, playerPos)` runs every play frame from `_updatePlayCamera` (never in photo mode or while a story framing owns the camera: the vistas hold still then); `snap()` makes the next `apply` put every weight at its target at once, as a teleport between two frames does, but leaves the rig's pitch to ease (the glide out of a title camera's own look calls it, below); `dispose()` gives back the fog start, the depth of field's `maxBlur` and `tiltCenter`, the rig's `distanceScale`, `yawOffset` and `lift` and the camera's fov |

On the rig (`__game.rig`) — the view extras (with 1 and 0 the rig computes exactly what it did
without them):

| Member | What it is |
| --- | --- |
| `distanceScale` | multiplies the distance where the camera is placed (1: none); the player's zoom (`distance`, `distanceTarget`) is scaled by it and stays the player's |
| `yawOffset` | radians added to the yaw where the camera is placed (0: none); Q / E still turn `yaw` within its limits |
| `viewDistance` | (getter) the distance the camera is placed at, `distance × distanceScale` — the framing's own while one runs; `state().camera.view` |
| `viewYaw` | (getter) the yaw the camera is placed at, `yaw + yawOffset` — the framing's own while one runs. The move basis (screen-up stays screen-up), `toWorldDirection`, the billboards' `uCameraYaw` and the story effects' pan follow it |

A story framing (`setFraming`, `orbit`) starts from the view as it is: the first one folds the
extras into `yaw` and `distance`, and `resetFraming` eases back to the saved view with them on, so a
shot inside a vista starts and ends without a jump. A big level's far-actor throttle (villagers and
critters beyond max(42, 1.15 × the distance + 4) of the focus update every 4th frame) measures with
`viewDistance`, so a vista's longer view keeps them at the full rate.

**A title camera's own look** (`environment.titleCamera`'s `pitch`, `fov`, `lift`, `yaw`, `dof`, or
a `distance` outside the zoom range: [LEVEL_FORMAT.md §9.2](LEVEL_FORMAT.md#92-optional-fields); any
level) has no hook of its own; checks read the game's private members (`__game.game`): `_cine` (the
title camera as read — `x`, `z`, `y`, `driftX`, `driftZ`, `distance`; `yaw` in radians, 0 without
one; `pitch` (radians), `fov` (degrees), `lift` and `dof`, each null without one), `_titleLook`
(while the title shows its own look: `{ level, base: { fov, lift, blur } }`, the play camera's
values it gives back; null or absent otherwise), `_titleGlide` (through the 2.6 s glide into play:
`t` its seconds, `w` its weight easing 1 → 0 on a half cosine, `from` the title's view, `p` the play
camera's own values as it wrote them last; null or absent otherwise) and `_viewOpenness()` (how
open the view is: the vistas' `weight` in play, 1 while a title with its own look shows,
`w + (1 − w) × weight` through the glide — what `weather.vistaWeight` gets every frame). Through
the glide the rig's `inputEnabled` is false (Q / E and the zoom wait).

On the world (`__game.world`) of a sky level (null, or absent, on any other):

| Member | What it is |
| --- | --- |
| `undersides` | the islands' undersides (the sky kit's `undersideSteps`): `{ object, meshes, emissives, stats, dispose }` — one mesh per material for the whole map (the rock in the terrain's own `sky_rock` material, the hanging moss, the crystals, whose glow `emissives` the world registers), no shadow; `stats`: `{ regions, cells, maxDepth, triangles, crystals, moss, meshes }` |
| `skyScene` | the sky surroundings (`skySurroundingSteps`): `{ object, meshes, update, dispose, stats }` — the cloud sea, the cloud banks (the great cumulus heaps and the towers at the islands' height among them), the wisps and the distant islands and peaks, at most four meshes, none in the shadow pass; `update(dt, view)` runs in `World.update`; `stats`: `{ banks, heaps, towers, puffs, bankTriangles, heapTriangles, towerTriangles, wisps, distantIslands, peaks, distantTriangles, drawCalls }` (Aurelis: 4 heaps, 3 towers) |
| `stats.sky` | `{ undersideMeshes, sceneMeshes }` |
| `falls` | a fall into the void (a `waterfall` with a `drop`) is an entry `{ id, x, z, width, dir, anchor, splash: false, roar: true }` (+ `hidden` in a story group): its `anchor` at the lip (the water surface upstream), no spray bursts or glints, and its roar in `fallAnchors` |

A sky level's look ([SKY_CITY.md §6.7](../contracts/SKY_CITY.md#67-the-look-srcgameskyskylookjs-c);
the values in `SKY_POST` and `SKY_DOME` of [`src/game/sky/SkyLook.js`](../../src/game/sky/SkyLook.js)).
`Climate.applyClimate` writes on every level applied, and gives the page's own back exactly (in the
same arrays) on any other, the renderer's `toneMapping` (`__game.engine.renderer`: 7, Neutral, on a
sky level; the page's ACES, 4, elsewhere), on the diorama look the grade's fields
(`__game.postfx.settings.grade`: `exposure` 1, `vignette` 0.1, `grain` 0, `chromaticAberration` 0,
`highlightsTint` [0.0234, 0.0312, 0.0429] since the gilding pass (× 1.3 of the materials-and-light
pass's third round's [0.018, 0.024, 0.033]; before it [0.012, 0.016, 0.022], the look pass's [0.01, 0.005, 0]) and
`highlightsWarm` 1 since that third round (before it the page's 0),
`shadowsTint` [0.022, 0.015, 0.026] since that pass — [0.03, 0, 0.07] before —; `?look=cinematic` keeps
its film grade) and the dome's two uniforms below; `Weather.setWorld` sets the weather's `skyLevel`,
`levelExposure`, `levelGrade`, `levelFill`, `levelRain` and, since the gilding pass, `levelShade` and
`levelLift` with each level's world (and puts `postfx.settings.grade.highlightsLift` back to 1):

| Member | What it is |
| --- | --- |
| `weather.skyLevel` | the level is a sky level (`skyOf`): its emissives never dim under an overcast sky (`applyEmissiveDay(entries, oc, true)`: the day level is the more of its own and 0.4 × the night's, so the magic, brighter by day than by night, keeps its glow in rain and snow; every other level as before) |
| `weather.vistaWeight` | how open the camera's view is, 0–1, set by the game every frame before `weather.update` (`_viewOpenness()`, above), on every level; only a sky level's look reads it (0 in play on a level without vistas) |
| `weather.levelExposure` | on a sky level's diorama look `SKY_POST.viewExposure`, `{ plain: 0.81, open: 0.965 }` (`open` 0.97 before the gilding pass, `{ 0.82, 1 }` before the materials-and-light pass's third round; null elsewhere and under `?look=cinematic`): each frame the weather's `lighting.settings.exposureMul` × [1 + ((open − 1) × view × high + (plain − 1) × shut) × (1 − night)], where `view` is `vistaWeight`, `high` = smoothstep(27°, 46°, the sun's elevation) and `shut` = (1 − view) × high — the plain diorama camera under a high sun at × 0.81, an opened view under a high sun at × 0.965 (since the gilding pass trimmed less as the camera faces the sun: `view` × `high` is `openK`, `levelShade` below), any view under a low sun (golden hour, dawn) at × 1, the nights as tuned |
| `weather.levelFill` | *(2026-10-29, the third round)* on a sky level's diorama look `SKY_POST.viewFill`, `{ plain: 1.12, open: 0.9 }` (`plain` 1 before the gilding pass; null elsewhere and under `?look=cinematic`): each frame, after the overcast, `lighting.hemi.color` (the sky fill) × [1 + ((open − 1) × view × high + (plain − 1) × shut) × (1 − night)] — an opened view's shade a little deeper under a high sun; recomputed every frame, never accumulated |
| `weather.levelRain` | *(the third round)* on a sky level's diorama look `SKY_POST.rain`, `{ fog: 2, exposure: 1.08 }` (null elsewhere and under `?look=cinematic`): in rain `lighting.settings.fogMul` × (1 + (fog − 1) × r) and `exposureMul` × (1 + (exposure − 1) × r), r the rain's blend × (1 − night) — the rain's veil and light over the sky city's thin day air |
| `weather.levelShade` | *(2026-11-04, the gilding pass)* on a sky level's diorama look `SKY_POST.shadeView`, `[0.2, 0.7]` (null elsewhere and under `?look=cinematic`): each frame the camera's facing into the sun — the cosine of its forward (−sin yaw, −cos yaw) against the sun's direction in the ground plane — takes the opened view's exposure and fill trims back, `openK` = view × high × (1 − smoothstep(0.2, 0.7, facing)) in place of view × high in `levelExposure`'s and `levelFill`'s formulas; every vista and the title face away from the 10 h sun (−0.92 … −0.14), the west side view into it (+0.78) |
| `weather.levelLift` | *(the gilding pass)* on a sky level's diorama look `SKY_POST.viewLift`, `{ plain: 0.8, open: 1 }` (null elsewhere and under `?look=cinematic`): each frame `postfx.settings.grade.highlightsLift` = 1 + ((open − 1) × openK + (plain − 1) × shut) × (1 − night) — the plain camera's highlight lift × 0.8 of the sky grade's, about round 3's |
| `postfx.settings.grade.highlightsLift` | *(the gilding pass; an extra, default 1)* × the grade's `highlightsTint` at its upload (`_updateGrade`, only when it is not 1: the grade bit for bit at 1); only a sky level's `Weather` writes it, every frame (`levelLift`) |
| `weather.levelGrade` | on a sky level's diorama look the grade's base as offsets from the page's (null elsewhere and under `?look=cinematic`): `{ temperature, saturation }` for an opened view (absolute 0 / 1.28) and `{ plainTemperature, plainSaturation }` for the plain camera (0.04 / 1.3, the page's own), eased by `shut`; the saturation's by day only (the nights keep the page's). Added to `tuning`, so the debug panel's sliders still move the grade |
| `lighting.sky.horizonExponent` | the exponent of the dome's gradient from the horizon colour up to the top (a uniform): 0.28 on a sky level — a narrow pale horizon band under the azure, which reaches down to ≈ 10° —, `Sky.HORIZON_EXPONENT` 0.5 on any other (the shader's own path at 0.5: the sky exactly as before) |
| `lighting.sky.cloudBand` | 0–1 (a uniform): the dome's day clouds whiter and fuller ≈ 8–30° above the horizon — 0.7 on a sky level, 0 on any other (the branch skipped); the white only under a sun above ≈ 27°, fully from ≈ 46°, all of it gone by night |
| `lighting.haze`, `lighting.shadowRadius.day` | *(2026-10-29, the materials-and-light pass)* the fog's haze tint (`setHaze`: `{ color, mix, lift, sun }`, `SKY_LIGHT.haze` on a sky level — the horizon turned toward `#e2d5de` at its own luminance, faded in with the sun from 18° to 40° —, null on any other) and the day shadows' PCF radius (4 on a sky level, 2.5 elsewhere); `Climate.showSkyLight` sets both and gives the lighting's own back exactly |
| `game.reflections` | *(2026-10-29)* the floor reflections (`src/engine/world/sky/FloorReflections.js`), null until the first sky level, then one per page: `settings` (`REFLECT_DEFAULTS`, live — `strength`, `steep`, `darken`, `poolStrength`, `steps`, `farStep` …, since the materials-and-light pass's third round `farTexel` (3: below that many px a floor texel is read per pixel), `steepWidth` (2), `along` and `across` (0.5: the near floor's tent); `debug` 1 the reflections alone, 2 false colour, 3 the mask in magenta, 4 false colour — red the far floor, green the steep boost's weight; since the gilding pass 5 the crease's factor in grey and 6 the bounce: red the pixel's own gold-mark share in the city's box — a statue's orb reads 0.25 —, green the blurred key, blue the bounce's weight), and since the gilding pass `crease` (`{ strength 0.2, r 2, to 1.5, jump 0.4, far [0.05, 0.1], coherence 0.5 }`), `upFacing` (0.7) and `bounce` (`{ strength 0.9, tint [1.0, 0.78, 0.68], gain 5, sigma 0.75, sun [0.35, 0.75], white [0.55, 0.85] }`; strength 0 turns it off for a motion A/B); `setWater(water)`, `setCity({ x0, x1, z0, z1, yMin })` (the crease and the bounce only inside it; Game sets the TileMap's bounds ± 6 u, yMin −8), `strip({ crease, bounce })` (a measurement hook: the composite recompiled without a term — programs while it is used —, `strip()` restores both; for cost A/Bs, never toggles of a uniform), `release()`; [SKY_CITY.md §13.3](../contracts/SKY_CITY.md#133-the-interfaces-it-added), [§14.3](../contracts/SKY_CITY.md#143-the-interfaces-it-added) |
| `postfx.sceneStage` | the scene stage PostFX runs between the scene and the DOF (`game.reflections` on a sky level, null elsewhere); with `postfx.enableTimings(true)` its GPU time is `timings.reflect` / `timingsMin.reflect` |

`sandbox/vista.json` asserts the vistas on Aurelis against the level's own vista data — the exact
level framing outside every vista, the snapped framing in each of them, no jump on a real-key walk
into the Grand Viaduct's, a framing round trip, photo mode easing back — and Emberfall's plain camera
(`vistas` null); its steps keep their helpers in `window.VI`:

```bash
npm run check -- --page=game.html "--query=level=aurelis&autostart=1" --out=vista --wait=6000 --fps=0 --strict --script=sandbox/vista.json
```

## 4. `window.__luminati`

Set by [`src/main.js`](../../src/main.js) (`exposeHook`, typed by `LuminatiHooks`), merged in three
steps. It took over the hook of the engine's former name with the rename, every member
under the same name; there is **no alias** under the old global, so a script written before the
rename must be renamed (KNOWN_ISSUES TOOL-21).

| Member | Available | Meaning |
| --- | --- | --- |
| `storage` | at boot | `{ saveLocalLevel, loadLocalLevel, listLocalLevels, loadProjectLevel, PLAYTEST_SLOT }` from [`LevelStorage.js`](../../src/engine/level/LevelStorage.js) |
| `playLocal(level, slot = 'test', query = 'autostart=1')` | at boot | Normalises `level` (any, possibly partial, level object), saves it to browser slot `slot` (slugified) and, 50 ms later, navigates this tab to `?level=local:<slot>&<query>`. Returns the slot name. |
| `level`, `source`, `warnings` | after the level loaded | The normalised level, its source (`levels/emberfall.json`, `campaigns/<c>/levels/<file>.json`, `local:<slot>`) and its normalisation warnings. A campaign started on a chapter variant (`&level=<variant>`, `&as=<variant>`) has the variant's file as its source, while `state().campaign.file` is the base level's id ([CAMPAIGN_FORMAT.md §6.1](CAMPAIGN_FORMAT.md#61-starting)). The level played now is `__game.game.source` (it follows each travel). |
| `fonts` | at boot (filled in as the fonts load) | The font loader's report: `{ lang, px, mode, sources: { latin, ja?, zh? } ('google' \| 'local' \| 'none' \| 'pending'), ms, googleError, localError, remembered, aliases, glyphs }` ([I18N.md §5](I18N.md#5-fonts)): `aliases` the CJK Jersey aliases with their source and `size-adjust`, `glyphs` the pixel glyph faces. |
| `content` | after the level loaded | The content tables installed for the page's language: `{ lang, tables, strings, units, terms, warnings, misses, missCount, missDropped, clearMisses() }` (`ContentText.contentInfo()` and the loader's warnings, [I18N.md §4.3](I18N.md#43-loader-api)); English has none (`tables: []`). `misses`, `missCount` and `missDropped` are live: the texts shown untranslated so far, each `{ key?, name?, source, why }` (`why`: `missing` — no table holds the key —, `stale` — its unit records other English —, `nokey` — the data holds no key for the text, one per English —, `term` — a name with no term; each key, name or keyless English once, at most 500), how many the list holds, and how many more did not fit; `clearMisses()` forgets them. English records none. The tours read them ([I18N.md §4.8](I18N.md#48-call-sites)). |
| `loadMs` | after warm-up | Milliseconds from navigation start to the first gameplay-ready frames. **The readiness signal for scripts.** (Meaningless in a fixed-step bot run, whose page clock is virtual.) |

`playLocal` is how a script plays a level it just built without the dev-server API: the harness
cannot reload a page with new storage otherwise.

**Load timings** (`__game.game.loadStats`, ms): `engine`, `world`, `characters`, `compile`, `map`,
`shadowVariants` (a count), `lastSwap` after a campaign's travel, and — the fonts — `fontsWait`
(how long `_buildLevel` still waited for `ui.fontsReady` once the world and the villagers were
built: 0 when the fonts came in during the build) and `glyphsWait` (the same for the glyphs of the
level's first texts, `fonts.ensure`; Japanese and Chinese only).

## 5. `window.__engine`

The `Engine` instance, exposed when the URL contains `debug` or `autostart` (the rule is in the
`Engine` constructor, so it holds on every page that creates an `Engine`: `exposeGlobal: true`
forces it, `exposeGlobal: false` suppresses it); `Engine.dispose()` deletes it again (if it is
still this engine). The harness's default `--query=autostart=1` therefore exposes it on the
sandbox pages too. Useful members:
`renderer`, `scene`, `camera`, `input`, `time` (`fps`, `delta`, `frame`, `timeScale`),
`renderScale`, `pixelRatio`, `events`, `addSystem`. See
[../architecture/modules/core.md](../architecture/modules/core.md).

## 6. `window.__editor`

Set in the `EditorApp` constructor ([`EditorApp.js`](../../src/editor/EditorApp.js)), typed by
`EditorHooks`:

| Member | What it is |
| --- | --- |
| `app` | the `EditorApp`; `app.ready` resolves once the first level is loaded **and** the 3D view exists (or failed to start) |
| `state` | the `EditorState` — the document, selection, tool, view, undo history |
| `tools` | `{ select, paint, fill, rect, height, stairs, place, spawn, eyedropper, erase }` tool objects |
| `textures` | the shared `TextureLibrary` |
| `view2d` | the `Map2DView` (getter; `null` until mounted) |
| `view3d` | the `Viewport3D` (getter; `null` if the 3D preview could not start). `view3d.busy` is `true` while meshes are still being rebuilt; `view3d.stats` has `drawCalls`, `triangles`, `fps`, `lights` (= `lightPool.activeCount`), `lightDescriptors`… `view3d.props.lightPool` is the engine `LightPool` (`fixed`: `handles` always 12; `pooled`, `active`, `activeCount` / `used`, `descriptors`, `snap()`); `view3d.props.refreshLights(objects, { snap, reset })` / `updateLights(dt, view)` feed and run it (they replace the former `assignLights(focus)`). |
| `ready3d` | a Promise (getter) that resolves after `app.ready` and the 3D view's first full build |
| `seedTextKeys(prefix)` | makes the keys the editor gives new texts deterministic (`state.seedTextKeys`; `null` / no prefix: random again) — scripted checks assert exact keys with it |

Useful for scripts:

| Call | Effect |
| --- | --- |
| `app.run('<command id>')` | Runs any menu command (`file.save`, `edit.undo`, `view.3d`, `level.validate`, … — ids in [INPUT_AND_CONTROLS.md §7.1](INPUT_AND_CONTROLS.md#71-commands)). Commands that open dialogs wait for the user. A disabled command does nothing; `app.canRun(id)` says whether it would run. |
| `app.openProject(name, { confirm })`, `app.openLocal(slot, { confirm })` | Open a level (resolve `true` / `false`; `confirm: false` skips the unsaved-changes question). |
| `app.playtest()` | Validates, saves slot `__playtest__`, opens `game.html?level=local:__playtest__&autostart=1` in the window named `luminati-playtest`; returns `true` (also when the pop-up was blocked — the status bar says so), `false` with a problems dialog when the level is not playable or storage is full. Following the pop-up from the harness: [§10.4](#104-play-test-from-the-editor). |
| `app.validate()` | Shows the "Check for problems" dialog. |
| `app.selectAll()`, `app.focusIds(ids)`, `app.paste(objs)` | Selection helpers. |
| `app.assignTextKeys()` | Level › Assign text keys: reads the levels a campaign's level shares keys with (`app._assignSources()`: a chapter variant's base, a campaign copy's shipped level), then `state.assignTextKeys`; resolves to `{ objects, root }`. |
| `app.findTextKey(input)`, `app.locateTextKey(input)`, `app.showTextKey(hit)` | Edit › Find by text key… without its dialog: `locateTextKey` finds where a key (a GUID in any case, braces and hyphens allowed, a `#line:` tag, `<GUID>.2`) is in the open level (`{ found, key, message, id?, row?, root?, more }`), `showTextKey` selects and shows it, `findTextKey` does both. |
| `app._copiedRead` | A Promise that settles once the file a *Save As* left has been read back for copy-on-write (scripts await it before the next edit). |
| `state.level` | The level document (read it; change it only through `state` methods). |
| `state.addObject(type, x, z, overrides?)`, `updateObject(id, patch)`, `moveObjects(ids, dx, dz)`, `removeObjects(ids)` | Object edits (each is one undo step unless inside `begin()`/`commit()`). |
| `state.setTile(i, j, ch)`, `setHeight(i, j, level)`, `editTiles(cells)` | Terrain edits; `cells = [{ i, j, tile?, height? }]`. |
| `state.setSpawn(x, z, facing?)`, `setLevelProps(patch)` | Player start, level settings. |
| `state.begin(label)` / `commit()` / `cancel()` | Group edits into one undo step (a stroke). |
| `state.undo()`, `redo()`, `canUndo`, `canRedo`, `dirty`, `revision`, `fileRef` | History and save state. |
| `state.select(ids)`, `selection`, `setTool(id)`, `setToolOption(key, value)`, `setView(patch)` | Selection, tools (`brushSize`, `tile`, `objectType`, `heightMode`…), layout (`{ layout: 'split' \| '3d' \| '2d' }`). |
| `state.snapshot()` | A deep copy of the level (what Save writes). |
| `state.assignTextKeys(label?, { sources })`, `state.seedTextKeys(prefix)` | Level › Assign text keys as one undo step (`sources`: the keyed texts of levels this one copies, shared first; returns `{ objects, root }`); deterministic keys for new texts (`seededMint(prefix)`; `null`: random again; throws for an OS path or an empty prefix) — [I18N.md §4.10](I18N.md#410-keys-through-edits-the-editor-the-generators-the-tools) |
| `state.sharedTexts(key)`, `state.otherTexts`, `state.addCopiedTexts(file, texts)`, `state.forgetCopiedTexts(file)` | Copy-on-write's view of other files: the texts other files hold under a key (`[{ file, text, where }]` or undefined); the campaign's other files (set by the app from the story context); the file a *Save As* left, remembered and forgotten |
| `state.origin`, `state.loads` | The content table the document's keys come from (`levels/<name>`, `campaigns/<name>`; '' none — the play-test passes it); how many documents were loaded (an async read compares it) |
| `state.on('change', fn)` | Events: `change`, `selection`, `tool`, `toolOptions`, `view`, `hover`, `dirty`, `history`, `status`. |

Helper modules for editor scripts (import them from an `eval` step):

- [`sandbox/editor_shell.helpers.js`](../../sandbox/editor_shell.helpers.js) —
  `import('/sandbox/editor_shell.helpers.js').then((m) => m.install())` defines `window.T`:
  `T.drag([[x, z], …], { shift, ctrl, alt })` (a synthetic pointer stroke on the 2D map in world
  coordinates; resolves to the object count), `T.click(x, z)`, `T.hover(x, z)`,
  `T.key(key, { ctrl, shift, alt, code })` (a synthetic `keydown` on the focused element; returns
  whether a handler called `preventDefault`), `T.clickText(selector, text)`,
  `T.setInput(elOrSelector, value)`, `T.field(label)` (an inspector control), `T.summary()`,
  `T.frame()`, `T.sleep(ms)`, `T.screen(x, z)`, `T.fire(type, x, z, opts)`, `T.E` (= `__editor`).
  The 2D map must be visible (layout split or 2D). `T.fire` events carry `buttons`: the bit of
  `opts.button` (left 1, middle 4, right 2) on `pointerdown` and on moves with `opts.down`, 0 on
  other moves and on `pointerup` (`opts.buttons` overrides it). A move without `down` during a
  stroke is a lost release to the 2D map — it ends the stroke as cancelled — so stroke moves need
  `down: true` (`T.drag` sets it).
- [`sandbox/editor_perf.helpers.js`](../../sandbox/editor_perf.helpers.js) —
  `import('/sandbox/editor_perf.helpers.js').then((m) => m.install())` defines `window.P`:
  `setup(kind)` (`'vale'` default or `'ember'`: a 64 × 64 test level with ~200 objects),
  `s2d(x, z)` / `s3d(x, z)` (client coordinates of a world point in the 2D map /
  3D view, for real-mouse `drag` steps), `path(view, pts)`, `start()` / `stop(label)` (frame-time
  recorder), `fingerprint()`, `exactCheck()` (3D scene vs a fresh full rebuild).
- [`sandbox/campaign_prepare.js`](../../sandbox/campaign_prepare.js) —
  `import('/sandbox/campaign_prepare.js')` defines `window.CP` for the campaign travel checks
  (`campaign.prepare*.json`): `ready()` (waits for `loadMs`, answers story choices, hashes every
  world right after `Game._buildLevel` into `CP.built`), `travel(to, { x, z, wait, hash, label })`
  (teleport near the exit, stand until the level built ahead is ready or `wait` ms, travel; the
  record has the times, the build phases, the frames meanwhile, `prepUsed`, draw calls, programs,
  the world hash), `walk(dir, ms, { from })` (hold a direction key with a rAF gap probe: `max`,
  `p99`, frames over 25 / 34 ms, long tasks), `hashWorld(world)` (FNV-1a over every object under
  the world's root — names, flags, matrices, materials and their program keys, attributes, index,
  instance matrices — and its colliders, walk surfaces, interactables, lights, emitters, falls,
  fires and shore texels), `programNames()`, `probe()`, `summary()` (medians per route and the
  walks' frames).
- [`sandbox/editor_textkeys.js`](../../sandbox/editor_textkeys.js) —
  `import('/sandbox/editor_textkeys.js').then((m) => m.install('tk'))` (after
  `editor_shell.helpers.js`) defines `window.K` for `sandbox/editor_shell.textkeys.json`: the
  editor (`E`), the key modules (`F` LevelFormat, `CK` ContentKeys, `TK` TextKeys, `S`
  LevelStorage), `ok(c, m)` / `fails` (a failed assertion throws a page error), `expect(seed)`
  (the key the seeded editor gives a text), `obj(id)`, `json(id)`, `tags(v)`, `lines(v)`,
  `keys(o)`, `issues(ids?)`, `hiddenLeak()` (no inspector field shows a key or tag but the
  read-only key lines), `keyLines(field)`, `keyToggle(field)`, `rows(o)`, `until(fn, ms)` and
  `disk(name)` (a project level as the level API reads it from disk).

## 7. Sandbox hooks

Each module sandbox exposes its internals for scripted checks ([`sandbox/`](../../sandbox/)). Each
handle's full member list is the typedef next to its assignment in the sandbox file
(`CoreHandle`, `TerrainHandle`, `SpriteCombatReport`, `VpHandle` …; `src/globals.d.ts` names them):

| Page | Global |
| --- | --- |
| `core.html` | `window.__core` (`engine`, `rig`, `runAllTests()`, `tests.*`, `analyzeAudio()`…); `window.__engine` only with `?debug` / `?autostart` (the harness default) |
| `terrain.html` | `window.__terrain` |
| `props.html` | `window.__props` (`furnitureCheck()` in `?mode=interior`: every furniture piece's colliders against its catalog footprint) |
| `textures.html` | `window.__tex` |
| `sprite_art.html` | `window.__sprites`; with `?mode=hashes` `window.__spriteHashes` (the FNV-1a hash of every existing sheet by name — the baseline of `sandbox/sprite_art.hashes.json`); with `?mode=combat` `window.__spriteCombat` (the combat-sheet report: hash diffs, contrast, timings; `sprite_art.combat.json`) |
| `sprite_runtime.html` | `window.__sb` |
| `lighting.html` / `lighting_engine.html` | `window.__lighting` / `window.__lightEngine` |
| `postfx.html` | `window.__postfx` |
| `ui.html` | `window.__ui`, `window.__sandbox` (with `?combat=1` also `panelProbe()` / `panelOverlaps()`: where the world labels land relative to the HUD panels, and `keycaps()`: the skill slots' keycaps as text, `U1 \| I2 \| O3 \| C4`) |
| `dialog_choice.js` (a module, imported by `ui.choice.json` on `ui.html`) | `window.DC` (`setup()`, `open(lines)`, `at(i)` / `panel()` — where a click on an answer / the window lands —, `state()`, `report()` and one async case per step: `mash()`, `armedSpace()`, `hoverStart()`, `react()`, `restMeasure()` / `restOpen()` (with `restAt`), `arrows()`, `clickStart()`, `windowStart()`, `oneItem()`, `heldCarry()` …; a failed check is a console error and a page error) |
| `ui_art.html` | `window.__uiArt` (`ready`, `show(page)`, `checks()` — every painter case hashed (FNV-1a over size and RGBA) against the baseline `sandbox/ui_art.hashes.json`, recorded while the cases matched mockup G's own code: a changed or missing hash fails; the palette tokens, the Jersey aliases' widths, the scale table and `fitScale`, every shipped title's logo, `canLogo`; throws on a difference —, `hashes()` — the current hashes, to re-record the baseline after an intentional art change —, `info()`, `pause()`): the pixel UI kit, [PIXEL_UI.md §2.1](PIXEL_UI.md#21-the-api-f-core-phase-1) |
| `title_ui.html` | `window.__ui`, `window.__titleUi` (`ready`, `checks()` — every key and pointer path of the chooser, the menu and the language row, the layout and the logo fits; throws on a failure) |
| `map_ui.html` | `window.__ui`, `window.__map` (`ready`, `info()`, `open(on)`, `face(x, z)`, `party(n)`, `hashes()`, `at(where)` — the player on a marker kind or at `[x, z]` —, `clear()` — the world map's layers and the names over the arrow, a waystone or the boss) |
| `party_ui.html` | `window.__ui`, `window.__party` (`menu(open, focus)`, `members`, `state`, `frameList`, `hurt`, `setDown`, `info()`, `mapHashes()`, `L(english, …parts)` — the text a check expects: the English as written in English, else the parts joined (party string keys, `=literal`, `~` the separator) —, `expect` …: the party UI, [ui.md §11a](../architecture/modules/ui.md#11a-party-ui-once-someone-joins)) |
| `story_ui.html` | `window.__ui`, `window.__story` (`journal(open, tab)`, `emote(i, icon, s)`, `cutscene(on)`, `endCard()`, `toasts()`, `hud(on)`, `info()`, `expect(actual, expected, label)` …: the story UI, [ui.md §11](../architecture/modules/ui.md#11-story-ui-story-levels-only)) |
| `combat_fx.html` | `window.__cfx` (`renderTrack(track, seconds, mute)` …) |
| `combat_audio.html` | `window.__caudio` (`results`, `identity()`, `compare(url)` …: the combat audio QA, [audio.md §7](../architecture/modules/audio.md#7-testing-and-offline-rendering)) |
| `enemy_ai.html` | `window.__sb` (`assertAll()`, the brains against a mock `CombatContext` with a `Nav` grid) |
| `editor3d.html` | `window.__vp` (`vp`, `state`, `view()`, `frames(n)`, `hoverWorld`, `clickWorld`, `strokeWorld`, `fire`…) |
| `game_levels.html` | `window.__levelCases` (`CASES`, `runCase(name)`); the module also exports `HOSTILE_NAMES` (the `Object.prototype` names of the `hostile` case, imported by `game_levels.hostile.json`) |
| `level_builder.html` | `window.__smoke` |
| `i18n_tour.js` (a module, imported by an `eval` step on the game page) | `window.IT` (`ready()`, `enter()`, `start()`, `wait(ms)`, `finish()`, `last()`, `tour()`, `talkThrough(npc, answers)`, `drain(answer, ms)`, `show(what)`, `close()`, `misses()`, `counts()`, `log` …): the content-text tour of one level, `sandbox/i18n.tour.json` ([I18N.md §4.8](I18N.md#48-call-sites)) |
| `i18n_campaign.js` (a module, imported by an `eval` step on the game page) | `window.CT` (`go(name)` — a part: `ferryTitle` … `titleAgain`, `rooms`, `party`, and Cinderwatch's companions `camp`, `campTalks`, `ruins`, `caldera`, `selaJoins`, `fullIlse`, `fullOthers` —, `wait()`, `check(label)`, `dismissEnding()`, `talk(id, answer)`, `peek(id, picks, nth)` — a talk held open at its choice or at the `nth` page after the picks, for the script's `shot` —, `resume(answer)` — pages on through the window `peek` left —, `enterBark(id, x, z)` — the player put into a background `enter` event's box, its bark left up —, `settle(id)` — until that event ran to its end —, `member(id)`, `members()`, `rule(id)`, `barkUp()`, `results`, `trail` …) and `window.IT`: the content-text check of the campaigns, the story and the party, `sandbox/i18n.campaign.json` ([I18N.md §4.8](I18N.md#48-call-sites)) |
| `combat_fixture.js` (a module, no page) | `makeCombatFixture()`, `saveCombatFixture()`, `FIXTURE`, `ready()`, `use(points)`, `cinderwatch()`, `tests.*` — see [§3.5](#35-statecombat-combat-levels-only) |
| `dragon.html` | `window.__dragon` (the sheet viewer: `{ sheet, paintMs, stats, cell(name, dir) }`); the module `dragon.js` also exports the fight fixture (`makeDragonFixture()`, `saveDragonFixture()`, slot `dragon-fixture`), `setup()`, `step(n)`, the stagers `introAt`, `moveAt(move, stage)`, `phaseAt`, `deathAt`, `still(pose, dir)`, `skyOver`, `fireballAt`, `leaving`, `perf(move, stage)` and `tests.*` (`sky`, `skyFix`, `outside`, `programs`, `balance`) |
| `siege.html` | `window.__siege` (`CASES`, `runCase(name, { autostart, extra, to })`, `levelOf(name)`, `sheets` — with `?mode=sheets`: `{ ok, presets, ms }`, each preset's festival sheet against its plain sheet) |
| `arid.html` | `window.__arid` (`{ textures, sprites, ms }`: the arid textures and ground sprites painted, the paint time); the module `arid.js` exports `aridValley({ hour })`, the test valley for `__luminati.playLocal` |
| `vq_audio.html` | `window.__vqa` (`ready` — a Promise —, `results` — `{ allOk, ms, checks, … }`: 38 checks by default, 12 with `?only=cost` —, `summary()` — `music` (a line per section: loudness, true peak, centroid, < 250 Hz, the lead's clarity, voices and nodes, `missed`), `priming`, `crossfades`, `stop`, `rtf`, `probes`, `tracks`, `character` (old and now in the compare mode), `sfx`, `amb`, `scenes`, `director` …, `rows` —, `select(name)`, `play(name)` — live playback —, `renders`, `liveSmoke()`): *Vanquish the Evil Dragon*'s audio QA, [audio.md §7](../architecture/modules/audio.md#7-testing-and-offline-rendering) |
| `vq_compare.js` (a module, imported by an `eval` step) | the compare mode's `loadAudioCopy(dir)`, `installTrace` / `traceBegin` / `traceEnd`, `diffChannels`; the in-game music watch of the campaign's suites — `armMusicWatch({ opening })` (the first step: every `startMusic` request and when its track starts, the main thread's long tasks and the loads) and `musicReport(label)` (asserts the latency, `missed`, the bytes kept, the blocks outside a load; reads `__game.audio` and `__luminati.loadMs`) —; `lazyCheck(label)` (`vq_lazy.json`: no Vanquish resource fetched) |
| `vanquish_story.js` (a module, imported by an `eval` step on the game page) | `window.VQ` for the campaign's checks (`window.__game` is read again after every travel): `ready()` (the warm-up; the programs at load per level), `until(fn, ms)`, `idle()`, `skip()`, `talkThrough(stop)` (Space through the running cutscene's windows until `stop()` holds), `plate(name)` (the name plate the dialog shows for a speaker a script names in English — a villager, an actor, `player` — in the page's language, by the story's own speaker lookup: `dialog().speaker === plate('Elder Hesk')` means the same in en, ja and zh; since 2026-10-28), `next(speaker)` (on to that speaker's next line: compares the name the window shows — English only), `press()`, `dialog()`, `killGroups(ids)`, `killPacks()`, `wave(n)`, `foesOf(ids)`, `PACKS`, `WAVES`, `arrived(level)`, `homes(level)`, `placeOf(file, id)` (a marker's place in a level file), `info()`, `brief()`, `programs()`, `samePrograms()`, `check(ok, msg)`, `soft` / `notes`, `fail(msg)`, `game()` |
| `fix_siege.js` (a module, imported by an `eval` step) | `window.FS` for the `fix_siege.*.json` checks: `boot()` / `fresh()` (fixed step: Sunhallow built afresh), `scenario`, `runs`, `diff`, `fnv`, `stateText`, `stepUntil`, `barks`, `watchBarks()`, `freeBarks(seconds, count)`, `siegeBarks`, `heldRun`, `heldTalk`, `setPiece()`, `tally`, `holding`, `foesOf`, `until`, `settle`, `check(ok, msg)`, `failed` |
| `story_cine.js` (a module, imported by an `eval` step) | `makeCineLevel()` / `playCineLevel({ opening, regions, query })` (the cine level, played from a browser slot), `setup()` → `window.CINE` (`G` = `__game`, `g` = the Game, `run(lines)`, `until(flag, ms)`, `cam()` — yaw, pitch, distance, fov, lift, `framed`, `owns`, `rate`, `ts` —, `cine()` = `state().story.cine`, `idle()`, `programs()`, `home()`, `near(a, b, eps)`, `expect(ok, label, got)`, `failed`), and the checks `checkShot()`, `checkSlowmo()`, `checkFlashFade()`, `checkTitle()`, `checkSkip(kind)`, `checkEffects()`, `checkPoses()`, `checkOpening()`; `fix_director.js` adds the director's fix round's checks on it (`checkSilhouette()`, `checkRegionBanner()`, `checkLockOn()`, `checkGroupShot()`, `checkWhiteTravel()`, `checkLegendCampaign()` …) |
| `combat_vq.js`, `combat_hero.js`, `brutes.js`, `swarm.js`, `party_vq.js` (modules, no globals) | the fixtures and checks of the combat core, the swordmaster, the brutes, the swarm and the heroes ([TESTING_AND_VERIFICATION.md §8.2.1](../development/TESTING_AND_VERIFICATION.md#821-vanquish-the-evil-dragon)): each a fixture built in the page (or the combat fixture) and `tests.*` or named checks; `party_vq.js` also the campaign probes — `waveProbe(n, { seconds, keep })` (a careless player in fixed steps on one of the Wyrmspine's waves: seconds, the worst HP, downs, who killed what; `keep`: left mid-fight), `carry(seconds)` (that fight on, then held for a screenshot: `{ quads, foes }`) and `bossProbe({ seconds, every })` (Vorthrax: per phase the cleric's MP, the boss chilled, downs, raises, casts) |
| `evermere_story.js` (a module, imported by an `eval` step on the game page) | `window.EV` for *The Bells of Evermere*'s checks (`window.__game` is read again after every travel; [TESTING_AND_VERIFICATION.md §8.2.2](../development/TESTING_AND_VERIFICATION.md#822-the-bells-of-evermere)): `ready()` (the warm-up; the level's programs at load, `atLoad` by level file), `until(fn, ms)`, `sleep(ms)`, `idle()`, `skip()` (every run skipped until the story is idle, an arrival's travel included), `arrived(id)`, `travelTo(level, entrance)`, `samePrograms()`, `setFlags(...names)`, `toChapter(name)` (the chapters' flags up to that one, from `campaign.json`), `look(x, z)` (the player put there, a moment to draw), `visit(want)` (the smoke's step: the level, file, chapter and party checked, a second look, the programs), `ring(eventId, { flag, arrives, ending, ms = 90000 })` (a scene played in real time with the story answering: the flag after it, the arrival, the ending — within `ms` of wall clock), `foesOf(ids)`, `killGroups(ids)`, `info()`, `brief()`, `drawCalls` (by level file, at its second look), `game()`, `check(ok, msg)` / `fail(msg)` |
| `evermere_lead.js` (a module; import `evermere_story.js` first) | `window.EVL`, the lead author's checks: `record()` / `stopRecord()` / `frames()` (a sample per rendered frame: mode, fader, banner, run, camera, the dialog's line, the title card), `checkOpening(o)`, `dialog()`, `press()`, `next(name)`, `readThrough(stop)` (each line pressed once it has been up its reading time — 0.06 s a character + 0.6 s), `lengths` (each run's seconds at reading pace), `cardClear(id)` / `watchCard` / `cardReport` (the subject outside the card's band), `parked()` (lines over a camera that does not move), `present(id)`, `npc(id)`, `faceOf(id)`, `posOf`, `rowOf` (a villager's sprite row), `framed`, `focusNear`, `proj`, `dialogTop`, `endBox`, `streaks` (the lens streaks' added light against the look's own), `toasts(clear)` (the toasts shown since the last `toasts(true)`, which clears them: `{ t, text, kind }`, `kind` the toast's own — `quest`, `item` … — since 2026-10-28), `itemToasts(id)` (those that gave or took the story item `id`, found by the item's name as the page's language shows it), `says(script, part)` (the dialog shows the `say` line of story script `script` whose English holds `part`, as the page's language shows that line by its key: one check for en, ja and zh), `lineText(script, part)` (that line's text in the page's language; a failed check when no line or more than one holds `part`), `talk`, `region(id)` (a region played to its bell by the hooks, every travel through the real commands), `clearLevel`, `leaveTo`, `tourStops`, `stop(k, want)` (the player at the level's k-th tour stop for a shot; a scene its teleport sets off is skipped and the player put back, then a failed check when the scene took the level elsewhere, a run still holds the player, the level is not `want` there — `'frozen'` / `'thawed'`: the thaw field, the weather's frost hold, the weather off `frost` when thawed — or `k` lies past the level's stops; → the stop, the runs skipped, that state, draw calls, programs, the GPU minimum; since 2026-10-28), `thawBy(flag, ms = 10000, extraMs = 20000)` (a region's bell flag set — a failed check if a run holds the player then: the release would wait for it —, `ms` waited, then within `extraMs` the weather off `frost`, the field thawed and melted, the hold gone, `frostAmount` ≤ 0.02 and no run, else a failed check; since 2026-10-28), `xp(label)` / `xpLog`, `meltWatch()` / `meltReport()`, `atLoadNow`, `groupsHere` |
| `evermere_regions.js` (a module; import `evermere_story.js` first) | `window.RG`, the regions' checks: `reader(on, pace)` (Space pressed when a line has been up its reading time; choices answered from `answers(list)`), `film(name)` / `filmReport()` (the camera every frame, the lines and speakers, the title cards against their subject), `filmWait(ms)` / `filmOver()` (a filmed scene waited for in slices), `gameSleep(ms)` (the game's clock), `flag(name)`, `at(x, z)`, `calm(on)`, `fire(id)`, `stageTrack(flag)` / `stageReport()` (when the front reaches each staged object and when its group switches), `use(id)` (walked into a `use` event's rect, Space once), `packs(prefix)`, `kill(ids)`, `present(id)`, `xp()`, `sheet`, `obj`; and `EV`'s `idle`, `skip`, `info`, `ready`, `arrived`, `samePrograms`, `travelTo`. Every length is on the game's clock |
| `evermere_finale.js` (a module; it imports `evermere_story.js`) | `window.FIN`, the finale's checks: `scene(eventId?, o)` (a cutscene at reading pace with the camera, the cards and the music sampled every frame: its length, the direction before its first line, each line's speaker and parked camera, the cards' subject on screen), `next(name)`, `dialog()`, `press()`, `faults(m, rules)`, `crowded`, `framed`, `overlap`, `measures`, `thing` / `whereIs` / `onScreen` / `sample` / `project`, `fires` / `nearestFire` / `hotNear`, `atTrace(match)` / `atLine`, `streakTexels` / `streakRatio()`, `screenX(group)`, `warmth()` (the world's warmth zones), `brazier(prefix, n)` (a pair's two objects present now), `enterArena()`, `kill(group)`, `cardUp`, `check` / `fail` |
| `frozen_year.js` (a module) | the foundation's smoke level of the world names: `smokeLevel()`, `store()` (slot `zz-frozen-year-smoke`; → its normalisation warnings), `report()` (what the game built: types, bells, warmth, the frost, `envNow`, programs), `programs()`, `cleanup()` |
| `thaw.html`, `thaw.js` | the module installs `window.TH` (in the game, after `await import('/sandbox/thaw.js')`): `ready()`, `view(x, z, dist, pitch, yaw)`, `toll()`, `melt()`, `at(t)` (waits for `t` s of game time since the toll or the change), `gameTime()`, `meter.start()` / `stop()` (the frame gaps from the toll to the end, the GPU / CPU timings), `report()` (`frozen`, `snowHold`, `frostAmount`, `snowCover`, `snowFloor`, the weather, the hour, `envNow`'s, the ice laid, the falls, the story groups, the field, programs, draw calls), `snow95()` (the lit snow's 95th percentile in the scene target, and the brightest lamp), `programs()`, `cleanup()`, `check` / `fail`; it exports `CASES`, `slotOf(name)`, `valleyLevel(name)`, `runCase(name, { extra })` |
| `seasons.html` | `window.__seasons` (`{ textures, trees, sprites, ms }`); the module `seasons.js` exports `seasonPlot(o)`, `CASES`, `playCase(name)`, `ready(name)`, `view(o)`, `samePrograms()`, `hdrStats(g)` (the scene target read back: percentiles of the brightest channel, the streak texels), `auroraLight`, `hostileCrops`, `mapTint` — [SEASONS_LOOK.md §9.1](../design/SEASONS_LOOK.md#91-checks) |
| `props_ev.html` | `window.__propsEv` (`{ textures, ms }`); the module `props_ev.js` exports `propsEvLevel({ hour })` and `install()` → `window.EVP` in the game: `frame(name)` (the gallery's views), `bell(id, framing)` (a close-up under a bell's mouth), `ring(id, power)`, `thaw(on)` (the thaw field set by hand: `at` 1, `frozen` false; off: the field's own), `stats()`, `swing(id)` (the bell's mouth and rotation), `reset()` |
| `combat_ev.js`, `bellwarden.js`, `foes_ev.js`, `foes_ev_field.js` (modules, no globals) | the fixtures and checks of the enemy pack and the core's additions (`saveEvFixture`, slots `combat-ev` / `combat-ev-core`, `watchResources()`, `notHere(label)` — no pack registered, none of its or the bellwarden's modules fetched —, `ready()`, `tests.*`, `core.*`), the bellwarden (`bellwarden()` — the game's kit and look set, the combat fixture swapped in —, `saveFrostFixture()`, `tests.*`, `dps`, `castSheets`, `castHashes()`, `hudShot`, `gpuAt`), the foes (`checkArt()`, `saveFixture({ hour, aurora })`, slot `foes-ev`, `ready()`, `tests.*`, `PROBES` / `probe(name)`) and their field probes on the campaign (`fieldReady()`, `fieldCut(where)`, `fieldProbe(name, { bot, seed, seconds })`) |
| `guardians.html`, `guardians.js` | `window.__guardians` (the sheet viewer: `{ sheet, paintMs, stats, cell(name, dir) }`); the module exports `sheetCheck()`, `makeFixture()` / `saveFixture()` (slot `guardians`), `ready()`, `hart.*` / `mawkin.*` (the fights' checks), `bossProbe(which, o)` / `probeSummary(which)` (resumable: an eval of the probe returns its progress until done), `onLevel(uid, { flags, at, frames })` (a guardian on its campaign level for a screenshot: manual stepping, `story.auto(true)`, the runs before skipped, the wake `flags` of its group set as play sets them — so its scene never runs —, the runs they start skipped, the player put at `at` from it, `frames` stepped, every one drawn since 2026-10-28; → its state and phase, `idle`, `running` and `shot`; `{ flags }` replaced `{ flag }` on 2026-10-28), `inShot(uid, what, lift = 1.2)` (the boss there, alive, present, its sprite shown at opacity ≥ 0.5 and its body `lift` above its feet inside the view and in focus — the depth of field's blur there, `dof.blurPx` by DofShaders' CoC model, at most 2 px since 2026-10-28; the tilt-shift's `dof.tiltPx` reported, not checked —, else a failed check; → the facts read), `settleFocus(min = 0, max = 240)` (frames stepped and every one drawn until the autofocus is within 2 % of the focus range of its target — it eases on drawn frames only —, at least `min`, at most `max`; → the frames stepped), `pose(uid, pose, dir, at)` (held in a pose for a screenshot once the focus has settled, and checked by `inShot`; → `{ pose, dir, shot }`), `bellwarden()`, `joinParty()` |
| `gullet.html` (`gullet_art.js`), `gullet.js` | `window.__gulletArt` (the head's and the arms' sheet sizes, the FX frames' rect counts, the paint time); the module `gullet.js` exports `store()` / `cleanup()` / `forget()` (slot `zz-gullet-bay`), `ready()`, `tests.*` (`load`, `intro`, `slam`, `burst`, `holes`, `surface`, `phase2`, `phase3`, `release`, `levelCard`, `programs`), `probe(o)` / `probeMore()`, and on the real arena `basin()` (the arrival settled in 8-frame steps with real time between, the player and the companions placed alike), `arena({ seed, mode, level })` (an exact replay of a seed since 2026-10-28: the seed, then the combat's whole `reset` and the groups of `BASIN.cleared` — the mole's guards, the boarding's swarm — fallen, so the fight is Old Gullet's alone; a result's `atStart` — the frames and RNG draws since the seed, the scene's end, the head, the player, the allies — compares runs), `contrast({ what })`, `verdict()` (also asserts every fight's `atStart.sceneEnd` alike and returns it as `sceneEnd`), `BASIN` |
| `king.html` (`king_sheet.js`), `king.js` | `window.KING_SHEET` (the sheet's size and counts, or the FX frames'); the module `king.js` installs `window.KING`: `saveFixtures()` (slots `king-court`, `king-rime`), `ready()`, `run(frames, each?, draw = 1)` (engine frames of 1/60 s; `each(i)` → true stops), `fresh({ seed, x, z, god })`, `joinAll()`, `startFight()`, `record()` / `report()`, `programs()`, `toll()` (the Hush Bell's toll, the pack's level system), `king()`, `warmAt(x, z)` (a warm disc through `sys.addWarmth`), `coldAll()`, `COURT`, `check`, `tests.*` (`load`, `moves`, `kneel`, `toll`, `phases`, `release`, `probe`, `still`, `review`, `rimeSilent`, `rime`) |
| `ev_audio.html`, `ev_audio.js` | `window.__eva` (`ready` — a Promise —, `results` — `{ ok, ms, checks, music, sfx, amb, flow, combat, director, … }` —, `play(name)`, `stop()`, `clarityMap(track, section)`): *The Bells of Evermere*'s audio QA, [audio.md §7](../architecture/modules/audio.md#7-testing-and-offline-rendering); the module also exports `evLazyCheck(label)` (`ev_lazy.json`: what of the campaigns' audio a game page fetched) and `evGameCheck` |
| `sky_props.html` (`sky_props.js`) | `window.SKY`, the sky city's props gallery: `ready` (a Promise: the gallery built and drawn), `parts` (the sky kit's table), `factory` (the world's PropFactory), `scene`, `world`, `rig`, `lighting`, `postfx`, `engine`, `items` (`[{ id, type, variant, x, z, object, box }]`: `box` an item's world bounds as built, before the batching took its static meshes), `setHour(h)`, `frame(idOrIndex, view?, { yaw, pitch, dist }?)` (frames one item, or the whole gallery for none; → `{ view, focus, distance, focusDepth }`), `rebuild(params?)` (a Promise: built again, `params` over the URL's), `stats()` → `{ drawCalls, triangles, programs, items, view, hour, world }` (the scene pass's own counts, shadow pass included; `world`: the World's `stats`) |
| `sky_world.html` (`sky_world.js`) | `window.__skyWorld` (`{ slot, warnings, objects }`, set just before the page goes on to the game); the module exports `skyWorldLevel()` (the test level), `SKY_WORLD_SLOT` (`'skytest'`), `SKY_WORLD_SPOTS` (named world points for `__game.teleport`) and `storeSkyWorld()` (normalised and saved to the slot → `{ slot, warnings, level }`); it navigates only on its own page |
| `sky_textures.html` (`sky_textures.js`) | `window.__skytex` (`view`, `ready` — true once drawn —, `paintMs`; in the `lit` and `scene` views also `renderer`, `scene`, `lighting`, `postfx`, `materials` (`skyMaterials`), `frames(n)` (draws `n` frames now), `setTime(h)` and `info()` → `{ view, time, frames, programs, meshes, tris, shaderErrors, paintMs }`); `sandbox/sky_textures.json` shoots every view |
| `sky_gold.js` (a module, in the game) | `window.SKYGOLD`, Aurelis's gold for `sandbox/sky_gold.json` (the gilding pass; root-path import, no `--base`; at 1600 × 900): `ready()` (waits for play, records the programs at load, pins the governor at scale 1, hides the UI), `pin(scale)`, `at(view, opts)` (a standard view — V F C P G S E L — at 10 h, the DOF off unless `opts.dof`, settled, time frozen), `programs()`, `lights()`, `alpha(n)` (the canvas's alpha over n frames: 255), `tour()` (its own 22-view tour, `TOUR`: the standard tour's views and hours without its rain and clear-again stops — draw calls, then the programs against those at load), `ids()` (the exact ID pass: every surface flat in its class's code, no MSAA), `depth()` (the exact depth pass: `{ w, h, z }`, every pixel's view depth in u — `share()` derives the px/u, the bands and the cathedral's box from it), `flatPass(lineOf, tag)`, `share()` (the current view: per band the architecture's pixels and the one gold mask's share, the ID pass's own, the widths), `widths()`, `check(view)` (a standard view against `TARGETS`; returns JSON `{ view, failed, passed, reported, bands }` — a missed painting's target is a console error and a page error, an accepted trade-off (a target with `trade`) a row of `reported`, `{ view, set, what, measured, painting, meetsPainting, bound, src, trade }`, that fails only past its regression `bound`), `exportMaps({ frame })` (the class / band / scale map — and with `frame` the frame — as PNG data URLs, for an offline measurement — the gilding pass's kit is not kept in the repository) and `census()` (every scene material by its ID class, for the classifier); the module's default export is the same object, which also carries its tables (`CLASSES`, `ARCH`, `BANDS`, `CATHEDRAL_BOX`, `VIEWS`, `TOUR`, `TARGETS`, `PAINTING`: the painting's numbers through the same mask; `G3`: `ab9e2d7`'s own values, the mean of 3 runs, from which the trade-offs' bounds are set, and their spread; `TOL`: the bounds' tolerances — `share` 0.01, `cap` 0.015, `one` 0.02, `median` 0.5 px) and helpers (`classOf`, `goldMask`, `localWidth`, `widthSummary`); the targets and bounds: [TESTING_AND_VERIFICATION §8.2.3](../development/TESTING_AND_VERIFICATION.md#823-the-sky-city--aurelis) |
| `governor_check.js` (a module, in the game) | `window.GOV`, the resolution governor in the running game for `sandbox/governor.json` (any level, any size; a title without `autostart`). It judges the windows by the governor's documented defaults written into it as literals (`RULE`: `slowMs` 13.5, `lateMs` 1.1 × 1000 / 60, `busyShare` 0.85, the 0.7 floor; `fastMs` 8.5), never by the instance's own fields, so a governor whose thresholds moved cannot pass by its own measure. `ready()` (the warm-up; installs a recorder on the governor — one row per 0.5 s window it closes, none for the window a hand-back discards: `gpuMs`, `medianMs`, `frameMs`, the scale before and after, the stage minima — and asserts the scale is still 1 and the governor's thresholds are `RULE`'s), `api()` (`postfx.takeTimingsWindow()`: 0 right after `enableTimings(true)`, the window's stage minima summed and a new window begun, `timings` / `timingsMin` untouched, a stage that stops drawing gone from the next window; and a window reads each stage's cheapest frame — the pass alternating ≈ +0 / +6 ms frame by frame, each window closed by 0.3 s of the dear frames, `extra` must read under a quarter of the way from the cheap frame's reading to the dear one's: a mean or the last reading fails), `load(ms)` (an extra full-screen pass of ≈ `ms` at 1600 × 900 at the GTX 1060's boost clock, per pixel, timed as the stage `extra`: one test-only program), `tour(ms, dwell)` (every standard view of the level — Aurelis: the look passes' 22 QA views; another level: its spawn at four hours, the golden-hour photo view and three villagers' spots; a title: the title for ≥ 20 s — `dwell` s each from scale 1: no step allowed), `overload(ms, { down, back, step })` (the load from scale 1 at the start view for `down` s: no sustained overload left above the floor — the last 6 windows all late, slow and busy by `RULE` without a step fail, frames that hover at `lateMs` pass —; with `step`, the default from +20 ms, a first step within 6 s of the load — the rule's own pace is its 6th window, 3.05–3.29 s measured, and one window out of the count costs ≈ 2 s more —; `onTime` whether the last 3 s kept time on average; then off: back to 1 within `back` s, 50 by default — a stall fails, with its last medians and their projections), `cpu(ms, { secs, inside })` (`ms` of busy work a frame for `secs` s, 30 by default, from scale 1: in an engine `update` listener — outside the GPU's queries, no step allowed — or with `inside: true` in a mesh's `onBeforeRender` inside the scene pass's query, where it reads as GPU time: its steps reported, not asserted, KNOWN_ISSUES REN-17; that mesh compiles a program mid-game), `cadence(div, secs)` (the engine stepped on every `div`-th animation frame — 2: 30 Hz — for `secs` s, 45 by default, from scale 1, no load: no step allowed), `trace(phase)` (`[t, scale, gpuMs, medianMs, frameMs, extra ms, view]` rows, `t` from the phase's begin), `views()`, `REC`. Each probe begins its phase before it sets its load or moves the camera (no phase's trace holds another's windows), starts the governor afresh at its own start after 1.5 s at the start view, and reports that start (`start`, s into the phase) with its steps' times counted from it; each probe's summary has the late windows' busy share (`share`: the median over the frame interval) and how many of them counted (`busy`) |

*The Bells of Evermere*'s sandbox globals (`EV`, `EVL`, `RG`, `FIN`, `TH`, `EVP`, `KING`,
`KING_SHEET`, `__eva`, `__seasons`, `__propsEv`, `__guardians`, `__gulletArt`), the sky city's
(`SKY`, `__skyWorld`, `__skytex`, `SKYGOLD`) and the governor check's `GOV` are set through
`/** @type {any} */ (window)` and have no member in `src/globals.d.ts`: the type check does not see
them, and their member lists above follow the code (each module's header comment says more).

The ready-made scripts next to them (`sandbox/*.actions.json`, `sandbox/editor_shell.*.json`,
`sandbox/editor3d.*.actions.json`, `sandbox/editor_perf*.json`, `sandbox/combat.*.json`) are the
best examples of what each hook can do. The combat scripts on the fixture start from any dev-server
page (`--page=sandbox/index.html --query=`), save the fixture and `goto` the game:

```bash
npm run check -- --page=sandbox/index.html --query= --out=fight --fps=0 --script=sandbox/combat.fight.json
npm run check -- --page=sandbox/index.html --query= --out=iframes --fps=0 --script=sandbox/combat.iframes.json
npm run check -- --page=sandbox/index.html --query= --out=death --fps=0 --script=sandbox/combat.death.json
npm run check -- --page=sandbox/index.html --query= --out=boss --fps=0 --script=sandbox/combat.boss.json
npm run check -- --page=game.html --query="level=cinderwatch-pass&autostart=1" --out=fightcw --wait=3000 --fps=0 --script=sandbox/combat.fight.cw.json
npm run check -- --page=game.html --query="level=cinderwatch-pass&autostart=1" --out=bosscw --wait=3000 --fps=0 --script=sandbox/combat.boss.cw.json
npm run check -- --page=game.html --query="level=cinderwatch-pass&autostart=1" --out=programs --wait=3000 --fps=0 --script=sandbox/combat.programs.json
npm run check -- --page=game.html --query="level=cinderwatch-pass&autostart=1" --out=perf --wait=3000 --fps=0 --script=sandbox/combat.perf.json
npm run check -- --page=game.html --query=autostart=1 --out=peaceful --wait=2000 --fps=0 --script=sandbox/combat.peaceful.json
npm run check -- --page=sandbox/index.html --query= --out=play --wait=0 --fps=0 --script=sandbox/combat.play.json      # the fixed-step bot (§10.6)
npm run check -- --page=sandbox/combat_audio.html --query= --out=caudio --wait=1000 --fps=0 --script=sandbox/combat_audio.actions.json
```

`combat.programs.json` and `combat.perf.json` judge frame gaps and GPU timings: run them alone on
the GPU (KNOWN_ISSUES TOOL-18).

## 8. The check harness (`npm run check`)

[`tools/check.mjs`](../../tools/check.mjs) is the project's test runner: it starts its own Vite
dev server (with the level API), opens a page in headless Chrome on the real GPU, collects errors,
runs an optional action script, measures fps and writes screenshots and a JSON report.

```bash
npm run check -- --page=<path.html> --query=<query> --out=<name> [--wait=ms] [--script=file.json] \
                 [--width=px --height=px] [--fps=ms] [--headful] [--keep-cache] [--strict] \
                 [--lang=ja|zh] [--fonts=…] [--base=project] [--dist]
```

| Option | Default | Meaning |
| --- | --- | --- |
| `--page` | `game.html` | Page path relative to the repository root (`editor.html`, `index.html` — the launcher —, `sandbox/terrain.html`, `docs/user/shortcuts.html`…). |
| `--query` | `autostart=1` | Query string without `?`. **The default applies to every page**; pass `--query=` for none, quote values with `&` (`--query="level=starfall-vale&autostart=1"`). |
| `--fonts` | `local` | How the page loads its UI fonts (written to `localStorage['luminati.fonts']` before every navigation, so `goto` steps and the play-test pop-up get it too): `local` (the `@fontsource` copies: no network, the same CJK glyphs every run), `google`, `auto` (the game's default: Google first), `google-fail`, `gstatic-fail`. |
| `--lang` | *(none)* | The language, written to `localStorage['luminati.lang']` the same way (`en`, `ja`, `zh`); `?lang=` in `--query` works for the first page only. |
| `--out` | the page's base name | Output folder `.check/<out>/` (gitignored). Old `*.png` and `report.json` there are deleted first. |
| `--wait` | `4000` | Milliseconds to wait after the `load` event before the first screenshot and the script. |
| `--width`, `--height` | `1600`, `900` | Viewport size. |
| `--script` | none | Action script (JSON array, [§9](#9-action-scripts)), path relative to the repo root (or absolute). |
| `--fps` | `3000` | Length of the initial fps measurement (after `initial.png`); `0` skips it. |
| `--headful` | off | Show the browser window. |
| `--keep-cache` | off | Keep the Vite dependency cache, named after `--out`, for the next run with the same name (by default each run deletes its own). |
| `--strict` | off | Also exit `1` on console errors, console warnings, failed requests and `eval` steps that throw (listed on a `Strict:` line and in `strictFailures`). |
| `--base` | none | Serve the project under a sub-path (Vite's `base`, slashes added: `--base=project` is `/project/`; Git Bash turns an argument `/project/` into a Windows path, which is refused): the page and `goto` steps open under it; root paths an `eval` writes itself do not follow it. |
| `--dist` | off | Check `dist/` through `vite preview` instead of the sources (`npm run build` first; `index.html`, `game.html` and `editor.html`, no level API). |

Environment: `CHROME_PATH` selects the browser; otherwise the first existing of Chrome
(x86 and x64 Program Files) or Edge is used. Chrome runs with `--use-angle=d3d11`,
`--ignore-gpu-blocklist`, `--enable-gpu`, `--enable-webgl` and
`--autoplay-policy=no-user-gesture-required`. Each run picks a random port (5200–5899) and its own
Vite dependency cache (`node_modules/.vite-check/<out>-<pid>`, deleted when the run ends unless
`--keep-cache`), so several checks can run at once. The
browser starts with a fresh temporary profile, so `localStorage` is empty at the start of every
run (levels saved with `playLocal` or the editor survive only within one run, across `goto` steps).

**What it does, in order:** start Vite (root = repo, `vite.config.js`, HMR off; `--dist`: `vite preview`
on `dist/`) → open `http://127.0.0.1:<port>/<page>?<query>` (under `--base`'s sub-path with one) → record the WebGL renderer string → wait `--wait` →
screenshot `initial.png` → measure fps for `--fps` ms (label `initial`) → run the script steps →
close the browser and the server → write `report.json` → print a summary.

**Report** (`.check/<out>/report.json`):

| Field | Content |
| --- | --- |
| `page`, `query` | what was opened |
| `gl` | the unmasked WebGL renderer, e.g. `ANGLE (<vendor>, <GPU> Direct3D11 vs_5_0 ps_5_0, D3D11)`: the last part is ANGLE's backend (D3D11, Vulkan, OpenGL…); `SwiftShader` means no GPU — software rendering, timings meaningless; or `NO WEBGL2` |
| `console` | every console message `{ type, text }` from every watched tab |
| `errors` | console errors, except favicon / `status of 404 (Not Found)` messages |
| `warnings` | console warnings |
| `pageErrors` | uncaught exceptions; harness failures appear here as `HARNESS: …` |
| `failedRequests` | failed requests and responses with HTTP status ≥ 400 (except `/favicon.ico`) |
| `evals` | `{ code, result }` or `{ code, error }` per `eval` step, and `{ code: "tab …", result: <url> }` per `tab` step |
| `fps` | `{ label, fps, p50ms, p95ms }` per measurement (requestAnimationFrame deltas) |
| `shots` | screenshot paths relative to the repo root |
| `base`, `dist` | the sub-path served under (`/` by default) and whether `dist/` was checked |
| `strict`, `strictFailures` | whether `--strict` was given, and with it the reasons it exits 1 besides page errors (`"1 console error"`, `"2 eval steps threw"` …) |

**Exit codes:** `1` when `pageErrors` is not empty (an uncaught page exception or a harness
error) — with `--strict` also when `strictFailures` is not empty — `2` when no Chrome / Edge was
found, an option is invalid or `--dist` finds no `dist/<page>`, otherwise `0`. **Without `--strict`, console errors, warnings, failed requests and throwing
evals do not fail the run** — read the summary (URL, GPU, FPS, the first 20 unique page and console errors,
10 warnings, 10 failed requests, every eval result truncated to 400 characters, screenshot list)
and look at the PNGs.

## 9. Action scripts

A script is a JSON array of steps executed in order. Each step is an object; the keys are tested
in this order and the **first one with a truthy value** decides what the step does: `wait`, `key`,
`press`, `eval`, `shot`, `fps`, `click`, `dblclick`, `move`, `mouse` (only `"down"` / `"up"`),
`drag`, `wheel`, `type` (any defined value, even `""`), `combo`, `goto`, `tab` (any defined value,
even `0`). So `{ "wait": 0 }` alone does nothing, `{ "wait": 0, "shot": "x" }` takes the shot, and a
step with two action keys only runs the first. A step with no recognised key is skipped silently.
Coordinates are viewport CSS pixels — or, for `click`, `dblclick`, `move`, `wheel` and `drag`, a
string: a JavaScript expression evaluated in the page when the step runs, whose value (or its JSON
text) gives them. With [`editor_perf.helpers.js`](../../sandbox/editor_perf.helpers.js) installed,
`{ "drag": "P.path('2d', [[30, 30], [31.5, 30.5]])", "steps": 3 }` drags through world points of the
2D map (`'3d'`: of the 3D view), whatever the window size and layout.

| Step | Example | Effect |
| --- | --- | --- |
| `wait` | `{ "wait": 1000 }` | Sleep (ms). |
| `key` | `{ "key": "KeyW", "hold": 800 }` | Hold a key for `hold` ms (default 300). Names are Puppeteer key names: `KeyW`, `Space`, `ShiftLeft`, `ArrowUp`, `Enter`, `Escape`, `Tab`, `Backquote`, `Digit1`, `F5`… |
| `press` | `{ "press": "Space" }` | Tap a key. Single characters also work (`"b"`, `"]"`, `"3"`). |
| `eval` | `{ "eval": "window.__game.setTime(21)" }` | Evaluate JavaScript in the page. Promises are awaited; the (JSON-serialisable) result or the error text is stored in `evals`. Wrap multi-statement code in an async IIFE and return a string (`JSON.stringify(…)`) for complex values. |
| `shot` | `{ "shot": "night" }` | Screenshot to `.check/<out>/night.png`. |
| `fps` | `{ "fps": 2000, "label": "night" }` | Measure fps / p50 / p95 frame time over `fps` ms. |
| `click` | `{ "click": [800, 450], "button": "right", "count": 2 }` | Mouse click; `button` `left` (default) / `right` / `middle`; `count` 2 sends a real double click. |
| `dblclick` | `{ "dblclick": [800, 450] }` | Double click. |
| `move` | `{ "move": [640, 300], "steps": 10 }` | Move the mouse (hover) in `steps` interpolated moves (default 1). |
| `mouse` | `{ "mouse": "down", "button": "left" }` | Press (`down`) or release (`up`) at the current mouse position. |
| `drag` | `{ "drag": [[400, 300], [600, 300], [600, 500]], "button": "left", "steps": 8, "pause": 30, "modifiers": ["Shift"] }` | A real mouse drag through the points: `steps` moves per segment (default 8), `pause` ms after each segment, `modifiers` held during the drag (`Shift`, `Control`, `Alt`). |
| `wheel` | `{ "wheel": [800, 450], "deltaY": -240 }` | Move there and scroll (`deltaY` default −240, negative = zoom in). |
| `type` | `{ "type": "Mossbrook", "selector": ".le-dialog input", "delay": 10 }` | Type text; with `selector`, triple-click that field first (select its text). `delay` ms between keys (default 10). |
| `combo` | `{ "combo": ["Control", "KeyZ"] }` | Hold every key but the last, tap the last, release (`["Control", "Shift", "KeyS"]`). |
| `goto` | `{ "goto": "game.html?level=local:__playtest__&autostart=1" }` | Navigate (relative to the server's base — the site root, or `--base`'s sub-path — or an absolute `http…` URL). Same origin, so browser storage is kept. |
| `tab` | `{ "tab": "last" }`, `{ "tab": 1 }`, `{ "tab": "last", "timeout": 20000 }` | Continue in another tab: `last` = the newest tab (the last entry of `browser.pages()`) — when that is the current page, the step first **waits** up to `timeout` ms (default 10000) for a new tab and fails (`HARNESS: tab last: no new tab opened …`) if none opens; a number = that index, waited for up to `timeout`. A tab opened during the run then gets the rest of `timeout` to load. The tab gets the same viewport and is watched for errors; every `tab` step is logged in `evals` as `tab …` with the URL. See the note below. |

Keys pressed with `key` / `press` / `combo` are real keyboard events: they go through `Input`, the
title screen and the editor's shortcut dispatch like a user's keys.

**The `tab` step and pop-ups.** The browser starts with an empty `about:blank` tab, so
`browser.pages()` is `[about:blank, <the checked page>, …tabs it opened]` from the start: `tab: 0`
is that blank tab, `tab: 1` the checked page. Right after the editor's `app.playtest()` (or Play /
F5) the pop-up is usually not listed yet; `tab: "last"` then sees that the newest tab is the current
page and waits for the new one, so no `wait` step is needed. A pop-up that is already listed (the
reused `luminati-playtest` window after a second play-test, or a tab opened before a `wait`) is taken
at once. Until 2026-10-07 `last` did not wait and silently stayed on the editor page (KNOWN_ISSUES
TOOL-11); [`sandbox/editor_shell.playtest.json`](../../sandbox/editor_shell.playtest.json) checks
the current behaviour ([§10.4](#104-play-test-from-the-editor)).

## 10. Recipes

### 10.1 Script a playthrough

Verified on Emberfall (`npm run check -- --page=game.html --query=autostart=1 --out=play --wait=1000 --fps=0 --script=play.json`):

```json
[
  { "eval": "(async () => { for (let k = 0; k < 200 && !(window.__luminati && window.__luminati.loadMs); k++) await new Promise((r) => setTimeout(r, 100)); return window.__luminati.loadMs; })()" },
  { "key": "KeyW", "hold": 800 },
  { "eval": "JSON.stringify(window.__game.state().player)" },
  { "eval": "window.__game.talkTo('elder')" },
  { "wait": 600 },
  { "shot": "elder" },
  { "eval": "(async () => { const g = window.__game; for (let k = 0; k < 40 && g.state().dialogOpen; k++) { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true })); await new Promise((r) => setTimeout(r, 50)); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ', bubbles: true })); await new Promise((r) => setTimeout(r, 250)); } return g.state().dialogOpen; })()" },
  { "eval": "window.__game.setTime(21.5)" },
  { "eval": "window.__game.setWeather('rain')" },
  { "eval": "window.__game.photo(true)" },
  { "wait": 1500 },
  { "shot": "night_rain" },
  { "eval": "window.__game.photo(false)" },
  { "eval": "window.__game.map(true)" },
  { "wait": 500 },
  { "shot": "world_map" },
  { "eval": "window.__game.map(false)" },
  { "fps": 2000, "label": "night" },
  { "eval": "JSON.stringify(window.__game.state())" }
]
```

Notes:

- The first step waits for `__luminati.loadMs`, so `--wait` can stay short on any level size.
- The dialog loop presses Space until `dialogOpen` is false. Each press first completes the typing
  line, then advances. It stops at a line's answers, which Space never picks (the elder's talk has
  none): the loop then runs out with `dialogOpen` still true. For a talk with answers, press
  nothing while `ui.dialog.isChoosing` and not yet `isChoiceReady` (each press restarts the
  answers' quiet, also in the 0.2 s after they arm), then dispatch `KeyF` (or `Enter`) — it picks
  the answer under the cursor, the first one unless you dispatched `ArrowDown` before (which also
  makes the list ready at once). In the
  loop above: `const d = g.ui.dialog; const code = !d.isChoosing ? 'Space' : d.isChoiceReady ? 'KeyF' : null;`
  and dispatch `code` when it is not null. For a level NPC whose closing page has a **single**
  choice, F on that answer runs its `rest` / `shop` / `music` action.
- `teleport(x, z)` moves the player instantly; walk with `key` steps to test collisions and stairs.
- `photo(true)` hides the whole UI immediately — the cleanest screenshots.
- Emberfall's NPC ids: `elder`, `innkeeper`, `merchant`, `guard`, `farmer`, `child`, `bard`,
  `scholar`; Cinderwatch Pass's: `maren`, `bram`, `ilse`, `pip`, `odo`, `sela`, `rook` (Ilse, Rook
  and Sela join the party by their talks); Starfall Vale uses readable ids too (`aldous`,
  `marigold`, …); editor-made levels use `npc_1`, `npc_2`, … Read them from
  `window.__game.npcs.map((n) => n.id)`.

### 10.2 Play a level you just built (no dev server needed)

```json
[
  { "eval": "(async () => { for (let k = 0; k < 200 && !(window.__luminati && window.__luminati.loadMs); k++) await new Promise((r) => setTimeout(r, 100)); const { createEmptyLevel, addObject } = await import('/src/engine/level/LevelFormat.js'); const L = createEmptyLevel({ name: 'Probe', width: 16, depth: 12 }); addObject(L, 'npc', 8.5, 5.5, { name: 'Ada' }); return window.__luminati.playLocal(L, 'probe'); })()" },
  { "wait": 1500 },
  { "eval": "(async () => { for (let k = 0; k < 300 && !(window.__luminati && window.__luminati.loadMs); k++) await new Promise((r) => setTimeout(r, 100)); return JSON.stringify({ source: window.__luminati.source, warnings: window.__luminati.warnings, mode: window.__game.state().mode }); })()" },
  { "shot": "probe" }
]
```

`playLocal` navigates the tab, so the next step must wait for the new page's `loadMs` again. The
source becomes `local:probe`. `sandbox/game_levels.html?case=<name>` does the same for its
prepared test levels.

### 10.3 Drive the editor

```bash
npm run check -- --page=editor.html --query=open=emberfall --out=ed --wait=1000 --fps=0 --script=ed.json
```

```json
[
  { "eval": "(async () => { await window.__editor.app.ready; await window.__editor.ready3d; return window.__editor.state.level.objects.length; })()" },
  { "eval": "import('/sandbox/editor_shell.helpers.js').then((m) => m.install())" },
  { "press": "3" },
  { "eval": "T.E.state.setTool('paint'); T.E.state.setToolOption('tile', '.'); T.drag([[10, 10], [14, 10]]).then(() => T.E.state.undoLabel)" },
  { "eval": "(() => { const o = T.E.state.addObject('lamppost', 20.5, 20.5); return o.id; })()" },
  { "combo": ["Control", "KeyZ"] },
  { "eval": "JSON.stringify(T.summary())" },
  { "press": "1" },
  { "wait": 800 },
  { "shot": "editor" }
]
```

Drawing with real mouse input: `drag` steps with client coordinates from
`window.P.s2d(x, z)` / `s3d(x, z)` ([`editor_perf.helpers.js`](../../sandbox/editor_perf.helpers.js)).
Wait for `__editor.view3d.busy === false` before comparing the 3D view with a fresh build.

### 10.4 Play-test from the editor

`app.playtest()` saves the level to browser slot `__playtest__` and opens the game in a pop-up
window named `luminati-playtest` (the harness does not block it: `window.open` called from an `eval`
step returns a window). Two ways to continue in the game, both verified on 2026-09-27:

1. **Follow the pop-up** — `tab: "last"` waits for it to open and load (see the `tab` note in
   [§9](#9-action-scripts); `sandbox/editor_shell.playtest.json` does this with F5):

   ```json
   [
     { "eval": "(async () => { await window.__editor.app.ready; return window.__editor.app.playtest(); })()" },
     { "tab": "last" },
     { "eval": "(async () => { for (let k = 0; k < 300 && !(window.__luminati && window.__luminati.loadMs); k++) await new Promise((r) => setTimeout(r, 100)); return JSON.stringify({ href: location.href, source: window.__luminati.source }); })()" }
   ]
   ```

2. **Navigate the same tab** — `goto` the play-test URL (same origin, so the slot is there):

   ```json
   [
     { "eval": "(async () => { await window.__editor.app.ready; return window.__editor.app.playtest(); })()" },
     { "goto": "game.html?level=local:__playtest__&autostart=1" },
     { "eval": "(async () => { for (let k = 0; k < 300 && !(window.__luminati && window.__luminati.loadMs); k++) await new Promise((r) => setTimeout(r, 100)); return JSON.stringify({ source: window.__luminati.source, level: window.__game.state().level }); })()" }
   ]
   ```

If no tab opens within the step's `timeout` (a blocked pop-up, a level with problems: the editor
shows its problems dialog instead), the step fails the run with `HARNESS: tab last: no new tab
opened …` rather than going on in the editor page.

### 10.5 Measure performance

- `fps` steps give frame-time percentiles; headless Chrome caps them at the compositor rate
  (~57–60 fps), so fps alone cannot prove headroom.
- `window.__game.state().drawCalls` / `triangles` (budget: ≤ ~300 scene draw calls including the
  shadow pass on [the reference hardware](../architecture/PERFORMANCE.md#reference-hardware)) and `world.stats` (build phases, lights, batching).
- GPU stage timings: `window.__game.postfx.enableTimings(true)`, wait a second, then read
  `window.__game.postfx.timings` (smoothed ms per stage) or `timingsMin`.
- The resolution governor: `__game.game.resolution` (`gpuMs`, `medianMs`, `frameMs`, `lateMs`,
  `busyShare`; [§3.1](#31-objects)) and `state().renderScale`. `sandbox/governor.json` (helpers
  `sandbox/governor_check.js`, `window.GOV`) checks it in the game — run it **alone** on the GPU,
  without `--base`:
  `npm run check -- --page=game.html "--query=level=aurelis&autostart=1" --out=gov --wait=0 --fps=0 --strict --script=sandbox/governor.json`
  (also at 1920 × 1080, on Emberfall, Cinderwatch Pass and a title); its decision alone in Node:
  `npm run governor:test`.
- Editor strokes: `sandbox/editor_perf.json` / `editor_perf.stress.json`
  (`npm run check -- --page=editor.html --query=new --out=perf --fps=0 --script=sandbox/editor_perf.json`).
- Details and reference numbers: [../architecture/PERFORMANCE.md](../architecture/PERFORMANCE.md).

### 10.6 The fixed-step play-through bot

[`sandbox/combat_play.js`](../../sandbox/combat_play.js) plays all of Cinderwatch Pass with real
`KeyboardEvent`s (an engine system at order −100 dispatches them before the game reads its input).
The scripts: `combat.play.json` (fixed step, every frame drawn), `combat.play.fast.json` (fixed
step, `renderEvery: 4`), `combat.play.human.json` (fixed step, the human model, every 4th frame),
`combat.play.realtime.json` (the real-time run). The fixed-step ones start with a `goto` to
`game.html?level=cinderwatch-pass&autostart=1&fixedstep=1`, so any `--page` / `--query` works
(`--page=sandbox/index.html --query= --wait=0` loads nothing twice); the real-time one needs
`--page=game.html --query="level=cinderwatch-pass&autostart=1" --wait=5000` and must run alone.

The level is balanced for a party of four (nothing scales with the party; alone it is hard by
design), so the plan recruits it: after the drill reward Rook and Sister Ilse join at the camp, after the rest
Sela at the Crossroads Waystone. The task is `join` (`{ do: 'join', npc, party: true }`): the bot
talks to the villager — every page, its offer's *Walk with me* — and fails unless it is a member
then (one already: nothing to do); it pages on with Space and answers with F once
`ui.dialog.isChoiceReady` (after ArrowDown to the answer it wants). For the planned fall beside Old
Ironhide the members hold back and heal no one (`__game.party.rule(id, 'passive')` and
`__game.party.set(id, 'heal', 'never')`, the test hooks — a player would pick Hold Back and Heal:
Never) and get their rules back at the respawn; with no Old Ironhide left (a fight woke and killed him first — the
expert alone does) the fall and its respawn check are skipped with a note, not a failure; a planned
fall that times out fails and skips its respawn check too (which only added failures of its own).
The bot's `collect()` — its walk over nearby pickups after a fight — leaves alone what the game
would refuse (`CombatSystem.wantsPickup`: a heart at full HP, a mana mote at full MP, a draught at
the cap), as a player would.

| Export | Effect |
| --- | --- |
| `start(opts)` | waits for the combat level, locks the resolution governor, installs the bot. `fixed` (default: the URL has `fixedstep`): the engine is in manual step, and a virtual page clock (`FixedClock`: `setTimeout`, `setInterval`, `requestAnimationFrame`, `performance.now()` from a fixed origin of 1e6 ms) follows the stepped frames — the bot steps at dt = 1/60 from the level's first frame, 30 frames per real task; `fixed: false` restores real time. `renderEvery` (fixed step): draw every n-th frame only (the last frame is drawn before a screenshot). `route`: `'ruins'` (default), `'mire'`, `'full'`, `'boss'` (with `at`, `kill`, `player`, `delay`); `skill`: `'expert'` (default), `'human'` or an object of `{ reaction, miss, burst, pause, healAt, skillDelay, drinkBusy, seed }`; `shop` (default true); `party` (default true: the `join` tasks recruit the party; `false`: alone, the hard way — no `join` task, `/solo` in the summary line); `from` / `to` / `at` / `level` (development slices of the plan) |
| `until(ms = 120000)` | runs until the plan is done, a screenshot is wanted or `ms` of real time passed; in fixed step the game then stays on that frame until the next call (a screenshot shows the frame that asked for it). Returns JSON `{ shot, task, done, frame, t, failed, log }`. A new `until` stops a loop still running from an eval the harness gave up on |
| `verify(ms = 150000)` | the verdict (throws asynchronously on a failure, so the harness exits 1): the plan finished; the drill reward; the route's chests; Lv ≥ 5, ≥ 30 kills, ≥ 50 pickups; the planned death and respawn (route `ruins`); the Whetstone bought at Odo's; the boss down with the results card; programs after load = at load; with `party`, three members at the end. Returns `{ summary, verdict, result, … }` — `summary` is one line of exact numbers printed first by the harness, e.g. `ok \| fixed done \| f 24575 (409.583 s) \| Lv 6 xp 483 gold 283 potions 5 hp 164 \| kills 39 deaths 1 chests 5 pickups 117 \| party 3 kills 10 downs 0 \| boss down 67.983 s [16.650 24.383 26.950] \| hurts 43 dmg 1305 rolls 39 keys 629 \| failed 0 \| digest 30e63b5f` (the `party` part — members, the companions' kills and downs — only when the party has members; `kills` counts every kill, the companions' too); the `digest` hashes the float bits of the player's position and stats and every enemy's position and HP, every frame; `trace` holds it every 10 s of game time (where two runs part), `pace` the real ms per 10 s (not part of the result); `zones` (per zone also `allyKills` / `allyDowns`), `bossAttempts`, `damageBy`, `bought`, `goldSpent`, `draughtsDrunk`, `bossUptime`, `segments` and `party` (`{ members, kills, dmg, hurt, downs, healed, playerDmg, playerKills }`: the companions' kills, damage dealt and taken, downs and HP healed — from the combat's `ally*` events —, the player's own damage and kills) are the balance figures |
| `summary()`, `report()` | the summary / the full report so far (`summary().party`: `{ members, kills, damage, hurt, downs, healed }`; `report().party` as above) |
| `stop()` | removes the bot; in fixed step also gives the page its real clock and the engine its loop back |
| `window.__play` | `{ bot, report, summary, until }` while a bot runs |

The same tree gives the same digest on any GPU load (and with `renderEvery: 4`: rendering feeds
nothing back into the game). A chunk the game loads mid-run — the party's, at the first join
(`Game.ensureParty`) — would arrive in real time; `runFixed` waits for it between two frames
(`chunkLoads`), so it lands on the same frame however fast the frames go. In fixed step, eval
steps must measure real time with `Date.now()` (`performance.now()` is virtual), combat tick
timings read 0, CSS transitions still run in real time, and a fixed-step run is not the same run
as a real-time one (KNOWN_ISSUES TOOL-17).

## 11. Pitfalls

- **Big levels load slowly.** Starfall Vale takes several seconds; wait for `__luminati.loadMs`
  rather than trusting `--wait`.
- **`--query` defaults to `autostart=1`** even for the editor and docs pages; pass `--query=` when
  that matters.
- **Audio** unlocks only after a key or click (the autoplay flag lets Chrome play once unlocked):
  `state().audioReady` stays `false` in a script that never presses a key.
- **The title screen swallows the first key** (without `autostart`), and accepts input only after
  0.45 s.
- **Dialogs block** `talkTo`, `photo` and `map` until they close; check `state().dialogOpen` /
  `busy`.
- **`tab: "last"` takes the newest tab at once unless that is the current page**; then it waits
  (up to `timeout`) for a new one and fails the run if none opens ([§9](#9-action-scripts)).
- **Keys pressed while a text field has focus** never reach the game or the editor shortcuts
  ([INPUT_AND_CONTROLS.md §5](INPUT_AND_CONTROLS.md#5-game-focus-and-browser-rules)); blur fields
  (`document.activeElement.blur()`) before key steps.
- **Screenshots show the live frame**: dust, particles, the clock and villagers move; for
  comparable shots freeze the clock (`window.__game.lighting.timeSpeed = 0`) and use `photo(true)`.
- **A page loaded with `?fixedstep`** (plus `autostart` / `debug`) does not run by itself: only
  `engine.step()` advances it. Use it only for scripts that step the engine (the fixed-step bot).
- **Never commit `.check/`**; it is gitignored scratch output. Do not write test levels into
  `public/levels/` unless the task asks for it (use browser slots via `playLocal`), and never touch an
  untracked level you did not create.
