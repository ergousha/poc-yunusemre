# Render pipeline

> **Purpose.** Everything that happens between "the frame's state is updated" and "pixels are on
> the canvas": the renderer setup, what the scene contains and how each part is shaded, the shader
> patches Luminati injects into three.js materials, shadows, the 24-hour lighting model, the
> post-processing chain with its real defaults and the values the game tunes, and the warm-up that
> keeps shader compiles out of gameplay.
>
> **Audience.** Anyone touching materials, lights, shadows, PostFX, or adding a visual effect;
> AI agents who must not break the program cache.
>
> **Source of truth.** [`src/engine/core/Engine.js`](../../src/engine/core/Engine.js),
> [`src/engine/render/PostFX.js`](../../src/engine/render/PostFX.js) and
> [`shaders/`](../../src/engine/render/shaders/),
> [`src/engine/lighting/LightingSystem.js`](../../src/engine/lighting/LightingSystem.js),
> [`LightPool.js`](../../src/engine/lighting/LightPool.js), [`Sky.js`](../../src/engine/lighting/Sky.js),
> [`src/engine/sprite/`](../../src/engine/sprite/), [`src/engine/world/`](../../src/engine/world/),
> [`src/engine/fx/`](../../src/engine/fx/), and the game's wiring in
> [`src/game/Game.js`](../../src/game/Game.js), [`config.js`](../../src/game/config.js),
> [`Weather.js`](../../src/game/Weather.js), [`WeatherLook.js`](../../src/game/WeatherLook.js), [`SnowCover.js`](../../src/game/SnowCover.js),
> [`AtmosphereFog.js`](../../src/game/AtmosphereFog.js), [`CinematicLook.js`](../../src/game/CinematicLook.js).
>
> **Related.** [OVERVIEW.md](OVERVIEW.md) (frame order, uniforms, colour management) ·
> [PERFORMANCE.md](PERFORMANCE.md) (costs, batching, culling) ·
> [modules/render.md](modules/render.md) · [modules/lighting.md](modules/lighting.md) ·
> [modules/sprite.md](modules/sprite.md) · [../design/VISUAL_DESIGN.md](../design/VISUAL_DESIGN.md)
> (the look these settings serve) · [diagrams.html](diagrams.html#render-pipeline)

---

## Contents

1. [The frame at a glance](#1-the-frame-at-a-glance)
2. [Renderer setup](#2-renderer-setup)
3. [Scene composition](#3-scene-composition)
4. [Materials and shader patches](#4-materials-and-shader-patches)
5. [Shadows](#5-shadows)
6. [Lighting: the 24-hour model](#6-lighting-the-24-hour-model)
7. [Fog and atmosphere](#7-fog-and-atmosphere)
8. [The PostFX chain](#8-the-postfx-chain)
9. [Warm-up: no shader compiles during play](#9-warm-up-no-shader-compiles-during-play)
10. [How the editor renders](#10-how-the-editor-renders)
11. [Debugging the image](#11-debugging-the-image)
12. [Rules for new visual code](#12-rules-for-new-visual-code)

---

## 1. The frame at a glance

![Emberfall's village square at night: lantern pools on the cobbles, lit windows, the tilt-shift blur on the foreground roofs](../assets/screenshots/emberfall-plaza-night.jpg)

*Every stage below is visible here: point-light pools and emissive windows (lighting), the blurred
foreground roofs and background (DOF with a tilt-shift band), glowing lantern glass (bloom), the
warm-dark corners (vignette) and the ornate DOM UI on top.*

```mermaid
flowchart LR
  subgraph R["renderer.render(scene, camera) — PostFX._renderScene"]
    SH["shadow pass<br/>sun, 2048², PCF"] --> SC["colour pass<br/>opaque → sky → transparent"]
  end
  SC --> MS[("sceneRT<br/>HalfFloat, MSAA 4× / 2×<br/>+ DepthTexture")]
  MS --> PRE["DOF prefilter ½<br/>(MRT: colour+CoC, highlights)"]
  PRE --> GA["gather ½<br/>48 / 64 / 96 taps"] --> TE["tent ½"] --> SP["bokeh sprites ½<br/>(far → blur, near → own layer)"]
  SP --> CO["composite (full)<br/>→ hdrRT"]
  MS --> CO
  CO --> BL["UnrealBloomPass<br/>(soft-knee bright pass ½, 5 mips)"]
  BL --> OUT["OutputPass<br/>ACES (a sky level: Neutral) × exposure, sRGB → ldrRT"]
  BL -.->|cinematic stage| ST["streaks ¼<br/>(from the bright pass)"]
  ST -.-> GR
  OUT --> GR["grade<br/>→ canvas<br/>(cinematic: its variant, + streaks)"]
  GR --> UI["DOM UI overlay<br/>(div luminati-ui)"]
```

The DOM UI (dialogs, HUD, minimap, banners) is HTML over the canvas; it is not part of the WebGL
frame.

---

## 2. Renderer setup

[`Engine`](../../src/engine/core/Engine.js) owns the one `WebGLRenderer`:

| Setting | Value | Notes |
| --- | --- | --- |
| Context | `antialias: false`, `powerPreference: 'high-performance'`, `stencil: false`, `preserveDrawingBuffer` only if requested | MSAA happens in PostFX's scene target, not on the canvas. |
| Shadows | `shadowMap.enabled = true`, `shadowMap.type = PCFShadowMap` | three r186's `WebGLShadowMap` no longer supports `PCFSoftShadowMap` (it warns "has been removed" and falls back); `Engine` and `LightingSystem` map it to `PCFShadowMap` up front, so no warning. Softness comes from `shadow.radius`. (`ARCHITECTURE.md` §4.1 still says `PCFSoftShadowMap`.) |
| Tone mapping | `ACESFilmicToneMapping`, `toneMappingExposure = 1` at start | Applied **once** by PostFX's `OutputPass`; `LightingSystem` owns the exposure from then on. `renderer.toneMapping` is ACES, except on a sky level: `NeutralToneMapping`, set by `Climate.showSkyToneMapping` before the level builds and restored on any other level (2026-10-29, [§8.4](#84-settings-defaults-and-the-tuned-values)). |
| Output | `outputColorSpace = SRGBColorSpace` | |
| Clear colour | `0x0b0e1a` (engine default; the editor uses `0x0d1018`) | Rarely visible: the sky dome covers the background. |
| Camera | `PerspectiveCamera(28, aspect, 0.5, 400)` | The rig sets fov 28°, pitch 32°, distance 30 in the game ([`config.js`](../../src/game/config.js) `CAMERA`, overridable by `environment.camera`). |
| Pixel ratio | `min(devicePixelRatio, maxPixelRatio) × renderScale` | `maxPixelRatio` defaults to 1.5; the game and the editor pass 1.25. `renderScale` is 0.25 … 1. |
| Resize | `ResizeObserver` on a container (or window resize for a full-window canvas); `resizeThrottleMs` for splitter drags | Emits `'resize'` `{ width, height, pixelRatio }`. |

The game adds a [`ResolutionGovernor`](../../src/game/ResolutionGovernor.js): it caps the drawing
buffer at 2.1 MP by lowering `engine.maxPixelRatio` on big windows and steps `renderScale` between
0.7 and 1 on the median GPU time (the post stages' window minima, `postfx.takeTimingsWindow()`),
down only while the frames are late and the GPU busy across them, up while the next step's
projected time stays under the down-step's bar (details in [PERFORMANCE.md](PERFORMANCE.md#39-resolutiongovernor)).

---

## 3. Scene composition

What a gameplay frame contains, how each part is drawn and which pass it is in. "Queue" is
three.js' list: opaque objects draw first (sorted by `renderOrder`, then material, then front to
back), then transparent ones (by `renderOrder`, then back to front). `RENDER_ORDER` constants live
in [`constants.js`](../../src/engine/constants.js): `WATER 10`, `DECALS 20`, `GODRAYS 40`,
`PARTICLES 50`, `UI_WORLD 90`.

| Element | Built by | Material | Queue · renderOrder | Casts / receives |
| --- | --- | --- | --- | --- |
| Terrain tops, stairs, cliff sides | [`TileMap`](../../src/engine/world/TileMap.js), merged per material (and chunk) | `MeshLambertMaterial` (`map`, `normalMap`, `vertexColors` for baked AO / tint) + TileMap patch | opaque · 0 | Cliff sides and stair risers cast; **tops and stair treads do not** (their back faces are culled in the shadow pass anyway); all receive |
| Grass fringes, cliff brims and skirts | `TileMap` decals | Lambert with the decal `alphaMap`, `alphaTest 0.5`, double-sided, polygon offset | opaque · 1 | Brims / skirts cast, fringes do not |
| Water surface | [`Water`](../../src/engine/world/Water.js) (one mesh for all water tiles) | custom `ShaderMaterial` (`lights: true`, `fog: true`) | transparent · 10, **depthWrite on** (so DOF sees the surface) | Receives (samples the shadow map itself) |
| Waterfall sheet / plunge pool | `createWaterfall` | `ShaderMaterial` | transparent · 11 / opaque · 12 | Receive |
| Houses, walls, bridges, fences, small props | [`PropFactory`](../../src/engine/world/Props.js) + `props/*`, batched by `mergeStatic` | Lambert with pixel textures (+ normal maps); windows / lantern glass with `emissiveMap` | opaque · 0 | Cast + receive |
| Trees (trunks + canopy cards) | `props/Trees.js`, batched by `Scenery.mergeTrees` | Lambert + wind patch (trunks: "solid"; canopy: alpha-tested billboard cards with foliage lighting) + wind depth material | opaque · 0 | Cast (cards face the sun in the shadow pass) + receive; the far outer forest does not cast |
| Flames | `props/Flame.js` | `ShaderMaterial` body (HDR colours, `discard` cut-out, writes depth); additive glow card | opaque · 0 (body) · transparent · 55 (glow) | No |
| Characters, critters | [`Sprite3D`](../../src/engine/sprite/Sprite3D.js) | Lambert + sprite-lighting patch, `alphaTest 0.5`, double-sided | opaque · 0 | Receive; cast through a sun-facing proxy quad |
| Sprite shadow proxy | `Sprite3D.shadowProxy` | `MeshBasicMaterial { colorWrite: false, depthWrite: false }` + sprite depth material | draws nothing in colour (on small game levels it still costs an empty colour-pass draw call) | Casts (shadow-pass only via `makeShadowOnly` on big game levels and on every editor level) |
| Contact shadows ("blobs") | `Sprite3D.blob`, or one [`BlobBatch`](../../src/engine/sprite/BlobBatch.js) on big levels | `MeshBasicMaterial`, transparent, polygon offset | transparent · 20 | No |
| Player x-ray silhouette | [`Player`](../../src/game/Player.js) | `MeshBasicMaterial`, transparent, `depthFunc: GreaterDepth`, **depthWrite on** | transparent · 60 | No |
| Ground foliage (grass, flowers, reeds, shrubs …) | [`Foliage`](../../src/engine/sprite/Foliage.js) via `GroundDetail` | Instanced Lambert + foliage patch | opaque · 0, one draw per field | Shrubs cast; all receive |
| Outer ground, border forest | [`Scenery`](../../src/game/Scenery.js) | Lambert heightfield / merged trees | opaque · 0 | Ground receives only; border trees are merged with the map's trees and cast |
| Particles | [`Particles`](../../src/engine/fx/Particles.js) | `ShaderMaterial` per emitter / burst pool; additive (no depth write), normal (alpha blend) or cut-out (alpha test, writes depth) | transparent · 50–53 (cut-out: opaque) | No |
| God rays | [`GodRays`](../../src/engine/fx/GodRays.js) | `ShaderMaterial`, additive, no depth write | transparent · 40 | No |
| Sky dome | [`Sky`](../../src/engine/lighting/Sky.js) | `ShaderMaterial`, `BackSide`, no depth write, depth test on (`earlyZ`), `fog: false` | opaque · 1e6 (after every opaque object) | No |
| Shadow-caster proxies (big levels) | [`ShadowCasters`](../../src/engine/world/ShadowCasters.js) | position-only merged geometry, `MeshBasicMaterial { colorWrite: false, depthWrite: false }` | never drawn in colour | Cast only |
| Lights | `LightingSystem` | 1 `DirectionalLight` (sun / moon), 1 `HemisphereLight`, ≤ 12 `PointLight`s (count fixed at load, [§6.3](#63-point-lights-the-pool-and-emissives)) | — | Only the sun casts |
| *Combat levels only:* enemies, boss, the player | `Sprite3D` with `combatFx` ([COMBAT.md §10.1](../contracts/COMBAT.md#101-sprite3d-option-combatfx-sprites)) | the sprite patch plus per-sprite `uFlash` / `uGlow` / `uHighlight`, key `luminati-sprite3d-lit-fx-v1` | opaque · 0 | as other sprites (bats cast no shadow) |
| *Combat levels only:* telegraph markers | [`GroundMarkers`](../../src/engine/fx/GroundMarkers.js), one instanced mesh draped over a height texture | `ShaderMaterial`, transparent, no depth write, polygon offset (−2, −4), fog | transparent · 21 (`DECALS + 1`) | No |
| *Combat levels only:* slashes, stars, pickups, projectiles, the ember wall | [`FxQuads`](../../src/engine/fx/FxQuads.js), one instanced mesh of atlas quads | `ShaderMaterial`, unlit, alpha-tested with a Bayer dither for fades, depth-writing (sharp in the DOF), HDR colours (bloom), fog | opaque · 0, one draw call | No |
| *Sky levels only:* the islands' undersides | [`sky/Islands.js`](../../src/engine/world/sky/Islands.js) (the sky kit), one mesh per material for the map | the TileMap's own `sky_rock` terrain material (its patch, its program); the kit's `moss` (alpha-tested) and `crystal` (emissive) Lambert | opaque · 0 (moss 1) | Cast nothing; rock and moss receive |
| *Sky levels only:* the cloud sea | [`sky/CloudSea.js`](../../src/engine/world/sky/CloudSea.js), one camera-following plane | `ShaderMaterial` (a ray-marched cumulus height field, fogged), **depth-writing** | opaque · 5e5 (after the city, before the sky dome), never frustum-culled | No |
| *Sky levels only:* the distant islands and peaks, the cloud banks; the wisps | [`sky/SkyScenery.js`](../../src/engine/world/sky/SkyScenery.js), one mesh each; the wisps one instanced batch | `ShaderMaterial`s on the sea's palette and haze (the distant world vertex-coloured); the wisps transparent, no depth write | opaque · 3e5 / 4e5; transparent · 35 | No |
| *Sky levels only:* falls into the void | [`sky/SkyFall.js`](../../src/engine/world/sky/SkyFall.js), one mesh a fall | `ShaderMaterial` `luminati:sky-fall` (the water's lighting, fogged), **depthWrite on** | transparent · 11 | Receive |
| *Sky levels only:* halo auras and crystal glow cards; the light beam | [`sky/Magic.js`](../../src/engine/world/sky/Magic.js); every aura and every still glow card merged into the level's batches (one batch on Aurelis), a bobbing crystal's card per prop; the beam per prop | `luminati:sky-glow`: one `MeshBasicMaterial` per texture library running the glow's own shaders (`onBeforeCompile`, one program; each glow's values in the vertex attributes `aGlow` / `aShape` / `aTint`), additive, no depth write, single pass, × (1 − fog); the beam's core opaque and depth-writing, its glow additive (`luminati:sky-beam`) — screen-blended when drawn straight to the canvas, as the god rays; since 2026-10-29 `CustomBlending` on every target with the destination's alpha kept (the floors' mask, §8.2) | transparent · 40 (the material puts a merged batch there from its second frame); the core opaque · 0 | No |
| *Sky levels only:* the pools' mask | [`sky/FloorReflections.js`](../../src/engine/world/sky/FloorReflections.js) `setWater`: a child mesh of the level's water sharing its geometry, visible only in the floor reflections' scene pass | `ShaderMaterial` `luminati:sky-reflect-pools`: the colour kept, a flag of 32 added to the scene target's alpha where the surface faces up (since 2026-10-29's third round of the materials-and-light pass; the water's reflectivity before), so the floor reflections tell a pool from a floor and from an additive glow (`CustomBlending`; polygon offset −1 / −1), no depth write | transparent · the water's + 0.5 | No |

The sky is drawn **after** the opaque geometry with its fragments pinned to the far plane
(`gl_Position.z = w × 0.99999`), so only uncovered pixels run its shader (≈ 0.01 ms instead of
≈ 0.6 ms at 1600 × 900). The catch: an opaque material that neither writes depth nor is
transparent would be painted over by the sky — give such effects `transparent: true`. A sky level's
surroundings use the same order (2026-10-28): the distant world (3e5), the banks (4e5) and the
cloud sea (5e5) draw after the city and before the dome, all writing depth, so the depth test
skips the sea's ray march wherever the city covers it.

---

## 4. Materials and shader patches

World geometry uses `MeshLambertMaterial` (per-fragment in r186, supports `map`, `normalMap`,
`emissiveMap`). Instead of custom shaders, Luminati patches the built-in shaders in
`onBeforeCompile` and gives every patched material a **constant `customProgramCacheKey`**, so all
instances of a kind share one program. Patches replace `#include <chunk>` lines; if you upgrade
three.js, these chunk names are the first thing to check.

| Patch | Where | Applied to | Program key | What it does |
| --- | --- | --- | --- | --- |
| Sprite lighting (`patchSpriteLighting`) | [`Sprite3D.js`](../../src/engine/sprite/Sprite3D.js) | Sprite3D lit material, Foliage | `luminati-sprite3d-lit-v1`, `luminati-foliage-lit-v1` | **Bent normal** (after `normal_fragment_maps`): `normalize(mix(toCamera, worldUp, uNormalUp))` plus a horizontal `uRoundness` bend across the quad, so side lights rim one edge. **Wrap diffuse** (replaces `lights_lambert_pars_fragment`): `saturate((N·L + uWrap) / (1 + uWrap))` — backlit sprites never go black. **Self-shadow-free lookup** (wraps `shadowmap_vertex`): the receiver position is pushed toward the sun just past the sprite's own sun-facing proxy plane. |
| Dithered opacity | `Sprite3D` | lit, unlit and depth materials | `…-lit-v1`, `luminati-sprite3d-unlit-v1`, `luminati-sprite3d-depth-v1` | 4 × 4 Bayer discard after `alphatest_fragment` (`uDitherOpacity`; screen or texel space) — fades that stay compatible with alpha test and shadows. |
| Emissive × albedo | `Sprite3D` lit | characters | (same) | `totalEmissiveRadiance *= diffuseColor.rgb` after `emissivemap_fragment`: the warm fill (`SPRITE_FILL`) glows in the sprite's own colours. |
| Foliage billboard + sway | [`Foliage.js`](../../src/engine/sprite/Foliage.js) | ground-foliage InstancedMesh | `luminati-foliage-lit-v1`, depth `luminati-foliage-depth-v1` | Per instance: rotate the quad to `uCameraYaw` (the depth material to the sun azimuth, `LUMINATI_FACE_SUN`, so shadows are full silhouettes); sway top vertices with `uTime` / `uWind` / `uWindStrength`; per-instance frame of a sprite strip (`aFrame × uFrameU`); root darkening. |
| Wind (`applyWind`) | [`props/Wind.js`](../../src/engine/world/props/Wind.js) | tree bark (`windMaterial`), broadleaf canopy cards (`foliageMaterial(…, { billboard: true })`), pine needle tiers (`foliageMaterial('pine')`, not billboarded) | `luminati-wind-solid`, `luminati-wind-foliage-<wrap>`, suffix `-bb` for billboard cards; depth `luminati-wind-depth[-bb]` | World-space sway from `aSway` (0 rooted … 1 tip) and `aPhase`, gusts travelling across the map, converted back to object space. `FOLIAGE_BILLBOARD` turns 2 × 2 leaf cards toward `uCameraYaw` (tilt 0.42) in colour and toward the sun (tilt 0.15) in the shadow pass. Foliage lighting: no back-face normal flip, wrap diffuse (`FOLIAGE_WRAP`). |
| TileMap (`_patchMaterial`) | [`TileMap.js`](../../src/engine/world/TileMap.js) | every terrain material | `luminati-tilemap`, `-var`, `-decal` | **Wall bounce** (at `lights_fragment_maps`): a sun-coloured ground-bounce fill on vertical faces (`uLmBounce` = `tileMap.wallBounce`, `uSunColor`, `uSunDirection`). **Organic variation** on grass / dirt / sand / riverbed / moss: random quarter turns and mirrors per ~1-unit cell with pixel-jittered borders (map and normal map, `textureGrad`). **Decal** mask shading for fringes and brims. |
| Snow cover | [`src/game/SnowCover.js`](../../src/game/SnowCover.js) (game and editor preview) | terrain, outer ground, foliage fields, roofs | `<previous key>\|luminati-snow-ground` or `…-foliage` | Chained after the material's own patch, before `emissivemap_fragment`: whitens up-facing surfaces (world normal) or sprite tops by the shared `snowCover` uniform. The uniform is always there (0 = no snow), so snowfall never compiles anything. |
| Thaw patch | [`src/game/thaw/ThawKit.js`](../../src/game/thaw/ThawKit.js) (`patchMaterial`; game and editor preview, a lazy chunk) | only on a level with `environment.frost`: every lit Lambert surface of its world — terrain, outer ground, foliage fields, roofs, walls, rocks, crags, props, bark, canopies (the library's shared materials cloned for that world; windows and lantern glass left alone) | `<previous key>\|luminati-thaw-ground`, `-foliage`, `-canopy` | In place of the snow block where there is one (else before `emissivemap_fragment`): the frozen look outside up to four rings of `uThawRing` — the frost's snow on what faces up, every surface drained ≈ 35 % toward a cool luminance — and past a ring a 0.75 u melt edge dithered at the texel grid, ≈ 4 u of wet ground, the colour back over 4 u (`uThawFrost`: how frozen the level is, its cover). Canopies also sway once as the front passes (vertex). At frost 0 every term is skipped. One write of the shared uniforms updates every patched material; a thaw compiles nothing. |
| Ice on the water | `ThawKit.js` (`patchWater`) | the level's one water `ShaderMaterial` on a frozen level | `<water key>\|luminati-ice` | Pale teal ice (bands, cracks, snow specks, no motion, reflection ≤ 0.25) dissolved by the same rings 3 u ahead of the land, before the water's saturation line; at frost 0 skipped. |
| Fog start | [`src/game/AtmosphereFog.js`](../../src/game/AtmosphereFog.js) (game only) | **every** material using the standard fog chunks | global — extends `THREE.ShaderChunk.fog_pars_vertex`, replaces `fog_vertex` | `vFogDepth = max(0, −mvPosition.z − uFogStart.x)`: the diorama around the player stays crisp and saturated, the distance melts into the horizon colour. The start is the uniform `globalUniforms.uFogStart` = the level's camera distance − 7 (23 at the default 30), set per level by `Game._applyLevel` (`setFogStart`) — a campaign's levels each get their own, and a change compiles nothing. Built-in materials get the uniform through `THREE.ShaderLib`, the engine's fogged `ShaderMaterial`s reference it themselves (see [render.md §2](modules/render.md#2-globaluniforms) for why it is a `vec2` holding a `Float32Array`). Must be installed before the first material compiles (`Game.init` does it first). |
| Player x-ray | [`src/game/Player.js`](../../src/game/Player.js) | the player's silhouette mesh | `emberfall-player-silhouette-v2` | Pulls each vertex 1.3 units toward the camera (only real occluders reveal it), pale tint from the texel luminance. It writes its own depth so the DOF keeps the hidden player sharp. `setSilhouetteEnabled` only toggles `colorWrite` / `depthWrite` — no recompile. |
| Instanced blobs | [`BlobBatch.js`](../../src/engine/sprite/BlobBatch.js) | the big-level contact-shadow InstancedMesh | `luminati-blob-batch` | Per-instance opacity attribute (`aBlobAlpha`). |
| Sky sheen (`addSheen`) | [`sky/Sheen.js`](../../src/engine/world/sky/Sheen.js) (the sky kit; game and editor preview) | *sky levels only:* the kit's gold, glowing gold, marble and floor materials (as `skyMaterials` makes them) and the TileMap's `sky_paving` / `sky_plaza` / `sky_inlay` / `sky_marble` / `sky_marble_lip` | `<previous key>\|luminati:sky-sheen` (stone), `…\|luminati:sky-sheen:metal` (gold, `SH_METAL`) — before the snow patch | After `aomap_fragment`: a normalised sun lobe and a Fresnel reflection of a procedural environment read from live uniforms (the dome's zenith and horizon, the sun, the night, the cloud colour); gold a metal with a warm studio, a view key light, the lamps' sheen, painted glints and a footprint cap; a hue mask for the gold inside the marble; after `opaque_fragment` the floors' reflectivity into the scene target's alpha while `SHEEN_MASK` is on (the floor reflections' scene pass only). Since the gilding pass (2026-11-04 – 05) the gold's sun light is two GGX lobes (a coat on its bright rows, a body on all of it), its rims' crown and lip take the studio from above and below, the coat's peaks on a rim go into HDR (kneed to 2.2: a polished rim may bloom), and the gold writes its mark (5) into that alpha too — the metal programs and the stone's gold texels off the floors' up-facing faces, opaque materials only ([SKY_CITY.md §14.3](../contracts/SKY_CITY.md#143-the-interfaces-it-added)). Four programs on Aurelis ([SKY_CITY.md §13.3](../contracts/SKY_CITY.md#133-the-interfaces-it-added)), the same four since the gilding. |

Custom `ShaderMaterial`s (no patching): `Water` surface, waterfall sheet and pool, flame body and
glow (`props/Flame.js`, billboarded to `uCameraYaw`), `Particles`, `GodRays`, `Sky`, and every
PostFX pass. Fogged custom shaders set `fog: true`, include three's fog chunks and put
`uFogStart: globalUniforms.uFogStart` into their uniforms — which is why the fog-start patch
reaches them too (without the patch no program declares `uFogStart` and three skips it).
*The Bells of Evermere* (2026-10-22) added none to a level that does not use it: the `Sky`'s aurora
is a branch behind `uAurora` (0 elsewhere, the same program), the thaw and the ice are the patches
above (a frozen level only), the flame batch draws the braziers' cold fire with its own palette in
the batch's program, and the combat's new pieces (`SpectralBells`, the pack's marker styles spliced
into the one `GroundMarkers` program) exist only where they are used and are warmed at load.
The sky city (2026-10-28) added none to such a level either: its custom shaders — the cloud sea, banks, wisps and distant
world (`luminati:sky-cloud-sea`, `-cloud-bank`, `-cloud-wisp`, `luminati:sky-distant`), the falls
into the void (`luminati:sky-fall`, one program for all), the magic's glows (`luminati:sky-glow`) and
beam (`luminati:sky-beam`, two programs) — and its one new Lambert variant (`sky_rune`: alpha-tested
with an emissive map) exist only on a level that loads the sky kit, are made while the world builds
and compile in its warm-up; every other sky material is a library Lambert of an existing feature set
(`world/sky/materials.js`). Its materials-and-light pass (2026-10-29) added, again only there, the sky
sheen's four patched programs (above) and the floor reflections' three (`luminati:sky-reflect-march`
and `-composite`, two full-screen passes in PostFX's scene stage, and `-pools`, the pools' mask
drawn with the scene; [§8.2](#82-passes)), all compiled at load: Aurelis 66 programs at load = after.
Its gilding pass (2026-11-04 – 05) added two more there, the gold's warm bounce's key and blur
(`luminati:sky-bounce-key`, `-blur`: full-screen passes inside the scene stage, compiled by its
`warmup`): Aurelis 68 at load = after (`?look=cinematic` 72); its gold, polish and crease are code in
existing programs.

---

## 5. Shadows

One directional light (`LightingSystem.sun`) casts; point lights never do.

| Parameter | Value | Where |
| --- | --- | --- |
| Map | 2048 × 2048 (`shadowMapSize`) | `LightingSystem` |
| Frustum | Orthographic, half-size `shadowExtent` (engine default 22; **game 26**; editor `clamp(camera distance × 0.75, 18, 70)`); near 1, far `lightDistance × 2.4` = 168 (`lightDistance` 70) | `LightingSystem`, `Game.init`, `Viewport3D._update` |
| Filter | PCF, `shadow.radius` lerped from 2.5 (day) to 3.2 (night) | `shadowRadius` |
| Bias | `bias −0.0002`, `normalBias 0.055` (acne-free on pixel textures) | |
| Intensity | Palette `shadow` (1 by day, 0.85–0.95 at sunrise / sunset, 0.35–0.6 through dusk, night and pre-dawn) | `sh.intensity` |
| Centre | The follow target (the player; editor: the camera focus), pushed forward by `min(distance × shadowForward, extent / 2)` along the camera's horizontal view direction (`shadowForward 0.22`: a tilted camera sees more ground beyond its focus than before it) | `_placeSun` |
| Texel snapping | The centre is snapped to whole shadow texels in light space (texel = 2 × extent / 2048 ≈ 0.025 units in the game), so moving the camera never makes shadows shimmer | `_placeSun` |
| Direction | The sun by day, the moon at night, blended in azimuth / elevation during twilight; elevation softly clamped to 10°–68° so shadows never become infinitely long | `_computeDirections` |
| Toggle | `settings.shadows = false` sets `shadow.intensity = 0` and `autoUpdate = false` (no `castShadow` change → no recompile) | `_apply` |
| Big levels | `setShadowDepthRange(60, 45)` limits the frustum depth around its centre (near 10, far 115; the depth bias is rescaled so it stays the same in world units); opaque props and cliffs cast through merged shadow-only proxies; sprite proxies draw in the shadow pass only | `Game.init`, `World.build` |

Sprites cast full silhouettes regardless of the camera: `Sprite3D.update` turns the shadow proxy
about Y to face `uSunDirection`, and its depth material uses the sprite's current frame with
alpha test. Leaf cards and foliage do the same in their depth materials. Receivers skip their own
proxy through the shadow-lookup offset, so a billboard never shadows itself. A soft blob decal
(`blobShadow`) adds contact darkening under the feet.

While the clock runs, the light direction rotates, so a slight shadow crawl is unavoidable;
with the clock stopped (`environment.clock: false`, or the editor) shadows are fully stable.

---

## 6. Lighting: the 24-hour model

### 6.1 The palette

[`LightingSystem`](../../src/engine/lighting/LightingSystem.js) interpolates
`DEFAULT_KEYFRAMES` with a **cyclic monotone cubic (PCHIP)** spline in linear colour space — smooth,
never overshooting, wrapping at midnight. Each keyframe drives the sky gradient (`top`, `horizon`,
`bottom`), the directional light (`sun`, `sunI`), the hemisphere light (`hemiSky`, `hemiGround`,
`hemiI`), fog density (`fog`), tone-mapping exposure (`exp`), `night` (→ `uNight`), `moon`
(0 = light follows the sun, 1 = the moon), shadow intensity (`shadow`), the sky's sun glow
(`glow`) and cloud cover (`clouds`).

| t (h) | Name | sun · sunI | hemiI | fog | exp | night | moon |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0.0 | night | `#7294ff` · 0.85 | 1.12 | 0.011 | 1.30 | 1 | 1 |
| 4.3 | late night | `#7a98ff` · 0.72 | 1.10 | 0.0115 | 1.30 | 1 | 1 |
| 5.25 | pre-dawn | `#a0a6ea` · 0.16 | 1.05 | 0.014 | 1.26 | 0.86 | 1 |
| 6.1 | pink dawn | `#ff7c6a` · 2.3 | 0.98 | 0.012 | 1.08 | 0.3 | 0 |
| 6.9 | sunrise | `#ffb88a` · 2.8 | 1.05 | 0.013 | 1.06 | 0.06 | 0 |
| 8.0 | morning | `#ffe6c0` · 3.2 | 1.05 | 0.011 | 1.02 | 0 | 0 |
| 12.2 | noon | `#fff4e2` · 3.5 | 1.10 | 0.009 | 1.00 | 0 | 0 |
| 15.3 | afternoon | `#ffe0b0` · 3.6 | 1.10 | 0.0095 | 1.00 | 0 | 0 |
| 17.2 | golden hour | `#ffb466` · 6.0 | 1.45 | 0.0098 | 1.12 | 0 | 0 |
| 18.45 | sunset | `#ff8050` · 3.1 | 1.20 | 0.0112 | 1.12 | 0.22 | 0 |
| 19.25 | purple dusk | `#c07aaa` · 0.3 | 1.15 | 0.013 | 1.28 | 0.62 | 0 |
| 20.05 | blue hour | `#7090f4` · 0.38 | 1.08 | 0.0125 | 1.28 | 0.92 | 1 |
| 21.4 | night | `#7294ff` · 0.82 | 1.12 | 0.011 | 1.30 | 1 | 1 |

The game (and the editor preview) merge [`KEYFRAME_OVERRIDES`](../../src/game/config.js) by
keyframe name: brighter, bluer nights (`night` / `late night`: `hemiI` 1.6 / 1.55, `sunI` 1.0 /
0.9, `exp` 1.36; `blue hour` `hemiI` 1.5, `exp` 1.36), more light in the dusk trough (`sunset`
`hemiI` 1.45, `exp` 1.2; `purple dusk` `sunI` 0.85, `hemiI` 1.62, `exp` 1.46), and a cooler golden
hour fill (`hemiGround #7a6058`, `hemiSky #6a80d4`) so long shadows lift toward teal instead of
muddy brown.

The derived per-frame outputs: `sun.color / intensity` (× `settings.sunMul`), `hemi` colours /
intensity (× `ambientMul`), `fog.color` = horizon, `fog.density` (× `fogMul`),
`renderer.toneMappingExposure` (× `exposureMul`), `sky.setState(...)`, and the global uniforms
`uNight`, `uSunDirection`, `uSunColor` (= sun colour × intensity / 3.5), `uFogColor`.

### 6.2 Sun and moon paths

Each body moves on a tilted circle (`celestialDirection(hours, { noon, lat, dec })`), rotated about
Y so that at `refTime` it sits at `refAzimuth` (azimuth φ ↦ `(sin φ, cos φ)`, 0 = +Z = camera
side). Engine defaults: sun `{ noon 12.4, lat 45, dec 5, refTime 17.2, refAzimuth −125 }`, moon
`{ noon 23.6, lat 45, dec 2, refTime 0, refAzimuth 140 }`. The game passes
`SUN_PATH = { noon 12.6, lat 32, dec 14, refTime 17.2, refAzimuth −112 }` — at golden hour the sun
is ≈ 25° up behind-left of the default view, shadows rake toward the lower right without
swallowing the plaza — and `MOON_PATH = { refAzimuth: 40 }`, so the moon keys the night from the
front-right (camera side) and faces the camera sees are moonlit.

### 6.3 Point lights, the pool and emissives

- `addPointLight({ position, color 0xffb46b, intensity 8, distance 8, decay 2, flicker 0.3,
  nightOnly true, dayIntensity 0.15, seed, flickerSpeed 2.6 })` returns a handle. Per frame:
  `intensity × (nightOnly ? lerp(dayIntensity, 1, night) : 1) × flicker × pointLightMul × fade`,
  where flicker = `max(0, 1 + flicker × (fbm − 0.5) × 1.7)` — smooth noise, not random jitter.
- **The point-light count is fixed at load and never changes** (it is part of every lit program).
  `LightPool` (`size: 12`) creates the game's lights: with ≤ 12 descriptors one permanent light
  each (exactly the parameters a hand-wired light would get — so sample-hamlet has 6 point
  lights, Brightwater Crossing 10, Emberfall 12), with more exactly 12 shared ones: re-ranked
  every 0.2 s among descriptors whose sphere touches the view, handed over with 0.35 s fade-out /
  fade-in. For nightOnly descriptors without their own `dayIntensity` the pool uses 0.05; the
  demo's `Weather` sets every nightOnly light's day level to `lerp(0.05, 0.45, overcast)`
  (≈ 0.34 in rain, ≈ 0.30 in snow: lamps glow on grey days). The editor uses the same pool with
  `fixed: true`, so it always creates 12 ([§10](#10-how-the-editor-renders)). Scoring details:
  [PERFORMANCE.md §3.5](PERFORMANCE.md#35-lightpool). Beside the lamps the game always has the 4
  combat VFX lights (`VfxLights`, [lighting.md §4.1](modules/lighting.md#41-vfxlights-the-combat-vfx-lights)):
  made by `Game.init` before the first level, parked at intensity 0 while free (exact zeros), so
  every lit program loops over the lamps + 4.
- **Emissives** — `registerEmissive(material, { day 0, night 1.6, flicker })` sets
  `emissiveIntensity = lerp(day, night, nightFactor)`, optionally × `lerp(1, flickerFactor, 0.6)`
  so lantern glass flickers with its light. Windows and lantern glass are registered by `World`;
  every character / critter sprite gets a small warm fill (`SPRITE_FILL` day 0.05 → night 0.03,
  emissive `#ffe9d2`, [`config.js`](../../src/game/config.js)).
- The lantern-glass material's albedo is dimmed to 0.5 while lamps are unlit (`Weather.update`).

### 6.4 Weather on top of the palette

[`Weather.update`](../../src/game/Weather.js) runs after `LightingSystem.update`, so it can
modify what the palette produced without accumulating (the per-weather values and the functions
that apply them live in [`WeatherLook.js`](../../src/game/WeatherLook.js), which the editor preview
uses too — [§10](#10-how-the-editor-renders)): it blends per-weather multipliers
(`clear`, `rain`, `snow`) into `lighting.settings` (`sunMul`, `ambientMul`, `fogMul`,
`exposureMul`), writes `uWind` / `uWindStrength`, shifts the grade temperature and saturation,
greys the fog, sun and hemisphere colours (and `uFogColor`, `uSunColor`) toward an overcast tint,
fades god rays and particle areas, raises lamp and window day glow, calms the water at night and
drives `snowCover` (builds over ~15 s of snowfall, melts in ~8 s). `T` glides time over 2 s
between presets (dawn 6.5, midday 12.5, golden hour 17.2, dusk 18.9, night 22.5). On a sky level
(2026-10-29) the grade's temperature and saturation start from the level's own base and the day
exposure follows how open the camera's view is (`levelGrade`, `levelExposure`, `vistaWeight`), and
since the materials-and-light pass's third round the sky fill (`hemi.color`, `levelFill`) too, under
a high sun, while rain thickens the fog and lifts the exposure by its blend (`levelRain`:
[GAME.md §9](GAME.md#9-weather--time-glides-and-weather-blending)).

---

## 7. Fog and atmosphere

- **Fog**: `FogExp2`, colour = the palette's horizon colour (the sky dome's horizon too, so
  geometry melts into the sky). Density = palette `fog` × `settings.fogMul`. In the game
  `fogMul = weather.tuning.fogMul (2.0) × weather fog (rain 2.1, snow 1.9) × zoomFog × levelFog`,
  where `zoomFog = clamp(((30 − 7) / (rigDistance − 7))², 0.4, 1)` thins the fog when zoomed out
  (with the level's camera distance in place of 30) and `levelFog = environment.fogScale` (default
  1). The fog-start patch ([§4](#4-materials-and-shader-patches)) keeps the first `distance − 7`
  units fog-free (the level's camera distance; in a campaign each level's own — the `uFogStart`
  uniform is set on every travel). The editor has no fog-start patch; it sets density ≈ `0.2 / camera distance`
  (× 0.55 in game-camera mode). On a sky level (2026-10-29) the fog colour is the horizon turned
  toward a lavender haze at its own luminance, faded in with the sun's height (`LightingSystem.setHaze`,
  `SKY_LIGHT.haze` through `Climate.showSkyLight`; [lighting.md §3.3](modules/lighting.md#33-methods)):
  `uFogColor` follows, so the cloud sea and the far scenery fade into the same air; the dome keeps
  its horizon. Without a haze (every other level) the fog colour is the horizon's, as before.
- **Sky** (`Sky`, radius 180, follows the camera): gradient, HDR sun halo and pixel sun disc
  (`sunIntensity 9` so it blooms), pixel moon, twinkling stars at night, sun-tinted pixel clouds
  and a "sea of clouds" haze below the horizon (`lowerClouds`, 0.25 in the game; on a sky level
  `environment.sky.lowerClouds`, 0.8 without one — the backstop behind the cloud sea far out, set
  per level by `Climate.applyClimate`). At the default camera mostly the horizon band is visible. A
  sky level also swaps the 24 h palette for the sky city's (`SKY_KEYFRAMES`,
  [GAME.md §3.15](GAME.md#315-the-sky-city-the-sky-look-and-camera-vistas)): keyframes only, no
  light or program changes; and since 2026-10-29 the dome's look (`SKY_DOME`, `Climate.showSkyDome`:
  `horizonExponent` 0.28 — a narrow pale horizon under an azure that reaches down to ≈ 10° — and
  `cloudBand` 0.7 — whiter, fuller day clouds 8–30° up), uniforms whose defaults draw the dome bit
  for bit as before ([lighting.md §5](modules/lighting.md#5-sky)).
- **God rays**: each shaft is one additive quad billboarded around its own axis, following the
  live sun azimuth with a steepened elevation (`steepness 0.45`), coloured by `uSunColor`, fading
  with `uNight`, fog, a high sun and camera proximity. The game uses `gain 0.2`; `Weather` scales
  `godRays.intensity` so shafts peak around golden hour (≈ 17.3 h) and a little at dawn. On the
  canvas (no PostFX) the blending switches to a screen blend at draw time — blending is not part
  of the program key, so this never recompiles.
- **Particles**: stateless GPU emitters (position from instance id + seed + `uTime`), one draw
  call each; `rain` / `snow` follow the camera. Additive glows use HDR colours > 1 so they bloom.

---

## 8. The PostFX chain

[`PostFX`](../../src/engine/render/PostFX.js) drives its passes by hand (no `EffectComposer`) so
each stage can be skipped cheaply and every setting in `postfx.settings` is read live each frame.
`render()` also re-syncs its targets to `renderer.getDrawingBufferSize()` every frame, so resize,
pixel-ratio and `renderScale` changes need no call.

### 8.1 Render targets

All are `HalfFloatType` RGBA with linear filtering (`makeTarget`).

| Target | Size | Contents |
| --- | --- | --- |
| `sceneTarget` (`_sceneRT`) | full | The scene, `samples` × MSAA (constructor default 4; the game uses 4, or 2 when the drawing buffer exceeds 1.8 MP) with a `DepthTexture` (`UnsignedIntType`) resolved by blit. `postfx.depthTexture` exposes it. |
| `_prefilterRT` (MRT, 2 attachments) | ½ (`dofScale` 0.5) | [0] colour + signed CoC, [1] highlight energy + isolation |
| `_gatherRT`, `_tentRT`, `_nearBokehRT` | ½ | Gathered blur, tent-filtered blur (+ far bokeh discs), near bokeh layer |
| `_hdrRT` | full | DOF composite; bloom blends into it |
| `_ldrRT` | full | `OutputPass` result (tone-mapped sRGB), input of the grade |
| UnrealBloomPass internals | bright pass ½; 5 blur mips ½ … 1/32 | Bright pass and separable blurs (three's `nMips = 5`) |
| `PostFX.streak0` … `streak4` (`_cine.targets`) | ¼ | Cinematic stage only, made at its first use: the streak prefilter (then the composite the grade adds), the four horizontal blur levels |
| the floor reflections' `_half`, `_out` (a scene stage's own) | ½ (NEAREST), full | Sky levels only (2026-10-29): the march's hit colour and weight; the composite — the scene with the floors' reflections —, which the DOF, the bloom and the output read in place of `sceneTarget` (≈ 14 MB at 1600 × 900; freed when the game leaves the sky level) |

### 8.2 Passes

| # | Pass | Timer label | What happens |
| --- | --- | --- | --- |
| 1 | Scene | `scene` | `renderer.render(scene, camera)` into `sceneTarget` (the shadow pass runs inside it). Draw statistics of just this render are kept in `postfx.sceneInfo`. |
| 1b | Scene stage (sky levels only; `setSceneStage`) | `reflect` | *2026-10-29.* The floor reflections ([SKY_CITY.md §13.3](../contracts/SKY_CITY.md#133-the-interfaces-it-added)): `beforeScene` (inside the `scene` timer) raises `SHEEN_MASK`, so the floors write `1 − reflectivity` (≤ 1) and the pools' mask adds 32 over the water's alpha during pass 1 (1 … 9: nothing reflects, an additive glow's alpha² adds there; 9 and over: a pool); then a ½-res march against the resolved depth (one ray per 1/16-u floor texel where a texel is at least 3 px on screen, from each pixel's own point on the far floor) and a full-res composite (the far floor read bilinearly, a near texel's coherence filter along the ray and across it, the hit in place of the sky sheen's environment, alpha 1) into the stage's own target, which every pass below reads instead of `sceneTarget`. 0.32–0.65 ms at 1600 × 900 on the GTX 1060's boost clock (0.32–0.55 before the pass's third round). *2026-11-04 – 05, the gilding pass* ([SKY_CITY.md §14.3](../contracts/SKY_CITY.md#143-the-interfaces-it-added)): during pass 1 the gold writes its mark, 5, into the alpha (still "nothing reflects"); after the march the gold's warm bounce keys on the mark at ½ resolution (one value per 2 × 2 block) and blurs it (two passes into R8 targets), and the composite adds the marble's crease (16 depth reads) and the bounce's warm tint beside the gold — off floors, pools and up-facing surfaces, inside the city's box (`setCity`), the bounce by day only. Five programs; +0.14 … +0.23 ms over `523da2d`'s at the boost clock, 0.51–0.78 ms in seven views (the gilding's QA: three alternations, `timingsMin`; the crease 0.043–0.079 and the bounce 0.065–0.101 by stripping). Off a sky level there is no stage and nothing changes. |
| 2 | DOF prefilter (½, MRT) | `dof` | 2 × 2 layer-aware downsample; CoC from linear depth; highlight energy above `bokehThreshold / toneMappingExposure`, scaled by isolation (lone specks become bokeh balls, broad bright areas stay in the gather). |
| 3 | Gather (½) | `dof` | Golden-angle spiral "scatter-as-gather" with 48, 64 or 96 taps — the smallest bucket ≥ 0.3 taps / px² of the blur disc, capped by `maxTaps`. Background layer limited by min(centre CoC, tap CoC) (sharp content never bleeds backwards); near layer with an opacity estimate so the foreground spills softly over focused content. |
| 4 | Tent (½) | `dof` | 3 × 3 CoC-aware tent hides the sparse sampling pattern. |
| 5 | Bokeh sprites (½) | `dof` | One point sprite per 2 × 2 reduced-res block; each highlight texel is scattered as an anti-aliased disc of its own CoC (`bokehBoost` gain): far discs into the blurred layer, near discs into their own layer. `dof.bokehSprites = false` → pure gather. |
| 6 | Composite (full) | `dof` | Full-res CoC; bilateral upsample of the blurred layer mixed over the untouched scene by a smooth function of the CoC — **in-focus pixels stay pixel-exact**; a 12-tap full-res disc blur for small CoCs (≈ 0.3–4 px) keeps the focus falloff gradual; near bokeh on top. |
| 7 | Bloom | `bloom` | `UnrealBloomPass` with Luminati's bright pass swapped in (`BloomBrightPassShader`): subtractive quadratic soft knee (`knee`), NaN-scrubbed, clamped at `maxBrightness 24` so single hot pixels cannot flicker. Only energy above `threshold` blooms. `warmth` tints the wider mips warm. The result is blended additively back into the HDR buffer. If DOF is off, the resolved scene is first copied to `_hdrRT` (an MSAA buffer cannot be blended into after its resolve). |
| 8 | Streaks (¼; cinematic stage only) | `streaks` | Only with `cinematic.enabled`, bloom running and `cinematic.streaks > 0`: from the bloom's bright pass, a ¼-res prefilter with a second threshold, four horizontal blurs and a composite; no full-resolution pass — the grade adds it ([CINEMATIC_LOOK.md §4.2](../design/CINEMATIC_LOOK.md#42-the-streaks)). |
| 9 | Output | `output` | three's `OutputPass`: ACES tone mapping (on a sky level Neutral, [§2](#2-renderer-setup)) with `toneMappingExposure`, sRGB encode → `_ldrRT` (or straight to the canvas when the grade is off). |
| 10 | Grade (display space) | `output` | Radial chromatic aberration + unsharp-mask sharpen → exposure multiply → white balance (temperature / tint, luma-preserving) → contrast around 0.5 → saturation → split toning (shadows / highlights tints by luminance; the highlights tint × `highlightsLift` at its upload, 1 by default, and spared on warm, saturated colours by `highlightsWarm`, 0 by default — a branch on the uniform, bit for bit at 0; no program of its own, and the term costs nothing measurable either way: KNOWN_ISSUES REN-15) → aspect-aware elliptical vignette toward a warm brown → luminance-weighted film grain (pattern changes at 24 fps) → 8 × 8 ordered dither against banding → canvas. With the cinematic stage on, its `CINEMATIC` variant (its own program): + the streaks, orange & teal, a print curve, film grain instead of the pixel grain ([CINEMATIC_LOOK.md §4.3](../design/CINEMATIC_LOOK.md#43-the-cinematic-grade-variant)). |

Bokeh sprites (pass 5) take the cinematic stage's `bokehSquash` as upright ovals of the same
energy while the stage is on, round discs otherwise. The stage's programs and targets are made on
its first use, so a page without it compiles and allocates nothing more.

`settings.enabled = false` renders the scene straight to the canvas (the renderer then tone-maps;
no scene stage runs, so on a sky level the floors write no mask and the canvas's alpha stays 1).
`dof.debug = true` draws the CoC view straight to the screen (near amber, far blue, in focus
green, near spill magenta) and skips bloom and grade.

### 8.3 The circle of confusion

```
z   = linear view depth,  dz = z − focusDistance
t   = smoothstep( (|dz| − focusRange/2) / (1.5 · focusRange) )      // 0 inside the focus band
coc = (dz < 0 ? −nearScale : farScale) · t
tilt-shift: outside the screen band tiltCenter ± tiltWidth/2 (uv.y), |coc| ≥ tiltShift,
            ramped in over tiltFeather (uv); sign = depth side (or screen side inside the band)
maxBlurPx = maxBlur · renderHeight / 1080        // renderHeight = drawing-buffer height
CoC_px = coc · maxBlurPx
gather radius (½-res px) = max(1, maxBlurPx · max(nearScale, farScale, tiltShift) · dofScale)
taps = smallest of 48 / 64 / 96 with taps ≥ 0.3 · π · radius², capped by maxTaps
```

Worked example (the game at 1600 × 900, pixel ratio 1): `maxBlurPx = 13 · 900 / 1080 ≈ 10.8`,
radius `≈ 10.8 · 1.5 · 0.5 ≈ 8.1`, wanted taps `≈ 62` → 64. At 1080 px the wish is ≈ 90 taps, so
the `maxTaps: 64` cap applies.

The focus follows `setFocus(distance)` at `focusSpeed` (1/s) while `autoFocus` is on. The game
focuses on the **player's chest** (`_playerFocusDistance`: view depth of player + 0.9 units)
while playing — the rig's focus point is clamped by the camera bounds and would drift off the
player near map edges — and on `rig.focusDistance` on the title screen.

### 8.4 Settings: defaults and the tuned values

The game writes its **post look** at init (`Game._tunePost`): the diorama look on every page,
and with `game.html?look=cinematic` — or on a campaign whose campaign.json sets
`look: "cinematic"`, unless the URL says `?look=diorama` — the cinematic look on top of it
(`CINEMATIC_LOOK` in [`CinematicLook.js`](../../src/game/CinematicLook.js)); a level may set its
own `cinematic.streaks` on that look (`environment.cinematic`, `applyLevelLook` per level: the
night festival of *Vanquish* 0.27) and, since 2026-10-22, its `cinematic.streakThreshold` (1.2–3;
*The Bells of Evermere*'s levels 2–3, so sunlit snow does not streak). In a fight the combat
look eases `cinematic.streaks` to 0.35 × the value below and back
([COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) V21). "Default" in the game's columns means the
PostFX default.

| Setting | PostFX default | Game: diorama (`Game._tunePost`) | Game: `?look=cinematic` (`CINEMATIC_LOOK`) | Editor preview (`Viewport3D._setPostFX` / `_render`) |
| --- | --- | --- | --- | --- |
| constructor | `samples 4, dofScale 0.5, maxTaps 96` | `samples 4` (2 above 1.8 MP), `maxTaps 64` | same | same as the game |
| `dof.focusRange` | 5 | 6 | 6 | game camera 6, else `clamp(distance × 0.3, 6, 40)` |
| `dof.maxBlur` (px @ 1080p) | 12 | 13 | 15 | game camera 13, else 10 |
| `dof.nearScale` / `farScale` | 1.4 / 1.0 | 1.5 / 1.15 | 1.5 / 1.15 | 1.4 / 1.1 |
| `dof.tiltShift` | 0.35 | 0.42 | 0.5 | game camera 0.42, else 0.26 |
| `dof.tiltCenter` / `tiltWidth` | 0.52 / 0.28 | 0.5 / 0.3 | 0.5 / 0.26 | 0.5 / 0.34 |
| `dof.bokehBoost` | 1.5 | 1.6 | 2.0 | 1.5 |
| `dof.bokehThreshold` / `tiltFeather` / `focusSpeed` | 1.5 / 0.3 / 4 | defaults | defaults | defaults |
| `bloom.strength` / `radius` / `threshold` | 0.55 / 0.55 / 0.82 | 0.5 / 0.58 / **1.05** | 0.6 / 0.7 / 0.95 | 0.5 / 0.58 / 1.05 |
| `bloom.knee` / `warmth` | 0.35 / 0.25 | defaults | default / 0.6 (a warm, halation-like glow) | defaults |
| `grade.exposure` | 1.0 | 1.03 | 1.0 | 1.03 |
| `grade.contrast` | 1.08 | 1.04 | 1.12 | 1.04 |
| `grade.saturation` | 1.12 | 1.3 (then `Weather`: + weather offset − 0.22 × night) | 1.02 (then `Weather`, likewise) | 1.26 |
| `grade.temperature` | 0.08 | 0.04 (then `Weather`: + weather offset) | 0.06 (then `Weather`) | 0.04 |
| `grade.tint` | 0 | 0 | 0 | 0 |
| `grade.shadowsTint` | [0.02, 0.04, 0.08] | [−0.04, 0.05, 0.15] (teal-lifted shadows) | [−0.05, 0.035, 0.11] | [−0.04, 0.05, 0.15] |
| `grade.highlightsTint` | [0.06, 0.03, −0.02] | default | [0.07, 0.025, −0.05] | default |
| `grade.vignette` / `vignetteSoftness` / `vignetteRoundness` | 0.5 / 0.55 / 0.65 | 0.55 / default / default | 0.85 / 0.6 / 0.85 | 0.45 |
| `grade.vignetteColor` | [0.05, 0.025, 0.04] | default | [0.02, 0.025, 0.035] | default |
| `grade.grain` / `grainSize` | 0.035 / 1 | 0.03 / 1 | 0.06 / 1.6 (film grain) | 0.02 |
| `grade.chromaticAberration` / `sharpen` / `dither` | 0.0015 / 0.15 / 1 | defaults | 0.002 / defaults | defaults |
| `grade.highlightsWarm` (2026-10-29) | 0 | default (a sky level: 1, below) | default | default |
| `grade.highlightsLift` (2026-11-04) | 1 | default (a sky level: Weather's lift by the view, below) | default | default |
| `cinematic.enabled` | false | false | **true** | false |
| `cinematic.streaks` / `streakThreshold` | 1.0 / 1.0 | — | 2.2 (a level's `environment.cinematic.streaks` when it has one) / 1.0 (a level's `environment.cinematic.streakThreshold` when it has one) | — |
| `cinematic.streakTint` / `streakTintMix` | [0.25, 0.5, 1.0] / 0.85 | — | defaults | — |
| `cinematic.bokehSquash` / `tealOrange` / `filmCurve` / `grainChroma` | 1.6 / 0.3 / 0.25 / 0.3 | — | defaults | — |
| `cinematic.black` / `white` | [0.025, 0.035, 0.045] / [0.97, 0.955, 0.92] | — | defaults | — |

Why the game's bloom threshold is above 1: at 0.82 sunlit sprites, white hair and waterfall spray
bloomed like lamps; at 1.05 only lantern glass, flames, glints and bokeh balls do. With the game's
DOF values the gather uses 64 taps at 900–1080 px height (the budget cap).

**A sky level's post look** (2026-10-29, the sky city's look pass; `SKY_POST` in
[`sky/SkyLook.js`](../../src/game/sky/SkyLook.js),
[GAME.md §3.15](GAME.md#315-the-sky-city-the-sky-look-and-camera-vistas)). `Climate.applyClimate`
writes it before the level builds and gives the page's own values back, exactly, on any other
level: the renderer's `NeutralToneMapping` on either look, and on the diorama look
(`showSkyGrade`) `grade.exposure` 1.0, `vignette` 0.1, `grain` 0, `chromaticAberration` 0,
`highlightsTint` `[0.0234, 0.0312, 0.0429]` (since the gilding pass, × 1.3; `[0.018, 0.024, 0.033]`
since the materials-and-light pass's third round) with `highlightsWarm` 1 and `shadowsTint`
`[0.022, 0.015, 0.026]` (since that third round; its second's highlights `[0.012, 0.016,
0.022]` greyed the gold, and the look pass's `[0.01, 0.005, 0]` and `[0.03, 0, 0.07]` turned the
plants' and the gold's darks purple); `Weather` takes the grade's
temperature / saturation base 0 / 1.28 in an opened view (a vista at full weight, a title camera
with its own look) and the page's 0.04 / 1.3 on the plain diorama camera under a high sun, whose
day exposure it also lowers (× 0.81, its sky fill × 1.12 since the gilding pass, its highlight lift
× 0.8 — `grade.highlightsLift`, Weather's `levelLift`; an opened view's × 0.965 and its sky fill
× 0.9, those trims taken back where the camera faces the sun — `levelShade` —, under a high
sun too). The bloom keeps 1.05: the keyframes' exposures, tuned for
the Neutral curve (≈ 1.45 × the ACES look's by day — Neutral has no 1 / 0.6 pre-scale, and the
grade's 1.03 moved into them), make the display's white, never brighter linear colours. With
`?look=cinematic` the film grade stays over the Neutral curve, with no view exposure. The editor's
preview takes the curve and keeps its own grade.

Why the cinematic look's numbers: [CINEMATIC_LOOK.md §3](../design/CINEMATIC_LOOK.md#3-the-ingredients).

Everything above is live-tunable in the debug panel (`` ` `` / F1 → *Post FX*, the stage in
*Cinematic*), and in the PostFX
sandbox ([`sandbox/postfx.html?gui`](../../sandbox/postfx.html)):

![The PostFX sandbox: a tilt-shift band around the characters, bokeh discs from the lamps and fireflies, bloom and vignette](../assets/screenshots/module-postfx-sandbox.jpg)

---

## 9. Warm-up: no shader compiles during play

three.js compiles a program the first time a material is drawn with a given set of **program
parameters** — including the render target it draws into (canvas = sRGB output variant, render
target = linear variant), the number of lights, fog, and `customProgramCacheKey`. A synchronous
compile is a 50–300 ms hitch. Luminati's rules and the load sequence that follows them:

1. **Stable parameters.** The point-light count is fixed before the first frame (≤ 12 lamps + the 4 combat VFX lights, see
   [§6.3](#63-point-lights-the-pool-and-emissives)); shadow toggles, silhouettes and weather
   effects change uniforms or render states, never defines; the snow patch is always compiled in;
   constant cache keys for patched materials.
2. **Fog start first.** `installFogStart` rewrites the fog chunks before any compile; the start
   itself is a uniform (`setFogStart`), so a level with another camera distance compiles nothing.
3. **Compile against the real target.** `Game._compileScene()` calls
   `renderer.compileAsync(scene, camera)` with `postfx.sceneTarget` bound. Compiling with no
   target bound (the canvas) builds the sRGB screen variants, which the HDR pipeline never uses,
   and leaves the real ones to compile synchronously in the first frame. The phase-2 review found
   exactly that in Emberfall: only 47 of 84 programs existed after the old warm-up, the other 37
   compiled inside the first frame (3.1–3.3 s) and two more at the first rain / snow (54 ms
   frames). With this rule plus rules 6 and 7 the count dropped to 57 (the unused screen variants
   are gone), stays at 57, and play starts with no frame over 60 ms.
4. **Start early, in parallel.** The first `compileAsync` starts right after `World.build`
   (`KHR_parallel_shader_compile`) while villagers, weather and UI are created; a second one
   covers what those added.
5. **Everything that appears later exists at load.** Rain and snow emitters are created at load
   (intensity 0) and forced to intensity 1 during the warm-up; the burst pools that are created on
   first use — running `footstep` dust always, waterfall `splash` and `sparkle` when the level has
   a splashing waterfall — are primed with one particle at y = −1000 before the compile.
6. **PostFX variants.** `postfx.warmup()` draws every pass once into the kind of target it uses at
   runtime: all gather tap buckets up to `maxTaps`, prefilter, tent, composite, the CoC debug
   view and the grade (to the canvas), the copy pass, the bokeh sprites, bloom and output — and,
   only while `settings.cinematic.enabled` is true (the game applies the cinematic look —
   `?look=cinematic` or a campaign's `look` — in `init`, before it), the cinematic stage's streak prefilter, blur and composite and its grade variant.
   The look is the page's: a campaign's travel keeps the compiled stage. Switching the stage on
   later from the debug panel compiles its programs at its first frame (a hitch).
7. **Real frames behind the loader.** `Game.start()` draws 5 frames (`WARM_FRAMES`) with rain
   and snow forced on while the loading screen is still up — ANGLE finishes some programs only at
   their first real draw, and the shadow-depth variants are only built by the shadow pass.
   `src/main.js` awaits `game.warmedUp` before fading the loader.
8. **Every shadow-depth program, not only the spawn's.** `compileAsync` builds no shadow-pass
   programs, and the shadow pass builds a caster kind's depth program only when a caster of that
   kind is inside the sun's shadow frustum — on a level whose spawn has none of a kind nearby, a
   mid-game compile (KNOWN_ISSUES REN-13: Gildhaven's pines). Before the warm-up frames
   `Game._primeShadows()` adds one proxy per depth-program variant of the level's casters
   (`ShadowCasters.primeShadowPrograms`: the smallest caster of each variant, sharing its geometry
   and materials, far below the world, drawn by the shadow pass only) and disposes them once the
   frames are drawn; `swapLevel` does the same behind the fader.

Result (review measurements): 57 programs for Emberfall (54 for sample-hamlet, 57 for Brightwater
Crossing in a re-check for this page) and 59 for Starfall Vale (56 before its waterfall-spray
burst pools were primed at load — the Starfall review found a 100–300 ms spray compile on the
first approach to a waterfall), stable through time presets, weather, the world map, photo mode
and dialogs; no frame over 45 ms on Emberfall's first rain, snow or dialog. Combat levels add
`combat.warmup(far)` before the compile: every enemy, boss and add sprite is already in the scene
(adds hidden), one `FxQuads` and one `GroundMarkers` instance are drawn at y = −1000 through the
warm frames, every sheet and the marker height texture are uploaded and every combat burst is
primed — Cinderwatch Pass has 63 programs at load and exactly 63 after a full fight
(`sandbox/combat.programs.json`; 67 = 67 with `?look=cinematic`, the stage's four). With the shadow primer (rule 8) every level's count at load equals
the count after visiting every part of it: Emberfall 57, sample-hamlet 54, Brightwater 57, Starfall
59 and Gildhaven 59 — also with its two spawn-side pines removed (`sandbox/gildhaven.shadows.json`;
58 → 59 on the first walk into High Town without the primer) — and the sky city's Aurelis 68 at
load and after the title, the glide into play, the vistas, six hours and rain (2026-11-05, after
its gilding pass; 66 = 66 after the materials-and-light pass, 59 = 59 after the look pass, 63 = 63
at integration; the sky kit's
shaders are made while the world builds, the sheen's are patched on before the scene compile, the
floor reflections' pools' mask is in the scene when it compiles and its four passes — the march,
the composite, the bounce's key and blur — compile in `postfx.warmup()`, and the Neutral output pass
is set before it all,
[PERFORMANCE.md §2.10](PERFORMANCE.md#210-aurelis-the-sky-city-128--128)). When you add a material that first
appears mid-game, create it (or a twin with the same parameters) during `init`, or prime it the way
the burst pools are primed; a new shadow caster kind present at load is primed automatically.

---

## 10. How the editor renders

The editor's [`Viewport3D`](../../src/editor/viewport3d/Viewport3D.js) uses the same `Engine`,
`LightingSystem` (with the game's `SUN_PATH`, `MOON_PATH` and keyframe overrides, clock paused,
time from the level or the sun slider) and, optionally, the same `PostFX`. Differences:

- **Render function** (`_render`): `lighting.lateUpdate()`, shadow planning, then either
  `postfx.render(dt)` (menu *View › 3D: diorama post effects*, `state.view.postfx`; created on first
  use and compiled in the background — the view renders directly until it is ready) or `renderer.render(scene, camera)`
  to the canvas. Then an **overlay pass**: when PostFX ran, the scene depth is copied into the
  canvas depth buffer with a full-screen quad (`DEPTH_COPY`), the selection outlines render,
  then `overlayScene` (grid, gizmos, tool previews) depth-tested against the scene.
- **Shadow throttling** (`_planShadows`): while a transaction is open the shadow map is
  re-rendered every 3rd frame (every 6th when the smoothed CPU frame time is above 11 ms) or at
  once when the sun / shadow camera moved; every frame otherwise.
- **Frame skipping**: during a stroke in the 2D map, or when frames are heavy (> 14.5 ms CPU),
  the 3D preview renders at half (or a third) rate.
- **Lights**: the engine `LightPool`, created in [`ObjectPreview.js`](../../src/editor/viewport3d/ObjectPreview.js)
  with `fixed: true` — always 12 THREE lights (spares parked at intensity 0), so an edit never
  changes the light count — fed with the game's descriptor list (`sanitizeLightDescriptors`) and
  run after the lighting update with the game's ranking, view test, 0.2 s re-rank and 0.35 s
  crossfades. For the same focus and view the preview lights the same lamps as the game, with
  the weather's overcast `nightDayIntensity` too.
- **Weather**: the level's `environment.weather` at its settled look, through the game's
  [`WeatherLook.js`](../../src/game/WeatherLook.js) — lighting multipliers, overcast colours, grade
  offsets (on the preview's own grade base), wind, lamp and window day glow and the lantern-glass
  level always; rain / snow, the extra haze, god rays × the weather factor and settled snow cover
  with the atmosphere preview. The terrain, outer ground, foliage and roofs carry the game's
  `SnowCover` patch from creation, so a weather switch compiles nothing. A frozen level
  (`environment.frost`) shows its frost's snow cover and, through the thaw kit loaded on first use,
  its iced water with the atmosphere on (`_previewFrost`); the sky shows the level's climate or
  season keyframes and its aurora (`showLevelSky`), not the aurora's light. A sky level shows the
  sky palette under its Neutral tone curve (on the direct render too: every lit material then
  compiles its Neutral variant) and the dome's look, with the preview's own grade and no view
  exposure; its magic keeps its day glow under an overcast preview, as in the game
  (`applyEmissiveDay(…, sky)`, 2026-10-29).
- **No fog-start patch**; the fog density follows the view
  (`fogMul` so that density ≈ `0.2 / camera distance`, × 0.55 in game-camera mode, × the weather's
  fog factor with the atmosphere on); the
  atmosphere preview (*View › 3D: particles & god rays*: dust, particle areas, god rays, ground
  foliage, the level's rain / snow and snow cover) is opt-in. Sprite shadow quads are shadow-pass-only on every
  level (`ActorPreview`), not only on big ones.
- **Warm-ups**: after the first build and after every load it compiles the scene for the canvas
  and for the outline-mask target in the background, plus every overlay material; a Place-tool
  ghost stays hidden until its programs (colour and shadow depth) are compiled.

---

## 11. Debugging the image

| Tool | How |
| --- | --- |
| Debug panel | `` ` `` or F1 in the game: *Time & Weather*, *Post FX* (every DOF / bloom / grade setting, CoC debug view), *Lighting* (sun, ambient, fog, exposure, point-light multipliers, shadows, flicker, shadow extent, cliff bounce), *Camera*, *Atmosphere*, *Render* (render scale, dynamic resolution). The stats overlay counts **every** pass of the frame (scene + ~20 post passes); use `postfx.sceneInfo` for the scene alone. |
| CoC view | `__game.postfx.settings.dof.debug = true` |
| Toggle stages | `__game.postfx.settings.enabled / .dof.enabled / .bloom.enabled / .grade.enabled` |
| GPU stage times | `__game.postfx.timings` (smoothed ms per `scene`, `dof`, `bloom`, `output`) and `timingsMin`; the game's `ResolutionGovernor` already enables them. See [PERFORMANCE.md §4](PERFORMANCE.md#4-how-to-measure). |
| Time / weather | `__game.setTime(h)`, `__game.setWeather('rain')`, `__game.weather.snowCover = 1` |
| Module sandboxes | `sandbox/postfx.html` (`?gui`, `?label`, `?freeze`), `sandbox/lighting.html` (`?t=`, `?speed=`), `sandbox/lighting_engine.html` (the real Engine + PostFX), `sandbox/sprite_runtime.html`, `sandbox/terrain.html` |

---

## 12. Rules for new visual code

- Use `MeshLambertMaterial` + pixel textures from `TextureLibrary` / `makePixelTexture` (NEAREST
  magnification, sRGB colour, `NoColorSpace` data) unless you have a reason for a custom shader.
- Reference shared uniforms by object (`shader.uniforms.uTime = globalUniforms.uTime`).
- Patch in `onBeforeCompile` and set a constant `customProgramCacheKey`; chain onto an existing
  patch the way `addSnowCover` does (call the previous `onBeforeCompile`, extend its key).
- Opaque or alpha-tested geometry must write depth (DOF reads the depth buffer); additive glows
  must not. An opaque effect that writes no depth needs `transparent: true` (or the sky covers it).
- Fogged custom shaders: `fog: true` + three's fog chunks + `uFogStart: globalUniforms.uFogStart`
  in the uniforms (then the fog-start patch applies; a copy of `THREE.UniformsLib.fog` made after
  the install carries it too, a fogged program with neither would fog from the camera).
- Make it cast shadows only if it changes a shadow; alpha-tested casters need a depth material with
  the same map / alpha test.
- Never add, remove or hide point lights after the first frame; add light descriptors to a level
  or `LightPool` instead (an effect takes one of the combat VFX lights, `World.acquireSpellLight`).
- Anything that can first appear mid-game must exist (or be primed) before the load-time compile.
- On big levels, give static batches `cullByBox` and consider shadow-only proxies; check the
  draw-call budget ([PERFORMANCE.md](PERFORMANCE.md)).
