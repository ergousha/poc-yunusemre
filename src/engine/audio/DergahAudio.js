/**
 * DergahAudio.js — Procedural Web Audio soundscape, SFX, and solo Anatolian Ney flute
 * for the Yunus Emre ("Huzur ve Niyet" / "Eğri Odun") demo.
 *
 * - SFX: doorCreak, stepKilim, stepLeaves, ropeGrab, axeGrab, woodChop, woodPick, woodDrop, tesbihPlace
 * - Ambience layers: wind_muffled (low-passed wind heard through stone walls), zikir (whisper-level
 *   rhythmic breathy zikir + calm wooden tesbih bead clicks)
 * - Solo music track: ney_autumn (microtonal Uşşak/Hüseyni Anatolian solo ney flute)
 */

export const DR_SFX_NAMES = Object.freeze([
  'doorCreak', 'stepKilim', 'stepLeaves', 'ropeGrab', 'axeGrab',
  'woodChop', 'woodPick', 'woodDrop', 'tesbihPlace',
  'neyOpen', 'neyNext', 'neyClose', 'neyChime', 'neyBlip',
]);

export const DR_AMBIENCE_LAYERS = Object.freeze(['wind_muffled', 'zikir']);
export const DR_MUSIC_TRACKS = Object.freeze(['ney_autumn']);

export const DR_LAYER_GAIN = Object.freeze({
  wind_muffled: 0.58,
  zikir: 0.44,
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Microtonal MIDI-to-Hz (supports fractional cents for Anatolian Uşşak/Hüseyni komas). */
const mtofMicro = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Soulful solo Anatolian Ney phrases in D Uşşak / Hüseyni (E4 flatted ~30 cents → 63.7)
// Each note: [beatOffset, midi, durationBeats, velocity, glideFromMidi?]
const NEY_PHRASES = [
  // Phrase 1: contemplative opening ascending to A4 (Hüseyni) and resting on D4 (Dügâh)
  {
    beats: 20,
    notes: [
      [0.0, 62.0, 3.2, 0.55],
      [3.4, 63.7, 1.8, 0.52, 62.0],
      [5.2, 65.0, 2.6, 0.62, 63.7],
      [8.0, 67.0, 2.0, 0.68, 65.0],
      [10.2, 69.0, 3.4, 0.72, 67.0],
      [13.8, 67.0, 1.4, 0.58, 69.0],
      [15.4, 65.0, 1.5, 0.52, 67.0],
      [17.0, 63.7, 1.2, 0.46],
      [18.3, 62.0, 2.2, 0.44, 63.7],
    ],
  },
  // Phrase 2: gentle breathy sigh hovering around G4–F4–E4k–D4
  {
    beats: 18,
    notes: [
      [1.5, 65.0, 2.4, 0.56],
      [4.0, 67.0, 2.8, 0.64, 65.0],
      [7.0, 65.0, 1.8, 0.54, 67.0],
      [9.0, 63.7, 2.2, 0.50, 65.0],
      [11.4, 62.0, 3.6, 0.48, 63.7],
    ],
  },
  // Phrase 3: yearning upper register reach to C5–Bb4–A4 descending peacefully
  {
    beats: 22,
    notes: [
      [1.0, 69.0, 2.6, 0.66],
      [3.8, 70.0, 1.6, 0.64, 69.0],
      [5.6, 72.0, 3.0, 0.70, 70.0],
      [8.8, 70.0, 1.6, 0.60, 72.0],
      [10.6, 69.0, 2.6, 0.62, 70.0],
      [13.4, 67.0, 1.8, 0.55, 69.0],
      [15.4, 65.0, 1.8, 0.50, 67.0],
      [17.4, 63.7, 1.5, 0.45, 65.0],
      [19.0, 62.0, 3.2, 0.45, 63.7],
    ],
  },
  // Phrase 4: quiet low cadence dipping to C4 (Rast) and settling back on D4
  {
    beats: 18,
    notes: [
      [2.0, 62.0, 2.4, 0.50],
      [4.6, 60.0, 2.2, 0.48, 62.0],
      [7.0, 62.0, 2.0, 0.54, 60.0],
      [9.2, 63.7, 1.8, 0.50],
      [11.2, 62.0, 4.0, 0.44, 63.7],
    ],
  },
];

/**
 * Play one solo Anatolian Ney flute note with breathy reed noise, warm tube harmonics,
 * gentle portamento glide, and delayed expressive vibrato.
 */
function playNeyNote(audio, t, midi, dur, vel, glideFrom, dest) {
  const ctx = audio.ctx;
  const freq = mtofMicro(midi);
  const startFreq = glideFrom ? mtofMicro(glideFrom) : freq * 0.992;

  const out = ctx.createGain();
  const att = Math.min(0.28, dur * 0.22);
  const rel = Math.min(0.45, dur * 0.25);
  out.gain.setValueAtTime(0.0001, t);
  out.gain.linearRampToValueAtTime(0.18 * vel, t + att);
  out.gain.setValueAtTime(0.16 * vel, Math.max(t + att + 0.05, t + dur - rel));
  out.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.14);
  out.connect(dest);

  // Core reed/tube tone (sine fundamental + subtle soft 2nd & 3rd harmonics)
  const o1 = ctx.createOscillator();
  o1.type = 'sine';
  o1.frequency.setValueAtTime(startFreq, t);
  o1.frequency.exponentialRampToValueAtTime(freq, t + Math.min(0.22, att * 0.9));

  const o2 = ctx.createOscillator();
  o2.type = 'triangle';
  o2.frequency.setValueAtTime(startFreq * 2, t);
  o2.frequency.exponentialRampToValueAtTime(freq * 2, t + Math.min(0.22, att * 0.9));
  const g2 = ctx.createGain();
  g2.gain.value = 0.14;

  // Gentle delayed Anatolian breath vibrato
  const vib = ctx.createOscillator();
  vib.type = 'sine';
  vib.frequency.value = 4.6;
  const vibG = ctx.createGain();
  vibG.gain.setValueAtTime(0, t);
  vibG.gain.linearRampToValueAtTime(freq * 0.007, t + Math.min(0.85, dur * 0.45));
  vib.connect(vibG);
  vibG.connect(o1.frequency);

  // Warm reed bandpass shaping
  const body = audio._biquad('lowpass', Math.min(2400, freq * 4.2), 0.7);
  o1.connect(body);
  o2.connect(g2).connect(body);
  body.connect(out);

  // Characteristic breathy ney air jet (narrow bandpass around fundamental + upper breath)
  const air = audio._noiseSource(audio._white, t, audio._rng() * 1.5);
  const airBp1 = audio._biquad('bandpass', freq * 1.02, 5.5);
  const airBp2 = audio._biquad('bandpass', Math.min(3400, freq * 3.1), 2.2);
  const airG1 = ctx.createGain();
  airG1.gain.value = 0.24;
  const airG2 = ctx.createGain();
  airG2.gain.value = 0.11;
  air.connect(airBp1).connect(airG1).connect(out);
  air.connect(airBp2).connect(airG2).connect(out);

  const end = t + dur + 0.18;
  o1.start(t); o1.stop(end);
  o2.start(t); o2.stop(end);
  vib.start(t); vib.stop(end);
  air.stop(end);
  audio._cleanup(o1, [o1, o2, g2, vib, vibG, body, air, airBp1, airBp2, airG1, airG2, out]);
}

/**
 * Create a solo ney music instance driven by AudioSystem's scheduler.
 */
export function startNeyMusic(audio, now, fade) {
  const ctx = audio.ctx;
  const out = ctx.createGain();
  out.gain.setValueAtTime(0, now);
  out.gain.linearRampToValueAtTime(1, now + Math.max(0.05, fade));
  out.connect(audio._buses.music);

  // Lush open autumn hillside reverb send for the solo ney
  const send = ctx.createGain();
  send.gain.value = 0.72;
  out.connect(send).connect(audio._reverbIn);

  const neyBus = audio._biquad('lowpass', 3200, 0.5);
  neyBus.connect(out);

  return {
    out,
    send,
    neyBus,
    track: 'ney_autumn',
    isNey: true,
    bpm: 56,
    phraseIdx: 0,
    phraseStart: now + 0.8,
    cursor: 0,
    stopping: false,
    nodes: [neyBus, send, out],
    faders: [out],
    sources: [],
    held: null,
  };
}

/**
 * Schedule solo ney phrases ahead in AudioSystem's lookahead window.
 */
export function scheduleNeyMusic(audio, m, now, ahead) {
  const spb = 60 / m.bpm;
  let guard = 0;
  while (guard++ < 32) {
    const phrase = NEY_PHRASES[m.phraseIdx % NEY_PHRASES.length];
    while (m.cursor < phrase.notes.length) {
      const [beat, midi, durB, vel, glide] = phrase.notes[m.cursor];
      const t = m.phraseStart + beat * spb;
      if (t > ahead) return;
      if (t >= now - 0.08) {
        playNeyNote(audio, Math.max(now + 0.01, t), midi, durB * spb, vel, glide, m.neyBus);
      }
      m.cursor++;
    }
    const nextStart = m.phraseStart + phrase.beats * spb;
    if (nextStart > ahead) return;
    m.phraseStart = nextStart;
    m.phraseIdx = (m.phraseIdx + 1) % NEY_PHRASES.length;
    m.cursor = 0;
  }
}

/**
 * Build custom ambience layers (`wind_muffled`, `zikir`).
 */
export function buildDergahLayer(audio, name, layer, add, src, lfo) {
  const ctx = audio.ctx;
  const r = audio._rng;
  if (name === 'wind_muffled') {
    // Warm, deeply low-passed wind heard softly through thick Anatolian stone walls
    const s1 = src(audio._brown, 0.85, r() * 5);
    const lp = add(audio._biquad('lowpass', 240, 0.65));
    const bp = add(audio._biquad('bandpass', 150, 0.75));
    const gust = add(ctx.createGain());
    gust.gain.value = 0.75;
    lfo(0.07 + r() * 0.03, 0.25, gust.gain);
    lfo(0.05, 45, lp.frequency);
    s1.connect(lp).connect(bp).connect(gust).connect(layer.gain);
    return true;
  }
  if (name === 'zikir') {
    // Sub-bus for rhythmic whisper zikir + delicate wooden tesbih clicks
    const inp = add(ctx.createGain());
    inp.gain.value = 1;
    inp.connect(layer.gain);
    const rev = add(ctx.createGain());
    rev.gain.value = 0.22;
    inp.connect(rev).connect(audio._reverbIn);
    layer.input = inp;
    layer.beatIdx = 0;
    return true;
  }
  return false;
}

/**
 * Schedule whisper-level rhythmic zikir breaths & calm wooden tesbih bead clicks.
 */
export function scheduleDergahLayers(audio, layers, now, ahead) {
  const z = layers.zikir;
  if (!z || z.level <= 0.001 || !z.input) return;
  if (z.next < now) z.next = now + 0.12;
  const ctx = audio.ctx;
  const r = audio._rng;

  while (z.next < ahead) {
    const t = z.next;
    const step = z.beatIdx++ % 4;

    // 1. Delicate dark-wood tesbih bead click (calm wooden tıkırtı)
    const clickSrc = audio._noiseSource(audio._white, t, r() * 1.4);
    const wood1 = audio._biquad('bandpass', 2150 + (r() - 0.5) * 180, 7.5);
    const wood2 = audio._biquad('bandpass', 3650 + (r() - 0.5) * 260, 6.0);
    const cg = ctx.createGain();
    const cAmp = (step === 0 ? 0.17 : 0.13) * (0.9 + r() * 0.2);
    cg.gain.setValueAtTime(0.0001, t);
    cg.gain.linearRampToValueAtTime(cAmp, t + 0.002);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
    clickSrc.connect(wood1).connect(cg);
    clickSrc.connect(wood2).connect(cg);
    cg.connect(z.input);
    clickSrc.stop(t + 0.045);
    audio._cleanup(clickSrc, [clickSrc, wood1, wood2, cg]);

    // 2. Whisper-level rhythmic breathy zikir murmur on alternating beats
    if (step === 0 || step === 2) {
      const breathT = t + 0.08;
      const bSrc = audio._noiseSource(audio._brown, breathT, r() * 4.5);
      // Warm human chest/whisper vowel formants ("hû" / soft exhale)
      const f1 = audio._biquad('bandpass', step === 0 ? 310 : 285, 4.2);
      const f2 = audio._biquad('bandpass', step === 0 ? 740 : 660, 3.8);
      const bg = ctx.createGain();
      const bAmp = step === 0 ? 0.13 : 0.10;
      bg.gain.setValueAtTime(0.0001, breathT);
      bg.gain.linearRampToValueAtTime(bAmp, breathT + 0.18);
      bg.gain.exponentialRampToValueAtTime(0.0001, breathT + 0.62);
      bSrc.connect(f1).connect(bg);
      bSrc.connect(f2).connect(bg);
      bg.connect(z.input);
      bSrc.stop(breathT + 0.68);
      audio._cleanup(bSrc, [bSrc, f1, f2, bg]);
    }

    // Calm steady rhythm (~0.92 s per bead, tiny human micro-variation)
    z.next += 0.88 + r() * 0.09;
  }
}

/**
 * Play one-shot Dergâh & forest SFX.
 */
export function playDergahSfx(audio, name, t, vol, pitch, pan) {
  const ctx = audio.ctx;
  const r = audio._rng;
  const out = audio._panner(clamp(pan, -1, 1), audio._buses.sfx);

  switch (name) {
    case 'doorCreak': {
      // Aged wooden door hinge creak + soft heavy wooden closing thud
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(148 * pitch, t);
      o.frequency.linearRampToValueAtTime(215 * pitch, t + 0.22);
      o.frequency.linearRampToValueAtTime(176 * pitch, t + 0.45);
      o.frequency.linearRampToValueAtTime(132 * pitch, t + 0.68);
      const bp = audio._biquad('bandpass', 540 * pitch, 4.5);
      const bp2 = audio._biquad('bandpass', 1120 * pitch, 6.0);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14 * vol, t + 0.08);
      g.gain.linearRampToValueAtTime(0.09 * vol, t + 0.35);
      g.gain.linearRampToValueAtTime(0.13 * vol, t + 0.50);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
      o.connect(bp).connect(g);
      o.connect(bp2).connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.75);
      // Soft wooden thud as door settles closed
      const thud = ctx.createOscillator();
      thud.type = 'sine';
      const tt = t + 0.78;
      thud.frequency.setValueAtTime(110, tt);
      thud.frequency.exponentialRampToValueAtTime(48, tt + 0.14);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.0001, tt);
      tg.gain.linearRampToValueAtTime(0.24 * vol, tt + 0.008);
      tg.gain.exponentialRampToValueAtTime(0.0001, tt + 0.18);
      thud.connect(tg).connect(out);
      thud.start(tt);
      thud.stop(tt + 0.2);
      audio._cleanup(thud, [o, bp, bp2, g, thud, tg, out]);
      return true;
    }

    case 'stepKilim': {
      // Soft, deeply muffled wool/kilim footstep
      audio._stepSide = -audio._stepSide;
      const kp = audio._panner(clamp(pan + audio._stepSide * 0.08, -1, 1), audio._buses.sfx);
      const rate = pitch * (0.9 + r() * 0.18);
      const src = audio._noiseSource(audio._brown, t, r() * 4);
      const lp = audio._biquad('lowpass', 380 * rate, 0.7);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16 * vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      src.connect(lp).connect(g).connect(kp);
      src.stop(t + 0.13);
      const th = ctx.createOscillator();
      th.type = 'sine';
      th.frequency.setValueAtTime(84 * rate, t);
      th.frequency.exponentialRampToValueAtTime(44 * rate, t + 0.07);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.0001, t);
      tg.gain.linearRampToValueAtTime(0.13 * vol, t + 0.008);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      th.connect(tg).connect(kp);
      th.start(t);
      th.stop(t + 0.11);
      audio._cleanup(src, [src, lp, g, th, tg, kp, out]);
      return true;
    }

    case 'stepLeaves': {
      // Crisp autumn dry leaf rustle + earth step
      audio._stepSide = -audio._stepSide;
      const lp = audio._panner(clamp(pan + audio._stepSide * 0.14, -1, 1), audio._buses.sfx);
      const rate = pitch * (0.85 + r() * 0.3);
      const src = audio._noiseSource(audio._white, t, r() * 1.5);
      const bp = audio._biquad('bandpass', 2400 * rate, 1.1);
      const hp = audio._biquad('highpass', 900, 0.7);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.24 * vol, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      src.connect(bp).connect(hp).connect(g).connect(lp);
      src.stop(t + 0.15);
      const th = ctx.createOscillator();
      th.type = 'sine';
      th.frequency.setValueAtTime(115 * rate, t);
      th.frequency.exponentialRampToValueAtTime(52 * rate, t + 0.06);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.0001, t);
      tg.gain.linearRampToValueAtTime(0.16 * vol, t + 0.005);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      th.connect(tg).connect(lp);
      th.start(t);
      th.stop(t + 0.1);
      audio._cleanup(src, [src, bp, hp, g, th, tg, lp, out]);
      return true;
    }

    case 'tesbihPlace': {
      // Soft reverent wooden bead clack settling on the wooden rahle
      for (let i = 0; i < 3; i++) {
        const dt = t + i * 0.042;
        const src = audio._noiseSource(audio._white, dt, r());
        const bp = audio._biquad('bandpass', (1950 + i * 240) * pitch, 8.5);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, dt);
        g.gain.linearRampToValueAtTime((0.24 - i * 0.05) * vol, dt + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, dt + 0.04);
        src.connect(bp).connect(g).connect(out);
        src.stop(dt + 0.05);
        audio._cleanup(src, i === 2 ? [src, bp, g, out] : [src, bp, g]);
      }
      return true;
    }

    case 'ropeGrab': {
      // Dry hemp rope brush & coil shift
      const src = audio._noiseSource(audio._white, t, r());
      const bp = audio._biquad('bandpass', 1450 * pitch, 1.3);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.24 * vol, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      src.connect(bp).connect(g).connect(out);
      src.stop(t + 0.26);
      audio._cleanup(src, [src, bp, g, out]);
      return true;
    }

    case 'axeGrab': {
      // Wooden handle tap + subtle forged iron chime
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(1180 * pitch, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14 * vol, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g).connect(out);
      o.start(t); o.stop(t + 0.24);
      const th = ctx.createOscillator();
      th.type = 'sine';
      th.frequency.setValueAtTime(185, t);
      th.frequency.exponentialRampToValueAtTime(88, t + 0.08);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.0001, t);
      tg.gain.linearRampToValueAtTime(0.22 * vol, t + 0.004);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      th.connect(tg).connect(out);
      th.start(t); th.stop(t + 0.12);
      audio._cleanup(o, [o, g, th, tg, out]);
      return true;
    }

    case 'woodChop': {
      // Solid axe chop into oak + crisp splitting snap
      const src = audio._noiseSource(audio._white, t, r());
      const bp = audio._biquad('bandpass', 920 * pitch, 1.4);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.45 * vol, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      src.connect(bp).connect(g).connect(out);
      src.stop(t + 0.16);
      const th = ctx.createOscillator();
      th.type = 'sine';
      th.frequency.setValueAtTime(175 * pitch, t);
      th.frequency.exponentialRampToValueAtTime(62 * pitch, t + 0.11);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.0001, t);
      tg.gain.linearRampToValueAtTime(0.38 * vol, t + 0.004);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      th.connect(tg).connect(out);
      th.start(t); th.stop(t + 0.15);
      // Secondary split crack
      const st = t + 0.12;
      const s2 = audio._noiseSource(audio._white, st, r());
      const bp2 = audio._biquad('bandpass', 2300 * pitch, 2.5);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0001, st);
      g2.gain.linearRampToValueAtTime(0.28 * vol, st + 0.003);
      g2.gain.exponentialRampToValueAtTime(0.0001, st + 0.09);
      s2.connect(bp2).connect(g2).connect(out);
      s2.stop(st + 0.11);
      audio._cleanup(s2, [src, bp, g, th, tg, s2, bp2, g2, out]);
      return true;
    }

    case 'woodPick': {
      // Crisp dry branch pickup clack
      const src = audio._noiseSource(audio._white, t, r());
      const bp = audio._biquad('bandpass', 1550 * pitch, 3.2);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.3 * vol, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      src.connect(bp).connect(g).connect(out);
      src.stop(t + 0.11);
      audio._cleanup(src, [src, bp, g, out]);
      return true;
    }

    case 'woodDrop': {
      // Heavy resonant bundle of oak firewood set down in the courtyard
      for (let i = 0; i < 3; i++) {
        const dt = t + i * 0.085;
        const th = ctx.createOscillator();
        th.type = 'sine';
        th.frequency.setValueAtTime((135 - i * 16) * pitch, dt);
        th.frequency.exponentialRampToValueAtTime(48, dt + 0.14);
        const tg = ctx.createGain();
        tg.gain.setValueAtTime(0.0001, dt);
        tg.gain.linearRampToValueAtTime((0.36 - i * 0.06) * vol, dt + 0.005);
        tg.gain.exponentialRampToValueAtTime(0.0001, dt + 0.17);
        th.connect(tg).connect(out);
        th.start(dt); th.stop(dt + 0.19);
        const ns = audio._noiseSource(audio._white, dt, r());
        const bp = audio._biquad('bandpass', (950 + i * 220) * pitch, 2.0);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, dt);
        ng.gain.linearRampToValueAtTime(0.24 * vol, dt + 0.003);
        ng.gain.exponentialRampToValueAtTime(0.0001, dt + 0.08);
        ns.connect(bp).connect(ng).connect(out);
        ns.stop(dt + 0.1);
        audio._cleanup(th, i === 2 ? [th, tg, ns, bp, ng, out] : [th, tg, ns, bp, ng]);
      }
      return true;
    }

    case 'neyOpen': {
      // Soft rising breathy Anatolian ney breath when a dialogue opens (D4 → F4)
      const rev = ctx.createGain();
      rev.gain.value = 0.52;
      out.connect(rev).connect(audio._reverbIn);
      playNeyNote(audio, t, 62.0, 0.24, 0.55 * vol, 60.0, out);
      playNeyNote(audio, t + 0.16, 65.0, 0.36, 0.52 * vol, 63.7, out);
      audio._later(rev, t, 1.4);
      audio._later(out, t, 1.4);
      return true;
    }

    case 'neyNext': {
      // Calm, meditative single breathy ney note between dialogue lines (gently rotating Uşşak degrees)
      const notes = [65.0, 67.0, 63.7, 62.0, 67.0, 69.0];
      audio._neyUiIdx = ((audio._neyUiIdx ?? 0) + 1) % notes.length;
      const midi = notes[audio._neyUiIdx];
      const rev = ctx.createGain();
      rev.gain.value = 0.45;
      out.connect(rev).connect(audio._reverbIn);
      playNeyNote(audio, t, midi, 0.34, 0.46 * vol, midi - 0.6, out);
      audio._later(rev, t, 1.1);
      audio._later(out, t, 1.1);
      return true;
    }

    case 'neyClose': {
      // Gentle descending breathy ney sigh when dialogue closes (E4k → D4)
      const rev = ctx.createGain();
      rev.gain.value = 0.5;
      out.connect(rev).connect(audio._reverbIn);
      playNeyNote(audio, t, 63.7, 0.22, 0.45 * vol, 65.0, out);
      playNeyNote(audio, t + 0.14, 62.0, 0.36, 0.42 * vol, 63.7, out);
      audio._later(rev, t, 1.3);
      audio._later(out, t, 1.3);
      return true;
    }

    case 'neyChime': {
      // Serene two-note Anatolian ney interval for quest/item updates (D4 → A4)
      const rev = ctx.createGain();
      rev.gain.value = 0.58;
      out.connect(rev).connect(audio._reverbIn);
      playNeyNote(audio, t, 62.0, 0.34, 0.54 * vol, 60.0, out);
      playNeyNote(audio, t + 0.24, 69.0, 0.58, 0.56 * vol, 67.0, out);
      audio._later(rev, t, 1.8);
      audio._later(out, t, 1.8);
      return true;
    }

    case 'neyBlip': {
      // Ultra-soft wooden reed / breath pulse for dialogue typing
      const freq = (420 + (r() - 0.5) * 45) * pitch;
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq;
      const lp = audio._biquad('lowpass', 1100, 0.5);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.055 * vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      o.connect(lp).connect(g).connect(out);
      o.start(t);
      o.stop(t + 0.065);
      audio._cleanup(o, [o, lp, g, out]);
      return true;
    }

    default:
      return false;
  }
}
