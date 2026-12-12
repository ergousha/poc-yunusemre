# Aurelis — The City Above the Clouds

The design document of **Aurelis**, a 128 × 128 city of white marble and gold on islands floating
over a sea of clouds: the Cathedral of the Dawn Halo on the Sanctum Isle — a forest of needles over
a low body — with its white column of light and its halos, the Court of Radiance between two rills
that fall into the void, the Grand Viaduct from the Arrival Terrace, the marble parterre of the
Gardens of Aster, the Athenaeum and its observatory, the two Crystal Islets, the Terraces of Dawn
and the Lantern Quay — eight islands, nine viaducts, eighteen falls, twenty-nine slender needles,
floating islets and distant islands stacked above and below the city, crystals, rune circles and
the camera vistas that open the grand views at the painting's height. 46 citizens. It is a peaceful level,
the proof of concept of the sky city ([SKY_CITY.md](../../contracts/SKY_CITY.md)), **generated** by
a deterministic, self-validating script; this page documents what the script builds and how to
change it.

| | |
| --- | --- |
| **Audience** | Designers and AI agents extending or testing the sky city; anyone laying out floating islands, viaducts or camera vistas for a camera that looks north. |
| **Source of truth** | [`tools/make-aurelis.mjs`](../../../tools/make-aurelis.mjs) (the generator — edit this; helpers in [`tools/lib/levelgen.mjs`](../../../tools/lib/levelgen.mjs), checks in [`tools/lib/levelcheck.mjs`](../../../tools/lib/levelcheck.mjs)), [`public/levels/aurelis.json`](../../../public/levels/aurelis.json) (its output — never hand-edit) |
| **Related docs** | [The sky city's contract](../../contracts/SKY_CITY.md) (the types, `environment.sky`, the vistas, the plan of §8, the deviations as built in §11, the look pass in §12) · [Level design guide](../LEVEL_DESIGN_GUIDE.md) · [Level format](../../specs/LEVEL_FORMAT.md) · [Performance](../../architecture/PERFORMANCE.md) · the other 128 × 128 levels: [Gildhaven](gildhaven.md), [Starfall Vale](starfall-vale.md) |

```bash
node tools/make-aurelis.mjs              # regenerate (≈ 0.6 s); refuses to write if a check fails
node tools/make-aurelis.mjs --check      # write nothing; exit 1 unless the file matches byte for byte
node tools/make-aurelis.mjs --out=<file> # write elsewhere (e.g. a scratch copy)
node tools/make-aurelis.mjs --ascii      # also print the tile map
node tools/make-aurelis.mjs --strict     # the composition rules of the level checks are errors too
node tools/make-aurelis.mjs --quiet      # no report (errors still go to stderr)
node tools/make-aurelis.mjs --force      # write a failing level for inspection (exit code stays 1)
```

Play it: `game.html?level=aurelis` (`&autostart=1` skips the title; the launcher lists it; it is
not in the title screen's ◂ ▸ row — `SHIPPED_LEVELS` — so it has no translation tables and plays in
English). Edit (view) it: `editor.html?open=aurelis`. Check it: `npm run level:check -- aurelis`
(0 errors, 1 warning: the path tiles behind roofs, below).

---

## Concept

*The first halo was lit over the spire nine hundred years ago, and the Sanctum rose with the sun.*
— Solenne, High Luminar of the Dawn Halo

The traveller appears at 10:00 on a clear morning on the **Arrival Dais**, the sigil that lifts
visitors up from the Groundlands, at the south end of the city. The title has already shown the
whole of it from there, at the height of the islands: north, between the Obelisks of Morning, the
**Grand Viaduct** crosses the void to the Sanctum Isle, where the **Cathedral of the Dawn Halo**
rises in a forest of needles inside its ring of gold, the Lumen — its white-blue column of light —
standing in the sky; islands hang above and below the city with their own white spires and falls,
cumulus and snowy peaks behind them. As one walks the camera keeps that view where the city is
grand (the vistas) and tips down to the HD-2D diorama everywhere else. The clock does not run:
Aurelis is always morning.

Threads the citizens' lines weave (every direction given matches the map):

- **The Keelstone:** the great crystal under the Sanctum's prow hums a perfect A (Cassia, the
  Archivist); every lute is tuned to it (Lumen, the bard); the Keelsigil, the circle that holds the
  island up, glows under the south rail (Isolde at the Grand Stair).
- **The kite:** Wren's blue kite with a gold star blew west (the Court); Elowen, Head Gardener of
  Aster, has seen it caught on the halo over the pond.
- **Cloudsilk:** Marchetta weaves it from the morning mist off the east rim; Ottoline gathers the
  mist at the Pendant Lookout and is paid in honey.
- **Thessaly:** the sister city far north (one of the distant islands, with twelve spires) — Noor the
  astronomer signals it with mirrors; Halden points at it through the Gate of the North.

| Fact | Value |
| --- | --- |
| Size | 128 × 128 tiles — the maximum; the big-level build path |
| Objects | 553: 149 balustrades (`fence`), 65 planters, 46 villagers, 41 trees (sky cypresses, `skycypress`: 40 in planters and tubs, one on a lawn bed by the Gardens' south tip), 38 spires (29 of them needles), 34 regions, 21 statues, 18 falls into the void (one mist emitter each), 18 lampposts, 18 floating islets, 18 vistas, 12 bridges (9 viaducts, 3 footbridges), 11 halos, 9 banners, 8 rune circles, 8 floating crystals, 7 particle areas, 6 villas, 5 arcades, 5 pavilions, 4 light beams, 4 market stalls, 4 signposts, 3 critter groups, 1 cathedral |
| Tiles | 6 527 walkable, 534 water; levels 11 (water beds) – 16 (the cathedral's terrace); the TileMap's base `baseY` 3.5; white marble everywhere but the Gardens of Aster's formal beds (160 tiles of the sky kit's olive lawn: `sky_lawn`, and `sky_lawn_flowers` on the flower terraces; the lawn was 502 tiles before the look pass's second round, 2 138 before the pass) |
| Spawn | (64, 111.5) facing up — the Arrival Dais |
| Light descriptors | the 18 lampposts, the cathedral's 2 portal lamps and the lamps of the three long viaducts (night only), and the two islet obelisks (6.4 u tall: a cool light by day too) — shared by the 12 pooled point lights, beside the 4 parked combat VFX lights; the rest of the glow is emissive |
| Animated props | 16 move: 4 halos, 7 crystals and 4 rune circles turn, 1 islet bobs; 7 halos, 4 circles and the crystal garden's cluster stand still (`spin` 0: built into the level's batches, a still crystal too, glow card and all) |
| Villagers | 23 post, 22 wander, 1 perform; 55 dialogue pages; a bard (music), two shops |
| Measured (2026-10-29, GTX 1060, 1600 × 900, the dev server, after the materials-and-light pass's third round: its final QA) | programs 66 at load = 66 after the standard tour (the vistas, the plain spots, the establishing views, 17.3 / 17.4 / 21.5 / 19.25 / 20.05 / 6.5 h, rain and clear again) and after the title tour (the glide, 22 spots, three hours); `?look=cinematic` 70 = 70 (59 and 63 before the pass: the sky sheen's 4 programs and the floor reflections' 3; its third round added none); 16 point lights (12 lamps lit, the 4 combat VFX lights parked); scene draw calls (shadow pass included), every vista and the title under the ≈ 300 budget: the south-west establishing view 297, the title 296 (its drift 295), the south establishing view 294, the Arrival at dawn 293, settled at the spawn and the Arrival 292, the Pendant Lookout 288, Captain Ewan's lookout 283, the Morning Span 280, the Grand Viaduct's vista 278 at its south end and 266 at its middle, the Court 207, the cathedral's front 174, the Gardens' plain camera (18, 57) 120, a plain spot (108, 56) 106; golden hour at the viaduct 275–276 and the front 176, night 267 / 208 / 178 (viaduct / Court / front), dusk 280, blue hour 273, rain 275 / 212 — the pools' mirror one call more where the water shows; the third round's the same in every view; GPU at the GTX 1060's boost clock the sky sheen 0.30–0.38 ms and the floor reflections 0.32–0.65 ms (the plain spot the dearest), the frame 4.65–5.30 ms, +0.09 to +0.12 over the second round's and −0.17 to +0.05 against the look pass's ([SKY_CITY.md §13.5](../../contracts/SKY_CITY.md#135-the-numbers)); the canvas's alpha 255 on every path; the pools A/B 0 pixels outside the water; the walker hidden from a vista's camera on at most 8 % of its box (the look pass's measure: the Lantern Viaduct's landing; the rest ≤ 5.5 %, mostly behind villagers); load (`__luminati.loadMs`) 5.18–5.67 s (5.07–5.36 after the second round) — the set-piece kit is no longer fetched (the arid cypress was its only use here); 0 page errors, console errors, warnings and failed requests |
| Measured after the gilding pass (2026-11-05, GTX 1060, 1600 × 900, the dev server, the governor pinned at render scale 1, at 10 h, against a `523da2d` export run alongside; part 3's merge and its final QA) | programs 68 at load = 68 after the QA tour and after the title tour, `?look=cinematic` 72 = 72 (the warm bounce's key and blur); 16 point lights; scene draw calls −2 to +2 per view (the south-west establishing view 297, the title 296, every view of the title tour ≤ 296, the QA's golden-hour establishing framing 304, all as before); the whole architecture's gold by one gold mask × 1.4–2.3 (the front 5.35 → 12.16 %, the Court 4.30 → 9.90, the Grand Viaduct 7.88 → 14.01, the play camera 6.86 → 9.48), and by the same mask the mid band's walls without the cathedral 14.95 / 15.36 / 14.41 % at the front, the Court and the Court at eye level (7.73 / 7.51 / 8.70 before; the painting's 21.31) and 19.71 / 19.78 / 22.42 % at the Grand Viaduct and the two establishing views, the cathedral at the painting's scale 12.49 / 13.65 % (the painting's 7.98: a reported trade-off), one-pixel gold lines 27.35 / 30.97 % at the front and the Court (46.7 / 48.2 before); the gold on the walls p50 143.7–149.5, hue 31.7–32.8°, saturation .62–.64 (the painting's 144.5, 31.5°, .64); the marble within 2 px of the gold at saturation .160–.193, warm share 29.5–48.4 %, luma 207–220 (the title .181 / 36.8 % / 206.4); the luma EMD to the painting the Grand Viaduct 4.20, the front 6.08, the Court 7.55, the title 7.42, play after the title 4.66 (5.20 / 7.99 / 9.12 / 7.60 / 5.04 before); the flicker on deterministic frozen-frame walks (the measuring script is not kept in the repository) the front −2.05 / +2.65 %, the Grand Viaduct −8.31 / −2.42 %, the play camera +2.19 / +1.22 % (render scale 1 / 0.7), the front at 0.85 +0.12 %; GPU, the QA's alternated A/B, the frame 4.76–5.56 ms at the boost clock in seven views, +0.25 to +0.35 ms over `523da2d`'s (at most +0.70 at matched harness clocks; every window ≤ 9.36 ms at 1920 × 1080, each view's fastest 7.18–8.84); load 5.41 s (5.43 before), memory +0.52 MB; `sandbox/sky_gold.json` passing; no collider, walk rect or level data changed ([SKY_CITY.md §14.5](../../contracts/SKY_CITY.md#145-the-numbers)) |
| Level checks | the generator's: 0 errors, 1 warning (9.2 % of the path tiles behind roofs); `npm run level:check -- aurelis`: 0 errors, 1 warning (17.6 %); the walk grid reaches 77 953 of 78 038 standable nodes from the spawn; the 14 routes pass |

---

## Layout

North is −Z, the camera's direction: the grandest things stand north of where one walks, fronts
face south, and the views open across the voids between the islands. Every island keeps 4 tiles of
void from the map edge; every viaduct-linked surface is level 12 (y 6).

| Island | Tiles (x × z) | Ground | What is there |
| --- | --- | --- | --- |
| **The Sanctum Isle** | 37–90 × 9–65 | plaza 12; the cathedral's terrace 16 | the **Cathedral of the Dawn Halo** (64, 24) — 22 × 18 under a white marble roof, its body near human scale (the eaves at 0.22 × its height, 12.3) and 32 tall spires in pairs round its central spire, which rises 56 above the terrace (y 64): a forest of needles, short pairs in front, tall ones behind, the twin towers' needles to y 52 —; the **Lumen** (a white-blue column of light, radius 2, 96 tall from the apex); the **Dawn Halo** (a ring, r 15, its axis leant 12° toward the south) round the needles just over the roofs at y 31 (the terrace + 0.41 × the height), framing the façade from the front, and the Lumen crown (a gyre, r 2.8) just under the apex (y 60.8); twelve needles behind and beside it on its plinth and in the side courts' north corners (24–40 tall, rising out of its roofs from the south); two belltowers (30 tall, still crown halos) in the side courts and two needle spires (28) at the terrace's front corners; the forecourt's sigil and praying statues; the **Grand Stair** (x 60–67, rows 37–40, 12 → 16) between plinth cheeks with orb-bearers and blue wall banners; colonnades at the terrace's foot; the **Court of Radiance** (a plaza disc r 9.5 at (64, 50): the floor's star, a floating crystal, staff-bearers, urns north, round planters south, lamps — no cypress or banner south of it, where they hid a walker from the court's low camera) between the **Western and Eastern Rills** (columns 50–53, 74–77), which run from under the terrace and fall off the south rim, each beside a lobe's **spring** (a basin and its channel, columns 45–47, 80–82): the island's two great curtains; the **Cloister** and **Morning Terraces** east and west (marble, cypresses in planters, fountains, urns) and two bastion lookouts |
| **The Arrival Terrace** | 50–77 × 92–118 | 12; the dais 13 | the **Arrival Dais** (the spawn on its rune ring), the **Rotunda of Farewells**, the statue avenue to the **Obelisks of Morning** at the viaduct's foot (60.4 / 67.6, 94.6), two needles at the north corners, the spring basins whose channels (3 rows) fall off the west and east rims, the South Lookout; marble to the rims, balustraded |
| **The Gardens of Aster** | 5–29 × 34–79 | 12; flower terraces 13–14 | the city's one garden, a marble parterre: 4 × 4-tile beds of olive lawn (`sky_lawn`) on a 6-tile grid squared to the walks (two marble paths between beds, a marble band along the balustraded rims, none cut by the pond, the gazebo or a spring — `gardenBed`), flower beds on the terraces; the **Cypress Walk** (cypresses in tubs every 15 u, urns of gold flowers between), the flower terraces with marble kerbs and three needles (north-west), the **Pond of Aster** under a tilted halo — its channel (3 wide) falls off the south rim — a spring at the south tip with its own fall, the gazebo, statues, a small cypress on a bed, birds; on the east terrace's rim a colonnade facing the garden (`colonnade_aster`) and a great statue raising an orb (6.5 tall) at its south end, the near foreground of the Cloister Terrace's lookout |
| **The Athenaeum** | 96–122 × 30–75 | 12; the observatory's platform 14 | the **Observatory** (a spire of kind observatory, a gyre of halos) and three needles behind it, the **Court of Charts** with its (still) rune ring, a fountain and a pair of white banners, the **Hall of Charts**, the **Lumen Library** and its reflecting basin spilling off the south-west rim, the crystal garden (a still crystal cluster), the spillway (3 wide) and its fall, one footbridge over both channels |
| **The Crystal Islets** | 12–28 × 6–21; 99–116 × 6–21 | 12 | a great floating obelisk crystal over a floor star, a (still) halo, a thin beam (gold west, blue east), a shrine, a cypress in a planter, two spring basins whose falls frame the landing; three needles on the western islet's north rim, two flanking the **Gate of the North** (106, 8.4) on the eastern islet's, framing the crystal against the sky |
| **The Terraces of Dawn** | 8–41 × 87–117 | 12; villa podiums 13 | marble terraces: three villas on their podiums in the north row (the Lark tower, the Gilt hall, the Morning tower — white banners either side of its door), a needle west of them, the Dawn Walk, the fountain court, cypresses in planters (none south of the Morning Span's landing), the gazebo, two springs (one falling south off the garden walk, one west), the Dawn Lookout's bastion |
| **The Lantern Quay** | 86–118 × 88–116 | 12; the lookout 13 | the **Lantern Market** (four stalls under blue-and-white awnings, `sky_awning`, the keepers beside the counters) with two springs below its south side, the Lantern Arcade, the domed customs house and three needles north of the market, the Lantern Obelisk, urns of gold flowers flanking the Quay Span's landing (no cypresses: from the span's and the Lantern Viaduct's low cameras they hid the walker), the **Pendant Lookout** with a crystal hanging off the rim |

### Viaducts, rills, falls

- **Viaducts** (`bridge` with `opts.style: 'viaduct'`, flat decks at y 6, `arch` 0, axis-aligned —
  one walk rect each): the **Grand Viaduct** (64, 66 → 92, width 4, piers 16) and eight more of
  width 3 — the Aster Viaduct (Gardens ↔ Sanctum, z 49.5), the Athenaeum Viaduct (z 49.5), the
  Western and Eastern Islet Spans (x 20.5, 108), the Dawn Viaduct (Gardens ↔ Terraces, x 24), the
  Lantern Viaduct (Athenaeum ↔ Quay, x 112), the Morning Span and the Quay Span (the Arrival ↔ the
  side islands, z 98). Each end lands on a forced level-12 landing (`landRect`); the spans are kept
  void (`SPANS`). Three short arched footbridges (style viaduct, `arch` 0.25, piers 1: the slab
  alone; widths 3, 3, 2.5) cross the rills and, one span over both channels, the spillway and the
  Lumen Library's basin. The decks play stone footsteps.
- **Water** is marble-bedded: `~` canals flowing south, `o` still pools, `a` / `e` channels flowing
  west / east; beds at level 11 (the surface 0.15 under the banks), banks marble-sided.
- **Eighteen falls into the void** (`waterfall` with `drop` 31, `splash: false`, from the water
  surface to just above the cloud sea at y −26 — `FALL_DROP` follows `CLOUDS_Y`), each with a source
  the camera sees: a rill, a channel or a spring basin at the rim (`springSouth`: a still basin and
  its channel to the rim, which is cut straight there). The Sanctum's four (S): the two rills, 4 wide
  either side of the Grand Viaduct, each beside a lobe's spring, 3 wide — two great curtains; the
  Arrival's spring (W and E, 3 wide); the Pond of Aster's channel and the Gardens' south-tip spring
  (S, 3 wide); the Athenaeum's spillway and the Lumen Library's basin (S, 3 wide); the Terraces of
  Dawn's spring below the garden walk (S) and its west spring (W); the Lantern Market's two springs
  (S); each Crystal Islet's two springs (S, 3 wide, `ISLET_SPRINGS`: a basin in a lobe either side
  of the landing, south of the shrine and the plaza), their falls framing the landing — every island
  has at least two. South-facing falls are the ones the camera sees face-on. Each pours whole for
  70 % of its drop, then dissolves into the air — one mist emitter each, the spray at its foot — and
  is heard at its lip; two of the lifted islets and the bobbing one trickle their own.

### Under the islands, in the void

- **The Keelsigil**: two rune circles round the Sanctum's rock cone just under the rim, where the
  cone is still shallow (a star, r 26, at y −2; a sigil, r 17, at y −8; centred on (64, 44)): long
  gold arcs either side of the Grand Viaduct in its vista; north of the centre the rock hides them
  (the undersides deepen about 1.4 u per tile inward). **The Keelstone** — a pendant crystal, 13
  tall — hangs from its collar at y −1.5 under the island's south prow at (58.6, 61), just west of
  the Grand Viaduct's deck (on the viaduct's axis the deck and its piers hid it), between the
  western rill's fall and the viaduct, where the viaduct and the lookouts see it (the cone's own tip
  is near y −36, inside the cloud sea, where nothing would be seen). Its light, a white column
  (`beam_keelstone`, radius 1.2), rises out of the cloud sea (y −27) to the crystal's tip (y −14.5).
- **18 floating islets** (grass, garden, shrine, ruin, crystal). Six are **lifted above the city**,
  static (they merge): tops at y 30–43 — a little above the vistas' cameras (y ≈ 22–29), so those
  see the rock undersides in profile with the shrines' domes, the crystals and the ruins' columns
  over the rims, not the lawns —, their sizes and heights varied (radius 3.5–7, 8–14 deep): a shrine
  (32.5, 14; top 34) and a crystal islet (95.5, 14; 38) on the Sanctum's flanks, both with a fall, a
  ruin (8, 1; 31) and a shrine (118, 0; 43) at the north corners, a crystal islet (6, 24; 40) and a
  ruin (122, 22; 30) beyond the Crystal Islets —, never
  between a walk and the camera south of it, nor in a vista camera's foreground (the play camera's
  frame never reaches them). The other twelve drift below the city (tops −19 … +6), one bobbing
  with its trickle by the Grand Viaduct. Two **sentinel crystals** with (still) halos flank the Grand
  Viaduct (57 / 71, 79; y 8.5).
- `environment.sky`: the cloud sea at y −26 (cover 0.6, `shade` `#e8dde6`: a white sea with the
  painting's lavender-mauve hollows — by day the clouds' shade takes this hue, the sky's light only a
  fifth of it; by night the night's blue), the undersides (scale 1.4, max 40, moss, crystals),
  `edgeAO` 0.62, `haze` 0.6 (the far islands, the peaks and the far sea fade into the day's
  lavender air — the fog's haze tint, `SKY_LIGHT` in SkyLook.js; 0.75 veiled the golden hour and the
  dawn and lifted the opened views' distance toward a milky white), `lowerClouds` 0.85;
  18 distant islands: ten **raised above the city** (tops at y 14–90, radius 10–22, 6–12 spires,
  ≈ 140–245 u from the Grand Viaduct on the flanks of the views north — never behind the cathedral
  as the south views, nor as the lookouts looking back from the south-west and the south-east, see
  it; the play camera's frame never reaches them), varied so they read as near and far — one large
  and lower on each flank, (205, −59) r 22 y 28 and (−106, −46) r 20 y 24, the others smaller and
  higher, the highest (−80, −115) y 84, (195, −110) y 90 and (175, −30) y 70 — and none just beside
  the viaduct's axis, where the great cumulus heaps rise behind the cathedral's flanks (eleven of one
  size read as a stack of the same cone and took the heaps' places); Thessaly (60, −150) with twelve
  spires low behind the cathedral, seven below the city south, east and west; 8 snowy peaks (summits
  32–80) behind the raised islands, ≈ 285–315 u from the Grand Viaduct on the flanks of the views
  north (hazed by the fog's first third), one low behind the cathedral.
- **The clouds** round the city (the sky surroundings, [SKY_CITY.md
  §3](../../contracts/SKY_CITY.md#3-what-the-camera-sees-design-for-it)): a white sea with
  lavender-mauve hollows (the shade `#e8dde6`), cumulus towers at the islands' height and great heaps
  high over them, beyond the map's
  edge on the flanks of the views north — placed by the sky surroundings from the level's vistas,
  title camera and cathedral, no field of their own: on Aurelis four heaps (crowns at y ≈ 85–100,
  rising into the opened views' upper third) and three towers; moving a vista, the title camera or
  the cathedral moves them.
- **Twenty-nine needles** (`spire` kind `spire`, radius 0.6–0.8, 18–40 tall, `NEEDLES`): twelve behind and
  beside the cathedral, one to three on every other island's north rim — north of its walks and of
  the next island's (a needle on the Terraces of Dawn's north rim hid the Gardens' walks across the
  void, so only one stands there, at its west end).

## Camera vistas

`vista` rectangles ([SKY_CITY.md §4.7](../../contracts/SKY_CITY.md#47-vista--camera-vistas-the-dynamic-camera))
where the play camera takes another framing; the level's own is 32° at distance 32 (36° on the
terrace, `highGround` above y 7.6) — the HD-2D diorama, which never shows the horizon. The vistas
open the painting's view where the city is grand: a low pitch, a wide lens, the look-at point raised
(rule of thumb: lift ≈ 0.3 × distance, tan(pitch) / tan(fov / 2) ≈ 0.25–0.3 — the horizon at ≈ 36 %
of the frame), a crisp far field (dof 0.1–0.25 of the tilt-shift's blur). The player then stands
36–49 px tall. Each blends over 4 u unless the table says otherwise.

| Vista | Rect (x, z) | Framing | Why |
| --- | --- | --- | --- |
| The Grand Viaduct | 59–69 × 66.5–92, blend 6 | pitch 8, distance 40, lift 15, fov 58, yaw 0, dof 0.1 | the reveal: the whole cathedral (its apex at the top edge at the viaduct's middle and inside the frame from there south, the Lumen rising off it), the Dawn Halo, the stacked islands, the four curtains off the Sanctum's south face, the Keelsigil's arcs, the sentinels; the player 36 px |
| The cathedral's front | 50–78 × 30.5–41.5 | pitch 8, distance 44, lift 14, fov 52, dof 0.15 | the façade and its towers inside the Dawn Halo, the needles running off the top of the frame (as the painting's) |
| The Court of Radiance | 54–74 × 41.5–60.5, blend 6 | pitch 10, distance 40, lift 14, fov 54, yaw 0, dof 0.25 | the court, the cathedral and the halo beyond |
| The Arrival Terrace | 60–68 × 97–113, blend 8 | pitch 8, distance 44, lift 13, fov 52, yaw 0, dof 0.15 | the first view: the whole city north over the obelisks and the viaduct (the box the avenue and the dais: the rotunda west of it and the avenue's statues hid a walker from the low camera; it ends short of the South Lookout's, whose steep view takes over toward the tip) |
| Two steep lookouts | the South Lookout (59–69 × 115–119), the Morning Terrace's bastion (81–91 × 59–67) | pitch 58, distance 40, fov 30, yaw 0 / −12, dof 0.6, blend 3 | the drop to the clouds |
| Three lookouts back at the city | the Cloister Terrace's bastion (37–47 × 59–67), the Pendant Lookout (109–118 × 107–115), Captain Ewan's (8–16 × 110–117) | pitch 9, distance 42, lift 12–14, fov 54–56, yaw −26 / +29 / −30, dof 0.2, blend 3 | the asymmetric views: the city across the void, an island's underside in profile, its falls, the cathedral and its beam; the Cloister Terrace's camera stands over the Terraces of Dawn, the Gardens' east terrace — its gazebo, cypresses, colonnade and great orb statue — the near foreground on the left |
| The Observatory | 111–122 × 37.5–47 | pitch 9, distance 38, lift 9, fov 50, dof 0.25 | the tower, its gyre and the needles behind it against the sky (the box south of the tower, which hides a walker north of it) |
| The Crystal Islets | 14–27 × 11.5–21 / 100–111 × 11.5–18 | pitch 9, distance 36, lift 9, fov 50, dof 0.25 | the crystals, the needles (and the Gate of the North) between the lifted islets, whose undersides hang over the frame (the boxes the plazas and landings: the shrines and the needles hid a walker behind them) |
| The Aster and Athenaeum Viaducts | 31–38 / 90–96.5 × 47.5–51.5 | pitch 10, distance 36, lift 9, fov 52, yaw −6 / +6, dof 0.15 | the void and the Sanctum's flank, its halo in the frame's outer half (over the decks: from the Gardens' landing their cypresses, from the Athenaeum's its waymark obelisk stood between the camera and the walker) |
| The Dawn and Lantern Viaducts' landings | 22–27 × 88–91.5 / 108–116 × 88–93 | pitch 9, distance 38, lift 10, fov 52, yaw −6 / +6, dof 0.15 | the viaduct back to the Gardens or the Athenaeum, the cathedral off-centre (the Dawn landing's box its north part: south of it the fountain court's cypresses hid the walker) |
| The Morning Span and the Quay Span | 36–52 / 76–92 × 95–101, blend 8 | pitch 8, distance 44, lift 13, fov 52, yaw 0, dof 0.15 | the city from the south-west and the south-east: the Terraces' villas or the market beside the cathedral |

The Arrival Terrace's north edge (z 97) is 5 u from the Grand Viaduct's south edge (z 92), the
Viaduct's north edge (z 66.5) 6 u from the Court of Radiance's south edge (z 60.5), and the three
blend over 6 u or more: across each gap the weights sum to 1 or more (above 1 they are normalised),
so walking north the camera glides straight from one framing into the next (a gap between the bands
wider than their blend lets the level's framing back for a moment: the pitch went 22 → 26 → 12
before the arrival vista was moved there, and the weights sagged to ≈ 0.53 between the Court and
the Viaduct before the court's was). The spans' inner edges (x 52, 76) are likewise 8 u from the
Arrival Terrace's sides (x 60, 68), all three blending over 8 u.

**No yaw over a bridge.** A yaw turns the walk basis too (SKY_CITY.md §11 rows 28, 52): a held key walks
along the camera's turned axes, so on a 3–4-u deck a walker drifts into the rails and, at −14…−40,
stalled dead at the bridge mouths (the first look pass's span and landing vistas: 5–6 u in 5–7 s
instead of 16–22) or strayed into the props beside a landing. A vista whose box or blend band holds
a bridge or a bridge's mouth therefore turns 6° at most (a walker from the box's middle still
reaches the mouth on the deck and slides along a rail at 99 % of the speed); the turned,
asymmetric views are the lookouts', whose boxes hold no mouth. Held-key walks with real key presses
across every such vista and bridge (eighteen of them) run at 98–100 % of the walking speed, the
same as before the pass. Every vista's box was also checked for a building, a crown or a banner
between its low camera
and the walker (a raycast from the camera's offset to the walker's 0.9 and 1.6 u points over every
walkable spot of the box): at most 10 % of a box hides the walker, mostly behind a villager.

[`sandbox/vista.json`](../../../sandbox/vista.json) checks them on this level: it reads the level's
own markers, asserts the plain framing outside every vista and each vista's weights and framing
after a teleport into it, walks with real key presses from the Arrival Terrace onto the viaduct
(no jump), runs a story framing round trip and photo mode inside a vista, and ends on Emberfall
(no vistas):

```bash
npm run check -- --page=game.html "--query=level=aurelis&autostart=1" --out=vista --wait=6000 --fps=0 --strict --script=sandbox/vista.json
```

## Regions

34 regions, small places first (the HUD takes the first that holds the player): the eight viaducts'
spans; the Sanctum's places (the cathedral above y 7.4, the Grand Stair, the Court, the two rills,
the Cloister and Morning Terraces), the Sanctum Isle, the Grand Viaduct; the Arrival Dais, the South Lookout, the
Arrival Terrace; the Pond of Aster, the Flower Terraces, the Gardens; the Observatory (above y 6.6),
the Court of Charts, the Athenaeum; the two Crystal Islets; the Dawn Lookout, the Terraces of Dawn;
the Pendant Lookout, the Lantern Market, the Lantern Quay; **Aurelis** over the whole map last.

## People

46 citizens in white, blue and gold, from presets with a `spec` (`LOOK` in the generator: robed men —
the scholar preset without glasses or book, white robes, blue capes lined in gold —, ladies in white
and blue dresses with circlets, priests with staffs and gold cloaks, knights in white tabards and
blue capes, scholars in blue robes, children, elders): the Herald of Arrivals, the Wardens, the
Keeper of the Grand Stair, the High Luminar, the bard (music), the acolyte and the bell-ringer, the
Head Gardener, the poet, the Archivist and the Astronomer, the crystal-tuners, Lady Aurelia, Captain
Ewan, the market's keepers (two shops) and more. No set-piece behaviour (panic, dance, cheer, cower).
The positions keep the level checks' sightlines: no tree stands in the 3 × 9-unit corridor south of
a villager, none just south of a talk spot.

## Lights, particles, critters

The 18 lampposts — since 2026-11-05 the sky city's gilded lampposts, a white marble column under a
gold lantern of lit glass panes that bloom warm white at night (the iron lamp's glass's level), beside the four signposts' gilded style (a
marble post with gold-framed blue enamel plaques under the compass star; [SKY_CITY.md §15](../../contracts/SKY_CITY.md#15-the-street-furniture);
the generator's plan refuses an iron lamp or a wooden sign) —, the cathedral's two portal lamps and the lamps of the three long viaducts (all
night only; the day is fixed at 10:00) and the two islet obelisks' cool lights share the 12 pooled
point lights, so most of the scene's glow is emissive — the gold, the glass, the crystals (also
those set into the undersides' rock), the halos, the beams. Particle areas: gold sparkles at the
court's crystal, round the Dawn Halo, the observatory's gyre, the pond's halo and the crystal
garden; white-and-gold petals over the Gardens of Aster (each fall's mist is its own). Critters: two bird
groups in the Gardens and the Terraces of Dawn's cat — few, because every critter is three meshes
drawn on its own and the wide vistas see them all.

## Environment settings

`timeOfDay` 10, `clock: false`, `weather: 'clear'`, `border: 'none'`, `outerScenery: false`,
`godRays: false` (the Lumen replaces them), `camera { distance 32, pitch 32 }`, `highGround { minY
7.6, pitch 36 }`, `fogScale` 0.45, `soundtrack.explore: 'firstspring'` (the Bells of Evermere's
song, its spring section on a level without frost — the pack is fetched on first use),
`cinematic.streakThreshold` 2.2 (sunlit marble under `?look=cinematic`; checked again under the
materials-and-light pass's brighter bounce: no more streaks), `foliage` (red — on the sky lawns the
sky kit's coral —, white and blue flowers and a few shrubs, in the Gardens of Aster only: they grow
on its lawn beds, in the sky kit's olive sprites), `title` and `titleCamera` — the
panorama at the painting's height: drifting over the Arrival Terrace (64, 96; drifts 6 / 3) at
distance 58, pitch 8, fov 52, the look-at point lifted 14, the drift's yaw centred on −10, the depth
of field × 0.15, so the first frame holds the Grand Viaduct, the whole cathedral inside its halo and
the Lumen rising off the top (the fields of `TitleCamera` in
[`types.d.ts`](../../../src/engine/level/types.d.ts)), gliding into
play at the spawn below it —, and the `sky` object above.

On a sky level the lighting takes the sky city's palette (`SKY_KEYFRAMES` of
[`src/game/sky/SkyLook.js`](../../../src/game/sky/SkyLook.js)) whatever its climate, and the page its
post look (`SKY_POST` there: the Neutral tone curve, a light grade, no grain; given back exactly on
any other level). At 10:00 it lies between the morning and noon keyframes: a deep azure zenith over
a pale, part-grey horizon band kept narrow by the dome's horizon gradient (`SKY_DOME`, which also
makes the dome's own day clouds whiter and fuller 8–30° up); since the materials-and-light pass a
bounce-dominant daylight — a neutral white sun, a dim mauve sky term over a rose-lavender bounce off
the marble floors and the cloud sea, so the shade reads the painting's luminous mauve-rose —, soft
shadows by day, and the fog — the air the far islands, the peaks and the cloud sea fade into —
turned toward a lavender white that keeps the hour (`SKY_LIGHT` there; the level's `sky.haze` gives
the sky surroundings three fifths of it); by day the fog about a third of the game's, at dawn and
golden hour thinner still (the low sun's light reaches the marble unveiled); under a high sun the
day exposure and the sky's fill ease with the vistas' weight (an opened view 3 % under the
keyframes' exposure, its sky fill — the hemisphere's sky colour — a tenth dimmer: the painting's
deeper mid-tones; the plain diorama camera, which sees only sunlit floors, lower still and the
page's warmer grade; golden hour and dawn keep their keyframes' own light), and the magic's lines
burn white-hot by day (its day levels above its night ones). Rain thickens the thin day air (its fog
twice the weather's and its exposure 8 % up, by day: the veil and the light the rain had before the
day fog thinned). The grade lifts the highlights toward a cool white (the lit marble and floor tops
lose the curve's cream and the near-whites clip as the painting's do; the cloud sea's whites are
warmed to match) but spares the gold — a warm, saturated colour takes none of the lift, so the
glowing gold, the halos and the rune circles keep their saturation —, and tints the shadows a
near-neutral rose-violet (the cypresses' darks olive-black, the gold's amber). The values live in
SkyLook.js. The camera dust is a drift of gold motes rising (`SKY_DUST`).

## How it was made

Passes (one function each, in `make-aurelis.mjs`'s run section): **outlines** (each island a union of
noisy ellipses `landBlob`, forced landings, terraces and podiums `landRect` / `landDisc`, the spans
kept void, then `tidy` fills notches and drops spurs) → **base** (every island tile level-12 marble
paving) → one pass per island (paving, plazas, inlay walks, terraces, stairs through `stairs()` —
which refuses a flight off the island —, rills and channels `rillSouth` / `rillSide` and spring
basins `springSouth`, which straighten the rim where a fall pours; the Gardens of Aster's beds
`gardenBed`, the islets' springs `ISLET_SPRINGS`) → **rims** (marble at a void edge takes its rock-sided twin) → the viaducts, the falls, the
props per island, **the needles**, the void → people → signs → **markPaths** (the streets for the
checks, not under buildings) → **balustrades** (along every marble edge one could step off, stopping
short of props and bridge ends) → critters, emitters, vistas, regions → the sightlines → normalise,
key, validate, coverage, round trip.

**Custom legend chars** ([SKY_CITY.md §4.5](../../contracts/SKY_CITY.md#45-tiles-the-levels-own-legend-characters)):
`g G f` (the sky kit's olive lawns, `sky_lawn` — `sky_lawn_flowers` for `f` —, over island rock with a moss lip; `g` the same as `G`, unused), `M`/`N` paving, `P`/`Q` the plaza, `I`/`J` the
gold-inlay walks — each rock-sided at a rim / marble-sided inside —, `W`/`X` blocked plinths, `^ v >
<` marble stairs, `~ o a e` water. Void tiles carry level 12 in the file (the TileMap ignores a void
tile's height; the checks read it as the ground under a viaduct's deck).

**Checks** (`validate`): the shared `checkLevel` with this level's 14 routes (every island reached
from the spawn over the viaducts), at the default bar (warnings; `--strict`: errors); its sky-level
rules — a bridge may span the void, a fall with a `drop` pours into it, floating props hang anywhere,
the sky city's props stand on plinths, the sky cypress (like the arid cypress it was ported from) is
a slender crown (`SKY_CROWN_KINDS`), the sky
buildings stop view rays (`skycityVolumes`) and collide as their builders do, roughly
(`skycityColliders`: the builders' formulas simplified — the cathedral's cross as five boxes, every
spire a circle); `planIssues` (islands apart, the margin, every viaduct's banks at level 12, every
tree of a kind `Owners.js` gives `skycity` — a shared kind is green, an arid one also makes the game
fetch the set-piece kit); `coverage()` (every type and tree kind `Owners.js` gives `skycity`, every
kind and colour of the types, the bridge, fence and waterfall extensions, `opts.y`, the parts of
`environment.sky`, the sky's tile textures, the lawns' included);
the text keys (`keyLevel`, `keyIssueLines`); the byte-stable round trip.

### The tour

Teleport (`__game.teleport(x, z)`) to see each place; the vistas snap on a teleport.

| Place | Point |
| --- | --- |
| The spawn, the Arrival Dais (its vista) | (64, 111.5), (64, 107) |
| The Obelisks of Morning | (64, 99) |
| The Grand Viaduct (its vista) | (64, 86), (64, 79), (64, 67.5) |
| The Court of Radiance (its vista) | (64, 52.5) |
| The cathedral's front (its vista) | (64, 36) |
| The cathedral's west court | (48.5, 27) |
| The Cloister Terrace's lookout (back at the city) | (42, 61) |
| The Gardens of Aster | (21, 56); the pond (12.5, 61); the east terrace's colonnade (26, 70) |
| The Aster / Athenaeum Viaduct (their vistas) | (34, 49.5) / (93, 49.5) |
| The Western / Eastern Crystal Islet | (21, 14.5) / (106, 14.5) |
| The Court of Charts, the Observatory | (108, 58), (116.5, 45) |
| The Dawn / Lantern Viaduct's landing | (24.5, 90.5) / (112, 90.5) |
| The Morning Span / the Quay Span | (45, 98) / (83, 98) |
| The Terraces of Dawn, Captain Ewan's lookout | (24, 100.5), (12, 113.5) |
| The Lantern Market, the Pendant Lookout | (101, 101), (113.5, 111) |
| The South Lookout | (64, 117) |

## How to modify it safely

- Edit the generator, run it, and read the report; never hand-edit `aurelis.json` (the next run
  rewrites it). `--check` must stay byte-identical after a commit.
- `NAME` ('Aurelis') seeds the terrain's noise: never rename it.
- A building hides the ground north of it from the camera (a 10-unit villa ≈ 16 units): the
  Terraces' villas stand in one row at the north for that reason, and the Grand Viaduct has no gate
  at its foot (a gate there stood between the camera and anyone on the viaduct; the Gate of the North
  stands on a north rim instead).
- The cathedral's beam and halos are placed from its height (`SANCTUM.cathedral.h`): the Lumen at the
  terrace + h (the apex is exact), the Dawn Halo at the terrace + `DAWN_HALO.k` × h (0.41: round the
  needles just over the roofs, whose ridge stands at ≈ 0.3 × h), the Lumen crown at the terrace +
  h − 3.2; a new height moves all three, and the vistas' framing must follow (at 56 the viaduct's
  camera, distance 40 and lift 15, holds the apex at the top edge from the viaduct's middle south —
  at lift 13 it left the frame over the northern 60 %; the front and the Court let the needles run
  off the top).
- The Gardens of Aster are a marble parterre: `gardenBed` lays a bed only where the whole 4 × 4
  fits on the island clear of the rim band, the pond, the gazebo and the spring (no slivers); a new
  feature there needs its own clearance in `gardenBed`.
- Keep the vistas' rule of thumb (lift ≈ 0.3 × distance, tan(pitch) / tan(fov / 2) ≈ 0.25–0.3) and
  check every new vista for a building, a crown or a banner between its camera and the walker: from
  the vistas' low cameras a prop up to ≈ 10 u south of a walker hides them (the cypresses, banners
  and the rotunda that did were moved, removed or left outside the boxes). A vista whose box or
  blend band holds a bridge or a bridge's mouth turns 6° at most (a held key walks along the turned
  axes: at −14…−40 the walker stalled at the mouths); put the turned views on lookouts.
- A tall thing hides the ground north of it: the needles stand on north rims, north of their own
  island's walks and of the next island's to the north (`needle_dawn_*`).
- The wide vistas see the whole city: each moving magic prop adds its meshes (`sky/Magic.js`: a
  turning ring 1, gyre 3, crown 2, obelisk or cluster 3, pendant 2, circle 2, beam 2; still — `spin`
  0 — every kind 0; every aura and every still glow card of the level, a pendant's and a gyre's
  always, draw together in one batch), each villager about two (its sprite and its shadow), each
  critter three, each fall a curtain and one mist emitter. Make small or far
  halos, circles and crystals still — `spin` 0 on a far obelisk or cluster saves its 3 calls (the
  body 2, the card 1); the five that still bob are the Court's crystal, the two islets' obelisks and
  the viaduct's two sentinels —, keep the critters in the Gardens, and the islets still (`bob` 0)
  but one.
- Keep every viaduct's banks at level 12 and its span void (`SPANS`, `planIssues`); a new island
  needs a landing `landRect` at each viaduct end.
- Two vistas meant to glide into each other: put their facing edges `b` apart and give both a blend
  of `b` (the Arrival Terrace and the Grand Viaduct, 6 u).
- New props of the sky city get their colliders in `skycityColliders` and, if they are tall, a volume
  in `skycityVolumes` (`tools/lib/levelgen.mjs`), so the walk model and the camera checks see them.
- Light descriptors: keep the lamps ≲ 24; animated props (halos, crystals, rune circles, bobbing
  islets) ≲ 40.
- The gold check (`sandbox/sky_gold.json`) measures fixed views — `sky_gold.js` `VIEWS`: V (64, 84),
  F (64, 38), C (64, 52), P (108, 56), G (18, 57), L (64, 57) and S / E from (64, 104), at their
  framings — and a fixed box round the cathedral's complex (`CATHEDRAL_BOX`: x 45–83, z 9–35.5,
  above y 7.5); its accepted trade-offs fail past `ab9e2d7`'s own values (`G3`) ± `TOL` (a share
  1 point, an over-cap share 1.5, the one-pixel share 2, a median 0.5 px). A change to what those
  views frame, or to the cathedral's place or size, moves them: run the check, and if the change is
  meant, set `G3` again from three runs of it, as the gilding pass's QA did
  ([TESTING_AND_VERIFICATION §8.2.3](../../development/TESTING_AND_VERIFICATION.md#823-the-sky-city--aurelis)).

## Known limits

- 9.2 % of the path tiles (17.6 % by `level:check`, which counts the ground under buildings) are
  behind a building from the default camera — the side courts behind the cathedral's spires, the
  plaza north of the rotunda: a city of towers. A warning, not an error.
- The camera checks know the vistas only as the level's own pitch; the vistas lower the camera, which
  shows more over low things and less behind tall ones.
- The widest vistas see the whole city: up to 284–296 draw calls including the shadow pass (the
  title 296, the spawn and the Arrival Terrace 292), just inside the ≈ 300 budget, with little left
  for more: the villagers (about two calls each, ≈ 90 in such a view) are the largest single item,
  then the level's batches, the falls (a curtain and a mist each) and the moving magic.
- The Crystal Islets' four falls took the draw calls of their crystals' sparkles; from the south
  views they hang behind the Sanctum but are drawn all the same, so the widest views and the title
  keep only a few calls under the budget (see the facts).
- The cloud sea stays at y −26, where the islands' tips reach into it; at −50 (with 55-u falls:
  `CLOUDS_Y`, `FALL_DROP` follows) the undersides hang free in the wide views and the falls run
  longer at no cost in draw calls, but the default camera sees the sea much farther into the fog —
  not taken in the look pass, whose cloud tuning was made at −26.
- Against the painting after the look pass ([SKY_CITY.md §12](../../contracts/SKY_CITY.md#12-the-look-pass)):
  outside the vistas the play camera stays the HD-2D diorama, by design — the panorama shows in the
  eighteen vistas and on the title; gold is 3 % of the Grand Viaduct's frame against the painting's
  6 % (the painting's sits in its near balcony and planters, foreground the vistas lack) — resolved
  by the gilding pass, which about doubled the gold where the painting has it (below; KNOWN_ISSUES
  [Resolved (2026-11-05)](../../ai/KNOWN_ISSUES.md#resolved-2026-11-05)); the upper
  third is less full (0.30 not sky against 0.68: the painting's holds spires and towering islands at
  once); the distant islands' facets read flat at 150–300 u; the clear sky stays a little paler
  than the painting's in the band the vistas see. Since the materials-and-light pass the greens are
  the painting's olive — the sky city's own tree kind and lawns (`skycypress`, `sky_lawn`), the sky
  kit's olive ground detail and islets; green is 0.00–0.05 % of the opened views and the title and
  0.2 % of the Gardens' frame, against 0.9–5.1 % and 13 % before (the painting 0.13 %), the plants'
  hue p50 37–44° (the painting's 42°) — while the shared tree kinds and grasses keep every other
  level's colours; the cloud sea's hollows are lavender-mauve (tone-band ΔE against the painting's
  clouds 4.1–6.2 → 1.5–2.8 on the sea in the opened views and the title) and the far islands a
  lavender white (L50 178–187 → 184–202); the gold and the marble take the sky sheen and the floors screen-space
  reflections (src/engine/world/sky/Sheen.js, FloorReflections.js). The painting shows no other
  hour: at golden hour and dawn the mauve hollows read peach under the low sun.
- The whole frame's tone against the painting (its luma distribution: the earth mover's distance of
  the Rec.601 histograms, 1600 × 900, 10 h), after the tone pass of the materials-and-light pass's
  third round (2026-10-29): front 9.9 at the look pass's end → 8.7 after the second round → 8.3
  (10.1 with the third round's marble and gold before its tone pass), Court 10.7 → 9.4 → 9.2
  (10.9), Grand Viaduct 10.0 → 5.3 → 5.2 (6.5), the title 11.7 → 8.0 → 7.7 (8.8), play after the
  title 10.0 → 5.7 → 5.1 (6.4), the establishing views south and south-west 7.9 / 8.2 → 4.4 / 5.0 →
  3.8 / 4.3; mean luma 183–193 (the painting 185), saturation 0.177–0.230 (the painting 0.241).
  Still short of the painting: its clipped whites (12 % of the frame at ≥ 245 against our 5–11 %),
  the mean luma of the front and the Court (192–193: their floors and marble fill half the frame —
  a deeper trim greys the establishing views' far clouds and the gold), their saturation (0.177 /
  0.179: a stronger grade saturation takes the gold's, the floors' and the trees' tones from the
  painting's). A view wholly in shade (the west side's, in a vista at 0.84 of its weight) reads
  darker than before the tone passes (mean luma 164 → 156): the opened views' trim and dimmer sky
  fill reach it. The rain has its veil and light back (mean luma 154 → 166 at the Grand Viaduct,
  148 → 158 at the Court; 168 / 161 before the day fog thinned). The Gardens of Aster's plain
  frame, darker than the painting with its olive lawns and its pavilion's gold roof, is 10.8 against
  the look pass's 8.4: the plain camera's exposure trades it against the white-floored plain frames
  (each 0.01 less: those 0.7 nearer the painting, the Gardens 0.2–0.3 farther). The plain spot
  (108, 56) itself moved away in the third round (23.1 → 24.5, its whites at ≥ 245 2 → 5.5 %: the
  marble's sunlit sheen and the stronger highlight lift reach the play camera), and the gold's far
  trims, cured of their shimmer, read light and flat (KNOWN_ISSUES SKY-27, SKY-35).
- After the gilding pass (2026-11-04 – 05, [SKY_CITY.md §14](../../contracts/SKY_CITY.md#14-the-gilding-pass);
  render scale 1, against `523da2d`): the gold about doubled where the painting has it — bold gold
  outlines round the cathedral's lancets, arches and gables, gold handrails over white balusters,
  gold window and door surrounds, gold planter rims, the needles' pale gold ribs — and reads at the
  painting's hue (31.7–32.8° against 31.5°); the marble beside it takes a cream glow (the warm
  bounce) and its junctions a crease. The frame's tone moved nearer the painting in every play view
  and the title (the front 7.99 → 6.08, the Court 9.12 → 7.55, the Grand Viaduct 5.20 → 4.20, the
  title 7.60 → 7.42, play after the title 5.04 → 4.66; measured at scale 1, so not like for like with
  the figures above, taken under the governor of then), the all-shade west side came back (29.63 →
  26.96), the plain spot (108, 56) is 22.51 (23.94), the Gardens' frame 9.76 (11.43). Still short:
  the mid band's gold at the front, the Court and eye level (14.4–15.4 % against the painting's 21.3:
  its gold sits in civic windows those views do not frame), the cathedral over the one mask's cap
  (12.5–13.7 % against 8.0: the bold outlines, a reported trade-off), the far views a little warmer
  (est-S 2.93, est-SW 3.92 against 2.64 / 3.45: the bounce's glow on far marble), the mean luma of
  the front, the Court and the title 190–192 (KNOWN_ISSUES SKY-32, SKY-39, SKY-43, SKY-44). Its
  final QA found that at render scale 0.7 the marble beside the gold reads darker, and its whites
  fewer, than `523da2d`'s at 0.7: accepted as a trade-off at the governor's floor, which a quiet GPU
  does not reach (SKY-45). The marble's crease, which its real-key walk had read as lifting the lamp
  streaks' flicker on the floors at night, does not: on a deterministic frozen-frame walk of the
  Court at night the whole flicker is under `523da2d`'s and the crease's own share under 1 % (SKY-29,
  SKY-37).
- The heaps and towers round the city follow the vistas, the title camera and the cathedral, but
  the editor's scenery preview does not rebuild when one of those moves: they stay where they were
  there until the next environment or terrain change (the game is not affected).
- The moving meshes were not counted as a whole in the game. By the builders' per-prop numbers
  (above) the 16 animated props hold ≈ 39 — at the contract's ≲ 40
  ([SKY_CITY.md §11](../../contracts/SKY_CITY.md#11-deviations-recorded-after-the-build) row 18),
  where the build's 36 were well over it: one bobbing islet instead of six, seven still halos, four
  still circles and a still crystal cluster.
- The checks' colliders of the sky props are simplified: the cathedral's porch and steps count as
  blocked there, though the player climbs them to the doors in the game.
- The world map and the minimap paint the islands, the buildings (white and gold), the viaducts and
  the balustrades, but the void in their dark void colour; the world map's 34 region names crowd
  where the regions are small (KNOWN_ISSUES SKY-04).
- The editor's 3D preview shows no vistas (it has no game camera rig): they are seen in play or a
  play-test only.
- The level plays in English only (not in `SHIPPED_LEVELS`: no ja / zh tables).
