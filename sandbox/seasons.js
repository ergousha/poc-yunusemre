/**
 * Sandbox for the seasons of The Bells of Evermere (docs/contracts/EVERMERE_CAMPAIGN.md §6.2,
 * docs/design/SEASONS_LOOK.md):
 *
 *  - `seasonPlot({ season, hour, weather, aurora, frozen })` — a 48 × 40 test plot built in the page
 *    for each season (its tops, cliffs and brims, every tree kind of the season, its ground growth
 *    and crops, water, a house, a lamp), for `__luminati.playLocal` on game.html under
 *    `look=cinematic`: `sandbox/seasons.<case>.json` plays them (`CASES`: spring, summer, autumn,
 *    winter, aurora, winterday) and checks programs, draw calls, GPU timings and the snow's HDR.
 *    `frozen: true` holds the snow cover (the foundation's frost: `environment.frost`).
 *  - the page `sandbox/seasons.html`: the season textures (tiled 2 × 2, colour and normal map), the
 *    trees' textures, the ground sprites; `?case=<name>` plays that plot in the game instead.
 *  - `hdrStats(g)` (the game's hook): the scene target read back — the 50th / 95th / 99.5th
 *    percentile of the brightest channel and the maximum, and the streak texels.
 *
 * `window.__seasons` (the page): `{ textures, trees, sprites, ms }`.
 */
import { createEmptyLevel, addObject } from '../src/engine/level/LevelFormat.js';

/** The season tiles (as tools/evermere/common.mjs SEASON_TILES) and the border by season. */
const TILES = {
  y: { top: 'spring_grass', side: 'cliff', lip: 'spring_grass_side', walkable: true },
  Y: { top: 'blossom_grass', side: 'cliff', lip: 'spring_grass_side', walkable: true },
  a: { top: 'autumn_grass', side: 'cliff', lip: 'autumn_grass_side', walkable: true },
  u: { top: 'stubble', side: 'dirt_side', walkable: true },
  e: { top: 'fallen_leaves', side: 'dirt_side', lip: 'autumn_grass_side', walkable: true },
  l: { top: 'limestone', side: 'limestone_cliff', walkable: true },
  L: { top: 'limestone', side: 'limestone_cliff', walkable: false },
  z: { top: 'cove_sand', side: 'limestone_cliff', walkable: true },
  q: { top: 'slate_cobble', side: 'stone_wall', walkable: true },
  r: { top: 'frost_cobble', side: 'stone_wall', walkable: true },
  n: { top: 'snow_top', side: 'snow_side', walkable: true },
  N: { top: 'snow_top', side: 'snow_side', walkable: false },
  h: { top: 'snow_path', side: 'snow_side', walkable: true },
  i: { top: 'ice_top', side: 'ice_cliff', walkable: true },
  I: { top: 'ice_top', side: 'ice_cliff', walkable: false },
};
const BORDER = {
  spring: { top: 'spring_grass', side: 'cliff', lip: 'spring_grass_side', walkable: false },
  summer: { top: 'limestone', side: 'limestone_cliff', walkable: false },
  autumn: { top: 'autumn_grass', side: 'cliff', lip: 'autumn_grass_side', walkable: false },
  winter: { top: 'snow_top', side: 'snow_side', walkable: false },
};

/** Every season terrain texture (names.js SEASON_TEXTURE_NAMES, kept here: the page imports no kit to list them). */
export const SEASON_TEXTURES = [
  'spring_grass', 'blossom_grass', 'spring_grass_side', 'autumn_grass', 'autumn_grass_side', 'stubble', 'fallen_leaves',
  'limestone', 'limestone_cliff', 'cove_sand', 'slate_cobble', 'frost_cobble', 'snow_top', 'snow_path', 'snow_side', 'ice_top', 'ice_cliff',
];
export const SEASON_TREE_TEXTURES = ['leaves_blossom', 'leaves_maple', 'leaves_gold', 'pine_snow', 'bark_cherry', 'bark_frost'];

/**
 * The fixture's cases: the season, the contract's hour for it (§3), the weather, the aurora, the
 * level's streak threshold.
 */
export const CASES = {
  spring: { season: 'spring', hour: 7.5, weather: 'clear', streakThreshold: 2.4 },
  summer: { season: 'summer', hour: 10.5, weather: 'clear', streakThreshold: 2.4 },
  autumn: { season: 'autumn', hour: 16.6, weather: 'clear', streakThreshold: 2.2 },
  winter: { season: 'winter', hour: 22.5, weather: 'clear' },
  aurora: { season: 'winter', hour: 22.5, weather: 'clear', aurora: 0.8 },
  winterday: { season: 'winter', hour: 10.5, weather: 'clear', streakThreshold: 2.4 },
};

/**
 * A season's test plot (a level object; `__luminati.playLocal` normalises and plays it).
 * @param {{ season?: 'spring'|'summer'|'autumn'|'winter', hour?: number, weather?: string,
 *   aurora?: number, streakThreshold?: number, frozen?: boolean }} [opts]
 */
export function seasonPlot({ season = 'spring', hour = 9, weather = 'clear', aurora, streakThreshold, frozen = false } = {}) {
  const W = 48;
  const D = 40;
  const fill = { spring: 'y', summer: 'l', autumn: 'a', winter: 'n' }[season];
  const L = createEmptyLevel({ name: `Seasons ${season}`, width: W, depth: D, fill, level: 2, border: 2 });
  L.legend = { ...L.legend, ...TILES, T: { ...BORDER[season] } };
  const T = [];
  const Hh = [];
  for (let j = 0; j < D; j++) {
    T.push([...L.tiles[j]]);
    Hh.push(new Array(W).fill(2));
  }
  const set = (i, j, ch, lv) => { if (i >= 0 && j >= 0 && i < W && j < D) { T[j][i] = ch; if (lv != null) Hh[j][i] = lv; } };
  const rect = (i0, j0, i1, j1, ch, lv) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) set(i, j, ch, lv); };
  const o = (type, x, z, extra) => addObject(L, type, x, z, extra);
  const tree = (kind, x, z, height, seed) => o('tree', x, z, { opts: { kind, height, seed } });
  /** @type {any} */
  const env = { season, border: 'forest', outerScenery: true, timeOfDay: hour, clock: false, dust: true, godRays: true, weather };
  if (aurora != null) env.aurora = aurora;
  if (streakThreshold != null) env.cinematic = { streakThreshold };

  if (season === 'spring') {
    // a raised meadow in the north-west (the young grass brim over its cliff), a blossom grove on
    // grass strewn with petals, a slate lane, a stream, a cottage
    rect(4, 3, 18, 9, 'y', 4);
    rect(6, 12, 20, 24, 'Y', 2);
    for (let j = 2; j < D - 2; j++) set(23, j, 'q', 2), set(24, j, 'q', 2);
    for (let j = 2; j < D - 2; j++) { const x = 33 + Math.round(Math.sin(j * 0.35) * 2); set(x, j, '~', 1); set(x + 1, j, '~', 1); }
    for (const [x, z, h, s] of [[8.5, 14.5, 4.6, 1], [13.5, 13.0, 5.0, 2], [17.5, 16.5, 4.4, 3], [10.0, 19.5, 4.8, 4], [15.5, 21.5, 4.2, 5], [19.5, 22.0, 4.6, 6]]) tree('blossom', x, z, h, s);
    tree('birch', 28.5, 9.5, 5.2, 7); tree('birch', 41.5, 26.5, 5.0, 8); tree('oak', 43.0, 9.0, 4.8, 9); tree('pine', 12.5, 5.5, 5.4, 10);
    o('house', 39.5, 17.5, { rotation: 0, opts: { width: 4, depth: 3, wall: 'plaster', roof: 'roof_red', seed: 3 } });
    o('lamppost', 26.0, 27.0, {});
  } else if (season === 'summer') {
    // a cove opening to the north edge (the outer ground rises into limestone headlands beyond it),
    // a beach, limestone cliffs at its sides, a slate quay, a house
    rect(12, 0, 35, 13, 'o', 1);
    rect(10, 14, 37, 17, 'z', 2);
    rect(2, 2, 11, 13, 'L', 6);
    rect(36, 2, 45, 13, 'L', 6);
    rect(18, 18, 29, 20, 'q', 2);
    tree('oak', 6.5, 22.5, 4.8, 1); tree('pine', 41.5, 21.5, 5.6, 2); tree('pine', 44.0, 30.0, 5.2, 3); tree('oak', 8.0, 32.0, 4.6, 4); tree('birch', 35.5, 33.5, 5.0, 5);
    o('house', 24.0, 25.0, { rotation: 0, opts: { width: 5, depth: 3, wall: 'plaster', roof: 'roof_red', seed: 5 } });
    o('lamppost', 18.0, 21.5, {});
  } else if (season === 'autumn') {
    // a stubble field and a wheat field (the crops), leaves under the maples, a dirt lane, a mill
    rect(4, 22, 18, 34, 'u', 2);
    rect(28, 22, 42, 34, 'F', 2);
    rect(5, 6, 17, 15, 'e', 2);
    for (let j = 2; j < D - 2; j++) set(22, j, '.', 2), set(23, j, '.', 2);
    env.foliage = { cropAreas: [{ x: 4, z: 22, w: 15, h: 13, kind: 'stubble' }, { x: 28, z: 22, w: 15, h: 13, kind: 'wheat' }] };
    for (const [x, z, h, s] of [[7.5, 8.5, 5.0, 1], [12.5, 7.0, 5.4, 2], [15.5, 12.5, 4.8, 3], [9.0, 13.5, 4.6, 4]]) tree('maple', x, z, h, s);
    tree('goldbirch', 26.5, 8.5, 5.4, 5); tree('goldbirch', 29.0, 12.0, 5.0, 6); tree('goldbirch', 44.0, 18.0, 5.2, 7);
    tree('autumn', 19.0, 18.5, 4.8, 8); tree('pine', 44.5, 7.0, 5.6, 9);
    o('windmill', 36.0, 12.0, { rotation: 0, opts: { height: 6, roof: 'roof_thatch' } });
    o('house', 30.5, 16.5, { rotation: 0, opts: { width: 4, depth: 3, wall: 'timber_frame', roof: 'roof_slate', seed: 2 } });
    o('lamppost', 24.5, 20.0, {});
  } else {
    // a snow field, a trodden path, a frosted square with a fire, an ice pond, an ice cliff
    // terrace (the ice cliff's face), a snowy bank (snow sides)
    for (let j = 2; j < D - 2; j++) set(23, j, 'h', 2), set(24, j, 'h', 2);
    rect(17, 15, 30, 21, 'r', 2);
    rect(33, 7, 42, 13, 'i', 2);
    rect(3, 3, 13, 8, 'I', 6);
    rect(36, 25, 45, 31, 'N', 4);
    for (const [x, z, h, s] of [[6.5, 13.5, 5.6, 1], [10.5, 17.0, 5.2, 2], [5.0, 24.0, 6.0, 3], [14.5, 28.5, 5.4, 4], [40.0, 18.0, 5.8, 5], [44.0, 22.0, 5.0, 6]]) tree('snowpine', x, z, h, s);
    for (const [x, z, h, s] of [[18.5, 9.5, 4.6, 7], [29.5, 27.5, 4.8, 8], [31.0, 5.5, 4.2, 9], [9.0, 31.5, 4.4, 10]]) tree('bare', x, z, h, s);
    o('campfire', 26.5, 18.0, {});
    o('house', 20.5, 11.5, { rotation: 0, opts: { width: 4, depth: 3, wall: 'stone_brick', roof: 'roof_slate', seed: 4 } });
    o('lamppost', 26.0, 22.5, {});
  }
  // the border: blocked season ground, two tiles; its trees are the season's mix
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) if (i < 2 || j < 2 || i >= W - 2 || j >= D - 2) { if (T[j][i] !== 'o') set(i, j, 'T', Math.max(Hh[j][i], j < 2 ? 4 : 2)); }
  L.tiles = T.map((r) => r.join(''));
  L.heights = Hh.map((r) => r.map((v) => (v < 10 ? String(v) : String.fromCharCode(87 + v))).join(''));
  // (frozen: the frost held — the foundation's snow cover — under the frozen weather)
  if (frozen) Object.assign(env, { frost: { until: 'never-thaws', cover: 1 }, weather: 'frost' });
  L.environment = { ...L.environment, ...env };
  L.spawn = { x: 24.5, z: D - 6.5, facing: 'up' };
  return L;
}

/**
 * The scene target read back (`postfx.sceneTarget`: linear HDR, before the exposure and the tone
 * map): the brightest channel's 50th, 95th and 99.5th percentile and maximum over the frame (or the
 * rect `[x0, y0, x1, y1]` in 0–1 of the frame), and how many texels the streak pass drew.
 * @param {any} g window.__game
 * @param {number[]} [rect]
 */
export function hdrStats(g, rect = [0, 0, 1, 1]) {
  const rt = g.postfx.sceneTarget;
  const W = rt.width;
  const H = rt.height;
  const x0 = Math.floor(rect[0] * W), y0 = Math.floor((1 - rect[3]) * H);
  const w = Math.max(1, Math.floor((rect[2] - rect[0]) * W)), h = Math.max(1, Math.floor((rect[3] - rect[1]) * H));
  const half = rt.texture.type !== 1015; // THREE.FloatType
  const px = half ? new Uint16Array(w * h * 4) : new Float32Array(w * h * 4);
  g.engine.renderer.readRenderTargetPixels(rt, x0, y0, w, h, px);
  const f16 = (v) => {
    const s = (v & 0x8000) ? -1 : 1, e = (v >> 10) & 0x1f, m = v & 0x3ff;
    return e === 0 ? s * 2 ** -14 * (m / 1024) : e === 31 ? (m ? NaN : s * Infinity) : s * 2 ** (e - 15) * (1 + m / 1024);
  };
  const vals = new Float32Array(w * h);
  // (the texels above 2.5: how many, and the bounding box of them in 0–1 screen space)
  let hot = 0, hx0 = 1, hy0 = 1, hx1 = 0, hy1 = 0;
  for (let i = 0, k = 0; i < px.length; i += 4, k++) {
    const r = half ? f16(px[i]) : px[i], gg = half ? f16(px[i + 1]) : px[i + 1], b = half ? f16(px[i + 2]) : px[i + 2];
    vals[k] = Math.max(r, gg, b);
    if (vals[k] > 2.5) {
      hot++;
      const sx = (x0 + (k % w)) / W, sy = 1 - (y0 + Math.floor(k / w)) / H;
      hx0 = Math.min(hx0, sx); hx1 = Math.max(hx1, sx); hy0 = Math.min(hy0, sy); hy1 = Math.max(hy1, sy);
    }
  }
  vals.sort();
  const at = (p) => Math.round(vals[Math.min(vals.length - 1, Math.floor(p * vals.length))] * 1000) / 1000;
  let streak = null;
  const c = g.postfx._cine;
  if (c) {
    const st = c.targets[0];
    const sp = new Uint16Array(st.width * st.height * 4);
    g.engine.renderer.readRenderTargetPixels(st, 0, 0, st.width, st.height, sp);
    streak = 0;
    for (let i = 0; i < sp.length; i += 4) if (sp[i] || sp[i + 1] || sp[i + 2]) streak++;
  }
  const r2 = (v) => Math.round(v * 100) / 100;
  return { p50: at(0.5), p95: at(0.95), p995: at(0.995), max: at(1 - 1e-9), hot, hotBox: hot ? [r2(hx0), r2(hy0), r2(hx1), r2(hy1)] : null, streak, size: [w, h] };
}

// ---------------------------------------------------------------------------------------------
// The checks (sandbox/seasons.<case>.json, on game.html: `import('/sandbox/seasons.js')`)
// ---------------------------------------------------------------------------------------------

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/**
 * Wait for the game's own clock to advance `sec` and at least `frames` frames (a GPU shared with other
 * runs draws few frames, and the engine clamps each frame's step: real time is not game time).
 */
async function gameSleep(sec, frames = 3) {
  const t = G().engine.time;
  const e0 = t.elapsed, f0 = t.frame, w0 = performance.now();
  while ((t.elapsed - e0 < sec || t.frame - f0 < frames) && performance.now() - w0 < 120000) await sleep(50);
}
/** @returns {any} */
const G = () => /** @type {any} */ (window).__game;
const programs = () => G().engine.renderer.info.programs.length;
/** @type {string[]} */
const failed = [];
/** Record a failed check (a page error at the end of the step, so the harness exits 1). */
function expect(ok, label) {
  if (ok) return true;
  failed.push(label);
  console.error(`seasons: ${label}`);
  setTimeout(() => { throw new Error(`seasons: ${label}`); });
  return false;
}

/** Play a case's plot (a browser slot, then game.html under the cinematic look). @param {string} name */
export function playCase(name, { frozen = false } = {}) {
  const c = CASES[name];
  return /** @type {any} */ (window).__luminati.playLocal(seasonPlot({ ...c, frozen }), `seasons-${name}${frozen ? '-frozen' : ''}`, 'autostart=1&look=cinematic');
}

/**
 * The plot loaded: the season's parts in place — its keyframes, `game.season`, the outer ground's
 * texture, its forest mix, its ground growth and crops, the trees' textures —, programs and draw
 * calls at load.
 * @param {string} name the case
 */
export async function ready(name) {
  const w = /** @type {any} */ (window);
  for (let k = 0; k < 900 && !(w.__luminati && w.__luminati.loadMs && w.__game && w.__game.world); k++) await sleep(100);
  const g = G();
  const game = g.game;
  game.resolution.enabled = false;
  g.engine.renderScale = 1;
  g.lighting.timeSpeed = 0;
  const c = CASES[name];
  const W = g.world;
  const env = game.env;
  expect(env.season === c.season, `the level's season is ${c.season}`);
  expect(g.state().look === 'cinematic', 'the cinematic look');
  expect(!!game.season, 'game.season is made for a level with a season');
  const kf = (n) => g.lighting.keyframes.find((k) => k.name === n);
  const KF = { spring: ['morning', 'horizon', '#e6eef2'], summer: ['noon', 'horizon', '#cfe6f4'], autumn: ['golden hour', 'hemiI', 2.0], winter: ['night', 'hemiI', 1.8] }[c.season];
  expect(kf(KF[0])?.[KF[1]] === KF[2], `the ${c.season} keyframes are on the lighting (${KF[0]}.${KF[1]} = ${kf(KF[0])?.[KF[1]]})`);
  const TEX = { spring: 'spring_grass', summer: 'limestone', autumn: 'autumn_grass', winter: 'snow_top' }[c.season];
  expect(W.outerGround && W.outerGround.material.name.includes(TEX), `the outer ground wears ${TEX} (${W.outerGround?.material.name})`);
  const names = new Set();
  W.root.traverse((o) => { if (o.isMesh) names.add(o.material?.name ?? ''); });
  const canopies = [...names].filter((n) => /foliage:(leaves_|pine_snow)/.test(n) || /wind:bark_/.test(n));
  const fields = W.groundDetail.fields.map((f) => f.object.name);
  const s = W.stats;
  expect(s.trees.border > 10 && s.trees.outer > 10, 'the border and the outer scenery are grown');
  expect(s.foliage.seasonal > 100, `the season's ground growth (${s.foliage.seasonal})`);
  if (c.season === 'autumn') expect(s.foliage.crops > 500, `the crops (${s.foliage.crops})`);
  expect(g.lighting.sky.uniforms.uAurora.value === 0 || (c.aurora ?? 0) > 0, 'no aurora without one');
  return JSON.stringify({ loadMs: w.__luminati.loadMs, programs: programs(), drawCalls: g.state().drawCalls, triangles: g.state().triangles, lights: g.state().pointLights,
    trees: s.trees, foliage: s.foliage, canopies, fields, outer: W.outerGround?.material.name, failed });
}

/**
 * A view: the player at (x, z), the play camera (or a framing: yaw, pitch, distance, fov, lift),
 * settled; draw calls and the GPU timings' minima. With `hdr`, the scene target's statistics.
 * @param {{ x: number, z: number, hour?: number, framing?: any, settle?: number, hdr?: boolean }} v
 */
export async function view({ x, z, hour, framing = null, settle = 1400, hdr = false }) {
  const g = G();
  if (hour != null) g.setTime(hour);
  g.teleport(x, z);
  if (framing) g.rig.setFraming(framing, 0);
  else if (g.rig.framed) g.rig.resetFraming(0);
  g.rig.snap();
  g.postfx.enableTimings(true);
  await sleep(settle);
  const t = g.postfx.timingsMin ?? {};
  let gpu = 0;
  for (const k in t) gpu += t[k];
  return JSON.stringify({ drawCalls: g.state().drawCalls, gpu: Math.round(gpu * 100) / 100, aurora: Math.round(g.lighting.sky.uniforms.uAurora.value * 1000) / 1000, ...(hdr ? { hdr: hdrStats(g) } : {}) });
}

/** Programs after the views (and a step through the plot's hours): the same as at load. @param {number} atLoad */
export async function samePrograms(atLoad) {
  const g = G();
  const h0 = g.lighting.timeOfDay;
  for (const h of [h0 + 1, h0 - 1, h0]) { g.setTime((h + 24) % 24); await sleep(300); }
  const now = programs();
  expect(now === atLoad, `no program after the views: ${now} vs ${atLoad} at load`);
  return JSON.stringify({ programs: now, atLoad, failed });
}

/**
 * Hostile crop fields (review EV-15·c) on the plot's tile map: 32 map-sized fields plant at most
 * `CROP_BUDGET` crops; fields off the map plant nothing, one across its corner only its clipped part;
 * all in a few seconds. The plot's own fields (2 600 crops) are `ready`'s stats.
 */
export async function hostileCrops() {
  const { cropInstances, CROP_BUDGET } = await import('../src/engine/pixel/SeasonSprites.js');
  const tm = G().game.tileMap;
  const free = () => true, open = () => false;
  const grow = (cropAreas) => cropInstances({ cropAreas, tileMap: tm, isFree: free, inClearing: open, seed: 7 });
  const t0 = performance.now();
  const big = grow(Array.from({ length: 32 }, (_, k) => ({ x: 0, z: 0, w: tm.width, h: tm.depth, kind: k & 1 ? 'wheat' : 'stubble' })));
  const off = grow([{ x: -40, z: -40, w: 30, h: 30, kind: 'wheat' }, { x: tm.width + 2, z: 4, w: 20, h: 20, kind: 'wheat' }, { x: -10, z: -10, w: 16, h: 16, kind: 'stubble' }]);
  const ms = Math.round(performance.now() - t0);
  const n = big.wheat.length + big.stubble.length;
  // (one map-sized field alone: the unbudgeted loops would plant 32 times as many)
  const one = grow([{ x: 0, z: 0, w: tm.width, h: tm.depth, kind: 'wheat' }]).wheat.length;
  expect(n > 0 && n <= CROP_BUDGET, `32 map-sized fields plant at most ${CROP_BUDGET} crops (${n})`);
  const all = [...big.wheat, ...big.stubble, ...off.wheat, ...off.stubble];
  const outside = all.filter((p) => !(p.x >= 0 && p.z >= 0 && p.x <= tm.width && p.z <= tm.depth)).length;
  expect(outside === 0, `every crop on the map (${outside} off it)`);
  expect(off.wheat.length === 0, `no crop from the fields off the map (${off.wheat.length})`);
  // (the corner field clipped to [0, 6]²: rows from 0.25, plants from 0.15 — 12 rows of 20 at most)
  const corner = off.stubble.length;
  expect(corner > 0 && corner <= 240 && off.stubble.every((p) => p.x < 6.2 && p.z < 6.2), `the corner field clipped to the map (${corner})`);
  expect(ms < 4000, `the hostile fields in ${ms} ms`);
  return JSON.stringify({ n, budget: CROP_BUDGET, one, unbudgeted: one * 32, outside, corner, ms, failed });
}

/** SeasonLook.js's FROZEN_MAP colours (review EV-74). */
const FROZEN_MAP_COLOURS = ['#dfe8f4', '#cad6ea', '#c2d0e4', '#d4dff0', '#b4c4dc', '#7d8fbe', '#a6b4cc', '#c6d2e6', '#9aa6be', '#cfe8f0'];

/**
 * The minimap's base (review EV-74): the share of its pixels in the frozen palette and in G's own
 * class colours; `frozen` says which one should hold (more than a third of the map, the other none).
 * @param {boolean} frozen
 */
export async function mapTint(frozen) {
  await sleep(300);
  const { mapColors } = await import('../src/engine/ui/art/minimap.js');
  const c = G().game.ui.minimap._base;
  if (!expect(!!c && c.width > 0, 'the minimap has a base')) return JSON.stringify({ failed });
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  const hex = (i) => '#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
  const own = new Set(Object.entries(mapColors()).filter(([k]) => k !== ' ').map(([, v]) => String(v).toLowerCase()));
  const ice = new Set(FROZEN_MAP_COLOURS);
  let n = 0, inIce = 0, inOwn = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 255) continue;
    n++;
    const h = hex(i);
    if (ice.has(h)) inIce++;
    else if (own.has(h)) inOwn++;
  }
  const r = { ice: Math.round((inIce / n) * 1000) / 1000, own: Math.round((inOwn / n) * 1000) / 1000 };
  if (frozen) expect(r.ice > 0.33 && r.own < 0.02, `the frozen minimap in snow and ice (${JSON.stringify(r)})`);
  else expect(r.ice < 0.02 && r.own > 0.33, `the minimap in its own colours again (${JSON.stringify(r)})`);
  return JSON.stringify({ ...r, w: c.width, h: c.height, failed });
}

/**
 * The aurora's light: at night `uAurora` follows the level's strength, the hemisphere fill and the
 * fog colour leave the palette's (the drift), and it eases to 0 when the environment loses it.
 */
export async function auroraLight() {
  const g = G();
  const game = g.game;
  const L = g.lighting;
  const before = L.hemi.color.clone();
  await gameSleep(1);
  const a = L.sky.uniforms.uAurora.value;
  expect(a > 0.5, `the sky's aurora at night (${a})`);
  // the same frame's palette colours without the season: the lighting recomputes them first
  const season = game.season;
  game.season = null;
  await gameSleep(0.2);
  const plain = { hemi: L.hemi.color.clone(), fog: L.fog.color.clone() };
  game.season = season;
  await gameSleep(0.2);
  const lit = { hemi: L.hemi.color.clone(), fog: L.fog.color.clone() };
  const d = (p, q) => Math.abs(p.r - q.r) + Math.abs(p.g - q.g) + Math.abs(p.b - q.b);
  expect(d(plain.hemi, lit.hemi) > 0.01 && d(plain.fog, lit.fog) > 0.005, 'the aurora tints the hemisphere fill and the fog');
  // the environment loses its aurora (a state would): it eases out
  const env = game.envNow;
  game.envNow = Object.freeze({ ...env, aurora: 0 });
  await gameSleep(6);
  const after = L.sky.uniforms.uAurora.value;
  expect(after < 0.05, `the aurora eased out (${after})`);
  game.envNow = env;
  await gameSleep(4);
  return JSON.stringify({ a, after, back: L.sky.uniforms.uAurora.value, plain: plain.hemi.getHexString(), lit: lit.hemi.getHexString(), before: before.getHexString(), failed });
}

// ---------------------------------------------------------------------------------------------
// The page (sandbox/seasons.html)
// ---------------------------------------------------------------------------------------------

async function page() {
  const root = document.getElementById('seasons-page');
  if (!root) return;
  const params = new URLSearchParams(location.search);
  const { saveLocalLevel } = await import('../src/engine/level/LevelStorage.js');
  const { normalizeLevel } = await import('../src/engine/level/LevelFormat.js');
  const play = (name) => {
    const c = CASES[name];
    const frozen = params.get('frozen') === '1';
    const slot = saveLocalLevel(`seasons-${name}${frozen ? '-frozen' : ''}`, normalizeLevel(seasonPlot({ ...c, frozen })).level);
    location.href = `../game.html?level=local:${slot}&autostart=1&look=cinematic`;
  };
  if (params.has('case') && Object.hasOwn(CASES, params.get('case'))) { play(params.get('case')); return; }
  const { TextureLibrary } = await import('../src/engine/pixel/Textures.js');
  const { createPropSprite } = await import('../src/engine/pixel/PropSprites.js');
  const { loadSeasonKit } = await import('../src/engine/world/SeasonKit.js');
  await loadSeasonKit();
  const { SEASON_SPRITE_KINDS } = await import('../src/engine/pixel/SeasonSprites.js');
  const scale = Number(params.get('scale') ?? 3);
  const lib = new TextureLibrary({ seed: 1337 });
  const t0 = performance.now();
  for (const n of [...SEASON_TEXTURES, ...SEASON_TREE_TEXTURES]) lib.pixels(n);
  const ms = performance.now() - t0;
  const el = (tag, attrs = {}, ...kids) => { const e = Object.assign(document.createElement(tag), attrs); e.append(...kids); return e; };
  const tiled = (src, tiles, z, checker = false) => {
    const c = el('canvas', { width: src.width * tiles * z, height: src.height * tiles * z, className: checker ? 'checker' : '' });
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    for (let ty = 0; ty < tiles; ty++) for (let tx = 0; tx < tiles; tx++) g.drawImage(src, tx * src.width * z, ty * src.height * z, src.width * z, src.height * z);
    return c;
  };
  const section = (title, names, alpha) => {
    root.append(el('h2', {}, title));
    const grid = el('div', { className: 'grid' });
    for (const n of names) {
      const p = lib.pixels(n);
      const m = lib.meta(n);
      const z = m.px[0] <= 16 ? scale * 3 : m.px[0] <= 32 ? scale * 2 : scale;
      const card = el('div', { className: 'card' }, el('div', { className: 'row' }, tiled(p.color.toCanvas(), alpha ? 1 : 2, z, alpha), tiled(p.normal.toCanvas(), 1, Math.max(1, z >> 1))));
      card.append(el('div', { className: 'lbl' }, n, el('span', {}, ` ${m.px[0]}×${m.px[1]}px · ${m.units[0]}×${m.units[1]}u`)));
      grid.append(card);
    }
    root.append(grid);
  };
  section(`Season textures (${SEASON_TEXTURES.length}, painted with the trees' in ${ms.toFixed(0)} ms)`, SEASON_TEXTURES, false);
  section(`Season trees' textures (${SEASON_TREE_TEXTURES.length})`, SEASON_TREE_TEXTURES, true);
  root.append(el('h2', {}, `Ground sprites (${SEASON_SPRITE_KINDS.length})`));
  const sg = el('div', { className: 'grid' });
  for (const k of SEASON_SPRITE_KINDS) {
    const s = createPropSprite(k, { seed: 7 });
    const c = el('canvas', { width: s.width * scale * 2, height: s.height * scale * 2, className: 'checker' });
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(s.canvas, 0, 0, c.width, c.height);
    sg.append(el('div', { className: 'card' }, c, el('div', { className: 'lbl' }, k, el('span', {}, ` ${s.width}×${s.height}`))));
    s.dispose();
  }
  root.append(sg);
  root.append(el('h2', {}, 'The plots in the game (cinematic look)'));
  const links = el('div', { className: 'grid' });
  for (const name of Object.keys(CASES)) {
    const a = el('button', { textContent: `${name} (${CASES[name].hour} h)` });
    a.onclick = () => play(name);
    links.append(a);
  }
  root.append(links);
  /** @type {any} */ (window).__seasons = { textures: SEASON_TEXTURES, trees: SEASON_TREE_TEXTURES, sprites: [...SEASON_SPRITE_KINDS], ms };
}

page();
