/**
 * The ice mage's look in the campaign (src/game/party/IceSpellFx.js; Lyra of Vanquish the Evil
 * Dragon): her Frost Lance, Blizzard and Glacial Tomb cast on a wave of the Wyrmspine (or beside
 * Vorthrax in the lair), held at their moments for screenshots, with the checks that matter —
 * the look is made only where an ice mage can fight (`combat.system.ice`), every program it needs
 * was compiled at load, the point lights stay 12 lamps + 4 combat VFX lights (VfxLights.js: every
 * game has them, on every level; the lamps are never touched, every spell of hers is lit), the
 * look's crystals, frost, lights and gust are gone after the spells and after a travel.
 *
 *   sandbox/party.ice.json       "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&story=wyrmspine" --wait=0 --fps=0 --strict
 *   sandbox/party.ice.lair.json  "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&story=lair" --wait=0 --fps=0 --strict
 *   sandbox/party.ice.none.json  "--query=level=cinderwatch-pass&autostart=1" --wait=3000 --fps=0 --strict (no look there;
 *                                also --query=autostart=1, Emberfall: the 4 VFX lights parked, no ice stage)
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
  const e = new Error(`[party.ice] ${msg}`);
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
/**
 * Every VFX light asked for so far (`VfxLights.acquire`): a spell's (`field`), a lance's spark
 * (`minor`) — given, or refused (none free: a spell's never may be).
 */
const _asks = { field: 0, fieldRefused: 0, minor: 0, minorRefused: 0 };

/** The THREE point lights in the scene (the lamps' and the VFX lights' groups). */
function scenePointLights() {
  let n = 0;
  G().engine.scene.traverse((/** @type {any} */ o) => { if (o.isPointLight) n++; });
  return n;
}

/**
 * The combat VFX lights now: their count, held, lit (`state().vfxLights`), the scene's point lights
 * (the THREE lights: lamps + VFX) — the checks that the count is `lamps` + 4 and never changes.
 * @param {number} [lamps] the lamps expected (the campaign's fixed pool: 12)
 */
function lightsNow(lamps = LAMPS) {
  const g = G();
  const v = g.state().vfxLights ?? null;
  const scene = scenePointLights();
  check(g.state().pointLights === lamps, `lamp lights ${g.state().pointLights}, not ${lamps}`);
  check(v && v.count === VFX, `combat VFX lights ${JSON.stringify(v)}, not ${VFX}`);
  check(scene === lamps + VFX, `point lights in the scene ${scene}, not ${lamps} + ${VFX}`);
  check(g.game.vfxLights?.group.children.length === VFX, 'the VFX lights are not in their own group');
  return { lamps: g.state().pointLights, vfx: v, scene };
}

/**
 * Watch the VFX lights: each ask counted (given / refused); the lamps' pool lends nothing (it has
 * no lending at all).
 */
function watchAsks() {
  const vfx = G().game.vfxLights;
  check(!!vfx, 'no combat VFX lights (Game.vfxLights)');
  const pool = G().game.world?.lightPool;
  check(!pool || (!('lend' in pool) && !('spellLight' in pool)), 'the lamps\' pool still lends lights');
  if (vfx.__iceWatch) return;
  vfx.__iceWatch = true;
  const acquire = vfx.acquire.bind(vfx);
  vfx.acquire = (/** @type {any} */ o) => {
    const l = acquire(o);
    const k = o?.minor ? 'minor' : 'field';
    _asks[k]++;
    if (!l) _asks[`${k}Refused`]++;
    return l;
  };
}
/** The lamps' handles and descriptors at the start (never touched by a spell). @type {{ h: any, desc: any }[]} */
let _lamps = [];

/** Lyra's fight. */
function lyra() {
  const a = SYS()?.allies.find((m) => m.cls === 'icemage');
  check(!!a, 'no ice mage fights here');
  return a;
}

/** Her look's state now (`heroInfo().ice`) and the stage's. */
export function look() {
  const a = lyra();
  return { hero: a.heroInfo().ice, stage: SYS().ice.info(), quads: SYS().quads.count, halo: !!SYS().quads.halo?.visible, programs: G().engine.renderer.info.programs.length, pointLights: G().state().pointLights, vfxLights: G().state().vfxLights ?? null };
}

/**
 * After VQ.ready / VQ.skip: the look exists (stage, halo, Lyra's director), the programs and the
 * point lights at load; manual stepping from here on.
 */
export async function setup() {
  const g = G();
  const sys = SYS();
  check(!!sys, 'no combat on this level');
  check(!!sys.ice, 'no ice look (combat.system.ice) on a level where Lyra fights');
  check(!!sys.quads.halo, 'the FX batch has no halo here');
  const a = lyra();
  check(!!a._ice, 'Lyra has no IceSpellFx');
  _atLoad = sys.programsAtLoad;
  const lights = lightsNow();
  _lamps = (g.game.world?.lightPool?.handles ?? []).map((h) => ({ h, desc: h.desc }));
  watchAsks();
  g.engine.manualStep = true;
  g.game.ui.banner.hide();
  g.game.ui.hud.showHelp(false, { tab: false });
  return { atLoad: _atLoad, now: g.engine.renderer.info.programs.length, lights, stage: sys.ice.info() };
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

/**
 * Bring a wave of the Wyrmspine (VQ.wave walks its trigger), keep one of its groups (`group`, an
 * index into VQ.WAVES[n]; the others killed) and hold it: the foes' AI frozen, god modes, the
 * heroes holding back; the player `d` u south of the pack, Lyra beside.
 * @param {number} n
 * @param {{ d?: number, group?: number }} [o]
 */
export async function stage(n, { d = 6, group = 1 } = {}) {
  const g = G();
  g.engine.manualStep = false;
  const w = await VQ().wave(n);
  // (one pack left, in one place: the wave's other groups killed)
  const ids = VQ().WAVES[n];
  const keep = ids[Math.min(group, ids.length - 1)];
  await VQ().killGroups(ids.filter((id) => id !== keep));
  g.engine.manualStep = true;
  return hold(VQ().foesOf([keep]), { d, wave: w });
}

/**
 * Hold the fight around `foes`: AI frozen, everyone invulnerable, the heroes' rules 'never'; the
 * player `d` u south of their middle, Lyra to the player's right.
 * @param {any[]} foes
 * @param {{ d?: number, wave?: unknown }} [o]
 */
export async function hold(foes, { d = 6, wave = null } = {}) {
  const g = G();
  const c = g.combat;
  const sys = SYS();
  check(foes.length > 0, 'no foes to cast on');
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
  g.teleport(x, z + d);
  // (for the screenshots: the camera nearer, the villagers' barks out of the way)
  const rig = g.game.rig;
  rig.distanceTarget = Math.max(rig.minDistance, 15);
  rig.snap();
  if (!document.getElementById('party-ice-css')) {
    const st = document.createElement('style');
    st.id = 'party-ice-css';
    st.textContent = '.lu-emote { display: none !important; }';
    document.head.append(st);
  }
  await run(2);
  const P = sys.player.position;
  const a = lyra();
  a.placeAt(P.x + 1.4, P.z - 0.6);
  for (const m of sys.allies) if (m !== a) m.placeAt(P.x - 1.6 - (m.cls === 'greatshield' ? 0.8 : 0), P.z + 0.8);
  await run(30);
  g.game.ui.banner.hide();
  return { foes: foes.length, at: [+x.toFixed(1), +z.toFixed(1)], wave };
}

/**
 * Lyra casts a move on the foe nearest the middle of `foes` (her MP topped up, her cooldowns
 * cleared), then `frames` frames run; the look's state after.
 * @param {'basic'|'skill'|'skill2'} which basic: Frost Lance; skill: Blizzard; skill2: Glacial Tomb
 * @param {number} frames
 * @param {any[]} [foes] (default: every living foe within 12 u of her)
 */
export async function cast(which, frames, foes) {
  const sys = SYS();
  const a = lyra();
  const list = (foes ?? sys.enemies.filter((e) => e.alive && Math.hypot(e.position.x - a.position.x, e.position.z - a.position.z) < 12)).filter((e) => e.alive);
  check(list.length > 0, `${which}: no foe near Lyra`);
  let x = 0;
  let z = 0;
  for (const e of list) {
    x += e.position.x;
    z += e.position.z;
  }
  x /= list.length;
  z /= list.length;
  const t = list.reduce((b, e) => (Math.hypot(e.position.x - x, e.position.z - z) < Math.hypot(b.position.x - x, b.position.z - z) ? e : b));
  a.mp = a.mpMax;
  a.skillCd = a.skill2Cd = a.gapCd = a.atkCd = 0;
  if (which === 'basic') a._startShot(t);
  else a._startHeroSkill(t, which);
  G().game.ui.banner.hide();
  await run(frames);
  return { which, move: a.move, frames, ...look() };
}

/** Run on `frames` more frames; the look's state. @param {number} frames */
export async function more(frames) {
  await run(frames);
  return look();
}

/**
 * After the spells: let everything end, then the checks — her look emptied (no crystal, frost
 * patch, held light, shell or gust), the point lights still 12 lamps + 4 VFX lights with none held,
 * the lamps' handles the pool's own (each on one of its descriptors or parked, never a VFX light),
 * the programs as at load, every spell of hers lit
 * (no spell's ask refused: `asks`).
 */
export async function settled() {
  // (the foes' clocks run again: the freezes end, the shells shatter)
  G().combat.freezeAI(false);
  await run(480);
  const L = look();
  const h = L.hero;
  check(h.fields.length === 0 && h.crystals === 0 && h.frost === 0 && h.shells === 0, `the look did not end: ${JSON.stringify(h)}`);
  check(h.lights.held === 0, `spell lights still held: ${JSON.stringify(h.lights)}`);
  check(L.stage.crystals === 0 && L.stage.frost === 0 && L.stage.gust === 0, `the stage did not end: ${JSON.stringify(L.stage)}`);
  const lights = lightsNow();
  check(lights.vfx.held === 0 && lights.vfx.lit === 0, `VFX lights still held / lit: ${JSON.stringify(lights.vfx)}`);
  const pool = G().game.world?.lightPool;
  // (the lamps' handles are the pool's own, each drawing a lamp of the level or parked — a pooled
  // level retargets them as the camera moves (stage() teleports), so not the descriptor of setup —,
  // and no VFX light is one of them)
  const vfxHandles = new Set((G().game.vfxLights?._slots ?? []).map((/** @type {any} */ s) => s.handle));
  const descs = new Set(pool?.descriptors ?? []);
  check(pool?.handles.length === _lamps.length && _lamps.every((l, i) => pool.handles[i] === l.h), 'the lamps\' handles changed');
  check(_lamps.every((l) => !vfxHandles.has(l.h) && l.h.tag !== 'vfx' && (l.h.desc === null || descs.has(l.h.desc))), 'a lamp light was moved off the lamps');
  check(_asks.field > 0, `no spell of hers asked for a light: ${JSON.stringify(_asks)}`);
  check(_asks.fieldRefused === 0, `a spell of hers went unlit: ${JSON.stringify(_asks)}`);
  return { ...L, ...programs(), lights, asks: { ..._asks } };
}

/** The programs now equal those right after the warm-up (the combat's count). */
export function programs() {
  const now = G().engine.renderer.info.programs.length;
  check(now === _atLoad, `programs: ${now} now, ${_atLoad} after the warm-up`);
  return { programsNow: now, programsAtLoad: _atLoad };
}

/** Back to real-time stepping, the AI and the rules as they were. */
export function release() {
  const g = G();
  g.engine.manualStep = false;
  g.combat.freezeAI(false);
  g.combat.god(false);
  g.combat.allyGod(false);
  return true;
}

/**
 * After a travel away from a level where her spells were up (the combat disposed): nothing of the
 * look is left — no crystal or frost mesh in the scene but the new level's own empty ones, no
 * VFX light held or lit, no gust, the point lights still 12 lamps + 4 VFX lights (the festival's
 * peaceful variant too).
 */
export function gone() {
  const g = G();
  const scene = g.engine.scene;
  /** @type {any[]} */
  const meshes = [];
  scene.traverse((o) => { if (o.name === 'fx:iceCrystals' || o.name === 'fx:groundFrost') meshes.push(o); });
  const sys = g.game.combat;
  const own = sys?.ice ? 2 : 0;
  check(meshes.length === own, `ice meshes in the scene: ${meshes.length} (the level's own: ${own})`);
  check(meshes.every((o) => !o.visible), 'an ice mesh still shows after the travel');
  const lights = lightsNow();
  check(lights.vfx.held === 0 && lights.vfx.lit === 0, `VFX lights still held / lit after the travel: ${JSON.stringify(lights.vfx)}`);
  check(g.game.world?.vfxLights === g.game.vfxLights, 'the new level\'s world does not hand out the game\'s VFX lights');
  const w = g.game.weather;
  check(w.gust === 0 && w._gust === 0, `the gust is still on: ${w.gust} / ${w._gust}`);
  return { meshes: meshes.length, lights, gust: w.gust, combat: !!sys, ice: !!sys?.ice };
}

/**
 * A level where no ice mage can fight (Cinderwatch Pass, Emberfall): no look at all (no stage, no
 * halo, no IceSpellFx chunk fetched); the 4 combat VFX lights are there all the same (every game
 * has them), parked: none held or lit, the scene's point lights the lamps' + 4.
 */
export function none() {
  const g = G();
  const sys = g.game.combat;
  const chunk = performance.getEntriesByType('resource').some((r) => /IceSpellFx|IceCrystals|GroundFrost/.test(r.name));
  check(!sys || sys.ice === null, 'an ice look was made on a level where no ice mage can fight');
  const lights = lightsNow(g.state().pointLights);
  check(lights.vfx.held === 0 && lights.vfx.lit === 0, `VFX lights held / lit where no effect asked: ${JSON.stringify(lights.vfx)}`);
  check(g.game.world?.vfxLights === g.game.vfxLights, 'the world does not hand out the game\'s VFX lights');
  check(!sys || !sys.quads.halo, 'the FX batch has a halo on a level where no ice mage can fight');
  check(!chunk, 'the ice look\'s modules were fetched');
  return { combat: !!sys, ice: sys?.ice ?? null, lights, programs: g.engine.renderer.info.programs.length, atLoad: sys?.programsAtLoad ?? null };
}
