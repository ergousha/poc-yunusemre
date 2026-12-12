/**
 * The Bells of Evermere — what the campaign's generator shares (tools/make-bells-of-evermere.mjs;
 * docs/contracts/EVERMERE_CAMPAIGN.md). The lead author owns this file; each level has a module of
 * its own beside it, owned by that level's author (§4: forge / evermere / spring the lead's,
 * blossomwood / saltcombe / amberfield author-regions', rimeholt / bellcourt author-finale's), so
 * three authors can work at once: **no level's code lives in another level's file.**
 *
 * ## The level module API (tools/evermere/<module>.mjs)
 *
 *   export function build() → LevelBuild
 *
 *   LevelBuild = {
 *     id         the level id: the file `levels/<id>.json` (a chapter variant's base is named in
 *                CHAPTERS: `evermere-spring` is `evermere`'s)
 *     raw        the level before `normalizeLevel` (`levelRaw()` assembles it)
 *     g          its grid (`createGrid`): the generator's own path mask and street lines (`PATHS`)
 *                for the strict level checks
 *     storyFile  its story file's name (`blossomwood.story`; listed in STORY_FILES)
 *     scripts    that file's scripts: id → lines, the ids prefixed per level (one namespace across
 *                the files: FLAG_PREFIX)
 *     main       optional: its part of story/main.json — { vars, items, quests, actors, scripts,
 *                events, starts }; merged after this file's MAIN in STORY_FILES order (a name
 *                declared twice is an error of the generator)
 *     notes      what the stub leaves to its author (the generator prints them with --notes)
 *   }
 *
 * A module builds its terrain on `createGrid` / `createPlacer` (tools/lib/levelgen.mjs) with the
 * helpers below, its villagers from CAST, its cutscenes with the shot helpers, and its toll scene
 * with the shared `toll-shot` (SHARED_SCRIPTS: the level names its bell `belfry` and the landmark
 * the front rolls toward `toll-landmark`).
 *
 * ## Shared names (the levels rely on them)
 *
 *   flags      FLAGS (contract §2.5): set-out, bell-waking, bell-tides, bell-harvest, bell-rest,
 *              crown-broken, spring-came; corin-joined, wenna-joined, tin-joined. Each level's own
 *              flags and script ids carry its prefix (FLAG_PREFIX).
 *   entrances  ENTRANCES: Evermere's forge-door / west-road / south-road / east-road / north-gate /
 *              square; every region's `entry` (its south edge); Rimeholt's `court-doors`; the forge's
 *              front-door and forge-hearth.
 *   objects    every region's (and the hub's) bell is the object `belfry`; the Bell Court's Hush
 *              Bell is `hush_bell`; the companions' villagers are `corin`, `wenna`, `tin` (Evermere's
 *              knight at the forge door `tin_door`), every one with its actor.
 *   markers    `toll-landmark` (south of the belfry: the toll shot's second look) on every level
 *              with a toll.
 *
 * ## Helpers for the scenes (the lead's, stable)
 *
 *   single(who, yaw, o)   a single: a cut to the speaker and a push under its line (two lines);
 *                         `lift` is the look's height above the actor's chest — 0.3–0.4 frames a
 *                         face above the dialog window, 0 a child's
 *   tollShot(o)           the toll shot's lines with a level's own numbers (the bell's height
 *                         `lift`, `dist`, `yaw`, `heroYaw`, `landmark`, `seconds`; `landmarkShot:
 *                         false` ends on the crane); SHARED_SCRIPTS `toll-shot` is it with the
 *                         defaults (`call toll-shot`)
 *   memory-in / -out      shared scripts: a memory's white veil and chime, and back
 *   KNIGHT, EMPTY_ARMOUR  the Hushguard as villagers (statues; Tin's armour after the crown)
 *
 * A trap: tools/lib/levelgen.mjs's `WATER` holds `e`, which this legend makes fallen leaves — the
 * grid's `isWater` / `fill` helpers treat an `e` tile as water (the game and the checks read the
 * legend and do not).
 *
 * Deterministic: randomness only through RNG / hash2 / fbm2 (src/engine/utils/math.js).
 */
import { LEVEL_FORMAT, LEVEL_VERSION, defaultLegend, levelToChar } from '../../src/engine/level/LevelFormat.js';
import { OBJECT_TYPES } from '../../src/engine/level/ObjectCatalog.js';
import { CAMPAIGN_FORMAT } from '../../src/game/campaign/CampaignFormat.js';
import { fbm2 } from '../../src/engine/utils/math.js';
import { createPlacer, canonicalObject, r2, r3, S_ } from '../lib/levelgen.mjs';
import { bridgeDeckY } from '../lib/levelcheck.mjs';

/** @import { Level, LevelObject, TileDef } from '../../src/engine/level/types.js' */
/** @typedef {ReturnType<typeof import('../lib/levelgen.mjs').createGrid>} Grid */
/** @typedef {ReturnType<typeof createPlacer>} Placer */
/**
 * @typedef {object} LevelBuild
 * @property {string} id
 * @property {any} raw
 * @property {Grid} g
 * @property {string} storyFile
 * @property {Record<string, string[]>} scripts
 * @property {Record<string, any>} [main]
 * @property {string[]} [notes]
 */

export const NAME = 'bells-of-evermere';
export const DIR = `public/campaigns/${NAME}`;
export const GENERATOR = 'tools/make-bells-of-evermere.mjs';

// =============================================================================================
// The legend: the default tiles, the season textures (src/engine/pixel/textures/names.js
// SEASON_TEXTURE_NAMES, frozen by the foundation) as custom characters, the border `T` per season
// =============================================================================================

/** The season textures as tile characters (the same in every level file). @type {Record<string, TileDef>} */
const SEASON_TILES = {
  // spring: young grass, grass strewn with blossom
  y: { top: 'spring_grass', side: 'cliff', lip: 'spring_grass_side', walkable: true },
  Y: { top: 'blossom_grass', side: 'cliff', lip: 'spring_grass_side', walkable: true },
  // autumn: grass, stubble, fallen leaves
  a: { top: 'autumn_grass', side: 'cliff', lip: 'autumn_grass_side', walkable: true },
  u: { top: 'stubble', side: 'dirt_side', walkable: true },
  e: { top: 'fallen_leaves', side: 'dirt_side', lip: 'autumn_grass_side', walkable: true },
  // the coast: limestone, its cliffs (blocked), the cove's sand
  l: { top: 'limestone', side: 'limestone_cliff', walkable: true },
  L: { top: 'limestone', side: 'limestone_cliff', walkable: false },
  z: { top: 'cove_sand', side: 'limestone_cliff', walkable: true },
  // streets: slate and frosted cobbles
  q: { top: 'slate_cobble', side: 'stone_wall', walkable: true },
  r: { top: 'frost_cobble', side: 'stone_wall', walkable: true },
  // winter: snow, a trodden snow path, ice (the cliffs blocked)
  n: { top: 'snow_top', side: 'snow_side', walkable: true },
  N: { top: 'snow_top', side: 'snow_side', walkable: false },
  h: { top: 'snow_path', side: 'snow_side', walkable: true },
  i: { top: 'ice_top', side: 'ice_cliff', walkable: true },
  I: { top: 'ice_top', side: 'ice_cliff', walkable: false },
};

/**
 * The border `T` by season: the blocked ground the game scatters the border's trees on (the season
 * package picks the kinds; `T` keeps its meaning, only its ground changes).
 * @type {Record<string, TileDef>}
 */
const BORDER = {
  spring: { top: 'spring_grass', side: 'cliff', lip: 'spring_grass_side', walkable: false },
  summer: { top: 'limestone', side: 'limestone_cliff', walkable: false },
  autumn: { top: 'autumn_grass', side: 'cliff', lip: 'autumn_grass_side', walkable: false },
  winter: { top: 'snow_top', side: 'snow_side', walkable: false },
};

/**
 * A level's legend: the default tiles, every season tile, `T` on the season's ground and, in winter,
 * stairs cut in ice.
 * @param {'spring'|'summer'|'autumn'|'winter'} season
 * @returns {Record<string, TileDef>}
 */
export function legendFor(season) {
  const L = defaultLegend();
  for (const [ch, def] of Object.entries(SEASON_TILES)) L[ch] = { ...def };
  L.T = { ...BORDER[season] };
  if (season === 'winter') {
    for (const [ch, dir] of /** @type {[string, 'N'|'S'|'E'|'W'][]} */ ([['^', 'N'], ['v', 'S'], ['>', 'E'], ['<', 'W']])) {
      L[ch] = { top: 'snow_path', side: 'ice_cliff', riser: 'ice_cliff', stairs: dir, walkable: true };
    }
  }
  return L;
}
/** Every season tile character (coverage: each texture of SEASON_TEXTURE_NAMES in some legend). */
export const SEASON_CHARS = Object.keys(SEASON_TILES);
/** Blocked ground characters (cliffs, borders). */
export const ROCK = new Set(['T', 'x', 'L', 'N', 'I']);

// =============================================================================================
// Grid and placer helpers
// =============================================================================================

/** Signed smooth noise in [-amp, amp] along one axis. */
export const wob = (t, seed, amp = 1, freq = 0.17) => (fbm2(t * freq, seed * 0.37, { seed, octaves: 3 }) - 0.5) * 2.4 * amp;

/** A placer (tools/lib/levelgen.mjs `createPlacer`). @param {Grid} g */
export function placer(g) {
  return createPlacer(g);
}

/**
 * The placer of a finished level for `checkLevel` (as `placerFromLevel`, with the generator's own
 * grid): its objects, the bridges with their deck height, the sightlines.
 * @param {Grid} g @param {Level} level
 */
export function placerOfLevel(g, level) {
  const P = placer(g);
  for (let o of level.objects) {
    if (o.type === 'bridge') {
      if (o.deckY == null) o = { ...o, deckY: bridgeDeckY(g, level, o) };
      P.BRIDGES.push({ o, pier: false, name: o.id });
    }
    P.objects.push(o);
    P.usedIds.add(o.id);
    const def = OBJECT_TYPES[o.type];
    if (def.kind === 'prop' || o.type === 'npc') P.reserve(o);
    if (o.type === 'waterfall') P.FALLS.push(o);
  }
  for (const o of P.objects) {
    if (o.type === 'npc') P.view(o.x, o.z, 3, 9);
    else if (o.type === 'house') { const d = P.doorOf(o); P.view(d.x, d.z - 1, 2.5, 8.5); }
    else if (o.type === 'well' || o.type === 'campfire' || o.type === 'signpost') P.view(o.x, o.z, 2, 4.5);
  }
  return P;
}

/**
 * Fill tiles [i0, i1] × [j0, j1] (inclusive) with a char and / or a level, skipping locked tiles.
 * @param {Grid} g
 * @param {number} i0 @param {number} j0 @param {number} i1 @param {number} j1
 * @param {string|null} ch @param {number|null} lvl
 * @param {{ lock?: boolean, force?: boolean }} [o]
 */
export function fill(g, i0, j0, i1, j1, ch, lvl, { lock = false, force = false } = {}) {
  g.rect(i0, j0, i1, j1, (i, j) => { if (force || !g.isLocked(i, j)) g.set(i, j, ch, lvl, { lock }); });
}

/**
 * A blocked ring round the map (`ch`, `rise` levels above the ground inside it), `n` tiles deep,
 * open where `gaps` (tile rects [i0, j0, i1, j1], inclusive) say: the roads out.
 * @param {Grid} g
 * @param {string} ch
 * @param {{ n?: number, rise?: number, gaps?: [number, number, number, number][] }} [o]
 */
export function borderRing(g, ch, { n = 2, rise = 0, gaps = [] } = {}) {
  const inGap = (i, j) => gaps.some(([i0, j0, i1, j1]) => i >= i0 && i <= i1 && j >= j0 && j <= j1);
  for (let j = 0; j < g.D; j++) {
    for (let i = 0; i < g.W; i++) {
      if (!(i < n || j < n || i >= g.W - n || j >= g.D - n) || inGap(i, j)) continue;
      const ii = Math.min(Math.max(i, n), g.W - n - 1);
      const jj = Math.min(Math.max(j, n), g.D - n - 1);
      g.set(i, j, ch, g.L(ii, jj) + rise, { lock: true });
    }
  }
}

// ---- object helpers (the catalog's fields, readable call sites) ----------------------------------

/**
 * A house (front = local +Z; `rot` turns it); Evermere's houses carry icicles while frozen.
 * @param {Placer} P
 * @param {string} id @param {string} name @param {number} x @param {number} z
 * @param {Record<string, any>} o the house's opts over these defaults
 * @param {{ rot?: number, light?: boolean, text?: string|string[], when?: string, unless?: string }} [f]
 */
export function house(P, id, name, x, z, o, { rot = S_, light = false, text = [], when, unless } = {}) {
  const obj = P.add('house', {
    id, x, z, rotation: r3(rot), name, light, text: [].concat(text),
    opts: { width: 5, depth: 3.5, stories: 1, wall: 'timber_frame', upperWall: '', roof: 'roof_slate', chimney: true, shutters: true, sign: false, doorHood: false, woodpile: false, gableFront: false, seed: P.nextSeed(), ...o },
    ...story({ when, unless }),
  });
  const d = P.doorOf(obj);
  P.keepClear(d.x, d.z, 1.1, `door of ${id}`);
  return obj;
}
/** @param {Placer} P @param {string} kind @param {number} x @param {number} z @param {number} height @param {Record<string, any>} [extra] */
export const tree = (P, kind, x, z, height, extra = {}) => P.add('tree', { x, z, collider: true, opts: { kind, height: r2(height), seed: P.nextSeed(), ...extra } });
/** @param {Placer} P @param {number} x @param {number} z @param {number} size @param {string} [stone] @param {{ id?: string, when?: string, unless?: string }} [f] */
export const rock = (P, x, z, size, stone, { id, when, unless } = {}) => P.add('rock', { id, x, z, opts: { size: r2(size), seed: P.nextSeed(), ...(stone ? { stone } : {}) }, ...story({ when, unless }) });
/** @param {Placer} P @param {string|null} id @param {number} x @param {number} z @param {string} kind @param {string} stone @param {number} height @param {number} width @param {number} [rot] @param {{ when?: string, unless?: string }} [f] */
export const crag = (P, id, x, z, kind, stone, height, width, rot = 0, f = {}) => P.add('crag', { id: id ?? undefined, x, z, rotation: r3(rot), opts: { kind, stone, height, width, seed: P.nextSeed() }, ...story(f) });

/**
 * A belfry (contract §5.3): the bell the story rings (`toll <id>`).
 * @param {Placer} P @param {string} id @param {number} x @param {number} z
 * @param {string} kind town | shrine | lighthouse | abbey | citadel | hush
 * @param {{ height?: number, bell?: 'bronze'|'black', lantern?: boolean, when?: string, unless?: string }} [o]
 */
export function belfry(P, id, x, z, kind, { height = 9, bell = 'bronze', lantern = false, when, unless } = {}) {
  P.keepClear(x, z + 2.5, 2, `belfry ${id}`);
  return P.add('belfry', { id, x, z, opts: { kind, height, bell, lantern, seed: P.nextSeed() }, ...story({ when, unless }) });
}
/**
 * A ship (contract §5.3): locked in the ice while the level is frozen.
 * @param {Placer} P @param {string} id @param {number} x @param {number} z @param {string} kind cog | sloop | rowboat
 * @param {number} rot @param {{ frozen?: boolean, sails?: 'furled'|'set' }} [o]
 */
export const ship = (P, id, x, z, kind, rot, { frozen = true, sails = 'furled' } = {}) => P.add('ship', { id, x, z, rotation: r3(rot), opts: { kind, frozen, sails, seed: P.nextSeed() } });
/**
 * A monument (contract §5.3): grave, statue, cairn, chime, brazier (`fire`), lantern (`lit`).
 * @param {Placer} P @param {string|null} id @param {number} x @param {number} z @param {string} kind
 * @param {{ fire?: 'warm'|'cold'|'out', lit?: boolean, rot?: number, when?: string, unless?: string }} [o]
 */
export function monument(P, id, x, z, kind, { fire, lit, rot, when, unless } = {}) {
  return P.add('monument', {
    id: id ?? undefined, x, z, ...(rot != null ? { rotation: r3(rot) } : {}),
    opts: { kind, seed: P.nextSeed(), ...(fire ? { fire } : {}), ...(lit != null ? { lit } : {}) },
    ...story({ when, unless }),
  });
}
/**
 * A piece of the forge's furniture (contract §5.3; an interior type).
 * @param {Placer} P @param {string} id @param {number} x @param {number} z @param {string} kind forge | anvil | bellows | mould | rack | bellblank
 * @param {number} [rot]
 */
export const smithy = (P, id, x, z, kind, rot = 0) => P.add('smithy', { id, x, z, rotation: r3(rot), opts: { kind, seed: P.nextSeed() } });

/**
 * A villager (catalog `npc`; `o`: its fields — facing, wander, behaviour, actor, spec, talk, when …).
 * @param {Placer} P @param {string} id @param {string} name @param {string} preset @param {number} x @param {number} z
 * @param {string} color the name plate's colour @param {string[]} dialogue @param {Record<string, any>} [o]
 */
export const npc = (P, id, name, preset, x, z, color, dialogue, o = {}) => P.npc(id, name, preset, x, z, color, dialogue, o);
/**
 * An enemy group.
 * @param {Placer} P @param {string} id @param {string} kind @param {number} count @param {number} level
 * @param {number} x @param {number} z @param {number} radius @param {Record<string, any>} [extra] elite, swarm, name, when, unless …
 */
export const enemy = (P, id, kind, count, level, x, z, radius, extra = {}) => P.enemy(id, kind, count, level, x, z, radius, extra);
/**
 * A boss group: one foe, its arena and gate relative to its home (COMBAT.md §14).
 * @param {Placer} P @param {string} id @param {string} kind @param {number} level @param {number} x @param {number} z
 * @param {{ minX: number, maxX: number, minZ: number, maxZ: number }} arena
 * @param {[number, number, number, number]} gate
 * @param {Record<string, any>} [extra] name, when …
 */
export const boss = (P, id, kind, level, x, z, arena, gate, extra = {}) => P.enemy(id, kind, 1, level, x, z, 1, { arena: { ...arena }, gate: [...gate], ...extra });
/**
 * A treasure chest (its front stays clear).
 * @param {Placer} P @param {string} id @param {number} x @param {number} z
 * @param {{ rot?: number, gold?: number, potions?: number, upgrade?: string, when?: string, unless?: string }} [o]
 */
export function chest(P, id, x, z, { rot = S_, gold = 0, potions = 0, upgrade = 'none', when, unless } = {}) {
  const o = P.chest(id, x, z, { rotation: rot, gold, potions, upgrade });
  Object.assign(o, story({ when, unless }));
  return o;
}
/** A waystone. @param {Placer} P @param {string} id @param {string} name @param {number} x @param {number} z */
export const waystone = (P, id, name, x, z) => P.waystone(id, name, x, z);
/**
 * A story event over the rect [x0, x1) × [z0, z1).
 * @param {Placer} P @param {string} id @param {[number, number, number, number]} rect @param {Record<string, any>} fields on, if, once, run, label, group, background …
 */
export const event = (P, id, [x0, z0, x1, z1], fields) => P.add('event', { id, minX: x0, maxX: x1, minZ: z0, maxZ: z1, ...fields });
/**
 * A named spot for the scripts (`mk_<name>`).
 * @param {Placer} P @param {string} name @param {number} x @param {number} z @param {string} [facing]
 */
export const marker = (P, name, x, z, facing = 'down') => P.add('marker', { id: `mk_${name.replace(/-/g, '_')}`, x, z, name, facing });
/**
 * A region (the HUD's place name).
 * @param {Placer} P @param {string} id @param {string} name @param {string} sub
 * @param {[number, number, number, number]} rect [minX, minZ, maxX, maxZ] @param {string} [banner]
 */
export const region = (P, id, name, sub, [minX, minZ, maxX, maxZ], banner = '') => P.add('region', { id, minX, maxX, minZ, maxZ, name, sub, minY: null, banner });
/**
 * An exit to another level (a walk exit at the map's edge, or a Space exit: a door).
 * @param {Placer} P @param {string} id @param {[number, number, number, number]} rect [minX, minZ, maxX, maxZ]
 * @param {string} to @param {string} entrance
 * @param {{ mode?: 'walk'|'use', label?: string, requires?: string, locked?: string[], when?: string, unless?: string }} [o]
 */
export function exit(P, id, [minX, minZ, maxX, maxZ], to, entrance, { mode = 'walk', label = 'Enter', requires = '', locked = [], when, unless } = {}) {
  return P.add('exit', { id, minX, maxX, minZ, maxZ, to, entrance, mode, label, requires, locked: [...locked], ...story({ when, unless }) });
}
/** An arrival point. @param {Placer} P @param {string} id @param {string} name @param {number} x @param {number} z @param {string} facing */
export const entrance = (P, id, name, x, z, facing) => P.add('entrance', { id, x, z, name, facing });
/**
 * A particle area.
 * @param {Placer} P @param {string} preset @param {number} x @param {number} z @param {[number, number, number]} size @param {number} count
 * @param {number} [dy] @param {Record<string, any>} [extra] id, when, unless
 */
export const emitter = (P, preset, x, z, size, count, dy = 1.2, extra = {}) => P.emit(preset, x, z, size, count, dy, extra);

/** The story fields that are set (no empty `when` / `unless` in the files). @param {{ when?: string, unless?: string }} f */
function story({ when, unless }) {
  return { ...(when ? { when } : {}), ...(unless ? { unless } : {}) };
}

/**
 * A level as the generator writes it (before `normalizeLevel`): its rows from the grid, its
 * objects in their canonical key order.
 * @param {{ name: string, subtitle: string, description: string, g: Grid, P: Placer, legend: Record<string, TileDef>,
 *   environment: Record<string, any>, spawn: { x: number, z: number, facing: string }, water?: Record<string, any>, waterLevel?: number }} o
 */
export function levelRaw({ name, subtitle, description, g, P, legend, environment, spawn, water, waterLevel = 0.4 }) {
  const rows = g.rows(levelToChar);
  return {
    format: LEVEL_FORMAT,
    version: LEVEL_VERSION,
    name,
    subtitle,
    author: 'Luminati',
    description: `${description} Generated by ${GENERATOR}.`,
    width: g.W,
    depth: g.D,
    waterLevel,
    water: water ?? { flow: [0, 0.2], reflect: 0.18, neutral: 0.4, glint: 0.4 },
    environment,
    spawn,
    legend,
    tiles: rows.tiles,
    heights: rows.heights,
    objects: P.objects.map(canonicalObject),
  };
}

/**
 * Regions that tile the map in bands from north to south.
 * @param {Placer} P
 * @param {Grid} g
 * @param {string} sub
 * @param {[id: string, name: string, z0: number, z1: number, banner?: string][]} bands
 */
export function bands(P, g, sub, bands) {
  for (const [id, name, z0, z1, banner = ''] of bands) region(P, id, name, sub, [0, z0, g.W, z1], banner);
}

// =============================================================================================
// Shots (`shot on <who> …`): a close-up, a medium shot, a low angle, a crane. `yaw` 0 looks from
// the south (an actor facing up shows its back), 180 from the north (its face); each waits until
// the camera is there (the length 0: a cut)
// =============================================================================================

/** The face: a speaker's line. @param {string} who @param {number} yaw @param {number} [s] */
export const cu = (who, yaw, s = 0.6) => `shot on ${who} yaw ${yaw} pitch 12 dist 9.5 fov 28 lift 0.6 ${s}`;
/** @param {string} who @param {number} yaw @param {number} [s] */
export const ms = (who, yaw, s = 0.8) => `shot on ${who} yaw ${yaw} pitch 16 dist 13 fov 30 lift 0.5 ${s}`;
/** A hero's stance: the camera at chest height, the look raised. @param {string} who @param {number} yaw @param {number} [s] */
export const low = (who, yaw, s = 0.8) => `shot on ${who} yaw ${yaw} pitch 6 dist 10 fov 30 lift 0.2 ${s}`;
/** A high establishing shot over a place. @param {string} on @param {number} [yaw] @param {number} [s] */
export const crane = (on, yaw = 0, s = 0) => `shot on ${on} yaw ${yaw} pitch 46 dist 50 fov 40 lift 0 ${s}`;

/**
 * A single (one speaker, CINEMATIC_CAMPAIGNS §4.3): a cut to `who` from `yaw` (its front ± 40), then
 * a push of `push` units over `s` seconds that runs under the line (`nowait`) — never a line over a
 * parked camera. Two lines: spread them (`...single('corin', 200)`).
 * @param {string} who @param {number} yaw
 * @param {{ dist?: number, pitch?: number, fov?: number, lift?: number, push?: number, s?: number }} [o]
 * @returns {string[]}
 */
export function single(who, yaw, { dist = 8.5, pitch = 12, fov = 28, lift = 0.6, push = 1, s = 4 } = {}) {
  return [`shot on ${who} yaw ${yaw} pitch ${pitch} dist ${dist} fov ${fov} lift ${lift}`, `shot on ${who} dist ${+(dist - push).toFixed(2)} ${s} nowait`];
}

/**
 * The toll shot (contract §2.6), as lines for a level's toll scene: close on the hammer (the wind-up
 * in slow motion) → a cut to the bell from below on the strike → `toll` (the swing, the toll, the
 * gold ring at its mouth), a short gold flash and the Thaw from the belfry → the crane high over it
 * (the front reads as a ring) → a cut to the landmark south of it, the front rolling down the frame
 * toward the camera. The scene sets its bell's flag (before or after these lines: since the Thaw's
 * merge a release waits for the `thaw` of a running scene) and shows its card after them; control comes back with the
 * card gone, the front still rolling. The level names its bell `belfry` and the landmark
 * `toll-landmark` (or passes another). SHARED_SCRIPTS['toll-shot'] is these lines with the
 * defaults; a level whose bell hangs higher or whose hero mark is crowded passes its own numbers.
 * ≈ 11 s with the defaults (+ the card's 4.5 s). With `landmarkShot: false` the lines end on the
 * crane (its 2.4 s move done): the level films what the front passes first (a guardian released)
 * and then its landmark itself — the durations before stay the same (1.3 s to the crane, 2.4 s on
 * it), so a landmark measured for the full shot keeps its distance from the front's radius.
 * @param {{ lift?: number, dist?: number, yaw?: number, heroYaw?: number, landmark?: string, seconds?: number, landmarkShot?: boolean }} [o]
 *   lift: the bell's height over the belfry's foot (the look); dist: the bell shot's distance;
 *   yaw: the bell shot's and the crane's yaw; heroYaw: the hammer close-up's; seconds: the front's
 *   (default: the level's size); landmarkShot: end with the landmark shot (true) or on the crane
 * @returns {string[]}
 */
export function tollShot({ lift = 6, dist = 12, yaw = 0, heroYaw = 100, landmark = 'toll-landmark', seconds = 0, landmarkShot = true } = {}) {
  const lines = [
    '# the hammer: a close-up from the east side, the tower beside it (every ring point stands 3.4–4.2 u',
    '# south of its bell: a camera north of the player would stand in the belfry); her whole figure',
    '# above the letterbox, the hammer raised in frame; the wind-up slowed',
    `shot on player yaw ${heroYaw} pitch 16 dist 5.6 fov 28 lift 0.2`,
    'face player belfry',
    'shot on player dist 5.2 1.4 nowait',
    'pose player ready',
    'slowmo 0.5 0.2',
    'wait 0.9',
    '# the strike: the sound, then a cut to the bell from below as it swings — the toll, its ring, a',
    '# short gold flash (never white on snow), and the Thaw leaves the belfry',
    'sfx hammerHit',
    'pose player none',
    'slowmo 1 0.1',
    `shot on belfry yaw ${yaw} pitch 4 dist ${dist} fov 32 lift ${lift}`,
    'toll belfry',
    'flash gold 0.15',
    `thaw belfry${seconds ? ` ${seconds}` : ''}`,
    `shot on belfry dist ${dist - 1} 1.3`,
    '# the crane: high over the belfry, where the front reads as a ring',
    `shot on belfry yaw ${yaw} pitch 60 dist 46 fov 40 lift 0 2.4`,
  ];
  if (!landmarkShot) return lines;
  return [
    ...lines,
    '# the landmark south of it: the front rolls from the top of the frame to the bottom, toward the lens',
    `shot on ${landmark} yaw ${yaw} pitch 28 dist 24 fov 34 lift 0`,
    `shot on ${landmark} dist 22 3.4 nowait`,
    'wait 3.4',
  ];
}

// =============================================================================================
// The cast (contract §2.4): the player, the companions (villagers of every level they appear on —
// the same actor; gated `when: <x>-joined` after the level they join on), the others
// =============================================================================================

/** Linnet Halloway, the player (campaign.json `player`): a bell-founder's apprentice. */
export const PLAYER = {
  name: 'Linnet', preset: 'villager', kit: 'bellwarden',
  spec: {
    female: true, hair: 'hairRed', hairStyle: 'ponytail', eyes: 'green', weapon: 'hammer',
    outfit: { top: '#6e4a32', bottom: '#3a3640', accent: 'brown', style: 'tunic', shirt: 'cream' },
    gear: { apron: '#5a3a24', gloves: '#3a2a1e', boots: 'brown', hammerGlow: true },
  },
};

/** The companions: id → their villager's fields; `cls` the class they join as, `flag` their join flag. */
export const COMPANIONS = {
  corin: {
    // (a poacher's moss hood and cape, fur-trimmed: the red is Linnet's alone)
    name: 'Corin', preset: 'hunter', portraitColor: '#9cc06a', title: 'Poacher of the Blossomwood', cls: 'ranger', flag: 'corin-joined',
    spec: {
      hair: 'hairBrown', hairStyle: 'short', hat: 'hood', hatColor: '#4f6a3a', hoodTrim: '#e8dcc8', weapon: 'bow', eyes: 'brown',
      outfit: { top: '#6a5a3a', bottom: '#3f4a36', accent: 'brown', style: 'tunic', shirt: 'cream' },
      cape: { color: '#4f6a3a', style: 'short', lining: '#2e4428' },
      gear: { quiver: true, boots: 'brown', gloves: 'brown' },
    },
  },
  wenna: {
    name: 'Wenna', preset: 'guard', portraitColor: '#6f9fc8', title: 'Harbour Master of Saltcombe', cls: 'greatshield', flag: 'wenna-joined',
    spec: {
      female: true, skin: 'skinTan', hair: 'hairWhite', hairStyle: 'bun', hat: 'cap', hatColor: '#24324a', weapon: 'greatshield', eyes: 'blue',
      outfit: { top: '#2c3e5a', bottom: '#3a3640', accent: 'gold', style: 'tunic', shirt: 'cream' },
      gear: { boots: 'black', gloves: '#3a2a1e', shield: '#3a5a78', crest: 'anchor' },
      build: 'stout',
    },
  },
  tin: {
    name: 'Tin', preset: 'guard', portraitColor: '#7fd6e6', title: 'The Knight at the Forge Door', cls: 'warden', flag: 'tin-joined',
    // (a smaller knight of the Hushguard's order: the foes package's closest character-sheet match —
    // iron #3d4760 — a shade lighter than the foes' Hushguard sheet, so a statue at the blue hour
    // does not read as a black slab —, the greathelm's T-slit with cyan eyes #7fe0ff glowing in
    // it, a brass belt)
    spec: {
      skin: '#0b0e16', hair: '#0b0e16', hairStyle: 'bald', hat: 'greathelm', hatColor: '#3d4760', weapon: 'spear', eyes: '#7fe0ff', beard: false, blush: false,
      outfit: { top: '#3d4760', bottom: '#2b3245', accent: '#7a5c28', style: 'tabard', shirt: '#3d4760' },
      gear: { pauldrons: true, bracers: true, boots: '#252c3c', gloves: '#2b3245', belt: '#4e3818' },
    },
  },
};

/**
 * The Hushguard as villagers: the knights that stand like statues in Evermere's streets (Tin's
 * armour, frost in the joints — the foes package's Hushguard sheet is the reference look), and the
 * empty armour once the crown is broken (the eye glow out: dark eyes, no weapon). Villagers only —
 * the fighting Hushguard is the enemy kind `hushguard`.
 */
export const KNIGHT = {
  preset: 'guard',
  spec: {
    skin: '#0b0e16', hair: '#0b0e16', hairStyle: 'bald', hat: 'greathelm', hatColor: '#3d4760', weapon: 'spear', eyes: '#7fe0ff', beard: false, blush: false,
    outfit: { top: '#3d4760', bottom: '#2b3245', accent: '#7a5c28', style: 'tabard', shirt: '#3d4760' },
    gear: { pauldrons: true, bracers: true, boots: '#252c3c', gloves: '#2b3245', belt: '#4e3818' },
  },
};
/** Tin's armour after the crown breaks (the epilogue's, at Elin's grave): no light in the helm, no halberd. */
export const EMPTY_ARMOUR = {
  preset: 'guard',
  spec: {
    skin: '#0b0e16', hair: '#0b0e16', hairStyle: 'bald', hat: 'greathelm', hatColor: '#3d4760', weapon: 'none', eyes: '#0b0e16', beard: false, blush: false,
    outfit: { top: '#3d4760', bottom: '#2b3245', accent: '#7a5c28', style: 'tabard', shirt: '#3d4760' },
    gear: { pauldrons: true, bracers: true, boots: '#252c3c', gloves: '#2b3245', belt: '#4e3818' },
  },
};

/** The other people of the story (villagers on the levels named; the actors in MAIN or the levels' `main`). */
export const CAST = {
  osmund: {
    name: 'Osmund', preset: 'elder', portraitColor: '#b8c4d8', title: 'The Bellkeeper',
    spec: { hair: 'hairWhite', hairStyle: 'short', beard: 'full', outfit: { top: '#3e4a66', bottom: '#2a3040', accent: 'brown', style: 'robe', shirt: 'cream' }, gear: { boots: 'brown' } },
  },
  dilly: { name: 'Dilly', preset: 'child', portraitColor: '#f2a0c0', spec: { female: true, hair: 'hairBlonde', hairStyle: 'ponytail', blush: true } },
  agathe: { name: 'Agathe', preset: 'innkeeper', portraitColor: '#e0b070', title: 'The Baker', spec: { female: true, hair: 'hairBrown', hairStyle: 'bun', gear: { apron: 'cream', boots: 'brown' } } },
  nettle: { name: 'Old Nettle', preset: 'elder', portraitColor: '#a8c47a', spec: { female: true, hair: 'hairWhite', hairStyle: 'bun', beard: false } },
  fallow: { name: 'Brother Fallow', preset: 'scholar', portraitColor: '#c8a06a', title: 'Last Monk of Amberfield', spec: { hair: 'hairWhite', hairStyle: 'bald', beard: false, outfit: { top: '#6a4a2e', bottom: '#5a3e26', accent: 'brown', style: 'robe', shirt: 'cream' } } },
  jory: { name: 'Jory', preset: 'farmer', portraitColor: '#8ac0d0', title: 'Of the Patience', spec: { hat: 'none', hair: 'hairBrown', hairStyle: 'short', beard: false, outfit: { top: '#3a5a78', bottom: '#4a4450', accent: 'brown', style: 'vest', shirt: 'cream' } } },
};

/**
 * A companion's villager (its actor, its look; `post`, facing `facing`): on the level it joins on
 * with no condition, on every later level `when: <its join flag>` (so the `rally` can join it there
 * after a start preset) — `extra` overrides (an `unless`, another id).
 * @param {Placer} P @param {keyof typeof COMPANIONS} id @param {number} x @param {number} z
 * @param {{ joined?: boolean, facing?: string, extra?: Record<string, any> }} [o] joined: gate it on its flag
 */
export function companion(P, id, x, z, { joined = true, facing = 'up', extra = {} } = {}) {
  const c = COMPANIONS[id];
  return P.npc(extra.id ?? id, c.name, c.preset, x, z, c.portraitColor, [], {
    facing, wander: 0, speed: 1, behaviour: 'post', actor: id, title: c.title, spec: structuredClone(c.spec),
    ...(joined ? { when: c.flag } : {}), ...Object.fromEntries(Object.entries(extra).filter(([k]) => k !== 'id')),
  });
}

/**
 * A villager of CAST (its actor and look).
 * @param {Placer} P @param {keyof typeof CAST} id @param {number} x @param {number} z @param {Record<string, any>} [o] the npc's fields (facing, wander, behaviour, when, talk …; `id` another object id)
 */
export function castVillager(P, id, x, z, o = {}) {
  const c = /** @type {any} */ (CAST[id]);
  const { id: oid, ...rest } = o;
  return P.npc(oid ?? id, c.name, c.preset, x, z, c.portraitColor, [], {
    facing: 'down', wander: 0.8, speed: 1, behaviour: 'wander', actor: id, ...(c.title ? { title: c.title } : {}), spec: structuredClone(c.spec), ...rest,
  });
}

// =============================================================================================
// Shared names: flags, entrances, chapters, the levels on the campaign plane, the story files
// =============================================================================================

/** The flags every package may rely on (contract §2.5). */
export const FLAGS = Object.freeze({
  setOut: 'set-out', waking: 'bell-waking', tides: 'bell-tides', harvest: 'bell-harvest', rest: 'bell-rest',
  crown: 'crown-broken', spring: 'spring-came', corin: 'corin-joined', wenna: 'wenna-joined', tin: 'tin-joined',
});
/** Each level's prefix for its own flags and script ids (the court's `bc-` is this generator's addition). */
export const FLAG_PREFIX = Object.freeze({
  'halloway-forge': 'ev-', evermere: 'ev-', 'evermere-spring': 'ev-', blossomwood: 'bw-', saltcombe: 'sc-', amberfield: 'af-', rimeholt: 'rh-', 'bell-court': 'bc-',
});
/** The entrances other levels' exits name. */
export const ENTRANCES = Object.freeze({
  forge: { frontDoor: 'front-door', hearth: 'forge-hearth' },
  evermere: { forgeDoor: 'forge-door', west: 'west-road', south: 'south-road', east: 'east-road', north: 'north-gate', square: 'square' },
  region: 'entry',
  rimeholt: { courtDoors: 'court-doors' },
});

/**
 * The levels on the campaign plane (the valley: Evermere in the middle, the Blossomwood west,
 * Saltcombe south, Amberfield east, Rimeholt north and the Bell Court north of it). Placed with gaps
 * sized for the levels' target sizes (contract §3), so no two touch: every exit names an entrance
 * and the world map shows the valley. The forge is a room (unplaced).
 * @type {{ id: string, at: [number, number]|null }[]}
 */
export const LEVELS = [
  { id: 'evermere', at: [200, 200] },
  { id: 'halloway-forge', at: null },
  { id: 'blossomwood', at: [92, 172] },
  { id: 'saltcombe', at: [192, 304] },
  { id: 'amberfield', at: [312, 196] },
  { id: 'rimeholt', at: [212, 64] },
  { id: 'bell-court', at: [220, 0] },
];

/** The chapters (contract §2.5). */
export const CHAPTERS = [
  { id: 'prologue', title: 'Prologue', subtitle: 'The Year That Stopped' },
  { id: 'waking', title: 'Chapter One', subtitle: 'The Bell of Waking', when: FLAGS.setOut },
  { id: 'tides', title: 'Chapter Two', subtitle: 'The Bell of Tides', when: FLAGS.waking },
  { id: 'harvest', title: 'Chapter Three', subtitle: 'The Bell of Harvest', when: FLAGS.tides },
  { id: 'rest', title: 'Chapter Four', subtitle: 'The Bell of Rest', when: FLAGS.harvest },
  { id: 'first-spring', title: 'Epilogue', subtitle: 'Day One', when: FLAGS.rest, levels: { evermere: 'evermere-spring' } },
];

/** The story files in campaign.json's order: main.json, the shared scripts, one file per level. */
export const STORY_FILES = [
  'main.json', 'shared.story', 'forge.story', 'evermere.story', 'blossomwood.story', 'saltcombe.story', 'amberfield.story',
  'rimeholt.story', 'bellcourt.story', 'spring.story',
];

/**
 * The shared flags of each start preset (`starts` in story/main.json: `&story=<preset>`), cumulative
 * (contract: waking `set-out`; tides + `bell-waking`, `corin-joined`; harvest + `bell-tides`,
 * `wenna-joined`; rest + `bell-harvest`, `tin-joined`; court as rest; spring + `bell-rest`,
 * `crown-broken`). A preset cannot set the party: the `rally` events join the companions.
 * @type {Record<string, string[]>}
 */
const PRESET_FLAGS = {
  waking: [FLAGS.setOut],
  tides: [FLAGS.setOut, FLAGS.waking, FLAGS.corin],
  harvest: [FLAGS.setOut, FLAGS.waking, FLAGS.corin, FLAGS.tides, FLAGS.wenna],
  rest: [FLAGS.setOut, FLAGS.waking, FLAGS.corin, FLAGS.tides, FLAGS.wenna, FLAGS.harvest, FLAGS.tin],
  court: [FLAGS.setOut, FLAGS.waking, FLAGS.corin, FLAGS.tides, FLAGS.wenna, FLAGS.harvest, FLAGS.tin],
  spring: [FLAGS.setOut, FLAGS.waking, FLAGS.corin, FLAGS.tides, FLAGS.wenna, FLAGS.harvest, FLAGS.tin, FLAGS.rest, FLAGS.crown],
};

/**
 * A start preset's `vars`: the shared flags of `preset` (1 each) and the level's own.
 * @param {keyof typeof PRESET_FLAGS} preset
 * @param {Record<string, number>} [own]
 * @returns {Record<string, number>}
 */
export function startVars(preset, own = {}) {
  return { ...Object.fromEntries(PRESET_FLAGS[preset].map((f) => [f, 1])), ...own };
}

/**
 * The combat level each shared start preset begins at (`progress` on its `starts` entry, the level
 * the real journey reaches there): set by the generator on story/main.json's shared presets,
 * whichever level module declares them (a module giving one its own `progress` must agree). The
 * finer presets of a level carry their own; draughts stay the campaign's.
 * @type {Record<keyof typeof PRESET_FLAGS, { level: number }>}
 */
export const PRESET_PROGRESS = {
  waking: { level: 3 }, tides: { level: 6 }, harvest: { level: 8 }, rest: { level: 10 }, court: { level: 10 }, spring: { level: 10 },
};

/** campaign.json (contract §5.1). */
export const CAMPAIGN = {
  format: CAMPAIGN_FORMAT,
  version: 1,
  name: 'The Bells of Evermere',
  subtitle: 'A tale of the year that stopped',
  title: { title: 'THE BELLS OF EVERMERE', subtitle: 'A tale of the year that stopped', credit: 'Luminati 2.5D Pixel-Art Engine · three.js' },
  look: 'cinematic',
  player: structuredClone(PLAYER),
  progress: { level: 3, potions: 3 },
  controls: { time: false, weather: false },
  // (the title's backdrop is Evermere in snow; a new journey's opening travels to the forge on black)
  start: { level: 'evermere', entrance: ENTRANCES.evermere.square },
  levels: LEVELS.map((l) => ({ id: l.id, at: l.at })),
  chapters: CHAPTERS,
  story: STORY_FILES,
};

/**
 * story/main.json — what the whole story shares (the levels' modules add their own items, quests,
 * actors and start presets: `LevelBuild.main`).
 */
export const MAIN = {
  quests: {
    year: {
      title: 'The Year That Stopped',
      text: 'Seven winters ago the bells of the valley fell silent and the year stopped turning. Four Season Bells stand at its edges — Waking, Tides, Harvest, Rest — and they have to ring in that order. Grandda\'s hammer will have to do.',
      // (each stage is reached as the bell before it rings: the regions' toll scenes; the last two
      // are the epilogue's)
      stages: [
        { id: 'waking', text: 'The Bell of Waking hangs in the shrine on the hill of the Blossomwood, west along the road from Bell Street. Spring is waiting under the snow there.' },
        { id: 'tides', text: 'The Bell of Tides is in the lighthouse at Saltcombe, south down the gorge road. The town dug the drift out the day the west bell rang.' },
        { id: 'harvest', text: 'The Bell of Harvest hangs in the abbey belfry at Amberfield. The road leaves from the east shore, across the frozen lake.' },
        { id: 'rest', text: 'The Bell of Rest waits at Rimeholt, at the head of the valley, past the Frost Gate. So does Grandda.' },
        { id: 'day-one', text: 'The year has turned, and spring has come to Evermere. Grandda has gone to sit with Mam in the churchyard.' },
        { id: 'bellkeeper', text: 'Grandda is waiting at the square\'s bell.' },
      ],
      goals: [
        { text: 'The Bell of Waking', done: FLAGS.waking },
        { text: 'The Bell of Tides', done: FLAGS.tides },
        { text: 'The Bell of Harvest', done: FLAGS.harvest },
        { text: 'The Bell of Rest', done: FLAGS.rest },
      ],
    },
  },
  // (Linnet speaks as `player:` — campaign.json's player — so she is no actor here)
  actors: {
    corin: { name: COMPANIONS.corin.name, preset: COMPANIONS.corin.preset, portraitColor: COMPANIONS.corin.portraitColor, talk: 'corin' },
    wenna: { name: COMPANIONS.wenna.name, preset: COMPANIONS.wenna.preset, portraitColor: COMPANIONS.wenna.portraitColor, talk: 'wenna' },
    tin: { name: COMPANIONS.tin.name, preset: COMPANIONS.tin.preset, portraitColor: COMPANIONS.tin.portraitColor, talk: 'tin' },
    osmund: { name: CAST.osmund.name, preset: CAST.osmund.preset, portraitColor: CAST.osmund.portraitColor, talk: 'osmund' },
    elin: { name: 'Elin', preset: 'villager', portraitColor: '#f0d8b0' },
  },
  events: [
    // the party (contract §2.4): a companion who has joined but is not in the party — a start preset
    // (which cannot set the party) — joins on arrival; Tin never again once the crown is broken
    { id: 'rally-corin', on: 'arrive', if: `${FLAGS.corin} and not party:corin`, run: 'rally-corin' },
    { id: 'rally-wenna', on: 'arrive', if: `${FLAGS.wenna} and not party:wenna`, run: 'rally-wenna' },
    { id: 'rally-tin', on: 'arrive', if: `${FLAGS.tin} and not party:tin and not ${FLAGS.crown}`, run: 'rally-tin' },
  ],
};

/**
 * story/shared.story — the scripts every level may `call`: the rally, the toll shot, the
 * companions' talk.
 * @type {Record<string, string[]>}
 */
export const SHARED_SCRIPTS = {
  'rally-corin': [`party join corin as ${COMPANIONS.corin.cls}`],
  'rally-wenna': [`party join wenna as ${COMPANIONS.wenna.cls}`],
  'rally-tin': [`party join tin as ${COMPANIONS.tin.cls}`],
  // The toll shot (contract §2.6; `tollShot()` above: the lines and their numbers). The level names
  // its bell `belfry` and the landmark `toll-landmark`; it sets its bell's flag (before or after the call) and
  // shows its card after it.
  'toll-shot': tollShot(),
  // A memory (contract §2.2; Elin's voice over white): a soft white veil (`effect memory` rings its chime) and the
  // white held (`flash … hold`): the lines that follow are the memory, over white; `memory-out` closes their
  // window on the white (its `wait`), then lets the white go and brings the scene back. Call it right after a
  // shot that frames the one remembering.
  'memory-in': ['effect memory player', 'flash white 0.9 hold', 'wait 0.9'],
  'memory-out': ['wait 0.4', 'flash white 0.9', 'wait 0.5'],

  // ---- the companions' talk (a member talks with its actor's script; a level may give its villager
  // an inline `talk` of its own). Voices (contract §2.4): Corin embroiders and never apologises;
  // Wenna talks in tallies, fees and receipts, warmth hidden in the arithmetic; Tin never speaks.
  corin: [
    'if not party:corin',
    '  Corin: Mind the snares. Some of them are mine, and the bears are getting clever.',
    '  stop',
    `if ${FLAGS.spring}`,
    '  Corin: Look at it. I couldn\'t have made this up. And I\'ve made up a lot.',
    '  stop',
    'if level = halloway-forge',
    '  Corin: So this is where the hammer lives. Smaller than I pictured. Warmer, too. Nobody\'s been properly warm since the ice.',
    '  stop',
    `if ${FLAGS.harvest}`,
    '  cycle corin-rest',
    '    * Corin: Seven years I\'ve told that story about the man in the snow. Seven years of "yes, Corin". I\'d like to be wrong, for once.',
    '    * Corin: If it goes badly up there, I want it known I was the handsome one. Tell it bigger than it was. I would.',
    '  stop',
    `if ${FLAGS.tides}`,
    '  cycle corin-harvest',
    '    * Corin: Did you see Wenna\'s face when that boat came in? Best thing I\'ve seen since the ice came, and I\'ve seen a bear in a hat.',
    '    * Corin: Amberfield. Monks and mills. I\'ve never stolen from a monk. Never had the chance.',
    '  stop',
    'cycle corin-tides',
    '  * Corin: I\'ve been as far south as Saltcombe twice. Once on purpose.',
    '  * Corin: They say the fish at Saltcombe come the size of carts. I\'ll believe it once I\'ve told it myself.',
  ],
  wenna: [
    'if not party:wenna',
    '  Wenna: Harbour\'s closed. Has been since the ice came in. There\'s a fee for asking.',
    '  stop',
    `if ${FLAGS.spring}`,
    '  Wenna: I\'ve closed the ledger. First time it\'s balanced since the ice. I don\'t know what to do with my evenings.',
    '  stop',
    'if level = halloway-forge',
    '  Wenna: Tidy forge. Your grandfather kept accounts, I\'d wager. A man who hangs every tool on its own hook keeps accounts.',
    '  stop',
    `if ${FLAGS.harvest}`,
    '  cycle wenna-rest',
    '    * Wenna: I\'ve an invoice drawn up for whoever stopped the year. Lamp oil, one harbour, seven years of a brother. Itemised.',
    '    * Wenna: You\'re quiet, Halloway. Quiet costs extra. Talk to me.',
    '  stop',
    'cycle wenna-harvest',
    '  * Wenna: Jory\'s asked after three girls who married other men and a dog that\'s dead. I tell him one a day. It\'s cheaper.',
    '  * Wenna: I\'m keeping a tally. You\'ll want to be on the right side of it.',
  ],
  // (Tin is "it" until Osmund says "I" of it — contract §2.4; its one note is Rest's, the line Linnet
  // cannot remember)
  tin: [
    'if not party:tin',
    '  : Snow on its pauldrons, frost in every joint. It has stood at the forge door every night for seven winters, and never once crossed the threshold.',
    '  stop',
    'bark tin ♪',
    'cycle tin-talk',
    '  * : Tin strikes the fork on its gauntlet. One note, low and long. Linnet\'s hand goes to her throat, as if to catch it.',
    '  * : Tin looks at Linnet for a long moment. Then it reaches out and straightens her collar.',
    '  * : It tilts its helm, as if listening for something a long way off.',
  ],
};
