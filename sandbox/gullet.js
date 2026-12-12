/**
 * Old Gullet, the Thing under the Bay (the gullet package; docs/contracts/EVERMERE_CAMPAIGN.md §6.7)
 * on an in-page frozen bay — a test level built here, stored in a browser slot and played on its own
 * (it has a story: an event), and the checks of `sandbox/gullet.*.json`:
 *
 *   npm run check -- --page=game.html --query= --wait=0 --fps=0 --strict --script=sandbox/gullet.fight.json --out=gullet_fight
 *   npm run check -- --page=game.html --query= --wait=0 --fps=0 --strict --script=sandbox/gullet.probe.json --out=gullet_probe
 *   npm run check -- --page=game.html --query= --wait=0 --fps=0 --strict --script=sandbox/gullet.trace.json --out=gullet_trace
 *   npm run check -- --page=game.html --query= --wait=0 --fps=0 --strict --script=sandbox/gullet.look.json --out=gullet_look
 *   npm run check -- --page=game.html "--query=campaign=bells-of-evermere&autostart=1&new=1&story=tides-gullet" --wait=0 --fps=0 --strict --script=sandbox/gullet.arena.json --out=gullet_arena
 *
 * (the last on the real arena — Saltcombe's basin on a new journey — not the bay: `basin`, `arena`,
 * `contrast`; EV-22)
 *
 * The level (72 × 56, flat: the bay's ice, a snowy shore in the south; 10.5 h, `frost` weather, a
 * summer under the frost — the thaw field held frozen by `environment.frost`): Old Gullet in the
 * middle of the bay (its arena 20 × 16, the gate on the south edge; it rises through the story's
 * flag `gb-rise`: its intro on appearing), Corin and Wenna on the shore (they join as the ranger and
 * the greatshield), two goblins far off on the shore (the foe in a hole). Every check steps frames
 * itself (the engine in manual step from `ready`): it reproduces exactly. A failed assertion throws
 * asynchronously (the harness exits 1) and is listed in the result's `failures`.
 */
import { createEmptyLevel, addObject, setTile, normalizeLevel } from '../src/engine/level/LevelFormat.js';
import { saveLocalLevel, deleteLocalLevel } from '../src/engine/level/LevelStorage.js';

/** @import { Level } from '../src/engine/level/types.js' */
/** @import { MarkerStyle } from '../src/game/combat/types.js' */

/** The browser slot of the bay. */
export const SLOT = 'zz-gullet-bay';

/** Named places (world units). */
export const BAY = Object.freeze({
  spawn: { x: 36.5, z: 50.5 },
  gullet: { x: 36, z: 24 },
  arena: { minX: -10, maxX: 10, minZ: -8, maxZ: 8 },
  gate: /** @type {[number, number, number, number]} */ ([-2.5, 8, 2.5, 8]),
  foes: { x: 10.5, z: 49.5 },
  corin: { x: 33.5, z: 49.5 },
  wenna: { x: 39.5, z: 49.5 },
});

/** The companions as the campaign makes them (tools/evermere/common.mjs `COMPANIONS`). */
const SPECS = {
  corin: {
    hair: 'hairBrown', hairStyle: 'short', hat: 'hood', hatColor: '#4f6a3a', hoodTrim: '#e8dcc8', weapon: 'bow', eyes: 'brown',
    outfit: { top: '#6a5a3a', bottom: '#3f4a36', accent: 'brown', style: 'tunic', shirt: 'cream' },
    cape: { color: '#4f6a3a', style: 'short', lining: '#2e4428' },
    gear: { quiver: true, boots: 'brown', gloves: 'brown' },
  },
  wenna: {
    female: true, skin: 'skinTan', hair: 'hairWhite', hairStyle: 'bun', hat: 'cap', hatColor: '#24324a', weapon: 'greatshield', eyes: 'blue',
    outfit: { top: '#2c3e5a', bottom: '#3a3640', accent: 'gold', style: 'tunic', shirt: 'cream' },
    gear: { boots: 'black', gloves: '#3a2a1e', shield: '#3a5a78', crest: 'anchor' },
    build: 'stout',
  },
};

/** @returns {Level} the bay, raw (normalise before use: `store` does) */
export function makeBay() {
  const W = 72;
  const D = 56;
  const L = createEmptyLevel({ name: 'Gullet Bay', width: W, depth: D, fill: 'i', level: 1, border: 2 });
  L.legend.i = { top: 'ice_top', side: 'ice_cliff', walkable: true };
  L.legend.n = { top: 'snow_top', side: 'snow_side', walkable: true };
  L.legend.h = { top: 'snow_path', side: 'snow_side', walkable: true };
  // the shore: snow, a trodden path down to the ice; snow banks round the bay's edges
  for (let j = 2; j < D - 2; j++) {
    for (let i = 2; i < W - 2; i++) {
      const shore = j >= 44 || i < 5 + Math.round(2 * Math.sin(j * 0.31)) || i >= W - 5 - Math.round(2 * Math.cos(j * 0.27)) || j < 5;
      if (shore) setTile(L, i, j, Math.abs(i - 36.5) < 1.6 && j >= 42 ? 'h' : 'n');
    }
  }
  Object.assign(L.environment, {
    timeOfDay: 10.5, clock: false, weather: 'frost', music: true, dust: false, respawn: false,
  });
  const env = /** @type {any} */ (L.environment);
  env.season = 'summer';
  env.frost = { until: 'gb-thaw', cover: 0.3 };
  L.spawn = { x: BAY.spawn.x, z: BAY.spawn.z, facing: 'up' };
  const add = (type, x, z, over = {}) => {
    const { id, ...rest } = /** @type {any} */ (over);
    const o = addObject(L, type, x, z, rest);
    if (id) o.id = id;
    return o;
  };
  const boss = add('enemy', BAY.gullet.x, BAY.gullet.z, { id: 'gullet', kind: 'gullet', count: 1, radius: 1, level: 10, elite: false, name: '', when: 'gb-rise' });
  boss.spotOffsets = [[0, 0]];
  boss.arena = { ...BAY.arena };
  boss.gate = [...BAY.gate];
  const foes = add('enemy', BAY.foes.x, BAY.foes.z, { id: 'gb_foes', kind: 'goblin', count: 2, radius: 1.5, level: 3, elite: false, name: '' });
  foes.spotOffsets = [[-0.8, 0], [0.8, 0]];
  for (const id of /** @type {const} */ (['corin', 'wenna'])) {
    add('npc', BAY[id].x, BAY[id].z, {
      id, name: id === 'corin' ? 'Corin' : 'Wenna', preset: id === 'corin' ? 'hunter' : 'guard', facing: 'up', wander: 0, speed: 1,
      behaviour: 'post', spec: structuredClone(SPECS[id]), dialogue: [],
    });
  }
  // a few snowy rocks on the shore
  for (const [x, z, s] of [[12, 46, 1.2], [60, 47, 1.4], [6.5, 20, 1.1], [65, 30, 1.3]]) add('rock', x, z, { opts: { size: s, seed: Math.round(x) } });
  // the story (the level needs one for `when`): an event
  const ev = add('event', 36, 53, { id: 'gb_note', on: 'use', run: ['toast The bay is frozen.'] });
  Object.assign(ev, { minX: 35, maxX: 37, minZ: 52.5, maxZ: 53.5 });
  return L;
}

/** Store the bay in its slot. @returns {string[]} the normaliser's warnings (none expected) */
export function store() {
  const { level, warnings } = normalizeLevel(JSON.parse(JSON.stringify(makeBay())));
  saveLocalLevel(SLOT, level);
  return warnings;
}

/** Remove the bay's slot. */
export function cleanup() {
  deleteLocalLevel(SLOT);
}

// =============================================================================================
// Helpers
// =============================================================================================

const G = () => window.__game;
const C = () => window.__game.combat;
const S = () => window.__game.combat.system;
const tick = () => new Promise((r) => setTimeout(r, 0));
/** The head. */
const head = () => S().enemies.find((e) => String(e.kind) === 'gullet');
/** Its arms (the adds of its pool). */
const arms = () => S().enemies.filter((e) => String(e.kind) === 'tentacle');
/** The arms up through the ice. */
const armsUp = () => arms().filter((a) => a.alive && a.ai && !a.ai.under);
/** The ice stage. @returns {import('../src/game/combat/packs/evermere/gulletIce.js').GulletIce|null} */
const ice = () => /** @type {any} */ (S().systems.find((l) => typeof (/** @type {any} */ (l)).shadowTo === 'function') ?? null);
/** `boss.force` with the head's own move names (BossMove has the golem's and the dragon's). @param {string|null} m */
const force = (m) => C().boss.force(/** @type {any} */ (m));

function checker(name) {
  const failures = [];
  const check = (ok, msg, detail) => {
    if (ok) return true;
    const text = `[gullet ${name}] ${msg}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ''}`;
    failures.push(text);
    setTimeout(() => { throw new Error(text); });
    return false;
  };
  return { failures, check };
}

/** Wait for the bay's combat, then manual stepping; the program count at load. */
export async function ready(timeoutMs = 90000) {
  const t0 = performance.now();
  while (!(window.__luminati && window.__luminati.loadMs && window.__game?.combat && window.__game.game.mode === 'play')) {
    if (performance.now() - t0 > timeoutMs) throw new Error('gullet: the game did not load');
    await new Promise((r) => setTimeout(r, 100));
  }
  const g = G();
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  g.engine.manualStep = true;
  for (let i = 0; i < 6; i++) g.engine.step(1 / 60);
  const st = C().stats();
  return { loadMs: window.__luminati.loadMs, programs: st.programs, atLoad: st.programsAtLoad, frozen: (await import('../src/engine/world/ThawField.js')).thawField.frozen };
}

/**
 * Step `n` frames (1/60 s; rendered every `every`-th); `each(i)` may return true to stop.
 * @param {number} n @param {(i: number) => boolean|void} [each] @param {number} [every]
 */
async function run(n, each, every = 1) {
  const eng = G().engine;
  for (let i = 0; i < n; i++) {
    eng.step(1 / 60, { render: i % every === every - 1 || i === n - 1 });
    if (each && each(i) === true) return i + 1;
    if (i % 60 === 59) await tick();
  }
  return n;
}

/** Step until `pred` holds (at most `max` frames): the frames it took, −1 never. */
async function until(pred, max = 600, every = 1) {
  if (pred()) return 0;
  let k = -1;
  await run(max, (i) => {
    if (pred()) {
      k = i + 1;
      return true;
    }
    return false;
  }, every);
  return k;
}

/** Record combat events while stepping. */
function recorder() {
  const sys = S();
  const log = { hits: [], hurts: [], allyHurts: [], kills: [] };
  const on = {
    hit: (t, d, crit, src) => log.hits.push({ uid: t?.uid ?? t, kind: t?.kind ?? null, d, src }),
    playerHurt: (d) => log.hurts.push(d),
    allyHurt: (id, d) => log.allyHurts.push({ id, d }),
    kill: (e) => log.kills.push(e.uid),
  };
  for (const k in on) sys.events.on(k, on[k]);
  return { log, stop: () => { for (const k in on) sys.events.off(k, on[k]); } };
}

/**
 * Count the alert marks (the DOM '!') and the `enemyAlert` sounds while stepping, until `stop()`
 * (EVM-29: an arm spawned from the pool notices nobody — it is in the fight from the start).
 */
function alertCounter() {
  const sys = S();
  const n = { marks: 0, sounds: 0 };
  const sfx = sys.sfxAt;
  sys.sfxAt = function (name, ...a) {
    if (name === 'enemyAlert') n.sounds++;
    return sfx.call(this, name, ...a);
  };
  const labels = sys.ui.combat?.labels;
  const alert = labels?.alert;
  if (labels) {
    labels.alert = function (...a) {
      n.marks++;
      return alert.apply(this, a);
    };
  }
  return {
    n,
    stop: () => {
      delete sys.sfxAt;
      if (labels) delete labels.alert;
    },
  };
}

/**
 * A clean start: seed, reset, the player's level, god mode; the head present (risen) or not.
 * @param {{ level?: number, god?: boolean, risen?: boolean, x?: number, z?: number }} [o]
 */
async function fresh({ level = 6, god = true, risen = false, x = BAY.gullet.x, z = BAY.gullet.z + 6 } = {}) {
  const c = C();
  G().story.set('gb-rise', 0);
  await run(2);
  c.seed(1);
  c.reset();
  c.setPlayer({ level, potions: 0 });
  c.god(god);
  c.allyGod?.(god);
  c.move(null);
  c.aim(null);
  G().teleport(x, z);
  await run(2);
  if (risen) {
    G().story.set('gb-rise', 1);
    await until(() => head()?.state === 'engage', 400);
  }
  return c;
}

/** The marker slots in use now (of 48). */
const markers = () => S().markerCount;

/** The player's position. */
const pp = () => S().player.position;

// =============================================================================================
// Checks
// =============================================================================================

export const tests = {
  /**
   * Loaded: the pack's head and its six arms (pooled, hidden), the thaw field frozen by the bay's
   * frost, nothing of the head drawn under the ice; a set-piece level.
   */
  async load() {
    const { failures, check } = checker('load');
    const { thawField } = await import('../src/engine/world/ThawField.js');
    const h = head();
    check(!!h && h.boss, 'the head is the boss');
    check(arms().length === 6 && arms().every((a) => a.isAdd), 'six arms pooled', arms().length);
    check(thawField.frozen === true, 'the bay\'s frost holds the thaw field', thawField.frozen);
    check(S().setpiece === true, 'a set-piece level (the ambient step)');
    check(!h.sprite.visible, 'nothing of the head shows before it rises');
    const sheet = S().sheets.get('gullet');
    const arm = S().sheets.get('tentacle');
    return { sheet: `${sheet.canvas.width}x${sheet.canvas.height}`, arm: `${arm.canvas.width}x${arm.canvas.height}`, atlas: Object.keys(S().atlasFrames).filter((n) => n.startsWith('gullet')).length, failures };
  },

  /**
   * The intro on appearing (its flag): the ice cracks round the arena's centre, it bursts up through
   * a hole (visible, guarded), roars (`bossAwake`: the bar), looks, sinks; under again and hidden,
   * the arena closed on the player inside, the fight on.
   */
  async intro() {
    const { failures, check } = checker('intro');
    await fresh({ x: BAY.gullet.x - 1, z: BAY.gullet.z + 5 });
    G().story.set('gb-rise', 1);
    const h = head();
    const began = await until(() => h.state === 'intro', 30);
    check(began >= 0, 'the intro began when it appeared', h.state);
    const cracks = ice()?.info().cracks ?? 0;
    await until(() => h.ai.up, 80);
    const up = { visible: h.sprite.visible, guarded: h.guarded, holes: ice().info().holes.length };
    await until(() => S()._bossAwake === true, 60);
    const awake = S()._bossAwake === true;
    const done = await until(() => h.state === 'engage', 140);
    await run(15);
    const after = { submerged: h.submerged, visible: h.sprite.visible, guarded: h.guarded, lift: +h.lift.toFixed(2), arena: !!h.arena?.active, fight: S().bossFight === h };
    check(cracks === 5, 'five cracks round its spot', cracks);
    check(up.visible && up.guarded && up.holes === 1, 'up through a hole, guarded', up);
    check(awake, 'awake: its bar shows');
    check(done >= 0 && after.submerged && !after.visible && after.guarded && after.arena && after.fight, 'back under (submerged), faded out, guarded; the arena closed; the fight on', after);
    return { cracks, up, awake, after, failures };
  },

  /**
   * Crack Slam: an arm up through a hole 6.5–7.5 u off, its lane tracking the player and locked, the
   * crack racing along it, the strike (a knockdown on the player in the lane), the arm lying there to
   * be cut (hits land), sinking back, its hole closing; the slam counted toward the surfacing.
   */
  async slam() {
    const { failures, check } = checker('slam');
    const c = await fresh({ risen: true, god: false });
    c.setPlayer({ hp: 9999 });
    const h = head();
    const al = alertCounter();
    force('slam');
    await until(() => armsUp().length > 0, 90);
    al.stop();
    const arm = armsUp()[0];
    check(al.n.marks === 0 && al.n.sounds === 0, 'the pooled arm rose without an alert mark or `enemyAlert` (EVM-29)', al.n);
    const d0 = arm ? Math.hypot(arm.position.x - pp().x, arm.position.z - pp().z) : -1;
    check(!!arm && arm.sprite.visible && !arm.guarded, 'an arm rose', d0);
    check(d0 >= 4 && d0 <= 8, 'its hole 4–8 u from the player', d0);
    const m0 = markers();
    const holes0 = ice().info().holes.length;
    const rec = recorder();
    const struck = await until(() => arm.ai.struck, 120);
    rec.stop();
    const down = S().pc.action;
    check(struck >= 0, 'it struck', arm.state);
    check(rec.log.hurts.length > 0 && down === 'knockdown', 'the player in the lane: hurt and knocked down', { hurts: rec.log.hurts, action: down });
    check(rec.log.hurts.length > 0 && Math.max(...rec.log.hurts) <= 12, 'the slam\'s knockdown ≈ 10, not 13–18 (EV-22)', rec.log.hurts);
    check(ice().info().cracks >= 1, 'the crack along the lane', ice().info());
    // lying there: cut it (no next move meanwhile; the player up again first)
    force(null);
    await until(() => S().pc.action !== 'knockdown', 120);
    const hp0 = arm.hp;
    G().teleport(arm.position.x + arm.ai.lx * 1.4, arm.position.z + arm.ai.lz * 1.4);
    c.aim(arm.position.x, arm.position.z);
    const rec2 = recorder();
    for (let k = 0; k < 4; k++) {
      c.press('attack');
      await run(14);
    }
    rec2.stop();
    c.aim(null);
    const hit = rec2.log.hits.filter((x) => x.uid === arm.uid).length;
    check(hit > 0 && arm.hp < hp0, 'its arm lying there takes the player\'s hits', { hit, hp0, hp: arm.hp });
    const sank = await until(() => arm.ai.under || !arm.alive, 160);
    await run(100);
    check(sank >= 0 && (!arm.sprite.visible || arm.sprite.opacity <= 0.001), 'it sank back under (or, cut, slid under): gone', { state: arm.state, alive: arm.alive });
    check(ice().info().holes.length < holes0, 'its hole closed', { before: holes0, now: ice().info().holes.length });
    check(h.ai.pain >= 1, 'the slam counted toward the surfacing', h.ai.pain);
    return { distance: +d0.toFixed(2), markers: m0, alerts: al.n, struck, hurt: rec.log.hurts, hits: hit, pain: h.ai.pain, failures };
  },

  /**
   * Ice Burst: three circles under the party (the first on the player), filling 48 f, erupting (a hit
   * on the player), each leaving a hole for 8 s that closes after.
   */
  async burst() {
    const { failures, check } = checker('burst');
    const c = await fresh({ risen: true, god: false });
    c.setPlayer({ hp: 9999 });
    const h = head();
    const m0 = markers();
    const known = new Set(h.ai.holes);
    force('burst');
    await until(() => h.ai.bursts.length > 0, 90);
    force(null);
    const circles = h.ai.bursts.map((b) => [+b[0].toFixed(2), +b[1].toFixed(2)]);
    const styles = [...new Set(S()._mk.filter((m) => m.h >= 0 && m.owner === h).map((m) => m.spec.style))];
    check(styles.length === 1 && String(styles[0]) === 'gulletWarm', 'the circles in the gullet\'s warm style on the ice, not `frost` (EV-22, D15)', styles);
    const m1 = markers();
    const rec = recorder();
    await until(() => h.ai.bursts.length === 0, 80);
    rec.stop();
    const mine = h.ai.holes.filter((o) => !known.has(o) && !o.lasting && o.until < Infinity);
    const holes = mine.length;
    check(circles.length === 3 && m1 - m0 >= 3, 'three circles, three markers', { circles, markers: m1 - m0 });
    check(Math.hypot(circles[0][0] - pp().x, circles[0][1] - pp().z) < 1.5, 'the first under the player', circles[0]);
    check(rec.log.hurts.length > 0, 'the eruption hits the player standing there', rec.log.hurts);
    check(holes === 3, 'three holes left', holes);
    const last = Math.max(...mine.map((o) => o.until));
    await until(() => h.ai.clock > last + 0.1, 9 * 60);
    const left = mine.filter((o) => h.ai.holes.includes(o)).length;
    check(left === 0, 'the holes close after 8 s', left);
    return { circles, markers: m1 - m0, hurts: rec.log.hurts, holes, failures };
  },

  /**
   * The holes' hazard, both sides of the edge: the player standing in one takes 4 every 0.5 s and is
   * knocked out of it; just outside it nothing; a foe stood in one is pushed out and chilled.
   */
  async holes() {
    const { failures, check } = checker('holes');
    const c = await fresh({ risen: true, god: false });
    c.setPlayer({ hp: 9999 });
    const h = head();
    force('burst');
    await until(() => h.ai.bursts.length > 0, 90);
    force(null);
    await until(() => h.ai.bursts.length === 0, 80);
    const o = h.ai.holes.filter((k) => !k.lasting && !k.arm && k.until > h.ai.clock + 4).pop();
    await until(() => S().pc.action == null, 120);
    c.move(0, 0);
    // inside
    G().teleport(o.x, o.z);
    const rec = recorder();
    const p0 = { x: pp().x, z: pp().z };
    await run(64);
    rec.stop();
    const { GULLET_TUNING: T } = await import('../src/game/combat/packs/evermere/gullet.js');
    const inside = { hurts: rec.log.hurts.length, flat: rec.log.hurts.every((d) => d === T.HOLE.flat), out: +Math.hypot(pp().x - o.x, pp().z - o.z).toFixed(2), from: +Math.hypot(p0.x - o.x, p0.z - o.z).toFixed(2) };
    check(inside.hurts >= 1 && inside.flat, `inside: ${T.HOLE.flat} a tick`, inside);
    check(inside.out > inside.from + 0.5, 'knocked out of the water', inside);
    // just outside (the rim's outer edge)
    const ang = Math.atan2(pp().z - o.z, pp().x - o.x);
    G().teleport(o.x + Math.cos(ang) * 1.5, o.z + Math.sin(ang) * 1.5);
    const rec2 = recorder();
    await run(64);
    rec2.stop();
    check(rec2.log.hurts.length === 0, 'just outside: nothing', rec2.log.hurts);
    // a foe in the water
    const o2 = h.ai.holes.filter((k) => !k.lasting && !k.arm && k !== o && k.until > h.ai.clock + 1).pop() ?? o;
    const foe = S().enemies.find((e) => e.groupId === 'gb_foes' && e.alive);
    foe.dormant = false;
    foe.position.set(o2.x + 0.1, S().groundAt(o2.x, o2.z), o2.z);
    const f0 = Math.hypot(foe.position.x - o2.x, foe.position.z - o2.z);
    await run(32);
    const f1 = Math.hypot(foe.position.x - o2.x, foe.position.z - o2.z);
    const chill = foe.statusInfo().chill;
    check(f1 > f0 + 0.4, 'the foe pushed out of the water', { f0, f1 });
    check(chill > 0, 'the foe chilled', chill);
    return { inside, outside: rec2.log.hurts.length, foe: { from: +f0.toFixed(2), to: +f1.toFixed(2), chill }, failures };
  },

  /**
   * The surfacing: three slams' worth of pain and it comes up through a glinting hole 3.5–7 u off;
   * under the ice the player's swings at it find nothing; up, they land; the window lasts 6 s, then
   * it sinks and hides again.
   */
  async surface() {
    const { failures, check } = checker('surface');
    const c = await fresh({ risen: true, god: true });
    const h = head();
    // under: swings at its place find nothing
    G().teleport(h.position.x, h.position.z + 1.2);
    c.aim(h.position.x, h.position.z);
    const rec0 = recorder();
    for (let k = 0; k < 3; k++) { c.press('attack'); await run(12); }
    rec0.stop();
    const under = rec0.log.hits.filter((x) => x.uid === h.uid).length;
    h.ai.pain = 3;
    await until(() => h.ai.move === 'surface', 120);
    await run(4);
    const glint = ice().info().holes.find((k) => k.glint) ?? null;
    const dist = glint ? Math.hypot(glint.x - pp().x, glint.z - pp().z) : -1;
    const upAt = await until(() => h.ai.up, 90);
    const t0 = S().clock;
    G().teleport(h.position.x, h.position.z + 2.2);
    c.aim(h.position.x, h.position.z);
    await run(24);
    const rec = recorder();
    for (let k = 0; k < 8; k++) { c.press('attack'); await run(12); }
    rec.stop();
    c.aim(null);
    const upHits = rec.log.hits.filter((x) => x.uid === h.uid && x.d > 0).length;
    await until(() => !h.ai.up, 600);
    const window = +(S().clock - t0).toFixed(2);
    await run(15);
    check(under === 0, 'under the ice the swings find nothing', under);
    check(!!glint, 'a gold glint on its hole first', ice().info());
    check(dist >= 3 && dist <= 7.5, 'its hole 3.5–7 u from the player', dist);
    check(upAt >= 0 && upHits > 0, 'up: the player\'s hits land', { upAt, upHits });
    check(window > 5.5 && window < 7.5, 'the window ≈ 6 s', window);
    check(h.submerged && !h.sprite.visible && h.guarded && h.ai.pain === 0, 'back under (submerged), faded out, guarded; the pain spent', { submerged: h.submerged, visible: h.sprite.visible, pain: h.ai.pain });
    return { under, glint: !!glint, distance: +dist.toFixed(2), upHits, window, failures };
  },

  /**
   * Phase 2 (65 %) while it is up: guarded, it roars; the cracks and the four lasting holes (a push
   * out of each), two arms rising in them; back under. Then the sweep from a lasting hole and the
   * frost-ink in a window.
   */
  async phase2() {
    const { failures, check } = checker('phase2');
    const c = await fresh({ risen: true, god: false });
    c.setPlayer({ hp: 9999 });
    const h = head();
    h.ai.pain = 3;
    await until(() => h.ai.up && h.state === 'active', 200);
    c.setBossHp(0.652);
    G().teleport(h.position.x, h.position.z + 2.2);
    c.aim(h.position.x, h.position.z);
    const turned = await until(() => { if (S().frame % 12 === 0) c.press('attack'); return h.state === 'phase'; }, 240);
    c.aim(null);
    check(turned >= 0 && h.phase === 2 && h.guarded, 'phase 2 at 65 %: the guarded roar', { state: h.state, phase: h.phase });
    await until(() => h.ai.lasting.length === 4, 240);
    await run(6);
    const lasting = h.ai.lasting.length;
    const risen = armsUp().length;
    check(lasting === 4, 'four lasting holes', lasting);
    check(risen >= 2, 'two arms rose in them', risen);
    await until(() => h.state === 'engage', 200);
    // the sweep from the lasting hole nearest the player
    const o = h.ai.lasting[0];
    G().teleport(o.x + 2.6, o.z + 0.4);
    await until(() => armsUp().length === 0, 200);
    force('sweep');
    const rec = recorder();
    const swept = await until(() => armsUp().some((a) => a.ai.order?.kind === 'sweep' && a.ai.struck), 160);
    await run(4);
    rec.stop();
    check(swept >= 0 && rec.log.hurts.length > 0, 'the sweep from its hole hits the player beside it', { swept, hurts: rec.log.hurts });
    // the ink in a window
    await until(() => h.state === 'engage', 300);
    h.ai.pain = 3;
    await until(() => h.ai.up && h.state === 'active', 200);
    G().teleport(h.position.x, h.position.z + 4);
    const inked = await until(() => h.ai.ink === 'wind', 90);
    const sector = h._slots[1] >= 0;
    const rec2 = recorder();
    await until(() => h.ai.ink === 'done', 120);
    rec2.stop();
    check(inked >= 0 && sector, 'the frost-ink\'s cone telegraphed', { inked, sector });
    check(rec2.log.hurts.length >= 2, 'its spray hits the player in the cone', rec2.log.hurts);
    return { lasting, risen, sweepHurts: rec.log.hurts, inkHurts: rec2.log.hurts, failures };
  },

  /**
   * Phase 3: the barrage — six circles 8 f apart, six shards of ice arcing out of the holes onto
   * them, the markers in use never above 40 of 48; the windows 5 s.
   */
  async phase3() {
    const { failures, check } = checker('phase3');
    const c = await fresh({ risen: true, god: false });
    c.setPlayer({ hp: 9999 });
    const h = head();
    c.bossPhase(3);
    await run(4);
    force('barrage');
    let most = 0;
    let shards = 0;
    const rec = recorder();
    await until(() => h.ai.barrage.length > 0, 120);
    await run(130, () => { most = Math.max(most, markers()); shards = Math.max(shards, S().state().projectiles); });
    rec.stop();
    check(h.phase === 3 && h.ai.lasting.length === 4, 'phase 3 with its lasting holes', { phase: h.phase, lasting: h.ai.lasting.length });
    check(most >= 6 && most <= 40, 'the barrage\'s markers: six, never above 40 of 48', most);
    check(shards >= 3, 'the shards in flight', shards);
    check(rec.log.hurts.length > 0, 'a shard lands on the player', rec.log.hurts);
    await until(() => h.state === 'engage', 200);
    h.ai.pain = 3;
    await until(() => h.ai.up && h.state === 'active', 200);
    const t0 = S().clock;
    await until(() => !h.ai.up, 400);
    const window = +(S().clock - t0).toFixed(2);
    check(window > 4.5 && window < 6.2, 'the window ≈ 5 s in phase 3 (EV-22)', window);
    return { markersMost: most, shards, hurts: rec.log.hurts.length, window, failures };
  },

  /**
   * The release: HP 0 while it is up — the fight over, its eye warm, the rime lifting off it, it
   * sinks (no death fall) and is gone; its arms slide back under; the holes stay open while the
   * frost holds; the thaw flipped by hand takes them; no program compiled since the warm-up.
   */
  async release() {
    const { failures, check } = checker('release');
    const { thawField } = await import('../src/engine/world/ThawField.js');
    const c = await fresh({ risen: true, god: true });
    const h = head();
    c.bossPhase(2);
    await run(4);
    force('slam');
    await until(() => armsUp().length > 0, 90);
    h.ai.pain = 3;
    await until(() => h.ai.up && h.state === 'active', 400);
    await run(30);
    const holes0 = ice().info().holes.length;
    c.kill(h.uid);
    await run(2);
    const over = { alive: h.alive, fight: S().bossFight, defeated: S().bossDefeated };
    const lifts = [];
    await run(5.5 * 60, (i) => { if (i % 30 === 0) lifts.push(+h.lift.toFixed(2)); });
    const gone = h.sprite.opacity <= 0.001;
    const armsGone = arms().every((a) => !a.alive && a.sprite.opacity <= 0.001 || a.ai.under);
    const held = ice().info().holes.length;
    check(!over.alive && over.fight === null && over.defeated, 'the fight over', over);
    check(lifts[lifts.length - 1] < -5 && gone, 'it sank and is gone', lifts);
    check(armsGone, 'its arms slid back under');
    check(holes0 >= 4 && held === holes0, 'the holes stay while the frost holds', { holes0, held });
    thawField.reset(true, false);
    await run(80);
    const after = ice().info().holes.length;
    thawField.reset(true, true);
    check(after === 0, 'the thaw passing takes the holes', after);
    const st = C().stats();
    check(st.programs === st.programsAtLoad, 'no program compiled since the warm-up', { programs: st.programs, atLoad: st.programsAtLoad });
    return { lifts, holes0, held, after, programs: st.programs, atLoad: st.programsAtLoad, drawCalls: G().state().drawCalls, failures };
  },

  /**
   * The level-up its release grants (its XP over the player's next level) is not lost although its
   * victory shows no results card (`victory.results: false`): the level card is announced within 4 s
   * (CombatSystem keeps a boss kill's level card for the results card, `_levelAfterResults`).
   */
  async levelCard() {
    const { failures, check } = checker('levelCard');
    const c = await fresh({ risen: true, god: true });
    const h = head();
    const pc = S().pc;
    c.setPlayer({ xp: Math.max(0, pc.xpNext - 5) });
    const lv0 = pc.level;
    const ann = S().ui.combat?.announcer;
    /** @type {string[]} */
    const kinds = [];
    const orig = ann?.announce;
    if (ann) ann.announce = function (...a) { kinds.push(a[2]?.kind ?? '?'); return orig.apply(this, a); };
    h.ai.pain = 3;
    await until(() => h.ai.up && h.state === 'active', 400);
    c.kill(h.uid);
    await run(4 * 60);
    if (ann) ann.announce = orig;
    check(pc.level === lv0 + 1, 'its release levels the player up', { from: lv0, to: pc.level });
    check(kinds.includes('level'), 'the level card is announced (no results card to carry it)', kinds);
    check(!kinds.includes('results'), 'no results card (victory.results false)', kinds);
    return { level: pc.level, kinds, failures };
  },

  /** The programs now and at load, the draw calls. */
  programs() {
    const { failures, check } = checker('programs');
    const st = C().stats();
    check(st.programs === st.programsAtLoad, 'no program compiled since the warm-up', { programs: st.programs, atLoad: st.programsAtLoad });
    return { programs: st.programs, atLoad: st.programsAtLoad, drawCalls: G().state().drawCalls, failures };
  },
};

// =============================================================================================
// Probes: the party fights it through (fixed step)
// =============================================================================================

/**
 * The companions in the party (Corin the ranger, Wenna the greatshield).
 * @returns {Promise<number>} members
 */
export async function party() {
  const g = G();
  for (const [id, cls] of [['corin', 'ranger'], ['wenna', 'greatshield']]) {
    if (g.party?.info()?.members.some((m) => m.id === id)) continue;
    const r = await g.party.join(id, { cls, preset: 'balanced' });
    if (!r) throw new Error(`gullet: ${id} did not join`);
  }
  await run(10);
  return S().allies.length;
}

/**
 * The player's kit: the bellwarden (the campaign's; the level swapped in again, as combat_ev.js
 * does). Resolves when the combat is back.
 */
export async function bellwarden() {
  const g = G().game;
  if (g.playerKit === 'bellwarden') return 'bellwarden';
  g.playerKit = 'bellwarden';
  G().engine.manualStep = false;
  await g.swapLevel(g.level, { source: g.source });
  await ready();
  return S().pc.kit.id;
}

/**
 * The bot of a probe, one frame: up — at the head; else at an arm up through the ice; else toward
 * the gold glint, else (with a `home`) back toward it. Skills when they are ready; a careless one
 * walks through the telegraphs, a careful one (`dodge`) rolls out of any it stands in; with
 * `draught` it drinks one below 40 % HP while it has one.
 * @param {{ k: number, dodge: boolean, draught?: boolean, home?: { x: number, z: number }|null, head: any, arms: any[] }} st
 */
function botFrame(st) {
  const c = C();
  const sys = S();
  const h = st.head;
  const P = pp();
  /** @type {{ x: number, z: number, r: number }|null} */
  let goal = null;
  if (h.alive && h.ai.up && h.sprite.visible) goal = { x: h.position.x, z: h.position.z, r: h.radius };
  else {
    let bd = Infinity;
    for (const a of st.arms) {
      if (!a.alive || !a.ai || a.ai.under) continue;
      if (!a.sprite.visible || a.guarded) continue;
      const d = Math.hypot(a.position.x - P.x, a.position.z - P.z);
      if (d < bd) { bd = d; goal = { x: a.position.x, z: a.position.z, r: a.radius }; }
    }
    if (!goal && h.ai.move === 'surface' && h.state === 'windup') goal = { x: h.ai.sx, z: h.ai.sz, r: 2.2 };
  }
  const pl = sys.pc;
  if (st.dodge && pl.action == null && sys._mk.some((m) => m.h >= 0 && m.owner && m.owner !== 'core' && inMarker(m.spec, P.x, P.z))) {
    c.press('dodge');
  }
  if (st.draught && pl.action == null && pl.potions > 0 && pl.draughtCd <= 0 && pl.hp < pl.hpMax * 0.4) c.press('draught');
  if (!goal && st.home && Math.hypot(st.home.x - P.x, st.home.z - P.z) > 2.5) {
    // nothing to hit: back toward the middle (no swing, no skill)
    const l = Math.hypot(st.home.x - P.x, st.home.z - P.z);
    c.aim(null);
    c.move((st.home.x - P.x) / l, (st.home.z - P.z) / l);
    return;
  }
  if (!goal) {
    c.move(0, 0);
    return;
  }
  c.aim(goal.x, goal.z);
  const d = Math.hypot(goal.x - P.x, goal.z - P.z) - goal.r;
  if (st.k % 6 === 0 && pl.action == null) {
    const cd = pl.cooldowns;
    if (pl.mp >= 30 && cd[2] <= 0 && d < 2.5) c.press('skill3');
    else if (pl.mp >= 16 && cd[0] <= 0 && d < 2.2) c.press('skill1');
    else if (pl.mp >= 12 && cd[1] <= 0 && d < 7) c.press('skill2');
  }
  if (d > 1.3) {
    const l = Math.hypot(goal.x - P.x, goal.z - P.z) || 1;
    c.move((goal.x - P.x) / l, (goal.z - P.z) / l);
  } else {
    c.move(0, 0);
    if (st.k % 10 === 0) c.press('attack');
  }
}

/** Is (x, z) inside a marker's shape (circle, sector, lane)? */
function inMarker(m, x, z) {
  const dx = x - m.x;
  const dz = z - m.z;
  if (m.shape === 'circle') return Math.hypot(dx, dz) <= m.r + 0.3;
  if (m.shape === 'sector') {
    const d = Math.hypot(dx, dz);
    if (d > m.r + 0.3) return false;
    const l = Math.hypot(m.dirX, m.dirZ) || 1;
    return (dx * m.dirX + dz * m.dirZ) / l >= d * Math.cos((m.halfAngle * Math.PI) / 180);
  }
  if (m.shape === 'lane') {
    const l = Math.hypot(m.dirX, m.dirZ) || 1;
    const along = (dx * m.dirX + dz * m.dirZ) / l;
    const across = Math.abs(-dx * m.dirZ + dz * m.dirX) / l;
    return along >= -0.3 && along <= m.len + 0.3 && across <= m.width / 2 + 0.3;
  }
  return false;
}

/** The probe running (`probe` starts it, `probeMore` goes on with it). @type {any} */
let PR = null;

/**
 * The fight through, fixed step, from its rise to its release (or `seconds` of fight): the party of
 * three at `level`; `mode` 'flawless' (the player in god mode: no hit taken — the time a perfect
 * fight gives), 'careful' (it rolls out of the telegraphs it stands in) or 'careless' (it does not:
 * HP topped up below 40 %, each top-up counted). It runs at most `budget` ms of the page's time per
 * call (a harness eval has 180 s): `{ done: false }` — call `probeMore()` until it is done. What it
 * took: the seconds, by phase, the time it was up, the damage by whom (and per second up), the
 * surfacings, slams and cut arms, the player's and the companions' hurts and downs, each companion's
 * damage to the head (`allyDmg`); with `trace` also what the companions did while the head was up
 * (`trace`: `traceSummary`).
 * @param {{ seed?: number, seconds?: number, mode?: 'flawless'|'careful'|'careless', level?: number, every?: number, budget?: number, trace?: boolean }} [o]
 */
export async function probe({ seed = 1, seconds = 240, mode = 'careful', level = 7, every = 8, budget = 120000, trace = false } = {}) {
  const c = C();
  const sys = S();
  if (PR) probeStop();
  G().story.set('gb-rise', 0);
  await run(2);
  c.seed(seed);
  c.reset();
  c.setPlayer({ level, potions: 0 });
  c.god(mode === 'flawless');
  c.allyGod(false);
  for (const a of sys.allies) c.allySet(a.id, { hp: 99999, mp: 99999 });
  G().teleport(BAY.gullet.x, BAY.gullet.z + 6);
  await run(4);
  G().story.set('gb-rise', 1);
  probeStart({ seed, mode, level, every, seconds, topUp: mode !== 'flawless', draughts: false, home: null, trace });
  return probeMore(budget);
}

/**
 * The probe's record and listeners (`probe`, `arena`).
 * @param {{ seed: number, mode: string, level: number, every: number, seconds: number, topUp: boolean, draughts: boolean, home: { x: number, z: number }|null, trace?: boolean }} o
 */
function probeStart({ seed, mode, level, every, seconds, topUp, draughts, home, trace = false }) {
  const sys = S();
  const h = head();
  PR = {
    seed, mode, level, every, N: Math.round(seconds * 60), frames: 0, start: -1, h, sys, topUp, potions: sys.pc.potions,
    dmg: { player: 0, allies: 0 }, byAlly: {}, hurts: { player: 0, allies: 0 }, upFrames: 0, surfacings: 0, slams: 0, cuts: 0, saves: 0, wasUp: false,
    trace: trace ? {} : null,
    down: {}, downs: [], knock: [], src: { knockdowns: 0, shards: 0, holes: 0, other: 0 },
    st: { k: 0, dodge: mode === 'careful', draught: draughts, home, head: h, arms: arms() },
  };
  PR.on = {
    hit: (t, d, crit, src) => {
      if (t === h) PR.dmg.player += d;
      // what hurt the player: the knockdowns (slams, sweeps), the shards, the holes, the rest (bursts, ink)
      if (t === 'player') PR.src[src === 'hazard' ? 'holes' : src === 'projectile' ? 'shards' : sys.pc.action === 'knockdown' ? 'knockdowns' : 'other'] += d;
    },
    allyHit: (id, e, d) => {
      if (e !== h) return;
      PR.dmg.allies += d;
      PR.byAlly[id] = (PR.byAlly[id] ?? 0) + d;
    },
    playerHurt: (d) => {
      PR.hurts.player += d;
      if (sys.pc.action === 'knockdown') PR.knock.push(d);
    },
    allyHurt: (id, d) => { PR.hurts.allies += d; },
    kill: (e) => { if (e.kind === 'tentacle' && h.alive) PR.cuts++; },
  };
  for (const k in PR.on) sys.events.on(k, PR.on[k]);
}

/** Go on with the probe running (at most `budget` ms of the page's time). */
export async function probeMore(budget = 120000) {
  if (!PR) return { done: true };
  if (PR.result) return PR.result;
  const g = G();
  const c = C();
  const { h, sys } = PR;
  const t0 = performance.now();
  for (; PR.frames < PR.N && h.alive && sys.pc.alive; PR.frames++) {
    PR.st.k = PR.frames;
    // (the level's or the region's banner off the fight's frames, as guardians.js: the screenshots
    // after a probe show the fight)
    if (g.game.ui.banner.visible) g.game.ui.banner.hide(true);
    if (PR.start < 0 && sys.bossFight === h) {
      PR.start = PR.frames;
      if (PR.keep) PR.atStart = snap(PR);
    }
    if (PR.start >= 0 || PR.st.home) botFrame(PR.st);
    g.engine.step(1 / 60, { render: PR.frames % PR.every === 0 });
    if (h.ai.up) PR.upFrames++;
    if (h.ai.up && !PR.wasUp) PR.surfacings++;
    PR.wasUp = h.ai.up;
    for (const a of PR.st.arms) {
      if (!a.ai) continue;
      if (a.ai.struck && !a.ai._probed) { a.ai._probed = true; PR.slams++; }
      if (!a.ai.struck) a.ai._probed = false;
    }
    for (const a of sys.allies) {
      const d = !!a.down;
      if (d && !PR.down[a.id]) PR.downs.push(`${a.id}@${((PR.frames - Math.max(0, PR.start)) / 60).toFixed(0)}`);
      PR.down[a.id] = d;
    }
    if (PR.trace && PR.start >= 0 && PR.frames % 6 === 0) traceAllies(PR);
    if (PR.topUp && sys.pc.alive && sys.pc.hp < sys.pc.hpMax * 0.4) {
      c.setPlayer({ hp: 99999 });
      PR.saves++;
    }
    if (PR.frames % 60 === 59) {
      await tick();
      if (performance.now() - t0 > budget) return { done: false, seconds: +((PR.frames - Math.max(0, PR.start)) / 60).toFixed(1), hp: Math.round(h.hp), phase: h.phase };
    }
  }
  const r = PR;
  probeStop();
  const fight = r.start >= 0 ? (r.frames - r.start) / 60 : 0;
  const bs = c.state().boss;
  const kn = r.knock.length ? [Math.min(...r.knock), Math.max(...r.knock)] : null;
  r.result = {
    done: true, seed: r.seed, mode: r.mode, level: r.level, kit: sys.pc.kit.id, killed: !h.alive, alive: sys.pc.alive,
    won: !h.alive && sys.pc.alive && fight <= 120, seconds: +fight.toFixed(1), hpLeft: Math.round(h.hp), phase: h.phase,
    phaseTimes: bs?.phaseTimes?.map((t) => +t.toFixed(1)) ?? null,
    up: +(r.upFrames / 60).toFixed(1), surfacings: r.surfacings, slams: r.slams, cuts: r.cuts,
    dmg: { player: Math.round(r.dmg.player), allies: Math.round(r.dmg.allies) },
    dpsUp: r.upFrames ? +((r.dmg.player + r.dmg.allies) / (r.upFrames / 60)).toFixed(1) : 0,
    hurts: { player: Math.round(r.hurts.player), allies: Math.round(r.hurts.allies) }, hurtBy: r.src, knockdowns: r.knock.length, knockRange: kn,
    saves: r.saves, draughts: r.potions - sys.pc.potions, allies: sys.allies.length, allyDowns: r.downs,
    allyDmg: Object.fromEntries(Object.entries(r.byAlly).map(([k, v]) => [k, Math.round(v)])),
  };
  if (r.trace) r.result.trace = traceSummary(r.trace);
  if (r.atStart) r.result.atStart = r.atStart;
  if (r.keep) keep({ ...r.result, scene: r.scene });
  PR = r;
  return r.result;
}

/**
 * One sample of the companions (every 6th frame of a traced probe), by the head's state — up (risen,
 * or broken) or under: what each does (its AI's `mode`, its action, its target's kind), how far it
 * stands from the head's edge, whether it stands in open water and whether the head is its candidate.
 * @param {any} pr
 */
function traceAllies(pr) {
  const h = pr.h;
  const up = h.alive && h.ai.up && (h.state === 'active' || h.state === 'broken');
  const T = (pr.trace[up ? 'up' : 'under'] ??= { n: 0, ally: {} });
  T.n++;
  const holes = h.ai.holes ?? [];
  const bump = (o, k) => { o[k] = (o[k] ?? 0) + 1; };
  for (const a of pr.sys.allies) {
    const s = (T.ally[a.id] ??= { mode: {}, act: {}, tgt: {}, dist: 0, inHole: 0, cand: 0, reach: 0, reloc: 0, skip: 0 });
    const p = a.member.position;
    bump(s.mode, a.mode);
    bump(s.act, a.action ?? '-');
    bump(s.tgt, a.target ? String(a.target.kind) : '-');
    const d = Math.hypot(p.x - h.position.x, p.z - h.position.z);
    s.dist += d - h.radius;
    if (holes.some((o) => !(up && o === h.ai.spotHole) && Math.hypot(p.x - o.x, p.z - o.z) < o.r + 0.3)) s.inHole++;
    if (a._candidate(h)) s.cand++;
    if (a.role === 'melee' ? d <= a.kit.reach + h.radius : d <= a._range() - 0.4) s.reach++;
    if (a._reloc) s.reloc++;
    if (a._skip.has(h)) s.skip++;
  }
}

/** The trace as shares (%) per state of the head and companion. @param {any} t */
function traceSummary(t) {
  /** @type {Record<string, any>} */
  const out = {};
  for (const [key, T] of Object.entries(t)) {
    const n = T.n;
    const pct = (o) => Object.fromEntries(Object.entries(o).sort((a, b) => Number(b[1]) - Number(a[1])).map(([k, v]) => [k, Math.round((100 * Number(v)) / n)]));
    out[key] = { samples: n };
    for (const [id, s] of Object.entries(T.ally)) {
      const v = /** @type {any} */ (s);
      const share = (k) => Math.round((100 * v[k]) / n);
      out[key][id] = { mode: pct(v.mode), act: pct(v.act), tgt: pct(v.tgt), dist: +(v.dist / n).toFixed(1), inHole: share('inHole'), cand: share('cand'), reach: share('reach'), reloc: share('reloc'), skip: share('skip') };
    }
  }
  return out;
}

/** The probe's listeners off, the bot's input released. */
function probeStop() {
  if (!PR) return;
  for (const k in PR.on) PR.sys.events.off(k, PR.on[k]);
  C().move(null);
  C().aim(null);
  PR = null;
}

// =============================================================================================
// The real arena (EV-22): Saltcombe's Harbour Basin on a new journey from the start preset
// `tides-gullet` — game.html?campaign=bells-of-evermere&autostart=1&new=1&story=tides-gullet
// (sandbox/gullet.arena.json); one fight per page load (the basin's event runs once)
// =============================================================================================

/**
 * The basin (tools/evermere/saltcombe.mjs): the mooring rock the head rises by (its arena ±12 × ±9
 * around it, the gate on the west edge), a point in the event rect `sc_basin` that raises it, the
 * arena's middle west of the rock (where the bot waits when there is nothing to hit), the beach
 * wolves' home — moved off the arena's edge (EV-22·b, author-regions' change: until it lands the
 * probe moves them itself) — and the groups a journey has fought before the basin's event can fire
 * (`cleared`): the mole's two Hushguard, whose home is the preset's entrance `sc-mole` itself, and
 * the boarding's swarm, which the preset's `sc-boarding` brings in rushing the party. The preset
 * starts the party amid both: the skirmish the page played in real time before `ready` went on
 * behind the scene and into the fight — the guards walked home past the mole's end (their push
 * moved the player when the scene let go: KNOWN_ISSUES COMBAT-31) and came back at the party.
 */
export const BASIN = Object.freeze({
  rock: Object.freeze({ x: 78, z: 47 }),
  enter: Object.freeze({ x: 64, z: 47.5 }),
  middle: Object.freeze({ x: 73, z: 47.5 }),
  wolves: Object.freeze({ group: 'sc_wolves_beach', from: [92.6, 43], to: [98, 41] }),
  cleared: Object.freeze(['sc_guards_mole', 'sc_swarm']),
});

/**
 * The campaign's Saltcombe on manual stepping, the story's choices answered, its arrival run
 * through; the party (the preset's Corin and Wenna; joined here if it brought none); the beach
 * wolves at their new home.
 */
export async function basin() {
  const r = await ready(120000);
  const g = G();
  g.story.auto(true);
  // (the arrival's `rally-*` events join the preset's companions: wait for them, so a join here
  // never races one of theirs)
  const inParty = () => g.party?.info()?.members.length ?? 0;
  // (in steps of 8 frames with real time between them: what the arrival waits for on the wall clock
  // — the party's chunk, a fade — arrives meanwhile, so it is over before the fight whatever the
  // load left of it; stepped without a pause it could still run into the fight)
  const idle = () => !g.game.busy && !g.story.info().running && !g.story.info().queued.length && inParty() >= 2;
  let settled = -1;
  for (let k = 0, t0 = performance.now(); performance.now() - t0 < 60000; k++) {
    if (idle()) { settled = k * 8; break; }
    await run(8, undefined, 8);
    await new Promise((res) => setTimeout(res, 40));
  }
  await run(30);
  const members = g.party?.info()?.members.map((m) => m.id) ?? [];
  let moved = 0;
  const [fx, fz] = BASIN.wolves.from;
  const [tx, tz] = BASIN.wolves.to;
  for (const e of S().enemies) {
    // (only while they still stand at the old home: once the level moves them, nothing to do)
    if (e.groupId !== BASIN.wolves.group || Math.hypot(e.home.x - fx, e.home.z - fz) > 3) continue;
    C().place(e.uid, tx + (e.home.x - fx), tz + (e.home.z - fz));
    moved++;
  }
  const allies = await party();
  return { ...r, level: g.game.level?.name, settled, members, allies, moved, gullet: !!head() };
}

/**
 * Raise it: the player into the basin's event rect, its scene through (the intro plays in the
 * ambient step, the card, Corin's line). The frames the scene took, −1 when none ran.
 */
async function raise() {
  const g = G();
  // (the player arriving there idle, facing the basin, and the companions beside it, whatever the
  // arrival left: the scene's walks start alike in every run)
  g.game.player.arrive({ x: BASIN.enter.x, z: BASIN.enter.z, facing: 'right' });
  g.teleport(BASIN.enter.x, BASIN.enter.z);
  for (const a of S().allies) a.placeAt(BASIN.enter.x - 1.2, BASIN.enter.z + (a.id === 'corin' ? -1.4 : 1.4));
  const began = await until(() => g.game.busy, 240, 8);
  if (began < 0) return -1;
  return until(() => !g.game.busy && !g.story.info().running, 4800, 8);
}

/**
 * The fight on the real arena (EV-22's check): the party at `level` (the companions level with the
 * player), the scene through, then the bot from the mole's end: 'flawless' (god mode), 'careful'
 * (it rolls out of telegraphs) or 'careless' (it does not) — no top-ups here: the careless and
 * careful bots drink a draught below 40 % HP while they have one (`potions`), and a death ends the
 * fight (`won`: released alive within 120 s). Every run starts alike whatever the page did in
 * real time before `ready` (`verdict`): the seed, then the combat's whole `reset` — every foe home
 * and asleep, the player's kit and the companions fresh, no projectile, marker, pickup or
 * engagement left, the frame and clock counters at zero — and the groups of `BASIN.cleared` fallen
 * (`markFoesFallen`, as a save that fought them: no drop, no XP), so the fight is Old Gullet's
 * alone. The result's `atStart` is the fight's state when it began (to compare runs). Resumable
 * like `probe` (`probeMore`).
 * @param {{ seed?: number, mode?: 'flawless'|'careful'|'careless', level?: number, potions?: number, seconds?: number, every?: number, budget?: number, trace?: boolean }} [o]
 */
export async function arena({ seed = 1, mode = 'careless', level = 7, potions = 4, seconds = 150, every = 30, budget = 120000, trace = false } = {}) {
  const c = C();
  const sys = S();
  if (PR) probeStop();
  c.seed(seed);
  // (the combat as at load — the foes home and asleep with their timers and targets, the player's
  // kit and the companions fresh, the counters at zero: what thinks on every n-th frame thinks on
  // the same frames in every run —, then the foes on the way to the basin fallen: what the page
  // played in real time before `ready` leaves nothing in the fight; the reset arms the swarm
  // again, and its fallen do not wake)
  c.reset();
  sys.markFoesFallen(sys.enemies.filter((e) => BASIN.cleared.includes(e.groupId)).map((e) => e.uid));
  c.setPlayer({ level, xp: 0, potions });
  c.setPlayer({ hp: 99999, mp: 99999 });
  c.god(mode === 'flawless');
  c.allyGod(false);
  for (const a of sys.allies) c.allySet(a.id, { hp: 99999, mp: 99999 });
  const seeded = { frame: sys.frame, draws: countDraws() };
  const scene = await raise();
  if (scene < 0) throw new Error('gullet: the basin\'s scene did not run');
  probeStart({ seed, mode, level, every, seconds, topUp: false, draughts: mode !== 'flawless', home: BASIN.middle, trace });
  PR.scene = +(scene / 60).toFixed(1);
  PR.keep = true;
  PR.seeded = { ...seeded, scene: [Math.round(pp().x * 1e4) / 1e4, Math.round(pp().z * 1e4) / 1e4, sys.frame - seeded.frame] };
  const r = await probeMore(budget);
  return { ...r, scene: PR?.scene };
}

/**
 * Count the draws of the combat's RNG and the head's from now (the seed just set): `{ sys, head }`,
 * read by `snap`.
 */
function countDraws() {
  const n = { sys: 0, head: 0 };
  /** @param {any} rng @param {'sys'|'head'} k */
  const wrap = (rng, k) => {
    if (!rng?._next) return;
    const f = rng._next;
    rng._next = () => { n[k]++; return f(); };
  };
  wrap(S().rng, 'sys');
  wrap(head()?.rng, 'head');
  return n;
}

/**
 * The fight's state at its start, to compare between arena runs of one seed (an arena result's
 * `atStart`): the combat frames and the RNG draws since the seed, the head (`boss.info()`), the
 * player and the companions (place, HP, what they do).
 * @param {any} pr the probe
 */
function snap(pr) {
  const sys = S();
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const P = pp();
  return {
    frames: pr.seeded ? sys.frame - pr.seeded.frame : null,
    // (the player's place and the frames since the seed when the scene let go)
    sceneEnd: pr.seeded?.scene ?? null,
    draws: pr.seeded ? { ...pr.seeded.draws } : null,
    clock: r3(sys.clock),
    head: C().boss.info(),
    player: [r3(P.x), r3(P.z), Math.round(sys.pc.hp), Math.round(sys.pc.mp), sys.pc.action ?? '-'],
    allies: sys.allies.map((a) => [a.id, r3(a.member.position.x), r3(a.member.position.z), a.mode ?? '', a.action ?? '-', r3(a.atkCd ?? -1), r3(a.skillCd ?? -1)]),
  };
}

/** The head's (and its arms') live telegraphs of one shape: their specs. @param {string} shape */
function headMarks(shape) {
  return S()._mk.filter((m) => m.h >= 0 && m.owner && m.owner !== 'core' && m.spec.shape === shape).map((m) => m.spec);
}

/**
 * EV-22 (D15) — the telegraphs on the bay's ice, read off the canvas. Stages one in the fight: 'burst'
 * (the ice burst's circles at `prog` of their fill) or 'ink' (phase 2: the frost-ink's cone in a
 * window, at `prog` of its wind-up), freezes the foes, renders one frame and reads it: the median
 * luminance (0–255, Rec. 709 on the sRGB canvas) of the fill inside the shape against the ice around
 * it (points off the rim, the holes and every character) — as built, then the same telegraphs
 * re-styled as each of `compare` (the old `frost`, the stock `enemy`) on the same frame. Leaves the
 * foes frozen and the last style drawn (`restyle` / `thaw` after the screenshots).
 * @param {{ what?: 'burst'|'ink', compare?: MarkerStyle[], prog?: number }} [o]
 */
export async function contrast({ what = 'burst', compare = ['frost', 'enemy'], prog = 0.6 } = {}) {
  const g = G();
  const c = C();
  const sys = S();
  const h = head();
  c.freezeAI(false);
  c.god(true);
  c.allyGod(true);
  if (sys.bossFight !== h) {
    if (h.state === 'dormant' && await raise() < 0) throw new Error('gullet: no fight');
    g.teleport(BASIN.middle.x, BASIN.middle.z);
    await until(() => sys.bossFight === h && h.state === 'engage', 900, 4);
  }
  if (what === 'burst') {
    await until(() => h.state === 'engage' && !h.ai.up && headMarks('circle').length === 0, 900, 4);
    force('burst');
    await until(() => headMarks('circle').some((m) => m.progress >= prog), 240);
  } else {
    if (h.phase < 2) c.bossPhase(2);
    await until(() => h.state === 'engage', 600, 4);
    h.ai.pain = 3;
    await until(() => h.ai.up && h.state === 'active', 600);
    g.teleport(h.position.x + 0.6, h.position.z + 4.2);
    await until(() => h.ai.ink === 'wind' && headMarks('sector').some((m) => m.progress >= prog), 200);
  }
  force(null);
  c.freezeAI(true);
  const shapes = headMarks(what === 'burst' ? 'circle' : 'sector').map((m) => ({ ...m }));
  /** @type {Record<string, any>} */
  const out = { what, style: shapes[0]?.style ?? null, prog: shapes.length ? +shapes[0].progress.toFixed(2) : null, shapes: shapes.length, built: sampleIce(shapes) };
  for (const st of compare) {
    restyle(st);
    out[st] = sampleIce(shapes);
  }
  const { failures, check } = checker('contrast');
  check(shapes.length > 0 && out.built.n[0] >= 6 && out.built.n[1] >= 12, `the ${what}'s telegraph staged and read`, out.built);
  check(out.built.diff >= 25, `the ${what}'s fill ≥ 25 / 255 off the ice's luminance (EV-22)`, out.built);
  out.failures = failures;
  return out;
}

/**
 * Re-style the live telegraphs of the head and its arms (frozen by `contrast`) and draw a frame.
 * @param {MarkerStyle} style
 */
export function restyle(style) {
  const sys = S();
  let n = 0;
  for (const m of sys._mk) {
    if (m.h < 0 || !m.owner || m.owner === 'core') continue;
    m.spec.style = style;
    sys.markers.set(m.h, m.spec);
    n++;
  }
  G().engine.step(1 / 60, { render: true });
  return n;
}

/** The foes on again after `contrast`. */
export function thaw() {
  C().freezeAI(false);
  return true;
}

/** Where the arena runs' results wait across the suite's page loads (this browser profile only). */
const KEPT = 'luminati.check.gulletArena';

/** @param {any} r an arena run's result */
function keep(r) {
  try {
    const a = JSON.parse(localStorage.getItem(KEPT) || '[]');
    a.push(r);
    localStorage.setItem(KEPT, JSON.stringify(a));
  } catch { /* (no storage: the verdict sees none) */ }
}

/** Forget the kept runs (the suite's first step). */
export function forget() {
  try { localStorage.removeItem(KEPT); } catch { /* none */ }
  return true;
}

/**
 * EV-22's verdict over the kept arena runs: the careless bot wins (released, alive, ≤ 120 s) at
 * least `careless` of its seeds; the flawless fights average `flawless` s (≈ 80), none of them
 * shorter than 55 s or longer than 110 s; and every fight started from one place (the runs'
 * `atStart.sceneEnd` alike: the scene lets go of the player at the same point on every page load).
 * A table of the runs.
 *
 * The runs replay exactly, as the bay's `probe` does: `arena` starts each fight from the combat's
 * whole reset with the mole's guards and the boarding's swarm fallen (`BASIN.cleared`), so a seed
 * gives the same fight to the frame on every page load (before that the preset's skirmish went on
 * into the fight, KNOWN_ISSUES COMBAT-31: single fights moved by up to 14 s between page loads and
 * the flawless mean of a suite run by 71.7–79.7 s). The gate is the 80 s target ± 10 % (EVERMERE
 * §13 #45), not room for variants: seeds 1–3 give 74.2, 74.1 and 82.6 s (mean 77.0); seeds 1–10
 * 74.1–89.7 s, mean 79.4, sd 4.7 (2026-10-28): when a combat change reshuffles the fights, a mean
 * of three moves by ± 2.7 s (one sd), and the band lies 2.7–3.2 such sd either side of the ten
 * seeds' mean. The careless bot won seeds 1–6 at 72.0–93.0 s.
 * @param {{ careless?: number, flawless?: [number, number] }} [o]
 */
export function verdict({ careless = 2, flawless = [72, 88] } = {}) {
  const { failures, check } = checker('verdict');
  /** @type {any[]} */
  let runs = [];
  try { runs = JSON.parse(localStorage.getItem(KEPT) || '[]'); } catch { runs = []; }
  const cl = runs.filter((r) => r.mode === 'careless');
  const fl = runs.filter((r) => r.mode === 'flawless');
  const won = cl.filter((r) => r.won).length;
  check(cl.length >= 3, 'three careless seeds ran', cl.length);
  check(won >= careless, `the careless bot wins ≥ ${careless} / ${cl.length} seeds within 120 s`, cl.map((r) => [r.seed, r.won, r.seconds]));
  const mean = fl.length ? fl.reduce((n, r) => n + r.seconds, 0) / fl.length : NaN;
  check(fl.length >= 1 && fl.every((r) => r.killed && r.seconds >= 55 && r.seconds <= 110) && mean >= flawless[0] && mean <= flawless[1],
    `flawless: a mean of ${flawless[0]}–${flawless[1]} s, each 55–110 s`, { mean: +mean.toFixed(1), runs: fl.map((r) => [r.seed, r.seconds]) });
  // (one start for all: what the page did in real time before `ready` reaches no fight)
  const starts = [...new Set(runs.map((r) => JSON.stringify(r.atStart?.sceneEnd ?? null)))];
  check(runs.length >= 1 && starts.length === 1 && starts[0] !== 'null', 'every fight starts from one place (atStart.sceneEnd alike)', starts);
  const row = (r) => ({ mode: r.mode, seed: r.seed, won: r.won, s: r.seconds, phases: r.phaseTimes, hpLeft: r.hpLeft, draughts: r.draughts, knock: r.knockdowns, knockRange: r.knockRange, hurt: r.hurts.player, hurtBy: r.hurtBy, allyDowns: r.allyDowns, dmg: r.dmg });
  return { careless: `${won} / ${cl.length}`, flawless: fl.map((r) => r.seconds), flawlessMean: +mean.toFixed(1), sceneEnd: starts.length === 1 ? JSON.parse(starts[0]) : starts, runs: runs.map(row), failures };
}

/**
 * Render a frame and read the canvas at world points: inside the shapes' fill (within `progress`
 * of their radius, off the rim) vs the ice around them. @param {any[]} shapes marker specs
 */
function sampleIce(shapes) {
  const eng = G().engine;
  const sys = S();
  const h = head();
  const cam = eng.camera;
  const V = /** @type {any} */ (cam.position.constructor);
  /** @type {[number, number, number][]} the things that are not ice: characters, holes */
  const blockers = [];
  const P = sys.player.position;
  blockers.push([P.x, P.z, 1.1]);
  for (const a of sys.allies) blockers.push([a.position.x, a.position.z, 1.1]);
  for (const e of sys.enemies) if (e.alive && e.sprite.visible) blockers.push([e.position.x, e.position.z, (e.radius || 0.6) + 0.8]);
  // (a hole's water and its broken rim: ~25 / 16 texels of its pool frame)
  for (const o of h.ai.holes) blockers.push([o.x, o.z, o.big ? 2.4 : 1.7]);
  const clear = (x, z) => blockers.every(([bx, bz, br]) => Math.hypot(x - bx, z - bz) > br);
  const inShape = (s, x, z, grow) => {
    const dx = x - s.x;
    const dz = z - s.z;
    const d = Math.hypot(dx, dz);
    if (d > s.r + grow) return false;
    if (s.shape === 'circle') return true;
    const l = Math.hypot(s.dirX, s.dirZ) || 1;
    return (dx * s.dirX + dz * s.dirZ) / l >= d * Math.cos(((s.halfAngle + 12) * Math.PI) / 180);
  };
  /** @type {[number, number][]} */
  const inside = [];
  /** @type {[number, number][]} */
  const outside = [];
  for (const s of shapes) {
    const fr = s.r * Math.min(1, s.progress);
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * Math.PI * 2;
      if (s.shape === 'circle') {
        for (const f of [0.2, 0.45, 0.7]) inside.push([s.x + Math.sin(a) * fr * f, s.z + Math.cos(a) * fr * f]);
        for (const d of [s.r + 0.7, s.r + 1.1, s.r + 1.5]) outside.push([s.x + Math.sin(a) * d, s.z + Math.cos(a) * d]);
      } else {
        const l = Math.hypot(s.dirX, s.dirZ) || 1;
        const base = Math.atan2(s.dirX / l, s.dirZ / l);
        const t = k / 47;
        const d = fr * (0.35 + (0.5 * (k % 4)) / 3);
        const ain = base + (t - 0.5) * 1.2 * ((s.halfAngle * Math.PI) / 180);
        inside.push([s.x + Math.sin(ain) * d, s.z + Math.cos(ain) * d]);
        const side = k % 2 ? 1 : -1;
        const aout = base + side * (((s.halfAngle + 22 + 30 * t) * Math.PI) / 180);
        outside.push([s.x + Math.sin(aout) * d, s.z + Math.cos(aout) * d]);
      }
    }
  }
  const ins = inside.filter(([x, z]) => clear(x, z));
  const outs = outside.filter(([x, z]) => clear(x, z) && !shapes.some((s) => inShape(s, x, z, 0.5)));
  eng.step(1 / 60, { render: true });
  const cv = eng.renderer.domElement;
  const w = cv.width;
  const ht = cv.height;
  const c2 = document.createElement('canvas');
  c2.width = w;
  c2.height = ht;
  const x2 = /** @type {CanvasRenderingContext2D} */ (c2.getContext('2d', { willReadFrequently: true }));
  x2.drawImage(cv, 0, 0);
  const img = x2.getImageData(0, 0, w, ht).data;
  const v = new V();
  /** @param {[number, number]} p @returns {number[]|null} the pixel's sRGB there */
  const px = ([x, z]) => {
    v.set(x, sys.groundAt(x, z) + 0.03, z).project(cam);
    const sx = Math.round(((v.x + 1) / 2) * (w - 1));
    const sy = Math.round(((1 - v.y) / 2) * (ht - 1));
    if (sx < 0 || sy < 0 || sx >= w || sy >= ht) return null;
    const i = (sy * w + sx) * 4;
    return [img[i], img[i + 1], img[i + 2]];
  };
  /** @param {number[]} c */
  const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  /** @param {number[]} a */
  const med = (a) => {
    const s = a.slice().sort((p, q) => p - q);
    return s.length ? s[Math.floor(s.length / 2)] : NaN;
  };
  const pi = /** @type {number[][]} */ (ins.map(px).filter((q) => q !== null));
  const po = /** @type {number[][]} */ (outs.map(px).filter((q) => q !== null));
  const fill = med(pi.map(lum));
  const ice = med(po.map(lum));
  const rgb = (/** @type {number[][]} */ p) => [0, 1, 2].map((k) => Math.round(med(p.map((c) => c[k]))));
  return { fill: +fill.toFixed(1), ice: +ice.toFixed(1), diff: +Math.abs(ice - fill).toFixed(1), rgb: [rgb(pi), rgb(po)], n: [pi.length, po.length] };
}

// =============================================================================================
// Frames for the screenshots (the camera as the game frames a fight on ice, cinematic look)
// =============================================================================================

/**
 * Put the camera on the fight: yaw 0, `pitch`, `dist` from a point between the player and (x, z).
 * @param {number} x @param {number} z @param {number} [pitch] @param {number} [dist]
 */
export function frame(x, z, pitch = 40, dist = 22) {
  const g = G();
  g.rig.setAngles(0, pitch);
  g.rig.distanceTarget = dist;
  g.rig.snap?.();
  return { x, z };
}

/**
 * Stage a moment for a screenshot (stepped: it reproduces): 'burst' the intro's burst, 'slam' an
 * arm reared over the crack, 'holes' the holes after an ice burst, 'up' the head up in its window,
 * 'lasting' phase 2's holes with two arms, 'release' the head sinking freed.
 * @param {'burst'|'slam'|'holes'|'up'|'lasting'|'release'} what
 */
export async function moment(what) {
  const c = await fresh({ x: BAY.gullet.x - 1, z: BAY.gullet.z + 7 });
  c.allyGod?.(true);
  const h = head();
  if (what === 'burst') {
    G().story.set('gb-rise', 1);
    await until(() => h.state === 'intro' && h.fr >= 60, 140);
  } else {
    G().story.set('gb-rise', 1);
    await until(() => h.state === 'engage', 400);
    if (what === 'slam') {
      force('slam');
      await until(() => armsUp().some((a) => a.state === 'windup' && a.fr >= 40), 160);
    } else if (what === 'holes') {
      force('burst');
      await until(() => h.ai.bursts.length > 0, 90);
      force(null);
      await until(() => h.ai.bursts.length === 0, 80);
      await run(20);
    } else if (what === 'up' || what === 'release') {
      h.ai.pain = 3;
      await until(() => h.ai.up && h.state === 'active' && h.fr >= 30, 300);
      if (what === 'release') {
        c.kill(h.uid);
        await run(70);
      }
    } else if (what === 'lasting') {
      c.bossPhase(2);
      await run(4);
      for (const o of h.ai.lasting.slice(0, 2)) {
        const arm = arms().find((a) => a.ai.under && a.alive);
        if (!arm) break;
        const P = pp();
        const d = Math.hypot(P.x - o.x, P.z - o.z) || 1;
        const mod = await import('../src/game/combat/packs/evermere/tentacle.js');
        mod.orderArm(arm, { kind: 'rise', x: o.x, z: o.z, dx: (P.x - o.x) / d, dz: (P.z - o.z) / d, len: 0, windup: 0, lie: 600, ice: null }, S().ctx);
        arm.ai.hole = o;
        o.arm = arm;
      }
      force(null);
      await run(40);
    }
  }
  c.freezeAI(what !== 'release');
  await run(2);
  c.freezeAI(false);
  return { what, state: h.state, up: h.ai.up, holes: ice()?.info().holes.length ?? 0, arms: armsUp().length };
}
