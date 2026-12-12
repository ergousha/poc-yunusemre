# AI agent onboarding — start here

> **Purpose.** The first file a fresh AI coding agent (or a new human contributor) should read.
> It says what Luminati is, which documents to read for which kind of task, where everything lives,
> the invariants that are easy to break, how to verify a change, and how earlier work was organised.
> It is deliberately short on API detail and links to the canonical references instead.
>
> **Audience.** AI agents starting work on the project with no prior context; humans who want the
> fast tour.
>
> **Source of truth.** The code: [`src/`](../../src/), [`tools/`](../../tools/),
> [`sandbox/`](../../sandbox/), [`public/levels/`](../../public/levels/). Binding contracts:
> [`ARCHITECTURE.md`](../../ARCHITECTURE.md) (engine) and
> [`docs/contracts/LEVEL_EDITOR.md`](../contracts/LEVEL_EDITOR.md) (level format, editor). Where a
> document and the code disagree, **the code wins** — record the discrepancy
> ([KNOWN_ISSUES.md § Documentation](KNOWN_ISSUES.md#documentation-discrepancies)).
>
> **Related.** [TASK_PLAYBOOKS.md](TASK_PLAYBOOKS.md) (step-by-step recipes) ·
> [KNOWN_ISSUES.md](KNOWN_ISSUES.md) (limitations and gotchas) · [`CLAUDE.md`](../../CLAUDE.md)
> (the compact brief Claude Code loads automatically) · [docs index](../README.md) ·
> [glossary](../GLOSSARY.md) (terms, including the words with two meanings).

---

## 1. What Luminati is

**Luminati** is a *2.5D pixel-art* engine inspired by Square Enix's HD-2D games: pixel-art sprites standing
in a lit, shadowed, tilt-shift-blurred 3D diorama. It runs on **three.js r186**, is written in
**plain JavaScript ES modules** (type-checked through their JSDoc by `tsc` — no `.ts` files —
no framework, no test runner, no linter) and
**generates every asset procedurally at runtime** — textures, character sheets, particles, sound
effects and music. The repository contains no image or audio files (the screenshots under
`docs/assets/` are documentation only).

| Emberfall (48 × 40), golden hour | Starfall Vale (128 × 128), night | The level editor |
| --- | --- | --- |
| ![Emberfall village square at golden hour](../assets/screenshots/emberfall-golden-hour.jpg) | ![Hearthwick Square in Starfall Vale at night](../assets/screenshots/starfall-hearthwick-night.jpg) | ![Level editor: 3D preview and 2D map side by side](../assets/screenshots/editor-split-view.jpg) |
| **Cinderwatch Pass (96 × 120), combat** | **Cinderheart, the boss** | **Enemy groups in the editor** |
| ![A fight in the Bramble Ruins: goblins close in on the traveler, with damage numbers, enemy health bars and the combat HUD](../assets/screenshots/cinderwatch-ruins-fight.jpg) | ![Cinderheart in the caldera: a magma pool under the traveler, the four braziers, the ember wall across the gate and the boss bar](../assets/screenshots/cinderwatch-boss.jpg) | ![The boss group's arena and gate in the editor](../assets/screenshots/editor-combat-boss-arena.jpg) |

Three front ends share one engine. The front page, the **launcher** (`index.html`), is none of
them: a plain English list of every campaign and level with links into the game and the editor,
with no script — the Vite plugin [`tools/vite-launcher.js`](../../tools/vite-launcher.js) writes
the list from `public/`, on every request in dev, once in a build:

```mermaid
flowchart LR
  subgraph Pages
    I["index.html (no script)<br/>the launcher: campaigns, levels, editor"]
    G["game.html → src/main.js<br/>the game (src/game/)"]
    E["editor.html → src/editor/main.js<br/>the level editor (src/editor/)"]
    S["sandbox/*.html<br/>module test pages (+ level / editor test pages)"]
  end
  ENG["src/engine/ (public API: src/engine/index.js)<br/>core · audio · render · pixel · sprite · fx · lighting · world · level · ui"]
  L[("public/levels/*.json<br/>luminati-level files")]
  B[("browser localStorage<br/>luminati.level.SLOT")]
  I -- "Play / Edit links" --> G
  I --> E
  L -.->|"listed by tools/vite-launcher.js"| I
  G --> ENG
  E --> ENG
  S --> ENG
  G -- "?level=NAME → GET BASE_URL + levels/NAME.json" --> L
  G -- "?level=local:SLOT" --> B
  E -- "open: GET BASE_URL + levels/NAME.json · save / list: BASE_URL + api/levels (dev server only)" --> L
  E -- "browser slots, play-test slot __playtest__, autosave" --> B
  T["tools/make-*.mjs<br/>level generators (Node)"] --> L
```

Size: about 46 k lines of JavaScript in `src/` (engine ≈ 27 k, editor ≈ 15 k, game ≈ 4 k), plus
≈ 3 k in `tools/` and ≈ 7 k in `sandbox/`.

The shipped levels (all in [`public/levels/`](../../public/levels/)):

| File | Level | Size | Objects | Made by | Play |
| --- | --- | --- | --- | --- | --- |
| `emberfall.json` | Emberfall — Riverside Village (default level) | 48 × 40 | 136 (8 villagers) | converted once from the old hand-written map; now edited as JSON / in the editor | `game.html` |
| `starfall-vale.json` | Starfall Vale — Where the Stars Come Home | 128 × 128 | 875 (29 villagers, 95 light descriptors) | **generated** by [`tools/make-starfall-vale.mjs`](../../tools/make-starfall-vale.mjs) | `game.html?level=starfall-vale` |
| `brightwater-crossing.json` | Brightwater Crossing — A Riverside Hamlet | 36 × 28 | 68 (4 villagers) | built by hand in the editor UI | `game.html?level=brightwater-crossing` |
| `sample-hamlet.json` | Willowmere — A Hamlet by the Pond | 28 × 22 | 38 (3 villagers) | **generated** by [`tools/make-sample-hamlet.mjs`](../../tools/make-sample-hamlet.mjs) | `game.html?level=sample-hamlet` |
| `gildhaven.json` | Gildhaven — Market Day on the River Gild (a walled river town) | 128 × 128 | 518 (68 villagers, 53 houses, 86 light descriptors) | **generated** by [`tools/make-gildhaven.mjs`](../../tools/make-gildhaven.mjs) | `game.html?level=gildhaven` |
| `cinderwatch-pass.json` | Cinderwatch Pass — Where the Old Fires Wake (the **combat** level) | 96 × 120 | 283 (7 villagers, 24 enemy groups = 58 enemies, 6 chests, 3 waystones, 4 story events) | **generated** by [`tools/make-cinderwatch-pass.mjs`](../../tools/make-cinderwatch-pass.mjs) | `game.html?level=cinderwatch-pass` |
| `aurelis.json` | Aurelis — The City Above the Clouds (the **sky city**, a proof of concept; not in the title's level row, English only) | 128 × 128 | 553 (46 villagers, 18 camera vistas) | **generated** by [`tools/make-aurelis.mjs`](../../tools/make-aurelis.mjs) | `game.html?level=aurelis` |

Only Cinderwatch Pass has `enemy` objects, so it is the only level with combat
([contracts/COMBAT.md](../contracts/COMBAT.md)); the other six stay peaceful and must not notice
the combat code at all (rule 14). It is balanced for a **party of four**: three of its villagers
join the player's party by their talk scripts — Sister Ilse (a mystic, the healer) and Rook (a
ranger) at the Waystone Camp, Sela (a warden) at the Crossroads Waystone
([specs/PARTY.md §9](../specs/PARTY.md#9-the-demo-the-companions-of-cinderwatch-pass)) — and solo
play is hard by design (the enemies are level data and nothing scales with the party);
the play-through bot recruits them (`sandbox/combat_play.js`, `party: false` plays alone).

Four **campaigns** ship too — stories of several levels played in one page
([specs/CAMPAIGN_FORMAT.md](../specs/CAMPAIGN_FORMAT.md)): *The Ferryman's Lantern*,
`public/campaigns/ferrymans-lantern/` (`campaign.json` and five level files: Millbrook, Mill Road,
the Old Quarry with combat, the mill cellar, chapter two's Millbrook at dusk), **generated** by
[`tools/make-ferrymans-lantern.mjs`](../../tools/make-ferrymans-lantern.mjs); play it at
`game.html?campaign=ferrymans-lantern`. Its story is written in the **story language**
([specs/STORY_SCRIPT.md](../specs/STORY_SCRIPT.md)): conditions, villagers' talk scripts and
actors, `event` objects with triggers, the campaign's `story/main.json` and `story/dialogue.story`
(items, quests, actors, scripts), cutscenes, objects that come and go live, the journal (B). A
level gets the lazily loaded story runtime only with a story; everything else plays as before.
A second campaign, *Emberfall — Open Doors* (`public/campaigns/emberfall-interiors/`, **generated**
by [`tools/make-emberfall-interiors.mjs`](../../tools/make-emberfall-interiors.mjs) from Emberfall's
own file), shows **rooms**: Emberfall with a furnished room behind every door and a floor above
the inn, the windmill and the barn — ten interior levels (`environment.interior`), every interior
furniture type ([design/campaigns/emberfall-interiors.md](../design/campaigns/emberfall-interiors.md));
play it at `game.html?campaign=emberfall-interiors`.
The third, *Vanquish the Evil Dragon* (`public/campaigns/vanquish-the-evil-dragon/`, **generated**
by [`tools/make-vanquish-the-evil-dragon.mjs`](../../tools/make-vanquish-the-evil-dragon.mjs); build
contract [contracts/DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md), design page
[design/campaigns/vanquish-the-evil-dragon.md](../design/campaigns/vanquish-the-evil-dragon.md)), is
the cinematic one and brought the **set pieces** any level may use: an arid climate
([design/ARID_LOOK.md](../design/ARID_LOOK.md)), burning houses, fire, debris and festival garlands
and villagers who panic or dance ([design/SIEGE_AND_FESTIVAL.md](../design/SIEGE_AND_FESTIVAL.md)),
seven monster kinds, the sky dragon and the boss Vorthrax, the swordmaster kit and three companion
classes ([COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon),
[PARTY.md §12](../specs/PARTY.md#12-the-heroes-of-vanquish-the-evil-dragon-party-package)), and the
set-piece story commands (`shot`, `slowmo`, `flash`, `title`, `pose`, `effect`;
[STORY_SCRIPT.md §9.2](../specs/STORY_SCRIPT.md#92-staging)). Its levels: `sunhallow` (88 × 96,
the burning village at noon, 7 besieging packs), `wyrmspine` (96 × 128, the climb at golden hour,
6 swarm waves, the lair) and `sunhallow-festival` (the chapter-three variant at night, peaceful);
play it at `game.html?campaign=vanquish-the-evil-dragon` (`&new=1&story=wyrmspine|lair|festival`
starts a chapter).
The fourth, *The Bells of Evermere* (`public/campaigns/bells-of-evermere/`, **generated** by
[`tools/make-bells-of-evermere.mjs`](../../tools/make-bells-of-evermere.mjs) with one module per
level in [`tools/evermere/`](../../tools/evermere/common.mjs) — `common.mjs` holds the legend, the
shot helpers, the cast, flags, chapters, `campaign.json` and the shared story, `regionDress.mjs` the
three regions' dressing pass; build contract
[contracts/EVERMERE_CAMPAIGN.md](../contracts/EVERMERE_CAMPAIGN.md), design page
[design/campaigns/bells-of-evermere.md](../design/campaigns/bells-of-evermere.md)), is the second
cinematic one: a valley whose year stopped, each region frozen until its bell's toll sends the
**Thaw** across the level live. It brought the frozen year (`environment.frost` / `states`, the thaw
field and patch, the story's `toll`, `thaw`, `wait thaw`, `time … <seconds>`), **seasons** and the
aurora ([design/SEASONS_LOOK.md](../design/SEASONS_LOOK.md)), the object types `belfry`, `ship`,
`monument`, `smithy`, a **lazy enemy pack** of eight kinds (four of them bosses) and the player kit
`bellwarden` ([COMBAT.md §30](../contracts/COMBAT.md#30-the-bells-of-evermere)), its own audio pack
([modules/audio.md](../architecture/modules/audio.md)) and `src/engine/level/Owners.js` (which
generator covers a name). Its levels: `halloway-forge` (a 20 × 14 room), `evermere` (92 × 80, the
hub, frozen at the blue hour) and `evermere-spring` (the epilogue's variant), `blossomwood`,
`saltcombe`, `amberfield` (the three regions), `rimeholt` and `bell-court` (the finale); play it at
`game.html?campaign=bells-of-evermere` (`&new=1&story=<preset>` starts further on: `waking`, `tides`,
`harvest`, `rest`, `court`, `spring`, the `hub-*` presets and the regions' finer ones). Its checks
and their helpers (`sandbox/evermere_story.js` — `window.EV` —, `evermere_lead.js`,
`evermere_regions.js`, `evermere_finale.js`, the foundation's `frozen_year.js` and one helper per
package: `thaw.js`, `seasons.js`, `props_ev.js`, `combat_ev.js`, `bellwarden.js`, `foes_ev.js` (with
`foes_ev_field.js`), `guardians.js`, `gullet.js`, `king.js`, `ev_audio.js`): the campaign's own suites in its design page's
[Checks](../design/campaigns/bells-of-evermere.md#checks), every family with its query in
[`CLAUDE.md`](../../CLAUDE.md) (the scripted checks), each helper's header for its details.

The **sky city** *Aurelis — The City Above the Clouds* (`aurelis.json` above; build contract
[contracts/SKY_CITY.md](../contracts/SKY_CITY.md), design page
[design/levels/aurelis.md](../design/levels/aurelis.md)) is a proof of concept built in one pass on
2026-10-28. It brought floating islands with stepped rock undersides over a void, a cloud sea with
distant islands and peaks (`environment.sky`), the lazily loaded **sky kit** (the door
[`src/engine/world/SkyKit.js`](../../src/engine/world/SkyKit.js) → `SkyKitParts.js` → the builders
of `src/engine/world/sky/`, the textures of `pixel/textures/sky.js`) with 13 built object types
owned by `skycity` in `Owners.js` (a cathedral, spires, pavilions, arcades, villas, halos, floating
crystals, rune circles, light beams, statues, banners, planters, floating islets), the line styles
`viaduct` (`bridge`) and `balustrade` (`fence`), falls into the void (`waterfall` `drop`), the sky
palette ([`src/game/sky/SkyLook.js`](../../src/game/sky/SkyLook.js)) and **camera vistas** (the
14th owned type, `vista`, a marker any level may use:
[`src/game/CameraVistas.js`](../../src/game/CameraVistas.js) with the rig's `distanceScale` /
`yawOffset`). Two passes on 2026-10-29 followed: the look pass (the sky level's own post look, a
title camera with its own framing, faceted shard undersides, the cathedral as a forest of needles)
and the materials-and-light pass (the gold and marble polished by a patched-Lambert sheen, the
floors' screen-space reflections as a PostFX scene stage — the floors' reflectivity rides in the HDR
scene target's alpha —, a bounce-dominant daylight, the sky city's own olive plants; the contract's
§12 and §13), and on 2026-11-04 – 05 the gilding pass (about twice the gold in bold rim-normalled
trims — `GoldTrim.js` —, the gold polished with two GGX lobes, the marble's crease and a warm bounce
beside the gold keyed on a mark the gold writes into that same alpha; §14). Its checks:
`sandbox/vista.json` and `sandbox/sky_gold.json` on the level, the pages `sandbox/sky_props.html`,
`sky_world.html` and `sky_textures.html` (their queries in [`CLAUDE.md`](../../CLAUDE.md)).

Per-level design notes: [design/levels/](../design/levels/). Feature overview:
[features/FEATURES.md](../features/FEATURES.md).

---

## 2. The 10-minute orientation

Everyone reads the first row. Then pick the row for your task.

| Task | Read, in this order |
| --- | --- |
| **Any task** | this file → [`CLAUDE.md`](../../CLAUDE.md) → the part of [KNOWN_ISSUES.md](KNOWN_ISSUES.md) for your area → [architecture/OVERVIEW.md](../architecture/OVERVIEW.md) → the matching recipe in [TASK_PLAYBOOKS.md](TASK_PLAYBOOKS.md) |
| Change an engine module | [`ARCHITECTURE.md`](../../ARCHITECTURE.md) §1–2 and the module's §4.x contract → [architecture/modules/](../architecture/modules/README.md) `<module>.md` → its sandbox page |
| Rendering, look, lighting, post | [architecture/RENDER_PIPELINE.md](../architecture/RENDER_PIPELINE.md) → [design/VISUAL_DESIGN.md](../design/VISUAL_DESIGN.md) → [modules/render.md](../architecture/modules/render.md), [modules/lighting.md](../architecture/modules/lighting.md) → [architecture/PERFORMANCE.md](../architecture/PERFORMANCE.md) |
| Level format / level content | [specs/LEVEL_FORMAT.md](../specs/LEVEL_FORMAT.md) → [specs/OBJECT_CATALOG.md](../specs/OBJECT_CATALOG.md) → [contracts/LEVEL_EDITOR.md](../contracts/LEVEL_EDITOR.md) §1–5 (binding) → [design/LEVEL_DESIGN_GUIDE.md](../design/LEVEL_DESIGN_GUIDE.md) → [design/levels/](../design/levels/) |
| Game behaviour (player, villagers, dialogue, weather, HUD) | [architecture/GAME.md](../architecture/GAME.md) → [specs/INPUT_AND_CONTROLS.md](../specs/INPUT_AND_CONTROLS.md) → [specs/AUTOMATION_API.md](../specs/AUTOMATION_API.md) → [user/PLAYING_THE_GAME.md](../user/PLAYING_THE_GAME.md) |
| Combat (rules, enemies, boss, Cinderwatch Pass) | [contracts/COMBAT.md](../contracts/COMBAT.md) §1–4, §22 and the section of your area (binding; §27 lists what the code does differently) → [architecture/GAME.md §15](../architecture/GAME.md#15-combat-combat-levels-only) → the COMBAT-xx rows of [KNOWN_ISSUES.md](KNOWN_ISSUES.md#combat) → [TASK_PLAYBOOKS §19 / §20](TASK_PLAYBOOKS.md#19-add-an-enemy-kind) → [design/levels/cinderwatch-pass.md](../design/levels/cinderwatch-pass.md) |
| Set pieces, Vanquish the Evil Dragon (arid world, burning houses, fire, the sky dragon, cinematic commands) | [contracts/DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md) (as built: §10 deviations, §11 where each part is documented) → [design/ARID_LOOK.md](../design/ARID_LOOK.md) / [design/SIEGE_AND_FESTIVAL.md](../design/SIEGE_AND_FESTIVAL.md) / [COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) / [STORY_SCRIPT.md §9.2](../specs/STORY_SCRIPT.md#92-staging) for your part → [design/campaigns/vanquish-the-evil-dragon.md](../design/campaigns/vanquish-the-evil-dragon.md) (its checks) |
| The Bells of Evermere (the thaw, seasons and the aurora, belfries, ships and monuments, its enemy pack and bosses, the bellwarden, its audio) | [contracts/EVERMERE_CAMPAIGN.md](../contracts/EVERMERE_CAMPAIGN.md) (§4 who owns which file, §5 formats, §7 interfaces, §8 invariants, §13 deviations) → [design/SEASONS_LOOK.md](../design/SEASONS_LOOK.md) / [COMBAT.md §30](../contracts/COMBAT.md#30-the-bells-of-evermere) / [modules/audio.md](../architecture/modules/audio.md) / [STORY_SCRIPT.md](../specs/STORY_SCRIPT.md) (`thaw`, `toll`, `time`) for your part → [design/campaigns/bells-of-evermere.md](../design/campaigns/bells-of-evermere.md) (the story as built, the levels, its checks, how to change it safely) → its rows of [KNOWN_ISSUES.md](KNOWN_ISSUES.md#the-bells-of-evermere) and its suites in [TESTING_AND_VERIFICATION §8.2.2](../development/TESTING_AND_VERIFICATION.md#822-the-bells-of-evermere) → the header of the module you touch (`ThawField.js`, `src/game/thaw/`, `SeasonKit.js`, `packs/evermere/`, `kits/bellwarden.js`, `EvermereAudio.js`) |
| The sky city (floating islands and their undersides, the cloud sea, its architecture and magic, viaducts and falls into the void, the sky palette, camera vistas) | [contracts/SKY_CITY.md](../contracts/SKY_CITY.md) (§4 names and formats, §5 who owns which file, §6 interfaces, §7 invariants, §11 deviations, §13 the materials-and-light pass — the sheen and the floor reflections —, §14 the gilding pass — the gold trims, the polished gold, the crease, the warm bounce and the scene alpha's rule) → [modules/world.md §4.7](../architecture/modules/world.md#47-the-sky-kit-the-sky-city) (the kit as built) / [GAME.md §3.15](../architecture/GAME.md#315-the-sky-city-the-sky-look-and-camera-vistas) (the look and the vistas) / [OBJECT_CATALOG.md](../specs/OBJECT_CATALOG.md#the-sky-city-aurelis) (the types) for your part → [design/levels/aurelis.md](../design/levels/aurelis.md) (the level, how it was made, how to change it safely, known limits) → its rows of [KNOWN_ISSUES.md](KNOWN_ISSUES.md#the-sky-city--aurelis) → the header of the module you touch (`SkyKit.js`, `SkyKitParts.js`, `src/engine/world/sky/*.js`, `src/game/sky/SkyLook.js`, `CameraVistas.js`, `tools/make-aurelis.mjs`) |
| Combat visual effects (spells, hits, glow, spell lights) | [design/COMBAT_VFX.md](../design/COMBAT_VFX.md) (constraints, tools, techniques, measured pitfalls, checklist) → [TASK_PLAYBOOKS §31](TASK_PLAYBOOKS.md#31-improve-or-add-a-combat-effect) (a hero's look: stage, hooks, lights, scenes, checks) → [modules/fx.md §9](../architecture/modules/fx.md#9-combat-batches-and-presets-combat-levels-only) → [COMBAT.md §10–§11](../contracts/COMBAT.md#10-sprites) → [`IceSpellFx.js`](../../src/game/party/IceSpellFx.js) (the worked example) and the other heroes' looks, [`HolySpellFx.js`](../../src/game/party/HolySpellFx.js), [`EarthSpellFx.js`](../../src/game/party/EarthSpellFx.js), [`SwordmasterFx.js`](../../src/game/combat/SwordmasterFx.js) → the COMBAT-27 – 29 and VQ-32 – 34 rows of [KNOWN_ISSUES.md](KNOWN_ISSUES.md#combat) |
| Audio, Vanquish's music (scores, instruments, rendered percussion) | [architecture/modules/audio.md](../architecture/modules/audio.md) (§6.2 – 6.5 for Vanquish's music) → [TASK_PLAYBOOKS §30](TASK_PLAYBOOKS.md#30-change-a-vanquish-score-or-instrument) (a score or an instrument) or [§17](TASK_PLAYBOOKS.md#17-add-a-sound-effect) (a sound) → the VQ-06 and VQ-19 – VQ-24 rows of [KNOWN_ISSUES.md](KNOWN_ISSUES.md#set-pieces--vanquish-the-evil-dragon) |
| Level editor | [architecture/EDITOR.md](../architecture/EDITOR.md) → [contracts/LEVEL_EDITOR.md](../contracts/LEVEL_EDITOR.md) §6–9 → [user/LEVEL_EDITOR_GUIDE.md](../user/LEVEL_EDITOR_GUIDE.md) → [specs/LEVEL_STORAGE_API.md](../specs/LEVEL_STORAGE_API.md) |
| Performance | [architecture/PERFORMANCE.md](../architecture/PERFORMANCE.md) → [TASK_PLAYBOOKS § Profile](TASK_PLAYBOOKS.md#14-profile-and-fix-a-performance-problem) → perf items in [KNOWN_ISSUES.md](KNOWN_ISSUES.md) |
| Tooling, tests, workflow | [development/TESTING_AND_VERIFICATION.md](../development/TESTING_AND_VERIFICATION.md) → [development/DEVELOPMENT_WORKFLOW.md](../development/DEVELOPMENT_WORKFLOW.md) → [development/CONVENTIONS.md](../development/CONVENTIONS.md) → header of [`tools/check.mjs`](../../tools/check.mjs) |
| Why something is the way it is | the contract's deviation sections ([COMBAT.md §27](../contracts/COMBAT.md), [DRAGON_CAMPAIGN.md §10](../contracts/DRAGON_CAMPAIGN.md), [EVERMERE_CAMPAIGN.md §13](../contracts/EVERMERE_CAMPAIGN.md)) → the module's page in [architecture/modules/](../architecture/modules/README.md) → `git log` of the file |
| Documentation work | [docs/README.md](../README.md) (§ Keeping the docs correct) → [contracts/README.md](../contracts/README.md) → `npm run docs:check` after every change |

Then open the code you are going to change and read it — the module headers are detailed and
current. Do not trust a number or a signature from any document (this one included) without
checking the code.

---

## 3. Repository map

```text
3d_pixel/
├─ index.html · game.html · editor.html   the three Vite entry pages (launcher, game, editor);
│                                multi-page build in vite.config.js
├─ package.json                  scripts: dev · build · preview · check · typecheck · docs:check · level:check
│                                (deps: three, lil-gui, @fontsource/*; dev: vite, puppeteer-core,
│                                typescript, @types/three, @types/node)
├─ tsconfig.json                 the type check of src/ + sandbox/ (allowJs, checkJs, noEmit, strict off)
├─ vite.config.js                dev server 127.0.0.1:5173 + the level-save API and launcher plugins
├─ ARCHITECTURE.md               BINDING engine contract (visual target §1, conventions §2, module APIs §4)
├─ CLAUDE.md                     compact brief for Claude Code (commands, architecture, invariants)
├─ README.md                     features, controls, editor workflow, performance numbers
├─ src/
│  ├─ globals.d.ts               types of the window.__* hooks (type check only)
│  ├─ main.js                    game entry: resolves ?level=, shows loading errors, boots game/Game
│  ├─ launcher/launcher.css      the launcher's styles (index.html; the sandbox gallery's look)
│  ├─ engine/                    the engine (public barrel: index.js)
│  │  ├─ constants.js · utils/math.js · render/GlobalUniforms.js   shared foundation
│  │  ├─ core/        Engine (loop, systems, resize) · Input · CameraRig · EventEmitter
│  │  ├─ audio/       AudioSystem (procedural WebAudio sfx, ambience, music) · VanquishAudio + vanquish/ (one chunk, imported on first use) ·
│  │  │               EvermereAudio + evermere/ (The Bells of Evermere's pack, its own chunk; the score kit shared with Vanquish's)
│  │  ├─ render/      PostFX + shaders/ (DOF, bloom, grade)
│  │  ├─ pixel/       PixelCanvas · Palette · Textures (TextureLibrary) · CharacterSprites · PropSprites ·
│  │  │               MonsterSprites + monsters/<kind> · FxSprites + fx/*Fx · textures/ (arid, buildings,
│  │  │               seasons, evermereProps) · FestivalPoses · CharacterKit (Evermere's sprite parts,
│  │  │               lazy) · SeasonSprites
│  │  ├─ sprite/      Sprite3D · SpriteManager · Foliage · BlobBatch
│  │  ├─ fx/          Particles + presets/* · GodRays · FxQuads · GroundMarkers · SpectralBells (the bellwarden's)
│  │  ├─ lighting/    LightingSystem (24 h palette) · LightPool · Sky
│  │  ├─ world/       TileMap · Water · WaterShore + shoreWorker · Props (PropFactory) + props/* (Crags,
│  │  │               SetPieces, FlameBatch, Belfry, Ships, Monuments, Smithy, SeasonTrees …) ·
│  │  │               SpatialSplit · ShadowCasters · ThawField (the frozen year's shared state) ·
│  │  │               SetPieceKit / SeasonKit / SkyKit (+ …Parts: the lazy kits) · sky/* (the sky
│  │  │               city's builders: islands, cloud sea, cathedral, spires, civic, decor, magic,
│  │  │               viaduct, falls into the void, materials)
│  │  ├─ level/       LevelFormat · ObjectCatalog · ObjectBuilder · LevelStorage · LevelMap · Owners ·
│  │  │               types.d.ts (the level document's types; other folders have a types.d.ts too)
│  │  ├─ i18n/        I18n (t(), languages) · ContentText (loc() / term()) · ContentKeys (text keys:
│  │  │               readers, #line: tags, cleaners, minting) · TextKeys (keys through edits: editor,
│  │  │               generators, tools — never the game) · ContentStrings (the extractor, tools only) ·
│  │  │               strings/*
│  │  └─ ui/          UI · DialogBox · Banner · TitleScreen · HUD · Minimap/WorldMap · InteractPrompt ·
│  │                  Fader · DebugPanel · TitleCard · ScreenFlash · EndCard · the pixel UI kit
│  │                  (UiScale · FontLoader · GlyphFont · art/ · layout/) · one stylesheet per component
│  ├─ game/          the game: Game · World · Player · Npc · Critters · dialogue · Weather · Scenery ·
│  │                 GroundDetail · SnowCover · AudioDirector · ResolutionGovernor · AtmosphereFog ·
│  │                 DebugControls · config · Climate · siege/strings · combat/* (+ SkyDragon, defs/*,
│  │                 ai/<kind>, packs/ — the lazy enemy packs, packs/evermere/ —, kits/bellwarden,
│  │                 BellwardenFx) · thaw/* (LevelStates · ThawKit · ThawFront · ThawFx · Frost) ·
│  │                 season/SeasonLook · sky/SkyLook (the sky palette) · CameraVistas (the
│  │                 dynamic camera) · campaign/* (CampaignFormat · CampaignStorage ·
│  │                 CampaignState · CampaignRuntime · StoryFormat) · story/* (StoryRunner ·
│  │                 StoryState · storyUI · Effects) · party/*
│  └─ editor/        the level editor: EditorApp · EditorState · textKeys (text keys through edits) ·
│                    autosave · icons · editor.css · tools/* · ui/* · map2d/Map2DView · viewport3d/*
├─ public/levels/*.json          level files (served as /levels/<name>.json, copied into dist/ by the build)
├─ public/campaigns/<name>/      campaigns: campaign.json + levels/<id>.json
├─ tools/
│  ├─ check.mjs                  headless-Chrome verification harness (npm run check)
│  ├─ typecheck.mjs              the type check (npm run typecheck); tools/tsconfig.json: the Node program
│  ├─ vite-level-api.js          dev-server REST API GET/PUT/DELETE /api/levels
│  ├─ vite-launcher.js           writes the launcher's list (index.html) from public/: every request in dev,
│  │                             once in a build
│  ├─ make-starfall-vale.mjs     Starfall Vale generator + validator
│  ├─ make-sample-hamlet.mjs     Willowmere generator
│  ├─ make-cinderwatch-pass.mjs  Cinderwatch Pass generator + validator (the combat level)
│  ├─ make-gildhaven.mjs         Gildhaven generator + validator (the 128 × 128 town)
│  ├─ make-ferrymans-lantern.mjs the demo campaign's generator
│  ├─ make-emberfall-interiors.mjs  the rooms demo's generator (Emberfall + ten rooms)
│  ├─ make-vanquish-the-evil-dragon.mjs  the cinematic campaign's generator (Sunhallow, the Wyrmspine,
│  │                             the festival; strict level checks, set-piece coverage)
│  ├─ make-bells-of-evermere.mjs the second cinematic campaign's generator (the build tail; one module per
│  │                             level in evermere/, shared parts in evermere/common.mjs)
│  ├─ make-aurelis.mjs           the sky city's generator + validator (Aurelis, 128 × 128; coverage of `skycity`)
│  ├─ lib/levelgen.mjs           helpers shared by the Cinderwatch, Gildhaven, Vanquish, Evermere and Aurelis
│  │                             generators (incl. `setpieceColliders` and `skycityColliders` / `skycityVolumes`
│  │                             for the level checks)
│  ├─ lib/levelcheck.mjs         the level checks (checkLevel), shared by make-gildhaven and check-level
│  ├─ check-level.mjs            the level checks on any level file (npm run level:check)
│  ├─ test-story.mjs             the story system's self-test (npm run story:test)
│  ├─ test-levelcheck.mjs        the level checks' self-test: story states (npm run level:test)
│  ├─ test-vq-scores.mjs         Vanquish's six scores' structural test (npm run vq:test)
│  ├─ test-ev-scores.mjs         The Bells of Evermere's nine scores' structural test (npm run ev:test)
│  ├─ check-chunks.mjs           the build's chunks: the campaigns' audio packs, the shared score kit, the game
│  │                             chunk's and game.html's static JavaScript budgets (node tools/check-chunks.mjs)
│  ├─ test-level-api.mjs         the level API's self-test (npm run api:test)
│  ├─ check-i18n.mjs             the content tables' checker (npm run i18n:check; lib/i18n.mjs)
│  ├─ i18n-keys.mjs              the text keys of level / campaign / story files (npm run i18n:keys):
│  │                             --check, --assign, --fix
│  ├─ i18n-worklist.mjs          translators' worklists: write (JSON / PO), --merge, --prune, --init
│  ├─ test-i18n.mjs              the content-text self-test (npm run i18n:test)
│  ├─ test-text-keys.mjs         the text keys' self-test (npm run keys:test)
│  ├─ test-governor.mjs          the resolution governor's self-test (npm run governor:test)
│  └─ check-docs-links.mjs       docs link checker (npm run docs:check)
├─ sandbox/                      module test pages (*.html/*.js) + scripted checks (*.json);
│                                /sandbox/ is a gallery page
├─ docs/                         this documentation (contracts/ holds the binding level/editor contract)
├─ .claude/launch.json           preview server "emberfall" (npm run dev, port 5173; / is the launcher)
├─ .gitattributes                "* text=auto eol=lf", "*.png binary"
├─ .gitignore                    node_modules/ · dist/ · .check/ · *.log
├─ dist/                         build output (gitignored; may be stale)
└─ .check/                       LOCAL-ONLY harness output (gitignored)
```

About **`.check/`**: every `npm run check` writes `.check/<out>/report.json` plus PNG screenshots.
It holds only harness output, and anything in it may be deleted at any time. It is **not
in git**: never link to it from documentation, never assume another machine has it, and copy
anything worth keeping into `docs/` (the curated screenshots in
[`docs/assets/screenshots/`](../assets/screenshots/) came from harness runs this way). Use a fresh `--out` name per run: the harness
deletes the PNGs and `report.json` already in that folder.

---

## 4. Golden rules (invariants that are easy to break)

Each rule says what, why and how to comply. The recipes in [TASK_PLAYBOOKS.md](TASK_PLAYBOOKS.md)
apply them step by step.

1. **At most 12 lamp lights + 4 combat VFX lights, all created before the first frame; the count
   never changes afterwards.** Adding or removing a light, or toggling `light.visible`, changes three.js' light
   count and recompiles every lit shader (a visible hitch). Fade intensities instead. The game
   hands all light descriptors to [`LightPool`](../../src/engine/lighting/LightPool.js)
   (`MAX_POINT_LIGHTS = 12` in [`src/game/World.js`](../../src/game/World.js)): with ≤ 12
   descriptors each gets one permanent light (so a small level has *fewer* than 12 lights —
   Emberfall 12, Brightwater 10, Willowmere 6); with more, exactly 12 lights are shared around the
   camera focus with fade-out → move → fade-in (Starfall: 95 descriptors). The editor's 3D
   preview uses the same engine `LightPool` with `fixed: true` and `size: LIGHT_POOL_SIZE` (12,
   [`viewport3d/ObjectPreview.js`](../../src/editor/viewport3d/ObjectPreview.js)): it always has
   exactly 12 THREE lights (spares parked at intensity 0), follows the descriptor count into static
   or pooled mode as the game does, and edits hand it new descriptor sets through
   `setDescriptors` without adding or removing lights. A level may contain any number of lights.
   Beside the lamps, `Game.init` always makes the 4 combat VFX lights
   ([`VfxLights.js`](../../src/engine/lighting/VfxLights.js), `VFX_LIGHT_COUNT`) on every page and
   level, peaceful or not, before the first level is built: parked at intensity 0 while free, handed
   to effects by `World.acquireSpellLight` (the looks of Vanquish's four heroes), never a lamp. So the game's
   point-light count is the lamps' + 4 (Emberfall 16); `state().pointLights` counts the lamps,
   `state().vfxLights` the others.
2. **Warm shaders against `postfx.sceneTarget`.** three.js keys programs by the bound render
   target's colour space; the scene renders into PostFX's linear HDR target, so compiling for the
   canvas builds unused variants. `Game._compileScene()` binds `postfx.sceneTarget` and calls
   `renderer.compileAsync`; `postfx.warmup()` compiles the post passes; `Game.start()` draws five
   frames (`WARM_FRAMES`) with rain and snow forced on behind the loading screen; one-shot bursts
   are primed with one particle far below the world (`footstep` always, `splash` and `sparkle`
   when the level has a splashing waterfall), and every shadow caster kind's depth program by a
   proxy far below (`Game._primeShadows`, REN-13). Anything new that can appear
   mid-game (a material, an emitter preset, a burst) must exist or be primed **before** that
   warm-up, or it hitches on first use. Check: `renderer.info.programs.length` must not grow
   during play (Emberfall: 57).
3. **Deterministic procedural content.** Use the seeded `RNG`, `hash2`, `fbm2`, `hashString`
   from [`src/engine/utils/math.js`](../../src/engine/utils/math.js); never `Math.random()` for
   anything that shapes the world. (`Math.random` appears only for runtime jitter — dialogue blip
   pitch and waterfall spray positions in `Game.js` —, in the editor for the Place tool's next
   variation seed (`PlaceTool.js`; the seed is then stored in the object's `opts.seed`), for
   autosave / session and DOM ids, and in the harness' port choice. Object ids are deterministic:
   `generateObjectId` → `<type>_<n>`.) Props seed from kind + position + `opts.seed`
   (`PropFactory.rng`), textures from their name and the library seed (`TextureLibrary.seedOf`;
   the game uses seed 1337), terrain tint from the level name (rule 7), so the same level builds
   identically every load.
4. **Contract changes are additive only.** Never rename or change the meaning of a member of
   `ARCHITECTURE.md` §4 or `docs/contracts/LEVEL_EDITOR.md` (the exceptions, both decided on
   purpose, were the engine's rename to Luminati and the gamepad's removal). Add optional members,
   options and level fields; document them in the same change (contract file, its typed copy —
   rule 15 —, the module's page in `docs/architecture/modules/` for engine modules, the matching
   `docs/` pages, `README.md` if user-visible).
5. **Byte-stable level files.** `parseLevel` → `serializeLevel` must reproduce a saved file
   exactly; opening a level in the editor and saving it unchanged must leave `git diff` empty.
   Consequences: `normalizeObject` keeps key order; new *defaults* (a key added to an object
   type's `defaults`, to `DEFAULT_ENVIRONMENT`, or a new `TILE_TYPES` char in the default
   legend) get written into every file on its next save — so prefer optional fields that are
   absent by default, and if you must add a default, re-save / regenerate every shipped level in
   the same change. Check with the round-trip snippet in §5.
6. **Generated levels change only through their generator.** `starfall-vale.json` ←
   `node tools/make-starfall-vale.mjs`, `sample-hamlet.json` ← `node tools/make-sample-hamlet.mjs`,
   `cinderwatch-pass.json` ← `node tools/make-cinderwatch-pass.mjs` (its own `validate()` of 20
   rules and a `coverage()` of every combat type, enemy kind and chest upgrade; `--check`),
   `aurelis.json` ← `node tools/make-aurelis.mjs` (its `coverage()` covers every type `Owners.js`
   gives `skycity`, which every other generator skips; `--check`); the
   campaigns' folders ← their generators, among them `make-vanquish-the-evil-dragon.mjs` (its
   `coverage()` covers every set piece: types flagged `setpiece: true`, `ENEMY_INFO[k].setpiece`
   kinds, `SETPIECE_BEHAVIOURS` — which Starfall's and Cinderwatch's coverage skip).
   Never hand-edit their JSON (the next run overwrites it). The Starfall generator refuses to
   write when its validation fails (`--force` writes for inspection and still exits 1), and its
   coverage checklist requires **every** tile type, object type, NPC action / behaviour, critter
   kind and particle-area preset to appear in the level (see
   [TASK_PLAYBOOKS § Before any recipe](TASK_PLAYBOOKS.md#0-before-any-recipe)). Both
   generators reproduce their committed files byte for byte; `make-sample-hamlet.mjs` writes each
   object in a key order of its own (`id, type`, position keys, catalog defaults, other keys) and
   refuses to write unless its output round-trips through `parseLevel` → `serializeLevel`.
7. **No regressions in the shipped levels.** Emberfall is the reference look; it and the other
   small levels must render and play exactly as before unless the task is to change them
   (compare with the screenshots in [`docs/assets/screenshots/`](../assets/screenshots/) and a
   before/after fingerprint — draw calls, triangles, lights, programs; see
   [TASK_PLAYBOOKS § Regression check](TASK_PLAYBOOKS.md#16-regression-check-before-you-finish)).
   Do not rename a shipped level casually: the terrain noise is seeded from `level.name`
   ([KNOWN_ISSUES LVL-10](KNOWN_ISSUES.md#levels-and-generators)).
8. **Two build paths: small levels vs big levels.** `World.isBigLevel(level)` is true when either
   side is **> 64 tiles** (`SMALL_LEVEL = 64` in [`src/game/World.js`](../../src/game/World.js)).
   Big levels (Starfall Vale) get `BIG_LEVEL_BATCHING`: k-d split batches culled by box,
   shadow-only proxy casters, a shadow depth range, worker shore bake, far-actor throttling,
   particle culling at 34 units, one instanced blob-shadow call (`BlobBatch`). Levels up to
   64 × 64 keep the original single-merge path and **must render identically** — gate every
   big-level optimisation on `this.batching` / `World.isBigLevel`. The editor has the same split
   (`BATCH_CHUNK` 16 vs `BATCH_CHUNK_BIG` 32 tiles).
9. **Colour management and tone mapping have single owners.** `Engine` sets
   `renderer.outputColorSpace = SRGBColorSpace`, `toneMapping = ACESFilmicToneMapping` and the
   shadow-map type (`PCFShadowMap`); colour textures are `SRGBColorSpace`, data textures (normal
   maps, masks) `NoColorSpace`. Tone mapping is applied **once**, by the `OutputPass` inside
   PostFX (it reads the renderer's settings); the grade runs after it in display space.
   `LightingSystem` owns `renderer.toneMappingExposure`, `scene.fog` (FogExp2), the sun / hemi
   lights and the `uNight` / `uSunDirection` / `uSunColor` / `uFogColor` uniforms (its
   `settings.shadows` switches the sun's shadow off). In the game, `Weather.update` rewrites
   `postfx.settings.grade.temperature` / `.saturation` and `lighting.settings.*Mul` every frame
   from `weather.tuning` — change those base values, not the live settings.
10. **Coordinate conventions.** Y is up. Tile `(i, j)` covers `x ∈ [i, i+1]`, `z ∈ [j, j+1]`
    (centre `i + 0.5, j + 0.5`); rows of `tiles` / `heights` run toward +Z. World height =
    level × `LEVEL_HEIGHT` (0.5); height chars `'0'–'9'`, `'a'–'z'` = levels 0–35. `PPU = 16`
    texels per world unit. Camera yaw 0 sits on the +Z side looking toward −Z, so screen-down is
    +Z; sprite directions: `down` = +Z (faces the camera), `up` = −Z, `left` = −X, `right` = +X;
    stairs `'N'` rise toward −Z. Object `rotation` is radians about Y. Pixel textures go through
    `makePixelTexture` / `PixelCanvas#toTexture` (NEAREST magnification). See
    [`src/engine/constants.js`](../../src/engine/constants.js).
11. **Leave untracked levels you did not create alone.** A level file in `public/levels/` — or
    anything in `public/campaigns/` — that is not in git is someone's own work (levels and
    campaigns you made that are not tracked in git are your own: do not commit them by accident):
    do not edit, delete, regenerate, "clean up" or commit it. Mind
    that saving a level named "Untitled" (the default name of a new level, `createEmptyLevel`) or
    with a blank name to the project folder writes `public/levels/untitled.json`
    (`slugify('Untitled') === slugify('') === 'untitled'`). The editor's Save As asks for a real name while the level is still "Untitled"
    and confirms before replacing a file, but scripts calling `saveProjectLevel` or
    `PUT /api/levels/untitled` bypass that. Scripts that save levels must use their own names and
    delete their temporary files afterwards.
12. **Budgets** on [the reference hardware](../architecture/PERFORMANCE.md#reference-hardware) (a GTX 1060-class GPU, 1600 × 900, 60 fps): ≤ ~300 scene draw calls including the shadow pass,
    one 2048² sun shadow map, DOF at half resolution, ≤ 12 lamp lights + the 4 combat VFX lights. Measure with `state()` and
    PostFX GPU timings, not with the headless frame rate (see §7).
13. **Everything else from the conventions:** no binary assets (the UI fonts load from Google
    Fonts first, else from the `@fontsource/*` copies built into `dist/`),
    no global side effects on import (except UI CSS / fonts), every GPU-allocating class has
    `dispose()`, JSDoc on public APIs (checked — rule 15), custom shaders reference
    `globalUniforms` objects directly and include the fog chunks when they should be fogged.
14. **Combat is opt-in per level and must stay invisible elsewhere.** `Game` creates a
    `CombatSystem` only when `levelHasCombat(level)` (an `enemy` object, or `environment.combat:
    true`); on every other level `game.combat === null`, no combat sheet, material, burst pool,
    DOM node or binding exists and the fingerprints stay as they were (Emberfall 57 programs). The
    combat clock is sub-stepped and its hit-stop is combat-local — never touch
    `engine.time.timeScale` (only the story's `slowmo` does). Every combat material, batch and burst is created and warmed at load
    (`combat.warmup`), so `stats().programs` after a full fight equals the count at load
    (`sandbox/combat.programs.json`). Existing sprite sheets stay pixel-identical: after an
    intended change to a plain sheet, re-take `sprite_art.html?mode=hashes` into
    `sandbox/sprite_art.hashes.json` in the same commit ([COMBAT.md §2](../contracts/COMBAT.md#2-must-not-change)).
15. **The type check stays at zero.** `npm run typecheck` runs `tsc` over the JavaScript and its
    JSDoc in two programs (`tsconfig.json`: `src/` + `sandbox/`; `tools/tsconfig.json`: the Node
    tools) and must report 0 errors in both; Vite never type-checks, so a broken type does not
    show in the browser. Type new public APIs with JSDoc; fix the declared type rather than cast
    (`/** @type {X} */ (expr)` only where the checker cannot follow correct code); a
    `@ts-expect-error` carries its reason; fields created lazily are declared by module
    augmentation in the folder's `types.d.ts`, never in a `Foo.d.ts` beside `Foo.js`. The
    contracts have typed copies — the level document (`src/engine/level/types.d.ts`), the combat
    interfaces (`src/game/combat/types.d.ts`), the tool interface (`src/editor/tools/index.js`),
    the hooks (`GameHooks`, `EditorHooks`, `LuminatiHooks`, `src/globals.d.ts`) — so renaming a
    member fails at every use: fix the uses. Modules the Node generators import must not pull
    browser modules in through their types. The check does not see the `eval` strings of action
    scripts, and with `strict` off an untyped value is `any`
    ([CONVENTIONS.md §3.1](../development/CONVENTIONS.md#31-the-type-check), KNOWN_ISSUES
    [TC-01 – TC-05](KNOWN_ISSUES.md#type-check)).
16. **Names from level data are untrusted keys.** A level can come from any file (a project
    file, a browser slot, a file picked on disk, the dev API), and `TABLE[name]` finds
    `Object.prototype` members, so `"constructor"` or `"__proto__"` would pass a table test and
    break on the value. Look such names up with `isOwnKey` / `ownValue` from
    [`src/engine/utils/own.js`](../../src/engine/utils/own.js) (or `includes` on a list, a
    `Map`); keep level-keyed dictionaries prototype-free (`Object.create(null)`); at load, convert
    with `toText` / `toNumber` and format messages with `showValue`
    ([CONVENTIONS.md §13](../development/CONVENTIONS.md#13-error-handling-and-logging),
    [KNOWN_ISSUES LVL-17](KNOWN_ISSUES.md#resolved-2026-10-01)). Check with
    `sandbox/game_levels.html?case=hostile` and its script `sandbox/game_levels.hostile.json`.
17. **The UI is pixel art in whole art pixels, in three languages.** Size and place UI in art px
    of mockup G's 640 × 360 frame (`--px`; `group()`, `txt()`, the art kit — never `vw` /
    `clamp()` or a scale of your own), colours from G's palette only. Every word the player reads
    is a string-table key (`t()`, with its `ja` and `zh` entries) or data translated **at display**
    — prose by the key the data holds (`loc(key, english)`, the key read with `ContentKeys.js`'
    readers, which the extractor reads the same way), names as terms (`term(name)`) — never
    written into a level, campaign, story or save; names the code looks up stay English. After touching text or a
    display site, run both i18n tours in ja and zh (0 misses). Load CJK glyphs with
    `fonts.ensure` before measuring; never trust `document.fonts.check`. Check UI work at
    1280 × 720, 1920 × 1080 and 1024 × 768 and with `--lang=ja` / `--lang=zh`
    ([PIXEL_UI.md](../specs/PIXEL_UI.md), [I18N.md](../specs/I18N.md),
    [KNOWN_ISSUES › UI and languages](KNOWN_ISSUES.md#ui-and-languages)).
18. **Text keys live in the data; nobody types them.** Every translatable text carries a GUID
    beside it (`textKeys` on objects, level roots, campaign and story files; a `#line:<GUID>` tag
    on each script line with text), made by the editor, the generators (`keyLevel`) or
    `npm run i18n:keys -- --assign`, and carried through every edit by `TextKeys.js`, so an
    inserted, reordered or renamed text keeps its translation. Never hand-edit or copy a key or a
    tag; after a hand edit of a level's text run `npm run i18n:keys` (`--fix` splits a copy whose
    English now differs). `TextKeys.js` never enters the game's chunks. A new translatable field
    goes into `TEXT_KEY_FIELDS` (`npm run keys:test` fails until it does)
    ([I18N.md §4.2](../specs/I18N.md#42-keys-and-lookup),
    [TASK_PLAYBOOKS §27–28](TASK_PLAYBOOKS.md#27-add-a-display-site-or-a-translatable-field)).
19. **Nothing loads from the site root.** The project may be served under a sub-path
    (`npm run dev -- --base=/project/`; the build is relative, `base: './'`, so one `dist/` works
    anywhere). Build every URL from `import.meta.env.BASE_URL` (`<base>levels/…`, `<base>i18n/…`,
    the level API through `LevelStorage.levelsApi()`) or relative to the page or module
    (`./src/main.js`, `import('../src/…')`, `new URL(…, import.meta.url)`), never `/levels/…` or
    `/api/…`. Check with `npm run check -- --base=project` and, after a build,
    `--dist --base=project`.
20. **Set pieces stay where they are used.** The combat *ambient step* (foes, a boss's intro, the
    sky dragons and FX going on while a story run holds the player — nothing lands in it) runs
    only on a set-piece level (`CombatSystem.setpiece`), so Cinderwatch Pass's talk-script joins
    and the bot's digest `978c16d7` stay as they were. Poses need the festival sheet, chosen at
    build from the `pose` lines the level's scripts hold (`Game.posed`); everybody else keeps the
    plain sheet. Fire goes through the level's one instanced flame batch (`FlameBatch.js`, 3 draw
    calls), never a flame mesh per fire. Vanquish's sounds live in `audio/VanquishAudio.js` and its
    scores in `audio/vanquish/`, one chunk imported on first use — never import either statically
    (the game chunk's budget, 382.31 kB: `node tools/check-chunks.mjs`).
    A level without the new types and fields creates none of their modules, materials, pools, DOM or
    bindings ([DRAGON_CAMPAIGN.md §7](../contracts/DRAGON_CAMPAIGN.md#7-invariants-every-package)).
    The same holds for *The Bells of Evermere*'s: the season kit, the thaw, the season look, the
    cast's sprite parts (`CharacterKit.js`), the Evermere enemy pack, the bellwarden's kit and look and
    its audio pack are dynamic chunks, and `node tools/check-chunks.mjs` also budgets game.html's
    whole static JavaScript; a frozen level's programs at load equal those after its toll
    ([EVERMERE_CAMPAIGN.md §8](../contracts/EVERMERE_CAMPAIGN.md#8-invariants-every-package)).
    So does the sky city's: its kit (`SkyKit.js` → `SkyKitParts.js` with the builders of
    `src/engine/world/sky/` — `GoldTrim.js` among them — and the sky textures; 254.50 kB, 96.55 kB
    gzip since the street furniture, `Street.js`), the `Sheen` chunk it shares with the floor reflections (`Sheen.js`
    + `CloudSea.js`, 42.32 kB) and the floor reflections' own (`FloorReflections.js` with
    `GoldBounce.js`, 33.97 kB) are dynamic chunks — the kit and `Sheen` where `levelNeedsSkyKit`
    holds, the reflections on a sky level —, and every other level builds and looks as before
    (Emberfall 57 programs, Cinderwatch 63);
    a kit's owner test compares by value (`ownerOf(…) === 'evermere'`, `=== SKY_OWNER`), never
    `ownerOf`'s truthiness, since `OWNED` has two owners
    ([SKY_CITY.md §7](../contracts/SKY_CITY.md#7-invariants-the-build-must-keep-them)). Since the sky
    city, game.html's static JavaScript is over `check-chunks`' limit (1737.34 kB of 1696.39 kB
    since the merge with master, 40.95 kB over: [KNOWN_ISSUES SKY-02](KNOWN_ISSUES.md#the-sky-city--aurelis)),
    accepted for the proof of concept.

---

## 5. The standard verification loop

There is no unit-test runner. "Testing" means driving the real pages in headless Chrome on the
real GPU with [`tools/check.mjs`](../../tools/check.mjs) and reading the result.

```mermaid
flowchart TD
  A[Change code] --> B{What changed?}
  B -- one engine module --> C["check the module's sandbox page<br/>--page=sandbox/MODULE.html"]
  B -- game / level --> D["check the game<br/>--page=game.html, query level=NAME plus autostart=1"]
  B -- editor --> E["check the editor<br/>--page=editor.html --query=new --script=sandbox/editor_shell.*.json"]
  C & D & E --> F["read .check/OUT/report.json:<br/>0 page errors · 0 console errors · 0 warnings · 0 failed requests"]
  F --> G["Read the PNG screenshots (they are the visual test)"]
  G --> H["Regression: Emberfall + other levels, byte-stable round trip,<br/>generators re-run (no unintended diff)"]
  H --> T["npm run typecheck<br/>0 errors in both programs"]
  T --> I["npm run build"]
  I --> J[Update the docs you invalidated]
```

1. **Run the narrowest page first.** A module's sandbox (`sandbox/<module>.html`, list in
   [development/TESTING_AND_VERIFICATION.md](../development/TESTING_AND_VERIFICATION.md)), then
   the game or the editor.

   ```bash
   npm run check -- --page=sandbox/terrain.html --out=terrain
   npm run check -- --page=game.html --query=autostart=1 --out=game --wait=6000
   npm run check -- --page=game.html --query="level=starfall-vale&autostart=1" --out=sv --wait=9000
   npm run check -- --page=editor.html --query=open=emberfall --out=ed --fps=0
   npm run check -- --page=editor.html --query=new --out=perf --fps=0 --script=sandbox/editor_perf.json
   npm run check -- --page=index.html --query= --out=launcher --fps=0 --script=sandbox/launcher.json
   ```

   The last one is the launcher (`index.html`, the front page): its links against the level API's
   lists, then a *Play* and an *Edit* clicked through into the game and the editor.

   Options: `--page` (default `game.html`, the game), `--query` (default **`autostart=1`** — pass
   `--query=` for none), `--out` (folder under `.check/`; default: the page's base name),
   `--wait` ms before the first shot (default 4000), `--fps` ms of frame-rate measurement
   (default 3000, `0` = skip), `--width` / `--height` (default 1600 × 900),
   `--script=<actions.json>` (path relative to the repo root), `--headful`, `--keep-cache` (keep the
   Vite dependency cache, which each run otherwise deletes), `--base=project` (serve under
   `/project/`), `--dist` (check `dist/` through `vite preview` — `index.html`, `game.html`,
   `editor.html`, no level API; build first). After the wait the harness always saves
   `initial.png`, then runs the script. The action-script steps (`wait`,
   `key`, `press`, `eval`, `shot`, `fps`, `click`, `dblclick`, `move`, `mouse`, `drag`, `wheel`,
   `type`, `combo`, `goto`, `tab`) are documented in the file header. Page hooks:
   `window.__game`, `window.__editor`, `window.__luminati`, `window.__engine` — see
   [specs/AUTOMATION_API.md](../specs/AUTOMATION_API.md).
2. **Read the report.** The console summary lists page errors, console errors, warnings, failed
   requests and every `eval` result. **By default the exit code is 1 only for page errors**
   (uncaught exceptions, harness failures; 2 when no Chrome / Edge is found); console errors,
   warnings, failed requests and an `eval` that throws (stored as `evals[].error` in
   `report.json`) do not fail the run — you must read them. `--strict` makes any of them exit 1
   as well (a `Strict:` line lists why), for a page that should be clean. The goal is zero of each
   (level-normalisation warnings such as `[Luminati] …` are real findings).
3. **Look at the screenshots.** Open `.check/<out>/*.png` with the Read tool. A blank, black,
   magenta-checkered (unknown texture) or washed-out frame is a failure even with a clean report.
4. **Regression checks.** For anything that can touch rendering or level building: Emberfall plus
   the other shipped levels (fingerprint before/after — recipe 16), and the level round trip:

   ```bash
   node --input-type=module -e "
   import fs from 'node:fs';
   import { parseLevel, serializeLevel } from './src/engine/level/LevelFormat.js';
   for (const f of fs.readdirSync('public/levels').filter((n) => n.endsWith('.json'))) {
     const text = fs.readFileSync('public/levels/' + f, 'utf8');
     const { level, warnings } = parseLevel(text);
     console.log(f.padEnd(28), serializeLevel(level) === text ? 'byte-stable' : 'CHANGED', warnings.length ? warnings : '');
   }"
   ```

   If you changed the level format, catalog or generators, re-run the generators and confirm
   `git diff public/levels` shows only what you intended. Both generators reproduce their files
   byte for byte. To try them without touching the committed files:
   `node tools/make-starfall-vale.mjs --out=<scratch>/sv.json` (then compare, e.g. with
   `git hash-object`) and `node tools/make-sample-hamlet.mjs --check` (writes nothing; exit 0 when
   the file matches, else exit 1 saying whether the data or only the key order / formatting
   differs) or `--out=<scratch>/hamlet.json`.

   If you changed text the player reads (a level's, a campaign's, a story's, `dialogue.js`) or a
   place that shows it: `npm run i18n:keys` (every text keyed, 0 problems) and
   `npm run i18n:check` (only *changed* — an edited shipped line, the same key with other
   English — and *untranslated* — a new text — remain to translate:
   [TASK_PLAYBOOKS §26](TASK_PLAYBOOKS.md#26-translate-or-fix-content-text-with-the-worklist)), and
   the two content-text tours in `--lang=ja` and `--lang=zh`, which fail on any text shown
   untranslated ([TESTING_AND_VERIFICATION.md §8.5](../development/TESTING_AND_VERIFICATION.md#85-languages-and-fonts)).
   A change to the text keys' code: `npm run keys:test`, `npm run i18n:test`, `npm run story:test`.
5. **Type check.** `npm run typecheck` must report 0 errors in both programs (about a second
   each). It catches renamed or misspelled members, wrong shapes and arities in typed code — fix
   the cause, do not cast it away ([CONVENTIONS.md §3.1](../development/CONVENTIONS.md#31-the-type-check);
   recipe: [TASK_PLAYBOOKS §21](TASK_PLAYBOOKS.md#21-fix-a-failing-type-check)).
6. **Build.** `npm run build` (Vite multi-page build of `index.html` — the launcher, its list
   baked in — + `game.html` + `editor.html` into `dist/`; a few seconds). It must succeed. (To
   leave `dist/` alone, e.g. while another process uses it:
   `npx vite build --outDir <some temp dir> --emptyOutDir`.) The build is relative
   (`base: './'`); after touching a URL a page loads, `npm run check -- --dist --base=project`
   (it checks `index.html`, `game.html` and `editor.html`).
7. **Update the docs** you made stale — contract, module notes, `README.md`, the pages under
   `docs/`. Documentation is part of "done" in this project.

A task is not done while a sandbox or page shows an error, a screenshot looks wrong, a shipped
level changed unintentionally, the type check reports an error, or the build fails.

---

## 6. How earlier work was organised

The project was built between 2026-09-25 and 2026-09-27 by Claude Code orchestrating multi-agent
workflows (five requests: the engine + demo, the level editor, the 128 × 128 level,
`CLAUDE.md`, and this documentation). The pattern, which works well and is worth repeating for
large changes:

1. **Contract first.** The orchestrator wrote the shared foundation (`constants.js`,
   `utils/math.js`, `GlobalUniforms.js`, `PixelCanvas.js`, `Palette.js`), the harness and the
   binding contract (`ARCHITECTURE.md`; later `docs/contracts/LEVEL_EDITOR.md` together with
   `LevelFormat`, `ObjectCatalog`, `ObjectBuilder`, `LevelStorage` and `EditorState`) before any
   builder started.
2. **Parallel builders, one module each, each with its own sandbox page.** Builders could not
   rely on each other's unfinished modules, so every module got a standalone test page that
   stubs what it needs (hence `sandbox/`). "A module is not done until its sandbox renders
   correctly with zero errors."
3. **Independent auditors / reviewers.** Each builder was followed by an auditor; integrations by
   reviewers with different lenses (runtime, art, performance, gameplay / UX / data / explorer)
   using real key presses and mouse drags. Findings went to a fixer, then a final verifier
   re-ran every repro. Numbers: 18 agents for the engine modules, 57 findings on the Emberfall
   demo (43 applied), 53 on the editor (all addressed), 50 on Starfall Vale (all handled).
4. **Additive deviations, written down.** Where a builder deviated from the contract (e.g.
   `PCFShadowMap` instead of the removed `PCFSoftShadowMap`), it was recorded in
   the builder's notes (now retired; the verified module pages in
   [architecture/modules/](../architecture/modules/README.md) describe what the code does) instead
   of silently changed.

What remained open is in [KNOWN_ISSUES.md](KNOWN_ISSUES.md).

For a single agent the same discipline scales down: read the contract, change one module,
prove it in its sandbox, then integrate and run the regression checks.

The largest build so far, the cinematic campaign *Vanquish the Evil Dragon* (2026-10-15: five
surveys, a foundation, eleven builders, five reviewers, six fixers), refined the pattern — working
stubs for every name before the builders, per-owner registries, reviewers by lens, fixers who wrote
the code, every fix checked against the campaign's own beat list; its lessons are in
[CINEMATIC_CAMPAIGNS.md](CINEMATIC_CAMPAIGNS.md). A polish pass over finished work — the combat looks
of Vanquish's other three heroes (2026-10-21/22: master baselines and an adversarial critic per hero,
a foundation that moved the visuals behind hooks, three builders resumed as fixers, five review
lenses and a triage) — is in its
[§3.10](CINEMATIC_CAMPAIGNS.md#310-a-polish-pass-over-finished-work-the-heroes-combat-looks).
The second cinematic campaign, *The Bells of Evermere* (2026-10-22), followed the same pattern at
a larger scale: a contract written first ([contracts/EVERMERE_CAMPAIGN.md](../contracts/EVERMERE_CAMPAIGN.md):
the package map and file ownership in its §4), a foundation in which every new name ran as a stub
(per-owner registry modules, `Owners.js`), thirteen packages built in parallel git worktrees and
merged as each reported, an integration wave on the merged art, a seven-lens review triaged into
findings and decisions, and a fix round by every owner
([CINEMATIC_CAMPAIGNS.md §3.11](CINEMATIC_CAMPAIGNS.md#311-a-second-campaign-on-the-same-plan-the-bells-of-evermere)).
The sky city (2026-10-28) was a one-pass proof of concept on a smaller plan: eight read-only
surveys, a contract with the file ownership ([contracts/SKY_CITY.md](../contracts/SKY_CITY.md) §5)
and stand-ins for every kit function, eleven builders in one worktree by file ownership, then the
lead's integration and polish from screenshots — no review round, as the brief asked.

---

## 7. Environment facts

| Fact | Consequence |
| --- | --- |
| The commands in these docs are POSIX shell. On Windows they run in **Git Bash** (drive paths as `/c/…`); PowerShell works for most of them too | Use forward slashes and POSIX commands; quote paths. Git Bash (MSYS) rewrites path-like arguments to native programs (`--base=/project/` arrives as `--base=C:/Program Files/Git/project/`): prefix `MSYS_NO_PATHCONV=1`, or give the harness `--base=project`. |
| Node `^20.19` or `>=22.12` (Vite 8's requirement) with npm; every other tool is a dev dependency in `package.json` (Vite, puppeteer-core, TypeScript with `@types/three` and `@types/node` — the type check only) | `npm install` once; no global tools needed (`npm run typecheck` uses the local `tsc`). |
| The budgets' target is [the reference hardware](../architecture/PERFORMANCE.md#reference-hardware): a **GTX 1060-class GPU** at 1600 × 900 | Timings measured on other hardware are compared before / after on the same machine, with the GPU named; draw calls, lights and programs do not depend on the GPU. |
| `npm run check` launches a locally installed Chrome or Edge headless — it looks in the standard Windows install folders; elsewhere set `CHROME_PATH` — and asks for ANGLE's Direct3D 11 backend (`--use-angle=d3d11`; other systems use their default): it **renders on the real GPU** | Visual results and GPU timings are real, and depend on the machine: compare timings before / after on the same one ([the reference hardware](../architecture/PERFORMANCE.md#reference-hardware)). Other apps (and parallel runs) share the GPU, so averages are noisy: use `postfx.timingsMin` (best-case per stage), CPU timings and draw calls. |
| Headless frame rate is capped by the compositor at **~57–60 Hz** (a blank page measures the same) | fps says nothing about headroom. The engine clamps frame time to 1/20 s, so a slow machine makes the player walk slower in real time. |
| `npm run dev` serves 127.0.0.1:5173: `/` is the **launcher** (the list of campaigns and levels), `/game.html` the game, `/editor.html` the editor, `/sandbox/`, `/docs/` | Play from `game.html` (`?level=` / `?campaign=`). The launcher's list follows `public/` on every reload. |
| Each check starts its own Vite server on a port the system picks **with the level API active** | Scripts that save a level to the project folder really write `public/levels/<name>.json`. |
| Line endings: `.gitattributes` normalises to LF (`core.autocrlf=false`) | Tools that write CRLF (e.g. Python on Windows) produce noisy working-tree diffs; convert back to LF. |
| The harness hears nothing (headless Chrome has no audio output) | Audio is checked by state flags and offline analysis (loudness, spectra, timing); how the music sounds needs a person listening to rendered exports (KNOWN_ISSUES AUD-01, EVM-01). |

---

## 8. Git conventions

- Commit finished, verified changes (when work is split across parallel agents, the coordinating
  agent commits); never commit `.check/`, `dist/`, temporary levels or untracked levels and
  campaigns of your own.
- Commit messages so far: one summary line, often `Area: what changed; what else` (60–130
  characters in practice, e.g. *"Starfall Vale: apply 50 review findings; Starfall night event,
  sightline and light-pool fixes"*), optionally a blank line and a `-` bullet list or a short
  paragraph, then a blank line and the trailer that all 14 commits so far carry

  ```text
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  ```

  (follow the attribution rules of your own tool if they differ).
- Never skip hooks or rewrite history; prefer new commits over amends.
- LF line endings everywhere (see §7).

---

## 9. Where to find X

| Looking for | Where |
| --- | --- |
| Public engine API | [`src/engine/index.js`](../../src/engine/index.js) (barrel) · module references in [architecture/modules/](../architecture/modules/README.md) |
| Frame order / systems wiring | `Game.init` in [`src/game/Game.js`](../../src/game/Game.js) (lighting −10, game 0, audio 20, UI on `lateUpdate`, PostFX as render fn); `Engine` in [`core/Engine.js`](../../src/engine/core/Engine.js) |
| Shared shader uniforms | [`render/GlobalUniforms.js`](../../src/engine/render/GlobalUniforms.js) (`uTime`, `uNight`, `uWind`, `uWindStrength`, `uCameraYaw`, `uCameraPosition`, `uSunDirection`, `uSunColor`, `uFogColor`) |
| Key bindings | `DEFAULT_BINDINGS` in [`core/Input.js`](../../src/engine/core/Input.js); HUD legend `CONTROLS` in `Game.js`; editor shortcuts: command table in [`EditorApp.js`](../../src/editor/EditorApp.js) + each tool's `shortcut` |
| Day palette | `DEFAULT_KEYFRAMES` in [`lighting/LightingSystem.js`](../../src/engine/lighting/LightingSystem.js) + `KEYFRAME_OVERRIDES` in [`game/config.js`](../../src/game/config.js) |
| Game look (DOF, bloom, grade values) | `Game._tunePost` (the cinematic look of `?look=cinematic`: `CINEMATIC_LOOK` in [`game/CinematicLook.js`](../../src/game/CinematicLook.js), [design/CINEMATIC_LOOK.md](../design/CINEMATIC_LOOK.md)); weather offsets `WEATHER_PARAMS` in [`game/WeatherLook.js`](../../src/game/WeatherLook.js) (shared with the editor preview; blending in [`game/Weather.js`](../../src/game/Weather.js)) |
| Camera framing | `CAMERA` in `game/config.js`; per level `environment.camera` / `highGround` / `titleCamera`; by place the level's `vista` objects (camera vistas, below) |
| Time-of-day presets (T key) | `TIME_PRESETS` in `game/Weather.js` |
| Tile palette | `TILE_TYPES` in [`level/LevelFormat.js`](../../src/engine/level/LevelFormat.js) |
| Object types, inspector fields | `OBJECT_TYPES` in [`level/ObjectCatalog.js`](../../src/engine/level/ObjectCatalog.js) |
| Object → 3D build | `LevelObjectBuilder.build` in [`level/ObjectBuilder.js`](../../src/engine/level/ObjectBuilder.js) → `PropFactory` in [`world/Props.js`](../../src/engine/world/Props.js) → [`world/props/*`](../../src/engine/world/props/) |
| Light priority | `LIGHT_PRIORITY` in `ObjectBuilder.js` (campfire / hearth 0, wallTorch / light 1, lamppost 2, house 3) |
| Big-level budgets | `BIG_LEVEL_BATCHING` in [`game/World.js`](../../src/game/World.js) |
| Villager conversations | `CONVERSATIONS` (script ids) and `levelConversation` (plain dialogue + `action`) in [`game/dialogue.js`](../../src/game/dialogue.js) |
| NPC behaviours | `Npc.update` in [`game/Npc.js`](../../src/game/Npc.js); critter kinds `KINDS` in [`game/Critters.js`](../../src/game/Critters.js) |
| Forest border, outer scenery | [`game/Scenery.js`](../../src/game/Scenery.js) (`scatterForest`, `forestKindAreas`, `mergeTrees`, `buildOuterGround`) |
| Ground foliage | `buildGroundDetail` in [`game/GroundDetail.js`](../../src/game/GroundDetail.js) |
| Snow on the ground / roofs | [`game/SnowCover.js`](../../src/game/SnowCover.js) (`addSnowCover`, `snowCover.value`); `World.build` applies it to the terrain, outer ground, foliage and the merged static meshes whose material name matches `luminati:roof*` |
| Fog that starts in front of the camera | `installFogStart` in [`game/AtmosphereFog.js`](../../src/game/AtmosphereFog.js) (patches `THREE.ShaderChunk.fog_vertex` globally; game only); the start is the uniform `globalUniforms.uFogStart`, set per level by `Game._applyLevel` (`setFogStart`) |
| Dynamic resolution | [`game/ResolutionGovernor.js`](../../src/game/ResolutionGovernor.js) |
| Minimap / world map | [`ui/Minimap.js`](../../src/engine/ui/Minimap.js) + `renderLevelMap` in [`level/LevelMap.js`](../../src/engine/level/LevelMap.js); the pixel map art in [`ui/art/minimap.js`](../../src/engine/ui/art/minimap.js) |
| The pixel UI: scale, art, type, layout | [`ui/UiScale.js`](../../src/engine/ui/UiScale.js), [`ui/art/`](../../src/engine/ui/art/index.js), [`ui/layout/type.js`](../../src/engine/ui/layout/type.js), [`ui/layout/layout.js`](../../src/engine/ui/layout/layout.js); every component's recipe in [specs/PIXEL_UI.md §5](../specs/PIXEL_UI.md#5-component-recipes) |
| Languages, UI strings, translations, fonts | [`i18n/I18n.js`](../../src/engine/i18n/I18n.js) (`t()`), `i18n/strings/*.js` and `src/game/*/strings.js` (the UI tables), [`i18n/ContentText.js`](../../src/engine/i18n/ContentText.js) (`loc()`, `term()`, the misses), [`i18n/ContentKeys.js`](../../src/engine/i18n/ContentKeys.js) (the text keys: readers, tags, minting), [`i18n/TextKeys.js`](../../src/engine/i18n/TextKeys.js) (keys through edits; the editor's side in [`editor/textKeys.js`](../../src/editor/textKeys.js)), [`tools/i18n-keys.mjs`](../../tools/i18n-keys.mjs) (`npm run i18n:keys`), [`i18n/ContentStrings.js`](../../src/engine/i18n/ContentStrings.js) (the extractor), `public/i18n/<lang>/` (the content tables), [`tools/i18n-worklist.mjs`](../../tools/i18n-worklist.mjs) and [`tools/check-i18n.mjs`](../../tools/check-i18n.mjs) (translators' worklist and the checker; [TASK_PLAYBOOKS §26](TASK_PLAYBOOKS.md#26-translate-or-fix-content-text-with-the-worklist)), [`ui/FontLoader.js`](../../src/engine/ui/FontLoader.js); [specs/I18N.md](../specs/I18N.md), the names in [specs/I18N_GLOSSARY.md](../specs/I18N_GLOSSARY.md) |
| The story: scripts, events, conditions, cutscenes, presence, the journal | [`level/StoryScript.js`](../../src/engine/level/StoryScript.js) (the language; its conditions and names live in the small [`level/StoryCondition.js`](../../src/engine/level/StoryCondition.js), which is all every level loads), [`level/StoryChecks.js`](../../src/engine/level/StoryChecks.js), [`game/story/StoryRunner.js`](../../src/game/story/StoryRunner.js) (triggers, runs, commands, the camera director, walks, presence), [`game/story/StoryState.js`](../../src/game/story/StoryState.js), [`game/campaign/StoryFormat.js`](../../src/game/campaign/StoryFormat.js) (story files), `World.applyStory` (live groups), `LightPool.setHidden`, [`ui/Journal.js`](../../src/engine/ui/Journal.js); [specs/STORY_SCRIPT.md](../specs/STORY_SCRIPT.md) |
| Campaigns: travel, exits, story, saves | [`game/campaign/`](../../src/game/campaign/CampaignRuntime.js) (`CampaignRuntime.travel`, `arrival`, `setFlag`, `worldMap`; `CampaignState` saves), `Game.swapLevel` / `_buildLevel`, [`level/Travel.js`](../../src/engine/level/Travel.js) (exits, entrances, `when` / `unless`); [specs/CAMPAIGN_FORMAT.md](../specs/CAMPAIGN_FORMAT.md) |
| The launcher (the front page's list) | [`index.html`](../../index.html) + [`tools/vite-launcher.js`](../../tools/vite-launcher.js) (the list from `public/`, `transformIndexHtml`) + [`src/launcher/launcher.css`](../../src/launcher/launcher.css); check: `sandbox/launcher.json` |
| Level save / load | [`level/LevelStorage.js`](../../src/engine/level/LevelStorage.js) (browser slots `luminati.level.<slot>`, project API, files, `resolveLevelFromURL`) + [`tools/vite-level-api.js`](../../tools/vite-level-api.js) |
| Editor document & undo | [`editor/EditorState.js`](../../src/editor/EditorState.js) (`begin` / `commit` transactions) |
| Editor tools | [`editor/tools/index.js`](../../src/editor/tools/index.js) (`TOOLS`) + one file per tool |
| Editor 3D preview internals | [`editor/viewport3d/Viewport3D.js`](../../src/editor/viewport3d/Viewport3D.js), `ObjectPreview`, `TerrainPreview`, `ActorPreview`, `SceneryPreview` |
| Autosave / recovered copies | [`editor/autosave.js`](../../src/editor/autosave.js) |
| Harness | [`tools/check.mjs`](../../tools/check.mjs) (usage in its header) |
| Type check | [`tsconfig.json`](../../tsconfig.json), [`tools/tsconfig.json`](../../tools/tsconfig.json), [`tools/typecheck.mjs`](../../tools/typecheck.mjs); rules and the list of contract types: [CONVENTIONS.md §3.1](../development/CONVENTIONS.md#31-the-type-check) |
| Contract types | level document [`level/types.d.ts`](../../src/engine/level/types.d.ts) · `PropResult` in [`world/Props.js`](../../src/engine/world/Props.js) · combat [`combat/types.d.ts`](../../src/game/combat/types.d.ts) + `EnemyDef` in [`combat/defs.js`](../../src/game/combat/defs.js) · tools `Tool` / `PointerEv` in [`editor/tools/index.js`](../../src/editor/tools/index.js) · hooks `GameHooks` / `EditorHooks` / `LuminatiHooks` and [`src/globals.d.ts`](../../src/globals.d.ts) |
| Scripted checks | `sandbox/*.actions.json`, `sandbox/editor_shell.*.json`, `sandbox/editor3d.*.actions.json`, `sandbox/editor_perf*.json`, `sandbox/combat.*.json` (combat; the fixture level in `sandbox/combat_fixture.js`, the play-through bot in `sandbox/combat_play.js` — deterministic in fixed step, compare its `summary` / `digest`), `sandbox/combat_audio.actions.json` (the combat audio QA), `sandbox/launcher.json` (the launcher: `--page=index.html --query= --fps=0`); Vanquish the Evil Dragon's `sandbox/vanquish.*.json`, `combat.vq*.json`, `brutes.*`, `swarm.*`, `dragon.*`, `party.vq.*`, `combat.hero*`, the heroes' looks `combat.sword*` / `party.holy*` / `party.ice*` / `party.earth*` and `vq_vfx.stack*`, `arid.*`, `siege.*`, `story.cine*`, `vq_audio.json` (and `vq_audio.compare.json`, `vq_lazy.json`), `fix_*.json` ([TESTING_AND_VERIFICATION.md](../development/TESTING_AND_VERIFICATION.md)); The Bells of Evermere's `evermere.*.json`, `thaw.*`, `frozen_year.smoke.json`, `seasons.*`, `props_ev.*`, `combat.ev.*`, `bellwarden.*`, `foes_ev.*`, `guardians.*`, `gullet.*`, `king.*`, `ev_audio.json`, `ev_lazy.json` (their queries in [`CLAUDE.md`](../../CLAUDE.md)); the sky city's `sandbox/vista.json` (the camera vistas on Aurelis) and `sky_textures.json`; in Node `npm run vq:test`, `npm run ev:test` and `node tools/check-chunks.mjs` |
| Set pieces of Vanquish the Evil Dragon | the arid climate [`game/Climate.js`](../../src/game/Climate.js) (keyframes, dust) and [`pixel/textures/arid.js`](../../src/engine/pixel/textures/arid.js); crags [`world/props/Crags.js`](../../src/engine/world/props/Crags.js); fire / debris / garland [`world/props/SetPieces.js`](../../src/engine/world/props/SetPieces.js); the flame batch [`world/props/FlameBatch.js`](../../src/engine/world/props/FlameBatch.js) (`mergeFlames`, `World.flames`); damaged and burning houses [`world/props/House.js`](../../src/engine/world/props/House.js) + [`pixel/textures/buildings.js`](../../src/engine/pixel/textures/buildings.js); villagers' `panic` / `cower` / `dance` / `cheer` and barks `Npc.js` + [`game/siege/strings.js`](../../src/game/siege/strings.js); the festival sheet [`pixel/FestivalPoses.js`](../../src/engine/pixel/FestivalPoses.js) (`Game.posed`); the generator's set-piece colliders `setpieceColliders` in [`tools/lib/levelgen.mjs`](../../tools/lib/levelgen.mjs) |
| The dragon | the sky dragon [`combat/SkyDragon.js`](../../src/game/combat/SkyDragon.js) (volleys, the escape, `DragonShadow`); Vorthrax's brain [`combat/ai/dragon.js`](../../src/game/combat/ai/dragon.js) (its header is the moves table), stats [`combat/defs/dragon.js`](../../src/game/combat/defs/dragon.js), sheet [`pixel/monsters/dragon.js`](../../src/engine/pixel/monsters/dragon.js), frames `pixel/fx/dragonFx.js`, bursts `fx/presets/dragon.js`; the other set-piece kinds the same way (`defs/brutes.js`, `defs/swarm.js`, `ai/<kind>.js`, `monsters/<kind>.js`) |
| Cinematic story commands | `shot`: `CameraRig.setFraming` / `orbit` / `resetFraming` / `FRAMING_LIMITS` in [`core/CameraRig.js`](../../src/engine/core/CameraRig.js) and `StoryRunner`; `effect`: [`game/story/Effects.js`](../../src/game/story/Effects.js); `title` / `flash`: [`ui/TitleCard.js`](../../src/engine/ui/TitleCard.js), [`ui/ScreenFlash.js`](../../src/engine/ui/ScreenFlash.js) (z-order in `ui/story.css`); the end card [`ui/EndCard.js`](../../src/engine/ui/EndCard.js) |
| The swordmaster and the companion classes | `SWORD_SKILLS` / `PLAYER_KIT_RULES` in [`combat/rules.js`](../../src/game/combat/rules.js), `PlayerCombat`, the frames `pixel/fx/heroFx.js`; the cleric / ice mage / greatshield `KIT` in [`party/rules.js`](../../src/game/party/rules.js), `MemberCombat`, `pixel/fx/partyFx.js`; [PARTY.md §12](../specs/PARTY.md#12-the-heroes-of-vanquish-the-evil-dragon-party-package). Their combat looks (lazy, made only where the hero can fight — [`party/mayFight.js`](../../src/game/party/mayFight.js), the player's kit): [`combat/SwordmasterFx.js`](../../src/game/combat/SwordmasterFx.js) + `fx/SpectralBlades.js`, [`party/HolySpellFx.js`](../../src/game/party/HolySpellFx.js), [`party/IceSpellFx.js`](../../src/game/party/IceSpellFx.js) + `fx/IceCrystals.js` / `GroundFrost.js`, [`party/EarthSpellFx.js`](../../src/game/party/EarthSpellFx.js) + `fx/RockSpikes.js` / `WardDome.js`, their presets `fx/presets/{hero,holy,party,earth}.js`; the stages in `CombatSystem` (`combat.looks`) |
| Vanquish audio | the names (`MUSIC_TRACKS`, `VQ_SFX_NAMES`, `MUSIC_ROLE_SECTIONS`) in [`audio/AudioSystem.js`](../../src/engine/audio/AudioSystem.js); the `VQ_SOUNDS` recipes, crowd / blaze layers and the public surface in [`audio/VanquishAudio.js`](../../src/engine/audio/VanquishAudio.js), the scores and their voices in [`audio/vanquish/`](../../src/engine/audio/vanquish/Scores.js) (one lazy chunk); the crowd / blaze levels in [`game/AudioDirector.js`](../../src/game/AudioDirector.js); [modules/audio.md](../architecture/modules/audio.md) |
| Building a cinematic campaign or a big multi-agent feature (lessons, rules, checklists) | [ai/CINEMATIC_CAMPAIGNS.md](CINEMATIC_CAMPAIGNS.md); the short recipe [TASK_PLAYBOOKS §29](TASK_PLAYBOOKS.md#29-make-a-cinematic-campaign); the as-built contracts [contracts/DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md) and [contracts/EVERMERE_CAMPAIGN.md](../contracts/EVERMERE_CAMPAIGN.md) |
| The frozen year (frost, level states, the Thaw) | the shared state [`world/ThawField.js`](../../src/engine/world/ThawField.js) (`thawField`); the runtime [`game/thaw/LevelStates.js`](../../src/game/thaw/LevelStates.js) (`applyLevelStates`, `levelStatesChanged`, `game.envNow`), the patch, ice and falls [`game/thaw/ThawKit.js`](../../src/game/thaw/ThawKit.js), the front [`ThawFront.js`](../../src/game/thaw/ThawFront.js) and its one-shots `ThawFx.js`, the story's door `Frost.js`; the snow hold in [`game/Weather.js`](../../src/game/Weather.js) (`frostCover`, `snowHold`), `frost` in [`game/WeatherLook.js`](../../src/game/WeatherLook.js); the fields `normalizeSeasonEnv` in [`level/LevelFormat.js`](../../src/engine/level/LevelFormat.js); story groups by cell `World._frostCell`; the story's `thaw` / `toll` / `time` in `StoryRunner`; fixture [`sandbox/thaw.js`](../../sandbox/thaw.js) |
| Seasons and the aurora | [design/SEASONS_LOOK.md](../design/SEASONS_LOOK.md); the kit [`world/SeasonKit.js`](../../src/engine/world/SeasonKit.js) (`levelNeedsSeasonKit`) + `SeasonKitParts.js`, textures [`pixel/textures/seasons.js`](../../src/engine/pixel/textures/seasons.js), trees [`world/props/SeasonTrees.js`](../../src/engine/world/props/SeasonTrees.js), ground growth [`pixel/SeasonSprites.js`](../../src/engine/pixel/SeasonSprites.js) and `GroundDetail.js`, the border `Scenery.js`, the keyframes and the aurora's light [`game/season/SeasonLook.js`](../../src/game/season/SeasonLook.js) (via `Climate.js`), `uAurora` in [`lighting/Sky.js`](../../src/engine/lighting/Sky.js); fixture [`sandbox/seasons.js`](../../sandbox/seasons.js) |
| Evermere's props (belfries and their bells, ships, monuments, braziers, the smithy, icicles, ice) | [`world/props/Belfry.js`](../../src/engine/world/props/Belfry.js), [`Ships.js`](../../src/engine/world/props/Ships.js), [`Monuments.js`](../../src/engine/world/props/Monuments.js), [`Smithy.js`](../../src/engine/world/props/Smithy.js), the textures [`pixel/textures/evermereProps.js`](../../src/engine/pixel/textures/evermereProps.js); `PropResult.bell` / `warmth` → `world.bells` / `world.warmth`; fixture [`sandbox/props_ev.js`](../../sandbox/props_ev.js) |
| Evermere's foes and bosses | the pack registry [`combat/packs/index.js`](../../src/game/combat/packs/index.js) and its API [`packs/api.js`](../../src/game/combat/packs/api.js); [`packs/evermere/`](../../src/game/combat/packs/evermere/index.js) — one module per kind (its header is its moves table), `defs*.js`, `HushToll.js` (the Hush Bell's toll), `core.js` (the core's part, COMBAT.md §30); the sheets `pixel/monsters/<kind>.js`, frames `pixel/fx/ev*Fx.js`, presets `fx/presets/ev*.js`; fixtures `sandbox/combat_ev.js`, `foes_ev.js`, `guardians.js`, `gullet.js`, `king.js` |
| The bellwarden (Linnet's kit) | `BELL_SKILLS` / `PLAYER_KIT_RULES` in [`combat/rules.js`](../../src/game/combat/rules.js); the kit [`combat/kits/bellwarden.js`](../../src/game/combat/kits/bellwarden.js) (`BELL_RULES`: the hammer combo, marks, Peal, Toll, Carillon); the look [`combat/BellwardenFx.js`](../../src/game/combat/BellwardenFx.js) + [`fx/SpectralBells.js`](../../src/engine/fx/SpectralBells.js); the cast's parts [`pixel/CharacterKit.js`](../../src/engine/pixel/CharacterKit.js); fixture [`sandbox/bellwarden.js`](../../sandbox/bellwarden.js) |
| Evermere audio | the names (`EV_MUSIC_TRACKS`, `EV_SFX_NAMES`, `EV_AMBIENCE_LAYERS`) in [`audio/AudioSystem.js`](../../src/engine/audio/AudioSystem.js); the pack [`audio/EvermereAudio.js`](../../src/engine/audio/EvermereAudio.js) and [`audio/evermere/`](../../src/engine/audio/evermere/Scores.js) (Scores, Bells, Sounds); [modules/audio.md](../architecture/modules/audio.md); QA [`sandbox/ev_audio.js`](../../sandbox/ev_audio.js), `npm run ev:test` |
| The sky city (floating islands, the cloud sea and distant scenery, its architecture and magic, viaducts, balustrades, falls into the void) | the door [`world/SkyKit.js`](../../src/engine/world/SkyKit.js) (`skyOf`, `levelNeedsSkyKit`, `loadSkyKit`, `needSkyKit`) and the kit [`world/SkyKitParts.js`](../../src/engine/world/SkyKitParts.js) (`assembleSkyKit`); the builders in [`world/sky/`](../../src/engine/world/sky/Islands.js) — `Islands.js` (the undersides), `FloatingIsles.js`, `CloudSea.js` + `SkyScenery.js` (the cloud sea, distant islands and peaks), `Cathedral.js`, `Spires.js` and `Gothic.js`, `Civic.js`, `Decor.js`, `Magic.js`, `Viaduct.js`, `SkyFall.js`, `materials.js` (`skyMaterials`, `SKY_GLOW`), `GoldTrim.js` (the gold trims: `goldStrip`, `goldPath`, `goldBar`, `goldBand`, `GOLD_EDGE`), `Sheen.js` (the sky sheen, `GOLD_MARK`), `FloorReflections.js` with `GoldBounce.js` (the scene stage: the reflections, the crease, the warm bounce); textures [`pixel/textures/sky.js`](../../src/engine/pixel/textures/sky.js) (`SKY_TEXTURE_NAMES` in `textures/names.js`); `normalizeSkyEnv` in [`level/LevelFormat.js`](../../src/engine/level/LevelFormat.js); the palette [`game/sky/SkyLook.js`](../../src/game/sky/SkyLook.js) (via `Climate.js`); `World.undersides`, `skyScene`, `_skyFall`; the level checks' `skycityColliders` / `skycityVolumes` in [`tools/lib/levelgen.mjs`](../../tools/lib/levelgen.mjs); fixtures `sandbox/sky_props.js`, `sky_world.js`, `sky_textures.js`, `sky_gold.js` (`window.SKYGOLD`, the gold check) |
| Camera vistas (the dynamic camera) | [`game/CameraVistas.js`](../../src/game/CameraVistas.js) (`createCameraVistas`, `MAX_VISTAS`; made in `Game._applyLevel`, applied in `_updatePlayCamera`); `distanceScale`, `yawOffset`, `viewYaw`, `viewDistance` in [`core/CameraRig.js`](../../src/engine/core/CameraRig.js); the `vista` entry in `ObjectCatalog.js`; check `sandbox/vista.json` |
| Which generator covers a name | [`level/Owners.js`](../../src/engine/level/Owners.js) (`OWNED` — two owners, `evermere` and `skycity` —, `ownerOf`, `ownedElsewhere`) |
| Combat | [`src/game/combat/`](../../src/game/combat/CombatSystem.js) (`CombatSystem`, `PlayerCombat`, `Enemy` + `ai/*`, `rules.js`, `defs.js`, `Feel.js`), contract [contracts/COMBAT.md](../contracts/COMBAT.md), overview [GAME.md §15](../architecture/GAME.md#15-combat-combat-levels-only), hooks `window.__game.combat` ([AUTOMATION_API.md](../specs/AUTOMATION_API.md)) |
| Game automation hooks | `Game._exposeGlobal` (`window.__game`), `exposeHook` in [`src/main.js`](../../src/main.js) (`window.__luminati`) |

---

## 10. Before you start coding — checklist

- [ ] I read the rows of §2 for my task and the relevant [KNOWN_ISSUES.md](KNOWN_ISSUES.md) entries.
- [ ] I know which contract members I touch and that my change is additive.
- [ ] I know which sandbox / page proves my change and which regression checks apply (§5),
      and I will run `npm run typecheck`.
- [ ] I will not edit generated levels by hand, nor untracked levels I did not create.
- [ ] I will update the documentation I make stale.
