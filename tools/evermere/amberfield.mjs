/**
 * Amberfield (`amberfield`, 104 × 92): farmland under frost at golden hour (16.6) — Chapter Three of
 * The Bells of Evermere, the Bell of Harvest (docs/contracts/EVERMERE_CAMPAIGN.md §2.6.5, §3). The
 * camera looks north and the land climbs north in four steps toward the abbey:
 *
 *   rows 0–15   the Abbey (level 9): the abbey belfry of the Bell of Harvest (rim-lit by the low
 *               north-west sun), the chapter house, Brother Fallow's lodge, the braziers at the
 *               steps; Tin comes out of the abbey's garden after the toll
 *   rows 16–39  the Harvest Close (level 6): the Mawkin's field — open stubble, the furrows running
 *               east–west for the Reaping; reached up the east ramp (behind the third fog bank)
 *   rows 40–61  Mill Lane (level 4): three frozen windmills on knolls (W, centre, E), the lane
 *               between them closed by two hedgerows of trees; a rime-fog bank stands in each
 *               hedgerow's gate and on the east ramp, an ambush behind each
 *   rows 62–92  the Farm (level 2): the farm road in from the south-west, the harvest supper laid
 *               seven years under snow in the farmyard, the reeve's house, the granary, the cider
 *               press and its cellar, the orchard
 *
 * The region's verb is **wind** (§3): striking a frozen mill's hub (`use`) thaws a patch round it
 * (`frost.patches`), its sails start (architecture: the windmill reads the thaw field) and its gust
 * blows away one rime-fog bank (a live group: mist and rime drifts, `unless: af-mill-<n>`) — and the
 * ambush behind it (`when: af-mill-<n>`). Mill W opens the west hedgerow, mill C the east one, mill E
 * the ramp up to the Close. The hollow cantors come here first (Brother Fallow's lesson: silence the
 * ringers first).
 *
 * Beats (§2.6.5): low gold light over frozen wheat (A1: the rimed mills against the sun); the supper
 * table ("We sat down to eat, and the light never moved."); Brother Fallow and his handbell ("Works on
 * novices too."); the mills; the Harvest Mawkin rises among crows (A2; card *The Harvest Mawkin |
 * Keeper of the Frozen Field*); the coat (Grandda's, with a bell-founder's burns) and the drawing in its
 * pocket (four bells and a fifth, black: *so Mam can stay*); the wish over white (≤ 70 s: "Don't let it
 * be morning, Grandda. Please." / "I'll see what I can do, sparrow." — then Linnet, now: "I asked him. I
 * was ten, and Mam was cold, and I asked him not to let it be morning."; Corin falls silent; Wenna
 * closes her ledger); at the bell, a choice (*Ring it* / *…I can't* — one line from each companion, then
 * the choice again); the third toll (card *The Bell of Harvest | Gold, little field, for the reapers are
 * home*; gold leaves; A3 the wheat wave white → gold); Tin walks out of the falling leaves, lays the coat
 * around her shoulders, kneels and joins (Corin: "Does it… want something?" / Tin: ♪); a red leaf for
 * Dilly; on the way home the farmers, back at their supper, take Tin for the new scarecrow.
 *
 * Fights (foe levels 7–9 against Linnet, Corin and Wenna; nothing respawns): seven packs and three
 * ambushes, the last the mechanic check (a cantor among Hushguard and wolves) before the Close; ≈ 980
 * XP at the foundation's defs (Linnet comes in just under level 8 and leaves the packs at 9).
 *
 * Owner: author-regions (EVERMERE_CAMPAIGN.md §4). Deterministic: randomness only through fbm2.
 */
import { createGrid, E_, W_ } from '../lib/levelgen.mjs';
import { fbm2 } from '../../src/engine/utils/math.js';
import {
  placer, legendFor, borderRing, fill, house, tree, rock, belfry, monument, enemy, boss, chest, waystone, event, marker, exit, entrance, region,
  emitter, levelRaw, companion, castVillager, startVars, ENTRANCES, FLAGS, CAST,
} from './common.mjs';
import { dressRegion } from './regionDress.mjs';

/** @import { LevelBuild } from './common.mjs' */

const W = 104;
const D = 92;
/** The steps' levels. */
const LV = { abbey: 9, close: 6, lane: 4, knoll: 5, farm: 2 };
/** Rows: the abbey's south edge, the Close's south edge, Mill Lane's south edge. */
const ROW = { abbey: 15, close: 39, lane: 61 };
/** The abbey belfry; the Mawkin's home in the Close (its arena relative to it, the gate on its east side). */
const BELFRY = [52, 6];
const MAWKIN = [52, 28];
const ARENA = { minX: -14, maxX: 14, minZ: -9, maxZ: 9 };
const GATE = /** @type {[number, number, number, number]} */ ([14, -3.5, 14, 3.5]);
/**
 * The mills (W, C, E): id, x, z (on its knoll), the hedgerow gate its gust clears: [x, z of the bank].
 * @type {[string, number, number, [number, number]][]}
 */
const MILLS = [
  ['mill_w', 16, 49, [36, 55.5]],
  ['mill_c', 52, 48, [68, 55.5]],
  ['mill_e', 88, 49, [82, 43]],
];
/** The fields (tile rects, inclusive) and their crops: the wheat between the mills, the Close's stubble. */
const WHEAT = /** @type {[number, number, number, number][]} */ ([[22, 58, 32, 60], [40, 58, 50, 60], [58, 58, 64, 60], [72, 58, 84, 60], [24, 43, 32, 47], [60, 43, 64, 46]]);
const STUBBLE = /** @type {[number, number, number, number]} */ ([24, 18, 82, 38]);

/** @returns {LevelBuild} */
export function build() {
  const g = createGrid({ width: W, depth: D, fill: 'a', level: LV.farm, zone: 'farm' });
  const P = placer(g);
  const noise = (i, j, seed, f = 0.2) => fbm2(i * f, j * f, { seed, octaves: 3 });

  // =============================================================================================
  // Terrain: the four steps, the knolls, the hedgerows, the fields
  // =============================================================================================
  for (let j = 0; j < D; j++) {
    for (let i = 0; i < W; i++) {
      const lv = j <= ROW.abbey ? LV.abbey : j <= ROW.close ? LV.close : j <= ROW.lane ? LV.lane : LV.farm;
      const n = noise(i, j, 601);
      g.set(i, j, n > 0.63 ? 'e' : 'a', lv);
    }
  }
  // the abbey rise: the precinct between wooded flanks; the Close between its own woods
  g.rect(0, 0, W - 1, ROW.abbey, (i, j) => { if (i < 30 || i > 74 || j < 2) g.set(i, j, 'T', LV.abbey + (j < 2 ? 2 : 0)); });
  g.rect(0, ROW.abbey + 1, W - 1, ROW.close, (i, j) => { if (i < 20 || i > 86) g.set(i, j, 'T', null); });
  // the knolls the mills stand on
  for (const [, x, z] of MILLS) g.blob(x, z, 3.6, 3.2, (i, j) => g.set(i, j, null, LV.knoll), { seed: 611 + x, wobble: 0.1 });
  // the hedgerows across Mill Lane (rows of trees on blocked ground), a gate in each at the lane; the
  // two rows either side of a gate dry-stone wall ends (no maple crowns over the gap: the bank shots)
  for (const x0 of [35, 67]) g.rect(x0, ROW.close + 1, x0 + 2, ROW.lane, (i, j) => { if (j < 53 || j > 57) g.set(i, j, j >= 51 && j <= 59 ? 'x' : 'T', null); });
  // the farm's woods (west of the road, the south-east corner) and the field edges
  g.blob(6, 76, 4, 9, (i, j) => g.set(i, j, 'T', null), { seed: 621, wobble: 0.2 });
  g.blob(100, 66, 3, 4, (i, j) => g.set(i, j, 'T', null), { seed: 622, wobble: 0.2 });
  // the fields: wheat (farmland) between the mills, the Close's stubble with its furrows (east–west)
  for (const [i0, j0, i1, j1] of WHEAT) fill(g, i0, j0, i1, j1, 'F', null, { lock: true });
  // (the furrows lie on the Reaping's frost-stalk rows: z = the arena's minZ + 1.1 + 2.3k, the
  // guardians' layout — the row's tile)
  const furrows = new Set();
  for (let z = MAWKIN[1] + ARENA.minZ + 1.1 - 2.3 * 2; z <= STUBBLE[3] + 1; z += 2.3) furrows.add(Math.floor(z));
  g.rect(...STUBBLE, (i, j) => g.set(i, j, furrows.has(j) ? 'F' : 'u', null, { lock: true }));
  // the orchard's fallen leaves and the farmyard's trodden earth
  g.blob(84, 77, 13, 9, (i, j) => { if (!g.isLocked(i, j) && g.T(i, j) !== 'T') g.set(i, j, 'e', null); }, { seed: 631, wobble: 0.15 });
  g.blob(34, 74, 9, 5, (i, j) => { if (!g.isLocked(i, j) && g.T(i, j) !== 'T') g.set(i, j, 'd', null); }, { seed: 632, wobble: 0.2 });

  // the border: the forest ring, the farm road out at the south-west
  borderRing(g, 'T', { n: 2, gaps: [[17, 90, 22, 91]] });

  // =============================================================================================
  // Roads and steps: the farm road, the farm steps, Mill Lane, the ramps, the Close's paths
  // =============================================================================================
  g.path_('Farm road', [[19.5, 91.9], [20, 78], [17.5, 67], [16, 64.6]], 3, '.');
  g.path_('Yard lane', [[20, 76], [34, 79.4], [54, 79.4], [64, 76.6]], 3, '.');
  g.flight('Farm steps', 14, 63, 'N', LV.farm, 2, 4);
  // the press steps: Mill Lane down to the cider press (drifted shut while the frost holds — the
  // mills' fog gates the lane — and open once the bell has rung: the walk home)
  g.flight('Press steps', 55, 63, 'N', LV.farm, 2, 3);
  g.path_('Mill Lane', [[15.6, 61], [17, 55.5], [34.4, 55.5]], 3, '.');
  g.path_('Mill Lane centre', [[38.6, 55.5], [66.4, 55.5]], 3, '.');
  g.path_('Mill Lane east', [[70.6, 55.5], [86, 55.5], [88, 53]], 3, '.');
  g.flight('East ramp', 80, 41, 'N', LV.lane, 2, 4);
  g.flight('Field stair', 24, 41, 'N', LV.lane, 2, 4);
  g.path_('Close path', [[82, 38.6], [76, 30], [52, 21], [52, 19.2]], 3, '.');
  g.flight('Abbey steps', 50, 18, 'N', LV.close, 3, 4);
  // the abbey's yard: flagstones round the belfry and before the houses
  // (between the houses round the belfry, and the strip before their doors — none behind their roofs)
  const yard = (i, j) => { if (!g.isLocked(i, j) && g.T(i, j) !== 'T') { g.set(i, j, 'q', null, { lock: true }); g.pathMask[g.I(i, j)] = 1; } };
  g.rect(45, 3, 59, ROW.abbey, yard);
  g.rect(36, 11, 68, ROW.abbey, yard);

  // =============================================================================================
  // The abbey: the belfry, the chapter house, Fallow's lodge, the braziers at the steps
  // =============================================================================================
  belfry(P, 'belfry', BELFRY[0], BELFRY[1], 'abbey', { height: 10 });
  house(P, 'chapter_house', 'The Chapter House', 40.5, 8.25, { width: 6, depth: 4.5, stories: 2, wall: 'stone_brick', upperWall: 'stone_brick', roof: 'roof_slate', icicles: true, shutters: false, chimney: false }, {
    text: ['The chapter house. Seven years of hymn sheets, frozen to the lectern in the middle of a verse.'],
  });
  house(P, 'fallows_lodge', 'Brother Fallow\'s Lodge', 63.5, 8.75, { width: 5, depth: 3.5, wall: 'stone_brick', roof: 'roof_slate', icicles: true, chimney: true }, {
    text: ['A note on the door: "Gone to ring at the knights. Back for vespers. — F." It has been there seven years.'],
  });
  monument(P, 'af_brazier_w', 41.6, 14.6, 'brazier', { fire: 'warm' });
  monument(P, 'af_brazier_e', 62.4, 14.6, 'brazier', { fire: 'warm' });
  monument(P, 'af_grave_1', 34.6, 4.6, 'grave');
  monument(P, 'af_grave_2', 37, 4.4, 'grave');

  // =============================================================================================
  // The mills, the fog banks and their rime drifts (the walls the gusts blow away)
  // =============================================================================================
  for (const [id, x, z] of MILLS) P.add('windmill', { id, x, z, rotation: 0.25, opts: { height: 6.6, roof: 'roof_thatch', seed: P.nextSeed() } });
  MILLS.forEach(([, , , [bx, bz]], k) => {
    const n = k + 1;
    const unless = `af-mill-${n}`;
    if (n < 3) {
      // a hedgerow's gate: two drifts across it (touching, never overlapping)
      for (const [m, dz] of [[1, -1.3], [2, 1.3]]) rock(P, bx, bz + dz, 1.3, 'snow', { id: `af_bank_${n}_${m}`, unless });
      emitter(P, 'mist', bx, bz, [6, 2.4, 8], 26, 0.3, { id: `af_fog_${n}`, unless, params: { alpha: 0.42, sizeEnd: 4.2, color: '#f2f0ec', colorEnd: '#d8d4d0' } });
    } else {
      // the foot of the east ramp: three drifts across it
      for (const [m, x] of [[1, 80.05], [2, 82], [3, 83.95]]) rock(P, x, 41.1, 1, 'snow', { id: `af_bank_${n}_${m}`, unless });
      emitter(P, 'mist', bx, bz - 1, [8, 2.4, 6], 26, 0.3, { id: `af_fog_${n}`, unless, params: { alpha: 0.42, sizeEnd: 4.2, color: '#f2f0ec', colorEnd: '#d8d4d0' } });
    }
  });
  // the field stair from the Close down to mill W (the shortcut home: a drift seals it until the toll)
  for (const [m, x] of [[1, 24.05], [2, 26], [3, 27.95]]) rock(P, x, 41.1, 1, 'snow', { id: `af_stair_drift_${m}`, unless: FLAGS.harvest });
  for (const [m, x] of [[1, 55.05], [2, 57], [3, 58.95]]) rock(P, x, 62.5, 1, 'snow', { id: `af_press_drift_${m}`, unless: FLAGS.harvest });

  // =============================================================================================
  // The farm: the reeve's house and the supper table, the granary, the cider press, the orchard
  // =============================================================================================
  house(P, 'reeves_house', 'The Reeve\'s House', 30, 69.75, { width: 5.5, depth: 4, wall: 'timber_frame', roof: 'roof_thatch', icicles: true, woodpile: true, chimney: true }, {
    text: ['The reeve\'s door stands open, as it has for seven years. The supper is outside, where the light was.'],
  });
  house(P, 'granary', 'The Abbey Granary', 46, 69.75, { width: 5, depth: 4, wall: 'stone_brick', roof: 'roof_slate', icicles: true, chimney: false, shutters: false }, {
    text: ['Seven years of grain, never threshed. It smells of a summer nobody had.'],
  });
  house(P, 'cider_press', 'The Cider Press', 62, 70.25, { width: 5, depth: 3.5, wall: 'wood_planks', roof: 'roof_thatch', icicles: true, sign: true, doorHood: true }, {
    text: ['The press still holds its last load of apples — frozen solid, mid-squeeze.'],
  });
  // the harvest supper, laid seven years under snow (the long table in the yard, its benches)
  P.add('table', { id: 'supper', x: 34, z: 75.6, rotation: 0, opts: { shape: 'rect', width: 4, depth: 1.1, cloth: true, items: true, candle: true } });
  P.bench(34, 74.6, 0, 3.6, false);
  P.bench(34, 76.6, Math.PI, 3.6, false);
  P.hay(24.6, 72.6, 1);
  P.hay(41.6, 74.2, 0.8);
  P.barrel(58.4, 72.4);
  P.barrel(59.4, 73, { lying: true, rotation: 0.4 });
  P.crates(66.6, 76.4, 2, 0.1, 0.8);
  P.fence(22.6, 82.6, 28.6, 82.6);
  P.fence(40, 82.6, 52, 82.6);
  P.sign(22.6, 84.6, ['↑ {Mill Lane} · {the Abbey}', '→ {The Cider Press}', '↓ {Evermere}'], { rotation: -0.12, boards: 3 });
  // the cider cellar's cache: a drift on its hatch until the toll
  rock(P, 66.6, 73.2, 0.9, 'snow', { id: 'af_cellar_drift', unless: FLAGS.harvest });

  // =============================================================================================
  // Trees: the orchard's maples, gold birches in the hedgerows' ends, maples at the abbey
  // =============================================================================================
  // (the orchard's rows parted 2 u either side of a north–south aisle down its middle, x 84: the
  // camera looks north, so a walker in the aisle is never under a crown; a tree the aisle or the
  // east edge takes still spends its seed, so every later prop keeps its own)
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
    const x0 = 74 + c * 4 + (r % 2) * 2;
    const x = x0 < 84 ? x0 - 2 : x0 + 2;
    const z = 70 + r * 4.5;
    if (x0 === 84 || x > 97) { P.nextSeed(); continue; }
    tree(P, c % 3 === 1 ? 'goldbirch' : 'maple', x, z, 4.4 + ((r + c) % 3) * 0.3);
  }
  /** @type {[string, number, number, number][]} */
  const trees = [
    ['maple', 34, 13.2, 5], ['maple', 72.4, 12.6, 5.2], ['goldbirch', 32.6, 9.4, 5.6], ['maple', 71.6, 5.4, 4.8],
    ['goldbirch', 22.4, 24.6, 5.4], ['maple', 84.4, 20.6, 5], ['goldbirch', 22.6, 34.4, 5.2],
    ['maple', 9.4, 44.4, 5], ['goldbirch', 26.6, 49.4, 5.2], ['maple', 45.4, 44.4, 5], ['goldbirch', 61.4, 51.4, 5.4], ['maple', 98.4, 46.4, 5],
    ['maple', 26.6, 66.4, 5.2], ['goldbirch', 52.6, 66.4, 5.4], ['maple', 12.6, 84.4, 5], ['goldbirch', 14.6, 86.4, 5], ['maple', 63.4, 88.6, 5.2],
  ];
  for (const [kind, x, z, h] of trees) tree(P, kind, x, z, h);
  for (const [x, z, s] of [[10.6, 66.4, 0.8], [44.6, 63.6, 0.9], [92.6, 60.4, 0.8], [62.4, 41.8, 0.8], [28.4, 39.2, 0.9]]) rock(P, x, z, s);
  for (const [x, z, s] of [[8.6, 56.6, 0.9], [96.4, 56.4, 1], [48.6, 85.6, 0.8], [76.6, 87.4, 0.9]]) rock(P, x, z, s, 'snow', { unless: FLAGS.harvest });

  // =============================================================================================
  // Atmosphere: the rimed field's haze and crows while frozen; leaves and the harvest after the toll
  // =============================================================================================
  emitter(P, 'dust', 52, 52, [70, 4, 18], 30, 1.6, { id: 'af_dust', unless: FLAGS.harvest, params: { color: '#f4ead8', colorEnd: '#c8bca8', hdr: 1.05 } });
  emitter(P, 'leaves', 52, 28, [50, 5, 22], 50, 3, { id: 'af_leaves_close', when: FLAGS.harvest });
  emitter(P, 'leaves', 84, 76, [26, 5, 18], 40, 3, { id: 'af_leaves_orchard', when: FLAGS.harvest });
  emitter(P, 'leaves', 52, 52, [60, 5, 14], 36, 3, { id: 'af_leaves_lane', when: FLAGS.harvest });
  P.critters('af_crows_yard', 'bird', 34, 78.6, 4, 2.4, { when: `${FLAGS.harvest} and ${FLAGS.tin}` });
  P.critters('af_birds_orchard', 'bird', 84, 80, 4, 3, { when: FLAGS.harvest });

  // =============================================================================================
  // People: Old Mabry at the supper; Brother Fallow by the press; the farmers back after the toll;
  // the companions (rally); Tin in the abbey's garden after the toll
  // =============================================================================================
  P.npc('mabry', 'Old Mabry', 'farmer', 27.6, 78.4, '#d8b456', [], {
    facing: 'up', wander: 0, behaviour: 'post', title: 'Reeve of Amberfield',
    spec: { hair: 'hairWhite', hairStyle: 'short', beard: 'full', hat: 'none', outfit: { top: '#8a5a2e', bottom: '#4a3a2e', accent: 'brown', style: 'vest', shirt: 'cream' } },
    talk: [
      `if ${FLAGS.harvest}`,
      '  Old Mabry: Look at it. Gold to the hedges. I\'d forgotten wheat could move.',
      '  Old Mabry: Sit down, sit down. The pie\'s seven years cold and still the best in the valley.',
      '  stop',
      'cycle af-mabry',
      '  * Old Mabry: We sat down to eat, and the light never moved. The others went to Evermere when the cold set in. I stayed with the supper.',
      '  * Old Mabry: Somebody has to keep the places laid. When they come home, they\'ll want to know where to sit.',
      '  * Old Mabry: The mills went still the same night. Hit one on the hub, if you\'ve the arm for it. They always did need a kick to start.',
    ],
  });
  castVillager(P, 'fallow', 58.6, 78.6, { facing: 'left', wander: 0.4 });
  P.npc('cob', 'Cob', 'farmer', 36.4, 74.2, '#a8822e', [], {
    facing: 'down', wander: 0.6, behaviour: 'wander', when: FLAGS.harvest,
    spec: { hair: 'hairBrown', hairStyle: 'short', beard: 'mustache', hat: 'wide', outfit: { top: '#a8822e', bottom: '#4a3a2e', accent: 'brown', style: 'vest', shirt: 'cream' } },
    talk: [
      'Cob: Seven years in Evermere sleeping on my sister\'s floor. You\'ve no idea what she snores like.',
      '- And then the abbey bell, clear across the valley, and we all just — got up and walked home.',
    ],
  });
  P.npc('saffy', 'Saffy', 'villager', 31.4, 74, '#ec9234', [], {
    facing: 'down', wander: 0.6, behaviour: 'wander', when: FLAGS.harvest,
    spec: { female: true, hair: 'hairBlonde', hairStyle: 'ponytail', outfit: { top: '#c8502a', bottom: '#6a4c22', accent: 'brown', style: 'dress', shirt: 'cream' }, gear: { apron: 'cream' } },
    talk: [
      'Saffy: That knight of yours is the best scarecrow Amberfield\'s ever had. Not one crow\'s touched the pie.',
      '- Tell it it\'s welcome to the field any year it likes.',
    ],
  });
  P.npc('ebba', 'Ebba', 'innkeeper', 61.4, 74.6, '#8a2a22', [
    'First pressing in seven years. It\'s a bit sharp. So am I.',
    'A draught for the road? Brother Fallow blesses them. I mostly just bottle them.',
  ], {
    facing: 'down', wander: 0.3, behaviour: 'wander', script: 'shopkeeper', action: 'shop', item: 'Healing Draught', title: 'The Cider Wife', when: FLAGS.harvest,
    spec: { female: true, hair: 'hairRed', hairStyle: 'bun', outfit: { top: '#8a2a22', bottom: '#4a3a2e', accent: 'brown', style: 'dress', shirt: 'cream' }, gear: { apron: '#f2dc96' } },
  });
  companion(P, 'corin', 19.4, 86.6);
  companion(P, 'wenna', 21.4, 87.4);
  companion(P, 'tin', 61.4, 12.6, { joined: false, facing: 'left', extra: { when: FLAGS.harvest } });

  // =============================================================================================
  // Combat: seven packs, three ambushes behind the fog, the Mawkin in the Close
  // =============================================================================================
  enemy(P, 'af_wolves_farm', 'frostwolf', 3, 7, 22.4, 70.4, 2.2, { unless: FLAGS.harvest });
  enemy(P, 'af_crows_orchard', 'rimecrow', 3, 7, 86.4, 78.4, 2.4, { unless: FLAGS.harvest });
  enemy(P, 'af_crows_millw', 'rimecrow', 3, 7, 23.6, 52.4, 2.2, { unless: FLAGS.harvest });
  enemy(P, 'af_ambush1_guards', 'hushguard', 2, 8, 42.4, 54.4, 1.8, { when: 'af-mill-1', unless: FLAGS.harvest });
  enemy(P, 'af_ambush1_cantor', 'cantor', 1, 8, 45.6, 57.6, 1, { when: 'af-mill-1', unless: FLAGS.harvest });
  enemy(P, 'af_wolves_millc', 'frostwolf', 3, 8, 57.6, 44.6, 2, { unless: FLAGS.harvest });
  enemy(P, 'af_ambush2_guards', 'hushguard', 2, 8, 74.4, 54.4, 1.8, { when: 'af-mill-2', unless: FLAGS.harvest });
  enemy(P, 'af_ambush2_wolves', 'frostwolf', 2, 8, 77.6, 57.4, 1.6, { when: 'af-mill-2', unless: FLAGS.harvest });
  enemy(P, 'af_crows_mille', 'rimecrow', 4, 8, 92.4, 55.4, 2.4, { unless: FLAGS.harvest });
  enemy(P, 'af_check_cantor', 'cantor', 1, 9, 84.6, 30.6, 1, { when: 'af-mill-3', unless: FLAGS.harvest });
  enemy(P, 'af_check_guards', 'hushguard', 2, 9, 79.4, 33.4, 1.8, { when: 'af-mill-3', unless: FLAGS.harvest });
  enemy(P, 'af_check_wolves', 'frostwolf', 2, 9, 76.4, 28.4, 1.6, { when: 'af-mill-3', unless: FLAGS.harvest });
  // (its heap of straw under the coat stays where it fell until the wish takes the group away, under
  // the memory's white: Linnet has the coat)
  boss(P, 'mawkin', 'mawkin', 9, MAWKIN[0], MAWKIN[1], ARENA, GATE, { name: 'The Harvest Mawkin', when: 'af-mawkin-rises', unless: 'af-coat-taken' });
  waystone(P, 'af_ws_lane', 'Mill Lane Waystone', 57.6, 58.4);
  waystone(P, 'af_ws_close', 'Close Waystone', 84.6, 37.4);
  chest(P, 'af_chest_millw', 11.6, 51.8, { rot: E_, gold: 70, potions: 1 });
  chest(P, 'af_chest_orchard', 97.4, 84.6, { rot: W_, gold: 60, potions: 1, upgrade: 'maxMp' });
  chest(P, 'af_chest_abbey', 33.6, 11.2, { rot: E_, gold: 120, potions: 1 });
  chest(P, 'af_cache', 66.6, 73.2, { gold: 140, potions: 2, when: FLAGS.harvest });

  // =============================================================================================
  // Story: marks, events, the exit and the entrances, the regions
  // =============================================================================================
  marker(P, 'af-entry', 19.6, 88.4, 'up');
  marker(P, 'af-mills', 52, 50, 'down');
  // (every conversation: the speakers abreast on a `row`, ≥ 3.4 u apart, half-turned toward its
  // look point 3 u south — their singles from the front leave the others out of frame)
  // the supper: Mabry and the three abreast south of the table, the supper behind them
  marker(P, 'af-supper', 34, 75.6, 'down');
  row(P, 'af-supper', 27.6, 78.4, ['mabry', 'linnet', 'corin', 'wenna']);
  // Fallow by the press, the three abreast west of him
  row(P, 'af-press', 48.2, 78.6, ['wenna', 'linnet', 'corin', 'fallow']);
  // the banks (the fog's look after each gust)
  MILLS.forEach(([, , , [bx, bz]], k) => marker(P, `af-bank-${k + 1}`, bx, bz, 'down'));
  // the Close: the three in a file north to south at its east end, looking west at the field (their
  // singles from the west-south-west); the Mawkin's rise (A2), the card's look east of it
  // (at the arena's mouth, east of its gate and west of the check pack)
  for (const [n, z] of /** @type {[string, number][]} */ ([['corin', 28.6], ['linnet', 32], ['wenna', 35.4]])) marker(P, `af-close-${n}`, 69.5, z, 'left');
  marker(P, 'af-close', MAWKIN[0], MAWKIN[1], 'down');
  marker(P, 'af-mawkin-card', MAWKIN[0] + 5.5, MAWKIN[1] + 0.5, 'down');
  // the wish: the three abreast where the Mawkin stood
  row(P, 'af-wish', MAWKIN[0] - 3.4, MAWKIN[1] + 3, ['corin', 'linnet', 'wenna']);
  // the toll: where Linnet strikes, the landmark the front rolls toward (the Close), the wheat, the
  // row before the belfry (Tin comes to its east end)
  marker(P, 'af-ring', BELFRY[0], 10.2, 'up');
  // (the landmark the front rolls toward: the farm below Mill Lane, where the default front crosses the
  // landmark shot top to bottom)
  marker(P, 'toll-landmark', BELFRY[0], 67, 'up');
  marker(P, 'af-wheat', 52, 56, 'up');
  row(P, 'af-abbey', 45.2, 12, ['wenna', 'corin', 'linnet', 'tin']);
  // the scarecrow: the farmers, Tin and the three abreast in the yard
  row(P, 'af-yard', 24.2, 80.6, ['saffy', 'cob', 'tin', 'wenna', 'linnet', 'corin']);

  event(P, 'af_arrival', [0, 0, 1, 1], { on: 'arrive', once: true, if: 'not af-arrived', run: ['call af-arrival'] });
  // (Fallow's lesson only while the frost holds the field: not after the Mawkin has risen)
  event(P, 'af_fallow', [52, 74, 60, 82], { on: 'enter', once: true, if: 'not af-fallow-met and not af-mawkin-rises', run: ['call af-fallow'] });
  MILLS.forEach(([id, x, z], k) => event(P, `af_${id}`, [x - 1.6, z + 1.8, x + 1.6, z + 3.4], { on: 'use', label: 'Strike the hub', run: [`call af-mill-${k + 1}`] }));
  // (the Mawkin's rise at the arena's mouth — not over the check pack's homes, east of it)
  event(P, 'af_close', [66.5, 24, 72, 34], { on: 'enter', once: true, if: 'af-mill-3 and not af-mawkin-rises', run: ['call af-mawkin'] });
  event(P, 'af_mawkin_down', [0, 1, 1, 2], { on: 'cleared', group: 'mawkin', once: true, run: ['call af-wish'] });
  event(P, 'af_toll', [49.6, 9.2, 54.4, 11.4], { on: 'use', label: 'Ring', if: `af-wish-done and not ${FLAGS.harvest}`, run: ['call af-toll'] });
  // (a band across the farm: every way from the abbey to the exit crosses it)
  event(P, 'af_scarecrow', [0, 76, 104, 84], { on: 'enter', once: true, if: `${FLAGS.harvest} and party:tin`, run: ['call af-scarecrow'] });
  event(P, 'af_cellar_hint', [52, 70, 70, 80], { on: 'enter', once: true, background: true, if: `${FLAGS.harvest} and party:corin`, run: ['call af-cellar-hint'] });

  exit(P, 'exit_south', [17, 90.6, 23, D], 'evermere', ENTRANCES.evermere.east);
  entrance(P, 'entry', ENTRANCES.region, 19.6, 88.4, 'up');
  // (a start preset's arrival: the Close's east end, beside its waystone)
  entrance(P, 'af_close_entry', 'af-close-entry', 86.4, 34.4, 'left');

  // the dressing (the review's D14): composed clusters on the ground that reads empty — after every
  // hand-placed object, off every path, mark, prompt and fight ground; nothing knee-high south of a walk
  // line (EV-06)
  const legend = legendFor('autumn');
  const groundOf = (legend) => new Set(Object.entries(legend).filter(([, d]) => d.walkable && !d.stairs && !d.water && !/path|cobble|tiles|plank|slate|flag|deck|ice/.test(d.top ?? '')).map(([k]) => k));
  const dressing = dressRegion(g, P, {
    seed: 7303, ground: groundOf(legend), walkable: (i, j) => !!legend[g.T(i, j)]?.walkable,
    // the abbey's flowerboxes; the fields' haystacks and stones; the farm's barrels and crates by its lanes
    kindsAt: (x, z, d) => (z <= ROW.abbey + 1 ? ['flowers', 'stones'] : z > ROW.lane + 1 && d <= 4 ? ['barrel', 'crates', 'hay', 'stones'] : ['hay', 'stones', 'stones']),
  });

  region(P, 'region_abbey', 'The Abbey of Amberfield', 'Amberfield', [0, 0, W, ROW.abbey + 1], 'Where the Bell of Harvest hangs');
  region(P, 'region_close', 'The Harvest Close', 'Amberfield', [0, ROW.abbey + 1, W, ROW.close + 1]);
  region(P, 'region_lane', 'Mill Lane', 'Amberfield', [0, ROW.close + 1, W, ROW.lane + 1], 'Three mills, and not a breath of wind');
  region(P, 'region_farm', 'The Reeve\'s Farm', 'Amberfield', [0, ROW.lane + 1, W, D]);

  const raw = levelRaw({
    name: 'Amberfield', subtitle: 'The Bell of Harvest',
    description: 'Chapter Three of The Bells of Evermere: farmland under frost at golden hour — a harvest supper seven years under snow, three stopped windmills and their fog, the Harvest Mawkin in its field, the abbey of the Bell of Harvest.',
    g, P, legend,
    environment: {
      timeOfDay: 16.6, clock: false, weather: 'frost', border: 'forest', outerScenery: true, godRays: true, dust: true, music: true,
      camera: { distance: 30, pitch: 34 }, highGround: null,
      titleCamera: { x: 52, z: 52, y: 3, driftX: 6, driftZ: 4, distance: 34 },
      godRayAreas: [{ minX: 20, maxX: 90, minZ: 42, maxZ: 60, y: 3, count: 4, seed: 41 }, { minX: 30, maxX: 74, minZ: 18, maxZ: 38, y: 4.5, count: 3, seed: 43 }],
      scenery: { southGap: 8 },
      season: 'autumn',
      frost: {
        until: FLAGS.harvest, cover: 1, at: [...BELFRY],
        patches: MILLS.map(([, x, z], k) => ({ when: `af-mill-${k + 1}`, at: [x, z], r: 7 })),
      },
      states: [{ when: FLAGS.harvest, time: 16.9, weather: 'clear' }],
      respawn: false,
      soundtrack: { explore: 'harvest', battle: 'hushfight', boss: 'guardian' },
      cinematic: { streaks: 1.1, streakThreshold: 2.2 },
      foliage: {
        cropAreas: [
          ...WHEAT.map(([i0, j0, i1, j1]) => ({ x: i0, z: j0, w: i1 - i0 + 1, h: j1 - j0 + 1, kind: 'wheat' })),
          { x: STUBBLE[0], z: STUBBLE[1], w: STUBBLE[2] - STUBBLE[0] + 1, h: STUBBLE[3] - STUBBLE[1] + 1, kind: 'stubble' },
        ],
      },
    },
    spawn: { x: 19.6, z: 88.4, facing: 'up' },
  });

  return { id: 'amberfield', raw, g, storyFile: 'amberfield.story', scripts: SCRIPTS, main: MAIN_PART, notes: [...NOTES, `amberfield: dressing — ${dressing.before} → ${dressing.after} props per 100 walkable tiles (${dressing.added} added, ${dressing.walkable} walkable tiles)`] };
}

/**
 * A row of speakers abreast, west to east `gap` apart at z: a marker each (`<scene>-<name>`), the
 * row's middle (`<scene>-mid`) and the point they half-turn toward, 3 u south of it (`<scene>-look`):
 * their singles from the front leave the others out of frame (docs/ai/CINEMATIC_CAMPAIGNS.md §4.3).
 * @param {import('./common.mjs').Placer} P @param {string} scene @param {number} x0 @param {number} z
 * @param {string[]} names @param {number} [gap]
 */
function row(P, scene, x0, z, names, gap = 3.4) {
  names.forEach((n, k) => marker(P, `${scene}-${n}`, x0 + k * gap, z, 'down'));
  const mid = x0 + ((names.length - 1) * gap) / 2;
  marker(P, `${scene}-mid`, mid, z, 'down');
  marker(P, `${scene}-look`, mid, z + 3, 'down');
}

// =============================================================================================
// The story (story/amberfield.story). Lengths at reading pace (0.06 s a character + 0.6 s a line)
// are in each scene's comment; the budgets are the contract's §10. Staging: every conversation
// stands its speakers abreast on a `row` (≥ 3.4 u apart, half-turned toward the row's look point),
// each line on a single from the front (the west end from yaw 8, the east end from yaw 352, a
// middle from yaw 0 at fov 22), each single a cut and a push as long as its lines read (`say`).
// =============================================================================================

/** @param {number} v */
const r1 = (v) => Math.round(v * 10) / 10;
/** Everyone to their row marks: the walks together. @param {string} scene @param {[string, string][]} who [id, its name in the row] */
const toRow = (scene, who) => who.map(([id, n]) => `walk ${id} ${scene}-${n} nowait`);
/** Everyone half-turned toward the row's look point (again after every cut: a member's row is set as seen). @param {string} scene @param {string[]} ids */
const faceRow = (scene, ids) => ids.map((id) => `face ${id} ${scene}-look`);
/** The reading time of lines (0.06 s a character + 0.6 s a line). @param {string[]} lines */
const reading = (lines) => lines.reduce((n, l) => n + 0.06 * l.replace(/^[^:]*:\s*/, '').length + 0.6, 0);
/**
 * A speaker's single: a cut from the front, the faces, a push as long as its lines read, the lines.
 * @param {string} who @param {number} yaw @param {string[]} lines @param {string[]} [faces]
 * @param {{ dist?: number, pitch?: number, fov?: number, lift?: number }} [o]
 */
function say(who, yaw, lines, faces = [], { dist = 9, pitch = 12, fov = 26, lift = 0.6 } = {}) {
  const secs = r1(reading(lines) + 0.6);
  return [`shot on ${who} yaw ${yaw} pitch ${pitch} dist ${dist} fov ${fov} lift ${lift}`, ...faces, `shot on ${who} yaw ${yaw + 3} dist ${r1(dist - 1.2)} ${secs} nowait`, ...lines];
}
/** A row's singles: the west end, the east end, a middle (tighter). */
const WEST = 8;
const EAST = 352;
const MID = { fov: 22 };
/** The file at the Close's east end looks west: its singles from the west, turned away from the others (north end 260, south end 280). */
const CLOSE = { north: 260, south: 280 };

const SUPPER = ['mabry', 'player', 'corin', 'wenna'];
const PRESS = ['wenna', 'player', 'corin', 'fallow'];
const WISH = ['corin', 'player', 'wenna'];
const ABBEY = ['wenna', 'corin', 'player'];
const YARD = ['saffy', 'cob', 'tin', 'wenna', 'player', 'corin'];

/**
 * One mill's script: the first strike plays its scene (the hub struck, the patch, the sails, the
 * gust blowing the fog bank away and the ambush behind it); later strikes only knock.
 * @param {number} n 1 | 2 | 3
 * @param {string} line the line after the gust (Corin's, Wenna's or Linnet's) — said over the bank
 */
/**
 * Each bank's establishing yaw and pitch: the first two from the east, looking down into the gap in
 * the hedgerow (dry-stone ends either side of it, the maples beyond them); the third from the south.
 */
const BANK_SHOT = [[70, 40], [70, 40], [0, 30]];
function millScript(n, line) {
  const id = MILLS[n - 1][0];
  const who = line.startsWith('Corin:') ? 'corin' : line.startsWith('Wenna:') ? 'wenna' : 'player';
  return [
    `if af-mill-${n}`,
    `  face player ${id}`,
    '  sfx hammerHit',
    '  bark player The sails are turning. That\'s all this one has to give.',
    '  stop',
    'cutscene',
    `face player ${id}`,
    `shot on ${id} yaw 20 pitch 14 dist 14 fov 32 lift 3`,
    `shot on ${id} yaw 26 dist 12.5 3 nowait`,
    'wait 0.4',
    'sfx hammerHit',
    'shake 0.25',
    `set af-mill-${n}`,
    'sfx millStart',
    'wait 1.6',
    '# the gust: leaves streaming east along the lane, the fog bank torn away — and what it hid',
    `shot on af-bank-${n} yaw ${BANK_SHOT[n - 1][0]} pitch ${BANK_SHOT[n - 1][1]} dist 22 fov 30 lift 0.5`,
    `effect leaves af-bank-${n} 1.4`,
    'sfx windGust',
    `shot on af-bank-${n} yaw ${BANK_SHOT[n - 1][0] + 6} dist 20 2 nowait`,
    'wait 1.4',
    '# the line on its speaker',
    `shot on ${who} yaw 0 pitch 12 dist 9 fov 26 lift 0.6`,
    `face ${who} down`,
    `shot on ${who} yaw 3 dist 7.8 ${r1(reading([line]) + 0.6)} nowait`,
    line,
    'shot reset 0.6',
  ];
}

/** @type {Record<string, string[]>} */
const SCRIPTS = {
  // ---- the arrival (≈ 38 s read: A1 over the rimed mills, the supper and Mabry's line, Wenna's tally) ----
  'af-arrival': [
    'cutscene',
    'set af-arrived',
    'teleport player af-entry up',
    '# on black: A1 — the rimed mills against the low sun, low and long, frost on the standing wheat',
    'shot on af-mills yaw 330 pitch 14 dist 30 fov 22 lift 3',
    ...toRow('af-supper', [['player', 'linnet'], ['corin', 'corin'], ['wenna', 'wenna']]),
    'fade in 2.4',
    'shot on af-mills yaw 334 pitch 13 dist 27 6 nowait',
    'wait 4',
    '# the supper in the farmyard, laid seven years under snow',
    'shot on af-supper yaw 0 pitch 30 dist 15 fov 32 lift 0.6',
    'shot on af-supper yaw 6 dist 13 6 nowait',
    'wait player',
    'wait corin',
    'wait wenna',
    ...faceRow('af-supper', SUPPER),
    ...say('mabry', WEST, ['Old Mabry: We sat down to eat, and the light never moved.'], faceRow('af-supper', SUPPER)),
    ...say('wenna', EAST, ['Wenna: Twelve places, eleven empty. And a pie nobody\'s cut. That\'s a supper owed.'], faceRow('af-supper', SUPPER)),
    ...say('mabry', WEST, ['Old Mabry: Abbey bell\'s up the hill, past the mills. They\'ve not turned since. Nor has anything.'], faceRow('af-supper', SUPPER)),
    'shot reset 1',
    'quest af-harvest start',
  ],

  // ---- Brother Fallow and his handbell (≈ 40 s read: Corin cut off mid-word, the lesson of the bells) ----
  'af-fallow': [
    'cutscene',
    'set af-fallow-met',
    ...toRow('af-press', [['player', 'linnet'], ['corin', 'corin'], ['wenna', 'wenna'], ['fallow', 'fallow']]),
    'shot on af-press-mid yaw 4 pitch 16 dist 9 fov 40 lift 0.6',
    'shot on af-press-mid yaw 8 dist 8.5 4 nowait',
    'wait player',
    'wait corin',
    'wait wenna',
    ...faceRow('af-press', PRESS),
    ...say('corin', 0, ['Corin: Afternoon, Brother! We\'re after the abbey bell, and I was just telling these two about the time I wrestled a—'], faceRow('af-press', PRESS), MID),
    '# the handbell, once: Corin stops',
    'sfx chime',
    'emote fallow note',
    'emote corin ...',
    'wait 1.2',
    ...say('fallow', EAST, ['Brother Fallow: Works on novices too.'], faceRow('af-press', PRESS)),
    ...say('player', 0, ['player: A handbell. Does it work on the Hushguard?'], faceRow('af-press', PRESS), MID),
    ...say('fallow', EAST, [
      'Brother Fallow: Seven years I\'ve rung it at them. A bell-note stills them, for a breath. They listen.',
      'Brother Fallow: But there are cantors in the fields now — hollow things in choir robes, ringing bells of their own. When a cantor rings, the knights mend.',
      'Brother Fallow: So. Ringers first. Then the knights. Then supper.',
    ], faceRow('af-press', PRESS)),
    'home fallow 58.4 78.6',
    'shot reset 0.8',
    'quest af-harvest stage mills',
  ],
  // Fallow when talked to
  fallow: [
    `if ${FLAGS.harvest}`,
    '  Brother Fallow: Gold to the hedges. I rang this little bell for seven years so I\'d not forget what that sound was for.',
    '  Brother Fallow: Go on home, bell-founder. And mind your knight. It listens better than any novice I ever had.',
    '  stop',
    'cycle af-fallow-talk',
    '  * Brother Fallow: Ringers first. The cantors mend the knights; a knight with no cantor is only armour with an opinion.',
    '  * Brother Fallow: The mills? Strike the hub. Old Mabry swears by it, and he\'s been wrong about everything else.',
    '  * Brother Fallow: Something walks in the Harvest Close at dusk. Which is always, now. It wears a coat.',
  ],

  // ---- the mills: a first strike (≈ 11 s each: the hub, the sails, the gust and the bank, one line) ----
  'af-mill-1': millScript(1, 'Corin: There\'s the wind! And — oh, lovely. There\'s what was in the fog.'),
  'af-mill-2': millScript(2, 'Wenna: Fog cleared, hedge open, knights behind it. I\'ll invoice the miller.'),
  'af-mill-3': millScript(3, 'player: The way up to the Close. Ringers first — remember.'),

  // ---- the Harvest Mawkin (≈ 24 s read: the empty Close, crows, the Mawkin rising, the card) ----
  'af-mawkin': [
    'cutscene',
    ...toRow('af-close', [['player', 'linnet'], ['corin', 'corin'], ['wenna', 'wenna']]),
    '# the Close from its east end: stubble to the far hedges, the abbey above, crows on the furrows',
    'shot on af-close yaw 70 pitch 16 dist 26 fov 30 lift 2',
    'shot on af-close yaw 74 dist 23 6 nowait',
    'wait player',
    'wait corin',
    'wait wenna',
    'face player af-close',
    'face corin af-close',
    'face wenna af-close',
    'wait 0.6',
    '# A2: the field lifts — the Mawkin bursts out of the frozen wheat in its crows (its intro in the',
    '# scene: the burst at f60, awake at f96, done at f156)',
    'shot on af-close yaw 0 pitch 12 dist 18 fov 32 lift 4',
    'set af-mawkin-rises',
    'shot on af-close yaw 0 dist 16.5 3.4 nowait',
    'wait 1',
    'sfx crowFlock',
    'shake 0.4',
    'wait 1.6',
    '# the card once it is awake, beside it (the look 5.5 u east of it: the Mawkin left of the text in every language)',
    'shot on af-mawkin-card yaw 0 pitch 14 dist 18 fov 32 lift 3',
    'title The Harvest Mawkin | Keeper of the Frozen Field',
    ...say('corin', CLOSE.north, ['Corin: That\'s a scarecrow. Why is it the size of a barn?'], ['face corin af-close']),
    ...say('wenna', CLOSE.south, ['Wenna: It\'s wearing a coat. Who dresses a scarecrow in a good coat?'], ['face wenna af-close']),
    'shot reset 0.6',
  ],

  // ---- the coat, the drawing and the wish (≈ 64 s read: the coat off the straw, a fade to the three
  // where the Mawkin stood, the drawing, the memory over white, line 8, the silences) ----
  'af-wish': [
    'cutscene',
    'wait 1.4',
    '# the straw heap where the Mawkin fell, and the coat on it (the camera follows the fallen boss\'s body)',
    'shot on mawkin yaw 10 pitch 20 dist 11 fov 30 lift 0.8',
    'shot on mawkin yaw 14 dist 9.5 7.4 nowait',
    'wait 1.4',
    'player: It\'s Grandda\'s coat. These burns on the cuffs — that\'s bell-metal. He never would wear gloves.',
    'give osmund-coat',
    'fade out 0.6',
    'teleport player af-wish-linnet up',
    'teleport corin af-wish-corin up',
    'teleport wenna af-wish-wenna up',
    '# (the members pinned on their marks: a zero-length walk directs them)',
    'walk corin af-wish-corin',
    'walk wenna af-wish-wenna',
    ...faceRow('af-wish', WISH),
    'shot on player yaw 0 pitch 13 dist 8.6 fov 22 lift 0.6',
    'fade in 0.6',
    'pose player kneel',
    'shot on player yaw 3 dist 7.4 2.4 nowait',
    'player: There\'s something in the pocket.',
    'give drawing',
    '# the drawing: four bells, and a fifth, black, in a child\'s hand',
    ': A child\'s drawing, folded small. Four bells in a row, and a fifth, coloured in black. Under it, in big uneven letters: SO MAM CAN STAY.',
    'pose player none',
    '# the memory: the shared white veil, a girl\'s voice, an old man\'s (under the white the heap where',
    '# the Mawkin fell goes: Linnet has the coat)',
    'music off',
    'sfx memoryChime',
    'shot on player yaw 3 dist 6.8 6 nowait',
    '# (the white held under both lines — the whole memory over white — and let go after them)',
    'flash white 0.8 hold',
    'wait 0.8',
    'set af-coat-taken',
    'Young Linnet: Don\'t let it be morning, Grandda. Please.',
    'Osmund: I\'ll see what I can do, sparrow.',
    '# (the window closes on the white, a beat, then the white lets go)',
    'wait 0.5',
    'flash white 2',
    'wait 1',
    '# Linnet, now (her face, close; nobody else in frame)',
    ...say('player', 0, ['player: I asked him. I was ten, and Mam was cold, and I asked him not to let it be morning.'], faceRow('af-wish', ['player']), { dist: 7.6, fov: 20, pitch: 10 }),
    '# Corin says nothing (a silence, written); Wenna closes her ledger',
    'shot on corin yaw 8 pitch 12 dist 9 fov 24 lift 0.6',
    'face corin af-wish-look',
    'shot on corin yaw 11 dist 7.8 2.8 nowait',
    'emote corin ...',
    'wait 2.4',
    'shot on wenna yaw 352 pitch 12 dist 9 fov 24 lift 0.6',
    'face wenna player',
    'shot on wenna yaw 355 dist 7.8 2.8 nowait',
    'sfx close',
    'emote wenna ...',
    'wait 2.2',
    'set af-wish-done',
    'music on',
    'shot reset 1',
    'quest af-harvest stage bell',
  ],

  // ---- the third toll (≈ 36 s to control after the choice: the choice, the toll shot, the wheat wave,
  // the card, Tin out of the leaves, the coat, the join, a leaf for Dilly) ----
  'af-toll': [
    'cutscene',
    'teleport player af-abbey-linnet up',
    ...toRow('af-abbey', [['corin', 'corin'], ['wenna', 'wenna']]),
    'wait corin',
    'wait wenna',
    ...faceRow('af-abbey', ABBEY),
    'shot on player yaw 0 pitch 12 dist 9 fov 22 lift 0.6',
    'shot on player yaw 3 dist 7.8 4 nowait',
    'loop',
    '  choice Ring the Bell of Harvest?',
    '    > Ring it',
    '      break',
    '    > …I can\'t',
    ...say('corin', 0, ['Corin: You can. And if you can\'t, I\'ll tell everyone you did. I\'m very convincing.'], faceRow('af-abbey', ABBEY), MID).map((l) => `      ${l}`),
    ...say('wenna', WEST, ['Wenna: You were ten. A debt that old, the harbour writes off. Ring it, love.'], faceRow('af-abbey', ABBEY)).map((l) => `      ${l}`),
    '      shot on player yaw 0 pitch 12 dist 9 fov 22 lift 0.6',
    ...faceRow('af-abbey', ['player']).map((l) => `      ${l}`),
    '      shot on player yaw 3 dist 7.8 3 nowait',
    'teleport player af-ring up',
    '# (the two parked beside the ring point: out of the hammer\'s close-up)',
    'teleport corin 55.4 13.4 up',
    'walk corin 55.4 13.4',
    'teleport wenna 57.2 12.6 up',
    'walk wenna 57.2 12.6',
    '# (the flag first: the release waits for the thaw, and the front stages what it brings and takes —',
    '# drifts, fog, leaves, the farmers, Tin)',
    `set ${FLAGS.harvest}`,
    'call toll-shot',
    '# A3: the wheat wave from the south, low — white to gold under the turning sails behind the front',
    'shot on af-wheat yaw 12 pitch 20 dist 30 fov 30 lift 2',
    'shot on af-wheat yaw 15 pitch 19 dist 28 4 nowait',
    'title The Bell of Harvest | Gold, little field, for the reapers are home',
    '# Tin walks out of the falling leaves to the row\'s east end',
    'teleport player af-abbey-linnet up',
    'shot on 56.6 12 yaw 0 pitch 14 dist 13 fov 30 lift 0.8',
    'effect leaves af-abbey-tin 1.2',
    ...faceRow('af-abbey', ABBEY),
    'walk tin af-abbey-tin nowait',
    'shot on 56.6 12 yaw 6 dist 11.5 5 nowait',
    'wait tin',
    'face tin player',
    'face player tin',
    ...say('player', 0, ['player: Tin?'], ['face player tin'], MID),
    '# the coat: the two in one frame',
    'shot on 53.7 12 yaw 0 pitch 12 dist 10 fov 30 lift 0.6',
    'face tin player',
    'pose tin kneel',
    ': The knight takes the old coat from her arms and lays it around her shoulders. Then it kneels.',
    'wait 1',
    ...say('corin', 0, ['Corin: Does it… want something?'], ['face corin tin'], MID),
    'shot on tin yaw 352 pitch 12 dist 9 fov 26 lift 0.8',
    'face tin player',
    'shot on tin yaw 355 dist 7.8 3 nowait',
    'sfx tuningFork',
    'bark tin ♪',
    'wait 1.6',
    'pose tin none',
    'party join tin as warden',
    `set ${FLAGS.tin}`,
    '# a red leaf comes down: one for Dilly',
    'effect leaves player 0.5',
    ...say('player', 0, ['player: One for Dilly.'], faceRow('af-abbey', ['player']), MID),
    'quest af-harvest done',
    '# a rime crow on the abbey\'s belfry lifts and flies north (the King\'s eyes)',
    'shot on belfry yaw 0 pitch 18 dist 24 fov 32 lift 6',
    'sfx crowCaw',
    'effect crows belfry 0.4',
    'wait 1.8',
    'shot reset 1',
    'quest year stage rest',
    'give red-leaf',
  ],

  // ---- the walk home: the farmers back at the supper take Tin for the new scarecrow (≈ 20 s read) ----
  'af-scarecrow': [
    'cutscene',
    ...toRow('af-yard', [['saffy', 'saffy'], ['cob', 'cob'], ['tin', 'tin'], ['wenna', 'wenna'], ['player', 'linnet'], ['corin', 'corin']]),
    'shot on af-yard-mid yaw 0 pitch 18 dist 9 fov 40 lift 0.8',
    'shot on af-yard-mid yaw 3 dist 8.6 5 nowait',
    'wait tin',
    'wait saffy',
    'wait cob',
    'wait player',
    ...faceRow('af-yard', YARD),
    'face tin down',
    ...say('saffy', WEST, ['Saffy: Oh, look, Cob — they\'ve brought us a new mawkin. Isn\'t it handsome?'], ['face saffy tin']),
    ...say('cob', 0, ['Cob: Doesn\'t even blink. Best one we\'ve ever had.'], ['face cob down'], MID),
    '# the crows come down and settle round it; it holds very still, politely',
    'shot on tin yaw 0 pitch 18 dist 9 fov 28 lift 1',
    'face tin down',
    'sfx crowCaw',
    'shot on tin yaw 4 dist 8 5 nowait',
    'emote tin ...',
    'wait 2.4',
    ...say('wenna', 0, ['Wenna: It\'s a knight. It\'s with us. It doesn\'t do crows.'], ['face wenna saffy'], MID),
    'bark tin ♪',
    'home saffy 31.4 74',
    'home cob 36.4 74.2',
    'shot reset 0.8',
  ],
  'af-cellar-hint': [
    'emote corin idea',
    'bark corin The drift\'s gone off the cellar hatch. Cider wife won\'t miss a bottle. Or a chest.',
  ],
};

/** story/main.json's part of Amberfield: its quest, the coat and the drawing, Dilly's leaf, the actors, the presets. */
const MAIN_PART = {
  items: {
    'osmund-coat': { name: 'Grandda\'s Coat', text: 'Osmund Halloway\'s old work coat, taken off the Harvest Mawkin. Bell-metal burns on both cuffs.', key: true },
    drawing: { name: 'A Child\'s Drawing', text: 'Four bells in a row and a fifth, coloured in black. Underneath, in a child\'s letters: SO MAM CAN STAY.', key: true },
    'red-leaf': { name: 'Red Leaf', text: 'A maple leaf from Amberfield, red as a forge. Dilly has never seen one fall.', key: true },
  },
  quests: {
    'af-harvest': {
      title: 'The Stopped Mills',
      text: 'Amberfield\'s harvest stands frozen in the fields. Its abbey holds the Bell of Harvest.',
      stages: [
        { id: 'mills', text: 'Brother Fallow\'s lesson: the cantors ring and the knights mend. Silence the ringers first. The mills\' fog closes the lane to the abbey.' },
        { id: 'bell', text: 'The coat was Grandda\'s. The drawing was mine. The Bell of Harvest waits at the abbey.' },
      ],
    },
  },
  actors: {
    fallow: { name: CAST.fallow.name, preset: CAST.fallow.preset, portraitColor: CAST.fallow.portraitColor, talk: 'fallow' },
    // (Linnet at ten: the child's build with her red ponytail, green eyes and the forge's browns)
    'young-linnet': {
      name: 'Young Linnet', preset: 'child', portraitColor: '#e0753a',
      spec: { female: true, hair: 'hairRed', hairStyle: 'ponytail', eyes: 'green', outfit: { top: '#6e4a32', bottom: '#3a3640', accent: 'brown', style: 'tunic', shirt: 'cream' } },
    },
  },
  starts: {
    harvest: { level: 'amberfield', entrance: ENTRANCES.region, vars: startVars('harvest', { 'ev-knight-left': 1 }), quests: { year: 'harvest' }, progress: { level: 8 } },
    'harvest-mawkin': {
      level: 'amberfield', entrance: 'af-close-entry',
      vars: startVars('harvest', { 'ev-knight-left': 1, 'af-arrived': 1, 'af-fallow-met': 1, 'af-mill-1': 1, 'af-mill-2': 1, 'af-mill-3': 1 }),
      quests: { year: 'harvest', 'af-harvest': 'mills' },
      progress: { level: 9 },
    },
    'harvest-toll': {
      level: 'amberfield', entrance: 'af-close-entry',
      vars: startVars('harvest', { 'ev-knight-left': 1, 'af-arrived': 1, 'af-fallow-met': 1, 'af-mill-1': 1, 'af-mill-2': 1, 'af-mill-3': 1, 'af-mawkin-rises': 1, 'af-wish-done': 1, 'af-coat-taken': 1 }),
      items: { 'osmund-coat': 1, drawing: 1 },
      quests: { year: 'harvest', 'af-harvest': 'bell' },
      progress: { level: 10 },
    },
  },
};

const NOTES = [
  'amberfield: second round — A1 / A2 / A3 and the cards on the real mills, Mawkin and thaw; the coat on the Mawkin\'s real straw heap',
  'amberfield: the Mawkin needs introOnSpawn (it comes with af-mawkin-rises); the ambushes come with the mills\' flags',
];
