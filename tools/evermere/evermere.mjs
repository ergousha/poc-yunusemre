/**
 * Evermere (`evermere`, the hub; 92 × 80): the town on its frozen lake at the blue hour of the last
 * night of winter, snow falling all game — frozen until the epilogue (contract §2.1: the middle of
 * the valley thaws only when the Bell of Rest closes the stopped year).
 *
 *   north    the Frost Gate on the north road, up a flight from the square: an ice arch walled
 *            shut (`unless: ev-gate-open`), ice spires beside it — the way to Rimeholt
 *   square   the town belfry at its north end (its four progress lanterns, one lit per bell), the
 *            inn and the hall facing it, the day board, stalls, the well, Dilly and Gran Maud
 *   Bell St  west–east under the square: the bakery, the weaver's, the Halloway Forge (Tin at its
 *            door), Old Nettle's, the cooper's; the west road out (Blossomwood, after `set-out`)
 *   the lake south of the town (walkable ice while frozen): the quay along its north shore — the
 *            prologue's raid —, rowboats locked in the ice, an island
 *   west     the mill pond and the windmill on its knoll, the stream to the lake, the mill bridge
 *   SW       the chapel and the churchyard: Elin's grave under a cherry
 *   south    the gorge road to Saltcombe, drifted shut until the town digs it out (`bell-waking`)
 *   east     the east shore, reached across the lake ice (or round by the south shore path): the
 *            east road out to Amberfield behind an ice shove (`ev-east-open`: Wenna, after the
 *            Bell of Tides)
 *
 * `evermereMap()` is the town both files share — this one and the epilogue's chapter variant
 * (tools/evermere/spring.mjs: the same size, terrain, buildings, exits and entrances); the people,
 * the board, the lanterns, the story and the light are each file's own.
 *
 * Owner: author-lead (EVERMERE_CAMPAIGN.md §4).
 */
import { createGrid, S_ } from '../lib/levelgen.mjs';
import { fbm2 } from '../../src/engine/utils/math.js';
import {
  placer, legendFor, house, tree, rock, crag, belfry, monument, ship, event, marker, exit, entrance, region, levelRaw, companion,
  castVillager, npc, enemy, single, CAST, KNIGHT, ENTRANCES, FLAGS,
} from './common.mjs';

/** @import { LevelBuild, Grid, Placer } from './common.mjs' */

export const EVERMERE = { W: 92, D: 80 };
/** Height levels (× 0.5 u). */
export const LV = { LAKE: 1, TOWN: 2, KNOLL: 3, SLOPE: 5, YARD: 6, RIM: 8, GORGE: 5 };

/** The places the scripts and the variant share (world x, z). */
export const TOWN = {
  /** the town belfry (the north end of the square) */
  belfry: [47, 11.6],
  /** the square: the `square` entrance and the spawn */
  square: [47, 24.5],
  /** the day board */
  board: [52.6, 22.8],
  /** the Halloway Forge (its door opens on Bell Street at z ≈ 28.2) */
  forge: [26, 24.8],
  /** where the prologue's raid stands, on the quay */
  raid: [49, 34.4],
  /** the look over the frozen lake north to the tower (spectacle H3) */
  vista: [50, 38],
  /** the Frost Gate: the ice arch on the north road */
  gate: [58.5, 4.5],
  /** the ice shove across the east landing */
  ridge: [85.2, 49.6],
  /** Elin's grave in the churchyard */
  grave: [17.5, 68.2],
  /** the lake's centre and its radii */
  lake: [55, 51, 21, 12.5],
  /** the island in the lake */
  island: [63, 51],
};
/**
 * The town belfry's four progress lanterns (contract §2.6.2; the town kind's sockets in a crescent
 * at its foot: `TOWN_LANTERN_SOCKETS` in src/engine/world/props/Belfry.js, in ringing order), one
 * lit for each Season Bell rung: x, z, its bell's flag.
 */
export const LANTERNS = /** @type {[number, number, string][]} */ ([
  [TOWN.belfry[0] - 3.4, TOWN.belfry[1] + 2.4, FLAGS.waking],
  [TOWN.belfry[0] - 2, TOWN.belfry[1] + 3.4, FLAGS.tides],
  [TOWN.belfry[0] + 2, TOWN.belfry[1] + 3.4, FLAGS.harvest],
  [TOWN.belfry[0] + 3.4, TOWN.belfry[1] + 2.4, FLAGS.rest],
]);
/** Where the town's knights stand (villagers: they turn their heads when the square's bell rings). */
export const KNIGHTS = /** @type {[string, number, number][]} */ ([
  ['hg_square', 63.6, 21.6], ['hg_quay', 38.4, 34.2], ['hg_gate', 54.2, 15.2], ['hg_church', 16.6, 64],
]);
/** Tin's post beside the forge door, and the one step it takes toward the square in the raid. */
export const TIN_POST = { at: [28.6, 28.6], step: [29.6, 29.5] };

/** Is (i, j) on the north road (the corridor through the rim)? */
const onNorthRoad = (i) => i >= 55 && i <= 61;
/** The gorge road's corridor (x 29–35). */
const inGorge = (i) => i >= 29 && i <= 35;

/**
 * The town both chapter files share: terrain, streets, the lake, the houses, the belfry, the Frost
 * Gate's arch and spires, trees, rocks, the exits and entrances, the regions. In the epilogue's file
 * (`spring`) every bell has rung: the drift, the gate's ice wall and the shove are gone for good.
 * @param {{ spring?: boolean }} [o]
 * @returns {{ g: Grid, P: Placer }}
 */
export function evermereMap({ spring = false } = {}) {
  const { W, D } = EVERMERE;
  const g = createGrid({ width: W, depth: D, fill: 'y', level: LV.TOWN, zone: 'town' });
  const P = placer(g);

  // ---- ground: spring grass under the snow, strewn with blossom in patches (the season the hub
  // never shows until the epilogue) ----
  for (let j = 0; j < D; j++) {
    for (let i = 0; i < W; i++) if (fbm2(i * 0.17, j * 0.17, { seed: 301, octaves: 3 }) > 0.6) g.set(i, j, 'Y', null);
  }

  // ---- the north rim: snow cliffs, the forest slope behind the square, the gate yard and the road ----
  for (let j = 0; j <= 8; j++) {
    for (let i = 0; i < W; i++) {
      if (onNorthRoad(i)) { g.set(i, j, 'q', LV.YARD, { lock: true }); g.pathMask[g.I(i, j)] = 1; continue; }
      if (j <= 3) g.set(i, j, 'N', LV.RIM, { lock: true });
      else if (i >= 46 && i <= 70) g.set(i, j, 'n', LV.YARD, { lock: true });
      else g.set(i, j, j <= 5 ? 'N' : 'T', j <= 5 ? LV.RIM - 1 : LV.SLOPE, { lock: true });
    }
  }
  // in the epilogue the gate yard's snow has begun to go: it melts back from the town side and from
  // the yard's ends, a ragged edge of mud and young grass; the rim above it keeps its snow
  if (spring) {
    for (let j = 4; j <= 8; j++) {
      for (let i = 46; i <= 70; i++) {
        if (onNorthRoad(i)) continue;
        const n = fbm2(i * 0.8, j * 0.8, { seed: 347, octaves: 2 });
        const ends = Math.max(0, 2.5 - Math.min(i - 46, 70 - i)) * 0.14;
        const melt = ((j - 4) / 4) * 0.8 + ends + (n - 0.5) * 1.2;
        if (melt > 0.55) g.set(i, j, 'y', LV.YARD, { lock: true });
        else if (melt > 0.38) g.set(i, j, 'd', LV.YARD, { lock: true });
      }
    }
  }
  // the flight up from the square to the gate yard (2 → 6), five wide, rising north
  g.pad(56, 13, 60, 13, LV.TOWN, 'r');
  g.flight('Gate stair', 56, 12, 'N', LV.TOWN, 4, 5);

  // ---- the lake (frozen: walkable ice while `frost.ice` holds), its island ----
  const [lx, lz, lrx, lrz] = TOWN.lake;
  g.blob(lx, lz, lrx, lrz, (i, j) => g.set(i, j, 'o', LV.LAKE, { lock: true }), { seed: 307, wobble: 0.1 });
  g.blob(TOWN.island[0], TOWN.island[1], 1.5, 1.1, (i, j) => g.set(i, j, 'y', LV.TOWN, { lock: true }), { seed: 311, wobble: 0.15 });
  // the mill pond west of the town and the stream it sends east into the lake
  g.blob(11, 41, 3.6, 2.6, (i, j) => g.set(i, j, 'o', LV.LAKE, { lock: true }), { seed: 313, wobble: 0.12 });
  g.polyline([[13.5, 41.2], [18, 43], [24, 44.6], [31, 46.4], [36, 47.6]], 2, (i, j) => { if (!g.isLocked(i, j)) g.set(i, j, '~', LV.LAKE, { lock: true }); });

  // ---- the gorge to the south: cliffs either side of the road, the road down to the edge ----
  for (let j = 66; j < D; j++) {
    for (let i = 22; i <= 42; i++) {
      if (inGorge(i)) continue;
      const wall = i < 29 ? i >= 26 : i <= 38;
      if (wall && j >= 71) g.set(i, j, 'x', LV.GORGE, { lock: true });
    }
  }

  // ---- the east: the cliff between Bell Street's end and the shore, the cleft of the east road ----
  for (let j = 32; j < D; j++) {
    for (let i = 76; i < W; i++) {
      const cleft = i >= 86 && j >= 47 && j <= 52;
      if (cleft) continue;
      // (the strip under Bell Street's end stays at the street's level: no cliff hides a walker)
      if (j <= 37 && i >= 77) g.set(i, j, 'x', LV.TOWN, { lock: true });
      else if ((i >= 86 && (j < 47 || j > 52)) || (j >= 64 && i >= 80)) g.set(i, j, 'x', 4, { lock: true });
    }
  }

  // ---- the border: forest all round, open where the roads leave ----
  for (let j = 0; j < D; j++) {
    for (let i = 0; i < W; i++) {
      const edge = i < 2 || j < 2 || i >= W - 2 || j >= D - 2;
      if (!edge || g.isLocked(i, j)) continue;
      g.set(i, j, 'T', g.L(Math.min(Math.max(i, 2), W - 3), Math.min(Math.max(j, 2), D - 3)), { lock: true });
    }
  }
  // the west road's mouth through the border, the gorge road's and the east road's (locked tiles above)
  for (let j = 29; j <= 32; j++) for (let i = 0; i <= 1; i++) g.set(i, j, 'q', LV.TOWN, { lock: true });
  for (let i = 29; i <= 35; i++) for (let j = D - 2; j < D; j++) g.set(i, j, 'q', LV.TOWN, { lock: true });
  for (let j = 47; j <= 52; j++) for (let i = W - 2; i < W; i++) g.set(i, j, 'q', LV.TOWN, { lock: true });

  // ---- streets: Bell Street, the square, the quay, the lanes and paths ----
  /** A road's tiles (path tiles, no street line for the checks). */
  const road = (pts, w, ch) => g.polyline(pts, w, (i, j) => { if (g.isLocked(i, j) && !g.pathMask[g.I(i, j)]) return; g.set(i, j, ch, null, { lock: true }); g.pathMask[g.I(i, j)] = 1; });
  g.path_('Bell Street', [[0, 30.5], [82, 30.5]], 3.2, 'q');
  g.rect(32, 14, 69, 28, (i, j) => { if (!g.isLocked(i, j)) { g.set(i, j, 'r', null, { lock: true }); g.pathMask[g.I(i, j)] = 1; } });
  g.rect(32, 32, 75, 35, (i, j) => { if (!g.isLocked(i, j)) { g.set(i, j, 'q', null, { lock: true }); g.pathMask[g.I(i, j)] = 1; } });
  g.path_('Mill lane', [[4.5, 32], [4.5, 46], [5, 54], [7, 60.9], [28, 61.3], [32, 65.5]], 2.2, '.');
  g.path_('Mill knoll path', [[4.5, 37.5], [14.2, 36.8]], 1.6, '.');
  g.path_('Churchyard walk', [[14, 62], [14, 72], [21, 72], [21, 67]], 1.6, '.');
  // (the gorge road and the east road are drawn without their street lines: a drift and an ice
  // shove close them on purpose until the story opens them)
  road([[32, 65.5], [32, D]], 4.2, 'q');
  g.path_('South shore', [[32, 66.4], [48, 66.8], [64, 66.6], [76, 64.2], [80, 59], [82, 54]], 2.6, '.');
  road([[78, 49.6], [W, 49.6]], 3.6, 'q');
  g.path_('Quay steps', [[28, 32.4], [32, 33.2]], 2.4, 'q');

  // ---- the mill knoll and the churchyard's low rise ----
  g.blob(17.5, 36.2, 4.6, 3.6, (i, j) => { if (!g.isLocked(i, j)) g.set(i, j, null, LV.KNOLL); }, { seed: 317, wobble: 0.15 });

  // ---- forest patches (the game scatters trees on `T`): behind the town, on the east hill, south ----
  g.deepForest([
    [8, 12, 7, 4, 331], [22, 13, 5, 3.2, 333], [80, 15, 7, 4.5, 337], [88.5, 23, 2.5, 3, 339],
    [7, 78.4, 5, 1.2, 347], [44, 70.5, 3, 2, 349],
  ]);
  // the wooded south shore and the east hill (no walkable pockets behind them)
  g.rect(40, 71, W - 1, D - 1, (i, j) => { if (!g.isLocked(i, j) && !g.pathMask[g.I(i, j)]) g.set(i, j, 'T', null); });
  g.rect(84, 9, W - 1, 28, (i, j) => { if (!g.isLocked(i, j) && !g.pathMask[g.I(i, j)]) g.set(i, j, 'T', null); });
  g.closeCorridors(3);

  // ---- buildings: Bell Street's houses face south onto it; the inn and the hall face the square ----
  /** @type {[string, string, number, number, Record<string, any>, string, boolean?][]} */
  const houses = [
    ['bakery', 'Agathe\'s Bakery', 7.4, 25.2, { width: 6, depth: 4.2, stories: 2, wall: 'timber_frame', upperWall: 'plaster', roof: 'roof_red', sign: true, woodpile: true },
      'Warm through the door: cinnamon, and something burning slightly.', true],
    ['weaver', 'The Weaver\'s House', 15.6, 25.4, { width: 5, depth: 3.8, wall: 'plaster', roof: 'roof_blue', shutters: true },
      'A loom clacks inside, slow and patient. Whatever it is, it is very long by now.'],
    ['forge_house', 'The Halloway Forge', TOWN.forge[0], TOWN.forge[1], { width: 7, depth: 4.6, wall: 'stone_brick', roof: 'roof_slate', sign: true, doorHood: true, woodpile: true, doorOffset: -2.35 }, '', true],
    ['inn', 'The Silent Bell', 37.6, 11.4, { width: 6.4, depth: 4.4, stories: 2, wall: 'stone_brick', upperWall: 'timber_frame', roof: 'roof_red', sign: true, doorHood: true },
      'Through the door: a fiddle, badly tuned, and somebody laughing anyway.', true],
    ['hall', 'The Moot Hall', 65.4, 11.6, { width: 6.4, depth: 4.2, stories: 2, wall: 'stone_brick', upperWall: 'plaster', roof: 'roof_slate', gableFront: true },
      'A notice on the door: NO MEETING THIS WEEK. Under it, older: NO MEETING THIS WEEK.'],
    ['nettle_house', 'Old Nettle\'s House', 72.6, 25.4, { width: 4.6, depth: 3.6, wall: 'plaster', roof: 'roof_thatch' },
      'Somebody inside is arguing with a kettle, and winning.'],
    ['cooper', 'The Cooper\'s House', 79.4, 25.4, { width: 4.6, depth: 3.6, wall: 'timber_frame', roof: 'roof_slate', woodpile: true },
      'Barrels stacked to the rafters. Years of barrels, and nothing to put in them.'],
    ['chapel', 'The Chapel of the Bells', 11.4, 57.4, { width: 5.2, depth: 4.2, wall: 'stone_brick', roof: 'roof_slate', gableFront: true, chimney: false, shutters: false, storyHeight: 2.4, pitch: 28 },
      'The chapel is cold. Seven rows of candles, all of them lit.'],
  ];
  for (const [id, name, x, z, o, text, light = false] of houses) house(P, id, name, x, z, { icicles: true, ...o }, { rot: S_, text: text ? [text] : [], light });
  belfry(P, 'belfry', TOWN.belfry[0], TOWN.belfry[1], 'town', { height: 11, lantern: true });

  // ---- the Frost Gate: an ice arch over the north road, walled shut with ice until the three bells
  // break it; ice spires either side (the valley's head: Rimeholt beyond them) ----
  crag(P, 'frost_gate', TOWN.gate[0], TOWN.gate[1], 'arch', 'ice', 6.5, 7, 0, { unless: 'ev-gate-open' });
  if (!spring) {
    rock(P, TOWN.gate[0] - 0.95, TOWN.gate[1] + 0.1, 0.98, 'ice', { id: 'frost_wall_w', unless: 'ev-gate-open' });
    rock(P, TOWN.gate[0] + 0.95, TOWN.gate[1] + 0.1, 0.98, 'ice', { id: 'frost_wall_e', unless: 'ev-gate-open' });
  }
  // (in the epilogue the ice melts with the great front: `unless: spring-came` reads the frost's
  // `until`, so the Thaw takes each piece as it passes — the World stages it by its 8-u cell)
  const melts = spring ? { unless: FLAGS.spring } : {};
  crag(P, 'spire_w', 52.4, 4.4, 'spire', 'ice', 9, 2.6, 0.4, melts);
  crag(P, 'spire_e', 67.4, 5.6, 'spire', 'ice', 12.5, 3.4, 1.2, melts);
  crag(P, 'spire_e2', 70.4, 7.2, 'pillar', 'ice', 5.5, 2, 0.7, melts);

  // ---- the gorge's drift (the town digs it out when the west bell rings) ----
  if (!spring) {
    rock(P, 30.6, 74.2, 1.45, 'snow', { id: 'drift_w', unless: FLAGS.waking });
    rock(P, 33.4, 74, 1.45, 'snow', { id: 'drift_e', unless: FLAGS.waking });
    rock(P, 36.2, 73.6, 0.9, 'snow', { id: 'drift_side', unless: FLAGS.waking });
  }

  // ---- the ice shove across the east landing (Wenna clears it after the Bell of Tides) ----
  if (!spring) {
    rock(P, TOWN.ridge[0], TOWN.ridge[1] - 1.55, 1.6, 'ice', { id: 'shove_n', unless: 'ev-east-open' });
    rock(P, TOWN.ridge[0], TOWN.ridge[1] + 1.55, 1.6, 'ice', { id: 'shove_s', unless: 'ev-east-open' });
  }

  // ---- trees: cherries that will blossom (the square's corners, the churchyard, the quay), snow
  // pines on the slopes, bare limes in the lanes ----
  for (const [x, z, h] of [[34.4, 15.8, 4.6], [68, 16, 4.4], [19.8, 66, 4.8], [70.6, 36.4, 4.2], [24.4, 54.6, 4.2]]) tree(P, 'blossom', x, z, h);
  for (const [x, z, h] of [[44.2, 7, 5.8], [72.8, 9.4, 6.2], [86.6, 40.6, 5.6], [79.4, 43.2, 5.2], [40.4, 64.2, 5.4], [70.2, 61, 5.8], [3.6, 50.4, 5.2], [28.6, 47.6, 5.4]]) tree(P, 'snowpine', x, z, h);
  for (const [x, z, h] of [[12.8, 34.8, 4.2], [19.6, 33, 4], [74.4, 36.8, 4.2], [26.4, 46.6, 4.4], [6.4, 71.2, 4.2], [58.4, 69.4, 4.6], [63, 51, 3.8]]) tree(P, 'bare', x, z, h);
  rock(P, 83.2, 58.2, 1.1, 'snow');
  rock(P, 44.6, 68.4, 0.8, 'snow');
  rock(P, 22.6, 39.8, 0.8, 'snow');

  // ---- the windmill on its knoll by the pond, the mill bridge, the boats locked in the ice ----
  P.add('windmill', { id: 'windmill', x: 17.5, z: 36, rotation: 0.35, opts: { height: 6.6, roof: 'roof_thatch' } });
  P.bridge('mill_bridge', 24, 42.4, 24.6, 47, 2, LV.TOWN * 0.5, 0.2);
  ship(P, 'boat_1', 41.6, 41.6, 'rowboat', 0.3);
  ship(P, 'boat_2', 45.2, 40.4, 'rowboat', -0.25);
  ship(P, 'boat_3', 66.4, 40.2, 'rowboat', 0.5);

  // ---- the square's furniture: stalls shut for the winter, the well, benches; the churchyard fence ----
  P.stall(36.4, 20.6, Math.PI / 2, 'cloth_stripe', 3);
  P.stall(36.4, 24.8, Math.PI / 2, 'cloth_red', 3);
  P.well('well_square', 57, 21.4, ['The well has been a solid block of ice since that night. Somebody has carved a face in it.']);
  P.bench(42, 26.6, S_, 1.8);
  P.bench(62.4, 26.6, S_, 1.8);
  P.bench(30.2, 34.8, S_, 1.6);
  P.barrel(22.4, 28.2);
  P.crates(19.6, 28.6, 2, 0.1);
  P.fence(5, 62.6, 10, 62.6);
  P.fence(18, 62.6, 25, 62.6);
  P.fence(5, 62.6, 5, 74);
  P.fence(25, 62.6, 25, 74);
  P.fence(5, 74, 25, 74);
  for (const [k, x, z] of [[1, 9.2, 64.2], [2, 11.4, 64.4], [3, 9.4, 70.4], [4, 12.2, 70.2], [5, 22.6, 70.4]]) monument(P, `grave_${k}`, x, z, 'grave');
  monument(P, 'elin_grave', TOWN.grave[0], TOWN.grave[1], 'grave');

  // ---- lamps: the square, Bell Street, the quay, the churchyard gate, the gorge, the east landing;
  // the watchman's brazier at the gate (the town shares 12 lights: the nearest burn) ----
  for (const [x, z, arm] of /** @type {[number, number, any][]} */ ([
    [33.2, 14.6, 'top'], [69, 14.6, 'top'], [33.2, 28.4, 'top'], [69, 28.4, 'top'],
    [11.2, 32.8, 'top'], [20.6, 32.8, 'top'], [75.4, 32.8, 'top'],
    [44.2, 36.5, 'top'], [53.8, 36.5, 'top'], [62.6, 36.5, 'top'], [18, 59.6, 'top'], [29.6, 66.2, 'top'], [81.8, 56, 'top'],
  ])) P.lamp(x, z, arm);
  monument(P, 'watch_brazier', 47, 7.4, 'brazier', { fire: 'warm' });
  monument(P, 'watch_brazier_e', 64.4, 4.6, 'brazier', { fire: 'warm' });
  // warm spill from lit windows where the scenes are staged: the quay (the set-out), the bell's foot
  P.light(48, 34.6, { id: 'spill_quay', dy: 3.6, color: '#ffc488', intensity: 3.5, distance: 7, flicker: 0.05 });
  P.light(47, 18.2, { id: 'spill_bell', dy: 2.6, color: '#ffc488', intensity: 5, distance: 7, flicker: 0.05 });

  // ---- travel ----
  const forgeDoor = P.doorOf(P.objects.find((o) => o.id === 'forge_house'));
  exit(P, 'exit_forge', [forgeDoor.x - 1.2, forgeDoor.z - 1.1, forgeDoor.x + 1.2, forgeDoor.z + 0.6], 'halloway-forge', ENTRANCES.forge.frontDoor, { mode: 'use', label: 'Enter' });
  exit(P, 'exit_west', [0, 28.8, 1.4, 32.2], 'blossomwood', ENTRANCES.region, { requires: FLAGS.setOut, locked: ['Not yet. Not till I know what I\'m going for.'] });
  exit(P, 'exit_south', [29, D - 1.4, 35, D], 'saltcombe', ENTRANCES.region, { requires: FLAGS.waking, locked: ['The gorge road. Seven winters of drift.'] });
  exit(P, 'exit_east', [W - 1.4, 47.4, W, 51.8], 'amberfield', ENTRANCES.region, { requires: FLAGS.tides, locked: ['The east road. Not before the Bell of Tides.'] });
  exit(P, 'exit_north', [55, 0, 62, 1.4], 'rimeholt', ENTRANCES.region, { requires: FLAGS.harvest, locked: ['The Frost Gate. Seven winters thick.'] });
  entrance(P, 'forge_door', ENTRANCES.evermere.forgeDoor, forgeDoor.x, forgeDoor.z + 0.6, 'down');
  entrance(P, 'west_road', ENTRANCES.evermere.west, 3.2, 30.5, 'right');
  entrance(P, 'south_road', ENTRANCES.evermere.south, 32, D - 3.4, 'up');
  entrance(P, 'east_road', ENTRANCES.evermere.east, W - 3.6, 49.6, 'left');
  entrance(P, 'north_gate', ENTRANCES.evermere.north, 58.5, 2.6, 'down');
  entrance(P, 'square', ENTRANCES.evermere.square, TOWN.square[0], TOWN.square[1], 'down');
  marker(P, 'ev-vista', TOWN.vista[0], TOWN.vista[1], 'up');
  marker(P, 'ev-gate', TOWN.gate[0], TOWN.gate[1] + 1.2, 'down');
  marker(P, 'ev-grave', TOWN.grave[0], TOWN.grave[1] + 1.4, 'up');

  // ---- the regions (the HUD's place names), tiling the map ----
  /** @type {[string, string, [number, number, number, number]][]} */
  const regions = [
    ['region_gate', 'The Frost Gate', [0, 0, W, 9]],
    ['region_square', 'The Square', [30, 9, 70, 28.4]],
    ['region_bell_w', 'Bell Street', [0, 9, 30, 34]],
    ['region_bell_e', 'Bell Street', [70, 9, W, 34]],
    ['region_bell_m', 'Bell Street', [30, 28.4, 70, 34]],
    ['region_mill', 'The Mill Pond', [0, 34, 30, 56]],
    ['region_lake', 'Evermere Water', [30, 34, 77, 64]],
    ['region_shore_e', 'The East Shore', [77, 34, W, 64]],
    ['region_church', 'The Churchyard', [0, 56, 28, D]],
    ['region_gorge', 'The Gorge Road', [28, 64, 40, D]],
    ['region_shore_s', 'The South Shore', [40, 64, W, D]],
    ['region_mill_s', 'The Mill Pond', [28, 56, 30, 64]],
  ];
  for (const [id, name, rect] of regions) region(P, id, name, 'Evermere', rect);

  // ---- the Frost Gate's rubble, once the third bell has broken it (beside the road, never on it) ----
  for (const [x, z, s] of [[55.2, 5.4, 0.95], [62, 4.8, 1.05], [56.2, 3, 0.6], [61.2, 6.6, 0.55], [54.4, 3.8, 0.5]]) rock(P, x, z, s, 'ice', { when: 'ev-gate-open', ...melts });
  // ---- the roads' signposts at the town's edges ----
  const sign = (id, x, z, text) => P.add('signpost', { id, x, z, rotation: 0, speaker: 'Signpost', text: [text], opts: { boards: 1 } });
  sign('sign_west', 4.4, 27.6, '← The Blossomwood. The Bell of Waking.');
  sign('sign_south', 34.6, 69.4, '↓ The gorge road to Saltcombe. The Bell of Tides.');
  sign('sign_east', 88.4, 47.3, '→ Amberfield, across the fields. The Bell of Harvest.');

  // ---- the town's small things (a lived-in town; all of them knee- to waist-high: the camera looks
  // north, so nothing tall stands south of a walk line) ----
  // Bell Street's doorsteps, the inn and the hall
  P.crates(12.2, 28.3, 2, 0.1);
  P.barrel(14.4, 28.5);
  P.barrel(76.4, 27.9);
  P.barrel(82.4, 27.9);
  P.barrel(83.3, 28.4, { lying: true, rotation: 1.4 });
  P.barrel(34, 14.2);
  P.crates(70.4, 12.8, 2, S_);
  // the square: by the shut stalls, benches facing the well
  P.crate(36.9, 22.6);
  P.barrel(37.7, 18.6);
  P.bench(54.4, 24.8, S_, 1.6);
  P.bench(59.6, 24.8, S_, 1.6);
  // the quay's cargo, the landing on the east shore
  P.crates(35.2, 34.6, 2, 0);
  P.barrel(72.6, 34.6);
  P.barrel(73.5, 34.2);
  P.crate(68.8, 35.2);
  P.crate(80.8, 46);
  P.barrel(81.8, 45.8);
  // the mill's hay and flour, the quay steps' bench, the churchyard's older stones, a boat pulled up
  P.hay(22.6, 37.4, 0.9);
  P.hay(8.8, 47, 0.8);
  P.crate(15, 38.8);
  P.bench(27.2, 34.6, S_, 1.4);
  monument(P, null, 10.6, 67.4, 'grave');
  monument(P, null, 22.8, 64.2, 'grave');
  ship(P, null, 60.4, 64.6, 'rowboat', 1.2);
  if (!spring) {
    // the frozen lake: two ice-fishing spots (a stool, a barrel, the hole's rim of broken ice), a
    // rowboat dragged out onto the ice, snow heaped on the south shore
    // (gone with the ice: the lake is water again in spring)
    const onIce = { unless: FLAGS.spring };
    Object.assign(P.crate(44.6, 47.4, 0.6), onIce);
    Object.assign(P.barrel(45.6, 47.8, { height: 0.8 }), onIce);
    rock(P, 44.9, 48.7, 0.35, 'ice');
    Object.assign(P.crate(62.4, 53.6, 0.6), onIce);
    Object.assign(P.barrel(63.3, 53.2, { height: 0.8 }), onIce);
    rock(P, 62.6, 54.8, 0.35, 'ice');
    ship(P, null, 36.6, 46.8, 'rowboat', -0.6);
    rock(P, 40.6, 61.6, 0.5, 'snow');
    rock(P, 66.2, 61.6, 0.45, 'snow');
  } else {
    // the first morning of spring: flower boxes out on the sills and steps, benches on the quay,
    // the new hay by the mill
    for (const [x, z, r] of [[5.4, 27.7, S_], [8.6, 27.7, S_], [17.4, 27.6, S_], [35.2, 14.3, S_], [40, 14.3, S_], [63, 14.4, S_], [67.8, 14.4, S_], [74.2, 27.8, S_], [77.6, 27.8, S_], [26.6, 27.8, S_]]) P.flowers(x, z, r, 1);
    P.bench(40.6, 35.2, S_, 1.6);
    P.bench(58.6, 35.2, S_, 1.6);
    P.hay(25.4, 39.4, 0.8);
    P.hay(10.4, 49.6, 0.9);
    P.crate(61.6, 18.8);
    P.crates(65.6, 18.6, 2, 0.2);
    P.barrel(42.4, 63.4);
  }
  return { g, P };
}

/** The town's environment (both files; the variant overrides the hour, weather, frost, states and tracks). */
export function evermereEnvironment() {
  return {
    timeOfDay: 19.9, clock: false, weather: 'snow', border: 'forest', outerScenery: true, godRays: false, dust: false, music: true,
    camera: { distance: 30, pitch: 34 }, highGround: null,
    // the title: the square and its silent tower over the quay, the frozen lake below
    titleCamera: { x: 48, z: 24, y: 2, driftX: 5, driftZ: 2, distance: 44 },
    season: 'spring',
    // (lamps and braziers on snow at the blue hour are the brightest things in every close-up: the
    // lens streaks faint, and only from the hottest sources — spectacle.md §9; a lighter fog keeps
    // the blue hour's blacks down)
    cinematic: { streaks: 0.1, streakThreshold: 3 },
    fogScale: 0.6,
    // (the camera looks north: no outer forest right past the south edge — the churchyard and the
    // gorge road walk along it)
    scenery: { southGap: 10 },
    // (the hub stays frozen until the epilogue: `spring-came` is never set before it — contract §2.1)
    frost: { until: FLAGS.spring, cover: 1, at: [...TOWN.belfry], ice: true },
  };
}

/** The townsfolk of Evermere beyond CAST (both files): id → name, preset, plate colour, look, title. */
export const TOWNSFOLK = {
  maud: { name: 'Gran Maud', preset: 'elder', portraitColor: '#c8a8d8', title: 'Dilly\'s Gran', spec: { female: true, hair: 'hairWhite', hairStyle: 'bun', beard: false, weapon: 'cane', outfit: { top: '#6a4a6e', bottom: '#4a3a4e', accent: 'cream', style: 'dress', shirt: 'cream' }, gear: { boots: 'brown', scarf: '#c86a5a' } } },
  cobb: { name: 'Cobb', preset: 'villager', portraitColor: '#e8c060', title: 'The Lamplighter', spec: { hair: 'hairBrown', hairStyle: 'short', beard: 'mustache', hat: 'cap', hatColor: '#3a4a6a', weapon: 'staff', outfit: { top: '#5a4a3a', bottom: '#3a3640', accent: 'gold', style: 'tunic', shirt: 'cream' }, gear: { boots: 'black', scarf: '#d8a040' } } },
  bryn: { name: 'Bryn', preset: 'farmer', portraitColor: '#a8b878', title: 'The Miller', spec: { female: true, hair: 'hairRed', hairStyle: 'bun', hat: 'none', outfit: { top: '#c9b48a', bottom: '#5a4a3a', accent: 'brown', style: 'overalls', shirt: 'cream' }, gear: { boots: 'brown', apron: 'cream' } } },
  gilly: { name: 'Gilly', preset: 'child', portraitColor: '#88c0e8', spec: { hair: 'hairBlack', hairStyle: 'short', outfit: { top: '#4a7ab0', bottom: '#5a4a3a', accent: 'cream', style: 'tunic', shirt: 'cream' }, gear: { boots: 'brown', scarf: '#e0605a' } } },
  osric: { name: 'Osric', preset: 'guard', portraitColor: '#9aa8c0', title: 'The Gate Watch', spec: { hair: 'hairWhite', hairStyle: 'short', beard: 'full', hat: 'helmet', weapon: 'spear', outfit: { top: '#4a5a7a', bottom: '#3a3640', accent: 'metal', style: 'tabard', shirt: 'cream' }, gear: { boots: 'black', gloves: 'brown' } } },
};

/**
 * A townsperson of TOWNSFOLK.
 * @param {Placer} P @param {keyof typeof TOWNSFOLK} id @param {number} x @param {number} z @param {Record<string, any>} [o]
 */
export function townsfolk(P, id, x, z, o = {}) {
  const t = TOWNSFOLK[id];
  const { id: oid, ...rest } = o;
  return npc(P, oid ?? id, t.name, t.preset, x, z, t.portraitColor, [], { facing: 'down', wander: 0.8, speed: 1, behaviour: 'wander', title: t.title, spec: structuredClone(t.spec), ...rest });
}

/** The day board's text, chapter by chapter: the count of days, and the town's chalk under it. */
const BOARD = {
  prologue: ['EVERMERE — Day 2,557 of Winter.'],
  waking: ['EVERMERE — Day 2,563 of Winter.', 'Chalked under it, in a child\'s round hand: THE WEST BELL RANG.'],
  tides: ['EVERMERE — Day 2,570 of Winter.', 'In chalk, in a child\'s round hand: THE WEST BELL RANG.', 'Under it, in a lamplighter\'s careful capitals: AND THE SOUTH ONE.'],
  harvest: ['EVERMERE — Day 2,578 of Winter.', 'In chalk: THE WEST BELL RANG. AND THE SOUTH ONE.', 'Under that, very large, the chalk snapped halfway: EAST TOO!!!'],
};

/** @returns {LevelBuild} */
export function build() {
  const { g, P } = evermereMap();
  const [bx, bz] = TOWN.belfry;

  // ---- the day board (a chalk line per bell) and the belfry's lanterns (one lit per bell) ----
  const board = (id, text, f) => P.add('signpost', { id, x: TOWN.board[0], z: TOWN.board[1], rotation: 0, speaker: 'Day board', text, opts: { boards: 1 }, ...f });
  // (one condition each, never two boards at once in any combination of the flags)
  board('day_board', BOARD.prologue, { unless: `${FLAGS.waking} or ${FLAGS.tides} or ${FLAGS.harvest}` });
  board('day_board_1', BOARD.waking, { when: `${FLAGS.waking} and not ${FLAGS.tides} and not ${FLAGS.harvest}` });
  board('day_board_2', BOARD.tides, { when: `${FLAGS.tides} and not ${FLAGS.harvest}` });
  board('day_board_3', BOARD.harvest, { when: FLAGS.harvest });
  // (the fourth, Rest's, is lit only in the epilogue's file)
  LANTERNS.forEach(([x, z, flag], k) => {
    if (flag === FLAGS.rest) { monument(P, `lantern_${k + 1}_dark`, x, z, 'lantern', { lit: false }); return; }
    monument(P, `lantern_${k + 1}`, x, z, 'lantern', { lit: true, when: flag });
    monument(P, `lantern_${k + 1}_dark`, x, z, 'lantern', { lit: false, unless: flag });
  });

  // ---- the knights: Tin at the forge door (gone after it follows Linnet east), the town's statues ----
  companion(P, 'tin', TIN_POST.at[0], TIN_POST.at[1], { joined: false, facing: 'down', extra: { id: 'tin_door', unless: 'ev-knight-left', behaviour: 'still' } });
  for (const [id, x, z] of KNIGHTS) {
    npc(P, id, 'Hushguard', KNIGHT.preset, x, z, '#7fa0c0', [], {
      facing: 'down', wander: 0, speed: 1, behaviour: 'still', spec: structuredClone(KNIGHT.spec),
      talk: [
        'if ev-raid',
        '  : Its helm is turned toward the square now. It was not, this morning.',
        '  stop',
        ': A Hushguard: old belfry armour, empty, frost in every joint. It has stood here since the bells fell silent. The children dare each other to touch it.',
      ],
    });
  }

  // ---- the townsfolk (their talk changes from chapter to chapter) ----
  castVillager(P, 'dilly', 50.2, 21.4, { facing: 'down', wander: 0.9 });
  castVillager(P, 'agathe', 9.2, 29.4, { facing: 'down', wander: 0.5, behaviour: 'post' });
  castVillager(P, 'nettle', 63.2, 34.8, { facing: 'down', wander: 0, behaviour: 'post' });
  townsfolk(P, 'maud', 42.6, 25.6, { wander: 0, behaviour: 'post', talk: ['call ev-maud'] });
  townsfolk(P, 'cobb', 22.6, 31.2, { wander: 2.2, talk: ['call ev-cobb'] });
  townsfolk(P, 'gilly', 45.6, 34.6, { wander: 1.4, talk: ['call ev-gilly'] });
  townsfolk(P, 'bryn', 20.4, 38.6, { wander: 0.6, talk: ['call ev-bryn'] });
  townsfolk(P, 'osric', 55.4, 7, { wander: 0, behaviour: 'post', talk: ['call ev-osric'] });
  P.critters('cats', 'cat', 10.6, 30.8, 2, 1.6);

  // ---- the companions, for the rally after a start preset (members hide their villagers). Each
  // is here from the bell of the region it joined in (it joins there before that bell rings): one
  // flag fewer each for the level checks' story states than its join flag ----
  companion(P, 'corin', 44.4, 27.2, { joined: false, facing: 'down', extra: { when: FLAGS.waking } });
  companion(P, 'wenna', 46.6, 27.2, { joined: false, facing: 'down', extra: { when: FLAGS.tides } });
  companion(P, 'tin', 48.8, 27.2, { joined: false, facing: 'down', extra: { when: FLAGS.harvest } });

  // ---- the prologue's raid: three Hushguard come out onto the quay when the square's bell rings ----
  enemy(P, 'ev_raid', 'hushguard', 3, 2, TOWN.raid[0], TOWN.raid[1], 2.2, { when: 'ev-raid' });

  // ---- staging marks ----
  marker(P, 'ev-raid-spot', TOWN.raid[0], TOWN.raid[1], 'up');
  marker(P, 'ev-tin-step', TIN_POST.step[0], TIN_POST.step[1], 'down');
  // the set-out: Linnet at the quay's edge looking out over the ice, the town behind her
  marker(P, 'ev-so-linnet', 48.6, 36, 'down');
  marker(P, 'ev-so-mid', 48.6, 34.8, 'down');
  marker(P, 'ev-so-agathe', 46.4, 33.4, 'down');
  marker(P, 'ev-so-nettle', 48.8, 32.8, 'down');
  marker(P, 'ev-so-dilly', 51.2, 33.6, 'down');
  // the Frost Gate scene: the party on the gate yard, the three edges the bells toll from
  marker(P, 'ev-gate-linnet', 57.4, 7.8, 'up');
  marker(P, 'ev-gate-corin', 62.8, 8.2, 'up');
  marker(P, 'ev-gate-wenna', 60.6, 6.6, 'up');
  marker(P, 'ev-gate-tin', 54.4, 8.4, 'right');
  marker(P, 'ev-edge-west', 4, 30.5, 'right');
  marker(P, 'ev-edge-south', 32, 72, 'up');
  marker(P, 'ev-edge-east', 84, 49.6, 'left');
  // the east shore: where Wenna stands to break the shove
  marker(P, 'ev-ridge', TOWN.ridge[0], TOWN.ridge[1], 'right');
  marker(P, 'ev-ridge-wenna', TOWN.ridge[0] - 2.6, TOWN.ridge[1] + 0.4, 'right');

  // ---- story events ----
  // a new journey: the cold open on black at the forge door, then the forge (the prologue opens there)
  event(P, 'ev_cold_open', [0, 0, 1, 1], { on: 'arrive', once: true, if: `not ev-woke and not ${FLAGS.setOut}`, run: ['call ev-cold-open'] });
  // the first step out of the forge: the silent tower, "Night, Tin."
  event(P, 'ev_first_out', [0, 1, 1, 2], { on: 'arrive', once: true, if: `ev-woke and not ${FLAGS.setOut}`, run: ['call ev-first-out'] });
  event(P, 'ev_night_tin', [TIN_POST.at[0] - 4.4, 27.2, TIN_POST.at[0] + 2, 32.2], { on: 'enter', background: true, unless: 'ev-knight-left', if: 'done:ev_first_out', run: ['call ev-night-tin'] });
  // the square's bell: struck in the prologue (the raid), rung for luck after
  event(P, 'ev_square_bell', [bx - 1.6, bz + 2.6, bx + 1.6, bz + 4.4], { on: 'use', label: 'Strike', if: `not ev-raid and not ${FLAGS.setOut}`, run: ['call ev-square-bell'] });
  event(P, 'ev_ring', [bx - 1.6, bz + 2.6, bx + 1.6, bz + 4.4], { on: 'use', label: 'Ring', if: FLAGS.setOut, run: ['call ev-ring'] });
  event(P, 'ev_set_out', [0, 2, 1, 3], { on: 'cleared', group: 'ev_raid', once: true, run: ['call ev-set-out'] });
  // between the chapters: the lanterns, the roads opening
  event(P, 'ev_lantern_1', [30, 14, 70, 28.4], { on: 'enter', once: true, if: `${FLAGS.waking} and not ${FLAGS.tides}`, run: ['call ev-lantern-1'] });
  event(P, 'ev_lantern_2', [30, 14, 70, 28.4], { on: 'enter', once: true, if: `${FLAGS.tides} and not ${FLAGS.harvest}`, run: ['call ev-lantern-2'] });
  event(P, 'ev_drift_dug', [0, 3, 1, 4], { on: 'arrive', once: true, background: true, if: FLAGS.waking, run: ['call ev-drift-dug'] });
  event(P, 'ev_ridge_look', [TOWN.ridge[0] - 3.4, TOWN.ridge[1] - 3, TOWN.ridge[0] - 0.6, TOWN.ridge[1] + 3], { on: 'use', label: 'Look', if: `not ${FLAGS.tides}`, run: ['call ev-ridge-look'] });
  event(P, 'ev_ridge', [TOWN.ridge[0] - 3.4, TOWN.ridge[1] - 3, TOWN.ridge[0] - 0.6, TOWN.ridge[1] + 3], { on: 'use', label: 'Break the ice', if: `${FLAGS.tides} and not ev-east-open`, run: ['call ev-ridge'] });
  // leaving for Amberfield: the knight leaves the forge door too (it follows her — Amberfield)
  event(P, 'ev_knight_left', [86, 46, 92, 53], { on: 'enter', once: true, background: true, if: `ev-east-open and not ev-knight-left`, run: ['set ev-knight-left'] });
  event(P, 'ev_frost_gate', [0, 4, 1, 5], { on: 'arrive', once: true, if: `${FLAGS.harvest} and not ev-gate-open`, run: ['call ev-frost-gate'] });
  event(P, 'ev_gate_look', [TOWN.gate[0] - 2, TOWN.gate[1] + 1, TOWN.gate[0] + 2, TOWN.gate[1] + 3], { on: 'use', label: 'Look', if: 'not ev-gate-open', run: ['call ev-gate-look'] });
  // Mam's grave
  event(P, 'ev_grave', [TOWN.grave[0] - 1.4, TOWN.grave[1] + 0.6, TOWN.grave[0] + 1.4, TOWN.grave[1] + 2.4], { on: 'use', label: 'Kneel', run: ['call ev-grave'] });

  const raw = levelRaw({
    name: 'Evermere', subtitle: 'Where the Bells Fell Silent',
    description: 'The hub of The Bells of Evermere: the town on its frozen lake at the blue hour of the last night of winter — the square and its silent belfry, the Halloway Forge, four roads out to the Season Bells.',
    g, P, legend: legendFor('spring'),
    environment: { ...evermereEnvironment(), respawn: false, soundtrack: { explore: 'hush', battle: 'hushfight' } },
    spawn: { x: TOWN.square[0], z: TOWN.square[1], facing: 'down' },
  });

  return { id: 'evermere', raw, g, storyFile: 'evermere.story', scripts: SCRIPTS, main: MAIN_PART };
}

// =============================================================================================
// The story (evermere.story). Voices: contract §2.4. Lengths at reading pace (0.06 s a character +
// 0.6 s a line), measured by the suites: the cold open ≈ 7 s (+ the forge's ≈ 36 s: the opening
// ≤ 45 s), the first step out ≈ 13 s, the bell ≈ 30 s, the set-out ≈ 44 s, a lantern ≈ 10 s, the
// ridge ≈ 14 s, the Frost Gate ≈ 38 s.
// =============================================================================================

const [BX, BZ] = TOWN.belfry;
/** @type {Record<string, string[]>} */
const SCRIPTS = {
  // ---- the opening (contract §2.6.1), part one: on black and without music — a silence written on
  // purpose: falling snow, and the knight at the forge door, nothing else. Then black, and the forge.
  'ev-cold-open': [
    'cutscene',
    'music off',
    'shot on tin_door yaw 20 pitch 18 dist 7.6 fov 26 lift 0.4',
    'shot on tin_door dist 6.8 6.5 nowait',
    'fade in 3',
    'wait 2.4',
    'fade out 1.6',
    `travel halloway-forge ${ENTRANCES.forge.hearth}`,
  ],

  // ---- the first step out of the forge: the silent tower from high (spectacle H1), a crane down to
  // the door, and the knight beside it. The town's music starts with the town.
  'ev-first-out': [
    'cutscene',
    'music hush',
    `shot on belfry yaw 6 pitch 44 dist 50 fov 26 lift 6`,
    `shot on belfry pitch 36 dist 42 lift 4 5.4 nowait`,
    'fade in 2',
    'wait 3.4',
    'face player tin_door',
    ...single('player', 24, { dist: 7.6, pitch: 13, fov: 26, lift: 0.4, push: 0.8, s: 4 }),
    'wait 0.5',
    'player: Night, Tin.',
    ...single('tin_door', 340, { dist: 7, pitch: 24, fov: 24, lift: 0.4, push: 0.8, s: 3 }),
    '# (it does not answer; it never has)',
    'wait 2',
    ...single('player', 30, { dist: 7, pitch: 12, fov: 26, lift: 0.4, push: 0.8, s: 3 }),
    'player: Chatty as ever.',
    'shot reset 1.2',
  ],
  'ev-night-tin': [
    'cycle ev-night-tin',
    '  * bark player Night, Tin.',
    '  * bark player Still here, then.',
    '  * bark player Don\'t wait up.',
    '  * bark player You\'ve snow on your shoulders again.',
  ],

  // ---- the square's bell (contract §2.6.2): the first bell rung in seven years; every Hushguard
  // turns its head; three come out onto the quay; Tin takes one step toward her, and stops
  'ev-square-bell': [
    'cutscene',
    'face player belfry',
    ...single('player', 300, { dist: 6.6, pitch: 10, fov: 26, lift: 0.4, push: 0.8, s: 8 }),
    'player: Seven winters, and nobody\'s dared touch it.',
    'player: Grandda used to say a bell\'s only a question you can hear across a valley. So. Let\'s ask one.',
    'pose player ready',
    'wait 0.7',
    'sfx hammerHit',
    'pose player none',
    '# the bell from below, swinging',
    'shot on belfry yaw 0 pitch 4 dist 12 fov 30 lift 7',
    'toll belfry 0.7',
    'shot on belfry dist 11 2.2',
    '# every Hushguard in Evermere turns its head: each seen still, from the side — then the turn',
    '# toward her (a front view), the frost cracking off its joints in a burst of rime. Each from low,',
    '# its helm against what light the blue hour has behind it (a lit wall, lit windows, the lamp-lit',
    '# snow), never the dark cobbles',
    'shot on hg_square yaw 248 pitch 5 dist 7.6 fov 26 lift 0.9',
    'shot on hg_square dist 7 1.7 nowait',
    'wait 0.5',
    'face hg_square player',
    'effect frost hg_square 0.5',
    'sfx iceCrack',
    'wait 1.2',
    'shot on hg_quay yaw 118 pitch 4 dist 7.2 fov 26 lift 0.2',
    'shot on hg_quay dist 6.6 1.6 nowait',
    'wait 0.5',
    'face hg_quay player',
    'effect frost hg_quay 0.6',
    'sfx iceCrack',
    'wait 1.1',
    'shot on hg_gate yaw 285 pitch 4 dist 7.2 fov 26 lift 0.2',
    'shot on hg_gate dist 6.6 1.5 nowait',
    'wait 0.5',
    'face hg_gate player',
    'effect frost hg_gate 0.6',
    'sfx iceCrack',
    'wait 1',
    'shot on tin_door yaw 122 pitch 5 dist 7.2 fov 26 lift 0.5',
    'shot on tin_door dist 6.6 1.9 nowait',
    'wait 0.5',
    'face tin_door player',
    'wait 1.4',
    '# and three come up out of the dark onto the quay',
    'set ev-raid',
    'shot on ev_raid yaw 8 pitch 20 dist 16 fov 30 lift 1',
    'effect frost ev-raid-spot 1.2',
    'sfx iceCrack',
    'shot on ev_raid dist 14 3 nowait',
    'wait 1.8',
    'face player ev-raid-spot',
    ...single('player', 12, { dist: 7.4, pitch: 12, fov: 28, lift: 0.4, push: 0.8, s: 3 }),
    'player: …Well. That\'s an answer.',
    '# Tin takes one step toward her — and stops',
    'shot on tin_door yaw 330 pitch 22 dist 8 fov 26 lift 0.5',
    'walk tin_door ev-tin-step',
    `home tin_door ${TIN_POST.step[0]} ${TIN_POST.step[1]}`,
    'face tin_door player',
    'shot on tin_door dist 7.2 1.6 nowait',
    'wait 1.6',
    'shot reset 1',
    'bark player Iron\'s iron. Hit it till it rings — then hit what\'s underneath.',
    '# (the first fight of a new journey: its three keys, once)',
    'toast J — strike · K — roll clear · L — lock on',
  ],
  // after the set-out: the bell rung for luck (no knight answers twice)
  'ev-ring': [
    'cutscene',
    'face player belfry',
    'shot on belfry yaw 0 pitch 4 dist 12 fov 30 lift 7',
    'sfx hammerHit',
    'toll belfry 0.45',
    'shot on belfry dist 11 2',
    'shot reset 0.8',
    'cycle ev-ring',
    '  * bark player For luck.',
    '  * bark player Still rings true. That\'s something.',
    '  * bark player Nobody came running. Good.',
  ],

  // ---- the set-out (contract §2.6.2): the town comes out; Linnet says the rule once, plainly,
  // and decides to go — nobody sends her
  'ev-set-out': [
    'cutscene',
    'wait 1',
    'fade out 0.8',
    'teleport player ev-so-linnet down',
    'teleport agathe ev-so-agathe down',
    'walk agathe ev-so-agathe',
    'teleport nettle ev-so-nettle down',
    'walk nettle ev-so-nettle',
    'teleport dilly ev-so-dilly down',
    'walk dilly ev-so-dilly',
    'shot on ev-so-mid yaw 0 pitch 18 dist 15 fov 30 lift 0.6',
    'shot on ev-so-mid dist 13.6 6 nowait',
    'fade in 1.2',
    'wait 1',
    ...single('agathe', 340, { dist: 7.4, push: 0.8, s: 4 }),
    'Agathe: Linnet Halloway! Are you hurt? What were they?',
    ...single('player', 8, { dist: 7.6, push: 0.8, s: 5 }),
    'player: Nothing. Armour full of frost. Hit it hard enough and the cold lets go.',
    ...single('nettle', 345, { dist: 7.4, push: 0.8, s: 6 }),
    'Old Nettle: Seven years they\'ve stood about this town like coat-stands, and you go and ring the bell at them.',
    ...single('player', 6, { dist: 7, push: 0.7, s: 2.6 }),
    'player: Somebody had to ask.',
    '# (the rule, said once, plainly: a wider shot of her and the ice she is looking out over)',
    ...single('player', 352, { dist: 10.5, pitch: 16, lift: 0.6, push: 1.2, s: 10 }),
    'player: The year turns in order. Waking, Tides, Harvest, Rest — four bells, one at each edge of the valley, and each one frees its own edge into the season it was holding.',
    ...single('player', 14, { dist: 6.6, push: 0.7, s: 3 }),
    'player: We\'re in the middle. We go last.',
    ...single('nettle', 350, { dist: 7, push: 0.8, s: 4 }),
    'Old Nettle: The bells are broken, girl. Everyone knows that.',
    ...single('player', 14, { dist: 6.6, pitch: 10, push: 0.9, s: 6 }),
    '# (her defining line waits for the Bell Court, said to Osmund; here only its trade)',
    'player: Then they\'ll be wanting a founder.',
    'player: West first. The Bell of Waking.',
    ...single('dilly', 20, { dist: 6.4, pitch: 14, lift: 0, push: 0.8, s: 4 }),
    'Dilly: Will you bring me a flower? A real one?',
    'face player dilly',
    ...single('player', 62, { dist: 7.4, push: 0.8, s: 3 }),
    'player: If they still make them.',
    'quest year stage waking',
    'quest dilly stage blossom',
    `set ${FLAGS.setOut}`,
    `home agathe 9.2 29.4`,
    `home nettle 63.2 34.8`,
    `home dilly 50.2 21.4`,
    'shot reset 1.2',
    'toast The west road to the Blossomwood is open.',
  ],

  // ---- between the chapters: the town lights a lantern on the belfry for every bell it hears ----
  'ev-lantern-1': [
    'cutscene',
    '# the lantern lit for the west bell, at the belfry\'s foot, the tower above it',
    'shot on lantern_1 yaw 330 pitch 14 dist 9 fov 30 lift 0.4',
    'shot on lantern_1 dist 8.2 3.4 nowait',
    'wait 1.8',
    'face player belfry',
    'face dilly player',
    ...single('dilly', 15, { dist: 6.4, pitch: 14, lift: 0, push: 0.8, s: 5 }),
    'Dilly: I lit it! Gran held the ladder. We heard it, Linnet — all the way from the west!',
    'shot reset 1',
  ],
  'ev-lantern-2': [
    'cutscene',
    'shot on lantern_2 yaw 330 pitch 14 dist 9 fov 30 lift 0.4',
    'shot on lantern_2 dist 8.2 3.4 nowait',
    'wait 1.8',
    'face dilly player',
    ...single('dilly', 15, { dist: 6.4, pitch: 14, lift: 0, push: 0.8, s: 5 }),
    'Dilly: Two! Cobb lit that one. He says he\'s a professional and I\'m not allowed.',
    'shot reset 1',
  ],
  'ev-drift-dug': [
    'toast The town has dug the gorge road out. The way south to Saltcombe is open.',
  ],

  // ---- the east shore: the ice shove, and Wenna (contract §3 travel: across the frozen lake) ----
  'ev-ridge-look': [
    'player: Ice shove. The whole lake\'s been leaning on this shore since the freeze. I\'d need a crowbar the size of a mast.',
  ],
  'ev-ridge': [
    'cutscene',
    'shot on ev-ridge yaw 300 pitch 14 dist 12 fov 30 lift 1.4',
    'shot on ev-ridge dist 11 5 nowait',
    'if party:wenna',
    '  walk wenna ev-ridge-wenna',
    '  face wenna ev-ridge',
    ...['shot on wenna yaw 240 pitch 12 dist 7.6 fov 28 lift 0.7', 'shot on wenna dist 6.8 4 nowait'].map((l) => `  ${l}`),
    '  Wenna: Ice shove. Seen one put a wall across Saltcombe harbour in a night. Stand back.',
    '  shot on ev-ridge yaw 300 pitch 12 dist 10 fov 30 lift 1.2',
    '  sfx hammerSlam',
    '  shake 0.4',
    '  effect frost ev-ridge 1.6',
    '  effect dust ev-ridge 1.2',
    '  sfx iceBreak',
    '  set ev-east-open',
    '  wait 1.4',
    ...['shot on wenna yaw 230 pitch 12 dist 7.4 fov 28 lift 0.7', 'shot on wenna dist 6.6 4 nowait'].map((l) => `  ${l}`),
    '  Wenna: One ridge, removed. I\'ll put it on the account.',
    'else',
    '  face player ev-ridge',
    '  pose player ready',
    '  wait 0.6',
    '  sfx hammerSlam',
    '  pose player none',
    '  shake 0.35',
    '  effect frost ev-ridge 1.4',
    '  sfx iceBreak',
    '  set ev-east-open',
    '  wait 1.2',
    '  bark player That\'s the east road, then.',
    'shot reset 1',
  ],

  // ---- the Frost Gate (contract §3 travel): the three bells toll from the edges of the valley and
  // the gate breaks — on black from the arrival, no music until the road lies open
  'ev-frost-gate': [
    'cutscene',
    'music off',
    'teleport player ev-gate-linnet up',
    'teleport corin ev-gate-corin up',
    'teleport wenna ev-gate-wenna up',
    'teleport tin ev-gate-tin up',
    'walk corin ev-gate-corin',
    'walk wenna ev-gate-wenna',
    'walk tin ev-gate-tin',
    'shot on ev-gate yaw 352 pitch 22 dist 26 fov 32 lift 3',
    'shot on ev-gate dist 23 8 nowait',
    'fade in 2',
    'wait 0.8',
    '# the west bell (the Bell of Waking, the shrine bell: A, from the west road)',
    'sfx bellTollFar pitch 7 pan -0.8',
    'shot on sign_west yaw 75 pitch 18 dist 12 fov 30 lift 1.4',
    'effect toll sign_west 3.9',
    'shot on sign_west dist 10.5 1.8 nowait',
    'wait 1.8',
    'shot on ev-gate yaw 0 pitch 16 dist 14 fov 30 lift 3',
    'sfx iceCrack',
    'effect frost ev-gate 0.8',
    'wait 1',
    '# the south bell (the Bell of Tides, the lighthouse bell: F♯, up the gorge road behind the camera)',
    'sfx bellTollFar pitch 4 pan 0',
    'shot on sign_south yaw 180 pitch 18 dist 12 fov 30 lift 1.4',
    'effect toll sign_south 3.9',
    'shot on sign_south dist 10.5 1.8 nowait',
    'wait 1.8',
    'shot on ev-gate yaw 8 pitch 16 dist 13 fov 30 lift 3',
    'sfx iceCrack',
    'effect frost ev-gate 1.1',
    'shake 0.2',
    'wait 1',
    '# the east bell (the Bell of Harvest, the abbey bell: B, from the east road) — and the gate goes',
    'sfx bellTollFar pitch 9 pan 0.8',
    'shot on sign_east yaw 270 pitch 18 dist 12 fov 30 lift 1.4',
    'effect toll sign_east 3.9',
    'shot on sign_east dist 10.5 1.8 nowait',
    'wait 1.8',
    'shot on ev-gate yaw 0 pitch 14 dist 16 fov 30 lift 3',
    'sfx iceBreak',
    'set ev-gate-open',
    'effect thaw ev-gate 2',
    'effect frost ev-gate 1.6',
    'shake 0.45',
    'shot on ev-gate dist 14 3 nowait',
    'wait 2.4',
    '# the party below the open gate',
    'face corin player',
    'face wenna player',
    'face tin player',
    'shot on corin yaw 240 pitch 12 dist 8 fov 28 lift 0.4',
    'shot on corin dist 7.2 5 nowait',
    'Corin: Every bell in the valley just rang at once, and you look like somebody stood on your foot.',
    '# (she looks up the mountain road, past the broken gate)',
    'face player ev-gate',
    'shot on player yaw 160 pitch 12 dist 7.6 fov 28 lift 0.6',
    'shot on player dist 6.8 5 nowait',
    'player: He\'s up there. Grandda. He\'s been up there the whole time.',
    '# (she looks down over the town she is leaving for the mountain: her face to the camera)',
    'face wenna down',
    'shot on wenna yaw 350 pitch 14 dist 7.6 fov 28 lift 0.4',
    'shot on wenna dist 7.2 4 nowait',
    'Wenna: Then we\'ll go up and have a word with him. I\'ve brought the ledger.',
    '# Tin strikes its fork: one note — Rest\'s (it looks out over the town, as at the door)',
    'face tin down',
    'shot on tin yaw 20 pitch 12 dist 7.4 fov 26 lift 0.5',
    'shot on tin dist 6.8 3 nowait',
    'bark tin ♪',
    'sfx tuningFork',
    'wait 1.8',
    'face player tin',
    'shot on player yaw 300 pitch 12 dist 7.2 fov 28 lift 0.4',
    'shot on player dist 6.6 3 nowait',
    'player: …That\'s the Rest note.',
    'music on',
    'shot reset 1.2',
  ],
  'ev-gate-look': [
    'cutscene',
    'shot on ev-gate yaw 0 pitch 14 dist 13 fov 30 lift 3',
    'shot on ev-gate dist 12 4 nowait',
    'player: The Frost Gate. Ice to the sky — and it hums, when the wind\'s in the north.',
    'shot reset 0.8',
  ],

  // ---- Mam's grave: a quiet place, a line for each chapter (the hub's last before the epilogue
  // knows the wish — Amberfield)
  'ev-grave': [
    'cutscene',
    'face player elin_grave',
    '# (over Mam\'s stone, Linnet kneeling beyond it, her face to the lens)',
    'shot on elin_grave yaw 225 pitch 18 dist 7 fov 28 lift 0.8',
    'pose player kneel',
    'shot on elin_grave dist 6.2 6 nowait',
    'wait 1.2',
    `if ${FLAGS.harvest}`,
    '  player: I remember now, Mam. All of it. …I\'m sorry.',
    '  player: I\'m going to let it be morning.',
    `elif ${FLAGS.tides}`,
    '  player: Two bells, Mam. There\'s a harbour master who fights with a door. You\'d have liked her.',
    `elif ${FLAGS.waking}`,
    '  player: One bell. It\'s blossom out west, Mam. Pink and white. You\'d have picked an armful.',
    'else',
    '  player: Morning, Mam. …Evening. It\'s always evening.',
    'pose player none',
    'shot reset 1',
  ],

  // ---- talk scripts (the actors in main.json: Dilly, Agathe, Old Nettle; the townsfolk inline) ----
  'ev-dilly': [
    `if ${FLAGS.harvest}`,
    '  if item:red-leaf',
    '    take red-leaf',
    '    Dilly: It\'s RED. Is it hot? It looks hot. …It\'s not hot.',
    '    Dilly: That\'s three. A blossom, a shell and a leaf. Gran says there\'s one more season, and it\'s ours.',
    '    quest dilly stage crown',
    '    stop',
    '  once ev-dilly-leaf',
    '    Dilly: The east bell! Did you bring me a leaf? A red one?',
    '    player: They\'re all red over there. Red and gold, the whole field. Like the forge, but quiet.',
    '    Dilly: Like the forge but quiet. …I\'m going to think about that all night.',
    '    quest dilly stage crown',
    '    stop',
    '  Dilly: Gran says when it\'s spring here I\'m to make a crown of everything. You\'ll have to help. I don\'t know what everything is yet.',
    '  stop',
    `if ${FLAGS.tides}`,
    '  if item:seashell',
    '    take seashell',
    '    Dilly: A shell! It sounds like snow inside. Is the sea made of snow?',
    '    player: Salt. Mostly salt, and boats, and one very large fish.',
    '    quest dilly stage leaf',
    '    stop',
    '  once ev-dilly-shell',
    '    Dilly: The south bell! Is the sea real? Is it bigger than the lake?',
    '    player: Bigger than the lake. It doesn\'t stop. It just goes on till it\'s sky.',
    '    Dilly: Now bring me a leaf. A red one. Gran says they go red before they fall, like they\'re embarrassed.',
    '    quest dilly stage leaf',
    '    stop',
    '  Dilly: A red leaf next. Don\'t forget. I\'ve written it on my hand.',
    '  stop',
    `if ${FLAGS.waking}`,
    '  if item:blossom',
    '    take blossom',
    '    Dilly: …It\'s so small. Gran said they\'d be small. I didn\'t believe her.',
    '    Dilly: Can I keep it forever? Will it stay?',
    '    player: Not forever. That\'s the point of them, I think.',
    '    quest dilly stage shell',
    '    stop',
    '  once ev-dilly-blossom',
    '    Dilly: You rang it! Did you see one? A flower?',
    '    player: Thousands. White, mostly, and pink at the edges. They smell like a clean shirt.',
    '    Dilly: That\'s not a smell. …Bring me a seashell next. From the sea. Gran says it\'s south.',
    '    quest dilly stage shell',
    '    stop',
    '  Dilly: A seashell, Linnet. From the sea. South.',
    '  stop',
    `if ${FLAGS.setOut}`,
    '  Dilly: A flower. A real one. Not a paper one — Cobb made me a paper one and it doesn\'t count.',
    '  stop',
    'cycle ev-dilly-prologue',
    '  * Dilly: Gran says flowers are like snow, only they come up instead of down.',
    '  * Dilly: Is it true there was a colour called green? Not pine green. Grass green.',
    '  * Dilly: When I\'m big I\'m going to see a summer. Gran says they\'re mostly flies, but I don\'t mind.',
  ],
  'ev-agathe': [
    `if ${FLAGS.harvest}`,
    '  if party:tin',
    '    once ev-agathe-tin',
    '      Agathe: Your knight\'s gone from the door, love. Gave me a turn this morning.',
    '      Agathe: …Oh. There it is. Hello, dear. Does it eat cake?',
    '      bark tin ♪',
    '      stop',
    '  Agathe: Three bells. Number 2,578, iced. I\'ve a feeling about tomorrow\'s. Don\'t you laugh.',
    '  stop',
    `if ${FLAGS.tides}`,
    '  Agathe: Two bells! I\'ve started icing them. That\'s how hopeful I am. Number 2,570, with a cherry on.',
    '  stop',
    `if ${FLAGS.waking}`,
    '  Agathe: The west bell! I put an extra egg in this morning\'s, for luck. Number 2,563.',
    '  stop',
    `if ${FLAGS.setOut}`,
    '  Agathe: Take a slice for the road. …No? Nobody ever does. The crows won\'t touch them any more either.',
    '  stop',
    'cycle ev-agathe-prologue',
    '  * Agathe: A Waking Cake, fresh this morning. In case today\'s the day.',
    '  * Agathe: That\'s number 2,557. I bake one every morning. One morning somebody\'s going to need it.',
    '  * Agathe: Your knight\'s at the forge door again. Every night. You\'d think it\'d want a sit-down.',
  ],
  'ev-nettle': [
    `if ${FLAGS.harvest}`,
    '  Old Nettle: Mark me — it\'ll turn. I\'ve a knee for weather, and it\'s itched since your first bell.',
    '  stop',
    `if ${FLAGS.tides}`,
    '  Old Nettle: When I was a girl the sun went backwards for a whole afternoon. Nobody else noticed. Typical.',
    '  stop',
    `if ${FLAGS.waking}`,
    '  Old Nettle: I\'ve seen the sea, you know. Twice. Once it was the wrong colour.',
    '  stop',
    `if ${FLAGS.setOut}`,
    '  Old Nettle: I taught your grandfather to ring. Left hand on the rope, right hand on your heart. He never listened.',
    '  stop',
    'Old Nettle: The year\'s stopped before, you know. For a fortnight, when I was small. We liked it.',
  ],
  'ev-maud': [
    `if ${FLAGS.harvest}`,
    '  Gran Maud: Three lanterns. I\'ve been telling that child stories about spring since she could talk. She likes yours better.',
    '  stop',
    `if ${FLAGS.waking}`,
    '  Gran Maud: She climbed that ladder steadier than I held it. Seven, and she\'s never seen a lantern lit for anything good.',
    '  stop',
    'Gran Maud: I tell her what I remember. Flowers, rain, the smell of cut grass. Some of it I make up. She\'ll not know the difference till she sees it.',
  ],
  'ev-cobb': [
    `if ${FLAGS.harvest}`,
    '  Cobb: Three lanterns. I\'ve started a fourth. Optimism, the child calls it.',
    '  stop',
    `if ${FLAGS.tides}`,
    '  Cobb: I lit the second lantern. Professional job. The child\'s not allowed up ladders after the first one.',
    '  stop',
    `if ${FLAGS.waking}`,
    '  Cobb: The child lit the first one herself. Up the ladder before I\'d found my boots.',
    '  stop',
    'cycle ev-cobb',
    '  * Cobb: I light them every evening. It\'s always evening. You do the sums.',
    '  * Cobb: All that lamp oil. The harbour master down at Saltcombe counts hers, I hear. Every lamp.',
  ],
  'ev-gilly': [
    `if ${FLAGS.harvest}`,
    '  Gilly: Three bells! I\'ve been practising on the well with a stick. Forty hits. It hasn\'t rung once.',
    '  stop',
    `if ${FLAGS.tides}`,
    '  Gilly: Did you fight a kraken? Corin says you fought a kraken. Corin says a lot of things.',
    '  stop',
    `if ${FLAGS.waking}`,
    '  Gilly: A knight walked right past the forge last night. I hid. Bravely.',
    '  stop',
    `if ${FLAGS.setOut}`,
    '  Gilly: You hit a knight! With a hammer! Do it again, I wasn\'t looking at the start!',
    '  stop',
    'Gilly: Race you to the island! …Oh. You\'ve got a hammer. Never mind.',
  ],
  'ev-bryn': [
    `if ${FLAGS.harvest}`,
    '  Bryn: They say Amberfield\'s mills are turning. Mine\'s next. She\'s next, isn\'t she?',
    '  stop',
    `if ${FLAGS.tides}`,
    '  Bryn: The stream\'s talking under the ice by the wheel. First time since that night. I put my ear to it.',
    '  stop',
    `if ${FLAGS.waking}`,
    '  Bryn: The west bell, was it? Then I\'ll have flour on my hands by summer. Mark me.',
    '  stop',
    'Bryn: Her sails haven\'t turned since that night. I grease her every week anyway. You never know.',
  ],
  'ev-osric': [
    `if ${FLAGS.harvest}`,
    '  Osric: Seven years I watched that wall, and I\'d have sworn nothing could shift it. Mind how you go up there.',
    '  stop',
    `if ${FLAGS.tides}`,
    '  Osric: Two bells. The ice on the gate\'s gone grey at the edges. Like a beard. Like mine.',
    '  stop',
    `if ${FLAGS.waking}`,
    '  Osric: The west bell rang, and the wall up there sang back. Never heard it do that.',
    '  stop',
    'cycle ev-osric',
    '  * Osric: Nothing comes down through that ice. Nothing goes up. I watch it anyway.',
    '  * Osric: Some nights the wall hums. Same note every time. Gets in your teeth.',
  ],
};

/** This module's part of story/main.json: Dilly's quest, the actors, the hub's presets. */
const MAIN_PART = {
  // (Dilly's souvenirs — `blossom`, `seashell`, `red-leaf` — are declared and given by the regions'
  // modules; her talk takes them)
  quests: {
    dilly: {
      title: 'Something for Dilly',
      text: 'Dilly is seven. She has never seen a season. She wants something from each edge of the valley.',
      stages: [
        { id: 'blossom', text: 'A flower from the Blossomwood. A real one.' },
        { id: 'shell', text: 'A seashell from Saltcombe, from the sea.' },
        { id: 'leaf', text: 'A red leaf from Amberfield.' },
        { id: 'crown', text: 'A crown of everything, when spring comes to Evermere.' },
      ],
      goals: [
        { text: 'A blossom', done: 'stage:dilly >= shell' },
        { text: 'A seashell', done: 'stage:dilly >= leaf' },
        { text: 'A red leaf', done: 'stage:dilly >= crown' },
      ],
    },
  },
  actors: {
    dilly: { name: CAST.dilly.name, preset: CAST.dilly.preset, portraitColor: CAST.dilly.portraitColor, talk: 'ev-dilly' },
    agathe: { name: CAST.agathe.name, preset: CAST.agathe.preset, portraitColor: CAST.agathe.portraitColor, talk: 'ev-agathe' },
    nettle: { name: CAST.nettle.name, preset: CAST.nettle.preset, portraitColor: CAST.nettle.portraitColor, talk: 'ev-nettle' },
  },
  // the hub between the chapters (the suites' presets; the rallies join the companions): back from
  // the Blossomwood, back from Saltcombe, back from Amberfield (the Frost Gate)
  starts: {
    'hub-tides': { level: 'evermere', entrance: ENTRANCES.evermere.west, vars: { 'ev-woke': 1, 'set-out': 1, [FLAGS.waking]: 1, [FLAGS.corin]: 1 }, quests: { year: 'tides', dilly: 'blossom' }, progress: { level: 6 } },
    'hub-harvest': { level: 'evermere', entrance: ENTRANCES.evermere.south, vars: { 'ev-woke': 1, 'set-out': 1, [FLAGS.waking]: 1, [FLAGS.corin]: 1, [FLAGS.tides]: 1, [FLAGS.wenna]: 1 }, quests: { year: 'harvest', dilly: 'shell' }, progress: { level: 8 } },
    'hub-rest': { level: 'evermere', entrance: ENTRANCES.evermere.east, vars: { 'ev-woke': 1, 'set-out': 1, [FLAGS.waking]: 1, [FLAGS.corin]: 1, [FLAGS.tides]: 1, [FLAGS.wenna]: 1, [FLAGS.harvest]: 1, [FLAGS.tin]: 1, 'ev-east-open': 1, 'ev-knight-left': 1 }, quests: { year: 'rest', dilly: 'leaf' }, progress: { level: 10 } },
  },
};
