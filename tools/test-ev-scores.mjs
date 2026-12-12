#!/usr/bin/env node
/**
 * test-ev-scores.mjs — the structural test of The Bells of Evermere's nine score tracks
 * (`npm run ev:test`; src/engine/audio/evermere/Scores.js on the shared kit of
 * vanquish/ScoreKit.js and the bells of evermere/Bells.js): Node only, no browser, no GPU. It builds
 * every track twice and asserts:
 *   - the kinds: the kit's (`SCORE_KINDS`) and the bells (`bell`, `tubular`, `handbell`, `chime`);
 *     both builds byte-identical; no `Math.random` under src/engine/audio/ (Evermere's files too);
 *   - every event inside its section, every melody bar line on a bar; velocities in (0, 1], `jitter`
 *     stamped (and `rr` on the kit's rendered strokes);
 *   - the ranges (the kit's: flute ≥ C4, trombone ≥ E2, tuba ≥ D1, horn F2–F5, violins ≥ G3, violas
 *     ≥ C3, celli ≥ C2, basses ≥ E1, choir E2–A5, timpani C2–A3; the solo cello C2–E5, the fiddle
 *     G3–E7; the bells': great bells E2–D4, tubular bells C4–G5, handbells C5–D7, the celesta C4–E7);
 *   - the tracks whose sections switch at any bar line (a region's frozen ↔ season sections at the
 *     thaw, the guardians' and the King's phases): no held note longer than a bar, no pedal or drone
 *     longer than 2 bars + 1 beat (an overhang at a switch ≤ 2 bars, CINEMATIC_CAMPAIGNS §9.4);
 *   - the low-interval rule (ScoreKit `LOW_LIMIT`) on every pair of held notes sounding together;
 *   - the lane rule: on ≥ 90 % of melody onsets no held note of an accompanying line within ±2
 *     semitones (in one octave of a doubled line at least);
 *   - at most 7 lines at once; no instrument struck twice at once; a slur's tied note on its
 *     predecessor's jitter; no held brass note doubling a melody note above it;
 *   - the moods as numbers (Scores.js `MOOD`): every section's tempo and meter; its lead's notes in
 *     the register given; every pitched note in the mode (or its listed chromatic notes); its
 *     onsets a second inside the range given — and the pulse: each fight section at least as dense
 *     as the exploring section of its region (CINEMATIC_CAMPAIGNS §9.4);
 *   - the motif (Scores.js `MOTIF`, `RETRO`): every track carries the motif's first three notes in
 *     order — consecutive notes of one line (a melody or a bell's), in the track's key — or the Hush
 *     Bell's retrograde; the fourth note follows the first three only in `firstspring` A (the motif
 *     complete only there); the retrograde in `rimeholt` and the King's;
 *   - the full cadence of `firstspring` A on D (its last bar's lowest note).
 * It prints a table per section — tempo, bars, the lead's mean pitch and range, the minor + dim
 * share of its harmony (per moment, as test-vq-scores.mjs measures it), onsets a second, lines,
 * the lane, the event hash — and every failure with its bar.
 *
 *   node tools/test-ev-scores.mjs [--verbose]
 *
 * Exit code 1 when an assertion fails.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { EV_SCORE_TRACKS, EV_KINDS, MOOD, MOTIF, RETRO, scoreTrack } from '../src/engine/audio/evermere/Scores.js';
import { BELL_KIND_NAMES } from '../src/engine/audio/evermere/Bells.js';
import { SCORE_KINDS, ROUND_ROBINS, PERCUSSION_KINDS, clearPair, isHeld, scoreLine, pitchesOf, pcOf } from '../src/engine/audio/vanquish/ScoreKit.js';

const VERBOSE = process.argv.includes('--verbose');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The tracks whose sections switch at a bar line: holds ≤ a bar, pedals ≤ 2 bars + 1 beat. */
const SWITCHING = ['waking', 'tides', 'harvest', 'firstspring', 'guardian', 'hushedking'];
/** The struck kinds that are not lines (the kit's percussion and the bells but the celesta). */
const STRUCK = [...PERCUSSION_KINDS, 'bell', 'tubular', 'handbell'];
/** The bells' lines (one line each, a note after another: where the motif may ring). */
const BELL_LINES = ['bell', 'tubular', 'handbell', 'chime'];
/**
 * Each track's keys for the motif: the tonics of the major keys whose 5̂ 3̂ 6̂ it plays (`MOTIF`), of
 * the minor keys whose 5̂ ♭3̂ ♭6̂ it plays (the motif in the minor: the guardians' second phase, the
 * King's memory), and — for the Hush Bell's — the minor tonic of the retrograde (`RETRO`).
 * @type {Record<string, { major?: number[], minor?: number[], retro?: number }>}
 */
const KEYS = {
  hush: { major: [2] }, waking: { major: [7] }, tides: { major: [9] }, harvest: { major: [3] }, rimeholt: { retro: 2 },
  hushfight: { major: [2, 7, 9, 3, 5] }, guardian: { major: [0], minor: [2] }, hushedking: { major: [2], minor: [2], retro: 2 }, firstspring: { major: [2] },
};
/** The motif's first three notes in the minor (5̂ ♭3̂ ♭6̂ from the tonic). */
const MOTIF_MINOR = [7, 3, 8];
/** A fight section's region: its exploring section, which it must be at least as dense as. */
const PULSE = {
  'hushfight hush': 'hush A', 'hushfight waking': 'waking frozen', 'hushfight tides': 'tides frozen', 'hushfight harvest': 'harvest frozen',
  'hushfight rimeholt': 'rimeholt B', 'guardian A': 'waking frozen', 'guardian B': 'tides frozen', 'guardian C': 'harvest frozen',
  'hushedking A': 'rimeholt A', 'hushedking B': 'rimeholt B', 'hushedking C': 'rimeholt B',
};

/** Instrument ranges (MIDI, inclusive) by kind and desk or family. */
function rangeOf(ev) {
  switch (ev.kind) {
    case 'flute': return [60, 127];
    case 'brass': return ev.fam === 'tbn' ? [40, 77] : ev.fam === 'tba' ? [26, 60] : [41, 77];
    case 'strings': return { vn: [55, 103], va: [48, 88], vc: [36, 81], cb: [28, 67] }[ev.sec] ?? [0, 0];
    case 'choir': return [40, 81];
    case 'timp': return [36, 57];
    case 'solo': return [36, 76];
    case 'fiddle': return [55, 100];
    case 'bell': return [40, 62];
    case 'tubular': return [60, 79];
    case 'handbell': return [72, 98];
    case 'chime': return [60, 100];
    default: return null;
  }
}

/** Melodic kinds: a single note of these is a melody note (it must be marked `lead`). */
const isMelodic = (ev) => ev.midi !== undefined && (ev.kind === 'solo' || ev.kind === 'fiddle' || ev.kind === 'flute' || (ev.kind === 'brass' && (ev.fam ?? 'hn') === 'hn'));
const HARMONY = ['strings', 'choir', 'brass', 'drone', 'organ'];

const fnv = (s) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
};

/** A chord's class (test-vq-scores.mjs `chordClass`, copied). */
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
    if (!best || score > best.score) best = { score, third, fifth, iv, root: r };
  }
  let cls = 'cluster';
  if (best.third === 3 && best.fifth === 7) cls = 'minor';
  else if (best.third === 4 && best.fifth === 7) cls = 'major';
  else if (best.third === 3 && best.fifth === 6) cls = 'dim';
  else if (best.third === 4 && best.fifth === 8) cls = 'aug';
  else if (!best.third && !dissonant) cls = 'open';
  return { cls, dissonant, root: best.root };
}

/** The minor + diminished share of the harmony per moment (test-vq-scores.mjs `character`'s). */
function minorShare(s) {
  const chords = new Map();
  const melody = s.events.filter((ev) => ev.lead && ev.midi !== undefined);
  for (const ev of s.events) {
    if (HARMONY.includes(ev.kind) && ev.notes && !ev.lead) {
      const key = `${scoreLine(ev)}@${ev.beat}`;
      const c = chords.get(key);
      if (c) c.notes.push(...ev.notes);
      else chords.set(key, { from: ev.beat, to: ev.beat + ev.dur, notes: [...ev.notes] });
    }
  }
  let tri = 0;
  let minor = 0;
  for (let q = 0; q < s.lengthBeats * 4; q++) {
    const t = q / 4 + 0.125;
    const on = [...chords.values()].filter((c) => c.from <= t && c.to > t);
    if (!on.length) continue;
    const tune = melody.filter((m) => m.beat <= t && m.beat + m.dur > t).map((m) => m.midi);
    const heard = on.map((c) => chordClass([...c.notes, ...tune])).filter((h) => ['minor', 'dim', 'major', 'aug'].includes(h.cls));
    if (!heard.length) continue;
    tri++;
    minor += heard.filter((h) => h.cls === 'minor' || h.cls === 'dim').length / heard.length;
  }
  return tri ? (100 * minor) / tri : null;
}

/** Every file under a directory. */
function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

const failures = [];
const fail = (where, msg) => failures.push(`${where}: ${msg}`);
let checks = 0;
const check = (ok, where, msg) => {
  checks++;
  if (!ok) fail(where, msg);
  return ok;
};

// ---- the source and the kinds ----
for (const file of walk(path.join(root, 'src', 'engine', 'audio')).filter((f) => /\.m?js$/.test(f))) {
  check(!/Math\.random/.test(readFileSync(file, 'utf8')), path.relative(root, file), 'uses Math.random (the audio is seeded)');
}
const kinds = Object.keys(EV_KINDS);
check(kinds.length === SCORE_KINDS.length + BELL_KIND_NAMES.length && [...SCORE_KINDS, ...BELL_KIND_NAMES].every((k) => kinds.includes(k)), 'EV_KINDS', `is not SCORE_KINDS + the bells: ${kinds.join(' ')}`);
check(Object.keys(EV_SCORE_TRACKS).join() === 'hush,waking,tides,harvest,rimeholt,hushfight,guardian,hushedking,firstspring', 'EV_SCORE_TRACKS', 'the nine tracks of §5.7, in order');

/** @type {Record<string, number>} onsets a second per section (for the pulse) */
const rates = {};
const rows = [];
let completeSeen = [];
for (const track of Object.keys(EV_SCORE_TRACKS)) {
  const a = scoreTrack(track);
  const b = scoreTrack(track);
  check(JSON.stringify(a.sections) === JSON.stringify(b.sections), track, 'two builds differ');
  let carries = false;
  for (const [key, s] of Object.entries(a.sections)) {
    const where = `${track} ${key}`;
    const bpb = s.bpb;
    const barOf = (beat) => Math.floor(beat / bpb + 1e-9);
    const events = /** @type {any[]} */ (s.events);
    check(s.issues.length === 0, where, `melody bar lines off the bar: ${s.issues.join('; ')}`);
    const mood = MOOD[where];
    if (!check(!!mood, where, 'no MOOD entry')) continue;
    check(s.bpm === mood.bpm && bpb === mood.bpb, where, `tempo ${s.bpm} bpm, ${bpb} beats a bar — MOOD says ${mood.bpm}, ${mood.bpb}`);

    // kinds, extent, velocities, stamps, ranges, holds
    for (const ev of events) {
      if (!kinds.includes(ev.kind)) fail(where, `bar ${barOf(ev.beat)}: kind "${ev.kind}"`);
      if (!(ev.beat >= 0 && ev.beat < s.lengthBeats)) fail(where, `${ev.kind} at beat ${ev.beat} outside the section`);
      if (ev.dur !== undefined && ev.beat + ev.dur > s.lengthBeats + 1e-6) fail(where, `bar ${barOf(ev.beat)}: ${ev.kind} ends at beat ${ev.beat + ev.dur} > ${s.lengthBeats}`);
      const vels = ev.roll ? ev.roll : [ev.vel];
      if (!vels.every((v) => typeof v === 'number' && v > 0 && v <= 1)) fail(where, `bar ${barOf(ev.beat)}: ${ev.kind} velocity ${vels.join('/')} outside (0, 1]`);
      if (typeof ev.jitter !== 'number' || Math.abs(ev.jitter) > 0.08) fail(where, `bar ${barOf(ev.beat)}: ${ev.kind} without a stamped jitter`);
      if (Object.hasOwn(ROUND_ROBINS, ev.kind) && !(ev.kind === 'timp' && ev.roll) && !(Number.isInteger(ev.rr) && ev.rr >= 0)) fail(where, `bar ${barOf(ev.beat)}: ${ev.kind} without a stamped rr`);
      const range = rangeOf(ev);
      if (range) for (const m of pitchesOf(ev)) if (m < range[0] || m > range[1]) fail(where, `bar ${barOf(ev.beat)}: ${scoreLine(ev)} ${ev.kind}${ev.sec || ev.fam ? '/' + (ev.sec ?? ev.fam) : ''} note ${m} outside ${range[0]}–${range[1]}`);
      if (isMelodic(ev) && !ev.lead) fail(where, `bar ${barOf(ev.beat)}: a ${ev.kind} melody note not marked lead`);
      if (ev.kind === 'harp' && typeof ev.pan !== 'number') fail(where, `bar ${barOf(ev.beat)}: a harp note without a pan (AudioSystem _pluck sets it)`);
      if (SWITCHING.includes(track) && isHeld(ev)) {
        // (a pedal re-spoken every bar, a beat into the next: the overhang at a switch ≤ a beat)
        const pedal = ev.kind === 'drone' || (ev.kind === 'organ' && ev.pedal);
        const max = pedal ? bpb + 1 : bpb;
        if (ev.dur > max + 1e-9) fail(where, `bar ${barOf(ev.beat)}: ${pedal ? 'pedal' : scoreLine(ev)} held ${ev.dur} beats > ${max}`);
      }
    }
    const leads = events.filter((ev) => ev.lead && pitchesOf(ev).length);
    check(leads.length > 0, where, 'no lead events');

    // the low-interval rule
    const held = [];
    events.forEach((ev, i) => {
      if (isHeld(ev)) for (const m of pitchesOf(ev)) held.push({ from: ev.beat, to: ev.beat + ev.dur, midi: m, line: scoreLine(ev), ev: i, exact: !!ev.exact, lead: !!ev.lead });
    });
    const muddy = [];
    for (let i = 0; i < held.length; i++) {
      for (let j = i + 1; j < held.length; j++) {
        const p = held[i];
        const q = held[j];
        if (p.from >= q.to || q.from >= p.to || p.midi === q.midi || (p.ev === q.ev && p.exact)) continue;
        if (!clearPair(p.midi, q.midi)) muddy.push(`bar ${barOf(Math.max(p.from, q.from))}: ${p.line} ${p.midi} / ${q.line} ${q.midi}`);
      }
    }
    checks++;
    if (muddy.length) fail(where, `${muddy.length} muddy pairs (LOW_LIMIT): ${(VERBOSE ? muddy : muddy.slice(0, 6)).join('; ')}${!VERBOSE && muddy.length > 6 ? ' …' : ''}`);

    // the lane rule
    const groups = new Map();
    for (const ev of leads) {
      const k = `${scoreLine(ev)}@${ev.beat}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(...pitchesOf(ev).map((m) => ({ m, beat: ev.beat, line: scoreLine(ev) })));
    }
    const misses = [];
    for (const notes of groups.values()) {
      const crowd = notes.map(({ m, beat }) => held.find((h) => !h.lead && h.from <= beat + 1e-9 && h.to > beat + 1e-9 && Math.abs(h.midi - m) <= 2));
      if (crowd.every(Boolean)) misses.push(`bar ${barOf(notes[0].beat)} beat ${+(notes[0].beat % bpb).toFixed(2)}: ${notes[0].line} ${notes[0].m} / ${crowd[0].line} ${crowd[0].midi}`);
    }
    const lane = groups.size ? 1 - misses.length / groups.size : 1;
    check(lane >= 0.9, where, `lane rule ${(lane * 100).toFixed(1)} % < 90 %: ${(VERBOSE ? misses : misses.slice(0, 8)).join('; ')}`);

    // lines at once
    let maxLines = 0;
    const pitched = events.filter((ev) => !STRUCK.includes(ev.kind) && pitchesOf(ev).length);
    for (let k = 0; k < s.lengthBeats; k++) {
      const lines = new Set();
      for (const ev of pitched) if (ev.beat < k + 1 - 1e-9 && ev.beat + Math.max(ev.dur ?? 0, 0.05) > k + 1e-9) lines.add(scoreLine(ev));
      maxLines = Math.max(maxLines, lines.size);
    }
    check(maxLines <= 7, where, `${maxLines} lines at once`);

    // doubled onsets
    const starts = new Map();
    const doubled = [];
    for (const ev of events) {
      const who = `${ev.kind}/${ev.fam ?? ev.sec ?? ev.type ?? ''}${ev.far ? '/far' : ''}`;
      const k = `${who}@${ev.beat.toFixed(4)}`;
      const ps = pitchesOf(ev).length ? pitchesOf(ev) : [-1];
      const seen = starts.get(k) ?? [];
      const both = ps.filter((m) => seen.includes(m));
      if (both.length) doubled.push(`bar ${barOf(ev.beat)} beat ${+(ev.beat % bpb).toFixed(2)}: ${who}`);
      starts.set(k, seen.concat(ps));
    }
    check(!doubled.length, where, `${doubled.length} doubled onsets: ${doubled.slice(0, 6).join('; ')}`);

    // slurs on their predecessor's jitter
    const slurred = [];
    for (const ev of events) {
      if (!ev.tied || ev.midi === undefined) continue;
      const who = (x) => `${x.kind}/${x.fam ?? x.sec ?? ''}/${scoreLine(x)}`;
      const from = events.find((x) => x !== ev && who(x) === who(ev) && x.next === ev.midi && x.beat < ev.beat && x.beat + x.dur > ev.beat - 0.5 && x.beat + x.dur <= ev.beat + 1e-6);
      if (from && from.jitter !== ev.jitter) slurred.push(`bar ${barOf(ev.beat)}`);
    }
    check(!slurred.length, where, `${slurred.length} slurs pulled apart by their jitter: ${slurred.slice(0, 4).join('; ')}`);

    // held brass doubling the melody above it
    const tune = leads.flatMap((ev) => pitchesOf(ev).map((m) => ({ from: ev.beat, to: ev.beat + (ev.dur ?? 0), midi: m, line: scoreLine(ev) })));
    const above = [];
    for (const h of held) {
      if (events[h.ev].kind !== 'brass' || h.lead) continue;
      const l = tune.find((x) => x.line !== h.line && x.from < h.to - 1e-9 && x.to > h.from + 1e-9 && x.midi < h.midi && pcOf(x.midi) === pcOf(h.midi));
      if (l) above.push(`bar ${barOf(h.from)}: ${h.line} ${h.midi} over ${l.line} ${l.midi}`);
    }
    check(!above.length, where, `${above.length} held brass notes double the melody above it: ${above.slice(0, 6).join('; ')}`);

    // clashes against held harmony (CINEMATIC_CAMPAIGNS §9.4): a melody onset a minor second (or a
    // major seventh, a minor ninth) from a held note of an accompanying line sounding with it
    const clashes = [];
    for (const ev of leads) {
      // (a held melody note — a beat or longer: a passing note may rub, a held one may not)
      if ((ev.dur ?? 0) < 1) continue;
      for (const m of pitchesOf(ev)) {
        const h = held.find((x) => !x.lead && x.from <= ev.beat + 1e-9 && x.to > ev.beat + 1e-9 && [1, 11, 13].includes(Math.abs(x.midi - m)));
        if (h) clashes.push(`bar ${barOf(ev.beat)} beat ${+(ev.beat % bpb).toFixed(2)}: ${scoreLine(ev)} ${m} / ${h.line} ${h.midi}`);
      }
    }
    const clashShare = groups.size ? clashes.length / groups.size : 0;
    check(clashShare <= 0.08, where, `${clashes.length} melody onsets clash with held harmony (${(clashShare * 100).toFixed(1)} % > 8 %): ${clashes.slice(0, 6).join('; ')}`);

    // the mood: the lead's register, the mode, the onsets a second
    const lead = leads.filter((ev) => ev.kind === mood.lead && scoreLine(ev) === 'lead').flatMap(pitchesOf);
    const lo = Math.min(...lead);
    const hi = Math.max(...lead);
    check(lead.length > 0 && lo >= mood.reg[0] && hi <= mood.reg[1], where, `the lead (${mood.lead}) spans ${lo}–${hi}, MOOD ${mood.reg.join('–')}`);
    const allowed = new Set([...mood.pcs, ...(mood.chroma ?? [])]);
    const outside = events.filter((ev) => pitchesOf(ev).some((m) => !allowed.has(pcOf(m)))).map((ev) => `bar ${barOf(ev.beat)} ${scoreLine(ev)} ${pitchesOf(ev).filter((m) => !allowed.has(pcOf(m))).join(',')}`);
    check(!outside.length, where, `notes outside ${mood.key}: ${[...new Set(outside)].slice(0, 6).join('; ')}`);
    const onsets = new Set(events.map((ev) => Math.round(ev.beat * 24))).size;
    const rate = onsets / ((s.lengthBeats * 60) / s.bpm);
    rates[where] = rate;
    check(rate >= mood.rate[0] && rate <= mood.rate[1], where, `${rate.toFixed(2)} onsets a second, MOOD ${mood.rate.join('–')}`);

    // the motif: consecutive notes of one line in the track's key — the first three, the four, the retrograde
    const lines = new Map();
    for (const ev of events) {
      if (ev.midi === undefined) continue;
      const ln = BELL_LINES.includes(ev.kind) ? `${ev.kind}${ev.far ? '/far' : ''}` : ev.lead ? scoreLine(ev) : null;
      if (!ln) continue;
      if (!lines.has(ln)) lines.set(ln, []);
      // (a melody doubled in octaves: one note a beat — the highest)
      const evs = lines.get(ln);
      const prev = evs[evs.length - 1];
      if (prev && Math.abs(prev.beat - ev.beat) < 1e-6) { if (ev.midi > prev.midi) evs[evs.length - 1] = ev; } else evs.push(ev);
    }
    const has = (pcs) => [...lines.values()].some((evs) => evs.some((_, i) => pcs.every((p, k) => evs[i + k] && pcOf(evs[i + k].midi) === p)));
    const keys = KEYS[track];
    const forward = (keys.major ?? []).some((t) => has(MOTIF.slice(0, 3).map((x) => (t + x) % 12)))
      || (keys.minor ?? []).some((t) => has(MOTIF_MINOR.map((x) => (t + x) % 12)));
    const complete = (keys.major ?? []).some((t) => has(MOTIF.map((x) => (t + x) % 12)));
    const retro = keys.retro !== undefined && has(RETRO.map((x) => (keys.retro + x) % 12));
    if (complete) completeSeen.push(where);
    if (mood.motif === 'retro') check(retro, where, 'the Hush Bell\'s retrograde is not there (MOOD says it is)');
    if (mood.motif === 4) check(complete, where, 'the motif complete (all four notes) is not there');
    carries ||= forward || retro;

    // the full cadence of firstspring A on D
    if (where === 'firstspring A') {
      const t = s.lengthBeats - bpb + 1e-6;
      const sounding = events.filter((ev) => !STRUCK.includes(ev.kind) && pitchesOf(ev).length && ev.beat <= t && ev.beat + (ev.dur ?? 0.5) > t);
      check(pcOf(Math.min(...sounding.flatMap(pitchesOf))) === 2, where, 'the last bar does not stand on D');
    }

    const ms = minorShare(s);
    rows.push({
      section: where, bpm: `${s.bpm}/${bpb}`, bars: s.lengthBeats / bpb, events: events.length, lead: `${mood.lead} ${lo}–${hi}`,
      mean: (lead.reduce((x, y) => x + y, 0) / Math.max(1, lead.length)).toFixed(1), minor: ms === null ? '—' : `${ms.toFixed(0)}%`,
      rate: rate.toFixed(2), lines: maxLines, lane: `${(lane * 100).toFixed(0)}%`, muddy: muddy.length, clash: clashes.length, motif: complete ? '4' : forward ? '3' : retro ? 'retro' : '—', hash: fnv(JSON.stringify(events)),
    });
  }
  check(carries, track, 'carries neither the motif\'s first three notes nor the retrograde');
}
check(completeSeen.length === 1 && completeSeen[0] === 'firstspring A', 'the motif', `complete in ${completeSeen.join(', ') || 'no section'} — only firstspring A may hold all four`);
for (const [fight, explore] of Object.entries(PULSE)) {
  check(rates[fight] >= rates[explore], fight, `the pulse: ${rates[fight]?.toFixed(2)} onsets a second < ${explore}'s ${rates[explore]?.toFixed(2)}`);
}

// ---- the table ----
const cols = [['section', 'section'], ['bpm', 'bpm/bpb'], ['events', 'events'], ['lead', 'lead'], ['mean', 'mean'], ['minor', 'minor+dim'],
  ['rate', 'onsets/s'], ['lines', 'lines'], ['lane', 'lane'], ['muddy', 'muddy'], ['clash', 'clash'], ['motif', 'motif'], ['hash', 'hash']];
const widths = cols.map(([k, h]) => Math.max(h.length, ...rows.map((r) => String(r[k]).length)));
const line = (vals) => vals.map((v, i) => String(v).padEnd(widths[i])).join('  ');
console.log(line(cols.map(([, h]) => h)));
console.log(widths.map((w) => '-'.repeat(w)).join('  '));
for (const r of rows) console.log(line(cols.map(([k]) => r[k])));
console.log('');
if (failures.length) {
  console.log(`ev:test FAILED — ${failures.length} failure(s) of ${checks} checks:`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`ev:test ok — ${checks} checks, ${rows.length} sections`);
