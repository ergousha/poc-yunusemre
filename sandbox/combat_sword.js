/**
 * The swordmaster's look in the campaign (src/game/combat/SwordmasterFx.js; Aldric of Vanquish the
 * Evil Dragon, `campaign.player.kit: 'swordmaster'`): his combo, Tempest Edge, Dragonfang Wave and
 * Skyfall Judgement cast on a held pack, with the checks that matter — the look is made where his
 * kit plays (`combat.system.sword`: the 3D swords, the FX batch's halo, his director), every program
 * it needs was compiled at load, each move's look ends (no sword, no quad, no light held or lit), at
 * most one move light and one spark of his are held at once and none is refused, a story scene
 * settles his effects out (lights dark at once, gone within 0.4 s of frames; the wave's quads veiled
 * and back after it; a slam after it without a crack left gold), the map only holds them, a sword
 * standing in front of a foe turns to a cut-out ghost (never over the foe it strikes), a death cuts
 * Tempest Edge's blades and light short, and a travel leaves nothing.
 *
 *   sandbox/combat.sword.json       "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1" --wait=0 --fps=0 --strict
 *   sandbox/combat.sword.none.json  "--query=level=cinderwatch-pass&autostart=1" --wait=3000 --fps=0 --strict (no look there;
 *                                   also --query=autostart=1, Emberfall: no combat at all; the check is inline
 *                                   in the script, so it runs with --dist too)
 *
 * Load `sandbox/vanquish_story.js` first (`window.VQ`) for the campaign scripts. Every function
 * resolves to a small JSON-able report; a failed check throws (a page error: the harness fails).
 */

const G = () => /** @type {any} */ (window).__game;
const SYS = () => G().game.combat;
const C = () => G().combat;
const tick = () => new Promise((r) => setTimeout(r, 0));

/** @param {string} msg */
function fail(msg) {
  const e = new Error(`[combat.sword] ${msg}`);
  setTimeout(() => { throw e; });
  throw e;
}
/** @param {unknown} ok @param {string} msg */
function check(ok, msg) {
  if (!ok) fail(msg);
}

/** Programs right after the warm-up (the combat's own count). */
let _atLoad = 0;
/** The combat VFX lights every game has (Game `vfxLights`). */
const VFX = 4;
/** Every VFX light asked for so far: a move's (`field`), a spark's (`minor`), given or refused. */
const _asks = { field: 0, fieldRefused: 0, minor: 0, minorRefused: 0 };
/** The action of each move and its key. */
const ACT = { tempest: 'skill1', fang: 'skill2', skyfall: 'skill3' };

/** Watch the VFX lights' asks (VfxLights.acquire wrapped; its own flag: party_ice.js may wrap it too). */
function watchAsks() {
  const vfx = G().game.vfxLights;
  check(!!vfx, 'no combat VFX lights (Game.vfxLights)');
  if (vfx.__swordWatch) return;
  vfx.__swordWatch = true;
  const acquire = vfx.acquire.bind(vfx);
  vfx.acquire = (/** @type {any} */ o) => {
    const l = acquire(o);
    const k = o?.minor ? 'minor' : 'field';
    _asks[k]++;
    if (!l) _asks[`${k}Refused`]++;
    return l;
  };
}

/** The THREE point lights in the scene (the lamps' and the VFX lights' groups). */
function scenePointLights() {
  let n = 0;
  G().engine.scene.traverse((/** @type {any} */ o) => { if (o.isPointLight) n++; });
  return n;
}

/** The VFX lights now; the count is the lamps + 4 and never changes. */
function lightsNow() {
  const g = G();
  const v = g.state().vfxLights ?? null;
  const lamps = g.state().pointLights;
  check(v && v.count === VFX, `combat VFX lights ${JSON.stringify(v)}, not ${VFX}`);
  check(scenePointLights() === lamps + VFX, `point lights in the scene ${scenePointLights()}, not ${lamps} + ${VFX}`);
  return { lamps, vfx: v };
}

/** The swordmaster's look now. */
export function look() {
  const sys = SYS();
  const pc = sys.pc;
  return {
    action: pc.action, frame: pc.frame, hfx: pc.hfx?.count ?? 0, quads: sys.quads.count, sword: sys.sword?.info() ?? null,
    halo: !!sys.quads.halo?.visible, programs: G().engine.renderer.info.programs.length, vfx: G().state().vfxLights ?? null,
  };
}

/**
 * After VQ.ready / VQ.skip: the look exists (stage, halo, the 3D swords' mesh, the player's
 * director), the programs and lights at load; manual stepping from here on.
 */
export async function setup() {
  const g = G();
  const sys = SYS();
  check(!!sys, 'no combat on this level');
  check(sys.pc.kit.id === 'swordmaster', `the player's kit is ${sys.pc.kit.id}, not the swordmaster's`);
  check(!!sys.sword, 'no swordmaster look (combat.system.sword) where the player\'s kit is his');
  check(!!sys.quads.halo, 'the FX batch has no halo here');
  check(sys.pc.look === sys.sword.directors[0], 'the player has no SwordmasterFx director');
  let mesh = null;
  g.engine.scene.traverse((/** @type {any} */ o) => { if (o.name === 'fx:spectralBlades') mesh = o; });
  check(!!mesh, 'no SpectralBlades mesh in the scene');
  _atLoad = sys.programsAtLoad;
  const lights = lightsNow();
  watchAsks();
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  g.engine.manualStep = true;
  g.game.ui.banner.hide();
  g.game.ui.hud.showHelp(false, { tab: false });
  // (the sky dragon's volleys would cross the stage: paused while these checks run)
  for (const d of sys.skyDragons) {
    if (d.__swordPaused) continue;
    d.__swordPaused = d.update;
    d.update = () => {};
    d._clearAll?.();
  }
  return { atLoad: _atLoad, now: g.engine.renderer.info.programs.length, lights, sword: sys.sword.info() };
}

/**
 * Run `frames` frames (1/60 s, each drawn); `each(i)` may return true to stop.
 * @param {number} frames
 * @param {(i: number) => boolean|void} [each]
 */
export async function run(frames, each) {
  const eng = G().engine;
  for (let i = 0; i < frames; i++) {
    eng.step(1 / 60);
    if (each && each(i) === true) return i + 1;
    if (i % 60 === 59) await tick();
  }
  return frames;
}

/** The pack held at `at`: foes round the player (HP high, AI frozen), everyone invulnerable, the companions aside. */
let _at = [63, 30];
/**
 * @param {{ at?: number[], foes?: number[][] }} [o] foes: offsets from the player ([dx, dz]; the nearest foes)
 */
export async function stage({ at = _at, foes = [[-3.4, 0], [-2.4, -2.0], [-2.6, 2.2], [3.0, -1.2], [2.4, 1.8], [0.4, 2.8]] } = {}) {
  const g = G();
  const c = C();
  const sys = SYS();
  _at = at;
  c.freezeAI(true);
  c.god(true);
  c.allyGod?.(true);
  c.aim(null);
  c.move(null);
  for (const m of sys.allies) g.party.rule(m.id, { attack: 'never', skills: 'never', heal: 'never', evade: 'off', retreat: 'never' });
  const pc = sys.pc;
  if (pc.action) pc._endAction();
  pc._clearHeroFx();
  pc.cooldowns.fill(0);
  c.setPlayer({ mp: 9999 });
  g.teleport(at[0], at[1]);
  sys.player.facing.set(-1, 0, 0);
  const pool = sys.enemies.filter((e) => e.alive && !e.boss && !e.isAdd)
    .sort((a, b) => Math.hypot(a.position.x - at[0], a.position.z - at[1]) - Math.hypot(b.position.x - at[0], b.position.z - at[1]));
  const used = pool.slice(0, foes.length);
  used.forEach((e, i) => {
    c.place(e.uid, at[0] + foes[i][0], at[1] + foes[i][1]);
    e.hpMax = e.hp = 50000;
  });
  for (const e of pool.slice(foes.length)) if (Math.hypot(e.position.x - at[0], e.position.z - at[1]) < 14) c.place(e.uid, at[0] + 18, at[1] - 14);
  sys.allies.forEach((m, i) => m.placeAt(at[0] - 8 - i * 1.2, at[1] - 4 + i * 1.4));
  await run(12);
  sys.player.facing.set(-1, 0, 0);
  return { foes: used.map((e) => e.uid), at };
}

/**
 * Cast a move ('combo': A1 → A3; else a skill) and run until its action ended plus `after`
 * frames, recording the look's peaks; then the move's look must have ended.
 * @param {'combo'|'tempest'|'fang'|'skyfall'} move
 * @param {number} [after]
 */
export async function cast(move, after = 90) {
  const c = C();
  const sys = SYS();
  const pc = sys.pc;
  const peak = { hfx: 0, quads: 0, blades: 0, mine: 0, drawCalls: 0 };
  const watch = () => {
    const s = sys.sword.info();
    peak.hfx = Math.max(peak.hfx, pc.hfx.count);
    peak.quads = Math.max(peak.quads, sys.quads.count);
    peak.blades = Math.max(peak.blades, s.blades);
    peak.mine = Math.max(peak.mine, s.lights.held);
    peak.drawCalls = Math.max(peak.drawCalls, G().state().drawCalls);
  };
  if (move === 'combo') {
    for (let k = 1; k <= 3; k++) {
      c.press('attack');
      await run(60, () => { watch(); return pc.action === 'attack' && pc.combo === k && pc.frame >= (k < 3 ? 14 : 38); });
    }
  } else {
    c.press(ACT[move]);
    let started = false;
    await run(240, () => { watch(); if (pc.action === ACT[move]) started = true; return started && pc.action !== ACT[move] && !pc._wave.alive; });
  }
  await run(after, () => { watch(); });
  const L = look();
  check(L.hfx === 0, `${move}: its quads did not end: ${JSON.stringify(L)}`);
  check(L.sword.blades === 0, `${move}: a 3D sword is left: ${JSON.stringify(L.sword)}`);
  check(L.sword.lights.held === 0, `${move}: a light of his is still held: ${JSON.stringify(L.sword.lights)}`);
  check(L.vfx.held === 0 && L.vfx.lit === 0, `${move}: VFX lights held / lit after it: ${JSON.stringify(L.vfx)}`);
  check(pc._rings.every((r) => r.id < 0), `${move}: Skyfall's ground rings did not end`);
  check(peak.mine <= 2, `${move}: ${peak.mine} lights of his held at once (one move light, one spark at most)`);
  return { move, peak, asks: { ..._asks } };
}

/** Fang, then Skyfall from the Fang's first free frame: the two looks chained (quads, lights). */
export async function chain() {
  const c = C();
  const sys = SYS();
  const pc = sys.pc;
  const peak = { hfx: 0, mine: 0, blades: 0 };
  c.press('skill2');
  await run(40, () => pc.action === 'skill2' && pc.frame >= 20);
  c.press('skill3');
  await run(200, () => {
    const s = sys.sword.info();
    peak.hfx = Math.max(peak.hfx, pc.hfx.count);
    peak.mine = Math.max(peak.mine, s.lights.held);
    peak.blades = Math.max(peak.blades, s.blades);
    return pc.action === null && s.blades === 0 && !pc._wave.alive && pc.hfx.count === 0;
  });
  await run(30);
  check(peak.hfx <= 32, `Fang → Skyfall: ${peak.hfx} quads at once (32 at most)`);
  check(peak.mine <= 2, `Fang → Skyfall: ${peak.mine} lights of his at once`);
  const L = look();
  check(L.sword.blades === 0 && L.sword.lights.held === 0 && L.hfx === 0, `Fang → Skyfall did not end: ${JSON.stringify(L)}`);
  return { peak, asks: { ..._asks } };
}

/**
 * Skyfall held at frame `frame` (`extra` frames on): the look's state.
 * @param {number} frame @param {number} [extra]
 */
export async function skyfallTo(frame, extra = 0) {
  const c = C();
  const pc = SYS().pc;
  c.press('skill3');
  await run(120, () => pc.action === 'skill3' && pc.frame >= frame);
  if (extra) await run(extra);
  return look();
}

/**
 * A story scene starts during Skyfall's hold (a run holding the player on a set-piece level: the
 * ambient step): his lights dark at once, every effect of his gone within 0.4 s of frames, nothing
 * frozen in the scene; after it the move runs on to its end with no ornament coming back.
 */
export async function settle() {
  const sys = SYS();
  const before = await skyfallTo(36);
  check(before.sword.blades > 0 && before.sword.lights.held > 0, `no sword or light standing before the scene: ${JSON.stringify(before.sword)}`);
  const done = G().story.run(['wait 1.2']);
  let amb = false;
  await run(2, () => { amb = amb || !!sys.ambientFrame; });
  const a = look();
  check(amb, 'the scene ran no ambient step (a set-piece level: it should)');
  check(a.sword.look.settling, `the look did not settle: ${JSON.stringify(a.sword.look)}`);
  check(a.sword.lights.held === 0 && a.vfx.lit === 0, `lights lit in the scene: ${JSON.stringify({ mine: a.sword.lights, vfx: a.vfx })}`);
  await run(24);
  const b = look();
  check(b.hfx === 0 && b.sword.blades === 0, `effects left 0.4 s into the scene: ${JSON.stringify(b)}`);
  // the scene ends (a 1.2 s wait), the fight runs on: the move to its end, nothing of it back
  await run(120, () => !G().story.info().running);
  await done;
  await run(60);
  const c = look();
  check(c.action !== 'skill3' && c.hfx === 0 && c.sword.blades === 0 && c.sword.lights.held === 0, `after the scene: ${JSON.stringify(c)}`);
  return { before: before.sword.look, inScene: a.sword.look, gone: { hfx: b.hfx, blades: b.sword.blades }, after: c.sword.look };
}

/**
 * The map opened while Skyfall's sword falls: the look holds (the sword where it was, its light dark
 * but still his), then runs on when the map closes — the slam, the hold, the end.
 */
export async function mapHold() {
  const sys = SYS();
  const pc = sys.pc;
  await skyfallTo(20);
  const S = pc.look._sky;
  const y0 = S.py;
  G().map(true);
  await run(30);
  const a = look();
  check(a.sword.blades > 0 && Math.abs(S.py - y0) < 1e-6, `the sword did not hold under the map: ${JSON.stringify({ y0, y: S.py, blades: a.sword.blades })}`);
  check(a.sword.lights.held === 1 && a.vfx.lit === 0, `the light under the map: ${JSON.stringify({ mine: a.sword.lights, vfx: a.vfx })}`);
  G().map(false);
  await run(2);
  const b = look();
  check(b.vfx.lit >= 1, `the light did not come back with the fight: ${JSON.stringify(b.vfx)}`);
  let landed = false;
  await run(120, () => { landed = landed || S.landed; return pc.action === null; });
  check(landed, 'Skyfall did not land after the map');
  // (the crack lives 1.6 s from the slam)
  await run(90);
  const c = look();
  check(c.hfx === 0 && c.sword.blades === 0 && c.sword.lights.held === 0 && c.vfx.held === 0, `after the map's Skyfall: ${JSON.stringify(c)}`);
  return { underMap: a.sword.look, back: b.vfx, end: c.sword };
}

/**
 * A foe stands behind the falling sword (as the camera sees it): the sword turns to a cut-out
 * ghost (`screened`, its share cut out rising to 0.45); the foe moved away, it is solid again.
 */
export async function screen() {
  const sys = SYS();
  const pc = sys.pc;
  const c = C();
  await skyfallTo(16);
  const S = pc.look._sky;
  const vx = sys.fx.viewX;
  const vz = sys.fx.viewZ;
  const e = sys.enemies.find((q) => q.alive && !q.boss && Math.hypot(q.position.x - S.sx, q.position.z - S.sz) < 12);
  check(!!e, 'no foe to stand behind the sword');
  const home = { x: e.position.x, z: e.position.z };
  c.place(e.uid, S.sx + vx * 1.6, S.sz + vz * 1.6);
  await run(8);
  const a = look().sword.look;
  check(a.screened && a.ghost > 0.3, `the sword did not ghost over the foe behind it: ${JSON.stringify(a)}`);
  c.place(e.uid, home.x, home.z);
  // (it eases back on the combat clock: the slam's hit-stop holds it a moment)
  await run(30);
  const b = look().sword.look;
  check(!b.screened && b.ghost === 0, `the sword stayed a ghost with no foe behind it: ${JSON.stringify(b)}`);
  await run(120, () => pc.action === null);
  await run(40);
  return { behind: a, clear: b };
}

/**
 * Skyfall onto a lone foe (the soft target, struck at the landing point): the sword never turns to a
 * ghost over the foe it strikes (D-6: only a foe seen behind its upper part does). Stage a single
 * foe first (`stage({ foes: [[-3.4, 0]] })`).
 */
export async function screenStruck() {
  const sys = SYS();
  const pc = sys.pc;
  let worst = 0;
  let frames = 0;
  await skyfallTo(14);
  await run(60, () => {
    const s = sys.sword.info().look;
    if (s.screened) frames++;
    worst = Math.max(worst, s.ghost);
  });
  check(frames === 0 && worst === 0, `the sword ghosted over the foe it strikes: ${frames} frames, ghost ${worst}`);
  await run(120, () => pc.action === null);
  await run(40);
  return { screenedFrames: frames, ghost: worst };
}

/**
 * A story scene starts between Skyfall's crouch and its slam (T-02): the slam after the scene lands
 * without its ornaments — no crack left gold (ground cracks go dark within 0.45 s: the glowing ones
 * are the foes').
 */
export async function skyScene() {
  const sys = SYS();
  const pc = sys.pc;
  const d = pc.look;
  await skyfallTo(14);
  const done = G().story.run(['wait 0.5']);
  let amb = 0;
  await run(3, () => { if (sys.ambientFrame) amb++; });
  check(amb > 0 && d._settling, 'the scene ran no ambient step / no settle');
  await run(200, () => !G().story.info().running);
  await done;
  let impact = -1;
  let hot = null;
  let crackSeen = 0;
  await run(150, (i) => {
    if (impact < 0 && pc._rings.some((r) => r.id >= 0)) impact = i;
    const crack = d._get(d._sky.crack);
    if (!crack) return;
    crackSeen++;
    const t = crack.t;
    const m = Math.max(crack.cr0, crack.cg0, crack.cb0);
    if (t >= 0.45 && m > 0.3 && !hot) hot = { t: +t.toFixed(3), rgb: [crack.cr0, crack.cg0, crack.cb0].map((v) => +v.toFixed(3)) };
  });
  check(impact >= 0, 'Skyfall did not land after the scene');
  check(!hot, `the slam's crack still glows 0.45 s after the slam: ${JSON.stringify(hot)}`);
  await run(60, () => pc.action === null);
  await run(40);
  const L = look();
  check(L.hfx === 0 && L.sword.blades === 0 && L.sword.lights.held === 0, `after the scene's Skyfall: ${JSON.stringify(L)}`);
  return { ambientFrames: amb, impact, crackFrames: crackSeen };
}

/**
 * A story scene starts while the Dragonfang Wave flies (T-15): its quads veil out with the settle
 * (nothing frozen behind the speakers) and show again when the fight resumes, the wave hitting on.
 */
export async function waveScene() {
  const c = C();
  const sys = SYS();
  const pc = sys.pc;
  const hfx = pc.hfx;
  const waves = () => hfx._live.filter((/** @type {any} */ e) => e.kind === 'wave').length;
  c.press('skill2');
  await run(90, () => pc._wave.alive && waves() > 0);
  check(pc._wave.alive && waves() > 0, 'no wave flying');
  const done = G().story.run(['wait 0.6']);
  await run(20);
  const inScene = { veil: hfx._veil, waves: waves(), alive: pc._wave.alive, ambient: !!sys.ambientFrame };
  check(inScene.ambient, 'the scene ran no ambient step');
  check(inScene.veil === 0, `the wave's quads still show 0.33 s into the scene: veil ${inScene.veil}`);
  await run(120, () => !G().story.info().running);
  await done;
  await run(2);
  const after = { veil: hfx._veil, waves: waves(), alive: pc._wave.alive };
  check(after.veil === 1, `the wave's quads did not show again after the scene: veil ${after.veil}`);
  await run(240, () => pc.action === null && !pc._wave.alive);
  await run(60);
  const L = look();
  check(L.hfx === 0 && L.sword.lights.held === 0, `after the scene's wave: ${JSON.stringify(L)}`);
  return { inScene, after };
}

/**
 * Tempest Edge cut short by the player's death at its frame 20 (T-01): within 0.5 s its blades
 * have flown out and dissolved and its light is given back. Last in a run: the player stays dead.
 */
export async function tempestDeath() {
  const c = C();
  const sys = SYS();
  const pc = sys.pc;
  c.press('skill1');
  await run(120, () => pc.action === 'skill1' && pc.frame >= 20);
  const before = sys.sword.info();
  check(before.blades > 0 && before.lights.held > 0, `no blades or light up at Tempest's frame 20: ${JSON.stringify(before)}`);
  // (ignores god mode)
  c.damagePlayer(999999);
  await run(30);
  const a = sys.sword.info();
  const vfx = G().state().vfxLights;
  check(!pc.alive || pc.action !== 'skill1', `the player was not cut out of Tempest Edge: ${JSON.stringify({ alive: pc.alive, action: pc.action })}`);
  check(a.blades === 0 && a.lights.held === 0 && vfx.held === 0, `0.5 s after the death: ${JSON.stringify({ blades: a.blades, lights: a.lights, vfx })}`);
  return { before: { blades: before.blades, held: before.lights.held }, after: { blades: a.blades, held: a.lights.held, tempest: a.look.tempest, vfx } };
}

/**
 * A move held at `frame` for a screenshot (the camera at `dist`); `finish()` runs it out.
 * @param {'combo'|'tempest'|'fang'|'skyfall'} move @param {number} frame @param {number} [dist]
 */
export async function hold(move, frame, dist = 20) {
  const c = C();
  const pc = SYS().pc;
  const rig = G().game.rig;
  rig.distanceTarget = Math.max(rig.minDistance, dist);
  rig.snap();
  if (move === 'combo') {
    for (let k = 1; k <= 3; k++) {
      c.press('attack');
      await run(60, () => pc.action === 'attack' && pc.combo === k && pc.frame >= (k < 3 ? 14 : frame));
    }
  } else {
    c.press(ACT[move]);
    await run(120, () => pc.action === ACT[move] && pc.frame >= frame);
  }
  return look();
}

/** Run the move held by `hold` out (its look ended). */
export async function finish() {
  const pc = SYS().pc;
  await run(240, () => pc.action === null && !pc._wave.alive);
  await run(90);
  const L = look();
  check(L.hfx === 0 && L.sword.blades === 0 && L.sword.lights.held === 0, `the move held did not end: ${JSON.stringify(L)}`);
  return L.sword;
}

/** The programs now equal those right after the warm-up. */
export function programs() {
  const now = G().engine.renderer.info.programs.length;
  check(now === _atLoad, `programs: ${now} now, ${_atLoad} after the warm-up`);
  return { programsNow: now, programsAtLoad: _atLoad, asks: { ..._asks } };
}

/** No move light of his was ever refused. */
export function asks() {
  check(_asks.field > 0, `no move of his asked for a light: ${JSON.stringify(_asks)}`);
  check(_asks.fieldRefused === 0, `a move of his went unlit: ${JSON.stringify(_asks)}`);
  return { ..._asks };
}

/** Before a travel: a Skyfall standing (its sword, its light) and the engine on its own again. */
export async function upForTravel() {
  const a = await skyfallTo(40);
  check(a.sword.blades > 0 && a.sword.lights.held > 0, `no sword standing before the travel: ${JSON.stringify(a.sword)}`);
  const g = G();
  g.engine.manualStep = false;
  C().freezeAI(false);
  C().god(false);
  for (const d of SYS().skyDragons) if (d.__swordPaused) { d.update = d.__swordPaused; d.__swordPaused = null; }
  return a.sword;
}

/**
 * After a travel away from a level where his effects were up (the combat disposed): nothing of the
 * look is left — the new level's own empty swords only (a level with his kit has its own), no VFX
 * light held or lit, the point lights still the lamps + 4.
 */
export function gone() {
  const g = G();
  /** @type {any[]} */
  const meshes = [];
  g.engine.scene.traverse((/** @type {any} */ o) => { if (o.name === 'fx:spectralBlades') meshes.push(o); });
  const sys = g.game.combat;
  const own = sys?.sword ? 1 : 0;
  check(meshes.length === own, `SpectralBlades meshes in the scene: ${meshes.length} (the level's own: ${own})`);
  check(meshes.every((o) => !o.visible), 'a 3D sword still shows after the travel');
  const lights = lightsNow();
  check(lights.vfx.held === 0 && lights.vfx.lit === 0, `VFX lights held / lit after the travel: ${JSON.stringify(lights.vfx)}`);
  check(!sys?.sword || (sys.sword.info().blades === 0 && sys.sword.info().lights.held === 0), 'the new level\'s look starts with something up');
  return { meshes: meshes.length, lights, combat: !!sys, sword: sys?.sword?.info() ?? null };
}

/** Back to real-time stepping, the AI and the rules as they were. */
export function release() {
  const g = G();
  g.engine.manualStep = false;
  C().freezeAI(false);
  C().god(false);
  C().allyGod?.(false);
  for (const d of SYS()?.skyDragons ?? []) if (d.__swordPaused) { d.update = d.__swordPaused; d.__swordPaused = null; }
  return true;
}
