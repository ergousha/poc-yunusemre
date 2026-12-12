# Object catalog

> **Purpose.** The normative reference for every object type a Luminati level can contain: its
> category and placement, every field with type, default and editor range, what the game builds
> from it (geometry, colliders, point lights and their priority, emissive materials, particle
> emitters, interactions), and the behaviour of villagers (dialogue syntax, built-in actions,
> behaviours, hand-written scripts), critters, particle areas and region banners.
>
> **Audience.** Level designers and tool authors writing objects by hand or in generators; engine,
> game and editor developers adding or changing object types; AI agents reading or writing levels.
>
> **Source of truth.** [`src/engine/level/ObjectCatalog.js`](../../src/engine/level/ObjectCatalog.js)
> (`OBJECT_TYPES`, defaults, inspector fields, `normalizeObject`, dialogue text helpers,
> `critterStartPoints`), [`src/engine/level/ObjectBuilder.js`](../../src/engine/level/ObjectBuilder.js)
> (`LevelObjectBuilder`, `LIGHT_PRIORITY`, `bridgeDeckHeight`, `buildWaterfall`),
> [`src/engine/world/Props.js`](../../src/engine/world/Props.js) and
> [`src/engine/world/props/`](../../src/engine/world/props/) (the prop builders; the sky city's in
> [`src/engine/world/sky/`](../../src/engine/world/sky/)),
> [`src/game/World.js`](../../src/game/World.js) (how the game wires built objects),
> [`src/game/Game.js`](../../src/game/Game.js), [`src/game/Npc.js`](../../src/game/Npc.js),
> [`src/game/dialogue.js`](../../src/game/dialogue.js), [`src/game/Critters.js`](../../src/game/Critters.js),
> [`src/engine/fx/Particles.js`](../../src/engine/fx/Particles.js),
> [`src/game/Weather.js`](../../src/game/Weather.js). The binding contract is
> [contracts/LEVEL_EDITOR.md §2–§3](../contracts/LEVEL_EDITOR.md). Where they disagree, the code
> wins. The object types are also declared for the type check in
> [`src/engine/level/types.d.ts`](../../src/engine/level/types.d.ts) ([§15](#15-extending-the-catalog)).
>
> **Related.** [LEVEL_FORMAT.md](LEVEL_FORMAT.md) (the file around the objects) ·
> [AUTOMATION_API.md](AUTOMATION_API.md) (`talkTo(id)` and friends) ·
> [../architecture/modules/world.md](../architecture/modules/world.md) (PropFactory, TileMap, Water) ·
> [../architecture/modules/fx.md](../architecture/modules/fx.md) (particles) ·
> [../architecture/modules/lighting.md](../architecture/modules/lighting.md) (LightPool) ·
> [../architecture/GAME.md](../architecture/GAME.md) (the game loop) ·
> [../user/LEVEL_EDITOR_GUIDE.md](../user/LEVEL_EDITOR_GUIDE.md) (placing objects in the editor) ·
> [../design/LEVEL_DESIGN_GUIDE.md](../design/LEVEL_DESIGN_GUIDE.md)

---

## Contents

1. [Summary of all types](#1-summary-of-all-types)
2. [Object shapes and normalisation](#2-object-shapes-and-normalisation)
3. [How the game builds objects](#3-how-the-game-builds-objects)
4. [Point lights: budget and priority](#4-point-lights-budget-and-priority)
5. Types — Buildings: [house](#house) · [windmill](#windmill) · [well](#well) · [marketStall](#marketstall)
6. Types — Nature: [tree](#tree) · [rock](#rock) · [haystack](#haystack)
7. Types — Lights: [lamppost](#lamppost) · [wallTorch](#walltorch) · [campfire](#campfire) · [light](#light)
8. Types — Props: [bench](#bench) · [barrel](#barrel) · [crate](#crate) · [crateStack](#cratestack) · [flowerbox](#flowerbox) · [signpost](#signpost) · [Interior](#interior): [bed](#bed) · [table](#table) · [chair](#chair) · [shelf](#shelf) · [hearth](#hearth) · [counter](#counter) · [rug](#rug) · [staircase](#staircase) · [wardrobe](#wardrobe) · [wallWindow](#wallwindow) · [sacks](#sacks)
9. Types — Structures: [fence](#fence) · [bridge](#bridge)
10. Types — Water: [waterfall](#waterfall)
11. Types — Characters: [npc](#npc) · [critters](#critters)
12. Types — Markers: [emitter](#emitter) · [region](#region) · [exit](#exit) · [entrance](#entrance) · [event](#event) · [marker](#marker) · Combat: [enemy](#enemy) · [chest](#chest) · [waystone](#waystone) · [Set pieces (Vanquish the Evil Dragon)](#set-pieces-vanquish-the-evil-dragon): [fire](#fire) · [debris](#debris) · [crag](#crag) · [garland](#garland) · [skyDragon](#skydragon) · [The Bells of Evermere](#the-bells-of-evermere): [belfry](#belfry) · [ship](#ship) · [monument](#monument) · [smithy](#smithy) · [The sky city (Aurelis)](#the-sky-city-aurelis): [cathedral](#cathedral) · [spire](#spire) · [pavilion](#pavilion) · [arcade](#arcade) · [villa](#villa) · [halo](#halo) · [skyCrystal](#skycrystal) · [runeCircle](#runecircle) · [lightBeam](#lightbeam) · [skyStatue](#skystatue) · [skyBanner](#skybanner) · [planter](#planter) · [floatingIsle](#floatingisle) · [vista](#vista)
13. [Text fields and dialogue syntax](#13-text-fields-and-dialogue-syntax)
14. [NPC actions, behaviours and scripts](#14-npc-actions-behaviours-and-scripts)
15. [Extending the catalog](#15-extending-the-catalog)

---

## 1. Summary of all types

`OBJECT_TYPES[type]` = `{ label, category, placement, kind, glyph, color, radius, rotatable?, snap?, help?, defaults, fields, combat?, campaign?, story?, interior?, setpiece?, owner? }`.
`combat: true` marks the combat-only types (`enemy`, `chest`, `waystone`,
[COMBAT.md §14](../contracts/COMBAT.md#14-level-data), and the set piece `skyDragon`): an `enemy`
object turns combat on for its level, and the combat demo [Cinderwatch Pass](../design/levels/cinderwatch-pass.md) covers them
but the set piece (Starfall Vale's coverage check skips them).
`campaign: true` marks the two campaign types (`exit`, `entrance`): a level played on its own
ignores them, a campaign uses them to travel between its levels ([the campaign format](CAMPAIGN_FORMAT.md)); Starfall Vale's coverage skips them too.
`story: true` marks the two story types (`event`, `marker` — [STORY_SCRIPT.md](STORY_SCRIPT.md)):
read by the story runtime (a level with an `event` gets it also when played on its own); the demo
campaign's generator covers them, Starfall Vale's coverage skips them.
`interior: true` marks the furniture of rooms (`bed`, `table`, `chair`, `shelf`, `hearth`,
`counter`, `rug`, `staircase`, `wardrobe`, `wallWindow`, `sacks` — [Interior](#interior)), category
**Interior**: ordinary props anywhere, made for the room levels (`environment.interior`); the
interiors demo's generator covers them, Starfall Vale's coverage skips them (`isInteriorType`).
`setpiece: true` marks the set-piece types built for *Vanquish the Evil Dragon* (`fire`, `debris`,
`crag`, `garland`, `skyDragon` — [Set pieces](#set-pieces-vanquish-the-evil-dragon), the binding
contract is [DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md)): the dragon campaign's generator covers them, Starfall Vale's and
Cinderwatch Pass's coverage skip them (`isSetpieceType`); likewise the set-piece villager
behaviours (`SETPIECE_BEHAVIOURS`) and enemy kinds (`ENEMY_INFO[k].setpiece`).
`owner: 'evermere'` marks the types of *The Bells of Evermere* (`belfry`, `ship`, `monument`, `smithy` —
the binding contract is [EVERMERE_CAMPAIGN.md](../contracts/EVERMERE_CAMPAIGN.md) §5.3): only that
campaign's generator covers them; every other generator's coverage skips every name
`src/engine/level/Owners.js` gives another owner (`ownerOf(family, name)`: types, enemy kinds —
`ENEMY_INFO[k].owner` —, story effects, weathers, stones, tree kinds, villager behaviours —
`OWNED.evermere` lists them, `ownedElsewhere(family, name, self)` is the filter). They are built by
the season kit (`src/engine/world/SeasonKit.js`, a lazy chunk only a level that uses an owned name
downloads — `levelNeedsSeasonKit`; the builders `props/Belfry.js`, `Ships.js`, `Monuments.js`,
`Smithy.js`, `SeasonTrees.js` and the `ice` / `snow` stones of `props/Crags.js` —, the editor loads
it at start): [The Bells of Evermere](#the-bells-of-evermere).
`owner: 'skycity'` marks the types of the sky city *Aurelis* (the thirteen props of category **Sky** —
`cathedral`, `spire`, `pavilion`, `arcade`, `villa`, `halo`, `skyCrystal`, `runeCircle`, `lightBeam`,
`skyStatue`, `skyBanner`, `planter`, `floatingIsle` — and the camera marker `vista` in **Markers**; the
binding contract is [SKY_CITY.md](../contracts/SKY_CITY.md) §4): only its generator,
`tools/make-aurelis.mjs`, covers them (`OWNED.skycity`). The props are built by the sky kit (its
door `src/engine/world/SkyKit.js`; the kit itself, `SkyKitParts.js`, a lazy chunk a level downloads
only when `levelNeedsSkyKit` finds a reason — a `vista` alone is none; the editor loads it at
start): [The sky city](#the-sky-city-aurelis).
An owner decides coverage only: code that sends a name to a kit compares its owner by value
(`ownerOf(…) === 'evermere'` for the season kit).
Every type's inspector ends with the story conditions `when` / `unless` (`STORY_FIELDS`: optional,
no default, absent from files that do not use them; [STORY_SCRIPT.md §3](STORY_SCRIPT.md#3-conditions)).
`kind` decides who builds the object: **prop** objects are built by `LevelObjectBuilder` (3D
geometry through `PropFactory`), **actor** objects by the game's character code, **marker**
objects have no geometry (the game reads them directly). `glyph`, `color` and `radius` are for
the editor's palette, 2D map and picking; `snap` is the placement snap step. Every type snaps to
0.5 units (`house` and `marketStall` declare it, the rest use the default 0.5) except the interior
furniture, which declares 0.25, and the sky city's `skyStatue`, `skyBanner`, `planter` (0.25) and
`cathedral` (1); Alt or the snap
toggle in the tool options places freely (`snapStep` in
[`src/editor/tools/common.js`](../../src/editor/tools/common.js)).

| Type | Editor label | Category | Placement | Kind | Rotatable | Collider | Point light | Interaction in game |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `house` | House | Buildings | point | prop | yes | box | door lantern, only with `light: true` | Knock (only with `text`) |
| `windmill` | Windmill | Buildings | point | prop | yes | circle | — | — |
| `well` | Well | Buildings | point | prop | yes | circle | — | Look (only with `text`) |
| `marketStall` | Market stall | Buildings | point | prop | yes | box | — | — |
| `tree` | Tree | Nature | point | prop | no (random yaw) | trunk circle (optional) | — | — |
| `rock` | Rock | Nature | point | prop | no (random yaw) | circles | — | — |
| `haystack` | Haystack | Nature | point | prop | no (random yaw) | circle | — | — |
| `lamppost` | Lamppost | Lights | point | prop | yes | circle | yes, night only | — |
| `wallTorch` | Wall torch | Lights | point | prop | yes | none | yes, day and night | — |
| `campfire` | Campfire | Lights | point | prop | yes | circle | yes, day and night | — |
| `light` | Point light | Lights | point | prop | no | none | yes (configurable) | — |
| `bench` | Bench | Props | point | prop | yes | box | — | — |
| `barrel` | Barrel | Props | point | prop | yes | circle | — | — |
| `crate` | Crate | Props | point | prop | yes | box | — | — |
| `crateStack` | Crate stack | Props | point | prop | yes | box | — | — |
| `flowerbox` | Flower box | Props | point | prop | yes | box | — | — |
| `signpost` | Signpost | Props | point | prop | yes | circle | — | Read (only with `text`) |
| `bed` | Bed | Interior | point | prop | yes | box | — | — |
| `table` | Table | Interior | point | prop | yes | box (round: circle) | — (a candle flame) | — |
| `chair` | Chair | Interior | point | prop | yes | circle | — | — |
| `shelf` | Shelf | Interior | point | prop | yes | box | — | — |
| `hearth` | Hearth | Interior | point | prop | yes | box | yes, day and night (when lit) | — |
| `counter` | Counter | Interior | point | prop | yes | box | — | — |
| `rug` | Rug | Interior | point | prop | yes | none | — | — |
| `staircase` | Staircase | Interior | point | prop | yes | box | — | — (marks a `use` exit) |
| `wardrobe` | Wardrobe | Interior | point | prop | yes | box | — | — |
| `wallWindow` | Wall window | Interior | point | prop | yes | none | — (emissive panes) | — |
| `sacks` | Grain sacks | Interior | point | prop | yes | box | — | — |
| `fence` | Fence | Structures | line | prop | — | boxes along the run | — | — |
| `bridge` | Bridge | Structures | line | prop | — | rail boxes; deck is walkable | — | — |
| `waterfall` | Waterfall | Water | point | prop | no (`facing`) | none | — | — |
| `npc` | Villager (NPC) | Characters | point | actor | no (`facing`) | moving circle | — | Talk |
| `critters` | Critters | Characters | point | actor | no | none | — | — |
| `emitter` | Particle area | Markers | point | marker | no | none | — | — |
| `region` | Region name | Markers | rect | marker | — | none | — | HUD name, arrival banner |
| `exit` | Exit (to another level) | Markers | rect | marker | — | none | — | campaigns: travel (walk in, or Space) |
| `entrance` | Entrance (arrival point) | Markers | point | marker | no (`facing`) | none | — | campaigns: where an exit arrives |
| `event` | Story event | Markers | rect | marker | — | none | — | its script runs on its trigger (Space, walking in / out, arriving, a condition, the clock, a group defeated) |
| `marker` | Story marker (named spot) | Markers | point | marker | no (`facing`) | none | — | a place story scripts name |
| `enemy` | Enemy group | Combat | point | actor | no | none (the combat system separates actors itself) | — | — (the creatures fight) |
| `chest` | Treasure chest | Combat | point | prop | yes | circle r 0.45 | — | Examine; on a combat level Open |
| `waystone` | Waystone (checkpoint) | Combat | point | prop | no | circle r 0.5 | — (it glows by bloom) | Examine; on a combat level attune by walking close, Rest |
| `fire` | Fire | Lights | point | prop | no (random yaw) | circle (none for `embers`) | yes, day and night (`light`) | — |
| `debris` | Debris | Props | point | prop | yes | circles or a box, by kind | — | — |
| `crag` | Crag | Nature | point | prop | yes | circles, by kind (an arch's opening walkable) | — | — |
| `garland` | Garland | Structures | line | prop | — | the two posts | — (lanterns: emissive) | — |
| `skyDragon` | Sky dragon (shadow) | Combat | rect | actor | — | none | — | — (its fireballs hurt the party in a fight; outside one they are harmless) |
| `belfry` | Belfry | Buildings | point | prop | no | box (the lighthouse: a circle; `hush`: the arch's legs) | the lighthouse's and `lantern: true` | — (`toll <id>` rings its bell: `world.bells`) |
| `ship` | Ship | Water | point | prop | yes | the bulwarks, castles and mast (open at the gangplank); the rowboat a box — the cog's and the sloop's decks are walk surfaces | — | — |
| `monument` | Monument | Props | point | prop | no | circles, by kind | a brazier's (`fire`: warm, cold; not out) | — (a chime: `toll <id>`; a warm brazier: `world.warmth`) |
| `smithy` | Smithy | Interior | point | prop | yes | box | the forge's | — (a bell blank: `toll <id>`) |
| `cathedral` | Cathedral | Sky | point | prop | yes | boxes over its cross plan, circles (lanterns, turrets); the portal steps and porch are walk surfaces | two portal lanterns, night only | — |
| `spire` | Spire / tower | Sky | point | prop | yes | a circle (`spire`, `observatory`) or a box (`belltower`, `obelisk`) | — | — |
| `pavilion` | Pavilion | Sky | point | prop | yes | a circle per column (a rotunda's or gazebo's floor walkable inside); the shrine a circle and a box | — | — |
| `arcade` | Colonnade / arcade / gate | Sky | point | prop | yes | circles per column (a colonnade's stylobate walkable), the gate's two pylons (walk through the arch) | — | — |
| `villa` | Villa | Sky | point | prop | yes | box (the tower: a circle and a porch box) | — (windows: emissive) | — |
| `halo` | Halo ring | Sky | point | prop | no | none | — | — |
| `skyCrystal` | Floating crystal | Sky | point | prop | no | none | an `obelisk` taller than 6: one, day and night | — |
| `runeCircle` | Rune circle | Sky | point | prop | no | none | — | — |
| `lightBeam` | Light beam | Sky | point | prop | no | none | — | — |
| `skyStatue` | Statue (sky city) | Sky | point | prop | yes | circle | — (the orb glows) | — |
| `skyBanner` | Banner (sky city) | Sky | point | prop | yes | a circle per pole (`wall`: none) | — | — |
| `planter` | Planter / fountain | Sky | point | prop | yes | a box or a circle, by kind | — | — |
| `floatingIsle` | Floating islet | Sky | point | prop | no | none (decor) | — | — |
| `vista` | Camera vista | Markers | rect | marker | — | none | — | — (the play camera takes its framing inside) |

Palette categories, in display order (`OBJECT_CATEGORIES`): Buildings, Nature, Lights, Props,
Interior, Structures, Water, Characters, Markers, Combat, Sky. The player start is **not** an object: it is
`level.spawn` ([LEVEL_FORMAT.md §10](LEVEL_FORMAT.md#10-spawn-player-start)); editors show it with
`SPAWN_MARKER` (`★`, `#7fe3ff`).

Enumerations exported by the catalog:

| Constant | Values |
| --- | --- |
| `WALL_TEXTURES` | `timber_frame`, `plaster`, `brick`, `stone_brick`, `log_wall`, `wood_planks`, `wood_planks_dark`; set pieces: `adobe`, `sandstone_brick`, `whitewash`, `charred_wall` |
| `ROOF_TEXTURES` | `roof_red`, `roof_blue`, `roof_thatch`, `roof_slate`; set pieces: `roof_terracotta`, `roof_charred` |
| `TREE_KINDS` | `oak`, `autumn`, `pine`, `birch`; set pieces: `juniper`, `deadwood`, `palm`, `cypress`; *The Bells of Evermere* (the season kit): `blossom`, `maple`, `goldbirch`, `snowpine`, `bare`; the sky city (the sky kit, owned by `skycity`; 2026-10-29): `skycypress` |
| `CLOTH_TEXTURES` | `cloth_stripe`, `cloth_red`; the sky city (a sky texture: it loads the sky kit): `sky_awning` |
| `FACINGS` | `down`, `left`, `right`, `up` |
| `CARDINALS` | `N`, `S`, `E`, `W` |
| `CHARACTER_PRESET_NAMES` | `traveler`, `swordsman`, `merchant`, `cleric`, `scholar`, `dancer`, `hunter`, `villager`, `farmer`, `elder`, `child`, `guard`, `innkeeper`, `bard` |
| `CRITTER_KINDS` | `chicken`, `cat`, `bird`, `dog` |
| `EMITTER_PRESETS` | `fireflies`, `leaves`, `petals`, `dust`, `embers`, `smoke`, `mist`, `sparkle`, `snow`, `rain` |
| `NPC_ACTIONS` | `none` (Just talk), `rest` (Innkeeper), `shop` (Merchant), `music` (Bard) |
| `NPC_BEHAVIOURS` | `wander`, `post`, `perform`, `chase`; set pieces: `panic`, `dance`, `cheer`, `cower`; *The Bells of Evermere* (`owner`): `still` |
| `SETPIECE_BEHAVIOURS` | `panic`, `dance`, `cheer`, `cower` (Starfall Vale's coverage skips them) |
| `EXIT_MODES` | `walk` (walk into it), `use` (press Space: a door, a cave mouth) |
| `STORY_FIELDS` | the `when` / `unless` inspector fields every type ends with ([§2](#2-object-shapes-and-normalisation)) |
| `NPC_SCRIPTS` | `''` (use `dialogue`), `elder`, `innkeeper`, `merchant`, `guard`, `farmer`, `child`, `bard`, `scholar`, `drillmaster`, `shopkeeper` |
| `ENEMY_KINDS` | `slime`, `goblin`, `archer`, `shaman`, `bat`, `boar`, `dummy`, `golem`; set pieces: `drakeborn`, `ashhound`, `wyrmcaller`, `kobold`, `whelp`, `emberimp`, `dragon`; *The Bells of Evermere* (`owner`, set pieces): `hushguard`, `frostwolf`, `rimecrow`, `cantor`, `rimehart`, `mawkin`, `gullet`, `hushedking` (the last four bosses) |
| `ENEMY_INFO` | frozen `{ label, flier, boss, passive, humanoid, setpiece? }` per kind: Moss Slime, Bramble Goblin, Thorn Archer, Hex Shaman, Cinder Bat (flier), Ironhide Boar, Straw Dummy (passive), Cinderheart (boss); set pieces (`setpiece: true`): Drakeborn Ravager, Ashen Hellhound, Wyrmcult Pyromancer, Scalekin Skirmisher, Ashwing Whelp, Ember Imp (flier), Vorthrax (boss); *The Bells of Evermere* (`setpiece: true`, `owner: 'evermere'`): Hushguard (humanoid), Frost Wolf, Rime Crow (flier), Hush Cantor (humanoid), Rimehart (boss), Harvest Mawkin (boss), Old Gullet (boss), Hushed King (boss, humanoid) |
| `CHEST_UPGRADES` | `none`, `maxHp` (+20 max HP), `maxMp` (+10 max MP), `attack` (+3 ATK) |
| `BLANKET_COLORS` | `red`, `blue`, `green`, `ochre`, `plum` (a bed's quilt) |
| `RUG_COLORS` | `red`, `blue`, `green` |
| `FIRE_KINDS` · `DEBRIS_KINDS` · `CRAG_KINDS` · `CRAG_STONES` · `GARLAND_KINDS` | the set-piece options ([Set pieces](#set-pieces-vanquish-the-evil-dragon)); `CRAG_STONES` also `ice`, `ROCK_STONES` = those and `snow` (*The Bells of Evermere*) |
| `BELFRY_KINDS` · `SHIP_KINDS` · `MONUMENT_KINDS` · `BRAZIER_FIRES` · `SMITHY_KINDS` | *The Bells of Evermere*: `town` `shrine` `lighthouse` `abbey` `citadel` `hush` · `cog` `sloop` `rowboat` · `grave` `statue` `cairn` `chime` `brazier` `lantern` · `warm` `cold` `out` · `forge` `anvil` `bellows` `mould` `rack` `bellblank` (EVERMERE_CAMPAIGN.md §5.3) |
| `CATHEDRAL_ROOFS` · `SPIRE_KINDS` · `PAVILION_KINDS` · `ARCADE_KINDS` · `VILLA_KINDS` · `HALO_KINDS` · `CRYSTAL_KINDS` · `RUNE_KINDS` · `BEAM_COLORS` · `STATUE_KINDS` · `BANNER_KINDS` · `BANNER_COLORS` · `PLANTER_KINDS` · `FLOWER_COLORS` · `ISLE_KINDS` | the sky city: `slate` `marble` `gold` · `spire` `belltower` `observatory` `obelisk` · `rotunda` `gazebo` `shrine` · `colonnade` `arcade` `gate` · `tower` `hall` `domed` · `ring` `gyre` `crown` · `obelisk` `pendant` `cluster` · `sigil` `ring` `star` · `gold` `white` `blue` · `orb` `staff` `prayer` · `pole` `wall` `pair` · `blue` `white` `gold` · `box` `round` `urn` `fountain` · `red` `white` `blue` `gold` `green` · `grass` `garden` `shrine` `ruin` `crystal` ([The sky city](#the-sky-city-aurelis)) |

Helpers for the interior types: `isInteriorType(type)`, `interiorFootprint(obj)` (the local
footprint rectangle, `solid`, `round`), `staircaseFoot(obj)` (where the player stands to use a
staircase: `{ x, z, dx, dz }`).

## 2. Object shapes and normalisation

| Placement | Position fields | Created by `createObject(type, x, z)` |
| --- | --- | --- |
| point | `x`, `z` (world units; a tile centre is `i + 0.5`) | at `(x, z)` |
| line | `x0`, `z0`, `x1`, `z1` | from `(x, z)` to `(x + 2, z)` |
| rect | `minX`, `maxX`, `minZ`, `maxZ` | a 4 × 4 rect centred on `(x, z)` |

Every object also has `id` (unique, non-empty, never `"spawn"`) and `type`. Point objects of
rotatable types have `rotation` in radians about +Y (0 = front faces +Z, toward the camera;
`π/2` = faces east). Non-rotatable types ignore `rotation`.

`opts` is handed to the matching `PropFactory` method unchanged (plus `id` and, for rotatable
types, `rotation`), so a file can use builder options that have no inspector field. Randomness
inside a prop is seeded from the factory seed (42 in the game), the prop kind, its position
(1/16-unit grid) and `opts.seed`: moving an object or changing its seed changes its details;
rebuilding the same level gives the same result.

`normalizeObject(o, report?)` (run on every load):

- throws `Unknown object type "t"` unless `o.type` is a string naming one of `OBJECT_TYPES`' own
  types — an `Object.prototype` name such as `"constructor"` is unknown too (`createObject` throws
  the same). `normalizeLevel` and the editor's paste drop such objects first, so a load or a paste
  never reaches the throw ([LEVEL_FORMAT.md §12](LEVEL_FORMAT.md#12-normalisation-loading));
- adds every catalog default the object lacks, recursing into plain objects (`opts`), and keeps
  the object's own key order (new keys are appended), so load → save is byte-stable;
- coerces positions to numbers (point: `x`, `z` default 0; line: `x1` defaults to `x0 + 2`,
  `z1` to `z0`; rect: `maxX` to `minX + 4`, `maxZ` to `minZ + 4`, and a reversed rect is
  swapped); coerces `rotation` when the type has one or the object sets it; makes `id` a string
  (a position that `Number()` cannot convert, such as `{"toString": 1}`, takes its default; an
  `id` that `String()` cannot convert becomes `""`, so `normalizeLevel` renames the object);
- converts the legacy **absolute** NPC / critter fields to the **relative** ones:
  `talkPoint: [x, z]` → `talkOffset: [dx, dz]`, `bounds: rect` → `area: rect` (offsets from the
  object), `spots: [[x, z], …]` → `spotOffsets` (rounded to 1e-6). Relative fields move with the
  object when it is dragged, duplicated or rotated in the editor. The game still reads both forms;
- cleans the object's `textKeys` ([§13.3](#133-translations)): it keeps only well-formed keys of the
  type's translatable fields that the object holds (a key of a field it lacks is dropped, a key
  list is cut to its field's raw length, a choice list to its page's), writes a key of lower-case
  digits in upper case, and drops `textKeys` when nothing is left. `report` (`{ textKeys,
  upcased }`) counts what was dropped and upper-cased, and `normalizeLevel` warns with it.

Other field values are not clamped on load; the ranges in the tables below are the editor's
inspector ranges. Where the game sanitises a value, the "Notes" column says so. A name field
(`select` fields such as `kind`, `preset`, `facing`, `script`, and texture names in `opts`) is
matched only against the own keys of its table, so an `Object.prototype` name (`"constructor"`,
`"__proto__"`, `"toString"` …) gets the same fallback as a misspelt name (KNOWN_ISSUES LVL-17,
fixed on 2026-10-01); an unknown texture name draws the magenta fallback texture with a warning.

**Story conditions** (campaigns, every type): `when` (a story flag: the object is there only
while it is set) and `unless` (gone once it is set), both optional text without a default, so no
file that does not use them changes. The game applies them when it enters a level of a campaign
(`applyStory` in [`src/engine/level/Travel.js`](../../src/engine/level/Travel.js)); a level played
on its own keeps every object. Every type's inspector ends with them (`STORY_FIELDS`).

Inspector field types (`fields[].type`): `number`, `int`, `angle` (radians stored, degrees shown),
`bool`, `select`, `text`, `textarea`, `lines` (`string[]`, one entry per paragraph), `dialogue`
(see [§13](#13-text-fields-and-dialogue-syntax)), `color`. `nullable` numbers may be left blank
(stored as `null`). `key` is a dotted path (`opts.width`, `size.0`). `i18n: true` marks a field
players read (a name, a text, dialogue, a script): the content-text tools extract it for translation
([I18N.md §4.6](I18N.md#46-what-is-extracted)); identity fields never carry it. Every `i18n: true`
field that is not a name is keyed: it is listed in `TEXT_KEY_FIELDS`
([`ContentKeys.js`](../../src/engine/i18n/ContentKeys.js)), and `npm run keys:test` fails when the
two disagree. A type with such fields has the common optional field `textKeys` ([§13.3](#133-translations)).

## 3. How the game builds objects

```mermaid
flowchart TD
  L["level.objects"] --> P1["World._buildProps()<br/>every prop-kind object except trees and waterfalls"]
  L --> T["World._buildLevelTrees() + _buildTrees()<br/>level trees merged with forest border + outer trees"]
  L --> W["World._buildWaterfalls()"]
  L --> A["World._buildAtmosphere()<br/>emitter objects → particle areas"]
  L --> N["Game.init()<br/>npc → Npc, critters → Critters"]
  L --> R["Game: region objects → HUD plate, banners, world map"]
  P1 --> B["LevelObjectBuilder.build(obj, tileMap)<br/>→ BuiltObject"]
  T --> B
  W --> B
  B --> C["colliders → TileMap.addCollider"]
  B --> WR["walkRects → TileMap.addWalkSurface (bridge decks)"]
  B --> E["emissives → LightingSystem.registerEmissive(day, night)"]
  B --> EM["emitters → Particles.createEmitter<br/>(smoke gets the softer SMOKE look)"]
  B --> LI["lights → sorted by priority → LightPool (12 lights)"]
  B --> I["house door / signpost / well → World.interactables"]
  B --> M["propResult → PropFactory.mergeStatic (static batching)<br/>trees: Scenery.mergeTrees; lights, waterfalls: not merged"]
```

`LevelObjectBuilder.build()` returns `null` for actors and markers. For props it returns a
`BuiltObject`: `{ object, colliders, walkRects, lights, emissives, emitters, update, interact, anchor, source, propResult, dispose }`.
Each light descriptor gets `tag: "<type>:<id>"` and `priority` from `LIGHT_PRIORITY`. A prop that
fails to build is skipped with a console warning (`[Luminati] could not build <type> "<id>"`).

Static meshes of all props (not trees, lights or waterfalls) are merged per material by
`PropFactory.mergeStatic`; animated parts (windmill sails, flames, wind-swayed foliage) stay
separate — except the set pieces' instanced flames (`fire` objects, burning houses), which the
world merges into one flame batch of three meshes for the level (`mergeFlames`, [fire](#fire)). On levels larger than 64 tiles on a side the merged batches are additionally cut
into spatial pieces and culled ([../architecture/PERFORMANCE.md](../architecture/PERFORMANCE.md)).

Interactables in the game (the prompt appears when the player is within the radius, less than
1.3 units above or below, and roughly facing it):

| Source | Id in `state().nearest` | Prompt label | Radius | Speaker | Condition |
| --- | --- | --- | --- | --- | --- |
| house door | `door:<id>` | Knock | 1.0 | none | non-empty `text` |
| signpost | `<id>` | Read | 1.35 | `speaker` (absent: the UI's `game.default.signpost`; `""`: none) | non-empty `text` |
| well | `<id>` | Look | 1.75 | none; plays `sfx` | non-empty `text` |
| npc | `<id>` | Talk | `talkRadius` (1.6) | the NPC's `name` (blank: the UI's `game.default.villager`) | always |
| chest | `<id>` | Examine ("The chest is locked tight.", the UI string `game.default.chest`); on a combat level **Open** | 1.2 (0.8 in front of the chest) | none | always |
| waystone | `<id>` | Examine ("An old waystone hums quietly.", the UI string `game.default.waystoneText`); on a combat level **Rest** | 1.5 | the waystone's `name` (blank: the UI's `game.default.waystone`) | always |

The prompt labels are the prompt's built-in verbs, shown as UI strings (`game.prompt.*`); the
speakers are names, translated as terms, and the pages by the keys the object's `textKeys` holds
([§13.3](#133-translations)).
A chest's and a waystone's interactable also carries the level `object` and the prop's `controls`
as `prop` (`open()` / `setAttuned(on)`); the combat system sets the label and `onInteract` at load
([COMBAT.md §9.8](../contracts/COMBAT.md#98-world-interactables-level-package-and-game_interact-combat-core)).

## 4. Point lights: budget and priority

The engine has a fixed budget of **12 point lights** for a level's lamps, all created before the
first frame (changing the light count recompiles every shader; beside them the game always has its
4 combat VFX lights, for effects only — no level object uses them). A level may contain any number of light
sources; the game hands every descriptor to a
[`LightPool`](../../src/engine/lighting/LightPool.js) of 12:

- **≤ 12 descriptors:** each gets a permanent light, sorted by priority (lower first), ties by
  object order.
- **> 12 descriptors:** every 0.2 s the 12 lights are reassigned to the descriptors whose range
  (+ 4 units margin) touches the camera view, nearest the camera focus first, with
  `priority × 1.5` units added to the distance, a bonus of 2 for lights already lit and a penalty
  of up to 10 for lanterns that are dark by day; a light that changes lantern fades out, moves and
  fades in (0.35 s each way). Teleports snap the pool at once (`LightPool` options `interval`,
  `margin`, `priorityWeight`, `hysteresis`, `dayPenalty`, `fadeTime`).

`LIGHT_PRIORITY` ([`ObjectBuilder.js`](../../src/engine/level/ObjectBuilder.js)):

| Type | Priority | Colour | Intensity | Range | Flicker | When lit |
| --- | --- | --- | --- | --- | --- | --- |
| `campfire` | 0 | `#ff8c3a` | 14 | 10 | 0.5 | day and night |
| `hearth` | 0 | `#ff8a3a` | 10 | 9 | 0.5 | day and night, while `opts.lit` |
| `wallTorch` | 1 | `#ff9a45` | 7 | 7 | 0.45 | day and night |
| `light` | 1 | `color` (`#ffb46b`) | `intensity` (8) | `distance` (8) | `flicker` (0.2) | `nightOnly` (true) |
| `lamppost` | 2 | `#ffb46b` (`gilded`: `#ffd9a0`) | 12 (`gilded`: 10) | 9 (`gilded`: 9.5) | 0.2 (`gilded`: 0.04) | night |
| `house` | 3 | `#ffb46b` | 6 | 7 | 0.25 | night (door lantern, only with `light: true`) |
| `fire` | 0 | `#ff7a2e` | by kind at size 1.5 — blaze 14, bonfire 22, brazier 10, embers 6 — × √(size / 1.5); `opts.intensity` (0–60) overrides | blaze 10, bonfire 14, brazier 8, embers 6, × √(size / 1.5); `opts.distance` (2–30) overrides | 0.55 | day and night, while `opts.light` is not `false` |
| `house` burning | 0 (the descriptor's `fire: true`) | `#ff7a2e` | 8 + 12 × `burning` | 9 + 5 × `burning` | 0.65 | day and night, while `opts.burning` > 0 — kept whatever `light` says |
| `smithy` `forge` | 0 | `#ff8a3a` | 9 | 8.5 | 0.38 | day and night (the room's key light) |
| `monument` `brazier` | 0 (the descriptor's `fire: true`; `LIGHT_PRIORITY.monument` 1 applies to no descriptor) | warm `#ff9a40` · cold `#7fe0ff` | 9 · 7 | 7.5 · 6.5 | 0.32 · 0.15 | day and night (`fire` `warm` or `cold`; `out`: none) |
| `belfry` `lighthouse` | 2 | `#ffe2a0` | 14 | 18 | 0.04 | night (always: the lantern room) |
| `belfry` with `lantern: true` | 2 | `#ffc070` | 7 | 10 | 0.12 | night (a lamp in the bell chamber) |
| `cathedral` | 2 | `#ffd9a0` | 9 | 10 | 0.04 | night (its two portal lanterns) |
| `bridge` `viaduct` | 3 (no entry: the default) | `#ffe0a0` | 9 | 11 | 0.03 | night (at most two lamp posts a viaduct, from 10 u long) |
| `skyCrystal` `obelisk` taller than 6 | 3 (the default) | `#a8dcff` | 1.1 | 1.1 × height, 6–12 | 0 | day and night |

*The Bells of Evermere*'s relit braziers are pairs of objects on one flag (a dark `fire: out` one
and a lit one; which carries `when` and which `unless` depends on whether the flag lights it or puts
it out): the lit one's descriptor is faded through the pool while it is absent, the `out` one has
none. The bell lanterns (`monument` `lantern`) and the lighthouse's glass glow (emissive) and need
no light.

"Night" lights fade with the night factor; under an overcast sky (rain, snow) lanterns and
windows glow a little by day too. Before the lights are created the game sanitises the numbers:
intensity 0–200 (default 8), distance 0.5–100 (default 8), flicker 0–1 (default 0.2).

---

## Buildings

### house

A timber / plaster / brick house with plinth, gable roof with overhang, door, windows that glow
at night, optional jettied upper story, chimney smoke, shutters, flower boxes, a door lantern — or
an arid one of adobe, whitewash or sandstone under terracotta or a flat roof, damaged, gutted or
burning (*Set-piece houses* below).

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `x`, `z` | number | — | snap 0.5 | Centre of the footprint. |
| `rotation` | angle | `0` | step 15° | Door side faces +Z at 0. |
| `name` | text | `""` | | Editor label only (outliner, 2D-map label when zoomed in); not shown in the game. |
| `light` | bool | `false` | | Door lantern casts a real point light (priority 3). The lantern glass glows either way. |
| `text` | lines | `[]` | | "Text when knocking". Empty = the door is not interactive. |
| `opts.width` | number | `4` | 3–8, step 0.5 | Width along the ridge. |
| `opts.depth` | number | `3` | 2.5–6, step 0.5 | |
| `opts.stories` | int | `1` | 1–2 | 2 adds a jettied upper floor. |
| `opts.wall` | select | `timber_frame` | `WALL_TEXTURES` | |
| `opts.upperWall` | select | `""` | `""` + `WALL_TEXTURES` | `""` = same as `wall`. |
| `opts.roof` | select | `roof_red` | `ROOF_TEXTURES` | Also the colour on the 2D maps. |
| `opts.chimney` | bool | `true` | | Chimney with a smoke emitter. |
| `opts.shutters` | bool | `true` | | |
| `opts.sign` | bool | `false` | | Hanging sign beside the door. |
| `opts.doorHood` | bool | `false` | | |
| `opts.woodpile` | bool | `false` | | Log pile against a gable wall. |
| `opts.gableFront` | bool | `false` | | Gable (not the eaves) faces the front. |
| `opts.flatRoof` | bool | (none) | *Flat roof (adobe)* | Set piece (*Set-piece houses* below): a flat deck within a parapet, vigas, a water spout, no gables. |
| `opts.ruin` | int | (none) | 0–2 (*Damage*) | Set piece: 0 intact, 1 damaged, 2 gutted. Rounded and clamped to 0–2. |
| `opts.burning` | number | (none) | 0–1, step 0.05 | Set piece: how fiercely it burns (0: not at all). Clamped to 0–1. |
| `opts.icicles` | bool | (none) | *Icicles (while frozen)* | *The Bells of Evermere* (EVERMERE_CAMPAIGN.md §5.3; the architecture package): cut-out icicles along the eaves (not the gables; none on a flat or ruined roof), on their own random stream (`house:icicles`, so every other choice of the house stays the same); shown while the thaw field is frozen there, melting in ≈ 1.6 s where it thaws and growing back if the frost returns (`houseIcicles`, `props/Belfry.js`, in the season kit: a house with `icicles: true` loads it). No default: a house without it builds byte for byte as before. |
| `opts.seed` | int | `1` | 0–9999 | Variation (door offset, pitch, shutter colour…). |

Builder options without an inspector field (`PropFactory.house`, `HouseOptions` in
[`props/House.js`](../../src/engine/world/props/House.js)): `pitch` (degrees, random 38–45),
`overhang` (0.35), `roofThickness` (0.22), `flowerboxes` (true), `lantern` (true), `door` (the door's
side: `front` — the default —, `back`, `left`, `right`, or `none` / `false` for no door),
`doorOffset`, `windowLights` (adds a second, dim night light at the door), `plinth` (texture),
`plinthHeight` (0.5), `storyHeight` (3.0), `upperHeight` (the second storey, 2.0), `jetty` (its
overhang, 0.25), `gable` (gable-end texture; default the upper wall, `wood_planks` for brick and
stone), `ridge` (ridge-cap texture; default the roof), `chimneySide` (1 or −1).

**In the game:** one box collider around the footprint (+0.1). Window material emissive
(night 1.6) and lantern glass (night 2.4). Chimney smoke emitter (`smoke`, rate 3, softened).
With a non-empty `text` the door becomes an interactable "Knock" (radius 1.0 around the door
step, ≈ 1 unit in front of the door); the prompt also shows when the player walks on until they
touch the wall and faces the door leaf. Pressing Space shows the text pages without a speaker name. The Level › Check for
problems command lists houses without a knock text. Roofs receive snow cover.

**Set-piece houses** (*Vanquish the Evil Dragon*; the three options have no default and are
absent from every file that does not use them — an intact house of the old walls and roofs builds
exactly as before, the siege's own random choices coming from a second RNG). The arid walls
(`adobe`, `whitewash`, `sandstone_brick`, `charred_wall`) take a sandstone plinth by default
(`charred_wall`: a charred one) and the arid trims. `flatRoof: true` replaces the gables and the
pitched roof by a deck at the eave inside a parapet, vigas jutting from the long walls, a wooden
spout, a squat chimney; a two-storey flat-roofed house has no jetty and, intact, often a balcony.
`ruin: 1` holes the roof (charred rims and rafters, the dark attic), breaks the windows and
shutters, adds soot, cracks, a fallen beam and scorched ground; the chimney is cold and the
lantern and flower boxes are gone. `ruin: 2` builds the walls as broken courses torn open down to
the ground floor near one end (the back instead of the front when a door on a narrow front would
go), with only a stub of the roof frame; a door or window whose wall is gone is not drawn (no door:
nothing to knock on). `burning` puts flames on the roof (each hole, the ridge, a flat deck), out of
a share of the windows (25 % + 60 % × `burning`) and up from a gutted floor, sparks over them, an
orange-red glow in every window day and night (`FIRE_WINDOW_GLOW` `{ day 2.2, night 2.8 }`), a
`smokeDark` column (rate 1.2 + 2.4 × `burning`) and one fire light ([§4](#4-point-lights-budget-and-priority)).
The collider stays the box round the footprint whatever the damage. A damaged or burning house is
≈ 2–4 × the triangles of an intact one; its flames join the level's instanced flame batch (three
draw calls for every fire of a level). The art and the numbers:
[SIEGE_AND_FESTIVAL.md §3](../design/SIEGE_AND_FESTIVAL.md#3-houses-flatroof-ruin-burning) (the
wall and roof textures in §2, the flame batch in §4).

### windmill

| Field | Type | Default | Editor range | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | Sails face +Z at 0. |
| `opts.height` | number | `6` | 4–9, step 0.2 | Tower height. |
| `opts.roof` | select | `roof_thatch` | `ROOF_TEXTURES` | |
| `opts.seed` | int | (none) | 0–9999 | |

Builder extras: `wall` (upper wall texture, `plaster`), `sailLength` (3.7), `speed` (0.55).

**In the game:** circle collider round the tower; windows emissive (night 1.6); four lattice sails
that turn every frame (speed scaled by the wind; never merged). Drawn on the 2D maps as a roof
disc with crossed sails. On a frozen level (*The Bells of Evermere*, `environment.frost`) the sails
stand still where the thaw field is frozen (`thawField.at` < 0.5) and spin up over ≈ 2 s where it
thaws (down in ≈ 1.5 s if the frost returns); without a frost the factor is exactly 1 (no field).

### well

| Field | Type | Default | Editor range | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | |
| `opts.roof` | select | `wood_planks` | `wood_planks` + `ROOF_TEXTURES` | |
| `text` | lines | `["The well is deep and cold. You make a small wish."]` | | Empty = not interactive. |
| `sfx` | string | `"splash"` | (no inspector field) | Sound played when examined. |

**In the game:** circle collider (radius 0.94). With text: interactable "Look" (radius 1.75); the
prompt floats well above the roof. Examining plays `sfx` and shows the pages without a speaker.

### marketStall

| Field | Type | Default | Editor range | Notes |
| --- | --- | --- | --- | --- |
| `x`, `z` | number | — | snap 0.5 | |
| `rotation` | angle | `0` | step 15° | Counter faces +Z at 0. |
| `opts.cloth` | select | `cloth_stripe` | `CLOTH_TEXTURES` | Awning. `sky_awning` (the sky city's): royal-blue and marble-white stripes with a gold hem, over a blue counter skirt (`sky_cloth`) — a sky texture: the level loads the sky kit. |
| `opts.width` | number | `3` | 2–4, step 0.25 | |
| `opts.crates` | select | (none) | `left` · `right` · `none` | Which side the crates and the sack beside the stall stand on, seen from the front; absent = a side the seed picks. Keep it away from the side the keeper stands on. |
| `opts.seed` | int | (none) | 0–9999 | |

Builder extras: `depth` (1.6), `display` (produce display in front, default on).

**In the game:** box collider (extended 0.5 in front with the display), plus a small box for the
crates beside it. The stall itself has no
interaction; put a merchant `npc` behind it and give it a `talkOffset` in front of the counter
(Emberfall's `merchant` does this).

## Nature

### tree

| Field | Type | Default | Editor range | Notes |
| --- | --- | --- | --- | --- |
| `opts.kind` | select | `oak` | `TREE_KINDS` | `autumn` drops fallen leaves around its foot (`fallenLeaves: false` disables). The arid kinds (set pieces): `juniper` (gnarled stems under flat pads of blue-green foliage, low), `deadwood` (bare forking limbs, sun-bleached silver, now and then snapped; barely sways), `palm` (a curved ringed trunk, arching fronds, dead ones hanging, dates; sways most), `cypress` (a tall narrow flame of dark foliage). *The Bells of Evermere*'s (owned; built by the season kit, `props/SeasonTrees.js`): `blossom` (a cherry: a wide, flat-topped crown of white and cream blossom shading to lilac pink, dark plum bark), `maple` (red-orange, leaves at its foot), `goldbirch` (the birch's slender shape in gold), `snowpine` (the pine's tiers with snow baked into them: it never thaws), `bare` (a winter tree: trunk and forking limbs, no cards) — [SEASONS_LOOK.md §4](../design/SEASONS_LOOK.md#4-trees). The sky city's (owned by `skycity`; built by the sky kit, `world/sky/Plants.js`; 2026-10-29): `skycypress` (a slender, pointed olive flame — the arid cypress's form, slimmer, its flame cards lit on the sun's side at any hour; it loads the sky kit, not the set-piece kit) — [SKY_CITY.md §13.3](../contracts/SKY_CITY.md#133-the-interfaces-it-added). Unknown → `oak`. |
| `opts.height` | number | `4.5` | 2.5–8, step 0.1 | Actual height varies ±6 %. |
| `collider` | bool | `true` | | Trunk circle collider; `false` = walk through. |
| `opts.charred` | bool | (none) | *Charred* | Set piece: a `juniper` or a `deadwood` burnt black (a juniper keeps a few burnt pads); the other kinds ignore it. No default. |
| `opts.seed` | int | `1` | 0–9999 | |

**In the game:** built with the forest border and outer trees and merged with them
(`Scenery.mergeTrees`); canopies and their shadows sway with the wind. The forest scatter treats
every level tree as a keep-out circle of radius 1.2 (1.8 for a tree outside the map) around its
trunk; ground foliage adds ferns round trees standing on the map. Trees may stand outside the map
as scenery. The arid kinds are built and painted as [ARID_LOOK.md §4](../design/ARID_LOOK.md#4-trees)
describes (their textures painted on first use); on a level with `environment.climate: "arid"` the
scattered border and outer trees are junipers, dead trees and rock spires instead
([ARID_LOOK.md §8](../design/ARID_LOOK.md#8-the-arid-border-and-outer-scenery)).

### rock

| Field | Type | Default | Editor range |
| --- | --- | --- | --- |
| `opts.size` | number | `1` | 0.3–2.5, step 0.05 |
| `opts.stone` | select | (none: the mossy grey) | `''` (*Mossy grey*), `sandstone`, `redrock`, `basalt` (`CRAG_STONES`); *The Bells of Evermere*: also `ice` (an angular ice boulder in the painted ice of the `ice` crags) and `snow` (a soft drift: no collider, no shadow, melting into the ground in ≈ 2.5 s where the thaw field thaws, building up again if the frost returns) — `ROCK_STONES`; both built by the season kit (`buildSeasonRock`, `props/Crags.js`) |
| `opts.seed` | int | `1` | 0–9999 |

Builder option without an inspector field: `opts.flat` (`true`: a flatter top).

**In the game:** irregular mossy rock (random yaw); a circle collider plus circles for its side
stones. Rocks standing in water carve the shore foam. With `opts.stone` (a set piece; no default,
absent or `''` the mossy grey of old) the same boulder wears that stone: its walls the stone's cliff
texture (strata on sandstone), its top the stone's top, layered stones breaking flatter
(`STONE_TEXTURES` in [`props/SmallProps.js`](../../src/engine/world/props/SmallProps.js);
[ARID_LOOK.md §6](../design/ARID_LOOK.md#6-rocks-and-crags)). An unknown stone builds the mossy grey.

### haystack

| Field | Type | Default | Editor range |
| --- | --- | --- | --- |
| `opts.size` | number | `1` | 0.5–1.6, step 0.05 |
| `opts.seed` | int | (none) | 0–9999 |

**In the game:** random yaw; circle collider.

## Lights

### lamppost

| Field | Type | Default | Editor range | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | The arm points toward local +X. |
| `opts.style` | select | `arm` | `arm` (*Arm*), `top` (*Top*), `gilded` (*Gilded (marble and gold)*) | Hanging lantern on an arm, or lantern on top. `gilded` is the sky city's: a stepped marble plinth with a gold course, a slender white column ringed in gold, a gold cup and a glowing gold lantern in a gold cage under a gold pyramid and finial (the sky kit's `buildSkyLamppost`, `sky/Street.js`; [SKY_CITY.md §15](../contracts/SKY_CITY.md#15-the-street-furniture)) — the same collider and one light, steady and warm white. It loads the sky kit. |

Builder extras: `height` (2.9: the iron lantern's post, the gilded lantern's centre), `intensity` (12; gilded 10), `distance` (9; gilded 9.5).

**In the game:** circle collider (0.26); lantern glass emissive (night 2.4); a night-only point
light (priority 2, see [§4](#4-point-lights-budget-and-priority)).

### wallTorch

| Field | Type | Default | Editor range | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | The flame points away from the wall along local +Z. Place the object on the wall face. |
| `dy` | number | `2.1` | 0.5–4, step 0.05 | Mount height above the ground sampled 0.6 in front of the wall (on the flame side). |
| `opts.embers` | bool | `false` | | Adds an ember emitter (rate 2). |

Builder extras: `intensity` (7), `distance` (7), `seed`.

**In the game:** animated flame billboard; no collider; a point light that burns day and night
(priority 1).

### campfire

| Field | Type | Default | Editor range | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0.8` | step 15° | |
| `opts.seat` | bool | `false` | | Log seats beside the fire (the builder's own default, when `seat` is absent, is `true`). |

Builder extras: `seed`, `stones` (10), `logs` (4), `intensity` (14), `distance` (10).

**In the game:** stone ring, logs, animated flame and glow; circle collider (0.95); `embers`
(rate 6) and `smoke` (rate 2.5) emitters; a strongly flickering point light, day and night
(priority 0, always kept first). Registered as a fire: the crackle ambience grows louder near it
and the world map marks it.

### light

An invisible point light (a glow in a window, a lantern that is part of the terrain…).

| Field | Type | Default | Editor range | Notes |
| --- | --- | --- | --- | --- |
| `dy` | number | `1.5` | 0–6, step 0.1 | Height above the ground at `(x, z)`. |
| `color` | color | `#ffb46b` | | |
| `intensity` | number | `8` | 0–40, step 0.5 | The game clamps to 0–200. |
| `distance` | number | `8` | 2–20, step 0.5 | Range; the game clamps to 0.5–100. |
| `flicker` | number | `0.2` | 0–1, step 0.05 | |
| `nightOnly` | bool | `true` | | `false` = lit day and night. |

**In the game:** only a light descriptor (priority 1); no mesh, no collider, not batched.

## Props

All props below are static meshes merged into batches.

### bench

| Field | Type | Default | Editor range |
| --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° |
| `opts.length` | number | `1.8` | 1–3, step 0.1 |
| `opts.back` | bool | `true` | (backrest) |

**In the game:** box collider. (The builder also returns an interaction point 0.6 units in
front of the seat; the game does not use it — benches are not interactive.)

### barrel

| Field | Type | Default | Editor range |
| --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° |
| `opts.height` | number | `1.0` | 0.6–1.4, step 0.05 |
| `opts.lying` | bool | `false` | (lying on its side) |

Builder extra: `radius` (0.4). **In the game:** circle collider (radius + 0.04).

### crate

| Field | Type | Default | Editor range |
| --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° |
| `opts.size` | number | `0.9` | 0.4–1.4, step 0.05 |

**In the game:** box collider.

### crateStack

| Field | Type | Default | Editor range |
| --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° |
| `opts.count` | int | `3` | 1–4: *Crates on the ground*; one more sits on top (one or two from 3 on) |
| `opts.size` | number | `0.85` | 0.5–1.2, step 0.05 |
| `opts.seed` | int | (none) | 0–9999 |

Builder extra: `barrel` (adds a barrel; random 60 % when absent). **In the game:** box collider
over the crates, reaching to the barrel on its side when there is one.

### flowerbox

| Field | Type | Default | Editor range |
| --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° |
| `opts.length` | number | `1.2` | 0.6–2.4, step 0.1 |

Builder extra: `wall` (wall-mounted, no legs and no collider). **In the game:** box collider
(free-standing).

### signpost

| Field | Type | Default | Editor range | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | |
| `opts.boards` | int | `2` | 1–3 | Arrow boards. |
| `opts.style` | select: `''` (*Wooden*), `gilded` (*Gilded (marble and gold)*) | (none: wooden) | The sky city's (no default): a square marble post on a plinth under a gold capital, the city's compass star in a gold ring and a gold finial; arrow plaques of polished marble with a royal-blue enamel field framed in gold and a line of glowing gold glyphs, held by gold straps (the sky kit's `buildSkySignpost`, `sky/Street.js`; [SKY_CITY.md §15](../contracts/SKY_CITY.md#15-the-street-furniture)) — the same collider, text and interaction. It loads the sky kit. |
| `speaker` | text | `"Signpost"` | | Name plate of the text window, a name translated as a term; `""` = no plate. |
| `text` | lines | `["↑ Somewhere nice"]` | | Sign text, one page per entry. Empty = not interactive. |

**In the game:** circle collider (0.22); with text: interactable "Read" (radius 1.35).

## Interior

The furniture of rooms (`interior: true`, category **Interior**; builders in
[`props/Furniture.js`](../../src/engine/world/props/Furniture.js)): enough to make a room read as a
home, an inn, a barn or a mill. Rooms are small tile levels flagged `environment.interior: true`
([LEVEL_FORMAT.md](LEVEL_FORMAT.md)): a floor, walls as raised tiles 2.5–3 units high on the north,
west and east, a low south wall so the camera (looking north, 32–38° down) sees in.

Shared rules:

- **(x, z) is the centre of the footprint** on the floor — except the wall window, which sits on
  the wall face like a wall torch. **Rotation 0 turns the front toward +Z** (the camera); a wall
  piece's back is its local −Z side, flush with a north wall when placed `depth / 2` south of the
  wall face. Turned π/2 its back is on a west wall (the front faces +X), −π/2 an east wall, π the
  low south wall (avoid: the camera then sees its back).
- **Footprints** are `interiorFootprint(obj)` in [`ObjectCatalog.js`](../../src/engine/level/ObjectCatalog.js):
  the local rectangle the collider covers (`solid`), round for a chair and a round table. The
  editor's picking, outlines and 2D map and the level checks (`levelgen.collidersOf`) read it; the
  builders return exactly it (`sandbox/props.html?mode=interior` → `__props.furnitureCheck()`).
  Colliders follow a turned piece (`PropFactory.boxColliders`). Rugs and windows have none.
- **Snap** 0.25 (wall pieces of depth 0.5 sit 0.25 off the wall).
- **Textures**: the library's on-demand furniture set (`furniture_wood`, `books`, `pantry`,
  `linen`, `quilt_*`, `rug_*`, `rug_border`, `embers`, `window_inside`, `light_beam`, `burlap`;
  [pixel.md](../architecture/modules/pixel.md)) — painted only when a level places furniture, so
  no other level paints or loads anything new.
- All furniture is static and merged into the level's batches; a hearth's and a table candle's
  flames stay separate (two draw calls each). Every type is a live story type (`when` / `unless`).

| Type | Footprint (w × d, local) | Against | Collider | Light / glow |
| --- | --- | --- | --- | --- |
| `bed` | (width + 0.1) × length | the head on a wall | box | — |
| `table` | width × depth (round: ⌀ width + 0.04) | free | box (round: circle) | candle: a flame, no light |
| `chair` | ⌀ 0.54 (stool ⌀ 0.44) | free | circle | — |
| `shelf` | width × 0.5 | a wall | box | — |
| `hearth` | (width + 0.3) × 1.0 | a wall | box | lit: 1 point light (priority 0), embers emissive |
| `counter` | width × 0.76 (z −0.35…0.41) | free (keeper north of it) | box | — |
| `rug` | width × (length + 0.3 tassels) | floor | none | — |
| `staircase` | up: steps × 0.4 by width (+0.04); down: (width + 0.2) × (steps × 0.38 + 0.1) | up: a wall | box | — |
| `wardrobe` | (width + 0.08) × 0.64 (drawers 0.54) | a wall | box | — |
| `wallWindow` | (panes + 1) × 0.3, in front of the wall line | on a wall face | none | panes and a light shaft emissive, no point light |
| `sacks` | (min(count, 3) × 0.52 + 0.1) × 0.66 | free | box | — |

### bed

A wooden bed: corner posts with finials, a boarded head (local −Z) taller than the foot, side
rails, a linen mattress, a patchwork quilt hanging over the sides, the sheet turned down and one
pillow — two from a width of 1.6.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | 0: the head on a north wall. |
| `opts.width` | number | `1.2` | 0.8–2.4, step 0.1 | 1.2 a single bed, 1.9 a double. |
| `opts.length` | number | `2.2` | 1.6–2.8, step 0.1 | Head to foot. |
| `opts.blanket` | select | `red` | `BLANKET_COLORS` | The quilt (`quilt_<colour>`). |
| `opts.seed` | int | (none) | 0–9999 | Pillow tilt. |

**Placement:** head against a north wall: `z = wall + length / 2`. Heights: mattress 0.56, head
1.2, foot 0.75.

### table

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | |
| `opts.shape` | select | `rect` | `rect`, `round` | Four legs and an apron, or a pedestal on a cross foot. |
| `opts.width` | number | `1.6` | 0.6–3.2, step 0.1 | Round: the diameter. A level object always carries a width (the catalog's 1.6 is written in), so set it for a smaller round table (1.2 suits four chairs); the builder's own 1.2 applies only to `PropFactory.table` called without one. |
| `opts.depth` | number | `0.9` | 0.6–2, step 0.1 | Rect only. |
| `opts.cloth` | bool | `false` | | A linen cloth hanging 0.22 over the edges. |
| `opts.items` | bool | `true` | | Seeded tableware: plates (some with bread), pewter mugs, a terracotta jug. |
| `opts.candle` | bool | `false` | | A candle in the middle with a small animated flame (no point light: add a `light` for its glow). |
| `opts.seed` | int | (none) | 0–9999 | Where the tableware stands. |

Height 0.82. Chairs go 0.3 beyond its edge, turned to face it.

### chair

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | 0: the seat faces +Z, the slatted back to the north. North of a table: 0; south: π (its back to the camera); west: π/2; east: −π/2. |
| `opts.style` | select | `chair` | `chair`, `stool` | A round three-legged stool ignores the rotation. |
| `opts.seed` | int | (none) | 0–9999 | The stool's legs. |

Seat 0.47 high, back to ≈ 1.1. Collider: a circle (0.27; stool 0.22).

### shelf

An open shelf 0.5 deep: sides, a dark back, cornice and plinth, boards every compartment (0.5 high
+ headroom shared out), each compartment one seeded slice of the `books` texture (spines, gilt
bands, lying stacks) or the `pantry` texture (jars of pickles / jam / honey, bottles, a crock, a
sack, cheese); a crate and two books (pantry: a jug and a sack) on top.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | 0: the back on a north wall. |
| `opts.kind` | select | `books` | `books`, `pantry` | |
| `opts.width` | number | `1.6` | 0.8–3.2, step 0.1 | |
| `opts.height` | number | `2.2` | 1–3, step 0.1 | 2.2: three compartments; 1.2: one. |
| `opts.seed` | int | (none) | 0–9999 | Which slice of the texture each compartment shows. |

**Placement:** `z = wall + 0.25`.

### hearth

A stone fireplace against a wall: jambs and a lintel of `stone_brick` 0.7 deep around a sooty
firebox, a hearthstone 0.3 in front, a mantel shelf at 1.6 with candles and a jug, the chimney
breast up to `height`. A lit one is a fire to the game like a campfire: the ambience's crackle
near it (`World.fires`) and a fire on the world map.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | 0: the back on a north wall. |
| `opts.width` | number | `2.2` | 1.6–3.6, step 0.1 | The collider is 0.3 wider (the hearthstone). |
| `opts.height` | number | `2.6` | 1.8–4.5, step 0.1 | The top of the chimney breast: match the wall height (the wall tiles' top above the floor). The default 2.6 stands 0.1 above the 2.5-unit walls of File › New › Room (5 levels): set 2.5 there, or raise the walls. |
| `opts.lit` | bool | `true` | | Logs on glowing embers, an animated flame and one point light. Unlit: cold ash, no light. |
| `opts.embers` | bool | `true` | | Sparks (`embers` emitter, rate 3) while lit. |
| `opts.pot` | bool | `false` | | An iron pot hanging over the fire. |
| `opts.seed` | int | (none) | 0–9999 | |

Builder extras: `intensity` (10), `distance` (9).

**In the game (lit):** one flickering point light `#ff8a3a`, intensity 10, range 9, flicker 0.5,
day and night (priority 0, like a campfire), 0.35 in front of the firebox at 0.75 high; the
`embers` texture's material glows `{ day: 1.3, night: 1.9 }` (deep orange, shared by every
hearth); the flame is two draw calls. **Placement:** `z = wall + 0.5`; the footprint is 1.0 deep.

### counter

A long counter 0.7 deep and 1.05 high: a kick plinth, a panelled front (upright boards between dark
posts) toward the customers (local +Z), a planed top overhanging the front.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | 0: the front faces +Z (the camera); the keeper stands north of it. |
| `opts.style` | select | `bar` | `bar` (Inn bar), `shop` (Shop counter) | Bar: pewter mugs, bottles, a keg on a cradle (from a width of 1.8). Shop: scales, an open ledger, jars. |
| `opts.width` | number | `2.6` | 1.2–6, step 0.1 | |
| `opts.items` | bool | `true` | | The things on top. |
| `opts.seed` | int | (none) | 0–9999 | |

**Placement:** a keeper (`npc`, behaviour `post`) 0.8 north of it; put a pantry shelf on the wall
behind. A villager's `talkOffset` (e.g. `[0, 1.6]` for a keeper 0.8 north of a counter at rotation 0) lets the player talk across it.

### rug

A woven rug flat on the floor (0.025 high, under everything): a diamond field inside a woven border,
cream tassels at the two short ends (local ±Z). Walked over; casts no shadow; no collider.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | π/2 runs the length along x. |
| `opts.color` | select | `red` | `RUG_COLORS` | The field (`rug_<colour>`). |
| `opts.width` | number | `2` | 1–6, step 0.25 | |
| `opts.length` | number | `3` | 1–8, step 0.25 | Plus 0.15 of tassels at each end. |
| `opts.seed` | int | (none) | 0–9999 | The tassels. |

Builder extra: `fringe` (tassels; on unless `false`).

### staircase

An interior staircase that **marks where a `use` exit leads up or down** (`exit` with
`mode: "use"`, label "Climb up" / "Go down", [CAMPAIGN_FORMAT.md](CAMPAIGN_FORMAT.md)). It is not
walkable: its footprint is one collider, the exit rectangle lies at its foot.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | Up, 0: along a north wall. Down, 0: the open end toward +Z. |
| `opts.dir` | select | `up` | `up`, `down` | |
| `opts.width` | number | `1.2` | 0.8–2.4, step 0.1 | Up: the flight's depth from the wall. Down: the stairwell's width. |
| `opts.steps` | int | `7` | 3–14 | Up: tread 0.4 (run = steps × 0.4). Down: 0.38 each. |
| `opts.height` | number | `2.5` | 1–5, step 0.1 | Up: the top step — match the wall height, the flight then leaves the room over the wall top. |
| `opts.flip` | bool | `false` | | Up: rises toward local −X (west at rotation 0) instead of +X. |
| `opts.rail` | bool | `true` | | Up: a banister on the open front side (newel post at the foot). Down: rails on three sides. |
| `opts.seed` | int | (none) | 0–9999 | |

**Up** is a solid flight of boarded steps, back on the wall, its sawtooth side toward the camera.
**Down** is a framed stairwell in the floor whose treads recede (each shorter, darker) into the
dark — the floor tiles stay whole under it; nothing below the floor is drawn.
**The foot** — where the player stands, and where to put the `use` exit — is
`staircaseFoot(obj)` (ObjectCatalog.js: `{ x, z, dx, dz }`, the point and the facing): up, 0.5
beyond the first step (local x = −run / 2 − 0.5; `flip`: +run / 2 + 0.5), facing along the rise;
down, 0.55 in front of the open end (local z = steps × 0.19 + 0.55), facing −Z. An exit rectangle
of about 1.2 × 1.2 centred there works. **Placement (up, north wall):** `z = wall + width / 2`;
keep the 1.2 in front of the foot clear.

### wardrobe

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | 0: the back on a north wall. |
| `opts.kind` | select | `wardrobe` | `wardrobe`, `drawers` (Chest of drawers) | Wardrobe: 2.2 high, 0.6 deep, two panelled doors with knobs, a cornice. Drawers: 1.0 high, 0.5 deep, two small over two wide drawers, a candle or a jug and folded cloths on top. |
| `opts.width` | number | `1.4` | 0.6–2.6, step 0.1 | A level object always carries a width (the catalog's 1.4 is written in): set 1.2 for a chest of drawers' usual size; the builder's own 1.2 applies only to `PropFactory.wardrobe` called with `kind: 'drawers'` and no width. |
| `opts.seed` | int | (none) | 0–9999 | What stands on a chest of drawers. |

**Placement:** `z = wall + 0.3` (drawers `wall + 0.25`).

### wallWindow

A window in a room's wall seen from inside: `panes` casements (1 wide, 1.5 high) of sky in a dark
frame with a deep sill, curtains on a rod, optionally a flower box on the sill, and by day a soft
shaft of light falling from it onto the floor.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | Local +Z points into the room: 0 on a north wall, π/2 a west wall, −π/2 an east wall. |
| `opts.panes` | int | `1` | 1–3 | Casements side by side (width = panes). |
| `opts.sill` | number | `0.9` | 0.3–2, step 0.05 | The sill's height above the floor (the panes' top is sill + 1.5; the curtain rod and its finials reach ≈ 0.3 higher). Keep that under the wall's top: with the default 0.9 a window reaches 2.69 — above the 2.5-unit walls of File › New › Room; a sill of 0.7 fits them. |
| `opts.glow` | select | `daylight` | `daylight`, `warm` | Daylight: pale sky light `{ day: 1.15, night: 0.03 }` (a dusky blue sky at night). Warm: golden `{ day: 0.95, night: 1.1 }` — a late-sun or lamplit glow that holds through the night. |
| `opts.curtains` | select | `red` | `red`, `linen`, `none` | |
| `opts.beam` | bool | `true` | | The light shaft: two additive sheets from the opening to the floor (a 45° sun) and the lit patch, emissive only (`light_beam`), `{ day: 0.32, night: 0 }` (warm 0.36): gone at night, no shadow, no point light. |
| `opts.flowers` | bool | (none) | | A flower box on the sill. |

**Placement:** `(x, wall face)`: on a north wall whose face is at `z = Z`, place it at `(x, Z)`; the
floor height is sampled 0.6 into the room. The footprint (`(panes + 1) × 0.3`) lies in front of
the wall line. The panes and the shaft are one shared material each per `glow` (one emissive
descriptor each); add a `light` object near it if the room should be lit by it.

### sacks

Tied burlap grain / flour sacks: a row of up to three standing 0.52 apart, a fourth lying across
their shoulders.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | The row runs along local x. |
| `opts.count` | int | `3` | 1–4 | |
| `opts.seed` | int | (none) | 0–9999 | Lumps, lean and turn of each sack. |

## Structures (line objects)

### fence

| Field | Type | Default | Notes |
| --- | --- | --- | --- |
| `x0`, `z0`, `x1`, `z1` | number | start + 2 units east | The run. |
| `opts` | object | `{}` | Builder options without an inspector field: `height` (0.95), `spacing` (post spacing, 1.0), `rails` (2; `1` = one rail). |
| `opts.style` | select: `''` (*Wooden*), `balustrade` (*Marble balustrade*) | (none: wooden) | The sky city's (no default): `balustrade` builds a white marble balustrade — a polished plinth, vase balusters, posts every ≈ 2.4 u with gold caps, a handrail with a gold fillet; since the sky city's gilding pass (2026-11-04) the handrail's top and the posts' lower cap blocks gold over white balusters on a white base (the sky kit's `buildBalustrade`, `sky/Decor.js`; its `height` 1, 0.5–2.5) — with exactly the wooden fence's colliders. It loads the sky kit. |

**In the game:** posts and rails; box colliders along the run. The whole fence sits at the ground
height of its **midpoint**, so keep a fence on level ground (split it where the ground steps).

### bridge

| Field | Type | Default | Editor range | Notes |
| --- | --- | --- | --- | --- |
| `x0`, `z0`, `x1`, `z1` | number | | | Bank to bank. |
| `opts.width` | number | `2` | 1.2–6, step 0.1 | Deck width (the range reaches 6 for the sky city's 3–5 u viaduct decks; 3.5 before 2026-10-28 — an editor range only, no file changes). |
| `opts.arch` | number | `0.25` | 0–0.6, step 0.02 | Arch height (the builder's default when absent is `min(0.4, 0.05 × length)`). |
| `deckY` | number or `null` | `null` | −2–20, step 0.05, blank = auto | Deck height in world units (height level × 0.5; inspector: *Deck height, world units*). |
| `opts.style` | select | (none: wooden) | `''` (*Wooden*), `viaduct` (*Marble viaduct*) | The sky city's (no default): a white-and-gold multi-arch viaduct over the void (below). It loads the sky kit. |
| `opts.piers` | number or `null` | (none) | 0–60, step 0.5, blank ≈ 9 (*Piers below the deck (viaduct)*) | How far a viaduct's piers hang below its deck. |

Builder extras: `postDepth` (1.4), `rails` (true). `rails: false` leaves out only the rail
planks: the posts stay, and so do the box colliders along both edges — a rail-less deck or pier
still keeps the walker out of the water (no shipped level uses it).

**Deck height** (`bridgeDeckHeight`) when `deckY` is null: the ground just outside the start
point (0.5 units beyond `x0, z0`), or outside the end point if the start is not solid ground;
never below the highest water surface under the span + 0.1 (sampled at the ends, quarter points
and middle); with no bank at either end, the water surface + 0.3.

**In the game:** planks, posts and rails; box colliders along both rails; **walk surfaces**
stepped along the arch, so the deck is walkable ground even over water (and a spawn on a deck is
valid). The first plank segment of an arched deck is `arch · sin(π / 2n)` above the deck height
(n = one segment per half unit), so a bank one level below the deck can be too high a step
(> 0.55); Level › Check for problems lists such bridge ends. Posts standing in water carve the
shore foam.

**A viaduct** (`opts.style: 'viaduct'`, the sky kit's `buildViaduct`, `sky/Viaduct.js`): a marble
deck with a gold inlay line and a dentilled cornice, balustrades with gilt finials, slim gold lamp
posts (from 6 u long; at most two light descriptors, from 10 u long — [§4](#4-point-lights-budget-and-priority)),
round arches with gold-lined archivolts and keystones, and piers hanging `opts.piers` below the deck
— ashlar shafts with glowing blue lancets ending in inverted spires with a ring of glowing gold, the
pendants over the void; `piers` 1.5–2.5 builds a beam with short gold-tipped drops instead, below 1.5
the deck slab alone (a footbridge over a canal). Its walk surfaces and rail colliders are **exactly**
the wooden bridge's for the same line, width, arch and deck height (each walk rect also carries
`ground: 'stone'`: the player's footsteps are stone on it); it merges into the level's batches. On a
sky level (`environment.sky`) the level checks let a bridge span the void instead of water.

## Water

### waterfall

Place it on the edge between a higher and a lower water tile.

| Field | Type | Default | Editor range | Notes |
| --- | --- | --- | --- | --- |
| `width` | number | `2` | 1–6, step 0.5 | |
| `facing` | select | `S` | `N`, `S`, `E`, `W` | Direction the water falls **toward**. Any other value falls toward +Z like `S` (`waterfallDir` in `Water.js`, shared by the builder, the game's spray anchors and the editor). |
| `mist` | `{ count?, alpha? }` | count `max(4, round(8 × width))`, alpha `0.07` | (no inspector field) | Spray emitter tuning. |
| `splash` | bool | `true` | (no inspector field) | `false`: no spray bursts or glints, not an audio anchor. |
| `drop` | number or `null` | (none) | 1–120, step 0.5, blank = to the water below (*Drop into the void*) | The sky city's (no default): a fall into the void (below). It loads the sky kit. |

**Build** (`buildWaterfall`): the top surface is sampled half a tile upstream of `(x, z)` and the
bottom half a tile downstream (water surface there, else ground), and the falling sheet runs
between them (bottom at least 0.05 below the top). The sheet animates every frame; a `mist`
emitter rises from its foot.

**In the game:** no collider, not batched. While the foot of a splashing fall is within 30 units
of the camera focus, the game adds splash bursts (every 0.28 s) and glints (every 0.9 s); the
roar of the water ambience is anchored at the foot (0.6 units downstream).

**A fall into the void** (a finite `drop`; place it on the edge between the last water tile and the
void): `LevelObjectBuilder` hands it to the sky kit's `buildSkyFall` (`sky/SkyFall.js`) with the
water surface half a tile upstream as its top (`waterfallTop`) and `drop` clamped to 1–120. One
curtain of white water (a pale white-blue body lit × 1.1 by day, blue strands) arcs over the lip and
falls `drop` units, flaring as it falls (a narrow fall into a veil; a broad one keeps its curtain);
it pours whole for 70 % of the drop and dissolves into the air over its lower ≈ 30 %
(`DISSOLVE_AT` 0.7) — no pool, no splash, no hard edge; one unmerged mesh (one draw call, one shader
program for every such fall, `luminati:sky-fall`), no shadow, no collider, and one `mist` emitter
(one draw call) instead of the foot mist, from ≈ 0.76 of the drop to the foot and as wide as the
curtain there. The world records it with its anchor at the **lip**, `splash: false` (no spray
bursts or glints) and `roar: true` (the water ambience's roar stays, anchored at the lip). The level
checks take a fall with a `drop` whose downstream tile is the void (or off the map) as one: water
above it and across its lip, nothing below to check.

## Characters

### npc

A villager who idles, walks, turns to the player and talks.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `name` | text | `"Villager"` | | Speaker name plate, a name translated as a term. Blank → `Villager` (shown as the UI string `game.default.villager`). |
| `title` | text | (none) | | *(Optional, absent by default; additive 2026-10-10.)* The small title beside the name plate when this villager speaks (Sela's "Warden of the Cinderwatch"); translated at display by the key the object holds for it, `textKeyOf(obj, 'title')` (`speakerTitle`, [I18N.md §4.8](I18N.md#48-call-sites); extracted as kind `title`). Blank or absent = no title. |
| `dialogue` | dialogue | `["Hello, traveler!"]` | | Pages ([§13](#13-text-fields-and-dialogue-syntax)). Ignored when `script` names a known script. |
| `action` | select | `none` | `NPC_ACTIONS` | Built-in action after the dialogue ([§14](#14-npc-actions-behaviours-and-scripts)). |
| `item` | text | `""` | | What a `shop` NPC hands out; blank = `Crisp Apple` (its identity in the inventory and the story; the offer shows the UI string `game.default.item`). Any text is an item name (the inventory has no prototype, so `constructor` is an ordinary item), translated as a term where a conversation offers it: the shop action, or a `shop` command in the villager's talk script. |
| `preset` | select | `villager` | `CHARACTER_PRESET_NAMES` | Look (procedural sprite sheet). Unknown → `villager`. |
| `facing` | select | `down` | `FACINGS` | Start / home facing. |
| `behaviour` | select | `wander` | `NPC_BEHAVIOURS` | How it moves ([§14.2](#142-behaviours)). |
| `wander` | number | `1.2` | 0–5, step 0.1 | Wander radius around home. ≤ 0.2 = stays put. |
| `speed` | number | `1` | 0.3–2, step 0.05 | Walk speed (units/s; the game's floor is 0.1). |
| `portraitColor` | color | `#c9a45c` | | Name plate colour. |
| `script` | select | `""` | `NPC_SCRIPTS` | Hand-written conversation; overrides `dialogue` + `action`. |
| `talkOffset` | `[dx, dz]` | (none) | (no inspector field) | Where the player talks to the NPC, relative to `x, z` (e.g. across a counter). Legacy absolute: `talkPoint: [x, z]`. |
| `talkRadius` | number | `1.6` | (no inspector field) | Talk distance; the game's floor is 0.5. |
| `area` | rect | square of `max(0.5, wander)` round home | (no inspector field) | The rect a `chase` NPC roams, relative to `x, z`. Legacy absolute: `bounds`. |
| `spec` | object | (none) | (no inspector field) | Sprite overrides merged over the preset (`createCharacterSheet` spec fields: `hair`, `hairStyle`, `hat`, `outfit: { top, bottom, accent }` …; palette ramp names or hex). Drawn by the game (since 2026-10-07) and the editor preview; anything but an object is ignored. *The Bells of Evermere*'s parts (additive; drawn only for a spec that asks for them, so every other sheet stays pixel-identical): `weapon: 'hammer'` (the bell-founder's hammer; `gear.hammerGlow`: glow texels on its head), `hat: 'crown'` (a tall frost crown, `hatColor`), `hat: 'greathelm'` (the Hushguard's barrel helm with a T-slit, the eyes glowing in `eyes`' colour through it; it hides pointed ears), `hoodTrim` (a fur rim colour on `hat: 'hood'`), `gear.crest` (`'anchor'` \| `'plain'` on a greatshield's face; absent: the wyvern). A spec using one makes the level fetch the character kit's chunk first (`loadCharacterKit`, `CharacterKit.js`; the editor loads it at start). |
| `talk` | script | (none) | the script editor | A talk script ([STORY_SCRIPT.md §7](STORY_SCRIPT.md#7-talk-scripts-and-actors)): when it holds a line it replaces `dialogue`, `action` and `script`. |
| `actor` | text | (none) | | The story character this villager is (story files' `actors`): its talk script when `talk` is empty, its name as a speaker, one visit count across levels. |
| `flag` | text | (none) | | The story flag set when a conversation with this villager ends (a level with a story, or a campaign). |

**In the game:** a `Sprite3D` with the preset's sheet, `spec` merged over it (sheets are shared
between NPCs with the same preset and `spec`), a blob contact shadow and a sun-facing shadow; a moving circle collider (0.34) that
the player and other characters bump into; ground foliage keeps a clearing of
`min(8, wander) + 0.8` round the home spot. The "Talk" prompt appears above the head (lower for
the `child` preset). While talking the NPC stops, faces the player and resumes afterwards. The
game counts visits per NPC (`visits` in scripts). Big levels update far villagers every 4th frame.
A villager faces a **world** direction (`npc.facing`, unit x / z: from `facing` — `down` is +Z —, its
walks, its glances, a talk, a story's `face`), and its sprite's row is that direction seen from the
camera, chosen again whenever the camera's yaw has moved more than ≈ 3°: turning the camera with
Q / E turns idle villagers' rows with it, and a villager who faced the hero still does after a
story `shot` from the far side ([SIEGE_AND_FESTIVAL.md §6](../design/SIEGE_AND_FESTIVAL.md#6-villagers)).
A villager with a set-piece behaviour (`panic`, `dance`, `cheer`, `cower`), or one the level's
story poses (`pose <who> …`, `Game.posed`), is drawn from the **festival sheet** (the plain sheet's
six columns and nine poses, `FestivalPoses.js`).

### critters

A group of animals.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `kind` | select | `chicken` | `CRITTER_KINDS` | Unknown → `chicken`. |
| `count` | int | `4` | 1–8 | The game accepts 0–16 (rounded, clamped). `null` or `""` = the number of `spotOffsets` (a *missing* `count` is filled with 4 on load). |
| `radius` | number | `2.5` | 0.5–8, step 0.1 | Roam radius (minimum 0.3); also the default yard (a square of this half-size). |
| `area` | rect | (none) | (no inspector field) | Chicken yard relative to `x, z` (legacy absolute `bounds`). Chickens are kept inside it. |
| `spotOffsets` | `[[dx, dz], …]` | (none) | (no inspector field) | Exact start spots relative to `x, z` (legacy absolute `spots`), at most 16. The first animals take the spots; extra ones are scattered. |
| `seed` | number | hash of the id | (no inspector field) | Placement RNG seed. |
| `seedBase` | number | hash of the id mod 10000 | (no inspector field) | Behaviour seed of animal `i` is `seedBase + i`. |
| `speed` | number | per kind | (no inspector field) | Walk speed override (minimum 0.1). |

Start positions (`critterStartPoints`, identical in the editor preview and the game): animals on
their spots first; the rest scattered over the yard (the `area`, else the roam-radius square),
inset 0.3 / 0.2 units, with up to 6 tries each to land on walkable ground; a single animal
without spots starts at `(x, z)`.

| Kind | Speed | Radius | Behaviour |
| --- | --- | --- | --- |
| chicken | 0.8 | 0.15 | Pecks and wanders inside its yard; scatters (3.4 u/s) from the player and from `chase` villagers within 1.7 units. |
| cat | 1.1 | 0.18 | Wanders within the roam radius of home, rests 3–8 s, looks at the player within 2 units. |
| dog | 1.3 | 0.22 | Same behaviour as the cat. |
| bird | 0.9 | 0.10 | Hops round home (within the roam radius); flies off when the player comes within 2.3 units and lands again 9–15 s later once the player is more than 5 units from its home. Casts no sprite shadow. |

**In the game:** sprites only, no colliders. Big levels update far critters every 4th frame.

## Markers

### emitter

A **particle area**: a box of particles centred at `(x, ground + dy, z)`.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `preset` | select | `fireflies` | `EMITTER_PRESETS` | The effect. Unknown: the game skips the area (`could not create particle area … unknown preset` warning); the editor shows its box without particles (`[Viewport3D] particle area "…": unknown preset "…"; not previewed.`). |
| `size` | `[x, y, z]` | `[8, 2.4, 8]` | x, z 0.5–40 (step 0.5); y 0.5–12 (step 0.1) | Box size. The game clamps x, z to 0.1–200 and y to 0.1–60. |
| `count` | int | `30` | 1–200 | Particles; the game clamps to 1–1000. |
| `dy` | number | `1.2` | 0–10, step 0.1 | Box centre height above the ground at `(x, z)`; the game clamps to −5…30. |
| `params` | object | (none) | (no inspector field) | Extra `Particles.createEmitter` config merged **under** the object's own values: it cannot override `preset`, the box or `count` (but see the note on `rate` below). |

Presets as particle areas ([`PARTICLE_PRESETS`](../../src/engine/fx/Particles.js)):

| Preset | Look | Time / weather behaviour in the game |
| --- | --- | --- |
| `fireflies` | green-gold blinking glows, slow drift | Night only (`nightVisibility: 1`); off in rain and snow. |
| `leaves` | tumbling autumn leaves (cutout sprites) | Thin out to 40 % at night; less in snow. |
| `petals` | tumbling pink petals | Off in rain and snow. |
| `dust` | warm glowing motes | Dimmed at night; 15 % in rain, off in snow. |
| `embers` | rising orange sparks | Always on. |
| `smoke` | soft grey plumes | Always on. |
| `mist` | pale spray / haze | Always on. |
| `sparkle` | four-point star glints | Always on (used over water pools for sun glints). |
| `snow` | snowflakes | Camera-following precipitation preset (see note). |
| `rain` | rain streaks | Camera-following precipitation preset (see note). |

Notes:

- `params` accepts any preset parameter: `life`, `size`, `sizeEnd`, `color`, `colorEnd`, `colors`,
  `hdr`, `alpha`, `fade`, `velocity`, `velocityVariance`, `gravity`, `drag`, `windInfluence`,
  `turbulence`, `spin`, `twinkle`, `blink`, `nightVisibility`, `lit`, `followCamera`, `seed`…
  (full list in the header of [`Particles.js`](../../src/engine/fx/Particles.js)). Shipped levels
  use e.g. `"params": {"life": [0.5, 1.1]}` on sparkle areas.
- A `rate` in `params` **does** change the particle count (`count = ceil(rate × mean life)`),
  despite the rule above.
- `rain` and `snow` presets carry `followCamera: true`: as a particle area they follow the camera
  instead of staying in their box. Add `"params": {"followCamera": false}` to pin them. (For the
  level's weather use `environment.weather`.)
- An emitter object whose id is `dust` is kept as a particle area; the camera-following dust of
  `environment.dust` is separate.
- Each particle area is one instanced draw call. On big levels areas more than 34 units from the
  camera focus are switched off.

### region

A named rectangle: the HUD location plate, arrival banners and world-map labels.

| Field | Type | Default | Editor range | Notes |
| --- | --- | --- | --- | --- |
| `minX`, `maxX`, `minZ`, `maxZ` | number | 4 × 4 round the click | drag | World units. |
| `name` | text | `"New area"` | | HUD plate title and world-map label. |
| `sub` | text | `""` | | HUD plate sub-line; blank = the level name. |
| `minY` | number or `null` | `null` | −5–20, step 0.1, blank = any | Only counts while the player stands **above** this world height (height level × 0.5; inspector: *Only above height, world units*) — a plateau region over a lower one. |
| `banner` | text | `""` | | Arrival banner subtitle; blank = no banner. |

**In the game** (checked every 0.3 s): the first region, in object order, with
`minX ≤ x < maxX`, `minZ ≤ z < maxZ` (and `y > minY` when set) is the current region; its name
and `sub` go on the HUD plate. Between regions the plate keeps the last name. The first time in a
play session the player enters a region **name** that has a `banner`, the banner shows
`name` + `banner` for 2.6 s (Emberfall's Windmill Hill uses a `minY` region with the banner and a
second, banner-less region for the stairs below it). On the world map (N / Tab) regions label the
map, one label per region name; a region that contains a smaller region's centre gets the bold,
letter-spaced "area" style, and labels move (or, for areas, are set compact) to avoid overlaps
(`WorldMap` in [`src/engine/ui/Minimap.js`](../../src/engine/ui/Minimap.js)). The level's own
banner (name + subtitle, 3.2 s) shows when play starts.

### exit

A campaign exit: where the player leaves for another level of the campaign. A level played on its
own ignores it, so only a campaign's level files have their exits' texts translated: the `label`
of a `use` exit and the `locked` pages of one with `requires`.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `minX`, `maxX`, `minZ`, `maxZ` | number | 4 × 4 round the click | drag | World units; must cover walkable ground (usually the road where it meets the map edge). |
| `to` | text | `""` | | The target level: its file name in the campaign's `levels/` folder, without `.json`. |
| `entrance` | text | `""` | | An entrance's name in the target level. Blank: across the seam when the campaign places both levels (`at`), else the target's player start. |
| `mode` | select | `walk` | `EXIT_MODES` | `walk`: walking into the rect travels; `use`: a prompt (`label`) and Space travel — a door, a cave mouth. |
| `label` | text | `"Enter"` | | The prompt's verb of a `use` exit. A built-in verb (Enter, Look, Read … — I18N.md §4.8) is shown as the UI string; any other label (*Climb up*) is a unit translated by its key. |
| `requires` | condition | `""` | | A story condition the exit needs (a flag name, `item:cellar-key` …); blank = always open. Checked whenever the player tries it. |
| `locked` | lines | `[]` | | What the player reads while the condition does not hold, one page per entry (blank: "The way is closed.", the UI string `campaign.exit.closed`). |

### entrance

A campaign arrival point that exits of other levels name.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `name` | text | `""` | | What exits call it; blank = its id. Two entrances with one name: exits find the first (the editor and `level:check` say so) — except two story variants of one entrance (conditions that can never hold together: one's `when` is the other's `unless`, `a and b` / `unless: a` …), which may share a name. |
| `facing` | select | `down` | `FACINGS` | The player's facing on arrival. |

The editor's "Check for problems" lists an exit without a target or over no walkable ground, two
entrances sharing a name and an entrance off walkable ground (`travelIssues` in
[`src/engine/level/Travel.js`](../../src/engine/level/Travel.js)); its "walkable ground reaches the
map edge" warning skips the tiles inside exits.

### event

A story event ([STORY_SCRIPT.md §6](STORY_SCRIPT.md#6-events-and-triggers)): a rectangle whose
script runs when its trigger fires. Builds nothing; the editor draws it (`!`, gold).

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `minX`, `maxX`, `minZ`, `maxZ` | number | 4 × 4 round the click | drag | World units: the area of `use`, `enter`, `leave`; where the editor draws the others. |
| `on` | select | `use` | `EVENT_TRIGGERS` | `use` (Space inside it) · `enter` · `leave` · `arrive` · `change` (its `if` becomes true) · `time` (`at`) · `cleared` (`group`). |
| `once` | bool | `false` | | Never runs again after it ran (saved). |
| `run` | script | `[]` | the script editor | What happens ([STORY_SCRIPT.md §4–5](STORY_SCRIPT.md#4-scripts)). |
| `background` | bool | (none) | *Runs in the background* | A background run ([STORY_SCRIPT.md §6](STORY_SCRIPT.md#6-events-and-triggers)): the script plays while the player keeps walking — it holds no one and opens no dialog window — so it may use only lines that need no input and move no one but villagers (`bark`, `emote`, villagers' walks, `set`, `toast` …; no dialogue or `choice`). The checks report every other line as an error. Read as `=== true`; absent unless set (no default, so files that do not use it do not change). |
| `label` | text | (none) | | The Space prompt's verb (`use`); blank = "Look". A built-in verb (Look, Read …) is shown as the UI string; any other label (*Search*) is a unit translated by its key. |
| `if` | condition | (none) | | A guard (the event runs only while it holds; a `use` prompt shows only then) — for `change`, the condition whose becoming true fires it. |
| `at` | number | (none) | 0–24, step 0.25 | `time`: the hour. |
| `group` | text | (none) | | `cleared`: the enemy group object's id. |

### marker

A named spot for the story's staging commands (`walk ilse well-side`, `camera well-side`,
`teleport player well-side`). Invisible in the game; the editor draws it (`✦`, gold).

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `name` | text | `""` | | What scripts call it; blank = its id. |
| `facing` | select | `down` | `FACINGS` | How an actor put here faces (`teleport`). |

## Combat

The combat-only types (`combat: true`, category **Combat**; the set piece `skyDragon` is one too,
[below](#skydragon)). A level with an `enemy` object — or
`environment.combat: true` — plays with combat; `environment.combat: false` forces a peaceful level
([LEVEL_FORMAT.md §9.2](LEVEL_FORMAT.md#92-optional-fields)). On a peaceful level `enemy` objects
spawn nothing and chests and waystones are props with examine text. Older engines that do not know
these types drop them with a `normalizeLevel` warning.

### enemy

A group of hostile creatures (or the training dummies, or the boss) that the combat system spawns
at load. No geometry of its own (`LevelObjectBuilder.build` returns `null`; the editor previews the
group with its sprites, home ring and, for the boss, the arena).

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `kind` | select | `slime` | `ENEMY_KINDS` (labels from `ENEMY_INFO`) | Unknown: the editor previews slimes, the game spawns nothing for the group. Stats per kind: `src/game/combat/defs.js` (COMBAT.md §7.1); the seven set-piece kinds' in `src/game/combat/defs/brutes.js` (`drakeborn`, `ashhound`, `wyrmcaller`), `defs/swarm.js` (`kobold`, `whelp`, `emberimp`) and `defs/dragon.js` (`dragon`), their brains `ai/<kind>.js`, their rosters [COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon). |
| `count` | int | `3` | 1–8 | The game accepts 0–8 (a boss group — `golem`, `dragon`: 0–1). `null` or `""` = the number of `spotOffsets` (as for critters). |
| `radius` | number | `3` | 0.5–12, step 0.1 | Home radius: the default scatter square, the idle wander area, the leash's base. |
| `level` | int | `1` | 1–10 | Scales non-boss HP ×(1 + 0.2 (L − 1)), ATK ×(1 + 0.12 (L − 1)), XP, gold; display only for the boss. |
| `elite` | bool | `false` | | HP ×1.8, ATK ×1.25, poise ×1.5, XP ×2.5, gold ×3, a guaranteed heart, an always-visible gold-framed bar. |
| `name` | text | `""` | | Name plate (blank: the kind's label; elites `Elite <label>`). |
| `spotOffsets` | `[[dx, dz], …]` | (none) | (no inspector field) | Exact start spots **relative** to `x, z`; the first creatures take them. |
| `area` | rect | (none) | (no inspector field) | Scatter rect **relative** to `x, z` instead of the radius square. |
| `seed` | int | `hashString('enemy:' + id)` | (no inspector field) | Scatter seed. |
| `arena` | rect | (none) | (no inspector field) | **Required for a boss** (`golem`, `dragon`): the boss arena, relative to `x, z`. |
| `gate` | `[dx0, dz0, dx1, dz1]` | (none) | (no inspector field) | **Required for a boss:** the gate segment on the arena's boundary, relative to `x, z`. |
| `besiege` | `[x, z]` or `[x, z, r]` | (none) | (no inspector field) | Set piece: the **world** point (a house) the idle group attacks from a ring of radius `r` (default 2.6, clamped to 0.5–12). Read by the brutes' idle (`drakeborn`, `ashhound`, `wyrmcaller`): each takes a spot on the ring, walks there and hacks, rakes or flings fire at the house in turn — no hitbox, no damage —, and turns on the party by the normal aggro. Other kinds idle as usual. A boss's adds never besiege. |
| `swarm` | bool | (none) | *Swarm (rushes the party)* | Set piece: at the first active step after the group appears (a `when` that comes true) — or at the level's first active step when it is there — every foe of it wakes and rushes the party: each takes the player or a nearer companion; no leash, no home zone, aggro at any distance, chase paths up to 80 u, never giving up when stuck (it paths again); a swarm flier is held to the map only. Never in a cutscene's ambient step (a scene's foes stand idle until it ends). After the player's fall the survivors go home and stay calm 6 s, their rush spent ([COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) V4, V19). |

*The Bells of Evermere*'s eight kinds (`hushguard`, `frostwolf`, `rimecrow`, `cantor` and the
bosses `rimehart`, `mawkin`, `gullet`, `hushedking`; `ENEMY_INFO[k].owner: 'evermere'`, set-piece
kinds) are a **lazy enemy pack**: their stats, brains, sheets, FX frames and presets live in
`src/game/combat/packs/evermere/`, fetched only by a level whose groups use one of them (the editor
loads the pack at start for its preview); their bosses need an `arena` and a `gate` as every boss
does. Their numbers and rules: [COMBAT.md §30](../contracts/COMBAT.md#30-the-bells-of-evermere).

The optional fields are never written by default and are all relative (but `besiege`, a world
point), so moving the object in the editor moves them. A level with a set-piece kind, a `besiege`,
a `swarm` or a `skyDragon` is a **set-piece level** for the combat (`CombatSystem.setpiece`): while
a story scene holds the player there, the idle foes, a boss's intro, the dying and the sky dragons
go on in the **ambient step**, hurting no one (COMBAT.md §29 V1–V2, V17). Start positions: `enemyStartPoints(g, isWalkable)` — the `critterStartPoints`
algorithm (spots first, then up to 6 seeded tries per creature onto ground the caller accepts;
fliers pass a test that also accepts water), identical in the game, the editor and the generators.

### chest

An iron-banded treasure chest (`PropFactory.chest`, [`props/CombatProps.js`](../../src/engine/world/props/CombatProps.js)).

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | 0 = the front (and the lock) faces +Z, the camera. |
| `gold` | int | `20` | 0–500 | Coins that pop out on opening. |
| `potions` | int | `0` | 0–5 | Healing Draughts that pop out. |
| `upgrade` | select | `none` | `CHEST_UPGRADES` | One `upgrade` pickup: +20 max HP, +10 max MP or +3 ATK (Inspector labels: None, Max HP +20, Max MP +10, Attack +3; the file stores the values). |

**In the game:** ~0.9 × 0.6 × 0.6 u, a circle collider r 0.45, the interact point 0.8 u in front
(radius 1.2). The lid is a separate animated part: the prop's `controls.open()` swings it open in
0.4 s. On a combat level *Open* pops the contents out as pickups and disables the chest for the
session (COMBAT.md §6.12); on the world map a chest's marker appears once it is discovered.

### waystone

A rune pillar with a floating crystal: the combat checkpoint (`PropFactory.waystone`).

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `name` | text | `"Waystone"` | | Toasts (`<name> attuned`, `Rested at <name>`) and the examine speaker; a name translated as a term (blank: the UI string `game.default.waystone`). |

**In the game:** ~2.1 u pillar (the crystal floats to ≈ 3 u), a circle collider r 0.5, the interact
point at the stone (radius 1.5). The crystal and its runes wear a per-instance emissive material
registered with `{ day: 0.9, night: 1.6 }` (it glows by day, through bloom — no point light); the
prop's `controls.setAttuned(on)` switches its emissive colour from `#3a8fb0` to `#7fe3ff`. On a
combat level walking within 2 u attunes the stone (the respawn point is 1.2 u south of it) and
*Rest* heals and returns every non-boss enemy home (COMBAT.md §6.12).

## Set pieces (Vanquish the Evil Dragon)

The types, fields and values built for the campaign *Vanquish the Evil Dragon* (catalog flag
`setpiece: true`). Their contract is [DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md) (§5.3);
this section lists the data and what the game builds from it; the art, the budgets and the tests are
[SIEGE_AND_FESTIVAL.md §3–6](../design/SIEGE_AND_FESTIVAL.md#5-set-pieces) (houses, fire, debris,
garlands, villagers) and [ARID_LOOK.md §4–6](../design/ARID_LOOK.md#6-rocks-and-crags) (trees, rocks,
crags). All five types are live story types (Travel.js `LIVE_STORY_TYPES`): the props come and go
with the level's story groups, the sky dragon by the combat system's presence. Every builder reads
its options as untrusted level data (numbers clamped, kinds looked up in its own tables, an unknown
kind its default) and draws its randomness from `f.rng(type, x, z, opts.seed)` only.

Additions to existing types (optional, never in `defaults`, absent from files that do not use them):
`house` `opts.ruin`, `opts.burning`, `opts.flatRoof` and the arid walls and roofs ([house](#house));
`tree` kinds `juniper`, `deadwood`, `palm`, `cypress` and `opts.charred` ([tree](#tree)); `rock`
`opts.stone` ([rock](#rock)); `npc` behaviours `panic`, `dance`, `cheer`, `cower`
([§14.2](#142-behaviours)); `enemy` `besiege` and `swarm` and the seven set-piece kinds
([enemy](#enemy)).

### fire

A set-piece fire (`PropFactory.fire`, [`props/SetPieces.js`](../../src/engine/world/props/SetPieces.js)):
a base by kind, a cluster of flames and rising sparks, one light day and night, smoke. Not rotatable
(a random yaw).

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `opts.kind` | select | `blaze` | `FIRE_KINDS`: `blaze`, `bonfire`, `brazier`, `embers` | Below. |
| `opts.size` | number | `1.5` | 0.3–6, step 0.1 | Scales the base, the flames, the collider and the scorch mark; the light, the sparks and the smoke by √(size / 1.5). |
| `opts.smoke` | bool | `true` | | The kind's smoke column (none for a brazier). |
| `opts.light` | bool | `true` | | One point light, day and night, priority 0 (`LIGHT_PRIORITY.fire`, [§4](#4-point-lights-budget-and-priority)). |
| `opts.seed` | int | `1` | 0–9999 | |

Builder options without an inspector field: `opts.intensity` (0–60) and `opts.distance` (2–30)
override the light's.

| Kind | What it is | Collider (circle r) | Light at size 1.5 (intensity / range) | Smoke (rate at 1.5) |
| --- | --- | --- | --- | --- |
| `blaze` | a fire on a heap of charred beams on an ash bed, a scorch mark | 0.36 × size + 0.2 | 14 / 10 | `smokeDark` (1.6) |
| `bonfire` | the festival's great fire: a teepee of logs in a ring of stones over glowing coals | 0.62 × size + 0.2 | 22 / 14 | `bonfireSmoke` (2.4) |
| `brazier` | an iron bowl of coals on a carved sandstone pedestal | 0.3 × size + 0.2 | 10 / 8 | — |
| `embers` | a smouldering mound: ash over dull coals, charred stubs | none | 6 / 6 | `smokeWisp` (1.2) |

**In the game:** the light is `#ff7a2e`, flicker 0.55, `nightOnly: false`; the coals are emissive
(`{ day 1.3, night 1.9 }`). The flames, their glow cards and the sparks are instances of the
instanced flame batch (`FlameBatch.js`): `World` merges every prop's fire — the burning houses'
too — into three meshes for the whole level, three draw calls; a fire costs one particle emitter
(its smoke) and no ember emitter ([SIEGE_AND_FESTIVAL.md §4](../design/SIEGE_AND_FESTIVAL.md#4-fire-the-instanced-flame-batch)).
The three flame materials exist only on a level with set-piece fire (a `fire`, a burning house) and
compile in its warm-up.

### debris

Set-piece wreckage (`PropFactory.debris`, [`props/SetPieces.js`](../../src/engine/world/props/SetPieces.js)),
scaled by `size`.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | (none: 0) | step 15° | No default (the contract's defaults); written when turned. |
| `opts.kind` | select | `rubble` | `DEBRIS_KINDS`: `rubble`, `cart`, `timbers`, `wall`, `tent`, `bones`, `barricade` | Below. |
| `opts.size` | number | `1` | 0.3–8, step 0.1 | |
| `opts.charred` | bool | `false` | | Burnt black (charred stone, glowing ends on the timbers) on a scorch mark — not the awning or the bones. |
| `opts.seed` | int | `1` | 0–9999 | |

| Kind | What it is | Colliders |
| --- | --- | --- |
| `rubble` | a heap of broken masonry, roof tiles and a plank | a circle r 0.75 × size |
| `cart` | an overturned cart: a wheel up on its axle, the other in the dust, the shafts, the load spilled | a box 1.8 × 1.3 (× size) |
| `timbers` | fallen roof beams crossing each other | a circle r 0.95 × size |
| `wall` | a broken wall stub with a stepped top, rubble below | a box 2.6 × size along the wall, 0.45 × size + 0.2 across |
| `tent` | a market awning torn down off its posts, a crate tipped over, fruit rolled out | its four posts (circles r 0.2) |
| `bones` | a dragon's skeleton on its side — the spine, the ribs arching over the ground, a horned skull, the jaw fallen apart; 7.2 × size long | the spine (every third vertebra, r 0.42 × size), the skull (r 0.75 × size) and each unbroken rib's tip (r 0.32 × size): the ground under the ribs stays walkable |
| `barricade` | a cheval-de-frise of sharpened stakes, a crate and a barrel | a box 2.6 × 1.0 (× size) |

### crag

A rock formation (`PropFactory.crag`, [`props/Crags.js`](../../src/engine/world/props/Crags.js)),
built as the rock it is: a stack of strata — slabs of one irregular outline, hard ones jutting out
as ledges, soft ones worn back —, its walls in the stone's cliff texture with the painted strata
on the geometric ones, its ledges and top in the stone's top texture; flat-shaded, ground occlusion
at the foot, every part casting shadows. On the painted map a disc in its stone's colour
(`LEVEL_MAP_TYPES`). Two batches' worth of geometry (the stone's two materials, merged with the
level's props).

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | (none: 0) | step 15° | No default; written when turned. |
| `opts.kind` | select | `spire` | `CRAG_KINDS`: `spire`, `mesa`, `arch`, `pillar`, `boulders`, `hoodoo` | Below. |
| `opts.stone` | select | `sandstone` | `CRAG_STONES`: `sandstone`, `redrock`, `basalt`; *The Bells of Evermere*: `ice` | Textures `sandstone` / `sandstone_cliff`, `redrock` / `redrock_cliff`, `basalt` / `basalt_cliff` (`STONE_TEXTURES`). `ice` (owned: a crag of it is built from the season kit, never the set-piece kit): painted ice — `ice_crag` walls (vertical fracture planes, internal light streaks, deep teal → pale cyan, a lit left rim), `ice_crag_top` tops dusted with snow, glowing ≈ 0.15 cyan; a spire of fewer, taller facets with a sharp tip; a few crystals at every ice crag's foot. Rimeholt's and the Bell Court's spires, walls and arches (the `hush` belfry's arch is one). |
| `opts.height` | number | `6` | 1–24, step 0.25 | World units. |
| `opts.width` | number | `2.5` | 0.8–14, step 0.1 | World units: what it measures depends on the kind (below); the colliders follow it. |
| `opts.seed` | int | `1` | 0–9999 | |

| Kind | Shape (`width` is …) | Colliders |
| --- | --- | --- |
| `spire` | a tapering tower, its axis wandering, hard ledges every 2–4 strata, a bulging waist, fissures, a broken leaning tip (… the foot's diameter) | one circle at the foot, r 0.475 × width |
| `mesa` | a flat-topped table with ledged walls, a talus apron of fallen blocks, now and then a butte on top (… the long diameter; 0.72–1 of it deep) | circles of 1.1 × the short half-axis along the long axis (one when round) |
| `arch` | two legs and a span over an elliptic opening, a bevelled cross-section, the legs flaring at the foot (… the span, outside to outside; each leg 0.19 × width, 0.5–2.6) | one circle per leg (r 0.7 × the leg's width); the opening is walkable |
| `pillar` | a straight column with a few ledges and a flat top; of basalt a hexagonal prism (… its diameter is 0.84 × width) | one circle, r 0.42 × width |
| `boulders` | a pile: one big block, a few leaning on it, small stones round it (… the pile's spread) | one circle per block |
| `hoodoo` | a flared, wavy stem of soft stone under a wide darker cap that overhangs it (… the cap is up to half of it across; the stem's radius 0.27 × width) | one circle at the foot, r 0.34 × width |

The level checks (`checkLevel`, `npm run level:check`) and the generators' placer take the set
pieces' colliders from `setpieceColliders` in [`tools/lib/levelgen.mjs`](../../tools/lib/levelgen.mjs):
the builders' own (above), a mesa and a boulder pile as one circle (r 0.5 × / 0.72 × width), the
bones without their rib tips. On a level with `environment.climate: "arid"` the forest border's
scatter grows crag spires too ([ARID_LOOK.md §8](../design/ARID_LOOK.md#8-the-arid-border-and-outer-scenery)).

### garland

A line object like `fence` (`PropFactory.garland`, [`props/SetPieces.js`](../../src/engine/world/props/SetPieces.js)):
a sagging rope between (x0, z0) and (x1, z1) (at most 60 u) at `opts.height` above the ground at
its midpoint (3.4, 1–12; no inspector field), on two posts with a cross-arm, carrying pennants
(two-sided triangles and swallow-tails on linen in crimson, saffron, sky, sage and cream), paper
lanterns (red, gold, cream) or both.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `opts.kind` | select | `pennants` | `GARLAND_KINDS`: `pennants`, `lanterns`, `both` | `both`: a lantern every third, pennants between. |
| `opts.sag` | number | `0.5` | 0–2, step 0.05 | The rope's sag at its middle (units). |
| `opts.posts` | bool | `true` | | A post at each end, each with a circle collider r 0.18; `false`: no posts, no collider. |
| `opts.seed` | int | `1` | 0–9999 | |

**In the game:** the lanterns glow their own colours at night (one emissive paper material,
`{ day 0.08, night 1.5 }`); no point light.

### skyDragon

The dragon's shadow over the level (`combat: true` and `setpiece: true`, category **Combat**): no
geometry (`build` returns `null`); the combat system flies it
([`src/game/combat/SkyDragon.js`](../../src/game/combat/SkyDragon.js)), so on a level without combat
(no `enemy`, or `environment.combat: false` — a `skyDragon` alone does not turn combat on) it does
nothing. Its fields are top-level, not `opts`; every value is clamped on load.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| (rect) | `minX`, `maxX`, `minZ`, `maxZ` | 4 × 4 round the click | drag | Where its shadow flies (clamped to the map). |
| `interval` | `[least, most]` | `[5, 9]` | 1–60 s each | Seconds between volleys (seeded in the range). |
| `volley` | int | `2` | 0–10 | Fireballs per volley, 0.22 s apart. |
| `radius` | number | `2.4` | 0.5–6 | A fireball's telegraph circle. |
| `power` | number | `1.6` | 0–6 | A fireball's motion value on ATK 26 (`SKY_ATK`): 1.6 is about 25 damage to a level-10 hero. |
| `leave` | select | `N` | `CARDINALS` | The side it flies off to when the story removes it. |
| `ambient` | bool | `true` | | It flies in cutscenes (the ambient step), its fireballs harmless; `false`: it holds still while a story scene holds the player. |

**In the game:** one `SkyDragon` per object, present or not, made at load — **at most 2 a level**
(`MAX_SKY_DRAGONS`; the first two in level order, a console warning names how many more were left
out). A top-down dragon silhouette draped on the terrain (one shader material, a multiply, no
light), ≈ 9 u/s, looping over its rect and now and then low over the player; it cannot be
attacked. It throws a volley only while the player is within its rect grown by 6 u. **In a fight**
(a boss fight, or a foe aggroed near the player) a fireball is armed: it falls at the player, a
companion or a house within 24 u inside a telegraph circle that fills over 1.3 s, and hits every
target once — within 60 % of `radius` the full blow with a knockdown, the rest of the circle × 0.7.
**Outside a fight and in a scene** a volley is a harmless spectacle on a house or open ground in
the camera's view, never within 5.5 u of the party. When the story takes it away (its `when` /
`unless`) it escapes where the player sees it — at 12 u/s first over what the camera looks at, then
off toward `leave`, its shadow fading out over 5 s; when the same story change brought a boss down
(the dragon's descent) it dives to the boss's landing point instead. Entering a level applies its
presence at once (there or not, no flight). `state().combat.sky` lists them. The full rules:
[DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md) §6.5 and
[COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) (V16, V23).

## The Bells of Evermere

The types built for the campaign *The Bells of Evermere* (catalog flag `owner: 'evermere'`; only
its generator, `tools/make-bells-of-evermere.mjs`, covers them — [§1](#1-summary-of-all-types)).
Their contract is [EVERMERE_CAMPAIGN.md](../contracts/EVERMERE_CAMPAIGN.md) (§5.3, §6.3, §7.2); the
builders are `src/engine/world/props/Belfry.js`, `Ships.js`, `Monuments.js` and `Smithy.js`, all in
the season kit's chunk (`SeasonKitParts.js`: a level using any of them loads it, the editor at
start). Every part is a library material or one of the campaign's prop textures
(`src/engine/pixel/textures/evermereProps.js`, `EVERMERE_PROP_TEXTURE_NAMES`) — no program of their
own; a fire goes through the level's flame batch (`FlameBatch.js`). All four are live story types
(Travel.js `LIVE_STORY_TYPES`). Options are untrusted level data (numbers clamped, kinds looked up,
an unknown kind the default); randomness from `f.rng(type, x, z, opts.seed)` only. Every one reads
the thaw field (`src/engine/world/ThawField.js`: on a level without `environment.frost` it is never
frozen), so on a frozen level ([LEVEL_FORMAT.md §9.2](LEVEL_FORMAT.md#92-optional-fields) `frost`)
what moves stands still until the thaw reaches it.

**Bells and warmth** ([EVERMERE_CAMPAIGN.md §7.2](../contracts/EVERMERE_CAMPAIGN.md#72-bells-propresultbell-collected-by-world)).
A belfry, a `chime` monument and a `bellblank` smithy piece return `PropResult.bell = { ring(power),
mouth: [x, y, z], kind }`: `ring` swings the bell (an impulse clamped to 0.1–2: ≈ 0.45 rad at 1,
0.36 for the heavy `citadel` and `hush` bells, the shrine's struck from the side by its log; a
damped swing of ≈ 3.5 s, the clapper a free pendulum that strikes the sound bow at once and on the
swings after), `mouth` follows the swing, `kind` is the belfry's kind (`chime`, `bellblank`). The
caller plays the sound. `World` collects them in `world.bells` (a Map by object id; the groups
present as the story stands) — the story's `toll <id>` ([STORY_SCRIPT.md §5](STORY_SCRIPT.md#5-commands))
and the Hush Bell's toll ring them. A warm brazier returns `PropResult.warmth = { at: [x, z], r: 3.5 }`,
collected in `world.warmth` (present groups only): the Hush Bell's safe zones
([COMBAT.md §30](../contracts/COMBAT.md#30-the-bells-of-evermere)).

Additions to existing types (optional, never in `defaults`; the names owned in
`src/engine/level/Owners.js`): `house` `opts.icicles` ([house](#house)); `rock` and `crag`
`opts.stone` `ice`, `rock` `snow` ([rock](#rock), [crag](#crag)); `tree` kinds `blossom`, `maple`,
`goldbirch`, `snowpine`, `bare` ([tree](#tree)); the windmill's sails stopped while frozen
([windmill](#windmill)); `npc` behaviour `still` ([§14.2](#142-behaviours)) and the cast's sprite
parts (`spec`, [npc](#npc)); `enemy` kinds `hushguard`, `frostwolf`, `rimecrow`, `cantor`,
`rimehart`, `mawkin`, `gullet`, `hushedking` (a lazy enemy pack:
[COMBAT.md §30](../contracts/COMBAT.md#30-the-bells-of-evermere)).

### belfry

A bell tower standing at its point, its front (door, clock, the bell's best side) toward +Z — the
camera; the catalog gives it no rotation. Each kind is a composed silhouette that holds the toll
shot's close-up (the bell from below).

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `opts.kind` | select | `town` | `BELFRY_KINDS`: `town`, `shrine`, `lighthouse`, `abbey`, `citadel`, `hush` | Below. |
| `opts.height` | number | `9` | 4–24, step 0.5 | The bell chamber's eaves above the ground. |
| `opts.bell` | select | `bronze` | `bronze`, `black` | `black`: the frost veins and lip glow cyan, faintly. The toll's sound follows the belfry's kind, not this: give a black bell the `hush` kind. |
| `opts.lantern` | bool | `false` | *Lantern* | A lamp in the bell chamber: one light (night, `#ffc070`). |
| `opts.seed` | int | `1` | 0–9999 | |

| Kind | Built | Colliders |
| --- | --- | --- |
| `town` | Evermere's square: a stone tower on a two-step plinth, corner pilasters, an arched door, a stopped clock (its hands at 7.54 pm, the hub's blue hour), four round arches, a slate pyramid and a gilt finial with a vane. Its four progress lanterns are separate `monument` `lantern` objects the author stands at `TOWN_LANTERN_SOCKETS` — offsets (−3.4, +2.4), (−2.0, +3.4), (+2.0, +3.4), (+3.4, +2.4) from the belfry, west → east in the order the bells are rung | a box ± 2.2 |
| `shrine` | the Blossomwood's bell pavilion: a stone base, a flared lower storey of dark boards from a height of 6.5 under a balcony, four vermilion posts, a vermilion roof with upswept corners, a patina finial; a temple bell struck by a hanging log | a box |
| `lighthouse` | Saltcombe's: a whitewashed round tower with a red band, a gallery and railing, a glazed lantern room under a patina dome (emissive) and **always one light** (night, `#ffe2a0`, 14, range 18); the fog bell on a bracket over the gallery's south edge | a circle |
| `abbey` | Amberfield's: blue-grey ashlar, stepped buttresses, a lancet window, a belfry stage of pointed arches (open south and north, louvred east and west), a parapet with pinnacles and an octagonal slate spire | a box |
| `citadel` | the Bell of Rest's: an old stone tower bound in ice — slabs at its foot, sheets on its corners, spires above its roof, icicles under its cornice — the ice a dynamic child without a shadow that sublimates into the stone in ≈ 4 s where the thaw field reads ≥ 0.5 and grows back if the frost returns | a box |
| `hush` | the black Hush Bell on an iron yoke and a heavy chain under an ice arch (a `crag` arch of `ice`, width max(6.5, 0.75 × height)); on a level with a frost the arch, its yoke and chain sublimate in ≈ 4 s where the thaw field reads ≥ 0.5 (they grow back if the frost returns) and the bell comes down to rest canted on the ground; on a level without a frost the arch stands | the arch's two legs (gone with its ice) |

Draw calls: the tower merges into the level's batches; the bell is one mesh and its shadow, the
clapper (or the log) one more without a shadow, the citadel's ice one more without a shadow, the
Hush Bell's arch and its iron three more with their shadows; the
lighthouse's glass merges (emissive). Painted on the maps as a slate square (`LEVEL_MAP_TYPES`).

### ship

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | 0 points the bow toward +Z. |
| `opts.kind` | select | `cog` | `SHIP_KINDS`: `cog`, `sloop`, `rowboat` | A cog (clinker sides, an aftcastle and a forecastle, one mast with a square sail) 8 × 3 u, a sloop (a transom stern, a cabin trunk, a gaff mainsail and a jib) 6 × 2.2 u, a rowboat (thwarts, a pair of oars) 3.2 × 1.25 u (`SHIP_HULLS`). |
| `opts.frozen` | bool | `true` | *Frozen in* | Locked in the ice while the level is frozen; `false`: afloat from the start. |
| `opts.sails` | select | `furled` | `furled`, `set` | The sail rolled on its yard or boom, or set. |
| `opts.seed` | int | `1` | 0–9999 | |

**In the game:** placed at the water surface where there is water (else the ground); the hull,
deck, castles, spars, sails, rigging and name boards (carved marks, no words) are one mesh on the
ship atlas: one draw call and its shadow. **Frozen** (`frozen` and the thaw field < 0.5 at the
ship): heaved up 0.12 and listed — 5° toward its gangplank, the bow up 2° — in a collar of pressed-up
sea ice (a second mesh, no shadow); where the field thaws the collar sinks away (≈ 2 s), the hull
settles (≈ 3 s) and then bobs gently. The cog and the sloop are **walkable**: walk surfaces at deck
height (stepped with the sheer, kept at the hull's pose every frame), a step and the gunwale at the
gangplank — a static plank down the starboard side (+X) to the waterline in steps of ≤ 0.42 —, and
colliders along the bulwarks (open at the gangplank), round the castles and the mast; the rowboat
is a solid box. No light. On the maps a hull-coloured rectangle. The level checks and the
generators' placer take their colliders and decks from `evermereColliders` / `shipWalkRects`
(`tools/lib/levelgen.mjs`).

### monument

A small set piece standing at its point, composed to read from the north-looking camera (no
rotation).

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `opts.kind` | select | `grave` | `MONUMENT_KINDS`: `grave`, `statue`, `cairn`, `chime`, `brazier`, `lantern` | Below. |
| `opts.fire` | select | (none: `warm`) | `BRAZIER_FIRES`: `warm`, `cold`, `out` | A brazier's fire. No default. |
| `opts.lit` | bool | (none) | *Lit (lantern)* | A lantern's panes glow. No default. |
| `opts.seed` | int | `1` | 0–9999 | |

| Kind | Built | Colliders · light |
| --- | --- | --- |
| `grave` | a round-topped headstone of blue-grey ashlar with a carved bell, leaning a little, over a kerbed plot (the plot walkable) | the stone, a circle r 0.42 |
| `statue` | a hooded figure holding a bell before its chest, on a moulded plinth | a circle r 0.6 |
| `cairn` | five stones stacked by a path | a circle r 0.55 |
| `chime` | a wayside chime: a small vermilion-lacquered gate (two posts, a beam, a little roof) with a bronze hand-bell and its pull cord — `PropResult.bell` (kind `chime`) | the two posts (r 0.2) |
| `brazier` | a stone pedestal and an iron bowl. `warm` (absent too): coals and flames through the flame batch, sparks, a warm light and `PropResult.warmth` (r 3.5, `BRAZIER_WARMTH`); `cold`: the cyan cold fire (`#7fe0ff`; the batch's program with its own palette — up to three more draw calls, no program), a cyan light, no warmth; `out`: black charcoal, no flame, no light | a circle r 0.5 · one light (warm or cold, day and night) |
| `lantern` | a bell-lantern (an iron bell-shaped hood over four leaded panes) hanging in a small iron gate; `lit`: the panes glow (`LANTERN_GLOW`, day 0.5 / night 1.8), no light descriptor | the two posts (r 0.18) |

A brazier the story lights or puts out, or a lantern it lights, is a pair of objects on one flag (a
dark one and a lit one, one `when`, the other `unless`): the Hush Bell's toll puts a lit brazier out
by setting the flag of its `unless` ([COMBAT.md §30](../contracts/COMBAT.md#30-the-bells-of-evermere)).

### smithy

The Halloway Forge's furniture: `interior: true` **and** `owner` (the interiors demo's coverage
skips it), snap 0.25. (x, z) is the footprint's centre on the floor; rotation 0 turns the front
toward +Z and a wall piece's back to the north.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | |
| `opts.kind` | select | `forge` | `SMITHY_KINDS`: `forge`, `anvil`, `bellows`, `mould`, `rack`, `bellblank` | Below. |
| `opts.seed` | int | `1` | 0–9999 | |

| Kind | Built | Footprint (its box collider) |
| --- | --- | --- |
| `forge` | a brick hearth with a stone rim, a firepot of glowing coals and its fire through the flame batch, a brick hood on a timber mantel up into a chimney (to 3.9), the bellows' pipe on its east side, tongs and a bucket; **one light** (day and night: the room's key light) | 2.0 × 1.4 |
| `anvil` | an anvil (face, horn, heel, waist) on an elm stump | 0.9 × 0.6 |
| `bellows` | the great bellows on a trestle, the nozzle toward −X, leather pleats between two boards, the rocking pole and its chain | 1.5 × 0.84 |
| `mould` | the founder's mould stand **without its mould** (the prologue's clue): a brick pit kerb, a loam bed with the pale ring where the cope stood, the spindle and the strickle board, two loam shards | 1.3 × 1.3 |
| `rack` | a tool board on the wall: two hammers, tongs, a file, callipers — and an empty hook under the pale outline of the tuning fork | 1.6 × 0.4 |
| `bellblank` | a rough-cast bell of dark bronze hung on a chain from a beam on two trestles — `PropResult.bell` (kind `bellblank`; `toll <id>` rings it with `bellToll`) | 1.9 × 0.7 |

## The sky city (Aurelis)

The types built for the proof-of-concept level *Aurelis — The City Above the Clouds*
(`public/levels/aurelis.json`, generated by `tools/make-aurelis.mjs`; its design page:
[aurelis.md](../design/levels/aurelis.md)), catalog flag `owner: 'skycity'`: only that generator
covers them ([§1](#1-summary-of-all-types)). Their contract is [SKY_CITY.md](../contracts/SKY_CITY.md)
(§4.2, §4.3, §6). The thirteen props of category **Sky** are built by the sky kit,
`src/engine/world/sky/` — `Cathedral.js` and `Spires.js` (on the gothic helpers of `Gothic.js`),
`Civic.js` (pavilions, arcades, villas), `Decor.js` (statues, banners, planters, the balustrade),
`Magic.js` (halos, crystals, rune circles, beams), `FloatingIsles.js`, `Viaduct.js`, `SkyFall.js` —
gathered in one chunk, `SkyKitParts.js`, which a level using any of them loads (`levelNeedsSkyKit`,
[LEVEL_FORMAT.md §9.5](LEVEL_FORMAT.md#95-environmentsky-the-sky-city)); the editor loads it at
start. The camera marker `vista` (category **Markers**) builds nothing and loads no kit.

Shared rules:

- **(x, z) is the footprint's centre on the ground; the front faces local +Z** (the camera). The
  rotatable types turn by `rotation`; the floating ones are round and take none.
- **Floating types** (`halo`, `skyCrystal`, `runeCircle`, `lightBeam`, `floatingIsle`; SKY_CITY.md
  §6.4): the builder is handed the ground at (x, z) — over the void that is the map's base
  (`tileMap.baseY`, 2 u below the lowest island tile), far below the islands — and floats the prop at
  `opts.y` when it is a number (an absolute world height, clamped to −80…80), else at the ground +
  `opts.lift` (−60…60). Give anything over the void an `opts.y`. A `spire`'s and the `cathedral`'s
  apex is exactly the ground + `height`: put a halo round it at `opts.y` a little below the apex, a
  beam's base at it.
- **Materials** come from the kit's shared table (`skyMaterials(f)`, `sky/materials.js`: library
  materials on the sky textures, one fixed set of options each), so the static parts of every prop
  merge into the level's batches per material ([§3](#3-how-the-game-builds-objects)). Glow is
  emissive (`{ day, night }` levels from `SKY_GLOW`: `glass`, `window`, `gold` — the architecture's
  glowing gold —, `crystal`, `rune`, `orb` and `magic` — the magic's own, yellower gold,
  `magicGold`); by day the magic's lines and cores run over the bloom threshold and turn white-hot
  through the sky level's tone curve, while the architecture's gold stays under it and reads as
  metal. Only the cathedral, a viaduct and a tall obelisk crystal carry light descriptors
  ([§4](#4-point-lights-budget-and-priority)).
- **What moves** (a spinning halo or rune circle, a crystal, a bobbing islet) is a separate mesh in a
  `userData.dynamic` group, animated in `update(dt)` from a seeded phase; nothing magic casts a
  shadow. With `spin` 0 nothing of a halo, a rune circle or a crystal turns (a crystal does not bob
  either) and the whole prop merges into the level's batches: no draw call of its own. Every aura
  and every glow card that stands still (a pendant's and a gyre's always) merge into the level's
  batches too — one material for all of them (`luminati:sky-glow`, each glow's values in vertex
  attributes), one or two draw calls for the whole level (one on Aurelis). Keep a level's moving
  meshes near 40 (SKY_CITY.md §7).
- Options are untrusted level data: numbers clamped to the ranges below, an unknown kind or colour
  the default; randomness from `f.rng(type, x, z, opts.seed)` only.
- None is a live story type (Travel.js `LIVE_STORY_TYPES`): a `when` / `unless` on one is decided
  when the level is entered. The painted maps (`LevelMap.js`) draw none of them yet; the editor's 2D
  map does ([LEVEL_EDITOR.md §6](../contracts/LEVEL_EDITOR.md#6-editor-architecture--editorhtml-srceditor)).

Additions to existing types (optional, never in `defaults`, absent from files that do not use them;
each but `opts.piers` loads the sky kit): `bridge` `opts.style: 'viaduct'` and `opts.piers` ([bridge](#bridge)), `fence`
`opts.style: 'balustrade'` ([fence](#fence)), `waterfall` `drop` ([waterfall](#waterfall)), the
`marketStall` cloth `sky_awning` ([marketStall](#marketstall)) and, since 2026-11-05, the street
furniture's `opts.style: 'gilded'` ([lamppost](#lamppost), [signpost](#signpost)); the bridge's *Width* reaches 6 in the
inspector. A cypress in a planter is a `tree` of kind `skycypress` ([tree](#tree)) since 2026-10-29, the
sky city's own (the set-piece `cypress` would load the set-piece kit too, and is green).

The floating types' shared fields:

| Field | Type | Default | Editor range | Notes |
| --- | --- | --- | --- | --- |
| `opts.lift` | number | halo `6`, skyCrystal `2.5`, runeCircle `0.06`, lightBeam `0`, floatingIsle `-6` | −60–60, step 0.25 | *Lift above the ground*: the height above the ground at (x, z). |
| `opts.y` | number or `null` | (none) | −80–80, step 0.25, blank = ground + lift | *Height, world units*: an absolute world height (height level × 0.5); it wins over `lift`. No default. |
| `opts.tilt` | number | `0` | 0–90, step 1 (halo, runeCircle) | Degrees from flat; the axis leans toward +Z (≈ 58° shows a halo face-on to the default camera). |
| `opts.spin` | number | halo `0.25`, skyCrystal `0.3`, runeCircle `0.1` | −2–2, step 0.05 | Radians per second (a rune circle's layers turn at × 1 and × −1.4…−1.7). `0`: the prop stands still — any halo kind, a rune circle, a crystal (no bob) — and merges into the level's batches, its aura and glow card with the level's other still glows: no draw call of its own (a lever for far props). |

### cathedral

A white-and-gold cathedral (`buildCathedral`, `Cathedral.js`): the nave along local X — its flanks
toward the camera: aisles with lancets between stepped buttresses, flying buttresses, a clerestory,
pinnacled parapets, gabled wing ends with roses —, the entrance arm toward +Z (the great portal with
gold doors, three archivolts and a starred tympanum, two lanterns on posts, a rose window, twin
towers with needle spires), the choir and its apse toward −Z, and over the crossing a lantern crowned
by eight pinnacles and the **central needle spire, its apex exactly at local (0, `height`, 0)**.
Snap 1.

Its walls keep near human scale whatever the height, and the spires take the rest: a tall
cathedral is **a forest of needles over a low body** (since 2026-10-29: at a height of 56–64 the
body up to the ridge is ≈ 30 % of it; the proportions are in the notes below). A tall lantern has
two stages of lancets over a gold-lined course. Every needle — the secondary spires', the towers',
the central one — carries four gold bands (a short secondary needle three) and a gilded tip (its
top ≈ 12–13 %, 1.2–5 u, gold under the finial) whose collar band is the glowing gold: one point of
light per needle at night. Gold crockets climb the lantern's eight corner shafts, and gold piping
runs up the front's piers, the towers' angle buttresses and the turret shafts that show.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | The portal faces +Z at 0. |
| `opts.width` | number | `22` | 12–36, step 0.5 | Along local X. |
| `opts.depth` | number | `18` | 10–32, step 0.5 | Along local Z. |
| `opts.height` | number | `26` | 12–64, step 0.5 (*Central spire height*) | The apex above the ground (halos and beams sit on it); the nave's eaves at 0.22 × it (at least 9, at most 0.36 × it), the aisles' at 0.58 × the eaves, the lantern's top at about half of it, the front towers' tips ≈ 0.79 × it. |
| `opts.spires` | int | `8` | 0–32 (*Tall spires*) | Secondary spires besides the central one, in up to 16 pairs: a short pair in front alternating with a tall one behind, their tips spread from 0.45 to 0.92 × `height` (always above the ridge), each needle ≈ 15–25 : 1, the four tallest pairs broad shafts over the ridge (an odd count adds one behind the apse); pinnacles are extra. |
| `opts.roof` | select | `slate` | `CATHEDRAL_ROOFS`: `slate` (*Pale slate*), `marble` (*White marble*), `gold` | Gold ridges and cresting on each; `marble` is the all-white look (Aurelis). |
| `opts.seed` | int | `1` | 0–9999 | |

**In the game:** box colliders over the cross plan, circles for the two lanterns and the turrets
standing on the ground; the three portal steps and the porch are walk surfaces 0.15–0.45 u above the
ground that reach ≈ 0.94 u past `depth / 2` at +Z — outside the footprint the editor picks by: keep
the ground flat there. Two light descriptors, the portal lanterns (night only, priority 2); the blue
glass and the glowing gold are emissive. At its defaults ≈ 29.7 k triangles in six materials, all
merged; Aurelis's (22 × 18 × 56, 32 spires, a marble roof) ≈ 48.2 k in five, built in ≈ 30 ms.

### spire

A slender white tower with gold bands (`buildSpire`, `Spires.js`), **its apex exactly at local
(0, `height`, 0)**. Snap 0.5.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | |
| `opts.kind` | select | `spire` | `SPIRE_KINDS`: `spire`, `belltower`, `observatory`, `obelisk` | Below. |
| `opts.height` | number | `16` | 4–60, step 0.5 | |
| `opts.radius` | number | `1.6` | 0.6–4, step 0.1 | The shaft's (the plinth is wider). |
| `opts.seed` | int | `1` | 0–9999 | |

| Kind | Built | Collider |
| --- | --- | --- |
| `spire` | a round tower on a narrow plinth (1.15 × radius) with three rows of gold-framed lancets, a corbelled balcony with a gold rail at 0.36 × the height, a lantern stage, four little pinnacles with gilded needles and, from 0.45 × the height, a long needle (almost straight, like a lance, when long) with four gold bands, a gilded tip and a starred finial: at a radius of 0.6–0.8 and a height of 18–40 the whole spire reads as a needle | a circle, r 1.15 × radius |
| `belltower` | a square tower: angle buttresses, an open belfry of pointed arches with a gold bell, a parapet, corner pinnacles, an octagonal needle with four gold bands and a gilded tip | a box, half-width 0.9 × radius + 0.47 (it turns with the tower) |
| `observatory` | a round tower, a gallery with a gold rail, a drum of round-headed windows, a gold dome with white ribs and a glowing gold oculus over a lit lens (its armillary rings are separate `halo` objects) | a circle, r 1.34 × radius |
| `obelisk` | stepped plinths, a pedestal with gold-framed panels, a tapered shaft with glowing gold rune columns and gold piping up its four arrises, a gold pyramidion | a box, half-width 1.1 × radius + 0.77 |

A needle's gilded tip has a collar band of the glowing gold (its other bands are gold metal): one
point of light per needle at night, as on the cathedral. No light descriptors.

### pavilion

A round marble pavilion (`buildPavilion`, `Civic.js`). Snap 0.5.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | The rotunda's opening and the shrine's front face +Z at 0. |
| `opts.kind` | select | `rotunda` | `PAVILION_KINDS`: `rotunda`, `gazebo`, `shrine` | Below. |
| `opts.radius` | number | `3` | 1.5–8, step 0.25 | |
| `opts.height` | number | `6` | 3–14, step 0.25 | The eaves (the entablature's top); the dome or roof and the finial rise above it (radius 3, height 6: ≈ 9.5 u to the finial). |
| `opts.seed` | int | `1` | 0–9999 | |

| Kind | Built | Colliders |
| --- | --- | --- |
| `rotunda` | a round podium, a ring of fluted columns open toward +Z, a ring entablature, a drum, a gold ribbed dome, a glowing lantern and a needle finial | a circle per column; the floor is a walk surface 0.28 u up: one walks in |
| `gazebo` | an octagonal podium, eight colonnettes under pointed arches with gold archivolts, a ribbed gold spire roof with a glowing orb at its tip | a circle per colonnette; the floor walkable as the rotunda's |
| `shrine` | a closed round cella on a podium, a gold dome and lantern, a front aedicule with a golden-glowing niche holding a praying figure | a circle round the podium and a box for the aedicule |

A walk surface is one height wherever it lies: stand a rotunda or a gazebo on level ground.

### arcade

A colonnade, an arcade or a gate, running `length` along local X (centred), its front toward +Z
(`buildArcade`, `Civic.js`). Snap 0.5.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | |
| `opts.kind` | select | `colonnade` | `ARCADE_KINDS`: `colonnade`, `arcade`, `gate` | Below. |
| `opts.length` | number | `12` | 3–40, step 0.5 | |
| `opts.height` | number | `5` | 2.5–12, step 0.25 | The eaves (the cornice); a gate grows taller when its pointed arch needs it (length ≈ height makes a grand gate). |
| `opts.depth` | number | `1.6` | 0.8–6, step 0.1 | |
| `opts.seed` | int | `1` | 0–9999 | |

| Kind | Built | Colliders |
| --- | --- | --- |
| `colonnade` | a two-step stylobate, fluted columns with gold bases and capitals (one row; two from a depth of 2.8), an entablature with gold medallions, a paved roof terrace with a balustrade | a circle per column; the stylobate is a walk surface 0.3 u up |
| `arcade` | pointed arches on clusters of slender colonnettes, gold archivolts and keystones, a gold string course, pinnacles with balustrades between them | a circle per colonnette of each pier |
| `gate` | one grand pointed archway between two pylons — one walks through it —: a triple archivolt, blind lancet panels with blue glass, spirelets and pinnacles, a crocketed gable with a gold compass-star crest | the two pylons (boxes) |

### villa

A white house of the sky city (`buildVilla`, `Civic.js`); the door faces +Z, the windows glow at
night (emissive). Snap 0.5.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | |
| `opts.kind` | select | `tower` | `VILLA_KINDS`: `tower`, `hall`, `domed` | Below. |
| `opts.width` | number | `5` | 3–14, step 0.5 | |
| `opts.depth` | number | `5` | 3–14, step 0.5 | |
| `opts.height` | number | `8` | 4–18, step 0.5 | The eaves; roofs, domes and finials rise above it. |
| `opts.seed` | int | `1` | 0–9999 | |

| Kind | Built | Colliders |
| --- | --- | --- |
| `tower` | a round ashlar house on a plinth, gold string courses, warm windows by storey, a porch with an arched door, a ring balcony, a tall conical gold roof (every seed's since the sky city's gilding pass, 2026-11-04; slate or gold by the seed before it — the draw that chose is kept, its result unused) | a circle round the body and a box for the porch |
| `hall` | pilasters with gold capitals, tall blue stained-glass windows, a portico (two columns, a pediment) from a width of 6, a roof terrace with a balustrade, a domed cupola on big halls | a box round the footprint, the portico's two columns |
| `domed` | a body with warm windows and an arched door, four corner turrets under gold cones (slate or gold by the seed before the gilding pass), a central drum under a ribbed gold dome with a lantern | a box round the footprint and its turrets |

### halo

A thin golden ring floating in the air (`buildHalo`, `Magic.js`), a line of white-gold light (one
clone of the glowing gold per texture library, `luminati:sky-halo`: emissive (1, 0.86, 0.58) × 2.2
by day, × 1.4 at night — white-hot at its core by day, a warm glow round it). Its anchor is its
centre.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `opts.kind` | select | `ring` | `HALO_KINDS`: `ring`, `gyre`, `crown` | `ring`: a band between a hairline and (from radius 1.5) a finer outer line, with a turning dial of notches, gems and diamonds; `gyre`: an armillary — an equator, a meridian and a precessing inner ring round a crystal core; `crown`: slender gothic lancets with a crystal gem each. |
| `opts.radius` | number | `2.5` | 0.5–24, step 0.25 | Round a spire: its radius + ≈ 0.8. |
| `opts.lift`, `opts.y`, `opts.tilt`, `opts.spin` | number | `6`, (none), `0`, `0.25` | the shared fields above | |
| `opts.seed` | int | `1` | 0–9999 | |

A soft additive aura band glows under the ring (merged with the level's other still glows). Draw
calls of its own: a turning ring 1 (its dial), a gyre 3 (its three rings), a crown 2; with `spin` 0
none — every kind stands still and merges.

### skyCrystal

A glowing crystal floating in the air (`buildSkyCrystal`, `Magic.js`).

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `opts.kind` | select | `obelisk` | `CRYSTAL_KINDS`: `obelisk`, `pendant`, `cluster` | `obelisk`: a faceted hexagonal bipyramid with gold bands and tips, a floating finial and an orbit ring, bobbing and turning; `pendant`: point down in a gold setting on a chain — hang it under an island; it turns but never bobs; `cluster`: three to seven shards fanning out of a gold cup. |
| `opts.height` | number | `4` | 0.5–30, step 0.25 (*Size (height)*) | |
| `opts.lift`, `opts.y`, `opts.spin` | number | `2.5`, (none), `0.3` | the shared fields above | |
| `opts.seed` | int | `1` | 0–9999 | |

The anchor is an obelisk's and a cluster's lowest tip, and a pendant's top: the point it hangs from
(`opts.y`; its chain rises 0.4 × height above it into the rock — with `lift` alone its tip floats
`lift` above the ground). Each facet wears `sky_crystal_facet` once (u across the facet, v along the
whole crystal: one long pale blue-white face with a white core line and bevels, whatever the size);
its settings are the magic's gold (`magicGold`). An obelisk taller than 6 carries one light
descriptor ([§4](#4-point-lights-budget-and-priority)). Draw calls of its own: a turning obelisk or
cluster 3 (the body's two materials and its glow card, which bobs with it), a pendant 2 (its card
stays still and merges); with `spin` 0 it stands still — no bob — and merges with the level, glow
card and all: none.

### runeCircle

A glowing golden magic circle whose layers counter-rotate (`buildRuneCircle`, `Magic.js`), read from
above and below. Its anchor is the circle's plane.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `opts.kind` | select | `sigil` | `RUNE_KINDS`: `sigil`, `ring`, `star` | `sigil`: the `sky_rune` circle on counter-rotating annuli (from radius 4.5 a ring of rune medallions round a central one, so the runes keep their pixel size); `ring`: rings of glyph strokes between double rims and a counter-turning dial; `star`: an eight-pointed star round a turning rune medallion. |
| `opts.radius` | number | `4` | 0.5–40, step 0.25 | |
| `opts.lift`, `opts.y`, `opts.tilt`, `opts.spin` | number | `0.06`, (none), `0`, `0.1` | the shared fields above | |
| `opts.seed` | int | `1` | 0–9999 | |

Within 0.5 u of the ground under it — however it is placed, by `lift` or by `opts.y` — it is inlaid
in the floor: a thinner relief, a gentler aura by day, its still frame the architecture's gold
(which merges with the batches the level has anyway) and its turning strokes the magic's;
otherwise it hovers, the magic's gold all through (under an island, a large circle at `opts.y` a
few units under the rim rings the underside's cone: Aurelis's Keelsigil, r 26 and 17 at y −2 and
−8). Either way its gold is tinted toward the magic's yellow (`CIRCLE_GOLD`), so it reads as gold,
not orange, on sunlit marble. Draw calls of its own: 2 while its layers turn, none with `spin` 0
(its aura merges with the level's other still glows).

### lightBeam

A vertical beam of light rising `height` from its base (`buildLightBeam`, `Magic.js`).

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `opts.radius` | number | `1.2` | 0.2–8, step 0.1 | |
| `opts.height` | number | `90` | 5–200, step 1 | |
| `opts.lift`, `opts.y` | number | `0`, (none) | the shared fields above | The base: from a spire's or the cathedral's apex, `opts.y` = its ground + `height`. |
| `opts.color` | select | `gold` | `BEAM_COLORS`: `gold`, `white`, `blue` (*Colour*) | `white`: a white-blue core far over the bloom threshold, linear (2.2, 2.3, 2.6), in a blue glow — a column of light (Aurelis's Lumen, radius 2, from the cathedral's apex, and a lower one from the cloud sea up to the Keelstone under the island). |
| `opts.seed` | int | `1` | 0–9999 | |

**In the game:** a crisp opaque core that writes depth (it stays sharp in front of a blurred
background) and an additive glow — streaks rising on the pixel grid, a long fade at the top, a flare
at the base, × 1.35 at night, fogged: two draw calls, no light, no collider, nothing animated on the
CPU. From the default pitch (32°) a beam from a tall apex is mostly above the frame; low vistas show
it.

### skyStatue

A marble statue of a robed figure in a pleated robe with a gold hem and sash, on a plinth with a gold
band and plaque (`buildSkyStatue`, `Decor.js`). Snap 0.25.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | Faces +Z at 0. |
| `opts.kind` | select | `orb` | `STATUE_KINDS`: `orb`, `staff`, `prayer` | Holding up a glowing orb in a gold cup (a tilted glowing ring round it, a soft glow card: one unmerged draw call); holding a gold staff crowned by a small orb; praying, its hood bowed. |
| `opts.height` | number | `3.2` | 1.5–12, step 0.1 | The plinth included. |
| `opts.seed` | int | `1` | 0–9999 | |

**In the game:** one circle collider, r 0.66 × height / 3.2.

### skyBanner

A banner with a gold compass star (`buildSkyBanner`, `Decor.js`); modelled folds, no sway (it
merges). Snap 0.25.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | |
| `opts.kind` | select | `pole` | `BANNER_KINDS`: `pole`, `wall`, `pair` | On a pole; flat on a rod against a wall, its back to local −Z (place it on the wall face); a pair of poles with a gold crossbar and two cloths. |
| `opts.height` | number | `5` | 1.5–14, step 0.25 | |
| `opts.color` | select | `blue` | `BANNER_COLORS`: `blue`, `white`, `gold` (*Cloth*) | `blue`: the `sky_cloth` texture (a gold border, the star, a fringe); `white`, `gold`: polished silk with a built border and an eight-point star. |
| `opts.seed` | int | `1` | 0–9999 | |

**In the game:** a circle collider r 0.22 per pole; a wall banner has none.

### planter

A marble planter of flowers or a fountain (`buildPlanter`, `Decor.js`). Snap 0.25.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `rotation` | angle | `0` | step 15° | |
| `opts.kind` | select | `box` | `PLANTER_KINDS`: `box`, `round`, `urn`, `fountain` | A square box (a trough 1.4 deep when wider than 2.4), a round drum, a classical urn with a gold lip and scroll handles, a fountain (a basin, a fluted stem, an upper bowl from a width of 1.6, a gilded spout and six to eight glowing crystal jets). |
| `opts.width` | number | `2` | 0.8–6, step 0.1 | |
| `opts.flowers` | select | `red` | `FLOWER_COLORS`: `red`, `white`, `blue`, `gold`, `green` | The blooms' tint (`red` a coral, `green` a pale yellow-olive greenery since 2026-10-29); the leaves keep their olive. |
| `opts.seed` | int | `1` | 0–9999 | |

**In the game:** one collider: the box's footprint + 0.06; a circle of r width / 2 + 0.08 (round),
0.4 × width (urn), width / 2 + 0.12 (fountain). A box or a round planter leaves its centre free for a
cypress: a `tree` of kind `skycypress` at the planter's point.

### floatingIsle

A small island floating in the void on a rocky inverted cone (`buildFloatingIsle`,
`FloatingIsles.js`) — decor: no collider, never walkable, no light. Its lawn's top is at `opts.y`, else
at the ground + `lift`.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| `opts.kind` | select | `grass` | `ISLE_KINDS`: `grass`, `garden`, `shrine`, `ruin`, `crystal` | A lawn with a tree or a cypress, bushes and stones; cypresses, flower clumps and a marble urn; a white rotunda with a hanging gilt orb; broken columns, a fallen drum and slabs; a great glowing crystal cluster. |
| `opts.radius` | number | `4` | 1–24, step 0.25 | |
| `opts.depth` | number | `7` | 1–40, step 0.5 (*Rock depth*) | |
| `opts.lift`, `opts.y` | number | `-6`, (none) | the shared fields above | |
| `opts.bob` | number | `0.3` | 0–2, step 0.05 (*Bob (units)*) | The bobbing's amplitude; `0`: still, merged into the level's batches. |
| `opts.fall` | bool | `false` | (*Waterfall*) | A thin fall into the void trickles off it (and bobs with it). |
| `opts.seed` | int | `1` | 0–9999 | |

**In the game:** three meshes — the rock (the map's undersides in little: a faceted inverted cone of
rose-beige shard rock — planar facets, spikes, stalactites — under vertical rim walls, a moss band
just under the lawn), the grass and one accent (marble or crystal); with `bob` above 0 they are one
moving group without a shadow (one mesh more with a fall).

### vista

A **camera vista** (placement rect, kind marker, category **Markers**; `owner: 'skycity'` only for
coverage — any level may use it; [SKY_CITY.md](../contracts/SKY_CITY.md) §4.7, §6.8): while the
player is inside the rectangle the play camera takes this framing, fading out across `blend` outside
it. It builds nothing and loads no kit; the game reads it (`createCameraVistas`,
[`src/game/CameraVistas.js`](../../src/game/CameraVistas.js)). Its fields are top-level, not `opts`.

| Field | Type | Default | Editor range / options | Notes |
| --- | --- | --- | --- | --- |
| (rect) | `minX`, `maxX`, `minZ`, `maxZ` | 4 × 4 round the click | drag | World units. |
| `name` | text | `""` | (*Name (editor label)*) | The editor's label; never shown in the game, not translated. |
| `pitch` | number | `32` | 8–80, step 1 (degrees) | The camera pitch inside. |
| `distance` | number or `null` | `null` | 8–90, step 0.5, blank = the level's | The framing distance; the player's zoom still scales it. |
| `lift` | number | `0` | −5–30, step 0.25 | Raises the point the camera looks at above the player: more of what stands up shows. |
| `fov` | number or `null` | `null` | 16–70, step 1, blank = 28° | The field of view. |
| `yaw` | number | `0` | −60–60, step 1 (degrees) | Added to the camera's yaw inside (Q / E still turn). The move basis turns with it (screen-up stays screen-up), so a held key walks along the turned basis: keep it within ±6° where the rectangle or its `blend` band holds a bridge or a bridge's mouth (at 14–40° either way walkers stalled at Aurelis's 3-u viaduct mouths). |
| `blend` | number | `4` | 0–30, step 0.5 | The band outside the rectangle across which it fades out (0: a hard edge). |
| `dof` | number | `1` | 0–1.5, step 0.05 | Scales the depth-of-field blur inside (0.5: crisper far views). |
| `minY` | number or `null` | `null` | −40–60, step 0.1, blank = any | Only while the player stands above this world height. |

**In the game** (every play frame; not in photo mode, not while a story framing owns the camera): a
vista weighs 1 inside its rectangle and falls off by a smoothstep over the distance to it across
`blend` (round corners) — 0 at or below `minY` and, on a level with a story, while its `when` /
`unless` say it is not there. Weights summing above 1 are normalised; the level's own framing
(`environment.camera`, `highGround`) fills the rest, so two vistas whose facing edges are `b` apart,
each with `blend` `b`, cross-fade with no return to the level's framing between them. Each weight eases
in two stages of 0.55 s (≈ 63 % at 1.2 s); a teleport snaps it, and so does the glide out of a
title camera's own look (`snap()`: the weights at once, the rig's pitch left to ease). The blend
sets the pitch, the distance (the rig's `distanceScale`), the look-at `lift`, the yaw offset, the
fov, the fog start (the distance − 7), the depth-of-field blur and its sharp band (which follows the
player down the screen when the look-at point is lifted); once no vista has weight the level's own
values come back exactly. The game clamps the values to the ranges above (`minY`: any number) and
reads at most 128 vistas a level (`MAX_VISTAS`; a marker past them, or without four finite
rectangle numbers, is skipped with a warning). On a sky level the vistas' weight also sets the day
exposure and sky fill (under a high sun × 0.97 and a fill × 0.9 in an opened view, × 0.81 for the plain camera:
[AUTOMATION_API.md §3.10](AUTOMATION_API.md#310-camera-vistas-and-sky-levels)), and a vista
pitched 25° or less steers the clouds: the cumulus beyond the map keeps clear of a cathedral as it
sees it ([LEVEL_FORMAT.md §9.5](LEVEL_FORMAT.md#95-environmentsky-the-sky-city)). Aurelis has
eighteen, most of them opened views at the islands' height (the Grand Viaduct's: pitch 8, distance
40, lift 15, fov 58, yaw 0, `dof` 0.1; the cathedral's front, the Court, the Arrival Terrace, the
spans and the viaducts' landings at pitch 8–10, fov 50–56), three lookouts looking back across the
void at the city (yaw −26, +29, −30) and two over the drop at pitch 58; its framings are tabled in
[aurelis.md](../design/levels/aurelis.md#camera-vistas). The editor draws vistas in the 2D map
only; scripts read `__game.game.vistas`
([AUTOMATION_API.md §3.10](AUTOMATION_API.md#310-camera-vistas-and-sky-levels)).

---

## 13. Text fields and dialogue syntax

### 13.1 In the file

- `text` (house, well, signpost): `string[]`, one dialog page per entry. Blank entries are
  skipped (they keep their index: [§13.3](#133-translations)); a single string is accepted as one
  page.
- `dialogue` (npc): an array of pages; a page is either a **string** or a **choice page**
  `{ "text": "Question?", "choices": ["First answer", "Second answer"] }`.
- Markup in any page: `{word}` is drawn in gold; `\n` (a newline character in the JSON string)
  forces a line break.
- In the game a choice page needs **at least one** non-blank choice (blank or whitespace-only
  choices are dropped; a page left with none is shown as plain text). A single choice — the
  editor's one-choice form `[Okay |]` — is shown as a one-item choice list. Blank string pages
  are dropped. An NPC left with no page at all (and no action question) says `…`.
- The **first choice is the non-committal answer** on pages with two or more choices: built-in
  actions run on any choice but the first, so the answer an early F / Enter takes never buys,
  rests or changes the music by accident (mashing cannot answer at all: Space never picks an
  answer, and F / Enter pick only once the answers have armed after a quiet moment). A one-choice
  closing page runs the action with its only answer, picked with F / Enter once the answers are
  armed (never by Space) or with a click.
- `textKeys` (optional, every type with translatable text): the text keys of the object's
  translatable fields, side by side with them ([§13.3](#133-translations)): one key for `title`,
  `sub`, `banner` and `label`; for `text` and `locked` a list parallel to the raw list
  (`null` for a blank entry); for `dialogue` per raw page a key, or `{ "key", "choices" }` for a
  choice page (`"key": null` when its question is blank):

  ```json
  "text": ["{Tobin's Farm}. Mind the chickens.", "Someone has added, …"],
  "textKeys": {"text": ["FD16B8743DD5A4C70BD9A04DC5BB7FCC", "638FE502B9DB304DBD5816D5B68E29CD"]}
  ```
- Script fields (an npc's `talk`, an event's `run`): each line that holds text ends with its key
  as a tag, `- Good morning! #line:9F2A…` ([STORY_SCRIPT.md §4](STORY_SCRIPT.md#4-scripts)). The
  editor shows and compares scripts without their tags.
- Keys and tags are made by the editor, a generator or `npm run i18n:keys`, never by hand.

### 13.2 In the editor (inspector text)

`dialogueToText(dialogue)` / `parseDialogueText(text)`:

- pages are separated by a blank line;
- a page that **ends** with a bracket group containing `|` is a choice page:
  `Will you rest? [Not yet | Rest until morning]`; a one-choice page is written `[Okay |]`
  (`dialogueToText` leaves blank choices out, so data that reduces to one choice is written so);
- `\[`, `\]`, `\|` and `\\` are literal characters, so any page survives text → parse → text;
- a bracket group without `|` is plain text.

`mergeDialogueText(pages, text)` and `mergeLinesText(lines, text)` apply an edit so that pages the
edit did not touch are kept exactly (extra keys, blank lines, padding).

Example (inspector text ↔ JSON):

```text
Morning! The {pond} is full of frogs this year.

Fancy a pear? [No thanks | Yes, please]
```

```json
"dialogue": ["Morning! The {pond} is full of frogs this year.", {"text": "Fancy a pear?", "choices": ["No thanks", "Yes, please"]}]
```

### 13.3 Translations

The game shows a level's text in the page's language at display, from the content tables
([I18N.md §4](I18N.md#4-content-text)); the level file stays English. Every catalog field flagged
`i18n: true` is one of two kinds:

- **Names** (a villager's `name`, a sign's `speaker`, a region's, enemy's or waystone's `name`,
  a villager's `item`) are **terms**, translated by the name itself: the same name reads the same
  wherever it appears. A blank villager or waystone name, or a sign without a `speaker`, shows the
  UI's default (`game.default.*`); a blank enemy name shows its kind's label.
- **Text** (`text`, `dialogue` and its choices, a villager's `title`, a region's `sub` and
  `banner`, an exit's or event's own `label`, an exit's `locked`, the `talk` and `run` scripts)
  is made of **units**, each keyed by the GUID the object holds for it
  ([I18N.md §4.2](I18N.md#42-keys-and-lookup)): the `textKeys` entry of its field and raw index
  ([§13.1](#131-in-the-file)), or a script line's `#line:` tag
  ([STORY_SCRIPT.md §4](STORY_SCRIPT.md#4-scripts)). A key is made when its text is made — by the
  editor, a generator or `npm run i18n:keys` — and kept through every edit.

What an edit does to the translations:
- **Editing a line's English** keeps its key: the line shows English until a translator reviews it
  (`npm run i18n:check` reports it as changed).
- **Inserting, removing or reordering** pages, choices or script lines keeps every other text's key
  and translation. An inserted text gets a new key and stays English until it is translated; a
  removed text takes its key with it (its unit becomes an orphan, which `--prune` drops). Nothing
  moves, so there is no `--sync` step.
- **Renaming an object's `id`** keeps its keys and translations.
- **Copying an object** (paste, duplicate) gives the copy fresh keys (new units: English until
  translated); a cut and paste keeps its own. A level saved under another name keeps its keys, and a text whose English is then changed
  gets a new key while the original keeps the shared one (copy on write,
  [I18N.md §4.10](I18N.md#410-keys-through-edits-the-editor-the-generators-the-tools)).
- **Renaming a villager or a place** is a new term, untranslated until a translator adds it.
- A level played from browser storage (`local:`) carries its keys but has no table of its own, so
  its text stays English — except the editor's play-test, which passes the table of the project
  file the level came from (`&i18n=levels/<name>`).

## 14. NPC actions, behaviours and scripts

### 14.1 Built-in actions (`action`)

`conversationFor(obj)` in [`src/game/dialogue.js`](../../src/game/dialogue.js) uses the NPC's
`script` when it names a known one; otherwise `levelConversation(obj)`: the `dialogue` pages,
then the action. If the dialogue **ends with its own choice page**, that choice decides the action
(any answer but the first runs it; with a one-choice closing page, its only answer). Otherwise
the action appends its own closing question:

| Action | Closing question (when the dialogue has none) | What "yes" does |
| --- | --- | --- |
| `none` | — | — |
| `rest` | "Will you rest until morning?" [Not yet · Rest until morning] | Fade out, set the time to 08:00, chime, fade in, toast "You feel well rested." |
| `shop` | "Would you like the *item*?" [Just looking · Yes, please] | `inventory[item.toLowerCase()] += 1`, chime, toast "Obtained: *item*" (with "×n" from the second one). |
| `music` | only while music plays: "Another song, or a little quiet?" [Keep playing · Some quiet] | Music off: the NPC simply starts it (toast "♪ Music"). Music on: the second answer stops it ("The music fades…"). With the dialogue's own final choice, any answer but the first — or the only answer of a one-choice page — **plays** the music (never stops it). |

The inventory is visible in `window.__game.state().inventory` (it starts as `{ "apples": 0 }`;
Emberfall's merchant script adds to `apples`, a `shop` NPC adds to the lower-cased item name).

### 14.2 Behaviours

| Behaviour | What the NPC does ([`Npc.js`](../../src/game/Npc.js)) |
| --- | --- |
| `wander` | Idles 2.5–6.5 s, then walks (≤ 6 s) to a random walkable point within `wander` of home; glances at the player within 2.4 units. `wander ≤ 0.2` never walks. |
| `post` | Stands at home (walks back if pushed more than 0.15), faces the player within 2.2 units, otherwise looks around every 2.5–5 s (down, left, right or its home facing). |
| `perform` | Like `post`, but looks mostly down toward the audience (the Emberfall bard). |
| `chase` | Picks a chicken inside its `area` (± 2 units) and runs after it at 2.6 u/s, clamped to the area; chickens scatter from it. Default area: a square of `max(0.5, wander)` round home. |
| `panic` | *(Set piece.)* Runs (2.6–4.2 u/s) to random points within `wander` of home; at each it cowers a moment or looks round and runs on. Four times a second it looks for a living foe within 5.5 u and for an enemy telegraph circle it stands in or next to (a sky dragon's fireball, a slam) and flees away from it. Cries out (barks). |
| `cower` | *(Set piece.)* Crouched at home (back home first if pushed), now and then looking up; whimpers. |
| `dance` | *(Set piece.)* The four-frame dance at home, turning, now and then a few steps across the floor or a cheer; shouts. |
| `cheer` | *(Set piece.)* Bursts of cheering (a jump with both arms up) with breaths between; shouts. |
| `still` | *(The Bells of Evermere, owned.)* Stands at home as a statue does: never walks, glances or looks round, keeps its facing — the facing a script gives it (`face`) included — and does not turn to the player when talked to. Directed by a script it walks and turns as any villager. Evermere's statue knights, Tin at the forge door, the empty armour at the grave and in the Bell Court. Starfall Vale's coverage skips it (`OWNED.evermere.behaviours`). |

The four set-piece behaviours (`SETPIECE_BEHAVIOURS`, built for *Vanquish the Evil Dragon*) play
on the festival sheet. **The calm after the victory:** on a combat level whose every foe has fallen
or is out of play, a `panic` or `cower` villager turns to the player and cheers in relief, then
idles and takes short walks within 2.5 u of home, with relief barks for 45 s; foes back in play
(a waystone rest, a group the story brings) send it back to its panic or its corner. A level
without combat never calms them. **Barks** — the `siege` string table's lines (en / ja / zh) in a
bubble over the villager, on a level with a story only — come every few seconds per villager, at most
one in the village every 1.8 s, only within 15 u of the player, never a line among the last few, and
none while a dialog window, a story title card or the end card is up (a cutscene's line, a talk,
the credits): between a cutscene's lines the village goes on crying out and cheering, and a card
coming up pops a villager's own bubble still over its head (`Npc.hush`; the story's `bark` lines
are not touched). When, who and which line are drawn from each villager's own
seeded bark RNG, so a fixed-step run barks alike every time. `npc.panicking` (a `panic` villager not
talking, not directed by a script, not calmed) is what the crowd ambience counts. The numbers and
the tests: [SIEGE_AND_FESTIVAL.md §6](../design/SIEGE_AND_FESTIVAL.md#6-villagers).

### 14.3 Hand-written scripts (`script`)

Scripts are Emberfall's conversations in `CONVERSATIONS` ([`dialogue.js`](../../src/game/dialogue.js)),
available to any level. An unknown script id (an `Object.prototype` name such as `"__proto__"`
too) logs a warning and falls back to the dialogue.

| Script | Conversation |
| --- | --- |
| `elder` | A welcome speech on the first visit; afterwards it alternates between a tip (the well, the stair up to Windmill Hill) and a short "Still here?" line. |
| `innkeeper` | Welcome, then "Will you rest until morning?" — resting runs the same rest sequence as the `rest` action. |
| `merchant` | Offers an apple on the house — taking it adds to `inventory.apples`. |
| `guard` | Bridge guard: a longer first-visit speech, then a short line. |
| `farmer` | Fixed lines about the turnips and the chickens. |
| `child` | Alternates between sneaking up on the chicken Duchess and asking you to stand still like a fence. |
| `bard` | Introduces the song and starts the music if it is silent. Later visits: while the music plays, a choice [Keep playing · Rest a while] — the second stops it; while it is off, the bard starts it again. |
| `scholar` | Explains the controls in character (T, R, P, Q/E, Z/X or wheel, ~, H). |
| `drillmaster` | The combat tutor (combat levels): explains the controls for the keyboard and mouse, asks for a 3-hit combo on a dummy and a dodge, rewards 2 draughts once, and has post-victory pages after the boss falls. On a peaceful level it falls back to the NPC's `dialogue` (COMBAT.md §6.12). |
| `shopkeeper` | The combat shop (combat levels; added 2026-09-28): the NPC's `dialogue` pages (all on the first visit, then the last page, with *Tell me again* in the menu for the others), then a menu — *Nothing more* first, then the Healing Draught (25 gold) and the one-time wares not yet bought (Whetstone ATK +2 for 120, Ironbark Tonic max HP +15 for 90, Warding Charm DEF +3 for 150; `SHOP_WARES` in `src/game/combat/rules.js`), marked *(not enough)* when the gold does not reach — repeated after each purchase. Refused while enemies are engaged. On a peaceful level it plays the NPC's own `dialogue` and `action` (COMBAT.md §6.12). |

A conversation is `async (ctx) => void` with `ctx = { say(lines, opts?) → Promise<choiceIndex|undefined>, toast(text), sfx(name), visits, game, npc }`.

## 15. Extending the catalog

Changes must be **additive** (never rename a type or field or change its meaning; old files must
keep loading and looking the same). To add an object type:

1. Add the entry to `OBJECT_TYPES` in
   [`ObjectCatalog.js`](../../src/engine/level/ObjectCatalog.js) (label, category, placement,
   kind, glyph, colour, radius, defaults, inspector fields).
2. For a prop: a `PropFactory` method ([`Props.js`](../../src/engine/world/Props.js), builders in
   [`props/`](../../src/engine/world/props/)) and a case in `LevelObjectBuilder.build`; add a
   `LIGHT_PRIORITY` entry if it casts light. For an actor or marker: handle it in
   [`World.js`](../../src/game/World.js) / [`Game.js`](../../src/game/Game.js).
3. Optional: draw it on the 2D maps ([`LevelMap.js`](../../src/engine/level/LevelMap.js)), give it
   an editor preview for non-prop kinds ([`src/editor/viewport3d/`](../../src/editor/viewport3d/)),
   extend `objectBounds` for picking.
4. New NPC scripts: add a function to `CONVERSATIONS` and its id to `NPC_SCRIPTS`.
5. Types: nothing to add for the type itself — the level types derive each type's fields from its
   `OBJECT_TYPES` entry (checked against `ObjectTypeDef` with `@satisfies`). Optional fields without
   a default (read by the builder or the game, never written) go into `ObjectExtras` in
   [`level/types.d.ts`](../../src/engine/level/types.d.ts). `npm run typecheck` then fails on a prop
   type without a `LevelObjectBuilder.build` case or `PropFactory` method, and on a default `opts`
   key the method does not declare.
6. Document it here and in [contracts/LEVEL_EDITOR.md](../contracts/LEVEL_EDITOR.md); verify with
   `sandbox/game_levels.html?case=everything` (one of every object type) and the editor.
7. Coverage: a non-combat type must be placed in Starfall Vale
   ([`tools/make-starfall-vale.mjs`](../../tools/make-starfall-vale.mjs), whose `coverage()` fails
   until it is); a type with `combat: true`, a new `ENEMY_KINDS` kind or a new `CHEST_UPGRADES`
   value must be placed in Cinderwatch Pass
   ([`tools/make-cinderwatch-pass.mjs`](../../tools/make-cinderwatch-pass.mjs)); a type with
   `campaign: true` or `story: true` in the demo campaign; a piece of furniture
   (`interior: true`, with its `interiorFootprint` case) in the interiors demo; a type with
   `setpiece: true`, a set-piece enemy kind (`ENEMY_INFO[k].setpiece`) or a set-piece villager
   behaviour (`SETPIECE_BEHAVIOURS`) in *Vanquish the Evil Dragon*
   ([`tools/make-vanquish-the-evil-dragon.mjs`](../../tools/make-vanquish-the-evil-dragon.mjs), whose
   coverage fails until the campaign uses it; Starfall Vale's and Cinderwatch Pass's skip them).
   A name a campaign **owns** — listed under its owner in
   [`src/engine/level/Owners.js`](../../src/engine/level/Owners.js) (`OWNED`: types, enemy kinds,
   story effects, weathers, stones, tree kinds, villager behaviours) and, for a type or a kind, its
   `owner` flag — is covered by that campaign's generator only: every other generator's `coverage()`
   skips it (`ownedElsewhere`), so their outputs never change. *The Bells of Evermere*'s
   ([`tools/make-bells-of-evermere.mjs`](../../tools/make-bells-of-evermere.mjs)) requires every
   name `OWNED.evermere` lists. A prop type of an owner is built from a lazy kit (the season kit):
   its `PropFactory` method hands it to the kit (`needSeasonKit`), and `levelNeedsSeasonKit` must
   find it in a level. The sky city's generator
   ([`tools/make-aurelis.mjs`](../../tools/make-aurelis.mjs)) requires every type `OWNED.skycity`
   lists, every kind and colour of their lists, the viaduct, the balustrade, a fall into the void,
   an `opts.y` and a vista with its framing set; its props go to the sky kit (`needSkyKit`), and
   `levelNeedsSkyKit` reads the owned types from `Owners.js` itself (a new reason — a field, a
   style — goes into its checks).

Step-by-step recipes: [../ai/TASK_PLAYBOOKS.md](../ai/TASK_PLAYBOOKS.md).
