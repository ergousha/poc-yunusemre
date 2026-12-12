/**
 * The greatshield's look in the campaign (src/game/party/EarthSpellFx.js; Brannoc of Vanquish the
 * Evil Dragon): his combo, the block, Bulwark and Earthshatter cast on a held pack (Sunhallow's
 * `pack_baker` on open ground, the Wyrmspine's wave 2, beside Vorthrax in the lair), held at their
 * moments for screenshots, with the checks that matter — the look is made only where a greatshield
 * can fight (`combat.system.earth`), every program it needs was compiled at load, the point lights
 * stay 12 lamps + 4 combat VFX lights (his skills hold one, re-targeted, his sparks a free one, none
 * refused), no stone spike stands inside a character's clearance, his lights are dark and the look
 * holds with the map open, a story scene settles his and Lyra's looks out (lights dark; quads,
 * spikes, dome, crystals and frost gone in 0.25 s; the ward rings and ice shells back after it), a
 * member leaving takes its ward ring along, and the look's spikes, dome, quads and lights are gone
 * after the moves and after a travel.
 *
 *   sandbox/party.earth.json       "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1" --wait=0 --fps=0 --strict
 *                                  (Sunhallow at noon and 21:00, a travel during a Bulwark, then `goto` the Wyrmspine at golden hour)
 *   sandbox/party.earth.lair.json  "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&story=lair" --wait=0 --fps=0 --strict
 *   sandbox/party.earth.none.json  "--query=level=cinderwatch-pass&autostart=1" --wait=3000 --fps=0 --strict (no look there;
 *                                  also --query=autostart=1, Emberfall; self-contained, so also --dist: in dev it
 *                                  fails if the resource-timing buffer is full, ≥ 250 entries)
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
  const e = new Error(`[party.earth] ${msg}`);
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
/** Every VFX light asked for so far: a skill's (`field`), a spark's (`minor`) — given, or refused. */
const _asks = { field: 0, fieldRefused: 0, minor: 0, minorRefused: 0 };
/** The held pack: its foes, its middle, Brannoc's spot. */
const _stage = { foes: /** @type {any[]} */ ([]), cx: 0, cz: 0, bx: 0, bz: 0 };
/** A pack's places round its middle (u: x, z). */
const FORMATION = [[-0.9, -0.3], [0.8, -0.5], [-0.2, 0.55], [0.3, -1.4], [1.5, 0.5], [-1.6, 0.6], [0, -2.2]];

/** The THREE point lights in the scene (the lamps' and the VFX lights' groups). */
function scenePointLights() {
  let n = 0;
  G().engine.scene.traverse((/** @type {any} */ o) => { if (o.isPointLight) n++; });
  return n;
}

/** The point lights now: lamps + 4 VFX lights, never another count. @param {number} [lamps] */
function lightsNow(lamps = LAMPS) {
  const g = G();
  const v = g.state().vfxLights ?? null;
  const scene = scenePointLights();
  check(g.state().pointLights === lamps, `lamp lights ${g.state().pointLights}, not ${lamps}`);
  check(v && v.count === VFX, `combat VFX lights ${JSON.stringify(v)}, not ${VFX}`);
  check(scene === lamps + VFX, `point lights in the scene ${scene}, not ${lamps} + ${VFX}`);
  return { lamps: g.state().pointLights, vfx: v, scene };
}

/** Count every VFX-light ask (given / refused). */
function watchAsks() {
  const vfx = G().game.vfxLights;
  check(!!vfx, 'no combat VFX lights (Game.vfxLights)');
  if (vfx.__earthWatch) return;
  vfx.__earthWatch = true;
  const acquire = vfx.acquire.bind(vfx);
  vfx.acquire = (/** @type {any} */ o) => {
    const l = acquire(o);
    const k = o?.minor ? 'minor' : 'field';
    _asks[k]++;
    if (!l) _asks[`${k}Refused`]++;
    return l;
  };
}

/** Brannoc's fight. */
export function brannoc() {
  const a = SYS()?.allies.find((m) => m.cls === 'greatshield');
  check(!!a, 'no greatshield fights here');
  return a;
}

/** His look's state now (`heroInfo().earth`) and the stage's. */
export function look() {
  const a = brannoc();
  return { hero: a.heroInfo().earth, quads: a.heroInfo().quads, stage: SYS().earth.info(), programs: G().engine.renderer.info.programs.length, vfxLights: G().state().vfxLights ?? null, drawCalls: G().state().drawCalls };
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
 * After VQ.ready / VQ.skip: the look exists (stage, halo, Brannoc's director), the programs and
 * the point lights at load; manual stepping from here on, the sky dragons' volleys stopped.
 */
export async function setup() {
  const g = G();
  const sys = SYS();
  check(!!sys, 'no combat on this level');
  check(!!sys.earth, 'no earth look (combat.system.earth) on a level where Brannoc fights');
  check(!!sys.quads.halo, 'the FX batch has no halo here');
  const a = brannoc();
  check(!!a._earth, 'Brannoc has no GreatshieldFx');
  _atLoad = sys.programsAtLoad;
  const lights = lightsNow();
  watchAsks();
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  g.engine.manualStep = true;
  g.game.ui.banner.hide();
  g.game.ui.hud.showHelp(false, { tab: false });
  if (!document.getElementById('party-earth-css')) {
    const st = document.createElement('style');
    st.id = 'party-earth-css';
    st.textContent = '.lu-emote { display: none !important; }';
    document.head.append(st);
  }
  for (const d of sys.skyDragons) d.volley = 0;
  return { atLoad: _atLoad, now: g.engine.renderer.info.programs.length, lights, stage: sys.earth.info() };
}

/**
 * Hold a pack: Sunhallow `group` (a pack id, moved to `at`) or the Wyrmspine's `wave` n (its
 * `group`-th group kept, the others killed, drawn together): AI frozen, god modes, the heroes'
 * rules 'never'; Brannoc `d` u south of its middle facing it, the player beside him, the camera at
 * `dist` (null: the game's), the hour `time` (null: as it is).
 * @param {{ group?: string|number, wave?: number, at?: number[]|null, d?: number, dist?: number|null, time?: number|null }} [o]
 */
export async function stage({ group = 'pack_baker', wave = 0, at = null, d = 2.2, dist = 15, time = null } = {}) {
  const g = G();
  const c = g.combat;
  let foes;
  if (wave) {
    g.engine.manualStep = false;
    await VQ().wave(wave);
    const ids = VQ().WAVES[wave];
    const keep = ids[Math.min(Number(group) || 0, ids.length - 1)];
    await VQ().killGroups(ids.filter((id) => id !== keep));
    g.engine.manualStep = true;
    foes = VQ().foesOf([keep]);
  } else foes = VQ().foesOf([group]);
  check(foes.length > 0, `no foes in ${group} / wave ${wave}`);
  const sys = SYS();
  for (const e of foes) c.wake(e.uid);
  c.freezeAI(true);
  c.god(true);
  c.allyGod(true);
  for (const m of sys.allies) g.party.rule(m.id, { attack: 'never', skills: 'never', heal: 'never', evade: 'off', retreat: 'never' });
  let x = 0;
  let z = 0;
  for (const e of foes) {
    x += e.position.x;
    z += e.position.z;
  }
  x /= foes.length;
  z /= foes.length;
  if (at) [x, z] = at;
  if (at || wave) foes.forEach((e, i) => {
    const k = FORMATION[i % FORMATION.length];
    c.place(e.uid, x + k[0], z + k[1]);
  });
  _stage.foes = foes;
  _stage.cx = x;
  _stage.cz = z;
  if (time !== null) g.setTime(time);
  const bx = x;
  const bz = z + d;
  g.teleport(bx - 2.4, bz + 0.5);
  const rig = g.game.rig;
  const dd = dist ?? rig.distanceTarget;
  if (dd < rig.minDistance) rig.minDistance = dd;
  rig.distanceTarget = dd;
  rig.snap();
  await run(2);
  const a = brannoc();
  _stage.bx = bx;
  _stage.bz = bz;
  a.placeAt(bx, bz);
  for (const m of sys.allies) if (m !== a) m.placeAt(bx - 2.4 + (m.cls === 'icemage' ? -3.4 : -1.4), bz + 0.5 + (m.cls === 'icemage' ? 0.2 : 1.9));
  a._face(x, z);
  for (const e of foes) {
    if (!e.alive) continue;
    if (e.state !== 'idle') e.setState('idle');
    e.anim?.('idle');
  }
  await run(60);
  g.game.ui.banner.hide();
  return { foes: foes.length, kinds: [...new Set(foes.map((e) => e.kind))], at: [+x.toFixed(1), +z.toFixed(1)], time: +g.state().time.toFixed(2) };
}

/** The foe nearest Brannoc among the held ones (alive). */
function nearest() {
  const p = brannoc().position;
  let best = null;
  let bd = Infinity;
  for (const e of _stage.foes) {
    if (!e.alive) continue;
    const d = Math.hypot(e.position.x - p.x, e.position.z - p.z);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

/** The Earthshatter field up now (or null). */
function quake() {
  return brannoc()._fields.find((/** @type {any} */ f) => f.on && f.kind === 'earthshatter') ?? null;
}

/**
 * Cast one of his moves on the foe nearest him (the held foes' HP refilled, his MP and cooldowns
 * cleared, him back on his spot), then step to `at`.
 * @param {'bash'|'mace'|'bulwark'|'earthshatter'} which
 * @param {{ frame?: number, fieldT?: number, extra?: number }} [at]
 */
export async function cast(which, at = {}) {
  const a = brannoc();
  for (const e of _stage.foes) if (e.alive) e.hp = e.hpMax;
  const t = nearest();
  check(!!t, 'no foe alive in the held pack');
  a.mp = a.mpMax;
  a.skillCd = a.skill2Cd = a.gapCd = a.atkCd = 0;
  a._endAction();
  a.placeAt(_stage.bx, _stage.bz);
  a._face(_stage.cx, _stage.cz);
  if (which === 'bash' || which === 'mace') a._startMelee(t, which === 'bash' ? 0 : 1);
  else a._startHeroSkill(t, which === 'bulwark' ? 'skill' : 'skill2');
  G().game.ui.banner.hide();
  return to(at);
}

/** Step to his move's frame / the slam field's age, then `extra` frames; the look's state. */
export async function to({ frame = -1, fieldT = -1, extra = 0 } = {}) {
  const a = brannoc();
  if (frame >= 0) await run(400, () => a.frame >= frame || a.action === null);
  // (the slam opens the field at its `at` frame: wait for it first)
  if (fieldT >= 0) await run(400, () => !!quake() || a.action === null);
  if (fieldT >= 0) await run(400, () => (quake()?.t ?? 99) >= fieldT);
  if (extra > 0) await run(extra);
  return { move: a.move, frame: a.frame, fieldT: quake() ? +quake().t.toFixed(3) : null, ...look() };
}

/** A blow from the pack's side without a knockdown (super armour holds: the block), then `extra` frames. */
export async function armor(extra = 1) {
  const a = brannoc();
  const p = a.position;
  let dx = p.x - _stage.cx;
  let dz = p.z - _stage.cz;
  const l = Math.hypot(dx, dz) || 1;
  const r = a.takeHit(0, 0.6, dx / l, dz / l, false);
  await run(extra);
  return { reaction: r, ...look() };
}

/** Run on `frames` more frames; the look's state. @param {number} frames */
export async function more(frames) {
  await run(frames);
  return look();
}

/**
 * Every standing spike clear of the characters (read now): none taller than a fifth of its height
 * with its foot inside a foe's, the player's or a member's edge (eased: a foe knocked onto one
 * takes it down within ≈ 0.15 s, so `lag` frames are allowed by a softer bound).
 * @param {number} [kMax] the largest height factor allowed inside a clearance
 */
export function spikesClear(kMax = 0.35) {
  const a = brannoc();
  const sys = SYS();
  /** @type {{ x: number, z: number, r: number, who: string }[]} */
  const chars = [];
  for (const e of sys.enemies) if (e.alive && e.sprite?.visible) chars.push({ x: e.position.x, z: e.position.z, r: e.radius, who: e.kind });
  chars.push({ x: sys.player.position.x, z: sys.player.position.z, r: sys.pc?.radius ?? 0.3, who: 'player' });
  for (const m of sys.allies) if (m.present) chars.push({ x: m.position.x, z: m.position.z, r: m.radius, who: m.id });
  let standing = 0;
  let minClear = Infinity;
  /** @type {string[]} */
  const inside = [];
  for (const Q of a._earth._quakes) {
    if (!Q.on) continue;
    for (const sp of Q.spikes) {
      if (sp.h < 0) continue;
      let d = Infinity;
      let who = '';
      for (const c of chars) {
        const dc = Math.hypot(c.x - sp.x, c.z - sp.z) - c.r;
        if (dc < d) { d = dc; who = c.who; }
      }
      if (sp.k > 0.03) {
        standing++;
        minClear = Math.min(minClear, d);
      }
      if (d < 0.1 && sp.k > kMax) inside.push(`${who} d ${d.toFixed(2)} k ${sp.k.toFixed(2)}`);
    }
  }
  check(inside.length === 0, `a spike stands inside a character's clearance: ${inside.join('; ')}`);
  return { standing, minClear: Number.isFinite(minClear) ? +minClear.toFixed(2) : null };
}

/**
 * Frame by frame to the slam field's age `to`: every frame the spikes clear of the characters
 * (`spikesClear`) and no spike's readability factor jumping (the foes knocked back slide past
 * them: a spike makes way eased, never popping) — at most `maxStep` of its height per frame.
 * @param {number} [to]
 * @param {number} [maxStep]
 * @param {boolean} [live] the foes' AI runs through the window (they walk among the spikes; frozen
 *   again after)
 */
export async function noPop(to = 0.3, maxStep = 0.3, live = false) {
  const a = brannoc();
  const Q = a._earth._quakes.find((/** @type {any} */ q) => q.on);
  check(!!Q, 'no Earthshatter up');
  if (live) G().combat.freezeAI(false);
  /** @type {Map<any, number>} */
  const last = new Map();
  let frames = 0;
  let biggest = 0;
  let minClear = Infinity;
  while (Q.on && Q.t < to && frames < 120) {
    await run(1);
    frames++;
    // (a foe walking onto a spike: it eases down, τ 0.05 s — the stub it was a moment ago is allowed)
    const c = spikesClear(live ? 0.5 : 0.35);
    if (c.minClear !== null) minClear = Math.min(minClear, c.minClear);
    for (const sp of Q.spikes) {
      if (sp.h < 0) continue;
      const k0 = last.get(sp);
      if (k0 !== undefined) biggest = Math.max(biggest, Math.abs(sp.k - k0));
      last.set(sp, sp.k);
    }
  }
  if (live) G().combat.freezeAI(true);
  check(biggest <= maxStep, `a spike popped: its height factor changed by ${biggest.toFixed(2)} in one frame`);
  return { frames, t: +Q.t.toFixed(3), biggestStep: +biggest.toFixed(3), minClear: Number.isFinite(minClear) ? +minClear.toFixed(2) : null, spikes: Q.spikes.filter((/** @type {any} */ s) => s.h >= 0).length };
}

/** Lyra (the ice mage) fighting here, or null. */
function lyra() {
  return SYS()?.allies.find((/** @type {any} */ m) => m.cls === 'icemage') ?? null;
}

/** Every live quad of his three batches and of Lyra's, with its opacity now. */
function quadAlphas() {
  const a = brannoc();
  const L = lyra();
  /** @type {Map<any, number>} */
  const m = new Map();
  for (const b of [a._earth.fx, a._earth.mfx, a._earth.gfx, L?._ice?.fx]) if (b) for (const r of b.live) m.set(r, r.alpha);
  return m;
}

/** The 3D pieces as drawn: his spikes' and her crystals' rise (by handle), her frost patches' fade. */
function pieces() {
  const sys = SYS();
  /** @type {Map<string, number>} */
  const m = new Map();
  sys.earth.spikes._items.forEach((/** @type {any} */ it, /** @type {number} */ h) => { if (it) m.set(`s${h}`, it.rise); });
  if (sys.ice) {
    sys.ice.crystals._items.forEach((/** @type {any} */ it, /** @type {number} */ h) => { if (it) m.set(`c${h}`, it.rise); });
    sys.ice.frost._uA.forEach((/** @type {any} */ u, /** @type {number} */ h) => { if (sys.ice.frost._items[h]) m.set(`f${h}`, 1 - u.y); });
  }
  return m;
}

/**
 * A story scene starts with his and Lyra's spells up — a Bulwark's dome and ward rings, an
 * Earthshatter's spikes at the slam field's `t`, her Glacial Tomb's crystals, frost and shells —
 * and settles them (the ambient step of a set-piece level; SwordStage.settle's rule): from the
 * frame the run holds the player every VFX light is dark; frame by frame no quad gets brighter, no
 * spike or crystal taller, no frost denser; by `SETTLE` (0.25 s) + 2 frames every one-shot is over
 * (no slam, spike, dome, cue; no field, crystal, frost, lance, flake, drift, star) while his ward
 * rings and her shells stay, unseen; after the scene those two come back (the ward and the freeze
 * still hold: their clocks stood) and nothing else does.
 * @param {number} [t]
 */
export async function scene(t = 0.2) {
  const a = brannoc();
  const L = lyra();
  if (L) {
    let fx = 0;
    let fz = 0;
    const foes = _stage.foes.filter((/** @type {any} */ e) => e.alive);
    for (const e of foes) {
      fx += e.position.x / foes.length;
      fz += e.position.z / foes.length;
    }
    const target = foes.reduce((/** @type {any} */ b, /** @type {any} */ e) => (Math.hypot(e.position.x - fx, e.position.z - fz) < Math.hypot(b.position.x - fx, b.position.z - fz) ? e : b));
    L.mp = L.mpMax;
    L.skillCd = L.skill2Cd = L.gapCd = L.atkCd = 0;
    L._startHeroSkill(target, 'skill2');
    await run(15);
  }
  await cast('earthshatter', { fieldT: t });
  // (the Bulwark last: its dome stands only ≈ 1.1 s)
  await cast('bulwark', { frame: 20 });
  const before = { earth: look().hero, ice: L?.heroInfo().ice ?? null };
  check(before.earth.quakes === 1 && before.earth.spikes > 0 && before.earth.bulwark && before.earth.dome && before.earth.wardRings > 0, `not every one of his looks up before the scene: ${JSON.stringify(before.earth)}`);
  if (L) check(before.ice.fields.includes('glacialTomb') && before.ice.crystals > 0 && before.ice.frost > 0, `her Tomb is not up before the scene: ${JSON.stringify(before.ice)}`);
  void G().story.run(['wait 0.6']);
  let held = -1;
  for (let i = 0; i < 40 && held < 0; i++) {
    await run(1);
    await tick();
    if (!G().game.story?.run) continue;
    held = i;
    // (the run holds the player: from the next frame on the settle runs — frame by frame from there)
    await run(1);
    let alphas = quadAlphas();
    let drawn = pieces();
    let frames = 0;
    let lit = 0;
    let brighter = 0;
    let taller = 0;
    let doneAt = -1;
    while (frames < 30 && G().game.story?.run) {
      const v = G().state().vfxLights;
      lit = Math.max(lit, v.lit);
      const now = quadAlphas();
      for (const [r, al] of now) if (alphas.has(r)) brighter = Math.max(brighter, al - /** @type {number} */ (alphas.get(r)));
      const dn = pieces();
      for (const [k, v2] of dn) if (drawn.has(k)) taller = Math.max(taller, v2 - /** @type {number} */ (drawn.get(k)));
      alphas = now;
      drawn = dn;
      const h = a.heroInfo().earth;
      const ice = L?.heroInfo().ice ?? null;
      if (doneAt < 0 && h.settled && h.quakes === 0 && h.spikes === 0 && !h.dome && !h.bulwark && h.taunts === 0 && SYS().earth.info().spikes === 0 && !SYS().earth.info().dome
        && (!ice || (ice.fields.length === 0 && ice.crystals === 0 && ice.frost === 0 && ice.lances === 0 && ice.flakes === 0 && ice.drifts === 0 && !ice.star))) doneAt = frames;
      if (doneAt >= 0 && frames >= doneAt + 3) break;
      await run(1);
      frames++;
    }
    const mid = { earth: a.heroInfo().earth, ice: L?.heroInfo().ice ?? null };
    check(lit === 0, `VFX lights lit in the scene: ${lit}`);
    check(brighter <= 1e-6, `a quad got brighter in the scene's settle (+${brighter.toFixed(3)})`);
    check(taller <= 1e-6, `a spike, crystal or frost patch grew in the scene's settle (+${taller.toFixed(3)})`);
    check(doneAt >= 0 && doneAt <= 17, `the settle did not end within 0.25 s + 2 frames (${doneAt} frames): ${JSON.stringify(mid)}`);
    check(mid.earth.wardRings === before.earth.wardRings && mid.earth.effects === mid.earth.wardRings && mid.earth.back === 0, `the ward rings were not kept unseen (alone) through the scene: ${JSON.stringify(mid.earth)}`);
    check(mid.earth.lights.held === 0, `his lights held in the scene: ${JSON.stringify(mid.earth.lights)}`);
    if (L) check(mid.ice.shells === before.ice.shells && mid.ice.effects === 2 * mid.ice.shells && mid.ice.lights.held === 0, `her shells were not kept unseen (alone) through the scene: ${JSON.stringify(mid.ice)}`);
    const ringsUnseen = a._earth._rings.every((/** @type {any} */ r) => r.rec.alpha === 0);
    const shellsUnseen = !L || [...L._ice._shells.values()].every((/** @type {any} */ s) => s.body.alpha === 0 && (!s.lit || s.lit.alpha === 0));
    check(ringsUnseen && shellsUnseen, `ward rings or shells still seen in the scene (rings ${ringsUnseen}, shells ${shellsUnseen})`);
    let ended = -1;
    for (let j = 0; j < 300; j++) {
      await run(1);
      await tick();
      if (!G().game.story?.run && !G().game.busy) { ended = j; break; }
    }
    check(ended >= 0, 'the scene did not end');
    await run(20);
    const after = { earth: a.heroInfo().earth, ice: L?.heroInfo().ice ?? null };
    check(after.earth.quakes === 0 && after.earth.spikes === 0 && !after.earth.dome && after.earth.taunts === 0, `a one-shot came back after the scene: ${JSON.stringify(after.earth)}`);
    check(after.earth.wardRings > 0 && after.earth.back === 1 && a._earth._rings.every((/** @type {any} */ r) => r.rec.alpha > 0), `the ward rings did not come back after the scene: ${JSON.stringify(after.earth)}`);
    if (L) {
      check(after.ice.fields.length === 0 && after.ice.crystals === 0 && after.ice.frost === 0, `her spells came back after the scene: ${JSON.stringify(after.ice)}`);
      check([...L._ice._shells.values()].every((/** @type {any} */ s) => s.body.alpha > 0), `her shells did not come back after the scene: ${JSON.stringify(after.ice)}`);
    }
    return { before, mid, after, settleFrames: doneAt, sceneFrames: frames + ended, lit, vfx: G().state().vfxLights };
  }
  check(false, 'the scene did not start');
  return null;
}

/**
 * The map opened mid-Earthshatter (at the slam field's `t`; the combat stands, no story run): his
 * lights dark, the spikes held as they are — only a scene settles them; after it the look goes on.
 * @param {number} [t]
 */
export async function hold(t = 0.2) {
  await cast('earthshatter', { fieldT: t });
  const a = brannoc();
  const Q = a._earth._quakes.find((/** @type {any} */ q) => q.on);
  check(!!Q, 'no Earthshatter up for the map');
  check(G().map(true) === true, 'the map did not open');
  await run(2);
  const items = SYS().earth.spikes._items;
  /** @type {() => string} the spikes as drawn: rise and height of each */
  const forms = () => Q.spikes.filter((/** @type {any} */ s) => s.h >= 0).map((/** @type {any} */ s) => `${items[s.h]?.rise.toFixed(4)}:${items[s.h]?.height.toFixed(4)}`).join(',');
  const before = forms();
  const t0 = Q.t;
  const fx0 = a._earth.count;
  await run(12);
  const lit = G().state().vfxLights;
  const during = forms();
  const h = a.heroInfo().earth;
  G().map(false);
  check(lit.lit === 0, `VFX lights lit with the map open: ${JSON.stringify(lit)}`);
  check(before.length > 0 && during === before && Math.abs(Q.t - t0) < 1e-6 && a._earth.count === fx0 && !h.settling, `the look did not hold with the map open: [${before}] → [${during}], t ${t0} → ${Q.t}, ${JSON.stringify(h)}`);
  await run(6);
  const after = Q.on ? Q.t : -1;
  check(after > t0, `the Earthshatter did not go on after the map (t ${t0} → ${after})`);
  return { t0: +t0.toFixed(3), after: +after.toFixed(3), spikes: before.split(',').length, vfx: lit, ...look() };
}

/**
 * After the moves: let everything end, then the checks — his look emptied (no quake, spike, dome,
 * ward ring, cue, quad or held light), the point lights still lamps + 4 with none held or lit, the
 * programs as at load, his skills lit (no field ask refused).
 */
export async function settled() {
  await run(480);
  const L = look();
  const h = L.hero;
  check(h.quakes === 0 && h.spikes === 0 && !h.bulwark && !h.dome && h.wardRings === 0 && h.taunts === 0 && h.effects === 0, `the look did not end: ${JSON.stringify(h)}`);
  check(h.lights.held === 0, `lights still held: ${JSON.stringify(h.lights)}`);
  check(L.stage.spikes === 0 && !L.stage.dome, `the stage did not end: ${JSON.stringify(L.stage)}`);
  const lights = lightsNow();
  check(lights.vfx.held === 0 && lights.vfx.lit === 0, `VFX lights still held / lit: ${JSON.stringify(lights.vfx)}`);
  check(_asks.field > 0, `no skill of his asked for a light: ${JSON.stringify(_asks)}`);
  check(_asks.fieldRefused === 0, `a skill of his went unlit: ${JSON.stringify(_asks)}`);
  return { ...L, ...programs(), lights, asks: { ..._asks } };
}

/**
 * A member leaves the party while his ward rings stand: its ring goes with it at once (no ring is
 * left following a member out of the fight), the others stay.
 */
export async function memberLeaves() {
  const a = brannoc();
  await cast('bulwark', { frame: 20 });
  const rings = a._earth._rings;
  const before = rings.length;
  const m = SYS().allies.find((/** @type {any} */ x) => x.cls === 'cleric');
  check(!!m && rings.some((/** @type {any} */ w) => w.owner === m), `no ward ring under the cleric (${before} rings)`);
  check(G().party.leave(m.id), 'the cleric did not leave');
  await run(2);
  const after = rings.length;
  check(after === before - 1 && rings.every((/** @type {any} */ w) => w.owner === null || !w.owner.gone), `the ring did not go with the member: ${before} → ${after}`);
  return { before, after, gone: m.gone, ...look() };
}

/** The programs now equal those right after the warm-up (the combat's count). */
export function programs() {
  const now = G().engine.renderer.info.programs.length;
  check(now === _atLoad, `programs: ${now} now, ${_atLoad} after the warm-up`);
  return { programsNow: now, programsAtLoad: _atLoad };
}

/** Back to real-time stepping, the AI and god modes as they were. */
export function release() {
  const g = G();
  g.engine.manualStep = false;
  g.combat.freezeAI(false);
  g.combat.god(false);
  g.combat.allyGod(false);
  return true;
}

/**
 * After a travel away from a level where his moves were up (the combat disposed): nothing of the
 * look is left — no spike or dome mesh in the scene but the new level's own empty ones, no VFX
 * light held or lit, the point lights still 12 lamps + 4.
 */
export function gone() {
  const g = G();
  /** @type {any[]} */
  const meshes = [];
  g.engine.scene.traverse((/** @type {any} */ o) => { if (o.name === 'fx:rockSpikes' || o.name === 'fx:wardDome') meshes.push(o); });
  const sys = g.game.combat;
  const own = sys?.earth ? 2 : 0;
  check(meshes.length === own, `earth meshes in the scene: ${meshes.length} (the level's own: ${own})`);
  check(meshes.every((o) => !o.visible), 'an earth mesh still shows after the travel');
  const lights = lightsNow();
  check(lights.vfx.held === 0 && lights.vfx.lit === 0, `VFX lights still held / lit after the travel: ${JSON.stringify(lights.vfx)}`);
  return { meshes: meshes.length, lights, combat: !!sys, earth: !!sys?.earth };
}

/**
 * Beside Vorthrax (the lair; `&story=lair`, the fight started): Brannoc 1.4 u from the boss's edge,
 * facing it. Returns the boss.
 */
export async function lairStage() {
  const g = G();
  const sys = SYS();
  const boss = sys.enemies.find((/** @type {any} */ e) => e.boss && e.alive);
  check(!!boss, 'no Vorthrax');
  g.combat.boss.force(null);
  g.combat.freezeAI(true);
  g.combat.god(true);
  g.combat.allyGod(true);
  g.combat.setPlayer({ mp: 99999 });
  for (const m of sys.allies) g.party.rule(m.id, { attack: 'never', skills: 'never', heal: 'never', evade: 'off', retreat: 'never' });
  const p = boss.position;
  _stage.foes = [boss];
  _stage.cx = p.x;
  _stage.cz = p.z;
  _stage.bx = p.x;
  _stage.bz = p.z + boss.radius + 1.4;
  g.teleport(_stage.bx - 2.6, _stage.bz + 1.2);
  const rig = g.game.rig;
  rig.distanceTarget = Math.max(rig.minDistance, 18);
  rig.snap();
  await run(2);
  const a = brannoc();
  a.placeAt(_stage.bx, _stage.bz);
  for (const m of sys.allies) if (m !== a) m.placeAt(_stage.bx - 4.5, _stage.bz + 1.5 + (m.cls === 'icemage' ? 1 : 0));
  a._face(p.x, p.z);
  await run(30);
  g.game.ui.banner.hide();
  return { boss: boss.kind, radius: boss.radius, at: [+p.x.toFixed(1), +p.z.toFixed(1)] };
}

/**
 * The slam's crack next to a magma pool (a magma marker beside the field, the dragon's hazard
 * style): its gold flash must be gone (heat < 0.05) by `t` (0.4 s).
 * @param {number} [t]
 */
export async function crackBy(t = 0.4) {
  const a = brannoc();
  const Q = a._earth._quakes.find((/** @type {any} */ q) => q.on);
  check(!!Q && Q.t <= t, 'no fresh Earthshatter up');
  await run(400, () => Q.t >= t);
  const body = [0.12, 0.08, 0.06];
  const heat = Math.max(0, (Q.crackRgb[0] - body[0]) / (1.25 - body[0]));
  check(heat < 0.05, `the crack still glows at t ${Q.t.toFixed(2)}: heat ≈ ${heat.toFixed(3)}`);
  return { t: +Q.t.toFixed(3), heat: +heat.toFixed(4), rgb: Q.crackRgb.map((/** @type {number} */ v) => +v.toFixed(3)) };
}

/** A magma pool (the dragon's hazard marker) beside the spot ahead of Brannoc, for the crack's hue check; its id. */
export function magmaBeside(dx = 3.2) {
  const sys = SYS();
  const a = brannoc();
  const p = a.position;
  const id = sys.markerAllocCore();
  sys.markerSetCore(id, { shape: 'circle', style: 'magma', x: p.x + dx, z: p.z - 1.2, r: 1.4, progress: 1, alpha: 1 });
  return id;
}

/** A marker made by `magmaBeside` freed. @param {number} id */
export function magmaFree(id) {
  SYS().markerFreeCore(id);
  return true;
}
