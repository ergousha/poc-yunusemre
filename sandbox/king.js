/**
 * The Hushed King and the Hush Bell's toll (docs/contracts/EVERMERE_CAMPAIGN.md §6.7; the king
 * package) — two test levels built in-page and the checks of the `sandbox/king.*.json` suites
 * (`--page=game.html --query= --wait=0 --fps=0 --strict`; each navigates itself).
 *
 * - `king-court` (40 × 40, the Bell Court's shape): the King's arena on an ice floor, the black Hush
 *   Bell (`belfry` kind `hush`) north of it, six braziers in the orchestrator's data shape (a lit
 *   `bc_brazier_<n>` with `unless: bc-brazier-<n>-out`, its dark twin with `when`), the three
 *   companions as villagers (a ranger, a greatshield, a warden — the party of four), a `change`
 *   event on `bc-crown-phase` (a 3 s scene) and a `cleared` event on the King's group that sets
 *   `crown-broken` (the group carries `unless: crown-broken`). 22.5 h, frost, winter, aurora 0.8.
 * - `king-rime` (32 × 40, Rimeholt's shape): a Hush Bell at the north end, a pack of Hushguard, two
 *   braziers dark until their flag (`rh-brazier-<n>`) is set.
 *
 * The combat core's Evermere members (COMBAT.md §30) run as they are: the toll is the pack's level
 * system (`registerSystem`), `ctx.pulse` / `warmthZones` / `setFlag` / `bells` the core's, the
 * release the def's. Linnet's Toll bell before the hero's kit lands: `warmAt(x, z)` (a warm disc
 * through the core's `sys.addWarmth`, r 3.5).
 *
 * `window.KING` holds the helpers for the json's evals.
 *
 * `king.xp.json` is not a fixture's: the XP the real path gives on the way to the King (EVM-03) —
 * the journey of `evermere.journey.json` (`sandbox/evermere_lead.js` `EVL`, from the title, no
 * presets) with the fights the path makes the player fight: the Blossomwood's packs, then Rimehart
 * (the chimes' gate opened by its flag: they give no XP), Old Gullet, Amberfield's three mills and
 * the ambushes they bring before the Mawkin, Rimeholt; the level and XP noted at each milestone
 * (`EVL.xp`), Lv ≥ 5 before Rimehart, ≥ 8 on reaching Amberfield and 10 at the King checked:
 *
 *   npm run check -- --page=game.html "--query=campaign=bells-of-evermere&new=1" --wait=0 --fps=0 --strict --width=1280 --height=720 --script=sandbox/king.xp.json --out=<name>
 */
import { createEmptyLevel, addObject, normalizeLevel } from '../src/engine/level/LevelFormat.js';
import { saveLocalLevel } from '../src/engine/level/LevelStorage.js';

/** @import { Level } from '../src/engine/level/types.js' */

export const COURT_SLOT = 'king-court';
export const RIME_SLOT = 'king-rime';

/** The court's named points (world units). */
export const COURT = Object.freeze({
  spawn: { x: 20, z: 35 },
  king: { x: 20, z: 15 },
  bell: { x: 20, z: 4 },
  arena: { minX: -13, maxX: 13, minZ: -8, maxZ: 13 },
  gate: /** @type {[number, number, number, number]} */ ([-2, 13, 2, 13]),
  braziers: [[10, 11], [30, 11], [9, 18.5], [31, 18.5], [10, 26], [30, 26]],
  waystone: { x: 27.5, z: 33.5 },
});

/** The party of four's companions (EVERMERE_CAMPAIGN.md §1, §2.4: their classes; their looks are the authors'). */
export const COMPANIONS = Object.freeze({
  corin: { name: 'Corin', cls: 'ranger', rule: 'balanced', color: '#9cc06a', preset: 'hunter', at: [17, 36.5],
    spec: { hair: 'hairBrown', hairStyle: 'short', hat: 'hood', hatColor: '#4f6a3a', hoodTrim: '#e8dcc8', weapon: 'bow', eyes: 'brown', outfit: { top: '#6a5a3a', bottom: '#3f4a36', accent: 'brown', style: 'tunic', shirt: 'cream' }, cape: { color: '#4f6a3a', style: 'short', lining: '#2e4428' }, gear: { quiver: true, boots: 'brown', gloves: 'brown' } } },
  wenna: { name: 'Wenna', cls: 'greatshield', rule: 'balanced', color: '#6f9fc8', preset: 'guard', at: [23, 36.5],
    spec: { female: true, skin: 'skinTan', hair: 'hairWhite', hairStyle: 'bun', hat: 'cap', hatColor: '#24324a', weapon: 'greatshield', outfit: { top: '#2c3e5a', bottom: '#3a3640', accent: 'gold', style: 'tunic', shirt: 'cream' }, gear: { boots: 'black', shield: '#3a5a78' }, build: 'stout' } },
  tin: { name: 'Tin', cls: 'warden', rule: 'balanced', color: '#7fd6e6', preset: 'guard', at: [20, 37.5],
    spec: { skin: '#232838', hair: 'hairBlack', hairStyle: 'short', hat: 'helmet', weapon: 'spear', beard: false, outfit: { top: '#2a3040', bottom: '#2a3040', accent: 'metal', style: 'tabard', shirt: 'metal' }, gear: { pauldrons: true, bracers: true, boots: 'black' } } },
});

/** The winter tiles (the campaign generator's: tools/evermere/common.mjs). */
const WINTER = {
  n: { top: 'snow_top', side: 'snow_side', walkable: true },
  h: { top: 'snow_path', side: 'snow_side', walkable: true },
  i: { top: 'ice_top', side: 'ice_cliff', walkable: true },
  T: { top: 'snow_top', side: 'snow_side', walkable: false },
};

/** @param {any} L @param {number} i @param {number} j @param {string} ch */
function tile(L, i, j, ch) {
  const row = L.tiles[j];
  L.tiles[j] = row.slice(0, i) + ch + row.slice(i + 1);
}

/** @param {any} L @param {string} id @param {string} kind @param {number} x @param {number} z @param {any[]} spots @param {object} [extra] */
function group(L, id, kind, x, z, spots, extra = {}) {
  const o = addObject(L, 'enemy', x, z, { kind, count: spots.length, radius: 2, level: 9, elite: false, name: '', ...extra });
  o.id = id;
  o.spotOffsets = spots;
  return o;
}

/** A brazier in the orchestrator's shape: the lit one (unless the flag) and its dark twin (when it). */
function brazier(L, n, x, z, prefix) {
  const lit = addObject(L, 'monument', x, z, { opts: { kind: 'brazier', fire: 'warm', seed: 100 + n } });
  lit.id = `${prefix}_brazier_${n}`;
  lit.unless = `${prefix}-brazier-${n}-out`;
  const out = addObject(L, 'monument', x, z, { opts: { kind: 'brazier', fire: 'out', seed: 200 + n } });
  out.id = `${prefix}_brazier_${n}_out`;
  out.when = `${prefix}-brazier-${n}-out`;
}

/** @returns {Level} the raw court (normalise before use) */
export function makeCourt() {
  const L = /** @type {any} */ (createEmptyLevel({ name: 'Frozen Court', width: 40, depth: 40, fill: 'n', level: 2, border: 2 }));
  Object.assign(L.legend, WINTER);
  Object.assign(L.environment, {
    timeOfDay: 22.5, clock: false, weather: 'frost', music: true, dust: true, respawn: false, season: 'winter', aurora: 0.8,
    soundtrack: { explore: 'rimeholt', battle: 'hushfight', boss: 'hushedking' },
  });
  L.spawn = { x: COURT.spawn.x, z: COURT.spawn.z, facing: 'up' };
  for (let j = 7; j <= 27; j++) for (let i = 8; i <= 31; i++) tile(L, i, j, 'i');
  for (let j = 28; j <= 37; j++) for (let i = 18; i <= 21; i++) tile(L, i, j, 'h');
  const bell = addObject(L, 'belfry', COURT.bell.x, COURT.bell.z, { opts: { kind: 'hush', height: 10, bell: 'black', seed: 7669 } });
  bell.id = 'hush_bell';
  COURT.braziers.forEach(([x, z], k) => brazier(L, k + 1, x, z, 'bc'));
  const king = group(L, 'hushedking', 'hushedking', COURT.king.x, COURT.king.z, [[0, 0]], { radius: 1, level: 10, name: 'The Hushed King' });
  king.arena = { ...COURT.arena };
  king.gate = [...COURT.gate];
  king.unless = 'crown-broken';
  for (const [id, c] of Object.entries(COMPANIONS)) {
    const o = addObject(L, 'npc', c.at[0], c.at[1], { name: c.name, preset: c.preset, behaviour: 'post', facing: 'up', wander: 0, portraitColor: c.color, dialogue: ['…'] });
    o.id = id;
    o.spec = c.spec;
  }
  const ws = addObject(L, 'waystone', COURT.waystone.x, COURT.waystone.z, { name: 'Court Waystone' });
  ws.id = 'bc_ws';
  for (const [x, z, s] of [[5, 30, 1], [34, 31, 2], [4, 9, 3], [35, 8, 4]]) {
    const r = addObject(L, 'rock', x, z, { opts: { size: 1.1, seed: 40 + s, stone: 'snow' } });
    r.id = `rock_${s}`;
  }
  for (const [x, z, s] of [[4, 22, 1], [35, 20, 2], [6, 35, 3], [34, 36, 4]]) {
    const t = addObject(L, 'tree', x, z, { collider: true, opts: { kind: 'snowpine', height: 5.6, seed: 900 + s } });
    t.id = `pine_${s}`;
  }
  const ev = addObject(L, 'event', 2.5, 38.5, { on: 'use', run: ['toast The court is cold.'] });
  Object.assign(ev, { id: 'ev_note', minX: 2, maxX: 3, minZ: 38, maxZ: 39 });
  const crown = addObject(L, 'event', 0.5, 0.5, { on: 'change', once: true, run: ['cutscene', 'wait 3'] });
  Object.assign(crown, { id: 'ev_crown_phase', minX: 0, maxX: 1, minZ: 0, maxZ: 1, if: 'bc-crown-phase' });
  const cleared = addObject(L, 'event', 0.5, 1.5, { on: 'cleared', once: true, run: ['cutscene', 'wait 1.5', 'set crown-broken'] });
  Object.assign(cleared, { id: 'ev_crown', minX: 0, maxX: 1, minZ: 1, maxZ: 2, group: 'hushedking' });
  return L;
}

/** @returns {Level} the raw Rimeholt stretch */
export function makeRime() {
  const L = /** @type {any} */ (createEmptyLevel({ name: 'Rime Stair', width: 32, depth: 40, fill: 'n', level: 2, border: 2 }));
  Object.assign(L.legend, WINTER);
  Object.assign(L.environment, {
    timeOfDay: 22.5, clock: false, weather: 'frost', music: true, dust: true, respawn: false, season: 'winter', aurora: 0.8,
    soundtrack: { explore: 'rimeholt', battle: 'hushfight' },
  });
  L.spawn = { x: 16, z: 34, facing: 'up' };
  for (let j = 4; j <= 37; j++) for (let i = 14; i <= 17; i++) tile(L, i, j, 'h');
  const bell = addObject(L, 'belfry', 16, 3, { opts: { kind: 'hush', height: 10, bell: 'black', seed: 7669 } });
  bell.id = 'rh_hush_bell';
  // Rimeholt's braziers: dark until lit (`use`: their flag)
  for (const [n, x, z] of [[1, 12, 22], [2, 20, 28]]) {
    const out = addObject(L, 'monument', x, z, { opts: { kind: 'brazier', fire: 'out', seed: 300 + n } });
    out.id = `rh_brazier_${n}`;
    out.unless = `rh-brazier-${n}`;
    const lit = addObject(L, 'monument', x, z, { opts: { kind: 'brazier', fire: 'warm', seed: 400 + n } });
    lit.id = `rh_brazier_${n}_lit`;
    lit.when = `rh-brazier-${n}`;
  }
  group(L, 'rh_guards', 'hushguard', 16, 18, [[-1.5, 0], [1.5, 0], [0, -1.4]], { level: 9 });
  const ev = addObject(L, 'event', 2.5, 38.5, { on: 'use', run: ['toast The stair is cold.'] });
  Object.assign(ev, { id: 'ev_note', minX: 2, maxX: 3, minZ: 38, maxZ: 39 });
  return L;
}

/** Save both test levels into this browser's level storage. */
export function saveFixtures() {
  for (const [slot, make] of [[COURT_SLOT, makeCourt], [RIME_SLOT, makeRime]]) {
    const { level, warnings } = normalizeLevel(/** @type {() => Level} */ (make)());
    if (warnings.length) console.warn('[king]', warnings.join('; '));
    saveLocalLevel(/** @type {string} */ (slot), level);
  }
  return [COURT_SLOT, RIME_SLOT];
}

// =============================================================================================
// The page: hooks, helpers
// =============================================================================================

const G = () => window.__game;
const C = () => window.__game.combat;
const S = () => window.__game.combat.system;
const tick = () => new Promise((r) => setTimeout(r, 0));

/** The warm discs a test added (their removers). @type {(() => void)[]} */
const WARM = [];

/**
 * A warm disc at (x, z) — the stand-in of Linnet's Toll bell (the core's `sys.addWarmth`) until the
 * test ends (`coldAll`).
 * @param {number} x @param {number} z @param {number} [r]
 */
export function warmAt(x, z, r = 3.5) {
  WARM.push(S().addWarmth({ x, z, r }));
}

/** Remove every warm disc a test added. */
export function coldAll() {
  for (const off of WARM.splice(0)) off();
}
/** @type {string[]} */
const failures = [];

/**
 * @param {unknown} ok
 * @param {string} msg
 * @param {unknown} [detail]
 */
function check(ok, msg, detail) {
  if (ok) return true;
  const text = `[king] ${msg}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ''}`;
  failures.push(text);
  setTimeout(() => { throw new Error(text); });
  return false;
}

/** The toll of the running combat (null: none). */
export function toll() {
  return /** @type {any} */ (S().systems.find((s) => typeof (/** @type {any} */ (s)).douseAll === 'function') ?? null);
}

/** The King. */
export function king() {
  return S().enemies.find((e) => e.kind === 'hushedking' && !e.isAdd) ?? null;
}

/**
 * Wait for the game page, the combat, the bellwarden kit (a swap when the page has another); manual
 * stepping; the arrival's banner and legend off.
 */
export async function ready(ms = 90000) {
  const t0 = performance.now();
  const wait = async () => {
    while (!(window.__luminati?.loadMs && window.__game?.combat && window.__game.game.mode === 'play' && !document.getElementById('loading'))) {
      if (performance.now() - t0 > ms) throw new Error('[king] the game did not load');
      await new Promise((r) => setTimeout(r, 100));
    }
  };
  await wait();
  let g = G();
  if (g.game.playerKit !== 'bellwarden') {
    g.game.playerKit = 'bellwarden';
    await g.game.swapLevel(g.game.level, { source: g.game.source });
    await wait();
    g = G();
  }
  g.engine.manualStep = true;
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  for (let i = 0; i < 30; i++) g.engine.step(1 / 60);
  g.game.ui.hud.showHelp(false, { tab: false });
  g.game.ui.banner.hide();
  return { programsAtLoad: C().stats().programsAtLoad, loadMs: window.__luminati.loadMs, kit: g.game.playerKit };
}

/**
 * Run `frames` engine frames (1/60 s; `draw` every nth drawn); `each(i)` → true stops.
 * @param {number} frames
 * @param {(i: number) => boolean|void} [each]
 * @param {number} [draw]
 */
export async function run(frames, each, draw = 1) {
  const eng = G().engine;
  for (let i = 0; i < frames; i++) {
    eng.step(1 / 60, { render: i % draw === 0 });
    if (each && each(i) === true) return i + 1;
    if (i % 60 === 59) await tick();
  }
  return frames;
}

/** Join the three companions at level 10 (the party of four). */
export async function joinAll() {
  const g = G();
  for (const [id, c] of Object.entries(COMPANIONS)) {
    if (g.game.party?.records?.some?.((r) => r.id === id)) continue;
    const r = await g.party.join(id, { cls: c.cls, preset: c.rule });
    check(!!r, `the join of ${id} as ${c.cls} was refused`);
  }
  C().setPlayer({ level: 10 });
  await run(30);
  return S().allies.map((a) => a.info()).map((i) => ({ id: i.id, cls: i.cls, level: i.level, hp: i.hpMax }));
}

/**
 * A clean start: seed `n`, the reset hook, level 10, the player at (x, z) facing north, god mode
 * as asked; the toll back to its start; the extra warmth cleared.
 */
export async function fresh({ seed = 1, x = COURT.spawn.x, z = COURT.spawn.z, god = true } = {}) {
  const c = C();
  coldAll();
  // (the King back: a release before set crown-broken — its scene may still run — which takes his
  // group away)
  await run(600, () => !G().story.info().running);
  for (const f of ['crown-broken', 'bc-crown-phase']) if (G().story.get(f)) G().story.set(f, 0);
  await run(3);
  c.seed(seed);
  c.reset();
  c.setPlayer({ level: 10, potions: 3 });
  c.setPlayer({ hp: 9999, mp: 9999 });
  c.god(god);
  c.allyGod(god);
  c.freezeAI(false);
  c.aim(null);
  c.move(null);
  G().teleport(x, z);
  S().player.facing.set(0, 0, -1);
  for (const a of S().allies) a.placeAt?.(x + (a.id === 'corin' ? -1.5 : a.id === 'wenna' ? 1.5 : 0), z + 1.2);
  await run(2);
  return c;
}

/** Walk the player into the arena and step until the King engages (his intro played). */
export async function startFight() {
  G().teleport(COURT.king.x, COURT.king.z + 7);
  const k = king();
  let n = 0;
  await run(400, () => (++n, S().bossFight === k && k.state === 'engage'));
  const ok = check(S().bossFight === k && k.state === 'engage', 'the King\'s fight began (intro → engage)', { state: k.state });
  return ok ? n : 0;
}

/**
 * Record the combat events while `frames` frames run.
 * @param {number} frames
 * @param {(i: number) => boolean|void} [each]
 */
export async function record(frames, each) {
  const sys = S();
  const log = { hurts: [], allyHurts: [], hits: [], crits: 0, kills: [] };
  const on = {
    playerHurt: (d) => log.hurts.push(d),
    allyHurt: (id, d) => log.allyHurts.push([id, d]),
    hit: (t, d, crit) => {
      if (t && t !== 'player') {
        log.hits.push(d);
        if (crit) log.crits++;
      }
    },
    kill: (e) => log.kills.push(e.uid),
  };
  for (const k in on) sys.events.on(k, on[k]);
  try {
    const n = await run(frames, each);
    return { n, ...log };
  } finally {
    for (const k in on) sys.events.off(k, on[k]);
  }
}

/** The report of a suite: the failures so far. */
export function report(extra = {}) {
  return { failures: [...failures], ...extra };
}

/** Program count now and at load. */
export function programs() {
  const s = C().stats();
  check(s.programs === s.programsAtLoad, 'no program compiled after the warm-up', { programs: s.programs, atLoad: s.programsAtLoad });
  return { programs: s.programs, atLoad: s.programsAtLoad, drawCalls: G().state().drawCalls };
}

// =============================================================================================
// The checks
// =============================================================================================

/** Place the companions out of the way (behind the player, south) — the move checks watch only the player. */
function alliesAway() {
  const P = S().player.position;
  for (const [i, a] of S().allies.entries()) a.placeAt?.(P.x - 3 + i * 3, Math.min(COURT.spawn.z + 2, P.z + 9));
}

/**
 * One move forced from a clean fight: the player at `at` (u, relative to the King: x east, z south),
 * every other move held; its wind-up counted (frames, a marker shown) and the player's hurts.
 * `onState(state, king)` runs whenever the King's state changes during the move.
 * @param {string} move
 * @param {{ phase?: number, at?: [number, number], frames?: number, tail?: number, onState?: (state: string, k: any) => void }} [o]
 */
async function moveCase(move, { phase = 1, at = [0, 3], frames = 420, tail = 0, onState } = {}) {
  const c = await fresh({ god: true, x: COURT.king.x, z: COURT.king.z + 7 });
  await startFight();
  const k = king();
  if (phase > 1) {
    c.bossPhase(phase);
    await run(2);
  }
  c.boss.force(null);
  // (the move checks hold the toll: no pulse in their counts)
  const t = toll();
  if (t) t.wait = 999;
  k.poise = 1e9;
  const P = { x: k.position.x + at[0], z: k.position.z + at[1] };
  G().teleport(P.x, P.z);
  k.face(P.x, P.z);
  alliesAway();
  c.allyGod(true);
  c.god(false);
  await run(1);
  c.boss.force(/** @type {any} */ (move));
  let wind = 0;
  let marked = false;
  let started = false;
  let done = false;
  let last = '';
  /** @type {string[]} */
  const states = [];
  const log = await record(frames, () => {
    c.setPlayer({ hp: 9999 });
    const st = `${k.ai?.move ?? '-'}:${k.state}`;
    if (st !== last) {
      states.push(st);
      last = st;
      if (k.ai?.move === move || started) onState?.(k.state, k);
    }
    if (k.ai?.move === move && k.state === 'windup') {
      started = true;
      wind++;
      if (S().markerCount > 0) marked = true;
    }
    if (started && k.ai?.move !== move && (k.state === 'engage' || k.state === 'kneel')) {
      done = true;
      if (k.state === 'engage' && tail-- <= 0) return true;
    }
  });
  c.god(true);
  return { move, phase, wind, marked, started, done, hurts: log.hurts.length, dmg: log.hurts.reduce((a, b) => a + b, 0), states: states.slice(0, 8), kState: k.state };
}

export const tests = {
  /** The pack as loaded: the King's def, brain, sheet (19 × 64 columns, 4 rows), the toll (6 candidates lit). */
  async load() {
    const sys = S();
    const { BRAINS } = await import('../src/game/combat/ai/index.js');
    const { ENEMY_DEFS } = await import('../src/game/combat/defs.js');
    const { KING } = await import('../src/game/combat/packs/evermere/hushedking.js');
    const k = king();
    const sheet = sys.sheets.get('hushedking');
    const t = toll();
    const out = {
      sheet: sheet && `${sheet.canvas.width}x${sheet.canvas.height}`, brain: BRAINS.hushedking === KING, def: ENEMY_DEFS.hushedking?.hp,
      king: k && { hp: k.hp, state: k.state, phase: k.phase, poses: Object.keys(sheet.poses).length },
      toll: t?.info(), atlas: ['evkBell', 'evkBellDrop', 'evkRing', 'evkPeal', 'evkWave', 'evkWarm', 'evkSpike', 'evkBurst'].filter((n) => !sys.atlasFrames[n]),
      programsAtLoad: C().stats().programsAtLoad,
    };
    check(out.sheet === '1216x256', 'the King\'s sheet: 19 columns × 4 rows of 64 px', out.sheet);
    check(out.brain && out.def === ENEMY_DEFS.hushedking.hp, 'his brain and def registered', out);
    check(!!t && t.mode === 'base' && t.candidates.length === 6 && t.info().lit === 6, 'a toll at the Hush Bell, base mode, six braziers it can put out, all lit', out.toll);
    check(out.atlas.length === 0, 'every FX frame of the king package in the atlas', out.atlas);
    return report(out);
  },

  /** Each move forced (phase 1–3): a wind-up ≥ 18 f with a marker, the player hit when he stands in it. */
  async moves() {
    const out = {};
    const t = toll();
    out.peal = await moveCase('peal', { at: [0, 3] });
    // stepped back out of the cone's reach as it winds up: no hit
    out.pealOut = await moveCase('peal', { at: [0, 3], onState: (st, k) => { if (st === 'windup') G().teleport(k.position.x, k.position.z + 6.4); } });
    out.toll = await moveCase('toll', { at: [0, 3.8], frames: 520, tail: 360 });
    // outside the bell's rings once it is planted: no hit
    out.tollOut = await moveCase('toll', {
      at: [0, 3.8], frames: 520, tail: 360,
      onState: (st, k) => { if (st === 'recover' && k.ai.move === 'toll') G().teleport(k.ai.tx + 5.2, k.ai.tz + 1); },
    });
    out.leap = await moveCase('leap', { at: [0, 8] });
    const kk = king();
    out.leap.landedFrom = +Math.hypot(kk.position.x - COURT.king.x, kk.position.z - (COURT.king.z + 8)).toFixed(2);
    out.sweep = await moveCase('sweep', { at: [2.2, 0], frames: 600 });
    out.lane = await moveCase('lane', { phase: 2, at: [0, 7] });
    out.carillon = await moveCase('carillon', { phase: 3, at: [0, 3], frames: 600 });
    // phase 3: he rings the Hush Bell when it is due
    {
      const c = await fresh({ god: true, x: COURT.king.x, z: COURT.king.z + 7 });
      await startFight();
      c.bossPhase(3);
      await run(2);
      c.boss.force(null);
      const k = king();
      t.wait = 0;
      let rang = false;
      let beats = false;
      await run(300, () => {
        if (k.ai.move === 'ring') rang = true;
        if (t.stage === 'beats') beats = true;
        return rang && beats;
      });
      out.ring = { rang, beats, mode: t.mode };
      check(rang && beats, 'phase 3: he rings the Hush Bell when its period is done (the toll\'s beats begin)', out.ring);
    }
    for (const [name, r] of Object.entries(out)) {
      if (name === 'ring') continue;
      check(r.started && r.wind >= 18 && r.marked, `${name}: forced, a wind-up of ≥ 18 f with a marker`, r);
    }
    for (const name of ['peal', 'toll', 'leap', 'sweep', 'lane', 'carillon']) check(out[name].hurts >= 1, `${name}: it hits the player standing in it`, out[name]);
    check(out.pealOut.hurts === 0, 'peal: out of the cone\'s reach, no hit', out.pealOut);
    check(out.tollOut.hurts === 0, 'black toll: outside its rings, no hit', out.tollOut);
    check(out.leap.landedFrom < 2, 'leap: he lands where the player stood', out.leap.landedFrom);
    check(out.carillon.states.some((s) => s.endsWith(':kneel')), 'carillon: he kneels after the chord', out.carillon.states);
    return report(out);
  },

  /** The Carillon's punish window: 4 s kneeling, exposed — every hit a critical. */
  async kneel() {
    const c = await fresh({ god: true, x: COURT.king.x, z: COURT.king.z + 7 });
    await startFight();
    c.bossPhase(3);
    await run(2);
    const k = king();
    toll().wait = 999;
    k.poise = 1e9;
    c.boss.force(/** @type {any} */ ('carillon'));
    await run(400, () => k.state === 'kneel');
    let n = 0;
    let kneelT = 0;
    G().teleport(k.position.x, k.position.z + 1.6);
    const log = await record(400, (i) => {
      c.aim(k.position.x, k.position.z);
      if (i % 9 === 0) c.press('attack');
      if (k.state === 'kneel') {
        n++;
        kneelT = Math.max(kneelT, k.t);
      }
      else return true;
    });
    c.aim(null);
    const out = { kneelFrames: n, kneelS: +kneelT.toFixed(3), hits: log.hits.length, crits: log.crits };
    check(kneelT >= 3.9 && kneelT <= 4.05, 'the kneel lasts 240 f of the enemy clock (hit-stops stretch it on screen)', out);
    check(log.hits.length >= 3 && log.crits === log.hits.length, 'every hit on the kneeling King is a critical', out);
    return report(out);
  },

  /**
   * The court's toll: harmless outside a fight; in phase 2 a flat hit and a knockdown outside
   * warmth, none inside, a brazier put out after each landing (the flag set) and relit by a reset;
   * in phase 3 every brazier out and Linnet's Toll bell (a stub warmth zone) the only shelter; no
   * toll under a story scene.
   */
  async toll() {
    const out = {};
    const t = toll();
    const c = C();
    const lands = async (frames = 900) => {
      const n0 = t.lands;
      const log = await record(frames, () => {
        c.setPlayer({ hp: 9999 });
        return t.lands > n0 && !t.douse && t.stage === 'idle';
      });
      return { landed: t.lands > n0, hurts: log.hurts, allyHurts: log.allyHurts.length };
    };
    const lit = () => t.info().lit;
    // A. outside the fight (the court before the King): the toll comes, harms no one
    await fresh({ god: false });
    t.wait = 0.05;
    let stages = new Set();
    const a = await record(900, () => {
      c.setPlayer({ hp: 9999 });
      stages.add(t.stage);
      return t.lands > 0 && t.stage === 'idle';
    });
    out.outside = { mode: t.mode, lands: t.lands, hurts: a.hurts.length, stages: [...stages], engaged: S().engaged };
    check(t.mode === 'base' && t.lands === 1 && a.hurts.length === 0, 'outside a fight the toll lands on no one', out.outside);
    check(['beats', 'wave', 'idle'].every((s) => stages.has(s)), 'a toll: its beats, its rolling ring, idle again', out.outside);
    // B. phase 2: the court
    await fresh({ god: true, x: COURT.king.x, z: COURT.king.z + 7 });
    await startFight();
    c.bossPhase(2);
    await run(2);
    c.boss.force(null);
    king().poise = 1e9;
    alliesAway();
    c.god(false);
    G().teleport(20, 22);
    await run(2);
    out.courtMode = t.mode;
    t.wait = 0.05;
    let knocked = false;
    const n0 = t.lands;
    const b1 = await record(900, () => {
      c.setPlayer({ hp: 9999 });
      if (t.lands > n0 && c.state().player.action === 'knockdown') knocked = true;
      return t.lands > n0 && !t.douse && t.stage === 'idle';
    });
    await run(3);
    out.court1 = { hurts: b1.hurts, knocked, set: [...t.set], lit: lit() };
    check(t.mode === 'court' && b1.hurts.includes(30), 'phase 2: outside warmth the toll lands a flat 30', out.court1);
    check(knocked, 'phase 2: and knocks the player down', out.court1);
    check(t.set.size === 1 && lit() === 5, 'phase 2: a brazier dies after the toll (its flag set)', out.court1);
    // standing in a lit brazier's warmth: no hit — and that brazier is the next to die
    const keep = t.candidates.find((k) => !t.set.has(k.flag) && k.x > 25 && k.z < 20);
    G().teleport(keep.x - 1.2, keep.z + 0.6);
    await run(2);
    t.wait = 0.05;
    const b2 = await lands();
    await run(3);
    out.court2 = { at: keep.id, ...b2, set: [...t.set], lit: lit() };
    check(b2.landed && b2.hurts.length === 0, 'phase 2: inside a lit brazier\'s warmth, no hit', out.court2);
    check(t.set.has(keep.flag) && lit() === 4, 'phase 2: the brazier that sheltered her dies after it', out.court2);
    // a reset (a lost fight) lights them again
    c.reset();
    await run(4);
    out.reset = { mode: t.mode, set: [...t.set], lit: lit(), flags: t.candidates.map((k) => G().story.get(k.flag)) };
    check(t.mode !== 'court' && t.set.size === 0 && lit() === 6 && out.reset.flags.every((v) => !v), 'a reset relights every brazier (their flags cleared)', out.reset);
    // C. phase 3: every brazier out, the Toll bell the only warmth
    await fresh({ god: true, x: COURT.king.x, z: COURT.king.z + 7 });
    await startFight();
    c.bossPhase(3);
    await run(4);
    c.boss.force(null);
    king().poise = 1e9;
    alliesAway();
    c.god(false);
    G().teleport(20, 22);
    out.crownLit = lit();
    check(t.mode === 'crown' && lit() === 0, 'phase 3: every brazier out', { mode: t.mode, lit: lit() });
    t.wait = 0;
    const c1 = await lands();
    out.crown1 = c1;
    check(c1.landed && c1.hurts.includes(30), 'phase 3: he rings it; outside warmth, a hit', c1);
    const P = S().player.position;
    warmAt(P.x, P.z);
    t.wait = 0;
    const c2 = await lands();
    coldAll();
    out.crown2 = c2;
    check(c2.landed && c2.hurts.length === 0, 'phase 3: inside Linnet\'s Toll bell (its warmth zone), no hit', c2);
    // D. under a story scene: no toll
    await fresh({ god: true, x: COURT.king.x, z: COURT.king.z + 7 });
    await startFight();
    c.bossPhase(2);
    await run(2);
    c.boss.force(null);
    c.god(false);
    t.wait = 0.05;
    G().story.run(['cutscene', 'wait 2']);
    let ran = false;
    const d = await record(200, () => {
      c.setPlayer({ hp: 9999 });
      if (t.stage !== 'idle') ran = true;
    });
    out.scene = { ran, hurts: d.hurts.length, wait: +t.wait.toFixed(2), running: G().story.info().running };
    check(!ran && d.hurts.length === 0, 'no toll under a story scene', out.scene);
    await run(240);
    return report(out);
  },

  /**
   * The phases as they come: 65 % — the court (the adds, the toll's court mode); 30 % — the crown
   * (the flag `bc-crown-phase`, the scene it starts: the King stands still in it; every brazier
   * out).
   */
  async phases() {
    const out = {};
    const c = await fresh({ god: true, x: COURT.king.x, z: COURT.king.z + 7 });
    await startFight();
    const k = king();
    const t = toll();
    c.setBossHp(0.655);
    c.damage(k.uid, 200);
    let entered = -1;
    let n = 0;
    await run(400, () => {
      n++;
      if (entered < 0 && k.state === 'phase') entered = n;
      return entered >= 0 && k.state === 'engage';
    });
    out.p2 = { phase: k.phase, adds: k.ai.adds.map((a) => a.kind), alive: k.ai.adds.filter((a) => a.alive).length, mode: t.mode, frames: n - entered };
    check(k.phase === 2 && t.mode === 'court', 'at 65 %: phase 2, the toll\'s court', out.p2);
    check(k.ai.adds.filter((a) => a.kind === 'hushguard').length === 2, 'phase 2: two Hushguard rise (the cantor too once the core pools a list of adds)', out.p2);
    c.setBossHp(0.305);
    c.damage(k.uid, 200);
    let sceneAt = -1;
    let tAt = 0;
    let stateAt = '';
    let frozen = true;
    n = 0;
    await run(600, () => {
      n++;
      const running = !!G().story.info().running;
      if (running && sceneAt < 0) {
        sceneAt = n;
        tAt = k.t;
        stateAt = k.state;
      } else if (running && (k.t !== tAt || k.state !== stateAt)) frozen = false;
      return sceneAt >= 0 && !running && k.state === 'engage';
    });
    out.p3 = { phase: k.phase, flag: G().story.get('bc-crown-phase'), scene: sceneAt, frozen, stateAt, mode: t.mode, lit: t.info().lit, state: k.state };
    check(k.phase === 3 && out.p3.flag === 1, 'at 30 %: phase 3, the flag bc-crown-phase set', out.p3);
    check(sceneAt > 0 && frozen && stateAt === 'phase', 'the crown scene runs; the King stands still in it', out.p3);
    check(t.mode === 'crown' && out.p3.lit === 0, 'phase 3: the toll is his, every brazier out', out.p3);
    G().story.set('bc-crown-phase', 0);
    return report(out);
  },

  /**
   * The release: the crown shatters at the kill frame, he kneels uncrowned `bare` frames later and
   * stays (never fades); the fight is over, the Hush Bell silent; the authors' `cleared` event sets
   * `crown-broken` and the group leaves. Then the same with a stand-in for the core's
   * `ctx.release` (his HP stops at 1, he calls it).
   */
  async release() {
    const out = {};
    const { KING_TUNING } = await import('../src/game/combat/packs/evermere/defsKing.js');
    const sheet = S().sheets.get('hushedking');
    const once = async (label, kill, viaEvent = true) => {
      const c = await fresh({ god: true, x: COURT.king.x, z: COURT.king.z + 7 });
      await startFight();
      c.bossPhase(3);
      await run(4);
      const k = king();
      const t = toll();
      const hpBefore = await kill(c, k);
      const r = { hpBefore, alive: k.alive, released: k.ai.released && k.released, col0: k._poseCol === sheet.poses.crownBreak };
      // (`bare` frames of the enemies' clock: the kill's hit-stop and slow motion stretch them)
      let bareAt = -1;
      await run(90, (i) => {
        if (k._poseCol === sheet.poses.kneelBare) {
          bareAt = i + 1;
          return true;
        }
      });
      r.colBare = bareAt > 0;
      r.bareFrames = bareAt;
      // (he stays, kneeling and never fading, until the story's crown-broken takes the group)
      let stayed = 0;
      let kept = true;
      await run(viaEvent ? 600 : 150, () => {
        if (G().story.get('crown-broken') === 1) return true;
        stayed++;
        if (!k.sprite.visible || k.sprite.opacity !== 1) kept = false;
      });
      r.visible = kept;
      r.stayed = stayed;
      r.opacity = 1;
      r.fight = S().bossFight?.uid ?? null;
      r.defeated = S().bossDefeated;
      r.toll = t.mode;
      // the cleared event's scene sets crown-broken (its once spent: the test sets it): the group leaves
      if (!viaEvent) G().story.set('crown-broken', 1);
      let left = false;
      await run(600, () => {
        if (G().story.get('crown-broken') === 1 && !k.sprite.visible) left = true;
        return left;
      });
      r.crownBroken = G().story.get('crown-broken');
      r.left = left;
      // after the scene: nothing of the boss's defeat comes back (no bar, banner, results card)
      await run(600, () => !G().story.info().running);
      const ui = S().ui;
      let bar = 0;
      let banner = 0;
      await run(180, () => {
        if (ui.combat?.boss.visible) bar++;
        if (ui.banner?.visible) banner++;
      });
      r.after = { bar, banner, bannerText: ui.banner?._titleText ?? null };
      out[label] = r;
      check(r.released && r.col0 && r.colBare, `${label}: the crown shatters at the kill frame, he kneels uncrowned ${KING_TUNING.bare} f later`, r);
      check(r.visible && r.opacity === 1 && r.fight === null && r.defeated && r.toll === 'silent', `${label}: he stays, the fight is over, the Hush Bell silent`, r);
      check(r.left && r.crownBroken === 1, `${label}: the cleared event sets crown-broken and the group leaves`, r);
      check(r.after.bar === 0, `${label}: after the scene the boss bar does not come back`, r.after);
      G().story.set('crown-broken', 0);
      await run(4);
      c.reset();
      await run(4);
    };
    // the hook's damage to 0 HP: his def's release (COMBAT.md §30.7)
    await once('damage', (c, k) => {
      c.setBossHp(0.01);
      const hp = k.hp;
      c.damage(k.uid, 99999);
      return hp;
    });
    // the player's own hits to 0 HP
    await once('hits', async (c, k) => {
      c.setBossHp(0.006);
      const hp = k.hp;
      G().teleport(k.position.x, k.position.z + 1.6);
      await run(900, (i) => {
        c.aim(k.position.x, k.position.z);
        if (i % 8 === 0) c.press('attack');
        return !k.alive;
      });
      c.aim(null);
      return hp;
    }, false);
    return report(out);
  },

  /**
   * The balance probe: the whole fight in fixed steps with the party of four at level 10, from the
   * arena's gate to the release (or `seconds`). The player bot walks to the King (an add within 5 u
   * first: the cantor before the guards), swings every 8 f in reach, uses Peal / Toll / Carillon
   * (the kit's three slots) when ready; `careless`: no god mode, no dodging, a draught below 35 %
   * HP (after three, a refill counted as a save) — else god mode (the flawless bound: every frame
   * spent fighting). The companions fight by their rules, not shielded.
   * @param {{ seed?: number, careless?: boolean, seconds?: number }} [o]
   */
  async probe({ seed = 1, careless = false, seconds = 400 } = {}) {
    const c = await fresh({ seed, god: !careless, x: COURT.king.x, z: COURT.king.z + 9 });
    c.allyGod(false);
    for (const a of S().allies) c.allySet(a.id, { hp: 99999, mp: 99999 });
    c.setPlayer({ potions: 3, hp: 9999, mp: 9999 });
    if (!(await startFight())) return report({ seed, careless, skipped: 'no fight' });
    const k = king();
    const sys = S();
    const pc = sys.pc;
    const P = sys.player.position;
    let f = 0;
    let p2 = -1;
    let p3 = -1;
    let draughts = 0;
    let saves = 0;
    let taken = 0;
    let tolls = 0;
    const toll0 = toll()?.lands ?? 0;
    let allyTaken = 0;
    let downs = 0;
    const onHurt = (d) => { taken += d; };
    const onAlly = (id, d) => { allyTaken += d; };
    const onDown = () => { downs++; };
    sys.events.on('playerHurt', onHurt);
    sys.events.on('allyHurt', onAlly);
    sys.events.on('allyDown', onDown);
    const st = { path: null, pathAt: -999, pathFor: '' };
    const N = Math.round(seconds * 60);
    try {
      for (; f < N; f++) {
        if (k.ai.released || !k.alive) break;
        if (k.phase >= 2 && p2 < 0) p2 = f;
        if (k.phase >= 3 && p3 < 0) p3 = f;
        // the target: an add near the player (the cantor first), else the King
        let target = k;
        let bd = Math.hypot(k.position.x - P.x, k.position.z - P.z) - k.radius;
        for (const a of k.ai.adds) {
          if (!a.alive) continue;
          const d = Math.hypot(a.position.x - P.x, a.position.z - P.z) - (a.kind === 'cantor' ? 3 : 0);
          if (d < 5 && d < bd) { bd = d; target = a; }
        }
        const q = target.position;
        c.aim(q.x, q.z);
        const pl = c.state().player;
        if (f % 6 === 0 && pl.action == null) {
          const cd = pl.cooldowns;
          if (pl.mp >= 30 && cd[2] <= 0 && bd < 4) c.press('skill3');
          else if (pl.mp >= 16 && cd[1] <= 0 && bd < 6) c.press('skill2');
          else if (pl.mp >= 8 && cd[0] <= 0 && bd < 3.5) c.press('skill1');
        }
        if (bd > 1.6) {
          let mx = q.x - P.x;
          let mz = q.z - P.z;
          if (bd > 3) {
            if (!st.path || f - st.pathAt > 48 || st.pathFor !== target.uid) {
              st.path = c.path(P.x, P.z, q.x, q.z, 60);
              st.pathAt = f;
              st.pathFor = target.uid;
            }
            const p = st.path;
            if (p && p.length) {
              while (p.length > 1 && Math.hypot(p[0][0] - P.x, p[0][1] - P.z) < 0.9) p.shift();
              mx = p[0][0] - P.x;
              mz = p[0][1] - P.z;
            }
          }
          const l = Math.hypot(mx, mz) || 1;
          c.move(mx / l, mz / l);
        } else {
          c.move(0, 0);
          if (f % 8 === 0) c.press('attack');
        }
        if (careless && pc.alive && pc.hp < pc.hpMax * 0.35) {
          if (draughts < 3 && pl.action == null) {
            c.press('draught');
            draughts++;
          } else if (draughts >= 3) {
            c.setPlayer({ hp: 9999 });
            saves++;
          }
        }
        if (!pc.alive) break;
        G().engine.step(1 / 60, { render: f % 4 === 0 });
        if (f % 60 === 59) await tick();
      }
    } finally {
      sys.events.off('playerHurt', onHurt);
      sys.events.off('allyHurt', onAlly);
      sys.events.off('allyDown', onDown);
      c.move(null);
      c.aim(null);
    }
    tolls = (toll()?.lands ?? 0) - toll0;
    const T = (n) => +(n / 60).toFixed(1);
    const out = {
      seed, careless, seconds: T(f), released: k.ai.released, hpLeft: Math.round((100 * k.hp) / k.hpMax),
      phases: [T(p2 < 0 ? f : p2), T(p3 < 0 ? 0 : p3 - p2), T(p3 < 0 ? 0 : f - p3)],
      taken, draughts, saves, tolls, allyTaken: Math.round(allyTaken), allyDowns: downs,
    };
    return report(out);
  },

  /**
   * Set up a still for a screenshot (the json's next step takes it; the last stepped frame drawn):
   * 'gate' — the court from its gate, the King by the Hush Bell (the play camera); 'r2' — the
   * story's shot under the Hush Bell (yaw 0, pitch 22, dist 18, fov 26, lift 3); 'peal' — the
   * Black Peal sounding over a planted black bell; 'toll' — the Hush Bell's ring rolling toward
   * the player, the warm rings flashing; 'carillon' — the four black bells, the chord; 'kneel' —
   * stunned, the crown exposed; 'shatter' — the release's second frame; 'bare' — 1 s after it.
   * @param {string} name
   */
  async still(name) {
    const c = C();
    const story = G().story;
    const k = () => king();
    const near = (dz = 6, dx = 0) => G().teleport(k().position.x + dx, k().position.z + dz);
    // (the last still's scene ends first)
    if (story.info().running) story.skip();
    await run(120, () => !story.info().running);
    if (name === 'gate' || name === 'r2') {
      await fresh({ god: true, x: COURT.king.x, z: COURT.king.z + 13.5 });
      await run(30);
      if (name === 'r2') {
        story.run(['cutscene', 'shot on hushedking yaw 0 pitch 22 dist 18 fov 26 lift 3 nowait', 'wait 8']);
        await run(150);
      }
      return name;
    }
    await fresh({ god: true, x: COURT.king.x, z: COURT.king.z + 7 });
    await startFight();
    const t = toll();
    t.wait = 999;
    k().poise = 1e9;
    c.allyGod(true);
    if (name === 'peal') {
      c.boss.force(/** @type {any} */ ('toll'));
      near(4);
      await run(240, () => k().ai.move === 'toll' && k().state === 'recover');
      await run(40);
      c.boss.force(/** @type {any} */ ('peal'));
      near(3.2, -1);
      await run(240, () => k().ai.move === 'peal' && k().state === 'active');
      await run(3);
      return name;
    }
    if (name === 'toll') {
      c.bossPhase(2);
      await run(2);
      c.boss.force(null);
      G().teleport(20, 23);
      t.wait = 0;
      const P = S().player.position;
      await run(400, () => t.stage === 'wave' && t.R >= Math.hypot(P.x - t.x, P.z - t.z) - 5);
      return name;
    }
    c.bossPhase(3);
    await run(2);
    t.wait = 999;
    c.boss.force(/** @type {any} */ ('carillon'));
    near(4.5);
    if (name === 'carillon') {
      await run(400, () => k().ai.move === 'carillon' && k().state === 'active' && k().ai.carK >= 4);
      await run(6);
      return name;
    }
    await run(600, () => k().state === 'kneel');
    if (name === 'kneel') {
      await run(30);
      return name;
    }
    c.setBossHp(0.01);
    c.damage(k().uid, 99999);
    await run(name === 'shatter' ? 2 : 60);
    return name;
  },

  /**
   * The review's fixes (EV-19, EV-43, EV-54): a planted black bell falls silent with the crown (no
   * `tollBell` in the 6 s after `crownShatter`, its sprite sunk); braziers a save caught dark burn
   * again at the next fight's start; a scene does not drop the court's pending douse.
   */
  async review() {
    const out = {};
    const c = C();
    const audio = G().audio;
    // EV-19: the bells after the release
    {
      await fresh({ god: true, x: COURT.king.x, z: COURT.king.z + 7 });
      await startFight();
      c.bossPhase(3);
      await run(4);
      const k = king();
      toll().wait = 999;
      k.poise = 1e9;
      c.boss.force(/** @type {any} */ ('toll'));
      G().teleport(k.position.x, k.position.z + 4);
      await run(300, () => k.ai.move === 'toll' && k.state === 'recover');
      await run(20);
      const planted = k.ai.bells.filter((b) => b.toll && b.t < b.life).length;
      /** @type {string[]} */
      const heard = [];
      const play = audio.playSfx;
      audio.playSfx = (name, o) => {
        heard.push(name);
        return play.call(audio, name, o);
      };
      try {
        c.setBossHp(0.01);
        c.damage(k.uid, 99999);
        await run(360);
      } finally {
        audio.playSfx = play;
      }
      const shatter = heard.indexOf('crownShatter');
      out.bells = { planted, shatter: shatter >= 0, tollBell: heard.slice(shatter + 1).filter((n) => n === 'tollBell').length, sunk: k.ai.bells.every((b) => b.at.y < -1000), live: k.ai.bells.filter((b) => b.t < b.life).length };
      check(planted === 1 && out.bells.shatter && out.bells.tollBell === 0 && out.bells.sunk, 'EV-19: a planted black bell falls silent and out of sight with the crown', out.bells);
      await run(600, () => !G().story.info().running);
    }
    // EV-43: a save caught two braziers dark — the level's combat starts with all six lit (its first
    // active frame, as after a Continue: the toll's start marked undone, the flags of a save set)
    {
      await fresh({ god: true });
      const t = toll();
      G().story.set('bc-brazier-1-out', 1);
      G().story.set('bc-brazier-2-out', 1);
      await run(3);
      const dark = t.info().lit;
      t._started = false;
      await run(6);
      out.dark = dark;
      out.continue = { flags: t.candidates.map((x) => G().story.get(x.flag) ?? 0), lit: t.info().lit };
      check(out.dark === 4 && out.continue.flags.every((v) => !v) && out.continue.lit === 6, 'EV-43: braziers a save caught dark burn again at the fight\'s start', { dark: out.dark, ...out.continue });
    }
    // EV-54: a scene right after a court landing keeps the douse
    {
      await fresh({ god: true, x: COURT.king.x, z: COURT.king.z + 7 });
      await startFight();
      c.bossPhase(2);
      await run(2);
      c.boss.force(null);
      king().poise = 1e9;
      alliesAway();
      G().teleport(20, 22);
      const t = toll();
      t.wait = 0.05;
      const n0 = t.lands;
      await run(600, () => t.lands > n0);
      const pending = !!t.douse;
      G().story.run(['cutscene', 'wait 1']);
      await run(240, () => !G().story.info().running && !t.douse);
      await run(3);
      out.douse = { pending, set: [...t.set], lit: t.info().lit };
      check(pending && t.set.size === 1 && out.douse.lit === 5, 'EV-54: a scene after the landing keeps the court\'s douse', out.douse);
    }
    return report(out);
  },

  /**
   * EV-59: once the story holds `crown-broken` the Hush Bell stands silent on any level (Rimeholt in
   * the epilogue) — no beat in 30 s with its wait spent.
   */
  async rimeSilent() {
    const t = toll();
    await fresh({ god: true, x: 16, z: 30 });
    G().story.set('crown-broken', 1);
    await run(3);
    t.wait = 0;
    let beats = 0;
    await run(1800, () => {
      if (t.stage !== 'idle') beats++;
    });
    const out = { mode: t.mode, beats, tolls: t.tolls };
    check(t.mode === 'silent' && beats === 0, 'EV-59: no toll after crown-broken', out);
    G().story.set('crown-broken', 0);
    return report(out);
  },

  /** Rimeholt's toll: base mode in a pack fight — a hit outside warmth, none at a lit brazier; never puts one out. */
  async rime() {
    const out = {};
    const t = toll();
    const c = C();
    out.start = t.info();
    check(!!t && t.candidates.length === 0, 'Rimeholt\'s braziers start dark: none the toll can put out', out.start);
    await fresh({ god: false, x: 16, z: 24 });
    c.wake('all');
    await run(30);
    out.engaged = S().engaged;
    c.freezeAI(true);
    t.wait = 0.05;
    const n0 = t.lands;
    const a = await record(900, () => {
      c.setPlayer({ hp: 9999 });
      return t.lands > n0 && t.stage === 'idle';
    });
    out.outside = { hurts: a.hurts, engaged: S().engaged };
    check(S().engaged && a.hurts.includes(30), 'in a pack fight, outside warmth: the toll\'s hit', out.outside);
    G().story.set('rh-brazier-1', 1);
    await run(3);
    G().teleport(12, 22.8);
    await run(2);
    t.wait = 0.05;
    const n1 = t.lands;
    const b = await record(900, () => {
      c.setPlayer({ hp: 9999 });
      return t.lands > n1 && t.stage === 'idle';
    });
    out.inside = { hurts: b.hurts, lit: t.info().lit, zones: S().ctx.warmthZones().length, set: [...t.set] };
    check(b.hurts.length === 0 && t.set.size === 0, 'at a lit brazier: no hit; Rimeholt\'s toll puts none out', out.inside);
    c.freezeAI(false);
    G().story.set('rh-brazier-1', 0);
    return report(out);
  },
};

// helpers for the json's evals
/** @type {any} */ (window).KING = { tests, saveFixtures, warmAt, coldAll, ready, run, joinAll, fresh, startFight, record, report, programs, toll, king, COURT, check };
