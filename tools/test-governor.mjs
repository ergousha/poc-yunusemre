#!/usr/bin/env node
/**
 * test-governor.mjs — the Node self-test of the resolution governor's decision
 * (`npm run governor:test`; src/game/ResolutionGovernor.js, docs/ai/KNOWN_ISSUES.md REN-14, REN-16,
 * REN-18): no browser, no GPU. Synthetic frames drive the real class through stubs of the engine and of
 * PostFX's `takeTimingsWindow()`: each PostFX stage's GPU time (Aurelis at 1600 × 900 at the GTX
 * 1060's boost clock, its per-pixel part scaled by the render scale and the buffer), a clock factor
 * (the driver's downclock: it keeps a quiet GPU about half busy), spikes (a frame whose query spans
 * another client's GPU work or an occasional wait for the CPU), a reading floor (a CPU wait a query
 * spans) and the real frame interval.
 *
 * It asserts the documented defaults as literals (slowMs 13.5, fastMs 8.5, busyShare 0.85, lateMs
 * 1.1 × 1000 / 60, minScale 0.7, pixelBudget 2.1e6 — the scenarios are built on those literals, never on
 * the class's fields) and the constructor's options honoured; that frames keeping 60 fps are never
 * stepped down, however long the timer reads, nor a GPU-bound 55 fps whose windows alternate around
 * `lateMs` (never 4 late in a row); that an overloaded GPU — its late windows busy across their interval
 * (`busyShare`) — is stepped down until its frames keep time, after 2 s of slow medians, never on a
 * shorter burst, judged on the window's mean interval, six windows apart under a steady overload, and
 * held still at the floor when even that cannot absorb it (nothing settled, the count running on); that
 * windows without timer data read 0 and neither count nor reset; that late frames the GPU is not busy
 * across do not step it — a CPU-bound frame outside the GPU's queries (also where the driver's deep
 * downclock lifts the reading over `slowMs`), another client holding the GPU, a 30 Hz cadence on a quiet
 * GPU (REN-18) — while a 30 Hz display whose GPU fills the interval still steps; the gate's boundary at
 * `busyShare`, and `slowMs` as the down-step's own bar where the gate lets it show (a governor made with
 * busyShare 0.7); that the climb back to 1 counts exactly 20 windows a step on the median (a burst window
 * in six does not restart it; the samples sort as numbers), also out of a deep downclock whose lower
 * scales read over `fastMs` (the projection, REN-16), right at the projection's bar at 0.9 (10.88 ms
 * climbs, 10.965 ms does not), with `fastMs` deciding alone under a scale of ≈ 0.38, but never into an
 * overload or a load that keeps coming back (20 counted windows in a row), and without ping-pong; that a
 * hand-back from `manual` / `enabled` starts afresh (the window's timer and frames, the counts, the
 * samples and the PostFX window), and from an off-grid scale (the debug panel's slider) steps to the
 * floor and to 1, never past them; and that the unchanged parts (the pixel budget, no timer) still hold.
 * Three known limitations are pinned as they behave today, each named with its KNOWN_ISSUES row: a CPU
 * wait inside a GPU query in every frame steps it down for nothing (REN-17, accepted); a GPU-bound frame
 * the display holds for a whole extra vsync reads under `busyShare` and keeps its scale (REN-20); a load
 * on every other frame hides under the window's minimum (REN-19). Deterministic (a seeded generator);
 * exit 1 on a failed check.
 */

// (imported by URL: the tools' type-check program stays out of the browser graph the class's types name)
const govPath = new URL('../src/game/ResolutionGovernor.js', import.meta.url).href;
/** @type {{ ResolutionGovernor: any }} */
const { ResolutionGovernor } = await import(govPath);

let seed = 1;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const VSYNC = 1000 / 60;

/**
 * One frame of a scenario. `stages`: each stage's GPU ms at the full clock; `clock`: the driver's
 * slowdown factor (1 = boost); `floor`: per stage, a reading the query cannot go under (a CPU wait it
 * spans); `interval`: the real frame interval (ms).
 * @typedef {{ stages: Record<string, number>, clock: number, interval: number, spike?: number,
 *   dtScale?: number, floor?: Record<string, number> }} Frame
 */

/**
 * @typedef {{ t: number, s: number, after: number, gpu: number, med: number, frameMs: number,
 *   fast: number, slow: number }} Win a window the governor closed (`s` its scale, `after` the scale it left)
 */

/**
 * Run the governor over a scenario's frames for `seconds` of real time.
 * @param {(t: number, scale: number, k: number, w: number) => Frame} scenario t s, the render scale, the
 *   frame index, the index of the window the frame lands in (the windows the governor closed before it)
 * @param {number} seconds
 * @param {{ scale0?: number, width?: number, height?: number, timings?: boolean, gov?: object, setup?: (g: any) => void,
 *   script?: (t: number, g: any) => void, probe?: (t: number, g: any, takes: number) => void }} [opts]
 *   `gov`: options for the constructor; `probe` runs after each frame's update (`takes`: the PostFX
 *   windows taken in that update)
 */
function run(scenario, seconds, { scale0 = 1, width = 1600, height = 900, timings = true, gov, setup, script, probe } = {}) {
  seed = 1;
  const engine = { width, height, maxPixelRatio: 1.25, renderScale: scale0, time: { realDelta: 1 / 60 }, resizes: 0, resize() { this.resizes++; } };
  /** @type {Record<string, number>} the window's per-stage minima (PostFX's GpuTimer.window) */
  const win = {};
  let takes = 0;
  const postfx = {
    enableTimings: () => timings,
    takeTimingsWindow() {
      takes++;
      let ms = 0;
      for (const k in win) {
        ms += win[k];
        delete win[k];
      }
      return ms;
    },
  };
  const g = new ResolutionGovernor({ engine, postfx, ...gov });
  setup?.(g);
  /** @type {[number, number][]} */
  const steps = [];
  /** @type {Win[]} the windows the governor closed */
  const windows = [];
  let k = 0;
  for (let t = 0; t < seconds * 1000; k++) {
    script?.(t / 1000, g);
    const s = engine.renderScale;
    const f = scenario(t / 1000, s, k, windows.length);
    for (const [label, ms] of Object.entries(f.stages)) {
      let v = Math.max(ms * f.clock, f.floor?.[label] ?? 0);
      if (rnd() < (f.spike ?? 0.1)) v += 4 + 8 * rnd();
      win[label] = Math.min(win[label] ?? Infinity, v);
    }
    engine.time.realDelta = f.interval / 1000;
    const before = g._frames;
    takes = 0;
    // the game's dt (clamped, × the story's slow motion): the governor must not count on it
    g.update(Math.min(0.05, f.interval / 1000) * (f.dtScale ?? 1));
    probe?.(t / 1000, g, takes);
    if (before > 0 && g._frames === 0 && g._timer === 0) {
      windows.push({ t: +(t / 1000).toFixed(2), s, after: engine.renderScale, gpu: +g.gpuMs.toFixed(2), med: +g.medianMs.toFixed(2), frameMs: +g.frameMs.toFixed(2), fast: g._fast, slow: g._slow });
    }
    if (engine.renderScale !== s) steps.push([+(t / 1000).toFixed(1), engine.renderScale]);
    t += f.interval;
  }
  return { final: engine.renderScale, steps, median: +g.medianMs.toFixed(2), frameMs: +g.frameMs.toFixed(2), maxPixelRatio: +engine.maxPixelRatio.toFixed(4), resizes: engine.resizes, windows };
}

// Aurelis at 1600 × 900, the boost clock (5.22 ms a frame): everything but a fifth of the scene is per pixel
/**
 * @param {number} s render scale
 * @param {number} [extra] an added per-pixel pass (ms at scale 1, 1600 × 900)
 * @param {number} [px] the buffer's pixels against 1600 × 900 (1080p: 1.44)
 */
const stages = (s, extra = 0, px = 1) => {
  const p = px * s * s;
  return { scene: 3.25 * (0.2 + 0.8 * p), reflect: 0.33 * p, dof: 1.13 * p, bloom: 0.29 * p, output: 0.22 * p, ...(extra ? { extra: extra * p } : {}) };
};
/** @param {Record<string, number>} o */
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
/**
 * The driver: the lowest clock that keeps the frame within `busy` of the interval (no slower than
 * `deepest` × boost). The GTX 1060 settles near 0.55 busy at 60 Hz (its settled window minima 50–62 %
 * of 16.67 ms); after an overload at 1080p its lower scales read 8–10.4 ms (REN-16): `busy` 0.58 with
 * `deepest` 2.6.
 * @param {Record<string, number>} st
 * @param {{ busy?: number, deepest?: number, interval?: number }} [o]
 */
const dvfs = (st, { busy = 0.55, deepest = 1.8, interval = VSYNC } = {}) => Math.max(1, Math.min(deepest, (busy * interval) / sum(st)));
// GPU-bound frames take the GPU's time (pipelined: a late window's median ≈ 0.98 of its interval, the
// measured median); otherwise the vsync interval
/** @param {Record<string, number>} st @param {number} [cadence] the display's interval (ms) */
const gpuBound = (st, cadence = VSYNC) => Math.max(cadence, sum(st) + 0.3);
/** @param {Record<string, number>} o @param {number} f */
const times = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v * f]));
/** The governor's defaults (a governor on stubs, never updated). */
const DEFAULTS = new ResolutionGovernor({ engine: { maxPixelRatio: 1 }, postfx: { enableTimings: () => false } });
// the documented defaults as literals (ResolutionGovernor.js, PERFORMANCE.md §3.9): the scenarios below are
// built on them, never on the class's fields, so a moved default fails them instead of moving them with it
const BUSY = 0.85;
const LATE = (1000 / 60) * 1.1;

/** @type {boolean[]} */
const checks = [];
/** @param {string} name @param {boolean} ok @param {object} info */
const check = (name, ok, info) => {
  checks.push(ok);
  const { windows, ...rest } = /** @type {any} */ (info);
  console.log((ok ? 'ok   ' : 'FAIL ') + name + '  ' + JSON.stringify(rest));
};

// ---- the defaults and the options ----
{
  const D = DEFAULTS;
  check('the defaults are the documented ones: slowMs 13.5, fastMs 8.5, busyShare 0.85, lateMs 1.1 × 1000 / 60, minScale 0.7, pixelBudget 2.1e6, maxPixelRatio the engine\'s',
    D.slowMs === 13.5 && D.fastMs === 8.5 && D.busyShare === 0.85 && D.lateMs === (1000 / 60) * 1.1 && D.minScale === 0.7 && D.pixelBudget === 2.1e6 && D.maxPixelRatio === 1,
    { slowMs: D.slowMs, fastMs: D.fastMs, busyShare: D.busyShare, lateMs: D.lateMs, minScale: D.minScale, pixelBudget: D.pixelBudget, maxPixelRatio: D.maxPixelRatio });
  const opts = { maxPixelRatio: 2, pixelBudget: 5e6, slowMs: 20, fastMs: 3, minScale: 0.5, lateMs: 40, busyShare: 0.6 };
  const o = new ResolutionGovernor({ engine: { maxPixelRatio: 1 }, postfx: { enableTimings: () => false }, ...opts });
  check('the constructor\'s options are honoured', Object.entries(opts).every(([k, v]) => o[k] === v), Object.fromEntries(Object.keys(opts).map((k) => [k, o[k]])));
}

// ---- frames on time: never a step, whatever the timer reads ----
let r = run((t, s) => { const st = stages(s); return { stages: st, clock: dvfs(st), interval: VSYNC }; }, 60);
check('downclocked GPU, frames on time: stays at 1', r.final === 1 && !r.steps.length, r);
r = run((t, s) => { const st = stages(s); return { stages: st, clock: 1.8, spike: 0.5, interval: VSYNC }; }, 60);
check('downclocked GPU with many spikes, frames on time: stays at 1', r.final === 1 && !r.steps.length, r);
r = run((t, s) => ({ stages: times(stages(s, 3, 1.44), 1.2), clock: 1, interval: VSYNC }), 60);
check('1080p + 3 ms (GPU ≈ 16.6 ms at its clock, over slowMs), frames on time: stays at 1', r.final === 1 && !r.steps.length && r.median > 13.5, r);
r = run((t, s) => { const st = stages(s, 12); return { stages: st, clock: 1, interval: 18 }; }, 60);
check('GPU-bound at 55 fps (frames 18 ms, under lateMs; +12 ms at 1600 × 900 measured 17.7–18.2 on average): stays at 1 — reactive only', r.final === 1 && !r.steps.length && r.median > 13.5, r);
// a GPU-bound 55 fps at lateMs (+12 ms at 1600 × 900, 17.2 ms of GPU) where the display holds a frame for two
// vsyncs every 14 frames, then every 9 — windows alternating ≈ 17.9 / 18.5 ms, as measured with the display
// vsync-locked (2026-11-04): busy late windows come, but never 4 in a row, so it stays at 1
{
  let n = 0;
  r = run((t, s) => { const st = stages(s, 12); const every = t % 1 < 0.5 ? 14 : 9; n++; return { stages: st, clock: 1, spike: 0, interval: n % every === 0 ? 2 * VSYNC : VSYNC }; }, 40);
  const late = r.windows.filter((w) => w.frameMs > LATE && w.med > 13.5);
  check('a GPU-bound 55 fps at lateMs (17.2 ms of GPU, windows alternating ≈ 17.9 / 18.5 ms as the display holds some frames for two vsyncs): busy late windows, never 4 in a row — stays at 1 (reactive only)',
    r.final === 1 && !r.steps.length && late.length >= 10 && late.every((w) => w.med >= BUSY * w.frameMs), { final: r.final, steps: r.steps, median: r.median, lateWindows: late.length, of: r.windows.length });
}
// every window's last frame is long (25 ms; the window's mean 16.9 ms): the mean decides, not the last frame
r = run((t, s, k) => ({ stages: stages(s, 12), clock: 1, interval: k % 30 === 29 ? 25 : VSYNC }), 40);
check('frames on time on average, each window closed by a 25 ms frame: stays at 1 (the window\'s mean)', r.final === 1 && !r.steps.length && r.median > 13.5 && r.frameMs < 18, r);

// ---- an overloaded GPU, busy across its late frames: down until the frames keep time, back to 1 ----
/** @param {Win[]} windows @returns {number[]} the windows each step took (since the start or the step before) */
const windowsPerStep = (windows) => {
  const idx = windows.map((w, i) => (w.after !== w.s ? i : -1)).filter((i) => i >= 0);
  return idx.map((i, n) => i - (n ? idx[n - 1] : -1));
};
r = run((t, s) => { const st = stages(s, 20); return { stages: st, clock: 1, interval: gpuBound(st) }; }, 30);
{
  const gaps = r.steps.slice(1).map(([t], i) => +(t - r.steps[i][0]).toFixed(2));
  const per = windowsPerStep(r.windows);
  check('overloaded (+20 ms): steps down until the frames keep time, the first within 4.5 s, the next six windows later (2 refilling the samples, 4 slow: the 3 s cooldown)',
    r.final < 1 && r.steps.length >= 2 && r.steps[0][0] < 4.5 && r.frameMs <= VSYNC * 1.1 && per.slice(1).every((n) => n === 6) && gaps.every((d) => d >= 2.95 && d < 3.6), { ...r, gaps, windowsPerStep: per });
}
r = run((t, s) => { const st = stages(s, 12, 1.44); return { stages: st, clock: 1, interval: gpuBound(st) }; }, 30);
check('1080p + 12 ms (24.5 ms, its late windows 0.99 busy): steps to 0.8, where the frames keep time', r.final === 0.8 && r.steps.length === 2 && r.frameMs <= VSYNC * 1.1, r);
const settled = r.final;
r = run((t, s) => { const st = stages(s, t < 20 ? 20 : 0); return { stages: st, clock: t < 20 ? 1 : dvfs(st), interval: t < 20 ? gpuBound(st) : VSYNC }; }, 80);
check('overload gone: back to 1', r.final === 1 && r.steps.some(([, sc]) => sc < 1), { ...r, settled });
// REN-16: 1080p, +20 ms to the floor; once it goes the driver keeps the GPU ≈ 58 % busy, so every lower
// scale reads ≈ 9.7 ms — over fastMs (8.5), so no window could count by the median alone
r = run((t, s) => {
  const st = stages(s, t < 20 ? 20 : 0, 1.44);
  return { stages: st, clock: t < 20 ? 1 : dvfs(st, { busy: 0.58, deepest: 2.6 }), interval: t < 20 ? gpuBound(st) : VSYNC };
}, 70);
{
  const back = r.windows.filter((w) => w.t >= 21 && w.s < 1 && w.med > 0);
  const upAt = r.steps.filter(([t, sc]) => t >= 20 && sc > 0.7).map(([t]) => t);
  const lowest = Math.min(...r.steps.filter(([t]) => t < 20).map(([, sc]) => sc));
  check('deep downclock after an overload (1080p, +20 ms to 0.7, then ≈ 9.7 ms at every scale): back to 1 within 45 s by the projection (REN-16)',
    lowest === 0.7 && r.final === 1 && upAt.length === 3 && upAt[2] - 20 <= 45 && back.length > 20 && back.every((w) => w.med > 8.5),
    { ...r, lowest, upAt, climbMedians: [Math.min(...back.map((w) => w.med)), Math.max(...back.map((w) => w.med))] });
}
// an overload the floor cannot absorb (1080p + 30 ms: ≈ 25 ms a frame at 0.7, late and busy): at the floor there
// is no step to take, so nothing is settled — no new window, no cleared samples or counts every 3 s — and the
// slow count runs on
r = run((t, s) => { const st = stages(s, 30, 1.44); return { stages: st, clock: 1, interval: gpuBound(st) }; }, 30, { width: 1920, height: 1080 });
{
  const atFloor = r.windows.filter((w) => w.s === 0.7 && w.after === 0.7);
  const slowMax = Math.max(...atFloor.map((w) => w.slow));
  check('an overload the floor cannot absorb (1080p + 30 ms, ≈ 25 ms a frame at 0.7): it holds still there — never settled, the slow count runs on',
    r.final === 0.7 && r.steps.length === 3 && r.frameMs > 18.4 && atFloor.length > 30 && slowMax >= atFloor.length - 3, { ...r, floorWindows: atFloor.length, slowMax });
}
r = run((t, s) => ({ stages: stages(s, 12, 1.44), clock: 1, interval: gpuBound(stages(s, 12, 1.44)) }), 60, { scale0: 0.8 });
check('the projection never climbs into an overload (1080p + 12 ms at 0.8: 15.9 ms, projecting 20.1): stays at 0.8', r.final === 0.8 && !r.steps.length, r);
// at 0.9 the next step projects to 12.97 ms (under slowMs); at 1 it reads 12.8 ms with the frames on time
r = run((t, s) => ({ stages: stages(s, 7.6), clock: 1, interval: gpuBound(stages(s, 7.6)) }), 60, { scale0: 0.9 });
check('a climb to the projection\'s edge (+7.6 ms from 0.9): one step to 1 and no step back — no ping-pong', r.final === 1 && r.steps.length === 1, r);
// just over the bar: +8.6 ms projects to 13.98 ms from 0.9 — over slowMs, so no window counts
r = run((t, s) => ({ stages: stages(s, 8.6), clock: 1, interval: gpuBound(stages(s, 8.6)) }), 60, { scale0: 0.9 });
check('just over the projection\'s bar (+8.6 ms from 0.9, projecting 13.98 > slowMs): stays at 0.9', r.final === 0.9 && !r.steps.length, r);
// the bar at 0.9 itself, 13.5 / (1 / 0.9)² = 10.935 ms: a median of 10.88 ms projects 13.43 (it climbs), one of
// 10.965 ms 13.54 (it stays) — the latter under 11 ms, so it stays only while fastMs is 8.5 (a fastMs of 11
// would count it as it is)
/** @param {number} at09 the reading at 0.9 (per pixel elsewhere) @returns {(t: number, s: number) => Frame} */
const flat = (at09) => (t, s) => ({ stages: { scene: (at09 * s * s) / 0.81 }, clock: 1, spike: 0, interval: VSYNC });
r = run(flat(10.88), 60, { scale0: 0.9 });
const under09 = r;
r = run(flat(10.965), 60, { scale0: 0.9 });
check('the bar at 0.9 (10.935 ms): a median of 10.88 ms (projecting 13.43) climbs to 1 and stays, one of 10.965 ms (projecting 13.54, under 11) stays at 0.9',
  under09.final === 1 && under09.steps.length === 1 && r.final === 0.9 && !r.steps.length,
  { under: { final: under09.final, steps: under09.steps, median: under09.median }, over: { final: r.final, steps: r.steps, median: r.median } });
// a load that comes back every 6 s (+10 ms for 4 s, then 2 s without, from 0.9: 12.5 ms projecting 15.4, the
// frames on time): the counted windows never reach 20 in a row, so it holds 0.9 and never climbs into it
r = run((t, s) => ({ stages: stages(s, t % 6 < 4 ? 10 : 0), clock: 1, interval: VSYNC }), 90, { scale0: 0.9 });
check('a load back every 6 s (+10 ms for 4 s of 6, from 0.9, projecting 15.4 ms): never 20 counted windows in a row — holds 0.9, no climb into it',
  r.final === 0.9 && !r.steps.length && Math.max(...r.windows.map((w) => w.fast)) < 20, { final: r.final, steps: r.steps, fastMax: Math.max(...r.windows.map((w) => w.fast)) });
r = run((t, s) => { const st = stages(s, 20); return { stages: st, clock: 1, interval: gpuBound(st), dtScale: 0.1 }; }, 30);
check('a story\'s slow motion (game dt × 0.1): the windows still run in real time', r.final < 1 && r.steps[0][0] < 4.5, r);
// a 30 Hz display whose GPU fills the interval: 32 ms at 1 (share 0.97) steps; at 0.9 its 26.2 ms leave a
// fifth of the 33.3 ms idle (share 0.79): it stays there, the frames at the display's 30 Hz
r = run((t, s) => { const st = stages(s, 26.8); return { stages: st, clock: 1, interval: gpuBound(st, 1000 / 30) }; }, 30);
check('a 30 Hz display with the GPU at 32 ms (busy 0.97): one step, to 0.9, where the GPU leaves a fifth of the interval idle', r.final === 0.9 && r.steps.length === 1, r);

// ---- the gate's boundary: a late window counts only with its median at least busyShare of its interval ----
/** @param {number} share @returns {(t: number, s: number) => Frame} */
const busyAt = (share) => (t, s) => { const st = stages(s, 12); return { stages: st, clock: 1, spike: 0, interval: Math.max(VSYNC, sum(st) / share) }; };
r = run(busyAt(BUSY + 0.01), 20);
const over = r;
r = run(busyAt(BUSY - 0.01), 20);
check(`the gate's boundary (busyShare ${BUSY}): late slow windows at ${(BUSY + 0.01).toFixed(2)} of their interval step down, at ${(BUSY - 0.01).toFixed(2)} they do not`,
  over.final === 0.9 && over.steps.length === 1 && r.final === 1 && !r.steps.length, { over: { final: over.final, steps: over.steps, frameMs: over.frameMs }, under: { final: r.final, steps: r.steps, frameMs: r.frameMs } });
r = run(busyAt(0.86), 20);
check('the measured low end of a GPU overload\'s late windows (0.86 of the interval; 1 % of them read 0.85 or less) still steps', r.final === 0.9, r);
// slowMs is the down-step's own bar where the gate lets a median under 15.6 ms count: at the defaults a late
// window busy across 0.85 of its interval reads over 0.85 × lateMs ≈ 15.6 ms, so the gate decides there; a
// governor made with busyShare 0.7 (the gate's bar 12.8 ms) shows slowMs — late frames of 18.6 ms reading
// 13.4 ms keep scale 1, reading 13.62 ms they step once
/** @param {number} ms the reading at scale 1 @returns {(t: number, s: number) => Frame} */
const lateAt = (ms) => (t, s) => ({ stages: { scene: ms * s * s }, clock: 1, spike: 0, interval: 18.6 });
r = run(lateAt(13.4), 20, { gov: { busyShare: 0.7 } });
const under135 = r;
r = run(lateAt(13.62), 20, { gov: { busyShare: 0.7 } });
check('slowMs, the down-step\'s own bar (a governor made with busyShare 0.7, late frames of 18.6 ms): a median of 13.4 ms keeps scale 1, one of 13.62 ms steps once, to 0.9',
  under135.final === 1 && !under135.steps.length && r.final === 0.9 && r.steps.length === 1,
  { under: { final: under135.final, steps: under135.steps, median: under135.median }, over: { final: r.final, steps: r.steps, median: r.median } });
// one cheap frame every 1.5 s (every third window's minimum dips to ≈ 5.2 ms): the median of the five
// windows stays slow and busy, so the count runs on — the gate reads the median, not the last window
{
  let bucket = -1;
  r = run((t, s) => {
    const b = Math.floor(t / 1.5);
    const cheap = b !== bucket;
    bucket = b;
    const st = stages(s, cheap ? 0.03 : 20);
    return { stages: st, clock: 1, interval: cheap ? VSYNC : gpuBound(st) };
  }, 20);
  check('an overload with one cheap frame every third window (its minimum 5.2 ms): the median decides, the count runs on — steps down', r.steps.length >= 1 && r.steps[0][1] === 0.9 && r.steps[0][0] < 4.5, r);
}
// a run of windows without timer data mid-run (4 windows: the timer disjoint, the timings off a moment): each
// reads gpuMs 0, adds no sample and neither counts nor resets — under +20 ms the first step comes exactly 4
// windows late, at the 10th window instead of the 6th (zeros taken as samples would pull the median to 0)
r = run((t, s, k, w) => { const st = stages(s, 20); return { stages: w >= 3 && w < 7 ? {} : st, clock: 1, interval: gpuBound(st) }; }, 12);
{
  const before = r.windows[2], gap = r.windows.slice(3, 7), per = windowsPerStep(r.windows);
  check('a run of windows without timer data mid-run (4 windows under +20 ms): each reads gpuMs 0 and leaves the median and the count as they were — the first step at the 10th window, 4 late',
    !!before && before.slow === 1 && gap.length === 4 && gap.every((w) => w.gpu === 0 && w.med === before.med && w.slow === before.slow) && per[0] === 10,
    { before, gap, windowsPerStep: per, steps: r.steps });
}

// ---- persistence: a slow median for 2 s with late frames, never a shorter burst ----
// (the burst's work lands in the scene stage, so a window that holds some of its frames reads its cheap
// ones; a stage drawn only in some frames would count its own minimum over those)
/** @param {number} from @param {number} to @returns {(t: number, s: number) => Frame} */
const burst = (from, to) => (t, s) => {
  const on = t >= from && t < to;
  const st = stages(s);
  if (on) st.scene += 40 * s * s;
  return { stages: st, clock: 1, interval: on ? gpuBound(st) : VSYNC };
};
r = run(burst(10, 10.5), 30);
check('one window of a burst (+40 ms for 0.5 s): no trend, stays at 1', r.final === 1 && !r.steps.length, r);
r = run(burst(10, 12.5), 30);
check('a 2.5 s burst (4 slow windows: 3 slow medians with late frames): stays at 1', r.final === 1 && !r.steps.length, r);
r = run(burst(10, 13.5), 30);
check('a 3.5 s burst: one step down once 4 slow medians had late frames (≈ 3.3 s after it began)', r.steps.length >= 1 && r.steps[0][1] === 0.9 && r.steps[0][0] >= 12.5 && r.steps[0][0] < 13.8 && r.steps.filter(([, sc]) => sc < 0.9).length === 0, r);

// ---- late frames the GPU is not busy across: no step ----
r = run((t, s) => { const st = stages(s); return { stages: st, clock: 1.8, interval: 25 }; }, 60);
check('CPU-bound outside the GPU\'s queries (25 ms frames, the reading quiet at 9.4 ms): stays at 1', r.final === 1 && !r.steps.length, r);
// the driver lowers the mostly idle GPU's clock until it reads 14.5 ms (Emberfall at 1080p measured 14.6 ms
// with 27 ms frames, share 0.54): a median over slowMs with late frames, but the GPU idle half the interval
r = run((t, s) => { const st = stages(s, 0, 1.44); return { stages: st, clock: 2, interval: 27.1 }; }, 60, { width: 1920, height: 1080 });
check('CPU-bound outside the GPU\'s queries at 1080p, the driver\'s deep downclock (the reading 14.5 ms over slowMs, 27.1 ms frames, busy 0.53): stays at 1 — the busy share ended this case of REN-17', r.final === 1 && !r.steps.length && r.median > 13.5 && r.frameMs > 18.4, r);
r = run((t, s) => { const st = stages(s); return { stages: st, clock: 1, spike: 0.6, interval: 33.3 }; }, 60);
check('another app holds the GPU (30 fps, our GPU time small): stays at 1', r.final === 1 && !r.steps.length, r);
// REN-18: a 30 Hz cadence on a quiet GPU — every window late; the driver's downclock lifts the reading
// over slowMs (15.7 ms at 1600 × 900, 18.3 ms at 1080p: busy 0.47 / 0.55 of the 33.3 ms)
r = run((t, s) => { const st = stages(s); return { stages: st, clock: dvfs(st, { interval: 1000 / 30, deepest: 3 }), interval: 1000 / 30 }; }, 45);
const hz30 = r;
r = run((t, s) => { const st = stages(s, 0, 1.44); return { stages: st, clock: dvfs(st, { interval: 1000 / 30, deepest: 2.6 }), interval: 1000 / 30 }; }, 45, { width: 1920, height: 1080 });
check('a 30 Hz cadence on a quiet GPU whose downclock lifts the reading over slowMs (15.7 ms at 1600 × 900, 18.3 ms at 1080p): stays at 1 (REN-18)',
  hz30.final === 1 && !hz30.steps.length && hz30.median > 13.5 && r.final === 1 && !r.steps.length && r.median > 13.5, { hz30_1600: { final: hz30.final, median: hz30.median, frameMs: hz30.frameMs }, hz30_1080: { final: r.final, median: r.median, frameMs: r.frameMs } });

// ---- a hand-back starts afresh ----
const overload = (/** @type {number} */ t, /** @type {number} */ s) => { const st = stages(s, 20); return { stages: st, clock: 1, interval: gpuBound(st) }; };
for (const flag of ['manual', 'enabled']) {
  // under an overload: 3 slow medians counted, then the dynamic scale paused for 10 s and handed back
  r = run(overload, 30, { script: (t, g) => { if (t >= 2.6 && t < 12.6) g[flag] = flag === 'manual'; else g[flag] = flag !== 'manual'; } });
  const first = r.steps.length ? r.steps[0][0] : null;
  check(`${flag} paused at 2.6 s and handed back at 12.6 s under an overload: no step while paused, the first ≥ 3 s after`, first !== null && first >= 15.6 && first < 17, r);
}
// paused on light frames, handed back into +40 ms in the scene stage: the window held through the pause
// (whose cheap frames would hold every stage's minimum down) is discarded
r = run((t, s) => { const st = stages(s); if (t >= 10) st.scene += 40 * s * s; return { stages: st, clock: 1, interval: t >= 10 ? gpuBound(st) : VSYNC }; }, 14, { script: (t, g) => { g.manual = t < 10; } });
{
  const after = r.windows.filter((w) => w.t >= 10);
  check('a hand-back discards the window held through the pause: its first window reads only frames after it', after.length > 0 && after[0].gpu > 40 && after[0].t >= 10.45, { ...r, firstAfter: after[0] });
}
// paused mid-window under an overload (25 ms frames, 3 slow medians counted), handed back onto 60 fps: the
// update that takes it back finds the window's timer and frames, the counts, the samples and the PostFX
// window cleared, and the first window it closes holds only frames after it
{
  /** @type {any} */
  let at = null;
  r = run((t, s) => { const on = t < 2.8; const st = stages(s, on ? 20 : 0); return { stages: st, clock: 1, interval: on ? gpuBound(st) : VSYNC }; }, 12, {
    script: (t, g) => { g.manual = t >= 2.8 && t < 6.3; },
    probe: (t, g, takes) => { if (!at && t >= 6.3) at = { t, timer: g._timer * 1000, frames: g._frames, slow: g._slow, fast: g._fast, samples: g._samples.length, cooldown: g._cooldown, takes }; },
  });
  const first = r.windows.find((w) => w.t >= 6.3);
  const ok = at && Math.abs(at.timer - VSYNC) < 1e-6 && at.frames === 1 && at.slow === 0 && at.fast === 0 && at.samples === 0 && at.takes === 1 && Math.abs(at.cooldown - (3 - VSYNC / 1000)) < 1e-6
    && first && first.t - at.t >= 0.48 && Math.abs(first.frameMs - VSYNC) < 0.01;
  check('a hand-back mid-window resets the window\'s timer and frames, the counts, the samples and the PostFX window: its first window holds only the 60 fps frames after it', !!ok,
    { handBack: at && { ...at, t: +at.t.toFixed(3), timer: +at.timer.toFixed(3), cooldown: +at.cooldown.toFixed(4) }, firstAfter: first, steps: r.steps });
}
// the debug panel's slider sets off-grid scales (0.5–1 by 0.05): handed back, the governor steps from there —
// down to the floor and never under it, up to 1 and never over it, its projection taking the step to 1 (not
// past it) at 0.95
r = run((t, s) => { const st = stages(s, 30, 1.44); return { stages: st, clock: 1, interval: gpuBound(st) }; }, 12, { scale0: 0.75, width: 1920, height: 1080, script: (t, g) => { g.manual = t < 1; } });
const offDown = r;
r = run((t, s) => { const st = stages(s); return { stages: st, clock: dvfs(st), interval: VSYNC }; }, 70, { scale0: 0.55, script: (t, g) => { g.manual = t < 1; } });
const offUp = r;
r = run((t, s) => ({ stages: { scene: (11.6 * s * s) / (0.95 * 0.95) }, clock: 1, spike: 0, interval: VSYNC }), 20, { scale0: 0.95, script: (t, g) => { g.manual = t < 1; } });
check('off-grid scales handed back (the slider\'s 0.05 steps): 0.75 under 1080p + 30 ms steps to the floor 0.7, never under it; 0.55 on a quiet GPU climbs 0.65 / 0.75 / 0.85 / 0.95 / 1, never over it; 0.95 reading 11.6 ms (its step to 1 projecting 12.85) climbs to 1',
  offDown.final === 0.7 && offDown.steps.length === 1 && offUp.final === 1 && offUp.steps.map(([, sc]) => sc).join() === '0.65,0.75,0.85,0.95,1' && r.final === 1 && r.steps.length === 1,
  { down: offDown.steps, up: offUp.steps, at095: { final: r.final, steps: r.steps, median: r.median } });

// ---- the climb: exactly 20 counted windows a step ----
r = run((t, s) => { const st = stages(s); return { stages: st, clock: dvfs(st), interval: VSYNC }; }, 40, { scale0: 0.7 });
{
  const gaps = r.steps.map(([t], i) => +(t - (i ? r.steps[i - 1][0] : 0)).toFixed(2));
  // the windows each step took: 2 refilling the samples (no decision) and 20 counted
  const per = windowsPerStep(r.windows);
  const lastCount = r.windows.map((w, i) => (w.after !== w.s ? r.windows[i - 1]?.fast : null)).filter((c) => c !== null);
  check('from the floor on a quiet GPU: 0.7 → 1 in three steps of 22 windows each (2 refilling the samples, then the 20th counted window steps: ≈ 11 s)',
    r.final === 1 && r.steps.length === 3 && per.length === 3 && per.every((n) => n === 22) && lastCount.every((c) => c === 19) && gaps.every((d) => d >= 10.9 && d < 11.6), { ...r, gaps, windowsPerStep: per, countBeforeStep: lastCount });
}
// a climb whose every sixth window carries a +10 ms burst filling the whole window (a heavy moment, read at the
// full clock: over the projection's bar at 0.7–0.9, where a +6 ms one still projects under it): the median of
// 5 never holds two, so the count runs on — counted by the last window alone, every burst would restart it
r = run((t, s, k, w) => { const st = stages(s); if (w % 6 === 5) st.scene += 10; return { stages: st, clock: dvfs(st), interval: VSYNC }; }, 40, { scale0: 0.7 });
{
  const per = windowsPerStep(r.windows);
  check('a climb with a +10 ms burst in every sixth window (from 0.7 on a quiet GPU): the median decides — 0.7 → 1 in three steps of 22 windows each, as without them',
    r.final === 1 && r.steps.length === 3 && per.length === 3 && per.every((n) => n === 22), { final: r.final, steps: r.steps, windowsPerStep: per });
}
// the samples sort as numbers: windows cycling 9.3 / 10.1 / 9.7 / 11.6 / 10.4 ms at 0.9 have a median of 10.1 ms
// (projecting 12.47: it climbs); sorted as strings ('10.1' < '9.3') the middle one would be 11.6
{
  const cycle = [9.3, 10.1, 9.7, 11.6, 10.4];
  r = run((t, s, k, w) => ({ stages: { scene: (cycle[w % 5] * s * s) / 0.81 }, clock: 1, spike: 0, interval: VSYNC }), 30, { scale0: 0.9 });
  const per = windowsPerStep(r.windows);
  check('a median straddling 10 ms (windows cycling 9.3 / 10.1 / 9.7 / 11.6 / 10.4 ms at 0.9: the median 10.1, projecting 12.47): one step to 1 after 22 windows — the samples sort as numbers',
    r.final === 1 && r.steps.length === 1 && per[0] === 22, { final: r.final, steps: r.steps, windowsPerStep: per });
}
// fastMs counts a window alone where the projection's bar falls under it, below ≈ 0.38 (8.5 × ((s + 0.1) / s)²
// over 13.5; a script's scale — the slider stops at 0.5): from 0.3 a reading of 8 ms (projecting 14.2 at 0.4)
// climbs to 0.4, where its 14.2 ms neither count nor step; one of 9 ms (over fastMs, projecting 16) holds 0.3
/** @param {number} ms the reading at 0.3 (per pixel elsewhere) @returns {(t: number, s: number) => Frame} */
const at03 = (ms) => (t, s) => ({ stages: { scene: (ms * s * s) / 0.09 }, clock: 1, spike: 0, interval: VSYNC });
r = run(at03(8), 30, { scale0: 0.3 });
const fast8 = r;
r = run(at03(9), 30, { scale0: 0.3 });
check('fastMs alone (a script\'s 0.3, where the projection\'s bar is 7.6 ms): a reading of 8 ms (under fastMs, projecting 14.2) steps once, to 0.4, where it holds; one of 9 ms (over it, projecting 16) stays at 0.3',
  fast8.final === 0.4 && fast8.steps.length === 1 && r.final === 0.3 && !r.steps.length, { at8: { final: fast8.final, steps: fast8.steps, median: fast8.median }, at9: { final: r.final, steps: r.steps, median: r.median } });

// ---- known limitations, pinned as they behave today ----
r = run((t, s) => ({ stages: stages(s), floor: { scene: 25 }, clock: 1, interval: 27.8 }), 30);
check('known limitation (KNOWN_ISSUES REN-17): a 25 ms CPU wait inside the scene\'s query in every frame reads as GPU time, busy share and all (0.97): steps to the floor for nothing — pinned', r.final === 0.7, r);
// presentation held to whole vsyncs: the GPU's 17.2 ms (+12 ms at 1600 × 900) shown every 33.3 ms reads
// 0.52 of the interval; Emberfall at 1080p + 20 ms once read 23 ms in 33.3 ms frames at 0.8 (0.69)
/** @param {Record<string, number>} st */
const held = (st) => Math.ceil((sum(st) + 0.3) / VSYNC) * VSYNC;
r = run((t, s) => { const st = stages(s, 12); return { stages: st, clock: 1, interval: held(st) }; }, 30);
const held12 = r;
r = run((t, s) => { const st = stages(s, 20, 1.44); return { stages: st, clock: 1, interval: s <= 0.8 + 1e-3 ? held(st) : gpuBound(st) }; }, 30, { width: 1920, height: 1080 });
check('known limitation (KNOWN_ISSUES REN-20): a GPU-bound frame the display holds for a whole extra vsync reads under busyShare and keeps its scale (+12 ms shown at 30 fps stays at 1; 1080p + 20 ms held at 0.8, 23.3 ms in 33.3 ms, stays at 0.8) — pinned',
  held12.final === 1 && !held12.steps.length && held12.frameMs > 33 && r.final === 0.8 && r.frameMs > 33, { at1600: { final: held12.final, median: held12.median, frameMs: held12.frameMs }, at1080: { final: r.final, steps: r.steps, median: r.median, frameMs: r.frameMs } });
r = run((t, s, k) => { const st = stages(s, k % 2 ? 30 : 0.03); return { stages: st, clock: 1, interval: gpuBound(st) }; }, 30);
check('known limitation (KNOWN_ISSUES REN-19): +30 ms on every other frame hides under the window\'s minimum: stays at 1 with late frames — pinned', r.final === 1 && !r.steps.length && r.frameMs > 18.4, r);

// ---- the unchanged parts ----
r = run(overload, 30, { setup: (g) => { g.manual = true; } });
check('manual (the debug panel\'s slider): never steps', r.final === 1 && !r.steps.length, r);
r = run(overload, 30, { setup: (g) => { g.enabled = false; } });
check('disabled: never steps', r.final === 1 && !r.steps.length, r);
r = run(overload, 30, { timings: false });
check('no timer query extension: never steps', r.final === 1 && !r.steps.length, r);
r = run((t, s) => ({ stages: stages(s), clock: 1, interval: VSYNC }), 2, { width: 2560, height: 1440 });
check('pixel budget: a 2560 × 1440 window caps the pixel ratio at √(2.1 MP / its pixels)', r.maxPixelRatio === +Math.sqrt(2.1e6 / (2560 * 1440)).toFixed(4) && r.resizes === 1, r);

console.log(checks.every(Boolean) ? `all ${checks.length} passed` : 'FAILED');
process.exit(checks.every(Boolean) ? 0 : 1);
