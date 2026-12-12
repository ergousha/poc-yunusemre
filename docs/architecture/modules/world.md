# World module: TileMap, Water, PropFactory, batching helpers

> **Purpose.** This is the reference for everything that makes up the diorama's ground and furniture. It covers the blocky multi-level terrain (`TileMap`) with its gameplay queries and incremental rebuilds, the pixel-art water and waterfalls (`Water`, `WaterShore`, `shoreWorker`, `createWaterfall`), the procedural props (`PropFactory` and the `props/*` builders, including `MeshBuilder` and `mergeStatic`; the set pieces — crags, fires, debris, garlands, ruined and burning houses — and their instanced fire, `FlameBatch`; *The Bells of Evermere*'s belfries, ships, monuments, smithy furniture, season trees and ice stone, in the season kit, and the thaw field they read; the sky city's island undersides, cloud sea and sky surroundings, white-and-gold architecture, magic, viaducts, balustrades and falls into the void, in the sky kit), and the big-level batching helpers (`SpatialSplit`, `ShadowCasters`).
>
> **Audience:** Engine developers and AI agents who add tile features, props or water behaviour, or who tune draw calls. Also integrators who wire prop results into a scene.
>
> **Source of truth:** [`TileMap.js`](../../../src/engine/world/TileMap.js), [`Water.js`](../../../src/engine/world/Water.js), [`WaterShore.js`](../../../src/engine/world/WaterShore.js), [`shoreWorker.js`](../../../src/engine/world/shoreWorker.js), [`Props.js`](../../../src/engine/world/Props.js), [`props/*.js`](../../../src/engine/world/props/), [`SkyKit.js`](../../../src/engine/world/SkyKit.js), [`SkyKitParts.js`](../../../src/engine/world/SkyKitParts.js), [`sky/*.js`](../../../src/engine/world/sky/), [`SpatialSplit.js`](../../../src/engine/world/SpatialSplit.js) and [`ShadowCasters.js`](../../../src/engine/world/ShadowCasters.js). Game wiring: [`src/game/World.js`](../../../src/game/World.js). If this page and the code disagree, the code is right.
>
> **Related:** [Module index](README.md) · [pixel (TextureLibrary)](pixel.md) · [lighting](lighting.md) · [level (format → TileMap input, `ObjectBuilder`)](level.md) · [fx (Particles for emitter descriptors)](fx.md) · [Level format spec](../../specs/LEVEL_FORMAT.md) · [Object catalog](../../specs/OBJECT_CATALOG.md) · [Performance](../PERFORMANCE.md) · [Game architecture](../GAME.md) · [Editor architecture](../EDITOR.md) · binding contracts: [ARCHITECTURE.md §4.7](../../../ARCHITECTURE.md), [LEVEL_EDITOR.md §3, §5, §9](../../contracts/LEVEL_EDITOR.md)

![The props sandbox lot (sandbox/props.html) at golden hour: houses, trees, a market stall, well, lampposts, campfire, fences, a bridge over a river and a windmill](../../assets/screenshots/module-props-gallery.jpg)

---

## 1. Responsibilities

| File | Main exports | Owns |
| --- | --- | --- |
| `TileMap.js` | `TileMap`, `ORGANIC_TOPS`, `GRASS_TOPS`, `FRINGE_RECEIVERS`, `FRINGE_PRIORITY`, `registerTops`, `paintDecalMask` | Terrain geometry (tops, 4-step stairs, cliff faces, baked AO and tint, grass fringes, brims and skirts, merged per material and chunk). Also height, walkability and water queries, circle movement with sliding, colliders with a spatial grid, walk surfaces (bridge decks) and incremental rebuilds for the editor. |
| `Water.js` | `Water`, `createWaterfall`, `waterfallDir` | One lit, fogged water mesh over every water tile, with a baked shore/depth/flow texture. Waterfalls with a foam pool and a mist emitter spec; the one facing → direction table every waterfall reader shares. |
| `WaterShore.js` | `bakeShore` | The shore bake as a pure function of typed arrays (no three.js), so it runs on the main thread or in a worker. |
| `shoreWorker.js` | (worker) | Runs `bakeShore` off the main thread for `Water.refreshAsync()` and `Water.rebakeShoreAsync()`. (The editor has its own copy, [`src/editor/viewport3d/shoreWorker.js`](../../../src/editor/viewport3d/shoreWorker.js), for windowed re-bakes.) |
| `Props.js` | `PropFactory` | Procedural diorama props, each returning a `PropResult`. `mergeStatic` batches static meshes. |
| `props/MeshBuilder.js` | `MeshBuilder`, `trs` | Low-poly geometry builder with world-space UVs at 16 px/unit, merged per material. |
| `props/Wind.js` | `applyWind`, `createWindDepthMaterial` | Wind sway and camera/sun-facing foliage cards (shader patches). |
| `props/Flame.js` | `createFlame`, `createFlameMaterial`, `createGlowMaterial`; `fireColors`, `NOISE`, `FLAME_BODY`, `GLOW_BODY` | Pixel flame billboards and additive glow cards. Since 2026-10-15 the shaders' fragment bodies and the HDR fire ramp are exported (split out without changing a byte), so `FlameBatch` draws the same flames. |
| `props/FlameBatch.js` | `FlameSet`, `flameMaterials`, `mergeFlames` | Instanced pixel fire of the set pieces: flames, glow cards and sparks of every `fire` and burning house in at most three draw calls per level (§4.5). |
| `props/PropTextures.js` | `PropTextureSet` | Prop textures not in the library: `birch`, `produce`, `sail`, `leaf_litter`, `ash`, `boulder`, `boulder_moss`; the arid trees' `juniper_bark`, `juniper`, `juniper_charred`, `deadwood`, `bark_charred`, `palm_trunk`, `palm_fronds`, `cypress`, `cypress_leaves` ([ARID_LOOK.md §4](../../design/ARID_LOOK.md#4-trees)). |
| `props/House.js`, `Trees.js`, `LightProps.js`, `Structures.js`, `SmallProps.js`, `Details.js` | `build*` functions | One builder per prop family (called by `PropFactory`). `SmallProps.js` also exports `STONE_TEXTURES` (the arid stones of `rock` and `crag`). |
| `props/SetPieces.js` | `buildFire`, `buildDebris`, `buildGarland`; `DECAL_CELLS`, `siegeDecalMaterial`, `decalQuad`, `scorchDecal`, `lanternPaperMaterial`, `fireWindowMaterial`, `FIRE_WINDOW_GLOW`, `embersMaterial` | The set pieces of *Vanquish the Evil Dragon*'s burning village and festival (`fire`, `debris`, `garland`) and the siege's shared art that `House.js` uses for ruined and burning houses: the decal atlas (soot, scorch marks, cracks), the fire-lit windows, the embers, the paper lanterns ([SIEGE_AND_FESTIVAL.md §5](../../design/SIEGE_AND_FESTIVAL.md#5-set-pieces)). |
| `props/Crags.js` | `buildCrag`; `iceStone`, `buildSeasonRock` | The `crag` set piece: spires, mesas, arches, pillars, boulder piles and hoodoos built as stacks of strata ([ARID_LOOK.md §6](../../design/ARID_LOOK.md#6-rocks-and-crags)). Since 2026-10-22 also *The Bells of Evermere*'s stone `ice` (taller crystal facets, crystals at the foot; `iceStone(f)`: the `ice_crag` / `ice_crag_top` materials, glowing cyan ≈ 0.15) and `buildSeasonRock`, a `rock` of the stones `ice` and `snow` (§4.2). The file is in both kits' chunks: the set-piece kit's for the arid stones, the season kit's for `ice`. |
| `props/Belfry.js` | `buildBelfry`, `makeBell`, `bellOf`, `bellGeom`, `bellMaterial`, `lanternMaterial`, `sublimate`, `houseIcicles`, `quadFacing` (a quad wound to face a normal, for the package's other props); `TOWN_LANTERN_SOCKETS`, `LANTERN_GLOW` | *The Bells of Evermere*'s six bell towers (`belfry`, §4.2) and the bell machinery the wayside chime and the bell blank share (§4.6); a house's icicles (`House.js` calls `houseIcicles` through the season kit). |
| `props/Ships.js` | `buildShip`, `SHIP_HULLS`, `hullStation` | The `ship` (cog, sloop, rowboat): one mesh on the ship atlas, frozen in a collar of sea ice or afloat, its deck walkable (§4.2). `hullStation` has a copy in the level checks (`tools/lib/levelgen.mjs` `evHullStation`, used by `shipWalkRects`), which must agree. |
| `props/Monuments.js` | `buildMonument`, `emberMaterial`, `fireGroup`; `BRAZIER_WARMTH` (3.5), `EMBER_GLOW` | The `monument` kinds: grave, statue, cairn, wayside chime (a bell), brazier (warm / cold / out: fire through the flame batch, warmth), bell-lantern (§4.2). |
| `props/Smithy.js` | `buildSmithy`, `SMITHY_FOOT` | The Halloway Forge's furniture (`smithy`, `interior: true`): forge, anvil, bellows, the empty mould stand, the tool rack with the empty fork hook, a bell blank (a bell) (§4.2). |
| `props/SeasonTrees.js` | `buildSeasonTree`, `SEASON_LAND` | The tree kinds `blossom`, `maple`, `goldbirch`, `snowpine`, `bare` (on `Trees.js`' exported `buildBroadleaf` / `buildPine`); `SEASON_LAND` hands the season ground's tables to `GroundDetail.js` and `Scenery.js` (growth, families, crop fields, forest mixes, outer ground, relief). Importing it registers the season trees' textures and ground sprites and the season tops in `TileMap`, `LevelMap` and the minimap ([SEASONS_LOOK.md §4](../../design/SEASONS_LOOK.md#4-trees)). |
| `SeasonKit.js`, `SeasonKitParts.js` | `levelNeedsSeasonKit`, `loadSeasonKit`, `needSeasonKit`, `seasonKit`, `installSeasonKit`, `SEASON_TREE_KINDS`; `SEASON_KIT_PARTS` | The loader of *The Bells of Evermere*'s season kit and the kit itself, a chunk of its own (gotcha 16). |
| `SkyKit.js`, `SkyKitParts.js` | `SKY_OWNER`, `skyOf`, `levelNeedsSkyKit`, `loadSkyKit`, `installSkyKit`, `skyKit`, `needSkyKit`; `assembleSkyKit` | *(2026-10-28)* The sky city's kit: its door (static, Node-safe) and the kit itself, one chunk of its own (§4.7, gotcha 19). |
| `sky/Islands.js`, `sky/FloatingIsles.js` | `undersideSteps`, `islandUndersideSteps`, `buildIslandUnderside`, `bufferGeometry`, `IslandBuffer`; `buildFloatingIsle` | The islands' rocky undersides — a faceted heightfield of shard rock under every land region of a sky level (stepped inverted terrain until the look pass, 2026-10-29) — and the core they share with the `floatingIsle` islets (§4.7). |
| `sky/CloudSea.js`, `sky/SkyScenery.js` | `createCloudSea`, `cloudSettings`, `cloudNoiseSteps`, `createSkyUniforms`, `createBankMaterial`, `createWispMaterial`, `createDistantMaterial`, `CLOUD_GLSL`, `skyNum`, the render orders; `skySurroundingSteps` | The sea of clouds and a sky level's surroundings: cumulus banks, wisps, the distant islands and peaks (§4.7). |
| `sky/Gothic.js`, `sky/Cathedral.js`, `sky/Spires.js` | the gothic helpers (`archBand`, `lancet`, `roseWindow`, `needleSpire`, `pinnacle`, `buttress`, `gableRoof` …); `buildCathedral`, `cathedralPlan`, `cathedralFootprint`; `buildSpire`, `spireFootprint` | The cathedral and the towers (§4.7). |
| `sky/Civic.js`, `sky/Decor.js` | `buildArcade`, `buildPavilion`, `buildVilla`; `buildBalustrade`, `buildSkyStatue`, `buildSkyBanner`, `buildPlanter` and the helpers `Civic.js` shares (`balustradeGeom`, `robedFigure` …) | Colonnades, arcades and gates, pavilions, villas; the balustrade (`fence` style), statues, banners, planters (§4.7). |
| `sky/Viaduct.js`, `sky/SkyFall.js` | `buildViaduct`; `buildSkyFall` | The `bridge` style `viaduct`; a `waterfall` with a `drop` (§4.7). |
| `sky/Magic.js` | `buildHalo`, `buildSkyCrystal`, `buildRuneCircle`, `buildLightBeam` | Halos, floating crystals, rune circles, the beam of light (§4.7). |
| `sky/materials.js` | `SKY_GLOW`, `skyMaterials`, `glow`, `FLOWER_TINTS`, `FLOWER_SPLIT` | The materials every sky builder shares (§4.7). |
| `sky/GoldTrim.js` | `goldStrip`, `goldPath`, `goldBar`, `goldBand`, `GOLD_EDGE`, `GOLD_MID_V`, `GOLD_GLOW_V`, `GOLD_PALE_V` | The gold trims every sky builder emits (rim-normalled mouldings at width classes: the gilding pass, 2026-11-04; §4.7). |
| `sky/Street.js` | `buildSkyLamppost`, `buildSkySignpost` | The sky city's street furniture: the `gilded` styles of `lamppost` and `signpost` (2026-11-05; §4.7). |
| `sky/Plants.js` | `buildSkyTree`, `ISLET_LAWN`, `ISLET_TINTS`, `SKY_SPRITE_KINDS` | The sky city's own plants: the tree kind `skycypress`, the islets' lawn and tints, the sky ground's sprites; the sky lawns registered as the chunk runs (2026-10-29; §4.7). |
| `sky/Sheen.js` | `SHEEN_KEY`, `GOLD_MARK`, `SHEEN_KINDS`, `SHEEN_FLOOR_ENV`, `SHEEN_ENV_UNIFORMS`, `SHEEN_ENV_GLSL`, `SHEEN_MASK`, `bindSheenDome`, `addSheen`, `sheenOf`, `addSkySheen` | The sky sheen, a Lambert patch on the gold, marble and floors (2026-10-29), and the floors' mask and since the gilding pass the gold's mark in the scene alpha; in the `Sheen` chunk with `CloudSea.js`, shared by the kit and the floor reflections (§4.7). |
| `sky/FloorReflections.js` | `FloorReflections`, `REFLECT_DEFAULTS` | PostFX's scene stage on a sky level: the floor reflections and, since the gilding pass, the crease and the warm bounce (2026-10-29; a chunk of its own, `Game._buildLevel` on a sky level; §4.7). |
| `sky/GoldBounce.js` | `GoldBounce`, `BOUNCE_BLOCK`, `GOLD_KEY_GLSL` | The gold's warm bounce: the stage's ½-res key on the gold's mark and its blur (the gilding pass, 2026-11-04; in the floor reflections' chunk; §4.7). |
| `ThawField.js` | `ThawField`, `thawField`, `thawWobble`, `THAW_DEPTH`, `THAW_REACHED` | The shared state of the frozen year: whether the level is frozen and how thawed each point is (§4.6). In the game chunk, no three.js; written only by the game's thaw runtime ([GAME.md §3.14](../GAME.md#314-the-frozen-year-the-seasons-and-the-bells)), read by the props. |
| `SpatialSplit.js` | `kdSplit` (+ `kdSplitSteps`, `sortByKey`), `triangleCount`, `cullByBox`, `groupByTag`, `taggedRanges`, `CollapsibleRanges` | Spatially compact batching and box culling for big levels; vertex ranges of merged batches hidden and shown per tag (the game's live story groups). |
| `ShadowCasters.js` | `buildShadowCasters`, `isProxyCaster`, `makeShadowOnly`, `isShadowFrustum`, `primeShadowPrograms` | Shadow-only proxy meshes for big levels; the load-time priming of every depth program. |

Only `TileMap` (and its constants and `paintDecalMask`), `Water`, `createWaterfall`, `PropFactory`, `MeshBuilder`, `trs`, `applyWind`, `createWindDepthMaterial`, the flame functions and `PropTextureSet` are re-exported from the barrel [`src/engine/index.js`](../../../src/engine/index.js). Import `SpatialSplit`, `ShadowCasters`, `WaterShore`, `waterfallDir`, `ThawField`, `SeasonKit`, `SkyKit` and the `props/*` and `sky/*` builders by path. Everything here needs a browser in practice: `TextureLibrary` paints through a DOM canvas.

**Conventions** (from [ARCHITECTURE §2](../../../ARCHITECTURE.md)): Y is up. Tile `(i, j)` covers `x ∈ [i, i+1]`, `z ∈ [j, j+1]`. Rows run toward +Z. World height = level × `LEVEL_HEIGHT` (0.5). Textures are 16 texels per world unit (`PPU`). All randomness is seeded (`hash2`, `fbm2`, `RNG`), so a map rebuilds identically.

---

## 2. `TileMap`

### 2.1 Input: the map object

`TileMap` takes the "contract map" (ARCHITECTURE §4.7). A level produces it with [`toTileMapInput(level)`](level.md#3-levelformatjs).

```js
{
  name: 'Emberfall',                 // also seeds the terrain variation (hashString(name))
  legend: { g: { top: 'grass', side: 'cliff', lip: 'grass_side', walkable: true }, … },
  tiles:   ['gggg..cc', …],          // one string per row (z), one char per tile (x)
  heights: ['11112222', …],          // '0'-'9' → 0-9, 'a'-'z' → 10-35 ('A'-'Z' also accepted)
  waterLevel: 0.4,                   // global water surface (world Y); default 0.4 (as a new level)
}
```

A legend character missing from the legend is treated as void, with one console warning per character. A space `' '` is void silently. Width is the longest row.

**Legend entry fields** (the full tile palette is in [LEVEL_FORMAT.md](../../specs/LEVEL_FORMAT.md)):

| Field | Meaning |
| --- | --- |
| `top` | Texture of the top surface (a [TextureLibrary](pixel.md) name). |
| `side` | Texture of vertical faces below the lip band. Defaults to `lip`, then `top`. |
| `lip` | Texture of the top 1-unit band of vertical faces (for example `grass_side`, with a grass lip at v = 1). |
| `walkable` | Default `!water`. |
| `water` | Water tile: the bed is at the tile height and the surface is computed (below). |
| `stairs` | `'N' \| 'S' \| 'E' \| 'W'`: the tile rises **one level** toward that side (N = −Z, S = +Z, E = +X, W = −X); any other value (an `Object.prototype` name such as `'constructor'` too: `isOwnKey(FACES, …)`) leaves the tile flat. It has 4 real steps (0.125 each) and the walk height is a smooth ramp, `h + 0.0625 + 0.5·t` clamped to [h, h + 0.5], where t runs 0 → 1 toward the high side. |
| `void` | No geometry and no tile record. |
| `riser` | Texture of the stair risers (default `top`). |
| `uvVariation: false` | Turns off the organic rotation/mirror variation for this type. |
| `fringe: false` | Tiles of this type neither spill grass fringes (when their top is a grass) nor receive them. |
| `overhang: false` | No grass brim or skirt on this type's cliff tops. |
| `waterLevel` | Water tiles: an absolute surface Y. |
| `waterDepth` | Water tiles: surface = bed + depth. |
| `flow` | Water tiles: `[x, z]` units/s, or a number multiplying the Water's default flow (`0` = still). |

**Water surface of a water tile** (`_computeWaterSurface`): the legend `waterLevel` wins, then the legend `waterDepth`, then the global `waterLevel` if it is more than 0.02 above the bed, and otherwise an automatic `bed + 0.35`. The last case lets an upper river on a plateau just work. `tile.waterSource` records which rule applied (`'legend' | 'global' | 'auto'`).

### 2.2 Constructor options

```js
new TileMap(map, { textures, seed, baseDepth, chunkSize, uvVariation, fringes, overhangs,
                   aoStrength, tintStrength, sideVariation, wallBounce, edgeAO })
```

| Option | Default | Meaning |
| --- | --- | --- |
| `textures` | **required** | `TextureLibrary`. It throws without one. |
| `seed` | `hashString(map.name)`; a nameless map takes `NAMELESS_MAP_SEED`, a numeric constant (the value it has always had) | Seeds the tint noise, the organic variation and the decal mask. |
| `baseDepth` | `2` | How far below the lowest tile the diorama edge faces extend (`baseY = minHeight − baseDepth`). |
| `chunkSize` | `32` | Tiles per merged-mesh chunk, per material. The game uses **64** on levels ≤ 64 tiles (one chunk) and 32 on big levels. The editor uses **16** (`EDIT_CHUNK_SIZE`). |
| `uvVariation` | `true` | Random quarter-turns and mirrors of organic tops, done in the shader per about 1-unit cell. |
| `fringes` / `overhangs` | `true` | Grass decals (fringes and corner tufts; brims and skirts). |
| `aoStrength` / `tintStrength` | `1.1` / `1` | Strength of the vertex-colour AO and tint. |
| `sideVariation` | `false` | Random pixel offset of side textures per face. It breaks joint continuity, which is why it is off. |
| `wallBounce` | `1` | Sun-driven ground-bounce fill on vertical faces. Live: `tileMap.wallBounce` (the debug panel's "cliff bounce"). |
| `edgeAO` | `0.24` | *(2026-10-28)* The occlusion floor of the edge faces (beside the void or the map edge) at `baseY`; they brighten to 1 over 2.8 u up (`_aoWall`). A sky level passes `environment.sky.edgeAO`, else 0.62 (`buildLevelTerrainSteps`, [level.md §5.1](level.md#51-buildlevelterrain)), so an island's rim runs on into its underside from a mid tone instead of a dark band. Without the option the meshes are byte-identical. |

### 2.3 Queries and members

| Member | Description |
| --- | --- |
| `object` | `THREE.Group` holding the merged meshes. |
| `width`, `depth` | Size in tiles. |
| `bounds` | `{ minX: 0, maxX: width, minZ: 0, maxZ: depth }`. |
| `baseY`, `minHeight`, `maxHeight` | Bottom of the edge faces, and the lowest and highest surface (stairs count +0.5). |
| `waterLevel` | Global water level (`map.waterLevel ?? 0.4`, the default of a new level and of `normalizeLevel`). |
| `colliders`, `walkSurfaces` | Live arrays, tested in order. |
| `tileAt(i, j)` | Tile record `{ char, type, level, h, walkable, i, j, water, stairs, blocked, waterSurface, waterSource }`, or `null` for void or out of bounds. **Shared, do not mutate.** |
| `worldToTile(x, z, out?)` | `{ i: floor(x), j: floor(z) }`. |
| `tileCenter(i, j, out?)` | `Vector3(i + 0.5, getHeight(...), j + 0.5)`. |
| `forEachTile(fn)` | `fn(i, j, tile)` for every non-void tile, row by row. |
| `getHeight(x, z)` | Ground height. The highest walk surface covering the point wins. Stairs give a smooth ramp clamped to [h, h + 0.5]. Water tiles give the **bed** height. Void or outside gives `baseY`. |
| `getWaterSurface(x, z)` | Surface Y of a water tile, or `null`. |
| `waterSurfaceOf(tile, globalLevel)` | The surface rule applied with another global level. |
| `isWalkable(x, z)` | A walk surface, or a walkable and unblocked tile, **and** outside every collider and inside the map. |
| `addCollider(c)` → c | `{ type: 'circle', x, z, r }` or `{ type: 'box', minX, maxX, minZ, maxZ }`, optionally `dynamic: true` (§2.4). Duplicates are ignored. |
| `removeCollider(c)`, `collidersChanged()` | Remove one; re-index after moving a **non-dynamic** collider in place. |
| `queryColliders(minX, minZ, maxX, maxZ, out?)` | Colliders whose bounds may touch the rect: a superset in collider order, so test them exactly. It uses the grid. |
| `blockTile(i, j)` / `unblockTile(i, j)` | Mark a tile not walkable, or restore the legend walkability. |
| `addWalkSurface(rect)` → rect / `removeWalkSurface(rect)` | `{ minX, maxX, minZ, maxZ, y }`: extra walkable ground at height `y`. It overrides water and non-walkable tiles inside the rect (bridge decks). |
| `move(from, dx, dz, radius = 0.3, maxStep = 0.55, out?)` → `{x, z}` | Circle movement with sliding (§2.4). |
| `wallBounce` | Get/set, see the options. |
| `stats` | `{ meshes, triangles, vertices, materials }`. |
| `rebuildRect`, `updateTiles`, `rebuildChunks`, `rebuildChunkSteps`, `consolidateChunks` | Incremental rebuilds and batching (§2.6). |
| `* buildSteps()` | The terrain meshes as a step generator ([`src/engine/utils/steps.js`](../../../src/engine/utils/steps.js)): a step per tile emitted, per tile's fringes and per mesh made, in the order of a whole build. The constructor runs it at once; with the option `deferBuild: true` it makes no meshes (every query answers at once) and the caller runs `buildSteps()` to its end, once (`buildLevelTerrainSteps`: a campaign's next level built ahead in time slices, KNOWN_ISSUES CMP-01). |
| `dispose()` | Frees geometries, TileMap-owned materials and the decal mask. It **never** touches `TextureLibrary` textures. |

### 2.4 Movement and colliders

`move()` splits the displacement into sub-steps of at most `max(0.04, radius × 0.5)`. Each sub-step tries the full step, then x only, then z only (sliding). A position is accepted when the circle's centre stands on ground within `maxStep` of the current height, and each of 8 perimeter samples stands on ground within `maxStep` of the centre's height. Standing ground is a walk surface, or a walkable tile (stairs use the ramp height). The whole circle must also stay inside the map. After a successful sub-step, overlapping colliders push the circle out (up to 3 relaxation passes, colliders in array order). A pushed position is kept only if it is still valid; otherwise the circle stays where it was and the rest of the move is dropped.

- **One-level ledges are walkable** with the default `maxStep` 0.55, because a level is 0.5. Blocking cliffs need **at least 2 levels**. You can also step onto a stair tile from its side where the heights meet.
- **Escape mode.** If the circle starts somewhere invalid (spawned overlapping a wall, or in water), the test is relaxed until it is valid again. With the centre valid, only the centre is tested. With the centre invalid, any spot that does not climb more than `maxStep` is accepted. The character can therefore walk out and never soft-locks. A sprite that starts overlapping a cliff may half-clip it until its centre reaches the edge.
- **Precision.** Nine sample points rather than an exact circle-vs-tile test, so a tile corner can intrude slightly into the circle (the builder's estimate: about 2% of the radius).

**Collider grid** (added for 128×128 levels). With 16 or more colliders, colliders are binned by their AABB into 2-unit cells covering the map plus a 16-unit margin; below 16 every query is a linear scan. The grid is rebuilt lazily after `addCollider` / `removeCollider`, a change of the array's length, or `collidersChanged()`. Colliders marked `dynamic: true`, non-finite ones, those reaching outside the grid, and those covering more than 256 cells go to an always-tested list. The grid visits exactly the colliders, in the same order, that the linear scan pushes against: 0 differences on 30,000 random moves. Those moves took 66 ms with the grid versus 1555 ms linear on the uniform stress level (Emberfall: 72 versus 296 ms).

> Walking villagers (`src/game/Npc.js`) add `{ type: 'circle', r: 0.34, dynamic: true }` and move it in place. Any collider you move in place must be `dynamic`, or you must call `collidersChanged()` afterwards — except one moved only far away and back exactly to its place (the Hush Bell's arch legs, `props/Belfry.js` `sublimateArch`): the grid lists it at its place (or, re-indexed meanwhile, in the always-tested list) and tests it exactly, so while it is away nothing finds it.

### 2.5 How the geometry is built

```mermaid
flowchart TB
  tiles["tiles + heights + legend"] --> recs["tile records (makeTile), water surfaces"]
  recs --> top["_emitTop: 4×4 lattice, world UVs, AO + tint + wet shading"]
  recs --> stairs["_emitStairs: 4 treads + risers, nosing highlight"]
  recs --> sides["_emitSides: faces where the neighbour's edge is lower (quarter segments) or void / edge → baseY"]
  sides --> bands["lip band (1 unit) + side band, rows every 0.5, wall AO, side tint, wet band"]
  sides --> oh["grassy cliff tops: brim (3 px) + hanging skirt (≤ 7 px)"]
  recs --> fr["_emitFringes: grass spills 6 px onto receivers at the same height, corner tufts"]
  top & stairs & bands & oh & fr --> builders["MeshBuilder per (kind:texture @ chunk)"]
  builders --> flush["_flushBuilders: one Mesh per builder, sorted (terrain first, decals last)"]
```

- **Tops.** Each tile is a 4×4 lattice (`SUB = 4`), so there are no T-junctions and the baked AO is soft. UVs are world-space, `u = x / units[0]` and `v = −z / units[1]`, using `textures.meta(name).units`.
- **AO and tint** are baked into vertex colours. Top AO is horizon-based: 8 directions × 4 distances (0.22, 0.45, 0.8, 1.25), range 1.75, clamped to [0.28, 1]. Walls get contact AO fading up the wall, concave-corner AO, shade under grass overhangs and a dark fade toward the diorama base. A low-frequency warm/cool fbm tint breaks up large fields, and mossy or rock-patch tints go on faces. Banks within 0.35 of water are darkened as wet.
- **Stairs.** 4 steps of `STEP_H = 0.125`. Treads are `top:` meshes; risers are `side:` meshes with the `riser` texture. Each tread's front edge gets a ×1.22 nosing highlight and its back ×0.68 AO.
- **Faces.** A face is emitted wherever a neighbour's edge profile is lower. Profiles are sampled in quarter segments, so stair sides are stepped. Faces at void tiles or the map edge go down to `baseY`, so the map reads as a floating chunk. The top `LIP_HEIGHT = 1` band uses `lip`; below it `side` uses world `v = y / units`, so strata line up across tiles.
- **Grass decals** are alpha-tested quads that sample a 64×48 `PixelCanvas` mask (`paintDecalMask(seed)`) on `uv1`, with R = shade and G = coverage. They continue the grass's own world UVs. Fringes spill `6/16` unit from `GRASS_TOPS` onto `FRINGE_RECEIVERS` (dirt, paths, cobbles, stone tiles, sand, farmland, mossy stone) or onto lower-`FRINGE_PRIORITY` grass (`grass_dark 3 > grass 2 > grass_flowers 1`). The arid tops (2026-10-15, [ARID_LOOK.md §3](../../design/ARID_LOOK.md#3-textures)) joined the sets: `dry_grass` is a `GRASS_TOPS` member with `FRINGE_PRIORITY` 2 (fringes and brims like grass); `arid_dirt`, `cracked_earth`, `red_sand`, `scree`, `flagstone` and `scorched` are `FRINGE_RECEIVERS`; `dry_grass`, `arid_dirt`, `cracked_earth`, `scree`, `scorched`, `ash` and `basalt` are `ORGANIC_TOPS` (the ripples of `red_sand` and the slickrock terraces keep their direction). A level that names none of them builds exactly as before. *The Bells of Evermere*'s season tops (2026-10-22, [SEASONS_LOOK.md §3](../../design/SEASONS_LOOK.md#3-textures)) join the sets at run time: `registerTops({ organic, grass, receivers, priority })` (additive, harmless to repeat) is called by `props/SeasonTrees.js` as the season kit loads, before any level that names them is built — `spring_grass`, `blossom_grass`, `autumn_grass`, `fallen_leaves` are `GRASS_TOPS` (`FRINGE_PRIORITY` 2, 1, 2, 1); `stubble`, `limestone`, `cove_sand`, `slate_cobble`, `frost_cobble`, `snow_path` are `FRINGE_RECEIVERS`; those four grasses, `limestone`, `cove_sand`, `snow_top` and `ice_top` are `ORGANIC_TOPS` (the stubble's rows, the paths and the cobbles keep their direction). A grassy cliff top with a `lip`, at least 0.24 high, gets a jagged 3 px **brim** and a hanging **skirt** of up to 7 px, which casts a shadow onto the face.
- **Materials.** One `MeshLambertMaterial` per texture (plus a `:var` variant and a `decal:` variant). `onBeforeCompile` patches in:
  - wall ground bounce: `irradiance += uSunColor × max(uSunDirection.y, 0) × 0.44 × uLmBounce × (1 − |normal.y|)`, with the shared uniform `uLmBounce` (= `wallBounce`) and `globalUniforms.uSunColor` / `uSunDirection`, so tops get none and vertical faces get the most;
  - organic variation (`ORGANIC_TOPS` with square repeats): a jittered, pixel-quantised cell field choosing a quarter-turn or mirror, sampled with `textureGrad`, with the normal-map sample rotated back;
  - decal shading from the mask.

  The program cache keys are `luminati-tilemap[-var][-decal]`. Decals use `alphaTest 0.5`, `DoubleSide`, polygon offset −1/−2 and `renderOrder 1`.
- **Meshes and chunks.** One mesh per (builder key, chunk). The key is `kind:texture`, where kind is `top | topX | side | brim | brimX | skirt | fringe | fringeX` (`X` = the legend has `uvVariation: false`; stair treads always use `top`). `mesh.name` is the key, `userData.kind` the kind **without** the `X` (`top`, `side`, `brim`, `skirt`, `fringe`) and `userData.chunk` the `"ci,cj"` chunk. A batch made by `consolidateChunks` has `userData.chunks` (the list) instead of `userData.chunk`.
- **Shadows.** Every mesh receives shadows. **Tops and fringes do not cast** (they face the always-above-horizon sun, so the shadow pass would only draw culled back faces). Sides, brims and skirts cast. This saved about 10 shadow draw calls and 60k shadow triangles on Emberfall with identical shadows.

### 2.6 Incremental updates and batching

The game builds once. The editor edits terrain live through a data/mesh split:

```mermaid
sequenceDiagram
  participant Ed as Editor (TerrainPreview)
  participant TM as TileMap
  participant W as Water
  Ed->>TM: updateTiles(map, rect) → chunk keys or null
  Note over TM: tiles, heights, water surfaces, every query current at once, no mesh touched
  Ed->>TM: rebuildChunkSteps(key) … next() within a per-frame budget (3.5 ms during a stroke)
  Note over TM: old chunk meshes stay until the last row, then swap
  Ed->>W: updateTiles() → flowChanged, hasWater
  Ed->>W: shoreJob(rect) → bake window in a worker → applyShore(job, bytes)
```

| Method | Returns | Description |
| --- | --- | --- |
| `updateTiles(map, rect, { rebase = true })` | chunk keys or `null` | Re-reads the tiles in `rect` (`{ minI, maxI, minJ, maxJ }`, inclusive) from an edited map **of the same size**. It returns every chunk holding a tile within 2 of the change (AO, faces and fringes reach 2 tiles), or `[]` when the rect lies outside the map. It returns `null` and changes nothing when the size or the global `waterLevel` changed (or the edited map is all void). With `rebase`, `baseY` follows a new lowest tile exactly like a fresh build, and every chunk is returned. |
| `rebuildChunks(keys)` | new meshes | Re-bakes those chunks from the current data. A batch made by `consolidateChunks` that touches a dirty chunk is dissolved with all its chunks. |
| `* rebuildChunkSteps(key)` | generator → meshes | The same for one chunk, yielding after every tile row. The old meshes stay until the last step. Do not rebuild the same chunk by other means while it runs. It only replaces meshes tagged with that one `userData.chunk`, so do not use it on a TileMap after `consolidateChunks` (use `rebuildChunks`). |
| `rebuildRect(map, rect)` | chunk keys or `null` | `updateTiles(..., { rebase: false })` plus `rebuildChunks`. It returns `null` (and changes nothing) when `updateTiles` does, or when the terrain now dips below the built `baseY`. |
| `consolidateChunks({ maxTriangles = 48000, maxExtent = Infinity, minTriangles = 0 })` | meshes removed | Big levels, after the build: the per-chunk meshes of each (name, material, castShadow, renderOrder) are merged into spatially compact batches (`kdSplit` over chunk centres). The game passes `48000 / 48 / 12000`. `* consolidateChunkSteps(opts)` is the same as a step generator (a step per batch merged). |

Once every returned chunk is rebuilt, the meshes equal a fresh `TileMap`. The editor's performance scripts (`sandbox/editor_perf.json`, `editor_perf.stress.json`) check this with `exactCheck()` from [`sandbox/editor_perf.helpers.js`](../../../sandbox/editor_perf.helpers.js), which compares a fingerprint of the 3D view (terrain meshes and the water shore bytes included) with a forced full rebuild.

---

## 3. `Water`

```js
const water = new Water(tileMap, opts);   // one Mesh over every water tile
scene.add(water.object);
```

| Option | Default | Meaning |
| --- | --- | --- |
| `level` | `tileMap.waterLevel` | Overrides the global level for tiles whose surface came from it (`waterSource === 'global'`). `tileMap.getWaterSurface()` does **not** see this override. |
| `flow` | `[0, 0.3]` | Default flow in units/s `[x, z]`. The legend `flow` overrides it per tile. `buildLevelTerrain` passes the level's `water.flow`, whose format default is `[0, 0.45]`. |
| `resolution` | `8` | Shore-texture texels per tile. |
| `opacity` / `shallowOpacity` | `0.9` / `0.58` | Alpha in deep and shallow water. |
| `glint` / `foam` | `1` / `1` | Sparkle density and foam width multipliers. Levels set `water.glint` (Starfall Vale uses 0.45). |
| `brightness` | `1.15` | Albedo multiplier. |
| `deepAt` | `0.34` | Depth (units) of the deep tone. |
| `reflect` | `0.1` | Strength of the sky/fog colour reflection (level default 0.2). |
| `saturation` | `1.12` | Mild daytime saturation boost. |
| `neutral` | `0.35` | How much of the light's hue is neutralised on the water, so it keeps its own teal/blue under golden or purple light (level default 0.2). |
| `maxDistance` / `maxDepth` | `2` / `1.5` | Normalisation of the shore-distance and depth channels. |
| `deferShore` | `false` | Skip the initial shore bake. The owner adds the colliders standing in water, then calls `refresh()` or `refreshAsync()` **before the first render**. |

**Mesh and material.** Each water tile has a surface quad at its surface Y. Vertical "cross-section" faces are added where the water ends above lower ground, void, or lower water. The `ShaderMaterial` (`'Luminati:Water'`) has `fog: true`, `lights: true`, `transparent: true`, `depthWrite: true` (so DOF sees the surface), `renderOrder RENDER_ORDER.WATER` (10), `receiveShadow` and no cast. It references `uTime`, `uNight`, `uSunDirection`, `uSunColor`, `uFogColor` and `uFogStart` (the game's fog start) from `globalUniforms` directly. The shading has:

- depth bands from `PALETTE.water` with dithered edges and drifting deep patches;
- flow-map-advected pixel ripple dashes (16 px/unit);
- contact foam and rolling foam lines along shores and colliders;
- a fresnel mix toward the fog colour;
- HDR 4-point sun glints masked by shadow, and cool moon glints at night;
- Lambert-normalised lighting from the real scene lights (ambient, hemisphere, sun with shadow, point lights), so water matches the terrain at every hour.

Live tweaks go through `water.uniforms`, for example `uGlint`, `uBrightness`, `uReflect`, `uNeutral`, `uOpacity`.

**Shore texture.** An RGBA8 `DataTexture` of (width × R) by (depth × R) texels. R is the distance to the shore or to obstacles (static colliders standing in water), G is the water depth and BA is the flow, normalised by the map's largest flow. The bake is `WaterShore.bakeShore(input, a0, b0, W, H)`, a chamfer distance plus blurs. It is a pure function over `ShoreInput` `{ width, depth, R, surf, flow, bed, colliders, maxDistance, maxDepth, maxFlow }`. Only **static** colliders shape the shore: `dynamic` ones (walking villagers) are left out, so they neither carve posts into a pier nor trigger re-bakes.

| Method | Description |
| --- | --- |
| `update(dt)` | Cheap. It re-bakes the shore only when the collider count changed **and** the signature of static colliders over water changed. Colliders added on dry land never trigger it. A collider moved in place is not detected: call `refresh()`. |
| `refresh()` | Synchronous full bake. |
| `refreshAsync()` → Promise | The same bake in `shoreWorker.js`, byte-identical. It falls back to the main thread without workers or on error. The game uses it on big levels while trees and foliage build. |
| `updateTiles()` → `{ flowChanged, hasWater }` | Re-reads the water tiles after `TileMap.updateTiles` and rebuilds the geometry in place, keeping the material (no recompile). The shore texture is left as it was (re-bake with `rebakeShore`, or `refresh()` when `flowChanged`). It throws if the TileMap size changed. |
| `rebakeShore(rect, { expand = true })` | Re-bakes the texels of the tile rect, ± `shoreReach` tiles with `expand`. Byte-identical to a full bake there. |
| `rebakeShoreAsync(rect, { expand = true })` → Promise | `rebakeShore` in a worker kept by the `Water` (`shoreWorker.js`; windows are answered in order): baked from the colliders as they are at the call, written a frame or so later, the same bytes. It takes the collider signature at once, so `update()` does not bake everything meanwhile; a `refresh()` before the answer drops it (the full bake is newer). Main thread without workers or on error. The game uses it on big levels for live story groups (`World.applyStory`). |
| `rebuild(rect = null)` → hasWater | `updateTiles()` plus a re-bake: of `rect` (± `shoreReach`), or of the whole texture when `rect` is null or the flow scale changed. The result equals a new `Water` on the edited TileMap. |
| `shoreInput(copy)`, `shoreJob(rect, { expand })`, `applyShore(job, bytes)` | The bake split into pieces so an editor can run it in a worker. `shoreReach = ceil(maxDistance) + 1` tiles. |
| `dispose()` | Frees the geometry, material and texture, ends the `rebakeShoreAsync` worker and removes the mesh from its parent. |

**Ice** (*The Bells of Evermere*, 2026-10-22). `Water.js` did not change: on a level with
`environment.frost` the game's thaw kit ([`src/game/thaw/ThawKit.js`](../../../src/game/thaw/ThawKit.js),
a chunk of its own) chains an ice layer onto the one water program (`patchWater`, cache key
`<key>|luminati-ice`, inserted before the water's saturation line): pale teal ice (`#cfe8f0` …
`#1e4a66`) banded by depth and noise, crack lines, snow specks, no motion, a reflection ≤ 0.25,
dissolved by the thaw's dithered edge 3 u ahead of the land, with dark open leads just behind it.
It reads the thaw's shared uniforms (`uThawRing`, `uThawFrost`); at frost 0 the layer is skipped,
so the water draws as before. With `frost.ice: true`, `iceChunks(tileMap)` cuts the iced water into
walk surfaces of at most 8 × 8 tiles of one surface, which `World.applyStory` lays and lifts
(`world.thawIce`); with `frost.falls: true`, `freezeFalls` gives each waterfall's sheet and pool a
private, still time and the ice's colours (no mist, spray or roar) and lets it run on from where it
stood when thawed. No program is added or changes at a thaw. The editor's preview shows the ice
with the atmosphere toggle on (`previewFrost`).

### 3.1 `createWaterfall`

```js
const fall = createWaterfall({ x, z, width = 2, top, bottom, facing = 'S', seed, pool = true, lip = 0.3 });
scene.add(fall.object);
for (const e of fall.emitters) particles.createEmitter(e);   // { preset: 'mist', position, spawnSize, velocity, velocityVariance, width }
```

`(x, z)` is the centre of the fall on the cliff edge line, and `facing` is the direction the water falls toward: `waterfallDir(facing)` gives `N` [0, −1], `S` [0, 1], `E` [1, 0], `W` [−1, 0], and for any other value (missing, misspelt, an `Object.prototype` name such as `'constructor'`) `S`. It returns one of four frozen, shared arrays (read them, never modify them); `buildWaterfall`, the game's spray anchors (`World._buildWaterfalls`) and the editor preview use it too, so they always agree. `top` and `bottom` are **water-surface** Y values, usually from `tileMap.getWaterSurface()`. The result is `{ object, sheet, pool, emitters, update, dispose }`.

- The sheet is a curved profile (x ∝ √drop): 3 points reaching back `lip` units over the upper water, then 14 rows down the drop, across `max(2, ceil(width × 4))` columns. Without `seed`, one is derived from the position. Its material `'Luminati:Waterfall'` is lit, fogged, transparent and depth-writing, with `renderOrder WATER + 1`, and draws accelerating pixel streaks, lip and foot foam and HDR droplets.
- The pool (optional) is a `(width + 1.1) × 1.25` churning foam decal, `renderOrder WATER + 2`.
- `update` is a no-op kept for API symmetry: the animation runs on `uTime`.
- The fall is axis-aligned only and makes no particles itself.
- In levels, [`ObjectBuilder.buildWaterfall`](level.md#5-objectbuilderjs) samples `top` and `bottom` half a tile upstream and downstream of the object.

---

## 4. `PropFactory`

```js
const factory = new PropFactory({ textures, seed = 42 });
```

### 4.1 `PropResult`

Every factory method returns:

| Field | Description |
| --- | --- |
| `object` | `THREE.Object3D` placed at `(x, y, z)` and rotated by `opts.rotation` about Y. Add it at the scene root (or under an untransformed parent): colliders, lights and interact points are computed in **world space** at build time. |
| `colliders` | World-space circles and AABBs for `TileMap.addCollider`. |
| `lights` | `{ position, color, intensity, distance, flicker, nightOnly, fire? }` descriptors for `LightingSystem.addPointLight` or a `LightPool`. `fire: true` (a burning house's fire light) makes `LevelObjectBuilder` keep it whatever the house's `light` says and give it a fire's priority ([level.md §5.2](level.md#52-levelobjectbuilder)). |
| `emissives` | `{ material, day, night }` for `registerEmissive`, deduplicated per result. The materials are **shared** by every prop using the same library. |
| `emitters` | `{ preset, position, rate, … }` for `Particles.createEmitter`. |
| `update?` | Per-frame animation: the windmill's sails, the chest's lid, the waystone's crystal; a bell's swing, a ship's pose, the icicles, snow drifts and the citadel's ice following the thaw field (§4.6). |
| `interact?` | `{ position, radius, id, lookSpan? }`. The default ids repeat (`'house'`, `'well'` and so on); pass `opts.id`. `lookSpan` `{ a, b }` (world space) is set by `house` only: the door leaf's edges at mid-height, which the game also accepts as the target the player faces ([GAME.md §3.5](../GAME.md#35-interactions-and-the-conversation-flow)). |
| `walkRects?` | `{ minX, maxX, minZ, maxZ, y, ground? }` deck rects for `addWalkSurface`: a bridge's; a cog's and a sloop's deck, step and gangplank (their `y` rewritten in place every frame to the hull's pose); the sky city's raised floors (a rotunda's, a gazebo's, a colonnade's stylobate, a cathedral's steps and porch). `ground: 'stone'` (2026-10-28: a marble viaduct's deck) makes the player's footsteps stone; any other walk surface sounds wood. |
| `bell?` | A belfry's, a wayside chime's or a bell blank's bell: `{ ring(power = 1), mouth: [x, y, z], kind }` (`Bell` in `Props.js`; §4.6). `World` collects them (`world.bells`). |
| `warmth?` | A warm brazier's `{ at: [x, z], r: 3.5 }`: the Hush Bell's safe zone. `World` collects them (`world.warmth`). |
| `sails?` | Windmill only: the rotating `THREE.Group`. |
| `lid?`, `crystal?` | Chest only: the lid group `update` swings open. Waystone only: the floating crystal `update` bobs and spins. |
| `controls?` | Handles a game drives: the chest's `{ open(instant = false), opened }`, the waystone's `{ setAttuned(on), attuned }` ([COMBAT.md §14.3](../../contracts/COMBAT.md#143-props-combatpropsjs-propsjs-objectbuilderjs-levelmapjs--level)). |
| `dispose()` | Frees the prop's own geometries, flame materials and per-instance materials (`result(group, { materials })`) and removes the object. **After `mergeStatic` it no longer frees merged parts.** |

The type-checked copy is the `PropResult` typedef in [`Props.js`](../../../src/engine/world/Props.js)
(`PropParts` is what a builder hands `f.result()`); `TileMap.js` exports `TileMapInput` (the map
object, which a `Level` fits), `Tile` (what `tileAt` returns) and `Collider`.

Flames, glows and foliage animate on the GPU from `globalUniforms` (`uTime`, `uCameraYaw`, `uWind`, `uWindStrength`, `uNight`, `uSunDirection`) and need no update call. Emissive materials (`windowMaterial()`, `glassMaterial()`) start at `emissiveIntensity: 0`, so windows are dark until [`registerEmissive`](lighting.md#33-methods) drives them.

### 4.2 Factory methods

| Method | Key options (defaults) | Colliders · lights · emitters · interact |
| --- | --- | --- |
| `house(x, y, z, opts)` | `width 4, depth 3, stories 1` (clamped 1–2), `roof 'roof_red', wall 'timber_frame', rotation 0, chimney true, door 'front'` (`'back' \| 'left' \| 'right' \| 'none'`). Extras: `seed, gableFront, upperWall, gable, pitch` (deg, random 38–45), `overhang 0.35, roofThickness 0.22, plinth 'stone_brick'` (the arid walls: `'sandstone_brick'`, `charred_wall`: a charred one), `plinthHeight 0.5, storyHeight 3.0, upperHeight 2.0, jetty 0.25, shutters, flowerboxes true, lantern true, sign, woodpile, doorHood, doorOffset, windowLights, chimneySide, ridge, id`; the set-piece options (2026-10-15, no defaults): `ruin` (0–2: damaged, gutted), `burning` (0–1), `flatRoof` — [SIEGE_AND_FESTIVAL.md §3](../../design/SIEGE_AND_FESTIVAL.md#3-houses-flatroof-ruin-burning). A damaged or burning house drops its lantern and flower boxes; its siege choices come from a second RNG (`house:siege`), so an intact house builds exactly as before. `icicles: true` (2026-10-22, no default; the season kit's `houseIcicles`): cut-out icicle cards in two or three runs under both eaves' fascias (not the gables; none on a flat or damaged roof), on their own RNG stream (`house:icicles`), one draw call without shadow, shown while the thaw field is frozen at the house (melting up in ≈ 1.6 s, back in ≈ 3 s); the house's `update` | Footprint box (+0.1). Door lantern light `0xffb46b`, intensity 6, distance 7, flicker 0.25, `nightOnly` (when `lantern` fits); `windowLights` adds `0xffa65a` 3/6/0.1. Emissives: window 1.6, lantern glass 2.4 (a burning house: its windows `FIRE_WINDOW_GLOW` `{ day 2.2, night 2.8 }`). Chimney smoke emitter (`rate 3`; none from a damaged or burning gabled house, none from a ruined flat-roofed one). A burning house adds its flames and sparks as a `FlameSet` (§4.5), a `smokeDark` emitter and one fire light (`#ff7a2e`, intensity 8 + 12 × `burning`, range 9 + 5 × `burning`, flicker 0.65, day and night, `fire: true`). Interact at the door step (0.9 in front of the footprint box, ≈ 1 in front of the door), radius 1.1, id `opts.id ?? 'house'`, `lookSpan` = the door leaf's edges `(doorX ± 0.5, plinth + 1, 0.02)` face-local (1.0 wide, 0.98 behind the door step). 10–13 draw calls unmerged. |
| `tree(x, y, z, opts)` | `kind 'oak' \| 'autumn' \| 'pine' \| 'birch'` and the arid kinds `'juniper' \| 'deadwood' \| 'palm' \| 'cypress'` (2026-10-15; an unknown kind builds an oak), `height 4.5` (×0.94–1.06), `charred` (juniper, deadwood: burnt black), `seed`, `rotation` (random), `fallenLeaves` (autumn, on unless `false`) | Trunk circle (r + 0.12). 2–3 draw calls. The canopy is made of clusters of 2×2-unit billboard leaf cards that sway with the wind: 9–12 outer clusters for oak (9–11 autumn, 6–8 birch) plus a top cluster and 4 inner ones (2 for birch). In the shadow pass the cards face the sun (dappled, full silhouette). Pines are 4–7 drooping cone tiers. The arid kinds (a gnarled juniper with flat pads, a bare dead tree, a date palm, a tall cypress) use the same card method: [ARID_LOOK.md §4](../../design/ARID_LOOK.md#4-trees). *The Bells of Evermere*'s kinds (2026-10-22; `SEASON_TREE_KINDS`, built by the season kit's `buildSeasonTree`, `props/SeasonTrees.js`, on its own `tree:<kind>` stream): `blossom` (a wide, flat-topped cherry crown, ≈ 70 % white and cream shading to lilac pink, plum bark), `maple` (red-orange, leaf litter at its foot), `goldbirch` (the birch's shape in gold), `snowpine` (the pine's tiers with snow painted in), `bare` (trunk and forking limbs, no cards); the same wind and billboard materials (one more material per canopy texture, no program) — [SEASONS_LOOK.md §4](../../design/SEASONS_LOOK.md#4-trees). `Trees.js` exports `buildBroadleaf` and `buildPine` for them (its own kinds build byte for byte as before). |
| `lamppost(x, y, z, opts)` | `rotation 0, style 'arm' \| 'top', height 2.9, intensity 12, distance 9` | Circle r 0.26. Light `0xffb46b`, flicker 0.2, `nightOnly`. Glass emissive 2.4. |
| `wallTorch(x, y, z, opts)` | `(x, y, z)` = wall mount point; `rotation` (local +Z points away from the wall), `intensity 7, distance 7, embers` | No collider. Light `0xff9a45`, flicker 0.45, **burns by day** (`nightOnly: false`). Optional embers (`rate 2`). |
| `campfire(x, y, z, opts)` | `rotation` (random), `stones 10, logs 4, seat` (on unless `false`), `intensity 14, distance 10` | Circle r 0.95. Light `0xff8c3a`, flicker 0.5, day and night. Embers (`rate 6`) and smoke (`rate 2.5`). Interact r 1.6, id `'campfire'`. |
| `fence(x0, z0, x1, z1, y, opts)` | `spacing 1.0, height 0.95, rails 2, endPosts true`; `style: 'balustrade'` (2026-10-28, no default): the sky kit's white marble balustrade (`buildBalustrade`, §4.7) | Box colliders along the run, split into short pieces on diagonal runs (the balustrade's are the same, piece for piece). |
| `well(x, y, z, opts)` | `rotation 0, roof 'wood_planks'` (or any roof texture) | Circle r 0.94. Interact r 1.72, id `'well'`. |
| `marketStall(x, y, z, opts)` | `cloth 'cloth_stripe'` (`'sky_awning'`, 2026-10-28: the sky kit's blue-and-white stripes with a gold hem, the counter's skirt then `sky_cloth`'s blue instead of `cloth_red`), `rotation 0, width 3, depth 1.6, display` (on unless `false`), `crates` (`left` / `right` / `none`; absent: by the seed) | Box (+0.5 in front with the display), and a box for the crates beside it. Interact 1.2 in front, r 1.3, id `'stall'`. |
| `barrel(x, y, z, opts)` | `height 1.0, radius 0.4, lying, rotation` | Circle. |
| `crate(x, y, z, opts)` | `size 0.9, rotation` | Box. |
| `crateStack(x, y, z, opts)` | `count` crates on the ground (random 2–3) plus 1 on top (1–2 when `count ≥ 3`), `size 0.85, barrel` (60% chance), `rotation` | Box over the crates (and the barrel's side when there is one). |
| `bridge(x0, z0, x1, z1, y, opts)` | `width 2, arch min(0.4, L × 0.05), postDepth 1.4, rails` (on unless `false`); `style: 'viaduct'` (2026-10-28, no default): the sky kit's white-and-gold viaduct (`buildViaduct`, §4.7), `piers` how far its piers hang below the deck (≈ 9) — the same walk rects and rail colliders as below, each rect tagged `ground: 'stone'` | Rail box colliders along both sides, one per unit of length (added even with `rails: false`, on purpose: the posts stay and nobody walks off a rail-less deck into the water), and **`walkRects`**: one per half unit (`max(2, round(L / 0.5))`, or a single rect when `arch ≤ 0.02`), 0.1 narrower than the deck on each side, at deck height `y + arch·sin(πt)` taken at each rect's middle, and reaching 0.25 past each end. |
| `signpost(x, y, z, opts)` | `rotation, boards 2` | Circle r 0.22. Interact r 1.2, id `'signpost'`. |
| `rock(x, y, z, opts)` | `size 1, flat, stone` | Circle(s). A faceted granite boulder with moss on upward facets; with `stone` (`'sandstone' \| 'redrock' \| 'basalt'`, 2026-10-15; anything else: the mossy grey) one of the arid stones of `STONE_TEXTURES` — its walls in the stone's cliff texture, its top in the stone's top, rougher or flatter by the stone (`rough`, `flat`). The stones `ice` and `snow` (2026-10-22, owned by *The Bells of Evermere*) go to the season kit's `buildSeasonRock`: `ice` an angular boulder in the ice stone with crystals from size 0.8 (a circle collider; `rock:ice` stream), `snow` a soft drift — a low mound and a smaller lobe — with **no collider and no shadow**, a dynamic child that melts into the ground where the thaw field thaws (≈ 2.5 s, back in ≈ 2 s; `rock:snow` stream). |
| `bench(x, y, z, opts)` | `rotation, length 1.8, back` | Box. Interact r 0.9, id `'bench'`. |
| `windmill(x, y, z, opts)` | `rotation 0, height 6, roof 'roof_thatch', wall 'plaster', speed 0.55, sailLength 3.7` | Circle. Window emissive 1.6. **`update(dt)`** turns the `sails` (speed × (0.6 + 0.4 × `uWindStrength`)) × a frozen factor (2026-10-22, no option): 0 where the thaw field reads < 0.5 at the mill, spinning up over ≈ 2 s where it thaws (down in ≈ 1.5 s if the frost returns), smoothstepped — exactly × 1 on a level without a frost. |
| `haystack(x, y, z, opts)` | `size` | Circle. |
| `flowerbox(x, y, z, opts)` | `rotation, length 1.2, wall` | Box, or none with `wall: true`. |
| `chest(x, y, z, opts)` | `rotation 0` (front = local +Z), `id, seed` | ~0.88 × 0.6 × 0.6 iron-banded plank chest with brass fittings and coins inside ([`props/CombatProps.js`](../../../src/engine/world/props/CombatProps.js)). Circle r 0.45. Interact 0.8 in front, r 1.2, id `opts.id ?? 'chest'`. The barrel-vault lid is a separate one-material group (`userData.dynamic`, `res.lid`) hinged at the back: **`controls.open(instant)`** swings it open over 0.4 s in `update(dt)` (eased, a little overshoot; `instant` skips the swing); `controls.opened`. No lights, no emissives. |
| `waystone(x, y, z, opts)` | `id, seed` (not rotatable) | ~2.1 u tapered stone pillar on two octagonal steps with iron claws and a floating octahedral crystal (≈ 3 u to its tip), glowing runes on the four faces and an additive glow card (the flame glow shader, `createGlowMaterial`, `day 0.8`: it reads by day). Circle r 0.5. Interact at the stone, r 1.5, id `opts.id ?? 'waystone'`. The crystal and runes share a **per-instance** material (a clone of the library `plaster` material — same program — with its own colour and emissive), registered through `emissives` as `{ day: 0.9, night: 1.6 }`; **`controls.setAttuned(on)`** changes that material's `emissive` colour (`#3a8fb0` → `#7fe3ff`, `WAYSTONE_COLORS`) and the glow card's colour / intensity, never `emissiveIntensity` (the LightingSystem writes it every frame). `update(dt)` bobs and turns the crystal (`res.crystal`). The crystal and runes cast no shadow (`userData.castShadow = false`: they are unmerged). No light descriptors. |
| `fire(x, y, z, opts)` | `kind 'blaze' \| 'bonfire' \| 'brazier' \| 'embers'` (`FIRE_KINDS`), `size 1.5` (0.3–6), `smoke` (on unless `false`), `light` (on unless `false`), `intensity`, `distance` (default by kind × √(size / 1.5)), `seed` ([`props/SetPieces.js`](../../../src/engine/world/props/SetPieces.js), 2026-10-15) | Circle `collide × size + 0.2` (blaze 0.36, bonfire 0.62, brazier 0.3; embers none). Its base by kind (charred timbers, a teepee of logs in a ring of stones, a stone brazier, a smouldering mound) with emissive coals; its flames and rising sparks are a `FlameSet` (§4.5, no ember emitter); a scorch decal; one light `0xff7a2e`, flicker 0.55, **day and night** (blaze 14 / 10 u at size 1.5, bonfire 22 / 14, brazier 10 / 8, embers 6 / 6); smoke emitter `smokeDark` (blaze), `bonfireSmoke`, `smokeWisp` (embers), none from a brazier. [SIEGE_AND_FESTIVAL.md §5](../../design/SIEGE_AND_FESTIVAL.md#5-set-pieces). |
| `debris(x, y, z, opts)` | `kind 'rubble' \| 'cart' \| 'timbers' \| 'wall' \| 'tent' \| 'bones' \| 'barricade'` (`DEBRIS_KINDS`), `size 1` (0.3–8), `charred`, `rotation`, `seed` | Circles and boxes round what blocks the way (the awning's posts; the skeleton's spine, skull and rib tips — the ground under the ribs stays walkable); a charred piece (not the awning or the bones) lies on a scorch decal. No light, no emitter. |
| `crag(x, y, z, opts)` | `kind 'spire' \| 'mesa' \| 'arch' \| 'pillar' \| 'boulders' \| 'hoodoo'` (`CRAG_KINDS`), `stone 'sandstone'` (`'redrock' \| 'basalt'`; `STONE_TEXTURES`), `height 6` (1–24), `width 2.5` (0.8–14: the base's diameter, an arch's span, a pile's spread), `rotation`, `seed` ([`props/Crags.js`](../../../src/engine/world/props/Crags.js)) | Circles over the footprint: one at a spire's or hoodoo's foot, several along a mesa's long axis, one per arch leg (the opening walkable), one per boulder. Slabs of strata — walls in the stone's cliff texture with v = world height (the painted strata line up with the geometric ones), ledges and top in its top texture, a shaded band under each overhang, ground AO; every part casts. Two library materials, merged with the level's props. [ARID_LOOK.md §6](../../design/ARID_LOOK.md#6-rocks-and-crags). `stone: 'ice'` (2026-10-22, *The Bells of Evermere*'s; built from the season kit, never the set-piece kit): painted ice (`ice_crag`, `ice_crag_top`, cyan emissive ≈ 0.15 through the texture's mask) in taller crystal facets — a spire of fewer, taller facets with a sharp tip —, four crystals round the foot of every kind but the arch; every other stone keeps its random sequence. |
| `belfry(x, y, z, opts)` | `kind 'town' \| 'shrine' \| 'lighthouse' \| 'abbey' \| 'citadel' \| 'hush'` (`BELFRY_KINDS`), `height 9` (the bell chamber's eaves, 4–24), `bell 'bronze' \| 'black'`, `lantern false`, `seed`; no rotation (the front faces +Z) ([`props/Belfry.js`](../../../src/engine/world/props/Belfry.js), 2026-10-22) | A box over the plinth (the lighthouse: a circle; `hush`: the ice arch's two legs). The tower merges into the level's batches; the **bell** is a dynamic child (one mesh + shadow; the clapper or the shrine's striking log one more, no shadow) that swings on `result.bell.ring(power)` (§4.6). `town`: a stone tower with a stopped clock (7.54 pm), four arched openings, a slate pyramid; `TOWN_LANTERN_SOCKETS` — (−3.4, +2.4), (−2.0, +3.4), (+2.0, +3.4), (+3.4, +2.4) from its point — are where the four progress lanterns stand (separate `monument` objects). `shrine`: a bell pavilion with a vermilion roof, its temple bell struck from the side by a log. `lighthouse`: a lantern room (emissive `LANTERN_GLOW` `{ day 0.5, night 1.8 }`) and **always one light** (`#ffe2a0`, 14, 18, flicker 0.04, `nightOnly`). `abbey`: buttressed ashlar, an octagonal spire. `citadel`: a stone tower bound in ice — a dynamic child without shadow that sublimates (≈ 4 s, smoothstepped scale) where the thaw field reads ≥ 0.5 and grows back (≈ 2 s) if the frost returns. `hush`: a black bell on a chain under an `ice` crag arch (span max(6.5, 0.75 × height)); the arch, its yoke and chain a dynamic child (three meshes and their shadows) that, on a level with a frost (`thawField.active`; elsewhere it stands), sublimates where the field reads ≥ 0.5 (≈ 4 s, melting down to its feet; back in ≈ 2 s if the frost returns) while the bell comes down with the yoke and settles canted on the ground; the legs' colliders go with the ice — moved far away and back to their place, static (the walk grids keep avoiding them; EVM-26). `bell: 'black'`: the Hush Bell's iron, its veins glowing cyan. `lantern: true` (not the lighthouse or `hush`): a lamp in the chamber, one light (`#ffc070`, 7, 10, flicker 0.12, `nightOnly`). |
| `ship(x, y, z, opts)` | `kind 'cog' \| 'sloop' \| 'rowboat'` (`SHIP_KINDS`), `frozen true`, `sails 'furled' \| 'set'`, `rotation` (0: the bow toward +Z), `seed`; `y` the water surface (`LevelObjectBuilder` passes `getWaterSurface`) ([`props/Ships.js`](../../../src/engine/world/props/Ships.js)) | Hull, deck, castles, spars, sails, rigging and name boards (illegible marks, no words) are **one mesh** on `ship_atlas` + its shadow; a frozen ship's collar of pressed-up ice is a second mesh without shadow; the gangplank (down the +X side to the waterline, steps ≤ 0.42) merges. Frozen (`frozen`, and the thaw field < 0.5 at the ship): heaved +0.12, listed 5° toward the plank, bow up 2°; where it thaws the collar sinks away and the hull settles (≈ 3 s), then bobs (frozen again in ≈ 1.5 s). The cog and the sloop are walkable: `walkRects` on the deck (stepped with the sheer), at the plank's step and gunwale and on the plank, their `y` kept at the hull's pose every frame; colliders every ≈ 0.45 along both bulwarks (open at the plank) and round the castles and the mast. The rowboat is one box. No light. `f.rng('ship', x, z, seed)`. |
| `monument(x, y, z, opts)` | `kind 'grave' \| 'statue' \| 'cairn' \| 'chime' \| 'brazier' \| 'lantern'` (`MONUMENT_KINDS`), `fire 'warm' \| 'cold' \| 'out'` (a brazier; absent: warm), `lit` (a lantern), `seed`; no rotation (composed toward +Z) ([`props/Monuments.js`](../../../src/engine/world/props/Monuments.js)) | Circle colliders (a grave's stone only: the plot is walkable). `chime`: a vermilion gate with a hand-bell, `result.bell` (kind `'chime'`). `brazier`: a stone pedestal and iron bowl; `warm` — coals (`EMBER_GLOW` `{ day 1.3, night 1.9 }`), flames and sparks through the flame batch, a light (`#ff9a40`, 9, 7.5, flicker 0.32, day and night, `fire: true`) and `result.warmth` `{ at: [x, z], r: 3.5 }`; `cold` — a cyan fire (the batch's program with its own ramp, up to three more batch draws) and light (`#7fe0ff`, 7, 6.5, 0.15), no warmth; `out` — black charcoal, nothing else. A relit brazier is a pair of objects with `when` / `unless` (two descriptors, the absent one faded). `lantern`: a bell-lantern in an iron gate; `lit` → its panes glow (`LANTERN_GLOW`), never a light. |
| `smithy(x, y, z, opts)` | `kind 'forge' \| 'anvil' \| 'bellows' \| 'mould' \| 'rack' \| 'bellblank'` (`SMITHY_KINDS`), `rotation` (front toward +Z, a wall piece's back north), `seed`; the catalog's `interior: true` ([`props/Smithy.js`](../../../src/engine/world/props/Smithy.js)) | One box over the footprint (`SMITHY_FOOT` half sizes: forge 1.0 × 0.7, anvil 0.45 × 0.3, bellows 0.75 × 0.42, mould 0.65 × 0.65, rack 0.8 × 0.2, bell blank 0.95 × 0.35). `forge`: a brick hearth and hood, the firepot's coals (`EMBER_GLOW`) and its fire through the flame batch, **one light** (`#ff8a3a`, 9, 8.5, flicker 0.38, day and night, `fire: true`). `mould` is the founder's stand **without its mould** (the clue); `rack` the tool board with the empty hook under the fork's pale outline; `bellblank` a rough-cast bell on a beam, `result.bell` (kind `'bellblank'`). |
| `garland(x0, z0, x1, z1, y, opts)` | `kind 'pennants' \| 'lanterns' \| 'both'` (`GARLAND_KINDS`), `sag 0.5` (0–2), `posts` (on unless `false`), `height 3.4` (the ends above the ground), `seed`; `y` the ground at the midpoint (a line, like `fence`) | A circle r 0.18 per post, nothing else. A sagging rope with two-sided pennants and swallow-tails on `linen` in five festival tints and / or ribbed paper lanterns (`lanternPaperMaterial`, emissive `{ day 0.08, night 1.5 }`: each glows its own colour at night). |
| `bed(x, y, z, opts)` | `width 1.2` (0.8–2.4; two pillows from 1.6), `length 2.2, blanket 'red'` (`BLANKETS`: red / blue / green / ochre / plum → `quilt_<colour>`), `rotation, seed` | Box (width + 0.1) × length. Head panel 1.2 at local −Z, mattress top 0.56. 4 draw calls. |
| `table(x, y, z, opts)` | `shape 'rect' \| 'round', width 1.6` (round: the diameter, 1.2), `depth 0.9, cloth, items` (on unless `false`), `candle, rotation, seed` | Box width × depth (round: circle r width/2 + 0.02). Height 0.82. Seeded plates, pewter mugs, a jug, bread; `candle`: a flame (2 draw calls), no light. |
| `chair(x, y, z, opts)` | `style 'chair' \| 'stool', rotation, seed` | Circle r 0.27 (stool 0.22). The back at local −Z. |
| `shelf(x, y, z, opts)` | `kind 'books' \| 'pantry', width 1.6, height 2.2, rotation, seed` | Box width × 0.5. One 0.5-high compartment card of the `books` / `pantry` texture per shelf (seeded u offset). |
| `hearth(x, y, z, opts)` | `width 2.2, height 2.6` (chimney breast top), `lit` (on unless `false`), `embers` (on unless `false`), `pot, intensity 10, distance 9, rotation, seed` | Box (width + 0.3) × 1.0 (local z −0.5…0.5; the body 0.7 deep on the wall, the hearthstone 0.3). Lit: light `0xff8a3a`, flicker 0.5, **day and night**, 0.35 in front of the firebox; `embers` material emissive `{ day 1.3, night 1.9 }` (emissive colour `#ff6a1e`); a flame (2 draw calls); embers emitter (`rate 3`). Unlit: `ash`, nothing else. |
| `counter(x, y, z, opts)` | `style 'bar' \| 'shop', width 2.6, items` (on unless `false`), `rotation, seed` | Box width × 0.76 (z −0.35…0.41). Bar: mugs, bottles, a keg on a cradle (`barrelGeom`); shop: scales, a ledger, jars. |
| `rug(x, y, z, opts)` | `color 'red'` (`RUGS`: red / blue / green), `width 2, length 3, fringe` (on unless `false`), `rotation, seed` | **No collider**, casts no shadow (its materials carry `userData.castShadow = false`). 0.025 high: field + border band + tassels. |
| `staircase(x, y, z, opts)` | `dir 'up' \| 'down', width 1.2, steps 7, height 2.5` (up), `flip` (up: rises to local −X), `rail` (on unless `false`), `rotation, seed` | One box over the footprint: up steps × 0.4 by width + 0.04 (back on local −Z), down (width + 0.2) × (steps × 0.38 + 0.1). Not walkable: it marks a `use` exit (`staircaseFoot`, ObjectCatalog). |
| `wardrobe(x, y, z, opts)` | `kind 'wardrobe' \| 'drawers', width 1.4` (drawers 1.2), `rotation, seed` | Box (width + 0.08) × 0.64 (drawers 0.54). |
| `wallWindow(x, y, z, opts)` | `(x, y, z)` = the wall face at floor height, local +Z into the room; `panes 1` (1–3 casements, 1 wide), `sill 0.9, glow 'daylight' \| 'warm', curtains 'red' \| 'linen' \| 'none', beam` (on unless `false`), `flowers, rotation` | No collider, no light. Panes: `window_inside` with its own emissive colour per glow — daylight `{ day 1.15, night 0.03 }` (`#dcecff`), warm `{ day 0.95, night 1.1 }` (`#ffc070`); `beam`: a black, additive, depth-write-off `light_beam` material (emissive only, no shadow) `{ day 0.32 / 0.36, night 0 }` on two sheets from the opening to the floor and the lit patch — one more program (transparent) on a level that has one. |
| `sacks(x, y, z, opts)` | `count 3` (1–4), `rotation, seed` | Box (min(count, 3) × 0.52 + 0.1) × 0.66. |
| `cathedral`, `spire`, `pavilion`, `arcade`, `villa`, `halo`, `skyCrystal`, `runeCircle`, `lightBeam`, `skyStatue`, `skyBanner`, `planter`, `floatingIsle` `(x, y, z, opts)` | *(2026-10-28, the sky city)* the catalog's defaults ([OBJECT_CATALOG.md](../../specs/OBJECT_CATALOG.md)); `y` the ground (`baseY` over the void); the floating five stand at `opts.y`, else `y + opts.lift` | Each is `needSkyKit(what).build<Type>(this, x, y, z, opts)`: the sky kit's builders (§4.7), which throw while the kit is not loaded. |
| `dispose()` | | Frees factory-owned geometries, materials, depth materials, flame materials, per-instance materials still alive and `extra` textures. It never touches `TextureLibrary` textures. |

The interior furniture (`bed` … `sacks`, [`props/Furniture.js`](../../../src/engine/world/props/Furniture.js),
the catalog's `interior: true` types, [OBJECT_CATALOG.md § Interior](../../specs/OBJECT_CATALOG.md#interior))
shares one convention: `(x, y, z)` is the footprint's centre on the floor (the wall window: the wall
face), local +Z is the front and a wall piece's back is on local −Z. The footprints are mirrored by
`interiorFootprint` in `ObjectCatalog.js` (picking, the 2D map, the level checks) and checked against
the builders by `sandbox/props.html?mode=interior` (`__props.furnitureCheck()`). Their textures are
the library's on-demand furniture set ([pixel.md](pixel.md)); a level without furniture paints none.

Seeding: `factory.rng(kind, x, z, seed)` combines the factory seed, the prop kind, the position and `opts.seed`. The same level therefore produces the same props, and a new `opts.seed` gives a variation. The editor's Place tool rolls a new seed after each placement.

### 4.3 `mergeStatic`: batching props

```js
const merged = factory.mergeStatic(results, { name, maxTriangles, maxExtent, minTriangles, shadowCasters, tags });
scene.add(merged.object);          // and keep every result.object in the scene too
```

This merges the static meshes of many props into one mesh per (material, castShadow, receiveShadow). Library materials are shared, so all walls of one texture become one draw call. The props sandbox lot went from 436 to 212 draw calls with identical visuals (the count includes the shadow pass).

- **Left alone:** meshes with a `ShaderMaterial` (flames, glows), wind materials (`userData.wind`, meaning trunks and foliage), anything under an object flagged `userData.dynamic` (windmill sails, a chest's lid, a waystone's crystal and runes), multi-material meshes, mirrored transforms and meshes not created by this factory.
- `maxTriangles` / `maxExtent` / `minTriangles` cut each material batch into compact pieces with `kdSplit` (big levels: 16 000 triangles / 64 units / 3 000).
- `shadowCasters: { lights, maxTriangles?, maxExtent? }` draws the shadows of opaque, non-alpha-tested batches through `buildShadowCasters` proxies, and those batches stop casting.
- `* mergeStaticSteps(results, opts)` is `mergeStatic` as a step generator (a step per result gathered, per shadow proxy and per batch merged); `mergeStatic` runs it to its end.
- `tags` (a `Map` from a result to any tag; the game's live story groups) changes no batch: the meshes of a tagged result are bucketed and split like any other. Within each batch, and each shadow proxy, the pieces of one tag are merged next to each other (`groupByTag`: the untagged ones first, in their order), and `ranges` reports where — one `TaggedRange` `{ tag, geometry, start, count, attributes: ['position'] }` per tag and batch (these materials place a vertex by its position alone) — for `CollapsibleRanges` ([§5](#5-spatialsplit-and-shadowcasters-big-level-batching)). Without tags (`null` or an empty map) nothing changes and `ranges` is `[]`.
- It returns `{ object, meshes, ranges, dispose() }`. Call it once, after the props are placed at the root or under a common identity parent.

### 4.4 Helpers for custom props

`PropFactory` exposes the helpers its builders use:

| Helper | Description |
| --- | --- |
| `rng(kind, x, z, seed?)` | Deterministic `RNG` (`range`, `int`, `chance`, `pick`, `gaussian`, `shuffle`). |
| `builder(ao?)` | A new `MeshBuilder` bound to the textures, with an optional `ao(x, y, z)` vertex-shade callback. |
| `finish(b, name, x, y, z, rotation)` | Builds the merged meshes into a placed `Group` and tracks the geometries for disposal. |
| `world(group, p)` | A local point as a world `Vector3` (the prop at the root). |
| `boxCollider(group, minX, maxX, minZ, maxZ)`, `localRect(...)` | The world AABB of a local rectangle. |
| `boxColliders(group, minX, maxX, minZ, maxZ, strip = 0.25)` | A local rectangle as colliders that follow it on a prop turned by other than a quarter turn: AABB strips ≤ `strip` wide along world X (≈ 0.18 u over the outline at 45°); otherwise `[boxCollider(…)]`. Houses use it (KNOWN_ISSUES PROP-15: a 45° house's door step lay inside its one AABB); `boxUnion(colliders)` (exported) is their AABB together (the game's and the editor's house footprints). |
| `result(group, parts)` | Assembles a `PropResult` with defaults and `dispose()`. Pass `flames: [fl]` to have their materials freed, and `materials: [m]` for materials the prop owns alone (a per-instance clone, a glow card's `ShaderMaterial`): they are tracked by the factory and freed by the prop's `dispose()` or `factory.dispose()`. Neither key stays on the result. |
| `flame(opts)` | `createFlame` with tracking. |
| `windowMaterial()`, `glassMaterial()` | Library `window` and `lantern_glass` variants with `emissiveIntensity: 0`. |
| `windMaterial(name)`, `foliageMaterial(name, { billboard })`, `decalMaterial(name)` | Cached materials with wind sway, alpha foliage and ground decals. For the first two `name` is a library texture or an `extra` texture; `decalMaterial` only takes an `extra` texture (for example `leaf_litter`, `ash`) and never casts shadows. |
| `rockGeom(b, cx, cy, cz, size, rng, opts)` | Emits an irregular rock into a builder. |
| `track(geometries)`, `extra` | Disposal tracking, and the `PropTextureSet` (`textures(name)`, `material(name, extra)`). |

**`MeshBuilder`** ([`props/MeshBuilder.js`](../../../src/engine/world/props/MeshBuilder.js)) accumulates geometry per material and `build(name, { castShadow = true, receiveShadow = true })` returns `{ group, meshes, geometries }`, one mesh per material.

- **UVs.** In the default `'world'` UV mode a face's UVs are its world size divided by the texture's repeat size, so density stays 16 px/unit on every surface. `'fit'` maps the whole texture across a face (doors, windows, crates).
- **Primitives:** `box(mat, [sx, sy, sz], { at, rot, faces, uv, off, rep, rotUV, color, cutsS, cutsT })`, where `faces` maps `pz / nz / px / nx / py / ny` to `false`, a material or a spec. Also `poly(mat, pts, { uAxis, vAxis, … })`, `quad(mat, pts, uvs, opts)`, `tri(…)`, `lathe(mat, rings, opts)` and `tube(mat, a, b, r0, r1, opts)`.
- **Transform stack:** `push(pos, rot, scale)`, `pushMatrix(m)`, `pop()`, `point(x, y, z)` and `trs(pos, rot, scale)`.
- **State:** `color` (tint), `sway` (number or function; wind weight), `phase`, `center` (billboard pivot) and `tinted(color, fn)`.
- **Wind attributes.** Wind materials get the `aSway` and `aPhase` attributes, and billboard materials also get `aCenter`. The culling bounds are padded (+1.5 for billboards, +0.3 for wind).

**`applyWind(material, { foliage = false, wrap = 0.45, billboard = false })`** patches a Lambert material with world-space sway driven by `uTime`, `uWind` and `uWindStrength`, optional foliage wrap lighting, and camera-facing cards (sun-facing in the shadow pass). It attaches `userData.depthMaterial` (`createWindDepthMaterial`), which is used as `customDepthMaterial` so shadows sway too.

**Flames.** `createFlame({ width = 0.5, height = 0.75, seed, intensity = 1, speed = 1, glow = true, glowSize = 2.6, glowIntensity = 0.55, glowColor = 0xff8a3a })` returns `{ object, flame, glow, materials, geometries }`. The flame is a Y-billboard driven by `uCameraYaw`, quantised to 16 px/unit and stepped at 12 fps. It is alpha-tested (writes depth) and fogged, and only its white core is HDR, so it blooms. The glow card is additive and brightens with `uNight`.

### 4.5 `FlameBatch`: instanced set-piece fire

[`props/FlameBatch.js`](../../../src/engine/world/props/FlameBatch.js) (2026-10-15, the siege package;
[SIEGE_AND_FESTIVAL.md §4](../../design/SIEGE_AND_FESTIVAL.md#4-fire-the-instanced-flame-batch))
draws the fire of the set pieces — the `fire` props and burning houses — and nothing else: campfires,
torches, hearths and candles keep their `createFlame` billboards, so the shipped levels draw and
compile as before.

- **The flames are `Flame.js`'s own.** The batch's shaders use the same fragment bodies
  (`FLAME_BODY`, `GLOW_BODY`, with `fireColors()` as `uFire`), but a flame's base point, width,
  height, seed, intensity and speed are per-instance attributes (`#define`d onto the uniform names),
  so a batched flame and a `createFlame` flame of the same size and seed draw the same pixels, and
  any number of flames share one draw call and one program; their glow cards another. **Sparks**
  (the embers rising off a fire) are a third instanced mesh whose whole flight — start in a disc,
  rise, the wind's drift, cooling from gold to red, twinkle — is computed on the GPU from a seed and
  the time; a fire needs no ember emitter.
- **`FlameSet`** collects a prop's fire while it is built: `add(flame)` (`FlameSpec`: `x, y, z`
  prop-local base, `width`, `height`, `seed?`, `intensity?`, `speed?`, `glow?` — the glow card's
  size × max(width, height), 0 for none —, `glowIntensity?`) and `spark(spray)` (`SparkSpec`: a disc
  `x, y, z`, `spread`, `height`, `count`, `seed?`, `size?` 0.08, `life?` 2.2 s ± 35 %). `build(f)`
  returns a group of at most three instanced meshes (tagged `userData.flameBatch`, no shadows) on the
  factory's three shared materials (`flameMaterials(f)`: `luminati:flameBatch`, `…Glow`,
  `…Sparks`; made once per factory and freed with it).
- **`mergeFlames(factory, results, { name })`** → `{ object, meshes, count, sparks, dispose }` or
  `null` (no batched fire): every result's fire meshes into one flame mesh, one glow mesh and one
  spark mesh — a burning village of a dozen houses and twenty fires is three draw calls. Call it once
  the props are placed (positions relative to each prop root's parent, as `mergeStatic`); the props'
  own fire meshes leave their groups and their geometries are freed. A merged prop whose root is
  hidden (`visible` false: a live story group that went away) has its instances collapsed, checked
  as the batch is drawn; shown again, they come back. The game merges right after `mergeStatic`
  (`World._mergeSteps` → `world.flames`); the editor's preview keeps each prop's own meshes.
- The three materials exist from the build on, so they compile in the level's warm-up, never
  mid-game.
- Since 2026-10-22 the file is also in the season kit's chunk (*The Bells of Evermere*'s braziers
  and forge): the game merges with the set-piece kit's `mergeFlames` or else the season kit's
  (`(setPieceKit() ?? seasonKit())?.mergeFlames`); a level with neither kit has no batched flame.

### 4.6 Bells, the thaw field and the season kit (*The Bells of Evermere*)

Built for [EVERMERE_CAMPAIGN.md](../../contracts/EVERMERE_CAMPAIGN.md) §6.3 and §7.1–§7.2
(2026-10-22). Everything here is opt-in by data: a level without these types, stones, kinds or an
`environment.frost` builds and draws exactly as before.

**Bells.** `makeBell(f, { R, black, temple, segments, omega, kick, name, axis, tint })` (in
`props/Belfry.js`, shared by the belfries, the wayside chime and the bell blank) builds a bell as a
dynamic child (never merged): a western bell with canons or a temple bell (`temple`), its inside
dark (vertex tint), bronze or the black iron (`bellMaterial`). `ring(power)` gives it an impulse
(power clamped to 0.1–2; ≈ 0.45 rad at power 1, `kick`), the swing is damped (≈ 3.5 s), and the
clapper is a free pendulum that strikes the sound bow at once and on the swings that follow (the
shrine's log strikes from the side instead). `bellOf(bell, kind, ring?)` makes the prop's `bell`
result: `{ ring, mouth, kind }` — `mouth` the mouth's centre in world space, kept current while it
swings; `kind` the belfry's kind, `'chime'` or `'bellblank'` (a black bell on another kind than
`hush` keeps its belfry's kind: its caller picks the sound). The caller plays the sound. `World`
collects every result's `bell` with its live story group (`world.bells`: a `Map` from object id to
bell, those whose group is present, a new map each read) and every `warmth` (`world.warmth`); the
story's `toll <id>` and the Hushed King's toll ring them ([GAME.md §3.14](../GAME.md#314-the-frozen-year-the-seasons-and-the-bells)).

**The thaw field** ([`ThawField.js`](../../../src/engine/world/ThawField.js); `thawField`, the
page's one): the running level's frost, written by the game's thaw runtime every frame a ring moves,
read by everyone else. On a level without `environment.frost`: `frozen` false and `at` → 1.

| Member | Meaning |
| --- | --- |
| `frozen` / `active` | The level is frozen (its `frost.until` does not hold) / has a frost at all. |
| `version` | Bumps whenever the field changes (cheap polling). |
| `rings` | `Float32Array` of 4 × `[x, z, r, —]`: 0 the front, 1–3 the patches; a radius < 0 is no ring. |
| `melt` | The level-wide melt, 0 frozen … 1 thawed (a release without a front). |
| `ice` | How much of the level's water is iced, 1 … 0 (the composer's `water` ambience). |
| `front` | The running front `{ x, z, r }`, or null. |
| `inside(x, z, lead = 0)` | How far (u) a point lies inside the thawed area: < 0 frozen, 0 … 0.75 the dithered melt edge, then ≈ 4 u of wet ground, the colour back from `THAW_DEPTH` (8.75) on; a ring smaller than 11.7 u draws its zones in (up to × 6), so a patch's middle is thawed. The wobble (± 1.2 u, `thawWobble(x, z)`) is the thaw patch's own noise in doubles. |
| `at(x, z)` | 0 frozen … 1 thawed (through the melt edge and the wet band: `inside` / 4.75, clamped). |
| `reached(x, z, lead = 0)` | `inside ≥ THAW_REACHED` (0.375: half way through the melt edge). |
| `nearest(x, z, out?)` | The running front's nearest point to (x, z), or null. |
| `onPass(fn)` → unsubscribe; `register(x, z, kind)` → id; `pass(p)`; `reset(active, frozen)` | Points that hear when the front crosses them; a new level (no rings, no points). |

The props that follow it poll `thawField.at(x, z)` at their point in their `update` and switch at
0.5, easing: the windmill's sails, a house's icicles, a ship's pose and collar, the citadel's ice
(`sublimate`) and the Hush Bell's arch, the snow drifts; Old Gullet's holes read it too. None calls `register`: the thaw
runtime registers its own points for its one-shots (trees, roofs, frozen falls, ice chunks:
`src/game/thaw/LevelStates.js`), and nothing listens through `onPass`.

**The season kit** ([`SeasonKit.js`](../../../src/engine/world/SeasonKit.js),
[`SeasonKitParts.js`](../../../src/engine/world/SeasonKitParts.js)) is a chunk of its own, like
the set-piece kit: the four owned types' builders, `houseIcicles`, `buildCrag` and
`buildSeasonRock` (the `ice` and `snow` stones), `mergeFlames`, `buildSeasonTree` and `SEASON_LAND`
(`SEASON_KIT_PARTS`); importing the parts registers the season texture set and the prop textures
(`registerTextureSet`, checked against `SEASON_TEXTURE_NAMES` in `pixel/textures/names.js` and `EVERMERE_PROP_TEXTURE_NAMES` in `pixel/textures/evermereProps.js`) and, through
`props/SeasonTrees.js`, the season trees' textures, the ground sprites and the season tops.
`levelNeedsSeasonKit(level)` is true for an `environment.season` or `frost`, `foliage.cropAreas`,
a `forest.areas` planting an owned tree kind, a legend entry naming a season texture (top, side,
lip or riser), an object of an owned type, a tree of an owned kind, a rock or crag of an owned
stone, or a house with `icicles` (level data is untrusted: any shape). `loadSeasonKit()` imports it
once; `needSeasonKit(what)` hands the builders to the synchronous code and throws while it is not
loaded; `seasonKit()` is the kit or null. Who owns a name: `src/engine/level/Owners.js`
([level.md §1](level.md#1-responsibilities)).

### 4.7 The sky kit (the sky city)

Built for [SKY_CITY.md](../../contracts/SKY_CITY.md) (2026-10-28, a proof of concept: the
128 × 128 level *Aurelis*, [aurelis.md](../../design/levels/aurelis.md); the deviations from the
contract are its §11). Opt-in by data like the season kit: a level without `environment.sky`, a sky
type, a sky texture, a viaduct, a balustrade, a sky awning or a `drop` builds and draws exactly as
before (Emberfall 57 programs, Cinderwatch 63, every shipped file byte for byte).

**The door** ([`SkyKit.js`](../../../src/engine/world/SkyKit.js); static, import-light and
Node-safe). `skyOf(env)` is the one reader of `environment.sky`: the object when it is a plain
object — even `{}`: a **sky level** —, else null; no defaults (each reader applies the contract's
§4.4). `levelNeedsSkyKit(level)` is true for an `environment.sky`, an object of a type `skycity`
owns (`vista` excepted: any level may use it), a legend entry whose `top`, `side`, `lip` or `riser`
is a sky texture, a bridge of `opts.style` `'viaduct'`, a fence of `'balustrade'`, a market stall
whose `opts.cloth` is a sky texture, a waterfall with a finite `drop`, or (since 2026-10-29) a tree
of a sky kind — `SKY_TREE_KINDS`, `OWNED.skycity.treeKinds`: `skycypress` —, also in
`environment.forest.areas`' kinds (level data is untrusted: any shape). `loadSkyKit()` imports the
parts once (a failed load can be tried again; `installSkyKit` returns the table);
`needSkyKit(what)` hands them to the synchronous code (`PropFactory`'s sky methods and line styles,
`LevelObjectBuilder`'s fall into the void) and throws `the sky kit is not loaded (…)` without them;
`skyKit()` is the kit or null.

**The parts** ([`SkyKitParts.js`](../../../src/engine/world/SkyKitParts.js), one chunk: it imports
the owners' modules under `sky/` statically). `assembleSkyKit()` registers, once per page, the sky
texture set (`registerTextureSet(skyTextures, SKY_TEXTURE_NAMES)`,
[pixel.md §4.2](pixel.md#42-the-46-textures-texture_names-contract-order)), the sky tops' colours on
the painted map (`registerTopColors`) and their minimap classes, and returns one frozen table: the
thirteen point builders `(f, x, y, z, opts) → PropResult` (`y` the ground, `baseY` over the void),
the line styles `buildViaduct` / `buildBalustrade` `(f, x0, z0, x1, z1, y, opts)` (`y` the deck
height / the ground at the middle), `buildSkyFall(f, x, z, top, drop, { width, facing, seed, id })`
and the two world step generators ([`src/engine/utils/steps.js`](../../../src/engine/utils/steps.js))
`undersideSteps(tileMap, sky, { textures, big })` and `skySurroundingSteps({ textures, tileMap,
sky, big, level })` — and, since the materials-and-light pass (2026-10-29,
[SKY_CITY.md §13](../../contracts/SKY_CITY.md#13-the-materials-and-light-pass)), `buildSkyTree(f, x,
y, z, opts)` (`PropFactory.tree`'s route for a sky tree kind) and `addSkySheen(tileMap, { dome, sky
})` (the TileMap's sky floors and marble polished: `World.buildSteps` right after the undersides, the
editor's `TerrainPreview._snowPatch`, both before the snow patch). As the chunk runs, `sky/Plants.js`
also registers the sky lawns (`sky_lawn`, `sky_lawn_flowers`) as the TileMap's organic and grass
tops (`registerTops`), their painted-map colours and minimap classes, and the sky ground's sprites
(`registerPropSprites`). The game's `World` loads it at the start of a build, the editor at start.
Rollup puts `sky/Sheen.js` and `sky/CloudSea.js` in a chunk of their own, `Sheen`, shared by
`SkyKitParts` and the floor reflections (below). (The stand-ins the builders worked against, the
contract's §6.9, were removed at integration.)

**Materials** ([`sky/materials.js`](../../../src/engine/world/sky/materials.js)). `skyMaterials(f)`
(a `PropFactory` or a `TextureLibrary`) is a frozen table of 22 library materials, each with **one
fixed `extra`** — `{ vertexColors: true }` (so a builder's `b.mat('sky_…')` is the same material),
plus for the glowing ones their emissive colour and day level — made on first read and cached per
texture library: `marble`, `smooth`, `paving`, `plaza`, `inlay`, `gold`, `goldGlow` (the
architecture's glowing gold), `magicGold` (`sky_gold_glow` in the magic's yellower gold `#ffcc55`,
apart from the architecture's: the look pass, 2026-10-29), `glass`, `window`, `crystal` (the rock's
crystals, a fountain's jets, in world units), `facet` (`sky_crystal_facet`: the floating crystals,
once per facet), `orb` (`sky_crystal` in white-gold), `roof`, `rock`, `lip`, `marbleLip`, `cloth`,
`rune`, `moss`, `flowers`, `cloud`. Every sky builder takes its materials from it and never passes
an `extra` of its own (another `extra` is another material and another batch), so `mergeStatic`
folds the whole city into a few batches per material. `glow(material, kind)` gives the `emissives`
entry at `SKY_GLOW`'s levels (`{ day, night }`: glass 1.0 / 1.35, window 0.5 / 1.3, gold
0.7 / 1.45, crystal 1.4 / 1.25, rune 1.6 / 1.45, orb 0.9 / 1.45, magic 1.2 / 1.45 — since the look
pass the magic is light by day: its lines and cores run over the bloom threshold, while the
architecture's gold stays under it and reads as metal). Programs: the opaque ones share the
library's textured Lambert, the glowing ones its emissive-map variant (`magicGold` and `facet`
too), the cut-outs (moss, flowers, cloud) its alpha-test variant; `rune` (alpha test and an
emissive map) is the one new combination. `FLOWER_TINTS` and `FLOWER_SPLIT` (0.3125: where
`sky_flowers`' leaves end and its blooms begin) tint the planters' blooms only (since 2026-10-29
`red` a coral, `green` a pale yellow-olive greenery). Since the materials-and-light pass nine of the
materials wear the **sky sheen** as they are made (`SHEEN_OF`): `gold` (the kind `gold`), `goldGlow`
and `magicGold` (`glow`: the gold's metal keeping half of its paint), `marble` and `marbleLip`
(`marble`), `smooth` (`polished`), `paving`, `plaza` and `inlay` (`floor`) — the sheen's stone and
metal program keys on the textured Lambert program, the metal's on its emissive-map variant (three
programs; the TileMap's stone with the snow patch a fourth); the halos' and the gilded lanterns'
clones of `goldGlow` keep the plain program.

| Module | What it builds | Draw calls, materials, programs |
| --- | --- | --- |
| `sky/Islands.js` `undersideSteps` | Under every 4-connected land region of a sky level, a **faceted heightfield** of shard rock on the cells' corners (the look pass, 2026-10-29; stepped inverted terrain before): a depth below `baseY` that grows ≈ `underside.scale` (1.4) units per unit inward, softly capped at `max` (40), modulated by lobes, radial fins and a central drop that sharpens the tip, broken into big planar facets (a tilted plane per cell of a periodic Voronoi, `facets` 7 cells apart: the painting's shard planes) and ending in pendants and long, narrow downward spikes with thin stalactites. Flat-shaded per triangle, the shading normals bent toward the horizontal (`bend` 0.8: a facet facing down and out is lit like the cliff it reads as, never dark); `sky_rock` projected along each facet's own horizontal direction (world v = y / 4: the shards stay upright on every facet); vertex colours by facet and fin — warm toward the morning sun, lavender elsewhere, crevices darker, ridges and spikes lighter, a lift toward the bottom (`lift` 0.3: the clouds' bounce). Down-facing parts are never seen. On the map it starts exactly at the TileMap's `baseY`: a rim cell is a fan whose void-facing edges carry the TileMap's own four sub-columns per unit, in the rim faces' colours and normals — watertight and seamless. Hanging moss and roots from the grassy rims only (`underside.moss`), glowing crystal clusters set into the facets (`underside.crystals`, returned in `emissives`). Seeded from the TileMap's seed and `underside.seed`; time-sliced. `islandUndersideSteps(spec)` is the same core for any land mask (the islets use it). | One mesh per material for the whole map, so 3 draw calls in every view: the rock in the TileMap's own `sky_rock` terrain material (its program), `moss`, `crystal`. No shadow casting; box-culled on big levels. Aurelis: ≈ 37 k triangles (92 786 stepped). |
| `sky/FloatingIsles.js` `buildFloatingIsle` | A small floating island, decor only (no collider, never walkable): a ragged lawn with grass hanging from its brim on the islands' core at a fine grid — a faceted inverted cone of shard rock (planar facets, spikes, stalactites) under vertical rim walls, a moss band just under the lawn —, and by kind a tree and bushes (`grass`), cypresses, flowers and an urn (`garden`), a tiny rotunda (`shrine`), broken columns (`ruin`) or a great crystal cluster (`crystal`). At `opts.y`, else the ground + `lift`. | 3 meshes (rock, the lawn — since 2026-10-29 the sky kit's olive `sky_meadow`, its plants tinted by `Plants.js`'s `ISLET_TINTS`, before the library's `grass` —, one accent: smooth marble or crystal), a 4th with `fall` (the kit's `buildSkyFall`, bobbing with it); no shadows. `bob` > 0: one `userData.dynamic` group bobbing on a seeded phase; `bob` 0: static, merged with the level. |
| `sky/CloudSea.js`, `sky/SkyScenery.js` `skySurroundingSteps` | What a sky level has instead of a forest border and outer ground. **The cloud sea**: one camera-following 900 u plane at the top of an 8 u slab (`clouds.y`, −26) whose fragment shader marches the view ray through a world-space cumulus height field (5–20 adaptive steps and a secant refinement, two self-shadow samples, the islands' shadows from a land mask projected along the light), in 6 posterised bands with ordered dither, coloured from `clouds.color` / `shade` under the sky's light and the sun's — since the look pass (2026-10-29) a high-key sea: the shade bands lifted (0.8 / 0.95 / 1.14 × the shade), the lit whites × (1.3, 1.28, 1.25) by day, held under the bloom's knee (luminance ≤ 1.0, the sun-facing rim ≤ 1.03: the display's white comes from the tone curve, so no veil) and taking 0.7 of the haze, the islands' shadow on the clouds a soft lavender (`uMaskK` 0.4), the shade the sky's deep blue by night; since the materials-and-light pass the painting's ramp by day — the shade the level's own hue (the sky's light a fifth of it), the hollows 0.68 / 0.8 × the shade, the shade band × 1.25 (it keeps the 210–225 band at the day exposure of ≈ 1.43), a rose half light, the lit whites × (1.3, 1.28, 1.22) × a warm tint (1, 0.968, 0.898) that the grade's cool highlight lift takes back on screen — since its third round, by day, the shade warmed × (1.06, 1, 0.92), the hollows' lighter band × 0.92 (0.8) and the shade band × 1.37 (1.25), the lit tops held at a luminance of 0.95 (the clouds' tone bands ΔE 3.18 → 2.67, their shares' mismatch 0.19 → 0.11; 0.9 since the gilding pass, 2026-11-04: with the grade's highlight lift × 1.3, 0.95 put 44 % of the clouds at L ≥ 240 against the painting's 30 %, [SKY_CITY.md §14.3](../../contracts/SKY_CITY.md#143-the-interfaces-it-added)) —, and `skCloudBand(k, sky)`: a bank's or a wisp's crown high over the sea periwinkle-shaded under a high sun; every change mixed back by night —, hazed by `sky.haze` × the scene fog and faded to the fog colour from 300 to 390 view depth (no march past 392); opaque and depth-writing, drawn after the city and before the sky dome (`renderOrder` 5e5), never frustum-culled; the wind's drift integrated on the CPU (`update`). **Banks**: one merged mesh of noise-displaced puffs — collars where island tips pierce the sea, mounds where falls land, towers in the void, collars round the distant islands and the peaks, and since the look pass great cumulus heaps high over the islands (`heapPuffs`: crowns `baseY` + 60…120, 80–200 u beyond the map's edge in the six slots `HEAP_SLOTS` on the flanks of the view north — the east ones nearer north, so the morning sun lights the face the city sees —, ≤ 6 at cover 0.6; puff normals blended toward the heap's outline, the shade lifted toward lavender-white; Aurelis has 6) and cumulus towers at the islands' height (`cumulusPuffs`: crowns `baseY` + 10…40, 40–210 u beyond the map's edge to the north and on the flanks, ≤ 17 at cover 0.6), clear of the heaps, the distant islands and the peaks; neither stands behind a cathedral as the views from the south see it (a wedge) or as the level's opened views do (its vistas pitched ≤ 25° and the title camera) — derived from the level, no field of its own; a puff buried in its neighbours drops its triangles. **Wisps**: one instanced batch of billboards drifting on lanes clear of the land (≤ 44 through the void, ≤ 14 at the islands' height and above round the outer rims; transparent, `renderOrder` 35). **The distant world**: one flat-shaded, vertex-coloured mesh — `sky.islands` (24 sides: with spires a white marble terrace out to a thin dark rim of cypress and a white lip under a gold coping, a wild one a muted lawn; a jagged cone of warm rock shards with spikes, given an upright shard grain and a warm rim light by the shader; white halls; shafted spires with a gold band, a broad gold collar and glinting gold needles; threads of falls) and `sky.peaks` (snowy, 24 sides, rising from the sea), lit warm where the sun falls with a lavender shade and the clouds' white bounce underneath, bluer with distance. Seeded from the level's name; the lists capped at 32 / 12. | 4 draw calls and 4 programs (`luminati:sky-cloud-sea`, `-cloud-bank`, `-cloud-wisp`, `luminati:sky-distant`), none in the shadow pass, no light. A 256² half-float noise texture made once per page; the land mask (R8, a texel a tile) freed with the world. The sea's GPU cost ≈ 0.6–1.0 ms at 1280 × 720 in a view mostly of void (the package's measurement, [PERFORMANCE.md §2.10](../PERFORMANCE.md#210-aurelis-the-sky-city-128--128)). |
| `sky/Gothic.js`, `sky/Cathedral.js`, `sky/Spires.js` | `Gothic.js`: the shared helpers — arches and archivolts, lancets, the rose window, finials, pinnacles, needle spires, turrets, buttresses, gables, roofs — that emit into a `MeshBuilder` in its current transform (stable exports; additive changes only, but for the gilding pass's below; every spire helper ends its tip exactly at its `top`). The look pass (2026-10-29) added options, each off by default: `needleSpire` `curve` (the needle's concavity, 1.65), `gild` (a gilded tip that long, at most 70 % of the facets, with a collar band), `bandH` and `bandMat` (the material of **one** band — the gilded tip's collar, else the highest; the others gold metal: glowing gold on every band read as rows of lit dashes at night); `turret` `curve`, `pipes`, `gild`, `bandH`, `bandMat`, `ringH`; `pinnacle` `orb`, `gablets` (and `gild`, which the gilding pass removed: every pinnacle's needle is gilded); `finial` `orb`; `buttress` `pipe` (gold piping); and `lancet`'s gold line became 0.05 u (0.035). The gilding pass (2026-11-04 – 05, [SKY_CITY.md §14.3](../../contracts/SKY_CITY.md#143-the-interfaces-it-added)) changed what some options draw: `needleSpire`'s and `turret`'s `gild` gilds 1.8 × the length asked (still at most 70 % of the needle) and their `bandH` 1.5 × it (`NEEDLE_GOLD`); `goldRing`'s `h` and `turret`'s `ringH` 1.6 × (`RING_GROW`, at least `GOLD_EDGE.min`). It added `lancet` `sillOut`, `gablePanel` `rake`, `goldRing` `anchor` and `ringWall`'s `lancets.gold`, and every needle's pale gold ribs (`needleRibs`, `NEEDLE_RIB`). `buildCathedral`: a cross plan turned broadside to the camera — the nave along local X (aisles, buttress piers, flying buttresses, clerestory), the entrance arm toward +Z with the great portal (gold-lined archivolts, gold doors, a glowing star in the tympanum, steps) and the rose window between twin towers, the choir arm and apse toward −Z, a crossing lantern and the central needle spire whose tip is **exactly** at local `(0, height, 0)` for every catalog plan (halos and beams stand on it); `spires` (≤ 32) secondary spires in pairs — since the look pass a forest of needles over a low body: the eaves at 0.22 × `height` (at least 9, at most 0.36 × it), the aisles' at 0.58 × that, the lantern's top at about half the height, the twin towers' tips at 0.79 × it, the secondary spires' tips spread over 0.45–0.92 × it (short pairs in front, tall ones behind; needles ≈ 15–25 : 1), every needle with a gilded tip and gold bands, gold piping up the front's piers, gold crockets up the lantern's shafts (pinnacles are extra); `roof` slate, marble or gold. `buildSpire`: `spire` (a narrow plinth, 1.15 × `radius`; its needle from 0.45 × the height: at a radius of 0.6–0.8 and 18–40 tall it reads as a needle), `belltower`, `observatory` (a gold dome with a glowing oculus), `obelisk` (rune columns, gold piping up its arrises), the apex exactly at `(0, height, 0)`. `cathedralPlan`, `cathedralFootprint` and `spireFootprint` are pure and Node-safe (the level tools mirror their numbers). | One builder a prop, merged into the level's batches; no new program. The default cathedral (22 × 18 × 26, 8 spires, slate): ≈ 29.7 k triangles on 6 materials (5 with a marble roof), 14 colliders (8 boxes — strips when turned off a quarter turn — and 6 circles), 4 walk rects (the steps and the porch up to the doors), 2 portal light descriptors (`nightOnly`, `#ffd9a0`, 9, 10), ≈ 20 ms in one call; Aurelis's (22 × 18 × 56, 32 spires, marble) ≈ 48.2 k triangles, 18 colliders, ≈ 30 ms. A spire of height 16: ≈ 0.6 k (obelisk) to ≈ 4 k (observatory; the slender `spire` ≈ 3.8 k) triangles, one collider, no light. |
| `sky/Civic.js`, `sky/Decor.js` | `buildArcade`: `colonnade` (a stylobate one walks on, fluted columns, an entablature under a roof terrace), `arcade` (pointed arches on colonnettes under pinnacles), `gate` (one grand pointed archway between pylons, taller when its arch needs it). `buildPavilion`: `rotunda` and `gazebo` (walkable floors, column colliders), `shrine` (a golden-glowing niche). `buildVilla`: `tower`, `hall`, `domed` (warm windows; a hall's blue glass). Their `height` is the eaves'; domes, roofs and finials rise above it. `buildBalustrade` (fence style `balustrade`: plinth, vase balusters, gold-capped posts; `buildFence`'s colliders piece for piece), `buildSkyStatue` (a robed figure on its plinth: `orb`, `staff`, `prayer`), `buildSkyBanner` (`pole`, `pair`, `wall`; blue on `sky_cloth`, white or gold silk), `buildPlanter` (`box`, `round`, `urn`, `fountain` with glowing crystal jets; flower cards with the leaves untinted and the blooms in `FLOWER_TINTS`). | One builder a prop, merged; 12 sky materials and the library's `dirt`; no light descriptor, nothing animated. Unmerged: an orb statue's additive glow card (`createGlowMaterial`: the flame glow's program). From 254 triangles (a box planter) to ≈ 7 400 (an arcade) at the catalog's defaults; a balustrade ≈ 122 a unit. |
| `sky/Viaduct.js`, `sky/SkyFall.js` | `buildViaduct` (bridge style `viaduct`): a paving deck with a gold inlay line, cornice and dentils; balustrades with gilt finials; slim gold lamp posts (from 6 u long); round arches with gold archivolts and keystones; piers hanging `opts.piers` (≈ 9) below the deck, ending in inverted spires with glowing gold rings over the void; abutments at the rims. `piers` < 2.5: a beam with short drops; < 1.5: the slab alone (a footbridge). Its walk rects and rail colliders are **exactly** `buildBridge`'s (the same expressions from the same placement), each rect `ground: 'stone'`. `buildSkyFall` (waterfall `drop`): one curtain from the water surface `top` at the lip — 0.3 back over the water, an outward arc, then `drop` units down, flaring and bowing out —, its streaks riding the water's time of flight (they accelerate and never shear), a pale white-blue body × `BRIGHT` (1.1) of the terrain's light (white water scatters; under the bloom's knee) — since 2026-10-29 a white body, a touch warm, with lavender-blue strands (`COLORS`), × 0.9 under the tone curve's shoulder, the light's hue neutralised 0.7 by day —, whole for 70 % of its drop (`DISSOLVE_AT`), then dissolving into mist over its lower ≈ 30 % (no hard edge, no pool, no splash). | The viaduct: one builder, merged (paving, smooth, marble, gold, goldGlow, glass), no dynamic mesh, at most 2 light descriptors (`nightOnly`, from 10 u long); ≈ 10 300 triangles for 26 u at width 4 and piers 9. A fall: one unmerged mesh (one draw call, no shadow) and one program for every fall (`luminati:sky-fall`: the water's lighting maths, shadowed, fogged, transparent and depth-writing, `renderOrder` `WATER + 1`), one `mist` emitter over its dissolve's lower part (≈ 0.76 of the drop to the foot: the foot's spray, as wide as the curtain; a fall under 12 u a small one; the preset with overrides: no program; 1–3 emitters before the look pass). |
| `sky/Magic.js` | `buildHalo`: `ring` (a band and hairlines round which a dial of notches and gems turns), `gyre` (an armillary: three rings on three axes round a crystal core), `crown` (gold lancets with crystal gems). `buildSkyCrystal`: `obelisk` (a faceted bipyramid with gold bands, bobbing and turning), `pendant` (point down on a still chain, anchored at its top), `cluster` — the crystals wear `facet` once per facet (`spindle`: a pale facet with a white core line); with `spin` 0 a crystal neither turns nor bobs. `buildRuneCircle`: `sigil` (`sky_rune` on counter-rotating annuli; above radius 4.5 a ring of rune medallions, so the runes keep their pixel size), `ring`, `star`; a circle within 0.5 u of the ground under it (however placed) is a floor circle — a thinner relief, a gentler aura by day, its still frame the architecture's `goldGlow`, its turning strokes `magicGold` —, a hovering one `magicGold` all through; either way its gold's albedo tinted toward the magic's yellow (× (0.95, 1.35, 1.0)). `buildLightBeam`: an opaque, depth-writing pixel core (sharp in the depth of field) and an additive glow; `white` (the painting's column of light: a core (2.2, 2.3, 2.6) in a blue glow), `gold`, `blue`. `tilt` and `spin` turn them, on wrapped angles from seeded phases. Since the look pass (2026-10-29) the magic is light by day: the halos' white-gold lines (emissive (1, 0.86, 0.58) × day 2.2 / night 1.4), the circles' glyphs (1.6), `magicGold` (1.2) and the crystals (1.4) run over the bloom threshold, so their cores turn white-hot through the sky level's tone curve while the bloom and the auras keep the hue round them. | What never moves is in the prop's static builder (merged, no shadow); what turns is a builder of its own in a `userData.dynamic` group. Unmerged draw calls a prop: a ring 1, a gyre 3, a crown 2, an obelisk or cluster 3 (its glow card bobs with it), a pendant 2, a circle 2 — each 0 with `spin` 0, when a crystal neither turns nor bobs —, a beam 2; every aura and still glow card of the level in one batch (Aurelis: the magic's calls at the widest vistas 50–54 → 25–26). Materials: the shared `goldGlow`, `magicGold` (`#ffcc55`), `facet`, `crystal`, `rune`; the halos' white-gold (`luminati:sky-halo`, one clone of `goldGlow` a texture library: its program); the soft glows' material (`luminati:sky-glow`: one `MeshBasicMaterial` per texture library running the glow's shaders, its values in vertex attributes, one program) and the beam's two quads (`luminati:sky-beam`, opaque and additive): 3 new programs. An obelisk taller than 6 u returns one light descriptor (`#a8dcff`, 1.1, day and night). Nothing casts a shadow. The glows' blending (`screenBlendSwitch`, since 2026-10-29): `CustomBlending` on every target, the colour added on a render target and screened on the bare canvas, the destination's alpha kept (Zero / One), so a glow over a floor leaves the floor reflections' mask as it is. |
| `sky/Sheen.js` (*2026-10-29*) | The **sky sheen** ([SKY_CITY.md §13.3](../../contracts/SKY_CITY.md#133-the-interfaces-it-added)): an `onBeforeCompile` patch chained onto a Lambert material's own, before the snow patch — a normalised sun lobe and a Fresnel reflection of a procedural environment from live uniforms (the bound dome's zenith and horizon, the sun, the night, the level's cloud colour, the city's and the cloud sea's whites computed per upload), in five kinds (`SHEEN_KINDS`: `gold`, `glow`, `marble`, `polished`, `floor`). The gold (`SH_METAL`): a warm banded studio, a view key light, the lamps' sheen, painted glints, the polish mask, a footprint cap on its exponents, glints held at luminance 0.7, and since the pass's third round a sub-pixel fallback (`sub`: where a texel of its normal map is under a pixel, from 1 texel per pixel, whole at 1.4, the studio one level and more of the painted gold kept, so a far or thin trim stops aliasing). The stone: a hue mask that makes the gold texels metal, a rosy wrap on marble and since the third round a sheen of the sun over the marble's sunlit faces (`lit`), the floors' reflectivity mask in the scene target's alpha while `SHEEN_MASK` is on. Per-material uniforms `uShA` … `uShG` (`uShG`, the third round's: a metal's `sub`, a stone's `lit`). Since the gilding pass (2026-11-04 – 05, [SKY_CITY.md §14.3](../../contracts/SKY_CITY.md#143-the-interfaces-it-added)) the gold's sun light is two GGX lobes — a coat (α 0.08) on its bright rows, a body (α 0.3, × 0.15) on all of it, widened by the footprint and the curvature — with a band profile (the crown × 1.4, the lip × 1.3, on rims of 2.5 px and more), the rims' glints into HDR (kneed to 2.2: a polished rim may bloom), a brighter, bluer studio (the painting's hue, ≈ 32°) and a luminance shoulder (0.55 → 0.78); `uShH` / `uShI` carry `SheenSpec.lobes` / `profile`; the stone's gold texels keep the old tint (`INLAY_TINT`); and while `SHEEN_MASK` is on the gold writes its mark, `GOLD_MARK` (5), into the scene alpha (the metal programs and the stone's gold texels off the floors' up-facing faces; opaque materials only). Exports `SHEEN_KEY`, `GOLD_MARK`, `SHEEN_KINDS`, `SHEEN_FLOOR_ENV`, `SHEEN_ENV_UNIFORMS`, `SHEEN_ENV_GLSL`, `SHEEN_MASK`, `bindSheenDome`, `addSheen`, `sheenOf`, `addSkySheen` (the parts table's hook for the TileMap's `sky_paving` / `sky_plaza` / `sky_inlay` — `floor` — and `sky_marble` / `sky_marble_lip` — `marble`). | No draw call or material added; program keys `<key>\|luminati:sky-sheen` (stone) and `…:metal` (gold): four programs on Aurelis (the same four since the gilding pass). GPU at 1600 × 900 on the GTX 1060 0.30–0.38 ms at its boost clock since the third round (0.27–0.34 after the second; 0.53–0.78 in the final QA's slow harness-clock run), 10–11 % of the scene pass; the gilding's metal 0.041–0.117 ms by stripping, +0.016 … +0.066 over the gilded geometry's under the old metal (its QA, boost clock). |
| `sky/GoldTrim.js` (*2026-11-04*, the gilding pass; in the kit's chunk, imported by the builders) | The gold helpers ([SKY_CITY.md §14.3](../../contracts/SKY_CITY.md#143-the-interfaces-it-added)): `goldStrip` (a quad between two long edges), `goldPath` (a band of width w outward of a polyline, mitred; edge and inner faces, cut ends), `goldBar` (a box trim, its long faces rim strips), `goldBand` (a band round a shaft, a flat top into it), built from `b.quad` with per-corner normals: every long edge's normal tilted 40° toward its side (a half-round moulding), every vertex on one texel row (`GOLD_MID_V` 0.65625, `GOLD_GLOW_V` 0.84375, `GOLD_PALE_V` 0.90625), u along the length at 16 texels a unit. `GOLD_EDGE` `{ outline: 0.2, line: 0.13, min: 0.09, round: 40 }`: width classes picked per call site, never a multiplier. | No material, texture, program or random draw: the trims land in the `sky_gold` / `sky_gold_glow` batches; 4 vertices a strip, a path segment or a bar face, 8 a band segment (`goldRing`'s count). |
| `sky/FloorReflections.js` (*2026-10-29*; a chunk of its own, imported by `Game._buildLevel`, not by the kit) | The **floor reflections**, PostFX's scene stage on a sky level ([render.md §3.3](render.md#33-methods-and-getters)): a ½-res march of one ray per 1/16-u floor texel where a texel is at least 3 px on screen and, since the pass's third round, from each pixel's own point on the far floor (`farTexel`; the view ray mirrored about world up, steps by the ray's length on screen, no jitter, bisection, re-entry hits, no hit on a flat thing lying on the floor, footprint taps) and a full-res composite (the far floor read bilinearly; a near texel's coherence filter over its neighbours along the ray and across it with a tent, `along` / `across`; the hit in place of the sheen's environment `shFloorEnv`, the steep play camera's dark reflections × 2.5 where the image is five texels wide, `steepWidth`; the darken cap on luminance, the floor's own fog), reading the floors' reflectivity from the scene target's alpha; `setWater(water)` adds the pools' mask, a second draw of the water's surface in the stage's scene pass that adds 32 to the alpha (a pool from 9, 1 … 9 nothing reflects; the pool's reflectivity computed in the composite). Since the gilding pass two terms in the composite, inside the city's box (`setCity`) and off floors, pools and up-facing surfaces: the carved marble's **crease** (the depth's change of slope on 16 reads, `crease`) and the gold's warm **bounce** (`GoldBounce.js`, keyed on the gold's mark, 5, in the scene alpha; by day; the gold's own MSAA edge spared); `strip({ crease, bounce })` recompiles the composite without a term (a measurement hook); debug views 5 and 6. `REFLECT_DEFAULTS` live in `settings`. | +1 scene draw call where the water shows (the pools' mask), 3 programs (`luminati:sky-reflect-march`, `-composite`, `-pools`), a ½-res and a full-res RGBA16F target (≈ 14 MB at 1600 × 900, freed by `release()`); 0.32–0.65 ms at the boost clock (0.32–0.55 after the second round). Since the gilding pass 5 programs (+ the bounce's key and blur), two more R8 ½-res targets (≈ 0.7 MB), the march target linear-filtered; +0.14 … +0.23 ms at the boost clock, 0.51–0.78 ms in seven views (the gilding's QA, three alternations, `timingsMin`). |
| `sky/Street.js` (*2026-11-05*, the street furniture; in the kit's chunk) | PropFactory's routes for `opts.style: 'gilded'` ([SKY_CITY.md §15](../../contracts/SKY_CITY.md#15-the-street-furniture)): `buildSkyLamppost` — a stepped marble plinth with a gold course, a white column ringed in gold, a gold cup and a lantern of the cathedral's portal lamps' shape (lit glass panes — `lampGlass`, one clone of `goldGlow` per texture library in the light's warm white at the iron lamppost's glass's night level, 2.4 — in a cage of four gold bars with a gold mullion a face, under a gold pyramid and finial), one steady warm-white night light (`#ffd9a0`, 10, 9.5) and the iron lamppost's circle collider (0.26) —; `buildSkySignpost` — a square marble post under a gold capital, the compass star (`starGlyph`, glowing) in a gold ring and a gold finial, 1–3 arrow plaques (polished marble faced with a royal-blue enamel field — the polished marble tinted to the banners' blue —, framed by a `goldPath`, a line of glowing gold glyph strokes, a gold strap at the post), the wooden signpost's collider (0.22) and interaction. Both take every material from `skyMaterials` (smooth, marble, gold, goldGlow): no material, texture, program or draw call of their own. |
| `sky/GoldBounce.js` (*2026-11-04*, the gilding pass; in the floor reflections' chunk) | The gold's warm bounce, driven by the stage ([SKY_CITY.md §14.3](../../contracts/SKY_CITY.md#143-the-interfaces-it-added)): a ½-res key (each 2 × 2 block's mean of `bnGold(alpha)`, the gold's mark share where the pixel is warm) and a separable 5-tap blur; the composite tints the marble beside the gold by it (`GOLD_KEY_GLSL`: `bnShare`, `bnGold`). `GoldBounce`: `constructor({ uRes })`, `setSize`, `size`, `render(renderer, sceneTarget, sigma)`, `warmup`, `release`, `dispose`; `BOUNCE_BLOCK` 2. | 2 programs (`luminati:sky-bounce-key`, `-blur`), compiled by the stage's `warmup`; two R8 targets at ½ resolution (+0.69 MB at 1600 × 900); 0.065–0.101 ms at the boost clock by stripping (the gilding's QA); its passes skipped while the bounce's day weight is 0. |
| `sky/Plants.js` (*2026-10-29*) | The sky city's own plants on an olive palette: `buildSkyTree` — the tree kind `skycypress`, the arid cypress's form slimmer and pointed (a lathe shell round a short trunk, round(12 + 2.6 H) flame cards in a golden-angle spiral, a tip card on the axis), its cards' normals radial (`CARD_NORMAL`: the sun lights one flank at any hour), one circle collider; `ISLET_LAWN` (`sky_meadow`) and `ISLET_TINTS` for the islets; `SKY_SPRITE_KINDS` (the library's tufts, tall grass, bush, fern and four flowers repainted index by index on olive ramps and a coral); and, as the chunk runs, the sky lawns' registration (organic and grass tops, map colours, minimap classes) and the sprites'. | The library's wind bark and foliage materials (`sky_cypress`, `sky_cypress_leaves`: the same programs as every tree), merged like every tree; no program added. Aurelis's 41 cypresses: 3 merged meshes, 6,214 triangles. |

The props follow the factory's conventions (§4.4): static parts in one `f.builder()` a prop and
`f.finish(…)`, colliders in world space after it, glow as emissives (never a THREE light), what
moves in a `userData.dynamic` group animated in `update(dt)`, everything from `f.rng(kind, x, z,
opts.seed)` / `hash2` / `fbm2`, every option read as untrusted data (`optNum`, kind lists by
`includes`). The game's side — the kit's wait, the undersides after the terrain, the surroundings
in place of the outer ground, the falls' roar at their lips — is in §6.

---

## 5. `SpatialSplit` and `ShadowCasters` (big-level batching)

The game uses these helpers when either side of a level exceeds 64 tiles (the static `World.isBigLevel(level)`). The budgets are the exported constant `BIG_LEVEL_BATCHING` in [`src/game/World.js`](../../../src/game/World.js), documented in [PERFORMANCE.md](../PERFORMANCE.md). The editor's 3D preview uses `buildShadowCasters` and `isProxyCaster` for its own big-level batching (`TerrainPreview`, `ObjectPreview`) and `makeShadowOnly` for sprite shadow quads on every level (`ActorPreview`).

| Function | Description |
| --- | --- |
| `kdSplit(items, { x, z, weight = () => 1, maxWeight = Infinity, maxExtent = Infinity, minWeight = 0 })` → `T[][]` | Deterministic k-d partition. A group heavier than `maxWeight`, or spanning more than `maxExtent` world units while heavier than `minWeight`, is halved at the weighted median along its longer axis, recursively. A single item heavier than `maxWeight` forms its own group. With no limits the result is one group with every item, in input order. `* kdSplitSteps(items, opts)` is the same as a step generator (a step after the setup, per group halved and per group finished); each halving orders its items by (position, index) with `sortByKey(idx, key)` — a comparator-free quicksort over typed arrays, exactly `idx.slice().sort((a, b) => key[a] - key[b] \|\| a - b)` (NaN keys take that sort), ≈ 2× faster (a 29 000-tuft foliage field: one 25 ms step became steps of ≤ 4 ms). |
| `triangleCount(geometry)` | Triangles of an indexed or non-indexed geometry. |
| `cullByBox(mesh, { pad = 0, only = null })` | Frustum-culls a **static** mesh by its world bounding box instead of the bounding sphere, which stays "visible" far outside the tilted camera's view for flat, wide batches. `only(frustum)` restricts which frustums may draw it. The box is cached: the mesh must not move. |
| `buildShadowCasters(pieces, { lights, maxTriangles = 64000, maxExtent = 48, name = 'shadowCasters' })` → `{ object, meshes, ranges, dispose }` (step generator: `* shadowCasterSteps`, a step per proxy) | `pieces` are `{ geometry, side?, tag? }` in world space. It merges their positions and index only into shadow-only proxies, grouped by face side (and indexed or not) and split with `kdSplit`. Their material is a `MeshBasicMaterial` with `colorWrite: false, depthWrite: false`, and `cullByBox` with `only: isShadowFrustum` keeps them out of the colour pass. The input geometries are neither modified nor kept. Tagged pieces are merged next to each other within each proxy (the split is the same) and reported in `ranges` (`position`); `[]` without tags. |
| `groupByTag(items, tagOf)` → `T[]` | Stable reorder: the untagged items (`null` / `undefined`) first in their order, then each tag's, tags in order of first appearance. Without tags the same order. |
| `taggedRanges(geometry, counts, tags, attributes)` → `TaggedRange[]` | The vertex ranges of a geometry merged from pieces of `counts[k]` vertices tagged `tags[k]` (`mergeGeometries` appends in order): consecutive pieces of one tag form one range. `attributes` lists what places a vertex (names the geometry lacks are dropped). |
| `new CollapsibleRanges()` · `add(ranges)` · `setHidden(tag, hidden, { upload = true })` → vertices written · `isHidden(tag)` · `info(tag)` → `{ ranges, vertices }` · `clear()` | Hides and shows a tag's ranges without touching a mesh, material or draw call. `add` saves a copy of each range's values (a range of an already hidden tag is collapsed at once). Hiding writes every vertex of each range onto the range's first vertex in its `attributes`, so all its triangles are degenerate — in every pass that draws the geometry, the shadow pass included; showing copies the saved values back. Each write marks only the range for upload (`addUpdateRange` + `needsUpdate`); `upload: false` (a geometry not on the GPU yet) leaves the first upload to send the whole array. The collapsed point is one of the range's vertices, so the bounding sphere / box and a `cullByBox` box stay valid. Used by the game's `World.storyRanges` ([GAME.md §4.9](../GAME.md#49-live-story-groups-in-the-levels-batches)). |
| `isProxyCaster(mesh)` | True for a casting, non-instanced, single-material mesh (not a `ShaderMaterial`) without a custom depth material, alpha-tested map, displacement, alpha-to-coverage or shadow clipping. |
| `makeShadowOnly(mesh, lights)` | Lets any mesh render only in the shadow passes of `lights`. The game uses it for sprite shadow quads on big levels. |
| `isShadowFrustum(lights, frustum)` | True when `frustum` is one of the lights' shadow frustums. |
| `primeShadowPrograms(root, { lights })` → `{ object, count, dispose }` | Every level, not only big ones (KNOWN_ISSUES REN-13). `compileAsync` builds main-pass programs only; three.js builds a caster's **depth** program the first time a caster of its kind is drawn into the shadow map, i.e. when one first comes within the sun's shadow frustum. This groups the casters under `root` (skinned and batched meshes left out) by depth-program variant — the `customDepthMaterial` (per mesh material, as three.js copies map / alpha test / side into it), else the material itself when it gets its own depth material (map or alpha map with alpha test, displacement, alpha-to-coverage, shadow clipping), else the face side; plus the object kind (mesh, instanced with or without instance colours, points, lines) and the geometry's attribute names — and makes one proxy per variant: the caster with the smallest geometry, sharing its geometry, material(s) and custom depth material (an instanced caster as a one-instance copy), 1000 units below the world, drawn by the shadow pass of `lights` whatever the frustum and by no other pass. `count` is the number of proxies. Add `object` to the scene for the frames that draw the shadow map once, then `dispose()` (it frees only the proxies' own instance buffers): the programs stay, held by the real casters' depth materials. The game does this during its warm-up frames (`Game._primeShadows`, [GAME.md](../GAME.md)). |

Shadow-only meshes rely on three.js r16x+ routing frustum culling through `Object3D.intersectsFrustum(frustum)`.

---

## 6. How the game wires a level's world

[`World.build`](../../../src/game/World.js) (see [GAME.md](../GAME.md)) runs these steps:

```mermaid
flowchart TB
  L["normalised level"] --> T["buildLevelTerrain(level, { chunkSize: big ? 32 : 64, deferShore: true })"]
  T --> TC["big: terrain shadow proxies + consolidateChunks(48000, 48, 12000)"]
  L --> P["LevelObjectBuilder.build(obj, tileMap) per object"]
  P --> Wire["colliders → addCollider · walkRects → addWalkSurface · emissives → registerEmissive (dedup) · lights → descriptor list · update → per frame"]
  Wire --> Shore["water.refreshAsync() (big) or refresh(): colliders in water now exist"]
  Wire --> Pool["LightPool(12) from the sorted descriptors"]
  Wire --> M["factory.mergeStatic(results, big ? split + shadowCasters : {}) — live story props tagged"]
  M --> FL["mergeFlames(factory, results): the set pieces' fire, ≤ 3 instanced draws"]
  M --> C["big: cullByBox on terrain, merged props, trees, foliage"]
```

The game's `World._buildProps` also turns every `chest` and `waystone` into an interactable (label
*Examine*, kind `chest` / `waystone`, radius 1.2 / 1.5, the prompt 1.2 / 2.4 above the ground, the
examine text "The chest is locked tight." / "An old waystone hums quietly.") that carries the level
`object` and the prop's `controls` as `prop`; on a combat level the combat system rewrites the label
and sets `onInteract` ([COMBAT.md §9.8](../../contracts/COMBAT.md#98-world-interactables-level-package-and-game_interact-combat-core)).

An interactable's text stays the level's English, translated at display
([I18N.md §4.8](../../specs/I18N.md), [GAME.md §4.3](../GAME.md#43-interactables-fires-and-falls)):
its `text` is an `InteractText` — `speaker`, `lines`, `sfx?`, and `keys`: the text key the object
holds for each page (`pageKeyOf(obj, 'text', i)` at the page's raw index, `''` where it holds none;
a house's door reads the house's keys). `World.textPagesOf(obj)` pages a `text` field with
ContentKeys.js `textPages` and returns `{ lines, keys }` (it replaced `textLines`: a blank entry is
skipped and its index not reused, `null` no longer shows as "null"). `speakerDefault` /
`linesDefault` name a code default standing in for blank data (`signpost`, `waystone`; `chest`,
`waystoneText`), which the game shows as `t('game.default.<id>')`; the English strings beside them
are the identities (an absent sign speaker is `'Signpost'`, an explicit `''` shows no plate). The
keys come from the object itself, so a world built ahead or set aside needs nothing per file; an
interactable another module adds carries its level `object`, whose keys the prompt reads
(`promptLabel(it)`: `textKeyOf(it.object, 'label')`).

On a level played with a story, the props that come and go with the story (live story groups:
every prop type but the combat ones — houses, windmills, wells and waterfalls too — and the
particle areas) are merged like the others: their results go to `mergeStatic` and `mergeTrees`
with `tags` (result → group), and the returned `ranges` go to `World.storyRanges`, a
`CollapsibleRanges` that collapses an absent group's vertices — in the batches and the shadow
proxies — and restores them when it comes back
([GAME.md §4.9](../GAME.md#49-live-story-groups-in-the-levels-batches)). What the merge leaves in
a prop's own root (flames, a windmill's sails, a waterfall's sheet and foam pool from
`createWaterfall`) is hidden with the root; the water a waterfall falls between, with its step
face and shore, is terrain and stays. A level without story conditions passes no tags and builds
exactly as before.

*The Bells of Evermere* (2026-10-22) adds four steps, each only where the level asks for it:
`World.buildSteps` waits for the season kit before anything is built (`levelNeedsSeasonKit`, as for
the set-piece kit); `_buildProps` collects each result's `bell` and `warmth` with its story group
(`world.bells`, `world.warmth`, §4.6); after the snow-cover chain a level with `environment.frost`
loads the thaw kit (`SnowCover.loadThawKit`) and runs its `prepareWorld(world)` — the thaw patch on
every lit Lambert material under the world's root (the texture library's shared materials cloned
for this world first, the windows and lantern glass left alone), the ice on the water, the walkable
ice laid as the story stands, the thaw's particle pools primed
([RENDER_PIPELINE.md §4](../RENDER_PIPELINE.md#4-materials-and-shader-patches); the frozen falls
are the runtime's, at every arrival);
and on such a level the story groups of objects whose `when` / `unless` read a name of the frost's
`until` are keyed by an 8 × 8 u cell as well (`_frostCell`), so the thaw front switches them cell by
cell through `World.thawGate` — vertex ranges only, no draw call
([GAME.md §4.9](../GAME.md#49-live-story-groups-in-the-levels-batches)).

The sky city (2026-10-28, §4.7) adds, only where the level asks for it: `World.buildSteps` waits
for the sky kit before anything is built (`levelNeedsSkyKit`, beside the other kits); on a sky
level (`skyOf(env)`) the islands' undersides right after the terrain (`undersideSteps`, under the
world's root, their crystals' emissive registered like a prop's), and — a sky level has no forest
border and no outer ground (`LevelLook.forestBorderOn` / `outerSceneryOn` are false) — the sky
surroundings where the outer ground would be built (`skySurroundingSteps`, in `_treeSteps`);
`World.update` runs their `update(dt, view)` (the sea follows the camera, the clouds drift) and
`dispose` frees both. A waterfall with a `drop` goes to `_skyFall`: its own mist emitter as built,
no foot mist and no spray bursts (`splash` false), its `falls` entry and its roar (`roar: true`, in
`fallAnchors`) at its lip, `waterfallTop`. `world.stats.sky` is `{ undersideMeshes, sceneMeshes }`
([GAME.md §3.15](../GAME.md#315-the-sky-city-the-sky-look-and-camera-vistas)). Since 2026-10-29 the
TileMap's sky floors and marble are polished right after the undersides, before the snow patch
(`skyKit()?.addSkySheen(this.tileMap, { dome: this.lighting.sky, sky })`, a no-op without the kit or
the textures), and a tree of a sky kind is built by the kit (`buildSkyTree`); the floor reflections
are the game's, not the world's (`game.reflections`, PostFX's scene stage, handed `world.water` for
the pools).

Per frame, `World.update(dt, view)` runs the prop updaters (windmill, waterfalls, chest lids, waystone crystals; a live story prop's only while its group is there), `water.update(dt)` and `lightPool.update(dt, view)` (`view` = `{ focus: rig.focusPoint, camera }` from the game). On big levels it also switches off (`Emitter.enabled`) the particle areas, waterfall mist and chimney smoke whose box is more than `BIG_LEVEL_BATCHING.particleCull` (34) units from the focus (and keeps an absent story group's off); the camera-following dust is never culled.

---

## 7. Extension points

| You want to… | Do this |
| --- | --- |
| A new tile type | Add a legend entry, either per level or in `TILE_TYPES` ([level.md](level.md#3-levelformatjs)). The textures must exist in the [TextureLibrary](pixel.md). Use `GRASS_TOPS`, `FRINGE_RECEIVERS` or `ORGANIC_TOPS` membership to opt into fringes and variation. |
| A new prop kind | Write a `buildX(f, x, y, z, opts)` in `props/`, add a `PropFactory` method (with an `opts` JSDoc that names every key the builder reads), then make it placeable: an `OBJECT_TYPES` entry in [ObjectCatalog](level.md#4-objectcatalogjs) plus a `case` in [`LevelObjectBuilder.build`](level.md#5-objectbuilderjs). The assertions at the end of [`world/types.d.ts`](../../../src/engine/world/types.d.ts) make `npm run typecheck` fail for a catalog prop type without a `PropFactory` method of its name, and for a catalog default `opts` key that a method with typed options does not declare (KNOWN_ISSUES PROP-10). `FactoryOpts` reads the options from the 4th parameter, from the 6th for the line types `fence`, `bridge` and `garland` (`garland` added 2026-10-15): a new line type is added to that list. |
| A campaign's own prop kind | Build it like any prop, but import it only from that campaign's kit (the set-piece kit's `SetPieceKitParts.js`, the season kit's `SeasonKitParts.js`: one import line, one `*_KIT_PARTS` entry; the sky kit's `SkyKitParts.js`: one import line, one entry of `assembleSkyKit`'s table), let the `PropFactory` method reach it through `needSeasonKit(what)` / `needSetPieceKit(what)` / `needSkyKit(what)`, name the type in `Owners.js` and teach the kit's `levelNeeds*Kit` to find it (§4.6, §4.7, gotchas 15, 16, 19). |
| A prop in the sky city's look | Take every material from `skyMaterials(f)` (never `textures.material('sky_…', extra)` with an `extra` of your own: another material, another batch), register glow with `glow(material, kind)`, build what moves in a `userData.dynamic` group and keep it shadowless, and put a halo or a beam on a spire at its exact apex (`y + height`) (§4.7). |
| A prop that reacts to the frost | Read `thawField.at(x, z)` at its point in its `update` and ease across 0.5 (gotcha 18); never change a program, a shadow flag or a light at the thaw. |
| Fire on a new prop | Collect its flames and sparks in a `FlameSet` and add `set.build(f)` to the prop's group (§4.5): the world's `mergeFlames` batches it with every other. Use `createFlame` only for a single steady flame that must stay a billboard of its own. |
| Animated parts in a prop | Put them in a child group with `userData.dynamic = true` (so `mergeStatic` skips them) and return an `update(dt)`. |
| Water look per level | Use the level's `water` object (`flow`, `reflect`, `neutral`, `glint`) or legend `flow`, `waterLevel` and `waterDepth`. |
| Fewer draw calls | Tune `BIG_LEVEL_BATCHING` in `src/game/World.js`. Keep small levels on the single-merge path (they must render identically). |

---

## 8. Examples

Terrain, water and movement standalone. Both examples were run in the browser against the current engine (`getHeight(1.5, 2.5)` returned 0.8125, the water surface 0.35 and the move `{ x: 2.7, z: 3.5 }`). Importing the barrel needs Vite (it pulls in the UI stylesheet); `scene` is any `THREE.Scene`.

```js
import { TextureLibrary, TileMap, Water } from '../src/engine/index.js';

const textures = new TextureLibrary({ seed: 1337 });
const map = {
  name: 'Tiny',
  legend: {
    g: { top: 'grass', side: 'cliff', lip: 'grass_side', walkable: true },
    '.': { top: 'dirt_path', side: 'dirt_side', walkable: true },
    '~': { top: 'riverbed', side: 'cliff', water: true, walkable: false },
    '^': { top: 'cobblestone', side: 'stone_wall', riser: 'stone_wall', stairs: 'N', walkable: true },
  },
  tiles:   ['gggggg', 'gg..gg', 'g^..~~', 'gg..~~'],
  heights: ['222222', '222222', '211100', '111100'],   // '^' at level 1 rises to level 2 at its north
  waterLevel: 0.35,
};
const tileMap = new TileMap(map, { textures });
scene.add(tileMap.object);
const water = new Water(tileMap);                 // surface 0.35 over the level-0 bed
scene.add(water.object);

tileMap.getHeight(1.5, 2.5);                      // on the stairs ramp, between 0.5 and 1.0
const out = { x: 0, z: 0 };
tileMap.move({ x: 2.5, z: 3.5 }, 0.2, 0, 0.3, 0.55, out);   // slides, respects cliffs and water
// per frame: water.update(dt)
```

A custom prop built with the factory helpers:

```js
import * as THREE from 'three';
import { PropFactory } from '../src/engine/index.js';

const factory = new PropFactory({ textures });   // the TextureLibrary from above

function buildBeacon(f, x, y, z, { rotation = 0, seed } = {}) {
  const rng = f.rng('beacon', x, z, seed);
  const b = f.builder();
  b.box('stone_brick', [0.8, 1.2, 0.8], { at: [0, 0.6, 0], faces: { ny: false } });
  b.box('metal', [0.9, 0.1, 0.9], { at: [0, 1.25, 0] });
  const group = f.finish(b, 'beacon', x, y, z, rotation);
  const fl = f.flame({ width: 0.4, height: 0.6, seed: rng.int(0, 999) });
  fl.object.position.set(0, 1.3, 0);
  group.add(fl.object);
  return f.result(group, {
    colliders: [f.boxCollider(group, -0.4, 0.4, -0.4, 0.4)],
    lights: [{ position: f.world(group, new THREE.Vector3(0, 1.7, 0)), color: 0xff9a45, intensity: 8, distance: 8, flicker: 0.4, nightOnly: false }],
    flames: [fl],
  });
}
const beacon = buildBeacon(factory, 4.5, tileMap.getHeight(4.5, 1.5), 1.5);
scene.add(beacon.object);                          // at the scene root: colliders and lights are world space
beacon.colliders.forEach((c) => tileMap.addCollider(c));
```

---

## 9. Gotchas

1. **The terrain is baked.** Geometry, AO and tint are fixed at build time. Edits need `updateTiles` plus chunk rebuilds, or a new `TileMap`. Colliders and walk surfaces are dynamic.
2. **Height queries return the bed for water tiles.** Use `getWaterSurface` for the surface. `Water({ level })` overrides are invisible to `TileMap` queries.
3. **Don't mutate tile records** returned by `tileAt`: they are shared.
4. **Colliders moved in place** must be `dynamic: true`, or be followed by `collidersChanged()` (for the grid) and `water.refresh()` (for the shore, when they stand in water).
5. **`deferShore: true` means nothing may render the water** before `refresh()` or `refreshAsync()` resolves.
6. **Don't reparent or move props after building.** World-space colliders, lights and walk rects would be wrong, and `cullByBox` boxes are cached.
7. **`mergeStatic` changes disposal.** A merged prop's own `dispose()` no longer frees merged parts: dispose the merge handle or the factory.
8. **Prop light budget.** Each house with a door lantern (two with `windowLights`), each lamppost, each torch and each campfire returns a light descriptor. (In levels, `LevelObjectBuilder` keeps a house's lights only when the object has `light: true`; see [level.md](level.md#52-levelobjectbuilder).) Route them through `LightPool` ([lighting.md](lighting.md#4-lightpool-sharing-12-lights)); never hand every descriptor to `addPointLight` on a big level.
9. **Diagonal bridges and fences.** On a bridge laid at a slant the deck's walk rects and the rail colliders are strips that follow it (`PropFactory.localRects` / `boxColliders`: 0.5-wide strips for the deck, 0.25 for the rails, since 2026-10-07, KNOWN_ISSUES PROP-02): the rails cover ≈ 0.18 u more than their outline, which keeps the outer ≈ 0.15 of the deck's width; what the deck strips cover beyond the deck lies inside the rails. Before, the AABBs of the rotated pieces let the rails take a third of the deck at 45°. Diagonal fences are split into 0.3-unit boxes. Axis-aligned runs are exact (one rect a piece, as before).
10. **Stair entry.** A stairs tile joins level L to L + 1 only. The default `maxStep` lets players step onto it from the side where the heights meet.
11. **Cliff textures look regular** (1×1-unit strata). `sideVariation` hides this but breaks joints, so it is off.
12. **Canopy cards assume the default ~32° camera pitch** (fixed card tilt of about 23°) and read `uSunDirection` in the shadow pass. LightingSystem must be updating it (the props sandbox writes it by hand).
13. **Torch glow meets the wall.** Viewed more than about 30° off the wall normal, a wall torch's glow card can show a faint vertical line where it meets the wall (about 5% intensity). A proper fix would need scene depth.
14. **Collapsible ranges keep the merge's bounds.** A batch with `CollapsibleRanges` ranges (the game's live story groups) has its bounding sphere / box from the merge, covering every range. Never recompute them (or anything else derived from the positions) while a tag is hidden: they would shrink to what is shown and cull the group when it comes back. Restore every tag first, or compute from the saved values.
15. **The set-piece kit is a chunk of its own.** The builders and art of Vanquish the Evil Dragon's set pieces — `fire` / `debris` / `garland` ([`props/SetPieces.js`](../../../src/engine/world/props/SetPieces.js)), `crag` ([`props/Crags.js`](../../../src/engine/world/props/Crags.js)), the instanced flames ([`props/FlameBatch.js`](../../../src/engine/world/props/FlameBatch.js)), a house's `ruin` / `burning` / `flatRoof` parts ([`props/HouseSiege.js`](../../../src/engine/world/props/HouseSiege.js)), the juniper / deadwood / palm / cypress trees ([`props/AridTrees.js`](../../../src/engine/world/props/AridTrees.js), their textures [`props/AridPropTextures.js`](../../../src/engine/world/props/AridPropTextures.js)), the arid ground's sprites, the arid and building texture sets and the siege's particle presets — are loaded by [`SetPieceKit.js`](../../../src/engine/world/SetPieceKit.js) (`loadSetPieceKit`; the parts register into `Textures.registerTextureSet`, `registerPropSprites`, `registerPropTextures`, `registerPresets` as [`SetPieceKitParts.js`](../../../src/engine/world/SetPieceKitParts.js) runs). The game's `World.buildSteps` yields `{ wait }` on it for a level that needs it (`levelNeedsSetPieceKit`: a set-piece prop, a house with a siege option, an arid or building texture or arid tree kind anywhere in the legend or the objects, an `environment.climate`); the editor loads it at start. Until it is loaded the `PropFactory` methods `fire` / `debris` / `crag` / `garland`, a siege house and an arid tree throw (`needSetPieceKit`), and its texture names are unknown to the library — a page that builds them without the game or the editor loads it first (`sandbox/level_builder.html`, `arid.js`). A new texture of the sets goes into [`pixel/textures/names.js`](../../../src/engine/pixel/textures/names.js) too (the registration checks).
16. **The season kit is a chunk of its own too** (2026-10-22, *The Bells of Evermere*; §4.6). Until it is loaded the `PropFactory` methods `belfry`, `ship`, `monument`, `smithy`, a tree of a season kind, a rock of `ice` / `snow`, an `ice` crag and a house with `icicles` throw (`needSeasonKit`), and the season textures, prop textures, tree textures, ground sprites and tops are unknown. The game loads it in `World.buildSteps` for a level that needs it, the editor at start; a page building them without either imports `SeasonKitParts.js` first (`sandbox/level_builder.html` does). `Crags.js` and `FlameBatch.js` sit in both kits' chunks: a crag or rock of an owned stone (`Owners.js` `ownerOf('stones', …)`) goes to the season kit, and `levelNeedsSetPieceKit` skips an `ice` crag, so an Evermere level downloads no set-piece chunk for it. A new texture of the season sets goes into `pixel/textures/names.js` (`SEASON_TEXTURE_NAMES`) or its set's own name list (`EVERMERE_PROP_TEXTURE_NAMES`, `SEASON_TREE_TEXTURE_NAMES`).
17. **A ship's walk rects move.** `Ships.js` rewrites its decks' `walkRects[i].y` in place every frame to the hull's pose (a frozen list, then the bob): the TileMap holds the same objects, so nothing re-adds them; a copy of a rect does not follow. The level checks model the deck at rest (`tools/lib/levelgen.mjs` `shipWalkRects`).
18. **Thaw readers poll, they do not subscribe.** Every prop that reacts to the frost reads `thawField.at(x, z)` at its own point each frame and eases at 0.5; `onPass` / `register` exist for points that need the moment the front crosses them; no prop uses them (only the thaw runtime registers points, for its one-shots, and nothing subscribes through `onPass`). A prop added to the frozen year does the same in its `update`, and must not change its program, shadow flag or light count at the thaw (fade, scale or hide a dynamic child).
19. **The sky kit is a chunk of its own too** (2026-10-28, §4.7). Until it is loaded the `PropFactory` methods of the thirteen sky types, a fence of `style: 'balustrade'`, a bridge of `style: 'viaduct'` and `LevelObjectBuilder`'s fall into the void throw (`needSkyKit`), and the sky textures are unknown (the library's magenta checker). The game loads it in `World.buildSteps` for a level that needs it, the editor at start; a page building them without either awaits `loadSkyKit()` first (`sandbox/level_builder.html`, `sandbox/editor3d.js`). `levelNeedsSkyKit` reads the legend's `top` / `side` / `lip` / `riser`, the line styles, `drop`, a stall's `cloth`, the owned types and `environment.sky` only: a sky texture typed into another field (a house's wall) does not load the kit.
20. **The undersides read the TileMap's internals.** `sky/Islands.js` takes the terrain's own `sky_rock` material (`tileMap._terrainMaterial(name)`) and the rim faces' colours at their base (`_sideTint`, `_aoWall` — the edge faces' `edgeAO` included), besides `baseY`, `seed`, `width`, `depth` and `tileAt`, so the seam is watertight and of one colour. A change to those private members, or to the rim faces' UVs, must follow there.

---

## 10. Sandbox pages and checks

| Page | What it shows | Hooks / scripts |
| --- | --- | --- |
| [`sandbox/terrain.html`](../../../sandbox/terrain.html) | Hand-made map with a plateau, cliffs, a river, a waterfall, two staircases, a pond and void corners, in raw three.js. `?view=overview\|diorama\|cliffs\|waterfall\|edge\|pond\|terrace` (also `fringe`, `lip`), `&time=day\|golden\|night`. | `window.__terrain`: `setView`, `setTime`, `setCamera`, `runTests()`, `stats()`, `setClock(t)`. Scripts: `terrain.actions.json` (asserts + shots), `terrain.quick.json`, `terrain.detail.json`, `terrain.perf.json`. |
| [`sandbox/props.html`](../../../sandbox/props.html) | A 52-prop showcase lot. `?mode=gallery` (option coverage; its back row holds the combat props — a closed and an opened chest, an idle and an attuned waystone: `frame('gCombat')`, `frame('gChests')`), `?night=1`, `?merge=1` (mergeStatic), `?view=house\|trees\|market\|bridge\|windmill\|campfire\|well\|flames\|overview…`. | `window.__props`: `setNight`, `frame(view)`, `info()`, `check()`, `disposeTest()`. Scripts: `props.actions.json`, `props.gallery.json`, `props.flame.json`, `props.wind.json`, `props.merge.json`. |
| [`sandbox/level_builder.html`](../../../sandbox/level_builder.html) | Every catalog type except `waterfall` and `region` placed on a 24×18 test level and built through `buildLevelTerrain` + `LevelObjectBuilder`, with one raw `THREE.PointLight` per light descriptor. | `window.__smoke` (build counts and times). |
| [`sandbox/siege.html`](../../../sandbox/siege.html) | The set pieces in the real game: a test village built in the page and played from browser storage — `?case=burning` (twelve houses of every arid wall and roof, intact, damaged, gutted, burning; twenty fires; every debris kind; panicking villagers), `siege` (with goblin packs), `festival` (night: garlands, a bonfire, braziers, dancers), `intact`, `big` (80 × 72: the big-level path); `&to=editor` opens it in the editor. | `window.__siege` (`runCase`, `levelOf`, `sheets`). Scripts: `siege.burning.json`, `siege.festival.json`, `siege.panic.json`, `siege.sheets.json`, `siege.combos.json`, `siege.editor.json` ([SIEGE_AND_FESTIVAL.md §10](../../design/SIEGE_AND_FESTIVAL.md#10-testing)). |
| `sandbox/arid.js` `aridValley({ hour })` | A 56 × 44 arid valley with every arid texture as top and cliff, every tree kind (and the charred ones), every rock stone and crag kind, an oasis, the arid border, played through `__luminati.playLocal`. | Scripts: `arid.valley.json` (noon, golden hour, night: draw calls, programs, GPU timings), `arid.editor.json` ([ARID_LOOK.md §9.2](../../design/ARID_LOOK.md#92-checks)). |
| [`sandbox/props_ev.html`](../../../sandbox/props_ev.html) | *The Bells of Evermere*'s seventeen prop textures, tiled, and links that play `props_ev.js` `propsEvLevel({ hour })` — a 72 × 60 frozen level (no story: frozen for good) with the six belfries (the town's lantern sockets filled), every monument and brazier fire, the six smithy pieces, a cog, a sloop with its sails set and a rowboat, icicled houses, a windmill, ice crags, an ice rock and snow drifts — in the game at 7.5, 12, 16.6 and 22.5 h. | `install()` → `window.EVP` (`frame`, `bell`, `ring`, `thaw(on)`, `stats`, `swing`, `reset`). Scripts: `props_ev.gallery.json`, `.textures`, `.kits` (Rimeholt and the Bell Court: ice crags without the set-piece chunk, the flame batch merged), `.scene` (Emberfall's and Starfall's geometry byte-equal), `.gpu`. |
| [`sandbox/thaw.html`](../../../sandbox/thaw.html) | The thaw's fixture: a frozen test valley (`?case=valley`, > 64 tiles: the big-level path; `small`) with a belfry, a river falling into a lake, icicled houses, a windmill, every tree kind and rock stone, a wayside chime and live story groups the front stages, played in the game under the cinematic look. | `window.TH` (after `import('/sandbox/thaw.js')` in the game: `ready`, `view`, `toll`, `melt`, `at(t)` in game time, `meter`, `snow95`, `check`). Scripts: `thaw.valley.json`, `.melt`, `.timing`, `.hostile`, `.tour`, `.editor`; on the campaign `thaw.campaign.json`, `thaw.stage.json`. |
| [`sandbox/seasons.html`](../../../sandbox/seasons.html) | The season textures (colour and normal map), the trees' textures and the ground sprites; `seasons.js` `seasonPlot({ season, hour, weather, aurora, frozen })` — a 48 × 40 plot per season (`?case=` spring, summer, autumn, winter, aurora, winterday) played in the game. | `window.__seasons` (`textures`, `trees`, `sprites`, `ms`). Scripts: `seasons.<case>.json`, `seasons.frozen.json`, `seasons.editor.json`, `seasons.campaign.json`, `seasons.hub.json` ([SEASONS_LOOK.md §9.1](../../design/SEASONS_LOOK.md#91-checks)). |
| [`sandbox/sky_textures.html`](../../../sandbox/sky_textures.html) | The sky city's 26 textures and its materials: `?view=atlas` (each texture tiled, its emissive mask and normal map; `&group=marble\|islands\|glow\|plants`), `lit` (every `skyMaterials` entry on a box, a cylinder and a sphere under the sky palette and, since the look pass, the sky level's post and dome look — the Neutral curve, `SKY_POST`'s grade with the plain camera's base and exposure, `SKY_DOME` —, the glows registered; `&time=day\|night\|golden\|<h>`), `scene` (a terrace at the game's framing). | `window.__skytex` (`ready`, `info()`, `frames(n)`, `setTime(h)`). Script: `sky_textures.json`. |
| [`sandbox/sky_props.html`](../../../sandbox/sky_props.html) | The sky props gallery, built by the game's own `World` on a marble platform over the void (the undersides and the surroundings, the sky palette, the game's PostFX under a sky level's grade and an opened view's day exposure, `SKY_POST`): without `type` a grid of every sky type and kind with a viaduct, a balustrade and a fall; `?type=&kind=&opts=<json>` one prop, `&view=front\|high\|low\|top\|under\|far\|game`, `&yaw=&pitch=&dist=`, `&hour=`, `&dof=`, `&style=viaduct\|balustrade`, `&fall=1`, `&clean=1`. | `window.SKY` (`ready`, `parts`, `items` with their bounds before the merge, `setHour`, `frame`, `rebuild`, `stats()`). |
| [`sandbox/sky_world.html`](../../../sandbox/sky_world.html) | `sky_world.js` `skyWorldLevel()`: a 72 × 60 sky level built in the page — three islands joined by two viaducts, a terrace at level 16 up marble stairs, a canal and a pond falling into the void, every sky type and kind, two vistas, `environment.sky` with distant islands and peaks —, stored in the browser slot `skytest` and played in the game (`game.html?level=local:skytest&autostart=1`, plus the page's query). | `SKY_WORLD_SPOTS` (named teleport points), `storeSkyWorld()`. |

```bash
npm run check -- --page=sandbox/terrain.html --out=terrain --script=sandbox/terrain.actions.json
npm run check -- --page=sandbox/props.html --query=mode=gallery --out=props_gallery
npm run check -- --page=sandbox/props.html --query=merge=1 --out=props_merge --script=sandbox/props.merge.json
```

![Starfall Vale, The Three Sisters: stepped grassy cliffs with brims, a river falling over two terraces into foam pools, and bridges](../../assets/screenshots/starfall-three-sisters-falls.jpg)

---

## 11. History and decisions

- **Organic UV variation moved to the shader.** Per-tile 90° geometry rotation of the 4×4-unit organic textures gave an obvious patchwork grid in screenshots. The shader version is a pure function of world position, so fringes and brims match exactly.
- **Tops stopped casting shadows** (the shadow pass only drew their back faces): about 10 shadow draw calls fewer on Emberfall, with the same shadows.
- **Per-tile water surfaces** (auto `bed + 0.35`, legend `waterLevel`, `waterDepth` and `flow`) made an upper river on a plateau plus a waterfall possible.
- **Canopies are billboard clumps.** Intersecting 3-quad cards looked sparse from the diorama camera.
- **Big levels (Starfall Vale).** A naive 32-tile chunking gave 459–818 draw calls. k-d batching, box culling and shadow proxies brought every measured spot to 300 or fewer, and the triangles drawn per view from 1.08–1.53 M to 0.81–1.17 M. The collider grid, a single shore bake in a worker and time-sliced prop building cut `World.build` on Starfall Vale from about 4.4–5.2 s to 3.1–3.6 s on a loaded machine. Small levels render identically: same draw calls, triangles and light parameters.
- **Editor exactness.** The incremental API (`updateTiles`, `rebuildChunkSteps`, `Water.updateTiles`, windowed shore bakes) was built so that the editor preview equals a fresh build once it is idle.
- **Vanquish the Evil Dragon (2026-10-15, [DRAGON_CAMPAIGN.md](../../contracts/DRAGON_CAMPAIGN.md) §6.2, §6.3).** The arid package added the arid tops to the TileMap's sets, the arid tree kinds, the rocks' `stone` and the `crag` (`props/Crags.js`); the siege package the houses' `ruin` / `burning` / `flatRoof`, the set pieces `fire`, `debris` and `garland` (`props/SetPieces.js`, with the scorch and soot decals in one atlas) and the instanced flame batch (`props/FlameBatch.js`), for which `Flame.js` exported its shader bodies unchanged. All of it is opt-in by data: an intact house of the old walls draws its random choices in the same order (the siege's come from a second RNG), the old flames stay billboards, and the shipped levels' geometry, lights, emitters, colliders and programs hashed the same before and after ([SIEGE_AND_FESTIVAL.md §9](../../design/SIEGE_AND_FESTIVAL.md#9-budgets-and-measurements), [ARID_LOOK.md §9](../../design/ARID_LOOK.md#9-cost-and-verification)). A burning village of a dozen houses and twenty fires draws its fire in three calls.
- **The Bells of Evermere (2026-10-22, [EVERMERE_CAMPAIGN.md](../../contracts/EVERMERE_CAMPAIGN.md) §6.1–§6.3, §7.1–§7.2).** Built by parallel packages on a foundation of stubs: the foundation wrote `ThawField.js`, the season kit's loader and parts list (one import line per owner) and the `PropFactory` dispatch; the architecture package the belfries, ships, monuments, smithy, icicles, the `ice` stone and the windmill's frozen factor; the seasons package the season trees and tops; the thaw package the field's numbers. Opt-in by data again: a house without `icicles` and every other crag stone draw their random choices as before (new streams `house:icicles`, `rock:ice`, `rock:snow`), the windmill turns × 1 without a frost, `Trees.js`' kinds build byte for byte (`buildBroadleaf` / `buildPine` exported, with optional shape and texture parameters whose defaults are the old ones), and no program is added at play (Lambert with library or the package's textures). Decisions on the way: no rotation for `monument` or `belfry` (the lantern and the chime are symmetric gates, the town's lanterns separate monuments on the ground), the props poll the thaw field instead of registering points, the bell's `kind` is its belfry's (a black bell off the `hush` kind gets the bronze toll unless its caller says otherwise), and an `ice` crag stopped loading Vanquish's set-piece kit (`Crags.js` and `FlameBatch.js` moved into both kits' chunks). Measured by the architecture package (fingerprints against the foundation): Emberfall, the sample hamlet, Brightwater, Starfall, Gildhaven and Sunhallow kept their programs, lights, colliders and object stats; Emberfall's and Starfall's scene geometry hashed the same.
- **The sky city (2026-10-28, [SKY_CITY.md](../../contracts/SKY_CITY.md); a proof of concept built in one pass).** Eleven packages on one branch by file ownership, on the Evermere model: the data package wrote the door (`SkyKit.js`), the `PropFactory` dispatch and the line-style routes first; the wiring package `SkyKitParts.js` — at first a glob of the owners' modules with a stand-in for every function, so every page kept running while an owner was mid-edit; at integration the owners' modules were imported statically and the stand-ins deleted (one chunk) — and the TileMap's `edgeAO` option; then one package each for the textures and materials, the islands, the cloud sea and sky look, the cathedral and towers, the civic architecture and decor, the viaduct and falls, the magic (the level and the camera vistas were the other two). Decisions on the way: the undersides became one mesh per material for the whole map (at Aurelis's views 32-tile chunks cost 10–43 draw calls, one mesh per island 8–23, one per material 3, and culling saved nothing: they are seen far below through the void), a still islet (`bob` 0) merges with the level, the viaduct reuses `buildBridge`'s walk model exactly (a Node test compared 49 cases: 0 mismatches), the beam's core is opaque and depth-writing so it stays sharp in the depth of field, the halos turned light gold (white-gold had no contrast against sunlit cloud), and the market stall got the `sky_awning` cloth at integration. Opt-in by data: Emberfall kept 57 programs and 12 lights (its fingerprint as before), Cinderwatch 63 programs.
- **The sky city's look pass (2026-10-29, [SKY_CITY.md](../../contracts/SKY_CITY.md) §11).** Aurelis was compared with the painting it answers and its quick wins taken: six packages by file ownership again (the look, the clouds and the distance, the magic, the architecture, the surfaces, the level), then a fix round after a QA and the lead's polish. In this module: the undersides became a faceted heightfield of shard planes with spikes (the stepped columns read as horizontal courses, the painting's rock as upright shards; ≈ 37 k triangles where they had 92 786, still 3 meshes), `sky_rock` upright shards and `sky_marble` polished panels; the cloud sea high-key (white tops held under the bloom's knee, lavender hollows, a soft island shadow), great cumulus heaps behind the city and towers at the islands' height in the banks' one mesh, distant islands of 24 sides with marble terraces, shard cones and gold-collared spires; the falls whole for 70 % of their drop, one mist emitter each; the cathedral a forest of needles over a low body (the caps: height 64, 32 spires; a spire 60), one glowing band per needle (on all four they read as rows of lit dashes at night); the magic light by day (`magicGold`, the halos white-gold again and white-hot by day, `facet`, the white beam) and its still parts merged — every aura and still card in one batch, a still crystal static (the magic's calls at the widest vistas halved). Every other level built and drew as before (Emberfall 57 programs and its fingerprint, the world-geometry hashes of six levels identical); Aurelis 59 programs at load = after a tour.
- **The sky city's materials-and-light pass (2026-10-29, [SKY_CITY.md §13](../../contracts/SKY_CITY.md#13-the-materials-and-light-pass)).** The brief: a metallic sheen on the gold, reflective floors, the marble's feel and the painting's olive plants; seven packages by file ownership, a QA, four fixers and a calibrator, a QA (its third round below). In this module: `sky/Sheen.js` (the sky sheen: a patched Lambert, not a PBR material — a PMREM build failed `--strict` and took 770 ms, `scene.environment` would reach every level, a cube bake cost 907 draw calls; its first round, every branch in one program with a loop over 16 lamps, cost 1.9–3.0 ms, its second a program per branch and 0.27–0.34 ms), `sky/FloorReflections.js` (the floors' screen-space reflections, a PostFX scene stage), `sky/Plants.js` (the `skycypress` kind, the sky lawns and ground sprites; Aurelis no longer loads the set-piece kit), `materials.js`' `SHEEN_OF`, `PropFactory.tree`'s sky route, `levelNeedsSkyKit` for a sky tree, the islets' `sky_meadow`, the cloud bands on the painting's ramp and the falls' white water, the glows' blending kept off the scene alpha (`Magic.js`). Every other level built and drew as before (Emberfall 57 programs, its fingerprint and frozen frames; the thaw valley's trees); Aurelis 66 programs at load = after a tour.
- **Its third round (2026-10-29, on `fff2eb6`; [SKY_CITY.md §13.2](../../contracts/SKY_CITY.md#132-what-each-package-changed)).** Four fixers and a calibrator on the second round's QA. In this module: `sky/FloorReflections.js` gave the pools an alpha range of their own (the mask adds 32; 1 … 9 nothing reflects, so additive glows are no longer read as pools — 0 pixels outside the water in the `poolStrength` A/B), reads the far floor per pixel (a texel under 3 px on screen) instead of one snapped ray per texel, filters the near floor along the ray and across it, ignores flat things lying on the floor (the rune circles' glyph outlines) and boosts the play camera's dark reflections × 2.5 where the image is five texels wide; `sky/Sheen.js` the gold's sub-pixel fallback (its trims' flicker at render scale 0.7 +37 → +6 %), its balance, the glowing gold's kind and the marble's lit sheen (one more per-material uniform, `uShG`; no program); `sky/CloudSea.js`'s day bands. Every other level as before (Emberfall's fingerprint and frozen frames against a `fff2eb6` export within 1 LSB); Aurelis 66 programs at load = after, the draw calls unchanged.
- **The sky city's gilding pass (2026-11-04 – 05, [SKY_CITY.md §14](../../contracts/SKY_CITY.md#14-the-gilding-pass)).** The brief: more gold — the painting has more gold surfaces and edges than the city — and its polish; three parts by file ownership, each measured against an export of the commit before, then a QA. In this module: `sky/GoldTrim.js` (the rim-normalled gold helpers at width classes per call site — bold outlines were chosen, 0.2 u on the cathedral's lancets, arches and gables), the gold of `Gothic.js` (the needles' pale gold ribs, `NEEDLE_RIB`), `Cathedral.js`, `Spires.js`, `Civic.js` (every window and door framed in gold), `Decor.js` (gold handrails over white balusters, gold planter rims inside the level checks' collider copies) and `Viaduct.js`; `sky/Sheen.js`'s two GGX lobes, rims' glints and the gold's mark in the scene alpha; `sky/FloorReflections.js`'s crease and warm bounce (`sky/GoldBounce.js`). No collider, walk rect or level data changed; the gold merged into the existing batches (−2 to +2 draw calls a view); Aurelis 68 programs (66); +0.25 … +0.35 ms a view at the boost clock (its QA's alternated A/B).
