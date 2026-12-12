/**
 * Sandbox of the dragon package (docs/contracts/DRAGON_CAMPAIGN.md §6.5, §6.6): Vorthrax's sheet,
 * the sky dragon and the boss fight.
 *
 * **The sheet viewer** (sandbox/dragon.html; scripts `dragon.sheet.json`):
 *   view=sheet (default)  every cell of the sheet at `scale` (1), grouped by strip
 *   view=poses            the poses of `set` (comma-separated prefixes: idle, walk, hover …, or
 *                         'all') at `scale` (3), in `dir` (left | right | down; several: left,down)
 *   bg=grass|ash|sand     the backdrop
 *   `window.__dragon` / the `handle` export: { sheet, paintMs, stats, cell(name, dir) }.
 *
 * **The fight fixture** (from game.html; scripts `dragon.sky.json`, `dragon.fight.json`,
 * `dragon.balance.json`): `saveDragonFixture()` stores an in-page level (`makeDragonFixture`: a
 * 64 × 60 caldera at golden hour — an ash-and-basalt arena of 28 × 22 u at level 4 with Vorthrax,
 * its rim, a gate and a stair; the approach to the south under a sky dragon, two houses for its
 * fireballs, three villagers who join as the party, a waystone) in the browser's level slot
 * `dragon-fixture`; open it with `game.html?level=local:dragon-fixture&autostart=1` (add
 * `&look=cinematic` for the campaign's look). The checks (`tests.*`) return result objects; a
 * failed assertion throws asynchronously (the harness exits 1) and is listed in `result.failures`.
 *
 * **The campaign's lair** (the move helpers work on any level with Vorthrax: its home and arena):
 * `dragon.lair.json` — the lair scene (the Wyrmspine's sky dragon dives at the throne as Vorthrax
 * comes down), the moves, the costs, the programs, the death in the story's slow motion, the
 * travel to the festival; `dragon.lair.balance.json` — the balance probe with the campaign's
 * swordmaster and companions; `dragon.look.json` — stills of the art in the lair's light and the
 * campaign's look (`still(pose, dir)`: the front idle, roar, claw, tail, breath, death; the side
 * walk, idle, roar). All with sandbox/vanquish_story.js (`VQ`):
 *
 *   npm run check -- --page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&story=lair" --wait=0 --fps=0 --script=sandbox/dragon.lair.json --out=<name>
 */
import { createEnemySheet } from '../src/engine/pixel/MonsterSprites.js';
import { DRAGON_COLUMNS, DRAGON_FRONT } from '../src/engine/pixel/monsters/dragon.js';
import { createEmptyLevel, addObject, setTile, setHeightLevel, normalizeLevel } from '../src/engine/level/LevelFormat.js';
import { saveLocalLevel } from '../src/engine/level/LevelStorage.js';

/** @import { Level } from '../src/engine/level/types.js' */

// =================================================================================================
// the sheet viewer (sandbox/dragon.html only)
// =================================================================================================

/**
 * The viewer's handle: the sheet, its paint time and layout, `cell(name, dir)`.
 * @type {{ sheet: ReturnType<typeof createEnemySheet>, paintMs: number, stats: object, cell: (n: string, d: string) => { col: number, row: number } }|null}
 */
export let handle = null;

if (document.getElementById('dragon-viewer')) viewer();

function viewer() {
  const params = new URLSearchParams(location.search);
  const view = params.get('view') ?? 'sheet';
  const out = /** @type {HTMLElement} */ (document.getElementById('out'));
  const bg = params.get('bg') ?? 'ash';
  const t0 = performance.now();
  const sheet = createEnemySheet('dragon');
  const paintMs = Math.round(performance.now() - t0);
  const stats = {
    paintMs, width: sheet.canvas.width, height: sheet.canvas.height, columns: sheet.columns, rows: sheet.rows,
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

  /** @param {string} title @param {string[]} names @param {string} dir @param {number} scale */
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

  if (view === 'sheet') {
    const scale = Number(params.get('scale') ?? 1);
    row('side, facing left', [...DRAGON_COLUMNS], 'left', scale);
    row('side, facing right', [...DRAGON_COLUMNS], 'right', scale);
    row('front', [...DRAGON_FRONT], 'down', scale);
  } else if (view === 'poses') {
    const set = params.get('set') ?? 'idle';
    const scale = Number(params.get('scale') ?? 3);
    const names = set === 'all' ? [...DRAGON_COLUMNS] : set.split(',').flatMap((s) => DRAGON_COLUMNS.filter((n) => n === s || n.replace(/\d+$/, '') === s));
    for (const dir of (params.get('dir') ?? 'left').split(',')) {
      row(`${set} — ${dir}`, dir === 'down' ? names.filter((n) => DRAGON_FRONT.includes(n)) : names, dir, scale);
    }
  }
  handle = { sheet, paintMs, stats, cell: cellOf };
  /** @type {any} */ (window).__dragon = handle;
}

/**
 * The viewer's checks (`dragon.sheet.json`): the sheet's size and layout (54 poses in three
 * strips of 3 rows of 21 cells, 192 × 176 frames), every cell painted, both sides mirror images of
 * each other, the glow texels present, and the paint time.
 */
export function sheetCheck() {
  const { failures, check } = checker('sheet');
  check(!!handle, 'the viewer ran (sandbox/dragon.html)');
  if (!handle) return { failures };
  const { sheet, paintMs } = handle;
  check(sheet.frameWidth === 192 && sheet.frameHeight === 176, 'frames of 192 × 176', { w: sheet.frameWidth, h: sheet.frameHeight });
  check(sheet.canvas.width === 4032 && sheet.canvas.height === 1584, 'a sheet of 4032 × 1584 (21 columns, 9 rows)', { w: sheet.canvas.width, h: sheet.canvas.height });
  check(paintMs < 2000, 'painted in under 2 s', { paintMs });
  const ctx = /** @type {CanvasRenderingContext2D} */ (sheet.canvas.getContext('2d'));
  const data = ctx.getImageData(0, 0, sheet.canvas.width, sheet.canvas.height).data;
  const W = sheet.canvas.width;
  /** @type {(c: { col: number, row: number }) => { px: number, glow: number }} opaque and glow texels of a cell */
  const count = (c) => {
    let px = 0;
    let glow = 0;
    for (let y = c.row * 176; y < (c.row + 1) * 176; y++) {
      for (let x = c.col * 192; x < (c.col + 1) * 192; x++) {
        const a = data[(y * W + x) * 4 + 3];
        if (a) px++;
        if (a === 204) glow++;
      }
    }
    return { px, glow };
  };
  const empty = [];
  let mirrorBad = 0;
  for (const name of DRAGON_COLUMNS) {
    for (const dir of ['left', 'right', 'down']) {
      const c = handle.cell(name, dir);
      const n = count(c);
      if (n.px < 1500) empty.push(`${name}/${dir}: ${n.px}`);
      if (dir === 'down' && n.glow === 0 && !name.startsWith('death')) empty.push(`${name}/down: no glow`);
    }
    // the right cell is the left one mirrored
    const L = handle.cell(name, 'left');
    const R = handle.cell(name, 'right');
    for (let y = 0; y < 176; y += 7) {
      for (let x = 0; x < 192; x += 3) {
        const a = (((L.row * 176 + y) * W) + L.col * 192 + x) * 4;
        const b = (((R.row * 176 + y) * W) + R.col * 192 + (191 - x)) * 4;
        if (data[a + 3] !== data[b + 3] || data[a] !== data[b]) mirrorBad++;
      }
    }
  }
  check(empty.length === 0, 'every cell painted (≥ 1500 texels; the front view with its glowing eyes)', empty);
  check(mirrorBad === 0, 'the right strip mirrors the left', { mirrorBad });
  return { failures, paintMs, w: sheet.canvas.width, h: sheet.canvas.height, cells: handle.stats };
}

// =================================================================================================
// the fight fixture (game.html)
// =================================================================================================

export const FIXTURE_SLOT = 'dragon-fixture';

/** Named coordinates (world units) of the fixture. */
export const DRAGON_FIXTURE = Object.freeze({
  spawn: { x: 32.5, z: 52.5 },
  /** the arena: world rect x 18–46, z 6–28 at level 4 (y 2.0); the gate x 29.5–35.5 on z 28 */
  dragon: { x: 32, z: 16, uid: 'vorthrax#0' },
  arena: { minX: 18, maxX: 46, minZ: 6, maxZ: 28, y: 2.0 },
  gateOutside: { x: 32.5, z: 31.5 },
  arenaInside: { x: 32.5, z: 24.5 },
  /** the sky dragon's rect: the approach */
  sky: { minX: 6, maxX: 58, minZ: 32, maxZ: 58, id: 'sky_vorthrax' },
  houses: [{ x: 18, z: 44 }, { x: 47, z: 46 }],
  party: [
    { id: 'seraphine', cls: 'cleric', preset: 'support', x: 30.5, z: 54.5 },
    { id: 'lyra', cls: 'icemage', preset: 'balanced', x: 34.5, z: 54.5 },
    { id: 'brannoc', cls: 'greatshield', preset: 'guardian', x: 32.5, z: 55.5 },
  ],
  waystone: { x: 26.5, z: 50.5, id: 'waystone_lair' },
});

/**
 * The fixture level (raw: `normalizeLevel` before use; `saveDragonFixture` does).
 * @returns {Level}
 */
export function makeDragonFixture() {
  const F = DRAGON_FIXTURE;
  const L = createEmptyLevel({ name: 'Dragon Fixture', width: 64, depth: 60, fill: 'g', level: 2, border: 2 });
  L.subtitle = 'The Ashen Throne';
  Object.assign(L.environment, { timeOfDay: 17.3, clock: false, weather: 'clear', music: true, dust: true, climate: 'arid', respawn: false });
  // custom legend: the lair's ash and basalt, dry ground on the approach
  Object.assign(L.legend, {
    A: { top: 'ash', side: 'basalt_cliff', walkable: true },
    B: { top: 'basalt', side: 'basalt_cliff', walkable: true },
    S: { top: 'scorched', side: 'basalt_cliff', walkable: true },
    X: { top: 'basalt', side: 'basalt_cliff', walkable: false },
    D: { top: 'arid_dirt', side: 'arid_dirt_side', walkable: true },
    R: { top: 'scree', side: 'sandstone_cliff', walkable: true },
  });
  L.spawn = { x: F.spawn.x, z: F.spawn.z, facing: 'up' };
  const rect = (i0, i1, j0, j1, ch, lvl) => {
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        if (ch) setTile(L, i, j, ch);
        if (lvl !== undefined) setHeightLevel(L, i, j, lvl);
      }
    }
  };
  // the approach: dry ground, a scree road to the gate
  rect(2, 61, 30, 57, 'D', 2);
  rect(30, 34, 30, 57, 'R');
  // the caldera: the rim (blocked, level 7) round the arena (level 4), ash and basalt, scorch
  rect(16, 47, 3, 4, 'X', 7);
  rect(16, 17, 3, 29, 'X', 7);
  rect(46, 47, 3, 29, 'X', 7);
  rect(16, 29, 28, 29, 'X', 6);
  rect(35, 47, 28, 29, 'X', 6);
  rect(18, 45, 5, 27, 'A', 4);
  rect(24, 40, 10, 22, 'B');
  rect(28, 36, 13, 19, 'S');
  // the gate: a stair flight up north (level 2 → 4)
  rect(30, 34, 29, 29, '^', 3);
  rect(30, 34, 28, 28, '^', 4);
  rect(30, 34, 30, 30, 'R', 2);

  // Vorthrax in its arena (28 × 22), the gate on its south side
  const g = addObject(L, 'enemy', F.dragon.x, F.dragon.z, { kind: 'dragon', count: 1, radius: 1, level: 10, elite: false, name: 'Vorthrax' });
  g.id = 'vorthrax';
  g.spotOffsets = [[0, 0]];
  g.arena = { minX: F.arena.minX - F.dragon.x, maxX: F.arena.maxX - F.dragon.x, minZ: F.arena.minZ - F.dragon.z, maxZ: F.arena.maxZ - F.dragon.z };
  g.gate = [-2.5, F.arena.maxZ - F.dragon.z, 3.5, F.arena.maxZ - F.dragon.z];

  // the sky dragon over the approach
  const s = addObject(L, 'skyDragon', (F.sky.minX + F.sky.maxX) / 2, (F.sky.minZ + F.sky.maxZ) / 2, {});
  Object.assign(s, { id: F.sky.id, minX: F.sky.minX, maxX: F.sky.maxX, minZ: F.sky.minZ, maxZ: F.sky.maxZ, interval: [4, 7], volley: 2 });

  for (const h of F.houses) addObject(L, 'house', h.x, h.z, {});
  const w = addObject(L, 'waystone', F.waystone.x, F.waystone.z, { name: 'Lair Waystone' });
  w.id = F.waystone.id;
  for (const m of F.party) {
    const n = addObject(L, 'npc', m.x, m.z, { name: m.id[0].toUpperCase() + m.id.slice(1), preset: 'villager', behaviour: 'post', facing: 'up' });
    n.id = m.id;
  }
  return L;
}

/**
 * Save the fixture (normalised) into this browser's level storage.
 * @param {string} [slot]
 * @returns {string} the slot
 */
export function saveDragonFixture(slot = FIXTURE_SLOT) {
  const { level, warnings } = normalizeLevel(makeDragonFixture());
  if (warnings.length) console.warn('[dragon fixture]', warnings.join('; '));
  return saveLocalLevel(slot, level);
}

// =================================================================================================
// scripted checks (sandbox/dragon.*.json, on game.html with the fixture)
// =================================================================================================

/** @returns {any} the page's game hooks */
const G = () => /** @type {any} */ (window).__game;
/** @returns {any} the combat hooks */
const C = () => G().combat;
/** @returns {any} the CombatSystem */
const SYS = () => C().system;
/** @returns {any} Vorthrax (the Enemy) */
const boss = () => SYS().enemies.find((/** @type {any} */ e) => e.kind === 'dragon');
/** @returns {any} the sky dragon */
const sky = () => SYS().skyDragons[0];
const programs = () => G().engine.renderer.info.programs.length;

/**
 * Wait until the game page finished loading (`__luminati.loadMs`); lock the resolution governor;
 * stop the loop (the checks step frames themselves — the canvas keeps the last frame for a shot).
 * @param {number} [timeoutMs]
 */
export async function ready(timeoutMs = 60000) {
  const t0 = performance.now();
  while (!(/** @type {any} */ (window).__luminati?.loadMs && G()?.combat)) {
    if (performance.now() - t0 > timeoutMs) throw new Error('dragon fixture: the game did not load');
    await new Promise((r) => setTimeout(r, 100));
  }
  const g = G();
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  g.engine.stop();
  return g;
}

/** @param {string} name */
function checker(name) {
  /** @type {string[]} */
  const failures = [];
  /** @type {(ok: boolean, msg: string, detail?: unknown) => boolean} */
  const check = (ok, msg, detail) => {
    if (ok) return true;
    const text = `[dragon.${name}] ${msg}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ''}`;
    failures.push(text);
    setTimeout(() => { throw new Error(text); });
    return false;
  };
  return { failures, check };
}

/** Step `n` frames (the loop stays stopped). @param {number} n */
export function step(n) {
  for (let i = 0; i < n; i++) G().engine.step(1 / 60);
  return true;
}

/**
 * Step until `pred` holds (at most `max` frames).
 * @param {() => boolean} pred @param {number} max
 * @returns {number} frames stepped, −1 if it never held
 */
function until(pred, max) {
  for (let i = 0; i <= max; i++) {
    if (pred()) return i;
    if (i < max) G().engine.step(1 / 60);
  }
  return -1;
}

/**
 * The fight's set-up: the hero at level 10 with five draughts (god mode unless `god` false), the
 * three companions joined (cleric, ice mage, greatshield).
 * @param {{ party?: boolean, god?: boolean, level?: number }} [o]
 */
export async function setup({ party = true, god = true, level = 10 } = {}) {
  await ready();
  const c = C();
  c.setPlayer({ level, potions: 5 });
  c.god(god);
  // (the companions do not fall either: the shots keep the party in view)
  c.allyGod(god);
  const joined = [];
  if (party) {
    for (const m of DRAGON_FIXTURE.party) {
      const r = await G().party.join(m.id, { cls: m.cls, preset: m.preset });
      joined.push(r ? m.id : `${m.id}: refused`);
    }
    step(30);
  }
  return { programs: programs(), atLoad: c.stats().programsAtLoad, allies: c.allies().length, joined, pools: SYS().particles.burstPools().length };
}

/**
 * The hero `d` u south of the dragon (aiming at it). Works on any level with Vorthrax (the
 * fixture, the campaign's lair): its home and arena.
 * @param {number} d
 */
function heroBefore(d) {
  // (the dragon back home first: the shots frame it the same way every time)
  const b = boss();
  C().place(b.uid, b.home.x, b.home.z);
  b.facing.x = 0;
  b.facing.z = 1;
  const maxZ = b.arena ? b.arena.rect.maxZ - 1.5 : Infinity;
  G().teleport(b.position.x, Math.min(b.position.z + d, maxZ));
  C().aim(b.position.x, b.position.z);
}

/** A row of the dragon's state for the reports. */
function bossRow() {
  const b = boss();
  const info = C().boss.info();
  return {
    state: b.state, t: b.fr, phase: b.phase, hp: Math.round(b.hp), move: info?.move ?? null, stage: info?.stage ?? null, lift: info?.lift,
    opacity: +b.sprite.opacity.toFixed(2), programs: programs(), drawCalls: C().stats().drawCalls, markers: SYS().markerCount,
  };
}

/**
 * The intro at frame `f` (the hero walks into the arena the first time), frozen for a screenshot.
 * @param {number} f
 */
export function introAt(f) {
  // (with its intro on appearing, the fixture's dragon starts it at load — and sleeps at frame 0
  // until the hero comes near: the hero walks into the arena)
  const b = boss();
  const P = G().game.player.position;
  if (b.state === 'dormant' || (b.state === 'intro' && b.arena && !b.arena.contains(P.x, P.z))) {
    const r = b.arena?.rect;
    if (r) G().teleport((r.minX + r.maxX) / 2, r.maxZ - 3.5);
    else G().teleport(DRAGON_FIXTURE.arenaInside.x, DRAGON_FIXTURE.arenaInside.z);
    until(() => boss().state === 'intro', 30);
  }
  until(() => boss().state !== 'intro' || boss().fr >= f, 400);
  return bossRow();
}

/**
 * Force `move` and stop `extra` frames into its `stage` ('windup' | 'active' | 'recover'; the
 * flight's 'up' | 'circle' | 'lane' | 'swoop' | 'stun'), the hero `d` u in front.
 * @param {string} move @param {string} stage @param {number} [extra] @param {number} [d]
 */
export function moveAt(move, stage, extra = 0, d = 6) {
  until(() => boss().state === 'engage', 900);
  heroBefore(d);
  C().boss.force(move);
  const air = ['up', 'circle', 'lane', 'swoop'];
  const pred = stage === 'stun' ? () => boss().state === 'stun'
    : air.includes(stage) ? () => boss().state === 'active' && C().boss.info()?.stage === stage
      : () => boss().state === stage && C().boss.info()?.move === move;
  const n = until(pred, 1500);
  step(extra);
  C().boss.force(null);
  for (const k of Object.keys(boss().ai.cd)) boss().ai.cd[k] = 0;
  return { ...bossRow(), reached: n >= 0, asked: `${move}/${stage}` };
}

/**
 * A still of Vorthrax for the look checks: at home, its AI frozen, showing pose `name` from `dir`
 * ('down': facing the camera; 'left' | 'right': side on — the hero then stands off its flank), the
 * hero `d` u away, the camera snapped onto the hero. The fight's bars stay (the shot is the game's).
 * `still(null)` thaws the AI.
 * @param {string|null} name @param {'down'|'left'|'right'} [dir] @param {number} [d]
 */
export function still(name, dir = 'down', d = 9) {
  const sys = SYS();
  if (name === null) {
    sys.freezeAI = false;
    return true;
  }
  const b = boss();
  until(() => b.state === 'engage', 900);
  sys.freezeAI = true;
  C().place(b.uid, b.home.x, b.home.z);
  const side = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
  b.facing.x = side;
  b.facing.z = side ? 0 : 1;
  const maxZ = b.arena ? b.arena.rect.maxZ - 1.5 : Infinity;
  G().teleport(b.position.x + (side ? -side * 2 : 0), Math.min(b.position.z + d, maxZ));
  C().aim(b.position.x, b.position.z);
  step(2);
  const c = b.sheet.cell(name, dir);
  b.sprite.setFrame(c.col, c.row);
  b.ai.col = c.col;
  b.ai.row = c.row;
  // the camera on a point just in front of the dragon, at the boss framing's distance (the whole
  // dragon and the hero in the shot)
  const rig = G().game.rig;
  rig.setTarget(null);
  rig.focusPoint.set(b.position.x, b.position.y + 3, b.position.z + 2);
  rig.distanceTarget = rig.distance = 34;
  step(2);
  return { name, dir, col: c.col, row: c.row, direction: b.sprite.direction, programs: programs() };
}

/** Let the dragon finish what it does and stand engaged again (≤ 20 s). */
export function settle() {
  const n = until(() => boss().state === 'engage', 1200);
  return { ...bossRow(), settled: n >= 0 };
}

/**
 * Drop the dragon's HP into phase `n`'s range and stop `extra` frames into its transition roar.
 * @param {number} n @param {number} [extra]
 */
export function phaseAt(n, extra = 40) {
  until(() => boss().state === 'engage', 900);
  const ph = boss().def.phases;
  C().setBossHp(ph[n - 2] - 0.02);
  until(() => boss().state === 'phase', 120);
  step(extra);
  return bossRow();
}

/**
 * The death, `seconds` after the killing blow (frozen for a screenshot).
 * @param {number} seconds
 */
export function deathAt(seconds) {
  const b = boss();
  if (b.alive) {
    until(() => boss().state === 'engage', 900);
    heroBefore(8);
    C().kill(b.uid);
  }
  // (by the death's own clock: a story's slow motion — the campaign's death scene — slows it)
  until(() => b.ai.dieT >= seconds - 1e-6 || b.sprite.opacity <= 0.001, 60 * 40);
  frameDeath();
  return { ...bossRow(), dieT: +b.ai.dieT.toFixed(2), alive: b.alive };
}

/**
 * The shots of the death framed as the boss fight framed them (combat's boss framing ends with
 * the kill and the rig goes back to the hero): the rig on a point between the hero and the
 * dragon, 34 u away, snapped; the UI hidden (the victory card would cover the dragon). Sandbox only.
 */
function frameDeath() {
  for (const el of document.querySelectorAll('.lu-root')) /** @type {HTMLElement} */ (el).style.display = 'none';
  const rig = G().game.rig;
  const b = boss();
  const P = G().game.player.position;
  const f = rig.focusPoint;
  rig.setTarget(null);
  f.set(P.x + (b.position.x - P.x) * 0.55, f.y, P.z + (b.position.z - P.z) * 0.55);
  rig.distanceTarget = rig.distance = 34;
  step(1);
}

/**
 * The sky dragon's shadow `ahead` u north of the hero, flying south over the party (one frame).
 * @param {number} ahead
 */
export function skyOver(ahead) {
  const d = sky();
  const P = G().game.player.position;
  d.x = P.x + 1;
  d.z = P.z - ahead;
  d.heading = Math.PI / 2;
  d._tx = P.x;
  d._tz = P.z + 40;
  step(1);
  return d.state();
}

/**
 * A fireball at (hero + dx, hero + dz), `frames` frames into its fall (frozen for a screenshot).
 * @param {number} dx @param {number} dz @param {number} frames
 */
export function fireballAt(dx, dz, frames) {
  const d = sky();
  const P = G().game.player.position;
  if (!d._balls.some((/** @type {any} */ b) => b.on)) d.fireAt(P.x + dx, P.z + dz);
  const live = d._balls.find((/** @type {any} */ b) => b.on);
  if (live) step(Math.max(0, Math.round(frames - live.t * 60)));
  return d.state();
}

/**
 * The sky dragon taken away, measured to the end of its fade: from near the camera's look point,
 * or (`far`) from 40 u away (it then starts out of view). The look point stays (the hero stands).
 * @param {any} d @param {boolean} far
 */
function escapeRun(d, far) {
  const F = G().game.rig.focusPoint;
  if (far) {
    d.x = F.x + 36;
    d.z = F.z + 18;
  } else {
    d.x = F.x - 8;
    d.z = F.z + 9;
  }
  d.applyPresence(false);
  const start = Math.hypot(d.x - F.x, d.z - F.z);
  let near = Infinity;
  let sweep = 0;
  let fadeAt = -1;
  let frames = 0;
  let px = d.x;
  let pz = d.z;
  let sum = 0;
  let n = 0;
  for (; frames < 20 * 60 && d.alpha > 0; frames++) {
    step(1);
    const v = Math.hypot(d.x - px, d.z - pz) * 60;
    px = d.x;
    pz = d.z;
    if (frames > 40) { sum += v; n++; }
    if (d._leg === 'sweep') sweep++;
    near = Math.min(near, Math.hypot(d.x - F.x, d.z - F.z));
    if (fadeAt < 0 && d._leg === 'away' && d.alpha < 0.999) fadeAt = frames;
  }
  return {
    start: +start.toFixed(2), near: +near.toFixed(2), sweepS: +(sweep / 60).toFixed(2), speed: +(sum / Math.max(1, n)).toFixed(2),
    fadeAt: +(fadeAt / 60).toFixed(2), goneS: +(frames / 60).toFixed(2), alpha: d.alpha,
  };
}

/**
 * The sky dragon taken away, `frames` frames into its flight off — from 6 u behind the hero, flying
 * north (its leave): from nearer, level with the look point or past it, the escape would put it
 * back 20 u behind the look point first (`tests.escape`).
 * @param {number} frames
 */
export function leaving(frames) {
  const d = sky();
  const P = G().game.player.position;
  d.applyPresence(true, true);
  d.x = P.x;
  d.z = P.z + 6;
  d.heading = -Math.PI / 2;
  d._tx = P.x;
  d._tz = P.z - 40;
  step(1);
  d.applyPresence(false);
  step(frames);
  return d.state();
}

/**
 * GPU and CPU cost while `move` runs (`postfx.enableTimings`; the loop runs in real time for
 * 2.5 s from `stage`, then stops again): the scene's draw calls, the GPU stage minima and the
 * smoothed values, the combat tick's 95th percentile.
 * @param {string} move @param {string} stage
 */
export async function perf(move, stage) {
  const row = moveAt(move, stage, 0, 7);
  const g = G();
  g.postfx.enableTimings(true);
  g.engine.start();
  let calls = 0;
  for (let i = 0; i < 25; i++) {
    await new Promise((r) => setTimeout(r, 100));
    calls = Math.max(calls, g.state().drawCalls);
  }
  const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
  /** @type {(o: Record<string, number>) => Record<string, number>} */
  const round = (o) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k, r2(v)]));
  const out = { move, at: row.state, drawCallsMax: calls, gpuMin: round(g.postfx.timingsMin), gpu: round(g.postfx.timings), tickMsP95: C().stats().tickMsP95, programs: programs() };
  g.engine.stop();
  return out;
}

/**
 * Which end of a dragon's shadow leads its flight: a fresh `DragonShadow` (the class the sky dragon
 * and Vorthrax fly with) set at the origin on flat ground for several headings, its silhouette
 * (frame 0) sampled through the draped grid's own uv at 5.5 u ahead of the centre and 5.5 u behind
 * it. The head ends ≈ 5.2 u ahead (nothing at 5.5 u), the tail's blade reaches 5.8 u behind: the
 * head leads when `ahead` is ≈ 0 and `behind` ≈ 1 for every heading.
 */
export function shadowHeads() {
  const S = /** @type {any} */ (sky().shadow.constructor);
  const sh = new S(/** @type {any} */ ({ add() {} }));
  const { data, width, height } = sh.texture.image;
  const pos = sh.geometry.getAttribute('position');
  const uv = sh.geometry.getAttribute('uv');
  const idx = sh.geometry.getIndex();
  /** The mask's alpha (frame 0) under the world point (x, z): barycentric uv in the triangle holding it. @type {(x: number, z: number) => number} */
  const alphaAt = (x, z) => {
    for (let t = 0; t < idx.count; t += 3) {
      const [a, b, c] = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)];
      const ax = pos.getX(a); const az = pos.getZ(a);
      const v0x = pos.getX(b) - ax; const v0z = pos.getZ(b) - az;
      const v1x = pos.getX(c) - ax; const v1z = pos.getZ(c) - az;
      const v2x = x - ax; const v2z = z - az;
      const den = v0x * v1z - v1x * v0z;
      const wb = (v2x * v1z - v1x * v2z) / den;
      const wc = (v0x * v2z - v2x * v0z) / den;
      if (wb < -1e-6 || wc < -1e-6 || wb + wc > 1 + 1e-6) continue;
      const wa = 1 - wb - wc;
      const u = wa * uv.getX(a) + wb * uv.getX(b) + wc * uv.getX(c);
      const v = wa * uv.getY(a) + wb * uv.getY(b) + wc * uv.getY(c);
      // frame 0 is the atlas's first quarter; the rows are the data's (flipY false: v 0 = row 0)
      const px = Math.min(width / 4 - 1, Math.floor(u * (width / 4)));
      const py = Math.min(height - 1, Math.floor(v * height));
      return data[(py * width + px) * 4 + 3] / 255;
    }
    return -1;
  };
  const rows = [];
  for (const h of [0, Math.PI / 2, 2.3, -2]) {
    sh.set(0, 0, h, 0, 1, 1, () => 0);
    const fx = Math.cos(h);
    const fz = Math.sin(h);
    const ahead = alphaAt(fx * 5.5, fz * 5.5);
    const behind = alphaAt(-fx * 5.5, -fz * 5.5);
    rows.push({ heading: +h.toFixed(2), ahead: +ahead.toFixed(2), behind: +behind.toFixed(2) });
  }
  sh.dispose();
  return { ok: rows.every((r) => r.ahead >= 0 && r.ahead < 0.15 && r.behind > 0.5), rows };
}

/** Put the hero (and the camera) at (x, z). @param {number} x @param {number} z */
export function heroAt(x, z) {
  G().teleport(x, z);
  step(20);
  return true;
}

export const tests = {
  /**
   * The sky dragon: it flies (≈ 9 u/s), its shadow shows; a fireball at the hero (god off) hurts
   * and knocks down, its marker is freed; a volley comes on its interval; taken away it flies off
   * and fades, back it returns; no burst pool or program is added.
   */
  sky() {
    const { failures, check } = checker('sky');
    const c = C();
    const d = sky();
    const pools0 = SYS().particles.burstPools().length;
    const prog0 = programs();
    check(!!d, 'a sky dragon');
    // (no volley of its own during the measured fireball)
    d._volleyT = 99;
    until(() => d.state().live === 0, 300);
    const s0 = d.state();
    step(60);
    const s1 = d.state();
    const moved = Math.hypot(s1.x - s0.x, s1.z - s0.z);
    check(moved > 6 && moved < 12, 'it flies ≈ 9 u/s', { moved });
    check(d.shadow.mesh.visible, 'its shadow shows');
    const heads = shadowHeads();
    check(heads.ok, "its shadow's head leads its flight, the tail trails", heads.rows);
    // a fireball at the hero (god off)
    c.god(false);
    c.setPlayer({ hp: 9999 });
    const P = G().game.player.position;
    const hp0 = c.state().player.hp;
    d.fireAt(P.x, P.z);
    const fall = until(() => d.state().live === 0, 240);
    const hp1 = c.state().player.hp;
    check(fall > 70 && fall < 100, 'it falls in ≈ 1.3 s', { fall });
    check(hp0 - hp1 >= 15 && hp0 - hp1 <= 45, 'the impact hurts a level-10 hero 15–45', { hp0, hp1 });
    const action = c.state().player.action;
    check(action === 'knockdown' || action === 'hitstun', 'the hero is knocked down', { action });
    c.god(true);
    step(5);
    check(SYS().markerCount === 0, 'its marker is freed', { markers: SYS().markerCount });
    // a volley on its interval (≤ 7 s)
    d._volleyT = d._nextInterval();
    const v0 = d.state().volleys;
    step(7 * 60 + 30);
    check(d.state().volleys >= v0 + 2, 'a volley of 2 within its interval', { v0, v: d.state().volleys });
    // the ambient step (a story scene holds the player): it flies on, its fireballs fall on the
    // houses — no marker, no strike
    // (the last volley landed first: its markers are an active step's)
    d._volleyT = 99;
    until(() => d.state().live === 0, 300);
    c.god(false);
    c.setPlayer({ hp: 9999 });
    const hpA = c.state().player.hp;
    const vA = d.state().volleys;
    d._volleyT = 0.5;
    // (its own markers: the fixture's Vorthrax may be marking its moves too)
    let markersA = 0;
    for (let i = 0; i < 4 * 60; i++) {
      SYS().update(1 / 60, false, true);
      markersA = Math.max(markersA, d._balls.filter((/** @type {any} */ b) => b.marker >= 0).length);
    }
    check(d.state().volleys > vA, 'it throws in the ambient step', { vA, v: d.state().volleys });
    check(markersA === 0 && c.state().player.hp === hpA, 'harmless there: no marker, no damage', { markersA, hp: c.state().player.hp, hpA });
    c.god(true);
    until(() => d.state().live === 0, 200);
    // taken away: the escape — over the camera's look first at ≈ 12 u/s, then off, dark a while
    // more, the fade long — from near the look and from far away (it comes in from out of view)
    const esc = escapeRun(d, false);
    check(esc.speed > 11 && esc.speed < 13, 'it escapes at ≈ 12 u/s', esc);
    check(esc.near < 6, 'it sweeps over what the camera looks at first', esc);
    check(esc.fadeAt - esc.sweepS >= 2.4 && esc.goneS - esc.fadeAt >= 4.8, 'its shadow stays dark 2.5 s after the sweep, then fades over 5 s', esc);
    d.applyPresence(true, true);
    step(30);
    const escFar = escapeRun(d, true);
    check(escFar.start > 18 && escFar.start < 22 && escFar.near < 6, 'from far away it comes in from out of view over the look point', escFar);
    const gone = d.state();
    check(!gone.present && gone.alpha === 0 && !d.shadow.mesh.visible, 'taken away, it flies off and fades', gone);
    const vGone = gone.volleys;
    step(8 * 60);
    check(d.state().volleys === vGone, 'no volley while away', d.state());
    d.applyPresence(true);
    step(150);
    check(d.state().present && d.state().alpha === 1, 'back again', d.state());
    // taken away as a boss comes down (its intro on appearing pending): it dives at the landing
    // point and fades there (the campaign's `dragon-descends`)
    const b = boss();
    const pend = SYS()._introPending;
    pend.push(b);
    d.applyPresence(false);
    pend.splice(pend.indexOf(b), 1);
    const dive0 = d.state();
    let near = Infinity;
    let frames = 0;
    for (; frames < 6 * 60 && d.state().alpha > 0; frames++) {
      step(1);
      near = Math.min(near, Math.hypot(d.x - b.home.x, d.z - b.home.z));
    }
    const dive = { diving: dive0.diving, near: +near.toFixed(2), frames, gone: d.state() };
    check(dive0.diving && near < 7 && frames < 4 * 60, 'taken away as the boss comes down, it dives at the landing point', dive);
    d.applyPresence(true);
    step(150);
    check(SYS().particles.burstPools().length === pools0, 'no burst pool added', { pools0, pools: SYS().particles.burstPools().length });
    check(programs() === prog0, 'no program added', { prog0, programs: programs() });
    return { failures, s0, s1, moved: +moved.toFixed(2), fall, damage: hp0 - hp1, action, esc, escFar, gone, dive, programs: programs(), pools: pools0 };
  },

  /**
   * The escape over the shot from wherever the dragon is when the story takes it away (its leave
   * north, the look point the camera's, the hero standing): level with the look point or past it
   * along its leave — or less than 5 u behind it — it is put back 20 u behind the look point (at
   * most 3 u to a side, dark at once) and sweeps over it, then flies off north, in the view window
   * of sandbox/dragon.escape.json (|dx| < 14, −24 < dz < 11) for ≥ 2 s with the look point
   * standing; farther behind it starts where it is. (Before: only one farther than 30 u was moved;
   * from the north-west it flew off north, never over the shot — the victory's escape out of view.)
   */
  escape() {
    const { failures, check } = checker('escape');
    const d = sky();
    const F = G().game.rig.focusPoint;
    d._volleyT = 99;
    /** @type {any[]} */
    const rows = [];
    for (const [name, dx, dz, moved] of /** @type {[string, number, number, boolean][]} */ ([
      ['north-west, past the look point', -10, -8, true],
      ['level with it, east', 12, 0, true],
      ['4 u behind it', 2, 4, true],
      ['8 u behind it', -3, 8, false],
    ])) {
      d.applyPresence(true, true);
      step(2);
      d.x = F.x + dx;
      d.z = F.z + dz;
      d.applyPresence(false);
      const s0 = { x: +(d.x - F.x).toFixed(2), z: +(d.z - F.z).toFixed(2), alpha: d.alpha, leg: d._leg };
      let near = Infinity;
      let inView = 0;
      let frames = 0;
      for (; frames < 14 * 60 && d.alpha > 0; frames++) {
        step(1);
        const ex = d.x - F.x;
        const ez = d.z - F.z;
        near = Math.min(near, Math.hypot(ex, ez));
        if (d.alpha > 0 && Math.abs(ex) < 14 && ez > -24 && ez < 11) inView++;
      }
      const row = { name, s0, near: +near.toFixed(2), inViewS: +(inView / 60).toFixed(2), goneS: +(frames / 60).toFixed(2), end: d.state() };
      rows.push(row);
      if (moved) check(s0.z > 16.9 && s0.z < 20.1 && Math.abs(s0.x) <= 3.01 && s0.alpha === 1, `${name}: put back 20 u behind the look point, dark`, row);
      else check(Math.abs(s0.x - dx) < 1e-6 && Math.abs(s0.z - dz) < 1e-6, `${name}: starts where it is`, row);
      check(near < 6, `${name}: it sweeps over the look point`, row);
      check(row.inViewS >= 2, `${name}: in the view window ≥ 2 s`, row);
      check(!row.end.present && row.end.alpha === 0 && row.end.z < F.z - 24, `${name}: then off north, faded`, row);
    }
    d.applyPresence(true, true);
    step(30);
    return { failures, rows };
  },

  /**
   * The sky dragon's fixes (the review's M1, minor 6, play #3), outside the boss fight:
   * - each fireball of a volley keeps its own circle on its own target (one marker spec per ball);
   * - a fireball that got no marker slot hurts all the same (armed apart from the circle);
   * - outside a fight its volleys are a spectacle: harmless (no circle, no strike), in the camera's
   *   view, at least 5.5 u from the hero and every companion; in a fight they are armed again.
   */
  skyFix() {
    const { failures, check } = checker('skyFix');
    const c = C();
    const d = sky();
    const sys = SYS();
    const P = G().game.player.position;
    d._volleyT = 99;
    until(() => d.state().live === 0, 300);
    c.god(true);
    // M1: three armed fireballs 0.22 s apart at three points
    const pts = [[P.x + 3, P.z], [P.x - 3, P.z + 1], [P.x, P.z - 4]];
    pts.forEach(([x, z], k) => d._launch(x, z, false, -k * 0.22));
    let drift = 0;
    let circles = 0;
    for (let f = 0; f < 140; f++) {
      step(1);
      let n = 0;
      for (const b of d._balls) {
        if (!b.on || b.marker < 0) continue;
        const slot = sys._markerSlot(b.marker);
        if (!slot) continue;
        n++;
        drift = Math.max(drift, Math.hypot(slot.spec.x - b.tx, slot.spec.z - b.tz));
      }
      circles = Math.max(circles, n);
    }
    check(circles === 3 && drift < 1e-6, 'each fireball of a volley keeps its own circle', { circles, drift });
    until(() => d.state().live === 0, 200);
    // minor 6: every marker slot taken — the fireball shows no circle and hurts all the same
    const held = [];
    for (let i = 0; i < 256; i++) {
      const h = sys.marker({ shape: 'circle', x: 0, z: 0, r: 0.1, alpha: 0 });
      if (h < 0) break;
      held.push(h);
    }
    c.god(false);
    c.setPlayer({ hp: 9999 });
    const hpM = c.state().player.hp;
    d.fireAt(P.x, P.z);
    const ball = d._balls.find((/** @type {any} */ b) => b.on);
    step(20);
    const noCircle = !!ball && ball.marker < 0 && ball.armed;
    until(() => d.state().live === 0, 200);
    const hurt = hpM - c.state().player.hp;
    for (const h of held) sys.freeMarker(h);
    c.god(true);
    step(90);
    check(held.length > 0 && noCircle && hurt > 0, 'a fireball without a marker slot hurts all the same', { held: held.length, noCircle, hurt });
    // play #3: outside a fight, a spectacle
    sys.setEngaged(false);
    c.god(false);
    c.setPlayer({ hp: 9999 });
    const hpS = c.state().player.hp;
    const F = G().game.rig.focusPoint;
    const yaw = G().game.rig.yaw;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    let thrown = 0;
    let armed = 0;
    let markers = 0;
    let clear = Infinity;
    let view = 0;
    for (let k = 0; k < 24; k++) {
      const before = new Set(d._balls.filter((/** @type {any} */ b) => b.on));
      d._throwVolley(false);
      for (const b of d._balls) {
        if (!b.on || before.has(b)) continue;
        thrown++;
        if (b.armed) armed++;
        const dx = b.tx - F.x;
        const dz = b.tz - F.z;
        const along = dx * fx + dz * fz;
        if (along >= -4.01 && along <= 18.01 && Math.abs(dx * -fz + dz * fx) <= 12.01) view++;
        clear = Math.min(clear, Math.hypot(b.tx - P.x, b.tz - P.z));
        for (const a of sys.allies) clear = Math.min(clear, Math.hypot(b.tx - a.position.x, b.tz - a.position.z));
      }
      for (let f = 0; f < 120 && d.state().live > 0; f++) {
        step(1);
        markers = Math.max(markers, d._balls.filter((/** @type {any} */ b) => b.marker >= 0).length);
      }
    }
    const lost = hpS - c.state().player.hp;
    check(thrown >= 36 && armed === 0 && markers === 0 && lost === 0, 'outside a fight its volleys hurt no one and show no circle', { thrown, armed, markers, lost });
    check(clear >= 5.5 && view === thrown, 'they fall in view, clear of the party', { clear: +clear.toFixed(2), view, thrown });
    // in a fight: armed again
    sys.setEngaged(true);
    const before = new Set(d._balls.filter((/** @type {any} */ b) => b.on));
    d._throwVolley(false);
    const fresh = d._balls.filter((/** @type {any} */ b) => b.on && !before.has(b));
    check(fresh.length === d.volley && fresh.every((/** @type {any} */ b) => b.armed), 'in a fight its volleys are armed', { n: fresh.length, armed: fresh.map((/** @type {any} */ b) => b.armed) });
    c.god(true);
    until(() => d.state().live === 0, 300);
    sys.setEngaged(false);
    return { failures, circles, drift, held: held.length, hurt, thrown, armed, markers, lost, clear: +clear.toFixed(2), view };
  },

  /**
   * The boss whose descent starts with the hero outside its arena (the review's minor 7): it comes
   * to the edge and lobs fire within its reach; out of reach for 10 s it climbs back to its dormant
   * state; the hero walking in brings it down again (arena closed). Minor 8: killed in the air,
   * its ground shadow goes with it.
   */
  outside() {
    const { failures, check } = checker('outside');
    const c = C();
    const b = boss();
    const F = DRAGON_FIXTURE;
    const sys = SYS();
    // the hero just outside the gate: the descent plays (the fixture's intro on appearing)
    G().teleport(32.5, F.arena.maxZ + 5);
    const toEngage = until(() => b.state === 'engage', 900);
    check(toEngage >= 0 && !b.arena.active, 'the descent ends with the arena open', { state: b.state, active: b.arena.active });
    c.god(false);
    c.setPlayer({ hp: 9999 });
    const hp0 = c.state().player.hp;
    let hazards = 0;
    const z0 = b.position.z;
    for (let f = 0; f < 6 * 60; f++) {
      step(1);
      hazards = Math.max(hazards, c.boss.info()?.hazards ?? 0);
    }
    const lost = hp0 - c.state().player.hp;
    c.god(true);
    check(hazards >= 3 && b.position.z > z0 + 4, 'it comes to the edge and lobs fire at the hero outside', { hazards, lost, z0, z: +b.position.z.toFixed(2) });
    // the hero out of its reach: it gives up and climbs back into the sky
    G().teleport(32.5, F.arena.maxZ + 26);
    const up = until(() => b.state === 'dormant', 15 * 60);
    const fight = !!sys._bossFight;
    check(up > 0 && up <= 12 * 60 && b.sprite.opacity === 0, 'out of its reach for 10 s it climbs back to the sky', { up: +(up / 60).toFixed(2), opacity: b.sprite.opacity, fight });
    // core's _closeCheck: a pending arena whose boss is dormant again ends the fight by itself
    const calm = until(() => !sys.engaged, 8 * 60);
    check(!fight && !sys._bossFight && !sys._closePending && calm >= 0, 'the fight ends by itself and the level calms down', { fight, calm });
    // the hero walks in: it comes down again, the arena closes
    G().teleport(F.arenaInside.x, F.arenaInside.z);
    const again = until(() => b.state === 'engage', 600);
    check(again > 0 && b.arena.active, 'walking in brings it down again, the arena closed', { again, active: b.arena.active });
    // minor 8: killed in the air, its shadow goes with it
    const air = moveAt('flight', 'circle', 60, 7);
    const shadow = b.sprite.getObjectByName('DragonShadow') ?? null;
    const before = shadow ? shadow.visible : null;
    c.kill(b.uid);
    step(3);
    const after = shadow ? shadow.visible : null;
    check(before === true && after === false, 'killed in the air, its ground shadow goes with it', { stage: air.stage, before, after });
    return { failures, hazards, lost, up: +(up / 60).toFixed(2), fightAfterGiveUp: fight, calm, again, air: air.stage, before, after };
  },

  /**
   * After a full fight (the scripts' intro, moves, phases, flight and death): the program count
   * equals the load's, no burst pool was added (the dragon's presets share the warm-up's).
   * @param {number} [pools0] the pool count at set-up
   */
  programs(pools0) {
    const { failures, check } = checker('programs');
    const st = C().stats();
    check(st.programs === st.programsAtLoad, 'programs after the fight = at load', st);
    if (pools0 !== undefined) check(SYS().particles.burstPools().length === pools0, 'no burst pool added', { pools0, pools: SYS().particles.burstPools().length });
    return { failures, programs: st.programs, atLoad: st.programsAtLoad, drawCalls: st.drawCalls, pools: SYS().particles.burstPools().length };
  },

  /**
   * The party's damage on the ground (a balance probe): the hero (god mode) walks in and swings,
   * casting each skill when it is ready; the companions (immortal) on their presets; `seconds` of
   * fixed-step play. Returns the dragon's HP lost, the seconds it spent in the air and the DPS on
   * the ground.
   * @param {number} [seconds]
   */
  balance(seconds = 60) {
    const c = C();
    const b = boss();
    c.allyGod(true);
    until(() => boss().state === 'engage', 900);
    const hp0 = b.hp;
    let air = 0;
    let frames = 0;
    const N = Math.round(seconds * 60);
    /** @type {string[]} the moves and states it went through */
    const log = [];
    let last = '';
    for (; frames < N && b.alive; frames++) {
      const now = b.ai.move ?? b.state;
      if (now !== last) {
        if (now !== 'engage') log.push(`${(frames / 60).toFixed(1)}:${now}`);
        last = now;
      }
      const P = G().game.player.position;
      const dx = b.position.x - P.x;
      const dz = b.position.z - P.z;
      const d = Math.hypot(dx, dz);
      if (b.ai.move === 'flight' && b.state === 'active' && b.ai.stage !== 'swoop') air++;
      c.aim(b.position.x, b.position.z);
      if (d > 3.6) c.move(dx / d, dz / d);
      else {
        c.move(0, 0);
        if (frames % 9 === 0) c.press('attack');
      }
      if (frames % 30 === 0) { c.press('skill1'); c.press('skill2'); c.press('skill3'); }
      if (c.state().player.hp < 100) c.setPlayer({ hp: 9999 });
      G().engine.step(1 / 60);
    }
    c.move(null);
    c.aim(null);
    const lost = hp0 - b.hp;
    const ground = Math.max(1, frames - air) / 60;
    return {
      seconds: frames / 60, lost: Math.round(lost), air: +(air / 60).toFixed(1), dpsGround: +(lost / ground).toFixed(1), phase: b.phase,
      hp: Math.round(b.hp), hpMax: b.hpMax, allies: c.allies().map((/** @type {any} */ a) => a.cls), log: log.join(' '),
    };
  },
};
