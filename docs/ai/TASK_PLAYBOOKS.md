# Task playbooks

> **Purpose.** Step-by-step recipes for the changes that come up again and again in Luminati: which
> files and symbols to touch, in which order, what breaks if you forget a step, and how to prove
> the change works. Each recipe was derived from how the code is wired today (read the files it
> names before editing — line numbers are deliberately not given).
>
> **Audience.** AI agents and developers making changes; read
> [AGENT_ONBOARDING.md](AGENT_ONBOARDING.md) first (golden rules, verification loop).
>
> **Source of truth.** [`src/engine/`](../../src/engine/), [`src/game/`](../../src/game/),
> [`src/editor/`](../../src/editor/), [`tools/`](../../tools/), [`sandbox/`](../../sandbox/).
> Binding contracts: [`ARCHITECTURE.md`](../../ARCHITECTURE.md),
> [`docs/contracts/LEVEL_EDITOR.md`](../contracts/LEVEL_EDITOR.md).
>
> **Related.** [KNOWN_ISSUES.md](KNOWN_ISSUES.md) ·
> [development/TESTING_AND_VERIFICATION.md](../development/TESTING_AND_VERIFICATION.md) ·
> [specs/OBJECT_CATALOG.md](../specs/OBJECT_CATALOG.md) · [specs/LEVEL_FORMAT.md](../specs/LEVEL_FORMAT.md) ·
> [specs/AUTOMATION_API.md](../specs/AUTOMATION_API.md) · [architecture/modules/](../architecture/modules/README.md)

## Contents

0. [Before any recipe](#0-before-any-recipe)
1. [Add a placeable object type](#1-add-a-placeable-object-type)
2. [Add a tile type](#2-add-a-tile-type)
3. [Add a particle preset](#3-add-a-particle-preset)
4. [Add a post-processing effect or tune the grade](#4-add-a-post-processing-effect-or-tune-the-grade)
5. [Add a texture](#5-add-a-texture)
6. [Add a character preset or a creature](#6-add-a-character-preset-or-a-creature)
7. [Add an NPC action or behaviour](#7-add-an-npc-action-or-behaviour)
8. [Add an input action (game key)](#8-add-an-input-action-game-key)
9. [Add a UI component](#9-add-a-ui-component)
10. [Add an editor tool](#10-add-an-editor-tool)
11. [Add a level field](#11-add-a-level-field)
12. [Create a new level with a generator script](#12-create-a-new-level-with-a-generator-script)
13. [Change an existing level](#13-change-an-existing-level)
14. [Profile and fix a performance problem](#14-profile-and-fix-a-performance-problem)
15. [Investigate a visual bug with the harness](#15-investigate-a-visual-bug-with-the-harness)
16. [Regression check before you finish](#16-regression-check-before-you-finish)
17. [Add a sound effect](#17-add-a-sound-effect)
18. [Upgrade three.js or another dependency](#18-upgrade-threejs-or-another-dependency)
19. [Add an enemy kind](#19-add-an-enemy-kind)
20. [Tune combat (balance, feel, look)](#20-tune-combat-balance-feel-look)
21. [Fix a failing type check](#21-fix-a-failing-type-check)
22. [Make a campaign or add a level to one](#22-make-a-campaign-or-add-a-level-to-one)
23. [Add state that survives travel](#23-add-state-that-survives-travel)
24. [Write a story (talk scripts, events, quests, cutscenes)](#24-write-a-story-talk-scripts-events-quests-cutscenes)
25. [Add a story command or condition](#25-add-a-story-command-or-condition)
26. [Translate or fix content text with the worklist](#26-translate-or-fix-content-text-with-the-worklist)
27. [Add a display site or a translatable field](#27-add-a-display-site-or-a-translatable-field)
28. [Key a new level or campaign](#28-key-a-new-level-or-campaign)
29. [Make a cinematic campaign](#29-make-a-cinematic-campaign)
30. [Change a Vanquish score or instrument](#30-change-a-vanquish-score-or-instrument)
31. [Improve or add a combat effect](#31-improve-or-add-a-combat-effect)
32. [Add a frost level and a toll](#32-add-a-frost-level-and-a-toll)
33. [Add a season look](#33-add-a-season-look)
34. [Add an enemy pack](#34-add-an-enemy-pack)
35. [Add a player kit module](#35-add-a-player-kit-module)
36. [Add a sky city prop type or kind](#36-add-a-sky-city-prop-type-or-kind)
37. [Tune the sky look (palette, clouds, vistas)](#37-tune-the-sky-look-palette-clouds-vistas)
- [Appendix: tested harness snippets](#appendix-tested-harness-snippets)

---

## 0. Before any recipe

- **Catalog-wide lists are coupled to Starfall Vale** (and the combat lists to Cinderwatch Pass).
  `coverage()` in
  [`tools/make-starfall-vale.mjs`](../../tools/make-starfall-vale.mjs) fails (and the generator
  writes nothing) unless the level uses **every** `TILE_TYPES` char, every `OBJECT_TYPES` type,
  every `NPC_ACTIONS` value, every `NPC_BEHAVIOURS` value, every `CRITTER_KINDS` kind and every
  `EMITTER_PRESETS` preset except `rain` / `snow` (it also checks, among others, 24–30 villagers
  with 2–5 dialogue pages each and only valid `CHARACTER_PRESET_NAMES` / `EMITTER_PRESETS`).
  Adding to any of these lists means adding a placement to the generator (usually in the area
  function that fits — `hearthwick()`, `meadowlands()`, …) and re-running it. Placements feed the
  seeded scatter, so a new object can reshuffle every tree / rock placed after it: re-read the
  generator's report and look at the level again. Dry-run first with
  `node tools/make-starfall-vale.mjs --out=<scratch>/sv.json`; the report's `coverage:` block
  names what is missing. Object types flagged `combat: true` are skipped there; they, every
  `ENEMY_KINDS` kind and every `CHEST_UPGRADES` value must instead be placed by
  [`tools/make-cinderwatch-pass.mjs`](../../tools/make-cinderwatch-pass.mjs) (dry run:
  `node tools/make-cinderwatch-pass.mjs --out=<scratch>/cw.json`). The `campaign: true` and
  `story: true` types are skipped too (the demo campaign's generator places them), and so are the
  `interior: true` types — the furniture of rooms (`bed`, `table`, `chair`, `shelf`, `hearth`,
  `counter`, `rug`, `staircase`, `wardrobe`, `wallWindow`, `sacks`), which the interiors demo
  (`tools/make-emberfall-interiors.mjs`) covers; a new piece of furniture is flagged
  `interior: true`, category `Interior`, and placed there. The **set pieces** of *Vanquish the Evil
  Dragon* are skipped by both Starfall's and Cinderwatch's coverage and covered by
  [`tools/make-vanquish-the-evil-dragon.mjs`](../../tools/make-vanquish-the-evil-dragon.mjs)
  instead: the `setpiece: true` types (`crag`, `fire`, `debris`, `garland`, `skyDragon` —
  `isSetpieceType`), the set-piece enemy kinds (`ENEMY_INFO[k].setpiece`: `drakeborn`, `ashhound`,
  `wyrmcaller`, `kobold`, `whelp`, `emberimp`, `dragon`) and `SETPIECE_BEHAVIOURS` (`panic`,
  `dance`, `cheer`, `cower`). Its `coverage()` also wants every fire, debris, crag and garland
  kind, every crag stone, the set-piece walls, roofs, tree kinds and house options (`ruin`,
  `burning`, `flatRoof`), every arid texture, the environment fields `climate`, `respawn`,
  `soundtrack` and `cinematic`, the campaign.json fields `look`, `player`, `progress`, `controls`, the three hero
  classes and every set-piece story command with each pose, effect and flash colour (dry run:
  `node tools/make-vanquish-the-evil-dragon.mjs --out=<scratch>`). A new set-piece name is flagged
  so and placed there. **Names a campaign owns** (`src/engine/level/Owners.js`: *The Bells of
  Evermere*'s types `belfry`, `ship`, `monument`, `smithy`, its eight enemy kinds, six story effects,
  the `frost` weather, the stones `ice` / `snow`, five tree kinds and the `still` behaviour) are
  skipped by every other generator's coverage (`ownerOf`) and required by the owner's
  ([`tools/make-bells-of-evermere.mjs`](../../tools/make-bells-of-evermere.mjs), which also wants
  every season, the frost's and the states' fields, every season texture and the new commands —
  dry run: `node tools/make-bells-of-evermere.mjs --out=<scratch>`); a new name of such a family is
  listed there and placed by that campaign (KNOWN_ISSUES EVM-17). The **sky city**'s 14 types are
  owned the same way (`OWNED.skycity`) and required by
  [`tools/make-aurelis.mjs`](../../tools/make-aurelis.mjs), with every kind, colour and extension
  of them (dry run: `node tools/make-aurelis.mjs --out=<scratch>.json`; [§36](#36-add-a-sky-city-prop-type-or-kind)).
  An owner decides coverage only: code that routes a name to a kit compares the owner by value
  (`ownerOf(…) === 'evermere'`), never "has an owner".
- **New defaults change saved files.** A key added to an object type's `defaults`, to
  `DEFAULT_ENVIRONMENT` or `DEFAULT_WATER`, or a new built-in tile char, is materialised by
  `normalizeLevel` into every level on its next save (golden rule 5). Prefer optional fields that
  are absent by default; otherwise re-save / regenerate all shipped levels in the same change
  ([§13](#13-change-an-existing-level)).
- **Small levels must not change** unless that is the task; gate big-level work on
  `World.isBigLevel` / `this.batching` (golden rule 8).
- **Anything that can appear mid-game must be compiled at load** (golden rule 2).
- **Code that reads a name from a level** (a new field, kind, preset or table) looks it up with
  `isOwnKey` / `ownValue` (`src/engine/utils/own.js`), never `TABLE[name]` (golden rule 16); the
  `hostile` case of `sandbox/game_levels.html` (`game_levels.hostile.json`) is the check to extend.
- **Text keys live in the data** (`textKeys`, `#line:` tags; golden rule 18): the editor, the
  generators (`keyLevel`) and `npm run i18n:keys -- --assign` make them and `TextKeys.js` carries
  them through edits. Never type, hand-edit or copy a key or tag; after a hand edit of a level's
  text run `npm run i18n:keys` ([§13](#13-change-an-existing-level), [§28](#28-key-a-new-level-or-campaign)).
- **Document** additive contract changes in the same change: `ARCHITECTURE.md` or
  `docs/contracts/LEVEL_EDITOR.md`, the module's page in `docs/architecture/modules/` (engine
  modules), the relevant `docs/` pages, `README.md` if users see it.
- **Type it, and run `npm run typecheck`** (0 errors in both programs; Vite never type-checks).
  Most catalog-wide additions are typed automatically — object types and defaults (from
  `OBJECT_TYPES`), sound names, input actions, particle presets — and the check then points at
  every place that must follow, such as a missing builder `case` or brain. What each recipe
  needs is in its own steps and in [§21](#21-fix-a-failing-type-check);
  the rules are in [CONVENTIONS.md §3.1](../development/CONVENTIONS.md#31-the-type-check).

---

## 1. Add a placeable object type

A new prop the editor can place and the game builds (e.g. a stool, a statue, a lantern arch).
Actors (`npc`, `critters`) and markers (`emitter`, `region`) are special-cased — this recipe is for
`kind: 'prop'`.

| # | File | Symbol | What to do |
| --- | --- | --- | --- |
| 1 | [`src/engine/world/props/*.js`](../../src/engine/world/props/) (e.g. `SmallProps.js`) | new `buildX(f, x, y, z, opts)` | Build the mesh with the factory helpers and return `f.result(group, { colliders, lights, emissives, emitters, interact, update })`. Seed from `f.rng('<kind>', x, z, opts.seed)`. Type `f` (`@param {PropFactory} f`, `/** @import { PropFactory } from '../Props.js' */`) and `opts` in JSDoc. |
| 2 | [`src/engine/world/Props.js`](../../src/engine/world/Props.js) | `PropFactory` method | `x(x, y, z, opts = {}) { return buildX(this, x, y, z, opts); }` (import the builder). Additive contract extension — note it in [modules/world.md](../architecture/modules/world.md). Give it a JSDoc `@param` for `opts` listing every key the builder reads (like `house` / `rock`): the type check then rejects a catalog `defaults.opts` key the method does not declare. A prop type without a `PropFactory` method of its name fails the check ([`world/types.d.ts`](../../src/engine/world/types.d.ts)). |
| 3 | [`src/engine/level/ObjectCatalog.js`](../../src/engine/level/ObjectCatalog.js) | `OBJECT_TYPES.x` | `{ label, category (one of OBJECT_CATEGORIES), placement: 'point', kind: 'prop', glyph, color, radius, rotatable?, snap?, help?, defaults, fields }`. `defaults` is what a new object gets (key order = file order); `fields` drives the inspector (`number` · `int` · `angle` · `bool` · `select` · `text` · `textarea` · `lines` · `dialogue` · `color`; `key` is a dotted path such as `opts.height`). The level types are derived from this entry (`@satisfies {Record<string, ObjectTypeDef>}`): the type, its placement and defaults are typed with no other edit. Fields the game or builder reads that have **no** default go into `ObjectExtras` in [`level/types.d.ts`](../../src/engine/level/types.d.ts), or reads of them fail the check. |
| 4 | [`src/engine/level/ObjectBuilder.js`](../../src/engine/level/ObjectBuilder.js) | `LevelObjectBuilder.build` switch | Add `case 'x':` to the list of point props calling `f[obj.type](obj.x, h(obj.x, obj.z), obj.z, opts)`. **Without a case the default branch returns `null` — the object silently builds nothing** at run time; `npm run typecheck` fails on it (the default branch's `NullForNonProp` cast, KNOWN_ISSUES PROP-10). If it has lights, add it to `LIGHT_PRIORITY` (otherwise priority 3, like house lanterns). |
| 5 | [`src/engine/level/ObjectCatalog.js`](../../src/engine/level/ObjectCatalog.js) | `objectBounds` | Optional: a footprint special case (default: a square of `radius`) — used for picking, selection outlines and the 2D map. Interior furniture declares its footprint in `interiorFootprint` instead (rotated rect, `solid`, `round`); `objectBounds`, the 2D map and `levelgen.collidersOf` (the level checks) read it. |
| 6 | [`src/game/World.js`](../../src/game/World.js) | `_buildProps` switch | Only if it is interactive (door / sign / well style texts: `this._interact(...)`) or the game needs its position (like `fires`). Colliders, walk rects, lights, emissives and `update` are wired generically by `World._build`, the prop's particle emitters by the loop in `_buildProps` (`_createEmitter`). Trees and waterfalls are built in later passes (`LATE_TYPES`). |
| 7 | [`src/editor/map2d/Map2DView.js`](../../src/editor/map2d/Map2DView.js), [`src/engine/level/LevelMap.js`](../../src/engine/level/LevelMap.js) | object drawing | Optional: a nicer 2D symbol (the editor's default draws a rotated footprint box in the catalog colour) and a minimap / world-map mark (`renderLevelMap` draws only the types it knows — nothing for a new type unless added). |
| 8 | [`tools/make-starfall-vale.mjs`](../../tools/make-starfall-vale.mjs) | an area function | Place at least one (coverage check, §0), re-run `node tools/make-starfall-vale.mjs`. A type flagged `combat: true` goes into [`tools/make-cinderwatch-pass.mjs`](../../tools/make-cinderwatch-pass.mjs) instead; one flagged `interior: true` (furniture: builder in [`props/Furniture.js`](../../src/engine/world/props/Furniture.js), its footprint in `interiorFootprint` — `ObjectCatalog.js`, used by picking, the 2D map and the level checks — and a `sandbox/props.html?mode=interior` entry) into the interiors demo's generator; one flagged `setpiece: true` (builders in [`props/SetPieces.js`](../../src/engine/world/props/SetPieces.js) / [`props/Crags.js`](../../src/engine/world/props/Crags.js); its exact colliders in `setpieceColliders`, [`tools/lib/levelgen.mjs`](../../tools/lib/levelgen.mjs), shared by the level checks and the campaign's generator; fire goes through the instanced `FlameSet` of [`FlameBatch.js`](../../src/engine/world/props/FlameBatch.js), not `createFlame`) into [`tools/make-vanquish-the-evil-dragon.mjs`](../../tools/make-vanquish-the-evil-dragon.mjs); one owned by `skycity` (the sky kit's builders) into [`tools/make-aurelis.mjs`](../../tools/make-aurelis.mjs) ([§36](#36-add-a-sky-city-prop-type-or-kind)). |

Comes for free: the editor's object palette (`ToolOptions._objectPaletteSection` iterates
`OBJECT_CATEGORIES` × `OBJECT_TYPES`), the inspector (`fields`), the 3D preview and the Place
ghost (both call `LevelObjectBuilder.build`), undo/redo, copy/paste, serialisation, static
batching (`PropFactory.mergeStatic` merges everything static; mark animated children
`userData.dynamic = true`), shadows, and the smoke tests below (they iterate `OBJECT_TYPES`).

Example builder (verified in the browser: 2 meshes, one collider, merges cleanly):

```js
// src/engine/world/props/SmallProps.js
/** @param {PropFactory} f */
export function buildStool(f, x, y, z, opts = {}) {
  const rng = f.rng('stool', x, z, opts.seed);      // deterministic: kind + position + seed
  const b = f.builder();                             // MeshBuilder on the TextureLibrary (UVs at 16 px/unit)
  const h = opts.height ?? 0.5;
  b.box('wood_planks', [0.5, 0.08, 0.5], { at: [0, h, 0] });
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    b.box('wood_planks_dark', [0.07, h, 0.07], { at: [sx * 0.18, h / 2, sz * 0.18], off: [rng.range(0, 1), 0] });
  }
  const group = f.finish(b, 'stool', x, y, z, opts.rotation ?? 0);
  return f.result(group, { colliders: [{ type: 'circle', x, z, r: 0.3 }] });
}
```

**Gotchas.** `LevelObjectBuilder.build` passes `opts.rotation` only when the catalog entry has
`rotatable: true` (and `opts.id` always). Colliders, lights and emitter positions are world space
(compute them after `f.finish`, e.g. with `f.world(group, localPoint)` / `f.boxCollider(group, …)`). Props must stay at
the scene root (no transformed parents). Every light a prop returns becomes a descriptor for the
12-light pool. Night-glowing parts (like the factory's `windowMaterial()` / `glassMaterial()`,
which start at `emissiveIntensity` 0) glow only once registered through the result's
`emissives: [{ material, day, night }]`, which the game hands to `LightingSystem.registerEmissive`.
A field the player reads is marked `i18n: true` in the catalog: prose goes into `TEXT_KEY_FIELDS`
([`ContentKeys.js`](../../src/engine/i18n/ContentKeys.js)) so it gets text keys, a name into the
self-test's `TERMS` — `npm run keys:test` fails until the catalog and `TEXT_KEY_FIELDS` agree —
and its display site reads the key from the data ([§27](#27-add-a-display-site-or-a-translatable-field)).

**Verify.**

```bash
npm run typecheck                                                                         # the case, the factory method, the opts keys
npm run check -- --page=sandbox/level_builder.html --query= --out=lb --wait=3000 --fps=0   # every type on a small level; window.__smoke
npm run check -- --page=sandbox/game_levels.html --query=case=everything --out=everything --wait=8000
npm run check -- --page=sandbox/props.html --query=mode=gallery --out=props_gallery          # if you extended the gallery
npm run check -- --page=editor.html --query=new --out=ed_place --fps=0 --script=<your script placing it>
```

Then the regression check ([§16](#16-regression-check-before-you-finish)) and docs:
[specs/OBJECT_CATALOG.md](../specs/OBJECT_CATALOG.md), `LEVEL_EDITOR.md` §2 table,
[architecture/modules/world.md](../architecture/modules/world.md) / `level.md`.

---

## 2. Add a tile type

| # | File | Symbol | What to do |
| --- | --- | --- | --- |
| 1 | [`src/engine/level/LevelFormat.js`](../../src/engine/level/LevelFormat.js) | `TILE_TYPES` | Append `{ char, name, category, color, def }` — `category` is one of `ground`, `path`, `water`, `stairs`, `special` (palette group); `color` is the 2D map colour. `char` must be one unused character; avoid `e` and `:` (Starfall Vale's custom legend chars). |
| 2 | same | `def` (TileMap legend entry) | `top`, `side`, `lip` (texture names), `walkable`; water: `water: true`, `flow` ([x, z] or a multiplier; 0 = still), `waterLevel` / `waterDepth`; stairs: `stairs` = `'N'`, `'S'`, `'E'` or `'W'` (the side it rises toward), `riser`; `uvVariation: false`, `fringe: false`, `overhang: false`; `void: true` for no geometry. |
| 3 | [`src/engine/world/TileMap.js`](../../src/engine/world/TileMap.js) | `ORGANIC_TOPS`, `GRASS_TOPS`, `FRINGE_RECEIVERS`, `FRINGE_PRIORITY` | Only if the top texture should get the organic rotation / grass fringes. |
| 4 | [`src/engine/pixel/Textures.js`](../../src/engine/pixel/Textures.js) | `DEFS`, `TEXTURE_NAMES` | Only for a new texture ([§5](#5-add-a-texture)). |
| 5 | all shipped levels | legend | `normalizeLevel` merges `defaultLegend()` (built-in chars first, in `TILE_TYPES` order, then the file's custom chars) into every level, so each file gains the new legend entry on its next save: regenerate Starfall and Willowmere, re-save Emberfall and Brightwater ([§13](#13-change-an-existing-level)). The legend diff must be the new entry only (plus the comma added to the line before it when the new entry becomes the legend's last line — in every file without custom chars). |
| 6 | [`tools/make-starfall-vale.mjs`](../../tools/make-starfall-vale.mjs) | terrain passes | Use the char somewhere (coverage: "every TILE_TYPES char"). |

Comes for free: the editor's tile palette (it lists `TILE_TYPES` present in the level's legend,
with texture swatches), the 2D map colours, the minimap (`LevelMap` uses `TILE_TYPES` colours),
`computeCameraBounds`, walkability rules.

**Verify.** `npm run check -- --page=sandbox/terrain.html --out=terrain` (terrain in isolation),
a small test level through `window.__luminati.playLocal(level)` or `sandbox/game_levels.html`,
the editor (paint it, `Level › Check for problems`), the round trip and generator diffs, docs:
[specs/LEVEL_FORMAT.md](../specs/LEVEL_FORMAT.md) tile table, `LEVEL_EDITOR.md` §1.

---

## 3. Add a particle preset

| # | File | Symbol | What to do |
| --- | --- | --- | --- |
| 1 | [`src/engine/fx/Particles.js`](../../src/engine/fx/Particles.js) | `PARTICLE_PRESETS` | Add an entry. Parameters are documented above the table (`mode` area/point/burst, `motion` drift/emit/fall/precip, `texture` glow/square/leaf/petal/smoke/star/snow/streak, `blending` additive/normal/cutout, counts, life, size, velocity, colours, `hdr`, fades, `nightVisibility`, `lit`, `bounds`…). A new texture needs a generator in `Particles.js` or a `map` override. The type check reads the preset names from this table (`createEmitter` takes `preset: keyof typeof PARTICLE_PRESETS`), so a new name needs no other edit; a new **parameter** must also get a default in `DEFAULTS` (same file), or passing it to `createEmitter` fails the check. A feature's own set (*Vanquish the Evil Dragon*'s brutes, swarm, dragon, hero, party and siege presets) is a `PRESETS` table in `src/engine/fx/presets/<name>.js`, imported by `Particles.js` and spread into `PARTICLE_PRESETS` (a name defined twice throws at import). |
| 2 | [`src/engine/level/ObjectCatalog.js`](../../src/engine/level/ObjectCatalog.js) | `EMITTER_PRESETS` | Only if levels may use it as a particle area (`emitter` objects); the inspector's *Effect* select follows. |
| 3 | [`src/game/WeatherLook.js`](../../src/game/WeatherLook.js) | `areaEmitterIntensity` (switch over the preset) | Optional: how rain / snow / night change its `intensity` (default: unaffected). The game's `Weather.update` and the editor preview both call it. |
| 4 | [`src/editor/viewport3d/Gizmos.js`](../../src/editor/viewport3d/Gizmos.js) | `EMITTER_COLORS` | Optional: the particle-area box colour in the 3D view (default: the catalog colour). |
| 5 | [`src/game/Game.js`](../../src/game/Game.js) | `init` (the far-away `particles.burst(...)` calls before `_compileScene`) | **Bursts only:** prime a burst preset the game fires mid-play, like `footstep`, so its pool compiles at load. |
| 6 | [`tools/make-starfall-vale.mjs`](../../tools/make-starfall-vale.mjs) | an area function | If added to `EMITTER_PRESETS` (and not a weather preset): place one particle area (coverage check). |

Example (verified at runtime in Emberfall at night: blue motes around the player; the program
count stayed 57, because it reuses the glow / additive / drift variant — a new texture, blending
or motion model can add a program):

```js
// PARTICLE_PRESETS entry
glowmotes: {
  mode: 'area', motion: 'drift', texture: 'glow', blending: 'additive',
  count: 40, life: [4, 8], size: [0.08, 0.14], sizeEnd: 1,
  velocity: [0, 0.08, 0], velocityVariance: [0.05, 0.04, 0.05], windInfluence: 0.05,
  turbulence: [0.4, 0.3], color: '#9fe8ff', hdr: 2.2, alpha: 0.9, fade: [0.2, 0.3],
  twinkle: 1, nightVisibility: 1, bounds: [8, 2.5, 8],
},
// use: particles.createEmitter({ preset: 'glowmotes', position, count: 60 })
```

**Gotchas.** Additive glows must not write depth and bloom through HDR colour (`hdr` > 1; the
game's bloom threshold is 1.05). The `Particles` group must keep an identity transform. `burst()`
defaults to 12 particles — pass a count. Particles take the DOF blur of what is behind them.
Continuous emitters are one draw call each; on big levels `World._cullParticles` switches area
emitters off beyond 34 units.

**Verify.** `npm run check -- --page=sandbox/sprite_runtime.html --out=sprites` (module),
`sandbox/game_levels.html?case=everything` (iterates `EMITTER_PRESETS`), a night screenshot and
`renderer.info.programs.length` before/after entering the area. Docs:
[architecture/modules/fx.md](../architecture/modules/fx.md), [specs/OBJECT_CATALOG.md](../specs/OBJECT_CATALOG.md).

---

## 4. Add a post-processing effect or tune the grade

**Tune the game's look (most common).**

1. Explore live: start the game, press **`` ` ``** or **F1** → *Post FX* folder (depth of field,
   bloom, grade, split toning) and *Lighting*.
2. Copy the values into `Game._tunePost` in [`src/game/Game.js`](../../src/game/Game.js) (the
   game's DOF / bloom / grade baseline). Day-palette changes go into `KEYFRAME_OVERRIDES` in
   [`src/game/config.js`](../../src/game/config.js) (on top of `DEFAULT_KEYFRAMES`).
3. Remember that `Weather.update` rewrites `grade.temperature` and `grade.saturation` every frame
   from `weather.tuning.gradeTemperature` / `gradeSaturation` (captured from `_tunePost`'s values
   when `Weather` is constructed) plus weather offsets and a night desaturation; and
   `lighting.settings.sunMul / ambientMul / fogMul / exposureMul / pointLightMul` from
   `weather.tuning`. Setting those live values directly is overwritten on the next frame. The
   per-weather offsets themselves are `WEATHER_PARAMS` in
   [`src/game/WeatherLook.js`](../../src/game/WeatherLook.js); the editor's 3D preview adds the
   same offsets to its own grade base (`EDIT_GRADE` in `Viewport3D.js`), so a change there shows in
   both.
4. Check dawn (6.5), midday (12.5), golden hour (17.2), dusk (18.9), night (22.5) and rain / snow
   in Emberfall **and** Starfall Vale; the look is the reference ([design/VISUAL_DESIGN.md](../design/VISUAL_DESIGN.md)).

**Add a grade parameter.** [`shaders/GradeShader.js`](../../src/engine/render/shaders/GradeShader.js)
(uniform + GLSL; the grade runs on tone-mapped sRGB values) → a default in `PostFX.settings.grade`
(an "extra", additive) → write it in `PostFX._updateGrade` → a slider in
[`src/game/DebugControls.js`](../../src/game/DebugControls.js) → `sandbox/postfx.html?gui`.

**Add a pass.** A shader module in `src/engine/render/shaders/` → a material via `makePostMaterial`
in [`PostFX.js`](../../src/engine/render/PostFX.js) → its render target in `_allocate` (sized from
the drawing buffer) → draw it in `render()` between the right stages inside
`timer.begin('<label>') … timer.end()` → add it to `warmup()` **drawing into the kind of target
it uses at runtime** (screen = `null` target, sRGB variant; render target = linear variant) →
free it in `dispose()` → every toggle must work live and `settings.enabled = false` must still
render → export the shader from [`src/engine/index.js`](../../src/engine/index.js) ("Advanced
building blocks") if others may reuse it.

**Gotchas.** Tone mapping happens once, in `OutputPass`; do not tone-map in your pass. Non-finite
values are scrubbed to black by the pipeline — a NaN in your shader shows as black pixels.
`renderer.info` resets per pass: read scene draw calls from `postfx.sceneInfo` / `state()`.

**Verify.** `npm run check -- --page=sandbox/postfx.html --out=postfx` plus the scripted checks
`sandbox/postfx.{actions,robust,flicker,nan,perf}.json`; the game at the five times of day;
`postfx.timingsMin` before/after (budget reference: DOF 1.2–1.5 ms, bloom 0.3 ms, output + grade
0.25 ms at 1600 × 900). Docs: [architecture/RENDER_PIPELINE.md](../architecture/RENDER_PIPELINE.md),
[modules/render.md](../architecture/modules/render.md).

---

## 5. Add a texture

| # | File | Symbol | What to do |
| --- | --- | --- | --- |
| 1 | [`src/engine/pixel/Textures.js`](../../src/engine/pixel/Textures.js) | a `genX(s, ctx)` painter | Paint colour with `s.set(x, y, color)`, height with `s.hf[i]` / `s.setH(x, y, h)`; use `ctx.seed` / `ctx.rng` and `hash2` for variation (never `Math.random`); return `{ normal: strength }`. Look at a similar texture first (e.g. `genBarrel`, `genCrate`). |
| 2 | same | `DEFS.x` | `{ px: [w, h], gen, normalScale?, emissive?, alpha?, wrap? }`. World size of one repeat = `px / 16` units (terrain tops use 64 × 64 px = 4 × 4 units so large fields don't repeat visibly). |
| 3 | same | `TEXTURE_NAMES` | Append the name (the contract list; additive). |
| 4 | consumers | legend `top` / `side` / `lip`, `b.box('x', …)` in a prop builder, `ROOF_TEXTURES` / `WALL_TEXTURES` in `ObjectCatalog.js` | UVs are world-space `pos / meta(name).units` — `MeshBuilder` and `TileMap` already do this. |

Prop-only textures that do not belong in the shared library go into `PropTextureSet`
([`world/props/PropTextures.js`](../../src/engine/world/props/PropTextures.js)), like birch bark
and the market produce.

**Gotchas.** Colour textures are sRGB, normal maps `NoColorSpace` (the library handles it).
Painting is lazy but `World.build` calls `textures.preload()` — all 46 textures take about
150–200 ms, so keep painters cheap. A new roof texture must be named `roof_*` to receive snow
(`World.build` matches merged materials named `luminati:roof*`), must be added to
`ROOF_TEXTURES` to be selectable, and needs a colour in **both** `ROOF_COLORS` tables — in
[`LevelMap.js`](../../src/engine/level/LevelMap.js) (minimap / world map) and in
[`Map2DView.js`](../../src/editor/map2d/Map2DView.js) (editor 2D map) — or both draw it in the
red-roof colour. Changing an existing painter changes every level that uses it (regression
check).

**Verify.** `npm run check -- --page=sandbox/textures.html --query=view=atlas --out=tex_atlas`
(and `window.__tex.check()` via an `eval` step), a diorama view
(`--query=view=diorama`, `view=diorama&night=1`), then the game. Docs:
[architecture/modules/pixel.md](../architecture/modules/pixel.md), `ARCHITECTURE.md` §4.3 name list.

---

## 6. Add a character preset or a creature

**Character preset (a new villager look).**

1. [`src/engine/pixel/CharacterSprites.js`](../../src/engine/pixel/CharacterSprites.js) →
   `CHARACTER_PRESETS.<name>`: a spec object (`skin`, `hair`, `hairStyle`, `outfit { top, bottom,
   accent, style, shirt }`, `cape`, `hat`, `hatColor`, `weapon`, `beard`, `gear { … }`, `eyes`,
   `build`, `female`, `blush`). Colours are `PALETTE` ramp names or hex.
2. [`src/engine/level/ObjectCatalog.js`](../../src/engine/level/ObjectCatalog.js) →
   `CHARACTER_PRESET_NAMES`: add the name. **The game only accepts names in this list**
   (`npcDef` in `Game.js` falls back to `villager`); the inspector's *Look* select follows.
3. Verify: `npm run check -- --page=sandbox/sprite_art.html --query="mode=focus&names=<name>,traveler&z=6" --out=art_focus`
   (read the PNG at 6× zoom: outline, 2–3 shades per material, readable silhouette in all four
   rows), then an NPC with the preset in the game at golden hour and at night.

**Creature (a new critter kind).** (A hostile creature for combat levels is an *enemy kind* with its
own sheet painter in `MonsterSprites.js` — [§19](#19-add-an-enemy-kind).)

1. `CREATURE_DEFS.<kind>` in `CharacterSprites.js`: `{ fw, fh, ox?, draw, idleFps, walkFps,
   runFps, colors }` and a `drawX(p, c, view, pose)` painter (`view` is `down` / `up` / `side`;
   the right-facing row is mirrored). Unknown kinds fall back to `cat` there.
2. `CRITTER_KINDS` in `ObjectCatalog.js` (the inspector *Kind* select; `critterStartPoints` — the
   start spots of both the game and the editor — falls back to `chicken` for unknown kinds).
3. `KINDS` in [`src/game/Critters.js`](../../src/game/Critters.js): `{ cls: Chicken | Cat | Bird |
   your class, speed, radius, sheet?, opts? }` (a new behaviour = a new `Critter` subclass).
   Unknown kinds become chickens in the game.
4. The editor preview's blob size per kind in `ActorPreview._createCritters`
   ([`viewport3d/ActorPreview.js`](../../src/editor/viewport3d/ActorPreview.js)).
5. Starfall coverage ("critter kinds") → place a group in the generator.
6. Verify: `sandbox/sprite_art.html?mode=creatures&z=6`, `sandbox/game_levels.html?case=everything`
   (iterates `CRITTER_KINDS`).

**Gotchas.** Sheets are painted on the CPU (3–5 ms each) and need a DOM; the game caches one
sheet per spec (`sheetCache` in `Game.init`). Frames are 32 × 32 px with the feet on row 30 — keep
the character inside the frame. Docs: [architecture/modules/pixel.md](../architecture/modules/pixel.md),
[specs/OBJECT_CATALOG.md](../specs/OBJECT_CATALOG.md).

---

## 7. Add an NPC action or behaviour

**Action** (what happens after talking — today `none`, `rest`, `shop`, `music`):

1. `NPC_ACTIONS` in [`ObjectCatalog.js`](../../src/engine/level/ObjectCatalog.js): `{ value, label }`
   (the inspector select shows the labels); extend the field's `help` text.
2. `levelConversation` in [`src/game/dialogue.js`](../../src/game/dialogue.js): an
   `ACTION_PROMPTS` entry (non-committal answer **first**: mashing itself can no longer answer —
   Space never picks, F / Enter pick only after the answers' quiet moment (0.4 s, then 0.2 s of the
   armed look) — so the first answer is what a reader's early F / Enter takes, and it must not
   trigger the action) and the branch that runs it (`yes` = `choice >= firstYes`: any answer but
   the first, or the only answer of a designer's one-choice closing page). Put game-side
   effects in a `Game` method (like `restUntilMorning`) and reach it through `ctx.game`.
3. Any new object field the action needs (like `item` for `shop`): add to the `npc` `defaults` /
   `fields` — mind §0 on defaults.
4. Starfall coverage ("NPC actions") → give one villager the action in `people()`.

**Behaviour** (how an NPC moves — today `wander`, `post`, `perform`, `chase`, and the set pieces
`panic`, `dance`, `cheer`, `cower`):

1. `NPC_BEHAVIOURS` in `ObjectCatalog.js`.
2. `Npc.update` switch and a `_updateX(dt, …)` method in [`src/game/Npc.js`](../../src/game/Npc.js).
   Move with `this._walkTowards(…)` (TileMap collisions), keep the collider (`dynamic: true`) in
   sync (done at the end of `update`), use `this.rng` (seeded by the id). Turn the villager with
   `faceWorld(dx, dz)` / `faceDir(name)` — never by setting the sprite's row: its row follows the
   world facing as the camera turns. If it interacts with critters, see how `chase` gets
   `ctx.chickens` and how `Game.init` builds `_threats`; the running game is `ctx.game` (the set
   pieces read `game.combat`'s foes and markers there).
3. Starfall coverage ("NPC behaviours") → one villager in `people()`. A behaviour that needs the
   festival sheet's poses (cower, cheer, dance, kneel, bow) goes into `SETPIECE_BEHAVIOURS` too:
   such a villager gets the festival sheet, Starfall skips it and the dragon campaign's generator
   must place it (§0). Anything random a set piece decides that other villagers must not shift
   (barks) draws from an RNG of its own, the same way whether or not it is shown — a fixed-step
   run must repeat ([GAME.md §6.2](../architecture/GAME.md#62-behaviours-behaviour),
   `sandbox/fix_siege.determinism.json`).

**Hand-written conversations** (Emberfall's style): add an async function to `CONVERSATIONS` in
`dialogue.js` and its id to `NPC_SCRIPTS` in `ObjectCatalog.js`; a level NPC then sets
`script: '<id>'` (it overrides `dialogue`).

**Verify.** `sandbox/game_levels.html?case=stormnight` (rest / shop / music / script NPCs) or a
test level; drive the dialogue with `__game.talkTo(id)` (it places the player beside the NPC)
and `Space` / `ArrowDown` presses; check `state().inventory`, `state().music`. After a
conversation, `dialogOpen` stays true through the ~0.3 s close animation and a new talk by
`Space` is ignored for `TALK_COOLDOWN` (0.8 s), and a Space pressed in it keeps at least 0.4 s of
it (`TALK_QUIET`) — wait before the next step.
Docs: [architecture/GAME.md](../architecture/GAME.md), [specs/OBJECT_CATALOG.md](../specs/OBJECT_CATALOG.md),
[user/LEVEL_EDITOR_GUIDE.md](../user/LEVEL_EDITOR_GUIDE.md).

---

## 8. Add an input action (game key)

1. `DEFAULT_BINDINGS` in [`src/engine/core/Input.js`](../../src/engine/core/Input.js):
   `myAction: ['KeyJ']` (`KeyboardEvent.code` values). The action names are typed from these
   tables (`ActionName`), so `input.actionPressed('myAction')` type-checks once the key exists and
   a misspelt name fails the check. The game is keyboard and mouse only (no pad bindings since
   2026-10-14).
2. Handle it in `Game.update` ([`src/game/Game.js`](../../src/game/Game.js)), inside the
   shortcut block, with the same gating as its neighbours: only `playing`, not while the world map
   is open, usually not while `talking` (dialog open or busy) or in photo mode.
   `input.actionPressed('myAction')` is an edge that lasts until the end of the frame.
3. The HUD legend: `CONTROLS` in `Game.js` (and `COMBAT_CONTROLS` in `combat/bindings.js` when
   the key works on combat levels too: the combat legend replaces the peaceful one there), and
   `DEFAULT_CONTROLS` in `HUD.js` (the UI sandbox's legend); each row's label in the string
   tables (`game.controls.<id>`, `combat.controls.<id>`, `hud.control.<id>`) in en / ja / zh.
4. Docs: `ARCHITECTURE.md` §4.1 default-binding list (additive), `README.md` controls table,
   [specs/INPUT_AND_CONTROLS.md](../specs/INPUT_AND_CONTROLS.md),
   [user/PLAYING_THE_GAME.md](../user/PLAYING_THE_GAME.md), [user/shortcuts.html](../user/shortcuts.html).

**Combat actions** are different: they are **not** in `DEFAULT_BINDINGS`. `CombatSystem.load()`
registers them at runtime with `input.addBindings(…)` from
[`src/game/combat/bindings.js`](../../src/game/combat/bindings.js) (plus `enableMouseButtons`), so
peaceful levels never bind J / K / L / U / I / O / C / 1–4 or the mouse buttons (KNOWN_ISSUES
COMBAT-01); `CombatInput` buffers their edges for 10 frames. The combat legend is
`COMBAT_CONTROLS` (COMBAT.md §5.2). Actions added at runtime are typed by
augmenting `ExtraActions` ([`core/types.d.ts`](../../src/engine/core/types.d.ts)) from the module
that adds them — [`combat/types.d.ts`](../../src/game/combat/types.d.ts) declares the combat
bindings' keys that way, so a new combat binding is typed with no other edit.

**Gotchas.** Taken keys: W A S D, arrows, Shift, Space, Enter, F, Esc, Backspace, Q, E, Z, X, `=`,
`-`, `` ` ``, F1, T, P, H, R, M, N, Tab (on combat levels also J, K, L, U, I, O, C, 1–4 and the
mouse buttons). `Input` calls `preventDefault` for bound keys (never with
Ctrl / Meta / Alt held, never while a text field has focus) — do not bind keys the browser needs.
The `CameraRig` reads `camLeft` / `camRight` / `zoomIn` / `zoomOut`; the `DialogBox` reads
`confirm`, `cancel`, `up`, `down`. The editor's 3D view has its own `Engine` whose input does not
listen to the page, so game bindings never reach the editor. Two harness `press` steps in the
same frame count as one press.

**Verify.** A harness script: `{ "press": "KeyJ" }`, then `{ "eval": "JSON.stringify(window.__game.state())" }`
and a screenshot.

---

## 9. Add a UI component

The UI is pixel art after mockup G: read [specs/PIXEL_UI.md](../specs/PIXEL_UI.md) (the contract
and, with the code, the UI's reference: scale, art kit, type roles, recipes) and
[specs/I18N.md](../specs/I18N.md) (strings, fonts) first.

1. A class in `src/engine/ui/X.js` with `constructor(parent)` that builds its DOM under
   `parent` (the `#luminati-ui` root, or a `.lu-stage` element covering it) and has `dispose()`;
   optional `update(dt, …)`. It follows the scale of the root it lives in with
   `this._offScale = onScale(parent, () => this._layout())` (UiScale.js; `this._offScale()` in
   `dispose()`).
2. **Draw it in art px** of G's 640 × 360 frame: a group anchored to its corner or centre
   (`layout.js` `group(sc, anchor, x, y, w, h)`, or `anchorEl` for an element you keep), its art
   from `art/` (a frame of G's family with `win(parent, style, x, y, w, h)`, gems, bars, keycaps
   with `key()` / `keyHints()`, the veil, icons) and its text with `txt()` / `txc()` in a type role
   (`head`, `name`, `body`, `line`, `small`, `val`, `num`, `big`, `numL`, `tiny`). Colours come only
   from G's palette (`PALETTE` in JS, `var(--g-<token>)` in CSS); no `vw` / `clamp()` sizes, no
   `@fontsource` import. A centred group is scaled only when it does not fit (`setGroupFit`);
   prefer reflowing to `artW` / `artH` on a small screen.
3. **Its words** go into a string table — a core one (`src/engine/i18n/strings/<ns>.js`, registered
   by the root) or the feature's — in `en`, `ja` and `zh`, read with `t('<ns>.<key>')`; keys are
   ids. Text that comes from a level or a story arrives already translated by the caller (prose by
   its key, `loc(key, english)`; names as terms, `term(name)` — [§27](#27-add-a-display-site-or-a-translatable-field));
   identities (names the code looks up) stay English. Before measuring a new string, load its
   glyphs (`fonts.ensure(text)`) and lay out again when they are in.
4. Styles in its own stylesheet (`x.css`, imported by the module), scoped `.lu-root .lu-x …`
   (BEM-like `.lu-x__part`, state classes `is-*`); motion in whole art pixels with `steps()`; a
   z-index slot from the layering comment at the top of [`ui.css`](../../src/engine/ui/ui.css)
   (hud 2 · banner 3 · dialog and prompt 4 · toasts 5 · title 6 · world map 7 · fader 8 · debug 9);
   `prefers-reduced-motion` for animations. The root ignores the pointer; enable
   `pointer-events` only on interactive children. A combat-, story- or party-only component goes
   into its `*_PURE` list in `vite.config.js` and is made by `enableCombat` / `useStoryUI` /
   `usePartyUI`.
5. [`src/engine/ui/UI.js`](../../src/engine/ui/UI.js): construct it in `UI`, call its `update` from
   `UI.update` if needed, dispose it in `UI.dispose`, add it to the re-export line; add it to
   [`src/engine/index.js`](../../src/engine/index.js).
6. Game wiring in `Game.js` (the UI binds **no keys**; the game maps actions to `ui.*` calls).
   Photo mode hides the root (`lu-root--hidden`); `lu-root--dialog` / `lu-root--title` hide or tuck
   HUD parts while talking / on the title screen — decide how your component behaves.

**Verify.** A sandbox page for it (like `sandbox/title_ui.html`, `map_ui.html`, `party_ui.html`)
with a checks script, then the game — each at 1280 × 720 (px 2), 1920 × 1080 (px 3) and
1024 × 768, and in `--lang=ja` and `--lang=zh`; zero console errors; read the PNGs against
[specs/PIXEL_UI.md](../specs/PIXEL_UI.md) and the components beside it. New art in `art/` gets a
case in `sandbox/ui_art.js`'s checks and its hash in `sandbox/ui_art.hashes.json`
(`__uiArt.hashes()`). Docs: [architecture/modules/ui.md](../architecture/modules/ui.md),
[specs/PIXEL_UI.md](../specs/PIXEL_UI.md) §5 (its recipe) and §9 (deviations).

---

## 10. Add an editor tool

| # | File | Symbol | What to do |
| --- | --- | --- | --- |
| 1 | `src/editor/tools/XTool.js` | `export const XTool = { … }` | Implement the Tool interface documented in [`tools/index.js`](../../src/editor/tools/index.js): `id`, `label`, `shortcut` (one key), `icon`, `help` (status bar; `"Name — text"`), `cursor`, `pointerDown/Move/Up(ev, state)`, `preview(state)`, optional `activate`, `deactivate`, `keyDown(e, state) → handled`, `cursorFor`. Type it: `/** @import { Tool, ToolPreview } from './index.js' */` and `/** @type {Tool} */` above the object (a tool with extra members other code calls declares its own type, like the Place tool's `RotatableTool`); then every member's parameters are typed and a misspelt member or `PointerEv` field fails the check. |
| 2 | [`src/editor/tools/index.js`](../../src/editor/tools/index.js) | `TOOLS` | Register it. This alone enables its keyboard shortcut (`EditorApp._onKeyDown` matches `tool.shortcut`) and its row in *Help › Keyboard shortcuts*. |
| 3 | [`src/editor/ui/Toolbar.js`](../../src/editor/ui/Toolbar.js) | `GROUPS` | Add the id — **tools missing from `GROUPS` get no toolbar button.** |
| 4 | [`src/editor/icons.js`](../../src/editor/icons.js) | `ICONS` | A 20 × 20 inline-SVG icon in the same stroke style. |
| 5 | [`src/editor/ui/ToolOptions.js`](../../src/editor/ui/ToolOptions.js) | switch over the tool id | The options panel (tile palette, brush size, object palette… reuse the existing sections). |

Rules: views are dumb — they build a `PointerEv` (`i, j, x, z, y, button, shift, ctrl, alt, view,
hitObjectId, hitSpawn, pickRadius?`, on `pointerUp` `cancelled?`; `button` is −1 on moves), forward
**left-button** strokes and hover moves to the tool and draw its `ToolPreview` (`cells`,
`cellColor`, `ghost`, `line`, `rect`, `label`, `highlight`, `spawn`; LEVEL_EDITOR.md §7). All edits
go through `EditorState`: wrap a stroke in `state.begin(label)` … `state.commit()` so one stroke is
one undo step; on a `pointerUp` with `ev.cancelled` (the stroke was interrupted, not released)
still commit what `pointerDown` / `pointerMove` applied, but make no change on release (as
Rectangle and Place do; [EDITOR.md §5.3](../architecture/EDITOR.md#53-a-strokes-lifecycle), checked
by `sandbox/editor_shell.cancel.json`); call `state.emit('preview')` when the preview changes.
`EditorState`'s events are typed by name: a new event needs an entry in `EditorEvents`
([`src/editor/types.d.ts`](../../src/editor/types.d.ts)), or `emit` / `on` with it fails the check.
The app cancels a stroke on Esc (`state.cancel()`, then `deactivate` + `activate`), so keep stroke
state resettable. `shortcut` is compared with `KeyboardEvent.key` (case-insensitive), after app
commands and the active tool's `keyDown` had their chance. Taken single keys: the tool keys V B G U
H T O P I X; the app's F, 1 / 2 / 3, Home, Delete, `[` `]`, `?`, Escape; R / Shift+R (rotate ±15°,
handled by the Select, Place and Spawn tools' `keyDown`); arrows (nudge); Space (pan while held); in
the 3D view Q / E (rotate the game camera) and W A S D while the right button is held (fly).

**Verify.** A scripted check in the style of `sandbox/editor_shell.tools.json`:

```json
[
  { "eval": "import('/sandbox/editor_shell.helpers.js').then((m) => m.install())" },
  { "eval": "(() => { T.E.state.setView({ layout: '2d' }); T.E.state.setTool('x'); return T.E.state.toolId; })()" },
  { "eval": "T.drag([[6, 6], [10, 6], [10, 9]]).then((n) => JSON.stringify({ objects: n, undo: T.E.state.canUndo }))" },
  { "shot": "after_stroke" }
]
```

`npm run check -- --page=editor.html --query=new --out=ed_tool --fps=0 --script=<that file>`.
`T.drag` dispatches synthetic pointer events in world coordinates; for real mouse input use the
harness `drag` step with screen points from `T.E.view2d.worldToScreen(x, z)`. Then run
`sandbox/editor_perf.json` if the tool touches terrain or many objects (strokes must stay at
display rate and end exact). Docs: [architecture/EDITOR.md](../architecture/EDITOR.md),
[user/LEVEL_EDITOR_GUIDE.md](../user/LEVEL_EDITOR_GUIDE.md), `LEVEL_EDITOR.md` §7.

---

## 11. Add a level field

The pattern of every optional field added so far (`environment.minimap`, `fogScale`, `forest`,
`water.glint`, …):

1. **Format.** Make it optional — **absent means "the automatic choice"**. Type it as an optional
   member where the level types declare its parent: `LevelEnvironment` (or the interface of its
   sub-object) / `LevelWater` in [`level/types.d.ts`](../../src/engine/level/types.d.ts), and an
   object field without a catalog default in `ObjectExtras` there — readers of an undeclared
   field fail the type check. Do not add it to
   `DEFAULT_ENVIRONMENT` / `DEFAULT_WATER` / an object's `defaults` unless every shipped level is
   re-saved in the same change (§0). Unknown top-level keys, `environment` and `water` keys and
   extra `spawn` keys already survive load → save, so older engines keep newer files intact.
2. **Positions.** If it stores absolute world coordinates, extend `shiftLevelContent` in
   [`LevelFormat.js`](../../src/engine/level/LevelFormat.js) (used by resize) — or, for object
   fields, store offsets relative to the object (like `talkOffset`, `area`, `spotOffsets`) so they
   follow moves.
3. **Consumer.** Read it with sanitising where it is used — `World` (build), `Game` (camera,
   titles, regions), `Weather` (fog), `ObjectBuilder` (props) — e.g. with the local
   `finite(v, default)` / `isRect(r)` helpers; a hand-edited file must never produce NaN.
4. **Editor.** A control in `levelSettingsDialog` ([`src/editor/ui/dialogs.js`](../../src/editor/ui/dialogs.js))
   that writes the key only when the user sets it (see how `minimap` and `glint` avoid writing the
   default into files that never had it); if it changes what the 3D preview shows, make the
   preview rebuild on it (e.g. `SceneryPreview.envKey`).
5. **Validation.** Starfall's `validate()` if the generator uses it; `validateLevel` only for hard
   errors that make a level unplayable.
6. **Docs.** `LEVEL_EDITOR.md` §1 "Optional environment fields" or §2 "Optional object fields"
   (binding), [specs/LEVEL_FORMAT.md](../specs/LEVEL_FORMAT.md).

**Verify.** Round trip of every shipped level (unchanged bytes), a level **with** the field
(`window.__luminati.playLocal(level)` from an eval, or a generator), the editor: Level settings ›
Apply with no changes must leave the file byte-identical.

---

## 12. Create a new level with a generator script

(For a level of a campaign, see also [§22](#22-make-a-campaign-or-add-a-level-to-one).)

Model: [`tools/make-sample-hamlet.mjs`](../../tools/make-sample-hamlet.mjs) (small, readable);
for a big level [`tools/make-starfall-vale.mjs`](../../tools/make-starfall-vale.mjs) (terrain
passes, placements through a collision-aware `add()`, scatter with exclusion zones, validation).

1. `createEmptyLevel({ name, width, depth, fill, level, border })` (sizes 8–128; `border` = width
   of the blocked `T` forest ring).
2. Terrain with `setTile(level, i, j, ch)` / `setHeightLevel(level, i, j, lvl)`; objects with
   `addObject(level, type, x, z, overrides)` (point objects at tile centres `i + 0.5`); readable
   ids for villagers (`level.objects.find(...).id = 'mira'`) so `__game.talkTo('mira')` works;
   `level.spawn = { x, z, facing }`; `level.environment = { ...level.environment, timeOfDay: … }`.
3. Randomness only from `RNG` / `hash2` / `fbm2` of [`src/engine/utils/math.js`](../../src/engine/utils/math.js).
   Generators are type-checked too (the tools program of `npm run typecheck`): import the level
   types (`/** @import { Level, LevelObject } from '../src/engine/level/types.js' */`) and type
   a raw level literal and your option bags, so a wrongly shaped spawn, environment key or
   object field fails the check instead of producing a broken file.
4. `normalizeLevel` → require **zero warnings**; then key its texts with
   `keyLevel(level, { root, file: 'public/levels/<name>.json' })` ([`tools/lib/levelgen.mjs`](../../tools/lib/levelgen.mjs)
   → `assignTextKeys`: the keys of the file at that default path — the previous output — carried
   over, a chapter variant's `base` shared, new ones seeded by `file`, which must be the
   repository-relative POSIX path: `seededMint` throws on an OS path); `validateLevel` and
   `keyIssueLines(level)` → zero problems, then
   `fs.writeFileSync('public/levels/<name>.json', serializeLevel(level))`; exit non-zero otherwise.
   For anything bigger than a hamlet add real checks (reachability from the spawn with the game's
   movement rules, bridges walkable end to end — the first arched plank is
   `0.5 + arch · sin(π / 2n)` above a bank one level down, which on longer arched bridges exceeds
   the 0.55 step (0.558 at one Starfall bridge) — stairs rising
   toward the higher side, nothing hidden behind roofs from the north-looking camera): call
   `checkLevel` of [`tools/lib/levelcheck.mjs`](../../tools/lib/levelcheck.mjs) with your routes and
   `strict: true`, as [`tools/make-gildhaven.mjs`](../../tools/make-gildhaven.mjs) does. Starfall's
   own `validate()` is the older reference.
5. Run `node tools/make-<name>.mjs` (a level made in the editor instead: `npm run level:check -- <name>`); play `game.html?level=<name>`
   (the launcher, `index.html`, lists it by itself); open `editor.html?open=<name>` and save
   unchanged → no diff; run it twice → identical output.
6. Levels wider or deeper than 64 tiles take the big-level path automatically; measure draw calls
   at the busiest spots (budget ~300 incl. shadows) and load time (`window.__luminati.loadMs`).
7. Docs: a page in [design/levels/](../design/levels/), the "Where levels live" paragraph of
   `README.md` (Level editor section) and the level table in
   [AGENT_ONBOARDING.md](AGENT_ONBOARDING.md) §1.

Minimal skeleton (the API calls are the ones `make-sample-hamlet.mjs` uses):

```js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createEmptyLevel, setTile, addObject, normalizeLevel, validateLevel, serializeLevel } from '../src/engine/level/LevelFormat.js';
import { keyLevel, keyIssueLines } from './lib/levelgen.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = 'public/levels/mossbrook.json';                               // repository-relative: it seeds the keys
const level = createEmptyLevel({ name: 'Mossbrook', width: 24, depth: 18, fill: 'g', level: 2, border: 2 });
for (let i = 2; i < 22; i++) setTile(level, i, 9, '.');                    // a dirt road
addObject(level, 'house', 8, 6, { rotation: 0, text: ['Nobody is home.'] });
addObject(level, 'lamppost', 11.5, 8.5);
addObject(level, 'npc', 14.5, 10.5, { name: 'Ada', dialogue: ['Welcome to Mossbrook!'] });
level.spawn = { x: 12.5, z: 12.5, facing: 'up' };

const { level: out, warnings } = normalizeLevel(level);
keyLevel(out, { root, file: FILE });                                       // text keys: kept from the last output, new ones seeded
const errors = [...validateLevel(out), ...keyIssueLines(out)];
if (warnings.length || errors.length) { console.error([...warnings, ...errors].join('\n')); process.exit(1); }
fs.writeFileSync(path.join(root, FILE), serializeLevel(out));
```

---

## 13. Change an existing level

| Level | How to change it | Never |
| --- | --- | --- |
| `emberfall.json` | Edit the JSON (one object per line) or open `editor.html?open=emberfall` and save. It is the single source of truth; the reference look — compare before/after. | — |
| `starfall-vale.json` | Edit `tools/make-starfall-vale.mjs`, run `node tools/make-starfall-vale.mjs` (`--ascii` prints the tile map, `--quiet` silences the report, `--out=` writes elsewhere, `--force` writes a failing level for inspection and still exits 1, `--check` writes nothing and exits 1 unless the file matches byte for byte). It reproduces the committed file byte for byte today. | Hand-edit the JSON. |
| `sample-hamlet.json` | Edit `tools/make-sample-hamlet.mjs`, run `node tools/make-sample-hamlet.mjs` (writes `public/levels/sample-hamlet.json`; `--out=<path>` writes elsewhere, relative to the repository root; `--check` writes nothing and exits 1 unless the file matches byte for byte). It is deterministic and pins each object's key order itself, so an unchanged script reproduces the committed file exactly. | Hand-edit the JSON. |
| `brightwater-crossing.json` | The editor (`editor.html?open=brightwater-crossing`) or careful JSON edits. | — |
| `gildhaven.json` | Edit `tools/make-gildhaven.mjs` (helpers in `tools/lib/levelgen.mjs`), run `node tools/make-gildhaven.mjs` (`--check`, `--out=`, `--force`, `--ascii`, `--quiet` as for Cinderwatch). Its `validate()` refuses to write a level with a hidden villager, door or sign, a blocked street, a long detour on one of its 16 routes or more than 3 % of the path tiles behind roofs; then run `sandbox/gildhaven.tour.json` (draw calls ≤ 300 at 26 views, no program compiled after load). New row houses: depth ≤ 3.5, one storey ([its page](../design/levels/gildhaven.md#why-the-streets-are-where-they-are)). | Hand-edit the JSON. |
| `cinderwatch-pass.json` | Edit `tools/make-cinderwatch-pass.mjs` (helpers in `tools/lib/levelgen.mjs`), run `node tools/make-cinderwatch-pass.mjs` (`--check` compares without writing, `--out=`, `--force`, `--ascii`, `--quiet`). It validates 20 rules (the 18 of COMBAT.md §15.5 plus rule 19, zone separation, and rule 20, chase and group-wake margins; rule 13 fails a path tile where a roof hides a walker above the knee; rule 16 also checks each region banner's `Lv a–b` against the packs at home in its zone) and refuses to write a failing level; it reproduces the committed file byte for byte. Its enemy table is balanced for a party of four — the player with Sister Ilse and Rook (they join at the Waystone Camp) and Sela (at the Crossroads Waystone) — and solo play is hard by design (nothing scales with the party; tuning it: §20). Then run the combat scripts on it (`combat.fight.cw.json`, `combat.boss.cw.json`, `combat.programs.json`, `combat.perf.json`, `cinderwatch.tour.json`, `combat.play.json`), the party's (`party.cinderwatch.json`, `party.combat.json`, `party.follow.combat.json`) and `ui_art.json` (its portrait and minimap cases read this file: re-record them if Sela or the areas around the Crossroads and the caldera changed). | Hand-edit the JSON. |

The four demo campaigns' files (`public/campaigns/<name>/`) are generated too: change them only
through `tools/make-ferrymans-lantern.mjs`, `tools/make-emberfall-interiors.mjs` (which reads
`emberfall.json`: an edit there needs a re-run), `tools/make-vanquish-the-evil-dragon.mjs`
(`--check`, `--out=`, `--force`, `--ascii=<level>`; its `coverage()` wants every set-piece name,
§0) and `tools/make-bells-of-evermere.mjs` (its level modules in `tools/evermere/`; `--check`,
`--out=`, `--force`, `--quiet`, `--notes`, `--ascii=<level>`; its `coverage()` wants every name
`Owners.js` gives the campaign, [§32](#32-add-a-frost-level-and-a-toll)), then
`npm run level:check -- --campaign=<name>` and the campaign's scripted checks (its design page
lists them).

For every shipped level: keep its `name` — the terrain tint and grass variation are seeded from it
(`TileMap` default seed `hashString(level.name)`), so a rename changes the look.

A shipped level's text is translated by the text key each text carries in the file (`textKeys`,
`#line:` tags; [I18N.md §4.2](../specs/I18N.md#42-keys-and-lookup)), and the editor and the
generators keep those keys through every edit: an inserted, reordered or moved page or line and a
renamed object keep their translations; an edited line keeps its key and shows English until its
translation is reviewed; a new text gets a new key. Never hand-edit a key or tag, and never copy a
text with its key to another place by hand. After changing a shipped level's text — by hand, in
the editor or by re-running its generator — run `npm run i18n:keys` (after a hand edit of the JSON:
`--assign <file>` keys new texts, `--fix` splits a copy whose English now differs) and
`npm run i18n:check`, then follow [§26](#26-translate-or-fix-content-text-with-the-worklist).

To re-save hand-made levels through the current format (after a new default / tile type), the
equivalent of "open in the editor, Ctrl+S":

```bash
node --input-type=module -e "
import fs from 'node:fs';
import { parseLevel, serializeLevel } from './src/engine/level/LevelFormat.js';
for (const f of ['emberfall', 'brightwater-crossing']) {
  const p = 'public/levels/' + f + '.json';
  fs.writeFileSync(p, serializeLevel(parseLevel(fs.readFileSync(p, 'utf8')).level));
}"
git diff --stat public/levels
```

---

## 14. Profile and fix a performance problem

1. **Reproduce at the reference setup:** 1600 × 900 (harness default), render scale locked —
   `__game.game.resolution.enabled = false; __game.engine.renderScale = 1` (the governor would
   otherwise lower the scale under load and hide or cause the problem).
2. **Measure the right things** (the headless fps is capped at ~57–60 and says nothing):

   | Metric | How |
   | --- | --- |
   | GPU per stage | `__game.postfx.enableTimings(true)` (resets the minima), wait ≥ 2 s, read `__game.postfx.timingsMin` → `{ scene, dof, bloom, output }` ms; `timings` = smoothed averages |
   | Scene draw calls / triangles | `__game.state().drawCalls`, `.triangles` (scene + shadow pass; the debug overlay also counts ~20 post passes) |
   | Shader programs | `__game.engine.renderer.info.programs.length` — must not grow during play |
   | CPU render submission | time between `engine.events` `'beforeRender'` and `'afterRender'` (snippet in the appendix) |
   | Loading | `window.__luminati.loadMs` (navigation → first gameplay frame), `__game.game.loadStats`, `__game.world.stats.phases` |
   | Hitches | an rAF gap recorder (frames > 45 ms) around the action; teleport with `__game.teleport(x, z)` |
   | Editor | `__editor.view3d.stats` (`drawCalls`, `triangles`, `cpuMs`, `pendingChunks`…), `sandbox/editor_perf.json` / `editor_perf.stress.json` (p95 frame times, exactness check) |
3. **Compare with the budgets and known numbers** ([architecture/PERFORMANCE.md](../architecture/PERFORMANCE.md)):
   Emberfall (start spot) ≈ 230 draw calls, 0.34 M triangles, 57 programs, best-case GPU scene
   ≈ 3.7–4.1 ms, DOF ≈ 1.2–1.3 ms, bloom ≈ 0.3 ms, output + grade ≈ 0.25 ms; Starfall 135–283
   draw calls over 26 measured spots (≤ 283 at the default zoom; ~300 only fully zoomed out and
   turned over Hearthwick Square), 59 programs.
4. **Levers that exist** (use them before inventing new ones): `PropFactory.mergeStatic` and
   `Scenery.mergeTrees` (batching; `maxTriangles` / `maxExtent` split on big levels),
   `SpatialSplit.cullByBox` (static batches only — the box is cached),
   `ShadowCasters.buildShadowCasters` / `makeShadowOnly` (shadow-only proxies),
   `LightingSystem.setShadowDepthRange`, `BlobBatch`, `BIG_LEVEL_BATCHING.particleCull`, the far-actor
   throttle in `Game.update`, `LightPool`, the load-time warm-up, the editor's job queue and
   batching (`ObjectPreview`, `TerrainPreview`).
5. **Keep small levels identical:** put big-level optimisations behind `World.isBigLevel`, then
   prove Emberfall's fingerprint unchanged ([§16](#16-regression-check-before-you-finish)).
6. Record before → after numbers (same machine state, interleaved runs; the GPU is shared) in
   [architecture/PERFORMANCE.md](../architecture/PERFORMANCE.md) and `README.md` if they change.

---

## 15. Investigate a visual bug with the harness

1. **Make it deterministic.** Freeze the clock and set everything explicitly in one `eval`:

   ```js
   (async () => {
     const g = window.__game;
     g.lighting.timeSpeed = 0;                              // stop the clock
     g.setTime(21.5);                                       // instant (T glides; setTime does not)
     g.weather.setWeather('rain', { instant: true });       // __game.setWeather blends over seconds
     g.teleport(20, 20.3);                                  // snaps to the nearest standable spot
     g.rig.setAngles(-20); g.rig.snap();                    // yaw in degrees (pitch is set by the game)
     g.photo(true);                                         // hide the UI
     await new Promise((r) => setTimeout(r, 1500));
     return JSON.stringify(g.state().camera);
   })()
   ```

   then `{ "shot": "bug_before" }`. Villagers, critters, particles and wind still move — compare
   regions, not pixels.
2. **Isolate the stage** by toggling live settings between shots:
   `postfx.settings.enabled = false` (raw scene, the renderer's tone curve: ACES, Neutral on a sky
   level), `postfx.settings.dof.debug = true` (circle-of-confusion view: amber near, blue far, green
   in focus, magenta near spill), `dof.enabled`, `bloom.enabled`, `grade.enabled`,
   `lighting.settings.shadows = false`, `world.lightPool.activeCount`, and for god rays / dust /
   fireflies / smoke the weather tuning
   (`weather.tuning.godRays = 0`, `.dust`, `.fireflies`, `.smoke` — `Weather.update` rewrites
   `godRays.intensity` and the emitter intensities every frame).
3. **Isolate the module** in its sandbox (`sandbox/terrain.html?view=cliffs`, `props.html?night=1`,
   `lighting.html?t=22.5`, `postfx.html?gui`, `sprite_art.html?mode=focus…`). If the sandbox is
   right and the game is wrong, the problem is integration (wiring, tuning, frame order, warm-up).
4. **Common causes:** a colour texture without `SRGBColorSpace` or a data texture with it; tone
   mapping twice; a custom shader without fog chunks (unfogged in the distance) or not referencing
   `globalUniforms` (frozen wind / time); an opaque material that writes no depth (the sky's
   early-Z draws over it); a sprite under a rotated parent; a new material compiled mid-game
   (first-frame hitch, see rule 2); a transparent effect taking the DOF blur of what is behind it.
5. **Compare** with the reference screenshots in [`docs/assets/screenshots/`](../assets/screenshots/)
   and fix the cause, then re-shoot the same view.

---

## 16. Regression check before you finish

For any change that can affect building or rendering, fingerprint the small shipped levels
before and after (run once on the old code — e.g. `git stash`, or record it before editing — and
once on the new):

```json
[
  { "eval": "(() => { const g = window.__game, W = g.world, s = g.state(); return JSON.stringify({ drawCalls: s.drawCalls, triangles: s.triangles, lights: s.pointLights, programs: g.engine.renderer.info.programs.length, stats: { ...W.stats, buildMs: undefined, phases: undefined }, colliders: W.tileMap.colliders.length }); })()" },
  { "eval": "(async () => { const g = window.__game; g.lighting.timeSpeed = 0; g.setTime(17.2); g.rig.setAngles(0); g.rig.snap(); g.photo(true); await new Promise((r) => setTimeout(r, 1500)); return 'ok'; })()" },
  { "shot": "golden" }
]
```

```bash
npm run check -- --page=game.html --query=autostart=1 --out=reg_emberfall --wait=6000 --fps=0 --script=<file>
npm run check -- --page=game.html --query="level=sample-hamlet&autostart=1" --out=reg_hamlet --wait=6000 --fps=0 --script=<file>
npm run check -- --page=game.html --query="level=brightwater-crossing&autostart=1" --out=reg_bw --wait=6000 --fps=0 --script=<file>
npm run check -- --page=game.html --query="level=starfall-vale&autostart=1" --out=reg_sv --wait=9000 --fps=0 --script=<file>
```

Expected today (Emberfall): `drawCalls` ≈ 229–231, `triangles` ≈ 336 600, `lights` 12,
`programs` 57, `stats.lightDescriptors` 12, `lightsPooled` false, `batching` false. Draw calls and
triangles can wobble by a few between loads with villager positions (Emberfall 230–231 calls and
336 554–336 592 triangles in two loads of the sky city's gilding pass's QA): compare a first load;
everything else should match exactly. Pin the resolution governor in a first eval
(`__game.game.resolution.enabled = false; __game.engine.renderScale = 1`: KNOWN_ISSUES TOOL-30). The
golden shot is not frozen (grain, motes, smoke, wind, villagers): two loads of one tree differ as much
as two trees, so it shows a change but proves none; for an exact image comparison take frozen frames
against a `git archive` export of the commit before
([TESTING_AND_VERIFICATION §8.2.3](../development/TESTING_AND_VERIFICATION.md#823-the-sky-city--aurelis),
[SKY_CITY.md §14.4](../contracts/SKY_CITY.md#144-the-invariants-it-kept)). The other levels
(measured the same way): Willowmere ≈ 165 calls, 6 lights, 54 programs; Brightwater ≈ 210 calls,
10 lights, 57 programs; Starfall ≈ 176 calls at the spawn, 12 pooled lights for 95 descriptors,
59 programs, `batching` true; Gildhaven ≈ 167 calls / 0.67 M triangles at the spawn, 12 pooled
lights for 86 descriptors, 59 programs at load and after its tour, `batching` true. Cinderwatch Pass (the combat level, recorded, not frozen): ≈ 175
calls at the spawn since its companions and the party-of-four table (2026-10-11,
[`sandbox/fingerprint.json`](../../sandbox/fingerprint.json): 175 calls, 611 932 triangles, 373
colliders, story on — Rook and the glade's extra foes are in view; ≈ 163–166 calls before, ≈ 164 /
611 890 triangles after the known-issues pass of 2026-09-28; foliage counts wobble between runs),
12 static lights for 12 descriptors, 63 programs at load and after a full fight, `batching` true
(96 × 120), 283 objects; its §11.1 mesh hash is read at a moment, and the three waystones' crystal
and glow bob with time (`CombatProps.js`, `userData.dynamic`), so it differs between two runs of the
same code — compare it without those 6 meshes (173 meshes on 2026-10-28). If the change
touches combat or shared engine code, also run `sandbox/combat.peaceful.json` (Emberfall and
Starfall stay combat-free) and the combat scripts of
[TESTING_AND_VERIFICATION §8.2](../development/TESTING_AND_VERIFICATION.md#82-scripted-suites). Then the level
round trip and generator diffs ([AGENT_ONBOARDING.md §5](AGENT_ONBOARDING.md#5-the-standard-verification-loop)),
`npm run typecheck`, `npm run build`, and the editor if you touched shared code
(`npm run check -- --page=editor.html --query=open=emberfall --out=reg_ed --fps=0`).
If the change touches text the player reads or a place that shows it, also `npm run i18n:check`
and the content-text tours in ja and zh ([§27](#27-add-a-display-site-or-a-translatable-field) step 6).

---

## 17. Add a sound effect

1. [`src/engine/audio/AudioSystem.js`](../../src/engine/audio/AudioSystem.js): add the name to
   `SFX_NAMES`, a minimum re-trigger interval to `SFX_MIN_INTERVAL`, a `case` in `playSfx` and a
   `_sfxX(t, vol, pitch, pan)` synthesiser (WebAudio nodes scheduled at `t`; no audio files).
   Unknown names warn once and return `false` at run time; the type check rejects them before
   that (`playSfx`, `ctx.sfx` and `sfxAt` take an `SfxName`, the union of both lists). A **combat**
   sound goes into `COMBAT_SFX_NAMES` instead (played only on combat levels; `SFX_NAMES` must stay
   unchanged, COMBAT.md §2).
2. Call it: `audio.playSfx('x', { volume, pitch })` from the game, or set a well's `sfx` field.
3. Verify with `sandbox/core.html` (sfx buttons; `window.__core.analyzeAudio` renders offline and
   draws a spectrogram) — headless Chrome has no audible output, so check levels and NaNs, and ask
   a human to listen. Docs: [architecture/modules/audio.md](../architecture/modules/audio.md).
   A sound of *Vanquish the Evil Dragon* (or one like it: a big, layered sound a level plays
   often) is a **rendered** sound instead — step 5.
4. A **combat** sound also goes into the `GAME_VOL` (its in-game call volume) and `ROLE` (its
   loudness window: feedback, action, big moment, loot …) tables of
   [`sandbox/combat_audio.js`](../../sandbox/combat_audio.js); then run the QA page — it measures
   true peak, loudness, truncation clicks, gain steps, leaks, harshness (2–6 kHz) and sub-bass
   against the other sounds, and its `identity()` proves the peaceful audio unchanged:

   ```bash
   npm run check -- --page=sandbox/combat_audio.html --query= --out=caudio --fps=0 --wait=1000 --script=sandbox/combat_audio.actions.json
   ```

   (`__caudio.results.allOk`, 12 checks, 35–80 s of analysis.) Listen to it on the page (▶).
5. **A Vanquish sound** (a sound rendered once into buffers;
   [audio.md §4.2](../architecture/modules/audio.md#42-vanquish-the-evil-dragons-sound-effects-vq_sfx_names)):
   - its name in `VQ_SFX_NAMES` in `AudioSystem.js` (the names stay there, synchronous for the
     parser and the checks; `SfxName` follows, so `playSfx` type-checks) and its minimum
     re-trigger interval in `SFX_MIN_INTERVAL` (else 0.02 s);
   - its recipe in `VQ_SOUNDS` in [`VanquishAudio.js`](../../src/engine/audio/VanquishAudio.js) —
     `{ len, gain, wet?, rate?, variants?, stereo?, sr?, deps?, post?, render(s, v, dep) }`:
     `render` builds the graph in the offline `Sketch` (oscillators, seeded noise, filters,
     formants, `thump`, `burst` …; `await s.pace()` between big parts), seeded by the name and the
     variant (no `Math.random`); `deps` names sounds whose buffers it plays (rendered first). No
     `case` in `playSfx` and no live synthesiser: it renders off the main thread once per page and
     plays through the combat panner banks, two nodes per play. The module is imported on the
     first Vanquish sound, track or crowd / blaze level; a play before its buffer exists waits up to
     0.4 s, then is dropped (`audio.primeSfx([names])` renders ahead);
   - call it as any sound: `audio.playSfx('x', { volume, pitch, pan })`, `ctx.sfx` / `sfxAt` in
     combat;
   - **set its gain by measurement**: give it a role in `ROLE` of
     [`sandbox/vq_audio.js`](../../sandbox/vq_audio.js) (`big`, `action`, `feedback` or `cue` —
     its momentary-loudness window against the song) and run the QA page, which renders every
     sound, track section and ambience layer offline at the game's mix and measures loudness, true
     peak, the share below 40 Hz, the 2–6 kHz level against the brightest peaceful sound, the nodes
     per play (≤ 6) and the render time; adjust `gain` until its row passes
     (`__vqa.results.allOk`), then listen to it on the page (`__vqa.play(name)`):

     ```bash
     npm run check -- --page=sandbox/vq_audio.html --query= --out=vqa --fps=0 --wait=500 --strict --script=sandbox/vq_audio.json   # ≈ 2.5 min
     ```

---

## 18. Upgrade three.js or another dependency

Luminati is written against **three r186** (`"three": "^0.186.1"` in [`package.json`](../../package.json);
a caret on a 0.x version only accepts 0.186.x patches, so moving to r187+ means editing the range).
Most of the engine talks to three's public API, but a few places depend on its internals — and
several of them **fail silently** when three changes: the effect just disappears, nothing throws.

1. **Read three's migration notes** for every release you skip, looking for: removed or renamed
   shader chunks, shadow-map types, colour-management defaults, `WebGLRenderTarget` / MSAA
   options, `renderer.compileAsync`, `renderer.info` semantics, and the addons below.
2. **Shader patches.** Luminati patches built-in materials in `onBeforeCompile` by replacing
   `#include <chunk>` lines (table in [RENDER_PIPELINE.md §4](../architecture/RENDER_PIPELINE.md#4-materials-and-shader-patches)):
   `Sprite3D`, `Foliage`, `props/Wind.js`, `TileMap._patchMaterial`, `game/SnowCover.js`,
   `game/Player.js`, `BlobBatch`. The patched chunks include `common`, `begin_vertex`,
   `beginnormal_vertex`, `project_vertex`, `worldpos_vertex`, `shadowmap_vertex`,
   `shadowmap_pars_vertex`, `alphatest_fragment`, `emissivemap_fragment`, `normal_fragment_maps`,
   `lights_lambert_pars_fragment` and `lights_fragment_maps`. A `String.replace` whose search text
   no longer exists is a **silent no-op**, and so are the two chunk-text rewrites in
   [`props/Wind.js`](../../src/engine/world/props/Wind.js) (`FOLIAGE_NORMAL_BEGIN`,
   `FOLIAGE_LAMBERT`) and the global `THREE.ShaderChunk.fog_vertex` replacement in
   [`game/AtmosphereFog.js`](../../src/game/AtmosphereFog.js). For each patch, check that the
   chunk still exists and still contains the text being replaced (`grep -rn "#include <" src` lists
   them; print `THREE.ShaderChunk.<name>` in a sandbox). The fog start also relies on three's
   per-material uniform copy (`UniformsUtils.clone` of `THREE.ShaderLib`) keeping a typed array by
   reference ([render.md §2](../architecture/modules/render.md#2-globaluniforms)):
   `installFogStart` warns in the console if that changes.
3. **Addons** imported from `three/addons/`: `postprocessing/Pass.js` (`FullScreenQuad`),
   `postprocessing/OutputPass.js`, `postprocessing/UnrealBloomPass.js` (all in `PostFX`),
   `utils/BufferGeometryUtils.js` (prop merging, batching), and `lines/LineSegments2.js`,
   `LineMaterial.js`, `LineSegmentsGeometry.js` (the editor's gizmos). Check their constructor
   signatures and uniforms.
4. **Renderer settings with a history of change:** the shadow-map type (`PCFSoftShadowMap` was
   removed for WebGL; `Engine` and `LightingSystem` map it to `PCFShadowMap`), tone mapping
   (`renderer.toneMapping` is ACES — Neutral on a sky level, `Climate.showSkyToneMapping` —, but
   three applies it only when drawing to the canvas: the HDR scene target stays linear and
   `OutputPass` tone-maps once — if a release changes that rule the image is tone-mapped twice),
   `outputColorSpace`, and `renderer.info` (`DebugStats` turns `autoReset` off).
5. **Program caching.** Patched materials share programs through a constant
   `customProgramCacheKey`; the warm-up relies on `renderer.compileAsync(scene, camera)` with
   `postfx.sceneTarget` bound (`Game._compileScene`). If three changes how programs are keyed
   (render target, colour space, defines), shaders start compiling during play again.
6. **Verify** — a dependency upgrade is a change to every module:
   - every sandbox page and its action scripts (`sandbox/*.actions.json`), screenshots reviewed;
   - the Emberfall fingerprint and the **program count** (57 after load, unchanged after T and R)
     — [§16](#16-regression-check-before-you-finish);
   - look at dawn, midday, golden hour, dusk, night, rain and snow; compare with the reference
     shots in [`docs/assets/screenshots/`](../assets/screenshots/): look for sprites that went
     black when backlit (sprite patch lost), trees that stopped swaying (wind), terrain without
     wall bounce or with tiled grass (TileMap), fog that starts at the camera (fog-start patch);
   - Starfall Vale draw calls and load time, the editor suites (`editor_shell.*`,
     `editor3d.*`, `editor_perf.json`) and `npm run build`.
7. The same approach applies to **Vite** (the level API plugin uses `configureServer` /
   `configResolved` and moves its origin guard to the front of `server.middlewares.stack` — after
   an upgrade, check that it still runs first, that a cross-origin request still gets 403 and that
   `server.cors: false` / `preview.cors: false` in `vite.config.js` still keep
   `Access-Control-Allow-Origin` off every response (e.g. `GET /src/main.js` with
   `Origin: http://localhost:5999`), see [LEVEL_STORAGE_API §5.3](../specs/LEVEL_STORAGE_API.md#53-origin-check);
   the harness uses `createServer` and, with `--dist`, `preview`; the build is relative —
   `base: './'` — and the level API mounts under `server.config.base`: after an upgrade run
   `npm run api:test` and, after `npm run build`, `npm run check -- --dist --base=project`; the
   launcher plugin, [`tools/vite-launcher.js`](../../tools/vite-launcher.js), writes the front
   page's list in `transformIndexHtml`: run `sandbox/launcher.json` with
   `--page=index.html --query= --fps=0`), **puppeteer-core** (the harness's
   `launch`, `mouse`, `keyboard` and `targetcreated` usage in [`tools/check.mjs`](../../tools/check.mjs)),
   **lil-gui** (the debug panel's theme overrides in `ui.css`) and the **@fontsource** packages
   (imported as CSS files by the UI, the editor and the launcher's `src/launcher/launcher.css`).
8. **Types.** Move `@types/three` together with `three` (both 0.186 today; a mismatch reports
   errors that are not the code's fault, or hides real ones), `@types/node` with the Node major
   version, and run `npm run typecheck`: renamed or removed API members show up as errors at
   every use (puppeteer 25's `clickCount` → `count` would have). Re-read the local casts over
   three.js internals and `@types/three` gaps — `OutputPass3` and `highPassUniforms` in
   `PostFX.js`, `ShaderQuad` (`FullScreenQuad._mesh`) in `viewport3d/Outline.js`,
   `MaterialProperties` (`renderer.properties`) in the editor's viewport types — and the
   `@ts-expect-error` in `tools/check.mjs` (`headless: 'new'`); the check cannot see whether
   they still hold (KNOWN_ISSUES TC-05).
9. Record the new version and anything that had to change in the commit message and in
   [KNOWN_ISSUES.md](KNOWN_ISSUES.md), and update the
   version everywhere the docs name it (`grep -rn "r186" docs README.md CLAUDE.md ARCHITECTURE.md`).

---

## 19. Add an enemy kind

A new hostile creature for combat levels (e.g. a spider). The binding rules are
[COMBAT.md](../contracts/COMBAT.md) §7 (roster, telegraph grammar, state machine, tokens, height
model), §9.3 (the `Enemy` interface), §10.3 (enemy sheets) and §15.6 (coverage). Read the brain
of the closest existing kind first — `slime.js` (hopper), `goblin.js` (melee flanker),
`archer.js` (ranged), `bat.js` (flier), `boar.js` (charger).

| # | File | Symbol | What to do |
| --- | --- | --- | --- |
| 1 | [`src/engine/level/ObjectCatalog.js`](../../src/engine/level/ObjectCatalog.js) | `ENEMY_KINDS`, `ENEMY_INFO` | **Append** the kind (never reorder — the inspector lists them in this order) and its node-safe traits `{ label, flier, boss, passive, humanoid }` (and `setpiece: true` for a kind only a set-piece campaign places — below). The `enemy` type's *Kind* select, the editor and the generators read these. `ENEMY_KINDS` is a plain list: the type check works from the `EnemyKind` union (step 2), so keep the two in step. |
| 2 | [`src/game/combat/defs.js`](../../src/game/combat/defs.js) | `ENEMY_DEFS[kind]` | Every field the other kinds have: `name, hp, atk, def, poise, mass, speed, aggro, leash, radius` (hurt), `moveRadius, body [y0, y1]` (the projectile height band, §7.1), `xp, gold [min, max], drops { heart, mana, draught }, token { type, cost }, flier, hover, passive, boss, labelY` (where bars and numbers sit). `scaledDef` scales it per level and elite — do not scale elsewhere. First add the kind to the `EnemyKind` union at the top of `defs.js`: the type check then requires its `ENEMY_DEFS` entry (`Record<EnemyKind, EnemyDef>`) and its brain in `BRAINS` (step 4). A new field goes into the `EnemyDef` typedef there (JSDoc, so the generator's Node program stays free of the combat code). |
| 3 | [`src/engine/pixel/MonsterSprites.js`](../../src/engine/pixel/MonsterSprites.js) | `ENEMY_SHEET_KINDS`, `KINDS[kind]` | A monster: frame size `fw × fh`, `columns` (at least `COMMON`: `idle0, idle1, move0–3, windup, attack, hurt, dead`, plus the kind's own poses), `aliases`, `spriteOptions`, `ramps()` and a `draw(p, view, key)` painter with a 1 px transparent margin. A humanoid: a character `HUMANOID_SPECS` entry and aliases onto the combat poses (`windup`, `attack`, `dead` …). Glowing texels (eyes, gems) use `glowTexel` (alpha 204, §10.1). Check the value contrast against grass (≥ 1.6, §10.3). Add the kind to the `ENEMY_SHEET_KINDS` type and to `createEnemySheet`'s `kind` union. |
| 4 | `src/game/combat/ai/<kind>.js` (new) and [`ai/index.js`](../../src/game/combat/ai/index.js) | the brain, `BRAINS` | A plain object with `init`, `engage`, `attack` and the optional members listed in `ai/index.js`. Timings in frames at the top of the file (`const F = (n) => n / 60`). **Telegraph grammar:** every attack — follow-ups too — has a wind-up ≥ 18 f, starts only while `e.canWindup(ctx)` (on screen), requests a token (`ctx.requestToken(e)`), and an area of r ≥ 1.5 or any ranged attack shows a draped ground marker whose progress reaches 1 when it resolves. Use `e.rng`, never `Math.random`; no imports of `Enemy.js` (pure helpers such as `aimVy` are fine). Type it like `goblin.js`: `/** @satisfies {Brain} */` on the object, `/** @type {Brain['engage']} */` (and so on) on each method, so parameters and arity come from the contract ([`combat/types.d.ts`](../../src/game/combat/types.d.ts)); module helpers get `@param {Enemy} e`, `{number} h`, `{CombatContext} ctx`; the brain state is a closed typedef (`XAI = Required<ReturnType<typeof x.init>>`) cast at each `e.ai` read — a field created later on `e.ai` must be added to it, as `GolemAI.weights` is. |
| 5 | [`src/game/combat/Enemy.js`](../../src/game/combat/Enemy.js) | `die` | Only if the death look differs: slimes burst `gooPoof`, every other kind `deathPoof` when the fade ends. Kind-specific branches elsewhere in `Enemy.js` / `CombatSystem.js` are few (`dummy` refill, `boar` stagger length, `golem` arena) — grep `kind ===` before adding one. |
| 6 | [`src/engine/audio/AudioSystem.js`](../../src/engine/audio/AudioSystem.js) | `COMBAT_SFX_NAMES` | Optional: the kind's own cue (like `slimeHop`, `batScreech`, `boarSnort`) — append to `COMBAT_SFX_NAMES`, **never** to `SFX_NAMES` (that list is part of the peaceful contract, COMBAT.md §2). |
| 7 | [`sandbox/enemy_ai.js`](../../sandbox/enemy_ai.js) | the check list | Checks for the brain against the scripted fake player (wind-up length and on-screen rule, token use, marker progress at resolve, a determinism dump run twice). |
| 8 | [`tools/make-cinderwatch-pass.mjs`](../../tools/make-cinderwatch-pass.mjs) | the combat objects of a zone | `coverage()` fails (and writes nothing) until a group of the new kind is placed. A new group id is an additive change to COMBAT.md §15.3 — record it there. Re-run the generator and read its rule report (rules 4–6, 14, 15, 17, 19 and 20 care about enemy homes). |

Comes for free: the editor (palette, inspector, 3D preview sprites through `createEnemySheet`, 2D
glyphs and start dots, soft warnings), spawning, separation, hit resolution, loot, XP, bars and
numbers, minimap dots, the warm-up (the level's sheets are painted and uploaded at load), the
`luminati-sprite3d-lit-fx-v1` program (no new program unless you add a material).

**A set-piece kind** (one only a set-piece campaign places, like *Vanquish the Evil Dragon*'s seven:
[DRAGON_CAMPAIGN.md §6.6–6.7](../contracts/DRAGON_CAMPAIGN.md#67-monsters-brutes-swarm),
[COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon)) follows the same steps, with
its files split by package:

| Step | Where a set-piece kind goes |
| --- | --- |
| 1 | `ENEMY_INFO[kind]` with `setpiece: true` — Cinderwatch's coverage then skips it; the dragon campaign's generator must place it (§0). |
| 2 | its `EnemyDef` in a package file under [`src/game/combat/defs/`](../../src/game/combat/defs/) (`BRUTE_DEFS` in `brutes.js`, `SWARM_DEFS` in `swarm.js`, `DRAGON_DEFS` in `dragon.js`), spread into `ENEMY_DEFS` by `defs.js` (Node-safe pure data; the kind still joins the `EnemyKind` union). A boss there also names its adds (`def.adds`), its bar's phases and `introOnSpawn` (V3). Fractional token costs are allowed (a swarm foe 0.75). |
| 3 | its painter in `src/engine/pixel/monsters/<kind>.js`, imported by `MonsterSprites.js`'s registry (a big kind lays its sheet out in strips — `layout`, read back with `sheet.cell(name, dir)`); its effect frames in `src/engine/pixel/fx/<package>Fx.js` (FxSprites' registry: the atlas grows, its base region stays byte-identical) and its particle presets in `src/engine/fx/presets/<package>.js` (spread into `PARTICLE_PRESETS`; unique names; a burst keeps to the pool of a burst the combat warm-up primes — only per-particle fields differ —, or `CombatSystem.warmup` must prime it, or its pool compiles mid-fight). |
| 4 | its brain in `src/game/combat/ai/<kind>.js`, in `BRAINS`. The set-piece hooks: `idle` for a besieger's work (also run in the ambient step: no aggro check there), `dead` for its own death throes, `ProjectileSpec.look` for its shots, any atlas frame as an effect (V8–V10). |
| 6 | its cue in `VQ_SFX_NAMES` (a rendered sound, [§17](#17-add-a-sound-effect) step 5), not `COMBAT_SFX_NAMES`. |
| 7 | its checks on the package's sandbox: `sandbox/brutes.*.json` and `swarm.*.json` (`brutes.js`, `swarm.js`), `dragon.*.json` (`sandbox/dragon.html`); `sprite_art.combat.json` hashes only the original eight kinds and the atlas's base region. |
| 8 | [`tools/make-vanquish-the-evil-dragon.mjs`](../../tools/make-vanquish-the-evil-dragon.mjs) places a group (with `besiege` or `swarm` as it needs), not Cinderwatch's generator. |

**A kind of a campaign's own** (one an owner in `Owners.js` holds, like *The Bells of Evermere*'s
eight) goes into that campaign's lazy enemy pack instead of the shared tables: [§34](#34-add-an-enemy-pack).

**Verify.**

```bash
npm run typecheck                                                                                                     # defs, brain, sheet kind
npm run check -- --page=sandbox/enemy_ai.html --query= --out=eai --fps=0 --script=sandbox/enemy_ai.actions.json      # all brains, your checks
npm run check -- --page=sandbox/sprite_art.html --query=mode=combat --out=sa --fps=0 --script=sandbox/sprite_art.combat.json   # sheets, contrast, the 86 unchanged hashes
node tools/make-cinderwatch-pass.mjs && node tools/make-cinderwatch-pass.mjs --check
npm run check -- --page=game.html --query="level=cinderwatch-pass&autostart=1" --out=cw_prog --wait=5000 --fps=0 --script=sandbox/combat.programs.json   # alone on the GPU (its frame-gap check, KNOWN_ISSUES TOOL-18)
```

Look at the sheet in `sprite_art.html?mode=combat` (every pose × direction) and at the kind in
the level (teleport there, `__game.combat.wake('<group>#0')`, read the screenshots — is the wind-up
pose readable under the highlight?). Then §16, `combat.play.json` (the fixed-step bot must still
finish; compare its `summary` line with the previous run), and the docs: COMBAT.md §7 (additive rows), [specs/OBJECT_CATALOG.md](../specs/OBJECT_CATALOG.md),
[architecture/modules/pixel.md](../architecture/modules/pixel.md),
[design/levels/cinderwatch-pass.md](../design/levels/cinderwatch-pass.md),
[user/PLAYING_THE_GAME.md](../user/PLAYING_THE_GAME.md) (the bestiary).

---

## 20. Tune combat (balance, feel, look)

Numbers live in a few pure-data places; change them there, never in scattered literals.

| What | Where |
| --- | --- |
| Enemy stats, XP, gold, drop chances, token costs, per-level and elite scaling | [`src/game/combat/defs.js`](../../src/game/combat/defs.js) (`ENEMY_DEFS`, `scaledDef`) |
| Enemy timings (wind-ups, cooldowns, ranges, speeds of moves) | the constants at the top of each [`src/game/combat/ai/*.js`](../../src/game/combat/ai/) brain (wind-ups ≥ 18 f, COMBAT.md §7.3) |
| Boss HP and phase thresholds · boss moves | `ENEMY_DEFS.golem` (`hp`, `phases`) · [`ai/golem.js`](../../src/game/combat/ai/golem.js) (weights, cooldowns, gaps, `STALL_*`) |
| Player curves (HP / MP / ATK / DEF per level, XP to next), skills, SP / MP costs, combo motion values, crits, roll / backstep, perfect dodge, draughts and price, the shop's wares (`SHOP_WARES`: price, one-time, upgrade and amount), lock-on, engagement, waystones | [`src/game/combat/rules.js`](../../src/game/combat/rules.js) |
| Hit-stop, shake, flash times, the look offsets (engaged DOF, hurt vignette, low-HP pulse) | [`src/game/combat/Feel.js`](../../src/game/combat/Feel.js) (`HIT_STOP`, `SHAKE`, `CombatLook`) |
| Effect colours and sizes · marker colours · the ember wall | [`CombatFx.js`](../../src/game/combat/CombatFx.js) · [`GroundMarkers.js`](../../src/engine/fx/GroundMarkers.js) · [`BossArena.js`](../../src/game/combat/BossArena.js) |
| Wind-up, elite and boss-hit tints | `WINDUP_HL`, `ELITE_HL` and `_writeFlash` in [`Enemy.js`](../../src/game/combat/Enemy.js) (Sprite3D highlight, KNOWN_ISSUES COMBAT-03) |
| Battle music thresholds · combat SFX | [`CombatMusic.js`](../../src/game/combat/CombatMusic.js) · [`AudioSystem.js`](../../src/engine/audio/AudioSystem.js) |
| Chase, return and zone rules (path search, replanning, leash, zone margin) | the constants at the top of [`Enemy.js`](../../src/game/combat/Enemy.js) (`NAV_EVERY`, `REPLAN_*`, `CHASE_COST`, `HOME_COST`, `ZONE_MARGIN`, `ZONE_LEAVE_S`) and [`Nav.js`](../../src/game/combat/Nav.js) (`CELL`, `CLEAR`, `STEP`, costs); `NAV_SEARCHES` in `CombatSystem.js` |
| Where the fights are (packs, levels, elites, chests, waystones, shopkeepers) and the region banners' `Lv a–b` | [`tools/make-cinderwatch-pass.mjs`](../../tools/make-cinderwatch-pass.mjs) (`ENEMIES`, the regions), then regenerate |
| *Vanquish the Evil Dragon*: the set-piece kinds' stats · Vorthrax (`hp` 8000, `poise` 1800) · his moves | [`defs/brutes.js`](../../src/game/combat/defs/brutes.js), [`defs/swarm.js`](../../src/game/combat/defs/swarm.js), [`defs/dragon.js`](../../src/game/combat/defs/dragon.js) (each header records its measured balance) · the moves table at the top of [`ai/dragon.js`](../../src/game/combat/ai/dragon.js); the packs, waves and levels in [`tools/make-vanquish-the-evil-dragon.mjs`](../../tools/make-vanquish-the-evil-dragon.mjs) |
| The swordmaster kit · the hero classes (cleric, ice mage, greatshield) | `SWORD_SKILLS`, `PLAYER_KIT_RULES` (`mpRegen` 1.5) in `rules.js` · `CLASS_STATS`, `KIT`, `VQ_AI` in [`src/game/party/rules.js`](../../src/game/party/rules.js) ([PARTY.md §12](../specs/PARTY.md#12-the-heroes-of-vanquish-the-evil-dragon-party-package)) |
| The sky dragon (volleys, `SKY_ATK`, the spectacle, the escape) · a boss's cold resistance · the ambient step's wake range, a swarm's calm after a fall | the constants at the top of [`SkyDragon.js`](../../src/game/combat/SkyDragon.js) (`SKY_ATK`, `SPECTACLE`, `ESCAPE`) · `BOSS_SLOW_MAX`, `BOSS_CHILL_MAX`, `BOSS_CHILL_REST`, `BOSS_TINT` in `Enemy.js` · `AMBIENT_RANGE`, `RESPAWN_CALM`, `MAX_SKY_DRAGONS` in `CombatSystem.js` |

Rules of thumb:

- **Cinderwatch Pass is balanced for a party of four**:
  the player with Rook and Sister Ilse (they join at the Waystone Camp, so the glade is fought by
  three) and Sela (at the Crossroads Waystone; everything after it by four). The balance is the
  level's own data — its enemy table and Cinderheart's HP (`ENEMY_DEFS.golem.hp` 5200, the golem's
  only level is this one); nothing scales with the party at run time (`ENEMY_DEFS`, `scaledDef`,
  the token budgets and the companions' numbers stay as they are), and solo play is hard by
  design. Measure with the bot recruiting the party (its default) and solo (`party: false`, for the
  report). Mind rule 15 (≤ 30 hostile start spots within 28 u; the peak is exactly 30 at (56, 70)
  today): more foes there fail the generator, so raise a pack's level instead (`scaledDef` per
  level: HP + 20 %, ATK + 12 %, XP + 25 %). A pack's level changed means its region banner's
  `Lv a–b` changes with it: rule 16 compares the two and fails the generator until they agree.

- **Vanquish the Evil Dragon is balanced for its level-10 party of four** (campaign.json
  `progress`: level 10, 5 draughts; the three heroes join in the opening): the waves and Vorthrax
  are tuned against the party, nothing scales with it. Measure with the campaign's probes — the
  fixed-step `waveProbe` / `bossProbe` of [`sandbox/party_vq.js`](../../sandbox/party_vq.js)
  (expect ±20 % per wave between seeds), `sandbox/dragon.balance.json` and
  `dragon.lair.balance.json` — and record the result in the def file's header. Its levels' packs
  live in the generator: a change there means regenerating the campaign (`--check` must then pass).
- **HDR colours:** bloom starts where a pixel's brightest channel (max of R, G, B — not luminance) passes 1.05. Keep marker
  and wind-up colours under it, or the phase-3 haze comes back (KNOWN_ISSUES COMBAT-15); use the
  highlight, not `uFlash`, for any tint longer than a few frames (COMBAT-03). Under the cinematic
  look (*Vanquish the Evil Dragon*'s default) bloom starts at 0.95 and lens streaks about 1.0 above
  that: keep the `hdr` of particles that overlap by the dozen low (Vorthrax's breath jets: 0.72;
  the arid dust: 1.1), or they turn into a white glare with streaks across the screen.
- **Telegraphs stay fair:** never below 18 f of wind-up, lanes lock 12–15 f before they fire, and
  the phase-3 × 0.75 still has to stay ≥ 18 f.
- **Pacing:** COMBAT.md §15.3 pins the XP pacing. Since the party-of-four table, on the Ruins route
  (the bot): Lv 2 after the glade's west half, Lv 4 after the branch, Lv 6 after the quarry, so
  the player meets Cinderheart at Lv 6 (it was the glade → Lv 2, a branch → Lv 3, the quarry →
  Lv 5). Changing XP, enemy counts, enemy levels or `xpToNext` changes the level the player meets
  the boss at — recompute that table.
- **The boss's length has a floor:** the greedy run (god mode, always attacking, alone) must stay
  ≥ 30 s for the fight and ≥ 7 s for phase 3 (`combat.boss.json` asserts it; today, at HP 5200,
  99.8 s on the fixture and 96.6 s on Cinderwatch at Lv 5, and 83.5 s in `combat.boss.cw.json`'s
  equipped greedy run with every chest and shop ware; 38.9 / 39.9 / 34.7 s at HP 1800). Raise
  `ENEMY_DEFS.golem.hp` if it drops below; the thresholds are fractions. The greedy run now steps
  ≈ 5 900 frames in one `eval`: run those two scripts alone (under a loaded GPU it could pass the
  harness's 180 s protocol limit; since 2026-10-22 the limit is 30 min — KNOWN_ISSUES TOOL-23 —,
  so it only takes minutes).
- **Measure, don't guess** (the 2026-09-28 balance pass, KNOWN_ISSUES COMBAT-12): the play-through
  bot ([`sandbox/combat_play.js`](../../sandbox/combat_play.js)) is deterministic in fixed step and
  has balance settings — `start({ route, skill, shop, party, … })`:
  - `route`: `'ruins'` (default), `'mire'`, `'full'` (a thorough player: the whole glade and both
    branches) or `'boss'` (a boss-only probe: `at` the Quarry Waystone, `kill` the groups to clear
    first, `player` = `setPlayer` values incl. `upgrades`, `delay` idle frames for another sample);
  - `skill`: `'expert'` (default; reads every telegraph) or `'human'` (the seeded human model:
    reacts 0.25 s late, misses 20 % of telegraphs, attacks in bursts at ≈ 30 % damage uptime,
    uses skills late, drinks below 30 % HP even mid-combo; an object of `{ reaction, miss, burst,
    pause, healAt, skillDelay, drinkBusy, seed }` overrides the preset);
  - `shop: false` skips the shops;
  - `party` (default true): its `join` tasks recruit Rook and Ilse at the camp and Sela at the
    Crossroads Waystone, by their talks; `party: false` plays alone (no `join` task, `/solo` in the
    summary line).

  `report()` / `verify()` add per-zone figures (`zones`: time, fight time, damage taken in shares
  of max HP, deaths, draughts, uptime, the companions' kills and downs — `allyKills` /
  `allyDowns` —, level / gold / stats at the end), `bossAttempts`, `damageBy` (per enemy kind and
  boss move), `bought` / `goldSpent`, `draughtsDrunk`, `bossUptime`, `segments` and `party` (the
  companions' kills, damage dealt and taken, downs, HP healed; the player's own damage and kills).
  Design targets, with the party: the glade teaches (≈ 0 damage), each branch is a step up, the
  quarry is the hardest normal zone, the boss takes 90–120 s at 30–35 % uptime, deaths are possible
  but not the norm, gold has something to buy. The final table of the party-of-four pass, the
  human model beside the party (three runs): the glade 28–35 s, the Ruins 65–99 s, the Mire 61 s,
  the quarry 77–98 s, Cinderheart 87–153 s; the player's own kills 46–51 %. Alone the human model
  wins only barely (4 draughts in the Ruins, 5 against Cinderheart). Run several `human` seeds (a
  boss probe per seed) — one run proves little.

**Verify.** The stepped scripts pin exact behaviour, so a balance change moves their numbers:

- `combat.fight.json` / `combat.fight.cw.json` — the combo's damage bands use `COMBO` motion values
  (hard-coded as `[1.0, 1.1, 1.8]` in `tests.combo()` of `sandbox/combat_fixture.js`) and the golden
  total at `seed(1)` (21 · 13 · 23 = 57 today, recorded in COMBAT.md §27.1 I12) changes with ATK,
  DEF, motion values or the crit rolls — update the recorded values in the same change and say why.
  `tests.costs()` asserts the SP / MP costs (A1 = 5 SP).
- `combat.boss.json` / `combat.boss.cw.json` — the greedy floor and the kneel cap (8 % of max HP);
  each alone on the GPU (the long greedy run).
- `combat.iframes.json` — the perfect-dodge window; `combat.death.json` — the gold loss (10 %).
- `enemy_ai.actions.json` — timings the brains assert (wind-up lengths, lane lock, paths, zones).
- `combat.play.json` / `combat.play.fast.json` — the fixed-step bot must still clear the level.
  Any gameplay change shows as a different `digest` in its `summary` line (compare the whole line
  with the previous run: time, level, gold, kills, deaths, the boss's phase times); its `trace`
  (the digest every 10 s of game time) tells where two runs part. Same tree → same digest on any
  GPU load, so it need not run alone. `combat.play.human.json` runs the human model;
  `combat.play.realtime.json` is the real-time feel check — that one alone on the GPU
  (KNOWN_ISSUES TOOL-17). All of them recruit the party (today `978c16d7` for `.json` and `.fast`,
  `fe4f3190` for `.human`; a solo run of `.fast` gives `d8d773df`); a solo run is a copy of a script whose start step reads
  `import('/sandbox/combat_play.js').then((m) => m.start({ party: false }))`, for the report only.
- `party.combat.json` — the companions in combat on the level's packs (the warden's glade fight,
  the hex, the leash, the lead, the arena): its recorded numbers move with the packs.

```bash
npm run check -- --page=sandbox/index.html --query= --out=play --wait=0 --fps=0 --script=sandbox/combat.play.json        # fixed step, ≈ 2.5–8 min
npm run check -- --page=sandbox/index.html --query= --out=playf --wait=0 --fps=0 --script=sandbox/combat.play.fast.json  # same digest, every 4th frame drawn
```

Record a tuning pass in COMBAT.md §27 (the section and the old → new value) and in
KNOWN_ISSUES COMBAT-12 if the balance picture changes; a change of whom the level is balanced
for (the party of four) is a design decision of its own: record it in COMBAT.md §27 and the
level's [design page](../design/levels/cinderwatch-pass.md). The region banners are
translated text: run `npm run i18n:check` and the worklist after changing them (§26).

---

## 21. Fix a failing type check

`npm run typecheck` ([`tools/typecheck.mjs`](../../tools/typecheck.mjs)) runs `tsc` on both
programs, prints every error and ends with one line per program (`typecheck tsconfig.json: ok
(1.2 s)` or `FAILED`). Extra arguments go to `tsc` (`npm run typecheck -- --pretty false` prints
one `file(line,col): error TSnnnn: …` line per error); one program alone:
`npx tsc -p tsconfig.json` or `npx tsc -p tools/tsconfig.json`. The rules are in
[CONVENTIONS.md §3.1](../development/CONVENTIONS.md#31-the-type-check).

1. **Start with the first error of each cluster** — one wrong declaration often produces dozens.
2. **Decide which side is wrong.** Usually the code you just changed. If a type is wrong (it says
   less or other than the code does), fix the type at its declaration: the contract types follow
   the code, and a JSDoc type that disagrees with the code is a stale comment.
3. **Fix the cause, never silence it**: no `@ts-ignore`, no `@ts-nocheck`, no `/** @type {any} */`
   cast. A narrow cast `/** @type {X} */ (expr)` is for correct code the checker cannot follow; an
   `@ts-expect-error` (with its reason on the line) for correct code that cannot be typed.

| Error | Usual cause | Fix |
| --- | --- | --- |
| TS2339 / TS2551 *Property 'x' does not exist on type 'Y'* (*Did you mean …?*) | a misspelt or renamed member; a field created lazily or by another module | fix the name at the use — after renaming a contract member, update every use (the contracts are additive: a rename needs a decision); declare a lazily created field by module augmentation in the folder's `types.d.ts` |
| TS2353 / TS2561 *Object literal may only specify known properties* | a misspelt key in a literal checked against a type (a hook object, a `HitSpec`, an option bag), or a new member missing from its typedef | fix the key, or add the member to the typedef |
| TS2345 / TS2322 *… is not assignable to …* | a literal widened to `string` or `number[]` (`stairs: 'S'` against `'N'\|'S'\|'E'\|'W'`, an anchor against a tuple); a value outside a union | type the declaration the literal is written in (`/** @type {TileDef} */`, a `@returns`), or fix the value |
| TS2554 *Expected n arguments, but got m* | a missing or extra argument; a parameter the code defaults but the JSDoc does not mark optional (`[name]`) | fix the call, or the JSDoc |
| TS8024 / TS8030 *JSDoc … does not match* | a `@param` name that is not a parameter; a method typed `@type {Brain['x']}` with another arity | fix the tag or the signature |
| TS2578 *Unused '@ts-expect-error' directive* | its cause went away | delete it (and the line in CONVENTIONS §3.1's list) |
| TS2344 *… does not satisfy the constraint 'never'* (in `ObjectBuilder.js`, `level/types.d.ts`, `world/types.d.ts`) | a catalog prop type without a `LevelObjectBuilder.build` case or `PropFactory` method; a `defaults.opts` key the method's JSDoc does not declare; an `ObjectExtras` key that is no catalog type | add the case, method or option ([§1](#1-add-a-placeable-object-type)) |
| errors only in `tools/…`, about `window`, the DOM or three.js | a module the generators import now reaches browser code, perhaps only through a type import | keep the type as JSDoc in a Node-safe module (like `combat/defs.js`) or in a `.d.ts` that imports no browser module |

**What the check asks for when you add …**

| You add | The check wants | Recipe |
| --- | --- | --- |
| an object type | the catalog entry (the level types derive from it); for a prop a `case` in `LevelObjectBuilder.build` and a `PropFactory` method whose `opts` JSDoc declares the catalog's default `opts`; default-less optional fields in `ObjectExtras` | [§1](#1-add-a-placeable-object-type) |
| a level or environment field | an optional member of `LevelEnvironment` / `LevelWater` (or `ObjectExtras` for an object field) in `level/types.d.ts` | [§11](#11-add-a-level-field) |
| an enemy kind | `EnemyKind` in `defs.js` → its `ENEMY_DEFS` entry and its `BRAINS` brain; the `ENEMY_SHEET_KINDS` / `createEnemySheet` kind unions | [§19](#19-add-an-enemy-kind) |
| a sound | its name in `SFX_NAMES`, `COMBAT_SFX_NAMES` or `VQ_SFX_NAMES` | [§17](#17-add-a-sound-effect) |
| an input action | its key in `DEFAULT_BINDINGS`; a runtime action through an `ExtraActions` augmentation | [§8](#8-add-an-input-action-game-key) |
| a particle preset / parameter | nothing for a preset; a `DEFAULTS` entry for a new parameter | [§3](#3-add-a-particle-preset) |
| an editor tool / event | `/** @type {Tool} */` on the tool; an `EditorEvents` entry for an event | [§10](#10-add-an-editor-tool) |
| an automation hook (`window.__game`, `__editor`, `__luminati`, `__game.combat`) | the member in its typedef — `GameHooks` above `Game._exposeGlobal`, `EditorHooks` in `EditorApp.js`, `LuminatiHooks` in `main.js`, `CombatHooks` in `combat/types.d.ts`. The objects are checked against them: a member added without its typedef line is an excess-property error, a typedef member never set a missing-property error. Then its row in [AUTOMATION_API.md](../specs/AUTOMATION_API.md) | — |
| a sandbox handle (`window.__x`) | a typedef next to its assignment in the sandbox file and a `Window` member in `src/globals.d.ts` | — |
| a `CombatContext` member | the member in `combat/types.d.ts`, its implementation in `CombatSystem._makeContext` and in the mock context of `sandbox/enemy_ai.js` (both are checked against it); COMBAT.md §9.2 | — |
| a field set lazily (`this._x ??= …`) | a module augmentation in the folder's `types.d.ts` | — |

**Verify.** Both programs report 0 errors. After a change of comments and types only, the build is
byte-identical — the proof the type-check pass used: build before and after into two folders
(`npx vite build --outDir <scratch>/a --emptyOutDir`, the same into `b`) and compare them
(`diff -r`).

---

## 22. Make a campaign or add a level to one

A story of several levels ([CAMPAIGN_FORMAT.md](../specs/CAMPAIGN_FORMAT.md)). The demo's
generator, [`tools/make-ferrymans-lantern.mjs`](../../tools/make-ferrymans-lantern.mjs), is the
template; [`tools/make-emberfall-interiors.mjs`](../../tools/make-emberfall-interiors.mjs) for
rooms behind doors, and
[`tools/make-vanquish-the-evil-dragon.mjs`](../../tools/make-vanquish-the-evil-dragon.mjs) for set
pieces — a campaign-wide look and hero, cutscenes directed with `shot` / `slowmo` / `title` /
`effect`, a burning village, swarms and a boss
([design page](../design/campaigns/vanquish-the-evil-dragon.md)).

| # | Step | Where / how |
| --- | --- | --- |
| 1 | The folder and `campaign.json` | `public/campaigns/<name>/campaign.json` (`format: "luminati-campaign"`, `levels: [{ id, at? }]`, `start`, `chapters`, `flags`; optional `look` — the page's post look, `player` — the hero's name, look and kit, `progress` — a new journey's level and draughts, `controls` — T / R turned off: [DRAGON_CAMPAIGN.md §5.1](../contracts/DRAGON_CAMPAIGN.md#51-campaignjson)); a generator writes it with `serializeCampaign` ([`CampaignFormat.js`](../../src/game/campaign/CampaignFormat.js)). The editor never creates a campaign. |
| 2 | A level | `levels/<id>.json` — the editor (Save As › Campaign folder, once one level of the campaign is open) or the generator. List its id in `levels`; give it `at` when it should join others at a seam. |
| 3 | Seams | On both levels the road leaves the map at the same plane coordinates and height; the border forest opens only there; a walk `exit` (no `entrance`) over the road's last 1.5 tiles on each side. |
| 4 | Doors and interiors | A Space `exit` (`mode: use`, `label`) naming an `entrance` in the target, the `entrance` on the door step, and the way back. Interiors: no `at`; `clock: false` with their own `timeOfDay`; `border: 'none'`, `outerScenery: false`, `minimap: false`; `camera.distance` ≈ 20. |
| 5 | Story | Talk scripts, `event` objects, story files ([§24](#24-write-a-story-talk-scripts-events-quests-cutscenes)); an exit's `requires` + `locked`; `when` / `unless` on objects (live on every type — `LIVE_STORY_TYPES`: houses, windmills, wells, waterfalls, critters, particle areas, enemy groups, chests and waystones too); chapters with variant files that keep every entrance other levels name. |
| 6 | Text keys | Every translatable text carries a key ([§28](#28-key-a-new-level-or-campaign)). A generator keys each level with `keyLevel(level, { root, file, base, shared })` (a chapter variant: `base` = its base level, already keyed; a base level with variants: `shared` = `copyKeys` of the variants' previous files, so an edit of the base splits off a new key and the variant keeps its translation), `campaign.json` with `carryCampaignText`, a story JSON file with `carryStoryFile` and a `.story` file with `retagStoryText` (each from its previous output, `previousOutput`, with `seededMint(<repository-relative path>)`), and fails on `keyIssueLines` / `fileKeyIssues` — as `make-ferrymans-lantern.mjs` does. A campaign made in the editor: Level › *Assign text keys* in each level, or `npm run i18n:keys -- --assign <name>`. |
| 7 | Check | `npm run level:check -- --campaign=<name>` (generators: call `checkCampaign` before writing, as the demo does) — no errors, read the warnings; `npm run i18n:keys -- <name>` — 0 problems. |
| 8 | Play | `game.html?campaign=<name>&new=1` (the launcher, `index.html`, lists the campaign and its level files by itself); the tour pattern: [`sandbox/campaign.travel.json`](../../sandbox/campaign.travel.json) (read `window.__game` again after every travel). |
| 9 | Docs | A design page in `docs/design/campaigns/` (with its scripted checks and measurements, as [the dragon campaign's](../design/campaigns/vanquish-the-evil-dragon.md)), the generator in CLAUDE.md, [architecture/OVERVIEW.md](../architecture/OVERVIEW.md) §1 and LEVEL_DESIGN_GUIDE §15. |

## 23. Add state that survives travel

Something the campaign should remember between levels or sessions (a quest stage, an item, a
defeated boss).

| # | File | What to do |
| --- | --- | --- |
| 1 | [`src/game/campaign/CampaignState.js`](../../src/game/campaign/CampaignState.js) or [`src/game/story/StoryState.js`](../../src/game/story/StoryState.js) | A field in the constructor, `toJSON` and `fromJSON` — validated there: a save is untrusted (clamp numbers, filter strings, drop unknown ids, cap map sizes, prototype-less maps). A change of meaning bumps `SAVE_VERSION`: older saves are then not read (a new journey starts and its first save writes over them). Prefer a story variable, an item or a quest if one will do: they need no code. |
| 2 | [`CampaignRuntime.js`](../../src/game/campaign/CampaignRuntime.js) | Write it in `save()` / `_leaveLevel()` (before `swapLevel` drops the level) and apply it in `_enterLevel()` / `onStart()` (a continued game). |
| 3 | `Game` | Never keep it on a level object (the level half is rebuilt on every travel, [GAME.md §3.9](../architecture/GAME.md#39-campaigns-the-level-half-and-swaplevel)); per-level objects go in `_buildLevel` and are released in `_disposeDetached`. |
| 4 | Verify | `campaign.travel.json` (travel there and back, reload and continue), `info()` / `state().campaign`; AUTOMATION_API §3.6 and CAMPAIGN_FORMAT §7 list the save's fields. |

## 24. Write a story (talk scripts, events, quests, cutscenes)

The language and the runtime: [STORY_SCRIPT.md](../specs/STORY_SCRIPT.md). The demo's generator,
[`tools/make-ferrymans-lantern.mjs`](../../tools/make-ferrymans-lantern.mjs) (`STORY_MAIN`,
`STORY_TEXT`, the `event` / `marker` / `talk` / `actor` objects), is the template.

| # | Step | Where / how |
| --- | --- | --- |
| 1 | Declarations | A campaign: `story/main.json` (`vars`, `items`, `quests` with named `stages` and `goals`, `actors`, `events`, `starts`) listed in campaign.json `story`. A single level needs none (undeclared items get a name from their id; `quest x start <title>` gives a title). |
| 2 | Dialogue | Recurring characters: an `actor` with a `talk` script in `story/<name>.story` (`== <id>` sections); one-off villagers: their own `talk` (the editor's script field). Branch with `if` / `choice`; vary with `cycle` / `seq` / `pick`; once-only with `once <key>` or `> [once]`. |
| 3 | Events | `event` objects: `use` (a prompt), `enter` / `leave`, `arrive`, `change`, `time`, `cleared`; `once` for one-time scenes; `if` as a guard. A cutscene starts with `cutscene`; name places with `marker` objects. Direct a set piece with `shot` (framing, orbit; a move waits unless `nowait`), `slowmo`, `flash`, `title`, `pose`, `effect` and `fade out … white`; an `arrive` script whose first `fade` is a `fade in` opens the level on black ([STORY_SCRIPT.md §9.2](../specs/STORY_SCRIPT.md#92-staging); *Vanquish the Evil Dragon*'s cutscenes are the examples). A villager posed (`pose <who> …`) is made with the festival sheet only because the story names it: name it by its id, actor or name. |
| 4 | Things that change | A flag set by the script and the objects' `when` / `unless` (live for every object: villagers, critters, every prop — a house too — and the combat objects — a pack that turns up, a chest that appears; tiles and heights only through a chapter variant). |
| 5 | Check | `npm run level:check -- --campaign=<name>` (or `-- <level>`): parse errors with line numbers, unknown names, undeclared items / quests, flags never set, exits that can never open. The editor's *Check for problems* and View › *Story preview* show the same. |
| 6 | Play | `game.html?campaign=<name>&new=1` (`&story=<preset>` to start further on); a scripted run like [`sandbox/story.play.json`](../../sandbox/story.play.json) with `__game.story.auto(true)` (read `state().story.errors`: 0). |

## 25. Add a story command or condition

| # | File | What to do |
| --- | --- | --- |
| 1 | [`src/engine/level/StoryScript.js`](../../src/engine/level/StoryScript.js) | A `SCRIPT_COMMANDS` entry (args, help — the editor's reference reads it) and its argument parsing in `commandArgs` (throw a clear error for every malformed form); its references in `cmdRefs` (the checks). A condition: a `REF_KINDS` kind or a `GAME_REFS` word (reserve the word in `RESERVED_WORDS` first — a name a later version gives meaning silently changes). |
| 2 | [`src/game/story/StoryRunner.js`](../../src/game/story/StoryRunner.js) | The command in `_cmd` (close a held dialog first if it takes time: `CLOSES_DIALOG`; honour `run.fast` — skipping must reach the same end state); a condition in `_get` / `_word` and `StoryState.basicReader`. No `Math.random`, no wall-clock timers (game-time `_wait`). |
| 3 | Checks | [`src/engine/level/StoryChecks.js`](../../src/engine/level/StoryChecks.js) / [`tools/lib/campaigncheck.mjs`](../../tools/lib/campaigncheck.mjs) for any name the command refers to. |
| 4 | Text | A command that shows text gets its text slots in `scriptTextSlots` (StoryScript.js): a slot whose text is not blank makes its line hold text (`holdsText`), so the line carries a `#line:` tag; `parseScript` puts the tag's key on the node (`tk`, an option's `tk`; a command with a second text, like `banner`'s subtitle, needs its own `<GUID>.2` case where `parseScript` sets `tks` and in `slotKey`), the runtime shows it with `loc(node.tk, text)` in `_cmd` (values filled after) and the extractor lists it by the same tag (`scriptStrings`, `slotKey`). The editor and the generators tag such lines through `TextKeys.js` (`scriptTextLines`, `retagScript`, `retagStoryText`) with no other change; a line that already shows text keeps its tag when the command changes. A name it shows is a term (`term(name)`). Shipped scripts that use a command which newly shows text need tags: `npm run i18n:keys -- --assign <file>` (generated files: re-run the generator). |
| 5 | Tests | [`tools/test-story.mjs`](../../tools/test-story.mjs) (`npm run story:test`): the parse, its errors, its references; a harness step with `__game.story.run([...])` (ad-hoc lines carry no keys: they stay English and record a `nokey` miss each in ja / zh; to check a translated text, use the command in a level's or story file's script and run a tour of it in ja). |
| 6 | Docs | [STORY_SCRIPT.md §5](../specs/STORY_SCRIPT.md#5-commands) (or §3), AUTOMATION_API if a hook changes, I18N.md §4.2 if it adds text slots. |

**A new `effect` or `pose` name** (the set-piece commands' vocabulary; no new command):

- **Effect.** The name in `EFFECT_NAMES` ([`StoryScript.js`](../../src/engine/level/StoryScript.js):
  the parser accepts only these; the editor's reference and the checks follow) and a recipe in
  `RECIPES` of [`src/game/story/Effects.js`](../../src/game/story/Effects.js) —
  `{ pools, play(game, x, y, z, scale, rng) }`; the `EFFECTS` registry throws at import without
  one. Build it from the existing burst styles (`POOLS`: a new style is a new burst pool and a
  program to compile), the `sound` / `shake` / `glare` helpers (a sound from `VQ_SFX_NAMES`) and
  the given seeded `rng` (never `Math.random`: fixed-step runs repeat); later layers are jobs of
  the effects' schedule in game time (`tick`; a skip `clear`s them). Nothing more to warm:
  `StoryRunner.attachLevel` primes the pools of every effect the level's scripts and the story
  files name (`_effectNames`; a story file's lines by `EFFECT_LINE`, also `* effect …`
  alternatives), before the game's warm-up.
- **Pose.** The name in `POSE_NAMES` (StoryScript.js) and how sheets play it in `POSE_PLAYS`
  ([`StoryRunner.js`](../../src/game/story/StoryRunner.js)): first the festival sheet's animation
  or `poses` columns ([`FestivalPoses.js`](../../src/engine/pixel/FestivalPoses.js) — a new
  column there leaves the plain sheet's six columns byte for byte), then the combat sheet's columns
  (`cast`, `wind`, `tuck`) for the player and members on a combat level. Who is posed gets the
  festival sheet through `Game.posed` with no further change.
- Then use it in the generator that owns its coverage — today
  [`tools/make-vanquish-the-evil-dragon.mjs`](../../tools/make-vanquish-the-evil-dragon.mjs), whose
  `coverage()` wants every pose, effect and flash colour (for a name another campaign brings, see
  [CINEMATIC_CAMPAIGNS.md §2.3](CINEMATIC_CAMPAIGNS.md#23-engine-or-data)) — and run
  `npm run story:test` and the director's checks (`sandbox/story.cine.json`, `--page=game.html --query= --fps=0 --wait=500`).

## 26. Translate or fix content text with the worklist

The tables of `public/i18n/<lang>/` hold the translations of level, campaign and story text and of
`dialogue.js` ([I18N.md §4](../specs/I18N.md)); the names follow
[I18N_GLOSSARY.md](../specs/I18N_GLOSSARY.md). Never edit a table's `source` by hand, and never
write a translation into a level, campaign or story file.

| # | Step | Where / how |
| --- | --- | --- |
| 1 | Keys | `npm run i18n:keys` — every text keyed, 0 problems. A text with no key cannot be translated (it is no unit). The editor keys its edits itself; a file edited by hand: `npm run i18n:keys -- --assign <file or campaign>` keys its new texts, `--fix` splits a key whose copies now hold two Englishes (it reads the tables to decide which copy keeps the key, and moves every language's unit with the new one). Generated files: re-run their generator. |
| 2 | Check | `npm run i18n:check -- --lang=ja` — per table: untranslated (a new text, a new page: the others stay translated), *changed* (the same key, other English: the game shows English until it is reviewed; a hint when the old English now sits at the key beside it — keys out of step after a hand edit: `--fix`), *orphans* (no source holds the key, or no reader shows the term), *no key* (one warning per table: step 1). |
| 3 | Write | `node tools/i18n-worklist.mjs --lang=ja --table=levels/emberfall [--format=po]` → `.check/i18n-worklist/ja/levels/emberfall.json` (version 3, or `.po` for a CAT tool): each untranslated or changed unit with its key (the GUID; PO `msgctxt`), English, where it is used (readable `where` notes), the speaker and the lines around it; a changed one with `previous` (PO: fuzzy, empty `msgstr`, `#| msgid` the old English, the old translation in a `#.` note); translation-memory `suggestions` (the same English translated elsewhere); untranslated terms apart. It says how many texts had no key. |
| 4 | Fill | `target` (PO: `msgstr`, then clear the fuzzy flag). Keep the markup: gold `{…}` (a term's span reads as the term), `${…}` values, `\n`, key hints, arrows (I18N.md §4.4). Names as in the glossary. |
| 5 | Merge | `node tools/i18n-worklist.mjs --merge=.check/i18n-worklist/ja [--dry-run]`. It skips blanks, fuzzy entries, entries whose English changed since and keys that are no text key, and refuses markup errors, tables it cannot read (no JSON, not version 3) and worklists that are not version 3. `--force=<kind>` (`fuzzy`, `english`, `markup`, `table`, `sources`) only for a reason you can name. |
| 6 | Prune | `node tools/i18n-worklist.mjs --prune --lang=ja` drops the orphans left (a deleted villager's lines). Write the worklist first: an orphan's translation is offered as a `suggestion` for the same English until it is pruned. It refuses a table whose sources do not read. |
| 7 | Verify | `npm run i18n:check -- --strict --complete` (the shipped languages: 0 errors, 0 warnings, 0 untranslated) and the tours of what changed in that language ([TESTING_AND_VERIFICATION.md §8.5](../development/TESTING_AND_VERIFICATION.md#85-languages-and-fonts)): 0 misses. |

A new shipped level or tracked campaign gets its empty tables (and its `index.json` entry) from
`node tools/i18n-worklist.mjs --init`; a new language from `--init --lang=<code>`, plus its UI
string tables and fonts (I18N.md §2, §5).

## 27. Add a display site or a translatable field

A place where the game shows text from data, or a catalog field players read. The display and the
extractor must read the same key from the data, or the text never finds its translation (a miss in
the tours).

| # | File | What to do |
| --- | --- | --- |
| 1 | The display site | Prose: `loc(key, english, kind)` with the key the object shown holds, read with the readers of [`ContentKeys.js`](../../src/engine/i18n/ContentKeys.js): `textKeyOf(obj, field)` for a one-string field (`textKeyOf(level, 'subtitle')`, `textKeyOf(level, 'title.<k>')`, a campaign's or chapter's), `pageKeyOf(obj, field, i)` for a page, `dialogueKeyOf` / `choiceKeyOf` for a villager's pages, a script node's `tk` (an option's `tk`, a banner's `tks`), a built story's `textKey` — never a key formatted or remembered by hand. Read it from the object itself (the villager's `def.titleKey`, an interactable's `text.keys`, its `object`), so a chapter variant or a room uses its own file's keys. A list field pages with `textPages` / `dialogueUnits` and reads the raw indices. A text without a key comes back as `''`: `loc('', english)` shows the English and records a `nokey` miss (never a translation found by the English: key the data, [§28](#28-key-a-new-level-or-campaign)). A name: `term(name)`. A code default for blank data: a `t('game.default.<id>')` UI string; a built-in prompt verb: `builtinLabel`. Translate first, fill values after (`interpolate`, `contentFormat`); a lookup for text not shown now goes in `quietly(() => …)`. Never write the result back into data or state. |
| 2 | Code text | A line of the game's own: `loc('<ns>.<name>', 'English')` with both literal (`scanLocCalls` extracts it into `common`). |
| 3 | [`ObjectCatalog.js`](../../src/engine/level/ObjectCatalog.js), [`ContentKeys.js`](../../src/engine/i18n/ContentKeys.js) | A new text field: `i18n: true`, optional and absent by default (a new default rewrites every level on its next save). Prose goes into `TEXT_KEY_FIELDS` with its kind (`text`, `lines`, `dialogue`, `script`), so the editor, the generators and `i18n:keys` key it, the cleaners keep its keys and the readers find them; a name goes into `TERM_FIELDS` ([`ContentStrings.js`](../../src/engine/i18n/ContentStrings.js)) and the self-test's `TERMS`. `npm run keys:test` fails until the catalog and `TEXT_KEY_FIELDS` agree. A prose field not read as a line goes into `UNIT_KINDS`. A new level-root, campaign or chapter text goes into `LEVEL_TEXT_FIELDS` / `CHAPTER_TEXT_FIELDS`. |
| 4 | [`ContentStrings.js`](../../src/engine/i18n/ContentStrings.js) | `objectStrings` (or the story / campaign part) lists the field with the key it reads from the data (the same reader as the display), its English and kind — and only where the game shows it (the "left out" rules, I18N.md §4.6). |
| 5 | Keys and tables | The shipped files' texts of the new field have no key yet: `npm run i18n:keys -- --assign <file or campaign>` for hand-made files, the generator for generated ones (`npm run i18n:keys` then reports 0 problems). `npm run i18n:check` now lists the texts as untranslated in the tables that show them: translate them ([§26](#26-translate-or-fix-content-text-with-the-worklist)). |
| 6 | Verify | `npm run keys:test`, `npm run i18n:test` (add a case to [`tools/test-i18n.mjs`](../../tools/test-i18n.mjs) for a new extractor rule), `npm run typecheck`, then both tours in `--lang=ja` and `--lang=zh`: `sandbox/i18n.tour.json` on a level that shows the text and `sandbox/i18n.campaign.json` for campaign, story or party text — 0 misses, and the English suites unchanged. Docs: I18N.md §4.2 / §4.6 / §4.8, OBJECT_CATALOG.md for a field. |

## 28. Key a new level or campaign

Every translatable text needs its text key in the data before it can be translated
([I18N.md §4.2](../specs/I18N.md#42-keys-and-lookup)); a text without one stays English in every
language (a `nokey` miss in the tours) and the checks list it as *missing* / *no key*. Keys are made, never typed:

| Where the files come from | How they get keys |
| --- | --- |
| The editor | Every text placed or typed gets a key at once, and every edit keeps it. A level from before keys (or one written by hand) is keyed by Level › *Assign text keys* (one undo step; in a campaign it shares a chapter variant's base keys and a copy's shipped-level keys where the English is the same), then saved. |
| A generator | `keyLevel` after normalizing ([§12](#12-create-a-new-level-with-a-generator-script)); a campaign's files with `carryCampaignText`, `carryStoryFile`, `retagStoryText` ([§22](#22-make-a-campaign-or-add-a-level-to-one)). Fail on any key issue. |
| A file written or edited by hand | `npm run i18n:keys -- --assign <public/levels/x.json or campaign name>`: keys every keyless text (seeded by the file's repository-relative path and the text, so a re-run gives the same keys), drops stray keys, re-keys a repeated one; it refuses while a key has two Englishes (run `--fix` first). It never writes a generated file (it names the generator) and never touches an untracked file unless that file is named. |

Then: `npm run i18n:keys -- <file or campaign>` (0 problems), `npm run level:check -- <name>` (or
`--campaign=<name>`), and for a shipped level or campaign its tables
(`node tools/i18n-worklist.mjs --init`, then [§26](#26-translate-or-fix-content-text-with-the-worklist)).

## 29. Make a cinematic campaign

A campaign with directed cutscenes, set pieces, waves or a boss — usually too big for one agent. The
mechanics are [§22](#22-make-a-campaign-or-add-a-level-to-one) and [§24](#24-write-a-story-talk-scripts-events-quests-cutscenes);
the practice, the reasons and the numbers are in [CINEMATIC_CAMPAIGNS.md](CINEMATIC_CAMPAIGNS.md)
(the lessons of *Vanquish the Evil Dragon*). In order:

| # | Step | Where / how |
| --- | --- | --- |
| 1 | What the campaign gets by data and what it lacks; the open issues it inherits (KNOWN_ISSUES VQ rows); the requested beats as a numbered list, verbatim; each rule of the brief traced to the engine path that would break it; scope choices written down | [guide §2.0](CINEMATIC_CAMPAIGNS.md#20-what-the-next-campaign-gets-by-data), [§2.1](CINEMATIC_CAMPAIGNS.md#21-the-beats-in-the-requesters-words) |
| 2 | Parallel read-only surveys of every gap (file:line, "not found", hard limits, the reasons behind the invariants in the way) | [§2.2](CINEMATIC_CAMPAIGNS.md#22-survey-the-engine-first) |
| 3 | Decide engine vs data: optional fields absent by default, a catalog flag per feature family and which generator covers each new name, a climate switch instead of tile types, campaign-wide choices in `campaign.json`, new randomness on new streams | [§2.3](CINEMATIC_CAMPAIGNS.md#23-engine-or-data) |
| 4 | The contract: ownership by file and function, names, formats, invariants, stubs, a limits table, overlay and layer tables, command semantics, boss status rules, numeric targets, cutscene length budgets, a bundle budget, D-rows (model: [DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md)) | [§2.4](CINEMATIC_CAMPAIGNS.md#24-the-contract) |
| 5 | A foundation: every name a working stub, per-owner registries registered from lazy chunks, green on the whole regression set (every generator's `--check`, Vanquish's included); builders branch from it | [§2.5](CINEMATIC_CAMPAIGNS.md#25-the-foundation) |
| 6 | If the gap list needs more than one builder ([guide §3.1](CINEMATIC_CAMPAIGNS.md#31-the-phases)): builders in worktrees with file-based briefs and a five-section report; merge as they report, apply cross-owner edits with a guard and the owner's checks | [§3.2–3.4](CINEMATIC_CAMPAIGNS.md#32-briefs) |
| 7 | Direct the cutscenes: the opening on black, speakers abreast, a shot per speaker, blocking commands aligned with what they frame, overlays off, world facings, homes re-set per variant | [§4](CINEMATIC_CAMPAIGNS.md#4-directing-cutscenes); [§24](#24-write-a-story-talk-scripts-events-quests-cutscenes), [§25](#25-add-a-story-command-or-condition) |
| 8 | The author's second round after the art merges; your own screenshots of every level and hour under the campaign's look | [§3.1](CINEMATIC_CAMPAIGNS.md#31-the-phases), [§6.1](CINEMATIC_CAMPAIGNS.md#61-judge-under-the-shipped-look) |
| 9 | Combat set pieces: the ambient step gated at every sink, hazards harmful only in a fight, boss status caps and HP from measured DPS, no respawn through Continue, probes run several times | [§7](CINEMATIC_CAMPAIGNS.md#7-combat-set-pieces); [§19](#19-add-an-enemy-kind), [§20](#20-tune-combat-balance-feel-look) |
| 10 | Audio: names first, the scores lazy and pre-rendered, a mood written as numbers, a critic | [§9](CINEMATIC_CAMPAIGNS.md#9-audio-and-music); [§17](#17-add-a-sound-effect), [§30](#30-change-a-vanquish-score-or-instrument) |
| 11 | Reviewers by lens (play feel with real keys, cinematography at real speed, technical invariants, code in Node); fixers = the builders resumed, each fix proven and checked against the beats | [§3.6–3.7](CINEMATIC_CAMPAIGNS.md#36-reviewers) |
| 12 | Bundle, then translations (tables `--init`ed as soon as the text exists, a tour along the real path), then the docs pass and the contract *as built* | [§3.8](CINEMATIC_CAMPAIGNS.md#38-bundle-translators-docs), [§10](CINEMATIC_CAMPAIGNS.md#10-performance-and-the-bundle), [§11](CINEMATIC_CAMPAIGNS.md#11-languages) |
| 13 | Register the campaign and its generator where they are listed by hand (`GENERATED` in `tools/i18n-keys.mjs`, the pinned table list in `tools/test-i18n.mjs`, the i18n campaign tour, the docs that list campaigns) | [§13.4](CINEMATIC_CAMPAIGNS.md#134-registration-points) |
| 14 | Before calling it done: the real-journey check, every chapter preset, digests and hashes (Vanquish's suites too), i18n, build, `docs:check`; say what nobody verified (listening, a human play-test) | [§12](CINEMATIC_CAMPAIGNS.md#12-verification), [§13](CINEMATIC_CAMPAIGNS.md#13-checklists) |

## 30. Change a Vanquish score or instrument

*Vanquish the Evil Dragon*'s six tracks: the scores and their kit, the live instruments, the
rendered ones, the music lane
([audio.md §6.2 – 6.5](../architecture/modules/audio.md#62-vanquish-the-evil-dragons-tracks-score_tracks)).
Nothing here can be heard by the harness: every step is a measurement, and the last is asking a
human to listen.

| You change | Where | Also watch |
| --- | --- | --- |
| Notes, a voicing, a section's plan, a mix level or EQ | `src/engine/audio/vanquish/Scores.js` (the plan above each section) | the event hashes `vq:test` prints; a new rendered key costs bytes (step 7) |
| An orchestration rule, a kit helper, the event contract | `vanquish/ScoreKit.js` (types: `ScoreEvent`, `ScoreBusName`, `ScoreEqName`) | every track's events move: compare all six; contract changes additive |
| A live instrument (strings, solo cello, fiddle, brass, choir, organ, drone) | `vanquish/ScoreVoices.js` (`SPECTRA`, `SUB_FILTERS`, `LEVEL_DB`, `DESKS`, `FAMS`, the voice functions) | the regression probes; the cost (`only=cost`); `warmVoices` still warms what it plays |
| A rendered instrument (drums, timpani, bells, metals, lute) | `vanquish/MusicRenders.js` (`jobOf`, `eventKeys`, `PLAY`, `SCALE`), `RenderKit.js` | its keys and bytes; the tails' and rolls' probes; a recipe's change is a new render of every key it makes |
| The lane, priming, keeping, the start gate | `MusicRenders.js`, `VanquishAudio.js`; `AudioSystem.js`, `Game.js`, `CampaignRuntime.js` are the game chunk (step 8) | the in-game music watch; `story:test` for `StoryRunner`'s priming |

1. **Read first**: the plan above the section, [audio.md §6.2](../architecture/modules/audio.md#62-vanquish-the-evil-dragons-tracks-score_tracks)
   (the kit's rules, the contract) and KNOWN_ISSUES VQ-06, VQ-19 – VQ-24. Keep the names
   (`MUSIC_TRACKS`, `SCORE_SECTIONS`, `MUSIC_ROLE_SECTIONS`, the sections, `order`) and, unless the
   user asks, each track's tempo, mode, bars, themes and character. Velocities are dynamics 0–1;
   balance goes into `mix` and `eq`, never into a velocity above 1. Randomness: the track's build
   RNG in the score, `m.rng` at play — never `Math.random`, `a._rng` or `a._vrng`; a render is
   seeded by its key. Never retune AudioSystem's shared instruments (`_pluck`, `_harpBuffer`, `_pad`,
   `_flute`, `_taiko`, `_sawBass`, `_bell`). Nothing under `vanquish/` imports `VanquishAudio.js` or
   `AudioSystem.js`.
2. **Before editing, keep a copy of the audio code** for the compare mode:

   ```bash
   mkdir -p .check/vq_old/base
   git archive HEAD src/engine/audio | tar -x -C .check/vq_old/base
   cp -r src/engine/utils .check/vq_old/base/src/engine/
   ```

3. **In Node, after every edit** — the type check and the score test (≈ 1 s; a broken rule prints
   its bar; `--verbose` lists every lane and interval miss):

   ```bash
   npm run typecheck
   npm run vq:test
   ```

   A change of the character guard's numbers (the dark sections' minor and dissonant shares) is a
   change of character: say why in the report, or move the dissonance instead of deleting it.
4. **The QA page, alone on the GPU** (never edit `src/` while a run is in flight — Vite serves the
   live files). Read `summary().music`'s row of every section you touched against
   [audio.md §6.5](../architecture/modules/audio.md#65-vanquishs-music-measured) (loudness, true
   peak, below 250 Hz, centroid, the lead's clarity, voices and nodes):

   ```bash
   npm run check -- --page=sandbox/vq_audio.html --query= --out=vqa --fps=0 --wait=500 --strict --script=sandbox/vq_audio.json          # 38 checks, ≈ 2.5 min
   npm run check -- --page=sandbox/vq_audio.html "--query=only=music&stems=1" --out=vqa_stems --fps=0 --wait=500 --strict --script=sandbox/vq_audio.json
   npm run check -- --page=sandbox/vq_audio.html --query=only=cost --out=vqa_cost --fps=0 --wait=500 --strict --script=sandbox/vq_audio.json   # 12 checks, ≈ 4 min: after an instrument change or a denser score
   ```

5. **Old against new** (the compare mode): every row and the character report of the copy beside
   the current code; for a change meant to change no sound (a refactor, a speed-up) add `&diff=1`
   (call traces and sample matches against the code's own drift):

   ```bash
   npm run check -- --page=sandbox/vq_audio.html "--query=old=../.check/vq_old/base/src/engine/audio" --out=vqa_cmp --fps=0 --wait=500 --script=sandbox/vq_audio.compare.json
   ```

6. **An instrument**: the default run's regression probes must pass — a slurred join (solo cello,
   horn, violins), a slur cut by a switch, far drums under near ones, the metals' tails as played,
   the rolls' landings; play the section on the page (▶ in a real browser, `npm run dev`) and listen
   if you can.
7. **The budgets**: ≤ 16 MiB of renders a track (`dragon` is at 15.76), ≤ 32 MiB for all, ≤ 48
   voices, ≤ 300 voice nodes, ≤ 100 instance nodes (`siege` A at 93), the render cost ≤ 2.75 ×
   Emberfall's. A new key (a pitch, a toll decay, a roll length) is a new render: reuse one where
   the music allows.
8. **In the game and the build**: the campaign's suites with their music watch (`missed` 0, every
   line's track within 0.5 s, the bytes kept, no render block of 8 ms or more outside a load), the
   lazy check, the peaceful audio, and the chunks — the game chunk has about 11 kB left of its
   budget (382.31 kB), so keep Vanquish-only code under `vanquish/`:

   ```bash
   npm run check -- --page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1" --out=vq_open --wait=0 --fps=0 --strict --script=sandbox/vanquish.opening.json
   npm run check -- --page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&story=lair" --out=vq_boss --wait=0 --fps=0 --strict --script=sandbox/vanquish.boss.json
   npm run check -- --page=game.html --query=autostart=1 --out=vq_lazy --fps=0 --wait=0 --strict --script=sandbox/vq_lazy.json
   npm run check -- --page=sandbox/combat_audio.html --query= --out=caudio --fps=0 --wait=1000 --strict --script=sandbox/combat_audio.actions.json
   node tools/check-chunks.mjs
   ```

   (also `vanquish.siege`, `vanquish.festival` with `&story=festival`, `vanquish.journey` (no preset),
   `fix_director.travel` with `&story=lair` and `--wait=3000`; `npm run story:test` after touching
   `StoryRunner`'s priming).
9. **Docs**: the numbers of audio.md §6.2 – 6.5 (the register plan, the mix table, the measured
   table, the bytes), a history entry for a large change, KNOWN_ISSUES for what you leave open —
   and say in the report that nobody listened (VQ-06).

## 31. Improve or add a combat effect

A spell, hit, projectile or status look. The practice, the tools with their numbers and the
measured traps are in [design/COMBAT_VFX.md](../design/COMBAT_VFX.md); the worked example is
[`src/game/party/IceSpellFx.js`](../../src/game/party/IceSpellFx.js). In order:

0. **Find the owner and its check** (`HeroFx`, `SpellFx`, `CombatFx`: they differ in what they can
   draw) and take a baseline on master ([§1](../design/COMBAT_VFX.md#1-start-here)).
1. **Plan the beats** (anticipation → impact → hold → release) with the hit at the move's own
   gameplay time; decide what lights, what stands in 3D, what lies on the ground
   ([guide §2](../design/COMBAT_VFX.md#2-the-approach), [§6.3](../design/COMBAT_VFX.md#63-staging-anticipation--impact--hold--release)).
2. **Stay cut-out** near characters: FX quads with `a` / `soft` dither, glow texels and
   `setGlow`, `setHighlight` for long tints; blend only flat ground decals or additive layers
   ([§3](../design/COMBAT_VFX.md#3-constraints-and-why), [§4](../design/COMBAT_VFX.md#4-the-toolbox)).
3. **Colour by the max channel** against the bloom and the halo gate; body and lit layers where the
   hue must shift; light with `World.acquireSpellLight` (one of the game's 4 combat VFX lights: never a lamp, never
   a new light; handle null and a dead handle, `held` false); day and night factors
   ([§4.1](../design/COMBAT_VFX.md#41-brightness-hdr-bloom-exposure-and-the-tone-map), [§4.8](../design/COMBAT_VFX.md#48-spell-lights--the-combat-vfx-lights), [§6.10](../design/COMBAT_VFX.md#610-day-and-night-factors)).
4. **Package it**: a lazy module made only where the effect can play, engine modules in
   `COMBAT_PURE`, everything warmed at load, hushed in scenes, freed on travel; new atlas frames pack
   after every existing late frame (`late: true` works only once: diff `fxAtlasLayout()` before and
   after), retired ones in `RESERVED` ([§6.12](../design/COMBAT_VFX.md#612-package-the-effect),
   [§4.10](../design/COMBAT_VFX.md#410-the-fx-atlas-frames-that-do-not-move)).
5. **Judge and measure** at 1280 × 720 and 1920 × 1080, noon / golden hour / night, on the brightest
   level under its shipped look, effects stacked: crops, the white-clip share (smallest channel,
   from the canvas, render scale locked) against master, GPU time at the peak, a layer-off grid; programs at load = after, the point lights the lamps + 4 throughout (every lamp handle the
   pool's, on one of its descriptors or parked, no spell's light refused, the VFX lights free afterwards), the cast frame's CPU
   time, the digests ([§8](../design/COMBAT_VFX.md#8-how-to-judge-and-measure)).
6. Walk the [checklist](../design/COMBAT_VFX.md#5-checklist); then [§16](#16-regression-check-before-you-finish).

**A hero's look** (2026-10-22: *Vanquish the Evil Dragon*'s four heroes each have one — the ice
mage's [`IceSpellFx.js`](../../src/game/party/IceSpellFx.js), the cleric's
[`HolySpellFx.js`](../../src/game/party/HolySpellFx.js), the greatshield's
[`EarthSpellFx.js`](../../src/game/party/EarthSpellFx.js), the swordmaster's
[`SwordmasterFx.js`](../../src/game/combat/SwordmasterFx.js)). Improve the package that owns the
move; for a new class or kit, copy their shape:

| Part | What to do |
| --- | --- |
| Stage and director | A `LookStage` (`src/game/combat/types.d.ts`: `warmup`, `endWarmup`, `update(dt, active, frameDt, ambient)`, `dropLights`, `dispose`, `info`) held by `CombatSystem` (a field and `combat.looks`), made in `load`'s parallel `import()` only where the hero can fight (`classMayFight` in `src/game/party/mayFight.js`, or the player's kit) and before the player and the allies; one director per hero (`mc._ice` / `_holy` / `_earth`, the player's `pc.look`). Its own lazy chunk; a new engine module of it in `COMBAT_PURE`; a `.none` suite proving it is neither made nor fetched elsewhere. |
| Hooks | The look draws from the hook calls `MemberCombat` / `PlayerCombat` make at the move's frames, and reads their state (`mc.move`, `mc.frame`, the fields …) read-only. Never move a gameplay line, never draw from `sys.rng` / `mc.rng` / `sys.tags`, never `shake`, never write an enemy sprite's flash, highlight or opacity; heroes' highlights go through the cleric's stage (`HolyStage.highlight` / `forget`). A missing hook is a visual-only line in the owner's file, with the digests to prove it ([COMBAT.md §28](../contracts/COMBAT.md#28-party-allies)). |
| Its own clocks | Its own seeded `RNG` (`hashString('<pkg>:' + id) ^ sys.seedValue`, reseeded in `clear`), `hash2` for flickers; its own `SpellFx` batch, whose records it keeps a reference to are `life: Infinity` (a pooled record is reused by another effect) ([§6.11](../design/COMBAT_VFX.md#611-visual-only-deterministic-on-the-right-clock)). |
| Warm-up | Everything it can draw made in `warmup(far)` and freed in `endWarmup`, one halo-weighted quad if it calls `quads.enableHalo()` (no argument: `HALO_STRENGTH`); programs at load = after a full fight on every level where it plays. New atlas frames in a new generation (`late: 2` is the swordmaster's, frozen; next `late: 3`). Since 2026-10-22 frames registered at run time — *The Bells of Evermere*'s pack and the bellwarden's look — use generation 3 and later (`PACK_LATE` in `FxSprites.js`: they pack after every frame shipped in the static modules), so a static frame of generation 3 shifts them on that campaign's pages only. |
| Lights | One field light per hero, re-targeted across its own moves, plus at most one minor spark (the ice mage keeps two; `World.acquireSpellLight`, `{ minor: true }`); `held` checked before every write, released on every exit path (end, cancel, death, a reset's `dropLights`, `dispose`), dark while hushed; ≥ 2 u up; warm × dayK(0.4), cool × dayK(0.55); a flash ages on `frameDt` (not held through a hit-stop), its part above the hold × dayK(0.25), ≈ 6 at most at night — a light on a foe in its white hit flash blows out (KNOWN_ISSUES COMBAT-27) ([§4.8](../design/COMBAT_VFX.md#48-spell-lights--the-combat-vfx-lights)). |
| Scenes | On `ambient` frames (a story run holding the player on a set-piece level) settle: lights dark at once, one-shot effects faded over 0.25 s of `frameDt` and ended, held marks (a ward, a circle, a shell) faded out and back over 0.25 s when the fight runs, nothing new started; with the map or a talk (`active` false, not ambient) only hold. |
| Language | Keep to the heroes' palette registry in [COMBAT_VFX.md](../design/COMBAT_VFX.md): fire, embers, lingering glowing cracks and red-orange ground rings are the foes'; ally ground marks are glyph quads, never a new `GroundMarkers` style. |
| Checks | The hero's suites — `combat.sword` / `party.holy` / `party.ice` / `party.earth` with `.lair` (the companions') and `.none` (also `--dist`, but `party.ice.none`: KNOWN_ISSUES TOOL-25) — and `vq_vfx.stack(.lair).json` with `--strict`; the digests `party.vq.fight` `c690fe24`, `party.combat` `f63d48d7`, the bot `978c16d7`, `combat.hero` determinism; `node tools/check-chunks.mjs`; the screenshots and white numbers against the commit before at noon, golden hour and in the lair ([TESTING_AND_VERIFICATION §8.2.1](../development/TESTING_AND_VERIFICATION.md#821-vanquish-the-evil-dragon)). |

## 32. Add a frost level and a toll

A level frozen until a story flag holds, a bell that rings it free, and the melt front rolling
across it live — *The Bells of Evermere*'s Thaw
([EVERMERE_CAMPAIGN.md §5.2, §6.1](../contracts/EVERMERE_CAMPAIGN.md),
[STORY_SCRIPT.md §5](../specs/STORY_SCRIPT.md#5-commands) — the `thaw`, `toll`, `time` rows).
The worked example is the Blossomwood ([`tools/evermere/blossomwood.mjs`](../../tools/evermere/blossomwood.mjs):
its `environment`, the `bw_toll` event and the `bw-toll` script); every check and its query is in
[TESTING_AND_VERIFICATION §8.2.2](../development/TESTING_AND_VERIFICATION.md#822-the-bells-of-evermere).
Everything here is level and story data: the fields are absent by default, and a level without them
never loads the thaw's chunks.

| # | Where | What to write |
| --- | --- | --- |
| 1 | `environment.frost` | `{ until: '<flag>' }` — frozen while the story condition `until` does not hold (a level without a story: always). Optional: `cover` (0.2–1, default 1: the snow on up-facing surfaces), `at: [x, z]` (where a `thaw` starts by default: the belfry), `ice: true` (the iced water is walkable while frozen — the level checks walk on it in the frozen story states), `falls: true` (the waterfalls frozen), `patches` (≤ 3 `{ when, at: [x, z], r 0.5–64 }`: local thaws while `when` holds — the Blossomwood's chimes, Amberfield's mills). The water ices on every frozen level. |
| 2 | `environment.weather`, `season`, `states` | `weather: 'frost'` (a clear, cold sky over settled snow; not in R's cycle), a `season` for what lies under the frost ([§33](#33-add-a-season-look)), and `states` (≤ 8 `{ when, time?, weather?, soundtrack?, aurora?, streaks?, cover? }`, the last holding wins per field) for the level after the bell — `[{ when: '<flag>', time: 9, weather: 'clear' }]` — so it arrives thawed on Continue, travel and the build ahead. A `states` entry applies only where a story runs (a campaign, or `levelHasStory`). `cover` keeps a soft snow after the thaw (the Bell Court's 0.35). |
| 3 | Objects | A `belfry` (`opts.kind` `town` / `shrine` / `lighthouse` / `abbey` / `citadel` / `hush`, `bell` `bronze` / `black`; the story rings it by its id, `toll belfry`) at the level's north end, the entry at the south: the front then rolls toward the camera. Wayside chimes are `monument` `kind: 'chime'` (also bells for `toll`). What the bell brings or takes carries `when` / `unless: <flag>` — props, particle areas, villagers, and the frost foes (`unless`), which shatter as the front reaches them. A `marker` `toll-landmark` south of the belfry at the front's radius when the toll shot cuts to it + 27 u (≈ 60–75 u with the shared shot's timing; KNOWN_ISSUES EVM-20). Lights only through descriptors (≤ 12 a level: a lighthouse, a lit town belfry, each warm or cold brazier, the forge). |
| 4 | The story | An `event` with `on: 'use'` at the bell (`label`, an `if` that gates it), running the toll scene: `cutscene`, the party parked out of the close-up, `set <flag>` **before** the `thaw` (the release is held while the cutscene runs until a `thaw` starts, so the front stages what the flag brings and takes), then the toll shot — in the campaign `tollShot(o)` / `call toll-shot` from [`tools/evermere/common.mjs`](../../tools/evermere/common.mjs): the hammer, `toll belfry`, `flash gold 0.15`, `thaw belfry [<seconds>]`, the crane, the landmark —, a `title` card and `shot reset`. Control may come back while the front still rolls; `wait thaw` waits for its end (the finale's fourth toll, the epilogue). The hour glides over the front's run when a state changes it, or with `time <h> <s>` (it waits while gliding, on a fixed-hour level too). |
| 5 | The music (optional) | A level `soundtrack` with a region track of the campaign's audio pack: its `frozen` section plays while the level is frozen, its season's section after the front reaches the camera ([audio.md](../architecture/modules/audio.md)). |
| 6 | The generator | The campaign's module writes the fields; regenerate and check (KNOWN_ISSUES EVM-15). |

Do not: set the flag after the front has passed (everything switches at once); find a frost-staged
group by its conditions alone — on a frozen level the groups of objects reading a name of `until`
are split by 8 × 8 u cell (KNOWN_ISSUES EVM-14); add or toggle a light for the thaw (fade); give a
level `frost` without a way to set its `until` (it stays frozen).

**Verify.**

```bash
node tools/make-bells-of-evermere.mjs && node tools/make-bells-of-evermere.mjs --check
npm run level:check -- --campaign=bells-of-evermere                                       # 0 errors; reachability per story state (the ice, the patches)
npm run check -- --page=sandbox/thaw.html --query=case=valley --out=thaw_v --wait=0 --fps=0 --strict --script=sandbox/thaw.valley.json   # the patch, the front, ice, falls, staging; programs at load = after (also case=small)
npm run check -- --page=sandbox/thaw.html --query=case=small --out=thaw_h --wait=0 --fps=0 --strict --script=sandbox/thaw.hostile.json   # fronts from off the level
npm run check -- --page=game.html "--query=campaign=bells-of-evermere&autostart=1&new=1&story=waking" --out=thaw_c --wait=0 --fps=0 --strict --script=sandbox/thaw.campaign.json   # a toll, Continue and travel thawed, a skipped toll
npm run check -- --page=game.html "--query=campaign=bells-of-evermere&autostart=1&new=1&story=waking-stag" --out=thaw_s --wait=0 --fps=0 --strict --script=sandbox/thaw.stage.json   # each staged prop within 0.4 s of the front
```

Then the level's own suite at 1280 × 720 (the regions':
`"--query=campaign=bells-of-evermere&autostart=1&new=1&story=waking" --wait=0 --fps=0 --strict --width=1280 --height=720 --script=sandbox/evermere.blossomwood.json`;
the front on screen through the landmark shot, the toll ≤ 40 s to control), `thaw.timing.json` alone
on the GPU (no frame gap over 50 ms from the toll to the end), and [§16](#16-regression-check-before-you-finish)
— a level without `frost` must render as before.

## 33. Add a season look

A level that looks like spring, summer, autumn or winter under (or without) its frost — the season
kit ([SEASONS_LOOK.md](../design/SEASONS_LOOK.md): every field, texture, tree and keyframe with its
numbers). A level that names none of it downloads none of it (`levelNeedsSeasonKit`).

**Give a level a season** (data only):

| Part | Write | Notes |
| --- | --- | --- |
| The look's switch | `environment.season`: `spring` \| `summer` \| `autumn` \| `winter` | the border's forest mix, the outer ground and relief, the season's sky keyframes; ignored on an `arid` level |
| The ground | custom legend characters whose `top` / `side` / `lip` / `riser` name `SEASON_TEXTURE_NAMES` (`src/engine/pixel/textures/names.js`) — never a new `TILE_TYPES` char | the campaign's `legendFor(season)` in [`tools/evermere/common.mjs`](../../tools/evermere/common.mjs); the growth on a top follows the top ([SEASONS_LOOK.md §3.1](../design/SEASONS_LOOK.md#31-legend-recipes)) |
| Trees | `tree` `opts.kind`: `blossom`, `maple`, `goldbirch`, `snowpine`, `bare` | the pink rule for blossom (§4 there) |
| Crops | `environment.foliage.cropAreas`: `[{ x, z, w, h, kind: 'wheat' \| 'stubble' }]`, inside the map, ≤ 32 | one draw call a field |
| Night sky, streaks | `environment.aurora` (0–1), `environment.cinematic.streakThreshold` (1.2–3) | sunlit snow must not streak; a level `state` may change `aurora` / `streaks` |

Judge it under the campaign's look at the level's hour, frozen and thawed
([CINEMATIC_CAMPAIGNS §6.1](CINEMATIC_CAMPAIGNS.md#61-judge-under-the-shipped-look)).

**Change a season's art or add one** (code; every part lives in the kit's chunks):

| Part | Where | Rule |
| --- | --- | --- |
| A texture | `src/engine/pixel/textures/seasons.js`, its name in `SEASON_TEXTURE_NAMES` (`names.js`) | the names are frozen once a legend uses them; painted on first use; the campaign's generator requires every one in a legend (`coverage()`) |
| A tree kind | `src/engine/world/props/SeasonTrees.js` (`buildSeasonTree`), `TREE_KINDS` in the catalog, `OWNED.<campaign>.treeKinds` in `Owners.js` | existing kinds in `Trees.js` stay byte-identical; new randomness on a new stream; the owner's generator places it |
| Growth, crops, the border's mix, outer ground and relief | `SEASON_LAND` in `SeasonTrees.js` (`SEASON_MIX`, `SEASON_OUTER`, `seasonRelief`; the growth and families `SEASON_GROWTH` / `SEASON_FAMILIES` from `pixel/SeasonSprites.js`), the tops' sets, map colours and minimap classes registered there (`registerTops`, `registerTopColors`, `registerMapClasses`) | never in `GroundDetail.js` / `Scenery.js` themselves: gated code there is still downloaded by every level (D2, KNOWN_ISSUES EVM-18); new sprite kinds stay out of the hashed baselines |
| Sky keyframes | `SEASON_KEYFRAMES` in `src/game/season/SeasonLook.js`, by keyframe name | only where the default palette fails under the cinematic look at the campaign's hours |
| The aurora | `Sky.js` (`uAurora`, 0 elsewhere: the branch is skipped) and `SeasonLight` in `SeasonLook.js` | no light added: it modulates the hemisphere fill, the fog and the moon |
| A new season name | `SEASONS` in `LevelFormat.js`, every table above keyed by it | the Evermere generator's `coverage()` requires every `SEASONS` value: a level must use it |

**Verify.** The season suites of [SEASONS_LOOK.md §9.1](../design/SEASONS_LOOK.md#91-checks)
(`seasons.html` for the atlas; `seasons.spring|summer|autumn|winter|winterday|aurora|frozen.json` on
`--page=game.html --query= --wait=0 --fps=0`; `seasons.campaign.json` / `seasons.hub.json` on the
campaign), programs at load = after, snow's p95 under 1.5 while lamps stay above 2.5; then
[§16](#16-regression-check-before-you-finish) on Emberfall and the small levels (same programs and
fingerprints), every generator's `--check`, and `node tools/check-chunks.mjs` — both its game-chunk
and its static-JavaScript lines.

## 34. Add an enemy pack

A campaign's own foes and bosses in a chunk of their own, which only a level using one of its kinds
downloads — *The Bells of Evermere*'s pack is the model
([COMBAT.md §30](../contracts/COMBAT.md#30-the-bells-of-evermere) E1 and the rows after it,
[`packs/index.js`](../../src/game/combat/packs/index.js),
[`packs/evermere/index.js`](../../src/game/combat/packs/evermere/index.js)). The kinds' gameplay rules
are §19's (telegraph grammar, the brain's shape, `e.rng`); what differs is where everything is
registered.

| # | File | What to do |
| --- | --- | --- |
| 1 | [`Owners.js`](../../src/engine/level/Owners.js) | The campaign's owner entry with the kinds in `kinds` (and any new types, effects, stones … in their families). Every other generator's `coverage()` now skips them; the owner's requires them. |
| 2 | [`ObjectCatalog.js`](../../src/engine/level/ObjectCatalog.js) | Append the kinds to `ENEMY_KINDS` and their `ENEMY_INFO` (`label`, `boss`, `flier`, `humanoid`, `owner`; `setpiece: true` only if the foes should move in the story's scenes — the ambient step — as Evermere's do). |
| 3 | `defs.js`, `MonsterSprites.js` | The kinds into the `PackEnemyKind` union (`src/game/combat/defs.js`) and `EnemySheetKind` (`MonsterSprites.js`) — types only: `ENEMY_DEFS` holds a pack kind only once its pack registered. An add-only kind (a boss's arms, Old Gullet's `tentacle`) joins the unions but no catalog list, so no generator covers it. |
| 4 | `src/game/combat/packs/<owner>/` (new) | One module per package, each exporting `register(api)` (`EnemyPackRegistrar`): `registerEnemyDefs` (stats; a kind defined twice throws), `registerBrain`, `registerMonsterKind` (a painter or a humanoid spec), `registerFxModule` (frames `late` ≥ 3, before the atlas), `registerPresets` (particle presets on pools the combat warm-up primes), `registerSystem(name, make)` (a level system: `update(h, ctx)` every sub-step, `frame(dt, active, ambient)`, `warmup`, `endWarmup`, `reset`, `dispose`), `registerMarkerStyles(ids ≥ 5, glsl)`. Borrow a shipped kind's brain or sheet with `api.brain(kind)` / `api.monsterKind(kind)` (never import its module). An `index.js` holds only the import lines and the order: every package's defs first, then the kinds. |
| 5 | [`packs/index.js`](../../src/game/combat/packs/index.js) | The loader `ENEMY_PACKS.<owner> = () => import('./<owner>/index.js')` (or `registerEnemyPack(owner, loader)`). `CombatSystem.load` loads the level's packs (`packsFor`: the owners of its `enemy` kinds) before the presets, sheets, FX atlas, markers and enemies; the editor loads every pack with `EDITOR_PACK_API` (sheets and defs only). |
| 6 | Art and presets | Painters in `src/engine/pixel/monsters/<kind>.js`, frames in `pixel/fx/<pkg>Fx.js`, presets in `fx/presets/<pkg>.js` — each imported only by the pack; a new presets file joins `COMBAT_PURE` in `vite.config.js` (its pattern lists them by name; `packs/` and `kits/` are matched whole). |
| 7 | Bosses | `def.arena` (the gate's look; absent: Cinderheart's), `def.adds` as `[{ kind, count, level }]` (≤ 12), `def.release` (a release counts as a kill everywhere, without a death), `def.victory` (`{ title?, line?, drop?, results? }`: `line: null, results: false` when a cutscene follows — KNOWN_ISSUES EVM-21), `ctx.submerge` / `ctx.surface`, `ctx.pulse` with safe zones (`ctx.warmthZones()`): harmful only while engaged. |
| 8 | Strings and sounds | `enemy.<kind>` (and a boss's `epithet.<kind>`) in `combat/strings.js` en / ja / zh; cues by name from the campaign's audio pack (its names synchronous in `AudioSystem.js`). |
| 9 | The owner's generator | Places a group of every owned kind (`coverage()`); balance by level data, not by party size. |

**Verify.**

```bash
npm run typecheck
npm run check -- --page=game.html --query= --out=ev_pack --wait=0 --fps=0 --strict --script=sandbox/combat.ev.pack.json     # every kind spawned with sheet, brain, def; the packs not fetched on Cinderwatch / Vanquish (notHere)
npm run check -- --page=editor.html --query=open=emberfall --out=ev_ed --fps=0 --strict --script=sandbox/combat.ev.editor.json
npm run check -- --page=game.html --query= --out=ev_core --wait=0 --fps=0 --strict --script=sandbox/combat.ev.core.json      # marks, submerge, pulse, release, engagement
npm run check -- --page=sandbox/index.html --query= --out=bot --wait=0 --fps=0 --script=sandbox/combat.play.fast.json   # the bot's digest 978c16d7 (it loads Cinderwatch Pass itself)
npm run check -- --page=sandbox/sprite_art.html --query=mode=combat --out=sa --fps=0 --script=sandbox/sprite_art.combat.json   # the 86 hashes
node tools/check-chunks.mjs                                                                                    # nothing of the pack in the static graph
```

plus the package's own fixture (Evermere's: `foes_ev.*.json` on `--page=sandbox/index.html --query=
--wait=0 --fps=0`, `guardians.*`, `gullet.*`, `king.*` fixture suites on `--page=game.html --query= --wait=0 --fps=0`
— the sheet pages and the `.look` / `.field` / `.arena` suites run as
[TESTING_AND_VERIFICATION §8.2.2](../development/TESTING_AND_VERIFICATION.md#822-the-bells-of-evermere) gives), `combat.programs.json` alone, every generator's `--check`, and programs at load =
after a full fight on the campaign's levels.

## 35. Add a player kit module

A hero kit of a campaign's own (`player.kit`), its code and look in chunks loaded only where the
player has it — the bellwarden is the model ([EVERMERE_CAMPAIGN.md §5.5, §6.5](../contracts/EVERMERE_CAMPAIGN.md),
[`kits/bellwarden.js`](../../src/game/combat/kits/bellwarden.js),
[`BellwardenFx.js`](../../src/game/combat/BellwardenFx.js)). The traveler's and the swordmaster's paths
must stay byte-identical.

| # | File | What to do |
| --- | --- | --- |
| 1 | [`CampaignFormat.js`](../../src/game/campaign/CampaignFormat.js) | Append the id to `PLAYER_KITS` (a `player.kit` not in it is dropped with a warning). |
| 2 | [`rules.js`](../../src/game/combat/rules.js) | `PLAYER_KIT_RULES[<kit>]` (`id`, `skills` — the slot table, like `BELL_SKILLS`: name key, unlock level, MP, cooldown —, `mpRegen`) and the id in the `PlayerKit` typedef. Only the slots live here: the combo and the skills' tables belong to the kit's chunk. |
| 3 | `src/game/combat/kits/<kit>.js` (new) | `KIT_ID`, its rules and `createKit(pc, moves)` → the kit object `PlayerCombat` calls at its seams: `combo` / `comboMeta` (swung as `comboSteps`), `begin`, `frame(slot)`, `can(action, kind, frame)`, `actionEnd`, `swing`, `step(h)`, `clear`. It imports nothing of the combat chunk (rules.js included): what it needs PlayerCombat hands it (`BellMoves`). No randomness of its own on gameplay, nothing in a story scene. |
| 4 | [`CombatSystem.js`](../../src/game/combat/CombatSystem.js) `load` and [`PlayerCombat.js`](../../src/game/combat/PlayerCombat.js) | `load` imports the module (and its look) in its `Promise.all` only where `game.playerKit` is the kit, and keeps it as `sys.kitModule`. PlayerCombat's seams are written for the bellwarden (`pc.bell = sys.kitModule.createKit(this, BELL_MOVES)`, `pc.bellLook`): a second kit module adds its branch beside them — or generalises them, additively — with the traveler's and swordmaster's branches untouched. |
| 5 | The look | A `LookStage` (a director per hero through `director(pc)`, warmed at load, settling in scenes, its lights the combat VFX lights — [§31](#31-improve-or-add-a-combat-effect)), its FX frames registered before the atlas (`registerBellFrames(COMBAT_PACK_API)` before `createFxAtlas()`, `late` ≥ 3 — KNOWN_ISSUES EVM-19); its 3D pieces in an engine module listed in `COMBAT_PURE` (`SpectralBells.js`). |
| 6 | The hero's art | The weapon by kit in [`Player.js`](../../src/game/Player.js) (`playerSpec(look, combat, kit)`: the bellwarden's `hammer`); new sprite parts in `CharacterKit.js`, the lazy chunk `Game._buildLevel` loads where a character uses them (`usesCharacterKit`, `characterKitFor`) — every existing sheet pixel-identical. |
| 7 | HUD and words | The skills' icons (`src/engine/ui/art/icons/combat.js`) and names (`combat/strings.js`, en / ja / zh). |
| 8 | The campaign | `campaign.json` `player: { name, preset, spec, kit }`, `progress` (the starting level: the unlocks follow it); the campaign's generator requires the kit (`coverage()`). |

**Verify** (`sandbox/bellwarden.js` is the model fixture: it sets the game's `playerKit` and swaps the
combat fixture in again):

```bash
npm run typecheck
npm run check -- --page=game.html --query= --out=bw --wait=0 --fps=0 --strict --script=sandbox/bellwarden.json        # the kit, its slots and unlocks, each skill, determinism, programs per skill
npm run check -- --page=game.html --query= --out=bw_dps --wait=0 --fps=0 --strict --script=sandbox/bellwarden.dps.json   # against the swordmaster at 3 / 5 / 8 / 10 (Evermere's: within ± 15 %)
npm run check -- --page=game.html "--query=level=cinderwatch-pass&autostart=1" --out=bw_none --wait=3000 --fps=0 --strict --script=sandbox/bellwarden.none.json   # no kit chunk, look or program elsewhere (also on Emberfall)
npm run check -- --page=sandbox/sprite_art.html --query=mode=combat --out=sa --fps=0 --script=sandbox/sprite_art.combat.json
node tools/check-chunks.mjs
```

and `bellwarden.look.json` / `.frost.json` (the look on snow at the campaign's hours),
`bellwarden.ui.json` (the skill bar, also `--lang=ja` / `zh`), `bellwarden.cast.json` (the cast's
96 sheet hashes), `party.vq.sheets.json` (218 hashes), the digests `978c16d7`, `f63d48d7`,
`c690fe24`, and `combat.hero.json`'s determinism (the swordmaster unchanged).

## 36. Add a sky city prop type or kind

A new building, ornament or piece of magic for the sky city, built by the sky kit — the chunk only
a level that needs it downloads ([SKY_CITY.md §4.2, §6](../contracts/SKY_CITY.md#6-interfaces)).
The models are the cathedral ([`Cathedral.js`](../../src/engine/world/sky/Cathedral.js)), the civic
buildings ([`Civic.js`](../../src/engine/world/sky/Civic.js)) and the magic
([`Magic.js`](../../src/engine/world/sky/Magic.js)). Every other level must not notice it: no new
`TILE_TYPES` char, no default on an existing type, no `setpiece` / `story` / `campaign` /
`interior` / `combat` flag.

| # | File | What to do |
| --- | --- | --- |
| 1 | `src/engine/world/sky/<module>.js` | `buildX(f, x, y, z, opts)` returning a `PropResult` by [SKY_CITY.md §6.5](../contracts/SKY_CITY.md#65-propresult-conventions): materials only from `skyMaterials(f)` ([`sky/materials.js`](../../src/engine/world/sky/materials.js): one fixed `extra` per name, so the whole city merges per material; a glow of its own is a clone passed in `parts.materials`); static parts in one `f.builder()` and `f.finish(b, name, x, y, z, rotation)`; animated parts in a builder of their own (`.build(name, { castShadow: false })`, `userData.dynamic = true`, `update(dt)` with wrapped angles and a seeded phase); glow as `emissives: [glow(m, kind)]` at the `SKY_GLOW` levels — never a three.js light, at most a couple of `nightOnly` light descriptors on a big building; colliders in world space after `finish` (split anything over ≈ 30 u); `f.rng(kind, x, z, opts.seed)`; numbers through `optNum`, kinds through `includes`. `y` is the ground — the map's `baseY` over the void —, so a floating type stands at `Number.isFinite(opts.y) ? opts.y : y + (opts.lift ?? <default>)`. |
| 2 | [`SkyKitParts.js`](../../src/engine/world/SkyKitParts.js) | Import the builder and add it to the frozen table of `assembleSkyKit()`; its name into the `SkyKitParts` typedef ([`SkyKit.js`](../../src/engine/world/SkyKit.js): `buildX: SkyPointBuilder`). A new texture goes into `skyTextures` ([`textures/sky.js`](../../src/engine/pixel/textures/sky.js)) and `SKY_TEXTURE_NAMES` (`textures/names.js`); the kit registers the set (`levelNeedsSkyKit` reads the names for legends too). Put it in a group of [`sandbox/sky_textures.js`](../../sandbox/sky_textures.js) as well (`GROUPS`): a texture in none is a console error, and `sky_textures.json --strict` fails (the look pass's `sky_crystal_facet` did). |
| 3 | [`Props.js`](../../src/engine/world/Props.js) | The `PropFactory` method: `x(x, y, z, opts = {}) { return needSkyKit('an x').buildX(this, x, y, z, opts); }`, with a JSDoc `@param` naming every `opts` key (the type check rejects a catalog default the method does not declare). |
| 4 | [`ObjectCatalog.js`](../../src/engine/level/ObjectCatalog.js) | `OBJECT_TYPES.x`: category `'Sky'`, `placement: 'point'`, `kind: 'prop'`, **`owner: 'skycity'`**, `glyph`, `color`, `radius` (with `rotatable`, `snap`), `help`, `defaults` (key order = file order) and `fields` — `ROT`, `KIND(<LIST>)`, the numbers with their ranges, a floating type's `LIFT` and `ALTITUDE` (`opts.y`, nullable), `SEED` last; no `i18n: true` field. Its kinds are an exported list (`SPIRE_KINDS` …); an `objectBounds` case when the footprint is not a square of `radius`. A new kind of an existing type: append it to its list and teach the builder. |
| 5 | [`Owners.js`](../../src/engine/level/Owners.js) | The name in `OWNED.skycity.types`: every other generator's `coverage()` then skips it, `levelNeedsSkyKit` finds it, and `npm run story:test` checks that the catalog's owners and `OWNED` agree. Code that sends a name to a kit asks for its owner by value (`ownerOf('types', t) === 'skycity'`), never for any owner. |
| 6 | [`ObjectBuilder.js`](../../src/engine/level/ObjectBuilder.js) | `case 'x':` beside the sky types in `LevelObjectBuilder.build` (without it the object builds nothing: `npm run typecheck` fails, KNOWN_ISSUES PROP-10); an entry in `LIGHT_PRIORITY` if it returns lights (the cathedral's 2). |
| 7 | The editor (optional) | A 2D drawing in `Map2DView.js` (`LAYER` and a `case` beside the sky types'; the default draws a footprint box in the catalog colour), `PRECISE_PICK` in `ObjectPreview.js` for a big or open shape (picked by its meshes), `LIGHT_TYPES` in `Inspector.js` if it carries lamps. The minimap draws none of the sky types (KNOWN_ISSUES SKY-04). |
| 8 | [`tools/lib/levelgen.mjs`](../../tools/lib/levelgen.mjs), [`levelcheck.mjs`](../../tools/lib/levelcheck.mjs) | The type in `collidersOf`'s sky `case`; its colliders as the builder makes them in `skycityColliders` (`[]` for a floating type); a view-ray box in `skycityVolumes` if it is tall; a floating type in `SKY_FLOATING` (it may hang over the void). Keep them in step with the builder (KNOWN_ISSUES SKY-08). |
| 9 | [`tools/make-aurelis.mjs`](../../tools/make-aurelis.mjs) | Place one: `coverage()` wants every type `Owners.js` gives `skycity` (`ownedBy`); a new kinds list also gets a row in `coverage()`'s table (a kind appended to a listed one is wanted at once). Regenerate, then `--check` ([aurelis.md](../design/levels/aurelis.md)). |
| 10 | [`sandbox/sky_props.js`](../../sandbox/sky_props.js) | Nothing for the grid: it shows every prop type `skycity` owns and every kind of its catalog `KIND` select (a type not in `ROWS` gets a row of its own, a cell of 10 × 10 unless `CELL` gives one); `?type=x&kind=…&view=front` frames one. The page renders under the sky level's post look (`SKY_POST`: the Neutral curve, the sky grade, an opened view's day exposure), as a vista shows the prop — but with no scene stage: no floor reflections, crease or warm bounce (only the game sets one). |

Its gold goes through GoldTrim.js's helpers at a width class per call site (§37's *The gold trims*;
[SKY_CITY.md §14.3](../contracts/SKY_CITY.md#143-the-interfaces-it-added)), on the `gold` / `goldGlow`
materials, so it merges with the city's gold and the sheen polishes it; then `sandbox/sky_gold.json`.
Keep to [SKY_CITY.md §2](../contracts/SKY_CITY.md#2-art-direction)'s light and bloom rules: marble
albedo at or under `#eeeae2` and never an emissive on marble; gold's second channel ≤ 0.45 × the
first and the third ≤ 0.1 × it; the architecture's glowing gold (`goldGlow`, 0.7 by day) under the
bloom threshold by day and the magic over it (`magicGold` 1.2, the rune 1.6, the crystals 1.4, the
halos 2.2), so its cores turn white-hot through the sky level's Neutral curve while the glow round
them keeps the hue. One point of glowing gold per element: `needleSpire`'s `bandMat` dresses one
band, the rest stays plain `gold` (repeated glowing trims read as rows of lit dashes at night:
KNOWN_ISSUES SKY-18). With `spin` 0 a moving kind stands still in static groups (no `update`), so
it merges and costs no draw call of its own; every other animated part is a draw call on the level
(SKY-01); a floor the player walks is a walk rect at an absolute height (SKY-11); the type is not a
live story type (SKY-12).

**Verify.**

```bash
npm run typecheck
npm run story:test                                                                        # the catalog's owners against OWNED
npm run check -- --page=sandbox/sky_props.html "--query=type=x&view=front" --out=sky_x --fps=0 --wait=2000 --strict   # one prop in the game's pipeline (also view=high, low, under, far; hour=21.5)
npm run check -- --page=sandbox/sky_props.html --query= --out=sky_grid --fps=0 --wait=6000 --strict                   # the grid: every type and kind
npm run check -- --page=sandbox/game_levels.html --query=case=everything --out=everything --wait=8000                  # every type on a small level (the sky types at compact sizes)
npm run check -- --page=sandbox/sky_textures.html --query= --out=sky_tex --fps=0 --strict --script=sandbox/sky_textures.json   # a new texture: in a group, lit by day and night
node tools/make-aurelis.mjs && node tools/make-aurelis.mjs --check
npm run level:check -- aurelis                                                            # 0 errors
```

then every other generator's `--check` (their coverage skips the type), the Emberfall fingerprint
([§16](#16-regression-check-before-you-finish): 57 programs, nothing of the kit fetched), Aurelis's
programs at load = after a tour (68), its draw calls in the widest views — the south-west
establishing view, the title, the spawn, the Arrival: ≤ 300 — and, for a tall prop placed near a vista's walk, the hidden-player check
([TESTING_AND_VERIFICATION §8.2.3](../development/TESTING_AND_VERIFICATION.md#823-the-sky-city--aurelis)).

## 37. Tune the sky look (palette, clouds, vistas)

How a sky level looks — its palette, its post look, its light, its air, its camera — is five frozen
exports of [`src/game/sky/SkyLook.js`](../../src/game/sky/SkyLook.js), the glow levels, the sky
sheen's and the floor reflections' numbers, the textures' ramps and level data
([SKY_CITY.md §2, §4.4, §4.7](../contracts/SKY_CITY.md#44-environmentsky); [§12](../contracts/SKY_CITY.md#12-the-look-pass)
for the post look and the title, [§13](../contracts/SKY_CITY.md#13-the-materials-and-light-pass)
for the materials and the light, [§14](../contracts/SKY_CITY.md#14-the-gilding-pass) for the gold's trims, its polish and
the stage's crease and warm bounce; Aurelis's values on [its page](../design/levels/aurelis.md)). Pin
the resolution governor for every look A/B (`__game.game.resolution.enabled = false;
__game.engine.renderScale = 1`, or 0.7: KNOWN_ISSUES TOOL-30) — it holds 1 on a quiet GPU, but a
probe's own load can move it. Every
value of `environment.sky` is read through `skyOf(env)` with the defaults in its reader (nothing is
written into the file) and cleaned by `normalizeSkyEnv` (numbers clamped, a malformed part dropped
with a warning). `SkyLook.js` is data only and imports nothing (`Climate.js` and `Weather.js` import
it statically, so every level downloads it); `Weather.update` rewrites the grade's temperature and
saturation and the lighting's `exposureMul` every frame (KNOWN_ISSUES GAME-10), so tune the exports,
never the live settings. Judge a change at the level's hour, at Midday (sunlit floors clip first
there), at golden hour and at night (`__game.setTime(12.5)`, `setTime(17.2)`, `setTime(21.5)`),
inside a vista, on the plain camera (Aurelis's (108, 56)) and on the title; a level without
`environment.sky` must not change.

| Part | Where | Rules |
| --- | --- | --- |
| The palette | `SKY_KEYFRAMES` in `SkyLook.js` | 13 keyframes with `DEFAULT_KEYFRAMES`' names and hours (the HUD reads the phase by name), every field given. Bloom keys on the brightest linear channel before the exposure (threshold 1.05, knee 0.35): white marble stays under it with `sunI` ≈ 3.6 by day and 4.6 at golden hour (the game's 6.0 blows it out) — brighten with `exp` instead, tuned for the Neutral curve (1.411–1.435 by day since the materials-and-light pass, ≈ 1.45 × ACES's at night — 2.0; golden hour 1.58 under a pale gold sun, `#ffd48a`: the curve keeps a saturated sun's hue, and an orange one cast the cathedral a pink lilac); the day `top` a deep azure, the `horizon` a pale, part-grey band — the fog colour the far islands and peaks fade into — kept narrow by `SKY_DOME` (the bright blue horizons the ACES look needed turn the band an electric, clipped blue under Neutral); the light bounce-dominant — a neutral white sun, a dim mauve `hemiSky` (`#aca0b2`) under a rose-lavender `hemiGround` (`#d9c9e7`), cast shadows 0.9 — so the shade reads the painting's mauve-rose (a brighter lavender-white bounce left the frame milky); fog densities about a third under the game's by day (0.003–0.0032), thinner at dawn and golden hour (their highlights veiled otherwise). Judge a change by the whole frame against the painting (its luma distance, §13.5 of the contract), not one material. `showClimateSky` shows it on any sky level, whatever its `climate` or `season`. |
| The post look | `SKY_POST` in the same file | `toneMapping` 7, Neutral, on every sky level whatever the page's look (`Climate.showSkyToneMapping`; the editor's preview too). On the diorama look: `grade` — exposure 1.0 (no push after the curve: it clipped the opened views' floors), vignette 0.1, grain 0, chromatic aberration 0, highlights `[0.0234, 0.0312, 0.0429]` (a cool lift: the curve left the lit marble's tops cream; × 1.5 in the materials-and-light pass's third round and × 1.3 in the gilding pass, whose gold rails and rims had taken the marble's whites) with `highlightsWarm` 1 (a warm, saturated colour — the gold, the halos, the rune circles — takes none of it: GradeShader's gated `uHighlightsWarm`, 0 on every other level, so the lift never greys the gold), shadows `[0.022, 0.015, 0.026]` (near-neutral: a lavender tint turned the plants' and the gold's darks purple, a warmer one the gold's too yellow, an R ≈ G one the trees' and the gold's bands worse) (`showSkyGrade`) —; Weather's grade base by day in an opened view, `gradeTemperature` 0 and `gradeSaturation` 1.28 (`levelGrade`; + 0.02 cost the gold, the floors and the trees their bands for + 0.002 of saturation); `viewExposure` `{ plain: 0.81, open: 0.965 }` and `viewFill` `{ plain: 1.12, open: 0.9 }` (the sky fill, `hemiSky`), the day exposure and fill eased with `Game._viewOpenness()` — the vistas' weight, 1 on a title with its own look — (`levelExposure`, `levelFill`); since the gilding pass `viewLift` `{ plain: 0.8, open: 1 }` (the highlight lift by the view, `levelLift` → PostFX `grade.highlightsLift`: the stronger lift whitened the play camera's floors and added 2.4 % to its walk's flicker) and `shadeView` `[0.2, 0.7]` (the cosines of the camera's forward against the sun's direction over which the opened view's trims are taken back, `levelShade`: a view facing the sun sees the shade sides); `rain` `{ fog: 2.0, exposure: 1.08 }` (`levelRain`: the rain's veil over the thin day fog, by the rain's blend, by day); the plain camera's grade base `plainGrade` (0.04 / 1.3, the page's) and `plainSun` `[27, 46]`, the sun elevations over which the views' exposure and fill and the plain camera's grade fade in (golden hour and dawn keep their keyframes' own light; golden hour's plain camera is an opened view's). Each 0.01 off the plain exposure brings a frame of white floors 0.7 nearer the painting's tones and takes the Gardens' 0.2–0.3 from them; each 0.01 off the open one costs the south-west establishing view 0.65. The nights keep the page's saturation and no view factor. Every field is given back exactly on any other level, and a renderer or settings object that never showed a sky level is never touched; the cinematic look keeps its film grade and gets no view exposure (KNOWN_ISSUES SKY-22). Raise the display white with the curve and the exposure, never with linear colours over the bloom threshold (a veil; a higher threshold kills the magic's day glow). At `open` 1.04 the opened views went brighter and greyer than the painting and the Court's floors clipped at midday. |
| The dome | `SKY_DOME` in the same file | `horizonExponent` 0.28 (the dome's own 0.5 elsewhere: the azure reaches down to ≈ 10° above a narrow pale horizon) and `cloudBand` 0.7 (the day clouds whiter and fuller ≈ 8–30° up, white only under a sun above ≈ 27–46°, gone by night), set by `Climate.showSkyDome` on every level applied (`Sky.HORIZON_EXPONENT` and 0 on any other: the shader's own path, bit-identical). Uniforms: no program. The keyframes' `clouds` (0.38–0.42 by day) are the dome's cover: 0.6 turned it overcast. |
| The camera dust | `SKY_DUST` in the same file | Options over the `dust` preset (no program added): gold motes drifting up, `nightVisibility`. |
| The light beyond the keyframes | `SKY_LIGHT` in the same file | `shadowRadius` (4: the day shadows' PCF radius in shadow texels — 5 read as a blur at the play camera's distance) and `haze` (`tint` `#e2d5de`, `mix` 0.45, `lift` 0.06, `sun` [18, 40]: the fog turned toward a lavender white at the horizon's own luminance, faded in with the sun's height, so dawn, golden hour and the night keep their own distance — a fixed colour turned the night's distance white). `Climate.showSkyLight` sets them through the additive `LightingSystem.setHaze` and gives the lighting's own back on any other level; uniforms only. |
| The materials' sheen | `SHEEN_KINDS` and `METAL` in [`sky/Sheen.js`](../../src/engine/world/sky/Sheen.js); which material wears which kind: `SHEEN_OF` in `materials.js`, the TileMap's in `Sheen.js` (`TERRAIN`) | Per-material uniforms: try values live through `sheenOf(material)` (import `/src/engine/world/sky/Sheen.js` in an `eval`), then write them into the kinds. Gold: its F0 mostly the painted ramp's (`own` 0.3 of its own (1.0, 0.85, 0.64) — its blue sets the dark bands' blue, which the `GOLD` ramp does not; the ramp moves the rest almost one to one), `keep` 0.2, the studio's four levels ([0.23, 0.36, 0.30, 0.81] since the gilding pass: the painting's bright amber; the brighter studio also cut the walks' flicker) in its tint (`METAL.tint` (1, 0.9025, 1.032): the hue the painting's 32°; the stone's gold texels keep `INLAY_TINT`), the zenith lift (`METAL.zenith` 1.25) and the dark band's lower edge (`low`), `sunSide` 0.8, `spec` 0.8, `key` 0.5, `glints` 0.05; since the gilding pass two GGX lobes (`lobes` [coat α 0.08, body α 0.3, body weight 0.15, the rims' glints' cap 2.2]: the uniform `uShH`), the band profile and the rims' glints (`profile` [crown 0.4, lip 0.3, glints 2.5]: `uShI`; a rim is geometry curving 2.5–5 rad/u, `rimK`, so a dome never blooms; the profile needs bands of 2.5 px, `band`), the shoulder (`shoulder` [0.55, 0.78]: sunlit gold stays under L ≈ 230); and the sub-pixel fallback `sub` [1.0, 1.4, 0.45, 0.32] (the footprint ramp in texels per pixel, the kept paint, the flat studio's level: where a texel is under a pixel; it cures the trims' shimmer at a reduced render scale and lightens the far gold — KNOWN_ISSUES SKY-26, SKY-27); `glow`: `keep` 0.35, `spec` 0.5, `key` 0.4, `env` 0.75, no glints (more paint kept measured *less* saturated; `env` 0.5 made the play camera's floor circle flicker 2.9 % more); marble and floors: `env`, `rough`, `skyShare`, `wrap`, `shade`, the marble's `lit` [0.35, 0.3, 0.9] (the sun's sheen on its sunlit faces: about + 1 point of L ≥ 240 per + 0.02; it reaches the play camera, SKY-35). Only `metal` picks a program (at patch time); a new kind or branch is a program on every level that uses it — count them (Aurelis 68 = 68). Keep the marble and floor ramps under the hue mask's threshold (KNOWN_ISSUES SKY-31) and the floors' mask equal to the factor on their environment. Measure the cost by stripping the code (`// sheen:begin` … `// sheen:end`), never by uniforms (0.30–0.38 ms at the boost clock after the materials-and-light pass; the gilding's metal +0.016 … +0.066 over that on the gilded geometry, its QA's strip; budget 0.4); judge shimmer at render scale 0.7, 0.85 and 1 on the deterministic front walk, the governor pinned; tune the gold against `sandbox/sky_gold.json`'s one mask (SKY-27). |
| The floor reflections | `REFLECT_DEFAULTS` in [`sky/FloorReflections.js`](../../src/engine/world/sky/FloorReflections.js); live in `__game.game.reflections.settings` | `strength` 2 (the painting's dark reflections take a third of the floor's light), `darken` 0.4, `steep` 2.5 over the play camera's pitch 14–26° where the dark image is `steepWidth` (2) texels wide each way along the ray and across it (× 2.5 without the width test measured +4.1 % one-frame flicker, with it +1.8 %), `farTexel` 3 (a floor texel smaller on screen is read per pixel, smoothly: the far floor glides; at it or larger, one snapped reflection a texel), `along` / `across` 0.5 (the near floor's tent), `poolStrength` 1, the march's `steps` / `farStep` / `thickness` / `footprint` / `soft`. `debug` 1–4 shows the reflections, their weights, the mask and the far floor with the steep boost's weight, 5 the crease and 6 the bounce (red the pixel's own mark share — the gold 1, a statue's orb 0.25 —, green the blurred key, blue the weight). Since the gilding pass two terms in the composite: `crease` (strength 0.2 — at 0.35 +5.5–9 % flicker —, its taps `r`, `to`, `jump`, `far`, `coherence`; `upFacing` 0.7 keeps it and the bounce off cornice tops, steps and the rune discs) and `bounce` (strength 0.9, tint [1.0, 0.78, 0.68], gain 5, sigma 0.75; `sun` / `white` its day gate — keep it: the golden hour's marble is warm already), both only inside the city's box (`setCity`). Measure a term's cost with `strip({ crease: true })` / `strip({ bounce: true })` (recompiled; `strip()` restores) and its motion with its strength at 0 in-page (SKY-37, SKY-39). The pools read an alpha of 33 (the mask's flag 32), a floor ≤ 1, 1 … 9 nothing; the pools' sky share, computed in the composite, mirrors `Water.js`'s formula (SKY-30). Judge motion with real key walks against the stage off (its own share ≤ +3 %; the crops scaled to the render scale, TOOL-31) and the cost with `timingsMin.reflect` at the plain spot (108, 56), the dearest (budget 0.8; SKY-36). A new effect drawn over a floor or the gold keeps the destination's alpha (the floors' `1 − k`, the gold's mark 5) and stays under 9 (SKY-25). |
| The gold trims | [`sky/GoldTrim.js`](../../src/engine/world/sky/GoldTrim.js) (`goldStrip`, `goldPath`, `goldBar`, `goldBand`; `GOLD_EDGE`; the rows `GOLD_MID_V`, `GOLD_GLOW_V`, `GOLD_PALE_V`); the builders' width constants (`Gothic.js` `NEEDLE_RIB`, `NEEDLE_GOLD`, `EAVE_GOLD`, `CONE_RIB`, `TRACERY_GOLD`, `FRIEZE_GOLD`; `Spires.js` `LANCET_GOLD`; `Viaduct.js` `EXTRADOS`) | Every flat gold strip or trim through a helper: its rim normals (40°) make it a half-round moulding the sheen's profile reads, its one texel row keeps it free of painted glints, its u along its length keeps the sheen's footprint right (with a constant u on every strip the front walk read +25.1 / +40.1 % over `523da2d` at scale 1 / 0.7, against +20.7 / +22.4 % with u along them: part 1's first build, its ribs still in). Pick a width class per call site — `outline` 0.2 for the cathedral's, its towers' and belfries' window, arch and gable outlines, `line` 0.13 for courses, parapets and bands, `min` 0.09 the narrowest a vista sees —, never a multiplier; rails, piping, the rose window, crockets and knops keep theirs. A thin line under ≈ 2 px at the front views flickers by its contrast with the marble: put it on `GOLD_PALE_V`, tinted (the ribs: the mid row ≈ +11 %, the pale row +4.45 % on the front walk). No trim more than 0.04 u proud, no collider; a planter's or fountain's rim stays inside the level checks' collider copies (`tools/lib/levelgen.mjs`). Keep a trim off any face it lies on or ends against — stand it a hair proud or leave the face it covers out: a z-fight flickers as the camera walks (part 1's coplanar census found four, all fixed: the wimpergs' rakes against the aisle course, the arm parapets' ends, the twin lancets' sills, the tower lancets' crowns against the arcade friezes; its gothic package also fixed `523da2d`'s z-fighting gold nosings on the porch steps). Build round gold (domes, cones, finials, posts) smooth-shaded ([SKY_CITY.md §14.3](../contracts/SKY_CITY.md#143-the-interfaces-it-added)). Judge the gold's look in the game, on Aurelis or `sky_world.html`: `sky_props.html` and the editor set no scene stage, so they show the gold without the warm bounce beside it and the marble without its crease. Judge on `sandbox/sky_gold.json` (the shares and widths), the deterministic front, viaduct and play walks at 1 and 0.7 against the commit before, the draw calls (new gold can split a batch: `goldBand`'s middle ring once took the golden establishing framing to 306) and a 1:1 sheet against the painting at matched px/u (SKY-43, SKY-44). |
| The plants | the olive ramps (`CYPRESS_SHELL`, `CYPRESS_CARD`, `LAWN`, `MEADOW`, `LEAF`, `MOSS`) and painters in [`textures/sky.js`](../../src/engine/pixel/textures/sky.js); `CARD_NORMAL`, `ISLET_TINTS` and the sprites' ramps in [`sky/Plants.js`](../../src/engine/world/sky/Plants.js); `FLOWER_TINTS` in `materials.js` | The sky city's own kind (`skycypress`) and lawns (`sky_lawn`, `sky_lawn_flowers`) — never retint a shared kind or the library's grass (every level's). Keep the darkest steps a neutral olive-black (red ≤ green: the grade reddens near-blacks), a little blue in the half-lit body and tufts (the grade's saturation turns them orange), and the lit tufts on the card's sunny side — never a one-texel bright rim (it stepped across the pixels as the cards swayed: a fifth of the cypresses' one-frame flicker); measure under the final grade's shadow tint, with the motion A/B on the same frames (TOOL-31). The tree kind needs a level that plants it (`make-aurelis.mjs`' coverage) and its crown in `SKY_CROWN_KINDS`. |
| Glow | `SKY_GLOW` in [`sky/materials.js`](../../src/engine/world/sky/materials.js), `HALO_GLOW` in [`sky/Magic.js`](../../src/engine/world/sky/Magic.js) | `{ day, night }` per glow kind (World keeps the first it sees per material): the architecture's gold (`gold`, 0.7 by day) under the bloom threshold, the magic over it by day (`magic` 1.2, `rune` 1.6, `crystal` 1.4, the halos 2.2); one glowing band per needle (KNOWN_ISSUES SKY-18); on a sky level an overcast sky never dims an emissive's day level (`applyEmissiveDay`'s `sky` flag, the editor's preview too). Check it on `sandbox/sky_textures.html?view=lit&time=day` and `time=night`. |
| The air | `environment.sky.haze` (0–2, 0.45: the share of the scene fog the cloud sea and the scenery take; Aurelis 0.6 — 0.75 over the thinner day fog veiled golden hour and dawn), `lowerClouds` (0–1.5, 0.8: the sky dome's own sea of clouds; 0.25 on every other level), the level's `fogScale` (Aurelis 0.45) | The sea and the scenery fade fully into the fog by 390 view depth (`camera.far` 400): keep the scenery within ≈ 300 u of the camera (KNOWN_ISSUES SKY-06). Their air is the fog colour, which `SKY_LIGHT.haze` tints by day. |
| The cloud sea | `sky.clouds`: `y` (−26), `cover` (0.6), `speed` (1), `color` (`#ffffff`), `shade` (`#aebde0`; Aurelis's `#e8dde6`, lavender-mauve hollows, since the materials-and-light pass — `#dfe4f2` before); the shader in [`CloudSea.js`](../../src/engine/world/sky/CloudSea.js) (`CLOUD_GLSL`: the six bands and the sun's light on clouds, shared with the banks, the wisps and the scenery) | By day the bands follow the painting's ramp (the shade the level's own hue warmed × (1.06, 1, 0.92), a rose half light, warm whites, a heap's crown periwinkle under a high sun: `skCloudBand(k, sky)`); the shade band (2) × 1.37 and the hollows' lighter band (1) × 0.92 hold the painting's band shares at the opened views' trimmed exposure (≈ 1.39 at 10 h; × 1.25 and × 0.8 put a fifth of the clouds in 190–210 and the far sea went grey-mauve) — retune them with the exposure —, and the lit whites are warm in linear light because the grade's cool highlight lift takes their blue back on screen. Every day value mixes back by night. The sunlit tops stay at luminance ≤ 0.9 by day since the gilding pass (0.95 before: with the highlight lift × 1.3 it put 44 % of the clouds at L ≥ 240 against the painting's 30 %; band 4; 1.0 at night) and ≤ 1.03 (the rim), under the bloom threshold, so no cloud blooms: they reach white through the curve. |
| The undersides | `sky.underside`: `scale` (1.4: depth per unit inward), `max` (40), `seed`, `moss`, `crystals`; `sky.edgeAO` (0.62: the island edges' occlusion floor, the terrain's own 0.24); the rock's ramps `ROCK`, `ROCK_COOL`, `ROCK_WARM` in `textures/sky.js` | Rock below `clouds.y` is cut by the sea's depth (SKY-06); the editor rebuilds the terrain when `edgeAO` changes. The bounce from below (`hemiGround`, rose-lavender) lights the undersides' shade a magenta: the ramps' darks hold more green and their lights more blue in linear light at the same luminance (the rock's hue ΔE 6.98 → 4.13); a rock 6–12 % lighter brings its band shares nearer the painting's (the mismatch − 2.6–3.4 points) but costs the play views' luma distance + 0.15–0.55 (SKY-32). |
| The scenery | `sky.islands` (≤ 32 `{ x, z, y, r, seed?, spires? }`), `sky.peaks` (≤ 12 `{ x, z, h, r, seed? }`, `h` the top's y); x / z −400 … 528 | At the default pitch the camera sees scenery only below the city, 60–200 u away (SKY_CITY.md §3); the opened vistas and the title see the horizon and what stands above it within ≈ 300 u: Aurelis raises 10 of its 18 distant islands to tops 14–90 and its peaks to summits 32–80 (z −33 … −215). Vary their sizes — one large on each flank, the others smaller and higher, so they read as farther (eleven of one size read as a stack of the same cone) — and keep them off the cathedral's silhouette and out of the heaps' slots. The cumulus heaps and towers have no field: `SkyScenery` places them from the level's vistas (pitch ≤ 25°), title camera and cathedrals, the east slots nearer north for the morning sun (`HEAP_SLOTS`; KNOWN_ISSUES SKY-17). |
| The camera | `vista` markers ([SKY_CITY.md §4.7](../contracts/SKY_CITY.md#47-vista--camera-vistas-the-dynamic-camera)): `pitch` 8–80, `distance` 8–90 (blank: the level's; the zoom still scales it), `lift` −5…30, `fov` 16–70 (blank: 28), `yaw` −60…60, `blend` 0–30, `dof` 0–1.5, `minY` | A grand view opens low and wide: pitch 8–10, fov 50–58, the look-at point lifted (lift ≈ 0.3 × distance, tan(pitch) / tan(fov / 2) ≈ 0.25–0.3: the horizon at ≈ 36 % of the frame), a crisp far field (`dof` 0.1–0.25: at 0.3–0.6 the tilt-shift blur left the cathedral a third of its detail) — the Grand Viaduct: pitch 8, distance 40, lift 15, fov 58, yaw 0, dof 0.1; a lookout tipped down (58, distance 40, fov 30) or looking back across the void (9, distance 42, lift 12–14, fov 54–56, yaw −30…+29). Turn a vista only where its box and blend band hold no bridge and no bridge mouth, else at most ±6° (a held key walks along the turned axes, into the rails: KNOWN_ISSUES SKY-15), and keep tall props out of ≈ 10 u south of its walks (they hide the player from the low camera: SKY-16). Two vistas whose facing edges are `b` apart, each with `blend` `b`, cross-fade exactly (Aurelis's Viaduct and Court: 6 u); a gap with less blend brings the level's framing back between them. A vista changes the framing and, on a sky level, the day exposure only (SKY-07); count its draw calls (SKY-01). |
| The title | `environment.titleCamera`: `x`, `z`, `y`, `driftX`, `driftZ`, `distance` (8–80; beyond the zoom range only with a framing) and an optional framing of its own — `pitch` 8–80, `fov` 16–70, `lift` −5…30, `yaw` −60…60 (the drift's centre), `dof` 0–1.5 ([`types.d.ts`](../../src/engine/level/types.d.ts) `TitleCamera`) | With any of the framing fields the title shows its own look (and a distance outside the zoom range is honoured; alone it stays clamped) and play glides out of it in 2.6 s into the play view, the spawn's vistas included (`CameraVistas.snap()` puts them at their weights first, so every value moves one way); without them the title is the play camera's, drifting. Aurelis: (64, 96), drifts 6 / 3, distance 58, pitch 8, fov 52, lift 14, yaw −10, dof 0.15 — the first frame holds the viaduct, the whole cathedral and the Lumen. |

**Verify.**

```bash
npm run check -- --page=sandbox/sky_textures.html --query= --out=sky_tex --fps=0 --strict --script=sandbox/sky_textures.json   # the materials under the palette, post and dome look, by day and night
npm run check -- --page=sandbox/sky_props.html "--query=type=cathedral&view=far&hour=17.2" --out=sky_far --fps=0 --wait=2000 # a prop over the cloud sea at an hour
npm run check -- --page=game.html "--query=level=aurelis&autostart=1" --out=vista --wait=6000 --fps=0 --strict --script=sandbox/vista.json   # the vistas: the blend, no jump, the base exactly
npm run check -- --page=game.html "--query=level=aurelis&autostart=1" --out=sky-gold --wait=0 --fps=0 --width=1600 --height=900 --strict --script=sandbox/sky_gold.json   # the gold: shares and widths against the painting's (the accepted trade-offs reported, failing past their bounds round ab9e2d7's values), programs, draw calls, alpha
```

then Aurelis at its hour, Midday, golden hour and night through `__game.setTime` and `teleport`
(programs at load = after: 68; read the PNGs), the plain camera at (108, 56), the title and the
glide out of it, the draw calls at the title and the Arrival (≤ 300), after a change to a material,
the light or the post chain the canvas's alpha and the stage's mask view (§8.2.3's recommended
checks of the materials-and-light pass), after a change to the gold's widths or shading the
deterministic walks at 1 and 0.7 against the commit before (§8.2.3's recommended checks of the
gilding pass), and — after a change to a
vista or to what stands near one — a held-key walk across every vista with a bridge and the
hidden-player check ([TESTING_AND_VERIFICATION §8.2.3](../development/TESTING_AND_VERIFICATION.md#823-the-sky-city--aurelis));
and the Emberfall fingerprint ([§16](#16-regression-check-before-you-finish): its own keyframes,
the ACES curve and the page's grade, `lowerClouds` 0.25, the dome's `horizonExponent` 0.5,
`game.vistas` null).

## Appendix: tested harness snippets

All of these ran without errors against the current code (Emberfall, `--query=autostart=1`).
Use them as `eval` steps in an action script (`page.evaluate` awaits returned promises).

| Purpose | `eval` |
| --- | --- |
| Summary state | `JSON.stringify(window.__game.state())` |
| Fingerprint | see [§16](#16-regression-check-before-you-finish) |
| GPU stage minima | `(() => { window.__game.postfx.enableTimings(true); return 'reset'; })()` → `{ "wait": 2000 }` → `JSON.stringify(window.__game.postfx.timingsMin)` |
| Lock render scale | `(() => { const g = window.__game; g.game.resolution.enabled = false; g.engine.renderScale = 1; return 'locked'; })()` |
| CoC debug view | `(() => { window.__game.postfx.settings.dof.debug = true; return 'coc'; })()` |
| CPU render submission | `(() => { const e = window.__game.engine.events; let t0 = 0; const out = []; e.on('beforeRender', () => { t0 = performance.now(); }); e.on('afterRender', () => { out.push(performance.now() - t0); }); window.__cpu = out; return 'hooked'; })()` → wait → `(() => { const o = window.__cpu.slice().sort((a, b) => a - b); return JSON.stringify({ n: o.length, p50: +o[o.length >> 1].toFixed(2) }); })()` |
| Try a particle preset live | `(async () => { const { PARTICLE_PRESETS } = await import('/src/engine/fx/Particles.js'); PARTICLE_PRESETS.test = { ...PARTICLE_PRESETS.fireflies, color: '#9fe8ff' }; const g = window.__game; g.particles.createEmitter({ preset: 'test', position: g.player.position.clone(), count: 60 }); return 'ok'; })()` |
| Load timing | `JSON.stringify({ loadMs: window.__luminati.loadMs, stats: window.__game.game.loadStats, phases: window.__game.world.stats.phases })` |
| What the prompt would pick here | `(() => { const t = window.__game.game._findInteractable(); return t ? (t.npc ? t.npc.id : t.it.id) : null; })()` (the returned object is reused — read it at once) |
| Walk with real key events | `(async () => { const o = { code: 'KeyW', key: 'w', bubbles: true }; document.body.dispatchEvent(new KeyboardEvent('keydown', o)); await new Promise((r) => setTimeout(r, 800)); document.body.dispatchEvent(new KeyboardEvent('keyup', o)); return window.__game.state().nearest; })()` — goes through `TileMap.move` and the wall stop, unlike `teleport` |

Notes: bare module specifiers (`import('three')`) do not resolve inside `eval` — import project
files by root path (`/src/...`; such a script runs without `--base`, KNOWN_ISSUES TOOL-22) or reuse objects from the page (`g.player.position.clone()`
for a `THREE.Vector3`). Keep one fresh `--out` per run.
