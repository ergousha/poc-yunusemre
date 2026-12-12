/**
 * Sandbox for The Bells of Evermere's architecture (docs/contracts/EVERMERE_CAMPAIGN.md §6.3; the
 * architecture package): belfries, ships, monuments, the smithy, icicles, the ice stone, snow
 * drifts, the frozen windmill.
 *
 *  - `propsEvLevel({ hour })` — a 72 × 60 frozen test level built in the page (`environment.frost`,
 *    no story: frozen for good) with every kind and option: the six belfries (the town one with its
 *    four lantern sockets filled, two lit), every monument (the brazier's three fires, a lit and a
 *    dark lantern), the six smithy pieces, a cog, a sloop with its sails set and a rowboat on a
 *    still bay, two houses with icicles (one gable-front) and a windmill, ice crags (spire, mesa,
 *    pillar, boulders), an ice rock and snow drifts. For `__luminati.playLocal` on game.html
 *    (`sandbox/props_ev.*.json`).
 *  - `install()` (in the game page, after the level loaded) → `window.EVP`: `frame(name)` the
 *    gallery's views, `bell(id, framing)` a close-up of a bell (the camera on a point under its
 *    mouth), `ring(id, power)`, `thaw(on)` sets the thaw field by hand (`thawField.at` → 1 and
 *    `frozen` false; off: the field's own again), `stats()` (draw calls, programs, triangles,
 *    lights), `swing(id)` (the bell's world mouth and its rotation), `reset()` (the play camera).
 *  - the page `sandbox/props_ev.html`: the package's seventeen textures, tiled, and links that play
 *    the gallery level at 7.5, 12, 16.6 and 22.5 h under the cinematic look.
 */
import * as THREE from 'three';
import { createEmptyLevel, addObject } from '../src/engine/level/LevelFormat.js';

/** Every texture of the package (pixel/textures/evermereProps.js, kept here for the page). */
export const EV_PROP_TEXTURES = [
  'bell_bronze', 'bell_black', 'ship_atlas', 'ice_crag', 'ice_crag_top', 'snow_drift', 'icicles',
  'roof_vermilion', 'lacquer_red', 'copper_patina', 'abbey_stone', 'lighthouse_wall', 'lighthouse_band',
  'bell_lantern', 'loam', 'leather', 'clock_dial',
];

/** The belfries of the gallery: id → [x, z, kind, height, bell]. */
export const BELFRIES = {
  town: [9, 12, 'town', 10, 'bronze'],
  shrine: [21, 12, 'shrine', 9, 'bronze'],
  abbey: [33, 12, 'abbey', 10, 'bronze'],
  citadel: [45, 12, 'citadel', 11, 'bronze'],
  lighthouse: [58, 12, 'lighthouse', 10, 'bronze'],
  hush: [36, 30, 'hush', 10, 'black'],
};

/**
 * The gallery level (a level object; `__luminati.playLocal` normalises and plays it).
 * @param {{ hour?: number }} [opts]
 */
export function propsEvLevel({ hour = 12 } = {}) {
  const W = 72;
  const D = 60;
  const L = createEmptyLevel({ name: 'Evermere Props', width: W, depth: D, fill: 'g', level: 2, border: 2 });
  const T = L.tiles.map((r) => [...r]);
  const Hh = L.heights.map((r) => [...r]);
  const set = (i, j, ch, lv) => { T[j][i] = ch; Hh[j][i] = String(lv); };
  // a still bay in the south-east (level 1), a cobbled square round the town belfry, paths
  for (let j = 42; j < D - 2; j++) for (let i = 46; i < W - 2; i++) set(i, j, 'o', 1);
  for (let j = 7; j < 18; j++) for (let i = 3; i < 16; i++) set(i, j, 'c', 2);
  for (let j = 18; j < D - 2; j++) for (let i = 29; i < 32; i++) if (T[j][i] === 'g') set(i, j, '.', 2);
  L.tiles = T.map((r) => r.join(''));
  L.heights = Hh.map((r) => r.join(''));
  L.environment = {
    ...L.environment, timeOfDay: hour, clock: false, weather: 'frost',
    frost: { until: 'props-ev-thawed', cover: 1, ice: true },
  };
  L.spawn = { x: 30.5, z: 54.5, facing: 'up' };
  /** (addObject numbers the id: the gallery's own names go on after) */
  const o = (type, x, z, extra = {}) => {
    const obj = addObject(L, type, x, z, extra);
    if (extra.id) obj.id = extra.id;
    return obj;
  };
  // the belfries
  for (const [id, [x, z, kind, height, bell]] of Object.entries(BELFRIES)) {
    o('belfry', x, z, { id, opts: { kind, height, bell, lantern: kind === 'town', seed: 1 } });
  }
  // the town belfry's four lantern sockets (Belfry.js TOWN_LANTERN_SOCKETS), the first two lit
  [[-3.4, 2.4], [-2.0, 3.4], [2.0, 3.4], [3.4, 2.4]].forEach(([dx, dz], k) => o('monument', 9 + dx, 12 + dz, { id: `town_lantern_${k + 1}`, opts: { kind: 'lantern', lit: k < 2, seed: k + 1 } }));
  // the monuments
  /** @type {[string, number, Record<string, any>?][]} */
  const mons = [['grave', 5], ['statue', 8.5], ['cairn', 12], ['chime', 15.5], ['brazier', 19, { fire: 'warm' }], ['brazier', 22, { fire: 'cold' }], ['brazier', 25, { fire: 'out' }], ['lantern', 27.5, { lit: true }]];
  mons.forEach(([kind, x, extra], k) => o('monument', x, 22.5, { id: `mon_${k}_${kind}`, opts: { kind, seed: k + 1, ...(extra ?? {}) } }));
  // the smithy
  for (const [kind, x, z] of [['forge', 8, 37], ['bellows', 11, 37.1], ['anvil', 8, 40.2], ['mould', 4, 37.6], ['rack', 13.8, 36.9], ['bellblank', 4.5, 41.6]]) {
    o('smithy', x, z, { id: `smithy_${kind}`, rotation: 0, opts: { kind, seed: 1 } });
  }
  // houses with icicles, a windmill
  o('house', 20, 40, { id: 'house_ice', rotation: 0, opts: { width: 5, depth: 3.5, stories: 1, wall: 'timber_frame', roof: 'roof_slate', icicles: true, seed: 3 } });
  o('house', 26.5, 40, { id: 'house_ice_gf', rotation: 0, opts: { width: 4, depth: 3.5, stories: 2, wall: 'stone_brick', roof: 'roof_red', gableFront: true, icicles: true, seed: 4 } });
  o('windmill', 37, 47, { id: 'mill', rotation: 0.3, opts: { height: 6.5, roof: 'roof_thatch' } });
  // the ice: crags, a rock, drifts
  o('crag', 47, 25, { id: 'ice_spire', rotation: 0.4, opts: { kind: 'spire', stone: 'ice', height: 9, width: 3, seed: 1 } });
  o('crag', 55, 25, { id: 'ice_wall', rotation: 0, opts: { kind: 'mesa', stone: 'ice', height: 4, width: 6, seed: 2 } });
  o('crag', 63, 24, { id: 'ice_pillar', rotation: 0.2, opts: { kind: 'pillar', stone: 'ice', height: 6, width: 2.2, seed: 3 } });
  o('crag', 47, 34, { id: 'ice_boulders', rotation: 1.1, opts: { kind: 'boulders', stone: 'ice', height: 2.4, width: 3.2, seed: 4 } });
  o('rock', 52, 35, { id: 'ice_rock', opts: { size: 1.2, stone: 'ice', seed: 1 } });
  for (const [x, z, s] of [[40, 38, 1.4], [42.5, 40, 1], [44, 37, 0.8], [57, 36, 1.6]]) o('rock', x, z, { opts: { size: s, stone: 'snow', seed: Math.round(x) } });
  // the ships on the bay
  o('ship', 53, 50, { id: 'cog', rotation: 0.3, opts: { kind: 'cog', frozen: true, sails: 'furled', seed: 1 } });
  o('ship', 63.5, 48, { id: 'sloop', rotation: -0.4, opts: { kind: 'sloop', frozen: true, sails: 'set', seed: 2 } });
  o('ship', 49, 45.5, { id: 'rowboat', rotation: -0.5, opts: { kind: 'rowboat', frozen: true, seed: 3 } });
  o('ship', 61, 55, { id: 'cog_set', rotation: -0.2, opts: { kind: 'cog', frozen: false, sails: 'set', seed: 4 } });
  return L;
}

/** The gallery's views: [x, z (the point looked at), y (its height), yaw, pitch, distance, fov]. */
const VIEWS = {
  belfries_w: [16, 13, 4, 0, 26, 30, 30],
  belfries_e: [46, 13, 4, 0, 26, 32, 30],
  town: [9, 13.5, 4, 0, 18, 20, 30],
  shrine: [21, 12.5, 4, 0, 16, 18, 30],
  abbey: [33, 12.5, 5, 0, 16, 22, 30],
  citadel: [45, 12.5, 5, 0, 16, 24, 30],
  citadel_side: [45, 12.5, 6, 35, 12, 24, 30],
  lighthouse: [58, 12.5, 5, 0, 16, 22, 30],
  hush: [36, 30, 4, 0, 18, 20, 32],
  monuments_w: [9, 22.5, 1, 0, 20, 10, 30],
  monuments_e: [22, 22.5, 1, 0, 22, 11, 30],
  smithy: [8.5, 39, 1, 0, 34, 12, 30],
  houses: [23, 40.5, 2.5, 0, 26, 17, 30],
  mill: [37, 47, 3, 0, 18, 16, 30],
  ice: [53, 28, 3, 0, 28, 26, 30],
  ships: [57, 49, 1.5, 0, 30, 22, 32],
  play: [30, 30, 0, 0, 32, 32, 30],
};

/**
 * Install `window.EVP` in the game page (the gallery level loaded).
 * @returns {Promise<any>}
 */
export async function install() {
  const g = /** @type {any} */ (window).__game;
  const T = await import('../src/engine/world/ThawField.js');
  const field = T.thawField;
  const dummy = new THREE.Object3D();
  g.game.engine.scene.add(dummy);
  const rig = g.rig;
  const frameAt = (x, y, z, { yaw = 0, pitch = 24, distance = 20, fov = 30 } = {}) => {
    dummy.position.set(x, y, z);
    dummy.updateMatrixWorld(true);
    // (the player just behind the point: the depth of field follows the player while playing)
    g.teleport(x, Math.max(3, z - 2.2));
    rig.setTarget(dummy);
    rig.setFraming({ yaw, pitch, distance, fov, lift: 0 }, 0);
    rig.snap();
  };
  const EVP = {
    views: Object.keys(VIEWS),
    frame(name) {
      const v = VIEWS[name];
      if (!v) throw new Error(`EVP.frame: no view "${name}"`);
      const [x, z, y, yaw, pitch, distance, fov] = v;
      const h = g.world.tileMap.getHeight(x, z);
      frameAt(x, h + y, z, { yaw, pitch, distance, fov });
      return name;
    },
    /** A close-up of a bell: the camera on a point a little under its mouth, looking up at it. */
    bell(id, { yaw = 0, pitch = 6, distance = 9, fov = 30, below = 1.2 } = {}) {
      const b = g.world.bells.get(id);
      if (!b) throw new Error(`EVP.bell: no bell "${id}"`);
      frameAt(b.mouth[0], b.mouth[1] - below, b.mouth[2], { yaw, pitch, distance, fov });
      return [...b.mouth];
    },
    ring(id, power = 1) {
      const b = g.world.bells.get(id);
      if (!b) throw new Error(`EVP.ring: no bell "${id}"`);
      b.ring(power);
      return b.kind;
    },
    /** The mouth now (it follows the swing). */
    swing(id) {
      const b = g.world.bells.get(id);
      return b ? b.mouth.map((v) => Math.round(v * 1000) / 1000) : null;
    },
    /** Thaw the field by hand (on) or give it back its own state (off). */
    thaw(on = true) {
      if (on) {
        field.at = () => 1;
        field.frozen = false;
      } else {
        delete field.at;
        field.frozen = true;
      }
      field.version++;
      return on;
    },
    stats() {
      const st = g.state();
      return { drawCalls: st.drawCalls, triangles: st.triangles, programs: g.engine.renderer.info.programs.length, lights: st.pointLights };
    },
    reset() {
      rig.resetFraming(0);
      rig.setTarget(g.game.player.sprite);
      rig.snap();
    },
  };
  /** @type {any} */ (window).EVP = EVP;
  return EVP;
}

// ---------------------------------------------------------------------------------------------
// The page (sandbox/props_ev.html)
// ---------------------------------------------------------------------------------------------

async function page() {
  const root = document.getElementById('props-ev-page');
  if (!root) return;
  const { TextureLibrary } = await import('../src/engine/pixel/Textures.js');
  const { loadSeasonKit } = await import('../src/engine/world/SeasonKit.js');
  await loadSeasonKit();
  const params = new URLSearchParams(location.search);
  const scale = Number(params.get('scale') ?? 3);
  const lib = new TextureLibrary({ seed: 1337 });
  const t0 = performance.now();
  for (const n of EV_PROP_TEXTURES) lib.pixels(n);
  const ms = performance.now() - t0;
  const el = (tag, attrs = {}, ...kids) => { const e = Object.assign(document.createElement(tag), attrs); e.append(...kids); return e; };
  const tiled = (src, tiles, z) => {
    const c = el('canvas', { width: src.width * tiles * z, height: src.height * tiles * z, className: 'checker' });
    const g2 = c.getContext('2d');
    g2.imageSmoothingEnabled = false;
    for (let ty = 0; ty < tiles; ty++) for (let tx = 0; tx < tiles; tx++) g2.drawImage(src, tx * src.width * z, ty * src.height * z, src.width * z, src.height * z);
    return c;
  };
  root.append(el('h2', {}, `Evermere prop textures (${EV_PROP_TEXTURES.length}, painted in ${ms.toFixed(0)} ms)`));
  const grid = el('div', { className: 'grid' });
  for (const n of EV_PROP_TEXTURES) {
    const p = lib.pixels(n);
    const m = lib.meta(n);
    const z = m.px[0] <= 16 ? scale * 3 : m.px[0] <= 32 ? scale * 2 : scale;
    const row = el('div', { className: 'row' }, tiled(p.color.toCanvas(), m.alpha ? 1 : 2, z), tiled(p.normal.toCanvas(), 1, Math.max(1, z >> 1)));
    if (p.emissive) row.append(tiled(p.emissive.toCanvas(), 1, Math.max(1, z >> 1)));
    const card = el('div', { className: 'card' }, row);
    card.append(el('div', { className: 'lbl' }, n, el('span', {}, ` ${m.px[0]}×${m.px[1]}px · ${m.units[0]}×${m.units[1]}u`)));
    grid.append(card);
  }
  root.append(grid);
  root.append(el('h2', {}, 'The gallery in the game (cinematic look)'));
  const links = el('div', { className: 'grid' });
  const { saveLocalLevel } = await import('../src/engine/level/LevelStorage.js');
  const { normalizeLevel } = await import('../src/engine/level/LevelFormat.js');
  for (const hour of [7.5, 12, 16.6, 22.5]) {
    const a = el('button', { textContent: `${hour} h` });
    a.onclick = () => {
      const slot = saveLocalLevel(`props-ev-${String(hour).replace('.', '-')}`, normalizeLevel(propsEvLevel({ hour })).level);
      location.href = `../game.html?level=local:${slot}&autostart=1&look=cinematic`;
    };
    links.append(a);
  }
  root.append(links);
  /** @type {any} */ (window).__propsEv = { textures: EV_PROP_TEXTURES, ms };
}

page();
