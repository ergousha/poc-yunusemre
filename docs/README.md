# Luminati documentation

> **Purpose.** The index of Luminati's documentation: what the project is, every document with a
> one-line summary, reading paths for four kinds of reader, and which document is the source of
> truth for which question. Start here (or with the illustrated [introduction](INTRODUCTION.md)).
>
> **Audience.** Everyone: players, level designers, engine and tool developers, and AI agents
> starting a fresh session.
>
> **Source of truth.** The code — [`src/`](../src/), [`tools/`](../tools/),
> [`sandbox/`](../sandbox/), [`public/levels/`](../public/levels/) — and the three binding
> contracts, [`ARCHITECTURE.md`](../ARCHITECTURE.md),
> [`contracts/LEVEL_EDITOR.md`](contracts/LEVEL_EDITOR.md) and
> [`contracts/COMBAT.md`](contracts/COMBAT.md) (the ARPG combat, added 2026-09-28). Every document below was checked
> against the code on 2026-09-27; where a document and the code disagree, the code wins.
>
> **Related.** [Root README](../README.md) (features, controls, performance at a glance) ·
> [`CLAUDE.md`](../CLAUDE.md) (short guidance for Claude Code) · [Glossary](GLOSSARY.md)

![Starfall Vale — the Three Sisters falls on Mount Lumen at 17:24, golden hour: terraced pixel-art meadows, cascading falls with spray, wooden bridges and the tilt-shift blur of a roof in the foreground; the location plate top left, the clock and the minimap top right](assets/screenshots/starfall-three-sisters-falls.jpg)

**Luminati** is a 2.5D pixel-art engine inspired by Square Enix's HD-2D games, built on three.js r186
with plain JavaScript ES modules: pixel-art sprites and textures standing in a lit, shadowed,
tilt-shift-blurred 3D diorama, with a 24-hour lighting palette, weather, particles, god rays,
procedural music and a gilded pixel-art UI. **Everything is generated at runtime** — textures,
character sheets, props, sounds and music; the engine ships no image or audio files. Three front
ends share the engine: a demo **game** that plays `luminati-level` JSON files (six shipped levels,
from the 28 × 22 hamlet Willowmere to the 128 × 128 Starfall Vale and town of Gildhaven, including **Cinderwatch Pass**,
the one level with real-time ARPG combat; beside them the sky city *Aurelis*, a 128 × 128 proof of
concept) and four demo **campaigns** — stories of several
levels, among them the cinematic *Vanquish the Evil Dragon* and *The Bells of Evermere* —, a visual **level editor** with a live diorama preview, and
standalone **sandbox** pages that test one module each. The site's front page is the **launcher**: a
plain list of every campaign and level with links into the game and the editor. There is no test
runner: a headless-Chrome **harness** (`npm run check`) is how changes are verified, and
`npm run typecheck` checks the JavaScript against its JSDoc types (`tsc`, no `.ts` files).

---

## Contents

- [Quick start](#quick-start)
- [Reading paths](#reading-paths)
- [The documentation tree](#the-documentation-tree)
- [Which document is the source of truth for what](#which-document-is-the-source-of-truth-for-what)
- [Keeping the docs correct](#keeping-the-docs-correct)

---

## Quick start

```bash
npm install
npm run dev          # http://127.0.0.1:5173/ (launcher) · /game.html (game) · /editor.html (level editor) · /sandbox/
npm run check -- --page=game.html --query=autostart=1 --out=demo --wait=6000    # headless check
npm run typecheck    # type-check the JavaScript through its JSDoc (0 errors expected)
npm run docs:check   # validate every link, image and anchor in the docs
npm run level:check -- brightwater-crossing   # the generators' level checks on any level file
```

Details: [user/GETTING_STARTED.md](user/GETTING_STARTED.md).

---

## Reading paths

### (a) I want to play

1. [user/GETTING_STARTED.md](user/GETTING_STARTED.md) — install, `npm run dev`, the URLs and
   `?level=` parameters, troubleshooting.
2. [user/PLAYING_THE_GAME.md](user/PLAYING_THE_GAME.md) — controls (keyboard and mouse), the HUD
   and maps, talking, time and weather, photo mode, the levels, guided tours of Emberfall and
   Starfall Vale, combat on Cinderwatch Pass, the campaigns (the swordmaster's and the bellwarden's
   keys among them), and the three languages (English, 日本語, 中文).
3. [user/shortcuts.html](user/shortcuts.html) — a printable one-page cheat-sheet of every key.
4. Curious what you are looking at? [features/FEATURES.md](features/FEATURES.md) and the
   [introduction](INTRODUCTION.md).

### (b) I want to build levels

1. [user/GETTING_STARTED.md](user/GETTING_STARTED.md) — run the dev server (the editor can save
   into the project only under `npm run dev`).
2. [user/LEVEL_EDITOR_GUIDE.md](user/LEVEL_EDITOR_GUIDE.md) — the editor manual, with a
   15-minute tutorial ("Thistledown").
3. [design/LEVEL_DESIGN_GUIDE.md](design/LEVEL_DESIGN_GUIDE.md) — rules learned the hard way: the
   camera looks north, cliffs vs steps, bridges, water, light budgets, density, regions, islands
   over the void.
4. [specs/OBJECT_CATALOG.md](specs/OBJECT_CATALOG.md) — every object type and field, dialogue
   syntax, villager actions and behaviours.
5. The shipped levels as worked examples: [Willowmere](design/levels/sample-hamlet.md) (small,
   scripted), [Brightwater Crossing](design/levels/brightwater-crossing.md) (built in the editor),
   [Emberfall](design/levels/emberfall.md) (the reference village),
   [Starfall Vale](design/levels/starfall-vale.md) (128 × 128, generated),
   [Gildhaven](design/levels/gildhaven.md) (a 128 × 128 town, generated),
   [Cinderwatch Pass](design/levels/cinderwatch-pass.md) (96 × 120, generated, combat),
   [Aurelis](design/levels/aurelis.md) (a 128 × 128 sky city, generated: floating islands,
   viaducts, falls into the void, camera vistas — a proof of concept).
   A story of several levels: [specs/CAMPAIGN_FORMAT.md](specs/CAMPAIGN_FORMAT.md), its story
   language [specs/STORY_SCRIPT.md](specs/STORY_SCRIPT.md) and the demo campaigns
   [The Ferryman's Lantern](design/campaigns/ferrymans-lantern.md) and
   [Emberfall — Open Doors](design/campaigns/emberfall-interiors.md) (rooms behind every door) and
   [Vanquish the Evil Dragon](design/campaigns/vanquish-the-evil-dragon.md) (a cinematic campaign:
   set pieces, directed cutscenes) and
   [The Bells of Evermere](design/campaigns/bells-of-evermere.md) (the second cinematic campaign:
   a frozen valley, a thaw front per bell). The set pieces any level may use: the arid world
   [design/ARID_LOOK.md](design/ARID_LOOK.md), burning houses, fire and festivals
   [design/SIEGE_AND_FESTIVAL.md](design/SIEGE_AND_FESTIVAL.md), the seasons, the aurora and the
   frozen year's snow [design/SEASONS_LOOK.md](design/SEASONS_LOOK.md), the sky city's floating
   islands, cloud sea, white-and-gold architecture, magic and camera vistas
   [contracts/SKY_CITY.md](contracts/SKY_CITY.md).
6. Writing levels by hand or with a script: [specs/LEVEL_FORMAT.md](specs/LEVEL_FORMAT.md) and
   [specs/LEVEL_STORAGE_API.md](specs/LEVEL_STORAGE_API.md).
7. The look you are designing for: [design/VISUAL_DESIGN.md](design/VISUAL_DESIGN.md) (the film look
   of `?look=cinematic`: [design/CINEMATIC_LOOK.md](design/CINEMATIC_LOOK.md); combat effects:
   [design/COMBAT_VFX.md](design/COMBAT_VFX.md)).

### (c) I want to extend the engine, the game or the editor

1. [architecture/OVERVIEW.md](architecture/OVERVIEW.md) — programs, layering rules, the frame
   loop, shared uniforms, the level pipeline, where state lives. The same in pictures:
   [architecture/diagrams.html](architecture/diagrams.html).
2. [development/DEVELOPMENT_WORKFLOW.md](development/DEVELOPMENT_WORKFLOW.md) and
   [development/CONVENTIONS.md](development/CONVENTIONS.md) — the daily loop, sandbox-first work,
   regression practice, code conventions and the JSDoc type check.
3. The area you are changing:
   - engine modules — [architecture/modules/README.md](architecture/modules/README.md) (index of
     `core`, `audio`, `render`, `pixel`, `sprite`, `fx`, `lighting`, `world`, `level`, `ui`);
   - rendering — [architecture/RENDER_PIPELINE.md](architecture/RENDER_PIPELINE.md);
   - the game — [architecture/GAME.md](architecture/GAME.md); its combat —
     [contracts/COMBAT.md](contracts/COMBAT.md) (binding) and [GAME.md §15](architecture/GAME.md#15-combat-combat-levels-only);
   - the editor — [architecture/EDITOR.md](architecture/EDITOR.md);
   - speed — [architecture/PERFORMANCE.md](architecture/PERFORMANCE.md).
4. [contracts/README.md](contracts/README.md) — what is binding, and the additive rule for
   changing a contract ([`ARCHITECTURE.md`](../ARCHITECTURE.md),
   [contracts/LEVEL_EDITOR.md](contracts/LEVEL_EDITOR.md), [contracts/COMBAT.md](contracts/COMBAT.md));
   the campaigns' build contracts ([DRAGON_CAMPAIGN.md](contracts/DRAGON_CAMPAIGN.md),
   [EVERMERE_CAMPAIGN.md](contracts/EVERMERE_CAMPAIGN.md)) before you change what a campaign brought,
   and the sky city's ([SKY_CITY.md](contracts/SKY_CITY.md)) before you change its kit or the
   camera vistas.
5. [ai/TASK_PLAYBOOKS.md](ai/TASK_PLAYBOOKS.md) — step-by-step recipes (new object type, tile,
   particle preset, post effect, texture, character, NPC action, input action, UI component,
   editor tool, level field, generator, dependency upgrade, enemy kind, combat tuning, campaigns,
   stories, translations and display sites, a Vanquish score or instrument, a combat effect or a
   hero's look…); they are just as useful to humans.
6. [development/TESTING_AND_VERIFICATION.md](development/TESTING_AND_VERIFICATION.md) and
   [specs/AUTOMATION_API.md](specs/AUTOMATION_API.md) — how to prove a change works.
7. Before you start: [ai/KNOWN_ISSUES.md](ai/KNOWN_ISSUES.md); for the *why*: the reasons given in
   [development/CONVENTIONS.md](development/CONVENTIONS.md) and in each contract.

### (d) I am an AI agent starting a fresh session

1. **[ai/AGENT_ONBOARDING.md](ai/AGENT_ONBOARDING.md) — read it first, completely.** It gives the
   20 golden rules (light count, shader warm-up, determinism, byte-stable levels, the big-level
   path, the type check, untrusted level names…), the repository map, the verification loop and a "where to find X" index.
2. [ai/KNOWN_ISSUES.md](ai/KNOWN_ISSUES.md) — the "most important gotchas" list at the top, then
   the section for your area.
3. [ai/TASK_PLAYBOOKS.md](ai/TASK_PLAYBOOKS.md) — the recipe for your task, if there is one.
4. The canonical reference for the area (see the [source-of-truth table](#which-document-is-the-source-of-truth-for-what)),
   then the code it names.
5. [specs/AUTOMATION_API.md](specs/AUTOMATION_API.md) — `window.__game`, `window.__editor`, the
   harness steps; [development/TESTING_AND_VERIFICATION.md](development/TESTING_AND_VERIFICATION.md)
   for the regression checks to run before you finish.
6. When you change behaviour, update the canonical doc and [ai/KNOWN_ISSUES.md](ai/KNOWN_ISSUES.md),
   then run `npm run docs:check`.

---

## The documentation tree

Every file, with what it is for. Documents marked **binding** are contracts; everything else
describes the code.

- **[README.md](README.md)** — this index.
- **[INTRODUCTION.md](INTRODUCTION.md)** — the illustrated tour: reading paths, how the parts fit
  together, the features with screenshots, every level and campaign, a gallery.
- **[GLOSSARY.md](GLOSSARY.md)** — the project's vocabulary, including the words with two meanings
  (*level*, *emitter*, *light*, *marker*…) and the combat terms (hit-stop, telegraph, attack token…).
- **`assets/screenshots/`** — 35 curated JPEG captures used by the docs (game, combat, editor,
  sandboxes).
- **game/** — full game design documents built on top of the `poc-yunusemre` PoC and Luminati engine
  - [README.md](game/README.md) — index of the full game's GDD and scenario documents.
  - [tasavvuf_oyun_tasarim_sablonu.md](game/tasavvuf_oyun_tasarim_sablonu.md) — Master Game Design Document (GDD v0.5): spiritual vision, ontological 4-layer architecture, scoreless tezkiye system, 4 Kapı 40 Makam structure, and Luminati engine modules.
  - [scenarios/salik_senaryo_bolum0_ve_amaki_hayal_sahneleri.md](game/scenarios/salik_senaryo_bolum0_ve_amaki_hayal_sahneleri.md) — Chapter 0 (Prologue) and 3 playable *A'mâk-ı Hayâl*-inspired scenes.
- **ai/** — for AI agents (and humans who want the fast tour)
  - [AGENT_ONBOARDING.md](ai/AGENT_ONBOARDING.md) — start here: what Luminati is, the 10-minute
    orientation, repository map, golden rules, verification loop, environment and git facts.
  - [TASK_PLAYBOOKS.md](ai/TASK_PLAYBOOKS.md) — 31 recipes for recurring changes, with the files to
    touch, gotchas and how to verify; tested harness snippets.
  - [CINEMATIC_CAMPAIGNS.md](ai/CINEMATIC_CAMPAIGNS.md) — building a cinematic campaign (or any big
    multi-agent feature): the lessons of *Vanquish the Evil Dragon* as rules with the defect each
    prevents and how to check it — planning, orchestration, directing cutscenes, set pieces, balance,
    audio, the bundle, languages, verification; checklists and a pitfalls table.
  - [KNOWN_ISSUES.md](ai/KNOWN_ISSUES.md) — every known limitation, open issue and trap by area,
    with status and suggested direction; documentation discrepancies; stale code comments.
- **user/** — for players and level designers
  - [GETTING_STARTED.md](user/GETTING_STARTED.md) — requirements, install, dev server, the launcher
    and URL parameters, build and deploy, troubleshooting.
  - [PLAYING_THE_GAME.md](user/PLAYING_THE_GAME.md) — the player's guide: controls, HUD, dialogue,
    time and weather, photo mode, debug panel, the levels and guided tours.
  - [LEVEL_EDITOR_GUIDE.md](user/LEVEL_EDITOR_GUIDE.md) — the editor manual: views, tools,
    palettes, inspector, saving, autosave, play-test, a tutorial and the editor's limits.
  - [shortcuts.html](user/shortcuts.html) — printable keyboard and mouse cheat-sheet for the game
    and the editor.
- **features/**
  - [FEATURES.md](features/FEATURES.md) — the feature catalogue: every capability by area, with
    its code, its canonical doc and a status; counts at a glance; what Luminati does not do.
- **specs/** — normative references for data and interfaces
  - [LEVEL_FORMAT.md](specs/LEVEL_FORMAT.md) — the `luminati-level` v1 file, field by field:
    terrain, heights and walkability, stairs, water, environment, spawn, normalisation, validation,
    byte-stable serialisation, a complete example.
  - [OBJECT_CATALOG.md](specs/OBJECT_CATALOG.md) — the 65 object types: fields, defaults, what the
    game builds, lights and priorities, villagers, critters, particle areas, regions, campaign
    exits and entrances, the story fields, the set pieces (fire, debris, crags, garlands, the sky
    dragon), [The Bells of Evermere's](specs/OBJECT_CATALOG.md#the-bells-of-evermere) belfries,
    ships, monuments and smithy, [the sky city's](specs/OBJECT_CATALOG.md#the-sky-city-aurelis)
    architecture, magic, floating islets and camera vistas.
  - [INPUT_AND_CONTROLS.md](specs/INPUT_AND_CONTROLS.md) — input actions and default bindings, the
    game's per-state behaviour, the editor's shortcuts and key dispatch order.
  - [AUTOMATION_API.md](specs/AUTOMATION_API.md) — page globals (`__game`, `__luminati`,
    `__engine`, `__editor`), query parameters, the harness CLI and every action-script step,
    recipes.
  - [LEVEL_STORAGE_API.md](specs/LEVEL_STORAGE_API.md) — `LevelStorage`, browser slots and keys,
    autosave and recovery, the dev-server REST API (campaign routes included), URL resolution, file
    import / export, security notes.
  - [CAMPAIGN_FORMAT.md](specs/CAMPAIGN_FORMAT.md) — campaigns, stories of several levels: the
    campaign folder and `campaign.json`, exits and entrances, the campaign plane and seams, story
    flags, conditions and chapters, switching levels in the game, saved games, the editor, the
    checks.
  - [STORY_SCRIPT.md](specs/STORY_SCRIPT.md) — the story: conditions, the script language and its
    commands, `event` objects and triggers, talk scripts and actors, story files (items, quests,
    actors, start presets), runs, cutscenes, live presence, the journal, saves, checks and tests.
  - [PARTY.md](specs/PARTY.md) — the party: villagers who join the player, the follow, companions
    in combat and their rules (presets, fields, classes), the tactics panel, the story's `party`
    commands, saves, the Cinderwatch demo (Ilse, Rook and Sela).
  - [PIXEL_UI.md](specs/PIXEL_UI.md) — the pixel UI after mockup G (the UI's contract and, with
    the code, its reference): the art scale (`--px`, `--fpx`, small screens), the art kit and type
    roles with their API, the root, every component's recipe with sizes in art px, the interfaces
    between components and callers, where the code departed from the mockup.
  - [I18N.md](specs/I18N.md) — the languages (English, Japanese, Simplified Chinese): choosing one,
    UI string tables and who registers them, content text translated at display (text keys held
    in the data as GUIDs and kept through edits, `loc()` / `term()`, the tables in `public/i18n/`,
    extraction, the checker, the key tool, the worklist and PO exchange, the tours), the fonts
    (Google first, else `dist/`; the aliases and the pixel glyphs).
  - [I18N_GLOSSARY.md](specs/I18N_GLOSSARY.md) — every name and term of the shipped levels and
    campaigns in Japanese and Chinese, the translators' style notes and the UI vocabulary.
- **architecture/** — how the code is built
  - [OVERVIEW.md](architecture/OVERVIEW.md) — the big picture: system context, dependency rules,
    module map, frame loop, shared uniforms, level pipeline, editor data flow, units, colour
    management, startup, state, invariants.
  - [RENDER_PIPELINE.md](architecture/RENDER_PIPELINE.md) — renderer setup, scene composition,
    shader patches, shadows, the 24-hour lighting model, PostFX passes and settings, warm-up.
  - [PERFORMANCE.md](architecture/PERFORMANCE.md) — budgets, measurements (Emberfall, Starfall Vale,
    the editor), every scalability mechanism, how to measure, known limits.
  - [GAME.md](architecture/GAME.md) — the game: boot, loading, modes, frame order,
    interaction and dialogue, camera, world building, player, villagers, critters, weather, audio
    director, resolution governor, how a campaign switches levels (`swapLevel`), and the sky city's
    look and camera vistas.
  - [EDITOR.md](architecture/EDITOR.md) — the level editor: `EditorApp`, `EditorState` and
    transactions, the tool interface, the 2D map, the 3D viewport and its incremental rebuilds,
    save / autosave / play-test, keeping the preview in sync with the game.
  - [diagrams.html](architecture/diagrams.html) — six hand-drawn figures: module dependencies, the
    frame loop, the render pipeline, the level build, editor data flow, light-pool assignment.
  - **modules/** — the canonical per-module engine reference
    - [README.md](architecture/modules/README.md) — index of the engine areas, dependency diagram,
      the full public API of `src/engine/index.js`, sandbox pages.
    - [core.md](architecture/modules/core.md) — `Engine`, `Input`, `CameraRig` (with the camera
      vistas' view extras), `EventEmitter`, constants, seeded math.
    - [audio.md](architecture/modules/audio.md) — `AudioSystem`: procedural sfx, ambience layers,
      music.
    - [render.md](architecture/modules/render.md) — `PostFX`, the post shaders, `GlobalUniforms`.
    - [pixel.md](architecture/modules/pixel.md) — `PixelCanvas`, `Palette`, `TextureLibrary` (46
      textures), `CharacterSprites` (14 presets, 4 creatures), `PropSprites` (23 kinds).
    - [sprite.md](architecture/modules/sprite.md) — `Sprite3D`, `SpriteManager`, `Foliage`,
      `BlobBatch`.
    - [fx.md](architecture/modules/fx.md) — `Particles` (12 presets) and `GodRays`.
    - [lighting.md](architecture/modules/lighting.md) — `LightingSystem` (13 keyframes),
      `LightPool`, `Sky`.
    - [world.md](architecture/modules/world.md) — `TileMap`, `Water`, `PropFactory` and
      `props/*`, `SpatialSplit`, `ShadowCasters`, the sky city's kit.
    - [level.md](architecture/modules/level.md) — `LevelFormat`, `ObjectCatalog`, `ObjectBuilder`,
      `LevelStorage`, `LevelMap`.
    - [ui.md](architecture/modules/ui.md) — the DOM overlay: dialog, banner, title, HUD, minimap and
      world map, prompt, fader, debug panel, `ui.css`.
- **design/** — the look and the levels
  - [VISUAL_DESIGN.md](design/VISUAL_DESIGN.md) — what makes up the 2.5D pixel-art look and where every part of the
    look is set: pixel density, palette, sprites, camera, post values, lighting, weather, UI.
  - [CINEMATIC_LOOK.md](design/CINEMATIC_LOOK.md) — the film look of `game.html?look=cinematic`:
    its ingredients and why, how the post stack makes it, its cost, tuning.
  - [ARID_LOOK.md](design/ARID_LOOK.md) — the arid world (`environment.climate: "arid"`): its
    textures and legend recipes, trees, ground foliage, rocks and crags, the climate's sky and dust,
    the arid border; cost and checks.
  - [SIEGE_AND_FESTIVAL.md](design/SIEGE_AND_FESTIVAL.md) — burning villages and festivals: the
    building textures, damaged and burning houses, the instanced flame batch, fire / debris /
    garland set pieces, villagers who panic, cower, dance and cheer (barks, the festival sheet);
    budgets and checks.
  - [SEASONS_LOOK.md](design/SEASONS_LOOK.md) — the seasons of *The Bells of Evermere*
    (`environment.season`, the lazy season kit): how a level gets them, the season textures and
    legend recipes, the season trees, ground growth and crops (`foliage.cropAreas`), the border and
    outer scenery, the season keyframes, the aurora, snow against the lens streaks
    (`streakThreshold`) and the cost; its checks and open points.
  - [COMBAT_VFX.md](design/COMBAT_VFX.md) — combat visual effects: why they are cut-out, the tools
    (FX quads, soft and the opt-in halo, glow texels, 3D crystals, swords, rock spikes and a ward
    dome, ground frost, spell lights, the gust, the atlas), the techniques and the numbers that worked, the pitfalls measured on the ice
    mage's spells and then on the other three heroes' looks (the swordmaster's, the cleric's, the
    greatshield's: 2026-10-22), how to judge an effect, a checklist.
  - [LEVEL_DESIGN_GUIDE.md](design/LEVEL_DESIGN_GUIDE.md) — level design rules with the reason and
    the check behind each; a pre-ship checklist.
  - **levels/** — one design document per shipped level
    - [emberfall.md](design/levels/emberfall.md) — Emberfall, the 48 × 40 reference village (the
      default level).
    - [starfall-vale.md](design/levels/starfall-vale.md) — Starfall Vale, the generated 128 × 128
      showcase.
    - [brightwater-crossing.md](design/levels/brightwater-crossing.md) — Brightwater Crossing, the
      36 × 28 hamlet built entirely in the editor.
    - [sample-hamlet.md](design/levels/sample-hamlet.md) — Willowmere, the small scripted sample
      level.
    - [cinderwatch-pass.md](design/levels/cinderwatch-pass.md) — Cinderwatch Pass, the generated
      96 × 120 combat level (camp, glade, two branches, quarry, the Cinderheart boss; three
      companions who join, balanced for a party of four).
    - [gildhaven.md](design/levels/gildhaven.md) — Gildhaven, the generated 128 × 128 walled river
      town on fair day (68 villagers; how its streets are spaced for the north-looking camera).
    - [aurelis.md](design/levels/aurelis.md) — Aurelis, the generated 128 × 128 sky city (the proof
      of concept of [SKY_CITY.md](contracts/SKY_CITY.md)): its islands, viaducts and falls into the
      void, what hangs under the islands, the camera vistas, people, how it was made, the tour, how
      to change it safely, known limits.
  - **campaigns/** — one design document per shipped campaign
    - [ferrymans-lantern.md](design/campaigns/ferrymans-lantern.md) — The Ferryman's Lantern, the
      generated demo campaign: four places, seams, a locked door, a combat level, two chapters.
    - [emberfall-interiors.md](design/campaigns/emberfall-interiors.md) — Emberfall — Open Doors,
      the generated rooms demo: Emberfall's map with a furnished room behind every door, upper
      floors, the furniture and its placement, measured travel times.
    - [vanquish-the-evil-dragon.md](design/campaigns/vanquish-the-evil-dragon.md) — Vanquish the
      Evil Dragon, the generated cinematic campaign: the story in three chapters, Sunhallow, the
      Wyrmspine and the festival, the packs and waves, its scripted checks and measurements.
    - [bells-of-evermere.md](design/campaigns/bells-of-evermere.md) — The Bells of Evermere, the
      generated second cinematic campaign: how to run and check it (the start presets, its suites),
      the story as built (the prologue, the hub between the chapters, the epilogue, the toll shot),
      the forge, Evermere and its spring, measurements, writing and translators' notes, how to
      change it safely, known limits.
- **development/** — working on the repository
  - [DEVELOPMENT_WORKFLOW.md](development/DEVELOPMENT_WORKFLOW.md) — setup, layout, running and
    building, sandbox-first work, levels, regression practice, git and Windows notes, how the
    multi-agent build was organised.
  - [TESTING_AND_VERIFICATION.md](development/TESTING_AND_VERIFICATION.md) — the harness in depth,
    action scripts, sandboxes, the type check and what it catches, measuring performance, visual
    regression, pre-commit checklist.
  - [CONVENTIONS.md](development/CONVENTIONS.md) — the code conventions and the reasons for them,
    including the JSDoc typing rules, the type check and where the contract types live (§3.1).
- **contracts/** — binding documents and the campaigns' build contracts
  - [README.md](contracts/README.md) — what is binding, precedence, how to change a contract,
    known differences between the contracts and the code.
  - [LEVEL_EDITOR.md](contracts/LEVEL_EDITOR.md) — **binding**: level format, object catalog,
    builder, storage, editor architecture, tool interface, UX, performance design.
  - [COMBAT.md](contracts/COMBAT.md) — **binding**: the ARPG combat — per-level enabling, controls,
    player rules, enemies and the boss, runtime interfaces, sprites, VFX, audio, UI, the combat
    catalog types, Cinderwatch Pass, budgets, tests, and the deviations recorded at integration;
    §29 the set pieces of Vanquish the Evil Dragon; §30 the combat core of The Bells of Evermere
    (lazy enemy packs, the arena by its def, adds as a list, resonance marks, submerged, a hazard
    pulse with safe zones, releases).
  - [DRAGON_CAMPAIGN.md](contracts/DRAGON_CAMPAIGN.md) — the build contract of *Vanquish the Evil
    Dragon* (as built): the experience, the story beats, the levels, every new name and format,
    the packages and their files, the invariants, the deviations, where each part is documented.
  - [EVERMERE_CAMPAIGN.md](contracts/EVERMERE_CAMPAIGN.md) — the build contract of *The Bells of
    Evermere*: the experience and the story bible (§1–§2), the levels, the packages and their files,
    every new format and name (frost, level states, seasons, the object types, the enemy kinds, the
    bellwarden, the story commands, tracks and sounds, `Owners.js`), the interfaces, the invariants,
    the limits and numeric targets, the deviations. After the build the code and the per-feature
    docs are the truth; it keeps the decisions and the package map.
  - [SKY_CITY.md](contracts/SKY_CITY.md) — the build contract of the sky city, the proof of concept
    *Aurelis*: the brief and the art direction, what the camera sees, every new name and format (the
    owner `skycity`, the 14 types, the bridge / fence / waterfall extensions, `environment.sky`, the
    sky textures, `vista`), the packages and their files, the interfaces (the kit's door and parts
    table, materials, floating props, the camera vistas), the invariants, the level plan, the
    deviations, the look pass (§12), the materials-and-light pass (§13: the sky sheen on the gold
    and marble, PostFX's scene stage and the floor reflections, the scene-alpha mask, the haze, the
    sky city's own plants) and the gilding pass (§14: twice the gold in bold rim-normalled trims,
    the polished amber gold, the marble's crease and the warm bounce keyed on the gold's mark). With
    the code it is the reference for the sky kit and the vistas.

Outside `docs/`: the root [`README.md`](../README.md) (features, controls, performance),
[`ARCHITECTURE.md`](../ARCHITECTURE.md) (**binding** engine contract: the visual target,
conventions, module APIs), [`LICENSE`](../LICENSE) (MIT) and [`CLAUDE.md`](../CLAUDE.md) (concise guidance loaded by
Claude Code and other AI coding assistants).

---

## Which document is the source of truth for what

The code is always the final truth. For each question, this is the document written against the
code that answers it — link to it rather than repeating it.

| Question | Canonical document | Binding contract / code |
| --- | --- | --- |
| How do I install, run, build, deploy? | [user/GETTING_STARTED.md](user/GETTING_STARTED.md) | [`package.json`](../package.json), [`vite.config.js`](../vite.config.js) |
| What are the controls? | [user/PLAYING_THE_GAME.md](user/PLAYING_THE_GAME.md) (players), [specs/INPUT_AND_CONTROLS.md](specs/INPUT_AND_CONTROLS.md) (normative) | `DEFAULT_BINDINGS` in [`Input.js`](../src/engine/core/Input.js) |
| How do I use the level editor? | [user/LEVEL_EDITOR_GUIDE.md](user/LEVEL_EDITOR_GUIDE.md) | [`src/editor/`](../src/editor/EditorApp.js) |
| What can Luminati do, and where is it implemented? | [features/FEATURES.md](features/FEATURES.md) | — |
| How does combat work (rules, enemies, boss, APIs)? | [contracts/COMBAT.md](contracts/COMBAT.md), [architecture/GAME.md §15](architecture/GAME.md#15-combat-combat-levels-only) | [`src/game/combat/`](../src/game/combat/CombatSystem.js) |
| What is in a level file? | [specs/LEVEL_FORMAT.md](specs/LEVEL_FORMAT.md) | [contracts/LEVEL_EDITOR.md](contracts/LEVEL_EDITOR.md) §1, [`LevelFormat.js`](../src/engine/level/LevelFormat.js) |
| Which object types exist, with which fields? | [specs/OBJECT_CATALOG.md](specs/OBJECT_CATALOG.md) | [contracts/LEVEL_EDITOR.md](contracts/LEVEL_EDITOR.md) §2, [`ObjectCatalog.js`](../src/engine/level/ObjectCatalog.js) |
| How do several levels make one story (campaigns, exits, saves)? | [specs/CAMPAIGN_FORMAT.md](specs/CAMPAIGN_FORMAT.md) | [`src/game/campaign/`](../src/game/campaign/CampaignRuntime.js), [`Travel.js`](../src/engine/level/Travel.js) |
| How do I write dialogue, events, quests and cutscenes? | [specs/STORY_SCRIPT.md](specs/STORY_SCRIPT.md) | [`StoryScript.js`](../src/engine/level/StoryScript.js), [`src/game/story/`](../src/game/story/StoryRunner.js) |
| How do companions join, follow and fight (the party)? | [specs/PARTY.md](specs/PARTY.md) | [`PartyRules.js`](../src/engine/level/PartyRules.js), [`src/game/party/`](../src/game/party/Party.js) |
| How is the UI drawn (scale, art, type, components)? | [specs/PIXEL_UI.md](specs/PIXEL_UI.md), [architecture/modules/ui.md](architecture/modules/ui.md) | [`src/engine/ui/`](../src/engine/ui/UI.js) (`UiScale.js`, `art/`, `layout/`) |
| How do languages, translations and fonts work? | [specs/I18N.md](specs/I18N.md), [specs/I18N_GLOSSARY.md](specs/I18N_GLOSSARY.md) (names and terms) | [`src/engine/i18n/`](../src/engine/i18n/I18n.js) (the keys: [`ContentKeys.js`](../src/engine/i18n/ContentKeys.js), [`TextKeys.js`](../src/engine/i18n/TextKeys.js)), [`public/i18n/`](../public/i18n/index.json), [`tools/i18n-keys.mjs`](../tools/i18n-keys.mjs), [`FontLoader.js`](../src/engine/ui/FontLoader.js) |
| Where are levels stored; the dev-server API? | [specs/LEVEL_STORAGE_API.md](specs/LEVEL_STORAGE_API.md) | [contracts/LEVEL_EDITOR.md](contracts/LEVEL_EDITOR.md) §4, [`LevelStorage.js`](../src/engine/level/LevelStorage.js), [`vite-level-api.js`](../tools/vite-level-api.js) |
| How do I script or test the game and the editor? | [specs/AUTOMATION_API.md](specs/AUTOMATION_API.md), [development/TESTING_AND_VERIFICATION.md](development/TESTING_AND_VERIFICATION.md) | [`tools/check.mjs`](../tools/check.mjs) |
| What does engine module X expose? | [architecture/modules/](architecture/modules/README.md) | [`ARCHITECTURE.md`](../ARCHITECTURE.md) §4, [`src/engine/index.js`](../src/engine/index.js) |
| How do the pieces fit together; what runs each frame? | [architecture/OVERVIEW.md](architecture/OVERVIEW.md) | [`Engine.js`](../src/engine/core/Engine.js), [`Game.js`](../src/game/Game.js) |
| How is a frame rendered; shaders; lighting? | [architecture/RENDER_PIPELINE.md](architecture/RENDER_PIPELINE.md) | [`PostFX.js`](../src/engine/render/PostFX.js), [`LightingSystem.js`](../src/engine/lighting/LightingSystem.js) |
| How fast is it, and what keeps it fast? | [architecture/PERFORMANCE.md](architecture/PERFORMANCE.md) | [`ARCHITECTURE.md`](../ARCHITECTURE.md) §1 (budgets), `BIG_LEVEL_BATCHING` in [`World.js`](../src/game/World.js) |
| How does the game work? | [architecture/GAME.md](architecture/GAME.md) | [`src/game/`](../src/game/Game.js), [`src/main.js`](../src/main.js) |
| How does the editor work? | [architecture/EDITOR.md](architecture/EDITOR.md) | [contracts/LEVEL_EDITOR.md](contracts/LEVEL_EDITOR.md) §6–§9 |
| What makes the cinematic look, and how do I tune it? | [design/CINEMATIC_LOOK.md](design/CINEMATIC_LOOK.md) | [`src/game/CinematicLook.js`](../src/game/CinematicLook.js), `settings.cinematic` in [`PostFX.js`](../src/engine/render/PostFX.js) |
| How do I make a combat effect look good (glow, light, staging, blowout, readability)? | [design/COMBAT_VFX.md](design/COMBAT_VFX.md), [ai/TASK_PLAYBOOKS.md §31](ai/TASK_PLAYBOOKS.md#31-improve-or-add-a-combat-effect) | [`FxQuads.js`](../src/engine/fx/FxQuads.js), [`IceSpellFx.js`](../src/game/party/IceSpellFx.js) (the worked example) and the other heroes' looks ([`SwordmasterFx.js`](../src/game/combat/SwordmasterFx.js), [`HolySpellFx.js`](../src/game/party/HolySpellFx.js), [`EarthSpellFx.js`](../src/game/party/EarthSpellFx.js)), [contracts/COMBAT.md §10–§11](contracts/COMBAT.md#10-sprites) |
| Why does the scene look the way it does; which constant sets what? | [design/VISUAL_DESIGN.md](design/VISUAL_DESIGN.md) | [`ARCHITECTURE.md`](../ARCHITECTURE.md) §1, [`src/game/config.js`](../src/game/config.js) |
| How should I lay out a level? | [design/LEVEL_DESIGN_GUIDE.md](design/LEVEL_DESIGN_GUIDE.md) | the validators in [`make-starfall-vale.mjs`](../tools/make-starfall-vale.mjs), `validateLevel` |
| What is in level X and how do I change it safely? | [design/levels/](design/levels/emberfall.md) | [`public/levels/`](../public/levels/) and its generator |
| What is in campaign X and how do I change it safely? | [design/campaigns/](design/campaigns/vanquish-the-evil-dragon.md) | `public/campaigns/<name>/` and its generator |
| How do the set pieces work (the arid world, burning houses, fire, festivals, the sky dragon)? | [design/ARID_LOOK.md](design/ARID_LOOK.md), [design/SIEGE_AND_FESTIVAL.md](design/SIEGE_AND_FESTIVAL.md), [contracts/COMBAT.md §29](contracts/COMBAT.md#29-vanquish-the-evil-dragon) | [contracts/DRAGON_CAMPAIGN.md](contracts/DRAGON_CAMPAIGN.md) (as built), [`Climate.js`](../src/game/Climate.js), [`SetPieces.js`](../src/engine/world/props/SetPieces.js), [`SkyDragon.js`](../src/game/combat/SkyDragon.js) |
| How do the frozen year and the seasons work (frost, level states, the Thaw, seasons, the aurora, belfries and bells)? | [design/SEASONS_LOOK.md](design/SEASONS_LOOK.md) (the look), [design/campaigns/bells-of-evermere.md](design/campaigns/bells-of-evermere.md) (how the campaign uses them) | [contracts/EVERMERE_CAMPAIGN.md](contracts/EVERMERE_CAMPAIGN.md) §5–§8 (formats, features, interfaces, invariants), [`ThawField.js`](../src/engine/world/ThawField.js), [`src/game/thaw/`](../src/game/thaw/LevelStates.js), [`SeasonKit.js`](../src/engine/world/SeasonKit.js), [`SeasonLook.js`](../src/game/season/SeasonLook.js), [`Owners.js`](../src/engine/level/Owners.js) |
| How do The Bells of Evermere's foes, bosses and hero fight (the enemy pack, the bellwarden)? | [contracts/COMBAT.md §30](contracts/COMBAT.md#30-the-bells-of-evermere) (the core's additions), the pack modules' headers (each kind's moves) | [contracts/EVERMERE_CAMPAIGN.md](contracts/EVERMERE_CAMPAIGN.md) §5.4–§5.5, §6.4–§6.7, [`packs/evermere/`](../src/game/combat/packs/evermere/index.js), [`kits/bellwarden.js`](../src/game/combat/kits/bellwarden.js), [`BellwardenFx.js`](../src/game/combat/BellwardenFx.js) |
| How does the sky city work (floating islands and their undersides, the cloud sea and distant scenery, its architecture and magic, viaducts, balustrades and falls into the void, camera vistas, the polished gold and marble, the gold trims, the mirror floors, its light and plants)? | [contracts/SKY_CITY.md](contracts/SKY_CITY.md) (the formats, interfaces and invariants; §11 the deviations; §13 the sheen, the floor reflections and the light; §14 the gilding: the gold trims, the polished gold, the gold's mark in the scene alpha, the crease and the warm bounce), [modules/world.md §4.7](architecture/modules/world.md#47-the-sky-kit-the-sky-city) (the kit as built), [GAME.md §3.15](architecture/GAME.md#315-the-sky-city-the-sky-look-and-camera-vistas) (the look and the vistas in the game), [design/levels/aurelis.md](design/levels/aurelis.md) (how Aurelis uses them) | [`SkyKit.js`](../src/engine/world/SkyKit.js) + [`SkyKitParts.js`](../src/engine/world/SkyKitParts.js), [`src/engine/world/sky/`](../src/engine/world/sky/Islands.js), [`textures/sky.js`](../src/engine/pixel/textures/sky.js), [`SkyLook.js`](../src/game/sky/SkyLook.js), [`CameraVistas.js`](../src/game/CameraVistas.js), [`Sheen.js`](../src/engine/world/sky/Sheen.js), [`FloorReflections.js`](../src/engine/world/sky/FloorReflections.js), [`GoldTrim.js`](../src/engine/world/sky/GoldTrim.js), [`GoldBounce.js`](../src/engine/world/sky/GoldBounce.js), [`Plants.js`](../src/engine/world/sky/Plants.js), [`make-aurelis.mjs`](../tools/make-aurelis.mjs), [`sandbox/sky_gold.js`](../sandbox/sky_gold.js) |
| How do I make change Y safely? | [ai/TASK_PLAYBOOKS.md](ai/TASK_PLAYBOOKS.md) | — |
| How do I build a cinematic campaign or a big multi-agent feature (lessons, checklists)? | [ai/CINEMATIC_CAMPAIGNS.md](ai/CINEMATIC_CAMPAIGNS.md) | [contracts/DRAGON_CAMPAIGN.md](contracts/DRAGON_CAMPAIGN.md) and [contracts/EVERMERE_CAMPAIGN.md](contracts/EVERMERE_CAMPAIGN.md) (what was built), the code |
| What is broken, limited or a trap? | [ai/KNOWN_ISSUES.md](ai/KNOWN_ISSUES.md) | — |
| Which code conventions apply? | [development/CONVENTIONS.md](development/CONVENTIONS.md) | [`ARCHITECTURE.md`](../ARCHITECTURE.md) §2 |
| How is the JavaScript type-checked; where are the contract types? | [development/CONVENTIONS.md §3.1](development/CONVENTIONS.md#31-the-type-check) | [`tsconfig.json`](../tsconfig.json), [`level/types.d.ts`](../src/engine/level/types.d.ts), [`combat/types.d.ts`](../src/game/combat/types.d.ts), [`globals.d.ts`](../src/globals.d.ts) |
| How do I work day to day; git; Windows? | [development/DEVELOPMENT_WORKFLOW.md](development/DEVELOPMENT_WORKFLOW.md) | — |
| What may I change in a contract, and how? | [contracts/README.md](contracts/README.md) | [`ARCHITECTURE.md`](../ARCHITECTURE.md), [contracts/LEVEL_EDITOR.md](contracts/LEVEL_EDITOR.md) |
| What does a term mean? | [GLOSSARY.md](GLOSSARY.md) | — |

---

## Keeping the docs correct

- **Every document starts with a header block** — purpose, audience, source of truth (the code it
  describes), related docs. Keep it when you edit; give a new document one.
- **Link, don't duplicate.** Each topic has one canonical document (the table above); other
  documents summarise in a sentence and link to it.
- **Refer to code by relative path and symbol name**, never by line number
  (`[TileMap.js](../src/engine/world/TileMap.js)` `move`).
- **The code wins.** When a document and the code disagree, fix the document; if the document is
  a binding contract, change it only additively ([contracts/README.md](contracts/README.md)) and
  record the difference in [ai/KNOWN_ISSUES.md](ai/KNOWN_ISSUES.md#documentation-discrepancies).
- **Contracts have typed copies.** The level format, the combat interfaces, the tool interface and
  the automation hooks are also declared as types the code is checked against
  ([development/CONVENTIONS.md §3.1](development/CONVENTIONS.md#31-the-type-check)); those types
  follow the code. When a contract document and its types disagree, the types are usually right —
  check the code and fix the document.
- **Numbers carry their conditions** (build, machine, spot, time of day). Measurements live in
  [architecture/PERFORMANCE.md](architecture/PERFORMANCE.md); other documents quote them and link
  there.
- **HTML pages** ([user/shortcuts.html](user/shortcuts.html),
  [architecture/diagrams.html](architecture/diagrams.html)) are self-contained (inline CSS and SVG,
  no external resources), follow the light / dark preference and must work from `file://` and from
  `/docs/` on the dev server. Check them with
  `npm run check -- --page=docs/<file>.html --query= --out=<name> --wait=1000 --fps=0` and read the
  screenshot.
- **Run `npm run docs:check`** ([`tools/check-docs-links.mjs`](../tools/check-docs-links.mjs))
  after every change: it validates every relative link, image and `#anchor` (GitHub-style heading
  slugs) in `docs/`, `README.md` and `CLAUDE.md` and exits with code 1 on a broken one.
