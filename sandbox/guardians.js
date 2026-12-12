/**
 * Sandbox of the guardians package (docs/contracts/EVERMERE_CAMPAIGN.md §5.4, §6.7): Rimehart, the
 * Stag of the Waking Wood, and the Harvest Mawkin — their sheets, their fights and their releases.
 *
 * **The sheet viewer** (sandbox/guardians.html; script `guardians.sheet.json`):
 *   kind=rimehart|mawkin  the sheet
 *   view=sheet (default)  every cell of each strip at `scale` (1)
 *   view=poses            the poses of `set` (comma-separated: a pose, or a prefix — idle, walk,
 *                         run …; 'all') at `scale` (3) in `dir` (left | right | down | up; several:
 *                         left,down)
 *   bg=snow|shade|wheat|stubble|ash  the backdrop
 *   `window.__guardians` / `handle`: { sheet, paintMs, stats, cell(name, dir) }.
 *
 *   npm run check -- --page=sandbox/guardians.html --query=kind=rimehart --fps=0 --wait=800 --strict --script=sandbox/guardians.sheet.json --out=<name>
 *
 * **The fights** (the fixture `makeFixture`, from game.html; every check stepped, a failed one
 * throws asynchronously — the harness exits 1 — and is listed in the result's `failures`):
 * `guardians.rimehart.json` (the intro, phase 1's moves forced and dodged, the charge into a trunk,
 * the transition, phase 2's moves, the release in its shell and the thaw in a story scene, the
 * programs) and `guardians.mawkin.json` (the intro with its crows, the moves, phase 2 with its
 * crows and the North Wind, phase 3's Reaping and full reap, the heap and the thaw):
 *
 *   npm run check -- --page=game.html --query= --wait=0 --fps=0 --strict --script=sandbox/guardians.rimehart.json --out=<name>
 *
 * **The probes** (`guardians.probe.json`): `probes(which)` — fixed steps, each guardian against the
 * party it faces (Rimehart: Linnet Lv 5 and Corin; the Mawkin: Lv 8, Corin and Wenna), flawless
 * (god mode) and careless (`carelessFrame`, no roll; three draughts drunk below 40 %, a fall counted
 * and refilled below 25 % with none left), three seeds,
 * as ranges.
 *
 * @import { MonsterKind } from '../src/engine/pixel/MonsterSprites.js'
 */
import { createEnemySheet, registerMonsterKind, monsterKind } from '../src/engine/pixel/MonsterSprites.js';
import { rimehart as rimehartRecipe, RIMEHART_COLUMNS, RIMEHART_FRONT, RIMEHART_BACK } from '../src/engine/pixel/monsters/rimehart.js';
import { mawkin as mawkinRecipe, MAWKIN_COLUMNS, MAWKIN_FRONT, MAWKIN_BACK } from '../src/engine/pixel/monsters/mawkin.js';
import { createEmptyLevel, addObject, setTile, normalizeLevel } from '../src/engine/level/LevelFormat.js';
import { saveLocalLevel } from '../src/engine/level/LevelStorage.js';
import { thawField } from '../src/engine/world/ThawField.js';

/** Per kind: its painter and the poses of each strip. */
export const SHEETS = Object.freeze({
  rimehart: { recipe: rimehartRecipe, columns: RIMEHART_COLUMNS, front: RIMEHART_FRONT, back: RIMEHART_BACK },
  mawkin: { recipe: mawkinRecipe, columns: MAWKIN_COLUMNS, front: MAWKIN_FRONT, back: MAWKIN_BACK },
});

// =================================================================================================
// the sheet viewer (sandbox/guardians.html only)
// =================================================================================================

/**
 * The viewer's handle.
 * @type {{ kind: string, sheet: ReturnType<typeof createEnemySheet>, paintMs: number, stats: object,
 *   cell: (n: string, d: string) => { col: number, row: number } }|null}
 */
export let handle = null;

if (document.getElementById('guardians-viewer')) viewer();

/** Register a guardian's sheet on this page (the pack does it in the game). @param {'rimehart'|'mawkin'} kind */
function ensureKind(kind) {
  if (!monsterKind(kind)) registerMonsterKind(kind, SHEETS[kind].recipe);
}

function viewer() {
  const params = new URLSearchParams(location.search);
  const kind = params.get('kind') === 'mawkin' ? 'mawkin' : 'rimehart';
  const S = SHEETS[kind];
  const view = params.get('view') ?? 'sheet';
  const out = /** @type {HTMLElement} */ (document.getElementById('out'));
  const bg = params.get('bg') ?? (kind === 'mawkin' ? 'wheat' : 'snow');
  ensureKind(kind);
  const t0 = performance.now();
  const sheet = createEnemySheet(kind);
  const paintMs = Math.round(performance.now() - t0);
  const stats = {
    kind, paintMs, width: sheet.canvas.width, height: sheet.canvas.height, frame: [sheet.frameWidth, sheet.frameHeight], rows: sheet.rows,
    cells: Object.fromEntries(Object.entries(sheet.cells ?? {}).map(([d, m]) => [d, Object.keys(m).length])),
  };
  /** @type {HTMLElement} */ (document.getElementById('stats')).textContent = JSON.stringify(stats);
  const cellOf = (/** @type {string} */ n, /** @type {string} */ d) => /** @type {NonNullable<typeof sheet.cell>} */ (sheet.cell)(n, d);

  /** A canvas with one cell. @param {string} name @param {string} dir @param {number} scale */
  const cellCanvas = (name, dir, scale) => {
    const c = cellOf(name, dir);
    const cv = document.createElement('canvas');
    cv.width = sheet.frameWidth * scale;
    cv.height = sheet.frameHeight * scale;
    cv.className = `bg-${bg}`;
    const ctx = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet.canvas, c.col * sheet.frameWidth, c.row * sheet.frameHeight, sheet.frameWidth, sheet.frameHeight, 0, 0, cv.width, cv.height);
    return cv;
  };

  /** @param {string} title @param {readonly string[]} names @param {string} dir @param {number} scale */
  const row = (title, names, dir, scale) => {
    const h = document.createElement('h2');
    h.textContent = title;
    out.append(h);
    const r = document.createElement('div');
    r.className = 'row';
    for (const n of names) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      const label = document.createElement('span');
      label.textContent = n;
      cell.append(cellCanvas(n, dir, scale), label);
      r.append(cell);
    }
    out.append(r);
  };

  const strip = (/** @type {string} */ dir) => (dir === 'down' ? S.front : dir === 'up' ? S.back : S.columns);
  if (view === 'sheet') {
    const scale = Number(params.get('scale') ?? 1);
    row('side, facing left', S.columns, 'left', scale);
    row('front', S.front, 'down', scale);
    row('back', S.back, 'up', scale);
  } else if (view === 'poses') {
    const set = params.get('set') ?? 'idle';
    const scale = Number(params.get('scale') ?? 3);
    for (const dir of (params.get('dir') ?? 'left').split(',')) {
      const all = strip(dir);
      const names = set === 'all' ? [...all] : set.split(',').flatMap((s) => all.filter((n) => n === s || n.replace(/\d*X?$/, '') === s || n.replace(/\d+$/, '') === s));
      row(`${set} — ${dir}`, names, dir, scale);
    }
  }
  handle = { kind, sheet, paintMs, stats, cell: cellOf };
  /** @type {any} */ (window).__guardians = handle;
}

/**
 * The viewer's checks (`guardians.sheet.json`): the sheet within 4096 px, every cell of every strip
 * painted (≥ `min` opaque texels), the right strip the left one mirrored, the glow texels where
 * the kind has them (Rimehart's eyes and the phase-2 crystals; the Mawkin's eyes and blade), the
 * paint time.
 * @param {{ min?: number }} [o]
 */
export function sheetCheck({ min = 600 } = {}) {
  const { failures, check } = checker('sheet');
  check(!!handle, 'the viewer ran (sandbox/guardians.html)');
  if (!handle) return { failures };
  const { kind, sheet, paintMs } = handle;
  const S = SHEETS[/** @type {'rimehart'|'mawkin'} */ (kind)];
  const FW = sheet.frameWidth;
  const FH = sheet.frameHeight;
  const W = sheet.canvas.width;
  check(W <= 4096 && sheet.canvas.height <= 4096, 'the sheet within 4096 px', { w: W, h: sheet.canvas.height });
  check(paintMs < 2500, 'painted in under 2.5 s', { paintMs });
  const ctx = /** @type {CanvasRenderingContext2D} */ (sheet.canvas.getContext('2d'));
  const data = ctx.getImageData(0, 0, W, sheet.canvas.height).data;
  /** @type {(c: { col: number, row: number }) => { px: number, glow: number }} */
  const count = (c) => {
    let px = 0;
    let glow = 0;
    for (let y = c.row * FH; y < (c.row + 1) * FH; y++) {
      for (let x = c.col * FW; x < (c.col + 1) * FW; x++) {
        const a = data[(y * W + x) * 4 + 3];
        if (a) px++;
        if (a === 204) glow++;
      }
    }
    return { px, glow };
  };
  const empty = [];
  const noGlow = [];
  let mirrorBad = 0;
  /** @type {Record<string, number>} */
  const sizes = {};
  for (const [dir, names] of /** @type {[string, readonly string[]][]} */ ([['left', S.columns], ['down', S.front], ['up', S.back]])) {
    for (const name of names) {
      const n = count(handle.cell(name, dir));
      sizes[`${name}/${dir}`] = n.px;
      if (n.px < min) empty.push(`${name}/${dir}: ${n.px}`);
      const wantsGlow = kind === 'rimehart' ? (name.endsWith('X') && dir !== 'up') : (dir !== 'up' && !/^(sink2|collapse|heap)/.test(name));
      if (wantsGlow && n.glow === 0) noGlow.push(`${name}/${dir}`);
    }
  }
  for (const name of S.columns) {
    const L = handle.cell(name, 'left');
    const R = handle.cell(name, 'right');
    for (let y = 0; y < FH; y += 5) {
      for (let x = 0; x < FW; x += 3) {
        const a = (((L.row * FH + y) * W) + L.col * FW + x) * 4;
        const b = (((R.row * FH + y) * W) + R.col * FW + (FW - 1 - x)) * 4;
        if (data[a + 3] !== data[b + 3] || data[a] !== data[b]) mirrorBad++;
      }
    }
  }
  check(empty.length === 0, `every cell painted (≥ ${min} texels)`, empty);
  check(noGlow.length === 0, 'glow texels where the kind has them', noGlow);
  check(mirrorBad === 0, 'the right strip mirrors the left', { mirrorBad });
  return { failures, kind, paintMs, w: W, h: sheet.canvas.height, stats: handle.stats };
}

// =================================================================================================
// the fight fixture (game.html)
// =================================================================================================

/**
 * **The fixture** (`saveFixture()` → the browser's level slot `guardians`; open
 * `game.html?level=local:guardians&autostart=1&look=cinematic`): a 84 × 40 frozen proving ground
 * (`environment.frost` until `gd-thaw`, weather `frost`) at 7.5 h — the glade (west, x 10–30, z
 * 10–22.5) with Rimehart (`when: gd-hart`) among four trees, the field (east, x 54–70, z 10–22) with
 * the Harvest Mawkin (`when: gd-mawkin`); Corin (a bow) and Wenna (a greatshield) by the spawn, who
 * join as the party (`joinParty`). Both guardians rise through the story: their intros play when
 * their flags are set.
 */
export const FIXTURE_SLOT = 'guardians';

/** Named points of the fixture (world units). */
export const GF = Object.freeze({
  spawn: { x: 40.5, z: 34.5 },
  hart: { x: 20, z: 16, id: 'gd_hart', uid: 'gd_hart#0', flag: 'gd-hart' },
  hartArena: { minX: -10, maxX: 10, minZ: -6, maxZ: 6.5 },
  hartGate: [-2, 6.5, 2, 6.5],
  /** the glade's four trees (their trunks: the charge's bait) */
  trees: [[13.5, 12.5], [26.5, 12.5], [14, 20], [26, 20]],
  mawkin: { x: 62, z: 16, id: 'gd_mawkin', uid: 'gd_mawkin#0', flag: 'gd-mawkin' },
  mawkinArena: { minX: -8, maxX: 8, minZ: -6, maxZ: 6 },
  mawkinGate: [-2, 6, 2, 6],
  party: [
    { id: 'corin', name: 'Corin', cls: 'ranger', x: 38.5, z: 36, weapon: 'bow', top: '#5a6a3a' },
    { id: 'wenna', name: 'Wenna', cls: 'greatshield', x: 42.5, z: 36, weapon: 'greatshield', top: '#2a4a6a' },
  ],
  thaw: 'gd-thaw',
});

/**
 * @param {{ frost?: boolean, trees?: boolean, weapons?: boolean }} [o] what the fixture has (all by
 *   default; the switches for the experiments)
 * @returns {any} the raw fixture level (normalise before use: `saveFixture` does)
 */
export function makeFixture({ frost = true, trees = true, weapons = true } = {}) {
  const L = createEmptyLevel({ name: 'Guardians Proving Ground', width: 84, depth: 40, fill: 'g', level: 2, border: 2 });
  Object.assign(L.environment, {
    timeOfDay: 7.5, clock: false, weather: frost ? 'frost' : 'clear', music: true, dust: false, respawn: false,
    ...(frost ? { frost: { until: GF.thaw, cover: 1 } } : {}),
  });
  L.spawn = { x: GF.spawn.x, z: GF.spawn.z, facing: 'up' };
  // the field: bare earth (the wheat's ground), the road between the two
  for (let j = 10; j <= 22; j++) for (let i = 54; i <= 70; i++) setTile(L, i, j, '.');
  for (let j = 22; j <= 37; j++) for (let i = 39; i <= 42; i++) setTile(L, i, j, '.');
  /** @type {(id: string, kind: string, x: number, z: number, arena: { minX: number, maxX: number, minZ: number, maxZ: number }, gate: number[], when: string, name: string) => void} */
  const boss = (id, kind, x, z, arena, gate, when, name) => {
    const o = addObject(L, 'enemy', x, z, { kind, count: 1, radius: 1, level: 10, elite: false, name });
    o.id = id;
    o.spotOffsets = [[0, 0]];
    o.arena = { ...arena };
    o.gate = /** @type {[number, number, number, number]} */ ([gate[0], gate[1], gate[2], gate[3]]);
    o.when = when;
  };
  boss(GF.hart.id, 'rimehart', GF.hart.x, GF.hart.z, GF.hartArena, GF.hartGate, GF.hart.flag, 'Rimehart');
  boss(GF.mawkin.id, 'mawkin', GF.mawkin.x, GF.mawkin.z, GF.mawkinArena, GF.mawkinGate, GF.mawkin.flag, 'The Harvest Mawkin');
  if (trees) for (const [x, z] of GF.trees) addObject(L, 'tree', x, z, { opts: { kind: 'oak', height: 4.4, seed: Math.round(x * 7 + z) } });
  for (const m of GF.party) {
    const n = addObject(L, 'npc', m.x, m.z, { name: m.name, preset: 'villager', behaviour: 'post', facing: 'up', wander: 0 });
    n.id = m.id;
    n.spec = { ...(weapons ? { weapon: m.weapon } : {}), outfit: { top: m.top, bottom: '#3a3a44', accent: 'brown', style: 'tunic', shirt: 'cream' } };
  }
  // the story (the level needs one for `when`: an event)
  const ev = addObject(L, 'event', 4, 36, { on: 'use', run: ['toast The field is still.'] });
  Object.assign(ev, { minX: 3, maxX: 5, minZ: 35, maxZ: 37 });
  ev.id = 'gd_event';
  return L;
}

/**
 * Save the fixture (normalised) into this browser's level storage.
 * @param {string} [slot]
 * @param {Parameters<typeof makeFixture>[0]} [o]
 * @returns {string} the slot
 */
export function saveFixture(slot = FIXTURE_SLOT, o = {}) {
  const { level, warnings } = normalizeLevel(makeFixture(o));
  if (warnings.length) console.warn('[guardians]', warnings.join('; '));
  return saveLocalLevel(slot, level);
}

// =================================================================================================
// the checks (stepped; a failed one throws asynchronously and is listed in `failures`)
// =================================================================================================

/** @returns {any} */
const G = () => /** @type {any} */ (window).__game;
/** @returns {any} */
const C = () => G().combat;
/** @returns {any} */
const SYS = () => G().game.combat;
const tick = () => new Promise((r) => setTimeout(r, 0));
/** @param {string} uid @returns {any} */
const foe = (uid) => SYS().enemies.find((/** @type {any} */ e) => e.uid === uid);
const programs = () => G().engine.renderer.info.programs.length;

/**
 * Run `frames` engine frames (drawn every `renderEvery`-th and the last two — a screenshot sees the
 * last); `each(i)` may return true to stop. Yields to the page every 60 frames.
 * @param {number} frames
 * @param {(i: number) => boolean|void} [each]
 * @param {number} [renderEvery]
 * @returns {Promise<number>}
 */
export async function run(frames, each, renderEvery = 4) {
  const eng = G().engine;
  for (let i = 0; i < frames; i++) {
    eng.step(1 / 60, { render: i % renderEvery === 0 || i >= frames - 2 });
    if (each && each(i) === true) {
      eng.step(1 / 60, { render: true });
      return i + 1;
    }
    if (i % 60 === 59) await tick();
  }
  return frames;
}

/** Wait for the fixture, then manual stepping; the program count at load. */
export async function ready(ms = 90000) {
  const t0 = performance.now();
  while (!(G()?.game?.combat && /** @type {any} */ (window).__luminati?.loadMs && !document.getElementById('loading'))) {
    if (performance.now() - t0 > ms) throw new Error('[guardians] the fixture did not load');
    await new Promise((r) => setTimeout(r, 100));
  }
  const g = G();
  g.engine.manualStep = true;
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  await run(30);
  g.game.ui.hud.showHelp(false, { tab: false });
  g.game.ui.banner.hide();
  return { programs: programs(), atLoad: C().stats().programsAtLoad, loadMs: /** @type {any} */ (window).__luminati.loadMs, kit: g.game.playerKit };
}

/**
 * The bellwarden (the campaign's hero): the level swapped in again with its kit — out of manual
 * stepping first, so the swap's warm frames are drawn (`Game._frames` waits on real frames: in
 * manual step it timed out undrawn and left 6 programs to the first fight, EVM-29); then every
 * program is there at the combat's load.
 */
export async function bellwarden() {
  const { failures, check } = checker('bellwarden');
  const g = G().game;
  g.playerKit = 'bellwarden';
  G().engine.manualStep = false;
  await g.swapLevel(g.level, { source: g.source });
  const r = await ready();
  check(r.programs === r.atLoad, 'no program compiled after the swap\'s warm-up', r);
  return { ...r, failures };
}

/**
 * The fixture's companions join (`party join <id> as <class>`, Balanced).
 * @param {string[]} ids
 */
export async function joinParty(ids) {
  /** @type {Record<string, boolean>} */
  const out = {};
  for (const id of ids) {
    const m = GF.party.find((p) => p.id === id);
    const r = await G().party.join(id, { cls: m?.cls, preset: 'balanced' });
    out[id] = !!r;
  }
  await run(10);
  return out;
}

/**
 * A clean start: the guardians' flags as given (an absent guardian stays away), seed, reset, the
 * player's level, god mode or not, the player at (x, z) facing north, the party beside it.
 * @param {{ x: number, z: number, level?: number, god?: boolean, seed?: number, hart?: boolean, mawkin?: boolean }} o
 */
export async function fresh({ x, z, level = 5, god = true, seed = 1, hart = false, mawkin = false }) {
  const g = G();
  const c = C();
  g.story.set(GF.hart.flag, hart ? 1 : 0);
  g.story.set(GF.mawkin.flag, mawkin ? 1 : 0);
  await run(2);
  c.seed(seed);
  c.reset();
  c.freezeAI(false);
  c.god(god);
  c.allyGod(false);
  c.move(null);
  c.aim(null);
  c.setPlayer({ level, potions: 0 });
  g.teleport(x, z);
  g.game.player.facing.set(0, 0, -1);
  for (const a of SYS().allies) a.placeAt(x + (a.id === 'corin' ? -1.5 : 1.5), z + 1.2);
  await run(2);
  g.game.ui.banner.hide();
}

/**
 * Record the combat's events while `fn` runs.
 * @template T
 * @param {() => Promise<T>} fn
 */
async function record(fn) {
  const sys = SYS();
  const log = { hurts: /** @type {number[]} */ ([]), allyHurts: /** @type {[string, number][]} */ ([]), phases: /** @type {number[]} */ ([]), defeated: 0 };
  /** @type {Record<string, (...a: any[]) => void>} */
  const on = {
    playerHurt: (d) => log.hurts.push(d),
    allyHurt: (id, d) => log.allyHurts.push([id, d]),
    bossPhase: (n) => log.phases.push(n),
    bossDefeated: () => { log.defeated++; },
  };
  for (const k in on) sys.events.on(k, on[k]);
  try {
    const out = await fn();
    return { out, log };
  } finally {
    for (const k in on) sys.events.off(k, on[k]);
  }
}

/**
 * Bring a guardian on (its flag set: its intro plays at once), the player at (x, z); step until it
 * fights — the intro's frames, the arena closed, the bar shown.
 * @param {'hart'|'mawkin'} which
 * @param {{ x: number, z: number, level?: number, god?: boolean, seed?: number }} at
 */
export async function bringOn(which, at) {
  await fresh({ ...at, hart: which === 'hart', mawkin: which === 'mawkin' });
  const b = foe(GF[which].uid);
  const sys = SYS();
  /** @type {string[]} */
  const seen = [];
  let introF = 0;
  let awakeAt = -1;
  await run(400, (i) => {
    if (seen[seen.length - 1] !== b.state) seen.push(b.state);
    if (b.state === 'intro') introF++;
    if (awakeAt < 0 && sys._bossAwake) awakeAt = i;
    return b.state === 'engage' && i > 2;
  });
  sys._boss = b;
  return { states: seen, introF, awakeAt, arena: !!b.arena?.active, fight: sys.bossFight === b, bar: !!sys._bossAwake };
}

/**
 * Force one move (`boss.force`) with the player standing at (dx, dz) from the boss; step until the
 * move is over (or `until`). Its wind-up (frames from its `windup` to its first `active`), the
 * peak marker count over the wind-up, the wind-ups entered, the hits on the player (god mode off,
 * HP kept up).
 * @param {any} b the boss
 * @param {string} move
 * @param {{ at?: number[], frames?: number, dodge?: number[]|null, until?: (b: any) => boolean }} [o]
 */
async function forced(b, move, { at = [0, 3], frames = 600, dodge = null, until } = {}) {
  const c = C();
  const p = b.position;
  G().teleport(p.x + at[0], p.z + at[1]);
  c.god(false);
  c.setPlayer({ hp: 9999 });
  c.boss.force(move);
  let windF = 0;
  let dodged = false;
  let windups = 0;
  let started = false;
  let markers = 0;
  let activeF = -1;
  let lastState = b.state;
  /** @type {string[]} */
  const states = [];
  const { log } = await record(() => run(frames, (i) => {
    if (b.state !== lastState) {
      states.push(b.state);
      if (b.state === 'windup') windups++;
      lastState = b.state;
    }
    if (b.ai.move === move) started = true;
    // (the wind-up in its own frames: a hit-stop holds the boss's clock)
    if (started && b.state === 'windup') {
      windF = Math.max(windF, b.fr);
      markers = Math.max(markers, c.state().markers);
      if (dodge && b.fr >= 32 && !dodged) {
        dodged = true;
        c.move(dodge[0], dodge[1]);
      }
    }
    if (started && b.state === 'active' && activeF < 0) activeF = windF;
    if (c.state().player.hp < 100) c.setPlayer({ hp: 9999 });
    if (until) return until(b);
    return started && b.state === 'engage' && b.ai.move === null && i > 4;
  }));
  c.move(null);
  c.boss.force(null);
  for (const k of Object.keys(b.ai.cd)) b.ai.cd[k] = 0;
  b.ai.forced = null;
  c.god(true);
  return { move, windF: activeF, windups, markers, hits: log.hurts.length, damage: log.hurts.reduce((a, d) => a + d, 0), states: states.slice(0, 12) };
}

export const hart = {
  /** Rimehart rises: its intro (≈ 150 f: still, the head raised, the bellow), the arena closed. */
  async intro() {
    const { failures, check } = checker('hart.intro');
    const r = await bringOn('hart', { x: GF.hart.x, z: GF.hart.z + 4.5 });
    check(r.introF >= 140 && r.introF <= 160, 'an intro of ≈ 150 f', r);
    check(r.arena && r.fight && r.bar, 'the arena closed, the fight on, the bar shown', r);
    check(r.awakeAt >= 70 && r.awakeAt <= 110, 'bossAwake at the bellow (≈ f84)', r);
    return { ...r, failures };
  },

  /**
   * A fall and the retry: the player beaten, the death reset (the hook's, no screen) — the stag at
   * home, still, full, its arena open; the player walks in: its intro again, the fight on.
   */
  async retry() {
    const { failures, check } = checker('hart.retry');
    const b = foe(GF.hart.uid);
    const c = C();
    const pc = SYS().pc;
    // (the fall itself by the hook: the fight's state is what the retry needs)
    G().teleport(b.position.x, b.position.z + 2.8);
    await run(30);
    c.damagePlayer(pc.hp + 1);
    await run(2);
    const fell = !pc.alive;
    c.respawn();
    await run(30);
    const after = { state: b.state, full: b.hp === b.hpMax, arena: !!b.arena?.active, fight: SYS().bossFight?.uid ?? null };
    c.god(true);
    G().teleport(b.home.x, b.home.z + 4.5);
    let intro = 0;
    await run(400, () => {
      if (b.state === 'intro') intro++;
      return b.state === 'engage' && intro > 0;
    });
    const out = { fell, after, intro, arena: !!b.arena?.active, fight: SYS().bossFight === b };
    check(fell, 'the player fell', out);
    check(after.full && after.state === 'dormant' && !after.arena && after.fight === null, 'after the death reset: at home, full, still, its arena open', out);
    check(intro > 100 && out.arena && out.fight, 'walking in again: its intro, the arena closed, the fight on', out);
    return { ...out, failures };
  },

  /** Phase 1's moves forced in turn: each wind-up as specified (≥ 18 f) with a marker; each lands on a player who stands in it. */
  async moves() {
    const { failures, check } = checker('hart.moves');
    const b = foe(GF.hart.uid);
    /** @type {Record<string, any>} */
    const out = {};
    // (the charge from the middle of the glade, the player 7 u south: a clear lane)
    b.position.set(GF.hart.x, b.position.y, GF.hart.z - 2);
    out.charge = await forced(b, 'charge', { at: [0, 7] });
    out.sweep = await forced(b, 'sweep', { at: [0, 2.8] });
    out.stomp = await forced(b, 'stomp', { at: [0.4, 2.2] });
    for (const [m, want] of /** @type {[string, number][]} */ ([['charge', 42], ['sweep', 36], ['stomp', 46]])) {
      const r = out[m];
      check(r.windF >= 18 && Math.abs(r.windF - want) <= 2, `${m}: a wind-up of ${want} f`, r);
      check(r.markers > 0, `${m}: a marker over its wind-up`, r);
      check(r.hits > 0, `${m}: it lands on the player standing in it`, r);
    }
    // the charge dodged: the player walks aside once the lane locked
    b.position.set(GF.hart.x, b.position.y, GF.hart.z - 2);
    out.chargeDodged = await forced(b, 'charge', { at: [0, 7], dodge: [1, 0] });
    check(out.chargeDodged.hits === 0, 'the charge misses a player who steps out of the locked lane', out.chargeDodged);
    return { ...out, failures };
  },

  /** The charge baited into a tree: stunned 150 f, vuln 1.5, exposed. */
  async trunk() {
    const { failures, check } = checker('hart.trunk');
    const b = foe(GF.hart.uid);
    b.position.set(GF.hart.x, b.position.y, GF.hart.z);
    // the player beyond the north-east tree, on the line from the stag through its trunk
    const [tx, tz] = GF.trees[1];
    const dx = tx - GF.hart.x;
    const dz = tz - GF.hart.z;
    const d = Math.hypot(dx, dz);
    const at = [(dx / d) * (d + 2.6), (dz / d) * (d + 2.6)];
    let stunF = 0;
    let vuln = 0;
    let exposed = false;
    const r = await forced(b, 'charge', {
      at, frames: 500,
      until: (e) => {
        if (e.state === 'stun') {
          stunF++;
          vuln = e.vuln;
          exposed = e.exposed;
        }
        return stunF > 0 && e.state !== 'stun';
      },
    });
    const out = { ...r, stunF, vuln, exposed, trunk: b.ai.trunk };
    check(out.trunk && stunF >= 148 && stunF <= 152, 'into the trunk: stunned 150 f', out);
    check(vuln === 1.5 && exposed, 'vulnerable (1.5) and exposed while stunned', out);
    return { ...out, failures };
  },

  /** 55 %: the transition (guarded, 110 f), the crystals out (the `X` cells), phase 2. */
  async phase() {
    const { failures, check } = checker('hart.phase');
    const b = foe(GF.hart.uid);
    const c = C();
    G().teleport(b.position.x, b.position.z + 4);
    c.god(true);
    c.setBossHp(0.54);
    // (the transition's length in its own time: the phase's hit-stop freezes some frames)
    let phaseF = 0;
    let guarded = true;
    const { log } = await record(() => run(240, () => {
      if (b.state === 'phase') {
        phaseF = Math.max(phaseF, b.fr + 1);
        guarded = guarded && b.guarded;
      }
      return phaseF > 0 && b.state !== 'phase';
    }));
    const out = { phase: b.phase, phaseF, guarded, crystal: b.ai.crystal, signals: log.phases };
    check(b.phase === 2 && log.phases.includes(2), 'phase 2, signalled', out);
    check(phaseF >= 109 && phaseF <= 111 && guarded, 'a guarded transition of 110 f', out);
    check(b.ai.crystal === true, 'the crystals are out', out);
    return { ...out, failures };
  },

  /** Phase 2: the Frost Leap — the crouch, three landings marching at the player. */
  async leap() {
    const { failures, check } = checker('hart.leap');
    const b = foe(GF.hart.uid);
    b.position.set(GF.hart.x - 3, b.position.y, GF.hart.z - 2);
    let landed = -1;
    const out = await forced(b, 'leap', { at: [5, 5], until: (e) => { landed = Math.max(landed, e.ai.landed); return e.state === 'engage' && landed >= 2; } });
    check(landed === 2, 'the leap lands three times', { ...out, landed });
    check(out.windF === 30 && out.hits > 0, 'a 30 f crouch before the leaps (the circles fill 30 f each); a landing lands', out);
    return { ...out, landed, failures };
  },

  /** Phase 2: the Blizzard Bellow — the cone, the breath, three patches (harmless 18 f, then 3 every 0.5 s); the double charge. */
  async bellow() {
    const { failures, check } = checker('hart.bellow');
    const b = foe(GF.hart.uid);
    /** @type {Record<string, any>} */
    const out = {};
    b.position.set(GF.hart.x, b.position.y, GF.hart.z - 3);
    let patches = 0;
    out.bellow = await forced(b, 'bellow', {
      at: [0, 4.5],
      until: (e) => {
        patches = Math.max(patches, e.ai.patches.filter((/** @type {any} */ q) => q.on).length);
        return e.state === 'engage' && patches > 0;
      },
    });
    out.bellow.patches = patches;
    check(out.bellow.windF === 40 && out.bellow.markers > 0, 'the bellow: a 40 f wind-up with its cone', out.bellow);
    check(patches === 3, 'three ice patches left in the cone', out.bellow);
    check(out.bellow.hits > 0, 'the breath lands on a player in the cone', out.bellow);
    // a patch: harmless its first 18 f, then 3 every 0.5 s
    // the player where two patches overlap (else on one): one tick of 3 every 0.5 s, not one per patch
    const live = b.ai.patches.filter((/** @type {any} */ p) => p.on);
    /** @type {any} */
    let pair = null;
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const d = Math.hypot(live[i].x - live[j].x, live[i].z - live[j].z);
        if (d < 2.4 && (!pair || d < pair.d)) pair = { d, x: (live[i].x + live[j].x) / 2, z: (live[i].z + live[j].z) / 2 };
      }
    }
    const spot = pair ?? (live[0] ? { d: null, x: live[0].x, z: live[0].z } : null);
    if (spot) {
      // (no move meanwhile: only the patches hurt)
      C().boss.force(null);
      C().god(false);
      C().setPlayer({ hp: 9999 });
      G().teleport(spot.x, spot.z);
      const { log } = await record(() => run(60, () => false));
      C().god(true);
      for (const k of Object.keys(b.ai.cd)) b.ai.cd[k] = 0;
      b.ai.forced = null;
      out.patch = { overlap: pair ? +pair.d.toFixed(2) : null, hits: log.hurts.length, each: log.hurts };
      check(log.hurts.length >= 1 && log.hurts.length <= 2 && log.hurts.every((d) => d === 3), 'the patches hurt 3 every 0.5 s — once where two overlap', out.patch);
    }
    return { ...out, failures };
  },

  /** Phase 2: the charge twice in a row. */
  async double() {
    const { failures, check } = checker('hart.double');
    const b = foe(GF.hart.uid);
    b.position.set(GF.hart.x, b.position.y, GF.hart.z - 3);
    const out = await forced(b, 'charge', { at: [0, 7] });
    check(out.windups === 2, 'phase 2 charges twice in a row', out);
    return { ...out, failures };
  },

  /**
   * The release: killed, it kneels in its frost shell and waits while the level is frozen; the
   * fight over, the arena open.
   */
  async release() {
    const { failures, check } = checker('hart.release');
    const b = foe(GF.hart.uid);
    const sys = SYS();
    const c = C();
    c.god(true);
    G().teleport(b.position.x - 2, b.position.z + 4.5);
    await run(2);
    const frozen0 = thawField.frozen;
    c.kill(b.uid);
    await run(240);
    const out = { rel: b.ai.rel, opacity: b.sprite.opacity, fight: sys.bossFight?.uid ?? null, arena: !!b.arena?.active, alive: b.alive, frozen: thawField.frozen };
    check(frozen0 && out.frozen, 'the level frozen (the fixture\'s frost)', out);
    check(!b.alive && out.fight === null && !out.arena, 'the fight over, the arena open', out);
    check(out.rel === 'shell' && out.opacity === 1, 'kneeling in its shell, waiting (4 s on)', out);
    return { ...out, failures };
  },

  /**
   * The thaw comes in a story scene (the player held: the combat's ambient step), as after the toll:
   * the fixture's `gd-thaw` set — the level's frost released (the thaw package's melt; on a level
   * with a toll its front) — then, once the thaw has reached the stag, the rise, the shake, the
   * look, the walk north, the fade (≈ 6.9 s from the crack). Its shell is set 4 u south of the
   * north-east trunk, a little west of it: the walk goes round the trunk, never through it (EVM-29).
   */
  async thaw() {
    const { failures, check } = checker('hart.thaw');
    const b = foe(GF.hart.uid);
    const tm = G().game.world.tileMap;
    const [tx, tz] = GF.trees[1];
    const trunk = tm.colliders.filter((/** @type {any} */ c) => c.type === 'circle')
      .reduce((/** @type {any} */ a, /** @type {any} */ c) => (!a || Math.hypot(c.x - tx, c.z - tz) < Math.hypot(a.x - tx, a.z - tz) ? c : a), null);
    b.position.set(tx - 0.5, tm.getHeight(tx - 0.5, tz + 4), tz + 4);
    await run(2);
    const z0 = b.position.z;
    let clear = Infinity;
    // (the toll's scene: the flag set, the level's states applied again — as a `thaw`'s end does)
    G().story.run([`set ${GF.thaw}`, 'wait 9']);
    await run(2);
    G().game.levelStatesChanged();
    /** @type {string[]} */
    const stages = [];
    let goneAt = -1;
    let crackAt = -1;
    let ambient = 0;
    await run(1500, (i) => {
      if (SYS()._ambient || C().state().ambient) ambient++;
      if (stages[stages.length - 1] !== b.ai.rel) stages.push(b.ai.rel);
      if (b.ai.rel === 'crack' && crackAt < 0) crackAt = i;
      if (b.ai.rel === 'gone' && goneAt < 0) goneAt = i;
      if (trunk) clear = Math.min(clear, Math.hypot(b.position.x - trunk.x, b.position.z - trunk.z) - trunk.r);
      return goneAt >= 0;
    });
    const out = { stages, crackAt, goneAt, walked: +(z0 - b.position.z).toFixed(2), opacity: b.sprite.opacity, frozen: thawField.frozen, ambient, trunk: trunk ? [trunk.x, trunk.z, trunk.r] : null, clear: +clear.toFixed(2) };
    check(!thawField.frozen, 'the thaw released the field', out);
    check(ambient > 300, 'played in a story scene (the ambient step)', out);
    check(stages.join() === 'shell,crack,stand,shake,look,walk,gone', 'the release stages in order', out);
    check(crackAt >= 0 && goneAt - crackAt >= 400 && goneAt - crackAt <= 430, 'from the crack to gone in ≈ 6.9 s', out);
    check(out.walked > 4.5 && out.walked < 7, 'it walked north ≈ 6 u (round the trunk)', out);
    check(!!trunk && Math.hypot(trunk.x - tx, trunk.z - tz) < 0.5, 'the north-east trunk\'s collider found', out);
    check(clear >= b.def.moveRadius - 0.02, 'never through the trunk (its body clear of the collider)', out);
    return { ...out, failures };
  },
};

export const mawkin = {
  /** The Mawkin rises from the field with its crows (156 f), the arena closed. */
  async intro() {
    const { failures, check } = checker('mawkin.intro');
    const r = await bringOn('mawkin', { x: GF.mawkin.x, z: GF.mawkin.z + 4.5, level: 8 });
    check(r.introF >= 150 && r.introF <= 162, 'an intro of ≈ 156 f', r);
    check(r.arena && r.fight && r.bar, 'the arena closed, the fight on, the bar shown', r);
    return { ...r, failures };
  },

  /** Phase 1's moves: the Reap, the Crow Volley (three lanes, three crows), the Furrow Swap. */
  async moves() {
    const { failures, check } = checker('mawkin.moves');
    const b = foe(GF.mawkin.uid);
    const sys = SYS();
    /** @type {Record<string, any>} */
    const out = {};
    b.position.set(GF.mawkin.x, b.position.y, GF.mawkin.z - 1);
    out.reap = await forced(b, 'reap', { at: [0, 3] });
    check(out.reap.windF === 40 && out.reap.markers > 0 && out.reap.hits > 0, 'the reap: 40 f, its sector, it lands', out.reap);
    b.position.set(GF.mawkin.x, b.position.y, GF.mawkin.z - 3);
    let shots = 0;
    out.volley = await forced(b, 'volley', {
      at: [0, 7],
      until: (e) => {
        shots = Math.max(shots, sys.projectiles.items.filter((/** @type {any} */ p) => p.alive && !p.player).length);
        return e.state === 'engage' && e.ai.launched >= 3;
      },
    });
    out.volley.shots = shots;
    check(out.volley.windF === 36 && out.volley.markers >= 3, 'the volley: 36 f, three lanes', out.volley);
    check(shots >= 2 && out.volley.hits > 0, 'the crows dive down the lanes and hit', out.volley);
    // the swap: hidden and guarded, risen at the gold mark
    b.position.set(GF.mawkin.x, b.position.y, GF.mawkin.z);
    let hidden = 0;
    /** @type {{ x: number, z: number }|null} */
    let gold = null;
    out.swap = await forced(b, 'swap', {
      at: [0, 4],
      until: (e) => {
        if (e.submerged) {
          hidden++;
          if (!gold) {
            gold = { x: e.ai.marks[e.ai.real * 2], z: e.ai.marks[e.ai.real * 2 + 1] };
            // the player onto a false mark: its stalks erupt under the player
            const k = (e.ai.real + 1) % 3;
            G().teleport(e.ai.marks[k * 2], e.ai.marks[k * 2 + 1]);
          }
        }
        return e.state === 'engage' && hidden > 0;
      },
    });
    out.swap.hidden = hidden;
    const p = b.position;
    out.swap.rose = gold ? +Math.hypot(p.x - gold.x, p.z - gold.z).toFixed(2) : null;
    check(hidden >= 50 && hidden <= 60, 'under the field ≈ 54 f (the core\'s submerged state)', out.swap);
    check(out.swap.rose !== null && out.swap.rose < 0.3, 'it rose at the gold mark', out.swap);
    check(out.swap.hits > 0, 'a false mark erupts under the player standing on it', out.swap);
    return { ...out, failures };
  },

  /** 60 %: the transition (110 f) and three crows; the North Wind (lanes, the push east, riders). */
  async phase2() {
    const { failures, check } = checker('mawkin.phase2');
    const b = foe(GF.mawkin.uid);
    const c = C();
    G().teleport(b.position.x, b.position.z + 4);
    c.god(true);
    c.setBossHp(0.59);
    let phaseF = 0;
    await run(260, () => {
      if (b.state === 'phase') phaseF = Math.max(phaseF, b.fr + 1);
      return phaseF > 0 && b.state !== 'phase';
    });
    const adds = b.ai.adds.filter((/** @type {any} */ a) => a.alive).length;
    check(b.phase === 2 && phaseF >= 109 && phaseF <= 111, 'phase 2 after a 110 f transition', { phase: b.phase, phaseF });
    check(adds === 3, 'three Rime Crows', { adds });
    for (const a of b.ai.adds) if (a.alive) c.kill(a.uid);
    const P = G().game.player.position;
    b.position.set(GF.mawkin.x, b.position.y, GF.mawkin.z - 2);
    let x0 = NaN;
    let pushed = 0;
    const r = await forced(b, 'wind', {
      at: [-3, 2],
      until: (e) => {
        if (e.state === 'active' && Number.isNaN(x0)) x0 = P.x;
        if (e.state === 'active') pushed = Math.max(pushed, P.x - x0);
        return e.state === 'engage' && e.ai.move === null && e.ai.windN > 0 && pushed > 0;
      },
    });
    const out = { ...r, pushed: +pushed.toFixed(2), lanes: b.ai.windN, riders: b.ai.riders };
    check(r.windF === 50 && r.markers >= 2, 'the North Wind: 50 f over its lanes', out);
    check(pushed > 1.5 && r.hits > 0 && r.damage < 80, 'the gusts push the player east, light damage', out);
    check(out.riders >= 1, 'crows ride the gust', out);
    return { ...out, failures };
  },

  /** 25 %: the transition (90 f), the Reaping at once (rows north to south), the full reap. */
  async phase3() {
    const { failures, check } = checker('mawkin.phase3');
    const b = foe(GF.mawkin.uid);
    const c = C();
    G().teleport(b.position.x, b.position.z + 4);
    c.god(true);
    c.setBossHp(0.24);
    let phaseF = 0;
    let rows = 0;
    let peakMarkers = 0;
    let reaping = false;
    await run(600, () => {
      if (b.state === 'phase') phaseF = Math.max(phaseF, b.fr + 1);
      if (b.ai.move === 'reaping') reaping = true;
      rows = Math.max(rows, b.ai.rowN);
      peakMarkers = Math.max(peakMarkers, c.state().markers);
      return reaping && b.ai.move === null && b.ai.rows.every((/** @type {any} */ q) => !q.on);
    });
    /** @type {Record<string, any>} */
    const out = { phase: b.phase, phaseF, rows, peakMarkers };
    check(b.phase === 3 && phaseF >= 89 && phaseF <= 91, 'phase 3 after a 90 f transition', out);
    check(reaping && rows >= 4, 'the Reaping first: rows of stalks across the field', out);
    check(peakMarkers <= 16, 'its markers within budget', out);
    b.position.set(GF.mawkin.x, b.position.y, GF.mawkin.z);
    out.spin = await forced(b, 'spin', { at: [2, 2] });
    check(out.spin.windF === 60 && out.spin.hits > 0, 'the full reap: 60 f, it lands all round', out.spin);
    return { ...out, failures };
  },

  /** The release: the collapse, the heap (stays while frozen). */
  async release() {
    const { failures, check } = checker('mawkin.release');
    const b = foe(GF.mawkin.uid);
    const c = C();
    c.god(true);
    G().teleport(b.position.x - 1, b.position.z + 4);
    await run(2);
    c.kill(b.uid);
    /** @type {string[]} */
    const stages = [];
    await run(420, () => {
      if (stages[stages.length - 1] !== b.ai.rel) stages.push(b.ai.rel);
    });
    const out = { stages, opacity: b.sprite.opacity, fight: SYS().bossFight?.uid ?? null, frozen: thawField.frozen };
    check(stages.join() === 'burst,tip,crumple,heap', 'collapsed into the heap', out);
    check(out.opacity === 1 && thawField.frozen, 'the heap stays while the field is frozen (7 s on)', out);
    return { ...out, failures };
  },

  /** The thaw (the fixture's `gd-thaw`: the level's frost released): the wind carries the straw off (2 s). */
  async thaw() {
    const { failures, check } = checker('mawkin.thaw');
    const b = foe(GF.mawkin.uid);
    G().story.set(GF.thaw, 1);
    G().game.levelStatesChanged();
    /** @type {string[]} */
    const stages = [];
    await run(600, () => {
      if (stages[stages.length - 1] !== b.ai.rel) stages.push(b.ai.rel);
      return b.ai.rel === 'gone';
    });
    const out = { stages, opacity: b.sprite.opacity };
    check(stages.join().endsWith('blow,gone') && out.opacity === 0, 'blown away when the thaw reaches it', out);
    return { ...out, failures };
  },
};

/**
 * The programs before the fights: the count after `ready` and the party's join (the combat's count
 * at load; `bellwarden` checks the swap leaves none after its warm-up), so the fights are measured
 * against this count. Set by `baseline`.
 */
let programs0 = 0;

/** Record the program count before the fights (after `ready`, the party joined). */
export function baseline() {
  programs0 = programs();
  return { programs: programs0, atLoad: C().stats().programsAtLoad };
}

/** Programs now, before the fights and at the combat's load (no check). */
export function progs() {
  const s = C().stats();
  return { programs: s.programs, before: programs0, atLoad: s.programsAtLoad };
}

/** No program compiled by the fights: the count as before them (`baseline`). */
export function samePrograms() {
  const { failures, check } = checker('programs');
  const s = C().stats();
  check(s.programs === programs0, 'no program compiled by the fights', { programs: s.programs, before: programs0, atLoad: s.programsAtLoad });
  return { programs: s.programs, before: programs0, atLoad: s.programsAtLoad, drawCalls: G().state().drawCalls, failures };
}

/**
 * Hold a still for a screenshot: the AI frozen, the boss in `pose` seen from `dir`, the player at
 * (dx, dz) from it.
 * @param {'hart'|'mawkin'} which @param {string} pose @param {number[]} [at] @param {'down'|'left'|'right'|'up'} [dir]
 */
export async function still(which, pose, at = [-2.5, 5], dir = 'down') {
  const b = foe(GF[which].uid);
  C().freezeAI(true);
  const p = b.position;
  G().teleport(p.x + at[0], p.z + at[1]);
  await run(20);
  b.sprite.direction = dir;
  const c = b.sheet.cell(pose, dir);
  b.sprite.setFrame(c.col, c.row);
  await run(2);
  G().game.ui.banner.hide();
  return { pose, dir, cell: c };
}

// =================================================================================================
// the campaign's own levels (`guardians.look.json`: the art in the levels' light and look)
// =================================================================================================

/** Skip what the story runs (its choices answered without windows: `auto`), up to `n` tries. @param {number} [n] */
async function skipRuns(n = 40) {
  const g = G();
  for (let i = 0; i < n && (g.story?.info?.().running || g.story?.info?.().queued.length); i++) {
    g.story.skip();
    await run(10);
  }
  return !g.story?.info?.().running;
}

/** The most a shot's subject may be blurred by the depth of field's depth term (px of the drawing buffer). */
const FOCUS_PX = 2;
/** @param {number} v */
const r2 = (v) => Math.round(v * 100) / 100;

/**
 * The depth of field at a point `depth` u in front of the camera, as the last drawn frame has it
 * (src/engine/render/shaders/DofShaders.js, the CoC model): `blurPx`, the depth term in px of the
 * drawing buffer — 0 inside the focus band (`focusRange` wide around `focusDistance`), up to
 * near / farScale × maxBlur over 1.5 × `focusRange` beyond it —, and `tiltPx`, the look's
 * tilt-shift at screen height `ndcY` (the frame's top and bottom blurred on purpose: reported, not
 * a focus fault).
 * @param {number} depth @param {number} ndcY
 */
function dofAt(depth, ndcY) {
  const pf = G().game.postfx;
  const d = pf.settings.dof;
  if (!pf.settings.enabled || !d.enabled) return { focus: null, target: null, range: null, depth: r2(depth), blurPx: 0, tiltPx: 0 };
  const maxPx = Math.max(0, d.maxBlur) * (pf.size.height / 1080);
  const range = Math.max(0.01, d.focusRange);
  const dz = depth - d.focusDistance;
  const smooth = (/** @type {number} */ t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
  const blurPx = (dz < 0 ? Math.max(0, d.nearScale) : Math.max(0, d.farScale)) * smooth((Math.abs(dz) - 0.5 * range) / (1.5 * range)) * maxPx;
  const ty = Math.abs((ndcY + 1) / 2 - d.tiltCenter) - 0.5 * Math.max(0, d.tiltWidth);
  const tiltPx = Math.max(0, d.tiltShift) * smooth(ty / Math.max(0.01, d.tiltFeather ?? 0.3)) * maxPx;
  return { focus: r2(d.focusDistance), target: pf._focusTarget === null ? null : r2(pf._focusTarget), range: r2(range), depth: r2(depth), blurPx: r2(blurPx), tiltPx: r2(tiltPx) };
}

/**
 * Step until the autofocus has reached its target (within 2 % of the focus range), every frame
 * drawn — PostFX eases the focus on drawn frames only, by their dt, so frames stepped undrawn
 * (`run`'s default draws every 4th) leave it behind what a player sees —; at least `min` frames,
 * at most `max`.
 * @param {number} [min] @param {number} [max]
 * @returns {Promise<number>} the frames stepped
 */
export async function settleFocus(min = 0, max = 240) {
  const pf = G().game.postfx;
  const settled = () => pf._focusTarget === null || Math.abs(pf._focusTarget - pf.settings.dof.focusDistance) <= 0.02 * pf.settings.dof.focusRange;
  return run(max, (i) => i + 1 >= min && settled(), 1);
}

/**
 * Is the boss `uid` in the shot: there (alive, its group present as the story stands), its sprite
 * shown (visible, opaque), its body (`lift` above its feet) inside the view and in focus — the
 * depth of field's blur at its body (`dofAt`) at most `FOCUS_PX`? A failed check otherwise
 * (`[guardians.look]`). → the facts read.
 * @param {string} uid @param {string} what the shot, for the message @param {number} [lift]
 */
export function inShot(uid, what, lift = 1.2) {
  const { failures, check } = checker('look');
  const b = foe(uid);
  const sys = SYS();
  /** @type {number[]|null} */
  let ndc = null;
  /** @type {ReturnType<typeof dofAt>|null} */
  let dof = null;
  if (b) {
    const cam = G().engine.camera;
    cam.updateMatrixWorld();
    const p = cam.position.clone().set(b.position.x, b.position.y + lift, b.position.z);
    const depth = -p.clone().applyMatrix4(cam.matrixWorldInverse).z;
    const v = p.project(cam);
    ndc = [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(3)];
    dof = dofAt(depth, v.y);
  }
  const out = {
    uid, what, there: !!b, alive: !!b?.alive, present: !!b && !sys._absent.has(b),
    visible: !!b && b.sprite.visible !== false && !!b.sprite.mesh?.visible, opacity: b ? +b.sprite.opacity.toFixed(2) : 0, ndc, dof,
  };
  check(out.there && out.present && out.visible && out.opacity >= 0.5 && !!ndc && Math.abs(ndc[0]) < 0.95 && Math.abs(ndc[1]) < 0.95 && ndc[2] < 1,
    `${uid} is in the shot ${what}: there, present, its sprite shown and inside the view`, out);
  if (dof) check(dof.blurPx <= FOCUS_PX, `${uid} is in focus ${what}: the depth of field blurs its body ${dof.blurPx} px (at most ${FOCUS_PX})`, out);
  return { ...out, failures };
}

/**
 * On a campaign level (the Blossomwood, Amberfield): manual stepping, the arrival's scene skipped,
 * the guardian brought on by its flags (the wake flag of its group's `when`, set as its scene does —
 * which then never runs; with the flags play has set by then), anything the flags start skipped, the
 * player put at (dx, dz) from it, `frames` stepped and drawn (the autofocus follows the teleport as
 * in real time: `settleFocus`) — the guardian in its intro or its fight for a screenshot, checked to
 * be in the shot and in focus (`inShot`).
 * @param {string} uid the boss (`rimehart#0`, `mawkin#0`)
 * @param {{ flags?: string[], at?: number[], frames?: number }} [o]
 */
export async function onLevel(uid, { flags = [], at = [-2, 6], frames = 60 } = {}) {
  const t0 = performance.now();
  while (!(G()?.game?.combat && /** @type {any} */ (window).__luminati?.loadMs && !document.getElementById('loading'))) {
    if (performance.now() - t0 > 90000) throw new Error('[guardians] the level did not load');
    await new Promise((r) => setTimeout(r, 100));
  }
  const g = G();
  g.engine.manualStep = true;
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  // (no window waits for an answer: a scene's choice is answered, its lines skipped)
  g.story.auto(true);
  await skipRuns();
  for (const f of flags) g.story.set(f, 1);
  await run(4);
  await skipRuns();
  const b = foe(uid);
  if (!b) throw new Error(`[guardians] no ${uid} here`);
  g.teleport(b.home.x + at[0], b.home.z + at[1]);
  C().god(true);
  // (every frame drawn: the focus eases on drawn frames only — drawn every 4th, 120 frames left it
  // 14 u behind the player and blurred the whole intro shot)
  await run(frames, undefined, 1);
  const idle = await skipRuns();
  g.game.ui.hud.showHelp(false, { tab: false });
  g.game.ui.banner.hide();
  const shot = inShot(uid, `after ${frames} frames on the level`);
  return { uid, state: b.state, phase: b.phase, hour: g.state().time ?? null, idle, running: g.story.info().running, shot, programs: progs() };
}

/**
 * The guardian of `uid` held in a pose for a screenshot on a campaign level (as `still`; the focus
 * settled first, `settleFocus`), checked to be in the shot and in focus (`inShot`).
 * @param {string} uid @param {string} pose @param {'down'|'left'|'right'|'up'} [dir] @param {number[]} [at]
 */
export async function pose(uid, pose, dir = 'down', at) {
  const b = foe(uid);
  if (!b) throw new Error(`[guardians] no ${uid} here`);
  C().freezeAI(true);
  if (at) G().teleport(b.position.x + at[0], b.position.z + at[1]);
  await settleFocus(12);
  b.sprite.direction = dir;
  const c = b.sheet.cell(pose, dir);
  b.sprite.setFrame(c.col, c.row);
  await run(2);
  G().game.ui.banner.hide();
  return { pose, dir, shot: inShot(uid, `in its pose ${pose} (${dir})`) };
}

// =================================================================================================
// the boss probes (fixed steps; the party each guardian faces; read as ranges over seeds)
// =================================================================================================

/**
 * A careless player's frame (as sandbox/party_vq.js `carelessFrame`): to the nearest foe, the combo
 * when near, a skill when one is off cooldown — no roll (`bossProbe` gives it its draughts).
 * @param {any[]} foes @param {{ k: number, path: number[][]|null, pathAt: number, pathFor: string|null }} st
 */
function carelessFrame(foes, st) {
  const c = C();
  const P = G().game.player.position;
  let best = null;
  let bd = Infinity;
  for (const e of foes) {
    if (!e.sprite.visible) continue;
    const d = Math.hypot(e.position.x - P.x, e.position.z - P.z) - (e.boss ? e.radius : 0);
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  if (!best) {
    c.move(0, 0);
    return;
  }
  const q = best.position;
  c.aim(q.x, q.z);
  const pl = c.state().player;
  if (st.k % 6 === 0 && pl.action == null) {
    const cd = pl.cooldowns;
    if (pl.mp >= 30 && cd[2] <= 0 && bd < 3.5) c.press('skill3');
    else if (pl.mp >= 8 && cd[0] <= 0 && bd < 3.4) c.press('skill1');
    else if (pl.mp >= 16 && cd[1] <= 0 && bd > 2.4 && bd < 9) c.press('skill2');
  }
  if (bd > 1.7) {
    let mx = q.x - P.x;
    let mz = q.z - P.z;
    if (bd > 3) {
      if (!st.path || st.k - st.pathAt > 48 || st.pathFor !== best.uid) {
        st.path = c.path(P.x, P.z, q.x, q.z, 90);
        st.pathAt = st.k;
        st.pathFor = best.uid;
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
    if (st.k % 10 === 0) c.press('attack');
  }
}

/**
 * The probe in progress (`bossProbe` runs in slices: one harness eval may last 180 s at most).
 * @type {any}
 */
let probeCur = null;
/** Every finished probe of this page (`probeSummary` reads them). @type {any[]} */
export const probeResults = [];

/**
 * One fight from the intro to the release, in fixed steps: the careless player (`flawless`: in god
 * mode — the party's flawless damage, the fight's floor) and the companions who joined, by their
 * Balanced rule. What it took: seconds (and per phase), the player's damage taken and the times it
 * would have fallen (refilled below 30 %), the companions' downs and their share of the damage.
 * Runs at most `maxMs` of wall time per call: `{ done: false }` — call it again (same arguments)
 * to go on.
 * @param {'hart'|'mawkin'} which
 * @param {{ seed?: number, seconds?: number, flawless?: boolean, level?: number, draughts?: number }} [o]
 *   draughts: the careless player's (it drinks one below 40 %; a fall is below 25 % with none left)
 * @param {number} [maxMs]
 */
export async function bossProbe(which, { seed = 1, seconds = 300, flawless = false, level, draughts = 3 } = {}, maxMs = 120000) {
  const key = `${which}:${seed}:${flawless}`;
  // (a probe already finished on this page: its result again — the script calls each a few times)
  const prev = probeResults.find((r) => r.key === key);
  if (prev && !probeCur) return { again: true, key, seconds: prev.seconds };
  const g = G();
  const c = C();
  const sys = SYS();
  if (!probeCur || probeCur.key !== key) {
    const lv = level ?? (which === 'hart' ? 5 : 8);
    const W = GF[which];
    await bringOn(which, { x: W.x, z: W.z + 4.5, level: lv, seed, god: flawless });
    c.god(flawless);
    c.allyGod(false);
    c.setPlayer({ level: lv, potions: flawless ? 0 : draughts });
    for (const a of sys.allies) c.allySet(a.id, { hp: 99999, mp: 99999 });
    const log = { hurts: 0, hits: 0 };
    const onHurt = (/** @type {number} */ d) => { log.hurts += d; log.hits++; };
    sys.events.on('playerHurt', onHurt);
    probeCur = {
      key, which, seed, flawless, lv, draughts: flawless ? 0 : draughts, b: foe(W.uid), log, onHurt, frames: 0, saves: 0, phaseAt: [0],
      st: { k: 0, path: null, pathAt: -1e9, pathFor: null },
      dealt0: Object.fromEntries(sys.allies.map((/** @type {any} */ a) => [a.id, a.info().counts.damageDealt])),
      downs0: Object.fromEntries(sys.allies.map((/** @type {any} */ a) => [a.id, a.info().counts.downs])),
    };
  }
  const P = probeCur;
  const b = P.b;
  const pc = sys.pc;
  const N = Math.round(seconds * 60);
  const t0 = performance.now();
  for (; P.frames < N && b.alive; P.frames++) {
    P.st.k = P.frames;
    const foes = sys.enemies.filter((/** @type {any} */ e) => e.alive && (e === b || e.aggro) && !sys._hidden.has(e));
    // (the careless player drinks a draught below 40 % while it has one: it stops attacking and
    // asks for it every 6 frames — the input buffer holds it until the action in hand ends)
    if (!flawless && pc.alive && pc.hp < pc.hpMax * 0.4 && pc.potions > 0) {
      c.move(0, 0);
      if (P.frames % 6 === 0) c.press('draught');
    } else carelessFrame(foes, P.st);
    g.engine.step(1 / 60, { render: P.frames % 10 === 0 });
    if (b.phase > P.phaseAt.length) P.phaseAt.push(P.frames);
    // (a fall: below 25 % with no draught left — refilled and counted, the fight goes on; no
    // single hit of the guardians takes a quarter of the player's HP at its level)
    if (!pc.alive) break;
    if (pc.hp < pc.hpMax * 0.25 && pc.potions <= 0) {
      c.setPlayer({ hp: pc.hpMax });
      P.saves++;
    }
    if (P.frames % 60 === 59) {
      await tick();
      if (performance.now() - t0 > maxMs) return { done: false, which, seed, flawless, t: +(P.frames / 60).toFixed(1), hp: +(b.hp / b.hpMax).toFixed(2) };
    }
  }
  sys.events.off('playerHurt', P.onHurt);
  c.move(null);
  c.aim(null);
  /** @type {Record<string, { dealt: number, downs: number }>} */
  const allies = {};
  let allyDealt = 0;
  for (const a of sys.allies) {
    const i = a.info().counts;
    allies[a.id] = { dealt: Math.round(i.damageDealt - (P.dealt0[a.id] ?? 0)), downs: i.downs - (P.downs0[a.id] ?? 0) };
    allyDealt += allies[a.id].dealt;
  }
  const t = +(P.frames / 60).toFixed(1);
  const phases = P.phaseAt.map((/** @type {number} */ f, /** @type {number} */ i) => +(((P.phaseAt[i + 1] ?? P.frames) - f) / 60).toFixed(1));
  const out = {
    done: true, key, which, seed, flawless, level: P.lv, killed: !b.alive, died: !pc.alive, seconds: t, phases,
    bossHp: b.hpMax, dps: +(b.hpMax / Math.max(1, t)).toFixed(1), allyShare: +(allyDealt / b.hpMax).toFixed(2),
    taken: P.log.hurts, hits: P.log.hits, hpMax: pc.hpMax, draughts: P.draughts - pc.potions, falls: P.saves, allies,
  };
  probeResults.push(out);
  probeCur = null;
  return out;
}

/**
 * The finished probes of one guardian — flawless and careless — as ranges.
 * @param {'hart'|'mawkin'} which
 */
export function probeSummary(which) {
  const runs = probeResults.filter((r) => r.which === which);
  /** @type {(xs: number[]) => string} */
  const range = (xs) => (xs.length ? `${Math.min(...xs)}–${Math.max(...xs)}` : '–');
  const fl = runs.filter((r) => r.flawless);
  const ca = runs.filter((r) => !r.flawless);
  return {
    which, hp: runs[0]?.bossHp ?? null,
    flawless: { n: fl.length, seconds: range(fl.map((r) => r.seconds)), dps: range(fl.map((r) => r.dps)), allyShare: range(fl.map((r) => r.allyShare)), killed: fl.every((r) => r.killed) },
    careless: { n: ca.length, seconds: range(ca.map((r) => r.seconds)), taken: range(ca.map((r) => r.taken)), draughts: range(ca.map((r) => r.draughts)), falls: range(ca.map((r) => r.falls)), killed: ca.every((r) => r.killed) },
  };
}

// =================================================================================================
// helpers
// =================================================================================================

/** @param {string} name */
function checker(name) {
  /** @type {string[]} */
  const failures = [];
  /** @type {(ok: boolean, msg: string, detail?: unknown) => boolean} */
  const check = (ok, msg, detail) => {
    if (ok) return true;
    const text = `[guardians.${name}] ${msg}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ''}`;
    failures.push(text);
    setTimeout(() => { throw new Error(text); });
    return false;
  };
  return { failures, check };
}
