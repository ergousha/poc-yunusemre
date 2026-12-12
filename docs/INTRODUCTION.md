# Luminati — an introduction

> **2.5D pixel-art engine · three.js r186.** An open-source engine that puts pixel-art sprites in
> lit 3D dioramas with dynamic shadows and a tilt-shift depth of field, inspired by Square Enix's
> HD-2D games. This page is the tour; the full document index is [README.md](README.md).

![Hearthwick Square in Starfall Vale at golden hour: market stalls, a well and villagers on cobblestones, the foreground roofs and the far houses blurred by the tilt-shift depth of field.](assets/screenshots/starfall-hearthwick-golden-hour.jpg)

*Hearthwick Square, Starfall Vale, at golden hour — an unedited engine frame.*

Every texture, character sheet, particle, sound effect and song is **generated at runtime**: the
engine and the game load no image, model or audio file (only the UI fonts are fetched). The
repository ships the engine, a game that plays level files and campaigns, seven levels and four
campaigns to explore, and a **visual level editor** with a live diorama preview.

Plain JavaScript ES modules (type-checked through their JSDoc) · Vite · WebGL 2 · WebAudio ·
English, Japanese and Simplified Chinese.

## Choose your path

**Play.** Install once, start the dev server, then pick a campaign or a level on the launcher.

```bash
npm install
npm run dev
# http://127.0.0.1:5173/                      the launcher
# http://127.0.0.1:5173/game.html?level=starfall-vale
```

[Getting started](user/GETTING_STARTED.md) · [Playing the game](user/PLAYING_THE_GAME.md) ·
[Controls cheat sheet](user/shortcuts.html)

**Make a level.** Paint terrain, place houses and villagers, save into the project and play-test
with F5.

```text
# with npm run dev running
/editor.html?open=emberfall
/editor.html?new
```

[Level editor guide](user/LEVEL_EDITOR_GUIDE.md) · [Level format](specs/LEVEL_FORMAT.md) ·
[Object catalog](specs/OBJECT_CATALOG.md) · [Level design guide](design/LEVEL_DESIGN_GUIDE.md)

**Understand the code.** The engine modules, the render pipeline, the game's frame and the
editor's incremental 3D preview.

```text
src/engine/  the engine
src/game/    the game (combat, campaigns, the story, the party)
src/editor/  the level editor
```

[Architecture overview](architecture/OVERVIEW.md) · [Render pipeline](architecture/RENDER_PIPELINE.md) ·
[Module reference](architecture/modules/README.md) · [Diagrams](architecture/diagrams.html) ·
[Development workflow](development/DEVELOPMENT_WORKFLOW.md)

**Work with an AI coding assistant.** A briefing, the invariants that are easy to break, task
playbooks and known issues.

```bash
npm run check -- --page=game.html --query=autostart=1 --out=game
```

[Agent onboarding](ai/AGENT_ONBOARDING.md) · [Task playbooks](ai/TASK_PLAYBOOKS.md) ·
[Known issues](ai/KNOWN_ISSUES.md) · [CLAUDE.md](../CLAUDE.md)

## One engine, three front ends

The game and the editor load the same plain-JSON level files and build them with the same engine
code; the launcher in front lists them all.

```mermaid
flowchart TB
  L["The launcher — index.html<br/>every campaign and level, links into the game and the editor<br/>(written by tools/vite-launcher.js)"]
  G["The game<br/>game.html → src/main.js → src/game/"]
  E["The level editor<br/>editor.html → src/editor/"]
  S["Module sandboxes<br/>sandbox/*.html · tools/check.mjs"]
  D["Level files: luminati-level JSON<br/>public/levels/*.json · campaigns in public/campaigns/ · browser storage"]
  N["The engine — src/engine/<br/>core · audio · render · pixel · sprite · fx · lighting · world · level · ui · i18n"]
  B["three.js r186 · WebGL 2 · WebAudio · DOM overlay · Vite"]
  L --> G & E
  G --> D
  E --> D
  S --> N
  D --> N
  N --> B
```

The engine's modules share their per-frame state through `render/GlobalUniforms.js`; each has a
reference page: [core](architecture/modules/core.md) · [audio](architecture/modules/audio.md) ·
[render](architecture/modules/render.md) · [pixel](architecture/modules/pixel.md) ·
[sprite](architecture/modules/sprite.md) · [fx](architecture/modules/fx.md) ·
[lighting](architecture/modules/lighting.md) · [world](architecture/modules/world.md) ·
[level](architecture/modules/level.md) · [ui](architecture/modules/ui.md).
The [game](architecture/GAME.md) and the [editor](architecture/EDITOR.md) have their own.

## Features at a glance

Each heading links to its section of the [feature catalogue](features/FEATURES.md), which lists the
code path, the in-depth doc and the status of every feature.

| | |
| --- | --- |
| ![Two characters in a sharp focus band while lamps in the blurred foreground and background turn into bokeh discs](assets/screenshots/module-postfx-sandbox.jpg) | **[Tilt-shift diorama](features/FEATURES.md#rendering-and-post-processing)** — half-resolution golden-angle bokeh with highlight scatter, soft-knee bloom, ACES tone mapping and a live display grade; an optional [cinematic look](design/CINEMATIC_LOOK.md). `src/engine/render/` |
| ![Two villagers lit by a campfire in a flower meadow at dusk](assets/screenshots/emberfall-campfire-dusk.jpg) | **[A 24-hour light](features/FEATURES.md#lighting-and-time-of-day)** — keyframes from pink dawn to blue night, sun and moon shadows, flickering lanterns, glowing windows and god rays. `src/engine/lighting/` |
| ![Rain streaks and blowing autumn leaves over a grove with a footbridge](assets/screenshots/emberfall-grove-rain.jpg) | **[Weather](features/FEATURES.md#weather)** — clear, rain and snow blend light, fog, wind and grade; snow settles on the ground, the grass and the roofs. `src/game/Weather.js` |
| ![Generated character sprite sheets: traveler, swordsman, merchant and cleric in four directions](assets/screenshots/module-character-sprites.jpg) | **[Procedural pixel art](features/FEATURES.md#pixel-art-generation)** — world textures with normal maps, character presets, creatures, prop sprites, enemy sheets and a combat effects atlas, all painted by code at runtime. `src/engine/pixel/` |
| ![A gallery lot of procedural props: houses with different roofs, trees, a windmill, a market stall, a bridge and a well](assets/screenshots/module-props-gallery.jpg) | **[A world of tiles and props](features/FEATURES.md#world-building)** — terrain with cliffs and stairs, houses, trees, windmills, bridges and fences, merged into a few dozen draw calls. `src/engine/world/` |
| ![Stepped waterfalls with mist and foam falling between grassy terraces](assets/screenshots/starfall-three-sisters-falls.jpg) | **[Water and falls](features/FEATURES.md#water)** — flow-mapped pixel ripples, shore foam, depth tint and HDR glints, and waterfalls that churn into their pools. `src/engine/world/Water.js` |
| ![A lake at night with a blue glow and rising lights off the end of a pier](assets/screenshots/starfall-lake-night.jpg) | **[Particles and atmosphere](features/FEATURES.md#particles-and-atmosphere)** — GPU presets at one draw call per emitter: fireflies, embers, smoke, leaves, petals, mist, rain, snow and sparkles. `src/engine/fx/` |
| ![The pixel-art dialogue window with Elder Maren's portrait and name plate over the village square](assets/screenshots/emberfall-dialogue.jpg) | **[Villagers and dialogue](features/FEATURES.md#gameplay)** — villagers wander, stand at posts, perform and chase; dialogue types out with the speaker's portrait and choices. `src/game/` |
| ![The Emberfall title screen in Japanese, in gilded pixel type, with the language row](assets/screenshots/emberfall-title-ja.jpg) | **[Pixel UI in three languages](specs/PIXEL_UI.md)** — every frame, gem and keycap painted as pixel art at whole device pixels, and the whole game in English, Japanese and Simplified Chinese ([I18N](specs/I18N.md)). `src/engine/ui/` |
| ![The world map overlay of Starfall Vale with region names and a legend](assets/screenshots/starfall-world-map.jpg) | **[Built for big worlds](features/FEATURES.md#big-level-systems)** — a light pool, k-d batching, box culling and shadow proxies for 128 × 128 levels, plus a pixel-art minimap and world map on every level. |
| ![The level editor with a live 3D preview, a textured 2D map, the inspector and the outliner](assets/screenshots/editor-split-view.jpg) | **[Visual level editor](features/FEATURES.md#level-editor)** — a live 3D diorama preview beside a textured 2D map, tools, an inspector, undo, autosave and one-key play-testing. `src/editor/` |
| ![A fight in the Bramble Ruins: goblins close in on the traveler, with damage numbers, enemy health bars and the combat HUD](assets/screenshots/cinderwatch-ruins-fight.jpg) | **[Real-time combat](features/FEATURES.md#combat)** — a combo with hit-stop, a dodge roll with a perfect-dodge slow motion, skills and lock-on; telegraphed enemy attacks, loot, levels, waystones, chests and bosses; companions who fight beside you. It exists only on levels with enemies. `src/game/combat/` · [COMBAT.md](contracts/COMBAT.md) |
| ![A cutscene at the Wolf Ford: the bridge just built, in letterbox, with the line in the dialog window](assets/screenshots/ferrymans-lantern-bridge-built.jpg) | **[The story as data](specs/STORY_SCRIPT.md)** — a small line-based story language: conversations that branch, conditions, items, gold and quests in a journal, triggered events, directed cutscenes, objects that come and go while the player watches; [campaigns](specs/CAMPAIGN_FORMAT.md) join levels into one story. `src/game/story/` |
| | **[The sky city](features/FEATURES.md#the-sky-city--aurelis)** — islands of white marble and gold floating over a sea of clouds: shard-rock undersides, viaducts and falls into the void, polished gold and mirror floors, and camera vistas that open the grand views; a lazily loaded kit that no other level downloads. `src/engine/world/sky/` · [SKY_CITY.md](contracts/SKY_CITY.md) |
| | **[Procedural audio](features/FEATURES.md#audio-and-music)** — music, sound effects and ambience synthesised with WebAudio, including each cinematic campaign's own orchestral score. `src/engine/audio/` |
| | **[Headless verification](features/FEATURES.md#tooling)** — a harness that drives Chrome on the real GPU with scripted keys, mouse drags and screenshots, plus module sandboxes. `tools/check.mjs` · `sandbox/` |

## Levels and campaigns

All of them are ordinary files in `public/levels/` and `public/campaigns/`: the game plays them and
the editor opens them. Play one with the query shown, on the dev server or in a build — or pick it
on the launcher.

| | Level | |
| --- | --- | --- |
| ![The Emberfall title screen over the live village](assets/screenshots/emberfall-title.jpg) | **[Emberfall](design/levels/emberfall.md)** — *Riverside Village* · 48 × 40, 8 villagers | A dense village at golden hour, with Windmill Hill, two waterfalls, a river with bridges, a farm and an autumn grove. The default level: `game.html` |
| ![The Starfall Vale title screen over the fishing hamlet and its piers](assets/screenshots/starfall-title.jpg) | **[Starfall Vale](design/levels/starfall-vale.md)** — *Where the Stars Come Home* · 128 × 128, 29 villagers | The night of the Starfall Festival across a whole vale, from a market town to an observatory, a lake and a hidden glade. `?level=starfall-vale` |
| ![The Gildhaven title screen](assets/screenshots/gildhaven-title.jpg) | **[Gildhaven](design/levels/gildhaven.md)** — *Market Day on the River Gild* · 128 × 128, 68 villagers | A walled river town on fair day: High Town and its abbey on a terrace, a waterfall into the river, a market square on the water, quays, three bridges, a harbour and Fairfield's stage outside the gate. `?level=gildhaven` |
| ![Brightwater Crossing at golden hour: a signpost dialog beside a campfire and cottages](assets/screenshots/brightwater-golden-hour.jpg) | **[Brightwater Crossing](design/levels/brightwater-crossing.md)** — *A Riverside Hamlet* · 36 × 28, 4 villagers | Built only through the editor's UI: a hill with a windmill, falls into a plunge pool, a square with an inn and a farm. `?level=brightwater-crossing` |
| | **[Willowmere](design/levels/sample-hamlet.md)** — *A Hamlet by the Pond* · 28 × 22, 3 villagers | The compact sample level: a green with a well, three cottages, a firefly pond and a raised orchard terrace. `?level=sample-hamlet` |
| ![The Cinderwatch Pass title screen over the Hollow Mire](assets/screenshots/cinderwatch-title.jpg) | **[Cinderwatch Pass](design/levels/cinderwatch-pass.md)** — *Where the Old Fires Wake* · 96 × 120, combat | The ARPG level: a camp, a glade of slimes, the ruins or the mire, a quarry and the boss Cinderheart in its caldera. Three villagers join your party, and the pass is balanced for that party of four. `?level=cinderwatch-pass` |
| | **[Aurelis](design/levels/aurelis.md)** — *The City Above the Clouds* · 128 × 128, 46 citizens | The sky city, a peaceful proof of concept ([SKY_CITY.md](contracts/SKY_CITY.md)): eight islands floating over a sea of clouds, the Cathedral of the Dawn Halo, nine viaducts and eighteen falls into the void, the city's grand views opened by camera vistas; in English only. `?level=aurelis` |

| | Campaign | |
| --- | --- | --- |
| ![The Wolf Ford on the Mill Road with the mended bridge across the river](assets/screenshots/ferrymans-lantern-wolf-ford.jpg) | **[The Ferryman's Lantern](design/campaigns/ferrymans-lantern.md)** | The demo campaign: a village, a road and its ford, a quarry with combat and a cellar, played in one page — seams, doors, story flags, a second chapter at dusk, saved games and a campaign world map. `?campaign=ferrymans-lantern` |
| ![The taproom of the Emberfall inn](assets/screenshots/emberfall-interiors-taproom.jpg) | **[Emberfall — Open Doors](design/campaigns/emberfall-interiors.md)** | Emberfall with a furnished room behind every door, and the floors above the inn, the windmill and the barn. `?campaign=emberfall-interiors` |
| | **[Vanquish the Evil Dragon](design/campaigns/vanquish-the-evil-dragon.md)** | A cinematic campaign: a village burning at noon under a dragon's shadow, the climb through swarm waves at golden hour, the dragon in its lair and the bonfire festival at night, every cutscene directed with set-piece commands. `?campaign=vanquish-the-evil-dragon` |
| | **[The Bells of Evermere](design/campaigns/bells-of-evermere.md)** | A cinematic campaign about a year that stopped: a town frozen at the blue hour, three regions held in their seasons and woken by their bells as the Thaw rolls over the land, an ice citadel under the aurora, four guardians and the first spring. `?campaign=bells-of-evermere` |

## Gallery

Every image is an unedited frame captured by the headless harness on
[the reference hardware](architecture/PERFORMANCE.md#reference-hardware). The Emberfall frames were captured before the HUD's minimap existed.

**Starfall Vale**

| | | |
| --- | --- | --- |
| ![Hearthwick Square at golden hour](assets/screenshots/starfall-hearthwick-golden-hour.jpg) Hearthwick Square · golden hour | ![Hearthwick at night, lit by the light pool](assets/screenshots/starfall-hearthwick-night.jpg) Hearthwick · night | ![The Three Sisters falls on Mount Lumen](assets/screenshots/starfall-three-sisters-falls.jpg) The Three Sisters · Mount Lumen |
| ![The Lumen Observatory](assets/screenshots/starfall-observatory.jpg) The Lumen Observatory | ![Lake Mirrormere on the Starfall night](assets/screenshots/starfall-lake-night.jpg) Lake Mirrormere · the Starfall night | ![The Hidden Glade in the Emberwood](assets/screenshots/starfall-hidden-glade.jpg) The Hidden Glade · Emberwood |
| ![The Troupe Camp in the Meadowlands at night](assets/screenshots/starfall-troupe-camp-night.jpg) The Troupe Camp · night | ![Talking to Master Casimir Vey](assets/screenshots/starfall-dialogue.jpg) Master Casimir Vey · dialogue | ![The world map of Starfall Vale](assets/screenshots/starfall-world-map.jpg) World map · N / Tab |

**Emberfall**

| | | |
| --- | --- | --- |
| ![The village square on arrival at golden hour](assets/screenshots/emberfall-golden-hour.jpg) Village Square · golden hour | ![Windmill Hill at dawn](assets/screenshots/emberfall-dawn-plateau.jpg) Windmill Hill · dawn | ![The area banner for Windmill Hill](assets/screenshots/emberfall-area-banner.jpg) Area banner |
| ![The village square at night](assets/screenshots/emberfall-plaza-night.jpg) Village Square · night | ![The village square in snow at midday](assets/screenshots/emberfall-snow.jpg) Village Square · snow | ![Talking to Elder Maren in Chinese](assets/screenshots/emberfall-dialogue-zh.jpg) Elder Maren · in Chinese |

**Gildhaven, Brightwater Crossing and Emberfall — Open Doors**

| | | |
| --- | --- | --- |
| ![Gildhaven's market square](assets/screenshots/gildhaven-market-square.jpg) Gildhaven · market square | ![The King's Bridge in Gildhaven at night](assets/screenshots/gildhaven-kingsbridge-night.jpg) Gildhaven · the King's Bridge at night | ![Gildhaven's south gate at dusk](assets/screenshots/gildhaven-south-gate-dusk.jpg) Gildhaven · the south gate at dusk |
| ![Brightwater Square at night](assets/screenshots/brightwater-night.jpg) Brightwater Square · night | ![The elder's cottage, furnished](assets/screenshots/emberfall-interiors-elder-cottage.jpg) Open Doors · the elder's cottage | ![The windmill's floor inside](assets/screenshots/emberfall-interiors-windmill.jpg) Open Doors · the windmill |

**Cinderwatch Pass and The Ferryman's Lantern**

| | | |
| --- | --- | --- |
| ![The Waystone Camp with the combat HUD at rest](assets/screenshots/cinderwatch-camp.jpg) Waystone Camp · the combat HUD | ![Cinderheart, the boss bar and a magma pool](assets/screenshots/cinderwatch-boss.jpg) Cinderheart · the boss | ![Sela fighting beside the player](assets/screenshots/cinderwatch-sela-fight.jpg) A companion in the fight |
| ![The ford cutscene, a story event](assets/screenshots/ferrymans-lantern-ford-cutscene.jpg) The ford · a story event | ![The journal with quests and items](assets/screenshots/ferrymans-lantern-journal.jpg) The journal | ![Chapter two at dusk: lanterns home](assets/screenshots/ferrymans-lantern-lanterns-home.jpg) Lanterns Home · chapter two |

**The level editor and the module sandboxes**

| | | |
| --- | --- | --- |
| ![The editor's 3D preview with the game camera and post effects](assets/screenshots/editor-3d-preview-postfx.jpg) 3D preview · game camera and post FX | ![The editor's textured top-down 2D map](assets/screenshots/editor-2d-map.jpg) 2D map | ![The inspector showing a villager's dialogue](assets/screenshots/editor-inspector-npc.jpg) Inspector · a villager's dialogue |
| ![The place tool's ghost preview](assets/screenshots/editor-placing.jpg) Place tool · ghost preview | ![Enemy groups: the boss arena and its gate in the editor](assets/screenshots/editor-combat-boss-arena.jpg) Enemy groups · the boss arena | ![The PostFX sandbox](assets/screenshots/module-postfx-sandbox.jpg) PostFX sandbox · `sandbox/postfx.html` |

## Where to go next

- **[README.md](README.md)** — every document, which one is the source of truth for what, and
  reading paths for players, level makers, engine developers and AI assistants.
- **[Glossary](GLOSSARY.md)** — the project's vocabulary, including the words with two meanings.
- **[ARCHITECTURE.md](../ARCHITECTURE.md)** — the binding engine contract: the visual target, the
  conventions and the module APIs; the other binding contracts are listed in
  [contracts/README.md](contracts/README.md).
- **[The project README](../README.md)** — features, controls, the editor workflow and performance
  numbers.
- **[LICENSE](../LICENSE)** — MIT.
