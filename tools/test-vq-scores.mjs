#!/usr/bin/env node
/**
 * test-vq-scores.mjs — the structural test of Vanquish the Evil Dragon's six score tracks
 * (`npm run vq:test`; src/engine/audio/vanquish/Scores.js on the kit of ScoreKit.js): Node only,
 * no browser, no GPU. It builds every track twice and asserts what the orchestration rules say
 * (docs/contracts/DRAGON_CAMPAIGN.md §6.9, the music overhaul's design):
 *   - the kinds: only the new instruments' kinds and AudioSystem's harp and flute (ScoreKit
 *     `SCORE_KINDS` exactly those); both builds byte-
 *     identical; no `Math.random` anywhere under src/engine/audio/;
 *   - every event inside its section (and every melody bar line on a bar); in siege, ascent and
 *     dragon no held note longer than a bar, no pedal or drone longer than 2 bars + 1 beat;
 *   - the ranges (flute ≥ C4, trombone ≥ E2, tuba ≥ D1, horn F2–F5, violins ≥ G3, violas ≥ C3,
 *     celli ≥ C2, basses ≥ E1, choir E2–A5, timpani C2–A3) and velocities in (0, 1];
 *   - the low-interval rule (ScoreKit `LOW_LIMIT`) on every pair of held notes sounding together,
 *     across lines too (the notes of one exact cluster exempt);
 *   - the lane rule: on ≥ 90 % of melody onsets no held note of an accompanying line within ±2
 *     semitones of the melody note (a line doubled in octaves: in one of its octaves at least);
 *   - at most 7 lines at once per beat (a melody and its octave doubling one line, a split voicing
 *     one line; percussion not counted);
 *   - the modes kept: no A natural in ascent B, dragon B's grind (its strings' bass line and the low
 *     brass) in C locrian, no G natural at all in dragon A and B; in the dragon no root-position
 *     major chord but D♭ (its Neapolitan) in any half bar — the chord heard at the half bar's middle
 *     (`heardChord`): the held notes of a beat or longer (melodies too), not the exact colour
 *     clusters, not a swell in its first half, the timpani's strokes for 2 beats, read by
 *     `chordClass` with the lowest note on its root;
 *   - no instrument (kind and desk, family or drum type) struck twice at once: two of its events on
 *     one beat with a pitch in common (two timpani strokes on a downbeat, a strum on the root line's
 *     note, a harmony cello on the cello line's note);
 *   - no held brass note of an accompanying line on a sounding melody note's pitch class above it
 *     (a swell's or a chorale's top doubling the tune an octave or more up);
 *   - the full cadences (CADENCES: triumph B's E♭) in root position: the lowest note sounding and
 *     the lowest note of every harmony voicing on the chord's root;
 *   - every section has its melody marked `lead` (and every single melodic note of the solo cello,
 *     fiddle, flute or horns is); `rr` stamped on every rendered stroke, `jitter` on every event; a
 *     slur's tied note with the jitter of the note it slurs on from (the join on its beat);
 *   - the character guard: in the dark sections (dread A/B, siege A/B, ascent B, dragon A/B/C) the
 *     minor + diminished share of the triads and the minor-second / tritone share of the harmony
 *     within 5 points of the 8eae8ff scores, the melody's mean pitch within 3 semitones of theirs
 *     (plus the octave the design moved it: dread A's flute). The shares are sandbox/vq_audio.js
 *     `scoreCharacter`'s (its `chordClass` copied, by pitch class, the same harmony kinds; one split
 *     voicing one chord) taken per moment — each quarter beat counted once, every harmony chord
 *     sounding then heard with the melody notes sounding with it — and measured the same way on
 *     the 8eae8ff scores: `scoreCharacter` weights each event by its beats, so the old scores'
 *     doubled harmony (a pad, a choir and a tremolo on one chord) counted two or three times, and
 *     their choirs held the theme's own notes in unison, which the lane rule now leaves to the
 *     melody. Its per-event shares are printed beside (Δ exact; the m2 / tritone share itself with
 *     8eae8ff's), against .check/vqm/understand/baseline.md's table, for information.
 * It prints a table per section — with, for information, the most lines per bar, the mean number
 * of held notes in C2–B3, parallel octaves between a chord line's voicings and the event hash
 * (FNV-1a of the section's events) — and every failure with its bar.
 *
 *   node tools/test-vq-scores.mjs [--verbose]
 *     --verbose   list every lane-rule miss and low-interval violation, not only the first few
 *
 * Exit code 1 when an assertion fails.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { SCORE_TRACKS, scoreTrack } from '../src/engine/audio/vanquish/Scores.js';
import { SCORE_KINDS, ROUND_ROBINS, PERCUSSION_KINDS, clearPair, isHeld, scoreLine, pitchesOf, pcOf } from '../src/engine/audio/vanquish/ScoreKit.js';

const VERBOSE = process.argv.includes('--verbose');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The kinds the rewritten scores may emit: the new instruments and AudioSystem's harp and flute. */
const NEW_KINDS = ['strings', 'solo', 'fiddle', 'brass', 'choir', 'organ', 'drone', 'drum', 'timp', 'toll', 'tamtam', 'cymbal', 'snare', 'jingle', 'clap', 'lute', 'harp', 'flute'];
/** The tracks whose sections switch at any bar line (holds ≤ a bar, pedals ≤ 2 bars + 1 beat). */
const SWITCHING = ['siege', 'ascent', 'dragon'];
/** The dark sections of the character guard. */
const DARK = ['dread A', 'dread B', 'siege A', 'siege B', 'ascent B', 'dragon A', 'dragon B', 'dragon C'];
/**
 * The 8eae8ff scores' character: `minorDim` and `dissonant` the shares (%) per moment as
 * `character` measures them (the old melody kinds — horn, cuivré, flute, fiddle, solo cello and the
 * low brass's lines — as the melody; every old harmony event its own chord), `melody` the mean MIDI
 * pitch of their melodic notes; `exact`: sandbox/vq_audio.js `scoreCharacter`'s per-event minor +
 * dim and m2 / tritone shares on them (.check/vqm/understand/baseline.md); `shift`: semitones the
 * design moved the melody (dread A's flute up an octave: a flute at G3 was below the instrument).
 */
const BASELINE = {
  'dread A': { minorDim: 71.9, dissonant: 12.5, melody: 60, shift: 12, exact: [75, 0] },
  'dread B': { minorDim: 37.5, dissonant: 1.6, melody: 64.19, exact: [33.3, 0] },
  'siege A': { minorDim: 80.6, dissonant: 51.6, melody: 56.67, exact: [80, 17.7] },
  'siege B': { minorDim: 78.1, dissonant: 54.7, melody: 62.03, exact: [87.5, 30.7] },
  'ascent B': { minorDim: 98.4, dissonant: 55.5, melody: 57.52, exact: [100, 33.7] },
  'dragon A': { minorDim: 87.5, dissonant: 74.2, melody: 53.08, exact: [88.2, 34.1] },
  'dragon B': { minorDim: 80.7, dissonant: 68, melody: 62.84, exact: [81.3, 33.5] },
  'dragon C': { minorDim: 96.9, dissonant: 87.5, melody: 60.66, exact: [100, 44.9] },
};

/** The full cadences the design keeps, by section: [bar, the root's pitch class] — triumph B's E♭ at its phrase's close and its end. */
const CADENCES = { 'triumph B': [[8, 3], [14, 3], [15, 3]] };

/** Instrument ranges (MIDI, inclusive) by kind and desk or family. */
function rangeOf(ev) {
  switch (ev.kind) {
    case 'flute': return [60, 127];
    case 'brass': return ev.fam === 'tbn' ? [40, 77] : ev.fam === 'tba' ? [26, 60] : [41, 77];
    case 'strings': return { vn: [55, 103], va: [48, 88], vc: [36, 81], cb: [28, 67] }[ev.sec] ?? [0, 0];
    case 'choir': return [40, 81];
    case 'timp': return [36, 57];
    default: return null;
  }
}

/** Melodic kinds: a single note of these is a melody note (it must be marked `lead`). */
const isMelodic = (ev) => ev.midi !== undefined && (ev.kind === 'solo' || ev.kind === 'fiddle' || ev.kind === 'flute' || (ev.kind === 'brass' && (ev.fam ?? 'hn') === 'hn'));
/** Harmony kinds of the character guard (sandbox/vq_audio.js STEM_KINDS.harmony's new kinds). */
const HARMONY = ['strings', 'choir', 'brass', 'drone', 'organ'];

const fnv = (s) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
};
const pct = (x) => (x === null ? '—' : `${x.toFixed(1)}%`);

/**
 * A chord's quality from its pitch classes — sandbox/vq_audio.js `chordClass`, copied as it is (and
 * the root it reads, for `heardChord`).
 * @param {number[]} notes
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

/** The pitched kinds whose held notes make the chord a half bar sounds (`heardChord`). */
const HEARD = ['strings', 'brass', 'choir', 'organ', 'drone', 'solo', 'fiddle', 'flute'];
const PC_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

/**
 * The chord heard at beat `at` (a half bar's middle): the held notes sounding then — a beat or
 * longer of the pitched kinds (HEARD), melodies included; not an `exact` colour cluster (the
 * tremolo clusters), not a swell before its middle (it is still at a third of its crest or less),
 * nothing shorter than a beat (ostinati, the grind's 8ths and 16ths, stabs, passing notes) — and the
 * timpani's strokes (2 beats: the bass's weight; the bells and the other percussion are colour),
 * read as `chordClass` reads a chord (its best root by pitch class) — with that root, the lowest
 * note's pitch class (`bass`) and the pitch classes (`pcs`). Null: nothing held.
 * @param {any[]} events @param {number} at
 */
function heardChord(events, at) {
  const notes = [];
  for (const ev of events) {
    if (ev.beat > at) break;
    let on = false;
    if (ev.kind === 'timp') on = !ev.roll && at < ev.beat + 2;
    else if (HEARD.includes(ev.kind) && !ev.exact && (ev.dur ?? 0) >= 1) on = at < ev.beat + ev.dur && !(ev.art === 'swell' && at < ev.beat + ev.dur / 2);
    if (on) notes.push(...pitchesOf(ev));
  }
  if (!notes.length) return null;
  const { cls, root } = chordClass(notes);
  const pcs = [...new Set(notes.map(pcOf))].sort((x, y) => x - y).map((p) => PC_NAMES[p]).join(' ');
  return { cls, root, bass: pcOf(Math.min(...notes)), pcs };
}

/**
 * A section's character: the melody's duration-weighted mean pitch (single melodic notes: the solo
 * cello, fiddle, flute, horns — not the trombones' and tubas' doublings, like scoreCharacter's
 * melody kinds); its harmony — chords of the harmony kinds, not melodies, the families of one split
 * voicing (one line, one beat) merged into one chord — measured two ways:
 *   - `minorDim`, `dissonant`: per moment (quarter beats): every harmony chord sounding, heard with
 *     the melody notes sounding with it, classified (`chordClass`); a moment is dissonant when one
 *     of them has a minor second or a tritone, and counts the minor + diminished share of the
 *     triads among them — over the moments with harmony (with a triad);
 *   - `exact`: sandbox/vq_audio.js `scoreCharacter`'s shares, each chord weighted by its beats.
 */
function character(s) {
  let mw = 0;
  let ms = 0;
  const chords = new Map();
  const melody = [];
  for (const ev of s.events) {
    if (isMelodic(ev)) {
      const w = ev.dur ?? 1;
      mw += w;
      ms += w * ev.midi;
    }
    if (ev.lead && ev.midi !== undefined) melody.push(ev);
    if (HARMONY.includes(ev.kind) && ev.notes && !ev.lead) {
      const key = `${scoreLine(ev)}@${ev.beat}`;
      const c = chords.get(key);
      if (c) c.notes.push(...ev.notes);
      else chords.set(key, { from: ev.beat, to: ev.beat + ev.dur, notes: [...ev.notes] });
    }
  }
  const triadic = (cls) => cls === 'minor' || cls === 'dim' || cls === 'major' || cls === 'aug';
  // per event, weighted by beats (scoreCharacter)
  const harm = { minor: 0, major: 0, dim: 0, aug: 0, open: 0, cluster: 0 };
  let harmBeats = 0;
  let dissBeats = 0;
  for (const c of chords.values()) {
    const { cls, dissonant } = chordClass(c.notes);
    harm[cls] += c.to - c.from;
    harmBeats += c.to - c.from;
    if (dissonant) dissBeats += c.to - c.from;
  }
  const triads = harm.minor + harm.major + harm.dim + harm.aug;
  // per moment, with the melody
  let moments = 0;
  let dissMoments = 0;
  let triadMoments = 0;
  let minorMoments = 0;
  for (let q = 0; q < s.lengthBeats * 4; q++) {
    const t = q / 4 + 0.125;
    const on = [...chords.values()].filter((c) => c.from <= t && c.to > t);
    if (!on.length) continue;
    const tune = melody.filter((m) => m.beat <= t && m.beat + m.dur > t).map((m) => m.midi);
    const heard = on.map((c) => chordClass([...c.notes, ...tune]));
    moments++;
    if (heard.some((h) => h.dissonant)) dissMoments++;
    const tri = heard.filter((h) => triadic(h.cls));
    if (tri.length) {
      triadMoments++;
      minorMoments += tri.filter((h) => h.cls === 'minor' || h.cls === 'dim').length / tri.length;
    }
  }
  return {
    melody: mw ? ms / mw : null,
    minorDim: triadMoments ? (100 * minorMoments) / triadMoments : null,
    dissonant: moments ? (100 * dissMoments) / moments : 0,
    exact: [triads ? (100 * (harm.minor + harm.dim)) / triads : null, harmBeats ? (100 * dissBeats) / harmBeats : 0],
  };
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

// ---- the source: no Math.random in the audio code ----
for (const file of walk(path.join(root, 'src', 'engine', 'audio')).filter((f) => /\.m?js$/.test(f))) {
  const text = readFileSync(file, 'utf8');
  check(!/Math\.random/.test(text), path.relative(root, file), 'uses Math.random (the audio is seeded)');
}
check(NEW_KINDS.every((k) => SCORE_KINDS.includes(/** @type {any} */ (k))), 'SCORE_KINDS', `lacks one of ${NEW_KINDS.join(' ')}`);
check(SCORE_KINDS.every((k) => NEW_KINDS.includes(k)), 'SCORE_KINDS', `holds a kind no instrument plays: ${SCORE_KINDS.filter((k) => !NEW_KINDS.includes(k)).join(' ')}`);

const rows = [];
for (const track of Object.keys(SCORE_TRACKS)) {
  const a = scoreTrack(track);
  const b = scoreTrack(track);
  check(JSON.stringify(a.sections) === JSON.stringify(b.sections), track, 'two builds differ');
  for (const [key, s] of Object.entries(a.sections)) {
    const where = `${track} ${key}`;
    const bpb = s.bpb;
    const barOf = (beat) => Math.floor(beat / bpb + 1e-9);
    const events = /** @type {any[]} */ (s.events);
    check(s.issues.length === 0, where, `melody bar lines off the bar: ${s.issues.join('; ')}`);

    // kinds, extent, velocities, stamps, ranges
    const kinds = new Set();
    for (const ev of events) {
      kinds.add(ev.kind);
      if (!NEW_KINDS.includes(ev.kind)) fail(where, `bar ${barOf(ev.beat)}: old kind "${ev.kind}"`);
      if (!(ev.beat >= 0 && ev.beat < s.lengthBeats)) fail(where, `${ev.kind} at beat ${ev.beat} outside the section`);
      if (ev.dur !== undefined && ev.beat + ev.dur > s.lengthBeats + 1e-6) fail(where, `bar ${barOf(ev.beat)}: ${ev.kind} ends at beat ${ev.beat + ev.dur} > ${s.lengthBeats}`);
      const vels = ev.roll ? ev.roll : [ev.vel];
      if (!vels.every((v) => typeof v === 'number' && v > 0 && v <= 1)) fail(where, `bar ${barOf(ev.beat)}: ${ev.kind} velocity ${vels.join('/')} outside (0, 1]`);
      if (typeof ev.jitter !== 'number' || Math.abs(ev.jitter) > 0.08) fail(where, `bar ${barOf(ev.beat)}: ${ev.kind} without a stamped jitter`);
      if (Object.hasOwn(ROUND_ROBINS, ev.kind) && !(ev.kind === 'timp' && ev.roll)) {
        if (!(Number.isInteger(ev.rr) && ev.rr >= 0 && ev.rr < ROUND_ROBINS[ev.kind])) fail(where, `bar ${barOf(ev.beat)}: ${ev.kind} without a stamped rr`);
      }
      if (ev.kind === 'timp' && !ev.roll && typeof ev.vel !== 'number') fail(where, `bar ${barOf(ev.beat)}: a timpani stroke without vel`);
      const range = rangeOf(ev);
      if (range) for (const m of pitchesOf(ev)) if (m < range[0] || m > range[1]) fail(where, `bar ${barOf(ev.beat)}: ${scoreLine(ev)} ${ev.kind}${ev.sec || ev.fam ? '/' + (ev.sec ?? ev.fam) : ''} note ${m} outside ${range[0]}–${range[1]}`);
      if (ev.kind === 'brass' && (!ev.fam || !ev.art)) fail(where, `bar ${barOf(ev.beat)}: brass without fam/art (the old section stab)`);
      if (isMelodic(ev) && !ev.lead) fail(where, `bar ${barOf(ev.beat)}: a ${ev.kind} melody note not marked lead`);
      if (SWITCHING.includes(track) && isHeld(ev)) {
        const pedal = ev.kind === 'drone' || (ev.kind === 'organ' && ev.pedal);
        const max = pedal ? 2 * bpb + 1 : bpb;
        if (ev.dur > max + 1e-9) fail(where, `bar ${barOf(ev.beat)}: ${pedal ? 'pedal' : scoreLine(ev)} held ${ev.dur} beats > ${max}`);
      }
    }
    checks++;
    const leads = events.filter((ev) => ev.lead && pitchesOf(ev).length);
    check(leads.length > 0, where, 'no lead events (its melody is not marked)');

    // held notes: the low-interval rule
    const held = [];
    events.forEach((ev, i) => {
      if (isHeld(ev)) for (const m of pitchesOf(ev)) held.push({ from: ev.beat, to: ev.beat + ev.dur, midi: m, line: scoreLine(ev), ev: i, exact: !!ev.exact, lead: !!ev.lead });
    });
    const muddy = [];
    for (let i = 0; i < held.length; i++) {
      for (let j = i + 1; j < held.length; j++) {
        const p = held[i];
        const q = held[j];
        if (p.from >= q.to || q.from >= p.to || p.midi === q.midi) continue;
        if (p.ev === q.ev && p.exact) continue;
        if (!clearPair(p.midi, q.midi)) muddy.push(`bar ${barOf(Math.max(p.from, q.from))}: ${p.line} ${p.midi} / ${q.line} ${q.midi}`);
      }
    }
    checks++;
    if (muddy.length) fail(where, `${muddy.length} muddy pairs (LOW_LIMIT): ${(VERBOSE ? muddy : muddy.slice(0, 6)).join('; ')}${!VERBOSE && muddy.length > 6 ? ' …' : ''}`);

    // the lane rule: a melody onset (its notes in every octave its line doubles it at) is clear
    // when no held note of an accompanying line lies within ±2 semitones of it in one of them
    const groups = new Map();
    for (const ev of leads) {
      const key = `${scoreLine(ev)}@${ev.beat}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...pitchesOf(ev).map((m) => ({ m, beat: ev.beat, line: scoreLine(ev) })));
    }
    const onsets = groups.size;
    const misses = [];
    for (const notes of groups.values()) {
      const crowd = notes.map(({ m, beat }) => held.find((h) => !h.lead && h.from <= beat + 1e-9 && h.to > beat + 1e-9 && Math.abs(h.midi - m) <= 2));
      if (crowd.every(Boolean)) {
        const { m, beat, line } = notes[0];
        misses.push(`bar ${barOf(beat)} beat ${+(beat % bpb).toFixed(2)}: ${line} ${m} / ${crowd[0].line} ${crowd[0].midi}`);
      }
    }
    const lane = onsets ? 1 - misses.length / onsets : 1;
    check(lane >= 0.9, where, `lane rule ${(lane * 100).toFixed(1)} % < 90 %: ${(VERBOSE ? misses : misses.slice(0, 8)).join('; ')}${!VERBOSE && misses.length > 8 ? ' …' : ''}`);

    // lines at once (per beat) and per bar
    let maxLines = 0;
    let maxAt = 0;
    let maxBarLines = 0;
    const pitched = events.filter((ev) => !PERCUSSION_KINDS.includes(ev.kind) && pitchesOf(ev).length);
    for (let k = 0; k < s.lengthBeats; k++) {
      const lines = new Set();
      for (const ev of pitched) if (ev.beat < k + 1 - 1e-9 && ev.beat + Math.max(ev.dur ?? 0, 0.05) > k + 1e-9) lines.add(scoreLine(ev));
      if (lines.size > maxLines) {
        maxLines = lines.size;
        maxAt = k;
      }
    }
    for (let bar = 0; bar < s.lengthBeats / bpb; bar++) {
      const lines = new Set();
      for (const ev of pitched) if (ev.beat < (bar + 1) * bpb - 1e-9 && ev.beat + Math.max(ev.dur ?? 0, 0.05) > bar * bpb + 1e-9) lines.add(scoreLine(ev));
      maxBarLines = Math.max(maxBarLines, lines.size);
    }
    check(maxLines <= 7, where, `${maxLines} lines at once at bar ${barOf(maxAt)} beat ${maxAt % bpb}`);

    // held notes in C2–B3 (mean over the beats), parallel octaves within chord lines
    let low = 0;
    for (let k = 0; k < s.lengthBeats; k++) {
      const t = k + 0.5;
      low += held.filter((h) => h.from <= t && h.to > t && h.midi >= 36 && h.midi <= 59).length;
    }
    const lowMean = low / s.lengthBeats;
    let parallels = 0;
    const lastOf = new Map();
    for (const ev of events) {
      if (!HARMONY.includes(ev.kind) || !ev.notes || ev.notes.length < 2 || ev.lead) continue;
      const line = scoreLine(ev);
      const prev = lastOf.get(line);
      const cur = [...ev.notes].sort((x, y) => x - y);
      if (prev && prev.length === cur.length) {
        for (let i = 0; i < cur.length; i++) {
          for (let j = i + 1; j < cur.length; j++) {
            if ((prev[j] - prev[i]) % 12 === 0 && (cur[j] - cur[i]) % 12 === 0 && cur[i] !== prev[i] && Math.sign(cur[i] - prev[i]) === Math.sign(cur[j] - prev[j])) parallels++;
          }
        }
      }
      lastOf.set(line, cur);
    }

    // the modes the design keeps: no A natural in the ascent's fight; the dragon's grind (the
    // strings' bass line and the low brass) in C locrian — G♭, never G — and no G natural anywhere
    // in its phases 1 and 2 (a G under or over a G♭ is the semitone the mode never has)
    const outOf = (keep, pcs) => events.filter((ev) => keep(ev) && pitchesOf(ev).some((m) => !pcs.includes(pcOf(m)))).map((ev) => barOf(ev.beat));
    if (where === 'ascent B') {
      const bars = outOf(() => true, [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11]);
      check(!bars.length, where, `an A natural in bars ${[...new Set(bars)].join(' ')}`);
    }
    if (where === 'dragon B') {
      const bars = outOf((ev) => scoreLine(ev) === 'bass' || scoreLine(ev) === 'grind', [0, 1, 3, 5, 6, 8, 10]);
      check(!bars.length, where, `the grind leaves C locrian in bars ${[...new Set(bars)].join(' ')}`);
    }
    if (where === 'dragon A' || where === 'dragon B') {
      const gs = events.filter((ev) => pitchesOf(ev).some((m) => pcOf(m) === 7)).map((ev) => `bar ${barOf(ev.beat)} ${scoreLine(ev)}`);
      check(!gs.length, where, `a G natural (the mode's G♭ only): ${[...new Set(gs)].join('; ')}`);
    }
    // the dragon's only major chord is D♭ (the Neapolitan): no other major triad in root position
    // sounds in a half bar (`heardChord`)
    if (track === 'dragon') {
      const majors = [];
      for (let h = 0; h < s.lengthBeats / 2; h++) {
        const c = heardChord(events, h * 2 + 1);
        if (c && c.cls === 'major' && c.root === c.bass && c.root !== 1) majors.push(`bar ${barOf(h * 2)}${h % 2 ? ' (2nd half)' : ''}: ${c.pcs}`);
      }
      check(!majors.length, where, `a root-position major chord other than D♭: ${majors.join('; ')}`);
    }

    // no instrument struck or played twice at once: two events of one instrument (kind and desk,
    // family or drum type) starting on the same beat with a pitch (or a drum) in common — the two
    // renders or voices flam and comb (two timpani strokes on one downbeat, a strum's string on the
    // root line's note)
    const starts = new Map();
    const doubled = [];
    for (const ev of events) {
      const who = `${ev.kind}/${ev.fam ?? ev.sec ?? ev.type ?? ''}${ev.far ? '/far' : ''}`;
      const key = `${who}@${ev.beat.toFixed(4)}`;
      const ps = pitchesOf(ev).length ? pitchesOf(ev) : [-1];
      const seen = starts.get(key) ?? [];
      const both = ps.filter((m) => seen.includes(m));
      if (both.length) doubled.push(`bar ${barOf(ev.beat)} beat ${+(ev.beat % bpb).toFixed(2)}: ${who}${both[0] >= 0 ? ' ' + both.join(',') : ''}`);
      starts.set(key, seen.concat(ps));
    }
    check(!doubled.length, where, `${doubled.length} doubled onsets: ${(VERBOSE ? doubled : doubled.slice(0, 6)).join('; ')}${!VERBOSE && doubled.length > 6 ? ' …' : ''}`);

    // a slur keeps its timing: a tied note takes the jitter of the note it slurs on from (the one of
    // its line and instrument that glides into it and ends where it starts), so the join is not
    // pulled apart by two independent offsets
    const slurred = [];
    for (const ev of events) {
      if (!ev.tied || ev.midi === undefined) continue;
      const who = (x) => `${x.kind}/${x.fam ?? x.sec ?? ''}/${scoreLine(x)}`;
      const from = events.find((x) => x !== ev && who(x) === who(ev) && x.next === ev.midi && x.beat < ev.beat && x.beat + x.dur > ev.beat - 0.5 && x.beat + x.dur <= ev.beat + 1e-6);
      if (from && from.jitter !== ev.jitter) slurred.push(`bar ${barOf(ev.beat)} beat ${+(ev.beat % bpb).toFixed(2)}: ${scoreLine(ev)} ${from.midi}→${ev.midi} ${from.jitter}/${ev.jitter} s`);
    }
    check(!slurred.length, where, `${slurred.length} slurs pulled apart by their jitter: ${(VERBOSE ? slurred : slurred.slice(0, 4)).join('; ')}${!VERBOSE && slurred.length > 4 ? ' …' : ''}`);

    // the low brass under the theme: no held brass note of an accompanying line (a swell's or a long
    // stab's top, a chorale's) on the pitch class of a melody note sounding below it — the tune
    // doubled an octave or more above, which covers it
    const tune = leads.flatMap((ev) => pitchesOf(ev).map((m) => ({ from: ev.beat, to: ev.beat + (ev.dur ?? 0), midi: m, line: scoreLine(ev) })));
    const above = [];
    for (const h of held) {
      if (events[h.ev].kind !== 'brass' || h.lead) continue;
      const l = tune.find((x) => x.line !== h.line && x.from < h.to - 1e-9 && x.to > h.from + 1e-9 && x.midi < h.midi && pcOf(x.midi) === pcOf(h.midi));
      if (l) above.push(`bar ${barOf(h.from)}: ${h.line} ${h.midi} over ${l.line} ${l.midi}`);
    }
    check(!above.length, where, `${above.length} held brass notes double the melody above it: ${(VERBOSE ? above : above.slice(0, 6)).join('; ')}${!VERBOSE && above.length > 6 ? ' …' : ''}`);

    // the full cadences in root position: at the downbeats of CADENCES' bars the lowest note
    // sounding and the lowest note of every harmony voicing starting there are the chord's root
    for (const [bar, root] of CADENCES[where] ?? []) {
      const t = bar * bpb + 1e-6;
      const sounding = events.filter((ev) => !PERCUSSION_KINDS.includes(ev.kind) && pitchesOf(ev).length && ev.beat <= t && ev.beat + (ev.dur ?? 0.5) > t);
      const lowest = Math.min(...sounding.flatMap(pitchesOf));
      check(pcOf(lowest) === root, where, `bar ${bar}: the cadence's lowest note ${lowest}, not its root (pitch class ${root})`);
      const chords = new Map();
      for (const ev of sounding) {
        if (!HARMONY.includes(ev.kind) || !ev.notes || ev.lead || Math.abs(ev.beat - bar * bpb) > 1e-6) continue;
        chords.set(scoreLine(ev), Math.min(chords.get(scoreLine(ev)) ?? 127, ...ev.notes));
      }
      for (const [ln, low] of chords) check(pcOf(low) === root, where, `bar ${bar}: the ${ln} voicing stands on ${low}, not on its root (an inversion at the cadence)`);
    }

    // the character guard
    const ch = character(s);
    let guard = '';
    let exact = '';
    let exactDd = '';
    const sign = (x) => `${x >= 0 ? '+' : ''}${x.toFixed(1)}`;
    if (DARK.includes(where)) {
      const base = BASELINE[where];
      const target = base.melody + (base.shift ?? 0);
      const md = ch.minorDim === null || base.minorDim === null ? 0 : ch.minorDim - base.minorDim;
      const dd = ch.dissonant - base.dissonant;
      const mel = ch.melody === null ? 99 : ch.melody - target;
      check(Math.abs(md) <= 5, where, `minor + dim share ${pct(ch.minorDim)} vs ${pct(base.minorDim)} (> 5 points)`);
      check(Math.abs(dd) <= 5, where, `minor 2nd / tritone share ${pct(ch.dissonant)} vs ${pct(base.dissonant)} (> 5 points)`);
      check(Math.abs(mel) <= 3, where, `melody mean ${ch.melody?.toFixed(1)} vs ${target.toFixed(1)} (> 3 semitones)`);
      guard = `${sign(md)} / ${sign(dd)} / ${sign(mel)}`;
      exact = `${ch.exact[0] === null ? '— (no triad)' : sign(ch.exact[0] - base.exact[0])} / ${sign(ch.exact[1] - base.exact[1])}`;
      exactDd = `${ch.exact[1].toFixed(1)}% (${base.exact[1]}%)`;
    }
    rows.push({
      section: where, events: events.length, kinds: kinds.size, lead: `${(lane * 100).toFixed(0)}% of ${onsets}`, lines: maxLines, barLines: maxBarLines,
      muddy: muddy.length, lowHeld: lowMean.toFixed(1), parallels, minorDim: pct(ch.minorDim), dissonant: pct(ch.dissonant),
      melody: ch.melody === null ? '—' : ch.melody.toFixed(1), guard, exact, exactDd, hash: fnv(JSON.stringify(events)),
    });
  }
}

// ---- the table ----
const cols = [
  ['section', 'section'], ['events', 'events'], ['kinds', 'kinds'], ['lead', 'lane'], ['lines', 'lines/beat'], ['barLines', 'lines/bar'],
  ['muddy', 'muddy'], ['lowHeld', 'held C2–B3'], ['parallels', '∥8ves'], ['minorDim', 'minor+dim'], ['dissonant', 'm2/tt'],
  ['melody', 'melody'], ['guard', 'Δ guard (md/dd/mel)'], ['exact', 'Δ exact (md/dd)'], ['exactDd', 'exact m2/tt (8eae8ff)'], ['hash', 'hash'],
];
const widths = cols.map(([k, h]) => Math.max(h.length, ...rows.map((r) => String(r[k]).length)));
const line = (vals) => vals.map((v, i) => String(v).padEnd(widths[i])).join('  ');
console.log(line(cols.map(([, h]) => h)));
console.log(widths.map((w) => '-'.repeat(w)).join('  '));
for (const r of rows) console.log(line(cols.map(([k]) => r[k])));
console.log('');
if (failures.length) {
  console.log(`vq:test FAILED — ${failures.length} failure(s) of ${checks} checks:`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`vq:test ok — ${checks} checks, ${rows.length} sections`);
