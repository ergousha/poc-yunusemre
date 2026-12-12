/**
 * Sandbox: a small sky level built in the page and played in the game (docs/contracts/SKY_CITY.md
 * §6.6, §9) — the builders' in-game test bed while Aurelis is being made.
 *
 * `skyWorldLevel()` builds a 72 × 60 sky level in memory: three islands floating over the void —
 *  - the Arrival Terrace (south, level 12: the spawn, a plaza with a fountain, statues, banners,
 *    planters with cypresses, a rotunda and a gazebo, the three villas, an arcade, a marble
 *    balustrade along its south rim over the void, a lookout vista);
 *  - the Sanctum (north, level 12: the cathedral with a light beam from its central spire and a
 *    halo round it, a spire with a crown of runes and a bell tower at its front corners, a
 *    colonnade, the gate at the viaduct's end, a star rune on the floor, an orb statue, a banner,
 *    an urn, and a canal running south off the island's edge into a fall of 30 units);
 *  - the Heights (east: a lower terrace at level 12, marble stairs up to a terrace at level 16
 *    with the observatory under a gyre of halos, an obelisk, a shrine, a sigil with a crystal
 *    floating over it, balustrades along its edge, a colonnade; a pond spilling off its east edge);
 *  - two marble viaducts at deck y 6 (`opts.style: 'viaduct'`, arch 0), the magic circle and a
 *    pendant crystal hanging in the void between the islands, the five kinds of floating islets
 *    round them, a vista on the north viaduct;
 *  - `environment.sky` with its clouds, underside, distant islands and peaks; the legend's own
 *    characters (§4.5); three robed citizens, birds, a sparkle area; a region per island.
 * Every sky type and kind is there at least once. The level is normalised (`normalizeLevel`;
 * its warnings and any object standing over the void that should not are logged).
 *
 * The page (sandbox/sky_world.html) stores it in the browser slot `skytest` (LevelStorage
 * `saveLocalLevel`, as the editor's local slots) and goes on to
 * `game.html?level=local:skytest&autostart=1` plus the page's own query (e.g. `?look=cinematic`,
 * `&fixedstep=1`):
 *   npm run check -- --page=sandbox/sky_world.html --query= --out=x --wait=9000
 * The module exports `skyWorldLevel()`, `SKY_WORLD_SLOT`, `SKY_WORLD_SPOTS` (named places: world
 * points for `__game.teleport`) and `storeSkyWorld()`; it navigates only on its own page.
 */
import { createEmptyLevel, defaultLegend, levelToChar, normalizeLevel, addObject } from '../src/engine/level/LevelFormat.js';
import { saveLocalLevel } from '../src/engine/level/LevelStorage.js';
import { hash2 } from '../src/engine/utils/math.js';

/** The browser slot the level is stored in (`game.html?level=local:skytest`). */
export const SKY_WORLD_SLOT = 'skytest';

const W = 72;
const D = 60;

/** The islands: centre, radii (a rounded superellipse, a few gentle lobes), level. */
const ISLANDS = Object.freeze({
  arrival: { cx: 24, cz: 46, rx: 16, rz: 10.5, level: 12, seed: 3 },
  sanctum: { cx: 24, cz: 15, rx: 16, rz: 10, level: 12, seed: 5 },
  heights: { cx: 56, cz: 30, rx: 10, rz: 20, level: 12, seed: 7 },
});
/** The Heights' upper terrace: the rows north of this are at level 16; its stairs. */
const UPPER_ROW = 28;
const STAIRS = { i0: 54, i1: 57 };
/** The Sanctum's canal (two columns) and the Heights' pond. */
const CANAL = { i0: 10, i1: 11, j0: 12 };
const POND = { i0: 62, i1: 65, j0: 40, j1: 42 };

/**
 * Named places of the level (world x, z): where builders stand the player (`__game.teleport`).
 * @type {Readonly<Record<string, [number, number]>>}
 */
export const SKY_WORLD_SPOTS = Object.freeze({
  spawn: [24, 52.5],
  plaza: [24, 47.5],
  viaductNorth: [24, 31],
  sanctum: [24, 22],
  cathedralFront: [26, 21.5],
  canal: [13, 20],
  viaductEast: [43, 44.5],
  heightsLower: [56, 36],
  heightsUpper: [56, 25.5],
  lookout: [24, 55.3],
});

/** The legend's own characters (SKY_CITY.md §4.5): sky textures on the built-in looks and new ones. */
function skyLegend() {
  const L = defaultLegend();
  // lawns: the grass entries with rock sides and a mossy lip (grass tufts and brims stay)
  for (const ch of ['g', 'G', 'f']) L[ch] = { ...L[ch], side: 'sky_rock', lip: 'sky_lip' };
  // marble stairs
  for (const ch of ['^', 'v', '>', '<']) L[ch] = { ...L[ch], top: 'sky_paving', side: 'sky_marble', riser: 'sky_marble' };
  // canals and pools with marble walls
  L['~'] = { ...L['~'], side: 'sky_marble' };
  L.o = { ...L.o, side: 'sky_marble' };
  Object.assign(L, {
    M: { top: 'sky_paving', side: 'sky_rock', lip: 'sky_marble_lip', walkable: true },
    N: { top: 'sky_paving', side: 'sky_marble', lip: 'sky_marble_lip', walkable: true },
    P: { top: 'sky_plaza', side: 'sky_marble', lip: 'sky_marble_lip', walkable: true },
    I: { top: 'sky_inlay', side: 'sky_marble', lip: 'sky_marble_lip', walkable: true },
    W: { top: 'sky_paving', side: 'sky_marble', lip: 'sky_marble_lip', walkable: false },
  });
  return L;
}

/**
 * The sky test level (not normalised: `storeSkyWorld` normalises it).
 * @returns {any}
 */
export function skyWorldLevel() {
  const L = createEmptyLevel({ name: 'Sky World', width: W, depth: D, fill: ' ', level: 0, border: 0 });
  L.subtitle = 'A sky city test bed';
  L.description = 'Three islands over the clouds, every sky type and kind (sandbox/sky_world.js).';
  L.legend = skyLegend();
  /** @type {string[][]} */
  const T = Array.from({ length: D }, () => Array(W).fill(' '));
  /** @type {number[][]} */
  const H = Array.from({ length: D }, () => Array(W).fill(0));
  /** @type {(string|null)[][]} which island a tile belongs to */
  const owner = Array.from({ length: D }, () => Array(W).fill(null));
  // ---- the islands' outlines
  for (const [id, s] of Object.entries(ISLANDS)) {
    for (let j = 0; j < D; j++) {
      for (let i = 0; i < W; i++) {
        const dx = (i + 0.5 - s.cx) / s.rx;
        const dz = (j + 0.5 - s.cz) / s.rz;
        const a = Math.atan2(dz, dx);
        const lobe = 1 + 0.07 * Math.sin(a * 5 + s.seed) + 0.04 * Math.sin(a * 9 + s.seed * 2);
        if (dx ** 4 + dz ** 4 < lobe) {
          owner[j][i] = id;
          T[j][i] = 'N';
          H[j][i] = s.level;
        }
      }
    }
  }
  const land = (i, j) => i >= 0 && j >= 0 && i < W && j < D && T[j][i] !== ' ';
  const voidAt = (i, j) => !land(i, j);
  const set = (i, j, ch, lv) => { T[j][i] = ch; H[j][i] = lv; };
  // ---- the Heights: the upper terrace (level 16) north of UPPER_ROW, the stairs up to it
  for (let j = 0; j < UPPER_ROW; j++) for (let i = 0; i < W; i++) if (owner[j][i] === 'heights') H[j][i] = 16;
  for (let k = 0; k < 4; k++) {
    const j = UPPER_ROW + k; // 28 (level 15) … 31 (level 12): rising north
    for (let i = STAIRS.i0; i <= STAIRS.i1; i++) set(i, j, '^', 15 - k);
  }
  // ---- the Sanctum's canal: south from j0 to the island's edge (both columns end on one row)
  const lastRow = (i, id) => { let j = D - 1; while (j >= 0 && owner[j][i] !== id) j--; return j; };
  const canalEnd = Math.min(lastRow(CANAL.i0, 'sanctum'), lastRow(CANAL.i1, 'sanctum'));
  for (let i = CANAL.i0; i <= CANAL.i1; i++) {
    for (let j = CANAL.j0; j <= canalEnd; j++) set(i, j, '~', 11);
    for (let j = canalEnd + 1; j < D; j++) if (owner[j][i] === 'sanctum') { set(i, j, ' ', 0); owner[j][i] = null; }
  }
  // ---- the Heights' pond, spilling off its east edge (the tiles east of it are void)
  for (let j = POND.j0; j <= POND.j1; j++) {
    for (let i = POND.i0; i <= POND.i1; i++) { set(i, j, 'o', 11); owner[j][i] = 'heights'; }
    for (let i = POND.i1 + 1; i < W; i++) { set(i, j, ' ', 0); owner[j][i] = null; }
  }
  // ---- surfaces: rims (a void neighbour) — lawns on the Arrival Terrace, rock-sided marble on the
  // others — the plaza and the gold-inlay axis on the Arrival Terrace, a lawn corner
  const rim = (i, j) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([di, dj]) => voidAt(i + di, j + dj));
  for (let j = 0; j < D; j++) {
    for (let i = 0; i < W; i++) {
      const id = owner[j][i];
      if (!id || T[j][i] !== 'N') continue;
      if (id === 'arrival') {
        const pd = Math.hypot(i + 0.5 - 24, j + 0.5 - 45.5);
        if (rim(i, j)) T[j][i] = hash2(i, j, 11) < 0.25 ? 'G' : 'g';
        else if (pd < 4.6) T[j][i] = 'P';
        else if ((i === 23 || i === 24) && j >= 36) T[j][i] = 'I';
        else if (i <= 17 && j >= 48 && hash2(i, j, 4) < 0.7) T[j][i] = 'f';
      } else if (rim(i, j)) T[j][i] = 'M';
    }
  }
  L.tiles = T.map((r) => r.join(''));
  L.heights = H.map((r) => r.map((h) => levelToChar(h)).join(''));

  // ---- environment
  L.environment = {
    ...L.environment,
    timeOfDay: 10, clock: false, weather: 'clear', border: 'none', outerScenery: false, godRays: false, fogScale: 0.55,
    sky: {
      clouds: { y: -26, cover: 0.6 },
      underside: { scale: 1.4, max: 30, seed: 3 },
      islands: [
        { x: -50, z: -30, y: -12, r: 12, seed: 1, spires: 2 },
        { x: 130, z: -50, y: -8, r: 16, seed: 2, spires: 3 },
        { x: 36, z: -110, y: -16, r: 22, seed: 3, spires: 1 },
        { x: -95, z: 50, y: -18, r: 10, seed: 4 },
        { x: 170, z: 40, y: -20, r: 14, seed: 5 },
      ],
      peaks: [
        { x: -40, z: -190, h: 10, r: 40, seed: 1 },
        { x: 110, z: -230, h: 18, r: 55, seed: 2 },
        { x: 250, z: -140, h: 4, r: 30, seed: 3 },
      ],
    },
  };
  L.spawn = { x: SKY_WORLD_SPOTS.spawn[0], z: SKY_WORLD_SPOTS.spawn[1], facing: 'up' };

  // ---- objects
  /** (addObject numbers the id; the level's own names go on after) */
  const o = (type, x, z, extra = {}) => {
    const obj = addObject(L, type, x, z, extra);
    if (extra.id) obj.id = extra.id;
    return obj;
  };
  const line = (type, id, x0, z0, x1, z1, extra = {}) => o(type, x0, z0, { id, x1, z1, ...extra });
  const rect = (type, id, minX, maxX, minZ, maxZ, extra = {}) => o(type, 0, 0, { id, minX, maxX, minZ, maxZ, ...extra });
  const R90 = Math.PI / 2;
  const firstRow = (i, id) => { let j = 0; while (j < D && owner[j][i] !== id) j++; return j; };
  const lastCol = (j, id) => { let i = W - 1; while (i >= 0 && owner[j][i] !== id) i--; return i; };
  const firstCol = (j, id) => { let i = 0; while (i < W && owner[j][i] !== id) i++; return i; };

  // the Sanctum (north)
  o('cathedral', 26, 12.5, { id: 'cathedral', rotation: 0, opts: { width: 18, depth: 12, height: 20, spires: 6, roof: 'slate', seed: 1 } });
  o('lightBeam', 26, 12.5, { id: 'beam', opts: { radius: 1.1, height: 90, lift: 0, y: 6 + 20, color: 'gold', seed: 1 } });
  o('halo', 26, 12.5, { id: 'halo_cathedral', opts: { kind: 'ring', radius: 2.2, lift: 6, y: 6 + 20 - 3.5, tilt: 8, spin: 0.25, seed: 1 } });
  o('spire', 15, 18.2, { id: 'spire_west', rotation: 0, opts: { kind: 'spire', height: 14, radius: 1.2, seed: 2 } });
  o('halo', 15, 18.2, { id: 'halo_crown', opts: { kind: 'crown', radius: 1.6, lift: 6, y: 6 + 14 - 2.5, tilt: 0, spin: -0.3, seed: 2 } });
  o('spire', 37, 21, { id: 'belltower', rotation: 0, opts: { kind: 'belltower', height: 12, radius: 1.3, seed: 3 } });
  o('arcade', 14.4, 12, { id: 'colonnade_sanctum', rotation: R90, opts: { kind: 'colonnade', length: 8, height: 4.5, depth: 1.2, seed: 1 } });
  o('arcade', 24, 23.3, { id: 'gate', rotation: 0, opts: { kind: 'gate', length: 7, height: 5.5, depth: 1.2, seed: 1 } });
  o('runeCircle', 31, 21.5, { id: 'rune_star', opts: { kind: 'star', radius: 1.8, lift: 0.06, tilt: 0, spin: 0.15, seed: 1 } });
  o('skyStatue', 19.5, 21.5, { id: 'statue_orb', rotation: 0, opts: { kind: 'orb', height: 3.2, seed: 1 } });
  o('skyBanner', 30.5, 23.6, { id: 'banner_sanctum', rotation: 0, opts: { kind: 'pole', height: 5, color: 'blue', seed: 1 } });
  o('planter', 34, 23.4, { id: 'urn', rotation: 0, opts: { kind: 'urn', width: 1.6, flowers: 'gold', seed: 1 } });
  // its canal's fall into the void (30 u)
  o('waterfall', (CANAL.i0 + CANAL.i1 + 1) / 2, canalEnd + 1, { id: 'fall_canal', width: 2, facing: 'S', drop: 30 });

  // the north viaduct: Sanctum → Arrival Terrace along x 24, deck y 6, flat
  const zN = lastRow(24, 'sanctum') + 0.5;
  const zS = firstRow(24, 'arrival') + 0.5;
  line('bridge', 'viaduct_north', 24, zN, 24, zS, { deckY: 6, opts: { width: 4, arch: 0, style: 'viaduct' } });
  // in the void between them: the magic circle under the deck, a pendant crystal hanging
  o('runeCircle', 24, (zN + zS) / 2, { id: 'rune_ring', opts: { kind: 'ring', radius: 3.5, lift: 0.06, y: 0.5, tilt: 0, spin: 0.1, seed: 2 } });
  o('skyCrystal', 31, (zN + zS) / 2 - 1, { id: 'crystal_pendant', opts: { kind: 'pendant', height: 4, lift: 2.5, y: 1, spin: 0.2, seed: 2 } });

  // the Arrival Terrace (south)
  o('planter', 24, 45.5, { id: 'fountain', rotation: 0, opts: { kind: 'fountain', width: 3, flowers: 'white', seed: 1 } });
  o('skyStatue', 20, 45.5, { id: 'statue_staff', rotation: R90, opts: { kind: 'staff', height: 3.2, seed: 2 } });
  o('skyStatue', 28, 45.5, { id: 'statue_prayer', rotation: -R90, opts: { kind: 'prayer', height: 3.2, seed: 3 } });
  o('skyBanner', 21.4, 38, { id: 'banner_w', rotation: 0, opts: { kind: 'pole', height: 4.5, color: 'blue', seed: 2 } });
  o('skyBanner', 26.6, 38, { id: 'banner_e', rotation: 0, opts: { kind: 'pole', height: 4.5, color: 'white', seed: 3 } });
  o('skyBanner', 19, 50.5, { id: 'banner_pair', rotation: 0, opts: { kind: 'pair', height: 4, color: 'gold', seed: 4 } });
  o('planter', 20, 41.5, { id: 'planter_box', rotation: 0, opts: { kind: 'box', width: 1.6, flowers: 'red', seed: 2 } });
  o('planter', 28, 41.5, { id: 'planter_round', rotation: 0, opts: { kind: 'round', width: 1.6, flowers: 'blue', seed: 3 } });
  o('tree', 20, 41.5, { id: 'cypress_w', collider: false, opts: { kind: 'cypress', height: 4.5, seed: 3 } });
  o('tree', 28, 41.5, { id: 'cypress_e', collider: false, opts: { kind: 'cypress', height: 4.2, seed: 4 } });
  o('villa', 14, 39.6, { id: 'villa_tower', rotation: 0, opts: { kind: 'tower', width: 4, depth: 4, height: 9, seed: 1 } });
  o('villa', 34, 46, { id: 'villa_domed', rotation: 0, opts: { kind: 'domed', width: 4.5, depth: 4.5, height: 7, seed: 2 } });
  o('villa', 15, 52, { id: 'villa_hall', rotation: 0, opts: { kind: 'hall', width: 6, depth: 3.5, height: 5.5, seed: 3 } });
  o('skyBanner', 16.9, 53.8, { id: 'banner_wall', rotation: 0, opts: { kind: 'wall', height: 3.6, color: 'blue', seed: 5 } });
  o('pavilion', 33, 39.6, { id: 'rotunda', rotation: 0, opts: { kind: 'rotunda', radius: 2.4, height: 5.5, seed: 1 } });
  o('pavilion', 33, 52, { id: 'gazebo', rotation: 0, opts: { kind: 'gazebo', radius: 2, height: 4.2, seed: 2 } });
  o('arcade', 14.5, 46, { id: 'arcade_west', rotation: R90, opts: { kind: 'arcade', length: 6, height: 4, depth: 1.2, seed: 2 } });
  // a marble balustrade along the south rim (over land: 0.35 inside the nearest edge)
  {
    let edge = Infinity;
    for (let i = 16; i <= 32; i++) edge = Math.min(edge, lastRow(i, 'arrival') + 1);
    line('fence', 'balustrade_south', 16, edge - 0.35, 32, edge - 0.35, { opts: { style: 'balustrade' } });
  }

  // the east viaduct: Arrival Terrace → the Heights along z 44.5
  {
    const j = 44;
    const xW = lastCol(j, 'arrival') + 0.5;
    const xE = firstCol(j, 'heights') + 0.5;
    line('bridge', 'viaduct_east', xW, j + 0.5, xE, j + 0.5, { deckY: 6, opts: { width: 3, arch: 0, style: 'viaduct' } });
  }

  // the Heights (east): upper terrace at level 16 (y 8), lower at 12
  o('spire', 56, 16, { id: 'observatory', rotation: 0, opts: { kind: 'observatory', height: 14, radius: 2, seed: 4 } });
  o('halo', 56, 16, { id: 'halo_gyre', opts: { kind: 'gyre', radius: 3, lift: 6, y: 8 + 14 + 2.5, tilt: 12, spin: 0.35, seed: 3 } });
  o('spire', 50, 22, { id: 'obelisk', rotation: 0, opts: { kind: 'obelisk', height: 9, radius: 0.8, seed: 5 } });
  o('pavilion', 61, 20, { id: 'shrine', rotation: 0, opts: { kind: 'shrine', radius: 2, height: 4.5, seed: 3 } });
  o('runeCircle', 56, 24, { id: 'rune_sigil', opts: { kind: 'sigil', radius: 2.4, lift: 0.06, tilt: 0, spin: 0.1, seed: 3 } });
  o('skyCrystal', 56, 24, { id: 'crystal_obelisk', opts: { kind: 'obelisk', height: 3, lift: 2.5, spin: 0.3, seed: 1 } });
  o('skyCrystal', 62, 34, { id: 'crystal_cluster', opts: { kind: 'cluster', height: 2.4, lift: 1.5, spin: 0.25, seed: 3 } });
  o('arcade', 50.4, 30, { id: 'colonnade_heights', rotation: 0, opts: { kind: 'colonnade', length: 6, height: 4.5, depth: 1.2, seed: 3 } });
  o('planter', 52, 36, { id: 'planter_white', rotation: 0, opts: { kind: 'round', width: 1.6, flowers: 'white', seed: 4 } });
  o('planter', 60, 36.5, { id: 'planter_green', rotation: 0, opts: { kind: 'box', width: 2.2, flowers: 'green', seed: 5 } });
  // balustrades along the upper terrace's edge, either side of the stairs
  line('fence', 'balustrade_upper_w', firstCol(UPPER_ROW - 1, 'heights') + 0.6, UPPER_ROW - 0.35, STAIRS.i0 - 0.2, UPPER_ROW - 0.35, { opts: { style: 'balustrade' } });
  line('fence', 'balustrade_upper_e', STAIRS.i1 + 1.2, UPPER_ROW - 0.35, lastCol(UPPER_ROW - 1, 'heights') + 0.4, UPPER_ROW - 0.35, { opts: { style: 'balustrade' } });
  // the pond's fall off the east edge (24 u)
  o('waterfall', POND.i1 + 1, (POND.j0 + POND.j1 + 1) / 2, { id: 'fall_pond', width: 2, facing: 'E', drop: 24 });

  // floating islets in the void round the islands (absolute heights)
  o('floatingIsle', 4, 31, { id: 'isle_grass', opts: { kind: 'grass', radius: 2.5, depth: 4, lift: -6, y: -1, bob: 0.3, fall: false, seed: 1 } });
  o('floatingIsle', 43, 30, { id: 'isle_garden', opts: { kind: 'garden', radius: 2, depth: 4, lift: -6, y: 2, bob: 0.25, fall: true, seed: 2 } });
  o('floatingIsle', 68, 6, { id: 'isle_shrine', opts: { kind: 'shrine', radius: 2.5, depth: 5, lift: -6, y: 3, bob: 0.35, fall: false, seed: 3 } });
  o('floatingIsle', 44, 56, { id: 'isle_ruin', opts: { kind: 'ruin', radius: 2.2, depth: 4, lift: -6, y: -2, bob: 0.2, fall: false, seed: 4 } });
  o('floatingIsle', 4, 10, { id: 'isle_crystal', opts: { kind: 'crystal', radius: 2, depth: 4, lift: -6, y: 4, bob: 0.3, fall: false, seed: 5 } });

  // people, birds, a sparkle of magic
  const robe = { outfit: { top: 'white', bottom: 'white', accent: 'gold', style: 'robe', shirt: 'white' }, cape: { color: 'blue', style: 'cape', lining: 'gold' }, gear: { glasses: false, book: false, sash: 'gold', boots: 'cream' } };
  o('npc', 22.5, 48.5, { id: 'citizen_1', name: 'Citizen', preset: 'scholar', wander: 2, spec: robe, dialogue: ['The clouds are calm today.'] });
  o('npc', 26, 43, { id: 'citizen_2', name: 'Votary', preset: 'cleric', wander: 1.5, spec: { female: true, outfit: { top: 'white', bottom: '#3d5fb4', accent: 'gold', style: 'dress' }, hat: 'circlet', gear: { apron: false } }, dialogue: ['Mind the edge.'] });
  o('npc', 22, 21.8, { id: 'warden', name: 'Warden', preset: 'guard', behaviour: 'post', facing: 'down', spec: { outfit: { top: 'white', bottom: '#2a3d86', accent: 'gold', style: 'tabard', shirt: 'metal' }, cape: { color: '#2a3d86', style: 'cape', lining: 'gold' } }, dialogue: ['The Sanctum lies beyond.'] });
  o('critters', 11.5, 47, { id: 'birds', kind: 'bird', count: 4, radius: 2 });
  o('emitter', 56, 24, { id: 'sparkle_heights', preset: 'sparkle', size: [5, 3, 5], count: 16, dy: 2, params: { color: '#ffe7a0', hdr: 2.2 } });

  // camera vistas: the north viaduct's view of the cathedral, the lookout over the south rim
  rect('vista', 'vista_viaduct', 21, 27, zN + 0.5, zS - 0.5, { name: 'Viaduct', pitch: 14, distance: 36, lift: 6, fov: 38, blend: 3, dof: 0.5 });
  rect('vista', 'vista_lookout', 14, 34, 54.6, 57, { name: 'Lookout', pitch: 58, distance: 40, blend: 2 });
  // regions (smallest first)
  rect('region', 'region_heights', 44, 68, 8, 52, { name: 'The Heights', sub: 'The observatory' });
  rect('region', 'region_sanctum', 6, 42, 3, 27, { name: 'The Sanctum', sub: 'The cathedral' });
  rect('region', 'region_arrival', 6, 42, 33, 59, { name: 'The Arrival Terrace', sub: 'Sky World' });

  // (a check for the builders: a point prop standing over the void that should stand on land)
  const FLOATING = new Set(['halo', 'skyCrystal', 'runeCircle', 'lightBeam', 'floatingIsle', 'waterfall', 'emitter', 'critters']);
  for (const ob of L.objects) {
    if (!Number.isFinite(ob.x) || FLOATING.has(ob.type)) continue;
    if (!land(Math.floor(ob.x), Math.floor(ob.z))) console.warn(`[sky world] ${ob.type} "${ob.id}" stands over the void at (${ob.x}, ${ob.z})`);
  }
  return L;
}

/**
 * Normalise the sky test level and store it in the browser slot (`SKY_WORLD_SLOT`); its
 * normalisation warnings are logged.
 * @returns {{ slot: string, warnings: string[], level: any }}
 */
export function storeSkyWorld() {
  const { level, warnings } = normalizeLevel(skyWorldLevel());
  for (const w of warnings) console.warn('[sky world] normalizeLevel:', w);
  const slot = saveLocalLevel(SKY_WORLD_SLOT, level);
  return { slot, warnings, level };
}

// ---------------------------------------------------------------------------------------------
// The page (sandbox/sky_world.html): store the level, play it
// ---------------------------------------------------------------------------------------------

function page() {
  const root = document.getElementById('sky-world-page');
  if (!root) return;
  let stored;
  try {
    stored = storeSkyWorld();
  } catch (err) {
    root.textContent = `The sky test level could not be built: ${err?.message ?? err}`;
    throw err;
  }
  const extra = location.search.replace(/^\?/, '');
  /** @type {any} */ (window).__skyWorld = { slot: stored.slot, warnings: stored.warnings, objects: stored.level.objects.length };
  root.textContent = `Stored "${stored.slot}" (${stored.level.objects.length} objects, ${stored.warnings.length} warnings) — starting the game…`;
  location.replace(`../game.html?level=local:${stored.slot}&autostart=1${extra ? `&${extra}` : ''}`);
}

page();
