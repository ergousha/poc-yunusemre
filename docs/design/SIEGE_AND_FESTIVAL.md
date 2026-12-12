# Siege and festival

The burning village and the bonfire festival of *Vanquish the Evil Dragon*
([contract](../contracts/DRAGON_CAMPAIGN.md) §2.1, §2.3, §6.3): arid houses of adobe, whitewash and
sandstone under terracotta and flat roofs, damaged, gutted and burning; fires of every size with
their sparks, smoke and light; wreckage, a dragon's bones, garlands of pennants and paper lanterns;
villagers who run and cry out in panic, cower, dance and cheer. This page is the design of those
set pieces — what each is made of, how they stay cheap (a burning village of a dozen houses and
twenty fires draws its fire in three draw calls), what the game and the editor must do with them,
and how to test and tune them. Every number was read from the code; change it there and here
together.

| | |
| --- | --- |
| **Status** | Built 2026-10-15 by the siege package of the dragon campaign's wave 1; the villagers' calm after the victory, the barks' silence in cutscenes and their fixed-step reproducibility added 2026-10-15 (the reviewers' fix round). |
| **Audience** | The campaign's author (placing the set pieces), artists tuning them, engineers touching houses, fires, villagers; AI agents. |
| **Source of truth** | [`textures/buildings.js`](../../src/engine/pixel/textures/buildings.js) (the building textures), [`props/House.js`](../../src/engine/world/props/House.js) (`ruin`, `burning`, `flatRoof`, the arid trims), [`props/SetPieces.js`](../../src/engine/world/props/SetPieces.js) (`fire`, `debris`, `garland`, the decal atlas, the paper lanterns, the fire-lit glass), [`props/FlameBatch.js`](../../src/engine/world/props/FlameBatch.js) (the instanced flames, glow cards and sparks), [`fx/presets/siege.js`](../../src/engine/fx/presets/siege.js) (the smoke), [`pixel/FestivalPoses.js`](../../src/engine/pixel/FestivalPoses.js) (the festival sheet), [`game/Npc.js`](../../src/game/Npc.js) (panic, dance, cheer, cower, the calm, the barks, a villager's world facing), [`game/siege/strings.js`](../../src/game/siege/strings.js) (the barks). |
| **Related docs** | [OBJECT_CATALOG.md](../specs/OBJECT_CATALOG.md) (the `house`, `fire`, `debris`, `garland` and `npc` fields) · [Visual design](VISUAL_DESIGN.md) · [Performance](../architecture/PERFORMANCE.md) · [STORY_SCRIPT.md](../specs/STORY_SCRIPT.md) (`pose`, `bark`) |

---

## 1. Goals and constraints

- **The HD-2D diorama, on fire.** Every piece is pixel art at 16 px per unit painted from ramps in
  the engine's style (cool, saturated shadows, warm lights, the key light from the upper left), so
  a burning adobe village stands beside Emberfall and Cinderwatch Pass without a seam.
- **Nothing else changes.** An intact house of the old walls and roofs builds exactly as before:
  every random choice of an intact house still comes from its RNG in the same order — the siege's
  own choices come from a second RNG (`house:siege`). Campfires, torches, hearths and candles keep
  their `createFlame` billboards. The six shipped levels' geometry, lights, emitters, sheets,
  colliders and programs were hashed before and after: identical (§9).
- **Opt-in.** The new textures are painted on demand (none is in `TEXTURE_NAMES`); the three fire
  materials, the decal atlas and the lantern paper exist only on a level with the set pieces; the
  festival sheet only for a villager that needs a pose; the `siege` string table only once a
  villager barks.
- **Cheap enough for a burning village in the budget** (≤ ~300 draw calls with the shadow pass):
  fire is instanced (§4), a fire or a burning house costs one particle emitter (its smoke), at most
  12 point lights are shared by the pool as everywhere.

## 2. The building textures

Six textures, registered by name ([`Textures.js`](../../src/engine/pixel/Textures.js) `DEFS`),
painted on demand, each with its height field (→ normal map):

| Name | Size | What it is |
| --- | --- | --- |
| `adobe` | 64 × 64 (4 × 4 u) | sun-baked mud plaster: two trowel levels a step apart with a lit / shadowed rim, a broad tone drift (ordered dither), pores, straw flecks, hairline cracks, and two patches where the plaster fell and the mud bricks (8 × 4, running bond) show |
| `whitewash` | 64 × 64 | lime-washed plaster on the same painter, a cooler white ramp, worn thin in a few ragged patches that show the ochre adobe beneath |
| `sandstone_brick` | 32 × 32 (2 × 2 u) | ashlar in 8 px courses (they line up with `LEVEL_HEIGHT` and the plinth): per-block cream, ochre or rose ramp, bevelled rounded edges, tooling dots, honeycomb weathering pits, iron stains, chips |
| `charred_wall` | 32 × 32 | the sandstone ashlar after a fire: soot in vertical tongues, char in the joints, a few blocks spalled — a rounded flake of the face gone, the pale stone under it with a dark upper lip and a lit lower edge |
| `roof_terracotta` | 32 × 32 | mission barrel tiles: columns of convex caps (tapering to 4 px toward the ridge, 5 px at the lip) over concave pans, 8 px courses, each cap's lip lit and casting a shadow on the course below; sun-faded, dark and lichened tiles, sand in the pans |
| `roof_charred` | 32 × 32 | the barrel tiles burnt: soot-black with the clay's warmth left on some, ash on the lips, broken caps showing the batten and the dark beneath, a few ember hairlines that glow (an emissive mask: orange-red day and night) |

The roofs' names start with `roof_`, so the snow cover treats them as roofs. The arid walls give a
house a sandstone plinth by default (`charred_wall`: a charred one), soft corner pilasters and a
darker splash band at the foot (`adobe`, `whitewash`) or quoins (`sandstone_brick`,
`charred_wall`).

## 3. Houses: `flatRoof`, `ruin`, `burning`

All three are optional `house.opts` fields with no default (absent from every level that does not
use them); numbers are clamped (`ruin` rounded to 0–2, `burning` 0–1).

- **`flatRoof: true`** — no gables, no pitched roof: a deck at the eave in the wall's own plaster
  (darker), a parapet round it with a lit top, vigas (round beam ends) jutting from the long walls
  under the deck, a wooden water spout through an end wall, a squat rounded chimney (with smoke
  when the house is intact), and a ladder against an end wall of a one-storey house (70 %); a
  two-storey flat-roofed house has no jetty and, when intact, a timber balcony on its upper floor
  (75 %: a plank floor on beam ends, posts, a rail with balusters, a striped rug hung over it).
- **`ruin: 1` (damaged)** — the roof is built as panels (the intact slab's UVs, panel by panel)
  with one or two holes per slope whose rims are charred (`roof_charred`), charred rafters and the
  dark attic under them; the windows are dark and broken (shards in the corners), their shutters
  hang askew or are gone; soot plumes over the openings, cracks, a charred beam fallen against a
  wall, scorched ground at the foot of the walls, a cold chimney (no smoke), no lantern, no
  flower boxes. A flat roof gets a hole in its deck and loses parapet courses instead.
- **`ruin: 2` (gutted)** — the walls are built as courses 0.5 wide and 0.26 thick whose tops
  follow a broken profile: the front (with a door there on a narrow house, the back) torn open
  down to the ground floor near one end, the corner at that end collapsed into both walls that
  meet there, ragged tops elsewhere — masonry breaks along its block rows, plaster anywhere. The
  courses keep the intact wall's texture phase outside and are sooty inside; windows or a door
  whose wall is gone are not drawn (no door: nothing to knock on). Only a stub of the roof frame
  stands at the far end (panels, rafters, the ridge beam, the gable and chimney of that end);
  inside: an ash floor, rubble, fallen beams; outside, rubble below the tear.
- **`burning`** (0–1, how fiercely) — flames at the roof's fires (each hole's middle; along the
  ridge of an intact roof; on a flat deck), out of the tops of a share of the windows (25 % + 60 % ×
  `burning`, the upper floor first), and up from the floor of a gutted house; the biggest carry a
  glow card; showers of sparks over each; every window glows with the fire (an orange-red
  emissive by day too: `FIRE_WINDOW_GLOW` `{ day 2.2, night 2.8 }`); a `smokeDark` column; one
  flickering fire light (`#ff7a2e`, intensity 8 + 12 × `burning`, range 9 + 5 × `burning`,
  flicker 0.65, `nightOnly: false`) marked **`fire: true`**, which ObjectBuilder keeps whatever
  the house's `light` says and gives a fire's priority (0) — §8.

A damaged or burning house is ≈ 2–4 × the triangles of an intact one (the roof panels, the
courses); a dozen of them is ≈ 60 k triangles.

## 4. Fire: the instanced flame batch

A fire is drawn by [`FlameBatch.js`](../../src/engine/world/props/FlameBatch.js), never by
`createFlame`:

- **Flames** are the engine's own: the same fragment bodies as `Flame.js` (`FLAME_BODY` /
  `GLOW_BODY`, split out of its shaders without changing a byte of them), but a flame's base point,
  width, height, seed, intensity and speed are per-instance attributes. Any number of flames share
  one draw call and one program; their glow cards another.
- **Sparks** — the embers rising off a fire — are a third instanced mesh: each spark's start in a
  disc, its rise (accelerating a little), the wind's drift, a wobble, its cooling from gold to red
  and its twinkle come from its seed and the time on the GPU. A fire needs no ember emitter.
- A prop collects its fire in a `FlameSet` (`add(flame)`, `spark(spray)`) and adds `set.build(f)`:
  at most three instanced meshes on the factory's three shared materials. **A world merges them**
  (`mergeFlames(factory, results)`): every prop's fire into one flame mesh, one glow mesh and one
  spark mesh for the level — 3 draw calls for the whole burning village. A merged prop whose root
  is hidden (a live story group that went away) has its instances collapsed, checked as the batch
  draws (a change shows from the next frame). The editor keeps each prop's own meshes.
- **Smoke** is the one emitter a fire costs: `smokeDark` over a blaze and a burning house (soot
  black, greying and swelling as it climbs, leaning with the wind), `bonfireSmoke` (lighter, lit)
  over the bonfire, `smokeWisp` from embers; none from a brazier. None is named `smoke`, so World's
  chimney override leaves them alone.
- **Light**: one descriptor per fire (`nightOnly: false`, priority 0 for `fire` objects and for
  a house's `fire: true` light), shared by the 12-light pool like every light.

The three fire materials (`luminati:flameBatch`, `…Glow`, `…Sparks`) exist from the build on, so
they compile in the level's warm-up: the program count after a tour equals the count at load.

## 5. Set pieces

**`fire`** (`opts.kind`, `size` 0.3–6, `smoke`, `light`, `intensity`, `distance`, `seed`):

| Kind | Base | Flames | Sparks | Smoke | Light (at size 1.5) | Collider |
| --- | --- | --- | --- | --- | --- | --- |
| `blaze` | charred beams heaped on an ash bed over coals, sooty stones, a scorch mark | a big tongue and three smaller | 12, rising 2.2 × size | `smokeDark` | 14 / 10 u | 0.36 × size + 0.2 |
| `bonfire` | a ring of 14 stones, a bed of coals, a teepee of 9 logs (bark, charred up top), spare logs | one tall and five round it | 22, 3.2 × size | `bonfireSmoke` | 22 / 14 u | 0.62 × size + 0.2 |
| `brazier` | a carved sandstone pedestal, an iron bowl of coals on three feet, ring handles | two | 5 | — | 10 / 8 u | 0.3 × size + 0.2 |
| `embers` | a smouldering mound: ash over dull coals, charred stubs, a small scorch mark | three small | 6 | `smokeWisp` | 6 / 6 u | none |

The coals are the library's `embers` texture with an orange emissive (the hearth's), duller under
the open embers.

**`debris`** (`opts.kind`, `size` 0.3–8, `charred`, `rotation`, `seed`): `rubble` (a heap of
broken masonry, roof tiles, a plank), `cart` (turned over: the bed upside down, a wheel up on its
axle, the other in the dust, the shafts, sacks, a crate and a cask spilled), `timbers` (fallen
roof beams, charred ones with glowing ends), `wall` (a stub of masonry with a stepped broken top,
cracks and rubble), `tent` (a market awning torn down: the striped sheet slid off its posts, its
edge torn, a crate tipped over, fruit rolled out), `bones` (a dragon's skeleton lying on its side:
the spine's vertebrae with their spines, the ribs arching up and over the ground behind like the
beams of a fallen hall — some snapped —, a horned skull, the jaw fallen apart, loose bones; at
size 1 it is 7.2 u long and its ribs stand 1.3–2.8 u high; the ground under the ribs stays
walkable), `barricade` (a cheval-de-frise of sharpened stakes with a crate and a barrel). A charred
piece (but the awning and the bones) lies on a scorch mark.

**`garland`** (`opts.kind`, `sag`, `posts`, `height` 3.4, `seed`): a rope between two posts with
cross-arms, carrying `pennants` (two-sided triangles and swallow-tails on `linen` in crimson,
saffron, sky, sage and cream), `lanterns` (ribbed paper lanterns, three papers — red, gold, cream
— from one atlas used as map and emissive map, so each glows its own colour at night:
`{ day 0.08, night 1.5 }`) or `both`.

**Decals** — one atlas (128 × 64, alpha cut-out, polygon offset; one batch for every decal of a
level): two soot plumes (over windows and doors), a large and a small scorch mark (burnt earth,
never a flat black), a crack cluster.

## 6. Villagers

| Behaviour | What it does |
| --- | --- |
| `panic` | runs (2.6–4.2 u/s) to random points of its wander radius; at each it cowers a moment (30 %) or looks round and runs on; four times a second it checks for a living foe within 5.5 u (`game.combat.enemies`) and for an enemy telegraph circle it stands in or next to (the combat's marker table — a sky dragon's fireball, a slam) and flees away from it (a point 3–5.5 u off, within 1.5 × its wander radius of home), turning again if it was fleeing toward it; barks; calms down after the victory (below) |
| `cower` | crouched at home (back home first if pushed), now and then looking up; whimpers; calms down after the victory |
| `dance` | the 4-frame dance at home, turning, now and then a few steps across the dance floor or a cheer; shouts |
| `cheer` | bursts of cheering (a jump with both arms up) with breaths between, facing its own way; shouts |

**The victory.** On a combat level whose every foe has fallen or is out of play (a pooled add not
spawned, a group the story took away — `alive && sprite.visible` false for all of
`game.combat.enemies`, worked out once per frame per level), a `panic` or `cower` villager calms
down: it turns to the player and cheers in relief for 1.5–3.5 s, then idles and takes short walks
within 2.5 u of home (its own wander radius if smaller: a cowering villager stands where it is),
glancing at the player near; it barks relief lines for 45 s, then keeps quiet. Foes back in play (a
waystone rest revives them, the story brings a group) send it back to its panic or its corner. A
level without a combat never calms its set piece — no foes ever came. On Sunhallow this is the
moment the last pack falls (`routed` 7): the victory cutscene opens on a calm village.

`npc.panicking` (a getter: a `panic` villager there, not talking, not held by a script — a walk, a
pose —, not calmed by the victory) is what the `crowd` ambience counts near the camera. The story's `pose <who> cheer | dance |
cower | kneel | bow` (StoryRunner `POSE_PLAYS`) plays a villager's festival sheet: `cheer` and
`dance` by their animations, `cower`, `kneel`, `bow` by their `poses` columns, the villager
directed meanwhile (its behaviour waits) and released at the run's end.

**Facing** (every villager, not only the set pieces'). A villager faces a **world** direction,
`npc.facing` (unit x, z; from the level's `facing` — `down` is +Z —, its walks, its glances at the
player, its look-rounds, a talk), and its sprite's row is that direction seen from the camera:
chosen again whenever the camera yaw moved more than ≈ 3° since the row was chosen
(`globalUniforms.uCameraYaw`, once per update, idle, talking, directed or posed alike). So a
villager who faced the hero still faces the hero after a story `shot` from the far side (its back
to the camera when the hero stands beyond it), a `pose` plays in the row of that facing
(StoryRunner `_applyPose` reads `sprite.direction`), and turning the camera with Q / E turns idle
villagers' rows with it (before, an idle villager kept the row it had on screen). `faceWorld(dx,
dz)` and `faceDir(name)` turn a villager; a row set on its sprite from outside (the story's `face`
today, a member leaving the party) is taken as the world direction it shows from the camera at
that moment.

**Barks** come from the `siege` string table (en / ja / zh: ten panic lines, three whimpers, five
of relief, six cheers) through the story UI's `emotes.bark` (a story level's), every 4.5–9 s per
panicking villager (7–13 cowering, 6–12 relieved, 8–16 cheering), at most one in the whole village
every 1.8 s, only within 15 u of the player, never a line among the last few, and **none while a
dialog window is open** (a cutscene's line, a conversation) or the game is not in play: the timers
run on and the barks resume after — between a cutscene's lines the village keeps crying (the
opening) and cheering (the festival). What is decided — when,
who, which line — is game state and the same in every run: each villager draws it from its own
**bark RNG** (seeded `bark:<id>`, never the movement's RNG), the gap and the recent lines are the
**level's** (a `WeakMap` by its TileMap: a travel starts afresh, a room set aside keeps its own),
and the gap is read a hair under 1.8 s (`elapsed` differences carry float error: two barks exactly
108 fixed steps apart read alike however long the game ran). Only the drawing waits for the
language's glyphs (loaded at the first bark decided; until then a decided bark is not shown).

**The festival sheet** ([`FestivalPoses.js`](../../src/engine/pixel/FestivalPoses.js)) is the
plain sheet's six columns byte for byte plus nine poses — `cower`, `cheer0`, `cheer1`,
`dance0`–`dance3`, `kneel`, `bow` — composed per direction from the combat sheet's poses (the
engine's own character painter: arms raised to cast, flung wide in a spin, one arm up in a
wind-up, the crouched tuck), lifted for a hop, the legs folded for a kneel, the head and shoulders
lowered for a bow; texture `character:<preset>:festival`; `poses` (every column's pose name →
its column: `idle0` … `walk3`, `cower`, `cheer0`, `cheer1`, `dance0`–`dance3`, `kneel`, `bow`);
animations `cheer_<dir>`, `dance_<dir>` and the held `cower_`, `kneel_`, `bow_<dir>` for all four
directions. A villager gets it when its behaviour is one of the four, or its definition says
`festival: true`. `createFestivalSheet(spec)` takes any `createCharacterSheet` spec, so the
player or a party member can wear it too on a peaceful level where a script poses them (their
plain sheet's pixels are its first six columns: idle, walk and run play as before) — see §8.

## 7. Placing them (for the author)

- A burning village reads best with smoke columns spaced out: give the biggest houses `burning`
  ≥ 0.6, the rest 0.2–0.5 or none; scatter `blaze` fires (size 1–2) on rubble and at house corners,
  `embers` where something already burnt out.
- `ruin: 2` with the door on the front of a house narrower than 4.6 u tears the back instead.
- The festival's fires are out: `embers` with `light: false` and their wisps, `brazier` and the
  `bonfire` carry the light; `garland` lines at 3–4 u over the square, `lanterns` along the streets.
- A villager the festival's script poses but who does not dance or cheer needs the festival sheet:
  see §8.

## 8. What the game, the world and the editor do with them

| Where | What |
| --- | --- |
| `World._mergeSteps` | after `mergeStatic`: `this.flames = mergeFlames(this.factory, this.results, { name: 'village:flames' })`, its object added to the root, disposed in `World.dispose` — the level's fire in three draw calls (without it each burning prop draws its own three) |
| `Game` (`_npcCtx`) | `game: this` beside `player` and `chickens`: a panicking villager reads the combat's foes and danger circles and barks through the emotes |
| `ObjectBuilder.build` | a light descriptor with `fire: true` (a burning house's) is kept when the house's `light` is off, with `LIGHT_PRIORITY.fire` |
| `npcDef` / the director | `festival: true` for a villager a script poses (`pose <who> …`) whose behaviour is not one of the four |
| `Player` / `PartyMember` | on a peaceful level whose scripts pose them (the festival): their sheet made with `createFestivalSheet(spec)` instead of `createCharacterSheet(spec)` — the same spec; a combat level keeps the combat sheet, whose `cast` / `wind` / `tuck` columns the runner already uses |
| the editor's light count | a house with `opts.burning` > 0 counts one light |

## 9. Budgets and measurements

Measured on the GTX 1060 at 1600 × 900 (headless, the noon test village of `sandbox/siege.js`: 12
houses — 9 damaged or burning —, 20 fires, 10 debris, 12 villagers, 56 × 48):

- **Draw calls** with the shadow pass: 188–193 over the square and the whole village, 147–178 at
  its edges (the instanced fire: 3; before the sparks replaced the ember emitters, 219);
  the 80 × 72 variant (big-level batching): 125–145.
- **GPU** (`postfx.timingsMin`): scene ≈ 2.1 ms, DOF ≈ 1.2 ms, bloom ≈ 0.3 ms, output ≈ 0.2 ms.
- **Programs**: constant after the tour at noon and night (54 on the test village; 55 at the
  festival; +3 for the fire materials over a level without set pieces).
- **CPU**: twelve villagers' updates ≈ 0.01 ms per frame (0.005–0.010 with the victory check and the
  facing that follows the camera).
- **Fixed step** (`&fixedstep=1`, `sandbox/fix_siege.determinism.json`): Sunhallow built afresh
  and played 900 frames with the player among the panicking villagers hashes the villagers
  (positions, states, animations, bark timers, both RNGs' next draws), the foes, the party and
  the player alike in every run and language — twice per page (the second after a travel back to
  Sunhallow) and across pages in en, ja and zh (`ba6ddf71`; with the granary's pack killed at
  frame 420, `55b4e611`); the first run's first bark (frame 226) is decided while the glyphs load
  and not drawn, the second run draws all four, the hash the same. Before the fix the two runs in
  one page parted at frame 750 (the barks drew from the movement RNG only once the glyphs were in,
  and the village's last bark and recent lines outlived the travel).
- **Nothing else changed**: Emberfall, Willowmere, Brightwater, Gildhaven, Starfall Vale and
  Cinderwatch Pass hash the same before and after (meshes' geometry and names, light descriptors,
  emitters, villager sheets, colliders; programs 57 / 54 / 57 / 59 / 59 / 63).

## 10. Testing

`sandbox/siege.html` builds the test village in the page and plays it in the game
(`?case=burning|siege|festival|intact|big|gallery|gallery-night`); `?mode=sheets` shows every
preset's festival sheet with its plain columns compared byte for byte.

| Script | Query | Checks |
| --- | --- | --- |
| `siege.burning.json` | `--page=sandbox/siege.html --query=case=burning --fps=0` (also `case=big`) | the fire batch merged (flames, sparks, 3 meshes), emitters, lights, draw calls per view, GPU timings, programs equal at load and after the noon and night tour; screenshots |
| `siege.festival.json` | `--query=case=festival --fps=0` | festive villagers on the 15-column sheet, their animations, the lanterns and the bonfire at night, programs |
| `siege.panic.json` | `--query=case=siege --fps=0` | barks within 9 s, a villager fleeing a foe and a danger circle, the story's `pose … cheer` and `kneel` on the festival sheet (the frames shown, the villager directed and released), the villagers' CPU cost |
| `siege.combos.json` | `--query=case=intact --fps=0` | every house option combination (walls × roofs × flat × ruin × burning × storeys × gable front × door) and hostile numbers, every fire, debris and garland kind with hostile sizes: no exception, no non-finite vertex, light, emitter or collider, one fire light exactly when burning |
| `siege.editor.json` | `--page=editor.html --query=new --fps=0` | the gallery in the editor's 3D view (every set piece built), a burning house selected, a bonfire resized, the 2D map |
| `siege.gallery.json` | `--query=case=gallery --fps=0` | close-ups of the twelve houses and the props row (art review) |
| `siege.sheets.json` | `--query=mode=sheets --fps=0` | the festival sheets' plain columns equal the plain sheets byte for byte |
| `fix_siege.relief.json` | `--query=case=siege --wait=0 --fps=0` (also `--lang=ja`, `--lang=zh`) | panic barks first; every foe killed (`combat.kill('all')`): nobody panicking, every set-piece villager calmed and cheering, then only relief barks, then idle and short walks near home; the foes back (`combat.reset()`): panic again, no relief bark; screenshots |

In the game (helpers [`sandbox/fix_siege.js`](../../sandbox/fix_siege.js), `window.FS`; Sunhallow
of *Vanquish the Evil Dragon*):

| Script | Query | Checks |
| --- | --- | --- |
| `fix_siege.determinism.json` | `--page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&fixedstep=1" --wait=0 --fps=0` (also `--lang=ja`, `--lang=zh`) | fixed step: the opening skipped without a frame, Sunhallow built afresh (a travel, frames stepped only while it is swapped) and played 900 frames — twice, the two hashes (every 150 frames and at the end) equal —, then once with the granary's pack killed at frame 420; compare the hashes between runs and languages (§9) |
| `fix_siege.facing.json` | `--page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1" --wait=0 --fps=0` | Mira held, turned to the hero (south) at yaw 0: the down row; the story's `shot … yaw 180`: the up row (her back to the camera, the hero beyond her), `pose mira cheer` there in the `cheer_up` row and at yaw 90 in a side row; then Emberfall: every villager's row is its world facing seen from the camera at load and after holding Q (7 of 8 rows turn with the camera); screenshots |
| `fix_siege.calm.json` | `--page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1" --wait=0 --fps=0` (also `--lang=ja`, `--lang=zh`) | barks in free play; barks go on during a cutscene without a dialog window (`story.run(['wait 12'])`), none while a dialog window is open (Tobin's talk held open 10 s), back within seconds after; every pack killed: nobody panicking, everyone calmed (or directed by the cutscene), no running or cowering, no villager bark over the victory cutscene's lines (dialog open) from the last kill to the Wyrmspine; screenshots |
