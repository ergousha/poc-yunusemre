# FX module: Particles, GodRays, FxQuads and GroundMarkers

> **Purpose.** This is the reference for Luminati's atmosphere effects. `Particles` is a GPU
> particle system: every continuous emitter is one instanced draw call whose particles are
> computed statelessly in the vertex shader from the instance id, a seed and time, and one-shot
> bursts use small GPU-animated ring buffers. It ships 12 presets (dust motes, fireflies, embers,
> smoke, leaves, petals, rain, snow, mist, footstep dust, splash, sparkle). `GodRays` draws soft,
> additive, slowly animated light shafts that follow the sun and fade with night, noon and
> distance. The page covers every parameter, the motion models, blending, fog and culling.
> Combat levels add two opt-in batches ([COMBAT.md §11](../../contracts/COMBAT.md)): `FxQuads`,
> one instanced draw call of atlas quads (slashes, hit stars, projectiles, pickups), and
> `GroundMarkers`, one instanced draw call of terrain-draped telegraph decals, plus nine combat
> burst presets that add a single burst pool (§9). *Vanquish the Evil Dragon*'s packages add 91
> presets in eight modules under `fx/presets/` — 88 combat bursts that share the combat pools, three
> smoke emitters for the burning village (§9.4) — and its heroes' looks five pieces of 3D effect
> geometry, each made only where its hero can fight: `IceCrystals` and `GroundFrost` (the ice mage,
> §9.5, §9.6), `SpectralBlades` (the swordmaster, §9.7), `RockSpikes` and `WardDome` (the
> greatshield, §9.8, §9.9). *The Bells of Evermere* (2026-10-22) adds four preset modules registered
> by its lazy enemy pack (29 bursts on warmed pools, §9.4), the ground-marker styles a pack can add
> (§9.2) and `SpectralBells`, the bellwarden's 3D bells (§9.10); `FxQuads` did not change.
>
> **Audience:** gameplay and VFX programmers, level designers placing particle areas, and AI agents.
>
> **Source of truth:** [`src/engine/fx/Particles.js`](../../../src/engine/fx/Particles.js),
> [`src/engine/fx/GodRays.js`](../../../src/engine/fx/GodRays.js),
> [`src/engine/fx/FxQuads.js`](../../../src/engine/fx/FxQuads.js),
> [`src/engine/fx/GroundMarkers.js`](../../../src/engine/fx/GroundMarkers.js),
> [`src/engine/fx/IceCrystals.js`](../../../src/engine/fx/IceCrystals.js),
> [`src/engine/fx/GroundFrost.js`](../../../src/engine/fx/GroundFrost.js),
> [`src/engine/fx/SpectralBlades.js`](../../../src/engine/fx/SpectralBlades.js),
> [`src/engine/fx/RockSpikes.js`](../../../src/engine/fx/RockSpikes.js),
> [`src/engine/fx/WardDome.js`](../../../src/engine/fx/WardDome.js),
> [`src/engine/fx/SpectralBells.js`](../../../src/engine/fx/SpectralBells.js),
> [`src/engine/fx/presets/*.js`](../../../src/engine/fx/presets/).
> Contract: [ARCHITECTURE.md §4.5](../../../ARCHITECTURE.md).
>
> **Related:** [render.md](render.md) (`globalUniforms`, bloom threshold, DOF and depth) ·
> [lighting.md](lighting.md) (writes `uNight`, `uSunDirection`, `uSunColor`) ·
> [LEVEL_FORMAT.md](../../specs/LEVEL_FORMAT.md) / [OBJECT_CATALOG.md](../../specs/OBJECT_CATALOG.md)
> (`emitter` objects, `environment.godRayAreas`) · [GAME.md](../GAME.md) (Weather, World wiring)

---

## 1. At a glance

```js
import * as THREE from 'three';
import { Particles, GodRays } from './engine/index.js';

const particles = new Particles(engine.scene);          // adds particles.object (a Group)
const embers = particles.createEmitter({ preset: 'embers', position: new THREE.Vector3(20, 1.5, 18) });
const rain = particles.createEmitter({ preset: 'rain', intensity: 0 });   // follows the camera
particles.burst('footstep', player.position, 4);         // pass a small count yourself

const godRays = new GodRays({ gain: 0.2 });
engine.scene.add(godRays.object);
godRays.populate({ minX: 0, maxX: 40, minZ: 0, maxZ: 30, y: 0 }, 5);

// per frame (after the camera moved):
particles.update(dt, engine.camera);
godRays.update(dt);
rain.intensity = 0.8;                                    // fade weather in and out
```

**Sandboxes:**

- [`sandbox/sprite_runtime.html`](../../../sandbox/sprite_runtime.html): every particle preset
  in a meadow. `window.__sb.particles`, `emitters`, `weather(…)`, `setNight(n)`,
  `testEmitterToggles()`.
- [`sandbox/lighting.html`](../../../sandbox/lighting.html) (`?t=hours`, `?speed=`, `?view=`):
  god rays across the 24 h cycle, `window.__lighting.godRays` / `.shafts`.
- [`sandbox/lighting_engine.html`](../../../sandbox/lighting_engine.html): god rays through the
  real PostFX pipeline.

- [`sandbox/combat_fx.html`](../../../sandbox/combat_fx.html) (`?view=overview|gallery|galleryNear|stepped|steppedYaw|steppedYawL|quads|probe|probeYaw|bursts`, `&t=<hour>`):
  the combat batches on the real pipeline (TileMap, LightingSystem at golden hour, PostFX with the
  game's tuning). Every FxQuads mode (plus an orientation probe atlas), every marker shape × style
  through progress on five ground types and draped on stepped terrain, a deliberately slow height
  bake (sliced, still res 4), the nine combat bursts (a second row shows the boss-death bursts
  before / after), the combat audio and input checks. `window.__cfx`: `setView`, `setTime`, `setProgress(p | null)`,
  `fireBursts()`, `step(n)` / `play()` (deterministic frames), `runChecks()`, `renderTrack()`.

```bash
npm run check -- --page=sandbox/sprite_runtime.html --query= --out=sprite_runtime --script=sandbox/sprite_runtime.actions.json
npm run check -- --page=sandbox/lighting.html --query= --out=lighting --script=sandbox/lighting.actions.json
npm run check -- --page=sandbox/combat_fx.html --query= --out=cfx --fps=0 --script=sandbox/combat_fx.actions.json
```

---

## 2. Particles API

### 2.1 `Particles`

| Member | Description |
| --- | --- |
| `new Particles(scene)` | Creates `object` (a `Group` named `Particles`) and adds it to `scene` if given. **The group must keep an identity transform**, because world positions are computed in the shader. |
| `createEmitter(config)` → `Emitter` | A continuous emitter (one draw call). See §2.2. |
| `burst(preset, position, count = 12, overrides = {})` | One-shot particles from any preset. `count` is clamped to the pool capacity of 512. It keeps the contract default of 12 rather than the preset's own `count`, so pass small counts yourself (the demo uses 4 for running dust). |
| `update(dt, camera?)` | Per frame: moves `followCamera` emitters, refreshes culling spheres, and hides burst pools whose particles are all dead. Call it after the camera moved. |
| `burstPools()` → `BurstPool[]` | The burst pools created so far, in creation order (a copy; opaque handles for `releaseBurstPools`). |
| `releaseBurstPools(pools)` | Disposes those pools: meshes out of the group, geometry and material freed (a program no other material uses goes with them), the cached configs that pointed at them forgotten — the next burst of such a preset creates its pool anew. The combat system releases the pools its warm-up made when it is disposed (a campaign's next, peaceful level keeps its own program count: KNOWN_ISSUES CMP-05). |
| `emitters` | Live array of emitters. |
| `dispose()` | Disposes every emitter, pool and internal texture, and removes the group. |

### 2.2 `createEmitter(config)`

| Config key | Meaning |
| --- | --- |
| `preset` | **Required.** One of the own keys of `PARTICLE_PRESETS` (anything else, an `Object.prototype` name such as `"constructor"` included, throws `Particles: unknown preset "…"`; the game catches it per particle area and warns). |
| `position` | `Vector3`, `[x, y, z]` or `{x, y, z}`. For **point** emitters it is the spawn centre. For an **area** preset given only a `position` (and not `precip`), the box sits on the point: its bottom is at `position.y`. |
| `bounds` | `{ center, size }` (Vectors or arrays) for an explicit area box. It may also be a size array `[x, y, z]` (the preset parameter), which is how the demo's weather sizes rain (`bounds: [44, 16, 44]`). Giving `bounds` makes the emitter an area emitter. |
| `count` | Particle count (instances). |
| `rate` | Particles per second instead of `count`: `count = ceil(rate × mean life)`. Not used for `precip`. |
| `color` | A single colour (clears the preset's `colorEnd` and palette), or a `[start, end]` pair. |
| `size` | Number or `[min, max]` in world units. |
| `followCamera` | Re-centre the box every frame (in `particles.update`) on the point where the camera's view ray meets the box's base height, with the distance clamped to 2–120. When the camera does not look down (view-ray y ≥ −0.05) it uses `followDistance` (20) instead. Rain and snow default to `true`. |
| `intensity`, `enabled` | Initial values (see §2.3). |
| `seed` | Per-emitter seed. The default is deterministic in creation order: `(hashString(preset) + n·7919) % 1000003`, where `n` counts the emitters this `Particles` has created. |
| `map`, `variants` | Custom texture with `variants` frames laid out horizontally, replacing the built-in one. |
| any preset key | Overrides (§3.2). |

For the type check, `preset` is `keyof typeof PARTICLE_PRESETS` and the overrides are the keys of
the module's `DEFAULTS` table: a misspelt preset or parameter, or a wrongly typed value, fails
`npm run typecheck` at a direct call. A config built elsewhere and passed in widens to plain strings —
type it where it is built. `burst(preset, …)` takes a plain string (unchecked).

### 2.3 `Emitter` (the returned handle; also exported)

| Member | Description |
| --- | --- |
| `object` | `THREE.Mesh` with an `InstancedBufferGeometry` (one draw). `renderOrder = RENDER_ORDER.PARTICLES` (+2 for additive). |
| `position` | `Vector3`, the origin or area centre. **Mutating it moves the emitter live.** The demo keeps the dust area centred on the camera focus this way. |
| `enabled` | Visibility toggle; the object stays in the scene. |
| `intensity` | 0..1 multiplier. It scales the live count (`instanceCount = ceil(count × min(1, intensity))`, plus a per-particle gate) and fades alpha in over the lowest third. Values above 1 behave like 1. Weather fades rain and snow with it. |
| `config`, `preset`, `count`, `mode` (`'area' \| 'point'`), `boxSize`, `followCamera`, `followDistance`, `followBaseY`, `uniforms` | Resolved state. |
| `dispose()` | Removes and frees the emitter and unregisters it from `particles.emitters`. |

---

## 3. Presets and parameters

### 3.1 `PARTICLE_PRESETS`

| Preset | Mode · motion | Texture · blending | Count | Life (s) | Size (u) | Look |
| --- | --- | --- | --- | --- | --- | --- |
| `dust` | area · drift | glow · additive | 90 | 5–10 | 0.06–0.12 | Warm motes `#ffe0a0` ×2.4 HDR that twinkle and glint in the sun. Dimmed 85 % at night. Box 14×4×14. |
| `fireflies` | area · drift | glow · additive | 36 | 8–14 | 0.2–0.3 | Green → gold (`#b6ff3c` → `#ffd23c`) ×2.4 that blink. **Night only.** Box 10×2.2×10. |
| `embers` | point · emit | square · additive | 34 | 0.9–2.2 | 0.07–0.11 → ×0.35 | Buoyant sparks (rise 1.5 u/s, gravity +0.5, drag 0.7) `#ff8a2a` → `#ff3a12` ×2.4. |
| `smoke` | point · emit | smoke · normal | 22 | 3.5–6 | 0.45–0.7 → ×4.2 | Soft grey puffs rising 0.8 u/s, spinning, lit, alpha 0.5. |
| `leaves` | area · fall | leaf · cutout | 24 | box / fall speed | 0.46–0.54 | Four-colour autumn palette, tumbling, lit, wind 0.45. Box 10×6×10. |
| `petals` | area · fall | petal · cutout | 40 | box / fall speed | 0.3–0.36 | Pink palette, tumbling, wind 0.8. Box 10×5×10. |
| `rain` | area · precip | streak · normal | 1600 | — | 0.035–0.05, aspect 12 | Follows the camera. Falls 15 u/s as velocity-aligned streaks, wind 0.9, lit 0.6. Box 36×16×36. |
| `snow` | area · precip | snow · normal | 1100 | — | 0.08–0.13 | Follows the camera. Falls 1 u/s with turbulence and spin, lit 0.75. Box 34×14×34. |
| `mist` | point · emit | smoke · normal | 34 | 1.6–3.0 | 0.6–0.9 → ×3.2 | Waterfall spray (spawn box 2×0.3×0.4), alpha 0.28. |
| `footstep` | burst · emit | smoke · normal | 8 | 0.35–0.65 | 0.14–0.22 → ×2.2 | Dust puff, drag 5, outward 0.5–1.1 u/s. |
| `splash` | burst · emit | square · normal | 16 | 0.45–0.8 | 0.07–0.12 | Ballistic droplets (gravity −9.8, up 2.2–4.2 u/s). Life ends back at spawn height. |
| `sparkle` | burst · emit | star · additive | 10 | 0.45–1.0 | 0.28–0.5 | `#fff6d0` ×6 HDR glints that pulse in size. Box 4×1×4. |
| `hitSpark`, `emberBurst`, `deathPoof`, `gooPoof`, `healGlow`, `magicBurst`, `victoryEmbers`, `victorySparkle`, `levelSparkle` | burst · emit | see §9.3 | — | — | — | Combat bursts (combat levels only; not in `EMITTER_PRESETS`). |
| `smokeDark`, `smokeWisp`, `bonfireSmoke` | point · emit | smoke · normal, lit | 40 / 12 / 26 | 7–11 / 3.5–6 / 4–7 | 0.9–1.3 → ×7 / 0.18–0.3 → ×4 / 0.5–0.8 → ×4.8 | The set pieces' smoke (§9.4): a soot-black column greying as it climbs, a thin pale wisp, the bonfire's lighter lit smoke. Made from a `fire`'s or a burning house's emitter descriptor; not in `EMITTER_PRESETS`. |
| `hero*`, `party*`, `dragon*`, `brute*`, `swarm*` (78) | burst · emit | an existing combat pool's (§9.4) | — | — | — | The dragon campaign's combat bursts (combat levels only). |

Levels can place `emitter` objects with the presets in `EMITTER_PRESETS`
(`fireflies, leaves, petals, dust, embers, smoke, mist, sparkle, snow, rain`) from
[`src/engine/level/ObjectCatalog.js`](../../../src/engine/level/ObjectCatalog.js). Props return
`emitters` (chimney smoke, campfire embers and smoke) that the game passes to `createEmitter`.
`World._createEmitter` applies a lighter `SMOKE` override (alpha 0.2, smaller puffs) to every
`smoke` emitter.

**Package presets, registered at run time.** `registerPresets(presets)` (additive; a name already
there throws unless it is the same preset object, so registering again is harmless) adds presets
to `PARTICLE_PRESETS` from the chunk that uses them: the combat packages' of Vanquish the Evil
Dragon (`fx/presets/{hero,party,dragon,brutes,swarm}.js`, through `fx/presets/combat.js`
`registerCombatPresets`) are registered by `CombatSystem.load` before its warm-up primes them, and
are in `COMBAT_PURE`; the siege's (`fx/presets/siege.js`: `smokeDark`, `smokeWisp`,
`bonfireSmoke`) by the set-piece kit (`world/SetPieceKit.js`). A peaceful level without set pieces
never holds their names. A page that bursts a package's preset without the game (e.g.
`sandbox/enemy_ai.js`) registers them itself.

### 3.2 Parameter reference (overridable per emitter or burst)

Defaults (`DEFAULTS`) apply wherever a preset doesn't set a key.

| Key | Default | Meaning |
| --- | --- | --- |
| `mode` | `'point'` | `'area' \| 'point' \| 'burst'`, the default spawn shape. |
| `motion` | `'emit'` | `'drift' \| 'emit' \| 'fall' \| 'precip'`. Bursts always use `emit`. |
| `texture` | `'glow'` | `'glow' \| 'square' \| 'leaf' \| 'petal' \| 'smoke' \| 'star' \| 'snow' \| 'streak'`. `streak` is procedural in the shader. |
| `blending` | `'additive'` | `'additive' \| 'normal' \| 'cutout'` (§4.2). |
| `count` | `32` | |
| `life` | `[1, 2]` | Seconds, `[min, max]`. |
| `size`, `sizeEnd` | `[0.1, 0.1]`, `1` | World units, and the multiplier at the end of life. |
| `aspect`, `streak` | `1`, `0` | Height/width, and motion-blur seconds for streaks. |
| `velocity`, `velocityVariance` | `[0,0,0]`, `[0,0,0]` | Initial velocity ± variance. |
| `radial` | `0` | Outward XZ speed for emit. |
| `gravity` | `0` | **+ = up** (buoyancy). |
| `drag` | `0` | 1/s (closed-form exponential). |
| `windInfluence` | `0` | Multiplies `uWind × uWindStrength`. |
| `turbulence` | `[0, 1]` | `[amplitude, frequency]`. |
| `spin`, `tumble` | `[0, 0]`, `0` | rad/s, and 0..1 card flip. |
| `color`, `colorEnd`, `colors` | `'#ffffff'`, `null`, `null` | Start and end colour, or a palette of up to 4. Any `THREE.Color` input; a name three.js would resolve through `Object.prototype` (`"constructor"`, `"__proto__"`, which gave black) acts like any unknown name — white — with a warning (`ownColor`, KNOWN_ISSUES LVL-19). |
| `hdr` | `1` | Colour multiplier (> 1 blooms). |
| `alpha`, `fade` | `1`, `[0.1, 0.3]` | Fade-in and fade-out as fractions of life. |
| `twinkle`, `blink`, `pulse` | `0` | Sparkle peaks, firefly on/off, and size `sin(πt)`. |
| `nightVisibility` | `0` | `1` = visible only at night (`uNight` 0.3 → 0.85). `−k` = dims by k at night. |
| `lit` | `0` | 0..1. Tints by `uSunColor × 0.75 +` an ambient that darkens at night. |
| `bounds`, `spawnSize` | `[6, 3, 6]`, `[0.2, 0.2, 0.2]` | Area box, and the spawn box for point and burst. |
| `followCamera`, `followDistance` | `false`, `20` | |
| `burstSpeed`, `burstUp` | `[0.5, 1.5]`, `[0.5, 1.5]` | Burst outward (XZ) and upward speed ranges. |
| `ballistic` | `false` | Burst life is capped at the time to fall back to spawn height. |
| `map`, `variants` | `null`, `1` | Custom texture. |

---

## 4. Internals

### 4.1 Motion models (vertex shader, closed form)

Continuous particle `id` gets hash values `s = hash(id, seed)`. Its life cycle is phase-shifted
by `s.z × life`. Each cycle index re-hashes the spawn point, so particles respawn in new places
with no CPU state.

| Motion | Position |
| --- | --- |
| `drift` | `spawn + (velocity ± variance + wind·windInfluence)·age + wobble`. The wobble is three sine terms of `turbulence`. |
| `emit` | `spawn + v0·E + g/k·(age − E)` with `E = (1 − e^(−k·age))/k`, `k = drag`, `g = (0, gravity, 0) + wind·windInfluence`. `v0` includes the radial term. Turbulence grows with t. |
| `fall` | Spawns at the top of the box and falls at `\|velocity.y\| ± variance`. Life = box height / fall speed. Wind drift plus a sinusoidal sway. `tumble` flips the card, and the back side is darkened ×0.78. |
| `precip` | A position `mod` the box (a wrapped volume) moving with velocity plus wind. Soft fades near the box faces. Rain streaks align with the view-space velocity (length = `size·aspect + \|v\|·streak`). |

Bursts write `{origin + birth time, velocity + life, size/end/rotation/spin, colour + alpha,
gravity/drag/wind/seed}` records into a 512-slot ring buffer per **material state** (a
`BurstPool`, one draw call, `renderOrder = PARTICLES + 1`, or `+ 3` when additive). Only the changed range is uploaded, and the GPU animates the records
with the `emit` closed form. The pool key includes the texture or map, variants, blending, lit,
pulse, tumble, aspect, streak, fade, twinkle, blink and nightVisibility. Override-free bursts
reuse a cached resolved config, so footsteps allocate nothing.

### 4.2 Blending, depth and fog

| Blending | GL state | Fog | Used by |
| --- | --- | --- | --- |
| `additive` | `AdditiveBlending`, no depth write, HDR colours | colour × (1 − fog) (fades out) | dust, fireflies, embers, sparkle |
| `normal` | `NormalBlending`, no depth write | mixes toward the fog colour | smoke, mist, rain, snow, footstep, splash |
| `cutout` | alpha test 0.5, **depth write**, dithered (4×4 Bayer) fades | mixes toward the fog colour | leaves, petals: they sort correctly and give DOF real depth. Pass `blending: 'normal'` to override. |

- Fog depth comes from three's standard `#include <fog_vertex>`, so a game that patches that
  chunk fogs particles the same way as every other material. The demo's
  `installFogStart` ([`src/game/AtmosphereFog.js`](../../../src/game/AtmosphereFog.js)) starts
  the fog a few units in front of the camera, at `globalUniforms.uFogStart`, which the particle
  uniforms reference (as do GodRays, FxQuads and GroundMarkers).
- Glow HDR values are tuned so the colour survives ACES and still crosses the demo's bloom
  threshold.
- Dead or hidden particles are culled in the vertex shader (moved outside the clip volume).

### 4.3 Culling

Each emitter's bounding sphere is its box plus an estimate of travel (velocity, gravity and wind
over a lifetime) plus the maximum size. It is recomputed when the global wind strength changes by
more than 2 %, because rain and snow blow 2–5× harder in storms. `followCamera` emitters are
never frustum-culled. Burst pools aren't culled; they are hidden once their last particle has
died.

### 4.4 Built-in textures

Built lazily per kind and shared by all emitters:

- `glow`: a 32² soft Gaussian halo plus a hot core, linear mag, mipmapped.
- `square` and `snow`: 2 variants of 4 px each.
- `star`: 2 variants of 9 px.
- `leaf` and `petal`: 4 variants in 8 px cells.
- `smoke`: 4 variants of 32², with alpha quantised into 5 dithered steps (painterly pixel puffs).

---

## 5. GodRays

### 5.1 API

```js
new GodRays({ steepness = 0.45, color = 0xfff1d8, nightStrength = 0, nearFade = [5, 13],
              fadeHeight = 2.2, gain = 0.28, horizonFade = [0.19, 0.27] } = {})
```

| Option | Meaning |
| --- | --- |
| `steepness` | 0 = beams follow the true light elevation, 1 = vertical. It keeps the slanted diagonal of Square Enix's HD-2D games when the sun is low. |
| `color` | Tint multiplied with `uSunColor`. |
| `nightStrength` | Fraction kept at full night (0 = no moonbeams). |
| `nearFade` | Camera distance range over which shafts fade in, so they vanish when the camera is close. |
| `fadeHeight` | Height above the shaft base over which it fades toward the ground. |
| `gain` | Overall brightness. The demo and editor use **0.2**. |
| `horizonFade` | sin(light elevation) range over which beams fade out at sunset and sunrise. LightingSystem soft-clamps the light at about 10°. |

| Member | Description |
| --- | --- |
| `object` | `Group`. Add it to the scene. |
| `addShaft({ position, direction?, length = 14, width = 3, intensity = 1, color?, topWidth = 0.7, seed? })` → `{ mesh, intensity (get/set), dispose() }` | `position` is where the shaft meets the ground. Without a `direction` the shaft follows the live `uSunDirection` (exact azimuth, elevation steepened). With one, it uses that fixed sky-to-ground direction. |
| `populate(bounds, count, seed = 7)` → handles | Deterministic jittered grid over `{ minX, maxX, minZ, maxZ, y? }`. Each shaft gets length 11–17, width 1.4–3.4, intensity 0.55–1.0 and topWidth 0.55–0.85. |
| `shafts` | Live array of handles. |
| `intensity` | get/set global multiplier. The demo's Weather drives it from weather and time of day. |
| `steepness` | get/set. |
| `update(dt)` | Advances the shafts' **own** clock (not `globalUniforms.uTime`). Without it the streaks freeze. Engine-system compatible. |
| `dispose()` | Disposes all shafts and removes the group. |

### 5.2 How a shaft is drawn

- **Geometry:** one shared (ref-counted) `PlaneGeometry(1, 1, 1, 6)`. The vertex shader places
  it along the light direction from the mesh's world position and turns its broad side to the
  camera (`side = cross(toLight, view)`), with the width tapering by `topWidth`. It is never seen
  edge-on as a hard plane.
- **Fragment:** the brightness is a product of these factors:
  - a Gaussian-like profile across the width;
  - a fade at the top, and a fade toward the ground by world height;
  - slowly scrolling noise streaks along the beam, and a gentle "breathing";
  - fades when looking straight down the axis and near the camera;
  - a low-sun factor: full below sin(el) 0.3 and 40 % above 0.8, times the horizon fade;
  - `mix(nightStrength, 1, 1 − uNight)`, then fog.

  The colour is a 72 %-saturated `uSunColor` × tint × gain.
- **Blending:** truly additive into PostFX's linear HDR target. When drawing straight to the
  canvas (PostFX disabled) it switches in `onBeforeRender` to screen blending (`One,
  OneMinusSrcColor`), otherwise shafts would be 3–10× too bright. Blending isn't part of the
  program key, so switching never recompiles.
- **Culling:** a custom `mesh.intersectsFrustum` tests a sphere around the base with radius
  `length + width/2 + 0.1`, valid for any sun direction. A shaft out of view costs no draw call
  (Starfall Vale's 22 shafts: −10 to −15 draws per view).
- `depthWrite: false`, `fog: true`, `renderOrder = RENDER_ORDER.GODRAYS`. Being additive with no
  depth, shafts take the DOF blur of what is behind them.

The demo's World populates shafts over `environment.godRayAreas` (count clamped to 12 per area),
or over an automatic area covering the walkable ground; `environment.godRays: false` disables
them. See [LEVEL_FORMAT.md](../../specs/LEVEL_FORMAT.md).

---

## 6. Extension points

- **A feature's presets:** a module under `fx/presets/` exporting `PRESETS`, spread into
  `PARTICLE_PRESETS` in `Particles.js`; prefix the names (a repeated name throws). A burst should
  copy an existing combat pool's pool-key fields (§9.4), or it adds a pool and a program.
- **A new preset:** add an entry to `PARTICLE_PRESETS` (additive; its name is typed from the
  table). To place it in levels, add it to `EMITTER_PRESETS` in `ObjectCatalog.js`, which drives the
  editor's preset dropdown. A new **parameter** also needs a default in `DEFAULTS` (the type of the
  overrides).
- **A custom look:** `createEmitter({ preset: 'dust', map: myTexture, variants: 4, color: '#9fd8ff' })`.
- **A new motion or texture kind** needs shader work in `PARTICLE_VERTEX` (a `MOTION_*` define)
  or in `buildParticleTexture`.

## 7. Gotchas

- **Warm the burst pools at load.** Each new pool (material state) compiles a program the first
  time it is used, which is a 100–300 ms hitch on big levels. The demo primes `splash`, `sparkle`
  and `footstep` with one particle far below the world before its load-time compile, and creates
  rain and snow at `intensity: 0` from the start.
- **Keep `particles.object` untransformed** and call `particles.update(dt, camera)` every frame.
- **No depth sorting** within one normal-blended emitter, no soft-particle fade (smoke meets the
  ground with a hard edge) and no terrain collision (rain and leaves pass through the ground and
  fade out).
- **`lit` means sun and ambient only.** Point lights don't light leaves or smoke, so leaves near
  lanterns stay dark at night.
- **float32 time:** motion multiplies velocity by `uTime`. After many hours of uptime rain and
  dust positions start to quantise visibly (cosmetic only).
- **Big levels** switch off the level's `emitter` areas and every prop emitter (chimney and
  campfire smoke, embers, waterfall mist) whose box is more than 34 units from the camera focus,
  through `Emitter.enabled` (`World._cullParticles`, `BIG_LEVEL_BATCHING.particleCull` in
  [`src/game/World.js`](../../../src/game/World.js)). The ambient dust area (which the game moves
  with the camera focus) and the rain and snow emitters are never culled.
- **GodRays run on their own clock.** Pausing the Engine's `timeScale` doesn't pause them unless
  you scale the `dt` you pass to `update`.

## 8. History and decisions

- **Phase 1:** `Particles` came from the sprite-runtime builder and `GodRays` from the lighting
  builder.
  - *Particle audit fixes:*
    - The twinkle `pow()` is guarded against negative bases. A GPU `sin()` overshoot produced
      NaN, which spread through bloom as black and white blocks.
    - Zero-size precip boxes are guarded.
    - The burst-pool key now covers every uniform the burst shader reads.
    - Array positions and centres are accepted.
    - `embers` changed from `#ffb347`×3 to `#ff8a2a`×2.4. The old value tone-mapped to
      near-white under ACES at night exposure.
  - *GodRays audit fix:* screen blending when drawing straight to the canvas (shafts were
    3–10× too bright with PostFX disabled).
- **Phase 2 (Emberfall review):** particles wrote `vFogDepth` themselves and bypassed the demo's
  fog-start patch, so leaves 25–30 units away were ~60 % fogged and looked like pale flakes.
  They now use three's `fog_vertex` chunk.
- **Phase 4 (Starfall Vale):**
  - Emitter culling radii follow the wind.
  - GodRays got sphere frustum culling (−10 to −15 draw calls per view on Starfall Vale).
  - The game culls distant particle areas and smoke (34 units) and primes the burst pools
    before the load-time compile, removing a 100–300 ms first-waterfall hitch.
- **Combat (fx-audio-input package, COMBAT.md §11):** `FxQuads`, `GroundMarkers` (draped over a
  baked height texture) and the six combat burst presets (one new pool). All opt-in; peaceful
  levels keep their programs, pools and burst RNG sequence.
- **Combat known-issues pass (2026-09-28):** the height bake runs in ≤ 6 ms slices and never drops
  to half resolution (COMBAT-09); three dim burst presets for the boss's death and the level-up
  share the existing pools (COMBAT-16); the magma fill became a cellular crust that reads at game
  zoom, by day and by night (COMBAT-16).
- **Vanquish the Evil Dragon (2026-10-15, [DRAGON_CAMPAIGN.md](../../contracts/DRAGON_CAMPAIGN.md)
  §8):** the preset registry was split so that six packages could each own a module
  (`fx/presets/*.js`, §9.4); `Particles.js` itself only gained the merge. The 78 bursts share the
  combat pools (no pool or program more on a combat level), the three smoke presets are ordinary
  emitters. `FxQuads` and `GroundMarkers` did not change; the game's quad batch grew to 512 and its
  atlas to 1024² (§9.1).
- **The ice mage's look (2026-10-19, [COMBAT.md §28 A13](../../contracts/COMBAT.md#28-party-allies)):**
  `FxQuads` gained `soft` and the opt-in halo (§9.1; every existing effect draws as before — the
  atlas's new frames pack after the old ones, which keep their cells: pixel.md §5.6), and two
  combat-only pieces came: `IceCrystals` (§9.5) and `GroundFrost` (§9.6), made — with the halo —
  only on a level where an ice mage can fight.
- **The other heroes' looks (2026-10-21 / 22, [COMBAT.md §28 A14–A16](../../contracts/COMBAT.md#28-party-allies),
  §29.3):** the halo got one shared strength (`HALO_STRENGTH`, 0.7) for every look that enables
  it; three more combat-only 3D pieces came — `SpectralBlades` (§9.7), `RockSpikes` (§9.8) and
  `WardDome` (§9.9), each with its own programs, made only where its hero can fight —; the
  cleric's and the greatshield's presets moved into `holy.js` and `earth.js` (their old `party*`
  bursts were removed: six presets; the pools stay), and `hero.js` was retuned to the swordmaster's
  palette with an eighth preset. Ice's modules were not touched; the new ones share no program key
  with them.
- **The Bells of Evermere (2026-10-22, [COMBAT.md §30](../../contracts/COMBAT.md#30-the-bells-of-evermere),
  [EVERMERE_CAMPAIGN.md](../../contracts/EVERMERE_CAMPAIGN.md) §6.4–§6.7):** a campaign's enemy pack
  is a lazy chunk, so its presets and marker styles could not be static entries: `presets/combat.js`
  gained `registerPackPresets` and `GroundMarkers.js` `registerMarkerStyles` (the shader spliced
  before its batch is made, its source byte for byte without a pack). The four foes keep the warm
  `enemy` telegraph on snow (the brief's warm-telegraph rule); Rimehart and the Mawkin use `frost`
  and `crack`, the King's Rime Lane `crack`, the core's ice gate the `frost` outline, and Old
  Gullet a warm style of its own on the pale bay ice (`gulletWarm`, D15; its tentacles' slam lanes
  `crack`). `SpectralBells` (§9.10)
  is the bellwarden's, built on `SpectralBlades`' shape and look; `FxQuads` did not change.

---

## 9. Combat batches and presets (combat levels only)

> How to use these batches well — the cut-out rule, glow, spell lights, staging, the measured
> pitfalls and a checklist: [design/COMBAT_VFX.md](../../design/COMBAT_VFX.md).

Built by combat-core at load on combat levels ([COMBAT.md §11](../../contracts/COMBAT.md), §19
warm-up); peaceful levels never create them, so their programs and draw calls are unchanged. Both
are one `THREE.InstancedMesh` with dense handle packing: `alloc()` hands out a handle (−1 when
full), `set(h, p)` rewrites that instance (the caller reuses `p`, nothing is allocated), `free(h)`
moves the last live instance into the hole, `clear()` frees all, and `update()` once per frame
uploads the dirty slot range and sets `object.count` and `object.visible = count > 0`. The upload
range is one reusable `{ start, count }` object per attribute pushed into `attribute.updateRanges`
and widened while it waits for the next draw (`addUpdateRange` would allocate one per call);
`GroundMarkers` does the same. The objects keep an identity transform (instance data is in world
space), are not frustum-culled and cast no shadows. The parameter records are typed — `FxQuadParams`
(`FxQuads.js`) and `GroundMarkerSpec` (`GroundMarkers.js`: COMBAT.md's `MarkerSpec` plus `flash`,
everything but `shape` defaulted) — with `mode`, `shape` and `style` as plain strings, because an
unknown value is handled at run time (a billboard; a hidden marker with a warning) and the engine
must not import the combat types.

### 9.1 `FxQuads` ([`FxQuads.js`](../../../src/engine/fx/FxQuads.js))

```js
const quads = new FxQuads({ atlas: createFxAtlas(), capacity: 256, name: 'fx:quads' });
scene.add(quads.object);
const h = quads.alloc();
quads.set(h, { x, y, z, frame: 'slash', index: 2, scale: 1, rot: 0, mode: 'flat', dirX: 0, dirZ: -1,
               r: 3.0, g: 3.0, b: 2.6, a: 1, flipX: false });
quads.update();   // once per frame
```

| Field | Meaning |
| --- | --- |
| `frame`, `index` | Atlas frame name and animation frame (wraps modulo the frame count). An unknown frame hides the quad and warns once per name. |
| `scale` | World size = frame pixels / 16 × `scale` (1 texel = 1/16 u, like every sprite). |
| `mode` | `'billboard'`: upright, turned to the camera yaw (`globalUniforms.uCameraYaw`, like the cylindrical Sprite3D). `'flat'`: horizontal at `y`, **+V (texture up) along (`dirX`, `dirZ`)** and +U (texture right) along (−`dirZ`, `dirX`), so seen from above the frame is never mirrored. `'screen'`: faces the camera fully. |
| `rot` | In-plane rotation (rad, counter-clockwise seen from the front / from above). A frame drawn pointing right (+U), such as the arrow, flies along (`dirX`, `dirZ`) with `rot = π/2`. |
| `flipX` | Mirrors the texture along U (a back-hand slash). Additive to COMBAT.md §11.1. |
| `r, g, b` | Linear HDR tint: colour = texel × (r, g, b); a max channel above ~1.4 blooms (threshold 1.05). |
| `a` | < 1 dissolves the quad with a 4 × 4 Bayer threshold **in atlas-texel space** (art-sized pixels). |
| `soft` | 0 … 1 (default 0: as before): a radial dither falloff — the quad's own radius r (0 at its centre, 1 at an edge's middle, frame-local) keeps the density 1 − smoothstep(1 − soft, 1, r), multiplied into `a` before the same Bayer test; nothing past r = 1 once soft > 0. Still cut-out and depth-writing (mist banks, a glow disc, a soft rim). |
| `halo` | 0 … 1 (default 0: none): the weight of the additive halo round the quad (only after `enableHalo`, below). |

Rendering: unlit `ShaderMaterial` (`customProgramCacheKey` **`luminati-fxquads-v1`**), alpha test
0.5, opaque and **depth-writing** (sharp in the DOF, sorted by depth), fog like every material,
standard tone-mapping / colour-space chunks (no-ops into PostFX's HDR target). Two batches with
different atlases share the one program. The instance attribute `iMode` is a vec3 (mode, soft,
halo weight; a float until 2026-10-19).

**The halo (opt-in, 2026-10-19).** `enableHalo(strength = 0.7)` adds a second instanced mesh, a
child of `object` sharing its geometry and instance data (`name` + `:halo`, `renderOrder` 1,
`luminati-fxquads-halo-v1`): an additive, depth-tested, non-depth-writing, fogless glow round the
**bright** texels of the quads that ask (`halo` > 0): max tint channel 0.9 → 1.8, × `a`, × the
weight; each fragment of a quad 1.9 × its size averages twelve atlas taps of the frame's shape
(a soft quad's taps weigh by its falloff). A quad with weight 0 is put outside the clip volume in
the halo's vertex shader; the halo mesh is `visible` only while a live quad has a weight (a count
kept by `set` / `free` / `clear`). A later call only sets the strength. Only the heroes' look
stages call it ([COMBAT.md §28 A13–A16](../../contracts/COMBAT.md#28-party-allies), §29.3: the ice
mage's, and since 2026-10-21 the cleric's, the greatshield's and the swordmaster's), each with no
argument — the default is the exported **`HALO_STRENGTH`** (0.7), one strength for all, so it does
not matter which calls first: a batch without it has neither the program nor the draw call, and
every other effect renders exactly as before. Each caller draws one weighted quad at the warm-up so
the program compiles at load.

The game's combat batch holds **512** quads (`QUAD_CAPACITY` in
[`src/game/combat/CombatSystem.js`](../../../src/game/combat/CombatSystem.js); 256 until 2026-10-15,
when a party of four's spells and a dragon's barrage at once outgrew it) on the 1024² atlas
([pixel.md §5.6](pixel.md#56-fx-atlas-createfxatlas)); its `GroundMarkers` keep 48 slots.

### 9.2 `GroundMarkers` ([`GroundMarkers.js`](../../../src/engine/fx/GroundMarkers.js))

```js
const markers = new GroundMarkers({ capacity: 48,
  heightField: { sample: (x, z) => tileMap.getHeight(x, z), minX: 0, minZ: 0, maxX: W, maxZ: D, res: 4 } });
const h = markers.alloc();
markers.set(h, { shape: 'lane', style: 'enemy', x, z, dirX, dirZ, len: 9, width: 1.4, y: 0.03, progress: 0.6, alpha: 1, flash: 0 });
```

- **Draped.** Each instance is one shared 24 × 24-segment grid (1 152 triangles) over the shape's
  bounding rectangle in its (across, along) frame. The vertex shader looks up the height texture
  at every vertex: `y = height(x, z) + spec.y`. The texture is an R16F (HalfFloat) `DataTexture`
  baked from `heightField.sample` at texel centres, always at `res` texels per unit (4; clamp-to-
  edge). The bake runs **in row slices** (KNOWN_ISSUES COMBAT-09, resolved 2026-09-28): up to 6 ms
  in the constructor, then one ≤ 6 ms slice per `setTimeout(0)` task (the pump) plus up to 2 ms per
  `update()`, at least one row per slice; the texture is uploaded once when the last row is done,
  and `object.onBeforeRender` finishes the bake first should the batch be drawn earlier (the game
  never does: the pump ends long before its loading). Read-only members: `heightReady` (the bake is
  done), `heightRes`, `bakeMs` (CPU ms summed over the slices, 0 until done), `bakeSlices`,
  `bakeLongestMs`. Cinderwatch (96 × 120): 384 × 480 texels, ≈ 18 ms in 4 slices, the longest
  ≈ 6 ms; the sandbox's slow 128 × 128 check: 214.6 ms in 36 slices, the longest 6.6 ms, still res 4.
  (Until 2026-09-28 the bake ran in one piece and restarted at `res = 2` when it projected more
  than 40 ms — stairs then lost their tread accuracy.) Without a `heightField` a 1 × 1 zero texture
  is bound (same program) and `spec.y` is the absolute height. Call
  `renderer.initTexture(markers.heightTexture)` in the load-time warm-up (COMBAT.md §19).
- **Texel-centre lookup.** The vertex reads the texel that contains it (not a blend of four): at
  res 4 a texel is exactly one of the four steps of a stair tile, so stair treads, terraces and
  plateaus are exact. A cliff or a riser between two grid vertices would become a steep sliver of
  ≤ one grid cell (a row of sawtooth spikes where a lane crosses a ledge), so the **fragment**
  shader reads the texel under the fragment too and discards the fragment when the interpolated
  height differs from it by more than 0.12 u: a marker shows only where it lies on the ground, and
  a lane across a ledge is a clean step with a gap at the face.
- **Shapes** (`shape`): `circle` (disc `r`), `ring` (annulus `rInner`..`r`), `sector` (apex
  `x, z`, radius `r`, ±`halfAngle` degrees around `dirX, dirZ`), `lane` (from `x, z` along
  the direction, `len` × `width`), `rect` (centre `x, z`, `w` across × `d` along the
  direction, **outline only**).
- **Progress** (0..1) grows the fill from the centre / apex / lane start (a ring from `rInner`
  outward) with a bright 1-texel leading edge; the unfilled rest of the shape shows faintly. At
  `progress` 1 (≥ 0.9995: an instance value of exactly 1 can interpolate to 0.99999994 across a
  triangle) an `enemy` rim turns white (0.95, 0.88, 0.78): the caller keeps it 5 frames, then
  frees it. The white stays below the bloom threshold (luminance 1.05): the first (3, 3, 3) — and,
  on the pixels where the interpolated progress missed 1, the brighter red rim — bloomed the
  phase-3 Shockwave rings (white for their whole life) into a haze over the player.
  **`flash`** (0..1, optional, additive to COMBAT.md §9.5) whitens the rim the same way, for a lane
  or circle that locks before it resolves.
- **Pixel look.** Rims (2 texels; `lock` 1), fills and noise are evaluated at the centre of the
  world-space 1/16 u texel, so every edge is pixel-art-stepped and aligned with the terrain's
  texels at any rotation. Rims pulse on `uTime`.
- **Styles** (linear HDR, normal blending):

  | Style | Look |
  | --- | --- |
  | `enemy` | red-orange rim (2.6, 0.34, 0.12) × (0.85 + 0.25·progress + 0.1·pulse), fill (1.3, 0.13, 0.05) alpha 0.22 → 0.5 with progress (0.12 ahead of the front), white rim at progress 1 |
  | `player` | gold rim (2.2, 1.6, 0.6), fill (1.25, 0.95, 0.35) alpha 0.14 → 0.34 |
  | `lock` | thin gold dashes (1.8, 1.4, 0.5) rotating around the shape, no fill |
  | `barrier` | pulsing outline (1.3, 0.45, 0.15) × 0.7–1.3 with a faint 3-texel inner band (alpha 0.1) |
  | `magma` | a cellular crust (F2 − F1 of a jittered grid of 1.75 cells per unit, in world texels): dark basalt plates ≈ 0.6 u across (0.105, 0.034, 0.018) × 0.8–1.4 alpha 0.95, a dark-red cooling band (0.5, 0.085, 0.02) along glowing cracks (1.3, 0.5, 0.09) × 0.45–1.05 alpha 0.92, one plate in six molten (0.9, 0.2, 0.035) × 0.55–0.95 alpha 0.85; the crack and molten glow follow a slowly flowing noise, the plates stay put; glowing edge (1.5, 0.36, 0.07) × (0.8 + 0.3 · pulse) alpha 0.8 — every colour below luminance 1.05 |

  COMBAT.md §11.2 specified the enemy rim (2.4, 0.55, 0.18) and fill (0.9, 0.2, 0.08) at 0.18 →
  0.42. Under Cinderwatch's golden-hour light those tone-mapped to the same orange-gold as the
  player style and the fill vanished on lit ground, so green / blue were lowered and the fill
  strengthened (and magma likewise); at night all styles glow clearly. The barrier and magma were
  first (2.6, 0.9, 0.3) and (1.6, 0.42, 0.08) × 1.25: above the bloom threshold, the closed arena's
  outline lifted the whole frame's luminance by ~30 % and a pool under the player washed it out.
  The magma's smooth noise fill ((1.0, 0.27, 0.05) × 0.55–0.9 alpha 0.5 with a rare dark crust) then
  read as a flat orange disc at game zoom; since 2026-09-28 (COMBAT-16) it is the crust above, whose
  warm plate floor and 0.95 alpha keep it from reading as cold purple-grey stone at night.
- **Styles a pack adds** (2026-10-22, [COMBAT.md §30](../../contracts/COMBAT.md#30-the-bells-of-evermere)).
  `registerMarkerStyles(ids, glsl)` adds style names → ids (5 and up; a name or id taken throws, the
  same names and ids again change nothing) and their fragment branches — `} else if ( style == <id> )
  { … }` each, written against the shader's locals (`shape`, `prog`, `sd`, `rim`, `filled`, `lead`,
  `pulse`, `flash`, `pq` …, setting `col` and `a`) — spliced in before the magma branch of the
  batches made after, still one program. Call it before the batch is made: `CombatSystem.load` hands
  it the loaded packs' styles (`packs/index.js` `packMarkerStyles`) before it makes `GroundMarkers`,
  so `GroundMarkers.js` never imports a pack and a page without one keeps the shader's source byte
  for byte. *The Bells of Evermere*'s, all below the bloom threshold:

  | Style (id) | Registered by | Look |
  | --- | --- | --- |
  | `frost` (5) | the pack's core part (`packs/evermere/core.js`) | An ice telegraph that reads on snow: a dark ink texel (0.03, 0.08, 0.16) outside a cyan line (0.22, 0.7, 1.05) that turns pale ice at progress 1, a cyan fill (0.14, 0.5, 0.9) with a dark diagonal hatch every 4th world texel, alpha 0.24 → 0.5; a rect is the ice barrier (the dark texel outside a pulsing blue outline). The ice gate's outline (`def.arena.outline`). |
  | `crack` (6) | the same | A lane of cracking ice: a jagged dark fissure down the lane (spokes from the centre on a round shape) with short branches and cyan-lit edges, grown with the progress, a dashed dark rim, a pale ice fill 0.12 → 0.3; at progress 1 the fissure glows cyan. |
  | `gulletWarm` (9) | Old Gullet (`packs/evermere/gullet.js`, decision D15) | The `enemy` rim with a dark ember texel outside it and a deep ember fill (0.24, 0.028, 0.012) at alpha 0.46 → 0.76 that darkens the bay's ice under it (`frost`'s cyan and `enemy`'s red fill both vanished on the pale ice). |
- **Rendering:** `customProgramCacheKey` **`luminati-groundmarkers-v1`**, `renderOrder`
  `RENDER_ORDER.DECALS + 1`, `polygonOffset` (−2, −4), transparent, no depth write (a marker
  takes the DOF blur of the ground under it), fog, double-sided. 48 instances ≈ 55 k triangles in
  one draw call.

### 9.3 Combat burst presets (`PARTICLE_PRESETS`)

Added to `PARTICLE_PRESETS` only (**not** to the catalog's `EMITTER_PRESETS`). A burst pool keeps
the uniforms of the preset that created it, so the pool-key fields (texture, variants, blending,
lit, pulse, tumble, aspect, streak, fade, twinkle, blink, nightVisibility) are fixed; together the
nine add **exactly one** pool — the additive streak pool — to the `footstep`, `splash` and
`sparkle` pools the game already primes (`sandbox/combat_fx.html` asserts it).

| Preset | Pool (texture · blending) | Look |
| --- | --- | --- |
| `hitSpark` | new streak pool (streak · additive, aspect 4, streak 0.04) | `#fff2c0` → `#ff9a3c` ×4, life 0.12–0.25 s, fast radial sparks (3–7 u/s), gravity −8, drag 4 |
| `emberBurst` | the streak pool | `#ff8a2a` / `#ff3a12` / `#ffd27a` ×3, life 0.4–0.9 s, rising embers (gravity +1.5) |
| `deathPoof` | `footstep` (smoke · normal, lit) | `#d8d0c0` puff 0.5 → ×2.2, life 0.4–0.8 s |
| `gooPoof` | `footstep` | as `deathPoof` in the slime's teal `#5fc7b0` |
| `healGlow` | `sparkle` (star · additive, pulse) | `#bfe58f` ×2.4 (3 in COMBAT.md; 2.4 keeps the green through ACES), rising 1.2 u/s |
| `magicBurst` | `sparkle` | `#8fd0ff` / `#f3cf7a` ×3.5, radial 2–5 u/s |
| `victoryEmbers` | the streak pool | the `emberBurst` colours at ×1.5 (peak luminance ≈ 1.03), life 0.7–1.3 s, spawn box 1.0 × 0.8 × 0.6, slow (0.3–1.1 u/s) and rising (1.6–3.2 u/s, gravity +1.2); the boss's death (`BossArena.deathBursts`, 3 × 12) |
| `victorySparkle` | `sparkle` | `#fff0c8` ×1.15 (luminance ≈ 1.01, just under the bloom threshold), life 0.6–1.1 s, size 0.16–0.3, drifting up 0.5 u/s; the boss's death (12) |
| `levelSparkle` | `sparkle` | as `victorySparkle`, size 0.14–0.26, rising 0.9 u/s from a flat 1.3 × 0.5 × 1.3 box; the level-up and the core / upgrade pickups (12–14 at head height, y + 1.9) |

Call them override-free with an explicit count (≤ 12 per hit, ≤ 24 per death / level-up), and
prime all of them plus `sparkle`, `splash` and `footstep` once at load (COMBAT.md §19).

The last three were added on 2026-09-28 (KNOWN_ISSUES COMBAT-16): at the boss's kill 3 × 24
`emberBurst`, 24 hdr-6 `sparkle` and the 14 level-up sparkles made a ≈ 0.4 s white glare over the
player. They share the existing pools (no new pool or program) and sit at the bloom threshold
instead of 2–5 × over it (KNOWN_ISSUES COMBAT-15).

### 9.4 The packages' presets (`fx/presets/*.js`)

*Vanquish the Evil Dragon*'s packages ([DRAGON_CAMPAIGN.md](../../contracts/DRAGON_CAMPAIGN.md) §8)
each wrote their presets in a module of their own,
[`src/engine/fx/presets/`](../../../src/engine/fx/presets/), exporting `PRESETS`. `Particles.js`
keeps its own as `BASE_PRESETS`; the packages' modules join `PARTICLE_PRESETS` at run time through
`registerPresets`, from the chunks that use them (since the bundle fix of 2026-10-15): the seven
combat modules by `registerCombatPresets` ([`presets/combat.js`](../../../src/engine/fx/presets/combat.js),
called by `CombatSystem.load`), the siege's by the set-piece kit. A name defined twice throws, so
names carry their package's prefix. None is in the catalog's `EMITTER_PRESETS`.

| Module | Presets | What they are |
| --- | --- | --- |
| `hero.js` (8) | `heroWindSpark`, `heroFangEmber`, `heroHoly`, `heroGlint`, `heroGust`, `heroDustRing`, `heroDebris`, `heroMote` | The swordmaster's, burst by his look (`SwordmasterFx`). Retuned on 2026-10-21 to the look's palette (`hdr` ≤ 1.6): the wind streaks slate-steel (`#9fb4d8`, `#7f96c0`, `#c4d2ea`, hdr 1.4 — 2.6 before), the Fang's crimson and coral (`#e0283c`, `#ff5a48`, `#ff9a88`, hdr 1.6 — orange 2.4 before: fire is the foes'), `heroHoly` a burnished gold (`#ffc860`, hdr 1.25), `heroGlint` steel (`#c8d6ea`, hdr 1.3), `heroDustRing` low, wide and dark (12 puffs of 0.5–0.8 → × 2.6, `#7d6a52`, alpha 0.45, spawned over 3.2 u: no veil over the foes); `heroMote` (3 gold stars rising off Skyfall's sword) is new. |
| `holy.js` (7) | `holySpark`, `holyMotes`, `holyTrail`, `holyAscend`, `lifeRise`, `lifeMotes`, `lifeAscend` | The cleric's look (`HolySpellFx`, 2026-10-21): pale champagne-gold sparks, motes, the bolt's trail, a pillar dissolving upward (`holy*`); the heals' green rising light and motes (`life*`, low in red: a paler lime reads yellow over the noon sand). `hdr` ≤ 1.3. |
| `earth.js` (7) | `earthDustRing`, `earthGrit`, `earthChips`, `earthChipPuff`, `earthShieldSpark`, `earthCrySpark`, `earthWardMote` | The greatshield's look (`EarthSpellFx`, 2026-10-21): a low dust ring (the slam; the war cry slower, through one frozen override record), grit hanging over the spot the mace will hit, stone chips and their puffs, the shield's and the war cry's warm sparks (`hdr` 1.6, the allies' ceiling), the ward's azure motes. Matte: the dust and chips are lit smoke and square bits under the bloom. |
| `party.js` (9) | `partyFrostShards`, `partyFrostGlint`, `partyFrostTrail`, `partySnowfall`, `partyIceChunks`, `partySnowStreak`, `partyIcePuff`, `partyDust`, `partyRubble`; it also exports the warmed pools' key fields `STREAK`, `STAR`, `SMOKE`, `BITS` that every hero preset module spreads | The ice mage's (`MemberCombat`, her look `IceSpellFx` — the Blizzard's far streaks, the puffs where shards land; `partyFrostMist`, a blended smoke, went with her old look on 2026-10-19) and the greatshield's dust and rubble ([PARTY.md §12.5](../../specs/PARTY.md#125-the-look)). The cleric's `partyHoly*` and the greatshield's `partyRoarSpark` / `partyWardSpark` went with their old looks on 2026-10-21 (`holy.js`, `earth.js`). |
| `dragon.js` (41) | `dragonTrail`, `dragonFireBurst`, `dragonFlare`, `dragonEmbers`, `dragonSmoke`, `dragonDust`, `dragonDebris`, `dragonDeath`, `dragonLavaSpit`, `dragonBreath0`–`15`, `dragonGust0`–`15` | The sky dragon's fireballs and impacts, Vorthrax's breath, gust, landing, stomp and death. The breath and the gust jet along 16 compass directions (one preset each), so a burst stays override-free. |
| `brutes.js` (12) | `bruteSparks`, `bruteSplinters`, `bruteDust`, `bruteRubble`, `bruteFireBlast`, `bruteFireCore`, `bruteSmoke`, `bruteBreath`, `brutePillar`, `bruteGather`, `bruteEmbers`, `bruteBlink` | A besieged house's sparks and splinters, the Drakeborn's slam, the Hellhound's breath, the Pyromancer's fire. |
| `swarm.js` (4) | `swarmDust`, `swarmAsh`, `swarmSpark`, `swarmFlare` | A kobold's lunge, a whelp's bite and spit, an imp's dive, a swarm foe's death. |
| `siege.js` (3) | `smokeDark`, `smokeWisp`, `bonfireSmoke` | The set pieces' smoke (§3.1). |
| `evFoes.js` (7) | `evFrostBurst`, `evMotes`, `evRimePuff`, `evFeathers`, `evIceChips`, `evSnowKick`, `evBreathMist` | *The Bells of Evermere*'s foes (2026-10-22): a Hushguard's armour blown open and its core's motes, the rime of a seal and of a death, a crow's near-black feathers and ice chips, a wolf's kicked snow and breath. On snow a white puff vanishes: the rime and snow are tinted cold blue under full alpha. |
| `evGuard.js` (9) | `evgFrost`, `evgBreath`, `evgShards`, `evgSnow`, `evgPetals`, `evgStraw`, `evgChaff`, `evgLeaves`, `evgFeathers` | Rimehart's and the Harvest Mawkin's (on the smoke and chip pools; nothing additive). |
| `evGullet.js` (8) | `gulletSpray`, `gulletIce`, `gulletMist`, `gulletInk`, `gulletInkFrost`, `gulletRime`, `gulletBubbles`, `gulletCrackDust` | Old Gullet's. |
| `evKing.js` (5) | `evkRime`, `evkSplinter`, `evkGlint`, `evkAsh`, `evkSmoke` | The Hushed King's. |

*The Bells of Evermere*'s four modules belong to its lazy enemy pack: each package's pack module
registers its `PRESETS` through the pack API (`registerPresets` → `presets/combat.js`
`registerPackPresets`, the same rules: the same object again is harmless, a name defined twice
throws) at the start of `CombatSystem.load`, before the warm-up primes the bursts — so only a level
whose enemies load the pack has them (`COMBAT_PURE` in `vite.config.js` lists the modules). The
bellwarden's look (`src/game/combat/BellwardenFx.js`) registers its own three (`bellSpark`,
`bellShimmer`, `bellPuff`, hdr ≤ 1.3, on warmed pools) with `Particles.registerPresets` when its
look stage is made.

- **No new pool, no new program.** Every burst copies the pool-key fields (texture, variants,
  blending, lit, pulse, tumble, aspect, streak, fade, twinkle, blink, nightVisibility) of a combat
  burst the combat warm-up already makes — the additive streaks of `hitSpark` / `emberBurst`, the
  additive stars of `healGlow` / `magicBurst` / `sparkle`, the lit smoke of `deathPoof` /
  `footstep`, the squares of `splash` — and has only its per-particle fields (colours, hdr, life,
  size, speeds, gravity, drag, spin, spawn box) of its own. Call them override-free with an
  explicit count (the combat context clamps it to 24).
- **The siege's three are emitter presets**, continuous GPU emitters made from a prop's emitter
  descriptors at load (one draw call each; on a big level culled with the far particle areas),
  never bursts. A fire's sparks are no emitter (they rise in the instanced flame batch,
  [world.md §4.5](world.md#45-flamebatch-instanced-set-piece-fire)), so a fire or a burning house
  costs one emitter, its smoke. None is named `smoke`, so `World._createEmitter`'s chimney override
  leaves them alone.

### 9.5 `IceCrystals`

The Glacial Tomb's 3D ice spikes (2026-10-19; made only by the ice mage's look,
[COMBAT.md §28 A13](../../contracts/COMBAT.md#28-party-allies), on a level where an ice mage can
fight; `COMBAT_PURE`). One `InstancedMesh` of faceted crystals — a six-sided shard tapering to an
off-centre tip, by seed up to two smaller side shards and a dark frosted skirt at the foot — lit by
the sun, the hemisphere and the point lights, casting real sun shadows (a `customDepthMaterial`
runs the same vertex code), fogged. Pixel look: a procedural 32 × 64 data texture mapped at 16
texels per unit, every shader term snapped to that grid; light quantised in half-stop bands with a
blue-violet shadow / cyan light hue shift; a cold core, a fresnel rim and lit-edge seams in HDR
(they bloom), a glint band sliding down, crack lines revealed in order. Programs
`luminati-icecrystals-v1` and `luminati-icecrystals-depth-v1`.

```js
const crystals = new IceCrystals({ capacity: 48 });   // one draw call (+ the shadow pass); hidden while none lives
scene.add(crystals.object);
const h = crystals.spawn({ x, y, z, height: 1.6, radius: 0.28, yaw, tiltX, tiltZ, seed });   // −1: full
crystals.set(h, { rise: 1.15, crack: 0, glint: 0.4, glow: 1.2 });   // rise > 1 overshoots
crystals.update(dt);   // once per frame: writes the instance rows
crystals.free(h); crystals.warm(); crystals.unwarm(); crystals.dispose();
```

### 9.6 `GroundFrost`

Frost spreading over the ground under the ice mage's spells, frozen grass tufts rising out of it,
and cracks racing across it (2026-10-19; `COMBAT_PURE`, made only by the ice mage's look). Each
patch is a terrain-draped **cut-out** decal — every texel solid or gone, a Bayer dither thins the
edge — so it writes depth, needs no sorting and stays sharp in the DOF. One `Mesh`, one draw call,
no shadow cast; a `MeshLambertMaterial` (sun, hemisphere and point lights — a spell light, one of the
combat VFX lights, tints it —, shadows, fog; `luminati-groundfrost-v1-<capacity>`) whose map stage reads one RGBA8 data texture
with `texelFetch`. A patch owns a 256² square of it (16 u) painted on the CPU when added or when
its crack origin moves, and up to 2 048 ground cells of 0.25 u (flat at the height under their
centre, following steps and stairs through the optional `surface(x, z)`) and 384 tufts. The paint
runs in six slices, one a frame (the veins and noise, the frost texels in thirds, the cracks, the
cells and tufts; patches one at a time; seeded — sliced or not, the same patch): ≈ 10–15 ms in all
while the JIT is cold (a level's first casts), ≈ 4–5 ms warm, ≈ 1–4 ms a slice (`paintMs`,
`sliceMs`). The patch draws nothing until its last slice (`ready(h)`; `crackTips` → 0 before), so
its look starts ≈ 0.1 s after `add` — the ice mage's Tomb runs its cracks from then and still
reaches the ring on time. `warm()` paints its patch at once.

```js
const frost = new GroundFrost({ capacity: 4, tufts: true,
  heightField: { sample: (x, z) => tileMap.getHeight(x, z), surface: (x, z) => tileMap._surface(x, z), minX: 0, minZ: 0, maxX: W, maxZ: D } });
const h = frost.add({ x, z, radius: 4, seed });    // −1: full
frost.set(h, { spread: 0.6, fade: 0, cracks: 0.3, crackFrom: { x, z }, glow: 1 });
const n = frost.crackTips(h, out);   // the running cracks' leading points (a star or a light rides them)
frost.update(dt);                    // once per frame: one paint slice, the draw range
frost.ready(h); frost.painting();    // painted (drawn) / a paint under way
frost.free(h); frost.warm(); frost.unwarm(); frost.dispose();
```

The sandboxes [`sandbox/ice_crystals.html`](../../../sandbox/ice_crystals.html) and
[`sandbox/ground_frost.html`](../../../sandbox/ground_frost.html) show both beside Lyra's combat
sheet ([TESTING_AND_VERIFICATION.md](../../development/TESTING_AND_VERIFICATION.md)).

### 9.7 `SpectralBlades`

The swordmaster's 3D swords (2026-10-21; made only by his look's `SwordStage`, where the player's
kit is the swordmaster's — [COMBAT.md §29.3](../../contracts/COMBAT.md#293-the-swordmaster-kit);
`COMBAT_PURE`): Tempest Edge's four steel blades and their motion ghosts, and Skyfall Judgement's
giant sword. One `InstancedMesh` of faceted swords (≈ 100 triangles each, origin at the point, +Y
toward the pommel: a lozenge blade with an edge bevel, a flat and a fuller on each face tapering to
the point, a guard whose wings sweep toward the point with a gem on each face, an octagonal grip,
an octahedral pommel), lit by the sun, the hemisphere and the point lights (the lamps and the
combat VFX lights), casting real sun shadows (a `customDepthMaterial` runs the same vertex code and
the same dissolve cut), fogged. Flat-shaded, every term snapped to 16 texels per world unit in
sword space, the light quantised as `IceCrystals`' (half-stop bands, a soft knee, a 4-step shade
ramp). The facets take their tone steps from a fixed key at the view's upper left, scaled by the
scene's light, its colour and the cast shadows: under a high sun every facet of an upright blade
was lit alike and the sword read as one flat tone. Two palettes, 4 steps each, tuned for the knee:
steel (0; the lit top stays silver, never white) and gold (1: a blackened-steel body with gold edge
bevels and fittings and pale-gold lines — its value apart from a sunlit village's golds). A 1-texel
seam on each facet's lit edge (HDR: it blooms), a dark line on its shadowed edge, long brushed
streaks on the flats; the fuller's core, a band of runes (hashed 3 × 5 glyphs on a wide blade, a
lit line on a narrow one) and the gems glow (`glow`, `runes`; at night the self-glow holds back to
0.7). Cut-out throughout: the dissolve's front burns as a 1-texel bright line, and `ghost` cuts a
share of the texels everywhere (a see-through sword that still writes depth). Programs
`luminati-spectralblades-v1` and `luminati-spectralblades-depth-v1`.

```js
const blades = new SpectralBlades({ capacity: 16 });   // one draw call (+ the shadow pass); hidden while none lives
scene.add(blades.object);
const h = blades.spawn({ x, y, z, length: 6.4, width: 0.85, palette: 1, seed: 7 });   // (x, y, z) the point; −1: full
blades.set(h, { x, y, z, ax, ay, az, nx, ny, nz,   // the axis (point → pommel) and the flat's normal (made perpendicular here)
  dissolve: 0, dissolveDir: 1,                     // 0 … 1 cut-out threshold from the point (+1), the pommel (−1) or everywhere (0)
  ghost: 0.45, glow: 1, runes: 0.5 });             // a share cut out everywhere; the self-glow; the rune band lit from the guard
blades.update(dt);   // once per frame: writes the instance rows (a sword at dissolve 1 is skipped)
blades.free(h); blades.count; blades.warm(); blades.unwarm(); blades.dispose();
```

`warm()` draws one steel and one gold sword far below the world until `unwarm()`, so both programs
(and the shadow program) compile in the combat's warm-up. The swordmaster's look draws Tempest
Edge's 4 blades with their 8 ghosts and Skyfall's sword with its 2 ghosts: measured + 3 draw calls
while they stand (the swords, their shadow, the halo of the lit quads beside them).

### 9.8 `RockSpikes`

The greatshield's Earthshatter spikes (2026-10-21; made only by his look's `EarthStage`, on a level
where a greatshield can fight — [COMBAT.md §28 A16](../../contracts/COMBAT.md#28-party-allies);
`COMBAT_PURE`). Built the way `IceCrystals` is, with its own geometry, vertex code, palette and
programs (nothing is shared with the ice, so no program key can collide). One `InstancedMesh` of
craggy five-sided spikes — four stacked rings tapering to a blunt off-centre tip, every corner
jittered and twisted by the seed, so the faces break into planes of stone and no two spikes are
alike; `aspect` squeezes one into a slab — with a cut-out skirt at the foot (torn-earth rubble
texels, then a dithered contact shadow; it casts no shadow). Lit by the sun, the hemisphere and the
point lights, casting sun shadows, fogged; **matte**: no emissive term, a spell light lights it as
it lights the ground. Pixel look: a procedural 32 × 64 data texture at 16 texels per unit (tone
blocks, wavy strata, pits, flecks, the cracks' reveal order), the light quantised as the ice's with
a 4-step ramp from violet-brown shadow to warm lit stone, a 1-texel lit seam (× 1.3 albedo, not
HDR) and a dark line on the shadowed side. The faces turned from the sun get a warm bounce off the
ground (`uSunColor` × 0.33 × the sun's height: ≈ 0.3 at noon) — without it a shaded face was a black
wedge; a fixed bounce paled the spikes to the sunlit ground's value under the golden hour's low sun,
so it follows the sun's height. `crack` darkens the fracture texels (× 0.35) with a pale dust edge;
`rise` grows the spike out of the ground, thinner while it shoots up and overshoots. Programs
`luminati-rockspikes-v1` and `luminati-rockspikes-depth-v1`.

```js
const spikes = new RockSpikes({ capacity: 24 });   // one draw call (+ the shadow pass); hidden while none stands
scene.add(spikes.object);
const h = spikes.spawn({ x, y, z, height: 1.4, radius: 0.4, yaw, tiltX, tiltZ, seed, aspect: 0.8 });   // the foot; −1: full
spikes.set(h, { rise: 1.12, crack: 0, height, radius });   // rise > 1 overshoots, 0 sinks it; height / radius live
spikes.update(dt);   // once per frame: writes the instance rows (rise ≤ 0.001 is skipped)
spikes.free(h); spikes.count; spikes.warm(); spikes.unwarm(); spikes.dispose();
```

`warm()` raises one spike far below the world for the warm-up. Measured: + 2 draw calls while the
spikes stand (the spikes and their shadow).

### 9.9 `WardDome`

The greatshield's Bulwark dome (2026-10-21; made by `EarthStage` beside the spikes; `COMBAT_PURE`):
one hemisphere, 0.8 × as tall as wide, drawn as a hex lattice of light — **cut-out** (solid or gone,
never blended), depth-writing, unlit, fogged, no shadow. The lattice is in surface texels (16 per
unit along the base's arc and the meridian): cells about 16 texels across, a whole number round the
base (no seam), lines 2 texels wide, snapped to the texel grid and widened where the surface is
seen edge-on so they never get thinner than one art pixel (`artPx`, screen pixels per art pixel:
the look sets 2 / 3 / 4 by the drawing buffer's width: below 1920, from 1920, from 2560). By the angle to the view (f = 1 − |n·v|): the rim
band (f > 0.78) lit lines with a 25 % dithered fill above 1.4 u, body lines from 0.5 to 0.78, and
below 0.5 open — the dome's middle and its near base stay clear, so the party and the foes inside
read through it. On the camera's half 4 cells in 10 are left out whole (a hash per cell: a dither of
loose texels broke the near lines into blue confetti). A 2-texel base ring; colours `BODY` (0.06,
0.18, 0.55) and `LIT` (0.15, 0.4, 1.25) — azure, under the halo's gate —, both × 0.55 at night.
Program `luminati-warddome-v1`. One dome at a time: a second `show` moves it.

```js
const dome = new WardDome();   // one draw call while shown, none hidden
scene.add(dome.object);
dome.artPx = 3;                                                  // the lines' minimum width (screen px per art px)
dome.show({ x, y, z, radius: 4 });                               // over (x, z), its base at y; unrisen
dome.set({ rise: 0.6, dissolve: 0, sweepA: 0.3, sweepB: -1 });   // rise from the base ring; top-down Bayer dissolve; two highlight bands (< 0: none)
dome.hide(); dome.shown; dome.warm(); dome.unwarm(); dome.dispose();
```

`warm()` shows a risen dome far below the world for the warm-up. The greatshield's suites
(`sandbox/party.earth.json`, `.lair`, `.none`) check the spikes and the dome in play (clearance,
no pop, the scene settle, nothing left after a move or a travel); the swordmaster's
`sandbox/combat.sword.json` the swords.

### 9.10 `SpectralBells`

The bellwarden's 3D bells (2026-10-22, *The Bells of Evermere*; made only by her look's `BellStage`,
[`src/game/combat/BellwardenFx.js`](../../../src/game/combat/BellwardenFx.js), where the player's kit
is hers — [EVERMERE_CAMPAIGN.md §6.5](../../contracts/EVERMERE_CAMPAIGN.md#65-the-hero-linnets-kit-and-the-casts-art);
`COMBAT_PURE`): Toll's planted bell and Carillon's four. One `InstancedMesh` of faceted cast bells
(≈ 300 triangles each, the pivot at the top of the crown loop, hanging down −Y): a 12-sided lathe of
a bell's profile — the flared lip and thick sound bow, the waist, the shoulder, the flat crown —, the
dark bore inside it, a crown loop and a clapper ball. Lit by the sun, the hemisphere and the point
lights (the lamps and the combat VFX lights), casting real sun shadows (a `customDepthMaterial` runs
the same vertex code and dissolve cut), fogged. Flat-shaded, every term snapped to 16 texels per
world unit in bell space, the light quantised as `SpectralBlades`' (half-stop bands, a soft knee, a
4-step ramp by the facet's turn to a light from the upper left, a step down in a cast shadow), a
1-texel dark line on each facet's trailing edge, the two cast lines and the lip edge lit in the
palette's line colour. Spectral: an inscription band of hashed glyphs round the waist and the lines
glow (`glow`; at night the self-glow holds back to 0.7), a blow (`strike`) lights the sound bow and
flares the lip, the dissolve's front burns as a 1-texel bright line. Two palettes: 0 spectral bronze
(a deep-gold lit top, saturated gold lines ≤ 1.3 HDR — no bloom-white on snow), 1 black iron with
cyan lines (for another package's black bell; the Hushed King's mirror bells are FX quads instead).
Cut-out throughout. Programs `luminati-spectralbells-v1` and `luminati-spectralbells-depth-v1`.

```js
const bells = new SpectralBells({ capacity: 8 });   // one draw call (+ the shadow pass); hidden while none lives
scene.add(bells.object);
const h = bells.spawn({ x, y, z, height: 1.6, palette: 0, seed: 3 });   // (x, y, z) the pivot; −1: full
bells.set(h, { x, y, z, swing: 0.3, swingX: 1, swingZ: 0,   // out of plumb toward +(swingX, swingZ)
  spin: 0, dissolve: 0, dissolveDir: 1,                     // 0 … 1 cut-out from the crown (+1), the lip (−1) or everywhere (0)
  ghost: 0, glow: 1, strike: 0.8 });                        // a share cut out everywhere; the self-glow; a blow's ring (decay it yourself)
bells.update(dt);   // once per frame
bells.free(h); bells.count; bells.warm(); bells.unwarm(); bells.dispose();
```

`warm()` hangs one bell of each palette far below the world until `unwarm()`, so both programs (and
the shadow program) compile in the combat's warm-up. The bellwarden's suites
(`sandbox/bellwarden.json`, `.look`, `.frost`, `.none`) check the bells in play and that Cinderwatch
and Emberfall fetch none of them.
