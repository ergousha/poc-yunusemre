# Vanquish the Evil Dragon — build contract

> **Purpose.** The binding contract for building the campaign *Vanquish the Evil Dragon* and the
> engine and game features it needs: the experience, the story beats, the two levels and the
> festival variant, every new name (object types, enemy kinds, classes, story commands, tracks,
> sounds, textures), the interfaces between the packages, file ownership, invariants and the
> verification each package owes.
>
> **Audience.** Whoever builds or reviews one of its packages (§4); later maintainers. After the
> build, the code and the per-feature docs are the truth; this file keeps the
> decisions and the package map (like [COMBAT.md](COMBAT.md) and [../specs/PARTY.md](../specs/PARTY.md)).
>
> **Status.** Revision 2, 2026-10-15 — **as built.** Revision 1 was written before the foundation
> commit (`dda80f7`); the campaign was then built by ten packages, played and reviewed, and
> corrected in a fix round.
> The text keeps the plan; where the build differs, the place says so (*as built*) and §10 lists
> every deviation. §11 says where each part is documented now — those docs and the code are the
> truth.

---

## 1. The experience

A cinematic high-fantasy adventure in an **arid mountain range** (Medieval Sword and Sorcery / High
Fantasy). A party of four high-level heroes defends a burning village from a monster invasion while
an evil dragon rains fire from the sky, climbs the mountain at golden hour through waves of
monsters, faces the dragon at its lair and ends the night at the village's bonfire festival.

**Quality bar: AAA, in the engine's HD-2D pixel-art style.** Every new asset is procedural pixel
art at `PPU` 16 that holds up next to Emberfall and Cinderwatch Pass (screenshots in
`docs/assets/screenshots/`): rich ramps, clean silhouettes, readable at 1600 × 900, lit and
shadowed in the diorama. Battles are spectacular: big area spells with layered FX (ground
glyphs, bursts, rings, pillars, debris, light, shake, sound), hit-stop and readable telegraphs.
Every cutscene is directed: shots, camera moves, timing, music cues, title cards.

| Fixed | Value |
| --- | --- |
| Campaign | `vanquish-the-evil-dragon` (folder `public/campaigns/vanquish-the-evil-dragon/`), name **Vanquish the Evil Dragon** |
| Generator | `tools/make-vanquish-the-evil-dragon.mjs` (deterministic, `--check`, `--out=`, `--force`, keys every text) |
| Look | the cinematic look by default (`campaign.json` `look: "cinematic"`, §5.1) |
| Time | fixed per level: the village at **noon** (12.0), the mountain at **golden hour** (17.3), the festival at **night** (21.0); `T` and `R` do nothing in this campaign (§5.1 `controls`) |
| Party | the player **Aldric** (a swordsman, kit `swordmaster`), **Sister Seraphine** (class `cleric`), **Lyra** (class `icemage`), **Brannoc** (class `greatshield`); all level 10 from the start |
| The dragon | **Vorthrax, the Ashen Tyrant** — a shadow in the sky (`skyDragon`, cannot be attacked) until the lair, then the boss (`dragon` kind) |
| Monsters | level 1: medium, strong (`drakeborn`, `ashhound`, `wyrmcaller`) besieging houses in groups of 3–5; level 2: small swarms (`kobold`, `whelp`, `emberimp`) in waves. **Nothing respawns.** |

## 2. Story beats (the author writes them in the story language; the director makes them possible)

### 2.1 Sunhallow, noon — chapter `siege` ("Chapter One", "Fire over Sunhallow")

1. **Opening cutscene** (`arrive`, `once`; a new journey starts here). The three companions join
   (`party join … as <class> <preset>`) before the first frame shows. Black → fade in on a **low
   shot from behind** the party on the south road (`shot on player yaw 0 pitch 9 dist 9 fov 32
   lift 1.2`); the party walks north toward the village (`walk player <place> nowait`; members
   follow the player's trail); the camera **cranes up** while they walk (`shot … pitch 24 dist 20
   6`). Ahead, the village burns: smoke columns, roof fires, villagers running in panic and crying
   for help (`panic` behaviour + barks + the `crowd` ambience), monster groups hacking at houses
   (they animate during the cutscene: combat's *ambient* step, §6.4). The dragon's **shadow sweeps
   across the road** and a fireball explodes near a house (the sky dragon's ambient volleys, §6.5,
   plus `effect fireball <place>`). Title card: *Vanquish the Evil Dragon*.
2. **Mira runs to the party** (a villager, `walk mira <place> run`), out of breath: monsters came
   down from the mountain at dawn and are tearing Sunhallow apart; the dragon circles above and
   now and then hurls fire at the ground — you can only see its shadow. Each companion answers in
   character (Brannoc steady, Lyra wry, Seraphine kind); Aldric gives the order. Quest `defend`
   starts; `shot reset`; `music siege`. Combat begins.
3. **The battle.** 7 groups (3–5 medium monsters each) besiege houses; each group turns on the
   party when it comes near. Villagers keep running and crying; the shadow keeps passing and
   fireballs keep falling (telegraphed, they hurt the party). Each `cleared` group: a background
   event (`var routed + 1`, a toast, a villager's grateful bark). Quest goal "Packs driven off
   (${routed} of 7)".
4. **Victory** (`change`, `if: routed >= 7`, `once`). Cutscene: the last monster falls; the
   dragon's roar; `set village-saved` → the sky dragon **leaves north** (its shadow speeds off over
   the mountains, §6.5); the camera follows it north and tilts up to the peaks. Mira runs over and
   thanks the party; the dragon's lair is in the **Wyrmspine**, the northern mountains. The party
   resolves to end it before nightfall. Quest `defend` done, quest `slay` starts. Fade out; title
   card "Golden hour"; `travel wyrmspine trailhead`.

### 2.2 The Wyrmspine, golden hour — chapter `ascent` (`when: village-saved`)

5. **Arrival cutscene** (`arrive`, `once`): a crane shot down the long golden road to the peaks,
   the dragon's shadow far ahead; party lines; `music ascent`.
6. **Waves.** 6 waves of small monsters: crossing an `enter` event's rect sets `wave-<n>`; the
   wave's groups (`when: wave-<n>`, `swarm: true`) appear ahead (or from the flanks, once behind)
   and rush the party in packs. A short cutscene or a bark announces each ("Here they come!").
   The shadow keeps harrying the climb with fireballs. A ruined watchtower half-way up has a
   waystone (a checkpoint; with `respawn: false` resting only heals).
7. **The lair** (`enter`, `once`): the path opens onto the Ashen Throne, a caldera of black rock,
   bones and old treasure. Cutscene: the party halts; the camera tilts up; a roar; the shadow
   circles and **converges** on the landing point; `set dragon-descends` → the sky dragon is gone
   and the boss group (`when: dragon-descends`) plays its **descent intro** (combat's ambient
   step runs it during the cutscene): it drops out of the sky, lands with a shockwave and dust,
   roars (shake, flash). Title card: *Vorthrax* / *The Ashen Tyrant*. Party lines. The cutscene
   ends → the boss fight (boss bar, `music dragon`).
8. **The boss** (§6.6): three phases on the ground and in the air.
9. **Death** (`cleared`, group the boss): cutscene: `slowmo 0.3`, the dragon's death throes on
   camera, `flash white`, `fade out 2.5 white`, `slowmo 1`; `set dragon-slain` (chapter
   `festival`); `travel sunhallow festival`.

### 2.3 Sunhallow, night — chapter `festival` (`when: dragon-slain`, variant `sunhallow-festival`)

10. **The bonfire festival** (`arrive`, `once`): the fires are out, the houses still scarred but
    hung with bunting and lanterns; a great bonfire in the square; villagers dance (`dance`),
    cheer (`cheer`), musicians play; Lyra lets loose frost fireworks (`effect fireworks …`). The
    camera orbits the bonfire (`shot … orbit 6`); Mira, the elder and each hero say a last line;
    `music festival`. A sequence of title cards rolls as credits; `ending victory The End`.

## 3. Levels (built by the generator; the author designs them)

All three files are outdoor, `environment.climate: "arid"` (§5.2), `border: "forest"` (the climate
turns the border into junipers, dead trees and rock spires), `clock: false`.

### 3.1 `sunhallow` — Sunhallow, a village at the foot of the mountain (88 × 96, the start)

- **South** (rows ≈ 80–95): the dry valley road the party enters on (spawn and entrance
  `south-road` near the south edge, facing up); scrub, junipers, boulders, a dry riverbed.
- **Centre**: the village on a terraced slope — 12–16 buildings (adobe and sandstone, terracotta
  and flat roofs, timber balconies), most **damaged** (`ruin`) and **burning** (`burning`): a
  square with a well and overturned market stalls, a temple with a bell tower, a small spring and
  palms, granary, smithy, the elder's house; rubble, carts, scorched ground. 7 monster groups at
  7 houses.
- **North** (rows 0–12): the road climbs out of the village between cliffs toward the pass — the
  campaign seam to `wyrmspine` (an `exit` with `requires: village-saved`, and the story's
  `travel`).
- **East / west**: sandstone cliffs and mesas rising 6–14 levels, spires, terraces.
- Villagers: 12–18, most `panic`; Mira (the messenger), Elder Hesk, a few named ones with `talk`.
- Lights: pooled (fires everywhere); priority on the nearest.

### 3.2 `wyrmspine` — The Wyrmspine (96 × 160, large; *as built* 96 × 128, levels 9 → 25 — the format's `MAX_SIZE` is 128, §10 D2)

- A long climb from the south (level ≈ 2) to the lair (level ≈ 30): the canyon road, switchbacks,
  a rope bridge over a chasm, the ruined watchtower (waystone), a dragon's-bones field (a giant
  ribcage), basalt and ash in the high north, lava vents near the top, **the lair** at the far
  north: the Ashen Throne, a caldera arena (≈ 28 × 22) with the boss group, its `arena` and `gate`.
- 6 waves (§2.2), 2–3 swarm groups each (8 foes max per group), ≈ 80–100 small monsters in all.
- Golden hour; long shadows; dust in the air; the far mountains glowing.

### 3.3 `sunhallow-festival` — the variant for the chapter `festival`

Same size and terrain as `sunhallow`; fires out (smoke wisps), scorched walls, bunting (`garland`)
and lanterns over the streets, the bonfire (`fire` kind `bonfire`) in the square, tables, the
villagers in festival places (`dance`, `cheer`, `perform`), no enemies (a peaceful level: no
combat), no sky dragon.

## 4. Packages and file ownership

Wave 1 builds in parallel, each package on its own branch from the foundation commit; the lead
merges each branch as it is done. **A package edits only the files it
owns** (and creates the new files it lists). A change it needs in a file it does not own is
reported (the exact edit and why), and the lead applies it. Shared registries were split
into per-owner modules by the foundation so that nobody edits the same lines.

| Package | Owns (edits) | Creates |
| --- | --- | --- |
| **foundation** (before wave 1; then the lead) | `src/engine/level/ObjectCatalog.js`, `LevelFormat.js`, `types.d.ts`, `ObjectBuilder.js`, `Travel.js`, `src/engine/world/Props.js` (method dispatch), `src/game/Game.js` (except the director's functions, below), `src/game/campaign/*`, `src/main.js`, `src/game/Player.js`, `src/game/LevelLook.js` (`climateOf`, `soundtrackOf`), `src/game/combat/defs.js`, `ai/index.js`, `src/engine/pixel/MonsterSprites.js` (registry), `FxSprites.js` (registry), `src/engine/fx/Particles.js` (registry), `src/engine/pixel/Textures.js` (registry), the set-piece kit's loader and registration (`src/engine/world/SetPieceKit.js`, `SetPieceKitParts.js`, `src/engine/pixel/textures/names.js`) and the combat presets' (`src/engine/fx/presets/combat.js`), `src/engine/level/PartyRules.js` (class registry), `src/engine/level/StoryScript.js` (the new commands' parsing), editor colour tables (`LevelMap.js`, `Map2DView.js`, `ui/art/minimap.js`), the generators' coverage lines, `vite.config.js`, docs not listed below | the stub modules listed in §8 |
| **core** (combat core) | `src/game/combat/CombatSystem.js`, `Enemy.js`, `BossArena.js`, `Waystones.js`, `hooks.js`, `Feel.js`, `Targeting.js`, `Projectiles.js`, `CombatFx.js`, `Hitboxes.js`, `combat/types.d.ts` (additive), `src/engine/fx/GroundMarkers.js`, `FxQuads.js`, `docs/contracts/COMBAT.md` (a new §29) | `sandbox/combat.vq.*.json`, `sandbox/combat_vq.js` |
| **dragon** | `src/game/combat/SkyDragon.js`, `ai/dragon.js`, `defs/dragon.js`, `src/engine/pixel/monsters/dragon.js`, `src/engine/pixel/fx/dragonFx.js`, `src/engine/fx/presets/dragon.js` | `sandbox/dragon.html`, `dragon.js`, `dragon.*.json` |
| **brutes** | `ai/drakeborn.js`, `ai/ashhound.js`, `ai/wyrmcaller.js`, `defs/brutes.js`, `monsters/drakeborn.js`, `monsters/ashhound.js`, `monsters/wyrmcaller.js`, `pixel/fx/bruteFx.js`, `fx/presets/brutes.js` | `sandbox/brutes.*.json`, `sandbox/brutes.js` |
| **swarm** | `ai/kobold.js`, `ai/whelp.js`, `ai/emberimp.js`, `defs/swarm.js`, `monsters/kobold.js`, `monsters/whelp.js`, `monsters/emberimp.js`, `pixel/fx/swarmFx.js`, `fx/presets/swarm.js` | `sandbox/swarm.*.json`, `sandbox/swarm.js` |
| **party** (companions) | `src/game/party/MemberCombat.js`, `party/rules.js`, `party/strings.js`, `party/types.d.ts`, `src/engine/ui/art/icons/party.js`, `src/engine/pixel/CharacterSprites.js` (**only** the weapon / gear drawing: a shield, an ice staff, a holy mace or staff — new functions and the `*_ACTS` tables), `pixel/fx/partyFx.js`, `fx/presets/party.js`, `PartyRules.js` class labels / help, `docs/specs/PARTY.md` | `sandbox/party.vq.*.json`, `sandbox/party_vq.js` |
| **player** (the swordmaster) | `src/game/combat/PlayerCombat.js`, `combat/rules.js` (player tables), `combat/strings.js` (skill names), `combat/CombatInput.js`, `src/engine/ui/CombatHUD.js` and its skill icons (`ui/art/icons/*` combat skill icons), `pixel/fx/heroFx.js`, `fx/presets/hero.js` | `sandbox/combat.hero.*.json`, `sandbox/combat_hero.js` |
| **arid** | `src/engine/pixel/textures/arid.js`, `src/engine/world/props/Trees.js`, `PropSprites.js`, `src/game/GroundDetail.js`, `src/game/Scenery.js`, `src/engine/world/props/SmallProps.js` (rocks), `PropTextures.js`, `src/engine/world/props/Crags.js`, `AridTrees.js`, `AridPropTextures.js`, `src/engine/pixel/AridSprites.js`, `src/game/Climate.js`, the editor's `SceneryPreview.js` / `Viewport3D.js` climate hook | `sandbox/arid.html`, `arid.js`, `arid.*.json`, `docs/design/ARID_LOOK.md` |
| **siege** | `src/engine/pixel/textures/buildings.js`, `src/engine/world/props/House.js`, `HouseSiege.js`, `src/engine/world/props/SetPieces.js`, `Flame.js` (+ an instanced flame batch), `LightProps.js`, `src/game/Npc.js`, `src/engine/pixel/FestivalPoses.js`, `fx/presets/siege.js`, `src/game/siege/strings.js`, `FestivalKit.js`, `festival.js` | `sandbox/siege.html`, `siege.js`, `siege.*.json`, `docs/design/SIEGE_AND_FESTIVAL.md` |
| **director** | `src/engine/core/CameraRig.js`, `src/game/story/StoryRunner.js`, `src/game/story/Effects.js`, `src/game/story/storyUI.js` and its UI files (`src/engine/ui/TitleCard.js`, `ScreenFlash.js`, `story.css`, `Fader.js`), `src/engine/level/StoryChecks.js`, `tools/test-story.mjs`, `tools/test-story-runtime.mjs`, in `Game.js` **only** `_updatePlayCamera`, `_updateCinematic`, `enterGameplay`, `_cameraRestore` callers, `docs/specs/STORY_SCRIPT.md` | `sandbox/story.cine.json`, `sandbox/story_cine.js` |
| **composer** | `src/engine/audio/AudioSystem.js`, `audio/types.d.ts`, `src/game/AudioDirector.js`, `src/game/combat/CombatMusic.js`, `docs/architecture/modules/audio.md` | `sandbox/vq_audio.html`, `vq_audio.js`, `vq_audio.json` |
| **author** | `tools/make-vanquish-the-evil-dragon.mjs`, `public/campaigns/vanquish-the-evil-dragon/**`, `docs/design/campaigns/vanquish-the-evil-dragon.md` | `sandbox/vanquish.*.json`, `sandbox/vanquish_*.js` |

Docs every package does not own (CLAUDE.md, AGENT_ONBOARDING, FEATURES, AUTOMATION_API,
OBJECT_CATALOG, LEVEL_FORMAT, CAMPAIGN_FORMAT, KNOWN_ISSUES,
TESTING_AND_VERIFICATION …): **report** the rows to add; the lead writes them once.

## 5. Formats (foundation; all additive, absent by default)

### 5.1 `campaign.json`

| Field | Type | Meaning |
| --- | --- | --- |
| `look` | `"cinematic"` \| `"diorama"` | The page's post look for this campaign. `?look=` in the URL wins (`?look=diorama` turns the campaign's look off). |
| `player` | `{ name?, preset?, spec?, kit? }` | The player's look and kit: `preset` a `CHARACTER_PRESET_NAMES` value, `spec` a sheet spec override (as an npc's `spec`), `kit` a player kit (`traveler` — the default — or `swordmaster`, §6.8), `name` the name the story shows for the speaker `player` (a term). |
| `progress` | `{ level?, potions? }` | The combat progress a **new journey** starts with (level 1–10, potions 0–5); the campaign carries it from level to level as before. |
| `controls` | `{ time?: false, weather?: false }` | `false` turns that key off for the whole campaign (T / R do nothing; the legend leaves them out). |

### 5.2 Level `environment`

| Field | Type | Meaning |
| --- | --- | --- |
| `climate` | `"arid"` | The arid look: sky keyframes, fog colour and dust (`src/game/Climate.js`), the forest border's kinds and the outer ground (Scenery), ground foliage on the arid tiles (GroundDetail). Absent = temperate, as today. |
| `respawn` | `false` | Fallen foes never come back: a waystone rest only heals (combat). |
| `soundtrack` | `{ explore?, battle?, boss? }` | Music track names for this level (`MUSIC_TRACKS`); absent = `emberfall` / `battle` / `boss` as today. |
| `cinematic` | `{ streaks? }` | *As built* (added after the build, additive): the cinematic look's lens-streak strength on this level, 0–4 (absent: the look's 2.2; read only on a page with the look — `applyLevelLook` in `src/game/CinematicLook.js`, [LEVEL_FORMAT.md §9.2](../specs/LEVEL_FORMAT.md#92-optional-fields)). The festival sets 0.27; the Wyrmspine 1.1 since the cutscenes' revision (2026-10-17). |

### 5.3 Object types (catalog flag `setpiece: true`: covered by the dragon campaign's generator, skipped by Starfall's and Cinderwatch's coverage — `isSetpieceType`)

| Type | Placement | Defaults (`opts`) | Built by | Notes |
| --- | --- | --- | --- | --- |
| `fire` | point | `{ kind: 'blaze', size: 1.5, smoke: true, light: true, seed: 1 }` | siege (`SetPieces.js`) | kinds `blaze` (a fire on rubble or a roof edge), `bonfire` (the festival's great fire, collider), `brazier` (stone bowl), `embers` (glowing coals, little smoke). Lights `nightOnly: false`, priority 0. Live story type. |
| `debris` | point | `{ kind: 'rubble', size: 1, charred: false, seed: 1 }` | siege | kinds `rubble`, `cart` (overturned), `timbers` (fallen beams), `wall` (a broken wall stub), `tent` (a torn awning), `bones` (a dragon's ribcage / skull — huge with `size`), `barricade`. Live. |
| `crag` | point | `{ kind: 'spire', stone: 'sandstone', height: 6, width: 2.5, seed: 1 }` | arid (`Crags.js`) | kinds `spire`, `mesa`, `arch`, `pillar`, `boulders`, `hoodoo`; stones `sandstone`, `redrock`, `basalt`. Colliders; casts shadows; LevelMap mark. Live. |
| `garland` | line | `{ kind: 'pennants', sag: 0.5, posts: true, seed: 1 }` | siege | kinds `pennants`, `lanterns` (glow at night, emissive), `both`; between (x0,z0)–(x1,z1) at roof height. Live. |
| `skyDragon` | rect | `{ interval: [5, 9], volley: 2, radius: 2.4, power: 1.6, leave: 'N', ambient: true }` (top-level fields, not opts) | dragon (`SkyDragon.js`, created by combat) | `combat: true` + `setpiece: true`. The rect is where its shadow flies. Not a prop (no geometry from `build`). Live (presence: absent = it leaves toward `leave`). *As built*: at most 2 a level (`MAX_SKY_DRAGONS`, COMBAT.md §29 V23). |

Additions to existing types (optional, never in `defaults`):

| Type | Field | Values | Owner |
| --- | --- | --- | --- |
| `house` | `opts.ruin` | 0 (intact) · 1 (damaged: roof holes, cracked and charred walls, broken shutters) · 2 (gutted: roof mostly gone, a wall broken, beams) | siege |
| `house` | `opts.burning` | 0–1: fire on the roof and in windows (flames, a dark smoke column, embers, a fire light) | siege |
| `house` | `opts.flatRoof` | true: a flat adobe roof with a parapet and roof beams (vigas) instead of the gable | siege |
| `house` | `opts.wall` / `opts.roof` values | walls `adobe`, `sandstone_brick`, `whitewash`, `charred_wall`; roofs `roof_terracotta`, `roof_charred` (`WALL_TEXTURES` / `ROOF_TEXTURES`) | siege (`textures/buildings.js`) |
| `tree` | `opts.kind` values | `juniper`, `deadwood`, `palm`, `cypress` (`TREE_KINDS`); `opts.charred: true` (deadwood / juniper) | arid |
| `rock` | `opts.stone` | `sandstone`, `redrock`, `basalt` (absent: the mossy grey of today) | arid |
| `npc` | `behaviour` values | `panic` (runs between random points in its `wander` radius at run speed, cowers, flees foes and fireballs, cries out — barks from the `siege` string table when the story UI exists), `dance`, `cheer`, `cower` (`SETPIECE_BEHAVIOURS`, skipped by Starfall's coverage) | siege |
| `enemy` | `besiege` | `[x, z]` or `[x, z, r]`: while idle the group attacks that point (a house) from a ring of radius `r` (default 2.6) — swings at it with sparks, splinters and fire; turns on the party by its normal aggro | core (data → `e.besiege`), brutes (the idle behaviour) |
| `enemy` | `swarm` | `true`: on appearing (presence) — or at load if present — the whole group wakes and rushes the party: no leash, no zone, aggro at any distance | core (+ swarm brains) |

New enemy kinds (`ENEMY_KINDS`, `ENEMY_INFO[k].setpiece: true`):

| Kind | Label | Size (frame) | Package | Notes |
| --- | --- | --- | --- | --- |
| `drakeborn` | Drakeborn Ravager | ≈ 2.6 u tall (48 × 48) | brutes | dragonkin brute, crimson-black scales, horns, bone armour, a jagged greatcleaver, tail; cleave, charging gore, ground slam |
| `ashhound` | Ashen Hellhound | ≈ 1.3 u tall, 2.4 long (48 × 32) | brutes | charcoal hide with magma cracks, burning mane; pounce, bite combo, fire-breath cone |
| `wyrmcaller` | Wyrmcult Pyromancer | ≈ 2.1 u (40 × 40) | brutes | robed cultist, horned skull mask, burning staff; fireball, flame-pillar eruptions, blink |
| `kobold` | Scalekin Skirmisher | ≈ 0.9 u (24 × 24) | swarm | small lizardfolk, spear and hide shield; quick pokes, lunges, packs flank |
| `whelp` | Ashwing Whelp | ≈ 1 u (32 × 24) | swarm | a dragonling, stubby wings; bite, a small fire spit, short hops |
| `emberimp` | Ember Imp | ≈ 0.8 u, flier (24 × 24) | swarm | a flying fire imp; fire orbs, a diving burst |
| `dragon` | Vorthrax, the Ashen Tyrant (boss) | ≈ 12 u wingspan (≈ 192 × 160 frames) | dragon | §6.6 |

*As built* (§10 D1, D4): the frames are drakeborn 76 × 72, ashhound 64 × 48, wyrmcaller 56 × 56
(the planned sizes plus room for weapons, manes and staffs), the swarm's as planned, the dragon
192 × 176 with a front-view strip besides the side views. The swarm's stats after the review
(`defs/swarm.js`): base HP kobold 150 / whelp 160 / imp 100, ATK 14 / 14 / 12 — 420 / 448 / 280 HP
at level 10; a kobold or a whelp takes ¾ of a melee token (`cost: 0.75`). The rosters:
[COMBAT.md §29](COMBAT.md#29-vanquish-the-evil-dragon).

### 5.4 Party classes (`PARTY_CLASSES`)

| Class | Label | Weapon | Role | Package |
| --- | --- | --- | --- | --- |
| `cleric` | Cleric | `holystaff` (a staff with a golden sun head) | caster (healer) | party |
| `icemage` | Ice Mage | `icestaff` (a staff with an ice crystal) | caster | party |
| `greatshield` | Greatshield | `greatshield` (a tower shield and a mace) | melee (tank) | party |

The existing `warden` / `ranger` / `mystic` and Cinderwatch Pass's companions stay exactly as
they are.

### 5.5 Story commands (`SCRIPT_COMMANDS`; the foundation parses them, the director runs them)

| Command | Arguments | Does | Background |
| --- | --- | --- | --- |
| `shot` | `[on <who\|place\|x z>] [yaw <deg>] [pitch <deg>] [dist <u>] [fov <deg>] [lift <u>] [orbit <deg/s>] [<seconds>]` · `shot reset [<seconds>]` | frames the camera: keywords in any order, each optional (what is left out stays); the trailing number is the move's length (0 = a cut, the default); `yaw` is the rig's yaw in degrees (0 = from the south looking north, 90 = from the east, 180 = from the north); `lift` raises the look-at point; `orbit` turns the yaw continuously; `on` = `camera <target>`. Limits while a story owns the camera: pitch 2–85°, distance 4–90, fov 12–70, yaw free. `shot reset` eases back to the game's framing; the run's end always restores it. *As built*: a move with a length **waits** until the camera is there, unless `nowait` (§10 D15); the values are clamped to `FRAMING_LIMITS` and the rig's own limits are never written (the boss fight's zoom stands after a framing); `on <enemy group>` follows the group's live boss or first living foe | no |
| `slowmo` | `<scale> [<seconds>]` | the whole game's time scale (0.1–1), eased over the seconds; restored at the run's end. *As built*: the script's waits, camera moves, title cards and the skip hold keep real time (§10 D16) | no |
| `flash` | `[white\|gold\|red] [<seconds>]` | a full-screen flash (G palette colours), default white 0.35 s | no |
| `fade` | `out [<seconds>] [white]` · `in [<seconds>]` | as before; `white` fades to the palette's white | no |
| `title` | `<text> [\| <subtitle>]` | a cinematic title card in the middle of the screen (in 0.8 s, held ≈ 3 s, out 0.8 s); waits for it; text keys like `banner` (`<GUID>` and `<GUID>.2`). *As built*: in 0.9 s, held 2.8 s, out 0.8 s, **above the fader** (z 8, right after it: a title after `fade out` reads on black, §10 D18) | no |
| `pose` | `<who> <pose> [<seconds>]` | an actor plays a pose: `cheer`, `dance`, `cower`, `kneel`, `bow`, `victory` (a raised weapon), `ready` (a combat stance), `cast`, `none` (back to normal); villagers need the festival sheet (§6.10), the player and members use their combat sheet; it does not wait. *As built*: it leaves a dialog window up, as `effect`, `slowmo` and `flash` do (§10 D19); on a level without enemies the player and members pose on the festival sheet (`Game.posed`; it has no `ready` / `cast`) | yes (villagers and members) |
| `effect` | `<name> <who\|place\|x z> [<scale>]` | a named visual effect there: `explosion`, `fireball` (falls from the sky, explodes), `flames`, `smoke`, `holy`, `frost`, `shockwave`, `dust`, `sparkle`, `fireworks`, `embers`, `roar` (a shockwave of dust and a shake); with sound; it does not wait; nothing is hurt | yes |

`music` accepts the new tracks (§6.9). Speakers: `player` shows `campaign.player.name` with the
player's portrait.

## 6. Features

### 6.1 Foundation plumbing (foundation)

- `main.js`: the look is `?look=` if given, else the campaign's `look`, else `diorama`.
- `Player`: its sheet from `campaign.player` (`preset` + `spec`, `weapon: 'sword'` on combat
  levels as today); the campaign hands it to `Game`.
- `CampaignRuntime.newGame`: seeds `state.combat` from `campaign.progress` (a `CombatProgress`
  with `level`, `potions`; HP / MP full).
- `Game`: T / R / the legend obey `campaign.controls`.
- `LevelLook.climateOf(env)` → `'arid' | null`; `soundtrackOf(env, part)` → a track name.
- `Climate.applyClimate(game, env)` is called by `Game._applyLevel` (stub: nothing) — the arid
  package fills it (keyframes through `lighting.setKeyframes`, restored for a level without
  climate; fog tint; dust).

### 6.2 The arid world (arid)

Textures (in `src/engine/pixel/textures/arid.js`, registered by name; used through the
generator's custom legend characters — no new `TILE_TYPES`):

| Name | Use | Notes |
| --- | --- | --- |
| `arid_dirt` | top | ochre packed earth, pebbles, hairline cracks |
| `cracked_earth` | top | dry clay plates and dark cracks |
| `dry_grass` | top | golden-straw grass on earth (organic rotation; brims like grass) |
| `red_sand` | top | wind-rippled rust sand |
| `sandstone` | top | layered flat rock tops, ledges |
| `scree` | top | broken stone and gravel |
| `flagstone` | top | the village's sandy paving |
| `scorched` | top | burnt ground: char, ash, faint embers |
| `basalt` | top | dark volcanic rock (the high north) |
| `ash` | top | grey ash with bone-white flecks (the lair) |
| `sandstone_cliff` | side | horizontal strata, ochre / cream / rust, weathered |
| `redrock_cliff` | side | deep red strata |
| `basalt_cliff` | side | dark columnar rock |
| `dry_grass_side` | lip | the dry grass brim |
| `arid_dirt_side` | side | dirt banks |

Trees `juniper` (gnarled, flat dark-green crown), `deadwood` (bare, sun-bleached or charred),
`palm` (date palm), `cypress` (tall, narrow). Ground sprites for arid tiles: dry tufts, tall dry
grass, scrub, agave, thornbush, prickly pear, pebbles, bleached bones (by the legend's `top`
texture name — a level without these textures gets nothing new). Rocks by `opts.stone`. The
`crag` type. Climate `arid`: the sky's keyframes at noon (a pale, hazy blue, a hard white sun,
short shadows), golden hour (molten orange, long violet shadows, glowing dust), night (deep blue,
warm horizon), dusty fog, ambient dust motes, the outer ground in arid textures and tints with
tall bare mountains to the north, the border's `T` tiles grown with junipers, dead trees and
spires.

### 6.3 The burning village and the festival (siege)

Houses with `ruin`, `burning`, `flatRoof`, the new walls and roofs; `fire`, `debris`, `garland`;
fire done with **an instanced flame batch** (one draw call per material for all the flames of a
level part — a burning village must stay inside the draw-call budget, §9); dark smoke columns
(`smokeDark` preset) and embers; scorch decals (`PropTextures` painter, `decalMaterial`);
villager behaviours `panic`, `dance`, `cheer`, `cower` with the opt-in **festival sheet**
(`FestivalPoses.js`: the plain sheet's pixels byte for byte + columns `cower`, `cheer0–1`,
`dance0–3`, `kneel`, `bow`; animations `cheer_<dir>`, `dance_<dir>`); panic barks from the
`siege` string table (en / ja / zh) through `game.ui.emotes?.bark` (story levels only) and the
`crowd` ambience (composer) from the number of panicking villagers near the camera.

### 6.4 Combat core (core)

- **Bosses generalised**: `ENEMY_INFO[kind].boss` instead of `kind === 'golem'` (arena, adds pool
  by `def.adds`, boss bar phases from `def.phases`, the see-through box from the def); several
  boss kinds can exist.
- **Intro on appearing**: a boss whose group appears through presence starts its intro at once
  (`def.introOnSpawn`), not when the player enters the arena.
- **Ambient step**: while combat is inactive only because a story run holds the player (a
  cutscene, a talk), `CombatSystem.update` runs an *ambient* step: idle enemies keep their idle
  behaviour (besieging, wandering — no aggro, no attacks on anyone), a boss in its intro plays it,
  the sky dragons fly and their volleys fall **without damage** (`skyDragon.ambient`),
  projectiles, markers, FX and sprite animation run. Sprite speed 1 for them. *As built*
  (COMBAT.md §29 V1, V2, V17): **on set-piece levels only** (§10 D20); nothing lands in it — no
  hit, splash, strike or aggro of any path —, and the combat clock, the enemy clock and the wards
  stand.
- **`besiege`** and **`swarm`** (§5.3); `environment.respawn: false`. *As built*: the fallen of
  packs not yet defeated are saved too (`CampaignState.fallen`), so a reload revives none (V18).
- **Status effects** on enemies: `e.chill(seconds, slow)` (speed × (1 − slow), a frost tint),
  `e.freeze(seconds)` (held in place like a stun, an ice tint; bosses: chill only),
  `sys.taunt(ally, x, z, r, seconds)` (foes in reach target that ally; not bosses), and party-wide
  `sys.ward(frac, seconds)` (damage to the player and allies × (1 − frac)).
- **Big hits**: `HitSpec` gains optional `chill`, `freeze`, `stun` seconds, `shake`; ally hits
  may shake and hit-stop (`HitSpec.feel`).
- `state().combat` gains `kills`, `wardFrac`, `sky` (the sky dragons' state).
- **Sky dragons**: `CombatSystem` creates one `SkyDragon` per present-or-absent `skyDragon`
  object at `load()` (warmed then), updates it every frame (also in the ambient step), applies
  presence, disposes it; its fireballs use core's markers / hazards with `flat` or `mv` damage
  from `power` and resolve against the player and allies.

### 6.5 The sky dragon (dragon)

A top-down dragon silhouette shadow (4 wing-beat frames, soft edge, alpha ≈ 0.45, ≈ 12 u span),
draped on the terrain, flying smooth loops over its rect at ≈ 9 u/s with low passes over the
party; wing-beat whooshes when it passes near the camera, distant roars. Every `interval` seconds
a volley of `volley` fireballs: a target near the player, a member or a house; a telegraph circle
(radius `radius`) fills over ≈ 1.3 s while a fireball streaks down from the sky on a slanted path
from the shadow's head with a trail of fire and embers; impact: flash, fire burst, smoke, a
shockwave ring, debris, a scorch mark that fades, shake by distance, `explosion` sound; damage to
the player and members inside (knockdown within 60 % of the radius). Absent (presence): it
banks and speeds off toward `leave` and fades. In the ambient step it flies and its fireballs fall
without damage.

*As built* (`SkyDragon.js`, after the review): its volleys target the party **only in a fight**
(`sys.engaged`), each fireball with its own telegraph spec and an *armed* flag apart from the
marker (a ball hurts whether or not its circle got a marker slot); outside a fight and in a scene
they are a harmless spectacle — no circle, no strike — on a house or open ground in the camera's
view, never within 5.5 u of the party (§10 D21). The **escape** reads on screen: at 12 u/s it first
sweeps over what the camera looks at (the story's shot or the player; keeping pace with a moving
shot up to 26 u/s), then flies off toward `leave`, dark 2.5 s more, fading over 5 s. Wherever it is
when the story takes it away — far off, or already level with the look point or past it along
`leave` — it first comes in from 20 u behind the look point, out of view (2026-10-17, the cutscene
revision after the promo; COMBAT.md §29 V28), so the victory's escape always crosses its shot (a
cut on the frame of the `set` hides the move). When the same
story change brings a boss down (`introOnSpawn`) it dives at 22 u/s to the boss's landing point
instead (§10 D11). Its shadow is a multiply blend (§10 D10).

### 6.6 The dragon boss (dragon)

A boss kind with a big sheet painted from a parametric 2D rig (body, neck chain, head and jaw,
wings as membranes between finger bones, legs, tail chain) rasterised per pose with ramps,
outlines and rim light: idle (breathing), walk, wing-beat hover (6), descend / land (4), roar (3),
bite (3), claw (3), tail sweep (4), fire breath (4), take-off (3), dive (2), hurt, stagger, death
(5). Facing left / right (mirrored) plus front for the breath where it helps. Moves: claw swipe
(sector), tail sweep (sector behind and to the sides), fire breath (a sweeping cone, burning
ground patches that linger), fireball barrage from the air (6–10 telegraphed circles), wing gust
(knockback cone), stomp (shockwave rings), take-off → circling in the air (untargetable, only its
shadow and the barrage) → dive (a lane strike) → crash-landing **stunned** (vulnerable, ×1.5
damage); phase 3 (enraged under 30 %): lava cracks in the arena (magma hazards), faster.
Phases 100–65 / 65–30 / 30–0. HP for a level-10 party of four (a 3–5 minute fight; *as built*
1.5–2 since its HP was halved, below). Intro
`introOnSpawn`: descends from the sky over ≈ 2.5 s, lands (shockwave, dust, shake), roars. Death:
slow throes, a collapse, an ember storm.

*As built* (`defs/dragon.js`, `ai/dragon.js` — its header is the moves table; COMBAT.md §29): HP
8000 (16000 until 2026-10-18, halved for a shorter fight), ATK 34, DEF 12, poise 1800 per phase
(§10 D12), adds three Ashwing Whelps at the phase-2 roar (§10 D13); measured at ≈ 3 minutes for a
flawless party of four at 16000 HP (`dragon.lair.balance.json`); at 8000, 77.6 s for that party
and 109.7 s for the careless-player probe (`fix_party.boss.json`).
A player outside its open arena (the descent played with the player away): it lobs three
fireballs within 24 u every 4.5 s, gives up after 10 s out of reach and climbs back into the sky —
the fight ends and the next intro starts when the player comes in (COMBAT.md §29 V25). A kill in
the air hides its ground shadow. A boss's chill is capped (slow ≤ 0.2, 3 s, then 6 s immune, half
the frost tint; V20).

### 6.7 Monsters (brutes, swarm)

Sheets in the monster style (rows `DIRECTIONS`, `COMMON` columns + their own), brains with
telegraphs (wind-up ≥ 18 f, markers for areas ≥ 1.5 r and ranged attacks), tuned for a level-10
party. Brutes besiege (`e.besiege`) in their idle; swarm packs surround and flank.

### 6.8 Heroes (party, player)

**Swordmaster** (`campaign.player.kit: 'swordmaster'`): the 3-hit combo with wind-blade trails,
and three skills — *Tempest Edge* (a storm of blades round the player, r ≈ 3.6, three hits),
*Dragonfang Wave* (a crescent wave that pierces along a lane ≈ 10 u), *Skyfall Judgement* (a leap,
then a giant spectral sword driven into the ground: r ≈ 5.5, rings, a light pillar, knockdown).
**Cleric** Seraphine: holy bolts; *Judgement* (pillars of light round the target), *Sanctuary*
(a great healing circle with a ward), a strong single heal. **Ice Mage** Lyra: frost lances
(chill); *Blizzard* (a storm field that slows and ticks), *Glacial Tomb* (ice spikes erupting in a
ring, freezing). **Greatshield** Brannoc: shield bash and mace; *Bulwark* (a taunt roar and a ward
dome over the party), *Earthshatter* (a slam: a shockwave and stone spikes, knockdown). Allies'
spells may show ground glyphs (flat FX quads), but never enemy-style telegraph markers.

*As built*: the swordmaster's skills open at level 10 (the campaign's level) and its MP comes back
at 1.5 /s (§10 D7); keys U / I / O or 1 / 2 / 3 as the traveller's. The cleric's "strong single
heal" is her Mend, and a raise of the fallen is her fourth move (§10 D8; PARTY.md §12). After the
review the cleric regains 2.5 MP/s in a fight and keeps 24 MP for the raise, a fallen hero rallies
by itself after 25 s, the Frost Lance chills no boss, and the heroes' ground FX are capped in
opacity so small foes stay readable (PARTY.md §12). Lyra joins *Balanced* (dodging on), not
*All-Out*.

*Lyra's ice effects (2026-10-19)*: her spells' look was rebuilt from the 64 × 64 experiment
(an unpublished experiment branch, where she was the player; only the effects came over) as
[`src/game/party/IceSpellFx.js`](../../src/game/party/IceSpellFx.js), on the companion's moves,
which stay as they were. *Glacial Tomb*: cracks race over the ground from her staff to the ring
with a star and a small cold light riding their tips, the glyph fills with frost, then 3D crystals
(`IceCrystals`, lit and shadow-casting) erupt ring by ring, the centre's overshoot on the hit, a
cold flash and a lower light while they stand, frost and frozen grass spreading, ice shells over the
foes it froze; the spikes crack and burst into shards that bounce and dissolve, the frost recedes,
each shell shatters when its freeze ends. *Blizzard*: far streaks, the mid snow, flakes circling
the centre, a few out-of-focus flakes near the camera, hail landing in puffs, soft mist banks,
frost building up, a dim flickering cold light and a gust bending the grass (`Weather.gust`).
*Frost Lance*: a two-layer lance (body and lit facets), its impact flash, chips and mist, a spark of
light when one of the VFX lights is free. Her staff crystal glows through every wind-up and flashes at the
release. Her lights are the game's combat VFX lights *(2026-10-21)* (`World.acquireSpellLight`: 4 point
lights beside the 12 lamps, made on every level before the first frame; no lamp is ever touched,
the lair's braziers included, and every spell is lit, beside Vorthrax too; one at a time per ice
mage);
by day the lights and the frost's and crystals' own glow are dimmer, so the overlapping Blizzard and
Tomb at Sunhallow's noon stay readable; the Blizzard's gust is gentler on these burning levels (it
bends every flame too). The crystals, the frost
and the FX batch's opt-in halo exist only on a level where an ice mage can fight and compile at
load ([COMBAT.md §28 A13](COMBAT.md#28-party-allies)).

*The other heroes' effects (2026-10-21; review fixes 2026-10-22)* were rebuilt the same way, on the
findings of Lyra's pass ([design/COMBAT_VFX.md](../design/COMBAT_VFX.md)): each hero's look is a
package of its own, loaded only where that hero can fight (Vanquish's three combat levels), with
the moves themselves — timing, hits, statuses, hit-stop, shake, sounds — unchanged
([COMBAT.md §28 A14](COMBAT.md#28-party-allies)). Each hero keeps a palette of its own, apart from
the others' and from the foes': fire, embers, lingering glowing cracks and red-orange ground rings
are the enemies' and the burning world's language, and no hero uses them. Each takes at most one of
the 4 combat VFX lights for its moves (and a short spark when one is free); by day the lights are
dimmer, and a flash fades on the frame's own time instead of glaring through a hit-stop; Aldric's
and Seraphine's lights hang at least 2 u up (Brannoc's short charge and swing sparks lower). When a story scene starts in the middle of a fight (a kill can start one), every
hero's effects fade out within a quarter of a second, their lights go dark, and what still stands —
a ward, Sanctuary's circle, an ice shell, the Fang wave — comes back when the fight resumes.

*Aldric's effects*: slate-steel and silver wind for the combo and *Tempest Edge*, crimson with coral
edges for *Dragonfang Wave*, burnished gold for *Skyfall Judgement*. The combo leaves a gale
crescent with a lit silver edge; A3's thrust flings a wind blade on with two after-images and a
spark of light. *Tempest Edge*: a gathering ring, then four 3D steel swords orbiting him with
motion ghosts, their runes filling hit by hit, a short cut on each foe they strike, then flying out
and dissolving at the release, a dim steel light circling over the storm. *Dragonfang Wave*: three
gathering stars, a crimson crescent skimming the ground with a crest of fangs at its front and a
bite on every foe it passes, its light riding the front. *Skyfall Judgement*: a dark engraved sigil
whose rune plates ignite in turn, a giant 3D sword of blackened steel edged and hilted in gold
falling point first onto the landing point, its shadow converging there, biting at the slam,
standing through the hold, then dissolving point to pommel; the crack cools dark within half a
second and the dust ring stays low (no white veil over the foes). A foe behind the sword makes it a
see-through ghost so the foe stays in view. Under the Wyrmspine's low sun the golds and the gold
rings dim (gold there reads as fire). His blade's glow texels charge and flash with each move
([COMBAT.md §29.3](COMBAT.md#293-the-swordmaster-kit)).

*Seraphine's holy effects*: a pale champagne gold that reads as light, not fire, and a deep life
green for the heals. *Holy Bolt*: an orb and its haloed core riding a small light, bursting behind
the foe with a splash ring the size of its splash. *Judgement*: her staff's sun charges, a glyph
opens over a filling disc, sigils mark where the pillars will fall; each pillar strikes as a thin
bright core with its body two frames later (lower on the camera's side, half see-through where it
would hide a foe); an inhale, then the great pillar just beyond the centre — a backlight behind the
foe, never over it — and the glyph burning out. *Sanctuary*: one continuous green ward ring on its
edge over a faint glyph, a pulse at every heal tick, a shimmer on every warded hero. *Mend*: three
stars fly from her sun and arrive with the heal as a green column. *The raise*: a glyph and a disc
fill under the fallen, the sprite warms, a pillar of light. Her look is the only one that tints the
heroes' sprites (ward shimmer, heal pulses) ([COMBAT.md §28 A15](COMBAT.md#28-party-allies)).

*Brannoc's earth effects*: matte stone and dust (lit, never glowing), a brief warm clang of metal,
the azure ward, amber cues. *Earthshatter*: grit lifts where the mace will fall and a low warm light
gathers; at the slam the crack bursts gold and cools to dark earth, a dust ring races out low; then
3D stone spikes (lit by the sun, casting shadows) burst up in a sweep from his side round to the far
side, crack and sink back into the ground spitting chips — never inside a hero or a foe, never tall
between the camera and one. *Bulwark*: a clang at his shield's crest, an amber roar ring, then a 3D
hex-lattice ward dome rises over the party (open in the middle, so everyone inside stays in view),
two bands sweep up it and it dissolves into motes; the ward's azure rings pulse under the warded
heroes for its 6 s. His bash rings off the shield, his mace leaves a steel smear, a blocked blow
glints gold; his shield's crest glows with his skills
([COMBAT.md §28 A16](COMBAT.md#28-party-allies)).

### 6.9 Audio (composer)

Tracks (`MUSIC_TRACKS` += ): `dread` (the opening: low drones, war drums far off), `siege` (the
village battle: urgent percussion, brass stabs), `ascent` (the golden climb: heroic, driving),
`dragon` (the boss: choir-like pads, heavy drums, a fierce theme), `festival` (bonfire dance:
fiddle, flute, frame drum), `triumph` (the credits: a broad heroic theme) — the characters given
here for `siege`, the ascent's fight and `dragon` are superseded by the somber rewrite described
under *As built* below. SFX (`COMBAT_SFX_NAMES`
or a new `VQ_SFX_NAMES`, all accepted by `playSfx`): `roar`, `roarFar`, `wingbeat`,
`fireballFall`, `explosion`, `fireRoar`, `breath`, `quake`, `swordWave`, `bladeStorm`, `skyfall`,
`holyBolt`, `holyPillar`, `sanctuary`, `iceShard`, `blizzard`, `iceSpike`, `freeze`,
`shieldBash`, `taunt`, `earthshatter`, `ward`, `cheer`, `firework`, `scream`, `growl`, `yip`,
`screech`, `cackle`, `crash`, `wallHit`. Ambience layers += `crowd` (panic: shouts and cries),
`blaze` (a roaring fire). `environment.soundtrack` chooses the tracks per level (CombatMusic and
the campaign's level entry).

*As built* ([audio.md §4.2, §6.2](../architecture/modules/audio.md#42-vanquish-the-evil-dragons-sound-effects-vq_sfx_names)):
`VQ_SFX_NAMES` (31 sounds) are **rendered offline** into buffers (§10 D14), the six tracks are
scored in sections (a boss phase picks its section; explore and battle on the same track move to
section B in a fight); the recipes and the crowd / blaze layers live in
`src/engine/audio/VanquishAudio.js` and the scores with their instruments in
`src/engine/audio/vanquish/` (split out in `8eae8ff`), one chunk imported the first time a
Vanquish track, sound or layer is asked for (119.15 kB since the music overhaul: no other level
downloads it; `node tools/check-chunks.mjs` holds the game chunk to 382.31 kB — 5f1528d's 367.31 + 15 kB since 2026-10-21; 371.31 kB that day). The blaze and
crowd beds follow the fires (`World.blazes`) and the panicking villagers near the camera's focus
(`AudioDirector`).
The battle music was rewritten for a somber, oppressive atmosphere: `siege`
(92 bpm, E phrygian), the ascent's fight (section B, 96 bpm, G phrygian) and `dragon` (76 / C 84
bpm, C locrian) are dirges and grinding ostinati under war drums, a funeral bell, low brass
clusters, an organ and a low choir, led by a cuivré low horn — not heroic.
Then all six tracks were re-orchestrated and their instruments rebuilt
(toward Emberfall Evening's quality; 2026-10-15 – 16), their themes,
progressions, modes, tempi, bars, form and characters kept: a rules-aware scoring kit (a low-interval
rule, voice leading, the melody's lane kept clear, one voicing a bar split across families, legato)
with a structural test in Node (`npm run vq:test`); live string sections, a solo cello, a fiddle,
brass families (the cuivré horn a field of the horn), a choir by part and vowel, an organ and a
drone; the drums, timpani, bells, cymbals, the tam-tam and the lute rendered once per track before it
starts (the music's start waits for them: `primeMusic`, kept per owner by `retainMusic`); a mix EQ
per track. Every section now meets its targets for the low end, the centroid and the lead's clarity
([audio.md §6.2 – 6.5](../architecture/modules/audio.md#65-vanquishs-music-measured)).

### 6.10 Cinematics (director)

The commands of §5.5; `CameraRig` framing API (`setFraming({ yaw, pitch, distance, fov, lift },
seconds)`, `orbit(degPerSec)`, `resetFraming(seconds)`, free yaw and wide limits while framed);
the title card and the flash (pixel UI, G palette, three languages); `Effects.js` (a registry of
the `effect` names built on Particles bursts, Flame, sounds and shakes — usable on peaceful levels;
the presets a level's scripts name are primed at load); an `arrive` cutscene that opens the game
shows no frame of play and no level banner first; the `player` speaker's name.

*As built* ([STORY_SCRIPT.md §9.2](../specs/STORY_SCRIPT.md#92-staging), modules/core.md): the
framing does **not** widen the rig's limits — its values are clamped to `FRAMING_LIMITS` and the
rig's own min / max pitch and distance and `freeYaw` are never written, so what combat set meanwhile
(the boss zoom) stands when it ends; `orbit()` during the ease back frames the camera again. While
the story owns the camera the x-ray and talk silhouettes are off, a region's banner waits for the
run's end and the combat lock-on is released. A skip drops the effects still to come. A travel
started under `fade out … white` stays white into the next level's `fade in` (`Fader.color`). The
end card is an ink veil over the still-running scene (PIXEL_UI.md). The title card and flash DOM
are made on first use. On a campaign that opens on black the controls legend stays folded.

### 6.11 The campaign (author)

The generator, the three level files, `campaign.json`, the story files (`story/main.json`: items,
quests, actors, events, start presets for each chapter — `&story=wyrmspine`, `&story=lair`,
`&story=festival`; `story/dialogue.story`: the cutscenes and talk), the design page, the scripted
checks (`sandbox/vanquish.*.json`: the opening, the village battle won through hooks, the travel,
the waves, the boss, the festival, programs constant, draw calls). Every text keyed; ja / zh by
the translators after the content freeze.

*As built — the cutscenes' revision after the promo film (2026-10-17)*: one generator edit that
changes no text line (no key, no translation) re-directs the eight directed cutscenes by the
promo's techniques — every held shot moves (a cut, then a push under the line), the members turned
to the camera after every cut (`face <member> down`) and pinned after a `teleport` (a zero-length
`walk`), every look point a marker (twelve new: `road-group`, `fireball-road`, `stage-row`,
`escape-north`, `fest-row`, `trail-row`, `canyon-floor`, `canyon-line`, `vents-floor`,
`throne-fall`, `throne-card`, `throne-rally`; `stage-brannoc` moved off the reverse's axis), the
title hit and a moving first image in the opening, the escape read close over the square, the lair's
fall low behind the heroes with `music dragon` on the touchdown and the *Vorthrax* card beside the
dragon in every language (VQ-11 closed by framing alone), a push in on the death, the festival's
four in one row — and sets the Wyrmspine's lens streaks to 1.1 (§5.2). The design page tells each
cutscene. It leans on small additive engine changes made with it: the sky dragon's escape entering
from behind the story's look point (§6.5), a chapter banner held until the story is idle and play
has resumed, a region banner raised just before a cutscene held through it, villagers quiet under
a title or end card, the depth of field snapping into focus on a story cut, and `shot on <boss
group>` following the fallen boss's body ([STORY_SCRIPT.md §9.2](../specs/STORY_SCRIPT.md#92-staging)).

*As built — the review after the merge (2026-10-17)*: a second generator edit, again without a
text line, from the cinematography review of the merged campaign (each fix filmed as an in-page
probe first, then on the regenerated files): the lair's fall with the four backs above the bottom
bar (`lift 1.6`), Brannoc's cry from the line through the dragon, Aldric's from the rig's closest
distance ahead of Seraphine and Lyra, the *Vorthrax* card's look 1 u further west and 1.3 s later
(the Japanese and Chinese titles clear of the intro's wing); the death's dust shorter and its push aimed at the
fallen body; the festival's close-ups joined by cuts, Aldric's toast on his own single before the
row's cheer, Lyra's cast with the fire beside her; the opening's title blast mid-street under the
card (`fireball-street` 48, 63.5) and Mira's `!` in the reverse she stands in; the victory's quest
toasts under the black before *Golden Hour*. One engine line beside it: the area banner taken down
at a `cutscene` goes at once (`Banner.hide(true)`), not through its 1.1 s fade-out over the first
shot.

## 7. Invariants (every package)

1. **Nothing else changes.** Every shipped level renders and plays as before: Emberfall 57
   programs and its fingerprints; Cinderwatch Pass's file byte-identical, its companions, bot
   digest (`combat.play.json`) and fight suites unchanged; every generator `--check` passes
   (Starfall and Cinderwatch: their coverage skips `setpiece` types, kinds and behaviours);
   `sandbox/sprite_art.hashes.json` sheets pixel-identical (new sheets are new texture names);
   `SFX_NAMES` unchanged; the default song's notes unchanged.
2. **Opt-in and invisible elsewhere**: a level without the new types / fields creates none of
   their modules, materials, pools, DOM or bindings.
3. **Warm-up**: every material, burst pool and program a level can show is created at load and
   compiled in the warm-up; `renderer.info.programs.length` after a full play equals the count
   after load (sky dragon, boss, every spell, every effect a script names).
4. **≤ 12 lamp lights + the 4 combat VFX lights**, fixed from the first frame; fades, never adds.
5. **Determinism**: seeded RNG only (`RNG`, `hash2`, `fbm2`, `hashString`); `&fixedstep=1` runs
   reproduce.
6. **Budgets** on [the reference hardware](../architecture/PERFORMANCE.md#reference-hardware) at 1600 × 900: ≤ ~300 scene draw calls incl. shadows in the worst
   view of each level (the burning square, a wave of 16 foes, the boss with all FX), GPU frame
   within 16 ms (`postfx.enableTimings`), CPU frame within 8 ms.
7. **UI** in whole art px, G palette, every word a string key with ja / zh, checked at 1280 × 720,
   1920 × 1080, 1024 × 768.
8. **Text keys** in the data (generator `keyLevel`); `npm run i18n:keys` 0 problems.
9. **Types**: `npm run typecheck` 0 errors; JSDoc on new public APIs.
10. **Level data is untrusted**: names read from levels via `isOwnKey` / `ownValue`; numbers
    clamped.
11. **No fallback / compatibility code** (no aliases, no readers of old forms).

## 8. The foundation's stubs (what exists when wave 1 starts)

So that every package runs the real game from the start:

- Catalog: every type, field, kind, behaviour, class, texture and tree name of §5 exists;
  `ObjectBuilder` builds `fire` / `debris` / `crag` / `garland` through `PropFactory` methods that
  call stub builders (a placeholder flame / box / rock) in the owners' new files; `skyDragon` builds
  nothing; Travel's `LIVE_STORY_TYPES` lists the new types.
- Registries split per owner: `src/game/combat/defs/{brutes,swarm,dragon}.js` (spread into
  `ENEMY_DEFS`), brains `ai/<kind>.js` (registered in `BRAINS`; stubs delegate to an existing
  brain), `src/engine/pixel/monsters/<kind>.js` (each exports its `KINDS` entry; stub sheets are
  simple shapes), `src/engine/pixel/fx/{hero,party,dragon,brute,swarm}Fx.js` (frames merged into a
  larger atlas), `src/engine/fx/presets/{hero,party,dragon,brutes,swarm,siege}.js` (spread into
  `PARTICLE_PRESETS`), `src/engine/pixel/textures/{arid,buildings}.js` (spread into the texture
  `DEFS`; stub painters reuse existing ones with a tint). Since the bundle fix (2026-10-15) they
  are registered at run time instead, from the chunks that use them, so a level without them
  downloads none: the five combat preset modules by `CombatSystem.load` (`fx/presets/combat.js`,
  `COMBAT_PURE`; seven since 2026-10-21, with the cleric's `holy.js` and the greatshield's
  `earth.js`); the siege's presets, both texture sets, the arid sprites / trees / prop textures,
  `SetPieces.js`, `Crags.js`, `FlameBatch.js` and a house's siege parts (`HouseSiege.js`) by the
  set-piece kit (`src/engine/world/SetPieceKit.js`: `World.buildSteps` loads it for a level that
  needs it, the editor at start); `FestivalPoses.js` and the `siege` strings by
  `src/game/siege/festival.js` (`Game._buildLevel`, for set-piece villagers or a story's `pose`).
- `SkyDragon.js` stub class (`update`, `applyPresence`, `warmup`, `dispose`, `state`) created and
  driven by `CombatSystem`; `Enemy` has `besiege`, `swarm`, `chill`, `freeze` (no-op); `sys.taunt`,
  `sys.ward` (no-op).
- Story: the commands of §5.5 parse, check and run as stubs in `StoryRunner` (`shot` → `camera`
  when it has `on`, else nothing; `title` → `banner`; `slowmo`, `flash`, `pose`, `effect` → nothing);
  `music` accepts the new tracks (stubs play an existing track).
- Audio: the new track and SFX names exist (stubs reuse existing sounds).
- Party: the three classes exist (stub kits copy warden / mystic).
- Campaign: `look`, `player`, `progress`, `controls`; `environment.climate`, `respawn`,
  `soundtrack` read and passed on.

## 9. Verification each package owes (in its report)

- `npm run typecheck` (0), `npm run build`, and its own sandbox / scripted checks with `--strict`
  where the page should be clean; the screenshots it judged (paths in `.check/`); GPU timings and
  draw calls for what it adds.
- The regression suites its files can affect, with their documented queries (e.g.
  `combat.fight.json`, `combat.programs.json`, `combat.play.fast.json` digest for core / player /
  party; `party.combat.json`; `story.play.json`, `npm run story:test` for director; the
  fingerprint script on Emberfall for arid / siege; generators `--check`).
- A list of the docs rows the lead must add (§4).

## 10. Deviations

Recorded from the packages' reports and the review's fix round (2026-10-15). The packages' own
deviation lists: [COMBAT.md §29 V15](COMBAT.md#29-vanquish-the-evil-dragon) (the combat core),
[PARTY.md §12.9](../specs/PARTY.md#129-deviations) (the heroes), the campaign page's
[Deviations from the contract](../design/campaigns/vanquish-the-evil-dragon.md#deviations-from-the-contract).

| # | The contract | As built | Why |
| --- | --- | --- | --- |
| D1 | §5.3 brute frames 48 × 48, 48 × 32, 40 × 40 | drakeborn 76 × 72, ashhound 64 × 48, wyrmcaller 56 × 56 | Room round the body for the greatcleaver's swing, the burning mane and the staff's flame (outline margins `OX` / `OY`); the planned sizes cut them off |
| D2 | §3.2 the Wyrmspine 96 × 160, levels ≈ 2 → 30 | 96 × 128, levels 9 → 25 | The level format's `MAX_SIZE` is 128 (`normalizeLevel` clamps); every section of §3.2 fits in 128 rows; Sunhallow's pass gate is at level 9 |
| D3 | §2.2 one waystone (the watchtower) | three: the Sunstone (Sunhallow's square), the Watchtower, the Cinder Waystone by the throne steps | With `respawn: false` a rest only heals; a death in the boss fight would have sent the party a third of the mountain back |
| D4 | §5.3 the dragon ≈ 192 × 160, §6.6 front view "where it helps" | 192 × 176 frames (12 × 11 u: the raised wings), a front-view strip for every pose the dragon shows facing the camera | The side view alone did not read as a dragon from the north-looking camera |
| D5 | — | A kobold or a whelp takes ¾ of a melee token (`cost: 0.75`), an imp a whole ranged one | Six small foes swinging at once buried the hero under sprites; whole tokens left too many idle |
| D6 | §6.7 the pyromancer's fireball (a ranged attack) | A telegraphed hazard circle (`hazardCircle`) that hits, under a lobbed visual projectile (`ProjectileSpec.look`) whose own hit is nothing | The circle is the readable telegraph; the hit lands with it even when the caster is interrupted |
| D7 | §6.8 the swordmaster's skills | They open at level 10 (the campaign's start level, `SWORD_SKILLS` `unlock: 10`); its MP regenerates at 1.5 /s (`PLAYER_KIT_RULES.swordmaster.mpRegen`) | The kit is a level-10 hero's; its skills cost more than the traveller's |
| D8 | §6.8 the cleric's "strong single heal" | Her Mend (45 % + 16); a raise of a fallen hero is a fourth move | The kit keeps the companions' three slots (PARTY.md §5) and adds a second skill and the raise (PARTY.md §12.9 V1) |
| D9 | PARTY.md §5.2 "allies' attacks show no ground markers"; the heroes' bolts as combat projectiles | The heroes' spells show ground glyphs (FX quads, never the enemies' GroundMarkers); their missiles are their own (`MemberCombat._missiles`, drawn by SpellFx) | §6.8 asks for glyphs; the bolts home or chill and draw their own frames (PARTY.md §12.9 V2, V3) |
| D10 | §6.5 the shadow at alpha ≈ 0.45 | A multiply blend of the ground under it | A translucent dark shadow did not show over the sun's own shadows |
| D11 | §2.2 beat 7 "the sky dragon is gone" at `dragon-descends` | It banks hard and dives at 22 u/s to the boss's landing point, fading as the boss's own descent shadow darkens there | The shadow converging on the landing reads as the dragon coming down (no level data needed) |
| D12 | §6.6 poise not set | Poise 1800 per phase | At 420 the party broke it every ≈ 10 s and the fight was a stun lock |
| D13 | §6.4 a boss's adds by `def.adds` | `adds: 'whelp'`: three Ashwing Whelps at the phase-2 roar, three more at phase 3 if fewer than two live, from core's pool of 6 at level 5 | `def.adds` names the kind only (COMBAT.md §29 V15 (2)) |
| D14 | §6.9 the sounds as synthesised SFX | The 31 `VQ_SFX_NAMES` are rendered once into buffers by OfflineAudioContext graphs; the scores (`vanquish/`, split out in `8eae8ff`), recipes and layers (`VanquishAudio.js`) are one chunk imported on first use (a sound asked for before it arrives plays within 0.4 s or is dropped) | Rendered once, a layered sound (formant voices, modal partials, saturation) costs two nodes per play instead of a live graph; the lazy module kept the game chunk at its size (426.56 → 368.49 kB; 367.31 kB at `5f1528d`, 369.31 kB — its +2 kB budget — since the music overhaul) |
| D15 | §5.5 `shot` (no word on waiting) | A move with a length waits until the camera is there, like `camera`; `nowait` starts it and goes on | Shots are written as a sequence; a crane beside a walk needs `nowait` |
| D16 | §5.5 `slowmo` scales "the whole game" | The game's time slows; the script's waits, camera moves and framing, title cards and the skip hold keep real time | A slow-motion death would otherwise stretch the direction itself |
| D17 | §6.10 "an `arrive` cutscene that opens the game shows no frame of play" | The **opening on black** (STORY_SCRIPT.md §9.2): any run queued first whose top-level first `fade` is `fade in` — a new journey, a Continue, a travel's arrival — opens on a covered screen, without a banner; a run that ends covered leaves it covered for one that opens on black; the legend stays folded | One rule for every way play begins |
| D18 | §5.5 the title card (no layer named) | Above the fader (z 8, right after it), in 0.9 s, held 2.8 s, out 0.8 s | A title after `fade out` read under the black ("Golden Hour" was never seen: the review) |
| D19 | §5.5 (no word on a dialog window) | `pose`, `effect`, `slowmo` and `flash` leave a dialog window up; `shot` and `title` close it | A villager bows, fireworks burst while a line is read |
| D20 | §6.4 the ambient step whenever a story run holds the player | Only on a set-piece level (`CombatSystem.setpiece`) | Cinderwatch Pass's companions join through talk scripts: its foes moving in those talks would change its play and the bot's digest (COMBAT.md §29 V15 (1)) |
| D21 | §6.5 a volley targets the player, a member or a house | Only in a fight; outside one (and in a scene) a harmless spectacle in the camera's view, ≥ 5.5 u from the party; a fireball per telegraph spec, armed apart from its marker | Out of combat it wore the party down with nothing to heal them (the review: 193 → 0 HP in 80 s) |
| D22 | §6.3 embers as particle emitters | The sparks are a third instanced mesh of the flame batch | The whole burning village's fire stays at 3 draw calls ([SIEGE_AND_FESTIVAL.md §4](../design/SIEGE_AND_FESTIVAL.md#4-fire-the-instanced-flame-batch)) |
| D23 | §6.3 scorch decals by a `PropTextures` painter and `decalMaterial` | The set pieces' own decal atlas in `SetPieces.js` (`siegeDecalMaterial`, `scorchDecal`: soot plumes, scorch marks, cracks) | One atlas and material for every set piece and burning house |
| D24 | §6.3 the festival sheet's columns painted | Composed per direction from the combat sheet's poses (arms raised, the spin, the wind-up, the crouch) over the plain sheet's pixels | The poses match the characters' combat art and cost no new painter |
| D25 | — | Villagers calm when the level's foes are all routed (a cheer of relief, idle near home, relief barks for 45 s); the campaign also swaps its panicking villagers for calm copies (`sunhallow-calm`) | Panic barks talked over the victory's lines (the review) |
| D26 | §1 "nothing respawns" (`respawn: false`: a rest only heals) | Also across a reload: the fallen of packs not yet defeated are saved (`CampaignState.fallen`, version 2 unchanged) | A Continue revived a half-killed pack (the review; COMBAT.md §29 V18) |
| D27 | §6.3 panic barks | Their own seeded RNG (fixed-step runs agree whether the glyphs are loaded or not), per-level state, silent only under a dialog window — between a cutscene's lines the village's cries and cheers go on | Fixed-step determinism on panic levels; barks over the lines (the review) |
| D28 | — | Every villager keeps a world facing (`npc.facing`, `faceWorld`): a `face` and a `pose` survive a `shot` that turns the camera; Q / E turn idle villagers' rows with the camera | A pose played in the object's original facing, a `face` broke at the next camera turn |
| D29 | §5.5 `shot on <who>` = `camera <target>` | `shot on <enemy group>` (and `camera`) follows the group's live boss or first living foe (the next when it falls), not its home — of the foes in play; with none alive, its fallen boss while the body is seen (2026-10-17: the death scene's push follows the body; COMBAT.md §29 V29) | The lair and the waves frame the foes, not their start points |
| D30 | — | The end card is an ink veil in hard steps (0.2 in the middle, 0.62 at the edges) over the still-running festival, the HUD stepping aside (`lu-root--endcard`) | The opaque card hid the celebration (the review; PIXEL_UI.md) |
| D31 | §2.3 Lyra's rule (not set) | The companions join Seraphine *Support*, Lyra and Brannoc *Balanced* | All-Out turns dodging off: Lyra took most of the barrage and the claws |
| D32 | §6.9 the tracks (scored, no word on how they play) | Since the music overhaul (2026-10-16): the sustained instruments live (string desks, solo cello, fiddle, brass families, choir, organ, drone), the drums, timpani, bells, metals and lute rendered once per track before it starts; a score track's `startMusic` waits for its renders (the playing track goes on), a note whose buffer is missing is skipped and counted, never late; the game and the story prime the tracks they will play (`Game.primeLevelMusic`, `StoryRunner`) | A rendered stroke costs 2–4 nodes (the live timpani rolls held up to 175 nodes at their peak) and a roll is one coherent membrane; the sustained notes rendered note for note would have needed ≈ 151 MB |

## 11. Where each part is documented now

| Part | Document |
| --- | --- |
| The campaign: story, levels, packs and waves, scripted checks, measurements | [design/campaigns/vanquish-the-evil-dragon.md](../design/campaigns/vanquish-the-evil-dragon.md) |
| `campaign.json` `look` / `player` / `progress` / `controls`, the save's `fallen` | [specs/CAMPAIGN_FORMAT.md](../specs/CAMPAIGN_FORMAT.md) |
| `environment.climate` / `respawn` / `soundtrack`; the set-piece types and fields | [specs/LEVEL_FORMAT.md](../specs/LEVEL_FORMAT.md), [specs/OBJECT_CATALOG.md](../specs/OBJECT_CATALOG.md) |
| The arid world (textures, trees, ground foliage, rocks and crags, the climate, the border) | [design/ARID_LOOK.md](../design/ARID_LOOK.md) |
| Houses, the flame batch, fire / debris / garland, villagers' behaviours, the festival sheet | [design/SIEGE_AND_FESTIVAL.md](../design/SIEGE_AND_FESTIVAL.md) |
| The combat core's additions, the sky dragon, Vorthrax, the brutes and the swarm, the swordmaster | [COMBAT.md §29](COMBAT.md#29-vanquish-the-evil-dragon) |
| The cleric, the ice mage, the greatshield | [specs/PARTY.md §12](../specs/PARTY.md#12-the-heroes-of-vanquish-the-evil-dragon-party-package) |
| The four heroes' combat effects (their look packages, lights, the scene settle) | [COMBAT.md §28 A13–A16](COMBAT.md#28-party-allies), [§29.3](COMBAT.md#293-the-swordmaster-kit); how they were made and measured: [design/COMBAT_VFX.md](../design/COMBAT_VFX.md) |
| The set-piece commands and how the game stages them | [specs/STORY_SCRIPT.md §5, §9.2](../specs/STORY_SCRIPT.md#92-staging) |
| The camera framing | [architecture/modules/core.md](../architecture/modules/core.md) |
| The title card, the flash, the end card | [specs/PIXEL_UI.md](../specs/PIXEL_UI.md), [architecture/modules/ui.md](../architecture/modules/ui.md) |
| The tracks, the sounds, the crowd and blaze ambience | [architecture/modules/audio.md §4.2, §6.2 – 6.5](../architecture/modules/audio.md#62-vanquish-the-evil-dragons-tracks-score_tracks) |
| Hooks for scripts | [specs/AUTOMATION_API.md](../specs/AUTOMATION_API.md) |
| Every scripted check and its query | [development/TESTING_AND_VERIFICATION.md](../development/TESTING_AND_VERIFICATION.md) |
| The decisions | This contract (§4 – §8; §10 the deviations and why); the music: [audio.md §6.2 – 6.5](../architecture/modules/audio.md#65-vanquishs-music-measured) |
| What is still open | [ai/KNOWN_ISSUES.md](../ai/KNOWN_ISSUES.md) |
