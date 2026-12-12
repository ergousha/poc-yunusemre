/**
 * Vanquish music QA helpers (importing this module changes nothing; every hook is installed by a call):
 *
 * 1. The compare mode of sandbox/vq_audio.html (`?old=<dir>`, script sandbox/vq_audio.compare.json):
 *    `loadAudioCopy(dir)` imports a full copy of src/engine/audio taken at another commit — its own
 *    AudioSystem, VanquishAudio and vanquish/ modules, so the old scores play through the old
 *    instruments —, `installTrace` / `traceBegin` / `traceEnd` hash every WebAudio call a render
 *    makes (the identity proof: two codes that make the same calls render the same graph), and
 *    `diffChannels` compares samples (Chrome's offline renders of one graph are not reproducible
 *    to 1e-6: the same code drifts up to 2.5e-4 between runs, so an identity proof compares the
 *    best of K old / new pairs against the same code's own drift).
 *
 *    Making the old copy, from the project root (Git Bash; tar ships with Windows 10 too):
 *
 *      mkdir -p .check/vq_old/<sha>
 *      git archive <sha> src/engine/audio | tar -x -C .check/vq_old/<sha>
 *      cp -r src/engine/utils .check/vq_old/<sha>/src/engine/
 *
 *    The copy's `../utils/` (and vanquish/'s `../../utils/`) imports then resolve to a copy of the
 *    real src/engine/utils/ (math.js, own.js: pure functions, no state) — the same code as the real
 *    modules, without editing the copy. Open it with the copy's audio folder relative to the page:
 *
 *      npm run check -- --page=sandbox/vq_audio.html "--query=old=../.check/vq_old/<sha>/src/engine/audio" \
 *        --out=<name> --fps=0 --wait=500 --script=sandbox/vq_audio.compare.json
 *
 *    (`&diff=1` for the identity proof). Any commit works: 5f1528d (before the split: one
 *    VanquishAudio.js), 8eae8ff (the split) and later.
 *
 * 2. The in-game music watch of the Vanquish campaign's scripts (sandbox/vanquish.{opening,siege,
 *    boss,festival,journey}.json, sandbox/fix_director.travel.json): `armMusicWatch()`, the first
 *    step, at the page's load (the audio started by the first request, as the title screen would),
 *    records every `startMusic` request and when its track's instance starts playing (`watchMusic`),
 *    and `musicReport(label)`, a later step, reports and asserts — so a script can assert
 *    that the track named by each `music` line plays within 0.5 s of the line (dread ≤ 0.2 s on the
 *    opening), that no note was skipped for a missing render (`vqRenders.music.missed`), that the
 *    rendered music resident is no more than the sets of the tracks kept (`vqRenders.music.retained`),
 *    playing or released within their grace (`keptBound`: each track's `tracks[t].bytes`, the keys
 *    they share counted once) and that no music render held the main thread 8 ms or more outside a
 *    level load (`mainReport`: the renders' slow blocks and the long tasks — PerformanceObserver
 *    'longtask' — against the loads: navigation start → `__luminati.loadMs`, every
 *    `Game.swapLevel`; a long task outside a load is the renders' only where it overlaps one of
 *    their blocks). Without VanquishAudio.js's `musicKeys` the latency, the kept sets and the
 *    blocks are only reported (`strict: false`); `missed` is asserted always.
 *
 * 3. The lazy chunk (sandbox/vq_lazy.json): `lazyCheck(label)` on a level without Vanquish's music
 *    — Emberfall, The Ferryman's Lantern, Cinderwatch Pass — asserts that nothing of Vanquish's
 *    audio was fetched, with the level's and the combat tracks primed, kept and played:
 *
 *      npm run check -- --page=game.html --query=autostart=1 --out=<name> --fps=0 --wait=0 --strict \
 *        --script=sandbox/vq_lazy.json
 *
 * The in-game scripts import this module by its root path (`import('/sandbox/vq_compare.js')`), so
 * they run without `--base`.
 */

// ---------------------------------------------------------------------------------------------
// 1. The compare mode
// ---------------------------------------------------------------------------------------------

/**
 * Import the AudioSystem module of an audio folder copy (`dir`: relative to the page, or absolute).
 * @param {string} dir the folder holding the copy's AudioSystem.js
 * @returns {Promise<any>} its module namespace (AudioSystem, MUSIC_TRACKS …)
 */
export async function loadAudioCopy(dir) {
  const url = new URL(`${dir.replace(/\/$/, '')}/AudioSystem.js`, location.href).href;
  return import(/* @vite-ignore */ url);
}

/**
 * @typedef {{ ctx: BaseAudioContext, ids: WeakMap<object, string>, n: number, h: number, count: number }} Trace
 */
/** @type {Trace|null} the trace being recorded (one context at a time) */
let TRACE = null;
let traceInstalled = false;
const BUF_HASH = new WeakMap();

const fnvWords = (h, f32) => {
  const u = new Uint32Array(f32.buffer, f32.byteOffset, f32.length);
  for (let i = 0; i < u.length; i++) {
    h ^= u[i];
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};
const hashF32 = (f) => fnvWords(0x811c9dc5, f).toString(16);

/** An AudioBuffer's samples as a short id (cached per buffer). */
function hashBuffer(b) {
  let h = BUF_HASH.get(b);
  if (h === undefined) {
    let x = 0x811c9dc5;
    for (let c = 0; c < b.numberOfChannels; c++) x = fnvWords(x, b.getChannelData(c));
    h = `${b.numberOfChannels}x${b.length}@${b.sampleRate}:${(x >>> 0).toString(16)}`;
    BUF_HASH.set(b, h);
  }
  return h;
}

function tok(x) {
  if (x === undefined) return 'u';
  if (x === null) return 'n';
  if (typeof x === 'number' || typeof x === 'boolean' || typeof x === 'string') return String(x);
  if (TRACE.ids.has(x)) return TRACE.ids.get(x);
  if (x instanceof AudioBuffer) return `buf:${hashBuffer(x)}`;
  if (x instanceof Float32Array) return `f32:${x.length}:${hashF32(x)}`;
  if (Array.isArray(x)) return `[${x.map(tok).join(',')}]`;
  if (typeof x === 'object' && x.constructor === Object) return JSON.stringify(x);
  return `?${Object.prototype.toString.call(x)}`;
}

function rec(s) {
  let h = TRACE.h;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  TRACE.h = Math.imul(h ^ 0x3b, 0x01000193) >>> 0;
  TRACE.count++;
}

const TRACE_PARAMS = ['gain', 'frequency', 'detune', 'Q', 'pan', 'playbackRate', 'offset', 'delayTime', 'threshold', 'knee', 'ratio', 'attack', 'release'];
const TRACE_MAKERS = ['createGain', 'createOscillator', 'createBiquadFilter', 'createBufferSource', 'createStereoPanner', 'createConvolver',
  'createDynamicsCompressor', 'createWaveShaper', 'createChannelMerger', 'createChannelSplitter', 'createDelay', 'createConstantSource',
  'createPeriodicWave', 'createBuffer', 'createIIRFilter'];

/**
 * Patch the WebAudio prototypes once so `traceBegin(ctx)` … `traceEnd()` record every call on that
 * context's nodes: node creation (with its arguments), connect / disconnect, AudioParam values and
 * automation, start / stop, types, buffers and curves (by a hash of their samples). Calls on other
 * contexts are not recorded. Graphs built with node constructors (`new GainNode(ctx)`) are not
 * traced — the audio code uses the context's factory methods.
 */
export function installTrace() {
  if (traceInstalled) return;
  traceInstalled = true;
  const proto = /** @type {any} */ (BaseAudioContext.prototype);
  for (const name of TRACE_MAKERS) {
    const orig = proto[name];
    if (!orig) continue;
    proto[name] = function (...args) {
      const r = orig.apply(this, args);
      if (TRACE && this === TRACE.ctx) {
        const id = `${name.slice(6)}#${TRACE.n++}`;
        rec(`${id}=${name}(${args.map(tok).join(',')})`);
        // (a buffer is recorded by its samples where it is used: it is filled after its creation)
        if (name !== 'createBuffer') {
          TRACE.ids.set(r, id);
          for (const p of TRACE_PARAMS) if (r[p] instanceof AudioParam) TRACE.ids.set(r[p], `${id}.${p}`);
        }
      }
      return r;
    };
  }
  const wrap = (p, name) => {
    if (!Object.hasOwn(p, name)) return;
    const orig = p[name];
    p[name] = function (...args) {
      if (TRACE && TRACE.ids.has(this)) rec(`${TRACE.ids.get(this)}.${name}(${args.map(tok).join(',')})`);
      return orig.apply(this, args);
    };
  };
  const wrapSet = (p, prop) => {
    const d = Object.getOwnPropertyDescriptor(p, prop);
    if (!d?.set) return;
    Object.defineProperty(p, prop, {
      ...d,
      set(v) {
        if (TRACE && TRACE.ids.has(this)) rec(`${TRACE.ids.get(this)}.${prop}=${tok(v)}`);
        d.set.call(this, v);
      },
    });
  };
  wrap(AudioNode.prototype, 'connect');
  wrap(AudioNode.prototype, 'disconnect');
  for (const m of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime', 'setValueCurveAtTime',
    'cancelScheduledValues', 'cancelAndHoldAtTime']) wrap(AudioParam.prototype, m);
  wrap(AudioScheduledSourceNode.prototype, 'start');
  wrap(AudioScheduledSourceNode.prototype, 'stop');
  wrap(AudioBufferSourceNode.prototype, 'start');
  wrap(OscillatorNode.prototype, 'setPeriodicWave');
  wrapSet(AudioParam.prototype, 'value');
  wrapSet(AudioParam.prototype, 'automationRate');
  for (const p of ['channelCount', 'channelCountMode', 'channelInterpretation']) wrapSet(AudioNode.prototype, p);
  wrapSet(OscillatorNode.prototype, 'type');
  wrapSet(BiquadFilterNode.prototype, 'type');
  for (const p of ['buffer', 'loop', 'loopStart', 'loopEnd']) wrapSet(AudioBufferSourceNode.prototype, p);
  wrapSet(ConvolverNode.prototype, 'buffer');
  wrapSet(ConvolverNode.prototype, 'normalize');
  wrapSet(WaveShaperNode.prototype, 'curve');
  wrapSet(WaveShaperNode.prototype, 'oversample');
}

/** Start recording the calls on `ctx` (`installTrace` first). */
export function traceBegin(ctx) {
  TRACE = { ctx, ids: new WeakMap(), n: 0, h: 0x811c9dc5, count: 0 };
}

/** Pause the recording (the trace in progress stays and can be resumed with `traceResume`). */
export function tracePause() {
  const t = TRACE;
  TRACE = null;
  return t;
}

/** Resume a paused trace. @param {Trace|null} t */
export function traceResume(t) {
  TRACE = t;
}

/**
 * Stop recording: the calls made as `count:hash` (FNV-1a over every call's text).
 * @param {Trace|null} [t] a paused trace (else the one in progress)
 * @returns {string}
 */
export function traceEnd(t = TRACE) {
  TRACE = null;
  return t ? `${t.count}:${t.h.toString(16).padStart(8, '0')}` : 'none';
}

/**
 * The largest |Δ| between two renders (channel arrays), their peak and the non-finite samples
 * (Infinity when the lengths differ).
 * @param {Float32Array[]} x @param {Float32Array[]} y
 */
export function diffChannels(x, y) {
  let d = 0;
  let peak = 0;
  let bad = 0;
  if (x.length !== y.length) return { maxDiff: Infinity, peak: NaN, nonFinite: -1 };
  for (let c = 0; c < x.length; c++) {
    if (x[c].length !== y[c].length) return { maxDiff: Infinity, peak: NaN, nonFinite: -1 };
    for (let i = 0; i < x[c].length; i++) {
      const a = x[c][i];
      const b = y[c][i];
      if (!Number.isFinite(a) || !Number.isFinite(b)) bad++;
      d = Math.max(d, Math.abs(a - b));
      peak = Math.max(peak, Math.abs(a));
    }
  }
  return { maxDiff: d, peak, nonFinite: bad };
}

// ---------------------------------------------------------------------------------------------
// 2. The in-game music watch
// ---------------------------------------------------------------------------------------------

/** The score tracks (AudioSystem SCORE_SECTIONS' keys): the only ones with rendered music. */
const SCORE_TRACKS = ['dread', 'siege', 'ascent', 'dragon', 'festival', 'triumph'];
/** A `music` line's track plays within this (s) of the line … */
const LATENCY = 0.5;
/** … dread on the opening within this. */
const LATENCY_OPENING = 0.2;
/** The music renders' longest main-thread block outside a level load (ms; DESIGN §1: < 8 ms). */
const BLOCK_MS = 8;
/**
 * A track's set stays resident this long after it was last kept or played (ms): MusicRenders.js
 * GRACE_MS (10 s: a buffer used this recently is never freed) and a sweep's latency.
 */
const KEPT_GRACE_MS = 12000;

// ---------------------------------------------------------------------------------------------
// The main-thread record (armMusicWatch starts it): the long tasks (PerformanceObserver 'longtask'),
// the level loads (navigation start → `__luminati.loadMs`, every `Game.swapLevel`), the music
// renders' slow blocks (`vqRenders.music.slow`: the renders list each block over 6 ms with its
// length; read every POLL_MS, so a block's window is known to within that) and, for the kept-bytes
// bound, when each score track was last kept (`vqRenders.music.retained`) or played.
// ---------------------------------------------------------------------------------------------

const POLL_MS = 10;
/**
 * @typedef {{ start: number, end: number, what: string }} Span a stretch of time (performance.now ms)
 * @typedef {{ label: string, ms: number, start: number, end: number, early?: boolean, capped?: boolean }} RenderBlock
 */
const MAIN = {
  started: false,
  /** @type {any} the game's AudioSystem (the first one that primes, keeps or starts music) */
  audio: null,
  /** @type {{ start: number, dur: number }[]} */
  longTasks: [],
  longTaskApi: true,
  /** @type {Span[]} the level loads after the first (swapLevel) */
  swaps: [],
  /** @type {RenderBlock[]} */
  blocks: [],
  seenSlow: 0,
  lastMax: 0,
  maxAt: 0,
  firstPoll: true,
  watchAt: 0,
  /** @type {Map<string, number>} score track → when it was last kept by an owner or played (ms) */
  lastKept: new Map(),
};

/** The length a slow-block label ends with ('… 7.6 ms'), NaN when it names none. @param {string} label */
const blockMsOf = (label) => {
  const all = [...String(label).matchAll(/(\d+(?:\.\d+)?) ?ms\b/g)];
  return all.length ? Number(all[all.length - 1][1]) : NaN;
};

/** The first level's load (navigation start → `__luminati.loadMs`; open while it loads). @returns {Span} */
function firstLoad() {
  const ms = /** @type {any} */ (globalThis).__luminati?.loadMs;
  return { start: 0, end: Number.isFinite(ms) ? ms : Infinity, what: 'load' };
}

/** Every level load so far (the first, then each swapLevel; one still going ends now). @returns {Span[]} */
function loads() {
  return [firstLoad(), ...MAIN.swaps.map((s) => ({ ...s, end: Number.isFinite(s.end) ? s.end : performance.now() }))];
}

/** @param {{ start: number, end: number }} a @param {{ start: number, end: number }} b */
const overlaps = (a, b) => a.start <= b.end && b.start <= a.end;

function pollMain() {
  const a = MAIN.audio ?? /** @type {any} */ (globalThis).__game?.audio;
  if (!a) return;
  const music = a.vqRenders?.music;
  if (!music) return;
  const now = performance.now();
  const slow = Array.isArray(music.slow) ? music.slow : [];
  // (blocks listed before the first poll: their time is unknown — before the record started)
  for (let i = MAIN.seenSlow; i < slow.length; i++) {
    const ms = blockMsOf(slow[i]);
    MAIN.blocks.push(MAIN.firstPoll
      ? { label: slow[i], ms, start: 0, end: now, early: true }
      : { label: slow[i], ms, start: now - (Number.isFinite(ms) ? ms : 0) - POLL_MS, end: now });
  }
  MAIN.seenSlow = slow.length;
  // (a longer block than any before that the list does not name — it holds at most 12 —: some time
  // since the longest grew last; the statistics take a render's longest block when the render ends)
  const max = Number(music.maxBlockMs) || 0;
  if (max > MAIN.lastMax + 1e-6) {
    if (max > 6 && !MAIN.blocks.some((b) => Math.abs(b.ms - max) < 0.06)) {
      MAIN.blocks.push({ label: `(the longest block, ${slow.length} listed)`, ms: max, start: MAIN.maxAt, end: now, capped: true });
    }
    MAIN.lastMax = max;
    MAIN.maxAt = now;
  }
  MAIN.firstPoll = false;
  // what is kept and played now
  const live = a._music && !a._music.stopping ? a._music.track : null;
  if (live) MAIN.lastKept.set(live, now);
  for (const tracks of Object.values(music.retained ?? {})) for (const t of /** @type {string[]} */ (tracks)) MAIN.lastKept.set(t, now);
}

/**
 * Start the main-thread record (once a page): the long-task observer (buffered: the tasks before it
 * too), `Game.swapLevel` timed, the poll. `audio`: the game's AudioSystem when known.
 * @param {any} [audio]
 */
async function startMain(audio = null) {
  if (audio && !MAIN.audio) MAIN.audio = audio;
  if (MAIN.started) return;
  MAIN.started = true;
  MAIN.watchAt = performance.now();
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) MAIN.longTasks.push({ start: e.startTime, dur: e.duration });
    }).observe({ type: 'longtask', buffered: true });
  } catch {
    MAIN.longTaskApi = false;
  }
  try {
    const { Game } = await import('../src/game/Game.js');
    const P = /** @type {any} */ (Game.prototype);
    if (!P.__vqSwapTimed) {
      P.__vqSwapTimed = true;
      const swap = P.swapLevel;
      P.swapLevel = function (...args) {
        /** @type {Span} */
        const span = { start: performance.now(), end: Infinity, what: 'swapLevel' };
        MAIN.swaps.push(span);
        const done = () => { span.end = performance.now(); };
        const r = swap.apply(this, args);
        Promise.resolve(r).then(done, done);
        return r;
      };
    }
  } catch (err) {
    console.error('[vq music] could not time Game.swapLevel:', err);
  }
  setInterval(pollMain, POLL_MS);
  pollMain();
}

/**
 * The main thread against the music renders: every long task (in a level load or not; one outside
 * the loads that overlaps a render's slow block is the renders'), every render block over 6 ms (in
 * a load or not), and the gate: the renders' longest block outside the loads below BLOCK_MS, no
 * long task of theirs outside a load.
 */
function mainReport() {
  pollMain();
  const L = loads();
  const inLoad = (x) => L.some((l) => overlaps(x, l));
  // (a block listed before the record started: in the first load if that was still going on then)
  const blockInLoad = (b) => (b.early ? MAIN.watchAt <= firstLoad().end : inLoad(b));
  const blocks = MAIN.blocks.map((b) => ({ ...b, inLoad: blockInLoad(b) }));
  const outside = blocks.filter((b) => !b.inLoad);
  const tasks = MAIN.longTasks.map((t) => {
    const span = { start: t.start, end: t.start + t.dur };
    const load = inLoad(span);
    return { start: Math.round(t.start), dur: Math.round(t.dur), inLoad: load, render: !load && outside.some((b) => overlaps(span, b)) };
  });
  const renderTasks = tasks.filter((t) => t.render);
  const maxOutside = Math.max(0, ...outside.map((b) => (Number.isFinite(b.ms) ? b.ms : Infinity)), ...renderTasks.map((t) => t.dur));
  const inside = blocks.filter((b) => b.inLoad);
  return {
    ok: maxOutside < BLOCK_MS,
    maxBlockOutsideLoadMs: +maxOutside.toFixed(1),
    loads: L.map((l) => ({ what: l.what, start: Math.round(l.start), end: Number.isFinite(l.end) ? Math.round(l.end) : null })),
    blocks: {
      inLoad: inside.length, inLoadLongestMs: Math.max(0, ...inside.map((b) => b.ms || 0)),
      outside: outside.map((b) => ({ label: b.label, at: Math.round(b.end), ...(b.early ? { early: true } : {}) })),
    },
    longTasks: {
      api: MAIN.longTaskApi, count: tasks.length, inLoad: tasks.filter((t) => t.inLoad).length, totalMs: tasks.reduce((s, t) => s + t.dur, 0),
      longestMs: Math.max(0, ...tasks.map((t) => t.dur)), renders: renderTasks.length, outside: tasks.filter((t) => !t.inLoad).slice(0, 12),
    },
  };
}

/** The sample bytes of a music render key, from its recipe (MusicRenders.js `jobOf`: channels × samples × 4, after its `post`). */
async function keyBytes() {
  const MR = await import('../src/engine/audio/vanquish/MusicRenders.js');
  const cache = new Map();
  return (key) => {
    if (cache.has(key)) return cache.get(key);
    const job = MR.jobOf(key);
    let bytes = NaN;
    if (job) {
      const sr = job.sr ?? 24000;
      const n = Math.ceil(job.len * sr);
      /** @type {Float32Array[]} */
      let chans = Array.from({ length: job.stereo && !job.synth ? 2 : 1 }, () => new Float32Array(n));
      if (job.post) {
        const r = job.post(chans, sr);
        chans = Array.isArray(r) ? r : r.chans;
      }
      bytes = chans.length * chans[0].length * 4;
    }
    cache.set(key, bytes);
    return bytes;
  };
}

/**
 * The rendered music the lane may hold now (bytes): the sets of the tracks an owner keeps
 * (`vqRenders.music.retained`), the playing track's and those kept or played in the last
 * KEPT_GRACE_MS (a released set is freed after its grace) — each track's bytes
 * (`vqRenders.music.tracks[t].bytes`), a key two of them share counted once (its bytes from its
 * recipe). `mismatch`: a fully primed track whose bytes are not its keys' recipes' (the model is off).
 * @param {any} audio @param {any} music `vqRenders.music` @param {any} mod VanquishAudio.js
 */
async function keptBound(audio, music, mod) {
  const now = performance.now();
  const tracks = new Set();
  for (const list of Object.values(music.retained ?? {})) for (const t of /** @type {string[]} */ (list)) tracks.add(t);
  const live = audio._music && !audio._music.stopping ? audio._music.track : null;
  if (live && SCORE_TRACKS.includes(live)) tracks.add(live);
  for (const [t, at] of MAIN.lastKept) if (now - at <= KEPT_GRACE_MS) tracks.add(t);
  const bytesOf = await keyBytes();
  const count = new Map();
  const mismatch = [];
  let sum = 0;
  for (const t of tracks) {
    const info = music.tracks?.[t];
    if (!info) continue; // (kept but never primed: nothing of it resident)
    const keys = mod.musicKeys(t) ?? [];
    const recipe = keys.reduce((s, k) => s + bytesOf(k), 0);
    sum += info.bytes;
    if (info.ok && info.bytes !== recipe) mismatch.push(`${t} ${info.bytes} ≠ ${recipe}`);
    for (const k of keys) count.set(k, (count.get(k) ?? 0) + 1);
  }
  let shared = 0;
  for (const [k, n] of count) if (n > 1) shared += (n - 1) * bytesOf(k);
  return { bound: sum - shared, tracks: [...tracks], sum, shared, mismatch };
}

/**
 * Where a `startMusic` call came from (by the caller's module in the stack: the dev server serves
 * the sources under their names).
 */
function callerOf() {
  const s = new Error().stack ?? '';
  if (/StoryRunner/.test(s)) return 'story';
  if (/CombatMusic/.test(s)) return 'combat';
  if (/CampaignRuntime/.test(s)) return 'campaign';
  if (/_build|unlock/.test(s)) return 'unlock';
  return 'game';
}

/**
 * @typedef {{ track: string, from: string, at: number, ready: boolean, done: boolean, latency?: number,
 *   superseded?: string, deferred?: boolean, opening?: boolean }} MusicRequest
 */

/**
 * Watch an AudioSystem's music (once per AudioSystem: the game keeps one for the whole session, so
 * the watch survives travels). Every `startMusic` call is a request; it is answered when an
 * instance of its track plays (`_music`, not stopping), superseded by a request for another track
 * or a `stopMusic` before that, or deferred when the audio was not running yet (the latency then
 * counts from the unlock's own restart of the wanted track, a request of its own). `unlock`: a
 * request first starts the audio (the title screen's dismissal would have).
 * @param {any} audio `window.__game.audio`
 * @param {{ opening?: boolean, unlock?: boolean, startMusic?: Function, stopMusic?: Function }} [opts]
 *   `opening`: the first dread request with the audio running is the opening's (≤ 0.2 s);
 *   `startMusic` / `stopMusic`: the methods to wrap (the AudioSystem's own, by default)
 */
export function watchMusic(audio, { opening = false, unlock = false, startMusic = audio.startMusic, stopMusic = audio.stopMusic } = {}) {
  if (audio.__vqWatch) return audio.__vqWatch;
  startMain(audio);
  const t0 = performance.now();
  const now = () => (performance.now() - t0) / 1000;
  /** @type {MusicRequest[]} */
  const requests = [];
  const poll = () => {
    const m = audio._music;
    if (!m || m.stopping) return;
    for (const r of requests) {
      if (r.done || r.track !== m.track) continue;
      r.done = true;
      r.latency = +(now() - r.at).toFixed(3);
    }
  };
  const close = (why) => {
    for (const r of requests) {
      if (r.done) continue;
      r.done = true;
      r.superseded = why;
    }
  };
  audio.startMusic = function (o = {}) {
    if (unlock && !this.ctx && !this._disposed) this.unlock();
    const track = o?.track ?? this._musicTrackWanted;
    for (const r of requests) {
      if (!r.done && r.track !== track) {
        r.done = true;
        r.superseded = track;
      }
    }
    // (without a context nothing can start: the unlock restarts the wanted track — a request of
    // its own; a context still resuming does not hold the start up)
    const ready = !!this.ctx && !this._disposed;
    /** @type {MusicRequest} */
    const r = { track, from: callerOf(), at: now(), ready, done: false };
    if (!ready) r.deferred = true;
    if (opening && ready && track === 'dread' && !requests.some((x) => x.opening)) r.opening = true;
    requests.push(r);
    const out = startMusic.call(this, o);
    poll();
    return out;
  };
  audio.stopMusic = function (o) {
    close('stop');
    return stopMusic.call(this, o);
  };
  const timer = setInterval(poll, 10);
  const watch = {
    requests,
    /** Stop watching (the methods are restored). */
    stop() {
      clearInterval(timer);
      delete audio.startMusic;
      delete audio.stopMusic;
      delete audio.__vqWatch;
    },
    /**
     * Where the music stands, with the assertions failed (`failed`; console errors and page errors
     * too when `assert` is true): no note skipped for a missing render; once the rendered music has
     * landed (`strict`), every request with the audio running answered within 0.5 s (the opening's
     * dread within 0.2 s; a deferred request by the unlock's restart instead) and the music kept at
     * most two track sets plus the next level's.
     * @param {{ assert?: boolean, label?: string }} [o]
     */
    async report({ assert = true, label = 'music' } = {}) {
      poll();
      const mod = await audio._vqModule?.().catch(() => null);
      const strict = typeof mod?.musicKeys === 'function';
      const music = audio.vqRenders?.music ?? null;
      const failed = [];
      const notes = [];
      if (!music) failed.push('no vqRenders.music');
      else if (music.missed !== 0) failed.push(`${music.missed} notes skipped for a missing render (vqRenders.music.missed)`);
      // latency: a story `music` line (or the unlock's restart of the track a line asked for before
      // the audio ran) is held to the limit; the level's own music and CombatMusic's are reported
      for (const r of requests) {
        if (!SCORE_TRACKS.includes(r.track) || r.superseded || r.deferred) continue;
        const limit = r.opening ? LATENCY_OPENING : LATENCY;
        const late = !r.done ? now() - r.at > limit : r.latency > limit;
        if (!late) continue;
        const msg = `${r.track} (${r.from}${r.opening ? ', the opening' : ''}) ${r.done ? `played ${r.latency} s` : `not playing ${(now() - r.at).toFixed(2)} s`} after its request (limit ${limit} s)`;
        (strict && (r.from === 'story' || r.from === 'unlock' || r.opening) ? failed : notes).push(msg);
      }
      // the rendered music kept: the sets kept, playing or released within their grace (keptBound)
      let kept = null;
      if (music && strict) {
        kept = await keptBound(audio, music, mod);
        if (music.bytes > kept.bound) failed.push(`rendered music kept ${(music.bytes / 1048576).toFixed(2)} MB > ${(kept.bound / 1048576).toFixed(2)} MB (the sets of ${kept.tracks.join(', ') || 'no track'}: kept, playing or within their grace)`);
        if (kept.mismatch.length) notes.push(`a track's bytes are not its keys' recipes' (the kept-bytes model): ${kept.mismatch.join('; ')}`);
      }
      // the main thread: the renders' blocks outside the level loads, the long tasks
      const main = mainReport();
      if (!main.ok) (strict ? failed : notes).push(`a music render held the main thread ${main.maxBlockOutsideLoadMs} ms outside a level load (limit < ${BLOCK_MS} ms): ${JSON.stringify(main.blocks.outside.slice(0, 6))}${main.longTasks.renders ? ` · long tasks over its blocks: ${main.longTasks.renders}` : ''}`);
      const out = {
        label, strict, failed, notes,
        missed: music?.missed ?? null, waitMs: music?.waitMs ?? null, bytes: music?.bytes ?? null,
        boundBytes: kept?.bound ?? null, kept: kept ? { tracks: kept.tracks, sumBytes: kept.sum, sharedBytes: kept.shared } : null,
        primed: music?.primed ?? null, maxBlockMs: music?.maxBlockMs ?? null, slow: music?.slow ?? null, main,
        requests: requests.map((r) => ({ track: r.track, from: r.from, at: +r.at.toFixed(2), latency: r.latency ?? null, ...(r.superseded ? { superseded: r.superseded } : {}), ...(r.deferred ? { deferred: true } : {}), ...(r.opening ? { opening: true } : {}), ...(r.done ? {} : { open: true }) })),
      };
      if (assert && failed.length) {
        const text = `[vq music] ${label}: ${failed.join('; ')}`;
        console.error(text);
        setTimeout(() => { throw new Error(text); });
      }
      return out;
    },
  };
  audio.__vqWatch = watch;
  return watch;
}

/**
 * Arm the music watch before the game asks for any music — the first step of a script, at the
 * page's load, before the level is built and its opening runs: the AudioSystem class's
 * `startMusic` installs the watch on the first instance that calls it (the game's), and every
 * request starts the audio first, as the title screen's dismissal would have (a run with
 * `autostart` has no gesture before its first key press, and a track asked for before the audio
 * runs cannot be timed). If the game's AudioSystem exists already, it is watched and unlocked at once.
 * It also starts the main-thread record (`startMain`: long tasks, level loads, the renders' slow
 * blocks), on the AudioSystem that first primes, keeps or starts music.
 * @param {{ opening?: boolean }} [o] `opening`: the first dread request is the opening's line (≤ 0.2 s)
 */
export async function armMusicWatch({ opening = false } = {}) {
  const { AudioSystem } = await import('../src/engine/audio/AudioSystem.js');
  const P = /** @type {any} */ (AudioSystem.prototype);
  if (!P.__vqArmed) {
    P.__vqArmed = true;
    const startMusic = P.startMusic;
    const stopMusic = P.stopMusic;
    P.__vqOrig = { startMusic, stopMusic };
    P.startMusic = function (o) {
      if (!this._offline) startMain(this);
      if (!this.__vqWatch && !this._offline) watchMusic(this, { opening, unlock: true, startMusic, stopMusic });
      return this.__vqWatch ? this.startMusic(o) : startMusic.call(this, o);
    };
    for (const name of ['primeMusic', 'retainMusic']) {
      const f = P[name];
      P[name] = function (...args) {
        if (!this._offline) startMain(this);
        return f.apply(this, args);
      };
    }
  }
  const audio = /** @type {any} */ (globalThis).__game?.audio;
  await startMain(audio ?? null);
  if (audio && !audio.__vqWatch) {
    watchMusic(audio, { opening, unlock: true, ...P.__vqOrig });
    await audio.unlock();
  }
  return { armed: true, game: !!audio, track: audio?.musicTrack ?? null, playing: audio?._music?.track ?? null };
}

/**
 * The watch's report (see `watchMusic`); assertions fail the run (console error + page error).
 * @param {string} [label]
 */
export async function musicReport(label = 'music') {
  const audio = /** @type {any} */ (globalThis).__game?.audio;
  if (!audio?.__vqWatch) {
    const text = `[vq music] ${label}: the music watch is not installed`;
    console.error(text);
    return { label, failed: [text] };
  }
  return audio.__vqWatch.report({ label });
}

// ---------------------------------------------------------------------------------------------
// 3. The lazy chunk (sandbox/vq_lazy.json): a level without Vanquish's music never fetches it
// ---------------------------------------------------------------------------------------------

/** A fetched resource of Vanquish's audio: VanquishAudio.js or a module under audio/vanquish/. */
const VQ_RESOURCE = /VanquishAudio|\/audio\/vanquish\//;

/**
 * On a level without Vanquish's music (Emberfall, a peaceful campaign, a combat level): with the
 * audio running, the level's tracks and the combat tracks primed, kept and played (`primeMusic`,
 * `retainMusic`, `startMusic`: none of them is a score track), no resource of Vanquish's audio was
 * fetched (the resource timings, the party_follow.js pattern), the AudioSystem never imported its
 * module (`musicReady('dread')` stays false, no VQ buffer) — else a console error and a page error.
 * @param {string} label
 */
export async function lazyCheck(label) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const before = performance.getEntriesByType('resource').length;
  performance.setResourceTimingBufferSize(100000);
  const t0 = performance.now();
  const W = /** @type {any} */ (globalThis);
  while (!(W.__luminati?.loadMs && W.__game?.audio) && performance.now() - t0 < 60000) await sleep(100);
  const a = W.__game?.audio;
  if (!a) throw new Error(`lazyCheck ${label}: no window.__game.audio`);
  await a.unlock();
  const prime = await Promise.all(['emberfall', 'battle', 'boss'].map((t) => a.primeMusic(t)));
  a.retainMusic('level', ['emberfall', 'battle', 'boss']);
  a.retainMusic('next', []);
  a.retainMusic('story', []);
  const was = a.musicTrack;
  a.startMusic({ track: 'battle', fade: 0.1 });
  await sleep(2000);
  a.startMusic({ track: 'boss', fade: 0.1 });
  await sleep(1000);
  if (was) a.startMusic({ track: was, fade: 0.1 });
  await sleep(1000);
  const all = performance.getEntriesByType('resource').map((e) => e.name);
  const hits = all.filter((n) => VQ_RESOURCE.test(n));
  const audioSeen = all.some((n) => /\/audio\/AudioSystem\.js/.test(n));
  const stats = a.vqRenders;
  const sfx = stats.sfx ?? stats;
  const r = {
    label, page: location.search, resources: all.length, bufferWasFull: before >= 250, audioSystemSeen: audioSeen, hits,
    primed: prime.every((p) => p.ok), dreadReady: a.musicReady('dread'), vqBuffers: sfx.buffers, playing: a._music?.track ?? null,
  };
  const bad = hits.length > 0 || r.dreadReady !== false || r.vqBuffers !== 0 || !r.primed || (!audioSeen && !r.bufferWasFull);
  if (bad) {
    const text = `[vq_lazy] ${label}: Vanquish's audio was fetched (or the check saw nothing) ${JSON.stringify(r)}`;
    console.error(text);
    setTimeout(() => { throw new Error(text); });
  }
  return r;
}

/**
 * Wait until the track `track` plays (an instance of it, not stopping) or `ms` pass.
 * @param {string} track @param {number} [ms]
 */
export async function untilPlaying(track, ms = 10000) {
  const t0 = performance.now();
  while (performance.now() - t0 < ms) {
    const m = /** @type {any} */ (globalThis).__game?.audio?._music;
    if (m && !m.stopping && m.track === track) return true;
    await new Promise((r) => setTimeout(r, 25));
  }
  return false;
}
