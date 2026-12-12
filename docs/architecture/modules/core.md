# Core module: Engine, Input, CameraRig, EventEmitter, constants, math

> **Purpose.** This is the reference for the foundation of every Luminati front end: the render
> loop with its ordered systems (`Engine`), keyboard and mouse input with named actions
> (`Input`), the diorama follow camera (`CameraRig`), the tiny event bus (`EventEmitter`),
> the engine-wide constants and the seeded math, noise and randomness helpers. It covers every
> public member, its defaults and its behaviour at the edges, and the order things run in each
> frame.
>
> **Audience:** engine and game programmers, and AI agents changing or wiring these classes.
>
> **Source of truth:** [`src/engine/core/Engine.js`](../../../src/engine/core/Engine.js),
> [`src/engine/core/Input.js`](../../../src/engine/core/Input.js),
> [`src/engine/core/CameraRig.js`](../../../src/engine/core/CameraRig.js),
> [`src/engine/core/EventEmitter.js`](../../../src/engine/core/EventEmitter.js),
> [`src/engine/constants.js`](../../../src/engine/constants.js),
> [`src/engine/utils/math.js`](../../../src/engine/utils/math.js),
> [`src/engine/utils/own.js`](../../../src/engine/utils/own.js).
> The binding contract is [ARCHITECTURE.md §4.1](../../../ARCHITECTURE.md). Where this page and
> the contract differ, the code (and this page) wins.
>
> **Related:** [modules index](README.md) · [render.md](render.md) (`globalUniforms`, PostFX) ·
> [audio.md](audio.md) · [OVERVIEW.md](../OVERVIEW.md) · [GAME.md](../GAME.md) (how the demo wires the loop) ·
> [INPUT_AND_CONTROLS.md](../../specs/INPUT_AND_CONTROLS.md) (what each action does in game and editor)

---

## 1. At a glance

| Export | File | What it is |
| --- | --- | --- |
| `Engine`, `disposeObjectTree` | `core/Engine.js` | Owns `WebGLRenderer`, `Scene`, `PerspectiveCamera`, `Input` and the `setAnimationLoop` loop. Runs registered *systems* in a fixed order, resizes to its container and reports errors without stopping the loop. |
| `Input`, `DEFAULT_BINDINGS` | `core/Input.js` | Keyboard (by `KeyboardEvent.code`), wheel and pointer state (and, opt-in, mouse buttons), with named actions and per-frame press/release edges. No gamepad (removed 2026-10-14). |
| `CameraRig` | `core/CameraRig.js` | The diorama camera: narrow FOV, high pitch, far away, smoothed follow with look-ahead, a limited Q/E orbit arc, zoom, shake and bounds; a director's framing (eased shots, an orbit) for cutscenes ([§4.5](#45-framing-a-directors-shot)); and the view extras a level's camera vistas set ([§4.6](#46-view-extras-camera-vistas)). It writes `globalUniforms.uCameraYaw` / `uCameraPosition`. `FRAMING_LIMITS` is exported by the file only, not by the barrel. |
| `EventEmitter` | `core/EventEmitter.js` | `on / off / once / emit` with copy-on-write listener lists. `emit` allocates nothing for up to 4 arguments. |
| `PPU, TILE_SIZE, LEVEL_HEIGHT, DIRECTIONS, RENDER_ORDER` | `constants.js` | World units and conventions. |
| `clamp … bayer4` (17 helpers) | `utils/math.js` | Scalar helpers, frame-rate independent damping, the seeded PRNG (`mulberry32`, `RNG`), a lattice hash, value noise, fBm and 4×4 Bayer dithering. |
| `isOwnKey`, `ownValue`, `showValue`, `toText`, `toNumber`, `hasUnconvertible`, `stripUnconvertible`, `ownColor` | `utils/own.js` | Own-key lookups for names from level data, conversions that never throw, the load's sweep of unconvertible values and the colour-name guard for three.js ([§7.1](#71-names-and-values-from-level-data-srcengineutilsownjs)). |

All of them except `utils/own.js` are re-exported by [`src/engine/index.js`](../../../src/engine/index.js); import `own.js` by path.

**Sandbox:** [`sandbox/core.html`](../../../sandbox/core.html) (+ `core.js`). It is a golden-hour
flagstone diorama with a crystal marker you steer with WASD. It shows a live readout of keys,
edges, actions, move vector, pointer and camera, plus sfx, ambience and music controls
with an oscilloscope. `window.__core` exposes `engine, rig, audio, input, marker, THREE, tests,
runAllTests(), analyzeAudio(), exerciseAudio(), teardown(), state, resizeLog, dispatchKey()`; the
page also sets `window.__engine`.

```bash
npm run check -- --page=sandbox/core.html --query= --out=core --wait=3000 --script=sandbox/core.actions.json
# audio-focused scripts: sandbox/core.audio.actions.json, sandbox/core.audio2.actions.json
```

---

## 2. Engine

### 2.1 Constructor

```js
new Engine(opts?)
```

| Option | Type | Default | Notes |
| --- | --- | --- | --- |
| `container` | `HTMLElement` | `document.body` | The canvas fills it (`width/height: 100%`). With `document.body` or `document.documentElement` the engine runs **full-window**: the canvas is `position: fixed` and is sized from `window.innerWidth/innerHeight`. Otherwise a `ResizeObserver` watches the container. |
| `maxPixelRatio` | number | `1.5` | Cap on `devicePixelRatio`. The demo passes `1.25`. Mutable later (`engine.maxPixelRatio = …; engine.resize()`). |
| `renderScale` | number | `1` | Multiplier on the capped pixel ratio, clamped to `0.25..1`. |
| `shadowMapType` | `THREE.ShadowMapType` | `THREE.PCFShadowMap` | `THREE.PCFSoftShadowMap` is silently mapped to `PCFShadowMap`: three r186 removed it and would warn on every page. `PCFShadowMap` is soft and honours `light.shadow.radius`. |
| `clearColor` | `ColorRepresentation` | `0x0b0e1a` | Opaque clear colour (deep night blue). |
| `preserveDrawingBuffer` | boolean | `false` | Needed only for `canvas.toDataURL()` captures. |
| `inputTarget` | `EventTarget` | `window` | Where `Input` listens. The level editor passes `new EventTarget()` so the engine's `Input` never sees the page's keys. |
| `exposeGlobal` | boolean | URL has `?debug` or `?autostart` | Sets `window.__engine = engine`. The editor passes `false`. |
| `manualStep` | boolean | URL has `?fixedstep` (any value but `0`) **together with** `?autostart` or `?debug` | Start in manual-step mode (see `manualStep` in §2.2): no animation loop; frames advance only through `step()`. For tests and bots; a stray `?fixedstep` on a normal page is ignored, because it would freeze it. |

What the constructor sets up:

- **Renderer:** `new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer })`.
  It also sets `shadowMap.enabled = true`, `toneMapping = ACESFilmicToneMapping`,
  `toneMappingExposure = 1` and `outputColorSpace = SRGBColorSpace`. Anti-aliasing comes from
  PostFX's MSAA scene target, and tone mapping is applied once by PostFX's `OutputPass`. See
  [render.md](render.md).
- **Canvas:** the class is `luminati-canvas`, with `display: block`, `touch-action: none`,
  `outline: none` and `tabIndex = -1`. It is appended to the container.
- **Camera:** `PerspectiveCamera(28, 1, 0.5, 400)` placed at `(0, 12.7, 20.4)` looking at the
  origin. Its aspect is set by the first (forced) resize at the end of the constructor. A
  `CameraRig` normally takes it over.
- **Listeners:** `webglcontextlost`, handled with `preventDefault` so the context can be restored,
  and `webglcontextrestored`, window `resize` (which also catches browser zoom and DPR changes)
  and the container `ResizeObserver`. The constructor then does an immediate forced resize.

### 2.2 Members

| Member | Kind | Description |
| --- | --- | --- |
| `renderer` | `THREE.WebGLRenderer` | See above. |
| `scene` | `THREE.Scene` | The single scene. |
| `camera` | `THREE.PerspectiveCamera` | fov 28, near 0.5, far 400. |
| `input` | `Input` | Created with `opts.inputTarget ?? window`. |
| `events` | `EventEmitter` | Engine events (see §2.4). |
| `time` | object | `{ elapsed, delta, frame, timeScale, realDelta, realElapsed, fps }`. `delta` = min(real Δ, **1/20 s**) × `timeScale`. `elapsed` sums `delta`, so it is scaled time. `realDelta` / `realElapsed` are unclamped wall-clock values. `fps` is an exponential moving average (factor 0.05) of 1/realΔ. Set `time.timeScale` to slow or pause simulation (0 pauses systems' dt, not rendering). |
| `opts`, `container`, `maxPixelRatio` | | Constructor inputs. |
| `resizeThrottleMs` | number, `0` | When > 0, automatic resizes run at most this often and once at the end. The canvas is CSS-stretched in between. The editor raises it while a splitter is dragged. |
| `width`, `height` | getter | Canvas size in **CSS px** (floored, ≥ 1). |
| `pixelRatio` | getter | `min(devicePixelRatio, maxPixelRatio) × renderScale`. |
| `aspect` | getter | `width / height`. |
| `drawingBufferSize` | getter | `renderer.getDrawingBufferSize()` in device px. The `Vector2` is reused, so copy it to keep it. |
| `canvas` | getter | `renderer.domElement`. |
| `renderScale` | get/set | `0.25..1`. Setting it forces a resize. The demo's `ResolutionGovernor` lowers it in 0.1 steps when the GPU is slow; see [PERFORMANCE.md](../PERFORMANCE.md). |
| `running` | getter | Whether the loop is running (in manual-step mode: whether the engine was started). |
| `manualStep` | get/set | Manual stepping (opt-in; added 2026-09-28 for the deterministic play-through bot, KNOWN_ISSUES COMBAT-14). While on, the engine installs **no** animation loop — `start()` / `stop()` only mark it started / stopped — and frames advance only through `step()`, e.g. a fixed 1/60 s as fast as the page allows, so a scripted run repeats frame for frame on any GPU load (`sandbox/combat_play.js`). Turning it off reinstalls the loop if the engine is started. Starts from `opts.manualStep` or the URL flag. Normal play never turns it on. |
| `systems` | getter | Registered systems in execution order (a new array). |

| Method | Returns | Description |
| --- | --- | --- |
| `addSystem(system, order = 0)` | `system` | Registers `{ name?, update?(dt, t, engine), lateUpdate?(dt, t, engine), dispose?() }`. Systems run in ascending `order`, and equal orders keep insertion order. Re-adding a registered system only changes its order. A class instance works directly (`engine.addSystem(lighting, -10)`). The name used in error logs is `system.name \|\| system.constructor.name`. |
| `removeSystem(system)` | boolean | Unregisters the system without disposing it. |
| `setRenderFn(fn \| null)` | | Replaces `renderer.render(scene, camera)` with `fn(dt, t)`, for example `(dt) => postfx.render(dt)`. `null` restores the default. |
| `start()` | `this` | Idempotent. The **first** `start()` forces one `'resize'` emit, so listeners added after construction (PostFX, UI) get the initial size. Emits `'start'`. |
| `stop()` | `this` | Idempotent. Emits `'stop'`. |
| `step(realDt = 1/60, { render = true } = {})` | | Advances exactly one frame, with the same clamping and time scale as the loop. Useful for tests or rendering while stopped. `render: false` runs the frame without drawing it (no `'beforeRender'`, render function or `'afterRender'`; `input.endFrame()` still runs) — a manual-step bot that draws every n-th frame. |
| `redraw()` | | Draws the current frame again without advancing it: the render step alone (`'beforeRender'`, the render function, `'afterRender'`) with dt 0 — e.g. before a screenshot after `step(dt, { render: false })`. |
| `resize()` | | Forces a resize pass (emits `'resize'` even if nothing changed). |
| `dispose({ disposeScene = true } = {})` | | Stops the loop and emits `'dispose'`. It then calls `dispose()` on every system in **reverse** order and disposes `input`, observers and the window listener. With `disposeScene` it walks the scene through `disposeObjectTree`, which frees **shared** geometries, materials and textures too. Finally it runs `renderer.dispose()` and `forceContextLoss()`, removes the canvas, clears `events` and deletes `window.__engine`. A second call is a no-op. |

`disposeObjectTree(root)` disposes each geometry, material, material texture (including textures
in `ShaderMaterial.uniforms`), `customDepthMaterial`, `customDistanceMaterial`, light shadow map,
`InstancedMesh`, `scene.background` and `scene.environment` **once**.

### 2.3 Frame order

Every `setAnimationLoop` tick, or every `step()`, runs `_frame(realDt)` (with
`step(dt, { render: false })` the three render steps G–I are skipped; `redraw()` runs only them):

```mermaid
flowchart LR
  B["systems.update(dt, t, engine)<br/>ascending order"] --> C["events 'update'(dt, t)"]
  C --> D["systems.lateUpdate(dt, t, engine)"]
  D --> E["events 'lateUpdate'(dt, t)"]
  E --> F["globalUniforms.uTime = t"]
  F --> G["events 'beforeRender'"]
  G --> H["render fn(dt, t)<br/>or renderer.render"]
  H --> I["events 'afterRender'"]
  I --> J["input.endFrame()<br/>(clear edges, wheel)"]
```

- If a system or listener disposes the engine mid-frame, the frame stops after `'lateUpdate'`
  and does not render with a disposed renderer.
- **Error isolation:** a throwing system phase, event listener or render function is logged
  **once per (owner, phase)** with `console.error('[Engine] … threw in … (further errors from it
  are suppressed)')`. It also emits `'error'` `{ label, phase, error }`. The loop keeps running,
  and later systems still run. A system that throws every frame therefore shows only one error,
  so check `'error'` events when something silently stops updating.
- Frame-event listeners are called as `fn.call(engine.events, dt, t)`.

How the demo game uses the order for every level (`Game.init` in
[`src/game/Game.js`](../../../src/game/Game.js); see [GAME.md](../GAME.md)):
`LightingSystem` at order −10 (clock and palette in `update`, shadow frustum in `lateUpdate`),
then a `game` system at 0 (player, NPCs, `CameraRig.update`, `SpriteManager.update`, particles …),
then `AudioSystem` at 20. The `'lateUpdate'` event drives `ui.update`, the render fn does
`postfx.setFocus(); postfx.render(dt)`, and `'afterRender'` drives the debug stats.

### 2.4 Events (`engine.events`)

| Event | Arguments | When |
| --- | --- | --- |
| `resize` | `{ width, height, pixelRatio }` (CSS px) | On construction (forced), on the first `start()` (forced), on `resize()` and on a `renderScale` change (both forced), and on every real change of size or pixel ratio. |
| `update`, `lateUpdate`, `beforeRender`, `afterRender` | `(dt, t)` | Each frame, see §2.3. |
| `start`, `stop`, `dispose` | none | Loop state changes. |
| `error` | `{ label, phase, error }` | The first failure of a system phase, listener or render fn. |
| `contextlost`, `contextrestored` | none | WebGL context events. A `console.warn` is also logged. |

### 2.5 Resizing

`_resize(force)` measures the container: `window.innerWidth/innerHeight` in full-window mode,
otherwise `clientWidth/clientHeight` falling back to `getBoundingClientRect()`. It floors to
integers ≥ 1 and computes the pixel ratio. When something changed (or `force`), it calls
`setPixelRatio` (only if the ratio changed, so the buffer is reallocated once), then
`renderer.setSize(w, h, false)`, updates `camera.aspect` and emits `'resize'`.

> **Gotcha:** in full-window mode a visible page scrollbar stretches the canvas by the scrollbar
> width. Keep `overflow: hidden` on full-window pages, as `game.html` does.

---

## 3. Input

### 3.1 Constructor and properties

```js
new Input(target = window, { wheelIgnoreSelector } = {})
```

| Member | Default | Description |
| --- | --- | --- |
| `target` | `window` | Receives `keydown`, `keyup`, `wheel` (passive), `pointermove/down/up/cancel`. `blur` goes on `window`, `visibilitychange` on `document`, and `pointerleave` on `document.documentElement`. |
| `enabled` | `true` | When `false` **every** query returns `false` or zero, including `wheelDelta` (wheel events are dropped while disabled). |
| `bindings` | copy of `DEFAULT_BINDINGS` | `{ [action]: KeyboardEvent.code[] }`, editable at runtime. The set of bound codes is re-derived when it changes. |
| `wheelIgnoreSelector` | `'.lil-gui, input, textarea, select, [contenteditable], [data-input-ignore]'` | Wheel events whose target is inside a match are ignored, so scrolling a GUI panel doesn't zoom the camera. |
| `wheelDelta` | `0` | Accumulated wheel `deltaY` since the last `endFrame()`, normalised for `deltaMode` (lines ×16, pages ×400). |
| `pointer` | `{ x, y, down, buttons, inside }` | Client CSS px. `inside` turns false when the pointer leaves the document. |
| `lastDevice` | `'keyboard'` | The device of the latest **pressed edge**: `'keyboard'` or `'mouse'` (only after `enableMouseButtons`). The wheel doesn't change it. Combat reports it as `state().combat.device`. |

### 3.2 Queries

| Method | Description |
| --- | --- |
| `isDown(code)` | Key (`'KeyW'`) — or a mouse code (`'Mouse0'`) after `enableMouseButtons` — currently held. |
| `wasPressed(code)` / `wasReleased(code)` | Edge since the previous frame. **Edges accumulate between frames** and are cleared in `endFrame()`, so a tap that starts and ends between two frames still reports `wasPressed` on the next frame. Auto-repeat keydowns don't create new press edges. |
| `anyPressed()` | Any key (or reported mouse button) pressed this frame. |
| `action(name)` | Any bound key held. |
| `actionPressed(name)` / `actionReleased(name)` | Edge versions. |
| `consumeAction(name)` | Returns whether the action was pressed, and removes the press edges of every code bound to it, so later readers in the same frame don't see it (nor another action sharing those codes: consuming `choose` also takes Enter and F from `confirm`). For example, a dialog swallowing `confirm` so the same press doesn't also start a new conversation. |
| `getMoveVector(out?)` | `{x, y}`, with x>0 = right and **y>0 = up/forward (screen up)**, from WASD and the arrows (through the `up/down/left/right` actions; a diagonal is normalised to length 1). It returns a **reused** object. |

Frame protocol (the Engine does this for you): queries during the frame, and `endFrame()` clears
edges and `wheelDelta` after rendering. `reset()` releases every
held key and button (firing release edges); it runs on window `blur` and when the tab becomes
hidden. `dispose()` removes every listener.

### 3.3 Default bindings

`DEFAULT_BINDINGS` is frozen and matches ARCHITECTURE §4.1.

| Action | Keys (`KeyboardEvent.code`) |
| --- | --- |
| `up` / `down` / `left` / `right` | `KeyW`,`ArrowUp` / `KeyS`,`ArrowDown` / `KeyA`,`ArrowLeft` / `KeyD`,`ArrowRight` |
| `run` | `ShiftLeft`, `ShiftRight` |
| `confirm` | `Space`, `Enter`, `KeyF` |
| `choose` | `Enter`, `KeyF` (a dialog's answers; Space never picks one — [ui.md §3](ui.md)) |
| `cancel` | `Escape`, `Backspace` |
| `camLeft` / `camRight` | `KeyQ` / `KeyE` |
| `zoomIn` / `zoomOut` | `KeyZ`,`Equal` / `KeyX`,`Minus` |
| `debug` | `Backquote`, `F1` |
| `time` | `KeyT` |
| `photo` | `KeyP` |
| `help` | `KeyH` |
| `weather` | `KeyR` |
| `music` | `KeyM` |
| `map` | `KeyN`, `Tab` |

What each action does in the game and in the editor is specified in
[INPUT_AND_CONTROLS.md](../../specs/INPUT_AND_CONTROLS.md). The engine only defines the names.

### 3.4 Browser-default handling and focus rules

- `preventDefault()` is called only for **bound** keys, and never while Ctrl, Meta or Alt is
  held, so browser shortcuts keep working. This blocks arrow and Space scrolling, F1 help and Tab
  focus moves.
- Keys typed while the event target or `document.activeElement` is editable (text-like
  `<input>`, `<textarea>`, `<select>`, `contenteditable`) are **neither registered nor
  prevented**. Buttons, checkboxes, radios, ranges and colour inputs don't count as editable.
- Because Space and Enter are prevented, a **focused `<button>` will not activate** from Space
  or Enter (intended: `confirm` must not also click UI). The core sandbox blurs its buttons after
  a click; do the same for any HTML button on a page whose `Input` listens on `window`.

### 3.5 No gamepad

`Input` reads no gamepad (removed on 2026-10-14 with `DEFAULT_PAD_BINDINGS`,
`GAMEPAD_BUTTON_CODES`, `padBindings`, `gamepad`, `deadzone`, `triggerThreshold`, `update()` and
`getLookVector()`: the game is played with keyboard and mouse only — the pad's own peaceful and
combat layouts had doubled the design and testing of every input change). A connected pad does
nothing.

### 3.6 Runtime bindings and mouse buttons (combat levels, opt-in)

Added for the ARPG combat ([COMBAT.md §5.3](../../contracts/COMBAT.md#53-engine-input--camera-additions-fx-audio-input-package)).
Nothing here runs unless a game calls it, so peaceful levels keep today's bindings, and J, K, L,
digits and mouse clicks stay unbound and not `preventDefault`ed.

| Member | Description |
| --- | --- |
| `addBindings(keyboard = {})` | For every action key, replaces that action's code list with a copy of the given one (an empty list unbinds it). Other actions are untouched, and new action names such as `attack` or `lock` are allowed. The bound-code cache is invalidated, so newly bound keys are `preventDefault`ed from the next key event on (never with Ctrl, Alt or Meta). |
| `saveBindings()` → `{ keyboard }` / `restoreBindings(saved)` | A copy of every binding, and putting such a copy back (actions added since are removed; the bound-code cache is invalidated). `CombatSystem` saves before `addBindings` and restores on dispose, so a campaign that leaves a combat level has the peaceful bindings again (additive, 2026-10-07). |
| `disableMouseButtons()` | Stops reporting mouse buttons (removes `enableMouseButtons`' listeners, releases held mouse codes). Additive, 2026-10-07. |
| `enableMouseButtons(target)` | Reports mouse buttons as the codes `'Mouse0'` (left), `'Mouse1'` (middle) and `'Mouse2'` (right) in the key sets, so they work with `isDown`, `wasPressed`, `wasReleased` and actions (`attack: ['KeyJ', 'Mouse0']`). **A press counts only when the pointer event's target is `target`** (the renderer canvas), so clicks on the dialog, choices, title screen, lil-gui or death screen never produce the codes. **A release counts anywhere** (window listeners, capture phase), and `reset()` on blur or a hidden tab releases every held button, so a button can't stick. A second button pressed while one is held (reported as `pointermove` with `button ≥ 0`) is handled the same way. The context menu and the middle-button autoscroll are suppressed on `target` only. Each press sets `lastDevice = 'mouse'`. Calling it again moves the listeners; `dispose()` removes them. |

Mouse aim is not part of `Input`: combat intersects the camera ray through `input.pointer` with
the plane `y = player.y + 0.8` itself.

**Test page:** [`sandbox/combat_fx.html`](../../../sandbox/combat_fx.html) checks `addBindings`
(a separate "peaceful" `Input` stays unbound and unprevented), mouse edges on and off the canvas,
chords, blur, the context menu and `lastDevice` with synthetic and real clicks.

---

## 4. CameraRig

```js
new CameraRig(camera, opts?)
```

Camera position = `focusPoint + (sin(yaw)·cos(pitch), sin(pitch), cos(yaw)·cos(pitch)) · distance`
— with the view extras, `viewYaw` and `viewDistance` in place of `yaw` and `distance`
([§4.6](#46-view-extras-camera-vistas); the same values at their defaults).
Yaw 0 puts the camera on the **+Z** side looking toward −Z, so screen-down is +Z. The rig calls
`camera.lookAt(focusPoint)` (plus shake) and `camera.updateMatrixWorld()`, then writes
`globalUniforms.uCameraYaw = viewYaw` and `uCameraPosition = camera.position`. The constructor
already applies the initial pose.

### 4.1 Options (angles in degrees)

| Option | Default | Meaning |
| --- | --- | --- |
| `pitch` | `32` | Initial pitch, clamped to `[minPitch, maxPitch]`. |
| `yaw` | `0` | Initial yaw. It also becomes `yawCenter`, the centre of the allowed orbit arc. |
| `distance` | `24` | Initial distance, clamped to `[minDistance, maxDistance]`. |
| `minDistance` / `maxDistance` | `14` / `36` | Zoom range. The demo uses 18 / 42 with distance 30 ([`src/game/config.js`](../../../src/game/config.js) `CAMERA`). |
| `fov` | `28` | Always applied: without the option, a camera whose fov isn't 28 is reset to 28. |
| `followLambda` | `5` (1/s) | XZ follow smoothing. |
| `followLambdaY` | `followLambda × 0.7` | Vertical follow smoothing, softer so stairs don't bounce the view. |
| `lookAhead` | `1.0` (world units) | Maximum focus offset in the direction of motion. The demo uses 1.3. |
| `lookAheadSpeed` | `4` (u/s) | Target speed at which the full look-ahead is reached. |
| `lookAheadLambda` | `2.2` | Look-ahead offset smoothing. |
| `targetOffsetY` | `1.0` | The focus point sits this far above the target's feet. |
| `freeYaw` | `false` | `true` removes the ±`yawLimit` clamp. |
| `yawLimit` | `60` | Orbit half-arc around `yawCenter`. |
| `rotateSpeed` | `70` (°/s) | Hold-to-orbit speed for Q/E. |
| `rotateLambda` / `pitchLambda` / `zoomLambda` | `7` / `6` / `6` | Smoothing of yaw, pitch and distance toward their targets. |
| `zoomKeySpeed` | `14` (u/s) | Hold `zoomIn`/`zoomOut`. |
| `wheelZoomScale` | `0.012` (u per wheel px) | Wheel down (positive `deltaY`) zooms **out**. |
| `minPitch` / `maxPitch` | `8` / `80` | Pitch clamp. |
| `autoSnapDistance` | `8` | A target jump larger than this on XZ within one frame (a teleport) snaps the camera instead of smearing it across the map. |

Fixed internals: `velocityLambda = 8`, `shakeFrequency = 14`, `name = 'CameraRig'` (for engine
error logs).

### 4.2 Members

| Member | Description |
| --- | --- |
| `focusPoint` | `Vector3`, the smoothed look-at point. |
| `yaw`, `pitch`, `distance` | Current smoothed values (radians, units). |
| `yawTarget`, `pitchTarget`, `distanceTarget` | What they approach. You may write them; they are clamped in `update()`. |
| `yawCenter` | Centre of the yaw arc (the initial yaw). The ±60° limit is **not** around world yaw 0. |
| `bounds` | `null` or `{ minX, maxX, minZ, maxZ }`, clamping the focus point (and the look-ahead target). |
| `target` | The followed `Object3D` (its world position is used), `Vector3` (read live) or `{x, y?, z?}`. |
| `velocity`, `lookOffset` | Smoothed target XZ velocity and current look-ahead offset. |
| `inputEnabled` | `true`. Set `false` to freeze orbit and zoom input during dialogs and cutscenes. The demo does this while talking or while the map is open. A framing ignores the input whatever this says. |
| `lift` | The look-at point raised above `focusPoint` (world units): a framing's `lift`, else 0 (or what a level's camera vistas set, §4.6). The camera and its look-at point rise together. |
| `framingRate` | `1`. Framing moves and the orbit advance by `dt × framingRate` (a story's slow motion sets it to 1 / its time scale, so a shot keeps real time). |
| `framed`, `orbitRate` | Getters: whether a framing owns the camera; the orbit's turn in degrees per second (0 without one). |
| `distanceScale`, `yawOffset` | *(2026-10-28)* `1` / `0`: the view extras ([§4.6](#46-view-extras-camera-vistas)) — a factor on the distance and radians added to the yaw where the camera is placed. Not while framed. |
| `viewYaw`, `viewDistance` | Getters: the yaw and distance the camera is placed at — `yaw + yawOffset`, `distance × distanceScale`; while framed, the framing's own `yaw` and `distance`. |

| Method | Description |
| --- | --- |
| `setTarget(obj \| null)` | Start following, or stop with `null`, in which case the focus stays where it is. It resets the velocity history. |
| `snap()` | Jumps yaw, pitch, distance and focus to their targets. Call it after `setTarget` at scene start, otherwise the camera pans over from the origin. |
| `rotate(deltaRadians)` | Adds to `yawTarget`, then clamps. `camLeft` (Q) **decreases** yaw. |
| `zoom(delta)`, `zoomIn(amount = 2)`, `zoomOut(amount = 2)` | Change `distanceTarget`, clamped. |
| `setAngles(yawDeg, pitchDeg?)` | Set angle targets in degrees (smoothly approached). |
| `shake(intensity, duration = 0.4)` | World-unit amplitude (0.1 subtle … 0.6 strong). A stronger shake overrides the remaining amplitude of a weaker one. It decays quadratically. |
| `update(dt, input?)` | Reads input (if `inputEnabled` and `input.enabled` and no framing owns the camera: `camLeft` / `camRight`, `zoomIn` / `zoomOut` and the wheel), follows the target with look-ahead, smooths the orbit (while framed: steps the framing instead, §4.5) and applies the pose. Also callable as an engine system: `update(dt, t, engine)` takes `engine.input`. Returns `this`. |
| `focusDistance` | Getter: camera → look-at point distance (`focusPoint` raised by `lift`; the DOF autofocus), measured from where the camera is placed (`distanceScale` is in it). |
| `setFraming(framing, seconds = 0, ease = 'inOut')`, `orbit(degPerSec)`, `resetFraming(seconds = 0.8, ease)`, `endFraming()`, `completeFraming()` | The framing API (§4.5). |
| `getMoveBasis(out?)` | `{ forward, right }` on XZ from the **smoothed** yaw the camera is placed at (`viewYaw`). `forward = (−sin yaw, 0, −cos yaw)` (screen up), `right = (cos yaw, 0, −sin yaw)`. Reused object. |
| `toWorldDirection(x, y, out = new Vector3())` | Converts a screen-space move vector (for example `input.getMoveVector()`) to world XZ: `(c·x − s·y, 0, −s·x − c·y)` (of `viewYaw`: screen-up stays screen-up under a yaw offset). |
| `fov` | get/set, updates the projection. |
| `shakeAmount` | Getter: current shake amplitude. |
| `dispose()` | Clears the target. Nothing GPU-side is held. |

### 4.3 Algorithms

- **Follow:** the target's XZ velocity is measured each frame and smoothed with
  `velocityLambda 8`. Look-ahead is `lookAhead × min(1, speed / lookAheadSpeed)` along the
  velocity, smoothed with `lookAheadLambda`. The desired focus is
  `target + lookOffset + (0, targetOffsetY, 0)`, clamped to `bounds`. The focus moves toward it
  with `damp(followLambda, dt)` on XZ and `damp(followLambdaY, dt)` on Y. All smoothing uses
  `damp(λ, dt) = 1 − e^(−λ·dt)`, so it is frame-rate independent.
- **Shake:** smooth `valueNoise2` offsets along the camera's right and up axes, with amplitude
  `intensity·(1 − t/duration)²`, a look-target offset of 35 % and a roll of `noise × amp × 0.02` rad.
- **Order:** update the rig **after** gameplay moves the player and **before** `SpriteManager`
  and `Foliage` are drawn, because billboards read `globalUniforms.uCameraYaw`. Updating the rig
  late makes sprites lag the camera by one frame while it rotates.

### 4.4 Usage

```js
import * as THREE from 'three';
import { Engine, CameraRig } from './engine/index.js';

const WALK_SPEED = 3.2, RUN_SPEED = 5.6;              // the demo player's speeds (src/game/Player.js)
const engine = new Engine({ container: document.getElementById('app') });
const rig = new CameraRig(engine.camera, { distance: 30, minDistance: 18, maxDistance: 42 });
rig.bounds = { minX: 0, maxX: 64, minZ: 0, maxZ: 64 };
rig.setTarget(player);          // player: an Object3D, e.g. a Sprite3D
rig.snap();

const dir = new THREE.Vector3();
engine.addSystem({
  name: 'game',
  update: (dt) => {
    const mv = engine.input.getMoveVector();          // screen space, reused object
    rig.toWorldDirection(mv.x, mv.y, dir);            // world XZ, camera-relative
    player.position.addScaledVector(dir, (engine.input.action('run') ? RUN_SPEED : WALK_SPEED) * dt);
    rig.update(dt, engine.input);                     // after the player moved
  },
});
engine.start();
```

### 4.5 Framing (a director's shot)

Added 2026-10-15 for the story's set-piece direction (`shot`, `slowmo`:
[STORY_SCRIPT.md §5](../../specs/STORY_SCRIPT.md#5-commands),
[DRAGON_CAMPAIGN.md](../../contracts/DRAGON_CAMPAIGN.md) §5.5, §6.10); the story runtime
(`StoryRunner`) is the only caller that frames — the game reads `framed` (its play camera's pitch
and edge yaw rules wait, and the player's x-ray silhouette is off). A **framing** takes the camera's yaw, pitch,
distance, fov and `lift` from the rig's smoothing and moves them where it is told, with an ease; the
focus still follows the target (and `bounds`), the shake still applies.

```js
rig.setFraming({ yaw: 30, pitch: 18, distance: 14, fov: 24, lift: 2 }, 2.5);   // a 2.5 s move
rig.orbit(12);                    // and turn on and on, 12°/s
await rig.resetFraming(0.8);      // ease back to the framing the camera had before; the framing ends
```

| Member | Description |
| --- | --- |
| `setFraming(framing = {}, seconds = 0, ease = 'inOut')` → `Promise<void>` | Moves to `{ yaw?, pitch?, distance?, fov?, lift? }` (yaw, pitch, fov in degrees — the rig's yaw: 0 from +Z looking −Z, 90 from +X —; distance and lift in world units) over `seconds` (0: a cut, this frame). What is left out keeps its value now; a yaw goes the shortest way round. The first framing **takes the camera**: what it had (its yaw, pitch and distance targets, fov, lift) is saved for `resetFraming`. A new framing starts from where the last one is now (its waiters let go); an orbit goes on through it. Resolves when the move is there, or when another framing, a reset or the end replaces it. `ease`: `'inOut'` (a half cosine), `'in'`, `'out'`, `'linear'`; anything else is `'inOut'`. |
| `orbit(degPerSec)` → `this` | Turns the yaw on and on while framed (−360…360 °/s; 0 stops it). Takes the camera as `setFraming` does when no framing owns it. Called while `resetFraming` is easing back, it stops the ease where it is (its waiters let go) and frames the camera again there, turning. |
| `resetFraming(seconds = 0.8, ease = 'inOut')` → `Promise<void>` | Eases back to the saved framing (the yaw the shortest way round), the orbit stopped; when it arrives the framing ends. No framing: resolves at once. |
| `endFraming()` → `this` | Ends the framing at once (a cut): the camera has the saved yaw, pitch and distance (current and targets), fov and lift. No-op without one. |
| `completeFraming()` → `this` | Finishes the move going on at once (a skipped cutscene): the camera is where the move goes, its waiters let go, the orbit goes on; a reset ends the framing. No-op without one. |
| `FRAMING_LIMITS` (export) | `{ minPitch: 2, maxPitch: 85, minDistance: 4, maxDistance: 90, minFov: 12, maxFov: 70, minLift: -10, maxLift: 30 }`; the yaw is free. |

- **The rig's own limits are never written.** While framed, the framing's values are clamped to
  `FRAMING_LIMITS`, not to `minPitch` / `maxPitch` / `minDistance` / `maxDistance`, and the yaw is
  free whatever `freeYaw` / `yawLimit` say — but a framing never changes those members. When it ends
  they hold again as they are then: a limit someone else set meanwhile (the combat's boss zoom,
  `Targeting`) stands, and the pitch and distance ease into it as always.
- **One framing at a time.** `setFraming`, `orbit` and `resetFraming` all act on the framing going
  on; each frame `update` writes its eased values as both the current values and the targets
  (`_stepFraming`), so nothing else smooths them meanwhile.
- **Time.** Moves and the orbit advance by `dt × framingRate`. `StoryRunner`'s `slowmo` sets
  `framingRate = 1 / timeScale` (back to 1 at the end of the script), so a slowed scene keeps its
  camera moves in real time.
- `dispose()` lets a framing's waiters go.

### 4.6 View extras (camera vistas)

Added 2026-10-28 for the sky city's dynamic camera ([SKY_CITY.md](../../contracts/SKY_CITY.md)
§4.7, §6.8): a level's `vista` markers ([`src/game/CameraVistas.js`](../../../src/game/CameraVistas.js),
[GAME.md §3.15](../GAME.md#315-the-sky-city-the-sky-look-and-camera-vistas)) change the framing
around the player through two members, besides `pitchTarget`, `lift` and the fov they write as
any caller may:

| Member | Description |
| --- | --- |
| `distanceScale` | `1`. Multiplies the distance **where the camera is placed** (`viewDistance = distance × distanceScale`). `distance` / `distanceTarget` stay the player's zoom with its limits, so the zoom still scales a vista's distance. A value that is not a positive finite number counts as 1. |
| `yawOffset` | `0` (radians). Added to the yaw where the camera is placed (`viewYaw = yaw + yawOffset`). `yaw` stays the player's (Q / E turn it within its arc). A value that is not finite counts as 0. |
| `viewYaw`, `viewDistance` | Getters: what the camera is placed at; while framed, the framing's own `yaw` and `distance` (the extras do not apply). |

Everything that follows the camera follows the placed one: `_apply` places it at `viewYaw` and
`viewDistance` and writes `uCameraYaw = viewYaw` (billboards, sprite facing and the combat and
party code see the real yaw); `getMoveBasis` and `toWorldDirection` use `viewYaw`, so screen-up
stays screen-up; `focusDistance` is measured from the placed camera. A framing takes the view as it
is: the first `setFraming` / `orbit` folds the extras into the `yaw` and `distance` it starts from
(a shot's values are the view's own, absolute), `resetFraming` eases back to the saved targets
with the extras applied to them, and `endFraming` hands the camera back to them — no jump at
either end.

**At the defaults the rig computes exactly what it did before** (`× 1` and `+ 0` are skipped, not
computed): a Node differential test of the camera-vistas package ran the rig before and after the
change over 40 seeded sequences of 1500 frames each — follow and look-ahead, Q / E, zoom keys and
wheel, teleports, shakes, `setFraming`, `orbit`, `resetFraming`, `endFraming`, `completeFraming`,
`framingRate`, `inputEnabled`, `setAngles`, snaps — and found position, quaternion, projection,
fov, `uCameraYaw`, `uCameraPosition`, the move basis, `toWorldDirection`, `focusDistance` and every
rig field bit-identical (`Object.is`). (The test is not kept in the repository: it is not in
`tools/`.)

---

## 5. EventEmitter

| Method | Returns | Notes |
| --- | --- | --- |
| `on(event, fn)` | unsubscribe function | Throws `TypeError` if `fn` isn't a function. |
| `off(event, fn?)` | | Also removes a `once` wrapper registered for `fn`. Without `fn`, removes every listener of the event. |
| `once(event, fn)` | unsubscribe function | |
| `emit(event, ...args)` | `true` if there was at least one listener | Listeners are called with `this` = the emitter. No allocation for ≤ 4 arguments. |
| `listeners(event)` | read-only array | The current array. It is replaced (not mutated) on change. |
| `listenerCount(event)`, `clear()` | | |

Listener lists are **copy-on-write**, so a listener may unsubscribe itself or others during `emit`.
For the type check, `emit` is declared `(event, ...args)` (an `@overload`; the body reads up to
four arguments and forwards more through `arguments`); event names and payloads are untyped here —
a subclass can type them by name, as `EditorState` does with `EditorEvents`
([`src/editor/types.d.ts`](../../../src/editor/types.d.ts)). The game holds one too since
2026-10-22 (`Game.on` / `Game.emit`, a private `EventEmitter`): `'env'`, emitted with the new
`game.envNow` whenever a level's states change it ([GAME.md §3.14](../GAME.md#314-the-frozen-year-the-seasons-and-the-bells)).

---

## 6. Constants (`src/engine/constants.js`)

| Name | Value | Meaning |
| --- | --- | --- |
| `PPU` | `16` | Texels per world unit for textures **and** sprites. A 32 px sprite frame is 2 units tall. |
| `TILE_SIZE` | `1` | One map tile = 1 world unit. Tile `(i, j)` covers `x∈[i,i+1], z∈[j,j+1]`. |
| `LEVEL_HEIGHT` | `0.5` | World height of one terrain level (a height digit). |
| `DIRECTIONS` | `['down', 'left', 'right', 'up']` | Sprite-sheet row order. `down` faces the camera (+Z). Typed `Direction[]` (`Direction` = the four names, a typedef in the same file). |
| `RENDER_ORDER` | `{ WATER: 10, DECALS: 20, GODRAYS: 40, PARTICLES: 50, UI_WORLD: 90 }` | Render-order buckets for transparent effects. Users: Water (`WATER`; waterfall sheets `+1`, plunge pools `+2`), Sprite3D blob shadows and `BlobBatch` (`DECALS`), GodRays (`GODRAYS`), Particles (`PARTICLES` + 0 / 2 for normal / additive emitters, + 1 / 3 for burst pools) and the flame glow in `world/props/Flame.js` (`PARTICLES + 5`). `UI_WORLD` is currently unused. |

Axes: Y up. Rows of a map run toward +Z. See [OVERVIEW.md](../OVERVIEW.md) and
[CONVENTIONS.md](../../development/CONVENTIONS.md).

---

## 7. Math, noise and randomness (`src/engine/utils/math.js`)

Procedural content **must** use these seeded helpers, never `Math.random()`, so the world looks
identical on every load.

| Export | Signature | Notes |
| --- | --- | --- |
| `clamp` | `(v, lo = 0, hi = 1)` | |
| `lerp`, `invLerp`, `remap` | `(a, b, t)`, `(a, b, v)`, `(v, a0, a1, b0, b1)` | `invLerp` returns 0 when `a === b`. |
| `smoothstep` | `(e0, e1, x)` | Hermite, clamped. |
| `fract` | `(x)` | `x − floor(x)`. |
| `damp` | `(lambda, dt)` | `1 − exp(−λ·dt)`. Use as `x = lerp(x, target, damp(λ, dt))`. |
| `angleDelta` | `(from, to)` | Shortest signed angle difference in (−π, π]. |
| `DEG2RAD`, `RAD2DEG` | | |
| `mulberry32` | `(seed) → () => [0,1)` | Fast 32-bit PRNG. |
| `hashString` | `(str) → uint32` | FNV-1a. |
| `RNG` | `new RNG(seed = 1)` | `seed` may be a string (hashed). Methods: `next()`, `range(a, b)`, `int(a, b)` (inclusive), `chance(p)`, `pick(arr)`, `gaussian()`, `shuffle(arr)` (in place, returns it). |
| `hash2` | `(x, y, seed = 0) → [0,1)` | Integer lattice hash. |
| `valueNoise2` | `(x, y, seed = 0, period = 0) → [0,1)` | Smooth value noise. `period > 0` tiles with that integer period. |
| `fbm2` | `(x, y, { octaves = 4, lacunarity = 2, gain = 0.5, seed = 0, period = 0 })` | Normalised fBm. `period` in base-frequency cells makes seamless textures. |
| `bayer4` | `(x, y) → (0,1)` | 4×4 ordered-dither threshold. GLSL twins: `GLSL_BAYER4` ([sprite.md](sprite.md)) and `pfxBayer*` ([render.md](render.md)). |

### 7.1 Names and values from level data (`src/engine/utils/own.js`)

A level file is untrusted data (a project file, a browser slot, a file picked on disk, the dev
level API), and `TABLE[name]` also finds the `Object.prototype` members: `OBJECT_TYPES['constructor']`
is truthy. Every lookup of a name that comes from level data — object types, legend `stairs` and
texture names, facings, kinds, presets, scripts, colour names … — uses these helpers instead, or
another own-key test (`Object.hasOwn` in `Weather`, `Array#includes` for the NPC fields and the
combat kinds, a `Map`) (KNOWN_ISSUES LVL-17, fixed on 2026-10-01). The module has no imports, so the engine, the game,
the editor and Node code (the generators, through `LevelFormat.js`) all use it; it is not in the
barrel.

| Export | Signature | Notes |
| --- | --- | --- |
| `isOwnKey` | `(table, key) → boolean` | True only when `key` is a string and one of `table`'s own keys (`Object.hasOwn`). A type guard (`key is Extract<keyof T, string>`), so `isOwnKey(OBJECT_TYPES, o.type) ? OBJECT_TYPES[o.type] : …` is typed. Allocation-free. |
| `ownValue` | `(table, key) → T[keyof T] \| undefined` | `table[key]` for an own key, otherwise `undefined`, so `ownValue(TABLE, name) ?? fallback` takes the fallback for every unknown name. Allocation-free (safe per frame). |
| `showValue` | `(v) → string` | Text of any value for a message: a string as it is, anything else as JSON (`5`, `null`, `["house"]`, `{"toString":1}`). Never throws; strings, numbers, booleans, `null` and `undefined` read as `${v}` would. |
| `toText` | `(v, fallback) → string` | `String(v)`, or `fallback` when `String()` throws. |
| `toNumber` | `(v) → number` | `Number(v)`, or `NaN` when `Number()` throws. |
| `hasUnconvertible` | `(value) → boolean` | Does `value` hold, itself or anywhere inside (depth 8), a value `String()` cannot convert? |
| `stripUnconvertible` | `(value) → value` | In place: deletes every such value under an object key and turns such an array element into `null`; anything `String()` converts stays as it is. `normalizeObject` runs it on its copy of every object, `normalizeLevel` on legend entries, `environment` and `water` that need it (KNOWN_ISSUES LVL-18). Load-time code. |
| `ownColor` | `(value, names) → value \| undefined` | A colour from level data for three.js: `undefined` (after a warning, once per name) for a string three.js's `Color` would resolve through `Object.prototype` — `"constructor"`, `"__proto__"` (lower-cased), which give black silently — else `value` unchanged. Pass `THREE.Color.NAMES` as `names`. Used by `sanitizeLightDescriptor` (the light then takes the default #ffb46b), `Particles` (white, as for any unknown name) and the editor's light bulbs (LVL-19). |

`String()`, `Number()`, template literals and comparisons throw `Cannot convert object to
primitive value` on a JSON object with its own `toString` key (`{"toString": 1}`): `toText` /
`toNumber` give the old result for every value that converted before, so load-time code can use
them without changing any valid file; values the load keeps go through `stripUnconvertible`. Mutable dictionaries keyed by level strings are
null-prototype objects (`Object.create(null)`: `Game.inventory`, `AudioSystem._lastSfx`) or `Map`s.

---

## 8. Extension points

- **Systems:** any object with `update` / `lateUpdate` / `dispose` can join the loop, and the
  `order` value decides where it runs. Put camera-dependent work after the rig.
- **Render step:** `setRenderFn` is how PostFX (or any custom pipeline) takes over rendering.
- **Actions:** add new actions by adding entries to `input.bindings` (or with `addBindings`), and
  query them with `action*()`. New defaults must be *additive* (contract rule). The query methods
  take an `ActionName` (the keys of `DEFAULT_BINDINGS`, plus `ExtraActions`): a module that adds actions at runtime declares them by augmenting `ExtraActions`
  of [`core/types.d.ts`](../../../src/engine/core/types.d.ts), as the combat code does.
- **Types:** the members `Engine` and `Input` create lazily (`_dbs`, the mouse-button handlers)
  are declared by module augmentation in [`core/types.d.ts`](../../../src/engine/core/types.d.ts);
  `EngineSystem` (in `Engine.js`) types what `addSystem` accepts
  ([CONVENTIONS.md §3.1](../../development/CONVENTIONS.md#31-the-type-check)).
- **Camera:** `CameraRig` options cover the play camera's composition; a cutscene's shot uses the
  framing API (§4.5); a change of view that should follow the player through a place sets the
  view extras (§4.6), as the game's `CameraVistas` does. The level editor ships its own
  `EditorCamera` ([`src/editor/viewport3d/EditorCamera.js`](../../../src/editor/viewport3d/EditorCamera.js)),
  which writes the same global uniforms.

## 9. Gotchas

- **Rig first, sprites second.** `CameraRig.update` must run before `SpriteManager.update` in
  the same frame, otherwise billboards lag the rotating camera by a frame.
- **`engine.dispose()` frees shared GPU resources** (textures and materials used elsewhere).
  Pass `{ disposeScene: false }` if resources outlive the engine. Systems must tolerate a second
  `dispose()`.
- **Errors are reported once.** A system that throws every frame produces one `console.error`,
  then silence. Subscribe to `'error'` in tests.
- **`delta` is clamped to 50 ms and scaled.** Use `time.realDelta` for wall-clock measurements.
  `DebugStats` uses `performance.now()` for this reason.
- **Input edges live until `endFrame()`.** Readers later in the same frame still see a press
  unless someone calls `consumeAction`.
- **The yaw limit is relative to the initial yaw** (`yawCenter`), not world 0.
- `getMoveVector`, `getMoveBasis` and `drawingBufferSize` return **reused**
  objects. Copy them before storing.
- **Tab is a bound key** (`map`), so on the game page its focus-navigation default is prevented.
  The editor's engine `Input` listens to a dummy `EventTarget` and never sees page keys.
- **WebGL context loss:** the Engine only logs and emits `contextlost` / `contextrestored`.
  Rebuilding GPU state is up to the front end; the editor's `Viewport3D` does it.

## 10. History and decisions

- **Phase 1 build** (workflow "luminati-build-modules": a core + audio builder, then an
  independent auditor). Every ARCHITECTURE §4.1 member exists with the specified names and
  defaults. The rest are additive extras. Deliberate deviations and interpretations:
  - `PCFShadowMap` instead of the contract's `PCFSoftShadowMap`. r186 removed PCFSoft and warns
    on every page. `LightingSystem` makes the same switch.
  - `CameraRig.name = 'CameraRig'` for readable error logs.
  - The ±60° yaw limit is measured around the *initial* yaw. Wheel down zooms out. `camLeft`
    decreases yaw. `lookAhead` is in world units, reached at 4 u/s.
- **Audit fixes** (Phase 1):
  - The first `start()` forces a `'resize'` emit. Before, PostFX and UI registered after
    construction never received the initial size.
  - A throwing `'dispose'` listener no longer aborts `dispose()`.
  - A mid-frame dispose returns before rendering.
  - The wheel no longer accumulates while `Input.enabled` is false.
- **Phase 2 (Emberfall review):** removing `CameraRig`'s remaining small allocations was judged
  low priority and not done (the heap is stable and GC doesn't show in profiles).
- **Phase 3 (level editor fix-and-verify workflow):** `Engine._resize` calls `setPixelRatio` only
  when the ratio changes (one buffer reallocation per resize instead of two), and
  `resizeThrottleMs` was added. The editor sets it to 100 ms while a splitter is dragged, with a
  final resize on release: 17 `setSize` calls per drag instead of 132, and no hitch over 51 ms
  (before: up to 296 ms).
- **Phase 4 (Starfall Vale):** the `map` action was added (KeyN, Tab, GamepadBack), and gamepad
  photo mode moved from Back to the right-stick click. (Gamepad support was removed on
  2026-10-14, below.)
- **Combat (fx-audio-input package, [COMBAT.md §5.3](../../contracts/COMBAT.md)):** all additive
  and opt-in — `Input.addBindings`, `Input.enableMouseButtons` (the `Mouse0`–`Mouse2` codes),
  `Input.lastDevice` and `CameraRig.stickZoom` (the latter removed with the gamepad). With their
  defaults nothing changes on peaceful levels (no listeners, no bound codes).
- **Manual stepping (2026-09-28, KNOWN_ISSUES COMBAT-14):** `manualStep` (option, getter / setter,
  URL `?fixedstep`), `step(dt, { render })` and `redraw()`, all additive. The real-time play-through
  bot changed its path with frame pacing; stepping the engine at a fixed 1/60 s from the level's
  first frame (plus a virtual page clock in the bot) makes the run deterministic. Without the flag
  the engine behaves exactly as before (an Emberfall fingerprint with the new `Engine.js` equals
  one with the old). The URL flag counts only with `?autostart` or `?debug` (a review finding: a
  stray `?fixedstep` froze any page). See [COMBAT.md §27.18](../../contracts/COMBAT.md#2718-fixed-step-bot-revision-5).
- **The `choose` action (2026-10-14):** `choose` (Enter, F) joined `DEFAULT_BINDINGS` for a
  dialog's answers (Space pages but never answers; [ui.md §3](ui.md)).
- **Keyboard and mouse only (2026-10-14):** gamepad support removed —
  `DEFAULT_PAD_BINDINGS`, `GAMEPAD_BUTTON_CODES`, `padBindings`, `gamepad`, `deadzone`,
  `triggerThreshold`, `update()` (it only polled pads; the Engine no longer calls it),
  `getLookVector()`, the pad half of `addBindings` / `saveBindings` / `restoreBindings`, and
  `CameraRig.stickZoom` with the right-stick orbit. `lastDevice` is `'keyboard' | 'mouse'`;
  `getMoveVector` returns the same values as before. No pad binding was ever saved, so no stored
  data changed. The core sandbox's simulated-pad test became `tests.moveVector`.
- **Framing (2026-10-15, *Vanquish the Evil Dragon*'s set-piece direction):** `setFraming`,
  `orbit`, `resetFraming`, `endFraming`, `completeFraming`, `framed`, `orbitRate`, `lift`,
  `framingRate` and the exported `FRAMING_LIMITS` (§4.5), all additive: without a framing the rig
  behaves as before (`lift` 0, so `focusDistance` is the old distance to `focusPoint`). The director's
  fix round (commit 70f2f61) made the two rules of today: a framing clamps to `FRAMING_LIMITS` and
  never writes `minPitch` / `maxPitch` / `minDistance` / `maxDistance` / `freeYaw` (the first build
  widened them and restored them at the end, which undid a boss zoom set meanwhile), and `orbit()`
  during `resetFraming` frames the camera again where it is (the first build ignored it).
- ***The Bells of Evermere* (2026-10-22, [EVERMERE_CAMPAIGN.md](../../contracts/EVERMERE_CAMPAIGN.md)):**
  nothing in `src/engine/core/` changed. The campaign's cutscenes frame with the existing `shot`
  (`setFraming`, clamped to `FRAMING_LIMITS`; the toll shot's crane is pitch 46 at distance 50,
fov 40 — `tools/evermere/common.mjs` `crane`), its
  only slow motion scales `engine.time.timeScale` through the story's `slowmo` (the crown breaking),
  and its fronts and boss probes run on the engine's game time — on a saturated GPU game time runs
  slower than real time, which stretches toll scenes (a harness note, not a logic failure).
  `utils/math.js` gained no function: every new stream is `new RNG(hashString('<feature>:' + id))`
  or the props' `f.rng(kind, x, z, seed)`.
- **View extras (2026-10-28, the sky city's camera vistas, [SKY_CITY.md](../../contracts/SKY_CITY.md)
  §6.8):** `distanceScale`, `yawOffset` and the getters `viewYaw`, `viewDistance` (§4.6), all
  additive. The contract asked for the two members; the package added the getters, so the rest of
  the game reads where the camera is (the game's far-villager throttle, `state().camera`'s `view`
  and `yawOffset`, the story effects' pan), and made the move basis and `uCameraYaw` follow the
  placed camera and a framing fold the extras in at its start and back at its end. At the defaults
  bit-identical to the rig before (the differential test above); Emberfall's camera position,
  quaternion, fov, fog start and DOF settings read the same before and after.
