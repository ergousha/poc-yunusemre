# The arid look

The dry mountain range of *Vanquish the Evil Dragon*: ochre earth, golden dry grass, stratified
sandstone and red rock, black basalt and ash in the high north, junipers, dead trees, date palms
and cypresses, sagebrush, agave and prickly pear, bleached bones, rock spires, mesas, arches and
hoodoos, under a hazy noon, a molten golden hour and a deep blue night. This page is the design of
that look — what it is made of, how a level gets it, how to build arid ground with it, what it
costs. Every number was read from the code; change it there and here together.

| | |
| --- | --- |
| **Status** | Built 2026-10-15 for the campaign *Vanquish the Evil Dragon* (the arid package of [DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md) §6.2); any level may use it. |
| **Audience** | Level authors and generator writers building arid ground; artists tuning it; engineers and AI agents touching its modules. |
| **Source of truth** | [`src/engine/pixel/textures/arid.js`](../../src/engine/pixel/textures/arid.js) (textures), [`src/engine/world/props/Trees.js`](../../src/engine/world/props/Trees.js) and [`PropTextures.js`](../../src/engine/world/props/PropTextures.js) (trees), [`src/engine/pixel/PropSprites.js`](../../src/engine/pixel/PropSprites.js) `ARID_SPRITE_KINDS` and [`src/game/GroundDetail.js`](../../src/game/GroundDetail.js) `ARID_GROWTH` (ground foliage), [`src/engine/world/props/SmallProps.js`](../../src/engine/world/props/SmallProps.js) `STONE_TEXTURES` (rocks), [`src/engine/world/props/Crags.js`](../../src/engine/world/props/Crags.js) (crags), [`src/game/Climate.js`](../../src/game/Climate.js) (sky, fog, dust), [`src/game/Scenery.js`](../../src/game/Scenery.js) (border and outer scenery) |
| **Related docs** | [Visual design](VISUAL_DESIGN.md) (the diorama look it builds on) · [Level design guide](LEVEL_DESIGN_GUIDE.md) · [Object catalog](../specs/OBJECT_CATALOG.md) (`crag`, `tree`, `rock`) · [Level format](../specs/LEVEL_FORMAT.md) (`environment.climate`) · [DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md) |

---

## 1. Goals and constraints

- **A second biome in the engine's own style.** Procedural pixel art at 16 px per unit, ramps of
  eight tones shifting violet in the shade and gold in the light, the key light at the top-left
  baked into every form, normal maps from the painted height — so arid ground sits beside
  Emberfall's meadows as the same kind of world, lit and shadowed in the same diorama.
- **Opt-in and invisible elsewhere.** Nothing changes for a level that names no arid texture and
  has no `climate`: the arid textures are painted on demand, the arid ground foliage is chosen by
  the tiles' top texture, the arid sky only by `environment.climate`. The shipped levels render
  exactly as before (same programs, same geometry, same keyframes; §9).
- **No new programs at play.** Everything the arid world shows uses the materials and shaders the
  diorama already has (TileMap's, the library's Lambert materials, the wind and foliage patches,
  Foliage, Particles): an arid level compiles the same kinds of programs at load and none later.

## 2. How a level gets it

| Part | Chosen by | Without it |
| --- | --- | --- |
| Arid ground (tops, cliffs, brims) | the level's legend naming the arid textures (§3) — custom legend characters, no new `TILE_TYPES` | — |
| Ground foliage on it | the tiles' `top` texture (§5); a blocked `T` tile on an arid top grows a thicket | the temperate grass, flowers and bushes by tile character, as before |
| Arid trees, rocks, crags | the objects: `tree` `opts.kind` / `opts.charred`, `rock` `opts.stone`, the `crag` type (§4, §6) | — |
| Arid sky, fog and dust | `environment.climate: "arid"` (§7) | the game's own 24 h palette and dust |
| Arid border and outer scenery | `environment.climate: "arid"` with `border: "forest"` / the outer scenery on (§8) | the forest of oaks, pines, birches |

A campaign may travel between climates: `applyClimate` restores the game's own keyframes on a level
without a climate.

## 3. Textures

Sixteen textures, registered by name in the TextureLibrary (`aridTextures(kit)`), painted on first
use. Tops are 64 × 64 (4 × 4 units, like every terrain top); the cliffs 32 × 32 (2 × 2 units, like
`stone_wall`); the banks 16 × 16 (1 × 1, like `dirt_side` / `grass_side`).

| Name | Use | What is painted |
| --- | --- | --- |
| `arid_dirt` | top | Ochre packed earth: half-step patches with a top-left emboss, crumbs, hairline cracks, pale wind-sorted streaks, warm and pale pebbles, dry twigs and sprigs. |
| `cracked_earth` | top | Dry clay plates (Voronoi cells ≈ 9 px) curled at their rims (lit toward the light, shaded away), dark cracks — wider at a third of the borders, dust settled in some —, fine cracks across a few plates, flakes. |
| `dry_grass` | top | The library's own grass painter on a straw ramp (golden, soil-brown in the shade), bare ochre earth in patches with the grass's shade on it, sage-green clumps, bleached seed heads, pebbles. |
| `red_sand` | top | Wind-rippled rust sand: crests and lee slopes every 8 px bending along the width, fading in patches, iron grit in the troughs, red stones. |
| `sandstone` | top | Slickrock: terraces from a contoured height field — each step a lit rim and a two-pixel shaded drop — banded sand and cream like strata seen from above, two long cross-joints, potholes with sand, sand drifted into the low terraces. |
| `redrock` | top | The same slickrock in deep red and rust (the red rock crags' and rocks' top; a top for red terraces). |
| `scree` | top | Broken stone: angular faceted stones (a lit and a shaded facet each) of mixed ramps on dark soil, fields of gravel between, the stones' shadows on it. |
| `flagstone` | top | The village's sandy paving: irregular sandstone flags, worn bevels and polished centres, sand in the joints (shaded under a flag's edge), drifts over some joints, cracked flags, chipped corners. |
| `scorched` | top | Burnt ground: char in patches, grey ash drifts, earth scorched brown, burnt stubble, cracks, charred twigs, faint embers (warm pixels, no glow). |
| `basalt` | top | Dark volcanic rock: broken plates on a rolling surface, half their borders open fractures with lit and shaded lips, vesicles, sulphur and rust stains by the joints. |
| `ash` | top | The lair's grey ash: soft paler drifts, black cinders, bone shards lying at an angle, a rust speck or two. |
| `sandstone_cliff` | side | Four 8 px strata (sand, cream cross-bedded, rust, ochre): rock pieces of a flattened periodic Voronoi (the library cliff's method) with crevices, lit ledges and rounded undersides, the hard strata overhanging and shading the one below, open joints, weathering pits, desert varnish. |
| `redrock_cliff` | side | The same in red: massive red strata, a bleached cream band, a cross-bedded maroon one. |
| `basalt_cliff` | side | Columnar basalt: columns 4–6 px wide, each lit down its left edge and shaded on its right, dark joints, slanted cross-fractures, a few warmer columns, vesicles. |
| `arid_dirt_side` | side | Dirt bank: two soil layers per unit undulating across, crumbly lit tops, broken seams, a pale rootlet, a stone. |
| `dry_grass_side` | lip | The dry grass brim: `arid_dirt_side`'s body (its painter and seed: no seam over a dirt bank), a straw lip of 3–6 px, the overhang's shade, hanging bleached blades. |

The TileMap's sets list the arid tops: `dry_grass` grows fringes and brims like grass
(`GRASS_TOPS`, `FRINGE_PRIORITY` 2); `arid_dirt`, `cracked_earth`, `red_sand`, `scree`,
`flagstone`, `scorched` receive its fringes (`FRINGE_RECEIVERS`); the tops without a direction of
their own (`dry_grass`, `arid_dirt`, `cracked_earth`, `scree`, `scorched`, `ash`, `basalt`) are
turned and mirrored per tile (`ORGANIC_TOPS`). The ripples of `red_sand` and the terraces of the
slickrock keep their direction.

### 3.1 Legend recipes

The ground of an arid level is the generator's (or the editor's) legend. Tried combinations:

| Ground | Legend entry |
| --- | --- |
| Dry grass meadow | `{ top: 'dry_grass', side: 'arid_dirt_side', lip: 'dry_grass_side' }` |
| Dry grass on a sandstone shelf | `{ top: 'dry_grass', side: 'sandstone_cliff', lip: 'dry_grass_side' }` |
| Dirt, cracked earth, scorched ground | `{ top: 'arid_dirt' \| 'cracked_earth' \| 'scorched', side: 'arid_dirt_side' }` |
| Red sand | `{ top: 'red_sand', side: 'redrock_cliff' }` |
| Slickrock terraces, mesas (blocked: `walkable: false`) | `{ top: 'sandstone', side: 'sandstone_cliff' }` · `{ top: 'redrock', side: 'redrock_cliff' }` |
| Scree slopes, the road out of the village | `{ top: 'scree', side: 'sandstone_cliff' }` |
| The village's paving | `{ top: 'flagstone', side: 'sandstone_cliff' }` |
| The high north, the lair | `{ top: 'basalt', side: 'basalt_cliff' }` · `{ top: 'ash', side: 'basalt_cliff' }` |
| An oasis pond | `{ top: 'riverbed', side: 'sandstone_cliff', water: true, walkable: false, flow: 0 }` |
| The arid border (`T`) | `{ top: 'dry_grass', side: 'sandstone_cliff', lip: 'dry_grass_side', walkable: false }` |

Cliffs read best when terraces step by whole levels (the strata change every 8 px = one level).

## 4. Trees

`tree` `opts.kind` (`TREE_KINDS`); `opts.charred: true` burns a juniper or a dead tree black. The
canopies are billboard cards at exactly 16 px per unit that face the camera (the sun in the shadow
pass), with normals out of the crown's volume, swaying in the wind — the broadleaf canopy's method.

| Kind | Built from | Notes |
| --- | --- | --- |
| `juniper` | a lumpy root flare, two or three crooked stems (tube chains) with side branches, flat pads of wide 2 × 1 cards (`juniper`: a flat cloud of scale-leaf tufts, a few dusty blue berries), a dead silver branch now and then | Gnarled and low (3–4.5 u); the pads in layers at different heights. Charred: `bark_charred`, a few sparse burnt pads. |
| `deadwood` | a tapering trunk (now and then snapped: a capped stump and splinters), 3–5 limbs forking twice, twigs | Sun-bleached silver-grey (`deadwood`) or charred; barely sways. |
| `palm` | a curved trunk of old frond bases (`palm_trunk`), 12–15 arching fronds (strips folded into a shallow V, `palm_fronds` u 0–0.5), 4–6 dead fronds hanging (u 0.5–1), date clusters | Heights 5–8; the crown sways most of all. |
| `cypress` | a short trunk, a dark core (a lathe shell of `cypress`), 1 × 2 flame cards (`cypress_leaves`) spiralling up it | Tall and narrow (6–9 u), dark green. |

## 5. Ground foliage

GroundDetail chooses the arid fields by each tile's `top` texture (`ARID_GROWTH`), on their own
random stream — the temperate fields of a level keep their layout. Four instanced fields, each one
draw call (big levels: split like the others): `Foliage:arid-grass` (`dry_tuft`,
`dry_grass_tall`), `Foliage:arid-shrubs` (`scrub`, `agave`, `thornbush`, `prickly_pear`; casting
shadows), `Foliage:arid-clutter` (`pebbles`, `bones`, `cinders`), and reeds beside the water of an
oasis. Their sprite strips are painted only when a level has arid ground.

| Top | Dry tufts per tile (tall share) | Shrub chance (scrub · agave · thornbush · prickly pear) | Pebbles · bones |
| --- | --- | --- | --- |
| `dry_grass` | 3, more in clumps (0.3) | 0.07 (0.5 · 0.15 · 0.25 · 0.1) | 0.04 · 0.004 |
| `arid_dirt` | 0.45 (0.15) | 0.06 (0.5 · 0.2 · 0.15 · 0.15) | 0.12 · 0.008 |
| `cracked_earth` | 0.1 | 0.01 (thornbush mostly) | 0.07 · 0.012 |
| `red_sand` | 0.25 (0.2) | 0.05 (0.45 · 0.35 · 0.05 · 0.15) | 0.08 · 0.006 |
| `sandstone`, `redrock` | 0.08 | 0.015 | 0.1 · — |
| `scree` | 0.06 | 0.01 | 0.25 · 0.004 |
| `flagstone` | 0.04 (weeds between the flags) | — | 0.02 · — |
| `scorched`, `basalt`, `ash` | — | — | cinders 0.03–0.06 · bones up to 0.03 (ash) |
| blocked `T` on an arid top | 2 (0.55) | 0.5 (0.45 · 0.1 · 0.4 · 0.05) | 0.05 · — |

Villagers' clearings keep only short tufts; the free-ground test keeps everything off props.

Since 2026-10-22 *The Bells of Evermere*'s season families grow through the same per-tile routine
(`growTile` in [`GroundDetail.js`](../../src/game/GroundDetail.js), their tables the season kit's
`SEASON_LAND.growth`, on a stream of their own); the arid fields and their draws are unchanged
([SEASONS_LOOK.md §5](SEASONS_LOOK.md#5-ground-growth)).

## 6. Rocks and crags

**Rocks** (`rock` `opts.stone`: `sandstone`, `redrock`, `basalt`; absent or `''` the mossy grey of
old): the same boulder with a leaning stone and pebbles, faceted, its walls in the stone's cliff
texture (strata on a sandstone boulder), its top in the stone's top; layered stones break flatter
(`STONE_TEXTURES`).

**Crags** (`crag`: `opts.kind`, `opts.stone`, `opts.height` 1–24, `opts.width` 0.8–14, `rotation`)
are built as the rock they are — strata. A slab is an irregular polygon (one outline per crag, with
notches for fissures) extruded half a unit or a whole one; a hard stratum juts out as a ledge, a soft
one is worn back; the walls wear the cliff texture with v = the world height, so the painted strata
line up with the geometric ones; a band under each overhang is shaded; the ledges and the top wear
the top texture. Flat-shaded facets, ground occlusion at the foot, shadows from every part.

| Kind | Shape | Colliders |
| --- | --- | --- |
| `spire` | a tapering tower, its axis wandering, hard ledges every 2–4 strata, a bulging waist, fissures, a broken leaning tip with a chip | one circle at the foot |
| `mesa` | a flat-topped table (`width` the long diameter, 0.72–1 as deep), ledged walls, a talus apron with fallen blocks, now and then a butte on top | circles along the long axis |
| `arch` | one profile — two legs and a span over an elliptic opening — swept with a bevelled cross-section, thicker legs flaring at the foot, fallen blocks | one circle per leg; the opening walkable |
| `pillar` | a column with straight walls and a few ledges; of basalt a hexagonal prism | one circle |
| `boulders` | a pile: one big block, a few leaning on it, small stones around | one circle per block |
| `hoodoo` | a flared, wavy stem of soft stone under a wide, darker cap that overhangs it (with an underside) | one circle at the foot |

## 7. The climate (`environment.climate: "arid"`)

`Climate.applyClimate(game, env)` (on every level the game applies) shows the climate's sky on the
lighting: `ARID_KEYFRAMES` — the engine's thirteen keyframe names and hours, so the HUD's phases
are unchanged — through `lighting.setKeyframes`; the game's own keyframes again for a level without
a climate (`showClimateSky`, shared with the editor; nothing is touched when the climate does not
change). The fog is the horizon's colour, so the haze is dusty. The camera dust is made with
`climateDust(env)`'s overrides (World's atmosphere, the editor's preview).

| Hour | Sky (top · horizon = fog) | Sun | Shade fill (sky · ground) | Fog · exposure | The intent |
| --- | --- | --- | --- | --- | --- |
| noon 12.2 | `#5a94de` · `#e8e2d2` | `#fffaf0` × 3.9 | `#b2cae8` · `#a08058` × 1.02 | 0.0102 · 0.95 | a pale, hazy blue; a hard white sun; short shadows (the sun at ≈ 68°) |
| golden hour 17.2 | `#46448e` · `#f8a066` | `#ffb062` × 5.6 | `#666cd0` · `#6a4e4a` × 1.44 | 0.0104 · 1.03 | molten orange light, long violet shadows, the haze glowing |
| night 21.4 / 0.0 | `#050a20` · `#30264a` | moon `#7a96f2` × 1.0 | `#3654bc` · `#251c2c` × 1.58 | 0.0098 · 1.36 | deep blue overhead, a warm horizon |

Clouds stay at 0.12–0.25 all day (dry air). The dust: 190 motes (120 in the temperate game), 0.06–0.14
units, a warmer gold `#ffd596`, drifting with the wind (`windInfluence` 0.45).

## 8. The arid border and outer scenery

With `climate: "arid"` Scenery's scatter grows the blocked `T` tiles with **junipers, sun-bleached
dead trees and small rock spires** (`crag` spires, their stone from the tile's top: basalt on
basalt / ash / scorched, red rock on red sand / red rock, else sandstone) — about 0.6 per tile,
spires and dead wood more often in the north — with the temperate scatter's rules for the camera
(no tall growth in the south rows or the inner side columns, the south gap, open map edges). The
outer ground scatters the same, sparser (0.42 of the forest's chance); above the foot of the
northern mountains only rock spires stand. `sceneryProp` builds an entry (a tree, or
`crag:<stone>`).

The outer relief (`makeOuterHeight(tileMap, { climate })`) continues the map's edges as before,
then rises into foothills behind the north edge — terraced, rock bands every 3 units with steep
risers — and a range of tall bare peaks (ridged noise, up to ≈ 85 units), with terraced mesas to
the east, west and south. The outer ground wears
`arid_dirt` tinted sun-bleached with distance, red sandstone on its steep faces and pale grey on the
peaks.

## 9. Cost and verification

- **Programs**: none new at play; an arid level compiles its programs at load like any level
  (`sandbox/arid.valley.json` checks the count after a full day equals the count after load: 50
  in the test valley).
- **Draw calls**: a crag is two batches' worth of geometry (its stone's top and wall materials,
  merged with the level's props); each arid foliage field one call; the arid border's spires join
  the border trees' batch (two materials more).
- **Painting**: the sixteen textures ≈ 130 ms together (on demand: a level paints the ones it
  names); the sprite strips a few ms.
- **Shipped levels**: Emberfall, Starfall Vale, Gildhaven and Cinderwatch Pass fingerprinted
  before and after (TASK_PLAYBOOKS §16): the same geometry hash, programs, stats, keyframes and
  dust; with the moving sprites hidden and the clock stopped, the same list of draws (main, shadow
  and post passes) and triangles at noon, golden hour and night.

### 9.1 Measured

The test valley (56 × 44, every arid asset; GTX 1060, 1600 × 900, the diorama look), three places
× two camera distances (30, 42) × three hours (`sandbox/arid.valley.json`, 2026-10-15):

| | Noon | Golden hour | Night |
| --- | --- | --- | --- |
| Draw calls (scene, incl. shadows) | 92–116 | 93–115 | 93–115 |
| GPU per frame, minimum (scene + DOF + bloom + output) | 2.1–3.1 ms | 2.1–2.3 ms | 2.0–2.4 ms |

The largest stages: the scene ≤ 1.63 ms, DOF ≤ 1.23 ms.

### 9.2 Checks

```bash
npm run check -- --page=game.html --query=autostart=1 --out=arid_valley --wait=3000 --fps=0 --script=sandbox/arid.valley.json   # the valley at noon, golden hour, night
npm run check -- --page=editor.html --query=new --out=arid_editor --wait=2500 --fps=0 --script=sandbox/arid.editor.json        # the editor's preview: the climate on and off
npm run check -- --page=sandbox/arid.html --query= --out=arid_page --fps=0                                                     # the textures and sprites
```

`sandbox/arid.js` exports `aridValley({ hour })`, the test level (every arid texture as a top and as
a cliff, every tree kind and the charred ones, every rock stone, every crag kind, an oasis, the arid
border), for `__luminati.playLocal`.
