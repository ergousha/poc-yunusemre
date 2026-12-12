# The seasons' look

The look under the frost of *The Bells of Evermere*: a spring of young grass and cherry blossom, a
summer cove of warm limestone and pale sand, an autumn of russet grass, maples, golden birches,
wheat and stubble, a winter of snow, ice, snow-laden pines and bare trees under an aurora. Each
region of the campaign is frozen until its bell rings and was always its season underneath; this
page is the design of that season — what it is made of, how a level gets it, how to build with it,
what it costs. Every number was read from the code; change it there and here together.

| | |
| --- | --- |
| **Status** | Built 2026-10-22 for *The Bells of Evermere* (the seasons package of [EVERMERE_CAMPAIGN.md](../contracts/EVERMERE_CAMPAIGN.md) §6.2); any level may use it. |
| **Audience** | Level authors and generator writers building season ground; artists tuning it; engineers and AI agents touching its modules. |
| **Source of truth** | [`src/engine/pixel/textures/seasons.js`](../../src/engine/pixel/textures/seasons.js) (textures), [`src/engine/world/props/SeasonTrees.js`](../../src/engine/world/props/SeasonTrees.js) and [`Trees.js`](../../src/engine/world/props/Trees.js) (trees), [`src/engine/pixel/SeasonSprites.js`](../../src/engine/pixel/SeasonSprites.js) (sprites; `SEASON_GROWTH`, `SEASON_FAMILIES`, the crops — ground growth placed by [`src/game/GroundDetail.js`](../../src/game/GroundDetail.js)), [`SeasonTrees.js`](../../src/engine/world/props/SeasonTrees.js) `SEASON_MIX` / `SEASON_OUTER` / `seasonRelief` (border and outer scenery, read by [`src/game/Scenery.js`](../../src/game/Scenery.js)) — all in the season kit, `SEASON_LAND`, [`src/game/Climate.js`](../../src/game/Climate.js) and [`src/game/season/SeasonLook.js`](../../src/game/season/SeasonLook.js) (keyframes, the aurora's light), [`src/engine/lighting/Sky.js`](../../src/engine/lighting/Sky.js) (the aurora in the sky), [`src/game/CinematicLook.js`](../../src/game/CinematicLook.js) (`streakThreshold`) |
| **Related docs** | [The arid look](ARID_LOOK.md) (the model: a second biome in the engine's style) · [Cinematic look](CINEMATIC_LOOK.md) · [Level format](../specs/LEVEL_FORMAT.md) (`environment.season`, `aurora`, `cinematic.streakThreshold`, `foliage.cropAreas`) · [EVERMERE_CAMPAIGN.md](../contracts/EVERMERE_CAMPAIGN.md) |

---

## 1. Goals and constraints

- **A season under the snow.** Every asset is seen twice: frozen (the thaw package's patch — snow
  on up-facing surfaces, the colour drained elsewhere) and thawed. A canopy reads as "a season
  under snow" frozen and bursts into colour thawed; the ground growth and the crops carry their
  colour on the sprites' lower halves, which the frost leaves.
- **The visual critic's rules** (the concept review of the campaign): blossom ≈ 70 % white and
  cream, its pinks on the lilac side so the cinematic grade's orange turn lands on sakura, not
  salmon; cool counterweights in autumn (dark pines, slate, chicory blue); warm limestone, never
  above `#d8ccb0`; lit snow at `#dfe8f4` at most; the aurora as **light** in play (the camera
  looks north and down: the sky is not in frame) and as sky only in low, lifted shots; no streaks
  off sunlit snow.
- **Opt-in and invisible elsewhere**, as the arid look: nothing changes for a level without a
  `season`, an `aurora` or a season texture (the shipped levels render as before: §9), and nothing
  of it is in the game chunk but the readers, the tables and the sky's shader text (§9).
- **No new programs at play.** Every season asset uses the materials the diorama has (TileMap's,
  the library's Lambert materials, the wind and foliage patches, Foliage); one more material per
  canopy texture, the same program.

## 2. How a level gets it

| Part | Chosen by | Without it |
| --- | --- | --- |
| Season ground (tops, cliffs, brims) | the level's legend naming the season textures (§3) — custom legend characters, no new `TILE_TYPES`; such a legend loads the season kit | — |
| Ground growth on it | the tiles' `top` texture (§5); a blocked `T` tile on a season top grows its family's thicket | the temperate grass, flowers and bushes by tile character |
| Crops | `environment.foliage.cropAreas` (§5.1) | — |
| Season trees | `tree` `opts.kind`: `blossom`, `maple`, `goldbirch`, `snowpine`, `bare` (§4) | — |
| Border mix, outer relief and ground | `environment.season` with `border: "forest"` / the outer scenery on (§6) | the temperate forest, hills and dark grass |
| Sky keyframes | `environment.season` (§7) — only where the default palette fails | the game's own 24 h palette |
| The aurora | `environment.aurora` (0–1; a level `state` may change it) (§8) | none: the sky's `uAurora` at 0 |
| Lens-streak threshold | `environment.cinematic.streakThreshold` (1.2–3) on the cinematic look | the look's own 1.0 |

`season` loads the season kit (`levelNeedsSeasonKit`: the textures, trees and sprites — a chunk of
its own); `season` or `aurora` loads the season's look (`Climate.loadSeasonLook`: the keyframes and
the aurora's light — a second small chunk) and makes `game.season`. A level with neither has
`game.season === null` and the aurora uniform at 0. `season` is orthogonal to `climate`: an arid
level ignores it (the arid sky, scatter and ground win).

## 3. Textures

Seventeen terrain textures (`SEASON_TEXTURE_NAMES`, ./names.js — frozen names: the generator's
legends use them) and six for the trees (`SEASON_TREE_TEXTURE_NAMES`, §4). Painted on first use, by
the painters' method of the library and the arid set: colour and a height field on a seamless
surface, the key light at the top-left baked into the forms, ramps of eight tones shading toward
violet and lighting toward warm. Tops 64 × 64 (4 × 4 units), cliffs 32 × 32, banks and brims 16 × 16.

| Name | Use | What is painted |
| --- | --- | --- |
| `spring_grass` | top | The library's grass on a young six-tone ramp (lush, yellow in the light), clover patches, a few daisies and buttercups. |
| `blossom_grass` | top | The young grass with drifts of fallen petals in a noise field — ≈ 70 % white and cream, the rest lilac pink, one in twelve a whole blossom (a pale ring, a pink eye). |
| `spring_grass_side` | lip | The library's grass brim (`grass_side`) with its greens re-toned, tone for tone, to the young ramp. |
| `autumn_grass` | top | The library's grass on a russet ramp (golden straw lit, violet-brown shade), green clumps still holding on, fallen leaves, a few blue chicory stars. |
| `autumn_grass_side` | lip | The grass brim re-toned to the russet ramp. |
| `stubble` | top | A harvested field: soil in rows every 8 px (a crest, a furrow), cut stalks on each crest every 2–3 px (a dark foot, a lit tip), a little loose straw in the furrows, weeds. Not turned per tile. |
| `fallen_leaves` | top | Dark soil carpeted in two layers of pointed leaves — reds, oranges and golds in broad patches (one colour family a patch: areas, not confetti), a few brown — each with a lit rim, a vein and a shadow on what lies below. |
| `limestone` | top | A limestone pavement: big clints (≈ 1.3 u) in courses (the joints mostly one way) with rounded rims lit at the top-left, grykes with turf on both lips and a soil floor a few tones down — a third grown over —, solution pits in clusters, runnels, gold and grey lichen. ≤ `#d8ccb0`. Dark grykes every way read as cracked dry mud (review EV-40). |
| `limestone_cliff` | side | Beds of 4 or 8 px (their tops on multiples of 4) undulating a pixel, cut into blocks by joints that stop short in places, a worn lit top to each bed, dark bedding planes, rain streaks, lichen. |
| `cove_sand` | top | Pale warm grains (dithered half tones), damp patches a tone darker, white and pink shells, small limestone pebbles; no ripples (it turns per tile). |
| `slate_cobble` | top | Blue slate setts in bonded 8 px rows, each with a lit top-left edge, its grain, a few plum slates, dark joints. |
| `frost_cobble` | top | Rounded cold stones (7 × 7 cells) domed toward the light, rime over their lit upper part (densest at the rim), thin joints of packed snow. |
| `snow_top` | top | Soft drifts from a height field — lit faces at the warm white (`#dfe8f4` at most), lee slopes violet-blue —, sastrugi ridges, one-texel glints, a twig and two stones poking through. |
| `snow_path` | top | Packed blue-grey snow, two slush ruts with a dark wet line, footprints in pairs, earth specks. Not turned per tile. |
| `snow_side` | side | A snowy bank: cold stone in two beds per unit, a snow cap on each ledge (lit rim, soft lower edge), the cap's shadow below. |
| `ice_top` | top | Thick ice: deep teal-blue in a noise field, white fractures with a dark side, bubbles and frost feathers, snow dust. |
| `ice_cliff` | side | Fracture planes 3–8 px wide, each broken into facets by slanted cracks every 10–20 px (a dark crack over a chipped lit lip), lit at its left edge and deepening to the right, short glints inside the ice, a bright rim on some, snow on a few ledges. |

The season kit registers them where the engine looks tops up when it loads (SeasonTrees.js; review
EV-24: nothing of the seasons in the static graph): TileMap's `registerTops` — `spring_grass` /
`autumn_grass` (priority 2), `blossom_grass` / `fallen_leaves` (1) grow fringes and brims like grass
(`GRASS_TOPS`, `FRINGE_PRIORITY`); stubble, limestone, the cove's sand, both cobbles and the snow
path receive them (`FRINGE_RECEIVERS`); the tops without a direction of their own are turned per
tile (`ORGANIC_TOPS`) —; LevelMap's `registerTopColors` for the 2D and world maps; the minimap's
`registerMapClasses`, G's nearest classes (G has no snow colour, so snow, ice and limestone take the
pale stone's). A level is built after its kit has loaded, so it sees them; one without the kit never
names those tops. While a level is frozen (the thaw field, `environment.frost`) the minimap wears
snow and ice instead (`setMapTint`, SeasonLook.js `FROZEN_MAP`: land `#dfe8f4`, trodden ground
`#b4c4dc`, water `#cfe8f0`; review EV-74), its own colours again after the bell and on every level
applied.

### 3.1 Legend recipes

The generator's legend (`tools/evermere/common.mjs` `legendFor(season)`) uses:

| Ground | Legend entry |
| --- | --- |
| Young grass · grass strewn with blossom | `{ top: 'spring_grass' \| 'blossom_grass', side: 'cliff', lip: 'spring_grass_side' }` |
| Autumn grass · fallen leaves | `{ top: 'autumn_grass', side: 'cliff', lip: 'autumn_grass_side' }` · `{ top: 'fallen_leaves', side: 'dirt_side', lip: 'autumn_grass_side' }` |
| Stubble | `{ top: 'stubble', side: 'dirt_side' }` (with a `cropAreas` stubble field on it) |
| Limestone headland, its cliffs (blocked) | `{ top: 'limestone', side: 'limestone_cliff' }` |
| The cove's beach | `{ top: 'cove_sand', side: 'limestone_cliff' }` |
| Streets | `{ top: 'slate_cobble' \| 'frost_cobble', side: 'stone_wall' }` |
| Snow, a trodden path, a snowy bank (blocked) | `{ top: 'snow_top' \| 'snow_path', side: 'snow_side' }` |
| Ice, an ice cliff (blocked), stairs cut in ice | `{ top: 'ice_top', side: 'ice_cliff' }` · `{ top: 'snow_path', side: 'ice_cliff', riser: 'ice_cliff', stairs }` |
| The border `T` | the season's ground, `walkable: false` (spring / autumn grass, limestone, snow) |

## 4. Trees

`tree` `opts.kind`. The broadleaf kinds are Trees.js `buildBroadleaf` with a shape of their own
(`BroadleafKind`: canopy texture, tint, clusters, crown, flattening, trunk, card; `birch` the
slender shape, `bark`, `litter`, `inner` — the inner cards' shade, 0.5 by default); the snow pine is
`buildPine` with its own tiers. The built-in kinds build byte-identically (the `birch` shape and the
autumn litter became data fields with the same draws).

| Kind | Built from | Notes |
| --- | --- | --- |
| `blossom` | a wide, flat crown (crown 0.5, flattening 0.62, 11–14 clusters), `leaves_blossom` cards, `bark_cherry` | `leaves_blossom`: the library's foliage clumps on a pink-white ramp whose shade runs to a sakura rose (`#b06a84 #e6a6be #f2bcd6 #f8d4e2 #fbe2ea #fef0f4`: the lit tones a pink white, not cream — review EV-70), tiny blossoms on the lit rims, young green leaves in the shade. Tint `[1.1, 0.99, 0.97]`, inner cards 0.72: white blossom in shade reads rose — not slate, not hydrangea purple — under the grade. The lit crowns' hue is the cinematic grade's (its warm highlights, `highlightsTint`): the pink-white tones moved it ≈ 30° → 20–30° (sakura to the eye); a cooler tint `[1.02, 0.97, 1.0]` did not move it and doubled the lilac in the shade (the plot at 9: 16 → 39 %). |
| `maple` | an oak-like crown, `leaves_maple` (red-orange ramp `#5a1e26 … #f8c868`), leaves at its foot | the darks lifted: backlit at golden hour the shade reads red, not brown murk |
| `goldbirch` | the birch's shape, `leaves_gold` (`#3e2a12 … #faea94`) | the birch's own tint is for green leaves: gold keeps 1 |
| `snowpine` | the pine's tiers with `pine_snow`: needles in a cold blue-green, a pillow of snow on each frond (deepest at the spine, lit left, blue in its shade), snow on a third of the tips | baked in: the Rimeholt pines never thaw |
| `bare` | a tapered trunk forking at 0.4–0.5 of the height into 4–5 rising limbs, each forking twice (twigs ≥ 0.035 u: half a texel), a leader; `bark_frost` (the library's bark re-toned grey) | no cards: a silhouette; the thaw patch lays snow on its upper faces |

## 5. Ground growth

Chosen by the tile's top (`SEASON_GROWTH`, read by GroundDetail through the kit's `SEASON_LAND`), grown by the arid ground's method (`growTile`, the
arid scatter generalised — its draws unchanged) on a stream of their own (`seed + 7351`), into the
fields of five families (`SEASON_FAMILIES`; each family's fields: grass, accents, clutter, reeds —
one draw call each, only where it grows):

| Family (tops) | Grass (tuft · tall) | Accents | Clutter |
| --- | --- | --- | --- |
| spring (`spring_grass`, `blossom_grass`) | young tuft · tall grass with cow parsley | daisy, pink campion (lilac side), primrose, bluebell, bush, fern | a drift of fallen petals (blossom grass: 1 tile in 4), a stone |
| autumn (`autumn_grass`, `fallen_leaves`, `stubble`) | russet tuft · tall grass with pale seed heads | a red maple bush, bracken, mushrooms, chicory (blue: the cool counterweight) | leaf piles, red and gold |
| coast (`cove_sand`) | marram · tall marram with straw spikes | thrift (sea pink), sea campion, a stone | shells, a stone |
| headland (`limestone`) | young turf · marram | thrift, sea campion, bush, fern | shells, a stone |
| winter (`snow_top`, `snow_path`) | dry tufts with snow tips and a snow cushion · tall stems capped with snow | a bare twiggy shrub with snow along its twigs, a stone | a snow-capped stone, fallen twigs |

The 28 sprite kinds (`SEASON_SPRITE_KINDS`) are the season kit's, registered with
`registerPropSprites` when it loads and kept out of `PROP_SPRITE_KINDS` (the hashed baseline).

### 5.1 Crops (`foliage.cropAreas`)

`[{ x, z, w, h, kind }]` — world rects, `kind` `wheat` or `stubble`: rows across the area every
0.5 u, a plant every 0.3 u (jittered, smaller at the field's edge), on walkable dry ground off the
props and the villagers' clearings, on their own stream (`seed + 9157`). All the wheat of a level is
one field (one draw call, casting shadows: frames `wheat` and `wheat_ripe`), all the stubble another
(`stubble_tuft`, now and then a stook — `sheaf`). A 15 × 13 field is ≈ 1,300 instances. Each area is
clipped to the map and a level grows at most `CROP_BUDGET` (24,000) plants, all fields together
(review EV-15: the format keeps 32 fields; 32 map-sized ones planted crops for seconds).

## 6. Border and outer scenery

With `season`, Scenery's scatter keeps the temperate positions and random sequence and picks the
kinds from the season's mix (`SEASON_LAND.mix`; a level's `forest.areas` still win — `FOREST_KINDS` now
lists the five season kinds too):

| Season | North rows | Dense blobs | Elsewhere |
| --- | --- | --- | --- |
| spring | pine 45 %, birch 25 %, blossom 30 % | blossom 62 %, oak | blossom 45 %, oak 30 %, birch 15 %, pine 10 % |
| summer | pine 60 %, oak | pine 55 %, oak | oak 60 %, pine 30 %, birch 10 % |
| autumn | pine 45 %, golden birch 20 %, maple 20 %, autumn 15 % | maple 45 %, autumn 30 %, pine 25 % | maple 35 %, golden birch 20 %, autumn 25 %, oak 10 %, pine 10 % |
| winter | snow pine 85 %, bare | snow pine 75 %, bare | snow pine 60 %, bare |

The outer ground (`SEASON_LAND.outer`): spring `spring_grass`, summer `limestone` (pale near the map,
olive scrub on the far hills), autumn `autumn_grass`, winter `snow_top` (blue-grey on steep faces);
the relief (`makeOuterHeight` with `season`, `SEASON_LAND.relief`): in summer, where the map's edge is water at its north,
east or west side, limestone headlands rise 3–6 u within 4.5 u of it — a cove, never a sea running
out at an edge (the south, toward the camera, stays low); in winter ridged foothills and sharper
crests on the far range, no higher (the aurora must clear them in a lifted shot).

## 7. The seasons' keyframes

`Climate.applyClimate` (every level applied) shows the season's sky — the lighting's own keyframes
with the season's retouches (`SEASON_KEYFRAMES`, by keyframe name; the same names and hours) —
once the season's look is loaded (`seasonReady`: the game awaits it before the level's first frame,
see the report's edit to `Game._buildLevel`). Only where the default failed under the cinematic look
at the campaign's hours:

| Season | Keyframes | Why |
| --- | --- | --- |
| spring | pink dawn, sunrise, morning: a near-neutral sky fill (`#b4a6cc` / `#c4bed2` / `#c6cad8`) over a warm bounce (`#7c5e50 … #806c4c`), a soft rose dawn horizon, the morning sky `#5b8fd8` / `#e6eef2`; purple dusk and blue hour (Evermere at 19.9 under snow): fill 1.5 / 1.4 (`#5658b0` / `#4462c0`), a snow bounce `#2c3050`, exposure 1.2 | white blossom in a blue fill read slate blue, in a lilac one hydrangea purple (the grade turns shadows teal); the hub's blue hour: a fill of 2.1 at exposure 1.48 lifted it out of the dark but read milky (review EV-07) — now deep blacks, sRGB p2 8, p50 42–53 at the play camera |
| summer | morning, noon: a deeper top `#3f80dc` / `#3a7ee0`, a pale sea haze `#d2e6f2` / `#cfe6f4` | the cove's clear mid-morning |
| autumn | afternoon (fill 1.5 `#a4a2dc`), golden hour (fill 2.0 `#9890d8`, a warm bounce `#a87850`, sun 5.4) | Amberfield at 16.6 is backlit: coloured shade, not murk (VQ-09) |
| winter | night, late night (fill 1.8 `#4862bc`, a stronger moon 1.15, exposure 1.42), pre-dawn; pink dawn and sunrise rose-gold — a warmer, stronger low sun (`#ff9a66` 2.7, `#ffae6e` 3.1), a rose sky fill (`#d498b4`, `#e0a6b4`) over a plum bounce, exposure 1.12 / 1.1 | a readable blue night, not black (LIT-03); the Bell Court's dawn (the glide to 6.7) read grey-mauve under the default's lilac fill — rose-gold now (review EV-72: mean chroma 0.118 → 0.155, warm pixels 14 → 73 %) |

**Lamplight under falling snow at night** (`SNOW_NIGHT_LAMPS` in `season/SeasonLook.js`, run by
`game.season` after the weather; KNOWN_ISSUES EVM-04, review EV-07). The hub's blue hour drained the
lamps' pools: under the snow weather's grade (saturation −0.42, temperature −0.3) and the night's
desaturation (`NIGHT_DESATURATION` 0.22 × the night) a lamp's warm light on the snow only cancelled
the blue fill it shares the snow with — the pools read pink-grey (sampled `#aa9da6`, HSV saturation
0.08). By the falling snow (the weather's `snow`) × the night factor, every frame: the lamps — the
world's `nightOnly` point lights, never a fire (`fire: warm` braziers keep theirs) and never a combat
VFX light — × 2.7, so a pool beats the fill; the grade's saturation + 0.22 (the night's
desaturation given back) and temperature + 0.11. At the hub's 19.9 (night 0.89): lamps × 2.5,
saturation 0.40 → 0.60, temperature −0.24 → −0.14. Only a level with a season look runs it, and only
the hub has snow falling (the R key is off in the campaign; no story sets `snow`); the editor's
preview does not show it. Measured with `sandbox/seasons.bluehour.json` (below): the share of
**warm** pixels (hue 12–62°, HSV saturation and value ≥ 0.2) over the frame and within 5 u of the
lamps in view, and of **cold** ones (hue 190–260°), at the play camera:

| View (1280 × 720 / 1920 × 1080) | warm % before → after | near the lamps % | cold % |
| --- | --- | --- | --- |
| the square (50, 22) — its four lamps at the frame's edges | 0.76 → 2.45 / 0.79 → 2.43 | 0.02 → 1.34 / 0.02 → 1.39 | 76.8 → 76.8 / 76.6 → 76.6 |
| the square's west side (39, 21) | 0.88 → 5.39 / 0.88 → 4.60 | 0.16 → 5.87 / 0.19 → 4.91 | 65.8 → 55.2 / 66.5 → 57.3 |
| Bell Street, the quay's lamps (49, 32) | 0.11 → 1.61 / 0.11 → 2.11 | 0.19 → 2.51 / 0.15 → 3.24 | 77.3 → 62.5 / 76.2 → 60.4 |
| the lake (52, 48) | 0.01 → 1.05 / 0.01 → 1.46 | 0.01 → 3.89 / 0.02 → 5.50 | 77.1 → 66.4 / 75.3 → 66.1 |
| the mill pond (14, 44) | 2.00 → 11.6 / 1.41 → 7.47 | 0.27 → 37.6 / 0.11 → 18.7 | 66.5 → 60.0 / 68.5 → 63.1 |
| the graves (20, 64) | 0.11 → 1.18 / 0.12 → 1.47 | 0.28 → 4.62 / 0.31 → 5.74 | 73.6 → 70.9 / 73.0 → 69.9 |

The frame's median luminance rises 0.00–0.05 (p2 stays 0.02–0.04: the blacks stay deep); the
programs stay 70 (at load = after). Tried on the quay (every light × the factor, the grade by
hand) and left: the lights alone × 3 (pools pink-white, warm 0.39 %), the saturation alone + 0.1
(0.15 %: the blue gains, the pools hardly), the saturation + 0.2 and the lights × 2.5 with the blue
hour's fill × 0.8 instead of the temperature (0.66 %, against 1.98 % with + 0.1 temperature).

## 8. The aurora

**As light** (`game.season`, `SeasonLight.update` after the weather): the strength — `envNow.aurora`,
eased over ≈ 3 s (a state may set it, e.g. 0 at the court's dawn) — × the night factor pulls the
hemisphere fill (0.75), the fog colour (0.55; the water reflects it, so ice carries it) and the
moonlight (0.3) toward a hue that drifts between green `#2fa080` and violet `#6a46b0` over 64 s and
41 s periods, lingering near the ends, each colour at its own brightness. Rewritten every frame after
the lighting's own update: nothing accumulates, no light is added.

**As sky** (`Sky.js` `aurora()`, behind `uAurora` — 0 everywhere else: the branch is skipped): on
the cloud pixel grid, a wavering foot at ≈ 4–7° over the horizon (the play camera can only look
down; mountains of the temperate outer range reach ≈ 10–15° from a lifted camera), fine vertical
rays drifting along it, folds, green at the foot through teal to violet aloft, a rose fringe at the
top, mostly in the north (fading out ≈ 110° from it), banded in six levels, ≤ 0.8 linear (below the
bloom). Seen in shots like `{ pitch: 4, distance: 30, fov: 50–56, lift: 22–24 }`; the depth of field
softens it at a distance.

## 9. Snow, streaks and cost

- **Streaks**: `environment.cinematic.streakThreshold` (1.2–3) sets the cinematic stage's
  `streakThreshold` (bright-pass energy above the bloom's threshold) in `applyLevelLook`, beside
  `streaks`, on every level applied; absent, the look's 1.0 again. A level state's `streaks`
  (`environment.states[].streaks`) is the effective environment's (`envNow`): `applyStateLook`, the
  game's `'env'` listener on the cinematic look, writes it and the level's threshold at an arrival
  whose story holds the state and on a live change, and a combat level's `CombatLook` takes it as
  its baseline (Rimeholt: 0.25 at night, 0.6 in the epilogue's morning; probe
  `sandbox/seasons.streaks.json`). A level without `states` is never touched after its arrival.
- **Snow's HDR** (`postfx.sceneTarget` read back, the brightest channel): the snow plot at 10.5 —
  p95 0.81–0.83, 7.5 — 0.37; the frozen plots (the foundation's snow cover, `frost` weather) — spring
  7.5 p95 0.61, summer 10.5 0.89, autumn 16.6 0.87; lamps and fires 5–7.6 (they streak). Under 1.5
  everywhere: sunlit snow does not streak.
- **Programs**: none new at play (each plot: the count at load = after its views and an hour's
  sweep — 54, 51, 53, 51, 51).
- **Draw calls** (scene incl. shadows, the plots at the play camera, a lifted and a high view):
  spring 74–93, summer 72–73, autumn 90–113, winter 67–75; the campaign's stub levels 58–148.
- **Chunks**: what every level downloads (the game entry's static closure) carries 3.8 kB of the
  seasons (minified, over the engine before them): the aurora's GLSL 0.87, Climate 0.77, GroundDetail
  0.56, Scenery 0.56, the minimap's classes and tint 0.47, TileMap 0.23, the rest < 0.15 each. The
  tables and their placement — the growth families, the crops, the forest mixes, the outer ground and
  relief, the tops' sets, colours and map classes — are the season kit's (`SEASON_LAND` and the
  registries, review EV-24: the closure 1,699,968 → 1,696,247 B). The season kit 102.4 kB (textures,
  trees, sprites, growth), the season's look 2.63 kB. `check-chunks' reads the game chunk at
  357.65 kB: the kit imports TileMap, LevelMap and the minimap, so they left the game chunk for
  shared chunks that every level still downloads — the closure is the measure, not that number.
- **Shipped levels**: Emberfall, the hamlet, Brightwater, Starfall, Cinderwatch and Gildhaven
  fingerprinted before and after (TASK_PLAYBOOKS §16): the same programs (57, 54, 57, 59, 63, 59),
  stats, trees, foliage and colliders; draw calls and triangles within the villagers' wobble; frozen
  frames alike. The arid valley's checks pass (50 programs).

### 9.1 Checks

```bash
npm run check -- --page=sandbox/seasons.html --query= --out=seasons_atlas --fps=0                                       # the textures, trees' textures and sprites
npm run check -- --page=game.html --query= --out=seasons_spring --wait=0 --fps=0 --script=sandbox/seasons.spring.json    # also .summer, .autumn, .winter, .winterday
npm run check -- --page=game.html --query= --out=seasons_aurora --wait=0 --fps=0 --script=sandbox/seasons.aurora.json    # the aurora: sky, light, easing out
npm run check -- --page=game.html --query= --out=seasons_frozen --wait=0 --fps=0 --script=sandbox/seasons.frozen.json    # spring, summer, autumn frozen
npm run check -- --page=editor.html --query=new --out=seasons_editor --wait=2500 --fps=0 --script=sandbox/seasons.editor.json   # the editor's preview
npm run check -- --page=game.html "--query=campaign=bells-of-evermere&autostart=1&new=1&story=waking" --out=seasons_campaign --wait=0 --fps=0 --width=1280 --height=720 --script=sandbox/seasons.campaign.json   # the Blossomwood frozen, tolled and thawed (the minimap too), the hub's close-ups
npm run check -- --page=game.html "--query=campaign=bells-of-evermere&autostart=1&new=1&story=waking" --out=seasons_hub --wait=0 --fps=0 --width=1280 --height=720 --script=sandbox/seasons.hub.json             # the hub's blue hour at the play camera
npm run check -- --page=game.html "--query=campaign=bells-of-evermere&autostart=1&new=1&story=waking" --out=seasons_bluehour --wait=0 --fps=0 --width=1280 --height=720 --strict --script=sandbox/seasons.bluehour.json   # its warm and cold pixels at six views (also 1920 × 1080; report only)
npm run check -- --page=game.html "--query=campaign=bells-of-evermere&autostart=1&new=1&story=rest" --out=seasons_streaks --wait=0 --fps=0 --width=1280 --height=720 --strict --script=sandbox/seasons.streaks.json   # a state's streaks: Rimeholt live and at an arrival, then Emberfall and Sunhallow unchanged
```

`sandbox/seasons_bluehour.js` exports `warmStats({ near })` (one frame read back: the warm and cold
shares, near the lamps too, and the luminance percentiles). `sandbox/seasons.js` exports `seasonPlot({ season, hour, weather, aurora, streakThreshold, frozen })`
(a 48 × 40 plot per season for `__luminati.playLocal`), `CASES` and the checks (`ready`, `view`,
`samePrograms`, `auroraLight`, `hdrStats`, `hostileCrops` — 32 map-sized fields and fields off the
map, in the autumn suite —, `mapTint` — the minimap's palette frozen and thawed, in the campaign
suite); `sandbox/seasons.html?case=<name>` plays a plot.

## 10. Tuning notes and open points

- White under a blue sky fill turns slate blue, under a lilac one hydrangea purple (the cinematic
  grade pushes shadows teal): lift the inner cards, turn the ramp's shade toward a sakura rose and
  keep the season's fill near neutral over a warm bounce; the lit tones a pink white, not cream (a
  cream one turns lit blossom peach under the grade's warm highlights, EV-70).
- The aurora's light is deliberately low: on snow at night it reads as a slow teal ↔ violet cast,
  not a colour wash. Cold-fire braziers south of key marks remain the faces' fill.
- Frozen, the foundation's uniform snow cover whitens sprites' tips and every up-facing surface;
  the thaw package's patch (snow on up-facing surfaces, the colour drained elsewhere) replaces it —
  judge the seasons again frozen and thawed with it.
- The hub's blue hour keeps its deep blacks and now its warm pools (§7, *Lamplight under falling
  snow*: warm pixels 1–12 % at the play camera, 1.3–38 % within 5 u of the lamps in view; review
  EV-07 asked ≥ 5 % of the frame, which the views whose lamps stand in frame reach — the square's
  centre view, its lamps at the frame's edges, stays at 2.4 %). Open: the epilogue's frozen dawn
  (EV-11·b, an exposure retouch of spring's pink dawn) waits for the lead's `fogScale`.
- Open: a dust look per season (diamond dust is the `frost` weather's); petal and leaf particle
  tints by season.
