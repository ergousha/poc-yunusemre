#!/usr/bin/env node
/**
 * Builds the 128 × 128 sky-city level `public/levels/aurelis.json` — **Aurelis, "The City Above the
 * Clouds"** (docs/contracts/SKY_CITY.md §8; the design page docs/design/levels/aurelis.md) —
 * deterministically (fbm2 / hash2 only, no Math.random, no Date) with the LevelFormat /
 * ObjectCatalog helpers and the shared generator helpers of tools/lib/levelgen.mjs, then validates
 * it (tools/lib/levelcheck.mjs, with this level's routes) and prints stats and a report.
 *
 *   node tools/make-aurelis.mjs [--out=public/levels/aurelis.json] [--check] [--force] [--ascii] [--quiet] [--strict]
 *     --check  write nothing; exit 1 unless the output matches the file byte for byte
 *     --force  write the level even when checks fail (for inspection only; the exit code is still 1)
 *     --ascii  print the tile map          --quiet  no report
 *     --strict the composition rules of the level checks are errors too (the default: warnings)
 *   play it: game.html?level=aurelis   ·   edit it: editor.html?open=aurelis
 *
 * Every text carries its content-text key (`textKeys`, docs/specs/I18N.md §4.10): carried from the
 * current file at the default path (never --out), a new text's minted from the file and the text.
 *
 * A city of white marble and gold on islands floating over a sea of clouds, laid out for the camera
 * that looks north: the grandest things stand north of where one walks, fronts face south, the
 * views open across the voids between the islands. North to south:
 *   The Crystal Islets (north-west, north-east): a great floating obelisk crystal over a rune circle,
 *     a shrine, a thin beam, two springs whose falls frame the landing; the Gate of the North on the
 *     eastern islet's north rim.
 *   The Sanctum Isle (the main island): the Cathedral of the Dawn Halo on its terrace (level 16), 56
 *     tall — a forest of needles over a low body — with its belltowers, spires and needles, the Lumen
 *     (a white column of light) and the halos; the Grand Stair; the Court of Radiance between the
 *     Western and Eastern Rills, which fall off the island's south rim beside the lobes' springs; the
 *     colonnades at the terrace's foot; the Cloister and Morning Terraces; the Keelsigil (two rune
 *     circles) and the Keelstone (a great pendant crystal, its light rising to it out of the clouds)
 *     under the island.
 *   The Gardens of Aster (west): a marble parterre of lawn beds — the Cypress Walk, the flower
 *     terraces, the Pond of Aster (its fall off the south rim) under a halo, the gazebo, the east
 *     terrace's colonnade and great statue.
 *   The Athenaeum (east): the Observatory on its platform (a gyre of halos), the Court of Charts with
 *     its rune circle, the Hall of Charts, the Lumen Library, the crystal garden, the spillway's fall.
 *   The Grand Viaduct (the camera's reveal of the cathedral) south to the Arrival Terrace: the
 *     Obelisks of Morning at its foot, the statue avenue, the spring basins (falls west and east), the rotunda, the
 *     Arrival Dais (the spawn) and the south lookout.
 *   The Terraces of Dawn (south-west): white villas on podiums, gardens. The Lantern Quay
 *     (south-east): the market square under its blue-and-white awnings, the Lantern Arcade, the
 *     Lantern Obelisk, the Pendant Lookout.
 * Nine viaducts join the islands at level 12 (deck y 6, flat, axis-aligned); eighteen falls pour off
 * the rims from rills and spring basins; slender needles rise on every island's north rim; floating
 * islets (six lifted above the city), crystals and halos fill the voids at several depths; the
 * environment's `sky` adds the island undersides, the cloud sea at y −26, eighteen distant islands
 * (ten raised above the city, with spires) and eight peaks; eighteen camera vistas (`vista`) open
 * the views, and the title camera the panorama. The city is white marble and gold: lawn only in the
 * Gardens of Aster's beds.
 *
 * Passes (each one function below, run in this order): outlines → base → sanctum → arrival →
 * gardens → athenaeum → islets → dawn → quay → rims → the base height → viaducts → falls → props per
 * island → the needles → the void → people → signs → the paths → balustrades → critters → emitters →
 * vistas → regions → environment → normalise → key → validate → coverage → round trip → write.
 *
 * Custom legend chars (SKY_CITY.md §4.5; the sky kit's textures): g G f — the sky kit's olive lawns
 * (`sky_lawn`, f `sky_lawn_flowers`; only in the Gardens of Aster's beds: G, and f on the flower
 * terraces; g the same as G, unused) with island-rock sides and a moss lip, no fringes or brims
 * spilling onto the marble; M / N marble
 * paving (rock-sided at a rim / marble-sided inside),
 * P / Q the plaza (diamonds and gold stars), I / J the gold-inlay walks, W / X a blocked marble
 * plinth (marble / rock sides), ^ v > < marble stairs, ~ a canal flowing south, o a still pool,
 * a / e water flowing west / east — every water bed marble.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  LEVEL_FORMAT, LEVEL_VERSION, defaultLegend, normalizeLevel, validateLevel, serializeLevel, parseLevel, levelStats,
  levelToChar, charToLevel,
} from '../src/engine/level/LevelFormat.js';
import {
  SPIRE_KINDS, PAVILION_KINDS, ARCADE_KINDS, VILLA_KINDS, HALO_KINDS, CRYSTAL_KINDS, RUNE_KINDS, BEAM_COLORS,
  STATUE_KINDS, BANNER_KINDS, BANNER_COLORS, PLANTER_KINDS, FLOWER_COLORS, ISLE_KINDS,
} from '../src/engine/level/ObjectCatalog.js';
import { ownedBy } from '../src/engine/level/Owners.js';
import { hash2 } from '../src/engine/utils/math.js';
import { parseArgs, createGrid, createPlacer, normalizedChanges, canonicalObject, keyLevel, keyIssueLines, rot, r2, r3 } from './lib/levelgen.mjs';
import { checkLevel, cameraPitch, addSightlines } from './lib/levelcheck.mjs';

/** @import { XZ, Level, LevelEnvironment, LevelObject } from '../src/engine/level/types.js' */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = parseArgs(process.argv.slice(2));
if (args.out === true || args.out === '') {
  console.error('--out needs a path, e.g. --out=.check/aurelis.json');
  process.exit(2);
}
const FILE = 'public/levels/aurelis.json';
const OUT = path.resolve(root, String(args.out ?? FILE));
const log = args.quiet ? () => {} : (...a) => console.log(...a);

// =============================================================================================
// Grid, legend and the plan
// =============================================================================================

const W = 128;
const D = 128;
const NAME = 'Aurelis'; // frozen: it seeds the terrain noise
/** Terrain levels (world y = level × 0.5): water beds, the city (every viaduct's deck), podiums, terraces. */
const LV = { BED: 11, BASE: 12, STEP: 13, TIER: 14, HIGH: 16 };
/** Every viaduct's deck height: the city level (12 → y 6). */
const DECK = LV.BASE * 0.5;
/** No island tile nearer the map edge than this (the void all round). */
const MARGIN = 4;
/** The cloud sea's height (`environment.sky.clouds.y`). */
const CLOUDS_Y = -26;
/** The falls into the void: from the water surface (bed 11 + 0.35) to just above the cloud sea. */
const FALL_DROP = Math.round(LV.BED * 0.5 + 0.35 - CLOUDS_Y - 1);

const LEGEND = defaultLegend();
/** @param {string} top @param {string} side @param {object} [extra] */
const marble = (top, side, extra = {}) => ({ top, side, lip: 'sky_marble_lip', ...extra });
/** @param {object} [extra] */
const water = (extra = {}) => ({ top: 'sky_paving', side: 'sky_rock', lip: 'sky_marble_lip', water: true, walkable: false, ...extra });
/** @param {'N'|'S'|'E'|'W'} dir */
const stair = (dir) => ({ top: 'sky_paving', side: 'sky_marble', riser: 'sky_marble', stairs: dir, walkable: true });
/** @param {string} top */
const lawn = (top) => ({ top, side: 'sky_rock', lip: 'sky_lip', walkable: true, fringe: false, overhang: false });
Object.assign(LEGEND, {
  // lawns (the Gardens of Aster only): the sky kit's olive lawns — the painting's olive-khaki, never
  // the built-in grass's lime (tufts and flowers grow on g, G, f) — over island rock with a moss lip,
  // no fringes spilling onto the marble, no grassy brim over a rim
  g: lawn('sky_lawn'),
  G: lawn('sky_lawn'),
  f: lawn('sky_lawn_flowers'),
  // marble: rock-sided where a face drops to the void (an island's rim), marble-sided inside
  M: marble('sky_paving', 'sky_rock'),
  N: marble('sky_paving', 'sky_marble'),
  P: marble('sky_plaza', 'sky_rock'),
  Q: marble('sky_plaza', 'sky_marble'),
  I: marble('sky_inlay', 'sky_rock'),
  J: marble('sky_inlay', 'sky_marble'),
  W: marble('sky_paving', 'sky_marble', { walkable: false }),
  X: marble('sky_paving', 'sky_rock', { walkable: false }),
  '^': stair('N'),
  v: stair('S'),
  '>': stair('E'),
  '<': stair('W'),
  // water in marble: canals flowing south (the level's flow), still pools, channels west / east
  '~': water(),
  o: water({ flow: 0 }),
  a: water({ flow: [-0.45, 0] }),
  e: water({ flow: [0.45, 0] }),
});
/** The inner (marble-sided) chars and their rim (rock-sided) twins. */
const RIM_OF = { N: 'M', Q: 'P', J: 'I', W: 'X' };
const WATER_CHARS = new Set(['~', 'o', 'a', 'e']);

// (the void's tiles carry the city's level: the TileMap ignores a void tile's height, the level
// checks read it as the ground under a viaduct's deck)
const g = createGrid({ width: W, depth: D, fill: ' ', level: LV.BASE, zone: 'void' });
const { T, L, I, inMap } = g;
g.isWater = (i, j) => inMap(i, j) && !!LEGEND[T(i, j)]?.water;
const P = createPlacer(g);
const { add } = P;

/** The islands (ids in `ISLE`, 0 = the void). */
const ISLES = /** @type {const} */ ({ sanctum: 1, arrival: 2, gardens: 3, athenaeum: 4, isletW: 5, isletE: 6, dawn: 7, quay: 8 });
/** @type {Record<number, string>} */
const ISLE_NAME = Object.fromEntries(Object.entries(ISLES).map(([k, v]) => [v, k]));
const ISLE = new Int8Array(W * D);
/** Corridors that stay void (the viaducts' spans): no outline may grow into them. */
const KEEP_VOID = new Uint8Array(W * D);
/** Land a pass needs (landings, terraces): the outline tidying keeps it. */
const FIXED = new Uint8Array(W * D);

const isle = (i, j) => (inMap(i, j) ? ISLE[I(i, j)] : 0);
const isLand = (i, j) => isle(i, j) > 0;
/** Does a 4-neighbour of (i, j) lie in the void (or off the map)? */
const touchesVoid = (i, j) => !isLand(i + 1, j) || !isLand(i - 1, j) || !isLand(i, j + 1) || !isLand(i, j - 1);
/** Distance (tiles, Chebyshev, ≤ 6) from (i, j) to the nearest void tile. */
const voidDist = (i, j) => {
  for (let r = 1; r <= 6; r++) {
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if ((Math.abs(di) === r || Math.abs(dj) === r) && !isLand(i + di, j + dj)) return r;
  }
  return 7;
};

/**
 * Write a land tile (only on its island's land; water only where `wet`).
 * @param {number} i @param {number} j @param {string} ch @param {number|null} lvl @param {{ wet?: boolean, zn?: string }} [o]
 */
function put(i, j, ch, lvl, { wet = false, zn } = {}) {
  if (!isLand(i, j)) return;
  if (!wet && g.isWater(i, j) && !WATER_CHARS.has(ch)) return;
  g.set(i, j, ch, lvl, { zn });
}
/** @param {number} i0 @param {number} j0 @param {number} i1 @param {number} j1 @param {string} ch @param {number|null} lvl */
const fill = (i0, j0, i1, j1, ch, lvl = null) => g.rect(i0, j0, i1, j1, (i, j) => put(i, j, ch, lvl));
/** Tiles whose centre lies within r of (cx, cz). @param {(i: number, j: number, d: number) => void} fn */
function disc(cx, cz, r, fn) {
  g.rect(Math.floor(cx - r - 1), Math.floor(cz - r - 1), Math.ceil(cx + r + 1), Math.ceil(cz + r + 1), (i, j) => {
    const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz);
    if (d <= r) fn(i, j, d);
  });
}

// =============================================================================================
// 1. The islands' outlines
// =============================================================================================

/** @param {number} i0 @param {number} j0 @param {number} i1 @param {number} j1 */
function voidRect(i0, j0, i1, j1) {
  g.rect(i0, j0, i1, j1, (i, j) => { const k = I(i, j); ISLE[k] = 0; KEEP_VOID[k] = 1; FIXED[k] = 0; });
}
/** @param {number} id @param {number} i0 @param {number} j0 @param {number} i1 @param {number} j1 @param {(i: number, j: number) => boolean} [keep] */
function landRect(id, i0, j0, i1, j1, keep = null) {
  g.rect(i0, j0, i1, j1, (i, j) => {
    const k = I(i, j);
    if (KEEP_VOID[k] || (keep && !keep(i, j))) return;
    ISLE[k] = id;
    FIXED[k] = 1;
  });
}
/** A noisy ellipse of land (never over another island, a kept void or the margin). */
function landBlob(id, cx, cz, rx, rz, seed, wobble = 0.1) {
  g.blob(cx, cz, rx, rz, (i, j) => {
    const k = I(i, j);
    if (KEEP_VOID[k] || ISLE[k] || i < MARGIN || j < MARGIN || i >= W - MARGIN || j >= D - MARGIN) return;
    ISLE[k] = id;
  }, { seed, wobble, freq: 0.2 });
}
/** A disc of land the passes need (a lookout's bastion). */
function landDisc(id, cx, cz, r) {
  disc(cx, cz, r, (i, j) => { const k = I(i, j); if (!KEEP_VOID[k]) { ISLE[k] = id; FIXED[k] = 1; } });
}
/**
 * A stair flight rising one level per tile toward `dir` (g.flight), on the island only: every
 * cell, the landing below it and the tile above it must be land (a plan error otherwise).
 */
function stairs(name, i, j, dir, fromLevel, n, w = 2) {
  const [dx, dz] = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }[dir];
  const sx = dz !== 0 ? 1 : 0; const sz = dx !== 0 ? 1 : 0;
  for (let k = -1; k <= n; k++) for (let s = 0; s < w; s++) {
    if (!isLand(i + dx * k + sx * s, j + dz * k + sz * s)) throw new Error(`${name}: (${i + dx * k + sx * s}, ${j + dz * k + sz * s}) is not land`);
  }
  g.flight(name, i, j, dir, fromLevel, n, w);
}

/** The viaducts' spans (tile rects kept void) and the islands they join — see `viaducts()`. */
const SPANS = {
  grand: [58, 66, 70, 91],
  gardens: [30, 45, 37, 55],
  athenaeum: [90, 45, 97, 55],
  isletW: [16, 22, 24, 33],
  isletE: [104, 22, 112, 29],
  dawnN: [20, 80, 28, 87],
  quayN: [108, 76, 116, 87],
  dawnE: [42, 95, 49, 101],
  quayW: [78, 95, 85, 101],
};

function outlines() {
  for (const r of Object.values(SPANS)) voidRect(r[0], r[1], r[2], r[3]);
  // the Sanctum Isle: the cathedral's terrace (rounded back corners), the court, the lobes
  const S = ISLES.sanctum;
  landRect(S, 43, 9, 85, 36, (i, j) => j >= 15 || Math.hypot(i + 0.5 - (i < 64 ? 50 : 78), j + 0.5 - 15.5) <= 7.2);
  landBlob(S, 64, 40, 26, 25.5, 11, 0.08);
  landBlob(S, 64, 26, 25.5, 15, 12, 0.1);
  landBlob(S, 64, 50, 27, 15, 15, 0.08);
  landBlob(S, 42, 50, 6, 10, 13, 0.12);
  landBlob(S, 86, 50, 6, 10, 14, 0.12);
  landRect(S, 58, 59, 70, 65);
  landRect(S, 38, 47, 44, 53);
  landRect(S, 84, 47, 89, 53);
  // the lookouts' bastions on the south rim, either side; beside each, the rim squared off where a
  // lobe's spring pours
  landDisc(S, 42, 60, 3.2);
  landDisc(S, 86, 60, 3.2);
  landRect(S, 44, 61, 48, 62);
  landRect(S, 79, 61, 83, 62);
  // the Arrival Terrace
  const A = ISLES.arrival;
  landBlob(A, 64, 105, 13.5, 12.5, 21, 0.1);
  landBlob(A, 64, 114, 8, 5, 22, 0.12);
  landRect(A, 58, 92, 70, 96);
  landRect(A, 50, 95, 55, 101);
  landRect(A, 73, 95, 77, 101);
  landRect(A, 55, 96, 73, 115);
  // the Gardens of Aster
  const G = ISLES.gardens;
  landBlob(G, 18, 58, 12, 22, 31, 0.1);
  landBlob(G, 12, 45, 7, 9, 32, 0.12);
  landBlob(G, 22, 71, 8, 8, 33, 0.12);
  landRect(G, 24, 47, 29, 53);
  landRect(G, 17, 34, 23, 38);
  landRect(G, 21, 75, 27, 79);
  // the Athenaeum
  const At = ISLES.athenaeum;
  landBlob(At, 110, 53, 12, 22.5, 41, 0.1);
  landBlob(At, 115, 40, 8, 8, 42, 0.1);
  landBlob(At, 104, 67, 8, 8, 43, 0.12);
  landRect(At, 98, 47, 104, 53);
  landRect(At, 105, 30, 111, 34);
  landRect(At, 109, 71, 115, 75);
  landRect(At, 112, 34, 121, 46);
  // the Crystal Islets (either side of each landing a lobe for a spring: `ISLET_SPRINGS`)
  landBlob(ISLES.isletW, 20.5, 13.5, 7.5, 7, 51, 0.13);
  landRect(ISLES.isletW, 17, 18, 23, 21);
  landBlob(ISLES.isletE, 107.5, 13.5, 7.5, 7, 61, 0.13);
  landRect(ISLES.isletE, 105, 18, 111, 21);
  landRect(ISLES.isletE, 102, 7, 110, 9);
  for (const [id, i0, i1] of ISLET_SPRINGS) landRect(ISLES[id], i0 - 1, 16, i1 + 1, 18);
  // the Terraces of Dawn
  const Dw = ISLES.dawn;
  landBlob(Dw, 26, 103, 15, 14, 71, 0.1);
  landBlob(Dw, 16, 95, 8, 8, 72, 0.12);
  landBlob(Dw, 33, 112, 8, 6, 73, 0.12);
  landRect(Dw, 21, 88, 27, 92);
  landRect(Dw, 36, 95, 41, 101);
  for (const v of DAWN_VILLAS) landRect(Dw, v.pod[0], v.pod[1], v.pod[2], v.pod[3] + v.steps + 1);
  landDisc(Dw, 12.5, 112, 3);
  // the Lantern Quay
  const Q = ISLES.quay;
  landBlob(Q, 102, 102, 15, 13, 81, 0.1);
  landBlob(Q, 112, 110, 7, 6.5, 82, 0.12);
  landRect(Q, 86, 95, 91, 101);
  landRect(Q, 109, 88, 115, 92);
  landRect(Q, 92, 88, 99, 94);
  landDisc(Q, 114, 111, 3.4);
  tidy();
}

/** Fill notches and holes, drop one-tile spurs (the fixed land stays). */
function tidy() {
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let pass = 0; pass < 5; pass++) {
    let changed = 0;
    for (let j = 0; j < D; j++) {
      for (let i = 0; i < W; i++) {
        const k = I(i, j);
        if (KEEP_VOID[k]) continue;
        const n = N4.map(([di, dj]) => isle(i + di, j + dj));
        if (!ISLE[k]) {
          for (const id of new Set(n)) if (id && n.filter((v) => v === id).length >= 3) { ISLE[k] = id; changed++; break; }
        } else if (!FIXED[k] && n.filter((v) => v === ISLE[k]).length <= 1) { ISLE[k] = 0; changed++; }
      }
    }
    if (!changed) break;
  }
}

// =============================================================================================
// 2. Terrain: the base, then each island
// =============================================================================================

/**
 * Every island tile: level 12, white marble paving (the city is white and gold; the Gardens of
 * Aster lay their beds over it); the zone is the island's name.
 */
function base() {
  for (let j = 0; j < D; j++) {
    for (let i = 0; i < W; i++) {
      const id = isle(i, j);
      if (id) g.set(i, j, 'N', LV.BASE, { zn: ISLE_NAME[id] });
    }
  }
}

/**
 * The Gardens of Aster's formal beds: 4 × 4 tiles on a 6-tile grid squared to the Cypress Walk
 * (columns 19–21) and the cross walk — two marble paths between beds, a marble band of two tiles
 * along the rims, none by the pond, the gazebo or the south tip's spring (a bed they would cut is
 * marble) — the darker grass, or the flowers on the flower terraces. Is (i, j) in one?
 * @param {number} i @param {number} j
 */
function gardenBed(i, j) {
  const u = i <= 18 ? 18 - i : i >= 22 ? i - 22 : -1;
  const v = j - 38;
  if (u < 0 || u % 6 > 3 || ((v % 6) + 6) % 6 > 3) return false;
  // the bed's corner tiles (west of the walk its columns run west)
  const i0 = i <= 18 ? 18 - (u - (u % 6)) - 3 : 22 + (u - (u % 6));
  const j0 = j - (((v % 6) + 6) % 6);
  /** the pond and its kerb and channel, the gazebo's floor, the spring and its channel */
  const kept = (a, b) => Math.hypot(a + 0.5 - 12.5, b + 0.5 - 61) <= 5.8 || Math.hypot(a + 0.5 - 26.5, b + 0.5 - 63) <= 3.6
    || (a >= 9 && a <= 14 && b >= 65) || (a >= 14 && a <= 18 && b >= 73);
  for (let dj = 0; dj < 4; dj++) {
    for (let di = 0; di < 4; di++) {
      const a = i0 + di; const b = j0 + dj;
      if (isle(a, b) !== ISLES.gardens || voidDist(a, b) <= 1 || kept(a, b)) return false;
    }
  }
  return true;
}

/** The plan's key places (world coordinates). */
const SANCTUM = {
  /** h: the central spire's apex above the terrace (its body keeps near human scale: the eaves at 0.22 × h) */
  cathedral: { x: 64, z: 24, w: 22, d: 18, h: 56, spires: 32 },
  court: { x: 64, z: 50, r: 9.5 },
  /** the canals' columns (the Western and Eastern Rills: falls 4 wide) */
  rills: [[50, 53], [74, 77]],
  /** the springs' columns on the lobes' south rims (falls 3 wide beside the rills') and their falls' ids */
  springs: /** @type {[number, number, string][]} */ ([[45, 47, 'fall_cloister_spring'], [80, 82, 'fall_morning_spring']]),
};
/**
 * The Dawn Halo: a ring of radius r at the terrace + k × the cathedral's height, its axis leant
 * `tilt`° toward the camera (the south), dz south of the cathedral's centre.
 */
const DAWN_HALO = { k: 0.41, r: 15, tilt: 12, dz: 0 };
const ARRIVAL = { spawn: { x: 64, z: 111.5 }, dais: { x: 64, z: 111.5, r: 4 } };

/** Water down a column group from row j0 toward +z until the island ends; the rim straightened; the last water row. */
function rillSouth(i0, i1, j0, ch = '~') {
  // the shortest run of land over the group and its banks: the rim is cut straight there
  let end = D;
  for (let i = i0 - 1; i <= i1 + 1; i++) { let j = j0; while (isLand(i, j + 1)) j++; end = Math.min(end, j); }
  for (let i = i0 - 1; i <= i1 + 1; i++) for (let j = end + 1; j < end + 6 && isLand(i, j); j++) { ISLE[I(i, j)] = 0; g.set(i, j, ' ', LV.BASE); }
  for (let j = j0; j <= end; j++) for (let i = i0; i <= i1; i++) put(i, j, ch, LV.BED, { wet: true });
  return end;
}
/** Water along a row group from column i0 toward `dir` (−1 west, +1 east) to the rim; the last water column. */
function rillSide(j0, j1, i0, dir, ch) {
  let end = dir < 0 ? -1 : W;
  for (let j = j0 - 1; j <= j1 + 1; j++) {
    let i = i0;
    while (isLand(i + dir, j)) i += dir;
    end = dir < 0 ? Math.max(end, i) : Math.min(end, i);
  }
  for (let j = j0 - 1; j <= j1 + 1; j++) for (let i = end + dir; Math.abs(i - end) < 6 && isLand(i, j); i += dir) { ISLE[I(i, j)] = 0; g.set(i, j, ' ', LV.BASE); }
  for (let i = i0; dir < 0 ? i >= end : i <= end; i += dir) for (let j = j0; j <= j1; j++) put(i, j, ch, LV.BED, { wet: true });
  return end;
}

/** Where each fall into the void pours (filled by the island passes; placed by `falls()`). */
/** @type {{ id: string, x: number, z: number, width: number, facing: 'N'|'S'|'E'|'W' }[]} */
const FALL_SPOTS = [];

/**
 * A spring by a south rim, a fall's visible source: a still basin (`o`, columns i0–i1, rows j0 and
 * j0 + 1) and its channel south from it to the rim (`rillSouth`: the rim cut straight); its fall (S).
 * @param {string} id @param {number} i0 @param {number} i1 @param {number} j0
 */
function springSouth(id, i0, i1, j0) {
  g.rect(i0, j0, i1, j0 + 1, (i, j) => put(i, j, 'o', LV.BED, { wet: true }));
  const end = rillSouth(i0, i1, j0 + 2);
  FALL_SPOTS.push({ id, x: (i0 + i1 + 1) / 2, z: end + 1, width: i1 - i0 + 1, facing: 'S' });
}

function sanctum() {
  const S = SANCTUM;
  // (the plaza, level 12, over the whole island: the base's marble; the lobes are marble terraces)
  // the cathedral's terrace (level 16): paving; the blocked plinth behind the cathedral
  g.rect(43, 6, 85, 36, (i, j) => { if (isle(i, j) === ISLES.sanctum && j <= 36) put(i, j, 'N', LV.HIGH); });
  fill(51, 6, 77, 14, 'W', LV.HIGH);
  // the lookouts' bastions on the south rim
  disc(42, 60, 3.2, (i, j) => put(i, j, 'Q', LV.BASE));
  disc(86, 60, 3.2, (i, j) => put(i, j, 'Q', LV.BASE));
  // the Grand Stair (levels 12 → 16) between its cheeks (blocked plinths at the terrace's height)
  stairs('the Grand Stair', 60, 40, 'N', LV.BASE, 4, 8);
  fill(58, 37, 59, 40, 'W', LV.HIGH);
  fill(68, 37, 69, 40, 'W', LV.HIGH);
  // the stair's foot, the walk to the viaduct, the cross walk (the Gardens ↔ the Athenaeum)
  fill(56, 41, 71, 42, 'J', LV.BASE);
  fill(61, 58, 66, 65, 'J', LV.BASE);
  fill(38, 48, S.rills[0][0] - 1, 51, 'J', LV.BASE);
  fill(S.rills[1][1] + 1, 48, 89, 51, 'J', LV.BASE);
  // the Court of Radiance
  disc(S.court.x, S.court.z, S.court.r, (i, j) => put(i, j, 'Q', LV.BASE));
  // the rills from the terrace wall to the south rim (their falls: S)
  for (const [i0, i1] of S.rills) {
    const end = rillSouth(i0, i1, 37);
    FALL_SPOTS.push({ id: i0 < 64 ? 'fall_western_rill' : 'fall_eastern_rill', x: (i0 + i1 + 1) / 2, z: end + 1, width: i1 - i0 + 1, facing: 'S' });
  }
  // the springs on the lobes' south rims, between the bastions and the rills (their falls: S, the
  // twins of the rills' — the island's two great curtains)
  for (const [i0, i1, id] of S.springs) springSouth(id, i0, i1, 57);
}

function arrival() {
  const A = ISLES.arrival;
  // marble in the middle, lawns at the rim
  g.rect(48, 90, 80, 122, (i, j) => { if (isle(i, j) === A && voidDist(i, j) > 2) put(i, j, 'N', LV.BASE); });
  fill(58, 92, 70, 96, 'N', LV.BASE);
  // the avenue (the gate → the dais) and the cross walk (the Terraces of Dawn ↔ the Lantern Quay)
  fill(61, 92, 66, 108, 'J', LV.BASE);
  fill(50, 97, 77, 99, 'J', LV.BASE);
  // the Arrival Dais (level 13; the spawn on its sigil)
  disc(ARRIVAL.dais.x, ARRIVAL.dais.z, ARRIVAL.dais.r, (i, j) => put(i, j, 'Q', LV.STEP));
  // the spring: two basins either side of the avenue, their channels to the rims (falls W, E)
  fill(56, 102, 58, 104, 'o', LV.BED);
  g.rect(56, 102, 58, 104, (i, j) => put(i, j, 'o', LV.BED, { wet: true }));
  g.rect(69, 102, 71, 104, (i, j) => put(i, j, 'o', LV.BED, { wet: true }));
  const west = rillSide(102, 104, 55, -1, 'a');
  const east = rillSide(102, 104, 72, 1, 'e');
  FALL_SPOTS.push({ id: 'fall_arrival_west', x: west, z: 103.5, width: 3, facing: 'W' });
  FALL_SPOTS.push({ id: 'fall_arrival_east', x: east + 1, z: 103.5, width: 3, facing: 'E' });
}

function gardens() {
  const G = ISLES.gardens;
  // the parterre: marble terraces with a dark lawn in each bed (planters and the cypresses' tubs on
  // the marble between)
  g.rect(0, 30, 34, 84, (i, j) => { if (isle(i, j) === G && gardenBed(i, j)) put(i, j, 'G', LV.BASE); });
  // the flower terraces (north-west): level 13 (rows 42–47) and 14 (rows ≤ 41), a flower bed in every
  // bed of the grid, marble kerbs and paths, stairs
  g.rect(4, 30, 15, 47, (i, j) => {
    if (isle(i, j) !== G) return;
    const lvl = j <= 41 ? LV.TIER : LV.STEP;
    const kerb = j === 47 || j === 41 || i === 15 || (i === 14 && j <= 41);
    put(i, j, !kerb && gardenBed(i, j) ? 'f' : 'N', lvl);
  });
  stairs('the flower stair (lower)', 9, 48, 'N', LV.BASE, 1, 2);
  stairs('the flower stair (upper)', 9, 42, 'N', LV.STEP, 1, 2);
  // the Cypress Walk (the islet viaduct → the Terraces' viaduct) and the cross walk to the Sanctum
  fill(19, 34, 21, 78, 'J', LV.BASE);
  fill(19, 76, 27, 79, 'J', LV.BASE);
  fill(17, 34, 23, 37, 'J', LV.BASE);
  fill(22, 48, 29, 51, 'J', LV.BASE);
  // the Pond of Aster (a marble kerb round it) and its channel to the south rim (its fall: S)
  disc(12.5, 61, 5.3, (i, j) => put(i, j, 'N', LV.BASE));
  disc(12.5, 61, 4.2, (i, j) => put(i, j, 'o', LV.BED, { wet: true }));
  const end = rillSouth(11, 13, 65);
  for (let j = 65; j <= end; j++) { put(10, j, 'N', LV.BASE); put(14, j, 'N', LV.BASE); }
  FALL_SPOTS.push({ id: 'fall_pond_of_aster', x: 12.5, z: end + 1, width: 3, facing: 'S' });
  // the spring at the south tip, west of the Dawn Viaduct's landing (its fall: S)
  springSouth('fall_aster_spring', 15, 17, 74);
  // the gazebo's floor
  disc(26.5, 63, 3.4, (i, j) => put(i, j, 'Q', LV.BASE));
}

function athenaeum() {
  const At = ISLES.athenaeum;
  // a marble campus with lawns at the rim
  g.rect(94, 26, 126, 80, (i, j) => { if (isle(i, j) === At && voidDist(i, j) > 2) put(i, j, 'N', LV.BASE); });
  // the observatory's platform (level 14) and its stair
  g.rect(112, 30, 122, 45, (i, j) => { if (isle(i, j) === At) put(i, j, 'N', LV.TIER); });
  stairs('the observatory stair', 115, 47, 'N', LV.BASE, 2, 2);
  // the Court of Charts, the walks (the islet viaduct, the Sanctum's, the Quay's)
  fill(103, 52, 116, 63, 'Q', LV.BASE);
  fill(107, 30, 109, 51, 'J', LV.BASE);
  fill(98, 48, 102, 51, 'J', LV.BASE);
  fill(111, 64, 113, 75, 'J', LV.BASE);
  fill(105, 30, 111, 33, 'J', LV.BASE);
  // the spillway: from the court's south edge to the rim (its fall: S)
  const end = rillSouth(104, 106, 64);
  FALL_SPOTS.push({ id: 'fall_spillway', x: 105.5, z: end + 1, width: 3, facing: 'S' });
  // the Lumen Library's reflecting basin, spilling off the south-west rim (its fall: S)
  springSouth('fall_library_spring', 99, 101, 69);
}

/** The Crystal Islets: the crystal's plaza (centre x), the shrine (x), the landing's walk (tile columns). */
const ISLETS = /** @type {const} */ ({ west: { id: ISLES.isletW, cx: 22, shrine: 16, walk: [18, 23] }, east: { id: ISLES.isletE, cx: 106, shrine: 112, walk: [105, 110] } });
/**
 * The islets' springs, either side of each landing (south of the shrine and the plaza): the island,
 * the basin's columns (rows 16–17, its channel row 18 — `springSouth`; the lobe a `landRect` round
 * them in `outlines`), the fall's id (S, 3 wide).
 * @type {[keyof typeof ISLES, number, number, string][]}
 */
const ISLET_SPRINGS = [
  ['isletW', 13, 15, 'fall_islet_west_sw'], ['isletW', 25, 27, 'fall_islet_west_se'],
  ['isletE', 100, 102, 'fall_islet_east_sw'], ['isletE', 113, 115, 'fall_islet_east_se'],
];

function islets() {
  for (const s of Object.values(ISLETS)) {
    g.rect(s.cx - 14, 4, s.cx + 14, 24, (i, j) => { if (isle(i, j) === s.id && voidDist(i, j) > 1) put(i, j, 'N', LV.BASE); });
    disc(s.cx, 13.5, 4, (i, j) => put(i, j, 'Q', LV.BASE));
    disc(s.shrine, 13.5, 2.3, (i, j) => put(i, j, 'N', LV.BASE));
    fill(s.walk[0], 17, s.walk[1], 21, 'J', LV.BASE);
  }
  // the Gate of the North's footing on the eastern islet's north rim
  fill(102, 7, 110, 9, 'N', LV.BASE);
  // the springs, their falls framing the landings
  for (const [, i0, i1, id] of ISLET_SPRINGS) springSouth(id, i0, i1, 16);
}

/**
 * The villas of the Terraces of Dawn, all in the north row (a villa hides the ground north of it
 * from the camera: there the void): their podiums (level 13, tile rect), the steps in front onto the
 * Dawn Walk.
 */
const DAWN_VILLAS = [
  { id: 'villa_lark', kind: 'tower', x: 14.5, z: 92, w: 5, d: 5, h: 10, lvl: LV.STEP, pod: [11, 89, 18, 95], stair: [14, 96], steps: 1 },
  { id: 'villa_gilt', kind: 'hall', x: 31.5, z: 91.5, w: 7, d: 4.5, h: 6.5, lvl: LV.STEP, pod: [28, 89, 35, 95], stair: [30, 96], steps: 1 },
  { id: 'villa_morning', kind: 'tower', x: 38.5, z: 91, w: 4.5, d: 4.5, h: 12, lvl: LV.STEP, pod: [36, 88, 41, 95], stair: [38, 96], steps: 1 },
];

function dawn() {
  // (marble terraces: the base's paving)
  // the Dawn Walk: the Gardens' viaduct (north) → south to the lookout; west → east under the villas
  // (the Arrival's viaduct at its east end); the garden walk along the south
  fill(23, 88, 25, 114, 'J', LV.BASE);
  fill(21, 88, 27, 90, 'J', LV.BASE);
  fill(11, 97, 41, 99, 'J', LV.BASE);
  fill(36, 100, 41, 101, 'N', LV.BASE);
  fill(12, 113, 25, 114, 'J', LV.BASE);
  fill(25, 109, 36, 110, 'J', LV.BASE);
  // the villas' podiums and their steps
  for (const v of DAWN_VILLAS) {
    const [i0, j0, i1, j1] = v.pod;
    fill(i0, j0, i1, j1, 'N', v.lvl);
    const [si, sj] = v.stair;
    stairs(`the steps of ${v.id}`, si, sj, 'N', LV.BASE, v.steps, 2);
  }
  // the fountain court on the walk, the lookout's bastion (south-west)
  disc(24, 104, 2.6, (i, j) => put(i, j, 'Q', LV.BASE));
  disc(12.5, 112, 3, (i, j) => put(i, j, 'Q', LV.BASE));
  // the springs: one south of the garden walk (its fall: S), one by the west rim (its fall: W)
  springSouth('fall_dawn_spring', 27, 29, 111);
  g.rect(13, 102, 15, 104, (i, j) => put(i, j, 'o', LV.BED, { wet: true }));
  const west = rillSide(102, 104, 12, -1, 'a');
  FALL_SPOTS.push({ id: 'fall_dawn_west', x: west, z: 103.5, width: 3, facing: 'W' });
}

function quay() {
  const Q = ISLES.quay;
  g.rect(82, 84, 124, 122, (i, j) => { if (isle(i, j) === Q && voidDist(i, j) > 2) put(i, j, 'N', LV.BASE); });
  // the market square, the walks (the Arrival's viaduct, the Athenaeum's)
  fill(93, 95, 109, 107, 'Q', LV.BASE);
  fill(86, 97, 93, 99, 'J', LV.BASE);
  fill(111, 88, 113, 96, 'J', LV.BASE);
  fill(109, 88, 115, 90, 'J', LV.BASE);
  fill(86, 95, 91, 101, 'N', LV.BASE);
  fill(87, 97, 92, 99, 'J', LV.BASE);
  // the customs house's podium (north), the Pendant Lookout (level 13) on the south-east lobe, the walk to it
  fill(92, 88, 99, 94, 'N', LV.BASE);
  disc(114, 111, 3.4, (i, j) => put(i, j, 'Q', LV.STEP));
  fill(108, 108, 110, 110, 'J', LV.BASE);
  // the market's two springs below its south side (their falls: S)
  springSouth('fall_quay_spring_west', 97, 99, 109);
  springSouth('fall_quay_spring_east', 104, 106, 109);
}

/**
 * The streets for the level checks: every walkable marble tile and the stairs (as `level:check` reads
 * a file — PATH_TOPS), but for the ground under a building (after the props).
 */
function markPaths() {
  const BUILDINGS = new Set(['cathedral', 'spire', 'villa', 'pavilion', 'arcade', 'marketStall']);
  for (let j = 0; j < D; j++) {
    for (let i = 0; i < W; i++) {
      if (!isLand(i, j) || !'MNPQIJ^v<>'.includes(T(i, j))) continue;
      if (!P.blockedAt(i + 0.5, j + 0.5, 0, (ow) => !BUILDINGS.has(ow.type))) g.pathMask[I(i, j)] = 1;
    }
  }
}

/** Marble at a rim takes its rock-sided twin (the face that drops to the void shows the strata). */
function rims() {
  for (let j = 0; j < D; j++) {
    for (let i = 0; i < W; i++) {
      const ch = T(i, j);
      if (isLand(i, j) && Object.hasOwn(RIM_OF, ch) && touchesVoid(i, j)) g.set(i, j, RIM_OF[ch], null);
    }
  }
}

// =============================================================================================
// 3. Viaducts, falls, balustrades
// =============================================================================================

/**
 * The nine viaducts (flat decks at y 6, axis-aligned; from one island's rim to the other's — the
 * bank half a tile beyond each end is land at level 12): id, ends, width, the piers' hang.
 * @type {[string, number, number, number, number, number, number][]}
 */
const VIADUCTS = [
  ['viaduct_grand', 64, 66, 64, 92, 4, 16],
  ['viaduct_gardens', 30, 49.5, 38, 49.5, 3, 10],
  ['viaduct_athenaeum', 90, 49.5, 98, 49.5, 3, 10],
  ['viaduct_islet_west', 20.5, 22, 20.5, 34, 3, 9],
  ['viaduct_islet_east', 108, 22, 108, 30, 3, 9],
  ['viaduct_dawn_north', 24, 80, 24, 88, 3, 9],
  ['viaduct_quay_north', 112, 76, 112, 88, 3, 9],
  ['viaduct_dawn_east', 42, 98, 50, 98, 3, 9],
  ['viaduct_quay_west', 78, 98, 86, 98, 3, 9],
];

function viaducts() {
  for (const [id, x0, z0, x1, z1, w, piers] of VIADUCTS) {
    P.bridge(id, x0, z0, x1, z1, w, DECK, 0, { opts: { style: 'viaduct', piers } });
  }
  // the footbridges over the rills and the Athenaeum's spillway (arched, on short piers)
  P.bridge('bridge_western_rill', 49.5, 49.5, 54.5, 49.5, 3, DECK, 0.25, { opts: { style: 'viaduct', piers: 1 } });
  P.bridge('bridge_eastern_rill', 73.5, 49.5, 78.5, 49.5, 3, DECK, 0.25, { opts: { style: 'viaduct', piers: 1 } });
  // (the spillway's spans the library's basin's channel too)
  P.bridge('bridge_spillway', 98.5, 71.5, 107.5, 71.5, 2.5, DECK, 0.25, { opts: { style: 'viaduct', piers: 1 } });
}

function falls() {
  for (const f of FALL_SPOTS) P.waterfall(f.id, f.x, f.z, f.width, f.facing, { drop: FALL_DROP, splash: false });
}

/** Is (x, z) within the approach of a bridge end (the deck's own rails take over there)? */
function nearBridgeEnd(x, z, pad = 1.2) {
  for (const { o } of P.BRIDGES) {
    const hw = (o.opts.width ?? 2) / 2 + pad;
    for (const [ex, ez] of [[o.x0, o.z0], [o.x1, o.z1]]) {
      const dx = o.x1 - o.x0; const dz = o.z1 - o.z0;
      // across the deck: hw; along it: 1.5
      const along = Math.abs((x - ex) * dx + (z - ez) * dz) / Math.hypot(dx, dz);
      const across = Math.abs((x - ex) * dz - (z - ez) * dx) / Math.hypot(dx, dz);
      if (along < 1.6 && across < hw) return true;
    }
  }
  return false;
}

/**
 * Marble balustrades along every marble edge one could step off: an island's rim over the void, a
 * terrace's edge 1 u or more above the ground beside it (runs of ≥ 2 tiles, 0.32 u in from the
 * edge) — never at a bridge end, across a fall's lip, on a lawn's mossy rim, or through a prop
 * (a run stops short of it). Placed after the props.
 */
function balustrades() {
  const IN = 0.32;
  const walkMarble = (i, j) => isLand(i, j) && 'MNPQIJ'.includes(T(i, j));
  /** a drop beyond (i, j) toward (ni, nj): the void, or ground ≥ 2 levels lower (not stairs, not water) */
  const drop = (i, j, ni, nj) => {
    if (!isLand(ni, nj)) return true;
    const ch = T(ni, nj);
    return L(i, j) - L(ni, nj) >= 2 && !LEGEND[ch]?.stairs && !LEGEND[ch]?.water;
  };
  const clear = (x, z) => !P.blockedAt(x, z, 0.16, (ow) => ow.type === 'npc' || ow.type === 'fence' || ow.type === 'bridge');
  /** @param {boolean} horizontal a run along x (edges facing ±z) @param {1|-1} side */
  const runs = (horizontal, side) => {
    const A = horizontal ? D : W; const B = horizontal ? W : D;
    for (let a = 0; a < A; a++) {
      const c = side > 0 ? a + 1 - IN : a + IN; // the fence line across the run
      let start = -1;
      const flush = (end) => {
        if (start >= 0 && end - start >= 2) {
          if (horizontal) P.fence(start + 0.12, c, end - 0.12, c, { style: 'balustrade' });
          else P.fence(c, start + 0.12, c, end - 0.12, { style: 'balustrade' });
        }
        start = -1;
      };
      for (let b = 0; b <= B; b++) {
        const i = horizontal ? b : a; const j = horizontal ? a : b;
        const ni = horizontal ? i : i + side; const nj = horizontal ? j + side : j;
        const x = horizontal ? b + 0.5 : c; const z = horizontal ? c : b + 0.5;
        const ok = b < B && walkMarble(i, j) && drop(i, j, ni, nj) && !nearBridgeEnd(x, z)
          && clear(x, z) && clear(horizontal ? x - 0.45 : x, horizontal ? z : z - 0.45) && clear(horizontal ? x + 0.45 : x, horizontal ? z : z + 0.45);
        if (ok) { if (start < 0) start = b; } else flush(b);
      }
    }
  };
  runs(true, 1); runs(true, -1); runs(false, 1); runs(false, -1);
}

// =============================================================================================
// 4. Props
// =============================================================================================

/** The ground height (world y) at a point (tile level × 0.5). */
const groundY = (x, z) => (L(Math.floor(x), Math.floor(z)) ?? 0) * 0.5;
/** The map's base (TileMap: the lowest tile − 2): the ground over the void. */
let BASE_Y = 3.5;
function computeBase() {
  let lo = Infinity;
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) if (isLand(i, j)) lo = Math.min(lo, L(i, j));
  BASE_Y = lo * 0.5 - 2;
}

/**
 * The city's one tree kind: the sky cypress (the sky kit's olive flame, the arid cypress's form;
 * the arid kit's green `cypress` would bring the set-piece kit along — `planIssues`).
 */
const CYPRESS = 'skycypress';
/** A cypress in a planter (the tree's trunk inside the planter: no collider of its own). */
function cypress(x, z, h, { kind = 'round', width = 1.3, flowers = 'red', rotation = 0 } = {}) {
  add('planter', { x, z, rotation: r3(rotation), opts: { kind, width, flowers, seed: P.nextSeed() } });
  P.tree(CYPRESS, x, z, h, { collider: false });
}
/** @param {string} kind @param {number} x @param {number} z @param {number} [h] @param {number} [rotation] */
const statue = (kind, x, z, h = 3.2, rotation = 0) => add('skyStatue', { x, z, rotation: r3(rotation), opts: { kind, height: h, seed: P.nextSeed() } });
/** @param {string} kind @param {number} x @param {number} z @param {number} [h] @param {string} [color] @param {number} [rotation] */
const banner = (kind, x, z, h = 5, color = 'blue', rotation = 0) => add('skyBanner', { x, z, rotation: r3(rotation), opts: { kind, height: h, color, seed: P.nextSeed() } });
/** The sky city's street furniture: every lamppost and signpost wears the sky kit's gilded style (SKY_CITY.md §15). */
const GILDED = Object.freeze({ style: 'gilded' });

/**
 * A floating prop at an absolute height (`opts.y`).
 * @param {'halo'|'skyCrystal'|'runeCircle'|'lightBeam'|'floatingIsle'} type @param {number} x @param {number} z @param {number} y
 * @param {Record<string, any>} o the opts (the seed: the next one unless given)
 * @param {string} [id]
 */
const floating = (type, x, z, y, o, id = undefined) => add(type, { id, x, z, opts: { ...o, y: r2(y), seed: o.seed ?? P.nextSeed() } });

function sanctumProps() {
  const C = SANCTUM.cathedral;
  const terrace = LV.HIGH * 0.5;
  add('cathedral', { id: 'cathedral_dawn_halo', x: C.x, z: C.z, rotation: 0, opts: { width: C.w, depth: C.d, height: C.h, spires: C.spires, roof: 'marble', seed: 7 } });
  // the Lumen: the white-blue column of light from the central spire's apex (exact: terrace + h);
  // the Dawn Halo, a wide tilted ring round the needles over the body, framing the façade from the
  // front; a gyre round the apex
  floating('lightBeam', C.x, C.z, terrace + C.h, { radius: 2, height: 96, lift: 0, color: 'white' }, 'beam_lumen');
  floating('halo', C.x, C.z + DAWN_HALO.dz, terrace + DAWN_HALO.k * C.h, { kind: 'ring', radius: DAWN_HALO.r, lift: 6, tilt: DAWN_HALO.tilt, spin: 0.07 }, 'halo_dawn');
  floating('halo', C.x, C.z, terrace + C.h - 3.2, { kind: 'gyre', radius: 2.8, lift: 6, tilt: 0, spin: 0.35 }, 'halo_lumen_crown');
  // the belltowers, each in its crown of lancets (still: their lines merge; the Dawn Halo and the
  // Lumen crown turn), and the front spires, needles at the terrace's corners
  for (const [x, z, kind, h, r, halo] of /** @type {[number, number, string, number, number, string][]} */ ([
    [47.5, 19.5, 'belltower', 30, 1.8, 'crown'], [80.5, 19.5, 'belltower', 30, 1.8, 'crown'],
    [46.5, 33.5, 'spire', 28, 1.2, ''], [81.5, 33.5, 'spire', 28, 1.2, ''],
  ])) {
    add('spire', { x, z, rotation: 0, opts: { kind, height: h, radius: r, seed: P.nextSeed() } });
    if (halo) floating('halo', x, z, terrace + h - 5, { kind: halo, radius: r * 1.35 + 0.4, lift: 6, tilt: 0, spin: 0 });
  }
  // the forecourt: the portal's sigil (still: it merges), statues praying either side (no banners:
  // from the front's low camera they hid a walker on the terrace behind them)
  floating('runeCircle', C.x, 35.45, terrace + 0.06, { kind: 'sigil', radius: 1.4, lift: 0.06, tilt: 0, spin: 0 });
  statue('prayer', 58.5, 34.6, 3.4);
  statue('prayer', 69.5, 34.6, 3.4);
  // the side courts: cypresses in planters along the rims, a statue
  for (const x of [44.6, 83.4]) for (const z of [12.5, 16.5, 25, 29]) cypress(x, z, 5.6, { kind: 'box', width: 1.2, flowers: 'white' });
  statue('staff', 49.5, 26.5, 3.4);
  statue('orb', 78.5, 26.5, 3.4);
  // the stair's cheeks: orb-bearers at their heads
  statue('orb', 59, 39.6, 3.6);
  statue('orb', 69, 39.6, 3.6);
  // the colonnades at the terrace's foot (west and east of the rills), banners on the cheeks' faces
  add('arcade', { id: 'colonnade_west', x: 46.6, z: 38.35, rotation: 0, opts: { kind: 'colonnade', length: 6.5, height: 5, depth: 1.6, seed: 31 } });
  add('arcade', { id: 'colonnade_east', x: 81.4, z: 38.35, rotation: 0, opts: { kind: 'colonnade', length: 6.5, height: 5, depth: 1.6, seed: 32 } });
  banner('wall', 59, 41.05, 1.8, 'blue');
  banner('wall', 69, 41.05, 1.8, 'blue');
  // the Court of Radiance: the floor's star, the crystal over it, statues, urns north, round
  // planters south, lamps (no cypresses or banners south of it: from the court's low camera they
  // hid a walker north of them)
  const K = SANCTUM.court;
  floating('runeCircle', K.x, K.z, LV.BASE * 0.5 + 0.06, { kind: 'star', radius: 6, lift: 0.06, tilt: 0, spin: 0.05 }, 'rune_court');
  floating('skyCrystal', K.x, K.z, LV.BASE * 0.5 + 3.4, { kind: 'obelisk', height: 4.6, lift: 3.4, spin: 0.25 }, 'crystal_court');
  statue('staff', 56.2, 46.6, 3.2);
  statue('staff', 71.8, 46.6, 3.2);
  for (const dx of [-1, 1]) {
    add('planter', { x: K.x + dx * 6.4, z: K.z - 6.2, rotation: 0, opts: { kind: 'urn', width: 1.2, flowers: 'gold', seed: P.nextSeed() } });
    add('planter', { x: K.x + dx * 6.4, z: K.z + 6.2, rotation: 0, opts: { kind: 'round', width: 1.4, flowers: 'red', seed: P.nextSeed() } });
  }
  P.lamp(55.2, 41.4, 'top', GILDED);
  P.lamp(72.8, 41.4, 'top', GILDED);
  P.lamp(60.2, 64.2, 'top', GILDED);
  P.lamp(67.8, 64.2, 'top', GILDED);
  // the lobes (marble terraces): cypresses in planters along the cross walk and at the corners,
  // fountains, urns; the lookouts' statues facing the void
  for (const x of [40.5, 44.5, 83.5, 87.5]) for (const z of [46.6, 52.4]) cypress(x, z, 5.4, { kind: 'round', width: 1.2, flowers: 'red' });
  add('planter', { x: 44.5, z: 55.2, rotation: 0, opts: { kind: 'fountain', width: 2.6, flowers: 'blue', seed: P.nextSeed() } });
  add('planter', { x: 83.5, z: 55.2, rotation: 0, opts: { kind: 'fountain', width: 2.6, flowers: 'blue', seed: P.nextSeed() } });
  for (const [x, z] of [[40.5, 41.5], [47, 43], [81, 43], [87.5, 41.5], [40.5, 30.5], [87.5, 30.5]]) cypress(x, z, 5.8, { kind: 'round', width: 1.2, flowers: 'white' });
  for (const [x, z] of [[47.5, 54.5], [80.5, 54.5]]) add('planter', { x, z, rotation: 0, opts: { kind: 'urn', width: 1.1, flowers: 'white', seed: P.nextSeed() } });
  statue('prayer', 42, 61.4, 3.2);
  statue('prayer', 86, 61.4, 3.2);
}

function arrivalProps() {
  // the Obelisks of Morning flank the viaduct's foot (a gate there would stand between the camera
  // and anyone on the viaduct: the camera looks north from the south)
  for (const x of [60.4, 67.6]) add('spire', { id: x < 64 ? 'obelisk_morning_west' : 'obelisk_morning_east', x, z: 94.6, rotation: 0, opts: { kind: 'obelisk', height: 8, radius: 0.85, seed: P.nextSeed() } });
  // the avenue: statues, banners
  for (const s of [-1, 1]) {
    statue('orb', 64 + s * 4.4, 100.8, 3.4);
    banner('pole', 64 + s * 4.4, 103.5, 5.5, 'blue');
    statue(s < 0 ? 'staff' : 'prayer', 64 + s * 4.4, 106.4, 3.4);
  }
  P.lamp(59.8, 96.6, 'top', GILDED);
  P.lamp(68.2, 96.6, 'top', GILDED);
  P.lamp(59.6, 109.5, 'top', GILDED);
  P.lamp(68.4, 109.5, 'top', GILDED);
  // the dais' sigil (the spawn stands on it), the rotunda, cypresses
  floating('runeCircle', ARRIVAL.dais.x, ARRIVAL.dais.z, LV.STEP * 0.5 + 0.06, { kind: 'ring', radius: 2.6, lift: 0.06, tilt: 0, spin: 0.18 }, 'rune_arrival');
  add('pavilion', { id: 'rotunda_farewells', x: 55.5, z: 110.5, rotation: 0, opts: { kind: 'rotunda', radius: 3, height: 6.5, seed: 43 } });
  for (const [x, z] of [[72.6, 106.8], [72.6, 113.8]]) cypress(x, z, 5.4, { kind: 'round', width: 1.2, flowers: 'red' });
  add('planter', { x: 73.2, z: 110.3, rotation: Math.PI / 2, opts: { kind: 'box', width: 2.2, flowers: 'white', seed: P.nextSeed() } });
}

function gardensProps() {
  // the Cypress Walk: cypresses in tubs either side, every 15 u (fewer than the lawn's old rows: the
  // grand views see them), urns of flowers between
  for (const z of [39.5, 54.5, 69.5]) {
    for (const [x, side] of [[18.1, 1], [22.9, 2]]) cypress(x, z, 6 + hash2(Math.round(z), side, 3) * 1.2, { kind: 'round', width: 1.2, flowers: 'white' });
  }
  for (const z of [44.5, 59.5, 74.5]) {
    // (none on the east side by the gazebo; none on the west by the south tip's spring)
    if (z !== 59.5) add('planter', { x: 22.9, z, rotation: 0, opts: { kind: 'urn', width: 1.1, flowers: 'gold', seed: P.nextSeed() } });
    if (z !== 74.5) add('planter', { x: 18.1, z, rotation: 0, opts: { kind: 'urn', width: 1.1, flowers: 'gold', seed: P.nextSeed() } });
  }
  // the east terrace's colonnade along the rim, facing the garden, and a great statue raising an
  // orb at its south end: the Cloister Terrace's lookout sees them in its near foreground, on the left
  add('arcade', { id: 'colonnade_aster', x: 28.3, z: 70.5, rotation: -Math.PI / 2, opts: { kind: 'colonnade', length: 5.5, height: 4.6, depth: 1.5, seed: 52 } });
  statue('orb', 27.6, 75, 6.5);
  // the Pond of Aster: a halo over it, statues on its kerb
  floating('halo', 12.5, 61, LV.BASE * 0.5 + 4.6, { kind: 'ring', radius: 3.1, lift: 4.6, tilt: 20, spin: 0.18 }, 'halo_pond');
  statue('prayer', 12.5, 55.2, 3);
  statue('orb', 17.4, 58.2, 3);
  // the gazebo, planters round it
  add('pavilion', { id: 'gazebo_aster', x: 25.5, z: 64, rotation: 0, opts: { kind: 'gazebo', radius: 2.8, height: 5.5, seed: 51 } });
  for (const [x, z, fl] of /** @type {[number, number, string][]} */ ([[22.4, 61.2, 'red'], [28.4, 61.2, 'white'], [22.4, 66.8, 'gold'], [28.4, 66.8, 'red']])) add('planter', { x, z, rotation: 0, opts: { kind: 'round', width: 1.1, flowers: fl, seed: P.nextSeed() } });
  // the flower terraces: urns and box planters on the kerbs
  for (const x of [6.5, 12.5]) add('planter', { x, z: 46.4, rotation: 0, opts: { kind: 'box', width: 2.4, flowers: 'blue', seed: P.nextSeed() } });
  add('planter', { x: 7.5, z: 40.4, rotation: 0, opts: { kind: 'box', width: 2.4, flowers: 'green', seed: P.nextSeed() } });
  add('planter', { x: 12.5, z: 39, rotation: 0, opts: { kind: 'urn', width: 1.2, flowers: 'gold', seed: P.nextSeed() } });
  // a small cypress on a lawn bed by the south tip (its trunk collides: no planter round it)
  P.tree(CYPRESS, 15.5, 71.5, 4.2);
  P.lamp(23.2, 47.2, 'top', GILDED);
  P.lamp(18.7, 76.6, 'top', GILDED);
}

function athenaeumProps() {
  const top = LV.TIER * 0.5;
  add('spire', { id: 'observatory', x: 116.5, z: 39.5, rotation: 0, opts: { kind: 'observatory', height: 19, radius: 2.6, seed: 61 } });
  floating('halo', 116.5, 39.5, top + 19 - 3.6, { kind: 'gyre', radius: 4.4, lift: 15, tilt: 12, spin: 0.16 }, 'halo_observatory');
  add('villa', { id: 'hall_of_charts', x: 102.5, z: 43, rotation: 0, opts: { kind: 'hall', width: 7, depth: 5, height: 7, seed: 62 } });
  add('villa', { id: 'lumen_library', x: 100.5, z: 66.6, rotation: 0, opts: { kind: 'hall', width: 6, depth: 4.5, height: 6.5, seed: 63 } });
  floating('runeCircle', 109.5, 57.5, LV.BASE * 0.5 + 0.06, { kind: 'ring', radius: 4, lift: 0.06, tilt: 0, spin: 0 }, 'rune_charts');
  add('planter', { x: 104.5, z: 62.4, rotation: 0, opts: { kind: 'fountain', width: 2.2, flowers: 'blue', seed: P.nextSeed() } });
  banner('pair', 105.5, 53.4, 4.5, 'white');
  add('spire', { id: 'obelisk_waymark', x: 101, z: 52.8, rotation: 0, opts: { kind: 'obelisk', height: 7, radius: 0.9, seed: 65 } });
  // the crystal garden
  // (still: a still crystal is built static but for its glow card — every wide view sees it, far)
  floating('skyCrystal', 118.5, 61.5, LV.BASE * 0.5 + 1.2, { kind: 'cluster', height: 3.4, lift: 1.2, spin: 0 });
  for (const [x, z] of [[106.5, 47.2], [110.5, 47.2]]) cypress(x, z, 5.6, { kind: 'box', width: 1.2, flowers: 'blue' });
  statue('staff', 108.2, 66.6, 3.2);
  P.lamp(106.2, 50.3, 'top', GILDED);
  P.lamp(114.2, 64.6, 'top', GILDED);
}

function isletProps() {
  for (const [name, s] of Object.entries(ISLETS)) {
    const y = LV.BASE * 0.5;
    const west = name === 'west';
    floating('runeCircle', s.cx, 13.5, y + 0.06, { kind: 'star', radius: 3.4, lift: 0.06, tilt: 0, spin: 0 });
    floating('skyCrystal', s.cx, 13.5, y + 3.6, { kind: 'obelisk', height: 6.4, lift: 3.6, spin: 0.2 }, `crystal_islet_${name}`);
    floating('halo', s.cx, 13.5, y + 6.2, { kind: west ? 'ring' : 'crown', radius: 2.4, lift: 6.2, tilt: west ? 14 : 0, spin: 0 });
    floating('lightBeam', s.cx, 13.5, y + 10.4, { radius: 0.32, height: 34, lift: 10.4, color: west ? 'gold' : 'blue' });
    if (!west) add('arcade', { id: 'gate_of_the_north', x: 106, z: 8.4, rotation: 0, opts: { kind: 'gate', length: 7, height: 7, depth: 2, seed: 41 } });
    add('pavilion', { id: `shrine_islet_${name}`, x: s.shrine, z: 13.5, rotation: 0, opts: { kind: 'shrine', radius: 1.8, height: 5, seed: west ? 71 : 72 } });
    cypress(west ? 18.5 : 101.6, west ? 9.6 : 11.6, 4.8, { kind: 'round', width: 1.1, flowers: 'white' });
  }
}

function dawnProps() {
  for (const v of DAWN_VILLAS) add('villa', { id: v.id, x: v.x, z: v.z, rotation: 0, opts: { kind: v.kind, width: v.w, depth: v.d, height: v.h, seed: P.nextSeed() } });
  add('planter', { x: 24, z: 104, rotation: 0, opts: { kind: 'fountain', width: 2.4, flowers: 'white', seed: P.nextSeed() } });
  for (const [x, z] of [[21, 101.4], [27, 101.4], [21, 106.6], [27, 106.6]]) cypress(x, z, 5.6, { kind: 'round', width: 1.2, flowers: 'red' });
  // (none south of the Morning Span's landing: from the span's low camera a cypress there hid the
  // walker crossing it)
  for (const [x, z] of [[13.5, 107], [17.5, 107.5]]) cypress(x, z, 6, { kind: 'round', width: 1.2, flowers: 'white' });
  add('pavilion', { id: 'gazebo_dawn', x: 33, z: 114, rotation: 0, opts: { kind: 'gazebo', radius: 2.5, height: 5, seed: 73 } });
  statue('prayer', 18.6, 103.8, 3);
  statue('orb', 12.5, 109.4, 3);
  // the Morning tower's banners either side of its door, on its podium (south of the span's landing
  // they stood between its camera and the walker)
  banner('pole', 36.4, 94.8, 5, 'white');
  banner('pole', 40.6, 94.8, 5, 'white');
  P.lamp(22, 96.4, 'top', GILDED);
  P.lamp(26.2, 111.6, 'top', GILDED);
}

/** The Lantern Market's stalls: x, z, the side (+1 east, −1 west) their keeper stands on, toward the middle aisle. */
const QUAY_STALLS = [[96, 98.2, 1], [106, 98.2, -1], [96, 104, 1], [106, 104, -1]];

function quayProps() {
  // the customs house (a domed villa over the square's north side)
  add('villa', { id: 'customs_house', x: 95.5, z: 91.2, rotation: 0, opts: { kind: 'domed', width: 5.5, depth: 5, height: 7.5, seed: 84 } });
  // the market: four stalls facing south, each keeper beside the counter on the aisle's side (seen,
  // unlike behind it — the camera looks over the awning), the crates on the other; the Lantern
  // Arcade along the square's north side
  for (const [x, z, side] of QUAY_STALLS) add('marketStall', { x, z, rotation: 0, opts: { cloth: 'sky_awning', width: 3, seed: P.nextSeed(), crates: side > 0 ? 'left' : 'right' } });
  add('arcade', { id: 'arcade_lantern', x: 104.5, z: 94.3, rotation: 0, opts: { kind: 'arcade', length: 9, height: 4.5, depth: 1.4, seed: 64 } });
  add('spire', { id: 'lantern_obelisk', x: 109.6, z: 106.8, rotation: 0, opts: { kind: 'obelisk', height: 8.5, radius: 1, seed: 81 } });
  for (const [x, z] of [[93.6, 95.6], [109.6, 95.6], [93.6, 107.4], [104.4, 107.6]]) P.lamp(x, z, 'top', GILDED);
  // the Pendant Lookout: the crystal hanging off the rim, its halo
  floating('skyCrystal', 117.8, 114.6, 2.4, { kind: 'pendant', height: 4.8, lift: -1.1, spin: 0.25 }, 'crystal_pendant_lookout');
  floating('halo', 117.8, 114.6, 0.6, { kind: 'ring', radius: 1.5, lift: -2.9, tilt: 0, spin: 0 });
  statue('orb', 111.5, 108.6, 3);
  // urns (no cypresses) flanking the Quay Span's landing: from the span's and the Lantern Viaduct's
  // low cameras a cypress there hid the walker
  for (const [x, z] of [[87, 95.4], [87, 100.6]]) add('planter', { x, z, rotation: 0, opts: { kind: 'urn', width: 1.2, flowers: 'gold', seed: P.nextSeed() } });
  banner('pole', 92.8, 101.2, 5, 'gold');
  banner('pole', 109.8, 101.2, 5, 'gold');
}

/**
 * The needles: slender spires (kind `spire`, radius 0.6–0.8, 18–40 tall, 15–25 : 1) in clusters —
 * a forest of verticals. Twelve behind and beside the cathedral (on its plinth and in the side
 * courts' north corners: from the south they rise out of its roofs, tall and short in turn), and one
 * to three on every other island's north rim, north of its walks and of the next island's (a tall
 * thing hides the ground north of it from the camera). id, x, z, height, radius.
 * @type {[string, number, number, number, number][]}
 */
const NEEDLES = [
  ['needle_apse_w4', 52.5, 13, 28, 0.75], ['needle_apse_w3', 55.5, 12.6, 36, 0.75], ['needle_apse_w2', 58.5, 13.2, 24, 0.7], ['needle_apse_w1', 61.3, 12.6, 40, 0.8],
  ['needle_apse_e1', 66.7, 12.6, 40, 0.8], ['needle_apse_e2', 69.5, 13.2, 24, 0.7], ['needle_apse_e3', 72.5, 12.6, 36, 0.75], ['needle_apse_e4', 75.5, 13, 28, 0.75],
  ['needle_court_west', 49.5, 13.5, 32, 0.75], ['needle_court_east', 78.5, 13.5, 32, 0.75],
  ['needle_corner_west', 46.8, 11, 24, 0.7], ['needle_corner_east', 81.2, 11, 24, 0.7],
  ['needle_terraces_1', 10, 38.5, 22, 0.7], ['needle_terraces_2', 12.8, 37.2, 28, 0.7], ['needle_terraces_3', 14.8, 39.2, 19, 0.65],
  ['needle_observatory_1', 113.5, 32.8, 24, 0.7], ['needle_observatory_2', 117, 33.6, 32, 0.75], ['needle_observatory_3', 121, 35.5, 22, 0.65],
  ['needle_islet_west_1', 16.8, 8.8, 20, 0.65], ['needle_islet_west_2', 20.5, 7.6, 26, 0.7], ['needle_islet_west_3', 23.8, 8.6, 18, 0.6],
  ['needle_islet_east_1', 101, 9, 22, 0.7], ['needle_islet_east_2', 112.8, 10, 20, 0.65],
  // (one on the Terraces of Dawn: east of x 9 its north rim stands south of the Gardens' walks)
  ['needle_dawn_1', 9.5, 92, 22, 0.7],
  ['needle_quay_1', 101, 89.5, 24, 0.7], ['needle_quay_2', 104.2, 89.6, 30, 0.75], ['needle_quay_3', 107.4, 90.4, 20, 0.65],
  ['needle_arrival_west', 51, 95.6, 22, 0.7], ['needle_arrival_east', 76.8, 95.6, 22, 0.7],
];

function needles() {
  NEEDLES.forEach(([id, x, z, height, radius], k) => add('spire', { id, x, z, rotation: 0, opts: { kind: 'spire', height, radius, seed: 201 + k } }));
}

/** Floating islets, crystals and halos in the voids; the Keelsigil and the Keelstone under the Sanctum. */
function theVoid() {
  /** kind, x, z, y (the islet's top), radius, depth, bob, fall — drifting in the voids at several depths */
  const DRIFT = /** @type {[string, number, number, number, number, number, number, boolean][]} */ ([
    // lifted above the city on the Sanctum's flanks and the north corners, still (merged): the
    // stacked world the south views see beside the cathedral — never between a walk and the camera
    // south of it, nor in the foreground of a vista's camera; their tops (y 30–34) a little above
    // the vistas' cameras (y ≈ 22–29), so those see the rock undersides in profile and the shrines'
    // domes, the crystals and the ruins' columns over the rims, not the lawns
    // (their sizes and heights varied, tops 30–43: all a little above the vistas' cameras)
    ['shrine', 32.5, 14, 34, 7, 14, 0, true],
    ['crystal', 95.5, 14, 38, 6, 12, 0, true],
    ['ruin', 8, 1, 31, 4, 8, 0, false],
    ['shrine', 118, 0, 43, 4.5, 10, 0, false],
    ['crystal', 6, 24, 40, 3.5, 8, 0, false],
    ['ruin', 122, 22, 30, 5.5, 12, 0, false],
    // below the city
    // (one bobs: the garden by the Grand Viaduct; the rest are still and merge)
    ['grass', 33, 69, -9, 3.6, 7, 0, false],
    ['garden', 95, 67, -6, 3.2, 6, 0, false],
    ['ruin', 47.5, 80, -14, 4.5, 9, 0, false],
    ['garden', 81, 78.5, -3, 3.4, 6, 0.3, true],
    ['grass', 7, 7.5, 4, 2.6, 5, 0, false],
    ['ruin', 4.5, 84, -12, 3, 6, 0, false],
    ['grass', 123, 83, -7, 3, 6, 0, false],
    ['crystal', 44, 121.5, -16, 3.2, 7, 0, false],
    ['grass', 85.5, 121, -10, 3, 6, 0, false],
    ['garden', 64, 124, -19, 4.8, 9, 0, false],
    ['grass', 41, 4.5, 6, 2.4, 4, 0, false],
    ['ruin', 87, 4.5, 3, 2.6, 5, 0, false],
  ]);
  for (const [kind, x, z, y, radius, depth, bob, fall] of DRIFT) floating('floatingIsle', x, z, y, { kind, radius, depth, lift: r2(y - BASE_Y), bob, fall });
  // the sentinel crystals flanking the Grand Viaduct, each in its halo (still: the small halos merge)
  for (const x of [57, 71]) {
    floating('skyCrystal', x, 79, 8.5, { kind: 'obelisk', height: 4.4, lift: r2(8.5 - BASE_Y), spin: 0.3 });
    floating('halo', x, 79, 8.5 + 2.4, { kind: 'ring', radius: 1.4, lift: r2(8.5 + 2.4 - BASE_Y), tilt: 0, spin: 0 });
  }
  // under the Sanctum: the Keelsigil's two circles round the rock cone just under the rim, where
  // the cone is still shallow (≈ 1.4 u deeper per tile in from the rim, its tip near y −36:
  // sky/Islands.js) — long gold arcs either side of the Grand Viaduct, seen through the voids south,
  // east and west; the Keelstone hangs from its collar under the island's south prow, just
  // west of the Grand Viaduct's deck (on its axis the deck and its piers hid it), between the
  // western rill's fall and the viaduct, where the viaduct and the lookouts see it
  floating('runeCircle', 64, 44, -2, { kind: 'star', radius: 26, lift: r2(-2 - BASE_Y), tilt: 0, spin: 0.035 }, 'keelsigil_outer');
  floating('runeCircle', 64, 44, -8, { kind: 'sigil', radius: 17, lift: r2(-8 - BASE_Y), tilt: 0, spin: -0.05 }, 'keelsigil_inner');
  const KEEL = { x: 58.6, z: 61, y: -1.5, h: 13 };
  floating('skyCrystal', KEEL.x, KEEL.z, KEEL.y, { kind: 'pendant', height: KEEL.h, lift: r2(KEEL.y - BASE_Y), spin: 0.08 }, 'keelstone');
  // the Keelstone's light: a white column rising out of the cloud sea to the crystal's tip
  const beamY = CLOUDS_Y - 1;
  floating('lightBeam', KEEL.x, KEEL.z, beamY, { radius: 1.2, height: r2(KEEL.y - KEEL.h - beamY), lift: r2(beamY - BASE_Y), color: 'white' }, 'beam_keelstone');
}

// =============================================================================================
// 5. People, critters, particles
// =============================================================================================

/** Sprite looks (presets + `spec`): white, blue and gold. */
const LOOK = {
  /** @param {number} s */
  robe: (s, o = {}) => ({ preset: 'scholar', spec: { hair: ['hairBrown', 'hairBlack', 'hairBlonde', 'hairWhite'][s % 4], hairStyle: ['short', 'long', 'short', 'ponytail'][s % 4], beard: s % 3 === 0 ? 'goatee' : false, outfit: { top: 'white', bottom: 'white', accent: 'gold', style: 'robe', shirt: 'white' }, cape: { color: s % 2 ? '#3555ad' : '#26408a', style: 'cape', lining: 'gold' }, gear: { glasses: false, book: false, sash: 'gold', boots: 'cream' }, seed: s, ...o } }),
  /** @param {number} s */
  lady: (s, o = {}) => ({ preset: 'cleric', spec: { female: true, hair: ['hairBlonde', 'hairBrown', 'hairRed', 'hairBlack'][s % 4], hairStyle: ['long', 'bun', 'ponytail', 'long'][s % 4], outfit: { top: 'white', bottom: s % 2 ? '#3d5fb4' : '#26408a', accent: 'gold', style: 'dress', shirt: 'white' }, hat: 'circlet', weapon: 'none', gear: { sash: 'gold', boots: 'cream' }, seed: s, ...o } }),
  /** @param {number} s */
  priest: (s, o = {}) => ({ preset: 'cleric', spec: { outfit: { top: 'white', bottom: 'white', accent: 'gold', style: 'robe', shirt: 'white' }, cape: { color: 'gold', style: 'cloak', lining: 'white' }, hat: 'circlet', weapon: 'staff', gear: { staffGem: 'blue', sash: 'gold', boots: 'cream' }, seed: s, ...o } }),
  /** @param {number} s */
  knight: (s, o = {}) => ({ preset: 'guard', spec: { hair: ['hairBrown', 'hairBlack', 'hairBlonde'][s % 3], outfit: { top: 'white', bottom: '#2a3d86', accent: 'gold', style: 'tabard', shirt: 'metal' }, cape: { color: '#2a3d86', style: 'cape', lining: 'gold' }, weapon: 'spear', seed: s, ...o } }),
  /** @param {number} s */
  scholar: (s, o = {}) => ({ preset: 'scholar', spec: { hair: ['hairWhite', 'hairBrown', 'hairBlack'][s % 3], outfit: { top: '#3555ad', bottom: '#26408a', accent: 'gold', style: 'robe', shirt: 'cream' }, gear: { glasses: s % 2 === 0, book: true, sash: 'gold', boots: 'brown' }, seed: s, ...o } }),
  /** @param {number} s */
  child: (s, o = {}) => ({ preset: 'child', spec: { hair: ['hairBlonde', 'hairBrown', 'hairRed'][s % 3], hairStyle: ['ponytail', 'short', 'spiky'][s % 3], outfit: { top: 'white', bottom: '#3d5fb4', accent: 'gold', style: 'tunic', shirt: 'white' }, seed: s, ...o } }),
  /** @param {number} s */
  elder: (s, o = {}) => ({ preset: 'elder', spec: { outfit: { top: 'white', bottom: 'cream', accent: 'gold', style: 'robe', shirt: 'white' }, cape: { color: '#3555ad', style: 'cloak', lining: 'gold' }, gear: { sash: 'gold', boots: 'cream' }, seed: s, ...o } }),
  /** @param {number} s */
  merchant: (s, o = {}) => ({ preset: 'merchant', spec: { outfit: { top: '#3d5fb4', bottom: 'cream', accent: 'gold', style: 'vest', shirt: 'white' }, hat: 'none', seed: s, ...o } }),
};
const PLATE = { gold: '#dcaa48', blue: '#5c94f0', white: '#ebe4d6', crystal: '#86c2f2' };

/**
 * The citizens: id, name, look, x, z, plate colour, dialogue, options (wander, behaviour, facing,
 * title, action, item, talkOffset). Every direction a line gives matches the map.
 * @type {[string, string, { preset: string, spec: object }, number, number, string, (string|object)[], object][]}
 */
const PEOPLE = [
  // ---- the Arrival Terrace
  ['npc_seraphel', 'Seraphel', LOOK.lady(1), 66.2, 108.4, PLATE.gold, [
    'Welcome to Aurelis, the City Above the Clouds. You are standing on the Arrival Dais; the sigil under your feet is the one that brought you up.',
    'Walk north between the {Obelisks of Morning} and take the {Grand Viaduct} to the Sanctum Isle. Mind the edges: the clouds are softer than they look, and a great deal farther down.',
  ], { behaviour: 'post', title: 'Herald of Arrivals', wander: 0 }],
  ['npc_caelan', 'Caelan', LOOK.knight(2), 59.6, 97.9, PLATE.blue, [
    'The Obelisks of Morning catch the first light before anything else in Aurelis. We stand guard between them. It is mostly a matter of standing.',
  ], { behaviour: 'post', title: 'Warden of the Gate', wander: 0 }],
  ['npc_oriel', 'Oriel', LOOK.knight(3), 68.4, 97.9, PLATE.blue, [
    'Walk the middle of the viaduct. The wind likes the rails.',
    'West over the little viaduct are the Terraces of Dawn; east, the Lantern Quay. Both are lovely. Only one sells honey.',
  ], { behaviour: 'post', title: 'Warden of the Gate', wander: 0 }],
  ['npc_bram', 'Bram', { preset: 'traveler', spec: { seed: 4 } }, 62, 113.6, PLATE.white, [
    'First time up? Me too. The lift-sigil spun me round nine times and set me down facing the wrong way.',
    'Down in the Groundlands they say Aurelis is held up by wishes. Up here they say it is held up by maths. I am keeping an open mind.',
  ], { wander: 1.2 }],
  ['npc_pip', 'Pip', LOOK.child(5), 67, 110.2, PLATE.white, [
    'My brother says if you drop a pebble off the Arrival Terrace it lands on a goat in the Groundlands. I have dropped forty. That is a lot of goats.',
  ], { wander: 1.6, speed: 1.3 }],
  ['npc_liora', 'Liora', LOOK.lady(6), 58.6, 115.2, PLATE.white, [
    'The rotunda is where we say goodbye to people going down. It is also where we say hello to them coming back, so on balance it is a cheerful sort of place.',
  ], { wander: 1.2 }],
  ['npc_aldwin', 'Aldwin', LOOK.elder(7), 64, 116, PLATE.gold, [
    'From here you can watch the clouds pass under the city like a slow white river. I have been watching for forty years. It has not once run dry.',
  ], { behaviour: 'post', title: 'Keeper of the South Lookout', wander: 0 }],
  // ---- the Grand Viaduct
  ['npc_aldous', 'Aldous', LOOK.robe(8), 64.6, 74, PLATE.white, [
    'Halfway. From here the cathedral looks as if it stands on the clouds. It does not, of course. It stands on us.',
  ], { wander: 1.2 }],
  // ---- the Court of Radiance and the Grand Stair
  ['npc_lumen', 'Lumen', { preset: 'bard', spec: { outfit: { top: 'white', bottom: '#3d5fb4', accent: 'gold', style: 'tunic', shirt: 'white' }, cape: { color: '#3555ad', style: 'short', lining: 'gold' }, hat: 'circlet', weapon: 'lute', seed: 9 } }, 60.6, 46.6, PLATE.gold, [
    'Every lute in Aurelis is tuned to the {Keelstone}, the great crystal that hangs under the Sanctum Isle. Lay your ear on the court floor and you will hear it hum.',
  ], { behaviour: 'perform', action: 'music', title: 'Bard of the Court', wander: 0, facing: 'down' }],
  ['npc_isolde', 'Isolde', LOOK.priest(10, { female: true, hair: 'hairBlonde', hairStyle: 'long' }), 62.2, 42.2, PLATE.gold, [
    'Four steps to the Cathedral of the Dawn Halo, each of them polished by nine hundred years of slippers. Go up; the Luminar likes visitors.',
    'Under the court turns the {Keelsigil}, the great circle that holds the Sanctum Isle aloft. Lean over the south rail and you can see it glow.',
  ], { behaviour: 'post', title: 'Keeper of the Grand Stair', wander: 0 }],
  ['npc_bastien', 'Bastien', LOOK.knight(11), 57.6, 41.8, PLATE.blue, [
    'I guard the stair. The stair has never once tried to leave, so I think I am doing well.',
  ], { behaviour: 'post', title: 'Court Guard', wander: 0 }],
  ['npc_marisol', 'Marisol', LOOK.knight(12, { female: true, hairStyle: 'ponytail' }), 70.4, 41.8, PLATE.blue, [
    'West over the rill and the Garden Viaduct lie the Gardens of Aster; east, the Athenaeum and its observatory. The Sanctum is the middle of everything, and it knows it.',
  ], { behaviour: 'post', title: 'Court Guard', wander: 0 }],
  ['npc_celestine', 'Celestine', LOOK.lady(13), 66.8, 53.8, PLATE.white, [
    'They say the Court of Radiance was laid out by starlight: every gold star in the floor lies under the star it is named for.',
  ], { wander: 2 }],
  ['npc_dorian', 'Dorian', LOOK.robe(14), 61.4, 54.8, PLATE.white, [
    'I come every morning to watch the crystal turn. It has never turned the same way twice. I have written it all down, in eleven volumes.',
  ], { wander: 1.6 }],
  ['npc_wren', 'Wren', LOOK.child(15, { female: true }), 66.6, 57.6, PLATE.white, [
    'My kite got away! It is blue, with a gold star on it. The wind took it west, toward the Gardens of Aster.',
  ], { wander: 1.5, speed: 1.3 }],
  ['npc_halcyon', 'Halcyon', LOOK.elder(16), 59.8, 45.2, PLATE.white, [
    'When I was a boy the Dawn Halo turned the other way. Either that, or I spent my boyhood standing on my head. One of the two.',
  ], { wander: 1 }],
  ['npc_vesper', 'Vesper', LOOK.lady(17), 68.8, 45.6, PLATE.white, [
    'The rills run from under the cathedral terrace and off the edge of the island. Nobody knows where the water comes from, and nobody minds, which is the Aurelian way.',
  ], { wander: 1.4 }],
  // ---- the cathedral's terrace
  ['npc_solenne', 'Solenne', LOOK.priest(18, { female: true, hair: 'hairWhite', hairStyle: 'bun' }), 64, 35.8, PLATE.gold, [
    'Welcome to the Cathedral of the Dawn Halo. Nine hundred years ago the first halo was lit over its spire, and the Sanctum rose with the sun.',
    'The beam above us is the {Lumen}, the city\'s heart-light. If it ever dims, every bell in Aurelis will ring. So far that has only happened when the bell-ringers dozed off.',
  ], { behaviour: 'post', title: 'High Luminar of the Dawn Halo', wander: 0 }],
  ['npc_maelis', 'Maelis', LOOK.robe(19, { cape: false }), 49.5, 31, PLATE.white, [
    'I polish the gold. All of it: every finial, every halo seam. By the time I reach the last one, the first needs doing again.',
  ], { wander: 1.6, title: 'Acolyte' }],
  ['npc_peregrine', 'Peregrine', LOOK.robe(20), 78.6, 30.8, PLATE.white, [
    'The bells hang in the two belltowers. We ring them for the dawn, for weddings, and whenever the Luminar mislays her spectacles.',
  ], { wander: 1.6, title: 'Bell-ringer' }],
  ['npc_ignatius', 'Ignatius', LOOK.robe(21, { cape: { color: 'cream', style: 'cloak', lining: '#3555ad' } }), 55, 35.4, PLATE.white, [
    'I came all the way up from the Groundlands to see the Halo turn. It was worth every step. Well, every step of the lift.',
  ], { wander: 1.2, title: 'Pilgrim' }],
  // ---- the Sanctum's lawns
  ['npc_sorrel', 'Sorrel', LOOK.robe(22, { outfit: { top: 'white', bottom: '#5a7c34', accent: 'gold', style: 'robe', shirt: 'white' }, cape: false }), 41, 54, PLATE.white, [
    'Cypresses grow straight up here. With nothing to lean on, they simply reach.',
  ], { wander: 1.8, title: 'Gardener' }],
  ['npc_ondine', 'Ondine', LOOK.lady(23), 86.5, 54.4, PLATE.white, [
    'I paint the clouds under the city. By the time I finish one, it has turned into another, so I have painted a great many clouds and never the same one twice.',
  ], { behaviour: 'post', wander: 0, title: 'Painter' }],
  // ---- the Gardens of Aster
  ['npc_elowen', 'Elowen', LOOK.lady(24, { outfit: { top: 'white', bottom: '#5a7c34', accent: 'gold', style: 'dress', shirt: 'white' } }), 26.2, 45.6, PLATE.gold, [
    'Welcome to the Gardens of Aster. Something blue is caught on the halo over the pond: a kite, I think, with a gold star on it.',
    'The halo will not come down, and I will not go up, so there it stays until the wind changes its mind.',
  ], { wander: 1.6, title: 'Head Gardener of Aster' }],
  ['npc_corvin', 'Corvin', LOOK.scholar(25), 9.4, 56.4, PLATE.blue, [
    'I am writing a poem about the pond. The pond reflects the sky, and the sky reflects nothing at all, so the poem is going to be very short.',
  ], { behaviour: 'post', wander: 0, facing: 'down', title: 'Poet' }],
  ['npc_linnea', 'Linnea', LOOK.lady(26), 8.5, 51.5, PLATE.white, [
    'We were married under the halo by the pond. It turned the whole time. Very romantic, and very dizzying.',
  ], { wander: 1.2 }],
  ['npc_evander', 'Evander', LOOK.robe(27), 10.5, 52.5, PLATE.white, [
    'She said yes before the halo had gone round twice. I have counted every turn since.',
  ], { wander: 1.2 }],
  ['npc_tamsin', 'Tamsin', LOOK.elder(28, { female: true, hairStyle: 'bun', beard: false }), 26.5, 76.6, PLATE.white, [
    'The birds know me. They are only sparrows, but they are very well-mannered sparrows, and they never take more than their share of the crumbs.',
  ], { behaviour: 'post', wander: 0 }],
  ['npc_juniper', 'Juniper', LOOK.child(29), 11, 49.6, PLATE.white, [
    'Elowen says I may go on the flower terraces as long as I do not step on anything purple. Nothing up there is purple. I checked very carefully.',
  ], { wander: 1.8, speed: 1.3 }],
  // ---- the Athenaeum
  ['npc_cassia', 'Cassia', LOOK.scholar(30, { female: true, hairStyle: 'bun' }), 103.5, 46.8, PLATE.blue, [
    'The Hall of Charts holds every map ever drawn of the islands. Every island drifts a hand\'s width a year, so every map is wrong. We keep them anyway: they are beautifully wrong.',
    'The Keelstone under the Sanctum hums a perfect A. Every instrument in the city is tuned to it, which is why our music is so agreeable.',
  ], { behaviour: 'post', wander: 0, title: 'Archivist of the Athenaeum' }],
  ['npc_noor', 'Noor', LOOK.scholar(31, { female: true, hair: 'hairBlack', hairStyle: 'long' }), 116.5, 44.6, PLATE.blue, [
    'North, past the clouds, stand the spires of Thessaly, our sister city. On clear nights we signal each other with mirrors. They mostly signal back: what?',
  ], { behaviour: 'post', wander: 0, title: 'Astronomer of the Athenaeum' }],
  ['npc_phineas', 'Phineas', LOOK.scholar(32), 106.5, 59.5, PLATE.blue, [
    'I am studying why the islands float. Current theory: very politely.',
  ], { wander: 1.8 }],
  ['npc_yselle', 'Yselle', LOOK.scholar(33, { female: true }), 112.4, 56.2, PLATE.blue, [
    'There are four thousand books in the Lumen Library, and I have read the one about cats seven times.',
  ], { wander: 1.6 }],
  ['npc_rowan', 'Rowan', LOOK.child(34), 118, 60.6, PLATE.white, [
    'The crystals hum if you are quiet. That one hums flat. Do not tell it.',
  ], { wander: 1.4, speed: 1.2 }],
  // ---- the Crystal Islets
  ['npc_vale', 'Vale', LOOK.robe(35, { cape: { color: '#86c2f2', style: 'cape', lining: 'white' } }), 24.8, 16.4, PLATE.crystal, [
    'This obelisk keeps the Gardens of Aster aloft. I tune it every morning with a silver fork and a great deal of patience.',
  ], { behaviour: 'post', wander: 0, title: 'Crystal-tuner' }],
  ['npc_halden', 'Halden', LOOK.robe(36, { cape: { color: '#86c2f2', style: 'cape', lining: 'white' } }), 103.2, 16.4, PLATE.crystal, [
    'The eastern obelisk sings a little sharper than the western. We call that character.',
    'Look north through the {Gate of the North}. On a clear day you can see the spires of Thessaly over the clouds.',
  ], { behaviour: 'post', wander: 0, title: 'Crystal-tuner' }],
  // ---- the Terraces of Dawn
  ['npc_aurelia', 'Lady Aurelia', LOOK.lady(37, { outfit: { top: 'white', bottom: 'gold', accent: 'white', style: 'dress', shirt: 'white' } }), 17.4, 96.8, PLATE.gold, [
    'My family has watched the dawn from this terrace for eleven generations. The view has not changed. The neighbours have.',
  ], { behaviour: 'post', wander: 0 }],
  ['npc_ewan', 'Captain Ewan', LOOK.elder(38, { cape: { color: '#26408a', style: 'cape', lining: 'gold' } }), 12.5, 111.6, PLATE.blue, [
    'I have flown a skiff to every island you can see from here, and to three you cannot.',
    'The trick is never to look down. The other trick is never to look up. Look straight ahead and hum something cheerful.',
  ], { behaviour: 'post', wander: 0, title: 'Skiff Captain, retired' }],
  ['npc_sabine', 'Sabine', LOOK.lady(39), 30.6, 102.6, PLATE.white, [
    'We are called the Terraces of Dawn because the sun reaches us first. We are very smug about it.',
  ], { wander: 1.6 }],
  ['npc_tobin', 'Tobin', LOOK.child(40), 33.5, 102, PLATE.white, [
    'Our cat sleeps on the warmest step in the whole city. It moves one step at a time with the sun.',
  ], { wander: 1.5, speed: 1.2 }],
  // ---- the Lantern Quay
  ['npc_marchetta', 'Marchetta', LOOK.merchant(41, { female: true, hairStyle: 'bun', beard: false, build: 'normal' }), 98.05, 98.75, PLATE.gold, [
    'Cloudsilk! Spun from the morning mist off the east rim. Light as a sigh, warm as a rumour.',
  ], { behaviour: 'post', wander: 0, title: 'Cloudsilk Weaver', action: 'shop', item: 'Cloudsilk Scarf' }],
  ['npc_bertrand', 'Bertrand', LOOK.merchant(42), 103.95, 98.75, PLATE.gold, [
    'Starglass, fresh from the Crystal Islets. Hold it to your eye and the clouds go clear. Mostly.',
  ], { behaviour: 'post', wander: 0 }],
  ['npc_hettie', 'Old Hettie', LOOK.merchant(43, { female: true, hairStyle: 'bun', hair: 'hairWhite', beard: false }), 103.95, 104.55, PLATE.gold, [
    'Honey from the lower world, carried up by skiff. Bees will not fly this high, the cowards.',
  ], { behaviour: 'post', wander: 0, action: 'shop', item: 'Jar of Sky Honey' }],
  ['npc_quillon', 'Quillon', LOOK.merchant(44, { beard: 'goatee' }), 98.05, 104.55, PLATE.gold, [
    'Maps! Every one of them slightly wrong, and every one of them wonderfully cheap. The Athenaeum throws them out; I give them a second chance.',
  ], { behaviour: 'post', wander: 0 }],
  ['npc_brisk', 'Warden Brisk', LOOK.knight(45), 91.6, 96.2, PLATE.blue, [
    'Mind the skiffs. There are none today. Mind the absence of skiffs.',
  ], { behaviour: 'post', wander: 0, title: 'Quay Warden' }],
  ['npc_ottoline', 'Ottoline', LOOK.elder(46, { female: true, hairStyle: 'bun', beard: false }), 112, 110.6, PLATE.white, [
    'The mist comes up thickest here at dawn. The weaver pays me for it in honey, and I pay the honey-sellers in compliments.',
  ], { behaviour: 'post', wander: 0, title: 'Mist-gatherer' }],
];

function people() {
  for (const [id, name, look, x, z, plate, dialogue, o] of PEOPLE) {
    P.npc(id, name, look.preset, x, z, plate, dialogue, { ...o, spec: look.spec });
  }
}

function critters() {
  // (few, in the Gardens: each critter is three meshes drawn on its own, seen from every wide vista)
  P.critters('birds_gardens_north', 'bird', 9, 53.5, 3, 2.2);
  P.critters('birds_gardens_south', 'bird', 25, 77.2, 2, 1.6);
  P.critters('cat_dawn', 'cat', 32.6, 98.2, 1, 1.2);
}

/**
 * Particles: gold sparkles at the court's crystal, the halos and the crystal garden, petals in the
 * gardens (dy over the ground there — the map's base over the void); none at the islets' crystals
 * (their springs' falls and mist took those draw calls in the wide views).
 */
function emitters() {
  const gold = { color: '#ffe7a0', hdr: 3, life: [0.6, 1.4] };
  const at = (x, z, y) => r2(y - (isLand(Math.floor(x), Math.floor(z)) ? groundY(x, z) : BASE_Y));
  P.emit('sparkle', 64, 50, [5, 3, 5], 14, at(64, 50, 7.6), { params: gold });
  P.emit('sparkle', 118, 63, [6, 2, 10], 12, at(118, 63, 7.6), { params: { ...gold, color: '#cfefff' } });
  P.emit('sparkle', 12.5, 61, [7, 2, 7], 10, at(12.5, 61, 9.6), { params: gold });
  P.emit('sparkle', 64, 24, [16, 8, 16], 16, at(64, 24, LV.HIGH * 0.5 + DAWN_HALO.k * SANCTUM.cathedral.h), { params: gold });
  P.emit('sparkle', 116.5, 39.5, [9, 4, 9], 12, at(116.5, 39.5, 22), { params: gold });
  const petals = { colors: ['#ffffff', '#fff4dc', '#ffe9a8', '#f7d0dc'] };
  P.emit('petals', 12, 43, [12, 4, 10], 26, 2.4, { params: petals });
  P.emit('petals', 20, 62, [16, 4, 22], 30, 2.6, { params: petals });
}

// =============================================================================================
// 6. Camera vistas, signs, regions
// =============================================================================================

/**
 * Camera vistas (SKY_CITY.md §4.7): where a view should open. id, name, rect, framing.
 * @type {[string, string, [number, number, number, number], object][]}
 */
const VISTAS = [
  // the grand vistas open to the painting's view: a low pitch, a wide lens, the look-at point raised
  // (lift ≈ 0.3 × distance, tan(pitch) / tan(fov / 2) ≈ 0.25–0.3: the horizon at ≈ 36 % of the frame),
  // a crisp far field (dof 0.1–0.25). A yaw turns the walk basis too (a held key walks along the
  // camera's turned axes), so a vista whose box or band holds a bridge or a bridge's mouth turns
  // 6° at most (or a walker drifts into the rails, stalls at the mouth or strays into the props
  // beside it); the turned, asymmetric views are the lookouts'
  ['vista_grand_viaduct', 'the Grand Viaduct: the cathedral rises ahead', [59, 69, 66.5, 92], { pitch: 8, distance: 40, lift: 15, fov: 58, yaw: 0, blend: 6, dof: 0.1 }],
  ['vista_cathedral_front', 'the cathedral\'s front', [50, 78, 30.5, 41.5], { pitch: 8, distance: 44, lift: 14, fov: 52, yaw: 0, blend: 4, dof: 0.15 }],
  // (the court's south edge and the arrival's north edge 6 u and 5 u from the viaduct's ends, the
  // three blending over 6 u or more: across each gap the weights sum to 1 or more (then normalised),
  // so walking along the viaduct the camera glides straight from one framing into the next, never
  // back toward the level's own; the court's box holds the rills' footbridges' mouths: no yaw)
  ['vista_court', 'the Court of Radiance', [54, 74, 41.5, 60.5], { pitch: 10, distance: 40, lift: 14, fov: 54, yaw: 0, blend: 6, dof: 0.25 }],
  // (the arrival's box the avenue and the dais: the rotunda west of it and the avenue's statues hid a
  // walker from its low camera; it ends 2 u short of the South Lookout's, whose steep view takes over
  // toward the tip)
  ['vista_arrival', 'the Arrival Terrace: the obelisks and the viaduct ahead', [60, 68, 97, 113], { pitch: 8, distance: 44, lift: 13, fov: 52, yaw: 0, blend: 8, dof: 0.15 }],
  // the lookouts: two looking steeply down the drop (the South and the Morning Terrace's), three
  // turned back across the void at the city (the island's underside in profile, its falls); the
  // Cloister Terrace's camera stands over the Terraces of Dawn, the Gardens' east terrace and its
  // colonnade the near foreground on the left
  ['vista_lookout_south', 'the South Lookout: the drop to the clouds', [59, 69, 115, 119], { pitch: 58, distance: 40, lift: 0, fov: 30, yaw: 0, blend: 3, dof: 0.6 }],
  ['vista_lookout_cloister', 'the Cloister Terrace\'s lookout: the Sanctum across its falls', [37, 47, 59, 67], { pitch: 9, distance: 42, lift: 14, fov: 56, yaw: -26, blend: 3, dof: 0.2 }],
  ['vista_lookout_morning', 'the Morning Terrace\'s lookout: the drop to the clouds', [81, 91, 59, 67], { pitch: 58, distance: 40, lift: 0, fov: 30, yaw: -12, blend: 3, dof: 0.6 }],
  ['vista_lookout_pendant', 'the Pendant Lookout: the city across the void', [109, 118, 107, 115], { pitch: 9, distance: 42, lift: 12, fov: 54, yaw: 29, blend: 3, dof: 0.2 }],
  ['vista_lookout_dawn', 'Captain Ewan\'s lookout: the city across the void', [8, 16, 110, 117], { pitch: 9, distance: 42, lift: 12, fov: 54, yaw: -30, blend: 3, dof: 0.2 }],
  // (the observatory's box south of its tower, the islets' their plazas and landings: behind the
  // tower, the shrines and the needles a walker is hidden from the low cameras)
  ['vista_observatory', 'the Observatory', [111, 122, 37.5, 47], { pitch: 9, distance: 38, lift: 9, fov: 50, yaw: 0, blend: 4, dof: 0.25 }],
  ['vista_islet_west', 'the Western Crystal Islet', [14, 27, 11.5, 21], { pitch: 9, distance: 36, lift: 9, fov: 50, yaw: 0, blend: 4, dof: 0.25 }],
  ['vista_islet_east', 'the Eastern Crystal Islet', [100, 111, 11.5, 18], { pitch: 9, distance: 36, lift: 9, fov: 50, yaw: 0, blend: 4, dof: 0.25 }],
  // the viaduct landings: arriving on an island, the city opens across the void, turned a little
  // toward the Sanctum (the Aster and Athenaeum Viaducts' over their decks, where no cypress of the
  // Gardens and no obelisk stands between the camera and the walker); the spans' boxes 8 u from the
  // Arrival Terrace's either side, all three blending over 8 u (the spans' east and west ends clear
  // of the rotunda, which hid a walker there)
  ['vista_landing_aster', 'the Aster Viaduct: the Sanctum across the void', [31, 38, 47.5, 51.5], { pitch: 10, distance: 36, lift: 9, fov: 52, yaw: -6, blend: 4, dof: 0.15 }],
  ['vista_landing_athenaeum', 'the Athenaeum Viaduct: the Sanctum across the void', [90, 96.5, 47.5, 51.5], { pitch: 10, distance: 36, lift: 9, fov: 52, yaw: 6, blend: 4, dof: 0.15 }],
  // (the Dawn Viaduct's landing's box its north part: south of it the fountain court's cypresses hid
  // a walker from the low camera)
  ['vista_landing_dawn', 'the Dawn Viaduct\'s landing: the city across the void', [22, 27, 88, 91.5], { pitch: 9, distance: 38, lift: 10, fov: 52, yaw: -6, blend: 4, dof: 0.15 }],
  ['vista_landing_lantern', 'the Lantern Viaduct\'s landing: the city across the void', [108, 116, 88, 93], { pitch: 9, distance: 38, lift: 10, fov: 52, yaw: 6, blend: 4, dof: 0.15 }],
  ['vista_span_morning', 'the Morning Span: the city across the void', [36, 52, 95, 101], { pitch: 8, distance: 44, lift: 13, fov: 52, yaw: 0, blend: 8, dof: 0.15 }],
  ['vista_span_quay', 'the Quay Span: the city across the void', [76, 92, 95, 101], { pitch: 8, distance: 44, lift: 13, fov: 52, yaw: 0, blend: 8, dof: 0.15 }],
];

function vistas() {
  for (const [id, name, [minX, maxX, minZ, maxZ], o] of VISTAS) add('vista', { id, minX, maxX, minZ, maxZ, name, minY: null, ...o });
}

function signs() {
  P.sign(70.6, 100.6, ['↑ The Grand Viaduct · the Sanctum Isle', '← The Terraces of Dawn     → The Lantern Quay'], { id: 'sign_arrival', ...GILDED });
  P.sign(70.6, 61.6, ['↑ The Cathedral of the Dawn Halo', '← The Gardens of Aster     → The Athenaeum', '↓ The Arrival Terrace'], { id: 'sign_court', boards: 3, ...GILDED });
  P.sign(25.4, 52.6, ['↑ The Western Crystal Islet', '→ The Sanctum Isle     ↓ The Terraces of Dawn'], { id: 'sign_gardens', ...GILDED });
  P.sign(110.2, 66.4, ['↑ The Observatory', '← The Sanctum Isle     ↓ The Lantern Quay'], { id: 'sign_athenaeum', ...GILDED });
}

function regions() {
  const R = (id, name, sub, minX, maxX, minZ, maxZ, { minY = null, banner = '' } = {}) => add('region', { id, minX, maxX, minZ, maxZ, name, sub, minY, banner });
  // the viaducts between the islands (their spans over the void)
  R('region_viaduct_aster', 'The Aster Viaduct', 'Aurelis', 30, 38, 47.5, 51.5);
  R('region_viaduct_athenaeum', 'The Athenaeum Viaduct', 'Aurelis', 90, 98, 47.5, 51.5);
  R('region_span_islet_west', 'The Western Islet Span', 'Aurelis', 18.5, 22.5, 22, 34);
  R('region_span_islet_east', 'The Eastern Islet Span', 'Aurelis', 106, 110, 22, 30);
  R('region_viaduct_dawn', 'The Dawn Viaduct', 'Aurelis', 22, 26, 80, 88);
  R('region_viaduct_lantern', 'The Lantern Viaduct', 'Aurelis', 110, 114, 76, 88);
  R('region_span_morning', 'The Morning Span', 'Aurelis', 42, 50, 96, 100);
  R('region_span_quay', 'The Quay Span', 'Aurelis', 78, 86, 96, 100);
  // the Sanctum Isle (small places first: the first region that holds the player is shown)
  R('region_cathedral', 'The Cathedral of the Dawn Halo', 'The Sanctum Isle', 42, 86, 6, 37, { minY: 7.4, banner: 'Nine hundred years of dawns' });
  R('region_grand_stair', 'The Grand Stair', 'The Sanctum Isle', 57.5, 70.5, 36.5, 41);
  R('region_court', 'The Court of Radiance', 'The Sanctum Isle', 54, 74, 40, 60, { banner: 'The heart of Aurelis' });
  R('region_rill_west', 'The Western Rill', 'The Sanctum Isle', 50, 54.5, 37, 67);
  R('region_rill_east', 'The Eastern Rill', 'The Sanctum Isle', 73.5, 78, 37, 67);
  R('region_cloister', 'The Cloister Terrace', 'The Sanctum Isle', 34, 50, 36, 68);
  R('region_morning', 'The Morning Terrace', 'The Sanctum Isle', 78, 94, 36, 68);
  R('region_sanctum', 'The Sanctum Isle', 'Aurelis', 34, 94, 4, 67, { banner: 'The Cathedral of the Dawn Halo' });
  R('region_grand_viaduct', 'The Grand Viaduct', 'Aurelis', 60, 68, 65.5, 92.5, { banner: 'Walk the middle; the wind likes the rails' });
  // the Arrival Terrace
  R('region_dais', 'The Arrival Dais', 'The Arrival Terrace', 59.5, 68.5, 107, 116);
  R('region_lookout_south', 'The South Lookout', 'The Arrival Terrace', 58, 70, 116, 122);
  R('region_arrival', 'The Arrival Terrace', 'Aurelis', 46, 82, 92, 124, { banner: 'Welcome to Aurelis, the City Above the Clouds' });
  // the Gardens of Aster
  R('region_pond', 'The Pond of Aster', 'The Gardens of Aster', 6, 18.5, 54, 68);
  R('region_flower_terraces', 'The Flower Terraces', 'The Gardens of Aster', 3, 16, 30, 49);
  R('region_gardens', 'The Gardens of Aster', 'Aurelis', 2, 32, 30, 82, { banner: 'Cypresses, flowers and a halo over the pond' });
  // the Athenaeum
  R('region_observatory', 'The Observatory', 'The Athenaeum', 111, 124, 30, 49, { minY: 6.6 });
  R('region_court_charts', 'The Court of Charts', 'The Athenaeum', 102.5, 117, 51, 64);
  R('region_athenaeum', 'The Athenaeum', 'Aurelis', 94, 126, 26, 80, { banner: 'Maps, stars and the Lumen Library' });
  // the Crystal Islets
  R('region_islet_west', 'The Western Crystal Islet', 'The Crystal Islets', 8, 32, 2, 23, { banner: 'The obelisk that keeps the Gardens aloft' });
  R('region_islet_east', 'The Eastern Crystal Islet', 'The Crystal Islets', 96, 120, 2, 23, { banner: 'The obelisk that sings a little sharp' });
  // the Terraces of Dawn, the Lantern Quay
  R('region_lookout_dawn', 'The Dawn Lookout', 'The Terraces of Dawn', 6, 17, 109, 120);
  R('region_dawn', 'The Terraces of Dawn', 'Aurelis', 4, 46, 84, 124, { banner: 'Where the sun reaches first' });
  R('region_pendant_lookout', 'The Pendant Lookout', 'The Lantern Quay', 108, 122, 106, 120);
  R('region_market', 'The Lantern Market', 'The Lantern Quay', 92, 110, 93, 108);
  R('region_quay', 'The Lantern Quay', 'Aurelis', 82, 124, 84, 124, { banner: 'Cloudsilk, starglass and honey from below' });
  // the fallback: every viaduct between the islands
  R('region_aurelis', 'Aurelis', 'The City Above the Clouds', 0, W, 0, D);
}

// =============================================================================================
// 7. Environment
// =============================================================================================

/** @returns {LevelEnvironment} */
function environment() {
  return {
    timeOfDay: 10,
    clock: false,
    weather: 'clear',
    border: 'none',
    outerScenery: false,
    godRays: false,
    dust: true,
    music: true,
    camera: { distance: 32, pitch: 32 },
    highGround: { minY: 7.6, pitch: 36 },
    title: { title: 'AURELIS', subtitle: 'The City Above the Clouds', prompt: 'Press any key', credit: 'A Luminati 2.5D sky city · three.js' },
    // the title: the panorama from south of the Obelisks of Morning, at the painting's height — the
    // Grand Viaduct running north to the cathedral, the Dawn Halo, the Lumen rising off the top —
    // drifting over the Arrival Terrace (and gliding into play at the spawn below it)
    titleCamera: { x: 64, z: 96, y: 6, driftX: 6, driftZ: 3, distance: 58, pitch: 8, fov: 52, lift: 14, yaw: -10, dof: 0.15 },
    fogScale: 0.45,
    soundtrack: { explore: 'firstspring' },
    cinematic: { streakThreshold: 2.2 },
    // flowers and shrubs in the Gardens of Aster only (the city's one lawn)
    foliage: {
      seed: 1717,
      flowerAreas: [
        { minX: 2, maxX: 32, minZ: 30, maxZ: 82, palette: [0, 2, 0, 3, 2] },
      ],
      shrubAreas: [
        { minX: 2, maxX: 32, minZ: 30, maxZ: 82, chance: 0.04 },
      ],
    },
    sky: {
      // (the cloud sea's shade the painting's lavender-mauve: by day the clouds' hollows take the
      // shade's own hue, the sky's light a fifth of it — CloudSea.js —, so a white sea with mauve
      // hollows, never the sky's blue; the night's shade is the night's blue whatever this is)
      clouds: { y: CLOUDS_Y, cover: 0.6, speed: 1, shade: '#e8dde6' },
      underside: { scale: 1.4, max: 40, seed: 1717, moss: true, crystals: true },
      edgeAO: 0.62,
      // (the sky surroundings take three fifths of the scene fog: the far islands, the peaks and
      // the far sea fade into the day's lavender air — the fog's haze tint, SkyLook.js SKY_LIGHT —
      // as the painting's far islands and mountains do; 0.75 with the day's thinner fog veiled the
      // golden hour and the dawn and lifted the opened views' distance toward a milky white)
      haze: 0.6,
      lowerClouds: 0.85,
      // the distant islands (y their top; r ≈ their radius): ten raised above the city — tops at
      // y 14–90, ≈ 140–245 u from the Grand Viaduct, on the flanks of the views north and never behind
      // the cathedral as the south views (and the lookouts looking back from the south-west and the
      // south-east) see it; the three highest (y 70–90) stacked over the others fill the opened
      // vistas' upper third (the play camera's frame never reaches them) —, Thessaly (the sister
      // city) far north behind the cathedral, the rest below the city south, east and west
      islands: [
        // (varied: one large on each flank, the others smaller and higher, so they read as farther;
        // none just beside the viaduct's axis, where the great cumulus heaps stand behind the
        // cathedral's flanks — eleven of one size read as a stack of the same cone)
        { x: -41, z: -40, y: 34, r: 18, seed: 21, spires: 10 },
        { x: 7, z: -71, y: 52, r: 13, seed: 22, spires: 9 },
        { x: 152, z: -42, y: 44, r: 14, seed: 23, spires: 9 },
        { x: 205, z: -59, y: 28, r: 22, seed: 27, spires: 12 },
        { x: 204, z: 32, y: 20, r: 12, seed: 25, spires: 6 },
        { x: -70, z: 50, y: 14, r: 11, seed: 26, spires: 6 },
        { x: -106, z: -46, y: 24, r: 20, seed: 28, spires: 11 },
        { x: -80, z: -115, y: 84, r: 12, seed: 29, spires: 8 },
        { x: 195, z: -110, y: 90, r: 14, seed: 30, spires: 9 },
        { x: 175, z: -30, y: 70, r: 10, seed: 32, spires: 6 },
        { x: 60, z: -150, y: -6, r: 26, seed: 3, spires: 12 },
        { x: 236, z: 92, y: -22, r: 18, seed: 9, spires: 0 },
        { x: 184, z: 168, y: -26, r: 10, seed: 10, spires: 1 },
        { x: -104, z: 104, y: -20, r: 16, seed: 12, spires: 0 },
        { x: -58, z: 172, y: -24, r: 9, seed: 13, spires: 1 },
        { x: 40, z: 214, y: -22, r: 14, seed: 14, spires: 2 },
        { x: 128, z: 236, y: -18, r: 12, seed: 15, spires: 0 },
        { x: -10, z: 260, y: -16, r: 15, seed: 16, spires: 3 },
      ],
      // snowy peaks rising out of the clouds (h: the summit's height, 32–80) behind the raised
      // islands, ≈ 320 u from the Grand Viaduct on the flanks of the views north (hazed by the fog's
      // first third: the farthest layer); one low behind the cathedral
      peaks: [
        { x: -169, z: -109, h: 44, r: 44, seed: 1 },
        { x: -93, z: -166, h: 66, r: 56, seed: 2 },
        { x: -10, z: -196, h: 40, r: 40, seed: 3 },
        { x: 166, z: -184, h: 76, r: 60, seed: 4 },
        { x: 245, z: -142, h: 58, r: 48, seed: 5 },
        { x: 309, z: -80, h: 80, r: 56, seed: 6 },
        { x: -226, z: -33, h: 32, r: 34, seed: 7 },
        { x: 80, z: -215, h: 34, r: 40, seed: 8 },
      ],
    },
  };
}

// =============================================================================================
// 8. Validation — the shared checks, this level's routes, the sky city's coverage
// =============================================================================================

/**
 * Walks that must stay direct (≤ 1.5 × the straight line + 3 on the walk grid): every island is
 * reached from the spawn over the viaducts.
 * @type {[name: string, from: XZ, to: XZ][]}
 */
const ROUTES = [
  ['the spawn → the Obelisks of Morning', [64, 110.5], [64, 97]],
  ['the Obelisks of Morning → the Grand Viaduct → the Court of Radiance', [64, 97], [64, 58]],
  ['the Court → the Grand Stair → the portal', [64, 52.5], [64, 35]],
  ['the Court → the Western Rill\'s bridge → the Garden Viaduct → the Gardens', [57, 49.5], [21, 49.5]],
  ['the Court → the Eastern Rill\'s bridge → the Athenaeum Viaduct → the Athenaeum', [71, 49.5], [108, 49.5]],
  ['the Gardens → the Western Crystal Islet', [20.5, 40], [20.5, 19]],
  ['the Athenaeum → the Eastern Crystal Islet', [108, 36], [108, 19]],
  ['the Gardens → the Terraces of Dawn', [24, 77], [24, 95]],
  ['the Athenaeum → the Lantern Quay', [112, 70], [112, 94]],
  ['the Arrival Terrace → the Terraces of Dawn', [58, 98], [30, 98]],
  ['the Arrival Terrace → the Lantern Quay', [70, 98], [93, 98.5]],
  ['the Court → the cathedral\'s west court', [62, 34.5], [48, 27]],
  ['the Court → the cathedral\'s east court', [66, 34.5], [80, 27]],
  ['the Athenaeum → the Observatory', [115.5, 50], [116, 44.5]],
];

/** The camera pitch where a figure stands (the highGround above y 7.6 → 36°, else 32°). */
const pitchAt = cameraPitch(environment());

/** The shared checks of tools/lib/levelcheck.mjs (strict only with --strict), with this level's routes. */
function validate(level) {
  return checkLevel(level, { g, P }, { strict: !!args.strict, routes: ROUTES, pitchAt, minVillagers: 35 });
}

/** The tile textures a sky level's legend uses (names.js `SKY_TEXTURE_NAMES`: the ones that are tile looks). */
const SKY_TILE_TEXTURES = ['sky_paving', 'sky_plaza', 'sky_inlay', 'sky_rock', 'sky_lip', 'sky_marble_lip', 'sky_marble', 'sky_lawn', 'sky_lawn_flowers'];

/**
 * What the level must hold (the sky city's names, docs/contracts/SKY_CITY.md §4): every type
 * src/engine/level/Owners.js gives `skycity`, every kind / colour of the new types, the extensions
 * of bridge, fence and waterfall, the floating fields, the parts of `environment.sky`, the sky's
 * tile looks. A missing one is an error.
 * @param {Level} level
 */
function coverage(level) {
  const miss = [];
  const need = (what, ok) => { if (!ok) miss.push(what); };
  const objs = /** @type {any[]} */ (level.objects);
  const optsOf = (type, key) => new Set(objs.filter((o) => o.type === type).map((o) => o.opts?.[key]));
  for (const t of ownedBy('skycity', 'types')) need(`a "${t}" object`, objs.some((o) => o.type === t));
  for (const [type, list, key] of /** @type {[string, readonly string[], string][]} */ ([
    ['spire', SPIRE_KINDS, 'kind'], ['pavilion', PAVILION_KINDS, 'kind'], ['arcade', ARCADE_KINDS, 'kind'], ['villa', VILLA_KINDS, 'kind'],
    ['halo', HALO_KINDS, 'kind'], ['skyCrystal', CRYSTAL_KINDS, 'kind'], ['runeCircle', RUNE_KINDS, 'kind'], ['lightBeam', BEAM_COLORS, 'color'],
    ['skyStatue', STATUE_KINDS, 'kind'], ['skyBanner', BANNER_KINDS, 'kind'], ['skyBanner', BANNER_COLORS, 'color'],
    ['planter', PLANTER_KINDS, 'kind'], ['planter', FLOWER_COLORS, 'flowers'], ['floatingIsle', ISLE_KINDS, 'kind'],
  ])) {
    const used = optsOf(type, key);
    for (const k of list) need(`${type} ${key} "${k}"`, used.has(k));
  }
  need('a viaduct (bridge opts.style "viaduct")', optsOf('bridge', 'style').has('viaduct'));
  need('a viaduct with its piers\' hang (bridge opts.piers)', objs.some((o) => o.type === 'bridge' && Number.isFinite(o.opts?.piers)));
  need('a balustrade (fence opts.style "balustrade")', optsOf('fence', 'style').has('balustrade'));
  need('a gilded lamppost (lamppost opts.style "gilded")', optsOf('lamppost', 'style').has('gilded'));
  need('a gilded signpost (signpost opts.style "gilded")', optsOf('signpost', 'style').has('gilded'));
  need('a gilded signpost of three boards', objs.some((o) => o.type === 'signpost' && o.opts?.style === 'gilded' && o.opts.boards === 3));
  need('a fall into the void (waterfall drop)', objs.some((o) => o.type === 'waterfall' && Number.isFinite(o.drop)));
  need('a floating prop at an absolute height (opts.y)', objs.some((o) => Number.isFinite(o.opts?.y)));
  need('a floating islet with a waterfall (opts.fall)', optsOf('floatingIsle', 'fall').has(true));
  need('a floating islet that does not bob', optsOf('floatingIsle', 'bob').has(0));
  for (const k of ownedBy('skycity', 'treeKinds')) need(`tree kind "${k}"`, optsOf('tree', 'kind').has(k));
  need('a vista with a distance, a field of view, a yaw and a depth-of-field scale', objs.some((o) => o.type === 'vista' && o.distance != null && o.fov != null && o.yaw !== 0 && o.dof !== 1));
  const sky = /** @type {any} */ (level.environment).sky;
  for (const k of ['clouds', 'underside', 'islands', 'peaks', 'edgeAO', 'haze', 'lowerClouds']) need(`environment.sky.${k}`, sky?.[k] !== undefined);
  need('environment.sky.islands with spires', (sky?.islands ?? []).some((i) => i.spires > 0));
  const tops = new Set(Object.values(level.legend).flatMap((d) => [d.top, d.side, d.lip, d.riser]));
  for (const t of SKY_TILE_TEXTURES) need(`sky tile texture "${t}" in the legend`, tops.has(t));
  return miss;
}

/**
 * Plan invariants of this level: islands apart, the void margin, the falls on rims, the viaducts'
 * banks at the deck, every tree a sky kind (Owners.js `skycity`: the olive palette; a shared or an
 * arid kind is green, and an arid one makes the game fetch the set-piece kit too).
 */
function planIssues() {
  const out = [];
  const skyTrees = ownedBy('skycity', 'treeKinds');
  /** @type {Map<string, string[]>} kind → the trees' ids */
  const strays = new Map();
  for (const o of P.objects) if (o.type === 'tree' && !skyTrees.includes(o.opts.kind)) strays.set(o.opts.kind, [...(strays.get(o.opts.kind) ?? []), o.id]);
  for (const o of P.objects) if ((o.type === 'lamppost' || o.type === 'signpost') && o.opts.style !== 'gilded') out.push(`${o.id}: a ${o.type} not of the sky city's gilded style`);
  for (const [kind, ids] of strays) out.push(`${ids.length} tree(s) of kind "${kind}", not the sky city's (${skyTrees.join(', ') || 'none owned'}): ${ids.slice(0, 4).join(', ')}${ids.length > 4 ? ' …' : ''}`);
  for (let j = 0; j < D; j++) {
    for (let i = 0; i < W; i++) {
      const id = isle(i, j);
      if (!id) continue;
      if (i < MARGIN || j < MARGIN || i >= W - MARGIN || j >= D - MARGIN) out.push(`island tile (${i}, ${j}) inside the void margin`);
      for (const [di, dj] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const n = isle(i + di, j + dj); if (n && n !== id) out.push(`islands ${ISLE_NAME[id]} and ${ISLE_NAME[n]} touch at (${i}, ${j})`); }
    }
  }
  for (const [id, x0, z0, x1, z1] of VIADUCTS) {
    const dx = Math.sign(x1 - x0); const dz = Math.sign(z1 - z0);
    for (const [x, z] of [[x0 - dx * 0.5, z0 - dz * 0.5], [x1 + dx * 0.5, z1 + dz * 0.5]]) {
      const i = Math.floor(x); const j = Math.floor(z);
      if (!isLand(i, j) || L(i, j) !== LV.BASE) out.push(`${id}: the bank at (${x}, ${z}) is not level-12 land (${T(i, j)}${L(i, j)})`);
    }
  }
  return out.slice(0, 40);
}

// =============================================================================================
// 9. Run
// =============================================================================================

outlines();
base();
sanctum();
arrival();
gardens();
athenaeum();
islets();
dawn();
quay();
rims();
computeBase();
viaducts();
falls();
sanctumProps();
arrivalProps();
gardensProps();
athenaeumProps();
isletProps();
dawnProps();
quayProps();
needles();
theVoid();
people();
signs();
markPaths();
balustrades();
critters();
emitters();
vistas();
regions();
// the sightlines south of every villager, door and sign (the checks fail a hand-placed tree inside one)
addSightlines(P);

const rows = g.rows(levelToChar);
/** @type {Level} */
const raw = /** @type {any} */ ({
  format: LEVEL_FORMAT,
  version: LEVEL_VERSION,
  name: NAME,
  subtitle: 'The City Above the Clouds',
  author: 'Luminati',
  description: 'A 128 × 128 city of white marble and gold on islands floating over a sea of clouds: the Cathedral of the Dawn Halo on the Sanctum Isle with its beam and halos, the Court of Radiance between two rills that fall into the void, the Grand Viaduct from the Arrival Terrace, the Gardens of Aster, the Athenaeum and its observatory, the Crystal Islets, the Terraces of Dawn and the Lantern Quay — nine viaducts, floating islets, crystals, rune circles and camera vistas. Generated by tools/make-aurelis.mjs.',
  width: W,
  depth: D,
  waterLevel: 0.4,
  water: { flow: [0, 0.45], reflect: 0.3, neutral: 0.25, glint: 0.8 },
  environment: environment(),
  spawn: { x: ARRIVAL.spawn.x, z: ARRIVAL.spawn.z, facing: 'up' },
  legend: LEGEND,
  tiles: rows.tiles,
  heights: rows.heights,
  objects: P.objects.map(canonicalObject),
});

const { level, warnings } = normalizeLevel(raw);
level.objects = level.objects.map(canonicalObject);
const errors = validateLevel(level);
for (const p of normalizedChanges(raw, level)) errors.push(`normalizeLevel changed ${p}`);
for (const m of planIssues()) errors.push(`plan: ${m}`);
// the content-text keys (docs/specs/I18N.md §4.10): carried from the current file at the default
// path (never --out), new ones seeded by the file and the text
keyLevel(level, { root, file: FILE });
for (const m of keyIssueLines(level)) errors.push(m);
const report = validate(level);
for (const m of coverage(level)) errors.push(`coverage: ${m} is missing`);
const text = serializeLevel(level);
if (serializeLevel(normalizeLevel(JSON.parse(text)).level) !== text) report.errors.push('serializeLevel is not byte-stable for this level');
if (serializeLevel(parseLevel(text).level) !== text) report.errors.push('parseLevel → serializeLevel is not byte-identical');

// ---- report --------------------------------------------------------------------------------
const stats = levelStats(level);
const heightsUsed = [...new Set(level.heights.join(''))].map(charToLevel).sort((a, b) => a - b);
const objs = /** @type {any[]} */ (level.objects);
const lights = objs.filter((o) => o.type === 'lamppost').length;
const dynamic = objs.filter((o) => ['halo', 'skyCrystal', 'runeCircle'].includes(o.type) || (o.type === 'floatingIsle' && o.opts.bob > 0)).length;
log(`${NAME} → ${path.relative(root, OUT)}: ${stats.width}×${stats.depth}, ${stats.objects} objects, ${stats.walkable} walkable / ${stats.water} water tiles, levels ${heightsUsed.filter((l) => l > 0).join(', ')} (base y ${BASE_Y})`);
log('objects by type:', Object.entries(stats.counts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
log(`lamps (light descriptors) ${lights} · animated props ≈ ${dynamic} · villagers ${objs.filter((o) => o.type === 'npc').length}`);
log('validation:');
for (const m of report.info) log(`  · ${m}`);
for (const m of warnings) log(`  ! normalizeLevel warning: ${m}`);
for (const m of report.warnings) log(`  ! ${m}`);
for (const m of errors) log(`  ✗ ${m}`);
for (const m of report.errors) log(`  ✗ ${m}`);
if (args.ascii) for (const r of level.tiles) console.log(r);

const failed = warnings.length + errors.length + report.errors.length;
const rel = path.relative(root, OUT);
if (args.check) {
  const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') : null;
  if (failed) { console.error(`\n${failed} problem(s) in the generated level.`); process.exit(1); }
  if (old === text) { console.log(`${rel} is up to date (byte-identical).`); process.exit(0); }
  console.error(old == null ? `${rel} does not exist.` : `${rel} differs from the generator output. Re-run without --check to rewrite it.`);
  process.exit(1);
}
if (failed && !args.force) {
  console.error(`\n${failed} problem(s): level NOT written (pass --force to write it anyway for inspection).`);
  process.exit(1);
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, text);
log(failed ? `written with ${failed} problem(s) (--force)` : 'all checks passed ✓');
if (failed) process.exitCode = 1;
