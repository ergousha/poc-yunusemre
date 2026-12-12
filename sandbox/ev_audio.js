/**
 * The Bells of Evermere's audio (docs/contracts/EVERMERE_CAMPAIGN.md §6.8): QA and listening page
 * (sandbox/ev_audio.html), modelled on sandbox/vq_audio.js. Headless Chrome has no speakers, so the
 * bells, the score, the sounds and the ambience are judged by numbers: every section of the nine
 * tracks (one full loop each), the 36 sounds and the three layers are rendered offline
 * (OfflineAudioContext, 44.1 kHz, the game's AudioSystem settings: master 0.6, music 0.5, sfx 0.85,
 * ambience 0.7, reverb 0.32) against the references rendered the same way — "Emberfall Evening",
 * the combat sounds of each role, the peaceful sounds, the existing layers — and measured:
 *   - per section: BS.1770 integrated loudness against the song (± 3 LU), true peak (≤ −1 dBTP),
 *     the share below 250 Hz and the centroid (dark / bright limits), the lead's clarity (the
 *     `lead` events and the rest as two stems: median ≥ 6 dB, 10th percentile ≥ 2 dB), the loudness
 *     through a 4th-order 200 Hz highpass (a small speaker: a fight not quieter there than the
 *     exploring section of its region − 1 LU), the voices / voice nodes / instance nodes alive at
 *     once (≤ 48 / 300 / 100) and every node accounted for, notes missed (0);
 *   - the renders: bytes a track keeps (≤ 16 MiB), a level's set (≤ 32 MiB), the longest main-thread
 *     block (< 8 ms), the bells' buffers ringing to ≤ −40 dB under their peak before their end fades;
 *   - the stop probe (`stopMusic({ fade: 0.3 })`, the reverb a unit impulse: nothing past the faders,
 *     ≤ −90 dB);
 *   - the flow: a region's track starting frozen or in its season with the thaw field, the switch
 *     at the next bar line, a section in a track's name ('hushedking.rest'), sections asked for
 *     before the pack arrives, CombatMusic on Evermere's soundtrack (the regional fight, the phases,
 *     the release, a soundtrack changed by the story), the AudioDirector's frozen year (`direct`);
 *   - per sound: started, ≤ 6 nodes a play, true peak ≤ −1 dBTP, its role's loudness window, its
 *     tail (≤ −60 dB dry; the great bells, which ring ≈ 20 s, ≤ −40 dB), < 40 Hz ≤ 20 %, 2–6 kHz ≤ the
 *     brightest peaceful sound + 3 dB;
 *   - the layers: they run, and stand within the existing layers' range + 3 LU;
 *   - this page fetched none of Vanquish's audio (VanquishAudio.js, vanquish/Scores.js).
 * `?only=cost` the timing gates alone (RTF per section ≤ 2.75 × Emberfall's, paced as in play; the
 * longest `_scheduleMusic` call ≤ 3 ms; best of 2) — run them with the machine to themselves;
 * `?only=music|sfx|amb` one part.
 *
 *   npm run check -- --page=sandbox/ev_audio.html --query= --out=<name> --fps=0 --wait=500 --strict --script=sandbox/ev_audio.json
 *
 * Also exported for sandbox/ev_lazy.json: `evLazyCheck(label)` — on a game page, what of the
 * campaigns' audio was fetched.
 *
 * window.__eva: { ready, results, play(name), stop() }
 */
import { AudioSystem, EV_MUSIC_TRACKS, EV_SFX_NAMES, EV_AMBIENCE_LAYERS, COMBAT_SFX_NAMES } from '../src/engine/audio/AudioSystem.js';
import { CombatMusic } from '../src/game/combat/CombatMusic.js';
import { AudioDirector } from '../src/game/AudioDirector.js';
import { thawField } from '../src/engine/world/ThawField.js';
import { globalUniforms } from '../src/engine/render/GlobalUniforms.js';

const SR = 44100;
const DB = (x) => 20 * Math.log10(Math.max(1e-12, x));
const PDB = (p) => 10 * Math.log10(Math.max(1e-24, p));
const LUFS = (p) => -0.691 + PDB(p);
const fmt = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : v === -Infinity ? '−∞' : '—');
const MB = 1024 * 1024;
const EV_URL = '../src/engine/audio/EvermereAudio.js';

const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const ONLY = Q.get('only');
const part = (name) => !ONLY || ONLY === name;
const PAR = ONLY === 'cost' ? 1 : 4;

/** The limits (vq_audio.js's, the same numbers). */
const LIMITS = {
  low250: { dark: 0.45, bright: 0.30 },
  centroid: { dark: 330, bright: 480 },
  clarity: { median: 6, p10: 2 },
  voices: 48, voiceNodes: 300, instanceNodes: 100,
  rtfOverEmberfall: 2.75, schedMs: 3,
  bytesPerTrack: 16 * MB, levelSet: 32 * MB, maxBlockMs: 8,
  stopLeakDb: -90, tailDb: -40, loudness: 3, smallSpeaker: 1,
};
/**
 * The somber or low sections (the dark limits — "dark is a register, not a missing midrange", audio.md
 * §6.5): the frozen sections, the climb, the fights, the King (his reconciliation's cello too), and
 * the warm low ones (hush B's flute, harvest A's tenor horn); the others the bright ones.
 */
const DARK = (key) => /frozen|rimeholt|hushfight|guardian|hushedking|hush B|harvest A/.test(key);
/** The fight sections and the exploring section of their region (the small-speaker comparison). */
const FIGHT_OF = {
  'hushfight hush': 'hush A', 'hushfight waking': 'waking frozen', 'hushfight tides': 'tides frozen', 'hushfight harvest': 'harvest frozen',
  'hushfight rimeholt': 'rimeholt A', 'guardian A': 'waking frozen', 'guardian B': 'tides frozen', 'guardian C': 'harvest frozen',
  'hushedking A': 'rimeholt A', 'hushedking B': 'rimeholt B', 'hushedking C': 'rimeholt B',
};
/** A level's tracks kept at once (`Game.primeLevelMusic`: explore, battle, boss). */
const LEVEL_SETS = {
  evermere: ['hush', 'hushfight'], blossomwood: ['waking', 'hushfight', 'guardian'], saltcombe: ['tides', 'hushfight', 'guardian'],
  amberfield: ['harvest', 'hushfight', 'guardian'], rimeholt: ['rimeholt', 'hushfight'], 'bell-court': ['rimeholt', 'hushfight', 'hushedking'],
  'evermere-spring': ['firstspring'],
};

/** The role of each sound and its loudness window (LU against the song: COMBAT.md §12.1; `quiet` this page's: a drip, a mark). */
const ROLE = {
  bellToll: 'big', bellTollBlack: 'big', hushToll: 'big', thawSweep: 'big', iceBreak: 'big', fallsBreak: 'big', gulletRoar: 'big', tentacleSlam: 'big',
  carillon: 'big', crownShatter: 'big', stagBellow: 'big',
  peal: 'action', tollBell: 'action', reap: 'action', windGust: 'action', frostBreath: 'action', shardSpit: 'action', hushSeal: 'action', cantorHush: 'action',
  hammerHit: 'feedback', hammerSlam: 'feedback',
  waysideChime: 'cue', iceCrack: 'cue', millStart: 'cue', wolfHowl: 'cue', crowCaw: 'cue', crowFlock: 'cue', tuningFork: 'cue', memoryChime: 'cue',
  gullCry: 'cue', braziersLit: 'cue', motif: 'cue', bellTollFar: 'cue', wolfSnarl: 'cue',
  drip: 'quiet', markPop: 'quiet',
};
const WINDOW = { feedback: [-10, 1], action: [-16, -3], cue: [-16, -2], big: [-8, 2.5], quiet: [-28, -8] };
/** The sounds that ring on for long by design (the great bells): their tail limit is the metals' (−40 dB). */
const LONG = new Set(['bellToll', 'bellTollBlack', 'hushToll', 'carillon', 'tollBell', 'tuningFork', 'memoryChime', 'waysideChime', 'motif', 'bellTollFar']);
const SFX_SECONDS = { motif: 6.5, bellTollFar: 13, stagBellow: 3, bellToll: 21, bellTollBlack: 21, hushToll: 11, thawSweep: 6.5, iceBreak: 4.5, fallsBreak: 5.5, gulletRoar: 5, carillon: 5, crownShatter: 5, tuningFork: 6, memoryChime: 6, waysideChime: 6, tollBell: 4, millStart: 4.5, wolfHowl: 4, crowFlock: 3.5 };
const NODE_BUDGET = 6;
const PEACEFUL_VOL = { step: 0.55, blip: 0.22, confirm: 0.7, cancel: 0.7, open: 0.45, close: 0.4, chime: 0.6, splash: 0.7 };
const REF_SFX = { big: ['bossRoar', 'slam', 'nova'], action: ['whirl', 'swingHeavy'], feedback: ['hit', 'crit'], cue: ['enemyAlert', 'batScreech'] };
const HARSH_OVER = 3;

// ---------------------------------------------------------------------------------------------
// Measurement (vq_audio.js's DSP)
// ---------------------------------------------------------------------------------------------

function rbj(type, f, q, sr = SR) {
  const w = (2 * Math.PI * f) / sr;
  const c = Math.cos(w);
  const al = Math.sin(w) / (2 * q);
  const a0 = 1 + al;
  const b = type === 'lowpass' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [(1 + c) / 2, -(1 + c), (1 + c) / 2];
  return [b[0] / a0, b[1] / a0, b[2] / a0, (-2 * c) / a0, (1 - al) / a0];
}
function kCoefs(sr = SR) {
  let K = Math.tan((Math.PI * 1681.974450955533) / sr);
  let Qk = 0.7071752369554196;
  const Vh = 10 ** (3.999843853973347 / 20);
  const Vb = Vh ** 0.4996667741545416;
  let a0 = 1 + K / Qk + K * K;
  const pre = [(Vh + (Vb * K) / Qk + K * K) / a0, (2 * (K * K - Vh)) / a0, (Vh - (Vb * K) / Qk + K * K) / a0, (2 * (K * K - 1)) / a0, (1 - K / Qk + K * K) / a0];
  K = Math.tan((Math.PI * 38.13547087602444) / sr);
  Qk = 0.5003270373238773;
  a0 = 1 + K / Qk + K * K;
  return [pre, [1, -2, 1, (2 * (K * K - 1)) / a0, (1 - K / Qk + K * K) / a0]];
}
const K_COEFS = kCoefs();
function biquad(x, [b0, b1, b2, a1, a2]) {
  const out = new Float32Array(x.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const x0 = x[i];
    const y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
    out[i] = y0;
  }
  return out;
}
const chain = (x, list) => list.reduce((acc, c) => biquad(acc, c), x);
function blocks(chs, win, hop) {
  const n = chs[0].length;
  const W = Math.round(win * SR);
  const H = Math.round(hop * SR);
  const cum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (const c of chs) s += c[i] * c[i];
    cum[i + 1] = cum[i] + s;
  }
  const out = [];
  for (let s = 0; s + W <= n; s += H) out.push((cum[s + W] - cum[s]) / W);
  if (!out.length) out.push(cum[n] / W);
  return out;
}
function gatedIntegrated(bl) {
  const abs = bl.filter((p) => LUFS(p) > -70);
  if (!abs.length) return -Infinity;
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  const rel = LUFS(mean(abs)) - 10;
  const g = abs.filter((p) => LUFS(p) > rel);
  return LUFS(mean(g.length ? g : abs));
}
const TP_TAPS = 12;
const TP_H = [1, 2, 3].map((p) => {
  const f = p / 4;
  const h = [];
  for (let k = -TP_TAPS + 1; k <= TP_TAPS; k++) {
    const d = k - f;
    const sinc = d === 0 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d);
    h.push(sinc * (0.5 + 0.5 * Math.cos((Math.PI * d) / TP_TAPS)));
  }
  return h;
});
function truePeak(x, samplePeak) {
  let tp = 0;
  const thr = samplePeak * 0.5;
  for (let i = TP_TAPS; i < x.length - TP_TAPS; i++) {
    const v = Math.abs(x[i]);
    if (v > tp) tp = v;
    if (v < thr && Math.abs(x[i + 1]) < thr) continue;
    for (const h of TP_H) {
      let y = 0;
      for (let k = 0; k < h.length; k++) y += x[i - TP_TAPS + 1 + k] * h[k];
      if (Math.abs(y) > tp) tp = Math.abs(y);
    }
  }
  return Math.max(tp, samplePeak);
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k;
        const b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci;
        const ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
        const t = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = t;
      }
    }
  }
}
const hann = (N) => new Float32Array(N).map((_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)));
const HANN_4096 = hann(4096);
const HANN_2048 = hann(2048);
function centroid(mono) {
  const N = 4096;
  const re = new Float32Array(N);
  const im = new Float32Array(N);
  let num = 0;
  let den = 0;
  for (let s = 0; s + N <= mono.length; s += N / 2) {
    for (let i = 0; i < N; i++) {
      re[i] = mono[s + i] * HANN_4096[i];
      im[i] = 0;
    }
    fft(re, im);
    for (let k = 1; k < N / 2; k++) {
      const p = re[k] * re[k] + im[k] * im[k];
      num += p * ((k * SR) / N);
      den += p;
    }
  }
  return den > 0 ? num / den : 0;
}
const LP40 = [rbj('lowpass', 40, 0.707), rbj('lowpass', 40, 0.707)];
const LP250 = [rbj('lowpass', 250, 0.707), rbj('lowpass', 250, 0.707)];
const HP200 = [rbj('highpass', 200, 0.5412), rbj('highpass', 200, 1.3066)];
const BP26 = [rbj('highpass', 2000, 0.707), rbj('highpass', 2000, 0.707), rbj('lowpass', 6000, 0.707), rbj('lowpass', 6000, 0.707)];

/** Measure a stereo render (`music`: the integrated loudness, and through a 200 Hz highpass). */
function measure(L, R, { music = false } = {}) {
  const n = L.length;
  const mono = new Float32Array(n);
  let peak = 0;
  let nan = 0;
  for (let i = 0; i < n; i++) {
    const l = L[i];
    const r = R[i];
    if (!Number.isFinite(l) || !Number.isFinite(r)) { nan++; continue; }
    mono[i] = (l + r) / 2;
    const a = Math.max(Math.abs(l), Math.abs(r));
    if (a > peak) peak = a;
  }
  const tp = Math.max(truePeak(L, peak), truePeak(R, peak));
  const kL = chain(L, K_COEFS);
  const kR = chain(R, K_COEFS);
  const mBlocks = blocks([kL, kR], 0.4, 0.1);
  let on = -1;
  let last = -1;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(mono[i]);
    if (on < 0 && a > peak * 1e-3) on = i;
    if (a > peak * 0.01) last = i;
  }
  if (on < 0) on = 0;
  if (last <= on) last = Math.min(n - 1, on + 1);
  const seg = mono.subarray(on, last + 1);
  const pow = (x) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return s; };
  const eAll = pow(seg) + 1e-30;
  let tail = 0;
  for (let i = Math.max(0, n - Math.round(0.05 * SR)); i < n; i++) tail = Math.max(tail, Math.abs(mono[i]));
  const out = {
    seconds: (last - on + 1) / SR, peakDb: DB(peak), tpDb: DB(tp), mMax: LUFS(Math.max(...mBlocks)),
    integrated: music ? gatedIntegrated(mBlocks) : null, centroid: centroid(seg),
    subShare: pow(chain(seg, LP40)) / eAll, lowShare: pow(chain(seg, LP250)) / eAll,
    harshDb: PDB(Math.max(...blocks([chain(seg, BP26)], 0.4, 0.1))), tailDb: DB(tail / (peak + 1e-12)), nan, hp200: null,
  };
  if (music) out.hp200 = gatedIntegrated(blocks([chain(chain(L, HP200), K_COEFS), chain(chain(R, HP200), K_COEFS)], 0.4, 0.1));
  return out;
}
const BAND_K0 = Math.ceil((200 * 2048) / SR);
const BAND_K1 = Math.floor((4000 * 2048) / SR);
function bandSpectrum(L, R, s, re, im, out) {
  out.fill(0);
  for (const ch of [L, R]) {
    for (let i = 0; i < 2048; i++) {
      re[i] = ch[s + i] * HANN_2048[i];
      im[i] = 0;
    }
    fft(re, im);
    for (let k = BAND_K0; k <= BAND_K1; k++) out[k - BAND_K0] += re[k] * re[k] + im[k] * im[k];
  }
  return out;
}
/** The lead's 200 Hz–4 kHz energy over the rest's, where the lead plays (vq_audio.js `clarityOf`). */
function clarityOf(lead, rest, frames = null) {
  const nb = BAND_K1 - BAND_K0 + 1;
  const re = new Float32Array(2048);
  const im = new Float32Array(2048);
  const pl = new Float64Array(nb);
  const pr = new Float64Array(nb);
  const el = [];
  const er = [];
  for (let s = 0; s + 2048 <= Math.min(lead.L.length, rest.L.length); s += 1024) {
    bandSpectrum(lead.L, lead.R, s, re, im, pl);
    bandSpectrum(rest.L, rest.R, s, re, im, pr);
    let a = 0;
    let b = 0;
    for (let k = 0; k < nb; k++) {
      a += pl[k];
      b += pr[k];
    }
    el.push(a);
    er.push(b);
  }
  const peak = Math.max(0, ...el);
  if (!(peak > 1e-12)) return null;
  const ratios = [];
  for (let i = 0; i < el.length; i++) {
    if (!(el[i] > peak * 1e-3)) continue;
    ratios.push(Math.min(60, PDB(el[i]) - PDB(er[i])));
    frames?.push([(i * 1024) / SR, ratios[ratios.length - 1], PDB(el[i] / peak)]);
  }
  const q = (list, p) => {
    const sorted = [...list].sort((x, y) => x - y);
    return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(p * (sorted.length - 1))))];
  };
  return { median: q(ratios, 0.5), p10: q(ratios, 0.1), frames: ratios.length };
}
function rmsDb(L, R, a, b) {
  let s = 0;
  const i0 = Math.floor(a * SR);
  const i1 = Math.min(L.length, Math.floor(b * SR));
  for (let i = i0; i < i1; i++) s += L[i] * L[i] + R[i] * R[i];
  return PDB(s / (2 * Math.max(1, i1 - i0)));
}

// ---------------------------------------------------------------------------------------------
// Offline renders
// ---------------------------------------------------------------------------------------------

/** Evermere's pack on an AudioSystem: asked for and awaited (AudioSystem's own import, `evPack`). */
async function evReady(a) {
  let m = a.evPack;
  for (let k = 0; !m && k < 400; k++) {
    await new Promise((r) => setTimeout(r, 5));
    m = a.evPack;
  }
  if (!m) throw new Error('ev_audio: the pack did not arrive');
  return /** @type {any} */ (m);
}

/** Render `seconds` offline with a fresh AudioSystem (the game's settings); `setup(a, off)` schedules what plays. */
async function render(seconds, setup, { opts = {}, before = null } = {}) {
  const off = new OfflineAudioContext(2, Math.ceil(SR * seconds), SR);
  const a = new AudioSystem({ context: off, volume: 0.6, ...opts });
  if (before) await before(a, off);
  await a.unlock();
  const extra = await setup(a, off);
  const t0 = performance.now();
  const buf = await off.startRendering();
  const renderMs = performance.now() - t0;
  a.dispose();
  return { L: buf.getChannelData(0), R: buf.getChannelData(1), extra, renderMs, seconds };
}
function preschedule(a, from, to, sched = null) {
  for (let now = from; now < to; now += 0.175) {
    a._voices = 0;
    const t = performance.now();
    a._scheduleMusic(now);
    if (sched) {
      const d = performance.now() - t;
      sched.calls++;
      if (d > sched.maxMs) sched.maxMs = d;
    }
  }
}
const musicStats = (a) => a.vqRenders?.music;

const PARAM_NAMES = ['gain', 'frequency', 'detune', 'Q', 'pan', 'playbackRate', 'offset', 'delayTime'];
/** Route a render's voices into a stem (vq_audio.js `routeVoices`): the voices of events `keep` refuses cut off. */
function routeVoices(a, keep) {
  const proto = AudioNode.prototype;
  const connect = proto.connect;
  const edges = [];
  /** @type {any} */ (proto).connect = function (dest, ...rest) {
    edges.push([this, dest, rest]);
    return connect.call(this, dest, ...rest);
  };
  const cleanup = a._cleanup;
  a._cleanup = function (src, nodes) {
    const m = a._music;
    const ev = m?.section?.events?.[m.cursor - 1];
    if (ev && !keep(ev)) {
      const set = new Set([src, ...nodes]);
      const params = new Set();
      for (const n of set) for (const p of PARAM_NAMES) if (n && n[p] instanceof AudioParam) params.add(n[p]);
      for (const [from, to, rest] of edges) {
        if (!set.has(from)) continue;
        if (to instanceof AudioParam ? params.has(to) : set.has(to)) continue;
        try { from.disconnect(to, ...rest); } catch { /* gone */ }
      }
      for (const n of set) {
        if (!(n instanceof AudioScheduledSourceNode)) continue;
        try { n.stop(0); } catch { /* not started */ }
      }
    }
    edges.length = 0;
    return cleanup.call(this, src, nodes);
  };
  return { restore() { proto.connect = connect; delete a._cleanup; } };
}

/** A section rendered alone (`keep`: a stem). The track primed first; its instance starts at once. */
async function renderSection(track, section, seconds, { keep = null, sched = null } = {}) {
  return render(seconds, async (a) => {
    await evReady(a);
    if (track !== 'emberfall') await a.primeMusic(track);
    const missed0 = musicStats(a).missed;
    a._musicTrackWanted = track;
    a._sectionWanted = section;
    const routing = keep ? routeVoices(a, keep) : null;
    try {
      a.startMusic({ track, fade: 0.05 });
      if (a._music?.track !== track) throw new Error(`renderSection: ${track} ${section ?? ''} did not start`);
      preschedule(a, 0, seconds, sched);
    } finally {
      routing?.restore();
    }
    return { missed: musicStats(a).missed - missed0 };
  });
}

/** The cost of a section in play over a loop and a half: voices alive at once, their nodes, the instance's (a census of what was made). */
async function costScan(track, sec) {
  const off = new OfflineAudioContext(2, SR, SR);
  let clock = 0;
  Object.defineProperty(off, 'currentTime', { get: () => clock, configurable: true });
  const a = new AudioSystem({ context: off, volume: 0.6 });
  await a.unlock();
  await evReady(a);
  await a.primeMusic(track);
  const created = new Set();
  const times = new Map();
  const o = /** @type {any} */ (off);
  for (const k of ['createGain', 'createOscillator', 'createBiquadFilter', 'createBufferSource', 'createStereoPanner', 'createConstantSource', 'createWaveShaper', 'createDelay']) {
    const f = o[k].bind(off);
    o[k] = (...args) => { const n = f(...args); created.add(n); return n; };
  }
  const S = /** @type {any} */ (AudioScheduledSourceNode.prototype);
  const startS = S.start;
  const stopS = S.stop;
  S.start = function (when = 0, ...rest) { if (this.context === off) times.set(this, { ...(times.get(this) ?? {}), t0: when }); return startS.call(this, when, ...rest); };
  S.stop = function (when = 0) { if (this.context === off) times.set(this, { ...(times.get(this) ?? {}), t1: when }); return stopS.call(this, when); };
  const voices = [];
  const cleanup = a._cleanup;
  a._cleanup = function (src, nodes) {
    if (src) voices.push(new Set([src, ...nodes]));
    return cleanup.call(this, src, nodes);
  };
  let inst = null;
  try {
    a._musicTrackWanted = track;
    a._sectionWanted = sec;
    a.startMusic({ track, fade: 0.05 });
    inst = a._music;
    const loop = (inst.section.lengthBeats * 60) / inst.bpm;
    for (let now = 0; now < loop * 1.5; now += 0.175) {
      clock = now;
      a._voices = 0;
      a._scheduleMusic(now);
    }
  } finally {
    S.start = startS;
    S.stop = stopS;
    delete a._cleanup;
  }
  const endOf = (n, t) => {
    let end = t.t1 ?? Infinity;
    if (n instanceof AudioBufferSourceNode && n.buffer && !n.loop) end = Math.min(end, t.t0 + n.buffer.duration / Math.max(1e-6, n.playbackRate.value));
    return end;
  };
  const marks = [];
  let endless = 0;
  for (const set of voices) {
    let t0 = Infinity;
    let t1 = -Infinity;
    for (const n of set) {
      if (!(n instanceof AudioScheduledSourceNode)) continue;
      const t = times.get(n);
      if (!t || t.t0 === undefined) continue;
      t0 = Math.min(t0, t.t0);
      t1 = Math.max(t1, endOf(n, t));
    }
    if (!Number.isFinite(t0)) continue;
    if (t1 === Infinity) endless++;
    marks.push([t0, 1, set.size], [t1, -1, set.size]);
  }
  marks.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  let alive = 0;
  let aliveNodes = 0;
  let peak = 0;
  let peakNodes = 0;
  for (const [, d, size] of marks) {
    alive += d;
    aliveNodes += d * size;
    peak = Math.max(peak, alive);
    peakNodes = Math.max(peakNodes, aliveNodes);
  }
  const instNodes = new Set([...(inst.nodes ?? []), ...(inst.sources ?? []), ...(inst.faders ?? [])].filter((n) => n instanceof AudioNode));
  const accounted = new Set(instNodes);
  for (const set of voices) for (const n of set) accounted.add(n);
  const unaccounted = [...created].filter((n) => !accounted.has(n)).length;
  a.dispose();
  return { voices: peak, voiceNodes: peakNodes, instanceNodes: instNodes.size, unaccounted, endless };
}

/** The stop probe: 6 s of a section, then `stopMusic({ fade: 0.3 })`, the reverb a unit impulse — what is left after (dB). */
async function stopProbe(track, sec) {
  const r = await render(10, async (a) => {
    await evReady(a);
    await a.primeMusic(track);
    a._musicTrackWanted = track;
    a._sectionWanted = sec;
    a.startMusic({ track, fade: 0.05 });
    preschedule(a, 0, 6);
    const off = /** @type {OfflineAudioContext} */ (a.ctx);
    off.suspend(6).then(() => { a.stopMusic({ fade: 0.3 }); off.resume(); });
  }, {
    before: (a, off) => {
      const mk = off.createConvolver.bind(off);
      off.createConvolver = () => { const c = mk(); c.normalize = false; return c; };
      a._makeImpulse = function () {
        const b = this.ctx.createBuffer(2, 1, this.ctx.sampleRate);
        b.getChannelData(0)[0] = 1;
        b.getChannelData(1)[0] = 1;
        return b;
      };
    },
  });
  return { leak: rmsDb(r.L, r.R, 6.35, 9.5) - rmsDb(r.L, r.R, 2, 6) };
}

/** A paced render for the RTF (vq_audio.js `renderPaced`): the scheduler run at every 40 ms suspend. */
async function renderPaced(track, sec, seconds, sched) {
  const off = new OfflineAudioContext(2, Math.ceil(SR * seconds), SR);
  const a = new AudioSystem({ context: off, volume: 0.6 });
  await a.unlock();
  await evReady(a);
  if (track !== 'emberfall') await a.primeMusic(track);
  a._musicTrackWanted = track;
  a._sectionWanted = sec;
  a.startMusic({ track, fade: 0.05 });
  let ms = 0;
  let from = 0;
  for (let T = 0.04; T < seconds - 1e-6; T += 0.04) {
    off.suspend(T).then(() => {
      ms += performance.now() - from;
      preschedule(a, T, T + 1e-6, sched);
      from = performance.now();
      off.resume();
    });
  }
  preschedule(a, 0, 1e-6, sched);
  from = performance.now();
  await off.startRendering();
  ms += performance.now() - from;
  a.dispose();
  return ms;
}

/** A sound at volume 1 (wet, and dry with the nodes one play creates counted). */
/**
 * The strongest pitch (Hz) of a channel over `n` samples from `start`, 100 Hz – 4 kHz (a Hann
 * window, the peak bin's parabola): a tuned sound's note.
 */
function peakHz(L, start, n = 8192) {
  const re = new Float32Array(n);
  const im = new Float32Array(n);
  for (let i = 0; i < n; i++) re[i] = (L[start + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
  fft(re, im);
  const p = (k) => re[k] * re[k] + im[k] * im[k];
  let best = 0;
  for (let k = Math.ceil((100 * n) / SR); k <= Math.floor((4000 * n) / SR); k++) if (p(k) > p(best)) best = k;
  const [a, b, c] = [p(best - 1), p(best), p(best + 1)].map((x) => Math.log(x + 1e-30));
  return ((best + (0.5 * (a - c)) / (a - 2 * b + c || 1)) * SR) / n;
}

async function renderSfx(name) {
  const secs = SFX_SECONDS[name] ?? 3;
  let nodes = 0;
  let started = false;
  const prime = async (a) => {
    const m = await evReady(a);
    await m.primeSfx([name, ...(m.EV_SOUNDS[name]?.deps ?? [])]);
  };
  const wet = await render(secs, async (a) => {
    await prime(a);
    a._voices = 0;
    started = a.playSfx(/** @type {any} */ (name), { delay: 0.05 });
  });
  const dry = await render(secs, async (a, off) => {
    a._combatOut(0, false);
    a._combatOut(0, true);
    await prime(a);
    let created = 0;
    for (const k of ['createGain', 'createOscillator', 'createBufferSource', 'createBiquadFilter', 'createStereoPanner', 'createConstantSource', 'createWaveShaper', 'createDelay', 'createConvolver']) {
      const orig = off[k].bind(off);
      off[k] = (...args) => { created++; return orig(...args); };
    }
    a._voices = 0;
    a.playSfx(/** @type {any} */ (name), { delay: 0.05 });
    nodes = created;
  }, { opts: { reverb: 0 } });
  return { wet, dry, nodes, started };
}
/** A reference sound (combat or peaceful) at a volume. */
async function renderRef(name, volume = 1) {
  return render(3, async (a) => { a._voices = 0; a.playSfx(/** @type {any} */ (name), { delay: 0.05, volume }); });
}
/** A layer at level 1 for 12 s (`params`: the pack's PARAMS). */
async function renderLayer(layer, params = null) {
  return render(12, async (a) => {
    const m = await evReady(a);
    await m.primeSfx();
    const keep = { ...m.PARAMS };
    if (params) Object.assign(m.PARAMS, params);
    a.setAmbience({ [layer]: 1 }, { fade: 0.1 });
    for (let now = 0; now < 12; now += 0.175) a._scheduleAmbience(now);
    Object.assign(m.PARAMS, keep);
    return a._layers[layer]?.nodes.length ?? 0;
  });
}

// ---------------------------------------------------------------------------------------------
// The flow: sections, frozen starts, CombatMusic, the director
// ---------------------------------------------------------------------------------------------

/** Sections asked for before the pack arrives (run first, before anything loads it). */
function sectionsBeforePack() {
  const a = new AudioSystem({ context: new OfflineAudioContext(2, SR, SR) });
  a._musicTrackWanted = 'hushedking';
  a.setMusicSection('rest');
  const wanted = a._sectionWanted;
  a._musicTrackWanted = 'emberfall';
  a._sectionWanted = null;
  a.setMusicSection('A');
  const songIgnores = a._sectionWanted === null;
  a.startMusic({ track: 'hushedking.rest', fade: 0.1 });
  const named = { track: a.musicTrack, wanted: a._sectionWanted };
  const ok = wanted === 'rest' && songIgnores && named.track === 'hushedking' && named.wanted === 'rest' && EV_MUSIC_TRACKS.length === 9;
  return { ok, wanted, songIgnores, named };
}

/**
 * Where a section's lead is least clear: its windows under `under` dB (time s, bar, the ratio, the
 * lead's level under its peak), for tuning (`__eva.clarityMap('hush', 'A')`).
 */
async function clarityMap(track, section, under = 2) {
  const m = await import(EV_URL);
  const sec = m.scoreTrack(track).sections[section];
  const seconds = Math.min(60, (sec.lengthBeats * 60) / sec.bpm + 1.5);
  const lead = await renderSection(track, section, seconds, { keep: (ev) => !!ev.lead });
  const rest = await renderSection(track, section, seconds, { keep: (ev) => !ev.lead });
  const frames = [];
  const c = clarityOf(lead, rest, frames);
  const bar = (60 / sec.bpm) * sec.bpb;
  const low = frames.filter((f) => f[1] < under).map(([t, r, l]) => [+t.toFixed(2), +(t / bar).toFixed(2), +r.toFixed(1), +l.toFixed(1)]);
  // (the lead against each part of the rest alone: which one masks it)
  const parts = {};
  for (const [name, keep] of Object.entries({
    harp: (ev) => !ev.lead && ev.kind === 'harp', bass: (ev) => !ev.lead && ev.sec === 'cb', strings: (ev) => !ev.lead && ev.kind === 'strings' && ev.sec !== 'cb',
    other: (ev) => !ev.lead && ev.kind !== 'harp' && ev.kind !== 'strings',
  })) {
    const r = await renderSection(track, section, seconds, { keep });
    parts[name] = clarityOf(lead, r);
  }
  return { clarity: c, n: frames.length, parts, low };
}

/**
 * A start waiting for its renders gives way to what is asked after it (the cold open's `music off` on
 * a new journey): a stop cancels it, a later track replaces it; and a stop is remembered
 * (`musicStopped`) until a start — the written silence the game's own start at the first gesture
 * leaves alone. Run first: nothing of the pack loaded yet, so the starts really wait.
 */
async function raceTest() {
  const a = new AudioSystem({ context: new OfflineAudioContext(2, SR, SR) });
  const out = {};
  out.stoppedAtFirst = a.musicStopped;
  a.stopMusic({ fade: 0.05 });
  out.stoppedBeforeUnlock = a.musicStopped;
  await a.unlock();
  // a start waiting for the pack and its renders, then the stop: nothing plays once they are here
  a.startMusic({ track: 'hush', fade: 0.05 });
  out.waiting = { track: a.musicTrack, stopped: a.musicStopped, instance: a._music?.track ?? null };
  a.stopMusic({ fade: 0.05 });
  await a.primeMusic('hush');
  await new Promise((r) => setTimeout(r, 0));
  out.afterStop = { track: a.musicTrack, instance: a._music?.track ?? null, stopped: a.musicStopped };
  // a start waiting for its renders, then another track (ready): the later one plays, and stays
  a.startMusic({ track: 'tides', fade: 0.05 });
  a.startMusic({ track: 'hush', fade: 0.05 });
  await a.primeMusic('tides');
  await new Promise((r) => setTimeout(r, 0));
  out.later = { track: a.musicTrack, instance: a._music?.track ?? null };
  a.dispose();
  const ok = !out.stoppedAtFirst && out.stoppedBeforeUnlock && out.waiting.track === 'hush' && out.waiting.instance === null && !out.waiting.stopped
    && out.afterStop.track === null && out.afterStop.instance === null && out.afterStop.stopped && out.later.track === 'hush' && out.later.instance === 'hush';
  return { ok, ...out };
}

/** A region's track starts where the level stands, moves at the next bar; a section in a name. */
async function flowTest() {
  const off = new OfflineAudioContext(2, SR, SR);
  let clock = 0;
  Object.defineProperty(off, 'currentTime', { get: () => clock, configurable: true });
  const a = new AudioSystem({ context: off });
  await a.unlock();
  await evReady(a);
  for (const t of ['waking', 'hushedking', 'hushfight', 'guardian', 'firstspring']) await a.primeMusic(t);
  const out = {};
  thawField.reset(true, true);
  a.startMusic({ track: 'waking', fade: 0.05 });
  out.frozenStart = a.musicSection;
  for (let now = 0; now < 2; now += 0.175) { clock = now; a._voices = 0; a._scheduleMusic(now); }
  const m = a._music;
  a.setMusicSection('A');
  const bpb = m.section.bpb;
  out.switchAt = m.switchAt;
  out.switchOnBar = m.switchAt % bpb === 0 && m.switchAt > m.lastBeat;
  const lag = (m.switchAt - m.lastBeat) * (60 / m.bpm);
  for (let now = 2; now < 2 + lag + 1; now += 0.175) { clock = now; a._voices = 0; a._scheduleMusic(now); }
  out.thawed = a.musicSection;
  out.lagS = +lag.toFixed(2);
  a.stopMusic({ fade: 0.05 });
  thawField.reset(true, false);
  a.startMusic({ track: 'firstspring', fade: 0.05 });
  out.thawedStart = a.musicSection;
  a.startMusic({ track: 'hushedking.rest', fade: 0.05 });
  out.named = { track: a.musicTrack, section: a.musicSection };
  // the King's track out of a fight starts in its reconciliation; the boss fight asks for phase A
  a.stopMusic({ fade: 0.05 });
  a._musicTrackWanted = 'waking'; // a fresh wish: no section carried over from the name above
  a.startMusic({ track: 'hushedking', fade: 0.05 });
  out.kingPlain = a.musicSection;
  a.stopMusic({ fade: 0.05 });
  a.startMusic({ track: 'hushedking', fade: 0.05, section: 'A' });
  out.kingFight = a.musicSection;
  a.dispose();
  const ok = out.frozenStart === 'frozen' && out.switchOnBar && out.thawed === 'A' && out.lagS <= (60 / 76) * 4 + 0.4
    && out.thawedStart === 'A' && out.named.track === 'hushedking' && out.named.section === 'rest' && out.kingPlain === 'rest' && out.kingFight === 'A';
  return { ok, ...out };
}

/** CombatMusic on Evermere's soundtrack: the regional fight, the guardians' phases, the release, a soundtrack the story changed. */
async function combatFlow() {
  const off = new OfflineAudioContext(2, SR, SR);
  const a = new AudioSystem({ context: off });
  await a.unlock();
  await evReady(a);
  for (const t of ['waking', 'hushfight', 'guardian', 'rimeholt', 'hushedking']) await a.primeMusic(t);
  thawField.reset(true, true);
  let env = { soundtrack: { explore: 'waking', battle: 'hushfight', boss: 'guardian' } };
  a.startMusic({ track: 'waking', fade: 0.05 });
  const cm = new CombatMusic(a, () => env);
  const step = (secs, engaged, boss) => { for (let t = 0; t < secs; t += 0.05) { cm.update(0.05, engaged, boss); a._voices = 0; } };
  const snap = () => ({ track: a.musicTrack, section: a.musicSection ?? a._sectionWanted });
  step(0.3, false, false);
  const s0 = snap();
  step(1.2, true, false);
  const s1 = snap();
  step(4.5, false, false);
  const s2 = snap();
  step(0.2, true, true);
  const s3 = snap();
  cm.setPhase(2);
  const s4 = a._sectionWanted;
  cm.setPhase(3);
  const s5 = a._sectionWanted;
  cm.victory();
  const s6 = snap();
  step(0.5, false, false);
  // the story changes the soundtrack (the court after the crown): the role's track follows
  env = { soundtrack: { explore: 'rimeholt', battle: 'hushfight', boss: 'hushedking' } };
  step(0.2, false, false);
  const s7 = snap();
  thawField.reset(false, false);
  a.dispose();
  const ok = s0.track === 'waking' && s0.section === 'frozen'
    && s1.track === 'hushfight' && s1.section === 'waking'
    && s2.track === 'waking'
    && s3.track === 'guardian' && s3.section === 'A' && s4 === 'B' && s5 === 'C'
    && s6.track === 'waking' && s7.track === 'rimeholt';
  return { ok, steps: { s0, s1, s2, s3, s4, s5, s6, s7 } };
}

/** The AudioDirector's frozen year (`direct`): a stub world and the thaw field driven by hand. */
async function directorTest() {
  const a = new AudioSystem({ context: new OfflineAudioContext(2, SR, SR) });
  const m = await evReady(a);
  const amb = [];
  a.setAmbience = (l) => amb.push({ ...l });
  const water = [];
  for (let i = 0; i < 10; i++) water.push({ i: 20 + i, j: 20 });
  const stub = {
    audio: a,
    lighting: /** @type {any} */ ({ nightFactor: 0, timeOfDay: 7.5 }),
    weather: /** @type {any} */ ({ factor: () => 0 }),
    tileMap: /** @type {any} */ ({ forEachTile: (fn) => { for (const w of water) fn(w.i, w.j, { water: true }); } }),
  };
  let env = { season: 'spring', frost: { until: 'bell-waking' } };
  const focus = { x: 22, y: 0, z: 22 };
  const d = new AudioDirector({ ...stub, focus, env: () => env });
  const at0 = thawField.at;
  const run = (n = 1) => { let L; for (let k = 0; k < n; k++) L = { ...d.compute({ x: 22, y: 0, z: 22 }) }; return L; };
  // frozen: no birds, the howl, the ice's bed by the iced water, the water silent
  thawField.reset(true, true);
  thawField.ice = 1;
  const frozen = run();
  // the front passing the camera (a band of the field around it): the melt, panned to it; with a
  // running front, toward its nearest point along the screen's right (the camera turned: the other side)
  thawField.reset(true, false);
  thawField.at = (x) => Math.max(0, Math.min(1, (x - 22) / 8));
  const front = { ...run(), melt: m.PARAMS.melt, pan: m.PARAMS.pan };
  thawField.front = { x: 40, z: 22, r: 10 };
  run();
  const panNear = m.PARAMS.pan;
  globalUniforms.uCameraYaw.value = Math.PI;
  run();
  const panTurned = m.PARAMS.pan;
  globalUniforms.uCameraYaw.value = 0;
  thawField.front = null;
  // thawed: the birds back over 4 s (eased); the water still silent until the level's water breaks
  // (`thawField.ice`, the thaw's clock), then flowing
  thawField.at = () => 1;
  const iced = run();
  thawField.ice = 0;
  const early = run();
  await new Promise((r) => setTimeout(r, 1200));
  const later = run();
  // summer: the surf; autumn: the crows; winter: the howl stays
  env = { season: 'summer', frost: { until: 'x' } };
  const summer = run();
  env = { season: 'autumn', frost: { until: 'x' } };
  run();
  const crows = m.PARAMS.crows;
  env = { season: 'winter', frost: { until: 'x' } };
  const winter = run();
  thawField.at = at0;
  thawField.reset(false, false);
  // a plain level: the director's mix as before (no Evermere key)
  const plain = new AudioDirector({ ...stub, fires: [{ x: 3, z: 3 }] });
  const pl = plain.compute({ x: 3, y: 0, z: 3 });
  const ok = frozen.birds === 0 && frozen.howl > 0.2 && frozen.icebed > 0.3 && frozen.water === 0
    && front.melt > 0.5 && front.pan > 0.3 && front.icebed >= frozen.icebed && panNear > 0.9 && panTurned < -0.9 && iced.water === 0
    && early.birds < later.birds && later.water > 0.3 && summer.surf > 0.4 && crows > 0.1 && winter.howl > 0.2
    && !('howl' in pl) && !('surf' in pl) && !('icebed' in pl);
  const r3 = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(3) : v]));
  return { ok, frozen: r3(frozen), front: r3(front), panNear: +panNear.toFixed(2), panTurned: +panTurned.toFixed(2), icedWater: iced.water, early: r3(early), later: r3(later), summer: r3(summer), crows: +crows.toFixed(2), winter: r3(winter), plain: Object.keys(pl).join() };
}

/** The bells' buffers ring to ≤ −40 dB under their peak before their end fade (every bell key the tracks play). */
async function bellTails() {
  const [MR, RK] = await Promise.all([import('../src/engine/audio/vanquish/MusicRenders.js'), import('../src/engine/audio/vanquish/RenderKit.js')]);
  const m = await import(EV_URL);
  const keys = new Set();
  for (const t of EV_MUSIC_TRACKS) for (const k of m.musicKeys(t) ?? []) if (/^(bell|tubular|handbell|chime)@/.test(k)) keys.add(k);
  const out = {};
  for (const key of keys) {
    const job = MR.jobOf(key);
    const r = await RK.renderMusic(job);
    const x = r.buffer.getChannelData(0);
    const sr = r.buffer.sampleRate;
    let peak = 0;
    for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
    const fadeAt = Math.round((job.len - (job.fade ?? 0)) * sr);
    let tail = 0;
    for (let i = Math.max(0, fadeAt - Math.round(0.1 * sr)); i < fadeAt; i++) tail = Math.max(tail, Math.abs(x[i]));
    out[key] = { db: +DB(tail / (peak + 1e-12)).toFixed(1), peak: +peak.toFixed(3), mb: +(r.bytes / MB).toFixed(2) };
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// The analysis
// ---------------------------------------------------------------------------------------------

async function pool(items, n, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) {
      const k = next++;
      out[k] = await fn(items[k]);
    }
  }));
  return out;
}

async function analyse(say) {
  const t0 = performance.now();
  const res = { music: {}, sfx: {}, amb: {}, checks: {}, ok: false };
  const C = res.checks;
  // first: what the AudioSystem accepts before the pack is here (nothing has fetched it yet)
  res.before = sectionsBeforePack();
  C['sections and a section in a name accepted before the pack arrives (hushedking.rest)'] = res.before.ok;
  say('the race');
  res.race = await raceTest();
  C['the race: a start waiting for its renders gives way to a stop or a later track; a stop is remembered until a start (musicStopped)'] = res.race.ok;
  const m = await import(EV_URL);
  const tracks = Object.keys(m.EV_SCORE_TRACKS);
  // the song (the reference)
  say('the song');
  const song = await renderSection('emberfall', null, 30);
  const songM = measure(song.L, song.R, { music: true });
  res.song = songM;
  if (ONLY === 'cost') {
    const sched = { calls: 0, maxMs: 0 };
    const emb = Math.min(await renderPaced('emberfall', null, 20, null), await renderPaced('emberfall', null, 20, null));
    res.rtf = {};
    for (const t of tracks) {
      for (const sec of Object.keys(m.EV_SCORE_TRACKS[t].sections)) {
        say(`cost ${t} ${sec}`);
        const s1 = { calls: 0, maxMs: 0 };
        const s2 = { calls: 0, maxMs: 0 };
        const r = Math.min(await renderPaced(t, sec, 20, s1), await renderPaced(t, sec, 20, s2));
        res.rtf[`${t} ${sec}`] = { x: +(r / emb).toFixed(2), schedMs: +Math.min(s1.maxMs, s2.maxMs).toFixed(2) };
        sched.maxMs = Math.max(sched.maxMs, Math.min(s1.maxMs, s2.maxMs));
      }
    }
    C[`render cost: RTF ≤ ${LIMITS.rtfOverEmberfall} × Emberfall's (paced, best of 2)`] = Object.values(res.rtf).every((r) => r.x <= LIMITS.rtfOverEmberfall);
    C[`render cost: the longest _scheduleMusic call ≤ ${LIMITS.schedMs} ms (best of 2)`] = Object.values(res.rtf).every((r) => r.schedMs <= LIMITS.schedMs);
    res.ok = Object.values(C).every(Boolean);
    res.ms = Math.round(performance.now() - t0);
    return res;
  }
  if (part('music')) {
    // every track primed before any is rendered: bytes and keys per track, a level's set
    say('priming');
    const a = new AudioSystem({ context: new OfflineAudioContext(2, SR, SR) });
    await evReady(a);
    const bytes = {};
    for (const t of tracks) {
      const r = await a.primeMusic(t);
      bytes[t] = musicStats(a).tracks?.[t]?.bytes ?? 0;
      if (!r.ok) console.error(`[ev_audio] ${t} failed to prime: ${r.failed}`);
    }
    const sets = {};
    for (const [lvl, ts] of Object.entries(LEVEL_SETS)) {
      const keys = new Set(ts.flatMap((t) => m.musicKeys(t)));
      let b = 0;
      for (const t of ts) b += bytes[t];
      sets[lvl] = { tracks: ts.join('+'), keys: keys.size, mib: +(b / MB).toFixed(2) };
    }
    res.bytes = Object.fromEntries(Object.entries(bytes).map(([t, b]) => [t, +(b / MB).toFixed(2)]));
    res.sets = sets;
    res.renders = { maxBlockMs: musicStats(a).maxBlockMs, mainMs: musicStats(a).mainMs, slow: musicStats(a).slow };
    C[`every track ≤ ${LIMITS.bytesPerTrack / MB} MiB of renders`] = Object.values(bytes).every((b) => b > 0 && b <= LIMITS.bytesPerTrack);
    C[`a level's set (explore, fight, boss) ≤ ${LIMITS.levelSet / MB} MiB`] = Object.values(sets).every((s) => s.mib * MB <= LIMITS.levelSet);
    C[`the renders' longest main-thread block < ${LIMITS.maxBlockMs} ms`] = musicStats(a).maxBlockMs < LIMITS.maxBlockMs;
    a.dispose();
    // every section: the mix, the lead and the rest
    const items = tracks.flatMap((t) => Object.keys(m.EV_SCORE_TRACKS[t].sections).map((s) => [t, s]));
    await pool(items, PAR, async ([t, s]) => {
      const key = `${t} ${s}`;
      say(`music ${key}`);
      const sec = m.scoreTrack(t).sections[s];
      const loop = (sec.lengthBeats * 60) / sec.bpm;
      const seconds = Math.min(60, loop + 1.5);
      const mix = await renderSection(t, s, seconds);
      const mm = measure(mix.L, mix.R, { music: true });
      const lead = await renderSection(t, s, seconds, { keep: (ev) => !!ev.lead });
      const rest = await renderSection(t, s, seconds, { keep: (ev) => !ev.lead });
      const cost = await costScan(t, s);
      res.music[key] = {
        loop: +loop.toFixed(1), lu: +(mm.integrated - songM.integrated).toFixed(1), tpDb: +mm.tpDb.toFixed(1), low: +(mm.lowShare * 100).toFixed(1),
        centroid: Math.round(mm.centroid), hp200: +(mm.hp200 - songM.hp200).toFixed(1), clarity: clarityOf(lead, rest), missed: mix.extra.missed, nan: mm.nan,
        ...cost, dark: DARK(key),
      };
    });
    const rows = Object.entries(res.music);
    C[`music: every section within ± ${LIMITS.loudness} LU of the song`] = rows.every(([, r]) => Math.abs(r.lu) <= LIMITS.loudness);
    C['music: true peak ≤ −1 dBTP'] = rows.every(([, r]) => r.tpDb <= -1);
    C['music: below 250 Hz ≤ 45 % dark, ≤ 30 % bright'] = rows.every(([, r]) => r.low <= (r.dark ? LIMITS.low250.dark : LIMITS.low250.bright) * 100);
    C['music: centroid ≥ 330 Hz dark, ≥ 480 Hz bright'] = rows.every(([, r]) => r.centroid >= (r.dark ? LIMITS.centroid.dark : LIMITS.centroid.bright));
    C[`music: the lead's clarity (median ≥ ${LIMITS.clarity.median} dB, 10th percentile ≥ ${LIMITS.clarity.p10} dB)`] = rows.every(([, r]) => r.clarity && r.clarity.median >= LIMITS.clarity.median && r.clarity.p10 >= LIMITS.clarity.p10);
    C[`music: ≤ ${LIMITS.voices} voices, ≤ ${LIMITS.voiceNodes} voice nodes, ≤ ${LIMITS.instanceNodes} instance nodes`] = rows.every(([, r]) => r.voices <= LIMITS.voices && r.voiceNodes <= LIMITS.voiceNodes && r.instanceNodes <= LIMITS.instanceNodes);
    C['music: every node accounted for (no leak), no source left running'] = rows.every(([, r]) => r.unaccounted === 0 && r.endless === 0);
    C['music: no note missed (every key rendered before its note), no NaN'] = rows.every(([, r]) => r.missed === 0 && r.nan === 0);
    C[`music: small speakers — through 200 Hz a fight is not quieter than its region's exploring section − ${LIMITS.smallSpeaker} LU`] = Object.entries(FIGHT_OF).every(([f, e]) => res.music[f].hp200 >= res.music[e].hp200 - LIMITS.smallSpeaker);
    say('stop probe');
    res.stop = {};
    for (const [t, s] of [['hush', 'A'], ['hushfight', 'harvest'], ['hushedking', 'C'], ['firstspring', 'A']]) res.stop[`${t} ${s}`] = await stopProbe(t, s);
    C[`music: a stop leaves nothing past the faders (≤ ${LIMITS.stopLeakDb} dB, the reverb a unit impulse)`] = Object.values(res.stop).every((r) => r.leak <= LIMITS.stopLeakDb);
    say('the bells\' tails');
    res.tails = await bellTails();
    C[`bells: every bell's buffer rings to ≤ ${LIMITS.tailDb} dB under its peak before its end fade`] = Object.values(res.tails).every((r) => r.db <= LIMITS.tailDb && r.peak < 1);
  }
  say('the flow');
  res.flow = await flowTest();
  C['flow: a region\'s track starts frozen (the thaw field), moves to its season at the next bar line (≤ a bar + the lookahead), starts thawed; a section in a name'] = res.flow.ok;
  res.combat = await combatFlow();
  C['CombatMusic: the regional fight section, the guardian\'s phases A/B/C, the release (no stinger: the level\'s track back), a soundtrack the story changed'] = res.combat.ok;
  res.director = await directorTest();
  C['AudioDirector: frozen (no birds, the howl, the ice\'s bed, the iced water silent until the level\'s water breaks), the front\'s melt panned (to its nearest point, on the screen\'s axis), the season\'s beds eased in, the surf, the crows, the winter howl; a plain level unchanged'] = res.director.ok;
  if (part('sfx')) {
    say('sounds');
    const peaceful = await pool(Object.keys(PEACEFUL_VOL), PAR, async (n) => {
      const r = await renderRef(n, PEACEFUL_VOL[n]);
      return measure(r.L, r.R);
    });
    const harshRef = Math.max(...peaceful.map((p) => p.harshDb));
    res.harshRef = +harshRef.toFixed(1);
    const songI = songM.integrated;
    res.refs = {};
    for (const [role, names] of Object.entries(REF_SFX)) {
      for (const n of names) {
        const r = await renderRef(n);
        res.refs[n] = { role, rel: +(measure(r.L, r.R).mMax - songI).toFixed(1) };
      }
    }
    const list = await pool([...EV_SFX_NAMES], PAR, async (n) => {
      say(`sfx ${n}`);
      const r = await renderSfx(n);
      // (the analysis runs in a task of its own: never inside another render's measured block)
      await new Promise((go) => setTimeout(go, 0));
      const w = measure(r.wet.L, r.wet.R);
      const dm = measure(r.dry.L, r.dry.R);
      return [n, {
        role: ROLE[n], rel: +(w.mMax - songI).toFixed(1), tpDb: +w.tpDb.toFixed(1), dryTpDb: +dm.tpDb.toFixed(1), tailDb: +dm.tailDb.toFixed(1),
        sub: +(w.subShare * 100).toFixed(1), harsh: +w.harshDb.toFixed(1), nodes: r.nodes, started: r.started, seconds: +w.seconds.toFixed(2),
      }];
    });
    res.sfx = Object.fromEntries(list);
    const sfx = Object.entries(res.sfx);
    const a = new AudioSystem({ context: new OfflineAudioContext(2, SR, SR) });
    await evReady(a);
    res.sfxRenders = { buffers: a.vqRenders.buffers, mib: +(a.vqRenders.bytes / MB).toFixed(2), mainMs: Math.round(a.vqRenders.mainMs), maxBlockMs: +a.vqRenders.maxBlockMs.toFixed(1), slow: a.vqRenders.slow };
    // the tuned sounds' notes: Tin's fork on Rest's D5, the forge's motif A5 F♯5 B5 (and no fourth)
    const fork = await renderSfx('tuningFork');
    const motif = await renderSfx('motif');
    res.pitch = {
      tuningFork: +peakHz(fork.dry.L, Math.round(0.6 * SR), 16384).toFixed(2),
      motif: [0.06, 0.56, 1.06].map((t) => +peakHz(motif.dry.L, Math.round(t * SR)).toFixed(1)),
    };
    const near = (hz, midi, cents) => Math.abs(1200 * Math.log2(hz / (440 * 2 ** ((midi - 69) / 12)))) <= cents;
    C['sfx: Tin\'s fork rings D5 (± 3 cents), the motif A5 F♯5 B5 (± 10 cents)'] = near(res.pitch.tuningFork, 74, 3) && [81, 78, 83].every((m, k) => near(res.pitch.motif[k], m, 10));
    C[`sfx: all ${EV_SFX_NAMES.length} start`] = sfx.length === EV_SFX_NAMES.length && EV_SFX_NAMES.length === 36 && sfx.every(([, s]) => s.started);
    C[`sfx: ≤ ${NODE_BUDGET} nodes per play`] = sfx.every(([, s]) => s.nodes <= NODE_BUDGET);
    C['sfx: true peak ≤ −1 dBTP (reverb on and off)'] = sfx.every(([, s]) => s.tpDb <= -1 && s.dryTpDb <= -1);
    C['sfx: loudness (M max) inside the role windows'] = sfx.every(([, s]) => s.rel >= WINDOW[s.role][0] && s.rel <= WINDOW[s.role][1]);
    C['sfx: died away before the render ends (dry tail ≤ −60 dB; the long bells ≤ −40 dB)'] = sfx.every(([n, s]) => s.tailDb <= (LONG.has(n) ? -40 : -60));
    C['sfx: < 40 Hz share ≤ 20 %'] = sfx.every(([, s]) => s.sub <= 20);
    C[`sfx: 2–6 kHz ≤ the brightest peaceful sound + ${HARSH_OVER} dB`] = sfx.every(([, s]) => s.harsh <= harshRef + HARSH_OVER);
    C[`sfx: the renders' longest main-thread block < ${LIMITS.maxBlockMs} ms`] = a.vqRenders.maxBlockMs < LIMITS.maxBlockMs;
    a.dispose();
  }
  if (part('amb')) {
    say('ambience');
    for (const l of ['wind', 'birds', 'water', 'fire']) {
      const r = await render(12, async (a) => { a.setAmbience({ [l]: 1 }, { fade: 0.1 }); for (let now = 0; now < 12; now += 0.175) a._scheduleAmbience(now); });
      res.amb[l] = { integrated: +measure(r.L, r.R, { music: true }).integrated.toFixed(1), ref: true };
    }
    for (const [key, layer, params] of [['surf', 'surf', null], ['howl', 'howl', null], ['icebed', 'icebed', null], ['icebed melting', 'icebed', { melt: 1, pan: 0.6 }], ['crows', 'howl', { crows: 1 }]]) {
      const r = await renderLayer(layer, params);
      const mm = measure(r.L, r.R, { music: true });
      res.amb[key] = { integrated: +mm.integrated.toFixed(1), tpDb: +mm.tpDb.toFixed(1), nodes: r.extra, nan: mm.nan };
    }
    const refMax = Math.max(...['wind', 'birds', 'water', 'fire'].map((k) => res.amb[k].integrated));
    const ev = ['surf', 'howl', 'icebed', 'icebed melting', 'crows'].map((k) => res.amb[k]);
    C['ambience: the surf, the howl, the ice\'s bed (and melting), the crows run'] = ev.every((r) => r.nodes > 0 && Number.isFinite(r.integrated) && r.nan === 0);
    C['ambience: within the existing layers\' range (+3 LU), true peak ≤ −1 dBTP'] = ev.every((r) => r.integrated <= refMax + 3 && r.tpDb <= -1);
  }
  // this page fetched none of Vanquish's audio
  const names = performance.getEntriesByType('resource').map((e) => e.name);
  res.vqFetched = names.filter((n) => /VanquishAudio|\/audio\/vanquish\/Scores\.js/.test(n));
  C['none of Vanquish\'s audio fetched (VanquishAudio.js, vanquish/Scores.js)'] = res.vqFetched.length === 0;
  res.ok = Object.values(C).every(Boolean);
  res.ms = Math.round(performance.now() - t0);
  return res;
}

// ---------------------------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------------------------

const $ = (id) => document.getElementById(id);
function table(id, head, rows) {
  const t = $(id);
  t.innerHTML = `<tr>${head.map((h, i) => `<th class="${i ? '' : 'name'}">${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c, i) => `<td class="${i ? '' : 'name'}">${c}</td>`).join('')}</tr>`).join('')}`;
}
function renderTables(res) {
  table('music', ['section', 'loop s', 'LU', 'dBTP', '<250 %', 'centroid', 'HP200 LU', 'lead med/p10', 'voices', 'v.nodes', 'i.nodes', 'missed'],
    Object.entries(res.music).map(([k, r]) => [k, r.loop, fmt(r.lu), fmt(r.tpDb), fmt(r.low), r.centroid, fmt(r.hp200), r.clarity ? `${fmt(r.clarity.median)} / ${fmt(r.clarity.p10)}` : '—', r.voices, r.voiceNodes, r.instanceNodes, r.missed]));
  table('sfx', ['sound', 'role', 'LU', 'dBTP', 'dry tail', '<40 %', '2–6 kHz', 'nodes', 's'],
    Object.entries(res.sfx).map(([k, s]) => [k, s.role, fmt(s.rel), fmt(s.tpDb), fmt(s.tailDb), fmt(s.sub), fmt(s.harsh), s.nodes, s.seconds]));
  table('amb', ['layer', 'LUFS I', 'dBTP', 'nodes'], Object.entries(res.amb).map(([k, r]) => [k, fmt(r.integrated), fmt(r.tpDb), r.nodes ?? '']));
  $('checks').textContent = Object.entries(res.checks).map(([k, v]) => `${v ? '✓' : '✗'} ${k}`).join('\n')
    + `\n\nflow ${JSON.stringify(res.flow)}\ncombat ${JSON.stringify(res.combat?.steps)}\ndirector ${JSON.stringify(res.director)}\nbytes ${JSON.stringify(res.bytes)}\nsets ${JSON.stringify(res.sets)}\nstop ${JSON.stringify(res.stop)}\ntails ${JSON.stringify(res.tails)}`;
}

let live = null;
async function play(name) {
  live ??= new AudioSystem();
  await live.unlock();
  if (EV_SFX_NAMES.includes(/** @type {any} */ (name))) live.playSfx(/** @type {any} */ (name));
  else if (EV_AMBIENCE_LAYERS.includes(name)) live.setAmbience({ [name]: live.ambience[name] > 0 ? 0 : 1 }, { fade: 0.5 });
  else live.startMusic({ track: name, fade: 1 });
}
function buttons() {
  const add = (bar, label, fn) => { const b = document.createElement('button'); b.textContent = label; b.onclick = fn; $(bar).append(b); };
  for (const t of EV_MUSIC_TRACKS) add('musicBar', t, () => play(t));
  add('musicBar', '■ stop', () => live?.stopMusic({ fade: 0.5 }));
  for (const n of EV_SFX_NAMES) add('sfxBar', n, () => play(n));
  for (const l of EV_AMBIENCE_LAYERS) add('ambBar', l, () => play(l));
}

let results = null;
if (typeof document !== 'undefined' && document.getElementById('ev-qa')) {
  buttons();
  const ready = analyse((s) => { $('status').textContent = `analysing… ${s}`; }).then((res) => {
    results = res;
    if (part('music') || part('sfx')) renderTables(res);
    else $('checks').textContent = Object.entries(res.checks).map(([k, v]) => `${v ? '✓' : '✗'} ${k}`).join('\n');
    $('status').textContent = `${res.ok ? 'all checks OK' : 'CHECKS FAILED'} · ${(res.ms / 1000).toFixed(1)} s`;
    for (const [k, v] of Object.entries(res.checks)) if (!v) console.error(`[ev_audio] check failed: ${k}`);
    return res;
  }).catch((err) => {
    $('status').textContent = `failed: ${err?.stack ?? err}`;
    console.error(err);
    throw err;
  });
  /** @type {any} */ (window).__eva = { ready, get results() { return results; }, play, stop: () => live?.stopMusic({ fade: 0.3 }), clarityMap };
}

// ---------------------------------------------------------------------------------------------
// In the game (sandbox/ev_lazy.json's last steps, on The Bells of Evermere's Blossomwood): the
// frozen year as the AudioDirector and the music play it, before and after the toll
// ---------------------------------------------------------------------------------------------

/**
 * `phase` 'frozen': the region's track in its frozen section, the howl and the ice's bed up, no
 * birds; 'thawed' (after the toll's scene, the bell's flag set): the track in its season's section
 * (within a bar and the lookahead of the thaw reaching the camera, waited for up to `ms`), the
 * birds back, the howl gone. Every music note rendered before its time (`missed` 0). A failure is a
 * console error (and a thrown error).
 * @param {'frozen'|'thawed'} phase @param {number} [ms]
 */
export async function evGameCheck(phase, ms = 12000) {
  const sleep = (t) => new Promise((r) => setTimeout(r, t));
  const W = /** @type {any} */ (globalThis);
  const t0 = performance.now();
  const a = () => W.__game?.audio;
  const want = phase === 'frozen' ? 'frozen' : 'A';
  let r = null;
  while (performance.now() - t0 < ms) {
    const au = a();
    const amb = au?.ambience ?? {};
    r = {
      phase, track: au?.musicTrack, section: au?.musicSection, frozen: thawField.frozen, howl: +(amb.howl ?? 0).toFixed(2), icebed: +(amb.icebed ?? 0).toFixed(2),
      birds: +(amb.birds ?? 0).toFixed(2), missed: au?.vqRenders?.music?.missed ?? null, evPrimed: !!au?._evPrimed,
    };
    const ok = phase === 'frozen'
      ? r.track === 'waking' && r.section === 'frozen' && r.howl > 0.1 && r.icebed > 0.1 && r.birds === 0
      : r.track === 'waking' && r.section === 'A' && r.birds > 0 && r.howl < 0.05;
    if (ok && r.missed === 0) return { ok: true, ms: Math.round(performance.now() - t0), ...r };
    await sleep(250);
  }
  const text = `[ev_audio] the frozen year in the game (${phase}): ${JSON.stringify(r)} — want the section ${want}`;
  console.error(text);
  setTimeout(() => { throw new Error(text); });
  return { ok: false, ...r };
}

// ---------------------------------------------------------------------------------------------
// sandbox/ev_lazy.json: what a game page fetched of the campaigns' audio
// ---------------------------------------------------------------------------------------------

const EV_RESOURCE = /EvermereAudio|\/audio\/evermere\//;
const VQ_RESOURCE = /VanquishAudio|\/audio\/vanquish\/Scores\.js/;

/**
 * On a game page (`--query=autostart=1` and the like): the level's tracks primed, kept and played,
 * then the resources the page fetched — on a level of another campaign (or none) nothing of
 * Evermere's audio (EvermereAudio.js, evermere/); on one of The Bells of Evermere (`evermere`)
 * nothing of Vanquish's scores or recipes (VanquishAudio.js, vanquish/Scores.js) and Evermere's pack
 * there. A failure is a console error (and a thrown error: `--strict` exits 1).
 * @param {string} label
 * @param {{ evermere?: boolean, tracks?: string[] }} [o]
 */
export async function evLazyCheck(label, { evermere = false, tracks = ['emberfall', 'battle', 'boss'] } = {}) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  performance.setResourceTimingBufferSize(100000);
  const t0 = performance.now();
  const W = /** @type {any} */ (globalThis);
  while (!(W.__luminati?.loadMs && W.__game?.audio) && performance.now() - t0 < 60000) await sleep(100);
  const a = W.__game?.audio;
  if (!a) throw new Error(`evLazyCheck ${label}: no window.__game.audio`);
  await a.unlock();
  const primed = await Promise.all(tracks.map((t) => a.primeMusic(t)));
  a.retainMusic('level', tracks);
  const was = a.musicTrack;
  for (const t of tracks) {
    a.startMusic({ track: t, fade: 0.1 });
    await sleep(800);
  }
  // (the level's own track again, as it was)
  if (was) a.startMusic({ track: was, fade: 0.1 });
  await sleep(500);
  const all = performance.getEntriesByType('resource').map((e) => e.name);
  const ev = all.filter((n) => EV_RESOURCE.test(n));
  const vq = all.filter((n) => VQ_RESOURCE.test(n));
  const r = { label, page: location.search, resources: all.length, evermere, ev, vq, primed: primed.every((p) => p.ok), evPrimed: !!a._evPrimed, playing: a._music?.track ?? null };
  const bad = !r.primed || (evermere ? vq.length > 0 || ev.length === 0 : ev.length > 0 || r.evPrimed);
  if (bad) {
    const text = `[ev_lazy] ${label}: ${evermere ? 'Vanquish\'s scores or recipes were fetched (or Evermere\'s pack was not)' : 'Evermere\'s audio was fetched'} ${JSON.stringify(r)}`;
    console.error(text);
    setTimeout(() => { throw new Error(text); });
  }
  return r;
}
