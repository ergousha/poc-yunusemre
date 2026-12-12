/**
 * The Thaw's fixture (The Bells of Evermere, docs/contracts/EVERMERE_CAMPAIGN.md §6.1; the thaw
 * package): a frozen test valley built in-page — a belfry on a terrace in the north, a river
 * falling from it into a lake, a village with icicled roofs, a windmill, a tree of every kind, rocks
 * of every stone, a wayside chime with its local thaw, live story groups that the front stages —
 * stored in a browser slot and played in the game (`game.html?level=local:<slot>&autostart=1&
 * look=cinematic`). Its story: Space at the belfry tolls it and starts the Thaw (`toll belfry`,
 * `thaw belfry`, `set fx-bell`); Space at the chime thaws its patch.
 *
 *   sandbox/thaw.html?case=valley|small   opens a case in the game (the buttons without one)
 *   window.TH (in the game, after `await import('/sandbox/thaw.js')`): the checks' helpers —
 *   `ready()`, `view(x, z, dist, pitch, yaw)`, `toll()`, `melt()`, `at(t)` (wait for `t` s of
 *   game time since the toll or the change: the checks hold on a loaded machine, where game time
 *   runs slower than real time), `meter.start() / stop()` (the frame gaps from the toll to the end,
 *   the GPU / CPU timings), `report()`, `snow95()` (the 95th percentile of lit snow in the scene
 *   target), `fail(msg)` / `check(ok, msg)`.
 *
 *   npm run check -- --page=sandbox/thaw.html --query=case=valley --out=<name> --wait=0 --fps=0 --strict --script=sandbox/thaw.valley.json
 *   (also case=small; thaw.melt.json, thaw.timing.json alone on the GPU; thaw.hostile.json with
 *   case=small: fronts from points off the level start at its edge, at once. On the campaign:
 *   thaw.campaign.json — "--query=campaign=bells-of-evermere&autostart=1&new=1&story=waking", its
 *   last steps a skipped toll — and thaw.stage.json — "…&story=waking-stag": each staged prop of
 *   Blossomwood switches as the front reaches it)
 */
import { createEmptyLevel, addObject, setTile, setHeightLevel, normalizeLevel } from '../src/engine/level/LevelFormat.js';
import { saveLocalLevel, deleteLocalLevel } from '../src/engine/level/LevelStorage.js';
import { TREE_KINDS } from '../src/engine/level/ObjectCatalog.js';
import { ownedElsewhere } from '../src/engine/level/Owners.js';
import { thawField } from '../src/engine/world/ThawField.js';
import { globalUniforms } from '../src/engine/render/GlobalUniforms.js';

/** The cases: the big valley (> 64 tiles: the big-level batching) and a small one. */
export const CASES = /** @type {const} */ (['valley', 'small']);
/** The browser slot of a case. @param {string} name */
export const slotOf = (name) => `zz-thaw-${name}`;

/**
 * The valley (normalised; `warnings` must be empty).
 * @param {'valley'|'small'} [name]
 */
export function valleyLevel(name = 'valley') {
  const small = name === 'small';
  const W = small ? 48 : 80;
  const D = small ? 56 : 104;
  const k = W / 80;
  const level = createEmptyLevel({ name: small ? 'Thaw Fixture Small' : 'Thaw Fixture Valley', width: W, depth: D, fill: 'g', level: 2, border: 2 });
  const X = (x) => Math.round(x * k);
  const Z = (z) => Math.round(z * (D / 104));
  const tile = (i, j, ch, h) => {
    if (i < 0 || j < 0 || i >= W || j >= D) return;
    setTile(level, i, j, ch);
    if (h !== undefined) setHeightLevel(level, i, j, h);
  };
  // the north terrace (level 4) with the belfry's plaza; stairs down in the middle
  const terrace = Z(14);
  for (let j = 0; j < terrace; j++) for (let i = 0; i < W; i++) tile(i, j, 'g', 4);
  for (let j = Z(3); j < Z(11); j++) for (let i = X(34); i < X(46); i++) tile(i, j, 'c', 4);
  for (let i = X(38); i < X(42); i++) { tile(i, terrace, 'v', 2); tile(i, terrace + 1, '.', 2); }
  // the river: on the terrace in the north-west, falling off its edge, south and east into the lake
  for (let j = 0; j < terrace; j++) for (let i = X(13); i < X(17); i++) tile(i, j, '~', 3);
  for (let j = terrace; j < Z(60); j++) for (let i = X(13); i < X(17); i++) tile(i, j, '~', 1);
  for (let i = X(13); i < X(46); i++) for (let j = Z(56); j < Z(60); j++) tile(i, j, '~', 1);
  for (let j = Z(48); j < Z(74); j++) for (let i = X(44); i < X(70); i++) {
    const dx = (i - X(57)) / (X(13) || 1);
    const dz = (j - Z(61)) / (Z(13) || 1);
    if (dx * dx + dz * dz < 1) tile(i, j, 'o', 1);
  }
  // a dirt path from the south edge to the stairs, a cobbled square in the village
  for (let j = terrace + 2; j < D - 2; j++) tile(X(40), j, '.');
  for (let j = Z(56); j < Z(60); j++) tile(X(40), j, 'b', 1);
  for (let j = Z(38); j < Z(46); j++) for (let i = X(30); i < X(48); i++) tile(i, j, 'c');
  for (let j = Z(80); j < Z(96); j++) for (let i = X(20); i < X(60); i++) if ((i + j) % 7 === 0) tile(i, j, 'f');
  level.spawn = { x: X(40) + 0.5, z: Z(90) + 0.5, facing: 'up' };
  const add = (type, x, z, over = {}) => {
    const { id, ...rest } = /** @type {any} */ (over);
    const o = addObject(level, type, x, z, rest);
    if (id) o.id = id;
    return o;
  };
  const env = /** @type {any} */ (level.environment);
  Object.assign(env, {
    timeOfDay: 7.5, clock: false, weather: 'frost', season: 'spring',
    frost: { until: 'fx-bell', cover: 1, at: [X(40), Z(7)], ice: true, falls: true, patches: [{ when: 'fx-chime', at: [X(12), Z(72)], r: 6 }] },
    // (the small valley keeps a soft snow once thawed — `states[].cover`, as the Bell Court at dawn)
    states: [{ when: 'fx-bell', time: 9, weather: 'clear', ...(small ? { cover: 0.35 } : {}) }],
    cinematic: { streakThreshold: 2.4 },
  });
  // the belfry on its plaza
  add('belfry', X(40), Z(7), { id: 'belfry', opts: { kind: 'shrine', height: 9, bell: 'bronze', seed: 3 } });
  // the waterfall off the terrace into the river below
  add('waterfall', X(15), terrace, { id: 'falls', width: 2, facing: 'S' });
  // the village: icicled houses round the square, a well
  const houses = small
    ? [[X(28), Z(36), 'roof_red'], [X(50), Z(36), 'roof_slate'], [X(30), Z(50), 'roof_thatch']]
    : [[26, 34, 'roof_red'], [36, 32, 'roof_slate'], [52, 34, 'roof_thatch'], [28, 50, 'roof_slate'], [52, 48, 'roof_red'], [64, 78, 'roof_thatch']];
  houses.forEach(([x, z, roof], i) => add('house', small ? x : X(x), small ? z : Z(z), { id: `house_${i}`, opts: { width: 4, depth: 3, roof, wall: i % 2 ? 'stone_brick' : 'timber_frame', icicles: true, seed: i + 1 } }));
  add('well', X(40), Z(44));
  add('windmill', X(64), Z(30), { id: 'mill', opts: { height: 6.5, roof: 'roof_thatch' } });
  // a tree of every kind, twice, in a loose ring round the village (the kinds a frozen level may
  // plant: not another campaign's, Owners.js); a blossom grove in the south-west
  const kinds = TREE_KINDS.filter((k) => !ownedElsewhere('treeKinds', k, 'evermere'));
  kinds.forEach((kind, i) => {
    const a = (i / kinds.length) * Math.PI * 2;
    add('tree', X(40) + Math.cos(a) * X(30), Z(48) + Math.sin(a) * Z(30), { opts: { kind, height: 4.5 + (i % 3) * 0.6, seed: i + 1 } });
    add('tree', X(40) + Math.cos(a + 0.2) * X(20), Z(70) + Math.sin(a + 0.2) * Z(16), { opts: { kind, height: 4.2 + (i % 2) * 0.8, seed: i + 21 } });
  });
  for (let i = 0; i < 6; i++) add('tree', X(8) + (i % 3) * X(5), Z(84) + Math.floor(i / 3) * Z(6), { opts: { kind: 'blossom', height: 4.6, seed: 40 + i } });
  // rocks of every stone, a crag of ice
  [['', 1.2], ['ice', 1.3], ['snow', 1.4], ['', 0.9]].forEach(([stone, size], i) => add('rock', X(58) + i * 2.5, Z(88), { opts: { size, seed: i + 1, ...(stone ? { stone } : {}) } }));
  add('crag', X(70), Z(20), { opts: { kind: 'spire', stone: 'ice', height: 5, width: 2, seed: 1 } });
  // the wayside chime and its local thaw
  add('monument', X(12), Z(72), { id: 'chime', opts: { kind: 'chime', seed: 2 } });
  // live story groups the front stages: crates the frost holds that go with the bell, petals that come
  add('crateStack', X(44), Z(64), { id: 'frost_crates', unless: 'fx-bell', opts: { count: 3, size: 0.85 } });
  add('emitter', X(14), Z(86), { id: 'fx_petals', when: 'fx-bell', preset: 'petals', size: [14, 3, 10], count: 40, dy: 2 });
  // the story: Space at the belfry, Space at the chime
  add('event', X(40), Z(12), { id: 'ev_bell', on: 'use', label: 'Ring the bell', run: ['toll belfry', 'thaw belfry', 'set fx-bell'] });
  add('event', X(12), Z(74), { id: 'ev_chime', on: 'use', label: 'Strike the chime', run: ['toll chime 0.6', 'set fx-chime'] });
  const { level: out, warnings } = normalizeLevel(JSON.parse(JSON.stringify(level)));
  return { level: out, warnings };
}

/**
 * Store a case's level and open it in the game (cinematic look).
 * @param {string} name
 * @param {{ extra?: string }} [opts] more query (`&fixedstep=1` …)
 */
export function runCase(name, { extra = '' } = {}) {
  if (!CASES.includes(/** @type {any} */ (name))) throw new Error(`unknown case "${name}"`);
  const { level, warnings } = valleyLevel(/** @type {any} */ (name));
  if (warnings.length) console.warn('[thaw] the fixture normalises with warnings:', warnings);
  const slot = saveLocalLevel(slotOf(name), level);
  window.location.href = new URL(`../game.html?level=local:${encodeURIComponent(slot)}&autostart=1&look=cinematic${extra}`, window.location.href).href;
  return slot;
}

/** Remove every case's slot. */
export function cleanup() {
  for (const n of CASES) deleteLocalLevel(slotOf(n));
}

// -------------------------------------------------------------------------------------------------
// In the game: the checks' helpers (window.TH)
// -------------------------------------------------------------------------------------------------

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** @returns {any} */
const game = () => /** @type {any} */ (window).__game;

/** A failed check: a console error and a page error (the harness exits 1). @param {string} msg */
function fail(msg) {
  console.error(`thaw: ${msg}`);
  setTimeout(() => { throw new Error(`thaw: ${msg}`); });
  return msg;
}
/** @param {boolean} ok @param {string} msg */
function check(ok, msg) {
  if (!ok) fail(msg);
  return ok;
}

/** The programs the renderer holds. */
const programs = () => game().engine.renderer.info.programs.length;

/** Wait for the game and its warm-up; the programs at load. */
async function ready() {
  const t0 = performance.now();
  while (!(window.__luminati?.loadMs && game()?.game?.levelStates)) {
    if (performance.now() - t0 > 90000) throw new Error('the game did not load');
    await sleep(100);
  }
  await game().game.warmedUp;
  await sleep(800);
  TH.atLoad = programs();
  return { loadMs: window.__luminati.loadMs, programs: TH.atLoad, warnings: window.__luminati.warnings };
}

/**
 * The camera on a spot (photo mode off), a moment to settle.
 * @param {number} x @param {number} z @param {number} [dist] @param {number} [pitch] @param {number} [yaw] @param {number} [ms]
 */
async function view(x, z, dist = 40, pitch = 40, yaw = 0, ms = 900) {
  const g = game();
  g.teleport(x, z);
  g.rig.setAngles(yaw, pitch);
  g.rig.maxDistance = Math.max(g.rig.maxDistance, dist);
  g.rig.minDistance = Math.min(g.rig.minDistance, dist);
  g.rig.distanceTarget = dist;
  g.rig.snap();
  await sleep(ms);
  return JSON.stringify({ x, z, dist, pitch, drawCalls: g.state().drawCalls, programs: programs() });
}

/**
 * The frame meter: from `start()` every frame's gap (rAF), the CPU time of the game's frame and
 * the GPU timings' minima — `stop()` returns them.
 */
const meter = {
  on: false, gaps: /** @type {number[]} */ ([]), last: 0, raf: 0,
  start() {
    const g = game();
    g.postfx.enableTimings?.(true);
    this.on = true;
    this.gaps = [];
    this.last = performance.now();
    const tick = (t) => {
      if (!this.on) return;
      this.gaps.push(t - this.last);
      this.last = t;
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  },
  stop() {
    this.on = false;
    cancelAnimationFrame(this.raf);
    const g = game();
    const gaps = this.gaps.slice(1);
    const sorted = [...gaps].sort((a, b) => a - b);
    const q = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] ?? 0;
    return { frames: gaps.length, maxGap: +Math.max(0, ...gaps).toFixed(1), p95: +q(0.95).toFixed(1), median: +q(0.5).toFixed(1), over50: gaps.filter((x) => x > 50).length, gpuMin: g.postfx.timingsMin ?? null };
  },
};

/** The game's clock (s; scaled game time — on a loaded machine far slower than real time). */
const gameTime = () => globalUniforms.uTime.value;

/**
 * Wait until `t` seconds of game time have passed since `TH.g0` (the toll, the change).
 * @param {number} t @param {number} [ms] the most real time to wait
 */
async function at(t, ms = 240000) {
  const t0 = performance.now();
  while (gameTime() - TH.g0 < t && performance.now() - t0 < ms) await sleep(30);
  return +(gameTime() - TH.g0).toFixed(2);
}

/** Toll the belfry and start the Thaw (the fixture's event script), as Space would; the game clock from here (`at`). */
async function toll() {
  const g = game();
  TH.g0 = gameTime();
  return g.story.run(['toll belfry', 'thaw belfry', 'set fx-bell']);
}

/** A story change without a thaw: the level melts as a whole. */
async function melt() {
  TH.g0 = gameTime();
  return game().story.run(['set fx-bell']);
}

/** What the thaw made of the level now. */
function report() {
  const g = game();
  const G = g.game;
  const W = G.world;
  const field = thawField;
  return {
    frozen: G.levelStates?.frozen ?? null,
    snowHold: g.weather.snowHold,
    frostAmount: +g.weather.frostAmount.toFixed(3),
    snowCover: +g.weather.snowCover.toFixed(3),
    snowFloor: g.weather.snowFloor,
    weather: g.weather.weather,
    hour: +g.lighting.timeOfDay.toFixed(2),
    env: { weather: G.envNow.weather, time: G.envNow.timeOfDay },
    ice: W.thawIce ? W.thawIce.chunks.filter((c) => c.on).length + '/' + W.thawIce.chunks.length : null,
    falls: W.falls.map((f) => (f.thaw?.frozen ? 'frozen' : 'running')),
    fallAnchors: W.fallAnchors.length,
    crates: W.storyGroups.size ? [...W.storyGroups.values()].map((s) => `${s.key.replace('\u0000', '|')}:${s.present}`) : [],
    field: field ? { frozen: field.frozen, melt: +field.melt.toFixed(3), front: field.front ? +field.front.r.toFixed(1) : null, ice: +field.ice.toFixed(2) } : null,
    programs: programs(),
    drawCalls: g.state().drawCalls,
  };
}

/**
 * The 95th percentile of the scene target's luminance over the snow (pixels whose colour is
 * snow-like: bright, cool, low saturation) and the brightest lamp-like pixel: lit snow must stay
 * ≤ 1.5 (no lens streaks), lamps > 2.5.
 */
function snow95() {
  const g = game();
  const pf = g.postfx;
  const rt = pf.sceneTarget;
  const r = g.engine.renderer;
  const w = rt.width;
  const h = rt.height;
  // (the scene target is half float: read as 16-bit words, decoded)
  const half = new Uint16Array(w * h * 4);
  try {
    r.readRenderTargetPixels(rt, 0, 0, w, h, half);
  } catch (e) {
    return { error: String(e) };
  }
  const buf = new Float32Array(half.length);
  for (let i = 0; i < half.length; i++) {
    const v = half[i];
    const e = (v >> 10) & 31;
    const m = v & 1023;
    const s = v >> 15 ? -1 : 1;
    buf[i] = e === 0 ? s * m * 2 ** -24 : e === 31 ? (m ? NaN : s * Infinity) : s * (1 + m / 1024) * 2 ** (e - 15);
  }
  const snow = [];
  let lampMax = 0;
  for (let i = 0; i < w * h; i++) {
    const R = buf[i * 4];
    const G = buf[i * 4 + 1];
    const B = buf[i * 4 + 2];
    const l = 0.2126 * R + 0.7152 * G + 0.0722 * B;
    const mx = Math.max(R, G, B);
    const mn = Math.min(R, G, B);
    if (mx > 0.25 && (mx - mn) / mx < 0.32 && B >= R * 0.92) snow.push(l);
    if (R > B * 1.4) lampMax = Math.max(lampMax, l);
  }
  snow.sort((a, b) => a - b);
  const q = (p) => snow[Math.min(snow.length - 1, Math.floor(p * snow.length))] ?? 0;
  return { pixels: w * h, snowPixels: snow.length, p50: +q(0.5).toFixed(3), p95: +q(0.95).toFixed(3), max: +(snow[snow.length - 1] ?? 0).toFixed(3), lampMax: +lampMax.toFixed(3) };
}

/** `window.TH`: the checks' helpers. */
export const TH = { sleep, game, fail, check, programs, ready, view, meter, toll, melt, at, gameTime, report, snow95, atLoad: 0, g0: 0, cleanup };
/** @type {any} */ (window).TH = TH;

// the page (sandbox/thaw.html): a case from the query, or the buttons
const params = new URLSearchParams(window.location.search);
const list = document.getElementById('cases');
if (list) {
  if (params.get('case')) runCase(params.get('case'), { extra: params.get('extra') ?? '' });
  else {
    for (const name of CASES) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.textContent = name;
      btn.onclick = () => runCase(name);
      li.append(btn);
      list.append(li);
    }
  }
}
