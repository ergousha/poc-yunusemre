# Level module: format, object catalog, builder, storage, level map

> **Purpose.** This is the reference for the code that turns a `luminati-level` JSON file into a playable diorama and back. It covers the format helpers (parse, normalise, validate, serialise byte-stably, resize), the object catalog that drives the editor's palette and inspector, the builder that turns level objects into props, storage (browser slots, the dev-server project folder, files, URL resolution) and the painted top-down map used by the minimap and world map.
>
> **Audience:** AI agents and developers who add object types or level fields, or who load, save or generate levels from code (tools, tests, the editor, the game).
>
> **Source of truth:** [`LevelFormat.js`](../../../src/engine/level/LevelFormat.js), [`ObjectCatalog.js`](../../../src/engine/level/ObjectCatalog.js), [`ObjectBuilder.js`](../../../src/engine/level/ObjectBuilder.js), [`LevelStorage.js`](../../../src/engine/level/LevelStorage.js), [`LevelMap.js`](../../../src/engine/level/LevelMap.js). Consumers: [`src/main.js`](../../../src/main.js), [`src/game/World.js`](../../../src/game/World.js), [`src/game/Game.js`](../../../src/game/Game.js), [`src/editor/`](../../../src/editor/) and the generators in [`tools/`](../../../tools/). If this page and the code disagree, the code is right.
>
> **Related:** [Module index](README.md) · **canonical format spec: [LEVEL_FORMAT.md](../../specs/LEVEL_FORMAT.md)** · **every object type and field: [OBJECT_CATALOG.md](../../specs/OBJECT_CATALOG.md)** · [LEVEL_STORAGE_API.md](../../specs/LEVEL_STORAGE_API.md) (dev-server REST API) · [world (TileMap, Water, PropFactory)](world.md) · [lighting (LightPool)](lighting.md) · [ui (Minimap / WorldMap)](ui.md) · [Game architecture](../GAME.md) · [Editor architecture](../EDITOR.md) · [Level editor guide](../../user/LEVEL_EDITOR_GUIDE.md) · binding contract: [contracts/LEVEL_EDITOR.md](../../contracts/LEVEL_EDITOR.md) §1–§5

---

## 1. Responsibilities

| File | Owns |
| --- | --- |
| `LevelFormat.js` | The level document: the built-in tile palette (`TILE_TYPES`), height characters, defaults, `createEmptyLevel`, `normalizeLevel` (repairs with warnings), `validateLevel` (hard errors), `serializeLevel` (byte-stable pretty JSON), tile accessors, resize and shift, and stats. `normalizeLevel` also cleans the text keys ([I18N.md §4.2](../../specs/I18N.md#42-keys-and-lookup); ContentKeys.js `cleanTextKeys`): the level's own `textKeys` (`subtitle`, `title.*`; a key for a title line the environment does not have is dropped) and, through `normalizeObject`, each object's — malformed or inherited keys dropped, lower-case GUIDs upper-cased, lists cut to their field, each with a warning; well-formed keys come back byte for byte. It also checks the optional environment fields of *Vanquish the Evil Dragon* (`climate`, `respawn`, `soundtrack`, §3.3), of *The Bells of Evermere* (`season`, `frost`, `states`, `aurora`, `cinematic.streakThreshold`, `foliage.cropAreas`, §3.3) and of the sky city (`sky`, §3.3). |
| `Owners.js` | *(2026-10-22)* Which campaign owns a name, import-free and Node-safe ([EVERMERE_CAMPAIGN.md §5.8](../../contracts/EVERMERE_CAMPAIGN.md#58-owners-srcenginelevelownersjs-import-free)): `OWNED` — `evermere: { types: belfry, ship, monument, smithy; kinds: hushguard, frostwolf, rimecrow, cantor, rimehart, mawkin, gullet, hushedking; effects: toll, thaw, petals, leaves, memory, crows; weathers: frost; stones: ice, snow; treeKinds: blossom, maple, goldbirch, snowpine, bare; behaviours: still }` and, since 2026-10-28, `skycity: { types: cathedral, spire, pavilion, arcade, villa, halo, skyCrystal, runeCircle, lightBeam, skyStatue, skyBanner, planter, floatingIsle, vista }` (the sky city, [SKY_CITY.md](../../contracts/SKY_CITY.md) §4.1; its six other families empty, so only `tools/make-aurelis.mjs` covers these names) —, `ownerOf(family, name)` (the owner or null), `ownedElsewhere(family, name, self?)` (the filter every other generator's `coverage()` applies, so adding a name here never changes another generator's output) and `ownedBy(owner, family)`. The engine reads it too, and asks for an owner **by value**: the season kit's gate (`levelNeedsSeasonKit`: `ownerOf(…) === 'evermere'`), `PropFactory.rock` / `crag` (a stone owned by `evermere` → the season kit), `levelNeedsSetPieceKit` (a crag of an Evermere stone is not the set-piece kit's), the sky kit's gate (`levelNeedsSkyKit`: a type owned by `skycity`, `vista` excepted), the combat's enemy packs (`packsFor`: the owner of a level's enemy kinds). (The first three asked for any owner until the sky city narrowed them to `=== 'evermere'`, with no change of behaviour.) `setpiece` keeps meaning "runs the ambient step"; `owner` decides which generator covers a name. |
| `ObjectCatalog.js` | `OBJECT_TYPES`, the schema of every placeable object (defaults, placement style, editor glyph and colour, inspector fields), plus object helpers (create, normalise, bounds, picking), dialogue text ↔ data, critter and enemy start positions, the combat-level test (`levelHasCombat`) and the set-piece test (`isSetpieceType`). |
| `ObjectBuilder.js` | `buildLevelTerrain` (TileMap + Water; a sky level's `edgeAO`), `LevelObjectBuilder` (one `PropFactory` call per prop object), light priorities, bridge deck heights, waterfalls (and the falls into the void, `drop`) and camera bounds. |
| `LevelStorage.js` | Browser slots (`localStorage`), the project folder through the dev-server API (with `{ campaign }`: a campaign's own levels), file download/open, and `resolveLevelFromURL` for the game. |
| `Travel.js` | Campaigns ([CAMPAIGN_FORMAT.md](../../specs/CAMPAIGN_FORMAT.md)): a level's exits and entrances (`levelExits`, `levelEntrances`, `findEntrance(level, name, holds?)`, `entranceName`, `inExit`), the story conditions (`storyAllows(o, holds)`, `applyStory(level, holds, { live })`, `conditionTester(reader)`, `hasStoryCondition`, `storyExclusive` (two objects whose conditions can never hold together: by what they test, `StoryStates.js`), `storyFlags`, `LIVE_STORY_TYPES` — every catalog type since 2026-10-07, the set-piece types `fire`, `debris`, `crag`, `garland` (World's story groups) and `skyDragon` (the combat system's presence: an absent one flies off toward its `leave` side) since 2026-10-15, *The Bells of Evermere*'s `belfry`, `ship`, `monument`, `smithy` (World's story groups) since 2026-10-22) and the editor's `travelIssues`. Node-safe. |
| `StoryStates.js` | Story states for the checks ([CAMPAIGN_FORMAT.md §9](../../specs/CAMPAIGN_FORMAT.md#9-checks)): `presenceCondition(o)` (`when` and not `unless`), `valueRange(ref)` (the numbers a story can give a value: `visited:` / `done:` 0 or 1, counts and the day whole, the hour 0–24, variables any), `conditionSpace(conds)` (the tests a set of conditions makes — `x != v` is `not (x = v)`, `x < v` is `not (x >= v)` against a number or a word — whether a condition holds for a combination of their outcomes, whether one story can produce it, and the independent groups of tests), `canHoldTogether(conds)` (behind `storyExclusive`), `storyStates(objects, { maxTests, maxStates })` (each group's combinations up to 12 tests, the states the combinations of the groups' patterns up to `maxStates` — past that a seeded sample —, grouped by what is there; `tools/lib/levelcheck.mjs` checks a level once per state). Node-safe. |
| `StoryCondition.js` | The condition half of the story language ([STORY_SCRIPT.md §3](../../specs/STORY_SCRIPT.md#3-conditions)), small and import-free — what every level loads: `parseCondition` (a condition as scripts write it), `flagCondition` (the flag rule of `when` / `unless` / `requires` / a chapter's `when`: one bare name is a flag), `cachedCondition` / `cachedScriptCondition` (the two, cached by text), `evalCondition` with a `RefReader` (`get`, optional `word`, optional `text` for `${stage:…}` / `${quest:…}`), `conditionRefs`, `parseRef`, names (`isStoryName`, `isFlagName`, `isBareName`, `plainNumber`, `RESERVED_WORDS`, `GAME_REFS` — `party`, the party's size, among them —, `REF_KINDS` — `party:<who>` among them —, `QUEST_STATES`), `scriptLines`, `hasScript`, and the loader's ids of a story file's events and quest stages (`eventIdOf`, `stageIdOf`: `StoryFormat` builds with them, `TextKeys.js` keys story files by them; `StoryScript` and `StoryFormat` re-export them). Node-safe. |
| `StoryScript.js` | The story language ([STORY_SCRIPT.md](../../specs/STORY_SCRIPT.md)): scripts (`parseScript` → nodes with line numbers and errors, `SCRIPT_COMMANDS` — `bark` and `party` (join / leave / rule / set / menu, its class, preset, field and value names from `PartyRules.js`: [PARTY.md §7](../../specs/PARTY.md#7-the-storys-party-commands); `PARTY_VERBS`, `closestName`) among them —, `splitArgs`, `walkNodes`), references (`scriptRefs`, `addConditionRefs`, `emptyRefs`; `joins` / `members`: the villagers `party` names), `${…}` text (`interpolate`: `$$`, and `\$` for a `$` as it is — the parser's `\n` / `\\` leave the backslashes before a `$` to it), `varyIndex(mode, n, count, key, day, seed = 0)` (`pick` mixes in the journey's seed; 0 picks as before seeds), background runs (`BACKGROUND_OPS`, `backgroundIssue(node)` → '' or why not, `backgroundIssues(nodes)` → `{ line, msg }[]`; STORY_SCRIPT.md §6), the set-piece direction's commands (2026-10-15: `shot`, `slowmo`, `flash`, `pose`, `effect`, `title`, and `fade out [seconds] white`; their words `POSE_NAMES` — cheer, dance, cower, kneel, bow, victory, ready, cast, none —, `EFFECT_NAMES` — explosion, fireball, flames, smoke, holy, frost, shockwave, dust, sparkle, fireworks, embers, roar —, `FLASH_COLORS` — white, gold, red, the default first —, `SHOT_WORDS` and `SHOT_LIMITS`, the ranges a `shot`'s numbers are clamped to; `pose` (a villager's or a member's, never the player's) and `effect` may run in the background, `shot`, `slowmo`, `flash` and `title` may not; a `title`'s two texts are keyed like a banner's), the frozen year's (2026-10-22, [EVERMERE_CAMPAIGN.md §5.6](../../contracts/EVERMERE_CAMPAIGN.md#56-story-commands-and-names-script_commands-foundation-parses-owners-run): `thaw [<who> | <place> | <x> <z>] [seconds]` → `{ who? | x, z?, seconds? }`, `toll <belfry or chime id> [strength]` → `{ id, strength }` clamped to 0.1–2 (default 1), `wait thaw` → `{ thaw: true }`, `time <hour> [seconds]` → `{ hour, seconds? }` — `seconds` only when given, so a plain `time` parses as before —; `SCRIPT_WEATHERS` gained `frost`, `EFFECT_NAMES` the six `toll`, `thaw`, `petals`, `leaves`, `memory`, `crows`; `thaw` and `toll` may not run in the background; `scriptRefs` counts a `thaw`'s and a `toll`'s names as places) — and it re-exports everything of `StoryCondition.js`, so `import { parseCondition } from './StoryScript.js'` keeps working. Text keys ([I18N.md §4.2](../../specs/I18N.md#42-keys-and-lookup)): `parseScript` cuts a line's trailing `#line:<GUID>` tag off before the line is read and puts the key on the node (`tk`, an option's `tk`, a banner's `tks` = [G, G.2]); a `#line:` still in the text is a parse error; it returns `stray` (tags on lines that hold no text) and `parked` (comments, error lines, lines over a limit: their tags kept, never stray); `holdsText(text)` is the one rule of a line that holds text, and `scriptTextSlots(nodes)` the text slots (each marked `held`). Marked side-effect free in `vite.config.js` (`STORY_PURE`): a module that imports only those re-exports gets `StoryCondition.js` alone, the parser stays in the story runtime's chunk. Node-safe, no `eval`; no pattern backtracks over a line. |
| `StoryChecks.js` | A level's story problems (`storyIssues(level, ctx?)` → `{ severity, id, field, line, msg }`, `formatStoryIssue`), `levelStoryRefs`, `levelNames` (with `villagers`: every name a villager answers to, lower case), and the pieces the campaign check shares: `conditionFields` / `scriptFields` (with each condition field's rule), `readCondition`, `conditionError`, `refIssues` (items, quests, stages, `done:`, `visited:`, party members — `memberProblem`, against the level's villagers and the campaign's: `StoryContext.villagers`), `stagedActors` (`pose` among the staging commands since 2026-10-15), `backgroundErrors` (a background event's lines that may not run there, as check messages) — for the editor's *Check for problems*, `level:check` and the campaign check. A `pose player ready | cast` on a level without enemies is a warning (the player's festival sheet has no such frames). Node-safe. |
| `LevelMap.js` | `renderLevelMap(level)`: a painted canvas of the level for the HUD minimap and the world map; `LEVEL_MAP_TYPES`, the object types it paints; `registerTopColors(colors)` (2026-10-22: flat colours of a lazily registered texture set's tops — the season kit's, from `props/SeasonTrees.js`; since 2026-10-28 the sky kit's, from `SkyKitParts.js`). |
| `PartyRules.js` | The party's classes, presets and rule fields (`PARTY_CLASSES` — warden, ranger, mystic and, since 2026-10-15, cleric, icemage, greatshield —, `classForWeapon` — the holy staff a cleric, the ice staff an ice mage, the great shield a greatshield —, …; [PARTY.md](../../specs/PARTY.md)). Import-free, English, Node-safe. |

These modules are **not** re-exported from the engine barrel [`src/engine/index.js`](../../../src/engine/index.js); import them by path. `Travel` and `ObjectCatalog` (what every level loads) import the conditions from `StoryCondition`, never the parser `StoryScript`. `LevelFormat`, `ObjectCatalog`, `Travel`, `StoryCondition`, `StoryScript`, `StoryChecks` and `LevelStorage.slugify` are plain JavaScript with no three.js or DOM at import time, so Node scripts (`tools/make-*.mjs`) use them directly. `ObjectBuilder` needs three.js and a `TextureLibrary`, which paints through a DOM canvas, so building needs a browser. `LevelMap`, and the storage, file and project functions of `LevelStorage`, need a browser too.

### Where a level goes

```mermaid
flowchart LR
  file["public/levels/name.json · localStorage slot · .level.json file"] -->|parseLevel = JSON.parse + normalizeLevel| lvl["level object (normalised v1)"]
  lvl -->|validateLevel| ok{"errors?"}
  lvl --> ed["Editor: EditorState edits via setTile / setHeightLevel / addObject …"]
  ed -->|serializeLevel| file
  lvl --> terr["buildLevelTerrain → TileMap + Water"]
  lvl --> objs["LevelObjectBuilder.build per object → BuiltObject"]
  terr & objs --> world["World: colliders, walk rects, lights → LightPool, emissives, emitters, mergeStatic"]
  lvl --> map["renderLevelMap → Minimap / WorldMap"]
  lvl --> actors["Game: npc, critters, emitter, region objects (no geometry here)"]
```

---

## 2. The level object in one screen

The canonical, field-by-field description is [LEVEL_FORMAT.md](../../specs/LEVEL_FORMAT.md). The binding contract is [contracts/LEVEL_EDITOR.md §1](../../contracts/LEVEL_EDITOR.md). In short:

```jsonc
{
  "format": "luminati-level", "version": 1,
  "name": "…", "subtitle": "…", "author": "…", "description": "…",
  "width": 48, "depth": 40,                     // 8 … 128 (MIN_SIZE / MAX_SIZE)
  "waterLevel": 0.4,                            // global water surface (world Y)
  "water": { "flow": [0, 0.45], "reflect": 0.2, "neutral": 0.2 },   // + optional "glint"
  "environment": { "timeOfDay": 17.2, "clock": true, "weather": "clear", "border": "forest", … },
  "spawn": { "x": 19.5, "z": 24.2, "facing": "down" },
  "legend": { "g": { "top": "grass", "side": "cliff", "lip": "grass_side", "walkable": true }, … },
  "tiles":   ["TTTTgg..", …],                   // one string per row (z), one char per tile (x)
  "heights": ["22223333", …],                   // '0'-'9','a'-'z' → level 0-35; world y = level × 0.5
  "objects": [ { "id": "house_1", "type": "house", "x": 20, "z": 14, "rotation": 0, "opts": { … } }, … ]
}
```

**Types.** [`types.d.ts`](../../../src/engine/level/types.d.ts) in this folder declares the same
document for the type check: `Level`, `LevelEnvironment` (and `LevelCamera`, `HighGround`,
`ForestSettings` …), `LevelWater`, `LevelSpawn`, `TileDef`, `Rect` / `TileRect`, and the objects —
`ObjectType` (a key of `OBJECT_TYPES`), `LevelObjectOf<T>` and `LevelObject`, a union discriminated
on `type`. The object types are **derived from the catalog**: `OBJECT_TYPES` is checked against
`ObjectTypeDef` with `@satisfies`, and each type's position fields and defaults come from its
entry, so a new type or default is typed with no other edit. `ObjectExtras` lists what the catalog
cannot say: optional fields without a default, builder options without an inspector field (the
house's `gable`, `jetty` …), legacy forms `normalizeObject` converts. Without narrowing, a field
of any type reads with its own type (generic code that dispatches on `placement` type-checks);
narrow on `type` for a type's exact shape. The functions here are typed with them (`normalizeLevel`
returns `{ level: Level, warnings }`, `createObject` / `addObject` are generic over `ObjectType`).

---

## 3. `LevelFormat.js`

### 3.1 Constants

| Export | Value |
| --- | --- |
| `LEVEL_FORMAT` / `LEVEL_VERSION` | `'luminati-level'` / `1` |
| `MAX_LEVEL` | `35` (the highest height character, `'z'`) |
| `MIN_SIZE` / `MAX_SIZE` | `8` / `128` tiles per side (`createEmptyLevel`, `normalizeLevel` and `resizeLevel` clamp to this) |
| `TILE_TYPES` | 22 built-in tiles `{ char, name, category: 'ground'\|'path'\|'water'\|'stairs'\|'special', color, def }`: `g G f F s m` (ground), `. d c k b` (path), `~ p w o` (water: river, plunge pool `flow 0.45`, fast stream `flow 2.2`, still pond `flow 0`; a numeric `flow` multiplies the level's `water.flow`), `^ v > <` (stairs N/S/E/W), `T` (forest floor, blocked), `x` (rock, blocked), `' '` (void). The full table is in [LEVEL_FORMAT.md](../../specs/LEVEL_FORMAT.md). |
| `TILE_BY_CHAR` | Frozen `char → TILE_TYPES entry`. |
| `DEFAULT_ENVIRONMENT` | Frozen `{ timeOfDay: 17.2, clock: true, weather: 'clear', border: 'forest', outerScenery: true, godRays: true, dust: true, music: true, camera: null, highGround: null }`. |
| `DEFAULT_WATER` | Frozen `{ flow: [0, 0.45], reflect: 0.2, neutral: 0.2 }`. |
| `SOUNDTRACK_PARTS` | Frozen `['explore', 'battle', 'boss']`: the parts of play `environment.soundtrack` names a track for (2026-10-15). |
| `MAX_LEVEL_STREAKS` | `4`: the strongest lens streaks `environment.cinematic.streaks` may ask of the cinematic look (the debug panel's slider; 2026-10-15). |
| `SEASONS`, `LEVEL_WEATHERS`, `CROP_KINDS` | *(2026-10-22)* Frozen `['spring', 'summer', 'autumn', 'winter']` (`environment.season`), `['clear', 'rain', 'snow', 'frost']` (what a level state's `weather` may name; `frost` only by data or the story), `['wheat', 'stubble']` (`foliage.cropAreas[].kind`). |
| `MAX_LEVEL_STATES` / `MAX_FROST_PATCHES` | `8` / `3`: the most `environment.states` a level keeps, and `environment.frost.patches`. |
| `MAX_SKY_ISLANDS` / `MAX_SKY_PEAKS` | *(2026-10-28)* `32` / `12`: the most distant islands (`environment.sky.islands`) and peaks (`sky.peaks`) a sky level keeps. |
| `SPAWN_ID` | `'spawn'`: the editor's selection token for the player start, reserved and never an object id. |

### 3.2 Functions

| Function | Description |
| --- | --- |
| `defaultLegend()` | A fresh `char → def` copy of every `TILE_TYPES` legend entry. |
| `charToLevel(ch)` / `levelToChar(level)` / `levelToWorld(level)` | `'0'-'9'` → 0–9 and `'a'-'z'` → 10–35 (`'A'-'Z'` is read too, anything else → 0). `levelToChar` rounds and clamps to 0–35. `levelToWorld = level × LEVEL_HEIGHT` (0.5). |
| `createEmptyLevel({ name = 'Untitled', width = 32, depth = 24, fill = 'g', level = 2, border = 2 })` | A flat level with the full default legend, a `border`-tile-wide blocked forest ring (`'T'`), `waterLevel 0.4`, default water and environment, and the spawn at the centre tile. |
| `normalizeLevel(raw)` → `{ level, warnings }` | Repairs any partial, older or hand-edited level (§3.3). It throws only for data that is not a level. |
| `parseLevel(textOrObject)` → `{ level, warnings }` | `JSON.parse` (for strings) plus `normalizeLevel`. Every storage load goes through it. |
| `validateLevel(level)` → `string[]` | Hard errors that make a level unplayable: `tiles` / `heights` row count ≠ `depth`, a row length ≠ `width`, spawn outside the map, or spawn not on walkable ground (a bridge deck counts). An empty array means playable. Use it after `normalizeLevel`. |
| `serializeLevel(level)` → string | Pretty JSON (§3.4). |
| `cloneLevel(level)` | Deep copy through JSON. |
| `inBounds(level, i, j)`, `getTile(level, i, j)`, `getHeightLevel(level, i, j)`, `tileDef(level, i, j)` | Accessors. `inBounds` returns a boolean; the others return `null` outside the map (`tileDef` also for a character missing from the legend). |
| `setTile(level, i, j, ch)` / `setHeightLevel(level, i, j, lvl)` → changed? | Replace one row string. The height is clamped to 0–35. |
| `toTileMapInput(level)` | `{ name, legend, tiles, heights, waterLevel }`, the [TileMap](world.md#21-input-the-map-object) input. |
| `onBridgeDeck(level, x, z)` | True when (x, z) lies within half a bridge's `opts.width` (default 2) of a bridge object's segment. Geometry only: it ignores the deck height. |
| `isWalkablePoint(level, x, z)` | A bridge deck, or a legend tile that is not void and is walkable by `TileMap`'s rule, `walkable ?? !water` (so a custom water entry with `walkable: true` — a ford — is walkable, and a dry one with `walkable: false` is not). It works from the level data alone, so it ignores colliders. `validateLevel` uses it for the spawn check. |
| `generateObjectId(level, type)` | A fresh `${type}_${n}`. |
| `addObject(level, type, x, z, overrides)` → obj | `createObject` + a fresh id + push. |
| `resizeLevel(level, width, depth, { anchor = 'c', fill = 'g', fillLevel = null })` → new level | Anchors are `nw n ne w c e sw s se`. New tiles take `fill` at `fillLevel` (default: the level of tile (0, 0)). Content and every absolute position move with the anchor offset. Objects outside the new map are kept. |
| `shiftLevelContent(level, dx, dz)` | In place: moves the spawn, every object (points, line ends, rect corners, and the legacy absolute `bounds` / `spots` / `talkPoint`), `environment.camera.bounds` (one rect or `{ near, mid, far }`), `godRayAreas`, `foliage.flowerAreas` / `shrubAreas`, `forest.areas`, `titleCamera` x/z and a sky level's distant islands and peaks (`sky.islands` / `sky.peaks` x/z, 2026-10-28). Values are rounded to 1e-6, so growing and shrinking back is an exact identity. |
| `levelStats(level)` | `{ width, depth, objects, counts: { [type]: n }, water, walkable }` (tile counts). |

### 3.3 What `normalizeLevel` repairs

- **Throws** for a non-object or an array (`'Level data is not an object'`), an unknown `format` (`'Unknown level format "…"'`), or JSON with neither `format` nor a `tiles` / `heights` array (`'Not a Luminati level (no "format": "luminati-level" and no tiles)'`), so a `package.json` never opens as a blank map.
- A `version` newer than 1 gives a warning and loads anyway.
- The size is `raw.width` / `raw.depth`, or the data's size, clamped to 8–128. Short rows are padded with their last character (or `'g'` / `'0'` for missing or empty rows), long rows are cut, and a row-count mismatch gives a warning. **Unknown tile characters become `'g'`**, with a warning for each occurrence (padding included). Height characters are re-encoded, so `'A'` becomes `'a'` and invalid characters become `'0'`. A level without tiles is filled with grass, with a warning.
- `legend` = the default legend overlaid with the file's entries, so custom characters are kept (and a file's own definition of a built-in character wins). A key that is not exactly one character is kept but warns (`Legend key "k" is not a single character; no tile can use it.`): a tile is one character of its row, so no tile can use it, and the editor's palette and `editTiles` leave it out. `environment` and `water` are filled from the defaults (shallow merge). A `water.flow` that is not a 2-array is reset. `waterLevel` defaults to 0.4, as `createEmptyLevel` writes it and `TileMap` assumes (every shipped level has the key).
- **The optional environment fields of *Vanquish the Evil Dragon*** (2026-10-15; absent by default
  and never written when absent; `normalizeSetpieceEnv`): `climate` — only `"arid"` (the arid sky,
  fog, dust, border and ground foliage: [ARID_LOOK.md §7](../../design/ARID_LOOK.md#7-the-climate-environmentclimate-arid)) —,
  `respawn` — only `false` (fallen foes never come back; a waystone rest only heals) — and
  `soundtrack` — an object whose `explore` / `battle` / `boss` are non-empty track names (other keys
  kept). Any other value is dropped with a warning (a soundtrack's bad entries one by one), so no
  reader sees a value the game cannot use. The fields are typed in `LevelEnvironment` /
  `LevelSoundtrack` ([LEVEL_FORMAT.md](../../specs/LEVEL_FORMAT.md)).
- **`environment.cinematic`** (2026-10-15; absent by default and never written when absent;
  `normalizeCinematicEnv`): the cinematic look's settings on the level — `streaks`, a number from
  0 to `MAX_LEVEL_STREAKS` (other keys kept). A value that is no object is dropped with a warning,
  and so is a `streaks` out of range. Typed as `LevelCinematic`; read by the game's
  `applyLevelLook` ([CINEMATIC_LOOK.md §2](../../design/CINEMATIC_LOOK.md#2-how-a-page-gets-it)).
- **The environment fields of *The Bells of Evermere*** (2026-10-22; absent by default and never
  written when absent; `normalizeSeasonEnv`,
  [EVERMERE_CAMPAIGN.md §5.2](../../contracts/EVERMERE_CAMPAIGN.md#52-level-environment)):
  `season` (one of `SEASONS`), `aurora` (0–1), `frost` (an object with a non-blank `until`;
  its `cover` 0.2–1, `at` `[x, z]` on the map (0–`MAX_SIZE`), `ice` and `falls` booleans, `patches`
  ≤ `MAX_FROST_PATCHES` of `{ when, at, r 0.5–64 }`), `states` (≤ `MAX_LEVEL_STATES` objects with a
  non-blank `when`; their `time` 0–24, `weather` of `LEVEL_WEATHERS`, `soundtrack` with non-empty
  parts, `aurora` 0–1, `streaks` 0–`MAX_LEVEL_STREAKS`, `cover` 0–1 — the snow a thawed level keeps),
  `cinematic.streakThreshold` (1.2–3) and `foliage.cropAreas` (≤ 32 rects on the map,
  `{ x, z, w, h, kind }` with a `CROP_KINDS` kind). A whole field of the wrong shape is dropped,
  else only its bad keys and entries, each with a warning naming its path
  (`environment.frost.cover 9 dropped.`); a field that loses nothing stays the same object, so a
  valid file round-trips byte for byte. Typed as `LevelFrost` / `LevelState` in `types.d.ts`; read
  by the game's `LevelLook` (`seasonOf`, `frostOf`, `statesOf`, `auroraOf`).
- **`environment.sky`** (2026-10-28, the sky city; absent by default and never written when
  absent; `normalizeSkyEnv`, [SKY_CITY.md](../../contracts/SKY_CITY.md) §4.4): present — a plain
  object, even `{}` — makes a **sky level** (the islands' undersides, the cloud sea and the sky
  surroundings, the sky look); a value that is no plain object is dropped with a warning. Its parts
  follow one table of rules (`SKY_RULES`): a number out of range is clamped
  (`environment.sky.haze 9 clamped to 2.`), a value of the wrong kind dropped — `edgeAO` 0–1,
  `haze` 0–2, `lowerClouds` 0–1.5; `clouds` `{ y −200…100, cover 0–1, speed 0–10, color, shade }`
  (colours `#rrggbb`); `underside` `{ scale 0.1–4, max 0–160, seed, moss, crystals }` (booleans);
  `islands` (≤ `MAX_SKY_ISLANDS`; an entry needs finite `x`, `z`, `y`, `r`: `x` / `z` −400…528,
  `y` −200…100, `r` 0.5–200, `spires` 0–64) and `peaks` (≤ `MAX_SKY_PEAKS`; `x`, `z`, `h` −100…300,
  `r` 1–400) — each change with a warning naming its path. Other keys are kept, a sky that loses
  nothing stays the same object, and no default is written: each reader applies its own through
  the one reader `skyOf(env)` ([`world/SkyKit.js`](../../../src/engine/world/SkyKit.js),
  re-exported by the game's `LevelLook.js`). Typed as `LevelSky`.
- `spawn` keeps extra keys. `x` / `z` default to the map centre (`width / 2`, `depth / 2`) and `facing` must be `down`, `up`, `left` or `right` (else `'down'`).
- **Objects:** unknown types are skipped with a warning (`isOwnKey(OBJECT_TYPES, o.type)`: a misspelt name, an `Object.prototype` name such as `"constructor"` or `"__proto__"`, and any non-string `type` alike; the warning shows a non-string as JSON, via `showValue`). Each object goes through `normalizeObject` (§4.2). Missing, duplicate or reserved (`'spawn'`) ids are renamed `${type}_${n}`, with a warning for duplicates and the reserved id. Renames never take an id that appears further down the file.
- **Unknown top-level fields are kept** and written back after `objects`.
- **Values `String()` / `Number()` cannot convert** (a JSON object with its own `toString` key, `{"toString": 1}`) never abort the load: text fields, rows, ids and numbers go through `toText` / `toNumber` ([`utils/own.js`](../../../src/engine/utils/own.js)) and take their defaults (an id becomes empty and is renamed). Every value that converted before converts the same, so the shipped levels load byte-identically. Where the load keeps values as they are — an object's other fields (`name`, `portraitColor`, `opts` texture names …, at any depth), a legend entry's fields, the `environment` and `water` sections — such a value is dropped (`stripUnconvertible`; a dropped array element becomes `null`) and the default fills the field, so no later reader (TileMap's texture lookups, the editor's Outliner and Inspector, a talk) can throw on it (LVL-18). Nothing else is touched: a value `String()` converts — a number in a text field included — stays as it is.

### 3.4 Byte-stable serialisation

`serializeLevel` writes one line per legend character, per tile row, per height row and per object, so files diff well. It writes keys in a fixed order (`format, version, name, subtitle, author, description, width, depth, waterLevel, water, environment, spawn`, then `legend`, `tiles`, `heights`, `objects`, then unknown fields — and the level's own `textKeys`, when it has any, in its place among them in the file's order, on one line) and ends with a newline. Together with `normalizeObject` keeping each object's key order, and `createObject` writing `id, type, position, defaults`, **`parseLevel` → `serializeLevel` reproduces a file written by `serializeLevel` exactly** (a hand-edited or older file is normalised on the first save, then stays stable). Opening a level in the editor and saving it unchanged leaves `git diff` empty. Breaking this invariant is a bug.

---

## 4. `ObjectCatalog.js`

### 4.1 `OBJECT_TYPES`

`OBJECT_TYPES[type]` is `{ label, category, placement: 'point'|'line'|'rect', kind: 'prop'|'actor'|'marker', glyph, color, radius, rotatable?, snap?, help?, defaults, fields, combat? }` (`ObjectTypeDef`; the table is `@satisfies {Record<string, ObjectTypeDef>}`, so `OBJECT_TYPES[o.type]` with a typed key is the union of the entries — declare `/** @type {ObjectTypeDef} */` when reading an optional member such as `rotatable`). `combat: true` marks the combat-only types: Cinderwatch Pass's generator covers them and Starfall Vale's `coverage()` skips them. `setpiece: true` (2026-10-15) marks the set-piece types of *Vanquish the Evil Dragon* — `fire`, `debris`, `crag`, `garland`, `skyDragon` (`isSetpieceType(type)`): the dragon campaign's generator (`tools/make-vanquish-the-evil-dragon.mjs`) covers them, and so the `ENEMY_INFO[k].setpiece` kinds and the `SETPIECE_BEHAVIOURS`; Starfall Vale's and Cinderwatch Pass's coverage skip them. (The catalog's other flags: `campaign: true` — `exit`, `entrance` —, `story: true` — `event`, `marker` —, `interior: true` — the furniture.) `owner: 'evermere'` (2026-10-22) marks *The Bells of Evermere*'s types — `belfry`, `ship`, `monument`, `smithy` (also `interior: true`) —: only that campaign's generator (`tools/make-bells-of-evermere.mjs`) covers them, every other generator's coverage skips them (`Owners.js`); the same `owner` is on its eight `ENEMY_INFO` kinds (with `setpiece: true`: they run the ambient step). `owner: 'skycity'` (2026-10-28) marks the sky city's thirteen props of the category `Sky` and the camera marker `vista` (in `Markers`: any level may use it, the owner only decides who covers it): `tools/make-aurelis.mjs` covers them, and the props are built by the sky kit ([world.md §4.7](world.md#47-the-sky-kit-the-sky-city)); none has a `setpiece`, `story`, `campaign`, `interior` or `combat` flag or an `i18n` field ([SKY_CITY.md](../../contracts/SKY_CITY.md) §4.2).

| Category (`OBJECT_CATEGORIES` order) | Types | Kind |
| --- | --- | --- |
| Buildings | `house`, `windmill`, `well`, `marketStall`, `belfry` (Evermere) | prop |
| Nature | `tree`, `rock`, `haystack`, `crag` (set piece) | prop |
| Lights | `lamppost`, `wallTorch`, `campfire`, `light`, `fire` (set piece) | prop |
| Props | `bench`, `barrel`, `crate`, `crateStack`, `flowerbox`, `signpost`, `debris` (set piece), `monument` (Evermere) | prop |
| Structures | `fence`, `bridge` (`opts.style` `'balustrade'` / `'viaduct'`: the sky kit's), `garland` (set piece) (placement `line`) | prop |
| Water | `waterfall` (with `drop`: a fall into the void), `ship` (Evermere; a point, rotatable) | prop |
| Characters | `npc`, `critters` | actor |
| Markers | `emitter` (particle area), `region`, `vista` (a camera vista, the sky city's) (placement `rect`) | marker |
| Combat | `enemy` (a group of hostile creatures), `chest`, `waystone` — all three flagged `combat: true` ([COMBAT.md §14](../../contracts/COMBAT.md#14-level-data)); `skyDragon` (placement `rect`, `combat: true`, `setpiece: true`: a dragon's shadow that flies over the rect and hurls telegraphed fireballs, no geometry — the combat system flies it, `src/game/combat/SkyDragon.js`; its fields `interval`, `volley`, `radius`, `power`, `leave`, `ambient` are top-level) | actor / prop / prop / actor |
| Sky | `cathedral`, `spire`, `pavilion`, `arcade`, `villa`, `halo`, `skyCrystal`, `runeCircle`, `lightBeam`, `skyStatue`, `skyBanner`, `planter`, `floatingIsle` (the sky city, 2026-10-28; points, the buildings, statues, banners and planters rotatable) | prop |

The sky city's floating types (`halo`, `skyCrystal`, `runeCircle`, `lightBeam`, `floatingIsle`)
share two fields: `opts.lift` (−60…60, above the ground — the map's base over the void) and
`opts.y` (nullable, −80…80, no default: an absolute world height that wins). Its extensions of
existing types are optional fields without a default, so no shipped file changes: `fence`
`opts.style` (`''` / `'balustrade'`), `bridge` `opts.style` (`''` / `'viaduct'`) and `opts.piers`
(nullable 0–60), `waterfall` `drop` (top-level, nullable 1–120); the bridge's *Width* field goes
up to 6 (an inspector range, no data change).

The list above leaves out the campaign, story and interior types (among the last, Evermere's `smithy`); [OBJECT_CATALOG.md](../../specs/OBJECT_CATALOG.md) has every type. The set pieces' fields: [OBJECT_CATALOG.md](../../specs/OBJECT_CATALOG.md), their builders [world.md §4.2](world.md#42-factory-methods).

Object shapes: a point object is `{ id, type, x, z, rotation?, opts?, …fields }`, a line object `{ id, type, x0, z0, x1, z1, opts?, … }` and a rect object `{ id, type, minX, maxX, minZ, maxZ, … }`. **`opts` is passed straight to the matching `PropFactory` method** ([world.md §4.2](world.md#42-factory-methods)). Other keys are read by the builder or the game. Every default, field, optional field and game behaviour is listed in [OBJECT_CATALOG.md](../../specs/OBJECT_CATALOG.md).

`fields` is the inspector schema: `{ key (dotted path such as 'opts.width' or 'size.0'), label, type, min?, max?, step?, options?, help?, nullable? }`, where `type` is one of `number | int | angle` (radians stored, degrees shown) `| bool | select | text | textarea | lines | dialogue | color`.

Other exported constants: `WALL_TEXTURES` (+ `adobe, sandstone_brick, whitewash, charred_wall` since 2026-10-15), `ROOF_TEXTURES` (+ `roof_terracotta, roof_charred`), `TREE_KINDS` (+ `juniper, deadwood, palm, cypress`; + `blossom, maple, goldbirch, snowpine, bare` since 2026-10-22, owned by Evermere), `CLOTH_TEXTURES` (+ `sky_awning` since 2026-10-28: a sky texture, so a stall under it loads the sky kit), `FACINGS`, `CARDINALS`, `CHARACTER_PRESET_NAMES`, `CRITTER_KINDS` (`chicken, cat, bird, dog`), `EMITTER_PRESETS` (`fireflies, leaves, petals, dust, embers, smoke, mist, sparkle, snow, rain`), `NPC_ACTIONS` (`none, rest, shop, music`), `NPC_BEHAVIOURS` (`wander, post, perform, chase` and the set-piece `panic, dance, cheer, cower`, also listed as `SETPIECE_BEHAVIOURS`: [SIEGE_AND_FESTIVAL.md §6](../../design/SIEGE_AND_FESTIVAL.md#6-villagers); and Evermere's `still` since 2026-10-22: it stands at home, keeps the facing a script gives it and never turns to the player — [GAME.md §6.2](../GAME.md#62-behaviours-behaviour)), `NPC_SCRIPTS` (`'', elder, innkeeper, merchant, guard, farmer, child, bard, scholar, drillmaster, shopkeeper`, the hand-written conversations in [`src/game/dialogue.js`](../../../src/game/dialogue.js); `drillmaster` is the combat tutor, `shopkeeper` the combat shop's menu), `ENEMY_KINDS` (`slime, goblin, archer, shaman, bat, boar, dummy, golem`, the set-piece `drakeborn, ashhound, wyrmcaller, kobold, whelp, emberimp, dragon` and Evermere's `hushguard, frostwolf, rimecrow, cantor, rimehart, mawkin, gullet, hushedking`), `ENEMY_INFO` (frozen `{ label, flier, boss, passive, humanoid, setpiece?, owner? }` per kind, node-safe; `boss`: one per group, an arena and a gate — `golem`, `dragon`, `rimehart`, `mawkin`, `gullet`, `hushedking`; `owner`: the campaign whose generator covers the kind), the set pieces' option lists `FIRE_KINDS`, `DEBRIS_KINDS`, `CRAG_KINDS`, `CRAG_STONES` (`sandstone, redrock, basalt` and Evermere's `ice`: a crag's and a rock's `stone`), `ROCK_STONES` (`CRAG_STONES` + `snow`, a rock's only), `GARLAND_KINDS`, Evermere's `BELFRY_KINDS`, `SHIP_KINDS`, `MONUMENT_KINDS`, `BRAZIER_FIRES` (`warm, cold, out`), `SMITHY_KINDS` (2026-10-22), the sky city's option lists (2026-10-28, in [SKY_CITY.md](../../contracts/SKY_CITY.md) §4.2's order: `CATHEDRAL_ROOFS`, `SPIRE_KINDS`, `PAVILION_KINDS`, `ARCADE_KINDS`, `VILLA_KINDS`, `HALO_KINDS`, `CRYSTAL_KINDS`, `RUNE_KINDS`, `BEAM_COLORS`, `STATUE_KINDS`, `BANNER_KINDS`, `BANNER_COLORS`, `PLANTER_KINDS`, `FLOWER_COLORS`, `ISLE_KINDS`), `CHEST_UPGRADES` (`none, maxHp, maxMp, attack`), `OBJECT_CATEGORIES` (… `Markers`, `Combat`, `Sky`) and `SPAWN_MARKER` (`{ label: 'Player start', glyph: '★', color: '#7fe3ff', radius: 0.35 }`; the spawn lives in `level.spawn`, not in `objects`).

### 4.2 Helpers

| Function | Description |
| --- | --- |
| `createObject(type, x, z, overrides = {})` | A new object with `id: ''` and keys in canonical order: `id, type`, the position, then the defaults, deep-merged with `overrides`. A line defaults to 2 units east; a rect is 4×4 around (x, z). It throws `Unknown object type "t"` for any type that is not one of `OBJECT_TYPES`' own keys (`Object.prototype` names included). |
| `normalizeObject(o, report?)` | Cleans the object's `textKeys` by its type's translatable fields (`TEXT_KEY_FIELDS`, ContentKeys.js `cleanTextKeysOf`): malformed, inherited and unknown keys and the keys of a field the object does not hold are dropped, lower-case GUIDs upper-cased, key lists cut to their field's length; `report` (`{ textKeys, upcased }`) counts them for `normalizeLevel`'s warnings. Throws `Unknown object type "t"` like `createObject` (a guard: `normalizeLevel` and the editor's paste drop such objects first). First drops every value `String()` cannot convert, at any depth (`stripUnconvertible`, LVL-18 — so the default fills it). Fills missing defaults (the object's own keys keep their order and missing ones are appended; nested plain objects such as `opts` are filled the same way), coerces position numbers (a line's missing end defaults to 2 units east, a rect's to 4 × 4), swaps inverted rect bounds, makes `rotation` numeric (when the type has a `rotation` default or the object has one) and `id` a string. For `npc` and `critters` it converts the legacy **absolute** `talkPoint` / `bounds` / `spots` to the **relative** `talkOffset` / `area` / `spotOffsets`, so they move with the object. |
| `getField(obj, key)` / `setField(obj, key, value)` | Dotted-path read and write (`setField` creates objects, or arrays for numeric parts). |
| `objectCenter(obj)` | Point, line midpoint or rect centre. |
| `objectBounds(obj)` | Approximate rotated XZ bounds for picking, selection and 2D drawing. Houses and stalls use width × depth; bridges are padded by half their width; a crag its `width`, a fire and debris their `size`; the sky city's (2026-10-28, each number read with `optNum` in the catalog's range) a cathedral or a villa its `width` × `depth`, an arcade its `length` × `depth`, a planter its `width`, the round ones (`spire`, `pavilion`, `floatingIsle`, `runeCircle`, `halo`, `lightBeam`) their `radius`. A cathedral's portal steps reach ≈ 0.94 u beyond `depth / 2` at local +Z, outside these bounds. |
| `hitTestObject(obj, x, z, tolerance = 0.25)` | Picking: segment distance for lines, bounds otherwise. |
| `parseDialogueText(text)` / `dialogueToText(dialogue)` | Editor text ↔ the `dialogue` array (syntax below the table). |
| `mergeDialogueText(dialogue, text)`, `mergeLinesText(lines, text)`, `mergePagesText(pages, text, pageText, parse)` | Apply a text edit so pages the edit did not touch are kept exactly (extra keys, padding), which keeps saves byte-stable. |
| `linesToText(arr)` / `textToLines(text)` | `lines` / `text` fields (one paragraph per page) ↔ text. |
| `critterYard(g)` | A critter group's explicit yard in world coordinates (relative `area`, or legacy `bounds`), or `null`. |
| `critterStartPoints(g, isWalkable = null)` | The start position of each animal, **exactly as the game picks them** ([`src/game/Critters.js`](../../../src/game/Critters.js)): `count` (0–16; the number of spots when `count` is blank) animals, the first ones on the exact spots (`spotOffsets`, or legacy `spots`), the rest scattered over the yard (or the `radius` square) with a seeded `RNG` (`seed`, default a hash of the id), with up to 6 tries onto ground `isWalkable` accepts. A group of one without spots starts at the object's point. The game starts its animals there (`Critters._spawnGroup` calls it with `tileMap.isWalkable`, since 2026-10-07 — before, it had its own copy) and the editor draws them. |
| `isSetpieceType(type)` | Whether `type` is one of the catalog's own keys with `setpiece: true` (any string; an unknown type is not). The generators' coverage checks use it (2026-10-15). |
| `enemyStartPoints(g, isWalkable = null)` | The same algorithm for an `enemy` group (copied, not shared): `count` 0–8 (a boss group — `golem`, `dragon`: `ENEMY_INFO[kind].boss` — 0–1), the relative `spotOffsets` first, then a seeded scatter over the relative `area` (else the `radius` square) with `RNG(seed ?? hashString('enemy:' + id))`. Used by the game, the editor's previews and the generators (fliers: the caller's test also accepts water). |
| `isCombatType(type)` / `levelHasCombat(level)` | `OBJECT_TYPES[type]?.combat`; combat is on when `environment.combat === true`, or the key is not `false` and the level has an `enemy` object ([COMBAT.md §3](../../contracts/COMBAT.md#3-enabling-combat-per-level)). |

**Dialogue text syntax** (the inspector's text form of `dialogue`):

- Pages are separated by blank lines.
- A page that ends in a bracket group containing a vertical bar is a choice page. For example `Tea? [Yes | No]`, or `Okay? [Okay |]` for a single choice (the game shows it as a one-item choice list). `dialogueToText` leaves blank choices out.
- `\[`, `\]`, `\|` and `\\` are literal characters, so any page survives text → parse → text unchanged.
- `{word}` renders the word in gold in the game's dialog box.

```js
parseDialogueText('Hello!\n\nTea? [Yes | No]\n\nOk? [Okay |]');
// → ['Hello!', { text: 'Tea?', choices: ['Yes', 'No'] }, { text: 'Ok?', choices: ['Okay'] }]
```

---

## 5. `ObjectBuilder.js`

### 5.1 `buildLevelTerrain`

```js
buildLevelTerrain(level, { textures, chunkSize = 32, tileMapOptions = {}, deferShore = false })
  // → { tileMap, water /* Water | null */, object /* Group 'terrain:<name>' */, dispose() }
```

This builds a `TileMap` from `toTileMapInput(level)` (with `chunkSize` and any `tileMapOptions`). When any tile's legend entry has `water`, it also builds a `Water` with `flow` from `level.water.flow ?? [0, 0.45]`, `reflect ?? 0.2`, `neutral ?? 0.2`, `glint: waterGlint(level)` and `deferShore`. With `deferShore` the caller adds the colliders that stand in water, then calls `water.refresh()` or `refreshAsync()` before the first render. The game does this; see [world.md §6](world.md#6-how-the-game-wires-a-levels-world).

`* buildLevelTerrainSteps(level, opts)` is the same as a step generator ([`src/engine/utils/steps.js`](../../../src/engine/utils/steps.js)): the TileMap is made with `deferBuild: true` and its `buildSteps()` run step by step (a step per tile, per tile's fringes, per mesh), then the water; `buildLevelTerrain` runs it to its end. The game's `World.buildSteps` uses it — in one go, or for a campaign's next level built ahead in time slices (KNOWN_ISSUES CMP-01).

`waterGlint(level)` returns `level.water.glint` as a non-negative number, or 1 when it is missing or invalid.

On a sky level (`skyOf(level.environment)`, 2026-10-28) `buildLevelTerrainSteps` passes the TileMap
option `edgeAO` — the level's finite `sky.edgeAO` clamped to 0–1, else `SKY_EDGE_AO` (0.62) —
before the caller's `tileMapOptions`, which still win: the island rims' edge faces start from a
lighter occlusion floor at `baseY`, so the rock runs on into its underside
([world.md §2.2](world.md#22-constructor-options)). The option comes from the level itself, so the
game's terrain and the editor's agree; every other level passes nothing and builds as before.

### 5.2 `LevelObjectBuilder`

```js
const builder = new LevelObjectBuilder({ textures, seed = 42, factory = null });
const built = builder.build(obj, tileMap);   // BuiltObject | null
LevelObjectBuilder.isBuildable(type);        // OBJECT_TYPES[type]?.kind === 'prop'
builder.factory;                             // the PropFactory (own one unless passed in)
builder.dispose();                           // disposes the factory only if it created it
```

`build()` returns `null` for actors and markers (`npc`, `critters`, `enemy`, `skyDragon`, `emitter`, `region`, the campaign and story markers, a `vista`): the game and the editor handle those. The `default` branch returns that `null` through a cast to `NullForNonProp<typeof obj.type>` ([`types.d.ts`](../../../src/engine/level/types.d.ts)), which only non-prop types satisfy: a catalog prop type without a `case` fails `npm run typecheck` (it would build nothing at run time — KNOWN_ISSUES PROP-10). `enemy` has an explicit `case` that builds nothing: its creatures are spawned by the combat system (and previewed by the editor's `ActorPreview`). For props it samples ground heights from `tileMap.getHeight` and calls the factory with `opts = { ...obj.opts, id: obj.id }`, adding `rotation: obj.rotation` for rotatable types.

| Type | Special handling |
| --- | --- |
| `house`, `windmill`, `well`, `marketStall`, `lamppost`, `campfire`, `bench`, `barrel`, `crate`, `crateStack`, `flowerbox`, `signpost`, `rock`, `haystack`, `chest`, `waystone`, the furniture, the set pieces `fire`, `debris`, `crag` (2026-10-15), Evermere's `belfry`, `monument`, `smithy` (2026-10-22; the season kit's builders), and the sky city's `cathedral`, `spire`, `pavilion`, `arcade`, `villa`, `halo`, `skyCrystal`, `runeCircle`, `lightBeam`, `skyStatue`, `skyBanner`, `planter`, `floatingIsle` (2026-10-28; the sky kit's builders — over the void `groundY` is the map's `baseY`, so the floating ones stand at their `opts.y`, else `groundY + opts.lift`) | `factory[type](x, groundY, z, opts)`. A chest's / waystone's `propResult.controls` are the prop's handles (`open()` / `setAttuned(on)`), which `World` hands to the game with the interactable. For a house an empty `upperWall` is dropped (so the upper walls take `wall`), and its light descriptors are removed **unless `obj.light` is true** (the catalog default is `false`) — all but its fire light: a burning house's descriptor with `fire: true` is kept whatever `light` says. `rock`, `haystack` and `fire` are not rotatable: their yaw comes from the seeded RNG. |
| `tree` | Not rotatable (its yaw comes from the seeded RNG). `collider: false` removes the trunk collider. |
| `wallTorch` | Ground is sampled 0.6 units in front of the wall (local +Z); `y = ground + (obj.dy ?? 2.1)`. |
| `light` | No geometry: an empty `Group` at `ground + (dy ?? 1.5)` with one descriptor from the object's `color ('#ffb46b')`, `intensity (8)`, `distance (8)`, `flicker (0.2)` and `nightOnly (true)`. |
| `fence` | Ground height at the midpoint. The anchor is the midpoint. `opts.style: 'balustrade'` is routed by `PropFactory.fence` (the sky kit's marble balustrade, the fence's colliders). |
| `garland` | A line like the fence: `f.garland(x0, z0, x1, z1, groundAtMidpoint, opts)`; the anchor is the midpoint. |
| `skyDragon` | Not a prop (`kind: 'actor'`): `build()` returns `null`; the combat system flies it. |
| `ship` | Afloat: `f.ship(x, tileMap.getWaterSurface(x, z) ?? groundY, z, opts)` — the water surface where there is water, else the ground. Its `walkRects` are the deck's (they move with the hull: [world.md](world.md#42-factory-methods)). |
| `bridge` | `deckY = obj.deckY ?? bridgeDeckHeight(tileMap, obj)`. `opts.style: 'viaduct'` is routed by `PropFactory.bridge` (the sky kit's viaduct, with exactly the wooden bridge's walk rects and rail colliders). |
| `waterfall` | `buildWaterfall(tileMap, obj)`: `top` and `bottom` are sampled half a tile upstream and downstream (water surface, else ground), `bottom` is capped at `top − 0.05`, and `mist` emitters are returned. With a finite `drop` (2026-10-28) a **fall into the void** instead: `needSkyKit('a fall into the void').buildSkyFall(f, x, z, top, drop, { width, facing, seed, id })`, `top = waterfallTop(tileMap, obj)` (the sample `buildWaterfall` takes), `drop` clamped to 1–120 (the file keeps its raw value); the result has the waterfall case's shape (no lights, the fall's own emitters, `waterfall` the fall) and its anchor is the curtain's bottom, `(x, top − drop, z)`. No pool, no splash. |

**`BuiltObject`**: `{ object, colliders, walkRects, lights, emissives, emitters, update, interact, anchor, source, propResult, dispose }`
(`interact` is the prop's `{ position, radius, id, lookSpan? }`, passed through — `lookSpan` only for houses).

- Every light descriptor gets `tag: '<type>:<id>'` and `priority: LIGHT_PRIORITY[type] ?? 3` — a descriptor marked `fire: true` (a burning house's) `LIGHT_PRIORITY.fire` (0) instead.
- `object.userData.levelObjectId` is the object id (the editor picks by it).
- `propResult` is the raw `PropResult` for `PropFactory.mergeStatic`. It is `null` for `light` and `waterfall`.
- `anchor` is a representative world point at ground level (the waterfall's anchor is its foot; a fall into the void's, the curtain's bottom).

**`LIGHT_PRIORITY`** = `{ campfire: 0, hearth: 0, fire: 0, smithy: 0, wallTorch: 1, light: 1, monument: 1, lamppost: 2, belfry: 2, cathedral: 2, house: 3 }` (lower is kept first; `fire` added 2026-10-15; `smithy` — the forge —, `monument` — a brazier — and `belfry` — a lighthouse or a chamber lamp — 2026-10-22; a brazier's and the forge's descriptors also carry `fire: true`, so they rank as fires; `cathedral` — its two portal lamps — 2026-10-28; the sky city's other lamps, a viaduct's and a tall obelisk crystal's, rank as any other type, 3). The game sorts descriptors by priority, then by level order, and hands them to [`LightPool`](lighting.md#4-lightpool-sharing-12-lights): with 12 or fewer each gets a permanent light, and with more the 12 lights are shared around the camera.

### 5.3 Other helpers

| Function | Description |
| --- | --- |
| `bridgeDeckHeight(tileMap, obj)` | The ground height half a unit outside the **start** point (x0, z0), on the side away from the span. When that spot is not dry ground (water, void or off the map), the same test half a unit outside the end point is used instead; the JSDoc's "the higher of both banks" is not what the code does. The result is raised to at least the highest water surface under the span (ends, quarter points, middle) + 0.1. With no bank at either end it is that water surface + 0.3, or the ground at the start. |
| `buildWaterfall(tileMap, obj)` | See the table above. It returns the `createWaterfall` result with `top` and `bottom` added. |
| `waterfallTop(tileMap, obj)` | *(2026-10-28)* The upper surface of a waterfall: the water surface, else the ground, half a tile upstream of `(x, z)` — where `buildWaterfall` and a fall into the void start. `World` puts a fall into the void's roar there (its lip). |
| `SKY_EDGE_AO` | *(2026-10-28)* `0.62`: a sky level's edge-face occlusion floor without `sky.edgeAO` (§5.1). |
| `computeCameraBounds(level, margin = 3)` | The bounding rect of the walkable tiles (legend entry not void, not water, not `walkable: false`) shrunk by `margin` on each side (never inverted: it collapses to the centre), for `CameraRig.bounds`. Without walkable tiles it returns the whole map. |
| `waterGlint(level)` | See §5.1. |

**The bridge step rule.** The first walk rect of an arched deck sits `arch · sin(π / 2n)` above the deck height (n = `max(2, round(L / 0.5))` segments; see [world.md › bridge](world.md#42-factory-methods)). From a bank one level (0.5) below the deck the step is `0.5 + arch · sin(π / 2n)`, which is more than `maxStep` 0.55 on short or strongly arched bridges, so the player cannot get on or off there. The editor's Level › Check for problems lists every bridge end whose first plank is more than 0.55 above or below the bank beyond it (`bridgeStepIssues` in [`EditorApp.js`](../../../src/editor/EditorApp.js)).

---

## 6. `LevelStorage.js`

Every load goes through `parseLevel`, so all sources are normalised and repaired the same way.

| Function | Description |
| --- | --- |
| `slugify(name)` | Display name → safe slot/file name: `'My Village!'` → `'my-village'`, at most 60 characters. A name with no Latin letters or digits gets a stable `level-<hash6>` (for example `'村の広場'` → `'level-fue3hd'`). A blank name is `'untitled'`. Windows device names get a suffix (`'con'` → `'con-level'`). |
| `RESERVED_FILE_NAMES` | `/^(con\|prn\|aux\|nul\|com[0-9]\|lpt[0-9])$/` |
| `PLAYTEST_SLOT` | `'__playtest__'`: the editor's play-test slot (never slugified, hidden from `listLocalLevels`). |
| `listLocalLevels()` | `[{ slot, name, savedAt, width, depth }]`, newest first, from the index key `luminati.levels`. |
| `saveLocalLevel(slot, level)` → slot | Slugifies the slot (except `PLAYTEST_SLOT`), writes `serializeLevel(level)` to `luminati.level.<slot>` and updates the index. It **throws** when storage is full or unavailable. |
| `loadLocalLevel(slot)` → `{ level, warnings }` or `null` | Reads the slot as given (no slugify), so `__autosave__` and `__recovered_*__` editor slots load too. |
| `deleteLocalLevel(slot)` | Removes the slot and its index entry. |
| `levelsApi(campaign?)` → string | The level API folder under the site's base: `${BASE_URL}api/levels`, or `${BASE_URL}api/campaigns/<c>/levels` (`BASE_URL` is `/` on the dev server, `/project/` under `--base=/project/`). Every project-API call below goes there (and the editor's `_readProjectFile`); nothing uses a path from the site root. |
| `hasProjectApi()` → Promise&lt;boolean&gt; | True when `GET ${BASE_URL}api/levels` answers JSON, which only happens under `npm run dev`. |
| `listProjectLevels({ campaign }?)` | `[{ name, file, title, size, modified }]` from `public/levels/` — or a campaign's `levels/` (dev server). |
| `listProjectCampaigns()` | `[{ name, title, file, levels }]`: every campaign folder with its levels (`GET ${BASE_URL}api/campaigns`). |
| `saveProjectLevel(name, level, { campaign }?)` → file | `PUT <levelsApi(campaign)>/<slug>` with the serialised JSON. It throws with the server's `{ error }` message. |
| `deleteProjectLevel(name, { campaign }?)` | `DELETE` of the same route. |
| `loadProjectLevel(name, { campaign }?)` → `{ level, warnings }` | Fetches `${BASE_URL}levels/<slug>.json` — or `campaigns/<c>/levels/<slug>.json` — (works in dev **and** production builds, because `public/` is copied to `dist/`). It rejects HTML answers, since dev servers answer unknown paths with `index.html`. |
| `projectLevelPath(name, { campaign }?)` | `levels/<slug>.json` or `campaigns/<c>/levels/<slug>.json`. |
| `downloadLevel(level, filename = '<slug>.level.json')` | Browser download. |
| `readLevelFile(file)` / `openLevelFileDialog()` | From a `File`, or through a file picker (`accept=".json,application/json"`; the result gets `fileName`). The picker promise resolves `null` when the picker is dismissed (the input's `cancel` event) or a `change` event arrives without a file. |
| `resolveLevelFromURL(search = location.search)` → `{ level, warnings, source }` or `null` | `?level=local:<slot>` loads browser storage (it throws if the slot is empty). `?level=<name>` loads `public/levels/<name>.json`. With no `level` parameter it returns `null`, and [`src/main.js`](../../../src/main.js) then loads `emberfall`. |

The server side (`GET/PUT/DELETE /api/levels[/name]` and `/api/campaigns/<c>/levels[/name]` — mounted under the dev server's base: `/project/api/…` under `npm run dev -- --base=/project/`, nothing at the site root then —, name rule `^[a-z0-9][a-z0-9-]{0,59}$`, 4 MB limit, atomic write through `<name>.json.tmp`) is [`tools/vite-level-api.js`](../../../tools/vite-level-api.js), registered in [`vite.config.js`](../../../vite.config.js). It is documented in [LEVEL_STORAGE_API.md](../../specs/LEVEL_STORAGE_API.md).

`src/main.js` also exposes `window.__luminati.playLocal(level, slot = 'test', query = 'autostart=1')` for tests. It normalises any partial level, saves it to a browser slot and reloads the page onto it. See [AUTOMATION_API.md](../../specs/AUTOMATION_API.md).

---

## 7. `LevelMap.js`

```js
const map = renderLevelMap(level, { pixelsPerTile });   // → { canvas, pixelsPerTile, width, depth }
// world (x, z) ↦ canvas (x · pixelsPerTile, z · pixelsPerTile)
```

It paints the level once into a `<canvas>` from level data only (no WebGL). The default `pixelsPerTile` is `round(min(12, max(4, 768 / max(width, depth))))`, and an explicit value is rounded and kept at 2 or more: 12 for Emberfall (48 × 40) and 6 for Starfall Vale (128 × 128).

- **Tiles:** `TILE_TYPES` colours. A custom character, or a built-in one whose legend entry differs from the default, takes the colour of the built-in tile with the same `top` texture (water is `#3b7fa6`, anything else `#6f8a55`). Void tiles are transparent.
- **Relief:** brighter with height and lit from the north-west, with dark cliff bands on south drops and shaded east/west drops.
- **Water:** ripple dither and light shore pixels.
- **Forest:** `T` tiles as tree crowns.
- **Wash:** a warm parchment wash with grain.
- **Objects:** fences and bridges first, then trees (in their kind's crown colour, `TREE_COLORS`: the arid kinds too), rocks, haystacks and crags (a disc of the stone's colour, `STONE_COLORS`, sized by `width`), then houses and windmills in their roof colours (`roof_terracotta`, `roof_charred` too), market stalls, wells, campfires, treasure chests (gold squares, turned with the chest, at least 3 px) and waystones (cyan diamonds with a pale core). `LEVEL_MAP_TYPES` lists these types (keep it in step; `crag` added 2026-10-15; `belfry` and `ship` 2026-10-22): a live story group without one of them changes nothing on the painted map (`World.applyStory` → `mapChanged`). *The Bells of Evermere*'s (2026-10-22): a belfry is a 2.2 × 2.2 slate square, a ship a 2.4 × 6.5 hull-brown rect; `TREE_COLORS` has the five season kinds, `STONE_COLORS` `ice` (`#8fd6ea`).
- **Arid tops** (2026-10-15): the arid textures have no `TILE_TYPES` of their own, so `ARID_TOP_COLORS` gives each a flat colour (merged into the top-texture colours a custom legend character takes).
- **Season tops** (2026-10-22): likewise, from `registerTopColors` as the season kit loads (`props/SeasonTrees.js`: `spring_grass` `#6ea648`, `blossom_grass`, `autumn_grass`, `stubble`, `fallen_leaves`, `limestone`, `cove_sand`, `slate_cobble`, `frost_cobble`, `snow_top` `#dce6f2`, `snow_path`, `ice_top` `#8ec6da`); before it loads a legend naming them takes the default colour.
- **Sky tops** (2026-10-28): the sky kit's `assembleSkyKit` registers `sky_paving` `#e6dfd0`, `sky_plaza` `#ece6d8` and `sky_inlay` `#e4cd8c` (and the minimap's classes for them). The sky city's buildings are in `LEVEL_MAP_TYPES` (the cathedral, spires, pavilions, arcades, villas): painted as white marble footprints edged in gold (`SKY_MARBLE`, `SKY_EDGE`; a gold mark on the cathedral's central spire, a pavilion's dome and a tower's tip); a viaduct's deck and a balustrade are drawn in marble, a stall under `sky_awning` in blue. The magic props are not painted.

The game passes the result to `ui.minimap.setMap(map, { view: 34 })` and `ui.worldMap.setMap(map, { title, subtitle, regions })` ([ui.md §7](ui.md#7-minimap-and-worldmap)).

---

## 8. Extension points

| You want to… | Touch |
| --- | --- |
| **A new object type** | 1. `OBJECT_TYPES` entry (category, placement, kind, defaults, inspector `fields`); optional fields without a default go into `ObjectExtras` in `types.d.ts`. 2. For a prop: a `PropFactory` method ([world.md §7](world.md#7-extension-points)) and a `case` in `LevelObjectBuilder.build` (`npm run typecheck` fails without either). For an actor or marker: the game (`src/game/Game.js` / `World.js`) and the editor previews. 3. If it has absolute positions, teach `shiftLevelContent` to move them. 4. Optionally draw it in `LevelMap`. 5. Document it in [OBJECT_CATALOG.md](../../specs/OBJECT_CATALOG.md). A campaign's own type (or kind, stone, tree kind, effect, weather, behaviour) — or a level kit's, as the sky city's: its name in `Owners.js` `OWNED` and `owner` in its catalog entry, so only that generator has to cover it; code that routes the name to a kit compares its owner by value (gotcha 11). |
| **A new optional field** | Declare it optional in `types.d.ts` (`LevelEnvironment`, `LevelWater` or `ObjectExtras`). Read it with a default where it is consumed. `normalizeLevel` / `normalizeObject` keep unknown keys, so older files stay valid and saves stay byte-stable. **Never write a default into a file that did not have it** (the editor's Level settings follows this rule). Changes must be additive (contract rule). |
| **A new top-level field** | It survives as an "unknown" key (written after `objects`). Add it to the module-private `KNOWN_KEYS` set and to the `serializeLevel` key list only if it must sit in the header, and remember that changes the byte layout of existing files. `textKeys` is the model of a known field that keeps an unknown field's place: in `KNOWN_KEYS` (so it is cleaned), written among the unknown fields in the file's order (so files written before it stay byte for byte). |
| **A new translatable text** | An object field: `i18n: true` in the catalog and its kind in `TEXT_KEY_FIELDS` (ContentKeys.js; `npm run keys:test` fails until both agree), so its keys are cleaned here and carried by the editor and the generators; a level-root text: `LEVEL_TEXT_FIELDS`. [TASK_PLAYBOOKS §27](../../ai/TASK_PLAYBOOKS.md#27-add-a-display-site-or-a-translatable-field). |
| **A new built-in tile** | Append to `TILE_TYPES` (a new character, a legend def using existing textures). New levels get it through `defaultLegend()`, and existing levels gain it at load through the legend merge. Because the merged legend is written back, the next save of every existing level gains one legend line: regenerate or re-save the shipped levels in the same change. |
| **A new storage backend** | Build it on `serializeLevel` / `parseLevel` so the normalisation and the byte layout are shared. |

---

## 9. Examples

Build and round-trip a level in Node (this sequence was run against the current code; the round trip prints `true`):

```js
import { createEmptyLevel, addObject, serializeLevel, parseLevel, validateLevel, setTile, setHeightLevel }
  from '../src/engine/level/LevelFormat.js';

const level = createEmptyLevel({ name: 'Test', width: 16, depth: 12 });   // 2-tile forest border
setTile(level, 8, 8, '~'); setHeightLevel(level, 8, 8, 1);                 // a one-tile pond
const house = addObject(level, 'house', 8, 5, { opts: { roof: 'roof_blue' } });   // id 'house_1'
addObject(level, 'npc', 5.5, 7.5, { name: 'Mira', dialogue: ['Hi!', { text: 'Tea?', choices: ['Yes', 'No'] }] });

const text = serializeLevel(level);
const { level: again, warnings } = parseLevel(text);
console.log(serializeLevel(again) === text, warnings, validateLevel(again));   // true [] []
```

Build a level's 3D content without the game (the pattern of [`sandbox/level_builder.html`](../../../sandbox/level_builder.html); this needs a browser, and was run there against the current code with a house and a lamppost: the house returned no light descriptor because `light` is `false`, the lamppost one with `priority` 2 and `tag` `'lamppost:lamppost_1'`):

```js
import { TextureLibrary } from '../src/engine/pixel/Textures.js';
import { buildLevelTerrain, LevelObjectBuilder } from '../src/engine/level/ObjectBuilder.js';

const textures = new TextureLibrary({ seed: 1337 });
const terrain = buildLevelTerrain(level, { textures });
scene.add(terrain.object);
const builder = new LevelObjectBuilder({ textures });
for (const obj of level.objects) {
  const b = builder.build(obj, terrain.tileMap);
  if (!b) continue;                                    // npc / critters / emitter / region
  scene.add(b.object);
  b.colliders.forEach((c) => terrain.tileMap.addCollider(c));
  b.walkRects.forEach((r) => terrain.tileMap.addWalkSurface(r));
}
terrain.water?.refresh();                              // colliders in the water shape the shore
```

Open a generated level in the real game from a test page:

```js
import { saveLocalLevel } from '../src/engine/level/LevelStorage.js';
const slot = saveLocalLevel('my-test', level);          // → 'my-test'
location.href = new URL(`../game.html?level=local:${slot}&autostart=1`, location.href).href;   // from sandbox/
```

---

## 10. Gotchas

1. **Don't hand-edit generated levels.** `starfall-vale.json` comes from [`tools/make-starfall-vale.mjs`](../../../tools/make-starfall-vale.mjs) and `sample-hamlet.json` from [`tools/make-sample-hamlet.mjs`](../../../tools/make-sample-hamlet.mjs). Edit the generator and re-run it. **Never touch `public/levels/untitled.json`** (a local editor save, not a shipped level).
2. **Byte stability is a feature.** Don't reorder keys, pretty-print differently or add defaults on save. A no-op load and save must leave `git diff` empty.
3. **`normalizeLevel` repairs silently apart from warnings.** Unknown tile characters become grass and unknown object types are dropped. "Unknown" means not an **own** key of the table: look names from level data up with `isOwnKey` / `ownValue` ([`src/engine/utils/own.js`](../../../src/engine/utils/own.js)), never `TABLE[name]`, which finds `Object.prototype` members such as `"constructor"` (KNOWN_ISSUES LVL-17). Show `warnings` to users (the editor does) and treat them as failures in generators (the Starfall generator requires zero warnings).
4. **`validateLevel` is minimal.** It checks shape and spawn only. Reachability, bridge steps and the like are checked by the editor's Level › Check for problems and by the generators' own validation.
5. **Heights are levels, not world units.** World y = level × 0.5. A stairs tile joins L to L + 1. A one-level ledge is walkable, and blocking cliffs need two or more levels ([world.md §2.4](world.md#24-movement-and-colliders)).
6. **`saveLocalLevel` slugifies the slot** (except `__playtest__`). Use the returned slot.
7. **`loadProjectLevel` slugifies the name too.** `?level=My Village` loads `my-village.json`.
8. **House lanterns are opt-in per object** (`obj.light`): without it the builder drops the house's light descriptor. The window glow (emissive) is always there.
9. **`LevelObjectBuilder.dispose()` keeps a shared factory.** It only disposes the factory it created.
10. **The editor preview uses the game's point-light pool** — the engine [`LightPool`](lighting.md#4-lightpool-sharing-12-lights) with `fixed: true` (always 12 lights) and the same `sanitizeLightDescriptors` list — so it lights the same lamps as the game for the same view — including the weather's overcast `nightDayIntensity`, which the preview applies through the game's `WeatherLook.js` since 2026-09-27.
11. **An owner is not a kit.** `ownerOf(family, name)` is truthy for every owner (`evermere`, `skycity`), so a test that sends a name to a kit compares it with that kit's owner — `=== 'evermere'` in `SeasonKit.js`, `SetPieceKit.js` and `PropFactory.rock` / `crag`, `=== SKY_OWNER` (`'skycity'`) in `SkyKit.js` — or the next owner's names land in the wrong kit (the sky city's types would have loaded the season kit).

---

## 11. Sandbox pages and checks

| Page / tool | Use |
| --- | --- |
| [`sandbox/level_builder.html`](../../../sandbox/level_builder.html) | Places every catalog type except `waterfall` and `region` on a 24×18 test level (with a river and a raised block) and builds it. `window.__smoke = { built, objects, tTerrain, tAll, lights, rebuildMs }`. |
| [`sandbox/game_levels.html`](../../../sandbox/game_levels.html) | Level cases saved to browser storage and opened in the real game, like the play-test. `?case=tiny\|bare\|wetspawn\|stormnight\|everything\|hamlet\|moved\|hostile`. `window.__levelCases`. `hostile` puts `Object.prototype` names and `{"toString": 1}` values into every field that is looked up or converted; [`game_levels.hostile.json`](../../../sandbox/game_levels.hostile.json) checks it in the game and the editor (exact warning lists). |
| `node tools/make-starfall-vale.mjs [--out=…] [--ascii] [--quiet] [--force]` | Regenerates the 128×128 showcase deterministically. It refuses to write when any warning, validation error or check fails; `--force` writes anyway for inspection but still exits with code 1 (see [LEVEL_DESIGN_GUIDE.md](../../design/LEVEL_DESIGN_GUIDE.md), [starfall-vale.md](../../design/levels/starfall-vale.md)). |
| `node tools/make-sample-hamlet.mjs [--out=…] [--check]` | Regenerates the small sample hamlet (deterministic, byte for byte). `--out` writes elsewhere; `--check` writes nothing and exits 1 unless `public/levels/sample-hamlet.json` (or the `--out` file) matches. |
| `node tools/make-cinderwatch-pass.mjs [--out=…] [--check] [--ascii] [--quiet] [--force]` | Regenerates the 96 × 120 combat demo level ([cinderwatch-pass.md](../../design/levels/cinderwatch-pass.md)) with the 18 validation rules of COMBAT.md §15.5, rule 19 (zone separation) and its combat `coverage()`. Built on the shared generator helpers of [`tools/lib/levelgen.mjs`](../../../tools/lib/levelgen.mjs) (grid stamps, placer with approximate colliders, walk BFS and route Dijkstra, the crown / roof / terrain view-ray model at any yaw and pitch, scatter, `canonicalObject`). |

| `node tools/make-bells-of-evermere.mjs [--out=…] [--check] [--force] [--quiet] [--notes] [--ascii=<level>]` | Regenerates *The Bells of Evermere* (`public/campaigns/bells-of-evermere/`: `campaign.json`, the eight level files with the spring variant, `story/main.json` and the `.story` files) from one module per level in [`tools/evermere/`](../../../tools/evermere/) (the module API at the top of `common.mjs`). Vanquish's build tail (normalise, key, strict `checkLevel` in every story state, `coverage()` of every name `Owners.js` gives it, `checkCampaign`); `--check` writes nothing ([bells-of-evermere.md](../../design/campaigns/bells-of-evermere.md)). |
| `node tools/make-aurelis.mjs [--out=…] [--check] [--force] [--ascii] [--quiet] [--strict]` | *(2026-10-28)* Regenerates the 128 × 128 sky city *Aurelis — The City Above the Clouds* (`public/levels/aurelis.json`, [aurelis.md](../../design/levels/aurelis.md)) deterministically on the shared generator helpers: normalise (0 warnings), key, validate, `checkLevel` with its own routes (the sky rules of `tools/lib/levelcheck.mjs`: void under bridges, falls into the void, floating props), `coverage()` of every name `Owners.js` gives `skycity` and of every kind, colour and extension of the sky types, the round trip; `--check` writes nothing and exits 1 unless the file matches byte for byte; `--strict` makes the composition rules errors. |

`sandbox/level_builder.html` imports the season kit's parts (`SeasonKitParts.js`) beside the set-piece
kit's, so it builds Evermere's four types too; since 2026-10-28 it also awaits `loadSkyKit()`, so it
builds the sky city's thirteen props. `sandbox/game_levels.html?case=everything` places the sky
types too (at compact sizes), a balustrade, a viaduct, a fall into the void and a vista.

```bash
npm run check -- --page=sandbox/level_builder.html --out=level_builder --wait=3000 --fps=0
npm run check -- --page=sandbox/game_levels.html --query=case=everything --out=case_everything
npm run check -- --page=sandbox/game_levels.html --query=case=hostile --out=case_hostile --fps=0 --script=sandbox/game_levels.hostile.json
npm run check -- --page=game.html --query="level=brightwater-crossing&autostart=1" --out=bw
```

---

## 12. History and decisions

- **Phase 3 (level editor).** The orchestrator wrote `LevelFormat`, `ObjectCatalog`, `ObjectBuilder`, `LevelStorage`, the dev-server API and the contract ([contracts/LEVEL_EDITOR.md](../../contracts/LEVEL_EDITOR.md)). The former hand-written Emberfall map was converted once to `public/levels/emberfall.json` by a one-off converter (removed since), and the game now builds **only** from level data. The later review and fix rounds (editor reviewers drove the UI with real mouse input) added the byte-stability guarantees (object key order, merge-preserving dialogue edits, unknown fields kept), the `'spawn'` id reservation, `level-<hash>` slugs for non-Latin names and the Windows device-name protection.
- **Relative offsets.** NPC talk points, chase areas and critter yards/spots became relative to their object (`talkOffset`, `area`, `spotOffsets`), so they move with it in the editor. The legacy absolute forms are still read and are converted at load.
- **Phase 4 (Starfall Vale).** Added `LevelMap`, `waterGlint`, sharing of the `LIGHT_PRIORITY`-ranked light descriptors through `LightPool`, the bridge step check and the environment fields `forest`, `fogScale` and `minimap` (read by the game; see [LEVEL_FORMAT.md](../../specs/LEVEL_FORMAT.md)).
- **Combat (2026-09-28).** The catalog gained the `Combat` category with `enemy`, `chest` and `waystone` (`combat: true`), `ENEMY_KINDS`, `ENEMY_INFO`, `CHEST_UPGRADES`, the `drillmaster` script, `enemyStartPoints`, `isCombatType`, `levelHasCombat` and the optional `environment.combat`; `LevelObjectBuilder` builds chests and waystones (and documents `enemy` as geometry-free); `LevelMap` marks chests and waystones; the combat demo level Cinderwatch Pass is generated by `tools/make-cinderwatch-pass.mjs` ([COMBAT.md](../../contracts/COMBAT.md) §14–§15).
- **Vanquish the Evil Dragon (2026-10-15, [DRAGON_CAMPAIGN.md](../../contracts/DRAGON_CAMPAIGN.md) §5).** All additive and absent by default: the catalog's `setpiece` flag (`isSetpieceType`) and its types `fire`, `debris`, `crag`, `garland`, `skyDragon`; the arid walls, roofs and tree kinds; the set-piece behaviours and enemy kinds; the house's `ruin` / `burning` / `flatRoof`, a tree's `charred`, a rock's `stone`, an enemy group's `besiege` / `swarm` (in `ObjectExtras`); the environment's `climate`, `respawn` and `soundtrack` (checked by `normalizeLevel`); `LIGHT_PRIORITY.fire` and the fire lights a house keeps; the set-piece types in `LIVE_STORY_TYPES`; the story commands of the set-piece direction (`StoryScript.js`) and the `pose` checks (`StoryChecks.js`); `LevelMap`'s crags and arid colours. The shipped levels load and save byte for byte as before (no new default), and the generators' `coverage()` skip the set-piece types, which the campaign's own generator covers.
- **The Bells of Evermere (2026-10-22, [EVERMERE_CAMPAIGN.md](../../contracts/EVERMERE_CAMPAIGN.md) §5).** The foundation wrote every new name before the packages began, so each package built on names that already ran (stubs): `Owners.js` (a campaign owns its names; `owner` beside `setpiece` instead of a flag per campaign — Starfall's, Cinderwatch's, the interiors' and Vanquish's `coverage()` skip owned names, `ownerOf`, and wrote the same bytes), the types `belfry`, `ship`, `monument`, `smithy` with their kind lists and `LIGHT_PRIORITY` entries, the five tree kinds, the stones `ice` / `snow` (`ROCK_STONES`), the eight enemy kinds, the `still` behaviour (added at integration), the house's `icicles` field (no default), the environment fields `season`, `frost`, `states` (`cover` added at integration for the Bell Court's soft snow), `aurora`, `cinematic.streakThreshold` and `foliage.cropAreas` checked by `normalizeSeasonEnv`, the story's `thaw`, `toll`, `wait thaw`, `time … <seconds>`, `frost` weather and six effects, and `LevelMap`'s belfries, ships, season tree colours and `registerTopColors`. The monument's `text` option of the contract's §5.3 was dropped before content used it (a grave's words are an `event`). Every shipped level loads and saves byte for byte as before; all eight generators' `--check` pass.
- **The sky city (2026-10-28, [SKY_CITY.md](../../contracts/SKY_CITY.md) §4, a proof of concept).** The data package wrote every name first, as Evermere's foundation did: `OWNED.skycity` (and the narrowing of the kits' owner tests to `=== 'evermere'`, which the second owner made necessary), the category `Sky` with thirteen props and the `vista` marker (exact defaults, kind lists, `objectBounds`), the optional `fence` / `bridge` `opts.style`, `bridge.opts.piers` and `waterfall.drop`, `environment.sky` checked by `normalizeSkyEnv` (and shifted by `shiftLevelContent`), `ObjectBuilder`'s routes (the thirteen props, the fall into the void, the terrain's `edgeAO`, `waterfallTop`, `LIGHT_PRIORITY.cathedral`) and `LevelSky` / `ObjectExtras` in `types.d.ts`; at integration `CLOTH_TEXTURES` gained `sky_awning`. Nothing has a default on an existing type and no `TILE_TYPES` entry was added (Aurelis's legend defines its own characters on the sky textures), so all 33 shipped level files load with 0 warnings and round-trip byte for byte, and the eight older generators' `--check` pass.
