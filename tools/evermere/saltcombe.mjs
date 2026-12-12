/**
 * Saltcombe (`saltcombe`, 112 × 88): a harbour town on a cove locked in sea ice at 10.5 in the
 * morning — Chapter Two of The Bells of Evermere, the Bell of Tides (docs/contracts/
 * EVERMERE_CAMPAIGN.md §2.6.4, §3). The camera looks north over the cove: the town climbs the north
 * shore, the bay lies frozen in front of it, the lighthouse stands on the headland in the north-east
 * and the cove's mouth opens behind it, east, where the fog hides the edge of the world.
 *
 *   rows 0–12   the Upper Town (level 8) on the clifftop: the chapel, cottages, the clifftop lane east
 *               to the headland — Gull Steps, choked by an icefall until the toll (the shortcut home)
 *   rows 13–31  Harbour Row and the Quay (level 3): the harbour office (Wenna's), the chandlery, the
 *               net loft, the fishmonger's; the Chapel Steps up to the Upper Town; the quay apron
 *   rows 32–79  the Bay (water, iced: walkable while frozen — `frost.ice`): ships locked in the ice; the
 *               mole out from the quay's east end, broken in the middle (a sloop's deck spans the
 *               gap), its far end; the harbour basin east of it with the old mooring rock in the
 *               middle — Old Gullet's arena; the north-east beach under the cliff stair
 *   east        the Lighthouse Head (level 8, rows 2–32): the lighthouse belfry of the Bell of Tides
 *   west        the coast road (level 3) from the entry in the south-west up to the quay
 *   south       the cove's low south cliffs
 *
 * The region's verb is **the bay ice** (§3): the way to the lighthouse runs out along the mole,
 * across the ice ship to ship, through the basin; Wenna's keys open the holds — the Prosper's hold
 * holds the region's one swarm, the Hushguard stowed in it (the boarding); Old Gullet's holes in the
 * ice are the boss's grammar (the gullet package). The toll breaks the ice along the front; after it
 * the way home is the clifftop lane.
 *
 * Beats (§2.6.4): S1 — the ships in the ice from high; Wenna fines the frozen gulls ("That's a mooring
 * fee, that is."); her lamp count ("Two thousand five hundred and fifty-seven lamps. Somebody owes me
 * for the oil."); she joins by wrenching the harbour office's door off its hinges ("I'll want that
 * back."); the boarding; Old Gullet (card *Old Gullet | the Thing under the Bay*; S2); the receipt
 * (*One kraken, removed. Paid: no.*); the second toll (card *The Bell of Tides | Turn, little tide,
 * bring the boats back to shore*): the sea ice breaks, the bay turquoise; the *Patience* sails in —
 * Jory wakes ("You've gone grey, Wenna." / "And you've gone nowhere, you great lump."), his clue (old
 * Halloway on the north road, ringing a bell black as a kettle) — Linnet says nothing; memory flash 2
 * ("Tell her it's only one night."); Wenna: "The harbour's got its master back. And I've an invoice
 * to deliver, soon as I find out who it's made out to."; a seashell for Dilly. After the thaw Bessa's fish stall sells draughts.
 *
 * Fights (foe levels 5–7 against Linnet, Corin and Wenna; nothing respawns): six packs, the boarding
 * swarm and the mechanic check on the headland; ≈ 700 XP at the foundation's defs, then Old Gullet.
 *
 * STUB-ERA PLACEMENTS (until the level checks walk on `frost.ice` and ship decks — thaw and
 * architecture, wave 1): every foe that is not a flier starts on stone or sand (the mole, the quay,
 * the beach, the headland; Old Gullet on the mooring rock), and the Prosper's cargo chest stands on
 * the mole beside her instead of in her hold.
 *
 * Owner: author-regions (EVERMERE_CAMPAIGN.md §4). Deterministic: randomness only through fbm2.
 */
import { createGrid, E_, W_, N_ } from '../lib/levelgen.mjs';
import { fbm2 } from '../../src/engine/utils/math.js';
import {
  placer, legendFor, borderRing, house, tree, rock, belfry, ship, enemy, boss, chest, waystone, event, marker, exit, entrance, region,
  emitter, levelRaw, companion, castVillager, startVars, ENTRANCES, FLAGS, CAST,
} from './common.mjs';
import { dressRegion } from './regionDress.mjs';

/** @import { LevelBuild } from './common.mjs' */

const W = 112;
const D = 88;
/** The levels: the clifftops, the quay and the road, the mole and the beaches (one level above the ice: a step onto it), the sea bed. */
const LV = { top: 8, quay: 3, mole: 1, beach: 1, bed: 0 };
/** Rows: the Upper Town's south edge, the quay's edge (water from the next row), the bay's south shore. */
const ROW = { upper: 12, quay: 31, shore: 79 };
/** The lighthouse; Old Gullet's home on the mooring rock (its arena relative to it; the gate on its west side). */
const LIGHT = [94, 11];
const ROCK = [78, 47];
const ARENA = { minX: -12, maxX: 12, minZ: -9, maxZ: 9 };
const GATE = /** @type {[number, number, number, number]} */ ([-12, -3.5, -12, 3.5]);

/** @returns {LevelBuild} */
export function build() {
  const g = createGrid({ width: W, depth: D, fill: 'l', level: LV.quay, zone: 'coast' });
  const P = placer(g);
  const noise = (i, j, seed, f = 0.21) => fbm2(i * f, j * f, { seed, octaves: 3 });

  // =============================================================================================
  // Terrain: the bay, the clifftops, the quay and the road, the mole, the rock, the beaches
  // =============================================================================================
  for (let j = 0; j < D; j++) {
    for (let i = 0; i < W; i++) {
      const n = noise(i, j, 501);
      if (j <= ROW.upper && i >= 4 && i <= 81) g.set(i, j, n > 0.62 ? 'y' : 'l', LV.top);
      else if (i >= 82 && i <= 102 && j <= 32) g.set(i, j, n > 0.6 ? 'y' : 'l', LV.top);
      else if (j <= ROW.quay && i <= 61) g.set(i, j, 'l', LV.quay);
      else if (j <= ROW.quay) g.set(i, j, 'L', 5 + Math.round(n * 2));
      else if (i <= 12) g.set(i, j, n > 0.66 ? 'y' : 'l', LV.quay);
      else if (j > ROW.shore) g.set(i, j, 'L', LV.quay + (n > 0.55 ? 1 : 0));
      else g.set(i, j, 'o', LV.bed, { lock: true });
    }
  }
  // the beach under the headland: sand just above the water
  g.rect(86, 40, 99, 45, (i, j) => g.set(i, j, 'z', LV.beach, { lock: true }));
  // (stub era: the bay's south shore and the road's foot are low cliffs — sand there would be ground
  // the level checks cannot reach until they walk on the ice)
  // the mole: from the quay's east end south, broken in the middle (water), its far end east
  g.rect(55, 32, 58, 39, (i, j) => g.set(i, j, 'q', LV.mole, { lock: true }));
  g.rect(55, 45, 63, 50, (i, j) => g.set(i, j, 'q', LV.mole, { lock: true }));
  // the old mooring rock in the basin (two tiles a side: the stone Old Gullet waits under)
  g.rect(ROCK[0] - 1, ROCK[1] - 1, ROCK[0], ROCK[1], (i, j) => g.set(i, j, 'l', LV.mole, { lock: true }));
  // Gull Steps: the clifftop lane between the Upper Town and the headland narrows between rock
  g.rect(64, 2, 81, 6, (i, j) => g.set(i, j, 'L', 10, { lock: true }));
  g.rect(64, 12, 81, 12, (i, j) => g.set(i, j, 'L', 6, { lock: true }));
  // the cove's mouth: the open sea east of the headland, running out of the map under the fog
  g.rect(103, 0, W - 1, ROW.shore, (i, j) => g.set(i, j, 'o', LV.bed, { lock: true }));
  // the border: cliffs round the cove (high in the north, low in the south), open at the mouth and at the road
  borderRing(g, 'L', { n: 2, rise: 2, gaps: [[4, 86, 9, 87], [103, 2, W - 1, ROW.shore]] });

  // =============================================================================================
  // Streets and steps: the coast road, the quay, Harbour Row, the Chapel Steps, the clifftop lane,
  // the mole, the cliff stair
  // =============================================================================================
  g.path_('Coast road', [[6.5, 87.9], [7, 60], [8, 34], [10, 27.5]], 3, 'q');
  g.path_('The quay', [[10, 27.5], [54, 27.5]], 4, 'q');
  g.path_('Harbour Row', [[6, 21.6], [56, 21.6]], 3, 'q');
  g.flight('Chapel Steps', 30, 17, 'N', LV.quay, 5, 3);
  g.path_('Clifftop lane', [[8, 9.4], [64, 9.4]], 3, 'q');
  g.path_('Lighthouse lane', [[76, 9.4], [88, 9.4], [92, 14.6]], 3, '.');
  g.path_('The mole', [[56.6, 30.8], [56.6, 39.4]], 3, 'q');
  g.path_('The mole\'s end', [[56.6, 45.4], [59, 47.6], [62.6, 47.6]], 3, 'q');
  // steps down from the quay onto the mole, and the quay steps at the west end down to a landing
  // at the ice (the ice walks one step below the mole, the landing and the beaches)
  g.flight('Mole steps', 55, 33, 'N', LV.mole, 2, 4);
  g.rect(15, 34, 17, 34, (i, j) => g.set(i, j, 'q', LV.mole, { lock: true }));
  g.flight('Quay steps', 15, 33, 'N', LV.mole, 2, 3);
  g.flight('Cliff stair', 90, 39, 'N', LV.beach, 7, 3);
  g.path_('Headland path', [[91, 31.6], [91, 22], [93, 15]], 3, '.');
  // the quay apron's flagstones down to the water's edge
  g.rect(8, 24, 54, ROW.quay, (i, j) => { if (!g.isLocked(i, j)) g.set(i, j, 'q', null); });

  // =============================================================================================
  // The town: Harbour Row facing the quay, the Upper Town facing its lane
  // =============================================================================================
  /** @type {[string, string, number, number, Record<string, any>, string][]} */
  const harbourRow = [
    ['net_loft', 'The Net Loft', 11, 16.75, { width: 5, depth: 3.5, wall: 'wood_planks', roof: 'roof_slate' }, 'The nets are frozen into one grey block. Somebody has chalked FEE PAID on it.'],
    ['harbour_office', 'The Harbour Office', 21.5, 17.25, { width: 6, depth: 4.5, stories: 2, wall: 'stone_brick', upperWall: 'whitewash', roof: 'roof_slate', sign: true, doorHood: true }, 'HARBOUR OFFICE. Fees payable in advance. Complaints payable in advance.'],
    ['chandlery', 'The Ship Chandler', 39, 16.75, { width: 5, depth: 3.5, wall: 'whitewash', roof: 'roof_terracotta' }, 'CLOSED FOR THE SEASON. The season has lasted seven years.'],
    ['fishmonger', 'Bessa\'s Fish', 48.5, 16.75, { width: 4.5, depth: 3.5, wall: 'whitewash', roof: 'roof_red', sign: true }, 'The smell of fish has outlasted the fish. Impressive, in its way.'],
  ];
  for (const [id, name, x, z, o, text] of harbourRow) house(P, id, name, x, z, { icicles: true, chimney: true, shutters: true, ...o }, { text });
  /** @type {[string, string, number, number, Record<string, any>, string][]} */
  const upper = [
    ['chapel', 'The Sailors\' Chapel', 16, 4.75, { width: 6, depth: 4.5, wall: 'stone_brick', roof: 'roof_slate', chimney: false, shutters: false, gableFront: true }, 'Seven years of names on the board by the door: the boats that went out the night the ice came.'],
    ['cottage_1', 'Gull Cottage', 28, 4.25, { width: 4.5, depth: 3.5, wall: 'whitewash', roof: 'roof_terracotta' }, 'Empty. A kettle on a cold hob, and the gulls nesting in the chimney.'],
    ['cottage_2', 'Pilot\'s Cottage', 40, 4.25, { width: 4.5, depth: 3.5, wall: 'whitewash', roof: 'roof_blue' }, 'The pilot\'s house. Her charts of the bay are pinned to the shutters — iced over, every one.'],
    ['cottage_3', 'Salt Cottage', 52, 4.25, { width: 4.5, depth: 3.5, wall: 'whitewash', roof: 'roof_terracotta' }, 'A sign: GONE TO EVERMERE. BACK WHEN THE TIDE IS.'],
  ];
  for (const [id, name, x, z, o, text] of upper) house(P, id, name, x, z, { icicles: true, chimney: true, shutters: true, ...o }, { text });
  // the lighthouse on the headland, the keeper's hut beside it
  belfry(P, 'belfry', LIGHT[0], LIGHT[1], 'lighthouse', { height: 12, lantern: true });
  house(P, 'keepers_hut', 'The Lamp Room Store', 86.5, 5.25, { width: 4, depth: 3, wall: 'whitewash', roof: 'roof_red', icicles: true, chimney: true }, {
    text: ['Oil, wicks, and a ledger. Every night for seven years, one tally mark: a lamp lit. The last page is nearly full.'],
  });
  // Gull Steps: the clifftop lane east of the town, choked by an icefall until the toll (the shortcut home)
  // (touching, never overlapping: no gap a body passes)
  for (const [k, z] of [[1, 7.96], [2, 9.88], [3, 11.8]]) rock(P, 71, z, 1, 'ice', { id: `gull_icefall_${k}`, unless: FLAGS.tides });

  // the quay's furniture: bollards (barrels), crates, nets, the fish stall (after the thaw)
  for (const x of [16, 24, 32, 40, 48]) P.barrel(x, 30.6, { height: 0.8 });
  P.crates(44.6, 25.4, 3, 0.05, 0.85);
  P.crates(14.6, 25.2, 2, -0.1, 0.8);
  P.stall(52.4, 24.8, 0, 'cloth_stripe', 3);
  P.sign(9.4, 31.6, ['↑ {Harbour Row} · {the Chapel Steps}', '→ {The Quay} · {the Mole}', '↓ {Evermere}'], { rotation: 0.1, boards: 3 });
  P.sign(57.8, 30.2, ['THE MOLE', 'No mooring past the second bollard. — W. Gale'], { rotation: -0.1, boards: 2 });
  // the coast road: a skiff hauled up on the verge, pots and barrels, the waymark at its foot, gulls
  P.add('ship', { id: 'skiff_road', x: 11, z: 49.6, rotation: 0.35, opts: { kind: 'rowboat', frozen: false, sails: 'furled', seed: P.nextSeed() } });
  P.crates(3.6, 44.4, 2, 1.6, 0.7);
  P.barrel(10.8, 62.2);
  P.barrel(10.2, 63.6, { lying: true, rotation: 0.8 });
  P.sign(9.8, 80.4, ['↑ {Saltcombe} · {the Harbour}', '↓ {Evermere}'], { rotation: -0.15, boards: 2 });
  P.critters('sc_gulls_road', 'bird', 5.6, 67.6, 3, 1.6);

  // =============================================================================================
  // The bay: ships locked in the ice; the Patience comes home with the tide
  // =============================================================================================
  ship(P, 'prosper', 50.2, 37.4, 'cog', 0.35);
  ship(P, 'gap_sloop', 56.8, 42.4, 'sloop', 0);
  ship(P, 'ship_west', 34, 45.6, 'sloop', -0.55);
  ship(P, 'skiff_quay', 22.4, 37.2, 'rowboat', 0.8);
  ship(P, 'ship_south', 44, 62, 'cog', 2.7);
  ship(P, 'ship_basin', 70.6, 66.2, 'sloop', 1.25);
  ship(P, 'skiff_south', 28.6, 66.4, 'rowboat', -1.2);
  P.add('ship', { id: 'patience', x: 30, z: 33.6, rotation: E_, opts: { kind: 'sloop', frozen: false, sails: 'set', seed: P.nextSeed() }, when: FLAGS.tides });
  // rime on the bay's rocks, a drift on the beach; gulls on the quay
  for (const [x, z, s] of [[66.4, 37.2, 1], [86.4, 58.4, 1.1], [20.4, 56.6, 0.9], [98.6, 64.4, 1]]) rock(P, x, z, s, 'ice', { unless: FLAGS.tides });
  for (const [x, z, s] of [[88.6, 76.6, 0.8], [40.4, 78.2, 0.9], [4.6, 40.6, 0.9], [3.8, 70.6, 1]]) rock(P, x, z, s);
  P.critters('sc_gulls_quay', 'bird', 27.6, 28.6, 5, 2.4);
  P.critters('sc_gulls_beach', 'bird', 93.6, 42.6, 4, 2.4, { when: FLAGS.tides });

  // trees: a few wind-bent pines on the clifftops, a cherry by the chapel
  for (const [kind, x, z, h] of /** @type {[string, number, number, number][]} */ ([
    ['pine', 7.6, 5.6, 5], ['oak', 60.4, 6.2, 4.6], ['pine', 99.4, 22.4, 5.2], ['oak', 84.4, 27.6, 4.4], ['pine', 3.4, 52.4, 5],
  ])) tree(P, kind, x, z, h);

  // =============================================================================================
  // Atmosphere: spindrift and fog at the cove's mouth while frozen; surf mist after
  // =============================================================================================
  emitter(P, 'snow', 56, 54, [70, 3, 40], 60, 0.4, { id: 'sc_spindrift', unless: FLAGS.tides, params: { velocity: [2.4, -0.3, 0.4], alpha: 0.6, size: [0.06, 0.1] } });
  emitter(P, 'mist', 107, 30, [8, 3, 30], 28, 0.6, { id: 'sc_fog_mouth_n', params: { alpha: 0.4, sizeEnd: 5, color: '#e8eef2', colorEnd: '#c8d4dc' } });
  emitter(P, 'mist', 107, 64, [8, 3, 30], 28, 0.6, { id: 'sc_fog_mouth_s', params: { alpha: 0.4, sizeEnd: 5, color: '#e8eef2', colorEnd: '#c8d4dc' } });

  // =============================================================================================
  // People: Wenna at her office; Corin (rally); Jory and Bessa after the toll
  // =============================================================================================
  companion(P, 'wenna', 26, 27.6, { joined: false, facing: 'right' });
  companion(P, 'corin', 7.4, 80.6);
  castVillager(P, 'jory', 32, 26.4, { facing: 'down', wander: 0.6, when: FLAGS.tides });
  P.npc('bessa', 'Bessa', 'merchant', 52.4, 27, '#3fbcb4', [
    'Fish! Fresh fish! Well — fish. Seven years in a barrel of ice, they\'re fresher than I am.',
    'Draughts too, if you\'re hurt. Wenna makes me keep them. Says it\'s a harbour regulation. It isn\'t.',
  ], {
    facing: 'down', wander: 0.4, behaviour: 'post', script: 'shopkeeper', action: 'shop', item: 'Healing Draught', title: 'Fishwife of Saltcombe', when: FLAGS.tides,
    spec: { female: true, hair: 'hairBrown', hairStyle: 'bun', outfit: { top: '#24305a', bottom: '#4a4450', accent: 'brown', style: 'dress', shirt: 'cream' }, gear: { apron: '#e6d6ae' } },
  });

  // =============================================================================================
  // Combat: the packs (gone — shattered — when the ice breaks), the boarding swarm, the check, Old Gullet
  // =============================================================================================
  const thawed = { unless: FLAGS.tides };
  enemy(P, 'sc_crows_road', 'rimecrow', 3, 5, 8, 56.6, 2.2, thawed);
  enemy(P, 'sc_guards_quay', 'hushguard', 2, 5, 36.6, 27.6, 1.8, thawed);
  enemy(P, 'sc_crows_ships', 'rimecrow', 3, 6, 40.4, 51.4, 2.6, thawed);
  enemy(P, 'sc_swarm', 'hushguard', 5, 6, 57, 34.6, 1.8, { swarm: true, when: 'sc-boarding', unless: FLAGS.tides });
  enemy(P, 'sc_guards_mole', 'hushguard', 2, 6, 60, 48, 1.6, thawed);
  // (home east of Old Gullet's arena — its maxX is 90: a fight drifted to its corner wakes nothing)
  enemy(P, 'sc_wolves_beach', 'frostwolf', 3, 6, 98, 41, 1.8, thawed);
  enemy(P, 'sc_check_guards', 'hushguard', 2, 7, 89.4, 25.4, 1.6, thawed);
  enemy(P, 'sc_check_wolves', 'frostwolf', 2, 7, 93.4, 27.6, 1.6, thawed);
  boss(P, 'gullet', 'gullet', 7, ROCK[0], ROCK[1], ARENA, GATE, { name: 'Old Gullet', when: 'sc-gullet-rises' });
  waystone(P, 'sc_ws_quay', 'Quay Waystone', 44.6, 29.4);
  waystone(P, 'sc_ws_mole', 'Mole\'s End Waystone', 61.4, 49.4);
  chest(P, 'sc_chest_prosper', 58.4, 37.6, { rot: W_, gold: 90, potions: 1, upgrade: 'attack' });
  chest(P, 'sc_chest_chapel', 9.6, 7.4, { rot: E_, gold: 60, potions: 1 });
  chest(P, 'sc_chest_headland', 99.4, 6.4, { rot: W_, gold: 80, potions: 1 });
  chest(P, 'sc_cache', 97.4, 43.4, { rot: N_, gold: 120, potions: 2, when: FLAGS.tides });
  rock(P, 97.4, 43.4, 1, 'snow', { id: 'sc_cache_drift', unless: FLAGS.tides });

  // =============================================================================================
  // Story: marks, events, the exit and the entrances, the regions
  // =============================================================================================
  marker(P, 'sc-entry', 6.6, 84.4, 'up');
  marker(P, 'sc-bay', 46, 50, 'down');
  // (every conversation: the speakers abreast on a `row`, ≥ 3.4 u apart, half-turned toward its
  // look point 3 u south — their singles from the front leave the others out of frame)
  row(P, 'sc-road', 4.6, 70.6, ['linnet', 'corin']);
  // Wenna on the quay with the gulls she fines; the party abreast west of her
  row(P, 'sc-quay', 18.2, 26.8, ['corin', 'linnet', 'wenna']);
  marker(P, 'sc-gulls', 27.6, 28.8, 'down');
  marker(P, 'sc-office-door', 21.5, 20.6, 'up');
  // the Prosper's hold (the boarding), the two on the mole beside her
  marker(P, 'sc-prosper', 50.2, 37.4, 'down');
  row(P, 'sc-hold', 55.6, 36, ['linnet', 'wenna'], 3);
  // the basin: Old Gullet's rock, the card's look south of it, the party on the mole's end
  marker(P, 'sc-basin', ROCK[0], ROCK[1], 'down');
  marker(P, 'sc-gullet-card', ROCK[0], ROCK[1] + 9, 'down');
  row(P, 'sc-mole', 56.4, 47.6, ['corin', 'linnet', 'wenna']);
  // the toll: where Linnet strikes, the landmark the front rolls toward (the basin)
  marker(P, 'sc-ring', LIGHT[0], LIGHT[1] + 3.4, 'up');
  // (the landmark the front rolls toward: the bay south of the basin, where the default front crosses
  // the landmark shot top to bottom)
  marker(P, 'toll-landmark', 60, 65, 'up');
  // Jory: the Patience moored at the quay, the four abreast north of her
  marker(P, 'sc-patience', 30, 33.6, 'down');
  row(P, 'sc-jory', 21.8, 23.6, ['corin', 'linnet', 'wenna', 'jory']);

  event(P, 'sc_arrival', [0, 0, 1, 1], { on: 'arrive', once: true, if: 'not sc-arrived', run: ['call sc-arrival'] });
  // (Wenna's and Jory's scenes: bands from the cliff to past the quay's steps — every way between
  // the coast road and the harbour crosses them)
  event(P, 'sc_wenna', [0, 22.6, 30, 36], { on: 'enter', once: true, if: `not ${FLAGS.wenna}`, run: ['call sc-wenna'] });
  event(P, 'sc_hold', [55, 33, 59, 37], { on: 'enter', once: true, if: `party:wenna and not sc-boarding`, run: ['call sc-hold'] });
  event(P, 'sc_basin', [62, 44, 66, 51], { on: 'enter', once: true, if: 'not sc-gullet-rises', run: ['call sc-gullet'] });
  event(P, 'sc_gullet_down', [0, 1, 1, 2], { on: 'cleared', group: 'gullet', once: true, run: ['call sc-gullet-down'] });
  event(P, 'sc_toll', [92, 13.4, 96, 15.6], { on: 'use', label: 'Ring', if: `sc-gullet-down and not ${FLAGS.tides}`, run: ['call sc-toll'] });
  event(P, 'sc_jory', [0, 24, 40, 31], { on: 'enter', once: true, if: `${FLAGS.tides} and party:wenna`, run: ['call sc-jory'] });
  event(P, 'sc_gull_steps', [72, 7, 80, 12], { on: 'enter', once: true, background: true, if: `${FLAGS.tides} and party:wenna`, run: ['call sc-gull-steps'] });
  event(P, 'sc_cache_hint', [86, 40, 99, 46], { on: 'enter', once: true, background: true, if: `${FLAGS.tides} and party:corin`, run: ['call sc-cache-hint'] });

  exit(P, 'exit_south', [4, 86.6, 10, D], 'evermere', ENTRANCES.evermere.south);
  entrance(P, 'entry', ENTRANCES.region, 6.6, 84.4, 'up');
  // (a start preset's arrival: the mole's end, before the basin)
  entrance(P, 'sc_mole', 'sc-mole', 59.6, 47.6, 'right');

  // the dressing (the review's D14): composed clusters on the ground that reads empty — after every
  // hand-placed object, off every path, mark, prompt and fight ground; nothing knee-high south of a walk
  // line (EV-06)
  const legend = legendFor('summer');
  const groundOf = (legend) => new Set(Object.entries(legend).filter(([, d]) => d.walkable && !d.stairs && !d.water && !/path|cobble|tiles|plank|slate|flag|deck|ice/.test(d.top ?? '')).map(([k]) => k));
  const dressing = dressRegion(g, P, {
    seed: 7202, ground: groundOf(legend), walkable: (i, j) => !!legend[g.T(i, j)]?.walkable,
    // the coast: stones; by Harbour Row and the quay, the harbour's barrels and crates; the Upper Town's flowerboxes
    kindsAt: (x, z, d) => (z <= ROW.upper + 1 && x < 82 ? ['flowers', 'stones', 'barrel'] : z <= ROW.quay + 2 && x < 64 && d <= 4 ? ['barrel', 'crates', 'stones'] : ['stones']),
  });

  region(P, 'region_upper', 'The Upper Town', 'Saltcombe', [0, 0, 82, ROW.upper + 1]);
  // (the basin before the head and the bay it cuts into — the first region holding the player is the
  // current one —, round the whole of Old Gullet's arena with a margin: no other plate mid-fight)
  region(P, 'region_basin', 'The Harbour Basin', 'Saltcombe', [ROCK[0] + ARENA.minX - 2, ROCK[1] + ARENA.minZ - 2, W, ROCK[1] + ARENA.maxZ + 2]);
  region(P, 'region_head', 'The Lighthouse Head', 'Saltcombe', [82, 0, W, 40], 'Where the Bell of Tides hangs');
  region(P, 'region_row', 'Harbour Row', 'Saltcombe', [0, ROW.upper + 1, 82, ROW.quay + 1]);
  region(P, 'region_bay', 'The Frozen Bay', 'Saltcombe', [13, ROW.quay + 1, W, D], 'Ships in the ice, like flies in amber');
  region(P, 'region_road', 'The Coast Road', 'Saltcombe', [0, ROW.quay + 1, 13, D]);

  const raw = levelRaw({
    name: 'Saltcombe', subtitle: 'The Bell of Tides',
    description: 'Chapter Two of The Bells of Evermere: a harbour town on a cove locked in sea ice in the late morning — its ships frozen in the bay, the broken mole, the harbour basin where something waits under the ice, the lighthouse of the Bell of Tides on the headland.',
    g, P, legend,
    water: { flow: [0.15, -0.1], reflect: 0.22, neutral: 0.35, glint: 0.5 },
    waterLevel: 0.4,
    environment: {
      timeOfDay: 10.5, clock: false, weather: 'frost', border: 'forest', outerScenery: true, godRays: true, dust: true, music: true,
      camera: { distance: 30, pitch: 34 }, highGround: null,
      titleCamera: { x: 52, z: 40, y: 2, driftX: 7, driftZ: 4, distance: 38 },
      godRayAreas: [{ minX: 14, maxX: 100, minZ: 32, maxZ: 76, y: 1, count: 4, seed: 31 }],
      scenery: { southGap: 6 },
      fogScale: 0.85,
      season: 'summer',
      frost: { until: FLAGS.tides, cover: 1, at: [...LIGHT], ice: true },
      states: [{ when: FLAGS.tides, time: 11, weather: 'clear' }],
      respawn: false,
      soundtrack: { explore: 'tides', battle: 'hushfight', boss: 'guardian' },
      cinematic: { streaks: 0.8, streakThreshold: 2.4 },
    },
    spawn: { x: 6.6, z: 84.4, facing: 'up' },
  });

  return { id: 'saltcombe', raw, g, storyFile: 'saltcombe.story', scripts: SCRIPTS, main: MAIN_PART, notes: [...NOTES, `saltcombe: dressing — ${dressing.before} → ${dressing.after} props per 100 walkable tiles (${dressing.added} added, ${dressing.walkable} walkable tiles)`] };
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
// The story (story/saltcombe.story). Lengths at reading pace (0.06 s a character + 0.6 s a line)
// are in each scene's comment; the budgets are the contract's §10. Staging: every conversation
// stands its speakers abreast on a `row` (≥ 3.4 u apart, half-turned toward the row's look point),
// each line on a single from the front (the west end from yaw 8, the east end from yaw 352, the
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

const QUAY = ['corin', 'player', 'wenna'];
const MOLE = ['corin', 'player', 'wenna'];
const JORY = ['corin', 'player', 'wenna', 'jory'];

/** @type {Record<string, string[]>} */
const SCRIPTS = {
  // ---- the arrival (≈ 28 s read: S1 over the ships in the ice, the road along the cove, two lines) ----
  'sc-arrival': [
    'cutscene',
    'set sc-arrived',
    'teleport player sc-entry up',
    '# on black: S1 — the ships locked in the floes, from high over the cove',
    'shot on sc-bay yaw 345 pitch 40 dist 40 fov 28 lift 2',
    ...toRow('sc-road', [['player', 'linnet'], ['corin', 'corin']]),
    'fade in 2.4',
    'shot on sc-bay yaw 350 pitch 36 dist 36 7 nowait',
    'wait 4',
    'wait player',
    'wait corin',
    ...faceRow('sc-road', ['player', 'corin']),
    ...say('player', WEST, ['player: Ships. Stuck in the ice like flies in amber. Seven years, and not one of them has rotted.'], faceRow('sc-road', ['player', 'corin'])),
    ...say('corin', EAST, ['Corin: Saltcombe. I came here once to sell a fox fur. The harbour master fined me for the smell.'], faceRow('sc-road', ['player', 'corin'])),
    'shot reset 1',
    'quest sc-ledger start',
  ],

  // ---- Wenna (≈ 45 s read: the gulls fined, the lamp count, the door off its hinges) ----
  'sc-wenna': [
    'cutscene',
    ...toRow('sc-quay', [['player', 'linnet'], ['corin', 'corin']]),
    '# Wenna on the quay, writing in a ledger at a row of gulls',
    'face wenna sc-gulls',
    'shot on wenna yaw 30 pitch 14 dist 9 fov 28 lift 0.6',
    'shot on wenna yaw 36 dist 8 4.8 nowait',
    'sfx gullCry',
    'Wenna: That\'s a mooring fee, that is. And that one. And you, with the face.',
    'walk wenna sc-quay-wenna',
    'wait player',
    'wait corin',
    ...faceRow('sc-quay', QUAY),
    ...say('wenna', EAST, [
      'Wenna: Visitors. First since the ice. Morwenna Gale, harbour master — that\'ll be a landing fee.',
      'face wenna corin',
      'Wenna: And you. The fox fur. I never forget a smell.',
    ], faceRow('sc-quay', QUAY)),
    'emote corin sweat',
    ...say('player', 0, ['player: I\'ve come to ring the Bell of Tides.'], faceRow('sc-quay', QUAY), MID),
    ...say('wenna', EAST, [
      'Wenna: I\'ve lit the harbour lamp every night since the ice came. Two thousand five hundred and fifty-seven lamps. Somebody owes me for the oil.',
      'Wenna: Bar six nights I was down with the ague. I\'ve billed myself for those.',
      'Wenna: My brother\'s boat was out that night. If a bell brings the tide back, it brings the Patience back. Wait there.',
    ], faceRow('sc-quay', QUAY)),
    '# the office door: she wrenches it off its hinges (off screen — the two of them watch, from the door\'s side)',
    'walk wenna sc-office-door nowait',
    'shot on sc-quay-mid yaw 180 pitch 14 dist 5.6 fov 34 lift 0.6',
    'face player sc-office-door',
    'face corin sc-office-door',
    'shot on sc-quay-mid yaw 176 dist 5 1.6 nowait',
    'wait 1.6',
    '# the door from the quay side: she reaches it, the slam',
    'shot on sc-office-door yaw 0 pitch 14 dist 8 fov 28 lift 1',
    'wait wenna',
    'sfx hammerSlam',
    'shake 0.45',
    'effect thaw sc-office-door 0.7',
    'wait 0.6',
    '# and back across the quay with the door on her arm',
    'walk wenna sc-quay-wenna nowait',
    'shot on wenna yaw 0 pitch 12 dist 9 fov 26 lift 0.6',
    'emote player !',
    'emote corin !',
    'wait wenna',
    ...say('wenna', EAST, ['Wenna: A shield, if you like. I\'ll want that back.'], faceRow('sc-quay', QUAY)),
    'party join wenna as greatshield',
    `set ${FLAGS.wenna}`,
    'shot reset 1',
    'quest sc-ledger stage lamps',
  ],

  // ---- the boarding (≈ 15 s read: Wenna's key in the Prosper's hold — and what was stowed in it) ----
  'sc-hold': [
    'cutscene',
    ...toRow('sc-hold', [['player', 'linnet'], ['wenna', 'wenna']]),
    'shot on sc-prosper yaw 330 pitch 22 dist 15 fov 32 lift 1',
    'shot on sc-prosper yaw 336 dist 13 5 nowait',
    'wait wenna',
    'wait player',
    '# (Wenna from the south-west: the sloop frozen in the gap stands on the row\'s front axis, its mast in the frame)',
    ...say('wenna', 320, ['Wenna: The Prosper. Wool and brandy for Evermere, seven years overdue. I\'ve a key for every hold in this harbour.'], faceRow('sc-hold', ['player', 'wenna'])),
    'sfx open',
    'wait 0.6',
    '# the hatch flies open: the Hushguard stowed in the hold climb out onto the mole',
    'shot on sc-prosper yaw 330 pitch 22 dist 15 fov 32 lift 1',
    'sfx iceCrack',
    'shake 0.35',
    'set sc-boarding',
    'effect thaw sc-prosper 1',
    'wait 1.2',
    ...say('wenna', 320, ['Wenna: Stowaways. Every one of you owes passage!'], ['face wenna sc-prosper']),
    'shot reset 0.4',
  ],

  // ---- Old Gullet (≈ 24 s read: the basin still and white, the ice heaving, tentacles, the card) ----
  'sc-gullet': [
    'cutscene',
    ...toRow('sc-mole', [['player', 'linnet'], ['corin', 'corin'], ['wenna', 'wenna']]),
    '# the basin from the south-west, high: flat ice round the old mooring rock, the party on the mole\'s end',
    'shot on sc-basin yaw 330 pitch 26 dist 24 fov 32 lift 1',
    'shot on sc-basin yaw 334 dist 22 5 nowait',
    'wait player',
    'wait corin',
    'wait wenna',
    ...faceRow('sc-mole', MOLE),
    ...say('wenna', EAST, ['Wenna: Nobody moors in the basin. Not since my father\'s day. The fishermen say there\'s something under it.'], faceRow('sc-mole', MOLE)),
    '# S2: the ice cracks; something vast moves beneath; tentacles through the ice',
    'sfx iceCrack',
    'shake 0.3',
    'wait 0.8',
    '# its intro plays in the scene (the ambient step), slowed through the card: the card\'s shot framed',
    '# before the burst (the look 9 u south of the rock: the beast above the text), the card while it is',
    '# up, then the sink at full speed',
    'shot on sc-gullet-card yaw 0 pitch 20 dist 18 fov 32 lift 2',
    'shot on sc-gullet-card yaw 0 dist 16.5 5 nowait',
    'wait 0.6',
    'slowmo 0.4 0.2',
    'set sc-gullet-rises',
    'wait 1.9',
    'shake 0.5',
    'title Old Gullet | the Thing under the Bay',
    'slowmo 1 0.5',
    '# Corin\'s line on Corin, the beast gone under: he turns from the basin to the others',
    'shot on corin yaw 30 pitch 12 dist 9 fov 26 lift 0.6',
    'face corin down',
    'shot on corin yaw 33 dist 7.8 4.3 nowait',
    'Corin: The fishermen were right. I hate it when fishermen are right.',
    'shot reset 0.6',
  ],
  // the receipt (≈ 14 s read): back on the mole's end
  'sc-gullet-down': [
    'cutscene',
    'set sc-gullet-down',
    'wait 1.2',
    'shot on gullet yaw 0 pitch 20 dist 16 fov 32 lift 1.5',
    ...toRow('sc-mole', [['player', 'linnet'], ['corin', 'corin'], ['wenna', 'wenna']]),
    'shot on gullet dist 14 4 nowait',
    'wait 2.6',
    ...faceRow('sc-mole', MOLE),
    ...say('wenna', EAST, ['Wenna: There. Gone back down where it came from. And you\'ll want a receipt for that.'], faceRow('sc-mole', MOLE)),
    'give receipt',
    ...say('player', 0, ['player: "One kraken, removed. Paid: no."'], faceRow('sc-mole', MOLE), MID),
    ...say('wenna', EAST, ['Wenna: I\'m the harbour master. Somebody has to keep the books.'], faceRow('sc-mole', MOLE)),
    'shot reset 0.8',
    'quest sc-ledger stage kraken',
  ],

  // ---- the second toll (≈ 14 s to control: the toll shot, the bay breaking along the front, the card) ----
  'sc-toll': [
    'cutscene',
    'teleport player sc-ring up',
    '# (the two parked south of the ring point: out of the hammer\'s close-up from the east)',
    'if party:corin',
    '  teleport corin 95.5 17.9 up',
    '  walk corin 95.5 17.9',
    'if party:wenna',
    '  teleport wenna 94.5 18.9 up',
    '  walk wenna 94.5 18.9',
    '# (the flag first: the release waits for the thaw, and the front stages the ice, the drifts, the',
    '# Patience, Jory and Bessa)',
    `set ${FLAGS.tides}`,
    'call toll-shot',
    '# S3: the bay from the lighthouse as the floes go under and the water turns turquoise (the lighthouse behind the camera)',
    'shot on sc-bay yaw 58 pitch 52 dist 46 fov 34 lift 0',
    'shot on sc-bay yaw 50 pitch 48 dist 42 5 nowait',
    'title The Bell of Tides | Turn, little tide, bring the boats back to shore',
    '# a rime crow on the lighthouse gallery lifts and flies north (the King\'s eyes)',
    'shot on belfry yaw 0 pitch 18 dist 24 fov 32 lift 6',
    'sfx crowCaw',
    'effect crows belfry 0.4',
    'wait 1.8',
    'shot reset 1',
    'quest year stage harvest',
  ],

  // ---- the Patience: Jory wakes (≈ 52 s read: the boat at the quay, line 7, the clue, a silence,
  // the memory, Wenna's line) ----
  'sc-jory': [
    'cutscene',
    ...toRow('sc-jory', [['player', 'linnet'], ['corin', 'corin'], ['wenna', 'wenna'], ['jory', 'jory']]),
    '# the Patience at the quay, her sails set, as if she had come in on the morning tide',
    'shot on sc-patience yaw 330 pitch 18 dist 16 fov 32 lift 2',
    'shot on sc-patience yaw 336 dist 14 5 nowait',
    'wait wenna',
    'wait jory',
    'wait player',
    'face jory wenna',
    'face wenna jory',
    ...say('jory', EAST, ['Jory: You\'ve gone grey, Wenna.'], ['face jory wenna']),
    ...say('wenna', 0, ['Wenna: And you\'ve gone nowhere, you great lump.'], ['face wenna jory'], MID),
    ...say('jory', EAST, [
      'Jory: Gone nowhere? We came round the head in a fog so thick you could lean on it. Last thing I saw before it closed — old Halloway, up on the north road, ringing a bell black as a kettle.',
      'Jory: Black bell, white fog, and then you, grey as a gull. What day is it?',
    ], faceRow('sc-jory', ['jory'])),
    '# Linnet says nothing (a silence, written): the black bell, the north road, her name',
    'shot on player yaw 0 pitch 11 dist 8 fov 20 lift 0.6',
    ...faceRow('sc-jory', ['player']),
    'shot on player yaw 3 dist 6.8 3.6 nowait',
    'wait 2.4',
    '# memory flash 2: the shared white veil, and the voice again',
    'call memory-in',
    'Elin: Tell her it\'s only one night.',
    'call memory-out',
    'wait 0.8',
    ...say('wenna', 0, ['Wenna: The harbour\'s got its master back. And I\'ve an invoice to deliver, soon as I find out who it\'s made out to.'], faceRow('sc-jory', JORY), MID),
    ...say('jory', EAST, ['Jory: Here — first thing the tide brought in. For luck.'], faceRow('sc-jory', ['jory'])),
    'home jory 32 23.6',
    'shot reset 1',
    'quest sc-ledger stage home',
    'give seashell',
    'quest sc-ledger done',
  ],
  jory: [
    'cycle sc-jory-talk',
    '  * Jory: Seven years? It was Tuesday a minute ago. Is old Penhallow still at the chandlery? He owes me a rope.',
    '  * Jory: Wenna says the chandler went to Evermere and married a baker. That can\'t be right. He hated bread.',
    '  * Jory: I keep looking at the sea and waiting for it to stop again. Silly. It\'s only water.',
  ],
  // the walk home: the clifftop lane (a background bark) and the cache on the beach
  'sc-gull-steps': [
    'bark wenna Gull Steps, clear again. My father carried his lamps up these every evening for forty years.',
  ],
  'sc-cache-hint': [
    'emote corin idea',
    'bark corin That drift on the beach went with the ice. And there\'s a box under it. Finders keepers is a harbour rule, isn\'t it?',
    'wait 3.4',
    'bark wenna It is not.',
  ],
};

/** story/main.json's part of Saltcombe: Wenna's quest, the receipt, Dilly's shell, Jory, the presets. */
const MAIN_PART = {
  items: {
    receipt: { name: 'Wenna\'s Receipt', text: 'In a neat harbour hand: "One kraken, removed. Paid: no." Signed, M. Gale, Harbour Master.', key: true },
    seashell: { name: 'Seashell', text: 'A spiral shell the first tide in seven years brought to Saltcombe\'s quay. Dilly has never heard the sea in one.', key: true },
  },
  quests: {
    'sc-ledger': {
      title: 'Wenna\'s Ledger',
      text: 'Saltcombe\'s harbour master keeps a tally of what the frost has cost her harbour. She means to collect.',
      stages: [
        { id: 'lamps', text: 'Two thousand five hundred and fifty-seven lamps, one a night, for a brother\'s boat. Wenna has joined us — and taken her office door.' },
        { id: 'kraken', text: 'One kraken, removed. Paid: no. The lighthouse is up the cliff stair.' },
        { id: 'home', text: 'The Patience is home, and Jory with her, seven years late and not a day older. Wenna has an invoice for whoever stopped the year.' },
      ],
    },
  },
  actors: {
    jory: { name: CAST.jory.name, preset: CAST.jory.preset, portraitColor: CAST.jory.portraitColor, talk: 'jory' },
  },
  starts: {
    tides: { level: 'saltcombe', entrance: ENTRANCES.region, vars: startVars('tides'), quests: { year: 'tides' }, progress: { level: 6 } },
    'tides-gullet': {
      level: 'saltcombe', entrance: 'sc-mole',
      vars: startVars('tides', { [FLAGS.wenna]: 1, 'sc-arrived': 1, 'sc-boarding': 1 }),
      quests: { year: 'tides', 'sc-ledger': 'lamps' },
      progress: { level: 7 },
    },
  },
};

const NOTES = [
  'saltcombe: stub-era placements — foes that are not fliers start on stone or sand, the Prosper\'s chest on the mole: move them onto the ice and into the hold when the level checks walk on frost.ice and ship decks',
  'saltcombe: second round — S1 / S2 / S3 and the card on the real ships, Gullet and thaw; the Patience\'s mooring on the real hull',
];
