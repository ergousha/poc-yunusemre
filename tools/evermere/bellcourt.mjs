/**
 * The Bell Court (`bell-court`, 56 × 56): the top of Rimeholt at night (22.5) — the finale. The
 * Hushed King under the black Hush Bell, the Bell of Rest in its ice-bound tower on the dais behind
 * it; the crown breaks, Tin falls empty, Osmund kneels; together they ring the Bell of Rest and the
 * night glides into dawn (6.7) while the aurora fades and the court's ice sublimates; white, then
 * Evermere in spring.
 *
 *   j 50–55  the south landing (L4): the way up from Rimeholt's great doors, the Court Waystone
 *   j 46–49  the court stair (L4 → 8)
 *   j 43–45  the forecourt (L8): where the party halts before the King
 *   j 18–43  the court: an ellipse 29 × 25 u (L8) — cobbles, an inlaid ring of slate, the ice seal
 *            at its heart, six braziers on its rim (the warmth against the toll), drifts at the edge
 *   j 14–17  the notch under the Hush Bell's ice arch, over the court's north edge (L8)
 *   j  4–15  the dais (L12): the Bell of Rest's tower, bound in ice; two flights up, either side of
 *            the arch
 *
 * The court's south (the camera's side) and its south-east fall away to the valley: the dawn
 * (6.7 h, the sun low in the south-east) rakes across the floor; the ice walls stand high in the
 * west and north (the aurora's side), lower in the north-east.
 *
 * Braziers (the king package's toll, agreed through the orchestrator): six pairs on one spot —
 * `bc_brazier_<n>` warm, `unless: bc-brazier-<n>-out`; `bc_brazier_<n>_out` dark, `when:
 * bc-brazier-<n>-out`. The King's toll puts one out a toll in his second phase and all of them in
 * his third by setting the lit one's `unless` flag; Linnet relights them with a background `use`
 * event (`clear`). Entering his third phase he sets `bc-crown-phase`: Tin's scene. Two cold fires
 * flank the notch: the cyan underlight on the King (no warmth), gone with the crown. Lamp
 * descriptors: 6 warm + 2 cold + the Bell of Rest's lantern.
 *
 * Owner: author-finale (EVERMERE_CAMPAIGN.md §4). Art pending (second round): the `citadel` and
 * `hush` belfries' footprints, the King's sheet (his kneel and release), the ice crags.
 */
import { createGrid } from '../lib/levelgen.mjs';
import { fbm2 } from '../../src/engine/utils/math.js';
import {
  placer, legendFor, crag, rock, belfry, monument, boss, waystone, event, marker, exit, entrance, emitter, bands, levelRaw, companion,
  castVillager, startVars, ENTRANCES, FLAGS, COMPANIONS,
} from './common.mjs';

/** @import { LevelBuild } from './common.mjs' */

const W = 56;
const D = 56;
const CX = 28;
/** The court's ellipse: centre, half-axes. */
const COURT = { x: CX, z: 30.5, rx: 14.5, rz: 12.5 };
const L = { LANDING: 4, COURT: 8, DAIS: 12 };
/** The Bell of Rest (the citadel belfry on the dais) and the Hush Bell (its arch over the court's north edge). */
const REST = /** @type {[number, number]} */ ([CX, 7.4]);
const HUSH = /** @type {[number, number]} */ ([CX, 15.4]);
/** The Hushed King's home (under the bell) and his arena relative to it (COMBAT.md §14). */
const KING = /** @type {[number, number]} */ ([CX, 21.6]);
/** The six braziers on the court's rim (angles from +x, toward the south positive). */
const BRAZIERS = /** @type {[number, number][]} */ ([210, 330, 165, 15, 125, 55].map((deg) => {
  const t = (deg * Math.PI) / 180;
  return [Math.round((COURT.x + 0.84 * COURT.rx * Math.cos(t)) * 10) / 10, Math.round((COURT.z + 0.84 * COURT.rz * Math.sin(t)) * 10) / 10];
}));

/** The court's normalised radius at a tile centre (≤ 1 inside). */
const radiusAt = (i, j) => Math.hypot((i + 0.5 - COURT.x) / COURT.rx, (j + 0.5 - COURT.z) / COURT.rz);

/** @returns {LevelBuild} */
export function build() {
  const g = createGrid({ width: W, depth: D, fill: 'I', level: 20, zone: 'citadel' });
  const P = placer(g);

  // ---- terrain ----
  for (let j = 0; j < D; j++) {
    for (let i = 0; i < W; i++) {
      const n = fbm2(i * 0.23, j * 0.23, { seed: 801, octaves: 3 });
      const m = fbm2(i * 0.15, j * 0.15, { seed: 803, octaves: 2 });
      const d = radiusAt(i, j);
      if (d <= 1) {
        // the court: the ice seal at its heart, cobbles, an inlaid ring of slate, drifts at the rim
        const ch = d < 0.3 ? 'i' : d > 0.53 && d < 0.6 ? 'q' : d > 0.88 ? (n > 0.5 ? 'n' : 'r') : n > 0.68 ? 'i' : 'r';
        g.set(i, j, ch, L.COURT);
        continue;
      }
      // outside it: the dais (north), the walls (west high, north-east lower), the fall to the valley
      // (south and south-east, the camera's side and the dawn's)
      const ang = Math.atan2(j + 0.5 - COURT.z, i + 0.5 - COURT.x);
      const south = ang > 0.05 && ang < Math.PI - 0.05;
      if (j >= 4 && j <= 13 && i >= 15 && i <= 41) { g.set(i, j, n > 0.62 ? 'i' : 'n', L.DAIS); continue; }
      if (j <= 3) { g.set(i, j, 'I', 24 + (m > 0.5 ? 4 : 0)); continue; }
      if (south) { g.set(i, j, j >= 50 || i < 8 || i > 47 ? 'T' : 'N', 6); continue; }
      const west = i + 0.5 < COURT.x;
      const far = d > 1.25;
      g.set(i, j, 'I', west ? (far ? 22 : 16) + (m > 0.5 ? 2 : 0) : (far ? 16 : 11) + (m > 0.55 ? 1 : 0));
    }
  }
  // the dais's south face: a riser one level above the dais, either side of the notch and the flights
  g.rect(14, 14, 42, 19, (i, j) => { if (radiusAt(i, j) > 1) g.set(i, j, 'I', L.DAIS + 1); });
  // the dais's shoulders beside the flights' tops
  g.rect(15, 14, 21, 15, (i, j) => g.set(i, j, 'n', L.DAIS));
  g.rect(35, 14, 41, 15, (i, j) => g.set(i, j, 'n', L.DAIS));
  // the notch under the Hush Bell's arch (the court's floor runs in under it)
  g.rect(25, 14, 31, 17, (i, j) => g.set(i, j, 'i', L.COURT, { lock: true }));
  // the flights' feet on the court floor
  g.pad(19, 20, 21, 21, L.COURT, 'r');
  g.pad(35, 20, 37, 21, L.COURT, 'r');
  // the forecourt and the south landing
  g.rect(22, 41, 34, 45, (i, j) => { if (radiusAt(i, j) > 1) g.set(i, j, 'r', L.COURT); });
  g.rect(21, 50, 35, 55, (i, j) => g.set(i, j, j >= 53 ? 'h' : 'n', L.LANDING));

  // ---- the way: up from the great doors, across the court to the bell ----
  g.path_('The court way', [[CX, 55.9], [CX, 18.5]], 4, 'q');
  g.flight('The court stair', 25, 49, 'N', L.LANDING, 4, 6);
  g.flight('The west flight', 19, 19, 'N', L.COURT, 4, 3);
  g.flight('The east flight', 35, 19, 'N', L.COURT, 4, 3);

  // ---- the two bells ----
  // (its keeper's lantern: the light the two ring it by at night — one lamp descriptor)
  belfry(P, 'belfry', ...REST, 'citadel', { height: 13, lantern: true });
  belfry(P, 'hush_bell', ...HUSH, 'hush', { height: 10, bell: 'black' });

  // ---- the ice: the citadel's own ice binds the tower (it sublimates as the thaw reaches it); spires at the
  // back that go with it (staged by the front), and spires at the sides that stay — winter put to rest ----
  /** An ice crag on walkable ice (a pad under it: the walls are blocked ground). */
  const ice = (id, x, z, kind, height, width, rot = 0, f = {}) => {
    const lv = g.L(Math.floor(x), Math.floor(z));
    g.rect(Math.floor(x - 1), Math.floor(z - 1), Math.floor(x + 1), Math.floor(z + 1), (i, j) => { if (g.T(i, j) === 'I') g.set(i, j, 'i', lv); });
    return crag(P, id, x, z, kind, 'ice', height, width, rot, f);
  };
  const gone = { unless: FLAGS.rest };
  crag(P, 'bc_spire_nw', 17.8, 5.4, 'spire', 'ice', 20, 4, 0.6, gone);
  crag(P, 'bc_spire_ne', 38.4, 5.2, 'spire', 'ice', 22, 4.2, 2.2, gone);
  ice('bc_spire_w', 10.6, 22, 'spire', 14, 3.6, 1.3);
  ice('bc_spire_dais_w', 12.4, 9, 'spire', 18, 4, 0.2);
  ice('bc_spire_e', 45.6, 15, 'spire', 12, 3.4, 2.7);
  // low cover on the court floor
  crag(P, 'bc_boulders_w', 20.8, 35.6, 'boulders', 'ice', 1.4, 1.8, 0.4);
  crag(P, 'bc_boulders_e', 35.2, 35.6, 'boulders', 'ice', 1.4, 1.8, 2.1);
  rock(P, 17.4, 39, 0.8, 'snow');
  rock(P, 39.4, 22.2, 0.7, 'snow');
  rock(P, 22.6, 51.2, 0.8, 'snow');

  // ---- the braziers: six on the rim, lit until the King puts them out; two cold fires under the bell ----
  BRAZIERS.forEach(([x, z], k) => {
    monument(P, `bc_brazier_${k + 1}`, x, z, 'brazier', { fire: 'warm', unless: `bc-brazier-${k + 1}-out` });
    monument(P, `bc_brazier_${k + 1}_out`, x, z, 'brazier', { fire: 'out', when: `bc-brazier-${k + 1}-out` });
  });
  // (the Hush's own cold fires: they go out with the crown — a fade, the lamp count unchanged)
  monument(P, 'bc_cold_fire_w', 23.6, 19.6, 'brazier', { fire: 'cold', unless: FLAGS.crown });
  monument(P, 'bc_cold_fire_e', 32.4, 19.6, 'brazier', { fire: 'cold', unless: FLAGS.crown });

  // ---- the air: diamond dust over the court, snow off the walls ----
  emitter(P, 'snow', CX, 30, [26, 6, 22], 14, 8, { unless: FLAGS.rest });
  emitter(P, 'sparkle', CX, 9, [24, 5, 8], 10, 3, { unless: FLAGS.rest });

  // ---- after the crown: Osmund kneels where his King knelt; Tin's armour kneels empty beside him ----
  const [OSMUND, TIN_EMPTY] = /** @type {[number, number][]} */ ([[CX, 26], [31.6, 26.6]]);
  castVillager(P, 'osmund', ...OSMUND, { facing: 'down', wander: 0, behaviour: 'post', when: FLAGS.crown });
  P.npc('tin_empty', 'Tin', COMPANIONS.tin.preset, ...TIN_EMPTY, COMPANIONS.tin.portraitColor, [], {
    facing: 'down', wander: 0, speed: 1, behaviour: 'still', title: COMPANIONS.tin.title,
    // (the eye slits dark: nothing inside the armour now)
    spec: { ...structuredClone(COMPANIONS.tin.spec), eyes: '#141822' },
    talk: [': The armour kneels where it fell, empty. There is frost on the inside of the helm, and nothing else.'],
    when: FLAGS.crown,
  });

  // ---- people: the companions on the south landing (a start preset's rally joins them) ----
  companion(P, 'corin', 25.4, 52.4);
  companion(P, 'wenna', 30.6, 52.4);
  companion(P, 'tin', CX, 53.6, { extra: { unless: FLAGS.crown } });

  // ---- the Hushed King (his body leaves when the crown is broken: Osmund takes his place) ----
  // (its gate at the forecourt's south edge, at the head of the court stair: 2.2 u south of the court's
  // rim, so the shards stand clear of a fight at the rim under the camera; the party halts behind it)
  const arena = { minX: -14.6, maxX: 14.6, minZ: 18 - KING[1], maxZ: 45.2 - KING[1] };
  boss(P, 'hushedking', 'hushedking', 10, ...KING, arena, [-3, arena.maxZ, 3, arena.maxZ], { name: 'The Hushed King', unless: FLAGS.crown });
  waystone(P, 'bc_ws', 'Court Waystone', 33, 52.4);

  // ---- story: marks, events, the ways ----
  marker(P, 'bc-entry', CX, 53, 'up');
  marker(P, 'bc-court', CX, 30, 'down');
  marker(P, 'bc-card', 18.4, 22.4, 'down');
  marker(P, 'bc-tin-step', CX, 19.6, 'up');
  marker(P, 'toll-landmark', CX, 34, 'up');
  // the forecourt, abreast before the King; the dais as the crown breaks (outside his arena, so
  // never where he fell: the party clear of his shot, Tin alone in his); the reconciliation round
  // Osmund; the bell's foot; the south rim at dawn, abreast over the valley
  for (const [name, x, z, f] of /** @type {[string, number, number, string][]} */ ([
    ['halt-tin', 25.2, 45.6, 'up'], ['halt-linnet', CX, 45.5, 'up'], ['halt-corin', 30.8, 45.6, 'up'], ['halt-wenna', 33.4, 45.7, 'up'],
    ['fall-linnet', 22.6, 11.8, 'down'], ['fall-corin', 20.6, 11.2, 'down'], ['fall-wenna', 18.6, 10.4, 'down'], ['fall-tin', 33.6, 11.6, 'down'],
    ['kneel-linnet', CX, 31, 'up'], ['kneel-corin', 33.8, 31.6, 'up'], ['kneel-wenna', 35.8, 30, 'left'],
    ['rest-linnet', 32.8, 6.2, 'left'], ['rest-osmund', 32.8, 8.8, 'left'], ['rest', 32.8, 7.5, 'left'],
    ['dawn-osmund', 25.6, 40.4, 'down'], ['dawn-linnet', 28.2, 40.8, 'down'], ['dawn-corin', 30.8, 40.6, 'down'], ['dawn-wenna', 33.4, 40.2, 'down'],
    ['dawn-armour', 23.4, 37.2, 'down'],
  ])) marker(P, `bc-${name}`, x, z, f);
  event(P, 'bc_arrival', [0, 0, 1, 1], { on: 'arrive', once: true, if: `not ${FLAGS.crown}`, run: ['call bc-arrival'] });
  event(P, 'bc_fires_out', [0, 1, 1, 2], { on: 'change', once: true, background: true, if: BRAZIERS.map((_, k) => `bc-brazier-${k + 1}-out`).join(' or '), run: ['call bc-fires-out'] });
  event(P, 'bc_tin_step', [0, 2, 1, 3], { on: 'change', once: true, if: `bc-crown-phase and not ${FLAGS.crown}`, run: ['call bc-tin-step'] });
  BRAZIERS.forEach(([x, z], k) => event(P, `bc_light_${k + 1}`, [x - 1.3, z - 1.3, x + 1.3, z + 1.3], {
    on: 'use', label: 'Light', background: true, if: `bc-brazier-${k + 1}-out`, run: [`clear bc-brazier-${k + 1}-out`, `call bc-lit`],
  }));
  event(P, 'bc_crown', [0, 3, 1, 4], { on: 'cleared', group: 'hushedking', once: true, run: ['call bc-crown'] });
  exit(P, 'exit_south', [24, 54.6, 32, D], 'rimeholt', ENTRANCES.rimeholt.courtDoors);
  entrance(P, 'entry', ENTRANCES.region, CX, 53.2, 'up');
  bands(P, g, 'Rimeholt', [
    ['region_dais', 'The Bell of Rest', 0, 18, 'Bound in ice for seven winters'],
    ['region_court', 'The Bell Court', 18, 46, 'Where the Hush Bell hangs'],
    ['region_stair', 'The Court Stair', 46, D],
  ]);

  // ---- dressing (placed last, so no other prop's seed moves): a Bellkeeper's statue on the dais
  // (behind everything the camera looks at), cairns on the dais and the landing, ice and snow at the
  // court's rim — low, clear of the fight's floor and the marks ----
  monument(P, 'bc_statue_w', 23.2, 6.2, 'statue');
  for (const [x, z] of [[16.4, 12.2], [39.4, 11.6], [22.4, 54.6], [34.6, 54.8]]) monument(P, undefined, x, z, 'cairn');
  crag(P, 'bc_drift_w', 15.6, 29, 'boulders', 'ice', 1.2, 1.6, 1.1);
  crag(P, 'bc_drift_e', 40.4, 29, 'boulders', 'ice', 1.2, 1.6, 2.6);
  rock(P, 17.1, 37.1, 0.7, 'snow');
  rock(P, 38.9, 37.1, 0.7, 'snow');

  const raw = levelRaw({
    name: 'The Bell Court', subtitle: 'The Bell of Rest',
    description: 'The finale of The Bells of Evermere: the court at the top of Rimeholt — the Hush Bell over its north edge, the Bell of Rest bound in ice on the dais behind it, the Hushed King — night to dawn.',
    g, P, legend: legendFor('winter'),
    environment: {
      timeOfDay: 22.5, clock: false, weather: 'frost', border: 'forest', outerScenery: true, godRays: true, dust: true, music: true,
      camera: { distance: 30, pitch: 36 }, highGround: null,
      titleCamera: { x: CX, z: 26, y: 10, driftX: 3, driftZ: 3, distance: 36 },
      season: 'winter',
      aurora: 0.85,
      frost: { until: FLAGS.rest, cover: 0.75, at: [...REST] },
      // (the dawn the Bell of Rest brought, kept on a Continue; the aurora gone; a soft snow kept — winter put to rest)
      states: [{ when: FLAGS.rest, time: 6.7, weather: 'clear', aurora: 0, cover: 0.35 }],
      respawn: false,
      soundtrack: { explore: 'rimeholt', battle: 'hushfight', boss: 'hushedking' },
      // (the dawn's low sun on the snow must not streak)
      cinematic: { streakThreshold: 2, streaks: 0.6 },
      // (the dawn's mist thinned: the crane over the court reads to the tower)
      fogScale: 0.7,
    },
    spawn: { x: CX, z: 53.2, facing: 'up' },
  });

  /** The party on its marks (`bc-<set>-linnet` …): the companions teleported and pinned. @param {string} set @param {string[]} who */
  const halt = (set, who = ['corin', 'wenna', 'tin']) => who.flatMap((w) => [`teleport ${w} bc-${set}-${w} up`, `walk ${w} bc-${set}-${w} nowait`]);
  return {
    id: 'bell-court',
    raw,
    g,
    storyFile: 'bellcourt.story',
    scripts: {
      // ---- the Hushed King (opens on black; ≤ 30 s). He hums the song and stops at its fourth
      // line, where Linnet always stops. R2: under the black bell, the cold fires below him ----
      'bc-arrival': [
        'cutscene',
        '# (no music: the court is silent but for his humming — the music comes back after his name, the boss theme with the fight)',
        'music off',
        'teleport player bc-halt-linnet up',
        ...halt('halt'),
        '# (low enough that the whole of him stands above the dialog while he hums)',
        'shot on hushedking yaw 0 pitch 14 dist 15 fov 30 lift 0.9',
        'fade in 2.5',
        'shot on hushedking dist 13.5 lift 0.9 7 nowait',
        'wait 1.2',
        'King: ♪ Wake, little blossom, the frost\'s letting go… ♪',
        'King: ♪ Turn, little tide… gold, little field… rest, little— ♪',
        '# he stops where she always stops: a silence written on purpose',
        'wait 1.8',
        'shot on player yaw 180 pitch 12 dist 9 fov 28 lift 0.6',
        'face player hushedking',
        'face corin hushedking',
        'face wenna hushedking',
        'face tin hushedking',
        'shot on player dist 8 4 nowait',
        'player: That\'s where I always stop.',
        'shot on hushedking yaw 0 pitch 12 dist 8.5 fov 26 lift 0.5',
        'shot on hushedking dist 8 4 nowait',
        'King: You\'ve grown, sparrow.',
        '# the black bell answers him; then his name beside him (the card west of him: he stands right of it)',
        'toll hush_bell 0.6',
        'shot on bc-card yaw 0 pitch 18 dist 24 fov 34 lift 3',
        'shot on bc-card dist 22 4.5 nowait',
        'title The Hushed King',
        'music on',
        'shot reset 1',
      ],
      // the first fire he puts out (beside play)
      'bc-fires-out': [
        'bark corin He\'s snuffing the fires! Light them again, quick!',
      ],
      // a brazier relit mid-fight (beside play)
      'bc-lit': [
        'sfx braziersLit',
      ],
      // ---- the third phase: the King turns to ring the black bell himself — Tin steps between it
      // and Linnet and strikes its fork; the bell cracks. The fight goes on after ----
      'bc-tin-step': [
        'cutscene',
        'walk tin bc-tin-step run nowait',
        'shot on hush_bell yaw 0 pitch 16 dist 16 fov 30 lift 3',
        'shot on hush_bell dist 14 2.4 nowait',
        'wait tin',
        '# Tin under the bell, from the south-east (no fire behind his helm)',
        'shot on tin yaw 60 pitch 12 dist 8 fov 28 lift 0.8',
        'face tin hush_bell',
        'shot on tin dist 7 3 nowait',
        'wait 0.6',
        'sfx tuningFork',
        'bark tin ♪',
        'wait 1',
        '# the one note of Rest against the black bell: it cracks — on the bell',
        'shot on hush_bell yaw 0 pitch 16 dist 14 fov 30 lift 3',
        'sfx iceCrack',
        'effect frost hush_bell 0.9',
        'flash white 0.3',
        'shake 0.5',
        'wait 1.2',
        'shot on hushedking yaw 0 pitch 14 dist 10 fov 28 lift 0.6',
        'shot on hushedking dist 9 2 nowait',
        'wait 1.4',
        'bark wenna Every fire\'s out — stand in your own bell\'s ring, Linnet!',
        'shot reset 0.6',
      ],
      // ---- the crown and the great thaw (≤ 120 s at reading pace) ----
      'bc-crown': [
        'cutscene',
        'music off',
        '# the crown breaks: half speed from the killing blow (real = game ÷ 0.5), high over him',
        'slowmo 0.5',
        '# (the cut hides it: the party up on the dais, outside his arena — clear of him wherever he fell; Tin alone by the Bell of Rest)',
        'teleport player bc-fall-linnet down',
        ...halt('fall', ['corin', 'wenna', 'tin']).map((l) => l.replace(/ up$/, ' down')),
        'shot on hushedking yaw 0 pitch 32 dist 8 fov 26 lift 0.2',
        'shot on hushedking dist 6.8 4 nowait',
        'effect frost hushedking 1.2',
        'flash white 0.12',
        'sfx crownShatter',
        'shake 0.5',
        'wait 1.6',
        '# Tin falls empty, alone on the dais (low from the south, his helm against the snow; the cold',
        '# leaves the armour as frost — white on the dark iron, where dust would bury him)',
        'shot on tin yaw 345 pitch 12 dist 7 fov 26 lift 0.4',
        'pose tin kneel',
        'effect frost tin 0.7',
        'sfx iceBreak',
        'shot on tin dist 6.2 3 nowait',
        'wait 1.8',
        'fade out 1 white',
        'slowmo 1',
        `set ${FLAGS.crown}`,
        'party leave tin',
        '# on white: everyone on their marks, Osmund kneeling where his King knelt, the empty armour beside him',
        'teleport player bc-kneel-linnet up',
        ...halt('kneel', ['corin', 'wenna']),
        'face player osmund',
        'pose osmund kneel',
        'pose tin_empty kneel',
        'shot on osmund yaw -35 pitch 14 dist 9 fov 26 lift -0.3',
        '# A WRITTEN SILENCE: no music, no line — the white, then the court with the crown broken',
        'wait 2.4',
        'fade in 3',
        'shot on osmund dist 8 7 nowait',
        'wait 2.6',
        'Osmund: You asked me for one more night, Linnet. I am a bell-founder. I made it last.',
        'shot on player yaw 165 pitch 14 dist 11 fov 22 lift 0.6',
        'face player osmund',
        'shot on player dist 9.8 5 nowait',
        'player: Mam\'s gone, Grandda. She was gone before morning.',
        'shot on osmund yaw -35 pitch 14 dist 8.5 fov 26 lift -0.3',
        'shot on osmund dist 7.5 5 nowait',
        'Osmund: Seven winters of a wrong note, then. And a whole valley made to hold it.',
        'shot on player yaw 165 pitch 14 dist 10.5 fov 22 lift 0.6',
        'shot on player dist 9.3 5 nowait',
        'player: A cracked bell can be recast. It\'s still the same bronze.',
        'shot on osmund yaw -35 pitch 14 dist 8.5 fov 26 lift -0.3',
        'shot on osmund dist 7 6 nowait',
        '# the music comes back with the song: his track\'s reconciliation, the motif\'s three notes waiting on the fourth',
        'music hushedking.rest',
        'Osmund: Rest, little year—',
        'wait 1.2',
        'shot on player yaw 165 pitch 14 dist 10 fov 22 lift 0.6',
        'shot on player dist 8.8 4 nowait',
        'player: —and begin it once more.',
        '# together they ring the Bell of Rest: a cut to its tower and its lit window, the two at its foot',
        'pose osmund none',
        'teleport player bc-rest-linnet left',
        'teleport osmund bc-rest-osmund left',
        'walk osmund bc-rest-osmund nowait',
        'shot on belfry yaw 60 pitch 8 dist 22 fov 36 lift 9',
        'shot on belfry dist 20 3.5 nowait',
        'wait 2',
        '# R3: the two-shot at the bell — wide, from the south-east past the Hush Bell\'s arch: the two in',
        '# profile at the tower\'s foot, the Bell of Rest\'s chamber and its lamp in the top third',
        'shot on bc-rest yaw 36 pitch 4 dist 22 fov 46 lift 5.4',
        'shot on bc-rest dist 21 3 nowait',
        'wait 1',
        'sfx hammerHit',
        '# the fourth toll breaks the pattern: no flash, no card — the night glides into dawn, and the motif is whole',
        'toll belfry 1.4',
        'music firstspring',
        'effect toll belfry 1.5',
        'thaw belfry 14',
        `set ${FLAGS.rest}`,
        'wait 1.2',
        '# the camera rises south over the valley as the aurora fades and the citadel\'s ice sublimates',
        'shot on bc-court yaw 0 pitch 48 dist 56 fov 40 lift 0 12 nowait',
        'time 6.7 12',
        'wait thaw',
        '# only now the card (the tower above it, the court floor under it)',
        'title The Bell of Rest | Rest, little year — and begin it once more',
        '# the south rim at dawn: abreast over the thawed valley, the empty armour kneeling behind them',
        'teleport player bc-dawn-linnet down',
        'teleport osmund bc-dawn-osmund down',
        'walk osmund bc-dawn-osmund nowait',
        'teleport tin_empty bc-dawn-armour down',
        'pose tin_empty kneel',
        ...halt('dawn', ['corin', 'wenna']),
        'face osmund tin_empty',
        'shot on osmund yaw -30 pitch 10 dist 9 fov 28 lift 0.6',
        'shot on osmund dist 8 6 nowait',
        'Osmund: Every knight carried a piece of my winter. That one carried the piece that was sorry.',
        'shot on osmund yaw 15 pitch 10 dist 8.5 fov 28 lift 0.6',
        'face osmund down',
        'shot on osmund dist 7.5 5 nowait',
        'Osmund: I stood at your door seven winters, and walked beside you from the abbey. Corin tells me you hit him with a hammer.',
        'shot on corin yaw 15 pitch 10 dist 8.5 fov 28 lift 0.6',
        'face corin down',
        'shot on corin dist 7.5 4 nowait',
        'Corin: Once. The second was an accident.',
        '# (a beat; then Corin, plainly — the first plain sentence of his life)',
        'wait 1.2',
        'shot on corin yaw 5 pitch 8 dist 7 fov 26 lift 0.6',
        'shot on corin dist 6 5 nowait',
        'Corin: I told you. I told everyone.',
        'wait 1',
        'fade out 2 white',
        `travel evermere ${ENTRANCES.evermere.square}`,
      ],
      osmund: [
        'Osmund: My hands shake on the hammer now. Yours don\'t. That\'s as it should be.',
      ],
    },
    main: {
      vars: {
        ...Object.fromEntries(BRAZIERS.map((_, k) => [`bc-brazier-${k + 1}-out`, 0])),
        'bc-crown-phase': 0,
      },
      actors: {
        king: { name: 'The Hushed King', preset: 'elder', portraitColor: '#7fe0ff' },
      },
      starts: {
        court: { level: 'bell-court', entrance: ENTRANCES.region, vars: startVars('court', { 'ev-knight-left': 1, 'ev-gate-open': 1 }), quests: { year: 'rest' }, progress: { level: 10 } },
      },
    },
    notes: [
      'bell-court: the King\'s death runs bc-crown: crown-broken (Osmund and the empty armour, the boss group gone), the Bell of Rest, bell-rest, the glide to 6.7, white, Evermere in spring',
      'bell-court: six braziers (bc-brazier-n-out flags, set by the king\'s HushToll); bc-crown-phase (set by the King entering P3) plays Tin\'s scene',
    ],
  };
}
