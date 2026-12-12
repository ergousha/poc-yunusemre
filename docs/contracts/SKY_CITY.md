# The sky city — build contract (Aurelis, the City Above the Clouds)

> **Status.** Revision 7, 2026-11-05 — **as built, with the look pass, the materials-and-light
> pass (its three rounds), the gilding pass (§14) and the street furniture (§15).** Revision 1 was the plan:
> the binding reference (names, formats, file ownership, interfaces, invariants) for the eleven
> packages that built the proof of concept in one pass, without a review or testing round (§1).
> The lead then merged their reports, removed the build's stand-ins and polished the level from
> screenshots; there was no review round (revision 2,
> 2026-10-28). The **look pass** (§12) then brought the level toward the painting's look in three
> rounds — six builders, their fixes after a QA, the lead's polish (revision 3). The
> **materials-and-light pass** (§13) gave the gold a metallic sheen, the floors reflections, the
> marble its polish, the plants the painting's olive and the light its bounce, in three rounds with a
> QA after each (revision 5: its third round, on the second's regressions). The **gilding pass**
> (§14, revision 6) then about doubled the gold where the painting has it, in bold rim-normalled
> trims, polished it with two GGX lobes and gave the marble a carved crease and a warm bounce beside
> the gold, in three parts and a QA. The **street furniture** (§15, revision 7) gave the lamps and
> signs the city's marble and gold. The text keeps the plan;
> where the build differs, the place says so (*as built*: the code as it stands after the
> gilding pass), and §11 lists every deviation with its reason (rows
> 44–53 the look pass's, 54–62 the materials-and-light pass's, 63–68 the gilding pass's). The
> measured numbers are in §7, §12.5, §13.5 and §14.5. The names §4 introduced are contract members
> and change only additively; where this page and the code differ, the code wins.
>
> **Audience.** Anyone extending floating islands, the cloud sea, the sky city's architecture and
> magic, the sky kit or camera vistas; the record of how the proof of concept was built.
>
> **Related.** [CLAUDE.md](../../CLAUDE.md) · [the level's design page](../design/levels/aurelis.md)
> (Aurelis as built: layout, vistas, measurements) · [LEVEL_EDITOR.md](LEVEL_EDITOR.md) (level
> format, catalog) · [EVERMERE_CAMPAIGN.md](EVERMERE_CAMPAIGN.md) (the model for an owner and its
> lazy kit) · [LEVEL_DESIGN_GUIDE.md](../design/LEVEL_DESIGN_GUIDE.md) ·
> [COMBAT_VFX.md](../design/COMBAT_VFX.md) (glow and bloom numbers that worked) ·
> [contracts/README.md](README.md) (binding and build contracts).

---

## 1. The brief

- A proof-of-concept level of 128 × 128 tiles in the style of a reference painting, taken as
  inspiration, not copied — a city floating in the sky of a fantasy world, home to a highly
  advanced magical civilization, its elegant architecture clean and minimalist in white and gold —,
  made at the best quality, with creativity and imagination.
- The features to prototype, which the engine did not have: floating islands in the sky and their
  surroundings, large buildings and architecture — new assets and new engine capabilities for the
  design.
- A dynamic camera: angled down, it changes its angle from place to place, so that different places
  reveal different views.
- The chunk-size limit set aside for the proof of concept (`tools/check-chunks.mjs` may fail its
  static-JS budget after this work; nobody bends the design to fit it, nobody raises the number.)
  *As built:* it fails it by 26.18 kB after the build, by 34.64 kB after the look pass, by 38.00 kB
  after the materials-and-light pass's second round and 38.79 kB after its third, by 39.43 kB after
  the resolution governor's fix and by 40.26 kB after the gilding pass (§7, §14.5).
- The proof of concept built in one pass, without a review or testing round.

**The painting** (the reference painting, not kept in the repository; inspiration, not a copy):
floating islands whose undersides are inverted cones of grey-beige rock strata, green moss and trees
on their rims; many waterfalls pouring off the island edges and vanishing into a sea of white clouds
far below; a grand white cathedral-palace on the main island with dozens of slender spires, pointed
arches and tall blue stained-glass windows; multi-arch white viaducts linking the islands, their
piers ending in pointed pendants over the void; thin golden halo rings floating round the spires;
floating crystal obelisks with gold bands; a glowing golden magic circle of runes hovering under the
main island and a great crystal hanging below it; a vertical beam of light rising from the central
tower; marble terraces with balustrades, planters with tall cypresses and red flowers, blue banners
with a gold compass-star emblem, a statue of a robed figure holding a glowing orb, robed citizens in
white, blue and gold; distant islands and snowy peaks rising out of the clouds; a bright blue sky.

## 2. Art direction

**Clean, minimalist, white and gold.** Large calm planes of warm white marble; thin, precise gold
lines (bands, ridges, finials, inlay seams); few saturated accents — royal-blue glass and banners,
cyan-white crystal, gold glow. Crisp silhouettes (spires, pinnacles, arches) over clutter. Elegant
proportions: tall and slender rather than squat. Everything pixel-art: textures at 16 px per world
unit (`PPU`), NEAREST, chunky low-poly geometry with clean edges, baked vertex-colour occlusion.

*As built since the gilding pass* (§14, §11 63): about twice the gold, where the painting has it,
and bold rather than thin — gold outlines of 0.2 u round the cathedral's, its towers' and the bell
tower's lancets, its portal's archivolt and its gable rakes; courses 0.12, parapets and lintels
0.13 u; gold handrails over white balusters and a white base; every civic window and door framed in
gold; the tower houses' and the domed villa's roofs always gold; the needles' pale gold ribs up
their arrises. Every flat trim the pass added or rebuilt is a rim-normalled moulding (`GoldTrim.js`)
that shades as a polished amber half-round (the gold boxes it left as they were keep their flat faces:
the obelisks' plinth courses, the viaducts' deck inlays and the shrine's and the hall's pilaster
capitals among them), and the marble beside the gold takes a carved crease and a warm bounce.

**Palette** (sRGB; painters may refine within these families):

| Family | Tones |
| --- | --- |
| Marble (lit → deep) | `#f4efe4` `#ebe4d6` `#d9d1c3` `#bdb6ac` `#9a97a0` (shadows lean cool); *as built* (the materials-and-light pass): the walls near neutral, `#ebeae0` `#e6e3d8` `#dfdbcf` `#d5d1c5` … darks a mauve-grey `#645b62` (`MARBLE`); the floors their own warm ramps — `FLOOR` (≤ `#eee9de`; its light end a little yellower since the pass's third round), `FLOOR_WARM` (its darks rose-leaning `#a39996` `#bcb0a9` `#cfc4b8`), a rose `FLOOR_ROSE` (`#ece3dc` … `#5f5963`, its body a warm rose-peach `#b7a89f` `#ccbbad` `#d9c8b9` since round 3, a greyer rose before, which read mauve under the lavender fill), the plaza's blue-grey `MARBLE_BLUE` — slab by slab (§13.2) |
| Gold | `#fff2b8` `#f4d27a` `#dcaa48` `#b0812f` `#6f4b1e`; *as built* (the materials-and-light pass): an amber metal, `#fff0c4` `#f5ce78` `#d6a244` `#aa782c` `#684415` (`GOLD`, hue 34–36° in the body), polished by the sky sheen (§13.3); since the gilding pass (§14.3) it reads on screen at the painting's hue and saturation, 31.7–32.8° and .62–.64 (the painting's 31.5° / .64), under a bluer studio; the trims read the even mid row `#d6a244`, the needles' ribs the even bright row `#f5ce78` tinted (1, 0.88, 0.66) |
| Glass blue | `#a9d0ff` `#5c94f0` `#2f5fc4` `#1e3a8c` `#122456`; *as built* (the look pass): panes lit from behind, `#e4f0ff` `#cee2ff` (the core) … `#82acee` `#5486de` (the sides), light cames `#7ea0dc`; since the materials-and-light pass `#a0bed2` `#9ab8ce` … `#769dbe` `#567fb1` (`GLASS`: the blue held back, so the panes show the painting's (146, 191, 237) unclipped) |
| Crystal | `#f2fbff` `#c6e8ff` `#86c2f2` `#4f84cc` |
| Banner blue | `#3555ad` `#26408a` `#1a2c66` |
| Island rock | `#b0a796` `#958c7d` `#7a7266` `#5f5850` `#47423c`; moss `#7ea04a` `#5a7c34`; *as built* (the look pass): a rose-beige ramp, lit `#dccbbd` `#c9b4a8` `#b2a199`, a lavender-grey shade, neutral darks; no moss in the rock; since the materials-and-light pass a rose-grey taupe (`ROCK`), since its third round lit a lavender-grey `#dbd2d1` `#c5b9b9` `#ada1a2` over olive brown-black darks `#4d493e` `#38352b` `#26241b` (round 2's lit `#dfd2cc` `#c9b9b4` `#b0a19e`, warm darks `#504640` `#3a322c` `#28221c`, read magenta in the bounce-lit shade), the distant islands' a lavender-rose grey `#cdc5cb` … `#7c747a`, the moss olive (`MOSS` `#1a1906` … `#cbbb66`) |
| Cloud | `#ffffff` `#eef2fb` `#d3dcf0` `#aebde0` (lavender-blue shade), sunlit rim `#fff4df`; *as built:* Aurelis's shade `#dfe4f2` (`sky.clouds.shade`: a white sea) at the look pass, `#e8dde6` since the materials-and-light pass: by day the bands follow the painting's ramp — the shade's own lavender-mauve hue (the sky's light a fifth of it), a rose half light, warm peach whites —, a heap's crown high over the sea periwinkle under a high sun |
| Plants | *as built* (the materials-and-light pass; none in the plan): the painting's olive-khaki, never the library's greens — the sky cypress's cards `#0e1002` `#181a05` `#25250a` … `#a88f46` `#dcc26a` `#f0e0a4` (neutral olive-black darks, yellow-olive tufts with a little blue kept; `#aa8c34` `#dcbd56` before the pass's third round), the lawns `#25210e` … `#af9a4c` (`LAWN`), the islets' meadow `#2c270e` … `#c0aa5a` (`MEADOW`), the leaves `LEAF`; coral blooms (hue ≈ 15°) |

**Light and bloom rules** (measured by the survey; `docs/design/COMBAT_VFX.md` §4): bloom keys on the
brightest channel of the linear HDR colour before exposure (threshold 1.05, knee 0.35). Keep marble
albedo at or below about `#eeeae2` so sunlit marble stays just under the knee; never put an emissive
on marble. Gold glows (linear) about (1.4–1.8, 0.6–0.75, 0.1–0.15); halo white-gold (1.3, 1.1, 0.7);
crystal (0.45, 1.1, 1.5); blue glass (0.12, 0.35, 1.2); a beam core about (2.6, 2.2, 1.4). Keep the
second channel ≤ 0.45 × the first and the third ≤ 0.1 × the first for gold to stay gold through ACES.
Magic reads by day: emissives register `{ day ≈ 0.6 × night, night }`.

*As built* (§11 7, 9, 10, 44, 48, 58): the brightest marble texel is the floors' `#eee9de` (`#eee9e0`
before the materials-and-light pass's third round; since that pass the walls' is `#ebeae0`; the
floors' highlights roll off: `sky_paving` and
`sky_plaza` draw every texel over luma 226 back toward the knee, so their brightest — a gold glint —
is 3 % under its painted luma, (247, 233, 190), and the plaza's lit arris is (234, 229, 218); the
white floors of the opened views stayed ≤ 0.11 % clipped at 10 h at the look pass's end). The architecture's glowing gold (`goldGlow`) glows by day at ≈ 0.5 ×
night, under the bloom knee: gold metal. Since the look pass the magic is light by day: the halos
white-gold, emissive (1, 0.86, 0.58) × { day 2.2, night 1.4 }; the rune 1.6, the floating crystals
1.4 and the magic's own gold (`magicGold`, `0xffcc55`: G ≈ 0.6 R, yellower than the metal's) 1.2
by day, over the threshold, so their cores turn white-hot while the bloom keeps the hue round them.
The gold beam's core peaks at (1.5, 1.14, 0.62), the white one's at (2.2, 2.3, 2.6), both opaque. A
sky level's tone curve is three's Neutral, not ACES (§12): the display white comes from the curve
and the exposure — the keyframes' `exp` ≈ 1.45–1.5 × the ACES values by day, at golden hour and at
night, ≈ 1.3 × at sunrise, sunset and dusk; since the materials-and-light pass 1.41–1.44 by day
(≈ 1.35 ×) —, the bloom threshold stays 1.05, and the sunlit cloud
tops are capped at a linear luminance of 1.0 (their rim 1.03), so the clouds add no veil (the bright
pass, three's `UnrealBloomPass`, keys on the luminance, not the brightest channel). The sky sheen
(§13.3) keeps the rule: its glints are held at a linear luminance of 0.7 (white-gold at their core),
the city's white it reflects at 0.95, the cloud sea's at 0.92 — a few hot texels in a gold dome,
never a bloom over it. Since the gilding pass one kind of glint goes over it: the sun's coat on a
rounded moulding's rim, kneed to 2.2 linear, so a polished rim's hottest few pixels may bloom
(§14.3, §11 64); a dome's or a smooth roof's facets never count as rims, and every other glint keeps
the 0.7 hold. The light is bounce-dominant by day (§13): a neutral white sun at 3.6, a
dim mauve sky term over a rose-lavender bounce off the marble and the clouds, so the shade of the
white buildings is the painting's luminous mauve-rose, not a blue-grey; the day shadows soft
(`SKY_LIGHT`, §6.7) and the distance a lavender white.

**Scale.** A villager is 2 u tall (32 px). A tile is 1 × 1 u; a height level is 0.5 u.
Doors ≈ 2.4–3 u, the cathedral's nave ≈ 12–14 u to the eaves, its central spire 22–30 u above the
terrace, slender towers 10–24 u, colonnades 4–6 u, viaduct decks 3–5 u wide. *As built:* the nave's
eaves stand at 0.22 × the cathedral's `height`, at least 9 u and never above 0.36 × it (12.3 on
Aurelis, whose central spire is 56); the spires take the rest of the height (§11 19, 50: at the
build the eaves stood at 0.36 × it, 10.8 under a central spire of 30). The slender needles are
18–40 u tall at a radius of 0.6–0.8.

## 3. What the camera sees (design for it)

- Default framing: fov 28°, pitch 32°, distance 30 (zoom 18–42), yaw ±60°. At pitch 32 the top edge
  of the frame looks 18° below horizontal: **the horizon and the sky dome are never on screen in
  normal play**. At island level the view covers ≈ 9 u south to ≈ 27 u north of the player; a
  vertical line at the player is cut ≈ 7.6 u up.
- A plane 30–40 u below the islands is seen 30–150 u north of the player, through every void gap
  and beyond the map edge. **The cloud sea is the background of every frame.** Distant scenery shows
  only if it sits below the city, 60–200 u away.
- The camera looks north (−Z): build fronts face +Z; tall things hide what is north of them; put
  villagers, doors and signs south of buildings.
- Undersides are seen from above and from the south: only surfaces facing outward and steeper than
  the view ray (≳ 32°) are visible. Down-facing surfaces are never seen. Stepped, vertical rock faces
  are lit by the morning sun (front-right), so undersides are built as **stepped inverted terrain**.
  *As built since the look pass* (§11 51): a faceted heightfield of shard planes ending in pendants
  and long downward spikes, sealed at `baseY` by fans on the TileMap's sub-columns, its shading
  normals bent toward the horizontal (the clouds' bounce: the painting's lowest rock is its
  brightest).
- **Camera vistas** (§4.7) let a level lower the pitch, raise the look-at point and widen the field
  of view where a grand view should open (the viaduct toward the cathedral, the cathedral's front),
  or tip the camera steeply down at a lookout over the void.

**Vertical layout of Aurelis** (world y):

| What | y |
| --- | --- |
| Walkable island tops | 5–10 (levels 10–20); every bridge-linked surface at level 12 (y 6) |
| The diorama base `baseY` (TileMap: lowest tile − 2) | ≈ 3.5 |
| Island undersides | from `baseY` down to ≈ −36 (the main island); small islands −12…−24 |
| The cloud sea (`sky.clouds.y`) | −26 |
| Floating islets in the void | −18…+8 |
| Distant islands (`sky.islands`) | −30…+5, 60–220 u from the map, mostly north, east and west |
| Peaks rising from the clouds (`sky.peaks`) | tops −5…+25, 150–320 u north |

*As built* (Aurelis): the tops are levels 11–16 (the water beds 11, the city 12 — every
bridge-linked surface, y 6 —, podiums and stairs 13–15, the cathedral's terrace 16, y 8); `baseY`
3.5; the main island's underside reaches the soft cap, 40 below `baseY`. The cloud sea and the
scenery fade into the fog from 300 to 390 u of view depth (`camera.far` 400), so nothing farther
than ≈ 300 u from the camera reads clearly (§11 27).

*As built since the look pass* (§11 47, 53): the world is stacked, as the painting's — the rule
above was written for the play camera, and the opened views (the vistas, the title) look out at
the islands' height. Twelve floating islets drift below the city (tops −19…+6) and six are lifted
above it (tops 30–43, a little above the vistas' cameras); of the 18 distant islands ten are raised
above the city (tops 14–90, 41–115 u beyond the map's edge on the flanks of the views north),
Thessaly stands low behind the cathedral (y −6) and seven below the city (tops −16…−26); the peaks'
summits are 32–80 at z −33…−215, ≈ 285–315 u from the Grand Viaduct. Beyond the map's edge the
cloud banks raise cumulus towers to the islands' height (crowns `baseY` + 10…40) and great heaps
high over them (crowns `baseY` + 60…120: on Aurelis four, rising behind the flanking islands into
the opened views' upper third), and wisps drift round the rims up to `baseY` + 22. The default play
frame, whose top edge looks 18° down, never shows their crowns; only the opened views do.

## 4. Names and formats

All new data is **optional and absent by default**: no new `TILE_TYPES` char, no
`DEFAULT_ENVIRONMENT` key, no default on an existing type (`normalizeLevel` would write a default
into every level on its next save). Every other level's file, mesh and image stays as it is.

### 4.1 The owner

`src/engine/level/Owners.js`: `OWNED.skycity = { types: [the 14 types of §4.2], kinds: [],
effects: [], weathers: [], stones: [], treeKinds: [], behaviours: [] }`. Every catalog entry of
§4.2 carries `owner: 'skycity'` (tools/test-story.mjs asserts that catalog owners and `OWNED`
agree). Only the sky city's generator (`tools/make-aurelis.mjs`) covers these names; every other
generator's `coverage()` skips them and keeps its output byte for byte.

**Narrowing (required first):** the truthy `ownerOf(...)` tests that mean "Evermere's" become
`=== 'evermere'`: `SeasonKit.levelNeedsSeasonKit` (SeasonKit.js ≈ 56, 67, 70, 71), `PropFactory.rock`
/ `crag` (Props.js ≈ 254, 316) and `SetPieceKit.js` ≈ 95. Today's behaviour is unchanged by it.

*As built:* as planned. Owners.js's header now says that an owner decides coverage only, and code
that routes a name to a kit asks for its owner by value (`ownerOf(…) === 'evermere'`). Since the
materials-and-light pass `treeKinds: ['skycypress']`: the sky city's own olive cypress
(`SKY_TREE_KINDS` in `SkyKit.js`, built by the kit's `buildSkyTree`; §13.3, §11 57), the last entry
of `TREE_KINDS`.

### 4.2 New object types (category `'Sky'`, appended to `OBJECT_CATEGORIES`; `vista` in `'Markers'`)

Point props (`placement: 'point'`, `kind: 'prop'`, `owner: 'skycity'`). The `defaults` below are
exact (key order = file order). Kind lists are exported consts of `ObjectCatalog.js`.

| Type | Kinds (`opts.kind`) | `defaults` | Notes |
| --- | --- | --- | --- |
| `cathedral` | — (`opts.roof`: `CATHEDRAL_ROOFS` = slate, marble, gold) | `{ rotation: 0, opts: { width: 22, depth: 18, height: 26, spires: 8, roof: 'slate', seed: 1 } }` | rotatable, snap 1, radius 9. Footprint `width` (local X) × `depth` (local Z), centred; the portal and rose window face local +Z. **The central spire's apex is at local (0, `height`, 0).** `spires`: the number of tall secondary spires (pinnacles are extra). |
| `spire` | `SPIRE_KINDS` = spire, belltower, observatory, obelisk | `{ rotation: 0, opts: { kind: 'spire', height: 16, radius: 1.6, seed: 1 } }` | rotatable, snap 0.5, radius 2. Apex at local (0, `height`, 0). |
| `pavilion` | `PAVILION_KINDS` = rotunda, gazebo, shrine | `{ rotation: 0, opts: { kind: 'rotunda', radius: 3, height: 6, seed: 1 } }` | rotatable, snap 0.5, radius 3. Open: columns are circle colliders; one may walk inside a rotunda or gazebo. |
| `arcade` | `ARCADE_KINDS` = colonnade, arcade, gate | `{ rotation: 0, opts: { kind: 'colonnade', length: 12, height: 5, depth: 1.6, seed: 1 } }` | rotatable, snap 0.5, radius 4. Runs along local X (centred), front +Z. A gate is one grand pointed arch one can walk through. |
| `villa` | `VILLA_KINDS` = tower, hall, domed | `{ rotation: 0, opts: { kind: 'tower', width: 5, depth: 5, height: 8, seed: 1 } }` | rotatable, snap 0.5, radius 3. Door on +Z; windows glow at night. |
| `halo` | `HALO_KINDS` = ring, gyre, crown | `{ opts: { kind: 'ring', radius: 2.5, lift: 6, tilt: 0, spin: 0.25, seed: 1 } }` | radius 2. Floating (§6.4). `tilt` degrees from horizontal; `spin` radians per second. Gyre: 2–3 nested rings turning on different axes; crown: a ring of separate rune segments. |
| `skyCrystal` | `CRYSTAL_KINDS` = obelisk, pendant, cluster | `{ opts: { kind: 'obelisk', height: 4, lift: 2.5, spin: 0.3, seed: 1 } }` | radius 1. Floating; bobs. A pendant points down (hangs under an island). |
| `runeCircle` | `RUNE_KINDS` = sigil, ring, star | `{ opts: { kind: 'sigil', radius: 4, lift: 0.06, tilt: 0, spin: 0.1, seed: 1 } }` | radius 4. Floating or on a floor (`lift` 0.06). Concentric layers counter-rotate. |
| `lightBeam` | — (`opts.color`: `BEAM_COLORS` = gold, white, blue) | `{ opts: { radius: 1.2, height: 90, lift: 0, color: 'gold', seed: 1 } }` | radius 1. Floating base (§6.4); rises `height`. |
| `skyStatue` | `STATUE_KINDS` = orb, staff, prayer | `{ rotation: 0, opts: { kind: 'orb', height: 3.2, seed: 1 } }` | rotatable, snap 0.25, radius 0.9. Plinth included in `height`; faces +Z; the orb glows. |
| `skyBanner` | `BANNER_KINDS` = pole, wall, pair (`opts.color`: `BANNER_COLORS` = blue, white, gold) | `{ rotation: 0, opts: { kind: 'pole', height: 5, color: 'blue', seed: 1 } }` | rotatable, snap 0.25, radius 0.4. A wall banner hangs flat with its back to local −Z. |
| `planter` | `PLANTER_KINDS` = box, round, urn, fountain (`opts.flowers`: `FLOWER_COLORS` = red, white, blue, gold, green) | `{ rotation: 0, opts: { kind: 'box', width: 2, flowers: 'red', seed: 1 } }` | rotatable, snap 0.25, radius 0.9. Cypresses are separate `tree` objects (kind `cypress`) placed in a box or round planter. *As built* since the materials-and-light pass: kind `skycypress`, the sky city's own (§11 57). |
| `floatingIsle` | `ISLE_KINDS` = grass, garden, shrine, ruin, crystal | `{ opts: { kind: 'grass', radius: 4, depth: 7, lift: -6, bob: 0.3, fall: false, seed: 1 } }` | radius 4. Floating; a small island on a rocky inverted cone; `bob` amplitude in u; `fall`: a thin waterfall trickling off it. Decor only: no collider, never walkable. |

Fields (the inspector): `ROT` for rotatable types, `KIND(...)` where there are kinds, `SEED` last,
and numbers with sensible ranges, e.g. cathedral width 12–36, depth 10–32, height 12–40, spires
0–16; spire height 4–40, radius 0.6–4; pavilion radius 1.5–8, height 3–14; arcade length 3–40,
height 2.5–12, depth 0.8–6; villa width / depth 3–14, height 4–18; halo radius 0.5–24, tilt 0–90,
spin −2…2; crystal height 0.5–30; rune radius 0.5–40; beam radius 0.2–8, height 5–200; statue height
1.5–12; banner height 1.5–14; planter width 0.8–6; islet radius 1–24, depth 1–40, bob 0–2. Every
floating type also has `lift` (−60…60) and an optional **`opts.y`** (`nullable`, no default, −80…80:
an absolute world height). No new type has an `i18n: true` field.

*As built:* the catalog holds exactly these entries and defaults, and these ranges but three: since
the look pass the cathedral's height takes 12–64 and its spires 0–32, the spire's height 4–60
(§11 50; the help of the cathedral's and the spire's fields says how the massing follows).
`objectBounds` sizes the cathedral and villa by width × depth, the arcade by length × depth, the
round types by their radius, the planter by its width. The `height` of a pavilion, an arcade and a
villa is the eaves' (§11 22); the cathedral's plan is broadside, its nave along local X (§11 19); a
still islet (`bob` 0) is static (§11 17), and so is every magic prop with `spin` 0 (§11 49).

### 4.3 Extensions of existing types (optional fields, no defaults)

| Type | Field | Values | Effect |
| --- | --- | --- | --- |
| `bridge` | `opts.style` | `''` (Wooden, the default behaviour) or `'viaduct'` | `'viaduct'` builds a white-and-gold multi-arch viaduct (sky kit `buildViaduct`) with **exactly** the walk rects and rail colliders `buildBridge` would give for the same line, width, arch and deck height. |
| `bridge` | `opts.piers` | number 0–60, nullable | How far the viaduct's piers hang below its deck (default in the builder ≈ 9). |
| `fence` | `opts.style` | `''` (Wooden) or `'balustrade'` | `'balustrade'` builds a white marble balustrade with gold caps (sky kit `buildBalustrade`) with the fence's colliders. *As built since the gilding pass* (§14): a gold handrail and gold lower cap blocks over white balusters on a white base, the same colliders. |
| `waterfall` | `drop` (top level) | number 1–120, nullable | A fall into the void: the curtain falls `drop` units from the water surface upstream (sky kit `buildSkyFall`); no pool, no splash at a foot in the air. |
| `marketStall` | `opts.cloth` | *as built:* `'sky_awning'`, a third value of `CLOTH_TEXTURES` | The sky city's awning (§4.6) over a `sky_cloth` blue counter skirt; such a stall loads the sky kit (§11 5). |
| `lamppost` | `opts.style` | *added with the street furniture* (§15): a third value, `'gilded'`, beside `'arm'` and `'top'` | The sky city's gilded lamppost (sky kit `buildSkyLamppost`): a marble column under a glowing gold lantern, the iron lamppost's collider and one night light. |
| `signpost` | `opts.style` | *added with the street furniture* (§15): `''` (Wooden, the default behaviour) or `'gilded'` | The sky city's gilded signpost (sky kit `buildSkySignpost`): a marble post with gold-framed blue enamel plaques under the compass star, the wooden signpost's collider, text and interaction. |

*As built:* `opts.piers` also picks the viaduct's form (§11 15), and a viaduct's walk rects say
`ground: 'stone'` (§11 14). ObjectBuilder clamps `drop` to 1–120 before it builds (the file keeps its
value). The bridge's Width field now takes up to 6 (for 3–5 u decks: an inspector range, no data
change).

### 4.4 `environment.sky`

Present (a plain object, even `{}`) = a sky level: the island undersides, the cloud sea and the sky
surroundings are built; no forest border and no outer ground (they ring a diorama so that it never
reads as a floating island; also write `border: 'none'`,
`outerScenery: false` in the level); the sky look applies. Absent = everything as today.

```ts
interface LevelSky {
  clouds?: { y?: number; cover?: number; speed?: number; color?: string; shade?: string };
  underside?: { scale?: number; max?: number; seed?: number; moss?: boolean; crystals?: boolean };
  edgeAO?: number;      // the TileMap's edge-face occlusion floor on this level (default 0.62; terrain's own 0.24)
  haze?: number;        // share of the scene fog the cloud sea and scenery take (0–2, default 0.45)
  lowerClouds?: number; // the sky dome's own sea of clouds (0–1.5, default 0.8; other levels 0.25)
  islands?: { x: number; z: number; y: number; r: number; seed?: number; spires?: number }[]; // ≤ 32 distant islands, x/z −400…528
  peaks?: { x: number; z: number; h: number; r: number; seed?: number }[];                    // ≤ 12 peaks; h = top y
}
```

Readers apply the defaults (`clouds.y` −26, `cover` 0.6, `speed` 1, `color` `#ffffff`, `shade`
`#aebde0`; `underside.scale` 1.4, `max` 40, `moss` true, `crystals` true; `edgeAO` 0.62; `haze` 0.45;
`lowerClouds` 0.8); nothing writes them into the file. `normalizeSkyEnv(env, warnings)` in
`LevelFormat.js` drops what is malformed (with a warning), clamps numbers, caps the lists and checks
colours as `#rrggbb`; it accepts the generator's data unchanged. `shiftLevelContent` shifts the
islands' and peaks' x / z. One reader for everyone: `skyOf(env)` in `src/engine/world/SkyKit.js`
(re-exported by `src/game/LevelLook.js`).

*As built:* `normalizeSkyEnv` clamps `clouds.y` to −200…100, `cover` 0–1, `speed` 0–10,
`underside.scale` 0.1–4, `max` 0–160, an island's `y` −200…100, `r` 0.5–200, `spires` 0–64, a
peak's `h` −100…300, `r` 1–400, every seed to ±10⁹; it drops a value of the wrong kind and a list
entry without a finite position and size, keeps unknown keys and keeps well-formed data as it is (no
copy). It runs inside `normalizeLevel` (module-private); the caps are exported as `MAX_SKY_ISLANDS`
(32) and `MAX_SKY_PEAKS` (12). The defaults live with their readers: `cloudSettings(sky)` (CloudSea.js:
the clouds and `haze`), `undersideSteps` (the underside), `SKY_EDGE_AO` (ObjectBuilder.js) and
`Climate.lowerCloudsOf(env)`.

### 4.5 Tiles: the level's own legend characters

No `TILE_TYPES` entry. The level's legend defines its characters with the sky textures (§4.6), e.g.:

| Char | Entry (sketch) | Use |
| --- | --- | --- |
| `g` `G` `f` | the built-in grass entries with `side: 'sky_rock'`, `lip: 'sky_lip'` | lawns (keeps grass tufts, fringes and the cliff brim) |
| `M` / `N` | `{ top: 'sky_paving', side: 'sky_rock' \| 'sky_marble', lip: 'sky_marble_lip' }` | marble paving: rock-sided at island rims, marble-sided inside (terraces, canal walls) |
| `P` | `{ top: 'sky_plaza', … }` | plazas |
| `I` | `{ top: 'sky_inlay', … }` | gold-inlay walks |
| `W` | `{ top: 'sky_paving', side: 'sky_marble', lip: 'sky_marble_lip', walkable: false }` | marble plinths, low walls |
| `^ v > <` | the built-in stairs with `top: 'sky_paving'`, `riser: 'sky_marble'`, `side: 'sky_marble'` | marble stairs |
| `~ o` | water with marble surroundings | canals and pools |
| `' '` | void (built in) | the sky |

Marble tops are not organic (no quarter turns) and not fringe receivers.

*As built* (Aurelis's legend): `g G f`; `M` / `N` paving, `P` / `Q` the plaza, `I` / `J` the inlay
walks — each pair rock-sided at a rim, marble-sided inside, the generator swapping a rim tile to its
rock-sided twin —; `W` / `X` blocked plinths (marble / rock sides); `^ v > <` stairs; `~ o a e` water
(flowing south, still, west, east) on a marble bed with rock sides. The void tiles carry level 12 in
the file: the TileMap ignores a void tile's height, the level checks read it as the ground under a
viaduct's deck. The marble tops play stone footsteps. Since the materials-and-light pass the lawns
are the sky city's own (§11 57): `g` and `G` `{ top: 'sky_lawn', side: 'sky_rock', lip: 'sky_lip',
walkable: true, fringe: false, overhang: false }`, `f` the same on `sky_lawn_flowers` (`SKY_LAWN_TOPS`
in `names.js`) — no built-in grass top is left. The kit registers them as the TileMap's organic and
grass tops (turned per tile like the built-in grass), with their painted-map colours (`#6a6438`,
`#77703f`) and minimap classes, and the ground detail grows the sky kit's olive meadow on them
(§13.3); the marble tops stay unregistered.

### 4.6 Textures (`SKY_TEXTURE_NAMES`, `src/engine/pixel/textures/names.js`)

Painted by `src/engine/pixel/textures/sky.js` (`skyTextures(K)`, a lazily registered set:
`registerTextureSet(skyTextures, SKY_TEXTURE_NAMES)`). The sizes are fixed (`units = px / 16`).
*As built:* 26 textures — `sky_awning` was added at integration (§11 5), `sky_crystal_facet` by the
look pass, which also repainted `sky_marble`, `sky_rock` (both larger now), `sky_glass` and the
floors' highlights (§11 48, 51); the materials-and-light pass added the five plant textures and
repainted the floors as slabs of differing tones (larger again), the gold, the marble, the glass and
the rock (§11 58); the file's header documents every texture's UV layout for the builders.

| Name | px | Role | Emissive | Alpha |
| --- | --- | --- | --- | --- |
| `sky_marble` | 32 × 32 (*as built* 64 × 64) | wall ashlar: warm white blocks, fine cool joints; *as built* (the look pass): polished panels in 2 u courses, 1.4–4 u long, each a soft cloud of its own tone, light 1-px joints over a bevel — no dark grout | | |
| `sky_marble_smooth` | 32 × 32 | polished marble (columns, trims, statues): faint veins | | |
| `sky_paving` | 64 × 64 (*as built* 256 × 256) | floor: large square slabs with thin gold seams (a tile top); *as built* (the materials-and-light pass): a 16 × 16 u repeat of 64 slabs of 2 × 2 u, each of its own tone (bright, cream, warm, rose, greige — dealt so no two side by side are alike and the darker ones scatter; since the pass's third round the rose a warm rose-peach and the greige the warm ramp's and the rose's, half and half), a crisp 1 px darker joint with a lit and a shaded arris, a thin gold seam with a boss every 4 u, soft clouds (an eighth of each slab a whole step under its body since round 3) and two or three veins a slab at tint 0.7 (one or two at 0.45 before) | | |
| `sky_plaza` | 64 × 64 (*as built* 128 × 128) | floor: a diamond pattern with small gold stars (plazas); *as built*: an 8 × 8 u repeat, each 2 u diamond of its own seeded tone (cream, warm, pale rose, bright; blue-greys), fine joints | | |
| `sky_inlay` | 64 × 64 (*as built* 128 × 128) | floor: marble with a gold-inlay band and border (walks); *as built*: an 8 × 8 u repeat of four 4 × 4 u panels in light tones, each framed by the gold band | | |
| `sky_rock` | 32 × 32 (*as built* 32 × 64) | island strata: grey-beige layers on 8-px rows, cracks (sides, undersides); *as built* (the look pass): upright rose-beige shards between near-vertical cracks, broken into 1–4 u shards by slanting fractures, lavender in the shade, no moss; world v = y / 4 | | |
| `sky_lip` | 32 × 16 | lip band: grass and moss over rock (v = 1 at the top); *as built:* over the rock's shards, the same columns as `sky_rock` | | |
| `sky_marble_lip` | 32 × 16 | lip band: a marble cornice with a gold band (terrace rims) | | |
| `sky_gold` | 16 × 16 | gold metal (bands, ridges, finials) | | |
| `sky_gold_glow` | 16 × 16 | glowing gold (halos, runes in relief, orb settings) | yes | |
| `sky_glass` | 16 × 32 | a blue stained-glass lancet with leading (fit UV); *as built* (the look pass): pale panes lit from behind — a blue-white core, deeper blue toward the sides —, light cames, a coloured emissive mask | yes | |
| `sky_window` | 16 × 32 | a warm-lit arched window of a house (fit UV) | yes | |
| `sky_crystal` | 16 × 16 | crystal facets, pale blue-white (*as built:* the rock's crystals, a fountain's jets, the orbs, in world units) | yes | |
| `sky_crystal_facet` | 16 × 32 | *as built* (the look pass): one facet of a floating crystal, mapped once per facet — pale, low-contrast blue-white, a white core line, a lit and a deep bevel | yes | |
| `sky_roof` | 32 × 32 | roof slates, pale blue-grey with white highlights | | |
| `sky_cloth` | 16 × 32 | banner: royal blue, gold border, gold compass-star emblem (fit UV) | | |
| `sky_awning` | 32 × 32 | *as built:* a market stall's awning (`cloth_stripe`'s layout): royal-blue and marble-white stripes 4 px wide, a gold hem (the valance) | | |
| `sky_rune` | 64 × 64 | a magic circle: concentric rings and glyphs on transparent (fit UV) | yes | yes |
| `sky_moss` | 16 × 16 | hanging moss, vines and roots | | yes |
| `sky_flowers` | 16 × 16 | flowers and leaves for planters | | yes |
| `sky_cloud` | 64 × 32 | a cloud puff (for billboards if the environment uses them) | | yes |
| `sky_cypress` | 32 × 32 | *as built* (the materials-and-light pass): the sky cypress's foliage shell — rows of dense upward olive flames, lit on their upper right, six gaps (seamless, 2 × 2 u) | | yes |
| `sky_cypress_leaves` | 16 × 32 | *as built*: one flame card of the sky cypress (fit UV, row 0 at its tip) — staggered tufts on a dark olive body, lit down its right side (the 10 h sun's): tips, shoulders and a heart texel catch the light | | yes |
| `sky_lawn`, `sky_lawn_flowers` | 64 × 64 | *as built*: the sky lawns (tile tops, organic: turned per tile) — the library's grass painter on the olive `LAWN` ramp (little straw), the second with small white, yellow, pink and blue flowers | | |
| `sky_meadow` | 64 × 64 | *as built*: the floating islets' lawn (their tops, brims, hanging teeth and tinted leaves) — the same painter on `MEADOW`, the lawn's olive a little lighter and warmer | | |

*As built:* the textures paint deterministically, the marble's brightest texel `#eee9de` (the
floors', since the materials-and-light pass's third round; `#eee9e0` before; the walls' `#ebeae0`
since that pass; since the look pass `sky_paving`
and `sky_plaza` draw every texel over luma 226 back toward that knee — their brightest, a gold
glint, (247, 233, 190), 3 % under its painted luma — so the opened views' white floors stay
unclipped: §2); `sky_rune` leaves its rings clear at r 11.8–12.4 and 24.2–24.8 px, where the sigil's
annuli are split; `sky_cloud` is painted (the `cloud` material) but no builder uses it — the cloud
sea is a shader of its own. The floors' gold (seams, bosses, stars, the inlay's bands) is ≥ 0.999
metal under the sheen's hue mask and every marble and floor texel 0 (§13.3). The paving, the plaza
and the inlay paint in 22–29, 7.5–16 and 5.4–10 ms (Node, warm; 4 / 3.2 / 3.0 ms at 64²; the
third round's extra veins and clouds within the noise, best of six 30 / 9.5 / 9.2 ms): the 26
together 83–87 ms in the textures sandbox (`paintMs`; 51 ms before the floors' repaint).

### 4.7 `vista` — camera vistas (the dynamic camera)

A marker (`placement: 'rect'`, `kind: 'marker'`, category `'Markers'`, `owner: 'skycity'` for
coverage only — any level may use it):

```js
defaults: { name: '', pitch: 32, distance: null, lift: 0, fov: null, yaw: 0, blend: 4, dof: 1, minY: null }
```

| Field | Range | Meaning |
| --- | --- | --- |
| `name` | text (not translated) | an editor label |
| `pitch` | 8–80° | the camera pitch inside |
| `distance` | 8–90, nullable | the framing distance inside (blank = the level's); the player's zoom still scales it |
| `lift` | −5…30 u | the look-at point raised above the player (shows more of what stands up) |
| `fov` | 16–70°, nullable | the field of view inside (blank = 28) |
| `yaw` | −60…60° | an offset added to the camera yaw inside (Q / E still turn) |
| `blend` | 0–30 u | the band outside the rectangle over which the vista fades out |
| `dof` | 0–1.5 | scales the depth-of-field blur inside (0.5 = crisper far views) |
| `minY` | nullable | only while the player stands above this world height |

Weights: 1 inside, smoothstep to 0 across `blend` outside. Overlapping vistas blend by weight
(normalised when they sum above 1); the level's framing (pitch from `camera` / `highGround`) fills
the rest. Not in photo mode, not while a story framing owns the camera.

*As built:* the catalog's `minY` field takes −40…60. A vista also weighs 0 on a story level while
its `when` / `unless` says it is absent; at most `MAX_VISTAS` (128) are read. The easing, the snap on
a teleport (and on `snap()`, the title glide's) and the exact cross-fade of two adjacent vistas:
§6.8 and §11 29–31. A `yaw` turns the walk basis too, so a vista over a bridge turns 6° at most
(§11 52).

## 5. Module ownership (who edits what)

Everything runs in **one working tree**, by file ownership. Never edit a file you do not own; if you
need a change in someone else's file, say so in your report (§9) — the lead applies it. Read
anything.

| Package | Owns (edits / creates) |
| --- | --- |
| **F1 — data and catalog** | `src/engine/level/Owners.js`, `ObjectCatalog.js` (the 14 entries, the 3 extensions, kind lists, `'Sky'` category, `objectBounds` cases), `ObjectBuilder.js` (cases, the waterfall `drop` route, `LIGHT_PRIORITY`), `LevelFormat.js` (`normalizeSkyEnv`, `shiftLevelContent`), `src/engine/level/types.d.ts`, `src/engine/world/types.d.ts`, `src/engine/world/Props.js` (the dispatch methods, the bridge / fence style routes, the narrowing), `SeasonKit.js` and `SetPieceKit.js` (narrowing only), `src/engine/world/SkyKit.js` (new: the door), `src/engine/pixel/textures/names.js` (`SKY_TEXTURE_NAMES`), `tools/test-story.mjs` (only if its owner checks need it), the editor's data bits: `src/editor/map2d/Map2DView.js` (draw `vista` like `region`), `src/editor/viewport3d/ObjectPreview.js` (`PRECISE_PICK`), `src/editor/ui/Inspector.js` (`LIGHT_TYPES` if needed) |
| **F2 — runtime wiring** | `src/engine/world/SkyKitParts.js` (new), `src/engine/world/sky/stubs.js` (new), `src/engine/world/TileMap.js` (the `edgeAO` option only), `src/game/World.js`, `src/game/LevelLook.js`, `src/game/Climate.js`, `src/game/Game.js`, `src/game/Player.js` (marble footsteps only), `src/editor/EditorApp.js`, `src/editor/viewport3d/SceneryPreview.js` (+ `Viewport3D.js` if needed), `sandbox/sky_props.html` + `sky_props.js` (the props gallery), `sandbox/sky_world.html` + `sky_world.js` (a small in-memory sky level played through a `local:` slot); stub files only where §6.9 says |
| **A — textures and materials** | `src/engine/pixel/textures/sky.js`, `src/engine/world/sky/materials.js`, `sandbox/sky_textures.html` + `.js` |
| **B — islands** | `src/engine/world/sky/Islands.js` (`undersideSteps`, the island core), `src/engine/world/sky/FloatingIsles.js` (`buildFloatingIsle`) |
| **C — environment and look** | `src/engine/world/sky/CloudSea.js`, `src/engine/world/sky/SkyScenery.js` (`skySurroundingSteps`), `src/game/sky/SkyLook.js` |
| **D — cathedral and towers** | `src/engine/world/sky/Gothic.js` (shared gothic helpers; additive changes only once others use them), `src/engine/world/sky/Cathedral.js`, `src/engine/world/sky/Spires.js` |
| **E — civic architecture and decor** | `src/engine/world/sky/Civic.js` (`buildArcade`, `buildPavilion`, `buildVilla`), `src/engine/world/sky/Decor.js` (`buildBalustrade`, `buildSkyStatue`, `buildSkyBanner`, `buildPlanter`) |
| **F — bridges and falls** | `src/engine/world/sky/Viaduct.js` (`buildViaduct`), `src/engine/world/sky/SkyFall.js` (`buildSkyFall`) |
| **G — magic** | `src/engine/world/sky/Magic.js` (`buildHalo`, `buildSkyCrystal`, `buildRuneCircle`, `buildLightBeam`) |
| **H — the level** | `tools/make-aurelis.mjs`, `public/levels/aurelis.json`, `tools/lib/levelgen.mjs` and `tools/lib/levelcheck.mjs` (additive: sky colliders, permissive void rules, sky path tops), `tools/i18n-keys.mjs` (`GENERATED` entry), `docs/design/levels/aurelis.md` |
| **I — camera vistas** | `src/game/CameraVistas.js`, `src/engine/core/CameraRig.js` (additive: `distanceScale`, `yawOffset`), `sandbox/vista.json` |

The lead owns everything else (docs, CLAUDE.md, the merge of reports).

*As built:* `src/engine/world/sky/stubs.js` was deleted at integration (§6.9). The street furniture's
`src/engine/world/sky/Street.js` (§15) is the lead's. `src/engine/world/
types.d.ts` needed no change (the walk rects' `ground` is in `Props.js`'s `PropResult`). The
lead applied the cross-owner needs and its polish in the owners' files and changed four
unowned ones: `src/editor/tools/SelectTool.js`, `src/editor/viewport3d/TerrainPreview.js`,
`src/engine/world/props/Structures.js` and `src/game/story/Effects.js` (§11 5, 24, 32, 41).

## 6. Interfaces

### 6.1 The door: `src/engine/world/SkyKit.js` (F1; static, Node-safe)

```js
export const SKY_OWNER = 'skycity';
export function skyOf(env)            // env.sky when a plain object, else null (no deep validation)
export function levelNeedsSkyKit(level) // env.sky; a type owned by 'skycity' other than 'vista'; a legend top/side/lip/riser in
                                       // SKY_TEXTURE_NAMES; a bridge opts.style 'viaduct'; a fence opts.style 'balustrade';
                                       // a waterfall with a finite `drop`. Any shape (untrusted data).
export function loadSkyKit()          // once: import('./SkyKitParts.js').then(m => m.assembleSkyKit()) → installSkyKit(parts)
export function installSkyKit(parts)
export function skyKit()              // the parts or null
export function needSkyKit(what)      // the parts; throws `the sky kit is not loaded (${what})` otherwise
```

*As built:* exactly these exports. `levelNeedsSkyKit` also says yes for a `marketStall` whose
`opts.cloth` is a sky texture (§11 5); a sky texture typed into any other field (a house's wall)
loads nothing and shows magenta. `loadSkyKit()` resets its job on a failure, so a later call tries
again. Since the materials-and-light pass (§11 57): `SKY_TREE_KINDS` (`OWNED.skycity.treeKinds`:
`['skycypress']`), and `levelNeedsSkyKit` says yes for a `tree` of such a kind and for
`environment.forest.areas` whose `kinds` name one; `installSkyKit(parts)` returns the installed table.

### 6.2 The parts table (`assembleSkyKit()` in `SkyKitParts.js`, F2)

`assembleSkyKit()` imports each owner's module with `Promise.allSettled([import('./sky/…'), …])`,
registers the textures (`registerTextureSet(skyTextures, SKY_TEXTURE_NAMES)` — the stub set from
`stubs.js` when `textures/sky.js` failed to load), registers the tops and map colours
(`registerTops`, `registerTopColors`, minimap classes), and returns one frozen table. A module that
fails to load logs `console.error('[sky kit] <module> failed: …')` and its functions come from
`stubs.js`, so every page keeps working while an owner is mid-edit.

*As built* (§11 1–3): the loading above was the build's device and is history. `SkyKitParts.js`
imports the owners' eleven modules (ten under `sky/`, and `textures/sky.js`) statically, so the kit
is one dynamic chunk, `SkyKitParts`, fetched by `loadSkyKit()` only. `assembleSkyKit()` runs once per
page and synchronously: it registers the texture set, the sky tops' colours on the painted level map
(`registerTopColors`) and their minimap classes (`registerMapClasses`) — no `registerTops` — and
returns the frozen table of exactly the names below.

```text
// point props: (f: PropFactory, x, y, z, opts) => PropResult  — y is the ground height (baseY over the void)
buildCathedral, buildSpire, buildPavilion, buildArcade, buildVilla,           (D: Cathedral.js, Spires.js; E: Civic.js)
buildHalo, buildSkyCrystal, buildRuneCircle, buildLightBeam,                  (G: Magic.js)
buildSkyStatue, buildSkyBanner, buildPlanter,                                 (E: Decor.js)
buildFloatingIsle,                                                            (B: FloatingIsles.js)
// line styles: (f, x0, z0, x1, z1, y, opts) => PropResult — y: the deck height (bridge) / ground at the middle (fence)
buildViaduct (F: Viaduct.js), buildBalustrade (E: Decor.js)
// the fall: (f, x, z, top, drop, opts: { width, facing, seed, id }) => PropResult — top: the water surface upstream
buildSkyFall (F: SkyFall.js)
// world step generators (src/engine/utils/steps.js: yield undefined between slices of ≈ 2–5 ms, never { wait }; return the result)
undersideSteps(tileMap, sky, ctx: { textures, big })            → { object: THREE.Group, meshes: THREE.Mesh[], dispose() }   (B: Islands.js)
skySurroundingSteps(ctx: { textures, tileMap, sky, big, level }) → { object, meshes, update?(dt, view), dispose() }           (C: SkyScenery.js)
// as built since the materials-and-light pass (§13.3):
buildSkyTree(f, x, y, z, opts)          → PropResult   (a tree of a kind the sky city owns: PropFactory.tree's route; sky/Plants.js)
addSkySheen(tileMap, { dome?, sky? })   → void         (the TileMap's sky floors and marble polished, before the snow patch; sky/Sheen.js)
// as built since the street furniture (§15): PropFactory.lamppost / signpost's routes for opts.style 'gilded'
buildSkyLamppost(f, x, y, z, opts), buildSkySignpost(f, x, y, z, opts)   → PropResult   (sky/Street.js)
```

`sky` is `skyOf(level.environment)` (raw, defaults not applied: each reader applies §4.4's). `big`:
the level takes the big-level path (> 64 tiles). Each owner's module exports exactly its functions
under these names.

*As built:* `undersideSteps` also returns `emissives` and `stats`; `skySurroundingSteps` always
returns its `update`, and `stats` (§11 3); the owners' modules export more beside these names
(§11 20). Since the materials-and-light pass the table also holds `buildSkyTree` and `addSkySheen`
(above), and the kit's chunk registers more as it runs: `sky/Plants.js` registers the sky lawns as
the TileMap's organic and grass tops (`registerTops`), their map colours and minimap classes, and
the sky ground's sprites (`registerPropSprites`) — §11 57. `Sheen.js` and `CloudSea.js` sit in a
chunk of their own, `Sheen`, which `SkyKitParts` and the floor reflections share (§7). Since the
gilding pass (§14.3) the kit's chunk also holds `sky/GoldTrim.js`, the builders' gold helpers
(`goldStrip`, `goldPath`, `goldBar`, `goldBand`, `GOLD_EDGE` and the rows `GOLD_MID_V`, `GOLD_GLOW_V`,
`GOLD_PALE_V`), which the table does not name: the builders import it (`Gothic.js`'s `needleSpire`
lines its needles' arrises with its strips: `NEEDLE_RIB`). The floor reflections' chunk holds
`sky/GoldBounce.js` (`BOUNCE_BLOCK`, `GOLD_KEY_GLSL`, `GoldBounce`).

### 6.3 Materials: `src/engine/world/sky/materials.js` (A)

```js
export const SKY_GLOW   // frozen { glass, window, gold, crystal, rune, orb }: { day, night } emissive levels
export function skyMaterials(f) // frozen, cached per PropFactory's TextureLibrary:
  // marble, smooth, paving, gold, goldGlow, glass, window, crystal, roof, rock, cloth, rune, moss, flowers
  // — library materials (f.textures.material(name, extra)) with ONE fixed `extra` per name
  //   ({ vertexColors: true } + emissive params for the glowing ones), so every builder shares them
export function glow(material, kind) // → { material, day, night } for PropResult.emissives (SKY_GLOW[kind])
```

Builders take every sky material from `skyMaterials(f)`; nobody calls `textures.material('sky_…')`
with an `extra` of their own (a different `extra` is another material and another batch). Per-prop
clones only where a glow must differ (pass them in `parts.materials`).

*As built* (§11 6–9, 11, 48): `skyMaterials` takes a PropFactory or a TextureLibrary and has 22
materials (also `plaza`, `inlay`, `lip`, `marbleLip`, `cloud` and `orb`, and since the look pass
`magicGold` — `sky_gold_glow` in the magic's yellow gold, emissive `0xffcc55`, by day ≈ (1.2, 0.72,
0.11) linear: a circle's turning strokes, a hovering circle, a crystal's setting — and `facet` —
`sky_crystal_facet` at the crystal's levels: the floating crystals), each made on first read;
`SKY_GLOW` holds glass 1.0 / 1.35, window 0.5 / 1.3, gold 0.7 / 1.45, crystal 1.4 / 1.25, rune
1.6 / 1.45 (`0xffcc55` too: by day ≈ (1.6, 0.97, 0.15)), orb 0.9 / 1.45 and the look pass's
`magic` 1.2 / 1.45 (day / night; at the build glass 0.8, crystal 0.65, rune 0.75 by day); `glow()`
falls back to the gold levels for an unknown kind; `FLOWER_TINTS` and `FLOWER_SPLIT` are exported
too. The shared clone is the halos' white-gold (`luminati:sky-halo`, emissive (1, 0.86, 0.58), one
per texture library); the soft glows share one built-in material per texture library
(`luminati:sky-glow`, Magic.js `glowMaterial`); the beam's two are per-prop shader materials freed
through `parts.materials`. Since the materials-and-light pass (§11 54, §13.3) `skyMaterials` puts the
sky sheen on nine of them as it makes them (`SHEEN_OF`): `gold` the kind `gold`, `goldGlow` and
`magicGold` the kind `glow`, `marble` and `marbleLip` `marble`, `smooth` `polished`, `paving`,
`plaza` and `inlay` `floor` — still one material per name, so the batches are as before; the halos'
clone of `goldGlow` keeps the plain program (`Material.copy` takes no `onBeforeCompile`).
`FLOWER_TINTS.red` is a coral (0.85, 0.2, 0.1; hue ≈ 15° on screen, the painting's) and `green` a pale
yellow-olive greenery (0.56, 0.5, 0.18). The gilding pass (§14.3) added no material: every new trim,
surround and rib lands in the `gold` / `goldGlow` batches. The sheen's metal gained two GGX lobes and a
band profile (`SheenSpec.lobes` / `profile`, the per-material uniforms `uShH` / `uShI`) and, during the
floor reflections' scene pass, writes the gold's mark into the scene alpha (`GOLD_MARK`); `textures/sky.js`
exports `PANE_OPENINGS` (the window panes' painted openings, which Civic.js's gold surrounds follow) and
paints the marble lip's gold band on rows 8–12.

### 6.4 Floating props

`ObjectBuilder` passes `y = tileMap.getHeight(x, z)`, which is `baseY` over the void. Floating types
(`halo`, `skyCrystal`, `runeCircle`, `lightBeam`, `floatingIsle`) compute their height as
`Number.isFinite(opts.y) ? opts.y : y + (opts.lift ?? default)`. Halos around a spire or the
cathedral use `opts.y` = the apex height minus an offset (`spire`, `cathedral`: the apex is at
`y + height` exactly).

*As built:* the apexes are exact (D measured cathedrals of height 12, 26 and 40, one turned, and
every spire kind at 4, 16 and 40; the look pass re-measured them at 12, 26, 56 and 64 — one turned,
a 36 × 32 and a 12 × 10 plan — and every spire kind at 4, 16 and 60, and the cathedral's apex is the
top on all 544 plans it tried: 8 footprints, 17 heights from 12 to 64, 0, 8, 31 and 32 spires).
What each floating type puts at its height — a halo's centre, a pendant's top, the other crystals'
lowest tip, a circle's plane, a beam's base, an islet's lawn — is §11 12.

### 6.5 PropResult conventions

- Build static parts in one `f.builder()` per prop, `f.finish(b, name, x, y, z, rotation)`, so
  `mergeStatic` folds the whole city into a few batches per material. Library materials only.
- Glow: `emissives: [glow(m, 'glass'), …]`. Never a THREE light; at most a couple of `lights`
  descriptors per big building (portal lamps, `nightOnly`), none on small props.
- Animated parts (rings, crystals, circles, bobbing islets): their own builder,
  `.build(name, { castShadow: false })`, `group.userData.dynamic = true`, tracked, animated in
  `update(dt)` with wrapped angles and a seeded phase (`f.rng`). About 40 dynamic meshes in the whole
  level at most.
- Additive / transparent effects (glow cards, the beam, the falls): `depthWrite: false`, fog chunks,
  multiplied by `(1 − fog)`; `createGlowMaterial` (`props/Flame.js`) for soft auras.
- Colliders in world space after `finish` (`f.boxColliders` for footprints, circles for columns);
  split anything larger than ≈ 30 u into several boxes.
- Determinism: `f.rng(kind, x, z, opts.seed)`, `hash2`, `fbm2`; never `Math.random()`.
- Untrusted data: read kinds with `includes` / `isOwnKey`, numbers with `optNum(v, d, lo, hi)`.

*As built:*

- The light descriptors: the cathedral's two portal lamps, a viaduct's (at most two), a crystal
  obelisk over 6 u tall (one) — §11 13. Nothing else carries one; no THREE light was added.
- The beam's core is opaque and writes depth; the sky falls are transparent and write depth; the
  magic's soft glows run shaders of their own on one built-in material per texture library (since
  the look pass: their values in vertex attributes, so every aura and every still glow card merges
  into the level's batches — one batch on Aurelis), the orb statue's glow card `createGlowMaterial`
  (§11 10, 11).
- A viaduct's walk rects say `ground: 'stone'` (`PropResult.walkRects[].ground`, §11 14); a
  rotunda's and a gazebo's floors and a colonnade's stylobate are walk rects (§11 22).
- The dynamic meshes: a still islet (`bob` 0) merges, and since the look pass every magic prop with
  `spin` 0 — a crystal then does not bob either —; the rest turn or bob — 16 animated props on
  Aurelis, ≈ 39 moving meshes by the builders' per-prop numbers (§11 18, 49). Banners are static
  (§11 23).

### 6.6 World and editor (F2)

- `World.buildSteps`: `if (!skyKit() && levelNeedsSkyKit(level)) yield { wait: loadSkyKit() };`
  beside the other kit gates (before textures and terrain).
- Terrain: `buildLevelTerrainSteps` passes `edgeAO` (TileMap option; absent = today's 0.24) when
  `skyOf(env)`, derived from the level itself so the editor's terrain agrees.
- After the terrain: `this.undersides = yield* skyKit().undersideSteps(tileMap, sky, { textures, big })`;
  its object goes under `root`. In `_treeSteps`, where the outer ground is built:
  `this.skyScene = yield* skyKit().skySurroundingSteps({ … })`. Both disposed in `dispose()`;
  `skyScene.update?.(dt, view)` from `World.update`. Each owner culls its own meshes on big levels
  (`cullByBox`) or keeps them few.
- `LevelLook`: `forestBorderOn` / `outerSceneryOn` are false on a sky level.
- Waterfalls with a finite `drop`: World adds no foot mist, spray anchor or roar at the foot; the
  fall's own `emitters` are used.
- `Climate.applyClimate` / `showLevelSky`: on a sky level the keyframes are `SKY_KEYFRAMES`, the
  camera dust `SKY_DUST` (both from `src/game/sky/SkyLook.js`) and `lighting.sky.lowerClouds =
  sky.lowerClouds ?? 0.8`; any other level gets its own keyframes back and `lowerClouds` 0.25.
- `EditorApp.start` loads the sky kit with the others; `SceneryPreview` builds the sky surroundings
  and the undersides for a sky level (its `envKey` includes the sky).

*As built:* all of the above, and:

- World registers the undersides' `emissives` (§11 3); `World.stats.sky` is `{ undersideMeshes,
  sceneMeshes }` on a sky level; the undersides are one mesh per material (§11 4).
- The cloud sea (`CloudSea.js`, C) is the background of almost every frame — seen 50–180 u away
  through every void gap and past the map's edge —, so it is one camera-following shader slab, not a
  flat texture, which would read as a floor: a 900-u plane at the slab's top (`clouds.y`) whose
  fragment shader marches the view ray down through a world-space cumulus height field (relief
  mapping, at most 20 distance-scaled steps), lit by the shared sun and moon (soft self-shadowing,
  the islands' shadows from a mask of the map's land), posterised into six bands with ordered
  dithering (pixel art that survives the far depth of field) and hazed with its own share of the fog
  (`sky.haze`), fading into the fog colour from 300 to 390 view depth. It is opaque and writes its
  depth at the slab's top, not at the marched surface (`gl_FragDepth` would cost early-z: KNOWN_ISSUES
  SKY-06), draws after the city and never in the shadow pass; with the cumulus banks, wisps and
  distant scenery on its palette, 4 draw calls and 4 programs, all built and warmed at load.
- A fall with a `drop` keeps its roar, at its lip (§11 16).
- Climate: `showClimateSky(lighting, climate, season, sky)` and `lowerCloudsOf(env)` (§11 25); since
  the look pass the sky post look and the dome's look too (§12.3): `showSkyToneMapping`,
  `showSkyGrade` and `showSkyDome` in `applyClimate` on every level applied, before it builds (the
  page's own back on any other level, exactly); `showLevelSky` the tone curve and the dome's look
  (the editor's preview, the props gallery).
- Weather (the look pass): a sky level's grade base and day exposure by the camera's view
  (`levelGrade`, `levelExposure`; null elsewhere), which Game feeds every frame with the view's
  openness (`weather.vistaWeight = _viewOpenness()`); `skyLevel` keeps the magic's day glow under
  an overcast sky (`applyEmissiveDay`'s sky flag; the editor's preview passes it too).
- The editor: a double-click inside a vista selects it, the terrain preview rebuilds when the sky's
  edge occlusion changes, the scenery preview animates the surroundings (`update(dt, view)`), the
  dust is the sky's (§11 24).
- The player's footsteps are stone on the sky tops and on a viaduct (§11 14).
- The materials-and-light pass (§13.3): World polishes the TileMap's sky floors and marble right after
  the undersides, before the snow patch (`skyKit()?.addSkySheen(tileMap, { dome: lighting.sky, sky })`:
  a no-op without the kit or the textures); the editor's `TerrainPreview._snowPatch` does the same
  after every rebuild with its scene's dome and the level's sky. Game makes the floor reflections
  on the first sky level (`game.reflections`, a chunk loaded beside the world build) and sets them
  as PostFX's scene stage with the level's water for the pools; `_detachLevel` takes the stage
  off. `applyClimate` and `showLevelSky` also show the light beyond the keyframes
  (`Climate.showSkyLight`: the day shadows' radius, the fog's haze tint). GroundDetail grows the
  sky kit's olive meadow on a sky lawn top; `PropFactory.tree` hands a sky tree kind to the kit.
- The gilding pass (§14.3): Game calls `reflections.setCity({ x0, x1, z0, z1, yMin })` beside
  `setWater` — the TileMap's bounds ± 6 u, yMin −8 —, so the stage's two new terms, the marble's
  crease and the gold's warm bounce, run only inside the city's box. `REFLECT_DEFAULTS` gains
  `crease`, `upFacing` and `bounce`; `strip({ crease, bounce })` is a measurement hook that
  recompiles the composite without a term; debug views 5 and 6 show the terms. The editor has no
  stage: its preview shows the gilding and the sheen, never the crease or the bounce.

### 6.7 The look: `src/game/sky/SkyLook.js` (C)

```js
export const SKY_KEYFRAMES // the 13 keyframes (DEFAULT_KEYFRAMES' names and hours), every field given:
                           // a high-altitude palette — deep blue zenith, pale horizon (the fog colour), white-gold sun,
                           // bright cool bounce (hemiGround), golden hour without blowing the marble out, a deep blue night
export const SKY_DUST      // climateDust overrides: a few gold motes drifting up
```

Optional per-frame offsets go through a function Game can call after `weather.update` only if C
needs them (report it; F2 has no hook for it by default).

*As built:* frozen, data only (the module imports nothing: Climate.js imports it statically). The
look pass added two exports, `SKY_POST` (the post look) and `SKY_DOME` (the dome's look, §12.3),
and tuned the keyframes for the Neutral tone curve: the day horizons a pale, part-grey band
(`#acb9c7`, `#aab9c6`, `#afbdc8`, also the fog colour) under an azure top (`#3270ae`, `#2e6dac`,
`#3472b0`) — at the build a clear blue (§11 26, 45) —, the dome's own clouds 0.38–0.42 by day
(0.34–0.38 before); the daytime sun 3.3–3.5, golden hour a pale gold `#ffd48a` at 4.8 (an orange
one at 4.4 before); the day exposures 1.53–1.56, golden hour's 1.58, the night's 2.06 (1.04–1.06,
1.1 and 1.38 under ACES); the fog densities about a third under the game's; the night a deep
starry blue (horizon `#21366c`).
The materials-and-light pass (§13, §11 56) made the light bounce-dominant and added a fourth export,
`SKY_LIGHT` (`shadowRadius` 4: the day shadows' soft radius in shadow texels; `haze` `{ tint:
'#e2d5de', mix: 0.45, lift: 0.06, sun: [18, 40] }`: the fog's lavender tint, faded in with the sun's
elevation — `Climate.showSkyLight`, §13.3). As built, by day (morning / noon / afternoon): the sun a
neutral white at 3.6 (`#ffffff`, `#ffffff`, `#fffaf2`), `hemiSky` a dim mauve `#aca0b2` (`#aca0b0`),
`hemiGround` a rose-lavender bounce `#d9c9e7` / `#d9c9e7` / `#dbc9e3` at `hemiI` 1.5 (1.48), cast
shadows 0.9, the horizons `#a6b6c7` / `#a5b6c6` / `#a9bac8` under azure tops `#246eb2` / `#226ab0` /
`#2670b4`, the fog 0.0032 / 0.003 / 0.0032, the exposures 1.435 / 1.421 / 1.411; golden hour a
`#ffd48a` sun at 4.6 over a mauve sky term (`#9a8cb8`) and a gold bounce (`#e2d2c0`), fog 0.0029,
exposure 1.58; sunset's fog 0.0055, pink dawn's 0.0051 (exposure 1.45), sunrise's 0.0045 (sun
`#ffcaa6` at 3.0, exposure 1.43); pre-dawn, dusk, blue hour and night with bounces of their own
(rose, mauve, the moonlit sea's), the night's exposure 2.0. `SKY_POST.grade` lifts the highlights
toward a cool white (`highlightsTint` [0.018, 0.024, 0.033] since the pass's third round, [0.012,
0.016, 0.022] in its second) that spares warm, saturated colours (`highlightsWarm` 1: the gold, the
halos and the rune circles keep their saturation) and tints the shadows a near-neutral rose-violet
(`shadowsTint` [0.022, 0.015, 0.026]); `viewExposure` `{ plain: 0.81, open: 0.97 }` (`{ 0.82, 1.0 }`
in the second round, the plain camera 0.79 in the first), both under a high sun only; since the
third round also `viewFill` `{ plain: 1, open: 0.9 }` (the sky fill, `hemiSky`, by the view) and
`rain` `{ fog: 2.0, exposure: 1.08 }` (the rain's veil and light over the thin day air) — Weather's
`levelFill` and `levelRain` (§13.3). Since the gilding pass (§14.3): `highlightsTint` [0.0234, 0.0312,
0.0429] (× 1.3), `viewExposure.open` 0.965, `viewFill.plain` 1.12, and two new fields — `viewLift`
`{ plain: 0.8, open: 1 }`, the highlight lift by the camera's view (Weather's `levelLift`, written into
PostFX's `grade.highlightsLift`), and `shadeView` [0.2, 0.7], the facing-the-sun cosines over which
the opened view's exposure and fill trims are taken back (Weather's `levelShade`).
`SKY_DUST`: 96 gold motes (`#ffd27a`, hdr 2.1) drifting up at 0.12 u/s, `nightVisibility` −0.15 —
the dust preset's motion, texture and blending, so no program is added. The module has no
per-frame hook; since the look pass Game hands Weather the view's openness every frame
(`vistaWeight`), which a sky level's day exposure and grade base follow (§6.6), and since the
materials-and-light pass's third round its sky fill.

### 6.8 Camera vistas (I)

```js
// src/game/CameraVistas.js
export function createCameraVistas(game, level) // null when the level has no `vista` objects
class CameraVistas {
  apply(dt, playerPos) // every play frame from Game._updatePlayCamera, after the base pitch target, unless photo mode or a framing
  dispose()            // restore what it changed (fog start, DOF blur, the rig's distanceScale / yawOffset / lift / fov)
}
// src/engine/core/CameraRig.js (additive)
rig.distanceScale = 1 // multiplies the distance where the camera is placed (and in focusDistance)
rig.yawOffset = 0     // radians added to the yaw where the camera is placed
```

With `distanceScale` 1 and `yawOffset` 0 the rig computes exactly what it does today. `apply` eases
toward the blended framing (≈ 1–1.5 s), keeps the fog start at `effective distance − 7`
(`setFogStart`), scales `postfx.settings.dof.maxBlur`, and sets `rig.lift` and the camera fov.
`Game._applyLevel` disposes the old vistas and creates the new (the rig may not exist yet: read
`game.rig` lazily).

*As built* (§11 28–32): `CameraVistas` is exported too, with `info()`, `weight` and `list`; the rig
also has the getters `viewYaw` and `viewDistance`, and its move basis, `toWorldDirection` and
`uCameraYaw` follow the view yaw; a framing folds the extras in at its start and hands them back at
its end. Each weight eases through two first-order stages of 0.55 s; a teleport between consecutive
frames snaps; `apply` also moves the tilt-shift's sharp band. With the extras at their defaults the
rig is bit-identical to the old one. Game calls `this.vistas?.apply(dt, p)` right after the base
pitch target, inside `!this.photoMode && !rig.framed`. The look pass added `snap()`: the next
`apply` puts every weight at its target where the player stands, as a teleport does, but leaves the
rig's pitch to ease — `Game._beginTitleGlide` calls it, so the glide out of a title camera's look
lands on the spawn vista's final framing (§12.3, §11 46).

### 6.9 Stubs while owners work

F2 writes `src/engine/world/sky/stubs.js` (simple stand-ins for every function of §6.2: marble boxes
and gold rings at the right size; `buildViaduct` = `buildBridge`, `buildBalustrade` = `buildFence`,
`buildSkyFall` = `createWaterfall` with no pool; an empty underside; one flat cloud plane) and a
**stub only if the file does not exist yet** for `src/game/CameraVistas.js` (`createCameraVistas`
returning null) and `src/game/sky/SkyLook.js` (`SKY_KEYFRAMES` = a copy of the default keyframes,
`SKY_DUST` = null). I and C overwrite those files (Read, then Write).

*As built — history:* F2 wrote all three; I and C overwrote their two; the stand-ins of `stubs.js`
stood in for owners mid-edit in several builders' runs (a cathedral and a villa builder that threw,
the spires', the civic and the scenery modules not yet written). At integration, once every owner had landed, the lead deleted `stubs.js` with
the parts table's `status` field, `World.stats.sky.stubs` and the props gallery's `&stubs=1` mode
(§11 1). Nothing of them remains.

## 7. Invariants (the build must keep them)

1. **Other levels do not notice the sky city.** Every new path is gated on `skyOf(env)` /
   `levelNeedsSkyKit(level)` or the new optional fields; with them absent the old code runs, byte
   for byte (the 8 generators' `--check`; Emberfall 57 programs, Cinderwatch 63).
2. No new `TILE_TYPES`, `DEFAULT_ENVIRONMENT` key, `EMITTER_PRESETS`, `CRITTER_KINDS`,
   `NPC_ACTIONS` entry or default on an existing type; no `setpiece` / `story` / `campaign` /
   `interior` / `combat` flag on a new type.
3. Point lights: the level's lamps (≤ 12 real, pooled above) + the 4 parked VFX lights, fixed from
   the first frame; never add a light, never toggle `visible`. Glow is emissive.
4. Every material and effect exists at the end of `World.buildSteps` (warmed against
   `postfx.sceneTarget`); nothing is created in `update()`. Programs at load = programs after play.
5. Determinism (seeded RNG / hash2 / fbm2 only). Level data is untrusted.
6. Nothing loads from the site root (`import()` relative, `BASE_URL`).
7. Budgets for Aurelis: ≲ 300 draw calls including the shadow pass at the densest default view;
   one 2048² shadow map; the dynamic meshes ≲ 40.
8. `npm run typecheck` 0 errors in both programs at the end.

*As built* — measured after integration on `game.html?level=aurelis&autostart=1` at 1600 × 900 on a
GTX 1060 (the dev server; 0 page errors, console errors, warnings and failed requests), again
after the look pass (2026-10-29, every run `--strict`; the full set in §12.5), and after the
materials-and-light pass (the same day, its QAs after its second and third rounds; the full set in
§13.5):

| # | Measured |
| --- | --- |
| 1 | Emberfall 57 programs, Cinderwatch 63 — unchanged; the eight shipped generators' `--check` byte-identical (and `make-aurelis.mjs --check`); every shipped level file needs no sky kit and round-trips byte for byte (F1's probe of all 33). After the look pass too: Emberfall's fingerprint (57 programs, 233 draw calls, 336,532 triangles, 12 lights) and the world geometry of six levels hash as at `5e559b2`, and the sky dome at its defaults renders bit-identically. After the materials-and-light pass: Emberfall's fingerprint identical to `0654786`'s and its frozen frames within 2 LSB of a `0654786` export at five hours and in rain (0 pixels over 2); Cinderwatch 63 programs, 172 draw calls, 611,914 triangles; no sky chunk (`SkyKitParts`, `Sheen`, `FloorReflections`) fetched on either. After its third round (whose grade term and weather bases are engine-wide but gated): Emberfall's fingerprint as round 2's and its frozen frames within 1 LSB of a `fff2eb6` export (§13.4), its grade's output stage 0.221 / 0.222 ms in both trees; Cinderwatch as before. After the gilding pass (whose grade and weather terms are gated likewise; its QA against a `523da2d` export in the same batch of runs, the governor pinned at scale 1): Emberfall 57 programs, 231 draw calls and 336,592 triangles in both trees, Cinderwatch 63 programs, 171 / 172 draw calls and 611,902 / 611,904 triangles (the villagers' wobble from load to load); the fingerprint script's stats on Emberfall, sample-hamlet, brightwater-crossing, starfall-vale and Cinderwatch Pass the export's, their frozen frames' world geometry hashing alike on all five and their frames at 10 h and 17.2 h within each tree's own load noise (§14.4) |
| 2 | Kept. Two option lists grew, neither with a default: `CLOTH_TEXTURES` (`sky_awning`) and the bridge's Width range (to 6); the look pass widened three catalog ranges (§4.2) and added optional `titleCamera` fields, absent by default (§11 46); the materials-and-light pass appended `skycypress` to `TREE_KINDS` (owned: no other generator covers it) |
| 3 | The 12 pooled lamps (from the 18 lampposts, the cathedral's 2 portal lamps, the long viaducts' lamps and the two 6.4-u islet crystals) + the 4 parked combat VFX lights; the look pass, the materials-and-light pass and the gilding pass added none (the lamps reach the gold as a sheen of their Lambert light, no light more; the warm bounce is a screen-space glow) |
| 4 | 59 programs at load = 59 after the title, the glide into play, 22 vista spots and three hours (17.3, 21.5, 6.5), after the look pass; `?look=cinematic` 63 = 63 (at integration 63 = 63 after a tour of 14 spots, three hours and teleports). By the reports the kit's own programs are the cloud sea's 4, the magic's 3 (`luminati:sky-glow`, the beam's core and glow), the falls' 1, and the rune's alpha cut-out + emissive map — the other materials reuse existing programs (the library's feature sets, the flame's glow); a sky level's Neutral output pass is compiled by the level's warm-up (§11 44). Since the materials-and-light pass **66 at load = 66** after the standard tour (the vistas, the plain spots, the establishing views, six hours, rain and clear again) and after the title tour; `?look=cinematic` 70 = 70: the sky sheen's 4 and the floor reflections' 3 (§13.3), all compiled at load; the third round added none. Since the gilding pass **68 = 68** after the standard tour and the title tour, `?look=cinematic` 72 = 72: the warm bounce's key and blur, warmed in the stage's `warmup` (§14.4) |
| 5 | Kept: seeded only; untrusted options clamped or compared (E's 402 hostile option sets, I's hostile vista data, F1's `normalizeSkyEnv` probe; the look pass's heaps with garbage vista, title and cathedral fields) |
| 6 | Kept: the kit's `import()` is relative; `sandbox/sky_world.html` ran with `--base=project` (F2) |
| 7 | Scene draw calls with the shadow pass, after the look pass — every view ≤ 300, the widest the title 296, the spawn and the Arrival Terrace 292, the Pendant Lookout 288, Captain Ewan's lookout 284, the Morning Span 281, the Grand Viaduct's vista 266 at its middle and 278 at its south end; the Court 201, the cathedral's front 172, the observatory 134, the crystal islets 81 / 85, a plain spot 125; golden hour at the viaduct 277 (the table: §12.5). At integration, with the old framings: the spawn 281, the Grand Viaduct's vista 280–302, the Court 185, the front 204. 0.8–1.56 M triangles (0.67–1.2 M). One 2048² shadow map (the vistas leave the sun's frustum alone: scaling its extent with a vista — 26 against 40 and 44, compared on the Grand Viaduct's and the cathedral's views — made no visible difference). The dynamic meshes: §11 18. After the materials-and-light pass every vista and the title still ≤ 300 — the south-west establishing view 297, the title 296, the Arrival 292 (293 at dawn) — with one call more where the water shows (the pools' mask; the table: §13.5); after its third round the same in every view. After the gilding pass −2 to +2 per view against `523da2d` on its QA's tour (the gold is merged into the existing batches): the south-west establishing view 297, the title 296 (its drift 295) and the QA's golden-hour establishing framing 304, all as before (§14.5) |
| 8 | 0 errors in both programs |

Load (`__luminati.loadMs`) ≈ 5.1–5.6 s on the dev server after the look pass (9 runs, mean 5.34 s;
5.07 s at `5e559b2` the same day; ≈ 5.9 s in the integration's run); 5.07–5.36 s after the
materials-and-light pass (4.82 s for a `0654786` export in the same batch of runs; the floors' larger
textures alone paint ≈ 30–45 ms longer, while the set-piece kit is no longer fetched); 5.18–5.67 s
in 13 runs after its third round (5.19 s against 4.85 s for a `0654786` export and 5.11 s for a
`fff2eb6` one in the same batch); after the gilding pass 5.38–5.44 s, a mean of 5.41 s against
5.43 s for a `523da2d` export (its QA: 4 cold loads per tree, interleaved, Google Fonts; the world
build 2.16 s against 2.11). `npm run level:check --
aurelis`: 0 errors, 1 warning (17.6 % of the path tiles behind roofs — a composition rule; the
generator's own count is 9.2 %; 21.1 % and 9.5 % before the look pass; the same after the gilding
pass, which changed no collider).

**The scene alpha** (since the materials-and-light pass, revised by the gilding pass: §13.3,
§14.3). On a sky level the HDR scene target's alpha is a mask while the floor reflections' scene
pass runs (`SHEEN_MASK`): a floor writes `1 − k` (≤ 1), the gold its mark `GOLD_MARK` (5: the
sheen's metal programs and the stone's gold texels that are not on a floor's up-facing face, opaque
materials only), the pools' mask adds 32 (a pool from 9), an additive glow adds its alpha²; 1 … 9
reflects nothing, and every path to the screen writes 1. Nothing but the pools' mask may reach 9,
and a new effect drawn over a floor or the gold keeps the destination's alpha (KNOWN_ISSUES SKY-25).

**The bundle** (the chunk-size limit set aside for the proof of concept, §1; §11 40). `node tools/check-chunks.mjs`
passes the game chunk, 370.39 kB against its 382.31 kB (365.13 kB before the look pass), and fails
game.html's static JavaScript: 1731.04 kB against 1696.39 kB, 34.64 kB over (1722.57 kB before the
look pass, 1694.32 kB before the sky city) — waived for the proof of concept
(KNOWN_ISSUES SKY-02); the limit was not raised. The sky kit is one dynamic chunk, `SkyKitParts`
(251.17 kB, gzip 94.60 kB; 230.43 / 86.07 kB before the look pass), loaded only by a level that
needs it. Besides the wiring (World, Game, Climate, the rig, the catalog, `normalizeSkyEnv`), the
static graph holds the door (`SkyKit.js`), the palette and post look (`sky/SkyLook.js`, data only),
`CameraVistas.js` and, since the look pass, Climate's and Weather's sky post look, the title
camera's look and glide (`Game.js`) and the dome's two uniforms (`Sky.js`).

*After the materials-and-light pass* (§11 61): the game chunk 370.87 kB (gzip 122.77 kB); game.html's
static JavaScript 1734.39 kB, 38.00 kB over (+3.35 kB: PostFX's stage hook and Game's wiring of it,
the lighting's haze, `SKY_LIGHT` and `showSkyLight`, the sky plants' names and routes —
`SKY_TREE_KINDS`, `SKY_LAWN_TOPS`, the ground detail's sky meadow); the kit is now `SkyKitParts`
(241.30 kB, gzip 91.00 kB) and the chunk it shares with the floor reflections, `Sheen` (`Sheen.js`
and `CloudSea.js`: 35.02 kB, gzip 13.04 kB); the floor reflections are a chunk of their own,
`FloorReflections` (17.23 kB, gzip 6.36 kB), imported by `Game._buildLevel` on a sky level only.
No other level fetches any of the three.

*After its third round* (§11 62): the game chunk 371.15 kB (gzip 122.87 kB; within its 382.31);
game.html's static JavaScript 1735.18 kB in 15 files, 38.79 kB over (+0.79 kB: `SKY_POST`'s new
fields and their readers in Weather and Climate, the grade's uniform); `SkyKitParts` 241.35 kB
(gzip 91.02 kB), `Sheen` 37.35 kB (gzip 13.83 kB: the sub-pixel fallback, the lit sheen, the cloud
bands' day factors), `FloorReflections` 23.13 kB (gzip 8.18 kB: the far floor's smooth reads, the
filter along the ray, the pools' flag).

*After the gilding pass* (§11 67, §14.5; its QA's builds of `ab9e2d7` and `523da2d`, the same day):
the resolution governor's fix had taken game.html's static JavaScript to 1735.82 kB and the game
chunk to 371.59 kB; the gilding took the static JavaScript to 1736.65 kB in 15 files, 40.26 kB over
(+0.83 kB, all in its second part: `SKY_POST`'s new fields and Weather's readers, PostFX's highlight
lift, the grade's branch, Game's `setCity` line), and the game chunk to 372.12 kB (gzip 122.69 kB by
`check-chunks`; within its 382.31, 10.19 kB left). The lazy chunks: `SkyKitParts` 249.13 kB (gzip 94.56 kB; +7.78 kB, 5.90 of them in
the first part: GoldTrim.js and the builders' gold), `Sheen` 42.32 kB (gzip 15.45 kB; +4.97 kB: the
two-lobe metal and the gold's mark), `FloorReflections` 33.97 kB (gzip 11.83 kB; +10.84 kB: the
crease, the bounce and GoldBounce.js) — the built files' sizes, their gzip node's zlib at its default
level, as in the rows above (Vite's own log prints 95.43 / 15.58 / 11.93 kB gzip).

*After the street furniture* (§15.3): the static JavaScript 1737.32 kB (+0.67 kB), 40.92 kB over;
the game chunk 372.12 kB, unchanged; `SkyKitParts` 254.50 kB (gzip 96.55 kB; +5.37 kB, `Street.js` with its lanterns' glass, §15.4).
*After the merge with master* (2026-11-05): the static JavaScript 1737.34 kB, 40.95 kB over, and the
game chunk 372.14 kB (+0.02 kB each: master's travel banner, `swapLevel`'s `banner.hide`).

## 8. The level plan — Aurelis (H builds it; everyone may read it for scale)

`tools/make-aurelis.mjs` → `public/levels/aurelis.json`: `name: 'Aurelis'` (frozen: it seeds the
terrain), subtitle "The City Above the Clouds", 128 × 128, `environment`: `timeOfDay` 10, `clock`
false, `weather` 'clear', `border` 'none', `outerScenery` false, `fogScale` ≈ 0.55, `godRays` false
(the beam replaces them), `camera` default or `{ distance: 32, pitch: 32 }`, `highGround` for the
cathedral terrace, `sky: { … }` (§4.4, with ≈ 16 distant islands and ≈ 8 peaks), a soundtrack that
suits an airy city if one exists (else the default). Not in `SHIPPED_LEVELS`.

*As built:* `fogScale` 0.45; `camera { distance: 32, pitch: 32 }`, `highGround { minY: 7.6, pitch:
36 }`; `soundtrack.explore` `'firstspring'` (The Bells of Evermere's spring song: its audio pack is
fetched on first use); `cinematic.streakThreshold` 2.2; since the look pass the title camera over
the Arrival Terrace (64, 96; drifts 6 / 3) at distance 58, pitch 8, fov 52, lift 14, yaw −10, dof
0.15 — the panorama, gliding into play at the spawn (§11 46; at the build over the Court and the
falls at distance 42); `sky`: the clouds at −26 (cover 0.6, `shade` `#dfe4f2` since the look
pass, `#e8dde6` — lavender-mauve hollows — since the materials-and-light pass), the underside (scale
1.4, max 40, moss, crystals), `edgeAO` 0.62, `haze` 0.6 (0.45 until the materials-and-light pass:
the far islands, the peaks and the far sea fade into the day's lavender air, §11 60), `lowerClouds`
0.85, 18 distant islands (16 at the build), 8 peaks; flowers and shrubs in the Gardens of Aster
only; `water.reflect` 0.3 (the pools mirror the city since the materials-and-light pass: a higher
reflect moved them away from the painting's). Not in `SHIPPED_LEVELS` (English only). The design
page has the whole level as built: [docs/design/levels/aurelis.md](../design/levels/aurelis.md).

The islands (approximate; organic outlines, void margins ≥ 4 tiles at the map edge):

| Island | Tiles (x, z) | Level | What is there |
| --- | --- | --- | --- |
| The Sanctum Isle (main) | 36–92, 12–66 | plaza 12, terrace 16 | The Cathedral of the Dawn Halo on its terrace (centre ≈ 64, 24; front at z ≈ 33), two spires at the terrace's front corners, the Grand Stair (≈ 60–68, 36–40), the Court of Radiance (a round plaza at ≈ 64, 50: a floor rune circle, a crystal floating over it, statues, banners, planters with cypresses), colonnades east and west, two canals running south to the island's edges and falling into the void, a light beam from the cathedral's central spire, halos round the spires, the magic circles and a great pendant crystal under the island |
| The Arrival Terrace (spawn) | 50–78, 92–118 | 12 | the spawn (≈ 64, 112, facing north), a rotunda off the axis, statues and banners lining the walk, a grand gate at the viaduct's south end, edges with balustrades and lookouts over the void, a spring feeding two falls |
| The Grand Viaduct | 64, 66 → 92 | deck 12 | width 4, `opts.style: 'viaduct'`, deck y 6 — the camera reveal of the cathedral |
| The Gardens of Aster (west) | 6–32, 34–80 | 10–14 | cypress avenues, flower terraces, a pond whose fall drops off the west edge, a gazebo, statues, a halo over the pond |
| The Athenaeum (east) | 96–122, 30–76 | 12 | the observatory (a spire of kind observatory with a gyre of halos), a colonnaded court with a rune circle, halls (villas), a crystal garden |
| The Crystal Islets (north-west, north-east) | 12–28 × 6–22; 100–116 × 6–22 | 12 | a great floating obelisk crystal with halos, a shrine |
| The Terraces of Dawn (south-west) | 10–42, 88–118 | 10–14 | white villas (towers, domes), marble stairs, gardens |
| The Lantern Quay (south-east) | 86–118, 88–116 | 12 | a market terrace with stalls, a lookout with a hanging crystal, lamps |

Viaducts join the islands at level 12 (deck y 6, `deckY` explicit, `arch` 0, axis-aligned).
Floating islets, crystals and circles fill the void at several depths. 35–55 robed citizens (presets
with `spec`: white, blue and gold robes, circlets; see the runtime survey's recipes), birds in the
gardens, gold sparkle emitters at crystals and halos, petals in the gardens. Regions for every
island. **Vistas:** the viaduct (pitch ≈ 12, fov ≈ 38, lift ≈ 6, distance ≈ 38, dof 0.5); the
cathedral's front (pitch ≈ 14, lift ≈ 8, fov ≈ 40); the Court of Radiance (pitch ≈ 22, lift 3);
lookouts at island edges (pitch ≈ 58, distance ≈ 40: the drop to the clouds); the observatory and
the crystal islets (pitch ≈ 16–18, lift 5–7).

*As built* (§11 33–39, 53): the islands' tiles — the Sanctum 37–90 × 9–65, the Arrival Terrace
50–77 × 92–118, the Gardens 5–29 × 34–79, the Athenaeum 96–122 × 30–75, the islets 12–28 / 99–116 ×
6–21 (13–27 / 100–114 before the look pass gave them springs), the Terraces of Dawn 8–41 × 87–117,
the Lantern Quay 86–118 × 88–116; the Gardens and the Terraces at level 12 (the flower terraces
13–14, the villa podiums 13). The cathedral is 22 × 18 × **56** with **32** spires and a **marble**
roof (30 and 12 at the build): a forest of needles over a low body; the Lumen — a white column, r 2
— rises from its apex (y 64), the Dawn Halo (a ring, r 15, tilt 12) rings the needles just over
the roofs at the terrace + 0.41 × the height (y 31), the Lumen crown (a gyre, r 2.8) 3.2 under the
apex; two
belltowers (30) stand in the side courts beside the two front spires (28-tall needles). The grand
gate became the **Obelisks of Morning** at the viaduct's foot; the gate is the **Gate of the North**
on the eastern islet's north rim. The great pendant crystal is the **Keelstone** under the
Sanctum's south prow, a white beam rising to it out of the clouds; the Keelsigil's two circles (r 26
at y −2, r 17 at y −8) round the rock cone just under the rim. The pond's fall drops off the
Gardens' south rim; the Athenaeum's court has no colonnade (the arcade stands on the Lantern Quay).
Nine viaducts and three arched footbridges; 46 citizens; 34 regions; 29 slender needles; eighteen
vistas (twelve at the build); 553 objects (412). The falls: eighteen (six at the build), `drop`
31, every island two or more, each from a rill, a channel or a spring basin the camera sees, one
mist emitter each. Lawn only in the Gardens of Aster's beds (160 tiles: the darker grass after the
look pass, the sky city's olive `sky_lawn` and `sky_lawn_flowers` since the materials-and-light
pass; 2,138 lawn tiles at the build). Its 41 trees — 40 in planters and tubs and one on a lawn bed
by the Gardens' south tip (15.5, 71.5; it replaced a pine and keeps its trunk collider) — are sky
cypresses (`skycypress`), so Aurelis no longer loads the set-piece kit (§11 57).

## 9. Builders' rules and report

- Work only in your files (§5). Do not run git commands that write (commit, stash, checkout, reset);
  the lead commits. Others work in the same tree at the same time.
- Verify your own work: `npm run typecheck` (read only the lines about your files), the harness on
  your sandbox or page (`npm run check -- --page=… --query=… --out=<package>-<n> --fps=0`; read the
  PNGs; a fresh `--out` per run; `--fonts=google` is not needed here), and for H `node
  tools/make-aurelis.mjs`. If a page fails because of another owner's module, wait and re-run; never
  touch their file.
- Quality bar: the painting's mood in the engine's pixel-art HD-2D style. Look at your result in
  screenshots and iterate until it is beautiful, not just present.
- Report (your final message): files created or changed; the functions you export and their exact
  signatures; what another package or the lead must do (cross-owner needs, with the exact
  change); numbers (triangles, materials, draw calls, dynamic meshes, programs added); known gaps.

## 10. Process

Survey (8 read-only scouts) → this contract → F1 ∥ F2 ∥ A–I in parallel (stubs keep every page
running) → the lead merges the reports, removes the stub fallbacks once every owner has
landed, renders the level and polishes from screenshots → docs → commit.

*As built:* so it ran, without a review round. The integration applied the reports' cross-owner
needs, replaced the kit's stand-ins by static imports, and polished from screenshots: the
cathedral (30, 12 spires, marble), the halos' and the beam's heights, the arrival vista, the fog,
the peaks, the awnings and the day horizons (§11). The pages the builders made stay as checks:
`sandbox/sky_textures.html` (+ `sky_textures.json`: the 21 textures and the lit materials),
`sandbox/sky_props.html` (the props gallery, `window.SKY`), `sandbox/sky_world.html` (a 72 × 60 sky
level played as `local:skytest`) and `sandbox/vista.json` (the vistas on Aurelis); the generator's
`--check`, `npm run level:check -- aurelis`, and `sandbox/game_levels.html?case=everything`, which
places every sky type too. The look pass (§12) ran its own process — an analysis, six builders by
file ownership, a QA, their fixes, a second QA, the lead's polish — and left the two
texture and props sandboxes showing the sky level's post and dome look (`SKY_POST`, `SKY_DOME`).
The materials-and-light pass (§13) ran five read-only analysts, seven builders by file ownership, a
QA, four fixers and a calibrator, a QA, and the same again on that QA's findings (its third round)
before a final QA; the two sandboxes bind the sheen's environment to
their dome (`bindSheenDome`) and the textures sandbox shows a fourth group, the plants.

## 11. Deviations recorded after the build

Recorded from the eleven packages' reports (each row names its source in parentheses: F1, F2, A–I,
or the integration) and the lead's integration, each checked against the code. "Contract"
names what revision 1 said. Rows 44–53 come from the look pass (§12; their sources its packages
LOOK, ENV, MAGIC, ARCH, SURFACES and LEVEL, its QA and the lead's polish, round 3); where
it changed an earlier row, that row says so. Rows 54–62 come from the materials-and-light pass
(§13; their sources its packages LIGHT, MATERIAL, REFLECT, TEX, PLANTS, ENV, LEVEL, FLOORTEX and
TONE, its three QAs and the lead; row 62 its third round). Rows 63–68 come from the gilding
pass (§14; their sources its packages GT, B1, B2, B2F, C, D, TONE, D2 and R, its measurements and
its QA).

| # | Contract | As built | Why |
| --- | --- | --- | --- |
| 1 | §6.2, §6.9, §10: `assembleSkyKit()` loads each owner's module with `Promise.allSettled`, stand-ins from `sky/stubs.js` for one that fails | `SkyKitParts.js` imports the owners' eleven modules statically: one dynamic chunk; `loadSkyKit()` → `import('./SkyKitParts.js')` → `assembleSkyKit()` (synchronous, once per page). `stubs.js`, the table's `status` field, `World.stats.sky.stubs` and the props gallery's `&stubs=1` were removed at integration; `World.stats.sky` is `{ undersideMeshes, sceneMeshes }`. During the build F2 found the modules through an `import.meta.glob` of their exact paths, with guards round builders, step generators, painters and `update` | Vite rejects a module whose literal `import()` names a file that does not exist yet (hence the glob); the stand-ins kept every page running while the owners worked and had no use once all had landed (F2, integration) |
| 2 | §6.2 the kit registers the tops and map colours (`registerTops`, `registerTopColors`, minimap classes) | `registerTopColors` (the painted level map: paving, plaza, inlay) and `registerMapClasses` (the minimap) only | The marble tops are neither organic, grass nor fringe receivers (§4.5): the TileMap needs no registration |
| 3 | §6.2 the step generators' results `{ object, meshes, dispose() }` and `{ object, meshes, update?(), dispose() }` | `undersideSteps` also returns `emissives` (the crystals set into the rock; World registers them, integration) and `stats`; `skySurroundingSteps` an `update(dt, view)` and `stats`, and accepts `textures` and `big` without using them. The undersides cull themselves on a big level; the surroundings must not be box-culled | The rock's crystals glow by the hour like a prop's, also where no prop registers the shared `sky_crystal` (B); the cloud sea is placed at the camera in its vertex shader (C) |
| 4 | §6.6 each owner culls its meshes on big levels or keeps them few (B's brief: a mesh per ≈ 32-tile chunk, one or two materials) | The map's undersides are one mesh per material for the whole map — 3 draw calls: the TileMap's own `sky_rock` terrain material, `sky_moss`, `sky_crystal` —, casting no shadow (92,786 triangles on Aurelis at the build; since the look pass's faceted core ≈ 37 k, and 2 meshes there: no grassy rim is left, so no moss — row 51). Islands.js reads the TileMap's private `_terrainMaterial`, `_sideTint` and `_aoWall` for the seam | Measured on Aurelis at 10 spots: 32-tile chunks added 10–43 draw calls, a mesh per island 8–23, a mesh per material exactly 3 everywhere — the undersides are seen through every void, so culling saved nothing; the TileMap's own material, tint and occlusion make the seam at `baseY` watertight and seamless (B). A change to those TileMap members must follow into Islands.js |
| 5 | §4.6 nineteen textures; §4.3 (no `marketStall` change) | Twenty: `sky_awning` (32², after `sky_cloth`). `CLOTH_TEXTURES` gains it (a stall's `opts.cloth`), `buildMarketStall` then gives the counter a `sky_cloth` blue skirt, and `levelNeedsSkyKit` loads the kit for such a stall; Aurelis's four Lantern Quay stalls use it | The engine's red-and-white awnings were the one colour off the city's palette (H's known gap; integration) |
| 6 | §6.3 `skyMaterials(f)`: fourteen materials | Twenty — also `plaza`, `inlay`, `lip`, `marbleLip`, `cloud` (plain) and `orb` (`sky_crystal` in white-gold, `SKY_GLOW.orb`) —, each made on first read (frozen getters); it also takes a TextureLibrary. The look pass added `magicGold` and `facet`: twenty-two (row 48) | The floors, the lip bands and the statues' orbs needed shared materials too; the undersides have a TextureLibrary, no PropFactory (A) |
| 7 | §2 magic by day at ≈ 0.6 × night; §6.3 `SKY_GLOW` | Day / night: glass 0.8 / 1.35, window 0.5 / 1.3, gold 0.7 / 1.45, crystal 0.65 / 1.25, rune 0.75 / 1.45, orb 0.9 / 1.45 — gold and rune ≈ 0.5 × night by day; the night levels a little under §2's linear targets. The look pass kept the gold's and reversed the magic's: glass 1.0, crystal 1.4, rune 1.6 and the new `magic` 1.2 by day (row 48) | The 10 h sun already lifts the gold's and the rune's albedo near the bloom knee (more turned them pale yellow); the night keyframes' exposure (1.38 against ≈ 1.06 by day) shows every glow ≈ 30 % brighter (A). Under the look pass's Neutral curve a line over the threshold turns white at its core and keeps its hue in the bloom |
| 8 | §6.3 (the exports) | Also `FLOWER_TINTS` (a planter's bloom tints by `opts.flowers`) and `FLOWER_SPLIT` (0.3125: where `sky_flowers`' leaves end); Decor.js splits each flower card there, the leaves untinted | One tint over the whole card turned the leaves maroon (A, E) |
| 9 | §2 the halos white-gold (1.3, 1.1, 0.7) | One clone of `goldGlow` per texture library (`luminati:sky-halo`), shared by every halo so their still lines batch, never disposed with a level (a library material's lifetime). At the build a light gold, emissive linear (1, 0.64, 0.26) × { day 0.7, night 1.4 }; since the look pass the white-gold the contract asked for, (1, 0.86, 0.58) × { day 2.2, night 1.4 }, its aura's light gold (1, 0.62, 0.24) shown at 1.28 of its intensity by day (0.5 before; row 48) | White-gold had no contrast against sunlit cloud by day; the lower day level lets the lit gold metal show (G). The look pass's white cloud sea and Neutral curve turned that round: far over the threshold by day the line is white-hot, the bloom and the aura its warm glow — the painting's halos |
| 10 | §2 a beam core ≈ (2.6, 2.2, 1.4); §6.5 additive effects `depthWrite: false` | The beam's core is an opaque, depth-writing, pixel-quantised quad with a one-texel hue rim; only its glow is additive (`luminati:sky-beam`, two programs). The gold core peaks at (1.5, 1.14, 0.62), its glow at (0.58, 0.31, 0.07); white and blue tones beside it — since the look pass the white one the painting's white-blue column, core (2.2, 2.3, 2.6), glow (0.3, 0.52, 1.15), and every core tapering over 0.3–0.88 of the height (0.18–0.68 before; row 48). The sky falls are transparent and write depth too | An additive core takes the far background's depth-of-field blur (KNOWN_ISSUES REN-04) and at §2's values bloomed into a pillar of fog (G) |
| 11 | §6.5 `createGlowMaterial` for soft auras | Magic.js's auras and breathing glow cards share one material per texture library (a MeshBasicMaterial running the glow's shaders through `onBeforeCompile`; one program, `luminati:sky-glow`), their values in vertex attributes, so the auras and every still card merge with the level's batches (one batch on Aurelis); the orb statue's glow card keeps `createGlowMaterial`. At the build a ShaderMaterial per prop (the look pass, row 49) | The flame's glow flickers at ≈ 7 Hz (G); the level's batching folds built-in materials only (MAGIC) |
| 12 | §6.4 the floating props' height (nothing on their anchors) | At its height stands a halo's centre; an obelisk's and a cluster's lowest tip; a pendant's top — it hangs from `opts.y`, its chain rising 0.4 × its height into the rock, and placed by `lift` alone its tip floats `lift` above the ground —; a circle's plane (a floor circle within 0.5 u of the ground under it, however placed — at the build `lift` < 0.5 without `y`, which Aurelis's circles never were —: a thinner relief, a gentler aura by day; since the look pass its still frame is the architecture's `goldGlow`, its turning strokes `magicGold`, a hovering circle `magicGold` throughout, every circle's gold albedo tinted (0.95, 1.35, 1.0) toward the magic's yellow and its aura (1, 0.7, 0.24)); a beam's base; an islet's lawn | A pendant hangs from a point and never reaches into the floor it stands over; the others stand on one (G, B) |
| 13 | §6.5 a couple of light descriptors per big building, none on small props | The cathedral 2 portal lamps (night only, `LIGHT_PRIORITY.cathedral` 2); a viaduct at most 2 (night only, from 10 u long; its lamp posts glow from 6 u long); a floating crystal obelisk taller than 6 u 1 (a cool blue, intensity 1.1, distance 1.1 × height within 6–12, by day too) | The descriptors share the 12 pooled lights (§7 3); a viaduct under 10 u is lit by the islands' lamps at its ends (F) |
| 14 | §6.5 (walk rects as `buildBridge`'s) | `PropResult.walkRects[].ground` (optional): `'stone'` on a marble viaduct's deck. The player's footsteps are stone there and on the sky tops (`sky_paving`, `sky_plaza`, `sky_inlay`), wood on any other walk surface | Marble underfoot (F, F2; the typedef at integration). The rects themselves equal `buildBridge`'s: 0 mismatches in F's 49 cases |
| 15 | §4.3 `opts.piers`: how far the piers hang | It also picks the viaduct's form: ≥ 2.5 the arcade on piers ending in pendants, 1.5–2.5 a beam with short gold-tipped drops, < 1.5 the slab alone — Aurelis's three footbridges (piers 1) over the rills and the spillway | Footbridges on low piers pushed beams into the canals (F) |
| 16 | §6.6 a fall with a `drop`: no foot mist, no spray anchor, no roar at the foot | No foot mist and no spray (`splash` false); its `falls` entry and its roar are at its lip (`roar: true`, in `fallAnchors`). One curtain mesh and one mist emitter a fall (1–3 at the build; the look pass, row 47), one program (`luminati:sky-fall`) for all | The water is heard where it leaves the island; its foot is in the air over the clouds (F2, F) |
| 17 | §4.2 `floatingIsle`: floating, bobbing | `bob` 0 builds it static, merged into the level's batches; `bob` > 0 one dynamic group of 3 meshes (rock, grass, accent), 4 with its fall, which bobs with it (the fall's mist stays at the rest position) | A still islet costs no draw call of its own (B) |
| 18 | §6.5, §7 7: ≲ 40 dynamic meshes | Not counted as a whole. By the builders' numbers a turning halo, crystal or circle has 1–3 moving meshes (G) and a bobbing islet 3–4 (B: Aurelis's six, 22), so Aurelis's ≈ 36 animated props (13 halos, 9 crystals, 8 rune circles, 6 bobbing islets) held well over 40. Since the look pass a magic prop with `spin` 0 stands still and merges too (row 49): Aurelis's animated props are 16 (4 halos, 7 crystals and 4 circles turning, 1 islet bobbing), ≈ 39 moving meshes by the builders' per-prop numbers | Not measured in the one pass; the draw calls of §7, which include them, stayed at 96–302 (≤ 296 after the look pass) |
| 19 | §4.2 the cathedral (portal and rose to +Z); §2 the nave ≈ 12–14 u to the eaves | A cross turned broadside: the nave runs along local X through the crossing, its flanks (aisles, buttresses, clerestory) facing the camera; the front is the transept's entrance arm toward +Z (the portal, the rose window, the twin towers, their apex at min(0.79 × `height`, `height` − 2.4)); the choir and apse toward −Z. The nave's eaves stand at 0.22 × `height`, at least 9 and at most 0.36 × it (9 at the default 26, 12.3 on Aurelis's 56; at the build 0.36 × it: 9.4 and 10.8 — the look pass, row 50). The portal's steps and porch (walk rects up to the doors) reach ≈ 0.94 u beyond `depth / 2`, outside `objectBounds` | The camera looks north: a nave along Z would show its end only; broadside, the gothic flank is seen square-on (D) |
| 20 | §6.2 each owner's module exports its functions | More exports beside them: `cathedralPlan` and `cathedralFootprint` (Cathedral.js) and `spireFootprint` (Spires.js), pure and Node-safe; Gothic.js's gothic helpers; Decor.js's helpers for Civic.js (`groundAO`, `quadN`, `triN`, `sphere`, `goldFinial`, `baluster`, `balustradeGeom`, `terraceRail`, `robedFigure`); Islands.js's island core (`islandUndersideSteps`, `buildIslandUnderside`, `bufferGeometry`, `IslandBuffer`: the islets' rock is built on it); CloudSea.js's (`cloudSettings`, `createSkyUniforms`, `createCloudSea`, the cloud materials …); beyond the kit `Climate.lowerCloudsOf`, `MAX_SKY_ISLANDS` / `MAX_SKY_PEAKS`, `waterfallTop` and `SKY_EDGE_AO` (ObjectBuilder.js), `MAX_VISTAS` | The level tools may mirror the footprints; the builders share their pieces (D, E, B, C, F1) |
| 21 | §5 the level checks' sky colliders (levelgen) | `skycityColliders` / `skycityVolumes` approximate the builders: the cathedral's cross as five boxes and its ground turrets as circles at their largest radius (no porch or step walk rects, no portal lamps); its view volumes the body to the nave's ridge, the towers to their belfries and the lantern to its top (the look pass: at the build the body to 0.6 × its height over the whole footprint), every spire kind a circle (the builder: boxes for the belltower and the obelisk), a pavilion's columns on a ring, footprint boxes; the kind is compared, never looked up in an object literal (`constructor`, integration). The checks know the vistas only as the level's pitch | `cathedralFootprint` and `spireFootprint` are Node-safe, but their JSDoc imports pull browser types into the tools' program (D); the walk model and the view rays need the footprints roughly (H) |
| 22 | §4.2 `pavilion` / `arcade` / `villa` `height` (not defined); "one may walk inside a rotunda or gazebo" | `height` is the eaves' (the cornice or entablature): domes, roofs, spires and finials rise above it — a default rotunda (r 3, h 6) is ≈ 9.5 u to its finial —, and a gate grows taller when its pointed arch needs it; the catalog's help says so (integration). A rotunda's and a gazebo's floors (y + 0.28) and a colonnade's stylobate (y + 0.3) are walk rects at absolute heights: place them on level ground | E's builders; level authors place by the eaves (E) |
| 23 | §4.2 `skyBanner` | Static: modelled folds, no sway | A wind material is unmerged: a draw call per banner (E) |
| 24 | §6.6 the editor: the kit at start, the sky in `SceneryPreview` | Also: a double-click inside a vista selects it (`SelectTool.areaAt`, like a region); `TerrainPreview` rebuilds the terrain when a sky is added or its `edgeAO` changes (its snapshot's `edgeKey`); `SceneryPreview` rebuilds the undersides and the surroundings after every edit pause on a sky level (`touches`) and animates them (`update(dt, view)`); `Viewport3D` makes the gold-mote dust; the 2D map draws a vista like a region with its blend band and the sky props' footprints and rings; the inspector counts a cathedral's portal lamps; the editor shows no vistas (it has no rig) | The preview shows a sky level as the game builds it (F1, F2, integration) |
| 25 | §6.6 Climate | `showClimateSky(lighting, climate, season, sky)` — a fourth parameter: the sky palette wins over climate and season; `lowerCloudsOf(env)` (a sky level's `lowerClouds` clamped 0–1.5, else 0.8; any other level 0.25), set at every level applied and every frame in the editor; `climateDust` a copy of `SKY_DUST`; the `ClimateDust` typedef. Climate.js imports `sky/SkyLook.js` statically | The palette is chosen synchronously wherever a level is applied, and the next level of a campaign gets its own back (F2) |
| 26 | §6.7 a pale horizon | The day horizons, also the fog colour, a clear blue: morning `#94c0f2` (bottom `#7aa6e4`), noon `#8ebcf0` (`#76a4e4`), afternoon `#9ec4ee` (`#80a8e0`); C's first were paler (`#c0dcf8`, `#bad8f6`). *Superseded by the look pass* (row 45): a pale, part-grey band again, kept narrow under an azure top | A pale haze washed the white-gold cathedral out (integration) — under ACES; under the Neutral curve the clear blue band clipped |
| 27 | §3 distant scenery 60–200 u away, peaks 150–320 u north | The cloud sea and the scenery fade into the fog from 300 to 390 u of view depth (`camera.far` 400; no ray march past 392); Aurelis's distant islands stand 62–230 u from the map, its peaks at z −150…−268 | Peaks 260–460 u from the camera showed only faintly (C; moved at integration) |
| 28 | §6.8 the rig gains `distanceScale` and `yawOffset` | Also the getters `viewYaw` and `viewDistance` (where the camera is placed; while framed, the framing's own). The move basis, `toWorldDirection` and `uCameraYaw` follow the view yaw; `focusDistance` measures from the placed camera; the first `setFraming` / `orbit` folds the extras into `yaw` / `distance`, `resetFraming` eases back to the saved view with them, `endFraming` hands them back. With the defaults the rig is bit-identical to the old one (I: 40 seeded sequences × 1500 frames) | Screen-up stays up and billboards face the real camera under a yaw offset; a story shot starts from the view as it is and ends without a jump (I) |
| 29 | §6.8 `apply` eases toward the blended framing in ≈ 1–1.5 s | Each vista's weight eases through two first-order stages of 0.55 s (≈ 63 % at 1.2 s, ≥ 95 % at 3 s, frame-rate independent). A teleport between two consecutive frames farther than `rig.autoSnapDistance` snaps the weights and the pitch; gaps (photo mode, a scene, a framing) and the first apply on a level ease — a level or an arrival that starts inside a vista glides into it over ≈ 2 s. `snap()` (the look pass) puts the weights at their targets on the next apply as a teleport does but leaves the pitch to ease: the glide out of a title camera's look (row 46) | A smooth start and stop; no pop after a cutscene: the glide runs with the title → play glide or behind the fader (I). Under the look pass's glide the vista's own ease-in bumped the pitch 8 → 11.7 → 8° and pulsed the blur (LOOK) |
| 30 | §6.8 what `apply` writes | Also the tilt-shift's `dof.tiltCenter`: its sharp band follows the player down the screen when the look-at point is lifted. It writes only while a vista has weight, and the exact base values back once when the last lets go (and on `dispose`, patching a running framing's saved lift and fov) | With a lifted look-at point the player left the sharp band (I) |
| 31 | §4.7 the weights | Also 0 on a story level while the vista's `when` / `unless` says it is absent; at most `MAX_VISTAS` (128) read, the rest skipped with a warning; `info()` for scripts (`__game.game.vistas.info()`). Two vistas whose facing edges are `b` apart, each blending over `b`, cross-fade exactly (their weights sum to 1 across the gap): Aurelis's Arrival Terrace (z 98–116, blend 6) into the Grand Viaduct (z 66.5–92, blend 6), and the Viaduct into the Court of Radiance (z 41.5–60.5, blend 6). Since the look pass the Arrival's box is z 97–113, blend 8 (5 u from the Viaduct's: the weights sum to 1 or more across the gap, normalised), and the two spans either side of it cross-fade exactly (8 u apart, all three blending over 8) | Every object carries the story conditions; level data is untrusted; between bands that do not meet the level's framing came back for a moment, the pitch going 22 → 26 → 12 (I; the arrival vista at integration) and, between the Court and the Viaduct, the weights sagging to ≈ 0.53 (the docs pass; the court vista moved after it) |
| 32 | §6.8 Game calls `apply` | Also: the far-villager throttle uses `rig.viewDistance`; `__game.state().camera` gains `view` (the placed distance) and `yawOffset` (degrees); the story's effects pan and place by `rig.viewYaw` (`src/game/story/Effects.js`) | A vista's longer view keeps far villagers at full rate; scripts read the framing; an effect's side follows the camera's real yaw (I, integration) |
| 33 | §8 the cathedral (the catalog's 22 × 18 × 26, 8 spires, slate) | 22 × 18 × 30, 12 spires, roof `'marble'`, at (64, 24) on the level-16 terrace (y 8): the apex at y 38; the Lumen (a gold beam, r 1.1, 96 tall) from it; the Dawn Halo (a ring, r 9.5) at the terrace + 0.84 × height (y 33.2), above the front towers' tips (y 31.7); the Lumen crown (a gyre, r 2.8) at the terrace + height − 3.2 (y 34.8); beside the two front spires (17 tall) two belltowers (21) in the side courts. *Superseded by the look pass* (row 53): 22 × 18 × 56 with 32 spires, the apex at y 64; the Lumen a white column, r 2; the Dawn Halo r 15 at the terrace + 0.41 × height (y 31), tilt 12; the Lumen crown at y 60.8; the front spires 28-tall needles, the belltowers 30 | The painting's white and gold; at 30 the central spire clearly dominates the towers (D's advice: height 28–32, 12–16 spires, marble; integration). The look pass: the painting's forest of needles needs a tall cathedral over a low body (row 50) |
| 34 | §8 a grand gate at the viaduct's south end | The Obelisks of Morning, two 8-u obelisks flanking the viaduct's foot at (60.4 / 67.6, 94.6); the gate (`arcade` kind `gate`, 7 × 7 × 2) is the Gate of the North on the eastern Crystal Islet's north rim, (106, 8.4) | The camera sits south of the player: a gate at the viaduct's foot stood between it and anyone on the viaduct (H) |
| 35 | §8 a great pendant crystal under the main island | The Keelstone: a pendant 13 tall hanging from its collar at y −1.5 under the Sanctum's south prow, (58.6, 61), just west of the Grand Viaduct's deck; the Keelsigil — a star (r 22, y −12) and a sigil (r 13, y −20), centred on (64, 44) — rings the rock cone. Since the look pass the Keelsigil is a star r 26 at y −2 and a sigil r 17 at y −8, just under the rim where the cone is shallow (long gold arcs either side of the Grand Viaduct in its vista), and a white beam (`beam_keelstone`, r 1.2) rises out of the cloud sea (y −27) to the Keelstone's tip (y −14.5) | The cone's tip (≈ 1.4 u deeper per tile, soft cap 40) is near y −36, inside the cloud sea at −26, where a crystal is never seen; on the viaduct's axis its deck and piers hid it (H) |
| 36 | §8 the vistas (approximate framings) | Twelve: the Grand Viaduct (pitch 12, distance 38, lift 6, fov 38, dof 0.3, blend 6); the cathedral's front (14, 40, lift 11, fov 40, dof 0.45); the Court (20, 34, lift 4, fov 32); the Arrival Terrace (22, 34, lift 4, fov 32); five lookouts (56–58, 40, fov 30, yaw 0 or ±12–14); the observatory (16, 34, lift 6, fov 36); the two crystal islets (18, 32, lift 5, fov 34) — the design page has their rectangles. *Superseded by the look pass* (rows 52, 53): eighteen, the grand ones opened (the Grand Viaduct pitch 8, distance 40, lift 15, fov 58, dof 0.1), three lookouts turned back at the city, two steep ones, six landings and spans — the design page's table holds every one | Tuned from screenshots (H, integration) |
| 37 | §8 the environment (`fogScale` ≈ 0.55) | `fogScale` 0.45; `lowerClouds` 0.85; the title camera at distance 42 (since the look pass 58, with its own framing: row 46) | Polish from screenshots (integration); the rig kept the title camera within the level's zoom (≤ 42), so a longer title distance had no effect (H) — the look pass widens the zoom range while the title shows (KNOWN_ISSUES GAME-26) |
| 38 | §8 the Gardens and the Terraces of Dawn at levels 10–14; the pond's fall off the west edge; the Athenaeum's colonnaded court | Level 12, the flower terraces 13–14 and the villa podiums 13; the pond's fall off the Gardens' south rim; the Court of Charts (a plaza with a ring rune circle, a fountain, a pair of white banners) without a colonnade — the arcade is the Lantern Arcade on the quay's market square | §3: every bridge-linked surface at level 12; a south-facing fall is the one the camera sees face-on; the arcade stood in the observatory's foreground (H) |
| 39 | §8 viaducts with `arch` 0 | Nine viaducts with flat decks (the Grand Viaduct width 4 on piers of 16, eight of width 3 on piers of 9–10) and three arched footbridges (style `'viaduct'`, `arch` 0.25, piers 1) over the rills and the spillway | The footbridges cross canals on an island, not the void (H) |
| 40 | §1, §7: the bundle | The game chunk 365.13 kB (within 382.31); game.html's static JavaScript 1722.57 kB, 26.18 kB over `check-chunks`' 1696.39 (1694.32 before the sky city); the kit `SkyKitParts` 230.43 kB (gzip 86.07 kB), loaded only by a level that needs it. After the look pass: the game chunk 370.39 kB (within), the static JavaScript 1731.04 kB, 34.64 kB over — still failing —, `SkyKitParts` 251.17 kB (gzip 94.60 kB) | The brief set the chunk-size limit aside for the proof of concept (§1): accepted, the limit not raised (KNOWN_ISSUES SKY-02) |
| 41 | §5 the file map | `sky/stubs.js` deleted (row 1); four unowned files changed (§5); six new files' CRLF line endings normalised to LF | The cross-owner needs and the polish (integration) |
| 42 | §5 LevelMap is not touched | `LevelMap.js` paints the sky city: the cathedral, spires, pavilions, arcades and villas are in `LEVEL_MAP_TYPES` (white marble footprints edged in gold, a gold mark on the central spire, a pavilion's dome and a tower's tip); a viaduct's deck and a balustrade in marble; a stall under `sky_awning` in blue. The void stays the maps' dark `m-void` (KNOWN_ISSUES SKY-04) | The minimap and the world map showed the islands' tops and none of the buildings (F1, the docs pass) |
| 43 | §9 every sandbox page | The three sky pages have cards in the sandbox gallery (`sandbox/index.html`, its last group *The sky city — Aurelis*), checked by `sandbox/gallery.json`; the fall's material is named `luminati:sky-fall` like the kit's other materials | TOOL-26 gives every page a card; one naming scheme (the docs pass) |
| 44 | §2 gold that stays gold "through ACES"; §6.7 the palette only, no per-frame hook by default | A post look for every sky level (`SKY_POST`, §12.3): the Neutral tone curve on the renderer (Climate `showSkyToneMapping`; the editor's preview too) and, on the diorama look, the grade's exposure 1.0, vignette 0.1, grain 0, chromatic aberration 0, neutral highlights and lavender shadows (`showSkyGrade`; `?look=cinematic` keeps its film grade); the weather's grade base (Weather `levelGrade`: temperature 0 and saturation 1.28 by day in an opened view, the page's 0.04 / 1.3 on the plain diorama camera) and a day exposure by the camera's view (`levelExposure`: × 0.82 on the plain camera under a sun above 27–46°, × 1 in an opened view, eased with the vistas' weight, which Game hands Weather every frame: `vistaWeight`); the keyframes' `exp` retuned for the curve (≈ 1.45–1.5 × the ACES values, ≈ 1.3 × at sunrise, sunset and dusk); the page's own given back exactly on any other level | ACES's shoulder capped sunlit marble at a cream ≈ 229 — the value of the pale sky behind the cathedral — and the village grade halved the corners and dyed the whites; the painting is high-key and neutral. The plain camera sees only sunlit floors, which the opened views' exposure washed out (mean L 218, 19 % of the frame ≥ 245 at a plain spot); an opened view at × 1.04 was brighter and greyer than the painting (L 198 against 184.5, saturation 0.18 against 0.24) and clipped the Court's floors at midday (look pass: LOOK, the lead) |
| 45 | §6.7 a pale horizon (row 26) | The day horizons a pale, part-grey band (`#acb9c7`, `#aab9c6`, `#afbdc8`) under an azure top (`#3270ae`, `#2e6dac`, `#3472b0`), kept narrow by the dome's own look on a sky level (`SKY_DOME`: Sky.js's `horizonExponent` 0.28 — 0.5 elsewhere — and `cloudBand` 0.7, whiter, fuller day clouds 8–30° up; Climate `showSkyDome`); golden hour a pale gold sun (`#ffd48a`, 4.8) at exposure 1.58 with a less violet fill (`#9098d0`) | Under the Neutral curve row 26's blue horizons clipped to an electric band; under the 0.5 exponent a pale horizon and a deep sky 10° above it could not both be had (an exponent of 0.3 reached the painting's profile, ≈ (206, 224, 244) at the horizon to (94, 157, 228) at 20°); an orange golden-hour sun and a violet fill cast the cathedral a pink lilac, as the curve keeps a saturated sun's hue (look pass: LOOK) |
| 46 | §8 the title camera (rows 36, 37) | `environment.titleCamera` gains `pitch`, `fov`, `lift`, `yaw` (the drift's centre) and `dof` (types.d.ts `TitleCamera`; absent by default): with any (a `distance` outside the zoom range is then honoured; alone it stays clamped, so no other level's title changes), the title shows its own look and play glides out of it over 2.6 s into the spawn's view, its vistas at their full weight from the first frame (`CameraVistas.snap`), every value moving one way (§12.3). Aurelis's: over the Arrival Terrace (64, 96), distance 58, pitch 8, fov 52, lift 14, yaw −10, dof 0.15 | The first frame is the panorama — the viaduct, the whole cathedral in its halo, the Lumen — instead of the Court's blurred floor; a title distance beyond the zoom range had no effect (KNOWN_ISSUES GAME-26) (look pass: LOOK) |
| 47 | §3 distant scenery only below the city; §4.4 the clouds; a fall's mist (row 16) | (a) A high-key sea: shade bands 0.8 / 0.95 / 1.14, the lit whites × (1.3, 1.28, 1.25) by day, the sunlit tops capped at a linear luminance of 1.0 and the rim at 1.03, the light floor 0.32, the occlusion floor 0.42, the islands' shadow on it `uMaskK` 0.78 → 0.4, 0.7 of the haze on the lit bands (`skBandHaze`), at night the sky's blue in the shade. (b) Cumulus towers at the islands' height (crowns `baseY` + 10…40, 40–210 u beyond the map's edge, ≤ 17 at cover 0.6) and great heaps high over the islands (crowns `baseY` + 60…120, 80–200 u beyond it in six slots on the flanks of the view north, `HEAP_SLOTS`, ≤ 6), in the banks' one mesh, a heap's shade lifted to a lavender-white; neither in the wedge behind a cathedral nor behind it in the level's opened views (its vistas pitched ≤ 25° and the title camera) — derived from the level, no field of their own; Aurelis has 3 towers and 4 heaps. (c) Up to 14 wisps round the rims at the islands' height. (d) Distant islands of 24 sides — with spires a white marble terrace inside a thin dark cypress rim under a gold-coped lip, shafted spires with gold collars and needles —, a jagged cone of warm rock shards with spikes (a shard grain and a warm rim light in the shader), lit warm with a lavender shade; peaks of 24 × 10 facets. (e) The falls whole for 70 % of their drop (`DISSOLVE_AT`), a whiter body × 1.1 by day (`BRIGHT`), a flare that keeps a broad fall a curtain, one mist emitter each (0.76–0.96 of the drop, as wide as the curtain there) | The painting's world is stacked — towering cumulus behind the spires, islands at every height — and its clouds are its brightest thing; the opened views' upper third was 92–99 % empty sky, the sea a mid grey (median 130–170 against ≈ 227). The default play frame never shows the clouds' crowns; the opened views do (look pass: ENV) |
| 48 | §2 magic by day ≈ 0.6 × night, the halos white-gold; §4.6 nineteen textures; §6.3 (rows 6, 7, 9, 10, 12) | The magic is light by day: the halos (1, 0.86, 0.58) × { day 2.2, night 1.4 }; the rune 1.6, the crystals 1.4 and a gold of the magic's own (`magicGold`: `sky_gold_glow` at `0xffcc55`, `SKY_GLOW.magic` 1.2 / 1.45) over the threshold, while the architecture's `goldGlow` stays 0.7; the soft glows' day levels (`GLOW_DAY`: the halos' auras 1.28, a circle's 0.8, the crystals' cards 1.04); `sky_glass` pale panes lit from behind (glass 1.0 by day); the floating crystals in `facet` (`sky_crystal_facet`, 16 × 32: the 21st texture), mapped once per facet, the obelisk slimmer (r 0.095 × its height); the white beam a white-blue column; a circle on the floor by its real height (row 12), its gold yellower | The painting's magic is light — white-hot lines in a warm glow — and its glass glows; Aurelis's halos peaked at L 229 in gold, its windows were the façade's darkest thing (L p50 97), its crystals read as tiles. The architecture's gold stays under the knee, so it reads as metal (look pass: MAGIC) |
| 49 | §6.5 animated parts their own builder (rows 11, 18) | `spin` 0 builds every magic prop still — a gyre's rings and a crown's lancets in static groups, a crystal that neither turns nor bobs (no `update`) —, merged into the level's batches like a still ring or circle; every aura (a turning prop's too: an aura never moves) and every still glow card merges, one batch on Aurelis (`luminati:sky-glow`, ≈ 2,640 triangles). A moving prop's own calls: a ring 1, a gyre 3, a crown 2, an obelisk or a cluster 3 (its card bobs with it), a pendant 2, a circle 2; a beam 2 | The opened views see the whole city: the magic's calls at the widest vistas went 50–54 → 25–26, which with one mist per fall paid for opening them (look pass: MAGIC) |
| 50 | §2 tall and slender; §4.2 the ranges; §8 the cathedral (rows 19, 21, 33) | The cathedral's massing no longer follows its height: eaves 0.22 × `height` (≥ 9, ≤ 0.36 ×), aisles 0.58 × the eaves, the lantern ≈ 0.5 × `height` (two stages of lancets when tall), up to 32 secondary spires in 16 pairs (short in front, tall behind, tips 0.45–0.92 × `height`, needles ≈ 15–25 : 1, the four tallest pairs broad shafts over the ridge, each turret thinned to clear its neighbours, the lantern and the towers), the towers' and the central needles' radii from their length, gold piping up the front's piers, the towers' angle buttresses and the turret shafts that show; catalog caps height 64, spires 32, the spire's height 60; the slender spire's balcony at 0.36 and its needle from 0.45 × its height on a 1.15 × radius plinth (its collider too); levelgen's cathedral volumes follow the plan. Round 2: every needle gilded at its tip (its top ≈ 12–13 %, 1.2–5 u) and ringed with 3–4 gold bands, gold crockets on the lantern's eight shafts, wider gold lines on lancets and courses, gold piping on the obelisks; the lantern's top capped at H − max(3, 0.27 H) and the nave's pitch at atan((H − 2.2 − He) / (Wn / 2)), so the apex is the top for every catalog plan (12–64). Round 3: one band per needle — the gilded tip's collar — in the glowing gold, the others gold metal | The painting's forest of needles over a low podium: the body was 51 % of the height with stubby needles (3.6–4.5 : 1); at 56 it is 30 % (30–31 % on screen), with 43 needle spires. With the glowing gold on every band the needles read as rows of orange dashes at night; one ring of light each is a point of light (look pass: ARCH, the lead) |
| 51 | §3 stepped inverted terrain; §2 the island rock; §4.6 `sky_rock`, `sky_marble`, the floors (row 4) | The undersides a faceted heightfield on the cells' corners over the same cone: a tilted plane per cell of a periodic Voronoi (`facets` 7 apart), pendants, up to 14 long and 30 short spikes per big island, stalactites; shaded flat per facet, its normals bent toward the horizontal (`bend` 0.8: the clouds' bounce, so a down-facing facet does not go dark) with a lift toward the bottom (`lift` 0.3) and warm facets toward the morning sun, lavender ones away; the texture projected along each facet's bearing (world v = y / 4); a rim cell a fan on the TileMap's four sub-columns per unit (watertight). One mesh per material as before, ≈ 37 k triangles on Aurelis (92,786); new optional `IslandSpec` fields `facets`, `facetTilt`, `bend`, `lift`. `sky_rock` upright shards (32 × 64), `sky_marble` polished panels (64²), the floors' highlights rolled off (§2) | The painting's undersides are big warm shard planes ending in long spikes and its walls seamless polished marble; Aurelis's rock read as grey stepped brick under a brick band at every rim, its walls as masonry (look pass: SURFACES) |
| 52 | §4.7 `yaw`; §6.8 the move basis follows the view yaw (row 28) | A vista whose box or blend band holds a bridge or a bridge's mouth turns 6° at most; the turned, asymmetric views are the lookouts' (Cloister −26, Pendant +29, Captain Ewan's −30), whose boxes hold no mouth. A prop up to ≈ 10 u south of a walker hides them from a vista's low camera: Aurelis keeps cypresses, banners and the rotunda out of that band, or its boxes short of them (the walker hidden on at most 8 % of a box) | A held key walks along the turned basis: at −14…−40 on a 3–4-u deck walkers drifted into the rails and stalled dead at the bridge mouths (5–6 u in 5–7 s instead of 16–22), and cypresses hid the player on up to 29 % of a span's vista. Eighteen held-key walks now keep 99.7–100.6 % of `5e559b2`'s distance (look pass: LEVEL, QA) |
| 53 | §8 the level (rows 33–38) | The cathedral 22 × 18 × 56 with 32 spires (the Lumen white, r 2, from the apex at y 64; the Dawn Halo r 15 at y 31, tilt 12); 29 slender needles (18–40 tall, r 0.6–0.8: twelve round the cathedral, one to three on every other island's north rim); eighteen vistas, the grand ones opened to pitch 8–10, fov 50–58, lift 9–15, dof 0.1–0.25 (the design page's table); six islets lifted above the city (tops 30–43, still) and ten distant islands raised (tops 14–90; one large on each flank, the others smaller and higher), the peaks to 32–80; eighteen falls (six), every island two or more, each from a source the camera sees; the Keelsigil r 26 / 17 at y −2 / −8 and the Keelstone's white beam; marble everywhere but the Gardens of Aster's beds (160 lawn tiles, 2,138 at the build), 40 cypresses, flowers in the Gardens only; the cloud sea's shade `#dfe4f2`; 553 objects (412) | Opening the camera alone made the 30-u cathedral look small under an empty sky: the camera, the light and the content had to change together (the critic). The green — 5–24 % of a frame, more than the gold — made a garden village of the white-and-gold city (the painting's 0.1 %). Eleven raised islands of one size read as a stack of the same cone and took the heaps' slots (look pass: LEVEL, the lead) |
| 54 | §6.3 library materials with one fixed `extra` (plain Lambert); §2 gold that stays gold "through ACES" | The gold, the marble and the floors wear the sky sheen (`Sheen.js`, §13.3): an `onBeforeCompile` patch on nine library materials (`skyMaterials` patches `gold`, `goldGlow`, `magicGold`, `marble`, `marbleLip`, `smooth`, `paving`, `plaza`, `inlay` as it makes them) and on the TileMap's sky floors and marble (`addSkySheen`), with program keys of their own (`…\|luminati:sky-sheen`, `…:metal`): four programs on Aurelis. Still one material per name, so the batches are as before | The painting's gold is polished metal and its marble polished stone, and Lambert has no view-dependent light (KNOWN_ISSUES SKY-23). A MeshStandardMaterial lit by a PMREM environment failed `--strict` (a D3D shader warning, X4122) and built in 770 ms; `scene.environment` reaches every level's Lambert programs; a cube-camera bake cost 907 draw calls and went stale with the hour (MATERIAL; the survey) |
| 55 | §7 4 (every effect a material of the world, warmed at load); §6.6 | On a sky level PostFX runs a scene stage between the scene pass and the DOF — the floor reflections (`FloorReflections.js`, `game.reflections`): two full-screen passes and a mask draw of the water, 3 programs, compiled at load —, which reads the floors' reflectivity from the HDR scene target's alpha, written only during its scene pass (`SHEEN_MASK`, §13.3) | The painting's terraces mirror the city; screen-space rays cost no scene draw call and no capture (a planar reflection draws the city a second time), and a miss falls back to the sheen's own environment, so it looks as the sheen alone (REFLECT) |
| 56 | §2, §6.7 the palette only (rows 44, 45) | A bounce-dominant daylight with soft shadows and a lavender distance: `SKY_LIGHT` (the day shadows' radius, the fog's haze tint), a fourth export of `SkyLook.js`, shown by `Climate.showSkyLight` through the additive `LightingSystem.setHaze` / `haze`; the keyframes and the grade's tints retuned (§6.7) | The painting's shade is a luminous mauve-rose and its distance a lavender white: the light alone took the marble's tone bands 8.0 → 3.3 against it (LIGHT). Its first round left the frame milky; the tone pass took the frame's luma distance to the painting below the look pass's in every play view (TONE). A sun path of its own and a halation were measured and not adopted |
| 57 | §4.1 `treeKinds: []`; §4.2 a cypress is a `tree` of kind `cypress`; §4.5 the built-in grass for the lawns; §6.2 no `registerTops` (row 2) | The sky city owns a tree kind, `skycypress` (`buildSkyTree` in the parts table, `sky/Plants.js`), and two lawn tops, `sky_lawn` / `sky_lawn_flowers`, which the kit's chunk registers as organic and grass tops (`registerTops`) with their map colours and classes and the sky ground's olive sprites; GroundDetail grows the meadow on them in those sprites; the islets' lawn is `sky_meadow` | The painting's plants are olive-khaki (green 0.1 % of its frame), and the shared kinds' and grasses' colours are every level's (KNOWN_ISSUES SKY-20). Aurelis no longer fetches the set-piece kit, whose arid `cypress` was its one use there (PLANTS, LEVEL) |
| 58 | §4.6 the textures (rows 5, 48, 51) | 26: the five plant textures added; `sky_paving` 256² (16 × 16 u: 64 slabs of 2 × 2 u in five tones), `sky_plaza` and `sky_inlay` 128² (8 × 8 u); the gold an amber metal, the walls' marble near neutral (brightest `#ebeae0`) with warm floor ramps of their own, the glass's blue held back, the rock a rose-grey taupe | The painting's floors are polished slabs of differing tones with crisp joints, its gold amber, its walls neutral and its terraces peach-cream; the textures were measured on screen under the new light (TEX, FLOORTEX, PLANTS) |
| 59 | §6.5 additive effects (row 11) | The magic's glows keep the destination's alpha: `screenBlendSwitch` (`Magic.js`) sets `CustomBlending` on every target — the colour added on a target and screened on the bare canvas, the alpha Zero / One —; no program | Additive blending wrote the alpha to 1 under every glow card, which erased the floors' reflectivity under the rune circles, the auras and the beam (REFLECT; the lead) |
| 60 | §8 Aurelis's `sky` and trees (rows 37, 53) | `clouds.shade` `#e8dde6` (`#dfe4f2`), `haze` 0.6 (0.45; 0.75 in the pass's first round); the 41 trees `skycypress`; the lawns `sky_lawn` / `sky_lawn_flowers`; `water.reflect` kept at 0.3 | The painting's lavender-mauve cloud hollows; the haze takes the far islands toward the day's lavender air, and 0.75 over the thinner fog veiled golden hour and dawn and lifted the opened views' distance toward a milky white (ENV, LEVEL, TONE) |
| 61 | §1, §7 the bundle (row 40) | The kit is `SkyKitParts` (241.30 kB) and a chunk it shares with the floor reflections, `Sheen` (`Sheen.js` + `CloudSea.js`, 35.02 kB); the reflections a chunk of their own (17.23 kB); game.html's static JavaScript 1734.39 kB, 38.00 kB over (+3.35 kB) | Still the proof of concept's waiver (KNOWN_ISSUES SKY-02): the stage hook, the haze and the plants' names and routes are the synchronous part (§7) |
| 62 | §6.7 the palette only (rows 44, 56); row 55's stage and §13.1's one reflection per floor texel; the bundle (row 61) | The materials-and-light pass's third round (§13.2): (a) the far floor — a floor texel under 3 px on screen, 83–96 % of the floor in the standard views — reflects per pixel, read smoothly, and only a larger texel keeps the snap (`farTexel`); (b) the pools read 1 + 32 in the scene alpha, 1 … 9 nothing reflects (`POOL_FLAG`), the pool's reflectivity computed in the composite; (c) the gold falls back to its painted gold where a texel is under a pixel and the marble takes a sheen on its sunlit faces (`uShG`); (d) an engine grade term, `GradeShader`'s `uHighlightsWarm` (PostFX `settings.grade.highlightsWarm`, 0 by default: the grade bit for bit), 1 on a sky level; (e) Weather's `levelFill` and `levelRain` (`SKY_POST.viewFill`, `rain`) and the opened views' exposure trimmed under a high sun; (f) the bundle: game.html's static JavaScript 1735.18 kB, 38.79 kB over (+0.79), `Sheen` 37.35 kB, `FloorReflections` 23.13 kB | (a) A ray per texel left texels without one where a texel is smaller than a ½-res pixel: the mirrored edges combed row by row and stepped a texel at a time as the camera moved (the comb ratio 1.03–2.02 → 0.88–1.37; §13.3, the march); (b) every additive glow lifts the alpha over 1 (srcA² + dstA), so `1 + k` read the statues' orbs as pools (SKY-24); (c) the dark metal aliased on sub-pixel trims at the governor's scale (+34–37 % flicker), the lit marble lay under the painting's whites; (d) the cool lift greyed the glowing gold; (e) the painting's deeper mid-tones in the opened views, and rain over the thin day fog was a thin grey (REFLECT, MATERIAL, TONE) |
| 63 | §2 "thin, precise gold lines (bands, ridges, finials, inlay seams)" | About twice the gold, bold where the painting has it (§14): GoldTrim's rim-normalled helpers at width classes picked per call site — the lancet outlines of the cathedral, its towers and the bell tower, its portal's archivolt and its gable rakes 0.2 u (a median of 4 / 3 / 5 px at the front, the Court and the Court at eye level), courses 0.12, parapets and lintels 0.13, bands × 1.5–2; gold handrails over white balusters; every civic window and door framed in gold; the tower houses' and the domed villa's roofs always gold; the needles' pale gold ribs | The brief required more gold — the painting has more gold surface and edges —, and the outlines were chosen bold (§14). At `523da2d` the gold was 4.3–7.9 % of the architecture by the one mask at the front, the Court, eye level, the Grand Viaduct and the play camera (8.2–8.7 % at the establishing views) against the painting's 15.3 %, its lines' median 2 px at the front and the Court, 29–48 % of them one pixel wide but at the play camera and in the Gardens (GT, B1, B2, B2F, R) |
| 64 | §2 and §13.3: every glint held at a luminance of 0.7, "never a bloom over a dome" | The gold's sun light is two GGX lobes, and the sun's coat on a rounded moulding's rim (2.5–5 rad/u) goes into HDR, kneed to 2.2 linear: a polished rim's hottest pixels may bloom. A dome's or a smooth roof's facets never count as rims, and the coat on the painted rows, the key light, the lamps' sheen and the painted glints keep the 0.7 hold | The painting's polished rims flash. Alone the glints measured +0.18 / +0.58 / +0.18 % one-frame flicker (the front, viaduct and play walks at scale 1) and took the Court at eye level's sparkle 0.0004 → 0.0100 (C). This amends §13.3's rule that every glint is held at 0.7 and never blooms (§14.3) |
| 65 | §13.3: only the floors (≤ 1) and the pools' mask write the scene alpha | The gold writes its mark, `GOLD_MARK` (5), during the stage's scene pass — the metal's programs and the stone's gold texels off the floors' up-facing faces, opaque materials only —, and the warm bounce keys on it. 1 … 9 still reads as nothing reflects, so the stage's tests are unchanged; a pixel the MSAA resolve blends of gold and floor reads over 1 | Part 2's colour key (pre-grade hue 34–41°) found 7–30 % of the polished gold, which reads 31–32°, and tinted the gold it missed; the mark finds 90.5–99.5 % (D2). This amends §13.3's mask, which only the floors and the pools wrote (§14.3) |
| 66 | §13.3 the stage: three programs (the march, the composite, the pools' mask) and a NEAREST ½-res march target | Two more terms in the composite — the carved marble's crease and the gold's warm bounce (`GoldBounce.js`: a ½-res key and a blur, two programs) —, so five programs (Aurelis 68, `?look=cinematic` 72); `setCity`, the measurement hook `strip`, debug views 5 and 6; the march target linear-filtered (SKY-36) | The painting's crisp crevices and its cream glow on the marble beside the gold — tried on the condition that it pass its gates, and kept: they passed (§14.5) (D, D2) |
| 67 | §1, §7 the bundle (rows 40, 61, 62) | game.html's static JavaScript 1736.65 kB, 40.26 kB over, and the game chunk 372.12 kB after the gilding pass (1735.82 / 371.59 kB after the resolution governor's fix: +0.83 / +0.53 kB, all in its second part); the lazy chunks `SkyKitParts` 249.13 kB (+7.78), `Sheen` 42.32 kB (+4.97), `FloorReflections` 33.97 kB (+10.84; GoldBounce.js in it) — the QA's builds | Still the proof of concept's waiver (KNOWN_ISSUES SKY-02) |
| 68 | §2, §6.7 the palette only (rows 56, 62) | The gilding's re-tone (TONE): `SKY_POST.grade.highlightsTint` × 1.3 (`[0.0234, 0.0312, 0.0429]`), `viewExposure.open` 0.965, `viewFill.plain` 1.12, and two new fields, `viewLift` `{ plain: 0.8, open: 1 }` and `shadeView` `[0.2, 0.7]`, read by two new Weather bases — `levelLift`, written into a second engine grade extra (PostFX `settings.grade.highlightsLift`, default 1: × the highlights tint at its upload only when it is not 1), and `levelShade` (the opened view's exposure and fill trims taken back as the camera faces the sun) —; GradeShader's warm-spare term behind a branch on its uniform (bit for bit at 0); the clouds' lit tops capped at 0.9 by day (0.95) and the rock ramps × 1.09 | The gold rails, rims and bounce had taken the marble's whites, which the lift × 1.3 and `MARBLE_LIT` 0.35 gave back; at the plain camera the stronger lift whitened the sunlit floors and added 2.4 % to its walk's one-frame flicker (`viewLift` 0.8); the all-shade west side read darker than the painting (its luma EMD 29.63 → 26.96 with `shadeView`, the QA's reading); with the stronger lift 44 % of the clouds sat at L ≥ 240 against the painting's 30 % (TONE) |

## 12. The look pass

*2026-10-29.* Set beside the painting (§1), Aurelis lacked its gorgeous, stunning look and feel;
six analysts — the camera, the scale, the light, the materials, the environment, the magic — and a
critic named the causes, and the brief was the quick wins among them. The pass made them, with the
few medium items the critic found coupled to them (the cathedral's massing, cumulus at the islands'
height, the distant islands), in three rounds, by file ownership as in §5: six builders (round 1);
their fixes after a QA (round 2: the
walks over the bridges, the hidden player, the plain camera's exposure, the glide out of the title,
golden hour, the draw-call budget); the lead's polish after a second QA (round 3). Its
deviations from this contract are §11 44–53; where it changed §1–§11, the place says so.

### 12.1 Why

The critic's six themes:

- **The camera never took the painting's view.** The painting is seen from eye level — its horizon
  at 42 % of the picture's height, its spires against open sky, everything sharp. The play camera
  looks down 32° through a 28° lens (§3); the vistas opened only to 12–22° through 32–40° lenses
  under a strong tilt-shift blur, cutting the cathedral's top, the halo and the beam out of the
  frame; the title looked down at the Court's floor.
- **The light had a ceiling.** The villages' diorama look ran unchanged: ACES at exposure ≈ 1.06
  squeezed sunlit marble to a cream 200–229, the value of the pale sky behind the cathedral; the
  cloud sea was a mid blue-grey (median 130–170, the painting's 227–233); a vignette halved every
  corner; the cream / teal grade at saturation 1.3 turned the lawns lime.
- **The architecture was squat**: a block with a crown (the body 57–67 % of the silhouette on
  screen, the spires 2.4–6.8 : 1) where the painting raises 35–40 pencil needles over a low podium.
- **The world was on one floor**: every islet, distant island, peak and cloud below the city (§3's
  rule, made for the high camera), six thin falls; an opened view's upper third was 92–99 % sky.
- **The magic did not shine by day** (the Dawn Halo's brightest pixels L 229 and gold, the
  painting's white), its showpieces stood out of frame, the crystals read as tiles, the glass was
  the darkest thing on the façade.
- **The surfaces read as a stone-brick garden village**: masonry joints on the walls, horizontal
  strata on stepped ledges, a brick band under every rim, and lawn on 30 % of the land (green 5–24 %
  of a frame, the gold 2–4 %; the painting's green 0.1 %).

What no tuning reaches, by the critic: normal play keeps the HD-2D diorama camera the brief asked
for, so the painting's view is where the game controls the camera (the vistas, the title); sprites
stay 32 px, textures 16 texels a unit; Lambert light, one shadow map, ≈ 300 draw calls. Its rules
for the fix: raise the display white with the tone curve and the exposure, never by pushing linear
colours over the bloom threshold (1.05); ship the camera, the light and the content together.

The decisions (their interfaces: §12.3), and what each was chosen over:

- **A sky level's post look as data**, `SKY_POST`, shown at every level applied — not ACES with a
  pushed exposure or grade (its shoulder never reaches white, and the grade's push after the curve
  clipped the opened views' white floors on 7–13 % of their pixels even under Neutral), not linear
  colours brightened past the bloom threshold (× 1.9 clouds washed a lookout out until the
  threshold went to 1.6, which would also have killed the magic's day glow), and not a level field
  (a format member for one level's look, where `skyOf(env)` already decides and nothing is written
  into a file; the cinematic look is not a level field either). Weather takes it as per-level bases
  (`levelGrade`, `levelExposure`) — offsets from the page's tuning, so its sliders still move the
  grade —, never as live settings, which `Weather.update` rewrites every frame (KNOWN_ISSUES
  GAME-10); every value comes back exactly on any other level, after a campaign's travel away from
  a sky level too.
- **The day exposure by the view's openness**, no level field — not an exposure field per vista
  (one more number per vista to tune; the openness needs none), nor one exposure for every view
  (× 0.92 on the plain camera alone left it at mean L 214 with 12.6 % ≥ 245, × 0.78 greyed the
  floors); `viewExposure.open` above 1 made the frame brighter and greyer than the painting (§11 44).
- **The dome's horizon and day clouds behind gated uniforms** — not more of the dome's own cloud
  cover instead of the band (0.6 turned it overcast).
- **No sun path of its own** for sky levels: 25–38° up and 20–30° left of the camera axis, under
  Neutral it washed out at exposure 1.48 (mean L 199.5, 24 % ≥ 235) and flattened the cathedral's
  modelling at 1.3; `SUN_PATH` is shared by every level.
- **A title camera with its own framing and a glide into play** — not an establishing story `shot`
  (Aurelis would become a story level and load the StoryRunner), nor a cut from the title into
  play. The glide snaps the vistas (`CameraVistas.snap()`): the first glide, blended over the spawn
  vista's own ease-in, turned back mid-way (the pitch 8 → 11.65 → 8°, the fov 52 → 48.2 → 52°, the
  blur 1.95 → 3.68 → 1.95: the frame softened mid-glide).

### 12.2 What each package changed

| Package | Files | What changed |
| --- | --- | --- |
| **LOOK** | `src/game/sky/SkyLook.js`, `Climate.js`, `Weather.js`, `WeatherLook.js`, the title camera's parts of `Game.js`, `CameraVistas.js` (`snap`), `src/engine/lighting/Sky.js` (gated), `src/engine/level/types.d.ts` (`TitleCamera`), `sandbox/sky_props.js`, `sandbox/sky_textures.js` | A post look for every sky level, given back exactly elsewhere: the Neutral tone curve, a light grade, the weather's grade base and a day exposure by the camera's view (§11 44); the keyframes retuned for the curve, golden hour warmer; the day sky an azure top over a narrow, pale horizon with fuller day clouds (§11 45); the title camera's own framing and the glide into play (§11 46); the magic undimmed under rain or snow on a sky level; the two sandboxes show the sky level's look |
| **ENV** | `src/engine/world/sky/CloudSea.js`, `SkyScenery.js`, `SkyFall.js` | A white, high-key cloud sea; cumulus towers at the islands' height and great heaps over them, placed from the level's vistas, title camera and cathedrals; high wisps; distant islands with marble terraces, shard cones and gold-collared spires; brighter falls dissolving later, one mist each (§11 47) |
| **MAGIC** | `src/engine/world/sky/Magic.js`, `materials.js`, `src/engine/pixel/textures/names.js`; in `textures/sky.js` the `lancet` and the new `crystalFacet` | The magic as light by day, white-hot halos and a magic gold of its own; backlit glass; crystals mapped once per facet; the white beam (§11 48); one glow material whose still glows merge, and still props that cost no draw call (§11 49) |
| **ARCH** | `src/engine/world/sky/Cathedral.js`, `Gothic.js`, `Spires.js`; the cathedral's and spire's ranges and help in `ObjectCatalog.js`; their cases in `tools/lib/levelgen.mjs` | A forest of needles over a low body, the caps 64 / 32 / 60, the gold on the needles, the apex exact on every plan, the slender spire a needle (§11 50) |
| **SURFACES** | `src/engine/world/sky/Islands.js` (and `FloatingIsles.js`'s header); in `textures/sky.js` the rock, the marble, the lips and the floors | Faceted shard undersides, upright rose-beige rock, polished marble panels, the floors' highlights rolled off (§11 51) |
| **LEVEL** | `tools/make-aurelis.mjs` → `public/levels/aurelis.json`, the design page | The vistas opened and the bridge rule (§11 52), the title camera, the tall cathedral and the needles, the stacked world, eighteen falls, the white Lumen and the Keelstone's beam, marble for the lawns (§11 53) |
| **Round 3** (the lead) | `SkyLook.js`, `Gothic.js`, `SkyScenery.js`, `make-aurelis.mjs`, `src/editor/viewport3d/Viewport3D.js` | `viewExposure.open` 1.04 → 1.0 and `gradeSaturation` 1.2 → 1.28 (the opened views were brighter and greyer than the painting, the Court's floors clipped at midday); one glowing band per needle; the raised islands fewer and varied (two removed, one large on each flank, the others smaller and higher); `HEAP_SLOTS` [−32, 24, −19, 13, −46, 36], the east slots nearer north (a heap far east showed the city its shaded side); the editor's rain / snow preview keeps the magic's day glow |

### 12.3 The interfaces it added

All additive; with them absent (every other level) the old paths run.

- **`SKY_POST`** (`src/game/sky/SkyLook.js`, still import-free): `toneMapping` 7 (three's
  `NeutralToneMapping`); `grade` { `exposure` 1.0, `vignette` 0.1, `grain` 0,
  `chromaticAberration` 0, `highlightsTint` [0.01, 0.005, 0], `shadowsTint` [0.03, 0, 0.07] };
  `gradeTemperature` 0, `gradeSaturation` 1.28 (an opened view's grade base by day); `viewExposure`
  { `plain` 0.82, `open` 1.0 }; `plainGrade` { `temperature` 0.04, `saturation` 1.3 } (the page's own,
  for the plain diorama camera); `plainSun` [27, 46] (the sun's elevations, in degrees, over which the
  plain camera's exposure and grade fade in). **`SKY_DOME`**: { `horizonExponent` 0.28, `cloudBand`
  0.7 }. (Since the materials-and-light pass the tints are `highlightsTint` [0.012, 0.016, 0.022]
  and `shadowsTint` [0.022, 0.015, 0.026], and `SKY_LIGHT` is a fourth export; since its third round
  `highlightsTint` [0.018, 0.024, 0.033] with `highlightsWarm` 1, `viewExposure` { 0.81, 0.97 } and
  two more fields, `viewFill` and `rain`: §6.7, §13.3.)
- **Climate** (`src/game/Climate.js`): `showSkyToneMapping(renderer, sky)` — Neutral on a sky level,
  the curve the renderer had before back on any other (a renderer that never showed a sky level is
  never touched); `showSkyGrade(settings, sky)` — `SKY_POST.grade` on the diorama look only, the
  page's values back exactly into the same arrays (the debug panel's sliders edit them in place);
  `showSkyDome(dome, sky)` — the dome's exponent and cloud band, its own (`Sky.HORIZON_EXPONENT`
  0.5, 0) on any other level. `applyClimate` calls the three on every level applied, before it
  builds; `showLevelSky` (the editor's preview, the props gallery) the curve and the dome.
- **Weather** (`src/game/Weather.js`): `vistaWeight` (0–1; Game sets it every frame from
  `_viewOpenness()`: the vistas' weight in play, 1 while a title camera with its own look shows, the
  glide's weight eased into the vistas' through the glide), `skyLevel`, `levelGrade` (the opened
  view's and the plain camera's temperature and saturation as offsets from the page's, or null) and
  `levelExposure` (`SKY_POST.viewExposure`, or null), both null under `?look=cinematic` and on every
  other level. Per frame `shut` = (1 − `vistaWeight`) × smoothstep(27°, 46°, the sun's elevation);
  `exposureMul` × [1 + ((`open` − 1) × `vistaWeight` + (`plain` − 1) × `shut`) × (1 − the night
  factor)]; the grade's temperature and saturation the opened view's eased toward the plain camera's
  by `shut`, the saturation's by day only. **`applyEmissiveDay(entries, oc, sky = false)`**
  (`WeatherLook.js`): on a sky level an emissive's day level is lerp(`baseDay`, max(`baseDay`, 0.4 ×
  night), `oc`) — the magic, brighter by day than at night, never dims under an overcast sky; the
  game and the editor's preview pass the flag.
- **Sky.js** (uniforms only, no program): `horizonExponent` (`uHorizonExp`; at
  `Sky.HORIZON_EXPONENT`, 0.5, the shader takes the literal's own path) and `cloudBand`
  (`uCloudBand`, 0: its branches skipped) — whiter, fuller day clouds ≈ 8–30° up, drawn down to
  ≈ 7°, white only under a sun above ≈ 27° (golden hour keeps gilded clouds), gone by night.
- **The title camera** (`environment.titleCamera`, the `TitleCamera` type; read and clamped by
  `Game._titleCamera`, no normaliser change): `pitch` 8–80°, `fov` 16–70°, `lift` −5…30 u, `yaw`
  −60…60° (the drift swings ±18° round it), `dof` 0–1.5 (× the blur). With any of them — and then a
  `distance` outside the zoom range is honoured: the rig's range widens to `distance` ± 3 while
  the title shows (KNOWN_ISSUES GAME-26); a distance alone stays clamped, so The Bells of Evermere's
  hub (44 over its 42) is unchanged —, the title shows its own look (`_showTitleLook`; its pitch
  held by `_updateCinematic`) and play begins with a glide out of it: for `TITLE_GLIDE` 2.6 s on a
  half cosine the title's view is blended over the play camera's own values (`_beginTitleGlide`,
  `_unblendTitleGlide` / `_blendTitleGlide` round `_updatePlayCamera`), the rig following a point
  eased from the title's focus to the player, Q / E and the zoom waiting; a story's camera or another
  level ends it (`_endTitleGlide`), a cut gives everything back at once (`_endTitleLook`). Without
  them the title is the play camera's, as before ([LEVEL_FORMAT.md
  §9.2](../specs/LEVEL_FORMAT.md#92-optional-fields)).
- **`CameraVistas.snap()`**: the next `apply` puts every weight at its target, as a teleport does,
  but leaves the rig's pitch to ease. `_beginTitleGlide` calls it, so the play camera's values are
  the spawn vista's final framing for the whole glide; the glide keeps the view continuous when the
  rig's `distanceScale` or `yawOffset` jump under it, blends the depth of field's sharp band and lets
  the zoom range hold the blended distance.
- **The catalog**: the cathedral's height 12–64 and spires 0–32, the spire's height 4–60, with help
  on the fields; `skycityColliders` / `skycityVolumes` follow (§11 21).
- **Gothic.js** (additive options): `needleSpire` `curve`, `gild` (a gilded tip, at most 70 % of the
  facets, with a collar band), `bandH`, `bandMat` (one band — the gilded tip's collar, else the
  highest — in it, the others gold metal); `turret` `curve`, `pipes`, `gild`, `bandH`, `bandMat`,
  `ringH`; `buttress` `pipe`; `finial` `orb`; `pinnacle` `orb`, `gablets`, `gild`. One default
  changed: `lancet`'s gold line, 0.035 → 0.05 u. `cathedralPlan` returns more (`rL`, `Hl`, `Tb`,
  `y3`, `apexT`, `tipLo`, `tipHi`).
- **Materials** (`materials.js`): `magicGold` and `facet` (§6.3); `SKY_GLOW.magic`. Magic.js's
  `glowMaterial(f)`: one `MeshBasicMaterial` per texture library running the glow's shaders through
  `onBeforeCompile` (`customProgramCacheKey` `'luminati:sky-glow'`), each glow's values in the vertex
  attributes `aGlow` (intensity, day level, seed, mode), `aShape` and `aTint`; it puts a merged batch
  at the god rays' render order (40) from its second frame.
- **Textures**: `sky_crystal_facet` in `SKY_TEXTURE_NAMES` (21); `sky_marble` 64², `sky_rock` 32 ×
  64 (world v = y / 4); the floors' `rollOff` (§4.6).
- **Islands.js**: `IslandSpec` gains `facets`, `facetTilt`, `bend`, `lift`; the default `rockUnits`
  [2, 4]. **SkyScenery.js**'s `stats` gain `heaps`, `heapTriangles`, `towers`, `towerTriangles`.

### 12.4 The invariants it kept

- **Every other level unchanged**: Emberfall's fingerprint (57 programs, 233 draw calls, 336,532
  triangles, 12 lights) as at `5e559b2`; Cinderwatch 63 programs; the world geometry of Emberfall,
  Cinderwatch, Sample Hamlet, Brightwater Crossing, Starfall Vale and Gildhaven hashing as at
  `5e559b2`; the sky dome at its defaults bit-identical to the old shader (0 of 331,776 floats
  differ, 5 views at 4 hours); the eight other generators' `--check` byte-identical; no campaign
  file touched. Every new path is gated on `skyOf(env)` or the new `titleCamera` fields, and every
  value a sky level's look changes is given back exactly on any other level (a restore test on
  Aurelis: the tone curve, exposure, vignette, grain, chromatic aberration, the tints into the same
  arrays, the dome's exponent and band).
- **Aurelis**: programs at load = programs after the tour, 59 = 59 (the output pass's Neutral
  variant is compiled by the level's warm-up); no point light added (the 12 lamps + the 4 parked
  VFX lights); every vista and the title ≤ 300 scene draw calls; the bloom threshold 1.05.
- Determinism (seeded RNG, `hash2`, `fbm2`), untrusted level data (the heaps with garbage vista,
  title and cathedral fields, `cover` 0: none), `npm run typecheck` 0 errors, LF endings.

### 12.5 The numbers

Measured at 1600 × 900 on the GTX 1060 (the dev server), every run `--strict`. Programs on
Aurelis 59 at load = 59 after the title, the glide, 22 vista spots and three hours (17.3, 21.5,
6.5; 63 = 63 at `5e559b2`); `?look=cinematic` 63 = 63. Point lights 16: 12 lamps lit, 4 VFX
parked. Scene draw calls, shadow pass included:

| View | Calls | View | Calls |
| --- | --- | --- | --- |
| the title | 296 | the Cloister Terrace's lookout | 258 |
| the title's drift | 295 | the Dawn Viaduct's landing | 253 |
| settled at the spawn | 292 | the Lantern Viaduct's landing | 237 |
| the Arrival Terrace | 292 | the Aster Viaduct | 215 |
| the Pendant Lookout | 288 | the Athenaeum Viaduct | 202 |
| Captain Ewan's lookout | 284 | the Court of Radiance | 201 |
| the Morning Span | 281 | the South Lookout | 180 |
| the Grand Viaduct, its south end | 278 | the cathedral's front | 172 |
| the Quay Span | 274 | the Morning Terrace's lookout | 137 |
| the Grand Viaduct, its middle | 266 | the observatory | 134 |
| golden hour, the Grand Viaduct | 277 | the crystal islets | 81 / 85 |
| dawn | 293 | a plain spot (20, 55) | 125 |
| night | 176 | | |

The Grand Viaduct's vista as played (64, 84), against the painting (luminance 0–255; green and gold
as shares of the frame):

| | `5e559b2` | round 1 | round 2 | final | the painting |
| --- | --- | --- | --- | --- | --- |
| mean L | 172.1 | 188.3 | 198.3 | 195.5 | 184.5 |
| p99 | 237.3 | 249.3 | 253.8 | 252.1 | 254.1 |
| ≥ 235 | 2.6 % | 12.7 % | 21.7 % | 18.7 % | 20.4 % |
| ≥ 245 | 0.1 % | 4.5 % | 8.4 % | 6.8 % | 11.5 % |
| saturation | 0.216 | 0.219 | 0.176 | 0.199 | 0.241 |
| corner / centre | 0.54 | 0.94 | 0.79 | 0.77 | 1.19 |
| green | 8.2 % | 3.8 % | 1.7 % | 1.7 % | 0.1 % |
| gold | 2.2 % | 2.3 % | 2.9 % | 3.0 % | 6.0 % |
| clipped, not sky | | | 2.5 % | 1.4 % | |

The cathedral's front: L 193.6, saturation 0.183, corner / centre 0.89; the Court: L 194.7,
saturation 0.182, p99 249.8; a plain spot (108, 56): L 208, 1.8 % ≥ 245, saturation 0.16 (at
`5e559b2` 189, 0.2 %, 0.21; round 1 218, 19 %, 0.12); the front at night: corner / centre 0.85;
golden hour at the viaduct: L 175, gold 12 %. The upper third of the viaduct's frame is 0.30 not
sky (the painting's ≈ 0.68).

What the city is made of (measured in the game): the cloud banks 148,274 triangles (4 heaps 41,438,
3 towers 16,066), the distant world 26,330 (18 islands, 8 peaks), 58 wisps — still 4 draw calls and
4 programs; the undersides 37,290 triangles, 311 crystals, 2 meshes; the cathedral 48,222 triangles
(29,706 at the default plan), ≈ 30 ms to build; the magic's soft glows one batch of ≈ 2,640
triangles and the 5 bobbing obelisks' cards. Load ≈ 5.1–5.6 s (5.07 s at `5e559b2`).

The checks: the nine generators' `--check` byte-identical; `npm run typecheck` 0 errors; `npm run
level:check -- aurelis` 0 errors, 1 warning (the path tiles behind roofs); the level's 138 texts
keyed; `sandbox/vista.json` (18 vistas), `editor.html?open=aurelis` and `sandbox/sky_textures.json`
pass `--strict`; `npm run build` passes. The bundle (`node tools/check-chunks.mjs`): the game chunk
370.39 kB, within its 382.31 kB (365.13 at `5e559b2`); game.html's static JavaScript 1731.04 kB,
34.64 kB over the 1696.39 kB limit — failing, waived for the proof of concept
(KNOWN_ISSUES SKY-02; 1722.57 at `5e559b2`); the sky kit's chunk `SkyKitParts` 251.17 kB, gzip
94.60 kB (230.43 / 86.07).

### 12.6 What is still open

- Outside the vistas the play camera stays the HD-2D diorama, by design: the painting's panorama
  shows in the eighteen vistas and on the title.
- Gold is 3 % of the viaduct's frame against the painting's 6 %: the painting's sits in its near
  balcony's gold-lined arches and its planters, foreground the vistas do not have.
- The upper third is less full than the painting's (0.30 not sky against 0.68), whose upper third
  holds spires and towering islands at once.
- The distant islands' facets read flat at 150–300 u; the clear sky stays a little paler than the
  painting's in the band the vistas see; golden hour's cloud shades read mauve.
- `?look=cinematic` has no view exposure (its plain camera keeps the opened views').
- No metallic sheen on the gold and no reflections in the floors (engine work) — *since done*: the
  materials-and-light pass's sky sheen and floor reflections (§13).
- The tree kinds' colours are shared with every level, so the cypresses keep their arid green —
  *since done*: the sky city's own tree kind and lawns (§13.3).
- The editor's scenery preview does not rebuild when a vista, the title camera or a cathedral moves,
  so the heaps and towers there stay where they were until the next environment or terrain change
  (the game is not affected).

## 13. The materials-and-light pass

*2026-10-29*, on `0654786`. The brief: the overall lighting and the green plants' colour tone
closer to the painting, and better marble and gold — a metallic sheen on the gold, reflective
floors, marble with the painting's feel. Five read-only analysts surveyed the light and the post chain, the
materials, every path that draws a plant, reflective floors, and the painting's light as target
values; the lead chose among their options (§13.1). The pass ran by file
ownership, as §5 did: seven builders (round 1), a QA, the lead's fixes, four fixers in
parallel and then one calibrator with everything of theirs in (round 2), a QA; then, on round 2's
commit `fff2eb6`, four fixers and a calibrator again on that QA's regressions (round 3) and a final
QA. Its deviations from this contract are §11 54–62; where it changed §1–§12, the place says so;
its decisions and what they were chosen over are §13.1; round 3 changed three of the floor stage's
decisions — the pools' range of their own in the scene alpha, the far floor read per pixel, the play
camera's dark reflections × 2.5 behind a width test (§13.3, §11 62).

### 13.1 Why

What the look pass left (§12.6), measured against the painting on exact ID passes (each material
class's tone bands, ΔE pooled over the Grand Viaduct's vista, the cathedral's front and the Court):
the gold was matte paint whose glints were painted into its texture (ΔE 13.20) and no floor
reflected anything (9.20) — the engine's Lambert has no view-dependent light ([CONVENTIONS.md §11](../development/CONVENTIONS.md#11-shader-patching-with-onbeforecompile));
the marble's shade was a blue-grey where the painting's is a luminous mauve-rose (7.80); the
cypresses kept the arid kit's bottle-green and the lawns the library's lime (the trees 25.48, green
0.8–12.7 % of a frame against the painting's 0.1 %); the clouds 5.70, the rock 10.27.

The survey's choices, each against a measured alternative:

- **Gold and marble: one sky sheen**, a patched Lambert with its own program key, reflecting a
  procedural environment read from live uniforms — not a MeshStandardMaterial with a PMREM
  environment (three's PMREM build raised a D3D shader warning, X4122, that fails `--strict`, and its
  first build took 770 ms), not `scene.environment` (it reaches every Lambert program of every
  level), not a cube-camera bake (907 draw calls, and stale as the hour moves).
- **Floors: screen-space reflections**, a PostFX stage between the scene pass and the DOF that reads
  the floors' reflectivity from the HDR scene target's alpha (unused until then) and falls back to
  the sheen's own environment where a ray misses: no cube capture and no scene draw call (a planar
  reflection draws the city a second time); pixel art — one reflection per 1/16-u floor texel
  (since round 3 where a texel is at least 3 px on screen; the far floor reads per pixel: §13.3,
  §11 62).
- **Light: bounce-dominant daylight** (the painting lens's option, the marble's tone bands 7.9 → 4.0
  in its prototype): a dim mauve sky term under a brighter rose-lavender bounce, softer day shadows,
  a lavender haze that keeps the hour. Global contrast changes, a lower bloom threshold and god rays
  were out; a sun path of its own and a halation were left to measurement (neither adopted). Then,
  with every material in, one calibrator (TONE) set the day exposure, the bounce, the horizon, the
  fog, the grade's tints and the level's haze against the painting's luma distribution (its earth
  mover's distance, §13.5) in every play view.
- **Plants: assets of the sky city's own** (a tree kind, lawns, ground sprites, the sky modules'
  plant colours), owned by `skycity`, so no other level's plants change; no global hue grade
  (every colour would move).

Measured and dropped on the way (what replaced each: §13.2, §13.3):

- the first round's single sheen program with every branch and an unrolled loop over the 16 point
  lights (a uniform branch does not skip it on ANGLE / D3D11: below) — one program per kind's branch
  (`SH_METAL`) and the lamps as a broad sheen of their Lambert light instead;
- a per-texel jitter of the rays (salt-and-pepper texels and torn rows);
- in round 2, a stronger boost of the play camera's dark reflections: × 1.75 and × 2.5 measured
  +3.4–3.8 % and +5.4–5.8 % one-frame flicker against the ≤ +3 % aimed at, so × 1.5 shipped — until
  round 3 put × 2.5 behind a width test (+1.8 %: §13.3);
- writing the mask always: the canvas has an alpha channel, so it would reach the page — it is
  written only during the stage's scene pass (§13.3);
- a higher grade saturation (1.33 / 1.37 took the gold's ΔE 4.8 → 5.8 / 6.8, 1.32 cost 0.8), the
  planned shadow tint [0.025, 0.012, 0.015] (the gold's dark bands too yellow), a rose `hemiSky`
  (the marble's ΔE 2.5 → 3.2–4.7), the exposure × 0.93 (the whites and the floors' top band lost);
- a darker floor albedo (the play camera's floors lost their top band, 26.5 % → 3 %), a darker plaza
  joint (+14–17 % flicker on the plain walk), a floor tone spread twice as wide (a mauve
  checkerboard).

Round 1's QA: every material moved toward the painting (marble 3.18, floors 5.75, gold 4.80, trees
7.56, clouds 3.37, rock 7.38; green 0.0 % of a frame) but the whole frame moved away from it —
milky: mean luminance 2–4 higher, saturation 0.01–0.02 lower, fewer clipped whites, the luma
distance to the painting (EMD, §13.5) up in every play view (the front 9.92 → 14.18, the Court 10.73
→ 15.09) — and the sheen cost 1.9–3.0 ms of the scene pass (51–89 % over the pass without it) against a budget of
≈ 0.4: the unrolled loop of 16 lamps' glints alone 1.2–2.0 ms (a uniform branch does not skip it
on ANGLE / D3D11), and every patched fragment ran both the gold's studio and the stone's
environment. It also found torn, speckled reflections, shimmer on the gold trims (+43 % one-frame
flicker on the front façade's walk), holes in the mask under the glow cards, purple-black plant
darks and veiled golden hours. Round 2 fixed those (§13.2); its QA found the frame closer to
the painting than at the look pass's end in every play view and the title, and seven minor
regressions: additive glows and motes read as pools (a reflection composited onto the statues'
orbs), the marble's whites under the painting's, the Gardens of Aster's plain frame, rain darker and
greyer, the all-shade west side dark again, the glowing gold paler, the clouds' and the rock's band
shares drifted — besides the gold's shimmer at the governor's render scale and its tone by view,
the floors' fine contrast and the mauve checkerboard of the paving. Round 3 took them on (§13.2);
the final QA found the frame closer again in every opened view and the title (§13.5) — of the
seven, the pools and rain fixed, the marble's whites, the glowing gold and the clouds' and the
rock's bands improved, the Gardens' frame and the all-shade view worse —, two new minor
regressions (the play camera's whites, the gold's dark end) and left what §13.6 lists.

### 13.2 What each package changed

| Package | Round | Files | What changed |
| --- | --- | --- | --- |
| **LIGHT** | 1 | `src/game/sky/SkyLook.js`, `Climate.js`, `src/engine/lighting/LightingSystem.js` (additive) | The keyframes bounce-dominant (§6.7): by day a neutral white sun at 3.6, a dim mauve sky term (`hemiSky` `#aca0b2`) under a lavender bounce, cast shadows 0.9; golden hour a gold bounce under a mauve sky term (sun 4.6); dawn, dusk and night with bounces of their own. `SKY_LIGHT`: the day shadows' soft radius (4 shadow texels) and the fog's lavender haze tint that keeps the hour, shown by `Climate.showSkyLight` through `LightingSystem.setHaze`. A sun path of its own (frontal: no marble gain, a worse tone distribution; back-right or side: 50–60 % of the marble in one shade band) and a halation (low yield, it veiled the white floors) were measured and dropped. |
| **MATERIAL** | 1, 2 | `src/engine/world/sky/Sheen.js` (new), `sky/materials.js`, `SkyKitParts.js`, the hook lines in `src/game/World.js` and `src/editor/viewport3d/TerrainPreview.js` | The sky sheen (§13.3). Round 2: a program per kind's branch (`SH_METAL`), the lamps as a broad sheen instead of the 16-lamp loop, R's world height without taking R back to world space, Phong on R·L, one transcendental for the stone's lobe, the city's and the cloud sea's whites computed in JS; the gold's tone (an F0 mostly the painted albedo's, Schlick's rise damped, a lower studio, a sun-side factor, the polish mask, painted glints); the footprint cap; the kind `glow` (the glowing golds keeping half of their paint); the editor's hook binding the level's cloud colour. |
| **REFLECT** | 1, 2 | `src/engine/world/sky/FloorReflections.js` (new), `src/engine/render/PostFX.js` (additive), the stage's lines in `src/game/Game.js` | PostFX's scene stage and the floor reflections (§13.3). Round 2: rays from the texel under the ½-res pixel's centre, no per-texel jitter, as many steps as the ray is long on screen, re-entry hits, bilinear footprint taps, the composite's coherence filter, the steep play camera's darker reflections × 1.5, the darken cap on luminance, the pools' mask. `Water.js` untouched. |
| **TEX** | 1 | `src/engine/pixel/textures/sky.js` (the gold, marble, floor, glass and rock ramps and painters) | The gold an amber metal (`GOLD` `#3e280b` … `#fff0c4`; `sky_gold`'s bands a polished rim's profile, `BAND` [7, 7, 4, 2, 1, 5, 5, 3], rows 0–1 and 5–6 kept for `goldSpire`'s reads); the walls' marble near neutral (`MARBLE` ≤ `#ebeae0`) and the floors on warm ramps of their own (`FLOOR`, `FLOOR_WARM`, `FLOOR_COOL`); the glass's blue held back (`GLASS`, its mask 0.5–0.78); the rock a rose-grey taupe with warm darks (`ROCK`; the shard bases rearranged, same RNG sequence); `sky_lip` on the plants' `LAWN` and `LEAF`. |
| **PLANTS** | 1, 2 | `src/engine/world/sky/Plants.js` (new); the plant painters and ramps of `textures/sky.js`; `textures/names.js`; `Owners.js`; `ObjectCatalog.js` (`TREE_KINDS`); `Props.js` (the tree route); `SkyKit.js`; the map colours (`LevelMap.js`, `minimap.js`, `Map2DView.js`); `FloatingIsles.js`; `Decor.js` (`LEAVES`); `FLOWER_TINTS`; `src/game/GroundDetail.js` (the sky meadow); `Islands.js` (the moss tint) | The tree kind `skycypress`, the sky lawns, the sky ground's sprites, five textures, the islets' meadow and tints, coral blooms (round 1). Round 2: the cards' radial normals (`CARD_NORMAL`: the sun lights one flank at any hour), the cypress ramps' neutral olive-black darks and brighter tufts, deeper, more saturated lawns (`LAWN`, `MEADOW`), an olive `MOSS`, the greenery planter yellow-olive, the islets' moss band olive. |
| **ENV** | 1 | `src/engine/world/sky/CloudSea.js`, `SkyScenery.js`, `SkyFall.js` | The cloud bands on the painting's ramp — a lavender-mauve shade (the sky's light a fifth of it by day), deeper hollows, a rose half light, warm peach whites — and a heap's crown high over the sea periwinkle under a high sun (`skCloudBand(k, sky)`); the distant air a lavender white; the distant world's palette (olive lawns, lavender-rose rock, neutral marble, warm snow); white falls with lavender-blue strands (`SkyFall` `COLORS`, `BRIGHT` 0.9). Every change mixes back to the old value by night. |
| **LEVEL** | 1 | `tools/make-aurelis.mjs` → `public/levels/aurelis.json`, `tools/lib/levelgen.mjs` (`SKY_CROWN_KINDS`), [aurelis.md](../design/levels/aurelis.md) | The 41 trees `skycypress`, the lawns `sky_lawn` / `sky_lawn_flowers`, `clouds.shade` `#e8dde6`, `haze` 0.75; `coverage()` requires every tree kind `skycity` owns and the lawns' textures, `planIssues()` refuses a tree of any other kind (a shared kind is green, an arid one loads the set-piece kit). |
| **FLOORTEX** | 2 | the floor painters of `textures/sky.js` | Polished slabs of differing tones with crisp joints: `sky_paving` 256² (64 slabs of 2 × 2 u dealt from five tones, `dealTones`; a 1 px darker joint with a lit and a shaded arris; the gold seam every 4 u), `sky_plaza` 128² (each diamond its own tone), `sky_inlay` 128² (four panels); `FLOOR_ROSE`; one seamless 64² cloud field read tiled. A darker plaza joint measured +14–17 % flicker and was reverted. |
| **TONE** | 2 | `SkyLook.js`, `CloudSea.js` (`skCloudBand` by day), `make-aurelis.mjs` (`sky.haze`), the design page | The whole frame's tone with everything in: the day exposure × 0.96, the bounce dimmer and rose-lavender (× (0.86, 0.72, 0.8) in linear light), the horizon deeper (× (0.93, 0.96, 1)), the fog × 0.55 by day and thinner at dawn and golden hour (with more exposure there), the grade's highlight lift and near-neutral shadow tint, the plain camera at × 0.82 again, the clouds' shade band × 1.25 and their lit tints warmer, Aurelis's `haze` 0.6. No ramp changed. |
| **The lead** | between the rounds | `src/engine/world/sky/Magic.js` (`screenBlendSwitch`), `sandbox/sky_textures.js`, `sandbox/sky_props.js`, `sandbox/thaw.js`, `SkyKit.js`, a comment in `SeasonKit.js` | The glows keep the destination's alpha (they erased the floors' mask under their quads, §11 59); the two sandboxes bind the sheen's dome (`bindSheenDome`) and the textures sandbox lists the plants' group (`sky_textures.json --strict` failed on them); the thaw valley plants only the tree kinds a frozen level may use (it had planted two sky cypresses and loaded the sky kit); the door's `addSkyParts` registration removed (`buildSkyTree` is in the parts table). |

**Round 3** (2026-10-29, on `fff2eb6`): four fixers in parallel on round 2's QA findings, then the
calibrator with everything of theirs in; every edit an exact string edit in its owner's file, judged
at render scale 0.7 (the governor's, REN-14) and 1, on same-frame A/Bs against an in-page copy of
round 2's code.

| Package | Files | What changed |
| --- | --- | --- |
| **REFLECT** | `FloorReflections.js` | The pools' range of their own: the pools' mask adds `POOL_FLAG` (32), an alpha from 9 is a pool and 1 … 9 nothing reflects (an additive glow adds its alpha² over what it covers — the statues' orbs read 2.0, the frame's most 2.06 —, so no glow is read as a pool), the pool's reflectivity computed in the composite (`uPoolK`). The far floor — a texel under `farTexel` (3) px on screen, nearly every floor at the play camera and the vistas — reads per pixel: rays from the pixel's own point, the composite bilinear over the floor's ½-res pixels, so the reflection glides instead of combing rows and stepping a texel at a time; a larger texel keeps the snap, its neighbours a texel along the ray and across it (were world x and z), gaps of two along the ray filled, a tent over the five (`along`, `across` 0.5). A surface facing up within 0.3 u over the ray's start is no hit (the bright outline round every glyph of the rune circles); the hit's taps at least 2 px apart. `steep` 1.5 → 2.5 where the dark image is five texels wide (`steepWidth` 2). Debug view 4. Tried and dropped for the night court's lamp streaks: bridging the gold seams, a 1-px ramp at seams, brightening caps, a 3 × 3 hit prefilter, fixed step counts. |
| **MATERIAL** | `Sheen.js`; `materials.js` (comments) | The metal's sub-pixel fallback (`sub`, the uniform `uShG`): where a texel of the gold is under a pixel — from 1 texel per pixel, whole at 1.4 — the studio flattens to one level (0.28 × the sun-side factor) and 0.45 of the painted gold is kept, so a far or thin trim is as light as its paint and stops aliasing against the marble as the camera moves; not where R climbs into the zenith (roofs, crowns). The gold's balance: its own F0 (1.0, 0.85, 0.64), the zenith lift 0.9, the dark band's lower edge −0.46 / −0.32, `spec` 0.8, `key` 0.5, `glints` 0.05, the polish window [0.35, 0.75]. The kind `glow`: keep 0.35, spec 0.5, key 0.4, no glints (a higher keep measured *less* saturated: the painted gold under the lavender fill and the white-gold lobes both pale it). The marble's lit sheen (`lit` [0.25, 0.3, 0.9] × the kind's `spec`): the sun over its sunlit faces, never in shade, by night, on the gold inlay or the floors. |
| **FLOORTEX** | the floor ramps and the paving painter of `textures/sky.js` | The darker slabs warm rose, not mauve: `FLOOR_ROSE`'s body (indices 3–5) a rose-peach, the greige the warm ramp's and the rose's half and half (was the cream's), `FLOOR_WARM`'s darks rose, `FLOOR`'s light end a little yellower (≤ `#eee9de`); `sky_paving`'s clouds an eighth of each slab a whole step under its body, two or three veins a slab at tint 0.7 (were one or two at 0.45). The darker slabs' step was not narrowed: half a step cost +0.38 / +0.58 of floor ΔE at render scale 0.7 / 1, more than round 2's whole margin. |
| **PLANTS** | the cypress card's ramp and painter in `textures/sky.js` | The cypresses' flutter came from the cards' 1-texel lit rim two steps up (a fifth of their one-frame flicker, the tufts a tenth): the sunlit edge is now two texels one step up (+0.7), the sunny body + 0.15, `CYPRESS_CARD` 3–6 with a little blue kept (the grade's saturation turned the half-lit tufts orange). The lawns stay: they are 0.7 % of the Gardens' frame, whose regression is its pavilion's gold roof. |
| **TONE** | `SkyLook.js`, `Weather.js`, `Climate.js`, `GradeShader.js` and the grade's uniforms in `PostFX.js` (a gated term), `CloudSea.js`, the rock ramps of `textures/sky.js`, the design page | With everything of round 3 in: the grade's highlight lift × 1.5 and spared on warm, saturated colours (`highlightsWarm`: the gold keeps its saturation; 0 — the grade bit for bit — on every other level); the opened views' day exposure × 0.97 and their sky fill × 0.9 (`viewFill`), the plain camera × 0.81, both under a high sun only (golden hour and dawn keep their keyframes'); a sky level's own rain (`rain`: fog × 2, exposure × 1.08 by day); the clouds' day shade warmer, their bands 1 and 2 lighter (× 0.92, × 1.37), the lit tops held at 0.95; the rock ramps re-tinted at the same luminance (olive darks against the bounce's magenta, lavender lights). Measured and not adopted: a shadow tint with R ≈ G (the trees +0.09–0.16 ΔE, the gold +0.08–0.20), a grade saturation + 0.02 (the gold, floors and trees' bands worse), a deeper vertical shade (it moved the shade marble under 150). |

### 13.3 The interfaces it added

All additive, on a sky level only — gated on `skyOf(env)`, a sky material or a sky tree kind; with
none of them (every other level) the old paths run.

**The sky sheen** ([`src/engine/world/sky/Sheen.js`](../../src/engine/world/sky/Sheen.js); with
`CloudSea.js` in the chunk `Sheen`, which `SkyKitParts` and the floor reflections share). An
`onBeforeCompile` patch chained onto a `MeshLambertMaterial`'s own (the TileMap's patch, the
library's none) and before the snow patch (`addSheen` refuses a material that carries it), with a
program key of its own: `<the material's key>|luminati:sky-sheen` for the stone kinds and
`…|luminati:sky-sheen:metal` for the gold — `SH_METAL`, a define, so each kind's branch is compiled
only where it is drawn. Every patched material of one feature set and branch shares one program.
The environment it reflects is procedural, read from live uniforms, so it follows the hour, the
weather and the level's clouds. After three's Lambert light (`<aomap_fragment>`; `directLight` holds
the sun after its shadow) it adds, per fragment:

- **a sun lobe** — Phong on R·L at a quarter of the Blinn-Phong exponent n, normalised as
  Blinn-Phong's ((n + 8) / 8π × N·L) —, the gold's × Schlick on L·H (L·H = √((1 + L·V) / 2)), the
  stone's at F0 (xᵐ drawn as x · e^((m − 1)(x − 1)): one transcendental) — *since the gilding pass*
  the gold's sun light is two GGX lobes instead (§14.3, §11 64);
- **a Fresnel reflection** (Schlick on N·V) of the environment along R, read by R's world height
  alone (one dot with world up in view space; the gold's also by R · the sun), × the vertex colours'
  baked occlusion (their green), less a kind's `shade` share in the sun's cast shadows;
- **metal** (`SH_METAL`): F0 = mix(the albedo pushed toward amber × 1.25, the gold's own F0
  (1.0, 0.85, 0.64), 0.3) — the painted ramp's dark rows reflect darker; the own F0's blue gives the
  dark and mid bands the painting's blue, its green keeps their hue at 33–36° (round 2's (1.0, 0.82,
  0.56) left their blue a few units short) —, Schlick's grazing rise × 0.4 (`rim`: a far dome's rim
  stays gold); a warm banded **studio** in place of the dome's azure (which turns gold olive): × the
  city's white × (1, 0.95, 0.86), levels [above 0.19, lifted × (1 + 0.9 · smoothstep(0.35, 0.95,
  R.y)) toward the zenith (1.25 in round 2); a bright band just over the horizon (R.y 0.03–0.12)
  0.25; a dark band under it (the islands' shade, the void) 0.06, its lower edge R.y −0.46 … −0.32
  (`low`; −0.5 … −0.36 in round 2: the play camera's steep reflections see more of the floors and
  clouds below); below 0.9], × (0.75 + 0.5 max(R·L, 0)²) — brighter on the side that reflects toward
  the sun; a **key light** fixed to the view (upper left, the textures' painted key; n 90, 0.5) × the
  light the surface gets; the sun lobe and the key light only on the ramp's bright rims and ribs
  (**polish**: smoothstep(0.35, 0.75, the albedo's luma) — a mid-gold roof facet never turns white
  whole); the **lamps' sheen** (their Lambert light on the gold less the sun's, × F0 × `lamps`: no
  per-lamp loop); **painted glints** (the ramp's white-gold texels lit as the surface is, × `glints`,
  where a texel spans 1.4 px or more, none at 1 px or less); a share of the painted diffuse kept
  (`keep`; by night at least 0.5 — under the dark studio alone the domes went black); every glint
  held at a luminance of 0.7 and turned white-gold (1.06, 0.98, 0.78) at its core: the sun in a gold
  dome is a few hot texels, never a bloom — *since the gilding pass* but for the sun's coat on a
  rounded rim, kneed to 2.2 linear, which may bloom (§14.3, §11 64);
- **specular anti-aliasing** (metal): σ² = min(0.01 × (the normal map's texels² per pixel − 1),
  0.2) — the map's size in `uShF.xy`, so no `textureSize` per fragment —, the lobe's and the key's
  exponents n / (1 + nσ²), the studio's band edges 0.5σ softer (Toksvig's idea: a far trim's lobe
  broad and dim instead of twinkling from texel to texel as the camera moves);
- **the metal's sub-pixel fallback** (round 3; `sub`, the uniform `uShG`): sub = smoothstep(1.0,
  1.4, √(texels² per pixel)) × (1 − smoothstep(0.35, 0.7, R.y)); where it is above 0 the studio
  becomes mix(its bands, 0.28 × the sun-side factor, sub) and the kept diffuse mix(`keep`, 0.45,
  sub) (by night still at least 0.5). Where a texel of the gold is smaller than a pixel — a far or
  thin trim, the governor's render scale 0.7 — the normal map's relief is filtered away and the dark
  metal aliased against the marble as the camera moved (the front façade's walk +34–37 % one-frame
  flicker at 0.7); the trim is now as light as its painted gold, as the painting's far gold is.
  Not where R climbs into the zenith's broad light (roofs, crowns: nothing there aliases). The
  gold's footprints measured (p50 texels per pixel at render scale 0.7 / 1): the front walk 1.43 /
  1.10, the Court 1.65 / 1.17, the front 1.33 / 1.03, the viaduct 1.0 / 0.70, the play camera at
  (108, 56) 0.55 / 0.38; the ramp starts at 1 texel per pixel because the 0.85 walk's rings
  (1.15–1.35) and scale 1's (1.0–1.4) overlap — a later ramp, 1.1–1.45, left the 0.7 walk at +12 %;
- **the hue mask** (stone): a texel is metal by clamp((0.55 r − b) × 20, 0, 1), linear — from blue
  under 0.55 × red, fully at 0.05 under it —, so the gold inside the marble and floor textures (the
  floors' seams, bosses, stars and bands, the lips' gold line) reflects the city's warm white × the
  gold's own F0 at the kind's inlay level (`studio[0]`, 0.45), takes the sun lobe at that F0 and
  keeps `keep` of its paint; every marble and floor ramp entry has a linear chroma (r − b) / r
  ≤ 0.31 (round 3's rose-peach floor body, `FLOOR_ROSE` `#ccbbad`; ≤ 0.29 before) and stays
  dielectric — the painted floor texel nearest the mask at 0.55 r − b = −0.085 (KNOWN_ISSUES SKY-31);
- **marble**: a broad soft lobe, the city in its Fresnel rim, a rosy wrap of the sun round the
  terminator (`wrap`), and since round 3 a **lit sheen** over its sunlit faces (`lit`, the uniform
  `uShG` of the stone): + the sun × the albedo × (1/π × 0.25 × `spec` × smoothstep(0.3, 0.9, N·L) ×
  (1 − the hue mask's metal) × (1 − night)) — the marble's 0.175, the polished marble's 0.225; the
  floors and the gold inlay take none, and nothing changes in shade or by night (the painting's lit
  marble is a quarter of it at L ≥ 240, ours was 18–21 %, crowded at 225–240);
- **floors**: F0 0.15 (a reflectivity of ≈ 0.17 under the play camera, ≈ 0.45–0.5 at the vistas'
  grazing views), the diffuse lowered by what they reflect, and the mask (below).

The kinds (`SHEEN_KINDS`). Their numbers are per-material uniforms — `sheenOf(m)` gives them live,
so a tuning page writes them — and only `metal`'s branch is chosen when a material is patched:

| Kind | Worn by | Numbers |
| --- | --- | --- |
| `gold` | `skyMaterials().gold` | metal; the sun lobe n 120 × 0.8; env 1.0; keep 0.15; the key 0.5 (n 90); amber 0.5; shade 0.3; studio [0.19, 0.25, 0.06, 0.9]; lamps 1.0; glints 0.05; `sub` [1.0, 1.4, 0.45, 0.28] (round 2: the lobe × 1.0, the key 0.85, glints 0.2, no `sub`) |
| `glow` | `goldGlow`, `magicGold` | the gold's metal with keep 0.35, the lobe × 0.5, the key 0.4, no glints and the gold's `sub`: their glyphs and stars lit from within, the emission's saturated amber kept (round 2: keep 0.5, measured paler — the painted gold under the lavender fill and the white-gold lobes both pale it) |
| `marble` | `marble`, `marbleLip`; the TileMap's `sky_marble`, `sky_marble_lip` | F0 0.04; the lobe n 10 × 0.7; env 0.35, rough 0.8, sky share 0.2; wrap 0.08; `lit` [0.25, 0.3, 0.9]; the gold texels keep 0.4; shade 0.5 |
| `polished` | `smooth` | the lobe n 16 × 0.9; env 0.4, rough 0.7; wrap 0.1; the rest the marble's (its `lit` too) |
| `floor` | `paving`, `plaza`, `inlay`; the TileMap's `sky_paving`, `sky_plaza`, `sky_inlay` | F0 0.15; the lobe n 60 × 0.35; env 1.0, rough 0.3, sky share 0.3 (`SHEEN_FLOOR_ENV`); no `lit`; the gold texels keep 0.5; shade 0.6; writes the mask |

Not patched: `sky_rock`, the glass, the crystals, the roof, the cloth, the rune, and the halos' clone
of `goldGlow` (`Material.copy` takes no `onBeforeCompile`: it keeps the plain program). On Aurelis
four programs: `TileMap:sky_marble` (the TileMap's stone, with the snow patch; 5 materials),
`luminati:sky_marble_smooth` (the library's textured Lambert, stone), `luminati:sky_gold` (the
same, metal) and `luminati:sky_gold_glow` (its emissive-map variant, metal), compiled at load.

Exports: `SHEEN_KEY` (`'luminati:sky-sheen'`), `SHEEN_KINDS`, `SHEEN_FLOOR_ENV` (`{ rough: 0.3,
skyShare: 0.3 }`), `SHEEN_ENV_UNIFORMS`, `SHEEN_ENV_GLSL`, `SHEEN_MASK`, `bindSheenDome(source)`,
`addSheen(material, kind)` → whether it patched now (an unknown kind is `marble`: `Object.hasOwn`),
`sheenOf(material)` → `{ kind, uShA … uShG }` (… `uShI` *since the gilding pass*: §14.3) or null, and
`addSkySheen(tileMap, { dome, sky })`.
The per-material uniforms are `uShA` (f0, metal, gloss, spec), `uShB` (env, rough, keep, hue), `uShC`
(skyShare, polish, wrap, floor), `uShD` (key, keyN, amber, shade), `uShE` (the metal's studio
levels; the stone's [inlay, 0, 0, 0]), `uShF` (the normal map's width and height, lamps, glints)
and, since round 3, `uShG` — one uniform, each branch reading its own: a metal's `sub` (the
footprint ramp's start and end in texels per pixel, the painted diffuse kept there, the studio's
one level there) and a stone's `lit` and 0 (strength, the N·L ramp's start and end); `SheenSpec`
is their typedef, with the fields `sub` (number[4]) and `lit` (number[3]) since round 3 (the
kinds without one take `NO_SUB` [99, 100, 1, 0] / `NO_LIT` [0, 0, 1]). Round 3 added no program
key and no environment uniform; the identity still holds (`spec`, `env`, `wrap`, `key` and
`metal` 0 with `keep` 1 is plain Lambert: the lit sheen is × `spec`, the fallback inside the metal's
terms).

**The environment** (`SHEEN_ENV_GLSL`, its uniforms `SHEEN_ENV_UNIFORMS`, by reference; the floor
reflections share both, so a ray's miss and a hit-less sheen look alike). Every colour linear,
before exposure: the bound dome's zenith and horizon (`uShTop` / `uShHorizon`, getters on its `uTop` /
`uHorizon` — `bindSheenDome(source)` takes a `Sky` or its material: the game's `World` and the two
sandboxes bind the lighting's dome, the editor its scene's `Sky` material), the sun (`uShSun` =
`globalUniforms.uSunColor`, `uShSunDir`), `uShNight`, the level's cloud colour (`uShCloud`,
`cloudSettings(sky).color`, written by `addSkySheen`), and two whites computed in JS on every read
(three reads a uniform's value at each material upload, so they follow the hour, never once per
fragment): the city's, `uShCity` = (1, 0.97, 0.93) × (the sun × 0.72 + the horizon × 0.42), held at
luminance 0.95, and the cloud sea's, `uShCloudSea` = the cloud colour × (the horizon × 0.42 + the sun
× 0.7) × (1.0, 0.99, 0.94), held at 0.92. Its functions read R's world height (a `…Y` form) or a world
direction: `shCity()`, `shCloudSea()`, `shSky` (the dome's gradient, the city in a band round the
horizon, the cloud sea below), `shEnvDielectric` (the city × 0.62 and the sky by `skyShare`, summed
as four colours' weights), `shFloorEnv` (the floors', `SHEEN_FLOOR_ENV`) and `shStudio` (the gold's).
A night reflects a moonlit city under a deep blue dome and never brightens the frame.

**The hook** (`addSkySheen`, in the parts table, §6.2): the sheen on the TileMap's sky floors (`floor`)
and marble (`marble`), before the snow patch — `World.buildSteps` calls it right after the
undersides, the editor's `TerrainPreview._snowPatch` before its `addGroundSnowCover` after every
rebuild (again is harmless: patched materials are skipped); it binds the dome and, given `sky`
(`skyOf(env)`, raw), sets the cloud colour. `skyMaterials(f)` patches its gold, marble and floor
materials as it makes them (`SHEEN_OF`, §6.3).

**The scene-alpha mask** (the convention between the sheen and the stage). On a sky level the HDR
scene target's alpha carries the floors' reflectivity, and only during the stage's scene pass:
`SHEEN_MASK.value` — one uniform object every patched material and the pools' mask reference — is 1
from the stage's `beforeScene` until the first thing its `render` does, and 0 at every other time.
While it is 1:

- an up-facing floor texel of a stone program (its world normal's y ramping 0.92 → 0.99) writes
  `1 − min(k, 0.98)` after `<opaque_fragment>`, k = `floor` × (1 − metal) × min(F + polish, 1) × env
  × the baked occlusion × (1 − shade × (1 − the sun's visibility)) — **exactly the factor on its
  environment term**, so the stage's `k · (hit − env)` replaces what the sheen added; the floors'
  environment stays `shFloorEnv`. These are the stage's two invariants: change either and every
  reflection shifts. A metal texel (a gold seam) writes 0: its studio is its reflection;
- the pools' mask adds `POOL_FLAG` (32) over the water's own alpha (≈ 1) where the surface faces
  up, so a pool reads `1 + 32` and a floor `1 − k` (since round 3; round 2's pools read `1 + k`,
  and every additive glow over 1 was taken for one — KNOWN_ISSUES SKY-24, resolved). The composite
  reads a floor's k as `frFloorK(a)` = clamp(1 − a) and how much of a pool a pixel is as
  `frPool(a)` = clamp((a − 9) / 24): **alpha 1 … 9 means nothing reflects** — an additive glow or
  mote adds its alpha² over what it covers (the statues' orbs read exactly 2.0; 2.06 at most in
  REFLECT's census of nine views; in the final QA's of 17 frames nothing off the water reached 3
  but the pools' MSAA-blended edges, at most 8.99) — and a full pool is 33. The pool's own
  reflectivity is computed there (below).

Every path to the screen writes alpha 1 — three's `OPAQUE` on the opaque materials, the stage's
composite, every post pass —, and the direct path (`postfx.settings.enabled = false`: no stage runs),
the editor (whose WebGL context has `alpha: true`), the sandboxes and every other level never raise
the mask. A normal transparent effect drawn over a floor pulls the alpha toward 1 and fades the
mirror under it (a fall, an actor's contact shadow); over a pool it fades the reflection out by 3/4
of its opacity. An additive one fades a floor's by its alpha² and leaves a pool's whole (a glow over
the water is light in front of the mirror). **Who may write the scene alpha on a sky level:** the
sheen's floors (≤ 1: `1 − min(k, 0.98)`) and the pools' mask — *since the gilding pass* also the
gold, its mark 5 (§14.3, §11 65); nothing else may reach 9. A new
effect drawn over a floor keeps the destination's alpha — the magic's glows do since this pass
(`Magic.js` `screenBlendSwitch`: `CustomBlending` on every target, the alpha Zero / One, the colour
added on a target and screened on the bare canvas; blending is not in the program key) — or it
fades the mirror under it (KNOWN_ISSUES SKY-25).

**PostFX's scene stage** ([`src/engine/render/PostFX.js`](../../src/engine/render/PostFX.js),
additive). `setSceneStage(stage | null)` and the getter `sceneStage`; the typedef `SceneStage` =
`{ name, beforeScene(post), render(post) → WebGLRenderTarget, warmup(post) }`. `render()` calls the
stage's `beforeScene` inside the `scene` GPU timer before the scene pass and, after it with
`autoClear` off, its `render` under the timer label `name`; the target it returns stands in for the
scene target from there on (the DOF's prefilter and composite read it, the bloom blends into it with
no copy, the output reads it). `warmup()` ends with the stage's `warmup`. PostFX never disposes a
stage: its owner does. With no stage the chain, its uniforms and its targets are as before; with
`settings.enabled` false the stage does not run. The resolution governor sums every timer label's
window minimum (`takeTimingsWindow()`, since 2026-10-30), the stage's too.

**The floor reflections** ([`src/engine/world/sky/FloorReflections.js`](../../src/engine/world/sky/FloorReflections.js),
a dynamic chunk of its own): `FloorReflections` and `REFLECT_DEFAULTS`. Game imports it in
`_buildLevel` on a sky level, in parallel with the world build, and makes one per page
(`game.reflections`, null until then); once the world exists it sets it as the scene stage and
calls `setWater(world.water)` before `_compileScene` (whose compile traverses invisible objects too,
so the pools' program is warm at load); `postfx.warmup()` in `init`, or a travel's warm frames,
compiles its passes; `_detachLevel` unsets the stage and calls `release()` (the targets freed, the
pools' mask off the water); `Game.dispose` disposes it before PostFX.

1. *The march* (½ resolution). For each floor pixel the floor point under the ½-res pixel's centre
   (its depth point moved along the level plane, so the composite's texel-centre lookup reads that
   texel's ray); where a floor texel (1/16 u) is at least `farTexel` (3) px on screen — its smaller
   side — one ray per texel, from the texel's centre: the reflection is one value per texel and
   holds still in the world as the camera moves; on the far floor, where a texel is smaller (since
   round 3: 83–96 % of the floor in the standard views — the plain spot (108, 56) 0.83, the Court at
   eye level 0.96), the ray leaves the pixel's own point (a texel there is less than a ½-res pixel
   high: a ray per texel left texels without one, combed the mirrored edges row by row and stepped a
   texel at a time as the camera moved). The view ray is mirrored about world up (the floors are
   level: no normal buffer); out to the screen's edge or `maxDistance`, on steps even in the square
   of the way across (fine at the contact), N = clamp(⌈2 × the ray's length on screen / `farStep`⌉,
   8, `steps`), the same fractions for every ray (no jitter: neighbouring texels find the same
   things); against the resolved depth. A crossing is bisected 5 times and is a hit if the ray lies
   within max(`thickness`, `thicknessStep` × the step) behind the surface; a ray that passed behind a
   thin thing and is now just behind another surface hits that one (re-entry: the wall behind a
   villager); a surface at or under the ray's start (the floor seen again — the resolved depth is one
   MSAA sample's —, the rune's lines) is no hit, nor, since round 3, one facing up (|n.y| > 0.9 from
   the depth of the hit pixel and its +x / +y neighbours) within 0.3 u above it (a rune circle's
   lift of 0.06, a step's top: the floor beside a flat thing mirrored only its edge, a bright outline
   round every glyph). A hit's colour is four bilinear taps as far apart as the texel is large on
   screen — at least this ½-res pixel's 2 px — (× `footprint`) or as the ray's blur (`soft` px per
   u, at most `softMax`), faded toward the screen's edges (`edgeFade`) and the march's end
   (`endFade`).
2. *The composite* (full resolution, into the stage's own target). On the far floor each pixel
   reads the march smoothly at its own place (`frSmooth`: bilinear over the floor's ½-res pixels,
   non-floor taps left out), so the reflection glides as the camera moves. A larger texel reads its
   texel's result where the texel's centre is on screen and four neighbours, a texel along the ray's
   way across the floor (the view's, normalized in xz) and a texel across it (each at least a ½-res
   pixel away; round 2 took them along world x and z): a hit none of them shares is dropped, a miss
   between two hits — across, or along the ray within two texels each way — is filled with them, and
   a tent over the five follows (`along`, `across`: the neighbours' weights, the texel's own 1), so a
   hit's edge fades over a texel. `colour + k × w × s × (hit − env) × fog` — on a floor env =
   `shFloorEnv(R)` and s = `strength`; on a pool env = the fog colour (the sky `Water.js` mixes in), s
   = `poolStrength` and k the pool's reflectivity, clamp(`reflect` × (0.35 + 1.2 (1 − V.y)³), 0,
   0.6) × the water's deep opacity × `frPool(alpha)` (the uniform `uPoolK` = (reflect, opacity),
   copied in `setWater`) —; the darker reflections × 1 + (`steep` − 1) × smoothstep(`steepFrom`,
   `steepTo`, the camera's pitch) × how dark the reflection `steepWidth` texels along the ray and
   across it, both ways, is too (a mirror image at least five texels wide: a cypress's, a doorway's, a
   robe's; not a pole's line or a small figure's edge, which flickered; read smoothly on the far
   floor); a darker result held at (1 − `darken`) of the floor's luminance, the change scaled back as
   a whole (a blue robe's reflection stays blue); the floor's own FogExp2 from the game's fog start;
   alpha 1.
3. *The pools' mask* (`setWater(water | null)`): a child mesh of the water,
   `luminati:sky-reflect-pools`, sharing its geometry (re-read every frame), its render order the
   water's + 0.5, no shadow, visible only between `beforeScene` and `render` — so the shadow pass, the
   direct path, the editor and the sandboxes never draw it. It keeps the colour and adds to the
   alpha (`CustomBlending`: colour Zero / One, alpha One / One; polygon offset −1 / −1) `uShMask` ×
   32 where the surface faces up — its one uniform; since round 3 the composite computes the pool's
   reflectivity, Water.js's sky share without its shadow factor (KNOWN_ISSUES SKY-30). On Aurelis
   (`water.reflect` 0.3) that share is ≈ 0.2 at the Court, up to 0.42 at grazing views.

`REFLECT_DEFAULTS` (live, `__game.game.reflections.settings`): `steps` 48 (the most), `farStep` 16
(½-res px; 0: always `steps`), `maxDistance` 72 u, `thickness` 0.45 u, `thicknessStep` 1.6,
`edgeFade` 0.06, `endFade` 0.7, `strength` 2 (the painting's mirror: at 1 the vistas' darkest
reflections kept 0.9 of the floor's light against its 0.67), `steep` 2.5 (1.5 in round 2: with the
width test × 2.5 measured +1.8 % one-frame flicker on the plain walk (× 3 +3.0 %), without it +4.1 %), `steepFrom`
14°, `steepTo` 26° (the vistas and the title look 8–10° down, the play camera 32°), `steepWidth` 2
(texels; round 2's test used 1, an image three texels wide), `darken` 0.4, `snap` true (false: per
pixel everywhere), `farTexel` 3 (px), `along` 0.5, `across` 0.5, `debug` 0 (1 the reflections alone,
a miss showing the frame × 0.15; 2 false colour — red the reflectivity, green the hit's weight; 3 the
mask in magenta; 4, since round 3, false colour — red the far floor, green the steep boost's
weight), `footprint` 1, `soft` 0.12 px per u, `softMax` 2.5 px, `poolStrength` 1. Three programs
(`luminati:sky-reflect-march`, `-composite`, `-pools`; *since the gilding pass* five, the bounce's key
and blur too: §14.3, §11 66); a ½-res RGBA16F target (NEAREST; linear-filtered since the gilding pass:
KNOWN_ISSUES SKY-36) and a
full-res RGBA16F (≈ 14 MB at 1600 × 900), made at their first use and resized with the render scale;
deterministic (no random number).

**The light beyond the keyframes.** `SKY_LIGHT` (`SkyLook.js`, its fourth export, import-free):
`shadowRadius` 4 — the sun's PCF radius by day, in shadow texels: ≈ 0.1 u of penumbra with the same
five taps (the lighting's 2.5 elsewhere; the night's 3.2 kept; 5 read as a blur at the play camera's
distance) — and `haze` `{ tint: '#e2d5de', mix: 0.45, lift: 0.06, sun: [18, 40] }`.
**`Climate.showSkyLight(lighting, sky)`** sets them on a sky level, once per change, and on any other
gives the lighting system back exactly the radius and haze it had (a `WeakMap`); a lighting system
that never showed a sky level is never touched. `applyClimate` and `showLevelSky` (the editor's
preview, the sandboxes) call it. **`LightingSystem.setHaze(haze | null)`** and the field `haze` (null
by default; the typedef `HazeTint` `{ tint, mix, lift?, sun? }`): the fog colour — the horizon's — is
turned toward the tint's hue at the horizon's own luminance × (1 + lift · w), mixed by mix · w, with
w = smoothstep(sun[0]°, sun[1]°, the true sun's elevation); `uFogColor` follows it (so the cloud
sea's and the far scenery's air does too); the dome keeps its horizon; never over an interior's
backdrop; null or a `mix` of 0 takes the old path exactly. Uniforms only: no program. With the sun at
25° (8 h, 17.2 h) about a quarter of the day's effect, at dawn, dusk and night none.

**The view's light, the rain and a grade that spares the gold** (round 3; on a sky level's diorama
look only — the editor's preview and `?look=cinematic` take none of it, as with `viewExposure`):

- `SKY_POST` (§6.7) gains `viewFill` `{ plain: 1, open: 0.9 }` — the hemisphere's sky colour
  (`hemiSky`, the fill) by the camera's view —, `rain` `{ fog: 2.0, exposure: 1.08 }` and
  `grade.highlightsWarm` 1; its `viewExposure` is `{ plain: 0.81, open: 0.97 }` (round 2 0.82 /
  1.0) and its `grade.highlightsTint` [0.018, 0.024, 0.033] (× 1.5). `plainSun` [27, 46] now gates
  the opened views' trim and the fill too, so golden hour (the sun at 23.8°) and dawn keep their
  keyframes' own light.
- **`Weather`** (the per-level bases, GAME.md §9): `levelFill` = `SKY_POST.viewFill` and
  `levelRain` = `SKY_POST.rain`, null elsewhere. Each frame `high` = smoothstep(27°, 46°, the sun's
  elevation), `shut` = (1 − `vistaWeight`) × high, `day` = 1 − the night factor: `exposureMul` ×= 1 +
  ((open − 1) × `vistaWeight` × high + (plain − 1) × shut) × day; in rain `fogMul` and
  `exposureMul` × (1 + (k − 1) × the rain's blend × day) (the sky city's day fog is a third of the
  game's, so the rain's own multiple of it was a thin grey; the nights' fog was never thinned);
  after the overcast, `lighting.hemi.color` × (1 + ((fill.open − 1) × `vistaWeight` × high +
  (fill.plain − 1) × shut) × day) — recomputed every frame, so it never accumulates.
- **`GradeShader`'s `uHighlightsWarm`** (default 0) and PostFX's `settings.grade.highlightsWarm`
  (an extra, default 0; `_updateGrade` writes it for the diorama and the cinematic grade): the
  highlights tint × (1 − `uHighlightsWarm` × smoothstep(0.15, 0.4, (r − b) / max(r, 10⁻⁴))). A
  colour's warmth, not its HSV saturation, so the gold is spared without dimming the sky; at 0 the
  grade computes what it did (Emberfall's frozen frames against a `fff2eb6` export: §13.4). No
  define and no program: the term runs on every pixel — on Aurelis the output stage measured
  0.214–0.233 ms at the boost clock against round 2's 0.166–0.176 in the same batch of runs, Emberfall's
  0.221 / 0.222 in both trees (KNOWN_ISSUES REN-15) — *since the gilding pass* the term sits inside
  `if (uHighlightsWarm > 0.0)` (§14.3), and the +0.05 ms was not the term's but the output stage's
  timer, which reads ≈ 0.17 or ≈ 0.22 ms run to run on Aurelis (REN-15, resolved).
  `Climate.showSkyGrade` writes `SKY_POST`'s value on a sky level and gives the page's (0) back
  exactly elsewhere (`PAGE_GRADE` keeps it).

**The sky plants** ([`src/engine/world/sky/Plants.js`](../../src/engine/world/sky/Plants.js), in the
kit's chunk; importing it registers what follows, additive and harmless to repeat):

- **The tree kind `skycypress`** — `OWNED.skycity.treeKinds`, the last of `TREE_KINDS`,
  `SKY_TREE_KINDS` in `SkyKit.js`. `PropFactory.tree` hands it to the kit's `buildSkyTree(f, x, y, z,
  opts)` (`needSkyKit`); `levelNeedsSkyKit` is true for such a tree, also in `environment.forest.areas`'
  kinds. The arid cypress's form (`AridTrees.js` `buildCypress`: a lathe shell round a short bark
  trunk, flame cards climbing it in a golden-angle spiral, the same profile and sway), slimmer and
  pointed: the core 0.07–0.085 H, round(12 + 2.6 H) flame cards (1 × 2 u, × 0.85 above 0.66 H) at
  0.5–0.8 × the profile up to 0.8 H, a tip card on the axis whose point is the tree's top; its stream
  `tree:<kind>`, the height ± 6 %, a random yaw unless `rotation`, one circle collider (r 0.34). The
  cards' normals are radial (`CARD_NORMAL` `{ radial: 1, up: 0.1, dy: 0.25, tilt: 0.2 }`: each card's
  direction from the column's axis at full length, a little up, the low cards a little down), so the
  sun lights one flank at any hour; it wears `sky_cypress` and `sky_cypress_leaves` through the
  library's foliage and wind materials — the same programs as every tree. Map colours `#4e4a1c`
  (the painted map and the minimap) and `#5a5522` (the editor's 2D map); the level checks' crown
  `SKY_CROWN_KINDS.skycypress` [0.1, 4.2].
- **The sky lawns** (`SKY_LAWN_TOPS` = `sky_lawn`, `sky_lawn_flowers` in `names.js`): the TileMap's
  organic and grass tops (`registerTops`; turned per tile like the built-in grass; priority 3 / 1),
  their painted-map colours (`#6a6438`, `#77703f`) and minimap classes (`['G', 't']`, `['f', 'f']`).
- **The sky ground's sprites** (`SKY_SPRITE_KINDS`: `sky_tuft`, `sky_tall`, `sky_flower_red`,
  `sky_flower_yellow`, `sky_flower_white`, `sky_flower_blue`, `sky_bush`, `sky_fern`;
  `registerPropSprites`): each the library's sprite painted with its own seed, then its greens and a
  poppy's red swapped index by index for olive ramps and a coral — the base sprites unchanged, so
  the sprite-art hashes hold. `GroundDetail` grows the meadow on a sky lawn top with the same places
  and random draws, in these sprites (`SKY_STRIPS`; the tufts' tints `#f2ecd2` / `#c8c0a0`), into the
  fields `Foliage:sky-grass`, `Foliage:sky-flowers` and `Foliage:sky-shrubs` (the shrubs cast
  shadows), made only when a level has a sky lawn; its stats sum both meadows. On Aurelis 551 tufts,
  96 flowers and 15 shrubs.
- **The islets** (`FloatingIsles.js`): the lawn `ISLET_LAWN` = `sky_meadow` (one material an islet,
  as before), the plants' tints `ISLET_TINTS` (leaf [0.7, 0.66, 0.46], leafDark [0.48, 0.45, 0.33],
  cypress [0.38, 0.35, 0.21]); the island core's moss band olive (`Islands.js`: r × (1 − 0.14m),
  g × (1 − 0.02m), b × (1 − 0.6m)).
- The five textures (§4.6) on the olive ramps `CYPRESS_SHELL`, `CYPRESS_CARD`, `LAWN`, `MEADOW`, `LEAF`
  and `MOSS` (`textures/sky.js`; `MOSS`'s `sky_moss` shows on no Aurelis card today: its rims are
  marble); the planters' leaves `LEAVES` (0.92, 0.9, 0.8); `FLOWER_TINTS` red a coral, green a pale
  yellow-olive (§6.3).

**Smaller additions.** `skCloudBand(k, sky)` (`CloudSea.js`): a bank's or a wisp's standing in the
open sky (`uSeaY` + 14 … + 60 u), its shade by day under a high sun the sky's periwinkle;
`skCloudBand(k)` is `skCloudBand(k, 0)`; since round 3, by day only (each term mixed back by
`uNight`), the shade × (1.06, 1, 0.92) — the painting's shade a rose-lavender, the sky's light had
left it lilac-blue —, the shade band (2) × 1.37 (1.25) and the dark shade (1) × 0.92 (0.8), the lit
tops held at a luminance of 0.95 (1.0). `installSkyKit` returns the installed table.
`make-aurelis.mjs`'s `coverage()` requires every tree kind `ownedBy('skycity', 'treeKinds')` and the
lawns' textures; its `planIssues()` reports a tree of any other kind. Round 3's textures (§2, §4.6):
`ROCK`, `ROCK_COOL` and `ROCK_WARM` re-tinted at about the same luminance in linear light — indices
≤ 3 × (0.93, 1.10, 0.95), ≥ 6 × (0.96, 1.0, 1.06), a blend between — against the rose-lavender
bounce from below, which lit the undersides' shade a magenta; the floors' darker slabs warm rose
(`FLOOR_ROSE`, the greige, `FLOOR_WARM`'s darks), the paving's clouds and veins deeper; the cypress
card's sunlit edge two texels one step up and `CYPRESS_CARD` 3–6 `#3b3311` `#5b4f22` `#a88f46`
`#dcc26a`.

### 13.4 The invariants it kept

- **Every other level unchanged.** Emberfall's fingerprint (57 programs, 233 draw calls, 336,532
  triangles, 12 lights) identical to `0654786`'s, and its frozen frames at 10 h (twice), 17.2, 21.5
  and 6.5 h, the west side and rain within 1–2 LSB of a `0654786` export (0 pixels over 2; one run's
  own noise ≤ 1 LSB); Cinderwatch 63 programs, 172 draw calls, 611,914 triangles; no `SkyKitParts`,
  `Sheen` or `FloorReflections` chunk fetched on either; the eight other generators' `--check`
  byte-identical; the thaw valley's trees `0654786`'s again (a census: 32 trees of 13 kinds, the
  same FNV hash `ca578cb8`; 62 programs at load = after; no sky chunk). The gates: PostFX with no
  stage takes the old path; `lighting.haze` null and `shadowRadius.day` 2.5 unless a sky level showed
  them; `Water.js` untouched (the pools reflect through the stage's own mask draw); GroundDetail's
  lists and draws as before without a sky lawn; the shared tree kinds and grasses unchanged.
  **After round 3** (its final QA, 2026-10-29): Emberfall's fingerprint as before (57 / 233 /
  336,532 / 12, every stats field as round 2's) and its frozen frames against a `git archive`
  export of `fff2eb6` within 1 LSB (0 pixels over 2) at 10 h twice, 21.5, 6.5 h, the west side and
  an instant rain — outside two run noises that two runs of the same export share (a box at golden
  hour, max 41 between them; the rain step of the frozen-frame script, not kept in the repository,
  which depends on the weather's blend in its unfrozen 200 ms) —; its output stage 0.221 / 0.222 ms in both trees; Cinderwatch 63 / 172 /
  611,914 / 12; the eight other generators' `--check` byte-identical; the thaw valley 62 = 62, its
  trees the same census (`ca578cb8`). The new gates: `highlightsWarm` 0 (the grade bit for bit),
  `weather.levelFill` / `levelRain` null off a sky level and under `?look=cinematic`, the cloud
  bands' day factors mixed back by night (`uNight`).
- **Aurelis.** Programs at load = programs after the tour, 66 = 66 (the title tour too;
  `?look=cinematic` 70 = 70) — round 3 added none (its changes are code and uniforms of the existing
  programs: no new key, define or variant); every vista and the title ≤ 300 scene
  draw calls (297 at most; round 3's draw calls identical to round 2's in every view); the 12 pooled
  lamps + the 4 parked VFX lights, no light added; the canvas's alpha 255 on every path tried
  (§13.5); 0 NaN, Inf or negative values (and none ≥ 64) in the stage's targets.
- `npm run typecheck` 0 errors in both programs; every harness run `--strict`; seeded randomness
  only (the stage has none); level data through `isOwnKey` / `ownValue` / `includes`; LF endings;
  `node tools/make-aurelis.mjs --check` byte-identical; `npm run build` and `npm run docs:check`
  pass; `--dist --base=project` on Aurelis strict-clean (66 programs, the stage on).

### 13.5 The numbers

Measured on 2026-10-29 at 1600 × 900 on the GTX 1060 (the dev server, `--strict`), by round 3's
final QA unless a line says otherwise. *HEAD* is `0654786` (the look pass's end), *round 2*
`fff2eb6` (its commit), *round 1* the first round's tree; where a line compares them, the copies ran
in the same batch of runs.

**Programs.** Aurelis 66 at load = 66 after the standard tour (the vistas, the plain spots, the
establishing views, 17.3 / 17.4 / 21.5 / 19.25 / 20.05 / 6.5 h, rain and clear again) and 66 = 66
after the title tour (the glide, 22 spots, three hours); `?look=cinematic` 70 = 70 (HEAD 59 and 63;
round 1 64 and 68). The pass's +7: the sheen's 4 and the stage's 3 — round 2's +2 over round 1 the
sheen's metal / stone split and the pools' mask; round 3 added none. The debug paths (PostFX off,
the DOF and stage debug views, the ID passes) compile variants of their own: 96 (round 2 97, round 1
94). Emberfall 57, Cinderwatch 63, the thaw valley 62, the textures sandbox 25, the props gallery's
cathedral front 35 (a `fff2eb6` export reads 35 in the same batch: round 2's 33 was timing).

**Scene draw calls** (shadow pass included; 10 h unless the row says; + 1 where the water shows;
round 3's are round 2's in every view):

| View | Calls | View | Calls |
| --- | --- | --- | --- |
| the south-west establishing view | 297 | the Grand Viaduct (the QA's view) | 272 |
| the title (its drift 295) | 296 | the west side (all in shade) | 268 |
| the south establishing view | 294 | the Grand Viaduct, its middle | 266 |
| the Arrival at dawn | 293 | the Court of Radiance | 207 |
| settled at the spawn; the Arrival | 292 | the cathedral's front | 174 |
| the Pendant Lookout | 288 | the Gardens' plain camera (18, 57) | 120 |
| Captain Ewan's lookout | 283 | a plain spot (108, 56) | 106 |
| the Morning Span; dusk | 280 | golden hour: the viaduct, the front | 275–276, 176 |
| a plain spot (40, 100) | 279 | night: the viaduct, the Court, the front | 267, 208, 178 |
| the Grand Viaduct, its south end | 278 | rain: the viaduct, the Court | 275, 212 |
| blue hour; dawn at the viaduct | 273; 272 | the title tour's 22 spots | 81–293 |

Only the QA's own golden-hour establishing framing (not a vista or the title) reads 304 (HEAD 305).

**GPU.** The sheen measured by stripping its code from its programs (recompiled programs, never
uniform toggles), time frozen, the governor off, render scale 1, `timingsMin`; the views V the Grand
Viaduct, C the Court, P the plain spot (108, 56), L the Court at eye level, T the Arrival, N the
viaduct at night. Under the harness's own 60 fps load the GTX 1060 runs at 1.1–1.6 GHz; with an
extra render a frame it holds its boost clock (≈ 1.92 GHz) and every pass reads ≈ 1.8 × faster
(TESTING_AND_VERIFICATION §8.2.3). Round 3, round 2 in brackets:

| ms | V | C | P | L | T | N |
| --- | --- | --- | --- | --- | --- | --- |
| the sheen, boost clock | 0.30 (0.27) | 0.30 (0.28) | — (≈ 0.18–0.26) | 0.31 (0.32) | 0.38\* (0.34) | 0.33\* (0.29) |
| the sheen, the harness's clock | 0.61 (0.56) | 0.65 (0.57) | 0.64 (0.41) | 0.78 (0.56) | 0.74 (0.54) | 0.53 (—) |
| the stage `reflect`, boost clock | 0.32 (0.32) | 0.40 (0.39) | 0.65 (0.55) | 0.48 (0.45) | 0.36 (0.34) | 0.33 (0.32) |
| the stage, the harness's clock | 0.46 (0.43) | 0.62 (0.53) | 1.08 (0.66) | 0.74 (0.54) | 0.51 (0.39) | 0.40 (0.41) |
| the frame, boost clock | 5.12 (5.08) | 5.10 (5.06) | 4.65 (4.56) | 5.27 (5.21) | 5.30 (5.25) | 5.29 (5.25) |

\* MATERIAL's measurement: at the boost clock the final QA's scene timer settled in one of two states
(± 0.3–0.5 ms) whenever the programs changed, so its strip A/B resolved V, C and L only (KNOWN_ISSUES
TOOL-30). Its harness-clock run sat at a median 1.25 GHz, slower than round 2's: by the stage's share
of the scene pass P's 1.08 ms would read ≈ 0.80 at round 2's clock state, and REFLECT's own
harness-clock run read the stage 0.35–0.73 ms (P 0.73).

The sheen is 10–11 % of the scene pass at the boost clock (round 1 51–89 %); its gold programs cost
0.01–0.04 ms, its stone programs 0.25–0.34 ms (the marble's lit sheen in them since round 3; in round
2's breakdown the environment ≈ 0.1, the inlay 0.05, the lobe 0.05–0.07, the mask 0.02–0.03: floors
and marble share one program, and splitting them would exceed the programs' budget). Budgets: the
sheen ≈ 0.4 (met at the boost clock where it resolves; ceiling 0.6), the stage 0.8 — the plain spot
the nearest, 0.65 at the boost clock, of which the steep boost's width test ≈ 0.05 and the far
floor's smooth reads ≈ 0.045 (REFLECT's; KNOWN_ISSUES SKY-36). Round 3's frame costs +0.09 to
+0.12 ms over round 2's at the boost clock in the same batch of runs (the output stage +0.05 — put then
on the grade's new term; since the gilding pass known as the output timer's two states, REN-15
resolved —, the stage +0.01–0.02, the scene +0.03–0.05) and −0.17 to +0.05 ms
against HEAD's (the plain spot aside: its timer settled in another state); the pools' mask ≈ 0.01
ms of the scene pass. At 1920 × 1080 (the harness's clock, the governor off): the Arrival 8.87, the
viaduct 9.22, the Court 9.14, the plain 8.59 ms a frame (round 2 9.16 / 8.98 / 8.83 / 8.12; round 1
8.9 / 9.3 / 9.4 / 9.8), the title 8.76 ms with the governor on, the stage 0.53–1.21 (round 2
0.49–0.92). The other stages at the boost clock: DOF 1.14–1.21, bloom 0.27–0.29, output 0.21–0.23
ms (round 2's 0.17–0.18 in the same batch; Emberfall's 0.22 in both trees).

**Against the painting.** The whole frame's distance from the painting's luma distribution (EMD:
the sum over 256 one-unit bins of |CDF(frame) − CDF(painting)| on the Rec.601 luma), its mean
luminance, the share at L ≥ 245 and the mean saturation (the painting 0 / 185.1 / 12.0 % / 0.241),
HEAD → round 2 → round 3, the resolution governor running as the game runs it (the same render
scales per view as round 2's runs):

| View | EMD | mean L | L ≥ 245 | saturation |
| --- | --- | --- | --- | --- |
| the Grand Viaduct (no DOF) | 9.95 → 5.34 → **5.19** | 194.0 → 189.8 → 189.9 | 8.9 → 9.2 → 10.8 % | .210 → .214 → .213 |
| the cathedral's front | 9.92 → 8.68 → **8.34** | 193.4 → 192.4 → 192.5 | 5.9 → 6.0 → 7.7 % | .183 → .178 → .177 |
| the Court | 10.73 → 9.41 → **9.18** | 194.5 → 192.9 → 193.1 | 7.3 → 5.2 → 6.8 % | .182 → .179 → .179 |
| the title (no UI) | 11.72 → 8.02 → **7.72** | 195.1 → 191.6 → 191.7 | 7.3 → 6.5 → 7.4 % | .195 → .199 → .198 |
| play after the title | 9.95 → 5.73 → **5.06** | 192.9 → 188.9 → 188.7 | 6.3 → 5.8 → 6.8 % | .197 → .199 → .198 |
| the south / south-west establishing views | 7.86 / 8.16 → 4.43 / 4.99 → **3.82 / 4.33** | 189.3 / 187.8 → 185.4 / 183.1 → 185.2 / 183.0 | | |
| a plain spot (40, 100); the Arrival | 11.28 / 11.18 → 7.64 / 7.23 → **7.06 / 6.61** | | | |
| the Gardens' plain camera (18, 57) | 8.44 → 10.46 → 10.83 | 178.2 → 174.8 → 174.8 | | |
| a plain spot (108, 56) | 24.99 → 23.06 → 24.50 | 208.5 → 206.3 → 208.3 | 2.0 → 2.1 → 5.5 % | |
| the west side (all in shade) | 27.92 → 27.33 → 28.83 | 157.2 → 157.9 → 156.3 | | |

Round 1 read 11.34 / 14.18 / 15.09 / 12.67 / 11.75 for the first five (its frame milky: §13.1), 7.45
/ 7.74 for the establishing views, 7.43 at the Gardens and 20.58 on the west side. The Aster
landing's vista 7.62 → 4.80 → 4.33, the viaduct as played (its depth of field on) 11.85 → 7.33 →
6.77, the Athenaeum 17.23 → 16.71 → 16.98, the South Lookout 25.31 → 21.79 → 21.94, the glide 1.5 s
in 7.26 → 8.66 → 8.89, the golden-hour establishing view 10.79 → 9.01 → 8.84. Green 0 % by day.

The materials' tone bands (ΔE, pooled over the viaduct, the front and the Court on exact ID passes
under the governor; HEAD → round 1 → round 2 → round 3, round 2 → round 3 at render scale 1 in
brackets): marble 7.80 → 3.18 → 2.39 → **2.13** (2.56 → 2.14), floors 9.20 → 5.75 → 2.92 → **2.85**
(3.20 → 2.79), gold 13.20 → 4.80 → 3.24 → **3.32** (2.83 → 3.13; 3.45 at round 2's exact per-view
scales), trees 25.48 → 7.56 → 4.19 → **4.02** (4.58 → 3.95), clouds 5.70 → 3.37 → 3.18 → **2.67**
(3.18 → 2.86), rock 10.27 → 7.38 → 6.98 → **4.13** (6.82 → 4.15). Their band shares' mismatch,
round 2 → round 3: marble .266 → .235, floors .269 → .253, gold .212 → .216, trees .086 → .131,
clouds .188 → .105, rock .217 → .240. In detail:

- **Gold**: hue 33.2–35.6° (the painting 35.3°), saturation .66–.86 (.749); the share at L ≥ 200
  6.0 → 3.5 % (4.3 % at render scale 1; the painting 1.1 %), below L 100 39.3 → 32.5 % (40 %). Per
  view under the governor (p50 / % below L 100, round 2 → round 3): the viaduct 113 / 37 → 112 / 36,
  the front 118 / 28 → 135 / 13, the Court 75 / 71 → 117 / 33, the play camera 97 / 52 → 103 / 46,
  the Gardens 104 / 31 → 101 / 48, the establishing views 130 / 19 → 129 / 14 and 130 / 19 → 122 /
  18, the Court at eye level 114 / 37 → 124 / 27; at render scale 1 the front 137 / 15, the Court 126
  / 28, the play camera 111 / 42 (the painting 116 / 40 %, its far cathedral 125–136 / 17–31 %). Its
  bands 0–60 … ≥ 230: 7.9 / 31.4 / 33.8 / 15.2 / 5.7 / 5.0 / 1.0 → 3.7 / 28.8 / 39.3 / 18.5 / 6.2 /
  2.9 / 0.6 % against the painting's 18.3 / 21.7 / 27.1 / 21.2 / 10.5 / 1.1 / 0: the sub-pixel
  fallback, which cured the trims' shimmer, left the far gold light and flat and took most of its
  dark end (KNOWN_ISSUES SKY-27); the band colours (78, 46, 8) … (248, 213, 142) against (65, 41, 8)
  … (250, 202, 112). Glints under the governor still ≈ 0 at the Court and the play camera (.000 /
  .003; .36 / .09 at render scale 1; the painting .137). The glowing gold's HSV saturation, round 1
  → round 2 → round 3: the viaduct .553 → .516 → .542, the play camera .614 → .554 → .590, the Court
  at eye level .591 → .588 → .628, the Court .353 → .324 → .334, the front .330 → .305 → .307 —
  there its class is mostly the halos and the rune circles, which the sheen does not patch.
- **Marble**: the share at L ≥ 240 18.4 → 24.4 % (26.8 % at render scale 1; the painting 24.7 %;
  .25 / .26 / .21 at the viaduct, the front and the Court) — the lit sheen and the stronger highlight
  lift —; 225–240 30.0 → 25.4 % (13.3 %), 175–200 8.3 → 8.1 % (23.6 %: the deficit lies in the
  sunlit marble — a sun-off split puts the shade marble, 13–24 % of it, wholly in L 120–175); the
  lit top (253, 242, 235) → (253, 245, 237) against (253, 249, 242), the shade band 150–175 (173,
  155, 160) against (179, 159, 160).
- **Floors**: the darker slabs warm rose, no longer mauve — the vistas' shade band 150–175 (174,
  155, 153) → (179, 157, 149) against (185, 157, 151), their blue / red .73–.75 (.734) —; the 150–200
  share 7.0 → 7.5 % (29 %); the luma std / mean |dx| at the viaduct, the front, the Court, the play
  camera and the Court at eye level 30.0 / 3.73, 39.8 / 3.28, 29.4 / 2.06, 32.2 / 1.53, 26.4 / 1.82
  (round 2 28.2 / 3.95, 37.0 / 3.03, 27.8 / 2.12, 31.4 / 1.49, 24.5 / 1.79; the painting 40.8 / 8.5);
  the play camera's floor at L ≥ 240 .276 → .313 (the painting .261: KNOWN_ISSUES SKY-35). The
  reflections (debug view 1, on the exact floor eroded 2 px, nine views by day, at night, golden
  hour, dawn and in rain): speckle — floor pixels more than 40 luma off their 7 × 7 median — 3.7–11.2
  → 3.1–6.4 %, the comb (vertical over horizontal second differences) 1.03–2.02 → 0.88–1.37; the
  play camera's darkest mirror images stronger (the on / off ratio's p1 0.662 → 0.578, p5 0.887 →
  0.859; the vistas' p1 0.57–0.60, the painting's dark-robe reflection ≈ 0.67). The pools mirror the
  city (`poolStrength` 1 against 0 changes 783–27,171 water pixels a view) and nothing else: 0
  pixels outside the water in eight views by day and night, max 1 LSB (round 2: 185–9,765).
- **Plants**: hue p50 42.9–45.0° (45.5°), saturation .82–.87 (.88; the tree-heavy front .820), the
  cypresses' lit share (L ≥ 120) 13.9 % pooled (17.6 % at render scale 1; the painting 14.1 %), their
  darkest band (25, 18, 6) → (24, 17, 6) against (19, 15, 2); the mismatch up as the 80–120 band holds
  15.6 % against 7.2 % (minification averages the bright tufts and the dark body); green 0.0 % of
  every daytime frame.
- **Clouds**: the shares of their five bands 2.8 / 22.8 / 14.9 / 19.9 / 39.6 → 2.5 / 11.3 / 25.4 /
  21.0 / 39.9 % against the painting's 5.8 / 13.9 / 25.1 / 25.6 / 29.7.
- **Rock**: the hue fixed — its darkest band (76, 56, 71) → (72, 58, 69) against (68, 67, 64), its
  top (236, 209, 208) → (232, 211, 216) against (224, 216, 223) —, but darker than the painting's
  (18.5 % under L 80 against 5.9 %, 4.4 % over 200 against 23.3 %), so its shares' mismatch rose.
- **Hours** (p95, HEAD → round 2 → round 3): golden hour at the viaduct 232.5 → 234.0 → 234.7, at the
  front 229.6 → 229.5 → 230.1, dawn 226.3 → 227.4 → 229.0, dusk 165.3 → 161.6 → 162.1, blue hour
  115.4 → 110.6 → 111.1; the nights' mean luminance 63.2 / 68.7 / 69.3 → 63.3 / 68.9 / 69.4
  (viaduct / Court / front). Rain, round 1 → round 2 → round 3: the viaduct's mean 167.8 → 153.7 →
  166.4 (p95 209.3 → 204.3 → 211.0, EMD 20.9 → 31.9 → 21.4), the Court's 160.8 → 147.4 → 158.3 (EMD
  25.1 → 37.7 → 27.3) — the veil back.

**Motion** (one-frame luma spikes over 20 per Mpx per frame on real key walks of 44 frames, each
frame drawn with everything on, with the sheen and the stage off and with the stage off; round 2's
walks and crops, in drawing-buffer pixels — at a reduced render scale another, partly empty part of
the screen —, and the same walks with the crops scaled to the render scale; round 2 in brackets;
the walk scripts are not kept in the repository):

| Walk | everything against off: under the governor | at render scale 1 | the stage alone at scale 1 | at a forced 0.7, scaled crops: everything / the stage |
| --- | --- | --- | --- | --- |
| the Court at eye level | −14.5 % (−12.0) | −14.4 % (−11.7) | −3.4 % (−1.9) | −14.7 / −1.2 % |
| the Grand Viaduct | +3.0 % (+8.4) | +5.6 % (+14.7) | 0.0 % (+1.1) | +10.0 – +11.7 / +0.2 – +0.3 % |
| the plain | −4.4 % (−12.8) | −1.2 % (−8.2) | −1.1 % (0.0) | −3.0 / −0.7 % |
| the front façade | +6.7 % (+37.1) | −4.8 % (+5.8) | 0.0 % (−0.1) | +7.5 / 0.0 % |
| the Court at night | −2.5 % (−1.6) | −10.4 % (−6.1) | +1.5 % (+5.9) | +5.7 – +6.5 / +7.6 – +8.5 % |

The front façade at forced render scales (round 2's script, everything against off): 0.7 +5.7–6.0 %
(round 2 +33.6–37.3), 0.85 +13.3–14.4 % on round 2's crop — the portal's window frames and the right
spire's ornaments — and +6.7–6.8 % on the scaled one (round 2 +21.8), 1.0 −5.0 to −5.8 % (+4.7); the
stage's share −0.1–0.0 throughout. The Court at night, the stage alone at a threshold of 12: +4.7 %
at scale 1 (round 2 +9.9), +8.6–8.9 % at 0.7 (the lamp posts' reflections stepping on the floor).
The cypresses (PLANTS' walks, every frame drawn with round 3's, round 2's and round 1's cypress
textures): inside the cypress mask −2.5 to −8.9 % against round 2's on the eye-level Court and the
Gardens, +3.4–3.9 % on the Court; PLANTS' fixed-step walks at the game's own step (0.061 u a frame,
half the real walks'): −9 to −23 %.

**The canvas's alpha** (the drawing buffer read right after real frames): 255 everywhere — play,
`postfx.settings.enabled = false` with the stage still set, the DOF, the bloom and the grade off, the
stage's four debug views, the CoC view, photo mode, night, golden hour with rain, the title and its
glide, `?look=cinematic` and the editor's preview —, and no green pixel in 20 screenshots over a
pure green page. The scene target's alpha, read before the stage's render on 17 frames: the pool
flag on 8,810–66,262 pixels a view, all on the water (0–89 outside the ID pass's water dilated 3 px:
MSAA-blended water between balusters and along a fall's lip); the stage's targets hold no NaN, Inf,
negative value or value ≥ 64 in nine views.

**The bundle and the load**: §7 (the game chunk 371.15 kB; game.html's static JavaScript 1735.18 kB,
38.79 kB over; the chunks `SkyKitParts` 241.35 kB, `Sheen` 37.35 kB, `FloorReflections` 23.13 kB;
load 5.18–5.67 s in 13 runs, 5.19 s against 4.85 s for a `0654786` export and 5.11 s for `fff2eb6`'s
in the same batch of runs).

### 13.6 What is still open

Recorded in [KNOWN_ISSUES](../ai/KNOWN_ISSUES.md#the-sky-city--aurelis) (round 3 resolved
[SKY-24](../ai/KNOWN_ISSUES.md#resolved-2026-10-29), additive glows and motes read as pools): the
scene alpha as a trap for any new effect (SKY-25); the front façade's gold trims still flickering at
render scale 0.85 on round 2's crop and the viaduct's piping at 0.7 (SKY-26); the gold's tone by
view — its far trims light and flat, its dark end thin, its glints gone under the governor
(SKY-27); the floors' fine contrast and the play camera's mirror (SKY-28); the reflections'
screen-space limits and, at the governor's 0.7, the night Court's lamp streaks stepping (SKY-29);
the pools' reflectivity copying Water.js's formula (SKY-30); the hue mask turning a saturated warm
texel metal (SKY-31); the tone passes' residuals — the front's and the Court's mean luminance and
saturation, the marble's 175–200 band, the Gardens' plain frame and the all-shade west side farther
from the painting, the glowing gold at the Court and the front, the rock darker than the painting's
(SKY-32); the cypresses' flutter and darkest band (SKY-33); the sheen's simplifications (SKY-34);
the play camera's whites over the painting's (SKY-35); the stage's cost at the play camera (SKY-36);
the grade's new term, which runs on every pixel (REN-15); and the measurement traps (TOOL-30,
TOOL-31). The resolution governor falling to its floor in the harness (REN-14) was fixed on
2026-10-30 by a commit of its own ([GAME.md §11.2](../architecture/GAME.md#112-resolutiongovernor)):
on a quiet GPU every view now renders at scale 1, so "under the governor" in the numbers above
means the old governor's 0.7–0.9, and 0.7 is now the overloaded GPU's case.

*Since the gilding pass* (§14.6): SKY-20's gold and REN-15 are resolved
([Resolved (2026-11-05)](../ai/KNOWN_ISSUES.md#resolved-2026-11-05)); SKY-01 – SKY-03, SKY-13,
SKY-20 (what stays of it), SKY-22, SKY-25 – SKY-27, SKY-29, SKY-31, SKY-32, SKY-34 – SKY-36,
EVM-18 and TOOL-30 carry its numbers, and SKY-37 – SKY-45 are new.

## 14. The gilding pass

*2026-11-04 – 05*, on `523da2d` (the resolution governor's fix, made first and committed on its own,
so that the gold is judged at full resolution:
[GAME.md §11.2](../architecture/GAME.md#112-resolutiongovernor)).
The brief: better marble and gold — a metallic sheen on the gold, reflective floors, marble with
the painting's feel —, with a GPU budget of 2–3 ms allowed if the gold's and the marble's material
and sheen could be improved significantly; and, required, more gold: the painting has more gold
surface and edges. Of the widths offered for the new gold outlines the bold one was chosen (window,
arch and gable outlines of about 0.18–0.2 u, set part by part); a warm cream glow on the marble
beside the gold was to be tried and kept if it passed its gates. A read-only study and a critic
planned it: about twice the gold, where the painting has it — outlines, cornices, caps, rims, ribs —, in lines wide enough to
hold, shaded as bright polished amber mouldings, with the marble crisp and warm beside it and
everything drawn at full resolution. Their estimate was ≈ 0.3–0.6 ms of GPU at the boost clock, not
2–3 ms: nothing heavier earned its cost. The QA measured 0.25–0.35 ms a view at the boost clock
(§14.5).

It ran by file ownership, in three parts, each measured and then committed:

1. **Part 1, the gold's geometry** (`c0a166d`). GoldTrim.js's helpers and their width prototype on
   the cathedral's front (GT); the measurement kit, one gold mask for the painting and the game, and
   `sandbox/sky_gold.js` (E0); a `git archive` export of `523da2d` with runners for the
   deterministic walks, the counts, the load and the GPU (E0M; the runners are not kept in the
   repository); the gothic gilding (B1) and the civic gilding (B2), each
   measured alone under `523da2d`'s sheen; then the merge measured against every gate (E1).
2. **Part 2, the materials** (`d02325f`). The rails' white base and the civic windows' gold
   surrounds (B2F), the polished amber gold (C) and the stage's crease and warm bounce (D), each
   measured alone against part 1; then the whole frame re-toned with them in (TONE).
3. **Part 3** (`ab9e2d7`). The bounce keyed on the gold's own mark in the scene alpha (D2) and the
   needles' pale gold ribs (R), each alone against part 2; then the merge measured (M2).

A QA then measured the whole pass alone on the GPU. Its departures from this contract are §11
63–68; its decisions and what they were chosen over are §14.1, its accepted trade-offs §14.6.

### 14.1 Why

What the materials-and-light pass left (§13.6), measured with one gold mask (below) at render
scale 1:

- **Too little gold, and too thin.** The gold was 4.3–7.9 % of the architecture at the front, the
  Court, the Court at eye level, the Grand Viaduct and the play camera (5.36 / 4.30 / 6.02 / 7.88 /
  6.86 %; the south and south-west establishing views 8.15 / 8.72, the Gardens with their gold dome
  19.95) against the painting's 15.29 %. The mid band's walls, the cathedral left out, held
  7.5–11.6 % in those five views (13.4–15.6 at the establishing views and in the Gardens) against
  21.31, and the cathedral at the painting's scale 4.69 / 4.95 % (the front, the Court) against
  7.98. The gold's median line was 2.0 px at the front and the Court (2.8–4.2 px in the other views
  but the Gardens), 29–48 % of its pixels were one-pixel lines but at the play camera and in the
  Gardens (10 and 4 %; the painting's 3–8 %), and at render scale 0.7 only 58–72 % of it still read
  as gold (the play camera 80 %, the Gardens 92).
- **The gold's tone.** It was about 3–4° yellower than the painting's (34.2–35.3° against 31.5°); round 3
  had left its far trims flat (SKY-27) and the Gardens' gold roof dark (SKY-32).
- **The marble beside the gold** was white and cold, where the painting's marble takes a cream glow
  along every gold line.

**One gold mask.** The first finding: the old gold targets measured something else. The material
class pass's gold boxes (hue 18–52°, saturation over 0.5) were 61 % plants, and the painting's
"metal arch" bands mixed its gold with the peach marble beside it (36 % saturated core, 40 % peach
marble). E0 fixed one mask and one width estimator and ran both alike on the painting and on our
frames:

- a pixel of the architecture is gold if it is a seed (hue 18–52°, HSV saturation over 0.5, value
  over 0.15), or pale gold (hue 22–44°, saturation over 0.35, value over 0.3) touching a seed (one
  step of 8-neighbour growth); integer arithmetic, the same pixel counts in the page (JavaScript) and
  offline (Python; the offline kit, which measured the painting, is not kept in the repository);
- the region: on the painting its hand-drawn map (plants, people, banners, rock, falls, halos and the
  rune left out), on ours an exact ID pass without MSAA (gold, glowing gold, marble, floors, glass,
  roofs). The ID pass only restricts the region: the gold is whatever the mask reads in the frame;
- a line's width: each gold pixel's shortest run along x, y and the two diagonals (× √2);
- the bands by pixels per unit: near ≥ 36, mid 9–36, far under 9 (ours from an exact depth pass, the
  painting's from things of known size, ± 30 %).

The painting through it: 15.29 % of the architecture (near 17.68, mid 17.00, far 3.85, the cathedral
7.98 — the far band and the cathedral are lower bounds, since their pale gold lines have the peach
marble's colour); the walls without the cathedral near 18.50 and mid 21.31 % (60 % of those mid-band
walls are one heavily gilded building, its statue wall, so the mid target asks the vistas' buildings
for that building's density: E0); median lines 9, 7 and
4.2 px (near, mid, the cathedral). Its gold's tone: p50 144.5, 14.9 % below L 100, hue 31.5°,
saturation 0.64, pale gold 14.4 %, the thin gold's (≤ 2 px) p50 150. Measured this way, the
painting's gold is brighter than the class pass said (p50 116, 40 % below L 100: §13.5): the darker
end that round 3's QA asked back (SKY-27) pointed the wrong way, and part 2 brightened the gold
instead.

**The decisions.** Geometry and tone over GPU budget: the study found nothing heavier that earned
its cost, so the pass spent its effort on where the gold is and how it is shaded — about twice the
gold where the painting has it, in lines wide enough to hold, shaded as polished amber mouldings,
the marble crisp and warm beside it — not on milliseconds (its cost: §14.5). The outlines bold, at
width classes picked per call site, never a multiplier (§14.3). The gold polished with two GGX
lobes, a rounded rim's glint allowed to bloom: the one exception to §13.3's hold of every glint at
0.7 (§14.3). The gold marking itself in the scene alpha, and the bounce keyed on the mark (§14.3).
The cathedral over the one mask's cap is a reported trade-off: the mask under-counts the painting's
pale cathedral lines, and the 1:1 sheets at matched pixels per unit show no gold lattice denser
than the painting's, so the bold outlines are not trimmed to meet the cap (§14.6).

Rejected, each with its measured reason:

- **the bounce keyed on colour**: part 2's key (pre-grade hue 34–41°, saturation 0.6–0.86) was
  tuned on part 1's gold; the polished gold reads 31–32°, so it found 7–30 % of it, and its own key
  let the bounce tint the gold it missed (the gold's hue −0.4 to −1.0°); re-tuned on part 2's gold
  (hue 27–36°) it found 42–56 % with 4–10 % false positives and still tinted the gold; the plan's
  first key (hue 24–40°) read 14–27 % of its keyed pixels as non-gold at 10 h and 36–49 % at golden
  hour (sunlit marble and floors). The mark finds 90.5–99.5 %;
- **the ribs on the mid row** (≈ +11 % one-frame flicker on the front walk at these widths; on the
  even pale row, tinted, +4.45 / +4.19 % at scale 1 / 0.7: a line's contrast with the marble sets
  its flicker far more than its width) and **part 1's first ribs** (0.1 u on every arris whose facet
  is ≥ 0.3 u, under the old sheen: +20.7 % on the front walk against `523da2d` where the gilding
  without them read +6.5 %; to the first band +10.8 %, the two front arrises alone +17.3 %);
- **the bounce at golden hour too** (the day gate opened): every golden-hour EMD worse — the golden
  establishing view 9.26 → 9.41, the golden viaduct 8.16 → 8.26, the golden front 15.50 → 16.04 —,
  the marble beside the gold being warm already under a golden sun;
- **a bounce key at ¼ resolution** (the glow spread past the marble beside the gold and cost more
  ΔE); **a stronger bounce** that met the viaduct's near-gold target (strength 1.0, gain 6: the play
  walk over its budget); **the gold's MSAA edge tinted** (the play walk +3.33 / +4.24 % against
  +0.60 / +0.35 % with it spared);
- **a crease of 0.35** (the fine contrast's target reached at V and L) at +5.5–9 % flicker; 0.2
  ships;
- **the bands' 40° profile** (the front walk +1.4 → +4.6 %, the viaduct −0.9 → +2.4 %); **0.2
  outlines on the lantern** (+3.7 points); **GT's band with a middle ring** (a 13th gold batch, the
  golden establishing framing at 306 draw calls); **strips with a constant u** (with part 1's first
  ribs the front walk read +25.1 / +40.1 % against +20.7 / +22.4 % with u along each strip: the
  sheen's sub-pixel fallback needs the texel footprint along the strip);
- **the rails' gold plinth lips** (the eye-level Court's near band 29 % against ≤ 22.2; the
  painting's balustrades stand on a white base); **the lamp posts' heads × 1.3** (not
  motion-neutral);
- **the halos and the rune circles as the glow kind** (the rune circle +4.0 / +3.8 % on the play
  walk; the halos lost saturation), **the glow kind's env 0.5** (+2.56 % on the play walk), **a
  darker sub-pixel fallback on shaded faces** (the old SKY-27 direction: +0.43 / +0.86 % on the
  front walk, toward a darker gold than the painting's), **an amber F0 alone for the hue** (it moved
  the hue 0.1°), **the plain camera's fill × 1.3** (+3.25 EMD at the plain spot (108, 56)).

### 14.2 What each package changed

| Package | Part | Files | What changed |
| --- | --- | --- | --- |
| **GT** | 1 | `src/engine/world/sky/GoldTrim.js` (new) | The gold helpers and the width classes (§14.3), proved on the cathedral's front in a copy of `523da2d`: an outline of 0.2 u reads 4 / 3 / 5 px at the front, the Court and the Court at eye level (2 at the Grand Viaduct's vista), a line of 0.12–0.13 u 2 / 2 / 3 px. A coplanar census found four overlaps (the wimperg rakes against the aisle course, the arm parapets' ends, the twin lancets' sills, the tower lancets' crowns against the arcade friezes), fixed before B1 built on it |
| **B1** | 1 | `Gothic.js`, `Cathedral.js`, `Spires.js` (and `GoldTrim.js` in this part) | Every lancet of the cathedral, its towers and the bell tower a 0.2 u gold outline over its stone surround (the lantern's and the drum's 0.09); the portal's outer archivolt 0.2; the gable rakes 0.2 (the wimpergs' 0.13); courses 0.12, parapets and the lintel 0.13, the plinth 0.10; piping, weatherings, copings, collars, eave lines and frieze bars 0.09; the cone roofs' ribs 0.10; every pinnacle's needle gilded; the needles' gilded tips × 1.8, their bands × 1.5 and every gold ring × 1.6 (at least 0.09), smooth, on the mid row; the tower lancets 0.31 / 0.29 / 0.15 u shorter, so the bold crowns stay under the arcade friezes; the porch steps' z-fighting gold nosings fixed. Dropped for the motion gate, on the front walk under `523da2d`'s sheen: ribs up the needles (+20.7 % with them, +6.5 % without), 0.2 outlines on the lantern (+3.7 points), a 40° tilt on the bands (+1.4 → +4.6 %) |
| **B2** | 1 | `Civic.js`, `Decor.js`, `Viaduct.js`, `textures/sky.js` | Gold arch trims (0.10; the gate's archivolt triple, 0.12 + 0.18 + 0.10) and door trims; the civic gables' rakes one gold path each; bands and courses × 2 (at least 0.10); the tower houses' and the domed villa's roofs always gold (the old `rng.chance` draws kept, their results unused, so every later random choice is unchanged); gold rail tops and post caps on the balustrades; the planters' and fountains' rims gold bands inside the level checks' collider copies; the statues' hems, sash, collar and circlet wider; the viaducts' archivolt band (0.28) gold, with a 0.10 extrados line and a 0.12 fascia; the marble lip's gold band on rows 8–12, every new texel fully metal under the hue mask; `GOLD_BRIGHT_V` 0.40625 (row 9's centre: 0.4375 sat on a row boundary); Civic's own `GOLD_MID_V` removed |
| **B2F** | 2 | `Civic.js`, `Decor.js`; `textures/sky.js` (`PANE_OPENINGS`) | The balustrades as the painting has them: a gold handrail over white balusters on a white base (the plinth lip and the posts' upper cap block marble again, the fillet 0.032 × the height). Every civic window framed in gold: one `goldPath` moulding up the jambs and round the pane's painted head (`PANE_OPENINGS`, which the two painters read too), clamp(w / 8 + the frame, 0.09, 0.13) wide and 0.018 proud. Every door's jambs gold; the statues' plinth band 0.08 × s and their plaque 0.5 × 0.22 s. Every sky texture paints byte for byte as in part 1. The lamp posts' heads × 1.3 were not motion-neutral and were dropped |
| **C** | 2 | `Sheen.js` (the metal) | The polished amber gold (§14.3): two GGX sun lobes in place of the Phong lobe, the rims' glints into HDR, the band profile, a brighter studio in a bluer tint (the hue 34–35° → 32°), the gold's shoulder, `INLAY_TINT`, the glow kind's env 0.75. The halos' and the rune circles' materials stay unpatched: as the glow kind the rune circle added +4.0 / +3.8 % to the play walk, and the halos lost saturation |
| **D** | 2 | `FloorReflections.js`, `GoldBounce.js` (new), the `setCity` line of `Game.js` | The marble's crease and the gold's warm bounce in the stage's composite, `setCity`, `strip`, debug views 5 and 6 (§14.3); SKY-36: the far floor's width test reads the march target through its bilinear filter, 4 fetches instead of 16. The bounce keyed on colour then (pre-grade hue 34–41°), by day only |
| **TONE** | 2 | `SkyLook.js`, `Weather.js`, the grade's gated terms in `PostFX.js` and `GradeShader.js`, `CloudSea.js`, the rock ramps of `textures/sky.js`, `MARBLE_LIT` in `Sheen.js` | The whole frame with the gilding in (§14.3): the highlight lift × 1.3 and the marble's lit sheen 0.25 → 0.35 (the gold rails and rims and the bounce had taken the marble's whites); the lift by the view (`viewLift`), the plain camera's fill 1.12, the opened view's trims taken back when it faces the sun (`shadeView`: the side view), the opened view's exposure 0.965; the clouds' lit tops 0.9, the rock ramps × 1.09; REN-15's term behind a uniform branch |
| **D2** | 3 | the mask lines of `Sheen.js`; `GoldBounce.js`; `FloorReflections.js` | The gold marks itself in the scene alpha (`GOLD_MARK`, 5) and the bounce keys on the mark; the composite spares the gold's own MSAA edge; the bounce's settings retuned (§14.3). The colour key re-tuned on part 2's gold lost on every count (its recall 42–56 % against the mark's 90.5–99.5 %, and it tinted the gold it missed); the day gate stays (opening it worsened every golden-hour EMD) |
| **R** | 3 | `Gothic.js` (`NEEDLE_RIB`, `needleRibs`); `GoldTrim.js` (`GOLD_PALE_V`, additive); the headers of `Cathedral.js` and `Spires.js` | The painting's gold edge lines up the needles' arrises, on the pale row, tapering (§14.3): 624 strips. On the mid row every rib that ran past the first band was over budget (≈ +11 % on the front walk at these widths): the flicker follows a line's contrast with the marble far more than its width |

The measurement packages built no game code: E0's `sandbox/sky_gold.js` and `.json` (in the
repository since the QA, its targets settled: §14.5); E0M's runners and exports and the measuring
scripts of E1, M2 and the QA are not kept in the repository.

### 14.3 The interfaces it added

Everything is in the sky kit's chunk (GoldTrim.js with the builders) or the floor reflections'
(GoldBounce.js with the stage), or behind a sky level's gates (`skyOf(env)`); without them, on every
other level, the old paths run.

**GoldTrim.js** ([`src/engine/world/sky/GoldTrim.js`](../../src/engine/world/sky/GoldTrim.js); the
sky builders import it). Four helpers emit gold into a `MeshBuilder` in its current transform, built
from `b.quad` with per-corner normals alone, so every trim lands in the `sky_gold` batch (no new
material, texture, program or random draw):

- `goldStrip(b, gold, a0, a1, b1, b0, n, { round, color, v, u0 })` — one quad between the long
  edges a0 → a1 and b0 → b1, facing n;
- `goldPath(b, gold, pts, { w, n, closed, edge, inner, cut0, cut1, u0, round, color, v })` — a band
  of width w outward of a polyline in a plane (n × the direction of travel: an arch traced over its
  crown), mitred at its joints, with its outer (`edge`) and inner (`inner`) edge faces if asked and
  its open ends cut along `cut0` / `cut1`;
- `goldBar(b, gold, [x, y, z], { at, rot, faces, round, color, v })` — a box trim with
  `MeshBuilder.box`'s corners and winding: a face at least twice as long as it is wide is a rim
  strip, a squarer one stays flat; `faces` false leaves a face out, an object tints it;
- `goldBand(b, gold, { x, z, y, h, r, r1, proud, segments, phase, round, color, v })` — a band round
  a shaft (a lathe's positions): its outer face at r + proud, a flat top back into the shaft (to
  r − 0.02), 8 vertices a segment (`goldRing`'s count).

The helpers share three rules:

- **Rim normals.** Each long edge's normals tilt `round`° (`GOLD_EDGE.round`, 40) toward its own
  side, in the strip's plane and square to its length, so a strip on a wall shades as a half-round
  moulding: its crown up and out, its lip down and out. Where two box faces meet at a right angle
  their normals are 10° apart (a rounded arris). No vertex moves.
- **UVs.** Every vertex reads one texel row: `GOLD_MID_V` 0.65625 (`sky_gold`'s row 5, the even mid
  gold, off a texel boundary and free of painted glints), `GOLD_GLOW_V` 0.84375 (`sky_gold_glow`'s
  row 2, an even glowing line: a needle's glowing collar) or `GOLD_PALE_V` 0.90625 (`sky_gold`'s
  row 1, the even bright gold `#f5ce78`: the ribs). u runs along the length at 16 texels a unit, so
  the normal map's relief is constant along a strip, the rim normals alone carry its profile and the
  sheen's texel footprint is the length's.
- **Widths** (`GOLD_EDGE`, frozen): `outline` 0.2 (window, arch and gable outlines and the portal's
  archivolt on the cathedral, its towers and belfries), `line` 0.13 (courses, parapets, fascias,
  string courses, bands; a course 0.14 tall holds 0.12) and `min` 0.09 (the narrowest gold edge a
  building the vistas see may have: 1.8 px at 20 px/u; the obelisks' plinth courses, 0.04 and
  0.035 u, are older plain gold the pass left as it was). They are classes the builders pick per call
  site, never a multiplier. Rails and balusters, piping, the rose window, crockets and knops keep
  their own widths.

**The builders' gold.**

- `Gothic.js`: `lancet` draws a `goldPath` outline with its edge face (new option `sillOut`, 0.06);
  `gablePanel`'s `rake` a gold band along both rakes; `goldRing` is a `goldBand` `RING_GROW` (1.6) ×
  as tall, at least `GOLD_EDGE.min`, grown about its middle or, with the option `anchor` `'top'` /
  `'foot'`, from one edge, with radial normals (`BAND_ROUND` 0: the bands' 40° tilt cost the front
  walk 3.2 points); `MID_ROW` holds a gold lathe's v on the mid row; `NEEDLE_GOLD` is `{ band: 1.5,
  tip: 1.8 }`; `EAVE_GOLD`, `CONE_RIB`, `TRACERY_GOLD` and `FRIEZE_GOLD` hold the other widths.
  `pinnacle` lost its `gild` option: every pinnacle's needle is gilded. `NEEDLE_GOLD` and
  `RING_GROW` scale the values callers pass, so these options keep their names with a new size:
  `needleSpire`'s and `turret`'s `gild` (the gilded tip 1.8 × the length asked, at most 70 % of the
  needle) and `bandH` (× 1.5), and `goldRing`'s `h` and `turret`'s `ringH` (× 1.6, at least
  `GOLD_EDGE.min`). `ringWall`'s `lancets` takes `gold` beside `frame` (the outline's width; 0.05 by
  default, the old line).
- **The ribs** (`needleRibs`, `NEEDLE_RIB` `{ k: 0.2, min: 0.09, max: 0.13, proud: 0.012, round: 40,
  tint: [1, 0.88, 0.66] }`). Every `needleSpire` lines its facets' arrises: per ring segment and
  arris one `goldStrip`, centred on the arris and facing the two facets' bisector along the slant,
  0.012 proud (a joint takes its two segments' mean, so the strips meet). It is 0.2 × the facet's
  width (2r sin(π / n)), at most 0.13, from the foot to where that width would fall under 0.09
  (1.5–1.7 px at the front's 17–19 px/u) or to the gilded tip, on `GOLD_PALE_V` tinted (1, 0.88,
  0.66): the painting's light amber lines. A needle whose foot facet is under 0.45 u (radius 0.588
  for 8 facets) has none. On Aurelis 624 strips: the west towers' needles to ≈ 0.40 of their height,
  the central needle to ≈ 0.35, 22 of the 32 turrets, the two bell towers (to ≈ 0.41) and two more of
  the level's spires (to ≈ 0.14); the slimmer turrets and the slender needles none.
  Decoration only: no collider, ≤ 0.04 u proud at a strip's edge.
- `Spires.js`: `LANCET_GOLD` (the slender spires' and the observatory's lancets a 0.10 outline over at
  least 0.03 of stone); the bell tower's lancets 0.2, its belfry arches 0.09.
- `Civic.js`: `paneOutline` and the windows' gold surrounds, the arch trims, door jambs and bands.
  `Decor.js`: `balustradeGeom` (a gold handrail top and lower cap block, a 0.032 h gold fillet, marble
  balusters, upper caps and plinth), the planters' gold rims, `shapedGoldBand` (a band that follows a
  radius function: the statues' robes). `Viaduct.js`: `EXTRADOS` (0.10), the gold archivolt band, the
  rail tops and post caps.
- **The round gold is smooth-shaded.** `Civic.js`'s `goreLathe` (the gilded domes) and `goldSpire`
  (the gold cones) carry per-vertex normals — radial at each vertex's meridian, square to the
  profile's slope (a cone's eaves' flare still a crease) —, and the gold finials (`Decor.js`
  `goldFinial`), the fountains' spouts, the viaducts' lamp posts and the pendants' collars and tips,
  `Cathedral.js`'s `finialTip`, the mullions' bosses and Gothic's gilded needle tips and pinnacle
  needles (on `MID_ROW`) are smooth lathes; the colonnettes' gold bases and capitals and the roofs'
  cresting keep their flat facets. The sheen's rim test (`METAL.rimK`, 2.5–5 rad/u) reads a dome's or
  a smooth roof's curve as under 1 rad/u and leaves it out of the rims' glints: build new round gold
  the same way.
- `textures/sky.js`: `PANE_OPENINGS` (typedef `PaneOpening` `{ cx, a, ys, yb, R }`, canvas px of a
  pane's painted opening: `sky_window` a round head, `{ 8, 6, 9, 28, R 0 }`; `sky_glass` a pointed one,
  `{ 8, 6, 10, 29, R 9.2 }`) and the marble lip's gold band on rows 8–12.

**The polished amber gold** (`Sheen.js`, the metal's programs; no program key changed):

- **Two GGX sun lobes** in place of the Phong lobe (Trowbridge–Reitz D × the height-correlated Smith
  visibility × Schlick on L·H): a coat (α 0.08) on the ramp's bright rows (the polish mask), held at
  0.7 with the key light, the lamps' sheen and the painted glints; and a body (α 0.3, weight 0.15 ×
  `spec`) on all of the gold, kneed 0.45 → 0.8 so it never blooms — the gold's polished-metal sheen
  in the sun. Every α² is widened by the pixel's footprint: 2σ² of the normal map plus
  min(½ (|∂n/∂x|² + |∂n/∂y|²), 0.18), the mesh's curvature over the pixel.
- **The rims' glints.** The coat's peaks (its luminance over `glintT` 0.5, × `profile[2]` 2.5) on a
  rim — geometry curving 2.5–5 rad per unit (`rimK`): GoldTrim's strips, bands, rims, finials and
  caps, never a dome's or a smooth roof's facets, under 1 rad/u — go into the HDR range, white-gold at
  their core, kneed from 0.6 × the cap to `lobes[3]` 2.2 (linear luminance before the exposure). That
  is over the bloom's threshold, so a polished rim's hottest few pixels may bloom (§11 64). Under
  ≈ 2 px they fade with the curvature over the pixel.
- **The band profile.** The studio × 1.4 where a rim's interpolated normal tilts up from its facet's
  (the crown, lit from above) and × 1.3 where it tilts down (the lip, lit by the bright floors and
  clouds below), on rims only and only where a band is 2.5 px or more (`band`: the tilt's change over
  the pixel). The facet's normal comes from the view position's derivatives.
- **The studio and the colour.** Its levels [0.19, 0.25, 0.06, 0.9] → [0.23, 0.36, 0.30, 0.81]
  (above, the band over the horizon, the dark band under it, below); `keep` 0.15 → 0.2; the zenith
  lift 0.9 → 1.25 (the Gardens' roof seen from above); `sunSide` 0.5 → 0.8; the sub-pixel fallback's
  studio level 0.28 → 0.32 (`sub` [1.0, 1.4, 0.45, 0.32]). The studio's tint (1, 0.95, 0.86) →
  (1, 0.9025, 1.032): the city's white with a touch more blue and less green, which moves the gold's
  hue from 34–35° to the painting's 32°. The stone's gold texels keep round 3's tint (`INLAY_TINT`
  (1, 0.95, 0.86)): the bluer one took the floors' inlay gold out of the gold mask (the play camera's
  floor gold 4.4 → 0.7 %).
- **The gold's shoulder.** Its colour, all but the rims' glints, is kneed in luminance from 0.55 toward
  0.78 (linear, before the exposure), so sunlit gold stays gold under L ≈ 230.
- **The kind `glow`** (`goldGlow`, `magicGold`): env 1.0 → 0.75 (at 0.5 the play camera's floor circle
  flickered 2.9 % more); the same lobes and profile, no rims' glints.
- **The marble's lit sheen:** `MARBLE_LIT` [0.25, 0.3, 0.9] → [0.35, 0.3, 0.9] (TONE).
- **Interfaces.** `SheenSpec` gains `lobes` ([the coat's α, the body's α, the body's weight, the rims'
  glints' cap]) and `profile` ([the crown's lift, the lip's, the rims' glints]), carried by the new
  per-material uniforms `uShH` and `uShI` (`sheenOf(m)` returns them). The stone kinds take
  `NO_LOBES` / `NO_PROFILE` (their program reads neither). `METAL` gains `lobes` [0.08, 0.3, 0.15,
  2.2], `profile` [0.4, 0.3, 2.5], `shoulder` [0.55, 0.78], `glintT` 0.5, `rimK` [2.5, 5.0] and
  `band` [0.5, 0.65, 0.05, 0.4].

**The gold's mark** (`Sheen.js` `GOLD_MARK`, 5; D2). While `SHEEN_MASK` is on (the stage's scene
pass) the metal's programs (the gold and glow kinds, `magicGold` too: `METAL_MASK` after
`<opaque_fragment>`) and the stone's gold texels (the hue mask at ½ and over) that are not on a floor
kind's up-facing face (a lip's gold line: `shGoldMk`) write `GOLD_MARK` as the scene target's alpha.
Only opaque materials write it (three's `OPAQUE` without `PREMULTIPLIED_ALPHA`: a blended material's
alpha is its opacity). A floor's gold seam keeps the floor's `1 − k` (its k is 0: alpha 1). No
shading line and no program key changed.

**The stage's two new terms** (`FloorReflections.js`, in its full-resolution composite; D, D2):

- **The crease**: the carved marble's dark junction lines, the painting's crisp crevices. On a
  plane 1/z is linear in screen space, so its second difference over the outer taps (±r and ±2r px
  along x, y and both diagonals: 16 reads of the resolved depth) is 0 on a plane and on a step, and
  positive in a concave junction. The change of slope × z², over `to` × r × a pixel's world size,
  darkens the colour by up to `strength` (smoothstep). It skips floors and pools (by the scene alpha)
  and surfaces facing up (`upFacing` 0.7, the normal from the depth 2 px across and down: the rune
  circles' discs, steps and cornice tops, whose edges flickered). A direction whose taps leave the
  frame counts for nothing; one whose taps jump more than half of `jump` (a silhouette) fades out by
  `jump`; one that reads a convex arris sharper than `coherence` drops the crease (depth noise:
  foliage, thin posts). It fades where a pixel covers `far` u and with the floor's fog, and runs only
  inside the city's box. It has no early return (HLSL's X4000 in a prototype).
- **The gold's warm bounce** (`GoldBounce.js`, in the stage's chunk): the painting's cream glow on
  the marble beside the gold.
  - *The key* (½ resolution, the mean of each 2 × 2 block: `BOUNCE_BLOCK`) is the mark's share of a
    pixel's resolved alpha, `bnGold(a)` = clamp((a − 1) / (GOLD_MARK − 1)) × smoothstep(2.05, 2.3, a)
    × (1 − smoothstep(6.5, 8, a)), where the pixel is warm (linear red over 1.25 × blue). A pixel a
    quarter gold reads 2.0, as a statue's orb does, and a pool's MSAA edge 8.3 or more: both are left
    out. The warm test keeps out a fall over a pool and glows piled over the sky, the clouds or the
    rock, whose alphas reach 3–5. There is no colour window, no depth and no city box.
  - *The blur*: separable, 5 taps each way, σ `sigma` full-res px.
  - *The composite* multiplies a pixel that is not gold itself by mix(1, `tint`, strength × day ×
    wall × clamp(gain × the blurred key) × (1 − smoothstep(0, 0.5, own))). `own` is `bnShare(a)`, the
    pixel's own mark share: a pixel half gold or more (the gold's MSAA edge) takes no tint and a
    quarter-gold pixel half (tinted, the edge flickered as the gold moved across its pixels: the play
    walk +3.33 / +4.24 % → +0.60 / +0.35 %). Floors, pools and surfaces facing up take none; the fog
    takes it with it; only inside the city's box.
  - *By day only*: `day` = smoothstep(`sun`, the sun's largest linear channel) × smoothstep(`white`,
    its blue over its red) × (1 − the night), and the key's passes are skipped while it is 0. Under
    the golden and the red sun the marble beside the gold is warm already, and opening the gate
    worsened every golden-hour EMD.
  - Two programs (`luminati:sky-bounce-key`, `-blur`), compiled by the stage's `warmup` whatever the
    strength; two R8 ½-res targets (≈ 0.7 MB at 1600 × 900), freed by `release()`. Exports:
    `BOUNCE_BLOCK`, `GOLD_KEY_GLSL` (`bnShare`, `bnGold`) and `GoldBounce` (`constructor({ uRes })`,
    `setSize(w, h)`, `size`, `render(renderer, sceneTarget, sigma)` → the blurred key, `warmup`,
    `release`, `dispose`).
- **`REFLECT_DEFAULTS`** gains `crease` `{ strength: 0.2, r: 2, to: 1.5, jump: 0.4, far: [0.05, 0.1],
  coherence: 0.5 }`, `upFacing` 0.7 and `bounce` `{ strength: 0.9, tint: [1.0, 0.78, 0.68], gain: 5,
  sigma: 0.75, sun: [0.35, 0.75], white: [0.55, 0.85] }`; `settings` is a deep, writable copy
  (`freshSettings`). Part 2's bounce had the tint [1.12, 0.86, 0.66], σ 1.5 and the colour key's
  `hue` [34, 41], `sat` [0.6, 0.86] and `luma` [80, 175], which went with the key.
- **`setCity({ x0, x1, z0, z1, yMin })`**: the crease and the bounce only inside the city's box,
  fading out over 2 u past its sides and 4 u under yMin, so never on the cloud sea, its banks or the
  distant islands. Game calls it beside `setWater` with the TileMap's bounds ± 6 u and yMin −8.
- **`strip({ crease, bounce })`**: a measurement hook, as PostFX's timings are, never used in play.
  It compiles the composite without a term's code (the defines `FR_CREASE` / `FR_BOUNCE`: recompiled
  programs, since a uniform toggle costs as much on ANGLE / D3D11 — KNOWN_ISSUES TOOL-30) and, without
  the bounce, skips its passes; `strip()` puts both back. It adds programs while it is used.
- **Debug views** 5 (the crease: the colour's factor in grey, white for none) and 6 (the bounce: red
  the pixel's own mark share inside the city's box — a statue's orb reads 0.25 —, green the blurred
  key, blue the bounce's weight). Views 1–4 are unchanged; the terms apply only at debug 0.
- **SKY-36.** The ½-res march target is linear-filtered (`texelFetch` still reads it exactly); the
  steep boost's width test on the far floor reads it through the filter (`frLin`: one fetch where
  `frSmooth` takes four).
- **Programs**: five — the march, the composite and the bounce's key and blur, compiled by `warmup`,
  and the pools' mask, compiled with the scene.

**The scene alpha's rule, revised** (§13.3; KNOWN_ISSUES SKY-25). On a sky level, during the stage's
scene pass (`SHEEN_MASK` 1, from `beforeScene` to the start of its `render`), the HDR scene target's
alpha is:

- a floor's `1 − k` (k ≤ 0.98; a floor's gold seam has k 0, so 1);
- the gold's mark, 5;
- 1 everywhere else;
- plus 32 over the water, from the pools' mask (a pool from 9, full at 33);
- plus an additive effect's alpha² (a statue's orb over marble reads exactly 2.0; glows stacked over
  the sky, the clouds, the rock or the plants 3–5; over the gold 5 + α², at most 6.06); a
  normal-blended transparent pulls it toward 1 (a fall over a pool reads 4.84).

The stage reads 1 … 9 as "nothing reflects" in every test (`frFloorK` = clamp(1 − a), `frPool` =
clamp((a − 9) / 24), the march's `under` at a < 0.999, the composite's floor and pool weights), so
the mark reads exactly as alpha 1 there; the bounce reads `bnGold` and the composite `bnShare`.
**Nothing but the pools' mask may reach 9, and a new effect drawn over a floor or the gold keeps the
destination's alpha** (`CustomBlending`, alpha Zero / One, as `Magic.js` `screenBlendSwitch`):
otherwise it fades the mirror under it and, over the gold, the mark and the bounce beside it. One
thing changed at the gold's edge: a pixel the MSAA resolve blends of gold and floor reads over 1, so
it loses its sliver of floor reflection, and the crease and a quarter of the bounce reach it
(KNOWN_ISSUES SKY-38). Every path to the screen still writes alpha 1.

**The tone** (TONE; on a sky level's diorama look only):

- `SKY_POST`: `grade.highlightsTint` [0.018, 0.024, 0.033] → [0.0234, 0.0312, 0.0429] (× 1.3),
  `viewExposure.open` 0.97 → 0.965, `viewFill.plain` 1 → 1.12, and two new fields: `viewLift`
  `{ plain: 0.8, open: 1 }` (the highlight lift by the view, eased as `viewExposure`: × 1.04 at the
  plain camera, about round 3's lift) and `shadeView` [0.2, 0.7] (the cosines of the camera's forward
  against the sun's direction in the ground plane over which the opened view's exposure and fill
  trims are taken back: a view facing the sun sees the city's shade sides; every vista and the title
  face away from the 10 h sun, at −0.92 … −0.14, the west side view at +0.78).
- `Weather`: `levelShade` (`SKY_POST.shadeView`) and `levelLift` (`SKY_POST.viewLift`), null off a
  sky level and under `?look=cinematic`. Each frame `openK` = open × high × (1 − smoothstep(shadeView,
  facing)) stands in the exposure and fill trims, and `grade.highlightsLift` = 1 + ((lift.open − 1) ×
  openK + (lift.plain − 1) × shut) × day; `setWorld` resets the lift to 1.
- PostFX `settings.grade.highlightsLift` (an extra, default 1): × the highlights tint at its upload,
  only when it is not 1, so the grade is bit for bit at 1; the cinematic look never sets it.
- `GradeShader`: the warm-spare term inside `if (uHighlightsWarm > 0.0)` (no define, no program;
  bit for bit at 0: REN-15).
- `CloudSea.js` `skCloudBand`: the lit tops' day cap 0.95 → 0.9 (with the stronger lift 44 % of the
  clouds sat at L ≥ 240 against the painting's 30 %); `textures/sky.js`: the rock ramps `ROCK`,
  `ROCK_COOL`, `ROCK_WARM` × 1.09 in linear light (the rock's band mismatch .257 → .219).

### 14.4 The invariants it kept

- **Every other level unchanged** (the QA, against the `523da2d` export in the same batch of runs, the
  governor pinned at scale 1). Emberfall 57 programs, 231 draw calls and 336,592 triangles in both
  trees, Cinderwatch Pass 63 programs, 171 / 172 draw calls and 611,902 / 611,904 triangles (the
  villagers' wobble from load to load; M2 read 336,584 and 611,902 in both). The fingerprint script
  (TASK_PLAYBOOKS §16, with a first eval pinning the governor) gave the export's stats on Emberfall,
  sample-hamlet, brightwater-crossing, starfall-vale and Cinderwatch Pass in a first load (a second
  load's draw calls and triangles wobbled with the villagers, in either tree); its golden shot is not
  frozen (grain, motes, smoke, villagers), so it differs between two loads of one tree as much as
  between the trees, and the exact comparison is their frozen frames, two loads per tree: the world
  geometry hashes alike on all five, the frames at 10 h identical (sample-hamlet within 1 on 3
  pixels and Cinderwatch Pass within their own load noise), at 17.2 h within load noise. The thaw
  valley (`sandbox/thaw.html?case=valley`) keeps 62 = 62 programs and fetches no sky module but the
  static door `SkyKit.js`, Emberfall none (57); the editor fetches the sky kit and `Sheen` but
  neither `FloorReflections` nor GoldBounce.js, so it has no stage (77 programs in both trees). The
  shared engine edits are gated: PostFX's `highlightsLift` multiplies only when it is not 1;
  GradeShader's warm-spare term sits behind `if (uHighlightsWarm > 0.0)` (bit for bit at 0); Weather's
  `levelShade` and `levelLift` are null off a sky level and under `?look=cinematic`; Game's
  `setCity` line sits inside `if (skyOf(this.env))`. GoldTrim.js is in the sky kit's chunk and
  GoldBounce.js in the floor reflections': no other level fetches either.
- **Aurelis.** Programs at load = after the tour, 68 = 68 (66 before: the bounce's key and blur),
  the title tour too, `?look=cinematic` 72 = 72, all compiled at load; draw calls −2 to +2 per QA
  view (§14.5); the 12 pooled lamps + the 4 parked VFX lights; the canvas's alpha 255; the gold's
  mark never reaches a canvas (the switch is off outside the stage's scene pass).
- **The level's data and colliders.** No collider, walk rect, footprint, solid volume or level data
  changed: `node tools/make-aurelis.mjs --check` is byte-identical and `npm run level:check --
  aurelis` reports 0 errors and its 1 warning (17.6 % of the path tiles behind roofs). Every new
  flat trim stands ≤ 0.04 u proud (the rings and the needles' bands stand as far out as before: a
  needle's band 6 % of its radius + 0.02 at its foot, the crossing lantern's lower ring 0.05; B1,
  B2F); the planters' and fountains' gold rims stay inside the level checks'
  collider copies (`tools/lib/levelgen.mjs`: a round planter's circle w / 2 + 0.08, a fountain's
  w / 2 + 0.12, a box ± (w / 2 + 0.06)).
- **No new material, texture or random draw.** Every trim, surround and rib is in the `sky_gold` /
  `sky_gold_glow` batches; every random draw keeps its place (the roofs' `rng.chance` is kept, its
  result unused); every sky texture paints as before except the marble lip's rows 8–12 (part 1) and
  the rock ramps (part 2). `GOLD_PALE_V` is additive: a build with R's GoldTrim.js and part 2's
  Gothic.js hashes the world's geometry as part 2 does (`1d45ce9a`).
- **Determinism.** No `Math.random`; the crease and the bounce are spatial only (nothing is carried
  from one frame to the next).
- `npm run typecheck` 0 errors in both programs and `npm run governor:test` 48 of 48; every run
  `--strict`; LF endings. The QA also ran `sandbox/vista.json` and `sky_textures.json` (25 programs,
  no shader error), `sky_props.html` in both trees (the cathedral at 10 h and 21 h, a pavilion, a
  villa, a floating isle, the viaduct: twelve runs), `sky_world.html` and
  `game_levels.html?case=everything` (only the case's deliberate warning, as at `523da2d`),
  `sandbox/governor.json` at 1600 × 900 (every standard view at scale 1) and, after `npm run build`,
  `--dist --base=project` on Aurelis (68 programs, the stage on, every chunk from `/project/assets/`):
  all clean.

### 14.5 The numbers

Measured at 1600 × 900 on the GTX 1060 on the dev server, `--strict`, at 10 h, with the resolution
governor pinned (`resolution.enabled = false`, render scale 1, or 0.7 where a line says so:
KNOWN_ISSUES TOOL-30), against a `git archive` export of `523da2d` (HEAD) run in the same batch.
Part 3's (`ab9e2d7`) merged numbers are M2's unless a line names the QA, which then measured the
whole pass again alone on the GPU (2026-11-05): its own capture gave every one of the 145 cells of
E0's gates M2's status (103 pass, 38 fail, 4 not applicable), its walks repeated M2's within
0.004 %, and the GPU milliseconds, the 0.85 and real-key night walks, the 0.7 metrics, load, memory
and the bundle below are its own — M2's GPU job (one per tree and clock state) was an estimate; the
deterministic night walk is the lead's. The standard views: V the Grand Viaduct's vista
(from (64, 84)), F the cathedral's front (64, 38), C the Court (64, 52), P a plain spot (108, 56),
G the Gardens' plain camera (18, 57), S and E the south and south-west establishing views (from
(64, 104)), L the Court at eye level (from (64, 57)), T the Arrival Terrace (64, 107); the title is
the title's own framing.

**The gold's share** (the one mask, % of the architecture; the painting's through the same mask):

| Set | HEAD | part 1 | part 3 | the painting · the target |
| --- | --- | --- | --- | --- |
| the whole frame, F / C / L / V | 5.36 / 4.30 / 6.02 / 7.88 | 12.13 / 10.43 / 13.20 / 14.46 | 12.16 / 9.90 / 12.16 / 14.01 (the QA) | 15.29 |
| the mid band's walls without the cathedral (midW), F / C / L | 7.73 / 7.51 / 8.70 | 16.74 / 17.48 / 15.92 | 14.95 / 15.36 / 14.41 | 21.31 · ≥ 17.0 |
| midW, V / S / E | 11.59 / 13.52 / 15.55 | 20.31 / 20.49 / 22.97 | 19.71 / 19.78 / 22.42 | 21.31 · 17.0–25.6 |
| the cathedral at the painting's scale (cathedral13), F / C | 4.69 / 4.95 | 11.54 / 12.96 | 12.49 / 13.65 | 7.98 · the cap |
| the near band's walls, L / P | 12.82 / 11.04 | 29.05 / 20.54 | 24.82 / 17.61 | 18.50 · 14.8–22.2 |
| the seed census (the one mask's seed test alone, without its pale growth, over the exact ID pass's architecture), the mean of the 8 standard views / of their non-floor part | 7.40 / 11.39 | 12.18 / 18.79 | 11.40 / 17.46 | — · ≥ 13 / ≥ 19 |

By the exact ID pass the gold material's share of the architecture grew × 1.82 at the front, × 1.88
at the Court, × 1.99 at the Court at eye level, × 1.66 at the Grand Viaduct's vista and × 1.86 at the
play camera in part 1 (E1). Part 2 took some of the mid band back: the rails' plinth lips and the
posts' upper caps went back to marble, as the painting's balustrades have them (B2F: midW −1.3 to
−2.1 at F, C and L, which the window surrounds, mostly in other views, did not make up), and the
polished gold's colour reads a little less gold through the mask (C: midW ≈ −0.4); its colour-key
bounce had tinted the gold and made the mask count more of it (at the front +0.58 of the frame,
+0.41 of midW, −2.3 points of one-pixel lines), which part 3's mark-keyed bounce took away, and
part 3's ribs added +0.46 at the front (+1.07 of cathedral13). By
element (V / F / C / L): the outlines 1.21 / 1.16 / 0.71 / 1.06 at HEAD and 3.11 / 3.91 / 2.73 /
3.17 % after part 3 (the target ≥ 4.8; the painting's 8.05), the ribs alone 0.06 / 0.49 / 0.26 /
0.15; after part 2 the cornices, caps and lips 2.73 / 2.59 / 2.57 / 4.64, the bands 2.16 / 2.60 /
2.18 / 1.64, the ornaments 1.33 / 0.87 / 0.77 / 0.81 (part 3 within ± 0.13).

The QA's capture read the part-3 column within 0.04 point of M2's (midW F / C / L 14.95 / 15.36 /
14.40, cathedral13 12.50 / 13.64, the near band L / P 24.84 / 17.63, the seed census 11.39 / 17.46) and, over
the whole architecture against HEAD, V 7.88 → 14.01, F 5.35 → 12.16, C 4.30 → 9.90, L 6.02 → 12.16,
S 8.15 → 12.61, E 8.71 → 13.13 and P 6.86 → 9.48 % (× 1.4–2.3: the more gold surface and
edges the brief required), the Gardens, a gold dome close up, 19.95 → 22.75 %. Its elements after
part 3 (the ribs filed as outlines; V / F / C / L): the cornices, caps and lips 2.73 / 2.58 / 2.52 / 4.67 % (2.1–3.3
aimed at; eye level's from its near-band rails, KNOWN_ISSUES SKY-44), the bands 2.04 / 2.54 / 2.14 /
1.59 (1.5–3.0), the ornaments 1.26 / 0.84 / 0.75 / 0.77 (≥ 1.4).

**The widths** (the whole frame's gold, HEAD → part 3): the median line at the front 2.0 → 2.83 px,
the Court 2.0 → 2.0, the Court at eye level 2.83 → 4.0, the Grand Viaduct 2.83 → 3.0; the bold
outlines' own median 4 / 3 / 5 px at F / C / L (GT's per-class pass; at least 3: bold, as chosen);
one-pixel lines F 46.7 → 27.35 %, C 48.2 → 30.97, L 30.7 → 15.57, V 29.1 → 24.01 (≤ 25 aimed at; the
painting's 3–8 %). The gold that still reads as gold at render scale 0.7, part 1: F 57.7 → 75.3 %,
C 61.3 → 74.5, L 70.2 → 84.1, V 71.8 → 77.0; part 3 (the QA: its 0.7 frames, upscaled by the
browser, against HEAD's): F 73.3, C 73.7, L 82.9, V 78.7 % (HEAD 57.8 / 61.3 / 70.3 / 71.7; 75
aimed at, reported only).

**The gold's tone** (the one mask on the walls; HEAD → part 1 → part 3; the targets from the
painting's numbers above):

- p50 V 134.9 → 138.7 → 149.5, F 138.9 → 132.6 → 146.1, C 138.7 → 135.4 → 146.9, L 128.2 → 129.3
  → 148.1, P 152.3 → 133.2 → 143.9, E 124.8 → 127.4 → 143.7 (the target 137–152);
- the hue 34.2–35.3° → 34.3–35.3° → 31.7–32.8° (31–34°); the saturation .65–.71 → .68–.70 →
  .62–.64 (≥ .60); below L 100 14–22 % (part 1) → 6.1–11.7 % (≤ 19 %);
- the pale share V 9.23, F 11.21, C 10.73, L 9.47, P 7.33, E 11.33 % (≥ 10 %); the band mismatch
  ≤ .139, but P .155 (≤ .15); the thin gold's p50 E 143.3, P 155.7 (≥ 145);
- the band profile (crown and lip against the body) reads 0–0.4 at V, F and C, whose courses are
  ≈ 2 px, under the 2.5 px the term needs; on the QA's capture the lip against the body P +6.1
  (+5 to +13 aimed at) but L 0.0 and E −4.2, the crown L +5.7, P +4.2, E +9.6 (≥ +4); highlights
  1.76–2.68 % of the ID gold at V, F, C, L and E but 0.28 % at P (0.7–3 %); sparkle at the Court at
  eye level 0.0097, at P 0.0010, at G 0.0005 (0.005–0.012; C's measure after part 2 had read eye
  level 0.0004 → 0.0100). L's and E's lips and P's highlights are accepted trade-offs, as part 2
  left them (§14.6; KNOWN_ISSUES SKY-27, SKY-40);
- at 21.5 h the gold's p50 is 100.6–194.8 (part 1's 65–187 read near-black at V, F and E), at
  17.3 h 128–159, the exact ID gold at L ≥ 230 ≤ 0.25 % at both: neither black nor white;
- the bounce never tints the gold: on the exact ID gold eroded by 1 px, the bounce off → on moves
  its p50 by 0.1–0.2, its hue by ≤ 0.02° and its saturation by ≤ 0.004 (the QA, at V, F, C, P, L,
  E, S, G and the title: ≤ 0.4, ≤ 0.04° and ≤ 0.004; part 2's colour-key bounce had moved them by
  −0.4 to −1.0° and +0.01 to +0.03).

**The marble** (V / F / C / P / L, on the official capture):

- within 2 px of the gold (saturation / warm share / luma): .160 / 29.8 % / 219.5, .169 / 32.3 /
  214.5, .165 / 29.5 / 213.8, .193 / 48.4 / 207.0, .170 / 33.5 / 218.2, and the title .181 / 36.8 /
  206.4 (the targets ≥ .14 / ≥ 20 % / 205–220; after part 2 .099–.149 / 9.7–23.7 % / 214–227, the
  title .131 / 18.0 / 214.1; HEAD's title .107 / 10.8 / 213.9);
- its whites at L ≥ 240 26.3 / 29.4 / 25.4 / 17.7 / 25.9 % (HEAD 26.4 / 29.0 / 26.0 / 17.7 / 24.8;
  the gate HEAD − 1.5); ΔE 2.40 / 2.575 / 2.40 / 3.57 / 2.79 (HEAD 2.53 / 2.43 / 2.43 / 3.60 / 2.77;
  the gate HEAD + 0.15, met at F by 0.005); away from the gold the saturation .078 / .082 / .080 /
  .094 / .066 (at most HEAD + 0.02), the title .1030 against HEAD's .0806 (KNOWN_ISSUES SKY-39);
- fine contrast 6.54 / 7.20 / 7.97 / 5.36 / 6.49 (6.3–8.3; part 1 4.34–7.04, the gold rails having
  taken the white marble's edges); the QA's capture repeated these within their rounding, but for
  P's ΔE 3.49;
- at render scale 0.7 (the QA, new: its 0.7 frames, upscaled by the browser, against HEAD's at
  0.7): near the gold the saturation .194–.221 and the warm share 43–62 % pass, the luma V 207 and
  L 208 too, but F, C and P read 203 (HEAD 210 / 207 / 211; 205–220 aimed at); the whites at
  L ≥ 240 V 20.81, F 23.43, C 19.50, L 20.78 % sit 1.7–2.6 points under HEAD's (22.78 / 25.46 /
  22.13 / 22.47; the gate allows 1.5), P's 15.73 against 16.11 passes; F's ΔE 2.67 against HEAD's
  2.44 (≤ + 0.15), the others within it. At scale 1, which the governor holds on a quiet GPU, every
  one of these passes: an accepted trade-off at the governor's floor (§14.6; KNOWN_ISSUES SKY-45).

**Against the painting** (the whole frame's luma EMD on the QA tour at render scale 1, HEAD → part 3;
round 3's published figures, taken under the old governor, in brackets):

| View | EMD | View | EMD |
| --- | --- | --- | --- |
| the Grand Viaduct (no DOF) | 5.20 → **4.20** (5.19) | the south establishing view, no DOF / with it | 2.64 → 2.93 / 3.85 → 3.96 (3.82) |
| the cathedral's front | 7.99 → **6.08** (8.34) | the south-west establishing view | 3.45 → 3.92 (4.33) |
| the Court | 9.12 → **7.55** (9.18) | the west side (all in shade) | 29.63 → 26.96 |
| the title (no UI) | 7.60 → **7.42** (7.72) | the Gardens' plain camera (18, 57) | 11.43 → 9.76 |
| play after the title | 5.04 → **4.66** (5.06) | a plain spot (108, 56) | 23.94 → 22.51 |

Also a plain spot (40, 100) 6.47 → 5.76, the Arrival 6.01 → 5.13, the Aster landing 3.92 → 3.27, the
Athenaeum 16.53 → 14.47, the South Lookout 21.32 → 20.38, the viaduct with its DOF 6.83 → 5.36, and
the glide's frame at 1.5 s 8.91 → 9.45 (a moving frame, one sample). Golden hour, dusk, dawn, night
and rain are within ± 0.09 of part 2's (the bounce off by its day gate). The mean luminance, HEAD →
part 3: the front 192.34 → 190.43, the Court 193.07 → 191.45, the title 191.54 → 191.02, the viaduct
189.89 → 188.64 (≤ 190 aimed at; the painting 185.1). Part 3's bounce alone (the tour with it off)
took the front −0.50, the Court −0.52, the viaduct −0.37 and the Athenaeum −0.74, and the far views
up: est-S +0.27, est-SW +0.31, the side view +0.57 (KNOWN_ISSUES SKY-39).

The QA's own tour (the same method, both trees in one batch of runs), HEAD → part 3: the viaduct 5.20 →
4.19, the front 8.04 → 6.08, the Court 9.11 → 7.47, the title 7.69 → 7.14, play after the title
5.07 → 4.73, est-S 2.64 → 2.94 (with its DOF 3.84 → 3.96), est-SW 3.44 → 3.93, the side 29.62 →
26.96, the Gardens 11.33 → 9.79, the plain spot (108, 56) 23.91 → 22.50 — the gated views at or
under round 3's published figures (est-S with its DOF over its 3.82, where HEAD reads 3.84 at scale
1), the far views over HEAD's as above —; golden hour at the
establishing view 9.01 → 8.71, the viaduct 8.08 → 8.28, (64, 80) 8.71 → 9.11, the front 15.07 →
15.61; night 121.6 / 115.8 / 115.9 → 122.3 / 116.6 / 116.9 (the viaduct, the Court, the front); rain
21.15 → 21.42 (the viaduct) and 27.20 → 28.17 (the Court); the mean luminance at the front 192.4 →
190.4, the Court 193.1 → 191.4, the title 191.6 → 190.9.

**Motion** (the deterministic frozen-frame walk of E0M's runners — the measuring script is not
kept in the repository —: a 0.15 u teleport a frame, time frozen, the actors hidden,
one-frame luma spikes over 20 per Mpx per frame on a crop scaled to the render scale; 3 alternations,
every load the same to ≤ 0.003 %):

| Walk, scale 1 / 0.7 | HEAD | part 1 | part 2 | part 3 | part 3 − HEAD | gate |
| --- | --- | --- | --- | --- | --- | --- |
| the front | 12,821.9 / 13,157.3 | 13,053.0 / 13,856.3 | 12,226.2 / 13,351.9 | 12,559.2 / 13,506.1 | −2.05 / +2.65 % | +3 / +10 % |
| the Grand Viaduct | 16,058.3 / 16,941.0 | 16,353.5 / 17,854.2 | 15,257.8 / 16,851.1 | 14,724.3 / 16,530.7 | −8.31 / −2.42 % | +3 / +10 % |
| the play camera | 49,675.8 / 51,774.4 | 50,087.1 / 52,319.6 | 50,610.2 / 52,148.9 | 50,763.9 / 52,408.2 | +2.19 / +1.22 % | +5 / +8 % |

Each term alone (front / viaduct / play; scale 1, then 0.7):

- the gilding (part 1 against HEAD): +1.80 / +1.84 / +0.83 %; +5.31 / +5.39 / +1.05 %;
- C's sheen (against part 1): −5.62 / −6.44 / +1.05 %; −2.88 / −5.68 / +0.94 % — the brighter
  studio is the payback (alone −6.75 / −11.45 / −2.56 % at 1), the sun-side contrast the cost
  (+2.68 / +1.36 / +2.49 %); the HDR rims' glints alone +0.18 / +0.58 / +0.18 %;
- the crease alone (on part 1): +0.77 / +1.58 / +0.63 %; +0.31 / +0.32 / +0.62 %; on part 3 (the
  QA, on against off in the page) +0.56 / +0.99 / +1.06 %; +0.37 / +0.53 / +0.84 %;
- the bounce alone (on against off, part 3): −2.56 / −5.53 / +1.21 %; −3.47 / −3.46 / +1.29 %;
- the ribs (against part 2): +4.45 / +0.01 / 0.00 %; +4.19 / −0.02 / 0.00 %.

The QA re-ran the walks against HEAD (one load each: the table's figures within 0.004 %) and added
two:

- the front walk at render scale 0.85 (SKY-26; 3 alternations, every load the same): 13,011.1 →
  13,027.3, +0.12 % (at a spike threshold of 12 +8.2 %), the gold's share of its flicker 37.1 →
  49.9 %;
- round 3's real-key night Court streak walk at 0.7 (21.5 h, the camera 3.4–4.2 u a walk, a crop
  scaled to the render scale; 3 loads × 2 walks a tree, alternated): the stage's own share of the
  one-frame flicker (the stage on against off, on the same frames) HEAD +6.75 % (+4.8 … +8.4), part
  3 +9.81 % (+8.1 … +11.6), against the ≤ +3 % aimed at, which neither tree meets (round 3 read
  +7.6–8.5 %; the bounce is off by its day gate); everything on against the sheen and the stage off
  +4.90 % (HEAD +2.77). The QA put ≈ +3 points of the difference on the crease; the walk below
  withdrew that.

The lead then ran the stage package's (D's) deterministic night Court walk on the same frozen
frames — the Court at eye level at 21.5 h from (64, 62), framed yaw 0, pitch 7, distance 22, fov 46,
lift 3, 46 frames of 0.15 u toward −z, the crop 480, 560, 640 × 300 scaled to the render scale, every
frame read again with the stage off — on part 3 and HEAD in one batch of runs, alone on the GPU, `--strict`
clean, after a warm-up walk (two repeats read the same):

| One-frame spikes per Mpx per frame | scale 1 | scale 0.7 |
| --- | --- | --- |
| HEAD, everything on | 32,494.7 | 33,872.5 |
| part 3, everything on | 30,800.8 (−5.21 %) | 33,578.8 (−0.87 %) |
| HEAD without the stage | 32,781.4 | 33,734.8 |
| part 3 without the stage | 29,585.5 (−9.75 %) | 30,750.7 (−8.85 %) |
| the stage's own share, HEAD | −0.87 % | +0.41 % |
| the stage's own share, part 3 | +4.11 % | +9.20 % |
| part 3, the crease off (the same load) | 30,602.9 | 33,278.7 |
| the crease's own share (on against off) | +0.65 % | +0.90 % |
| the crease at half strength (0.1) against off | +0.26 % | +0.38 % |

The gilded city flickers less at night than HEAD on this walk, inside the gate on the whole flicker
(HEAD + 3 % at 1, + 10 % at 0.7, as at the front and the viaduct). The stage's share is larger
because the image under it is steadier while the stage reflects the added gold — not the crease,
whose own share is under 1 % (each term ≤ +3 %) (KNOWN_ISSUES SKY-29, SKY-37).

**Counts.** Programs 68 at load = 68 after the QA's standard tour (§13.5's views and hours, rain and
clear again) and after the title tour (HEAD 66);
`?look=cinematic` 72 = 72 (70); 16 point lights. Draw calls: part 1 moved them −1 to +3 against HEAD
and part 2's surrounds −1 to +1, and part 3's equal part 2's in every QA view (M2). On the QA's own
tours part 3 reads −2 to +2 against HEAD (the Court −2 at 10 h, at night and in rain, the plain
spot (108, 56) +2) and the title tour 0 to +1: the south-west establishing view 297, the title 296
(its drift 295; M2 read 295), every view of the title tour ≤ 296, all as at HEAD; only the QA's own
golden-hour establishing framing reads 304 (= HEAD). Triangles: part 1 +0.26 % at the title
(1,322,428 → 1,325,810); the ribs +2,496 (+1,248 in the gold batch and +1,248 in the shadow casters,
the batches' mesh counts unchanged); the whole pass +0.43 % at the title (→ 1,328,094) and +0.39 to
+1.32 % in the QA tour's views, but for the Court's −2.2 % (with its two calls fewer). The canvas's
alpha 255.

**GPU** (the QA, alone on the GPU: `timingsMin` — each PostFX stage's minimum over a window, the
stages summed —, time frozen, the actors hidden, render scale 1; the GTX 1060 held at its boost
clock, 1911–1936 MHz, by two extra post renders a frame; three runs alternating the trees'
order — HEAD → part 1 → part 3, part 3 → part 1 → HEAD, part 1 → HEAD → part 3 —, `nvidia-smi`
logged beside each; the medians of the three; part 1 is a `c0a166d` export, so the geometry's cost
and the materials' come apart):

| ms | the title | V | F | C | P | L | T |
| --- | --- | --- | --- | --- | --- | --- | --- |
| the frame, HEAD | 5.002 | 5.007 | 4.755 | 4.955 | 4.512 | 5.208 | 5.161 |
| the frame, part 1 | 5.032 | 5.082 | 4.832 | 4.997 | 4.671 | 5.303 | 5.214 |
| the frame, part 3 | 5.295 | 5.286 | 5.054 | 5.270 | 4.763 | 5.559 | 5.468 |
| part 3 − HEAD | +0.293 | +0.279 | +0.299 | +0.315 | +0.251 | +0.351 | +0.307 |
| part 3 − HEAD in each hold | +0.22 … +0.35 | +0.25 … +0.37 | +0.28 … +0.32 | +0.31 … +0.36 | +0.18 … +0.27 | +0.33 … +0.35 | +0.28 … +0.35 |
| the stage `reflect`, HEAD → part 3 | 0.331 → 0.514 | 0.324 → 0.521 | 0.364 → 0.584 | 0.404 → 0.624 | 0.645 → 0.783 | 0.478 → 0.712 | 0.357 → 0.553 |

The geometry (part 1 − HEAD) +0.030 / +0.075 / +0.077 / +0.042 / +0.159 / +0.095 / +0.053 ms, the
materials (part 3 − part 1) +0.263 / +0.204 / +0.222 / +0.273 / +0.092 / +0.256 / +0.254 (the title,
V, F, C, P, L, T). By stage, part 3 − HEAD: the scene +0.03 … +0.08, `reflect` +0.14 … +0.23, the
DOF ≤ +0.012 but P +0.075, bloom ≤ +0.007, the output ≤ +0.003 (GradeShader's output stage
0.17–0.18 ms in both trees: REN-15's +0.05 was the timer's state, not the term). The largest frame
5.601 ms (L, the first hold;
≤ 6.0 aimed at); the gilding's added time ≤ 0.37 ms in every hold (≤ 0.7 aimed at).

The scene timer's two states (KNOWN_ISSUES TOOL-30) at P: all nine readings of the alternations
(HEAD, part 1 and part 3, three each) are in its lower state, the scene 2.27–2.32 ms with each run's
five windows within 0.03; the upper state, ≈ +0.53 ms on the scene pass, showed twice and in either
tree — part 3 at P alone after a cold load (the scene 2.83–2.85, the frame 5.54 ms) and HEAD in the
stage job below (the scene 2.83, the frame 5.41) —, and M2's +0.97 ms at P (its one job) was that
state, not the gilding.

The terms, by stripping their code from the programs (recompiled):

- the stage alone (its passes in GPU queries of their own on the frame's scene target, 40 rotating
  rounds, 1923–1949 MHz): HEAD 0.341–0.738 ms, part 3 0.551–0.928 (the title 0.350 → 0.566, V 0.341
  → 0.551, F 0.416 → 0.613, C 0.424 → 0.649, P 0.738 → 0.928, L 0.496 → 0.735, T 0.381 → 0.576);
  the crease 0.043–0.079 ms (≤ 0.15 aimed at) and the bounce 0.065–0.101 (≤ 0.30), the medians of
  the per-round differences; both, with the city-box gate and the up-facing test they share,
  0.200–0.251; part 3 with both stripped is HEAD's stage within ± 0.03 ms (P −0.056: the cheaper
  width test, KNOWN_ISSUES SKY-36);
- the metal programs (the gold's code stripped from the sheen; on the scene pass): 0.041–0.117 ms
  on part 3, +0.016 … +0.066 over part 1's on the same gilded geometry (≤ +0.08 aimed at; F's +0.118
  is within the timer's noise there, where HEAD and part 1 read −0.018 and −0.028); the sheen's
  lobes and glints have no strip of their own (C set them by uniform knobs on a part-1 build).

The ribs have no strip either: R's estimate (one boost-clock job per tree, part 2 against part 2
with the ribs) read the scene pass −0.01 … +0.02 ms, inside its ± 0.046 ms pair noise.

At the harness clock (the harness's own 60 fps load at 1600 × 900; 3 alternations, HEAD → part 3,
part 3 → HEAD, HEAD → part 3) the driver moved the card between 1.14 and 1.95 GHz from view to view
and inside a view's 2-s window, so the runs' medians mix clock states and their deltas (−2.31 …
+0.42 ms) mean nothing (TOOL-30). Compared only on windows whose clock held within 15 MHz in both
trees, part 3 − HEAD: the title +0.36 at 1.61 GHz; V +0.38 at 1.27, +0.32 at 1.95; F +0.44 at 1.61,
+0.25 at 1.95; C +0.70 at 1.77, −0.05 at 1.95; P +0.18 at 1.17, −0.28 at 1.29, +0.31 at 1.95; T +0.35
at 1.31, +0.32 at 1.95 (L had no such pair): ≤ +0.70 ms (≤ 1.2 aimed at); no window over 9.24 ms
(HEAD 9.18). There P's stage reads 0.90 ms at 1.95 GHz (HEAD 0.72). At 1920 × 1080 (the harness
clock, the governor off at scale 1, one pair) no window of part 3 is over 9.36 ms (≤ 11 aimed at);
each view's fastest reads 7.18–8.84 ms, at mixed clocks (the title 8.82 and V 8.84 at 1.64–1.65 GHz;
F 7.27, C 7.25, L 7.55 and P 7.18 at 1.94–1.95 GHz; T 7.72); at matched
clocks +0.14 … +0.58 ms over HEAD (F +0.42 at 1.95 GHz and +0.58 at 1.61, P +0.14 at 1.94 and +0.33
at 1.61, L +0.22 at 1.95).

Against the 2–3 ms allowed for it: the whole pass — the gold's geometry, the polished gold, the
crease, the bounce and the re-tone — adds 0.25–0.35 ms a view at the boost clock (the geometry +0.03 … +0.16 of
it, the materials +0.09 … +0.27), at most 0.70 ms at matched harness clocks and 0.58 ms at 1080p: a
tenth to a quarter of what was allowed.

**Load, memory and the bundle.** Load (the QA: 4 cold loads per tree, interleaved, alone on the GPU,
Google Fonts): part 3 5.41 s on average (5.38–5.44) against HEAD's 5.43 s (5.36–5.57), the world
build 2.16 against 2.11 s (+45 ms; part 1 had read 5.25 against 5.28 s, the stage's terms +0.03 s
(D), the ribs' world build +8 ms (R)); ≤ +0.15 s aimed at. Memory (the QA: every WebGL buffer,
texture and renderbuffer allocation counted at the call by a page hook installed before the level
builds, read after the QA tour; 2 loads per tree, identical within a tree): 265.53 MB against
HEAD's 265.00, +0.52 MB — the bounce's two R8 half-resolution targets +0.69 MB, the geometry
−0.15 — (the targets 174.6 MB, the geometry 80.4, the maps 10.5; ≤ +3 MB aimed at). The bundle (the
QA's builds of both trees the same day, `node tools/check-chunks.mjs`; gzip as in §7): the game chunk
372.12 kB (HEAD 371.59) and game.html's static JavaScript 1736.65 kB in 15 files (1735.82), 40.26 kB
over SKY-02's waived line — both from part 2, part 1 and part 3 adding nothing there —; the lazy
chunks `SkyKitParts` 241.35 → 249.13 kB (gzip 91.02 → 94.56; part 1 +5.90 kB of it), `Sheen` 37.35 →
42.32 kB (13.83 → 15.45), `FloorReflections` 23.13 → 33.97 kB (8.18 → 11.83; GoldBounce.js in it).

**`sandbox/sky_gold.json`** checks the gold in the running game: programs at load = after its own
22-view tour (`SKYGOLD.TOUR`: the standard tour's views and hours without its rain and clear-again
stops), ≤ 300 draw calls a view (the golden-hour establishing framing ≤ 306), 16 lights, the canvas's
alpha 255, then per standard view the one mask's shares and widths against their targets
(`window.SKYGOLD`: [AUTOMATION_API](../specs/AUTOMATION_API.md); its run line in
[TESTING_AND_VERIFICATION §8.2.3](../development/TESTING_AND_VERIFICATION.md#823-the-sky-city--aurelis),
≈ 125 s). The QA settled its targets to the decisions after part 3:

- **the painting's targets**, which the gilded city meets, fail when missed: the mid band's walls at
  V, S and E 17.05–25.57 % (the painting's 21.31 ± 20 %), the near band's at P 14.80–22.20 %
  (18.50 ± 20 %), the widths at V (the median line ≥ 2 px, one-pixel lines ≤ 25 %) and L (≥ 3 px,
  ≤ 25 %), the Gardens ≤ 28 %, and the in-range side of every trade-off (the cathedral at least
  6.38 %, the mid band's walls at most 25.57 %, L's near band at least 14.80 %);
- **the accepted trade-offs** (§14.1, §14.6) are reported in each check's JSON (`reported`: the
  painting's target, the measured value, whether it meets it, the bound and its source) with no
  console error, and fail only past a regression bound round `ab9e2d7`'s own value (`G3`: the mean
  of 3 runs of the check, their spread ≤ 0.03 points on a share, 0.05 on the one-pixel share, 0 px
  on a median) ± `TOL` (a share 1 point, an over-cap share 1.5, the one-pixel share 2, a median
  0.5 px: each thirty times that spread or more) — cathedral13 F 12.50 % ≤ 14.00 and C 13.64 %
  ≤ 15.14; midW F 14.96 % ≥ 13.96, C 15.36 % ≥ 14.36, L 14.37 % ≥ 13.37; L's near band 24.88 %
  ≤ 26.38; the median line F 2.83 px ≥ 2.33 and C 2.00 px ≥ 1.50; one-pixel lines F 27.35 %
  ≤ 29.35 and C 30.98 % ≤ 32.98 (the check's own values, in the page; E0's offline kit on the
  QA's capture read them within 0.04 point).

On `ab9e2d7` it passes (exit 0, the 10 trade-offs reported, none failed); on `523da2d` with the two
files copied in it fails 16 assertions, 9 of them these bounds — it catches the gold's loss.

### 14.6 What stays open

Accepted and reported, by the lead's decisions after part 3, and recorded in
[KNOWN_ISSUES](../ai/KNOWN_ISSUES.md#the-sky-city--aurelis):

- the crease's own share of the flicker, held back by the bounce's by day (SKY-37);
- the gold's MSAA edge in the mask: it reflects nothing and takes the crease (SKY-38);
- the bounce's screen-space glow: the far views warmer, and darker beside the gold in shade (against
  part 2 est-S +0.27, est-SW +0.31, the side view +0.57), the title's marble away from the gold at
  .1030 against .1006 (SKY-39);
- the play camera's gold, bound by its floors (SKY-40);
- the marble's whites and shade: P's fine contrast 5.36, the mean luminance 190.4–191.5 at the
  front, the Court and the title, the play camera's floors .359 at L ≥ 240 against the painting's
  .261 (SKY-35, SKY-41);
- the ribs: blunt ends in close-ups, sub-pixel at the viaduct's vista and the title, dark at night
  (SKY-42);
- the cathedral over the one mask's cap, F 12.49 / C 13.65 % against 7.98: the bold outlines and the
  ribs; the 1:1 sheets at matched px/u show no gold lattice denser than the painting's (SKY-43);
- the mid band, the census and the outlines short: midW 14.95 / 15.36 / 14.41 % at F, C and L
  (≥ 17), the seed census 11.40 / 17.46 (≥ 13 / ≥ 19), the outlines element 2.7–3.9 % (≥ 4.8), the
  ornaments element 0.75–1.26 % at V, F, C and L (≥ 1.4; the lamp posts' heads × 1.3 that would have
  raised it were not motion-neutral: B2F), the whole frame's median line F 2.83 / C 2.00 px (≥ 3)
  and its one-pixel lines F 27.35 and C 30.97 % (≤ 25) — reported, not tuned: the bold outlines' own
  median is 4 / 3 / 5 px at F, C and L (SKY-44);
- the gold's tone residuals: the pale share under 10 % at V, L and P, P's mismatch .155, E's thin
  gold 143.3 (SKY-27).

Found by the QA and accepted after it, by the lead's decisions on its findings:

- the marble at render scale 0.7 against HEAD's at 0.7: the near-gold luma 203 at F, C and P
  (205–220), the whites 1.7–2.6 points under HEAD's at V, F, C and L, F's ΔE 2.67 — 0.7 is the
  governor's floor, reached only under an overload (on the GTX 1060 it holds 1 at 1600 × 900 and at
  1920 × 1080); the bounce's reach is fixed in scene pixels (one key value per 2 × 2 pixels, read
  bilinearly), so on screen it reaches 1 / 0.7 as far there; and these rows are read on the
  browser-upscaled frame against the scale-1 maps, while the pass's targets are defined at scale 1
  (SKY-45);
- the lip against the body 0.0 at L and −4.2 at E (+5 to +13) and P's highlights 0.28 % of its gold
  (0.7–3), as part 2 left them: closing them means retuning the metal's shading against the motion
  budget (the gold carries 37–50 % of the front walk's flicker; the play walk reads +2.19 % against
  its +5 %); P's gold is mostly the floors' inlays and the rails' tops seen from above, where more
  highlights would need a wider coat lobe or a lower glint threshold, adding glints across the city
  that move as the camera walks; E is a far view (distance 70), where most bands are under the
  profile's 2.5 px (SKY-27, SKY-40);
- L's cornices, caps and lips element 4.67 % (2.1–3.3), from the same near-band rails as its
  accepted near band: the balustrades' gold handrails are the painting's (SKY-44).

The QA's night Court streak walk at 0.7 (the stage's own share +9.81 % against HEAD's +6.75) needs
nothing: on the deterministic night walk the whole flicker is under HEAD's and the crease's own share
under 1 %, the stage's share larger because the image under it is steadier while the stage reflects
the added gold (§14.5; SKY-29, SKY-37).

It resolved SKY-20's gold and REN-15
([Resolved (2026-11-05)](../ai/KNOWN_ISSUES.md#resolved-2026-11-05)), updated SKY-01 – SKY-03,
SKY-13, SKY-20, SKY-22, SKY-25 – SKY-27, SKY-29, SKY-31, SKY-32, SKY-34 – SKY-36, EVM-18 and
TOOL-30, and added SKY-37 – SKY-45.

## 15. The street furniture

*2026-11-05*, on `903cbcb`. The Gardens of Aster's signpost and the lamppost behind it did not fit
the sky city's art style; the brief: new assets for them. Aurelis had placed the catalog's iron lamppost (`style: 'top'`: a stone footing, a black iron
post, a glass lantern) and its wooden signpost (planks with painted letters, stones at its foot) —
dark iron and rough wood among white marble and gold. The lead built the two pieces the
city's own way, in the kit's materials and its existing lamps' vocabulary (the cathedral's portal
lamps, the viaducts' gold lamp posts, the obelisks' glowing script, the banners' blue and compass
star), and put them on every lamp and sign of the level.

### 15.1 The interfaces it added

- **`lamppost` `opts.style: 'gilded'`** (a third value of the catalog's select, beside `arm` and
  `top`; §4.3): `PropFactory.lamppost` hands it to the kit's `buildSkyLamppost`
  (`src/engine/world/sky/Street.js`): a stepped plinth (a polished step, a marble die with a gold
  course under a moulded cap), a slender white column (an 8-sided smooth lathe tapering 0.1 → 0.072)
  ringed in gold at its foot, waist and neck (`goldRing`), a gold cup and base plate, and a lantern
  of the portal lamps' shape — lit glass panes (0.22 × 0.38; `lampGlass`, §15.4) in a cage of four
  gold bars with a gold mullion down each face, under a gold top plate, a four-sided gold pyramid, a
  knop and a needle (the lantern's centre at `height`, 2.9; its tip ≈ 3.65). One light descriptor at
  the lantern, night only, steady and warm white as the city's other lamps: `#ffd9a0`, intensity 10,
  range 9.5, flicker 0.04 (`opts.intensity` / `distance` override, as the iron one's); the emissive
  the glass at `LAMP_GLOW` (day 0.5, night 2.4); the iron lamppost's circle collider (0.26).
- **`signpost` `opts.style: 'gilded'`** (a new select, `''` Wooden or `gilded`; §4.3):
  `PropFactory.signpost` hands it to `buildSkySignpost`: a plinth like the lamp's, a square marble
  post (a 4-sided lathe, half width 0.075 → 0.065, 2.3 u) with a gold band above the plinth, a gold
  capital under a marble cap, the city's emblem — the compass star (`starGlyph`, glowing gold) in a
  gold ring (two `goldPath` bands, the front one with an edge face) on a short gold stem — and a gold
  finial (`goldFinial`). `opts.boards` (1–3) arrow plaques down the post, alternately pointing right
  and left, all in the post's plane: a polished marble slab 1.02 u long with a 0.2 u point, 0.36 tall
  and 0.06 thick, whose two faces each carry a royal-blue enamel field (the polished marble tinted to
  the banners' blue, `ENAMEL` — `BANNER[5]` over the marble's white —, its lower half a touch deeper;
  the outline inset 0.055 all round, a hair proud) framed by a gold band 0.035 wide outward of it
  (`goldPath`, closed), and a line of glowing gold glyphs (the obelisks' script: seeded stroke shapes
  in `goldGlow`, cells 0.12 tall, words of three or four); a gold strap holds each plaque to the post.
  The emissive `glow(goldGlow, 'gold')` (the star and the glyphs glow faintly at night); the wooden
  signpost's circle collider (0.22) and its `interact` (radius 1.2, the object's id): its `text`,
  `speaker` and text keys are the catalog type's, unchanged.
- **The kit:** `SkyKitParts.js`'s table gains `buildSkyLamppost`, `buildSkySignpost` (§6.2);
  `levelNeedsSkyKit` holds for a lamppost or a signpost of `opts.style` 'gilded' (any level may use
  them; `needSkyKit('a gilded lamppost' | 'a gilded signpost')` throws without the kit).
- **The generators:** `tools/lib/levelgen.mjs`'s `P.lamp(x, z, arm, { id, style })` and
  `P.sign(x, z, text, { …, style })` take the style (without it their output is the old one byte for
  byte: the eight other generators' `--check`s stay identical); `make-aurelis.mjs` places every lamp
  and sign with `GILDED`, its `coverage()` requires a gilded lamppost, a gilded signpost and one of
  three boards, and its `planIssues()` refuses a lamppost or a signpost of any other style.
- **The gallery:** `sandbox/sky_props.html` takes `type=lamppost` / `signpost` (their gilded style;
  `opts=` as for any type) and shows both in the grid's front row.

### 15.2 The invariants it kept

- **No texture or program of its own, one material:** every part but the lanterns' glass comes from
  `skyMaterials` (`smooth`, `marble`, `gold`, `goldGlow`; the enamel is the polished marble under a
  vertex tint, as the banners' white and gold silks), so both fold into the city's batches; the
  glass is one shared clone of `goldGlow` per texture library on the halos' plain program (§15.4:
  one batch more where lamps show). Aurelis keeps 68 programs
  at load = after the tour and 16 point lights (one descriptor per lamp, as before); every view draws
  2–6 calls fewer (the iron lamps' metal, stone and glass and the signs' wood, boards and boulders
  batches are gone; §15.3).
- **The flat gold goes through `GoldTrim.js`** (`goldBar`, `goldPath`) at the props' own widths (a
  plaque's frame 0.035, a strap 0.06: piping, like the balusters' and the knops', not a building's
  edge class); the glyph strokes are glowing gold (`goldGlow` on its even row, `GOLD_GLOW_V`), as the
  obelisks'. Nothing new touches the scene alpha: all of it is opaque.
- **The catalog types' behaviour:** colliders (circles 0.26 / 0.22), the light's count and night-only
  rule, the signpost's text, speaker, text keys and interaction are the iron and wooden ones'; the
  level checks need no change (0 errors on Aurelis, its 1 warning as before).
- **Other levels:** the iron lamppost and the wooden signpost are untouched (the routes take only
  `'gilded'`); no other shipped level uses the style, so nothing else fetches the kit for it.

### 15.3 The numbers

1600 × 900, the governor pinned at 1, `--strict` clean, against a `git archive` export of `903cbcb`
in the same batch of runs.

- **Draw calls** (`sky_gold.json`'s tour), `903cbcb` → now: the Grand Viaduct 272 → 267, the front
  175 → 173, the Court 205 → 200, the plain spots 280 / 119 / 108 → 275 / 113 / 102, the south and
  south-west establishing views 294 / 298 → 290 / 293, the side view 268 → 264, the golden-hour
  establishing framing 304 → 300, golden hour 276 / 275 / 177 → 271 / 270 / 175, night 268 / 206 /
  179 → 263 / 201 / 177, dusk, the blue hour and dawn 281 / 272 / 272 → 276 / 268 / 266.
- **`sky_gold.json`** passes (9 passed, 10 reported within their bounds): the cathedral at the
  painting's scale F 12.48 / C 13.65 % (was 12.50 / 13.64), the mid band's walls F 15.10 / C 15.58 /
  L 14.48 (14.97 / 15.35 / 14.35), L's near band 25.64 (24.86; its bound 26.38), the one-pixel share
  F 27.21 / C 30.84 (27.36 / 30.97), the medians unchanged.
- **Motion** (the deterministic frozen-frame walks of §14.5, T20 per Mpx per frame, two loads each, identical; scale 1 /
  0.7): the front 0.00 / 0.00 %, the Grand Viaduct −0.32 / +0.03 %, the play camera −0.43 / −0.28 %
  (the gold's own share of the flicker 75.6 → 77.6 % and 24.4 → 26.1 % at scale 1).
- **The bundle:** game.html's static JavaScript 1737.32 kB (+0.67 kB: PropFactory's two routes,
  the door's check, the catalog's labels), 40.92 kB over `check-chunks`' line (waived, SKY-02); the
  game chunk 372.12 kB, unchanged; the kit's `SkyKitParts` 254.10 kB (+4.97 kB, `Street.js`; gzip
  96.43 kB by node's zlib at its default level).
- **Other levels:** every other generator's output byte-identical (`--check`); Emberfall 57 programs
  and 233 draw calls with no sky module fetched; Gildhaven and the editor on Aurelis strict-clean.

### 15.4 The lantern's glass

*2026-11-05*, on `eec8e4c`. The new lamppost did not glow as the iron one does. The iron lamppost's glass (`lantern_glass`, `{ day: 0, night: 2.4 }`) blooms into a
warm halo at night; the gilded lantern's core was `goldGlow` (`gold`: 0.7 by day, 1.45 at night,
(1, 0.42, 0.07)), which is tuned to read as gold metal and stays under the bloom's knee — at night a
dull amber block, not a lamp.

- **`lampGlass`** (`Street.js`): one clone of `goldGlow` per texture library (`luminati:sky-lamp-glass`,
  the halos' pattern: its textures, the plain program — `Material.copy` takes no `onBeforeCompile`),
  emissive linear (1, 0.7, 0.36) (the light's `#ffd9a0`), registered at `LAMP_GLOW` `{ day: 0.5,
  night: 2.4 }`: at night the iron glass's level, so the panes bloom warm white; by day a pale warm
  glass under the sun, about the core's old look. A gold mullion down each face (0.024 wide, 0.012
  proud, in the gold batch) gives two panes a side, as the iron lantern's.
- **Numbers** (1600 × 900, the governor pinned, `--strict`): Aurelis 68 programs at load = after the
  tour, 16 lights; draw calls + 1 a view where lamps show (the glass's batch: the establishing
  golden-hour framing 300 → 301 of its 306, every other view ≤ 294 of 300); `sky_gold.json` passes
  (9 passed, 10 reported within their bounds; L's near band 25.65 %); `SkyKitParts` 254.50 kB
  (+0.40 kB; gzip 96.55 kB); game.html's static JavaScript unchanged (1737.32 kB).
