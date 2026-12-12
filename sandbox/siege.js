/**
 * Sandbox: the siege package of Vanquish the Evil Dragon (docs/contracts/DRAGON_CAMPAIGN.md §6.3,
 * docs/design/SIEGE_AND_FESTIVAL.md) — a test village built in the page with the LevelFormat
 * helpers, saved to browser storage and played in the real game (`game.html?level=local:<slot>`,
 * like sandbox/game_levels.js), and the festival sheets.
 *
 * Cases (`?case=<name>`, or the buttons; `window.__siege.runCase(name)`, `levelOf(name)`):
 *   burning   noon: twelve houses of every arid wall and roof, flat and gabled, intact, damaged
 *             (ruin 1), gutted (ruin 2), burning at every strength; twenty fires of every kind;
 *             every debris kind; a dozen villagers in a panic (the level has a story — one event
 *             that never fires — so their barks show); no enemies (a peaceful level)
 *   siege     `burning` with three goblin packs at the houses: a combat level, the villagers flee
 *   festival  night: the same village, its fires out (embers and wisps), garlands of pennants and
 *             lanterns over the square, a bonfire, braziers, villagers dancing and cheering
 *   intact    noon: the same houses undamaged (the wall and roof textures, flat roofs, balconies)
 *   big       `burning` on an 80 × 72 map (the big-level batching path)
 * `&to=editor` opens the case's slot in the level editor instead (`editor.html?local=<slot>`).
 * `?mode=sheets` (&z=N): the festival sheets of every villager preset beside their plain sheets,
 * the plain columns compared byte for byte (`window.__siege.sheets` → { ok, presets, ms }).
 *
 * Scripted checks: sandbox/siege.burning.json, siege.festival.json, siege.panic.json,
 * siege.sheets.json, siege.combos.json, siege.editor.json (TESTING_AND_VERIFICATION.md rows; queries in their
 * first step).
 */
import { createEmptyLevel, addObject, setTile, setHeightLevel } from '../src/engine/level/LevelFormat.js';
import { saveLocalLevel } from '../src/engine/level/LevelStorage.js';
import { createCharacterSheet, CHARACTER_PRESETS } from '../src/engine/pixel/CharacterSprites.js';
import { createFestivalSheet, FESTIVAL_POSE_NAMES } from '../src/engine/pixel/FestivalPoses.js';

/** @import { Level } from '../src/engine/level/types.js' */

/** The test village's arid ground (custom legend characters, as the campaign's generator does). */
const LEGEND = {
  A: { top: 'arid_dirt', side: 'arid_dirt_side', walkable: true },
  P: { top: 'flagstone', side: 'sandstone_cliff', walkable: true },
  S: { top: 'scorched', side: 'arid_dirt_side', walkable: true },
  R: { top: 'red_sand', side: 'arid_dirt_side', walkable: true },
  K: { top: 'sandstone', side: 'sandstone_cliff', walkable: false },
  N: { top: 'flagstone', side: 'sandstone_cliff', riser: 'sandstone_cliff', stairs: 'N', walkable: true },
};

/**
 * The twelve houses: [x, z, rotation, opts, damage { ruin, burning }]. Rotation 0: the door faces
 * the camera (+z).
 * @type {[number, number, number, object, { ruin?: number, burning?: number }][]}
 */
const HOUSES = [
  [12, 9.5, 0, { width: 5, depth: 3.5, wall: 'adobe', roof: 'roof_terracotta', seed: 3 }, { ruin: 1, burning: 0.8 }],
  [21.5, 9.5, 0, { width: 5, depth: 4, stories: 2, wall: 'whitewash', flatRoof: true, seed: 7 }, { burning: 0.6 }],
  [34.5, 9.5, 0, { width: 5.5, depth: 4, stories: 2, wall: 'sandstone_brick', roof: 'roof_terracotta', seed: 11 }, { ruin: 2, burning: 1 }],
  [44, 9.5, 0, { width: 4.5, depth: 3.5, wall: 'adobe', flatRoof: true, seed: 5 }, { ruin: 1, burning: 0.4 }],
  [12.5, 21, Math.PI / 2, { width: 4.5, depth: 3.5, wall: 'whitewash', roof: 'roof_terracotta', seed: 13 }, { burning: 0.5 }],
  [12.5, 29.5, Math.PI / 2, { width: 4, depth: 3.5, wall: 'adobe', flatRoof: true, seed: 17 }, { ruin: 2, burning: 0.7 }],
  [43.5, 21, -Math.PI / 2, { width: 4.5, depth: 3.5, wall: 'charred_wall', roof: 'roof_charred', seed: 19 }, { ruin: 1, burning: 0.3 }],
  [43.5, 29.5, -Math.PI / 2, { width: 5, depth: 4, stories: 2, wall: 'sandstone_brick', flatRoof: true, seed: 23 }, {}],
  [18, 37.5, Math.PI, { width: 5, depth: 3.5, wall: 'adobe', roof: 'roof_terracotta', seed: 29 }, { ruin: 2, burning: 0.9 }],
  [37.5, 37.5, Math.PI, { width: 5, depth: 3.5, wall: 'whitewash', flatRoof: true, seed: 31 }, { burning: 1 }],
  [8.5, 41, 0, { width: 4, depth: 3, wall: 'adobe', roof: 'roof_terracotta', gableFront: true, seed: 37 }, {}],
  [47.5, 41, 0, { width: 4, depth: 3.5, wall: 'charred_wall', flatRoof: true, seed: 41 }, { ruin: 1 }],
];

/**
 * [x, z, kind, size] — the burning village's fires.
 * @type {[number, number, string, number][]}
 */
const FIRES = [
  [16.5, 14.5, 'blaze', 1.6], [26, 14.2, 'blaze', 1.2], [39.5, 14.5, 'blaze', 2], [31, 15, 'embers', 1.4],
  [17.5, 18.5, 'blaze', 1.3], [17, 26, 'embers', 1.6], [39, 17.5, 'blaze', 1.1], [38.5, 26, 'blaze', 1.7],
  [22, 33, 'blaze', 1.4], [33.5, 33, 'embers', 1.2], [14, 34, 'blaze', 1.1], [42, 34.5, 'blaze', 1.5],
  [20.5, 23, 'brazier', 1], [35.5, 23, 'brazier', 1], [20.5, 29, 'brazier', 1], [35.5, 29, 'brazier', 1],
  [6, 33, 'embers', 1.1], [50, 33, 'blaze', 1.3], [28, 40, 'embers', 1], [9, 15, 'blaze', 1.5],
];

/**
 * [x, z, kind, size, rotation, charred]
 * @type {[number, number, string, number, number, boolean][]}
 */
const DEBRIS = [
  [24.5, 26.5, 'cart', 1, 0.5, true], [31.5, 20.5, 'timbers', 1, 1.2, true], [16, 15.5, 'rubble', 1.2, 0, true],
  [40.5, 15.5, 'rubble', 1, 0, false], [39.5, 33.5, 'wall', 1, 0.2, true], [32.5, 26.5, 'tent', 1, -0.4, false],
  [28, 6.5, 'barricade', 1, 0, false], [5.5, 24.5, 'bones', 0.9, 0.6, false], [23, 35, 'timbers', 0.8, 2.1, true],
  [46.5, 25, 'rubble', 0.9, 0, true],
];

/**
 * [x, z, preset, behaviour, wander]
 * @type {[number, number, string, string, number][]}
 */
const PANIC = [
  [24, 21, 'villager', 'panic', 5], [30, 23, 'farmer', 'panic', 5], [27, 27, 'innkeeper', 'panic', 5],
  [22, 26, 'child', 'panic', 4], [33, 21, 'merchant', 'panic', 5], [29, 19, 'villager', 'panic', 6],
  [26, 33, 'farmer', 'panic', 5], [32, 31, 'villager', 'panic', 4], [20, 18, 'elder', 'cower', 1],
  [36, 26, 'innkeeper', 'cower', 1], [24, 16, 'child', 'panic', 3], [31, 36, 'villager', 'panic', 4],
];

/**
 * [x, z, preset, behaviour] — the festival crowd.
 * @type {[number, number, string, string][]}
 */
const PARTY = [
  [25, 22, 'dancer', 'dance'], [31, 22, 'villager', 'dance'], [25.5, 28, 'farmer', 'dance'], [30.5, 28.5, 'innkeeper', 'dance'],
  [23, 25, 'child', 'cheer'], [33, 25.5, 'merchant', 'cheer'], [28, 30.5, 'elder', 'cheer'], [28, 20, 'villager', 'cheer'],
  [21.5, 21, 'bard', 'perform'], [34.5, 30, 'farmer', 'dance'],
];

/**
 * The test village (56 × 48; `big`: 80 × 72 with the village in its middle).
 * @param {'burning'|'siege'|'festival'|'intact'|'big'} variant
 * @returns {Level}
 */
export function siegeLevel(variant) {
  const big = variant === 'big';
  const W = big ? 80 : 56;
  const D = big ? 72 : 48;
  const ox = big ? 12 : 0;
  const oz = big ? 12 : 0;
  const L = createEmptyLevel({ name: `Siege Test (${variant})`, width: W, depth: D, fill: 'A', level: 2, border: 2 });
  Object.assign(L.legend, LEGEND);
  const festival = variant === 'festival';
  const intact = variant === 'intact';
  L.environment = { ...L.environment, timeOfDay: festival ? 21 : 12, clock: false, climate: 'arid', music: false };
  const fill = (i0, j0, i1, j1, ch, lvl) => {
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      if (ch) setTile(L, i + ox, j + oz, ch);
      if (lvl != null) setHeightLevel(L, i + ox, j + oz, lvl);
    }
  };
  // the north terrace (one level up), its steps, the square, the roads, scorched patches
  fill(2, 2, 54, 15, null, 3);
  fill(26, 14, 30, 15, 'N', 3);
  fill(19, 17, 38, 32, 'P');
  fill(26, 2, 30, 14, 'P');
  fill(26, 32, 30, 46, 'R');
  if (!intact) {
    fill(14, 12, 19, 16, 'S');
    fill(37, 13, 42, 17, 'S');
    fill(15, 33, 21, 36, 'S');
  }
  L.spawn = { x: 28 + ox, z: 44 + oz, facing: 'up' };
  for (const [x, z, rot, opts, dmg] of HOUSES) {
    const o = { ...opts };
    if (!intact) {
      if (dmg.ruin) o.ruin = dmg.ruin;
      if (dmg.burning && !festival) o.burning = dmg.burning;
    }
    addObject(L, 'house', x + ox, z + oz, { rotation: rot, opts: o });
  }
  if (!intact) {
    for (const [x, z, kind, size, rot, charred] of DEBRIS) {
      addObject(L, 'debris', x + ox, z + oz, { rotation: rot, opts: { kind, size, charred, seed: Math.round(x * 7 + z) } });
    }
  }
  if (festival) {
    addObject(L, 'fire', 28 + ox, 25 + oz, { opts: { kind: 'bonfire', size: 1.6, seed: 4 } });
    for (const [x, z] of [[20.5, 23], [35.5, 23], [20.5, 29], [35.5, 29]]) addObject(L, 'fire', x + ox, z + oz, { opts: { kind: 'brazier', size: 1, seed: x } });
    for (const [x, z] of [[16.5, 14.5], [39.5, 14.5], [14, 34], [42, 34.5], [31, 15]]) addObject(L, 'fire', x + ox, z + oz, { opts: { kind: 'embers', size: 1.1, light: false, seed: z } });
    /** @type {[number, number, number, number, string][]} */
    const G = [[19, 17.5, 37, 17.5, 'both'], [19, 31.5, 37, 31.5, 'both'], [19.5, 17.5, 19.5, 31.5, 'pennants'], [36.5, 17.5, 36.5, 31.5, 'pennants'], [26, 16, 30, 4, 'lanterns']];
    for (const [x0, z0, x1, z1, kind] of G) {
      addObject(L, 'garland', (x0 + x1) / 2 + ox, (z0 + z1) / 2 + oz, { x0: x0 + ox, z0: z0 + oz, x1: x1 + ox, z1: z1 + oz, opts: { kind, sag: 0.6, seed: Math.round(x0 + z0) } });
    }
    for (const [x, z, preset, behaviour] of PARTY) {
      addObject(L, 'npc', x + ox, z + oz, { name: '', preset, behaviour, wander: 1.5, dialogue: ['What a night!'] });
    }
  } else if (!intact) {
    for (const [x, z, kind, size] of FIRES) addObject(L, 'fire', x + ox, z + oz, { opts: { kind, size, seed: Math.round(x * 3 + z) } });
    for (const [x, z, preset, behaviour, wander] of PANIC) {
      addObject(L, 'npc', x + ox, z + oz, { name: '', preset, behaviour, wander, speed: 1, dialogue: ['Help!'] });
    }
  }
  if (variant === 'siege') {
    for (const [x, z] of [[17, 22], [38, 21], [25, 13]]) addObject(L, 'enemy', x + ox, z + oz, { kind: 'goblin', count: 3, radius: 2, level: 2 });
  }
  // a story (one event that never fires): the story runtime and its emotes, so the barks show
  addObject(L, 'event', 4 + ox, 44 + oz, { minX: 3 + ox, maxX: 5 + ox, minZ: 43 + oz, maxZ: 45 + oz, on: 'change', if: 'never-set', run: ['set siege-dummy'] });
  return L;
}

/**
 * The art gallery (`gallery`, noon; `gallery-night`): the twelve houses in two rows facing the
 * camera, 4 u apart, every fire and debris kind in a row in front — for close-up review.
 * @param {boolean} night
 * @returns {Level}
 */
export function galleryLevel(night) {
  const L = createEmptyLevel({ name: `Siege Gallery${night ? ' (night)' : ''}`, width: 64, depth: 44, fill: 'A', level: 2, border: 2 });
  Object.assign(L.legend, LEGEND);
  L.environment = { ...L.environment, timeOfDay: night ? 21 : 12, clock: false, climate: 'arid', music: false };
  for (let j = 30; j < 36; j++) for (let i = 2; i < 62; i++) setTile(L, i, j, 'P');
  L.spawn = { x: 32, z: 33, facing: 'up' };
  HOUSES.forEach(([, , , opts, dmg], k) => {
    const row = k < 6 ? 0 : 1;
    const x = 6 + (k % 6) * 10 + (row ? 2 : 0);
    const z = row ? 24 : 8;
    const o = { ...opts, gableFront: false };
    if (dmg.ruin) o.ruin = dmg.ruin;
    if (dmg.burning) o.burning = dmg.burning;
    addObject(L, 'house', x, z, { rotation: 0, opts: o });
  });
  /** @type {[string, string, number][]} */
  const kinds = [['fire', 'blaze', 1.5], ['fire', 'bonfire', 1.5], ['fire', 'brazier', 1], ['fire', 'embers', 1.4], ['debris', 'rubble', 1], ['debris', 'cart', 1], ['debris', 'timbers', 1], ['debris', 'wall', 1], ['debris', 'tent', 1], ['debris', 'barricade', 1], ['debris', 'bones', 0.8]];
  kinds.forEach(([type, kind, size], k) => {
    const x = 5 + k * 5.2;
    if (type === 'fire') addObject(L, 'fire', x, 38, { opts: { kind, size, seed: k } });
    else addObject(L, 'debris', x, 38, { rotation: 0, opts: { kind, size, charred: k % 2 === 0, seed: k } });
  });
  addObject(L, 'garland', 32, 29, { x0: 4, z0: 29, x1: 60, z1: 29, opts: { kind: 'both', sag: 0.8, seed: 3 } });
  addObject(L, 'event', 3, 41, { minX: 2.5, maxX: 3.5, minZ: 40.5, maxZ: 41.5, on: 'change', if: 'never-set', run: ['set siege-dummy'] });
  return L;
}

/** The cases (see the header). */
export const CASES = /** @type {const} */ (['burning', 'siege', 'festival', 'intact', 'big', 'gallery', 'gallery-night']);

/**
 * Save a case's level to its browser slot and open it in the game (or, `to: 'editor'`, in the
 * level editor: `editor.html?local=<slot>`).
 * @param {string} name
 * @param {{ autostart?: boolean, extra?: string, to?: string }} [opts] extra: more query (`&fixedstep=1` …)
 */
export function runCase(name, { autostart = true, extra = '', to = 'game' } = {}) {
  if (!CASES.includes(/** @type {any} */ (name))) throw new Error(`unknown case "${name}"`);
  const level = name.startsWith('gallery') ? galleryLevel(name === 'gallery-night') : siegeLevel(/** @type {any} */ (name));
  const slot = saveLocalLevel(`siege-${name}`, level);
  if (to === 'editor') {
    window.location.href = new URL(`../editor.html?local=${encodeURIComponent(slot)}`, window.location.href).href;
    return slot;
  }
  const q = `level=local:${encodeURIComponent(slot)}${autostart ? '&autostart=1' : ''}${extra}`;
  window.location.href = new URL(`../game.html?${q}`, window.location.href).href;
  return slot;
}

/**
 * The festival sheets of every preset beside their plain sheets: their first six columns compared
 * byte for byte with the plain sheet (both painted to canvases the same way).
 * @param {HTMLElement} root
 * @param {number} z zoom
 */
function showSheets(root, z) {
  const t0 = performance.now();
  const out = { ok: true, presets: /** @type {Record<string, { same: boolean, w: number, h: number }>} */ ({}), ms: 0, poses: FESTIVAL_POSE_NAMES };
  for (const name of Object.keys(CHARACTER_PRESETS)) {
    const plain = createCharacterSheet(name);
    const fest = createFestivalSheet(name);
    const a = plain.canvas.getContext('2d').getImageData(0, 0, plain.canvas.width, plain.canvas.height).data;
    const bctx = fest.canvas.getContext('2d');
    const bdat = bctx.getImageData(0, 0, plain.canvas.width, plain.canvas.height).data;
    let same = a.length === bdat.length;
    for (let i = 0; same && i < a.length; i++) if (a[i] !== bdat[i]) same = false;
    out.presets[name] = { same, w: fest.canvas.width, h: fest.canvas.height };
    if (!same) out.ok = false;
    const row = document.createElement('div');
    row.className = 'row';
    const label = document.createElement('div');
    label.className = 'label';
    label.textContent = `${name} ${same ? '' : '(plain columns differ!)'}`;
    const cv = document.createElement('canvas');
    cv.width = fest.canvas.width * z;
    cv.height = fest.canvas.height * z;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(fest.canvas, 0, 0, cv.width, cv.height);
    row.append(label, cv);
    root.append(row);
    plain.dispose();
    fest.dispose();
  }
  out.ms = Math.round(performance.now() - t0);
  return out;
}

const params = new URLSearchParams(window.location.search);
const list = document.getElementById('cases');
/** `window.__siege`: the cases, the level builder and (sheets mode) the comparison. */
const api = { CASES, runCase, levelOf: siegeLevel, sheets: null };
// @ts-expect-error a sandbox page's own hook (not a game global)
window.__siege = api;
if (params.get('mode') === 'sheets') {
  document.body.classList.add('sheets');
  const root = document.getElementById('sheets');
  api.sheets = showSheets(root, Number(params.get('z') || 3));
} else if (params.get('case')) {
  runCase(params.get('case'), { autostart: params.get('autostart') !== '0', extra: params.get('extra') ?? '', to: params.get('to') ?? 'game' });
} else if (list) {
  for (const name of CASES) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.textContent = name;
    btn.onclick = () => runCase(name);
    li.append(btn);
    list.append(li);
  }
}
