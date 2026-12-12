# Game architecture — `src/main.js` + `src/game/`

> **Purpose.** How the playable game is put together: how a level file becomes a running 2.5D
> diorama, what runs every frame and in which order, how the player, villagers, critters,
> conversations, weather, ambience and the performance governor work, and which tunables live
> where. Read this before changing anything in `src/game/` or `src/main.js`.
>
> **Audience.** Developers and AI agents working on gameplay, level loading, the demo's look or
> its performance.
>
> **Source of truth.** [`src/main.js`](../../src/main.js),
> [`src/game/Game.js`](../../src/game/Game.js), [`src/game/World.js`](../../src/game/World.js),
> [`Player.js`](../../src/game/Player.js), [`Npc.js`](../../src/game/Npc.js),
> [`Critters.js`](../../src/game/Critters.js), [`dialogue.js`](../../src/game/dialogue.js),
> [`Weather.js`](../../src/game/Weather.js), [`WeatherLook.js`](../../src/game/WeatherLook.js),
> [`LevelLook.js`](../../src/game/LevelLook.js), [`Climate.js`](../../src/game/Climate.js),
> [`CinematicLook.js`](../../src/game/CinematicLook.js),
> [`AudioDirector.js`](../../src/game/AudioDirector.js),
> [`ResolutionGovernor.js`](../../src/game/ResolutionGovernor.js),
> [`Scenery.js`](../../src/game/Scenery.js), [`GroundDetail.js`](../../src/game/GroundDetail.js),
> [`SnowCover.js`](../../src/game/SnowCover.js), [`AtmosphereFog.js`](../../src/game/AtmosphereFog.js),
> [`DebugControls.js`](../../src/game/DebugControls.js), [`config.js`](../../src/game/config.js),
> [`levels.js`](../../src/game/levels.js), the combat modules in
> [`src/game/combat/`](../../src/game/combat/) ([§15](#15-combat-combat-levels-only)) and the
> campaign modules in [`src/game/campaign/`](../../src/game/campaign/) ([§3.9](#39-campaigns-the-level-half-and-swaplevel)),
> the story runtime in [`src/game/story/`](../../src/game/story/StoryRunner.js) ([§3.10](#310-the-story-runtime)),
> the party in [`src/game/party/`](../../src/game/party/Party.js) ([§3.11](#311-the-party)),
> the set pieces of *Vanquish the Evil Dragon* ([§3.13](#313-climate-soundtrack-and-the-set-pieces)),
> *The Bells of Evermere*'s frozen year in [`src/game/thaw/`](../../src/game/thaw/LevelStates.js) and
> its season look in [`src/game/season/`](../../src/game/season/SeasonLook.js) ([§3.14](#314-the-frozen-year-the-seasons-and-the-bells)),
> the sky city's look [`src/game/sky/SkyLook.js`](../../src/game/sky/SkyLook.js) and the camera
> vistas [`CameraVistas.js`](../../src/game/CameraVistas.js) ([§3.15](#315-the-sky-city-the-sky-look-and-camera-vistas)).
> Where this page and the code disagree, the code wins.
>
> **Related.** [OVERVIEW.md](OVERVIEW.md) (the whole system) ·
> [RENDER_PIPELINE.md](RENDER_PIPELINE.md) · [PERFORMANCE.md](PERFORMANCE.md) ·
> [EDITOR.md](EDITOR.md) · engine modules: [level](modules/level.md), [world](modules/world.md),
> [lighting](modules/lighting.md), [ui](modules/ui.md), [core](modules/core.md) ·
> [specs/LEVEL_FORMAT.md](../specs/LEVEL_FORMAT.md) (every level field) ·
> [specs/AUTOMATION_API.md](../specs/AUTOMATION_API.md) (`window.__game`, `window.__luminati`) ·
> [specs/INPUT_AND_CONTROLS.md](../specs/INPUT_AND_CONTROLS.md) ·
> [user/PLAYING_THE_GAME.md](../user/PLAYING_THE_GAME.md) · binding contract:
> [contracts/LEVEL_EDITOR.md §5](../contracts/LEVEL_EDITOR.md) and [ARCHITECTURE.md](../../ARCHITECTURE.md).

![Emberfall: a conversation with the elder at golden hour](../assets/screenshots/emberfall-dialogue.jpg)

---

## 1. The big picture

The game is a thin layer over the engine (`src/engine/`, public API in
[`src/engine/index.js`](../../src/engine/index.js)). It plays **any** `luminati-level` JSON file.
The only Emberfall-specific pieces are the default level name (`DEFAULT_LEVEL = 'emberfall'` in
`main.js`), the eight hand-written conversations in `dialogue.js`, and a few tunables that were
tuned on Emberfall but apply to every level (`config.js`, `AUTO_BOUNDS_MARGINS` in `Game.js`, the
automatic tree-kind mix in `Scenery.js`).

```mermaid
flowchart LR
  subgraph Page["game.html"]
    L["loading screen (div id loading)"]
    APP["canvas container (div id app)"]
  end
  MAIN["src/main.js<br/>boot()"] -->|"resolveLevelFromURL / loadProjectLevel"| LS["engine/level/LevelStorage"]
  MAIN -->|"new Game(level)"| GAME["game/Game"]
  GAME --> ENG["Engine loop<br/>(systems)"]
  GAME --> WORLD["game/World<br/>terrain + props + scenery"]
  GAME --> ACT["Player · Npc · Critters"]
  GAME --> WX["Weather · AudioDirector<br/>ResolutionGovernor"]
  GAME --> UI["engine UI<br/>(dialog, HUD, maps, title)"]
  WORLD -->|"buildLevelTerrain<br/>LevelObjectBuilder"| OB["engine/level/ObjectBuilder"]
  WORLD --> SC["game/Scenery<br/>game/GroundDetail"]
  GAME -->|"conversationFor(obj) per NPC"| DLG["game/dialogue"]
```

| Layer | Owns | Does not own |
| --- | --- | --- |
| `src/main.js` | URL → level resolution, the loading screen (progress bar, error screen with links), `window.__luminati` | anything that renders |
| `Game` | wiring of every engine module, modes (loading / title / play), input shortcuts, interaction and dialogue flow, camera framing, maps, `window.__game` | how the world is built |
| `World` | building the level into the scene and wiring every `BuiltObject` (lights, emissives, emitters, colliders, walk surfaces, updaters), scenery, foliage, snow cover, big-level batching | actors, input, UI |
| `Player`, `Npc`, `Critters` | movement, behaviour and animation of sprites | camera, dialogue text |
| `dialogue.js` | conversation scripts and the built-in NPC actions | where NPCs stand (level data) |
| `Weather` | time-of-day glides, weather blending (light, fog, wind, grade, particles, lamps, water, snow) | the 24 h palette itself (`LightingSystem`) |
| `Climate.js` | a level's climate on the running game: the arid sky keyframes and the camera dust's look ([§3.13](#313-climate-soundtrack-and-the-set-pieces)); since 2026-10-22 the door to the season look (`loadSeasonLook`, `seasonReady`, `showLevelSky`); since 2026-10-28 a sky level's palette, dust and the dome's sea of clouds (`SKY_KEYFRAMES`, `SKY_DUST` of `sky/SkyLook.js`, `lowerCloudsOf`), since 2026-10-29 its post look — the Neutral tone curve, the grade, the dome's look (`SKY_POST`, `SKY_DOME`; [§3.15](#315-the-sky-city-the-sky-look-and-camera-vistas)) and its light beyond the keyframes (`SKY_LIGHT`, `showSkyLight`: the day shadows' radius, the fog's haze) | the arid textures, trees and outer scenery (engine, `Scenery.js`) |
| `CameraVistas.js` | a level's `vista` markers: the play camera's framing eased toward theirs around the player ([§3.15](#315-the-sky-city-the-sky-look-and-camera-vistas)) | the rig's own smoothing and limits (`CameraRig`) |
| `thaw/LevelStates.js` (+ `ThawFront`, `ThawFx`, `ThawKit`, `Frost`; lazy) | a level's `frost` and `states` on the running game: `envNow`, the release, the thaw front and what it stages, the thaw field and the patch's uniforms ([§3.14](#314-the-frozen-year-the-seasons-and-the-bells)) | the thaw field itself (engine, `ThawField.js`), the props that read it |
| `season/SeasonLook.js` (lazy) | a level's season keyframes and the aurora's sky and light (`game.season`), the minimap's frozen palette ([§3.14](#314-the-frozen-year-the-seasons-and-the-bells)) | the season's art (the season kit) |
| `AudioDirector` | the ambience mix (wind, birds, crickets, fire, water; crowd and blaze; on a frozen or seasonal level the Evermere pack's direction) | synthesis (`AudioSystem`) |
| `ResolutionGovernor` | pixel budget and dynamic render scale | post-processing itself |
| `combat/CombatSystem` (combat levels only) | the combat clock, the player kit, enemies, hits, loot, checkpoints, chests, the boss arena, combat feedback, battle music, the combat HUD values, `window.__game.combat` ([§15](#15-combat-combat-levels-only)) | peaceful levels (never created there) |

---

## 2. Entry point: `src/main.js`

`boot()` runs once per page load:

0. **Language, strings and fonts first** ([I18N.md](../specs/I18N.md)): `setLang(resolveLang())`
   (`?lang=`, the saved choice, else English; `<html lang>` follows), `registerCoreStrings()` (the
   loading screen's steps and error page are `t('game.load.*')` / `t('game.error.*')`), and
   `startFonts({ lang, px })` — the UI fonts start loading (Google first, else `dist/`) in parallel
   with the level; `window.__luminati.fonts` is their report.
1. `exposeHook()` installs `window.__luminati` = `{ storage: { saveLocalLevel, loadLocalLevel,
   listLocalLevels, loadProjectLevel, PLAYTEST_SLOT }, playLocal(level, slot = 'test', query =
   'autostart=1') }` — a test hook that stores a (possibly partial) level in browser storage and
   reloads the tab on `?level=local:<slot>`.
2. `progress(0.03, t('game.load.map'))`; the **content tables** start loading
   (`loadContentTables(lang, …)`, English fetches nothing) — a campaign's and the default level's
   at once, a requested level's once its source is known, plus `&i18n=<table>`; then `loadLevel()`:
   `resolveLevelFromURL(location.search)` (see the table), else `loadProjectLevel('emberfall')`.
3. Load failures become a user-facing error `Could not load <what>: <why>` (`err.levelLoad =
   true`; the loading screen shows it in the page's language, `t('game.error.*')`, the console
   in English). A missing project level is normally caught by `loadProjectLevel` itself, which treats
   a non-OK response or an HTML answer (the dev server answers unknown paths with `index.html`) as
   `Level "<name>" not found`. A missing browser slot gives `No level "<slot>" in this browser's
   storage`. `main.js` rewrites two cases: that `not found` of a project level (no HTTP status, or
   404; not for a campaign or a `local:` slot) becomes "`levels/<slug>.json` does not exist", and a
   `SyntaxError` (a file or slot that came back but does not parse) becomes "the level is not
   valid JSON (…)". Any failure of `boot()` (a load
   error or an exception while building the game) then switches the loading screen to `.is-error`,
   shows the message and offers links: **Play Emberfall** (`game.html`; only when another level
   was requested), **Play Cinderwatch Pass** (`game.html?level=cinderwatch-pass`; unless that is
   the level that failed) and **Open the level editor** (`editor.html`). Load errors are logged with `console.warn`, other failures with
   `console.error`.
4. A blank level name becomes `Untitled`; normalisation warnings and `validateLevel` problems go
   to the console as `[Luminati] <source>: …` (they never stop the game).
5. The content tables are awaited (before anything shows the level's text: prose by its key,
   `loc(key, english)`, names as terms, `term(name)`; [I18N.md §4](../specs/I18N.md)), then
   `window.__luminati.content` (`lang, tables, strings, units, terms, warnings`, and live getters
   `misses`, `missCount`, `missDropped`, `clearMisses()`: what was shown untranslated); the loading
   screen's name and the tab title are translated (`term(name)`, `t('game.page.title', { name })`);
   `new Game({ container: #app, level, source, autostart, campaign, lang, fonts })` (a play-test's
   `&i18n=<table>` only adds that table to the chain: the keys are in the level's data),
   `await game.init(progress)`, `game.start()`, `await game.warmedUp`
   (five real frames drawn behind the loader), then `window.__luminati.loadMs` (navigation start →
   first gameplay frame) is set and the loader fades out (`is-done`, removed after 900 ms).
   `window.__luminati` also carries `level`, `source` and `warnings` once the level is loaded.
6. Japanese and Chinese: once play starts, `prefetchGlyphs` loads the glyphs of every translated
   text the page can show (the content tables and the core UI tables) in idle time, so a dialogue
   opened later lays out at once. Not awaited.

The game's page is `game.html`; the front page, `index.html`, is the launcher (a list of every
campaign and level with links here; it ignores any query).

| `game.html` query | Level loaded | `source` string |
| --- | --- | --- |
| *(none)* | `public/levels/emberfall.json` | `levels/emberfall.json` |
| `?level=<name>` | `public/levels/<slugify(name)>.json` (dev and production builds) | `levels/<slug>.json` |
| `?level=local:<slot>` | browser storage slot (`localStorage` key `luminati.level.<slot>`); the editor's play-test uses `local:__playtest__` | `local:<slot>` |
| `?autostart=1` (any value but `0`) | skips the title screen (play-tests, the check harness) | — |
| `?debug` or `?autostart` | the `Engine` also exposes `window.__engine` | — |
| `?look=cinematic` | the page plays with the cinematic look, a film look on top of the diorama look ([§3.12](#312-the-cinematic-look)); any other value (`?look=diorama`): the diorama look; none: a campaign's own `look` (campaign.json), else the diorama look | — |

The canonical description of storage and slugs is
[specs/LEVEL_STORAGE_API.md](../specs/LEVEL_STORAGE_API.md).

---

## 3. `Game` — lifecycle and modes

`Game` ([`src/game/Game.js`](../../src/game/Game.js)) is constructed with a **normalised** level
(`LevelFormat.normalizeLevel` / the `LevelStorage` loaders) and, for a campaign, its
`CampaignRuntime`. The constructor only derives configuration (`_applyLevel`); `init()` builds
everything — the persistent half itself, the level half through `_buildLevel` — and `start()`
begins the loop. A campaign later replaces the level half with `swapLevel` ([§3.9](#39-campaigns-the-level-half-and-swaplevel)).

### 3.1 Construction (no GPU work)

- **Camera framing** `this.camera` = `CAMERA` from `config.js` merged with
  `environment.camera`: `distance` (default 30, clamped 8–80), `pitch` (default 32°, clamped
  10–80), `minDistance = min(18, distance)`, `maxDistance = max(42, distance)`, fov 28.
- **Fog start** `setFogStart(distance − 7)` writes the shared uniform `uFogStart`
  ([§11.4](#114-atmospherefogjs--fog-that-starts-in-front-of-the-player)) — a campaign's
  `swapLevel` runs `_applyLevel` again, so every level gets its own.
- **Focus bounds** `_resolveCameraBounds(environment.camera.bounds)`: three rects `near / mid /
  far` (one rect or `{ near, mid, far }` in the file; swapped min/max are accepted). Without
  bounds they are computed from the walkable area (`computeCameraBounds(level, 0)`) shrunk by
  `AUTO_BOUNDS_MARGINS` — Emberfall's hand-tuned margins (near `x 1.8, north 0.5, south 0.8`,
  mid `3.5 / 0.5 / 2`, far `4.5 / 1 / 3`).
- **High ground** `environment.highGround = { minY, pitch }`: above `minY` the gameplay pitch
  becomes `pitch` (Windmill Hill tilts down a little).
- **Title camera** `environment.titleCamera` (`x, z, y, driftX, driftZ, distance`, and since
  2026-10-29 an optional framing of its own: `pitch, fov, lift, yaw, dof`). The fallbacks are:
  - position: the middle of the mid bounds, at the most common walkable height (`_typicalGround()`)
    plus 0.5;
  - drift: `min(7, ¼ of the mid-bounds width)` and `min(5, ¼ of its depth)`;
  - distance: `clamp(max(level.width, level.depth) × 0.8, 22, 35)` (the level size in tiles); any
    distance, given or computed, is finally clamped to 8–80;
  - framing: `pitch` 8–80°, `fov` 16–70°, `lift` −5–30 u, `dof` 0–1.5 (× the blur), each null
    when absent (the play camera's); `yaw` −60–60°, 0 without one (the centre the drift swings
    round). Any of them gives the title its own look, honours a distance outside the play
    camera's zoom range, and gives play a glide out of it ([§3.15](#315-the-sky-city-the-sky-look-and-camera-vistas));
    a distance alone stays clamped by the zoom range, as before.
- `regions` = every `region` object (HUD plate, arrival banners, world-map names).
- State: `mode` (`'loading' | 'title' | 'play' | 'travel'` — `travel` while a campaign switches levels), `photoMode`, `mapOpen`, `busy` (a conversation
  or fade is running — the player is frozen), `inventory` (`{ apples: 0 }` plus shop items; a
  null-prototype object, since item names are level data), `visits` (per-NPC talk counter),
  `warmedUp` (a promise).
- **Combat** `combatEnabled = levelHasCombat(level)` (`environment.combat === true`, or not
  `false` and the level has an `enemy` object); `combat = null` until `init` creates the
  `CombatSystem` ([§15](#15-combat-combat-levels-only)). Peaceful levels never create it.
- **A campaign's player and keys** (campaign.json `player`, `controls`;
  [DRAGON_CAMPAIGN.md §5.1](../contracts/DRAGON_CAMPAIGN.md#51-campaignjson)), read once in the
  constructor and kept for the page: `playerName` (`player.name`, the name the story shows for the
  speaker `player` — `StoryRunner`; `''` without one), `playerLook` (`player.preset` / `player.spec`
  → `Player`'s `look`, or null: the traveler), `playerKit` (`player.kit`: `'traveler'`, the default,
  or `'swordmaster'` — read by `PlayerCombat`) and `controls` (`{ time, weather }`, frozen: `false`
  when the campaign turned T / R off — the key does nothing and both legends leave it out; the
  `cycleTime` / `cycleWeather` hooks still work). A campaign's `progress` (`{ level, potions }`) is
  no `Game` field: `CampaignState`'s `startProgress` seeds a new journey's combat progress with it,
  and the first combat level imports it (`importProgress`: HP, MP and SP full). A single level has
  none of these (an empty name, the traveler, both keys on).

### 3.2 `init(onProgress)` — build order

```mermaid
sequenceDiagram
  autonumber
  participant HTML as game.html loader
  participant Main as main.js boot()
  participant Store as LevelStorage
  participant Game
  participant World
  participant GL as renderer.compileAsync
  HTML->>Main: module script runs
  Main->>Main: exposeHook() sets window.__luminati
  Main->>Store: resolveLevelFromURL() or loadProjectLevel('emberfall')
  Store-->>Main: level, warnings, source
  Main->>Game: new Game({ container, level, source, autostart })
  Main->>Game: await init(progress)
  Game->>Game: installFogStart(), Engine, TextureLibrary, LightingSystem
  Game->>Game: Particles, GodRays, SpriteManager, CameraRig, PostFX, ResolutionGovernor, UI, AudioSystem
  Game->>World: await build() with progress scaled by 0.9
  World-->>Game: tileMap, lights, interactables, fires, falls, batching
  Game->>GL: earlyCompile = compile scene for postfx.sceneTarget
  Game->>Game: 0.92 Player, Npcs (conversationFor), Critters, BlobBatch, sprite fill
  Game->>Game: Weather, AudioDirector, HUD and dialog setup, debug panel, maps
  Game->>Game: addSystem lighting (-10), game (0), audio (20), render fn
  Game->>GL: 0.96 rain and snow on, one-particle bursts far below, await both compiles
  Game->>Game: postfx.warmup(), shadow primer (one proxy per depth variant), precipitation off, start weather, window.__game
  Main->>Game: start() draws 5 warm frames, title or gameplay
  Main->>Game: await warmedUp
  Main->>HTML: fade the loader out
```

Step by step (progress fractions are those shown on the loading bar):

| Progress | Label | Work |
| --- | --- | --- |
| — | — | `installFogStart()` patches three's fog chunks to read the fog start from the uniform `uFogStart` **before any material compiles** (the constructor's `_applyLevel` already set it to `camera.distance − 7`; see [§11.4](#114-atmospherefogjs--fog-that-starts-in-front-of-the-player)). |
| — | — | `Engine({ container, maxPixelRatio: 1.25 })`; `TextureLibrary({ seed: 1337, anisotropy: 4 })`; `LightingSystem(engine, { timeOfDay: environment.timeOfDay ?? 17.2 (wrapped into 0–24), shadowExtent: 26, sunPath: SUN_PATH, moonPath: MOON_PATH, keyframes: DEFAULT_KEYFRAMES + KEYFRAME_OVERRIDES })`, `sky.lowerClouds = 0.25` (then `applyClimate` sets the level's: a sky level's `sky.lowerClouds`, 0.8 without one), `timeSpeed = environment.clock === false ? 0 : TIME_SPEED`, clock **paused** until gameplay. |
| — | — | `Particles(scene)`, `GodRays({ gain: 0.2 })`, `SpriteManager(camera)`, `CameraRig(camera, { ...camera, yaw: 0, lookAhead: 1.3 })` with `bounds = mid`. |
| — | — | `PostFX(renderer, scene, camera, { maxTaps: 64, samples })` — 2× MSAA when the drawing buffer exceeds 1.8 MP, else 4× — then `_tunePost()` (the demo's DOF / bloom / grade values; with `?look=cinematic` the cinematic look on top, [§3.12](#312-the-cinematic-look)), a resize listener, `ResolutionGovernor`. |
| — | — | `UI(document.body, { lang, fonts })`, `AudioSystem({ volume: 0.6 })`; the wait for `ui.fontsReady` starts here (awaited after the villagers, below). A campaign's `LightPool` of 12 (`fixed: true`); the combat VFX lights on every level (`await import` of `VfxLights.js`, `new VfxLights(lighting)`: 4 point lights, parked — [§4.4](#44-lights-emissives-and-emitters)); `applyClimate(this, this.env)` — the level's climate on the lighting before the world is built ([§3.13](#313-climate-soundtrack-and-the-set-pieces)), and for a level with a `season` or an `aurora` the season look's load (awaited in `_buildLevel` with `seasonReady()`, where the frozen year's runtime is imported too for a level with a `frost` or `states` — [§3.14](#314-the-frozen-year-the-seasons-and-the-bells)); on the cinematic look `applyLevelLook` — the level's own lens streaks ([§3.12](#312-the-cinematic-look)). |
| ≈ 0.07–0.79 | World labels (`t('game.load.textures' … 'merge')`; World fraction × 0.9) | `World.build()` ([§4](#4-world--building-a-level-into-the-scene)). Big levels then call `lighting.setShadowDepthRange(60, 45)`. |
| — | — | `earlyCompile = _compileScene()` — the world's programs start compiling in parallel (`KHR_parallel_shader_compile`) while actors are created. |
| 0.92 | `t('game.load.villagers')` (Waking the villagers) | `Game.posed` = `posedNames(level, campaign.story)` (who the story's scripts pose, [§3.13](#313-climate-soundtrack-and-the-set-pieces)); where the level's characters use *The Bells of Evermere*'s sprite parts, `await characterKitFor(…)` ([§3.14](#314-the-frozen-year-the-seasons-and-the-bells)); `Player` (combat levels: the sword and the combat sheet, [§5](#5-player); a campaign's `playerLook`; on a peaceful level the festival sheet when the story poses `player`) (added to the scene and the `SpriteManager`, `lighting.followTarget(player.sprite)`), `_ensureStandingSpawn()`, one `Npc` per `npc` object (`npcDef(obj, posed)`; sheets cached per preset — and per festival sheet; a failing NPC is skipped with a warning), `Critters`, the chicken "threats" list, the far-actor throttle (big levels). |
| — | — | **The fonts** (`_fontsIn`): `await ui.fontsReady` (`loadStats.fontsWait`: what the build still waited) and, in Japanese and Chinese, the glyphs of what the level shows first (`fonts.ensure`, started with the world build by `_glyphsFor`, which looks `_shownTexts()` up inside `quietly()`: nothing is shown yet, so an untranslated text records no miss; `loadStats.glyphsWait`) — before the HUD's first layout. |
| 0.94 | `t('game.load.blades')` (Sharpening blades) | Combat levels only: `await import('./combat/CombatSystem.js')` (dynamic: peaceful levels never download or parse the combat code — Vite puts it in its own chunk; only the import-free `combat/bindings.js` is static), `new CombatSystem({ game })`, `await combat.load()` — enemy sheets, the FX atlas, `FxQuads`, `GroundMarkers` (its height texture bakes in ≤ 6 ms slices), every enemy (and the boss's adds, hidden), the enemies' walk grid (`Nav`, ≈ 20 ms on Cinderwatch) and zones, `UI.useCombatUI(…)` + `ui.enableCombat()`, the combat bindings ([§15](#15-combat-combat-levels-only)); before the player's kit and the companions, the heroes' look stages that can play there (each its own chunk, imported in parallel: [§15](#15-combat-combat-levels-only), *The heroes' looks*). |
| — | — | `BlobBatch` (big levels and combat levels), `registerEmissive(sprite.material, SPRITE_FILL)` on every character, critter and enemy sprite, `makeShadowOnly(shadowProxy)` on big levels and combat levels, `Weather`, `AudioDirector` (also handed `world.blazes`, the villagers and the rig's focus point for the `crowd` / `blaze` ambience, [§10](#10-audiodirector--the-ambience-mix)). |
| — | — | HUD (`setControls` with translated rows `{ keys, label, id }`; combat levels then `combat.setupUI()`: the combat legend, vitals and skill slots), `setLocation(..._levelPlate())` (`term(level.name)`, `loc(textKeyOf(level, 'subtitle'), subtitle)`), prompt key hint `Space`, dialog speed 55 chars/s with a `blip` on every second non-space character, `buildDebugControls(this)`, `_setupMaps()` (combat levels end it with `combat.attachMaps(map)`: enemy dots, chest markers only once discovered, the boss marker). |
| — | — | Frame wiring ([§3.4](#34-the-frame)). |
| 0.96 | `t('game.load.warmup')` (Warming up the lanterns) | Rig snapped to the player; rain and snow intensity forced to 1; one `particles.update`; one-particle `splash` / `sparkle` (only when a waterfall splashes) and `footstep` bursts at y = −1000 (their pools are created on first use); combat levels: `combat.warmup(far)` (combat textures, one FX quad and one marker far below, one particle of every combat burst); `await earlyCompile`; `await _compileScene()`; `postfx.warmup()`; `_primeShadows()` — one shadow-only proxy per depth-program variant of the level's casters (`ShadowCasters.primeShadowPrograms`, KNOWN_ISSUES REN-13: `compileAsync` builds no shadow-pass programs, and three.js builds a caster kind's depth program when one first enters the sun's shadow frustum), far below the world and drawn only by the shadow pass of the warm-up frames, disposed when `warmedUp` resolves; precipitation back to 0; the level's starting weather applied instantly; `_exposeGlobal()`. |
| 1 | `t('game.load.ready')` | `loadStats = { engine, world, characters, compile, map }` (milliseconds), plus `shadowVariants` (the primer's proxy count), `fontsWait` and `glyphsWait`. |

> **Why compile against `postfx.sceneTarget`?** three.js keys programs by the render target they
> draw into. The scene renders into PostFX's linear HDR target; compiling for the canvas would
> build unused sRGB variants and leave the real ones to stall the first frame (or the first rain).
> See [RENDER_PIPELINE.md](RENDER_PIPELINE.md) and the invariant in [CLAUDE.md](../../CLAUDE.md).

### 3.3 Modes: title and gameplay

```mermaid
stateDiagram-v2
  [*] --> loading
  loading --> title: start() without autostart
  loading --> play: start() with ?autostart (enterGameplay instant)
  title --> play: title dismissed (any key or click)
  play --> play: photo mode, world map, conversations (sub-states)
```

- `start()` sets `_warmFrames = 5` and starts the engine loop. During those frames `update()`
  keeps rain and snow at full intensity, because ANGLE finishes some programs only at their first
  real draw and the shadow-depth variants are built by the shadow pass (the shadow primer's proxies give it
  every caster kind of the level, wherever it stands); the fifth frame calls
  `combat.endWarmup()` (frees the warm instances, records `programsAtLoad`) and resolves
  `warmedUp`.
- **Title** (`showTitle`): `mode = 'title'`, the player's x-ray silhouette off, clock paused, the
  rig follows a drifting cinematic target (`_updateCinematic`: slow sine drift, yaw ±18° round the
  title's `yaw`, distance ±3; a title camera with a framing of its own shows it, `_showTitleLook`,
  [§3.15](#315-the-sky-city-the-sky-look-and-camera-vistas)).
  `ui.title.show({ title, subtitle, prompt, credit, titleSource, languages, lang, onLanguage })` uses `environment.title` by the keys the level holds (`_titleTexts`:
  `loc(textKeyOf(level, 'title.<k>'), text)`; defaults: the level name as a term in capitals, `level.subtitle` by its key,
  else the UI strings `game.default.subtitle` "A Luminati 2.5D Level", `game.default.prompt` "Press any
  key" and `game.default.credit` "Luminati 2.5D Pixel-Art Engine · three.js"; a blank title or prompt takes its
  default, a subtitle or credit set to `''` stays blank; `titleSource` the English name for the
  wordmark under a translated logo), and the language row (`TITLE_LANGUAGES`; `onLanguage` = `setLanguage`: save the choice
  and reload, [I18N.md §1](../specs/I18N.md#1-choosing-the-language)). A level loaded from `levels/<slug>.json` whose slug is
  one of `SHIPPED_LEVELS` ([`levels.js`](../../src/game/levels.js)) also passes
  `destinations: SHIPPED_LEVELS, current: slug` (the ◂ label ▸ row); when the title resolves on
  another destination the page navigates to `?level=<destination>` (other query parameters kept,
  `autostart` dropped). Dismissing it unlocks WebAudio and calls `enterGameplay()`.
- **Gameplay** (`enterGameplay({ instant })`): `mode = 'play'`, silhouette on, clock running, rig
  on the player at yaw 0 and the level pitch / distance — after a title with its own look, by a
  2.6 s glide out of it (`_beginTitleGlide`,
  [§3.15](#315-the-sky-city-the-sky-look-and-camera-vistas)). `instant` (autostart) snaps the camera
  and DOF and arms a one-shot audio unlock on the first key / pointer press (which also starts
  the music — unless that key is the music key itself). Otherwise the music starts right away
  (`environment.music !== false`; the level's own track with `environment.soundtrack`,
  `_levelMusic`). After 0.2 s (instant) or 0.9 s the level banner shows for 3.2 s and the
  controls legend appears. **An opening on black** (`story.openingRun()`: the first queued `arrive`
  run's script fades in before anything else; [STORY_SCRIPT.md §9.2](../specs/STORY_SCRIPT.md#92-staging))
  covers the screen before the first frame (`ui.fader.set(1, '#000')`), snaps the camera to the
  player, shows no level banner and leaves the music to the script when it starts some; on a
  campaign the controls legend then stays folded — its tab, *[H] Show controls*, says how to open
  it —, on a single level it opens as always. (Until then, from `init`, the legend is folded
  without its tab, `showHelp(false, { tab: false })`, so no tab flashes up before it opens.)

### 3.4 The frame

The engine's loop order (see [modules/core.md](modules/core.md)) with the game's systems:

```mermaid
flowchart TD
  B["LightingSystem.update (order -10)<br/>clock, palette, lights, fog, sky"]
  B --> C["Game.update (order 0)"]
  C --> D["AudioSystem.update (order 20)"]
  D --> E["LightingSystem.lateUpdate<br/>shadow frustum around the rig"]
  E --> F["event lateUpdate: ui.update(dt, camera, input)<br/>dialog input, prompt, HUD, maps"]
  F --> G["render fn: postfx.setFocus(player chest depth / story look,<br/>immediate on a story cut)<br/>postfx.render(dt)"]
  G --> H["event afterRender: debug stats"]
  H --> I["input.endFrame()"]
```

`Game.update(dt)` runs these steps, in this order:

1. **Talk cooldown** ticks down (`TALK_COOLDOWN = 0.8` s after a conversation, during which
   confirm cannot start a new one). A `confirm` pressed while it runs and no dialog is open — the
   player still tapping through the talk that ended — puts it back up to at least
   `TALK_QUIET = 0.4` s, so a new talk needs a moment without a press (mashing Space on past a
   talk's end no longer starts the same villager's talk again).
2. **Shortcuts** (only in `play`):
   - `debug` toggles the debug panel, even with the map open or during a conversation.
   - `map` opens the world map, except while talking or in photo mode. `map` or `cancel` closes it.
   - With the map closed, `help` toggles the legend.
   - With the map closed and no conversation running: `photo` (or `cancel` in photo mode), `time`
     (`cycleTime`), `weather` (`cycleWeather`) and `music` (toggle + toast). `time` and `weather`
     only while the campaign's `controls` leave them on ([§3.1](#31-construction-no-gpu-work)).

   `cancel` is bound to **Escape and Backspace** (`Input.DEFAULT_BINDINGS`), so Backspace also
   closes the map and leaves photo mode. All bindings:
   [specs/INPUT_AND_CONTROLS.md](../specs/INPUT_AND_CONTROLS.md).
3. **Player and combat**: `active = playing && !talking && !mapOpen && !photoMode`;
   `ambient = !active && playing && !mapOpen && !photoMode && !!story.run` (inactive only because
   a story run holds the player — a cutscene, a talk script);
   `frozen = !playing || talking || mapOpen || (combat && (photoMode || combat.locksPlayer))` (the
   extra term only exists on combat levels); `combat.update(dt, active, ambient)` (input → player
   action, enemies, projectiles, hits, in sub-steps — or, on a set-piece level with `ambient`, the
   **ambient step**, [§15](#15-combat-combat-levels-only)); `player.update(dt, input)` (locomotion
   only while no combat action runs); `combat.afterPlayer(dt, active, ambient)` (separation, arena
   clamp, pickups, checkpoints, dormancy, lock-on / boss focus, engagement, music, HUD, labels,
   minimap); `story.update(dt)` ([§3.10](#310-the-story-runtime)); `party.update(dt)` while playing
   with no map ([§3.11](#311-the-party)); silhouette brightness `lerp(1, 0.5, nightFactor)`. While
   the story has the camera (`story.ownsCamera`, or a `shot`'s framing and its ease back:
   `rig.framed`) the player's x-ray silhouette is off at once (`fadeSilhouette(true, 1)`) and the
   talk silhouette is none — they painted the hidden player over a close-up's subject.
4. **Interaction prompt** (play, not talking, not photo, map closed, no combat lock): `_findInteractable()`;
   show the prompt over the NPC (`Talk`, 2.35 u up, 1.9 for the `child` preset) or at the
   object's prompt point with its label (`promptLabel(it)`: a built-in verb —
   `BUILTIN_LABELS`, also an exit's or event's data label that is one — as `t('game.prompt.<id>')`,
   any other exit or event label by the key its object holds, `textKeyOf(it.object, 'label')`; the
   interactable keeps its English `label`); on `confirm` (and no cooldown) the press is consumed
   (`input.consumeAction('confirm')`, so the dialog does not also see it) and `_interact()`
   starts.
5. **Villagers and critters**: every NPC `update(dt, ctx)`; on big levels far actors are
   throttled ([§6.4](#64-far-actor-throttling-big-levels)). `critters.update(dt, { player, threats })`.
6. **Camera**: the glide out of a title camera's own look ends first when a story's framing or
   camera took over or another level is played (`_endTitleGlide`); `rig.inputEnabled = playing &&
   !talking && !mapOpen && !_titleGlide`; title → `_updateCinematic`,
   play → `_updatePlayCamera(dt)` ([§3.6](#36-camera-framing); the level's camera vistas ease there,
   and the glide blends the title's view over them,
   [§3.15](#315-the-sky-city-the-sky-look-and-camera-vistas)); `rig.update(dt, input)`;
   `spriteManager.update(dt)`; `blobs.update()`.
7. **World and atmosphere**: the `dust` emitter follows the camera focus
   (`focus + (0, 1.2, −2)`); `weather.zoomFog = clamp(((distance₀ − 7) / (distance − 7))², 0.4, 1)`;
   `weather.vistaWeight = _viewOpenness()` (how open the view is: a sky level's day exposure and
   grade base follow it, [§9](#9-weather--time-glides-and-weather-blending));
   `weather.update(dt)` (on a page that had a frost, ending in the frozen year's `weather.thaw`
   update); `season?.update(dt)` (the aurora's sky and light, the minimap's frozen palette — a level
   with a `season` or an `aurora` only, [§3.14](#314-the-frozen-year-the-seasons-and-the-bells));
   `combat.applyLook(dt)` (the combat grade / DOF offsets on top of what Weather wrote);
   warm-frame bookkeeping; `world.update(dt, { focus, camera })` (animated
   props, water, a sky level's surroundings, the light pool, big-level particle culling); `godRays.update`; `_waterfallFx`
   (a `splash` burst ×4 every 0.28 s and a `sparkle` ×2 every 0.9 s at every splashing waterfall
   within 30 u of the focus); `particles.update`; `resolution.update`.
8. **HUD and audio**: clock (`hud.setTime`), region plate and banners (`_updateRegion`, every
   0.3 s; an arrival banner waits while a story run goes on), minimap / world map (`_updateMaps`),
   the party's frames, `audioDirector.update(dt, playerPosition)`.

### 3.5 Interactions and the conversation flow

`_findInteractable()` scores every NPC (at its `interactPoint`: the NPC, or its `talkOffset` /
`talkPoint`) and every world interactable (doors, signs, wells, chests, waystones —
[§4.3](#43-interactables-fires-and-falls)); an interactable with `disabled` set (an opened chest)
is skipped:

- skip when farther than its radius (NPC `talkRadius` ?? `INTERACT_RANGE` 1.6; object `radius`)
  or more than 1.3 u above / below the player;
- beyond 0.55 u it must be roughly in front: `dot(facing, direction) ≥ 0.25` — unless the
  player stands inside the object's `area` (a campaign's Space exit, a story's Space event: their
  rectangle), which counts whichever way the player faces (scored `distance + 0.7`): a player who
  walked through a room's door gap to the far end of its exit has the exit's centre behind them
  and still sees *Go out* (KNOWN_ISSUES CMP-21);
- an object with a `lookSpan` (house doors: the door leaf, edge to edge) has a second target
  inside the same reach: the nearest point of that segment counts when the player faces it within
  60° (`SPAN_FACING` = 0.5), scored `distanceToThatPoint − 0.7 × dot`, and the object keeps the
  better of its two scores. A player who walks on into a door stops at the wall with the door-step
  point behind them — the leaf in front still shows *Knock* (straight on and at up to ≈ 60°
  diagonals). NPCs never use a span;
- lowest `distance − 0.7 × dot` wins. The returned object is reused — copy its fields.

`_interact(target)` sets `busy`, hides the prompt, and runs the conversation (the player turns
toward the NPC, the object's position, or — for a door — the nearest point of its leaf); objects
show their text (`_examineText(it)`: each page by the key its object holds, `text.keys[k]` —
`World.textPagesOf`'s `pageKeyOf`; an interactable without `keys` shows its lines as they are —,
the plate a term, a code default standing in for a blank one — `speakerDefault`,
`linesDefault` — as `t('game.default.<id>')`, and `t('game.default.nothing')` "Nothing of note."
for none; [§4.3](#43-interactables-fires-and-falls)) — unless the item has an `onInteract(game, it)` (combat levels: waystones rest, chests open), which is awaited
instead. `finally` always ends the
NPC's talk state, clears `busy` and starts the cooldown, so a throwing script never locks the game.

```mermaid
sequenceDiagram
  autonumber
  actor P as Player
  participant G as Game.update
  participant I as Input
  participant N as Npc
  participant C as conversation (dialogue.js)
  participant D as ui.dialog (DialogBox)
  P->>I: presses Space, Enter or F (confirm)
  G->>G: _findInteractable() returns the NPC
  G->>I: consumeAction('confirm')
  G->>G: _interact(target) sets busy and hides the prompt
  G->>N: beginTalk(px, pz) - state talk, faces the player
  G->>G: player.faceTowards(npc), visits + 1
  G->>C: await npc.talk({ say, visits, game, npc, toast, sfx })
  C->>D: say(lines) opens the dialog as this NPC
  loop every page
    D->>I: ui.update reads input - confirm advances, cancel completes the line, up and down move the cursor, choose picks an answer once ready
  end
  D-->>C: chosen index or undefined
  opt built-in action
    C->>G: restUntilMorning(), inventory and toast, or setMusic()
  end
  C-->>G: done
  G->>N: endTalk() - idle again after 1.2 to 2.5 s
  G->>G: busy = false, 0.8 s cooldown
```

`say(lines, opts?)` opens `ui.dialog` with the speaker — the villager's own plate,
`villagerName(npc)` (`term(npc.name)`, or `t('game.default.villager')` for a villager the level
left unnamed: `def.unnamed`), else `term(opts.speaker)` —, the NPC's `portraitColor`, and for its
own plate its character sheet (`sheet: npc.sheet.canvas`: the portrait) and its title
(`speakerTitle(npc)`: the villager's data `title` by the key its object holds, `def.titleKey` =
`textKeyOf(obj, 'title')`, else none). Lines are strings or `{ text, choices }`, already translated
by the conversation (`dialogue.js`: its own lines `loc('dlg.<conversation>.<name>', 'English')`, a
villager's data pages by the keys its object holds over `dialogueUnits` — `dialogueKeyOf(obj, i)`,
`choiceKeyOf(obj, i, j)` for each choice —, [§8](#8-dialoguejs--conversations-and-built-in-actions)); `{word}`
renders in gold. The promise
resolves with the last chosen index (or `undefined`).

`talkTo(id)` (automation) works as follows:

1. It closes the world map.
2. It looks for a clear spot next to the NPC's interact point. The candidate offsets are tried in
   this order: left / right (±1.15, 0), the two front diagonals (±0.85, +0.85), in front
   (0, +1.15), behind (0, −1.15). A spot is clear when the point and four probes 0.32 u around it
   are walkable, and its ground is within 0.3 u of the interact point's ground height.
3. It teleports there (no teleport when no spot is clear), faces the NPC and calls `_interact`.

It returns `false` for an unknown id, or while busy, a dialog is open, the mode is not `play`, or
photo mode is on.

`restUntilMorning()` (the `rest` action and the innkeeper): fade out 1 s → `weather.setTime(8)`
→ chime → 0.7 s → fade in 1.1 s → toast "You feel well rested."

### 3.6 Camera framing

- **Zoom-dependent focus bounds** (`_updateCameraBounds`): the rig's focus rect is interpolated
  near ↔ mid between `minDistance` and the level distance, mid ↔ far between the level distance
  and `maxDistance`. So the player stays in frame (and in the DOF band) right up to the map edges
  whatever the zoom.
- **High ground**: pitch target = `highGround.pitch` while `player.y > highGround.minY`, else the
  level pitch (`game.camera.pitch`). The debug panel's *Camera › pitch* slider writes whichever
  of the two is in use, so it sticks; its *reset* restores the level's values
  (`DebugControls.js`).
- **Edge-aware yaw**: near the west edge, the negative yaw limit shrinks smoothly from −60° to
  −10°; near the east edge, the positive limit shrinks from +60° to +10°. The band starts
  `e0 = min(9, W / 5)` tiles from the edge and is fully applied at `e1 = e0 × 5/9`. This keeps the
  camera from swinging out over the border forest. Away from the edges this code applies no clamp.
  Neither the high-ground pitch nor the edge clamp runs in photo mode (only the focus bounds do).
- **Camera vistas** (2026-10-28): right after the high-ground pitch target, `vistas.apply(dt, p)`
  eases the framing toward the level's `vista` markers around the player — pitch, distance, a
  raised look-at point, fov, a yaw offset, the depth of field —
  ([§3.15](#315-the-sky-city-the-sky-look-and-camera-vistas)); like the pitch rule it waits in
  photo mode and while a story's framing owns the camera.
- **DOF focus** while playing = view depth of the player's chest (`y + 0.9`)
  (`_playerFocusDistance`), not the bounds-clamped rig focus; while the story owns the camera, the
  rig's look-at distance. Both ease (`dof.focusSpeed`) — except on the frame after a story cut: a
  `shot` without seconds (or `shot reset 0`) sets `story.focusCut`, and the render function passes
  `immediate` to `postfx.setFocus` on the next frame and clears it (a hard cut opens in focus, not
  0.3–0.4 s out of it).
- `teleport(x, z)` snaps to the nearest standable point within 3 u (rings every 0.25 u) or
  returns `null`, then updates bounds, snaps the rig, `lightPool.snap()`s the lights and snaps the
  DOF. `_ensureStandingSpawn()` handles a spawn on water / walls / off the map: it first tries the
  same 3 u ring search around the spawn, then the ring search around the nearest walkable tile
  centre that yields a standable spot, and moves the player there with a console warning.

### 3.7 Time, weather, photo mode, music, maps

| Feature | API | Notes |
| --- | --- | --- |
| Time | `cycleTime()` (T), `setTime(h)` | `Weather.cycleTime` glides 2 s forward to the next preset (6.5 Dawn, 12.5 Midday, 17.2 Golden Hour, 18.9 Dusk, 22.5 Night) and toasts its name. `setTime` ignores non-numbers. A campaign with `controls.time: false`: T does nothing in play (the hook still works). |
| Weather | `cycleWeather()` (R), `setWeather(name)` | `clear → rain → snow → clear`, blended ([§9](#9-weather--time-glides-and-weather-blending)). In a room (`environment.interior`) none shows: R changes the weather outside (toast "Rain outside"). A campaign with `controls.weather: false`: R does nothing in play. |
| Photo mode | `togglePhotoMode({ instant })` (P, leave with P or `cancel`) | Refused while busy, in a dialog, outside play or with the map open — and on combat levels while engaged or dead (toast "Not while foes are near"), where photo mode also freezes the player and pauses combat. From the keyboard a toast shows, the UI hides 1.2 s later; `instant` (automation) hides it at once. |
| Music | `setMusic(on)` (M) | `AudioSystem.startMusic/stopMusic`; `environment.music === false` keeps a level silent at start. A level with `environment.soundtrack` plays its own explore track (`_levelMusic`: `soundtrackOf(env, 'explore')`, [§3.13](#313-climate-soundtrack-and-the-set-pieces)). On combat levels `setMusic(true)` starts the track combat wants (`combat.musicTrack`: the level's explore, battle or boss track — by default `emberfall`, `battle` or `boss`). |
| Minimap / world map | `toggleMap(open)` (N / Tab) | `renderLevelMap(level)` is painted once at load (`_setupMaps`); minimap `view: 34`, disabled by `environment.minimap === false`; the world map shows regions and markers (NPCs, interactables and fires from `World.mapMarkers()` — a live story prop's marker hides while it is absent; combat levels: enemy dots, waystones, discovered chests, the boss) and only opens in play, not during a conversation or photo mode (combat levels: nor while dead or in the boss intro; it pauses combat and releases the lock-on). While it is open the player stands still, but the clock and villagers carry on. |
| Regions | `_updateRegion` | Every 0.3 s: the first `region` containing the player (and above its `minY`, if set) sets the HUD plate (`term(name)`; `sub` by the key the region holds, `textKeyOf(region, 'sub')`, or the level name as a term); a `banner` (by `textKeyOf(region, 'banner')`, the name a term) shows once per play session (per region name: `_bannersShown` is cleared by `enterGameplay` and made anew by `_applyLevel`, so a campaign's travel shows them again; walking back into a region does not). While a story run goes on (`story.run`) the banner waits: it shows when the run ends if the player is still in the region, else at a later visit. A banner shown is recorded (`_regionBanner`: the region, the title, the game time); a `cutscene` line within 1.5 s of it (the step into the region started the scene) takes it down and deletes its name from `_bannersShown` (StoryRunner `_retractRegionBanner`), so it shows after the run instead of over the scene's first shot. Between regions the last plate stays. |

### 3.8 Debug panel and automation hooks

- **Debug panel** (`` ` `` / F1, only in play): `buildDebugControls(game)` fills the engine's
  lil-gui `DebugPanel` with folders **Time & Weather**, **Post FX** (Depth of field, Bloom, Grade,
  Split toning & vignette colour, Cinematic — the cinematic stage and its sliders; switched on
  there on a page without `?look=cinematic`, its programs compile at its first frame), **Lighting**,
  **Camera**, **Atmosphere** and **Render**
  (render scale — setting it makes the resolution governor manual —, dynamic resolution, stats
  overlay, photo mode). Lighting / atmosphere sliders edit `weather.tuning`, the base values the
  weather multiplies on top of, so the panel and the weather never fight.
- **`window.__game`** (set at the end of `init`; typed by `GameHooks` / `GameState` above
  `_exposeGlobal`, which the object is type-checked against): `engine, rig, postfx, lighting, ui, audio,
  tileMap, textures, particles, godRays, player, npcs, world, weather, game, level, levelSource`
  plus `setTime, teleport, talkTo, setWeather, cycleTime, cycleWeather, setMusic, photo(on), map(on),
  state()`. `state()` returns mode, level, player (position, tile, facing, animation, speed),
  region, time, phase, night, weather, the post look (`look`), dialog / busy / photo / map flags, music, audioReady,
  `nearest` interactable id, `drawCalls` / `triangles` (PostFX scene info — the scene incl. the
  shadow pass, not the post passes), fps, `pointLights` (the lamps), `activeLights`, `vfxLights` (`{ count, held, lit }`), `renderScale`,
  `pixelRatio`, `gpuMs`, camera (`yaw`, `pitch`, `distance`, `focus`; since 2026-10-28 also `view` —
  the distance the camera is placed at, a vista's scale included — and `yawOffset` in degrees) and
  inventory — plus, on combat levels only, `combat` (the combat
  state) and `window.__game.combat` (the combat test hooks). Canonical reference:
  [specs/AUTOMATION_API.md](../specs/AUTOMATION_API.md).
- `dispose()` cancels timers and the audio-unlock listeners, stops the engine and disposes
  everything in reverse order (the combat system first, then the game objects while the renderer
  is alive, then the engine and the UI); each step is isolated in `try/catch`.

### 3.9 Campaigns: the level half and `swapLevel`

A campaign ([CAMPAIGN_FORMAT.md](../specs/CAMPAIGN_FORMAT.md)) plays
several levels in one page. `Game` therefore has two halves:

| Lives as long as the page (`init`) | Belongs to a level (`_applyLevel` + `_buildLevel`) |
| --- | --- |
| `Engine`, renderer, `TextureLibrary`, `LightingSystem`, `Particles` (and the burst pools), `GodRays`, `SpriteManager`, `CameraRig`, `PostFX`, `ResolutionGovernor`, `UI`, `AudioSystem`, `Weather` (its rain and snow emitters), the debug panel, the frame wiring, the fog-start patch; for a campaign one `LightPool` of 12 lights with `fixed: true` (`this.lightPool`, handed to every `World`); on every page the 4 combat VFX lights (`this.vfxLights`, handed to the running `World`) | camera framing and bounds, the fog start (`uFogStart`), high ground, the camera vistas (the old level's disposed first), regions, the combat flag, the title drift (`_applyLevel`); `World`, `Player`, villagers (+ their sheets), `Critters`, `CombatSystem`, `BlobBatch`, the actors' warm-fill registrations, `AudioDirector`, the HUD's location and controls, the maps (`_buildLevel`) |

`init` calls `_buildLevel` once, exactly where it built the level before (single levels are
unchanged: same order, same programs). `swapLevel(level, { spawn, source })` — called by
`CampaignRuntime.travel` behind the fader — sets `mode = 'travel'` (`update` returns at once),
closes the map and photo mode, takes the level left's area banner down at once (`ui.banner.hide(true)`;
since 2026-10-28 — a quick travel showed it over the next level's fade-in), then:

1. `_detachLevel`: disposes combat now (it undoes its HUD, key bindings and mouse buttons, and
   releases the burst pools only its warm-up made — `Particles.releaseBurstPools`, so a
   peaceful level next keeps its own program count, KNOWN_ISSUES CMP-05; `window.__game.combat`
   goes) and keeps the rest of the level for later — with `keep` (a room's travel, below) it is
   set aside at once (`_setAside`);
2. `_applyLevel(level)`, `_applyBackdrop()`, `applyClimate(this, this.env)` (the new level's sky
   keyframes, or the game's own again — [§3.13](#313-climate-soundtrack-and-the-set-pieces); a sky
   level's tone curve, grade and dome look, or the page's own again —
   [§3.15](#315-the-sky-city-the-sky-look-and-camera-vistas)), on the cinematic look
   `applyLevelLook` (the new level's lens streaks, or the look's own again —
   [§3.12](#312-the-cinematic-look)), the rig's distance range and bounds;
3. `_buildLevel(…, { spawn, prepared })`: the new level — its world built ahead when the travel
   hands one over (`prepared`, below: the build steps not run yet, then `world.attach()` where
   `new World` + `build()` would run, the world's story presence switched to the runner's), else
   built here —, the player at the arrival point (moved quietly onto standable ground),
   `campaign.attachWorld` (Space exits become interactables), the maps (the campaign overview on
   placed levels, `refreshWorldMap` when the other levels' maps arrive);
4. the detached level is disposed (its world's god-ray shafts with it: `World.shafts`) — **after**
   the build, so programs both levels use stay compiled — unless it was set aside;
5. the camera snaps to the arrival, then init's warm-up: rain and snow on, the one-shot bursts,
   `combat.warmup`, both compiles, the shadow primer, five drawn frames (`_frames`), the primer
   disposed, `combat.endWarmup` — for a level attached again (`kept`) only the compile check and
   `KEPT_FRAMES` (2) frames;
6. the previous mode returns, `window.__game` is exposed again (new objects), `loadStats.lastSwap`;
   it returns `{ aside }`, the level left when it was set aside.

**Levels set aside** ([CAMPAIGN_FORMAT.md §6.3](../specs/CAMPAIGN_FORMAT.md#rooms-the-levels-set-aside)).
Around rooms (`environment.interior`) the campaign keeps levels instead of releasing them:
`swapLevel(level, { keep })` sets the level left aside (never a combat level; a campaign only — it
needs the shared light pool) and returns it as a `KeptLevel` (`_setAside`: `World.detach()`, the
traveler's, villagers' and critters' sprites out of the scene and the sprite manager, their warm
fill out of the lighting, the contact-shadow batch out of the scene, a talk or a script's walk on
them reset; the level, its source, the villagers' sheets, the `AudioDirector` and the painted map
with the story presence it was painted for kept); `swapLevel(kept.level, { kept })` attaches one
again where `_buildLevel` would build: `world.attach()` (root, emissive registrations, emitters,
god-ray shafts back; `_wireLights` hands the shared pool its descriptors again, the story groups'
lamps hidden as they were), `Game.posed` worked out again for the level (the members' festival
sheets read it), the same `Player` (`arrive(spawn)`: at the arrival spot, idle, nothing
left over), villagers, critters, batch and ambience back, the actors' warm fill registered again,
the painted map reused while `_mapPresence()` (which story-conditioned objects are there) is the
same, then `campaign.attachWorld` and `story.attachLevel` as for a build — the story's changes
since are applied there (`applyPresence`). `disposeKept(kept)` releases one (`_disposeDetached`).
`World.detach()` takes an attached world out of the running game without disposing anything (its
root, emissive registrations — registered again from `baseDay` on attach —, emitters, god-ray
shafts, and the prompts others added after the build: `interactables` back to the world's own
`_ownInteractables`); `attach()` runs the deferred steps of a world built ahead the first time and
puts a detached one back after that (`attached` says which). A failed build or attach releases the
level left (set aside or not) and the level being attached, and `_forget` clears what the game
still points at of them, so the caller's rollback releases nothing twice. `Game.dispose` releases
the levels set aside first (`campaign.dropAside()`).

`CampaignRuntime` ([`src/game/campaign/CampaignRuntime.js`](../../src/game/campaign/CampaignRuntime.js))
drives the rest: walk exits in `update` (called from `Game.update` while playing), the arrival
point, the level's clock / weather / music / backdrop on entering, combat progress, opened
chests and the enemy groups defeated there (`CampaignState.cleared`: `combat.defeatedGroups()` at
every save in the level and on leaving, `combat.markGroupsCleared(ids)` on entering — those groups
are simply not there until a waystone rest; KNOWN_ISSUES CMP-03) and, on a level with
`environment.respawn: false`, the single foes fallen in groups not yet defeated
(`CampaignState.fallen`, [COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) V18), story flags (`Game._interact`
calls `setFlag` with a villager's `storyFlag` after the
conversation), chapters (in force at once; the banner of one a run began waits until no run goes
on or is queued, no travel, the player free and the fader clear for 0.5 s with no other banner up —
`_showChapterBanner` from `update`, `state().campaign.chapterBanner` —; dropped when the story
ends), saves (`CampaignState`, version 2: no save before `onStart`, a run's saves
atomic, play-tests under `….test`), the title's Continue / New journey, a failed build's way back,
and the levels set aside around rooms (`_aside`: the `parent` and the last `room`, each an
`AsideEntry` — base id, file, its text, the parsed file `levelRaw` and the game's `KeptLevel`;
`travel` takes the target out with `_takeAside`, attaches it while `_asideHolds` — the same file and
text, the same objects from `storyLevel` —, releases everything with `dropAside` before a level that
is neither a room nor set aside, and keeps the level left with `_putAside`; `keepRooms = false`
turns it off).
The start itself (the saved game or `&level=` / `&story=`, the level file, the arrival spot) is
`loadCampaignStart` in [`CampaignStart.js`](../../src/game/campaign/CampaignStart.js), which
`src/main.js` imports only for `?campaign=`: a single level loads no campaign or story-state code.

**Content text across levels** ([I18N.md §4.8](../specs/I18N.md)). Every display site reads the
text key from the object it shows (`textKeys`, `#line:` tags; I18N.md §4.2), so a text keeps its
key on any level, in a world built ahead, a room set aside or a party member's talk, with nothing
to remember per file. `swapLevel`'s `source` is the file whose text is played, which the campaign
takes from `CampaignRuntime.sourceOf(fileId)` = `CampaignLevels.textPath(fileId)`: for a chapter
variant started with `&level=<variantId>` or play-tested with `&as=`,
`CampaignLevels.override(id, text, textFile)` remembers the variant's file, so its own keys are
read (shared with the base where the English is the same) while `state().campaign.file` stays the
base id. The campaign's own texts: an exit's locked pages by `pageKeyOf(exit, 'locked', i)` (a
blank `locked`: `t('campaign.exit.closed')`), the arrival banner `term(level.name)` and the
subtitle by `textKeyOf(level, 'subtitle')`, chapter banners by `textKeyOf(chapter, 'title' |
'subtitle')`, the title screen by `textKeyOf(campaign, 'title.<k>')` / `textKeyOf(campaign,
'subtitle')` (blank: `game.default.prompt` / `game.default.credit`), and the names on the save
line, the world map and the travel toast as terms.

**The next level built ahead** (KNOWN_ISSUES CMP-01;
[`LevelPreparation.js`](../../src/game/campaign/LevelPreparation.js)). Every 0.5 s
`CampaignRuntime.update` looks for the nearest exit within 12 u that is there and whose `requires`
holds (the preload rule, which also fetches every such exit's file): its level is prepared —
unless it is set aside (it is attached as it is) — one at a time; another target, a chapter that swaps the file, or no exit toward it within 24 u
drops the preparation. Each frame asks for an idle callback (`requestIdleCallback`), which works
on it for what the frame leaves (at most 8 ms, 3 ms kept free; after 120 ms without idle time a
3 ms slice anyway; a browser without idle callbacks: 3 ms in the frame):

1. the file's text (`CampaignLevels.text`) parsed, the story applied as it stands **in that level**
   (`CampaignRuntime.storyLevel`) and its *presence key* taken (`CampaignRuntime.presence`: one
   character per story-conditioned object of the file — there or not — and a snapshot presence
   test the world is built with, so a story change mid-build cannot give it a mix);
2. `Game.prepareWorld(level, present)`: a `World` made with `defer: true`, built by
   `buildSteps({ paced: true })` one step after another ([§4.1](#41-build-phases)) — terrain,
   props, trees, waterfalls, foliage, the merges, snow, culling, the shore in its worker. Nothing of
   it reaches the running game: its root waits outside the scene, its colliders go into its own
   TileMap, and the emissive registrations, the props' and waterfalls' emitters, the light pool's
   descriptors and the atmosphere (dust, particle areas, god rays) wait in `world._pending`.

A preparation whose key no longer matches the story (checked every 0.5 s) is begun again. The
travel (`CampaignRuntime.travel`) takes the preparation of its file and uses it when the text and
the presence key are still the same — else it is disposed and the level built as before; either way
the rest of the travel is unchanged. `Game.swapLevel(level, { prepared })` runs the steps not done
yet at full speed behind the fader (`LevelPreparation.finish`, a frame every ~12 ms) and attaches
the world where `build()` would have run: the scene, every program in use, the draw calls and the
particle seeds are those of a world built there (verified by hashing the built worlds). What stays
at the travel: the villagers, critters, player and combat (scene objects, sprites, bindings), the
weather's and the ambience's view of the level, the maps (a painted map is ≈ 6–35 ms of one
uninterruptible step; the villagers' sheets ≈ 7–15 ms), and the compile and warm-up. A failure
anywhere from the hand-off on is a failed build: the travel's rollback builds the level left again.
`state().campaign.prep` shows the preparation, `stats.lastPrep` the last travel's (with `used`);
`campaign.prepareAhead = false` turns it off. Measurements:
[PERFORMANCE.md §2.7](PERFORMANCE.md#27-campaign-travel).

### 3.10 The story runtime

A campaign — or a single level with a story (`levelHasStory`: an `event`, or a villager with
`talk` / `actor`) — gets a `StoryRunner` ([`src/game/story/StoryRunner.js`](../../src/game/story/StoryRunner.js),
[STORY_SCRIPT.md](../specs/STORY_SCRIPT.md)), created by `Game._createStory` in `init` **before**
the level is built and imported lazily together with its UI (`ui.useStoryUI`: the journal, emote
bubbles, the end card, the letterbox; the `journal` key B is bound then). A level without a story
creates none of it (`game.story === null`), and `World` gets `story: null` (the old build path).

- **Persistent half.** The runner outlives `swapLevel`: `_buildLevel` begins with
  `story.setLevelId(levelId)` (conditions read the new level's `level` and `done:` while its world
  is built) and ends with `story.attachLevel(levelId)` (index the level's events — Space events
  become interactables —, give villagers their talk scripts and saved homes, subscribe to combat
  `kill` for `cleared` events, apply presence at once); `_detachLevel` calls `story.detachLevel()`
  (the camera back to the game, the level's queued events dropped). Its state is the campaign
  save's `StoryState` (a single level: a session one). Conditions read the story through
  `storyReader` (StoryState.js) — the same rules the campaign uses at boot, before the runner
  exists (`CampaignRuntime._holdsIn`; a travel reads the level being entered: `storyLevel(level,
  to)`, `holdsIn(to)`).
- **Presence.** `World` is built with `story.present`: the props of `LIVE_STORY_TYPES` with a
  `when` / `unless` — houses, windmills, wells and waterfalls included — and the particle areas
  become story groups (`World._storyGroupOf`, `storyRanges`, `applyStory`);
  `story.applyPresence()` (on every story change) toggles them, the critters groups
  (`Critters.applyStory`: an absent group's animals hidden, not updated, out of `chickens`; back
  at their start points) and the villagers (`Npc.setPresent`), moves actors off ground that went
  away, refreshes the chickens' threats and the minimap's villagers (`Game.refreshActors`) and
  repaints the maps (`Game.repaintLevelMap`, painted from `_mapLevel`: absent story objects left
  out).
  A group's props are merged into the level's own batches like any other, and the group hides by
  collapsing its vertex ranges there and hiding its props' own roots (what the merge leaves there:
  flame billboards and glows, a windmill's sails — its `update` skipped while absent —, a
  waterfall's sheet and foam pool) — no draw call of its own, none added or removed
  ([§4.9](#49-live-story-groups-in-the-levels-batches)). `world.fires` holds only the campfires
  there now and `world.fallAnchors` only the roaring waterfalls (both changed in place: the
  AudioDirector's crackle and roar follow; `Game._waterfallFx` skips a fall whose `hidden` is
  true); their map markers, like the group's prompts' (doors, wells, signs), read `hidden` from
  the group (`World.mapMarkers`). The shore re-bakes only
  around the changed colliders standing in water (`_wetTiles`, clustered by `_clusterRects`), a
  big level's in a worker (`Water.rebakeShoreAsync`). `applyStory` returns `{ changed, rect,
  mapChanged }`: `mapChanged` is true when a changed group holds a type the painted map shows
  (`LEVEL_MAP_TYPES`: a lamp, a crate or a sign alone need no repaint).
- **The frame.** `Game.update` calls `story.update(dt)` after the player and combat (walks, waits,
  the camera director, the skip hold, the clock — the campaign's hour (`campaign.hour()`), so an
  interior's own hour is no jump: a new day, `time` events —; when the story version, the tenth of
  an hour, the weather or the gold changed: presence, `change` events, chapters through
  `campaign.onStoryChange`; `enter` / `leave` events; the next queued run when the player is free).
  The game setting the clock is no time passing: `CampaignRuntime.onStart` (Continue) and
  `newGame` call `story.resyncClock()`. While the story owns the camera (`story.ownsCamera`),
  `_updatePlayCamera` is skipped and the DOF focuses on the rig's focus (snapped on the frame
  after a cut: `story.focusCut`, [§3.6](#36-camera-framing)). On a combat level a
  presence change that moves colliders rebuilds the enemies' walk grid (`combat.rebuildNav(rect)`:
  given `World.applyStory`'s rect, only the cells a change there can reach — `Nav.buildRect`, the
  same grid as a full build in ≈ 0.05–0.1 ms for a bridge; without a rect, the whole grid), and
  the combat legend gets the journal line (`combat.legendExtra`).
- **Interaction.** `_interact` runs a villager's talk script (`story.talk(npc)`, which counts the
  visit when the run ends) instead of its conversation; other villagers' visits count in the
  story's state too, by actor or `<level>/<id>` (`story.visitKey`, `StoryState.visit`).
  `_findInteractable` skips absent villagers and prefers a story event's prompt at the same spot.
  A run holds the player through `busy`; the journal (`toggleJournal`, `journalOpen`) pauses play
  and combat like the world map.
- **Continue.** `enterGameplay` runs the level's `arrive` events — except on a continued campaign
  (`campaign.hasSave`), which instead runs again the event runs saved as queued or going on
  (`story.resumePending()`, `StoryState.pending`, written by `CampaignRuntime._saveObject` from
  `story.pendingKeys()`) and talks to the villager of an interrupted conversation again
  (`game.talkTo`).
- **The background lane.** `background: true` events run as `story.bgRuns` (`_execBg`, at most 8,
  their own queue `bgQueue`): no `busy`, no saves held, no window — `bark` lines go to
  `ui.emotes.bark` (the emote layer's text bubbles); `StoryScript.backgroundIssue` refuses any node
  that needs the player. They pause (walks, waits) while `_bgPaused()` (a run, `busy`, a dialog, the
  map, the journal, photo mode, a travel); a main run that directs a villager stops the background
  run directing it (`_takeActor`); `detachLevel` stops them.
- **Set-piece direction** ([STORY_SCRIPT.md §9.2](../specs/STORY_SCRIPT.md#92-staging); built for
  *Vanquish the Evil Dragon*, [DRAGON_CAMPAIGN.md §6.10](../contracts/DRAGON_CAMPAIGN.md#610-cinematics-director)).
  `shot` drives the rig's framing (`CameraRig.setFraming` / `orbit` / `resetFraming`, clamped to
  `FRAMING_LIMITS`; `on` moves the story's look target as `camera` does; a move with a length waits
  unless `nowait`). `slowmo` eases the engine's `time.timeScale` — the world slows (combat and its
  ambient step, walks, villagers, poses, particles, effects, the clock) while the story's own clocks
  (waits, camera moves, the title card, the skip hold) and the framing (`rig.framingRate`) keep real
  time. `flash` and the big effects' faint glare are a `ScreenFlash` (`flash … hold`: held under the
  dialog until the next `flash` releases it, the run's end or a skip; no glare over it), `title` a `TitleCard` the run
  waits for: both classes are in the story chunk (`storyUI.js` `cineUIClasses`, fetched when a level
  is attached) and their DOM is made on first use. `pose` plays sheet frames on the player, a party
  member or a villager (`POSE_PLAYS`; a villager needs the festival sheet:
  [§3.13](#313-climate-soundtrack-and-the-set-pieces)). `effect` plays
  [`Effects.js`](../../src/game/story/Effects.js) — layered particle bursts, a sound and a shake,
  in game time; `attachLevel` primes the burst pools of every effect the level's scripts and the
  story files name (`_effectNames`), before the game's warm-up compiles the scene, so no effect
  compiles a program mid-cutscene. `cutscene` also lets go of a combat lock-on
  (`combat.targeting.release()`: no reticle in the scene) and takes down an area banner raised in
  the 1.5 s before it (`_retractRegionBanner`: shown again after the run). While the story has the
  camera the x-ray silhouettes are off ([§3.4](#34-the-frame)) and a region's arrival banner waits
  for the run's end ([§3.7](#37-time-weather-photo-mode-music-maps)). While a title card is up
  (`story.cardUp`) or the end card, the villagers' own barks wait (`Npc._bark`); a card coming up
  pops a villager's own bubble still up (`_hush` → `Npc.hush`). A campaign's chapter begun in a run
  announces itself after it (CampaignRuntime `_showChapterBanner`,
  [CAMPAIGN_FORMAT.md §5](../specs/CAMPAIGN_FORMAT.md#5-story-flags-conditions-chapters)).
  `shot on <boss group>` after the boss fell follows its body while it is seen (`_groupFoe`,
  COMBAT.md §29 V29). The run's end gives everything back
  (the framing eased back over 0.6 s — a cut when skipped —, the time scale, the poses); a skip
  also drops the effects' layers still to come; a travel cuts them all.
- **Text** ([I18N.md §4.2, §4.8](../specs/I18N.md)). A script line's key is its `#line:` tag:
  `parseScript` cuts the tag off and puts the key on the node, so nothing is stamped at run time.
  `_parse(key, source, where)` caches a parse by its source key (`talk:<level>/<id>`,
  `level:<level>/<event>`, `script:<id>`) and its text, tags included: a chapter variant's unchanged
  talk is the same parse with the same keys, an edited one a parse of its own, and a parse's errors
  are reported once. Lines, questions, options, barks, toasts, banners, stage texts and the
  ending's title are shown by their keys (`loc(node.tk, text)`, `option.tk`, a banner's `node.tks`)
  and their values filled after (a blank ending title: `t('story.ending.default')`); a `call` keeps
  the called script's keys; speakers, item, quest and actor names and the ending's subtitle are
  terms. The journal shows declared item, quest, stage and goal texts by the key the story file
  holds (the built story's `textKey`), and a script's own stage text by the key and English saved
  beside it (`q.keys`, `q.src`; only a GUID is kept — a key that is no GUID is dropped
  with its English, so the text is shown as saved, in English, a `nokey` miss, as is one saved
  without a key; a text that had `${…}` values is shown as saved, in English, with no miss). A villager's title comes from `def.titleKey`, else
  `textKeyOf(storyObj, 'title')` (`_titleOf`). Lines no window shows (`auto` answers, the lines a
  skipped cutscene passes over) are looked up `quietly`; `__game.story.run` lines have no keys
  (English in every language, a `nokey` miss each; nothing is looked up by its English). A shop item the story names from a name is kept under that
  name (`StoryState.itemNames`).
- **Rest, time, endings.** `restUntilMorning` tells the campaign (`onRest`: an interior keeps its
  hour, the campaign's clock moves to the morning) and the runner (`rested`: a new day past
  midnight); `returnToTitle` (a script's `ending`) reloads to the title.

### 3.11 The party

The villagers who joined the player ([PARTY.md](../specs/PARTY.md) §4): [`src/game/party/`](../../src/game/party/Party.js)
— `Party` (records, the player's trail, the follow, joins and leaves, the talk, the tactics
panel's wiring) and `PartyMember` (a member's sprite and its moves). Made on demand
(`Game.ensureParty`: the party chunk, its UI — `ui.usePartyUI` —, the G binding): on a level
nobody joins on `game.party` is null and nothing of it runs or exists.

- **Persistent half.** The party outlives a campaign's travel; its records are the story's
  (`StoryState.party`, saved with a campaign; `Game.syncParty` → `Party.syncFromState` on Continue
  and a new journey). Each level gets the members as actors: `attachLevel` at the end of
  `_buildLevel` (built, prepared or set aside and attached again) registers them like the level's
  actors (scene, sprite manager, `SPRITE_FILL`, the contact-shadow batch and `makeShadowOnly` on
  batched / combat levels) and places them behind the player; `detachLevel` in `_detachLevel`
  releases them — a level set aside keeps no member. Their villagers are hidden on every level
  (`Party.holds`, by id or actor; `refreshActors` and the maps skip them; the story's `present`
  asks it too). On a peaceful level whose story poses a member (`PartyMember.posedBy(game.posed)`:
  its id, actor or name — [§3.13](#313-climate-soundtrack-and-the-set-pieces)) the member is made
  with its festival sheet (`festivalSheet()`), so a `pose` there has its frames; a combat level keeps
  the combat sheet.
- **The follow.** `party.update(dt)` after the story in `Game.update`, only while playing with no
  map, journal or tactics panel open: the trail grows (a point every 0.12 u), each member walks to
  its point `1.1 · (k + 1)` u behind the player along it — a beat after the one before it, easing
  in and out, to the side where the trail runs toward the camera (it would hide the player), back
  further where it cannot step aside; it rests beside or behind the player on the screen and makes
  way when the player walks into it (catch-up on the walk grid beyond 4 u, else along the trail, a
  snap beyond 20 u, stuck 2 s or with no way back); a teleport (`Game.teleport`, a jump > 2.5 u) puts
  them behind the player, clear of it on the screen. A member the combat drives
  (`member.combat.active`), a script directs or the player talks to waits. While a member in front
  covers the player on the screen (`party.coversPlayer`) the player's x-ray silhouette fades out
  (`Player.fadeSilhouette`); every `_buildLevel` binds G again while a party exists (`_bindParty`).
- **Talk.** `_findInteractable` offers members standing still and not in a fight; `_interact` →
  `Party.talk` (the story's `talkFor` script, else the party conversation: *Tactics…*, *Part
  ways*, *Carry on*); `talkTo(id)` falls back to the member. On a combat level "in a fight" is
  `member.combat.active`, which follows `CombatSystem.fightOn()` — not the combat's 3 s linger
  after its last foe — so a member is talked to as soon as a fight ends (PARTY.md §11 PC27). A member's title, talk and pages use the keys its
  villager's level object holds (`PartyMember.storyObj`, taken at `attach`; a stand-in made from the
  record alone, `{ id, actor }`, holds no title and no pages: its talk is its story actor's, whose
  lines carry their own tags), so they keep their keys on any level;
  the frames, the panel and the toasts name it
  with `Party.memberName` (`term(name)`, `t('game.default.villager')` for 'Villager').
- **Tactics panel and HUD.** `togglePartyMenu` (G, *Tactics…*, the hook) opens the panel; while it
  is open play pauses like the journal (`partyMenuOpen` in `update`'s `mapOpen`). The legend gains
  *G — Party* (`_controls` — after *World map*, as the journal's line —, `_legendExtra`,
  `refreshPartyLegend`), the HUD frames are fed every frame (`_updatePartyHud`), the maps get
  `map.party` (`refreshActors`).

### 3.12 The cinematic look

`game.html?look=cinematic` plays the page with a film look instead of the diorama look — any level
or campaign; no level file chooses it (a level may tune its lens streaks: `environment.cinematic`),
a campaign may (campaign.json `look`)
([CINEMATIC_LOOK.md](../design/CINEMATIC_LOOK.md)).

- **Choosing.** `src/main.js` reads the query once (`postLookFrom` in
  [`CinematicLook.js`](../../src/game/CinematicLook.js): `'cinematic'` for `look=cinematic`,
  `'diorama'` for any other value of `look`, **null** when the query has none) and, once the
  campaign is loaded, takes `lookParam ?? campaign.look ?? 'diorama'` — the URL wins, then a
  campaign's own `look` (*Vanquish the Evil Dragon* sets `"cinematic"`; `?look=diorama` turns it
  off), else the diorama — and hands it to `new Game({ …, look })`; `game.look` keeps it,
  `state().look` reports it.
- **Applying.** Once, in `init`: `_tunePost` writes the diorama values, then, for `'cinematic'`,
  `applyCinematicLook` writes `CINEMATIC_LOOK` over them — DOF, bloom and grade changes and
  PostFX's cinematic stage on. That is before `Weather` is made (it captures the grade's
  temperature and saturation from these values into its tuning and rewrites both every frame) and
  before the warm-up (which compiles the stage's programs), so nothing compiles in play.
- **Per level.** Only the stage's lens streaks follow the level: `applyLevelLook(S, env)` writes
  `environment.cinematic.streaks` ([LEVEL_FORMAT.md §9.2](../specs/LEVEL_FORMAT.md#92-optional-fields);
  *Vanquish*'s night festival 0.27), or the look's 2.2 again for a level without it — for
  `'cinematic'` only, in `init` after `applyClimate` and in `swapLevel` after `_detachLevel` and
  `applyClimate` (every travel, a room attached again), before `_buildLevel`: a combat level's
  `CombatLook` takes the level's value as its baseline (and its `restore()` in `_detachLevel` puts
  it back before the next level's goes in). No program changes.
- **Keeping.** The look is the page's: a campaign's travels and rooms keep it (no reload; the
  stage stays compiled). The title's level chooser, the language switch and a story's return to the
  title reload the page with its query, so they keep it too; the editor's play-test and the
  launcher's links open the game without `look` (a campaign with its own `look` still gets it).
- **In a fight.** The combat look takes the look's values as its baseline and, while engaged,
  eases the stage's streaks to 0.35 × their baseline (`CombatLook`, `streaksEngaged` in `Feel.js`;
  [COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) V21) — only while the
  cinematic stage is on.

### 3.13 Climate, soundtrack and the set pieces

The level fields and game pieces built for *Vanquish the Evil Dragon*
([DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md); the campaign's
[design page](../design/campaigns/vanquish-the-evil-dragon.md)). Every one is absent by default: a
level that uses none of them builds, compiles and plays as before.

- **Climate** ([`Climate.js`](../../src/game/Climate.js);
  [ARID_LOOK.md §7](../design/ARID_LOOK.md#7-the-climate-environmentclimate-arid)).
  `LevelLook.climateOf(env)` is `'arid'` for `environment.climate: "arid"`, else null (any other
  value too: level data is untrusted). `applyClimate(game, env)` runs in `init` — once the
  lighting, particles and post exist, before the world is built — and in `swapLevel` right after
  `_applyLevel` (every travel, a room attached again too); nothing else calls it. It shows the
  climate's sky on the lighting (`showClimateSky`: `ARID_KEYFRAMES` through
  `lighting.setKeyframes` — a hazy noon under a hard white sun, a molten golden hour whose shade
  reads violet, a deep blue night over a warm horizon; for null the keyframes the lighting had
  before its first climate, kept then) and does nothing when that climate already shows, so a
  temperate level after a temperate one never touches the lighting. `climateDust(env)` gives the
  camera dust's arid overrides (190 motes, warm gold, `hdr` 1.1 — under the cinematic look's
  streak threshold), read where the dust is made (`World._buildAtmosphere`, the editor's preview).
  The border's tree kinds, the outer scenery (`Scenery.js`) and the ground foliage
  (`GroundDetail.js`, by the tiles' top textures) read the climate themselves. Nothing is added:
  no light, material or program.
- **Soundtrack.** `LevelLook.soundtrackOf(env, part)` is the level's own track for `explore`,
  `battle` or `boss` (`environment.soundtrack`, a non-empty string), else the game's
  (`DEFAULT_SOUNDTRACK`: `emberfall`, `battle`, `boss`). `Game._levelMusic` plays the explore
  track; `CombatMusic` takes its tracks per role from it — a track shared by explore and battle
  plays its B section in a fight, the boss's phases pick theirs (`MUSIC_ROLE_SECTIONS`,
  [audio.md §6.2](modules/audio.md#62-vanquish-the-evil-dragons-tracks-score_tracks)).
  Vanquish's six scored tracks, 31 sounds and the `crowd` / `blaze` layers are one chunk —
  [`VanquishAudio.js`](../../src/engine/audio/VanquishAudio.js) (the sounds and layers, the chunk's
  door) and `audio/vanquish/` (the scores and their instruments) — which `AudioSystem` imports
  (`import()`) the first time one of them is asked for: a level that uses none never fetches it.
  The game renders a level's music ahead (`Game.primeLevelMusic(level, owner)`: AudioSystem
  `retainMusic` + `primeMusic`) — in `_buildLevel` for the level built (`'level'`) and from
  `CampaignRuntime`'s preparation for the level built ahead (`'next'`, released when it is dropped
  or its travel is over): its explore track, on a combat level its battle track and, when an enemy
  group of the level is a boss, its boss track; only Vanquish's score tracks render anything, so
  another level keeps, fetches and renders nothing. At the game's first load the first track
  renders at once and the others after `warmedUp`. The story primes a run's `music` lines when it
  starts, and an opening on black waits for its line's renders before its `fade in`
  ([audio.md §6.4](modules/audio.md#64-vanquishs-rendered-instruments-and-the-music-lane-musicrendersjs)).
- **`environment.respawn: false`**: a rest heals but brings no fallen foe back, and the foes fallen
  stay fallen across a reload ([COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon)
  V11, V18).
- **Who the story poses** (`Game.posed`). `posedNames(level, story)` collects the names every
  `pose <who> …` line names — also as an alternative of a `cycle` / `seq` / `pick` (`* pose …`) —
  in the level's `event` runs, its villagers' `talk` and the campaign's story-file scripts,
  lower-cased as written (ids, actors, names, `player`); it reads the lines as text (`POSE_LINE`),
  so the story parser stays out of the game's chunk. `_buildLevel` works it out before the actors
  are made, and again when a level set aside is attached. A villager it names (`npcDef(obj,
  posed)` → `festival: true`), the player on a peaceful level (`Player({ festival })`) and a party
  member on a peaceful level (`PartyMember.posedBy`, [§3.11](#311-the-party)) are made with the
  **festival sheet** (`createFestivalSheet`,
  [`FestivalPoses.js`](../../src/engine/pixel/FestivalPoses.js): the plain sheet's six columns
  byte for byte, then cower, cheer, dance, kneel and bow), so a `pose` has its frames; the
  set-piece behaviours always have it ([§6.2](#62-behaviours-behaviour)). A combat level keeps the
  player's and the members' combat sheets (their `cast` / `wind` / `tuck` columns serve the
  poses).
- **The burning village** ([SIEGE_AND_FESTIVAL.md](../design/SIEGE_AND_FESTIVAL.md)). Every
  set-piece flame of the level — `fire` objects and burning houses — is one instanced batch
  (`World.flames`, [§4.1](#41-build-phases)); the big fires feed the `blaze` ambience
  (`World.blazes`, [§10](#10-audiodirector--the-ambience-mix)); the villagers panic, cower, dance
  and cheer ([§6.2](#62-behaviours-behaviour)) and read the combat's foes (`_npcCtx.game`).
- **Set-piece combat** — the ambient step, swarms and besiegers, the sky dragon, Vorthrax:
  [§15](#15-combat-combat-levels-only).

### 3.14 The frozen year, the seasons and the bells

The level fields and game pieces built for *The Bells of Evermere* (2026-10-22;
[EVERMERE_CAMPAIGN.md](../contracts/EVERMERE_CAMPAIGN.md), the campaign's
[design page](../design/campaigns/bells-of-evermere.md), [SEASONS_LOOK.md](../design/SEASONS_LOOK.md)).
Each is absent by default and loaded only where a level uses it: a level without `frost`, `states`,
`season`, `aurora`, the season kit's names or the campaign's enemy kinds builds, compiles and plays
as before (Emberfall 57 programs, the bot digest `978c16d7`).

- **The environment as it stands** (`game.envNow`, contract §7.4). The level's `environment` with
  its holding `states` applied — a frozen copy, replaced on every change, the level data never
  mutated; `game.on('env', fn)` hears each change (`Game.on` / `emit`, a private `EventEmitter`).
  `applyLevelStates(level)` sets it at every arrival — `Game.init` after the campaign's `onStart`,
  `CampaignRuntime._enterLevel` (every travel, a room attached again) — and `levelStatesChanged()`
  after every story change (`StoryRunner.applyPresence`, **before** `World.applyStory`) and at a
  front's end; without the thaw runtime `applyLevelStates` only sets `envNow` to the level's own
  environment. It is read by the level's explore track (`_levelMusic`, `primeLevelMusic` — which
  also primes the tracks the states name —, `CampaignRuntime._enterLevel`), `CombatMusic` (its
  tracks per role), the AudioDirector's Evermere direction ([§10](#10-audiodirector--the-ambience-mix))
  and the season's aurora, and — on a page with the cinematic look — by the `'env'` listener
  `Game.init` adds (`applyStateLook`, src/game/CinematicLook.js): on a level with `states` the
  effective environment's `cinematic.streaks` (a state's over the level's) and `streakThreshold` go
  into `settings.cinematic` when they differ from what `applyLevelLook` / it wrote last — at an
  arrival whose story holds such a state, and live — and a combat level's `CombatLook` takes the new
  streaks as its baseline at once; a level without `states` is never touched again.
- **The frozen year** ([`src/game/thaw/`](../../src/game/thaw/LevelStates.js); contract §6.1). Its
  runtime, `LevelStates.js`, is a chunk of its own: `_buildLevel` imports it (`game.thaw`) for the
  first level with `environment.frost` or `states` and keeps it for the page; `game.levelStates`
  records what was applied (`{ level, frozen, key }`). At an arrival it applies the frost as the
  story stands — held (Weather's `snowHold`, the thaw field frozen, the falls still, the ice
  walkable) or thawed —, the patches, and a holding state's hour and weather at once
  (`evaluateLevelStates`). When the frost's `until` comes to hold it is **released**: staged by a
  running front (its ring takes the level; the release is its end), deferred while a story run
  holds the player until a `thaw` starts or the run ends (so `set bell-…` before or after `thaw`
  stages the same), else at once — the level melts as a whole over ≈ 8 s through the same zones. A
  state that came or went blends its weather (≈ 3 s; with a front, once it comes within 10 u of the
  camera's focus), its hour glides over the front's remaining run (else it is set at the end of the
  story run; `time <h> <s>` glides on its own) and `envNow` follows. Every frame (Weather's `thaw`
  hook) it moves the rings, writes the thaw field and the patch's uniforms. The pieces:
  - `ThawFront.js` — the front: ≈ 26 u/s for 0.6 s, then 10 u/s easing to 7 u/s at the far edge
    (a 104-tile fixture in 12.6 s); a `thaw … <seconds>` scales every speed; it ends past the
    level's farthest corner by `THAW_DEPTH` and the wobble. Its life — steam (`#eef4f8`, α ≤ 0.18),
    glints (≤ 1.4 HDR), clumps of snow — bursts at fixed rates (70 / 46 / 30 a second) into pools
    primed at load, on the part of the ring the camera sees.
  - `ThawFx.js` — the one-shots where it passes, within 34 u of the camera and to a budget (trees
    9 a second, roofs 5): a tree sheds its snow (petals in spring from blossom, leaves in autumn
    from the broadleaf kinds), a roof's snow slides, a frozen fall breaks in mist, the ice breaks
    near the camera, a frost foe shatters.
  - `ThawKit.js` — the thaw patch, the ice and the frozen falls ([§4.7](#47-snow-cover-snowcoverjs),
    [world.md §3](modules/world.md#3-water)).
  - `Frost.js` — the story's door (`thaw`, `wait thaw`), a small chunk the story fetches at its first
    use: `startThaw` runs the runtime's front (`runFront`), or on a level without a frost a front
    that is only its time (`thawSeconds`: 10–13 s by the level's size); `whenThawed`. The story keeps
    it once it is in and loads it when a frozen level is attached (`attachLevel`; `LevelStates.js`
    imports it already, so nothing is fetched): an `import()` of a loaded chunk still resolves a
    task later, and a `thaw` must start its front on the frame its line runs (2026-10-28,
    [KNOWN_ISSUES EVM-34](../ai/KNOWN_ISSUES.md#resolved-2026-10-28)).
  - **Staged presence.** While a front runs, what a change of the frost's flags brings or takes
    switches when the front reaches it: World's story groups through `World.thawGate` (a steam puff
    as each goes), keyed by an 8-u cell where their conditions read the frost's names (D1,
    [§4.9](#49-live-story-groups-in-the-levels-batches)); villagers and the combat's foes through
    `gate()` (StoryRunner `applyPresence`) — a frost foe `unless: <bell>` shatters as the front
    passes it. Colliders and walk rects follow; no light is added or removed.
- **The season** ([`Climate.js`](../../src/game/Climate.js),
  [`src/game/season/SeasonLook.js`](../../src/game/season/SeasonLook.js); contract §6.2).
  `applyClimate` resets `game.season` and the sky's `uAurora` for every level applied and clears
  the minimap's tint; for a level with a `season` or an `aurora` it loads the season look (a chunk
  of its own; `_buildLevel` awaits `seasonReady()` so the level opens under its own sky), shows the
  season's keyframes ([lighting.md §3.4](modules/lighting.md#34-the-24-h-palette-default_keyframes))
  and makes `game.season` (`SeasonLight`), which `Game.update` runs right after `weather.update`:
  the aurora's sky and light, the minimap's frozen palette while the level is frozen. The season
  kit's land ([world.md §4.6](modules/world.md#46-bells-the-thaw-field-and-the-season-kit-the-bells-of-evermere))
  gives the forest border and outer scenery their season (`Scenery.js` `season`: the forest mix at
  the temperate scatter's positions, the outer ground, summer's limestone headlands beyond water
  at the north, east and west edges, winter's ridged foothills) and the ground growth its season
  families and crops (`GroundDetail.js`, by the tiles' tops and `foliage.cropAreas`; its own stream).
  `LevelLook.js` reads the fields (`seasonOf`, `frostOf` — with its defaults —, `statesOf`,
  `auroraOf`; `groundDetailArgs` passes `cropAreas`). On the cinematic look a level's
  `cinematic.streakThreshold` replaces the look's 1.0 (`applyLevelLook`).
- **Bells and warmth** (contract §7.2). `world.bells` (object id → `{ ring, mouth, kind }`) and
  `world.warmth` (`{ at, r }` list) hold the props' bells and the warm braziers of the story groups
  present now ([world.md §4.6](modules/world.md#46-bells-the-thaw-field-and-the-season-kit-the-bells-of-evermere)).
  The story's `toll <id> [strength]` rings one: `ring(power)`, `effect toll` at its mouth (× 0.45
  for a chime) and its sound by the bell's object in the level (`StoryRunner._tollVoice`):
  `waysideChime` for a chime, `bellTollBlack` for a belfry whose `bell` is `black` (any kind), else
  `bellToll`, at volume min(1, 0.6 + 0.3 × power) and on the bell's note — the audio pack's tables
  (`BELL_PITCH` by the belfry's kind, `CHIME_PITCH` by the chime's place among the level's chimes;
  the story imports `EvermereAudio.js` for them on its first `toll`, the chunk the music already
  fetched), traced as `[bell: <sound> ×<ratio>]`; an id that is no
  bell as the story stands warns and rings nothing. Combat reads them through its context
  (`ctx.bells`, `ctx.warmthZones()`: the Hush Bell's safe zones, [§15](#15-combat-combat-levels-only)).
- **The story's additions** (`StoryRunner`, [STORY_SCRIPT.md](../specs/STORY_SCRIPT.md)): `thaw` (a
  place, an actor or a point; it does not wait, a skip finishes the front), `wait thaw`, `time <h>
  <seconds>` (the shown hour glides there — on a fixed-hour level too, through
  `CampaignRuntime.setStoryTime(h, { seconds })` — and the line waits; its `time` events run once),
  `toll`, the `frost` weather and six effects in [`Effects.js`](../../src/game/story/Effects.js) —
  `toll` (a ring of gold pixels with a dark amber core and a wider second ring as the hum swells;
  never additive white), `thaw`, `petals`, `leaves`, `memory` (a white veil of motes), `crows` —
  with three new primed pools (`bit`, cut-out squares; `petal`; `leaf`); a level whose scripts
  `toll` primes the `toll` effect's pools at attach (`_effectNames`). Also (decisions of the review):
  a story actor's `spec` over its preset for its portrait (`_actorSheet(preset, spec)`, D5;
  `StoryFormat` copies it as plain JSON, ≤ 4 deep and 64 keys a level, prototype keys dropped); one
  sound asked twice within 50 ms plays once (`_sfx`, D17); `cardShownAt`, the time of the last
  title card.
- **The campaign's additions** (`CampaignRuntime`): the presence key of a level built ahead includes
  whether its frost holds and which states hold (`|t` / `|f` and one digit a state), so a world
  built ahead is built frozen or thawed as the story stands; `_enterLevel` applies the states and
  takes the explore track from `envNow`; no chapter banner within `CHAPTER_AFTER_CARD_MS` (20 s) of
  a story title card (D17); a start preset's `progress: { level, potions? }` (`StoryFormat`: level
  1–10, draughts 0–5) starts a debug journey at that combat level (`_applyStartPreset`, D6); on a Continue the enemy groups whose `cleared`
  event run is pending in the save come back as their released bodies for the scene
  (`_replayedGroups` → `markGroupsCleared(…, { released })`, EV-52). `PLAYER_KITS` gained
  `bellwarden` (`CampaignFormat.js`).
- **The player and the cast.** `playerSpec(look, combat, kit)` gives the bellwarden the hammer on
  combat levels (the sword for the traveler and the swordmaster), and `_buildLevel` awaits
  `characterKitFor(…)` — the cast's sprite parts, a chunk of their own, only where the level's
  villagers, the player's look or a party record use them
  ([pixel.md §5.1](modules/pixel.md#51-createcharactersheetspec---opts----spritesheet)). The
  villager behaviour `still` ([§6.2](#62-behaviours-behaviour)) keeps the hub's knights still.
- **Combat** — the lazy enemy pack, the core's additions, the bellwarden kit and the Hush Bell's
  toll: [§15](#15-combat-combat-levels-only). **Audio** — the Evermere pack and its direction:
  [§10](#10-audiodirector--the-ambience-mix), [audio.md](modules/audio.md).

### 3.15 The sky city: the sky look and camera vistas

The level fields and game pieces built for the sky city (2026-10-28, a proof of concept;
[SKY_CITY.md](../contracts/SKY_CITY.md), the level's [design page](../design/levels/aurelis.md)),
and its look pass (2026-10-29: the post look, the dome's look, the title camera's own look;
[SKY_CITY.md §12](../contracts/SKY_CITY.md#12-the-look-pass)).
Absent by default: a level without `environment.sky`, `vista` markers and a title camera's framing
builds, compiles and plays as before (Emberfall 57 programs, Cinderwatch 63).

- **A sky level** (`LevelLook.skyOf(env)`: `environment.sky` is a plain object, even `{}` — the
  engine's one reader, re-exported from `world/SkyKit.js`). The world builds the islands'
  undersides and, in place of the forest border and the outer ground (`forestBorderOn` /
  `outerSceneryOn` are false there), the sky surroundings — the cloud sea, its banks and wisps, the
  distant islands and peaks ([§4.1](#41-build-phases),
  [world.md §4.7](modules/world.md#47-the-sky-kit-the-sky-city)). `applyClimate` (and the editor's
  `showLevelSky`) shows the sky city's palette whatever the level's climate or season
  (`showClimateSky(…, sky)`): `SKY_KEYFRAMES` of [`sky/SkyLook.js`](../../src/game/sky/SkyLook.js),
  the 13 keyframes of the default names and hours with every field given — a deep azure zenith
  over a pale, part-grey horizon that is also the fog colour (the dome keeps it a narrow band,
  below), a white-gold sun kept at `sunI` ≤ 3.5 by day so white marble stays under the bloom knee
  (4.8 at golden hour, a pale yellow-gold `#ffd48a`), a bright cool bounce off marble and clouds
  (`hemiGround`), a deep starry blue night, fog about a third thinner than the game's; their
  exposures (`exp`) are tuned for the Neutral curve (below): 1.53–1.56 by day, 1.58 at golden
  hour, 2.06 at night at the look pass — since the materials-and-light pass (2026-10-29) a
  bounce-dominant day: a neutral white sun at 3.6, a dim mauve sky term (`#aca0b2`) under a
  rose-lavender bounce (`#d9c9e7`), cast shadows 0.9, the exposures 1.411–1.435 by day, 1.58 at
  golden hour (a `#ffd48a` sun at 4.6), 2.0 at night, the day fog 0.003–0.0032 and thinner at dawn
  and golden hour ([SKY_CITY.md §6.7](../contracts/SKY_CITY.md#67-the-look-srcgameskyskylookjs-c)). It also sets the sky dome's own sea of clouds below the horizon on every
  level applied, `lighting.sky.lowerClouds = lowerCloudsOf(env)` — a sky level's `sky.lowerClouds`
  (0–1.5, else 0.8), any other level 0.25 —, so a campaign's next level gets its own back.
  `climateDust(env)` is `SKY_DUST` there: 96 gold motes drifting up (`hdr` 2.1, a little dimmer at
  night, never gone; the dust preset's program). `SkyLook.js` is data only: `Climate.js` imports
  it statically.
- **The sky post look** (2026-10-29, the look pass: the sky city answers a high-key painting —
  neutral whites, white towers on a deep blue, bright from edge to edge — where the villages'
  diorama look caps sunlit marble at a cream ≈ 229 and closes the corners; `SKY_POST` and
  `SKY_DOME` of `SkyLook.js`). `applyClimate` shows it on a sky level and gives the page's own
  back, exactly, on any other (a campaign may travel between them):
  - `showSkyToneMapping(renderer, sky)`: three's `NeutralToneMapping` (7) instead of the Engine's
    ACES — near-linear to ≈ 0.76, then a soft shoulder to a true white. A `WeakMap` keeps the
    renderer's own curve; a renderer that never showed a sky level is never touched. Set before the
    level is built, so the warm-up compiles the output pass's variant (on a page that opens on a
    sky level it takes ACES's place: no program more). The editor's preview and the props gallery
    set it too (`showLevelSky`: the keyframes' exposures are the curve's).
  - `showSkyGrade(postfx.settings, sky)`, on the diorama look only (`?look=cinematic` keeps its film
    grade over the Neutral curve): the grade's exposure 1.0 (the page's 1.03 — the push after the
    curve clipped the opened views' sunlit floors; the keyframes' `exp` carry it), vignette 0.1
    (0.55), grain 0 (0.03), chromatic aberration 0 (0.0015), highlights tint `[0.01, 0.005, 0]`
    and shadows tint `[0.03, 0, 0.07]` (lavender, not teal) — since the materials-and-light pass
    `[0.012, 0.016, 0.022]`, a faint cool lift that puts green and blue back into the lit marble's
    cream tops, and `[0.022, 0.015, 0.026]`, near-neutral, so the plants' and the gold's darks read
    olive-black and amber; since its third round the lift is `[0.018, 0.024, 0.033]` (since the
    gilding pass `[0.0234, 0.0312, 0.0429]`, × 1.3, eased by the view: below) and spares
    warm, saturated colours (`highlightsWarm` 1: the gold, the halos and the rune circles keep their
    saturation — GradeShader's gated `uHighlightsWarm`, 0 on every other level). The page's values are kept per
    settings object and written back into the same tint arrays (the debug panel's sliders edit them
    in place); a combat level's `CombatLook` takes its baseline after it. The bloom keeps its
    threshold 1.05: the display's white comes from the curve and the exposure, never from brighter
    linear colours.
  - `showSkyDome(lighting.sky, sky)`: the dome's horizon exponent 0.28 (a narrow pale horizon, the
    azure from ≈ 10° up behind the spires) and day cloud band 0.7 (whiter, fuller clouds 8–30°
    up), the dome's 0.5 and 0 on any other level — uniforms, no program
    ([lighting.md §5](modules/lighting.md#5-sky)); also in `showLevelSky`.
  - Weather's per-level bases ([§9](#9-weather--time-glides-and-weather-blending)), by how open the
    view is — `_viewOpenness()`, handed over every frame as `weather.vistaWeight`: the vistas'
    weight in play, 1 while a title camera with its own look shows, through the glide out of it
    the glide's weight eased into the vistas' (`g.w + (1 − g.w) × vistas.weight`). An opened view
    takes × 0.965 of the keyframes' exposure (`viewExposure.open`; 0.97 before the gilding pass, 1
    before the materials-and-light pass's third round), its sky fill — the hemisphere's sky colour —
    × 0.9 (`viewFill.open`) and the grade base 0 / 1.28 (temperature / saturation, by day); since the
    gilding pass those two trims are taken back as the camera faces into the sun (`shadeView` [0.2,
    0.7], Weather's `levelShade`: the west side view, wholly in shade at 10 h). The plain diorama
    camera, which sees only sunlit white floors, takes × 0.81 (`viewExposure.plain`; 0.82 before), its
    fill × 1.12 (`viewFill.plain`; 1 before the gilding pass), its highlight lift × 0.8 (`viewLift`,
    Weather's `levelLift` → PostFX `grade.highlightsLift`) and the page's 0.04 / 1.3 (`plainGrade`)
    — the exposure and fill factors and the plain camera's grade under a high sun only, eased in
    over 27–46° of sun elevation (`plainSun`: golden hour and dawn keep their keyframes' own light
    and an opened view's grade), and the exposure's and the fill's parts faded out by the night
    factor. At 10 h (the sun at 50°) that is ≈ 1.38 in a vista (≈ 1.39 before the gilding pass) and
    ≈ 1.16 on the plain camera (≈ 1.55 and ≈ 1.27 after the look pass, ≈ 1.43 and ≈ 1.17 after the
    materials-and-light pass's second round). In rain a sky level thickens the fog × 2 and
    lifts the exposure × 1.08 by the rain's blend, by day (`SKY_POST.rain`: the sky city's day fog is a
    third of the game's, so the rain's own multiple of it left a thin grey).
  - `showSkyLight(lighting, sky)` (since the materials-and-light pass, 2026-10-29): `SKY_LIGHT` on a
    sky level — the sun's day shadow radius 4 shadow texels (the lighting's 2.5) and the fog's
    lavender haze tint (`LightingSystem.setHaze`: `#e2d5de`, mix 0.45, lift 0.06, faded in with the
    sun from 18° to 40°; the cloud sea and the far scenery fade into it through `uFogColor`) —, the
    lighting's own radius and haze back, exactly, on any other level (a `WeakMap`; a lighting system
    that never showed a sky level is never touched); also in `showLevelSky`
    ([lighting.md §3.3](modules/lighting.md#33-methods)).
  The look adds no material, light or draw call; Aurelis has 59 programs at load and after a tour
  after the look pass ([PERFORMANCE.md §2.10](PERFORMANCE.md#210-aurelis-the-sky-city-128--128)),
  66 after the materials-and-light pass and 68 after the gilding pass (below).
- **The floor reflections** (2026-10-29, the materials-and-light pass;
  [SKY_CITY.md §13.3](../contracts/SKY_CITY.md#133-the-interfaces-it-added)). On a sky level
  `_buildLevel` starts importing `src/engine/world/sky/FloorReflections.js` before the world build
  (a chunk of its own; no other level fetches it), makes `game.reflections` once per page, and —
  once the world exists — sets it as PostFX's scene stage (`postfx.setSceneStage`) and hands it the
  level's water for the pools (`setWater(world.water)`), before `_compileScene`, so the pools'
  program compiles with the scene and the stage's two passes in `postfx.warmup()` (`init`) or a
  travel's warm frames. `_detachLevel` takes the stage off and calls `release()` (its targets
  freed, the pools' mask off the water); `Game.dispose` disposes it before PostFX. The sky sheen
  (the polished gold, marble and floors) is the world's: `World.buildSteps` polishes the TileMap's
  sky floors and marble right after the undersides (`addSkySheen`), the kit's materials as they
  are made. Aurelis: 66 programs at load = 66 after a tour (`?look=cinematic` 70 = 70: the sheen's
  4, the stage's 3), every vista and the title ≤ 297 draw calls. Since the gilding pass (2026-11-04 –
  05; [SKY_CITY.md §14.3](../contracts/SKY_CITY.md#143-the-interfaces-it-added)) `_buildLevel` also
  calls `reflections.setCity({ x0, x1, z0, z1, yMin })` beside `setWater` — the TileMap's bounds
  ± 6 u, yMin −8 —, the box inside which the stage's two new terms run (the marble's crease, the
  gold's warm bounce, keyed on the gold's mark in the scene alpha); the bounce's key and blur
  compile in the stage's `warmup`: 68 = 68 (`?look=cinematic` 72 = 72).
- **The title camera's own look and the glide into play** (2026-10-29; any level, Aurelis the one
  that uses it). With a framing in `environment.titleCamera` ([§3.1](#31-construction-no-gpu-work);
  a `distance` alone does not count), `showTitle` calls `_showTitleLook`:
  it keeps the play camera's fov, lift and blur and the level (`_titleLook`), widens the rig's
  zoom range to take a distance outside it and the drift's ± 3 while the title shows (else the rig's
  clamp held it at 42: KNOWN_ISSUES GAME-26), and sets the pitch target, the fov, the lift and
  `maxBlur × dof`;
  `_updateCinematic` holds the pitch and swings the yaw round the title's `yaw`. `enterGameplay`
  glides out of it (`_beginTitleGlide`) unless play begins at once (`?autostart`), on an opening
  on black or on another level than the title's — then `_endTitleLook` gives everything back
  together with the level's zoom range. For `TITLE_GLIDE` (2.6 s) the title's view as it stood
  (yaw, pitch, distance, fov, lift, blur, the tilt-shift's band and the look-at point) is blended
  over the play camera's own by a weight easing from 1 to 0 on a half cosine: inside
  `_updatePlayCamera`, `_unblendTitleGlide` writes back what the play camera wrote last frame
  before it and the vistas write this frame's, `_blendTitleGlide` reads those and blends after,
  so the camera lands on the spawn's vista in one move. `CameraVistas.snap()` puts the vistas'
  weights at their targets on the glide's first frame (the rig's pitch left to ease, unlike a
  teleport), so every value moves one way only, never through the vista's own ease-in; when the
  vistas' `distanceScale` or `yawOffset` jump, `_blendTitleGlide` moves the rig's eased distance
  and yaw to keep the view where it was. Meanwhile the rig follows a point easing from the title's
  focus to the player, the zoom range holds the blended distance, and Q / E and the zoom wait
  (`rig.inputEnabled` off). A story's framing or camera taking over, or a travel, ends it
  (`_endTitleGlide`: the play camera's values back — into the framing's saved view when one began
  that frame, `rig._fr.saved`, as the vistas patch it). A title without the fields keeps every old
  path, so the shipped titles are unchanged; Aurelis's drifts over the Arrival Terrace's north
  edge at distance 58, pitch 8, fov 52, lift 14, yaw −10, dof 0.15.
- **Falls into the void** (a `waterfall` with a `drop`, the sky kit's curtain): no spray bursts and
  no foot mist; their `falls` entries and their roar in the ambience sit at their lips
  ([§4.3](#43-interactables-fires-and-falls)).
- **Footsteps** sound stone on the marble floors and on a viaduct's deck ([§5](#5-player)).
- **Camera vistas** ([`CameraVistas.js`](../../src/game/CameraVistas.js), contract §4.7, §6.8; any
  level may use them). `createCameraVistas(game, level)` reads the level's `vista` markers as
  untrusted data (finite numbers clamped to the catalog's ranges, swapped rectangles put right, at
  most `MAX_VISTAS` = 128, a warning for what is skipped) and is null on a level without one —
  Game then calls nothing. `_applyLevel` disposes the old level's vistas first (they give back what
  they changed) and makes the new ones at its end; `Game.dispose` disposes them. Every play frame
  `_updatePlayCamera(dt)` calls `vistas.apply(dt, playerPosition)` right after the base pitch
  target (`environment.camera` / `highGround`), inside its `!photoMode && !rig.framed` block, so
  never in photo mode or while a story's framing owns the camera ([§3.6](#36-camera-framing)).
  - **Weights.** A vista weighs 1 inside its rectangle and falls to 0 by a smoothstep across
    `blend` units outside it (round corners; `blend` 0: a hard edge), is 0 while the player stands
    at or below its `minY`, and on a story level 0 while its `when` / `unless` say it is absent
    (`story.present`). Weights summing above 1 are normalised and the level's own framing fills the
    rest: two vistas whose facing edges are `b` apart, each with `blend` `b`, cross-fade with weights
    summing to 1 across the gap (Aurelis's Court and Grand Viaduct vistas do, and the Arrival
    Terrace's and its two spans'). Each weight eases through two first-order stages of 0.55 s
    (≈ 63 % at 1.2 s, frame-rate independent); a teleport between two frames (farther than
    `rig.autoSnapDistance`) snaps them and the rig's pitch, `snap()` (the title glide's first
    frame) the weights alone, a gap in the calls (photo mode, a scene) eases.
  - **What it writes**, only while some vista has weight: `rig.pitchTarget`, `rig.distanceScale`
    (the blended distance over the level's: the player's zoom still scales it), `rig.lift`,
    `rig.yawOffset` ([core.md §4.6](modules/core.md#46-view-extras-camera-vistas)), the camera's
    fov, the fog start (`setFogStart(blended distance − 7)`, as Game's own), the depth of field's
    `maxBlur` (its base × the blended `dof`) and `tiltCenter` (the tilt-shift's sharp band follows
    the player's chest down the screen when the look-at point is lifted). The base pitch and
    distance are the level's of this frame; the base fov, lift, blur and tilt centre are read when
    a vista takes hold, and when the last weight is gone they are written back once, exactly, and
    nothing more is touched. `info()` serves scripts (`sandbox/vista.json`, Aurelis's check).
  - **Cost**: no material, program, draw call, light or DOM node; per frame one pass over the
    vistas with cheap rejects and ≈ 10 scalar writes while one has weight. The editor's 3D preview
    does not apply them (it has no `Game` or `CameraRig`): they are seen in play and the play-test.
- **What follows the view, not the zoom** (the rig's `viewDistance` / `viewYaw`, the camera as a
  vista placed it): the far-villager throttle ([§6.4](#64-far-actor-throttling-big-levels)),
  `state().camera`'s `view` and `yawOffset` ([§3.8](#38-debug-panel-and-automation-hooks)) and the
  story effects' pan and side placement (`Effects.js`).
- **Aurelis** (`public/levels/aurelis.json`, generated by `tools/make-aurelis.mjs`): a 128 × 128
  level at a fixed 10:00 (`clock: false`) with eighteen vistas (since the look pass: the grand views
  at pitch 8–10 and fov 52–58, a vista turned at most 6° where its box holds a bridge's mouth — the
  yaw turns the walk basis), its own title camera and a `sky` of 18 distant islands (10 raised into
  the opened views' upper third) and 8 peaks; it is not in `SHIPPED_LEVELS` (the title's level row
  does not offer it, the launcher lists it). Its numbers:
  [PERFORMANCE.md §2.10](PERFORMANCE.md#210-aurelis-the-sky-city-128--128).

---

## 4. `World` — building a level into the scene

[`src/game/World.js`](../../src/game/World.js) turns a normalised level into meshes, lights,
particles and gameplay anchors. The per-object geometry comes from the engine's
[`ObjectBuilder.js`](../../src/engine/level/ObjectBuilder.js) — **the same builders the editor's
3D preview uses** ([EDITOR.md §10](EDITOR.md#10-how-the-editor-stays-in-sync-with-the-game)).

### 4.1 Build phases

`build(onProgress)` is `async`: it runs `buildSteps()`, a step generator
([`src/engine/utils/steps.js`](../../src/engine/utils/steps.js)), and between phases yields a
macrotask (`setTimeout(0)`) so the loading screen keeps animating; `stats.phases` records the CPU
milliseconds of each phase (yields excluded). The long builders inside are step generators too —
`buildLevelTerrainSteps` (`TileMap.buildSteps`: a step per tile, per tile's fringes, per mesh),
`shadowCasterSteps`, `TileMap.consolidateChunkSteps`, `PropFactory.mergeStaticSteps`,
`mergeTreeSteps`, `scatterForestSteps`, `outerGroundSteps`, `groundDetailSteps`, `kdSplitSteps` —
whose synchronous forms (`buildLevelTerrain`, `mergeStatic` …, what the editor calls) run the same
generator to its end (`runSteps`): one code path, the same result. A whole build runs them in one
go. A campaign's next level built ahead ([§3.9](#39-campaigns-the-level-half-and-swaplevel)) is a
world made with `defer: true` and built by `buildSteps({ paced: true })`, a step at a time: a slice
point after every tile, object, tree, batch and field (props: before every object), the shore baked
in its worker on any level, and what reaches the running game — the root into the scene, the
emissive registrations, the props' and waterfalls' emitters (their `Particles` seeds count up as
they are made), the lights and the atmosphere (phase 7) — held in `_pending` until `attach()`,
which does it in this order where `build()` would have run. Its `stats.buildMs` is CPU time.

| # | Label (World progress) | Phase key | What happens |
| --- | --- | --- | --- |
| 0 | — | — | `batching = World.isBigLevel(level) ? { ...BIG_LEVEL_BATCHING } : null` (`max(width, depth) > 64`); then a wait (`{ wait }`) for the set-piece kit (`levelNeedsSetPieceKit`), *The Bells of Evermere*'s season kit (`levelNeedsSeasonKit`, 2026-10-22) and the sky city's sky kit (`levelNeedsSkyKit`, 2026-10-28) when the level needs one and it is not loaded ([world.md §4.6](modules/world.md#46-bells-the-thaw-field-and-the-season-kit-the-bells-of-evermere), [§4.7](modules/world.md#47-the-sky-kit-the-sky-city)). |
| 1 | Painting textures (0.08) | `textures` | `textures.preload()` — every procedural texture painted up front. |
| 2 | Raising the land (0.18) | `terrain` | `buildLevelTerrain(level, { chunkSize: big ? 32 : 64, deferShore: true })` → `TileMap` + `Water`. Big levels: the opaque casting faces (`isProxyCaster`) get merged shadow-only proxies (`buildShadowCasters`, name `terrain:shadow`) and stop casting themselves; then `tileMap.consolidateChunks({ maxTriangles: 48000, maxExtent: 48, minTriangles: 12000 })`. A sky level (`skyOf(env)`, 2026-10-28): its terrain with the TileMap's `edgeAO`, then the islands' undersides (`skyKit().undersideSteps(tileMap, sky, { textures, big })`: 3 meshes under the root, casting no shadow; the crystals' emissive registered). |
| 3 | Building the village (0.30–0.44) | `props` | `LevelObjectBuilder({ seed: 42 })`; the `*_buildProps()` generator builds every buildable object except trees and waterfalls, yielding about every 12 ms; each result is wired ([§4.2](#42-the-builtobject-wiring)); houses / signposts / wells / campfires register interactables and anchors; a `fire` object or a burning house adds its `blaze` to `blazes` (`blazeOf`, AudioDirector.js — with its live story group); a result's `bell` and `warmth` (belfries, chimes, the bell blank; warm braziers) are kept with their story group for `world.bells` / `world.warmth` ([§3.14](#314-the-frozen-year-the-seasons-and-the-bells)). |
| 4 | Planting the forest (0.45) | `trees` | Level trees built (colliders kept unless `collider: false`, not added individually), then — on big levels and in a world built ahead — `water.refreshAsync()` starts the shore bake in a worker; `_buildTrees()` scatters the forest border and outer forest and merges everything ([§4.5](#45-scenery-forest-border-outer-forest-outer-ground)); a live story tree is merged with the others, tagged with its group ([§4.9](#49-live-story-groups-in-the-levels-batches)). On a sky level, where the outer ground would be built, the sky surroundings (`skySurroundingSteps`: the cloud sea, banks, wisps, the distant islands and peaks; 4 draw calls, no shadow). |
| 5 | Letting the water run (0.58) | `water` | `_buildWaterfalls()` (a world built ahead keeps its emitters for `attach()`; a fall into the void, `drop`, goes to `_skyFall`: its own mist emitter, no foot mist or spray, its `falls` entry and roar at the lip — [§4.3](#43-interactables-fires-and-falls)); small levels built in one go bake the shore now (`water.refresh()`), after every collider standing in water exists. |
| 6 | Growing the meadow (0.68) | `foliage` | `_buildGroundDetail()` ([§4.6](#46-ground-foliage-grounddetailjs)). |
| 7 | Lighting the lanterns (0.80) | `lights` | `_wireLights()` (the `LightPool`, [§4.4](#44-lights-emissives-and-emitters)) and `_buildAtmosphere()` (dust, particle areas, god rays); a world built ahead: at `attach()`. |
| 8 | Merging meshes (0.88) | `merge`, `shoreWait` | `_mergeProps()` → `factory.mergeStatic(results, { name: 'village:static', …split, shadowCasters, tags })` (`tags`: the live story props' groups, only when there are any — [§4.9](#49-live-story-groups-in-the-levels-batches)); then `mergeFlames(factory, results, { name: 'village:flames' })` ([`FlameBatch.js`](../../src/engine/world/props/FlameBatch.js); the set-piece kit's, else the season kit's): every set-piece flame of the level — `fire` objects, burning houses, *The Bells of Evermere*'s braziers and forge — in one instanced flame mesh, one glow mesh and one spark mesh (`World.flames`, 3 draw calls for a whole burning village; a merged prop whose root a story hides has its instances collapsed; null on a level without them — [SIEGE_AND_FESTIVAL.md §4](../design/SIEGE_AND_FESTIVAL.md#4-fire-the-instanced-flame-batch)); a level whose shore bakes in the worker then awaits it (re-baking once more if a collider changed meanwhile). |
| 9 | — | `snow` | `addSnowCover` on terrain meshes, the outer ground (`'ground'`), foliage fields (`'foliage'`) and merged roof materials (`ROOF_MATERIAL` = `/^luminati:roof/`, exported by `SnowCover.js`). A level with `environment.frost` then waits for the thaw kit (`loadThawKit`) and runs its `prepareWorld(world)`: the thaw patch on every lit surface, the ice on the water, the walkable ice, the thaw's pools primed ([§4.7](#47-snow-cover-snowcoverjs)). |
| 10 | — | `culling` | Big levels only: `cullByBox` on terrain meshes, merged prop meshes, tree groups and foliage fields (the foliage with `pad: 0.8`). |

Afterwards `stats` holds `buildMs`, `colliders`, `pointLights`, `objects`, `batching`,
`terrainMeshes` (big), `trees { village, border, outer }`, `foliage`, `lightDescriptors`,
`lightsPooled`, `phases` and, on a sky level, `sky { undersideMeshes, sceneMeshes }`. A sky level's
`world.undersides` and `world.skyScene` (`{ object, meshes, update?, dispose }`) are updated by
`World.update` (`skyScene.update(dt, view)`: the sea follows the camera) and freed by `dispose`.

### 4.2 The `BuiltObject` wiring

`LevelObjectBuilder.build(obj, tileMap)` returns a `BuiltObject` (or `null` for actors and
markers). `World._build()` wires every field (a builder exception is logged and the object is
skipped — a broken object never stops the level):

| `BuiltObject` field | Consumer |
| --- | --- |
| `object` | added to `World.root` (except level trees, which are only merged) |
| `propResult` | pushed to `results` for `PropFactory.mergeStatic` (not for `light` / `waterfall`, not for trees); a live story prop's too, and `_storyTags` maps it to its group |
| `colliders` | `tileMap.addCollider(c)` (circles and boxes; queried through a spatial grid) |
| `walkRects` | `tileMap.addWalkSurface(r)` (bridge decks) |
| `emissives` | `lighting.registerEmissive(material, { day ?? 0, night ?? 1.6 })`, once per material; the entry gets `baseDay` so the weather can light windows on grey days (a world built ahead: at `attach()`) |
| `lights` | collected as descriptors for the light pool (tagged `<type>:<id>`, `priority` from `LIGHT_PRIORITY`, other types 3; a house's door lantern only when `obj.light` is set) |
| `emitters` | `particles.createEmitter(e)` — `smoke` gets the softer, greyer `SMOKE` look; waterfall mist gets `count = max(4, round(8 × width))`, `alpha 0.07` (overridable per waterfall with `mist: { count, alpha }`); a world built ahead creates them at `attach()` |
| `update` | pushed to `updaters`, called every frame (windmill sails, waterfalls) |
| `interact` / `anchor` | door positions (with the door leaf, `interact.lookSpan`), well / sign anchors, campfire and waterfall anchors |

### 4.3 Interactables, fires and falls

| Level object | Registered as | Radius | Label | Text |
| --- | --- | --- | --- | --- |
| `house` with a non-empty `text` | id `door:<id>`, kind `door`, at the builder's door-step point (0.9 in front of the wall collider), `lookSpan` = the door leaf ([§3.5](#35-interactions-and-the-conversation-flow)) | 1.0 (set here; the prop's own `interact.radius` 1.1 is unused) | Knock | `text` pages, no speaker; keyed by the **house's** id (`of: <id>`), not `door:<id>` |
| `signpost` with `text` | kind `sign`, at the anchor | 1.35 | Read | speaker `obj.speaker` (a term; `''` none), absent: 'Signpost' shown as `t('game.default.signpost')` (`speakerDefault`) |
| `well` with `text` | kind `well`, prompt 4.2 u above and 0.3 u north | 1.75 | Look | sfx `obj.sfx ?? 'splash'` |
| `campfire` | `fires[]` (ambience; a live story group's only while it is there), a `fire` marker (`mapMarkers()`), `anchors.campfire` = first | — | — | — |
| `fire`, `house` with `opts.burning` > 0 | `blazes[]` = `{ x, z, roar, crackle, group }` (`blazeOf`: by the fire's `kind` and `size`, a burning house roars up to 2.2) — the `blaze` ambience, skipped while its group is absent ([§10](#10-audiodirector--the-ambience-mix)) | — | — | — |
| `waterfall` | `falls[] = { id, x, z, width, dir, anchor, splash }` (spray; a live story fall also `hidden`, a getter: true while its group is absent) and `fallAnchors` (the roar: the splashing falls there now). A fall into the void (`drop`, 2026-10-28, `_skyFall`): `anchor` at its lip (`waterfallTop`), `splash: false` (no spray bursts or glints), `roar: true` — in `fallAnchors` all the same | — | — | — |

A house without text has **no interactive door** (the editor's level check warns about it). A live
story object's prompt is in its group and `disabled` while the group is absent.

The text stays the level's English (`InteractText`): `lines` are the field's pages from
`World.textPagesOf(obj)` (ContentKeys.js `textPages`: blank entries skipped, their indices not
reused), and `keys` the text key the object holds for each page (`pageKeyOf(obj, 'text', i)` at
its raw index; `''` where it holds none), so `Game._examineText` shows each page by its own key.
`speakerDefault` / `linesDefault` mark a code default standing in for blank data (the sign's
'Signpost', an unnamed waystone's 'Waystone', the chest and waystone examine lines on a peaceful
level), shown as `t('game.default.<id>')`. The pages of an interactable without `keys` (one another
module made) are shown as they are.

### 4.4 Lights, emissives and emitters

**Point lights** go through the engine's [`LightPool`](../../src/engine/lighting/LightPool.js)
with `MAX_POINT_LIGHTS = 12` (`World.js`):

1. Descriptors are sorted by `priority` (`LIGHT_PRIORITY` in `ObjectBuilder.js`: campfire, hearth,
   `fire` 0 — a burning house's fire light too (`fire: true`, kept even when the house's `light` is
   off) —, `wallTorch` / `light` 1, lamppost 2, house door lantern 3; any other type 3), ties by
   level order.
2. Hand-edited numbers are sanitised when they are present. `intensity` is clamped to 0–200,
   `distance` to 0.5–100 and `flicker` to 0–1. An invalid value falls back to 8 / 8 / 0.2. An
   absent value keeps the `LightingSystem.addPointLight` default (intensity 8, distance 8,
   flicker 0.3). `nightOnly` defaults to `true`. A `light`
   object gets its own builder defaults: intensity 8, distance 8, flicker 0.2, colour `#ffb46b`,
   1.5 u above the ground (`dy`).
3. `new LightPool(lighting, descs, { size: 12 })` then works in one of two modes:
   - **static mode** (≤ 12 descriptors): one permanent light per descriptor, created in order. A
     small level looks exactly as it did with hand-created lights.
   - **pooled mode** (> 12): every 0.2 s the pool hands its 12 lights to the best-scoring
     descriptors. Only descriptors whose light sphere (range + 4 u margin) touches the camera
     frustum take part. The score is distance to the focus plus `priority × 1.5`
     (`priorityWeight`), with a bonus of 2 for lights already lit (hysteresis) and a penalty of up
     to 10 for lanterns that are dark by day. A light that changes owner fades out and in again
     (0.35 s each way).

   `World.lights` holds the pool's handles. `World.update()` calls
   `lightPool.update(dt, { focus, camera })`. The pool lends nothing: no lamp ever goes dark for an
   effect.
4. **The combat VFX lights** *(2026-10-21)*: beside the lamps, `Game.init` makes the game's
   `VfxLights` ([lighting.md §4.1](modules/lighting.md#41-vfxlights-the-combat-vfx-lights): 4
   shadowless point lights, `VFX_LIGHT_COUNT`) once, on every page and every level — after a
   campaign's shared pool, before `applyClimate` and the first `_buildLevel` —, parked at intensity 0
   while free. `_buildLevel` hands them to the running world (`world.vfxLights`), `_detachLevel`
   frees them all (`releaseAll`) and clears the world's, `dispose` disposes them.
   **`World.acquireSpellLight({ minor })`** returns `vfxLights.acquire({ minor })`: a free light,
   else (unless `minor`) a minor one's taken over; null when none can be given and on a world that
   is not the running one. The heroes' looks use it — the ice mage's spells
   ([COMBAT.md §28 A13](../contracts/COMBAT.md#28-party-allies)) and, since 2026-10-21, the
   cleric's, the greatshield's and the swordmaster's (A14–A16, §29.3): one field light per hero and
   at most one minor spark (the ice mage two); the combat gives their lights back on a death, a rest
   (`LookStage.dropLights`) and its dispose.

> **Invariant.** The point-light count is fixed from the first frame: the lamps,
> `min(12, light descriptors)` in the game (a level with 5 light descriptors has exactly 5 lamp
> lights, one with 30 has 12; a campaign's fixed pool always 12), **+ the 4 combat VFX lights** on
> every level (so 9 and 16 point lights in all); always 12 in the editor preview (the same
> `LightPool`, created with `fixed: true`; no VFX lights there). Adding or removing a light or toggling `light.visible` recompiles every
> lit shader. Fade intensities instead.

**Atmosphere** (`_buildAtmosphere`):

- `dust` (unless `environment.dust === false`): a 20 × 4.5 × 16 box of 120 motes that the game
  moves with the camera focus every frame (an arid level: `climateDust(env)`'s overrides, 190
  warm-gold motes drifting with the wind — [§3.13](#313-climate-soundtrack-and-the-set-pieces));
- every `emitter` object: `createEmitter({ ...params, preset, bounds, count })` with `dy`
  (default 1.2, −5…30) above the ground, `size` default `[8, 2.4, 8]` (clamped), `count` default
  30 (1–1000); failures are logged and skipped; kept in `areaEmitters` (driven by the weather)
  and `emitters[id]`;
- god rays (unless `environment.godRays === false`): `environment.godRayAreas`, else one area
  over the walkable ground (`LevelLook.godRayLayout` / `autoGodRayArea`, shared with the editor: `computeCameraBounds(level, 1)`, the most common
  walkable height, `count = clamp(round(area / 90), 1, 6)`, seed 7); each area `count` 0–12
  (default 3).

### 4.5 Scenery: forest border, outer forest, outer ground

[`Scenery.js`](../../src/game/Scenery.js) makes the diorama read as part of a continuous world:

- `makeOuterHeight(tileMap)` — a height function that continues the map's edge heights, rolls,
  rises into northern hills and far mountain ridges, and gentle hills east / west / south.
- `scatterForest({ tileMap, heightAt, avoid, southGap, kindAreas, seed = 77 })` — deterministic
  placement: **border** trees on every tile whose legend char is `T` (none in the last 3 rows —
  shrubs only there —, one try per tile in the first 3 rows, two elsewhere; from row 9 on, the
  third column from the east / west edge stays open and the second gets 20 % lower trees, so no
  tall tree stands between the north-looking camera and a player walking along the edge) and
  **outer** trees (5200 random candidates in the band up to 34 u around the map: x from −34 to
  W + 34, z from −44 to D + 20.4, clustered by noise and thinning with distance). There are no
  outer trees in the `southGap` band south of the map, and none within 2.5 u of an *open* map
  edge (a run of 3 or more walkable edge tiles). The scatter also keeps clear of the level's own
  trees: each gets an avoid radius of 1.2 u (1.8 u when it stands outside the map), added to the
  new tree's own 0.85–1.5 u radius. Tree kinds follow `environment.forest.areas`
  (`forestKindAreas`, first matching area wins) or the automatic mix: half pines north of z = 6,
  half autumn trees where x > 0.72 W and z > 8, an oak / pine / birch mix elsewhere. Kinds never
  change positions: the random sequence is the same with or without kind areas.
- `mergeTrees(results, { name, castShadow, maxTriangles, maxExtent, minTriangles, tags })` — merges
  PropFactory trees per material into world space, folding each tree's sway phase into `aPhase`
  and transforming `aCenter`, so merged canopies billboard and sway exactly like separate ones.
  `tags` (result → live story group) puts each group's vertices next to each other in every
  batch and returns them as `ranges` ([§4.9](#49-live-story-groups-in-the-levels-batches)).
- `buildOuterGround()` / `outerGroundSteps()` — a fogged tensor-product heightfield (1 u spacing
  near the map, 2 u then 10 u farther out, extent 170) with a hole where the map is. The generator
  form lets the editor build it in time slices.

`World._buildTrees()` wiring:

| | Small level (≤ 64) | Big level (> 64) |
| --- | --- | --- |
| Level trees + border trees | one `mergeTrees` → `trees:map` | same, split by `treeTriangles 16000` / `treeExtent 96` |
| Outer trees | four quadrant groups `trees:outer:n/s/e/w`, `castShadow: false` (frustum culling skips what is behind) | one `trees:outer` group, k-d split into compact pieces |
| Outer ground | `buildOuterGround()` unless `environment.outerScenery === false` | same |

`environment.border === 'forest'` enables the border trees; `environment.outerScenery !== false`
the outer forest and ground; `environment.scenery.southGap` (default `SOUTH_GAP = 5`, `LevelLook.js`) keeps the
meadow south of the map open (the camera looks north). In a room, and on a sky level
(`environment.sky`, 2026-10-28), there is neither (`LevelLook.forestBorderOn` / `outerSceneryOn`
say no): a sky level gets the sky kit's surroundings in their place
([§3.15](#315-the-sky-city-the-sky-look-and-camera-vistas)).

### 4.6 Ground foliage (`GroundDetail.js`)

`buildGroundDetail()` scatters deterministic `Foliage` fields (one instanced draw call each):
`Foliage:grass` (tuft + tall grass strip), `Foliage:flowers` (red, yellow, white, blue),
`Foliage:reeds`, `Foliage:shrubs` (bush, fern, mushroom, small rock; the only field that casts
shadows). Placement is keyed on the **legend characters** of the built-in tiles:

| Tile char | Foliage |
| --- | --- |
| `g`, `G`, `f` (grassy) | tufts (3, or 5 in dense clumps), tall grass in clumps, flowers (3 per `f` tile, sprinkled elsewhere), shrubs (`shrubAreas` chance, default 0.05), mushrooms / pebbles |
| `T` (forest floor) | 2 tinted tufts per tile, shrubs with chance 0.55 |
| `s` (sand) | reeds next to water, pebbles elsewhere |
| `F` (farmland) | a few weeds |
| `d`, `.` (dirt, path) | sparse tufts |
| `m` (mossy stone) | occasional ferns / pebbles |

Extras: bushes along house walls (not in front of doors), ferns around trees on the map, and
**clearings** around every NPC (radius `min(8, max(0, wander)) + 0.8`) where only short grass
grows. Spots under colliders are rejected by `World._isFreeForFoliage`, a collider-grid query
with 0.1 u around circles and 0.15 u around boxes — and around the colliders of every live story
group absent at build (a house, a well, a crate that may come later: no grass pokes through it).
So a story house, windmill or well that is absent leaves a bare footprint, and a house its wall
bushes (the foliage is scattered once, at the build). It runs before any NPC exists, so villagers' colliders play no part. The `T`, `F` and `m` scatters skip this test. `environment.foliage`
supplies `seed` (default 2024), `flowerAreas` (tile rects with a palette of frames 0–3) and
`shrubAreas` (tile rects with a `chance`). Big levels cap a field at `foliageInstances` (4000) per
instanced mesh (k-d split; placement unchanged).

> Custom legend characters get **no foliage** and a custom blocked-forest character gets **no
> border trees**, because both are keyed on `g G f T s F d . m`.

**The sky lawns' meadow** (2026-10-29, the sky city's materials-and-light pass;
[SKY_CITY.md §13.3](../contracts/SKY_CITY.md#133-the-interfaces-it-added)). On a grassy character
whose top is a sky lawn (`SKY_LAWN_TOPS`: `sky_lawn`, `sky_lawn_flowers` — Aurelis's `g G f`) the
meadow grows with the same places and the same random draws, into lists of its own, in the sky
kit's olive sprites (`SKY_STRIPS`: `sky_tuft` / `sky_tall`, the four `sky_flower_*`, `sky_bush` /
`sky_fern` with the library's `mushroom` / `rock_small`; [pixel.md §6.3](modules/pixel.md#63-sky-ground-sprites-sky_sprite_kinds)),
the tufts' tints a warm cream (`#f2ecd2`, `#c8c0a0`) instead of the meadow's lime; the bushes along
walls follow their tile's top. Its fields are `Foliage:sky-grass`, `Foliage:sky-flowers` and
`Foliage:sky-shrubs` (the shrubs cast shadows), made only when a level has a sky lawn, their strips
freed with the rest; `stats` sum both meadows. Every other level's lists and draws are as before. On
Aurelis: 551 tufts, 96 flowers, 15 shrubs.

### 4.7 Snow cover (`SnowCover.js`)

`addSnowCover(material, 'ground' | 'foliage')` chains an extra `onBeforeCompile` step after the
material's own patch and appends `|luminati-snow-<kind>` to its program cache key. The shared
uniform `snowCover.value` (0–1) whitens up-facing surfaces (`'ground'`) or frosts the upper part
of foliage sprites (`'foliage'`). Programs are built once at load with the uniform always present,
so snowfall never compiles anything. The weather drives the value ([§9](#9-weather--time-glides-and-weather-blending)).
The editor's 3D preview installs the same patches as its materials are created
(`addGroundSnowCover(root, { roofsOnly })` for terrain and prop roofs, `addSnowCover` for the
outer ground and the foliage fields — [EDITOR.md §10](EDITOR.md#10-how-the-editor-stays-in-sync-with-the-game)),
so a weather change there never compiles anything either.

**The thaw patch** (2026-10-22, *The Bells of Evermere*; [`src/game/thaw/ThawKit.js`](../../src/game/thaw/ThawKit.js),
a chunk of its own that `SnowCover.loadThawKit()` imports and `thawKit()` returns). On a level with
`environment.frost` only, `prepareWorld` chains a thaw variant onto every lit Lambert surface under
the world's root — terrain, outer ground, ground growth, roofs, walls, rocks, crags, props, bark and
canopies (`patchMaterial(m, 'ground' | 'foliage' | 'canopy')`, in place of the plain snow block where
there is one; cache key `<key>|luminati-thaw-<kind>`); a material the texture library shares between
levels is cloned for this world first (the clone goes with its prop factory), so no other level's
program changes, and the windows and lantern glass the lighting drives are left alone. It reads two
shared uniforms (`THAW_UNIFORMS`, written each frame by the thaw runtime through `syncUniforms`):
`uThawRing` — four rings `[x, z, r, —]`, the front and ≤ 3 patches — and `uThawFrost` — how frozen
the level is as a whole and its snow cover. Frozen: the frost's snow on what faces up (a snow cap on
the crowns' upper half for canopies), every surface drained ≈ 35 % (ground growth 55 %) toward a
cool luminance. Past a ring: a 0.75 u melt edge dithered 4 × 4 at the 1/16-u texel grid, ≈ 4 u of
wet ground (albedo × 0.78, a faint blue sheen), then the season's colour back over 4 u; the radius
wobbles ± 1.2 u with the place (world-position noise, the thaw field's `thawWobble`); water leads
by 3 u; a canopy sways once as the front passes (vertex). With the frost at 0 every term is skipped
and the weather's snow lies as the plain patch draws it. The water's ice is the same kit's
(`patchWater`, [world.md §3](modules/world.md#3-water)). Programs at load equal programs after a
thaw (the thaw package's suites). The editor's preview shows a frozen level's snow cover and ice
with the atmosphere toggle on (`Viewport3D._previewFrost`).

### 4.8 Small and big levels

`World.isBigLevel(level)` (`max(width, depth) > 64`) switches on `BIG_LEVEL_BATCHING`. Levels up
to 64 × 64 must render exactly as they were tuned (Emberfall, Brightwater Crossing, the sample
hamlet).

| Budget (`BIG_LEVEL_BATCHING`) | Value | Used by |
| --- | --- | --- |
| `terrainChunk` | 32 | `buildLevelTerrain` chunk size (small levels: 64) |
| `terrainTriangles` / `terrainExtent` / `terrainMinTriangles` | 48000 / 48 / 12000 | `TileMap.consolidateChunks` |
| `propTriangles` / `propExtent` | 16000 / 64 | `mergeStatic` split |
| `treeTriangles` / `treeExtent` | 16000 / 96 | `mergeTrees` split |
| `minTriangles` | 3000 | batches lighter than this are not extent-split |
| `casterTriangles` / `casterExtent` | 96000 / 64 | shadow-only proxies (`ShadowCasters`) |
| `foliageInstances` | 4000 | `GroundDetail` `maxInstances` |
| `shadowUp` / `shadowDown` | 60 / 45 | `LightingSystem.setShadowDepthRange` (set by `Game`) |
| `particleCull` | 34 | particle areas / smoke / mist farther than this from the focus are disabled |

Game-side big-level extras: far-actor throttling ([§6.4](#64-far-actor-throttling-big-levels)),
`BlobBatch` (every contact shadow in one instanced draw), sprite shadow quads drawn in the shadow
pass only (`makeShadowOnly`). Measured budgets and trade-offs:
[PERFORMANCE.md](PERFORMANCE.md).

### 4.9 Live story groups in the level's batches

A level played with a story builds the props of `LIVE_STORY_TYPES` that carry a `when` / `unless`
— every prop type but the combat ones, houses, windmills, wells and waterfalls included — and its
particle areas as **story groups**, one per condition pair — on a level with an `environment.frost`, one per condition pair and 8 × 8 u cell for the objects whose `when` / `unless` read a name of the frost's `until`, so the thaw's front switches them cell by cell (`_storyGroupOf`, `_frostCell`;
[STORY_SCRIPT.md §9.5](../specs/STORY_SCRIPT.md#95-objects-that-come-and-go)). Their meshes cost
no draw call of their own:

- **Merged with everything else.** A story prop's `PropResult` goes into `results` (a tree into
  the `trees:map` merge) like any prop's, and `_storyTags` maps it to its group. `mergeStatic` and
  `mergeTrees` take that map as `tags`: the batches — per material, cut by the same k-d split on
  a big level, with the same shadow-only proxies — are the ones the level would get without the
  conditions; within each batch and proxy a group's vertices lie next to each other
  (`SpatialSplit.groupByTag`, the untagged ones first in their order), and the merges return
  where (`ranges`: one range per group and batch). A level without story conditions takes the old
  path untouched (`tags: null`; its batches are byte-identical).
- **`World.storyRanges`** (`SpatialSplit.CollapsibleRanges`) holds those ranges with a copy of
  their values. A group that is absent — at build, before anything is uploaded, or later in
  `applyStory` — has every vertex of each range written onto the range's first vertex in the
  attributes that place it (`position`; a tree batch also `aCenter`, `aSway`, `aPhase`, or the
  sway would pull the triangles open again): every triangle is degenerate, so nothing is drawn in
  the colour pass or the shadow pass (which draws the same geometry; a big level's proxies have
  ranges of their own). Coming back copies the saved values in. Only the range is uploaded
  (`BufferAttribute.addUpdateRange` + `needsUpdate`). The collapsed point is one of the group's
  own vertices, so bounding spheres and boxes (and the `cullByBox` boxes) stay valid.
- **What stays per group:** the props' own roots (`objects`: what the merge leaves there — flame
  billboards and glows, wind-swayed, animated or mirrored meshes, a windmill's sails, a
  waterfall's sheet and foam pool) are hidden with `visible`, and their `update` (the sails) is
  skipped while the group is absent; colliders, walk surfaces, prompts (doors, wells, signs),
  particles (smoke, embers, mist, particle areas), campfires, waterfalls (`fallAnchors`, `hidden`),
  lamps (`LightPool.setHidden`) and map markers as described in
  [§3.10](#310-the-story-runtime). A house's windows and lantern glass glow through shared
  emissive materials, drawn only by the house's own (collapsed) vertices: an absent house does not
  glow, and nothing is registered or released.

No mesh, material, program or light is created or removed by a change. Measured (2026-10-07,
Gildhaven with every second of its 333 live props given `when: sa` / `when: sb`, at the spawn):
175 draw calls with both groups present, one or none — the same as the level without conditions
(before: 212 / 190 / 170, each group merged on its own); the demo campaign's Mill Road ford
draws 98 calls with the bridge or with the debris (before: 95 / 105). Collapsing or restoring a
group of ~45 000 vertices takes 0.1–0.2 ms; a whole `applyStory` there takes 0.9–1.9 ms (before:
0.5–1.6 ms), and the next frame's upload adds ~0.1–0.3 ms. Mill Road's toggle stays at ~6–7 ms,
the shore re-bake on the main thread. An absent group's degenerate triangles still pass through
the vertex shader — cheap for the props that stand alone.

Houses, windmills, wells, waterfalls, critters and particle areas (2026-10-07): Emberfall with its
inn (a door lantern), windmill, well, both waterfalls, chickens and two particle areas `unless:
gone`, two lit houses, the cat and the leaves `when: built` (`sandbox/story.presence.json`) draws
exactly what the level without conditions draws — the same 188 draws in the colour, shadow and
post passes by object and material, the same triangles, 12 lights, 57 programs, day and night —
with everything there; with `gone` set the draws lose only the waterfalls' sheets and pools, the
sails' shadow draws, the inn's smoke, the mists and the two areas (175), and coming back restores
the geometry, colliders, prompts, emitters, falls, lamps and markers byte for byte (one
`applyStory` 0.1–0.3 ms). Gildhaven with its 87 objects of these types split into `when: sa` /
`when: sb`: 201 draws with both groups there (as without conditions), 194 with one, 182 with
none (10 shadow-proxy draws throughout), 59 programs and 12 lights throughout; `applyStory`
0.4–0.7 ms, but a change of a painted type (a house) repaints the maps: ≈ 30–45 ms on its
128 × 128 map, once per change (as a bridge or a tree does).

---

## 5. `Player`

[`src/game/Player.js`](../../src/game/Player.js) is the traveler: `createCharacterSheet({
...CHARACTER_PRESETS.traveler, preset: 'traveler' })`, drawn as a `Sprite3D` with
`CHARACTER_SPRITE_OPTS`, starting at `level.spawn` and facing its `facing`.

| Aspect | Implementation |
| --- | --- |
| Movement | `input.getMoveVector()` (WASD / arrows) → world XZ through `rig.getMoveBasis()` (camera-relative). Walk 3.2 u/s, run 5.6 u/s (`run` action), scaled by the move vector's length (≤ 1; also a script's `moveOverride`). |
| Collision | `tileMap.move(position, dx, dz, RADIUS 0.3, maxStep 0.55, out)` — walkability, step height (stairs only enter where heights connect), walk surfaces, colliders (pushed out), map bounds, sliding (full → x-only → z-only). |
| Height | `tileMap.getHeight(x, z)` (stairs ramps, walk surfaces / bridge arches) followed smoothly: `damp(22)` going up, `damp(16)` going down. |
| Facing | 4 directions from the screen-space movement (`sprite.faceVector`); `facing` keeps the world vector for interaction tests and is re-applied while idle so Q / E orbits keep the sprite facing what the prompt refers to. |
| Animation | `walk` / `run` with playback speed from the actual speed (so pushing into a wall walks slowly in place); `idle` at `IDLE_SPEED[0] + 0.04`. |
| Footsteps | `onFrameChange` on frames 0 and 2 of walk / run plays the `step` sfx (volume 0.4 walking, 0.55 running). Its pitch depends on the ground (`_groundKind`): a walk surface such as a bridge deck 1.25 (wood) — unless the rect says `ground: 'stone'` (a marble viaduct's deck, 2026-10-28) —, stone 1.1: `cobblestone` / `stone_tiles` / `moss_stone` tops and the sky city's marble floors `sky_paving` / `sky_plaza` / `sky_inlay`, `sand` 0.85, anything else 1. Every other step is 6 % lower. Running also bursts 4 `footstep` dust particles. |
| X-ray silhouette | a pale copy of the sprite quad (`MeshBasicMaterial`, `depthFunc: GreaterDepth`, `renderOrder 60`, vertices pulled 1.3 u toward the camera) that draws only where walls, roofs or canopies hide the player. It writes its own depth so the DOF keeps it sharp. `setSilhouetteEnabled(false)` on the title screen changes render states only (no recompile); `setSilhouetteLevel` dims it at night. The villager the player can talk to (the *Talk* prompt's, kept while talking) gets the same silhouette — one more mesh of the same program, moved from villager to villager by `Player.setTalkSilhouette(sprite)`, a draw call only while there is one — so a keeper behind a stall's awning shows (KNOWN_ISSUES PROP-13). |
| Combat levels (`combat: true`) | The sheet is `createCharacterSheet({ ...traveler, weapon: 'sword' }, { combat: true })` (18 columns: the 6 locomotion frames plus the combat poses) and the sprite uses the `combatFx` program (hit flash, glow). `action` (a string while the combat core owns the sprite: `update` then only follows the ground and returns before any `play` / face / speed write), `faceOverride` (a unit vector the sprite faces while walking or standing — lock-on strafing, the walk cycle instead of run), `moveOverride` (a world-space move vector replacing the input's — automation), `speedMul` (1), `moveBy(dx, dz)` (`tileMap.move` with radius 0.3, max step 0.55; returns the fraction moved — lunges, rolls, knockback, separation). On peaceful levels all of this stays unused and the player is exactly as above. |

---

## 6. `Npc` — villagers

[`src/game/Npc.js`](../../src/game/Npc.js). `npcDef(obj)` (a module function in `Game.js`) turns a level `npc` object into a
definition: `name` (default "Villager"; `unnamed` set when the level gave none, so the plate shows
`t('game.default.villager')` — `villagerName`), `preset` (unknown → `villager`), `spec` (the object's
hand-written sprite overrides, when it is an object), `home`, `wander`
(default 1.2), `speed`, `facing`, `behaviour`, `talkRadius` (≥ 0.5), `talkPoint` (from the
relative `talkOffset`, or the legacy absolute `talkPoint`), `bounds` (from the relative `area`, or
the legacy absolute `bounds`) and `portraitColor` (default `#c9a45c`). Loaded levels are already
normalised, so missing fields carry the **catalog defaults** (`ObjectCatalog` npc defaults: speed
1, wander 1.2, facing down, behaviour wander, action none…) and legacy absolute fields have been
converted to the relative ones; `npcDef`'s own fallbacks only apply to un-normalised input
(they match the catalog: speed 1 — `npcDef` and `Npc` fell back to 1.3 before 2026-10-07).
`npcDef` also carries `titleKey` (`textKeyOf(obj, 'title')`, the key of the villager's `title`;
absent without one): its title, like its dialogue pages and talk script, is looked up by the keys
its own object holds, also while its level is set aside and attached again.

### 6.1 Common mechanics

- Sheets are cached per `{ preset, ...spec }` (`sheetCache` shared by all NPCs). `npcDef` passes
  an npc object's hand-written `spec` (since 2026-10-07; before, the game ignored it and only the
  editor preview drew it — see [EDITOR.md §10](EDITOR.md#10-how-the-editor-stays-in-sync-with-the-game)),
  so NPCs share a sheet when their preset and `spec` match. Villagers with a `spec` ship on
  Cinderwatch Pass, in the Open Doors rooms and on every level of *Vanquish the Evil Dragon* and
  *The Bells of Evermere*; a spec using the Evermere sprite parts (the greathelm, the hammer, a
  hood's fur trim, a crest) needs `CharacterKit.js`, which `_buildLevel` loads first
  (`Player.js` `characterKitFor`, [pixel.md §5.1](modules/pixel.md#51-createcharactersheetspec---opts----spritesheet)).
- Each NPC owns a **dynamic** circle collider (r 0.34) that follows it — the TileMap tests
  dynamic colliders on every query instead of gridding them, and they never carve the water shore.
  Its own collider is parked at `x = Infinity` while it moves (`_withoutSelf`), since the TileMap
  push-out uses `c.r + moverRadius`.
- Movement: `tileMap.move(p, …, RADIUS 0.3, 0.55)`; height follows with `damp(18)`.
- Randomness per NPC: `new RNG(hashString(id))` — deterministic. Idle speed in
  `IDLE_SPEED` (0.5–0.62) so villagers do not breathe in lockstep.
- **Yielding:** a walking NPC stops when the player is within 1 u ahead of it.
- **Stuck detection:** moving less than 25 % of the step for 0.4 s ends the walk.
- **A world facing** (`npc.facing`, a unit x/z vector). Whatever turns a villager — its walk,
  `beginTalk`, a glance at the player, the story's `face` — sets the direction it faces in the world
  (`faceWorld(dx, dz)`, `faceDir(name)`; `'down'` is +Z), and the sprite's row is that direction seen
  from the camera, chosen again when the camera's yaw has turned more than ≈ 3° (`_followCamera`,
  every update — idle, talking, directed or posed). So a `shot` from the far side shows a villager
  still facing the hero (its back to the camera), and Q / E turn every villager's row with the view.
  A row someone else set on the sprite (a script, a member leaving the party) is taken back as the
  world facing it shows from the camera then.

### 6.2 Behaviours (`behaviour`)

| Behaviour | Loop |
| --- | --- |
| `wander` (default) | Idle 2.5–6.5 s (glancing at the player every 0.4 s within 2.4 u, which also delays leaving), then walk up to 6 s to a random walkable point 0.4…`wander` u from home (6 tries, else home). `wander ≤ 0.2` never walks. |
| `post` | Stand at home (walk back if pushed more than 0.15 u); face the player within 2.2 u; otherwise look around every 2.5–5 s (`down / left / right / home facing` ×2). |
| `perform` | Like `post`, but looks mostly down (`down, down, left, right`) — the bard at the campfire. |
| `chase` | Idle, then pick a random chicken inside its chase bounds ± 2 u. The chase bounds are the relative `area`, or the square of `max(0.5, wander)` around home. When no chicken is near, it retries every 1 s. It runs after the chicken (2.6 u/s, run animation, target clamped to the bounds) for 2.5–4.5 s, or until within 0.55 u or stuck, then idles 0.8–2.2 s. Chasing villagers are also "threats" the chickens flee from. |
| `panic` | Runs (2.6–4.2 u/s) to random points of its wander radius; at each it cowers a moment (30 %) or looks round (0.25–0.8 s) and runs on. Every 0.25 s it looks for a threat (`_threatNear`): a living, visible foe within 5.5 u, or an enemy telegraph circle / ring of the combat's markers it stands in or within 1.4 u of — and flees from it at once (a walkable point 3–5.5 u away, within 1.5 × its wander radius of home; else home), cowering after the flight 55 % of the time. Cries out now and then (barks, below). `npc.panicking` is true while it runs in panic — there, not talking, not directed by a script, not calmed. |
| `cower` | Crouched at home (walks back when pushed off by more than 0.3 u), now and then looking up for 0.4–0.9 s; whimpers now and then. |
| `dance` | At home: the 4-frame dance for 3–7 s, sometimes a cheer between, a few steps to another spot of its wander radius now and then (25 %, when the radius exceeds 0.3); turns to face down, left or right sometimes; shouts a cheer now and then. Each villager dances at its own speed (0.85–1.15). |
| `cheer` | At home: bursts of cheering (2–4.5 s) with breaths between (1–3 s), now and then turning; shouts a cheer now and then. |
| `still` | *(2026-10-22, The Bells of Evermere: the hub's statue knights, Tin at the forge door, the grave's armour; owned in `Owners.js`)* A statue's stillness: its update does nothing (no walk, no glance, no look round), so it stands where it is and keeps the facing a script gives it, and it does not turn to the player when talked to (`beginTalk` skips the turn); a script's walk or `face` still directs it. |

The four before `still` are the set pieces of *Vanquish the Evil Dragon* (`SETPIECE_BEHAVIOURS` in
`ObjectCatalog.js`; [SIEGE_AND_FESTIVAL.md §6](../design/SIEGE_AND_FESTIVAL.md#6-villagers)): such
a villager is always made with the festival sheet, and it reads the game through the context
(`_npcCtx = { player, chickens, game }`):

- **The calm after the victory.** Once per game frame the village asks whether the level's foes
  are all routed (`foesRouted`: a combat level whose every foe has fallen or is out of play — a
  pooled add not spawned, a group the story took away; kept per level in `VillageState`, by its
  TileMap). Then a panicking or cowering villager calms down: a cheer of relief toward the player
  (1.5–3.5 s), then idle and short walks near home (within `CALM_WANDER` 2.5 u, or its own wander
  radius if smaller), glancing at the player, with relief barks for `RELIEF_BARKS_FOR` (45 s), then
  quiet; `panicking` is false from then on. Foes back in play (a waystone rest, a group the story
  brings) send it back to its panic or its corner. A level without combat never calms its set piece.
- **Barks.** Lines of the `siege` UI string table ([`src/game/siege/strings.js`](../../src/game/siege/strings.js),
  `SIEGE_BARKS`: panic, cower, relief, cheer; registered at the first bark) over the villager's
  head, through the story UI's `game.ui.emotes?.bark` (story levels only). Each villager has its own
  timer (`BARK_EVERY` by kind: panic 4.5–9 s, cower 7–13, relief 6–12, cheer 8–16); the village
  barks at most once every `BARK_GAP` (1.8 s), only within 15 u of the player, never a line among
  the last few heard, and **never while a dialog window is open** (a cutscene's line, a talk) — the
  timers run on, so between a cutscene's lines the village's cries and cheers go on. What is
  decided — when, who, which line — comes from the villager's own **bark RNG**
  (`hashString('bark:<id>')`, apart from its movement RNG) and the level's `VillageState`, drawn the
  same way whether the bark is drawn or not (the language's glyphs still loading, no story UI): a
  fixed-step run repeats frame for frame in any language; only the drawing waits for the glyphs.
- The `crowd` ambience counts the panicking villagers near the camera's focus, and the cowering
  ones more quietly ([§10](#10-audiodirector--the-ambience-mix)).
- A story's walk or `pose` directs the villager (its behaviour waits); `pose` plays the festival
  sheet's frames (StoryRunner `POSE_PLAYS`, [§3.10](#310-the-story-runtime)).

### 6.3 Talk state

`beginTalk(px, pz)` sets `talking`, plays idle and faces the player; `endTalk()` resumes after
1.2–2.5 s. While `talking`, behaviours do not run (the height and collider still follow).
`npc.talk` is the conversation function from `conversationFor(obj)` ([§8](#8-dialoguejs--conversations-and-built-in-actions)).

### 6.4 Far-actor throttling (big levels)

Only when `world.batching` is set: NPCs farther than `max(42, 1.15 × rig.viewDistance + 4)` from the
camera focus (`FAR_ACTOR_DISTANCE`; `viewDistance` since 2026-10-28: the distance the camera is
placed at, so a camera vista's longer view keeps the villagers it shows at full rate) update every 4th frame (`FAR_EVERY`, staggered by index) with
the accumulated time capped at 0.25 s; a talking NPC always updates. Critters use the same rule
(`critters.throttle`). Small levels keep exact per-frame behaviour.

---

## 7. `Critters`

[`src/game/Critters.js`](../../src/game/Critters.js) spawns one group per `critters` object
(`kind`, `count` 0–16, `x, z`, `radius` roam radius — catalog defaults chicken / 4 / 2.5 —, optional relative `area` /
`spotOffsets`, legacy absolute `bounds` / `spots`, `seed`, `seedBase`, `speed`). Placement:

- The first animals take the exact spots.
- The rest scatter over the yard with the group's seeded RNG, with up to 6 tries onto walkable
  ground. The yard is `area`, else `bounds`, else the square of `radius`.
- A group of one without spots stands at `(x, z)`.
- `TileMap.isWalkable` already includes the villagers' dynamic colliders at this point, because
  NPCs are created before critters.

A group that throws is skipped with a warning.

| Kind | Class | Speed / radius | Behaviour |
| --- | --- | --- | --- |
| `chicken` | `Chicken` | 0.8 / 0.15 | Peck (idle), short walks inside the yard; flee (3.4 u/s for 0.5–0.8 s) from any threat within 1.7 u — the player and `chase` villagers. |
| `cat` | `Cat` | 1.1 / 0.18 | Idle 3–8 s looking at the player within 2 u, then walk to a walkable point within `radius` of home. Ginger coat. |
| `dog` | `Cat` | 1.3 / 0.22 | Same as the cat, default creature colours. |
| `bird` | `Bird` | 0.9 / 0.1 | Hops 0.5 u at a time, pulled back when a hop would leave the group's `radius` around home. It takes flight when the player is within 2.3 u and fades out while rising. It stays away 9–15 s, then lands again once the player is more than 5 u from home. No sun shadow. |

Critter placement lives in the engine: `Critters._spawnGroup` starts the animals at
`ObjectCatalog.critterStartPoints(g, (x, z) => tileMap.isWalkable(x, z))` and keeps chickens in
`critterYard(g)` (else the `radius` square) — the same functions the editor uses to show the
animals where the game spawns them, so a change to the placement rules reaches both (one copy
since 2026-10-07; the start positions on Emberfall, Starfall Vale, Gildhaven and Willowmere were
checked identical).

A group with a story condition (`when` / `unless`) is one of `Critters.storyGroups` and follows
the story live ([STORY_SCRIPT.md §9.5](../specs/STORY_SCRIPT.md#95-objects-that-come-and-go)):
`applyStory(present)` (called by `StoryRunner.applyPresence`; a level without a story never calls
it) marks an absent group's animals `absent` — hidden, skipped by `update` (they stand still, the
far-critter throttle too) and taken out of `chickens`, the array the `chase` villagers read (one
array, changed in place; a villager chasing one gives up) — and puts a group that comes back at its
start points (`Critter.reset`: idle, shown, a bird landed). The critters are not on the minimap
either way.

---

## 8. `dialogue.js` — conversations and built-in actions

A conversation is `async (ctx, obj) => void` with
`ctx = { say(lines, opts?), toast(text), sfx(name), visits, game, npc }` and `obj` the level NPC
object.

- **`CONVERSATIONS`** — Emberfall's hand-written scripts, keyed by the npc `script` id:
  `elder`, `innkeeper` (rest), `merchant` (apples), `guard`, `farmer`, `child`, `bard` (music),
  `scholar` (explains the controls), plus the combat **`drillmaster`** (Cinderwatch's Captain
  Maren): on a combat level it explains the combat keys (keyboard and mouse), asks for a full 3-hit combo on a dummy and one dodge
  (`combat.tutorial`), rewards 2 Healing Draughts once both are done (`combat.rewardTutorial()`),
  and speaks two post-victory pages once the boss has fallen; on a peaceful level it plays the
  NPC's own `dialogue` pages. And the combat **`shopkeeper`** (Bram, Odo): on a combat level its
  `dialogue` pages (all on the first visit, then the last page only, with *Tell me again* last in
  the menu to replay the others), then a menu as a dialogue choice — *Nothing more* first (Space
  never answers, and an early F / Enter takes the harmless answer), then every ware not sold out with its gain and price, marked
  *(not enough)* when the gold does not reach (`combat.shopOffers()`) — repeated after each
  purchase until *Nothing more*. The menu line shows the gold, ATK and DEF; a bought upgrade's
  toast shows the change (`Obtained: Whetstone — ATK 20 → 22`); while enemies are engaged it
  refuses ("Not with foes at your heels!…"). On a peaceful level it plays the NPC's own dialogue
  and action. The ids must match `ObjectCatalog.NPC_SCRIPTS`.
- **`levelConversation(obj)`** — every other NPC: its `dialogue` pages (strings or `{ text,
  choices }`) followed by its built-in `action`:

| `action` | Behaviour |
| --- | --- |
| `none` (default) | Just the pages. `…` shows only when the list is empty or blank. A normalised NPC without a `dialogue` key gets the catalog default `Hello, traveler!`. |
| `rest` | Appends "Will you rest until morning? [Not yet / Rest until morning]" unless the pages already end with a choice; any answer but the first runs `game.restUntilMorning()` — with a one-choice closing page of the designer's own, its only answer runs it. |
| `shop` | Appends "Would you like the `<item>`? [Just looking / Yes, please]" unless the pages already end with a choice; any answer but the first adds `inventory[item.toLowerCase()]`, plays `chime` and toasts "Obtained: `<item>`" (the item a term; a blank item keeps the identity "Crisp Apple" in the inventory and is shown as `t('game.default.item')`, looked up only for the shop action); with a one-choice closing page of the designer's own, its only answer runs it. On a combat level an item the combat system sells (`combat.priceOf(item)`: the Healing Draught, 25 gold, or a ware of `SHOP_WARES` by name) is bought instead: the question reads "Would you like the Healing Draught? (25 gold)" and "Yes" calls `combat.buy(item)` (toast "Obtained: Healing Draught", "Not enough gold", "You cannot carry more" or "Not for sale" for a one-time ware already bought). |
| `music` | Silent → the music starts (toast "♪ Music"). Already playing → "Another song, or a little quiet? [Keep playing / Some quiet]", the second answer stops it. With the designer's own closing question, any answer but the first — or the only answer of a one-choice page — plays the music and never stops it. |

- A `{ text, choices }` page with **at least one** non-blank choice is a choice page; blank or
  whitespace-only choices are dropped, and a page left without choices shows as plain text. A
  single choice (the editor's `Ready? [Okay |]`) shows as a one-item choice list. A one-choice
  closing page counts as "ends with a choice", so no built-in question is appended, and its only
  answer (index 0) runs the action (`firstYes` = 0 instead of 1).
- **Text** ([I18N.md §4.8](../specs/I18N.md)): everything a conversation hands `say` / `toast` is
  already translated — its own lines as code keys, `loc('dlg.<conversation>.<name>', 'English')`
  (sentences with values are whole templates filled after the lookup, `contentFormat`); a level
  villager's pages and choices by the keys its object holds over `dialogueUnits`' raw indices
  (`showPages(units, obj)`: `dialogueKeyOf(obj, i)`, `choiceKeyOf(obj, i, j)` per choice; a page
  without a key in English, a `nokey` miss); the combat shop's wares by the
  labels `combat.shopOffers()` gives (`label`, `gainLabel`). Game and StoryRunner translate only the
  speaker.
- **`conversationFor(obj)`** — the script when `script` names one (called as `script(ctx, obj)`;
  an unknown script logs a warning and falls back to the dialogue), else `levelConversation(obj)`.
- Mashing can never answer: Space never picks an answer, and F / Enter (`choose`) pick only once
  the answers are ready (`DialogBox.choiceQuiet`, 0.4 s without a press, then `choiceReact`, 0.2 s
  of the armed look — a press in it locks them again —; or at once after ↑ / ↓;
  [modules/ui.md §3](modules/ui.md#3-dialogbox)). So a one-choice closing page runs its action
  only on a deliberate F / Enter after a pause, or a click on its answer. Convention: the
  non-committal answer still comes **first**, because it is the one a reader's first F press takes
  (use two choices, non-committal first, when the player should be able to decline).

---

## 9. `Weather` — time glides and weather blending

[`src/game/Weather.js`](../../src/game/Weather.js) is updated from `Game.update` after the lighting
system (which recomputes its palette every frame), so everything it multiplies never accumulates.
The weather *look* — the table below, the precipitation emitter configs and the functions that
apply a weather state (lighting multipliers, overcast colours, grade offsets, wind, lamp and window
day glow, lantern-glass level, particle-area intensities) — lives in
[`src/game/WeatherLook.js`](../../src/game/WeatherLook.js), shared with the editor's 3D preview,
which shows a level's `environment.weather` at its settled values
([EDITOR.md §10](EDITOR.md#10-how-the-editor-stays-in-sync-with-the-game)). `Weather.js` keeps the
time glides, the blending, the debug `tuning` and the time-of-day parts (golden-hour god rays,
night desaturation, calmer water and fewer leaves at night, snow settling / melting).

- **Time.** `setTime(h, { duration })` jumps, or glides forward (never backward) with a
  smoothstep over `duration` seconds; `cycleTime()` uses `TIME_PRESETS` with a 2 s glide.
- **Gust** *(2026-10-19)*. `gust` (0 = none; 1 doubles the wind's strength) is a target a spell's
  storm sets — the ice mage's Blizzard ([COMBAT.md §28 A13](../contracts/COMBAT.md#28-party-allies)):
  `update` eases toward it (in ≈ 0.3 s, out ≈ 1 s) and `applyWeatherWind(w, strength, gust)`
  (`WeatherLook.js`) pulses it ±30 % and swings the wind's direction by up to 0.22 rad × gust while
  its length — the grass waves' pace — stays; 0 is exactly the weather's wind. `setWorld` ends it.
  The gust drives the global wind, so every flame, smoke column, tree and cloud of the level leans
  with it: the ice mage's look caps it on a level with set-piece fire (0.5 against 1.2) and lets it
  ease out while a scene holds the fight.
- **Weather.** `setWeather('clear' | 'rain' | 'snow' | 'frost', { instant })` (other names are
  ignored — an own-property test, so e.g. `'toString'` is too); `update()` blends `WEATHER_PARAMS`
  (`WeatherLook.js`, frozen) with `damp(1.1)`. `instant` jumps (used for a level's starting weather).
  `frost` (2026-10-22, *The Bells of Evermere*) is a clear, cold sky over settled snow with no
  flakes; it is not in `WEATHERS`, so R never cycles to it — only level data, a state or the story
  sets it.
- **The frozen year's frost** (2026-10-22; the thaw runtime sets these at every arrival and story
  change, [§3.14](#314-the-frozen-year-the-seasons-and-the-bells)). `frostCover` is the level's
  `frost.cover` (0 without a frost), `snowHold` that cover while the level is held frozen and while
  a front runs (null once released), `frostAmount` how frozen the level is as a whole (held at 1;
  released, it melts over ≈ 8 s unless a front thawed it; frozen again, it settles back over ≈ 3 s),
  `snowFloor` the snow a holding state's `cover` keeps whatever the weather (the Bell Court's 0.35
  at dawn). `snowCover` reads `max(the weather's own snow, frostCover × frostAmount)` (set on a
  frozen level, it sets `frostAmount`); on such a level only falling snow settles, `frost` weather
  none (`_settled`), and `settleSnow()` puts the weather's own snow at its settled cover at once.
  `thaw` is the frozen year's per-frame work (the rings, the front, the uniforms), run at the end of
  `update` (null on a page that never had a frost); `frozenMist` holds the frozen falls' mist
  emitters, kept at 0.
- **A level's own bases.** `setWorld` reads them for every world (a campaign's next level gets its
  own): `levelFog` (`environment.fogScale`, default 1) and, on a sky level (2026-10-29, the sky
  city's look pass; [§3.15](#315-the-sky-city-the-sky-look-and-camera-vistas)), `skyLevel`,
  `levelGrade`, `levelExposure` and, since the materials-and-light pass's third round, `levelFill`
  and `levelRain`, since the gilding pass (2026-11-04) `levelShade` and `levelLift` — null elsewhere
  and under `?look=cinematic`, so every other level takes exactly the old path (`setWorld` also puts
  PostFX's `grade.highlightsLift` back to 1). `levelGrade` holds `SKY_POST`'s grade bases as offsets from the
  page's (the tuning's start values, `_pageGrade`): an opened view's (temperature 0, saturation
  1.28) and the plain diorama camera's (`plainGrade`: the page's 0.04 / 1.3), so the debug panel's
  sliders still move the grade; `levelExposure` is `SKY_POST.viewExposure` (`plain` 0.81, `open`
  0.965), `levelFill` `SKY_POST.viewFill` (`plain` 1.12, `open` 0.9), `levelRain` `SKY_POST.rain`
  (`fog` 2, `exposure` 1.08), `levelShade` `SKY_POST.shadeView` ([0.2, 0.7]) and `levelLift`
  `SKY_POST.viewLift` (`plain` 0.8, `open` 1). Per frame, with `vistaWeight` (0–1, set by Game: `_viewOpenness()`),
  `high = smoothstep(27°, 46°, sun elevation)`, `shut = (1 − vistaWeight) × high` and `day = 1 −
  nightFactor`: `exposureMul ×= 1 + ((open − 1) × vistaWeight × high + (plain − 1) × shut) × day`
  (the opened views' part gated by `high` since the third round; since the gilding pass
  `vistaWeight × high` there and in the fill is `openK` = vistaWeight × high × (1 − smoothstep(0.2,
  0.7, facing)), `facing` the cosine of the camera's forward (−sin yaw, −cos yaw) against the sun's
  direction in the ground plane, and `grade.highlightsLift` = 1 + ((lift.open − 1) × openK +
  (lift.plain − 1) × shut) × day); in rain `fogMul` and `exposureMul`
  × (1 + (k − 1) × w.rain × day); after `applyOvercast`, `lighting.hemi.color ×= 1 + ((fill.open −
  1) × vistaWeight × high + (fill.plain − 1) × shut) × day` (recomputed every frame, so it never
  accumulates); the grade's temperature is the tuning's + the opened view's offset eased into the
  plain camera's by `shut`, its saturation the tuning's + that offset × (1 − nightFactor) (the
  nights keep the page's, the night desaturation on top). The
  overcast day glow (`applyEmissiveDay(entries, oc, skyLevel)`) holds a sky level's magic, which
  glows brighter by day than by night: `lerp(baseDay, max(baseDay, 0.4 × night), oc)`.
- **Rooms.** `setWorld` reads the level's `environment.interior` (`indoors`): in a room the look
  blends toward clear skies (`shown`, `LevelLook.shownWeather` — no rain or snow drawn, no snow
  settling, no overcast grey, the clear wind, fog and grade) while `weather` goes on — R
  (`cycleWeather`, toast "… outside"), `setWeather` and a campaign's save change and keep it, and it
  shows again in the next level outdoors. `instant` jumps to what is shown. The water's base
  brightness and glint are read once per world (`World.waterBase`): a level set aside and attached
  again has the night-scaled values in its uniforms.

| Parameter | clear | rain | snow | Drives |
| --- | --- | --- | --- | --- |
| `sun` / `ambient` / `exposure` | 1 / 1 / 1 | 0.26 / 0.9 / 0.92 | 0.45 / 1.15 / 1.04 | `lighting.settings.*Mul` × `tuning` |
| `fog` | 1 | 2.1 | 1.9 | `fogMul = tuning.fogMul (2.0) × fog × zoomFog × environment.fogScale` |
| `wind`, `windX`, `windZ` | 1, 1.0, 0.35 | 2.3, 2.2, 0.9 | 1.3, 1.2, 0.5 | `globalUniforms.uWindStrength`, `uWind` |
| `temp`, `sat` | 0, 0 | −0.12, −0.24 | −0.3, −0.42 | grade temperature / saturation (night also removes 0.22 saturation) |
| `rays` | 1 | 0 | 0.25 | god-ray intensity × a golden-hour / dawn curve |
| `dust`, `bugs`, `leaves` | 1, 1, 1 | 0.15, 0, 1.6 | 0, 0, 0.3 | particle-area intensities by preset (`fireflies`, `leaves` thinning at night, `petals` off in rain / snow, `dust`, `smoke`, `mist`) |
| `rain`, `snow` | 0, 0 | 1, 0 | 0, 1 | the camera-following `rain` (2600 drops, 44 × 16 × 44 box) and `snow` (2400 flakes, 44 × 15 × 44) emitters (`precipitationEmitter`), created at load with intensity 0; below 0.02 they draw nothing |
| `overcast` | 0 | 0.72 | 0.62 | greys fog, sun, hemisphere colours toward a cool grey of the same luminance |

`frost` (not in the table's columns above): `sun` 0.8, `ambient` 1.1, `fog` 1.4, `exposure` 0.92,
`wind` 0.6 (`windX` 0.8, `windZ` 0.3), `temp` −0.22, `sat` −0.25, `rays` 0.7, `dust` 0.6, `bugs` 0,
`leaves` 0, `rain` 0, `snow` 0, `overcast` 0.15; `settledSnowCover('frost')` is 1, like snow.

Also per frame: lanterns (`nightOnly` lights and the pool's `nightDayIntensity`) glow
`lerp(0.05, 0.45, overcast)` by day; window emissives rise toward `night × 0.4` under an overcast
sky; the lantern glass albedo dims while the lamps are unlit; water brightness and glints calm
down at night; **snow cover** settles at 1/15 per second while it snows and melts at 1/8 per
second otherwise. `tuning` holds the debug panel's base values; `factor(key)` exposes the blended
values (used by the audio director).

---

## 10. `AudioDirector` — the ambience mix

[`src/game/AudioDirector.js`](../../src/game/AudioDirector.js) recomputes the mix every 0.25 s
(when `enabled`, i.e. in gameplay) and hands it to `audio.setAmbience(levels, { fade: 0.6 })`:

| Channel | Formula (clamped 0–1) |
| --- | --- |
| `wind` | 0.28 (+0.12 above y 3) + 0.55 × storm |
| `birds` | (1 − night) × (1 − 0.85 storm) × 0.75 |
| `crickets` | smoothstep(0.35, 0.9, night) × (1 − storm) × 0.8 |
| `fire` | (1 − smoothstep(2, 15, distance to the nearest campfire))^1.5 × 0.9; at least 0.9 × the nearest blaze's crackle (below) |
| `water` | max((1 − smoothstep(1, 11, d_water)) × 0.55, (1 − smoothstep(3, 20, d_fall)) × 0.95) |
| `crowd` | 1 − e^(−voices / 3.4), voices = Σ over the villagers of k × (1 − smoothstep(4, 34, d)) from the **camera's focus** — k 1 for a panicking villager (`npc.panicking`), 0.45 (`COWER_VOICE`) for a `cower` villager there and not directed; 0 without any |
| `blaze` | (1 − e^(−roar × 0.9)) × 0.95, roar = Σ over `World.blazes` there of `roar` × (1 − smoothstep(3, 30, d))^1.6 from the camera's focus; the nearest blaze within 12 u also crackles: `crackle` × (1 − smoothstep(1.5, 12, d))^1.5 raises `fire` |

`storm = rain + snow` (weather factors). Water distances use the centre of every water tile
(packed in a `Float32Array`, no garbage) and the foot of every splashing waterfall. On combat
levels the birds also fall with `combatIntensity`. `crowd` and `blaze` (*Vanquish the Evil Dragon*,
`_computeSiege`) are measured from the camera's focus (`rig.focusPoint`), not the player, so a
cutscene's shot hears what it shows; a level without panicking villagers or big fires gets 0 for
both. Their synthesis is in [`VanquishAudio.js`](../../src/engine/audio/VanquishAudio.js), imported
by `AudioSystem` the first time a level sets one above 0 ([audio.md §5](modules/audio.md#5-ambience-layers)).

*The Bells of Evermere* (2026-10-22): the director takes `env` (Game passes `() => this.envNow`,
the environment as its states stand). On a level with a `frost` or a `season` it hands the mix to
the Evermere audio pack after its own formulas — `audio.evPack?.direct(director, listener, levels)`
(`EvermereAudio.js`, fetched on such a level only): the `howl` and `icebed` layers in the cold, the
birds and crickets fading in with the thaw, the water silent while iced (the larger of the local
ice and `thawField.ice`), the melt panned toward the front's nearest point, the season's beds
(surf in summer, crows in autumn, a dawn chorus in spring), and the region tracks' `frozen`
sections moved to their season's at the next bar line when the front reaches the camera
([audio.md §5](modules/audio.md#5-ambience-layers), §6.6). Every other level computes and sends
exactly what it did.

---

## 11. Tunables and helpers

### 11.1 `config.js`

| Export | Value | Meaning |
| --- | --- | --- |
| `CAMERA` | `{ distance: 30, pitch: 32, fov: 28, minDistance: 18, maxDistance: 42 }` | Gameplay framing defaults (per-level override: `environment.camera`). Also the editor's "game camera". |
| `TIME_SPEED` | `1 / 90` | Game hours per real second (one hour ≈ 90 s). |
| `SUN_PATH` | `{ noon: 12.6, lat: 32, dec: 14, refTime: 17.2, refAzimuth: −112 }` | Golden hour puts the sun ~25° up, behind-left of the default view. |
| `MOON_PATH` | `{ refAzimuth: 40 }` | The moon keys the night from the front-right. |
| `KEYFRAME_OVERRIDES` | night / late night / blue hour / sunset / purple dusk / golden hour | Bluer, brighter nights; lifted dusk; teal golden-hour shadows. Merged over `DEFAULT_KEYFRAMES` by name. |
| `CHARACTER_SPRITE_OPTS` | `normalUp 0.6, wrap 0.6, roundness 0.55, emissive #ffe9d2, emissiveIntensity 0.06` | Shared look of every character / critter sprite (readable when backlit). The game and the editor register every such sprite with `registerEmissive(…, SPRITE_FILL)`, which rewrites `emissiveIntensity` at once and every frame: the 0.06 only lights unregistered sprites (the `combat_fx` / `enemy_ai` sandboxes). |
| `SPRITE_FILL` | `{ day: 0.05, night: 0.03 }` | `registerEmissive` levels of that fill. |
| `IDLE_SPEED` | `[0.5, 0.62]` | Idle "breathing" playback speed range. |

`Game.js` constants: `INTERACT_RANGE 1.6`, `FAR_ACTOR_DISTANCE 42`, `FAR_EVERY 4`,
`TALK_COOLDOWN 0.8`, `TALK_QUIET 0.4`, `WARM_FRAMES 5`, `TITLE_GLIDE 2.6` (s), `AUTO_BOUNDS_MARGINS`. `World.js`: `MAX_POINT_LIGHTS 12`,
`BIG_LEVEL_BATCHING`; `LevelLook.js` (shared with the editor's preview): `SMOKE`, `MIST`,
`SOUTH_GAP 5`, `SMALL_LEVEL 64`, `BIG_FOLIAGE_INSTANCES 4000`, `DUST_BOX` 20 × 4.5 × 16, the level's
camera framing (`cameraFraming`). The diorama post look is set
in `Game._tunePost()` (DOF focus range 6, max blur 13, tilt-shift 0.42; bloom 0.5 / threshold 1.05;
grade saturation 1.3, vignette 0.55, teal shadows `[−0.04, 0.05, 0.15]`); `?look=cinematic` adds
`CINEMATIC_LOOK` from `CinematicLook.js` on top ([§3.12](#312-the-cinematic-look)); a sky level
shows `SKY_POST`'s tone curve and, on the diorama look, its grade over it (`Climate.js`,
[§3.15](#315-the-sky-city-the-sky-look-and-camera-vistas)).

### 11.2 `ResolutionGovernor`

1. **Pixel budget**: whenever the canvas size changes, `engine.maxPixelRatio =
   min(1.25, √(2.1 MP / (width × height)))` — a 2560 × 1440 window renders at ≈ 1930 × 1086.
2. **Dynamic resolution** (needs `EXT_disjoint_timer_query`; `postfx.enableTimings(true)`): every
   0.5 s of real time (`engine.time.realDelta`: a story's slow motion or a frozen game clock does not
   stretch the window) it reads the window's GPU time — each PostFX stage's minimum over the window,
   summed (`postfx.takeTimingsWindow()`; `gpuMs`) — and the window's mean frame interval
   (`frameMs`); decisions use the median of the last 5 windows (`medianMs`). Median above 13.5 ms
   **and** the frames late (`frameMs` above `lateMs`, 1.1 × 1/60 s ≈ 18.3 ms) **with the GPU busy
   across them** (the median at least `busyShare`, 0.85, of `frameMs`) for 4 windows (2 s) →
   `renderScale − 0.1` (not below 0.7); for 20 windows (10 s) a median below 8.5 ms or, projected to
   the next step's pixels (× ((s + 0.1) / s)²), below 13.5 ms → `+ 0.1`; 3 s cooldown after a step
   (2 s at start), the samples cleared. Under the 60 fps cap the driver lowers a quiet GPU's clock
   until it is about half busy (its settled window minima 50–62 % of 16.67 ms), so a long timer
   reading with the frames on time is no overload: on a quiet GPU every level stays at 1
   (KNOWN_ISSUES REN-14); nor are late frames the GPU is not busy across — the CPU's work outside the
   GPU's queries, a 30 Hz display or frame cap (REN-18) —, where the same downclock can lift the
   reading over 13.5 ms. After an overload the downclock holds a lower scale over 8.5 ms; the
   projection climbs out of it while a lower scale reads under 13.5 / ((s + 0.1) / s)² — 10.34 ms
   at 0.7, 10.67 at 0.8, 10.93 at 0.9 —, never into an overload (REN-16). A step down needs a median
   of at least 0.85 × 18.3 ≈ 15.6 ms and a step up a next scale projected under 13.5 ms, so the two
   do not ping-pong (only a clock that fell on a busy GPU could bring a step back: no measured climb
   stepped back, and a 30 Hz cadence no longer steps at all). It is reactive only: a GPU-bound
   54.5–60 fps stays at 1. A CPU wait inside a timed stage in every frame still reads as GPU time and
   steps it down for nothing (REN-17, an accepted limitation: see *Why* below), and a GPU-bound frame the
   display holds for a whole extra vsync keeps its scale (REN-20). Each step reallocates the render
   targets (a one-off hitch). `manual = true` (the debug panel's render scale) disables it; the pixel
   budget still applies; handing it back (`manual` or `enabled` back on) starts afresh — a new
   window, the samples cleared, 3 s before the first step. The governor belongs to the persistent
   half, so a campaign travel keeps its scale, counts and samples: on arrival the median still holds
   up to 5 samples from before the travel (measured on The Ferryman's Lantern under +20 ms: 0.8 held
   across two legs, back at 1 in 22.8 s once the load went). That is harmless as measured: a
   travel's frames can only lower a window's minimum, and from its third window on the new level the
   median lies within that level's own readings.

**Why it reads and steps this way** (2026-10-30, the governor's fix, KNOWN_ISSUES REN-14, REN-16,
REN-18; the measurements in [PERFORMANCE.md §3.9](PERFORMANCE.md#39-resolutiongovernor)). The
pixel budget, the median of 5, the steps of 0.1, the cooldown, the floor and the up-step's 20
windows are the first governor's; its reading, its down-step and the up-step's bar changed:

- **The reading.** The first governor summed the stages' EMAs of PostFX's `TIME_ELAPSED` queries, a
  mean of their spans. Under the 60 fps cap the GTX 1060 lowers its clock until the GPU is about
  half busy, the scene stage's query also spans the CPU's submission of its draw calls while the
  GPU waits for them, and other clients' work lands in some queries: at 1600 × 900 the EMA sum read
  14–18 ms whatever the view cost (the frame ≈ 5.2 ms at the full clock), so 20 of 22 standard views
  of Aurelis, and Emberfall, sat at 0.7–0.9 on a quiet GPU and never climbed back (from 0.7 the
  reading stayed at 9.7 ms, over `fastMs`). At 0.7 the sky city's thin gold lost a fifth to two
  fifths of its contrast and most of its glints, and shimmered +34–37 % instead of +5 %. A stage's
  window minimum is its own cost at the window's clock: a frame whose query spans another client's
  work or an occasional wait for the CPU reads long, the window's cheapest does not; a stage no
  longer drawn (the streaks, a scene stage after a travel) drops out instead of holding its last EMA
  in the sum. `takeTimingsWindow()` is additive in PostFX (`GpuTimer.window` keeps each label's
  minimum beside `results` and `min`; `enableTimings` clears it); `timings`, `timingsMin` and the
  frame path are untouched. `gpuMs` and `medianMs` keep their names and meaning (the governor's
  GPU-time estimate), now window minima — below the old EMA sums by how much of the EMA's spans was
  not the stage's own cost: on the same frames 7 % on Aurelis (4 % with a +6 ms load), 45 % on
  Emberfall and 44 % on Cinderwatch Pass at 1080p, nothing under a GPU overload (+12 ms); `frameMs`
  is new.
- **Rejected answers.** The window minimum alone (the reading still follows the downclock: at 1080p
  with a budget it can pass 13.5 ms while the frames keep 60 fps); the late-frame gate alone (it keeps
  the inflated EMA and its stale labels, and never climbs back after an overload); raised
  thresholds, an exemption for the sky level or a clock held up by extra renders (the trap only
  moves, every other level stays in it, or the GPU's work and power double).
- **The down-step's gates.** The late-frame gate keeps a downclocked GPU whose frames keep 60 fps at
  scale 1. With it alone, late frames a lower resolution cannot shorten still stepped: 25 ms of CPU
  work a frame outside the GPU's queries let the driver drop the idle card from 1.6 to ≈ 1.0 GHz
  until its reading crossed 13.5 ms (Emberfall at 1080p stepped to 0.9 and stayed there, the GPU
  busy 0.54 of the 27 ms frames), and at a 30 Hz cadence every window was late while the downclock
  lifted the reading (Aurelis and Emberfall stepped to 0.7–0.9 or wandered 1 → 0.9 → 1; the GPU busy
  0.43 of the interval) — hence the busy share. `busyShare` 0.85 sits at the low end of the
  0.85–0.9 the verification proposed, between the measured shares: a GPU overload's late slow
  windows read 0.89–1.3 of their interval (the median of 5 over the last window's mean, so above 1
  just after a step; their median 0.97), 99 % of the 1,446 measured at least 0.89, the late frames a
  lower resolution cannot help at most 0.56; real content's margin is thinner (with the pixel budget
  lifted at 3840 × 2160 and no test pass, Emberfall at 21.2 ms read 0.83–1.07, Aurelis at 18.8 ms
  0.82 and 0.93–0.99). One window under the share restarts the count of 4, so the
  bar sits low. Its margin also depends on the driver's clock policy: a driver that kept an idle GPU
  85 % busy or more at its lowest clock (some laptop or integrated-GPU governors) would let a 30 Hz
  cadence and the CPU's work outside the GPU's queries count again (REN-18, REN-17's outside case).
  `lateMs` stays at 1.1 × until a quiet run shows the unloaded harness at ≤ 17 ms a frame in every
  batch: its unloaded tours measured 17.3–17.7 ms in three batches (the headless compositor's
  ≈ 57 fps) and exactly 16.67 ms in two, one of each on the final code, so 1.05 × would open the
  gate on unloaded frames in some batches.
- **The up-step's projection.** Kept at first as the first governor had it (only under `fastMs`),
  the up-step met the same downclock: once an overload was gone the driver kept the quiet GPU about
  half busy, where a lower scale reads 8.4–10.77 ms (every measured back phase), and the climb
  stalled for the rest of a 50 s window in 19 of 26 measured back phases at 1920 × 1080 and 1 of 16
  at 1600 × 900 (REN-16). The projection asks only that the next step would not cross the
  down-step's own bar, so it climbs out of the downclock (its medians came within 0.16 ms of the
  0.9 bar in the measured climbs) and never into an overload; a driver that kept the quiet GPU
  ≈ 64 % busy (≈ 10.7 ms at every scale) would hold the climb at 0.7 (not seen). At the defaults
  the projection decides (a median under 8.5 ms projects to at most 11.1).
- **Real time and a fresh start.** The windows run on `engine.time.realDelta`, not the game's
  clamped and slowed `dt`. Handing the scale back starts afresh because the governor had kept the
  window and the counts from before the pause and could step half a second after.
- **Accepted limitations.** A wait for the CPU in every frame inside a timed stage's query (a stage
  bound by its draw submission) reads as GPU time, busy share and all, so it still steps the scale
  to the floor for nothing (REN-17). The governor before the fix (`01b6cd1`) stepped on it too: its
  down-step had no late or busy test, and the wait lifts the scene stage's EMA over `slowMs`. A
  CPU-aware gate would end it — time the render on the CPU and refuse a step down while that time
  reaches ≈ 80 % of the window's reading (the render's CPU time measured 2.3–2.4 ms under a +20 ms
  GPU overload, 27 ms with the stall inside) —; it is not built. A GPU-bound frame the display holds
  for a whole extra vsync reads under the share and keeps its scale (REN-20, seen once: 23 ms of GPU
  in 33.3 ms frames, 0.69); a load paid on only some frames hides under the minimum (REN-19).
- **Contention and images.** Another client's GPU work makes the frames late without lifting a
  minimum, and leaves our GPU's share low, so contention alone no longer steps it down (a measured
  pair of harness runs sharing the card left one at scale 1, its frames late in 113 of 114 windows,
  its reading 5.2 ms), where the old EMA did. Look A/Bs still pin it (KNOWN_ISSUES TOOL-30): a
  probe's own load moves it. Images taken with the governor on changed once with the fix (the
  fingerprints, the i18n tours); other levels compared with it pinned off are unchanged.
- **The price**, accepted with the fix: on a quiet GPU every level renders at scale 1 where the old
  rule held 0.7–0.9 — ≈ +2.3 ms of GPU a frame at the full clock at 1600 × 900 on Aurelis against
  the old 0.7 (≈ +3.7–4 ms downclocked; the frames stay far under 16.7 ms), ≈ +60–70 MB of
  steady-state post targets, a warmer GPU (the old 0.7 was a de-facto power saver;
  [PERFORMANCE.md §5](PERFORMANCE.md#5-known-limits)).

### 11.3 `DebugControls.js`

See [§3.8](#38-debug-panel-and-automation-hooks). Controllers that also change from gameplay use
`.listen()`; the panel calls `syncListening()` so hidden panels cost nothing.

### 11.4 `AtmosphereFog.js` — fog that starts in front of the player

`installFogStart()` replaces three's global `fog_vertex` chunk with
`vFogDepth = max(0, -mvPosition.z - uFogStart.x)` (and declares `uniform vec2 uFogStart` in
`fog_pars_vertex`), so FogExp2 starts `uFogStart.x` units from the camera. The band around the
player stays crisp and saturated; everything beyond melts into the horizon colour. It affects every
material that uses the standard chunks (including particles). The patch is global and installed
once per page (tagged; later calls only set the value), and must run before the first material
compiles. The editor does not install it.

The start itself is the shared uniform `globalUniforms.uFogStart`
([render.md §2](modules/render.md#2-globaluniforms)): `setFogStart(start)` writes it, and
`Game._applyLevel` calls it with `camera.distance − 7` (23 for the default framing) — in the
constructor and on every `swapLevel`, so each level of a campaign fogs from its own camera
distance (the cellar of the demo campaign, distance 20, from 13). A change takes effect in the
next frame and compiles nothing: three's built-in materials reach the uniform through
`THREE.ShaderLib` (and `THREE.UniformsLib.fog`), the engine's fogged `ShaderMaterial`s reference
it themselves. `installFogStart(start)` with an argument (the combat FX sandbox) also sets it.

---

## 12. Invariants and gotchas

- **At most 12 lamp lights + the 4 combat VFX lights, all created before the first frame**
  (`min(12, descriptors)` + `VFX_LIGHT_COUNT`; effects take a VFX light, never a lamp).
  Never add / remove lights or toggle `visible` at runtime; use intensities or the `LightPool`.
- **New materials must be warmed at load.** Anything that first appears mid-game (a new particle
  preset, a burst, a weather effect) must be compiled during `init` against
  `postfx.sceneTarget`, or it hitches. Follow the pattern of the far-below bursts.
- **Small levels must not change.** Code paths for big levels are gated on `world.batching`;
  Emberfall, Brightwater Crossing and the sample hamlet must keep identical draw calls, triangles
  and light lists. Fingerprint them before and after
  ([TASK_PLAYBOOKS.md §16](../ai/TASK_PLAYBOOKS.md#16-regression-check-before-you-finish)).
- **Determinism.** Placement and looks use seeded `RNG` / `hashString` / `fbm2`. Only transient
  effects use `Math.random()` (dialog blip pitch, waterfall spray jitter).
- **Hand-edited levels are sanitised, never trusted.** Numbers are clamped (lights, particle
  areas, critter counts), bad objects are skipped with a console warning, an unstandable spawn is
  moved. Keep that robustness when adding fields.
- **Conversation scripts are code.** A new `script` id needs an entry in `CONVERSATIONS` *and* in
  `ObjectCatalog.NPC_SCRIPTS` (the editor's dropdown); its lines are code keys
  (`loc('dlg.<conversation>.<name>', 'English')`, both literal — the checker extracts them).
- **Text is translated at display, by key.** Prose shown from data goes through `loc(key, english)`
  with the key the object shown holds, read with `ContentKeys.js`' readers (`textKeyOf`,
  `pageKeyOf`, `dialogueKeyOf`, `choiceKeyOf`, a node's `tk`); names through `term(name)`; defaults
  for blank data through `t('game.default.*')`. The data, interactables (`label`, `InteractText`)
  and saves keep the English. The game never makes or changes a key (`TextKeys.js` stays out of
  its chunks). A new display site reads the key the extractor lists
  ([TASK_PLAYBOOKS.md §27](../ai/TASK_PLAYBOOKS.md#27-add-a-display-site-or-a-translatable-field)).
- **`Weather` owns the multipliers.** Do not write `lighting.settings.*Mul`, grade temperature /
  saturation or particle-area intensities elsewhere — edit `weather.tuning` instead (a level's own
  bases are Weather's too: `levelFog`, a sky level's `levelGrade` and `levelExposure`). A change to
  the weather look itself belongs in `WeatherLook.js`, so the editor preview follows.

---

## 13. Extension points

| Task | Where | Notes |
| --- | --- | --- |
| A new hand-written conversation | `CONVERSATIONS` in `dialogue.js` + `NPC_SCRIPTS` in `ObjectCatalog.js` | Put the non-committal answer first; every line `loc('dlg.<name>.<line>', 'English')`, then translate it ([TASK_PLAYBOOKS.md §26](../ai/TASK_PLAYBOOKS.md#26-translate-or-fix-content-text-with-the-worklist)). |
| A new built-in NPC action | `levelConversation` + `NPC_ACTIONS` (catalog) | Document it in [LEVEL_FORMAT.md](../specs/LEVEL_FORMAT.md) and the contract (additively). |
| A new NPC behaviour | `Npc.update` switch + `NPC_BEHAVIOURS` | The editor preview shows NPCs idle only. A set-piece behaviour (it needs the festival sheet's poses) also goes into `SETPIECE_BEHAVIOURS`: Starfall's coverage skips it, the dragon campaign's generator must place it ([TASK_PLAYBOOKS.md §7](../ai/TASK_PLAYBOOKS.md#7-add-an-npc-action-or-behaviour)). |
| A new climate | `climateOf` (LevelLook.js), `showClimateSky` / `climateDust` (Climate.js), the arid branches of `Scenery.js` / `GroundDetail.js` | Keyframes only: no light or program may change between climates ([ARID_LOOK.md](../design/ARID_LOOK.md)). |
| Tune the sky city's air | `SKY_KEYFRAMES` / `SKY_DUST` in `src/game/sky/SkyLook.js`, and its post look `SKY_POST` (the tone curve, the grade, the grade bases and the day exposure by the view) and `SKY_DOME` (the dome's horizon exponent and cloud band); the cloud colours and haze per level in `environment.sky` | Data only (`Climate.js` imports it statically: keep it import-free). The keyframes' `exp` are tuned for the Neutral curve: retune them with it. The cloud sea's shading is the sky kit's ([world.md §4.7](modules/world.md#47-the-sky-kit-the-sky-city)). |
| A new critter kind | `KINDS` in `Critters.js`, `CRITTER_KINDS`, a creature sheet | List it in both: `critterStartPoints` (shared by the game and the editor) reads `CRITTER_KINDS`. |
| A new weather | `WEATHER_PARAMS` + `WEATHERS` in `WeatherLook.js` (a precipitation config in `precipitationEmitter`), the toast label in `Game.cycleWeather`, the hand-written Weather lists of the editor's inspector (`ui/Inspector.js`) and Level settings (`ui/dialogs.js`) | Create its emitters in the `Weather` constructor and warm them in `Game.init`. The editor preview applies the look through `WeatherLook.js` by itself, but a new precipitation emitter must also be created and warmed in `Viewport3D._setAtmosphere` / `_warmWeatherFx`. |
| A new `environment` option | read it in `Game` / `World`, normalise it in `LevelFormat` | Make the editor preview honour it too ([EDITOR.md §10](EDITOR.md#10-how-the-editor-stays-in-sync-with-the-game)). |

Step-by-step recipes: [ai/TASK_PLAYBOOKS.md](../ai/TASK_PLAYBOOKS.md).

---

## 14. Known limits (from the review history)

- The first user gesture creates the `AudioContext`: one 90–126 ms frame when the title is
  dismissed (or on the first key with `?autostart=1`).
- The first time the debug panel opens costs one ~108 ms frame (lil-gui first layout).
- A teleport to a far, never-seen area of Starfall Vale can cost one ~53 ms frame (geometry and
  texture first use; no shader compiles).
- Each dynamic-resolution step reallocates the post targets.
- In lantern-lit places the night can read brighter than dusk.
- Houses can hide stretches of road from the north-looking camera; the x-ray silhouette keeps the
  player readable there.

More in [ai/KNOWN_ISSUES.md](../ai/KNOWN_ISSUES.md); measurements in [PERFORMANCE.md](PERFORMANCE.md).

---

## 15. Combat (combat levels only)

Binding contract: [contracts/COMBAT.md](../contracts/COMBAT.md) (rules, timings, interfaces,
automation). A level is a combat level when `levelHasCombat(level)`: `environment.combat === true`,
or the key is not `false` and the level has an `enemy` object (Cinderwatch Pass, *Vanquish the
Evil Dragon*'s Sunhallow and the Wyrmspine, the combat fixtures, editor play-tests with enemies). Every other level creates **nothing** combat-related:
`game.combat === null`, no combat sheet, program, binding, DOM or legend row — and the combat
modules are not even loaded (`Game.init` imports `CombatSystem.js` dynamically). Party companions
fight beside the player through `CombatSystem.addAlly` and `src/game/party/MemberCombat.js`
([contracts/COMBAT.md §28](../contracts/COMBAT.md#28-party-allies), [specs/PARTY.md §5](../specs/PARTY.md#5-companions-in-combat-party-combat)):
each enemy's update reads its target's view as `ctx.player` — the player's unless a companion drew it.

| File ([`src/game/combat/`](../../src/game/combat/)) | Role |
| --- | --- |
| `CombatSystem.js` | orchestration: `load()` (sheets, FX atlas, `FxQuads`, `GroundMarkers`, every enemy and the boss adds, the walk grid and the zones, `UI.useCombatUI` + `ui.enableCombat()`, the combat bindings — the engine's combat modules are imported from their own files, never through the barrel), the combat clock and sub-steps, the `CombatContext` of the enemies, hit resolution and damage, kills / XP / loot, boss signals and victory, separation, dormancy, engagement, the look, HUD values, labels, minimap dots, death and respawn, the shop (`buy`, `priceOf`, `shopOffers`), `state()`, `stats()` |
| `Nav.js` | the enemies' walk grid (0.5 u cells with their ground height; open = walkable, not open water, clear of static colliders and the map edge, outside the boss arenas) and a bounded, allocation-free A* string-pulled into waypoints; ≤ 2 searches per combat sub-step (`beginStep` / `spend`); `warm()` at load. `build(blocked)` remembers `blocked`; `buildRect(minX, maxX, minZ, maxZ)` recomputes only the cells a change of colliders or walk surfaces inside that world rect can reach (2 cells beyond it grown by 0.2 u) — cell for cell what a full `build` gives; `CombatSystem.rebuildNav(rect)` uses it after a story presence change (KNOWN_ISSUES STORY-04). The open cells are labelled by connected part on the first search after a build: a goal in another part fails at once, without a search (STORY-14; `stats.apart`, `stats.parts`, `connected(ax, az, bx, bz)`); `buildSteps(blocked, rowsPerStep)` is `build` as a step generator (the story's own grid, built ahead in idle time, `new Nav(tm, { defer: true })`) |
| `PlayerCombat.js` | the player kit: stats and levels, HP / MP / SP, the 3-hit combo (magnet, lunges, cancel windows), roll / backstep with i-frames and the perfect dodge, Whirl Slash / Ember Bolt / Radiant Nova, the Healing Draught, hitstun / knockdown, death. Two kits by the game's `playerKit` (a campaign's `player.kit`): the traveler's, and the swordmaster's — Tempest Edge, Dragonfang Wave, Skyfall Judgement on the same keys, its own MP regeneration, wind-blade trails and `HeroFx` ([DRAGON_CAMPAIGN.md §6.8](../contracts/DRAGON_CAMPAIGN.md#68-heroes-party-player)) |
| `CombatInput.js`, `bindings.js` | the 10 f input buffer (keyboard, mouse buttons, virtual presses), resume / respawn guards, lock tap / hold; the combat bindings and the combat legend (`COMBAT_CONTROLS`) |
| `Targeting.js` | aim direction, soft target (auto-aim, melee magnet), lock-on inside the frustum, the lock and boss-framing camera focus |
| `Hitboxes.js`, `Projectiles.js` | hit shapes and the "one hit per tag" registry; the projectile pool (the height model: vy aiming, terrain and collider blocking, body bands, arcs) |
| `Pickups.js`, `Loot.js` | seeded loot rolls, coins / hearts / mana / draughts / upgrades with arcs, magnet and landing on standable ground |
| `Waystones.js`, `BossArena.js` | checkpoints (attune, rest), chests (discovery, open); the boss arena (ember wall, barrier, player clamp) |
| `CombatFx.js`, `Feel.js`, `CombatMusic.js` | named effects on `FxQuads`; hit-stop / shake / flash tables and the combat look; battle / boss music |
| `rules.js`, `hooks.js` | every player number and the shop's wares (`SHOP_WARES`); `window.__game.combat` ([specs/AUTOMATION_API.md §3.4](../specs/AUTOMATION_API.md#34-window__gamecombat-combat-levels-only)) |
| `Enemy.js`, `defs.js` (+ `defs/*`), `ai/*` | the enemy actor (the shared state machine of COMBAT.md §7.4, telegraph / hazard helpers; status effects — chill, freeze, stun —, taunt targets, the swarm and besiege flags), its stats and the fifteen brains, one file per kind; the brain interface (`init`, `idle`, `engage`, `attack`, `stun`, `cancel`, `onHit`, `die`, `glow`, `update` for the boss) is the table at the top of [`ai/index.js`](../../src/game/combat/ai/index.js), plus `dead` — a brain's own death throes (`Brain` in `types.d.ts`, COMBAT.md §29 V8). *Vanquish the Evil Dragon*'s seven kinds keep their stats in a file per package spread into `ENEMY_DEFS` — `defs/brutes.js` (drakeborn, ashhound, wyrmcaller), `defs/swarm.js` (kobold, whelp, emberimp), `defs/dragon.js` (Vorthrax) — their brains in `ai/<kind>.js` and their sheets in `src/engine/pixel/monsters/<kind>.js`. Brains see only the `CombatContext` (plus pure helpers such as `aimVy`) and never import `Enemy.js`. Chasing and returning use the walk grid (`ctx.nav`, below); the old fade-and-snap home stays only as a last resort. |
| `SkyDragon.js` | the `skyDragon` set piece (at most 2 a level, `MAX_SKY_DRAGONS`): a dragon's shadow draped on the terrain flying loops over its rect, hurling fireballs — telegraphed and armed at the party in a fight (`strike`), a harmless spectacle in view outside one and in a scene —, escaping over the camera's look point when the story takes it away, or diving to the boss's landing point; it cannot be attacked. Made, warmed and updated by `CombatSystem` (`skyDragons`; also in the ambient step), its own seeded RNG; `DragonShadow` also flies with Vorthrax ([DRAGON_CAMPAIGN.md §6.5](../contracts/DRAGON_CAMPAIGN.md#65-the-sky-dragon-dragon)) |
| `SwordmasterFx.js`, `glowSpots.js` | *(2026-10-21)* the swordmaster kit's look (`SwordStage`, `sys.sword`; its director on `PlayerCombat#look`) — a lazy chunk of its own, imported only where the player's kit is the swordmaster's ([COMBAT.md §29.3](../contracts/COMBAT.md#293-the-swordmaster-kit)); `glowSpots(sheet)`, the glow-texel locator every hero look uses to find its caster's glowing staff head, blade or crest (its own small shared chunk) |
| `packs/index.js`, `packs/api.js`, `packs/editorApi.js`, `packs/evermere/*` | *(2026-10-22)* the lazy enemy packs ([COMBAT.md §30](../contracts/COMBAT.md#30-the-bells-of-evermere)): `ENEMY_PACKS` (owner → loader), `registerEnemyPack`, `packsFor(level)` (the owners of a level's enemy kinds, `Owners.js`), `loadEnemyPacks` (once a page), `packSystems`, `packMarkerStyles`; the pack API a pack's `register(api)` gets (`COMBAT_PACK_API`: `registerEnemyDefs`, `registerBrain`, `registerMonsterKind`, `registerFxModule`, `registerPresets`, `monsterKind`, `monsterKit`, `brain`; the editor's `EDITOR_PACK_API` keeps the defs and sheets only) plus `registerSystem` and `registerMarkerStyles`; *The Bells of Evermere*'s pack — `core.js` (the ice gate, the `frost` / `crack` styles, the release's words, `sys.ev`), each package's defs, brains, painters, FX frames and presets, `gulletIce.js` and `HushToll.js` (level systems) |
| `kits/bellwarden.js`, `BellwardenFx.js` | *(2026-10-22)* the bellwarden kit (Linnet's hammer combo, Peal, Toll, Carillon; `sys.kitModule`, called by `PlayerCombat` at its seams: `pc.bell`, `comboSteps` / `comboMeta`) and its look (`BellStage`, `sys.bell`; the 3D `SpectralBells`, the gold cut-out rings, her eight generation-3 FX frames registered before the atlas), each a lazy chunk imported only where `Game.playerKit` is `'bellwarden'` |

**The combat clock.** `update(dt, active, ambient)` runs `n = ceil(dt·60 − ε)` sub-steps of `dt / n`; in each:
the input buffer, `PlayerCombat.step`, every non-dormant enemy's `update(h · enemyScale, ctx)`,
projectiles, then hits in a fixed order (player hitboxes vs enemies, player projectiles, enemy
hitboxes vs the player, enemy projectiles). A **hit-stop** freezes whole sub-steps (the victim's quad
jitters ±1/16 u); slow motion scales the player's / the enemies' time (perfect dodge, death, the
boss's death). `engine.time.timeScale` is never touched, so camera shake, particles, water, the
clock and the UI keep running. `active` is false on the title, in dialogs, with the map open and in
photo mode: nothing advances — except the **ambient step** below. The first active frame drops
that frame's action edges and ignores still-held keys until released (the resume guard); a respawn
ignores edges for 0.25 s.

**The set pieces** ([COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon), V1–V25;
[DRAGON_CAMPAIGN.md §6.4](../contracts/DRAGON_CAMPAIGN.md#64-combat-core-core)). A **set-piece
level** (`CombatSystem.setpiece`, decided at `load`: a `skyDragon`, an enemy group of a set-piece
kind — `ENEMY_INFO[k].setpiece` —, a `besiege` or a `swarm` group) runs the **ambient step** on the
frames `Game.update` passes `ambient` (combat inactive only because a story run holds the player):
idle foes go on with their idle — besiegers hack at their houses —, a boss plays its intro, the
dying fade, shots fly, effects and the sky dragons go on, and nothing lands — no hit, splash,
`strike` or aggro (V2, V17); the combat clock, the enemy clock, the wards, the player's kit, the
companions' fights, pickups and timers stand. Foes within 32 u of the camera's look-at point wake
from dormancy for it, so a shot of a besieged house far from the party shows its besiegers at work.
On every other level (Cinderwatch Pass, whose companions join through talk scripts) a story run
freezes combat as any inactive frame does. Beside it: swarm groups that wake as they appear
(no leash, no zone, no give-up; V4), bosses by their def with an intro on appearing (Vorthrax's
descent; V3, V25), status effects from the player side's hits (chill, freeze, stun; V5, V20),
`taunt` and `ward` (V7), `respawn: false` (V11, V18), `strike` and the core's markers for the sky
dragon (V16, V23), the swordmaster kit, and the cinematic look's streaks eased in a fight (V21).
Nothing of it changes a level without set-piece content: the fixed-step bot keeps its digest.

**The heroes' looks** ([COMBAT.md §28 A13–A16](../contracts/COMBAT.md#28-party-allies), §29.3;
[design/COMBAT_VFX.md](../design/COMBAT_VFX.md)). The look of each hero of *Vanquish the Evil
Dragon* is a package of its own that `CombatSystem.load` imports (`import()`, in parallel, before
`PlayerCombat` and any companion) only where that hero can fight: the ice mage's
(`src/game/party/IceSpellFx.js`), the cleric's (`HolySpellFx.js`) and the greatshield's
(`EarthSpellFx.js`) where `classMayFight(cls, level, story, records)`
([`mayFight.js`](../../src/game/party/mayFight.js)) holds — a party record of the class, a
villager carrying its weapon, a story line joining someone as it —, the swordmaster's
(`SwordmasterFx.js`) where `Game.playerKit` is `'swordmaster'`. Each makes a stage — `combat.ice`,
`holy`, `earth`, `sword`, listed in `combat.looks` (`LookStage`) — that owns the look's 3D pieces
and the FX batch's halo, is warmed with the combat, updated once a frame after the companions'
visuals (hushed while the combat does not run, settled out in a story scene on a set-piece level),
gives its VFX lights back on a death or a rest and goes with the combat at a travel; each member of
the class gets a director from it, the player's kit `pc.look`. The moves themselves are the
companions' and the kit's: a look only draws (its own RNG), so every digest stays. On Cinderwatch
Pass and Emberfall none is made or fetched.

***The Bells of Evermere*** ([COMBAT.md §30](../contracts/COMBAT.md#30-the-bells-of-evermere),
[EVERMERE_CAMPAIGN.md §6.4–§6.7](../contracts/EVERMERE_CAMPAIGN.md#64-combat-core); 2026-10-22).
`CombatSystem.load` first loads the enemy packs the level's kinds need (`packsFor` →
`loadEnemyPacks(owners, COMBAT_PACK_API)`), so their defs, brains, sheet painters, FX frames,
presets and marker styles are registered before it builds the presets, the sheets, the FX atlas
and the enemies; Cinderwatch Pass and Vanquish download none of it. It then imports, in parallel
with the heroes' looks, the bellwarden's kit and look where the player's kit is hers, and after the
enemies makes the packs' level systems (`registerSystem(name, make)`: `make(sys)` → a system or
null; `update(h, ctx)` every sub-step, `frame(dt, active, ambient)` every frame, `warmup`,
`endWarmup`, `reset`, `dispose`) — Old Gullet's ice (`gulletIce`: holes, cracks, glints, the
shadow under the ice on the FX quads) and the Hush Bell's toll (`hushToll`: three beats, a dark ring
rolling out from the bell, one `ctx.pulse` outside the warmth zones; harmless before the fight,
silent in phase 1, every 15 s in phase 2 with the lit brazier nearest the player put out, rung by
the King himself in phase 3 with every brazier out). The core's additions are default-off (the bot
digest, `party.combat` and `party.vq.fight` digests unchanged): `def.arena` (the gate's wall,
emitter and outline; absent: the ember wall), `def.adds` as a list `[{ kind, count, level }]`,
resonance **marks** (`HitStatus.mark`, `consume`; `e.marks` capped at 3, decaying 6 s after the
last; `ctx.consumeMarks(e)`), a **submerged** state (`ctx.submerge` / `ctx.surface`: untargetable,
out of every hit loop and the lock-on, guarded, faded), a hazard **pulse** with safe zones
(`ctx.pulse({ at, radius, power, knock, safe, look })`: harmful only while engaged in an active
frame, never in a scene, god mode or a dodge), `ctx.bells`, `ctx.warmthZones()` (the warm braziers
present plus `sys.addWarmth(zone)` — the bellwarden's Toll bell is warmth), `ctx.setFlag`, a
**release** instead of a death (`def.release` or `ctx.release(e)`: counted as a kill everywhere —
XP, loot, `kill`, the group's `cleared`, the boss's defeat, music, the saved defeated groups — while
the brain's `dead()` holds the body) and `def.victory` (`title`, `line` — null: no banner —,
`drop`, `results`). Decision D4 (review): a boss whose arena close is pending (its intro fired with
the player outside) counts toward `engaged` only within `ENGAGE.range` of the player — before, such
an intro kept combat engaged forever; on Vanquish, while Vorthrax's arena waits, the sky dragon's
volleys now harm the party only within 16 u of him.

**Feel.** Hits land with hit-stop (4 f, A3 7 f, skills 3 f, +2 crit, +4 kill, ≤ 10 f), camera shake,
the enemy's white flash, knockback (by mass), a hit star or crit star, streak sparks, a damage
number and a panned hit / crit sound; the player's hurt adds a red flash, a vignette pulse and
knockback / knockdown. Grade and DOF offsets (`applyLook`, after `weather.update`) tighten the
DOF while engaged, redden the vignette on hurts and desaturate at low HP, on a perfect dodge and on
death. A perfect dodge also keeps the player invulnerable while the enemy slow motion lasts.

**Death and respawn** (the `restUntilMorning` pattern): HP 0 → the `down` pose, slow motion, the
music fades, enemies go home; 1.2 s later `busy`, the death screen ("Press any key to rise at …"),
fade out, `resetEncounter()` (living enemies home, the boss reset, pickups cleared, gold −10 %,
HP / MP / SP full, draughts ≥ 2), a teleport to the checkpoint's stand point, 2 s i-frames, fade in.

**Paths and zones** (since 2026-09-28, KNOWN_ISSUES COMBAT-06 / -18 / -19). A chaser walks straight
at the player while the way is clear on the same level (as before) and otherwise follows a path on
the walk grid — up stairs, onto ledges, around rocks — renewed when the player moves on or the walk
sticks; melee kinds wind up only with the player within melee height and a clear straight way
(`Enemy.canMelee`), so none swings at a ledge edge from below. A player with no path within reach
(`Enemy.unreachable`) makes the enemy give up at once (home, calm 6 s). The walk home follows a path
too; the 18 f fade-and-snap stays only when there is no path home or the walk is blocked for good.
Each group's **zone** is the first `region` containing its centre (the location plate's rule),
grown to hold its home disc: a noticing enemy wakes others only in its zone, a player outside the
zone + 3 u is not seen, and the leash breaks when the enemy leaves that margin or 1 s after the
player did — a fight in one zone no longer pulls in the next zone's pack. Levels without regions
have no zone rules.

**Shop** (the gold sink). An NPC with the `shopkeeper` script (Bram at the camp, Odo at the Quarry
Waystone) sells the Healing Draught (25 gold, up to the carry cap) and three one-time wares
(`SHOP_WARES` in `rules.js`: Whetstone ATK +2 for 120, Ironbark Tonic max HP +15 for 90, Warding
Charm DEF +3 for 150) through a dialogue menu (§8); `combat.buy(item)` applies an upgrade at once
(`PlayerCombat.upgrade(kind, amount)`), bought wares stay bought through death and rest, and the
shop is shut while enemies are engaged. `state().combat.shop.purchased` lists them; the event is
`purchase`.

**Names on screen** ([I18N.md §4.8](../specs/I18N.md)). The data keeps the English (identities: `buy`,
`priceOf`, `state()`); the display translates. An enemy's name (`displayName(e)`, cached per enemy:
an elite's bar, the boss bar and banner): a named group's `name` as a term, else the kind's name
(`combat.enemy.<kind>`, a UI string; a group named as its kind reads as the kind's name where the
tables have no term for it). The wares: `shopOffers()` adds `label` / `gainLabel` (UI strings),
`wareLabel(item)` a ware's UI name or, for an NPC's own item, a term. A checkpoint (`placeName`,
Waystones.js: the toasts, the death screen): the spawn's place as a UI string, a waystone's name as a
term, an unnamed waystone (`Checkpoint.unnamed`, additive: `name` still holds 'Waystone') as
`t('game.default.waystone')`. The results card names the level as a term.

**Boss arena.** While a boss arena is closed the player is *sealed* in with its boss
(`PlayerView.sealed`): enemies outside it neither aggro (sight, a neighbour's wake-up) nor get an
attack token, and one that is engaged anyway walks home and stays calm for 6 s — the fight stays a
1-on-1 with the boss and its adds (quarry archers used to shoot into the arena). The boss keeps
the player at its hurt radius (1.2 u, not its 0.6 u move radius), and its sprite dithers to 45 %
opacity while the player stands behind it on screen (`Sprite3D.bodyOpacity`: the quad only — its
shadow and blob stay solid), so the player is never hidden inside it. Its death plays small,
dim bursts beyond it (`BossArena.deathBursts`), a warm death flash, and drops its coins and core
beyond it, so the player stays readable in the kill frames.

**Readability.** Damage numbers of enemies spawn above their HP bars and stack upward when several
land at once; a hit star on a target standing behind the player on screen moves to the target's
head top and aside; wind-ups, the elite shimmer and the boss's hit flash tint the sprite's own
shading through the Sprite3D **highlight** (`setHighlight`), so the wind-up pose stays readable on
every sheet (the golem's cracks also flare); a level-up while engaged shows a smaller card
higher up, and one granted by the boss's kill waits for the results card; skill slots cast on
click (a click never reaches the canvas as an attack). Pickups that would give nothing (a heart at
full HP, a mana mote at full MP, a draught at the carry cap) stay on the ground, even after the
magnet caught them.

**The story and the campaign** (2026-10-07, KNOWN_ISSUES CMP-03 / CMP-04). Enemy groups, chests
and waystones are `LIVE_STORY_TYPES`: a level with a story loads every one whatever its `when` /
`unless` (a campaign keeps them in the level it builds), and `StoryRunner.applyPresence` calls
`combat.applyPresence(present)` right after `World.applyStory`. An absent group's foes are hidden
and dormant (`_absent`, also in `_hidden` with the unspawned adds: excluded from AI, hits, the
minimap, the counts — `state().combat.enemies.absent` — and the hooks); one taken mid-fight drops
the lock-on, aggro, tokens, markers and projectiles, goes home at full HP, and its boss's fight
ends; an absent boss's arena closes nothing (`BossArena.present`). A group that comes back spawns at
home, its fallen stay fallen; the death reset, a rest and the `reset` hook keep absent groups
away. Chests and waystones are World story groups (prop, collider, prompt, paint, marker); combat
marks the records `absent` (no discovery, opening, attuning or rest; an opened chest that comes
back stays offering nothing; a checkpoint that goes falls back to the spawn). A campaign remembers
defeated groups per level (`defeatedGroups` / `markGroupsCleared`, above): no death, drop, XP or
`kill` event on entering, a boss stays defeated.

**Integration points in `Game`**: the constructor (`combatEnabled`; a campaign's `playerKit`), `init`
(§3.2 rows 0.94 and 0.96), the frame (§3.4 steps 3 and 7 — `ambient` in step 3), `_setupMaps` (`attachMaps`), `toggleMap` (`onMapOpen`),
`teleport` (`onTeleport`: the lock releases, the focus vectors jump), `togglePhotoMode`
(refused while engaged), `setMusic` (`musicTrack`), `_findInteractable` (`disabled`; an object in reach wins over a companion's talk, V23),
`_interact` (`onInteract`), `state()` (`combat`), `_exposeGlobal` (`combat` hooks), `dispose`
(first). The test fixture is [`sandbox/combat_fixture.js`](../../sandbox/combat_fixture.js)
(`sandbox/combat.*.json`); [`sandbox/combat_play.js`](../../sandbox/combat_play.js) (`combat.play.json`)
plays all of Cinderwatch Pass with real key events — in fixed step (`&fixedstep=1`: the engine's
`manualStep`, a virtual page clock), so a run is deterministic and comparable by its `digest`
([TESTING_AND_VERIFICATION §8.2](../development/TESTING_AND_VERIFICATION.md#82-scripted-suites)).
