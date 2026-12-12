# Level format — `luminati-level` v1

> **Purpose.** The normative, field-by-field specification of a Luminati level file: the JSON
> document that describes a whole playable diorama (terrain, water, environment, player start,
> every placed object). It says what each field means, its type, its default when missing, its
> constraints, how files are normalised, validated and written back byte-for-byte, and how the
> format stays forward-compatible. It ends with a complete small level that plays.
>
> **Audience.** Level designers who hand-edit or generate level JSON, tool authors (generators,
> converters), engine and editor developers, and AI agents that read or write levels.
>
> **Source of truth.** [`src/engine/level/LevelFormat.js`](../../src/engine/level/LevelFormat.js)
> (format, defaults, `normalizeLevel`, `validateLevel`, `serializeLevel`),
> [`src/engine/level/ObjectCatalog.js`](../../src/engine/level/ObjectCatalog.js) (object shapes,
> `normalizeObject`), [`src/engine/world/TileMap.js`](../../src/engine/world/TileMap.js) (how the
> legend, heights, stairs and water surfaces are interpreted),
> [`src/engine/world/Water.js`](../../src/engine/world/Water.js),
> [`src/game/Game.js`](../../src/game/Game.js), [`src/game/World.js`](../../src/game/World.js),
> [`src/game/Scenery.js`](../../src/game/Scenery.js),
> [`src/game/GroundDetail.js`](../../src/game/GroundDetail.js) and
> [`src/game/Weather.js`](../../src/game/Weather.js) (how the game uses the optional fields).
> The **binding contract** is [contracts/LEVEL_EDITOR.md §1–§5](../contracts/LEVEL_EDITOR.md);
> this page is its readable, code-verified expansion. Where the two disagree, the code wins. The
> same document is declared as types in [`src/engine/level/types.d.ts`](../../src/engine/level/types.d.ts),
> which the code is type-checked against ([§1](#1-overview)).
>
> **Related.** [OBJECT_CATALOG.md](OBJECT_CATALOG.md) (every object type and field) ·
> [LEVEL_STORAGE_API.md](LEVEL_STORAGE_API.md) (where level files live, how they are saved) ·
> [../architecture/modules/level.md](../architecture/modules/level.md) (the level module API) ·
> [../design/LEVEL_DESIGN_GUIDE.md](../design/LEVEL_DESIGN_GUIDE.md) (how to design a good level) ·
> [../user/LEVEL_EDITOR_GUIDE.md](../user/LEVEL_EDITOR_GUIDE.md) (making levels in the editor) ·
> [../design/levels/](../design/levels/) (the shipped levels)

---

## Contents

1. [Overview](#1-overview)
2. [Coordinates and units](#2-coordinates-and-units)
3. [Top-level fields](#3-top-level-fields)
4. [Terrain: legend, tiles, heights](#4-terrain-legend-tiles-heights)
5. [Built-in tile types (`TILE_TYPES`)](#5-built-in-tile-types-tile_types)
6. [Heights and walkability](#6-heights-and-walkability)
7. [Stairs](#7-stairs)
8. [Water](#8-water)
9. [Environment](#9-environment)
10. [Spawn (player start)](#10-spawn-player-start)
11. [Objects](#11-objects)
12. [Normalisation (loading)](#12-normalisation-loading)
13. [Validation](#13-validation)
14. [Serialisation (byte-stable writing)](#14-serialisation-byte-stable-writing)
15. [Versioning and forward compatibility](#15-versioning-and-forward-compatibility)
16. [Custom legend characters](#16-custom-legend-characters)
17. [Resizing and shifting](#17-resizing-and-shifting)
18. [A complete example level](#18-a-complete-example-level)
19. [Checklist for hand-written and generated levels](#19-checklist-for-hand-written-and-generated-levels)

---

## 1. Overview

A level is **plain JSON data**. Nothing in a level file is code. The editor edits the data, the
storage layer saves and loads it, and the game builds a 3D world from it. The terrain rows are
strings with one character per tile, so files stay small and diffs stay readable. Every loader
runs the same normaliser, so a hand-edited, partial or older file opens the same way everywhere.

```mermaid
flowchart LR
  F["level JSON<br/>(public/levels/*.json,<br/>browser slot, file)"] -->|"parseLevel()<br/>= JSON.parse + normalizeLevel()"| L["normalised level object<br/>+ warnings[]"]
  L -->|"validateLevel()"| V{"errors?"}
  L --> G["game: World.build()<br/>buildLevelTerrain + LevelObjectBuilder"]
  L --> E["editor: EditorState<br/>(edits in transactions)"]
  E -->|"serializeLevel()"| F
  V -->|"editor play-test refuses,<br/>game only warns"| G
```

| Constant | Value | Where |
| --- | --- | --- |
| `LEVEL_FORMAT` | `"luminati-level"` | `LevelFormat.js` |
| `LEVEL_VERSION` | `1` | `LevelFormat.js` |
| `MIN_SIZE` / `MAX_SIZE` | `8` / `128` tiles per side | `LevelFormat.js` |
| `MAX_LEVEL` | `35` (highest terrain level a height char can hold) | `LevelFormat.js` |
| `LEVEL_HEIGHT` | `0.5` world units per terrain level | [`src/engine/constants.js`](../../src/engine/constants.js) |
| `PPU` | `16` pixel-art texels per world unit (1 tile = 1 unit) | `constants.js` |

**Types.** [`src/engine/level/types.d.ts`](../../src/engine/level/types.d.ts) declares this format
for the type check (`npm run typecheck`): `Level` (the normalised document), `LevelEnvironment` and
its parts, `LevelWater`, `LevelSpawn`, `TileDef` (a legend entry), `ObjectType` and `LevelObject` — a
union discriminated on `type`, derived from `OBJECT_TYPES`, so each catalog type's position fields
and defaults are typed from the catalog itself; the optional fields without a default are listed
in `ObjectExtras`. Narrow on `type` (`if (o.type === 'npc')`) for one type's exact fields. The
types describe what `normalizeLevel` returns, and where this page and the code differ they follow
the code. JavaScript that reads or writes levels imports them with
`/** @import { Level, LevelObject } from '<path>/src/engine/level/types.js' */`; the generators do.

## 2. Coordinates and units

- **Y is up.** One tile is one world unit wide and deep.
- Tile `(i, j)` covers `x ∈ [i, i+1]`, `z ∈ [j, j+1]`. `i` is the column (character index in a
  row string), `j` is the row (index in the `tiles` / `heights` arrays).
- **Rows run toward +Z.** Row 0 is the north edge of the map. The game camera looks north
  (yaw 0 sits on +Z looking toward −Z), so row 0 is the far edge of the screen and the last
  row is nearest to the camera. "North" = −Z, "south" = +Z, "east" = +X, "west" = −X.
- The centre of tile `(i, j)` is `(i + 0.5, j + 0.5)`. Objects and the spawn use continuous world
  coordinates, not tile indices.
- World height of a terrain level: `y = level × 0.5` (`levelToWorld(level)`).
- Rotations (`rotation` on objects) are **radians about +Y**. Rotation `0` means the object's
  front faces +Z (toward the default camera). Positive angles turn the front toward +X:
  `rotation = π/2` faces east, `−π/2` faces west, `π` faces north.

## 3. Top-level fields

All fields are optional when **reading** (the normaliser fills them in). `serializeLevel` always
writes every field below, in this order: `format`, `version`, `name`, `subtitle`, `author`,
`description`, `width`, `depth`, `waterLevel`, `water`, `environment`, `spawn`, `legend`, `tiles`,
`heights`, `objects`. After `objects` come the level's `textKeys` (when it holds any) and any
unknown fields, in the file's own order (see [§14](#14-serialisation-byte-stable-writing) and
[§15](#15-versioning-and-forward-compatibility)).

| Field | Type | Default when missing | Constraints and meaning |
| --- | --- | --- | --- |
| `format` | string | `"luminati-level"` | Must be `"luminati-level"` if present; any other value throws `Unknown level format "<value>"`. A file with **no** `format` is accepted only if it has a `tiles` or `heights` array. |
| `version` | integer | `1` | Always written as `1`. A value above `1` loads with a warning ([§15](#15-versioning-and-forward-compatibility)). |
| `name` | string | `"Untitled"` | Display name: title screen (upper-cased), arrival banner, HUD location fallback, world-map title. The game renames a blank name to `"Untitled"` ([`src/main.js`](../../src/main.js) `boot`). |
| `subtitle` | string | `""` | Shown under the name on the title screen and banner, and as the HUD sub-line outside any region. |
| `author` | string | `""` | Informational only. |
| `description` | string | `""` | Informational only (the editor's Level settings shows it). |
| `width` | integer | longest `tiles` row | Number of columns. Clamped to `8…128` (`Math.round`). |
| `depth` | integer | number of `tiles` rows | Number of rows. Clamped to `8…128`. |
| `waterLevel` | number | `0.4` | Global water surface height in world units ([§8](#8-water)). New levels write it; a file without it gets 0.4 too (0.35 before 2026-10-07; every shipped level has the key). |
| `water` | object | `{ "flow": [0, 0.45], "reflect": 0.2, "neutral": 0.2 }` | Water look ([§8](#8-water)). |
| `environment` | object | `DEFAULT_ENVIRONMENT` | Time, weather, camera, scenery and presentation options ([§9](#9-environment)). |
| `spawn` | object | `{ x: width/2, z: depth/2, facing: "down" }` | Player start ([§10](#10-spawn-player-start)). |
| `legend` | object | the built-in legend | Map character → tile definition ([§4](#4-terrain-legend-tiles-heights)). The file's entries are merged **over** the built-in legend. |
| `tiles` | string[] | rows of `g` | One string per row, one character per tile ([§4](#4-terrain-legend-tiles-heights)). |
| `heights` | string[] | rows of `0` | One string per row, one height character per tile ([§6](#6-heights-and-walkability)). |
| `objects` | object[] | `[]` | Every placed object ([§11](#11-objects), [OBJECT_CATALOG.md](OBJECT_CATALOG.md)). |
| `textKeys` | object | absent | *(Optional; additive, October 2026.)* The text keys of the level's own texts: `subtitle`, and `title.title`, `title.subtitle`, `title.prompt`, `title.credit` for the `environment.title` overrides; each a GUID (32 hex digits) that keys the text's translation ([I18N.md §4.2](I18N.md#42-keys-and-lookup)). Made by the editor, a generator or `npm run i18n:keys`, never by hand. Absent when the level has none. |

> New levels made by `createEmptyLevel({ name, width = 32, depth = 24, fill = 'g', level = 2, border = 2 })`
> get `waterLevel: 0.4`, the full default legend, a `border`-tile-wide ring of `T` (blocked
> forest) and the spawn at the centre tile (`floor(width/2) + 0.5`, `floor(depth/2) + 0.5`).

## 4. Terrain: legend, tiles, heights

### 4.1 `tiles` and `heights`

- `tiles[j]` is a string of exactly `width` characters; character `i` is the legend key of tile
  `(i, j)`. There are exactly `depth` rows.
- `heights[j]` is a string of exactly `width` height characters ([§6](#6-heights-and-walkability)).
- A tile character must be a key of the (merged) `legend`. Unknown characters are replaced with
  `g` (grass) on load, with one warning per occurrence (a row of 40 unknown characters gives 40
  warnings).
- Rows are plain strings, so a level can be read like a map. The file writes one row per line.

### 4.2 Legend entries

`legend` maps a **single character** to a tile definition. (A key of any other length — `"ab"`,
`"constructor"` — is kept in the file, but no tile can use it: `normalizeLevel` warns
([§12](#12-normalisation-loading)), and the editor's palette and paint tools leave it out.) The
keys of a definition are read by [`TileMap`](../../src/engine/world/TileMap.js) (`makeTile`,
`_computeWaterSurface`, the mesh builders) and by [`Water`](../../src/engine/world/Water.js):

| Key | Type | Default | Meaning |
| --- | --- | --- | --- |
| `top` | texture name | — (required for visible tiles) | Texture of the tile's top face (e.g. `grass`, `dirt_path`, `riverbed`). Texture names come from the [`TextureLibrary`](../architecture/modules/pixel.md). |
| `side` | texture name | the `lip` texture, else the `top` texture | Texture of vertical faces (cliffs, where a neighbour is lower). |
| `lip` | texture name | none | Texture of the top 1-unit band of vertical faces (e.g. `grass_side` gives grassy cliff edges). |
| `riser` | texture name | the `top` texture | Texture of stair risers. |
| `walkable` | boolean | `!water` | Can characters stand here? `false` makes a blocked tile (forest, rock). |
| `water` | boolean | `false` | Water tile: gets a water surface ([§8](#8-water)); not walkable unless `walkable: true`. |
| `flow` | number or `[x, z]` | the level's `water.flow` | Water tiles only. A number multiplies the level's default flow; `[x, z]` sets the flow in units per second; `0` is still water. |
| `waterLevel` | number | — | Water tiles only: absolute surface height (overrides everything else). |
| `waterDepth` | number | — | Water tiles only: surface = bed height + `waterDepth`. |
| `stairs` | `"N"`/`"S"`/`"E"`/`"W"` | none | Stairs tile rising toward that direction ([§7](#7-stairs)). Any other value (an `Object.prototype` name such as `"constructor"` too) is ignored: the tile is flat. |
| `void` | boolean | `false` | Empty tile: no geometry, not walkable; neighbours show cliff faces down to the diorama base. |
| `uvVariation` | boolean | `true` | `false` disables the random quarter-turn / mirror of organic top textures on this tile type. |
| `fringe` | boolean | `true` | `false` stops a grass tile from spilling grass fringes onto neighbours, or a receiving tile from receiving them. |
| `overhang` | boolean | `true` | `false` disables the grassy brim and hanging skirt along the top of this tile type's cliff faces. |

Unknown keys in a legend entry are kept and written back unchanged. An unknown texture name
(misspelt, or an `Object.prototype` name such as `"toString"`) draws the magenta-checkered
fallback texture, with one `[TextureLibrary] unknown texture "…"` warning per name.

## 5. Built-in tile types (`TILE_TYPES`)

`TILE_TYPES` in [`LevelFormat.js`](../../src/engine/level/LevelFormat.js) is the editor's tile
palette and the default legend (`defaultLegend()`). Every new level has all 22 entries; the
normaliser adds any that a file lacks. `color` is the flat colour used by 2D map views (the
editor's untextured map and, shaded by height, the in-game minimap and world map).

| Char | Name | Category | 2D colour | `top` / `side` (`lip`, `riser`) | Walkable | Water / stairs |
| --- | --- | --- | --- | --- | --- | --- |
| `g` | Grass | ground | `#5f9a3e` | `grass` / `cliff` (lip `grass_side`) | yes | |
| `G` | Dark grass | ground | `#3f7434` | `grass_dark` / `cliff` (lip `grass_side`) | yes | |
| `f` | Flower grass | ground | `#8fb14e` | `grass_flowers` / `cliff` (lip `grass_side`) | yes | |
| `F` | Farmland | ground | `#7a5433` | `farmland` / `dirt_side` | yes | |
| `s` | Sand | ground | `#d6c08b` | `sand` / `dirt_side` | yes | |
| `m` | Mossy stone | ground | `#6e7d5c` | `moss_stone` / `cliff` | yes | |
| `.` | Dirt path | path | `#b18a5c` | `dirt_path` / `dirt_side` | yes | |
| `d` | Dirt | path | `#8e6a47` | `dirt` / `dirt_side` | yes | |
| `c` | Cobblestone | path | `#8d8a8e` | `cobblestone` / `stone_wall` | yes | |
| `k` | Stone tiles | path | `#a6a39b` | `stone_tiles` / `stone_wall` | yes | |
| `b` | Wooden deck | path | `#9c6b3f` | `wood_deck` / `wood_planks_dark` | yes | |
| `~` | River | water | `#3b7fa6` | `riverbed` / `cliff` | no | water, level default flow |
| `p` | Plunge pool | water | `#2f6f99` | `riverbed` / `cliff` | no | water, `flow: 0.45` (× default) |
| `w` | Fast stream | water | `#4f93b8` | `riverbed` / `cliff` | no | water, `flow: 2.2` (× default) |
| `o` | Still pond | water | `#346b8f` | `riverbed` / `cliff` | no | water, `flow: 0` (still) |
| `^` | Stairs up north | stairs | `#b9b4ac` | `cobblestone` / `stone_wall` (riser `stone_wall`) | yes | `stairs: "N"` |
| `v` | Stairs up south | stairs | `#b9b4ac` | same | yes | `stairs: "S"` |
| `>` | Stairs up east | stairs | `#b9b4ac` | same | yes | `stairs: "E"` |
| `<` | Stairs up west | stairs | `#b9b4ac` | same | yes | `stairs: "W"` |
| `T` | Forest floor (blocked) | special | `#2b4f2a` | `grass_dark` / `cliff` (lip `grass_side`) | no | |
| `x` | Rock (blocked) | special | `#5d5a60` | `moss_stone` / `cliff` | no | |
| ` ` (space) | Void | special | `#101018` | `{ "void": true }` | no | |

Characters with behaviour beyond their legend entry (the game looks at the **character**, not
at the definition):

| Char | Extra behaviour | Code |
| --- | --- | --- |
| `T` | With `environment.border: "forest"`, `T` tiles get forest-border trees (one try per tile in rows 0–2, two elsewhere; none in the 3 southmost rows, which keep only undergrowth; from row 9 southward the third column from the east / west map edge stays open and the second gets lower trees, so the border never hides a player walking along it). Ground foliage draws dense undergrowth on `T` tiles. The 2D maps draw `T` as tree crowns. | `Scenery.scatterForest`, `GroundDetail`, `LevelMap` |
| `g` `G` `f` | Grass tufts, flowers (dense on `f`), bushes and ferns | `GroundDetail` (`GRASSY`) |
| `s` | Reeds next to water, pebbles elsewhere | `GroundDetail` |
| `F` | A few weeds between the furrows | `GroundDetail` |
| `d` `.` | Sparse tufts along path edges | `GroundDetail` |
| `m` | Shrubs and ferns | `GroundDetail` |

A custom character gets none of these extras ([§16](#16-custom-legend-characters)).

## 6. Heights and walkability

### 6.1 Height characters

| Character | Terrain level | World height `y` |
| --- | --- | --- |
| `0` … `9` | 0 … 9 | 0 … 4.5 |
| `a` … `z` | 10 … 35 | 5 … 17.5 |
| `A` … `Z` | 10 … 35 on read; rewritten to lower case by the normaliser | |
| anything else | 0 on read; rewritten to `0` | 0 |

`charToLevel(ch)` / `levelToChar(level)` convert (the latter clamps to 0…35 and rounds).
`getHeightLevel(level, i, j)` / `setHeightLevel(level, i, j, lvl)` read and write one tile.

The TileMap builds the diorama down to a base below the lowest tile, so the map reads as a
floating chunk; map edges and void tiles show cliff faces down to that base. Void tiles do not count
as the lowest tile (their height character is ignored), and the ground height over them is the base.
On a sky level the islands' undersides hang from that base ([§9.5](#95-environmentsky-the-sky-city)).

### 6.2 Walkability (the rules the game moves by)

A character (player radius 0.3; villagers, critters use their own radius) can stand at a point
when ([`TileMap.isWalkable`](../../src/engine/world/TileMap.js), `TileMap.move`):

1. the point is inside the map rectangle `[0, width] × [0, depth]`;
2. the point is on a **bridge deck** walk surface, or on a tile whose definition is walkable
   (`walkable ?? !water`) and not void;
3. it is outside every collider (props, villagers);
4. moving there does not change the ground height by more than **0.55** (`maxStep`). A
   difference of one terrain level (0.5) is therefore a walkable step; **two or more levels form
   a cliff** that only stairs (or a bridge) cross. Every sample round the character's circle must
   pass, so a gap narrower than the character is blocked.

`LevelFormat.isWalkablePoint(level, x, z)` is the data-only version used by validation (walkable
tile or bridge deck), with TileMap's rule `walkable ?? !water`: a water tile whose legend says
`walkable: true` (a ford, where characters wade) is walkable, so a spawn on one validates.

## 7. Stairs

- A stairs tile (`stairs: "N" | "S" | "E" | "W"`) at terrain level **L** rises from L at its low
  edge to **L + 1** at its high edge, toward the named direction. Its height character is the
  **low** level.
- It is drawn as 4 steps (treads and risers); the walk height ramps smoothly across the tile.
- The neighbour on the high side should be at level L + 1, the neighbour on the low side at L.
  Otherwise the step rule (0.55) blocks the ends.
- A cliff of **n** levels needs a flight of **n** stairs tiles on its low side: levels `top − 1`,
  `top − 2`, … down to the ground, each one level lower than the tile before it. The editor's
  Stairs tool (T) builds such flights automatically (`StairsTool.planStairs`).
- `^` rises toward −Z (north, away from the camera), `v` toward +Z, `>` toward +X, `<` toward −X.

Example: a terrace at level 4 above ground at level 2, reached from the south through column 11.

```text
tiles              heights
row 2  …GGGGG…     …44444…      terrace (level 4)
row 3  …cc^cg…     …22322…      stairs at level 3, rising north to 4
row 4  …cc^cc…     …22222…      stairs at level 2, rising north to 3
row 5  …ggggg…     …22222…      ground (level 2)
```

## 8. Water

### 8.1 Water tiles and their surface

A tile is water when its legend entry has `water: true`. Each water tile gets a surface height,
chosen in this order ([`TileMap._computeWaterSurface`](../../src/engine/world/TileMap.js)):

1. legend `waterLevel` (absolute world height), if the entry has one;
2. legend `waterDepth`: bed height + `waterDepth`;
3. the level's global `waterLevel`, **if it is more than 0.02 above the tile's bed**;
4. otherwise an automatic shallow surface **0.35 above the bed** (`AUTO_WATER_DEPTH`).

So a river on a plateau works without any settings: its bed is above the global level, so it
gets its own surface 0.35 above the bed. The bed height is the tile's terrain level × 0.5, so a
water tile at level 0 with `waterLevel: 0.4` is 0.4 deep.

A water mesh is built only if at least one tile is water. Props standing in the water (bridge
posts, rocks, trees with colliders) carve the shore foam; the shore texture is baked once all
static colliders exist.

### 8.2 `water` (level-wide look)

| Key | Type | Default | Meaning |
| --- | --- | --- | --- |
| `flow` | `[x, z]` | `[0, 0.45]` | Default ripple drift in units per second (`[0, 0.45]` flows toward +Z, "down" the screen). Must be a 2-element array, otherwise it is reset to the default. |
| `reflect` | number | `0.2` | Strength of the sky / fog colour reflection. |
| `neutral` | number | `0.2` | How much of the light's hue is neutralised on the water, so it keeps its own teal under golden or purple light. |
| `glint` | number ≥ 0 | `1` (not written unless set) | Density of the sun and moon sparkles; a big calm lake reads better with fewer (Starfall Vale: `0.45`). Read by `ObjectBuilder.waterGlint`. |

Unknown keys of `water` are kept; the editor's Level settings writes back the file's own keys in
their order.

### 8.3 Per-tile flow

The legend `flow` of a water tile overrides the default flow: a **number** multiplies
`water.flow` (`p` = 0.45×, `w` = 2.2×), an **`[x, z]` array** is used as is (Starfall Vale's
custom `e` flows east with `[0.45, 0]`), `0` gives still water (`o`). Tiles without `flow` use
`water.flow`.

### 8.4 Waterfalls and bridges

Water tiles only make flat surfaces. A drop between two water surfaces is dressed with a
`waterfall` **object** placed on the edge between the higher and the lower water tile; a crossing
is a `bridge` **object** whose deck is walkable. Both are specified in
[OBJECT_CATALOG.md](OBJECT_CATALOG.md#waterfall). The sky city's two optional fields extend them: a
`waterfall` with a `drop` placed on the edge between the last water tile and the void pours `drop`
world units from the water surface upstream into the void (no water below, no pool), and a `bridge`
with `opts.style: "viaduct"` spans the void between two islands, its deck walkable as a wooden
bridge's ([§9.5](#95-environmentsky-the-sky-city), [OBJECT_CATALOG.md](OBJECT_CATALOG.md#bridge)).

## 9. Environment

`environment` holds presentation and gameplay options. Normalisation fills in the ten defaults of
`DEFAULT_ENVIRONMENT`; all other fields are optional and **absent means the game's automatic
choice**. Unknown keys are kept. Values are not type-checked on load: the game ignores invalid
values field by field (the column "Invalid values" says how).

### 9.1 Default fields (always present after normalisation)

| Field | Type | Default | Meaning | Invalid values |
| --- | --- | --- | --- | --- |
| `timeOfDay` | number (hours) | `17.2` (golden hour) | Starting hour; wrapped into 0…24. The editor's 3D preview shows this hour until you drag its sun slider. | non-number → 17.2 |
| `clock` | boolean | `true` | Does time advance while playing? The clock runs at `TIME_SPEED` = 1/90 game hour per real second ([`src/game/config.js`](../../src/game/config.js)); it is paused on the loading and title screens. `false` freezes the hour. | only `false` stops it |
| `weather` | `"clear"` \| `"rain"` \| `"snow"` \| `"frost"` | `"clear"` | Starting weather, applied instantly (lighting, particles and settled snow). The editor's 3D preview shows it too (the light always; rain / snow, haze and snow cover with its atmosphere preview). `"frost"` (*The Bells of Evermere*, `LEVEL_WEATHERS`): a clear, cold sky over settled snow, no flakes (`WEATHER_PARAMS.frost` in [`src/game/WeatherLook.js`](../../src/game/WeatherLook.js): sun × 0.8, ambient 1.1, fog 1.4, exposure 0.92, temperature −0.22, saturation −0.25, overcast 0.15); it is not in R's cycle (`WEATHERS`): only data, a level state or the story's `weather frost` sets it. The editor's Level settings and inspector offer it (*Frost*). | unknown names are ignored (clear) |
| `border` | `"forest"` \| `"none"` | `"forest"` | `"forest"` scatters dense border trees on every `T` tile ([§5](#5-built-in-tile-types-tile_types)). | anything but `"forest"` = no border trees |
| `outerScenery` | boolean | `true` | Fogged outer ground, tree clusters and hills around the map. `false` = none. | only `false` turns it off |
| `godRays` | boolean | `true` | Light shafts (see `godRayAreas`). | only `false` turns them off |
| `dust` | boolean | `true` | Camera-following dust motes (120 particles in a 20 × 4.5 × 16 box). | only `false` |
| `music` | boolean | `true` | Start the procedural music when the game leaves the title screen. With `?autostart` it starts at the first key or click (unless that key is M, which toggles it itself). | only `false` |
| `camera` | `null` or object | `null` | Camera framing ([§9.3](#93-camera)). `null` = automatic. | see §9.3 |
| `highGround` | `null` or `{ minY, pitch }` | `null` | While the player stands **above** world height `minY`, the camera tilts to `pitch` degrees (Emberfall's Windmill Hill: `{ "minY": 3.2, "pitch": 39 }`). `pitch` is clamped to 10–80 and defaults to the camera pitch. | ignored unless `minY` is a finite number |

### 9.2 Optional fields

| Field | Shape | Default when absent | Meaning |
| --- | --- | --- | --- |
| `title` | `{ title?, subtitle?, prompt?, credit? }` | title = `name` in capitals; subtitle = `subtitle` or `"A Luminati 2.5D Level"`; prompt = `"Press any key"`; credit = `"Luminati 2.5D Pixel-Art Engine · three.js"` | Title-screen texts. An empty `title` or `prompt` falls back to the default; an empty `subtitle` or `credit` stays empty. |
| `titleCamera` | `{ x?, z?, y?, driftX?, driftZ?, distance?, pitch?, fov?, lift?, yaw?, dof? }` | centre of the mid camera bounds; `y` = the most common walkable ground height + 0.5; `driftX` = min(7, ¼ of the bounds width); `driftZ` = min(5, ¼ of the bounds depth); `distance` = clamp(min(35, max(22, 0.8 × max(width, depth))), 8, 80); `pitch` the level's camera pitch; `fov` 28 (the play camera's); `lift` 0; `yaw` 0; `dof` 1 | The slow drifting camera behind the title screen: centre, height, drift amplitudes and distance. *Additive, 2026-10-29* (the sky city's look pass): an optional framing of its own — `pitch` 8–80°, `fov` 16–70°, `lift` −5…30 u (the look-at point raised above the centre), `yaw` −60…60° (the yaw the drift swings ±18° round), `dof` 0–1.5 (× the depth of field's blur) —, clamped by the game (`Game._titleCamera`; `normalizeLevel` passes them through, and a value that does not read as a finite number counts as absent). With any of them — and then a `distance` outside the play camera's zoom range is honoured: the rig's range widens to `distance` ± 3 while the title shows (before, the range cut it: KNOWN_ISSUES GAME-26) —, the title shows its own look (`_showTitleLook`), and play begins with a 2.6 s glide (a half cosine) from the title's view into the play camera's at the spawn, its camera vistas at their full weight from the first frame (`_beginTitleGlide`, `CameraVistas.snap`): every value moves one way, Q / E and the zoom wait, a story's camera taking over ends it. Play that begins on a cut (a story's opening on black) or on another level than the title's (a campaign's new journey) gets the play camera back at once. Without these fields the title is the play camera's, drifting, as before: a `distance` alone stays within the zoom range (the hub of *The Bells of Evermere*, `evermere` and `evermere-spring`, asks for 44 over its 18–42 and stands at 42, as it always did). Of the shipped levels only Aurelis has the framing — distance 58, pitch 8, fov 52, lift 14, yaw −10, dof 0.15: the panorama over the Arrival Terrace, gliding into its vista. |
| `godRayAreas` | `[{ minX, maxX, minZ, maxZ, y?, count?, seed? }]` | one area over the walkable ground: the walkable extent shrunk by 1, `y` = the most common walkable height, `count` = clamp(round(area / 90), 1, 6), `seed` 7 | World-space rects the god-ray shafts stand in. `count` is rounded and clamped to 0–12 (default 3); `y` defaults to 0; `seed` to 7. An area with `count` 0 or an empty rect is skipped; an empty array means automatic. Ignored when `godRays` is `false`. |
| `foliage` | `{ seed?, flowerAreas?, shrubAreas?, cropAreas? }` | seed 2024; default flower colours; bush / fern chance 0.05 | Ground-foliage zones in **tile** coordinates (tile `(i, j)` is inside when `minX ≤ i < maxX` and `minZ ≤ j < maxZ`; the first matching zone wins). `flowerAreas: [{ minX, maxX, minZ, maxZ, palette }]` — `palette` is a list of flower frames (0 red, 1 yellow, 2 white, 3 blue; repeat a frame to weight it; default `[1, 2, 3, 1, 2]`). `shrubAreas: [{ minX, maxX, minZ, maxZ, chance }]` — bush / fern chance per grass tile. Malformed zones are dropped. `cropAreas: [{ x, z, w, h, kind }]` (*The Bells of Evermere*, additive; absent by default and never written): crop fields in **world** units — the rect from (`x`, `z`), `w` wide and `h` deep, `kind` `wheat` or `stubble` (`CROP_KINDS`): rows every 0.5 u, a plant every 0.3 u (jittered) on walkable dry ground off the props, all the wheat of a level one instanced field (one draw call, casting shadows), all the stubble another (with stooks); each area clipped to the map, at most 24,000 plants a level (`CROP_BUDGET`; [SEASONS_LOOK.md §5.1](../design/SEASONS_LOOK.md#51-crops-foliagecropareas)). Crop areas load the season kit. `normalizeLevel` keeps an area only when it is an object with `x` and `z` on the map (0–128), `w` and `h` from 0.001 to 128 and a known `kind`, and keeps at most 32 (a hostile 1e6-tile area would plant crops forever): the others are dropped with a warning each, and a `cropAreas` that is no array is dropped whole. |
| `scenery` | `{ southGap? }` | `southGap` 5 | Open ground, in world units, south of the map before the outer forest starts (the camera looks north, so tall trees just past the south edge would hide the player). Emberfall uses `0`, Starfall Vale `10`. |
| `forest` | `{ areas: [{ minX, maxX, minZ, maxZ, kinds: { oak?, pine?, birch?, autumn? } }] }` | the automatic mix (`Scenery.scatterForest` `kindFor`): pine-heavy north of z = 6, autumn-heavy in the east (x > 0.72 × width, z > 8), noise patches of pine, elsewhere 62 % oak / 20 % pine / 11 % birch / 7 % autumn | Tree kinds of the scattered forest (the trees on `T` tiles, wherever they are, and the outer-scenery trees) by area, in **world** units (a tree at `(x, z)` is inside when `minX ≤ x < maxX` and `minZ ≤ z < maxZ`; rects may reach past the map; the first match wins). `kinds` are relative weights; zero or negative weights are ignored, an area without a positive weight is dropped. Only the kinds (and with them each tree's base height) change: positions and the random sequence stay the same. Read by `Scenery.forestKindAreas`. `kinds` may also weight the set-piece kinds `juniper`, `deadwood`, `palm`, `cypress` and *The Bells of Evermere*'s `blossom`, `maple`, `goldbirch`, `snowpine`, `bare` (`FOREST_KINDS` in `src/game/Scenery.js`; an area weighting one of the last five loads the season kit); with `season` set, the areas still win over the season's mix. |
| `fogScale` | number > 0 | `1` | Multiplier on the game's fog density at every hour. A big level whose views reach far can thin the haze so dawn and dusk keep their far layers (Starfall Vale: `0.65`). Non-positive or non-numeric values count as 1. No editor field; kept when editing. |
| `minimap` | boolean | shown | `false` hides the HUD minimap under the clock. The world map (N / Tab) works either way. The editor's Level settings never writes the default (`true`) into a file that did not have the field. |
| `combat` | boolean | auto: combat is on exactly when the level has an `enemy` object | `true` forces combat on (the player's sword kit, chests and waystones work without enemies); `false` forces a peaceful level (enemies are not spawned; chests and waystones are only examined). `levelHasCombat(level)` in `ObjectCatalog.js` is the one test ([COMBAT.md §3](../contracts/COMBAT.md#3-enabling-combat-per-level)). Never written by default; the editor's Level settings (*Combat: Auto / On / Off*) removes it again for Auto. Cinderwatch Pass has no key (auto). |
| `backdrop` | `"void"` or `"#rrggbb"` | the sky | An interior's surround: no sky; the fog and the background are that colour (`void`: black). Switched with the sky's visibility and the renderer's clear colour — no program changes. Anything else: a warning, the sky. Read by `LevelLook.backdropColor` (the editor's 3D preview shows it too). The editor's Level settings (*Environment › Backdrop*: the sky / void / a colour) writes it only when changed and removes it again for the sky; a value it cannot read is kept until another choice is made. The demo's mill cellar uses `#0d0b12` ([CAMPAIGN_FORMAT.md §6.4](CAMPAIGN_FORMAT.md#64-entering-a-level)). |
| `climate` | `"arid"` | absent: temperate | A set piece of *Vanquish the Evil Dragon* (additive, October 2026; [DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md) §5.2). The arid climate: the arid sky — its own keyframes of the 24 h palette (a hazy noon, a molten golden hour, a deep blue night) —, a dusty fog and warmer, denser camera dust (`src/game/Climate.js`, `LevelLook.climateOf`; [ARID_LOOK.md §7](../design/ARID_LOOK.md#7-the-climate-environmentclimate-arid)); with `border: "forest"` and the outer scenery, junipers, dead trees and rock spires instead of the forest and arid foothills and peaks behind the north edge ([ARID_LOOK.md §8](../design/ARID_LOOK.md#8-the-arid-border-and-outer-scenery)). The arid ground and its foliage come from the legend's textures, not from this field ([ARID_LOOK.md §2](../design/ARID_LOOK.md#2-how-a-level-gets-it)). A campaign travelling to a level without it gets the game's own sky back. The editor's 3D preview shows it (no Level settings field). Any other value is dropped with a `normalizeLevel` warning. Never written by default. |
| `respawn` | `false` | absent: fallen foes return at a waystone rest | Set piece (additive, October 2026). `false`: fallen foes never come back — a waystone rest heals the player and the companions and brings no foe back (the death reset leaves the dead dead as always). In a campaign the foes fallen in groups not yet defeated are saved too (`fallen`, [CAMPAIGN_FORMAT.md §7](CAMPAIGN_FORMAT.md#7-saved-games)), so a reload or a return finds them still gone ([COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) V11, V18). Any other value is dropped with a warning. |
| `soundtrack` | `{ explore?, battle?, boss? }` | the game's `emberfall` / `battle` / `boss` | Set piece (additive, October 2026). The music track names (`MUSIC_TRACKS`: `emberfall`, `battle`, `boss`, `dread`, `siege`, `ascent`, `dragon`, `festival`, `triumph`) this level plays exploring, in a fight and in the boss fight (`LevelLook.soundtrackOf`; a part left out plays the game's). A track with **role sections** (`MUSIC_ROLE_SECTIONS` in [`AudioSystem.js`](../../src/engine/audio/AudioSystem.js)) plays each part in its section: on `siege` and `ascent` exploring is section A and a fight B, so a level naming the same track for `explore` and `battle` (Sunhallow: `siege`, the Wyrmspine: `ascent`) moves between them at the next bar instead of crossfading; on `dragon` the boss fight's phases 1 / 2 / 3 play A / B / C ([audio.md §6.2](../architecture/modules/audio.md#62-vanquish-the-evil-dragons-tracks-score_tracks)). An unknown name warns in the AudioSystem and plays nothing. A value that is no object is dropped with a warning, and so is an entry of the three that is no non-empty string; other keys are kept. |
| `cinematic` | `{ streaks?, streakThreshold? }` | the cinematic look's own (`streaks` 2.2) | Additive (October 2026). This level's settings of the **cinematic look** ([CINEMATIC_LOOK.md §2](../design/CINEMATIC_LOOK.md#2-how-a-page-gets-it)) — read only on a page that has the look (`?look=cinematic`, or a campaign's `look: "cinematic"`); the diorama look never reads it, and no level chooses the look itself. `streaks`: the lens streaks' strength on this level, a number from 0 to 4 (`MAX_LEVEL_STREAKS`; the debug panel's slider; 0 draws none). `applyLevelLook` in [`src/game/CinematicLook.js`](../../src/game/CinematicLook.js) writes it for every level the page plays — at load and on every campaign travel, a room attached again too — and the look's 2.2 again for a level without it; a combat level's combat look takes it as its baseline (and eases it in a fight). *Vanquish the Evil Dragon*'s night festival (`sunhallow-festival`) uses `{ "streaks": 0.27 }`, its golden-hour Wyrmspine `{ "streaks": 1.1 }`. A value that is no object is dropped with a `normalizeLevel` warning, and so is a `streaks` that is no number from 0 to 4; other keys are kept. `streakThreshold` (1.2–3; *The Bells of Evermere*, EVERMERE_CAMPAIGN.md §5.2): the lens streaks' threshold on this level — the bright-pass energy above the bloom's threshold that streaks (sunlit snow must not streak) —, written by `applyLevelLook` beside `streaks` on every level applied; absent, the look's own 1.0 again. The Bells of Evermere uses 2–3 (the hub, its spring variant and Rimeholt 3, the Blossomwood and Saltcombe 2.4, Amberfield 2.2, the Bell Court 2; the forge none). Out of range or no number: dropped with a warning. No Level settings field (the editor keeps it as it is). Never written by default. A level state's `streaks` (below) is kept in `game.envNow.cinematic` while it holds, but nothing applies it to the look yet (`applyLevelLook` reads the level's own `cinematic`; no shipped state sets one). |
| `interior` | boolean | absent: an outdoor level | `true` makes the level a **room** — a house's floor, an upper floor, a cellar (`LevelLook.isInterior`). Inside a room the game shows no forest border, no outer scenery, no god rays and no weather — no rain, snow, settled snow or overcast look (`shownWeather` is `clear`; a campaign's weather goes on outside) — whatever `border`, `outerScenery`, `godRays` / `godRayAreas` and `weather` say; those values are kept for when the level is outdoors again. The look a room usually wants besides is set with the ordinary fields: `backdrop`, `clock: false` with its own `timeOfDay`, `minimap: false`, a closer `camera` (`{ "distance": 20, "pitch": 38 }`), `border: "none"`. In a campaign the level the player came from stays set aside while they are in rooms, and the last room after they leave it, so walking in and out is quick ([CAMPAIGN_FORMAT.md §6.3](CAMPAIGN_FORMAT.md#rooms-the-levels-set-aside)). The demo's mill cellar is one. Never written by default: the editor's Level settings (*Environment › Interior (room)*) writes `true` and removes the key when switched off; File › New › *Room (interior)* starts a level with it and the room look ([EDITOR.md](../architecture/EDITOR.md#35-files-open-save-export-play-test)). |
| `season` | `"spring"` \| `"summer"` \| `"autumn"` \| `"winter"` (`SEASONS`) | absent: today's temperate look | *The Bells of Evermere* (additive, October 2026; [EVERMERE_CAMPAIGN.md](../contracts/EVERMERE_CAMPAIGN.md) §5.2; the look: [SEASONS_LOOK.md](../design/SEASONS_LOOK.md)). The look under the frost: with `border: "forest"` and the outer scenery on, the border and outer trees in the season's mix (same positions and random sequence; `forest.areas` still win), the outer relief and ground (summer: limestone headlands where the map's north, east or west edge is water; winter: ridged foothills under snow) — [SEASONS_LOOK.md §6](../design/SEASONS_LOOK.md#6-border-and-outer-scenery) —, and the season's retouched sky keyframes, shown before the level's first frame ([SEASONS_LOOK.md §7](../design/SEASONS_LOOK.md#7-the-seasons-keyframes)). The season's ground is the legend's (its tiles naming the season textures, `SEASON_TEXTURE_NAMES`), its trees the `tree` kinds of the season kit — neither comes from this field ([SEASONS_LOOK.md §2](../design/SEASONS_LOOK.md#2-how-a-level-gets-it)). It loads the season kit (`levelNeedsSeasonKit` in `src/engine/world/SeasonKit.js`, a chunk of its own — so do a `frost`, crop areas, a forest area, tree kind, stone or object type the campaign owns, a `house` with `icicles` and a legend naming a season texture) and, like `aurora`, the season's look (`game.season`; `null` on a level with neither). Orthogonal to `climate`: an arid level ignores it. Any other value is dropped with a `normalizeLevel` warning. No Level settings field (the editor keeps it; its 3D preview shows the season's scenery and sky). Never written by default. |
| `frost` | `{ until, cover?, at?, ice?, falls?, patches? }` | absent: never frozen | *The Bells of Evermere* (§5.2; the frozen year). The level is **frozen** while the story condition `until` (the flag rule: one bare name is a flag, [CAMPAIGN_FORMAT.md §5](CAMPAIGN_FORMAT.md#5-story-flags-conditions-chapters)) does not hold — a level without a story is always frozen: the frost's snow (`cover`, 0.2–1, default 1) on every up-facing lit surface — terrain, outer ground, ground growth, roofs, tree crowns, rocks, crags, props — and every surface drained ≈ 35 % toward a cool luminance (the thaw patch, `src/game/thaw/ThawKit.js`, a chunk only such a level downloads); its water **iced** on every frozen level (pale teal, cracks, snow specks, no motion — through the one water program's uniforms); the props that read the thaw field (`src/engine/world/ThawField.js`) held still: windmill sails stopped, ships listed in an ice collar, `house` icicles, the `citadel` belfry's ice, snow drifts. `ice: true` also lays walk surfaces on the iced water (pieces of at most 8 × 8 tiles) while it is frozen, so the player walks on it — the level checks walk on it in the story states where the frost holds; `falls: true` freezes the waterfalls (still sheets, no mist, spray or roar; they break when the front reaches them). `at: [x, z]` (a point on the map, 0–128): where a `thaw` starts by default (absent: the level's middle). `patches: [{ when, at: [x, z], r }]` (≤ 3, `MAX_FROST_PATCHES`; `r` 0.5–64): local thaws in force while their `when` holds, growing in ≈ 1.4 s when it comes to hold (the Blossomwood's wayside chimes, Amberfield's mills). **The release**: when `until` comes to hold the level thaws — staged by a running `thaw` front ([STORY_SCRIPT.md §5](STORY_SCRIPT.md#5-commands)), held while a cutscene runs until a `thaw` starts or the run ends, else as a whole in ≈ 8 s through the same zones — and from then on it is built thawed (every arrival, Continue, travel, a level built ahead or attached again). On a frozen level the objects whose `when` / `unless` read a name of `until` make one story group per 8 × 8 u cell, so a front's switch walks with it. Applied by `src/game/thaw/LevelStates.js` (`game.thaw`, a chunk loaded for the first level with a frost or states). **Validation**: a value that is no object or has no non-empty `until` is dropped whole; a `cover` out of range, an `at` that is no point on the map, an `ice` / `falls` that is no boolean, a `patches` that is no array — each dropped with a warning; a patch without a `when`, a point on the map or an `r` in range, and every patch after the third, dropped one by one. Never written by default. |
| `states` | `[{ when, time?, weather?, soundtrack?, aurora?, streaks?, cover? }]` (≤ 8, `MAX_LEVEL_STATES`) | absent: none | *The Bells of Evermere* (§5.2). Overrides of the level's environment while each `when` holds (the flag rule), in order — the last holding state wins per field: `time` (0–24; the hour, on a fixed-hour level too), `weather` (`LEVEL_WEATHERS`), `soundtrack` (the parts as the level's, merged per part), `aurora` (0–1), `streaks` (0–4: the cinematic look's `cinematic.streaks`), `cover` (0–1: the snow the level keeps while the state holds — a thawed level's soft snow; Rimeholt's and the Bell Court's 0.35 once they thaw). Evaluated only where a story runs (a campaign, a level with a story); the result is `game.envNow` (a frozen copy: the level data is never changed; `game.on('env', fn)`), which the music, the aurora and the cinematic look's streaks read (a state's `streaks` lands in `envNow.cinematic`; on a page with the cinematic look `applyStateLook` writes it, with the level's `streakThreshold`, at an arrival and on a live change — src/game/CinematicLook.js; Rimeholt's morning state sets 0.6). At every arrival and Continue the hour and the weather are set at once; on a live story change the weather blends (≈ 3 s; with a `thaw` front running, when the front comes within 10 u of the camera's focus) and the hour glides: over a running front's run; while a story run holds the player, over ≈ 1.5 s once the run ends; else over ≈ 2 s at once (`time <h> <s>` glides it on its own). **Validation**: an entry that is no object or has no non-empty `when` is dropped, and every entry after the eighth; a key of an entry with a bad value (`time` out of 0–24, an unknown `weather`, a `soundtrack` that is no object of non-empty names, `aurora` / `cover` out of 0–1, `streaks` out of 0–4) is dropped from it — each with a warning; a `states` that is no array is dropped whole. Never written by default. |
| `aurora` | number 0–1 | absent: none (0) | *The Bells of Evermere* (§5.2; [SEASONS_LOOK.md §8](../design/SEASONS_LOOK.md#8-the-aurora)). The aurora's strength at night: × the night factor it pulls the hemisphere fill, the fog colour (the ice reflects it) and the moonlight toward a hue drifting between green and violet (64 s and 41 s periods), eased over ≈ 3 s when a state changes it (`game.season`, `SeasonLight`); and a band in the sky shader (`uAurora`, 0 on every other level), low over the northern horizon — seen only in low, lifted shots. No light is added. Loads the season's look. Rimeholt uses 0.75, the Bell Court 0.85 (0 in their dawn states). Any other value is dropped with a warning. Never written by default. |
| `sky` | `{ clouds?, underside?, edgeAO?, haze?, lowerClouds?, islands?, peaks? }` | absent: not a sky level | The sky city (additive, 2026-10-28; [SKY_CITY.md](../contracts/SKY_CITY.md) §4.4). Present — a plain object, even `{}` — the level is a **sky level**: islands floating over the void on rocky undersides, a sea of clouds far below, cumulus, distant islands and peaks, the sky city's palette, post look and gold dust, no forest border and no outer ground. Every field, its default, its validation and what loads the sky kit: [§9.5](#95-environmentsky-the-sky-city). Never written by default. |

### 9.3 Camera

`environment.camera` is `null` (automatic) or an object:

| Key | Type | Default | Meaning |
| --- | --- | --- | --- |
| `distance` | number | `30` | Gameplay camera distance, clamped to 8–80. The zoom range is `18…42` (`CAMERA` in [`src/game/config.js`](../../src/game/config.js)), widened to include `distance`. |
| `pitch` | number (degrees) | `32` | Camera pitch, clamped to 10–80. |
| `bounds` | rect or `{ near, mid, far }` | automatic | Where the camera focus may go. |

A **rect** is `{ minX, maxX, minZ, maxZ }` in world units (swapped min / max are accepted).
`bounds` takes three forms:

1. `{ "near": rect, "mid": rect, "far": rect }` — the focus bounds at the closest zoom, at the
   default distance and at the farthest zoom; the game interpolates between them as you zoom
   (near → mid between the minimum and the default distance, mid → far between the default and
   the maximum distance). Emberfall uses this form.
2. a single rect — used for all three zooms;
3. `{ "mid": rect }` without valid `near` / `far` — the mid rect is used for all three.

Without bounds, the game computes them from the walkable tiles
(`ObjectBuilder.computeCameraBounds(level, 0)`), shrunk by `AUTO_BOUNDS_MARGINS` in
[`src/game/Game.js`](../../src/game/Game.js): near `x 1.8, north 0.5, south 0.8`; mid
`x 3.5, north 0.5, south 2`; far `x 4.5, north 1, south 3`.

The game also narrows the camera's yaw range near the east and west map edges (so the camera
does not swing out over the border forest). This is automatic and has no level field.

### 9.4 What the editor's Level settings dialog edits

Name, subtitle, author, description; `interior`, `timeOfDay`, `clock`, `weather`, `border`,
`outerScenery`, `godRays`, `backdrop`, `dust`, `music`, `minimap`, `combat`; `camera.distance` and
`camera.pitch` (existing `bounds` are kept, not edited); `highGround`; `waterLevel`; `water.flow`,
`reflect`, `neutral`, `glint`. The optional ones (`interior`, `backdrop`, `minimap`, `combat`,
`glint`) are written only when set away from their default and removed again when set back, so a
level that never had them keeps its bytes. With *Interior (room)* on, the rows of `weather`,
`border`, `outerScenery` and `godRays` are dimmed with a note (the game leaves them out in a room),
and the dialog offers the room look in one step (*Use the room look*: border none, outer scenery
and god rays off, the backdrop `#0d0b12` unless the level has one, minimap off, the clock stopped,
and the camera 20 / 38° while it is automatic) — applied with the rest of the dialog as one undo
step. The other optional fields have no dialog field and are kept as they are.

### 9.5 `environment.sky` (the sky city)

*Additive, 2026-10-28* — the proof of concept *Aurelis* ([SKY_CITY.md](../contracts/SKY_CITY.md)
§4.4; [../design/levels/aurelis.md](../design/levels/aurelis.md)). Present — a plain object, even
`{}` — it makes the level a **sky level**: islands floating over the void. Absent, everything is as
before. Every field is optional, and **no default is ever written** into a file: the readers apply
them (one reader of the object, `skyOf(env)` in
[`src/engine/world/SkyKit.js`](../../src/engine/world/SkyKit.js), re-exported by
`src/game/LevelLook.js`).

| Field | Shape | Default (applied by the readers) | Meaning |
| --- | --- | --- | --- |
| `clouds` | `{ y?, cover?, speed?, color?, shade? }` | `y` −26, `cover` 0.6, `speed` 1, `color` `#ffffff`, `shade` `#aebde0` | The sea of clouds far below (`sky/CloudSea.js`): the top of its 8-u slab at world `y`, how much of it is cloud (0–1; it also caps the cumulus beyond the map: at most 17 towers and 6 great heaps at 0.6, fewer below it, the towers up to 21 above), its drift × the wind, its lit colour and its shade (by day the sea is high-key: its shade bands light, its hollows lavender; Aurelis `#dfe4f2`). |
| `underside` | `{ scale?, max?, seed?, moss?, crystals? }` | `scale` 1.4, `max` 40, `seed` 0, `moss` true, `crystals` true | The islands' rocky undersides (`sky/Islands.js`): a faceted inverted cone under every 4-connected island — big planar facets of shard rock (a tilted plane per cell of a seeded Voronoi; stepped terrain before 2026-10-29), radial buttresses, long downward spikes —, `scale` u deeper per unit inward from the void, capped softly at `max` u below the base; `seed` mixed with the terrain's; hanging moss under grassy rims, glowing crystals set into the facets. |
| `edgeAO` | number 0–1 | 0.62 (any other level: the terrain's own 0.24) | The occlusion floor of the terrain's edge faces at the base (the TileMap's `edgeAO` option; `buildLevelTerrainSteps` takes it from the level, so the game and the editor agree): the island rock runs on into its underside from a mid tone instead of a dark band. |
| `haze` | number 0–2 | 0.45 | The share of the scene fog the cloud sea and the scenery take. |
| `lowerClouds` | number 0–1.5 | 0.8 (any other level: 0.25) | The sky dome's own sea of clouds below the horizon (`Climate.lowerCloudsOf`, set on every level applied). |
| `islands` | `[{ x, z, y, r, seed?, spires? }]`, at most 32 (`MAX_SKY_ISLANDS`) | none; an entry's `seed` its index + 1, `spires` 3 | Distant islands of the scenery (`sky/SkyScenery.js`), in world units, usually off the map: `y` the top's height, `r` its radius; 24 sides — with spires a white marble terrace to a thin dark rim of cypress over a white lip under a gold coping, with none a muted lawn —, a jagged cone of warm rock shards with spikes, white halls, shafted spires with gold collars and needles (the scenery builds `r` 1–80 and at most 12 spires), threads of falls into the clouds; lit warm with a lavender shade. |
| `peaks` | `[{ x, z, h, r, seed? }]`, at most 12 (`MAX_SKY_PEAKS`) | none; `seed` the index + 1 | Snowy peaks rising out of the clouds: `h` the top's world height, `r` the radius at their foot. |

**What the game builds** (`World`; the editor's 3D preview the same,
[LEVEL_EDITOR.md §6](../contracts/LEVEL_EDITOR.md#6-editor-architecture--editorhtml-srceditor)): after
the terrain the islands' undersides from the base (`baseY`) down, watertight with the terrain's edge
faces (one mesh per material for the whole map, no shadow); where the outer ground would be, the sky
surroundings — the cloud sea (one camera-following plane ray-marched through the slab), banks of
cloud round the islands' tips and the feet of the falls, cumulus beyond the map's edge to the north
and on the flanks (towers with crowns at `baseY` + 10…40, great heaps at + 60…120 that rise into
the top of an opened view), drifting wisps, the distant islands and peaks: at most four meshes, none
in the shadow pass, all fading into the fog from ≈ 300 u of view depth. The cumulus keeps clear of a
`cathedral` as the level's `vista` markers pitched 25° or less and a title camera pitched as low see
it, so moving a cathedral, such a vista or the title camera moves the clouds (no field of their
own). There is no forest border and no outer ground whatever `border` and `outerScenery` say
(`LevelLook.forestBorderOn` / `outerSceneryOn`; write `border: "none"` and `outerScenery: false` all
the same). The light is the sky city's palette (`SKY_KEYFRAMES` of
[`src/game/sky/SkyLook.js`](../../src/game/sky/SkyLook.js): a deep azure zenith reaching down to
≈ 10° over a pale, part-grey horizon by day that is also the fog's colour, a white-gold sun, a
bright cool bounce off the marble and the clouds, fog about a third under the game's, a deep starry
blue night), its post look (`SKY_POST`: the Neutral tone curve instead of ACES; on the diorama look
a faint vignette, no grain or chromatic aberration, a cool highlight lift that spares the gold and
near-neutral shadows, and by day an exposure and a sky fill that follow how open the camera's view
is — × 0.97 and a fill × 0.9 in a vista at its full weight and on a title with its own look, × 0.81
for the plain diorama camera, both faded in as the sun climbs from 27° to 46° —, and rain with a
thicker veil and more light) and its dome's (`SKY_DOME`: a narrow pale horizon band, whiter and
fuller clouds 8–30° up by day; [SKY_CITY.md §6.7](../contracts/SKY_CITY.md#67-the-look-srcgameskyskylookjs-c))
whatever the level's `climate` or `season`, and the camera dust a few gold motes drifting up
(`SKY_DUST`); a campaign's next level gets its own sky and the page's post look back, exactly.
Aurelis also sets `fogScale` 0.45, `godRays: false` and a fixed hour (`clock: false`, `timeOfDay`
10).

**The void.** The islands are the level's land tiles; the void is the built-in ` ` (space,
`{ "void": true }`, [§5](#5-built-in-tile-types-tile_types)): nothing is built there and nobody walks
there but on a bridge deck. Its height character is ignored, and the ground the engine reports over it is the base
(`TileMap.getHeight` → `baseY`, unless a bridge deck spans it), so a prop placed there stands far below
the islands: the floating types take an `opts.y`
([OBJECT_CATALOG.md](OBJECT_CATALOG.md#the-sky-city-aurelis)). Aurelis writes its void at level 12
(its bridged level), which the level checks read as the ground under a viaduct deck. Falls pour off
the islands' edges into the void and viaducts span it ([§8.4](#84-waterfalls-and-bridges)); the
islands' ground and edges wear the sky textures of the level's own legend characters
([§16](#16-custom-legend-characters)).

**What loads the sky kit** (`levelNeedsSkyKit(level)`, for data of any shape): an `environment.sky`;
an object of a type the sky city owns, except `vista`; a legend entry whose `top`, `side`, `lip` or
`riser` is a sky texture (`SKY_TEXTURE_NAMES`); a `bridge` with `opts.style: "viaduct"`; a `fence`
with `opts.style: "balustrade"`; a `marketStall` whose `opts.cloth` is a sky texture (`sky_awning`);
a `waterfall` with a finite `drop`. The kit is one dynamic chunk (`SkyKitParts.js`: the builders, the
undersides, the surroundings, the textures), loaded by `World.buildSteps` before the textures and the
terrain and by the editor at start; a level with none of these reasons never downloads it. A sky
texture named anywhere else (a house's `wall`) does not load it and draws the magenta fallback.

**Validation** (`normalizeSkyEnv`, run by `normalizeLevel`): well-formed data is kept as it is (the
same object, no default added) and the rest is repaired with a warning each
([§12](#12-normalisation-loading)). A `sky` that is no plain object is dropped whole. A number out of
its range is clamped: `edgeAO` 0–1, `haze` 0–2, `lowerClouds` 0–1.5; `clouds.y` −200…100, `cover`
0–1, `speed` 0–10; `underside.scale` 0.1–4, `max` 0–160; an island's `x` / `z` −400…528, `y`
−200…100, `r` 0.5–200, `spires` 0–64; a peak's `x` / `z` −400…528, `h` −100…300, `r` 1–400; every
`seed` ±1e9. A value of the wrong kind is dropped: a non-number, a colour that is not `#rrggbb`, a
`moss` / `crystals` that is no boolean, a `clouds` / `underside` that is no object, an `islands` /
`peaks` that is no array. An island without finite `x`, `z`, `y`, `r` or a peak without finite `x`,
`z`, `h`, `r` is dropped, and so is every island after the 32nd and every peak after the 12th. Other
keys are kept. `shiftLevelContent` moves the islands' and peaks' `x` / `z` with the content
([§17](#17-resizing-and-shifting)). No Level settings field: the editor keeps the object as it is.

## 10. Spawn (player start)

```json
"spawn": { "x": 19.5, "z": 24.2, "facing": "down" }
```

| Key | Type | Default | Meaning |
| --- | --- | --- | --- |
| `x`, `z` | number | `width / 2`, `depth / 2` | World position of the player start. |
| `facing` | `"down"` \| `"up"` \| `"left"` \| `"right"` | `"down"` | Initial facing (`down` faces the camera). Any other value becomes `"down"`. |
| other keys | any | — | Kept and written back (a tool or a newer engine may add fields). |

The spawn must be inside the map and on walkable ground or a bridge deck (`validateLevel`). The
editor refuses to play-test otherwise. The game itself only warns: if the spawn is not
standable it moves the player to the nearest standable spot (`Game._ensureStandingSpawn`). In a
campaign the spawn is also where an exit arrives that names no entrance and crosses no seam
([CAMPAIGN_FORMAT.md §4](CAMPAIGN_FORMAT.md#4-exits-and-entrances)).

The editor selects the player start with the id `"spawn"` (`SPAWN_ID`), which is therefore
reserved: no object may use it.

## 11. Objects

`objects` is an array of placed objects. Every object has a unique non-empty `id` and a `type`
from `OBJECT_TYPES`. There are three shapes:

| Placement | Shape | Types |
| --- | --- | --- |
| point | `{ id, type, x, z, rotation?, opts?, …fields }` | every type except the ones below |
| line | `{ id, type, x0, z0, x1, z1, opts?, …fields }` | `fence`, `bridge`, `garland` |
| rect | `{ id, type, minX, maxX, minZ, maxZ, …fields }` | `region`, `exit`, `event`, `skyDragon`, `vista` |

- `opts` is passed straight to the matching `PropFactory` method
  ([`src/engine/world/Props.js`](../../src/engine/world/Props.js)), so a file may set builder
  options that have no editor field.
- Ids: the editor generates `<type>_<n>` (`generateObjectId`); hand-written files may use any
  string (Emberfall uses readable ids like `elder`, `well`, `sign_plaza`). NPC ids are the handles
  for `window.__game.talkTo(id)` ([AUTOMATION_API.md](AUTOMATION_API.md)).
- Each translatable text carries its **text key** in the data, a GUID that keys its translation
  ([I18N.md §4.2](I18N.md#42-keys-and-lookup)): an object's optional `textKeys` holds the keys of
  its translatable fields (`{"text":["FD16…","638F…"]}`, parallel to the pages), and a script
  field's lines (`talk`, `run`) carry trailing `#line:<GUID>` tags. The keys are kept through
  every edit, so inserting a page, reordering lines or **renaming an object's id keeps its
  translations**; never edit them by hand
  ([OBJECT_CATALOG.md §13.3](OBJECT_CATALOG.md#133-translations)).
- Object order matters in two places: point lights of equal priority are ranked in object order
  ([OBJECT_CATALOG.md §4](OBJECT_CATALOG.md#4-point-lights-budget-and-priority)), and where regions
  overlap the first matching `region` in the array wins (HUD plate and arrival banner).
- Objects may lie outside the map rectangle (scenery trees past the edge are allowed).
- The combat types (`enemy`, `chest`, `waystone`; `combat: true` in the catalog) are ordinary
  point objects. An `enemy` group's optional `spotOffsets`, `area`, `seed`, `arena` and `gate` are
  all **relative** to its `x, z` and never written by default; an engine older than the combat
  types drops these objects with a `normalizeLevel` warning.
- The campaign types (`exit`, `entrance`; `campaign: true` in the catalog) join the levels of a
  campaign ([CAMPAIGN_FORMAT.md](CAMPAIGN_FORMAT.md)): an exit is a rect that leads to another
  level, an entrance a named arrival point. A level played on its own ignores both.
- The set-piece types (`fire`, `debris`, `crag`, `garland`, `skyDragon`; `setpiece: true` in the
  catalog), built for *Vanquish the Evil Dragon*, are ordinary objects too; `skyDragon` is also a
  combat type (its fields top-level, no `opts`), and an `enemy` group's set-piece `besiege` is a
  **world** point, not relative ([OBJECT_CATALOG.md](OBJECT_CATALOG.md#set-pieces-vanquish-the-evil-dragon)).
- The sky city's types (`owner: 'skycity'` in the catalog; the props of category **Sky**) are
  ordinary objects too. The floating ones (`halo`, `skyCrystal`, `runeCircle`, `lightBeam`,
  `floatingIsle`) stand at `opts.y` — an absolute world height, optional, no default — when it is
  set, else at the ground + `opts.lift` (over the void the ground is the base far below the islands,
  [§9.5](#95-environmentsky-the-sky-city)). The camera marker `vista` is a rect with top-level fields
  (`name`, `pitch` 8–80°, `distance` 8–90 or `null` for the level's, `lift` −5…30, `fov` 16–70° or
  `null` for 28°, `yaw` −60…60°, `blend` 0–30, `dof` 0–1.5, `minY` or `null`): while the player is in
  it the play camera takes its framing; it builds nothing and works on any level
  ([OBJECT_CATALOG.md](OBJECT_CATALOG.md#vista)).
- Any object may carry the optional story conditions `when` and `unless` (story flag names; never
  written by default): in a campaign the object exists only while `when` is set and is gone once
  `unless` is set — live for the `LIVE_STORY_TYPES` (villagers, the props that stand alone, the
  combat objects …), decided when the level is entered for the rest
  ([STORY_SCRIPT.md §9.5](STORY_SCRIPT.md#95-objects-that-come-and-go)); a level played on its own
  without a story keeps every object. A villager may carry `flag`, the story flag a conversation with it sets.

Every type, its fields, defaults and ranges, and what the game builds from it are specified in
[OBJECT_CATALOG.md](OBJECT_CATALOG.md).

## 12. Normalisation (loading)

`parseLevel(textOrObject)` = `JSON.parse` (if given a string) + `normalizeLevel(raw)`, which
returns `{ level, warnings }`. Every loader (game, editor, storage, generators) uses it.

**Throws** (the level cannot be opened):

- `Level data is not an object` — `null`, an array or a primitive;
- `Unknown level format "<format>"` — `format` present and not `"luminati-level"`;
- `Not a Luminati level (no "format": "luminati-level" and no tiles)` — neither `format` nor a
  `tiles` / `heights` array (so a `package.json` never opens as a blank map);
- JSON syntax errors (from `JSON.parse`).

**Repairs with a warning:**

| Situation | Repair | Warning text |
| --- | --- | --- |
| `version` > 1 | loaded as v1 | `Level version N is newer than this engine (1); some data may be ignored.` |
| no `tiles` | rows of `g` | `Level has no tiles; filled with grass.` |
| unknown tile character | replaced with `g` | `Unknown tile char "Q" in row 3; replaced with grass.` (one per occurrence) |
| `tiles` row count ≠ `depth` | padded / truncated | `Row count N ≠ depth D; padded / truncated.` |
| unknown object `type` — anything but a string naming one of the catalog's own types: a misspelt name, an `Object.prototype` name (`"constructor"`, `"__proto__"`, `"toString"` …), a number, an array or an object | object **dropped** | `Unknown object type "t" skipped.` (a value that is not a string is shown as JSON: `["house"]`) |
| a `legend` key that is not exactly one character (`"ab"`, `"constructor"`) | kept in the file; no tile can use it (the editor's palette and painting leave it out) | `Legend key "k" is not a single character; no tile can use it.` |
| duplicate or reserved (`"spawn"`) object id | renamed to a fresh `<type>_<n>` not used anywhere in the file (of two objects with the same id, the first keeps it; `"spawn"` is always renamed) | `Duplicate object id "a" renamed to "b".` / `Object id "spawn" is reserved for the player start; renamed to "b".` |
| an object's `textKeys` with a malformed key, an unknown field, a key of a field the object does not hold, or a key list longer than its field (a choice list longer than its page's) | the entry dropped (a malformed key in a list becomes `null`), the list cut ([I18N.md §4.2](I18N.md#42-keys-and-lookup)) | `Object "id": N malformed or unknown text key(s) dropped (…).` |
| the level's `textKeys` with a malformed key, an unknown field, or a key of a title line `environment.title` does not hold as a string (a blank `subtitle` keeps its key) | the entry dropped | `textKeys: N malformed or unknown text key(s) dropped (…).` |
| a text key of lower-case hex digits (an object's or the level's) | written in upper case | `Object "id": N text key(s) of lower-case digits written in upper case.` / `textKeys: N text key(s) …` |
| a value of *The Bells of Evermere*'s environment fields the game cannot use — `season`, `aurora`, `frost`, `states`, `cinematic.streakThreshold`, `foliage.cropAreas` ([§9.2](#92-optional-fields)) | dropped from a fresh copy (`normalizeSeasonEnv`): the whole field when it has the wrong shape, else the bad keys and entries one by one | `environment.<path> <value> dropped.` (e.g. `environment.frost.patches[3] {…} dropped.`, `environment.states[0].time 30 dropped.`) |
| a value of `environment.sky` the game cannot use ([§9.5](#95-environmentsky-the-sky-city)) | in a fresh copy (`normalizeSkyEnv`): a number out of its range clamped; a value of the wrong kind, a list entry without its finite position and size and every entry past the cap dropped; a `sky` that is no plain object dropped whole | `environment.sky.<path> <value> clamped to <n>.` / `environment.sky.<path> <value> dropped.` (e.g. `environment.sky.haze 5 clamped to 2.`, `environment.sky.clouds.color red dropped.`, `environment.sky.islands[0] {"x":1,"z":2} dropped.`) |

**Repairs without a warning:**

- an object with a missing or empty `id` gets a fresh `<type>_<n>` **silently** (no warning);
- `width` / `depth` are clamped to 8…128; rows are cut to `width`; a short `tiles` row is padded
  with its own last character (a missing row with `g`); a short `heights` row with its last
  character (a missing row with `0`);
- height characters are rewritten to the canonical form (`A`–`Z` → `a`–`z`, invalid → `0`);
- the legend becomes `{ ...defaultLegend(), ...file.legend }`: built-in characters come first,
  in `TILE_TYPES` order (a file may redefine them), then the file's own characters in file order;
- `environment` becomes `{ ...DEFAULT_ENVIRONMENT, ...file.environment }`;
  `water` becomes `{ ...DEFAULT_WATER, ...file.water }` (a malformed `flow` is reset);
- `spawn.x` / `spawn.z` default to the map centre, an invalid `facing` becomes `"down"`;
- `name` / `subtitle` / `author` / `description` are converted to strings; `waterLevel` falls
  back to `0.4` (as in a new level) when it is not a finite number;
- a value that `String()` or `Number()` cannot convert — a JSON object with its own `toString`
  key, such as `{"toString": 1}` — never aborts the load: a text field gets its default
  (`"Untitled"` for `name`, `""` for the others), a `tiles` / `heights` row counts as empty, a
  number is treated like any other non-number (`waterLevel` 0.4, the spawn the map centre, an
  object position or rect bound its default, `width` / `depth` the minimum 8), and an object `id`
  becomes empty and is renamed; where the load keeps values as they are — any other field of an
  object (at any depth: `name`, `portraitColor`, `opts` texture names …), a legend entry's
  fields, `environment` and `water` — such a value is dropped and the default applies (an array
  element becomes `null`), so nothing reads it later;
- each object goes through `normalizeObject` ([OBJECT_CATALOG.md §2](OBJECT_CATALOG.md#2-object-shapes-and-normalisation)):
  missing catalog defaults are added (the object's own keys keep their order, new keys are
  appended), positions and `rotation` are coerced to numbers, a reversed rect is swapped, and the
  legacy absolute NPC / critter fields `talkPoint`, `bounds`, `spots` are converted to the
  relative `talkOffset`, `area`, `spotOffsets`;
- unknown top-level fields are kept (except `__proto__`, `constructor`, `prototype` and
  `undefined` values). The level's `textKeys` keeps its place among them, cleaned as above (it is
  dropped when nothing is left).

**Names are matched as own keys.** Every name the engine, the game and the editor read from a
level — object `type`, legend `stairs` and texture names, waterfall / NPC / spawn `facing`, tree,
critter and enemy `kind`, NPC `preset`, `behaviour`, `action` and `script`, emitter `preset`,
colour names, `environment.weather` … — is looked up only among the **own** keys of its table
(`isOwnKey` / `ownValue` in [`src/engine/utils/own.js`](../../src/engine/utils/own.js), or an
equivalent test such as a list's `includes`). An
`Object.prototype` member name (`"constructor"`, `"__proto__"`, `"toString"`,
`"hasOwnProperty"` …) is therefore unknown like any misspelt name and gets that field's
documented fallback (fixed on 2026-10-01, KNOWN_ISSUES LVL-17). An NPC's `item` is an ordinary
name: `"constructor"` is just another item. Colours that three.js parses itself (a `light`'s
`color`, a particle area's `params` colours) are tested the same way since 2026-10-07: three.js
would turn `"constructor"` and `"__proto__"` into black, so such a name warns and acts as
unknown — the light takes its default colour (#ffb46b), the particles turn white as for any
unknown CSS name (KNOWN_ISSUES LVL-19, resolved).

The game logs normalisation warnings to the console (`[Luminati] <source>: <warning>`); the editor
shows them in an "Opened with warnings" dialog.

## 13. Validation

`validateLevel(level)` returns the hard errors that make a normalised level unplayable (an empty
array means OK):

| Error | When |
| --- | --- |
| `tiles row count does not match depth` / `heights row count does not match depth` | never after `normalizeLevel` (it pads) |
| `tiles row j has length n` / `heights row j has length n` | never after `normalizeLevel` |
| `spawn is outside the map` | `x < 0`, `z < 0`, `x ≥ width` or `z ≥ depth` |
| `spawn is not on walkable ground` | not `isWalkablePoint` (a walkable tile or a bridge deck) |

Who acts on it:

- **Editor play-test** (F5 / Play) refuses to start and shows the problems in plain words.
  **Level › Check for problems** shows them together with soft warnings (bridge ends that are
  too high a step, objects outside the map, no villagers, houses without a knock text, walkable
  ground that reaches the map edge).
- **The game** logs them as console warnings and plays anyway (the spawn is moved ashore).
- **`tools/make-starfall-vale.mjs`** runs a much stricter validation (zero warnings, reachability,
  sightlines, route lengths) before it writes its file; see
  [../design/levels/starfall-vale.md](../design/levels/starfall-vale.md).
  **`tools/make-cinderwatch-pass.mjs`** adds the combat rules (enemy start spots, homes away from
  the spawn, boar runs, archer sightlines, the boss arena, occlusion of every fight at three camera
  yaws); see [../design/levels/cinderwatch-pass.md](../design/levels/cinderwatch-pass.md).
  **`tools/make-aurelis.mjs`** (the sky city) runs the shared level checks, whose sky rules apply on
  a level with `environment.sky` (a bridge may span the void instead of water, a fall with a `drop`
  over the void needs water above and across its lip, the floating props and anything with an
  `opts.y` may hang over the void), plus its own plan, routes and coverage; see
  [../design/levels/aurelis.md](../design/levels/aurelis.md).

## 14. Serialisation (byte-stable writing)

`serializeLevel(level)` writes pretty JSON with **one line per legend entry, per tile row, per
height row and per object**, so files are readable and diffs stay small:

```text
{
  "format": "luminati-level",        ← 12 lines, one per scalar/object field, in this order:
  "version": 1,                         format version name subtitle author description
  …                                     width depth waterLevel water environment spawn
  "spawn": {"x":8.5,"z":10.5,"facing":"up"},
  "legend": {
    "g": {"top":"grass",…},           ← one line per legend entry
    …
  },
  "tiles": [
    "TTTT…",                           ← one line per row
  ],
  "heights": [ … ],
  "objects": [
    {"id":"house_1","type":"house",…}, ← one line per object
  ]                                     ← "]," when textKeys or unknown fields follow
  "textKeys": {"subtitle":"668F…",…}   ← the level's own text keys (when it has any), one line
  "extra": …                            ← unknown top-level fields, one per line
}
```

Rules:

- Two-space indentation for top-level keys, four for legend entries, rows and objects; every
  value on a line is compact `JSON.stringify` output (no spaces; non-ASCII characters are written
  as UTF-8, not escaped).
- The file ends with exactly one `\n`. Line endings are LF (the repository's `.gitattributes`
  normalises them).
- Object keys keep their order: `createObject` writes `id`, `type`, the position, then the
  catalog defaults, then overrides; `normalizeObject` keeps the order of a loaded object and
  appends defaults it lacks.
- The level's `textKeys` (when it has any) is written on one line after `objects`, in its place
  among the unknown top-level fields: the order the loaded file had (a field the file has before it
  stays before it). An older engine keeps it as an unknown field.
- `serializeLevel` expects a **normalised** level (all known top-level fields present).

**Byte stability.** For any file that `serializeLevel` wrote, `serializeLevel(parseLevel(text).level) === text`.
Opening a level in the editor and saving it unchanged leaves `git diff` empty. All six shipped
levels (`emberfall`, `starfall-vale`, `brightwater-crossing`, `sample-hamlet`, `cinderwatch-pass`,
`gildhaven`) round-trip byte-identically with zero warnings, their text keys included, and so does
the generated sky city `aurelis` (its `environment.sky` too). A file
written by hand in another layout is rewritten into this layout on its first save.

Quick check from the repository root (Node 20+ reads the ES modules directly):

```bash
node --input-type=module -e "
import fs from 'node:fs';
import { parseLevel, serializeLevel, validateLevel } from './src/engine/level/LevelFormat.js';
const text = fs.readFileSync('public/levels/emberfall.json', 'utf8');
const { level, warnings } = parseLevel(text);
console.log({ warnings, errors: validateLevel(level), byteStable: serializeLevel(level) === text });
"
```

## 15. Versioning and forward compatibility

The format is **v1**; every change so far has been additive (new optional fields), except the
format id itself, renamed with the engine: a file with the former id is refused like any
other unknown format (change its `"format"` to `"luminati-level"` to open it). Rules for evolving
it (from [CLAUDE.md](../../CLAUDE.md) and the contract): never rename a field or change its
meaning; add optional fields whose absence keeps the old behaviour; document them here and in the
contract.

What survives a load → save cycle in this engine:

| Data | Kept? |
| --- | --- |
| unknown top-level fields | yes, written after `objects` |
| `textKeys` (the level's and its objects') | yes, cleaned ([§12](#12-normalisation-loading)); the level's keeps its place among the unknown top-level fields |
| unknown keys in `environment`, `water`, `spawn`, legend entries | yes |
| unknown keys inside an object (including inside `opts`) | yes |
| unknown **object types** | **no** — dropped with a warning |
| `version` | rewritten as `1` |

A file whose `version` is greater than 1 opens with a warning. The editor remembers that and,
before overwriting that same project file or browser slot, asks "Overwrite a newer level file?"
(saving writes it as version 1; data this editor does not know may be lost).

## 16. Custom legend characters

A level may add its own characters to `legend` (any single character not used by the built-in
palette, or a built-in one redefined; a longer key is kept but unusable, [§4.2](#42-legend-entries)).
Starfall Vale adds two:

```json
"e": {"top":"riverbed","side":"cliff","water":true,"walkable":false,"flow":[0.45,0]},
":": {"top":"dirt_path","side":"dirt_side","walkable":false}
```

- `e` is a river that flows **east** (per-tile flow array).
- `:` is the road beyond the forest border: it looks like a dirt path but cannot be walked on.

Cinderwatch Pass uses the same `e` for its glade brook, and adds `q`, dressed stone for its
quarry's cut faces and stacked blocks:

```json
"q": {"top":"stone_tiles","side":"stone_wall","walkable":false}
```

*The Bells of Evermere*'s levels dress their ground the same way, with the season kit's seventeen
textures (`SEASON_TEXTURE_NAMES` in `src/engine/pixel/textures/names.js`: `spring_grass`,
`blossom_grass`, `spring_grass_side`, `autumn_grass`, `autumn_grass_side`, `stubble`,
`fallen_leaves`, `limestone`, `limestone_cliff`, `cove_sand`, `slate_cobble`, `frost_cobble`,
`snow_top`, `snow_path`, `snow_side`, `ice_top`, `ice_cliff`) in their own characters (the
generator's `legendFor(season)`; the recipes: [SEASONS_LOOK.md §3.1](../design/SEASONS_LOOK.md#31-legend-recipes)):

```json
"y": {"top":"spring_grass","side":"cliff","lip":"spring_grass_side","walkable":true},
"I": {"top":"ice_top","side":"ice_cliff","walkable":false}
```

A legend that names one of them (as `top`, `side`, `lip` or `riser`) loads the season kit, which
registers the tops' fringes, brims and map colours; these tops grow their season's ground growth by
the **top texture**, not by the character (`SEASON_GROWTH`,
[SEASONS_LOOK.md §5](../design/SEASONS_LOOK.md#5-ground-growth)). A level that names none never
loads the kit.

The sky city's islands ([§9.5](#95-environmentsky-the-sky-city)) wear the sky kit's twenty-six
textures (`SKY_TEXTURE_NAMES` in `src/engine/pixel/textures/names.js`; painted by
`src/engine/pixel/textures/sky.js`). Those made for tiles: the tops `sky_paving` (marble slabs with
gold seams), `sky_plaza` (a diamond pattern with gold stars) and `sky_inlay` (marble with a gold
inlay band) — the paving's and the plaza's highlights rolled off, so the white floors stay under
the clip in the opened views —; the sides `sky_rock` (upright rose-beige rock shards, 32 × 64 with
world v = y / 4, which the undersides' facets continue) and `sky_marble` (large polished panels with
faint light joints); the lips `sky_lip` (grass and moss over the rock's shards) and `sky_marble_lip`
(a cornice with a gold band); `sky_marble` as a stair riser. *Aurelis* defines each marble ground
twice — rock-sided where it meets the void, marble-sided inside (terraces, canal walls) — and
redefines the built-in grass, stairs and water characters with sky textures; its lawn characters
(`g` and `G` on the sky city's olive lawn `sky_lawn`, `f` on `sky_lawn_flowers` — the Gardens of
Aster's beds, its only lawns; the built-in grass tops until 2026-10-29) set `fringe` and `overhang`
false, so no grass spills onto the marble and no grassy brim hangs over a rim:

```json
"g": {"top":"sky_lawn","side":"sky_rock","lip":"sky_lip","walkable":true,"fringe":false,"overhang":false},
"M": {"top":"sky_paving","side":"sky_rock","lip":"sky_marble_lip"},
"N": {"top":"sky_paving","side":"sky_marble","lip":"sky_marble_lip"},
"^": {"top":"sky_paving","side":"sky_marble","riser":"sky_marble","stairs":"N","walkable":true},
"~": {"top":"sky_paving","side":"sky_rock","lip":"sky_marble_lip","water":true,"walkable":false},
" ": {"void":true}
```

A legend that names a sky texture (as `top`, `side`, `lip` or `riser`) loads the sky kit, which
registers the textures and the tops' map colours (`sky_paving` `#e6dfd0`, `sky_plaza` `#ece6d8`,
`sky_inlay` `#e4cd8c`) and minimap classes. The marble tops are neither organic (no quarter turns)
nor grass nor fringe receivers; the player's footsteps on them are stone, and the level checks count
them as streets. The sky lawns (`sky_lawn`, `sky_lawn_flowers`; 2026-10-29) are: the kit registers
them as organic and grass tops (turned per tile like the built-in grass), with the map colours
`#6a6438` / `#77703f`, and on a grassy character (`g G f`) the ground detail grows the sky kit's
olive meadow on them instead of the green one.

How custom characters behave:

- Terrain, water, walkability and stairs follow the definition exactly like built-in tiles.
- The editor's tile palette shows them in a **Custom** group (`Custom “e” (riverbed)`), after the
  built-in categories, so they can be painted like any other tile; the Eyedropper (I) picks them
  too. They survive editing and saving. The editor has no UI to *create* a legend entry: add it to
  the file (or the generator), or from a script in the open editor with
  `__editor.state.setLevelProps({ legend: { ...__editor.state.level.legend, e: { … } } })`
  (one undo step; `setLevelProps` replaces `legend` as a whole).
- The 2D maps colour a custom character by its definition: water colour for water, otherwise a
  colour for its `top` texture.
- Ground foliage, border trees and the minimap's forest drawing key on the **character**
  ([§5](#5-built-in-tile-types-tile_types)), so a custom character gets no grass tufts, flowers or
  border trees.
- Redefining a built-in character (e.g. giving `~` a different flow) is allowed; the file's
  definition replaces the built-in one for that level.

## 17. Resizing and shifting

`resizeLevel(level, width, depth, { anchor = 'c', fill = 'g', fillLevel })` returns a new level;
`anchor` is one of `nw n ne w c e sw s se` (which side the old content sticks to), new tiles get
`fill` at `fillLevel` (default: the level of the top-left tile). `shiftLevelContent(level, dx, dz)`
moves, in place, every absolute position with the content:

- the spawn; every object's `x`/`z`, `x0`…`z1` and rect corners; the legacy absolute `bounds`,
  `spots` and `talkPoint` of NPCs and critters;
- `environment.camera.bounds` (single rect or near / mid / far), `godRayAreas`,
  `foliage.flowerAreas`, `foliage.shrubAreas`, `forest.areas`, `titleCamera.x` / `.z` and a sky
  level's distant `sky.islands` and `sky.peaks` (`x` / `z`).

Relative fields (`talkOffset`, `area`, `spotOffsets`) need no change. Shifted values are rounded
to 1e-6, so growing a level and shrinking it back is an exact identity. Objects that end up
outside the map are kept.

## 18. A complete example level

"Mossbrook" is a 16 × 12 level with a terrace reached by a two-tile stair flight, a still pond with
fireflies, a cottage with a knock text and a lit door lantern, a lamppost, a signpost, a birch,
a villager who offers a pear, three chickens and two regions (the terrace one only counts above
height 1.5 and shows an arrival banner). This exact text loads with zero warnings, passes
`validateLevel`, round-trips byte-identically through `parseLevel` → `serializeLevel`, and plays
in the game (the player climbs the stairs to "The Terrace"; the door of `house_1` is
interactable).

```json
{
  "format": "luminati-level",
  "version": 1,
  "name": "Mossbrook",
  "subtitle": "A Tiny Example",
  "author": "Luminati docs",
  "description": "The example level of docs/specs/LEVEL_FORMAT.md.",
  "width": 16,
  "depth": 12,
  "waterLevel": 0.4,
  "water": {"flow":[0,0.45],"reflect":0.2,"neutral":0.2},
  "environment": {"timeOfDay":17.2,"clock":true,"weather":"clear","border":"forest","outerScenery":true,"godRays":true,"dust":true,"music":true,"camera":null,"highGround":null,"title":{"subtitle":"An example level"}},
  "spawn": {"x":8.5,"z":10.5,"facing":"up"},
  "legend": {
    "g": {"top":"grass","side":"cliff","lip":"grass_side","walkable":true},
    "G": {"top":"grass_dark","side":"cliff","lip":"grass_side","walkable":true},
    "f": {"top":"grass_flowers","side":"cliff","lip":"grass_side","walkable":true},
    "F": {"top":"farmland","side":"dirt_side","walkable":true},
    "s": {"top":"sand","side":"dirt_side","walkable":true},
    "m": {"top":"moss_stone","side":"cliff","walkable":true},
    ".": {"top":"dirt_path","side":"dirt_side","walkable":true},
    "d": {"top":"dirt","side":"dirt_side","walkable":true},
    "c": {"top":"cobblestone","side":"stone_wall","walkable":true},
    "k": {"top":"stone_tiles","side":"stone_wall","walkable":true},
    "b": {"top":"wood_deck","side":"wood_planks_dark","walkable":true},
    "~": {"top":"riverbed","side":"cliff","water":true,"walkable":false},
    "p": {"top":"riverbed","side":"cliff","water":true,"walkable":false,"flow":0.45},
    "w": {"top":"riverbed","side":"cliff","water":true,"walkable":false,"flow":2.2},
    "o": {"top":"riverbed","side":"cliff","water":true,"walkable":false,"flow":0},
    "^": {"top":"cobblestone","side":"stone_wall","riser":"stone_wall","stairs":"N","walkable":true},
    "v": {"top":"cobblestone","side":"stone_wall","riser":"stone_wall","stairs":"S","walkable":true},
    ">": {"top":"cobblestone","side":"stone_wall","riser":"stone_wall","stairs":"E","walkable":true},
    "<": {"top":"cobblestone","side":"stone_wall","riser":"stone_wall","stairs":"W","walkable":true},
    "T": {"top":"grass_dark","side":"cliff","lip":"grass_side","walkable":false},
    "x": {"top":"moss_stone","side":"cliff","walkable":false},
    " ": {"void":true}
  },
  "tiles": [
    "TTTTTTTTTTTTTTTT",
    "TggggggGGGGGGggT",
    "TgggggfGGGGGGggT",
    "Tggggggcccc^cggT",
    "Tg....ccccc^ccgT",
    "Tg.ggg.ggggggggT",
    "Tg.gooogggffgggT",
    "Tg.goooggggffggT",
    "Tg.gggggggggxggT",
    "Tg............gT",
    "TggggggggggggggT",
    "TTTTTTTTTTTTTTTT"
  ],
  "heights": [
    "4444444444444444",
    "4444444444444444",
    "4444444444444444",
    "2222222222232222",
    "2222222222222222",
    "2222222222222222",
    "2222111222222222",
    "2222111222222222",
    "2222222222222222",
    "2222222222222222",
    "2222222222222222",
    "2222222222222222"
  ],
  "objects": [
    {"id":"house_1","type":"house","x":9,"z":6.5,"rotation":0,"name":"Mill cottage","light":true,"text":["Nobody answers. A cat watches you from the window."],"opts":{"width":4,"depth":3,"stories":1,"wall":"timber_frame","upperWall":"","roof":"roof_blue","chimney":true,"shutters":true,"sign":false,"doorHood":false,"woodpile":false,"gableFront":false,"seed":1}},
    {"id":"lamppost_1","type":"lamppost","x":7.5,"z":4.5,"rotation":0,"opts":{"style":"arm"}},
    {"id":"signpost_1","type":"signpost","x":14.5,"z":9.5,"rotation":-1.5708,"speaker":"Signpost","text":["← Mossbrook Green","↑ The terrace"],"opts":{"boards":2}},
    {"id":"tree_1","type":"tree","x":13.5,"z":1.8,"collider":true,"opts":{"kind":"birch","height":4.2,"seed":3}},
    {"id":"npc_1","type":"npc","x":13.5,"z":7.5,"name":"Wren","preset":"farmer","facing":"down","wander":1.2,"speed":1,"portraitColor":"#c9a45c","action":"shop","item":"Pear","behaviour":"wander","script":"","dialogue":["Morning! The {pond} is full of frogs this year.",{"text":"Fancy a pear?","choices":["No thanks","Yes, please"]}]},
    {"id":"critters_1","type":"critters","x":12.5,"z":5.5,"kind":"chicken","count":3,"radius":1.2},
    {"id":"emitter_1","type":"emitter","x":5.5,"z":7,"preset":"fireflies","size":[4,1.5,3],"count":14,"dy":0.8},
    {"id":"region_1","type":"region","minX":1,"maxX":15,"minZ":1,"maxZ":3,"name":"The Terrace","sub":"","minY":1.5,"banner":"Above the green"},
    {"id":"region_2","type":"region","minX":1,"maxX":15,"minZ":3,"maxZ":11,"name":"Mossbrook Green","sub":"","minY":null,"banner":""}
  ]
}
```

Things to notice:

- Rows 1–2 are a terrace at level 4 (y = 2); the ground is level 2 (y = 1), a two-level cliff.
  Column 11 holds the flight: a `^` at level 3 in row 3 and a `^` at level 2 in row 4.
- The pond tiles (`o`) sit at level 1: bed y = 0.5, and since the global `waterLevel` 0.4 is below
  the bed, they get an automatic surface 0.35 above it (y = 0.85).
- The `T` ring is the forest border; with `border: "forest"` it fills with trees.
- The NPC's last page is a choice, so it decides the `shop` action: "Yes, please" (any answer but
  the first) gives the player a Pear.
- The file does not need the full legend: a hand-written file may omit `legend` entirely (the
  built-in legend is merged in) and even most fields. The minimal loadable level is
  `{"format":"luminati-level","tiles":["gggggggg", …8 rows]}`; saving it once writes the full form.

To play it: save it as `public/levels/mossbrook.json` and open `game.html?level=mossbrook` (the
launcher, `index.html`, lists it with Play and Edit links), or from a page console:
`window.__luminati.playLocal(levelObject, 'mossbrook')` ([AUTOMATION_API.md](AUTOMATION_API.md)).

## 19. Checklist for hand-written and generated levels

- `format` is `"luminati-level"`; every row of `tiles` and `heights` has exactly `width` characters
  and there are exactly `depth` rows.
- Every tile character is in the legend (built-in or your own), and every legend key is one
  character.
- The spawn stands on walkable ground (or a bridge deck) inside the map.
- Height differences of two or more levels have stairs or a bridge wherever the player should
  cross.
- Object ids are unique, non-empty and never `spawn`.
- Run the file through `parseLevel` and expect **zero warnings**; run `validateLevel` and expect
  `[]`; check `serializeLevel(parseLevel(text).level) === text` for byte stability (generators:
  write exactly `serializeLevel` output).
- Generators: type the raw level and the option bags with the level types and run
  `npm run typecheck` — a wrongly shaped spawn, environment key or object field then fails before
  the file is written.
- Generated levels: re-run the generator instead of hand-editing its output
  (`node tools/make-starfall-vale.mjs`, `node tools/make-sample-hamlet.mjs`,
  `node tools/make-cinderwatch-pass.mjs`, `node tools/make-gildhaven.mjs`,
  `node tools/make-aurelis.mjs`). A generator keys its output itself and fails on any text-key
  problem.
- Text keys: never write `textKeys` or `#line:` tags by hand. After a hand edit of a level's
  texts, run `npm run i18n:keys -- --check <file>` (`--assign` gives new texts their keys,
  `--fix` splits a key whose copies now differ), then `npm run i18n:check` for lines that need a
  translator ([I18N.md §4.10](I18N.md#410-keys-through-edits-the-editor-the-generators-the-tools)).
- Play it: `npm run check -- --page=game.html --query="level=<name>&autostart=1" --out=<name>`
  and read the screenshots ([../development/TESTING_AND_VERIFICATION.md](../development/TESTING_AND_VERIFICATION.md)).
