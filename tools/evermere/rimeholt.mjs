/**
 * Rimeholt (`rimeholt`, 72 × 120): the ice citadel at the head of the valley at night under the
 * aurora (22.5) — Chapter Four, *The Bell of Rest*. It never thaws (`frost.until: spring-came`).
 *
 * The climb, south to north, each terrace a whole number of levels above the last (every riser an
 * ice cliff facing the camera, a one-level parapet seen from above):
 *
 *   j 112–119  the Frozen Causeway's south end (L4): the arrival, a cold fire
 *   j 101–111  the tarn (iced water, L2) and the causeway across it (L4)
 *   j  97–100  the north shore: the watch fire, wolves off the ice
 *   j  93–96   the gate stair (L4 → 8) through the gate wall
 *   j  77–92   the Outer Gate court (L8): the garrison's two fires, the guardhouse, the garrison, crows
 *   j  73–76   the barracks stair (east)
 *   j  55–72   the Barracks Ward (L12): the toll's introduction — three dark braziers to relight,
 *              the barracks, the armoury, the kennel, the ward waystone
 *   j  31–54   the Long Stair: three flights, two landings (L16, L20); the swarm comes down it
 *   j  13–30   the Inner Ward (L24): the chapel of the cantors, the Bellkeepers' statues, the
 *              mechanic check, the last waystone (Wenna's line)
 *   j   7–12   the great doors: an ice arch in the wall, the door wardens
 *   j   0–6    the vestibule: the black Hush Bell on its ice arch over the way to the Bell Court
 *
 * The toll (contract §3, the king package's `HushToll`, started by the `hush` belfry): every ≈ 20 s
 * while a fight is engaged, anyone outside a lit brazier's warmth is knocked flat. Braziers here are
 * pairs on one spot (`rh_brazier_<n>` dark, `unless: rh-brazier-<n>`; `rh_brazier_<n>_lit` warm,
 * `when: rh-brazier-<n>`), relit by a background `use` event (it holds nobody: it works mid-fight);
 * once lit they stay lit (the toll here never puts one out). Three fires burn from the start: the
 * watch fire and the garrison's two (the first fights are near them).
 *
 * Lamp descriptors (each warm or cold brazier spends one; a big level shares the 12 lamps): 3 warm
 * from the start, 7 relit, 3 cold (the causeway, the doors) = 13.
 *
 * Owner: author-finale (EVERMERE_CAMPAIGN.md §4). Art pending (second round): the ice crags, the
 * `hush` belfry's arch and footprint, the braziers, the foes' sheets.
 */
import { createGrid, E_, S_ } from '../lib/levelgen.mjs';
import { fbm2 } from '../../src/engine/utils/math.js';
import {
  placer, legendFor, house, tree, rock, crag, belfry, monument, enemy, chest, waystone, event, marker, exit, entrance, emitter, bands, levelRaw,
  companion, startVars, wob, ENTRANCES, FLAGS, COMPANIONS,
} from './common.mjs';

/** @import { LevelBuild } from './common.mjs' */

const W = 72;
const D = 120;
const CX = 36;

/** The terraces' levels. */
const L = { SHORE: 4, TARN: 2, GATE: 8, WARD: 12, LANDING1: 16, LANDING2: 20, INNER: 24 };

/**
 * The stairs (a flight rises one level a row toward the north): name, first column, its south row,
 * the level it starts from, rows, width.
 * @type {[name: string, i: number, j: number, from: number, n: number, w: number][]}
 */
const FLIGHTS = [
  ['The gate stair', 33, 96, L.SHORE, 4, 6],
  ['The barracks stair', 46, 76, L.GATE, 4, 4],
  ['The Long Stair', 33, 54, L.WARD, 4, 6],
  ['The Long Stair, the second flight', 33, 44, L.LANDING1, 4, 6],
  ['The Long Stair, the last flight', 33, 34, L.LANDING2, 4, 6],
];

/**
 * The braziers to relight (`rh-brazier-<n>`): the Barracks Ward's three (the toll's introduction),
 * the first landing's two (the swarm's fight), the Inner Ward's two (the mechanic check).
 * @type {[number, number][]}
 */
const BRAZIERS = [[41.5, 67], [29.5, 61.6], [45.4, 59.2], [29.4, 47.4], [42.6, 47.4], [28.6, 26.4], [42.4, 27.4]];

/** The level of row j inside the walkable span (flights excepted: they write their own). */
function band(j) {
  if (j >= 97) return L.SHORE;
  if (j >= 93) return L.GATE + 1;
  if (j >= 77) return L.GATE;
  if (j >= 73) return L.WARD + 1;
  if (j >= 55) return L.WARD;
  if (j >= 51) return L.LANDING1 + 1;
  if (j >= 45) return L.LANDING1;
  if (j >= 41) return L.LANDING2 + 1;
  if (j >= 35) return L.LANDING2;
  if (j >= 31) return L.INNER + 1;
  return L.INNER;
}

/**
 * The walkable columns of row j: [first, last] (inclusive); outside them the citadel's walls. The
 * riser rows (the flights' rows) have no span but their flight, and the door wall only its doorway.
 * @returns {[number, number]}
 */
function span(j) {
  const w = (seed, amp = 1.4) => Math.round(wob(j, seed, amp));
  if (j >= 117) return [31 + w(11, 0.8), 41 + w(12, 0.8)];
  if (j >= 112) return [27 + w(13), 45 + w(14)];
  if (j >= 101) return [33, 38];
  if (j >= 97) return [22 + w(15, 1), 50 + w(16, 1)];
  if (j >= 93) return [33, 38];
  if (j >= 77) return [16 + w(17), 56 + w(18)];
  if (j >= 73) return [46, 49];
  if (j >= 55) return [12 + w(19, 1.6), 60 + w(20, 1.6)];
  if (j >= 51) return [33, 38];
  if (j >= 45) return [26 + w(21, 0.8), 46 + w(22, 0.8)];
  if (j >= 41) return [33, 38];
  // (the second landing: an alcove in its west wall, behind a spire — the stair's secret)
  if (j >= 35) return [j >= 36 && j <= 38 ? 24 : 28, 44];
  if (j >= 31) return [33, 38];
  if (j >= 13) return [16 + w(23), 56 + w(24)];
  if (j >= 7) return [32, 39];
  return [31, 41];
}

/** @returns {LevelBuild} */
export function build() {
  const g = createGrid({ width: W, depth: D, fill: 'I', level: L.INNER, zone: 'citadel' });
  const P = placer(g);

  // ---- terrain: the terraces inside their spans; outside, the citadel's ice walls rising with
  // the distance (the approach and the tarn among snowy rock and the border's pines) ----
  for (let j = 0; j < D; j++) {
    const [l, r] = span(j);
    const lv = band(j);
    for (let i = 0; i < W; i++) {
      const n = fbm2(i * 0.21, j * 0.21, { seed: 701, octaves: 3 });
      if (i >= l && i <= r) {
        // the ground: snow on the approach, frost cobbles in the courts, ice where the wind scoured them
        const court = j < 93;
        const ch = court ? (n > 0.64 ? 'i' : n < 0.34 ? 'n' : 'r') : (n > 0.66 ? 'i' : 'n');
        g.set(i, j, ch, lv);
        continue;
      }
      const d = i < l ? l - i : i - r;
      const m = fbm2(i * 0.13, j * 0.13, { seed: 707, octaves: 2 });
      // (the walls: a parapet one level above the terrace behind a riser, the side walls stepping up)
      const base = j >= 97 ? L.SHORE : Math.max(lv, band(Math.max(0, j - 4)));
      const rise = (d <= 2 ? 5 : d <= 6 ? 8 : 11) + (m > 0.55 ? 2 : 0) + (j < 31 ? 2 : 0);
      const outer = j >= 97 && d > 4;
      g.set(i, j, outer ? 'T' : j >= 97 ? 'N' : 'I', Math.min(34, base + rise));
    }
  }
  // the riser rows between terraces: a one-level parapet seen from above, a cliff from below, across
  // the width of the terrace north of them (the flights cut through it below)
  for (const [, i0, j0, from, n] of FLIGHTS) {
    const top = from + n;
    const [l, r] = span(j0 - n);
    for (let j = j0 - n + 1; j <= j0; j++) for (let i = l - 1; i <= r + 1; i++) if (g.T(i, j) === 'I' || g.T(i, j) === 'N') g.set(i, j, 'I', top + 1);
    void i0;
  }

  // ---- the tarn: iced water on both sides of the causeway, its shores ----
  g.blob(CX, 106, 25, 6.4, (i, j) => {
    if (j < 101 || j > 111 || i < 12 || i > 60 || (i >= 32 && i <= 39)) return;
    g.set(i, j, '~', L.TARN, { lock: true });
  }, { seed: 711, wobble: 0.14 });
  // the causeway's kerbs: a tile of snow each side, one level above the ice
  for (let j = 101; j <= 111; j++) for (const i of [32, 39]) g.set(i, j, 'n', L.SHORE, { lock: true });
  // (the south and north shores: the land the tarn did not take)
  for (let j = 99; j <= 112; j++) for (let i = 14; i <= 58; i++) if (g.T(i, j) === 'T' || g.T(i, j) === 'N') {
    const inside = Math.hypot((i + 0.5 - CX) / 26, (j + 0.5 - 106) / 7.4) < 1;
    if (inside) g.set(i, j, 'N', L.SHORE + 3);
  }

  // ---- the road (before the flights: they cut their steps into it) ----
  g.path_('The causeway', [[CX, 119.9], [CX, 97]], 4, 'h');
  g.path_('The gate court', [[35.5, 92.9], [36, 88], [42, 82], [47.5, 78.5], [47.5, 77]], 3, 'q');
  g.path_('The barracks road', [[47.5, 72.9], [46.5, 68.5], [41, 63], [36, 58.5], [35.5, 55]], 3, 'q');
  g.path_('The first landing', [[35.5, 50.9], [35.5, 45]], 4, 'q');
  g.path_('The second landing', [[35.5, 40.9], [35.5, 35]], 4, 'q');
  g.path_('The inner ward', [[35.5, 30.9], [35.5, 13]], 4, 'q');
  g.path_('The great doors', [[35.5, 12.9], [35.5, 0]], 4, 'q');
  for (const [name, i, j, from, n, w] of FLIGHTS) g.flight(name, i, j, 'N', from, n, w);

  // ---- the ice: spires and walls of the citadel at the sides and the back, never between the
  // camera and a mark; each on a pad of the ground it stands on ----
  /** An ice crag on walkable ice (a pad of `i` under it: the walls are blocked ground). */
  const ice = (id, x, z, kind, height, width, rot = 0, f = {}) => {
    const lv = g.L(Math.floor(x), Math.floor(z));
    g.rect(Math.floor(x - 1), Math.floor(z - 1), Math.floor(x + 1), Math.floor(z + 1), (i, j) => {
      if (g.T(i, j) === 'I') g.set(i, j, 'i', lv);
    });
    return crag(P, id, x, z, kind, 'ice', height, width, rot, f);
  };
  // the gate wall's towers, either side of the gate stair
  ice('rh_gate_tower_w', 29.5, 95.2, 'pillar', 7, 2.6, 0.3);
  ice('rh_gate_tower_e', 42.5, 95.2, 'pillar', 7.5, 2.6, 1.2);
  // the barracks ward's corners and the Long Stair's flanks
  ice('rh_spire_ward_w', 9.6, 64, 'spire', 12, 3.4, 0.4);
  ice('rh_spire_ward_e', 62.6, 61, 'spire', 13, 3.6, 1.7);
  ice('rh_spire_stair_w', 22.6, 48, 'spire', 14, 3.8, 0.9);
  ice('rh_spire_stair_e', 49.6, 46, 'spire', 15, 4, 2.4);
  ice('rh_spire_landing_e', 47.6, 37, 'spire', 11, 3, 0.2);
  // (the alcove's spire: it hides the stair's secret from the camera)
  crag(P, 'rh_alcove_spire', 28.2, 38.8, 'spire', 'ice', 7.5, 2.2, 0.7);
  // the inner ward's back: two great spires flanking the door wall
  ice('rh_spire_inner_w', 14.2, 17, 'spire', 18, 4.4, 1.1);
  ice('rh_spire_inner_e', 58.4, 15, 'spire', 19, 4.6, 0.3);
  ice('rh_spire_back_w', 24, 4, 'spire', 20, 4, 2);
  ice('rh_spire_back_e', 48.6, 4.6, 'spire', 22, 4.4, 0.8);
  // the great doors: an ice arch in the door wall
  crag(P, 'rh_great_doors', CX, 9.6, 'arch', 'ice', 10, 8.6, 0);
  // ice boulders in the courts (low cover)
  crag(P, 'rh_boulders_gate', 21.6, 88.4, 'boulders', 'ice', 1.8, 2.2, 0.5);
  crag(P, 'rh_boulders_ward', 56.8, 70.6, 'boulders', 'ice', 1.6, 2, 1.4);
  crag(P, 'rh_boulders_inner', 52.6, 17.4, 'boulders', 'ice', 2, 2.2, 0.2);

  // ---- the vestibule: the Hush Bell on its ice arch over the way to the Bell Court ----
  belfry(P, 'hush_bell', CX, 3.2, 'hush', { height: 10, bell: 'black' });

  // ---- the Outer Gate court: the guardhouse, the garrison's fires, its stores ----
  house(P, 'rh_guardhouse', 'The Guardhouse', 22.5, 80.4, { width: 7, depth: 4, stories: 1, wall: 'stone_brick', roof: 'roof_slate', chimney: true, shutters: false, icicles: true }, { text: ['The door is barred from inside. Nobody has lifted the bar in seven years.'] });
  for (const [x, z, cnt, rot] of [[29.6, 79.2, 3, 0.1], [50.6, 87.2, 2, 1.4]]) P.crates(x, z, cnt, rot, 0.8);
  for (const [x, z] of [[26.6, 78.8], [52.4, 89.4], [53, 85.6]]) P.barrel(x, z);
  rock(P, 47.2, 90.4, 0.9, 'snow');
  rock(P, 19.2, 91, 1.1, 'snow');

  // ---- the Barracks Ward: two barracks on its north side, the armoury, the kennel ----
  house(P, 'rh_barracks_w', 'The West Barracks', 20.5, 58.2, { width: 10, depth: 4, stories: 2, wall: 'stone_brick', upperWall: 'stone_brick', roof: 'roof_slate', chimney: true, shutters: true, icicles: true }, { text: ['Bunks for forty, made up neat. The blankets have frozen to the frames.'] });
  house(P, 'rh_barracks_e', 'The East Barracks', 52.5, 58.2, { width: 9, depth: 4, stories: 2, wall: 'stone_brick', upperWall: 'stone_brick', roof: 'roof_slate', chimney: true, shutters: true, icicles: true }, { text: ['A rota on the door: the night watch, every night, for seven years. Nobody has crossed a name off.'] });
  house(P, 'rh_armoury', 'The Armoury', 56, 65.8, { width: 5, depth: 3.5, stories: 1, wall: 'stone_brick', roof: 'roof_slate', chimney: false, shutters: false, icicles: true }, { text: ['Empty racks. Every halberd in Rimeholt is out walking.'] });
  // the kennel's pen in the west of the ward (open to the east)
  P.fence(13.6, 63.6, 21.6, 63.6);
  P.fence(13.6, 63.6, 13.6, 70.4);
  P.fence(13.6, 70.4, 21.6, 70.4);
  for (const [x, z, cnt, rot] of [[27.6, 69.6, 2, 0.2], [59.2, 70.2, 2, 1.5]]) P.crates(x, z, cnt, rot, 0.8);
  for (const [x, z] of [[30.4, 70.4], [44.6, 56.4], [26.6, 57.2]]) P.barrel(x, z);
  rock(P, 24.2, 66.4, 1, 'snow');
  rock(P, 60.2, 62.6, 0.8, 'ice');

  // ---- the landings: drifts against the walls ----
  rock(P, 27.6, 49.6, 0.8, 'snow');
  rock(P, 44.4, 50, 0.9, 'snow');
  rock(P, 42.6, 39.8, 0.8, 'snow');

  // ---- the Inner Ward: the chapel where the cantors sing, the Bellkeepers' statues, the doors ----
  house(P, 'rh_chapel', 'The Cantors\' Chapel', 21.6, 16.6, { width: 7, depth: 5, stories: 1, wall: 'stone_brick', roof: 'roof_slate', chimney: false, shutters: false, gableFront: true, icicles: true }, { text: ['Hymn sheets frozen to the lectern. Every hymn on them is the same four notes, backwards.'] });
  for (const [k, x, z] of /** @type {[number, number, number][]} */ ([[1, 31.2, 24.6], [2, 40.2, 24.2], [3, 31.4, 18.8], [4, 40.2, 18.4]])) monument(P, `rh_statue_${k}`, x, z, 'statue');
  rock(P, 47.4, 28.6, 0.9, 'snow');
  rock(P, 19.4, 27.6, 1, 'ice');
  rock(P, 54.4, 24, 0.8, 'snow');

  // ---- the fires that burn from the start, the cold fires at the doors ----
  // (the arrival's fill: a cold fire north-east of the party's marks — they face the citadel, the camera north of them)
  monument(P, 'rh_causeway_fire', 41.6, 112.2, 'brazier', { fire: 'cold' });
  monument(P, 'rh_watch_fire', 42.4, 98.6, 'brazier', { fire: 'warm' });
  monument(P, 'rh_garrison_fire_w', 30.6, 89.6, 'brazier', { fire: 'warm' });
  monument(P, 'rh_garrison_fire_e', 41.4, 89.6, 'brazier', { fire: 'warm' });
  monument(P, 'rh_door_fire_w', 30.4, 14.2, 'brazier', { fire: 'cold' });
  monument(P, 'rh_door_fire_e', 41.6, 14.2, 'brazier', { fire: 'cold' });
  // the braziers to relight: dark until the flag, the lit one on the same spot after it
  BRAZIERS.forEach(([x, z], k) => {
    monument(P, `rh_brazier_${k + 1}`, x, z, 'brazier', { fire: 'out', unless: `rh-brazier-${k + 1}` });
    monument(P, `rh_brazier_${k + 1}_lit`, x, z, 'brazier', { fire: 'warm', when: `rh-brazier-${k + 1}` });
  });

  // ---- trees: snow pines on the approach and the shores ----
  for (const [x, z, h] of [[25.4, 117.4, 6], [48.4, 117.6, 6.4], [24.6, 113.4, 5.4], [49.6, 113.6, 5.8], [23.6, 99.4, 5.2], [51.4, 98.2, 5.6], [20.4, 97.6, 4.8]]) tree(P, 'snowpine', x, z, h);
  for (const [x, z, h] of [[28.4, 118.8, 4.2], [46.6, 112.6, 4]]) tree(P, 'bare', x, z, h);
  for (const [x, z, s, st] of /** @type {[number, number, number, string][]} */ ([[28.2, 116.2, 0.9, 'snow'], [41.4, 118.6, 1, 'snow'], [26.2, 98.8, 0.8, 'snow'], [24.4, 106, 1.1, 'ice'], [47.6, 104.4, 0.9, 'ice'], [52, 108.4, 0.7, 'ice']])) rock(P, x, z, s, st);

  // ---- the air: mist on the tarn, diamond dust at the gate and the top ----
  emitter(P, 'mist', CX, 106, [40, 2, 9], 36, 0.6);
  emitter(P, 'sparkle', CX, 20, [36, 6, 16], 12, 2.4);
  emitter(P, 'sparkle', CX, 84, [34, 5, 14], 10, 2);

  // ---- people: the companions (a start preset's rally joins them here, on their marks) ----
  const [ROW_TIN, ROW_LINNET, ROW_CORIN, ROW_WENNA] = /** @type {[number, number][]} */ ([[31.6, 113.8], [34.2, 113.4], [36.8, 113.6], [39.4, 113.8]]);
  companion(P, 'corin', ...ROW_CORIN, { facing: 'up' });
  companion(P, 'wenna', ...ROW_WENNA, { facing: 'up' });
  companion(P, 'tin', ...ROW_TIN, { facing: 'up', extra: { unless: FLAGS.crown } });

  // ---- combat: eight packs and the swarm down the Long Stair (foe levels 9–10, elites); all gone
  // once the crown is broken (the epilogue's Rimeholt is empty) ----
  const gone = { unless: FLAGS.crown };
  enemy(P, 'rh_crows', 'rimecrow', 3, 9, 50.4, 86.4, 2, gone);
  enemy(P, 'rh_shore_wolves', 'frostwolf', 4, 9, 27.6, 98.6, 1.4, gone);
  enemy(P, 'rh_gate_guard', 'hushguard', 3, 9, 37.2, 84.4, 2, gone);
  enemy(P, 'rh_gate_cantor', 'cantor', 1, 9, 26.6, 85.6, 0.8, gone);
  enemy(P, 'rh_ward_guard', 'hushguard', 3, 10, 34.6, 65.4, 2.2, gone);
  enemy(P, 'rh_kennel_wolves', 'frostwolf', 4, 10, 17.6, 67, 2, gone);
  enemy(P, 'rh_swarm', 'hushguard', 7, 10, CX, 26, 2.6, { swarm: true, when: 'rh-stair', ...gone });
  enemy(P, 'rh_swarm_cantors', 'cantor', 2, 10, CX, 37.6, 1.4, { when: 'rh-stair', ...gone });
  enemy(P, 'rh_inner_crows', 'rimecrow', 4, 10, 50.6, 27.4, 2.2, gone);
  enemy(P, 'rh_check_cantors', 'cantor', 2, 10, 23.4, 23.4, 1.2, gone);
  enemy(P, 'rh_check_guard', 'hushguard', 3, 10, 31.6, 21.6, 1.6, gone);
  // (one each side of the doorway, 5 u apart, each keeping to its post: their elite plates stand
  // side by side, never stacked into one)
  enemy(P, 'rh_door_wardens', 'hushguard', 2, 10, 35.5, 10.8, 0.5, { elite: true, name: 'Door Warden', spotOffsets: [[-2.5, 0.2], [2.6, 0.2]], ...gone });
  waystone(P, 'rh_ws_ward', 'Barracks Waystone', 39.6, 71);
  waystone(P, 'rh_ws_last', 'The Last Waystone', 47.4, 19.6);
  chest(P, 'rh_chest_gate', 18.4, 84, { gold: 90, potions: 2 });
  chest(P, 'rh_chest_armoury', 59.6, 66.4, { rot: -E_, gold: 120, potions: 1 });
  // (the stair's secret: behind the alcove's spire on the second landing)
  chest(P, 'rh_chest_alcove', 25.4, 37.2, { rot: E_, gold: 150, potions: 2 });

  // ---- story: marks (the party abreast where it halts, all facing north), events, the ways ----
  marker(P, 'rh-vista', CX, 72, 'down');
  marker(P, 'rh-gate-view', CX, 95, 'down');
  marker(P, 'rh-arrive', ...ROW_LINNET, 'up');
  marker(P, 'rh-corin', ...ROW_CORIN, 'up');
  marker(P, 'rh-wenna', ...ROW_WENNA, 'up');
  marker(P, 'rh-tin', ...ROW_TIN, 'up');
  marker(P, 'rh-ward', 34, 62, 'down');
  for (const [name, x, z] of /** @type {[string, number, number][]} */ ([['ward-wenna', 43.2, 70.4], ['ward-linnet', 45.8, 70.2], ['ward-tin', 48.4, 70.4], ['ward-corin', 51, 70.6]])) marker(P, `rh-${name}`, x, z, 'up');
  marker(P, 'rh-stair-top', CX, 34, 'down');
  for (const [name, x, z] of /** @type {[string, number, number][]} */ ([['stair-corin', 31.6, 48.8], ['stair-linnet', 34.2, 48.6], ['stair-wenna', 36.8, 48.6], ['stair-tin', 39.4, 48.8]])) marker(P, `rh-${name}`, x, z, 'up');
  marker(P, 'rh-ws-linnet', 43.8, 22.4, 'right');
  marker(P, 'rh-ws-wenna', 46.4, 22.6, 'left');
  marker(P, 'rh-ws-tin', 41.2, 24.2, 'up');
  marker(P, 'rh-doors', CX, 9, 'down');
  event(P, 'rh_arrival', [0, 0, 1, 1], { on: 'arrive', once: true, if: `not ${FLAGS.crown}`, run: ['call rh-arrival'] });
  event(P, 'rh_gate', [30, 90, 42, 93], { on: 'enter', once: true, background: true, if: `not ${FLAGS.crown}`, run: ['call rh-gate'] });
  event(P, 'rh_barracks', [44, 68, 52, 73], { on: 'enter', once: true, if: `not ${FLAGS.crown}`, run: ['call rh-barracks'] });
  BRAZIERS.forEach(([x, z], k) => event(P, `rh_light_${k + 1}`, [x - 1.3, z - 1.3, x + 1.3, z + 1.3], {
    on: 'use', label: 'Light', background: true, if: `not rh-brazier-${k + 1}`, run: [`set rh-brazier-${k + 1}`, 'call rh-lit'],
  }));
  event(P, 'rh_long_stair', [26, 45, 47, 49], { on: 'enter', once: true, if: `not ${FLAGS.crown}`, run: ['call rh-long-stair'] });
  // (the last waystone's scene at the stone, once the mechanic check has fallen — both its groups: a
  // flag each; never mid-brawl)
  event(P, 'rh_check_guard_down', [0, 0, 1, 1], { on: 'cleared', group: 'rh_check_guard', once: true, background: true, run: ['set rh-check-guard'] });
  event(P, 'rh_check_cantors_down', [0, 1, 1, 2], { on: 'cleared', group: 'rh_check_cantors', once: true, background: true, run: ['set rh-check-cantors'] });
  event(P, 'rh_last_waystone', [44, 17, 51, 23], { on: 'enter', once: true, if: `rh-check-guard and rh-check-cantors and not ${FLAGS.crown}`, run: ['call rh-last-waystone'] });
  exit(P, 'exit_south', [31, 118.6, 41, D], 'evermere', ENTRANCES.evermere.north);
  exit(P, 'exit_doors', [32, 0, 40, 1.4], 'bell-court', ENTRANCES.region);
  entrance(P, 'entry', ENTRANCES.region, CX, 117.2, 'up');
  entrance(P, 'court_doors', ENTRANCES.rimeholt.courtDoors, 34, 6.2, 'down');
  bands(P, g, 'Rimeholt', [
    ['region_vestibule', 'The Hush Bell', 0, 7, 'The way to the Bell Court'],
    ['region_inner', 'The Inner Ward', 7, 31],
    ['region_long_stair', 'The Long Stair', 31, 55],
    ['region_barracks', 'The Barracks Ward', 55, 77, 'Where the Hushguard slept'],
    ['region_gate', 'The Outer Gate', 77, 97],
    ['region_causeway', 'The Frozen Causeway', 97, D, 'The citadel at the head of the valley'],
  ]);

  // ---- dressing (the stretches that read empty; placed last, so no other prop's seed moves): the
  // Bellkeepers' graves by the chapel, the stores of the ward and the gate court, the barracks'
  // benches, cairns against the walls — all low, nothing tall between the camera and a way, a
  // fight or a mark ----
  for (const [x, z] of [[17.2, 21.6], [18.9, 21.9], [17.5, 23.7]]) monument(P, undefined, x, z, 'grave');
  for (const [x, z] of [[55, 22], [16.6, 29.2], [54.4, 91.6]]) monument(P, undefined, x, z, 'cairn');
  P.crates(51.8, 14.8, 2, 0.3, 0.8);
  P.crates(51.6, 81.4, 2, 0.6, 0.8);
  P.crate(13.8, 61.4);
  for (const [x, z] of [[26.6, 14.2], [14.4, 71.6], [18.6, 86.2]]) P.barrel(x, z);
  P.bench(24.4, 61, S_, 2);
  P.bench(49.4, 61, S_, 2);

  const raw = levelRaw({
    name: 'Rimeholt', subtitle: 'The Citadel of Ice',
    description: 'Chapter Four of The Bells of Evermere: the ice citadel at the head of the valley at night under the aurora — the frozen causeway, the Outer Gate, the Barracks Ward and its cold braziers, the Long Stair, the Inner Ward, the great doors and the Hush Bell.',
    g, P, legend: legendFor('winter'),
    water: { flow: [0, 0], reflect: 0.2, neutral: 0.5, glint: 0.3 },
    environment: {
      timeOfDay: 22.5, clock: false, weather: 'frost', border: 'forest', outerScenery: true, godRays: false, dust: true, music: true,
      camera: { distance: 30, pitch: 34 }, highGround: null,
      titleCamera: { x: CX, z: 60, y: 14, driftX: 4, driftZ: 5, distance: 42 },
      season: 'winter',
      aurora: 0.75,
      // (a dusting, so the ice and the cobbles read under it; it lets go when spring comes)
      frost: { until: FLAGS.spring, cover: 0.65, at: [CX, 3] },
      // (a visit in the epilogue: the morning after — no aurora, a soft snow kept, the spring's music,
      // and the court's dawn streaks: by day the fires no longer rule the frame, the threshold keeps
      // the sunlit snow from streaking)
      states: [{ when: FLAGS.spring, time: 7.6, weather: 'clear', aurora: 0, cover: 0.35, streaks: 0.6, soundtrack: { explore: 'firstspring' } }],
      respawn: false,
      // (a night of fires on snow: the braziers' flames are far above any threshold, so the streaks
      // are drawn faint — a quarter of the look's at the default — and the fires read as fires, not
      // as bars across the frame; the fog thinned so the spires read from the causeway)
      cinematic: { streaks: 0.25, streakThreshold: 3 },
      fogScale: 0.75,
      soundtrack: { explore: 'rimeholt', battle: 'hushfight' },
    },
    spawn: { x: CX, z: 117.2, facing: 'up' },
  });

  /**
   * Put the party on its marks abreast (`<prefix>-linnet`, `-corin`, `-wenna`, `-tin`): the player
   * by a walk (or a teleport, unseen on black), the companions — members or, before a start
   * preset's rally, villagers — teleported there and pinned by a zero-length walk.
   * @param {string} prefix @param {{ teleport?: boolean, facing?: string }} [o]
   */
  const halt = (prefix, { teleport = false, facing = 'up' } = {}) => [
    teleport ? `teleport player ${prefix}-linnet ${facing}` : `walk player ${prefix}-linnet nowait`,
    ...['corin', 'wenna', 'tin'].flatMap((who) => [`teleport ${who} ${prefix}-${who} ${facing}`, `walk ${who} ${prefix}-${who} nowait`]),
  ];
  return {
    id: 'rimeholt',
    raw,
    g,
    storyFile: 'rimeholt.story',
    scripts: {
      // ---- the gate under the aurora (opens on black; R1, the only sky shot here). The four
      // abreast at the causeway's end, facing the citadel: every close-up from the north ----
      'rh-arrival': [
        'cutscene',
        '# (the retrograde motif from the first frame: on black the runner waits for its renders)',
        'music rimeholt',
        'teleport player rh-arrive up',
        ...['corin', 'wenna', 'tin'].flatMap((who) => [`teleport ${who} rh-${who} up`, `walk ${who} rh-${who} nowait`]),
        '# on black: the ice gate over the causeway, its fires, the barracks ward lit beyond; then up to the aurora for the toll',
        'shot on rh-gate-view yaw 0 pitch 8 dist 26 fov 44 lift 7',
        'fade in 2.5',
        'shot on rh-gate-view pitch 3 dist 22 lift 13 8 nowait',
        'wait 2.2',
        '# the Hush Bell at the head of the climb: its motif comes down the mountain backwards',
        'toll hush_bell 0.7',
        'wait 3.6',
        '# Linnet looks up at the citadel: a bell-founder hears what is wrong with that bell',
        'shot on player yaw 190 pitch 10 dist 9 fov 28 lift 0.6',
        'face player rh-vista',
        'face corin rh-vista',
        'face wenna rh-vista',
        'face tin rh-vista',
        'shot on player dist 8 5 nowait',
        'player: Hear the beat in it? That bell\'s been tuned against itself. On purpose.',
        '# Corin, beside her, turns to the others',
        'shot on corin yaw 145 pitch 12 dist 9.5 fov 28 lift 0.6',
        'face corin player',
        'shot on corin dist 8.5 5 nowait',
        'Corin: Last chance for anyone to confess they\'ve been lying this whole time…',
        '# the silent knight answers with its note',
        'shot on tin yaw 170 pitch 12 dist 9 fov 28 lift 0.8',
        'face tin rh-vista',
        'sfx tuningFork',
        'bark tin ♪',
        'shot on tin dist 8 3 nowait',
        'wait 1.4',
        'shot on corin yaw 145 pitch 12 dist 8.5 fov 28 lift 0.6',
        'face corin player',
        'shot on corin dist 8 3 nowait',
        'Corin: No? Just me, then.',
        'shot on wenna yaw 215 pitch 12 dist 9 fov 28 lift 0.6',
        'face wenna corin',
        'shot on wenna dist 8 4 nowait',
        'Wenna: Noted. One confession, unpaid. I\'ll put it under sundries.',
        'shot reset 1',
      ],
      // the gate court: the rule of the toll said once, beside play
      'rh-gate': [
        'bark wenna When that bell goes, stand by a fire. I\'m not paying to dig anyone out.',
      ],
      // ---- the Barracks Ward: the toll's introduction — every fire here let go out ----
      'rh-barracks': [
        'cutscene',
        ...halt('rh-ward'),
        '# the ward from above its stair: the barracks, the dark braziers, the Long Stair beyond',
        'shot on rh-ward yaw 0 pitch 36 dist 26 fov 34 lift 1',
        'shot on rh-ward dist 22 6 nowait',
        'wait 1',
        'toll hush_bell 0.8',
        'wait 2.4',
        'wait player',
        '# the four abreast at the head of the stair, looking over the ward: their faces from the north',
        'shot on wenna yaw 200 pitch 12 dist 9 fov 28 lift 0.6',
        'face wenna player',
        'face player rh-ward',
        'face corin rh-ward',
        'face tin rh-ward',
        'shot on wenna dist 8 6 nowait',
        'Wenna: Three beats, then the cold comes down. Anyone not by a fire went flat at the gate — I counted.',
        'shot on player yaw 165 pitch 12 dist 9 fov 28 lift 0.6',
        'face player rh-ward',
        'shot on player dist 8 5 nowait',
        'player: Then we light our own. Brazier iron holds its heat. It only wants a spark.',
        'shot reset 1',
      ],
      // a brazier relit (beside play): a word from whoever is nearest the fire, in turn
      'rh-lit': [
        'sfx braziersLit',
        'seq rh-lit',
        '  * bark player There. Warm iron.',
        '  * bark corin Oh, that\'s lovely. I\'m never leaving this spot.',
        '  * bark wenna One brazier\'s worth of coal. Billed to the King.',
        '  *',
        '    sfx tuningFork',
        '    bark tin ♪',
        '  * bark player Stay by the fire when it rings.',
        '  * bark corin Warmest I\'ve been since the Blossomwood. Which was frozen.',
        '  * bark wenna Seven fires. I\'ll want a receipt.',
      ],
      // ---- the Long Stair: the swarm comes down it ----
      'rh-long-stair': [
        'cutscene',
        'set rh-stair',
        ...halt('rh-stair'),
        '# up the stair from the first landing: the Hushguard come down it in ranks',
        'shot on rh-stair-top yaw 0 pitch 20 dist 24 fov 32 lift 2',
        'toll hush_bell 0.9',
        'shot on rh-stair-top dist 19 4.4 nowait',
        'wait 3.4',
        'wait player',
        '# the four abreast on the landing, the stair before them: their faces from up the stair',
        'shot on wenna yaw 195 pitch 12 dist 9 fov 28 lift 0.6',
        'face wenna rh-stair-top',
        'face corin rh-stair-top',
        'face tin rh-stair-top',
        'face player rh-stair-top',
        'pose wenna ready',
        'shot on wenna dist 8 3 nowait',
        'Wenna: I make it seven. And two of the bell-ringers behind them.',
        '# (Corin stands west of the stair: his camera stays over the stair, clear of the wall beside it)',
        'shot on corin yaw 150 pitch 12 dist 9 fov 28 lift 0.6',
        'face corin rh-stair-top',
        'shot on corin dist 8 3 nowait',
        'Corin: That\'s not a garrison. That\'s a choir.',
        'shot on player yaw 185 pitch 10 dist 8.5 fov 28 lift 0.6',
        'face player rh-stair-top',
        'pose player ready',
        'shot on player dist 7.5 3 nowait',
        'player: Light the fires first. Then them.',
        'pose wenna none',
        'pose player none',
        'shot reset 0.8',
      ],
      // ---- the last waystone: Wenna's line; Tin looks north to the doors, and says nothing ----
      'rh-last-waystone': [
        'cutscene',
        'walk wenna rh-ws-wenna nowait',
        'walk tin rh-ws-tin nowait',
        'walk player rh-ws-linnet',
        'wait wenna',
        'face player wenna',
        'shot on wenna yaw 220 pitch 12 dist 9 fov 28 lift 0.6',
        'face wenna player',
        'shot on wenna dist 8 6 nowait',
        'Wenna: Whatever he is up there, he\'s your family. I\'ll bill him gently.',
        '# (from the north: the waystone, north-east of Wenna, stays out of the frame and off every face)',
        'shot on player yaw 165 pitch 12 dist 9 fov 28 lift 0.6',
        'face player wenna',
        'shot on player dist 8 4 nowait',
        'player: Itemise it. He likes a thing done properly.',
        'wait tin',
        'shot on tin yaw 200 pitch 14 dist 10 fov 30 lift 1.2',
        'face tin rh-doors',
        'emote tin ...',
        'shot on tin dist 9 3.5 nowait',
        'wait 2.4',
        'shot reset 1',
      ],
    },
    main: {
      vars: { ...Object.fromEntries(BRAZIERS.map((_, k) => [`rh-brazier-${k + 1}`, 0])), 'rh-check-guard': 0, 'rh-check-cantors': 0 },
      starts: {
        rest: { level: 'rimeholt', entrance: ENTRANCES.region, vars: startVars('rest', { 'ev-knight-left': 1, 'ev-gate-open': 1 }), quests: { year: 'rest' }, progress: { level: 10 } },
      },
    },
    notes: [
      `rimeholt: ${BRAZIERS.length} braziers to relight (rh-brazier-n: out unless / warm when), 3 warm from the start, 3 cold (the causeway, the doors); the hush belfry in the vestibule starts the king's toll`,
      'rimeholt: frost.until is spring-came; its packs and scenes are gone once the crown is broken, and the epilogue finds it at 7.6 h (states)',
      `rimeholt: Tin's look is ${COMPANIONS.tin.spec.weapon} until the foes' Hushguard sheet becomes its look`,
    ],
  };
}
