# Performance

> **Purpose.** The performance budget Luminati is built to, what was measured (Emberfall, Starfall
> Vale, the level editor), the mechanisms that keep a 128 × 128 level inside the budget, how to
> measure a change yourself, and the known limits. The numbers come from the project's multi-agent
> build and review passes (September 2026) — they are recorded here because the reports themselves
> are not in git.
>
> **Audience.** Anyone adding content or effects, touching batching / lights / loading, or asked
> "is it still fast?"; AI agents who need a reproducible measurement recipe.
>
> **Source of truth.** [`src/game/World.js`](../../src/game/World.js) (`BIG_LEVEL_BATCHING`),
> [`src/game/Game.js`](../../src/game/Game.js), [`src/game/ResolutionGovernor.js`](../../src/game/ResolutionGovernor.js),
> [`src/engine/world/SpatialSplit.js`](../../src/engine/world/SpatialSplit.js),
> [`ShadowCasters.js`](../../src/engine/world/ShadowCasters.js),
> [`TileMap.js`](../../src/engine/world/TileMap.js), [`Water.js`](../../src/engine/world/Water.js) /
> [`WaterShore.js`](../../src/engine/world/WaterShore.js),
> [`src/engine/lighting/LightPool.js`](../../src/engine/lighting/LightPool.js),
> [`src/engine/sprite/BlobBatch.js`](../../src/engine/sprite/BlobBatch.js),
> [`src/engine/render/PostFX.js`](../../src/engine/render/PostFX.js),
> [`src/editor/viewport3d/`](../../src/editor/viewport3d/) and [`tools/check.mjs`](../../tools/check.mjs).
> The editor's performance design is also specified in [../contracts/LEVEL_EDITOR.md §9](../contracts/LEVEL_EDITOR.md).
>
> **Related.** [RENDER_PIPELINE.md](RENDER_PIPELINE.md) · [OVERVIEW.md](OVERVIEW.md) ·
> [EDITOR.md](EDITOR.md) · [../development/TESTING_AND_VERIFICATION.md](../development/TESTING_AND_VERIFICATION.md) ·
> [../specs/AUTOMATION_API.md](../specs/AUTOMATION_API.md) ·
> [../ai/KNOWN_ISSUES.md](../ai/KNOWN_ISSUES.md)

---

## Contents

1. [Budgets](#1-budgets)
2. [Measurements](#2-measurements)
3. [Performance architecture](#3-performance-architecture)
4. [How to measure](#4-how-to-measure)
5. [Known limits](#5-known-limits)

---

## 1. Budgets

### Reference hardware

The budgets are set for one modest target, the **reference hardware**: a **GeForce GTX 1060-class
GPU** in Chrome, the game at **1600 × 900, pixel ratio 1**, **60 fps**. A change must keep every
level within the budgets below on that class of GPU. It is a floor, not a recommendation: faster
GPUs have headroom, slower ones may need a lower render scale (the `ResolutionGovernor` lowers it
by itself).

Other docs say "on the reference hardware" and link here; this section is the only place that
defines it. The numbers in [§2](#2-measurements) and in the design pages were measured on that
hardware (a GTX 1060 3 GB, Chrome on Windows through ANGLE / D3D11) on the dates they give: they are
records, not targets to reproduce to the millisecond on another machine.

**Measuring on other hardware.** Most budgets do not depend on the GPU and are checked by the
suites anywhere: scene draw calls, point lights, shader programs (constant after load), triangles,
the bundle sizes. For timings, compare **before and after on the same machine** and report the
GPU and resolution with the numbers; quote best-case (minimum) GPU timings per stage
([§4](#4-how-to-measure)), because the headless compositor caps the frame rate at about 60 Hz on
any machine.

| Budget | Value | How it is enforced / checked |
| --- | --- | --- |
| Frame rate | 60 fps (vsync) in the game at every location, time and weather | Harness fps (capped by the headless compositor, see [§2](#2-measurements)); GPU timings. |
| Scene draw calls | **≤ ~300 per frame, shadow pass included** (post passes not counted) | `__game.state().drawCalls` (= `postfx.sceneInfo.calls`). |
| Point lights | **≤ 12**, all created before the first frame; the count never changes during play | `MAX_POINT_LIGHTS` (exported by `World.js`), `LightPool` (one light per descriptor up to 12, else 12 shared). |
| Shadow maps | One 2048² directional (sun / moon) map | `LightingSystem.shadowMapSize`. |
| DOF | Half resolution (`dofScale 0.5`), ≤ 64 gather taps in the game | `PostFX` options in `Game.init`. |
| Drawing buffer | ≤ 2.1 MP (≈ 1920 × 1080); render scale 0.7 … 1 | `ResolutionGovernor`. |
| Shader programs | Constant after load: nothing compiles during play | Program count in `renderer.info.programs` before / after a tour. |
| Level editor | 60 fps while editing a 64 × 64 level with ~200 objects; brush feedback in the 3D view within ~100 ms | `sandbox/editor_perf*.json`. |

The budgets come from [`ARCHITECTURE.md`](../../ARCHITECTURE.md) §1 and
[`CLAUDE.md`](../../CLAUDE.md); the draw-call budget counts the scene render (colour + shadow),
which is what `PostFX.sceneInfo` records.

---

## 2. Measurements

> **Read these with their conditions.** The headless harness runs at the host compositor's cadence
> — about 56–60 Hz, the same for a blank page — so "57 fps" means "at the cap". Other apps and
> parallel runs often shared the GPU, so averaged GPU times were noisy; the reviews therefore
> quote **best-case (minimum) GPU timings** per stage. Draw calls and triangles are deterministic
> and the most reliable comparison. All at 1600 × 900 on the GTX 1060 unless noted; "CPU update"
> and "render submission" were measured with the reviewers' in-page recorders (not part of the
> repository).

### 2.1 Emberfall (48 × 40, 136 objects)

Final verification of the demo (phase 2), six locations:

| Spot | fps (harness) | Draw calls | GPU avg |
| --- | --- | --- | --- |
| Plaza, golden hour | 57.4 | 230 | 8.1 ms (scene 4.9, DOF 2.5, bloom 0.5, output 0.24) |
| Windmill Hill, night | 57.7 | 165 | 7.4 ms |
| Grove, rain | 57.6 | 171 | 8.5 ms |
| Behind the inn (silhouette on) | 57.7 | 202 | 7.3 ms |
| Zoom 42, snow | 57.6 | 245 | 8.75 ms |
| Meadow, night | 57.8 | 237 | 8.5 ms |

- Frame p95 18.1 ms everywhere (one compositor interval); ≈ 0.34 M triangles; 57 shader programs,
  stable after rain and snow; 139–145 geometries, 151–152 textures; no frame over 45 ms on the
  first rain, snow, dialog or toast.
- Best-case GPU (quieter runs): scene 3.6–4.6 ms (shadow pass included), DOF 1.3–1.5, bloom 0.3,
  output + grade 0.25 ms.
- Other sizes: 1280 × 720 GPU 7.3–8.2 ms; 1920 × 1080 9.3–10.3 ms; 2560 × 1440 renders at
  1932 × 1086 (pixel budget), GPU 9.9 ms — all at the harness cap.
- Scene contents at the time: 38 village trees, 72 border trees and 441 outer trees merged into
  ~25 meshes; 3,621 grass tufts, 653 flowers, 105 reeds and 461 shrubs in 4 instanced draws;
  build ≈ 0.9 s.

What each feature costs (phase-2 performance review, on the code before its fixes; scene-pass
GPU minimum saved by switching it off):

| Feature | Cost |
| --- | --- |
| The 12 point lights | 1.25 ms (the largest single item, even by day) |
| Terrain | 1.1 ms |
| DOF (whole chain) | 1.25 ms; the bokeh sprites alone 0.2 ms |
| MSAA 4× (at 1080p) | 0.9 ms — why the game drops to 2× above 1.8 MP |
| Sun shadows (pass + sampling, at 1080p) | 0.7 ms |
| Ground foliage | 0.5 ms |
| Trees | 0.25 ms |
| Grade | 0.15 ms |
| Particles, god rays, water, sky | ≤ 0.1 ms each |
| `renderScale` 0.75 | −30 % total GPU |

CPU (same review): ≈ 3.7 ms main thread per frame, of which render submission 2.9 ms (shadow pass
0.65) and the game update 0.34 ms; no GC pauses; heap flat at ≈ 65 MB across weather / time /
dialog cycles.

**Loading with the pixel UI and the languages** (2026-10-10, `bd3aa62`, cold harness runs on a
quiet GPU, navigation → first gameplay frame, `__luminati.loadMs`):

| Language · fonts | `loadMs` | Fonts in (`state().fonts.ms`) | `fontsWait` · `glyphsWait` |
| --- | --- | --- | --- |
| English · `dist/` (`--fonts=local`) | 3,306–3,381 ms | 456–533 ms | 0 · — |
| Japanese · `dist/` | 3,438 ms | 611 ms | 0 · 0 |
| Chinese · `dist/` | 4,094 ms | 537 ms | 0 · 0 |
| English · Google | 3,272 ms | 569 ms | 0 · — |
| Japanese · Google | 3,894 ms | 789 ms | 0 · 0 |

The fonts start at the top of boot and arrive while the world builds: `Game` awaits
`ui.fontsReady` only after the world and the villagers are built (`fontsWait` 0 above), and in
Japanese and Chinese the glyphs of the level's first texts load with the build (`glyphsWait`);
the rest of a page's translated texts load in idle time once play starts (`prefetchGlyphs`).
Moving the await there did not measurably shorten a load on a reachable network (G-game measured
3.1–3.5 s before and after); it pays when the fonts are slow. A Google that hangs costs the
2.5 s timeouts once, then the failure is remembered for a day (KNOWN_ISSUES I18N-03). The UI is
DOM: draw calls (230), triangles and programs (57) are the same in every language. The game's
CSS is 27 kB since Cinzel, Crimson Pro and Pixelify Sans left the game UI (≈ 170 kB before).
One-time UI costs: the world map lays out on its first open (≈ 200 ms in Cinderwatch, during the
fade), the tactics panel's first open paints its frame (≈ 63 ms), the death screen is primed at
load (≈ 18 ms per screen size) — KNOWN_ISSUES UI-09.

### 2.2 Starfall Vale (128 × 128)

**The scalability work** ([§3.2](#32-big-levels-k-d-batching-and-box-culling) ff.), measured on the
892-object version, before → after, golden hour / night, scene pass incl. shadows:

| Spot | Draw calls | Triangles |
| --- | --- | --- |
| Spawn | 287 → 208 | 1.53 → 0.90 M |
| Hearthwick Square | 353 → 283 | 1.53 → 1.17 M |
| Mirrormere Landing | 323 → 260 | 1.37 → 1.01 M |
| High Terrace | 217 → 185 | 1.15 → 0.95 M |
| Farms | 273 → 204 | 1.31 → 0.88 M |
| Emberwood | 248 → 183 | 1.34 → 0.81 M |
| Observatory | 182 → 159 | 1.08 → 0.85 M |

Shadow-pass calls dropped from 53–112 to 33–68. Lights at night: before, the 12 lights sat on the
first 12 campfires / torches in the file and 72 of 84 descriptors were dropped; after, 11–12 of 12
lit around the player. A first attempt with naive 32-tile chunks gave 459–818 draw calls — the
budgets in `BIG_LEVEL_BATCHING` are the result of A/B runs. Stress levels: a clustered 128 × 128
(737 objects) went from 138–292 to 118–223 calls and 0.88–1.35 → 0.59–0.89 M triangles.

**The shipped level** (874 objects, 95 light descriptors), final verification, golden hour,
render scale 1, governor off:

| Spot | Draw calls | Triangles | GPU min total (scene) | CPU update + submission |
| --- | --- | --- | --- | --- |
| Hearthwick Square | 261 | 1.13 M | 5.32 ms (3.46; DOF 1.32, bloom 0.29, output 0.24) | 0.46 + 2.51 ms |
| Lake hamlet | 226 | 1.00 M | 5.49 ms (3.65) | 0.37 + 2.26 ms |
| Three Sisters | 219 | 1.07 M | 5.44 ms (3.59) | 0.40 + 2.23 ms |
| Observatory | 153 | 0.87 M | 5.30 ms (3.43) | 0.34 + 1.92 ms |
| Hidden Glade | 151 | 0.73 M | 6.87 ms (5.00) | 0.33 + 1.86 ms |

- Other views: night square 251, troupe camp at night 182, hamlet at night 215; rain / snow in the
  square 265 / 263; zoomed out to 42: 281; turned 45°: 300; default zoom turned −60°: 269.
- Over 26 spots (golden hour, night, rain, snow, zoomed out, the hamlet, the falls, the
  Emberwood): 135–283 draw calls, the busiest being the square fully zoomed out; 0.73–1.21 M
  triangles, best-case GPU 5.0–7.2 ms, CPU update 0.3–0.4 ms, submission 1.9–2.7 ms (the
  [README](../../README.md#performance) summary of the final pass).
- 1920 × 1080 (performance review): 139–297 calls, best-case GPU 5.98–8.43 ms.
- **Loading** (navigation start → first gameplay frame): 4.03–4.40 s cold shader cache
  (`World.build` 1.7–2.1 s, compile ≈ 0.9 s); 2.40–2.46 s warm with `autostart`, 2.60 s to the
  title (`World.build` 1.5–1.6 s, compile 0.29 s); production build 3.65–3.81 s cold; 59 programs,
  no long tasks after load. (The fixer's runs just before, quoted in the README: 2.7–2.8 s warm,
  4.0 s cold.) (The Starfall performance review, before the final fixes, measured
  4.5–4.8 s warm for Starfall Vale and 3.7–4.3 s for Emberfall on a shared machine.)
- **Light pool at night**: walking Lantern Lane (42.6 units) 20 hand-overs, 0 lights moved while
  lit, 10–12 lit (average 11.94); camera orbit in the square 0 hand-overs, 12 lit; lamps within
  9 units of the player: 61 of 61 lit.
- **Soak** (performance review, before the final fixes; 4 min × 2, night town loop): CPU 5.1 ms /
  frame average, 231–277 calls, light pool 0.01 ms / frame, minimap 0.12–0.13 ms (0.09–0.14 ms
  over the review's spot runs); heap cycling 50–76 MB with no upward trend; ≈ 161 KB of garbage
  per frame (45 % from three.js uniform uploads).

### 2.3 Level editor

| Scenario | Before | After |
| --- | --- | --- |
| 64 × 64 test valley, ~200 objects, strokes (paint / height / move in 2D and 3D, real drags) | paint max 200 ms, height max 167 ms, move max 300 ms | **p95 18.1 ms, max 18.4 ms**, 0 frames over 25 ms |
| Stress strokes (water paint brush 5, 9-wide set height, 60-object drag, 6 × undo / redo) | — | p95 18.1 ms, max ≤ 36 ms (1–2 frames per stroke) |
| Builders' synthetic test (`editor_shell.perf2`) | paint p95 68 / max 230 ms, height p95 168 ms, move max 380 ms | paint 22.6 / 33.9 ms, height 21.0 / 21.7 ms, move 19.9 / 33.5 ms |
| Draw calls idle, test valley (shadow pass incl.) | 1372 | ~720 (16-tile chunk batching) |
| Draw calls, Emberfall in the editor | 976 | ~591 |
| Starfall Vale in the editor (split layout) | ~2870 calls, ~31 fps idle, strokes p95 33–50 / max 50–117 ms | **~915 calls** (shadow pass ~190 instead of ~1000), idle at the display rate (render ≈ 13 ms CPU instead of 24), strokes p50 18 ms, p95 18–36 ms, worst 36–54 ms |

Per-job costs behind those numbers: a 16 × 16 terrain chunk re-bake is 6–15 ms (run in ≈ 3.5 ms
row slices), water geometry 1–2 ms on the main thread, the shore bake (75–110 ms synchronous
before) in a worker, scenery ≈ 150 ms total in ≤ 20 ms slices when idle. Batched vs unbatched
pixel difference: mean 0.006. After every stroke series the 3D view equals a fresh build (the
exactness check).

### 2.4 Small-level regression baselines

Every big-level change is checked against the small levels, which must render identically:

| Level | Draw calls | Triangles |
| --- | --- | --- |
| Emberfall (compared view) | 202 | 335,238 |
| sample-hamlet | 138 | 160,850 |
| brightwater-crossing | 192 | 222,638 |

(Emberfall's figure was 203 / 335,250 before god-ray shafts were culled by a sphere — one shaft
out of view at that spot.) Point-light lists (tags, seeds, intensity, distance, nightOnly,
dayIntensity, positions) and frozen-time screenshots must match too.

### 2.5 Cinderwatch Pass (96 × 120, combat)

Measured at the combat integration (2026-09-28, GTX 1060 3 GB, 1600 × 900, render scale 1; the
budgets are in [COMBAT.md §18](../contracts/COMBAT.md#18-performance-budgets)); rows marked
*2026-10-11* were measured again after the party-of-four rebalance
(58 enemies instead of 53, Rook a seventh villager at the camp):

| What | Value |
| --- | --- |
| Shader programs | 63 at load and 63 after `showcase()` + a tour of every zone with woken enemies, every skill, both boss phases, the kill, a level-up, death and respawn (`combat.programs.json`; *2026-10-11*: still 63 = 63, and 63 in `combat.perf.json`; *2026-10-15*: 67 = 67 with `?look=cinematic` — the stage's grade and three streak passes) |
| Cinematic look (`?look=cinematic`, PostFX's cinematic stage) | ≈ 0.21 ms at 1600 × 900: streaks 0.06 ms, the grade variant +0.15 ms; DOF, bloom and draw calls unchanged ([CINEMATIC_LOOK.md §5](../design/CINEMATIC_LOOK.md#5-cost)) |
| Frame gaps after warm-up | max 17.2–18.5 ms, none over 45 ms, run alone (the death-screen / fade transition is not timed). The death screen is pre-rendered at load since 2026-09-28: its first show stays at 16–18.7 ms per frame (unprimed it cost two 45–73 ms frames, KNOWN_ISSUES COMBAT-02); the respawn frame (teleport and reset, ≈ 117–167 ms) stays behind the fade |
| Draw calls, enemies hidden (tour, zoom 42, yaw 0 / ±60) | 106–187 at integration; ≤ 188 after the known-issues pass of 2026-09-28 (budget 200 per the level's rule; the `crag` ridge material and the marsh wisps' particle pool added a few, three fewer scattered trees and the lodge's lost chimney took some away) |
| Draw calls, enemies shown | 114–237 (tour); busiest zones with every enemy woken, zoom 30 / 42, yaw −60 / 0 / +60: glade 182–228, Ruins 187–231, Mire 191–224, quarry 173–198, caldera 121–154 — worst 231 of 300 at integration, 229–231 after the known-issues pass (`combat.perf.json`, alone); *2026-10-11*: worst 240 of 300 |
| Spawn fingerprint (TASK_PLAYBOOKS §16) | *2026-10-11*: 175 calls, 611 932 triangles, 12 lights, 63 programs, 283 objects, 373 colliders, story on (Rook and the glade's extra foes in view; 166 calls and 280 objects with Sela alone). Before: ≈ 163–166 calls, ≈ 611 900 triangles, 12 lights, 63 programs, 277 objects (after the known-issues pass; 165–166 / ≈ 617 600 / 278 objects at integration) |
| Combat CPU (`update` + `afterPlayer`) | p50 0.2–0.3 ms, p95 0.3–0.5 ms (budget 1.0 ms) with up to 30 aggroed enemies (spread over the integration runs); p50 / p95 0.2 / 0.3 ms after the known-issues pass (the path searches included); *2026-10-11*: p95 0.4 ms (`combat.perf.json`) |
| Enemy paths (`Nav`, since 2026-09-28) | walk grid built once at load: 192 × 240 = 46 080 cells, ≈ 24 250 open, ≈ 20 ms (16–48 ms on the shared machine); ≤ 2 searches per combat sub-step, each ≤ 6000 cells expanded (≈ 1.5 ms warm for the longest; measured 0.01–0.4 ms, ≤ 868 cells), so the worst case after a 3-sub-step hitch is ≈ 9 ms; one throw-away search at load keeps the first real one JIT-warm. The mock-context sandbox: 0.054–0.059 ms per sub-step for its whole enemy set. A story presence change rebuilds only the cells the changed rect can reach (`Nav.buildRect`, since 2026-10-07, KNOWN_ISSUES STORY-04): a 10 × 3 u bridge with four posts (275 cells) 0.05–0.1 ms, against a warm full build of 5 ms on Cinderwatch and 14–20 ms on Gildhaven / Starfall Vale (128 × 128, 65 536 cells; `sandbox/combat.navrect.json`) |
| GPU time per zone (`postfx` timings reset per zone; 6 views each; alone on the GPU, 2026-09-28 fix pass) | scene: best view 2.9 (caldera) – 5.4 ms (glade), smoothed worst view 4.5 (caldera) – 8.2 ms (quarry); DOF 1.5–2.1 ms best / 1.6–3.4 ms worst; bloom 0.3 / ≤ 1.6 ms; output 0.3 / ≤ 1.0 ms. (The first published row, "scene 3.2–6.0 ms", was a running minimum since the first zone, not per-zone figures.) |
| Load | 4.2–5 s to the first gameplay frame on a quiet machine (10–11 s with three harness runs sharing the GPU); final verification (alone): 4.5 s cold on the harness dev server and 1.8–2.3 s on a warm reload, 3.6–3.7 s from the production build (`vite preview`, a fresh browser each; Emberfall 2.7–2.8 s there, unchanged from before combat). Cold figures from before the `.check/` watcher fix (KNOWN_ISSUES TOOL-16) were ≈ 3.5 s too high; enemy sheets + player combat sheet 50–90 ms, FX atlas ≈ 9 ms, marker height texture ≈ 18 ms of CPU in ≤ 6 ms slices (4 slices, the longest ≈ 6 ms; it was one 10–23 ms piece with a half-resolution fallback above 40 ms before 2026-09-28, KNOWN_ISSUES COMBAT-09), the `crag` texture ≈ 9 ms |
| Batches | `FxQuads` and `GroundMarkers` one draw call each (hidden at zero instances); the nine combat bursts add exactly one particle pool (the marsh light's two wisp emitters one more, as level emitters) |
| Download (production build, 2026-09-28) | a peaceful level fetches `main` 225.4 kB (72.6 kB gzip; the game's entry chunk, `game-*.js` since the game moved to `game.html`), `LevelStorage` 330.9 kB (99.0) and the shared `WeatherLook` chunk 777.0 kB (225.8) plus `main.css` 52.5 kB (13.9; now `game-*.css`) — Starfall also `shoreWorker`; Cinderwatch also `CombatSystem` 231.5 kB (77.9 gzip, the combat rules, FX batches and combat UI), `defs` 31.2 kB (11.5, with the enemy sheet painter) and `CombatSystem.css` 26.5 kB (5.8). Peaceful JS gzip: 372.9 kB before combat, 422.5 kB on the combat commit, ≈ 397 kB now — the remaining ≈ 24 kB is combat code inside shared modules (KNOWN_ISSUES COMBAT-23). The editor loads `editor` 233.1 kB (76.2), `LevelStorage`, `WeatherLook`, `Viewport3D` 162.3 kB (52.6) and `defs`, and its own `editor.css` only (no longer the game's stylesheet) |

The fixture level of `sandbox/combat_fixture.js` (48 × 40): 54 programs at load and after the boss
fight, 90–122 draw calls.

### 2.6 Gildhaven (128 × 128, a town)

Measured 2026-10-02 with `sandbox/gildhaven.tour.json` (GTX 1060 3 GB, 1600 × 900, render scale 1,
the default camera distance 30): 518 objects, 68 villagers, 53 houses, 86 light descriptors.

| What | Value |
| --- | --- |
| Draw calls | 124–274 at 26 views (the busiest: the Market Square at yaw +60, 274; Market Street 262; the square 250); 280 zoomed out (42) over the square; 167 at the spawn |
| Triangles | ≈ 0.67 M at the spawn |
| Shader programs | 59 at load and 59 after the tour. The load-time shadow primer (`Game._primeShadows`) compiles every caster kind's depth program, so this holds without the two pines by the spawn too (`sandbox/gildhaven.shadows.json`); before it, those pines were the workaround — without them the pine's shadow program compiled on the first walk into High Town (KNOWN_ISSUES REN-13) |
| Lights | 12 pooled for 86 descriptors |
| Load | 4.0–4.5 s to the first gameplay frame on the harness dev server |
| Editor | ≈ 944 draw calls in the split layout (Starfall ≈ 915), idle at the display rate |

### 2.7 Campaign travel

Measured 2026-10-07 (KNOWN_ISSUES CMP-01, the next level built ahead —
[GAME.md §3.9](GAME.md#39-campaigns-the-level-half-and-swaplevel)) with
[`sandbox/campaign.prepare.json`](../../sandbox/campaign.prepare.json) (the demo: four rounds,
each travel after a walk toward its exit) and
[`campaign.prepare.big.json`](../../sandbox/campaign.prepare.big.json) (the 128 × 128 Gildhaven
played as the demo's `mill-road`, four travels to it), the same scripts on the code before and
after. Medians of four; *travel* = fade-out start → fade-in start (`stats.lastMs`, the fade-out is
350 ms of it), *swap* = its `Game.swapLevel` part (`lastBuildMs`).

| Travel | Before: travel / swap | After: travel / swap | Built ahead (CPU, idle slices, ready after) |
| --- | --- | --- | --- |
| millbrook → mill-road (56 × 18) | 824 / 446 ms | 548 / 171 ms | 130–210 ms, 18–28 slices, 0.3–0.5 s |
| mill-road → old-quarry (36 × 30, combat) | 776 / 400 ms | 538 / 159 ms | same |
| old-quarry → mill-road | 869 / 497 ms | 560 / 184 ms | same |
| mill-road → millbrook (40 × 32) | 814 / 437 ms | 567 / 190 ms | same |
| millbrook → Gildhaven (128 × 128) | 2134 / 1761 ms (another run: 2562 / 2189) | 702 / 325 ms | 865–930 ms, ≈ 110 slices, 1.8–2.0 s |

The first travel of a session (cold code, a combat level's first load) takes longer either way.
The world part of the swap (`loadStats.world`) went from 224–345 ms (Gildhaven ≈ 1.5–1.9 s) to
1–5 ms. What a prepared Gildhaven travel still spends: villagers, critters and the HUD ≈ 95 ms, the
maps 25–60 ms, the second `compileAsync` ≈ 75 ms and the five warm-up frames ≈ 80 ms.

**Frames while the next level is built** (`CP.walk`: a rAF gap probe while walking 3.5–4.2 s
toward the exit, the preparation running): the demo, 15 walks / 3 432 frames — the longest frame
17.3 ms, none over 25 ms (before, without the preparation: 16.8 ms, none); Gildhaven, 3 walks /
756 frames — 16.8 ms, none (before: 17.2 ms). The first walk after the page loads has one 83 ms
frame before and after (a ~100 ms task right after the first arrival, not the preparation). A
preparation's longest idle slice is 8–10 ms on the demo (15 ms the first of a session) and 9–18 ms
on Gildhaven (26 ms the first), its longest single step ≤ 4.5 ms on the demo and 6–11 ms on
Gildhaven (the outer ground's normals; up to 19 ms cold or with a GC in it). Without
`requestIdleCallback` (3 ms slices in the frame) a demo level is ready after 0.85–1.0 s, the
walks again without a frame over 25 ms.

**Same result.** The worlds built ahead hash equal to the worlds the old code built (every mesh's
attributes, index, matrices and materials, the colliders, interactables, lights, emitters, shore
texels — `CP.hashWorld`; also Emberfall, Willowmere, Brightwater, Starfall, Cinderwatch,
Gildhaven built in slices vs in one go). Draw calls and the programs the scene uses (their cache
keys) are the same; `renderer.info.programs` reads 5 fewer after a prepared arrival because a build
at the travel draws frames of the half-built world behind the fader and compiles variants of its
terrain materials (before the snow cover patch) that nothing draws afterwards — they stay attached
to those materials until the level is left. No program compiles after arrival either way.

**Rooms: the levels set aside** (measured 2026-10-07,
[CAMPAIGN_FORMAT.md §6.3](../specs/CAMPAIGN_FORMAT.md#rooms-the-levels-set-aside)) with
[`sandbox/campaign.interior.json`](../../sandbox/campaign.interior.json) (the demo's Millbrook,
40 × 32, and its mill cellar, 16 × 12) and
[`campaign.interior.big.json`](../../sandbox/campaign.interior.big.json) (the 128 × 128 Gildhaven
standing in for Millbrook; its "before" rows are the same run with `campaign.keepRooms = false`);
the Millbrook "before" rows are the same trips on the code before. *At once*: the player turns
round at the door as soon as the fade-in ends; *waited*: after standing 2–2.5 s by the door (the
build-ahead had time).

| Travel | Before: travel / swap | After: travel / swap |
| --- | --- | --- |
| cellar → Millbrook, at once | 638–705 / 262–323 ms | 382–407 / 10–24 ms (attached again) |
| cellar → Millbrook, waited | 608 / 234 ms | 390–397 / 12–22 ms (434 / 54 ms with a story change: Hollis gone) |
| Millbrook → cellar | 502–716 / 120–343 ms | 385–403 / 8–21 ms (the last room); the first visit 460–510 / 105–136 ms (built) |
| cellar → Gildhaven, at once | 1067–1409 / 691–1035 ms | 396–406 / 21–24 ms |
| cellar → Gildhaven, waited 2 s | 690–719 / 318–339 ms | 447 / 68–70 ms (with a story change: the crates came, the maps painted again) |
| Gildhaven → cellar | 490–539 / 115–164 ms | 377–387 / 4–6 ms; the first visit 447–450 / 72–73 ms (built) |

What an attach spends: `World.attach` and the actors back ≈ 1–6 ms (`_buildLevel`), the painted
map reused (≈ 0.1–0.6 ms; 45 ms when the story changed what it shows), the compile check
(`compileAsync` finds every program ready) 2–15 ms, two frames 3–20 ms — everything else of the
travel is the 350 ms fade-out. Programs at the arrival equal those after 1.5 s of play on every
trip; the world hashes (`CP.hashWorld`) when it comes back as it did when it was left; the GPU
memory (`renderer.info.memory`), the scene's objects and the programs are the same after every
return (Millbrook with the cellar set aside: 119 geometries, 137 textures, 52 programs; Gildhaven:
303 / 156 / 59). The price is that memory: in the cellar with Gildhaven set aside the renderer
holds 303 geometries and 156 textures, against 29 and 111–118 for the cellar alone.

### 2.8 Vanquish the Evil Dragon

The set-piece campaign ([design page](../design/campaigns/vanquish-the-evil-dragon.md),
[DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md)): Sunhallow 88 × 96 (a burning village under
siege, noon), the Wyrmspine 96 × 128 (six waves of swarms, Vorthrax), the festival variant of
Sunhallow (night). Measured 2026-10-15 by the technical review of the finished campaign (GTX 1060
3 GB, 1600 × 900, render scale 1, the campaign's own look — cinematic; draw calls the maximum over
a 4 s window, GPU the sum of the stages' minima over it — scene, DOF, bloom, streaks, output —,
CPU the engine frame's p95 and the combat tick's p95):

| View | Draw calls | GPU (scene) | CPU p95 · combat tick p95 |
| --- | --- | --- | --- |
| Sunhallow, the square, quiet | 201 | 4.56 ms (2.44) | 6.1 · 0.8 ms |
| Sunhallow, the burning square in a fight (8 brutes woken) — **the worst view** | 215 | 5.55 ms (3.45; DOF 1.31, bloom 0.32, streaks 0.07, output 0.40) | 6.8 · 1.1 ms |
| The Wyrmspine, wave 4 (18 swarm foes rushing) | 153 | 4.52 ms (2.40) | — |
| The Wyrmspine, Vorthrax's breath, the lava and the party's spells | 93 | 4.05 ms (2.07) | 3.8 · 0.7 ms |
| The festival, the bonfire in play | 185 | 4.94 ms (2.97) | 3.7 ms |
| The festival, the bonfire orbit (a cutscene) | 180 | 4.72 ms (2.76) | 4.4 ms |

- **Programs** after the warm-up = after play: Sunhallow 70, the Wyrmspine 66 (73 after a travel in
  from Sunhallow, stable from then on), the festival 66. **12 point lights** throughout (the
  campaign's fixed pool). Memory flat across the travels. *(2026-10-22, with the four heroes' combat
  looks — the ice mage's of 2026-10-19 and the others' of 2026-10-21: Sunhallow 79, the Wyrmspine
  and the lair 75 — 82 after arriving by travel —, at load = after a full fight; the point lights
  are the 12 lamps + the 4 combat VFX lights on every level since 2026-10-21. The views above were
  not measured again.)*
- **What keeps it inside the budget.** Every fire and burning house of a level is one instanced
  flame batch — 3 draw calls for the whole burning village, the sparks on the GPU instead of an
  ember emitter, smoke the one emitter a fire costs
  ([SIEGE_AND_FESTIVAL.md §9](../design/SIEGE_AND_FESTIVAL.md#9-budgets-and-measurements): its test
  village of 12 houses and 20 fires draws 188–193 calls, 219 before the sparks replaced the
  emitters). The arid look adds no program, only keyframes and its textures
  ([ARID_LOOK.md §9.1](../design/ARID_LOOK.md#91-measured)). The set-piece combat's effects,
  projectile looks and status bursts are `FxQuads` instances (the batch now holds 512 quads) and
  overrides of warmed burst presets; the ambient step costs about the idle of the foes near the
  camera ([COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) V13). Vanquish's 31
  sounds are rendered once, off the main thread (≈ 175–210 ms of main thread in blocks of ≤ 5 ms,
  ≈ 8.5 MB of buffers; [audio.md §4.2](modules/audio.md#42-vanquish-the-evil-dragons-sound-effects-vq_sfx_names)).
- **The music** (the overhaul of 2026-10-16; [audio.md §6.4, §6.5](modules/audio.md#65-vanquishs-music-measured)):
  the sustained instruments play live, the percussion, bells and lute from buffers rendered once a
  track. Rendered as it plays, a section costs 0.94–1.66 × Emberfall Evening's audio render time
  (Emberfall's RTF 0.061; the worst `triumph` B 0.101, `dragon` C 0.099; a crossfade 1.10 ×; the
  limit 2.75 ×); the longest single scheduling call 0.8–1.5 ms (≤ 3); at most 37 voices, 246 voice
  nodes and 93 instance nodes alive (≤ 48 / 300 / 100). The renders: 3.79–15.76 MiB a track
  (≤ 16), 30.9 MiB for all six (the lane frees what no owner keeps, ≤ 32 MiB resident), ≈ 1.7 s of
  rendering and 340–400 ms of main thread for all six in blocks of ≤ 5 ms; in the game every
  `music` line plays within 0–9 ms (its renders primed while the level builds), the renders'
  longest block 4.1–5.9 ms, a track's first start 1.4–3.9 ms (8–9 ms in one case, inside the audio
  unlock's own task: KNOWN_ISSUES VQ-19).
- The campaign's own measurements — its tour's busiest view, the grand stair (216–218 draw calls,
  GPU 6.7 ms), and loads of 2.6–6.5 s — are on its
  [design page](../design/campaigns/vanquish-the-evil-dragon.md#measurements).
- **Download** (production build, `c35c654`). Vanquish's audio — six scores, 31 sound recipes, the
  crowd and blaze layers — is a module of its own, `VanquishAudio` (59.19 kB at `c35c654`; 70.49 kB
  at `5f1528d` with the somber rewrite; 72.70 kB at `8eae8ff`, the split into `vanquish/`, the same
  chunk; **119.15 kB, 41.90 kB gzip, since the music overhaul** — its kit, live instruments,
  rendered percussion and music lane), which `AudioSystem` imports the first time a Vanquish
  track, sound or `crowd` / `blaze` level is asked for: the game's entry chunk went back from
  426.56 to 368.49 kB (365.80 kB before the campaign's audio; the 2.69 kB more are the names, the
  loader and the AudioDirector's crowd / blaze measure; 367.31 kB at `5f1528d`, 369.31 kB — 122.83 kB
  gzip, its +2 kB budget with 5 bytes left — since the overhaul's music-render API and its gate;
  370.20 kB with the folded legend's tab, 2026-10-16, when the limit went to +5 kB, 372.31 kB;
  +15 kB, 382.31 kB, since 2026-10-21),
  and Emberfall fetches nothing of it (`sandbox/vq_lazy.json`; `node tools/check-chunks.mjs` checks
  both chunks). The game page's static JS had grown from 1576.6 to 1791.8 KiB
  with the campaign; the bundle pass (`e154ba1`) moved the set-piece props and textures
  (`SetPieceKitParts.js`), the festival sheet and barks (`FestivalKit.js`) and the combat presets
  (registered by `CombatSystem.load`) into chunks of their own: 1732.8 → 1622.2 KiB, the editor
  791.5 → 764.7 KiB. About 50 KiB stays woven into shared code (the houses' siege options, the
  villager behaviours, the climate and the scenery).

### 2.9 The Bells of Evermere

The fourth demo campaign ([design page](../design/campaigns/bells-of-evermere.md),
[EVERMERE_CAMPAIGN.md](../contracts/EVERMERE_CAMPAIGN.md) §8–§10): eight level files, the frozen
year's thaw, the seasons, the lazy enemy pack. Built by many packages in parallel on **one shared
GPU** (2026-10-22): every GPU time and frame gap of a whole level below is a minimum or void, and
none was re-measured alone after the review's fix round — the contract's ≤ 8 ms GPU aim and its
"no frame gap > 50 ms from the toll to its end" are unmeasured on the shipped levels (the review's
list, TRIAGE §6).

| Level (owner's measurement, 1280 × 720, cinematic look) | Draw calls (most) | Programs at load = after play |
| --- | --- | --- |
| The Halloway Forge (a room) | 50 | 44 |
| Evermere, frozen (nine views) | 99–143 | 71 |
| Evermere in spring (nine views) | 110–132 | 61 |
| The Blossomwood, thawed | 123–145 | 74 |
| Saltcombe, thawed | 80–112 | 70 |
| Amberfield, thawed | 139–171 | 73 |
| Rimeholt | ≤ 129 | 67 |
| The Bell Court | 77–91 | 63 |

- **Programs.** At load = after play on every level, the thaw included: the thaw patch and the
  ice are compiled with the world (programs at load equal programs after a thaw — the thaw
  package's suites), the pack's sheets, frames and presets and the bellwarden's bells are warmed
  with the combat. A level reached already thawed compiles more (its thawed state at load: the
  regions 84–89 on a travel back), and the review's tech lens counted 2–4 more on the regions and
  the finale at the integration build (Blossomwood 76, Saltcombe 72, Amberfield 75, Rimeholt 69,
  the court 65) — the counts the presets load with on 2026-10-28, after the fix round, with Evermere in
  spring at 63. **Lights**: the campaign's fixed 12 lamps + the 4 combat VFX lights; a relit
  brazier is a pair of descriptors, the absent one faded.
- **What keeps it inside the budget.** No new program at play: every new prop is Lambert on library
  or package textures (the belfries' bells one mesh + shadow each, a ship one mesh + shadow and its
  collar, the braziers' and forge's fire in the level's flame batch — a cold fire up to three more
  batch draws); the thaw is uniforms on patched programs (four rings, no per-object work; the one-shots
  burst into pools primed at load, at most 9 trees and 5 roofs a second within 34 u of the camera);
  the front's live story groups split by 8-u cells add vertex ranges, no draw call (D1); the foes'
  and bosses' effects are FX quads and overrides of warmed burst pools; the crops are one instanced
  field a kind (≤ 24 000 plants a level). Lit snow stays under the streaks: its 95th-percentile scene
  value 0.37–0.89 on the season plots (≤ 1.5 required) with the lamps above 2.5, a level's
  `streakThreshold` 2–3.
- **The thaw, alone on the GPU** (the thaw package's first run, its fixture valley, 104 tiles deep):
  the front crossed it in 12.6 s of game time; max frame gap 20.7 ms, 0 of 897 frames over 50 ms;
  Weather + the thaw runtime on the CPU 0.2–0.4 ms a frame (median), 1.6–6.9 ms at the worst
  frame. Fronts run in game time: on a saturated GPU a toll scene stretches with it. Saltcombe's
  front (112 × 88) was not measured alone.
- **Combat pieces, quiet GPU** (the packages' fixtures): 13 foes fighting ≤ 89 draw calls (scene
  0.80 ms, DOF 1.25, bloom 0.21, output 0.36); the bellwarden's Carillon 3.38 ms of scene on the
  frozen fixture against 3.34 idle, Toll + 0.02 ms on the plain one; the King's court 64–75 draw
  calls.
- **Download** (`node tools/check-chunks.mjs` on master, 2026-10-28). The game chunk is
  **358.77 kB** after the fix round (≤ 382.31, −8.54 against `5f1528d`; 358.74 kB, gzip 118.30 kB,
  after the polish round): the names, formats and hooks
  only. Since decision D2 the check also budgets **game.html's static JavaScript** — the game chunk
  and every chunk it imports statically — at `1ca3898`'s 1671.39 kB + 25 kB: 12 files, 1694.35 kB
  (+22.96 kB; 2.04 kB left). Everything else is a lazy chunk fetched only by a level that uses it: the season kit
  (`SeasonKitParts.js`: the props, trees, textures, ground sprites and the season land, moved out
  of the static graph by D2), the thaw runtime (`LevelStates.js`), the thaw kit (`ThawKit.js`), the
  story's thaw door (`Frost.js`), the season look (`SeasonLook.js`), the cast's sprite parts
  (`CharacterKit.js`), the enemy pack (`packs/evermere/*` with the core's `core.js`), the
  bellwarden's kit and look, and `EvermereAudio.js` with `evermere/` — the score kit is a chunk
  shared with Vanquish's audio, and each pack's track titles appear only in its own chunk.
  Emberfall, Cinderwatch Pass, the Ferryman's Lantern and Vanquish fetch none of Evermere's audio,
  and Evermere none of Vanquish's scores or recipes (`sandbox/ev_lazy.json`, both ways); Cinderwatch
  Pass and the Vanquish fixture fetch none of the enemy pack's or the bellwarden's modules
  (`sandbox/combat_ev.js` `notHere`).

### 2.10 Aurelis, the sky city (128 × 128)

The sky city's proof of concept ([design page](../design/levels/aurelis.md),
[SKY_CITY.md](../contracts/SKY_CITY.md) §7), measured at integration on 2026-10-28, after its look
pass and again after its materials-and-light pass on 2026-10-29 (§13.5 there) and its gilding pass
on 2026-11-04 – 05 (§14.5 there) — the figures below are the final QA's of the materials-and-light
pass's third round unless they say otherwise, the gilding's lines first in each row
(`game.html?level=aurelis&autostart=1`, 1600 × 900 on the GTX 1060, the dev server, `--strict`: 0
page errors, console errors, warnings and failed requests): 553 objects (412 at integration), 46
villagers, the big-level path. The integration's packages built it in parallel on one shared GPU,
so their GPU times are minima and noisy.

| What | Value |
| --- | --- |
| Shader programs | Since the gilding pass 68 at load = 68 after the QA tour and after the title tour, `?look=cinematic` 72 = 72: the warm bounce's key and blur (the floor reflections now five: the march, the composite, the bounce's key and blur, the pools' mask); the gilding's gold, polish and mark added none. Before it 66 at load and 66 after the standard tour (the vistas, the plain spots, the establishing views, six hours, rain and clear again) and after the title tour (the glide, 22 spots, three hours); `?look=cinematic` 70 = 70. 59 = 59 after the look pass (63 = 63 under the cinematic look), 63 = 63 at integration. The sky kit's own: the surroundings' 4 (the cloud sea, its banks, the wisps, the distant world), the falls' 1, the magic's 3 (the glows, the beam's core and glow), `sky_rune`'s alpha-tested emissive Lambert and, since the materials-and-light pass, the sky sheen's 4 (the TileMap's stone, the library's stone, metal and emissive metal) and the floor reflections' 3 (the march, the composite, the pools' mask); everything else is the library's Lambert, the undersides' rock the terrain's own program. The sky post look adds none: the Neutral tone curve is set before the level builds, so the output pass's variant takes ACES's place. The debug paths (PostFX off, the DOF's and the stage's debug views, the ID passes) compile variants of their own: 96 (97 after the second round). The pass's third round added no program |
| Scene draw calls (shadow pass included) | After the gilding pass −2 to +2 per view against `523da2d` on its QA's tour (its gold merged into the existing batches): the south-west establishing view 297, the title 296 (its drift 295), every view of the title tour ≤ 296, the QA's own golden-hour establishing framing 304, all as before. Before it, every vista and the title ≤ 300: the south-west establishing view 297, the title 296 (its drift 295), the south establishing view 294, the Arrival at dawn 293, settled at the spawn and the Arrival 292, the Pendant 288, Captain Ewan's 283, the Morning Span 280, the Grand Viaduct 266–278, the Court 207, the cathedral's front 174 (178 at night), the plain spots 106–279 (the Gardens' 120); golden hour 275–276 at the viaduct, rain 275 / 212 (viaduct / Court) — the sheen adds none, the pools' mask 1 where the water shows; the third round's are the second's in every view (the full list: [TESTING_AND_VERIFICATION §8.2.3](../development/TESTING_AND_VERIFICATION.md#823-the-sky-city--aurelis)). After the look pass: the title 296, the spawn and the Arrival 292, the Grand Viaduct 266–278, the Court 201, the front 172. At integration (twelve vistas, the grand ones at pitch 12–22 and fov 32–40): 96–302, the Grand Viaduct's 280–302; the look pass's first round opened the views and reached 322 at the title before its fixes (below) |
| Triangles | After the gilding pass +0.43 % at the title (1,322,428 → 1,328,094: its geometry +0.26 %, the needles' ribs +2,496, half in the gold batch, half in the shadow casters) and +0.39 to +1.32 % in its QA tour's views, but for the Court's −2.2 % (with two calls fewer). 0.78–1.54 M after the look pass (0.67–1.2 M at integration); the sky cypresses' 6,214 in 3 merged meshes |
| Lights | the 12 lamps, pooled (the lampposts, the cathedral's 2 portal lamps, the long viaducts' lamps, the tall obelisk crystals' lights; 12 lit at load and after the tour) + the 4 parked combat VFX lights |
| Load | After the gilding pass 5.38–5.44 s, a mean of 5.41 s against 5.43 s for a `523da2d` export (its QA: 4 cold loads per tree, interleaved, Google Fonts; the world build 2.16 / 2.11 s; its first part had read 5.25 against 5.28 s). 5.18–5.67 s on the dev server in 13 runs after the materials-and-light pass (`__luminati.loadMs`; in one session 5.19 s against 4.85 s for a `0654786` export and 5.11 s for a `fff2eb6` one; 5.07–5.36 s after the second round, ≈ 5.0–5.3 s after the look pass, ≈ 5.9 s at integration) |
| GPU | After the gilding pass (its QA: three alternations of `523da2d`, `c0a166d` — the geometry alone — and `ab9e2d7` in one quiet session, `timingsMin`, time frozen, the actors hidden, scale 1): at the boost clock (1911–1936 MHz) the frame 4.76–5.56 ms in the seven views (the title, the Grand Viaduct, the front, the Court, the plain spot (108, 56), eye level, the Arrival), +0.25 to +0.35 ms over `523da2d`'s (the geometry +0.03 … +0.16, the materials +0.09 … +0.27; the largest frame 5.60 ms); the stage `reflect` 0.51–0.78 ms (+0.14 … +0.23; the plain spot 0.783, SKY-36), the scene pass +0.03 … +0.08, the output +0.001 … +0.003 (0.17–0.18 ms in both trees: REN-15's +0.05 was the timer's state, not the term); by stripping the crease 0.043–0.079 ms and the bounce 0.065–0.101 (0.20–0.25 with the gate they share), the metal programs +0.016 … +0.066 over the geometry's alone; at matched harness clocks −0.28 … +0.70 ms (the card at 1.14–1.95 GHz from view to view: TOOL-30), every window ≤ 9.24 ms; at 1920 × 1080 (the harness clock, the governor off) every window ≤ 9.36 ms, each view's fastest 7.18–8.84 ms (at mixed clocks: TOOL-30), +0.14 … +0.58 at matched clocks. After the materials-and-light pass: `timingsMin`, time frozen, the governor off, scale 1: a frame 4.65–5.30 ms at the GTX 1060's boost clock in the six probed views (7.17–9.26 ms under the harness's own load, when the card idles at 1.1–1.6 GHz), +0.09 to +0.12 ms over round 2's in the same session and −0.17 to +0.05 over `0654786`'s; the sky sheen 0.30–0.38 ms (10–11 % of the scene pass), the floor reflections' stage `reflect` 0.32–0.65 ms (the plain spot (108, 56) the dearest: KNOWN_ISSUES SKY-36), DOF 1.14–1.21, bloom 0.27–0.29, output 0.21–0.23 (0.17–0.18 for round 2 in the same session: put then on the grade's new term, since found to be the output timer's two states, REN-15 resolved). At 1920 × 1080 (governor off) 8.59–9.22 ms a frame, the stage 0.53–1.21 (round 2 8.12–9.16 and 0.49–0.92). The resolution governor's own timer read 14–17 ms at 1600 × 900 under the harness's load and dropped the scale to 0.7 (as at `0654786`) until its fix of 2026-10-30 (KNOWN_ISSUES REN-14, resolved: its window-minimum reading is 6.0–10.7 ms in the 22 standard views, at 1.1–1.3 GHz, and it holds 1) |
| Level checks | `npm run level:check -- aurelis`: 0 errors, 1 warning (17.6 % of the path tiles behind roofs from the default camera — a composition rule; the generator counts 9.2 %, leaving out the ground under buildings; 21.1 % / 9.5 % at integration) |

- **Where the calls go** (the packages' measurements): the islands' undersides are exactly +3 in
  every view (one mesh per material for the whole map, ≈ 37 k triangles since the look pass —
  92 786 stepped —, no shadow), the sky surroundings 4 (the sea, the banks, the wisps, the distant
  world; none in the shadow pass), a fall into the void 1, plus its mist emitter while it is near
  the focus (the big-level particle cull), the magic's unmerged meshes 0–3 a prop (0 when still;
  every aura and still glow card of the level in one batch), an orb statue's glow card 1, a
  villager ≈ 2 (≈ 90 in a wide view: the largest single item); the architecture and decor merge
  into the level's batches per material
  ([world.md §4.7](modules/world.md#47-the-sky-kit-the-sky-city)). The densest views are the
  title and the Arrival, which show the whole city: 4–8 calls under the budget.
- **What the look pass cost and saved.** Opening the vistas (pitch 8–10, fov 52–58) put the whole
  city in the widest views: 300–324 draw calls in its first round. The fixes brought every view
  under 300 without dropping content from the frames: one mist emitter a fall instead of 1–3
  (−2…−6 a vista: the particle cull already kept far ones off), every aura and still glow card in
  one batch and a still crystal static (the magic's calls at the widest vistas 50–54 → 25–26), and
  in the level fewer cypresses, lawns, banners and particle areas in the sightlines, `spin` 0 on
  far crystals. The cathedral grew from 30.9 k to ≈ 48.2 k triangles (merged: no call); the
  post look, the dome's look and the title glide cost no draw call or program.
- **The cloud sea's GPU cost** (the cloud-sea package's measurement, on the shared GPU):
  ≈ 0.6–1.0 ms at 1280 × 720 in a view mostly of void (the scene 2.46 ms with the sea hidden
  against 3.1–3.5 ms shown), measured before it was trimmed with
  distance-scaled steps (at most 20), two shadow samples and no march past 392 view depth. Per
  pixel: up to 20 march steps of 2 noise fetches, 3 for the normal, 2 shadow evaluations and the
  land mask.
- **Not measured**: a tour's frame times and frame gaps alone on the GPU, and the dynamic-mesh
  count against the contract's ≲ 40 (16 animated props after the look pass — 4 halos, 7 crystals
  and 4 rune circles turning, 1 bobbing islet —, ≈ 36 at integration).
- **What the materials-and-light pass cost** (2026-10-29). Round 1's sky sheen ran every branch and
  an unrolled loop over the 16 point lights in every patched fragment — 1.9–3.0 ms of the scene
  pass, 51–89 % over the pass without it, the loop alone 1.2–2.0 ms (a uniform branch does not skip it on ANGLE /
  D3D11) —; round 2 compiled each kind's branch only where it is drawn (`SH_METAL`), took the lamps'
  light from the Lambert sum, read the environment by R's world height and computed the two whites
  in JS: 0.27–0.34 ms at the boost clock. The floor reflections' stage costs 0.32–0.55 ms (budget 0.8)
  and one draw call where the water shows; the pools' mask ≈ 0.01 ms of the scene pass. Its third
  round added no program or draw call and ≈ 0.1 ms a frame: the sheen's sub-pixel fallback and the
  marble's lit sheen (0.30–0.38 ms), the stage's far floor and width test (0.32–0.65 ms; at the plain
  spot the test ≈ 0.05 and the smooth reads ≈ 0.045 of it), the grade's warm-spare term (the
  output stage read + 0.05 ms on Aurelis then, Emberfall's unchanged — the gilding pass's QA found
  that to be the output timer's two states, not the term: KNOWN_ISSUES REN-15, resolved). Measure
  them by stripping or toggling on frozen frames, at a known clock
  ([TESTING_AND_VERIFICATION §8.2.3](../development/TESTING_AND_VERIFICATION.md#823-the-sky-city--aurelis),
  KNOWN_ISSUES TOOL-30).
- **What the gilding pass cost** (2026-11-04 – 05; its QA's quiet alternated A/B at the boost clock,
  a `c0a166d` export splitting the geometry from the materials). About twice the gold in trims merged
  into the existing gold batches: no program, light or batch for the geometry (−2 to +2 draw calls a
  view), +0.03 … +0.16 ms a frame (the needles' ribs −0.01 … +0.02 ms of the scene pass by R's
  one-job estimate, inside its ± 0.046 ms pair noise). The
  polished gold is metal programs only (stripped, 0.041–0.117 ms, +0.016 … +0.066 over the same
  geometry's under the materials pass's metal). The stage's two new terms are the cost that shows
  (the stage alone, stripped and recompiled): the crease 0.043–0.079 ms (16 depth reads a pixel),
  the bounce 0.065–0.101 (its key reads the scene alpha per 2 × 2 block at ½ resolution, then a
  5-tap blur each way; part 2's colour key had cost 0.11–0.19 by D2's one-job estimate), 0.20–0.25
  with the city-box gate and
  the up-facing test they share, while the reflections' width test got cheaper (4 fetches instead of
  16: the stage with both terms stripped 0.056 ms under `523da2d`'s at the plain spot). In all
  0.25–0.35 ms a view at the boost clock, ≤ 0.70 ms at matched harness clocks and ≤ 0.58 ms at
  1920 × 1080, against the 2–3 ms allowed for it; the stage `reflect` at the plain spot 0.783 ms
  against its 0.8 budget (KNOWN_ISSUES SKY-36). Memory +0.52 MB (the bounce's two R8 ½-res targets
  +0.69 MB, the geometry −0.15), load −0.02 s
  ([SKY_CITY.md §14.5](../contracts/SKY_CITY.md#145-the-numbers)).
- **Download** (a production build; `node tools/check-chunks.mjs`; since the gilding pass its QA's
  build of `ab9e2d7`, 2026-11-05). The sky kit is lazy: `SkyKitParts`, **254.50 kB** since the
  street furniture (2026-11-05, gzip 96.55 kB: +5.37 kB, `Street.js` — 254.10 / 96.43 kB before its lanterns' glass), 249.13 kB since the gilding pass (gzip 94.56 kB; +7.78 kB: GoldTrim.js, the builders' gold, the window surrounds and
  the ribs, 5.90 of it in the first part), 241.35 kB before it (gzip 91.02 kB; 241.30 after the
  materials-and-light pass's second round, 251.17 / 94.60 kB after the look pass, 230.43 / 86.07 kB
  at integration), and the chunk it shares with the floor reflections, `Sheen` (`Sheen.js` +
  `CloudSea.js`: 42.32 kB, gzip 15.45 kB, with the gilding's polished gold and mark; 37.35 / 13.83
  before it, 35.02 after the second round), fetched only by a level that needs them
  (`levelNeedsSkyKit`); the floor reflections' own chunk, `FloorReflections` (with `GoldBounce.js`:
  33.97 kB, gzip 11.83 kB, with the crease and the bounce; 23.13 / 8.18 before them, 17.23 after the
  second round), only by `Game._buildLevel` on a sky level (the lazy chunks' gzip node's zlib at its
  default level). The game chunk is **372.14 kB** since the merge with master (2026-11-05; gzip 122.69 kB by
  `check-chunks`; ≤ 382.31: within; 372.12 after the gilding pass, 371.59 after the resolution governor's fix, 371.15
  after the third round, 370.87 after the second
  round, 370.39 after the look pass, 365.13 at integration). game.html's static JavaScript is
  **1737.34 kB** since the merge with master: **over** `check-chunks`' 1696.39 kB limit by 40.95 kB (1737.32 kB after the street furniture, 1736.65 kB after the gilding pass, 1735.82 kB after the
  resolution governor's fix, 1735.18 kB after the third
  round, 1734.39 kB after the second round, 1731.04 kB after the look pass, 1722.57 kB at
  integration, 1694.32 kB before the sky city) — the names, formats and hooks
  the game needs at once (the door `SkyKit.js`, the catalog's entries, `normalizeSkyEnv`, the
  `PropFactory` dispatch, `CameraVistas.js`, `sky/SkyLook.js`'s keyframes, post look and light,
  Climate's and Weather's sky paths, the lighting's haze, PostFX's stage hook and Game's wiring of
  it, the grade's warm-spare uniform, the title glide, the sky meadow's names).
  The overrun was accepted for the proof of concept
  ([KNOWN_ISSUES SKY-02](../ai/KNOWN_ISSUES.md#the-sky-city--aurelis)), not budgeted:
  `check-chunks` fails on it.

---

## 3. Performance architecture

```mermaid
flowchart TB
  L["level (JSON)"] --> BIG{"max(width, depth) > 64?"}
  BIG -- "no (small)" --> S1["one batch per material:<br/>terrain chunk 64, mergeStatic, mergeTrees,<br/>outer trees in 4 quadrants, one Foliage per field"]
  BIG -- "yes (big)" --> B1["BIG_LEVEL_BATCHING:<br/>terrain chunks 32 → consolidateChunks,<br/>k-d split props / trees / foliage,<br/>cullByBox on every batch"]
  B1 --> B2["shadow-only proxies for opaque casters,<br/>setShadowDepthRange(60, 45),<br/>sprite shadow quads shadow-only, BlobBatch"]
  B1 --> B3["far actors every 4th frame,<br/>far particle areas / smoke / mist off"]
  S1 & B2 & B3 --> ALL["every level: LightPool (≤ 12 lights), collider grid,<br/>deferred shore bake, parallel shader compile,<br/>god-ray sphere culling, ResolutionGovernor"]
```

### 3.1 Static merging (every level)

- **Props**: `PropFactory.mergeStatic(results)` bakes every static prop mesh into world space and
  merges them **per material** (bucket key: material uuid + cast / receive flags). Wind materials,
  shader materials and mirrored instances stay separate. A whole village becomes a few dozen
  draw calls.
- **Trees**: [`Scenery.mergeTrees`](../../src/game/Scenery.js) merges the level's trees and the
  forest border per material while keeping them swaying: `aCenter` is baked to world space and a
  per-tree phase is folded into `aPhase`. On small levels the outer forest is merged per quadrant
  (N / S / E / W) so frustum culling can skip what is behind the camera; outer trees cast no
  shadows.
- **Terrain**: `TileMap` merges its faces per material and chunk (`chunkSize`; the game uses 64 on
  small levels = one chunk).
- **Ground foliage**: one `Foliage` InstancedMesh per field (grass, tall grass, flowers, reeds,
  shrubs …) — thousands of tufts in one draw call each; several sprite kinds share one strip
  texture with per-instance frames.

### 3.2 Big levels: k-d batching and box culling

Levels with `max(width, depth) > 64` (`World.isBigLevel`) use `BIG_LEVEL_BATCHING`
([`World.js`](../../src/game/World.js)). One batch per material over a 128-tile map is never
culled, so batches are cut into **spatially compact pieces** by
[`SpatialSplit.kdSplit`](../../src/engine/world/SpatialSplit.js): split the heavier-than-budget
(or wider-than-extent) group at the weighted median of its longer axis, recursively. Deterministic.

| Key | Value | Used for |
| --- | --- | --- |
| `terrainChunk` | 32 | `TileMap` chunk size (tiles) |
| `terrainTriangles` / `terrainExtent` / `terrainMinTriangles` | 48000 / 48 / 12000 | `TileMap.consolidateChunks`: per material, re-merge chunks into batches of ≤ 48 k triangles spanning ≤ 48 units; a material lighter than 12 k triangles in total stays one batch |
| `propTriangles` / `propExtent` | 16000 / 64 | `mergeStatic` split |
| `treeTriangles` / `treeExtent` | 16000 / 96 | `mergeTrees` split (map, border and outer trees) |
| `minTriangles` | 3000 | Batches lighter than this are never split for their extent |
| `casterTriangles` / `casterExtent` | 96000 / 64 | Shadow-only proxy pieces ([§3.3](#33-shadow-casters-and-the-shadow-frustum)) |
| `foliageInstances` | 4000 | Max tufts per `Foliage` InstancedMesh (`buildGroundDetail({ maxInstances })`) |
| `shadowUp` / `shadowDown` | 60 / 45 | `LightingSystem.setShadowDepthRange` |
| `particleCull` | 34 | Particle areas, waterfall mist and chimney smoke whose box is farther from the camera focus are disabled |

**Box culling.** `cullByBox(mesh, { pad, only })` replaces three.js' bounding-sphere test with the
mesh's world-space bounding box (computed once — static meshes only) by overriding
`Object3D.intersectsFrustum`. A sphere around a flat, wide batch stays "visible" long after it
left the tilted camera's view and the long shadow frustum; the box does not. This mattered more
than any other single change. World applies it to every terrain batch, merged prop batch, tree
batch and (with `pad: 0.8` for sway) foliage field.

### 3.3 Shadow casters and the shadow frustum

- **Merged shadow-only proxies** ([`ShadowCasters.js`](../../src/engine/world/ShadowCasters.js)).
  three.js renders every opaque, non-alpha-tested material with the same depth material (per face
  side), so the casting geometry of many materials can share one draw in the shadow pass.
  `buildShadowCasters` copies positions (and index) of the casters, groups them by side, k-d
  splits them (≤ 96 k triangles, ≤ 64 units) and merges each piece into a mesh with
  `colorWrite: false, depthWrite: false` whose `intersectsFrustum` only passes for the sun's
  shadow frustum. The original meshes stop casting. Used for the terrain's casting faces (cliff
  sides and stair risers, every mesh `isProxyCaster` accepts) and for `mergeStatic({ shadowCasters })`;
  alpha-tested and custom-depth materials (grass brims and skirts, leaves, sprites) keep their
  own casters.
- **Shadow frustum depth** — at a low sun the default box reaches ~150 units up-sun, i.e. most of a
  big map. `setShadowDepthRange(60, 45)` limits it to 60 units toward the light and 45 away from
  the centre (bias rescaled to stay the same in world units), so casters far up-sun are culled.
- **Terrain tops never cast** (every level): they face the sun, their back faces are culled in the
  shadow pass, so they only cost draws.
- **Sprite shadow quads** are shadow-pass-only on big levels (`makeShadowOnly`), and the blob
  contact shadows of all villagers and critters draw in one instanced call (`BlobBatch`).
- Result on Starfall Vale: shadow-pass calls 53–112 → 33–68 while the finer culling costs no calls.

### 3.4 Instanced foliage, particles and blob shadows

- `Foliage`: one InstancedMesh per field, billboarding and sway in the vertex shader, no per-frame
  CPU work (`update()` is a no-op).
- `Particles`: every continuous emitter is **one instanced draw call** computed statelessly on the
  GPU (instance id + seed + `uTime`); bursts write into a small ring buffer per material variant.
  Area / point emitters are frustum-culled by a bounding sphere whose radius is recomputed when
  the wind changes (rain and snow blow 2–5 × harder); camera-following rain / snow are never
  culled. The budget cost is one call per visible emitter.
- `GodRays`: one quad per shaft; since the quad is placed in the vertex shader, each shaft is
  culled by a sphere round its base (radius length + half width + 0.1). Starfall Vale's 22 shafts
  used to draw everywhere (−10 to −15 calls per view after the fix).
- `BlobBatch`: all adopted blob decals in one `InstancedMesh` (capacity 256) with a per-instance
  opacity; the busiest zoomed-out Starfall view went from 344 to ~300 calls with it and the
  particle cull.

### 3.5 LightPool

Point lights are the most expensive per-pixel feature (1.25 ms for Emberfall's 12 in its scene
pass), their count must not change after load (a different count recompiles every lit program),
and a big level has far more light sources (Starfall Vale: 95 descriptors).
[`LightPool`](../../src/engine/lighting/LightPool.js) (`size: 12`, from `World._wireLights`):

- **Static mode** (≤ 12 descriptors): one permanent light per descriptor, created with exactly the
  parameters a hand-wired light would get — small levels are unchanged. Such a level has fewer
  than 12 point lights when it has fewer descriptors (sample-hamlet 6, Brightwater Crossing 10,
  Emberfall 12).
- **Pooled mode** (> 12): every `interval` (0.2 s) the descriptors whose sphere (`distance +
  margin` 4) intersects the camera frustum are scored

  `score = |p − focus| (y × 0.5) + priority × 1.5 + (1 − brightness) × 10 − (already lit ? 2 : 0)`

  (`priorityWeight` 1.5, `dayPenalty` 10 — a lantern that is dark by day yields to torches and
  campfires that burn, `hysteresis` 2) and the 12 best get the lights. A light that changes owner
  fades out (0.35 s), moves while dark, fades in (smoothstep); a light that stays assigned is
  untouched. `snap()` (teleports, `talkTo`) re-ranks and jumps without fades, re-lighting moved
  lights in the same frame. Each descriptor keeps its own flicker seed (from its position), so a
  lantern flickers the same whichever light draws it.
- `priorityWeight` was 4 at first: a door lantern (priority 3) then counted as 8 units farther than
  a torch, so lamps 5–7 units from the player stayed dark while torches 9–10 units away were lit
  (114 unlit lamps within 9 units over a 272-spot Hearthwick sweep; 5 after the change to 1.5).
- Cost: ≈ 0.01 ms per frame. The editor's 3D preview uses the same class with `fixed: true`
  (always 12 lights) and hands it each edited descriptor set through `setDescriptors` — about
  0.1 ms per prop change (`refreshLights`) and 0.01 ms per frame (`updateLights`), measured with
  `sandbox/editor_perf.json` (see [RENDER_PIPELINE.md §10](RENDER_PIPELINE.md#10-how-the-editor-renders)).

### 3.6 Collider spatial grid

`TileMap` keeps a lazily rebuilt spatial hash of its colliders (2-unit cells over the map plus a
16-unit margin; used from 16 colliders on). `move()` / `_pushOut` visit exactly the colliders, in
the same order, that the old linear scan did (0 differences on 30,000 random moves), and
`queryColliders(minX, minZ, maxX, maxZ)` serves other callers (foliage scatter, `World._isFreeForFoliage`).
Colliders that move in place (walking villagers) carry `dynamic: true` and are tested on every
query instead; after moving any other collider call `collidersChanged()`. 30,000 moves: 66 ms with
the grid vs 1555 ms linear on a stress level (Emberfall 72 vs 296 ms).

### 3.7 Loading: sliced build, shore worker, parallel compile

- **Sliced build.** `World.build` awaits a `setTimeout(0)` between steps and `_buildProps` is a
  generator that yields every ~12 ms, so the loading bar keeps moving on big levels.
- **One shore bake, in a worker.** The water's shore / depth / flow texture (8 texels per tile) is
  a pure function in [`WaterShore.bakeShore`](../../src/engine/world/WaterShore.js). Terrain is
  built with `deferShore: true`; small levels bake once after the waterfalls (`water.refresh()`),
  big levels start `water.refreshAsync()` in [`shoreWorker.js`](../../src/engine/world/shoreWorker.js)
  as soon as every static collider exists and await it after the merge. The bake tests only the
  colliders touching each wet tile (byte-identical output). `dynamic` colliders (villagers) are
  excluded from the bake and its signature — before that, the first frame re-baked the whole
  texture on the main thread (421–450 ms) and drew villagers into the water as posts.
- **Parallel compile.** The world's programs start compiling (`compileAsync`,
  `KHR_parallel_shader_compile`) while villagers, weather and UI are created; see
  [RENDER_PIPELINE.md §9](RENDER_PIPELINE.md#9-warm-up-no-shader-compiles-during-play).
- **A campaign's next level, built ahead** (KNOWN_ISSUES CMP-01,
  [GAME.md §3.9](GAME.md#39-campaigns-the-level-half-and-swaplevel)). The world build is one step
  generator (`World.buildSteps`) over step generators of the long builders (terrain per tile,
  merges per batch, the forest scatter, the foliage per 32 tiles, `kdSplit` per halving — with a
  comparator-free sort —, the outer ground per two rows); a whole build runs them in one go, a
  campaign runs the level behind the nearest open exit in the page's idle time
  (`requestIdleCallback`, ≤ 8 ms a slice, 3 ms kept for the frame) while the player walks toward
  it, with everything that touches the running game held until `World.attach()` at the travel.
  Measured in [§2.7](#27-campaign-travel).
- Load phases are recorded in `world.stats.phases` and `game.loadStats`. Starfall Vale's
  `World.build` went from 4.4–5.2 s to 3.1–3.6 s with this work (interleaved runs on a heavily
  loaded machine; total load 9.6–10.3 s → 7.1–8.5 s) and measured 1.5–2.1 s in the final
  verification on a quieter machine.

### 3.8 Far actors and far particles

- **Actor throttle** (big levels only): villagers and critters farther from the camera focus than
  `max(42, 1.15 × camera distance + 4)` update every 4th frame (`FAR_EVERY`), with the accumulated
  time (clamped to 0.25 s per update); a villager in a conversation always updates. Small levels
  keep exact per-frame behaviour.
- **Particle cull** (big levels): particle areas, waterfall mist and chimney smoke whose box is
  more than 34 units (`particleCull`) from the camera focus get `enabled = false` — only a
  zoomed-out view reaches them, where they are specks in the tilt-shift blur. The camera-following
  dust and rain / snow are exempt.
- Waterfall spray bursts only fire for falls within 30 units of the camera focus.

### 3.9 ResolutionGovernor

[`ResolutionGovernor`](../../src/game/ResolutionGovernor.js) (game only):

1. **Pixel budget.** When the window changes, `engine.maxPixelRatio` becomes
   `min(1.25, √(2.1 MP / (width × height)))`: a 2560 × 1440 window renders at ≈ 1930 × 1086 and
   is scaled up by the browser; ≤ 1080p is untouched.
2. **Dynamic resolution** (needs `EXT_disjoint_timer_query_webgl2`): every 0.5 s of real time
   (`engine.time.realDelta`) it reads the window's GPU time — each PostFX stage's **minimum** over
   the window, summed (`postfx.takeTimingsWindow()`; `gpuMs`, `state().gpuMs`) — and the window's
   mean real frame interval (`frameMs`); decisions use the **median of the last 5 windows**
   (`medianMs`). After 4 windows (≈ 2 s) whose median is slow (> `slowMs` 13.5 ms) **and** whose
   frames are late (`frameMs` > `lateMs`, 1.1 × 1/60 s ≈ 18.3 ms) **with the GPU busy across them**
   (the median ≥ `busyShare` 0.85 × `frameMs`) `renderScale` drops by 0.1 (not below 0.7); after 20
   windows (≈ 10 s) whose median is fast (< `fastMs` 8.5 ms) or, projected to the next step's pixels
   (× ((s + 0.1) / s)²), stays under `slowMs` — under 10.34 ms at 0.7, 10.67 at 0.8, 10.93 at 0.9 —
   it rises by 0.1; never two steps within 3 s (initial cooldown 2 s). Handing it back (`manual` or
   `enabled` on again) starts afresh: a new window, the samples and counts cleared, 3 s before the
   first step. A campaign travel keeps its scale, counts and samples — harmless as measured: a
   travel's frames can only lower a window's minimum, and from its third window on the new level the
   median lies within that level's own readings ([GAME.md §11.2](GAME.md#112-resolutiongovernor)).

**Why a minimum, late frames, a busy GPU and a projection** (2026-10-30,
[GAME.md §11.2](GAME.md#112-resolutiongovernor), KNOWN_ISSUES REN-14, REN-16, REN-18). Until then it summed the stages' EMAs, a mean of the timer
queries' spans. Under the 60 fps cap the GTX 1060 lowers its clock until the GPU is about half busy
(1.1–1.6 GHz; the settled window minima 50–62 % of 16.67 ms), the scene stage's query spans the CPU's
submission of its draw calls while the GPU waits for them, and other clients' work lands in some
queries: at 1600 × 900 the EMA sum read 14–18 ms whatever the view cost (the frame ≈ 5.2 ms at the
full clock), so 20 of 22 standard views of Aurelis, and Emberfall, sat at 0.7–0.9 with the frames on
time and never climbed back. A stage's minimum is its own cost at the window's clock (a frame whose
query spans another client's work or an occasional wait for the CPU reads long, the cheapest one
does not), and a stage no longer drawn drops out; the late-frame gate keeps a downclocked GPU whose
frames keep 60 fps at scale 1. The busy share keeps out late frames a lower resolution cannot
shorten, where the same downclock lifts the reading over 13.5 ms with the GPU idle half the
interval — the CPU's work outside the GPU's queries, a 30 Hz cadence (with the late-frame gate alone
they had stepped Emberfall at 1080p to 0.9 and wandered 1 → 0.9 → 1): a GPU overload's late slow
windows read 0.89–1.3 of their interval (median 0.97) with the synthetic test pass, those 0.17–0.56.
Real content's margin is thinner: with the pixel budget lifted at 3840 × 2160 and no test pass,
Emberfall at 21.2 ms read 0.83–1.07 (median 0.90; one window under 0.85 restarted the count, so its
first step came at 5.27 s instead of the synthetic 3.1–3.3 s, then 0.8 on time) and Aurelis at
18.8 ms 0.82 and 0.93–0.99 (one step, to 0.9, at 3.10–3.15 s). The gate's margin is also the
driver's clock policy: a driver that kept an idle GPU 85 % busy or more at its lowest clock (some
laptop or integrated-GPU governors) would let a 30 Hz cadence and the CPU's work outside the queries
count again (REN-18, REN-17's outside case). On the way back the same downclock held a lower scale
over `fastMs` once an overload was gone (8.4–10.77 ms on a quiet GPU about half busy): with the old
up-step the climb stalled in 19 of 26 measured back phases at 1080p
and 1 of 16 at 1600 × 900 (REN-16). The projection asks only that the next step would not cross the
down-step's bar, so it climbs out of the downclock — whose medians came within 0.16 ms of the 0.9 bar
in the measured climbs; a driver that kept the quiet GPU ≈ 64 % busy (≈ 10.7 ms at every scale)
would hold the climb — and never into an overload. A step down needs a median ≥ `busyShare` ×
`lateMs` ≈ 15.6 ms, a step up a next scale projected under 13.5 ms, so the two do not ping-pong
unless the clock falls on a busy GPU: no measured climb stepped back, and a 30 Hz cadence no longer
steps at all.

**Limits.** A wait for the CPU inside a timed stage in every frame (a stage bound by its draw
submission) reads as GPU time, busy share and all, so it still steps the scale down for nothing
(REN-17) — an accepted limitation of the fix: the governor before it stepped on it too, and a
CPU-aware gate, which would end it, is not built ([GAME.md §11.2](GAME.md#112-resolutiongovernor)); a GPU-bound frame the display holds for a whole extra vsync reads under the share and keeps
its scale (REN-20); a cost paid on only some frames hides under the minimum (REN-19). It is reactive
only: a GPU-bound 54.5–60 fps stays at 1. Another client's GPU work makes the frames late without
lifting a minimum, and leaves our GPU's share low, so a shared GPU does not step it down by itself.

**Measured** alone on the GTX 1060 (`sandbox/governor.json`; three batches on 2026-10-30, then two
on the final code, that day and on 2026-11-04; Aurelis's 22 QA views and its title, Emberfall and
Cinderwatch Pass, at 1600 × 900 and 1920 × 1080): with +0 and +3 ms of an extra full-screen pass no
view stepped — the readings 4.4–11.6 ms unloaded at 1.0–1.96 GHz (where the EMA read 14–18 ms), up
to 14.9 ms with +3 ms, the frames 16.67–17.7 ms on average (the headless compositor's cadence moves
between sessions; one window in ≈ 3,700 at 18.34 ms in the first batches, just over `lateMs`, none
on the final code). On the final code +20 ms stepped 1 → 0.9 in 3.05–3.22 s (the check asserts a
first step within 6 s at both sizes, by the documented thresholds) and settled at 0.8 at
1600 × 900 (by 6.1–6.3 s) and at the 0.7 floor at 1080p (by 9.25–9.34 s; its frames there still
late, 17.8–19.2 ms); +12 ms stepped to 0.8 at 1080p and not at all at 1600 × 900, where its
GPU-bound frames ran 17.7–18.2 ms on average, at or under `lateMs` (55–56.5 fps: on a 60 Hz
display a frame shown twice every few vsyncs; never 4 late
windows in a row: reactive only). Their late slow windows read 0.89–1.3 of the interval, so every
one counted. With the load gone all 24 back phases came back to 1: 22.26–23.15 s from 0.8,
33.45–34.11 s from 0.7, the rule's own pace — 13 of the 56 steps up counted medians over `fastMs`
(up to 10.77 ms at 0.9 at 1080p, 0.16 ms under its bar; the driver down to 0.89 GHz), which the old
up-step could not (it stalled in 19 of 26 such back phases at 1080p and 1 of 16 at 1600 × 900,
REN-16). The busy share's probes, part of every run: 25 ms of CPU work a frame in an `update`
listener (outside the queries; `GOV.cpu`, 30 s: the frames 26.9–28.6 ms, the reading up to 13.8 ms)
and a 30 Hz cadence (`GOV.cadence(2)`, 45 s: the reading up to 20.2 ms, the median over 13.5 ms in
175 windows of 7 of its 16 runs, all in the session whose driver dropped the idle card to 0.81–1.0
GHz) never stepped — the GPU 0.17–0.56 of those intervals; the same CPU work inside the scene pass's
query (`GOV.cpu(25, { inside: true })`, not in `governor.json`: its mesh compiles a program
mid-game) still steps to the floor (on the final code 1 → 0.7 by 9.2–16.4 s — Aurelis at
1600 × 900 by 9.21 and 13.2 s, Emberfall at 1080p by 13.81 and 16.36 s —, the frames 27–28 ms at the
floor; REN-17); the render's CPU time
(`beforeRender` → `afterRender`) stayed 2.3–2.4 ms at the median under a +20 ms GPU overload and
read 27 ms with the stall inside — what a CPU-aware gate would compare.

Each step reallocates the drawing buffer and all post targets — a hitch of a few ms, up to
~0.2 s on a busy GPU — hence the conservative rules. `manual = true` (the debug panel's render-scale
slider, *Render › dynamic resolution*) hands `renderScale` back to the user; `enabled = false`
stops it (the pixel budget still applies). The PostFX MSAA sample count is chosen once at start
(4, or 2 above 1.8 MP).

### 3.10 Editor job queue and chunk batching

The editor's 3D preview must stay at the display rate while a brush changes terrain under
hundreds of props ([`Viewport3D._syncAll` / `_runJobs`](../../src/editor/viewport3d/Viewport3D.js)):

- **Data first, meshes later.** Edits update the level data and the `TileMap` tile records at once
  (`TileMap.updateTiles`): picking, tools and overlays are always current. Change events are
  coalesced to one sync per frame and only the reported object ids are diffed.
- **During a transaction** (stroke, drag, slider) at most **one** rebuild runs per frame: a
  ≈ 3.5 ms row slice of the dirty 16 × 16 terrain chunk nearest the brush (a chunk re-baked at
  most every 45 ms; 1.5 ms slices when the smoothed CPU frame time exceeds 11 ms), or the water
  (geometry in place every ≥ 90 ms, the shore texture re-baked in 12 × 12-tile blocks in a worker),
  or one queued prop build. Moved props and props on moved ground are only **translated**; their
  exact rebuild waits for the commit.
- **Outside transactions** the queues drain within ~9 ms per frame (at least one job).
- **When editing pauses** (250 ms): props are re-batched, big-level terrain cells re-merged, then
  scenery (forest border, outer ground) in time slices and — with the atmosphere preview — the
  ground foliage.
- **Static batching** (`ObjectPreview` / `PropBatcher`): props are merged per material per
  16 × 16-tile chunk (32 × 32 on levels > 64 tiles); a chunk whose props change is dissolved at
  once and re-merged later; the original meshes stay in the scene on layer 27 (`BATCH_LAYER`) for
  picking and outlines.
- **Big levels** (either side > 64 tiles): terrain chunk meshes merge per material into 48-tile
  cells (`TerrainBatcher`, `BATCH_CELL`) once editing pauses, and merged chunks / cells cast
  through shadow-only proxies. (Sprite shadow quads are shadow-pass-only in the editor on every
  level — `ActorPreview`.)
- **Render throttles**: the shadow map re-renders every 3rd frame during a transaction (every 6th
  on heavy frames) or when the sun moved; the view that is *not* being drawn in renders at half
  rate; above 14.5 ms CPU the 3D preview renders at a steady half (or third) rate during strokes;
  a splitter drag resizes the drawing buffer at most every 100 ms.
- **Late frees**: replaced builds are freed one frame after their replacement rendered, so
  shared programs are never released and recompiled; programs for new materials, the outline masks
  and the Place-tool ghost compile in the background.
- **Exactness**: once `view3d.busy` is false, terrain, water, shore bytes and props equal a fresh
  full build — `sandbox/editor_perf*.json` checks it after every stroke series.

| Constant | Value | File |
| --- | --- | --- |
| `FRAME_BUDGET_MS` | 9 | `Viewport3D.js` |
| `IDLE_MS` | 250 | `Viewport3D.js` |
| `STROKE_SLICE_MS` / `STROKE_SLICE_MS_HEAVY` | 3.5 / 1.5 | `Viewport3D.js` |
| `HEAVY_FRAME_MS` / `OVER_BUDGET_MS` | 11 / 14.5 | `Viewport3D.js` |
| `STROKE_CHUNK_MS` / `STROKE_WATER_MS` / `STROKE_ACTORS_MS` | 45 / 90 / 120 | `Viewport3D.js` |
| `MAX_OUTLINED` | 120 | `Viewport3D.js` |
| `EDIT_CHUNK_SIZE` / `BATCH_CELL` / `SHORE_BLOCK` | 16 / 48 / 12 | `TerrainPreview.js` |
| `BATCH_CHUNK` / `BATCH_CHUNK_BIG` / `BATCH_LAYER` / `LIGHT_POOL_SIZE` | 16 / 32 / 27 / 12 | `ObjectPreview.js` |

### 3.11 Combat (combat levels only)

How Cinderwatch Pass stays inside the budgets of [COMBAT.md §18](../contracts/COMBAT.md#18-performance-budgets)
with 58 enemies:

- **Nothing on peaceful levels.** `Game` imports `CombatSystem` dynamically and only when
  `levelHasCombat(level)`: peaceful levels fetch no combat rules, compile no combat program and
  build no pool. Since 2026-09-28 (KNOWN_ISSUES COMBAT-17)
  they also fetch none of the combat engine modules: `CombatSystem` imports `FxQuads`,
  `GroundMarkers`, `FxSprites`, `MonsterSprites` and the combat UI from their own files,
  `vite.config.js` marks those 9 modules side-effect free (so the engine barrel's re-exports put
  nothing into chunks that do not use them), `UI.js` gets the combat UI classes from
  `UI.useCombatUI()` instead of importing them, the combat CSS is its own `combat.css`, and the
  game modules the editor shares import engine modules directly, not the barrel. What remains in
  shared modules is COMBAT-23 (≈ 24 kB gzip).
- **Two batches for all combat visuals.** Every slash, star, pickup, projectile and ember-wall
  flame is an instance of one `FxQuads` batch; every telegraph an instance of one `GroundMarkers`
  batch (draped in the vertex shader over a height texture baked at load in ≤ 6 ms slices). Both
  are hidden at zero instances. The nine burst presets share one new particle pool. No runtime
  point lights (the spells' and moves' lights are the 4 combat VFX lights every level has since
  2026-10-21, [lighting.md §4.1](modules/lighting.md#41-vfxlights-the-combat-vfx-lights)).
- **One sprite program.** All combat sprites use `luminati-sprite3d-lit-fx-v1`; flash, glow and
  highlight are per-sprite uniforms, not materials. Enemy shadows use the existing shadow-only
  proxies and the instanced `BlobBatch`.
- **Dormancy.** Enemies more than 32 u from the player that are not aggroed are not updated at
  all (checked every 0.25 s); aggroed enemies are never throttled.
- **Rationed path searches.** Chasers walk straight while the way is clear (a grid line test every
  6 f) and search the walk grid only otherwise; `CombatSystem` allows 2 searches per combat
  sub-step (`NAV_SEARCHES`; a refused enemy keeps its old path and asks again), each bounded to
  6000 expanded cells and allocation-free (typed arrays built once, a binary heap), so a crowd that
  loses sight of the player cannot spike a frame.
- **Pools, no allocation per frame.** Fixed pools for projectiles (64), pickups (64), markers (48),
  FX quads (512 since *Vanquish the Evil Dragon*: a party of four's spells and a dragon's barrage at
  once; 256 before), DOM numbers (40), bars (32) and edge arrows (8); reused vectors and hit queues.
  DOM labels write `translate3d` only when the rounded pixel changes (0 draw calls).
- **Set pieces** (*Vanquish the Evil Dragon*, [COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon)).
  The ambient step runs only on a set-piece level and only while a story scene holds the player; it
  updates the idle foes within 32 u of the camera's look-at point or the player. At most 2 sky
  dragons a level (`MAX_SKY_DRAGONS`: each a draw call and its fireballs' quads). The packages'
  frames, projectile looks and status bursts add no program, pool or draw call (V13); the measured
  views are in [§2.8](#28-vanquish-the-evil-dragon).
- **The heroes' looks** (2026-10-19 / 21; [COMBAT.md §28 A13–A16](../contracts/COMBAT.md#28-party-allies),
  §29.3). Each hero's look is a lazy chunk (on `b4926bf`: Ice 64.52 kB, Holy 31.42 kB, Earth
  45.28 kB, Sword 44.83 kB, a shared `glowSpots` 0.83 kB) imported only where its hero can fight, so the game chunk
  stayed 371.31 kB and Cinderwatch and Emberfall fetch none (dev and `--dist`). Programs, all
  compiled by the warm-up: the FX batch's halo (one, shared), the crystals' and the frost's, the
  swords' two, the spikes' two and the dome's one — at load = after a full fight: Sunhallow 79, the
  Wyrmspine and the lair 75, the `party-vq` fixture 56, the `combat.hero` fixture the traveler's
  + 3; Emberfall 57, Cinderwatch 63. Draw calls only while a piece stands: the swords + 2 (with
  their shadow), the stone spikes + 2 (with their shadow), the dome + 1, the halo + 1 while a
  haloed quad lives (so the swords with their lit quads + 3). The four heroes casting together on a
  pack at Sunhallow's noon and in the lair (`sandbox/vq_vfx.stack.json`, `.lair`) and in the
  review's real-time fights: ≤ 179 draw calls, FX quads at most ≈ 185–257 of
  512 (the cleric's decor is skipped below 96 free), no light refused. Timing, synced (the GPU drained by a
  1-pixel `readPixels` before a step is timed — an unsynced step measures the GPU's back-pressure,
  100–310 ms) and on a busy-loaded GPU (several redraws per task, the minimum — a frame-paced
  reading swung ±30 % with the GPU's clock: `combat_hero.js` `gpuAt`): a cast frame's CPU within
  master + 0.5 ms (the four payoffs on one frame 3.1 against 2.7 ms), each move's GPU ≤ + 0.19 ms
  (Skyfall's impact + 0.17–0.19 against + 0.11–0.12 on the build before), load and travel within
  noise.
- **Lazy enemy packs** (2026-10-22, *The Bells of Evermere*; [COMBAT.md §30](../contracts/COMBAT.md#30-the-bells-of-evermere)).
  A campaign's own kinds — defs, brains, painters, FX frames, presets, marker styles, level
  systems — are a chunk `CombatSystem.load` imports before it builds anything, only where the
  level's enemy kinds need it (`packsFor`); the core's Evermere-only code is in the pack's
  `core.js`, so the `CombatSystem` chunk grew by the API alone (+5.25 kB at the core's merge, the
  bellwarden's seams +2.4 kB). The pack's frames are generation 3 (pixel.md §5.6): registered before
  the atlas is built, painted once, no frame of another campaign moves. The warm-up covers them
  like the base kinds' (programs at load = after a full fight on every Evermere level).
- **Warm-up.** `combat.warmup(far)` renders one instance of every batch, uploads every sheet and
  primes every burst before `_compileScene()`, so the program count after a full fight equals the
  count at load (63; `combat.programs.json`).

---

## 4. How to measure

### 4.1 The harness

```bash
# frame rate at the start position (fps window 3 s by default; --fps=0 disables it)
npm run check -- --page=game.html --query=autostart=1 --out=perf_ember --wait=6000
npm run check -- --page=game.html --query="level=starfall-vale&autostart=1" --out=perf_sv --wait=8000
```

`.check/<out>/report.json` holds `fps: [{ label, fps, p50ms, p95ms }]`, the `evals` results of
the script, console errors / warnings and the GPU string. Remember the ~56–60 Hz compositor cap:
use it to catch hitches (p95, max) and regressions, not to measure headroom.

A reusable measurement script (save it under `.check/`, which is gitignored, and pass
`--script=.check/perf.json`):

```json
[
  { "eval": "__game.game.resolution.enabled = false; __game.engine.renderScale = 1; 'governor off'" },
  { "eval": "__game.teleport(70, 57.5); __game.setTime(17.2); 'at the square'" },
  { "wait": 2000 },
  { "eval": "__game.postfx.enableTimings(true)" },
  { "fps": 3000, "label": "square" },
  { "eval": "JSON.stringify({ state: __game.state(), gpuMin: __game.postfx.timingsMin, gpu: __game.postfx.timings })" },
  { "eval": "JSON.stringify({ load: __game.game.loadStats, phases: __game.world.stats.phases, loadMs: __luminati.loadMs, programs: __game.engine.renderer.info.programs.length })" },
  { "shot": "square" }
]
```

(`(70, 57.5)` is Hearthwick Square on Starfall Vale; on another level use a spot from
[../design/levels/](../design/levels/).)

### 4.2 In-page numbers

| What | Where | Notes |
| --- | --- | --- |
| Scene draw calls / triangles | `__game.state().drawCalls`, `.triangles` (= `postfx.sceneInfo`) | Scene render including the shadow pass, excluding post passes — the number the budget refers to. |
| Frame rate | `__game.state().fps` (`engine.time.fps`, smoothed), harness `fps` | |
| GPU per stage | `__game.postfx.timings` (smoothed ms: `scene`, `dof`, `bloom`, `streaks` — the cinematic stage only —, `output`), `timingsMin` (minimum since enabled), `takeTimingsWindow()` (each stage's minimum since the last call, summed, and a new window begun: the governor's reading) | Needs `EXT_disjoint_timer_query_webgl2`; `enableTimings(true)` returns false without it. The game's governor already enables timings; calling `enableTimings(true)` again **resets** the minimums (do it after moving to a spot). `state().gpuMs` = the governor's last window (its stage minima, summed; before 2026-10-30 the summed EMAs, which read higher on the same frames — the minima 7 % below them on Aurelis, 45 % on Emberfall, 44 % on Cinderwatch Pass at 1080p, 0 % under a GPU overload). A script calling `takeTimingsWindow()` while the governor runs splits its window. |
| Point lights | `state().pointLights` (the lamps' THREE lights: descriptors up to 12, else 12), `state().activeLights` (descriptors drawn right now), `state().vfxLights` (the 4 combat VFX lights beside them: `count`, `held`, `lit`); `__game.world.lightPool.pooled`, `.activeCount`, `.active`; `__game.world.stats.lightDescriptors` | |
| Resolution | `state().renderScale`, `state().pixelRatio`; `__game.game.resolution` (`enabled`, `manual`, `gpuMs`, `medianMs`, `frameMs` — the last window's mean real frame interval —, `lateMs`, `busyShare`, `slowMs`, `fastMs`, `minScale`) | Turn the governor off for comparable numbers. `sandbox/governor.json` (helpers `governor_check.js`, `window.GOV`; alone on the GPU) checks it in the game; `npm run governor:test` its decision in Node. |
| Loading | `__game.game.loadStats` (`engine`, `world`, `characters`, `map`, `compile` — wall ms; `shadowVariants` — the shadow primer's proxy count), `__game.world.stats.phases` (CPU ms per build step), `__game.world.stats.buildMs`, `window.__luminati.loadMs` (navigation → first gameplay frame) | |
| World contents | `__game.world.stats` (`objects`, `colliders`, `pointLights`, `lightDescriptors`, `lightsPooled`, `batching`, `terrainMeshes`, `trees`, `foliage`) | |
| Campaign travel | `state().campaign.stats` (`lastMs`: fade-out → fade-in, `lastBuildMs`: its `swapLevel`, `prepared`, `lastPrep`), `state().campaign.prep` (the level built ahead now: `state`, `cpuMs`, `slices`, `maxSliceMs`, `maxStepMs` / `maxStepAt`, `ms`), `__game.game.loadStats.lastSwap` | `sandbox/campaign.prepare.json` / `.big.json` with `sandbox/campaign_prepare.js` (`CP.travel`, `CP.walk` — a rAF gap probe —, `CP.summary()`); `__game.game.campaign.prepareAhead = false` for an A/B in one page ([§2.7](#27-campaign-travel)). |
| Shader programs | `__game.engine.renderer.info.programs.length` | Must not grow after load (tour times, weather, map, dialog). |
| Editor | `__editor.view3d.stats` (`drawCalls`, `triangles`, `cpuMs`, `fps`, `lights`, `lightDescriptors`, `pendingChunks`, `batches`, `batchMeshes`, `terrainBatches`, `terrainBatchMeshes`, `terrainMs`, `waterMs`, `objectMs`, `sceneryMs`, `foliageMs`), `__editor.view3d.busy`, `__editor.ready3d` | |
| Editor strokes | `sandbox/editor_perf.json`, `editor_perf.stress.json` with `sandbox/editor_perf.helpers.js` (`P.setup`, `P.start` / `P.stop` rAF recorder, `P.exactCheck()`) | `npm run check -- --page=editor.html --query=new --out=perf --fps=0 --script=sandbox/editor_perf.json`. Drag coordinates assume the default 1600 × 900 split layout. |

**`renderer.info` caveat.** With `autoReset` on, three resets the counters on every `render()`
call, and PostFX calls it ~20 times per frame — so `renderer.info.render.calls` shows only the last
post pass (1 call). The debug overlay (`DebugStats.update`) turns `autoReset` off on its first
update and resets the counters itself once per frame, so the overlay shows the **whole** frame
(scene + post passes), more than the budget counts. The game runs that update after every frame
even while the panel is hidden, so a script that reads `renderer.info.render.calls` between frames
gets **0** ([TESTING_AND_VERIFICATION.md §9.4](../development/TESTING_AND_VERIFICATION.md#94-draw-calls-triangles-and-shader-programs)).
`PostFX._renderScene` handles both modes and records the scene alone in `sceneInfo` — use that
(`__game.state().drawCalls` reports it).

### 4.3 Comparing before / after

1. Freeze what moves: `__game.setTime(h)` and `__game.lighting.paused = true`,
   `__game.postfx.settings.grade.grain = 0`, teleport to fixed spots; villagers still wander.
2. Governor off, `renderScale = 1`.
3. Compare draw calls, triangles and the light list first (deterministic), then minimum GPU
   timings over several runs, then screenshots.
4. For big-level work, re-check the small-level baselines in [§2.4](#24-small-level-regression-baselines).

---

## 5. Known limits

| Limit | Detail |
| --- | --- |
| Draw calls when zoomed out in town | At the default distance every Starfall town view stays ≤ 283; fully zoomed out (42) the busiest views reach ~300–302 (the budget is stated for the default distance). |
| 12 lights for 20+ lamps | In Hearthwick Square about 3.4 lamps within 12 units on screen are unlit on average at night — by design; every lamp within 9 units of the player is lit. |
| Point-light cost | The 12 lights cost ≈ 1.25 ms of the scene pass even by day (nightOnly lights at low intensity still run the lighting loop). Since 2026-10-21 every lit program also loops over the 4 combat VFX lights (`VfxLights`, parked at intensity 0 while free) on every level. Measured 2026-10-21 on the GTX 1060 at 1600 × 900 (`postfx.enableTimings(true)`, one frozen frame with the 4 lights in the scene and taken out, four alternating runs each, the median of each run's minimum): scene pass +0.55 ms on Emberfall by day (4.75 against 4.20 ms, +13 %; whole frame 6.63 against 6.07 ms, +9 %), +0.42 ms at night (+11 %), Gildhaven +0.53 ms by day (+14 %) and +0.47 ms at night, a Wyrmspine wave-2 fight with the Blizzard's light on +0.25 ms (2.33 against 2.08 ms, +12 %; whole frame +6 %). So ≈ 0.4–0.55 ms of the 16.7 ms frame on every level, peaceful ones included — the price of the fixed 4 (fewer lights would cost proportionally less). The look does not move: the same frozen frame with and without them differs by at most 1 px by 1 level on Emberfall (the noise of drawing it twice), 0 px at night and on Gildhaven. *(2026-10-22)* Once all 4 VFX lights have been lit — four heroes' payoffs together do it in play —, the scene pass can stay ≈ 0.3 ms (≈ 12 %) slower for the rest of the level: lighting the 4 with no hero involved, 2.51 → 2.91 ms on master and 2.51 → 2.88 ms on `f8d8a14`, before the heroes' looks; after a four-hero fight the idle scene pass read 2.83–3.00 against 2.56–2.72 ms on the base. Intermittent (a run on `f8d8a14` rose only at the release, one on master not at all), with identical draw calls, triangles, programs and GL call stream: a driver-side state. Documented, not capped (whole frames ≈ 5.2 ms; a cap of 3 would refuse a hero's payoff light); 3 lit was not measured. |
| The heroes' combat looks | Only on a level where the hero can fight (*Vanquish the Evil Dragon*'s three combat levels; [§3.11](#311-combat-combat-levels-only)): + 2 draw calls while the swordmaster's 3D swords stand, + 2 while the greatshield's spikes stand (each with its shadow), + 1 for his dome, + 1 for the FX batch's halo while a haloed quad lives (four heroes together: ≤ 179); programs Sunhallow 79, the Wyrmspine 75, compiled at load. The cast frame's CPU stays within master + 0.5 ms, each move's GPU within + 0.19 ms. The light at a hit frame lands on foes the core already flashes white and spreads that flash's bloom: the swordmaster's, the cleric's and the greatshield's flashes were lowered for it (they fade on the frame's own time, their flash part × 0.25 by day, none above 6; the ice mage's look predates the rule), but the foes' own hit flash stays the main white at hit frames (a core change offered, not made: [COMBAT_VFX.md §9.2](../design/COMBAT_VFX.md#92-open-items)). |
| Resolution steps | Each governor step reallocates the buffers (few ms to ~0.2 s hitch). A no-reallocation design in PostFX was not done. |
| A reactive governor | Since 2026-10-30 the governor steps down only while the frames are late (the window's mean interval over 18.3 ms) and the GPU is busy across them (the window minimum at least 0.85 of that interval): a GPU-bound 54.5–60 fps stays at scale 1 (Aurelis with a +12 ms test pass at 1600 × 900: the reading ≈ 17.2 ms, the frames 17.7–18.2 ms on average, no step), and it never lowers the scale for a frame rate above that on a high-refresh display. Late frames a lower resolution cannot shorten — the CPU's work outside the GPU's queries, a 30 Hz display or frame cap — no longer step it (KNOWN_ISSUES REN-17's outside case, REN-18), but a wait for the CPU inside a timed stage in every frame reads as GPU time and still does (REN-17, an accepted limitation: [GAME.md §11.2](GAME.md#112-resolutiongovernor)); a GPU-bound frame the display holds for a whole extra vsync keeps its scale (REN-20); a cost paid on only some frames hides under the window minimum (REN-19). Another client's GPU work makes the frames late without lifting the minimum, and leaves our GPU's share low, so a GPU shared with another app or harness run no longer steps it down by itself (pin it for look A/Bs all the same, TOOL-30: a probe's own load moves it). The price of the fix: on a quiet GPU every level renders at scale 1 where the old rule held 0.7–0.9 — ≈ +2.3 ms of GPU a frame at the full clock at 1600 × 900 on Aurelis (≈ +3.7–4 ms downclocked; the frames stay far under 16.7 ms), ≈ +60–70 MB of steady-state post targets, a warmer GPU (the old 0.7 was a de-facto power saver). |
| Garbage | ≈ 105–161 KB of JS garbage per frame, ~45 % from three.js uniform uploads; no GC pauses observed. |
| Title dismiss | One ~107 ms frame at the first key on the title screen (AudioContext creation), noted in the phase-2 verification. |
| Editor on 128 × 128 | ~915 draw calls idle (flames, glow cards, sprites and actors cannot be batched); strokes p95 18–36 ms, worst 36–54 ms. |
| Editor full rebuilds | A full terrain rebuild takes 250–400 ms (load, level rename — the name seeds the tint noise —, legend or water-level change). With the atmosphere preview on, ground foliage rebuilds in one 40–290 ms step after 0.7 s of idle. A chunk re-bake is 6–15 ms of work (sliced). |
| Editor outlines | The first silhouette mask of a very large selection costs ~25 ms once; above 120 selected objects no outline is drawn. |
| Measurement environment | Headless fps is capped at ~56–60 Hz; a frame that misses one interval shows as ~33–36 ms. GPU timers are noisy on a shared GPU — quote minimums. |
| Timer-less GPUs | Without `EXT_disjoint_timer_query_webgl2` the governor only applies the pixel budget (no dynamic resolution) and `postfx.timings` stays empty. |
| `cullByBox` | Caches the world box: only for meshes that never move. |
| Combat | Peaceful levels still carry ≈ 24 kB gzip of combat code in shared modules (COMBAT-23; they fetch no combat chunk since 2026-09-28). The respawn frame after a death (≈ 117–167 ms: teleport and reset) is hidden behind the fade. The frame-gap assertion of `combat.programs.json` needs an idle GPU (TOOL-18). Fixed on 2026-09-28: the death screen's first-show frame (COMBAT-02), the marker height bake's half-resolution fallback (COMBAT-09), the barrel's ≈ 44 kB gzip on peaceful levels (COMBAT-17), editor enemy previews at ≈ 2.85 draw calls each — now ≈ 0.3 through an instanced batch (COMBAT-10). |
