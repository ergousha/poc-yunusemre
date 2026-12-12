/**
 * The bellwarden's checks (docs/contracts/EVERMERE_CAMPAIGN.md §5.5, §6.5; the hero package): the
 * kit of a campaign's `player.kit: 'bellwarden'` on the combat fixture (sandbox/combat_fixture.js),
 * without a campaign — `bellwarden()` sets the game's `playerKit` and `playerLook` (what the
 * campaign's `player` hands `Game`) and swaps the fixture in again through `Game.swapLevel`, so the
 * next CombatSystem, Player and HUD are built with them.
 *
 * Scripts (`--page=game.html --query= --wait=0 --fps=0`, with `--strict`):
 *   `bellwarden.json`       the checks (`tests.*`: the kit and its HUD slots, the unlocks at 3 / 5 / 8,
 *                           the hammer combo and its marks, Peal, Toll — planted, tolling, struck,
 *                           warmth —, Carillon — drops, chord, stun, the boss's blow —, determinism,
 *                           programs / pools / draw calls per skill), a screenshot of each skill at
 *                           its peak;
 *   `bellwarden.look.json`  the skills on snow under the cinematic look at 7.5 h and 22.5 h (frost
 *                           weather: settled snow), the GPU minima of two peaks;
 *   `bellwarden.frost.json` the skills on a frozen level (`saveFrostFixture`: the fixture under the
 *                           hub's `frost` — the thaw patch draining the ground —, snow falling) at
 *                           7.5 h and 22.5 h, cinematic;
 *   `bellwarden.dps.json`  the DPS probe: the bellwarden against the swordmaster on a pack over 30 s
 *                           at levels 3 / 5 / 8 / 10 (`dps`);
 *   `bellwarden.art.json`   the cast's art (`castSheets`: Linnet's hammer, the Hushed King's crown,
 *                           Corin's fur-rimmed hood, Wenna's door-shield, Tin's greathelm) drawn up close;
 *   `bellwarden.ui.json`    the skill bar in its states (`hudShot`; also `--lang=ja` / `zh`, three sizes);
 *   `bellwarden.none.json`  on Cinderwatch Pass / Emberfall: no bellwarden chunk, look or program.
 * Every check returns a result object; a failed assertion throws asynchronously (the harness exits 1)
 * and is listed in `result.failures`.
 */

/**
 * Linnet Halloway (campaign.json `player`, tools/evermere/common.mjs `PLAYER`) with the hammer's
 * glow texels (`gear.hammerGlow`, proposed for the campaign's spec).
 */
export const LINNET = Object.freeze({
  preset: 'villager',
  spec: {
    female: true, hair: 'hairRed', hairStyle: 'ponytail', eyes: 'green', weapon: 'hammer',
    outfit: { top: '#6e4a32', bottom: '#3a3640', accent: 'brown', style: 'tunic', shirt: 'cream' },
    gear: { apron: '#5a3a24', gloves: '#3a2a1e', boots: 'brown', hammerGlow: true },
  },
});

/** Aldric (the swordmaster, sandbox/combat_hero.js), for the DPS probe's other side. */
const ALDRIC = Object.freeze({
  preset: 'swordsman',
  spec: {
    hair: 'hairBrown', hairStyle: 'short',
    outfit: { top: '#5d7398', bottom: '#33303f', accent: 'metal', style: 'tunic', shirt: 'cream' },
    cape: { color: '#a8262e', style: 'cape', lining: '#5a1218' },
    gear: { pauldrons: true, bracers: true, boots: 'black', bladeGlow: true },
  },
});

const G = () => window.__game;
const C = () => window.__game.combat;
const sys = () => window.__game.combat.system;
const enemy = (uid) => sys().enemies.find((e) => e.uid === uid);
const tick = () => new Promise((r) => setTimeout(r, 0));

/**
 * Step `n` engine frames without drawing them (the checks' logic; `peak` redraws its last frame for
 * the screenshot): the frames run as drawn ones do, only the render is left out.
 * @param {number} n
 */
function stepN(n) {
  const eng = G().engine;
  const was = eng.running;
  eng.stop();
  for (let i = 0; i < Math.max(0, n | 0); i++) eng.step(1 / 60, { render: false });
  if (was) eng.start();
}

/**
 * Step undrawn frames until `pred()` holds, at most `max` (the combat hooks' `stepUntil`).
 * @param {() => boolean} pred @param {number} [max]
 * @returns {number} the frames stepped (−1: never)
 */
function until(pred, max = 600) {
  const eng = G().engine;
  const was = eng.running;
  eng.stop();
  let n = -1;
  for (let i = 0; i <= max; i++) {
    if (pred()) { n = i; break; }
    if (i < max) eng.step(1 / 60, { render: false });
  }
  if (was) eng.start();
  return n;
}

function checker(name) {
  const failures = [];
  const check = (ok, msg, detail) => {
    if (ok) return true;
    const text = `[${name}] ${msg}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ''}`;
    failures.push(text);
    setTimeout(() => { throw new Error(text); });
    return false;
  };
  return { failures, check };
}

/** Record the combat's hit events (and the player hitboxes queued) while `fn` runs. */
function record(fn) {
  const s = sys();
  const log = { hits: [], kills: [], specs: [], consumed: [] };
  const on = {
    hit: (t, d, crit, src) => log.hits.push({ uid: t?.uid ?? t, d, crit, src }),
    kill: (e) => log.kills.push(e.uid),
    marksConsumed: (e, n) => log.consumed.push({ uid: e.uid, n }),
  };
  for (const k in on) s.events.on(k, on[k]);
  const add = s.addPlayerHit;
  s.addPlayerHit = function (spec, meta, swing) {
    log.specs.push({ shape: spec.shape, x: +spec.x.toFixed(3), z: +spec.z.toFixed(3), r: spec.r, mv: +spec.mv.toFixed(4), poise: +spec.poise.toFixed(3), mark: spec.mark ?? 0, consume: spec.consume ?? 0, stun: spec.stun ?? 0, kb: +spec.kb.toFixed(3), tag: spec.tag, src: meta.source });
    return add.call(this, spec, meta, swing);
  };
  try {
    return { out: fn(), log };
  } finally {
    for (const k in on) s.events.off(k, on[k]);
    s.addPlayerHit = add;
  }
}

/**
 * A kit on the fixture: the game's kit and look set, the level swapped in again (a new
 * CombatSystem, Player and HUD), the hero at `level`. Resolves once combat is back.
 * @param {'bellwarden'|'swordmaster'|'traveler'} [kit]
 * @param {number} [level]
 */
export async function useKit(kit = 'bellwarden', level = 10) {
  const g = G().game;
  g.playerKit = kit;
  g.playerLook = kit === 'bellwarden' ? LINNET : kit === 'swordmaster' ? ALDRIC : null;
  const t0 = performance.now();
  await g.swapLevel(g.level, { source: g.source });
  while (!G().combat || G().game.mode !== 'play') await new Promise((r) => setTimeout(r, 50));
  G().game.resolution.enabled = false;
  G().engine.renderScale = 1;
  const c = C();
  c.seed(1);
  c.reset();
  c.setPlayer({ level });
  return { ms: Math.round(performance.now() - t0), kit: c.system.pc.kit.id, level: c.state().player.level, programs: c.system.programsAtLoad };
}

/**
 * The combat fixture frozen as The Bells of Evermere's levels are before their thaw — the hub's
 * environment: spring under `frost` (cover 1, iced water; a flag nothing sets here, so it never
 * thaws), snow falling — and saved as `local:bell-frost` (the thaw patch on every lit surface: the
 * ground drained of colour under the snow, where her gold must still read).
 * @returns {Promise<string>}
 */
export async function saveFrostFixture() {
  const { makeCombatFixture } = await import('./combat_fixture.js');
  const { normalizeLevel } = await import('../src/engine/level/LevelFormat.js');
  const { saveLocalLevel } = await import('../src/engine/level/LevelStorage.js');
  const raw = makeCombatFixture();
  raw.environment = { ...raw.environment, season: 'spring', weather: 'snow', frost: { until: 'bell-frost-thawed', cover: 1, ice: true } };
  const { level, warnings } = normalizeLevel(raw);
  if (warnings.length) console.warn('[bellwarden] frost fixture:', warnings.join('; '));
  return saveLocalLevel('bell-frost', level);
}

/** The bellwarden on the fixture (level 10). */
export function bellwarden(level = 10) {
  return useKit('bellwarden', level);
}

/**
 * A clean stepped state: reset, AI frozen, god mode, MP full, the player at (x, z) facing `face`.
 */
function fresh(x, z, { face = [0, -1], freeze = true, god = true, level = 10 } = {}) {
  const c = C();
  c.seed(1);
  c.reset();
  c.setPlayer({ level });
  c.freezeAI(freeze);
  c.god(god);
  c.aim(null);
  c.move(null);
  G().teleport(x, z);
  const s = sys();
  s.player.facing.set(face[0], 0, face[1]);
  s._wasActive = true;
  stepN(2);
  return c;
}

/** Foes the stages use (the fixture's groups). */
const FOES = ['slimes#0', 'slimes#1', 'slimes#2', 'goblins#0', 'goblins#1', 'boar#0', 'shaman#0', 'bats#0', 'bats#1'];

/** Put the foes out of the way. */
function clearField() {
  const c = C();
  FOES.forEach((uid, i) => c.place(uid, 40 + (i % 3) * 1.5, 22 + Math.floor(i / 3) * 1.5));
}

/** Stage foes around (x, z) with HP high. @param {number} x @param {number} z @param {[string, number, number][]} foes */
function stageFoes(x, z, foes, hp = 5000) {
  const c = C();
  clearField();
  for (const [uid, dx, dz] of foes) {
    c.place(uid, x + dx, z + dz);
    const e = enemy(uid);
    e.hpMax = e.hp = hp;
  }
}

/** The test ground (open grass, clear of the dummies) and the stage point. */
const T0 = { x: 17, z: 25 };
const AT = { x: 29, z: 31 };
const idle = () => sys().pc.action === null;
const hitsBy = (log) => log.hits.reduce((m, h) => { m[h.uid] = (m[h.uid] ?? 0) + 1; return m; }, /** @type {Record<string, number>} */ ({}));
const marksOf = (uid) => enemy(uid)?.marks ?? 0;
/** The damage band of one player hit (COMBAT.md §6.3). */
function band(mv, def) {
  const atk = sys().pc.atk;
  const mit = 40 / (40 + 2 * def);
  return [Math.max(1, Math.round(atk * mv * 0.92 * mit)), Math.round(atk * mv * 1.08 * mit * 1.75)];
}
/** A skill's slot ready: cooldowns 0, MP full. */
function ready() {
  const pc = sys().pc;
  pc.cooldowns.fill(0);
  C().setPlayer({ mp: 999 });
}

/**
 * The stages: who stands where, the skill, the frames to its peak (frames into the action; the Toll
 * stages count from its plant, `after`: s of the bell standing).
 * @type {Record<string, { slot: number, player: [number, number], face: [number, number], foes: [string, number, number][], peak: number, after?: number, marks?: number }>}
 */
const STAGES = {
  combo: { slot: 0, player: [AT.x, AT.z], face: [1, 0], peak: 15, foes: [['goblins#0', 1.8, 0], ['slimes#0', 2.2, -1.2]] },
  slam: { slot: 0, player: [AT.x, AT.z], face: [1, 0], peak: 18, foes: [['goblins#0', 1.8, 0], ['slimes#0', 2.2, -1.2], ['slimes#1', 2.0, 1.3]] },
  peal: {
    slot: 1, player: [AT.x - 3, AT.z], face: [1, 0], peak: 12, marks: 3,
    foes: [['goblins#0', 2.4, 0], ['slimes#0', 3.6, -1.4], ['goblins#1', 4.2, 1.2], ['slimes#1', 3.0, 3.6]],
  },
  tollFall: { slot: 2, player: [AT.x - 2, AT.z + 1], face: [1, 0], peak: 9, foes: [['goblins#0', 3.6, -0.4], ['slimes#0', 4.8, 1.4], ['slimes#1', 2.4, -2.4]] },
  toll: { slot: 2, player: [AT.x - 2, AT.z + 1], face: [1, 0], peak: 14, foes: [['goblins#0', 3.6, -0.4], ['slimes#0', 4.8, 1.4], ['slimes#1', 2.4, -2.4]] },
  tollStand: { slot: 2, player: [AT.x - 2, AT.z + 1], face: [1, 0], peak: 33, after: 1.52, foes: [['goblins#0', 3.6, -0.4], ['slimes#0', 4.8, 1.4], ['slimes#1', 2.4, -2.4]] },
  carillonDrops: {
    slot: 3, player: [AT.x, AT.z], face: [0, 1], peak: 44,
    foes: [['goblins#0', 0.3, 2.6], ['slimes#0', 2.6, 0.4], ['goblins#1', -2.4, -0.6], ['slimes#1', 0.2, -2.8], ['boar#0', 4.6, 3.4]],
  },
  carillon: {
    slot: 3, player: [AT.x, AT.z], face: [0, 1], peak: 57,
    foes: [['goblins#0', 0.3, 2.6], ['slimes#0', 2.6, 0.4], ['goblins#1', -2.4, -0.6], ['slimes#1', 0.2, -2.8], ['boar#0', 4.6, 3.4]],
  },
};

/** Framing for the shots: the controls panel hidden; with `dist` the camera at that distance. */
function frame(dist) {
  const rig = G().game.rig;
  if (dist) rig.distanceTarget = Math.max(rig.minDistance ?? 0, dist);
  rig.snap();
  G().game.ui.hud.showHelp(false, { tab: false });
}

/** Put `n` marks on a foe (the kit's way: hammer blows; the stand-in field before core's API). */
function markFoe(uid, n) {
  C().marks(uid, n);
}

/**
 * Stage `name` and stop the engine loop on its peak frame (a screenshot shows it).
 * @param {keyof typeof STAGES} name
 * @param {{ dist?: number }} [o]
 * @returns {string} JSON: the frame, the action, live effects, bells, draw calls
 */
export function peak(name, { dist = null } = {}) {
  const S = STAGES[name];
  const c = fresh(S.player[0], S.player[1], { face: S.face });
  stageFoes(S.player[0], S.player[1], S.foes);
  if (S.marks) for (const [uid] of S.foes) markFoe(uid, S.marks);
  frame(dist);
  G().engine.stop();
  stepN(2);
  const pc = sys().pc;
  if (S.slot) {
    c.press(`skill${S.slot}`);
    until(() => pc.action === `skill${S.slot}` && pc.frame >= S.peak, 240);
    if (S.after) {
      const kit = pc.bell;
      until(() => kit.toll.alive && kit.toll.age >= S.after, 400);
    }
  } else {
    // two hammer blows to mark them, then the step asked (combo: the second; slam: the third)
    c.press('attack');
    until(() => pc.combo === 1 && pc.frame >= 17, 120);
    c.press('attack');
    if (name === 'combo') until(() => pc.combo === 2 && pc.frame >= 9, 120);
    else {
      until(() => pc.combo === 2 && pc.frame >= 18, 120);
      c.press('attack');
      until(() => pc.combo === 3 && pc.frame >= S.peak, 120);
    }
  }
  G().engine.redraw();
  const st = G().state();
  return JSON.stringify({ name, action: pc.action, frame: pc.frame, hfx: pc.hfx?.count, quads: sys().quads.count, bells: sys().bell?.bells.count, drawCalls: st.drawCalls });
}

/** Start the engine loop again (after a peak shot). */
export function resume() {
  if (!G().engine.running) G().engine.start();
  return true;
}

/**
 * The look of the shots: frost weather (settled snow, no flakes) at `hour`, the snow at once.
 * @param {number} hour
 */
export function snowAt(hour) {
  const g = G().game;
  G().setTime(hour);
  g.weather.setWeather('frost', { instant: true });
  g.weather.snowCover = 1;
  G().engine.step(1 / 60);
  return JSON.stringify({ hour, weather: G().state().weather, snow: g.weather.snowCover, look: g.look });
}

/**
 * GPU cost of a stage's peak frame: the minimum GPU ms per PostFX stage over busy redraws of the
 * frozen frame, against the same place without the skill (sandbox/combat_hero.js's method).
 * @param {keyof typeof STAGES} name
 */
export async function gpuAt(name) {
  const postfx = G().game.postfx;
  const eng = G().engine;
  const px = new Uint8Array(4);
  const measure = async () => {
    postfx.enableTimings(true);
    for (let i = 0; i < 20; i++) {
      for (let j = 0; j < 3; j++) eng.redraw();
      await tick();
    }
    const gl = eng.renderer.getContext();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    await tick();
    eng.redraw();
    await tick();
    eng.redraw();
    const m = { ...postfx.timingsMin };
    postfx.enableTimings(false);
    return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Math.round(Number(v) * 100) / 100]));
  };
  const S = STAGES[name];
  fresh(S.player[0], S.player[1], { face: S.face });
  stageFoes(S.player[0], S.player[1], S.foes);
  frame(null);
  eng.stop();
  C().step(4);
  const idleT = await measure();
  const at = JSON.parse(peak(name));
  const skill = await measure();
  resume();
  return JSON.stringify({ name, skill, idle: idleT, drawCalls: at.drawCalls });
}

/**
 * The skill bar in its states: Peal cooling down, Toll unaffordable, Carillon ready; at `level` the
 * locked plates (level 4: Toll and Carillon locked).
 * @param {number} [level]
 */
export function hudShot(level = 10) {
  const c = fresh(T0.x, T0.z, { face: [0, 1], level });
  clearField();
  frame(null);
  c.press('skill1');
  stepN(40);
  c.setPlayer({ mp: 13 });
  stepN(2);
  const slots = [...sys().ui.combat.hud.skillsElement.querySelectorAll('.lu-skill')];
  return JSON.stringify(slots.map((el) => ({ name: el.querySelector('.lu-skill__label')?.textContent, cls: el.className })));
}

// =============================================================================================
// Checks
// =============================================================================================

export const tests = {
  /**
   * The kit: the bellwarden's rules and slots (names by `str`, icons, unlocks at 3 / 5 / 8), the
   * hammer combo, the kit module and look made, its MP regeneration.
   */
  async kit() {
    const { failures, check } = checker('kit');
    const { t } = await import('../src/engine/i18n/I18n.js');
    const c = fresh(T0.x, T0.z);
    const s = sys();
    const pc = s.pc;
    check(pc.kit.id === 'bellwarden' && !pc.sword && !!pc.bell && !!pc.hfx && !!pc.bellLook, 'the bellwarden kit, its module and look', { kit: pc.kit.id, sword: pc.sword });
    check(!!s.kitModule && !!s.bell && !s.sword, 'the kit module and BellStage loaded, no SwordStage', { kitModule: !!s.kitModule, bell: !!s.bell, sword: !!s.sword });
    check(pc.skills.map((k) => k.str).join() === 'peal,toll,carillon' && pc.skills.map((k) => k.icon).join() === 'peal,toll,carillon', 'its skills and icons', pc.skills);
    check(pc.comboSteps[0].active[0] === 6 && pc.comboSteps[2].active[0] === 13, 'the hammer combo (blows at f6 / f6 / f13)', pc.comboSteps.map((S) => S.active));
    check(pc.comboMeta.map((m) => `${m.combo}${m.finisher ? '!' : ''}:${m.stop}`).join() === '1:5,2:5,3!:8', 'the hammer combo\'s hit metas', pc.comboMeta);
    // her FX frames: registered before the atlas (generation 3), each cell painted, its gutter clear
    const { FRAMES } = await import('../src/game/combat/BellwardenFx.js');
    const cv = s.atlas.canvas;
    const AW = cv.width;
    const px = cv.getContext('2d').getImageData(0, 0, AW, cv.height).data;
    const alphaAt = (x, y) => (x < 0 || y < 0 || x >= AW || y >= cv.height ? 0 : px[(y * AW + x) * 4 + 3]);
    /** @type {string[]} */
    const bad = [];
    for (const [name, spec] of Object.entries(FRAMES)) {
      const f = s.atlasFrames[name];
      if (!f || f.w !== spec.w || f.h !== spec.h || f.rects.length !== spec.n) { bad.push(`${name}: missing or wrong`); continue; }
      f.rects.forEach(([u0, v0, u1, v1], i) => {
        const x0 = Math.round(u0 * AW), y0 = Math.round((1 - v1) * cv.height), w = Math.round((u1 - u0) * AW), h = Math.round((v1 - v0) * cv.height);
        let painted = 0, gutter = 0;
        for (let y = y0 - 1; y <= y0 + h; y++) {
          for (let x = x0 - 1; x <= x0 + w; x++) {
            const inside = x >= x0 && x < x0 + w && y >= y0 && y < y0 + h;
            if (inside) painted += alphaAt(x, y) ? 1 : 0; else gutter += alphaAt(x, y) ? 1 : 0;
          }
        }
        if (!painted || gutter) bad.push(`${name}[${i}] painted ${painted} gutter ${gutter}`);
      });
    }
    check(!bad.length && s.bell.info().frames === 8, 'her 8 FX frames in the atlas, painted, gutters clear', bad);
    const hud = s.ui.combat.hud;
    const slots = [...hud.skillsElement.querySelectorAll('.lu-skill')];
    const flat = (x) => String(x).replace(/[\s​]/g, '');
    const names = slots.map((el) => flat(el.querySelector('.lu-skill__label')?.textContent ?? ''));
    const want = ['peal', 'toll', 'carillon', 'draught'].map((k) => flat(t(`combat.skill.${k}`)));
    check(names.join('|') === want.join('|'), 'the HUD shows the skills\' names', { names, want });
    const icons = slots.map((el) => el.querySelectorAll('.lu-skill__ico').length);
    check(icons.every((n) => n === 2), 'every slot has its icon (and its dusk copy)', icons);
    /** @type {Record<number, boolean[]>} */
    const locked = {};
    for (const L of [2, 3, 4, 5, 7, 8, 10]) {
      c.setPlayer({ level: L });
      stepN(2);
      locked[L] = slots.slice(0, 3).map((el) => el.classList.contains('is-locked'));
    }
    const want3 = { 2: [true, true, true], 3: [false, true, true], 4: [false, true, true], 5: [false, false, true], 7: [false, false, true], 8: [false, false, false], 10: [false, false, false] };
    check(JSON.stringify(locked) === JSON.stringify(want3), 'Peal opens at 3, Toll at 5, Carillon at 8', locked);
    // a locked skill is refused (level 4: Toll)
    c.setPlayer({ level: 4 });
    ready();
    c.press('skill2');
    stepN(3);
    check(pc.action !== 'skill2', 'Toll refused at level 4', pc.action);
    c.setPlayer({ level: 10, mp: 0 });
    stepN(60);
    const mp = c.state().player.mp;
    check(Math.abs(mp - 1.0) < 0.05, 'MP regenerates 1.0/s', mp);
    return { failures, names, locked, mp };
  },

  /**
   * The hammer combo: each blow lands at its frame, in its damage band (mv 1.1 / 1.25 / 2.05), and
   * marks the foe (one a blow, three at most); the slam's ring strikes a foe beside the point the
   * head lands on that the blow itself misses; the marks fade 6 s after the last.
   */
  combo() {
    const { failures, check } = checker('combo');
    const c = fresh(T0.x, T0.z, { face: [1, 0] });
    // goblins#0 in front (slimes#2 is placed before the slam: past the third step's lane and sector,
    // inside its ring)
    stageFoes(T0.x, T0.z, [['goblins#0', 1.6, 0], ['slimes#2', 9, 9], ['goblins#1', -2.5, 0]]);
    stepN(1);
    const pc = sys().pc;
    const at = [];
    const marks = [];
    const { log } = record(() => {
      for (let k = 0; k < 3; k++) {
        c.press('attack');
        until(() => pc.action === 'attack' && pc.combo === k + 1 && pc.frame >= pc.comboSteps[k].active[0], 120);
        at.push(pc.frame);
        until(() => pc.frame >= pc.comboSteps[k].active[1] + 1, 60);
        marks.push(marksOf('goblins#0'));
        if (k < 2) until(() => pc.frame >= pc.comboSteps[k].next, 60);
        if (k === 1) {
          // 3.2 u ahead of her now: the slam (lane 2.4, sector 2.2) cannot reach it; its ring
          // (1.6 round the point 1.4 ahead, after the step's lunge) does
          const P0 = pc.player.position;
          c.place('slimes#2', P0.x + 3.2, P0.z + 0.2);
        }
      }
      until(idle, 120);
    });
    const gob = log.hits.filter((h) => h.uid === 'goblins#0').map((h) => h.d);
    check(gob.length === 3, 'three blows on the goblin', log.hits);
    const mvs = [1.1, 1.25, 2.05];
    gob.forEach((d, i) => { const [lo, hi] = band(mvs[i], 2); check(d >= lo && d <= hi, `blow ${i + 1} in band`, { d, lo, hi }); });
    check(marks.join() === '1,2,3', 'one mark a blow', marks);
    check((hitsBy(log)['slimes#2'] ?? 0) === 1 && log.specs.some((sp) => sp.r === 1.6 && sp.src === 'melee'), 'the slam\'s ring strikes the slime past the blow\'s reach', hitsBy(log));
    check(!hitsBy(log)['goblins#1'], 'the foe behind untouched', hitsBy(log));
    check(marksOf('slimes#2') === 1, 'the ring marks too', marksOf('slimes#2'));
    const poise = log.specs.filter((sp) => sp.src === 'melee').map((sp) => sp.poise);
    check(poise.includes(20) && poise.includes(24) && poise.includes(60), 'double poise (20 / 24 / 60)', [...new Set(poise)]);
    // a fourth blow keeps the cap
    c.press('attack');
    until(() => pc.action === 'attack' && pc.frame >= 9, 120);
    until(idle, 120);
    check(marksOf('goblins#0') === 3, 'three marks at most', marksOf('goblins#0'));
    // the marks fade 6 s after the last
    // (core's decay runs on the foe's own update: the AI free for it, the player out of reach)
    c.freezeAI(false);
    G().teleport(T0.x - 12, T0.z);
    stepN(6.2 * 60);
    check(marksOf('goblins#0') === 0, 'gone after 6 s', marksOf('goblins#0'));
    return { failures, frames: at, gob, marks };
  },

  /**
   * Peal: every foe in the cone (r 5, ± 35°) struck once, none outside; each foe's marks consumed for
   * + 50 % mv and poise each; a planted bell in the cone answers (a toll).
   */
  peal() {
    const { failures, check } = checker('peal');
    const c = fresh(T0.x, T0.z, { face: [1, 0] });
    stageFoes(T0.x, T0.z, [['goblins#0', 2.4, 0], ['slimes#0', 4.4, -1.8], ['goblins#1', 4.6, 0.6], ['slimes#1', 2.5, 3.2], ['slimes#2', 5.8, 0]]);
    markFoe('goblins#0', 3);
    markFoe('goblins#1', 1);
    stepN(1);
    const pc = sys().pc;
    let went = false;
    const { log } = record(() => {
      c.press('skill1');
      until(() => { if (pc.action === 'skill1') went = true; return went && idle(); }, 200);
    });
    const by = hitsBy(log);
    check(by['goblins#0'] === 1 && by['slimes#0'] === 1 && by['goblins#1'] === 1, 'the three in the cone struck once', by);
    check(!by['slimes#1'] && !by['slimes#2'], 'outside the cone (beside it, past 5 u) untouched', by);
    const cone = log.specs.filter((sp) => sp.src === 'skill');
    const mv0 = pc.bell.M.PEAL.mv;
    check(cone.length === 1 && cone[0].shape === 'sector' && cone[0].r === 5 && cone[0].consume === 0.5 && cone[0].poise === 60 && Math.abs(cone[0].mv - mv0) < 1e-6,
      'one cone (r 5, poise 60) consuming the marks for + 50 % a mark', cone);
    const used = Object.fromEntries(log.consumed.map((x) => [x.uid, x.n]));
    check(used['goblins#0'] === 3 && used['goblins#1'] === 1 && !used['slimes#0'], 'the marks rung out (3, 1)', log.consumed);
    check(marksOf('goblins#0') === 0 && marksOf('goblins#1') === 0, 'the marks consumed', [marksOf('goblins#0'), marksOf('goblins#1')]);
    const g = log.hits.find((h) => h.uid === 'goblins#0');
    const [lo, hi] = band(mv0 * 2.5, 2);
    check(g && g.d >= lo && g.d <= hi, 'the goblin with three marks struck at mv × 2.5', { d: g?.d, lo, hi });
    const g1 = log.hits.find((h) => h.uid === 'goblins#1');
    const [lo1, hi1] = band(mv0 * 1.5, 2);
    check(g1 && g1.d >= lo1 && g1.d <= hi1, 'the goblin with one at mv × 1.5', { d: g1?.d, lo1, hi1 });
    check(pc.bell.counts.consumed === 4, 'the kit heard them', pc.bell.counts);
    check(pc.mp < pc.mpMax && pc.cooldowns[0] > 0, 'MP spent, cooling down', { mp: pc.mp, cd: pc.cooldowns });
    stepN(60);
    const bi = sys().bell.info();
    check(bi.look.effects === 0 && bi.lights.held === 0, 'its effects and light ran out', bi);
    return { failures, hits: by, consumed: log.consumed };
  },

  /**
   * Toll: the bell planted at the soft target (≤ 6 u), tolling at its landing and every 1.5 s for
   * 6 s (five tolls), each ring striking the foes within 3.5 u (a mark, pulled toward it), struck at
   * once by a hammer blow; its warmth while it stands; the bell and its light gone after.
   */
  toll() {
    const { failures, check } = checker('toll');
    const c = fresh(T0.x, T0.z, { face: [1, 0] });
    stageFoes(T0.x, T0.z, [['goblins#0', 4.0, 0], ['slimes#0', 6.2, 2.2], ['goblins#1', 9.4, 0]]);
    stepN(1);
    const pc = sys().pc;
    const kit = pc.bell;
    let went = false;
    let planted = null;
    const warm = [];
    const { log } = record(() => {
      c.press('skill2');
      until(() => { if (pc.action === 'skill2') went = true; return went && kit.toll.alive; }, 120);
      planted = { x: kit.toll.x - T0.x, z: kit.toll.z - T0.z, tolls: kit.toll.tolls };
      warm.push(sys().warmthZones().length);
      until(() => !kit.toll.alive, 7 * 60);
      warm.push(sys().warmthZones().length);
    });
    const by = hitsBy(log);
    check(planted && Math.abs(planted.x - (4.0 - 0)) < 0.05 && Math.abs(planted.z) < 0.05 && planted.tolls === 1, 'planted on the goblin, a toll at its landing', planted);
    check(kit.counts.tolls === 5, 'five tolls (its landing and every 1.5 s to 6 s)', kit.counts);
    check(by['goblins#0'] === 5 && by['slimes#0'] === 5 && !by['goblins#1'], 'every ring strikes within 3.5 u, none beyond', by);
    check(warm.join() === '1,0', 'its warmth while it stands (core\'s warmthZones)', warm);
    const ringSpecs = log.specs.filter((sp) => sp.src === 'skill');
    check(ringSpecs.every((sp) => sp.mark === 1 && Math.abs(sp.mv - 0.8) < 1e-6), 'mv 0.8 and a mark each ring', ringSpecs.slice(0, 3));
    check(marksOf('goblins#0') === 3, 'its rings marked the goblin (up to three)', marksOf('goblins#0'));
    // the pull: a free foe drawn toward the bell
    const c2 = fresh(T0.x, T0.z, { face: [1, 0], freeze: false });
    stageFoes(T0.x, T0.z, [['slimes#0', 6.5, 2.6], ['goblins#0', 4.0, 0]]);
    const sl = enemy('slimes#0');
    ready();
    let went2 = false;
    c2.press('skill2');
    until(() => { if (pc.action === 'skill2') went2 = true; return went2 && kit.toll.alive; }, 120);
    const d0 = Math.hypot(sl.position.x - kit.toll.x, sl.position.z - kit.toll.z);
    stepN(14);
    const d1 = Math.hypot(sl.position.x - kit.toll.x, sl.position.z - kit.toll.z);
    check(d0 - d1 > 0.3, 'its ring pulls a foe toward it', { d0, d1 });
    // struck by a blow: it tolls at once
    c2.freezeAI(true);
    stageFoes(T0.x, T0.z, [['goblins#0', 9, 9]]);
    G().teleport(kit.toll.x - 1.4, kit.toll.z);
    sys().player.facing.set(1, 0, 0);
    stepN(4);
    until(() => kit.toll.since >= kit.M.TOLL.strikeGap + 0.05 && kit.toll.next > 0.3, 120);
    const before = kit.counts.tolls;
    const since = kit.toll.since;
    c2.press('attack');
    until(() => pc.action === 'attack' && pc.frame >= 9, 60);
    const struck = kit.counts.struck;
    check(kit.counts.tolls === before + 1 && struck >= 1 && kit.toll.since < 0.2, 'a hammer blow tolls it at once', { before, after: kit.counts.tolls, struck, since });
    until(() => !kit.toll.alive, 7 * 60);
    stepN(60);
    const bi = sys().bell.info();
    check(bi.bells === 0 && bi.lights.held === 0 && bi.look.effects === bi.look.marks, 'the bell, its light and rings gone (the foes keep their marks)', bi);
    return { failures, planted, tolls: kit.counts, hits: by, pull: { d0, d1 } };
  },

  /**
   * Carillon: super armour; four bells landing round her (each a ring that marks); the chord
   * detonating every mark within 8 u (mv 1.6 + 0.8 a mark), stunning every foe struck that is no
   * boss; a boss with three marks takes a poise blow of 300; the bells dissolve after.
   */
  carillon() {
    const { failures, check } = checker('carillon');
    const c = fresh(T0.x, T0.z, { face: [0, 1] });
    stageFoes(T0.x, T0.z, [['goblins#0', 0.3, 2.6], ['slimes#0', 2.6, 0.4], ['goblins#1', -5.0, -2.0], ['boar#0', 9.0, 0]]);
    stepN(1);
    const pc = sys().pc;
    const kit = pc.bell;
    let armour = null;
    let went = false;
    const { log } = record(() => {
      c.press('skill3');
      until(() => {
        if (pc.action === 'skill3') { went = true; if (pc.frame === 30) armour = pc._armor; }
        return went && pc.action === 'skill3' && pc.frame >= 55;
      }, 300);
    });
    check(armour === true, 'super armour', armour);
    check(kit.counts.drops === 4 && kit.counts.chords === 1, 'four drops and the chord', kit.counts);
    const chord = log.specs.filter((sp) => sp.src === 'skill' && sp.stun > 0);
    const by = hitsBy(log);
    check(by['goblins#0'] >= 2 && by['slimes#0'] >= 2, 'the near foes struck by a drop and the chord', by);
    check(by['goblins#1'] === 1 && !by['boar#0'], 'the chord reaches 8 u (the goblin at 5.4), not the boar at 9', by);
    check(chord.length === 1 && chord[0].r === 8 && chord[0].stun === 2.5 && chord[0].consume > 0, 'one chord (r 8): it stuns (2.5 s) and consumes the marks', chord);
    const used = Object.fromEntries(log.consumed.map((x) => [x.uid, x.n]));
    check(used['goblins#0'] >= 1 && used['slimes#0'] >= 1, 'the marks the drops put rung out by the chord', log.consumed);
    check(['goblins#0', 'slimes#0', 'goblins#1'].every((u) => enemy(u).state === 'stun' || enemy(u).statusOn), 'the foes stunned', ['goblins#0', 'slimes#0', 'goblins#1'].map((u) => enemy(u).state));
    until(idle, 120);
    stepN(90);
    const bi = sys().bell.info();
    check(bi.bells === 0 && bi.lights.held === 0, 'the bells and light gone', bi);
    // a boss with three marks: a poise blow of 300 (the golem, carried here)
    const boss = enemy('cinderheart#0');
    let blow = null;
    if (boss) {
      const c3 = fresh(T0.x, T0.z, { face: [0, 1] });
      stageFoes(T0.x, T0.z, []);
      c3.place('cinderheart#0', T0.x + 3.0, T0.z + 1.0);
      boss.dormant = false;
      markFoe('cinderheart#0', 3);
      const { log: log3 } = record(() => {
        c3.press('skill3');
        let w = false;
        until(() => { if (pc.action === 'skill3') w = true; return w && pc.frame >= 55; }, 300);
      });
      blow = log3.specs.find((sp) => sp.stun === 0 && sp.poise === 300) ?? null;
      check(!!blow, 'the boss with three marks takes a poise blow of 300 (no stun)', log3.specs.filter((sp) => sp.src === 'skill'));
      c3.place('cinderheart#0', 24, 10);
    }
    return { failures, counts: kit.counts, hits: by, chord: chord.length, blow };
  },

  /**
   * Determinism (seeded, stepped): a check (`combo`, `peal`, `toll`, `carillon`) run twice alike.
   * @param {'combo'|'peal'|'toll'|'carillon'} which
   */
  determinism(which) {
    const { failures, check } = checker(`determinism:${which}`);
    const strip = ({ failures: f, ...rest }) => rest;
    const once = () => JSON.stringify(strip(tests[which]()));
    const a = once();
    const b = once();
    check(a === b, 'two runs, the same hits and numbers', { a: a.slice(0, 400), b: b.slice(0, 400) });
    return { failures, which, same: a === b, length: a.length };
  },

  /**
   * Nothing is compiled or pooled mid-game: the programs and burst pools after every skill equal
   * those after the warm-up; the draw calls stay in budget at each peak.
   */
  programs(names = /** @type {(keyof typeof STAGES)[]} */ (Object.keys(STAGES))) {
    const { failures, check } = checker('programs');
    const r = G().engine.renderer;
    const programs0 = r.info.programs?.length ?? 0;
    const pools0 = G().game.particles.burstPools().length;
    const atLoad = sys().programsAtLoad;
    /** @type {Record<string, number>} */
    const draws = {};
    for (const name of names) {
      draws[name] = JSON.parse(peak(name)).drawCalls;
      C().step(90);
    }
    resume();
    const programs1 = r.info.programs?.length ?? 0;
    const pools1 = G().game.particles.burstPools().length;
    check(programs1 === programs0 && programs1 === atLoad, 'no program compiled by the skills', { atLoad, programs0, programs1 });
    check(pools1 === pools0, 'no burst pool made by the skills', { pools0, pools1 });
    check(Object.values(draws).every((n) => n <= 300), 'draw calls within the budget', draws);
    return { failures, programs: programs1, atLoad, pools: pools1, draws };
  },

  /**
   * A story scene (the ambient step's settle): the effects and bells fade within 0.25 s of frames,
   * the lights given back; the planted bell takes shape again when the fight resumes.
   */
  settle() {
    const { failures, check } = checker('settle');
    const c = fresh(T0.x, T0.z, { face: [1, 0] });
    stageFoes(T0.x, T0.z, [['goblins#0', 4.0, 0]]);
    const pc = sys().pc;
    let went = false;
    c.press('skill2');
    until(() => { if (pc.action === 'skill2') went = true; return went && pc.bell.toll.alive; }, 120);
    stepN(4);
    const stage = sys().bell;
    const before = stage.info();
    for (let i = 0; i < 20; i++) stage.update(0, false, 1 / 60, true);
    stage.bells.update(0);
    const during = stage.info();
    check(during.bells === 0 && during.lights.held === 0 && during.look.effects === 0, 'settled: no bell, light or effect', during);
    stepN(4);
    const after = stage.info();
    check(after.bells === 1, 'the standing bell takes shape again', after);
    return { failures, before: before.bells, during: during.bells, after: after.bells };
  },
};

// =============================================================================================
// DPS probe
// =============================================================================================

/** The probe's pack: three foes in reach of the combo, held in place. @type {[string, number, number][]} */
const PACK = [['goblins#0', 1.4, 0], ['goblins#1', 1.8, -0.9], ['boar#0', 2.2, 0.9]];

/**
 * The DPS of a kit at `level` on a pack (three foes, HP 50 000, the AI frozen, the player in god
 * mode) over `seconds` of combat time: a bot pressing, each frame, the first skill ready (the
 * highest slot first) else the attack. Damage from the combat's `hit` events.
 * @param {'bellwarden'|'swordmaster'} kit
 * @param {number} level
 * @param {number} [seconds]
 * @param {boolean} [skills] use the skills (false: the combo alone)
 */
async function dpsRun(kit, level, seconds = 30, skills = true, open = false) {
  if (sys().pc.kit.id !== kit) await useKit(kit, level);
  const c = fresh(AT.x, AT.z, { face: [1, 0], level });
  const own = sys().pc.skills;
  // (`open`: every slot open at any level — the swordmaster's open at 10 only: his kit's numbers
  // at a lower level's stats)
  if (open) /** @type {any} */ (sys().pc).skills = own.map((K) => ({ ...K, unlock: 1 }));
  stageFoes(AT.x, AT.z, PACK, 50000);
  stepN(1);
  const pc = sys().pc;
  const s = sys();
  let dmg = 0;
  const on = (e, d) => { dmg += d; };
  s.events.on('hit', on);
  const t0 = s.clock;
  const frames = Math.round(seconds * 60);
  G().engine.stop();
  try {
    for (let i = 0; i < frames; i++) {
      let pressed = false;
      if (skills) {
        for (let k = 2; k >= 0; k--) {
          const K = pc.skills[k];
          if (pc.level >= K.unlock && pc.cooldowns[k] <= 0 && pc.mp >= K.mp) { c.press(K.id); pressed = true; break; }
        }
      }
      if (!pressed) c.press('attack');
      G().engine.step(1 / 60, { render: i % 16 === 0 });
      // (the foes kept in place: knockback undone)
      for (const [uid, dx, dz] of PACK) {
        const e = enemy(uid);
        e.position.x = AT.x + dx;
        e.position.z = AT.z + dz;
      }
      G().teleport(AT.x, AT.z);
      s.player.facing.set(1, 0, 0);
    }
  } finally {
    s.events.off('hit', on);
    resume();
  }
  const secs = s.clock - t0;
  if (open) /** @type {any} */ (sys().pc).skills = own;
  return { kit, level, skills, open, dps: Math.round((dmg / secs) * 10) / 10, damage: dmg, seconds: Math.round(secs * 10) / 10 };
}

/**
 * One row of the DPS table (one eval each: a run takes ≈ 20 s).
 * @param {'bellwarden'|'swordmaster'} kit @param {number} level @param {boolean} [skills]
 * @returns {Promise<string>}
 */
export async function dpsOne(kit, level, skills = true, open = false) {
  return JSON.stringify(await dpsRun(kit, level, 30, skills, open));
}

/**
 * The DPS table: per level (3 / 5 / 8 / 10) the bellwarden (its rotation, and the combo alone) and
 * the swordmaster (its kit at that level — its skills open at 10 — and the combo alone).
 * @returns {Promise<string>}
 */
export async function dps(levels = [3, 5, 8, 10]) {
  const rows = [];
  for (const kit of /** @type {const} */ (['bellwarden', 'swordmaster'])) {
    for (const L of levels) {
      rows.push(await dpsRun(kit, L, 30, true));
      rows.push(await dpsRun(kit, L, 30, false));
    }
  }
  const table = {};
  for (const r of rows) table[`${r.kit}:${r.level}:${r.skills ? 'kit' : 'combo'}`] = r.dps;
  const ratio = {};
  for (const L of levels) {
    ratio[L] = {
      kitVsKit: +(table[`bellwarden:${L}:kit`] / table[`swordmaster:${L}:kit`]).toFixed(3),
      comboVsCombo: +(table[`bellwarden:${L}:combo`] / table[`swordmaster:${L}:combo`]).toFixed(3),
    };
  }
  return JSON.stringify({ table, ratio });
}

// =============================================================================================
// The cast's art
// =============================================================================================

/**
 * The cast drawn by `castSheets` and hashed by `castHashes`: [name, spec, combat].
 * @returns {[string, Record<string, any>, boolean][]}
 */
function castList() {
  return [
    ['Linnet', { preset: 'villager', ...LINNET.spec }, false],
    ['Linnet (combat)', { preset: 'villager', ...LINNET.spec }, true],
    ['Hushed King', {
      preset: 'elder', hair: 'hairWhite', hairStyle: 'short', beard: 'full', hat: 'crown', hatColor: '#a9d9ec', weapon: 'hammer', build: 'normal',
      outfit: { top: '#2a3a5a', bottom: '#1e2638', accent: 'metal', style: 'robe', shirt: 'cream' },
      cape: { color: '#c8dcec', style: 'cloak', lining: '#5a7a9a' }, gear: { boots: 'black', staffGem: '#7fe0ff', gemGlow: true, pauldrons: true },
    }, true],
    ['Corin', {
      preset: 'hunter', hair: 'hairBrown', hairStyle: 'short', hat: 'hood', hatColor: '#4f6a3a', hoodTrim: '#e8dcc8', weapon: 'bow', eyes: 'brown',
      outfit: { top: '#6a5a3a', bottom: '#3f4a36', accent: 'brown', style: 'tunic', shirt: 'cream' },
      cape: { color: '#4f6a3a', style: 'short', lining: '#2e4428' }, gear: { quiver: true, boots: 'brown', gloves: 'brown' },
    }, false],
    ['Wenna (anchor)', {
      preset: 'guard', female: true, skin: 'skinTan', hair: 'hairWhite', hairStyle: 'bun', hat: 'cap', hatColor: '#24324a', weapon: 'greatshield', eyes: 'blue',
      outfit: { top: '#2c3e5a', bottom: '#3a3640', accent: 'gold', style: 'tunic', shirt: 'cream' }, build: 'stout',
      gear: { boots: 'black', gloves: '#3a2a1e', shield: '#3a5a78', crest: 'anchor' },
    }, true],
    ['Wenna (plain)', {
      preset: 'guard', female: true, skin: 'skinTan', hair: 'hairWhite', hairStyle: 'bun', hat: 'cap', hatColor: '#24324a', weapon: 'greatshield', eyes: 'blue',
      outfit: { top: '#2c3e5a', bottom: '#3a3640', accent: 'gold', style: 'tunic', shirt: 'cream' }, build: 'stout',
      gear: { boots: 'black', gloves: '#3a2a1e', shield: '#3a5a78', crest: 'plain' },
    }, false],
    // Tin under the Hushguard's empty greathelm (its slit glows in the `eyes` colour)
    ['Tin (greathelm)', {
      preset: 'guard', skin: '#232838', hair: 'hairBlack', hairStyle: 'short', hat: 'greathelm', weapon: 'spear', eyes: '#7fe0ff', beard: false,
      outfit: { top: '#2a3040', bottom: '#2a3040', accent: 'metal', style: 'tabard', shirt: 'metal' },
      gear: { pauldrons: true, bracers: true, boots: 'black', gloves: '#2a3040' },
    }, true],
  ];
}

/**
 * The cast's sheets drawn up close in an overlay (a screenshot judges them): Linnet (plain and
 * combat: the hammer at rest, in the combat poses), the Hushed King (Osmund under the crown), Corin
 * (the fur-rimmed hood), Wenna (the door-shield, anchor and plain), Tin (the Hushguard's greathelm),
 * at `zoom`.
 * @param {number} [zoom]
 * @returns {Promise<string>}
 */
export async function castSheets(zoom = 2, { rows = 2, cols = 18, only = null, row0 = 0 } = {}) {
  const CS = await import('../src/engine/pixel/CharacterSprites.js');
  // (the cast's parts are The Bells of Evermere's sprite kit, loaded at run time)
  await kitReady(CS);
  const { createCharacterSheet } = CS;
  const cast = castList();
  document.getElementById('bw-cast')?.remove();
  const box = document.createElement('div');
  box.id = 'bw-cast';
  Object.assign(box.style, { position: 'fixed', inset: '0', background: '#2b3140', zIndex: '99999', overflow: 'hidden', padding: '8px', font: '12px sans-serif', color: '#dfe6f0' });
  let y = 4;
  const out = [];
  for (const [name, spec, combat] of cast) {
    if (only && !only.includes(name)) continue;
    const sh = createCharacterSheet(spec, { combat });
    const cv = sh.canvas;
    // (`rows` rows from `row0` — down, left, right, up — and the first `cols` columns: the 6 plain
    // ones, then the 12 combat poses)
    const w = Math.min(cv.width, cols * 32);
    const h = Math.min(cv.height - row0 * 32, rows * 32);
    const c2 = document.createElement('canvas');
    c2.width = w * zoom;
    c2.height = h * zoom;
    const ctx = c2.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cv, 0, row0 * 32, w, h, 0, 0, w * zoom, h * zoom);
    Object.assign(c2.style, { position: 'absolute', left: '120px', top: `${y}px`, imageRendering: 'pixelated' });
    const label = document.createElement('div');
    label.textContent = name;
    Object.assign(label.style, { position: 'absolute', left: '8px', top: `${y + 8}px`, width: '110px' });
    box.append(label, c2);
    out.push({ name, w, h });
    y += h * zoom + 6;
  }
  document.body.append(box);
  return JSON.stringify(out);
}

/** Remove the cast overlay. */
export function castClear() {
  document.getElementById('bw-cast')?.remove();
  return true;
}

/**
 * The Bells of Evermere's sprite parts loaded (CharacterSprites `loadCharacterKit`: CharacterKit.js,
 * a chunk of its own — a page that is not the game's build of a level must load it itself).
 * @param {typeof import('../src/engine/pixel/CharacterSprites.js')} CS
 */
async function kitReady(CS) {
  await CS.loadCharacterKit();
}

/** The campaign's level files (and its chapter variant). */
const EV_LEVEL_FILES = ['evermere', 'evermere-spring', 'halloway-forge', 'blossomwood', 'saltcombe', 'amberfield', 'rimeholt', 'bell-court'];

/** Does a spec use The Bells of Evermere's sprite parts? (The names: the census reads the data.) @param {any} s */
const usesParts = (s) => !!s && (s.hat === 'crown' || s.hat === 'greathelm' || s.weapon === 'hammer' || !!s.hoodTrim || !!s.gear?.crest);

/**
 * FNV-1a over a canvas's RGBA texels (8 hex digits).
 * @param {HTMLCanvasElement} cv
 */
function texelHash(cv) {
  const d = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d', { willReadFrequently: true })).getImageData(0, 0, cv.width, cv.height).data;
  let h = 0x811c9dc5;
  for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/**
 * Hashes of every sheet drawn with The Bells of Evermere's sprite parts (the hammer, the crown, the
 * greathelm, a hood's fur rim, a shield's crests): the cast (plain, and combat where it fights),
 * Linnet as the campaign's player (plain, combat, festival), every villager of the campaign's levels
 * whose spec uses the parts (plain, and combat), the companions as party members (plain, combat) —
 * against `sandbox/bellwarden.cast.hashes.json`, taken before the parts left CharacterSprites.js
 * (EV-24·c): every texel where it was; re-taken for the shipped looks (Corin's moss hood, the
 * knights' greathelm: KNOWN_ISSUES EVM-11) with the sprite code unchanged since that move — re-take
 * it the same way (`hashes` in the key order of the file) whenever the cast's or the data's looks change.
 * @returns {Promise<{ count: number, diffs: string[], hashes: Record<string, string> }>}
 */
export async function castHashes() {
  const CS = await import('../src/engine/pixel/CharacterSprites.js');
  await kitReady(CS);
  const { createCharacterSheet, CHARACTER_PRESETS } = CS;
  const { createFestivalSheet } = await import('../src/engine/pixel/FestivalPoses.js');
  const { createMemberSheet } = await import('../src/game/party/PartyMember.js');
  /** @type {Record<string, string>} */
  const hashes = {};
  /** @param {string} name @param {{ canvas: HTMLCanvasElement, dispose?: () => void }} sheet */
  const put = (name, sheet) => {
    hashes[name] = texelHash(sheet.canvas);
    sheet.dispose?.();
  };
  for (const [name, spec, combat] of castList()) {
    put(`cast/${name}/plain`, createCharacterSheet(spec));
    if (combat) put(`cast/${name}/combat`, createCharacterSheet(spec, { combat: true }));
  }
  const camp = await (await fetch('campaigns/bells-of-evermere/campaign.json')).json();
  const pl = camp.player;
  const ps = { ...CHARACTER_PRESETS[pl.preset], preset: pl.preset, ...pl.spec };
  put('player/plain', createCharacterSheet(ps));
  put('player/combat', createCharacterSheet({ ...ps, weapon: 'hammer' }, { combat: true }));
  put('player/festival', createFestivalSheet(ps));
  const CLS = { corin: 'ranger', wenna: 'greatshield', tin: 'warden' };
  for (const file of EV_LEVEL_FILES) {
    const level = await (await fetch(`campaigns/bells-of-evermere/levels/${file}.json`)).json();
    for (const o of level.objects) {
      if (o.type !== 'npc' || !usesParts(o.spec)) continue;
      const spec = { ...CHARACTER_PRESETS[o.preset], preset: o.preset, ...o.spec };
      put(`${file}/${o.id}/plain`, createCharacterSheet(spec));
      put(`${file}/${o.id}/combat`, createCharacterSheet(spec, { combat: true }));
      if (Object.hasOwn(CLS, o.id)) {
        const record = /** @type {any} */ ({ id: o.id, name: o.name, preset: o.preset, spec: o.spec, cls: CLS[o.id] });
        put(`${file}/${o.id}/member`, createMemberSheet(record, false));
        put(`${file}/${o.id}/member-combat`, createMemberSheet(record, true));
      }
    }
  }
  /** @type {Record<string, string>} */
  const want = await (await fetch(new URL('./bellwarden.cast.hashes.json', import.meta.url))).json().catch(() => ({}));
  const diffs = Object.keys(want).filter((k) => want[k] !== hashes[k]);
  return { count: Object.keys(hashes).length, diffs, hashes };
}
