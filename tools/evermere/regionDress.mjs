/**
 * The Bells of Evermere — the regions' dressing (author-regions; the review's decision D14): small
 * composed clusters on the walkable ground that reads empty, added last in a region's build, after
 * every hand-placed object, so they fill round it.
 *
 * - **What**: stones (two or three small rocks, touching, never overlapping), a road's barrel or crate
 *   stack, a field's haystack, a garden's flowerbox — the kinds a region names by place (`kindsAt`).
 * - **Where**: natural ground (`ground`), flat round the cluster, ≥ 2 u from every path, clear of
 *   every object and keep-clear zone, outside every story mark, prompt, villager, chest, waystone, way
 *   in or out, pack's ground and boss arena (read from the objects) and the `avoid` rects.
 * - **EV-06's rule** (the camera looks north): nothing taller than a knee (a haystack, a barrel, a
 *   crate stack) stands within 7 u south of a path tile or an `avoid` rect — only stones and
 *   flowerboxes there.
 * - **How many**: until the region has `target` props per 100 walkable tiles (the review's 3).
 *
 * Deterministic (the seeded RNG): the generator's byte-exact check holds.
 */
import { RNG } from '../../src/engine/utils/math.js';

/** Object types that are not props (story, combat, markers, characters). */
const NOT_PROP = new Set(['marker', 'event', 'region', 'enemy', 'npc', 'emitter', 'exit', 'entrance', 'light', 'waystone', 'chest', 'critters']);

/**
 * @typedef {'stones'|'barrel'|'crates'|'hay'|'flowers'} DressKind
 * @param {any} g the region's grid (levelgen `createGrid`)
 * @param {any} P its placer
 * @param {{ seed: number, target?: number, ground: Set<string>, walkable: (i: number, j: number) => boolean,
 *   avoid?: [number, number, number, number][], kindsAt: (x: number, z: number, nearPath: number) => DressKind[] }} o
 * @returns {{ before: number, after: number, walkable: number, added: number }} props per 100 walkable tiles
 */
export function dressRegion(g, P, { seed, target = 3.2, ground, walkable, avoid = [], kindsAt }) {
  const rng = new RNG(seed);
  let walk = 0;
  for (let j = 0; j < g.D; j++) for (let i = 0; i < g.W; i++) if (walkable(i, j)) walk++;
  const props = () => P.objects.filter((o) => !NOT_PROP.has(o.type)).length;
  const before = props();
  const want = Math.ceil((target * walk) / 100);
  const dist = g.pathDistance();
  // (the story's and the fights' ground from the objects themselves: marks, prompts, villagers, chests,
  // waystones, the ways in and out, a pack's ground, a boss's arena)
  const rects = [...avoid];
  for (const o of P.objects) {
    if (o.type === 'enemy') {
      if (o.arena) rects.push([o.x + o.arena.minX, o.z + o.arena.minZ, o.x + o.arena.maxX, o.z + o.arena.maxZ]);
      else { const r = (o.radius ?? 2) + 3; rects.push([o.x - r, o.z - r, o.x + r, o.z + r]); }
    } else if ((o.type === 'event' && o.on === 'use') || o.type === 'exit') {
      if (Number.isFinite(o.minX)) rects.push([o.minX - 1, o.minZ - 1, o.maxX + 1, o.maxZ + 1]);
    } else if (['marker', 'npc', 'chest', 'waystone', 'entrance'].includes(o.type) && Number.isFinite(o.x)) rects.push([o.x - 2.5, o.z - 2.5, o.x + 2.5, o.z + 2.5]);
  }
  const inAvoid = (x, z, pad) => rects.some(([x0, z0, x1, z1]) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad);
  // a knee-high prop stands nowhere within 7 u south of a path tile or an avoid rect (EV-06)
  const tallOk = (x, z) => {
    if (inAvoid(x, z - 3.5, 3.5)) return false;
    const i = Math.floor(x);
    for (let dj = 1; dj <= 7; dj++) for (let di = -2; di <= 2; di++) {
      const ii = i + di; const jj = Math.floor(z) - dj;
      if (g.inMap(ii, jj) && g.pathMask[g.I(ii, jj)]) return false;
    }
    return true;
  };
  const flat = (x, z) => {
    const i = Math.floor(x); const j = Math.floor(z);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!g.inMap(i + di, j + dj) || g.L(i + di, j + dj) !== g.L(i, j) || !ground.has(g.T(i + di, j + dj))) return false;
    }
    return true;
  };
  const free = (x, z, r) => !P.blockedAt(x, z, r) && !P.inClearZone(x, z, r) && !P.VIEWS.some((v) => z > v.z && z < v.z + v.depth && Math.abs(x - v.x) < v.w);
  const cands = [];
  for (let z = 1.5; z < g.D - 1; z += 2.6) for (let x = 1.5; x < g.W - 1; x += 2.6) cands.push([x + rng.range(-0.9, 0.9), z + rng.range(-0.9, 0.9)]);
  rng.shuffle(cands);
  let n = before;
  for (const [x, z] of cands) {
    if (n >= want) break;
    const i = Math.floor(x); const j = Math.floor(z);
    if (!g.inMap(i, j) || !flat(x, z) || dist[g.I(i, j)] < 2 || inAvoid(x, z, 1.5) || !free(x, z, 1.6)) continue;
    const kinds = kindsAt(x, z, dist[g.I(i, j)]).filter((k) => k === 'stones' || k === 'flowers' || tallOk(x, z));
    if (!kinds.length) continue;
    const kind = rng.pick(kinds);
    if (kind === 'stones') {
      // two or three small stones, touching (radius ≈ 0.77 × size), never overlapping
      const k = rng.int(2, 3);
      let a = rng.range(0, Math.PI * 2);
      const s0 = rng.range(0.38, 0.55);
      P.rock(x, z, s0); n++;
      let px = x; let pz = z; let ps = s0;
      for (let m = 1; m < k; m++) {
        const s = rng.range(0.3, 0.45);
        const d = 0.77 * (ps + s) + 0.04;
        const nx = px + Math.cos(a) * d; const nz = pz + Math.sin(a) * d;
        if (!flat(nx, nz) || !free(nx, nz, 0.77 * s + 0.05)) break;
        P.rock(nx, nz, s); n++;
        px = nx; pz = nz; ps = s; a += rng.range(-1.2, 1.2);
      }
    } else if (kind === 'barrel') { P.barrel(x, z, { lying: rng.chance(0.3) }); n++; }
    else if (kind === 'crates') { P.crates(x, z, rng.int(2, 3), rng.range(-0.4, 0.4), 0.75); n++; }
    else if (kind === 'hay') { P.hay(x, z, rng.range(0.7, 0.9)); n++; }
    else if (kind === 'flowers') { P.flowers(x, z, rng.range(0, Math.PI), rng.range(0.9, 1.3)); n++; }
  }
  const after = props();
  return { before: +((100 * before) / walk).toFixed(2), after: +((100 * after) / walk).toFixed(2), walkable: walk, added: after - before };
}
