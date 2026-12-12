# Combat visual effects

How to make combat effects look good in this engine: spells, hits, projectiles, status overlays.
What works here and why, the constraints, the tools on master with their APIs and the numbers that
held up on screen, a checklist, a worked example, the traps found the hard way (with what was
measured), and how to judge an effect. Most of it was learned on the ice mage's spells (Lyra's
Frost Lance, Blizzard and Glacial Tomb, 2026-10-18/19), first as a prototype and then in the
campaign; the older lessons of the combat build are folded in. A second pass (2026-10-21/22)
gave the other three heroes of *Vanquish the Evil Dragon* — Aldric the swordmaster, Seraphine the
cleric, Brannoc the greatshield — their looks by the same method: what it added (the 3D siblings
of the ice crystals, the hit-frame light rule, the scene settle, the palette registry, the process)
is folded into the sections below and told hero by hero in §10. Numbers are master's (the ice
look's at 81791bd, the other heroes' at b4926bf) unless a row says **prototype** or names another
moment; change them in the code and here together.

| | |
| --- | --- |
| **Status** | Written 2026-10-19 after the ice mage's look landed on master ([COMBAT.md §28 A13](../contracts/COMBAT.md#28-party-allies)); the spell lights updated 2026-10-21 (the game's 4 combat VFX lights replaced the lending from the lamps' pool: §4.8, §7.4). Second pass 2026-10-21/22: the looks of Aldric, Seraphine and Brannoc (the foundation 7273805, the three packages, the review and its fixes, merged at b4926bf) — §1, §3.3, §4.2–§4.13, §5, §7–§10. A guide, not a contract: the contracts below win where they differ. |
| **Audience** | Developers and AI agents who improve a combat effect or add one; reviewers judging one. |
| **Source of truth** | The code: [`FxQuads.js`](../../src/engine/fx/FxQuads.js), [`IceCrystals.js`](../../src/engine/fx/IceCrystals.js), [`GroundFrost.js`](../../src/engine/fx/GroundFrost.js), [`GroundMarkers.js`](../../src/engine/fx/GroundMarkers.js), [`Particles.js`](../../src/engine/fx/Particles.js), [`Sprite3D.js`](../../src/engine/sprite/Sprite3D.js) (`combatFx`), [`FxSprites.js`](../../src/engine/pixel/FxSprites.js) (the atlas), [`VfxLights.js`](../../src/engine/lighting/VfxLights.js) (the combat VFX lights), [`World.js`](../../src/game/World.js) (`acquireSpellLight`), [`Weather.js`](../../src/game/Weather.js) / [`WeatherLook.js`](../../src/game/WeatherLook.js) (`gust`), [`IceSpellFx.js`](../../src/game/party/IceSpellFx.js) (the worked example), [`SwordmasterFx.js`](../../src/game/combat/SwordmasterFx.js), [`HolySpellFx.js`](../../src/game/party/HolySpellFx.js), [`EarthSpellFx.js`](../../src/game/party/EarthSpellFx.js) (the other heroes' looks), [`SpectralBlades.js`](../../src/engine/fx/SpectralBlades.js), [`RockSpikes.js`](../../src/engine/fx/RockSpikes.js), [`WardDome.js`](../../src/engine/fx/WardDome.js), [`PlayerCombat.js`](../../src/game/combat/PlayerCombat.js) (`HeroFx`), [`MemberCombat.js`](../../src/game/party/MemberCombat.js) (`SpellFx`), [`glowSpots.js`](../../src/game/combat/glowSpots.js), [`mayFight.js`](../../src/game/party/mayFight.js), [`BloomShaders.js`](../../src/engine/render/shaders/BloomShaders.js). |
| **Related docs** | [fx module](../architecture/modules/fx.md) · [sprite module §2.7](../architecture/modules/sprite.md#27-combat-flash-glow-and-highlight-combatfx) · [pixel module §5.6](../architecture/modules/pixel.md#56-fx-atlas-createfxatlas) · [lighting module §4–§4.1](../architecture/modules/lighting.md#4-lightpool-sharing-12-lights) · [render module §5.3](../architecture/modules/render.md#53-bloom) · [COMBAT.md §10–§11](../contracts/COMBAT.md#10-sprites) · [DRAGON_CAMPAIGN.md §6.8](../contracts/DRAGON_CAMPAIGN.md#68-heroes-party-player) · [PARTY.md §12.5](../specs/PARTY.md#125-the-look) · [Visual design](VISUAL_DESIGN.md) · [Cinematic look](CINEMATIC_LOOK.md) · [CINEMATIC_CAMPAIGNS.md](../ai/CINEMATIC_CAMPAIGNS.md) (the lessons doc) |

---

## Contents

1. [Start here](#1-start-here)
2. [The approach](#2-the-approach)
3. [Constraints and why](#3-constraints-and-why)
4. [The toolbox](#4-the-toolbox)
5. [Checklist](#5-checklist)
6. [The ice example: copy the shape, not the numbers](#6-the-ice-example-copy-the-shape-not-the-numbers)
7. [Pitfalls found the hard way](#7-pitfalls-found-the-hard-way)
8. [How to judge and measure](#8-how-to-judge-and-measure)
9. [Where things are](#9-where-things-are)
10. [The other heroes (2026-10-21/22)](#10-the-other-heroes-2026-10-2122)

---

## 1. Start here

Find the effect's owner first: it decides which fields the effect can use (§4.2) and which check
to start from.

| Effect | Code | Draws through | Check to start from |
| --- | --- | --- | --- |
| Player kit, the swordmaster (Aldric: the combo, Tempest Edge, Dragonfang Wave, Skyfall Judgement) | `PlayerCombat` keeps the moves (frames, hits, hit-stop, shake, sounds; timings in [`rules.js`](../../src/game/combat/rules.js), frames at 60 fps) and calls one-line hooks; the look is [`SwordmasterFx.js`](../../src/game/combat/SwordmasterFx.js) (`SwordStage` = `sys.sword`, its director on `pc.look`; the timings reach it as `pc.moves`) with the 3D swords of [`SpectralBlades.js`](../../src/engine/fx/SpectralBlades.js) | `HeroFx` (PlayerCombat.js: a 96-record pool, `soft` / `halo`, `pair()`; `spawn` returns null when full) and its own mesh | `combat.sword.json` in the campaign ([`combat_sword.js`](../../sandbox/combat_sword.js)); `combat.hero.json` on the fixture: `peak(name)` freezes a frame, `gpuAt(name)` gives GPU timings ([`combat_hero.js`](../../sandbox/combat_hero.js)) |
| The ice mage (Lyra) | [`IceSpellFx.js`](../../src/game/party/IceSpellFx.js) (`IceStage` = `sys.ice`) | `SpellFx`, its own meshes | `party.ice*.json` (helpers [`party_ice.js`](../../sandbox/party_ice.js)) |
| The cleric (Seraphine) | [`HolySpellFx.js`](../../src/game/party/HolySpellFx.js) (`HolyStage` = `sys.holy`, a `HolySpellFx` per cleric) | its own `SpellFx` | `party.holy*.json` (helpers [`party_holy.js`](../../sandbox/party_holy.js)) |
| The greatshield (Brannoc) | [`EarthSpellFx.js`](../../src/game/party/EarthSpellFx.js) (`EarthStage` = `sys.earth`, a `GreatshieldFx` per greatshield) with [`RockSpikes.js`](../../src/engine/fx/RockSpikes.js) and [`WardDome.js`](../../src/engine/fx/WardDome.js) | three `SpellFx` (magic, matter, metal glints), its own meshes | `party.earth*.json` (helpers [`party_earth.js`](../../sandbox/party_earth.js)) |
| Other companions (Cinderwatch's warden, ranger, mystic) | [`MemberCombat.js`](../../src/game/party/MemberCombat.js) | `SpellFx` | `party.vq.*.json`, `party.combat.json` |
| The four heroes at once | — | — | `vq_vfx.stack.json` / `vq_vfx.stack.lair.json` ([`vq_vfx_stack.js`](../../sandbox/vq_vfx_stack.js), §10.7) |
| Enemies, the boss, hit stars | `ai/*`, [`CombatFx.js`](../../src/game/combat/CombatFx.js), `Projectiles`, `GroundMarkers` | `CombatFx.play` | `brutes.*`, `swarm.*`, `dragon.*` |
| Any atlas frame, marker or burst on its own | — | — | [`sandbox/combat_fx.html`](../../sandbox/combat_fx.html) (`window.__cfx`) |

A companion's look lives in a package of its own, which `MemberCombat` calls through hooks at the
moves' moments (every gameplay line stays there); the player's the same way through
`PlayerCombat`. Each package is made only where its hero can fight (§6.12). The in-page fixtures
that join a hero by hook (`combat_vq.js`, `brutes.js`, `dragon.js`) show no look for the ice mage,
the cleric or the greatshield (`MemberCombat` logs a `console.info`); the `combat.hero` fixture has
the swordmaster but no ice mage, so its halo comes from the swordmaster's stage (§4.2). Sections
2–5 hold for any effect. Section 6 is the ice look's timing and palette and §10 the other heroes':
copy their shape, not their numbers. Take a baseline on master with the same probe, at the same
moments, before changing anything (§8).

## 2. The approach

**Light, form and motion, not see-through pixels.** Most of what makes an effect look rich in an
HD-2D diorama is that it lights its surroundings, has a real shape that the sun lights and
shadows, sits on the ground, and moves with anticipation, impact, hold and release. Translucency
adds little and breaks the depth of field, sorting and shadows (§3). So an effect here is built
from cut-out pixels (solid or gone, dither for partial presence), HDR colour that blooms, an
additive glow where it must be soft, one of the game's combat VFX lights, and, for big solid
magic, real 3D geometry with a pixel-art shader.

Before the ice pass, the Tomb's spikes were flat billboards with three frames and the Blizzard was
snow particles over a glyph. Neither lit anything, cast a shadow or ended with a payoff. The pass
ranked seven ideas by gain; the first five carry over to any spell:

| # | Idea | Gain |
| --- | --- | --- |
| 1 | **Light the scene**: a spell light, one of the game's 4 combat VFX lights (a cold flash at the impact, a dim flicker under a storm) | the biggest: the effect lights the diorama, not only itself |
| 2 | **Real 3D forms**: faceted crystals in one instanced mesh, sun-lit, shadow-casting, pixel-textured | the shape reads from every camera |
| 3 | **Stage it**: anticipation → impact → hold → release, the payoff last | the payoff was what the old look lacked most |
| 4 | **Seat it on the ground**: contact skirt, real shadows, a spreading cut-out decal | it stops floating |
| 5 | **Depth and wind**: far / mid / near layers the DOF treats differently, and a gust that moves the world | a storm reads as a volume with weather |
| 6 | **Edge-hugging glow and hue shifts**: lit edges above the glow threshold, bodies below; cyan highlights, blue-violet shadows, never pure white | colour and glow where the light catches |
| 7 | **Dither softness**: a dither that thins with distance from the centre | soft edges with no blending |

The rules of that pass are a fair quality bar for any later one: as good as possible without
alpha-blended sprites (additive glow and cut-out dither are fine); where two ideas clash, or one
looks worse than its absence, remove the weaker one and say so.

The second pass (§10) took the same ideas to three more heroes — 3D steel and gold swords, stone
spikes, a lattice ward dome, a light per hero, staging, seated decals — and found two things the
ice pass had not met: a light at a hit frame lands on foes the core's hit flash already whitens
(the rule in §4.8), and in a campaign whose foes and world are fire, every ally hue must stay out
of the fire band (the palette registry, §10.2).

## 3. Constraints and why

### 3.1 Cut-out, not blended

Character sprites and FX quads are **cut-out**: alpha test 0.5, no blending, depth written. The 3D
tools are cut-out too in their own way: `IceCrystals` and `RockSpikes` are opaque geometry (only
their skirts discard), `SpectralBlades` discards by its dissolve and ghost, `WardDome` is a
cut-out lattice, `GroundFrost` discards by its data texture. That is a design choice, not a renderer
limit — three.js blends, and the engine does blend a few things (§3.2). The reasons:

| Reason | What blending would break |
| --- | --- |
| **Depth of field reads depth per pixel.** | A solid pixel writes its depth, so its focus is exact. A half-transparent one either writes no depth (blurred like the ground behind it) or writes depth for something seen through (a halo of wrong blur). |
| **No sorting errors.** | Blended objects sort per object, not per pixel: overlapping billboards (party, foes, foliage, props) would sometimes draw in the wrong order. The depth buffer is always right. |
| **Shadows match the sprite.** | The shadow map is on / off per pixel and the shadow quad uses the same alpha test. |
| **Crisp pixel art, cheaply.** | The plum outline stays sharp; the opaque pass costs less. |
| **One draw call for every combat effect.** | `FxQuads` draws every slash, star, projectile and spell quad in one call. Blended quads would need re-sorting back to front every frame. |

The cost of the rule: no translucent energy, no smoky puffs. The answers are `soft` (§4.2), the
dither fades (§4.3) and the additive halo (§4.2).

Truly see-through pixels were considered and left out: alpha-to-coverage (the scene has MSAA; no
sorting, keeps depth, soft edges), a second blended pass for those pixels only (sorting and DOF
trouble return there), or a per-pixel dither (cheapest, matches the fades). All three clash with
the **glow texel** marker (§4.3), which relies on "alpha above 0.5 means solid"; a translucent
crystal would need its glow flagged another way (a separate mask).

### 3.2 Where blending is used, and why it is fine there

| Thing | Blending | Why it is safe |
| --- | --- | --- |
| Enemy telegraphs ([`GroundMarkers`](../../src/engine/fx/GroundMarkers.js)) | normal, no depth write, `renderOrder` DECALS + 1 | flat on the ground: no sorting against characters, nothing to focus |
| Particles ([`Particles.js`](../../src/engine/fx/Particles.js)) | per pool: `additive` (sparks, embers), `normal` (smoke, rain, snow), `cutout` (leaves, petals) | small, many, mostly additive (order-free) |
| Fire ([`FlameBatch.js`](../../src/engine/world/props/FlameBatch.js)) | the flame body opaque; glow and sparks additive | additive needs no sorting |
| God rays ([`GodRays.js`](../../src/engine/fx/GodRays.js)) | additive, no depth write | far from the in-focus characters |
| The sprite contact blob ([`Sprite3D.js`](../../src/engine/sprite/Sprite3D.js)) | normal | flat under the sprite |
| The FX halo (§4.2) | additive, depth-tested, no depth write | adding light gives the same result in any order |

The precedent: blend only what lies flat on the ground, or is additive, or stays away from the
in-focus characters.

### 3.3 The engine's other invariants

| Invariant | What it means for an effect | Where |
| --- | --- | --- |
| **The point-light count is fixed from the first frame: the lamps (≤ 12; campaigns always 12) + the 4 combat VFX lights.** | Never add or remove a light, never toggle `visible`: every lit shader recompiles. Take one of the VFX lights (§4.8); never a lamp. | [CLAUDE.md](../../CLAUDE.md) invariants, [lighting.md §4](../architecture/modules/lighting.md#4-lightpool-sharing-12-lights) |
| **Programs compile at load.** | Every new material is drawn once in the warm-up (against `postfx.sceneTarget`); programs after a full fight = programs after load. `GroundFrost`'s program key holds its capacity (`luminati-groundfrost-v1-<cap>`), so a second patch mesh made after the warm-up compiled a program mid-game (**prototype** on Cinderwatch: 67 → 68). | `CombatSystem.warmup` / `endWarmup`, `sandbox/combat.programs.json` |
| **Peaceful levels never see combat; levels without the effect never see its package.** | Combat-only engine modules are imported from their files and listed in `COMBAT_PURE` ([`vite.config.js`](../../vite.config.js)); a heavy package is its own lazy chunk, made only where it can play (`classMayFight('icemage' \| 'cleric' \| 'greatshield', …)`; the swordmaster's where the player's kit is his). None of the four is fetched on Cinderwatch or Emberfall, in dev and `--dist`. | COMBAT-01, `node tools/check-chunks.mjs`, the `*.none.json` suites |
| **The look is not the effect's to change.** | `postfx.settings` and `lighting.settings` are rewritten every frame (Weather, `CombatLook`); an effect never writes them. The one global it may move is `Weather.gust` (§4.9). | [CLAUDE.md](../../CLAUDE.md) invariants |
| **The ambient step.** | During a story scene on a set-piece level, `sys.fx` (`CombatFx`) keeps updating, and every hero's look stage gets `ambient` and **settles**: its lights dark at once, every one-shot faded out over 0.25 s of frame time and ended, its 3D forms dissolving or sinking, the marks of a state still up (ward rings, ice shells, Sanctuary, a bolt in flight, the Fang wave) faded and shown again when the fight resumes; nothing new starts. A talk or the map only holds the look (lights dark). A new effect settles too (§10.6). | [COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) V1 / V2, §10.6 |
| **Determinism.** | Seeded `RNG` / `hash2` only; an effect never draws from the combat RNG (`sys.rng` feeds damage rolls), never touches hits, hit-stop or a member's RNG. Gameplay digests stay. | §6.11 |
| **Budgets** ([the reference hardware](../architecture/PERFORMANCE.md#reference-hardware), 1600 × 900, 60 fps). | ≤ ~300 scene draw calls incl. the shadow pass; one 2048² sun shadow map; DOF at half resolution. | [ARCHITECTURE.md](../../ARCHITECTURE.md) §1 |
| **The combat clock.** | Effects age on the combat clock, so they hold through hit-stop (`dt` 0). A light's flash does not: it ages on the frame's own time (`frameDt`), so a hit-stop holds a lit frame, not a glare (§4.8; the ice look's Tomb flash too since 2026-10-22). | [COMBAT.md §4.3](../contracts/COMBAT.md#43-combat-clock-hit-stop-and-time-scales) |

## 4. The toolbox

Which hue and form belong to which hero, and which are the foes' language (fire, embers, glowing
cracks, red-orange ground rings), is the palette registry in §10.2.

### 4.1 Brightness: HDR, bloom, exposure and the tone map

Every effect colour is **linear HDR** written into PostFX's half-float scene target; tone mapping
happens once, in the OutputPass, after DOF and bloom (scene → DOF → bloom → OutputPass (ACES ×
exposure) → grade).

**Bloom keys on the brightest channel, not luminance.** The bright pass
([`BloomShaders.js`](../../src/engine/render/shaders/BloomShaders.js)) takes `max(r, g, b)` and
passes only the energy above the threshold, with a quadratic soft knee of 0.35 (hot pixels clamped
at 24). So bloom starts at a max channel of threshold − 0.35 and is linear from threshold + 0.35:

| Look | Threshold / strength / radius | Bloom starts at max channel | Linear from |
| --- | --- | --- | --- |
| Diorama (`Game._tunePost`) | 1.05 / 0.5 / 0.58 | 0.70 | 1.40 |
| Cinematic (`CINEMATIC_LOOK`; every Vanquish level) | 0.95 / 0.6 / 0.7 (warmth 0.6) | 0.60 | 1.30 |

A saturated blue blooms by its blue channel: `lanceLit` (0.62, 1.4, 1.85) has luminance 1.27 but
max 1.85. KNOWN_ISSUES COMBAT-15 and TASK_PLAYBOOKS §20 still phrase the threshold as luminance;
the code above is the rule. Bloom spreads by brightness, not by hue, so a blue that looks bright
still glows little: for cool colours the halo (§4.2) is the glow.

**Exposure rises after dark**, so one tint looks brighter at night. The values the game plays
(`DEFAULT_KEYFRAMES` merged with `KEYFRAME_OVERRIDES` from [`config.js`](../../src/game/config.js)
in `Game.js` and the editor; the arid set from [`Climate.js`](../../src/game/Climate.js)):

| Keyframe | Default palette: sun / exposure | Arid palette (`climate: "arid"`) |
| --- | --- | --- |
| Noon | 3.5 / 1.0 | 3.9 / 0.95 |
| Golden hour | 6.0 / 1.12 | 5.1 / 1.12 |
| Purple dusk | 0.85 / 1.46 | 0.85 / 1.46 |
| Blue hour | 0.38 / 1.36 | 0.42 / 1.36 |
| Night | 1.0 / 1.36 | 1.0 / 1.36 |

`uNight` is 0 from morning through golden hour and 1 at night: golden hour counts as day for every
factor below.

The atlas is sRGB: its grey levels W / L / MID / D / S / R (255 / 228 / 196 / 158 / 112 / 76)
decode to linear 1.0 / 0.776 / 0.552 / 0.341 / 0.162 / 0.072. A quad's final colour is that grey ×
its tint.

**What ACES makes of a tint** (a white texel × tint, three.js r186's ACES, exposure 1, no bloom or
grade; computed, 8-bit sRGB out):

| Tint | On screen |
| --- | --- |
| grey 1.0 / 1.2 / 1.5 / 2.0 | 226 / 232 / 237 / 242 (1.5 is already ≥ 235) |
| `HERO_TINT.flash` (2.0, 1.8, 1.2) | (242, 240, 233): white |
| `fangCore` (1.9, 1.45, 0.8) | (242, 236, 223) |
| `fang` (1.85, 0.42, 0.26) | (252, 196, 168): peach, not crimson |
| `lanceLit` (0.62, 1.4, 1.85) | (219, 235, 240): pale cyan |
| fire (1.0, 0.3, 0.08) / (0.7, 0.18, 0.06) | (236, 171, 99) orange / (222, 134, 76) |

The lead channel saturates early, so the other two decide how white a colour reads. To keep a hue,
keep the second channel at about 0.3 × the lead or less and the third at about 0.1 × or less. The
diorama grade then adds saturation 1.3 (cinematic 1.02): check on screen. Warm references on
master: `presets/dragon.js` `FIRE` / `EMBER`, `presets/brutes.js` `FLAME`, and `Particles.js`'s
note "hdr 2.4 (not 3): keeps the green through ACES". The exposure and the grade move a hue
further than ACES at exposure 1 says: a green on the noon sand reaches the screen yellow unless
its red is near 0, and a dark engraved gold reads in the fire band at golden hour (§7.1).

**Fire at run time.** `FlameBatch` is static: merged per level at build, with no runtime API.
A fire spell is FX quads (`wallFlame`, the dragon's frames) plus additive particles — never a
`createFlame` mesh per cast. On Sunhallow it must still read among 21 set-piece fires.

### 4.2 `FxQuads` — the combat FX batch

One instanced batch of atlas quads for every combat effect: one draw call, program
`luminati-fxquads-v1`, unlit, fogged, no shadows, identity transform. The game's batch holds 512
quads (`QUAD_CAPACITY`). Full API: [fx.md §9.1](../architecture/modules/fx.md#9-combat-batches-and-presets-combat-levels-only),
[COMBAT.md §11.1](../contracts/COMBAT.md#111-fxquads-srcenginefxfxquadsjs-fx-audio-input).

| Call | What it does |
| --- | --- |
| `alloc()` → handle, −1 when full | a fresh quad has `a` 0 and halo 0 |
| `set(h, p)` | allocation-free; `p = { x, y, z, frame, index, scale, rot, mode: 'billboard'\|'flat'\|'screen', dirX, dirZ, r, g, b, a, flipX, soft, halo }`; world size = frame px / 16 × scale |
| `free(h)`, `clear()`, `update()` once a frame | `update` uploads the dirty ranges |
| `enableHalo(strength = 0.7)` | makes the halo mesh once (below); a later call only sets the strength |

**Who can use which field.** The owner's layer decides (§1):

| Layer | `soft` / `halo` |
| --- | --- |
| `HeroFx` (the player swordmaster) | yes (since 2026-10-21: `HeroFxSpec` has `soft` and `halo`) |
| `CombatFx.play` (enemies, boss, hit stars) | no |
| `SpellFx` (companions) | yes |
| `FxQuads.set` directly | yes |

`set` reads `p.soft ?? 0` and `p.halo ?? 0`. A reused params object that has those fields must
write both on every `set`, or one quad's halo carries over to the next quad drawn with it.
`SpellFx` and `HeroFx` always write them.

**`a` < 1 is a dither fade** in **atlas-texel space** (Bayer 4 × 4 on `vUv × uAtlasSize`): a fading
slash dissolves in art-sized pixels, still cut-out and depth-writing.

**`soft` 0…1** — a radial dither falloff, still cut-out: density = 1 − smoothstep(1 − soft, 1, r),
r = 0 at the frame's centre and 1 at the middle of an edge (frame-local); the density multiplies
`a` before the same Bayer test; nothing past r = 1 (the corners) draws once soft > 0. Values that
looked best:

| Use | soft |
| --- | --- |
| Mist, a cloud's edge | 0.8–0.9 (the ice look's mist 0.85; above ≈ 0.9 a small frame gets too thin) |
| A glow disc / a glyph's inner glow | 0.45–0.85 (the Tomb's disc 0.85) |
| A vortex | 0.5–0.6 |
| A shockwave ring's rim | 0.3 |

A low-resolution frame scaled up shows the Bayer checker (pixel-art correct); keep big mist frames
at soft ≤ 0.85.

**The halo (opt-in)** — glow without transparency. `enableHalo` makes a second instanced mesh
(`<name>:halo`, program `luminati-fxquads-halo-v1`) sharing the batch's geometry and instance data:

| Property | Value |
| --- | --- |
| Size | each halo quad 1.9 × its quad (`uHalo`) |
| Shape | 12 atlas taps per fragment in two rings of six, at 0.12 and 0.26 **of the frame** (frame-local), counting opaque texels; coverage smoothstepped, so the glow follows the frame's shape |
| Weight | smoothstep(0.9, 1.8, max channel of the **tint**) × clamp(a) × the quad's `halo` (0…1) × strength |
| Blending | additive, depth-tested, no depth write, no fog, `renderOrder` 1 |
| Fade | smooth with `a` (the core dithers, the halo fades) |
| Soft quads | taps weigh by the falloff: the glow thins with the body |
| Quads that do not ask (`halo` 0, the default) | collapsed in the vertex shader: nothing drawn |
| Cost | +1 program; +1 draw call while a live quad has a weight; a batch without `enableHalo` has neither |

The gate is the instance tint's max channel: under 0.9 no halo at all, 1.1 ≈ 0.13, 1.35 ≈ 0.5,
1.8 full. Particles never get a halo; only FX quads do.

**Where the halo exists.** Every hero's look stage — `IceStage`, `HolyStage`, `EarthStage`,
`SwordStage` — draws `halo: 1` quads, so each calls `enableHalo()` with no argument in its
constructor (the one shared `HALO_STRENGTH` 0.7 of `FxQuads.js`, so it does not matter who calls
first) and draws a halo-weighted quad in its own warm-up; a stage is made only where its hero can
fight (`classMayFight(cls, …)`, the swordmaster's where the player's kit is his). Everywhere else a
quad's `halo: 1` is silently ignored. A stage adds the halo program on every level where it plays
and no other stage made it: on Vanquish's levels the ice mage's always has (+0 for the others); on
the `combat.hero` fixture, which has no ice mage, the swordmaster's adds it (+1). The `none()`
checks of `party_ice.js` and the `party.holy.none` / `combat.sword.none` suites assert no halo on
Cinderwatch, where no hero package plays (`party.earth.none` checks for no stage, no spike or dome
mesh and nothing fetched, not the halo).

**`SpellFx`** ([`MemberCombat.js`](../../src/game/party/MemberCombat.js), exported with
`FLAT_LIFT`, `GLYPH_A`, `RING_A`) — the companions' convenience layer over `FxQuads`: `new
SpellFx(sys, { halo })` (the halo weight of an effect that names none; 0 for the packages),
`add({ frame, mode, x, y, z, dirX, dirZ, scale | size, scaleTo | sizeTo, grow, rot, spin, color,
life, fadeIn, fadeOut, fps, loop, frames, follow, back, foot, alpha, soft, halo })` → a pooled
record or null (full batch), `kill`, `step(h)` on the combat clock, `write(vx, vz, k)` once a frame
(every tint × `k`), `clear`. A spent record goes back to the pool and the next `add` reuses it: a
record a package keeps a reference to (a ward ring, a glyph it moves) must have `life: Infinity`
and be killed by its owner (§7.6). The ground caps are module constants that callers pass as
`alpha` (dither caps that keep small foes visible): `GLYPH_A` 0.5, `RING_A` 0.6; `FLAT_LIFT` 0.3 u
lifts ground glyphs above the grass tufts that hide anything lower. (The greatshield's old billboard
spikes had `SPIKE_A` 0.85; they went with `RockSpikes`.) Each package that draws a lot keeps its
own `SpellFx` (Seraphine one, Brannoc three — magic, matter and metal glints, each with its own
night factor), so it owns its quads' step, write and clear.
`CombatFx.play(name | frame, …)` ([`CombatFx.js`](../../src/game/combat/CombatFx.js)) draws named
effects and any atlas frame into the same batch.

**`HeroFx`** ([`PlayerCombat.js`](../../src/game/combat/PlayerCombat.js)) — the swordmaster's layer
over `FxQuads`, made by `PlayerCombat` for that kit only and driven by its look: `spawn(spec)` →
a record or null (the pool or the batch full: dropped), a pool of 96 (measured peaks: the combo 8,
Skyfall 12, a Fang wave chained into a Skyfall 17); `pair(o, frame, color, halo = 1)` — a body and
its lit layer over it (§6.6: 0.012 u above a flat body, 0.03 u toward the camera for an upright
one); `update(dt)` on the combat clock; every tint × (1 − 0.6 uNight); `settle(dt, s)` fades every
record out on the frame's time in a story scene (the Fang wave's records only veiled, shown again
at the next `update`); `fadeTag(tag, s)` / `countTag(tag)` (a move cut short, the cap on live
cuts); records are recycled, so an owner keeps the record's `id` and asks `alive(rec, id)`.

### 4.3 Sprite channels (`Sprite3D` `combatFx`)

Lit sprites made with `combatFx: true` (program `luminati-sprite3d-lit-fx-v1`; the player, the
members and the foes on combat levels) take three uniform-only channels — no recompile, no-ops on
other sprites ([sprite.md §2.7](../architecture/modules/sprite.md#27-combat-flash-glow-and-highlight-combatfx)):

| Channel | Formula | Use |
| --- | --- | --- |
| **Glow texels** + `setGlow(r, g, b, a)` | texels painted at alpha **204** (0.8: pass the 0.5 test, < 0.98) add `uGlow.rgb × uGlow.a × their colour` as emissive | a staff crystal, eyes, magma cracks — a 1-bit glow mask in the alpha channel, no second texture |
| `setHighlight(r, g, b, a)` | `c += (c · rgb · (1 − smoothstep(0.45, 1.2, lum c)) + rgb · 0.035) · a` | any tint longer than a few frames: wind-up pulse, elite shimmer, chill, freeze (keeps the shading) |
| `setFlash(r, g, b, a)` | `mix(c, rgb, a)`, after the highlight | 2–4 frame flashes only (it flattens the sprite) |

`GLOW_ALPHA` / `glowTexel` are in [`CharacterSprites.js`](../../src/engine/pixel/CharacterSprites.js)
(the `gear.gemGlow`, ICE and HOLY ramps; the BLADE and CREST materials), the monsters' `GLOW` ramp
in `MonsterSprites`. The 204 survives only because sprite textures are NEAREST without mipmaps; a
filter change would smear the mask. Adding glow texels to an existing sheet changes that sheet's
hash, so new ones go behind a gear flag: Aldric's blade is its own material `M.BLADE` (the metal's
ramp, painted by the drawn sword only) and Brannoc's crest `M.CREST` (the gold's ramp, the tower
shield's crest only), glow texels only with `gear.bladeGlow` / `gear.crestGlow` (6351ee7) — every
other sheet byte for byte (`sprite_art`'s 86 and `party.vq.sheets`' 218 hashes unchanged).
`glowSpots(sheet)` ([`glowSpots.js`](../../src/game/combat/glowSpots.js)) finds a sheet's glow
texels per cell (`{ right, up }` from the feet, or null): the heroes' stars and clangs ride it (40
cells on Aldric's sheet, 39 on Brannoc's; 2–3 ms a sheet at combat load). A look that asks for a
glow its sheet does not paint lights nothing, so `setGlow` code can land before the texels.

**Dither fades.** `opacity` 0…1 discards in a 4 × 4 ordered pattern (`ditherMode` `'screen'`, the
default, or `'texel'`); shadow and blob follow. `bodyOpacity` dithers the visible quad only and
keeps the shadow. Same program.

Reference values on master:

| Who | Channel |
| --- | --- |
| Enemy hit flash | `setFlash` (2.2, 2.2, 2.2) a 0.85 for 2 f, then 0.4 for 2 f; area hits 0.4 (a crowd frozen in hit-stop would turn white) |
| Boss hit | white highlight 0.6 / 0.3 instead (a 4 u white silhouette bloomed into a glare) |
| Player hurt | flash (2.0, 0.35, 0.3) a 0.7 for 3 f |
| Wind-up | highlight (1.6, 0.7, 0.3) 0.45 ↔ 0.9 at 8 Hz |
| Elite | highlight (1.6, 1.3, 0.5) 0.12 ↔ 0.24 at 1 Hz |
| Chill | highlight (−0.45, −0.08, 1.15) 0.5 ↔ 0.62 at 1.5 Hz + flash rime (0.5, 0.78, 1.1) a 0.07 |
| Frozen | highlight (−0.3, 0.25, 1.5) a 0.6 + flash (0.5, 0.78, 1.15) a 0.3; under an ice shell highlight (−0.3, 0.2, 1.4) a 0.5 (`SHELL_HL`) + flash a 0.16 (`SHELL_FLASH`) |
| Glow | shaman (0.5, 1.0, 0.6) × 2.0; wyrmcaller (1.0, 0.55, 0.2) × 2.0, × 3.0 casting; bat × 2.5; the ice mage §6.8 |
| Glow, the golem | dormant 0.4; intro 0.4–0.6; phase 1 0.6; phase 2 0.6 → 2.0; phase 3 2.4 ↔ 3.4; + 0.5–1.0 at 8 Hz during a wind-up |
| Glow, Aldric's blade | steel (0.75, 0.85, 1.0), crimson (1.0, 0.16, 0.12) for Dragonfang, gold (1.0, 0.6, 0.15) for Skyfall; charging to 0.6 (A1 / A2), 1.0 (A3), 1.2 (Tempest), 1.4 (Fang), 1.3 (Skyfall); kicks 1.0, 1.6 (A3), 1.8 (each Tempest hit), 2.0 (Fang), 2.2 (the slam); τ 0.12, cap 2.5 — shown peaks 1.39–1.91, a small bright spot, no blob |
| Glow, Brannoc's crest | (1.0, 0.72, 0.3); charging 0.8 (Earthshatter), 1.1 (Bulwark); flashes 1.6 / 2.2; the ward's hold 0.5, then 0.25 ↔ 0.4 at 0.8 Hz while his ward rings are up; bash / block kicks 1.4 (shown ≈ 1.2); τ 0.12, cap 2.5 — 1.2 clear, 2.2 a bright flare of a few texels, 3.5 streaks |
| Glow, Seraphine's staff sun | (1.0, 0.75, 0.25); peaks 1.0 (bolt, Mend), 1.2 (Sanctuary), 1.3 (Judgement), 1.4 (the raise); flashes 1.5–2.0; τ 0.12, cap 2.3 |
| The heroes' highlights (the cleric's stage alone writes them) | ward shimmer (1.2, 0.9, 0.3) 0.06 ↔ 0.12 at 1.2 Hz for 1.5 s; heal pulse (0.45, 1.15, 0.35) 0.3 over 0.35 s; the raise (1.2, 0.9, 0.3) 0.4, the raised one 0.45 over 0.5 s — the strongest ask of a frame wins, written on a change, cleared while hushed or settling (§10.4) |

A status tint is a cold **ratio** through the highlight (negative red, positive blue: reds sink,
blues rise, shading kept), not a mix. Priority: hit flash > frozen > wind-up > chill > elite
([`Enemy.js`](../../src/game/combat/Enemy.js)).

### 4.4 Particles

Third tool, for many small bits ([fx.md](../architecture/modules/fx.md), [COMBAT.md §11.3](../contracts/COMBAT.md#113-particle-presets-particlesjs-particle_presets-fx-audio-input)).
The rule that keeps programs at load = after a fight: a **pool** is keyed by texture, variants,
blending, lit, pulse, tumble, aspect, streak, `fade`, twinkle, blink and night visibility, and
keeps the uniforms of the preset that made it. `CombatSystem.warmup` bursts the combat presets
once; a package preset copies the key fields of one warmed pool — the additive streaks of
`hitSpark` / `emberBurst`, the additive stars of `healGlow` / `magicBurst` / `sparkle`, the lit
smoke of `deathPoof` / `footstep`, the square bits of `splash` — and changes only per-particle
fields (colours, hdr, life, size, speeds, gravity, drag, spin, spawn box): no pool, no program
added. `fx/presets/party.js` exports those key fields as `STREAK`, `STAR`, `SMOKE`, `BITS`
(`holy.js` and `earth.js` spread them); `hero.js` keeps its own copies (`STREAK`, `STAR`, `SMOKE`,
`CHIP`). Hex colours are sRGB, converted to linear, then × `hdr`. `CombatSystem.burst` caps a
burst at 24; on hot paths pass an explicit count and no overrides.

The ice presets: `partyFrostShards` (streak, hdr 1.6), `partyFrostGlint` (star, 1.5),
`partyFrostTrail` (streak, 1.8), `partySnowfall` (bits, 1.0), `partyIceChunks` (bits, 1.05,
ballistic), `partySnowStreak` (streak, 1.4, a 7 × 1.6 × 7 box), `partyIcePuff` (star, 1.3). The
boss-death and level-up bursts sit at hdr 1.15–1.5 (COMBAT-16). Under the cinematic look keep the
hdr of particles that overlap by the dozen low (Vorthrax's breath jets 0.72).

The other heroes' presets (2026-10-21/22), all on warmed pools (no pool, no program added):

| Module | Presets | hdr |
| --- | --- | --- |
| [`presets/hero.js`](../../src/engine/fx/presets/hero.js) (the swordmaster) | `heroWindSpark` (slate-steel streaks), `heroFangEmber` (crimson and coral, never orange), `heroHoly` / `heroMote` (gold motes of Skyfall), `heroGlint` (steel stars), `heroGust` (dust at the feet), `heroDustRing` (Skyfall's low, dark dust ring), `heroDebris` (chips) | 1.15–1.6 (`heroFangEmber` 1.6); dust and chips lit or 1 |
| [`presets/holy.js`](../../src/engine/fx/presets/holy.js) (the cleric) | `holySpark`, `holyMotes`, `holyTrail`, `holyAscend` (pale champagne gold); `lifeRise`, `lifeMotes`, `lifeAscend` (green, low in red) | 1.0–1.3 (they overlap by the dozen at a payoff) |
| [`presets/earth.js`](../../src/engine/fx/presets/earth.js) (the greatshield) | `earthDustRing`, `earthGrit`, `earthChips`, `earthChipPuff` (matte: lit smoke and square bits); `earthShieldSpark`, `earthCrySpark` (warm metal); `earthWardMote` (azure) | sparks 1.6, motes 1.3, chips 0.9 |

Rules they keep: ally particles at hdr ≤ 1.6; no orange spark (embers are the foes' and the
burning world's); a green kept low in red (the stars add over the noon sand); `healGlow` is shared
with Cinderwatch, never retuned. The cleric's and the greatshield's old bursts in `party.js`
(`partyHoly*`, `partyRoarSpark`, `partyWardSpark`) were removed once nothing used them (6e76042).

### 4.5 `IceCrystals` — 3D effect geometry

Faceted ice spikes that the sun lights and that cast real shadows ([fx.md §9.5](../architecture/modules/fx.md#95-icecrystals)).
One `InstancedMesh`: 1 draw call + 1 in the shadow pass while any lives; programs
`luminati-icecrystals-v1` / `-depth-v1`; `COMBAT_PURE`.

| Call | Meaning |
| --- | --- |
| `new IceCrystals({ capacity = 64 })` | the ice look uses 48 (two Tombs) |
| `spawn({ x, y, z, height = 1.6, radius = 0.25, yaw, tiltX, tiltZ, seed })` → handle, −1 | (x, y, z) the foot on the ground |
| `set(h, { rise, crack, glint, glow })` | rise 0…1 (> 1 overshoots), crack 0…1, glint 0…1 (a band sliding tip → foot), glow (1 normal) |
| `free`, `update(dt)`, `warm()` / `unwarm()`, `dispose()`, `count` | `warm` puts one crystal at y −500 for the warm-up |
| `uniforms.uIceLook` | core, rim, seams, glint strengths (1 = as designed) |

What makes it read as pixel art in the diorama: a MeshLambertMaterial patched with
`onBeforeCompile` (sun, hemisphere, the point lights — the lamps and the VFX lights —, fog, shadows through a
`customDepthMaterial` running the same vertex code); flat-shaded facets; a 32 × 64 NEAREST texture
at 16 texels / u with **every shader term snapped to that texel grid**; light quantised into
half-stop bands with a soft knee above 0.7 ("a strong spell light pales the ice toward cyan, never
burns it white"); a 4-step shade ramp from blue-violet (0.66, 0.56, 1.16) to cyan (0.90, 1.04,
1.10); a 1-texel seam on each facet's lit edge and a dark line on its shadowed edge. The core
(`ICE_CORE` (0.04, 0.22, 0.62)) is not HDR; the terms that bloom are the rim (0.3, 0.9, 1.4), the
seam (0.4, 1.0, 1.5), the glint (0.8, 1.6, 2.0) and the cracks (0.55, 1.35, 1.95). Self-glow × 0.7
at night. Variety by seed: corners jittered (facet widths ±27 %, radii ±12 %), up to two side
shards (72 % / 42 %). A frosted skirt (cut-out rubble, then a dithered contact shadow) sits 0.05
above the foot.

**Ice only.** The palette is shader constants (`ICE_DEEP` … `ICE_RIM`) with no colour option. A
gold blade or a stone spike is a new module built the same way, with its own program, warm-up and
`COMBAT_PURE` entry — and since 2026-10-21 both exist: `SpectralBlades`, steel and gold swords
(§4.11), and `RockSpikes`, matte stone (§4.12); `WardDome` (§4.13) is an unlit cut-out sibling.
None of them imports `IceCrystals` or shares its programs (a shared depth key is a cache trap: one
program text per key). Changing this class changes the ice look's program text: re-run the shader
identity check (§8.3).

### 4.6 `GroundFrost` — cut-out ground decals

Frost spreading over the ground, frozen grass tufts rising out of it, cracks racing across it
([fx.md §9.6](../architecture/modules/fx.md#96-groundfrost)). One Lambert mesh: 1 draw call, no
shadow program, receives shadows, fogged, depth-writing, no blending; program
`luminati-groundfrost-v1-<capacity>`; `COMBAT_PURE`. Ice only like `IceCrystals` (no colour
option): a scorched-ground decal is a new module. (Aldric's molten scorch was dropped before it was
built: lingering glowing ground is the foes' language. His and Brannoc's craters are one cracked
quad that cools dark within 0.45 s, §10.2.)

| Call | Meaning |
| --- | --- |
| `new GroundFrost({ heightField, capacity = 8, tufts = true })` | pass `surface: (x, z) => tileMap._surface(x, z)` in the height field (the stepped, drawn surface), or frost follows the smooth ramp through stairs; the ice look uses capacity 4 |
| `add({ x, z, radius = 3, seed = 1 })` → handle, −1 | radius 0.25…7 |
| `set(h, { spread, fade, cracks, crackFrom, glow })` | missing fields keep their value; `crackFrom` moved by more than a texel (1/16 u) repaints — keep it fixed while cracks run |
| `crackTips(h, out)` → n | the leading points of running cracks (0 until painted): ride a star or a light on them |
| `ready(h)`, `painting()`, `update(dt)` | `update` paints one slice a frame; a patch draws nothing until its last slice |
| `warm()` / `unwarm()`, `paintMs`, `sliceMs`, `dispose()` | `warm` paints a full patch three times at load (≈ 15 ms) so the JIT is warm before the first cast |

Cost per patch: ≈ 0.6 MB of vertex buffers + 256 KB of texture. The texture is in world texels
(16 / u, aligned with the terrain); cells are flat at the height under their centre and follow a
ramp only within 0.12 u, so frost never climbs walls. Colours run from deep blue-violet (0.15,
0.19, 0.44) to pale cyan (0.58, 0.8, 0.93), sparse HDR sparkle (1.5, 2.3, 3.1) that blooms, and a
cold self-light so it stays pale in shade; nothing pure white. Frost over water lies on the bed
height (ice on water is not handled).

### 4.7 `GroundMarkers` — enemy telegraphs

A separate visual language for "this will hit you" ([COMBAT.md §11.2](../contracts/COMBAT.md#112-groundmarkers-srcenginefxgroundmarkersjs-fx-audio-input)):
terrain-draped, quantised to 16 texels / u, blended, styles `enemy` | `player` | `lock` |
`barrier` | `magma`. Allies' spells never use enemy-style markers; their ground glyphs are flat FX
quads at `FLAT_LIFT`. A new style is a shader branch (still one program), a `MarkerStyle` member in
[`combat/types.d.ts`](../../src/game/combat/types.d.ts), and additions to
[COMBAT.md §9.5](../contracts/COMBAT.md#95-shapes) (`MarkerSpec`) and §11.2. Wind-ups stay ≥ 18 f
for every enemy ([COMBAT.md §7.3](../contracts/COMBAT.md#73-telegraph-grammar-binding-for-every-enemy-attack)).
The resolve white is (0.95, 0.88, 0.78): its brightest channel stays under the 1.05 bloom threshold.
The swordmaster's Skyfall rings are the one ally use: core-owned `player` markers (one colour, gold),
their alpha × (1 − 0.5 uNight) after dark and × (1 − 0.6 · low) under a low sun by day (low =
1 − smoothstep(0.3, 0.65, the sun's height): 0.54 at the Wyrmspine's 17.3).
Ally glyphs are FX quads and can still cover a telegraph's fill or edge (§9.2).

### 4.8 Spell lights — the combat VFX lights

The only way to light an effect: take one of the game's **combat VFX lights**, never a lamp and
never a new light. Every game has 4 (`VFX_LIGHT_COUNT`,
[`VfxLights.js`](../../src/engine/lighting/VfxLights.js), [lighting.md §4.1](../architecture/modules/lighting.md#41-vfxlights-the-combat-vfx-lights)),
made by `Game.init` on every page and level before the first level is built — peaceful levels,
rooms and campaigns included — so the point-light count is the lamps + 4 from the first frame, and
no level file is read to decide it. A free light is parked at intensity 0 far below the world.

`World.acquireSpellLight({ minor = false })` → `SpellLight | null` (via `VfxLights.acquire`):

| Call | Meaning |
| --- | --- |
| `set(x, y, z, { color, intensity, distance, decay, flicker })` | lit at once (no fade); defaults: color [0.2, 0.45, 1.7] linear (or a three.js colour, sRGB), intensity 20, distance 9, decay 1 (lamps use 2), flicker 0…1 (speed 9); × `settings.pointLightMul`; day and night alike |
| `off()` | intensity 0, still held |
| `release()` | parked and free again; later calls do nothing |
| `held` | still yours: false after `release`, a takeover (below), a travel or `dispose` — a dead handle's calls do nothing |

What `acquire` gives: a **free** light first; when none is free, a request that is not `minor`
takes the light of a `minor` one (that handle goes dead: check `held`), a `minor` request gets
null. So a spell's light always comes before a short spark's while fewer spells than lights are
up. Intensities are in lantern units (a torch is 6–14). These lights cast no shadows. Count the
outcomes in tests: `heroInfo().ice.lights` and `heroInfo().earth.lights` (`acquired` / `refused` /
`held`), `sys.holy.info().lights` and `sys.sword.info().lights` (`held`, `asks`, `refused`);
`party_ice.js` and the stacked probe wrap `VfxLights.acquire` itself (the stacked probe tells each
ask's hero by its stack).

**The budget.** 4 lights for the whole game, shared by every caster and every effect, with no
rank or priority among them. Four packages take them, and each follows one rule: **at most one
field light** at a time, re-targeted across its own skills (a new skill takes its previous one's
light over; never released and asked again between them), **plus at most one `minor` spark** (a
free light only; the ice mage a short one per lance, at most two). With four heroes that is at most
4 field lights, so a field ask is never refused
— it gets a free light or takes a minor's —, and while four fields are up the sparks go unlit.

| Package | Field light | `minor` |
| --- | --- | --- |
| Ice mage (Lyra) | the Tomb, the Blizzard | each lance's impact |
| Swordmaster (Aldric) | Tempest Edge, Dragonfang Wave, Skyfall | the A3 thrust, the Healing Draught |
| Cleric (Seraphine) | Judgement, the raise | Holy Bolt, Mend, Sanctuary's fill (re-asked at most every 0.5 s while lost); a slot goes back to an older spell of hers still up when the newer one ends |
| Greatshield (Brannoc) | Earthshatter (charge → slam → hold), Bulwark (the cry sliding into the ward) | a landed bash or mace, a block (at most one block light per 0.3 s) |

In the stacked four-hero fight (§10.7) every hero held at most 1 field + 1 minor, no field ask was
refused and the scene had the lamps + 4 point lights at every check. Handle null everywhere.

**The hit-frame light rule** (decision D-1 of the heroes' review, 2026-10-22). A hero's flash at a
hit frame lands on foes the core's hit flash is already whitening (`setFlash` 0.85 for 2 frames,
held by the hit-stop; §4.3): a light on them only spreads that flash's bloom and lens streaks, and
held through a hit-stop it was measured at 2 × master's white (§7.4). So, for every hero light:

| Rule | How |
| --- | --- |
| Flashes and pulses age on the **frame's own time** | `frameDt` of `LookStage.update`, not the combat clock: a hit-stop holds a lit frame, not a glare. Seraphine's Judgement payoff goes further: its light waits at the inhale's level until the hit-stop ends, then flashes |
| A flash's part above its light's hold × **dayK(0.25)** | I = hold × dayK(0.4 or 0.55) + (flash − hold) × f × dayK(0.25) |
| Standing warm lights (gold, amber, crimson, life green) × **dayK(0.4)**; cool ones (steel, ward, ice) × **dayK(0.55)** | a warm light adds to the red and green that pale sand already has near clip (Seraphine's critic: a payoff of 12 gave pale235 +20.5 points at × 0.55, +14.3 at × 0.4) |
| **≤ 6** at night (dayK 1) | Aldric's `LIGHT.cap` (`_put`), Seraphine's `LIGHT.cap` (`_lit`); Brannoc's by construction (slam 2.5 + 3.5, cry 6) |
| **No pulse on a foe in hit-stop** | Aldric's Tempest hits and Fang bites pulse no light; the Fang light rides the wave's front, not the foes it bit |
| **Nothing below 2 u** over the ground | Seraphine clamps every light at 2 u (`minLift`), Aldric's lifts are ≥ 2: low warm lights whiten pale sand (§7.2) |

The ice look follows the rule too since 2026-10-22: her Tomb's flash and shatter blink age on the
frame's own time (`fl.lt`, fed by `IceStage.update`'s `frameDt`), their part above the hold ×
dayK(0.25) (`DAY.flash`), every light of hers ≤ 6 (`LIGHT.cap`); her charge (0.6 u over the leading
crack) and a lance's spark (0.6 u over where it struck) stay low and short. Brannoc's charge (3 at
1.2 u) and his swing and block sparks (3–4 at 0.9 u, 0.1–0.12 s, × 0.4 by day) stayed as the
synthesis allowed them (§9.2).

**The hit flash keeps the point lights off (2026-10-22).** In the combat sprites' shader
(`Sprite3D` `patchCombatFx`, every combat level) each point light — the lamps and the 4 combat VFX
lights — reaches a sprite × (1 − its hit flash's `a`): a spell's light over a struck foe no longer
lifts the part the flash leaves, so the flash's bloom does not widen under it (KNOWN_ISSUES
COMBAT-27, resolved). One more line in the `luminati-sprite3d-lit-fx-v1` program, no program added.

**Dark when hushed.** While the combat does not run (a talk, the map; not the photo mode) every
package's lights are `off()` and still held; in a story scene on a set-piece level (the ambient
step, §10.6) they go dark at once — the swordmaster's and the greatshield's given back. Every
write checks `held` first: a handle taken over or freed by a travel is dropped, never written.

**Lifecycle.** A travel (`Game._detachLevel` → `releaseAll`) frees every light; every stage gives
its lights back on a death or a rest (`dropLights`, from `CombatSystem.resetEncounter`; the moves
still up go on unlit) and on its `dispose`; later calls on those handles do nothing. A revive or a
reset clears a director (`PlayerCombat._clearHeroFx` → `look.clear()`, a member's reset → its
director's `clear`), its lights with it. A light released by its own effect is released on every
exit path: the move's end, a takeover, a cut short (Tempest Edge cut by a death flies its blades
out and gives its light back), a death, a revive, `clear`, `dropLights`, `dispose`, a travel.

**The cost.** Every lit program loops over the lamps + 4 on every level, free lights included
(they add exact zeros): measured on the GTX 1060 at 1600 × 900, ≈ 0.4–0.55 ms more in the scene
pass (+11–14 %; Emberfall by day 4.75 against 4.20 ms, Gildhaven +0.53 ms, a Wyrmspine fight
+0.25 ms), peaceful levels included ([PERFORMANCE.md §5](../architecture/PERFORMANCE.md#5-known-limits)). The
lamps keep their flicker seeds and uniform slots (`indexed: false`, their own group), so a level's
look does not move (the same frozen frame with and without them: ≤ 1 px by 1 level on Emberfall,
the noise of drawing it twice; 0 px at night and on Gildhaven), and the §16 fingerprints (draw
calls, triangles, colliders, programs, the lamps' seeds) of the five small and big levels are
unchanged but for the scene's 4 more point lights.

**After all four have been lit** (decision D-7). Once all 4 VFX lights have been lit, the scene
pass can stay ≈ 0.3 ms (≈ 12 %) slower for the rest of the level, on top of the cost above: 4
lights lit and released with no hero involved took Sunhallow's idle scene from 2.505 to 2.877 ms
and it was still 2.868 after 600 frames (1600 × 900). It is intermittent (one run rose only at the
release, another not at all), it happens on the master before the heroes too, and draws, programs,
render state and the GL call stream are identical — most likely the driver specialising the lit
shaders on the zero-valued light uniforms. The heroes' stacked payoffs now light all four in play
(Sunhallow idle after the stack 2.83–3.00 ms against 2.56–2.72). Documented, not capped: whole
frames stay ≈ 5.2 ms of 16.7, and a cap of 3 lit at once would refuse a fourth hero's light in the
stacked moment for no visible gain. Measure k = 3 before changing it (§9.2).

**Why not the lamps.** Until 2026-10-21 spells borrowed from the level's pool (a parked spare, else
the light of a lamp out of view). It cut lamps on screen and refused every spell where the pool was
full (the lair: 26 lamps, 12 lights, no spare) — §7.4.

### 4.9 `Weather.gust` — the effect moves the world

`weather.gust` = target extra wind (0 none, 1 doubles it). `Weather.update` eases toward it (rate
7 in ≈ 0.3 s, 2.2 out ≈ 1 s, snapping to 0 below 0.001); `applyWeatherWind` sets
`uWindStrength = strength × wind × (1 + gust × (1 + 0.3 p))` (p a slow pulse) and swings the
direction by gust × 0.22 × p rad **keeping `uWind`'s length** (it sets the grass waves' pace).
`setWorld` (a travel) resets it. It is global. Readers of `uWind` and `uWindStrength`: Particles,
Foliage, FlameBatch and `props/Wind.js` (grass, trees, every flame and smoke column, wind-driven
particles); `Structures` reads only `uWindStrength` (the windmill sails). The sky and its clouds
do not follow it (`Sky.js` has its own `uWind`, set once). The ice look caps it (`STORM.gust` 1.2,
`gustFire` 0.5 where `World.flames` exists) and writes 0 once, then leaves Weather alone. It is
the only writer: the Tempest Edge and war-cry gusts of the other heroes' designs were dropped (one
global direction, no vortex; at 0.5 on every Vanquish level, easing in over ≈ 0.3 s so a 0.83 s
spin peaks as it ends, and leaning 21–25 set-piece fires), which also spared a gust arbiter.

### 4.10 The FX atlas: frames that do not move

[`createFxAtlas()`](../../src/engine/pixel/FxSprites.js): 1024², NEAREST, sRGB, binary alpha, grey
frames that the tint colours, 1 px gutter; base frames byte for byte in the top-left 512²; package
frames (`pixel/fx/*Fx.js`, prefixed names, listed in `FX_MODULES`) shelf-packed. Frames added to a
layout in use say which batch they came in, `late: <generation>`; a retired frame's cells stay
empty in its module's `RESERVED`, with its old `late`. Reason: the `a` dither is phased in atlas
texels, so a moved frame dissolves differently. The pen paints grey only, so one quad has one hue
(§6.6).

| Generation | Batch | Frames |
| --- | --- | --- |
| 1 (`late: true`) | the ice mage's (2026-10-19, [`partyFx.js`](../../src/engine/pixel/fx/partyFx.js)) | ten `partyIce*` frames (the same batch retired three older frames into `RESERVED`: `partyFrostFloor`, `partyIceSpike`, `partyFrostLance`) |
| 2 (`late: 2`) | the swordmaster's (2026-10-21, [`heroFx.js`](../../src/engine/pixel/fx/heroFx.js)), **frozen** at its merge (10f1759) | `heroGaleLit` 64 × 32 × 4, `heroThrustLit` 48 × 12 × 3, `heroWaveLit` 64 × 32 × 4, `heroFangCrest` and `heroFangCrestLit` 48 × 40 × 4, `heroCut` 24 × 12 × 3, `heroBite` 32 × 32 × 3, `heroRunes` 48 × 16 × 2 (≈ 39 k texels); 0 existing cells moved |
| 3 (`late: 3`) | *The Bells of Evermere* (2026-10-22): the enemy pack's modules and the bellwarden's `FRAMES`, **registered at run time** (`registerFxModule`) before the combat builds its atlas, only on the pages that use them ([pixel module §5.6](../architecture/modules/pixel.md#56-fx-atlas-createfxatlas)) | the pack's `evIceWall`, `ev*`, `evg*`, `gullet*`, `evk*` frames and her `bellArc`, `bellRingS`, `bellPeal`, `hammerArc`, `hammerCrack`, `bellMark`, `bellNote`, `bellWave`; every page without them keeps the layout above byte for byte |
| 4 | the next batch | — |

The cleric and the greatshield added no frames: their looks reuse the party's frames (Brannoc's
clang is `partySunburst` frame 2, a ring of rays) and draw their solids in 3D.

**One generation per batch.** The packer sorts by generation (`+(late ?? 0)`), then by height
(tallest first), then by name, so a later batch packs after every earlier frame and moves none of
them *(since 2026-10-21; master's layout byte-identical before and after the change)*. Within one
generation frames sort among themselves, so a frame added to a generation already in use moves its
later cells: freeze a generation when its batch lands and give the next batch the next number.
Before the generation key, `late` was a boolean and a second batch moved the first (an exact
replica of `packFrames` on the 2026-10-19 master):

| One new late frame (boolean `late`) | Cells moved | `partyIce*` frames moved |
| --- | --- | --- |
| 64 × 64 × 4 | 23 | all ten |
| 16 × 16 × 4 | 15 | six |
| 8 × 8 × 2 | 0 | none |

With `late: 2` each of those moves 0 cells, and retiring a late frame into `RESERVED` (which
keeps its `late`) moves 0 cells too. Whatever the change, diff the whole layout before and after:

```bash
node --input-type=module -e "const m = await import('./src/engine/pixel/FxSprites.js'); process.stdout.write(JSON.stringify(m.fxAtlasLayout()))" > .check/atlas-before.json
```

Run it again after the change and list the moved, removed and added names with a small `node -e`.
`sprite_art.combat.json` hashes only the base 512²: nothing else checks the extension. Space left
(computed from `fxAtlasLayout()` and the frame sizes, gutters included, `RESERVED` cells left
out): the atlas is 41.0 % full (36.9 % before generation 2); the bottom region is used down to row
738 of 1024 (674 before).

### 4.11 `SpectralBlades` — 3D swords

[`SpectralBlades.js`](../../src/engine/fx/SpectralBlades.js): the swordmaster's Tempest Edge blades
and Skyfall's giant sword. One `InstancedMesh` of faceted swords (≈ 100 triangles each, flat-shaded),
lit by the sun, the hemisphere and the point lights, casting sun shadows; programs
`luminati-spectralblades-v1` / `-depth-v1` (the depth pass runs the same vertex code and the same
cuts, so the shadow follows a dissolve); +1 draw call and +1 in the shadow pass while any sword
lives; `COMBAT_PURE`. Made by `SwordStage` only where the player's kit is the swordmaster's.

| Call | Meaning |
| --- | --- |
| `new SpectralBlades({ capacity = 16 })` | the swordmaster's stage uses 16 (Tempest Edge's 4 blades × 3 with their ghosts, Skyfall's sword + 2 ghosts) |
| `spawn({ x, y, z, length, width, palette, seed })` → handle, −1 | (x, y, z) the point; `length` point → pommel and `width` the blade's, in u; `palette` 0 steel, 1 gold; `seed` the streaks and runes |
| `set(h, { x, y, z, ax, ay, az, nx, ny, nz, dissolve, dissolveDir, ghost, glow, runes })` | the point, the axis (point → pommel, normalised here) and the flat's normal (made perpendicular here) — not yaw / pitch / roll; `dissolve` 0…1 a cut-out texel threshold sweeping from the point (`dissolveDir` +1), the pommel (−1) or everywhere (0) — run backwards it materialises; `ghost` 0…0.99 a share of texels cut out everywhere (a see-through sword, still cut-out); `glow` the fuller's core, runes, seams and gems (1 normal); `runes` 0…1 the rune band lit from the guard toward the point |
| `free`, `update(dt)`, `count`, `warm()` / `unwarm()` (a steel and a gold sword far below the world), `dispose()` | |
| `uniforms.uBladeLook` | the light's floor (0.45), seams, runes and core, the dissolve's front (1 = as designed) |

What makes a sword read in the diorama:

| Choice | Why |
| --- | --- |
| **Facet tones keyed in view space**: each facet's step of the 4-step ramp from a fixed key at the upper left of the view (normal · (−0.5, 0.55, 0.65): > 0.72 / 0.5 / 0.22 → steps 3 / 2 / 1, else 0), a step down in a cast shadow; the scene's light, its hue and the shadows then scale it | under a high sun every facet of an upright blade gets the same light: by the sun alone the blade read as one flat tone. A pixel artist lights metal from a fixed key |
| A bold profile: edge bevels ≈ 30°, fuller halves ≈ 17°, a guard, gems, a banded grip, a pommel | a sword reads by the split of light between its facets |
| The light quantised as `IceCrystals`' (half-stop bands, the soft knee); each palette a 4-step albedo ramp tuned for the knee (× ≈ 1.47 at most) | a strong spell light pales the metal, never burns it white; a ramp judged before the knee burned gold to cream |
| The gold sword's body **blackened steel** ((0.045, 0.04, 0.045) … (0.30, 0.27, 0.25)), its edge bevels and fittings gold ((0.17, 0.08, 0.014) … (0.68, 0.42, 0.10)), its lit lines pale gold (seam (1.40, 0.92, 0.38), runes (1.30, 0.90, 0.40)) | a gold body had the value of a sunlit village's golds; dark steel with gold edges reads as a sword against them |
| A 1-texel gleam on the cutting edge (HDR: it blooms; brighter in the sun), engraved dark fuller rims, the sun mirrored in hard bands (a whole facet flashes: turning blades sparkle), brushed streaks | metal, at 16 texels / u |
| The fuller's faint core and a rune band (hashed 3 × 5 glyphs on a wide blade, a lit line on a narrow one), the dissolve's front a 1-texel bright line; self-glow × 0.7 at night | the spectral part, and where it shows |
| Keep `glow` low on a big sword: the swordmaster's base 0.75, flares +0.5 (a Tempest hit) and +0.6 (the slam), × dayK(0.8) | on the Skyfall sword (8 u then) a flare to 2.2 whited the noon slam (4.7 %): on a big emissive object every term blooms (§7.2) |

Cost: the constructor 0.2–0.3 ms; +2 programs, compiled by the warm-up.

### 4.12 `RockSpikes` — 3D stone

[`RockSpikes.js`](../../src/engine/fx/RockSpikes.js): Earthshatter's stone spikes. Built the way
`IceCrystals` is, with its own geometry, vertex code, palette and programs
(`luminati-rockspikes-v1` / `-depth-v1`; no export of the ice shared, no depth key shared); one
`InstancedMesh`, sun-lit, shadow-casting, **matte** (no emissive term at all: stone is lit, it does
not shine); +1 draw call and +1 in the shadow pass while any spike lives; `COMBAT_PURE`.

| Call | Meaning |
| --- | --- |
| `new RockSpikes({ capacity = 24 })` | the greatshield's stage uses 24 (an Earthshatter's ring with its small companions) |
| `spawn({ x, y, z, height, radius, yaw, tiltX, tiltZ, seed, aspect })` → handle, −1 | (x, y, z) the foot; `tiltX` / `tiltZ` the tip's offset (u); `aspect` 0.5…1 squeezes it into a slab |
| `set(h, { rise, crack, height, radius })` | `rise` 0…1 (> 1 overshoots, 0 sunk into the ground), `crack` 0…1 dark fractures in their reveal order, `height` / `radius` live (the caster's readability rules ease them; the lean keeps its angle) |
| `free`, `update(dt)`, `count`, `warm()` / `unwarm()`, `dispose()` | |

| Choice | Why |
| --- | --- |
| A five-sided craggy spike: four stacked rings, corners jittered and twisted by seed, a blunt off-centre tip; no side shards | faces break into planes of stone, no two alike; a cluster of shards read as crystal |
| Tall and chunky (the greatshield's 1.15 + 0.4 u, radius 0.36–0.46) | thin spikes read as obsidian |
| A 32 × 64 procedural texture at 16 texels / u (tone blocks, wavy strata every 5–7 texels, pits, flecks, the cracks' order), every term snapped; the ice's light bands and knee; a 4-step ramp from violet-brown shadow to warm lit stone; dust over the lowest 0.25 u; a 1-texel lit seam (× 1.3 albedo, not HDR); `crack` darkens fracture texels × 0.35 with a pale dust edge | pixel-art stone that a spell light lights as it lights the ground |
| **A warm ground bounce tied to the sun's height**: faces turned from the sun get `uSunColor` × 0.33 × the sun's height (≈ 0.3 at noon) | without a bounce a shaded face was a black wedge; a fixed one paled the spikes to the sunlit ground's value under the golden-hour sun (its colour 1.7 × noon's) |
| A skirt at the foot (cut-out rubble, a dithered contact shadow; casts none), 0.05 above the foot, the foot sunk 0.02 | it sits on the ground |
| The rise thinner while shooting up and overshooting (width × 0.6 → 1), less than the ice's | squash and stretch; stone gives less |

Cost: the constructor 1.1–1.7 ms (the texture); +2 programs, compiled by the warm-up.

### 4.13 `WardDome` — a 3D lattice of light

[`WardDome.js`](../../src/engine/fx/WardDome.js): Bulwark's ward. One hemisphere drawn as a hex
lattice: cut-out (solid or gone), depth-writing, unlit, fogged, double-sided, no shadow; program
`luminati-warddome-v1`; one draw call while shown, none hidden; one dome at a time (a second `show`
moves it); `COMBAT_PURE`.

| Call | Meaning |
| --- | --- |
| `show({ x, y, z, radius })` | over (x, z), its base at y, 0.8 × `radius` tall, unrisen (the greatshield's: radius 2.6–3.4) |
| `set({ rise, dissolve, sweepA, sweepB })` | `rise` 0…1 (it grows up from its base ring with a lit leading row), `dissolve` 0…1 (top-down, Bayer), two highlight bands' heights (0…1; < 0 none) |
| `hide()`, `shown`, `artPx` (screen pixels per art pixel: the lines' minimum width), `warm()` / `unwarm()`, `dispose()` | |

| Choice | Why |
| --- | --- |
| Hex cells of ≈ 16 surface texels (1 u), a whole number round the base, lines 2 texels wide, widened where seen edge-on so never under one art pixel | 10-texel cells with 1-texel lines read as a thin wire globe at the 30 u game camera; the widening stops the silhouette shimmering |
| By the view angle f = 1 − \|n·v\|: f > 0.78 the rim band (lit lines, above 1.4 u a 25 % dithered fill), 0.5…0.78 body lines, below 0.5 open | the dome's middle and its near base stay clear: the foes and the party inside read through it |
| On the camera's half, 4 cells in 10 left out **whole** (a hash per cell) | a dither cap on texels broke the near lines into dashes ("blue confetti") |
| Lines (0.06, 0.18, 0.55), the rim band, the sweeps and the leading row (0.15, 0.40, 1.25): azure under the halo's gate; × 0.55 at night | a little bloom from the lit blue, no white dome after dark |

Cost: the constructor 0.1–0.3 ms; +1 program, compiled by the warm-up.

## 5. Checklist

For a new or improved combat effect:

0. **Find the effect's code and its check** (§1). Take a baseline on master with the same probe,
   render scale locked, at the same moments, before changing anything.
1. **Plan the beats**: what lights, what stands, what sits on the ground, the four beats. The hit
   stays at the move's gameplay frame; `hitStop` and `shake` are gameplay.
2. **Cut-out only** for anything near characters: `a` dither, `soft`, dither caps. Blend only flat
   ground decals or additive layers.
3. **Keep the hue through ACES** (§4.1): lead channel about 1.2–1.5 at most, the others well below
   it; never pure white. Bloom by the largest channel (diorama 0.70 / 1.40, cinematic 0.60 / 1.30).
   Halo gate 0.9 → 1.8: bodies under 0.9, lit layers above.
4. **Halo** only through `SpellFx`, `HeroFx` or `FxQuads.set`. It exists only where a stage calls
   `enableHalo` with the shared strength and warms a halo quad; `halo` 1 only on small bright
   quads (frames ≤ 64 px), big ground frames 0. Update the `none` checks (`party_ice.js` `none()`,
   the `*.none.json` suites) if you make it elsewhere.
5. **Light**: `sys.world.acquireSpellLight()` (`{ minor: true }` for a short spark). Handle null
   (4 combat VFX lights for the whole game, shared) and a dead handle (`held` false). One field
   light per hero, re-targeted across its skills, and at most one minor. Linear colours; decay 1
   at ≥ 2 u (≈ 3 u for a payoff); a short flash into a low hold, by the hit-frame rule (step 23).
   Release it on every exit path, and keep it dark while the combat does not run.
6. **Day and night factors** for every emissive and light; check noon, golden hour and night (in
   the shipped Vanquish campaign noon and golden hour come first: it cannot fight at night, §8.1).
7. **Readability**: foes visible through the whole effect at the game camera; nothing tall between
   the camera and a target; no veil at the hit frame.
8. **Grass**: something that stands among it, or lift above it (`FLAT_LIFT` 0.3).
9. **Programs**: every material warmed at load; programs at load = after the effect.
10. **Lights**: the count stays the lamps + 4 (`state().pointLights` and `state().vfxLights.count`);
    every lamp handle the pool's own, on one of its descriptors or parked (a pooled level retargets
    them as the camera moves), never a VFX light; every VFX light free (held 0, lit 0) after the
    effect and a travel.
11. **Global writes** (gust only; never the look): capped per level, hushed in scenes, reset on
    travel.
12. **CPU**: no paint or bake over ≈ 4 ms in one frame (`GroundFrost`'s slices run 1–4 ms); slice
    it; time the cast frame in the shipped level.
13. **Allocation-free** per-frame loops; pools sized from a measured peak.
14. **Atlas**: new frames pack after every existing late frame, as the next generation
    (`late: 3`; §4.10); diff `fxAtlasLayout()` before and after — every existing cell stays put;
    retired frames go into `RESERVED`.
15. **Determinism**: own seeded RNG; the owner's digest unchanged.
16. **Chunks**: `COMBAT_PURE`, own lazy chunk if heavy; no lazy audio pulled where it must not be;
    `node tools/check-chunks.mjs`.
17. **Every content path** that can trigger the effect makes its stage.
18. **Reused params objects**: one that carries `soft` / `halo` writes both on every `set`
    (`HeroFx` and `SpellFx` do); a `SpellFx` record a package keeps has `life: Infinity` (§7.6).
19. **Judge**: crops at 1280 × 720 and 1920 × 1080, three hours, the brightest level, stacked
    effects; white measured from the canvas with the smallest-channel rule, render scale locked,
    against master; GPU time at the peak; a layer-off grid.
20. **Review** in the shipped content by separate lenses; fix against the reviewer's probe.
21. **Docs**: the contract's row (COMBAT.md, the package's contract), the module doc, this page's
    numbers if you changed a tool.

Added by the heroes' pass (2026-10-22):

22. **Scene settle** (the ambient step, §10.6): in a story scene on a set-piece level the lights go
    dark at once, every one-shot fades out over 0.25 s of frame time and ends, 3D forms dissolve or
    sink, the marks of a state still up fade and come back when the fight resumes (a move resumed
    after the scene runs on without its ornaments), nothing new starts; a talk or the map only
    holds the look (lights dark). Check it frame by frame (§8.4).
23. **Hit-frame lights** (§4.8, D-1): flashes and pulses on the frame's own time; the flash's part
    above the hold × dayK(0.25); standing warm lights × dayK(0.4), cool × dayK(0.55); ≤ 6 at night;
    no pulse on a foe in hit-stop; nothing below 2 u.
24. **The fire band** (§10.2, rule 3): no ally emissive layer (max channel ≥ 0.9) on screen at G/R
    0.6–0.82 with B/R < 0.5 for more than 0.15 s, no orange ember, ground cracks dark within
    0.45 s. Count fire-band pixels (R ≥ 230, G/R 0.6–0.82, B/R < 0.5) at **golden hour**, where the
    warm sun, the exposure and the grade push golds into it — and next to the foes' fire (a burning
    house, Vorthrax's telegraphs, a magma pool).
25. **Against the core's hit flash**: measure white with the foes' hit flash on and off, and your
    lights on and off, on the same frame; attribute the white to your layers within that frame,
    not between runs (the foes' flash alone moved up to 3.6 points between runs). The core's flash
    is the main white at a hit frame (§9.2): do not tune your look against it, keep your share small.

## 6. The ice example: copy the shape, not the numbers

The worked example is [`IceSpellFx.js`](../../src/game/party/IceSpellFx.js); its tables (`ICE_TINT`,
`GLOW`, `LIGHT`, `DAY`, `TOMB`, `STORM`) hold every number below. The palette and the day / night
factors belong to `IceSpellFx`: another effect takes the method, then tunes its own — as the other
three heroes did (§10, with their own tables and the hit-frame light rule the ice look predates).

### 6.1 Light the scene

A spell light makes the effect part of the diorama: foes, grass and walls catch the cold. What held:

| Light | Colour (linear) | Numbers |
| --- | --- | --- |
| Tomb charge | [0.15, 0.4, 1.8] | 5 × (0.3 + 0.7 · smooth(t / delay)), distance 4.5, 0.6 u above the leading crack tip |
| Tomb flash | same | 12 lit at once at the hit (no rise), decaying with τ 0.1 s of the frame's own time (through the hit-stop) into the hold, distance 10.5, 3 u over the centre; since 2026-10-22 the part above the hold × dayK(0.25) and the whole ≤ 6 (§4.8) |
| Tomb hold | same | 2.5, its falloff easing from decay 1 (flash) to 2 (hold): a glow from the ice, no wash |
| Tomb shatter | same | a blink of 12 × e^(−t / 0.1); released 0.5 s after the end |
| Blizzard storm | [0.16, 0.4, 1.6] | 7 × smooth(t / 0.35) × (1 − smooth((t − duration) / 0.5)) × flicker (no decay), distance 11, 3 u up, circling 0.9 u at 2.4 rad/s |
| Lance impact | [0.25, 0.6, 1.8] | 6 × (1 − t / 0.16)², distance 3.5, 0.6 u up; `minor`: a free light only (a spell may take it over) |

All × the day factor (§6.10). Use decay 1 high up (≈ 3 u) rather than decay 2 near the ground
(§7.2). One field light per caster: a new spell takes over the old one's light.

### 6.2 Real 3D forms

When the magic is a solid thing (ice, stone, crystal), make it geometry: one instanced mesh, one
shared geometry (variety from seeded corners, not from side counts — one geometry is one call),
lit by the scene, casting and receiving sun shadows, in the DOF at its own depth. Make it pixel art
by snapping every term to 16 texels / u, quantising the light into bands with a knee, and
hue-shifting a short shade ramp (§4.5). Keep the light bands hard: dithering them made every facet
noisy.

Motion for an eruption ([`IceCrystals.js`](../../src/engine/fx/IceCrystals.js), `riseAt`):

| Beat | Value |
| --- | --- |
| Rise | 0 → 1.15 (cubic ease-out), peak at 0.55 of 0.13 s, smoothstep settle to 1 |
| Squash and stretch | width × mix(0.5, 1, smoothstep(0, 0.85, rise)) × 1/√max(rise, 1): thin while shooting up and while overshooting |
| Side shards | follow late (from rise 0.2) |
| Glint | a 2-texel band, off the crystal at 0 and 1 (a second sweep does not pop): 0.38 s, from the hit + 0.08 + 0.3 × sweep order, again 0.42 s later |
| Glow | (1 + 0.35 e^(−age / 0.1) + 0.2 × hit flare (τ 0.15) + 0.5 × crack) × day; keep it near 1 in the hold — above ≈ 2 crystals wash out |
| Crack | 0 → 1 over the last 0.32 s (lines from ≈ 0.05, full at 0.8–0.9) |

### 6.3 Staging: anticipation → impact → hold → release

The Glacial Tomb (kit: radius 3.5, hit at delay 0.5 s, hold 0.9 s, freeze 2.5 s) as a timing
sheet. **The hit stays at the gameplay delay; the visuals are scheduled before it**, so balance
does not move.

| Beat | When | What |
| --- | --- | --- |
| Anticipation | 0 → delay − 0.22 s | cracks race over the ground from the staff projected to the ground to the ring (`GroundFrost` cracks, from the frame the patch is `ready`); a star and the charge light ride the tips; the glyph's soft glow disc fills to alpha 0.55; frost spread 0 → 0.12; a 1.6 u mist bank at the centre (life 0.9 s: still ≈ 0.62 dither alpha at the hit) |
| Eruption | from 0.25 s before the hit | 24 crystals: 9 outer at r × 0.78–0.86, each with a small one beside it (+0.03 s), sweeping 0.11 s from her side to the far side; 5 inner at r × 0.38–0.46 from 0.14 s before (over 0.05 s); the centre spike (2.2 × size) timed so **its overshoot peak is the hit** |
| Impact | the hit | the move's own hit-stop and shake hold the overshoot; the light flash 12; a shockwave ring (grow 0.3 s, soft 0.3); bursts of shards, chunks, glints; the glow disc spent within 0.16 s (its flare whitened the frozen foe) |
| Hold | 0.9 s | glints slide down every spike twice in sweep order; frost spreads to 1 within ≈ 0.5 s; frozen foes wear shells (§6.9); light 2.5 |
| Release | the last 0.32 s, then the end | spikes crack, then burst into shards (1 / 2 / 4 per small / normal / tall spike; ≈ 40): gravity 16 u/s², one bounce (vy × −0.3, horizontal × 0.45) with a puff, friction, dissolving in dither steps over the last 0.3 s of a 0.9–1.3 s life; a 2.4 u mist bank; the light blinks; the frost recedes over 1.1 s (`TOMB.recede`) |

The frost envelope of a storm: spread 0.1 → 1 over its 4 s with an ease, then a fade over
`STORM.recede` = 1.0 s.

### 6.4 Seat it on the ground

- A contact skirt at the foot of anything standing (cut-out rubble and a dithered shadow); sink
  the foot no more than the skirt's lift (0.02 against 0.05) or the contact shadow hides.
- Real sun shadows from 3D forms; ground decals receive them.
- A spreading cut-out decal (`GroundFrost`) that a spell light tints.
- Grass hides ground-level effects: frozen tufts stand among it, a star and a light ride the
  crack tips, and standing forms are taller (§7.3).

### 6.5 Layered depth (the Blizzard)

Layers the depth of field treats differently make a storm read as a volume. Blizzard (radius 4,
4 s):

| Layer | What | Numbers |
| --- | --- | --- |
| Far | fine streaks high over the field | `partySnowStreak` × 10 per 0.1 s beat, y + 4.6 |
| Mid | the snowfall | `partySnowfall` × 9 per beat at 2.8 u |
| Centre | flakes circling the centre (FX quads, so they can halo) | up to 18, scale 0.55–0.8, halo 1, life 1.1–1.6 s |
| Near | discs between the camera and the field: the DOF turns them into bokeh | up to 4, scale 0.24–0.40, `flakeNear` (dim), 45–62 % of the way from beside the field toward the camera |
| Ground | hail landing in puffs; low, wide mist banks (billboards) at the rim; frost building | hail every 0.11 s; mist soft 0.85, 1.7–2.5 u, life 1.5 s |
| Swirl | two soft vortices | y + 2.0 (alpha 0.75, soft 0.6), y + 1.1 (alpha 0.8, soft 0.5) |
| World | the dim circling light; the gust | §6.1; gust 1.2 (0.5 on fire levels) |

Near flakes must be discs: snowflake shapes blurred into blown-out crosses. The DOF runs before
bloom; under a fight it eases to focus range 8.5, tilt-shift 0.30, tilt width 0.40 (`CombatLook`).

### 6.6 Edge-hugging glow and hue shifts

The atlas pen paints grey, so a quad has one tint. Where the hue must shift inside one effect, draw
**two quads**: a **body** (shaded faces, deep blue-violet, under the halo gate: no glow) and a
**lit layer** over it (lit facets, upper-left edges, tips, glints: cyan above the gate, `halo` 1).
The lit layer sits 0.012 u above a flat body (`LIT_DY`) or 0.03 u toward the camera for an upright
one (`LIT_BACK`): both are depth-writing cut-outs, the offset avoids z-fighting. The halo then hugs
the lit edges and the body does not glow.

The ice palette (linear HDR × the atlas grey); nothing is pure white:

| Quad | Tint | Halo |
| --- | --- | --- |
| lance / lanceLit | (0.34, 0.36, 0.88) / (0.62, 1.4, 1.85) | – / 1 |
| shard / shardLit | (0.26, 0.3, 0.78) / (0.3, 0.62, 0.95) | – / 1 |
| shell / shellLit | (0.3, 0.34, 0.8) / (0.38, 0.74, 1.02) (glint × up to 1.55) | – / 1 |
| burst, flake, star, starFlash | (0.55, 1.2, 1.8), (0.6, 1.25, 1.75), (0.45, 0.85, 1.7), (0.5, 0.95, 1.8) | 1 |
| glyph, ring, swirl, mist, flakeNear | (0.26, 0.54, 0.9), (0.42, 0.74, 1.15), (0.6, 0.78, 1.0), (0.5, 0.6, 0.85), (0.22, 0.5, 0.85) | – |

Rules from the tuning: lower red and green to keep a colour icy (a max of 1.35–1.5 glows softly
with facets readable; 1.85+ goes white once several overlap; 2.4 + halo read as white streaks);
keep big ground frames (glyphs, rings, swirls) at max ≤ 0.9 or `halo` 0 (§7.1).

The halo by hour, from the code: at full night every tint is × 0.4 (§6.10), so the brightest
(1.85) reaches 0.74 and the blue hour 0.83 — both under the 0.9 gate: no halo after dark. By day
the shard lit layer gets ≈ 1 % and the shell lit layer ≈ 5 % between glints; a shell glint (×
1.55) lifts it to ≈ 0.85 at its peak, every ≈ 0.9 s. No night screenshot has confirmed it.

### 6.7 Dither softness

`soft` (§4.2) for mist, glow discs, vortex edges and ring rims; `a` < 1 for fades; dither caps for
ground effects (`GLYPH_A` 0.5, `RING_A` 0.6) so foes show through. Mist banks are low, wide
billboards (a 40 × 16 frame, ≈ 0.35 u off the ground): tall billboard mist put a screen-door
pattern over characters.

### 6.8 The caster's glow

The caster's own glow texels tell where the spell comes from. Her staff crystal on master:

| Step | Value |
| --- | --- |
| Colour | `GLOW_RGB` (0.55, 0.85, 1.0) — the ramp's own hue, so the palest tone does not go white first |
| Charge | a = peak × smooth(t / release) × (1 + 0.08 sin(2π · 9 t)); peaks lance 1.1, Blizzard 1.4, Tomb 1.5 |
| Release | a flash of 1.8 / 2.2 / 2.4, then decay τ 0.12 s; 0 when down; never above ≈ 2.5 |
| Write | only when `a` changes by ≥ 0.01 (as `Enemy._writeGlow`) |
| Star | `partySunburst` frame 0 at the crystal while charging (scale 0.3 + 0.25 k, halo 1, 0.25 u toward the camera so the sprite does not bury it); a flash (frame 1, scale 0.55, 0.16 s) and 4 glints at the release |
| Where | per sheet cell, the centroid of its alpha-204 texels → an offset { right, up } from the feet (read once per sheet; fallback right 0.3, up 1.7) |

The scale of `a` (**prototype**: the 64 × 64 Lyra as Cinderwatch's player, 43–52 glow texels per
frame, colour as above, camera distance 28): 0.25–0.3 invisible by day, a soft lit crystal at
night; 1.0 subtle; 1.2 clear up close; 2.0–2.2 a bright flare; 3.5 a white blob whose bloom
swallows the staff. Measured in the campaign: ≈ 1.28 while charging, 1.82 at the release, fading to
0.34.

### 6.9 Status overlays that keep the target readable

A frozen foe wears an **ice shell**: two cut-out billboards (`partyIceShell` body + `…Lit`, 30 × 38,
two variants) over the sprite, scaled to its body height + 0.2, pushed toward the camera
(radius × 0.6 + 0.12), the body's faces open diagonal streaks (≈ 70 % open) and its upper half
mostly open so head and shoulders read through; a glint every ≈ 0.9 s on its own phase. While a
shell is on, `Enemy.iceShell` changes the foe's frozen tint to `SHELL_HL` / `SHELL_FLASH` (a
different highlight colour, alpha 0.5, flash 0.16; §4.3) so its own colours show through the gaps.
It shatters into 6 shards and a puff when the freeze ends or the foe dies. The boss gets no shell
(its freeze is a chill at half tint).

### 6.10 Day and night factors

One tint does not suit noon and night. The ice look scales in **opposite directions**:

| Factor | Formula | Values |
| --- | --- | --- |
| FX quads (additive-looking HDR quads) | × (1 − `NIGHT_DIM` · uNight) | `NIGHT_DIM` 0.6: × 0.4 at full night (the exposure rises) |
| Lights, ground glow, crystal glow | × dayK(min) = min + (1 − min) · uNight | `DAY` light 0.55, frost glow 0.5, crystal 0.75 by day (sun + bloom), 1 at night |
| Crystal self-glow (shader) | × mix(1, 0.7, uNight) | 0.7 at night |

Golden hour has uNight 0, so it gets the day factors.

### 6.11 Visual-only, deterministic, on the right clock

- The effect has its own seeded RNG (`RNG(hashString('ice:' + id) ^ combat seedValue)`, reseeded in
  `clear`), never `sys.rng`; the crystals and the frost are seeded; a flicker uses `hash2`.
- Readability tweaks may read positions (foes' places), never draw from an RNG.
- Per-sub-step logic (`step`) runs on the combat clock; writing quads (`visuals`, `write`) once a
  frame; the stage's `update` after the members and before `quads.update`.
- Shake and hit-stop belong to the move: a companion's AI reads `projectNdc` from the shaken
  camera, so changing the shake can shift gameplay.
- Proofs: `party.vq.fight.json` digest `c690fe24` and the Cinderwatch bot's `978c16d7` unchanged.

### 6.12 Package the effect

Copy the ice look's shape for any heavy effect package:

1. A module of its own, imported (`import()`) by `CombatSystem.load` only where the effect can play
   (a predicate over the level, the story and the party records: `classMayFight(cls, …)` in
   [`mayFight.js`](../../src/game/party/mayFight.js); the swordmaster's when the player's kit is
   his). The heroes' four are made in `load` before the player's kit and the members:
   `sys.ice`, `sys.holy`, `sys.earth`, `sys.sword`, and `sys.looks` (the ones made).
2. A stage object on the combat owning the meshes, made once; directors per caster
   (`stage.director(member)`, `MemberCombat` calls the director's hooks at the moves' moments).
   Every stage is a `LookStage` ([`combat/types.d.ts`](../../src/game/combat/types.d.ts)).
3. `warmup(far)` draws one of everything (one crystal, one frost patch, one halo-weighted quad;
   the other heroes' a steel and a gold sword, one stone spike, the dome) before the scene
   compile; `endWarmup` frees them.
4. `update(dt, active, frameDt, ambient)`: on `ambient` (a story run holding the player on a
   set-piece level) settle the look out (§10.6); otherwise, while the combat does not run (a talk,
   the map; not photo mode), hush — lights dark, gust eased out, the rest held. `frameDt` runs
   through a hit-stop (`dt` does not): the lights' flashes age on it (§4.8).
5. `dropLights()` on an encounter's reset (a death, a rest); `dispose` (a travel included) frees
   every mesh, gives every VFX light back and resets the gust.
6. Register it: atlas frames in `FX_MODULES` ([`FxSprites.js`](../../src/engine/pixel/FxSprites.js)),
   particle presets in `COMBAT_PRESET_MODULES` ([`presets/combat.js`](../../src/engine/fx/presets/combat.js)).
   `COMBAT_PURE` is a regular expression: `pixel/fx/*` and `pixel/monsters/*` match its pattern; a
   new `fx/<Name>.js` or `fx/presets/<name>.js` must be added to it by name.
7. Mind the game chunk: ≈ 11 kB left (371.31 of 382.31 kB with the VFX lights' import — the budget was raised by 10 kB on 2026-10-21; `VfxLights.js` itself is a 1.6 kB chunk of its own). The heroes' pass left it at 371.31 kB (its packages are lazy chunks: §8.3). Check after every new import in a lazy package: `SwordmasterFx.js` importing `rules.js` split it out of the combat chunk and changed the game chunk, so its timings reach it at run time (`pc.moves`; §7.6).
8. Move the visuals behind hooks first. To give a class a look of its own, move its existing visual
   lines out of the shared code (`MemberCombat`, `PlayerCombat`) into the package verbatim — same
   quads, bursts and order — and prove the game identical (digests, programs, the atlas) before
   anyone rewrites them; gameplay lines (hits, tags, RNG, heals, wards, shake, sounds) stay where
   they were, and the package only reads state (§10.1).

## 7. Pitfalls found the hard way

### 7.1 Glow and colour

| Pitfall | Measured | Fix |
| --- | --- | --- |
| **A halo on every bright effect** (**prototype**: strength 0.7 on all combat effects) | hit sparks read as white blobs; +1 program on every combat level | the halo is opt-in per quad (`halo` default 0) |
| **Halo on big dim frames** | on 80–128 px frames the taps land 15–33 texels apart (a ghosted band). The swirls (max 1.0) weighed ≈ 0.03 for ≈ 2 % glow; the eruption ring (1.15 × `RING_A` 0.6) ≈ 0.11 — each rasterised at 1.9 × with 12 taps | only lit layers, flakes, bursts and stars ask; big ground frames max ≤ 0.9 or `halo` 0 |
| **First-pass HDR tints trend white** | the first ice kit read "near-white at their cores" at golden hour | darken; lower red and green; judge from crops |
| **Bloom judged by luminance** | `lanceLit` luminance 1.27, max channel 1.85 | judge by the max channel (§4.1) |
| **A painted glow marker nobody lights** | before the pass only enemies called `setGlow`; Lyra's crystal and the cleric's sun drew as plain pixels | check the code for the `setGlow` call before relying on a glow |
| **Glow texels outside the engine** | an image viewer would show the alpha-204 crystal 80 % opaque, so the sheet export flattened it to 255; in the game the alpha test draws it solid | expect it; do not "fix" the 204 in the sheet |
| **`uFlash` on long tints** (COMBAT-03) | sprites at linear 0.05–0.3 turn into flat pale silhouettes; every boss hit was a white bloom | `setHighlight` for anything longer than 2–4 frames |
| **Big white FX frames** | the contract's §11.5 colours bloomed arcs and stars into a glare that hid the target; the level-up pillar (2.4, 2.0, 0.9) was a white column | lowered ≈ 40 %; the pillar gold (1.05, 0.82, 0.32), behind the player |
| **Frost tint on the boss** | Vorthrax became a "pale blue ghost" | boss frost tint at half strength |
| **Frost colour** | a pale albedo washed white in the golden-hour sun; saturated blue read as water in shade | desaturated blue-violet → pale cyan with a cold self-light |
| **Hex light colours** | '#7cc4ff' / '#74bcff' turned mint-white on green grass | linear arrays ([0.15, 0.4, 1.8]); cache a parsed colour, never parse per frame |
| **Lens streaks in fights** (cinematic look) | 4–6 streaks per frame across the HUD, telegraphs and the boss | × 0.35 while engaged (`streaksEngaged`: 2.2 → 0.77) |
| **A design's golds are the foes' fire** (the heroes' pass) | Seraphine's first palette through ACES: body (1.0, 0.38, 0.05) → (234, 184, 87), glyph (232, 181, 85), the engine's fire (1.0, 0.3, 0.08) → (236, 171, 99) — within ≈ 15 levels per channel; captured at Sunhallow, her pillar read as the burning house behind it. Aldric's first `fangLit` (1.5, 0.42, 0.12) → (247, 193, 128): apricot, not crimson | compute ACES of every tint before building (the critics did); champagne gold — second channel ≈ 0.7–0.78 × the lead, third 0.14–0.2 × (on screen G/R 0.91–0.93, B/R 0.63–0.70) —; crimson with the second channel ≤ 0.2 × the lead |
| **Two heroes' blues collide** | the first steel design's gale body (0.26, 0.36, 0.78) → (161, 177, 216) on screen: Lyra's lance body (177, 178, 221); its lit layer in her pale-cyan family | split the blues by saturation and value (§10.2 rule 1); Aldric's steel nudged greyer still: Tempest blades on screen (102, 108, 131), 227° / sat 0.22 → (120, 124, 133), 220° / 0.10 |
| **A "dark" gold body in the fire band at golden hour** | Skyfall's engraved sigil (0.42, 0.22, 0.04) reached R ≈ 200 under the golden hour's exposure and grade; with the lit runes then (1.3, 0.66, 0.12): fire-band pixels at the Wyrmspine's slam (f28, zoom 15) 28.96 % against master's 15.57 (floor 14.7); Skyfall's quads G/R 0.74, B/R 0.41, 39.4 % in the band | pale-gold lit tints (`runeLit` (1.3, 0.95, 0.45): B/R ≥ 0.55 on screen); the gold lit layers and Skyfall's light × goldK under a low sun (0.73 at 17.3), the dark bodies × goldK²: f28 18.66 %, the quads B/R 0.51, 22.1 % in the band (§9.2) |
| **A green on noon sand reads yellow** | Sanctuary's life green (0.32, 0.85, 0.1) measured G/R 0.85–0.89 at noon (hue 45–49°): ACES lends the red channel about a third of the green, the noon grade warms it, and additive glows build on the sand's own red | red near 0: the deep green (0.06, 0.62, 0.1) for Sanctuary's ring, glyph, pulses and the ward rings — G/R 1.15–1.22 at noon zoomed, 1.11–1.21 at the play camera |
| **Gold and magma share one hue** | a hot crack (1.4, 0.45, 0.1) → (244, 196, 121) and Vorthrax's magma cracks (1.3, 0.5, 0.09) → (241, 200, 118); a night capture showed the slam's crack and a magma pool in one amber | separate them by time, not hue: a crack flashes gold and is dark within ≈ 0.45 s (heat e^(−t / 0.12)); no embers, no glowing seams on standing rock |
| **Facets under a high sun read as one tone** | every facet of an upright 3D blade faces a noon sun alike: the sword read as one flat tone | facet tones from a fixed upper-left key in view space, scaled by the scene's light (§4.11) |
| **Matte 3D stone in shade** | without a bounce the spikes' shaded faces were black wedges at golden hour; a fixed warm bounce paled the far spikes to the sunlit ground's value (pale beige at 17.3) | a warm ground bounce × the sun's height (§4.12) |
| **A brief glint dimmed like magic** | Brannoc's gold clang at the magic quads' night factor (0.6) turned a dull brown ring after dark | a glint of ≤ 0.14 s dims less: × (1 − 0.35 uNight) |

### 7.2 White blowout: the stack, noon and night

The ice pass's white shares below were measured by the reviewers under a pixel rule they did not
record: use them for direction, not to compare with new measurements (§8.3 defines the rule). The
rows marked *the heroes' pass* and below use §8.3's rule, each in its own probe's box: compare
within a row, not across rows.

| Pitfall | Measured | Fix |
| --- | --- | --- |
| **Each layer fine, the sum blown out** (**prototype**, Cinderwatch, golden hour, hold 4.5, no day factors) | builders proposed a flash of 30–35 with a hold of 4–6; flashes of 18 and 30 both whited out the ring. White in the Tomb crop at the hit frame: ≈ 15 % at the builders' numbers | flash 12, τ 0.1; lower crystal birth / hit glow (1 + 0.8 + 0.4 → 1 + 0.35 + 0.2): ≈ 4 % at the hit, ≈ 2.5 % in the hold |
| **Crystal flares bloom into a wash** | 1 + 0.8 · birth + 0.4 · hit + 0.6 · crack | the flares lowered: 1 + 0.35 + 0.2 + 0.5 (lowering the rim gain was proposed instead and not taken) |
| **Low, sharp spell lights** | decay 2 about 1 u up whited out grass and goblins (tried up to 120–200) | decay 1 at ≈ 3 u up |
| **The hold light's grey wash** (golden hour) | hold 4.5, decay 1, distance 10.5: at 18 u the ring's mean [175, 176, 178] against [152, 152, 153] without; 14 % of the brightest tenth clipped at ≥ 240 against 2 % | hold 2.5, falloff easing from decay 1 to 2 |
| **Noon, two spells overlapping** (Sunhallow, cinematic look; her AI does it at most of the 7 packs) | white ≥ 235 / ≥ 215 in the fight region: shatter 3.6 % / 21.9 % (master 0.2 / 3.4), Blizzard 2.9 / 21.1 (0.1 / 3.0). Same-frame layer test: all on 4.4 / 22.8; lights off 0.5 / 11.2; frost off 0.8 / 8.9; halo off 4.3 / 22.5; quads off 9.0 / 29.3 — the lights and the frost, not the halo or the quads | `DAY` factors (§6.10): shatter 0.3 %, Blizzard 0.4 %, hold 1.1 % (master 0.1 %); the layer-test frame 4.4 → 0.3 % |
| **Night exposure** | shards, shells and the ring became white blobs | `NIGHT_DIM` 0.6; crystal self-glow 0.7 |
| **Effects tuned at one hour only** | the crystals' sandbox tested noon, but the kit was tuned at golden hour and night on Cinderwatch, and neither the tuning nor the integration met noon on Sunhallow | test noon, golden hour and night, on the brightest level, with effects stacked (§8) |
| **Low warm lights whiten pale sand** (the heroes' pass) | Seraphine's first design hopped a light from pillar to pillar at 1.2 u: 10 × 0.55 (distance 5, decay 1) on Sunhallow's noon paving took white ≥ 235 from 0.03 to 13.19 % and pale235 from 2.2 to 41.9 %; at 2.2 u with 6 × 0.55, 0.18 % white but still +18 points pale | one light high over the centre; warm × dayK(0.4); nothing below 2 u (§4.8) |
| **Big emissive 3D objects** | Skyfall's 3D sword (8 u then) with its glow flared to 2.2 at the slam whited the noon slam frame (4.7 %) | a low base (0.75) and small flares (+0.6), × dayK(0.8): every emissive term of a big object blooms |
| **Removing a veil exposes the core's white** | Brannoc's slam without master's `CombatFx` dust veil: golden hour white ≥ 235 0.95 → 1.14 % (his light +0.06; the rest the hit-flashed foes the veil had hidden; game camera 0.59 → 0.80). Master's Tempest chest ring had hidden the core's impact stars the same way | expected, and better to read: judge with the foes' hit flash off too; that white is the core's (§9.2) |
| **Four payoffs stacked** | before the hit-frame rule, the review's four stacked payoffs at Sunhallow noon (zoom 15, the pack's box): white ≥ 235 6.08 % against master's 2.84; with every VFX light off 2.51 against 2.27; at night 11.08 against 2.79 — each light within its own rule, the sum blown out | the hit-frame rule (§4.8); the stacked probe measures it since (§10.7) |

Target from the review: white ≥ 235 under ≈ 1 % of the fight area. What remains hot in the Tomb's
hold comes from the crystals, the sparkle and overlapping snow particles.

### 7.3 Readability

| Pitfall | Measured | Fix |
| --- | --- | --- |
| **The effect hides the foes** | crystals hid frozen goblins; in the campaign a pack of 7 kobolds read as "seven health bars and no recognisable foe" at the 30 u camera during the hold | the camera's side of the ring lower (`nearLow` 0.45 → 0.62), the inner ring × 0.72, a crystal within 2.6 u in front of a foe and 0.75 u beside it on screen × 0.5, the centre spike 0.8 u beyond the centre; after it foes "read as ice blocks under their health bars" — still open |
| **Mist veils at the key frame** | three mist banks at the eruption veiled crystals and foes in a pale haze | those three removed; the banks left are the Tomb's opening one (1.6 u, faded to ≈ 0.62 at the hit), the shatter's, each lance impact's (1.1 u) and the storm's rim |
| **Ground effects at full strength** | the companions' glyphs, spikes and Sanctuary circles buried small foes | dither caps (`GLYPH_A` 0.5, `RING_A` 0.6; the old billboard spikes' `SPIKE_A` 0.85), ground colours under the bloom threshold, fewer and softer particles |
| **Tall grass hides ground decals** | on Cinderwatch most of a decal and almost all racing cracks stay hidden; drawing over the grass looks like a sticker | frozen tufts; a star and a light on `crackTips`; crystals 1.3 × taller (the grass hides the lower third) |
| **A dense tuft field** | became a white "crystal carpet" / "picket fence" on grass-free ground | 24 % of a 0.34 u grid on the inner 75 %, darker teal bodies, a camera-tilted normal so only tips glint |
| **Near bokeh** | 6 discs at 0.32–0.52 crowded the frame | 4 at 0.24–0.40, dimmer; discs, not flakes |
| **Frozen foes behind DOF** | still hard to read at range; brighter shell tints made white blobs | the lighter frozen tint under a shell; shells open in their upper half |
| **Thin dithered dark decals** (the heroes' pass) | Brannoc's dark crack at a dither cap of 0.75 broke into stitches | draw a thin dark decal solid (alpha 1) and let its life fade it |
| **Big foes swallow a spike ring** | at the gameplay radii most of Earthshatter's ring stood inside Sunhallow's ashhounds (the clearance stubbed or removed those spikes): the eruption did not read | a spike whose foot is inside a clearance moves along its own radial line, 0.15 u steps, up to 10 each way, inside the ring hit's band (1.2–3.6 u); with live kobolds the clearance held ≥ 0.38 u, and no spike stood in Vorthrax's footprint |
| **A readability ghost that counts the struck foe** | Skyfall's sword stood 0.75 u past the landing point and turned to a ghost for any foe past its plane — the struck one included — and anywhere within 6 u of the boss: a dithered gold streak on every cast, never a sword | (D-6) a ghost only for a foe the camera sees behind the blade's upper part (from 1.5 u up), ≥ 1 u past it and not within its radius + 1 u of the landing point; over the boss 0.25, only while the blade overlaps it; the sword 6.4 u, sunk 0.8, so guard and hilt stay in the game camera's frame |
| **Specks do not read by day** | Sanctuary's dithered ground specks read at noon as scattered olive dots with no ring | one continuous ring on the circle's edge (alpha 1) over a faint glyph (0.22), 5 motes |
| **A lattice dithered on its near half** | the ward dome's camera-side lines broke into dashes ("blue confetti") under a 0.6 dither cap | leave whole cells out by a hash per cell (§4.13) |

### 7.4 Lights

| Pitfall | Measured | Fix |
| --- | --- | --- |
| **Lending a lamp in view** *(the lesson behind the separate lights)* | the first `lend` (spells borrowed from the level's `LightPool`, 2026-10-19) took the lamp farthest from the focus, ignoring the frustum. In the lair (26 lamps, 12 lights, no spare): 27 sudden on-screen lamp cuts in 30 s (0 on master before), every 63 frames; a lamp dark a median of 20 frames, at most 145; 36 of 39 loans on-screen. At Sunhallow every loan took the market fire's light (≈ 11), its flame burning on while its light was out. Lending only out of view gave 0 cuts but refused every request in the lair — the Tomb had no flash beside Vorthrax | the lending was removed (2026-10-21): spells take the game's own combat VFX lights (§4.8), beside the lamps; a lamp never goes dark for an effect, and the lair's spells are lit |
| **Reserving lights inside the pool** | 2 of the pool's 12 reserved would cut Cinderwatch's 12 lamps to 10 and push it into pooled mode (crossfading lamps change the level's look) | never take them from the lamps: the VFX lights are extra point lights (lamps + 4), made with `indexed: false` in their own group, so the lamps keep their seeds and slots |
| **Lights only where an effect may play** | the first separate lights (2, 2026-10-19) existed only where an ice mage could fight; a campaign had to fetch every level file at its start to decide once for all its levels (the count may not change at a travel) | a fixed 4 on every page and level, made by `Game.init` before the first level: no scan, levels load lazily; the price is 4 more (parked) lights in every lit program |
| **A transient pooled descriptor** | its 0.35 s crossfade would delay a 0.3 s flash | a VFX light's `set` (lit at once) |
| **Two lights, shared** | the prototype's Tomb and Blizzard took both lights and refused the lance sparks | one field light per caster (a new spell takes the old one's light over); sparks ask `minor` (a free light only, and a spell may take it over). With 4 lights two casters are both lit; another effect still competes for the same 4 |
| **A warm light over core-flashed foes** (D-1, the heroes' pass) | at a hit frame the foes struck are in the core's white hit flash, held by the hit-stop; a light on them only blooms that flash wider (lens streaks too). Seraphine's Judgement payoff (12 × 0.4, held through the hit-stop) at noon: 4.9 % white ≥ 235 against master's 2.4 (her own share with the foes' flash off: +0.26); Aldric's Dragonfang at noon, max / summed white over the cast: 3.57 / 7.6 with his lights, 2.51 / 5.1 with them blocked, master 2.48 / 2.8; Brannoc's slam at 12: +0.52 points at night (a warm light is ≈ 2.2 × as bright to the eye as the ice's blue at one intensity: luminance 0.99 against 0.45) | the hit-frame rule (§4.8): flashes on the frame's time, the flash part × dayK(0.25), ≤ 6 at night, no pulse on a foe in hit-stop, Brannoc's slam 6. After: Seraphine's payoff 2.39 → 0.70–1.23 % (noon, 1280 × 720, zoomed); Aldric's Fang 2.6 / 6.0 and 1.71 / 6.5 (master 2.48 / 2.8 and 2.52 / 5.3); Brannoc's slam light's own share at noon 0.01 / 0.12 points (≥ 235 / ≥ 215) |
| **A rank among the lights** | a proposed priority (player 2, companions 1, sparks 0) would cut a companion's light mid-spell: the visible pop the lamp cuts taught to avoid | no rank: one field + one minor per hero; with four heroes a field ask is never refused (§4.8) |

### 7.5 CPU, uploads, allocations

| Pitfall | Measured | Fix |
| --- | --- | --- |
| **CPU texture paint in the cast frame** | sandbox 2.7–5 ms warm (8–11 cold); in the campaign 13–15 ms in the very frame the spell opens: that frame 16.3–16.8 ms against a median of ≈ 1.5 ms — **the sandbox understated it ≈ 3 ×** | six slices, one per frame (identical output, seeded); the effect starts its cracks when the patch is `ready`; cast frame 8.8 ms (Tomb), 6.0 ms (Blizzard), slices ≈ 1–4 ms |
| **Partial texture uploads** | three r186 splits `updateRanges` into one call per row (256 per patch) | upload the whole RGBA8 texture (< 1 ms) |
| **Per-frame allocations** | up to 64 shards each allocated an array per sub-step (`for (const r of [s.body, s.lit])`); Map destructuring per shell per frame | write through a helper; iterate without pairs |
| **A pool too small** | the swordmaster's `HeroFx` pool (32) could not hold a Tomb (18 quads alone) | size pools from a measured peak (the ice look: 177 of 512 quads, 60 of 64 shards, 24 of 48 crystals; `HeroFx` now 96 for a peak of 17) |
| **A one-off spike** | ≈ 23 ms after a level's first Blizzard (29 ms in the port); the report gives two different frames for it | not traced (open) |
| **Timing a manual step without a GPU sync** (the heroes' pass) | 100–310 ms "cast frames" on both trees at the same frame indices; steady steps of 4.5–6 ms (the GPU's frame, not the CPU's); a spike that flipped between trees from run to run (Fang f25: 169 ms on one, 9.3 on the other, then the reverse) | sync first (a 1-pixel `gl.readPixels`), time the update phase apart, take the minimum of ≥ 5 later casts (§8.3). Synced, no frame of the four heroes passed 16 ms but the existing frost paint (Blizzard f19, ≈ 11 ms on both trees) |
| **A frame-paced GPU reading** | one redraw per animation frame lets the GPU clock drop: the same frozen frame read 2.70–3.42 ms; one move's delta over idle −1.03 … +0.17 ms between runs | keep the GPU busy (§8.3): the same frame 2.39–2.43 ms |
| **Per-frame allocations (again)** | `for (const r of [D.crest, D.crestLit])` on every frame of a Fang wave; Map destructuring of the cleric's highlights every frame | two explicit calls; `forEach` with a callback made once |

### 7.6 Global side effects and lifecycle

| Pitfall | Measured | Fix |
| --- | --- | --- |
| **The gust is global** | at Sunhallow (21 fire objects; the Wyrmspine 25) a 4 u storm anywhere leaned every fire and smoke column — up to 2.56 × wind and ±0.26 rad by the formula (computed, not measured) | cap 0.5 where `World.flames` exists |
| **The gust held through scenes** | a story scene stopped the combat but the stage kept writing gust 1.06 for the whole scene (180 frames in); the spell's light stayed lit; flakes and bokeh hung frozen | `update(dt, active)` hushes: gust eased out, lights dark |
| **Changing the wind vector's length** | the foliage wave phase is uTime × f(&#124;uWind&#124;): the grass waves jump | change `uWindStrength` and rotate the direction only. Gust 1.5 measured: wind 2.2–2.7 against 1.0, ±13°, grass frame difference 23.7–25.9 against 12.9 calm |
| **A material made after the warm-up** | a second `GroundFrost` compiled a program mid-game (**prototype**, Cinderwatch: 67 → 68) | warm everything at load; assert programs after = at load |
| **No stage, no look** | where `classMayFight('icemage', …)` misses (an ice mage joined by `__game.party.join(id, { cls: 'icemage' })` elsewhere), Blizzard and Tomb draw nothing, the lance only its launch shards and trail; the same for a cleric or a greatshield since their visuals moved into packages (the in-page fixtures `combat_vq.js`, `brutes.js`, `dragon.js`) | every content path must make the stage; `MemberCombat` logs `console.info` (a warning would fail the fixtures' `--strict` runs) |
| **A sound pulls a lazy chunk** | the ice sounds are `VQ_SFX_NAMES` in the ≈ 119 kB Vanquish audio chunk, which loads on a sound's first use; `vq_lazy.json` forbids fetching it on Emberfall, Ferryman's Lantern, Cinderwatch | use the combat sounds (`COMBAT_SFX_NAMES`: `bolt`, `boltHit`, `nova`, `whirl`, `hexBurst`, `windup`, `stun`, `guard`), or load the chunk on purpose and update `vq_lazy.json` |
| **A lazy package importing a combat module** (the heroes' pass) | `SwordmasterFx.js` importing `rules.js` made the bundler split `rules.js` out of the combat chunk into a chunk of its own: a chunk more for every combat level and a different game chunk. (The cleric's and the greatshield's packages import `F` from it without that effect: it depends on the import graph) | hand the values over at run time (`pc.moves`); after any new import in a lazy package, `node tools/check-chunks.mjs` and compare the game chunk |
| **Kept `SpellFx` records recycled** | a record a package kept a reference to ran out its life, went back to the pool and was reused by another effect: the package's later writes and kills hit the wrong quad | a kept record has `life: Infinity` and its owner kills it; a `HeroFx` owner keeps the record's `id` (`alive(rec, id)`) |
| **Quads frozen through a story scene** (D-3) | a kill can start a scene on a set-piece level: the cleric's bolt star and orb stayed ≥ 1.5 s behind the speakers of Vorthrax's death scene, her pillars 3 s into the victory scene, Brannoc's dome lattice round Lyra and Aldric under the dialog (master froze the same way) | every look settles (§10.6); `party.earth.json`'s `scene()` measured the settle done within 15 frames |
| **A move landing after a settle** | Skyfall's slam after a scene's settle still spawned its crack, which only the show's own loop cooled: gold for its whole 1.6 s | a move resumed after a scene lands without its ornaments; the crack cools every frame |
| **A move cut short keeps its look** | Tempest Edge cut by the player's death left its 12 blades and a held light round the corpse until the respawn (the blades were freed only after a release) | a cut short is a release: the blades fly out and dissolve, the light rides them out and is given back (`combat.sword.json` `tempestDeath`) |
| **A member leaves with its marks** | a member that left the party kept the cleric's ward ring and stars at its last spot until the 6 s ward ended (the greatshield's ring the same, by the code) | each mark keeps its owner and ends when the owner leaves (`party.holy.json` `leaveWarded`, `party.earth.json` `memberLeaves`) |
| **Last caller wins** | `enableHalo(strength)` sets the batch's strength: stages passing their own would make the look depend on which loaded last (by the code) | one shared `HALO_STRENGTH` (0.7); `enableHalo()` with no argument |

### 7.7 The atlas

| Pitfall | Measured | Fix |
| --- | --- | --- |
| **Adding or removing frames reshuffles the atlas** | removing 3 frames and adding 10 relaid the 1024² extension: 57 of 102 cells moved, 40 by offsets not a multiple of 4 — every fading quad of those frames (the greatshield's spikes, the cleric's effects, brute breath, dragon fireball, swarm burst …) dissolved differently. Screenshot A/B could not show it (run-to-run noise up to 12 k px over 24 levels); a Node replica of the packer did | `late: true` for the new frames, `RESERVED` for retired ones: 164 of 164 old cells unchanged, 10 new, 0 overlaps. Check the layout (`fxAtlasLayout()`), not screenshots. The next batch needs more (§4.10) |
| **Poking `iMode` directly** | the instance attribute grew to (mode, soft, halo) | use `set`; any direct write must use the new stride |

### 7.8 Process

| Pitfall | What happened | Do instead |
| --- | --- | --- |
| **Prototype-only review** | three majors (lamp cuts, the noon white-out, the paint hitch) showed up only in the campaign, none in the prototype's sandbox and Cinderwatch runs | review in the shipped content, by separate lenses (regression, visuals in the campaign, code); reproduce each finding with the reviewer's own probe, fix, re-measure with it |
| **A preview served from the main checkout** | judging a worktree's effects in a preview browser started from the main checkout showed master's code (`state()` read no halo) | run `npm run check` from inside the worktree |
| **Kill and level-up flashes in the frame** | they overlapped the effect in full-frame shots; foes were out of focus or behind a wall | zoomed crops of a held moment |
| **The worktree's `node_modules` junction** (the heroes' pass) | in a builder's worktree, whose `node_modules` is a junction to the main checkout's, every harness run failed to load the local font copies (403s) | run there with `--fonts=google`; never `rm -rf` the junction (it would empty the main checkout's `node_modules`): unlink it |
| **Probe noise between runs** | the survey's master white numbers did not reproduce: up to 3.6 points between runs at a hit frame (the foes' flash and poses, the staging); the reviewers saw up to ≈ 3 | stabilise the staging (foes idle at home, a 90-frame settle, fixed seeds and clocks, manual stepping: the stacked probe repeats to ± 0.01) and attribute within one frame, by layers (§8.3); repeat paired comparisons 2–3 times |
| **Tuning for a moment the game cannot reach** | most of the review's white findings were at night, but the shipped campaign cannot fight at night: its `controls` turn T off, Sunhallow is fixed at noon and the Wyrmspine and the lair at 17.3 (uNight ≈ 0.02), the night festival has no foes | check reachability first (D-2): night at polish priority, covered by the ≤ 6 cap; noon and golden hour first |
| **Builders measuring their own work** | the builders' CPU and GPU figures came from the unsynced and frame-paced recipes (§7.5); the hit-frame light problem appeared only at the review | separate lenses on merged master (code, engine, style, play, performance), a triage that verifies each finding at file:line, the builders as fixers against the reviewer's probe (§10.1) |

## 8. How to judge and measure

### 8.1 Look at the right conditions

| Condition | Why |
| --- | --- |
| The game camera (distance ≈ 28–30, pitch 34, fov 28) and zoomed cameras (13–18 u; 9 close up), with 2–3 × nearest-neighbour crops | full frames hide the detail; zoom alone hides the readability problem |
| 1280 × 720 and 1920 × 1080 | the art scale and the bloom radius change |
| Noon, golden hour (≈ 16.8) and night (20.5–21.5; `__game.setTime(h)`) | exposure and sun change what is "bright" (§4.1) |
| The brightest level under its shipped look (Sunhallow, cinematic) | noon blowout appeared only there |
| Effects stacked as the AI casts them, in a natural fight | the overlap is the worst case |
| A level with a full lamp pool (the lair: 26 lamps, 12 lights) and a small one | the VFX lights must light the spells beside every lamp, whatever the pool |
| A story scene during an effect (a kill that starts one on a set-piece level), the map and a talk | the settle (§10.6) and the hush |
| A travel with effects up | disposal |
| The foes' own fire beside the effect (a burning house, a magma pool, Vorthrax's telegraphs) at golden hour | the fire band (§10.2) |
| The moments the shipped content can reach | the Vanquish campaign fights only at noon (Sunhallow) and 17.3 (the Wyrmspine, the lair): night is for user levels and `setTime` (D-2) |
| All four heroes casting at once | the stack: four lights lit, the quads' peak, the sum of white (§10.7) |

### 8.2 Hold a moment still

Comparable A/B stills need a frozen moment and a fixed render scale. Lock the scale first (the
dynamic resolution changed the buffer from 1600 × 900 to 1440 × 810 between two moments of one
run): `(() => { const g = window.__game; g.game.resolution.enabled = false; g.engine.renderScale =
1; return 'locked'; })()` (TASK_PLAYBOOKS appendix). Then:

| Owner | Freeze with |
| --- | --- |
| The ice look | [`party_ice.js`](../../sandbox/party_ice.js): `setup`, `stage`, `hold`, `cast(which, frames, foes)` (`which` = `'basic'` \| `'skill'` \| `'skill2'`), `more(frames)`, `run`; its watch wraps `VfxLights.acquire` and counts each ask as a spell's (`field`) or a spark's (`minor`), given or refused — reusable for any effect |
| Ground frost, crystals | `ground_frost.html?at=<s>` / `__gf.at(s)`; `ice_crystals.html?t=<s>` / `__ice.set({ t })` |
| The swordmaster | [`combat_hero.js`](../../sandbox/combat_hero.js) `peak(name)` on the fixture; [`combat_sword.js`](../../sandbox/combat_sword.js) in the campaign: `setup`, `stage`, `cast`, `chain`, `skyfallTo`, `hold`, `finish` |
| The cleric | [`party_holy.js`](../../sandbox/party_holy.js): `setup`, `holdPack` / `holdWave`, `cast`, `more`, `untilFrame`, `untilField`, `untilImpact`, `hour`, `cam` |
| The greatshield | [`party_earth.js`](../../sandbox/party_earth.js): `setup`, `stage`, `cast`, `to`, `more`, `lairStage` |
| The four heroes at once | [`vq_vfx_stack.js`](../../sandbox/vq_vfx_stack.js): `setup`, `stagePack(group)` / `stageWave(n)` / `stageLair()`, `fight({ to })` (held at a volley's payoff), `zoom(15)`, `settle`, `report`, `whiteBrief`, `release`; `calibrate()` when a hero's timing changes (§10.7) |

### 8.3 Measure, do not only look

| Measure | How |
| --- | --- |
| **White clip** | the share of pixels whose **smallest** channel is ≥ 235 (a softer count at ≥ 215; a separate "hot" count where the largest is ≥ 250) in a fixed region, read from the canvas (PNGs include the DOM HUD), render scale locked, at the same moment as a master baseline. Smallest channel because `lanceLit` comes out (219, 235, 240): pale cyan, not white. Target ≈ < 1 % at ≥ 235. Snippet below |
| **Layer-off probes** | the same held frame with one layer hidden at a time, as a grid PNG: finds the layer that blows out. The ice pass: all / no light / no frost / no halo / no quads / no disc. The heroes' pass added: **the VFX lights off**, **the foes' hit flash off** (each flashing foe drawn as it would be without it; a shell or a chill stays), both off, **no look** (the package's quads and meshes hidden — or, as Seraphine's probe did, the old look swapped in on the same page), its own particles hidden. Compare within the page and the frame: between runs the foes' flash alone moved up to 3.6 points |
| **Fire band** | the share of pixels with R ≥ 230, G/R 0.6–0.82 and B/R < 0.5 (the foes' fire on screen) in the fight box, per layer, at golden hour, against master and the level's floor without the effect (the Wyrmspine's ≈ 14.6–15 %) |
| **Hue** | the colour a layer adds (the frame with it minus the frame without it, on screen): G/R, B/R, hue and saturation of the added pixels; next to the foes' fire for a warm hue (Seraphine's pillar beside a burning house: G/R 0.86–0.91, B/R 0.57–0.65 at noon) |
| **GPU time** | `postfx.enableTimings(true)` at the peak (the halo's fill cost needs it), **with the GPU kept busy**: several `engine.redraw()` per macrotask (`setTimeout` 0, not an animation frame), a GPU sync (a 1-pixel `gl.readPixels`), two redraws to poll the last queries, then the minimum per stage. `combat_hero.js` `gpuAt(name)` does that since 2026-10-22 (3 redraws × 20 batches). One redraw per animation frame lets the GPU clock drop between frames: the same frozen frame read 2.70–3.42 ms, busy 2.39–2.43. Compare trees only with the busy reading |
| **Programs** | `renderer.info.programs` after load = after casting everything. The four heroes' looks: 79 at Sunhallow, 75 on the Wyrmspine and in the lair (82 after arriving there by travel: the known stale-program effect), 56 on the party-vq fixture, the `combat.hero` fixture +3 over the traveler kit (its absolute count varies between runs, on master before too: 84–89 → 87–92). The ice look alone had 74 / 70 / 53. Levels without a hero look unchanged: Emberfall 57, Cinderwatch 63 |
| **Lights** | the scene's point lights = the lamps + 4 before, during and after (`state().pointLights`, `state().vfxLights.count`, a scene traversal); every lamp handle still the pool's, drawing one of its descriptors or parked, never a VFX light; no spell's ask refused (`fieldRefused` 0, per hero); at most 1 field + 1 minor held by each hero at once; held 0 and lit 0 once the effect is over, after a settle and after a travel |
| **Frame time** | wrap the CPU function (e.g. `frost._paint`) and time each `engine.step(1 / 60)` in manual stepping, **after a GPU sync** (a 1-pixel `gl.readPixels` before each timed step; unsynced, the step measures GPU back-pressure: 100–310 ms "cast frames" on both trees); report the update phase apart (the step minus the render function); take the minimum over ≥ 5 later casts per frame index and keep the first cast apart; look at the cast frame, not the median |
| **Draw calls** | idle equal to master (Wyrmspine 88 = 88; Sunhallow 154 = 154); the busiest moment inside ≈ 300 (`state().drawCalls`; the four heroes stacked ≤ 179) |
| **Capacity** | peak quads, shards, crystals over many runs (the four heroes stacked: ≈ 185–257 of 512 quads) |
| **Gameplay identity** | the owner's digest: the swordmaster `combat.hero.json` `tests.determinism()`; companions `party.vq.fight.json` (`c690fe24`) and `party.combat.json` (`f63d48d7`, the warden path; stable across page loads since 7c58c98); the Cinderwatch bot `978c16d7` (the traveler kit: it proves nothing about Skyfall) |
| **Shader identity** | render the same mixed quads with the old and the new class into a half-float target: 0 differing values, plus a positive control that differs (one quad at soft 0.5 gave 434) |
| **Atlas** | diff `fxAtlasLayout()` before and after in Node (§4.10) |
| **Disposal** | scene counts after travels back and forth (objects, meshes, geometries, textures, programs, draw calls): repeated round trips leave equal counts. The first load is higher than every return, on master before the heroes too: geometries / textures at Sunhallow 230 / 182 at the first load, 208 / 188 at every return (master before 227 / 181 → 205 / 187); on the Wyrmspine 270 / 170 at the first arrival, 253 / 168 later (267 / 169 → 250 / 167). The heroes' looks add exactly 3 meshes / geometries and 1 texture at every stop (the swords, the spikes, the dome; the rock texture), with no growth |
| **Chunks** | `node tools/check-chunks.mjs` (the ice look: game chunk 370.97 kB; 371.31 with the VFX lights, their module a chunk of its own; the limit 382.31 kB since 2026-10-21; the heroes' pass left it at 371.31). The heroes' packages are lazy chunks — on `b4926bf` `IceSpellFx` 64.52 kB, `SwordmasterFx` 44.83, `EarthSpellFx` 45.28, `HolySpellFx` 31.42, a shared `glowSpots` 0.83 —, none fetched on Cinderwatch or Emberfall, in dev and `--dist` (the `*.none.json` suites, self-contained so they run on `--dist`; in dev the browser's resource-timing buffer holds 250 entries and Cinderwatch already lists ≈ 231–233: `combat.sword.none` and `party.earth.none` fail at ≥ 250 rather than pass blind, `party.holy.none` reports `fetchCheck`; the `--dist` run is the sure one) |

The white-clip snippet (an `eval` step; ran without errors on Emberfall: white235 0 / 0.06 %,
hot250 3.28 / 4.02 % at golden hour / noon), the centre half of the frame:

```js
(() => { const g = window.__game; g.engine.redraw(); const gl = g.engine.renderer.getContext(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; const x0 = w >> 2, y0 = h >> 2, cw = w >> 1, ch = h >> 1; const b = new Uint8Array(cw * ch * 4); gl.readPixels(x0, y0, cw, ch, gl.RGBA, gl.UNSIGNED_BYTE, b); let white = 0, soft = 0, hot = 0; const n = cw * ch; for (let i = 0; i < b.length; i += 4) { const lo = Math.min(b[i], b[i + 1], b[i + 2]); const hi = Math.max(b[i], b[i + 1], b[i + 2]); if (lo >= 235) white++; if (lo >= 215) soft++; if (hi >= 250) hot++; } const pc = (k) => +(100 * k / n).toFixed(2); return JSON.stringify({ w, h, white235: pc(white), white215: pc(soft), hot250: pc(hot) }); })()
```

### 8.4 The checks on master

[TESTING_AND_VERIFICATION.md §8](../development/TESTING_AND_VERIFICATION.md#8-sandbox-pages-and-scripted-suites):

```bash
npm run check -- --page=sandbox/ice_crystals.html --query= --out=ice_crystals --fps=0 --wait=1500 --strict --script=sandbox/ice_crystals.json
npm run check -- --page=sandbox/ground_frost.html --query=clean=1 --out=ground_frost --fps=0 --wait=1500 --strict --script=sandbox/ground_frost.json
npm run check -- --page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&story=wyrmspine" --out=party_ice --wait=0 --fps=0 --strict --width=1280 --height=720 --script=sandbox/party.ice.json
npm run check -- --page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&story=lair" --out=party_ice_lair --wait=0 --fps=0 --strict --script=sandbox/party.ice.lair.json
npm run check -- --page=game.html "--query=level=cinderwatch-pass&autostart=1" --out=party_ice_none --wait=3000 --fps=0 --strict --script=sandbox/party.ice.none.json
npm run check -- --page=game.html --query=autostart=1 --out=party_ice_none_ef --wait=3000 --fps=0 --strict --script=sandbox/party.ice.none.json
```

`sandbox/party_ice.js` holds the helpers: `settled()` (nothing left, no VFX light held or lit, the
point lights still 12 lamps + 4 VFX lights, every lamp handle the pool's on one of its descriptors
or parked, no spell of hers unlit),
`programs()`, `release()`, `gone()` after a travel (12 lamps + 4, none held), `none()` (no stage,
no halo, no ice module fetched; the 4 VFX lights there all the same, parked). Also run
`combat.programs.json` and `combat.perf.json` alone on the GPU, `sprite_art.combat.json` (the atlas
base hash), `vq_lazy.json` and the bot. `combat.vq.json`'s `ambientSplash` test fails on master too (its scene never
starts; KNOWN_ISSUES VQ-35).

The other heroes' suites (2026-10-21/22; all pass `--strict` on master):

```bash
npm run check -- --page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1" --out=sword --wait=0 --fps=0 --strict --width=1280 --height=720 --script=sandbox/combat.sword.json
npm run check -- --page=game.html "--query=level=cinderwatch-pass&autostart=1" --out=sword_none --wait=3000 --fps=0 --strict --script=sandbox/combat.sword.none.json
npm run check -- --page=game.html --query= --out=hero --fps=0 --strict --script=sandbox/combat.hero.json
npm run check -- --page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1" --out=holy --wait=0 --fps=0 --strict --width=1280 --height=720 --script=sandbox/party.holy.json
npm run check -- --page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&story=lair" --out=holy_lair --wait=0 --fps=0 --strict --script=sandbox/party.holy.lair.json
npm run check -- --page=game.html "--query=level=cinderwatch-pass&autostart=1" --out=holy_none --wait=3000 --fps=0 --strict --script=sandbox/party.holy.none.json
npm run check -- --page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1" --out=earth --wait=0 --fps=0 --strict --width=1280 --height=720 --script=sandbox/party.earth.json
npm run check -- --page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&story=lair" --out=earth_lair --wait=0 --fps=0 --strict --script=sandbox/party.earth.lair.json
npm run check -- --page=game.html "--query=level=cinderwatch-pass&autostart=1" --out=earth_none --wait=3000 --fps=0 --strict --script=sandbox/party.earth.none.json
npm run check -- --page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1" --out=stack --wait=0 --fps=0 --strict --width=1280 --height=720 --script=sandbox/vq_vfx.stack.json
npm run check -- --page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&story=lair" --out=stack_lair --wait=0 --fps=0 --strict --width=1280 --height=720 --script=sandbox/vq_vfx.stack.lair.json
```

The three `*.none.json` suites also run with `--query=autostart=1` (Emberfall: no combat at all)
and, being self-contained, with `--dist` (after `npm run build`; also `--dist --base=project`).
What they check besides each look's beats: the stage and halo made only where the hero can fight;
programs at load = after; at most 1 field + 1 minor light per hero, none refused, none lower than
2 u for the cleric; the settle in a story scene frame by frame (`combat.sword.json` `settle`,
`skyScene`, `waveScene`; `party.holy.json` `sceneMidJudgement`; `party.earth.json` `scene()` — it
settles Lyra's look too), the map only holding (`mapHold`, `hold()`), a member leaving
(`leaveWarded`, `memberLeaves`), a death cutting Tempest Edge short (`tempestDeath`), the Skyfall
ghost never over the foe struck (`screen`, `screenStruck`), the cleric's edge cases (`mendFizzle`,
`mendSwitch`, `raiseFail`, `staggered`, `downedMidSanctuary`, `deathReset`), a travel during an
effect (`gone()`), and on the lair no spike in Vorthrax's footprint and the crack dark beside a
magma pool (`crackBy`, `magmaBeside`). Inside a worktree whose `node_modules` is a junction, add
`--fonts=google` (§7.8). Keep `party.vq.fight.json` (`c690fe24`), `party.combat.json`
(`f63d48d7`), `combat.play.fast.json` (`978c16d7`) and `combat.hero.json` `determinism()` in the
regression set of any hero change.

## 9. Where things are

| What | Where |
| --- | --- |
| The FX batch, soft, halo | [`src/engine/fx/FxQuads.js`](../../src/engine/fx/FxQuads.js) · [fx.md §9.1](../architecture/modules/fx.md#9-combat-batches-and-presets-combat-levels-only) |
| 3D crystals | [`src/engine/fx/IceCrystals.js`](../../src/engine/fx/IceCrystals.js) · [fx.md §9.5](../architecture/modules/fx.md#95-icecrystals) |
| 3D swords, stone spikes, the ward dome | [`src/engine/fx/SpectralBlades.js`](../../src/engine/fx/SpectralBlades.js), [`RockSpikes.js`](../../src/engine/fx/RockSpikes.js), [`WardDome.js`](../../src/engine/fx/WardDome.js) (§4.11–§4.13) · [fx.md §9](../architecture/modules/fx.md#9-combat-batches-and-presets-combat-levels-only) |
| Ground frost | [`src/engine/fx/GroundFrost.js`](../../src/engine/fx/GroundFrost.js) · [fx.md §9.6](../architecture/modules/fx.md#96-groundfrost) |
| Telegraphs | [`src/engine/fx/GroundMarkers.js`](../../src/engine/fx/GroundMarkers.js) · [COMBAT.md §11.2](../contracts/COMBAT.md#112-groundmarkers-srcenginefxgroundmarkersjs-fx-audio-input) |
| Particles and presets | [`src/engine/fx/Particles.js`](../../src/engine/fx/Particles.js), [`src/engine/fx/presets/party.js`](../../src/engine/fx/presets/party.js), [`hero.js`](../../src/engine/fx/presets/hero.js), [`holy.js`](../../src/engine/fx/presets/holy.js), [`earth.js`](../../src/engine/fx/presets/earth.js), [`presets/combat.js`](../../src/engine/fx/presets/combat.js) (`COMBAT_PRESET_MODULES`) |
| Sprite glow, highlight, flash, dither | [`src/engine/sprite/Sprite3D.js`](../../src/engine/sprite/Sprite3D.js) · [sprite.md §2.7](../architecture/modules/sprite.md#27-combat-flash-glow-and-highlight-combatfx) |
| The FX atlas | [`src/engine/pixel/FxSprites.js`](../../src/engine/pixel/FxSprites.js) (`FX_MODULES`), [`src/engine/pixel/fx/partyFx.js`](../../src/engine/pixel/fx/partyFx.js) (generation 1), [`heroFx.js`](../../src/engine/pixel/fx/heroFx.js) (generation 2) · [pixel.md §5.6](../architecture/modules/pixel.md#56-fx-atlas-createfxatlas) |
| Glow texels on the heroes' sheets | [`src/engine/pixel/CharacterSprites.js`](../../src/engine/pixel/CharacterSprites.js) (`M.BLADE`, `M.CREST`, `gear.bladeGlow` / `gear.crestGlow`), [`src/game/combat/glowSpots.js`](../../src/game/combat/glowSpots.js) |
| Spell lights | [`src/engine/lighting/VfxLights.js`](../../src/engine/lighting/VfxLights.js) (`VfxLights`, `VFX_LIGHT_COUNT`; made in `Game.init`), [`src/game/World.js`](../../src/game/World.js) `acquireSpellLight` · [lighting.md §4.1](../architecture/modules/lighting.md#41-vfxlights-the-combat-vfx-lights) |
| Gust | [`src/game/Weather.js`](../../src/game/Weather.js), [`src/game/WeatherLook.js`](../../src/game/WeatherLook.js) `applyWeatherWind` |
| Bloom, DOF | [`src/engine/render/shaders/BloomShaders.js`](../../src/engine/render/shaders/BloomShaders.js), [`src/engine/render/PostFX.js`](../../src/engine/render/PostFX.js), `Game._tunePost`, [`CinematicLook.js`](../../src/game/CinematicLook.js), `CombatLook` in [`Feel.js`](../../src/game/combat/Feel.js) |
| The player's effects | [`src/game/combat/PlayerCombat.js`](../../src/game/combat/PlayerCombat.js) (the moves, `HeroFx`, the Skyfall rings), [`rules.js`](../../src/game/combat/rules.js); the swordmaster's look [`src/game/combat/SwordmasterFx.js`](../../src/game/combat/SwordmasterFx.js) (`SwordStage`, `SwordmasterFx`) |
| The worked example | [`src/game/party/IceSpellFx.js`](../../src/game/party/IceSpellFx.js) (`IceStage`, `IceSpellFx`); `SpellFx` in [`MemberCombat.js`](../../src/game/party/MemberCombat.js); `classMayFight` in [`mayFight.js`](../../src/game/party/mayFight.js); freeze look in [`Enemy.js`](../../src/game/combat/Enemy.js) |
| The other companions' looks | [`src/game/party/HolySpellFx.js`](../../src/game/party/HolySpellFx.js) (`HolyStage`, `HolySpellFx`), [`src/game/party/EarthSpellFx.js`](../../src/game/party/EarthSpellFx.js) (`EarthStage`, `GreatshieldFx`); their hook sites in [`MemberCombat.js`](../../src/game/party/MemberCombat.js) |
| The look stages | `CombatSystem` `ice`, `holy`, `earth`, `sword`, `looks` ([`CombatSystem.js`](../../src/game/combat/CombatSystem.js) `load`, `warmup`, `afterPlayer`, `resetEncounter`, `dispose`); `LookStage` in [`combat/types.d.ts`](../../src/game/combat/types.d.ts) |
| Contracts | [COMBAT.md §10, §11](../contracts/COMBAT.md#10-sprites), [§28 A13](../contracts/COMBAT.md#28-party-allies), [§29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) · [DRAGON_CAMPAIGN.md §6.8](../contracts/DRAGON_CAMPAIGN.md#68-heroes-party-player) · [PARTY.md §12.5](../specs/PARTY.md#125-the-look) |
| Checks | `sandbox/ice_crystals.json`, `ground_frost.json`, `party.ice.json`, `party.ice.lair.json`, `party.ice.none.json` (helpers [`sandbox/party_ice.js`](../../sandbox/party_ice.js)); `combat.sword.json`, `combat.sword.none.json` ([`combat_sword.js`](../../sandbox/combat_sword.js)); `party.holy.json`, `.lair`, `.none` ([`party_holy.js`](../../sandbox/party_holy.js)); `party.earth.json`, `.lair`, `.none` ([`party_earth.js`](../../sandbox/party_earth.js)); `vq_vfx.stack.json`, `.lair` ([`vq_vfx_stack.js`](../../sandbox/vq_vfx_stack.js)); `combat.hero.json` ([`combat_hero.js`](../../sandbox/combat_hero.js)); [`sandbox/combat_fx.html`](../../sandbox/combat_fx.html) · [TESTING_AND_VERIFICATION.md §8](../development/TESTING_AND_VERIFICATION.md#8-sandbox-pages-and-scripted-suites) |
| Known traps | [KNOWN_ISSUES.md](../ai/KNOWN_ISSUES.md) COMBAT-03, COMBAT-15, COMBAT-16 |

### 9.1 What stayed on the experiment branch

An experiment branch (not merged, not published) holds the prototype the ice effects were
first built in: Lyra as Cinderwatch Pass's player with a player ice kit (`IceKit.js`,
`Game.levelKit`, two skill slots and HUD icons), the halo on **every** combat effect at 0.7 with
`?fxhalo=<n>`, the 64 × 64 Lyra sheet with its glow texels, a 2-frame hit-stop on empty ground,
and its probes (`.check/kit_probe.js`: `cast(id, frame)`, `at(kind, secs)`, `shellBreak()`; not
on master). Its `docs/design/SPRITE64_EXPERIMENT.md` records that work. Only the effects came to
master, with the fixes of §7 (opt-in halo, lights that never take a lamp, day factors, sliced paint, the gust
cap and hush, `late` frames, readability). Several numbers changed on the way; master's are the
ones above.

### 9.2 Open items

- The Tomb's hold at Sunhallow noon: 1.1 % white ≥ 235 (master before: 0.1 %).
- Frozen foes read as ice blocks under health bars at game distance. Ideas: drop the inner ring
  when a foe stands in it; dither-fade a crystal between the camera and a frozen foe.
- An ice mage, a cleric or a greatshield joined through the hooks on a level the predicate did not
  foresee has no look, only a `console.info` — the in-page fixtures `combat_vq.js`, `brutes.js` and
  `dragon.js` among them (accepted: no check asserts their quads; KNOWN_ISSUES VQ-34).
- A one-off ≈ 23 ms frame after a level's first Blizzard (not traced; its frame is reported two
  ways).
- A night shot showed a crack piece just south of Lyra instead of toward the ring (not checked).
- The halo after dark: by the code it draws nothing (§6.6); not seen in a shot.
- Not built: a frost-zone tint in the Foliage shader (the best fix for grass hiding decals, but it
  changes the program text of every level and costs ≈ 0.3 kB of the game chunk); a `setRGB` atlas
  pen so one quad carries a hue ramp (≈ 80 quads saved at a Tomb's shatter); halo taps in atlas
  texels with a texel margin instead of × 1.9 (fixes the ghosting and the anisotropic lance halo,
  changes the tuned look); glow texels on only the lit facets of the staff crystal on her sprite.
  (Billboards snapped to whole screen pixels was a fix for the 64 × 64 sprite's shimmer, not an
  effects idea.)

From the heroes' pass (2026-10-22):

- **The core's enemy hit flash is still the main white at a hit frame** (≈ 2.9 % white per hit
  on a drakeborn; COMBAT-27). Since 2026-10-22 point lights stay off a sprite while its flash is up
  (§4.8), and the stacked probe's lights' share fell to 0.08 points (0.11 before; §10.7). Left:
  the flash itself — lowering its white mix (0.85) on big foes by day would change every hero's hit
  read, so it would need its own play-feel review.
- **The foes' hit flash stays frozen white through a story scene** on a set-piece level (C-2,
  COMBAT-28, older than the heroes): Sunhallow noon, white ≥ 235 at scene frames 10 / 40 / 100 5.62 / 5.81 /
  5.69 % (before the heroes 4.35 / 4.16 / 4.09; ≤ 0.16 with the flash off). Decay it on the frame's
  time in the ambient step, or clear it when a story run takes the player.
- **Ally ground glyphs can cover enemy telegraphs** (C-3, COMBAT-29): in the lair Skyfall's band and
  Judgement's rings sit over Vorthrax's cone, whose edge reads only outside them; at golden hour
  kobold line telegraphs still draw over Skyfall's ring. Draw enemy and boss telegraphs above ally
  glyph quads (`renderOrder`): a core or foundation change.
- **The four heroes stacked at Sunhallow noon** stay above the synthesis's ≤ 1.5 % white ≥ 235
  with the foes' hit flash off (the game camera: 1.47–2.13 % at the three payoffs; §10.7). The
  lights add ≈ 0.08 points on average over the stacked frames, the foes' flash ≈ 0.27. The shared
  light budget the review kept in reserve (D-1 option B: scale lit field lights within ≈ 8 u so
  their sum stays at the strongest single payoff) is not built.
- **Aldric's golden-hour Skyfall** (VQ-32, VQ-33): the slam frame (f28, zoomed) still ≈ 3 points over master in
  the fire band (18.66 % against 15.57; a one-frame transient, his light ≈ 2.5 of the 3 points,
  τ 0.1). At noon the slam frame's max white is 1.04–1.35 % against master's 0.70–0.84, not from
  his lights. The Skyfall ground rings stay gold (`GroundMarkers`' `player` style has one colour;
  they are only dimmed under a low sun) — recolouring them toward cream needs `GroundMarkers`.
- **The +0.3 ms after all four lights have been lit** (§4.8, D-7, LIT-12): documented, not capped;
  measure 3 lit at once to find the threshold.
- Brannoc's charge (3 at 1.2 u) and swing and block sparks (bash 4, mace 3.5, block 3; 0.9 u,
  × 0.4 by day) are below 2 u too. Not reviewed as defects; bring them under the rule if a hit
  frame measures hot.
- **Night combat** is out of the shipped campaign's reach (D-2) and was tuned only through the
  hit-frame rule: before the fixes the Fang's crimson light painted a red ground disc in the
  enemies' telegraph colours at night (G/R 0.36 against an enemy rim's 0.50; its flash and bite
  pulses have gone since, its riding light at night peaks at 2.74 — not measured again), and the
  steel and the ice converge in hue after dark (213° / 207°). A user level fighting at night meets
  them.

## 10. The other heroes (2026-10-21/22)

Asked to use the ice mage's findings to improve the other characters' combat effects of *Vanquish
the Evil Dragon*, the second pass gave Aldric (the player, kit `swordmaster`), Seraphine (the
cleric) and Brannoc (the greatshield) looks of their own, built by the method of §2–§6: each a lazy
package made only where its hero can fight — [`SwordmasterFx.js`](../../src/game/combat/SwordmasterFx.js),
[`HolySpellFx.js`](../../src/game/party/HolySpellFx.js), [`EarthSpellFx.js`](../../src/game/party/EarthSpellFx.js)
— with three new 3D modules (§4.11–§4.13). Nothing of the gameplay moved: the digests `c690fe24`
(`party.vq.fight`), `f63d48d7` (`party.combat`) and `978c16d7` (the bot), `combat.hero`'s
determinism and a swordmaster A/B trace (`78e36589` over 816 frames, 72 RNG draws, 6 kills) are the
same; the game chunk stayed 371.31 kB; programs at load = after a full fight; the point lights stay
the lamps + 4, no field ask refused.

### 10.1 The process that worked

| Step | What | What it caught or bought |
| --- | --- | --- |
| 1. Survey with baselines | an engine scout and a surveyor per hero read the code, took master baselines with their own probes in the shipped campaign (the spots, moments and foes every later run reused) and designed | the white sources at the hit frames, measured: the core's hit flash first (Aldric's A3 zoomed 38.6 % white → 0.36 % without it) |
| 2. An adversarial critic per hero | a second agent judged every idea KEEP / CHANGE / DROP, with its own captures and ACES computations | golds that were fire on screen, a light hopping at 1.2 u (13 % white), a hot crack the colour of magma, gusts leaning 25 fires, a sideways shift of the sword that could not uncover a kobold, a gold ramp judged before the light's knee (cream) — before any of it was built |
| 3. Synthesis | one build contract: decisions for all four heroes (lights, day factors, halo, highlights, atlas, the foes' language, 3D modules), budgets (quads, lights, programs, draw calls, stacked white), the palette registry, per-hero overrides, acceptance numbers, each builder's files | where the critics disagreed, settled once; a critic's own steel equal on screen to Lyra's lance body, caught by setting the four palettes side by side |
| 4. A foundation first (7273805) | the look stages in `CombatSystem` (`LookStage`), `classMayFight`, `glowSpots`, `HALO_STRENGTH`, the atlas generation key, the `MemberCombat` hook sites — the cleric's and the greatshield's visuals moved out **verbatim** into stub packages —, empty preset modules, the `COMBAT_PURE` entries; proven identical (digests, programs, the atlas byte for byte) | no builder touched a shared file; the merges were clean |
| 5. Three builders in worktrees | each owned its package, 3D module, presets and new tests; shared docs untouched (each report ended with a docs delta); every harness run inside its worktree | parallel work without conflicts |
| 6. Phase C, after the merges | the sprites' glow texels, sequential, one owner, behind gear flags (6351ee7) | every other sheet byte for byte |
| 7. Five review lenses on merged master | code (gameplay identity, lifecycle), engine (invariants, programs, lights, chunks, `--dist`), cross-style (the registry: fire? blues? golds? foes readable?), play (real-time fights, every AI on) and performance | the hit-frame lights on flashed foes (three lenses), frozen quads in scenes, the Skyfall ghost on every cast, the golden-hour fire band, members leaving with their marks, the measuring recipes |
| 8. Triage | the findings merged and re-verified at file:line: T-01…T-27 (no major left after verification; 12 minor, 15 polish), core recommendations C-1…C-3, decisions D-1…D-7 | night combat unreachable (D-2), so two majors became minor; recipes corrected |
| 9. The builders as fixers | each builder resumed with its findings and fixed against the reviewer's probe; the stacked probe committed (6d28332) | |
| 10. Docs last | the deltas written into the shared docs once | |

The decisions, all adopted:

| | Decision |
| --- | --- |
| D-1 | the hit-frame light rule on the heroes' side (§4.8); a shared light budget in `VfxLights` kept in reserve; the core change (C-1) left as a proposal |
| D-2 | night is polish: the shipped campaign cannot fight at night |
| D-3 | every hero's look settles in story scenes (§10.6), Lyra's too |
| D-4 | Aldric's steel: a small nudge toward grey-silver, not a full desaturation (the 3D swords would read as grey props) |
| D-5 | every light ≥ 2 u (Aldric's lifts raised) |
| D-6 | the Skyfall ghost only for a foe behind the blade's upper part, never the one struck (§7.3) |
| D-7 | the +0.3 ms after four lights lit: documented, not capped (§4.8) |

### 10.2 The palette registry

Which hue and form belong to whom, with the final tints in the code. Screen colours are ACES of a
white texel at exposure 1 (§4.1, no bloom or grade) unless they say *on screen* (measured in the
campaign).

| Hero | Signature | Final tints (linear) | Forms | Lights | Night dim of the quads |
| --- | --- | --- | --- | --- | --- |
| **Lyra** (the ice mage) | pale cold: lavender bodies (177, 178, 221), cyan-white lit layers (219, 235, 240) | §6.6 | crystals, frost, snow, glyphs | [0.15, 0.4, 1.8] … × dayK(0.55) | 0.6 |
| **Aldric** (the swordmaster) | slate steel and silver wind; crimson Dragonfang with coral edges and a white-hot core; Skyfall's pale-gold runes on a dark engraved sigil and a blackened-steel sword edged in gold | `galeBody` (0.22, 0.33, 0.41) → (147, 171, 184), `galeLit` (0.8, 0.98, 1.12) → (220, 226, 229) — nudged from the registry's (0.26, 0.32, 0.50) / (0.85, 0.95, 1.30), on screen (120, 124, 133), 220°, sat 0.10; `fangBody` (0.6, 0.04, 0.05) → (216, 50, 59), `fangLit` (1.35, 0.12, 0.11) → (255, 128, 109), `fangCore` (1.5, 0.42, 0.32) → (246, 193, 177); `sigilBody` (0.42, 0.22, 0.04) → (187, 144, 58), `runeLit` (1.3, 0.95, 0.45) → (234, 225, 199), `goldFlash` (1.4, 1.02, 0.5) (were (1.3, 0.66, 0.12) / (1.45, 0.78, 0.15): fire at golden hour) | arcs and slashes, 3D steel blades, a ground-skimming crescent with an upright crest, a giant 3D sword | steel [0.5, 0.7, 1.5] × dayK(0.55); crimson [1.6, 0.22, 0.12] × dayK(0.4); gold [1.5, 1.0, 0.4] × dayK(0.4) × goldK (was [1.7, 0.95, 0.25]) | 0.6; the gold under a low sun × goldK, the dark bodies × goldK² |
| **Seraphine** (the cleric) | pale champagne gold for her light (on screen at noon the pillar's spine (255, 231, 160)–(255, 238, 178), G/R 0.91–0.93, B/R 0.63–0.70); a deep life green for the heals | `HOLY.body` (1.15, 0.8, 0.16) → (233, 219, 152), `core` (1.6, 1.25, 0.3) → (240, 233, 189), `star` (1.55, 1.2, 0.28), `burst` (1.45, 1.08, 0.22), `glyph` (0.85, 0.6, 0.12), `ring` (0.8, 0.56, 0.1); `LIFE.rim` **(0.06, 0.62, 0.1)** → (120, 208, 113) for Sanctuary's ring, glyph, pulses and the ward rings (on screen G/R 1.15–1.22 at noon), `LIFE.body` (0.32, 0.85, 0.1), `lit` (0.18, 1.35, 0.14), `core` (0.75, 1.65, 0.25) for Mend and the stars | pillars and columns of light, glyphs, motes, rings; no solids | holy [1.6, 1.0, 0.35], life [0.85, 1.4, 0.45]; standing × dayK(0.4), flashes × dayK(0.25) | 0.35 |
| **Brannoc** (the greatshield) | matte stone and dust (never glowing); an azure ward; a brief metal clang; amber cues under the bloom | `wardRing` (0.1, 0.3, 0.95) → (114, 165, 224), the dome's lines (0.06, 0.18, 0.55) / (0.15, 0.40, 1.25), `wardGlint` (0.2, 0.5, 1.45); `clang` (1.25, 0.62, 0.16) → (237, 209, 146) for ≤ 0.15 s; `amber` (0.75, 0.42, 0.1) → (219, 188, 111); the crack (1.25, 0.62, 0.16) cooling to (0.12, 0.08, 0.06) → (96, 74, 60); the stone's own ramp (§4.12) | 3D rock spikes, a 3D lattice dome, dust rings, chips | slam [1.5, 0.9, 0.4], cry [1.4, 0.8, 0.3], sparks [1.4, 0.9, 0.45] × dayK(0.4); ward [0.3, 0.55, 1.4] × dayK(0.55) | magic 0.6, matter 0.72, the crack's flash 0.5, metal glints 0.35 |

`goldK` = 1 − 0.35 · low · (1 − uNight), low = 1 − smoothstep(0.3, 0.65, the sun's height): 0.73 at
the Wyrmspine's 17.3, 1 under a high sun. By day the four measured apart (on screen, the review):
steel 227° at low saturation (220° / 0.10 after the nudge), Lyra 209°, Brannoc's ward 214° at
saturation 0.48, Seraphine 40–47°, the Fang G/R 0.43–0.55.

Rules that keep them distinct and the foes readable:

1. **The blues split by saturation and value.** Lyra pale, violet to cyan; Brannoc a saturated mid
   azure; Aldric grey slate and silver.
2. **The golds split by structure.** Seraphine's is pale and luminous (light); Aldric's is a dark
   engraving with small bright runes on a solid object; Brannoc's is only a brief glint.
3. **Fire, embers, lingering glowing cracks and red-orange ground rings are the foes' and the
   burning world's.** No ally emissive layer (max ≥ 0.9) at screen G/R 0.6–0.82 with B/R < 0.5
   for longer than 0.15 s; no orange ember particle; ground cracks dark within 0.45 s (gold and
   magma differ only in time, §7.1).
4. **Ally ground marks are glyph-family FX quads**, never a new `GroundMarkers` style. Aldric's
   core-owned `player` rings stay, dimmed after dark and under a low sun.
5. **Brightness is levelled.** Lit tints at max 1.3–1.6, `halo` only on frames ≤ 64 px; bodies
   under 0.9 or at `halo` 0 (Seraphine's gold bodies reach 1.15 — the payoff's great pillar 1.265,
   thinning through the hold — with halo 0, her big ground frames
   ≤ 0.95); dither caps `GLYPH_A` 0.5, `RING_A` 0.6; ally particles hdr ≤ 1.6; the lights by §4.8.
6. **Nothing tall at full alpha between the camera and a foe or the player for more than 0.15 s.**
   Seraphine's pillars that screen a foe or a hero at 0.5, the camera's side lower, the payoff's
   burst behind the foe; Brannoc's spike clearance and lower near side; Aldric's sword ghosted by
   D-6, his blades 0.22 u thin.
7. **No veil at a hit frame.** Dust stays low and dark; no white copies.

### 10.3 Aldric, the swordmaster (the player)

`PlayerCombat` keeps every move — frames, hits, hit-stop, shake, sounds — and calls
`look.windup` / `swing` / `draught`, `tempest(beat, i)`, `fang(beat)` / `waveBeat` / `waveEnd`,
`skyfall(beat)` / `skyfallEnd(frame)` and `visuals(dt)` at their moments; `SwordStage` registers
one read-only listener on the combat's `hit` event to know which foe a move struck. His quads are
`HeroFx` (§4.2), his solids `SpectralBlades` (§4.11).

| Move | The look now |
| --- | --- |
| Combo A1 / A2 | a slate gale crescent and its silver lit edge (`heroGale` + `heroGaleLit`, the back-hand mirrored), wind streaks, dust at the push-off foot |
| Combo A3 | two wind arcs drawn in to the blade; the thrust streak (`thrust` + `heroThrustLit`); a wind blade flung on along the facing with two after-images (alpha 0.55, 0.35); a `minor` spark of light |
| Tempest Edge | a gathering ring drawn in round his feet, the light gathering; four steel 3D blades (1.9 × 0.22 u, the point leading, pitched 25°) on their orbit at two heights, two ghosts each 0.25 / 0.5 rad behind (half and three quarters cut out: a smear of motion, not a wheel of 12 swords); their runes fill a third at each hit, the blades flare (no light pulse: the foes struck are in their core flash); a dithered storm ring at the knees (`RING_A`); a cut (`heroCut`) on each foe struck (≤ 8 live); at the release the blades fly out spinning and dissolve pommel first, a shock ring. Cut short (a death) it releases at once |
| Dragonfang Wave | three gathering stars (frames 2, 5, 8) drawn in to the blade; at the release a crimson arc, then the crescent skimming the ground at the wave's front (a crimson band, its coral edge, a white-hot line inside with a halo; two after-images at 0.4 / 0.6) with a crest of three fangs rising at the front, pushed behind what it passes; crimson sparks and dust along it; a bite (`heroBite`) on each foe struck; at its end the crest collapses; on a wall crimson rays, chips and dust |
| Skyfall Judgement | the crouch: a dark engraved sigil (dithered at `GLYPH_A`, over the grass) with 8 rune plates igniting in turn round it from his side (pale gold, halo), a star at the blade; the leap: dust, gold motes; the giant sword (6.4 × 0.85 u, blackened steel, gold edges and fittings, pale-gold runes) appears high over the landing point and falls point first, its shadow converging there, sunk 0.8 u, 0.75 u beyond the point (away from the camera), leaning 4°, two ghosts above it; the slam: it bites 0.25 u and springs back, a pale-gold bite star, the sigil's pulse, a crack gold where it bit and dark within 0.45 s, chips, one low dark dust ring (no veil); the hold: its runes pulse, motes rise off it; at frame 58 a blink and it dissolves point to pommel over 0.25 s. A foe the camera sees behind its upper part turns it to a 0.45 ghost, the boss to 0.25 while overlapped (D-6) |
| The blade's glow | §4.3 (Phase C's glow texels, `gear.bladeGlow`) |

His lights (`LIGHT`, `DAY` in SwordmasterFx.js; every one capped at 6, ≥ 2 u up, its flashes on
the frame's own time):

| Light | Colour (linear) | Numbers |
| --- | --- | --- |
| Tempest gather | steel [0.5, 0.7, 1.5] | 2.5 × smooth(t) × dayK(0.55), 2.0 u over him, distance 4.5 |
| Tempest storm | steel | 2.5 → 3 × flicker (0.85–1.0) × dayK(0.55), circling 1.0 u at 5 rad/s, 2.6 u up, distance 7.5; no pulse at the hits |
| Tempest release | steel | 3 × (1 − u)², riding the first blade outward 2.0 u up; given back 0.1 s after |
| Fang gather | crimson [1.6, 0.22, 0.12] | 2.5 × smooth(t) × dayK(0.4), 2.0 u, distance 4.5 |
| Fang ride | crimson | 2.5 × flicker (0.85–1.1) × dayK(0.4), 2.4 u over the wave's front (not over the foes behind it), distance 5.5; no release flash, no bite pulse; out over 0.15 s when the wave ends |
| Skyfall fall | gold [1.5, 1.0, 0.4] | 2 → 6 × dayK(0.4) × goldK riding the falling point (≥ 2 u), distance 6 → 8 |
| Skyfall slam and hold | gold | hold 2.5 (± 15 % at 3 Hz with the runes) × dayK(0.4) × goldK + (flash 8.5, τ 0.1; at the release a blink of 7, τ 0.08) × dayK(0.25) × goldK; 3 u over the landing point, distance 11, decay easing 1 → 2 as the flash falls; fading with the dissolve |
| A3 thrust (`minor`) | steel | 3.5 × (1 − t / 0.14)² × dayK(0.25), 2 u, distance 3.5 |
| Healing Draught (`minor`) | heal [0.5, 1.3, 0.45] | 2 × e^(−t / 0.25) × dayK(0.4) for 0.5 s, 2 u, distance 3.5 |

Peaks measured after the fixes: noon Tempest 1.62, Fang 1.1, Skyfall 2.85; night 2.94, 2.74, 6.0.
Counts: quads — the combo 8, Tempest 8 (+ 12 blades), Fang 11–12, Skyfall 12 (+ 3 swords), a Fang
chained into a Skyfall 17; +2 draw calls while swords live; programs +2 (the swords; the halo +1
where no ice mage made it). Cost at the review (busy GPU, synced CPU): Skyfall's peak +0.17–0.19 ms
of scene GPU over idle (the master before: +0.11–0.12), the Fang +0.14–0.17 (+0.08); cast frames
within master + 0.5 ms.

Dropped, and why:

| Idea | Why |
| --- | --- |
| A chest-height cyclone ring in Tempest Edge, and its lit layer `heroCycloneLit` | a flat dithered disc at chest height cut through every foe inside it; the lit band (37 k texels) brought back the night-white rings; it had also hidden the core's impact stars |
| A gust for Tempest Edge | global, one direction, 0.5 everywhere it plays, eased in so slowly a 0.83 s spin peaks as it ends, leaning 21–25 set-piece fires (§4.9) |
| A gold pillar, white copies and a `crit` star at Skyfall's slam, a cream veil | redundant with a standing 3D sword and its light; each added white at the hit frame |
| A molten scorch decal and ember particles (`heroCinder`) | lingering glowing ground and embers are the foes' language |
| Dragonfang's ground furrow and the wind-up's drag scorch | at +0.04 u the grass hid them (Sunhallow's dry grass half the spot, the Wyrmspine's knee-high), and they were 34 of its 50 quads; the crimson light seats the wave instead |
| Near debris bokeh, the shear | dark DOF smudges over the hit frame; a flat decal the grass hides |
| A steel highlight on him through Tempest Edge | read as a status, next to the blades and the light |
| An orange Dragonfang (the first `fangLit` (1.5, 0.42, 0.12)) | apricot on screen, in the fire band: moved to crimson and coral |
| A rank among the VFX lights | a companion's light cut mid-spell (§7.4) |
| A light pulse at each hit or bite, the Fang's release flash, an 8 u sword with a ghost for any foe past it | D-1 and D-6 (§4.8, §7.3) |

### 10.4 Seraphine, the cleric

`MemberCombat` calls her director's hooks (`gather`, `launch`, `trail`, `boltEnd`, `open`,
`pillar`, `payoff`, `healed`, `tick`, `mended`, `fizzled`, `raiseStart` / `raiseMote` / `raised` /
`raiseFailed`, `closed`); her charge, star, tether and charge light are derived each frame from
the member's move, frame and state, as the ice look does, so an interruption, a fizzle or a failure
cleans up by itself. Her quads are her own `SpellFx`; she adds no frame, mesh or program. The
heroes' highlights (`setHighlight` on the player and the members) are hers alone: `HolyStage.highlight(sprite,
rgb, a, owner)` keeps the strongest ask of the frame, writes on a change, clears them while hushed
or settling, on a reset, a rest, a death and a travel; `forget(director)` clears one director's own.
Decor (motes, ward stars, burn marks, inhale stars) is skipped while fewer than 96 quads are free;
a payoff never is.

| Spell | The look now |
| --- | --- |
| Holy Bolt | the staff's sun star and glow charging; an orb (body + haloed core) riding a small light, a trail; where it strikes a burst behind the foe and a ring on the ground the size of the gameplay splash, a short light |
| Judgement | the glyph opens over a filling glow disc; sigils mark where the pillars will fall; each pillar strikes as a thin bright core, its body following 2 frames later (0.32 s, the camera's side lower, a body that screens a foe or a hero at 0.5); the inhale — bodies fading, stars sliding in from the sigils, the glyph turning faster, the light drawn down —; the payoff: the great pillar 0.4 u beyond the centre, its burst behind the foe (a backlight, never over it), the ring; the hold: burn marks, the glyph flaring; the release: the pillar dissolves upward, the glyph burns out from its rim |
| Sanctuary | a green circle that blooms open; **one continuous ward ring** on its edge (alpha 1) over a faint glyph (0.22), in the deep life green; a pulse ring and a light pulse at each heal tick; 5 rising motes; the ward rings with orbiting stars and a 1.5 s shimmer on each warded hero, a pulse on each healed one; lifting into motes as it ends |
| Mend | three stars fly from her sun to the one she heals, arriving with the heal (frames 8, 13, 18); a green column on it, its heal pulse; a fizzle sends the stars up off her sun |
| The raise | a glyph and a disc filling under the fallen, its sprite warming (highlight 0.4), then a pillar of light; a failed or interrupted raise burns out |
| Her staff's sun | §4.3 |

Her lights (`LIGHT`, `DAY` in HolySpellFx.js; one `field` slot and one `minor` slot, a slot handed
back to an older spell of hers still up; every light clamped ≥ 2 u (`minLift`) and capped at 6;
flashes and pulses on the frame's own clock):

| Light | Colour (linear) | Numbers |
| --- | --- | --- |
| Judgement charge (field) | holy [1.6, 1.0, 0.35] | 1.5 → 3 over the delay, then drawn down to the inhale's 1.6, × dayK(0.4), + 2 × e^(−t / 0.06) per pillar × dayK(0.25); 2.8 u over the centre, distance 7 |
| Judgement payoff | holy | held at the inhale (1.6) through the move's hit-stop, then 2.0 × dayK(0.4) + 10 × e^(−t / 0.07) × dayK(0.25); 3 u up, distance 10.5, decay easing 1 → 2; out from 1.25 s to 1.5 s — peak 3.3 at noon, 6 (capped) at night |
| The raise (field) | holy | 0.5 → 3.5 × dayK(0.4) over the fallen at 3 u, distance 5.5; at the raise 1.2 × dayK(0.4) + 2.8 × e^(−t / 0.07) × dayK(0.25), fading after 0.3 s over 0.3 s |
| Sanctuary (minor) | life [0.85, 1.4, 0.45] | 3 × dayK(0.4), swaying 0.6 u at 2.6 u, distance 9, + 2.5 × e^(−t / 0.15) per tick × dayK(0.25); out from 3.6 s over 0.4 s; re-asked at most every 0.5 s while lost |
| Holy Bolt (minor) | holy | 3.5 × dayK(0.4) riding the orb, distance 3; at the impact 4 × (1 − t / 0.16)² × dayK(0.25) at 2 u, distance 3.5 |
| Mend (minor) | life | 4 × (1 − t / 0.25)² × dayK(0.25) at 2.2 u over the healed, distance 4 |

Counts: quads peak 46–54 (≤ 70 budgeted); +1 draw call while a haloed quad lives; programs +0;
the holy chunk 31.42 kB. After the fixes her white at noon (1280 × 720, zoomed, flash on): the
payoff 2.39 → 0.70–1.23 %, the hold 3.5 → 0.22 %; her own share at golden hour 0.45 → 0.18.

Changed or dropped, and why:

| Idea | Why |
| --- | --- |
| The first orange-gold palette (body (1.0, 0.38, 0.05)) | the burning village's fire on screen (§7.1); champagne gold instead |
| A light hopping from pillar to pillar at 1.2 u | a low warm light: 13 % white on the noon sand (§7.2); one light over the centre |
| Pre-strike beams before each pillar, near bokeh | six 2-frame flashes in 0.36 s over the previous pillar's hit: noise and 12 halo quads; the core's thin first frame is the strike |
| Pillar bodies of 0.42–0.5 s | five of the six still blazed through the inhale; 0.32 s makes the inhale a beat |
| The payoff's burst over the centre foe | it veiled the struck foe on the key frame; behind it as a backlight |
| Sanctuary as dithered ground specks in a paler green | olive dots without a ring at noon (G/R 0.85–0.89): one ring in the deep green (§7.1) |
| Judgement's charge 4, pulses 3, hold 2.5, τ 0.1; the raise's flash 8 and glow flash 2.2; Mend's `healGlow` burst of 8; the heal pulse's highlight 0.4; a payoff flash held through the hit-stop | measured too bright, then D-1: charge 3, pulses 2, hold 2.0, τ 0.07, the raise's flash 4 and glow 1.8, the burst 3, the pulse 0.3, the flash after the hit-stop |

### 10.5 Brannoc, the greatshield

`MemberCombat` calls his director's hooks (`melee(k, H)`, `block`, `windup`, `bulwark`, `slam`,
`erupt`, `closed`); his landed blows are found by polling the member's hit count (no listener). His
quads are three `SpellFx` with their own night factors; his solids `RockSpikes` and `WardDome`.

| Move | The look now |
| --- | --- |
| Earthshatter | grit lifts where the mace will fall (frames 8, 14, 20), a low warm charge light from frame 14; the slam (its 5-frame hit-stop holds it): the light flashes, a crack 1.9 × the slam's radius bursts open gold and cools to dark earth (heat τ 0.12, drawn solid), a matte shock ring, a low dust ring racing out (no veil); 3D stone spikes at the ring hit's own angles and radii burst up in a sweep from his side round to the far side (0.05 s apart, rising over 0.09 s, overshoot 1.12; the median spike's peak on the ring hit), small companions on the far half only; they stand; dark fractures run up them (0.42 → 0.62 s), then they sink over 0.12 s spitting chips and dust. A spike never stands inside a character's clearance (none within 0.1 u of its edge, a stub within 0.5) or tall in front of one (2.6 u deep, 0.75 u aside on screen: × 0.5), the camera's side × 0.5; eased τ 0.05; a spike whose foot is inside a clearance moves along its radial line (§7.3) |
| Bulwark | a faint ward glyph seeds under him in the wind-up; the cry: a gold clang at his shield's crest (left out when the cell shows no crest), an amber roar ring, a dust ring, war-cry sparks, a warm flash sliding over to the dome and turning azure; a one-shot amber snap ring at each foe it taunted (0.9 s); the 3D lattice dome grows over the party (radius ½ the distance to the player + 1.4, 2.6–3.4 u) over 0.3 s, two bands sweep up it, a glint on each warded hero, then it dissolves top-down into motes (0.8 s → 1.1 s); the ward rings under the heroes pulse azure for the ward's 6 s and breathe out over its last 1.2 s; a member's ring goes when it leaves |
| The combo and the block | the bash: a ring-of-rays clang at the shield (`partySunburst` frame 2) and warm sparks, a spark of light when it lands; the mace: a steel smear under the bloom, sparks and a light when it bites; a blocked blow rings gold off the shield (≤ 1 glint per 0.15 s, ≤ 1 light per 0.3 s) |
| The crest's glow | §4.3 (Phase C's glow texels, `gear.crestGlow`) |

His lights (`LIGHT`, `DAY` in EarthSpellFx.js; one field light re-targeted from beat to beat, one
spark at most; flashes on the frame's own time):

| Light | Colour (linear) | Numbers |
| --- | --- | --- |
| Earthshatter charge (field) | slam [1.5, 0.9, 0.4] | 3 × dayK(0.4), rising over 8 frames from frame 14, 1.2 u over the spot 0.9 u ahead of him, distance 4 |
| Earthshatter slam and hold | slam | 2.5 × dayK(0.4) + (3.5 × flash (τ 0.1) + 3 × the ring hit's kick (τ 0.08)) × dayK(0.25); 2.6 u up, distance 9, decay 1 → 2 over 0.1–0.4 s; out from 0.6 s over 0.4 s, given back at 1.0 s — peaks noon 1.88, golden hour 1.96, night 6 |
| Bulwark cry → ward | cry [1.4, 0.8, 0.3] → ward [0.3, 0.55, 1.4] | 6 × flash (τ 0.07) × dayK(0.25) at 2.2 u over him, sliding over 0.15 s into the ward's 2.5 × dayK(0.55) at 2.4 u over the dome's centre (distance 7 → 7.5, decay 1 → 1.5); out from 0.8 s over 0.3 s, given back at 1.1 s — the cry's peaks noon 1.5, golden hour 1.59, night 6 |
| Sparks (minor) | [1.4, 0.9, 0.45] | bash 4, mace 3.5 (0.12 s), block 3 (0.1 s): × (1 − t / T)² × dayK(0.4), 0.9 u up, distance 3 (block 2.5) |

Counts: quads peak 16 (≤ 30 budgeted); +2 draw calls at the eruption (spikes and their shadow), +1
while the dome stands; programs +3 (spikes 2, dome 1); the earth chunk 45.28 kB. Brannoc-only beats
≤ 0.19 % white ≥ 235 at every hour; with live kobolds the spikes changed by at most 0.142 a frame
(no pop) and kept ≥ 0.38 u of clearance; none stood in Vorthrax's footprint; the crack's heat at
0.417 s was 0.031 beside a magma pool.

Changed or dropped, and why:

| Idea | Why |
| --- | --- |
| The `CombatFx` dust veil at the slam | a veil at the hit frame (it also hid the core's flashed foes: §7.2) |
| A crack decal from frame 10 following the predicted spot | his facing tracks the target until frame 21: the crack would slide; it darkened the ground before the hit |
| Orange embers off the crack, a hot inner glow when the spikes split | the dragon's and the burning village's language; the hot colour measured as Vorthrax's magma (§7.1) |
| A gust on the war cry | global (§4.9) |
| New atlas frames for a shield arc | a bash is a shove, not a slash: the ring-of-rays clang reuses `partySunburst`, and no generation was needed |
| Billboard spikes; side shards on the 3D ones; thin spikes | `RockSpikes` instead; a cluster read as crystal, thin ones as obsidian (§4.12) |
| A slam flash of 12 (gated to 9) | a warm light is ≈ 2.2 × as bright to the eye as the ice's blue at one intensity: 12 → +0.52 points of white at night, 9 → +0.14; 6 → +0.01; then D-1 |
| The clang at the magic quads' night factor; the crack at 0.75 alpha; one fixed warm bounce on the rock | a brown ring after dark, stitches, black or pale faces (§7.1, §7.3) |
| Dome cells of 10 texels with 1-texel lines, dithered near half | a wire globe at 30 u, "blue confetti" (§4.13) |

### 10.6 The scene settle (D-3)

A kill can start a story scene on a set-piece level while effects are up; the combat stops but
the ambient step runs (§3.3). Every hero's look now **settles** on `ambient` frames; a talk or the
map only holds it, its lights dark. Nothing new starts while it lasts, and what the fight still
holds comes back when the fight resumes.

| Hero | Settles | Comes back after the scene |
| --- | --- | --- |
| Aldric | lights given back at once; `HeroFx` records fade out over 0.25 s of frames and end; the 3D swords dissolve (their cut-out share → 0.99), then are freed; the gold ground rings run out; the blade's glow 0 | the Fang wave's quads, veiled (the wave hits on after the scene); a move resumed runs without its ornaments (a slam lands without crack, star or sigil pulse) |
| Seraphine | lights dark (still hers), glow and highlights off; one-shots fade out over 0.25 s and end | Sanctuary's ring and glyph, the ward rings and stars, a Judgement glyph, a bolt in flight: faded to 0 and back over 0.25 s |
| Brannoc | lights given back at once; his quads fade from the opacity they had over 0.25 s, the spikes sink, the dome dissolves, the one-shots end | the ward rings (fade, and return over 0.25 s); a move resumed runs without its wind-up effects |
| Lyra | lights dark; her quads fade from their opacity, the crystals sink, the frost recedes; lances, drifts, sparks and the star end | the ice shells (the foes stay frozen: the combat's clock stands) |

Checked frame by frame: `party.earth.json` `scene()` (lights dark from the first frame, nothing
brighter or taller from frame to frame, done within 0.25 s + 2 frames — 15 frames measured; it
settles Lyra's look too), `combat.sword.json` `settle`, `skyScene`, `waveScene` (lights dark at
once, effects gone within 0.4 s), `party.holy.json` `sceneMidJudgement`. The foes' own hit flash
does not settle yet (§9.2).

### 10.7 The stacked probe

[`vq_vfx_stack.js`](../../sandbox/vq_vfx_stack.js) with `vq_vfx.stack.json` (Sunhallow at noon,
`pack_smithy`) and `vq_vfx.stack.lair.json` (beside Vorthrax at 17.3, held still): the four heroes
in one fight on a staged pack, every companion AI on, with forced casts timed so the four payoffs
of each volley land on one frame — Judgement + Glacial Tomb + Earthshatter + Skyfall; Judgement +
Blizzard + Earthshatter + Tempest Edge; Judgement + Glacial Tomb + Bulwark + Dragonfang —, then
fillers. Deterministic from the staging on (manual stepping, the foes, companions, player and
clocks reset, the combat seeded, the sky dragons and Vorthrax held): two runs give the same numbers
to ± 0.01. `calibrate()` measures the payoffs' timing again when a hero's timing changes.

**Asserted** (a failure fails the harness): no field light refused (per hero); the lamps + 4 point
lights at every check; held 0 / lit 0 once settled; the quads' peak under 450 of 512; draw calls
≤ 300 every frame; programs after = at load; no story run holding the player; every forced cast
started. **Reported, never asserted**: white ≥ 235 / ≥ 215 in the fight box (§8.3's rule) on the
stacked frames and at each payoff — at the game camera and zoomed to 15 u — per layer (all, the
VFX lights off, the foes' hit flash off, both off); the quads per hero, draw calls, swords /
spikes / crystals, the lights each hero held, each hero's light at the payoff frame.

Measured on master after the merges and the two follow-ups of 2026-10-22 (point lights off a flashing sprite, Lyra's Tomb flash on the hit-frame rule; before them volley 1 read 2.75 % at the game camera and 21.2 % zoomed, the lights' mean share 0.11 points, now 0.08): every hero ≤ 1 field + 1 minor at once, no field
ask refused; quads peak 185 (Sunhallow) and 210 (the lair); draw calls ≤ 168 and 88; programs 79 =
79 and 75 = 75; the heroes' lights at a payoff at noon — Seraphine 3.3, Lyra 3.75 (Tomb; 5.8 before) / 3.82
(Blizzard), Aldric 2.85 (Skyfall), Brannoc 1.64 — and in the lair Aldric's Skyfall 2.1 (× goldK).
White ≥ 235 at the game camera:

| Payoff | All | VFX lights off | Foes' hit flash off | Both off |
| --- | --- | --- | --- | --- |
| Sunhallow noon, volley 1 (Skyfall, Tomb, Judgement, Earthshatter) | 2.61 % | 2.15 | 1.81 | 1.41 |
| Sunhallow noon, volley 2 (Tempest Edge, Blizzard, Judgement, Earthshatter) | 3.06 | 2.94 | 2.13 | 1.98 |
| Sunhallow noon, volley 3 (Dragonfang, Tomb, Judgement, Bulwark) | 2.05 | 1.49 | 1.47 | 1.06 |
| The lair, volley 1 | 0.16 | 0.11 | 0.13 | 0.11 |
| The lair, volley 2 | 0.31 | 0.29 | 0.31 | 0.29 |
| The lair, volley 3 | 0.24 | 0.06 | 0.09 | 0.04 |

Over the stacked frames (≥ 3 lights lit) the mean at Sunhallow was 0.76 % (lights off 0.68, flash
off 0.49, both 0.42; 352 frames) and in the lair 0.15 % (382 frames). Zoomed to 15 u the same
noon payoffs read 16.1–19.0 % (both off 8.9–10.4): there the four looks overlap on one pack, and
the foes' flash and the lights make 40–60 % of the white. There is no master baseline of
this probe (it came after the merges): compare a change against the numbers above, run on the same
tree. The open item it measures is in §9.2.

### 10.8 Linnet, the bellwarden (*The Bells of Evermere*)

The player's third kit (2026-10-22; [COMBAT.md §30.20](../contracts/COMBAT.md#3020-the-bellwarden-kit))
took its look by the same rules, on a new ground: snow, by day and at night. The look is
[`BellwardenFx.js`](../../src/game/combat/BellwardenFx.js) (a `LookStage`, `sys.bell`) with its 3D
bells [`SpectralBells.js`](../../src/engine/fx/SpectralBells.js) ([fx module §9.10](../architecture/modules/fx.md#910-spectralbells)),
a lazy chunk fetched only where `game.playerKit === 'bellwarden'`; the kit's moves, hits and marks
are its module's (`kits/bellwarden.js`), the look only draws them.

- **Gold on snow, cut-out.** Every ring and arc is a cut-out FxQuads quad whose grey runs from a dark
  amber core to a gold edge in one tint: the core reads on white ground, the edge on dark. No
  additive layer, no halo, nothing white-hot — the lit tints stay ≤ 1.3, dimmed after dark and under
  a low sun (`goldK`); her three presets (`BELL_PRESETS`, hdr ≤ 1.3) share pools the warm-up made.
- **Her frames** (eight, generation 3, §4.10) are registered before the atlas is built
  (`registerBellFrames`): painted lazily into an atlas already built they broke `sprite_art`'s 86
  hashes ([KNOWN_ISSUES EVM-19](../ai/KNOWN_ISSUES.md#the-bells-of-evermere)).
- **3D bells** for the Toll and the Carillon (warmed at load: programs at load = after every skill,
  91 on the fixture, 99 on the frozen one), swinging away from the blow that strikes them,
  dissolving crown first.
- **Lights** (§4.8): one field light (the planted bell's glow, or the Carillon's) and at most one
  minor spark (the slam, Peal's burst, the draught); the hit-frame rule; all ≥ 2 u up, none above 6.
- **The scene settle** (§10.6): the bells dissolve and the lights go dark within 0.25 s of frames; a
  bell still standing in the kit takes shape again when the fight resumes.

Checks: `sandbox/bellwarden.json` (the kit and the look, determinism × 4), `bellwarden.frost.json`
(the frozen fixture at 7.5 h and 22.5 h, the cinematic look: the rings, bells and marks read on the
drained ground), `bellwarden.look.json`, `.art.json`, `.cast.json` (96 sheet hashes of the cast's
parts), `.none.json` (Cinderwatch and Emberfall: none of it fetched, no bell frame in the atlas);
queries in [TESTING_AND_VERIFICATION.md §8.2.2](../development/TESTING_AND_VERIFICATION.md#822-the-bells-of-evermere).
Measured on the frozen fixture: the scene pass's minimum 3.38 ms with the Carillon up against 3.34
idle. Not measured: the look in the stacked probe (§10.7 has no Evermere variant).
