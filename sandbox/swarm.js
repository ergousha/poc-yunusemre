/**
 * The swarms' sandbox (docs/contracts/DRAGON_CAMPAIGN.md §6.7, the swarm package): art review of the
 * Scalekin Skirmisher, the Ashwing Whelp and the Ember Imp sheets and their FX frames, and an
 * in-page fixture level for the scripted checks `sandbox/swarm.*.json`.
 *
 * Art: from `sandbox/index.html` (any page of the dev server), `import('/sandbox/swarm.js').then((m)
 * => m.art({ z: 6 }))` replaces the page with every sheet zoomed on arid and grass grounds, a crowd
 * at the game's scale and the FX frames.
 *
 * Fixture: `makeSwarmFixture()` — a 56 × 48 arid flat at golden hour with a few sandstone
 * outcrops, scree, basalt and ash patches; three swarm groups of 8 (level 10, `swarm: true`) that
 * appear on the story flag `swarm-wave` — Scalekin Skirmishers ahead (north), Ashwing Whelps on the
 * east flank, Ember Imps on the west — round the player's spawn; an `event` gives the level a story
 * (so `when` applies). `play()` (from the game page) builds it and plays it in the browser slot
 * `swarm-fixture`; `tests.*` are the scripted checks (`sandbox/swarm.*.json`): each returns a
 * JSON-able record and throws (asynchronously: a page error, the harness exits 1) on a failed
 * assertion.
 */
import { createEnemySheet } from '../src/engine/pixel/MonsterSprites.js';
import { createFxAtlas } from '../src/engine/pixel/FxSprites.js';
import { FRAMES as SWARM_FX } from '../src/engine/pixel/fx/swarmFx.js';
import { createEmptyLevel, addObject, setTile, setHeightLevel } from '../src/engine/level/LevelFormat.js';

/** @import { Level } from '../src/engine/level/types.js' */
/** @import { Enemy } from '../src/game/combat/Enemy.js' */

/** The swarm kinds. */
export const SWARM_KINDS = /** @type {const} */ (['kobold', 'whelp', 'emberimp']);

// =============================================================================================
// The fixture level
// =============================================================================================

export const FIXTURE_SLOT = 'swarm-fixture';

/** Named points of the fixture (world units). */
export const SWARM = Object.freeze({
  spawn: { x: 28.5, z: 32.5 },
  flag: 'swarm-wave',
  groups: Object.freeze({
    kobolds: { kind: 'kobold', x: 28.5, z: 13.5 },
    whelps: { kind: 'whelp', x: 46.5, z: 27.5 },
    imps: { kind: 'emberimp', x: 10.5, z: 23.5 },
  }),
});

/**
 * The fixture (raw; `playLocal` normalises it).
 * @returns {Level}
 */
export function makeSwarmFixture() {
  const L = /** @type {any} */ (createEmptyLevel({ name: 'Swarm Fixture', width: 56, depth: 48, fill: 'A', level: 2, border: 2 }));
  L.subtitle = 'Where the Packs Run';
  // arid ground through custom legend characters (the textures of src/engine/pixel/textures/arid.js)
  Object.assign(L.legend, {
    A: { top: 'arid_dirt', side: 'arid_dirt_side', walkable: true },
    R: { top: 'scree', side: 'arid_dirt_side', walkable: true },
    B: { top: 'basalt', side: 'basalt_cliff', walkable: true },
    H: { top: 'ash', side: 'basalt_cliff', walkable: true },
    D: { top: 'dry_grass', side: 'arid_dirt_side', lip: 'dry_grass_side', walkable: true },
    X: { top: 'sandstone', side: 'sandstone_cliff', walkable: false },
  });
  Object.assign(L.environment, { timeOfDay: 17.3, clock: false, weather: 'clear', music: true, dust: true, climate: 'arid', respawn: false });
  L.spawn = { x: SWARM.spawn.x, z: SWARM.spawn.z, facing: 'up' };
  /** @type {(i0: number, i1: number, j0: number, j1: number, ch: string|null, lvl?: number) => void} */
  const rect = (i0, i1, j0, j1, ch, lvl) => {
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (ch) setTile(L, i, j, ch);
      if (lvl !== undefined) setHeightLevel(L, i, j, lvl);
    }
  };
  // ground variety: a scree band, dry grass tufts, a basalt and ash field to the north-east
  rect(4, 51, 20, 22, 'R');
  rect(6, 14, 34, 42, 'D');
  rect(40, 50, 36, 43, 'D');
  rect(34, 50, 6, 16, 'B');
  rect(38, 46, 9, 13, 'H');
  // sandstone outcrops the packs must path round
  rect(20, 23, 22, 24, 'X', 5);
  rect(34, 36, 28, 31, 'X', 6);
  rect(15, 16, 14, 17, 'X', 4);
  // (each pack stands in a loose cluster — explicit spots — while its home radius is wide: the
  // swarm groups' "no leash" (the combat core's) also holds before that lands — the leash slack is
  // leash + radius, a flier's clamp radius + 8)
  /** @type {[number, number][]} */
  const cluster = [[0, 0], [-1.2, 0.6], [1.2, 0.6], [-0.6, -1.1], [0.7, -1.1], [-2.2, -0.2], [2.2, -0.2], [0, 1.6]];
  for (const [id, g] of Object.entries(SWARM.groups)) {
    const o = addObject(L, 'enemy', g.x, g.z, { kind: g.kind, count: 8, radius: 12, level: 10, elite: false, name: '', swarm: true, when: SWARM.flag });
    o.id = id;
    o.spotOffsets = cluster;
  }
  // a story (so the groups' `when` applies): an event that never fires
  addObject(L, 'event', 3.5, 45.5, { minX: 2.5, maxX: 4.5, minZ: 44.5, maxZ: 46.5, on: 'change', if: 'never-set', run: ['set dummy'] });
  return L;
}

/**
 * From the game page: build the fixture and play it (navigates; wait for `ready()` after).
 * @param {string} [query]
 * @returns {Promise<string>} the slot
 */
export async function play(query = 'autostart=1') {
  for (let k = 0; k < 300 && !(window.__luminati && window.__luminati.loadMs); k++) await sleep(100);
  return window.__luminati.playLocal(makeSwarmFixture(), FIXTURE_SLOT, query);
}

/** @param {number} ms */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Wait until the fixture's game has loaded (combat on), lock the resolution governor.
 * @returns {Promise<any>} `window.__game`
 */
export async function ready() {
  for (let k = 0; k < 600 && !(window.__luminati?.loadMs && window.__game?.combat); k++) await sleep(100);
  const g = window.__game;
  if (!g?.combat) throw new Error('swarm fixture: no combat');
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  return g;
}

/**
 * Wait until the combat clock has run `seconds` more (real frames; at most 30 s of wall time).
 * @param {number} seconds
 */
async function waitCombat(seconds) {
  const t0 = C().state().time;
  for (let k = 0; k < 600 && C().state().time < t0 + seconds; k++) await sleep(50);
}

/** @type {() => any} */
const G = () => window.__game;
/** @type {() => any} */
const C = () => window.__game.combat;
/** @returns {Enemy[]} the swarm foes (the fixture's three groups) */
const foes = () => C().system.enemies.filter((/** @type {Enemy} */ e) => Object.hasOwn(SWARM.groups, e.groupId));
/** @param {string} id @returns {Enemy[]} */
const groupOf = (id) => foes().filter((e) => e.groupId === id);

/**
 * A failing check throws asynchronously (a page error: the harness exits 1) and is listed.
 * @param {string} name
 */
function checker(name) {
  /** @type {string[]} */
  const failures = [];
  /** @type {(ok: boolean, msg: string, detail?: unknown) => boolean} */
  const check = (ok, msg, detail) => {
    if (ok) return true;
    const text = `[swarm.${name}] ${msg}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ''}`;
    failures.push(text);
    setTimeout(() => { throw new Error(text); });
    return false;
  };
  return { failures, check };
}

/**
 * Where the foes are round the player: per group the alive count, the mean distance, the spread
 * along and across the line to the player (a conga line is long and thin, a pack wide), and the
 * 45° sectors round the player that foes within `r` hold (all groups).
 * @param {number} [r]
 */
export function formation(r = 6) {
  const P = G().game.player.position;
  /** @type {Record<string, any>} */
  const out = {};
  const sectors = new Set();
  for (const id of Object.keys(SWARM.groups)) {
    const list = groupOf(id).filter((e) => e.alive && e.sprite.visible);
    if (!list.length) { out[id] = { n: 0 }; continue; }
    const cx = list.reduce((s, e) => s + e.position.x, 0) / list.length;
    const cz = list.reduce((s, e) => s + e.position.z, 0) / list.length;
    let ux = P.x - cx;
    let uz = P.z - cz;
    const ul = Math.hypot(ux, uz) || 1;
    ux /= ul;
    uz /= ul;
    let along = 0;
    let across = 0;
    let dist = 0;
    for (const e of list) {
      const dx = e.position.x - cx;
      const dz = e.position.z - cz;
      along += (dx * ux + dz * uz) ** 2;
      across += (dx * -uz + dz * ux) ** 2;
      const d = Math.hypot(e.position.x - P.x, e.position.z - P.z);
      dist += d;
      if (d <= r) sectors.add(Math.floor(((Math.atan2(e.position.z - P.z, e.position.x - P.x) + Math.PI) / (Math.PI * 2)) * 8) % 8);
    }
    out[id] = {
      n: list.length, dist: +(dist / list.length).toFixed(2),
      along: +Math.sqrt(along / list.length).toFixed(2), across: +Math.sqrt(across / list.length).toFixed(2),
      states: list.map((e) => e.state).join(','),
    };
  }
  out.sectors = sectors.size;
  return out;
}

/**
 * Per foe of a group: state, distance to the player, its place ring, and the brain's pack flags.
 * @param {string} id
 */
export function inspect(id) {
  const P = G().game.player.position;
  return groupOf(id).map((e) => {
    const ai = /** @type {any} */ (e.ai);
    return `${e.index}:${e.state}:d${Math.hypot(e.position.x - P.x, e.position.z - P.z).toFixed(1)}:ring${ai.ring?.toFixed(1)}:${ai.holding ? 'H' : ''}${ai.stepping ? 'S' : ''}${ai.closing > 0 ? 'C' : ''}${e.token ? 'T' : ''}`;
  }).join(' ');
}

/**
 * Bring the waves: set the flag (the groups appear at home), then make sure every swarm foe is
 * awake (the combat core wakes a swarm group when it appears; this also works before that lands).
 * @param {{ god?: boolean, level?: number }} [opts]
 */
export async function wave({ god = true, level = 10 } = {}) {
  const c = C();
  c.seed(7);
  c.god(god);
  c.freezeAI(false);
  c.setPlayer({ level });
  G().teleport(SWARM.spawn.x, SWARM.spawn.z);
  G().story.set(SWARM.flag, 1);
  await sleep(400);
  const ctx = c.system.ctx;
  for (const e of foes()) if (e.alive && !e.aggro) e.wake(ctx);
  return { foes: foes().length, visible: foes().filter((e) => e.sprite.visible).length, aggro: foes().filter((e) => e.aggro).length };
}

/**
 * Per-frame cost of the swarm foes' updates (`Enemy.update`: the brain and the shared machine) and
 * the whole combat tick, over `frames` stepped frames with the foes active.
 * @param {number} [frames]
 */
export function cpu(frames = 240) {
  const c = C();
  const list = foes().filter((e) => e.alive);
  let total = 0;
  /** @type {Map<Enemy, Function>} */
  const orig = new Map();
  for (const e of list) {
    const f = e.update;
    orig.set(e, f);
    e.update = function timed(h, ctx) {
      const t0 = performance.now();
      f.call(this, h, ctx);
      total += performance.now() - t0;
    };
  }
  const t0 = performance.now();
  c.step(frames);
  const wall = performance.now() - t0;
  for (const [e, f] of orig) e.update = /** @type {any} */ (f);
  const st = c.stats();
  const active = list.filter((e) => e.alive && !e.dormant).length;
  return {
    foes: active,
    swarmUpdateMsPerFrame: +(total / frames).toFixed(4),
    perFoeUs: +((total / frames / Math.max(1, active)) * 1000).toFixed(2),
    stepWallMsPerFrame: +(wall / frames).toFixed(3),
    tickMsP50: st.tickMsP50, tickMsP95: st.tickMsP95,
    programs: st.programs, programsAtLoad: st.programsAtLoad,
  };
}

/**
 * Real-time costs over `ms` of play with the waves active: the combat update (`update` +
 * `afterPlayer`, performance.now round them) per frame, GPU stage timings (PostFX, smoothed and
 * minimum), the scene's draw calls and the fps.
 * @param {number} [ms]
 */
export async function realtime(ms = 3000) {
  const g = G();
  const sys = C().system;
  const postfx = g.game.postfx;
  const gpuOn = postfx.enableTimings(true);
  let cpuMs = 0;
  let frames = 0;
  let maxMs = 0;
  let draws = 0;
  let drawMax = 0;
  const up = sys.update;
  const after = sys.afterPlayer;
  sys.update = function timedUpdate(...args) {
    const t0 = performance.now();
    up.apply(this, args);
    const d = performance.now() - t0;
    cpuMs += d;
    frames++;
    maxMs = Math.max(maxMs, d);
    const dc = g.state().drawCalls;
    draws += dc;
    drawMax = Math.max(drawMax, dc);
  };
  sys.afterPlayer = function timedAfter(...args) {
    const t0 = performance.now();
    after.apply(this, args);
    cpuMs += performance.now() - t0;
  };
  const t0 = performance.now();
  await sleep(ms);
  const wall = performance.now() - t0;
  sys.update = up;
  sys.afterPlayer = after;
  const out = {
    frames, fps: +((frames / wall) * 1000).toFixed(1),
    combatMsPerFrame: +(cpuMs / Math.max(1, frames)).toFixed(3), combatMsMax: +maxMs.toFixed(3),
    drawCalls: Math.round(draws / Math.max(1, frames)), drawCallsMax: drawMax,
    gpu: gpuOn ? { smoothed: postfx.timings, min: postfx.timingsMin } : 'unsupported',
    active: C().state().enemies,
  };
  postfx.enableTimings(false);
  return out;
}

/**
 * Record every wind-up (its length in frames, the kind and the move) and the markers in use while
 * `frames` stepped frames run.
 * @param {number} frames
 */
export function recordWindups(frames) {
  const c = C();
  /** @type {{ kind: string, move: string, frames: number }[]} */
  const windups = [];
  let maxMarkers = 0;
  let maxTokens = 0;
  /** @type {Map<Enemy, Function>} */
  const orig = new Map();
  for (const e of foes()) {
    const f = e.setState;
    orig.set(e, f);
    e.setState = function rec(s) {
      if (this.state === 'windup' && (s === 'active' || s === 'recover' || s === 'windup')) {
        windups.push({ kind: this.kind, move: String(this.ai?.move ?? ''), frames: Math.round(this.t * 60 * 100) / 100 });
      }
      return f.call(this, s);
    };
  }
  for (let i = 0; i < frames; i++) {
    c.step(1);
    const st = c.state();
    maxMarkers = Math.max(maxMarkers, st.markers);
    maxTokens = Math.max(maxTokens, st.tokens.melee + st.tokens.ranged);
  }
  for (const [e, f] of orig) e.setState = /** @type {any} */ (f);
  return { windups, maxMarkers, maxTokens };
}

/**
 * A pose gallery in the lit scene: the AI frozen, the 24 foes in three rows north of the player
 * (kobolds, whelps, imps), each showing pose `poses[i]` of its sheet facing `facing` (a world
 * direction: 'down' toward the camera, 'left', 'right', 'up').
 * @param {{ poses?: string[]|Record<string, string[]>, facing?: 'down'|'left'|'right'|'up', x?: number, z?: number, gap?: number }} [opts]
 */
export function gallery({ poses = [], facing = 'down', x = SWARM.spawn.x, z = SWARM.spawn.z - 2.2, gap = 1.25 } = {}) {
  const c = C();
  c.freezeAI(true);
  const dir = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[facing];
  /** @type {string[]} */
  const shown = [];
  Object.keys(SWARM.groups).forEach((id, row) => {
    groupOf(id).forEach((e, i) => {
      if (e.state !== 'idle' || !e.alive) e.reset(c.system.ctx); // (frees an attack's markers)
      const px = x + (i - 3.5) * gap * (row === 1 ? 1.25 : 1);
      const pz = z - row * 1.7;
      e.position.set(px, c.system.groundAt(px, pz), pz);
      e.lift = 0;
      e.faceDir(dir[0], dir[1]);
      const list = Array.isArray(poses) ? poses : (poses[e.kind] ?? []);
      const name = list[i] ?? Object.keys(e.sheet.poses)[i % Object.keys(e.sheet.poses).length];
      e.pose(name);
      if (e.flier) { e.hover = 1.6; e._applyHover(); }
      shown.push(`${e.kind}:${name}`);
    });
  });
  return shown;
}

/** The scripted checks. */
export const tests = {
  /** The waves appear on the flag and wake; programs stay at the load count. */
  async appear() {
    const { check, failures } = checker('appear');
    const c = C();
    const before = c.state().enemies;
    check(before.absent === 24 && foes().every((e) => !e.sprite.visible), 'the three groups are away before the flag', before);
    const w = await wave({ god: true });
    check(w.visible === 24, 'all 24 appear', w);
    check(w.aggro === 24, 'all 24 are awake', w);
    const st = c.stats();
    return { before, wave: w, programs: st.programs, programsAtLoad: st.programsAtLoad, failures };
  },

  /**
   * The approach after `seconds` of combat time (a shared GPU slows the frames, not the test):
   * packs fan out (not a conga line) and close in.
   */
  async approach(seconds = 1.6) {
    const { check, failures } = checker('approach');
    const f0 = formation();
    await waitCombat(seconds);
    const f1 = formation();
    for (const id of Object.keys(SWARM.groups)) {
      const a = f1[id];
      if (!a.n) continue;
      check(a.dist < f0[id].dist - 2, `${id} close in`, { from: f0[id].dist, to: a.dist });
      check(a.across >= a.along * 0.6, `${id} come as a pack, not a line`, a);
    }
    return { start: f0, after: f1, failures };
  },

  /**
   * After `seconds` more combat time: the target is surrounded (foes hold places in most 45°
   * sectors round it).
   */
  async surround(seconds = 2.6) {
    const { check, failures } = checker('surround');
    await waitCombat(seconds);
    const f = formation(6.5);
    check(f.sectors >= 6, 'foes round the player in ≥ 6 of 8 sectors', f);
    return { formation: f, failures };
  },

  /** Stepped: every wind-up is ≥ 18 f; tokens bound the attackers; marker pool head-room. */
  telegraphs(frames = 900) {
    const { check, failures } = checker('telegraphs');
    const r = recordWindups(frames);
    const short = r.windups.filter((w) => w.frames < 18 - 1e-3);
    check(r.windups.length >= 10, 'the pack attacks', r.windups.length);
    check(short.length === 0, 'every wind-up ≥ 18 f', short.slice(0, 5));
    check(r.maxTokens <= 5 + 1e-9, 'the token budgets hold (melee 3 + ranged 2)', r.maxTokens);
    check(r.maxMarkers <= 40, 'markers within the pool (48)', r.maxMarkers);
    /** @type {Record<string, { n: number, min: number }>} */
    const by = {};
    for (const w of r.windups) {
      const k = `${w.kind}.${w.move}`;
      by[k] ??= { n: 0, min: Infinity };
      by[k].n++;
      by[k].min = Math.min(by[k].min, w.frames);
    }
    return { windups: r.windups.length, byMove: by, maxTokens: r.maxTokens, maxMarkers: r.maxMarkers, failures };
  },

  /** Real-time combat CPU, GPU stage timings and draw calls with the waves fighting. */
  async realtime(ms = 3000) {
    const { check, failures } = checker('realtime');
    const r = await realtime(ms);
    check(r.drawCallsMax <= 300, 'draw calls within the budget (≤ 300)', r.drawCallsMax);
    check(r.combatMsPerFrame < 4, 'the combat update stays cheap (< 4 ms a frame)', r.combatMsPerFrame);
    return { ...r, failures };
  },

  /** Stepped CPU of 24 active foes. */
  cpu(frames = 240) {
    const { check, failures } = checker('cpu');
    const r = cpu(frames);
    check(r.foes >= 20, 'the foes are active', r.foes);
    check(r.programs === r.programsAtLoad, 'no program compiled by the fight', r);
    return { ...r, failures };
  },

  /**
   * Without god mode, standing still for `seconds` of combat time: the pack hurts (dangerous) but
   * does not melt the player at once.
   */
  async danger(seconds = 6) {
    const { check, failures } = checker('danger');
    const c = C();
    c.setPlayer({ hp: 9999 });
    c.god(false);
    const hp0 = c.state().player.hp;
    const t0 = c.state().time;
    let hits = 0;
    const onHit = (/** @type {any} */ t) => { if (t === 'player') hits++; };
    c.system.events.on('hit', onHit);
    await waitCombat(seconds);
    c.system.events.off('hit', onHit);
    const st = c.state();
    c.god(true);
    const lost = hp0 - st.player.hp;
    const dt = Math.max(1e-3, st.time - t0);
    check(hits >= 3, 'the pack lands hits', hits);
    check(st.player.hp > 0, 'the player survives a few seconds of it', st.player.hp);
    return { hpMax: st.player.hpMax, lost, hits, seconds: +dt.toFixed(2), perSecond: +(lost / dt).toFixed(1), failures };
  },

  /** Kill them all; nothing compiles; state after. */
  async clear() {
    const { check, failures } = checker('clear');
    const c = C();
    for (const e of foes()) if (e.alive) c.kill(e.uid);
    await sleep(1500);
    const st = c.stats();
    check(st.programs === st.programsAtLoad, 'programs after the kills = after load', st);
    check(foes().every((e) => !e.alive), 'all dead');
    return { programs: st.programs, programsAtLoad: st.programsAtLoad, state: c.state().enemies, failures };
  },
};

/** Grounds to judge contrast on: arid ochre, red sand, basalt, ash, grass. */
const GROUNDS = ['#b58a52', '#a65a36', '#3a3434', '#8e8a84', '#5e8a3a'];

/**
 * @param {string} tag
 * @param {Record<string, string|number>} [attrs]
 * @param {...(Node|string)} kids
 */
function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'style') e.style.cssText = String(v); else e.setAttribute(k, String(v));
  }
  for (const k of kids) e.append(k);
  return e;
}

/**
 * Replace the page with the art review.
 * @param {{ z?: number, kinds?: string[], fx?: boolean, crowd?: boolean, cols?: number[]|null, sheets?: boolean }} [opts]
 *   cols: only these columns of each sheet
 * @returns {{ sheets: Record<string, { w: number, h: number, columns: number, poses: string[], paintMs: number }> }}
 */
export function art({ z = 6, kinds = [...SWARM_KINDS], fx = true, crowd = true, cols = null, sheets = true } = {}) {
  document.body.innerHTML = '';
  document.body.style.cssText = 'margin:0;background:#16121c;color:#e8dcc0;font:13px ui-monospace,Consolas,monospace;';
  const root = el('div', { style: 'padding:12px;display:flex;flex-direction:column;gap:14px' });
  document.body.append(root);
  /** @type {Record<string, any>} */
  const out = {};
  for (const kind of sheets ? kinds : []) {
    const t0 = performance.now();
    const sheet = createEnemySheet(/** @type {any} */ (kind));
    const paintMs = performance.now() - t0;
    const names = Object.entries(sheet.poses).sort((a, b) => a[1] - b[1]).map(([n]) => n);
    out[kind] = { w: sheet.canvas.width, h: sheet.canvas.height, columns: sheet.columns, poses: names, paintMs: +paintMs.toFixed(2) };
    root.append(el('div', {}, `${kind}  ${sheet.canvas.width}×${sheet.canvas.height}  (${paintMs.toFixed(1)} ms)  ${names.join(' ')}`));
    const list = cols ?? names.map((_, i) => i);
    const fw = sheet.frameWidth;
    const fh = sheet.frameHeight;
    const cv = /** @type {HTMLCanvasElement} */ (el('canvas', { width: list.length * fw * z, height: sheet.canvas.height * z, style: `background:${GROUNDS[0]};image-rendering:pixelated` }));
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = GROUNDS[0];
    ctx.fillRect(0, 0, cv.width, cv.height);
    list.forEach((c, i) => ctx.drawImage(sheet.canvas, c * fw, 0, fw, sheet.canvas.height, i * fw * z, 0, fw * z, sheet.canvas.height * z));
    // a faint frame grid
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    for (let c = 0; c <= list.length; c++) { ctx.beginPath(); ctx.moveTo(c * fw * z + 0.5, 0); ctx.lineTo(c * fw * z + 0.5, cv.height); ctx.stroke(); }
    for (let r = 0; r <= sheet.rows; r++) { ctx.beginPath(); ctx.moveTo(0, r * fh * z + 0.5); ctx.lineTo(cv.width, r * fh * z + 0.5); ctx.stroke(); }
    root.append(cv);
  }
  if (crowd) root.append(crowdView(kinds));
  if (fx) root.append(fxView(z));
  return { sheets: out };
}

/**
 * A crowd at 3× (about the game's scale at 1600 × 900) on each ground: every kind, mixed poses.
 * @param {string[]} kinds
 */
function crowdView(kinds) {
  const S = 3;
  const wrap = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' });
  const sheets = kinds.map((k) => createEnemySheet(/** @type {any} */ (k)));
  for (const g of GROUNDS) {
    const W = 300;
    const H = 150;
    const cv = /** @type {HTMLCanvasElement} */ (el('canvas', { width: W * S, height: H * S, style: `image-rendering:pixelated;width:${W * S}px` }));
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cv.width, cv.height);
    let n = 0;
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 9; i++) {
        const sheet = sheets[(i + row) % sheets.length];
        const col = (i * 3 + row * 5) % sheet.columns;
        const dirRow = (i + row * 2) % 4;
        const x = 6 + i * 32 + (row % 2) * 14;
        const y = 8 + row * 44;
        ctx.drawImage(sheet.canvas, col * sheet.frameWidth, dirRow * sheet.frameHeight, sheet.frameWidth, sheet.frameHeight,
          x * S, y * S, sheet.frameWidth * S, sheet.frameHeight * S);
        n++;
      }
    }
    void n;
    wrap.append(cv);
  }
  return wrap;
}

/**
 * The swarms' frames of the FX atlas, zoomed (grey levels: FxQuads tints them).
 * @param {number} z
 */
function fxView(z) {
  const atlas = createFxAtlas();
  const wrap = el('div', { style: 'display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start' });
  for (const name of Object.keys(SWARM_FX)) {
    const f = atlas.frames[name];
    const card = el('div', {}, `${name} ${f.w}×${f.h}×${f.n}`);
    const cv = /** @type {HTMLCanvasElement} */ (el('canvas', { width: f.w * z * f.n + (f.n - 1) * 8, height: f.h * z, style: 'background:#2a2430;display:block' }));
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    f.rects.forEach(([u0, , , v1], i) => {
      const sx = Math.round(u0 * atlas.canvas.width);
      const sy = Math.round((1 - v1) * atlas.canvas.height);
      ctx.drawImage(atlas.canvas, sx, sy, f.w, f.h, i * (f.w * z + 8), 0, f.w * z, f.h * z);
    });
    card.append(cv);
    wrap.append(card);
  }
  return wrap;
}
