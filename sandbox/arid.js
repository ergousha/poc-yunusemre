/**
 * Sandbox for the arid world (docs/contracts/DRAGON_CAMPAIGN.md §6.2, docs/design/ARID_LOOK.md):
 *
 *  - `aridValley({ hour })` — a test level built in the page (a 56 × 44 arid valley with every arid
 *    texture as tops and as cliffs, every tree kind (and the charred ones), every rock stone and
 *    every crag kind, an oasis, the arid border and outer scenery), for `__luminati.playLocal` on
 *    game.html: `sandbox/arid.valley.json` plays it at noon, golden hour and night and checks the
 *    draw calls, programs and GPU timings.
 *  - the page `sandbox/arid.html`: the sixteen arid textures (tiled 2 × 2, colour and normal map),
 *    the ground sprites, and links that play the valley (`?view=atlas` default, `&scale=N`).
 *
 * `window.__arid` (the page): `{ textures: string[], sprites: string[], ms }`.
 */
import { createEmptyLevel, addObject } from '../src/engine/level/LevelFormat.js';

/** The valley's legend: arid tops and sides (custom chars; no TILE_TYPES of their own). */
const LEGEND = {
  T: { top: 'dry_grass', side: 'sandstone_cliff', lip: 'dry_grass_side', walkable: false },
  X: { top: 'sandstone', side: 'sandstone_cliff', walkable: false },
  Y: { top: 'redrock', side: 'redrock_cliff', walkable: false },
  a: { top: 'arid_dirt', side: 'arid_dirt_side', walkable: true },
  q: { top: 'cracked_earth', side: 'arid_dirt_side', walkable: true },
  y: { top: 'dry_grass', side: 'arid_dirt_side', lip: 'dry_grass_side', walkable: true },
  r: { top: 'red_sand', side: 'redrock_cliff', walkable: true },
  S: { top: 'sandstone', side: 'sandstone_cliff', walkable: true },
  R: { top: 'redrock', side: 'redrock_cliff', walkable: true },
  e: { top: 'scree', side: 'sandstone_cliff', walkable: true },
  p: { top: 'flagstone', side: 'sandstone_cliff', walkable: true },
  z: { top: 'scorched', side: 'arid_dirt_side', walkable: true },
  B: { top: 'basalt', side: 'basalt_cliff', walkable: true },
  h: { top: 'ash', side: 'basalt_cliff', walkable: true },
  '~': { top: 'riverbed', side: 'sandstone_cliff', water: true, walkable: false, flow: 0 },
  ' ': { void: true },
};

/** Every arid texture (arid.js ARID_TEXTURE_NAMES, kept here so the page needs no engine import). */
export const ARID_TEXTURES = [
  'arid_dirt', 'cracked_earth', 'dry_grass', 'red_sand', 'sandstone', 'redrock', 'scree', 'flagstone', 'scorched',
  'basalt', 'ash', 'sandstone_cliff', 'redrock_cliff', 'basalt_cliff', 'dry_grass_side', 'arid_dirt_side',
];

/**
 * The arid test valley (a level object; `__luminati.playLocal` normalises and plays it).
 * @param {{ hour?: number }} [opts]
 */
export function aridValley({ hour = 12 } = {}) {
  const W = 56;
  const D = 44;
  const L = createEmptyLevel({ name: 'Arid Valley', width: W, depth: D, fill: 'a', level: 2, border: 2 });
  L.legend = { ...LEGEND };
  const T = [];
  const Hh = [];
  for (let j = 0; j < D; j++) {
    T.push([...L.tiles[j]]);
    Hh.push(new Array(W).fill(2));
  }
  const set = (i, j, ch, lv) => { if (i >= 0 && j >= 0 && i < W && j < D) { T[j][i] = ch; if (lv != null) Hh[j][i] = lv; } };
  const rect = (i0, j0, i1, j1, ch, lv) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) set(i, j, ch, lv); };
  const noise = (i, j) => (Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1;
  // the valley floor: dirt, dry grass meadows, cracked earth, red sand
  rect(2, 2, W - 3, D - 3, 'a', 2);
  rect(4, 26, 26, 40, 'y', 2);
  rect(30, 30, 50, 40, 'y', 2);
  rect(14, 18, 22, 24, 'q', 2);
  rect(36, 20, 44, 27, 'r', 2);
  rect(24, 24, 30, 28, 'z', 2);
  // the flagstone road from the south to the north scree
  for (let j = 10; j <= 41; j++) rect(27, j, 29, j, 'p', j < 12 ? 4 : 2);
  // west: a sandstone mesa (blocked, high) and a red rock terrace under it
  rect(2, 4, 9, 20, 'X', 10);
  rect(10, 6, 14, 16, 'R', 5);
  rect(10, 17, 13, 22, 'S', 3);
  // north: scree terraces climbing to a basalt and ash shelf
  rect(10, 2, 44, 9, 'e', 4);
  rect(16, 2, 38, 5, 'e', 6);
  rect(40, 2, 53, 10, 'B', 7);
  rect(45, 3, 52, 8, 'h', 8);
  // east: red rock and slickrock terraces, a red cliff wall
  rect(46, 12, 53, 28, 'R', 4);
  rect(49, 14, 53, 22, 'Y', 9);
  rect(44, 28, 50, 32, 'S', 3);
  // the oasis: a still pond with dirt banks
  rect(31, 14, 37, 18, '~', 1);
  rect(32, 13, 36, 13, '~', 1);
  // a ragged border: blocked dry ground (the arid border's junipers, dead trees and spires)
  for (let j = 0; j < D; j++) {
    for (let i = 0; i < W; i++) {
      const edge = i < 2 || j < 2 || i >= W - 2 || j >= D - 2;
      const ragged = !edge && (i < 3 || j < 3 || i >= W - 3 || j >= D - 3) && noise(i, j) > 0.35 && T[j][i] !== 'X' && T[j][i] !== 'p';
      if (edge || ragged) set(i, j, 'T', Math.max(Hh[j][i], j < 3 ? 6 : 2));
    }
  }
  L.tiles = T.map((r) => r.join(''));
  L.heights = Hh.map((r) => r.map((v) => (v < 10 ? String(v) : String.fromCharCode(87 + v))).join(''));
  L.environment = {
    ...L.environment,
    climate: 'arid', border: 'forest', timeOfDay: hour, clock: false, dust: true, weather: 'clear',
  };
  L.spawn = { x: 28.5, z: 37.5, facing: 'up' };
  const o = (type, x, z, extra) => addObject(L, type, x, z, extra);
  // trees: every kind, and the charred ones
  o('tree', 20.5, 32.5, { opts: { kind: 'juniper', height: 3.8, seed: 1 } });
  o('tree', 7.5, 30.5, { opts: { kind: 'juniper', height: 3.4, seed: 2 } });
  o('tree', 41.5, 35.5, { opts: { kind: 'juniper', height: 4.2, seed: 3 } });
  o('tree', 23.5, 21.5, { opts: { kind: 'juniper', height: 3.6, seed: 4, charred: true } });
  o('tree', 16.5, 28.5, { opts: { kind: 'deadwood', height: 4.4, seed: 5 } });
  o('tree', 45.5, 25.5, { opts: { kind: 'deadwood', height: 3.8, seed: 6 } });
  o('tree', 26.0, 25.0, { opts: { kind: 'deadwood', height: 4.0, seed: 7, charred: true } });
  o('tree', 30.5, 19.5, { opts: { kind: 'palm', height: 6.4, seed: 8 } });
  o('tree', 38.5, 16.5, { opts: { kind: 'palm', height: 7.2, seed: 9 } });
  o('tree', 34.0, 12.0, { opts: { kind: 'palm', height: 5.8, seed: 10 } });
  o('tree', 25.5, 30.5, { opts: { kind: 'cypress', height: 7.0, seed: 11 } });
  o('tree', 25.5, 34.5, { opts: { kind: 'cypress', height: 6.4, seed: 12 } });
  o('tree', 31.5, 32.5, { opts: { kind: 'cypress', height: 7.4, seed: 13 } });
  // rocks: every stone and the mossy grey of old
  o('rock', 12.5, 36.5, { opts: { size: 1.2, stone: 'sandstone', seed: 1 } });
  o('rock', 40.5, 30.0, { opts: { size: 1.0, stone: 'redrock', seed: 2 } });
  o('rock', 44.5, 12.5, { opts: { size: 1.3, stone: 'basalt', seed: 3 } });
  o('rock', 35.5, 38.5, { opts: { size: 0.9, seed: 4 } });
  // crags: every kind
  o('crag', 18.5, 13.5, { rotation: 0.3, opts: { kind: 'spire', stone: 'sandstone', height: 7, width: 2.6, seed: 1 } });
  o('crag', 41.0, 40.0, { rotation: 0, opts: { kind: 'mesa', stone: 'redrock', height: 4.5, width: 7, seed: 2 } });
  o('crag', 9.0, 25.0, { rotation: 0.1, opts: { kind: 'arch', stone: 'sandstone', height: 6, width: 6.5, seed: 3 } });
  o('crag', 48.5, 6.5, { rotation: 0.6, opts: { kind: 'pillar', stone: 'basalt', height: 5, width: 2.2, seed: 4 } });
  o('crag', 21.5, 37.5, { rotation: 1.1, opts: { kind: 'boulders', stone: 'sandstone', height: 2.4, width: 3.2, seed: 5 } });
  o('crag', 36.5, 25.0, { rotation: 0.4, opts: { kind: 'hoodoo', stone: 'redrock', height: 5, width: 2.6, seed: 6 } });
  o('crag', 13.5, 8.5, { rotation: 2.0, opts: { kind: 'spire', stone: 'redrock', height: 5, width: 2, seed: 7 } });
  // a campfire by the road (the night's light)
  o('campfire', 30.5, 35.5, {});
  return L;
}

// ---------------------------------------------------------------------------------------------
// The page (sandbox/arid.html)
// ---------------------------------------------------------------------------------------------

async function page() {
  const root = document.getElementById('arid-page');
  if (!root) return;
  const { TextureLibrary } = await import('../src/engine/pixel/Textures.js');
  const { createPropSprite, ARID_SPRITE_KINDS } = await import('../src/engine/pixel/PropSprites.js');
  // the arid textures and sprites are the set-piece kit's (src/engine/world/SetPieceKit.js)
  const { loadSetPieceKit } = await import('../src/engine/world/SetPieceKit.js');
  await loadSetPieceKit();
  const params = new URLSearchParams(location.search);
  const scale = Number(params.get('scale') ?? 3);
  const lib = new TextureLibrary({ seed: 1337 });
  const t0 = performance.now();
  for (const n of ARID_TEXTURES) lib.pixels(n);
  const ms = performance.now() - t0;
  const el = (tag, attrs = {}, ...kids) => { const e = Object.assign(document.createElement(tag), attrs); e.append(...kids); return e; };
  const tiled = (src, tiles, z) => {
    const c = el('canvas', { width: src.width * tiles * z, height: src.height * tiles * z });
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    for (let ty = 0; ty < tiles; ty++) for (let tx = 0; tx < tiles; tx++) g.drawImage(src, tx * src.width * z, ty * src.height * z, src.width * z, src.height * z);
    return c;
  };
  root.append(el('h2', {}, `Arid textures (${ARID_TEXTURES.length}, painted in ${ms.toFixed(0)} ms)`));
  const grid = el('div', { className: 'grid' });
  for (const n of ARID_TEXTURES) {
    const p = lib.pixels(n);
    const m = lib.meta(n);
    const z = m.px[0] <= 16 ? scale * 3 : m.px[0] <= 32 ? scale * 2 : scale;
    const card = el('div', { className: 'card' }, el('div', { className: 'row' }, tiled(p.color.toCanvas(), 2, z), tiled(p.normal.toCanvas(), 1, Math.max(1, z >> 1))));
    card.append(el('div', { className: 'lbl' }, n, el('span', {}, ` ${m.px[0]}×${m.px[1]}px · ${m.units[0]}×${m.units[1]}u`)));
    grid.append(card);
  }
  root.append(grid);
  root.append(el('h2', {}, `Ground sprites (${ARID_SPRITE_KINDS.length})`));
  const sg = el('div', { className: 'grid' });
  for (const k of ARID_SPRITE_KINDS) {
    const s = createPropSprite(k, { seed: 7 });
    const c = el('canvas', { width: s.width * scale * 2, height: s.height * scale * 2, className: 'checker' });
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(s.canvas, 0, 0, c.width, c.height);
    sg.append(el('div', { className: 'card' }, c, el('div', { className: 'lbl' }, k, el('span', {}, ` ${s.width}×${s.height}`))));
    s.dispose();
  }
  root.append(sg);
  root.append(el('h2', {}, 'The arid valley in the game'));
  const links = el('div', { className: 'grid' });
  const { saveLocalLevel } = await import('../src/engine/level/LevelStorage.js');
  const { normalizeLevel } = await import('../src/engine/level/LevelFormat.js');
  for (const { label, hour } of [{ label: 'Noon', hour: 12 }, { label: 'Golden hour', hour: 17.3 }, { label: 'Night', hour: 21 }]) {
    const a = el('button', { textContent: label });
    a.onclick = () => {
      // (a browser slot, as the editor's play-test: game.html?level=local:<slot>)
      const slot = saveLocalLevel(`arid-valley-${String(hour).replace('.', '-')}`, normalizeLevel(aridValley({ hour })).level);
      location.href = `../game.html?level=local:${slot}&autostart=1`;
    };
    links.append(a);
  }
  root.append(links);
  /** @type {any} */ (window).__arid = { textures: ARID_TEXTURES, sprites: [...ARID_SPRITE_KINDS], ms };
}

page();
