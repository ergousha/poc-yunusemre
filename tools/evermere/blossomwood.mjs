/**
 * The Blossomwood (`blossomwood`, 88 × 112): a spring wood under ice at 7.5 in the morning —
 * Chapter One of The Bells of Evermere, the Bell of Waking (docs/contracts/EVERMERE_CAMPAIGN.md
 * §2.6.3, §3). The camera looks north, so the wood climbs north in four terraces toward the shrine:
 *
 *   rows 0–30   the Shrine Hill (level 11): the shrine belfry of the Bell of Waking at the north end,
 *               the keeper's lodge, Rimehart's glade with its four old cherries (the boss arena: the
 *               stag charges into a trunk and stuns itself), the shrine gate sealed with ice at the
 *               top of the shrine steps — it opens to the wayside chimes rung in the order of the song
 *   rows 31–56  the Upper Wood (level 8): the old wood path from the root stair to the shrine steps,
 *               a pack of Hushguard, the mechanic check at the foot of the steps, the upper stream
 *               that feeds the falls (east)
 *   rows 57–74  the Wayside Chimes (level 4): the stream valley — the frozen falls (a cliff of five
 *               levels) and their pool in the east with the ice-sealed recess beside them, the brook
 *               and the root bridge in the west, the root stair up to the Upper Wood
 *   rows 75–78  the ravine: the frozen stream across the whole wood; the woodcutters' bridge is gone
 *   rows 79–112 the Woodcutters' Camp (levels 4 → 2): Corin's hut and his snare on the road, the
 *               entry from Evermere's west road at the south edge
 *
 * The region's verb is the **wayside chimes** (§3): striking one (`use`) rings it (`toll`) and thaws a
 * patch round it (`frost.patches`) that opens a way — Turn: the stream runs and a log lodges across
 * the ravine; Gold: the falls run and the ice breaks off the recess beside them; Wake: the drift on
 * the root bridge melts. The first pass always strikes them out of the song's order (the ravine's
 * chime, Turn, comes first on the road); the third chime brings the realization (the first three
 * notes of Mam's song — Wake, Turn, Gold) and the chimes struck in that order open the shrine gate.
 * Corin hums the tune by the chimes while the gate stays shut.
 *
 * Beats (§2.6.3): the crane down from snow-laden branches; the snare and the hammer ("I set it for a
 * bear. A small bear."); Corin joins for a bell's worth of bronze; the chimes; Corin's tall tale at the
 * frozen falls (the man in the storm with the fork — "Every word of it's true. Most of the words,
 * anyway." / "Nobody believes you, do they?" / "Not for seven years."); Rimehart (card *Rimehart | the
 * Stag of the Waking Wood*, framing B2 between two snow-capped cherries); the first toll (the shared
 * `toll-shot`, the card *The Bell of Waking | Wake, little blossom, the frost's letting go*): the stag
 * thaws, rises and walks away into the blossom ("It wasn't dead. It was waiting."); on the way down,
 * memory flash 1 over white and a rime crow flying north; the walk home through the blossom; a sprig
 * for Dilly (the item `blossom`). The shrine's keeper comes back after the thaw (a heal), and the
 * drift by Corin's woodpile melts off the thaw-only cache.
 *
 * Fights (foe levels 3–5 against Linnet and Corin; nothing respawns): seven packs on the way up and
 * Rimehart (≈ 560 XP from the packs at the foundation's defs: Linnet reaches level 5 before the stag).
 *
 * Owner: author-regions (EVERMERE_CAMPAIGN.md §4). Deterministic: randomness only through fbm2.
 */
import { createGrid, E_, W_ } from '../lib/levelgen.mjs';
import { fbm2 } from '../../src/engine/utils/math.js';
import {
  placer, legendFor, borderRing, house, tree, rock, belfry, monument, enemy, boss, chest, waystone, event, marker, exit, entrance, region,
  emitter, levelRaw, companion, startVars, tollShot, ENTRANCES, FLAGS,
} from './common.mjs';
import { dressRegion } from './regionDress.mjs';

/** @import { LevelBuild } from './common.mjs' */

const W = 88;
const D = 112;
/** The terraces' levels (one level = 0.5 u). */
const LV = { hill: 11, upper: 8, valley: 4, camp: 2, bed: 2, highBed: 7 };
/** Rows: the hill's south edge, the upper wood's south edge, the ravine. */
const ROW = { hill: 30, upper: 56, ravine0: 75, ravine1: 78 };
/** The shrine belfry and Rimehart's glade (the boss home; its arena relative to it). */
const SHRINE = [44, 6];
const GLADE = [44, 20];
const ARENA = { minX: -11, maxX: 11, minZ: -8, maxZ: 8 };
const GATE = /** @type {[number, number, number, number]} */ ([-2.5, 8, 2.5, 8]);
/**
 * The wayside chimes, in the order of the song (Wake, Turn, Gold — the first notes of the motif):
 * [word, object id, x, z, the patch's radius]. On the road the player meets Turn first.
 * @type {[string, string, number, number, number][]}
 */
const CHIMES = [
  ['wake', 'chime_wake', 25.5, 66.5, 6],
  ['turn', 'chime_turn', 43.5, 81.4, 6],
  ['gold', 'chime_gold', 70.6, 62.4, 7.5],
];
/** The falls: the lip's centre on the edge between the upper stream and the pool. */
const FALLS = [76, 57];

/** @returns {LevelBuild} */
export function build() {
  const g = createGrid({ width: W, depth: D, fill: 'y', level: LV.camp, zone: 'forest' });
  const P = placer(g);
  const noise = (i, j, seed, f = 0.19) => fbm2(i * f, j * f, { seed, octaves: 3 });

  // =============================================================================================
  // Terrain: four terraces climbing north; the ravine; the falls and the brook
  // =============================================================================================
  for (let j = 0; j < D; j++) {
    for (let i = 0; i < W; i++) {
      let lv;
      if (j <= ROW.hill) lv = LV.hill;
      else if (j <= ROW.upper) lv = LV.upper;
      else if (j < ROW.ravine0) lv = LV.valley;
      else if (j <= ROW.ravine1) lv = LV.valley; // (the ravine's water is cut below)
      else if (j <= 83) lv = LV.valley;
      else if (j <= 87) lv = 3;
      else lv = LV.camp;
      const n = noise(i, j, 401);
      const ch = n > 0.6 ? 'Y' : n < 0.36 ? 'm' : 'y';
      g.set(i, j, ch, lv);
    }
  }
  // the hill's wooded flanks (blocked: the game scatters the forest there) and its north wall
  g.rect(0, 0, W - 1, ROW.hill, (i, j) => {
    const left = 24 + Math.round(wobRow(j, 41, 1.5));
    const right = 63 + Math.round(wobRow(j, 42, 1.5));
    if (i < left || i > right || j < 3) g.set(i, j, 'T', LV.hill + (j < 3 ? 2 : 0));
  });
  // deep-wood patches on the upper terrace and the valley's west edge (never on the routes)
  for (const [cx, cz, rx, rz, seed] of /** @type {[number, number, number, number, number][]} */ ([
    [56, 47, 6, 4, 411], [64, 38, 5, 4, 412], [6, 40, 4, 6, 413], [33, 53, 4, 2.4, 414], [5, 70, 2.5, 4, 415], [16, 35.6, 4, 2.4, 417], [60, 44.4, 3.4, 2.8, 418],
  ])) g.blob(cx, cz, rx, rz, (i, j) => { if (!g.isLocked(i, j)) g.set(i, j, 'T', null); }, { seed, wobble: 0.22 });

  // the upper stream (east), its falls into the pool, the pool's channel down to the ravine
  g.rect(74, 31, 77, ROW.upper, (i, j) => g.set(i, j, 'w', LV.highBed, { lock: true }));
  g.rect(72, ROW.upper + 1, 80, 63, (i, j) => g.set(i, j, 'p', LV.bed, { lock: true }));
  g.rect(75, 64, 77, ROW.ravine0 - 1, (i, j) => g.set(i, j, 'w', LV.bed, { lock: true }));
  // the ravine: the frozen stream across the whole wood, a level of banks either side
  g.rect(0, ROW.ravine0, W - 1, ROW.ravine1, (i, j) => g.set(i, j, 'w', LV.bed, { lock: true }));
  // the brook (west): from a spring at the foot of the scarp down to the ravine
  g.rect(20, ROW.upper + 1, 21, ROW.ravine0 - 1, (i, j) => g.set(i, j, 'w', LV.bed, { lock: true }));
  // the recess beside the falls (behind the ice curtain): cut into the scarp, level with the pool's shore
  g.rect(66, 53, 70, ROW.upper, (i, j) => g.set(i, j, 'm', LV.valley, { lock: true }));
  // the strips east of the upper stream and of the pool and its channel: the wood's edge (blocked)
  g.rect(78, ROW.hill + 1, 85, ROW.ravine0 - 1, (i, j) => { if (!g.isLocked(i, j)) g.set(i, j, 'T', null); });
  // the falls stair west of the falls (sealed by an icefall until the thaw: the shortcut home)
  // (flight: four tiles rising north from the valley to the upper wood)
  g.flight('Falls stair', 62, 60, 'N', LV.valley, 4, 2);

  // the border: the forest ring, the road out at the south edge
  borderRing(g, 'T', { n: 2, gaps: [[41, 110, 46, 111]] });

  // =============================================================================================
  // Roads: the camp road, the valley paths, the root stair, the old wood path, the shrine way
  // =============================================================================================
  g.path_('Camp road', [[44, 111.9], [44, 97], [45, 88], [46, 80.4]], 3, '.');
  g.path_('Valley path', [[46, 73.6], [44, 69], [34, 66.5], [28.4, 66.4]], 3, '.');
  g.path_('Falls path', [[44, 69], [56, 65.5], [68.6, 63.4]], 3, '.');
  g.path_('Root path', [[17.6, 66.4], [12, 63.6], [9.5, 61.6]], 3, '.');
  g.flight('Root stair', 8, 60, 'N', LV.valley, 4, 3);
  g.path_('Old wood path', [[9.5, 55.9], [14, 50], [24, 45.4], [36, 40.6], [43.5, 35.6], [43.5, 34.2]], 3, '.');
  g.flight('Shrine steps', 42, 33, 'N', LV.upper, 3, 4);
  g.path_('Shrine way', [[44, 29], [44, 10.6]], 3, '.');
  // the shrine yard: flagstones round the belfry
  g.rect(37, 4, 51, 11, (i, j) => { if (!g.isLocked(i, j) && g.T(i, j) !== 'T') { g.set(i, j, 'q', null, { lock: true }); g.pathMask[g.I(i, j)] = 1; } });
  // the camp's trodden ground
  g.blob(48, 94, 7, 4.5, (i, j) => { if (!g.isLocked(i, j) && g.T(i, j) !== 'T') g.set(i, j, 'd', null); }, { seed: 421, wobble: 0.2 });

  // =============================================================================================
  // The shrine: the belfry, the keeper's lodge, lanterns, the gate and its seal
  // =============================================================================================
  belfry(P, 'belfry', SHRINE[0], SHRINE[1], 'shrine', { height: 9 });
  house(P, 'keepers_lodge', 'The Keeper\'s Lodge', 57, 8.25, { width: 4.5, depth: 3.5, wall: 'timber_frame', roof: 'roof_red', icicles: true, shutters: true, chimney: true }, {
    text: ['The lodge is shut. Frost has grown over the latch like a second lock.'],
    unless: FLAGS.waking,
  });
  house(P, 'keepers_lodge_open', 'The Keeper\'s Lodge', 57, 8.25, { width: 4.5, depth: 3.5, wall: 'timber_frame', roof: 'roof_red', shutters: true, chimney: true, doorHood: true }, {
    text: ['Inside, a kettle is already on. Mother Yarrow did not waste a minute.'],
    when: FLAGS.waking,
  });
  monument(P, 'bw_lantern_w', 39.4, 10.4, 'lantern');
  monument(P, 'bw_lantern_e', 48.6, 10.4, 'lantern');
  // the gate at the top of the shrine steps: two old statues, and between them a seal of ice
  monument(P, 'gate_statue_w', 40.4, 30.6, 'statue');
  monument(P, 'gate_statue_e', 47.6, 30.6, 'statue');
  // (touching, never overlapping: no gap a body passes)
  for (const [k, x] of [[1, 42.04], [2, 44], [3, 45.96]]) rock(P, x, 30.4, 1, 'ice', { id: `gate_ice_${k}`, unless: 'bw-gate-open' });

  // =============================================================================================
  // Water's crossings: the log (Turn), the root bridge (Wake); the drifts and the ice they replace
  // =============================================================================================
  P.add('bridge', { id: 'log_bridge', x0: 46, z0: 79.5, x1: 46, z1: 74.5, deckY: LV.valley * 0.5, opts: { width: 1.6, arch: 0 }, when: 'bw-chime-turn' });
  P.BRIDGES.push({ o: P.objects[P.objects.length - 1], pier: false, name: 'the log' });
  P.add('bridge', { id: 'root_bridge', x0: 18.5, z0: 66.4, x1: 23.5, z1: 66.4, deckY: LV.valley * 0.5, opts: { width: 2.2, arch: 0.25 }, when: 'bw-chime-wake' });
  P.BRIDGES.push({ o: P.objects[P.objects.length - 1], pier: false, name: 'the root bridge' });
  // the drift over the brook where the root bridge is (it melts with Wake's patch)
  for (const [k, z, s] of [[1, 65.15, 1.3], [2, 67.6, 1.2]]) rock(P, 20.6, z, s, 'snow', { id: `root_drift_${k}`, unless: 'bw-chime-wake' });
  // the falls: a waterfall frozen by `frost.falls` until Gold's patch (or the toll) reaches it
  P.waterfall('falls', FALLS[0], FALLS[1], 3, 'S', { mist: { count: 18, alpha: 0.07 } });
  // the ice curtain over the recess beside the falls (gone with Gold's patch)
  for (const [k, x] of [[1, 67], [2, 68.6], [3, 70.1]]) rock(P, x, 57.4, 0.9, 'ice', { id: `falls_ice_${k}`, unless: 'bw-chime-gold' });
  // the icefall on the falls stair (gone with the toll: the shortcut home)
  for (const [k, z] of [[1, 59.6], [2, 57.6]]) rock(P, 63, z, 1, 'ice', { id: `stair_ice_${k}`, unless: FLAGS.waking });

  // the wayside chimes
  for (const [, id, x, z] of CHIMES) monument(P, id, x, z, 'chime');

  // =============================================================================================
  // The camp: Corin's hut, his fire, his woodpile; the snare on the road
  // =============================================================================================
  house(P, 'corins_hut', 'Corin\'s Hut', 53.5, 92.75, { width: 4.5, depth: 3.5, wall: 'log_wall', roof: 'roof_thatch', woodpile: true, icicles: true, chimney: true, shutters: false }, {
    text: ['A hut of split logs. Snares hang from every peg — and one rabbit, frozen in mid-escape.'],
  });
  P.fire(47.6, 91.4, { seat: true, id: 'camp_fire' });
  P.crates(57.8, 96.8, 2, 0.2, 0.8);
  P.barrel(49.6, 95.8);
  P.barrel(55.2, 98.6, { lying: true, rotation: 0.6 });
  P.sign(41.2, 104.6, ['↑ {The Shrine of Waking}', '↓ {Evermere}'], { rotation: 0.15, boards: 2 });
  P.sign(48.6, 81.6, ['The bridge went in the first winter. Mind the edge.', '— C. A.'], { rotation: -0.1, boards: 1 });
  house(P, 'woodshed', 'The Woodshed', 60.5, 92.25, { width: 3.4, depth: 2.6, wall: 'wood_planks', roof: 'roof_thatch', icicles: true, chimney: false, shutters: false }, {
    text: ['Cut logs, stacked to the rafters. Seven winters of firewood, and still the cold comes in.'],
  });
  // the thaw-only cache: under a drift by the woodpile until the toll melts it
  rock(P, 60.6, 99.2, 1.1, 'snow', { id: 'cache_drift', unless: FLAGS.waking });
  // the upper wood: the charcoal burner's hut on the old wood path, his barrels
  house(P, 'burners_hut', 'The Charcoal Burner\'s Hut', 30, 38.6, { width: 4.5, depth: 3.5, wall: 'log_wall', roof: 'roof_slate', woodpile: true, icicles: true, chimney: true }, {
    text: ['The charcoal burner\'s hut. His last fire is still laid in the hearth, seven years unlit.'],
  });
  P.barrel(26.4, 39.6);
  P.barrel(26.9, 38.3, { lying: true, rotation: 1.2 });

  // =============================================================================================
  // Trees: cherries in blossom-to-be (the hero), birches, oaks, pines; Rimehart's four old cherries
  // =============================================================================================
  // the glade's four old cherries, the stag's bait-and-punish trunks (its charge into one stuns it;
  // the guardians' layout): 5.5–6 u from its home, ≥ 2 u inside the arena, two either side of the way
  // in from the gate and two abreast of the stag — the 6 u north of it open (the release walks north)
  for (const [x, z, h] of [[38.6, 18.2, 6.6], [49.4, 18.2, 6.8], [39.2, 22.8, 6.4], [48.8, 22.8, 6.6]]) tree(P, 'blossom', x, z, h);
  /** @type {[string, number, number, number][]} */
  const trees = [
    // the hill round the glade and the yard
    ['blossom', 29.5, 8.5, 5.4], ['blossom', 30.5, 19, 5.8], ['blossom', 60.4, 17.4, 5.6], ['pine', 27.4, 27.2, 5.2], ['blossom', 60.4, 27.4, 5],
    ['birch', 32.4, 4.6, 5.6], ['blossom', 62, 5.6, 5],
    // the upper wood
    ['blossom', 18.6, 41.6, 5.2], ['birch', 28.6, 50.6, 5.6], ['blossom', 38.4, 47.4, 5], ['oak', 47.6, 51.4, 5.4], ['blossom', 52.6, 41.4, 5.4],
    ['pine', 12.6, 34.8, 5.8], ['blossom', 31.4, 34.4, 5], ['birch', 58.2, 33.6, 5.4], ['blossom', 66.6, 46.4, 5.2], ['oak', 20.4, 53.6, 5],
    // the valley
    // (north of the paths or beside them: a crown south of a chime or a path hides it from the camera)
    ['blossom', 33.6, 61.2, 5.4], ['blossom', 52.4, 60.6, 5.2], ['birch', 60.8, 70.6, 5.6], ['blossom', 38.6, 72.8, 4.8], ['oak', 28.6, 60.4, 5.2],
    ['birch', 6.4, 59.6, 5.4], ['blossom', 65.4, 60.8, 5],
    // the camp and the south bank
    ['blossom', 39.4, 99.6, 5.6], ['blossom', 31.2, 104.4, 5.2], ['birch', 34.4, 92.4, 5.6], ['oak', 62.4, 88.6, 5.6], ['blossom', 30.6, 84.6, 5],
    ['pine', 24.4, 100.6, 5.8], ['blossom', 57.6, 83.4, 5], ['birch', 66.4, 96.2, 5.4], ['blossom', 33.2, 83.6, 4.8], ['pine', 70.6, 104.4, 5.8],
  ];
  for (const [kind, x, z, h] of trees) tree(P, kind, x, z, h);
  // stones: cairns along the old wood path, boulders in the valley
  monument(P, 'bw_cairn_1', 16.4, 46.4, 'cairn');
  monument(P, 'bw_cairn_2', 47.4, 37.6, 'cairn');
  for (const [x, z, s] of [[24.6, 76.2, 1], [57.6, 68.8, 0.9], [36.4, 58.4, 1.1], [30.4, 89.4, 0.8], [63.4, 80.6, 1], [10.6, 48.4, 0.9]]) rock(P, x, z, s);
  for (const [x, z, s] of [[49.6, 58.2, 1], [14.6, 58.4, 0.9], [39.4, 86.4, 0.8], [26.6, 47.8, 0.8], [58.6, 30.2, 0.9]]) rock(P, x, z, s, 'snow', { unless: FLAGS.waking });

  // =============================================================================================
  // Atmosphere: diamond dust and ground mist while frozen; petals and birds after the toll
  // =============================================================================================
  const dust = { color: '#eaf2ff', colorEnd: '#b6c8ec', hdr: 1.05 };
  emitter(P, 'dust', 44, 66, [36, 4, 14], 34, 1.6, { id: 'bw_dust_valley', unless: FLAGS.waking, params: dust });
  emitter(P, 'dust', 44, 20, [22, 5, 16], 26, 2, { id: 'bw_dust_glade', unless: FLAGS.waking, params: dust });
  // (low ground mist: thin, in the hollows — the falls' own spray is the thaw's)
  emitter(P, 'mist', 40, 71, [30, 0.8, 6], 14, 0.2, { id: 'bw_mist_valley', unless: FLAGS.waking, params: { alpha: 0.14, sizeEnd: 2.6 } });
  emitter(P, 'mist', 70, 61, [6, 0.8, 3], 6, 0.2, { id: 'bw_mist_falls', unless: 'bw-chime-gold', params: { alpha: 0.12, sizeEnd: 2.4 } });
  emitter(P, 'petals', 44, 20, [24, 4, 18], 40, 2.4, { id: 'bw_petals_glade', when: FLAGS.waking });
  emitter(P, 'petals', 44, 66, [40, 4, 16], 44, 2.2, { id: 'bw_petals_valley', when: FLAGS.waking });
  emitter(P, 'petals', 46, 96, [24, 4, 14], 30, 2.2, { id: 'bw_petals_camp', when: FLAGS.waking });
  P.critters('bw_birds_valley', 'bird', 40, 64, 5, 4, { when: FLAGS.waking });
  P.critters('bw_birds_camp', 'bird', 42, 90, 4, 3, { when: FLAGS.waking });

  // =============================================================================================
  // People: Corin by his hut; the shrine's keeper back after the toll
  // =============================================================================================
  companion(P, 'corin', 51.6, 97.6, { joined: false, facing: 'left' });
  P.npc('yarrow', 'Mother Yarrow', 'elder', 55, 12.6, '#d98ab4', [], {
    facing: 'down', wander: 0.6, behaviour: 'wander', title: 'Keeper of the Shrine', when: FLAGS.waking,
    spec: { female: true, hair: 'hairWhite', hairStyle: 'bun', outfit: { top: '#d2452c', bottom: '#f2ece0', accent: 'gold', style: 'robe', shirt: 'cream' } },
    talk: [
      'cycle bw-yarrow',
      '  * Mother Yarrow: Seven years I sat in Evermere with my hands in my lap, listening for that bell. And then — there it was. Clear as morning.',
      '    Mother Yarrow: Sit a moment. You\'ve brought the spring up a hill; you can rest your legs.',
      '    heal',
      '  * Mother Yarrow: The stag? It goes up into the high wood every spring and comes down every autumn. Seven years it stood still. Now it\'s late, and it knows it.',
      '    heal',
      '  * Mother Yarrow: Your grandfather tuned the wayside chimes, you know. Wake, Turn, Gold. He said a wood should learn the song before the children did.',
      '    heal',
    ],
  });

  // =============================================================================================
  // Combat: seven packs on the way up, the mechanic check at the steps, Rimehart in the glade
  // =============================================================================================
  enemy(P, 'bw_wolves_camp', 'frostwolf', 3, 3, 33.6, 86.4, 2.4, { unless: FLAGS.waking });
  enemy(P, 'bw_guards_ravine', 'hushguard', 2, 3, 54.4, 82.6, 2, { unless: FLAGS.waking });
  enemy(P, 'bw_wolves_valley', 'frostwolf', 4, 4, 36.6, 63.4, 2.6, { unless: FLAGS.waking });
  enemy(P, 'bw_crows_falls', 'rimecrow', 3, 4, 63.6, 66.4, 2.4, { unless: FLAGS.waking });
  enemy(P, 'bw_guards_roots', 'hushguard', 2, 4, 11.6, 66.8, 2, { unless: FLAGS.waking });
  enemy(P, 'bw_wolves_roots', 'frostwolf', 2, 4, 14.6, 61.4, 1.8, { unless: FLAGS.waking });
  enemy(P, 'bw_guards_wood', 'hushguard', 3, 5, 21.6, 46.6, 2.4, { unless: FLAGS.waking });
  enemy(P, 'bw_check_guards', 'hushguard', 2, 5, 38.4, 41.6, 2, { unless: FLAGS.waking });
  enemy(P, 'bw_check_crows', 'rimecrow', 2, 5, 47.6, 43.6, 2, { unless: FLAGS.waking });
  boss(P, 'rimehart', 'rimehart', 5, GLADE[0], GLADE[1], ARENA, GATE, { name: 'Rimehart', when: 'bw-stag-wakes' });
  waystone(P, 'bw_ws_valley', 'Valley Waystone', 52.6, 70.4);
  waystone(P, 'bw_ws_shrine', 'Shrine Waystone', 53.4, 37.6);
  // three chests and the thaw-only cache (the upgrade behind the falls' ice)
  chest(P, 'bw_chest_falls', 68.4, 54.8, { gold: 60, potions: 1, upgrade: 'maxHp' });
  chest(P, 'bw_chest_roots', 5.6, 64.4, { rot: E_, gold: 45, potions: 1 });
  chest(P, 'bw_chest_shrine', 31.6, 11.6, { rot: E_, gold: 80, potions: 1 });
  chest(P, 'bw_cache', 60.6, 99.2, { rot: W_, gold: 110, potions: 2, when: FLAGS.waking });

  // =============================================================================================
  // Story: marks, events, the exit and the entrances, the regions
  // =============================================================================================
  // the arrival: the cherry by the road (the crane down its branches), where Linnet halts
  marker(P, 'bw-entry', 44, 108.4, 'up');
  marker(P, 'bw-crown', 40.4, 100.8, 'down');
  marker(P, 'bw-halt', 44, 102.6, 'up');
  marker(P, 'bw-wood', 44, 70, 'down');
  // (every conversation: the speakers abreast, ≥ 3.4 u apart, half-turned toward a look point 3 u
  // south of them — their singles from the front, nobody on the camera's axis: `row`)
  // the snare: Linnet caught on the road, Corin out from behind his crates, abreast of her
  row(P, 'bw-snare', 44, 99.6, ['linnet', 'corin']);
  // the chimes, the rows where the two stand when one is struck, and what each opens
  row(P, 'bw-wake', 27.3, 68.3, ['linnet', 'corin']);
  row(P, 'bw-turn', 45.3, 83.2, ['linnet', 'corin']);
  row(P, 'bw-gold', 65.4, 64.2, ['corin', 'linnet']);
  marker(P, 'bw-log', 46, 77, 'down');
  marker(P, 'bw-falls', FALLS[0], FALLS[1] + 1.5, 'down');
  marker(P, 'bw-recess', 68.4, 56, 'down');
  marker(P, 'bw-roots', 21, 66.4, 'down');
  marker(P, 'bw-gate', 44, 30.4, 'down');
  // the tall tale: the two abreast on the pool's shore, the frozen falls behind them
  row(P, 'bw-tale', 62.6, 65, ['linnet', 'corin']);
  // the glade: its centre (B2), the card's look 4 u east of the stag (from the south-south-west: the
  // stag in the frame's left third, clear of its cherries, beside the text), the two halted at its mouth
  marker(P, 'bw-glade', GLADE[0], GLADE[1], 'down');
  marker(P, 'bw-stag-card', GLADE[0] + 4, GLADE[1], 'down');
  row(P, 'bw-mouth', 42.3, 27.4, ['linnet', 'corin']);
  // the stag down: the two south of the arena (the shell, wherever it fell, north of them)
  marker(P, 'bw-down-linnet', 42.6, 31.2, 'up');
  marker(P, 'bw-down-corin', 45.4, 31.2, 'up');
  // the toll: where Linnet strikes, the landmark the front rolls toward (the ravine and the log, 74 u
  // south of the belfry: the 18 s front crosses its shot top to bottom after the stag's — ev04 in the
  // author's notes), the card's look (the steps, thawed: the belfry above the frame)
  marker(P, 'bw-ring', 44, 9.8, 'up');
  marker(P, 'toll-landmark', 44, 80, 'up');
  marker(P, 'bw-card', 44, 34.4, 'down');
  // the memory at the foot of the steps going down; the crow on the shrine's roof
  row(P, 'bw-steps', 42.3, 35.4, ['linnet', 'corin']);
  marker(P, 'bw-crow', SHRINE[0], SHRINE[1] - 0.5, 'down');

  event(P, 'bw_arrival', [0, 0, 1, 1], { on: 'arrive', once: true, if: 'not bw-arrived', run: ['call bw-arrival'] });
  // (the snare: a band across the level's whole width, so nobody walks round Corin — the arrival halts
  // at bw-halt, south of it; the scene teleports Linnet to her marks)
  event(P, 'bw_snare', [0, 98.6, 88, 100.6], { on: 'enter', once: true, if: `not ${FLAGS.corin}`, run: ['call bw-snare'] });
  for (const [word, id, x, z] of CHIMES) {
    event(P, `bw_${id}`, [x - 1.4, z - 1.4, x + 1.4, z + 1.6], { on: 'use', label: 'Strike', run: [`call bw-chime-${word}`] });
    // (Corin hums the song by the chimes while the gate stays shut)
    event(P, `bw_hum_${word}`, [x - 5, z - 4, x + 5, z + 4], { on: 'enter', background: true, if: `bw-song-heard and not bw-gate-open and party:corin`, run: ['call bw-hum'] });
  }
  event(P, 'bw_tale', [58, 60.5, 68, 69], { on: 'enter', once: true, if: 'party:corin', run: ['call bw-tale'] });
  event(P, 'bw_glade', [41, 26.6, 47, 29.4], { on: 'enter', once: true, if: 'bw-gate-open and not bw-stag-wakes', run: ['call bw-stag'] });
  event(P, 'bw_stag_down', [0, 1, 1, 2], { on: 'cleared', group: 'rimehart', once: true, run: ['call bw-stag-down'] });
  event(P, 'bw_toll', [41.6, 8.8, 46.4, 11], { on: 'use', label: 'Ring', if: `bw-stag-down and not ${FLAGS.waking}`, run: ['call bw-toll'] });
  event(P, 'bw_memory', [41, 31.4, 47, 33.4], { on: 'enter', once: true, if: FLAGS.waking, run: ['call bw-memory'] });
  event(P, 'bw_spring_valley', [30, 60, 60, 74], { on: 'enter', once: true, background: true, if: `${FLAGS.waking} and party:corin`, run: ['call bw-spring-valley'] });
  event(P, 'bw_cache_hint', [40, 86, 64, 100], { on: 'enter', once: true, background: true, if: `${FLAGS.waking} and party:corin`, run: ['call bw-cache-hint'] });

  exit(P, 'exit_south', [41, 110.6, 47, D], 'evermere', ENTRANCES.evermere.west);
  entrance(P, 'entry', ENTRANCES.region, 44, 108.4, 'up');
  // (a start preset's arrival: the foot of the shrine steps)
  entrance(P, 'bw_shrine', 'bw-shrine', 47.4, 36.4, 'up');

  // the dressing (the review's D14): composed clusters on the ground that reads empty — after every
  // hand-placed object, off every path, mark, prompt and fight ground; nothing knee-high south of a walk
  // line (EV-06)
  const legend = legendFor('spring');
  const groundOf = (legend) => new Set(Object.entries(legend).filter(([, d]) => d.walkable && !d.stairs && !d.water && !/path|cobble|tiles|plank|slate|flag|deck|ice/.test(d.top ?? '')).map(([k]) => k));
  const dressing = dressRegion(g, P, {
    seed: 7101, ground: groundOf(legend), walkable: (i, j) => !!legend[g.T(i, j)]?.walkable,
    // the woods: stones; by the camp's and the valley's roads, a woodcutter's barrel or crate stack
    kindsAt: (x, z, d) => (z > 84 && d <= 4 ? ['stones', 'stones', 'barrel', 'crates'] : ['stones']),
  });

  region(P, 'region_shrine', 'The Shrine of Waking', 'The Blossomwood', [0, 0, W, 11], 'Where the Bell of Waking hangs');
  region(P, 'region_glade', 'Rimehart\'s Glade', 'The Blossomwood', [0, 11, W, ROW.hill + 1]);
  region(P, 'region_upper', 'The Upper Wood', 'The Blossomwood', [0, ROW.hill + 1, W, ROW.upper + 1]);
  region(P, 'region_chimes', 'The Wayside Chimes', 'The Blossomwood', [0, ROW.upper + 1, W, ROW.ravine1 + 1], 'Three chimes, three notes');
  region(P, 'region_camp', 'The Woodcutters\' Camp', 'The Blossomwood', [0, ROW.ravine1 + 1, W, D]);

  const raw = levelRaw({
    name: 'The Blossomwood', subtitle: 'The Bell of Waking',
    description: 'Chapter One of The Bells of Evermere: a spring wood under ice in the morning — the woodcutters\' camp, the wayside chimes, the frozen falls, Rimehart\'s glade and the shrine of the Bell of Waking.',
    g, P, legend,
    water: { flow: [-0.35, 0.15], reflect: 0.18, neutral: 0.4, glint: 0.45 },
    environment: {
      timeOfDay: 7.5, clock: false, weather: 'frost', border: 'forest', outerScenery: true, godRays: true, dust: true, music: true,
      camera: { distance: 30, pitch: 34 }, highGround: null,
      titleCamera: { x: 44, z: 64, y: 3, driftX: 6, driftZ: 4, distance: 34 },
      godRayAreas: [{ minX: 30, maxX: 60, minZ: 58, maxZ: 74, y: 2.5, count: 3, seed: 23 }, { minX: 32, maxX: 56, minZ: 10, maxZ: 30, y: 6, count: 3, seed: 29 }],
      scenery: { southGap: 8 },
      season: 'spring',
      frost: {
        until: FLAGS.waking, cover: 1, at: [...SHRINE], falls: true,
        patches: CHIMES.map(([word, , x, z, r]) => ({ when: `bw-chime-${word}`, at: [x, z], r })),
      },
      states: [{ when: FLAGS.waking, time: 9, weather: 'clear' }],
      respawn: false,
      soundtrack: { explore: 'waking', battle: 'hushfight', boss: 'guardian' },
      cinematic: { streaks: 1.2, streakThreshold: 2.4 },
    },
    spawn: { x: 44, z: 108.4, facing: 'up' },
  });

  return { id: 'blossomwood', raw, g, storyFile: 'blossomwood.story', scripts: SCRIPTS, main: MAIN_PART, notes: [...NOTES, `blossomwood: dressing — ${dressing.before} → ${dressing.after} props per 100 walkable tiles (${dressing.added} added, ${dressing.walkable} walkable tiles)`] };
}

/** Signed smooth noise along one axis (a terrace's edge). */
function wobRow(t, seed, amp) {
  return (fbm2(t * 0.17, seed * 0.37, { seed, octaves: 3 }) - 0.5) * 2.4 * amp;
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
// The story (story/blossomwood.story). Lengths at reading pace (0.06 s a character + 0.6 s a line)
// are in each scene's comment; the budgets are the contract's §10. Staging: every conversation
// stands its speakers abreast on a `row` (≥ 3.4 u apart, half-turned toward the row's look point),
// each line on a single from the front (the west speaker from yaw 8, the east one from yaw 352), each
// single a cut and a push as long as its lines read (`say`).
// =============================================================================================

/** @param {number} v */
const r1 = (v) => Math.round(v * 10) / 10;
/** Everyone to their row marks: the walks together, then the waits. @param {string} scene @param {[string, string][]} who [id, its name in the row] */
const toRow = (scene, who) => [...who.map(([id, n]) => `walk ${id} ${scene}-${n} nowait`), ...who.map(([id]) => `wait ${id}`)];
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
/** The two of a row: the west speaker's single yaw and the east one's. */
const WEST = 8;
const EAST = 352;

/**
 * One chime's script: the first strike plays its scene (the two at the chime's row, the note, the
 * patch thawing, what it opened, Corin's word); later strikes only ring it. Either way the note
 * counts toward the song.
 * @param {string} word wake | turn | gold
 * @param {string[]} first the first strike's scene after the note (the shot on what opened, lines)
 * @param {boolean} linnetWest Linnet is the row's west end (Wake, Turn) or its east end (Gold)
 */
function chimeScript(word, first, linnetWest) {
  const id = `chime_${word}`;
  const scene = `bw-${word}`;
  return [
    `if bw-chime-${word}`,
    `  face player ${id}`,
    `  toll ${id} 0.7`,
    `  call bw-note-${word}`,
    '  stop',
    'cutscene',
    // the two at the chime's row (Corin hangs back), the chime close from the side away from them
    `walk player ${scene}-linnet nowait`,
    'if party:corin',
    `  walk corin ${scene}-corin nowait`,
    'wait player',
    `face player ${id}`,
    `shot on ${id} yaw ${linnetWest ? 300 : 60} pitch 12 dist 8 fov 28 lift 1.4`,
    `shot on ${id} yaw ${linnetWest ? 306 : 54} dist 7 3 nowait`,
    'wait 0.4',
    'sfx hammerHit',
    `toll ${id} 1`,
    `set bw-chime-${word}`,
    'var bw-chimes + 1',
    'wait 1.4',
    ...first,
    // (the song first, the note after it — its bark then follows the scene; a third strike that
    // completes the song, Gold after Wake and Turn, opens the gate instead)
    `if bw-chimes >= 3 and not bw-gate-open and not bw-song-heard${word === 'gold' ? ' and bw-song != 2' : ''}`,
    `  call bw-song-${word}`,
    `call bw-note-${word}`,
  ];
}

/**
 * The third chime rung out of the song's order (≈ 29 s read: five lines): the first notes of Mam's
 * song. At the chime struck last, the two on its row.
 * @param {string} word @param {boolean} linnetWest
 */
function songScript(word, linnetWest) {
  const scene = `bw-${word}`;
  const L = linnetWest ? WEST : EAST;
  const C = linnetWest ? EAST : WEST;
  const faces = faceRow(scene, ['player', 'corin']);
  return [
    'cutscene',
    'set bw-song-heard',
    ...faceRow(scene, ['player', 'corin']),
    ...say('corin', C, ['Corin: Three chimes rung, and the hill\'s still shut. Maybe it wants a fourth. Maybe it wants a fee.'], faces),
    ...say('player', L, [
      'player: It wants them in order. Those three notes — they\'re the start of Mam\'s song.',
      'player: Wake, little blossom… turn, little tide… gold, little field. Wake, turn, gold.',
    ], faces),
    ...say('corin', C, ['Corin: You\'re telling me somebody tuned a whole wood to a lullaby.'], faces),
    ...say('player', L, ['player: Somebody tuned these chimes. Bronze does what it was cast to do.'], faces),
    'quest bw-chimes stage order',
    'shot reset 0.8',
  ];
}

/**
 * The shared toll shot's lines up to the bell shot's push (the hammer, the strike, the toll, the
 * thaw leaving the belfry), with an 18 s front: the Blossomwood films the stag before its landmark
 * (author-lead's tollShot has no option for that yet: these are its lines to the crane).
 */
const TOLL_TO_BELL = (() => {
  const lines = tollShot({ seconds: 18 });
  const k = lines.findIndex((l) => l.startsWith('# the crane'));
  if (k < 0) throw new Error('blossomwood: the toll shot has no crane to stop before');
  return lines.slice(0, k);
})();

/** @type {Record<string, string[]>} */
const SCRIPTS = {
  // ---- the arrival (≈ 21 s read: 6 s of direction, two lines): opens on black, the crane down a cherry's
  // snow-laden branches to Linnet walking up the road ----
  'bw-arrival': [
    'cutscene',
    'set bw-arrived',
    'teleport player bw-entry up',
    '# on black: high in the crown of the cherry by the road, the branches heavy with snow; the walk and the crane start under the fade in',
    'shot on bw-crown yaw 350 pitch 6 dist 11 fov 24 lift 4.8',
    'walk player bw-halt nowait',
    'fade in 2',
    'shot on bw-crown yaw 20 pitch 20 dist 9 fov 32 lift 1.2 5 nowait',
    'wait 3.2',
    'wait player',
    '# her face as she looks up into the branches (from the west: the road clear between)',
    'face player bw-crown',
    ...say('player', 288, ['player: Buds. Every one of them shut tight under the ice, like a casting left too long in the mould.']),
    '# the wood beyond: the way north, high over the valley of the chimes',
    'shot on bw-wood yaw 0 pitch 40 dist 44 fov 38 lift 2',
    'shot on bw-wood yaw 0 pitch 36 dist 40 6 nowait',
    'player: Grandda said the Bell of Waking was tuned to open them. Let\'s see if he was right.',
    'shot reset 1',
    'quest bw-chimes start',
  ],

  // ---- the snare (≈ 44 s read: 7 s of direction, nine lines): the cord, Corin's rush, the hammer by
  // reflex; he joins for a bell's worth of bronze ----
  'bw-snare': [
    'cutscene',
    '# the cord snaps tight round her ankle: down she goes',
    'teleport player bw-snare-linnet up',
    'sfx iceCrack',
    'shake 0.25',
    'pose player kneel',
    'emote player !',
    'shot on player yaw 20 pitch 14 dist 8.5 fov 28 lift 0.6',
    'shot on player yaw 26 dist 7.5 2.4 nowait',
    'wait 1',
    '# Corin bursts out from behind his crates, crowing',
    'walk corin bw-snare-corin run nowait',
    'shot on corin yaw 320 pitch 14 dist 10 fov 30 lift 0.6',
    'bark corin Got you, you thieving—',
    'wait corin',
    '# the hammer by reflex: one swing, the flat of it',
    'face player corin',
    'pose player ready',
    'wait 0.3',
    'sfx hammerHit',
    'shake 0.4',
    'emote corin sweat',
    'pose corin kneel',
    'pose player none',
    ...faceRow('bw-snare', ['player', 'corin']),
    ...say('corin', EAST, ['Corin: Ow! I set it for a bear. A small bear.']),
    ...say('player', WEST, ['player: You set it on the road.']),
    'pose corin none',
    ...say('corin', EAST, [
      'Corin: Bears use roads. Everybody uses roads. That\'s what makes them roads.',
      'Corin: Corin Ashby — poacher, guide, last man in the Blossomwood. And that\'s a bell-founder\'s hammer, so you\'re the Halloway girl.',
    ], ['face corin bw-snare-look']),
    '# the two abreast, from the front',
    'shot on bw-snare-mid yaw 0 pitch 14 dist 11 fov 30 lift 0.6',
    ...faceRow('bw-snare', ['player', 'corin']),
    'shot on bw-snare-mid yaw 4 dist 10 4.8 nowait',
    'player: Linnet. I\'m going up to the shrine to ring the Bell of Waking.',
    ...say('corin', EAST, [
      'Corin: Up past the chimes, past the falls, past whatever\'s been living on that hill since the frost came. You\'ll want a guide.',
      'Corin: I\'ll take you. For a bell\'s worth of bronze.',
    ]),
    ...say('player', WEST, ['player: Do you know what a bell\'s worth of bronze weighs?']),
    ...say('corin', EAST, ['Corin: No. That\'s what makes it a good price.']),
    'party join corin as ranger',
    `set ${FLAGS.corin}`,
    'shot reset 1',
    'quest bw-chimes stage guide',
  ],

  // ---- the chimes: a first strike (≈ 9–12 s each: the note, the patch, what it opened, one line) ----
  'bw-chime-turn': chimeScript('turn', [
    '# the stream runs: a log comes down it and lodges across the ravine where the bridge was',
    'shot on bw-log yaw 70 pitch 22 dist 12 fov 32 lift 0.6',
    'shot on bw-log yaw 76 dist 11 4.5 nowait',
    'wait 1.4',
    'if party:corin',
    '  Corin: That log\'s been stuck upstream since the first winter. I\'d have charged you a toll to cross it.',
    'else',
    '  player: The stream heard it. Well. There\'s my bridge.',
  ], true),
  'bw-chime-gold': chimeScript('gold', [
    '# the falls burst free; the ice drops off the recess beside them',
    'shot on bw-falls yaw 350 pitch 20 dist 15 fov 34 lift 1.6',
    'shot on bw-falls yaw 346 dist 13 5 nowait',
    'sfx fallsBreak',
    'wait 0.8',
    'sfx iceBreak',
    'effect thaw bw-recess 0.8',
    'wait 1.2',
    'if party:corin',
    '  Corin: Seven years that water\'s been holding its breath. Hark at it go.',
    'else',
    '  player: There was a hollow behind the ice all along.',
  ], false),
  'bw-chime-wake': chimeScript('wake', [
    '# the drift on the brook slumps and runs away: the old root bridge underneath',
    'shot on bw-roots yaw 340 pitch 24 dist 12 fov 32 lift 0.6',
    'shot on bw-roots yaw 346 dist 10.5 5 nowait',
    'effect thaw bw-roots 0.9',
    'wait 1.6',
    'if party:corin',
    '  Corin: The root bridge. I\'d forgotten it was under there. So had the roots, I expect.',
    'else',
    '  player: A bridge under the drift. Roots, grown across on purpose.',
  ], true),
  'bw-song-wake': songScript('wake', true),
  'bw-song-turn': songScript('turn', true),
  'bw-song-gold': songScript('gold', false),

  // ---- the song: each note counts (Wake starts it, Turn follows Wake, Gold follows Turn) ----
  'bw-note-wake': ['var bw-song = 1', 'bark player Wake…'],
  'bw-note-turn': [
    'if bw-song = 1',
    '  var bw-song = 2',
    '  bark player …turn…',
    '  stop',
    'var bw-song = 0',
    'if bw-song-heard',
    '  emote player ...',
  ],
  'bw-note-gold': [
    'if bw-song = 2',
    '  var bw-song = 3',
    '  call bw-gate',
    '  stop',
    'var bw-song = 0',
    'if bw-song-heard',
    '  emote player ...',
  ],
  // the last note rung true (Gold: the two on Gold's row): the seal of ice on the shrine gate breaks (≈ 12 s)
  'bw-gate': [
    'cutscene',
    'wait 0.6',
    '# up on the hill, the gate between the old statues: its ice cracks and falls away',
    'shot on bw-gate yaw 0 pitch 22 dist 16 fov 32 lift 2',
    'shot on bw-gate yaw 6 dist 14 5 nowait',
    'wait 0.5',
    'sfx iceCrack',
    'wait 0.5',
    'set bw-gate-open',
    'sfx iceBreak',
    'effect thaw bw-gate 1.3',
    'shake 0.3',
    'wait 1.6',
    ...say('player', EAST, ['player: Wake, turn, gold. The gate heard it. Up the hill, then.'], ['face player bw-gold-look']),
    'shot reset 0.8',
    'quest bw-chimes stage gate',
  ],
  // Corin hums the tune near the chimes while the gate stays shut (a background bark)
  'bw-hum': [
    'emote corin note',
    'cycle bw-hum',
    '  * bark corin ♪ Wake, little blossom… ♪',
    '  * bark corin Wake first. Then turn. Then gold. Even I\'ve got it now.',
    '  * bark corin ♪ …turn, little tide… gold, little field… ♪',
  ],

  // ---- the tall tale at the frozen falls (≈ 41 s read: nine lines, a silence after the fork) ----
  'bw-tale': [
    'cutscene',
    ...toRow('bw-tale', [['player', 'linnet'], ['corin', 'corin']]).slice(0, 2),
    '# the falls frozen mid-pour, from the pool\'s shore (B1: the morning shafts through the spray of ice)',
    'shot on bw-falls yaw 340 pitch 24 dist 26 fov 26 lift 3',
    'shot on bw-falls yaw 344 pitch 22 dist 23 6 nowait',
    'wait player',
    'wait corin',
    ...faceRow('bw-tale', ['player', 'corin']),
    ...say('corin', EAST, ['Corin: See the falls? Froze the night the bells stopped. Mid-pour. I was standing about where you are.'], faceRow('bw-tale', ['player', 'corin'])),
    ...say('player', WEST, ['player: Poaching.'], faceRow('bw-tale', ['player', 'corin'])),
    ...say('corin', EAST, [
      'Corin: Observing. Black as a boot, that night, and a man came up the north road through the storm — tall, a long coat, striking something on his hand. A little fork. Ting. Ting.',
      'Corin: And the Hushguard came out of the snow behind him. Dozens. Following the note like hounds after a horn. North, the lot of them.',
    ], faceRow('bw-tale', ['player', 'corin'])),
    '# Linnet: the fork. She says nothing more (a silence, written: her grandfather\'s fork is gone from its hook)',
    ...say('player', WEST, ['player: …A fork.'], faceRow('bw-tale', ['player', 'corin']), { dist: 8, fov: 24 }),
    'wait 1.6',
    ...say('corin', EAST, ['Corin: Every word of it\'s true. Most of the words, anyway.'], faceRow('bw-tale', ['player', 'corin'])),
    ...say('player', WEST, ['player: Nobody believes you, do they?'], faceRow('bw-tale', ['player', 'corin'])),
    ...say('corin', EAST, ['Corin: Not for seven years.'], faceRow('bw-tale', ['player', 'corin'])),
    'shot reset 1',
  ],

  // ---- Rimehart (≈ 22 s read: the empty glade, the stag rising out of the frost, the card) ----
  'bw-stag': [
    'cutscene',
    ...toRow('bw-mouth', [['player', 'linnet'], ['corin', 'corin']]).slice(0, 2),
    '# B2: the glade between two snow-capped cherries at the gate, still and white',
    'shot on bw-glade yaw 20 pitch 10 dist 16 fov 30 lift 3.5',
    'shot on bw-glade yaw 22 dist 14.5 6 nowait',
    'wait player',
    'wait corin',
    '# the two from behind as they look into the empty glade',
    'shot on bw-mouth-mid yaw 0 pitch 12 dist 9 fov 30 lift 1.2',
    'face player up',
    'face corin up',
    'shot on bw-mouth-mid yaw 4 dist 8 4.4 nowait',
    'Corin: Never been up this far. The deer won\'t come past the steps.',
    '# the stag comes with the flag; its intro plays in the scene (the ambient step): the head rises out',
    '# of the frost at f40, the bellow at f84, the intro done at f150 — framed through the gate, between',
    '# its two cherries',
    'shot on rimehart yaw 0 pitch 10 dist 16 fov 30 lift 3.5',
    'set bw-stag-wakes',
    'shot on rimehart yaw 0 dist 14.5 3.2 nowait',
    'wait 1.4',
    'shake 0.35',
    'emote player !',
    'emote corin !',
    'wait 1.2',
    '# the card after the bellow, beside the stag (from the south-south-west: it stands in the left third)',
    'shot on bw-stag-card yaw 340 pitch 10 dist 16 fov 30 lift 3.5',
    'title Rimehart | the Stag of the Waking Wood',
    '# their singles from inside the glade, the stag\'s side (the arena\'s ice wall rose south of them: behind them now)',
    '# (from due north: the old cherry east of the way in keeps its crown off the lens)',
    'shot on corin yaw 184 pitch 12 dist 7 fov 22 lift 0.6',
    '# (a member is pinned on its mark — a zero-length walk directs it — and re-faced after every cut;',
    '# toward a place, so he faces the glade and the lens: a member\'s `face up` is the screen\'s up)',
    'walk corin bw-mouth-corin',
    'face corin bw-glade',
    'shot on corin yaw 182 dist 6.4 2 nowait',
    'Corin: …That\'s not a bear.',
    'shot on player yaw 190 pitch 12 dist 7 fov 22 lift 0.6',
    'shot on player yaw 192 dist 6.4 1.5 nowait',
    'player: No.',
    'shot reset 0.6',
  ],
  // the stag down: it kneels in a shell of frost, breathing (≈ 15 s read)
  'bw-stag-down': [
    'cutscene',
    'set bw-stag-down',
    '# the two walk to their marks south of the arena while the stag falls into its shell',
    'walk player bw-down-linnet nowait',
    'if party:corin',
    '  walk corin bw-down-corin nowait',
    'wait 1',
    'shot on rimehart yaw 0 pitch 16 dist 13 fov 30 lift 2',
    'shot on rimehart yaw 4 dist 11.5 4 nowait',
    'wait player',
    'if party:corin',
    '  wait corin',
    '  face corin rimehart',
    'face player rimehart',
    '# their singles from the south-west and the south-east: the shell behind them',
    'if party:corin',
    '  shot on corin yaw 30 pitch 12 dist 8 fov 26 lift 0.6',
    '  shot on corin yaw 33 dist 7 2.6 nowait',
    '  Corin: Is it… dead?',
    'shot on player yaw 330 pitch 13 dist 9 fov 26 lift 0.6',
    'face player rimehart',
    'shot on player yaw 327 dist 7.8 7.2 nowait',
    'player: It\'s breathing. Frost, but breathing. It isn\'t the stag that\'s wrong — it\'s the cold in it.',
    'if party:corin',
    '  shot on corin yaw 30 pitch 12 dist 8 fov 26 lift 0.6',
    '  face corin player',
    '  shot on corin yaw 33 dist 7 4.4 nowait',
    '  Corin: Then ring your bell, bell-founder, and let\'s see what it does.',
    'shot reset 0.8',
    'quest bw-chimes done',
  ],

  // ---- the first toll (≈ 18 s to control: the toll shot, line 5 on the stag walking away, the card
  // over the front rolling down the steps, the light warming) ----
  'bw-toll': [
    'cutscene',
    'teleport player bw-ring up',
    '# (Corin parked south-east of the ring point: out of the hammer\'s close-up from the east)',
    'if party:corin',
    '  teleport corin 45.5 13.3 up',
    '  walk corin 45.5 13.3',
    '# (the flag first: the release waits for the thaw, and the front stages what it brings and takes —',
    '# the drifts, the dust and mist, the petals, the birds, the keeper, the stag\'s shell)',
    `set ${FLAGS.waking}`,
    '# the shared toll shot to the bell, the front leaving it (18 s across the wood: slower than the',
    '# default, so the landmark comes after the stag with the front still in its frame)',
    ...TOLL_TO_BELL,
    '# the front through the glade: the stag cracks its shell, stands, shakes off the frost and walks north',
    'shot on rimehart yaw 0 pitch 14 dist 15 fov 30 lift 2.5',
    'shot on rimehart yaw 0 dist 13.5 5 nowait',
    'wait 1.2',
    'player: It wasn\'t dead. It was waiting.',
    'wait 1.6',
    '# the landmark: the front rolls down the ravine toward the lens',
    'shot on toll-landmark yaw 0 pitch 28 dist 24 fov 34 lift 0',
    'shot on toll-landmark dist 22 3.4 nowait',
    'wait 3.4',
    '# the card over the steps (the belfry above the frame), thawed; the hour glides to the spring morning over the front\'s run',
    'shot on bw-card yaw 0 pitch 34 dist 30 fov 34 lift 0',
    'title The Bell of Waking | Wake, little blossom, the frost\'s letting go',
    'shot reset 1',
    'quest year stage tides',
  ],

  // ---- memory flash 1, at the foot of the shrine steps going down (≈ 22 s read: petals, the voice over
  // white, Corin, "Someone was singing", the crow north) ----
  'bw-memory': [
    'cutscene',
    ...toRow('bw-steps', [['player', 'linnet'], ['corin', 'corin']]).slice(0, 2),
    'shot on bw-steps-mid yaw 0 pitch 16 dist 12 fov 30 lift 0.8',
    'effect petals bw-steps-mid 0.7',
    'shot on bw-steps-mid yaw 4 dist 10.5 6 nowait',
    'wait player',
    'wait corin',
    ...faceRow('bw-steps', ['player', 'corin']),
    ...say('player', WEST, ['player: Dilly\'s going to want one of these.'], faceRow('bw-steps', ['player', 'corin'])),
    '# the memory: the shared white veil and chime, a woman\'s voice',
    'call memory-in',
    'Elin: Sing her the end of it, Da.',
    'call memory-out',
    'wait 0.6',
    ...say('corin', EAST, ['Corin: You all right?'], ['face corin player']),
    ...say('player', WEST, ['player: …Someone was singing.'], faceRow('bw-steps', ['player'])),
    '# a rime crow on the shrine\'s roof lifts and flies north',
    'shot on bw-crow yaw 0 pitch 20 dist 24 fov 32 lift 5',
    'wait 0.4',
    'sfx crowCaw',
    'effect crows bw-crow 0.4',
    'wait 2',
    'shot reset 1',
    'give blossom',
  ],
  // the walk home (background barks)
  'bw-spring-valley': [
    'bark corin Listen to that. Running water. I\'d forgotten it had a voice.',
    'wait 4',
    'bark corin Petals in my hair. Seven years of snow and now petals. I\'ll never get them out.',
  ],
  'bw-cache-hint': [
    'emote corin idea',
    'bark corin My drift\'s gone — by the woodpile. I buried a little something under it, seven winters back.',
  ],
};

/** story/main.json's part of the Blossomwood: its quest, Dilly's souvenir, the start presets. */
const MAIN_PART = {
  items: {
    blossom: { name: 'Cherry Blossom', text: 'A sprig of the Blossomwood\'s first blossom in seven years. Dilly has never seen one.', key: true },
  },
  quests: {
    'bw-chimes': {
      title: 'The Wayside Chimes',
      text: 'The road to the Shrine of Waking climbs through the Blossomwood, where three wayside chimes stand frozen in the snow.',
      stages: [
        { id: 'guide', text: 'Corin Ashby knows the wood. The chimes come first, he says — the shrine gate has not opened since the frost.' },
        { id: 'order', text: 'The three chimes ring the first notes of Mam\'s song. Strike them in its order: Wake, Turn, Gold.' },
        { id: 'gate', text: 'The shrine gate is open. Something waits in the glade beneath the Bell of Waking.' },
      ],
    },
  },
  starts: {
    waking: { level: 'blossomwood', entrance: ENTRANCES.region, vars: startVars('waking'), quests: { year: 'waking' }, progress: { level: 3 } },
    'waking-chimes': {
      level: 'blossomwood', entrance: ENTRANCES.region, vars: startVars('waking', { [FLAGS.corin]: 1, 'bw-arrived': 1 }),
      quests: { year: 'waking', 'bw-chimes': 'guide' },
      progress: { level: 4 },
    },
    'waking-stag': {
      level: 'blossomwood', entrance: 'bw-shrine',
      vars: startVars('waking', { [FLAGS.corin]: 1, 'bw-arrived': 1, 'bw-chime-wake': 1, 'bw-chime-turn': 1, 'bw-chime-gold': 1, 'bw-chimes': 3, 'bw-song': 3, 'bw-song-heard': 1, 'bw-gate-open': 1 }),
      quests: { year: 'waking', 'bw-chimes': 'gate' },
      progress: { level: 5 },
    },
  },
};

const NOTES = [
  'blossomwood: second round — re-frame B2 / the card on the real stag (guardians), the toll landmark on the real thaw front, the log and the root bridge on the real bridge art',
  'blossomwood: the stag must have introOnSpawn (it comes with bw-stag-wakes) and release on the thaw front (guardians brief)',
];
