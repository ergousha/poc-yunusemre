/**
 * Vanquish the Evil Dragon's audio (docs/contracts/DRAGON_CAMPAIGN.md §6.9): QA and listening page.
 *
 * Headless Chrome has no speakers, so the score, the sounds and the ambience are judged by numbers:
 * every section of the six tracks (one full loop each), every VQ sound effect and the crowd / blaze
 * layers are rendered offline (OfflineAudioContext, 44.1 kHz, the game's AudioSystem settings:
 * master 0.6, music 0.5, sfx 0.85, ambience 0.7, reverb 0.32) and measured against the references
 * rendered the same way — "Emberfall Evening", the combat tracks `battle` / `boss`, the combat sounds
 * of the same role and the existing ambience layers:
 *   - loudness per ITU-R BS.1770 (K-weighted momentary max "M", short-term max "S", gated
 *     integrated "I" for music), sample peak and true peak (4× windowed-sinc), RMS of the active
 *     part, its length, the spectral centroid, the shares below 40 Hz and below 250 Hz and the
 *     2–6 kHz level;
 *   - per music section, over one loop: the share below 250 Hz and the centroid (the "mud"), the
 *     lead's clarity — the melody (`lead: true` events; in a score without them the old melodic
 *     kinds, LEAD_KINDS) and the rest rendered as two stems, each voice routed by the event it
 *     plays so both draw the same random numbers as the mix, the master compressor neutralised:
 *     the lead's 200 Hz–4 kHz energy against the rest's in the frames where the lead plays —, and
 *     the cost: voices alive at once, their nodes (each `_cleanup(src, nodes)` counted as its node
 *     set, src included, from its first source's start to its last source's end), the instance's
 *     bus / LFO nodes, every node created accounted for (a node in no voice and no instance is a
 *     leak), the longest single `_scheduleMusic` call; two crossfades (the boss's ascent → dragon
 *     over 1.5 s, the story's dread → siege over 2 s) in the node count;
 *   - the rendered music (VanquishAudio.js `primeMusic`): every track primed before any music is
 *     rendered (a score track starts once its renders are there), its prime time, bytes and the
 *     longest main-thread block, notes skipped for a missing buffer (`missed`), the key parity;
 *   - the stop probe (`stopProbe`): `stopMusic({ fade: 0.3 })` at 6 s — with the reverb a unit
 *     impulse nothing may be left after the fade (a send past the instance's faders would be: the
 *     gate), with the hall's reverb its tail is reported and must die away;
 *   - the regression probes of the instruments (`legatoProbe`, `slurCutProbe`, `farNearProbe`,
 *     `tailProbe`, `rollProbe`): a slurred pair's join, a slur whose tied note a section switch
 *     takes away, a far great drum against a near one, the cymbals' and the tam-tam's buffers
 *     ringing into their end fade (and a crash and a swell as played, through their tails), a
 *     timpani roll's last stroke on its notated end and the stroke of its pitch it lands on (and,
 *     reported, siege A's lament as scored);
 *   - per sound: the WebAudio nodes one play creates (the budget is the combat sounds' 6) and the
 *     main-thread time its pre-rendered buffers take to synthesise (timed before any music primes);
 *   - per track: build time, the bar lines of the melodies, events inside their sections;
 *   - CombatMusic on a level with `environment.soundtrack` (the explore / battle sections on one
 *     track, the boss phases A / B / C) and on a level without (the old behaviour);
 *   - two dense scenes (the village battle, the dragon) with the master compressor's gain
 *     reduction;
 *   - a character report per section (no check: numbers to compare two versions of the scores by):
 *     tempo, the melody's mean MIDI pitch, the minor / diminished share of the harmony, its
 *     clusters, notes at C5 or above, the spectral centroid, the energy below 250 Hz, percussion
 *     hits per bar and the most voices alive at once.
 *
 * Query: `only=music|sfx|amb` one part (`only=stop`, `only=probes`: the stop probe, the regression
 * probes alone); `leak=<bus>` the stop probe's own test — the instance's `trim` (every bus) or one
 * of its percussion buses (`m.bus`: drums, timp, bells, metal, lute, far) also sent straight into
 * the reverb, past the faders: its checks must fail; `only=cost` the render cost alone — RTF per
 * section (best of 2, one loop, paced as in play: the scheduler run between the render's suspends
 * every 0.04 s — the game's timer —, its 0.35 s ahead — `renderPaced`) against Emberfall's in the
 * same run (≤ 2.75 ×), the crossfades over their 10 s after the switch, the longest
 * `_scheduleMusic` call (≤ 3 ms; best of 2 call by call: the two runs make the same calls, so one
 * preempted in a single run is not the code's), and beside them,
 * ungated, the RTF of the loop scheduled before the render (what an offline render costs: every
 * voice of the loop in the graph from its first sample): timing gates, run them with the machine to
 * themselves; `sec=<s>` seconds per section instead of one loop; `stems=1` the balance stems
 * (melody, harmony, bass, drums: 12 s from the lead's first note, against the mix there) too;
 * `par=<n>` renders at once (4; `only=cost` renders one at a time); `old=<dir>` the compare mode — a
 * full copy of src/engine/audio from another commit (its own AudioSystem: old scores through old
 * instruments; how to make one: sandbox/vq_compare.js) measured side by side with the current code,
 * `&diff=1` the identity proof (call traces + best of `k=<n>` sample match, `sec` 20 by default).
 *
 * Runs (alone on the machine; the compare mode's times measured beside three other builders' runs):
 *   npm run check -- --page=sandbox/vq_audio.html --query= --out=<name> --fps=0 --wait=500 --strict --script=sandbox/vq_audio.json
 *     the default run (38 checks), ≈ 2.5–3 min; `--query=only=cost` the timing gates (12 checks),
 *     ≈ 4 min, alone on the machine;
 *     `"--query=only=stop&leak=trim"` the stop probe's test (must exit 1), ≈ 30 s;
 *   … "--query=old=../.check/vq_old/<sha>/src/engine/audio" --script=sandbox/vq_audio.compare.json
 *     the compare mode, ≈ 5 min (`&diff=1` ≈ 9 min).
 *
 * window.__vqa: { ready, results, summary(), select(name), play(name), renders, liveSmoke }
 */
import {
  AudioSystem, MUSIC_TRACKS, VQ_SFX_NAMES, COMBAT_SFX_NAMES, SFX_NAMES, AMBIENCE_LAYERS, MUSIC_ROLE_SECTIONS,
} from '../src/engine/audio/AudioSystem.js';
import { CombatMusic } from '../src/game/combat/CombatMusic.js';
import { AudioDirector, blazeOf } from '../src/game/AudioDirector.js';
import { loadAudioCopy, installTrace, traceBegin, traceEnd, diffChannels } from './vq_compare.js';

const SR = 44100;
const DB = (x) => 20 * Math.log10(Math.max(1e-12, x));
const PDB = (p) => 10 * Math.log10(Math.max(1e-24, p));
const LUFS = (p) => -0.691 + PDB(p);
const fmt = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : v === -Infinity ? '−∞' : v === Infinity ? '∞' : '—');
const MB = 1024 * 1024;
const VQ_TRACKS = ['dread', 'siege', 'ascent', 'dragon', 'festival', 'triumph'];

/** The role of each VQ sound and the combat sounds it is compared with (COMBAT.md §12.1 windows). */
const ROLE = {
  roar: 'big', explosion: 'big', skyfall: 'big', earthshatter: 'big', holyPillar: 'big', sanctuary: 'big', quake: 'big',
  fireRoar: 'big', breath: 'big', crash: 'big', firework: 'big', cheer: 'big',
  swordWave: 'action', bladeStorm: 'action', holyBolt: 'action', iceShard: 'action', blizzard: 'action', iceSpike: 'action',
  freeze: 'action', taunt: 'action', ward: 'action',
  shieldBash: 'feedback',
  roarFar: 'cue', wingbeat: 'cue', fireballFall: 'cue', growl: 'cue', yip: 'cue', screech: 'cue', cackle: 'cue', scream: 'cue',
  wallHit: 'cue',
};
/** Momentary loudness windows, LU relative to the song's integrated loudness (combat_audio.js). */
const WINDOW = { feedback: [-10, 1], action: [-16, -3], cue: [-16, -2], big: [-8, 2.5] };
/** Combat sounds of each role (the reference rows). */
const REF_SFX = {
  big: ['bossRoar', 'slam', 'nova', 'hexBurst', 'gateClose'], action: ['whirl', 'swingHeavy', 'bolt'], feedback: ['hit', 'crit'],
  cue: ['enemyAlert', 'windup', 'batScreech', 'boarSnort'],
};
const NODE_BUDGET = 6;
/** The peaceful sounds at their in-game volumes (combat_audio.js): the 2–6 kHz reference. */
const PEACEFUL_VOL = { step: 0.55, blip: 0.22, confirm: 0.7, cancel: 0.7, open: 0.45, close: 0.4, chime: 0.6, splash: 0.7 };
/** dB a VQ sound's 2–6 kHz level may stand above the brightest peaceful sound's (combat_audio's limit). */
const HARSH_OVER = 3;

const Q = new URLSearchParams(location.search);
/** `?only=music|sfx|amb|cost` analyses one part (a quicker pass while tuning; `cost`: the timing gates). */
const ONLY = Q.get('only');
/**
 * `?stems=1`: each section's balance stems rendered alone too (the melody — its lead —, harmony,
 * bass, drums: dB against the full mix).
 */
const STEMS = Q.get('stems') === '1';
/** `?old=<dir>`: the compare mode (a full copy of src/engine/audio; sandbox/vq_compare.js). */
const OLD_DIR = Q.get('old');
/** `&diff=1` (with `old`): the identity proof — call traces and the best of K sample matches. */
const DIFF = Q.get('diff') === '1';
/** `?sec=<s>`: seconds rendered per music section (default: one full loop; the diff mode 20). */
const SEC_ARG = Number(Q.get('sec')) || 0;
/** `?par=<n>`: offline renders at once (their audio renders off the main thread, in parallel). */
const PAR = ONLY === 'cost' ? 1 : Math.max(1, Math.min(8, Number(Q.get('par')) || 4));
/** `?k=<n>`: renders per code in the diff mode. */
const K = Math.max(2, Number(Q.get('k')) || 3);
/** `?leak=<bus>`: the stop probe's test — that bus also sent straight into the reverb (`leakInto`). */
const LEAK = Q.get('leak');
const part = (name) => !ONLY || ONLY === name;

/** The sections held to the dark limits (somber, low by design); the others to the bright ones. */
const DARK = new Set(['dread A', 'dread B', 'siege A', 'siege B', 'ascent B', 'dragon A', 'dragon B', 'dragon C']);
/**
 * The music's limits (DESIGN §1, §7). The clarity limits are set from the measured tracks (one loop,
 * 8eae8ff = 5f1528d): Emberfall Evening's flute, the clear mix, stands 7.8 dB over the rest
 * (10th percentile 3.9 dB); the leads the score analysis finds buried inside or under the chords —
 * dread B, siege A / B, ascent B, dragon A / B, triumph B — reach at most 6.8 dB (median) and
 * 1.6 dB (10th percentile), battle / boss's flutes 4.2–5.2 / 0.1–0.9 dB. DESIGN §7's 0 dB / −6 dB
 * would pass all of them but dread B.
 */
const LIMITS = {
  low250: { dark: 0.45, bright: 0.30 },
  centroid: { dark: 330, bright: 480 },
  clarity: { median: 6, p10: 2 },
  voices: 48, voiceNodes: 300, instanceNodes: 100,
  rtfOverEmberfall: 2.75, schedMs: 3,
  bytesPerTrack: 16 * MB, maxBlockMs: 8,
  // the stop probe: nothing past the faders (the reverb a unit impulse), the hall's tail dying away
  stopLeakDb: -90, stopSlopeDb: 20,
  // the regression probes: a slurred join's dip, a far drum under a near one, a metal's tail where its
  // buffer's end fade starts (as played: where the tail's end fade starts, 12.0 s, and the steps
  // across its head's hand-over), a roll's last stroke from its notated end and the stroke it lands
  // on over the roll alone, a slur cut by a section switch on its own pitch
  legatoDipDb: 3, farUnderNearDb: 6, tailDb: -40, tailStepDb: 0.5, rollMs: 2, rollArrivalDb: 1, slurCutCents: 50,
};
/** The stop probe's sections (their reverb sends once leaked past the fade). */
const STOP_PROBE = [['dread', 'B'], ['siege', 'A'], ['siege', 'B'], ['dragon', 'C'], ['triumph', 'B']];
/**
 * The crossfades in the node count (and the RTF with `only=cost`): two instances at once, the new
 * track starting where the old section holds the most voice nodes in its first loop (`at`, set
 * by the analysis from the old section's cost scan: the worst moment to switch).
 * @type {{ key: string, from: string, sec: string, to: string, fade: number, at: number, why: string }[]}
 */
const CROSSFADES = [
  { key: 'ascent B → dragon', from: 'ascent', sec: 'B', to: 'dragon', fade: 1.5, at: 6, why: 'the boss fight (CombatMusic, 1.5 s)' },
  { key: 'dread B → siege', from: 'dread', sec: 'B', to: 'siege', fade: 2, at: 6, why: 'a story `music` line (2 s): the opening' },
];
/**
 * The stem groups of the event kinds: every kind a score may emit (ScoreKit.js `SCORE_KINDS`) and
 * AudioSystem's own (Emberfall's, battle's and boss's pad, taiko, bass and bell) has one; a kind
 * without fails the run (`check: every score kind has a stem group`), never dropped in silence. The
 * string section's basses and a cello line (no `notes`) count as bass.
 */
const STEM_KINDS = {
  melody: ['flute', 'fiddle', 'solo'],
  harmony: ['pad', 'choir', 'brass', 'drone', 'organ', 'strings', 'lute'],
  bass: ['bass', 'harp'],
  drums: ['taiko', 'timp', 'snare', 'jingle', 'clap', 'cymbal', 'bell', 'toll', 'drum', 'tamtam'],
};
/**
 * The compare mode only (`?old=`: a copy of the audio code from before the overhaul, its scores
 * played by its own instruments): the kinds those scores emitted, in their stem groups.
 */
const OLD_STEM_KINDS = { melody: ['horn', 'cuivre'], harmony: ['trem', 'lowbrass'], bass: ['cello'], drums: ['wardrum', 'frame'] };
const KIND_STEM = Object.fromEntries([STEM_KINDS, OLD_DIR ? OLD_STEM_KINDS : {}].flatMap((groups) => Object.entries(groups).flatMap(([g, ks]) => ks.map((k) => [k, g]))));
/**
 * The lead where a score marks none (`lead: true`) — the QA-side classifier: battle's and boss's
 * flute; in the compare mode the old scores' melodic kinds too.
 */
const LEAD_KINDS = ['flute', 'fiddle', 'solo', ...(OLD_DIR ? OLD_STEM_KINDS.melody : [])];
/** Score kinds met without a stem group (reported by a check and a console error). */
const UNKNOWN_KINDS = new Set();

/** An event's stem group (null, and remembered, for a kind STEM_KINDS lacks). */
function stemOf(ev) {
  if (!Object.hasOwn(KIND_STEM, ev.kind)) {
    UNKNOWN_KINDS.add(ev.kind);
    return null;
  }
  if (ev.kind === 'strings' && (ev.sec === 'cb' || (ev.sec === 'vc' && !ev.notes))) return 'bass';
  return KIND_STEM[ev.kind];
}

/** A section's lead: its `lead: true` events, or (a score without them) the old melodic kinds. */
function leadRule(events) {
  const marked = events.some((e) => e.lead);
  return { marked, isLead: marked ? (e) => !!e.lead : (e) => LEAD_KINDS.includes(e.kind) };
}

// ---------------------------------------------------------------------------------------------
// Measurement (the same DSP as sandbox/combat_audio.js)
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
  let Q = 0.7071752369554196;
  const Vh = 10 ** (3.999843853973347 / 20);
  const Vb = Vh ** 0.4996667741545416;
  let a0 = 1 + K / Q + K * K;
  const pre = [(Vh + (Vb * K) / Q + K * K) / a0, (2 * (K * K - Vh)) / a0, (Vh - (Vb * K) / Q + K * K) / a0, (2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0];
  K = Math.tan((Math.PI * 38.13547087602444) / sr);
  Q = 0.5003270373238773;
  a0 = 1 + K / Q + K * K;
  return [pre, [1, -2, 1, (2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0]];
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

/** Power-weighted spectral centroid (Hz) of a mono signal: Hann frames of 4096, hop 2048. */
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
const BP26 = [rbj('highpass', 2000, 0.707), rbj('highpass', 2000, 0.707), rbj('lowpass', 6000, 0.707), rbj('lowpass', 6000, 0.707)];

/** Measure a stereo render (`music`: the gated integrated loudness too). */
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
  const sBlocks = blocks([kL, kR], 3, 0.1);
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
  let sum = 0;
  for (let i = 0; i < seg.length; i++) sum += seg[i] * seg[i];
  const pow = (x) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return s; };
  const eAll = pow(seg) + 1e-30;
  // the tail: the level of the last 50 ms of the render (a sound must have died away)
  let tail = 0;
  for (let i = Math.max(0, n - Math.round(0.05 * SR)); i < n; i++) tail = Math.max(tail, Math.abs(mono[i]));
  return {
    seconds: (last - on + 1) / SR,
    onset: on / SR,
    end: last / SR,
    peakDb: DB(peak),
    tpDb: DB(tp),
    rmsDb: DB(Math.sqrt(sum / seg.length)),
    mMax: LUFS(Math.max(...mBlocks)),
    sMax: LUFS(Math.max(...sBlocks)),
    integrated: music ? gatedIntegrated(mBlocks) : null,
    centroid: centroid(seg),
    subShare: pow(chain(seg, LP40)) / eAll,
    lowShare: pow(chain(seg, LP250)) / eAll,
    harshDb: PDB(Math.max(...blocks([chain(seg, BP26)], 0.4, 0.1))),
    tailDb: DB(tail / (peak + 1e-12)),
    nan,
  };
}

/** The power spectrum's 200 Hz–4 kHz bins of a frame (Hann 2048), both channels summed. */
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

/**
 * The lead's clarity from its stem and the rest's, frames of 2048 at 50 % (Hann), 200 Hz–4 kHz, in
 * the frames where the lead plays (its band energy above its loudest frame − 30 dB):
 *   - `median` / `p10`: the lead / rest band-energy ratio (dB) — the gate (DESIGN §7);
 *   - `domMedian` / `domP10`: the lead's dominance — the share of its band energy in bins where it
 *     stands above the rest (an ideal binary mask's kept energy): a lead in unison with the chords
 *     or inside them shares their harmonics' bins and keeps less, however loud it is (reported);
 *   - `share`: the frames the lead plays in.
 * Null without a lead.
 */
function clarityOf(lead, rest) {
  const nb = BAND_K1 - BAND_K0 + 1;
  const re = new Float32Array(2048);
  const im = new Float32Array(2048);
  const pl = new Float64Array(nb);
  const pr = new Float64Array(nb);
  const el = [];
  const er = [];
  const dom = [];
  for (let s = 0; s + 2048 <= Math.min(lead.L.length, rest.L.length); s += 1024) {
    bandSpectrum(lead.L, lead.R, s, re, im, pl);
    bandSpectrum(rest.L, rest.R, s, re, im, pr);
    let a = 0;
    let b = 0;
    let d = 0;
    for (let k = 0; k < nb; k++) {
      a += pl[k];
      b += pr[k];
      if (pl[k] > pr[k]) d += pl[k];
    }
    el.push(a);
    er.push(b);
    dom.push(a > 0 ? d / a : 0);
  }
  const peak = Math.max(0, ...el);
  if (!(peak > 1e-12)) return null;
  const ratios = [];
  const doms = [];
  for (let i = 0; i < el.length; i++) {
    if (el[i] <= peak * 1e-3) continue;
    ratios.push(Math.min(60, PDB(el[i]) - PDB(er[i])));
    doms.push(dom[i]);
  }
  const q = (list, p) => {
    const sorted = [...list].sort((x, y) => x - y);
    return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(p * (sorted.length - 1))))];
  };
  return {
    median: q(ratios, 0.5), p10: q(ratios, 0.1), domMedian: q(doms, 0.5), domP10: q(doms, 0.1),
    share: ratios.length / Math.max(1, el.length), frames: ratios.length,
  };
}

/** RMS (dB) of a stereo render over [a, b) seconds. */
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

/** A stand-in for the master compressor: a plain gain with the parameters AudioSystem sets. */
function plainCompressor(off) {
  const g = off.createGain();
  const p = () => ({ value: 0 });
  return /** @type {any} */ (Object.assign(g, { threshold: p(), knee: p(), ratio: p(), attack: p(), release: p(), reduction: 0 }));
}

/**
 * Render `seconds` offline with a fresh AudioSystem (the game's settings; `AS`: another copy's
 * class). `setup(a, off, comps)` schedules what plays; compressors created are collected (the
 * master's first) — or, with `neutral`, replaced by plain gains; `before(a, off)` runs before the
 * unlock (the graph is built there). → channels, setup's result, the render's wall time (ms).
 */
async function render(seconds, setup, { opts = {}, neutral = false, AS = AudioSystem, before = null } = {}) {
  const off = new OfflineAudioContext(2, Math.ceil(SR * seconds), SR);
  const comps = [];
  const mk = off.createDynamicsCompressor.bind(off);
  off.createDynamicsCompressor = () => {
    if (neutral) return plainCompressor(off);
    const c = mk();
    comps.push(c);
    return c;
  };
  const a = new AS({ context: off, volume: 0.6, ...opts });
  if (before) await before(a, off);
  await a.unlock();
  await a._vqModule(); // (Vanquish's scores and recipes arrive with their module: offline, before scheduling)
  const extra = await setup(a, off, comps);
  const t0 = performance.now();
  const buf = await off.startRendering();
  const renderMs = performance.now() - t0;
  a.dispose();
  return { L: buf.getChannelData(0), R: buf.getChannelData(1), extra, renderMs, seconds };
}

/**
 * Music scheduling for an offline render (the voice cap reads live voices; offline none end), each
 * call timed into `sched` ({ calls, totalMs, maxMs, each: every call's ms in order }).
 */
function preschedule(a, from, to, sched = null) {
  for (let now = from; now < to; now += 0.175) {
    a._voices = 0;
    const t = performance.now();
    a._scheduleMusic(now);
    if (sched) {
      const d = performance.now() - t;
      sched.calls++;
      sched.totalMs += d;
      sched.each.push(d);
      if (d > sched.maxMs) sched.maxMs = d;
    }
  }
}
const newSched = () => ({ calls: 0, totalMs: 0, maxMs: 0, each: /** @type {number[]} */ ([]) });

/** Music and ambience scheduled together over [0, seconds) (prescheduleOffline with the voice count reset). */
function prescheduleAll(a, seconds) {
  for (let now = 0; now < seconds; now += 0.175) {
    a._voices = 0;
    a._scheduleMusic(now);
    a._scheduleAmbience(now);
  }
}

/** The sounds' render statistics of an AudioSystem (`vqRenders`, or its `sfx` part once it has one). */
const sfxStats = (a) => /** @type {any} */ (a.vqRenders).sfx ?? a.vqRenders;
/** The vqRenders.music statistics of an AudioSystem (zeros for a copy without them). */
const musicStats = (a) => a.vqRenders?.music ?? { buffers: 0, bytes: 0, mainMs: 0, maxBlockMs: 0, missed: 0, waitMs: 0, primed: [] };

const PARAM_NAMES = ['gain', 'frequency', 'detune', 'Q', 'pan', 'playbackRate', 'offset', 'delayTime'];

/**
 * Route a render's voices into a stem: every voice (one `_cleanup`) whose event `keep(ev)` refuses
 * is cut off from what it fed (its connections to nodes outside its own set), the others play as in
 * the mix. All events are still scheduled, so every voice draws the play RNG as in the full mix and
 * the stems are the mix's own parts. The event is the scheduler's current one
 * (`m.section.events[m.cursor - 1]`). Install after the awaits and restore after the scheduling
 * (the connect hook is global).
 */
function routeVoices(a, keep) {
  const proto = AudioNode.prototype;
  const connect = proto.connect;
  /** @type {[AudioNode, AudioNode|AudioParam, any[]][]} */
  const edges = [];
  /** @type {any} */ (proto).connect = function (dest, ...rest) {
    edges.push([this, dest, rest]);
    return connect.call(this, dest, ...rest);
  };
  const stats = { kept: 0, muted: 0, unknown: 0 };
  const own = Object.hasOwn(a, '_cleanup');
  const cleanup = a._cleanup;
  a._cleanup = function (src, nodes) {
    const m = a._music;
    const ev = m?.section?.events?.[m.cursor - 1];
    if (!ev) stats.unknown++;
    else if (keep(ev)) stats.kept++;
    else {
      stats.muted++;
      const set = new Set([src, ...nodes]);
      const params = new Set();
      for (const n of set) for (const p of PARAM_NAMES) if (n && n[p] instanceof AudioParam) params.add(n[p]);
      for (const [from, to, rest] of edges) {
        if (!set.has(from)) continue;
        if (to instanceof AudioParam ? params.has(to) : set.has(to)) continue;
        try {
          /** @type {any} */ (from).disconnect(to, ...rest);
        } catch {
          /* already gone */
        }
      }
      // (and silent from the start: its sources stopped before they play — the last stop call
      // wins — so the stem's render does not pay for it)
      for (const n of set) {
        if (!(n instanceof AudioScheduledSourceNode)) continue;
        try {
          n.stop(0);
        } catch {
          /* not started */
        }
      }
    }
    edges.length = 0;
    return cleanup.call(this, src, nodes);
  };
  return {
    stats,
    restore() {
      proto.connect = connect;
      if (own) a._cleanup = cleanup;
      else delete a._cleanup;
    },
  };
}

/**
 * A track's section rendered alone (`section` null: the song from its start). `keep`: only the
 * voices of these events sound (a stem, `routeVoices`); `neutral`: the master compressor replaced
 * by a plain gain; `AS`: another copy's AudioSystem. The track's renders are primed first (the gate
 * makes a score track wait for them) and its instance must play right after `startMusic`.
 */
async function renderSection(track, section, seconds, { keep = null, neutral = false, AS = AudioSystem, sched = null } = {}) {
  return render(seconds, async (a) => {
    if (a.primeMusic) await a.primeMusic(track);
    const missed0 = musicStats(a).missed;
    // (straight into the section: the track remembered with it, so its instance starts there)
    a._musicTrackWanted = track;
    a._sectionWanted = section;
    const routing = keep ? routeVoices(a, keep) : null;
    try {
      a.startMusic({ track, fade: 0.05 });
      if (a._music?.track !== track) throw new Error(`renderSection: ${track} ${section ?? ''} did not start (playing ${a._music?.track ?? 'nothing'}): its renders were not ready`);
      preschedule(a, 0, seconds, sched);
    } finally {
      routing?.restore();
    }
    return { routing: routing?.stats ?? null, missed: musicStats(a).missed - missed0 };
  }, { neutral, AS });
}

/** Seconds each VQ sound is rendered for (its length plus the reverb's tail). */
const SFX_SECONDS = { roar: 6, roarFar: 6, explosion: 5, skyfall: 5, earthshatter: 4.5, holyPillar: 5, sanctuary: 5.5, quake: 4.5, fireRoar: 4, breath: 4.5, crash: 4.5, firework: 4.5, cheer: 4.5, blizzard: 5, bladeStorm: 3.5, taunt: 3.5, ward: 4 };
const sfxSeconds = (name) => SFX_SECONDS[name] ?? 3;

/** A VQ sound at volume 1 (wet: the reverb on; dry: off, with the nodes one play creates counted). */
async function renderSfx(name) {
  const secs = sfxSeconds(name);
  let nodes = 0;
  let started = false;
  const wet = await render(secs, async (a) => {
    await a.primeSfx([name]);
    a._voices = 0;
    started = a.playSfx(name, { delay: 0.05 });
  });
  const dry = await render(secs, async (a, off) => {
    a._combatOut(0, false); // the shared panner banks are not a per-voice cost
    a._combatOut(0, true);
    await a.primeSfx([name]);
    let created = 0;
    for (const k of ['createGain', 'createOscillator', 'createBufferSource', 'createBiquadFilter', 'createStereoPanner', 'createConstantSource', 'createWaveShaper', 'createDelay', 'createConvolver']) {
      const orig = off[k].bind(off);
      off[k] = (...args) => { created++; return orig(...args); };
    }
    a._voices = 0;
    a.playSfx(name, { delay: 0.05 });
    nodes = created;
  }, { opts: { reverb: 0 } });
  return { wet, dry, nodes, started };
}

async function renderAmbience(layer, seconds = 10) {
  return render(seconds, async (a) => {
    await a.primeSfx(['walla', 'cry', 'timber', 'scream']);
    a.setAmbience({ [layer]: 1 }, { fade: 0.1 });
    a.prescheduleOffline(seconds);
    return a._layers[layer]?.sources.length ?? 0;
  });
}

/** Dense scenes: [delay, sfx, volume, pan] over a track section, with ambience. */
const SCENES = {
  village: {
    track: 'siege', section: 'B', seconds: 12, ambience: { crowd: 0.8, blaze: 0.7, wind: 0.3 },
    events: [
      [0.2, 'wallHit', 0.7, -0.4], [0.5, 'growl', 0.8, 0.3], [0.9, 'swing', 0.8, 0], [1.0, 'hit', 0.9, 0.1], [1.3, 'scream', 0.5, -0.6],
      [1.8, 'fireballFall', 0.9, 0.2], [3.1, 'explosion', 1, 0.2], [3.3, 'hurt', 1, 0], [3.6, 'roarFar', 0.8, 0], [4.2, 'shieldBash', 1, -0.2],
      [4.5, 'taunt', 1, -0.2], [5.0, 'iceShard', 0.85, 0.4], [5.3, 'freeze', 0.8, 0.4], [5.6, 'holyBolt', 0.85, -0.5], [6.0, 'swordWave', 1, 0],
      [6.3, 'hit', 0.9, 0.2], [6.35, 'crit', 0.9, 0.25], [6.8, 'wallHit', 0.6, 0.6], [7.2, 'crash', 0.8, 0.5], [7.6, 'enemyDie', 0.9, 0.2],
      [8.0, 'wingbeat', 0.9, -0.3], [8.4, 'growl', 0.9, -0.1], [9.0, 'bladeStorm', 1, 0], [9.1, 'hit', 0.9, 0], [9.5, 'hit', 0.9, 0.1],
      [9.9, 'enemyDie', 0.9, 0], [10.3, 'cheer', 0.6, 0],
    ],
  },
  dragon: {
    track: 'dragon', section: 'C', seconds: 12, ambience: { blaze: 0.5, wind: 0.4 },
    events: [
      [0.2, 'roar', 1, 0], [1.6, 'breath', 1, 0.2], [2.0, 'shieldBash', 1, -0.2], [2.4, 'ward', 0.9, -0.2], [3.0, 'fireRoar', 0.9, 0.3],
      [3.6, 'blizzard', 0.9, 0.4], [4.0, 'iceSpike', 0.9, 0.3], [4.6, 'holyPillar', 0.9, -0.4], [5.2, 'skyfall', 1, 0], [6.3, 'quake', 0.9, 0],
      [6.6, 'earthshatter', 1, -0.1], [7.4, 'explosion', 1, 0.5], [7.6, 'explosion', 0.9, -0.5], [8.2, 'sanctuary', 0.9, -0.3],
      [8.8, 'wingbeat', 1, 0], [9.4, 'crit', 0.9, 0], [9.8, 'roar', 1, 0],
    ],
  },
};

async function renderScene(key, withSfx = true) {
  const sc = SCENES[key];
  return render(sc.seconds, async (a, off, comps) => {
    await a.primeSfx();
    await a.primeMusic(sc.track);
    a._musicTrackWanted = sc.track;
    a._sectionWanted = sc.section;
    a.startMusic({ track: sc.track, fade: 0.05 });
    if (a._music?.track !== sc.track) throw new Error(`renderScene ${key}: ${sc.track} did not start`);
    a.setAmbience(sc.ambience, { fade: 0.1 });
    if (withSfx) {
      for (const [dt, n, vol, pan] of sc.events) { a._voices = 0; a.playSfx(n, { delay: dt, volume: vol, pan }); }
    }
    // (music and ambience with the voice count reset each step, as the sections are: the cap reads
    // live voices, and offline none end before the render)
    prescheduleAll(a, sc.seconds);
    // the master compressor's gain reduction every 100 ms
    const gr = [];
    for (let t = 0.1; t < sc.seconds - 0.05; t += 0.1) off.suspend(t).then(() => { gr.push(comps[0].reduction); off.resume(); });
    return gr;
  });
}

/**
 * The reverb a one-sample unit impulse (before the unlock: `_makeImpulse` replaced, the convolver
 * not normalised): every send passes through it unchanged, nothing rings on.
 * @param {any} a @param {OfflineAudioContext} off
 */
function unitReverb(a, off) {
  const mk = off.createConvolver.bind(off);
  off.createConvolver = () => {
    const c = mk();
    c.normalize = false;
    return c;
  };
  a._makeImpulse = function () {
    const b = this.ctx.createBuffer(2, 1, this.ctx.sampleRate);
    b.getChannelData(0)[0] = 1;
    b.getChannelData(1)[0] = 1;
    return b;
  };
}

/**
 * The stop probe's test (`?leak=<bus>`): a bus of the playing instance — its `trim` (every bus) or
 * a percussion bus (`m.bus[name]`) — also sent straight into `_reverbIn`, past the faders.
 * @param {any} a @param {string} name
 */
function leakInto(a, name) {
  const m = a._music;
  const node = name === 'trim' || name === '1' ? m?.vq?.trim : m?.bus?.[name];
  if (!node) throw new Error(`leak=${name}: the instance has no such bus (trim, ${Object.keys(m?.bus ?? {}).join(', ')})`);
  node.connect(a._reverbIn);
}

/**
 * The stop probe: a section played for 6 s, then `stopMusic({ fade: 0.3 })` (silent from 6.3 s),
 * rendered twice:
 *   - with the reverb a unit impulse (`unitReverb`: every send still sounds, nothing rings on):
 *     `leak`, what is left 6.35–9.5 s against the 2–6 s before (dB) — the dry path and every send
 *     behind the instance's faders (`m.faders`) are silence there; a send past them is not (the
 *     gate, ≤ LIMITS.stopLeakDb);
 *   - with the hall's reverb: `leftover`, its tail 6.5–9.5 s against the 2–6 s (reported), and its
 *     slope — `early` 6.5–7.0 s against `late` 7.5–8.0 s: the impulse's 2.3 s T60 dies away
 *     ≈ 26 dB a second, a leak would hold the level up (the gate: early − late ≥
 *     LIMITS.stopSlopeDb, or nothing left at 6.5 s).
 */
async function stopProbe(track, sec, AS = AudioSystem) {
  const one = (unit) => render(10, async (a, off) => {
    if (a.primeMusic) await a.primeMusic(track);
    a._musicTrackWanted = track;
    a._sectionWanted = sec;
    a.startMusic({ track, fade: 0.05 });
    if (a._music?.track !== track) throw new Error(`stopProbe: ${track} ${sec} did not start`);
    if (LEAK) leakInto(a, LEAK);
    preschedule(a, 0, 6);
    off.suspend(6).then(() => { a.stopMusic({ fade: 0.3 }); off.resume(); });
  }, { AS, before: unit ? unitReverb : null });
  const [hall, unit] = await Promise.all([one(false), one(true)]);
  const before = rmsDb(hall.L, hall.R, 2, 6);
  const early = rmsDb(hall.L, hall.R, 6.5, 7) - before;
  const late = rmsDb(hall.L, hall.R, 7.5, 8) - before;
  const unitBefore = rmsDb(unit.L, unit.R, 2, 6);
  const leak = rmsDb(unit.L, unit.R, 6.35, 9.5) - unitBefore;
  return {
    before, after: rmsDb(hall.L, hall.R, 6.5, 9.5), leftover: rmsDb(hall.L, hall.R, 6.5, 9.5) - before,
    early, late, slope: early - late, slopeOk: early - late >= LIMITS.stopSlopeDb || early <= LIMITS.stopLeakDb,
    unitBefore, leak, leakOk: leak <= LIMITS.stopLeakDb,
  };
}

/** The scheduler's period in a paced render (s): the game's timer (AudioSystem TIMER_MS, 40 ms), each call LOOKAHEAD (0.35 s) ahead. */
const PACE_STEP = 0.04;

/**
 * A section rendered as the game plays it, for the RTF (`only=cost`): the render suspended every
 * PACE_STEP s and the scheduler run there (`_scheduleMusic(t)`, its 0.35 s ahead — as the game's
 * 40 ms timer runs it), so the graph holds the voices of the next ≈ 0.4 s, as in play.
 * (Prescheduling the loop — `renderSection` — leaves every voice of it in the graph from the first
 * sample, ≈ 4000 nodes in dragon B, and the render pulls every one of them each quantum until it has
 * played: that RTF grows with events × loop length, not with what sounds at once, and a crossfade's
 * 10 s, scheduled only from its switch, reads cheaper than either of its sections.) `renderMs`: the
 * render's runs, each from a resume to the next suspend (the scheduling between them not counted);
 * with a crossfade `x` (`to` over `fade` s at `at` s, 10 s more) `windowMs` the runs after the switch.
 * @returns {Promise<{ renderMs: number, windowMs: number }>}
 */
async function renderPaced(track, sec, seconds, { sched = null, x = null } = {}) {
  const off = new OfflineAudioContext(2, Math.ceil(SR * seconds), SR);
  const a = new AudioSystem({ context: off, volume: 0.6 });
  await a.unlock();
  await a._vqModule();
  if (a.primeMusic && track !== 'emberfall') await a.primeMusic(track);
  if (x) await a.primeMusic(x.to);
  a._musicTrackWanted = track;
  a._sectionWanted = sec;
  a.startMusic({ track, fade: 0.05 });
  if (a._music?.track !== track) throw new Error(`renderPaced: ${track} ${sec ?? ''} did not start (playing ${a._music?.track ?? 'nothing'})`);
  // the suspends: every PACE_STEP s and the crossfade's switch (none within 3 quanta of it: one a quantum)
  const near = (t, u) => Math.abs(t - u) < (3 * 128) / SR;
  const times = [];
  for (let t = PACE_STEP; t < seconds - 1e-6; t += PACE_STEP) if (!x || !near(t, x.at)) times.push(t);
  if (x) times.push(x.at);
  times.sort((p, q) => p - q);
  let ms = 0;
  let windowMs = 0;
  let from = 0;
  for (const T of times) {
    off.suspend(T).then(() => {
      const d = performance.now() - from;
      ms += d;
      if (x && T > x.at) windowMs += d;
      if (x && T === x.at) {
        a.startMusic({ track: x.to, fade: x.fade });
        if (a._music?.track !== x.to) console.error(`[vq_audio] renderPaced: ${x.to} did not start at once`);
      }
      preschedule(a, T, T + 1e-6, sched);
      from = performance.now();
      off.resume();
    });
  }
  preschedule(a, 0, 1e-6, sched);
  from = performance.now();
  await off.startRendering();
  const d = performance.now() - from;
  ms += d;
  if (x) windowMs += d;
  a.dispose();
  return { renderMs: ms, windowMs: x ? windowMs : ms };
}

// ---------------------------------------------------------------------------------------------
// The regression probes: single instruments on a score track's instance, against the review of
// 822ce4c (a slurred join cut out, far drums louder and boomier than near ones, the metals' tails
// cut while loud, the rolls' last strokes off their beat)
// ---------------------------------------------------------------------------------------------

/**
 * A probe render: a score track's instance built by hand (`_startCombatTrack`: no scheduler) and
 * events played on it at given times (`play(ev, t, bpm)`: VanquishAudio.js `scoreVoice`; `m` the
 * instance), its renders primed, the master compressor a plain gain; `wet` false: the reverb's
 * input muted; `draws`: numbers drawn from the instance's play RNG first (another performance of the
 * same notes).
 * @param {string} track @param {number} seconds
 * @param {(play: (ev: any, t: number, bpm: number) => void, m: any) => void} place
 * @param {{ wet?: boolean, draws?: number }} [o]
 */
async function probeRender(track, seconds, place, { wet = false, draws = 0 } = {}) {
  return render(seconds, async (a) => {
    const VQ = /** @type {any} */ (await a._vqModule());
    await a.primeMusic(track);
    if (!wet) a._reverbIn.gain.value = 0;
    const m = a._startCombatTrack(track, 0, 0.05);
    for (let k = 0; k < draws; k++) m.rng();
    place((ev, t, bpm) => VQ.scoreVoice(a, ev, t, 60 / bpm, m), m);
  }, { neutral: true });
}

/** A render's RMS envelope (dB): `win` s windows every `hop` s over [t0, t1] → [[t, dB], …]. */
function envDb(r, t0, t1, win, hop) {
  const out = [];
  for (let t = t0; t <= t1 + 1e-9; t += hop) out.push([t, rmsDb(r.L, r.R, Math.max(0, t - win / 2), t + win / 2)]);
  return out;
}
const median = (xs) => {
  const s = [...xs].sort((p, q) => p - q);
  return s[Math.floor(s.length / 2)];
};

/**
 * The slurred pairs of the legato probe: the instrument, its event at a pitch (`x`: more fields), the pair.
 * @type {[string, (midi: number, x?: object) => object, number, number][]}
 */
const LEGATO = [
  ['solo cello E3–F3', (midi, x = {}) => ({ kind: 'solo', midi, dur: 1, vel: 0.7, ...x }), 52, 53],
  ['horn C4–D4', (midi, x = {}) => ({ kind: 'brass', fam: 'hn', art: 'sus', midi, dur: 1, vel: 0.7, ...x }), 60, 62],
  ['violins E4–F4', (midi, x = {}) => ({ kind: 'strings', sec: 'vn', art: 'sus', midi, dur: 1, vel: 0.6, ...x }), 64, 65],
];

/** Performances of each pair in the legato probe (the play RNG drawn on: the players' detunes, phases). */
const LEGATO_TAKES = 8;

/**
 * The legato probe (siege's instance, dry, 92 bpm): a note of a beat slurred into the next (`next`
 * / `tied`), against the same two notes detached and one note held over both beats (the measure's
 * own floor: a section's players beat, a held violin line reads up to ≈ 4 dB here) — the join's
 * dip: the deepest 8 ms RMS window from 50 ms before the join to 60 ms after it against the mean of
 * the 20 ms levels 75 ms either side (dB), the median of LEGATO_TAKES performances (`takes`: each).
 * The gate: a slurred join dips at most LIMITS.legatoDipDb.
 */
async function legatoProbe() {
  const bpm = 92;
  const t0 = 1;
  const t1 = t0 + 60 / bpm;
  const at = (r, t, w) => rmsDb(r.L, r.R, t - w / 2, t + w / 2);
  const dipOf = (r) => {
    let low = Infinity;
    for (let t = t1 - 0.05; t <= t1 + 0.06 + 1e-9; t += 0.002) low = Math.min(low, at(r, t, 0.008));
    return low - (at(r, t1 - 0.075, 0.02) + at(r, t1 + 0.075, 0.02)) / 2;
  };
  const takes = Array.from({ length: LEGATO_TAKES }, (_, k) => k);
  const out = {};
  for (const [name, mk, lo, hi] of LEGATO) {
    const ways = {
      slur: (play) => { play(mk(lo, { next: hi }), t0, bpm); play(mk(hi, { tied: true }), t1, bpm); },
      detached: (play) => { play(mk(lo), t0, bpm); play(mk(hi), t1, bpm); },
      held: (play) => { play(mk(lo, { dur: 2 }), t0, bpm); },
    };
    const row = {};
    for (const [way, place] of Object.entries(ways)) {
      const dips = await pool(takes, PAR, async (draws) => dipOf(await probeRender('siege', 2.6, place, { draws })));
      row[way] = { dip: +median(dips).toFixed(1), takes: dips.map((d) => +d.toFixed(1)) };
    }
    out[name] = row;
  }
  return out;
}

/** A pitch (Hz) by autocorrelation of a render's mid channel over [t0, t1], in [lo, hi] Hz. */
function pitchOf(r, t0, t1, lo, hi) {
  const a = Math.round(t0 * SR);
  const n = Math.round((t1 - t0) * SR);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = r.L[a + i] + r.R[a + i];
  let best = -Infinity;
  let lag = 0;
  for (let k = Math.floor(SR / hi); k <= Math.ceil(SR / lo); k++) {
    let sxy = 0;
    let e1 = 0;
    let e2 = 0;
    for (let i = 0; i + k < n; i++) {
      sxy += x[i] * x[i + k];
      e1 += x[i] * x[i];
      e2 += x[i + k] * x[i + k];
    }
    const c = sxy / Math.sqrt(e1 * e2 + 1e-20);
    if (c > best) {
      best = c;
      lag = k;
    }
  }
  return SR / lag;
}

/**
 * A slur whose tied note a section switch takes away (the review's A9): on siege's instance (dry),
 * played by the scheduler (`_scheduleMusic`, its clock stepped as in play) on a section of two
 * notes — the solo cello's E3 over beats 2–3 slurring into G♯3 on the bar line (a major third: the
 * strings' longest glide) — the switch asked for (`setMusicSection('B')`, an empty section) while
 * E3 sounds, after it was scheduled: G♯3 is never played. E3's pitch over its last 20 ms before
 * its notated end (autocorrelation, from 24 ms before it) against its own (cents: a glide to nowhere
 * would pull it toward G♯3), its level 80–180 ms after that end against its held level (dB), and
 * the slurs handed on and never taken (1: E3's). The gate: that one slur waiting, the section
 * switched, E3 within LIMITS.slurCutCents of its own pitch (its vibrato reaches 25 cents; a glide
 * toward G♯3 is 400).
 */
async function slurCutProbe() {
  const bpm = 92;
  const b = 60 / bpm;
  const lo = 52;
  const hi = 56;
  const r = await render(5, async (a, off) => {
    let clock = 0;
    Object.defineProperty(off, 'currentTime', { get: () => clock, configurable: true });
    await a.primeMusic('siege');
    a._reverbIn.gain.value = 0;
    // (the instance made as startMusic makes it, its sections replaced before anything is scheduled)
    a._musicTrackWanted = 'siege';
    const m = a._startCombatTrack('siege', 0, 0.05);
    a._music = m;
    const A = {
      events: [
        { kind: 'solo', midi: lo, dur: 2, vel: 0.7, next: hi, beat: 2, jitter: 0 },
        { kind: 'solo', midi: hi, dur: 2, vel: 0.7, tied: true, beat: 4, jitter: 0 },
      ],
      lengthBeats: 8, bpb: 4, bpm,
    };
    m.sections = { A, B: { events: [], lengthBeats: 8, bpb: 4, bpm } };
    m.section = A;
    m.sectionName = 'A';
    m.bpm = bpm;
    const t1 = m.sectionStart + 2 * b;
    let asked = false;
    for (let now = 0; now < 4.5; now += PACE_STEP) {
      clock = now;
      a._voices = 0;
      if (!asked && now > t1 + 0.1) {
        a.setMusicSection('B');
        asked = true;
      }
      a._scheduleMusic(now);
    }
    // (E3 handed its slur on, G♯3 never took it: the handoff is still there)
    return { end: t1 + 2 * b, waiting: m.vq.slurs.size, section: m.sectionName };
  }, { neutral: true });
  const { end, waiting, section } = /** @type {{ end: number, waiting: number, section: string }} */ (r.extra);
  const f = pitchOf(r, end - 0.024, end - 0.004, 120, 260);
  const held = rmsDb(r.L, r.R, end - 0.5, end - 0.1);
  return {
    waiting, section,
    cents: +(1200 * Math.log2(f / (440 * 2 ** ((lo - 69) / 12)))).toFixed(1),
    hz: +f.toFixed(1),
    after: +(rmsDb(r.L, r.R, end + 0.08, end + 0.18) - held).toFixed(1),
  };
}

/**
 * Siege A's lament as scored (reported, no gate): its solo cello's first 32 beats (its own jitter,
 * the fall left out), with the reverb on, slurred as written and with every slur taken out — the
 * dip at each slurred join (the deepest 8 ms window within 60 ms of it against the 80–250 ms
 * before it): median and worst.
 */
async function lamentProbe() {
  const VQ = /** @type {any} */ (await import('../src/engine/audio/VanquishAudio.js'));
  const tr = VQ.scoreTrack('siege');
  const sec = tr.sections.A;
  const bpm = sec.bpm ?? tr.bpm;
  const b = 60 / bpm;
  const evs = sec.events.filter((e) => e.kind === 'solo' && e.line !== 'fall' && e.beat < 32);
  const detach = (e) => {
    const { tied, next, ...rest } = e;
    return rest;
  };
  const one = (slurred) => probeRender('siege', 4 + 32 * b, (play) => {
    for (const e of evs) play(slurred ? e : detach(e), 0.5 + e.beat * b + (e.jitter ?? 0), bpm);
  }, { wet: true });
  const [slurred, detached] = await Promise.all([one(true), one(false)]);
  const out = {};
  for (const [k, r] of Object.entries({ slurred, detached })) {
    const dips = [];
    for (let i = 0; i + 1 < evs.length; i++) {
      if (evs[i].next === undefined) continue;
      const tb = 0.5 + evs[i + 1].beat * b;
      const plateau = rmsDb(r.L, r.R, tb - 0.25, tb - 0.08);
      dips.push(Math.min(...envDb(r, tb - 0.06, tb + 0.06, 0.008, 0.002).map((x) => x[1])) - plateau);
    }
    dips.sort((p, q) => p - q);
    out[k] = { joins: dips.length, median: dips.length ? +median(dips).toFixed(1) : null, worst: dips.length ? +dips[0].toFixed(1) : null };
  }
  return out;
}

/** A 4th-order Butterworth lowpass at 120 Hz (two RBJ sections). */
const LP120 = [rbj('lowpass', 120, 0.5412), rbj('lowpass', 120, 1.3066)];

/**
 * A far great drum against a near one on dread's and siege's instances (their mix and EQ; the
 * reverb on, and dry): RMS over 4 s after the stroke, in all and below 120 Hz. The gate (reverb
 * on): far at least LIMITS.farUnderNearDb under near, both ways.
 */
async function farNearProbe() {
  const out = {};
  for (const [track, bpm] of /** @type {[string, number][]} */ ([['dread', 64], ['siege', 92]])) {
    const one = (far, wet) => probeRender(track, 5, (play) => play({ kind: 'drum', type: 'great', vel: 0.9, rr: 0, ...(far ? { far: true } : {}) }, 0.5, bpm), { wet });
    const [near, far, nearDry, farDry] = await Promise.all([one(false, true), one(true, true), one(false, false), one(true, false)]);
    const lv = (r) => ({ total: +rmsDb(r.L, r.R, 0.5, 4.5).toFixed(1), low: +rmsDb(chain(r.L, LP120), chain(r.R, LP120), 0.5, 4.5).toFixed(1) });
    const row = { near: lv(near), far: lv(far), nearDry: lv(nearDry), farDry: lv(farDry) };
    out[track] = { ...row, under: +(row.near.total - row.far.total).toFixed(1), underLow: +(row.near.low - row.far.low).toFixed(1) };
  }
  return out;
}

/**
 * The rendered metals' tails (a crash, a swell's ring, the tam-tam — the keys their events play,
 * MusicRenders.js `eventKeys`; a loop's body has no end and is left out) and, reported, a few others:
 * each buffer rendered as the lane renders it (RenderKit.js `renderMusic`), its level (100 ms RMS)
 * just before its end fade starts against its loudest 100 ms — the event as played: a cymbal's head
 * rings on in its `*Tail` key (one scale, no normalisation: the tail measured against the head's
 * loudest 100 ms; the head's own end, −15 dB by design, is reported, `ringsOn`). The gate: the
 * metals' ends — the tam-tam, the tails — ≤ LIMITS.tailDb.
 */
async function tailProbe() {
  const MR = await import('../src/engine/audio/vanquish/MusicRenders.js');
  const RK = await import('../src/engine/audio/vanquish/RenderKit.js');
  const metals = [{ kind: 'tamtam', vel: 1 }, { kind: 'cymbal', vel: 1 }, { kind: 'cymbal', vel: 1, swell: true, dur: 4 }]
    .flatMap((ev) => MR.eventKeys(/** @type {any} */ (ev), 0.5));
  const out = {};
  /** @type {Map<string, number>} a key's loudest 100 ms (RMS) */
  const peaks = new Map();
  for (const key of [...new Set(metals), 'timp@36:h#0', 'drum:great:h#0', 'toll@48:7']) {
    const job = MR.jobOf(key);
    if (!job) {
      out[key] = { error: 'no recipe' };
      continue;
    }
    const r = await RK.renderMusic(job, []);
    if (r.loop) continue;
    const buf = r.buffer;
    const sr = buf.sampleRate;
    const ch = Array.from({ length: buf.numberOfChannels }, (_, k) => buf.getChannelData(k));
    const lv = (t) => {
      const i0 = Math.max(0, Math.round(t * sr));
      const i1 = Math.min(ch[0].length, i0 + Math.round(0.1 * sr));
      let s = 0;
      for (const c of ch) for (let i = i0; i < i1; i++) s += c[i] * c[i];
      return Math.sqrt(s / (ch.length * Math.max(1, i1 - i0)));
    };
    let peak = 0;
    for (let t = 0; t < buf.duration - 0.1; t += 0.05) peak = Math.max(peak, lv(t));
    peaks.set(key, peak);
    const fade = job.fade ?? Math.max(0.06, Math.min(0.35, job.len * 0.12));
    const fadeAt = buf.duration - (job.synth ? 0.18 : fade);
    // (a tail against its head's loudest: what the event plays; its head listed first by eventKeys)
    const head = key.endsWith('Tail') ? key.slice(0, -4) : null;
    const ref = head && peaks.has(head) ? peaks.get(head) : peak;
    const tail = metals.includes(`${key}Tail`) ? `${key}Tail` : null;
    out[key] = { metal: metals.includes(key), ...(tail ? { ringsOn: tail } : {}), ...(head ? { headOf: head } : {}), seconds: +buf.duration.toFixed(2), sr, fade: +fade.toFixed(2), db: +(DB(lv(fadeAt - 0.1)) - DB(ref)).toFixed(1), mb: +(r.bytes / MB).toFixed(2) };
  }
  return out;
}

/**
 * A crash and a swell played as the score plays them (MusicRenders.js `playRendered` on triumph's
 * instance — the track with both —, dry, 13 s from the strike — the swell's from its ring, struck
 * at its climax: a head through its tail, `ringOn` / `ringTail`, as heard): the 100 ms level where
 * the tail's end fade starts (its recipe's length less its fade: 11.9–12.0 s; reported, at 11.8 s
 * too) against the loudest 100 ms (dB), and the steps of the 200 ms level every 50 ms across the
 * head's hand-over to its tail (3.9–4.6 s; the head fades out from 4.1 s as the tail fades in: a
 * tail missing, 0.1 s late or 3 dB short steps by 0.75 dB or more, a healthy one by ≤ 0.35 — a tail
 * too loud stands out at its end). The gate: ≤ LIMITS.tailDb at the end fade, no step over
 * LIMITS.tailStepDb.
 */
async function playedTails() {
  const MR = await import('../src/engine/audio/vanquish/MusicRenders.js');
  const bpm = 92;
  const b = 60 / bpm;
  const beats = 4;
  const cases = {
    crash: { ev: { kind: 'cymbal', vel: 0.9, beat: 0, jitter: 0 }, strike: 0.5, tail: 'cymbalCrashTail' },
    swell: { ev: { kind: 'cymbal', vel: 0.9, swell: true, dur: beats, beat: 0, jitter: 0 }, strike: 0.5 + beats * b - 0.004, tail: 'cymbalRingTail' },
  };
  const out = {};
  await pool(Object.entries(cases), PAR, async ([name, c]) => {
    const job = MR.jobOf(c.tail);
    const fadeAt = c.strike + job.len - (job.fade ?? 0);
    const r = await probeRender('triumph', c.strike + 13.2, (play) => play(c.ev, 0.5, bpm));
    const lv = (t, w = 0.1) => rmsDb(r.L, r.R, t - w / 2, t + w / 2);
    let peak = -Infinity;
    for (let t = c.strike + 0.05; t < c.strike + 13; t += 0.05) peak = Math.max(peak, lv(t));
    const levels = [];
    for (let t = c.strike + 3.9; t <= c.strike + 4.6 + 1e-9; t += 0.05) levels.push(lv(t, 0.2));
    const steps = levels.slice(1).map((v, i) => v - levels[i]);
    out[name] = {
      atFade: +(lv(fadeAt - 0.05) - peak).toFixed(1), fadeAt: +(fadeAt - c.strike).toFixed(2), at11_8: +(lv(c.strike + 11.8) - peak).toFixed(1),
      maxStep: +Math.max(...steps.map(Math.abs)).toFixed(2), steps: steps.map((x) => +x.toFixed(2)),
    };
  });
  return out;
}

/**
 * The timpani rolls' last strokes (every section with a roll, two loops scheduled as in play,
 * nothing rendered): where each roll's final stroke lands — its buffer's start and offset as
 * scheduled, plus the last stroke's time in that buffer (read from its recipe's gain automation:
 * every stroke sets the modes' gains) — against the stroke it ends on: the timpani's hit the score
 * places on the roll's notated end (`hitMs`: that hit's buffer start + its stroke time, its own
 * jitter; a same-pitch hit preferred, else the hit of another drum there — MusicRenders.js
 * `endHit`'s rule: the roll lands with it, no flam), else that end with the roll's own jitter (a
 * hit buffer's stroke time added: `offMs`, reported for every roll). The gate: |hitMs| — or, with
 * no hit there, |offMs| — ≤ LIMITS.rollMs (0.1 ms rounding).
 * @param {{ key: string, track: string, sec: string|null, ref: boolean, seconds: number, events: any[] }[]} items
 */
async function rollProbe(items) {
  const MR = await import('../src/engine/audio/vanquish/MusicRenders.js');
  const RK = await import('../src/engine/audio/vanquish/RenderKit.js');
  const { mulberry32 } = await import('../src/engine/utils/math.js');
  /** @type {Map<string, number[]>} a key's stroke times in its buffer (s) */
  const strokesOf = new Map();
  const strokes = async (key) => {
    if (strokesOf.has(key)) return strokesOf.get(key);
    const job = MR.jobOf(key);
    if (!job?.build) throw new Error(`rollProbe: "${key}" has no graph recipe`);
    const sr = job.sr ?? RK.VQ_SR;
    await RK.vqNoiseReady(sr);
    // (the recipe built as renderMusic builds it — the same seed, the same draws — its gains' set points kept)
    const s = new RK.Sketch(job.len, mulberry32(job.seed >>> 0), { stereo: !!job.stereo, sr });
    const gains = new Set();
    const times = new Set();
    const mk = s.ctx.createGain.bind(s.ctx);
    s.ctx.createGain = () => {
      const g = mk();
      gains.add(g.gain);
      return g;
    };
    const P = AudioParam.prototype;
    const setValue = P.setValueAtTime;
    P.setValueAtTime = function (v, t) {
      if (gains.has(this)) times.add(t);
      return setValue.call(this, v, t);
    };
    try {
      await job.build(s);
    } finally {
      P.setValueAtTime = setValue;
    }
    const list = [...times].sort((p, q) => p - q);
    strokesOf.set(key, list);
    return list;
  };
  const rows = {};
  for (const it of items.filter((x) => !x.ref && x.events.some((e) => e.kind === 'timp' && e.roll))) {
    const off = new OfflineAudioContext(2, SR, SR);
    let clock = 0;
    Object.defineProperty(off, 'currentTime', { get: () => clock, configurable: true });
    const a = new AudioSystem({ context: off, volume: 0.6 });
    await a.unlock();
    await a._vqModule();
    await a.primeMusic(it.track);
    /** @type {{ ev: any, when: number, offset: number, t: number, beat: number, loop: number }[]} */
    const played = [];
    const B = /** @type {any} */ (AudioBufferSourceNode.prototype);
    const own = Object.hasOwn(B, 'start');
    const start = B.start;
    B.start = function (when = 0, offset = 0, ...rest) {
      const m = a._music;
      const ev = m?.section?.events?.[m.cursor - 1];
      if (this.context === off && ev?.kind === 'timp') {
        const beat = 60 / m.bpm;
        played.push({ ev, when, offset, t: m.sectionStart + ev.beat * beat + (ev.jitter ?? 0), beat, loop: m.loop });
      }
      return start.call(this, when, offset, ...rest);
    };
    try {
      a._musicTrackWanted = it.track;
      a._sectionWanted = it.sec;
      a.startMusic({ track: it.track, fade: 0.05 });
      if (a._music?.track !== it.track) throw new Error(`rollProbe: ${it.key} did not start`);
      for (let now = 0; now < it.seconds * 2 + 1; now += PACE_STEP) {
        clock = now;
        a._voices = 0;
        a._scheduleMusic(now);
      }
    } finally {
      if (own) B.start = start;
      else delete B.start;
    }
    a.dispose();
    for (const p of played.filter((x) => x.ev.roll && x.loop === 0)) {
      const key = MR.eventKeys(p.ev, p.beat)[0];
      const last = p.when - p.offset + Math.max(...(await strokes(key)));
      const end = p.t + p.ev.dur * p.beat;
      const hitStroke = (await strokes(`timp@${p.ev.midi}:h#0`))[0];
      const there = played.filter((x) => !x.ev.roll && Math.abs(x.t - (x.ev.jitter ?? 0) - (end - (p.ev.jitter ?? 0))) < 0.002);
      const hit = there.find((x) => x.ev.midi === p.ev.midi) ?? there[0];
      let hitMs = null;
      if (hit) hitMs = +((last - (hit.when - hit.offset + (await strokes(MR.eventKeys(hit.ev, hit.beat)[0]))[0])) * 1000).toFixed(1);
      rows[`${it.key} @${p.ev.beat}+${p.ev.dur}`] = { key, offMs: +((last - (end + hitStroke)) * 1000).toFixed(1), hitMs, ...(hit && hit.ev.midi !== p.ev.midi ? { hitMidi: hit.ev.midi } : {}) };
    }
  }
  return rows;
}

/**
 * Every timpani roll of the six tracks that ends on a stroke of its own pitch (in its section, or
 * at the section's end on the first beat of the one its track's order plays next): the roll and
 * that stroke played on the track's instance (dry; MusicRenders.js `playRendered` — the stroke takes
 * the roll over) against the roll alone: the arrival's level over its first 150 ms (from 5 ms before
 * the stroke) and its first second, dB over the roll alone. The gate: ≥ LIMITS.rollArrivalDb both.
 */
async function rollArrivals() {
  const VQ = /** @type {any} */ (await import('../src/engine/audio/VanquishAudio.js'));
  const cases = [];
  for (const track of VQ_TRACKS) {
    const tr = VQ.scoreTrack(track);
    for (const [name, sec] of Object.entries(tr.sections)) {
      for (const roll of sec.events.filter((e) => e.kind === 'timp' && e.roll)) {
        let end = roll.beat + roll.dur;
        let hsec = sec;
        if (end >= sec.lengthBeats - 1e-6) {
          end -= sec.lengthBeats;
          hsec = tr.sections[tr.order === 'alternate' ? (name === 'A' ? 'B' : 'A') : name];
        }
        const hit = hsec.events.find((e) => e.kind === 'timp' && !e.roll && Math.abs(e.beat - end) < 1e-6 && e.midi === roll.midi);
        if (hit) cases.push({ key: `${track} ${name} @${roll.beat}+${roll.dur}`, track, name, sec, hsec, roll, hit, bpm: sec.bpm ?? tr.bpm, hbpm: hsec.bpm ?? tr.bpm });
      }
    }
  }
  const out = {};
  await pool(cases, PAR, async (c) => {
    const b = 60 / c.bpm;
    const t0 = 0.5 - c.roll.beat * b;
    const tHit = t0 + (c.roll.beat + c.roll.dur) * b + (c.hit.jitter ?? 0);
    const one = (withHit) => probeRender(c.track, 0.5 + c.roll.dur * b + 1.6, (play, m) => {
      m.section = c.sec;
      m.sectionName = c.name;
      play(c.roll, t0 + c.roll.beat * b + (c.roll.jitter ?? 0), c.bpm);
      if (withHit) play(c.hit, tHit, c.hbpm);
    });
    const [both, alone] = await Promise.all([one(true), one(false)]);
    const lv = (r) => [rmsDb(r.L, r.R, tHit - 0.005, tHit + 0.15), rmsDb(r.L, r.R, tHit, tHit + 1)];
    const [b150, b1] = lv(both);
    const [a150, a1] = lv(alone);
    out[c.key] = { midi: c.roll.midi, over150: +(b150 - a150).toFixed(2), over1s: +(b1 - a1).toFixed(2) };
  });
  return out;
}

// ---------------------------------------------------------------------------------------------
// The cost: voices, their nodes, the instances' nodes (nothing rendered: the times are recorded)
// ---------------------------------------------------------------------------------------------

const NODE_MAKERS = ['createGain', 'createOscillator', 'createBiquadFilter', 'createBufferSource', 'createStereoPanner', 'createConstantSource',
  'createWaveShaper', 'createDelay', 'createConvolver', 'createChannelMerger', 'createChannelSplitter', 'createDynamicsCompressor',
  'createIIRFilter', 'createPanner'];
const NODE_CTORS = ['GainNode', 'OscillatorNode', 'BiquadFilterNode', 'AudioBufferSourceNode', 'StereoPannerNode', 'ConstantSourceNode',
  'WaveShaperNode', 'DelayNode', 'ConvolverNode', 'ChannelMergerNode', 'ChannelSplitterNode', 'DynamicsCompressorNode', 'IIRFilterNode', 'PannerNode'];

/**
 * Count the nodes made on `off` (its factory methods and the node constructors) and record every
 * source's start and stop. `on()` … `off()` around the synchronous scheduling (the hooks are global).
 */
function nodeCensus(off) {
  const created = new Set();
  const times = new Map();
  let counting = false;
  const o = /** @type {any} */ (off);
  for (const k of NODE_MAKERS) {
    if (typeof o[k] !== 'function') continue;
    const f = o[k].bind(off);
    o[k] = (...args) => {
      const n = f(...args);
      if (counting) created.add(n);
      return n;
    };
  }
  const W = /** @type {any} */ (window);
  const saved = {};
  const S = /** @type {any} */ (AudioScheduledSourceNode.prototype);
  const B = /** @type {any} */ (AudioBufferSourceNode.prototype);
  const startS = S.start;
  const stopS = S.stop;
  const startB = Object.hasOwn(B, 'start') ? B.start : null;
  const at = (n) => {
    let t = times.get(n);
    if (!t) times.set(n, (t = { t0: null, t1: null, offset: 0, duration: null }));
    return t;
  };
  return {
    created,
    times,
    on() {
      counting = true;
      for (const name of NODE_CTORS) {
        const C = W[name];
        if (!C) continue;
        saved[name] = C;
        W[name] = class extends C {
          constructor(c, opt) {
            super(c, opt);
            if (counting && c === off) created.add(this);
          }

          static [Symbol.hasInstance](x) { return x instanceof C; }
        };
      }
      S.start = function (when = 0, ...rest) {
        if (this.context === off) at(this).t0 = when;
        return startS.call(this, when, ...rest);
      };
      S.stop = function (when = 0) {
        if (this.context === off) at(this).t1 = when;
        return stopS.call(this, when);
      };
      if (startB) {
        B.start = function (when = 0, offset = 0, duration, ...rest) {
          if (this.context === off) Object.assign(at(this), { t0: when, offset, duration: duration ?? null });
          return duration === undefined ? startB.call(this, when, offset, ...rest) : startB.call(this, when, offset, duration, ...rest);
        };
      }
    },
    off() {
      counting = false;
      for (const [name, C] of Object.entries(saved)) W[name] = C;
      S.start = startS;
      S.stop = stopS;
      if (startB) B.start = startB;
    },
  };
}

/** When a source of the census ends (its stop, or its buffer's end; Infinity: a loop never stopped). */
function endOf(n, t) {
  let end = t.t1 ?? Infinity;
  if (n instanceof AudioBufferSourceNode && n.buffer && !n.loop) {
    const len = t.duration ?? Math.max(0, n.buffer.duration - (t.offset ?? 0));
    end = Math.min(end, t.t0 + len / Math.max(1e-6, n.playbackRate.value));
  }
  return end;
}

/** An instance's own nodes: its buses (`nodes`), its LFO bank (`sources`) and its faders. */
const instanceNodes = (m) => new Set([...(m.nodes ?? []), ...(m.sources ?? []), ...(m.faders ?? [])].filter((n) => n instanceof AudioNode));

/**
 * The cost of a section in play — over two loops (or, for a crossfade `x`, its `at` seconds and 10
 * more): the most voices alive at once, the most nodes those voices hold (each voice's node set,
 * from its first source's start to its last source's end), the instances' own nodes, and the
 * accounting of every node created (`unaccounted`: in no voice and no instance — a leak; `foreign`:
 * a voice's cleanup list naming a node it did not make — a shared node it would disconnect;
 * `early`: voices cleaned up on a source that ends before another of theirs; `endless`: a source
 * never stopped).
 */
async function costScan(track, sec, { AS = AudioSystem, x = null, span = 0 } = {}) {
  const off = new OfflineAudioContext(2, SR, SR);
  let clock = 0;
  Object.defineProperty(off, 'currentTime', { get: () => clock, configurable: true });
  const a = new AS({ context: off, volume: 0.6 });
  await a.unlock();
  await a._vqModule();
  if (a.primeMusic) {
    await a.primeMusic(track);
    if (x) await a.primeMusic(x.to);
  }
  const census = nodeCensus(off);
  /** @type {{ src: any, set: Set<any> }[]} */
  const voices = [];
  const cleanup = a._cleanup;
  a._cleanup = function (src, nodes) {
    if (src) voices.push({ src, set: new Set([src, ...nodes]) });
    return cleanup.call(this, src, nodes);
  };
  const insts = [];
  let window0 = 0;
  let window1 = 0;
  census.on();
  try {
    a._musicTrackWanted = track;
    a._sectionWanted = sec;
    a.startMusic({ track, fade: 0.05 });
    if (a._music?.track !== track) throw new Error(`costScan: ${track} ${sec ?? ''} did not start`);
    insts.push(a._music);
    const s = a._music.section;
    const loop = (s.lengthBeats * 60) / a._music.bpm;
    const end = x ? x.at : span || loop * 2;
    for (let now = 0; now < end; now += 0.175) {
      clock = now;
      a._voices = 0;
      a._scheduleMusic(now);
    }
    window1 = end;
    if (x) {
      clock = x.at;
      a.startMusic({ track: x.to, fade: x.fade });
      if (a._music?.track !== x.to) throw new Error(`costScan: the crossfade to ${x.to} did not start at once`);
      insts.push(a._music);
      for (let now = x.at; now < x.at + 10; now += 0.175) {
        clock = now;
        a._voices = 0;
        a._scheduleMusic(now);
      }
      window0 = x.at - 1;
      window1 = x.at + 10;
    }
  } finally {
    census.off();
    delete a._cleanup;
  }
  // the voices' lives
  const sources = (set) => [...set].filter((n) => n instanceof AudioScheduledSourceNode);
  const marks = [];
  let early = 0;
  let endless = 0;
  for (const v of voices) {
    let t0 = Infinity;
    let t1 = -Infinity;
    for (const n of sources(v.set)) {
      const t = census.times.get(n);
      if (!t || t.t0 === null) continue;
      t0 = Math.min(t0, t.t0);
      t1 = Math.max(t1, endOf(n, t));
    }
    if (!Number.isFinite(t0)) continue;
    const srcT = census.times.get(v.src);
    if (srcT && srcT.t0 !== null && endOf(v.src, srcT) < t1 - 1e-3) early++;
    if (t1 === Infinity) endless++;
    marks.push([t0, 1, v.set.size], [t1, -1, v.set.size]);
  }
  marks.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  let alive = 0;
  let aliveNodes = 0;
  let peak = 0;
  let peakNodes = 0;
  let peakAt = 0;
  for (const [t, d, size] of marks) {
    alive += d;
    aliveNodes += d * size;
    if (t >= window0 && t <= window1) {
      peak = Math.max(peak, alive);
      if (aliveNodes > peakNodes) {
        peakNodes = aliveNodes;
        peakAt = t;
      }
    }
  }
  // the accounting
  const inst = insts.map(instanceNodes);
  const accounted = new Set();
  for (const v of voices) for (const n of v.set) accounted.add(n);
  for (const s of inst) for (const n of s) accounted.add(n);
  const unaccounted = [...census.created].filter((n) => !accounted.has(n));
  const kinds = {};
  for (const n of unaccounted) kinds[n.constructor.name] = (kinds[n.constructor.name] ?? 0) + 1;
  const made = new Set(census.created);
  let foreign = 0;
  for (const v of voices) for (const n of v.set) if (!made.has(n) && !inst.some((s) => s.has(n))) foreign++;
  a.dispose();
  return {
    voices: peak, voiceNodes: peakNodes, peakAt: +peakAt.toFixed(2), instanceNodes: Math.max(...inst.map((s) => s.size)), instanceTotal: inst.reduce((s, x2) => s + x2.size, 0),
    created: census.created.size, cleanups: voices.length, unaccounted: unaccounted.length, unaccountedKinds: kinds, foreign, early, endless,
  };
}

// ---------------------------------------------------------------------------------------------
// CombatMusic with a level's soundtrack (no rendering: the requests and sections)
// ---------------------------------------------------------------------------------------------

async function combatMusicFlow() {
  const off = new OfflineAudioContext(2, SR, SR);
  const a = new AudioSystem({ context: off });
  await a.unlock();
  await a._vqModule();
  // (the gate: both tracks' renders first, as a level primes its soundtrack at build)
  await a.primeMusic('siege');
  await a.primeMusic('dragon');
  const out = [];
  const snap = (label) => {
    out.push({ label, track: a.musicTrack, playing: a._music?.track ?? null, section: a.musicSection, pending: a._music?.pending ?? null, wanted: a._sectionWanted });
    return out[out.length - 1];
  };
  const step = (cm, secs, engaged, boss) => {
    for (let t = 0; t < secs; t += 0.05) {
      cm.update(0.05, engaged, boss);
      a._voices = 0;
      // the scheduler runs on (time stands still offline: the clock is the steps')
      if (a._music) a._music.lastBeat = Math.max(a._music.lastBeat, 3); // past the first bar line
    }
  };
  a.startMusic({ track: 'siege', fade: 0.1 });
  if (a._music?.track !== 'siege') throw new Error('combatMusicFlow: siege did not start');
  const cm = new CombatMusic(a, { soundtrack: { explore: 'siege', battle: 'siege', boss: 'dragon' } });
  const inst0 = a._music;
  step(cm, 0.3, false, false);
  const s0 = snap('explore: siege A');
  step(cm, 1.2, true, false);
  const s1 = snap('engaged 1.2 s: siege → B at the next bar, same instance');
  const sameInstance = a._music === inst0;
  step(cm, 4.5, false, false);
  const s2 = snap('calm 4.5 s: siege → A');
  step(cm, 0.2, true, true);
  const s3 = snap('boss: dragon A');
  cm.setPhase(2);
  const s4 = snap('phase 2: dragon → B');
  cm.setPhase(3);
  const s5 = snap('phase 3: dragon → C');
  // the old behaviour: a level without a soundtrack
  const b = new AudioSystem({ context: new OfflineAudioContext(2, SR, SR) });
  await b.unlock();
  b.startMusic({ track: 'emberfall', fade: 0.1 });
  const cm2 = new CombatMusic(b, {});
  for (let t = 0; t < 1.2; t += 0.05) cm2.update(0.05, true, false);
  const o1 = { track: b.musicTrack, section: b.musicSection };
  for (let t = 0; t < 0.2; t += 0.05) cm2.update(0.05, true, true);
  cm2.setPhase(2);
  const o2 = { track: b.musicTrack, wanted: b._sectionWanted };
  cm2.setPhase(3);
  const o3 = { track: b.musicTrack, wanted: b._sectionWanted };
  const ok = s0.track === 'siege' && s0.section === 'A'
    && s1.track === 'siege' && (s1.pending === 'B' || s1.section === 'B') && sameInstance
    && s2.track === 'siege' && (s2.pending === 'A' || (s2.section === 'A' && !s2.pending))
    && s3.track === 'dragon' && s3.playing === 'dragon' && s3.wanted !== 'B'
    && s4.wanted === 'B' && s5.wanted === 'C'
    && o1.track === 'battle' && o1.section === 'A' && o2.track === 'boss' && o2.wanted === 'B' && o3.wanted === 'B';
  return { ok, steps: out, sameInstance, old: { battle: o1, phase2: o2, phase3: o3 } };
}

/**
 * The sections AudioSystem accepts for each Vanquish track before its module has arrived
 * (`setMusicSection`) are the sections of the module's scores.
 */
async function sectionTable() {
  const mod = await import('../src/engine/audio/VanquishAudio.js');
  const a = new AudioSystem({ context: new OfflineAudioContext(2, SR, SR) });
  await a.unlock();
  const bad = [];
  for (const [track, def] of Object.entries(mod.SCORE_TRACKS)) {
    for (const k of [...Object.keys(def.sections), 'Z']) {
      a._musicTrackWanted = track;
      a._sectionWanted = null;
      a.setMusicSection(k);
      if ((a._sectionWanted === k) !== (k !== 'Z')) bad.push(`${track} ${k}`);
    }
  }
  const tracks = Object.keys(mod.SCORE_TRACKS).join();
  const ok = bad.length === 0 && tracks === 'dread,siege,ascent,dragon,festival,triumph' && MUSIC_TRACKS.slice(3).join() === tracks;
  a.dispose();
  return { ok, bad, tracks };
}

// ---------------------------------------------------------------------------------------------
// The character report: what each section is made of (read from its score) and how it sounds
// (read from its render) — numbers to compare two versions of the scores by, not a check
// ---------------------------------------------------------------------------------------------

/**
 * A chord's quality from its pitch classes: the root that explains the most notes as root, third,
 * fifth, seventh or ninth gives 'minor', 'major', 'dim' or 'aug'; without a third and without a
 * minor second or tritone it is 'open' (a fifth, a fourth, an octave pedal), otherwise 'cluster'.
 * `dissonant`: a minor second (or major seventh) or a tritone among its notes.
 * @param {number[]} notes MIDI
 */
function chordClass(notes) {
  const pcs = [...new Set(notes.map((m) => ((m % 12) + 12) % 12))];
  const lowest = ((Math.min(...notes) % 12) + 12) % 12;
  const ic = new Set();
  for (const p of pcs) for (const q of pcs) if (p !== q) ic.add(Math.min((q - p + 12) % 12, (p - q + 12) % 12));
  const dissonant = ic.has(1) || ic.has(6);
  let best = null;
  for (const r of pcs) {
    const iv = new Set(pcs.map((p) => (p - r + 12) % 12));
    const third = iv.has(3) ? 3 : iv.has(4) ? 4 : 0;
    const fifth = iv.has(7) ? 7 : third === 3 && iv.has(6) ? 6 : third === 4 && iv.has(8) ? 8 : 0;
    const fits = [...iv].filter((i) => i === 0 || i === third || i === fifth || i === 10 || i === 11 || i === 2).length;
    const score = (third ? 4 : 0) + (fifth ? 2 : 0) + fits - (iv.size - fits) * 2 + (r === lowest ? 0.5 : 0);
    if (!best || score > best.score) best = { score, third, fifth, iv };
  }
  let cls = 'cluster';
  if (best.third === 3 && best.fifth === 7) cls = 'minor';
  else if (best.third === 4 && best.fifth === 7) cls = 'major';
  else if (best.third === 3 && best.fifth === 6) cls = 'dim';
  else if (best.third === 4 && best.fifth === 8) cls = 'aug';
  else if (!best.third && !dissonant) cls = 'open';
  return { cls, dissonant };
}

const NOTE_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const noteName = (m) => `${NOTE_NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;

/**
 * What a score section is made of: its tempo; the duration-weighted mean MIDI pitch and the range
 * of its melody (the `lead: true` events; without them the melodic kinds: single lines — the low
 * brass doubling a line an octave down is not counted); its harmony (the harmony stem's events with
 * notes, weighted by their beats): the share of minor + diminished among the triads, every class's
 * share and the share with a minor second or a tritone; the share of its pitched notes at C5 or
 * above; percussion hits per bar (of which low: timpani, the great drum and the taiko).
 * @param {{ events: any[], lengthBeats: number, bpb?: number, bpm?: number }} s
 */
function scoreCharacter(s) {
  const bars = s.lengthBeats / (s.bpb ?? 4);
  const marked = s.events.some((e) => e.lead);
  let mw = 0;
  let ms = 0;
  let lo = Infinity;
  let hi = -Infinity;
  const harm = { minor: 0, major: 0, dim: 0, aug: 0, open: 0, cluster: 0 };
  let harmBeats = 0;
  let dissBeats = 0;
  let notes = 0;
  let high = 0;
  let hits = 0;
  let low = 0;
  for (const ev of s.events) {
    const g = stemOf(ev);
    if (g === 'drums') {
      hits++;
      if (ev.kind === 'timp' || (ev.kind === 'drum' && (ev.type === 'great' || ev.type === 'taiko')) || (ev.big && (ev.kind === 'taiko' || ev.kind === 'wardrum'))) low++;
      continue;
    }
    const pitches = ev.notes ?? (ev.midi !== undefined ? [ev.midi] : []);
    notes += pitches.length;
    high += pitches.filter((m) => m >= 72).length;
    if ((marked ? ev.lead : g === 'melody') && ev.midi !== undefined) {
      const w = ev.dur ?? 1;
      mw += w;
      ms += w * ev.midi;
      lo = Math.min(lo, ev.midi);
      hi = Math.max(hi, ev.midi);
    }
    if (g === 'harmony' && ev.notes) {
      const { cls, dissonant } = chordClass(ev.notes);
      harm[cls] += ev.dur;
      harmBeats += ev.dur;
      if (dissonant) dissBeats += ev.dur;
    }
  }
  const triads = harm.minor + harm.major + harm.dim + harm.aug;
  return {
    bpm: s.bpm, bars,
    melodyMidi: mw ? ms / mw : null,
    melodyRange: mw ? `${noteName(lo)}–${noteName(hi)}` : null,
    minorDim: triads ? (harm.minor + harm.dim) / triads : null,
    harmony: Object.fromEntries(Object.entries(harm).map(([k, v]) => [k, harmBeats ? v / harmBeats : 0])),
    dissonant: harmBeats ? dissBeats / harmBeats : 0,
    high: notes ? high / notes : 0,
    hitsPerBar: hits / bars,
    lowHitsPerBar: low / bars,
  };
}

/** One character row: the score's numbers, the render's centroid and low band, the voices, the loudness. */
function characterRow(s, m, cost, songI) {
  return { ...scoreCharacter(s), centroid: m.centroid, lowShare: m.lowShare, voices: cost?.voices ?? null, rel: m.integrated - songI };
}

/** A character row as one line. */
function characterLine(c) {
  if (c === 'same') return 'unchanged';
  const pct = (x) => (x === null ? '—' : `${Math.round(x * 100)} %`);
  const h = c.harmony;
  return `${c.bpm} bpm · melody mean MIDI ${c.melodyMidi === null ? '—' : `${fmt(c.melodyMidi)} (${c.melodyRange})`}`
    + ` · minor+dim ${pct(c.minorDim)} of triads (minor ${pct(h.minor)}, dim ${pct(h.dim)}, major ${pct(h.major)}, open ${pct(h.open)}, cluster ${pct(h.cluster)} of harmony beats; m2 / tritone ${pct(c.dissonant)})`
    + ` · notes ≥ C5 ${pct(c.high)} · centroid ${fmt(c.centroid, 0)} Hz · < 250 Hz ${pct(c.lowShare)}`
    + ` · percussion ${fmt(c.hitsPerBar)} hits/bar (low ${fmt(c.lowHitsPerBar)}) · voices ≤ ${c.voices} · ${fmt(c.rel)} LU vs song`;
}

// ---------------------------------------------------------------------------------------------
// AudioDirector: the crowd and the blaze (stubs for the world; no rendering)
// ---------------------------------------------------------------------------------------------

function directorTest() {
  const amb = [];
  const stub = {
    audio: /** @type {any} */ ({ setAmbience: (l) => amb.push({ ...l }) }),
    lighting: /** @type {any} */ ({ nightFactor: 0 }),
    weather: /** @type {any} */ ({ factor: () => 0 }),
    tileMap: /** @type {any} */ ({ forEachTile: () => {} }),
  };
  const group = { present: true };
  const blazes = [
    blazeOf({ type: 'fire', x: 10, z: 10, opts: { kind: 'blaze', size: 1.5 } }),
    blazeOf({ type: 'house', x: 16, z: 10, opts: { burning: 1 } }, group),
    blazeOf({ type: 'fire', x: 12, z: 12, opts: { kind: 'brazier' } }),
  ];
  // (as Npc: `panicking` / `cowering` the siege package's getters — panic / cower, there, not
  // talking (panic), not held by a script, not calmed)
  const npc = (x, z, behaviour, extra = {}) => {
    const n = { position: { x, z }, present: true, directed: false, talking: false, behaviour, ...extra };
    return { ...n, panicking: n.behaviour === 'panic' && n.present && !n.talking && !n.directed, cowering: n.behaviour === 'cower' && n.present && !n.directed };
  };
  const npcs = [npc(11, 11, 'panic'), npc(13, 9, 'panic'), npc(9, 13, 'cower'), npc(10, 10, 'wander'), npc(12, 10, 'panic', { directed: true }), npc(14, 14, 'panic', { present: false }), npc(10, 12, 'panic', { talking: true })];
  const focus = { x: 11, y: 0, z: 11 };
  const d = new AudioDirector({ ...stub, blazes, npcs, focus });
  const listener = { x: 200, y: 0, z: 200 }; // (the player far away: the new layers follow the focus)
  const near = { ...d.compute(listener) };
  focus.x = 120;
  focus.z = 120;
  const far = { ...d.compute(listener) };
  focus.x = 11;
  focus.z = 11;
  group.present = false;
  const houseGone = { ...d.compute(listener) };
  group.present = true;
  // hostile level data: a prototype name as a kind, a string as a size, an out-of-range burning
  const hostile = [
    blazeOf({ type: 'fire', x: 1, z: 1, opts: { kind: '__proto__', size: 'huge' } }),
    blazeOf({ type: 'house', x: 1, z: 1, opts: { burning: 7 } }),
    blazeOf({ type: 'house', x: 1, z: 1, opts: { burning: 0 } }),
    blazeOf({ type: 'fire', x: NaN, z: 1, opts: {} }),
    blazeOf({ type: 'tree', x: 1, z: 1 }),
  ];
  // a level with neither (Emberfall): 0 and 0, the campfire crackle as before
  const plain = new AudioDirector({ ...stub, fires: [{ x: 3, z: 3 }] });
  const pl = { ...plain.compute({ x: 3, y: 0, z: 3 }) };
  const ok = near.crowd > 0.3 && near.blaze > 0.5 && near.fire >= 0.8
    && far.crowd === 0 && far.blaze === 0
    && houseGone.blaze < near.blaze - 0.05
    && hostile[0] && hostile[0].roar === 1 && hostile[0].crackle === 1
    && hostile[1] && hostile[1].roar === 2.2 && hostile[2] === null && hostile[3] === null && hostile[4] === null
    && pl.crowd === 0 && pl.blaze === 0 && Math.abs(pl.fire - 0.9) < 1e-9;
  const r2 = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(3) : v]));
  return { ok, near: r2(near), far: r2(far), houseGone: r2(houseGone), hostile, plain: r2(pl) };
}

// ---------------------------------------------------------------------------------------------
// Analysis
// ---------------------------------------------------------------------------------------------

/** @type {any} */
let results = null;
const renders = {};

/** Run `fn` over `items`, `n` at a time (renders: their audio renders in parallel off the main thread). */
async function pool(items, n, fn) {
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
  return out;
}

/**
 * Every music item an AudioSystem class plays: the song (its intro skipped by `cut`), battle and
 * boss A / B, every section of the six tracks — with one loop's seconds and its events.
 */
async function layout(AS = AudioSystem) {
  const a = new AS({ context: new OfflineAudioContext(2, SR, SR) });
  await a.unlock();
  await a._vqModule();
  const items = [];
  const introS = (a._intro.lengthBeats * 60) / a.bpm;
  const mainS = (a._main.lengthBeats * 60) / a.bpm;
  items.push({ key: 'emberfall', track: 'emberfall', sec: null, ref: true, seconds: introS + mainS, cut: introS, events: a._main.events, bpm: a.bpm });
  for (const track of ['battle', 'boss', ...VQ_TRACKS]) {
    const tr = a._combatTrack(track);
    for (const [sec, s] of Object.entries(tr.sections)) {
      if ((track === 'battle' || track === 'boss') && sec !== 'A' && sec !== 'B') continue;
      items.push({ key: `${track} ${sec}`, track, sec, ref: track === 'battle' || track === 'boss', seconds: (s.lengthBeats * 60) / (s.bpm ?? tr.bpm), cut: 0, events: s.events, section: s, title: tr.title, bpm: s.bpm ?? tr.bpm });
    }
  }
  a.dispose();
  return items;
}

/** A render's channels after `cut` seconds. */
const after = (r, cut) => (cut ? { L: r.L.subarray(Math.floor(cut * SR)), R: r.R.subarray(Math.floor(cut * SR)) } : r);

/**
 * One music item measured: the mix (one loop, or `sec`) with its loudness and spectrum, the lead's
 * clarity from its two stems (compressor neutralised), the notes skipped, the scheduler's longest
 * call; `AS` another copy's AudioSystem.
 */
async function measureItem(it, { AS = AudioSystem, store = '' } = {}) {
  const seconds = (SEC_ARG || it.seconds) + it.cut;
  const sched = newSched();
  const full = await renderSection(it.track, it.sec, seconds, { AS, sched });
  const seg = after(full, it.cut);
  renders[`${it.key}${store}`] = seg;
  const m = measure(seg.L, seg.R, { music: true });
  m.missed = full.extra.missed;
  m.schedMaxMs = sched.maxMs;
  m.schedMsPerSec = sched.totalMs / seconds;
  const rule = leadRule(it.events);
  m.leadMarked = rule.marked;
  if (it.events.some(rule.isLead)) {
    const lead = await renderSection(it.track, it.sec, seconds, { AS, neutral: true, keep: rule.isLead });
    const rest = await renderSection(it.track, it.sec, seconds, { AS, neutral: true, keep: (e) => !rule.isLead(e) });
    m.clarity = clarityOf(after(lead, it.cut), after(rest, it.cut));
    m.routing = { lead: lead.extra.routing, rest: rest.extra.routing };
    m.missed += lead.extra.missed + rest.extra.missed;
  } else m.clarity = null;
  if (STEMS) {
    // (the melody stem: the section's lead — its `lead: true` events, a brass or string melody
    // among them; else the melodic kinds — and the other stems without it; 12 s from the lead's
    // first note — dread A's flute enters at beat 16 —, each against the mix over the same 12 s)
    const group = (e) => (rule.isLead(e) ? 'melody' : stemOf(e) === 'melody' ? 'harmony' : stemOf(e));
    const leads = it.events.filter(rule.isLead).map((e) => e.beat);
    const from = it.cut + (leads.length ? (Math.min(...leads) * 60) / it.bpm : 0);
    const to = Math.min(seconds, from + 12);
    const win = (r) => ({ L: r.L.subarray(Math.floor(from * SR), Math.floor(to * SR)), R: r.R.subarray(Math.floor(from * SR), Math.floor(to * SR)) });
    const mixI = measure(win(full).L, win(full).R, { music: true }).integrated;
    m.stems = {};
    m.stemsFrom = +(from - it.cut).toFixed(2);
    for (const stem of Object.keys(STEM_KINDS)) {
      const st = await renderSection(it.track, it.sec, to, { AS, keep: (e) => group(e) === stem });
      const sm = win(st);
      m.stems[stem] = +(measure(sm.L, sm.R, { music: true }).integrated - mixI).toFixed(1);
    }
  }
  return m;
}

/**
 * Prime the music of every track (before any music is rendered: a score track starts only once its
 * renders are there), one after another: the wall and main-thread time, the bytes and buffers each
 * added, the longest block, whether it is ready; the keys (VanquishAudio.js `musicKeys`, when it
 * exists).
 */
async function primeAll(AS = AudioSystem) {
  const a = new AS({ context: new OfflineAudioContext(2, SR, SR) });
  await a.unlock();
  const mod = /** @type {any} */ (await a._vqModule());
  const out = { tracks: {}, musicKeys: typeof mod.musicKeys === 'function', after: null };
  for (const t of VQ_TRACKS) {
    if (!a.primeMusic) {
      out.tracks[t] = { ok: true, failed: [], ms: 0, mainMs: 0, bytes: 0, buffers: 0, ready: true, keys: null, absent: true };
      continue;
    }
    const m0 = musicStats(a);
    const t0 = performance.now();
    const r = await a.primeMusic(t);
    const ms = performance.now() - t0;
    const m1 = musicStats(a);
    let keys = null;
    if (out.musicKeys) {
      try {
        const k = await mod.musicKeys(t);
        keys = k ? [...k].length : 0;
      } catch (err) {
        keys = -1;
        console.error('[vq_audio] musicKeys:', err);
      }
    }
    out.tracks[t] = {
      ok: !!r?.ok, failed: r?.failed ?? ['(no result)'], ms, mainMs: m1.mainMs - m0.mainMs, bytes: m1.bytes - m0.bytes,
      buffers: m1.buffers - m0.buffers, ready: a.musicReady ? a.musicReady(t) : true, keys,
    };
  }
  out.after = { ...musicStats(a) };
  a.dispose();
  return out;
}

async function analyse(onProgress = (s) => {}) {
  const t0 = performance.now();
  const res = {
    music: {}, ref: {}, sfx: {}, refSfx: {}, amb: {}, scenes: {}, tracks: {}, checks: {}, character: {}, cost: {}, crossfades: {}, stop: {},
    rtf: null, priming: null, ms: 0, phases: {},
  };
  // (the seconds each part took: res.phases)
  let lapAt = performance.now();
  const lap = (name) => {
    const now = performance.now();
    res.phases[name] = Math.round(now - lapAt);
    lapAt = now;
  };
  UNKNOWN_KINDS.clear();
  const mod = await import('../src/engine/audio/VanquishAudio.js');
  // the renders of every sound, timed one after another before any music primes or plays (a score
  // track's start would render them all at once)
  const primeWall = {};
  const primeMain = {};
  const prime = new AudioSystem({ context: new OfflineAudioContext(2, SR, SR) });
  await prime.unlock();
  if (part('sfx') || part('amb')) {
    onProgress('sound renders');
    for (const name of ['walla', 'cry', 'timber', ...VQ_SFX_NAMES]) {
      const m0 = sfxStats(prime).mainMs;
      primeWall[name] = await prime.primeSfx([name]);
      primeMain[name] = sfxStats(prime).mainMs - m0;
    }
  }
  res.prime = { wall: primeWall, main: primeMain };
  lap('sound renders');
  const music = part('music') || ONLY === 'cost';
  // the music's renders: all six tracks before any music work
  if (music) {
    onProgress('music renders');
    res.priming = await primeAll();
    lap('music renders');
  }
  // the items: the song, battle / boss, the sections
  const items = await layout();
  if (part('music')) {
    onProgress('music');
    const refs = items.filter((it) => it.ref);
    const secs = items.filter((it) => !it.ref);
    let done = 0;
    const rows = await pool([...refs, ...secs], PAR, async (it) => {
      const m = await measureItem(it);
      onProgress(`music ${++done}/${refs.length + secs.length} (${it.key})`);
      return m;
    });
    [...refs, ...secs].forEach((it, i) => { (it.ref ? res.ref : res.music)[it.key] = rows[i]; });
    lap('music');
  }
  const songI = res.ref.emberfall?.integrated ?? -18.5;
  for (const m of Object.values(res.music)) m.rel = m.integrated - songI;
  // the score: build times, structure, every section
  if (music) for (const track of VQ_TRACKS) {
    const probe = new AudioSystem({ context: new OfflineAudioContext(2, SR, SR) });
    await probe.unlock();
    await probe._vqModule();
    const tb = performance.now();
    const tr = probe._combatTrack(track);
    const buildMs = performance.now() - tb;
    const issues = [];
    let events = 0;
    for (const [key, s] of Object.entries(tr.sections)) {
      events += s.events.length;
      issues.push(...(s.issues ?? []).map((x) => `${key}: ${x}`));
      for (const ev of s.events) {
        if (!(ev.beat >= 0 && ev.beat < s.lengthBeats)) issues.push(`${key}: event at beat ${ev.beat}`);
        if (ev.dur !== undefined && ev.beat + ev.dur > s.lengthBeats + 1e-6) issues.push(`${key}: ${ev.kind} ends at ${ev.beat + ev.dur} > ${s.lengthBeats}`);
        stemOf(ev);
      }
    }
    res.tracks[track] = { title: tr.title, bpm: tr.bpm, sections: Object.keys(tr.sections), events, buildMs, issues,
      lengths: Object.fromEntries(Object.entries(tr.sections).map(([k, s]) => [k, +((s.lengthBeats * 60) / (s.bpm ?? tr.bpm)).toFixed(1)])) };
    probe.dispose();
  }
  // the cost: voices and nodes per section (two loops), the crossfades
  if (music) {
    onProgress('cost');
    for (const it of items) res.cost[it.key] = await costScan(it.track, it.sec, { span: it.cut + (it.seconds - it.cut) * 2 });
    for (const x of CROSSFADES) {
      // (at the old section's busiest moment of its first loop)
      const first = await costScan(x.from, x.sec, { span: items.find((it) => it.key === `${x.from} ${x.sec}`).seconds });
      x.at = Math.max(1, first.peakAt);
      res.crossfades[x.key] = { ...(await costScan(x.from, x.sec, { x })), at: x.at, why: x.why };
    }
    lap('cost');
  }
  // the render cost (the timing gates: run alone): RTF best of 2 against Emberfall's, the longest scheduling call
  if (ONLY === 'cost') {
    onProgress('render cost');
    const rtf = { emberfall: null, sections: {}, crossfades: {} };
    const best = async (fn, seconds) => {
      const runs = [];
      for (let i = 0; i < 2; i++) {
        const sched = newSched();
        const r = await fn(sched);
        runs.push({ rtf: r.renderMs / 1000 / seconds, schedMaxMs: sched.maxMs, each: sched.each });
      }
      // (the longest call, best of 2 call by call: the paced runs make the same calls in the same
      // order, so a call that only one run caught long — preempted, a collection — is not the code's)
      const [p, q] = runs.map((x) => x.each);
      const schedMaxMs = p.length === q.length ? Math.max(0, ...p.map((d, i) => Math.min(d, q[i]))) : Math.min(...runs.map((x) => x.schedMaxMs));
      for (const x of runs) delete x.each;
      return { rtf: Math.min(...runs.map((x) => x.rtf)), schedMaxMs, schedRawMs: runs.map((x) => +x.schedMaxMs.toFixed(2)), runs };
    };
    // paced as in play (renderPaced): Emberfall before and after the sections and the crossfades —
    // the limit from its best run of the four; `emberfall.drift`: its later best against its first
    // (whether the page rendered slower as it aged)
    const song = items.find((it) => it.key === 'emberfall');
    const songPaced = () => best((sched) => renderPaced('emberfall', null, song.seconds, { sched }), song.seconds);
    const first = await songPaced();
    for (const it of items.filter((x) => !x.ref)) {
      onProgress(`render cost ${it.key}`);
      rtf.sections[it.key] = await best((sched) => renderPaced(it.track, it.sec, it.seconds, { sched }), it.seconds);
    }
    // (a crossfade's RTF over its 10 s after the switch, both instances, not the old section's lead-in)
    for (const x of CROSSFADES) rtf.crossfades[x.key] = await best(async (sched) => { const r = await renderPaced(x.from, x.sec, x.at + 10, { sched, x }); return { renderMs: r.windowMs }; }, 10);
    const last = await songPaced();
    rtf.emberfall = { ...(last.rtf < first.rtf ? last : first), runs: [...first.runs, ...last.runs], drift: last.rtf / first.rtf };
    // ungated, after them: the RTF of the loop scheduled before the render (renderSection, one run):
    // what an offline render of a whole loop costs — every voice of it in the graph from the first sample
    onProgress('render cost: prescheduled');
    const pre = async (track, sec, seconds) => (await renderSection(track, sec, seconds)).renderMs / 1000 / seconds;
    rtf.emberfall.pre = await pre('emberfall', null, song.seconds);
    for (const it of items.filter((x) => !x.ref)) rtf.sections[it.key].pre = await pre(it.track, it.sec, it.seconds);
    res.rtf = rtf;
    lap('render cost');
  }
  // the stop probe
  if (part('music') || ONLY === 'stop') {
    onProgress('stop probe');
    const out = await pool(STOP_PROBE, PAR, ([t, s]) => stopProbe(t, s));
    STOP_PROBE.forEach(([t, s], i) => { res.stop[`${t} ${s}`] = out[i]; });
    lap('stop probe');
  }
  // the regression probes of the instruments
  if (part('music') || ONLY === 'probes') {
    onProgress('probes: legato');
    const legato = await legatoProbe();
    const slurCut = await slurCutProbe();
    const lament = await lamentProbe();
    onProgress('probes: far drums, tails, rolls');
    const farNear = await farNearProbe();
    const tails = await tailProbe();
    const played = await playedTails();
    const rolls = await rollProbe(items);
    const arrivals = await rollArrivals();
    res.probes = { legato, slurCut, lament, farNear, tails, played, rolls, arrivals };
    lap('probes');
  }
  // the character report
  if (part('music')) {
    onProgress('character');
    for (const it of items.filter((x) => !x.ref)) {
      res.character[it.key] = { now: characterRow(it.section, res.music[it.key], res.cost[it.key], songI) };
    }
  }
  // sound effects
  if (part('sfx')) {
    for (const [name, vol] of Object.entries(PEACEFUL_VOL)) {
      const r = await render(4, (a) => { a._voices = 0; a.playSfx(/** @type {any} */ (name), { delay: 0.05, volume: vol }); });
      renders[name] = r;
      res.refSfx[name] = { role: 'peaceful', ...measure(r.L, r.R) };
      res.refSfx[name].rel = res.refSfx[name].mMax - songI;
    }
    res.harshRef = Math.max(...Object.keys(PEACEFUL_VOL).map((n) => res.refSfx[n].harshDb));
    lap('peaceful sounds');
  }
  if (part('sfx')) for (const role of Object.keys(REF_SFX)) {
    for (const name of REF_SFX[role]) {
      const r = await render(4, (a) => { a._voices = 0; a.playSfx(name, { delay: 0.05 }); });
      renders[name] = r;
      res.refSfx[name] = { role, ...measure(r.L, r.R) };
      res.refSfx[name].rel = res.refSfx[name].mMax - songI;
    }
  }
  // every buffer's level in the 20 ms before its fade-out begins, against its peak: a tail still
  // ringing there is cut (≤ −30 dB under a short fade, ≤ −20 dB under a fade of 0.2 s or more)
  res.ends = {};
  for (const name of ['walla', 'cry', 'timber', ...VQ_SFX_NAMES]) {
    if (!part('sfx') && !part('amb')) break;
    const bufs = prime._vqBuffersOf(name) ?? [];
    let worst = -Infinity;
    let fade = 0.06;
    for (const b of bufs) {
      if (!b) continue;
      const sr = b.sampleRate;
      fade = Math.max(0.06, Math.min(0.35, (b.duration + (name === 'walla' ? 0.5 : 0)) * 0.12));
      let peak = 0;
      let e = 0;
      let n = 0;
      const i1 = b.length - Math.round(fade * sr);
      const i0 = Math.max(0, i1 - Math.round(0.02 * sr));
      for (let c = 0; c < b.numberOfChannels; c++) {
        const d = b.getChannelData(c);
        for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
        for (let i = i0; i < i1; i++) { e += d[i] * d[i]; n++; }
      }
      worst = Math.max(worst, DB(Math.sqrt(e / Math.max(1, n)) / (peak + 1e-12)));
    }
    res.ends[name] = { db: worst, limit: fade >= 0.2 ? -20 : -30 };
  }
  if (part('sfx')) {
    onProgress('sfx');
    const out = await pool(VQ_SFX_NAMES, PAR, (name) => renderSfx(name));
    VQ_SFX_NAMES.forEach((name, i) => {
      const r = out[i];
      renders[name] = r.wet;
      const m = measure(r.wet.L, r.wet.R);
      const d = measure(r.dry.L, r.dry.R);
      res.sfx[name] = { role: ROLE[name], ...m, dryPeakDb: d.peakDb, dryTpDb: d.tpDb, dryTailDb: d.tailDb, nodes: r.nodes, started: r.started, primeMs: primeMain[name], rel: m.mMax - songI };
    });
    lap('sfx');
  }
  res.primeTotalMs = Object.values(primeMain).reduce((s, x) => s + x, 0);
  res.primeWallMs = Object.values(primeWall).reduce((s, x) => s + x, 0);
  const sfxNow = sfxStats(prime);
  res.bufferKB = Math.round(sfxNow.bytes / 1024);
  res.maxBlockMs = sfxNow.maxBlockMs;
  prime.dispose();
  // ambience
  if (part('amb')) {
    onProgress('ambience');
    const out = await pool([...AMBIENCE_LAYERS], PAR, (layer) => renderAmbience(layer));
    AMBIENCE_LAYERS.forEach((layer, i) => {
      const r = out[i];
      renders[`ambience ${layer}`] = r;
      const m = measure(r.L.subarray(SR * 2), r.R.subarray(SR * 2), { music: true });
      res.amb[layer] = { ...m, rel: m.integrated - songI, sources: r.extra };
    });
    lap('ambience');
  }
  // scenes
  if (!ONLY) for (const key of Object.keys(SCENES)) {
    onProgress(`scene ${key}`);
    const [full, alone] = await Promise.all([renderScene(key, true), renderScene(key, false)]);
    renders[`scene ${key}`] = full;
    const m = measure(full.L, full.R);
    const grFull = full.extra;
    const grMusic = alone.extra;
    const mean = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
    // (the first 0.5 s left out of the maximum: every layer and the music start together there)
    const settled = grFull.slice(4);
    const iMax = 4 + settled.indexOf(Math.min(...settled));
    res.scenes[key] = { ...m, grMeanFull: -mean(grFull), grMaxFull: -Math.min(...settled), grMaxAt: +((iMax + 1) * 0.1).toFixed(1), grMeanMusic: -mean(grMusic), pump: mean(grMusic) - mean(grFull) };
  }
  lap('scenes');
  res.flow = !ONLY || ONLY === 'music' ? await combatMusicFlow() : { ok: false, steps: [], old: null };
  res.sections = await sectionTable();
  res.director = directorTest();
  lap('flow, sections, director');
  // the stem groups: every kind the module declares and every kind the scores emit
  for (const k of mod.SCORE_KINDS ?? []) stemOf({ kind: k });
  res.unknownKinds = [...UNKNOWN_KINDS];
  if (res.unknownKinds.length) console.error(`[vq_audio] score kinds without a stem group (STEM_KINDS): ${res.unknownKinds.join(', ')}`);
  // checks
  const C = res.checks;
  const sfx = Object.entries(res.sfx);
  const mus = Object.entries(res.music);
  C['every VQ section, sound and layer renders finite (0 NaN)'] = [...mus, ...sfx, ...Object.entries(res.amb), ...Object.entries(res.scenes)].every(([, m]) => m.nan === 0);
  C['every score kind has a stem group (STEM_KINDS)'] = res.unknownKinds.length === 0;
  if (music) {
    C['the score: melodies on their bar lines, events inside their sections'] = Object.values(res.tracks).every((t) => t.issues.length === 0);
    const pr = res.priming;
    C['music renders: every track primed (ok, ready) before its first note'] = VQ_TRACKS.every((t) => pr.tracks[t].ok && pr.tracks[t].ready);
    C[`music renders: ≤ ${LIMITS.bytesPerTrack / MB} MB a track, longest main-thread block < ${LIMITS.maxBlockMs} ms`] = VQ_TRACKS.every((t) => pr.tracks[t].bytes <= LIMITS.bytesPerTrack) && pr.after.maxBlockMs < LIMITS.maxBlockMs;
    C[`cost: ≤ ${LIMITS.voices} voices alive (every section, two loops)`] = items.every((it) => res.cost[it.key].voices <= LIMITS.voices);
    C[`cost: voice nodes ≤ ${LIMITS.voiceNodes}, instance nodes ≤ ${LIMITS.instanceNodes} (every section and the crossfades)`] = [...Object.values(res.cost), ...Object.values(res.crossfades)].every((c) => c.voiceNodes <= LIMITS.voiceNodes && c.instanceNodes <= LIMITS.instanceNodes);
    C['cost: every node made belongs to a voice or its instance (no leak, no shared node in a voice)'] = [...Object.values(res.cost), ...Object.values(res.crossfades)].every((c) => c.unaccounted === 0 && c.foreign === 0 && c.endless === 0);
  }
  if (part('music')) {
    C['music: true peak ≤ −1 dBTP'] = mus.every(([, m]) => m.tpDb <= -1);
    C['music: every section within ±3 LU of Emberfall Evening (integrated)'] = mus.every(([, m]) => Math.abs(m.rel) <= 3);
    C[`music: < 250 Hz share ≤ ${LIMITS.low250.dark * 100} % (dark sections) / ${LIMITS.low250.bright * 100} % (the others), one loop`] = mus.every(([k, m]) => m.lowShare <= (DARK.has(k) ? LIMITS.low250.dark : LIMITS.low250.bright));
    C[`music: centroid ≥ ${LIMITS.centroid.dark} Hz (dark) / ${LIMITS.centroid.bright} Hz (the others), one loop`] = mus.every(([k, m]) => m.centroid >= (DARK.has(k) ? LIMITS.centroid.dark : LIMITS.centroid.bright));
    C[`music: the lead clear of the rest (200 Hz–4 kHz, median ≥ ${LIMITS.clarity.median} dB, 10th percentile ≥ ${LIMITS.clarity.p10} dB)`] = mus.every(([, m]) => !m.clarity || (m.clarity.median >= LIMITS.clarity.median && m.clarity.p10 >= LIMITS.clarity.p10));
    const missed = [...mus, ...Object.entries(res.ref)].reduce((s, [, m]) => s + (m.missed ?? 0), 0);
    res.missed = missed;
    C['music renders: no note skipped for a missing buffer (missed 0 after every render)'] = missed === 0;
    // the parity: every key a track plays is primed — with musicKeys, a non-empty key set per track
    // and no note missed over every section's whole loop (each event plays once)
    res.parity = res.priming.musicKeys ? { checked: true, ok: VQ_TRACKS.every((t) => res.priming.tracks[t].keys > 0) && missed === 0 } : { checked: false, ok: true, why: 'VanquishAudio.js has no musicKeys yet' };
    C['music renders: the keys played are the keys primed (musicKeys, when it exists)'] = res.parity.ok;
    C['CombatMusic: explore / battle sections on one track, boss phases A / B / C, the old levels unchanged'] = res.flow.ok;
  }
  if (Object.keys(res.stop).length) {
    const stops = Object.values(res.stop);
    C[`stop probe: nothing past the faders — ≤ ${LIMITS.stopLeakDb} dB left 6.35–9.5 s after stopMusic (fade 0.3 s at 6 s; the reverb a unit impulse)`] = stops.every((s) => s.leakOk);
    C[`stop probe: the hall's tail dies away (6.5–7.0 s at least ${LIMITS.stopSlopeDb} dB over 7.5–8.0 s)`] = stops.every((s) => s.slopeOk);
  }
  if (res.probes) {
    const P = res.probes;
    C[`legato: a slurred join dips ≤ ${LIMITS.legatoDipDb} dB (solo cello, horn, violins)`] = Object.values(P.legato).every((x) => x.slur.dip >= -LIMITS.legatoDipDb);
    C[`legato: a slur whose tied note a switch takes away ends on its own pitch (±${LIMITS.slurCutCents} cents over its last 20 ms; the tied note never played)`] = P.slurCut.waiting === 1 && P.slurCut.section === 'B' && Math.abs(P.slurCut.cents) <= LIMITS.slurCutCents;
    C[`far drums: a far great drum ≥ ${LIMITS.farUnderNearDb} dB under a near one, in all and below 120 Hz (dread, siege; reverb on)`] = Object.values(P.farNear).every((x) => x.under >= LIMITS.farUnderNearDb && x.underLow >= LIMITS.farUnderNearDb);
    // (a head that rings on in its tail ends there: the tail is gated, measured against the head)
    const metals = Object.values(P.tails).filter((x) => x.metal && !x.ringsOn);
    const heads = Object.values(P.tails).filter((x) => x.ringsOn);
    C[`tails: the cymbal and the tam-tam ≤ ${LIMITS.tailDb} dB where their buffers' end fade starts (a cymbal's head through its tail)`] = metals.length >= 3 && metals.every((x) => x.db <= LIMITS.tailDb)
      && heads.every((x) => P.tails[x.ringsOn]?.headOf && P.tails[x.ringsOn].db <= LIMITS.tailDb);
    C[`tails as played: a crash and a swell (playRendered) ≤ ${LIMITS.tailDb} dB where the tail's end fade starts, no step over ${LIMITS.tailStepDb} dB across 3.9–4.6 s (the head's hand-over to its tail)`] = ['crash', 'swell'].every((k) => P.played[k] && P.played[k].atFade <= LIMITS.tailDb && P.played[k].maxStep <= LIMITS.tailStepDb);
    const rolls = Object.values(P.rolls);
    C[`timpani rolls: the last stroke on the notated end (≤ ${LIMITS.rollMs} ms from the timpani's hit there, else from that end)`] = rolls.length >= 10 && rolls.every((x) => Math.abs(x.hitMs ?? x.offMs) <= LIMITS.rollMs);
    const arrivals = Object.values(P.arrivals);
    C[`timpani rolls: a stroke of the roll's pitch landing on it ≥ ${LIMITS.rollArrivalDb} dB over the roll alone (first 150 ms and 1 s)`] = arrivals.length >= 6 && arrivals.every((x) => x.over150 >= LIMITS.rollArrivalDb && x.over1s >= LIMITS.rollArrivalDb);
  }
  if (ONLY === 'cost' && res.rtf) {
    const lim = res.rtf.emberfall.rtf * LIMITS.rtfOverEmberfall;
    C[`render cost: RTF ≤ ${LIMITS.rtfOverEmberfall} × Emberfall's (best of 2, the sections and the crossfades)`] = [...Object.values(res.rtf.sections), ...Object.values(res.rtf.crossfades)].every((r) => r.rtf <= lim);
    C[`render cost: the longest single _scheduleMusic call ≤ ${LIMITS.schedMs} ms (best of 2, call by call)`] = [...Object.values(res.rtf.sections), ...Object.values(res.rtf.crossfades)].every((r) => r.schedMaxMs <= LIMITS.schedMs);
  }
  if (part('sfx')) {
    C['sfx: all 31 start'] = sfx.length === 31 && sfx.every(([, m]) => m.started);
    C[`sfx: ≤ ${NODE_BUDGET} nodes per play`] = sfx.every(([, m]) => m.nodes <= NODE_BUDGET);
    C['sfx: true peak ≤ −1 dBTP (reverb on and off)'] = sfx.every(([, m]) => m.tpDb <= -1 && m.dryTpDb <= -1);
    C['sfx: loudness (M max) inside the role windows'] = sfx.every(([, m]) => m.rel >= WINDOW[m.role][0] && m.rel <= WINDOW[m.role][1]);
    C['sfx: died away before the render ends (dry tail ≤ −60 dB)'] = sfx.every(([, m]) => m.dryTailDb <= -60);
    C['sfx: no tail cut by the fade-out (the loop and the fireball, which ends in its impact, excepted)'] = Object.entries(res.ends).every(([k, v]) => k === 'walla' || k === 'fireballFall' || v.db <= v.limit);
    C['sfx: < 40 Hz share ≤ 20 %'] = sfx.every(([, m]) => m.subShare <= 0.2);
    C[`sfx: 2–6 kHz ≤ the brightest peaceful sound + ${HARSH_OVER} dB`] = sfx.every(([, m]) => m.harshDb <= res.harshRef + HARSH_OVER);
  }
  C['AudioDirector: crowd from panicking villagers and blaze from fires near the focus; presence; hostile data; a plain level unchanged'] = res.director.ok;
  C['the sections AudioSystem accepts before VanquishAudio.js arrives are its scores\' (and its tracks are MUSIC_TRACKS\' last six)'] = res.sections.ok;
  if (part('amb')) C['ambience: the crowd\'s babble beds and the blaze\'s noises run'] = res.amb.crowd.sources >= 3 && res.amb.blaze.sources >= 3;
  if (part('amb')) C['ambience: crowd and blaze within the existing layers\' range (+3 LU)'] = ['crowd', 'blaze'].every((l) => res.amb[l].integrated <= Math.max(...['wind', 'birds', 'crickets', 'fire', 'water'].map((k) => res.amb[k].integrated)) + 3);
  if (!ONLY) C['scenes: true peak ≤ −1 dBTP, music pushed down ≤ 3 dB'] = Object.values(res.scenes).every((s) => s.tpDb <= -1 && s.pump <= 3);
  res.allOk = Object.values(C).every(Boolean);
  res.ms = Math.round(performance.now() - t0);
  return res;
}

// ---------------------------------------------------------------------------------------------
// The compare mode (`?old=<dir>`): the same measures with another copy of src/engine/audio
// ---------------------------------------------------------------------------------------------

/** The music measures of every item with the old copy and the current code, side by side. */
async function compareAnalyse(onProgress = (s) => {}) {
  const t0 = performance.now();
  const OLD = await loadAudioCopy(OLD_DIR);
  if (DIFF) return diffAnalyse(OLD, onProgress);
  const res = { mode: 'compare', old: OLD_DIR, rows: {}, character: {}, checks: {}, ms: 0, allOk: false };
  const codes = { old: OLD.AudioSystem, now: AudioSystem };
  const lay = {};
  for (const [name, AS] of Object.entries(codes)) {
    onProgress(`prime ${name}`);
    res[`priming_${name}`] = await primeAll(AS);
    lay[name] = await layout(AS);
  }
  const keys = [...new Set([...lay.old, ...lay.now].map((it) => it.key))];
  let done = 0;
  const jobs = keys.flatMap((key) => Object.keys(codes).map((name) => ({ key, name, it: lay[name].find((x) => x.key === key) })));
  const out = await pool(jobs, PAR, async ({ key, name, it }) => {
    if (!it) return null;
    const AS = codes[name];
    const m = await measureItem(it, { AS, store: name === 'old' ? ' (old)' : '' });
    m.cost = await costScan(it.track, it.sec, { AS, span: it.cut + (it.seconds - it.cut) * 2 });
    onProgress(`compare ${++done}/${jobs.length} (${key} ${name})`);
    return m;
  });
  jobs.forEach((j, i) => { (res.rows[j.key] ??= {})[j.name] = out[i]; });
  for (const name of Object.keys(codes)) {
    const songI = res.rows.emberfall?.[name]?.integrated ?? -18.5;
    for (const row of Object.values(res.rows)) if (row[name]) row[name].rel = row[name].integrated - songI;
    for (const it of lay[name].filter((x) => !x.ref)) {
      const m = res.rows[it.key]?.[name];
      if (m) (res.character[it.key] ??= {})[name] = characterRow(it.section, m, m.cost, songI);
    }
  }
  const all = Object.values(res.rows).flatMap((r) => Object.values(r)).filter(Boolean);
  res.checks['compare: every item renders with both codes, finite'] = jobs.every((j, i) => !j.it || (out[i] && out[i].nan === 0)) && keys.every((k) => res.rows[k].old && res.rows[k].now);
  res.allOk = Object.values(res.checks).every(Boolean) && all.length > 0;
  res.ms = Math.round(performance.now() - t0);
  return res;
}

/**
 * The identity proof (`&diff=1`): every music item (`sec` s, 20 by default) rendered K times with
 * each code, alternating — the WebAudio call trace of each (equal traces: the same graph) and the
 * samples (the best old / new pair against the worst pair of one code with itself); every VQ sound
 * and voice buffer compared variant by variant (≤ 1e-6).
 */
async function diffAnalyse(OLD, onProgress) {
  const t0 = performance.now();
  installTrace();
  const res = { mode: 'diff', old: OLD_DIR, rows: {}, sfx: {}, checks: {}, ms: 0, allOk: false };
  const seconds = SEC_ARG || 20;
  const items = await layout(AudioSystem);
  const one = async (AS, it) => {
    const off = new OfflineAudioContext(2, Math.ceil(SR * (seconds + it.cut)), SR);
    traceBegin(off);
    const a = new AS({ context: off, volume: 0.6 });
    await a.unlock();
    await a._vqModule();
    if (a.primeMusic) await a.primeMusic(it.track);
    a._musicTrackWanted = it.track;
    a._sectionWanted = it.sec;
    a.startMusic({ track: it.track, fade: 0.05 });
    preschedule(a, 0, seconds + it.cut);
    const trace = traceEnd();
    const p = off.startRendering();
    // (the main thread held until the render ends: no `onended` cleanup lands inside it at a
    // timing-dependent quantum)
    const ts = performance.now();
    while (off.currentTime < seconds + it.cut - 0.005 && performance.now() - ts < 60000) { /* spin */ }
    const buf = await p;
    a.dispose();
    return { ch: [buf.getChannelData(0), buf.getChannelData(1)], trace };
  };
  let done = 0;
  for (const it of items) {
    const olds = [];
    const news = [];
    for (let k = 0; k < K; k++) {
      olds.push(await one(OLD.AudioSystem, it));
      news.push(await one(AudioSystem, it));
    }
    const on = [];
    const same = [];
    for (const o of olds) for (const n of news) on.push(diffChannels(o.ch, n.ch));
    for (const list of [olds, news]) for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) same.push(diffChannels(list[i].ch, list[j].ch).maxDiff);
    const traces = new Set([...olds, ...news].map((r) => r.trace));
    const best = Math.min(...on.map((d) => d.maxDiff));
    const floor = Math.max(...same);
    res.rows[it.key] = {
      best, worst: Math.max(...on.map((d) => d.maxDiff)), floorMin: Math.min(...same), floorMax: floor,
      peak: Math.max(...on.map((d) => d.peak)), nonFinite: Math.max(...on.map((d) => d.nonFinite)),
      traceOld: olds[0].trace, traceNew: news[0].trace, traceSame: traces.size === 1,
      ok: traces.size === 1 && best <= Math.max(1e-6, floor),
    };
    onProgress(`diff ${++done}/${items.length} (${it.key})`);
  }
  // the sound and voice buffers
  const o = new OLD.AudioSystem();
  const n = new AudioSystem();
  await o.primeSfx();
  await n.primeSfx();
  let count = 0;
  for (const name of ['cry', 'walla', 'timber', ...VQ_SFX_NAMES]) {
    const bo = o._vqBuffersOf(name);
    const bn = n._vqBuffersOf(name);
    if (!bo || !bn || bo.length !== bn.length) { res.sfx[name] = { maxDiff: Infinity, error: `variants ${bo?.length} / ${bn?.length}` }; continue; }
    bo.forEach((b, v) => {
      const x = [];
      const y = [];
      for (let c = 0; c < b.numberOfChannels; c++) x.push(b.getChannelData(c));
      for (let c = 0; c < bn[v].numberOfChannels; c++) y.push(bn[v].getChannelData(c));
      res.sfx[`${name}#${v}`] = { ...diffChannels(x, y), sr: b.sampleRate, len: b.length };
      count++;
    });
  }
  o.dispose();
  n.dispose();
  res.sfxBuffers = count;
  res.checks['diff: every music item makes the same WebAudio calls with both codes (call trace)'] = Object.values(res.rows).every((r) => r.traceSame);
  res.checks['diff: the best old / new sample pair within the same code\'s own drift (or 1e-6)'] = Object.values(res.rows).every((r) => r.ok);
  res.checks['diff: every sound and voice buffer within 1e-6'] = count >= 54 && Object.values(res.sfx).every((r) => r.maxDiff <= 1e-6);
  res.allOk = Object.values(res.checks).every(Boolean);
  res.ms = Math.round(performance.now() - t0);
  return res;
}

// ---------------------------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------------------------

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  for (const k of kids) e.append(k);
  return e;
};
const pctOf = (x, d = 1) => (Number.isFinite(x) ? fmt(x * 100, d) : '');

const MUSIC_COLS = [
  ['I', 'integrated loudness (LUFS, gated)', (m) => fmt(m.integrated)],
  ['vs song', 'LU against Emberfall Evening', (m) => (m.rel === undefined ? '' : fmt(m.rel))],
  ['S max', 'short-term (3 s) loudness max', (m) => fmt(m.sMax)],
  ['peak', 'sample peak dBFS', (m) => fmt(m.peakDb)],
  ['TP', 'true peak dBTP', (m) => fmt(m.tpDb)],
  ['RMS', 'RMS of the active part (dBFS)', (m) => fmt(m.rmsDb)],
  ['cent.', 'spectral centroid (Hz)', (m) => fmt(m.centroid, 0)],
  ['<40', 'share of the energy below 40 Hz (%)', (m) => pctOf(m.subShare)],
  ['<250', 'share of the energy below 250 Hz (%)', (m) => pctOf(m.lowShare)],
  ['2–6k', '2–6 kHz momentary max (dB)', (m) => fmt(m.harshDb)],
  ['lead', 'the lead against the rest, 200 Hz–4 kHz, where it plays: energy ratio median / 10th percentile (dB) · dominance median / 10th percentile (%)', (m) => (m.clarity ? `${fmt(m.clarity.median)} / ${fmt(m.clarity.p10)} · ${pctOf(m.clarity.domMedian, 0)} / ${pctOf(m.clarity.domP10, 0)}` : '')],
  ['voices', 'voices alive at most (two loops)', (m) => m.voices ?? ''],
  ['v.nodes', 'nodes the voices hold at most', (m) => m.voiceNodes ?? ''],
  ['i.nodes', 'the instance\'s own nodes (buses, LFOs)', (m) => m.instanceNodes ?? ''],
];
const SFX_COLS = [
  ['role', 'loudness role', (m) => m.role ?? ''],
  ['M max', 'momentary loudness max (LUFS)', (m) => fmt(m.mMax)],
  ['vs song', 'LU against the song (role window)', (m) => fmt(m.rel)],
  ['peak', 'sample peak dBFS', (m) => fmt(m.peakDb)],
  ['TP', 'true peak dBTP (reverb on)', (m) => fmt(m.tpDb)],
  ['RMS', 'RMS of the active part', (m) => fmt(m.rmsDb)],
  ['len', 'active length (s)', (m) => fmt(m.seconds, 2)],
  ['cent.', 'spectral centroid (Hz)', (m) => fmt(m.centroid, 0)],
  ['<40', 'share below 40 Hz (%)', (m) => pctOf(m.subShare)],
  ['2–6k', '2–6 kHz max (dB)', (m) => fmt(m.harshDb)],
  ['nodes', 'WebAudio nodes one play creates', (m) => (m.nodes ?? '')],
  ['ms', 'main-thread time of its renders (ms; the audio itself renders off the main thread)', (m) => (m.primeMs === undefined ? '' : fmt(m.primeMs))],
];

function table(id, cols, groups) {
  const t = $(id);
  t.textContent = '';
  t.append(el('tr', {}, el('th', { className: 'name', textContent: 'name' }), ...cols.map(([h, title]) => el('th', { textContent: h, title })), el('th', { textContent: '' })));
  for (const [label, rows] of groups) {
    t.append(el('tr', { className: 'group' }, el('td', { colSpan: cols.length + 2, textContent: label })));
    for (const [name, m] of rows) {
      const play = el('button', { textContent: '▶' });
      play.onclick = (e) => { e.stopPropagation(); playLive(name); };
      const tr = el('tr', { className: 'row' }, el('td', { className: 'name', textContent: name }), ...cols.map(([, , get]) => el('td', { textContent: String(get(m)) })), el('td', {}, play));
      tr.dataset.name = name;
      tr.onclick = () => select(name);
      t.append(tr);
    }
  }
}

/** A music row with its cost columns (`res.cost`). */
const withCost = (res, key, m) => ({ ...m, ...(res.cost?.[key] ? { voices: res.cost[key].voices, voiceNodes: res.cost[key].voiceNodes, instanceNodes: res.cost[key].instanceNodes } : {}) });

function renderTables(res) {
  if (res.mode === 'compare' || res.mode === 'diff') {
    const lines = [`${res.mode} mode · old = ${res.old} · ${res.allOk ? 'all OK' : 'FAILED'} · ${(res.ms / 1000).toFixed(1)} s`];
    if (res.mode === 'compare') {
      table('music', MUSIC_COLS, Object.entries(res.rows).map(([k, r]) => [k, [[`${k} (old)`, r.old ? { ...r.old, ...(r.old.cost ?? {}) } : {}], [k, r.now ? { ...r.now, ...(r.now.cost ?? {}) } : {}]]]));
      for (const [k, c] of Object.entries(res.character)) lines.push(`  ${k.padEnd(11)} old  ${c.old ? characterLine(c.old) : '—'}`, `  ${''.padEnd(11)} now  ${c.now ? characterLine(c.now) : '—'}`);
    } else {
      for (const [k, r] of Object.entries(res.rows)) lines.push(`  ${k.padEnd(11)} trace ${r.traceSame ? 'same' : `old ${r.traceOld} new ${r.traceNew}`} · best ${r.best.toExponential(2)} worst ${r.worst.toExponential(2)} · same-code ${r.floorMin.toExponential(2)}…${r.floorMax.toExponential(2)} ${r.ok ? '✓' : '✗'}`);
      lines.push(`  sound buffers: ${res.sfxBuffers}, worst ${Math.max(...Object.values(res.sfx).map((s) => s.maxDiff)).toExponential(2)}`);
    }
    for (const [k, v] of Object.entries(res.checks)) lines.push(`  ${v ? '✓' : '✗'} ${k}`);
    $('checks').textContent = lines.join('\n');
    return;
  }
  table('music', MUSIC_COLS, [
    ['references', Object.entries(res.ref).map(([k, m]) => [k, withCost(res, k, m)])],
    ...VQ_TRACKS.filter((tr) => res.tracks[tr]).map((tr) => [`${tr} — “${res.tracks[tr].title}” · ${res.tracks[tr].bpm} bpm · ${res.tracks[tr].events} events · built in ${fmt(res.tracks[tr].buildMs)} ms · ${Object.entries(res.tracks[tr].lengths).map(([k, s]) => `${k} ${s} s`).join(' · ')}`,
      Object.entries(res.music).filter(([k]) => k.startsWith(`${tr} `)).map(([k, m]) => [k, withCost(res, k, m)])]),
  ]);
  const byRole = (role) => Object.entries(res.sfx).filter(([, m]) => m.role === role);
  table('sfx', SFX_COLS, [
    ['peaceful references (2–6 kHz limit: the brightest + 3 dB)', Object.entries(res.refSfx).filter(([, m]) => m.role === 'peaceful')],
    ...['big', 'action', 'feedback', 'cue'].map((role) => [`${role} — window ${WINDOW[role][0]} … ${WINDOW[role][1]} LU · references: ${REF_SFX[role].map((n) => `${n} ${fmt(res.refSfx[n]?.rel)}`).join(', ')}`, byRole(role)]),
  ]);
  table('amb', MUSIC_COLS, [['layers at level 1 (8 s)', Object.entries(res.amb).map(([k, m]) => [`ambience ${k}`, m])]]);
  const lines = [];
  for (const [k, s] of Object.entries(res.scenes)) {
    lines.push(`scene ${k}: TP ${fmt(s.tpDb)} dBTP · M max ${fmt(s.mMax)} · S max ${fmt(s.sMax)} · master GR mean ${fmt(s.grMeanFull)} / max ${fmt(s.grMaxFull)} dB (music alone ${fmt(s.grMeanMusic)}) · pumping ${fmt(s.pump)} dB`);
  }
  if (res.priming) {
    lines.push('', `Music renders (primeMusic, one track after another${res.priming.musicKeys ? '; musicKeys' : ''}):`);
    for (const [t, p] of Object.entries(res.priming.tracks)) lines.push(`  ${t.padEnd(9)} ${p.ok ? 'ok' : `FAILED ${p.failed.join(', ')}`} · ${fmt(p.ms, 0)} ms (main ${fmt(p.mainMs)} ms) · ${fmt(p.bytes / MB, 2)} MB · ${p.buffers} buffers${p.keys === null ? '' : ` · ${p.keys} keys`}`);
    lines.push(`  in all: ${fmt(res.priming.after.bytes / MB, 2)} MB, ${res.priming.after.buffers} buffers, longest block ${fmt(res.priming.after.maxBlockMs)} ms · notes missed ${res.missed ?? '—'} · parity ${res.parity ? (res.parity.checked ? (res.parity.ok ? 'ok' : 'FAILED') : 'n/a') : '—'}`);
  }
  if (Object.keys(res.crossfades).length) {
    lines.push('', 'Crossfades (two instances; voices and nodes over the fade and 10 s after):');
    for (const [k, c] of Object.entries(res.crossfades)) lines.push(`  ${k.padEnd(20)} at ${fmt(c.at, 2)} s · voices ${c.voices} · voice nodes ${c.voiceNodes} · instance nodes ${c.instanceNodes} (both ${c.instanceTotal}) · ${c.why}`);
  }
  if (Object.keys(res.stop).length) {
    lines.push('', `Stop probe (stopMusic at 6 s, fade 0.3 s${LEAK ? `; leak=${LEAK}: a bus sent past the faders` : ''}): left 6.35–9.5 s with a unit-impulse reverb (≤ ${LIMITS.stopLeakDb} dB) · the hall's tail 6.5–9.5 s (reported) and its slope 6.5–7.0 → 7.5–8.0 s (≥ ${LIMITS.stopSlopeDb} dB):`);
    for (const [k, s] of Object.entries(res.stop)) lines.push(`  ${k.padEnd(10)} leak ${fmt(s.leak)} dB ${s.leakOk ? '✓' : '✗'} · tail ${fmt(s.leftover)} dB, slope ${fmt(s.slope)} dB ${s.slopeOk ? '✓' : '✗'}`);
  }
  if (res.probes) {
    const P = res.probes;
    lines.push('', `Legato (a join's dip, dB, the median of ${LEGATO_TAKES} takes; slurred ≥ −${LIMITS.legatoDipDb}): ${Object.entries(P.legato).map(([k, x]) => `${k} slurred ${fmt(x.slur.dip)} · detached ${fmt(x.detached.dip)} · held ${fmt(x.held.dip)}`).join(' | ')}`);
    lines.push(`  siege A's lament as scored (reverb on, reported): ${Object.entries(P.lament).map(([k, x]) => `${k} median ${fmt(x.median)} worst ${fmt(x.worst)} dB (${x.joins} joins)`).join(' · ')}`);
    lines.push(`Far / near great drum (reverb on; far under near ≥ ${LIMITS.farUnderNearDb} dB): ${Object.entries(P.farNear).map(([k, x]) => `${k} near ${fmt(x.near.total)} / < 120 Hz ${fmt(x.near.low)} · far ${fmt(x.far.total)} / ${fmt(x.far.low)} → under ${fmt(x.under)} / ${fmt(x.underLow)} dB`).join(' | ')}`);
    lines.push(`Slur cut by a switch (E3 → G♯3, the tied note taken away; ±${LIMITS.slurCutCents} cents): E3's last 20 ms ${fmt(P.slurCut.cents)} cents (${P.slurCut.hz} Hz) · 80–180 ms after its end ${fmt(P.slurCut.after)} dB · slurs handed on and never taken ${P.slurCut.waiting} (section ${P.slurCut.section})`);
    lines.push(`Tails as played (crash, swell: where the end fade starts ≤ ${LIMITS.tailDb} dB; steps across 3.9–4.6 s ≤ ${LIMITS.tailStepDb} dB): ${Object.entries(P.played).map(([k, x]) => `${k} ${fmt(x.atFade)} dB at ${x.fadeAt} s (at 11.8 s ${fmt(x.at11_8)}) · step ≤ ${fmt(x.maxStep, 2)}`).join(' | ')}`);
    lines.push(`Timpani arrivals (a stroke landing on a roll of its pitch, over the roll alone: 150 ms / 1 s, ≥ ${LIMITS.rollArrivalDb} dB): ${Object.entries(P.arrivals).map(([k, x]) => `${k} ${fmt(x.over150, 2)} / ${fmt(x.over1s, 2)}`).join(' · ')}`);
    lines.push(`Tails (level where the buffer's end fade starts, re its loudest 100 ms — a tail re its head's; metals ≤ ${LIMITS.tailDb} dB; ·h a head ringing on in its tail, ·r reported): ${Object.entries(P.tails).map(([k, x]) => `${k} ${fmt(x.db)} dB (${x.seconds} s @ ${x.sr / 1000} kHz, ${x.mb} MB)${x.ringsOn ? ' ·h' : x.metal ? '' : ' ·r'}`).join(' · ')}`);
    lines.push(`Timpani rolls (last stroke from the hit on its notated end, else from that end with its own jitter, ms; ≤ ${LIMITS.rollMs}): ${Object.entries(P.rolls).map(([k, x]) => `${k} ${x.hitMs === null ? `${fmt(x.offMs)} (no hit there)` : `${fmt(x.hitMs)}${x.hitMidi ? ` (the hit on MIDI ${x.hitMidi})` : ''} · from its own end ${fmt(x.offMs)}`}`).join(' · ')}`);
  }
  if (res.rtf) {
    const E = res.rtf.emberfall;
    lines.push('', `Render cost, paced as in play: Emberfall RTF ${fmt(E.rtf, 3)} (limit ${fmt(E.rtf * LIMITS.rtfOverEmberfall, 3)}; after the sections ×${fmt(E.drift, 2)} its first) · longest scheduling call ≤ ${LIMITS.schedMs} ms · prescheduled (the loop scheduled first, ungated) Emberfall ${fmt(E.pre, 3)}`);
    for (const [k, r] of Object.entries({ ...res.rtf.sections, ...res.rtf.crossfades })) lines.push(`  ${k.padEnd(20)} RTF ${fmt(r.rtf, 3)} (${fmt(r.rtf / E.rtf, 2)} ×) · sched ${fmt(r.schedMaxMs, 2)} ms (runs ${(r.schedRawMs ?? []).join(' / ')})${r.pre === undefined ? '' : ` · prescheduled ${fmt(r.pre, 3)} (${fmt(r.pre / E.pre, 2)} ×)`}`);
  }
  if (Object.keys(res.character).length) lines.push('', 'Character (from the score: tempo, the melody\'s mean MIDI pitch, the harmony, the percussion; from the render: centroid, < 250 Hz; voices alive at most):');
  for (const [k, c] of Object.entries(res.character)) lines.push(`  ${k.padEnd(11)} ${characterLine(c.now)}`);
  lines.push('', `CombatMusic flow ${res.flow.ok ? 'OK' : 'FAILED'} (same instance on the explore → battle switch: ${res.flow.sameInstance})`);
  for (const s of res.flow.steps) lines.push(`  ${s.label.padEnd(56)} track ${s.track} · playing ${s.playing} · section ${s.section} · pending ${s.pending} · wanted ${s.wanted}`);
  lines.push(`  old levels: ${JSON.stringify(res.flow.old)}`);
  lines.push('', `VQ buffers: rendered off the main thread in ${fmt(res.primeWallMs)} ms (wall) · main thread ${fmt(res.primeTotalMs)} ms · ${res.bufferKB} kB`);
  if (res.prime) lines.push(`  main thread per sound (ms): ${Object.entries(res.prime.main).map(([k, v]) => `${k} ${fmt(v)}`).join(' · ')}`);
  lines.push('', `checks (${res.allOk ? 'all OK' : 'FAILED'}) · analysed in ${(res.ms / 1000).toFixed(1)} s`);
  for (const [k, v] of Object.entries(res.checks)) lines.push(`  ${v ? '✓' : '✗'} ${k}`);
  $('checks').textContent = lines.join('\n');
}

let selected = null;
function select(name) {
  selected = name;
  for (const tr of /** @type {NodeListOf<HTMLTableRowElement>} */ (document.querySelectorAll('tr.row'))) tr.classList.toggle('sel', tr.dataset.name === name);
  drawRender(name);
  const m = results?.music?.[name] ?? results?.ref?.[name] ?? results?.sfx?.[name] ?? results?.refSfx?.[name] ?? results?.amb?.[name.replace(/^ambience /, '')]
    ?? results?.scenes?.[name.replace(/^scene /, '')] ?? results?.rows?.[name.replace(/ \(old\)$/, '')]?.[/ \(old\)$/.test(name) ? 'old' : 'now'] ?? null;
  const show = (v) => (typeof v === 'number' ? fmt(v, 2) : v && typeof v === 'object' ? JSON.stringify(v, (k, x) => (typeof x === 'number' ? +x.toFixed(2) : x)) : v);
  $('detail').textContent = m ? `${name}\n\n${Object.entries(m).map(([k, v]) => `${k.padEnd(12)} ${show(v)}`).join('\n')}` : `${name}: no render`;
  return name;
}

function heat(v) {
  const stops = [[7, 6, 13], [60, 20, 70], [201, 100, 60], [255, 210, 120], [255, 250, 225]];
  const x = v * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const f = x - i;
  return stops[i].map((c, k) => Math.round(c + (stops[i + 1][k] - c) * f));
}

function drawRender(name) {
  const r = renders[name];
  const wave = /** @type {HTMLCanvasElement} */ ($('wave'));
  const spec = /** @type {HTMLCanvasElement} */ ($('spec'));
  const gw = wave.getContext('2d');
  const gs = spec.getContext('2d');
  gw.fillStyle = '#07060d';
  gw.fillRect(0, 0, wave.width, wave.height);
  gs.fillStyle = '#07060d';
  gs.fillRect(0, 0, spec.width, spec.height);
  if (!r) return;
  const n = r.L.length;
  const mono = new Float32Array(n);
  for (let i = 0; i < n; i++) mono[i] = (r.L[i] + r.R[i]) / 2;
  const W = wave.width;
  const H = wave.height;
  const per = n / W;
  gw.fillStyle = '#c9a45c';
  const env = [];
  for (let x = 0; x < W; x++) {
    let lo = 0;
    let hi = 0;
    let s = 0;
    const i0 = Math.floor(x * per);
    const i1 = Math.max(i0 + 1, Math.floor((x + 1) * per));
    for (let i = i0; i < i1; i++) {
      const v = mono[i];
      if (v < lo) lo = v;
      if (v > hi) hi = v;
      s += v * v;
    }
    gw.fillRect(x, H / 2 - hi * (H / 2), 1, Math.max(1, (hi - lo) * (H / 2)));
    env.push(Math.max(-60, DB(Math.sqrt(s / (i1 - i0)))));
  }
  gw.strokeStyle = '#7fd0ff';
  gw.beginPath();
  env.forEach((db, x) => (x ? gw.lineTo(x, H * (-db / 60)) : gw.moveTo(x, H * (-db / 60))));
  gw.stroke();
  gw.font = '13px Georgia';
  gw.fillStyle = '#f3e2b5';
  gw.fillText(`${name} · ${(n / SR).toFixed(1)} s · waveform (gold) · RMS 0 … −60 dB (blue)`, 8, 17);
  const N = 2048;
  const SW = spec.width;
  const SH = spec.height;
  const hop = Math.max(32, Math.floor(Math.max(0, n - N) / SW));
  const frames = Math.min(SW, Math.max(1, Math.floor((n - N) / hop)));
  const img = gs.createImageData(SW, SH);
  const re = new Float32Array(N);
  const im = new Float32Array(N);
  const fMin = 30;
  const fMax = 16000;
  const colW = SW / Math.max(1, frames);
  for (let f = 0; f < frames; f++) {
    for (let i = 0; i < N; i++) { re[i] = (mono[f * hop + i] ?? 0) * HANN_2048[i]; im[i] = 0; }
    fft(re, im);
    for (let y = 0; y < SH; y++) {
      const freq = fMin * (fMax / fMin) ** (1 - y / (SH - 1));
      const bin = Math.min(N / 2 - 1, Math.round((freq / SR) * N));
      const mag = (Math.hypot(re[bin], im[bin]) * 4) / N;
      const v = Math.min(1, Math.max(0, (DB(mag) + 90) / 72));
      const [cr, cg, cb] = heat(v);
      for (let x = Math.floor(f * colW); x < Math.floor((f + 1) * colW); x++) {
        const o = (y * SW + x) * 4;
        img.data[o] = cr; img.data[o + 1] = cg; img.data[o + 2] = cb; img.data[o + 3] = 255;
      }
    }
  }
  gs.putImageData(img, 0, 0);
  gs.font = '12px Georgia';
  for (const [fq, text] of /** @type {[number, string][]} */ ([[100, '100 Hz'], [1000, '1 kHz'], [4000, '4 kHz']])) {
    const y = (1 - Math.log(fq / fMin) / Math.log(fMax / fMin)) * (SH - 1);
    gs.strokeStyle = 'rgba(127,208,255,0.45)';
    gs.beginPath(); gs.moveTo(0, y); gs.lineTo(SW, y); gs.stroke();
    gs.fillStyle = '#7fd0ff';
    gs.fillText(text, SW - 52, y - 3);
  }
}

// ---- live playback ----------------------------------------------------------------------------

let live = null;
function liveAudio() {
  if (!live) live = new AudioSystem({ volume: 0.6 });
  return live;
}

/** Play a track section, a sound or an ambience layer on a live AudioSystem. */
async function playLive(name) {
  const a = liveAudio();
  const ok = await a.unlock();
  $('status').textContent = ok ? `audio ready · ${name}` : 'audio unavailable';
  if (!ok) return false;
  if (name === 'stop') {
    a.stopMusic({ fade: 1 });
    a.setAmbience({}, { replace: true, fade: 1 });
    return true;
  }
  if (VQ_SFX_NAMES.includes(name) || COMBAT_SFX_NAMES.includes(name) || SFX_NAMES.includes(name)) return a.playSfx(name);
  const [first, sec] = name.split(' ');
  if (first === 'ambience') {
    a.setAmbience({ [sec]: 1 }, { replace: true, fade: 1 });
    return true;
  }
  if (MUSIC_TRACKS.includes(first)) {
    await a.primeMusic(first);
    a.startMusic({ track: first, fade: 1 });
    if (sec) a.setMusicSection(sec);
    return true;
  }
  return false;
}

/**
 * The live path (a running AudioContext, no output needed): a score track primed and started (its
 * start once its renders are there), its section switch, the crowd and the blaze (their babble
 * arriving after the layer), a sound asked for before its renders (played late or dropped), the
 * renders' main-thread share — for the harness (`vq_audio.json`).
 */
async function liveSmoke() {
  const a = new AudioSystem({ volume: 0 });
  const ok = await a.unlock();
  if (!ok) return { ok: false, reason: 'no audio context' };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const tp = performance.now();
  const primed = await a.primeMusic('siege');
  const primeMs = performance.now() - tp;
  a.startMusic({ track: 'siege', fade: 0.3 });
  const startedAtOnce = a._music?.track === 'siege';
  a.setAmbience({ crowd: 1, blaze: 1 }, { fade: 0.3 });
  const early = a.playSfx('wallHit');
  await sleep(2500);
  a.setMusicSection('B');
  const roar = a.playSfx('roar');
  await sleep(2500);
  const renders = a.vqRenders;
  const sfx = sfxStats(a);
  const r = {
    ok: true, primed, primeMs: +primeMs.toFixed(1), startedAtOnce, early, roar, track: a.musicTrack, section: a.musicSection, playing: a._music?.track ?? null,
    layers: Object.keys(a._layers), crowdSources: a._layers.crowd?.sources.length ?? 0, voices: a._voices, renders,
  };
  r.ok = r.track === 'siege' && r.section === 'B' && r.playing === 'siege' && startedAtOnce && primed.ok && r.layers.includes('crowd') && r.layers.includes('blaze') && r.crowdSources >= 3
    && sfx.buffers >= 54 && sfx.maxBlockMs < 8 && renders.music.maxBlockMs < 8 && renders.music.missed === 0;
  a.dispose();
  return r;
}

function buildBars() {
  const btn = (label, key) => {
    const b = el('button', { textContent: label });
    b.onclick = () => playLive(key);
    return b;
  };
  $('musicBar').append(...VQ_TRACKS.flatMap((t) => (t === 'dragon' ? ['A', 'B', 'C'] : ['A', 'B']).map((s) => btn(`${t} ${s}`, `${t} ${s}`))), btn('stop', 'stop'));
  $('sfxBar').append(...VQ_SFX_NAMES.map((n) => btn(n, n)));
  $('ambBar').append(...['crowd', 'blaze', 'fire', 'wind'].map((l) => btn(`ambience ${l}`, `ambience ${l}`)));
}

/** One music row as a line: loudness, spectrum, the lead, the cost. */
function musicLine(res, k, m) {
  const c = res.cost?.[k] ?? m.cost;
  return `I ${fmt(m.integrated)} (${fmt(m.rel)}) S ${fmt(m.sMax)} TP ${fmt(m.tpDb)} RMS ${fmt(m.rmsDb)} cent ${fmt(m.centroid, 0)} <250 ${pctOf(m.lowShare)}%`
    + ` lead ${m.clarity ? `${fmt(m.clarity.median)}/${fmt(m.clarity.p10)} dB dom ${pctOf(m.clarity.domMedian, 0)}/${pctOf(m.clarity.domP10, 0)}% (${pctOf(m.clarity.share, 0)}% ${m.leadMarked ? 'marked' : 'classified'})` : '—'}`
    + (c ? ` voices ${c.voices} vnodes ${c.voiceNodes} inodes ${c.instanceNodes} cleanups ${c.cleanups} created ${c.created} unacc ${c.unaccounted}${c.unaccounted ? ` ${JSON.stringify(c.unaccountedKinds)}` : ''} foreign ${c.foreign} early ${c.early}` : '')
    + ` sched ${fmt(m.schedMaxMs, 2)} ms missed ${m.missed ?? '—'}${m.stems ? ` stems from ${m.stemsFrom} s ${JSON.stringify(m.stems)}` : ''}`;
}

function summary() {
  if (!results) return null;
  const r = results;
  if (r.mode === 'compare') {
    return {
      mode: r.mode, allOk: r.allOk, ms: r.ms, old: r.old, checks: r.checks,
      rows: Object.fromEntries(Object.entries(r.rows).map(([k, row]) => [k, { old: row.old ? musicLine(r, k, row.old) : null, now: row.now ? musicLine(r, k, row.now) : null }])),
      character: Object.fromEntries(Object.entries(r.character).map(([k, c]) => [k, { old: c.old ? characterLine(c.old) : null, now: c.now ? characterLine(c.now) : null }])),
      priming: { old: r.priming_old, now: r.priming_now },
    };
  }
  if (r.mode === 'diff') return { mode: r.mode, allOk: r.allOk, ms: r.ms, old: r.old, checks: r.checks, rows: r.rows, sfxBuffers: r.sfxBuffers, sfxWorst: Math.max(...Object.values(r.sfx).map((s) => s.maxDiff)) };
  return {
    allOk: r.allOk,
    checks: r.checks,
    music: Object.fromEntries(Object.entries({ ...r.ref, ...r.music }).map(([k, m]) => [k, musicLine(r, k, m)])),
    priming: r.priming ? {
      musicKeys: r.priming.musicKeys,
      tracks: Object.fromEntries(Object.entries(r.priming.tracks).map(([t, p]) => [t, `${p.ok ? 'ok' : `FAILED ${p.failed}`} ${fmt(p.ms, 0)} ms main ${fmt(p.mainMs)} ms ${fmt(p.bytes / MB, 2)} MB ${p.buffers} buffers keys ${p.keys} ready ${p.ready}`])),
      after: r.priming.after, missed: r.missed ?? null, parity: r.parity ?? null,
    } : null,
    crossfades: Object.fromEntries(Object.entries(r.crossfades).map(([k, c]) => [k, `at ${fmt(c.at, 2)} s voices ${c.voices} vnodes ${c.voiceNodes} inodes ${c.instanceNodes} (both ${c.instanceTotal}) unacc ${c.unaccounted} foreign ${c.foreign}`])),
    stop: Object.fromEntries(Object.entries(r.stop).map(([k, s]) => [k, `leak ${fmt(s.leak)} dB (unit-impulse reverb; before ${fmt(s.unitBefore)}) · hall tail ${fmt(s.leftover)} dB (before ${fmt(s.before)}, after ${fmt(s.after)}), slope ${fmt(s.slope)} dB (${fmt(s.early)} → ${fmt(s.late)})`])),
    probes: r.probes ?? null,
    rtf: r.rtf ? {
      emberfall: +r.rtf.emberfall.rtf.toFixed(4),
      emberfallPre: +r.rtf.emberfall.pre.toFixed(4),
      emberfallDrift: +r.rtf.emberfall.drift.toFixed(3),
      emberfallRuns: r.rtf.emberfall.runs.map((x) => +x.rtf.toFixed(4)),
      limit: +(r.rtf.emberfall.rtf * LIMITS.rtfOverEmberfall).toFixed(4),
      rows: Object.fromEntries(Object.entries({ ...r.rtf.sections, ...r.rtf.crossfades }).map(([k, x]) => [k, `RTF ${fmt(x.rtf, 3)} (${fmt(x.rtf / r.rtf.emberfall.rtf, 2)}×) sched ${fmt(x.schedMaxMs, 2)} ms (runs ${(x.schedRawMs ?? []).join(' / ')})${x.pre === undefined ? '' : ` pre ${fmt(x.pre, 3)} (${fmt(x.pre / r.rtf.emberfall.pre, 2)}×)`}`])),
    } : null,
    unknownKinds: r.unknownKinds,
    phases: r.phases,
    harshRef: r.harshRef,
    sfx: Object.fromEntries(Object.entries(r.sfx).map(([k, m]) => [k, `${m.role} M ${fmt(m.mMax)} (${fmt(m.rel)}) TP ${fmt(m.tpDb)} len ${fmt(m.seconds, 2)} cent ${fmt(m.centroid, 0)} sub ${pctOf(m.subShare)}% 2-6k ${fmt(m.harshDb)} nodes ${m.nodes} ${fmt(m.primeMs)}ms`])),
    refSfx: Object.fromEntries(Object.entries(r.refSfx).map(([k, m]) => [k, `${m.role} M ${fmt(m.mMax)} (${fmt(m.rel)}) TP ${fmt(m.tpDb)} len ${fmt(m.seconds, 2)} cent ${fmt(m.centroid, 0)}`])),
    amb: Object.fromEntries(Object.entries(r.amb).map(([k, m]) => [k, `I ${fmt(m.integrated)} (${fmt(m.rel)}) M ${fmt(m.mMax)} TP ${fmt(m.tpDb)} cent ${fmt(m.centroid, 0)}`])),
    scenes: Object.fromEntries(Object.entries(r.scenes).map(([k, s]) => [k, `TP ${fmt(s.tpDb)} M ${fmt(s.mMax)} GR ${fmt(s.grMeanFull)}/${fmt(s.grMaxFull)} at ${s.grMaxAt} s (music alone ${fmt(s.grMeanMusic)}) pump ${fmt(s.pump)}`])),
    tracks: Object.fromEntries(Object.entries(r.tracks).map(([k, t]) => [k, `${t.title} ${t.bpm} bpm ${t.events} ev ${fmt(t.buildMs)} ms ${JSON.stringify(t.lengths)} issues ${t.issues.length}`])),
    flow: r.flow.ok,
    character: Object.fromEntries(Object.entries(r.character).map(([k, c]) => [k, characterLine(c.now)])),
    characterData: r.character,
    director: r.director,
    ends: r.ends ? Object.fromEntries(Object.entries(r.ends).map(([k, v]) => [k, `${v.db.toFixed(1)} (${v.limit})`])) : null,
    buffers: `main ${fmt(r.primeTotalMs)} ms (longest block ${fmt(r.maxBlockMs)} ms), wall ${fmt(r.primeWallMs)} ms, ${r.bufferKB} kB`,
    primeMain: r.prime ? Object.fromEntries(Object.entries(r.prime.main).map(([k, v]) => [k, +v.toFixed(1)])) : null,
    primeWall: r.prime ? Object.fromEntries(Object.entries(r.prime.wall).map(([k, v]) => [k, +v.toFixed(1)])) : null,
    ms: r.ms,
  };
}

buildBars();
const ready = (OLD_DIR ? compareAnalyse : analyse)((s) => { $('status').textContent = `analysing… ${s}`; }).then((res) => {
  results = res;
  renderTables(res);
  $('status').textContent = `${res.allOk ? 'all checks OK' : 'CHECKS FAILED'} · ${(res.ms / 1000).toFixed(1)} s · roles: ${JSON.stringify(MUSIC_ROLE_SECTIONS)}`;
  select('siege B');
  return res;
}).catch((err) => {
  $('status').textContent = `failed: ${err?.stack ?? err}`;
  console.error(err);
  throw err;
});

/** @type {any} */ (window).__vqa = { liveSmoke, ready, get results() { return results; }, summary, select, play: playLive, renders };
