/**
 * The combat core's set pieces of Vanquish the Evil Dragon (COMBAT.md §29, DRAGON_CAMPAIGN.md §6.4) —
 * a test level built in-page and the scripted checks of `sandbox/combat.vq.*.json`.
 *
 * The level (64 × 56, flat, `environment.respawn: false`, a story through one `event`):
 *  - three besieging groups at three houses (`besiege`): drakeborn (west), ashhound (east),
 *    wyrmcaller (north, by the square);
 *  - two ember imps idling east of the square;
 *  - two swarms: `wave0` (kobolds, `unless: wave0-gone`: present at load, it rushes at once) and
 *    `wave1` (whelps, `when: wave-1`: it rushes when the flag is set);
 *  - a sky dragon over the whole middle (`skyDragon`);
 *  - the dragon boss `lair` (`when: dragon-descends`, an arena and a gate in the north, its def's
 *    `introOnSpawn`) and a second boss group, Cinderheart (`golem2`, the north-east corner);
 *  - a waystone on the square, the spawn south of it, and three villagers who join as the heroes
 *    (Seraphine cleric, Lyra ice mage, Brannoc greatshield) for the taunt / ward / ally checks.
 *
 * Open it with `__luminati.playLocal(makeVqFixture(), 'combat-vq')` from the game page, or
 * `saveVqFixture()` and `game.html?level=local:combat-vq&autostart=1`. Every check is stepped
 * (`__game.combat.step`): it reproduces exactly. A failed assertion throws asynchronously (the harness
 * exits 1) and is listed in the result's `failures`.
 */
import { createEmptyLevel, addObject, setTile, normalizeLevel } from '../src/engine/level/LevelFormat.js';
import { saveLocalLevel } from '../src/engine/level/LevelStorage.js';

/** @import { Level } from '../src/engine/level/types.js' */

export const VQ_SLOT = 'combat-vq';

/** Named coordinates (world units) and ids. */
export const VQ = Object.freeze({
  spawn: { x: 32.5, z: 50.5 },
  square: { x: 32.5, z: 40.5 },
  waystone: { x: 32.5, z: 45.5, id: 'ws_square' },
  houses: [{ x: 12, z: 30 }, { x: 52, z: 30 }, { x: 32, z: 24 }],
  siegeA: { id: 'siege_a', x: 16.5, z: 34.5, besiege: [12, 30, 3.2] },
  siegeB: { id: 'siege_b', x: 48.5, z: 34.5, besiege: [52, 30, 3.2] },
  siegeC: { id: 'siege_c', x: 32.5, z: 29.5, besiege: [32, 24, 3.4] },
  wave0: { id: 'wave0', x: 8.5, z: 20.5 },
  wave1: { id: 'wave1', x: 54.5, z: 22.5 },
  imps: { id: 'imps', x: 8.5, z: 46.5 },
  sky: { minX: 6, maxX: 58, minZ: 6, maxZ: 48 },
  lair: { id: 'lair', x: 32, z: 10, uid: 'lair#0' },
  /** The lair arena: world x 22–42, z 4.5–15.5; its gate on the south edge. */
  arena: { minX: 22, maxX: 42, minZ: 4.5, maxZ: 15.5 },
  arenaOutside: { x: 32, z: 20 },
  arenaInside: { x: 32, z: 13 },
  golem2: { id: 'golem2', x: 55, z: 10, uid: 'golem2#0' },
  heroes: [
    { id: 'seraphine', x: 29.5, z: 51.5, cls: 'cleric', preset: 'cleric' },
    { id: 'lyra', x: 35.5, z: 51.5, cls: 'icemage', preset: 'scholar' },
    { id: 'brannoc', x: 32.5, z: 53.0, cls: 'greatshield', preset: 'guard' },
  ],
});

/** Enemy group: `addObject` with an explicit id and its spots. */
function group(level, id, kind, x, z, spots, extra = {}) {
  const o = addObject(level, 'enemy', x, z, { kind, count: spots.length, radius: 2, level: 9, elite: false, name: '', ...extra });
  o.id = id;
  o.spotOffsets = spots;
  return o;
}

/**
 * @returns {Level} a raw luminati-level object (normalise before use: `playLocal` does)
 */
export function makeVqFixture() {
  const L = createEmptyLevel({ name: 'Ember Proving Ground', width: 64, depth: 56, fill: 'g', level: 2, border: 2 });
  L.subtitle = 'A Test of Siege and Flame';
  Object.assign(L.environment, { timeOfDay: 12, clock: false, weather: 'clear', music: true, dust: false, respawn: false });
  L.spawn = { x: VQ.spawn.x, z: VQ.spawn.z, facing: 'up' };
  const rect = (i0, i1, j0, j1, ch) => {
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) setTile(L, i, j, ch);
  };
  // a dirt road north to the lair, the square's cobbles, the lair's floor
  rect(31, 33, 16, 53, '.');
  rect(27, 37, 37, 47, 'c');
  rect(22, 41, 5, 15, 'k');

  // ---- the houses the groups besiege ----
  for (const [i, h] of VQ.houses.entries()) {
    const o = addObject(L, 'house', h.x, h.z, { opts: { width: 4.5, depth: 3.5, seed: 3 + i } });
    o.id = `house_${i}`;
  }

  // ---- combat ----
  group(L, VQ.siegeA.id, 'drakeborn', VQ.siegeA.x, VQ.siegeA.z, [[-1.5, 0], [0, 1.2], [1.5, 0]], { besiege: VQ.siegeA.besiege });
  group(L, VQ.siegeB.id, 'ashhound', VQ.siegeB.x, VQ.siegeB.z, [[-1.5, 0], [0, 1.2], [1.5, 0]], { besiege: VQ.siegeB.besiege });
  group(L, VQ.siegeC.id, 'wyrmcaller', VQ.siegeC.x, VQ.siegeC.z, [[-1.2, 0], [1.2, 0]], { besiege: VQ.siegeC.besiege });
  group(L, VQ.wave0.id, 'kobold', VQ.wave0.x, VQ.wave0.z, [[-1, 0], [1, 0], [0, 1], [0, -1]], { swarm: true, unless: 'wave0-gone' });
  group(L, VQ.imps.id, 'emberimp', VQ.imps.x, VQ.imps.z, [[-1, 0], [1, 0]]);
  group(L, VQ.wave1.id, 'whelp', VQ.wave1.x, VQ.wave1.z, [[-1.2, 0], [1.2, 0], [0, 1.2], [0, -1.2], [0, 0]], { swarm: true, when: 'wave-1' });
  const lair = group(L, VQ.lair.id, 'dragon', VQ.lair.x, VQ.lair.z, [[0, 0]], { radius: 1, level: 10, name: 'Vorthrax', when: 'dragon-descends' });
  lair.arena = { minX: -10, maxX: 10, minZ: -5.5, maxZ: 5.5 };
  lair.gate = [-2, 5.5, 2, 5.5];
  const golem = group(L, VQ.golem2.id, 'golem', VQ.golem2.x, VQ.golem2.z, [[0, 0]], { radius: 1, level: 6, name: 'Cinderheart' });
  golem.arena = { minX: -4.5, maxX: 4.5, minZ: -4, maxZ: 4 };
  golem.gate = [-1.5, 4, 1.5, 4];
  const sky = addObject(L, 'skyDragon', 32, 27, {});
  Object.assign(sky, VQ.sky);
  sky.id = 'sky_dragon';
  const ws = addObject(L, 'waystone', VQ.waystone.x, VQ.waystone.z, { name: 'Square Waystone' });
  ws.id = VQ.waystone.id;

  // ---- the story (the level needs one: an event) and the heroes ----
  const ev = addObject(L, 'event', 5, 50, { on: 'use', run: ['toast The bell is silent.'] });
  Object.assign(ev, { minX: 4, maxX: 6, minZ: 49, maxZ: 51 });
  ev.id = 'ev_bell';
  for (const h of VQ.heroes) {
    const o = addObject(L, 'npc', h.x, h.z, { name: h.id[0].toUpperCase() + h.id.slice(1), preset: h.preset, behaviour: 'idle', facing: 'up', dialogue: ['For Sunhallow.'] });
    o.id = h.id;
  }
  return L;
}

/**
 * Save the fixture (normalised) into this browser's level storage.
 * @param {string} [slot]
 * @returns {string} the slot
 */
export function saveVqFixture(slot = VQ_SLOT) {
  const { level, warnings } = normalizeLevel(makeVqFixture());
  if (warnings.length) console.warn('[combat_vq]', warnings.join('; '));
  return saveLocalLevel(slot, level);
}

// =============================================================================================
// Helpers
// =============================================================================================

const G = () => window.__game;
const C = () => window.__game.combat;
const S = () => window.__game.combat.system;
const enemy = (uid) => S().enemies.find((e) => e.uid === uid);
const groupOf = (id) => S().enemies.filter((e) => e.groupId === id && !e.isAdd);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const r2 = (v) => +(+v).toFixed(2);

/** Wait until the game page finished loading and lock the resolution governor. */
export async function ready(timeoutMs = 90000) {
  const t0 = performance.now();
  while (!(window.__luminati && window.__luminati.loadMs && window.__game?.combat)) {
    if (performance.now() - t0 > timeoutMs) throw new Error('combat vq: the game did not load');
    await new Promise((r) => setTimeout(r, 100));
  }
  const g = window.__game;
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  return g;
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

/** Set a story flag (1) or clear it (0). */
function flag(name, on = true) {
  G().story.set(name, on ? 1 : 0);
}

/**
 * A clean, reproducible start: seed 1, the combat reset (the set pieces armed again), no
 * overrides, the player at (x, z); the swarm `wave0` gone unless `keepWave0`; frames stepped until
 * the story applied its presence.
 */
function fresh(x = VQ.spawn.x, z = VQ.spawn.z, { keepWave0 = false, freeze = false } = {}) {
  const c = C();
  flag('wave0-gone', !keepWave0);
  flag('wave-1', false);
  flag('dragon-descends', false);
  c.step(1);
  c.seed(1);
  c.reset();
  c.freezeAI(freeze);
  c.god(false);
  c.aim(null);
  c.move(null);
  G().teleport(x, z);
  c.system._wasActive = true;
  // (the heroes, once joined, hold back: no companion's spell lands in a check of the core)
  for (const m of G().party?.info()?.members ?? []) G().party.rule(m.id, 'passive');
  return c;
}

/** The story's run going on (null: none). */
const running = () => G().game.story?.run ?? null;

/**
 * A macrotask boundary (a MessageChannel message: no timer clamping): the microtasks queued so far
 * run first — a story script goes on after a `wait` only in one (its timer resolves a promise).
 */
const channel = new MessageChannel();
/** @type {(() => void)[]} */
const waiting = [];
channel.port1.onmessage = () => waiting.shift()?.();
const tick = () => new Promise((r) => {
  waiting.push(() => r(undefined));
  channel.port2.postMessage(0);
});

/**
 * Step `n` frames one at a time, letting the story's scripts go on between them (every frame:
 * reproducible). `each(i)` after each frame; false stops early. → frames stepped.
 * @param {number} n
 * @param {(i: number) => (boolean|void)} [each]
 */
async function frames(n, each) {
  for (let i = 0; i < n; i++) {
    C().step(1);
    await tick();
    if (each && each(i) === false) return i + 1;
  }
  return n;
}

/**
 * Start a story scene (`story.run(lines)`; the run starts at the next frame) → frames stepped until
 * it holds the player, −1: it never started.
 * @param {string[]} lines
 */
async function startScene(lines) {
  G().story.run(lines);
  for (let i = 0; i <= 30; i++) {
    if (running()) return i;
    C().step(1);
    await tick();
  }
  return -1;
}

/** Step until no story run holds the player (≤ `max` frames) → frames stepped, −1: still running. */
async function endScene(max = 1200) {
  for (let i = 0; i <= max; i++) {
    if (!running() && !G().game.busy) return i;
    C().step(1);
    await tick();
  }
  return -1;
}

/**
 * Run a check with the engine's loop stopped (no real-time frame between the stepped ones while it
 * awaits) and started again after.
 * @template T
 * @param {() => Promise<T>} fn
 * @returns {Promise<T>}
 */
async function stepped(fn) {
  const eng = G().engine;
  const was = eng.running;
  eng.stop();
  try {
    return await fn();
  } finally {
    if (was) eng.start();
  }
}

/**
 * The heroes join (once): `party.join` for each (a Promise each — awaited), their rules aggressive.
 * @returns {Promise<string[]>} the members' ids
 */
async function heroes() {
  const party = G().party;
  for (const h of VQ.heroes) {
    if (G().game.party?.find?.(h.id)) continue;
    await party.join(h.id, { cls: h.cls, preset: 'balanced' });
  }
  C().step(2);
  return C().allies().map((a) => a.id);
}

/** Record combat events while `fn` runs. */
function record(fn) {
  const sys = S();
  const log = { hits: [], hurts: [], kills: [], allyHurts: [], targeted: [] };
  const on = {
    hit: (t, d, crit, src) => log.hits.push({ uid: t?.uid ?? t, d, src }),
    playerHurt: (d) => log.hurts.push(d),
    kill: (e) => log.kills.push(e.uid),
    allyHurt: (id, d) => log.allyHurts.push([id, d]),
    allyTargeted: (e, id) => log.targeted.push([e.uid, id]),
  };
  for (const k in on) sys.events.on(k, on[k]);
  try {
    return { out: fn(), log };
  } finally {
    for (const k in on) sys.events.off(k, on[k]);
  }
}

// =============================================================================================
// Checks
// =============================================================================================

export const tests = {
  /**
   * The level as loaded (run first): a set piece; the swarm present at load (`wave0`) rushed the
   * player at the first active frames — every kobold aggroed, no zone, its target the player;
   * the absent groups (`wave1`, the dragon) hidden; two bosses; the sky dragon made.
   */
  load() {
    const { failures, check } = checker('load');
    const c = C();
    const sys = S();
    const st = c.state();
    const w0 = groupOf(VQ.wave0.id);
    check(st.setpiece === true, 'a set-piece level (state().combat.setpiece)', st.setpiece);
    check(w0.length === 4 && w0.every((e) => e.aggro && e.zone === -1 && e.swarm), 'the swarm present at load rushed at once: all aggroed, no zone', w0.map((e) => [e.uid, e.state, e.aggro, e.zone]));
    check(groupOf(VQ.wave1.id).every((e) => sys._hidden.has(e)) && sys._hidden.has(enemy(VQ.lair.uid)), 'the absent groups (wave1, the dragon) are hidden');
    check(sys._bosses.length === 2 && st.boss?.uid === VQ.lair.uid, 'two bosses; state().boss the first until a fight', { bosses: sys._bosses.map((b) => b.uid), boss: st.boss?.uid });
    check(Array.isArray(st.sky) && st.sky.length === 1 && st.sky[0].id === 'sky_dragon', 'state().combat.sky', st.sky);
    check(groupOf(VQ.siegeA.id).every((e) => e.besiege && e.besiege.x === 12 && e.besiege.r === 3.2), 'the besiegers carry their besieged point', groupOf(VQ.siegeA.id).map((e) => e.besiege));
    check(st.wardFrac === 0 && st.ambient === false, 'no ward, no ambient step', { ward: st.wardFrac, ambient: st.ambient });
    return { setpiece: st.setpiece, wave0: w0.map((e) => e.state), failures };
  },

  /**
   * The ambient step: a story scene holds the player near a besieging pack. The idle foes run their
   * idle (they move, their sprites play at speed 1), nobody aggroes, the sky dragon flies (its
   * update with ambient), a strike from it and an enemy arrow through the player hurt no one, the
   * combat clock stands while the sub-step counter runs; the frozen fight of a woken foe stays
   * frozen; after the scene combat is active again and the pack notices the player.
   */
  ambient: () => stepped(async () => {
    const { failures, check } = checker('ambient');
    // a woken ashhound chasing the player at the spawn (its fight freezes in the scene)
    const c = fresh(VQ.siegeB.x - 9, VQ.siegeB.z + 6);
    const sys = S();
    const pack = groupOf(VQ.siegeA.id);
    const hound = groupOf(VQ.siegeB.id)[0];
    c.god(true);
    c.wake(hound.uid);
    await frames(40);
    c.god(false);
    const sky = sys.skyDragons[0];
    const calls = { ambient: 0, active: 0, strikes: [] };
    const keep = sky.update;
    sky.update = function update(dt, ambient) {
      if (ambient) calls.ambient++;
      else calls.active++;
      if (ambient && calls.ambient % 20 === 1) {
        const p = G().player.position;
        calls.strikes.push(sys.strike({ x: p.x, z: p.z, r: 3, flat: 50, knockdown: true }));
      }
      return keep.call(this, dt, ambient);
    };
    try {
      const started = await startScene(['wait 4']);
      check(started >= 0, 'the scene starts', started);
      // in the scene: the player 3.5 u from the drakeborn pack (well within its aggro); an arrow
      // from the hound straight at the player (it must fly through)
      G().teleport(VQ.siegeA.x + 3.5, VQ.siegeA.z + 1);
      const P = G().player.position;
      const shot = sys.spawnProjectile(hound, { kind: 'arrow', x: P.x - 6, y: P.y + 0.9, z: P.z, dirX: 1, dirZ: 0, speed: 12, range: 14, radius: 0.25, mv: 1.5, kb: 1 });
      const houndAt = { x: hound.position.x, z: hound.position.z, state: hound.state };
      const hp0 = c.state().player.hp;
      const p0 = pack.map((e) => ({ x: e.position.x, z: e.position.z }));
      const clock0 = sys.clock;
      const frame0 = sys.frame;
      const seen = { ambient: 0, speeds: 0, aggro: 0, shotPassed: false };
      const sysLog = { hurts: 0, hits: 0 };
      const onHurt = () => { sysLog.hurts++; };
      const onHit = () => { sysLog.hits++; };
      sys.events.on('playerHurt', onHurt);
      sys.events.on('hit', onHit);
      try {
        await frames(200, () => {
          const s = c.state();
          if (s.ambient) seen.ambient++;
          if (pack.some((e) => e.aggro)) seen.aggro++;
          if (pack.every((e) => e.ambientRun && e.sprite.speed === 1)) seen.speeds++;
          const p = sys.projectiles.items[shot];
          if (shot >= 0 && p.alive && p.x > P.x + 0.6) seen.shotPassed = true;
        });
      } finally {
        sys.events.off('playerHurt', onHurt);
        sys.events.off('hit', onHit);
      }
      const p1 = pack.map((e) => ({ x: e.position.x, z: e.position.z }));
      const moved = Math.max(...p1.map((q, i) => dist(q, p0[i])));
      const s = c.state();
      check(seen.ambient === 200, 'the scene ran the ambient step (state().combat.ambient)', seen);
      check(seen.aggro === 0, 'no foe noticed the player during the scene', seen);
      check(seen.speeds === 200, 'the idle pack ran in the ambient step, sprites at speed 1', seen);
      check(moved > 0.3, 'the idle pack moved about (its idle)', { moved: r2(moved) });
      check(s.player.hp === hp0 && sysLog.hurts === 0 && sysLog.hits === 0, 'no one was hurt (strikes, the arrow)', { hp0, hp: s.player.hp, sysLog });
      check(seen.shotPassed, 'the arrow flew on through the player');
      check(calls.ambient === 200 && calls.strikes.length > 0 && calls.strikes.every((r) => !r.player && r.allies === 0), 'the sky dragon flew (ambient updates); its strikes hurt no one', { calls: calls.ambient, strikes: calls.strikes });
      check(sys.clock === clock0 && sys.frame >= frame0 + 200, 'the combat clock stood, the sub-steps ran', { clock0, clock: sys.clock, frames: sys.frame - frame0 });
      check(dist(hound.position, houndAt) < 1e-6 && hound.sprite.speed === 0 && !hound.ambientRun && hound.state === houndAt.state, 'the woken foe stayed frozen', { at: houndAt, now: [hound.position.x, hound.position.z], state: hound.state, speed: hound.sprite.speed });
      const end = await endScene();
      check(end >= 0, 'the scene ends', end);
      await frames(30);
      check(!c.state().ambient && pack.some((e) => e.aggro), 'after the scene: active again, the pack notices the player', pack.map((e) => [e.uid, e.state]));
      return { seen, moved: r2(moved), strikes: calls.strikes.length, failures };
    } finally {
      sky.update = keep;
    }
  }),

  /**
   * The besiegers in a scene (the brutes' idle in the ambient step): a story scene with the camera
   * on the north house and the player 2.5 u from its pyromancers — every besieging pack keeps at its
   * house (their swing cycles count on, the pyromancers' roof bolts fly — they do not freeze in the
   * air — and end at the roof), no one notices the player, no damage, no fight starts; after the
   * scene the pyromancers notice the player.
   */
  besiegeScene: () => stepped(async () => {
    const { failures, check } = checker('besiegeScene');
    const c = fresh(VQ.spawn.x, VQ.spawn.z);
    const sys = S();
    const packs = [VQ.siegeA.id, VQ.siegeB.id, VQ.siegeC.id].map(groupOf);
    const all = packs.flat();
    // (to their spots first: a few seconds of play with the player far away)
    await frames(360);
    const n0 = all.map((e) => e.ai?.siege?.n ?? 0);
    const hp0 = c.state().player.hp;
    const hurts = [];
    const onHurt = (d) => hurts.push(d);
    sys.events.on('playerHurt', onHurt);
    const seen = { ambient: 0, aggro: 0, bolts: 0, boltMoved: 0, engaged: 0 };
    let engagedAtStart = false;
    try {
      check(await startScene(['camera 32 26', 'wait 7']) >= 0, 'the scene starts');
      // (a fight's linger from before the scene is no fight started in it)
      engagedAtStart = sys.engaged;
      G().teleport(VQ.siegeC.x + 0.5, VQ.siegeC.z + 2.5);
      /** @type {Map<number, number>} live roof bolt → its last x */
      const lastX = new Map();
      await frames(360, () => {
        if (c.state().ambient) seen.ambient++;
        if (all.some((e) => e.aggro)) seen.aggro++;
        if ((sys.engaged && !engagedAtStart) || sys.bossFight) seen.engaged++;
        sys.projectiles.items.forEach((p, i) => {
          if (!p.alive || !packs[2].includes(/** @type {any} */ (p.owner))) return;
          if (!lastX.has(i)) seen.bolts++;
          else if (lastX.get(i) !== p.x) seen.boltMoved++;
          lastX.set(i, p.x);
        });
        for (const i of [...lastX.keys()]) if (!sys.projectiles.items[i].alive) lastX.delete(i);
      });
    } finally {
      sys.events.off('playerHurt', onHurt);
    }
    const swings = all.map((e, i) => (e.ai?.siege?.n ?? 0) - n0[i]);
    // (the combat tick of the last 240 frames: the ambient step's, the camera on a besieged house)
    const st = c.stats();
    const out = { seen, swings, hp: [hp0, c.state().player.hp], tickMs: [st.tickMsP50, st.tickMsP95], drawCalls: st.drawCalls };
    check(seen.ambient === 360, 'the scene ran the ambient step throughout', out);
    check(swings.filter((n) => n >= 1).length >= all.length - 1, 'the besiegers kept swinging at their houses', out);
    check(seen.bolts >= 1 && seen.boltMoved >= 10, 'the pyromancers\' roof bolts flew in the scene', out);
    check(seen.aggro === 0 && seen.engaged === 0, 'no one noticed the player, no fight started', out);
    check(hurts.length === 0 && c.state().player.hp === hp0, 'no damage', out);
    check(await endScene() >= 0, 'the scene ends');
    await frames(40);
    check(packs[2].some((e) => e.aggro), 'after the scene: the pyromancers beside the player notice', packs[2].map((e) => e.state));
    out.failures = failures;
    return out;
  }),

  /**
   * `wave1` comes through the story (`set wave-1`): every whelp rushes the party at the next active
   * step — aggroed, no zone; with the player 40 u away they keep chasing (no leash, no dormancy);
   * the nearest companion is a whelp's target when it is nearer than the player.
   */
  async swarm() {
    const { failures, check } = checker('swarm');
    await heroes();
    // the player 12 u south of the pack, Lyra between (3 u from its centre): the nearest of the
    // party for some of them
    const c = fresh(VQ.wave1.x, VQ.wave1.z + 12);
    const sys = S();
    const w1 = groupOf(VQ.wave1.id);
    check(w1.every((e) => sys._hidden.has(e)), 'wave1 hidden before its flag');
    const lyra = sys.allies.find((a) => a.id === 'lyra');
    lyra.placeAt(VQ.wave1.x, VQ.wave1.z + 3);
    flag('wave-1');
    c.step(2);
    const awake = w1.filter((e) => e.aggro && !sys._hidden.has(e));
    check(awake.length === 5 && w1.every((e) => e.zone === -1), 'set wave-1: all five rush at once, no zone', w1.map((e) => [e.uid, e.state, e.aggro]));
    const onLyra = w1.filter((e) => e.target === lyra).length;
    check(onLyra > 0, 'the whelps nearer to Lyra than to the player go for her', { onLyra });
    c.god(true);
    c.allyGod(true);
    // the player far away (no leash, no zone): they keep coming
    G().teleport(VQ.spawn.x - 20, VQ.spawn.z);
    c.step(300);
    const still = w1.filter((e) => e.alive && e.aggro && !e.dormant && e.state !== 'return');
    check(still.length === 5, 'with the player far away they stay aggroed (no leash, no dormancy)', w1.map((e) => [e.uid, e.state, e.aggro, e.dormant]));
    const P = G().player.position;
    const d = Math.min(...w1.map((e) => dist(e.position, P)));
    c.god(false);
    c.allyGod(false);
    flag('wave-1', false);
    c.step(2);
    check(w1.every((e) => sys._hidden.has(e)), 'cleared flag: wave1 gone again');
    return { onLyra, nearest: r2(d), failures };
  },

  /**
   * Status effects (a player-side hit's `HitStatus`): a chill slows a chasing foe and its animation
   * (timeScale 0.5, sprite speed 0.5, about half the distance) with the frost tint; a freeze holds
   * it (state `stun`, sprite speed 0, the ice tint, no slide) and it thaws back to the fight; a stun
   * holds it in the hurt pose with dizzy stars; a boss is only chilled; a player hitbox and a
   * player shot carrying `freeze` / `chill` put them on what they hit; `feel` stops and shakes.
   */
  status() {
    const { failures, check } = checker('status');
    const out = {};
    // a chasing hound, 60 frames plain then 60 chilled
    const run = (chill) => {
      const c = fresh(VQ.siegeA.x + 12, VQ.siegeA.z + 4);
      c.god(true);
      const e = groupOf(VQ.siegeA.id)[0];
      for (const o of groupOf(VQ.siegeA.id)) if (o !== e) c.kill(o.uid);
      c.wake(e.uid);
      c.stepUntil(() => e.state === 'engage', 60);
      if (chill) c.status(e.uid, { chill: 3, slow: 0.5 });
      c.step(1);
      const a = { x: e.position.x, z: e.position.z };
      const st = c.statusOf(e.uid);
      const speed = e.sprite.speed;
      const hl = e.sprite.highlight;
      c.step(40);
      return { moved: dist(e.position, a), st, speed, hl, e };
    };
    const plain = run(false);
    const cold = run(true);
    out.chill = { plain: r2(plain.moved), chilled: r2(cold.moved), speed: cold.speed, st: cold.st };
    check(cold.st.chill > 2.9 && cold.st.slow === 0.5 && cold.st.timeScale === 0.5, 'chill: 3 s, slow 0.5, time scale 0.5', cold.st);
    check(cold.speed === 0.5 && plain.speed === 1, 'chill: its sprite at half speed', { cold: cold.speed, plain: plain.speed });
    check(cold.moved < plain.moved * 0.7 && cold.moved > plain.moved * 0.25, 'chill: it covers about half the ground', out.chill);
    check(cold.hl[3] >= 0.5 && cold.hl[2] > 0 && cold.hl[0] < 0, 'chill: a cold colour ratio (red down, blue up)', cold.hl);
    // freeze
    {
      const c = fresh(VQ.siegeB.x - 4, VQ.siegeB.z + 2);
      c.god(true);
      const e = groupOf(VQ.siegeB.id)[0];
      c.wake(e.uid);
      c.stepUntil(() => e.state === 'engage', 60);
      c.status(e.uid, { freeze: 1.5 });
      c.step(2);
      const at = { x: e.position.x, z: e.position.z };
      const st = c.statusOf(e.uid);
      const fl = e.sprite.flash;
      check(e.state === 'stun' && st.held && st.freeze > 1.4 && e.sprite.speed === 0, 'freeze: held (stun state), its animation stopped', { state: e.state, st, speed: e.sprite.speed });
      check(fl[3] >= 0.25 && fl[2] > fl[0], 'freeze: the ice tint', fl);
      // a hit with knockback: no slide while frozen
      S().addPlayerHit({ shape: 'circle', x: e.position.x - 0.4, y: e.position.y, z: e.position.z, r: 0.6, mv: 0.05, kb: 4, tag: S().tags.next() }, { source: 'melee', stop: 0, finisher: false, combo: 0 }, null);
      c.step(60);
      check(dist(e.position, at) < 0.05 && e.state === 'stun', 'freeze: it stays put for its time (no slide)', { moved: r2(dist(e.position, at)), state: e.state });
      const n = c.stepUntil(() => e.state !== 'stun', 60);
      check(n >= 0 && (e.state === 'engage' || e.state === 'windup' || e.state === 'notice') && !c.statusOf(e.uid).held && e.sprite.flash[3] === 0, 'freeze: it thaws back to the fight', { state: e.state, frames: n, flash: e.sprite.flash });
      out.freeze = { thawAfter: n };
    }
    // stun
    {
      const c = fresh(VQ.siegeA.x - 4, VQ.siegeA.z + 2);
      c.god(true);
      const e = groupOf(VQ.siegeA.id)[0];
      c.wake(e.uid);
      c.stepUntil(() => e.state === 'engage', 60);
      const fx0 = c.state().fx;
      c.status(e.uid, { stun: 1 });
      c.step(2);
      check(e.state === 'stun' && c.statusOf(e.uid).held && c.state().fx > fx0, 'stun: held, dizzy stars', { state: e.state, fx: c.state().fx });
      const n = c.stepUntil(() => e.state !== 'stun', 90);
      check(n >= 50 && n <= 62, 'stun: about 1 s', n);
    }
    // a boss is only chilled (the golem: present, kneeling)
    {
      const c = fresh();
      const b = enemy(VQ.golem2.uid);
      c.status(b.uid, { freeze: 2, stun: 2 });
      c.step(2);
      const st = c.statusOf(b.uid);
      check(st.freeze === 0 && !st.held && st.chill > 1.9 && st.slow === 0.2 && b.state === 'dormant', 'a boss is only chilled (slow 0.2), never held', { st, state: b.state });
    }
    // the HitSpec path: a player hitbox with freeze, a player shot with chill, a feel
    {
      const c = fresh(VQ.siegeC.x, VQ.siegeC.z + 3, { freeze: true });
      const sys = S();
      const [a, b] = groupOf(VQ.siegeC.id);
      sys.addPlayerHit({ shape: 'circle', x: a.position.x, y: a.position.y, z: a.position.z, r: 0.6, mv: 0.1, kb: 0, tag: sys.tags.next(), freeze: 2, feel: { stop: 8, shake: [0.3, 0.4] } },
        { source: 'skill', stop: 0, finisher: false, combo: 0 }, null);
      // (resolved in the next sub-step: the queue is cleared only at the end of one)
      const stopBefore = sys.stop;
      c.step(1);
      const stop = sys.stop;
      c.freezeAI(false);
      c.step(1);
      check(a.alive && c.statusOf(a.uid).freeze > 1.9 && stop > stopBefore, 'a player hitbox with freeze and feel: frozen, a hit-stop', { st: c.statusOf(a.uid), stop });
      const P = G().player.position;
      sys.spawnProjectile('player', { kind: 'emberBolt', x: P.x, y: P.y + 0.9, z: P.z, dirX: b.position.x - P.x, dirZ: b.position.z - P.z, vy: 0, speed: 14, range: 8, radius: 0.3, mv: 0.1, kb: 0, chill: 2.5, slow: 0.4 });
      c.stepUntil(() => c.statusOf(b.uid).chill > 0 || !b.alive, 40);
      check(c.statusOf(b.uid).chill > 2 && c.statusOf(b.uid).slow === 0.4, 'a player shot with chill chills what it hits', c.statusOf(b.uid));
    }
    out.failures = failures;
    return out;
  },

  /**
   * A companion's taunt (`sys.taunt`): the foes in reach target it — an idle one is woken — and
   * stay on it while the taunt lasts even with the player nearer; a boss is never drawn; when the
   * taunt ends, the player (nearer) gets them back.
   */
  async taunt() {
    const { failures, check } = checker('taunt');
    await heroes();
    const c = fresh(VQ.siegeA.x + 1.5, VQ.siegeA.z + 3);
    const sys = S();
    c.god(true);
    c.allyGod(true);
    const brannoc = sys.allies.find((a) => a.id === 'brannoc');
    brannoc.placeAt(VQ.siegeA.x - 3, VQ.siegeA.z - 2);
    const pack = groupOf(VQ.siegeA.id);
    const { out: n, log } = record(() => c.taunt('brannoc', VQ.siegeA.x, VQ.siegeA.z, 4, 3));
    check(n === 3 && pack.every((e) => e.target === brannoc && e.aggro), 'the roar draws the three (woken) onto Brannoc', { n, targets: pack.map((e) => e.target?.id ?? 'player') });
    check(log.targeted.length === 3, 'allyTargeted for each', log.targeted);
    check(c.statusOf(pack[0].uid).taunt === 'brannoc' && c.statusOf(pack[0].uid).tauntT > 2.9, 'statusOf: the taunt and its time', c.statusOf(pack[0].uid));
    check(c.taunt('brannoc', VQ.golem2.x, VQ.golem2.z, 6, 3) === 0, 'a boss is never drawn');
    // the player beside the pack for 2 s: they stay on Brannoc
    for (let i = 0; i < 120; i++) {
      G().teleport(pack[0].position.x + 0.8, pack[0].position.z + 0.8);
      c.step(1);
    }
    check(pack.every((e) => !e.alive || e.target === brannoc), 'with the player nearer they stay on Brannoc while the taunt lasts', pack.map((e) => e.target?.id ?? 'player'));
    // the taunt over (3 s): back to the player at their next look
    for (let i = 0; i < 150; i++) {
      G().teleport(pack[0].position.x + 0.8, pack[0].position.z + 0.8);
      c.step(1);
    }
    check(pack.every((e) => e.tauntT === 0) && (!pack[0].alive || pack[0].target === null), 'the taunt over: the player (nearer) gets the one beside them back', pack.map((e) => [e.target?.id ?? 'player', e.tauntT]));
    c.god(false);
    c.allyGod(false);
    return { drawn: n, failures };
  },

  /**
   * The party's ward (`sys.ward`): damage to the player and a companion × (1 − the strongest
   * ward) — a flat strike of 40 takes 20 under a 0.5 ward — several wards: the strongest counts and
   * each runs out in its time; `state().combat.wardFrac`.
   */
  async ward() {
    const { failures, check } = checker('ward');
    await heroes();
    const c = fresh();
    const sys = S();
    const P = G().player.position;
    const strike = () => sys.strike({ x: P.x, z: P.z, r: 1.2, flat: 40 });
    c.setPlayer({ hp: 9999 });
    let hp = c.state().player.hp;
    strike();
    const plain = hp - c.state().player.hp;
    c.setPlayer({ hp: 9999 });
    c.ward(0.5, 3);
    c.ward(0.25, 6);
    check(c.state().wardFrac === 0.5 && c.ward().wards.length === 2, 'two wards: the strongest counts (state().combat.wardFrac)', c.ward());
    hp = c.state().player.hp;
    strike();
    const warded = hp - c.state().player.hp;
    check(plain === 40 && warded === 20, 'a flat 40: 40 plain, 20 under the 0.5 ward', { plain, warded });
    // a companion under it
    const a = sys.allies[0];
    a.placeAt(P.x + 0.5, P.z);
    c.step(2);
    c.allySet(a.id, { hp: a.hpMax });
    const ahp = a.hp;
    sys.strike({ x: a.position.x, z: a.position.z, r: 0.6, flat: 40 });
    check(Math.round(ahp - a.hp) === 20, 'a companion under the ward takes half', { before: ahp, after: a.hp });
    c.step(200);
    check(c.state().wardFrac === 0.25, 'after 3 s the 0.5 ward ran out: the 0.25 one counts', c.ward());
    c.step(200);
    check(c.state().wardFrac === 0 && c.ward().wards.length === 0, 'after 6 s: no ward', c.ward());
    return { plain, warded, failures };
  },

  /**
   * `environment.respawn: false`: a rest heals the player but the fallen stay fallen; the death
   * reset leaves the dead dead too; with `respawn` true (the A/B) a rest brings them back.
   */
  respawnFalse() {
    const { failures, check } = checker('respawn');
    const c = fresh();
    const sys = S();
    check(sys.respawn === false, 'environment.respawn false read');
    const pack = groupOf(VQ.siegeA.id);
    for (const e of pack) c.kill(e.uid);
    c.setPlayer({ hp: 10 });
    c.step(2);
    check(c.rest(VQ.waystone.id), 'rest at the square waystone');
    const s = c.state();
    check(s.player.hp === s.player.hpMax && pack.every((e) => !e.alive), 'the rest heals; the fallen stay fallen', { hp: s.player.hp, alive: pack.map((e) => e.alive) });
    c.respawn();
    check(pack.every((e) => !e.alive), 'the death reset: the dead stay dead', pack.map((e) => e.alive));
    sys.respawn = true;
    try {
      c.rest(VQ.waystone.id);
      check(pack.every((e) => e.alive), 'A/B: with respawn the rest brings them back', pack.map((e) => e.alive));
    } finally {
      sys.respawn = false;
    }
    return { failures };
  },

  /**
   * The dragon's intro on appearing, in a scene (`set dragon-descends` inside the run, the player
   * outside the arena): the intro plays in the ambient step (intro → engage after its 108 f), the
   * arena stays open (the player is outside), no boss bar or banner during the scene, no harm; the
   * scene over, the bar and the framing come (no banner: the story names it); the player walks in:
   * the arena closes, the companions come in. Then the same with the player inside: the arena
   * closes at once in the scene.
   */
  bossIntro: () => stepped(async () => {
    const { failures, check } = checker('bossIntro');
    await heroes();
    const out = {};
    const run = async (inside) => {
      const at = inside ? VQ.arenaInside : VQ.arenaOutside;
      const c = fresh(at.x, at.z);
      const sys = S();
      const ui = G().game.ui;
      const b = enemy(VQ.lair.uid);
      const arena = b.arena;
      const hp0 = c.state().player.hp;
      const banner = { shown: 0 };
      const keepShow = ui.banner.show;
      ui.banner.show = function show(...a) { banner.shown++; return keepShow.apply(this, a); };
      try {
        const hurts = [];
        const onHurt = (d) => hurts.push(d);
        sys.events.on('playerHurt', onHurt);
        await startScene(['set dragon-descends', 'wait 6']);
        let introSeen = 0;
        let barInScene = false;
        let closedInScene = false;
        try {
          await frames(360, () => {
            if (b.state === 'intro') introSeen++;
            if (ui.combat.boss.visible) barInScene = true;
            if (arena.active) closedInScene = true;
            return !!running();
          });
        } finally {
          sys.events.off('playerHurt', onHurt);
        }
        const r = { introSeen, state: b.state, barInScene, closedInScene, banner: banner.shown, fight: sys.bossFight?.uid ?? null };
        check(introSeen >= 100 && b.state !== 'intro' && b.state !== 'dormant' && sys.bossFight === b, `${inside ? 'inside' : 'outside'}: the intro plays in the scene (intro → engage)`, r);
        check(!barInScene && banner.shown === 0, 'no boss bar or banner during the scene', r);
        check(closedInScene === inside, inside ? 'the player inside: the arena closes in the scene' : 'the player outside: the arena stays open', r);
        check(c.state().player.hp === hp0 && hurts.length === 0, 'no harm in the scene', { hp0, hp: c.state().player.hp });
        r.sceneEnd = await endScene();
        await frames(2);
        r.barAfter = ui.combat.boss.visible;
        check(ui.combat.boss.visible && banner.shown === 0, 'the scene over: the boss bar, no banner', r);
        if (!inside) {
          check(!arena.active && sys._closePending === arena, 'the arena waits for the player', { active: arena.active });
          c.god(true);
          G().teleport(VQ.arenaInside.x, VQ.arenaInside.z);
          await frames(2);
          r.closedAfterWalk = arena.active;
          check(arena.active, 'the player walks in: the arena closes', r);
          const inArena = sys.allies.filter((a) => arena.contains(a.position.x, a.position.z)).length;
          r.alliesIn = inArena;
          check(inArena === sys.allies.length, 'the companions come in with the player', r);
          c.god(false);
        }
        return r;
      } finally {
        ui.banner.show = keepShow;
        flag('dragon-descends', false);
        await frames(2);
      }
    };
    out.outside = await run(false);
    out.inside = await run(true);
    const sys = S();
    check(!enemy(VQ.lair.uid).arena.active && sys.bossFight === null, 'the flag cleared: the dragon gone, its fight over');
    out.failures = failures;
    return out;
  }),

  /**
   * A brain's death throes (`brain.dead`, called every sub-step while dead — in a scene too —
   * keeping the default fade off while it returns true); a frame effect (an atlas frame through
   * `ctx.fx`) and a projectile with its own look and trail.
   */
  hooksForPackages: () => stepped(async () => {
    const { failures, check } = checker('packages');
    const c = fresh(VQ.siegeC.x, VQ.siegeC.z + 4, { freeze: true });
    const sys = S();
    const e = groupOf(VQ.siegeC.id)[0];
    let calls = 0;
    const keepBrain = e.brain;
    e.brain = { ...e.brain, dead(en, h) { calls++; en.sprite.opacity = Math.max(0, en.sprite.opacity - h / 2); return true; } };
    c.kill(e.uid);
    c.step(30);
    const op = e.sprite.opacity;
    check(calls >= 30 && op > 0.6 && op < 0.8, 'dead(): called each sub-step, its own (slower) fade', { calls, op: r2(op) });
    await startScene(['wait 1']);
    const before = calls;
    await frames(20);
    check(calls > before + 15, 'dead(): runs in a scene (the ambient step)', { before, after: calls });
    await endScene();
    // an atlas frame as an effect, a shot with a look
    const fx0 = sys.fx.count;
    const ok = sys.fx.play('wallFlame', VQ.square.x, sys.groundAt(VQ.square.x, VQ.square.z), VQ.square.z, { lift: 0.6, color: [0.6, 1.2, 2.4], loop: true, duration: 2, grow: 0.3 });
    const bad = sys.fx.play('noSuchFrame', 0, 0, 0);
    check(ok && !bad && sys.fx.count === fx0 + 1, 'an atlas frame plays as an effect; an unknown name does not', { ok, bad, count: sys.fx.count });
    const P = G().player.position;
    const look = { frame: 'emberBolt', color: [3, 1.6, 0.6], scale: 1.5, trail: 'emberBurst', trailEvery: 0.05, hitBurst: 'emberBurst', hitCount: 10, hitFx: 'impact' };
    const h = sys.spawnProjectile('fx', { kind: 'arrow', x: P.x, y: P.y + 1.2, z: P.z, dirX: 0, dirZ: -1, speed: 8, range: 6, radius: 0.3, mv: 0, kb: 0, look });
    c.freezeAI(false);
    c.step(10);
    check(h >= 0 && sys.projectiles.items[h].look === look && sys.projectiles.items[h].alive, 'a shot with its own look flies', { h });
    c.step(60);
    check(!sys.projectiles.items[h].alive, 'it ends at its range');
    e.brain = keepBrain;
    return { calls, failures };
  }),

  // ---- the review round (rv-tech M2, minor 5, 13; rv-play #4, #7, #8, #10, #11) ----

  /**
   * rv-tech M2: no hit of any path in the ambient step — a player Ember Bolt with a splash flown
   * at a besieging pack in a scene neither hurts nor wakes it (it flies on and splashes nothing);
   * the same shot in play (the A/B) hurts the pack.
   */
  ambientSplash: () => stepped(async () => {
    const { failures, check } = checker('ambientSplash');
    const shoot = () => {
      const sys = S();
      const pack = groupOf(VQ.siegeA.id);
      const e = pack[0];
      const B = e.besiege;
      // from 3 u outside the besieger, through it, into the house wall
      let dx = e.position.x - B.x;
      let dz = e.position.z - B.z;
      const l = Math.hypot(dx, dz) || 1;
      dx /= l;
      dz /= l;
      const x = e.position.x + dx * 3;
      const z = e.position.z + dz * 3;
      const y = sys.groundAt(x, z) + 0.9;
      sys.spawnProjectile('player', { kind: 'emberBolt', x, y, z, dirX: -dx, dirZ: -dz, vy: 0, speed: 14, range: 9, radius: 0.3, mv: 3, kb: 1, splash: { r: 3, mv: 2 } });
      return pack;
    };
    const run = async (scene) => {
      const c = fresh(VQ.siegeA.x + 14, VQ.siegeA.z + 6);
      await frames(240); // (to their spots)
      if (scene) check(await startScene(['wait 3']) >= 0, 'the scene starts');
      const pack = shoot();
      const hp0 = pack.reduce((n, e) => n + e.hp, 0);
      await frames(60);
      const out = { hp: [hp0, pack.reduce((n, e) => n + e.hp, 0)], aggro: pack.filter((e) => e.aggro).length, ambient: c.state().ambient };
      if (scene) await endScene();
      return out;
    };
    const inScene = await run(true);
    const inPlay = await run(false);
    check(inScene.ambient && inScene.hp[0] === inScene.hp[1] && inScene.aggro === 0, 'in a scene: no damage, no splash, no aggro', inScene);
    check(inPlay.hp[1] < inPlay.hp[0] && inPlay.aggro > 0, 'A/B in play: the same shot hurts and wakes the pack', inPlay);
    return { inScene, inPlay, failures };
  }),

  /**
   * rv-tech minor 5: the enemy clock and the wards stand still in a scene (the combat clock too);
   * the sub-step counter runs.
   */
  ambientClocks: () => stepped(async () => {
    const { failures, check } = checker('ambientClocks');
    const c = fresh();
    const sys = S();
    c.ward(0.4, 5);
    check(await startScene(['wait 3']) >= 0, 'the scene starts');
    const t0 = { enemy: sys.enemyTime, clock: sys.clock, ward: c.ward().wards[0]?.t, frame: sys.frame };
    await frames(120);
    const t1 = { enemy: sys.enemyTime, clock: sys.clock, ward: c.ward().wards[0]?.t, frame: sys.frame };
    check(t1.enemy === t0.enemy && t1.clock === t0.clock && t1.ward === t0.ward && t1.frame >= t0.frame + 120, 'in a scene the enemy clock, the combat clock and the ward stand; the sub-steps run', { t0, t1 });
    await endScene();
    await frames(60);
    check(c.ward().wards[0].t < t1.ward, 'after the scene the ward runs again', c.ward());
    return { t0, t1, failures };
  }),

  /** rv-tech minor 13: at most two sky dragons a level (the rest left out). */
  async skyCap() {
    const { failures, check } = checker('skyCap');
    const m = await import('../src/game/combat/CombatSystem.js');
    const objs = [{ type: 'npc' }, ...[1, 2, 3, 4].map((i) => ({ type: 'skyDragon', id: `sky${i}` }))];
    const r = m.skyDragonObjects(/** @type {any} */ (objs));
    check(r.kept.length === 2 && r.kept[0].id === 'sky1' && r.kept[1].id === 'sky2' && r.left === 2, 'the first two kept, two left out', { kept: r.kept.map((o) => o.id), left: r.left });
    check(C().state().sky.length === 1, 'the fixture flies its one', C().state().sky);
    return { kept: r.kept.length, left: r.left, failures };
  },

  /**
   * rv-play #4: a boss resists the cold — a chill of 5 s at slow 0.5 is 3 s at slow 0.2 on it, then
   * 6 s of rest when no chill takes, then it can be chilled again; its frost look is half a common
   * foe's.
   */
  bossChill: () => stepped(async () => {
    const { failures, check } = checker('bossChill');
    const c = fresh(VQ.golem2.x, VQ.golem2.z + 10);
    const b = enemy(VQ.golem2.uid);
    c.status(b.uid, { chill: 5, slow: 0.5 });
    await frames(2);
    const s1 = c.statusOf(b.uid);
    const hl = b.sprite.highlight;
    const fl = b.sprite.flash;
    check(s1.slow === 0.2 && s1.chill > 2.9 && s1.chill <= 3 && s1.timeScale === 0.8, 'a boss: slow 0.2, at most 3 s', s1);
    check(hl[3] > 0 && hl[3] <= 0.32 && fl[3] > 0 && fl[3] <= 0.036, 'a boss: half the frost look', { hl, fl });
    // renewed every half second (an ice mage's lances): still at most 3 s from the first
    let chilledFrames = 0;
    let firstUnchilled = -1;
    await frames(240, (i) => {
      if (i % 30 === 0) c.status(b.uid, { chill: 2.5, slow: 0.5 });
      if (c.statusOf(b.uid).chill > 0) chilledFrames++;
      else if (firstUnchilled < 0) firstUnchilled = i;
    });
    const s2 = c.statusOf(b.uid);
    check(firstUnchilled >= 170 && firstUnchilled <= 185 && s2.chillRest > 0, 'renewed chills: the chill ends 3 s after the first, the rest begins', { firstUnchilled, s2 });
    check(chilledFrames < 190, 'renewed every 0.5 s for 4 s: chilled ≈ 3 s of it', { chilledFrames });
    // rest: a chill does not take until it ends
    c.status(b.uid, { chill: 2, slow: 0.5 });
    await frames(1);
    check(c.statusOf(b.uid).chill === 0, 'during the rest no chill takes', c.statusOf(b.uid));
    await frames(360);
    c.status(b.uid, { chill: 2, slow: 0.5 });
    await frames(1);
    check(c.statusOf(b.uid).chill > 1.9 && c.statusOf(b.uid).slow === 0.2, 'after the rest it can be chilled again', c.statusOf(b.uid));
    // a common foe: the full chill (the A/B)
    const e = groupOf(VQ.siegeB.id)[0];
    c.status(e.uid, { chill: 5, slow: 0.5 });
    await frames(1);
    check(c.statusOf(e.uid).slow === 0.5 && c.statusOf(e.uid).chill > 4.9, 'a common foe keeps the full chill', c.statusOf(e.uid));
    return { s1, firstUnchilled, chilledFrames, failures };
  }),

  /**
   * rv-play #8 (the core's part): on a level where nothing respawns, the foes fallen in a pack not
   * yet defeated are `fallenFoes()`; after a reset that revived them, `markFoesFallen` takes them
   * out again (not drawn, no kill event, no XP) and the pack's survivors stay.
   */
  fallen() {
    const { failures, check } = checker('fallen');
    const c = fresh();
    const sys = S();
    const pack = groupOf(VQ.siegeB.id);
    c.kill(pack[0].uid);
    c.kill(pack[2].uid);
    const uids = sys.fallenFoes();
    check(JSON.stringify(uids) === JSON.stringify([pack[0].uid, pack[2].uid]), 'fallenFoes: the two', uids);
    for (const e of groupOf(VQ.siegeC.id)) c.kill(e.uid);
    check(!sys.fallenFoes().some((u) => u.startsWith(`${VQ.siegeC.id}#`)) && sys.defeatedGroups().includes(VQ.siegeC.id), 'a whole pack: defeated, not in fallenFoes', { fallen: sys.fallenFoes(), defeated: sys.defeatedGroups() });
    c.reset();
    check(pack.every((e) => e.alive), 'the reset hook revived them');
    const kills = [];
    const onKill = (e) => kills.push(e.uid);
    sys.events.on('kill', onKill);
    const xp = c.state().player.xp;
    sys.markFoesFallen(uids);
    sys.events.off('kill', onKill);
    check(!pack[0].alive && !pack[2].alive && pack[1].alive && !pack[0].sprite.visible, 'markFoesFallen: the two out, the third there', pack.map((e) => [e.uid, e.alive, e.sprite.visible]));
    check(kills.length === 0 && c.state().player.xp === xp, 'no kill event, no XP', { kills, xp });
    sys.respawn = true;
    check(sys.fallenFoes().length === 0, 'A/B: a level whose foes come back keeps none');
    sys.respawn = false;
    return { uids, failures };
  },

  /**
   * rv-play #10: after the player's fall a swarm's survivors, back home, are calm and their rush is
   * spent — the respawned player is not rushed (wave0, rushing at load, 38 u away); the A/B: before
   * the fall they rush from as far.
   */
  respawnCalm: () => stepped(async () => {
    const { failures, check } = checker('respawnCalm');
    const c = fresh(VQ.spawn.x, VQ.spawn.z, { keepWave0: true });
    const w0 = groupOf(VQ.wave0.id);
    await frames(20);
    const before = w0.filter((e) => e.aggro).length;
    c.god(true);
    await frames(60);
    c.god(false);
    c.damagePlayer(99999);
    await frames(5);
    c.respawn();
    let rushed = 0;
    await frames(600, () => { if (w0.some((e) => e.aggro)) rushed++; });
    const P = G().player.position;
    const nearest = Math.min(...w0.filter((e) => e.alive).map((e) => dist(e.position, P)));
    check(before === 4, 'A/B: the swarm rushes at the start (any distance)', { before });
    check(rushed === 0 && nearest > 15, 'after the fall and the respawn no survivor rushes the player for 10 s', { rushed, nearest: r2(nearest) });
    return { before, rushed, nearest: r2(nearest), failures };
  }),

  /**
   * rv-play #7: coins collected in a row are one feed line ("+9 gold"), not a stack of "+1 gold".
   */
  goldFeed: () => stepped(async () => {
    const { failures, check } = checker('goldFeed');
    const c = fresh();
    const sys = S();
    const hud = G().game.ui.combat.hud;
    const lines = [];
    const keep = hud.loot;
    hud.loot = function loot(text, kind) { lines.push([String(text), kind]); return keep.call(this, text, kind); };
    try {
      const P = G().player.position;
      const gold0 = c.state().player.gold;
      const rng = { next: (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })() };
      for (let i = 0; i < 9; i++) sys.pickups.drop('coin1', 1, P.x + (i % 3) * 0.4 - 0.4, sys.groundAt(P.x, P.z), P.z + Math.floor(i / 3) * 0.4 - 0.4, /** @type {any} */ (rng), 'none');
      await frames(240);
      const gold = c.state().player.gold - gold0;
      const goldLines = lines.filter((l) => l[1] === 'gold');
      check(gold === 9 && goldLines.length === 1 && /9/.test(goldLines[0][0]), 'nine coins: +9 gold counted, one feed line', { gold, goldLines });
      return { gold, goldLines, failures };
    } finally {
      hud.loot = keep;
    }
  }),

  /**
   * rv-play #11: by the waystone with a companion between, Space rests (the waystone's prompt); the
   * A/B: the waystone out of reach (disabled), the companion offers its talk.
   */
  interactPriority: () => stepped(async () => {
    const { failures, check } = checker('interactPriority');
    await heroes();
    const c = fresh(VQ.waystone.x, VQ.waystone.z + 1.3);
    const game = G().game;
    game.player.faceTowards(VQ.waystone.x, VQ.waystone.z);
    const m = game.party.members[0];
    await frames(90);
    m.placeAt(VQ.waystone.x + 0.05, VQ.waystone.z + 0.65);
    await frames(1);
    // (standing: a member on the move offers no talk)
    m.placeAt(VQ.waystone.x + 0.05, VQ.waystone.z + 0.65);
    m.follow.speed = 0;
    const it = game.world.interactables.find((x) => x.kind === 'waystone');
    const a = game._findInteractable();
    const pick = a ? (a.npc ? `npc:${a.npc.id}` : `it:${a.it.kind}`) : null;
    it.disabled = true;
    const b = game._findInteractable();
    const alone = b ? (b.npc ? `npc:${b.npc.id}` : `it:${b.it.kind}`) : null;
    it.disabled = false;
    check(pick === 'it:waystone', 'the waystone wins over the companion', { pick });
    check(alone === `npc:${m.id}`, 'A/B: without the waystone the companion offers its talk', { alone });
    void c;
    return { pick, alone, failures };
  }),

  /** Programs: none compiled since the warm-up (every check above ran). */
  programs() {
    const { failures, check } = checker('programs');
    const s = C().stats();
    check(s.programs === s.programsAtLoad, 'no program compiled after the warm-up', { programs: s.programs, atLoad: s.programsAtLoad });
    return { programs: s.programs, atLoad: s.programsAtLoad, drawCalls: s.drawCalls, failures };
  },
};

/**
 * Screenshot set-up on the combat fixture (sandbox/combat_fixture.js: its finished base sheets),
 * left as it is for the `shot` step after: a plain slime, then a chilled goblin, a frozen goblin
 * and a stunned shaman side by side, the camera close, the AI frozen once the holds began.
 * @returns {string}
 */
export function statusLooks() {
  const c = C();
  c.seed(1);
  c.reset();
  c.god(true);
  c.freezeAI(false);
  // (on the arena's stone floor — its boss moved aside and frozen with the AI before the player
  // steps in — the player 4.3 u south of the row)
  G().teleport(23.5, 22);
  /** @type {[string, import('../src/game/combat/types.js').HitStatus|null][]} */
  const row = [['slimes#0', null], ['goblins#0', { chill: 30, slow: 0.5 }], ['goblins#1', { freeze: 30 }], ['shaman#0', { stun: 30 }]];
  row.forEach(([uid], i) => c.place(uid, 20.5 + i * 2, 9.4));
  for (const [uid, st] of row) if (st) c.status(uid, st);
  c.step(3);
  c.freezeAI(true);
  c.place('cinderheart#0', 33, 5);
  G().teleport(23.5, 13.9);
  for (const [uid] of row) enemy(uid).face(23.5, 13.9);
  const rig = G().game.rig;
  rig.minDistance = 8;
  rig.distance = rig.distanceTarget = 12;
  c.step(40);
  return JSON.stringify(row.map(([uid]) => ({ uid, state: enemy(uid).state, ...enemy(uid).statusInfo(), hl: enemy(uid).sprite.highlight.map(r2), flash: enemy(uid).sprite.flash.map(r2) })));
}

// =============================================================================================
// rv-play #8 end to end (sandbox/fix_core.fallen.json): Vanquish the Evil Dragon's Sunhallow, a pack
// half killed, the game saved, the page reloaded with Continue — the fallen stay fallen.
// =============================================================================================

const SAVE_KEY = 'luminati.campaign.vanquish-the-evil-dragon';
const PACK = 'pack_smithy';

/** Skip every story scene running or queued (the opening) → how many were skipped. */
export async function skipScenes(max = 40) {
  let n = 0;
  for (let i = 0; i < max; i++) {
    const s = G().story;
    if (!s.info().running && !s.info().queued.length && !G().game.busy) break;
    if (s.skip()) n++;
    await new Promise((r) => setTimeout(r, 250));
  }
  return n;
}

/**
 * The pack's foes: uid, alive, drawn.
 * @returns {[string, boolean, boolean][]}
 */
const packRows = () => S().enemies.filter((e) => e.groupId === PACK && !e.isAdd).map((e) => [e.uid, e.alive, e.sprite.visible]);

/** Kill three of the smithy's five ashhounds and save → the save's `fallen` and `cleared`. */
export async function killPartAndSave() {
  const { failures, check } = checker('fallenSave');
  await skipScenes();
  const pack = packRows();
  for (const [uid] of pack.slice(0, 3)) C().kill(uid);
  G().campaign.save();
  const save = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null');
  const fallen = save?.fallen?.sunhallow ?? [];
  check(pack.length === 5 && JSON.stringify(fallen.filter((u) => u.startsWith(`${PACK}#`))) === JSON.stringify(pack.slice(0, 3).map((r) => r[0])), 'the save keeps the three fallen of the half-killed pack', { pack, fallen });
  check(save?.version === 2 && !(save?.cleared?.sunhallow ?? []).includes(PACK), 'version 2; the pack is not "cleared"', { version: save?.version, cleared: save?.cleared });
  return { pack: packRows(), fallen, failures };
}

/** After Continue: three fallen (not drawn), two alive. */
export async function checkAfterContinue() {
  const { failures, check } = checker('fallenContinue');
  await skipScenes();
  const rows = packRows();
  const alive = rows.filter((r) => r[1]).length;
  check(rows.length === 5 && alive === 2 && rows.filter((r) => !r[1]).every((r) => !r[2]), 'Continue: the three stay fallen (not drawn), two alive', rows);
  return { rows, failures };
}

/** A frame of the ambient step: a scene over the besieged west house; the camera on the pack. */
export function ambientShot() {
  return stepped(async () => {
    const c = fresh(VQ.spawn.x, VQ.spawn.z);
    await startScene(['camera 13 32', 'wait 8']);
    await frames(90);
    return JSON.stringify({ ambient: c.state().ambient, pack: groupOf(VQ.siegeA.id).map((e) => [e.state, e.ambientRun]) });
  });
}
