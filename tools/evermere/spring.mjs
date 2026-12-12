/**
 * Evermere in Spring (`evermere-spring`, the epilogue's chapter variant of `evermere`: chapter
 * `first-spring`, `bell-rest`): the town the player knows, at dawn, still frozen on arrival. It
 * opens from white (the Bell Court's run ends on a white fade); the great Thaw rolls in from the
 * north over the town — the lake breaks, the townsfolk step out behind the front, the day board
 * turns over to *Day 1 of Spring*, the hour glides from 6.7 toward the morning. Then the town is the
 * player's to walk (every payoff a conversation: Agathe's cake, Dilly's crown, Old Nettle, Jory …);
 * Osmund goes to sit at Elin's grave, where Tin's empty armour keeps watch with flowers in its helm;
 * then he waits at the square's bell — the ending waits for the player there: the fork handed on,
 * the fifth toll (petals, no fireworks), Dilly's song with one word wrong, a last word from each
 * companion, and the end card over H1's framing in spring, turning slowly.
 *
 * The town is Evermere's (`evermereMap()`: the same size, terrain, buildings, exits and entrances);
 * only the people, the board, the lanterns, the story and the light differ.
 *
 * Owner: author-lead (EVERMERE_CAMPAIGN.md §4).
 */
import { evermereMap, evermereEnvironment, townsfolk, TOWN, LANTERNS } from './evermere.mjs';
import {
  legendFor, monument, event, marker, emitter, levelRaw, companion, castVillager, npc, single, startVars, CAST, EMPTY_ARMOUR, ENTRANCES, FLAGS,
} from './common.mjs';

/** @import { LevelBuild } from './common.mjs' */

/** Where the epilogue stages its people. */
const SP = {
  /** where the front starts: the north edge, on the road beyond the Frost Gate */
  north: [58.5, 1.4],
  /** Osmund beside Linnet at the arrival; at the grave; at the square's bell */
  osmund: [48.8, 25.2],
  osmundGrave: [15.6, 69.8],
  osmundBell: [49.2, 16.6],
  /** Linnet at the bell for the handover (the square's bell's foot) */
  bell: [46.6, 16.6],
  /** Tin's empty armour beside Elin's grave */
  armour: [20.2, 69.4],
  /** the look over the town and the lake (the arrival): the belfry and the ice in one frame */
  view: [49, 30],
  /** the companions at the bell */
  corin: [43.6, 18.6],
  wenna: [51.6, 18.8],
};
/**
 * The kneeling pair's two-shot at Elin's grave looks at the point between them (Linnet on `ev-grave`,
 * 1.4 u south of the stone; Osmund on `ev-sp-osmund-grave`): from the north, long and narrow, so
 * both sit well inside a 4:3 frame (≈ 0.3 / 0.7 across) and the spring daisies at their knees stay
 * small (the plot's flowers stand within half a unit of Osmund on every side the companions are not).
 */
const GRAVE_TWO = `${+((TOWN.grave[0] + SP.osmundGrave[0]) / 2).toFixed(2)} ${+((TOWN.grave[1] + 1.4 + SP.osmundGrave[1]) / 2).toFixed(2)}`;

/** @returns {LevelBuild} */
export function build() {
  const { g, P } = evermereMap({ spring: true });
  const [gx, gz] = TOWN.grave;

  // ---- the day board, turned over as the front passes it; every lantern lit ----
  const board = (id, text, f) => P.add('signpost', { id, x: TOWN.board[0], z: TOWN.board[1], rotation: 0, speaker: 'Day board', text, opts: { boards: 1 }, ...f });
  board('day_board', ['EVERMERE — Day 2,578 of Winter.', 'In chalk: THE WEST BELL RANG. AND THE SOUTH ONE. EAST TOO!!!'], { unless: FLAGS.spring });
  board('day_board_spring', ['EVERMERE — Day 1 of Spring.', 'The 2,578 has been rubbed out with a mitten. Under it, in a child\'s round hand: SPRING!!!'], { when: FLAGS.spring });
  LANTERNS.forEach(([x, z], k) => monument(P, `lantern_${k + 1}`, x, z, 'lantern', { lit: true }));

  // ---- Tin's empty armour at Elin's grave, flowers in its helm (a few petals drifting from it) ----
  npc(P, 'tin_grave', 'Tin', EMPTY_ARMOUR.preset, SP.armour[0], SP.armour[1], '#7a8494', [], {
    facing: 'left', wander: 0, speed: 1, behaviour: 'still', spec: structuredClone(EMPTY_ARMOUR.spec),
    talk: [': Empty armour, standing where it chose to stand. Blossom has settled in its open helm.'],
  });
  emitter(P, 'petals', SP.armour[0], SP.armour[1], [1.2, 1.2, 1.2], 5, 1.9, { id: 'helm_petals', when: FLAGS.spring });

  // ---- people: Osmund (the crown broken), the town out of doors behind the front, Jory up from
  // Saltcombe, the companions ----
  castVillager(P, 'osmund', SP.osmund[0], SP.osmund[1], {
    facing: 'down', wander: 0, behaviour: 'post',
    talk: [
      'if ev-sp-grave',
      '  Osmund: When you\'re ready, sparrow. I\'ve waited seven years. I can wait a little longer.',
      '  stop',
      'Osmund: Go and see them all. Then come and find me with your mother.',
    ],
  });
  const out = { when: FLAGS.spring };
  castVillager(P, 'dilly', 50.6, 21.2, {
    facing: 'down', wander: 1, ...out,
    // (her crown of four seasons)
    spec: { ...structuredClone(CAST.dilly.spec), hat: 'circlet', hatColor: '#f2bcd6' },
    talk: [
      'once ev-sp-dilly-crown',
      '  Dilly: Look! A crown of everything! A blossom, a shell, a red leaf — and a snowdrop, so winter doesn\'t feel left out.',
      '  player: It suits you.',
      '  Dilly: I know.',
      '  quest dilly done',
      '  stop',
      'cycle ev-sp-dilly',
      '  * Dilly: The grass is GREEN. Gran didn\'t make it up. Gran didn\'t make ANY of it up.',
      '  * Dilly: I gave the tin knight flowers. It didn\'t say thank you, but it never says anything.',
    ],
  });
  castVillager(P, 'agathe', 9.2, 29.4, {
    facing: 'down', wander: 0.4, behaviour: 'post', ...out,
    talk: [
      'once ev-sp-agathe-cake',
      '  Agathe: All those mornings of practice. It\'s perfect. Somebody eat it before I cry.',
      '  player: …It\'s very good.',
      '  Agathe: Oh, I\'m crying anyway.',
      '  stop',
      'Agathe: A Waking Cake for the first morning. And tomorrow I shall bake something else entirely. I don\'t know what. Isn\'t it marvellous?',
    ],
  });
  castVillager(P, 'nettle', 63.2, 34.8, {
    facing: 'down', wander: 0, behaviour: 'post', ...out,
    talk: [
      'once ev-sp-nettle',
      '  Old Nettle: Told you it\'d turn.',
      '  stop',
      'Old Nettle: The lake\'s full of fish that think it\'s still the night it froze. I\'ll not tell them if you won\'t.',
    ],
  });
  townsfolk(P, 'maud', 42.6, 25.6, { wander: 0, behaviour: 'post', ...out, talk: ['Gran Maud: Seven years she asked me what green smelled like. I said wait. I\'m glad I said wait.'] });
  townsfolk(P, 'cobb', 22.6, 31.2, { wander: 2.2, ...out, talk: ['Cobb: First morning I\'ve not had to light a lamp. I don\'t know what to do with my hands.'] });
  townsfolk(P, 'gilly', 45.6, 34.6, { wander: 1.4, ...out, talk: ['Gilly: The ice went! I was standing on it! Well — near it. Well — I saw it.'] });
  townsfolk(P, 'bryn', 20.4, 38.6, { wander: 0.6, ...out, talk: ['Bryn: Listen. Hear that creak? She\'s turning. She\'s turning!'] });
  townsfolk(P, 'osric', 55.4, 7, { wander: 0, behaviour: 'post', ...out, talk: ['Osric: Wall\'s gone, sun\'s up, nothing to watch. Might take up fishing. Nettle says she\'ll teach me. Heaven help me.'] });
  castVillager(P, 'jory', 66.4, 34.6, {
    facing: 'down', wander: 1, ...out,
    talk: [
      'cycle ev-sp-jory',
      '  * Jory: I came up to see the spring for myself. Wenna says I owe her for the cart.',
      '  * Jory: I asked after Mabli Price all morning. Married a cooper. Three children. Seven years, and I still had a ribbon for her in my pocket.',
    ],
  });
  // (the companions are members here; their villagers, for the rally after the start preset, need
  // no condition: every journey reaching this file has them)
  companion(P, 'corin', 44.4, 27.2, { joined: false, facing: 'down' });
  companion(P, 'wenna', 46.6, 27.2, { joined: false, facing: 'down' });

  // ---- staging marks ----
  marker(P, 'ev-sp-north', SP.north[0], SP.north[1], 'down');
  marker(P, 'ev-sp-view', SP.view[0], SP.view[1], 'up');
  marker(P, 'ev-sp-grave-corin', 23, 71, 'left');
  marker(P, 'ev-sp-grave-wenna', 23.6, 68.6, 'left');
  marker(P, 'ev-sp-osmund', SP.osmund[0], SP.osmund[1], 'down');
  marker(P, 'ev-sp-osmund-grave', SP.osmundGrave[0], SP.osmundGrave[1], 'right');
  marker(P, 'ev-sp-osmund-bell', SP.osmundBell[0], SP.osmundBell[1], 'left');
  marker(P, 'ev-sp-bell', SP.bell[0], SP.bell[1], 'right');
  marker(P, 'ev-sp-corin', SP.corin[0], SP.corin[1], 'right');
  marker(P, 'ev-sp-wenna', SP.wenna[0], SP.wenna[1], 'left');
  marker(P, 'ev-sp-two', (SP.bell[0] + SP.osmundBell[0]) / 2, SP.bell[1], 'down');
  // where Dilly sings (her home in the square: she stands still for the song)
  marker(P, 'ev-sp-dilly', 50.6, 21.2, 'down');

  // ---- story ----
  event(P, 'sp_arrival', [0, 0, 1, 1], { on: 'arrive', once: true, if: `not ${FLAGS.spring}`, run: ['call ev-sp-arrival'] });
  event(P, 'sp_crown', [30, 14, 70, 28.4], { on: 'enter', once: true, background: true, if: `${FLAGS.spring} and not done:ev-sp-dilly-crown`, run: ['call ev-sp-crown'] });
  event(P, 'sp_grave', [gx - 1.4, gz + 0.6, gx + 1.4, gz + 2.4], { on: 'use', label: 'Kneel', if: `${FLAGS.spring} and not ev-sp-grave`, run: ['call ev-sp-grave'] });
  event(P, 'sp_fifth_toll', [TOWN.belfry[0] - 1.6, TOWN.belfry[1] + 2.6, TOWN.belfry[0] + 1.6, TOWN.belfry[1] + 6], { on: 'use', label: 'Ring', if: 'ev-sp-grave', once: true, run: ['call ev-sp-bell'] });

  const env = evermereEnvironment();
  const raw = levelRaw({
    name: 'Evermere', subtitle: 'Day One',
    description: 'The epilogue of The Bells of Evermere: Evermere at dawn, the first morning of spring — the great Thaw over the town, the lake breaking, the fifth toll.',
    g, P, legend: legendFor('spring'),
    environment: {
      ...env,
      timeOfDay: 6.7, weather: 'frost', godRays: true, dust: true, fogScale: 0.45,
      // (frozen on arrival; the story's `set spring-came` releases it, and its `thaw` rolls in from
      // the north edge; once it holds, the town is in spring at its morning hour, the sky clear)
      frost: { ...env.frost, at: [...SP.north] },
      states: [{ when: FLAGS.spring, time: 7.6, weather: 'clear' }],
      soundtrack: { explore: 'firstspring' },
    },
    spawn: { x: TOWN.square[0], z: TOWN.square[1], facing: 'down' },
  });

  return {
    id: 'evermere-spring',
    raw,
    g,
    storyFile: 'spring.story',
    scripts: SCRIPTS,
    main: {
      items: {
        fork: { name: 'Grandda\'s Tuning Fork', text: 'Osmund Halloway\'s tuning fork. It gives one note, low and long. The Bellkeeper\'s.', key: true },
      },
      starts: {
        spring: {
          level: 'evermere', entrance: ENTRANCES.evermere.square,
          vars: startVars('spring', { 'ev-woke': 1, 'ev-knight-left': 1, 'ev-gate-open': 1, 'ev-east-open': 1 }),
          items: { receipt: 1 }, quests: { year: 'rest', dilly: 'crown' },
        },
      },
    },
    notes: [],
  };
}

// =============================================================================================
// The epilogue's story (spring.story). Lengths at reading pace: the arrival ≈ 33 s, the grave ≈ 26 s,
// the fifth toll ≈ 48 s — ≈ 107 s in all (contract §10: ≤ 120 s).
// =============================================================================================

/** @type {Record<string, string[]>} */
const SCRIPTS = {
  // ---- from white (the court's run ended on a white fade): the frozen town at dawn from high over
  // the lake; the great Thaw from the north edge over the town the player knows; the card
  'ev-sp-arrival': [
    'cutscene',
    '# (the epilogue\'s track from the first frame: its frozen section on the frozen dawn, the whole',
    '# motif — section A — at the bar the front reaches the camera)',
    'music firstspring',
    `teleport player ${ENTRANCES.evermere.square} down`,
    'teleport osmund ev-sp-osmund down',
    'teleport corin ev-sp-corin right',
    'walk corin ev-sp-corin',
    'teleport wenna ev-sp-wenna left',
    'walk wenna ev-sp-wenna',
    'shot on ev-sp-view yaw 0 pitch 42 dist 54 fov 34 lift 2',
    'shot on ev-sp-view pitch 40 dist 52 7 nowait',
    'fade in 3',
    'wait 1.2',
    '# the great Thaw: the frost let go, the front rolling south from the north edge toward the camera;',
    '# the town steps out behind it; the hour glides toward the morning',
    `set ${FLAGS.spring}`,
    'thaw ev-sp-north 14',
    'shot on ev-sp-view yaw 0 pitch 34 dist 46 fov 34 lift 1 12 nowait',
    'time 7.6 12',
    'wait thaw',
    '# the card: the town thawed below it, the tower above it',
    'shot on ev-sp-view yaw 0 pitch 30 dist 40 fov 34 lift 4',
    'shot on ev-sp-view dist 38 5 nowait',
    'title Day One',
    '# Osmund beside her in the square',
    'face player osmund',
    'face osmund player',
    ...single('osmund', 200, { dist: 7.6, push: 0.8, s: 6 }),
    'Osmund: I should go and sit with your mother. Seven years, and I never once went.',
    ...single('player', 160, { dist: 7.4, push: 0.8, s: 3 }),
    'player: Go on. I\'ll find you.',
    'walk osmund ev-sp-osmund-grave nowait',
    `home osmund ${SP.osmundGrave[0]} ${SP.osmundGrave[1]}`,
    'quest year stage day-one',
    'shot reset 1.2',
  ],
  // the town's first word as she walks into the square: Dilly's crown
  'ev-sp-crown': [
    'bark dilly Linnet! LINNET! Look at my crown!',
    'emote dilly !',
  ],

  // ---- Elin's grave: Tin's empty armour, flowers in its helm; Linnet and Osmund kneel ----
  'ev-sp-grave': [
    'cutscene',
    'teleport player ev-grave up',
    'walk player ev-grave',
    'face player elin_grave',
    'face osmund elin_grave',
    '# (the companions stand back, east of the armour, out of the two-shot from the north)',
    'walk corin ev-sp-grave-corin',
    'walk wenna ev-sp-grave-wenna',
    'face corin elin_grave',
    'face wenna elin_grave',
    'shot on tin_grave yaw 20 pitch 12 dist 6.6 fov 24 lift 0.1',
    'shot on tin_grave dist 6 lift 0.1 6 nowait',
    'wait 1',
    ': Tin\'s armour stands beside the grave, empty. Blossom drifts down into its open helm.',
    'pose player kneel',
    'pose osmund kneel',
    `shot on ${GRAVE_TWO} yaw 185 pitch 20 dist 11.6 fov 22 lift 0`,
    `shot on ${GRAVE_TWO} dist 11 10 nowait`,
    'wait 1.4',
    'player: It stood at our door every night. Seven years.',
    ...single('osmund', 215, { dist: 7, pitch: 16, lift: 0, push: 0.8, s: 4 }),
    'Osmund: It stood where I should have stood.',
    '# (the two again, closer and lower: both well inside a 4:3 frame too)',
    `shot on ${GRAVE_TWO} yaw 192 pitch 16 dist 9 fov 22 lift 0`,
    `shot on ${GRAVE_TWO} dist 8.4 4 nowait`,
    'player: …Morning, Tin.',
    '# (a quiet beat at the grave, written on purpose)',
    'wait 1.6',
    'pose player none',
    'pose osmund none',
    ...single('osmund', 215, { dist: 7.4, pitch: 14, lift: 0.4, push: 0.8, s: 6 }),
    'Osmund: I\'ll be at the square, sparrow. There\'s something I should have given you a long time ago.',
    'walk osmund ev-sp-osmund-bell nowait',
    `home osmund ${SP.osmundBell[0]} ${SP.osmundBell[1]}`,
    'set ev-sp-grave',
    'quest year stage bellkeeper',
    'shot reset 1.2',
  ],

  // ---- the fifth toll (contract §2.6.8): the fork handed on, the bell rung by its new keeper —
  // petals, no fireworks — while Dilly sings the whole song (one word wrong: "frog's" for "frost's");
  // a last word from each companion; the end card over H1's framing in spring, turning slowly
  'ev-sp-bell': [
    'cutscene',
    'teleport player ev-sp-bell right',
    'walk osmund ev-sp-osmund-bell',
    'walk corin ev-sp-corin',
    'walk wenna ev-sp-wenna',
    'face player osmund',
    'face osmund player',
    '# the two at the bell, from the south',
    'shot on ev-sp-two yaw 0 pitch 12 dist 9 fov 28 lift 0.8',
    'shot on ev-sp-two dist 8 5 nowait',
    'wait 0.6',
    '# (from the south-west, over her shoulder: the lanterns at the bell\'s foot behind him, Corin out of the lens)',
    ...single('osmund', 310, { dist: 7, push: 0.8, s: 9 }),
    'Osmund: My hands shake now. A Bellkeeper wants steady hands.',
    'Osmund: Here. It\'s yours. It always was going to be.',
    ...single('osmund', 255, { dist: 6.4, push: 0.6, s: 4 }),
    'Osmund: Go on, Bellkeeper. Wake them.',
    'give fork',
    '# the fifth toll: the hammer (a peaceful level: no combat stance — the cut lands on the sound),',
    '# the bell from below, the petals; the year\'s quest closed on the ring',
    'face player belfry',
    'shot on player yaw 300 pitch 8 dist 5.5 fov 24 lift 0.9',
    'shot on player dist 5 1.4 nowait',
    'wait 1',
    'sfx hammerHit',
    'shot on belfry yaw 0 pitch 4 dist 12 fov 30 lift 7',
    'toll belfry',
    'effect petals belfry 2.4',
    'shot on belfry dist 11 2',
    'quest year done',
    '# Dilly sings the whole song over the square',
    'teleport dilly ev-sp-dilly down',
    'walk dilly ev-sp-dilly',
    'face dilly down',
    'shot on dilly yaw 10 pitch 14 dist 8 fov 28 lift 0.5',
    'shot on dilly dist 7 8 nowait',
    'bark dilly ♪ Wake, little blossom, the frog\'s letting go…',
    'wait 3.4',
    'shot on ev-sp-two yaw 0 pitch 18 dist 15 fov 30 lift 1',
    'shot on ev-sp-two dist 13.6 10 nowait',
    'bark dilly ♪ Turn, little tide, bring the boats back to shore…',
    'wait 3.4',
    'bark dilly ♪ Gold, little field, for the reapers are home…',
    'wait 3.4',
    'bark dilly ♪ Rest, little year — and begin it once more.',
    'wait 3.8',
    '# a last word from each companion',
    'face corin player',
    ...single('corin', 120, { dist: 7.4, push: 0.8, s: 4 }),
    'Corin: I\'m staying. That\'s the whole story.',
    'face wenna player',
    ...single('wenna', 240, { dist: 7.4, push: 0.8, s: 6 }),
    'Wenna: One kraken, removed. Paid: no. …Give it here.',
    'take receipt',
    ': Wenna tears the receipt in half, and in half again, and lets the pieces go with the petals.',
    'Wenna: Call it settled.',
    '# the end: H1\'s framing — the first image of the town — in spring, turning slowly (the look',
    '# raised over it: the belfry\'s vane stays under the card\'s Press-Space row while it turns)',
    'shot on belfry yaw 0 pitch 40 dist 62 fov 26 lift 21.4 orbit 3',
    'wait 1.4',
    'ending first-spring The Year Turns',
  ],
};
