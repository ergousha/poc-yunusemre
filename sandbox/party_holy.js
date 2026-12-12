/**
 * The cleric's look in the campaign (src/game/party/HolySpellFx.js; Sister Seraphine of Vanquish the
 * Evil Dragon): her Holy Bolt, Judgement, Sanctuary, Mend and the raise cast on a held pack of
 * Sunhallow (or a wave of the Wyrmspine, or beside Vorthrax in the lair), held at their moments for
 * screenshots, with the checks that matter — the look is made only where a cleric can fight
 * (`combat.system.holy`), every program it needs was compiled at load, the point lights stay 12
 * lamps + 4 combat VFX lights and she never holds more than one field light and one minor one (none
 * lower than 2 u over the ground, no spell of hers refused), the heroes' highlights she writes are
 * gone in a scene, after a reset, a rest, a death and a travel, and her look ends by itself in every
 * edge case (a Mend that fizzles or turns to another, a raise that fails, a cast staggered, her fall
 * during Sanctuary, a scene during Judgement — her effects settle out and the spells still up come
 * back after it —, the map during Judgement — her look only holds —, a warded member leaving, a
 * travel during Sanctuary, the death reset).
 *
 *   sandbox/party.holy.json       "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1" --wait=0 --fps=0 --strict
 *   sandbox/party.holy.lair.json  "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&story=lair" --wait=0 --fps=0 --strict
 *   sandbox/party.holy.none.json  "--query=level=cinderwatch-pass&autostart=1" --wait=3000 --fps=0 --strict (no look there;
 *                                 also --query=autostart=1, Emberfall; self-contained, so it runs on --dist too, where
 *                                 the "not fetched" check is sure: the dev server's modules overflow the resource timing buffer)
 *
 * Load `sandbox/vanquish_story.js` first (`window.VQ`) for the campaign scripts. Every function
 * resolves to a small JSON-able report; a failed check throws (a page error: the harness fails).
 */

const G = () => /** @type {any} */ (window).__game;
const SYS = () => G().game.combat;
const VQ = () => /** @type {any} */ (window).VQ;
const tick = () => new Promise((r) => setTimeout(r, 0));

/** @param {string} msg */
function fail(msg) {
  const e = new Error(`[party.holy] ${msg}`);
  setTimeout(() => { throw e; });
  throw e;
}
/** @param {unknown} ok @param {string} msg */
function check(ok, msg) {
  if (!ok) fail(msg);
}

/** Programs right after the warm-up (the combat's own count). */
let _atLoad = 0;
/** The combat VFX lights every game has (Game `vfxLights`, VFX_LIGHT_COUNT). */
const VFX = 4;
/** The lamps' point lights there (the campaign's fixed pool). */
const LAMPS = 12;
/** Every VFX light asked for while watched: a spell's (`field`), a spark's (`minor`) — given or refused. */
const _asks = { field: 0, fieldRefused: 0, minor: 0, minorRefused: 0 };
/** The most VFX lights hers at once (held), the most of the batch's quads hers / in all, seen by `run`. */
const _peak = { held: 0, fieldHeld: 0, minorHeld: 0, quads: 0, batch: 0, decorSkipped: 0 };
/** The spot she casts at (the held group's middle). */
const _at = { x: 0, z: 0 };

/** The THREE point lights in the scene. */
function scenePointLights() {
  let n = 0;
  G().engine.scene.traverse((/** @type {any} */ o) => { if (o.isPointLight) n++; });
  return n;
}

/** The point lights now: lamps + 4 VFX lights, never changing. @param {number} [lamps] */
function lightsNow(lamps = LAMPS) {
  const g = G();
  const v = g.state().vfxLights ?? null;
  const scene = scenePointLights();
  check(g.state().pointLights === lamps, `lamp lights ${g.state().pointLights}, not ${lamps}`);
  check(v && v.count === VFX, `combat VFX lights ${JSON.stringify(v)}, not ${VFX}`);
  check(scene === lamps + VFX, `point lights in the scene ${scene}, not ${lamps} + ${VFX}`);
  return { lamps: g.state().pointLights, vfx: v, scene };
}

/** Count every VFX light ask (its own wrapper: the ice look's suite has another). */
function watchAsks() {
  const vfx = G().game.vfxLights;
  check(!!vfx, 'no combat VFX lights (Game.vfxLights)');
  if (vfx.__holyWatch) return;
  vfx.__holyWatch = true;
  const acquire = vfx.acquire.bind(vfx);
  vfx.acquire = (/** @type {any} */ o) => {
    const l = acquire(o);
    const k = o?.minor ? 'minor' : 'field';
    _asks[k]++;
    if (!l) _asks[`${k}Refused`]++;
    return l;
  };
}

/** Seraphine's fight. */
export function sera() {
  const a = SYS()?.allies.find((/** @type {any} */ m) => m.cls === 'cleric');
  check(!!a, 'no cleric fights here');
  return a;
}

/** The heroes' sprites (the player's, the members'). */
function heroSprites() {
  const sys = SYS();
  return [sys.player.sprite, ...sys.allies.map((/** @type {any} */ a) => a.member.sprite)].filter(Boolean);
}

/** The highlights on the heroes' sprites now (the strongest's alpha), and how many are lit. */
function highlights() {
  let n = 0;
  let max = 0;
  for (const s of heroSprites()) {
    const h = s.highlight;
    if (h[3] > 0) n++;
    max = Math.max(max, h[3]);
  }
  return { lit: n, max: +max.toFixed(3) };
}

/** Her look's state now (`heroInfo().holy`) and the stage's. */
export function look() {
  const g = G();
  const a = sera();
  const sys = SYS();
  return {
    hero: a.heroInfo().holy, stage: sys.holy?.info() ?? null, quads: sys.quads.count, programs: g.engine.renderer.info.programs.length,
    pointLights: g.state().pointLights, vfxLights: g.state().vfxLights ?? null, highlights: highlights(), glow: +(a.member.sprite?.glow?.[3] ?? 0).toFixed(2),
    move: a.move, frame: a.frame,
  };
}

/** After VQ.ready / VQ.skip: the look exists (stage, halo, her director), programs and lights at load; manual stepping. */
export async function setup() {
  const g = G();
  const sys = SYS();
  check(!!sys, 'no combat on this level');
  check(!!sys.holy, 'no holy look (combat.system.holy) on a level where Seraphine fights');
  check(!!sys.quads.halo, 'the FX batch has no halo here');
  const a = sera();
  check(!!a._holy && typeof a._holy.overlay === 'function', 'Seraphine has no HolySpellFx');
  check(sys.holy.directors.includes(a._holy), 'her director is not the stage\'s');
  _atLoad = sys.programsAtLoad;
  const lights = lightsNow();
  watchAsks();
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  g.engine.manualStep = true;
  g.game.ui.banner.hide();
  g.game.ui.hud.showHelp(false, { tab: false });
  if (!document.getElementById('party-holy-css')) {
    const st = document.createElement('style');
    st.id = 'party-holy-css';
    st.textContent = '.lu-emote { display: none !important; }';
    document.head.append(st);
  }
  return { atLoad: _atLoad, now: g.engine.renderer.info.programs.length, lights, stage: sys.holy.info(), halo: !!sys.quads.halo };
}

/** Her lights held now, by slot. */
function heldNow() {
  const h = sera()._holy;
  return { field: h?._field?.light?.held ? 1 : 0, minor: h?._minor?.light?.held ? 1 : 0 };
}

/**
 * Run `frames` frames (1/60 s, each drawn; the members pinned between their moves); `each(i)` may
 * return true to stop. Peaks of her lights and quads recorded.
 * @param {number} frames
 * @param {(i: number) => boolean|void} [each]
 */
export async function run(frames, each) {
  const eng = G().engine;
  const sys = SYS();
  for (let i = 0; i < frames; i++) {
    eng.step(1 / 60);
    keepPins();
    const h = heldNow();
    _peak.fieldHeld = Math.max(_peak.fieldHeld, h.field);
    _peak.minorHeld = Math.max(_peak.minorHeld, h.minor);
    _peak.held = Math.max(_peak.held, h.field + h.minor);
    _peak.quads = Math.max(_peak.quads, sera()._holy?.count ?? 0);
    _peak.batch = Math.max(_peak.batch, sys.quads.count);
    if (each && each(i) === true) return i + 1;
    if (i % 60 === 59) await tick();
  }
  return frames;
}

/** The members' spots kept between their moves (id → [x, z]). @type {Record<string, number[]>} */
const _pins = {};
function keepPins() {
  const sys = SYS();
  for (const m of sys.allies) {
    const p = _pins[m.id];
    if (!p || m.down || m.action !== null) continue;
    if (Math.hypot(m.position.x - p[0], m.position.z - p[1]) > 0.05) m.placeAt(p[0], p[1]);
  }
}

/**
 * Hold the fight around `foes`: AI frozen, everyone invulnerable, the heroes' rules 'never' (no
 * move but those cast here), the sky dragons gone; the player `d` u south of their middle,
 * Seraphine to the player's left, Lyra right, Brannoc behind; the camera at `zoom`.
 * @param {any[]} foes
 * @param {{ d?: number, zoom?: number, dx?: number }} [o]
 */
export async function hold(foes, { d = 5, zoom = 15, dx = 0 } = {}) {
  const g = G();
  const c = g.combat;
  const sys = SYS();
  check(foes.length > 0, 'no foes to cast on');
  for (const sd of sys.skyDragons ?? []) sd.applyPresence(false, true);
  sys.markers.object.visible = false;
  c.freezeAI(true);
  c.god(true);
  c.allyGod(true);
  c.setPlayer({ mp: 99999 });
  for (const m of sys.allies) g.party.rule(m.id, { attack: 'never', skills: 'never', heal: 'never', evade: 'off', retreat: 'never' });
  let x = 0;
  let z = 0;
  for (const e of foes) {
    x += e.position.x;
    z += e.position.z;
  }
  x /= foes.length;
  z /= foes.length;
  _at.x = x;
  _at.z = z;
  g.teleport(x + dx, z + d);
  cam(zoom);
  await run(2);
  const P = sys.player.position;
  const s = sera();
  for (const k of Object.keys(_pins)) delete _pins[k];
  for (const m of sys.allies) {
    const spot = m === s ? [P.x - 2.2, P.z - 0.2] : m.cls === 'icemage' ? [P.x + 2.2, P.z - 0.2] : [P.x + 1.2, P.z + 1.5];
    _pins[m.id] = spot;
    m.placeAt(spot[0], spot[1]);
  }
  await run(30);
  g.game.ui.banner.hide();
  return { foes: foes.length, at: [+x.toFixed(1), +z.toFixed(1)], time: g.state().time };
}

/** Hold a pack of Sunhallow (the others stay where they are). @param {string} id @param {{ d?: number, zoom?: number, dx?: number }} [o] */
export async function holdPack(id, o = {}) {
  const sys = SYS();
  return hold(sys.enemies.filter((/** @type {any} */ e) => e.alive && e.groupId === id), o);
}

/**
 * Bring a wave of the Wyrmspine (VQ.wave walks its trigger), keep one of its groups and hold it.
 * @param {number} n
 * @param {{ d?: number, group?: number, zoom?: number }} [o]
 */
export async function holdWave(n, { d = 5, group = 1, zoom = 15 } = {}) {
  const g = G();
  g.engine.manualStep = false;
  await VQ().wave(n);
  const ids = VQ().WAVES[n];
  const keep = ids[Math.min(group, ids.length - 1)];
  await VQ().killGroups(ids.filter((/** @type {string} */ id) => id !== keep));
  g.engine.manualStep = true;
  return hold(VQ().foesOf([keep]), { d, zoom });
}

/** The camera distance (0: the level's play distance), snapped. @param {number} dist */
export function cam(dist) {
  const g = G();
  const rig = g.game.rig;
  if (dist > 0 && dist < rig.minDistance) rig.minDistance = dist;
  rig.distanceTarget = dist > 0 ? dist : g.game.camera.distance;
  rig.snap();
  return +rig.distance.toFixed(2);
}

/**
 * Seraphine casts `which` (MP topped up, cooldowns cleared) at the held group, then `frames` frames.
 * Mend heals the player (its HP lowered first); the raise downs Brannoc first.
 * @param {'bolt'|'judgement'|'sanctuary'|'mend'|'revive'} which
 * @param {number} frames
 */
export async function cast(which, frames) {
  const g = G();
  const sys = SYS();
  const a = sera();
  const list = sys.enemies.filter((/** @type {any} */ e) => e.alive && Math.hypot(e.position.x - a.position.x, e.position.z - a.position.z) < 14);
  check(list.length > 0 || which === 'mend' || which === 'revive', `${which}: no foe near her`);
  let x = 0;
  let z = 0;
  for (const e of list) {
    x += e.position.x;
    z += e.position.z;
  }
  x /= Math.max(1, list.length);
  z /= Math.max(1, list.length);
  const t = list.length ? list.reduce((/** @type {any} */ b, /** @type {any} */ e) => (Math.hypot(e.position.x - x, e.position.z - z) < Math.hypot(b.position.x - x, b.position.z - z) ? e : b)) : null;
  a.mp = a.mpMax;
  a.skillCd = a.skill2Cd = a.gapCd = a.atkCd = a.healCd = a.reviveCd = 0;
  const P = sys.player.position;
  if (which === 'bolt') a._startShot(t);
  else if (which === 'judgement') a._startHeroSkill(t, 'skill');
  else if (which === 'sanctuary') {
    a._spellAt.x = (P.x + x) / 2;
    a._spellAt.z = (P.z + z) / 2;
    a._startHeroSkill(null, 'skill2');
  } else if (which === 'mend') {
    g.combat.setPlayer({ hp: 60 });
    a._healWho = 'player';
    a._startMend();
  } else if (which === 'revive') {
    const down = brannoc();
    await downMember(down);
    a.placeAt(down.position.x - 1.2, down.position.z + 0.2);
    a._startRevive(down);
  } else fail(`unknown move ${which}`);
  g.game.ui.banner.hide();
  await run(frames);
  return { which, ...look() };
}

/** Brannoc's fight (the one the raise lifts). */
function brannoc() {
  const a = sera();
  const sys = SYS();
  return sys.allies.find((/** @type {any} */ m) => m.cls === 'greatshield') ?? sys.allies.find((/** @type {any} */ m) => m !== a);
}

/** Down a member (its god mode off for the blow). @param {any} m */
async function downMember(m) {
  const c = G().combat;
  c.allyGod(false);
  m.hurtFlat(m.hp + 1);
  c.allyGod(true);
  await run(2);
  check(m.down, 'the member did not go down');
}

/** Run on `frames` more frames; the look's state. @param {number} frames */
export async function more(frames) {
  await run(frames);
  return look();
}

/** Step until her running move's action frame reaches `f` (or it ends). @param {number} f */
export async function untilFrame(f, max = 400) {
  const a = sera();
  await run(max, () => a.action === null || a.frame >= f);
  return { frame: a.frame, ...look() };
}

/** Step until her first field's time reaches `t` s. @param {number} t */
export async function untilField(t, max = 600) {
  const a = sera();
  await run(max, () => {
    const fl = a._fields.find((/** @type {any} */ q) => q.on);
    return !!fl && fl.t >= t - 1e-6;
  });
  const fl = a._fields.find((/** @type {any} */ q) => q.on);
  return { fieldT: fl ? +fl.t.toFixed(3) : null, ...look() };
}

/** Step until her bolt is gone (its impact or its end), then `after` frames more. @param {number} [after] */
export async function untilImpact(after = 0, max = 200) {
  const a = sera();
  let launched = false;
  await run(max, () => {
    const on = a._missiles.some((/** @type {any} */ m) => m.on);
    if (on) launched = true;
    return launched && !on;
  });
  check(launched, 'no bolt left her staff');
  if (after) await run(after);
  return look();
}

/** Set the hour (the lighting snaps) and let it settle. @param {number} h */
export async function hour(h) {
  G().setTime(h);
  await run(60);
  return { time: G().state().time, night: G().state().night };
}

/** The peaks seen so far (her lights held at once, her quads, the batch's). */
export function peaks() {
  return { ..._peak, asks: { ..._asks } };
}

// ------------------------------------------------------------------------------------------------
// The checks
// ------------------------------------------------------------------------------------------------

/**
 * Lights and look while a spell of hers is up: at most one field and one minor light of hers,
 * none lower than 2 u, every one of the game's 4 accounted for.
 * @param {string} [tag]
 */
export function lightsOk(tag = '') {
  const L = look();
  const l = L.hero.lights;
  check(l.held <= 2, `${tag}: she holds ${l.held} lights`);
  check(_peak.fieldHeld <= 1 && _peak.minorHeld <= 1, `${tag}: more than 1 field / 1 minor light: ${JSON.stringify(_peak)}`);
  check(l.lowest === null || l.lowest >= 2 - 1e-6, `${tag}: a light of hers ${l.lowest} u over the ground`);
  check(l.fieldRefused === 0, `${tag}: a spell of hers was refused a light: ${JSON.stringify(l)}`);
  lightsNow();
  return { tag, lights: l, peak: { ..._peak } };
}

/**
 * After the spells: let everything end (the ward's 6 s included), then the checks — her look
 * emptied (no quad, field, bolt, mote, ward, tether, raise), no VFX light held or lit, her glow and
 * every hero's highlight at 0, the point lights 12 + 4, the programs as at load, every spell of hers
 * lit (no field ask refused), at most 1 field + 1 minor light of hers at once, none below 2 u.
 * @param {number} [frames]
 */
export async function settled(frames = 420) {
  await run(frames);
  const L = look();
  const h = L.hero;
  check(h.effects === 0 && h.fields.length === 0 && h.bolts === 0 && h.motes === 0 && h.wards === 0 && h.tether === 0 && h.raise === null && !h.star,
    `the look did not end: ${JSON.stringify(h)}`);
  check(h.lights.held === 0 && h.lights.lit === 0, `her lights still held / lit: ${JSON.stringify(h.lights)}`);
  check(h.glow === 0 && L.glow === 0, `her sun still glows: ${h.glow} / ${L.glow}`);
  check(L.highlights.lit === 0, `a hero's highlight is still on: ${JSON.stringify(L.highlights)}`);
  check(L.stage.highlights === 0, `the stage still holds highlights: ${JSON.stringify(L.stage)}`);
  const lights = lightsNow();
  check(lights.vfx.held === 0 && lights.vfx.lit === 0, `VFX lights still held / lit: ${JSON.stringify(lights.vfx)}`);
  check(_asks.fieldRefused === 0, `a spell's light was refused: ${JSON.stringify(_asks)}`);
  check(_peak.fieldHeld <= 1 && _peak.minorHeld <= 1, `more than 1 field / 1 minor light of hers at once: ${JSON.stringify(_peak)}`);
  check(h.lights.lowest === null || h.lights.lowest >= 2 - 1e-6, `a light of hers ${h.lights.lowest} u over the ground`);
  check(_peak.quads <= 70, `her quads peaked at ${_peak.quads} (> 70)`);
  return { ...L, ...programs(), lights, asks: { ..._asks }, peak: { ..._peak } };
}

/** The programs now equal those right after the warm-up. */
export function programs() {
  const now = G().engine.renderer.info.programs.length;
  check(now === _atLoad, `programs: ${now} now, ${_atLoad} after the warm-up`);
  return { programsNow: now, programsAtLoad: _atLoad };
}

/** Back to real-time stepping, the AI and the god modes off. */
export function release() {
  const g = G();
  g.engine.manualStep = false;
  g.combat.freezeAI(false);
  g.combat.god(false);
  g.combat.allyGod(false);
  return true;
}

// ------------------------------------------------------------------------------------------------
// The edge cases (each ends with `settled()` in the suite)
// ------------------------------------------------------------------------------------------------

/**
 * Mend with nobody to heal: the player full when it lands (f18) — it fizzles (the MP back): the
 * tether rises off her sun, no column, no pulse, no light asked.
 */
export async function mendFizzle() {
  const g = G();
  const a = sera();
  const before = a._holy.info().lights.minor;
  await cast('mend', 10);
  check(look().hero.tether > 0, 'Mend: no tether star flying at f10');
  g.combat.setPlayer({ hp: 99999 });
  const r = await untilFrame(19);
  const L = look();
  check(a.move === null, `the fizzled Mend still runs: ${a.move}`);
  check(L.hero.tether === 0 && !L.hero.star, `the fizzled Mend left its tether / star: ${JSON.stringify(L.hero)}`);
  check(L.hero.lights.minor === before, 'the fizzled Mend asked for a light');
  check(L.highlights.lit === 0, `a hero pulses after a fizzled Mend: ${JSON.stringify(L.highlights)}`);
  return { fizzled: true, frame: r.frame, hero: L.hero };
}

/**
 * Mend turning to another at its frame: cast on the player, who is healed full just before f18 while
 * Lyra is hurt — it lands on Lyra (her heal rule wants it): the column and the pulse on her.
 */
export async function mendSwitch() {
  const g = G();
  const sys = SYS();
  const a = sera();
  const lyra = sys.allies.find((/** @type {any} */ m) => m.cls === 'icemage');
  check(!!lyra, 'no Lyra');
  g.party.rule(a.id, { heal: 'often' });
  await cast('mend', 16);
  g.combat.setPlayer({ hp: 99999 });
  g.combat.allyGod(false);
  lyra.hp = Math.max(1, Math.round(lyra.hpMax * 0.3));
  g.combat.allyGod(true);
  await untilFrame(19);
  const L = look();
  g.party.rule(a.id, { heal: 'never' });
  const lh = lyra.member.sprite.highlight;
  const ph = sys.player.sprite.highlight;
  check(lh[3] > 0.2 && lh[1] > lh[0], `Lyra wears no heal pulse: ${JSON.stringify(lh)}`);
  check(ph[3] === 0, `the player wears a heal pulse it did not get: ${JSON.stringify(ph)}`);
  check(L.hero.lights.held >= 1, `the Mend on Lyra is unlit: ${JSON.stringify(L.hero.lights)}`);
  return { lyra: lh.map((v) => +v.toFixed(2)), player: ph, hero: L.hero };
}

/** The raise fails: the fallen gets up before it lands (f50) — it burns out, its light goes, no warmth stays. */
export async function raiseFail() {
  const a = sera();
  const down = brannoc();
  await cast('revive', 40);
  const k = look();
  check(k.hero.raise === 'charge' && k.hero.lights.held >= 1, `the raise is not charging at f40: ${JSON.stringify(k.hero)}`);
  check(down.member.sprite.highlight[3] > 0.1, `the fallen does not warm: ${JSON.stringify(down.member.sprite.highlight)}`);
  // (it gets up by itself before the raise lands)
  down._getUp();
  await untilFrame(52);
  const L = look();
  check(L.hero.raise === 'out', `the failed raise is ${L.hero.raise}, not out`);
  await run(30);
  const M = look();
  check(M.hero.raise === null && M.hero.lights.held === 0, `the failed raise did not end: ${JSON.stringify(M.hero)}`);
  check(down.member.sprite.highlight[3] === 0, `the fallen still warms: ${JSON.stringify(down.member.sprite.highlight)}`);
  return { failed: true, hero: M.hero, mp: +a.mp.toFixed(1) };
}

/**
 * Staggered mid-cast: Judgement's wind-up broken at f10 (a shove), then the raise's at f30 — the
 * charge, the star, the glow and the raise's light end by themselves; no field opens.
 */
export async function staggered() {
  const a = sera();
  await cast('judgement', 10);
  check(look().hero.star && look().hero.glow > 0, 'no charge at Judgement\'s f10');
  a.shove(0.6, 1, 0);
  // (the glow falls off over its decay: τ 0.12 s from ≈ 0.8)
  await run(50);
  let L = look();
  check(!L.hero.star && L.hero.glow === 0 && L.hero.fields.length === 0 && L.hero.lights.held === 0, `the broken Judgement left: ${JSON.stringify(L.hero)}`);
  await run(30);
  const down = brannoc();
  await cast('revive', 30);
  check(look().hero.raise === 'charge', 'the raise is not charging');
  a.shove(0.6, -1, 0);
  await run(50);
  L = look();
  check(L.hero.raise === null && L.hero.lights.held === 0 && L.hero.glow === 0, `the broken raise left: ${JSON.stringify(L.hero)}`);
  check(down.member.sprite.highlight[3] === 0, `the fallen still warms after the broken raise: ${JSON.stringify(down.member.sprite.highlight)}`);
  // (Brannoc up again for what follows)
  if (down.down) down._getUp();
  await run(60);
  return { hero: L.hero };
}

/** Downed mid-Sanctuary: her glow out, the circle goes on (the heals are its own) and ends by itself. */
export async function downedMidSanctuary() {
  const a = sera();
  await cast('sanctuary', 26);
  await untilField(1.0);
  await downMember(a);
  await run(10);
  const L = look();
  check(L.hero.glow === 0 && !L.hero.star, `her sun glows while she is down: ${JSON.stringify(L.hero)}`);
  check(L.hero.fields.includes('sanctuary'), 'Sanctuary ended with her fall');
  await untilField(4.5);
  a._getUp();
  await run(60);
  return { hero: look().hero };
}

/**
 * A story scene during Judgement and Sanctuary (a run holding the player on a set-piece level: the
 * ambient step) settles her look out: her lights dark at once (still hers), her glow and every
 * highlight off; within 0.3 s of frames every one-shot effect of hers (the pillars, sigils, flares …)
 * is gone and her held ones (the circle's ring and glyph, the ward rings, the Judgement glyph) are
 * faded out; nothing starts. After the scene the fight runs on: the spells still up come back (the
 * lights, the circle), Judgement strikes on and ends lit.
 */
export async function sceneMidJudgement() {
  const g = G();
  const sys = SYS();
  await cast('sanctuary', 30);
  await cast('judgement', 18);
  await untilField(0.6);
  const before = look();
  check(before.hero.lights.lit >= 1, `Judgement unlit before the scene: ${JSON.stringify(before.hero.lights)}`);
  check(before.highlights.lit >= 1, 'no ward shimmer before the scene');
  check(before.hero.oneShots > 0, `no one-shot effect of hers before the scene: ${JSON.stringify(before.hero)}`);
  g.story.run(['wait 1.2']);
  let held = false;
  let amb = false;
  for (let i = 0; i < 30 && !held; i++) {
    await run(1);
    held = !!g.game.busy;
  }
  check(held, 'the scene never held the player');
  await run(2, () => { amb = amb || !!sys.ambientFrame; });
  const L = look();
  check(amb, 'the scene ran no ambient step (a set-piece level: it should)');
  check(L.hero.settling, `her look did not settle in the scene: ${JSON.stringify(L.hero)}`);
  check(L.hero.lights.lit === 0 && L.vfxLights.lit === 0, `lights lit in the scene: ${JSON.stringify({ hero: L.hero.lights, vfx: L.vfxLights })}`);
  check(L.glow === 0, `her sun glows in the scene: ${L.glow}`);
  check(L.highlights.lit === 0, `a highlight in the scene: ${JSON.stringify(L.highlights)}`);
  await run(16);
  const M = look();
  check(M.hero.oneShots === 0 && M.hero.show === 0, `her effects did not settle out within 0.3 s of the scene: ${JSON.stringify(M.hero)}`);
  check(M.hero.fields.includes('judgement') && M.hero.fields.includes('sanctuary'), `a spell of hers ended in the scene: ${JSON.stringify(M.hero.fields)}`);
  for (let i = 0; i < 180 && g.game.busy; i++) await run(1);
  check(!g.game.busy, 'the scene did not end');
  await run(20);
  const A = look();
  check(A.hero.show === 1 && !A.hero.settling, `her held effects did not come back after the scene: ${JSON.stringify(A.hero)}`);
  check(A.hero.lights.lit >= 1, `the lights did not come back after the scene: ${JSON.stringify(A.hero.lights)}`);
  check(A.hero.fields.includes('sanctuary'), 'Sanctuary did not come back after the scene');
  return { inScene: { lights: L.hero.lights, vfx: L.vfxLights, glow: L.glow, highlights: L.highlights }, settled: { oneShots: M.hero.oneShots, show: M.hero.show }, after: { show: A.hero.show, lights: A.hero.lights, fields: A.hero.fields } };
}

/**
 * The map opened during Judgement (not a story scene: no ambient step): her look only holds — her
 * lights dark but hers, her effects where they were (nothing faded or gone) —, and runs on when the
 * map closes.
 */
export async function mapHold() {
  const g = G();
  await cast('judgement', 18);
  await untilField(0.6);
  const before = look();
  g.map(true);
  await run(20);
  const L = look();
  check(L.hero.lights.lit === 0 && L.hero.lights.held >= 1, `her light under the map: ${JSON.stringify(L.hero.lights)}`);
  check(!L.hero.settling && L.hero.show === 1 && L.hero.oneShots === before.hero.oneShots, `her look did not hold under the map: ${JSON.stringify({ before: before.hero, now: L.hero })}`);
  g.map(false);
  await run(4);
  const A = look();
  check(A.hero.lights.lit >= 1, `the light did not come back after the map: ${JSON.stringify(A.hero.lights)}`);
  return { held: { oneShots: L.hero.oneShots, show: L.hero.show, lights: L.hero.lights }, after: A.hero.lights };
}

/**
 * A member leaves the party while warded (Sanctuary's 6 s): his ward ring and stars go with him at
 * once, no highlight of hers stays on his sprite.
 */
export async function leaveWarded() {
  const g = G();
  const sys = SYS();
  await cast('sanctuary', 30);
  const before = look();
  check(before.hero.wards >= 3, `no ward look before the leave: ${JSON.stringify(before.hero)}`);
  const b = brannoc();
  const sprite = b.member.sprite;
  g.party.leave(b.id);
  await run(4);
  const L = look();
  check(L.hero.wards === before.hero.wards - 1, `his ward look stayed after he left: ${before.hero.wards} → ${L.hero.wards}`);
  check(!sprite || sprite.highlight[3] === 0, `a highlight of hers stayed on his sprite: ${JSON.stringify(sprite?.highlight)}`);
  // (back in the party, holding back as the others)
  await g.party.join(b.id, { cls: 'greatshield' });
  g.party.rule(b.id, { attack: 'never', skills: 'never', heal: 'never', evade: 'off', retreat: 'never' });
  await run(30);
  return { wards: [before.hero.wards, L.hero.wards], rejoined: sys.allies.some((/** @type {any} */ m) => m.id === b.id) };
}

/** The death reset (`resetEncounter`, as a respawn or a rest): lights given back, the ward's look and the highlights gone, the spells on unlit. */
export async function deathReset() {
  const sys = SYS();
  await cast('sanctuary', 30);
  await cast('judgement', 18);
  await untilField(0.3);
  check(look().hero.lights.held === 2, `not both lights held before the reset: ${JSON.stringify(look().hero.lights)}`);
  sys.resetEncounter();
  await run(2);
  const L = look();
  check(L.hero.lights.held === 0 && L.vfxLights.held === 0, `lights held after the reset: ${JSON.stringify({ hero: L.hero.lights, vfx: L.vfxLights })}`);
  check(L.hero.wards === 0 && L.highlights.lit === 0, `the ward's look / highlights after the reset: ${JSON.stringify({ wards: L.hero.wards, hl: L.highlights })}`);
  const asked = L.hero.lights.acquired + L.hero.lights.refused;
  await run(150);
  const M = look();
  check(M.hero.lights.acquired + M.hero.lights.refused === asked, `a spell asked for a light again after the reset: ${JSON.stringify(M.hero.lights)}`);
  check(M.hero.lights.held === 0, 'a light held after the reset');
  return { after: L.hero, later: M.hero.lights };
}

// ------------------------------------------------------------------------------------------------
// After a travel; levels without the look
// ------------------------------------------------------------------------------------------------

/** Spells up before a travel (Sanctuary at its middle): returns the look then. */
export async function upForTravel() {
  await cast('sanctuary', 30);
  await untilField(1.0);
  const L = look();
  check(L.hero.fields.includes('sanctuary') && L.hero.lights.held >= 1 && L.highlights.lit >= 1, `no Sanctuary up before the travel: ${JSON.stringify(L)}`);
  release();
  return L;
}

/**
 * After a travel away from a level where her spells were up (the combat disposed): no VFX light
 * held or lit, no highlight on a hero, the point lights still 12 lamps + 4; the new level's stage
 * (if any) with nothing of the old.
 */
export function gone() {
  const g = G();
  const sys = g.game.combat;
  const lights = lightsNow();
  check(lights.vfx.held === 0 && lights.vfx.lit === 0, `VFX lights still held / lit after the travel: ${JSON.stringify(lights.vfx)}`);
  const sprites = [g.game.player?.sprite, ...(g.game.party?.members ?? []).map((/** @type {any} */ m) => m.sprite)].filter(Boolean);
  const lit = sprites.filter((/** @type {any} */ s) => (s.highlight?.[3] ?? 0) > 0).length;
  check(lit === 0, `${lit} hero highlight(s) left after the travel`);
  const glow = sprites.filter((/** @type {any} */ s) => (s.glow?.[3] ?? 0) > 0).length;
  check(glow === 0, `${glow} sprite glow(s) left after the travel`);
  const holy = sys?.holy ?? null;
  if (holy) {
    const i = holy.info();
    check(i.lights.held === 0 && i.highlights === 0, `the new stage holds the old look: ${JSON.stringify(i)}`);
  }
  return { combat: !!sys, holy: holy ? holy.info() : null, lights, sprites: sprites.length };
}
