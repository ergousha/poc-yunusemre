/**
 * The resolution governor in the running game (src/game/ResolutionGovernor.js; docs/ai/KNOWN_ISSUES.md
 * REN-14, REN-16 – REN-18): checks for `sandbox/governor.json`. Run it **alone on the GPU**
 * (`nvidia-smi` ≈ 0 % before the start): another harness run sharing the card makes the frames late
 * without stepping the governor (its reading is each stage's minimum, which another client's work does
 * not lift, and the GPU's share of the interval stays low), so the tours could not see a wrong step,
 * and it moves the driver's clock, which sets the readings and the climb's pace.
 *
 *   npm run check -- --page=game.html "--query=level=aurelis&autostart=1" --out=gov-a16 --wait=0 --fps=0 --strict --script=sandbox/governor.json
 *
 * also at --width=1920 --height=1080, on Emberfall (`--query=autostart=1`), Cinderwatch Pass
 * (`"--query=level=cinderwatch-pass&autostart=1"`) and on a title (`--query=level=aurelis`, no
 * autostart). Root-path imports (`import('/sandbox/governor_check.js')`): no --base.
 *
 * The windows are judged by the governor's documented defaults, written here as literals (`RULE`: slowMs
 * 13.5, lateMs 1.1 × 1000 / 60, busyShare 0.85, the 0.7 floor; fastMs 8.5), never by the instance's own
 * fields, so a governor whose thresholds moved cannot pass by its own measure; `ready()` fails when the
 * instance's differ (change them here with the docs).
 *
 * Each probe begins its phase before it sets its load or moves the camera, so no phase's trace holds
 * another's windows; its rows' time runs from that begin, and the governor starts afresh from scale 1 at
 * the probe's own start (after the 1.5 s at the start view): `start` in its result, its steps' times
 * counted from it.
 *
 * `window.GOV` (installed by the import):
 *   ready()            waits for the warm-up (play, or the title without autostart), installs the window
 *                      recorder on the governor (one row per 0.5 s window it closes: the reading, its
 *                      median, the mean real frame interval, the scale before and after — none for the
 *                      window a hand-back discards), compiles the overload pass's one program (on a
 *                      combat level `CombatSystem.programsAtLoad` is raised by it, so the watchdog of
 *                      programs compiled mid-game stays quiet) and asserts the scale is still 1 and the
 *                      governor's thresholds are `RULE`'s;
 *   api()              PostFX's `takeTimingsWindow()`: 0 right after `enableTimings(true)`, then each
 *                      stage's window minimum summed, a new window begun, `timings` / `timingsMin` not
 *                      touched, a stage that stops drawing gone from the next window; and a window reads
 *                      each stage's cheapest frame: with the pass alternating ≈ +0 / +6 ms frame by frame
 *                      and the window's last 0.3 s the dear frames, `extra` must read under a quarter of
 *                      the way from the cheap frame alone to the dear one (a mean reads about half the
 *                      dear one or more, the last reading the dear one: both fail);
 *   load(ms)           an extra full-screen ALU pass of ≈ ms at 1600 × 900 at the GTX 1060's boost clock
 *                      (per pixel: it follows the drawing buffer and the render scale), timed as the stage
 *                      `extra` (the governor counts it); 0 removes it (its one program stays compiled);
 *   tour(ms, dwell)    with `load(ms)`, from scale 1, every standard view of the level (Aurelis: the look
 *                      passes' 22 QA views; another level: its spawn at four hours, the golden-hour photo
 *                      view and three villagers' spots; a title: the title) for `dwell` s each, the
 *                      governor running: asserts no step (the frames keep time) and returns each view's
 *                      readings and frame intervals;
 *   overload(ms, opts) `load(ms)` from scale 1 at the start view for `down` s: reports the steps, the
 *                      late windows' busy share (median / frame interval) and whether the last 3 s's
 *                      frames kept time on average (`onTime`), and asserts that no sustained overload
 *                      stands above the floor (the last 6 windows all late, slow and busy by `RULE`
 *                      without a step — the governor failing its rule; frames that hover at lateMs, a
 *                      GPU-bound 54.5–60 fps, alternate around it and pass); with `step` (the default
 *                      from +20 ms) it asserts a step down within 6 s of the load (`FIRST_STEP_S`); then
 *                      the load off: asserts the climb back to 1 within `back` s (50; from the floor the
 *                      rule's own pace is 3 × ≈ 11.3 s), also where the driver's downclock holds a lower
 *                      scale's reading over fastMs (the projection's case, KNOWN_ISSUES REN-16);
 *   cpu(ms, opts)      a CPU-bound frame: `ms` of busy work a frame for `secs` s (30) from scale 1, no GPU
 *                      load — in an engine `update` listener, outside the GPU's queries: the frames late,
 *                      the GPU idle much of the interval (its share under busyShare), so it asserts no
 *                      step (REN-17's case the gate ended); with `{ inside: true }` inside the scene
 *                      pass's query (a mesh's onBeforeRender), where the wait reads as GPU time: it
 *                      reports the steps without asserting them (REN-17's accepted limitation; not in
 *                      governor.json: its mesh compiles a program mid-game);
 *   cadence(div, secs) a slower cadence on a quiet GPU: the engine stepped on every `div`-th animation frame
 *                      (2: 30 Hz) for `secs` s (45) from scale 1, no load — every window late, the
 *                      driver's downclock lifting the reading, the GPU idle much of the interval: asserts
 *                      no step (REN-18);
 *   trace(phase)       a phase's rows [t s from its begin, scale, gpuMs, medianMs, frameMs, the `extra`
 *                      stage's minimum, view]. The governor decides from the 3rd window after a restart
 *                      or a step (3 new samples): the two before carry its previous `medianMs`, so a
 *                      share read off them (and a summary's `share`, which includes them) is not one it
 *                      judged.
 * A failed check is a console error and a page error (the harness exits 1).
 */
import * as THREE from 'three';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** @returns {any} `window.__game` */
const game = () => /** @type {any} */ (window).__game;
/** @param {number} v */
const r2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : v);
/**
 * @param {number[]} a
 * @param {number} p
 */
const q = (a, p) => {
  if (!a.length) return null;
  const s = a.slice().sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))];
};

/** The pass's cost per loop iteration at 1600 × 900, GTX 1060 boost clock (measured: N 240 → 3.17 ms). */
const MS_PER_ITERATION = 0.01322;

/**
 * The governor's documented defaults (ResolutionGovernor.js; PERFORMANCE.md §3.9), as literals: the check
 * judges the windows by these, never by the instance's fields.
 */
const RULE = Object.freeze({ slowMs: 13.5, fastMs: 8.5, lateMs: (1000 / 60) * 1.1, busyShare: 0.85, minScale: 0.7 });

/**
 * The latest first step down a +20 ms overload may take (s from the load). The rule's own pace is its
 * 6th window — the 3rd gives the first median and the first of the 4 slow, late and busy windows in a
 * row, the 6th the 4th, the 3 s cooldown over by then —: measured 3.05–3.29 s on the final code. One
 * window out of the count (its share or median under the bar; on real content, the pixel budget lifted at
 * 3840 × 2160, one such window put Emberfall's first step at 5.27 s) restarts the count of 4, at worst
 * ≈ 2 s more (the 10th window, ≈ 5.4 s): 6 s allows that one restart and fails a governor that needs
 * about twice its windows or never steps.
 */
const FIRST_STEP_S = 6;

/**
 * Report a failed check: a console error and a page error.
 * @param {string} msg
 * @returns {string}
 */
function fail(msg) {
  console.error(`governor: ${msg}`);
  setTimeout(() => { throw new Error(`governor: ${msg}`); });
  return msg;
}

// ---------------------------------------------------------------------------------------------
// The window recorder: one row per window the governor closes
// ---------------------------------------------------------------------------------------------

/**
 * @typedef {{ t: number, d: number, phase: string, view: string, scale: number, before: number, gpuMs: number,
 *   medianMs: number, frameMs: number, slow: number, fast: number, stages: Record<string, number> }} Row
 */
const REC = { t0: performance.now(), phase: '', view: '', /** @type {Row[]} */ rows: [] };

function install() {
  const G = game(), gov = G.game.resolution, P = G.postfx, E = G.engine;
  if (gov.__govCheck) return;
  gov.__govCheck = true;
  const update = gov.update, take = P.takeTimingsWindow;
  let inUpdate = false;
  /** @type {Record<string, number>[]} the windows an update took, in order */
  const takes = [];
  P.takeTimingsWindow = function () {
    if (inUpdate) takes.push({ ...this._timer.window });
    return take.call(this);
  };
  gov.update = function (/** @type {number} */ dt) {
    const before = E.renderScale;
    // an update that takes the scale back first discards the window held through the pause (`_settle()`)
    const handBack = !this._active && this.enabled && !this.manual;
    inUpdate = true;
    takes.length = 0;
    try {
      update.call(this, dt);
    } finally {
      inUpdate = false;
    }
    // a row only for a window this update closed: its own take (after a hand-back's, before a step's settle)
    const taken = takes[handBack ? 1 : 0];
    if (!taken || this._frames !== 0 || this._timer !== 0) return;
    /** @type {Record<string, number>} */
    const stages = {};
    for (const k in taken) stages[k] = r2(taken[k]);
    REC.rows.push({
      t: r2((performance.now() - REC.t0) / 1000), d: Date.now(), phase: REC.phase, view: REC.view, scale: E.renderScale, before,
      gpuMs: r2(this.gpuMs), medianMs: r2(this.medianMs), frameMs: r2(this.frameMs), slow: this._slow, fast: this._fast, stages,
    });
  };
}

/**
 * The governor from `scale` with fresh windows (the window in progress dropped too: the next window holds
 * only frames from now), the phase going on.
 * @param {number} [scale]
 * @returns {number} the phase's time now (s)
 */
function restart(scale = 1) {
  const G = game(), gov = G.game.resolution;
  gov.enabled = true;
  gov.manual = false;
  G.engine.renderScale = scale;
  gov._timer = 0;
  gov._frames = 0;
  gov._settle();
  return r2((performance.now() - REC.t0) / 1000);
}

/**
 * Start a phase — before the probe sets its load or moves the camera, so no other phase's rows carry
 * them: its rows' time from now, the governor from scale 1 with fresh windows.
 * @param {string} phase
 * @param {number} [scale]
 * @returns {number} the wall clock (ms) at its start
 */
function begin(phase, scale = 1) {
  REC.phase = phase;
  REC.t0 = performance.now();
  restart(scale);
  return Date.now();
}

/** @param {string} phase */
const rowsOf = (phase) => REC.rows.filter((r) => r.phase === phase);
/** @param {Row[]} rows */
const stepsOf = (rows) => rows.filter((r) => r.scale !== r.before).map((r) => [r.t, r.scale]);

/**
 * Whether a window counts toward a step down by the documented rule (`RULE`): its frames late, its median
 * slow and at least `busyShare` of its frame interval.
 * @param {Row} r
 */
const counts = (r) => r.frameMs > RULE.lateMs && r.medianMs > RULE.slowMs && r.medianMs >= RULE.busyShare * r.frameMs;

/**
 * The windows' summary by `RULE`: readings, medians, frame intervals, late windows, and the late windows'
 * busy share (the median over the frame interval: a step down needs it at `busyShare` or more).
 * @param {Row[]} rows
 */
function summary(rows) {
  const g = rows.map((r) => r.gpuMs).filter((v) => v > 0);
  const f = rows.map((r) => r.frameMs).filter((v) => v > 0);
  const x = rows.map((r) => r.stages.extra ?? 0).filter((v) => v > 0);
  const late = rows.filter((r) => r.frameMs > RULE.lateMs && r.medianMs > 0);
  const share = late.map((r) => r2(r.medianMs / r.frameMs));
  return {
    windows: rows.length,
    gpuMs: { min: q(g, 0), p50: q(g, 0.5), p90: q(g, 0.9), max: q(g, 1) },
    medianMax: q(rows.map((r) => r.medianMs), 1),
    frameMs: { p50: q(f, 0.5), p90: q(f, 0.9), max: q(f, 1), mean: f.length ? r2(f.reduce((a, b) => a + b, 0) / f.length) : null },
    late: f.filter((v) => v > RULE.lateMs).length,
    slow: rows.filter((r) => r.medianMs > RULE.slowMs).length,
    // late windows with a slow median, and those of them busy enough to count toward a step down
    lateSlow: late.filter((r) => r.medianMs > RULE.slowMs).length,
    busy: late.filter(counts).length,
    share: share.length ? { min: q(share, 0), p50: q(share, 0.5), max: q(share, 1) } : null,
    extra: x.length ? q(x, 0.5) : 0,
  };
}

// ---------------------------------------------------------------------------------------------
// The overload pass
// ---------------------------------------------------------------------------------------------

/**
 * `N` the loop's iterations a frame; `alt`, while set, two counts taken in turn frame by frame (`k` the
 * frames drawn so) in place of `N`.
 * @type {{ N: number, alt: [number, number]|null, k: number, mat: THREE.ShaderMaterial, rt: THREE.WebGLRenderTarget,
 *   scene: THREE.Scene, cam: THREE.OrthographicCamera, warm: boolean }|null}
 */
let pass = null;
function installPass() {
  if (pass) return pass;
  const P = game().postfx;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uN: { value: 0 } },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: [
      'uniform int uN;',
      'void main() {',
      '  vec2 p = gl_FragCoord.xy * 0.0013 + 0.37;',
      '  float a = 0.0;',
      '  for (int i = 0; i < 8192; i++) {',
      '    if (i >= uN) break;',
      '    p = fract(p * 1.37 + vec2(a * 0.013, 0.31));',
      '    a += sin(p.x * 6.2831) * cos(p.y * 6.2831);',
      '  }',
      '  gl_FragColor = vec4(fract(a), p, 1.0);',
      '}',
    ].join('\n'),
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const v2 = new THREE.Vector2();
  const orig = P._renderScene;
  /** @type {{ N: number, alt: [number, number]|null, k: number, mat: THREE.ShaderMaterial, rt: THREE.WebGLRenderTarget, scene: THREE.Scene, cam: THREE.OrthographicCamera, warm: boolean }} */
  const self = { N: 0, alt: null, k: 0, mat, rt, scene, cam, warm: false };
  pass = self;
  // after the scene pass, inside the frame: its own timer label (the 'scene' query ends where it begins)
  P._renderScene = function () {
    orig.call(this);
    if (this.renderer.getRenderTarget() !== this._sceneRT) return;
    const n = self.alt ? self.alt[self.k++ & 1] : self.N;
    if (n <= 0) return;
    const r = this.renderer;
    r.getDrawingBufferSize(v2);
    if (rt.width !== v2.x || rt.height !== v2.y) rt.setSize(v2.x, v2.y);
    this._timer.begin('extra');
    const ac = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(rt);
    mat.uniforms.uN.value = n;
    r.render(scene, cam);
    r.setRenderTarget(this._sceneRT);
    r.autoClear = ac;
  };
  return self;
}

/**
 * Compile the pass's one program now, outside any frame, into the kind of target it draws to, and
 * tell a combat level's watchdog of programs compiled mid-game (`CombatSystem.programsAtLoad`) that
 * it is the check's: any other program compiled later still warns.
 * @returns {number} the programs it added
 */
function warmPass() {
  const G = game(), r = G.engine.renderer, self = installPass();
  if (self.warm) return 0;
  const before = r.info.programs.length, prev = r.getRenderTarget();
  self.mat.uniforms.uN.value = 0;
  r.setRenderTarget(self.rt);
  r.render(self.scene, self.cam);
  r.setRenderTarget(prev);
  self.warm = true;
  const added = r.info.programs.length - before;
  const combat = G.game.combat;
  if (combat && combat.programsAtLoad) combat.programsAtLoad += added;
  return added;
}

// ---------------------------------------------------------------------------------------------
// The standard views
// ---------------------------------------------------------------------------------------------

/**
 * @typedef {{ tag: string, at?: [number, number], hour?: number, dof?: boolean, photo?: boolean,
 *   frame?: { yaw?: number, pitch?: number, distance?: number, fov?: number, lift?: number } }} View
 */

/** Aurelis's standard views: the look passes' QA views (SKY_CITY.md §13; the day ones at the level's 10 h). */
/** @type {View[]} */
const AURELIS_VIEWS = [
  { tag: 'viaduct', at: [64, 84] },
  { tag: 'viaduct-nodof', at: [64, 84], dof: false },
  { tag: 'front', at: [64, 38] },
  { tag: 'front-nodof', at: [64, 38], dof: false },
  { tag: 'court', at: [64, 52] },
  { tag: 'plain-40-100', at: [40, 100] },
  { tag: 'plain-18-57', at: [18, 57] },
  { tag: 'plain-108-56', at: [108, 56] },
  { tag: 'est-south', at: [64, 104], frame: { yaw: 0, pitch: 4, distance: 62, fov: 50, lift: 12 } },
  { tag: 'est-south-nodof', at: [64, 104], frame: { yaw: 0, pitch: 4, distance: 62, fov: 50, lift: 12 }, dof: false },
  { tag: 'est-sw', at: [64, 104], frame: { yaw: -32, pitch: 5, distance: 70, fov: 55, lift: 10 }, dof: false },
  { tag: 'side', at: [30, 50], frame: { yaw: -90, pitch: 6, distance: 26, fov: 52, lift: 6 }, dof: false },
  { tag: 'est-golden', at: [64, 104], hour: 17.3, frame: { yaw: -20, pitch: 5, distance: 66, fov: 52, lift: 12 }, dof: false },
  { tag: 'golden-viaduct', at: [64, 84], hour: 17.3 },
  { tag: 'golden-viaduct-64-80', at: [64, 80], hour: 17.4 },
  { tag: 'golden-front', at: [64, 38], hour: 17.3 },
  { tag: 'night-viaduct', at: [64, 84], hour: 21.5 },
  { tag: 'night-court', at: [64, 52], hour: 21.5 },
  { tag: 'night-front', at: [64, 38], hour: 21.5 },
  { tag: 'dusk-viaduct', at: [64, 84], hour: 19.25 },
  { tag: 'bluehour-viaduct', at: [64, 84], hour: 20.05 },
  { tag: 'dawn-viaduct', at: [64, 84], hour: 6.5 },
];

/** The level's standard views (a title: the title camera alone). @returns {View[]} */
function views() {
  const G = game(), L = G.level;
  if (G.state().mode === 'title') return [{ tag: 'title' }];
  if (L.name === 'Aurelis') return AURELIS_VIEWS;
  const sp = /** @type {[number, number]} */ ([L.spawn.x, L.spawn.z]);
  const npcs = L.objects.filter((/** @type {any} */ o) => o.type === 'npc');
  /** @type {View[]} */
  const out = [
    { tag: 'spawn', at: sp },
    { tag: 'spawn-noon', at: sp, hour: 12 },
    { tag: 'golden-photo', at: sp, hour: 17.2, photo: true },
    { tag: 'spawn-night', at: sp, hour: 21.5 },
  ];
  for (const i of [0, npcs.length >> 1, npcs.length - 1]) {
    const o = npcs[i];
    if (o && !out.some((v) => v.tag === `npc-${o.name}`)) out.push({ tag: `npc-${o.name}`, at: [o.x, o.z] });
  }
  return out;
}

/** Hour the views without one show (the level's own), read once. */
let hour0 = 10;

/** @param {View} v */
async function setView(v) {
  const G = game(), rig = G.rig, S = G.postfx.settings;
  REC.view = v.tag;
  if (v.tag === 'title') return;
  if (G.state().photoMode) G.photo(false);
  if (rig.framed) {
    await rig.resetFraming(0);
    rig.endFraming();
  }
  S.dof.enabled = v.dof !== false;
  G.setTime(v.hour ?? hour0);
  if (v.at && !G.teleport(v.at[0], v.at[1])) fail(`no standable spot at ${v.at} (${v.tag})`);
  if (v.photo) {
    rig.setAngles(0);
    rig.snap();
    G.photo(true);
  }
  if (v.frame) await rig.setFraming(v.frame, 0);
}

/** Back to the start view: the spawn at the level's hour, no framing, the DOF on. */
async function home() {
  const G = game();
  if (G.state().mode === 'title') return setView({ tag: 'title' });
  const L = G.level;
  return setView({ tag: 'spawn', at: [L.spawn.x, L.spawn.z] });
}

// ---------------------------------------------------------------------------------------------
// The checks
// ---------------------------------------------------------------------------------------------

const GOV = {
  REC,
  views,

  async ready(timeout = 120000) {
    const t0 = performance.now();
    const w = /** @type {any} */ (window);
    const want = /[?&]autostart=1/.test(location.search) ? 'play' : 'title';
    while (!(w.__luminati && w.__luminati.loadMs && w.__game && w.__game.world && w.__game.state().mode === want)) {
      if (performance.now() - t0 > timeout) throw new Error(fail(`the game did not reach ${want}`));
      await sleep(100);
    }
    const G = game(), E = G.engine, gov = G.game.resolution, s = G.state();
    const programs = E.renderer.info.programs.length;
    install();
    const passPrograms = warmPass();
    hour0 = G.level.environment.timeOfDay ?? s.time;
    if (G.combat) G.combat.god?.(true);
    const r = {
      level: G.level.name, mode: s.mode, loadMs: w.__luminati.loadMs, programs, passPrograms, drawCalls: s.drawCalls,
      buffer: G.postfx.size, dpr: devicePixelRatio, maxPixelRatio: r2(E.maxPixelRatio), scale: E.renderScale,
      gov: { gpuMs: r2(gov.gpuMs), medianMs: r2(gov.medianMs), frameMs: r2(gov.frameMs), lateMs: r2(gov.lateMs), busyShare: gov.busyShare, slowMs: gov.slowMs, fastMs: gov.fastMs, minScale: gov.minScale, timings: gov._timings },
      hour0,
    };
    if (!gov._timings) fail('no GPU timer: the governor cannot run here');
    if (E.renderScale !== 1) fail(`the governor stepped during the load: scale ${E.renderScale} ${JSON.stringify(r.gov)}`);
    const moved = Object.keys(RULE).filter((k) => gov[k] !== RULE[k]);
    if (moved.length) fail(`the governor's thresholds are not the documented defaults the check judges by (${moved.map((k) => `${k} ${gov[k]}, documented ${RULE[k]}`).join('; ')}): change RULE here with the docs`);
    return JSON.stringify(r);
  },

  /** PostFX's additive API (`takeTimingsWindow`), on the running game (the governor paused: its takes would split the windows). */
  async api() {
    const G = game(), P = G.postfx, T = P._timer, gov = G.game.resolution, out = {};
    const expect = (/** @type {boolean} */ ok, /** @type {string} */ msg) => { if (!ok) fail(`api: ${msg}`); return ok; };
    gov.enabled = false;
    expect(typeof P.takeTimingsWindow === 'function', 'postfx.takeTimingsWindow is missing');
    P.enableTimings(true);
    expect(P.takeTimingsWindow() === 0, 'a window right after enableTimings(true) reads 0');
    await sleep(600);
    const ema = P.timings, min = P.timingsMin;
    const emaCopy = { ...ema }, minCopy = { ...min }, win = { ...T.window };
    let sum = 0;
    for (const k in win) sum += win[k];
    const ms = P.takeTimingsWindow();
    expect(ms > 0 && Math.abs(ms - sum) < 1e-9, `the window's sum of stage minima (${ms} vs ${sum})`);
    expect(Object.keys(T.window).length === 0, 'a new window begun');
    expect(P.timings === ema && P.timingsMin === min && JSON.stringify(P.timings) === JSON.stringify(emaCopy) && JSON.stringify(P.timingsMin) === JSON.stringify(minCopy), 'timings / timingsMin untouched');
    expect(Object.keys(win).every((k) => win[k] >= min[k] - 1e-9), 'a window minimum ≥ the minimum since enabled');
    out.first = { ms: r2(ms), stages: Object.fromEntries(Object.entries(win).map(([k, v]) => [k, r2(/** @type {number} */ (v))])) };
    // a stage that stops drawing drops out of the next window (its EMA stays in `timings`)
    GOV.load(0.5);
    await sleep(600);
    P.takeTimingsWindow();
    await sleep(600);
    const withExtra = { ...T.window };
    P.takeTimingsWindow();
    GOV.load(0);
    await sleep(300);
    P.takeTimingsWindow();
    await sleep(600);
    const without = { ...T.window };
    P.takeTimingsWindow();
    expect(withExtra.extra > 0, 'the extra stage timed while drawn');
    expect(!('extra' in without), 'the extra stage gone from the window once it stops drawing');
    expect(P.timings.extra > 0, 'its EMA stays in timings (why the governor no longer sums them)');
    out.extra = { drawn: r2(withExtra.extra), afterOff: without.extra ?? null, emaKept: r2(P.timings.extra) };
    // a window reads each stage's cheapest frame: the pass alternating ≈ +0 / +6 ms frame by frame, each
    // window closed by 0.3 s of dear frames (more than the queries' latency) — a mean reads about half the
    // dear frame or more, the last reading the dear frame, a minimum the cheap one
    const self = installPass(), cheapN = 1, dearN = GOV.load(6);
    await sleep(300);
    P.takeTimingsWindow();
    await sleep(600);
    const dear = T.window.extra ?? 0;
    self.N = cheapN;
    await sleep(300);
    P.takeTimingsWindow();
    await sleep(600);
    const cheap = T.window.extra ?? 0;
    /** @type {number[]} */
    const alternating = [];
    for (let i = 0; i < 3; i++) {
      self.N = dearN;
      await sleep(300);
      P.takeTimingsWindow();
      self.alt = [cheapN, dearN];
      await sleep(500);
      self.alt = null;
      await sleep(300);
      alternating.push(T.window.extra ?? 0);
    }
    GOV.load(0);
    // the dear frames' queries still in flight land before the governor takes the windows back
    await sleep(300);
    P.takeTimingsWindow();
    const bar = cheap + 0.25 * (dear - cheap);
    expect(cheap > 0 && dear > cheap + 3, `the pass's dear frames read over 3 ms more than its cheap ones (${r2(dear)} vs ${r2(cheap)} ms)`);
    expect(alternating.every((v) => v > 0 && v <= bar), `a window reads each stage's cheapest frame: alternating ≈ +0 / +6 ms frame by frame it read ${alternating.map(r2).join(' / ')} ms for extra (the cheap frame alone ${r2(cheap)}, the dear ${r2(dear)}; over ${r2(bar)} is a mean or the last reading)`);
    out.minimum = { cheap: r2(cheap), dear: r2(dear), alternating: alternating.map(r2), bar: r2(bar) };
    gov.enabled = true;
    gov._settle();
    return JSON.stringify(out);
  },

  /** @param {number} ms the pass's cost at 1600 × 900 at the boost clock (0: off) */
  load(ms) {
    const self = installPass();
    self.alt = null;
    self.N = Math.max(0, Math.round(ms / MS_PER_ITERATION));
    return self.N;
  },

  /**
   * Every standard view with the load, the governor running from scale 1: no step allowed.
   * @param {number} [ms]
   * @param {number} [dwell] seconds per view (a title, its one view: at least 20)
   */
  async tour(ms = 0, dwell = 6) {
    const G = game(), phase = `tour+${ms}`;
    if (G.state().mode === 'title') dwell = Math.max(dwell, 20);
    // the phase first: no other phase's rows carry this load or this camera (its 1.5 s at the start view
    // with the load are the tour's rows too: a step there fails as well)
    const d0 = begin(phase);
    const speed = G.lighting.timeSpeed;
    G.lighting.timeSpeed = 0;
    GOV.load(ms);
    await home();
    await sleep(1500);
    // the governor afresh from scale 1 at the tour's start, as at any probe's
    const start = restart();
    const per = [];
    for (const v of views()) {
      await setView(v);
      const t = (performance.now() - REC.t0) / 1000;
      await sleep(dwell * 1000);
      // (the first second after a teleport is the view settling: kept for the step check, not for the view's numbers)
      const rows = rowsOf(phase).filter((r) => r.view === v.tag && r.t >= t + 1);
      per.push({ view: v.tag, scale: G.engine.renderScale, ...summary(rows) });
    }
    GOV.load(0);
    await home();
    // the load's last queries in flight land in the tour's own windows, not in the next phase's
    await sleep(300);
    G.lighting.timeSpeed = speed;
    const all = rowsOf(phase), steps = stepsOf(all).map(([t, s]) => [r2(t - start), s]);
    if (steps.length || G.engine.renderScale !== 1) fail(`${phase}: stepped while the frames kept time ${JSON.stringify({ steps, late: summary(all).late })}`);
    return JSON.stringify({ phase, d0, d1: Date.now(), start, dwell, steps, all: summary(all.filter((r) => r.t >= start)), views: per });
  },

  /**
   * The load from scale 1 at the start view for `down` s, then off: the steps down and the way back to 1.
   * `step` (the default from +20 ms): a step down within `FIRST_STEP_S` of the load is asserted.
   * @param {number} [ms]
   * @param {{ down?: number, back?: number, step?: boolean }} [opts]
   */
  async overload(ms = 20, { down = 20, back = 50, step = ms >= 20 } = {}) {
    const G = game(), E = G.engine, gov = G.game.resolution, phase = `overload+${ms}`;
    // the phase first: no other phase's rows carry this load or this camera
    const d0 = begin(phase);
    await home();
    await sleep(1500);
    GOV.load(ms);
    // the governor afresh from scale 1 at the load: the steps' times count from here
    const start = restart();
    await sleep(down * 1000);
    const under = rowsOf(phase).filter((r) => r.t >= start);
    const steps = stepsOf(under).map(([t, s]) => [r2(t - start), s]);
    const last = under.slice(-2);
    const reached = E.renderScale;
    const end6 = under.slice(-6);
    const at = (/** @type {Row} */ r) => [r2(r.t - start), r.scale, r.gpuMs, r.medianMs, r.frameMs];
    // +20 ms is an overload at both sizes on every page (on the final code every run stepped, its late slow
    // windows 0.88–1.3 of their interval): the governor must step down, and on time
    if (step && (!steps.length || steps[0][0] > FIRST_STEP_S)) {
      const s = summary(under);
      fail(`${phase}: no step down within ${FIRST_STEP_S} s of the load (first step ${steps.length ? `${steps[0][0]} s` : 'none'}; by the documented rule ${s.busy} of ${s.windows} windows counted — late ${s.late}, late and slow ${s.lateSlow}, share ${JSON.stringify(s.share)}, frames ${s.frameMs.mean} ms on average; the governor's own lateMs ${r2(gov.lateMs)}, slowMs ${gov.slowMs}, busyShare ${gov.busyShare}) ${JSON.stringify({ end: end6.map(at) })}`);
    }
    // By the end the overload must not stand above the floor. The frames keep time (`onTime`: the last
    // 3 s's mean interval under lateMs), or hover at lateMs — a GPU-bound 54.5–60 fps stays (reactive
    // only): its windows alternate around lateMs and 4 late ones in a row never come —, or the scale is at
    // the floor. A failure is the governor not following its rule (`RULE`, not its own fields): the last 6
    // windows (3 s — the cooldown, the samples' refill and the count of 4) all late, slow and busy,
    // without a step.
    const onTime = end6.length > 0 && end6.reduce((a, r) => a + r.frameMs, 0) / end6.length <= RULE.lateMs;
    const stuck = end6.length === 6 && end6.every(counts) && !end6.some((r) => r.scale !== r.before) && reached > RULE.minScale + 1e-3;
    if (stuck) fail(`${phase}: a sustained overload left above the floor (6 windows late, slow and busy by the documented rule, no step) ${JSON.stringify({ steps, end: end6.map(at) })}`);
    // the load off: the way back to 1
    GOV.load(0);
    const backPhase = `${phase}/back`;
    REC.phase = backPhase;
    const t1 = performance.now();
    while (E.renderScale < 1 && performance.now() - t1 < back * 1000) await sleep(250);
    const climb = r2((performance.now() - t1) / 1000);
    const stalled = E.renderScale < 1;
    if (!stalled) await sleep(1500);
    const backRows = rowsOf(backPhase);
    const tail = backRows.slice(-20).map((r) => r.medianMs).filter((v) => v > 0);
    // A climb needs 20 windows in a row whose median reads under fastMs or, projected to the next
    // step's pixels, under slowMs. Under the 60 fps cap the driver lowers a quiet GPU's clock until it
    // is about half busy, so a lower scale settles at 8.4–10.77 ms — over fastMs: the projection is what
    // climbs there (KNOWN_ISSUES REN-16), so a stall is a failure.
    if (stalled) {
      const s = E.renderScale, grow = (Math.min(1, s + 0.1) / s) ** 2;
      fail(`${phase}: not back to 1 within ${back} s (scale ${s}; the last medians ${tail.length ? `${q(tail, 0)}–${q(tail, 1)} ms, projecting ${r2(q(tail, 0) * grow)}–${r2(q(tail, 1) * grow)} against slowMs ${RULE.slowMs}` : 'none'})`);
    }
    return JSON.stringify({
      phase, d0, d1: Date.now(), start, down, step, steps, firstStep: steps.length ? steps[0][0] : null, settledAt: steps.length ? steps[steps.length - 1][0] : null, reached,
      onTime, under: summary(under.filter((r) => r.t >= start + 1)), last: last.map((r) => [r2(r.t - start), r.scale, r.gpuMs, r.frameMs]),
      back: {
        secs: climb, stalled, scale: E.renderScale, tailMedian: tail.length ? [q(tail, 0), q(tail, 1)] : null,
        steps: stepsOf(backRows).map(([t, s]) => [r2(t - (t1 - REC.t0) / 1000), s]), summary: summary(backRows),
      },
    });
  },

  /**
   * A CPU-bound frame for `secs` s from scale 1 at the start view, no GPU load: `ms` of busy work a frame
   * in an engine `update` listener (outside the GPU's queries; asserts no step), or with `inside` in a
   * mesh's onBeforeRender while the scene target is bound (inside the scene pass's query; reports only).
   * @param {number} [ms]
   * @param {{ secs?: number, inside?: boolean }} [opts]
   */
  async cpu(ms = 25, { secs = 30, inside = false } = {}) {
    const G = game(), E = G.engine, phase = `cpu${inside ? '-inside' : ''}+${ms}`;
    // the phase first: no other phase's rows carry this probe's camera
    const d0 = begin(phase);
    GOV.load(0);
    await home();
    await sleep(1500);
    const spin = () => { const t = performance.now(); while (performance.now() - t < ms); };
    /** @type {() => void} */
    let undo;
    if (!inside) {
      E.events.on('update', spin);
      undo = () => E.events.off('update', spin);
    } else {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      m.frustumCulled = false;
      m.position.set(G.player.position.x, G.player.position.y - 50, G.player.position.z);
      m.onBeforeRender = (/** @type {THREE.WebGLRenderer} */ r) => { if (r.getRenderTarget() === G.postfx._sceneRT) spin(); };
      E.scene.add(m);
      undo = () => { E.scene.remove(m); m.geometry.dispose(); m.material.dispose(); };
    }
    // the governor afresh from scale 1 at the probe's start: its steps' times count from here
    const start = restart();
    await sleep(secs * 1000);
    undo();
    const rows = rowsOf(phase), probe = rows.filter((r) => r.t >= start);
    const steps = stepsOf(rows).map(([t, s]) => [r2(t - start), s]), all = summary(probe.filter((r) => r.t >= start + 1)), reached = E.renderScale;
    if (all.late < 0.8 * all.windows) fail(`${phase}: the probe did not make the frames late (${all.late} of ${all.windows} windows)`);
    if (!inside && (steps.length || reached !== 1)) fail(`${phase}: stepped on CPU-bound frames the GPU is not busy across ${JSON.stringify({ steps, share: all.share, medianMax: all.medianMax })}`);
    E.renderScale = 1;
    begin(`${phase}/after`);
    await sleep(1000);
    return JSON.stringify({ phase, d0, d1: Date.now(), start, ms, inside, secs, steps, reached, all, tail: probe.slice(-4).map((r) => [r2(r.t - start), r.scale, r.gpuMs, r.medianMs, r.frameMs]) });
  },

  /**
   * A slower cadence on a quiet GPU: the engine stepped on every `div`-th animation frame (2: 30 Hz) for
   * `secs` s from scale 1 at the start view, no load; asserts no step.
   * @param {number} [div]
   * @param {number} [secs]
   */
  async cadence(div = 2, secs = 45) {
    const G = game(), E = G.engine, phase = `cadence/${div}`;
    // the phase first: no other phase's rows carry this probe's camera
    const d0 = begin(phase);
    GOV.load(0);
    await home();
    await sleep(1500);
    E.manualStep = true;
    let on = true, k = 0;
    const loop = (/** @type {number} */ now) => {
      if (!on) return;
      if (++k % div === 0) E._tick(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    // the governor afresh from scale 1 at the probe's start: its steps' times count from here
    const start = restart();
    await sleep(secs * 1000);
    on = false;
    E.manualStep = false;
    const rows = rowsOf(phase), probe = rows.filter((r) => r.t >= start);
    const steps = stepsOf(rows).map(([t, s]) => [r2(t - start), s]), all = summary(probe.filter((r) => r.t >= start + 1)), reached = E.renderScale;
    if (all.late < 0.8 * all.windows) fail(`${phase}: the cadence did not make the frames late (${all.late} of ${all.windows} windows)`);
    if (steps.length || reached !== 1) fail(`${phase}: stepped at a slower cadence on a quiet GPU ${JSON.stringify({ steps, share: all.share, medianMax: all.medianMax })}`);
    E.renderScale = 1;
    begin(`${phase}/after`);
    await sleep(1000);
    return JSON.stringify({ phase, d0, d1: Date.now(), start, hz: r2(60 / div), secs, steps, reached, all, tail: probe.slice(-4).map((r) => [r2(r.t - start), r.scale, r.gpuMs, r.medianMs, r.frameMs]) });
  },

  /**
   * A phase's windows: [t s from its begin, scale, gpuMs, medianMs, frameMs, extra ms, view] (the phase's
   * '/back' rows follow its own, on the same clock; a probe's load begins at its result's `start`).
   * @param {string} phase
   */
  trace(phase) {
    return JSON.stringify(REC.rows.filter((r) => r.phase === phase || r.phase === `${phase}/back`).map((r) => [r.t, r.scale, r.gpuMs, r.medianMs, r.frameMs, r.stages.extra ?? 0, r.view]));
  },
};

/** @type {any} */ (window).GOV = GOV;
export default GOV;
