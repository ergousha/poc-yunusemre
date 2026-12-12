/**
 * The Halloway Forge (`halloway-forge`, 20 × 14, a room off Bell Street): the prologue opens here at
 * the blue hour, on black and without music — one hammer strike on a bell blank, the motif, the
 * title card as the ring fades, Linnet's song broken off at its fourth line, the fire alone; then
 * Dilly bursts in. The clues (contract §2.2): the empty hook where Osmund's tuning fork hung, the
 * great mould broken open the night he left, Elin's shawl on its chair. Later visits: the bell blank
 * rings a little truer for every Season Bell rung (the forge marks progress).
 *
 * The room (camera from the south over the low wall): the brick forge on the north wall is the key
 * light; the bell blank hangs on its beam in front of it, the anvil beside; the mould and the coal
 * sacks west; the tool rack with the empty hook on the north-east wall; the shelf on the east wall;
 * Linnet's cot in the south-west corner, Mam's chair beside it, the table and its candle east; the
 * door south — snow blows in through it, and the backdrop past it is the blue of the night outside.
 *
 * Owner: author-lead (EVERMERE_CAMPAIGN.md §4).
 */
import { createGrid } from '../lib/levelgen.mjs';
import { defaultLegend } from '../../src/engine/level/LevelFormat.js';
import {
  placer, smithy, event, marker, region, exit, entrance, emitter, levelRaw, castVillager, single, ENTRANCES, FLAGS,
} from './common.mjs';

/** @import { LevelBuild } from './common.mjs' */

const ID = 'halloway-forge';
const W = 20;
const D = 14;
const FLOOR = 1;
const WALL_UP = 6;
const LOW_UP = 1;
/** The door gap's columns [i0, i1) in the south wall. */
const DOOR = [9, 11];
const H = Math.PI / 2;
/**
 * The bell blank rings through `toll` (its swing, its sound, the ring at its mouth): the
 * architecture package's `smithy` gives it a `bell` result. (false: the toll's sound alone — the
 * foundation's stub had no bell there.)
 */
const BELLBLANK_RINGS = true;
/** The bell blank struck at `strength` (0.1–2). @param {number} strength */
const strike = (strength) => (BELLBLANK_RINGS ? [`toll bellblank ${strength}`] : ['sfx bellToll']);

/** @returns {LevelBuild} */
export function build() {
  const g = createGrid({ width: W, depth: D, fill: 'P', level: FLOOR });
  const P = placer(g);
  // the room (the interiors' recipe): walls two tiles thick on the north, west and east, the low
  // south wall the camera looks over with the door gap; stone flags round the forge and the anvil
  for (let j = 0; j < D; j++) {
    for (let i = 0; i < W; i++) {
      if (j === D - 1) g.set(i, j, i >= DOOR[0] && i < DOOR[1] ? 'P' : 'W', i >= DOOR[0] && i < DOOR[1] ? FLOOR : FLOOR + LOW_UP);
      else if (j < 2 || i < 2 || i >= W - 2) g.set(i, j, 'W', FLOOR + WALL_UP);
      else if (j < 9 && i >= 6 && i <= 15) g.set(i, j, 'k', FLOOR);
    }
  }

  // ---- the forge's furniture ----
  smithy(P, 'forge', 10, 3, 'forge');
  smithy(P, 'bellows', 12.5, 3.1, 'bellows');
  smithy(P, 'bellblank', 9.4, 6.4, 'bellblank');
  smithy(P, 'anvil', 13.8, 5.6, 'anvil');
  smithy(P, 'mould', 4.8, 4.4, 'mould');
  smithy(P, 'rack', 16.2, 2.6, 'rack');
  P.add('sacks', { id: 'coal', x: 3.2, z: 6.6, rotation: H, opts: { count: 3 } });
  P.add('shelf', { id: 'shelf', x: 17.5, z: 6.6, rotation: -H, opts: { kind: 'pantry', width: 1.6, height: 2.2 } });
  P.add('bed', { id: 'cot', x: 3.7, z: 10.6, rotation: H, opts: { width: 1.2, length: 2.2, blanket: 'ochre' } });
  P.add('chair', { id: 'chair_shawl', x: 6.8, z: 10.6, rotation: 0 });
  P.add('rug', { id: 'rug', x: 10.4, z: 10.6, rotation: H, opts: { color: 'red', width: 1.6, length: 2.6 } });
  P.add('table', { id: 'table', x: 15.2, z: 9.8, opts: { shape: 'rect', width: 1.6, depth: 0.9, items: true, candle: true } });
  P.add('chair', { id: 'chair_table', x: 15.2, z: 10.9, rotation: Math.PI });
  // the candle's glow; embers at the forge's mouth; snow blowing in at the door
  P.add('light', { id: 'candle', x: 15.2, z: 9.8, dy: 1.2, color: '#ffc27a', intensity: 2.5, distance: 4.5, flicker: 0.3, nightOnly: false });
  // a lantern on the beam over the room's middle (warm fill), and the cold of the night at the door
  P.add('light', { id: 'lantern', x: 11.4, z: 8.6, dy: 2.6, color: '#ffc988', intensity: 5, distance: 8, flicker: 0.12, nightOnly: false });
  P.add('light', { id: 'door_cold', x: 10, z: 12.4, dy: 1.8, color: '#7f9fd8', intensity: 3, distance: 6, flicker: 0, nightOnly: false });
  emitter(P, 'embers', 10, 3.9, [1.4, 1.2, 0.6], 8, 1.1, { id: 'forge_embers' });
  emitter(P, 'snow', 10, 12.9, [2.2, 1.6, 1], 6, 1.4, { id: 'door_snow' });

  // ---- Dilly, by the door until Linnet sets out (the opening brings her in) ----
  castVillager(P, 'dilly', 12, 11.2, { id: 'dilly_forge', facing: 'up', wander: 0, behaviour: 'post', unless: FLAGS.setOut });

  // ---- staging marks ----
  marker(P, 'forge-bell', 10.6, 7.8, 'left');
  marker(P, 'forge-dilly', 13.4, 8, 'left');
  marker(P, 'forge-door-out', 10, 13.4, 'up');

  // ---- story ----
  event(P, 'ev_forge_opening', [0, 0, 1, 1], { on: 'arrive', once: true, if: `not ev-woke and not ${FLAGS.setOut}`, run: ['call ev-forge-opening'] });
  event(P, 'ev_fork_hook', [15, 3.2, 17.4, 4.6], { on: 'use', label: 'Look', run: ['call ev-forge-hook'] });
  event(P, 'ev_mould', [3.6, 5.2, 6, 6.2], { on: 'use', label: 'Look', run: ['call ev-forge-mould'] });
  event(P, 'ev_shawl', [6, 11.4, 7.8, 12.4], { on: 'use', label: 'Look', run: ['call ev-forge-shawl'] });
  event(P, 'ev_bellblank', [8.4, 7, 11.6, 8.4], { on: 'use', label: 'Strike', if: 'ev-woke', run: ['call ev-forge-blank'] });
  exit(P, 'exit_out', [DOOR[0] - 0.2, D - 1.8, DOOR[1] + 0.2, D], 'evermere', ENTRANCES.evermere.forgeDoor, { mode: 'use', label: 'Go out' });
  entrance(P, 'front_door', ENTRANCES.forge.frontDoor, 10, D - 2.3, 'up');
  entrance(P, 'forge_hearth', ENTRANCES.forge.hearth, 10.6, 7.8, 'left');
  region(P, 'region_room', 'The Halloway Forge', 'Evermere', [0, 0, W, D]);

  const legend = defaultLegend();
  legend.W = { top: 'stone_brick', side: 'stone_brick', walkable: false, overhang: false, fringe: false, uvVariation: false };
  legend.P = { top: 'wood_deck', side: 'wood_planks_dark', walkable: true, fringe: false };
  const raw = levelRaw({
    name: 'The Halloway Forge', subtitle: 'Evermere',
    description: 'The prologue of The Bells of Evermere: the bell-founder\'s forge on Bell Street, at the blue hour of the year that stopped — the bell blank on its beam, the empty fork hook, the broken mould.',
    g, P, legend,
    environment: {
      timeOfDay: 19.9, clock: false, weather: 'clear', border: 'none', outerScenery: false, godRays: false, dust: true, music: true,
      camera: { distance: 20, pitch: 38, bounds: { minX: W / 2 - 0.5, maxX: W / 2 + 0.5, minZ: (D + 1) / 2 - 0.4, maxZ: (D + 1) / 2 + 0.4 } },
      // (past the door: the blue of the night outside, not a void)
      highGround: null, minimap: false, backdrop: '#141a2c', interior: true,
      soundtrack: { explore: 'hush' },
      // (the forge's fire is the one bright source a few units from every shot: the lens streaks faint)
      cinematic: { streaks: 0.15 },
    },
    spawn: { x: 10, z: D - 2.3, facing: 'up' },
  });

  return {
    id: ID,
    raw,
    g,
    storyFile: 'forge.story',
    scripts: {
      // ---- the opening (contract §2.6.1), part two (part one: Evermere's cold open). On black and
      // without music: a silence written on purpose — the fire, and nothing else. One strike on the
      // bell blank; the motif rings once; the title card as the ring fades — no boom, no flash. The
      // song stops where it always stops; then Dilly. ≈ 37 s at reading pace (+ ≈ 7 s outside).
      'ev-forge-opening': [
        'cutscene',
        'music off',
        'teleport player forge-bell left',
        'teleport dilly_forge forge-door-out up',
        '# the bell blank on its beam, the forge\'s fire behind it, Linnet beside it with the hammer',
        'shot on bellblank yaw 340 pitch 30 dist 9 fov 28 lift 0.6',
        'shot on bellblank dist 8 7 nowait',
        'fade in 2.6',
        'wait 1.2',
        '# the strike: a cut to the bell from low as it rings; the motif, once',
        'sfx hammerHit',
        ...strike(0.4),
        'shot on bellblank yaw 350 pitch 18 dist 5 fov 24 lift 1',
        'shot on bellblank dist 4.5 3 nowait',
        'sfx motif',
        'wait 2.2',
        '# the card as the ring fades: the dark rafters fill the band, the bell swings below it',
        'shot on bellblank yaw 0 pitch 40 dist 9 fov 30 lift 3.4',
        'shot on bellblank dist 8.2 5 nowait',
        'title The Bells of Evermere | A tale of the year that stopped',
        '# the song: lines one to three, and the fourth broken off',
        '# (she turns from the bell to the door, and the dark beyond it)',
        'face player down',
        ...single('player', 345, { dist: 5.6, pitch: 16, fov: 26, lift: 0.3, push: 0.6, s: 13 }),
        'player: Wake, little blossom, the frost\'s letting go… Turn, little tide, bring the boats back to shore…',
        'player: Gold, little field, for the reapers are home… Rest, little year—',
        '# (a silence written on purpose: the song stops where it always stops; only the fire answers)',
        'wait 2.2',
        '# Dilly bursts in out of the snow',
        'walk dilly_forge forge-dilly run nowait',
        'shot on dilly_forge yaw 180 pitch 22 dist 7 fov 30 lift 0.4',
        'wait dilly_forge',
        'face dilly_forge player',
        'face player dilly_forge',
        ...single('dilly_forge', 300, { dist: 6, pitch: 12, fov: 28, lift: 0, push: 0.6, s: 6 }),
        'Dilly: Linnet! Gran says flowers are like snow, only they come up instead of down! Have you ever seen one?',
        ...single('player', 60, { dist: 6, pitch: 12, fov: 28, lift: 0.4, push: 0.6, s: 5 }),
        'player: Every spring, till I was ten. …I can\'t remember the colour.',
        'set ev-woke',
        'shot reset 1.2',
      ],
      // ---- the clues (contract §2.2): one line each, each a clue ----
      'ev-forge-hook': [
        'player: Grandda\'s tuning fork hung on this hook every night of his life. It went where he went.',
      ],
      'ev-forge-mould': [
        'player: The great mould. He broke it open the night he left, and never said what he\'d poured.',
      ],
      'ev-forge-shawl': [
        `if ${FLAGS.harvest}`,
        '  player: Mam\'s shawl. I remember the last line now. I\'ll sing it to her when it\'s morning.',
        '  stop',
        'player: Mam\'s shawl. Some nights I can hear the song she sang me, right up to the last line. Then nothing.',
      ],
      // ---- the bell blank: it rings a little truer for every Season Bell rung ----
      'ev-forge-blank': [
        'face player bellblank',
        'sfx hammerHit',
        ...strike(0.3),
        `if ${FLAGS.harvest}`,
        '  player: Three notes true. The last is the one I could never hold.',
        `elif ${FLAGS.tides}`,
        '  player: Truer again. Two notes of the four.',
        `elif ${FLAGS.waking}`,
        '  player: Truer. As if it heard the west bell too.',
        'else',
        '  player: Still flat. Grandda could tune a bell by ear in an afternoon. Seven years, and I\'ve got this far.',
      ],
    },
  };
}
