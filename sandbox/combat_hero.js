/**
 * The swordmaster's checks (docs/contracts/DRAGON_CAMPAIGN.md §6.8, §9; the player package): the
 * kit of a campaign's `player.kit: 'swordmaster'` on the combat fixture (sandbox/combat_fixture.js),
 * without a campaign — `swordmaster()` sets the game's `playerKit` and `playerLook` (what the
 * campaign's `player` hands `Game`) and swaps the fixture in again through `Game.swapLevel`, so the
 * next CombatSystem, Player and HUD are built with them, then raises the hero to level 10.
 *
 * Scripts (`sandbox/combat.hero.*.json`, `--page=game.html --query= --fps=0`, with `--strict`):
 *   `combat.hero.json`    the checks (`tests.*`: the kit and its HUD slots, each skill's hits,
 *                         numbers and rules, determinism, programs / burst pools / draw calls), a
 *                         screenshot of each skill at its peak frame, the GPU cost of two peaks
 *                         (`gpuAt`);
 *   `combat.hero.ui.json` the skill bar in its states (`hudShot`) — run it with `--lang=ja` / `zh`
 *                         and at 1280 × 720, 1920 × 1080 and 1024 × 768.
 * Every check returns a result object; a failed assertion throws asynchronously (the harness exits 1)
 * and is listed in `result.failures`. Peak shots: `peak(name)` stages the foes, freezes the engine
 * loop on the skill's peak frame (the screenshot shows that frame) — `resume()` starts it again.
 * `portrait(look)` frames the hero up close (the look of `campaign.json` `player`).
 */

/**
 * Aldric, the hero of Vanquish the Evil Dragon (the look proposed for `campaign.json` `player`):
 * a swordsman in a blue-steel cuirass with a crimson cape and a longsword.
 */
export const ALDRIC = Object.freeze({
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

/** Record the combat system's hit events while `fn` runs. */
function record(fn) {
  const s = sys();
  const log = { hits: [], kills: [] };
  const on = {
    hit: (t, d, crit, src) => log.hits.push({ uid: t?.uid ?? t, d, crit, src }),
    kill: (e) => log.kills.push(e.uid),
  };
  for (const k in on) s.events.on(k, on[k]);
  try {
    return { out: fn(), log };
  } finally {
    for (const k in on) s.events.off(k, on[k]);
  }
}

/**
 * The swordmaster on the fixture: the game's kit and look set, the level swapped in again (a new
 * CombatSystem, Player and HUD), the hero at level 10. Resolves once combat is back.
 * @returns {Promise<object>}
 */
export async function swordmaster() {
  const g = G().game;
  g.playerKit = 'swordmaster';
  g.playerLook = ALDRIC;
  const t0 = performance.now();
  await g.swapLevel(g.level, { source: g.source });
  while (!G().combat || G().game.mode !== 'play') await new Promise((r) => setTimeout(r, 50));
  G().game.resolution.enabled = false;
  G().engine.renderScale = 1;
  const c = C();
  c.seed(1);
  c.reset();
  c.setPlayer({ level: 10 });
  return { ms: Math.round(performance.now() - t0), kit: c.system.pc.kit.id, level: c.state().player.level };
}

/**
 * A clean stepped state at level 10: reset, AI frozen, god mode (default), cooldowns 0, MP full,
 * no overrides, the player at (x, z) facing `face`.
 */
function fresh(x, z, { face = [0, -1], freeze = true, god = true } = {}) {
  const c = C();
  c.seed(1);
  c.reset();
  c.setPlayer({ level: 10 });
  c.freezeAI(freeze);
  c.god(god);
  c.aim(null);
  c.move(null);
  G().teleport(x, z);
  const s = sys();
  s.player.facing.set(face[0], 0, face[1]);
  s._wasActive = true;
  c.step(2);
  return c;
}

/** Foes the stages use (the fixture's groups). */
const FOES = ['slimes#0', 'slimes#1', 'slimes#2', 'goblins#0', 'goblins#1', 'boar#0', 'shaman#0', 'bats#0', 'bats#1'];

/** Put the foes out of the way (by the ledge, far from every stage). */
function clearField() {
  const c = C();
  FOES.forEach((uid, i) => c.place(uid, 40 + (i % 3) * 1.5, 22 + Math.floor(i / 3) * 1.5));
}

/** Stage points (open grass between the camp and the gate). */
const AT = { x: 29, z: 31 };

/**
 * The stages: who stands where, the skill, the frames to its peak.
 * @type {Record<string, { slot: number, player: [number, number], face: [number, number], foes: [string, number, number][], peak: number }>}
 */
const STAGES = {
  // a ring of foes inside r 3.6, the second hit (blades fully open)
  tempest: {
    slot: 1, player: [AT.x, AT.z], face: [0, 1], peak: 30,
    foes: [['slimes#0', -2.4, -1.4], ['slimes#1', 2.6, -1.0], ['goblins#0', 0.2, -2.8], ['goblins#1', -2.6, 1.4], ['boar#0', 2.4, 1.8], ['slimes#2', 0.4, 2.7]],
  },
  // a file of foes along the lane east, the wave on its way (between two hits)
  fang: {
    slot: 2, player: [AT.x - 4, AT.z], face: [1, 0], peak: 17,
    foes: [['slimes#0', 3.2, 0.3], ['goblins#0', 5.2, -0.5], ['slimes#1', 6.6, 0.7], ['goblins#1', 8.2, -0.2], ['boar#0', 5.4, -3.2]],
  },
  // in the air, the sword coming down
  skyfallAir: {
    slot: 3, player: [AT.x + 3, AT.z], face: [-1, 0], peak: 22,
    foes: [['goblins#0', -3.4, 0], ['slimes#0', -2.4, -2.0], ['slimes#1', -2.6, 2.2], ['goblins#1', -5.0, -1.8], ['boar#0', -5.2, 2.6], ['slimes#2', -6.4, 0.4]],
  },
  // the slam, its rings and pillar
  skyfall: {
    slot: 3, player: [AT.x + 3, AT.z], face: [-1, 0], peak: 30,
    foes: [['goblins#0', -3.4, 0], ['slimes#0', -2.4, -2.0], ['slimes#1', -2.6, 2.2], ['goblins#1', -5.0, -1.8], ['boar#0', -5.2, 2.6], ['slimes#2', -6.4, 0.4]],
  },
  // the dust and the sword driven in, a moment later
  skyfallAfter: {
    slot: 3, player: [AT.x + 3, AT.z], face: [-1, 0], peak: 44,
    foes: [['goblins#0', -3.4, 0], ['slimes#0', -2.4, -2.0], ['slimes#1', -2.6, 2.2], ['goblins#1', -5.0, -1.8], ['boar#0', -5.2, 2.6], ['slimes#2', -6.4, 0.4]],
  },
  // a combo finisher (A3) with its wind blade
  combo: {
    slot: 0, player: [AT.x, AT.z], face: [1, 0], peak: 0,
    foes: [['goblins#0', 1.8, 0], ['slimes#0', 2.2, -1.2]],
  },
};

/**
 * Framing for the shots: the controls panel hidden; with `dist` the camera at that distance (null:
 * the game's own).
 * @param {number|null} dist
 */
function frame(dist) {
  const rig = G().game.rig;
  if (dist) rig.distanceTarget = Math.max(rig.minDistance ?? 0, dist);
  rig.snap();
  G().game.ui.hud.showHelp(false, { tab: false });
}

/**
 * Stage `name` and stop the engine loop on its peak frame (a screenshot shows it). Foes keep their
 * HP high so they stand through the shot.
 * @param {keyof typeof STAGES} name
 * @param {{ dist?: number }} [o]
 * @returns {string} JSON: the frame, the hero's action, live effects, draw calls
 */
export function peak(name, { dist = null } = {}) {
  const S = STAGES[name];
  const c = fresh(S.player[0], S.player[1], { face: S.face });
  clearField();
  for (const [uid, dx, dz] of S.foes) {
    c.place(uid, S.player[0] + dx, S.player[1] + dz);
    const e = enemy(uid);
    e.hpMax = e.hp = 5000;
  }
  frame(dist);
  G().engine.stop();
  c.step(2);
  const pc = sys().pc;
  if (S.slot) {
    c.press(`skill${S.slot}`);
    c.stepUntil(() => pc.action === `skill${S.slot}` && pc.frame >= S.peak, 240);
  } else {
    c.press('attack');
    c.stepUntil(() => pc.combo === 1 && pc.frame >= 13, 120);
    c.press('attack');
    c.stepUntil(() => pc.combo === 2 && pc.frame >= 14, 120);
    c.press('attack');
    c.stepUntil(() => pc.combo === 3 && pc.frame >= 14, 120);
  }
  const st = G().state();
  return JSON.stringify({ name, action: pc.action, frame: pc.frame, hfx: pc.hfx?.count, quads: sys().quads.count, drawCalls: st.drawCalls });
}

/**
 * The hero's look up close (the campaign's `player` proposal): idle, facing the camera, the camera
 * near. With `look` the level is swapped in again with that look first.
 * @param {{ preset?: string, spec?: object }|null} [look]
 * @returns {Promise<string>}
 */
export async function portrait(look = null) {
  if (look) {
    G().game.playerLook = look;
    await G().game.swapLevel(G().game.level, { source: G().game.source });
    while (!G().combat || G().game.mode !== 'play') await new Promise((r) => setTimeout(r, 50));
  }
  const c = fresh(T0.x, T0.z, { face: [0, 1] });
  clearField();
  frame(7);
  c.step(30);
  return JSON.stringify(G().game.playerLook);
}

/**
 * The skill bar in its states for a screenshot: Tempest Edge cooling down (the veil and seconds),
 * Dragonfang Wave unaffordable, Skyfall Judgement ready; the controls panel hidden.
 * @returns {string} JSON: the slots' names and classes
 */
export function hudShot() {
  const c = fresh(T0.x, T0.z, { face: [0, 1] });
  clearField();
  frame(null);
  c.press('skill1');
  c.step(80);
  c.setPlayer({ mp: 13 });
  c.step(2);
  const slots = [...sys().ui.combat.hud.skillsElement.querySelectorAll('.lu-skill')];
  return JSON.stringify(slots.map((el) => ({ name: el.querySelector('.lu-skill__label')?.textContent, cls: el.className })));
}

/**
 * GPU cost of a skill's peak frame: the minimum GPU ms per PostFX stage over the redraws of the
 * frozen frame (`postfx.enableTimings`), against the same place without the skill. The GPU is kept
 * busy (3 redraws per macrotask, 20 batches, then a GPU sync and two redraws to poll the last
 * queries): one redraw per animation frame lets its clock drop between frames, and the same frame
 * then read 2.7–3.4 ms (busy: 2.39–2.43).
 * @param {keyof typeof STAGES} name
 * @returns {Promise<string>} JSON { name, skill: { stage: ms }, idle: { stage: ms }, drawCalls }
 */
export async function gpuAt(name) {
  const postfx = G().game.postfx;
  const eng = G().engine;
  const tick = () => new Promise((r) => setTimeout(r, 0));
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
  // the place first, without the skill (the foes staged, nothing cast)
  fresh(S.player[0], S.player[1], { face: S.face });
  stageFoes(S.player[0], S.player[1], S.foes);
  frame(null);
  eng.stop();
  C().step(4);
  const idle = await measure();
  const at = JSON.parse(peak(name));
  const skill = await measure();
  resume();
  return JSON.stringify({ name, skill, idle, drawCalls: at.drawCalls });
}

/** Start the engine loop again (after a peak shot). */
export function resume() {
  if (!G().engine.running) G().engine.start();
  return true;
}

// =============================================================================================
// Checks
// =============================================================================================

/** The test ground: open grass at level 2, west of the camp path, clear of the dummies. */
const T0 = { x: 17, z: 25 };
/** The player's action is over. */
const idle = () => sys().pc.action === null;
/**
 * The damage band of one player hit (COMBAT.md §6.3): ATK × mv × roll × mitigation (× crit).
 * @param {number} mv @param {number} def
 */
function band(mv, def) {
  const atk = sys().pc.atk;
  const mit = 40 / (40 + 2 * def);
  return [Math.max(1, Math.round(atk * mv * 0.92 * mit)), Math.round(atk * mv * 1.08 * mit * 1.75)];
}
/**
 * Stage foes around (x, z) with HP high (they stand through every hit).
 * @param {number} x @param {number} z @param {[string, number, number][]} foes [uid, dx, dz]
 */
function stageFoes(x, z, foes) {
  const c = C();
  clearField();
  for (const [uid, dx, dz] of foes) {
    c.place(uid, x + dx, z + dz);
    const e = enemy(uid);
    e.hpMax = e.hp = 5000;
  }
}
/** Hits of a `record` log per uid. */
const hitsBy = (log) => log.hits.reduce((m, h) => { m[h.uid] = (m[h.uid] ?? 0) + 1; return m; }, /** @type {Record<string, number>} */ ({}));

export const tests = {
  /**
   * The kit: the swordmaster's rules and slots (names by `str`, icons, all three open at level 10
   * and shut at 9), its MP regeneration.
   */
  async kit() {
    const { failures, check } = checker('kit');
    const { t } = await import('../src/engine/i18n/I18n.js');
    const c = fresh(T0.x, T0.z);
    const pc = sys().pc;
    check(pc.kit.id === 'swordmaster' && pc.sword && !!pc.hfx, 'the swordmaster kit', pc.kit.id);
    check(pc.skills.map((k) => k.str).join() === 'tempest,dragonfang,skyfall', 'its skills', pc.skills.map((k) => k.str));
    const hud = sys().ui.combat.hud;
    const slots = [...hud.skillsElement.querySelectorAll('.lu-skill')];
    const flat = (s) => String(s).replace(/[\s​]/g, '');
    const names = slots.map((el) => flat(el.querySelector('.lu-skill__label')?.textContent ?? ''));
    const want = ['tempest', 'dragonfang', 'skyfall', 'draught'].map((k) => flat(t(`combat.skill.${k}`)));
    check(names.join('|') === want.join('|'), 'the HUD shows the skills\' names', { names, want });
    const icons = slots.map((el) => el.querySelectorAll('.lu-skill__ico').length);
    check(icons.every((n) => n === 2), 'every slot has its icon (and its dusk copy)', icons);
    c.step(2);
    const open10 = slots.slice(0, 3).map((el) => el.classList.contains('is-locked'));
    c.setPlayer({ level: 9 });
    c.step(2);
    const shut9 = slots.slice(0, 3).map((el) => el.classList.contains('is-locked'));
    c.setPlayer({ level: 10 });
    c.step(2);
    check(open10.every((v) => !v) && shut9.every(Boolean), 'all three open at level 10, shut at 9', { open10, shut9 });
    c.setPlayer({ mp: 0 });
    c.step(60);
    const mp = c.state().player.mp;
    check(Math.abs(mp - 1.5) < 0.05, 'MP regenerates 1.5/s', mp);
    return { failures, names, mp };
  },

  /**
   * Tempest Edge: three hits on every foe within r 3.6 (none beyond), each in its damage band;
   * super armour; the facing turns and comes back; the effects run out.
   */
  tempest() {
    const { failures, check } = checker('tempest');
    const c = fresh(T0.x, T0.z, { face: [0, 1] });
    /** @type {[string, number, number][]} */
    const inside = [['slimes#0', -2.4, -1.4], ['goblins#0', 0.2, -2.9], ['boar#0', 2.4, 1.8]];
    stageFoes(T0.x, T0.z, [...inside, ['goblins#1', 4.6, 0]]);
    c.step(1);
    const pc = sys().pc;
    let armour = null;
    let turned = false;
    let started = false;
    const { log } = record(() => {
      c.press('skill1');
      c.stepUntil(() => {
        if (pc.action === 'skill1') {
          started = true;
          if (pc.frame === 20) armour = pc._armor;
          if (Math.abs(pc.player.facing.z - 1) > 0.5) turned = true;
        }
        return started && idle();
      }, 300);
    });
    const by = hitsBy(log);
    for (const [uid] of inside) check(by[uid] === 3, `${uid} hit 3 times`, by);
    check(!by['goblins#1'], 'a foe at 4.6 u untouched', by);
    check(log.hits.length > 0 && log.hits.every((h) => h.src === 'skill'), 'skill hits', log.hits);
    const slime = log.hits.filter((h) => h.uid === 'slimes#0').map((h) => h.d);
    const [lo, hi] = band(1.2, 0);
    check(slime.slice(0, 2).every((d) => d >= lo && d <= hi), 'the slime\'s first hits in band', { slime, lo, hi });
    const [lo3, hi3] = band(1.7, 0);
    check(slime[2] >= lo3 && slime[2] <= hi3, 'the third hit (mv 1.7) in band', { d: slime[2], lo3, hi3 });
    check(armour === true, 'super armour mid-spin', armour);
    check(turned && Math.abs(pc.player.facing.z - 1) < 1e-6, 'the body spun and faces its aim again', pc.player.facing);
    check(pc.mp < pc.mpMax && pc.cooldowns[0] > 0, 'MP spent, cooling down', { mp: pc.mp, cd: pc.cooldowns });
    c.step(60);
    const sw = sys().sword.info();
    check(pc.hfx.count === 0 && sw.blades === 0 && sw.lights.held === 0, 'the storm\'s effects ran out (quads, blades, lights)', { fx: pc.hfx.count, sword: sw });
    return { failures, hits: by, slime };
  },

  /**
   * Dragonfang Wave: every foe in its lane hit once (pushed on), none beside it or past its 10 u;
   * the wave runs its range; a cliff (the ledge) breaks it.
   */
  fang() {
    const { failures, check } = checker('fang');
    const c = fresh(T0.x - 4, T0.z, { face: [1, 0] });
    /** @type {[string, number, number][]} */
    const lane = [['slimes#0', 3, 0.3], ['goblins#0', 5.5, -0.8], ['slimes#1', 8.5, 0.6]];
    stageFoes(T0.x - 4, T0.z, [...lane, ['goblins#1', 5, 3.2], ['boar#0', 12.5, 0]]);
    c.step(1);
    const pc = sys().pc;
    const W = pc._wave;
    let far = 0;
    let went = false;
    let went2 = false;
    const { log } = record(() => {
      c.press('skill2');
      c.stepUntil(() => { if (pc.action === 'skill2') went = true; far = Math.max(far, W.d); return went && pc.action === null && !W.alive; }, 300);
    });
    const by = hitsBy(log);
    for (const [uid] of lane) check(by[uid] === 1, `${uid} in the lane hit once`, by);
    check(!by['goblins#1'] && !by['boar#0'], 'beside the lane / past its range untouched', by);
    check(Math.abs(far - 10) < 1e-3, 'the wave ran 10 u', far);
    const sl = enemy('slimes#0');
    check(sl._kbDist > 0 && sl._kbX > 0.5, 'a foe pushed on along the lane (east)', { dist: sl._kbDist, x: sl._kbX, z: sl._kbZ });
    const g = log.hits.find((h) => h.uid === 'goblins#0');
    const [lo, hi] = band(3.2, 2);
    check(g && g.d >= lo && g.d <= hi, 'a goblin hit in band', { d: g?.d, lo, hi });
    // the ledge (level 4, a 1 u cliff west of x 10): the wave breaks on it
    fresh(13.5, 23.5, { face: [-1, 0] });
    clearField();
    let d2 = 0;
    const { log: log2 } = record(() => {
      c.press('skill2');
      c.stepUntil(() => { if (pc.action === 'skill2') went2 = true; d2 = Math.max(d2, W.d); return went2 && pc.action === null && !W.alive; }, 300);
    });
    check(d2 > 1 && d2 < 4.5, 'the wave breaks on the ledge', d2);
    check(!log2.hits.some((h) => String(h.uid).startsWith('archers')), 'the archers on the ledge untouched', log2.hits);
    return { failures, hits: by, far, wall: d2 };
  },

  /**
   * Skyfall Judgement: the leap carries the hero to the soft target (landing short of it),
   * invulnerable and lifted; the slam hits every foe within r 5.5 once and staggers it (knockdown),
   * none beyond; the sprite is down again at the landing; the effects and rings run out.
   */
  skyfall() {
    const { failures, check } = checker('skyfall');
    const c = fresh(T0.x + 3, T0.z, { face: [-1, 0] });
    /** @type {[string, number, number][]} */
    const near = [['goblins#0', -3.4, 0], ['slimes#0', -2.4, -2.0], ['slimes#1', -2.6, 2.2], ['boar#0', -5.6, 2.0]];
    stageFoes(T0.x + 3, T0.z, [...near, ['goblins#1', -10.5, 0]]);
    c.step(1);
    const pc = sys().pc;
    const x0 = pc.player.position.x;
    let inv = true;
    let lift = 0;
    const { log } = record(() => {
      c.press('skill3');
      c.stepUntil(() => {
        if (pc.action === 'skill3' && pc.frame >= 4 && pc.frame <= 33) inv = inv && pc.invulnerable;
        if (pc.action === 'skill3') lift = Math.max(lift, pc._lift);
        return pc.action === 'skill3' && pc.frame >= 29;
      }, 300);
    });
    const by = hitsBy(log);
    for (const [uid] of near) check(by[uid] === 1, `${uid} within r 5.5 hit once`, by);
    check(!by['goblins#1'], 'a foe 7 u past the landing untouched', by);
    const states = near.map(([uid]) => enemy(uid).state);
    // (a knockdown staggers a foe with poise; the slimes, poise 0, take a hitstun)
    check(states.join() === 'stagger,hitstun,hitstun,stagger', 'knocked down: the goblin and the boar stagger', states);
    const moved = x0 - pc.player.position.x;
    check(moved > 1.8 && moved < 2.6, 'leapt to the goblin, landing short of it', moved);
    check(inv, 'invulnerable through the leap', inv);
    check(lift > 2 && pc._lift === 0 && pc.sprite.mesh.position.y === 0, 'lifted in the air, down at the landing', { lift, now: pc._lift });
    const gob = log.hits.find((h) => h.uid === 'goblins#0');
    const [lo, hi] = band(5, 2);
    check(gob && gob.d >= lo && gob.d <= hi, 'the goblin\'s hit in band', { d: gob?.d, lo, hi });
    c.stepUntil(idle, 300);
    c.step(200);
    const sw = sys().sword.info();
    check(pc.hfx.count === 0 && pc._rings.every((r) => r.id < 0) && sw.blades === 0 && sw.lights.held === 0, 'the effects, rings, sword and light ran out',
      { fx: pc.hfx.count, rings: pc._rings.map((r) => r.id), sword: sw });
    // cut short before its i-frames: the glyph, its rune plates and the crouch star (all tagged
    // 'skyfall') fade at once, no sword falls, no light is held, the sprite is down
    pc.cooldowns.fill(0);
    c.setPlayer({ mp: 999 });
    c.press('skill3');
    c.stepUntil(() => pc.action === 'skill3' && pc.frame >= 2, 30);
    const glyph = pc.hfx.count;
    const tagged = pc.hfx.countTag('skyfall');
    pc.hurt({ damage: 1, kb: 0.5, kbDirX: 1, kbDirZ: 0, knockdown: false });
    c.step(14);
    const sw2 = sys().sword.info();
    check(glyph >= 2 && tagged === glyph && pc.action !== 'skill3' && pc.hfx.count === 0 && sw2.blades === 0 && sw2.lights.held === 0 && pc._lift === 0,
      'cut short: its glyph, plates and star gone, no sword, no light', { glyph, tagged, now: pc.hfx.count, action: pc.action, sword: sw2 });
    return { failures, hits: by, moved, lift };
  },

  /** Determinism (seeded, stepped): Tempest Edge, Dragonfang Wave and Skyfall Judgement run twice alike. */
  determinism() {
    const { failures, check } = checker('determinism');
    const once = () => JSON.stringify([tests.tempest(), tests.fang(), tests.skyfall()].map(({ failures: f, ...rest }) => rest));
    const a = once();
    const b = once();
    check(a === b, 'two runs, the same hits and numbers', { a, b });
    return { failures, same: a === b, length: a.length };
  },

  /**
   * Nothing is compiled or pooled mid-game: the programs and burst pools after every skill and the
   * combo equal those after the warm-up; the draw calls stay in budget at each skill's peak.
   */
  programs() {
    const { failures, check } = checker('programs');
    const r = G().engine.renderer;
    const programs0 = r.info.programs?.length ?? 0;
    const pools0 = G().game.particles.burstPools().length;
    const atLoad = sys().programsAtLoad;
    /** @type {Record<string, number>} */
    const draws = {};
    for (const name of /** @type {(keyof typeof STAGES)[]} */ (['combo', 'tempest', 'fang', 'skyfallAir', 'skyfall', 'skyfallAfter'])) {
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
};
