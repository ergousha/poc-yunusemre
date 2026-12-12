#!/usr/bin/env node
/**
 * Builds the campaign **Vanquish the Evil Dragon** — `public/campaigns/vanquish-the-evil-dragon/`:
 * `campaign.json`, three level files and the story files `story/main.json` (vars, quests, actors,
 * the campaign events, start presets) and `story/dialogue.story` (every cutscene and the talk)
 * (docs/contracts/DRAGON_CAMPAIGN.md §2, §3, §6.11; docs/design/campaigns/vanquish-the-evil-dragon.md).
 *
 *   sunhallow           (88 × 96, the start) a village of adobe and sandstone on a terraced slope at
 *                       the foot of the Wyrmspine, at noon, burning: seven monster packs besiege its
 *                       houses, villagers run in panic, a dragon's shadow hurls fire from the sky.
 *                       The valley road in the south (the spawn), the lower town, the square, the
 *                       upper town, the pass gate in the north — the seam to the Wyrmspine.
 *   wyrmspine           (96 × 128, combat) the climb at golden hour: the trailhead, the red canyon
 *                       and the Dragon's Fangs, the chasm bridge, the switchbacks, the ruined
 *                       watchtower (a waystone), the Field of Bones, the Cinder Vents (a waystone)
 *                       and the Ashen Throne, a caldera arena with Vorthrax. Six waves of swarm
 *                       packs (`when: wave-<n>`, `swarm`), the sky dragon over the climb.
 *   sunhallow-festival  chapter three's Sunhallow (`dragon-slain`): the same village at night, fires
 *                       out, bunting and lanterns, the great bonfire, villagers dancing — the end.
 *                       The cinematic look's lens streaks lowered to 0.27 (`environment.cinematic`).
 *
 *   node tools/make-vanquish-the-evil-dragon.mjs [--out=<folder>] [--check] [--force] [--quiet] [--ascii=<level>]
 *     --out=<folder>  write the campaign elsewhere (relative to the repository root)
 *     --check         write nothing; exit 1 unless every file matches byte for byte
 *     --force         write even when a check reports errors (for inspection)
 *     --ascii=<id>    print a level's tile map (sunhallow, wyrmspine, sunhallow-festival)
 *
 * The levels are generated on the `createGrid` / `createPlacer` helpers of tools/lib/levelgen.mjs:
 * custom legend characters in the arid textures (DRAGON_CAMPAIGN.md §6.2; no new TILE_TYPES), the
 * built-in `T` (the border: the arid climate grows junipers, dead trees and spires on it) and the
 * stairs redefined in sandstone. Each level is checked by `checkLevel` (tools/lib/levelcheck.mjs) in
 * its story states with this generator's own path tiles (the roads and streets it stamps — the
 * level files' arid tops are no street tops for `level:check`) and the set-piece colliders (crags,
 * fires, debris, garland posts), strictly: the composition rules are errors here. Then the whole
 * campaign goes through `checkCampaign` (tools/lib/campaigncheck.mjs); an error stops the write
 * unless --force. `coverage()` fails until the campaign uses every set-piece type, kind, stone,
 * behaviour, enemy kind, wall, roof, tree kind, house option, environment field, campaign field,
 * party class and set-piece story command (DRAGON_CAMPAIGN.md §5).
 *
 * Every text carries its content-text key (docs/specs/I18N.md §4.10): `textKeys` in the level files,
 * campaign.json and story/main.json, a `#line:` tag on each script line with text — carried from the
 * current files at the default folder (never --out), a new text's minted from its file and text;
 * the festival variant shares sunhallow's key where its English is the same.
 *
 * Deterministic: randomness only through RNG / hash2 / fbm2 (src/engine/utils/math.js).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  LEVEL_FORMAT, LEVEL_VERSION, defaultLegend, normalizeLevel, parseLevel, validateLevel, serializeLevel, levelToChar,
} from '../src/engine/level/LevelFormat.js';
import {
  OBJECT_TYPES, ENEMY_KINDS, ENEMY_INFO, SETPIECE_BEHAVIOURS, WALL_TEXTURES, ROOF_TEXTURES, TREE_KINDS, FIRE_KINDS, DEBRIS_KINDS,
  CRAG_KINDS, CRAG_STONES, GARLAND_KINDS, isSetpieceType, enemyStartPoints,
} from '../src/engine/level/ObjectCatalog.js';
import { ownerOf } from '../src/engine/level/Owners.js';
import { POSE_NAMES, EFFECT_NAMES, FLASH_COLORS, parseScript } from '../src/engine/level/StoryScript.js';
import { PARTY_CLASSES } from '../src/engine/level/PartyRules.js';
import { CAMPAIGN_FORMAT, normalizeCampaign, serializeCampaign, levelFile } from '../src/game/campaign/CampaignFormat.js';
import { buildStory, serializeStory, serializeStoryText, storyFile } from '../src/game/campaign/StoryFormat.js';
import { carryCampaignText, carryStoryFile, retagStoryText, seededMint, fileKeyIssues } from '../src/engine/i18n/TextKeys.js';
import { fbm2, hash2, clamp } from '../src/engine/utils/math.js';
import {
  parseArgs, createGrid, createPlacer, canonicalObject, normalizedChanges, keyLevel, keyIssueLines, splitSharedKeys, previousOutput, copyKeys,
  r2, r3, rot, rotBox, S_, E_, W_, STAIRS,
} from './lib/levelgen.mjs';
import { checkLevel, gridFromLevel, bridgeDeckY } from './lib/levelcheck.mjs';
import { checkCampaign } from './lib/campaigncheck.mjs';

/** @import { Level, LevelObject } from '../src/engine/level/types.js' */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = parseArgs(process.argv.slice(2));
if (args.out === true || args.out === '') {
  console.error('--out needs a folder, e.g. --out=.check/vanquish-the-evil-dragon');
  process.exit(2);
}
const NAME = 'vanquish-the-evil-dragon';
const DIR = `public/campaigns/${NAME}`;
const OUT = path.resolve(root, String(args.out ?? DIR));
const log = (...a) => { if (!args.quiet) console.log(...a); };

// =============================================================================================
// The legend: the arid textures as custom characters (DRAGON_CAMPAIGN.md §6.2)
// =============================================================================================

const LEGEND = defaultLegend();
Object.assign(LEGEND, {
  // walkable ground
  a: { top: 'arid_dirt', side: 'arid_dirt_side' },
  y: { top: 'dry_grass', side: 'arid_dirt_side', lip: 'dry_grass_side' },
  z: { top: 'cracked_earth', side: 'arid_dirt_side' },
  r: { top: 'red_sand', side: 'redrock_cliff' },
  u: { top: 'redrock', side: 'redrock_cliff' },
  n: { top: 'sandstone', side: 'sandstone_cliff' },
  q: { top: 'scree', side: 'sandstone_cliff' },
  l: { top: 'flagstone', side: 'sandstone_cliff' },
  h: { top: 'scorched', side: 'arid_dirt_side' },
  B: { top: 'basalt', side: 'basalt_cliff' },
  A: { top: 'ash', side: 'basalt_cliff' },
  // blocked rock: sandstone, red rock, basalt
  R: { top: 'sandstone', side: 'sandstone_cliff', walkable: false },
  K: { top: 'redrock', side: 'redrock_cliff', walkable: false },
  X: { top: 'basalt', side: 'basalt_cliff', walkable: false },
  // the spring: an oasis pond in a sandstone basin
  o: { top: 'riverbed', side: 'sandstone_cliff', water: true, walkable: false, flow: 0 },
  // the road beyond the border (looks like the road, cannot be walked on)
  j: { top: 'arid_dirt', side: 'arid_dirt_side', walkable: false },
  // the chasm's stream, flowing east
  e: { top: 'riverbed', side: 'redrock_cliff', water: true, walkable: false, flow: [0.6, 0] },
  // the border: dry scrub (the arid climate grows junipers, dead trees and spires on `T`)
  T: { top: 'dry_grass', side: 'sandstone_cliff', lip: 'dry_grass_side', walkable: false },
  // stairs cut in sandstone
  '^': { top: 'sandstone', side: 'sandstone_cliff', riser: 'sandstone_cliff', stairs: 'N' },
  v: { top: 'sandstone', side: 'sandstone_cliff', riser: 'sandstone_cliff', stairs: 'S' },
  '>': { top: 'sandstone', side: 'sandstone_cliff', riser: 'sandstone_cliff', stairs: 'E' },
  '<': { top: 'sandstone', side: 'sandstone_cliff', riser: 'sandstone_cliff', stairs: 'W' },
});
/** Blocked rock characters (cliffs). */
const ROCK = new Set(['R', 'K', 'X', 'T', 'j']);

// =============================================================================================
// Small helpers
// =============================================================================================

/** Signed smooth noise in [-amp, amp] along one axis. */
const wob = (t, seed, amp = 1, freq = 0.17) => (fbm2(t * freq, seed * 0.37, { seed, octaves: 3 }) - 0.5) * 2.4 * amp;


/** A placer (its colliders know the set pieces: levelgen.mjs `setpieceColliders`). @param {ReturnType<typeof createGrid>} g */
function placer(g) {
  return createPlacer(g);
}

/**
 * The placer of a finished level for `checkLevel` (levelcheck.mjs `placerFromLevel`, with the
 * set-piece colliders): its objects, the bridges with their deck height, the sightlines.
 * @param {ReturnType<typeof createGrid>} g @param {Level} level
 */
function placerOfLevel(g, level) {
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
 * @param {ReturnType<typeof createGrid>} g
 */
function fill(g, i0, j0, i1, j1, ch, lvl, { lock = false, force = false } = {}) {
  g.rect(i0, j0, i1, j1, (i, j) => { if (force || !g.isLocked(i, j)) g.set(i, j, ch, lvl, { lock }); });
}

/**
 * A house (front = local +Z; `rot` turns it): the arid defaults — no chimney, shutters — then `o`.
 * @param {ReturnType<typeof placer>} P
 */
function house(P, id, name, x, z, o, { rot = S_, light = false, text = [] } = {}) {
  const obj = P.add('house', {
    id, x, z, rotation: r3(rot), name, light, text: [].concat(text),
    opts: { width: 5, depth: 3.5, stories: 1, wall: 'adobe', upperWall: '', roof: 'roof_terracotta', chimney: false, shutters: true, sign: false, doorHood: false, woodpile: false, gableFront: false, seed: P.nextSeed(), ...o },
  });
  const d = P.doorOf(obj);
  P.keepClear(d.x, d.z, 1.1, `door of ${id}`);
  return obj;
}
/** @param {ReturnType<typeof placer>} P */
const tree = (P, kind, x, z, height, extra = {}) => P.add('tree', { x, z, collider: true, opts: { kind, height: r2(height), seed: P.nextSeed(), ...extra } });
/** @param {ReturnType<typeof placer>} P @param {number} x @param {number} z @param {number} size @param {string} [stone] */
const rock = (P, x, z, size, stone) => P.add('rock', { x, z, opts: { size: r2(size), seed: P.nextSeed(), ...(stone ? { stone } : {}) } });
/** @param {ReturnType<typeof placer>} P */
const crag = (P, id, x, z, kind, stone, height, width, rot = 0) => P.add('crag', { id, x, z, rotation: r3(rot), opts: { kind, stone, height, width, seed: P.nextSeed() } });
/** @param {ReturnType<typeof placer>} P */
const fire = (P, id, x, z, kind, size, o = {}) => P.add('fire', { id, x, z, opts: { kind, size, smoke: o.smoke ?? true, light: o.light ?? true, seed: P.nextSeed() }, ...(o.when ? { when: o.when } : {}) });
/** @param {ReturnType<typeof placer>} P */
const debris = (P, x, z, kind, size, charred = false, rot = null) => P.add('debris', { x, z, rotation: r3(rot ?? hash2(Math.round(x * 10), Math.round(z * 10), 31) * 6.28), opts: { kind, size, charred, seed: P.nextSeed() } });
/** @param {ReturnType<typeof placer>} P */
const marker = (P, name, x, z, facing = 'down') => P.add('marker', { id: `mk_${name.replace(/-/g, '_')}`, x, z, name, facing });
/** A story event over the rect [x0, x1) × [z0, z1). @param {ReturnType<typeof placer>} P */
const event = (P, id, [x0, z0, x1, z1], fields) => P.add('event', { id, minX: x0, maxX: x1, minZ: z0, maxZ: z1, ...fields });
/** @param {ReturnType<typeof placer>} P */
const region = (P, id, name, sub, [minX, minZ, maxX, maxZ], banner = '') => P.add('region', { id, minX, maxX, minZ, maxZ, name, sub, minY: null, banner });

// ---- the people (the companions are villagers of every level: actors of the story files, the
// same characters everywhere; while they walk in the party their villagers stay hidden) ----------

/** Aldric, the player (campaign.json `player`). */
const PLAYER = {
  name: 'Aldric', preset: 'swordsman', kit: 'swordmaster',
  // (the player package's proposal: a steel-blue tunic, a crimson cape)
  spec: {
    hair: 'hairBrown', hairStyle: 'short',
    outfit: { top: '#5d7398', bottom: '#33303f', accent: 'metal', style: 'tunic', shirt: 'cream' },
    cape: { color: '#a8262e', style: 'cape', lining: '#5a1218' },
    gear: { pauldrons: true, bracers: true, boots: 'black', bladeGlow: true },
  },
};
/** The companions: id → villager fields (the class they join as is in the `rally` script). */
const COMPANIONS = {
  // (the party package's looks for the three — sandbox/party_vq.js HEROES)
  seraphine: {
    name: 'Sister Seraphine', preset: 'cleric', portraitColor: '#f2d27a', title: 'Cleric of the Dawn',
    spec: {
      hair: 'hairBlonde', hairStyle: 'long', hat: 'hood', hatColor: '#fbf8f0', weapon: 'holystaff',
      outfit: { top: '#eadcb8', bottom: '#eadcb8', accent: '#c8942a', style: 'robe', shirt: '#fffaf0' },
      cape: { color: '#d4a23a', style: 'short', lining: '#8a5a1a' },
      gear: { boots: '#9a7038', sash: '#c8942a' }, eyes: 'gold', blush: true, female: true,
    },
  },
  lyra: {
    name: 'Lyra', preset: 'scholar', portraitColor: '#8ccfff', title: 'Frost Mage of Halvard',
    spec: {
      hair: '#c9d3e2', hairStyle: 'long', beard: false, hat: 'circlet', weapon: 'icestaff',
      outfit: { top: '#2a4486', bottom: '#1d2d62', accent: '#9ad8ff', style: 'robe', shirt: '#c6d8f2' },
      cape: { color: '#1f3066', style: 'cloak', lining: '#78b4e6' },
      gear: { boots: '#2a3450', glasses: false, book: false, sash: '#9ad8ff' }, eyes: 'blue', female: true,
    },
  },
  brannoc: {
    name: 'Brannoc', preset: 'guard', portraitColor: '#d8a05a', title: 'Shield of the Marches',
    spec: {
      skin: 'skinTan', hair: 'hairBrown', hairStyle: 'short', beard: 'full', hat: 'helmet', weapon: 'greatshield',
      outfit: { top: '#7c1f24', bottom: '#3e3a48', accent: '#d8a634', style: 'tabard', shirt: 'metal' },
      gear: { pauldrons: true, bracers: true, gloves: '#5a3a24', boots: '#2c2630', shield: '#7c1f24', crestGlow: true },
      build: 'stout', eyes: 'brown',
    },
  },
};
/** The companions as villagers (behind the player at `at`, facing up). @param {ReturnType<typeof placer>} P */
function companions(P, [x, z]) {
  const spots = { seraphine: [x - 1.4, z + 1.2], brannoc: [x + 1.4, z + 1.2], lyra: [x, z + 2.2] };
  for (const [id, c] of Object.entries(COMPANIONS)) {
    const [cx, cz] = spots[id];
    P.npc(id, c.name, c.preset, cx, cz, c.portraitColor, [], {
      facing: 'up', wander: 0, speed: 1, behaviour: 'post', actor: id, title: c.title, spec: structuredClone(c.spec),
    });
  }
}
/** Mira and Elder Hesk (actors), as villagers. */
const MIRA = {
  name: 'Mira', preset: 'villager', portraitColor: '#e2a85c', title: 'of Sunhallow',
  spec: { female: true, hair: 'hairRed', hairStyle: 'ponytail', eyes: 'green', blush: true, outfit: { top: '#c9a45c', bottom: '#8c2330', accent: 'brown', style: 'dress', shirt: 'cream' }, gear: { boots: 'brown', apron: 'cream' } },
};
const HESK = { name: 'Elder Hesk', preset: 'elder', portraitColor: '#c9a45c', title: 'Elder of Sunhallow' };
/** Where the victory stages Mira and the elder in the square (apart from the heroes: none hides them) — their homes from then on. */
const STAGE = { mira: [41.2, 48.2], hesk: [47.4, 47.8] };
/** Their places at the festival's bonfire (the festival file's villagers; the festival script homes them there again). */
const FEST = { mira: [39.8, 49.4], hesk: [48.6, 49.2] };

// =============================================================================================
// Sunhallow (and its festival variant): 88 × 96
// =============================================================================================

const SUN = { W: 88, D: 96 };
/** Terrain levels of Sunhallow's bands. */
const SL = { WASH: 1, VALLEY: 2, LOWER: 3, SQUARE: 5, UPPER: 7, GATE: 8, PASS: 9 };
/** The level of the band row j lies in (south to north: valley, lower town, square, upper town, the gate, the pass). */
const sunBand = (j) => (j >= 78 ? SL.VALLEY : j >= 58 ? SL.LOWER : j >= 36 ? SL.SQUARE : j >= 14 ? SL.UPPER : j >= 7 ? SL.GATE : SL.PASS);
/** The first and last walkable columns of row j (the sandstone cliffs either side; the pass corridor north). */
const sunLeft = (j) => (j < 14 ? 34 + (j < 4 ? 0 : Math.round(wob(j, 21, 0.6))) : Math.round(9 + wob(j, 11, 1.3)));
const sunRight = (j) => (j < 14 ? 54 + (j < 4 ? 0 : Math.round(wob(j, 22, 0.6))) : Math.round(78 + wob(j, 12, 1.3)));
/** The houses of Sunhallow: id → [name, x, z, opts, rotation, siege: { ruin, burning }]. */
/** @type {[id: string, name: string, x: number, z: number, opts: Record<string, any>, rot: number, burn: number][]} */
const SUN_HOUSES = [
  // lower town, north row (fronting the lower street)
  ['granary', 'The Granary', 17.5, 61.5, { width: 7, depth: 4, flatRoof: true, wall: 'adobe', ruin: 1 }, S_, 0.6],
  ['potter', 'Potter\'s House', 27.5, 61.5, { width: 5, depth: 3.5, wall: 'whitewash', roof: 'roof_terracotta', ruin: 2 }, S_, 0.45],
  ['weaver', 'Weaver\'s House', 60.5, 61.5, { width: 5, depth: 3.5, flatRoof: true, wall: 'adobe', ruin: 1 }, S_, 0.5],
  ['smithy', 'The Smithy', 70.5, 61.5, { width: 6, depth: 4, wall: 'sandstone_brick', roof: 'roof_charred', sign: true, ruin: 1 }, S_, 0.85],
  // lower town, south row (fronting the valley lane)
  ['herder', 'Herder\'s House', 25, 75, { width: 5, depth: 3.5, flatRoof: true, wall: 'charred_wall', ruin: 2 }, S_, 0.7],
  ['cooper', 'Cooper\'s House', 34.5, 75, { width: 5, depth: 3.5, wall: 'whitewash', roof: 'roof_terracotta', ruin: 0 }, S_, 0],
  ['baker', 'Baker\'s House', 55, 75, { width: 5, depth: 3.5, wall: 'whitewash', roof: 'roof_charred', ruin: 1 }, S_, 0.35],
  ['dyer', 'Dyer\'s House', 65, 75, { width: 5, depth: 3.5, flatRoof: true, wall: 'adobe', ruin: 0 }, S_, 0],
  // the square
  ['temple', 'Temple of the Dawn', 33, 39.5, { width: 8, depth: 5, wall: 'sandstone_brick', roof: 'roof_terracotta', doorHood: true, ruin: 1 }, S_, 0.35],
  ['belltower', 'The Bell Tower', 24.5, 39.5, { width: 3, depth: 3, stories: 2, wall: 'sandstone_brick', roof: 'roof_terracotta', gableFront: true, shutters: false, ruin: 1 }, S_, 0],
  ['hall', 'Merchant Hall', 55, 40, { width: 6, depth: 4, stories: 2, wall: 'whitewash', upperWall: 'sandstone_brick', roof: 'roof_terracotta', ruin: 1 }, S_, 0.45],
  ['inn', 'The Sun & Sickle', 19, 46, { width: 6, depth: 4, wall: 'adobe', roof: 'roof_terracotta', sign: true, ruin: 1 }, E_, 0.5],
  ['chandler', 'Chandler\'s House', 68, 49, { width: 5, depth: 4, flatRoof: true, wall: 'whitewash', ruin: 1 }, W_, 0.4],
  // upper town (fronting the upper street)
  ['shepherd', 'Shepherd\'s House', 18, 19.5, { width: 5, depth: 4, flatRoof: true, wall: 'charred_wall', ruin: 2 }, S_, 0.8],
  ['elder', 'Elder Hesk\'s House', 30, 19.5, { width: 6, depth: 4, stories: 2, wall: 'whitewash', upperWall: 'adobe', roof: 'roof_terracotta', doorHood: true, ruin: 0 }, S_, 0],
  ['saddler', 'Saddler\'s House', 38.2, 19.5, { width: 4.5, depth: 4, flatRoof: true, wall: 'charred_wall', ruin: 2 }, S_, 0.75],
  ['tanner', 'Tanner\'s House', 50.4, 19.5, { width: 4.5, depth: 4, wall: 'sandstone_brick', roof: 'roof_charred', ruin: 1 }, S_, 0.5],
  ['vintner', 'Vintner\'s House', 56, 19.5, { width: 5, depth: 4, wall: 'sandstone_brick', roof: 'roof_terracotta', ruin: 1 }, S_, 0.6],
  ['mason', 'Mason\'s House', 67, 19.5, { width: 5, depth: 4, flatRoof: true, wall: 'adobe', ruin: 1 }, S_, 0.3],
];
/** The seven packs: id, kind, count, level, home, radius, the house they besiege (and the ring radius), the villager who cheers. */
/** @type {[id: string, kind: string, count: number, level: number, home: [number, number], radius: number, target: string, ring: number, cheer: string][]} */
const SUN_PACKS = [
  ['pack_herder', 'wyrmcaller', 3, 9, [25, 80.2], 2.4, 'herder', 4, 'pell'],
  ['pack_baker', 'ashhound', 4, 9, [55, 80.2], 2.6, 'baker', 4, 'sefa'],
  ['pack_granary', 'drakeborn', 3, 9, [17.5, 66.4], 2.4, 'granary', 4.8, 'joss'],
  ['pack_smithy', 'ashhound', 5, 9, [70.5, 66.4], 2.8, 'smithy', 4.6, 'tobin'],
  ['pack_inn', 'wyrmcaller', 4, 10, [25.5, 49.5], 2.6, 'inn', 4.8, 'marta'],
  ['pack_temple', 'drakeborn', 4, 10, [35.5, 47.4], 2.8, 'temple', 5.4, 'rina'],
  ['pack_vintner', 'drakeborn', 3, 10, [56, 25.2], 2.4, 'vintner', 4.4, 'corwin'],
];

/** @param {boolean} festival chapter three's variant (night, fires out, the bonfire) */
function sunhallow(festival) {
  const { W, D } = SUN;
  const g = createGrid({ width: W, depth: D, fill: 'a', level: SL.VALLEY, zone: 'village' });
  const P = placer(g);

  // ---- terrain: bands, cliffs, the border ----
  for (let j = 0; j < D; j++) {
    const lv = sunBand(j);
    const left = sunLeft(j);
    const right = sunRight(j);
    for (let i = 0; i < W; i++) {
      const n = fbm2(i * 0.21, j * 0.21, { seed: 5, octaves: 3 });
      let ch = lv === SL.VALLEY ? (n > 0.58 ? 'a' : n < 0.36 ? 'z' : 'y') : lv >= SL.GATE ? (n > 0.64 ? 'q' : n < 0.42 ? 'y' : 'n') : n > 0.62 ? 'y' : 'a';
      let h = lv;
      if (i < left || i > right) {
        // the sandstone cliffs and mesas: 6–13 levels above the band, lower toward the south border
        const d = i < left ? left - i : i - right;
        const mesa = fbm2(i * 0.13, j * 0.13, { seed: 9, octaves: 2 });
        const rise = j >= 86 ? 3 + (d > 2 ? 2 : 0) : 6 + (d > 2 ? 2 : 0) + (mesa > 0.5 ? 3 : 0) + (mesa > 0.62 ? 2 : 0);
        ch = 'R';
        h = Math.min(30, lv + rise);
      } else if (j < 14 && (i < 34 || i > 54)) {
        ch = 'R';
        h = lv + 8;
      }
      g.set(i, j, ch, h);
    }
  }
  // the north cliff band behind the upper town (rows 0–13 outside the pass corridor)
  for (let j = 0; j < 14; j++) {
    for (let i = 0; i < W; i++) {
      if (i >= sunLeft(j) && i <= sunRight(j)) continue;
      const m = fbm2(i * 0.15, j * 0.15, { seed: 13, octaves: 2 });
      g.set(i, j, 'R', Math.min(30, SL.UPPER + 7 + (m > 0.48 ? 3 : 0) + (j < 8 ? 2 : 0)));
    }
  }
  // terrace edges in dressed stone (the retaining walls show the sandstone side)
  for (let i = 0; i < W; i++) {
    for (const j of [57, 35]) if (g.T(i, j) !== 'R') g.set(i, j, 'n', null);
  }
  // the dry wash across the valley (one level down)
  for (let i = 0; i < W; i++) {
    const c = 84.5 + wob(i, 31, 0.9);
    for (let j = 82; j <= 87; j++) {
      if (g.T(i, j) === 'R') continue;
      const d = Math.abs(j + 0.5 - c);
      if (d < 1.6) g.set(i, j, d < 0.9 ? 'r' : 'q', SL.WASH, { lock: true });
    }
  }
  // the south border (dry scrub) and the road beyond it
  for (let j = 93; j < D; j++) for (let i = 0; i < W; i++) if (g.T(i, j) !== 'R') g.set(i, j, 'T', SL.VALLEY);
  fill(g, 42, 93, 45, D - 1, 'j', SL.VALLEY, { force: true });
  // the spring (a still pond one level down) and its banks
  fill(g, 11, 69, 17, 74, 'y', SL.LOWER);
  fill(g, 12, 70, 15, 72, 'o', SL.LOWER - 1, { lock: true });
  // scorched ground round the burning houses (and the festival keeps the scars)
  for (const [id, , x, z, o, , burn] of SUN_HOUSES) {
    if (!(o.ruin >= 1 || burn > 0)) continue;
    g.blob(x, z + (o.depth ?? 3.5) / 2 + 1.6, (o.width ?? 5) / 2 + 1.5, 2.2, (i, j) => {
      if (!ROCK.has(g.T(i, j)) && !g.isWater(i, j) && g.L(i, j) === sunBand(j)) g.set(i, j, 'h', null);
    }, { seed: id.length * 7 + 3, wobble: 0.3 });
  }

  // ---- streets and stairs ----
  g.path_('South road', [[44, 92.9], [44, 78]], 4, 'a');
  g.path_('Main street', [[44, 77.9], [44, 58]], 4, 'l');
  g.path_('Valley lane', [[13, 80], [76, 80]], 2, 'a');
  g.path_('Lower street', [[11, 66.5], [77, 66.5]], 3, 'l');
  g.path_('Inn lane', [[22.5, 46.5], [32, 46.5]], 3, 'l');
  g.path_('Chandler lane', [[56, 49.5], [65.2, 49.5]], 3, 'l');
  g.path_('West walk', [[23, 57.5], [23, 47.9]], 2, 'l');
  g.path_('East walk', [[65, 57.5], [65, 51.1]], 2, 'l');
  g.path_('Upper street', [[12, 26.5], [76, 26.5]], 3, 'l');
  g.path_('Temple way', [[44, 35.9], [44, 14]], 4, 'l');
  g.path_('Pass road', [[44, 13.9], [44, 0]], 4, 'a');
  // the square's paving (the plaza and the temple forecourt)
  for (const [i0, j0, i1, j1] of [[32, 44, 56, 56], [38, 38, 50, 43]]) {
    g.rect(i0, j0, i1, j1, (i, j) => { g.set(i, j, 'l', null, { lock: true }); g.pathMask[g.I(i, j)] = 1; });
  }
  g.flight('Grand stair', 41, 59, 'N', SL.LOWER, 2, 6);
  g.flight('West stair', 22, 59, 'N', SL.LOWER, 2, 2);
  g.flight('East stair', 64, 59, 'N', SL.LOWER, 2, 2);
  g.flight('Temple stair', 41, 37, 'N', SL.SQUARE, 2, 6);
  g.flight('West steps', 16, 37, 'N', SL.SQUARE, 2, 2);
  g.flight('East steps', 71, 37, 'N', SL.SQUARE, 2, 2);
  g.PATHS.push({ name: 'Grand stair', points: [[44, 60], [44, 57]], width: 6, ch: '^' });

  // ---- buildings ----
  for (const [id, name, x, z, o, rot, burn] of SUN_HOUSES) {
    const { ruin, ...opts } = o;
    // the siege burns (the festival keeps the scars: the same ruin, no fire)
    const set = { ...opts, ...(ruin ? { ruin } : {}), ...(!festival && burn ? { burning: burn } : {}) };
    house(P, id, name, x, z, set, { rot, light: !festival ? false : !ruin, text: houseText(id, festival) });
  }
  P.well('well', 51, 51, festival ? 'Someone has hung a lantern down the well. For luck, they say.' : 'The water is low and full of ash. It will clear.');

  // ---- the square and the market ----
  if (!festival) {
    debris(P, 40.5, 47.5, 'tent', 1.1, true, 0.4);
    debris(P, 47.5, 52.5, 'cart', 1, false, 2.1);
    debris(P, 34, 50.8, 'tent', 1, false, -0.3);
    P.add('marketStall', { x: 48.8, z: 45.6, rotation: r3(0.08), opts: { cloth: 'cloth_red', width: 3, seed: P.nextSeed() } });
    debris(P, 53.5, 54.2, 'barricade', 1, true, 0.2);
    debris(P, 30.5, 54.5, 'rubble', 1.1, true);
    debris(P, 57.5, 46.5, 'rubble', 0.9, true);
    P.waystone('sunstone', 'Sunstone', 36.5, 53.5);
  } else {
    // the festival: the stalls stand again, tables round the bonfire
    P.add('marketStall', { x: 34.5, z: 52.6, rotation: r3(0.12), opts: { cloth: 'cloth_stripe', width: 3, seed: P.nextSeed() } });
    P.add('marketStall', { x: 52.6, z: 55.2, rotation: r3(0), opts: { cloth: 'cloth_red', width: 3, seed: P.nextSeed() } });
    for (const [x, z, r] of [[38.5, 50.8, 0.2], [51.6, 46, -0.25], [38.2, 46.8, -0.15]]) P.add('table', { x, z, rotation: r3(r), opts: { shape: 'rect', width: 1.8, depth: 0.9, cloth: true, items: true, candle: true } });
    for (const [x, z, r] of [[38.5, 52.1, 0], [51.6, 47.3, 0], [38.2, 48.1, 0]]) P.bench(x, z, r, 1.8, false);
  }

  // ---- fires, smoke, debris round the village (the festival: the bonfire, braziers, smoke wisps) ----
  if (!festival) {
    /** @type {[string, number, number, number][]} */
    const blazes = [
      ['fire_granary', 14.2, 64.6, 1.6], ['fire_potter', 30.8, 64.6, 1.2], ['fire_smithy_yard', 74.6, 64.4, 1.4], ['fire_herder', 21.6, 77.6, 1.5],
      ['fire_baker', 58.2, 78.1, 1.1], ['fire_inn', 26.4, 54.4, 1.2], ['fire_temple', 28.6, 44.4, 1.3], ['fire_shepherd', 15.2, 23.4, 1.7],
      ['fire_vintner', 59.4, 23.2, 1.2], ['fire_road', 37.6, 88.6, 1.0], ['fire_lane', 63.5, 81.2, 1.1], ['fire_upper', 49.6, 30.8, 1.0], ['fire_market', 49.6, 53.6, 1.1],
    ];
    // (a blaze is a heap of burning beams of its own)
    for (const [id, x, z, s] of blazes) fire(P, id, x, z, 'blaze', s);
    fire(P, 'fire_forge', 66.5, 64.2, 'brazier', 1.2, { smoke: false });
    fire(P, 'fire_temple_l', 30.2, 43.6, 'brazier', 1, { smoke: false });
    fire(P, 'fire_temple_r', 35.8, 43.6, 'brazier', 1, { smoke: false });
    for (const [x, z, s] of [[47.4, 71.2, 0.8], [36.6, 68.6, 0.9], [20.4, 29.6, 0.8], [61.6, 70.4, 0.8], [52.2, 34.2, 0.7]]) fire(P, null, x, z, 'embers', s, { light: false });
    for (const [x, z, k, s] of /** @type {[number, number, string, number][]} */ ([
      [39.4, 70.6, 'rubble', 1.2], [49.2, 63.8, 'cart', 1], [33.4, 64.8, 'rubble', 1], [53.6, 64.6, 'wall', 0.9], [38.4, 82.2, 'barricade', 1.1],
      [52.2, 82.2, 'barricade', 1], [12.8, 77.6, 'cart', 0.9], [72.5, 71, 'rubble', 1.1], [26.6, 30.6, 'wall', 0.8], [62.6, 30.2, 'rubble', 1],
      [36.8, 30.4, 'timbers', 1], [74.8, 29.8, 'rubble', 0.9], [14.6, 28.6, 'timbers', 1], [47.4, 9.6, 'barricade', 1.2], [39, 6.4, 'wall', 1.1],
      [51.2, 4.8, 'rubble', 1],
    ])) debris(P, x, z, k, s, k !== 'cart');
    P.emit('smoke', 44, 60, [60, 6, 50], 46, 4.5);
    P.emit('embers', 44, 50, [56, 4, 46], 60, 2.4);
    P.emit('dust', 44, 84, [40, 3, 16], 30, 1.4);
  } else {
    fire(P, 'bonfire', 44, 48.2, 'bonfire', 2.6, { smoke: true });
    for (const [x, z] of [[30.2, 43.6], [35.8, 43.6], [41.2, 56.2], [46.8, 56.2], [40.4, 38.6], [47.6, 38.6]]) fire(P, null, x, z, 'brazier', 0.9, { smoke: false });
    fire(P, 'fire_forge', 66.5, 64.2, 'brazier', 1.2, { smoke: false });
    for (const [x, z] of [[14.2, 64.6], [22.2, 78.2], [15.2, 23.4], [59.4, 23.2]]) P.emit('smoke', x, z, [2, 3, 2], 6, 3.4);
    for (const [x, z, k, s] of /** @type {[number, number, string, number][]} */ ([[33.4, 64.8, 'rubble', 1], [53.6, 64.6, 'wall', 0.9], [72.5, 71, 'rubble', 1.1], [26.6, 30.6, 'wall', 0.8], [62.6, 30.2, 'rubble', 1], [39, 6.4, 'wall', 1.1]])) debris(P, x, z, k, s, true);
    P.emit('sparkle', 44, 48, [16, 4, 14], 34, 2.2);
    P.emit('embers', 44, 48.2, [4, 3, 4], 22, 3);
    P.emit('fireflies', 14, 72, [8, 2, 8], 18, 1);
    // bunting and lanterns over the streets and the square
    /** @type {[number, number, number, number, string][]} */
    const garlands = [
      [32.4, 44.4, 56.2, 44.4, 'both'], [32.4, 56.2, 40.2, 56.2, 'pennants'], [48, 56.2, 56.2, 56.2, 'pennants'], [31.9, 45.4, 31.9, 55.6, 'lanterns'],
      [56.7, 45.4, 56.7, 55.6, 'lanterns'], [39, 38.6, 49.4, 38.6, 'both'], [12, 68.3, 40.6, 68.3, 'both'], [47.6, 68.3, 76, 68.3, 'both'],
      [41.6, 69, 41.6, 77.6, 'lanterns'], [46.4, 69, 46.4, 77.6, 'lanterns'], [12.6, 28.2, 40.8, 28.2, 'pennants'], [47.2, 28.2, 75.4, 28.2, 'pennants'],
      [41.4, 81.6, 46.6, 81.6, 'both'],
    ];
    for (const [x0, z0, x1, z1, kind] of garlands) P.add('garland', { x0, z0, x1, z1, opts: { kind, sag: r2(0.35 + 0.05 * (Math.abs(x1 - x0) + Math.abs(z1 - z0)) / 8), posts: true, seed: P.nextSeed() } });
    for (const [x, z] of [[44, 66.5], [24, 66.5], [64, 66.5], [44, 26.5], [44, 80]]) P.light(x, z, { color: '#ffb46b', intensity: 6, distance: 8, dy: 2.6, flicker: 0.25 });
  }

  // ---- the village's furniture (both chapters): barrels, crates, hay, carts, torches, a signpost ----
  for (const x of [12.9, 23.2, 36.8, 56.2, 64.2]) P.barrel(x, 64.3);
  for (const [x, z, n] of /** @type {[number, number, number][]} */ ([[28.6, 77.6, 2], [38.4, 77.4, 3], [51.6, 77.6, 2], [61.4, 77.6, 2], [68.8, 77.6, 3]])) P.crates(x, z, n, 0, 0.8);
  P.hay(29.6, 72.6, 0.8);
  P.hay(60.2, 72.8, 0.85);
  debris(P, 39.4, 63.6, 'cart', 1, !festival, 0.3);
  for (const [x, z] of [[20, 33.8], [30.2, 33.6], [58.2, 33.8], [68.4, 33.6]]) debris(P, x, z, 'wall', 0.8, !festival, 0);
  for (const [x, z] of [[39.6, 58.25], [48.4, 58.25], [39.6, 36.25], [48.4, 36.25]]) P.torch(x, z, 0, 1.6, { embers: true });
  P.sign(40.4, 88.6, ['↑ {Sunhallow}', '↓ {the Valley Road}'], { rotation: 0.1, boards: 2 });

  // ---- trees, rocks, crags ----
  for (const [x, z, h] of [[10.6, 69.4, 5.4], [20.6, 72.4, 6], [10.4, 74.6, 5.2], [16.8, 75.8, 5.8], [69.6, 32.4, 5.2]]) tree(P, 'palm', x, z, h);
  for (const [x, z, h] of [[27.6, 42.6, 5.8], [38.4, 42.8, 6], [50.6, 42.8, 6], [59.8, 42.8, 5.8]]) tree(P, 'cypress', x, z, h);
  for (const [x, z, h] of [[14.6, 89.6, 4.2], [24.4, 89.2, 3.8], [33.4, 90.4, 4], [56.2, 89.8, 4.2], [63.2, 90.4, 3.6], [72.2, 88.6, 4], [19.2, 82.6, 3.6], [69.8, 82.2, 3.8]]) tree(P, 'juniper', x, z, h);
  for (const [x, z, h] of [[28.6, 82.6, 4.2], [60.2, 82.4, 4.4], [72.4, 31.2, 4.4], [12.4, 31.6, 4.6]]) tree(P, 'deadwood', x, z, h, festival ? {} : { charred: true });
  tree(P, 'juniper', 74.6, 77.6, 3.8, festival ? {} : { charred: true });
  for (const [x, z, s, st] of /** @type {[number, number, number, string][]} */ ([[13.2, 86.4, 1.1, 'sandstone'], [21.4, 91.2, 0.8, 'redrock'], [30.2, 86.8, 0.9, 'sandstone'], [57.6, 87.2, 1, 'redrock'], [66.4, 91.2, 0.9, 'sandstone'], [52.4, 91.6, 0.7, 'redrock'], [11.6, 57.2, 1, 'sandstone'], [76.4, 56.6, 1.1, 'redrock'], [36.4, 9.4, 0.9, 'sandstone'], [52.6, 11.2, 1, 'redrock']])) rock(P, x, z, s, st);
  rock(P, 11.8, 34.4, 0.8);
  crag(P, 'crag_sentinel_w', 12.6, 90.2, 'hoodoo', 'sandstone', 6.5, 3.2, 0.4);
  crag(P, 'crag_sentinel_e', 75.4, 89.6, 'spire', 'redrock', 9, 3.6, 1.1);
  crag(P, 'crag_mesa_e', 74.8, 84.4, 'boulders', 'sandstone', 2.4, 2.4, 0.7);
  crag(P, 'crag_gate_w', 35.6, 2.4, 'pillar', 'sandstone', 7, 2.2, 0.2);
  crag(P, 'crag_gate_e', 53.2, 2.6, 'pillar', 'redrock', 6.5, 2.2, 1.3);

  // ---- people ----
  companions(P, [44, 91]);
  const villagers = [];
  /** a villager of the village (siege: behaviour panic unless said; festival: dance / cheer) */
  const v = (id, name, preset, x, z, color, siege, fest, o = {}) => villagers.push({ id, name, preset, x, z, color, siege, fest, o });
  v('mira', MIRA.name, MIRA.preset, 43, 70, MIRA.portraitColor, 'post', 'dance', { facing: 'down', actor: 'mira', title: MIRA.title, spec: MIRA.spec, fx: FEST.mira[0], fz: FEST.mira[1] });
  v('hesk', HESK.name, HESK.preset, 34.5, 24.6, HESK.portraitColor, 'post', 'cheer', { facing: 'down', actor: 'hesk', title: HESK.title, fx: FEST.hesk[0], fz: FEST.hesk[1] });
  v('tobin', 'Tobin', 'farmer', 64.6, 65.4, '#b07b44', 'cower', 'cheer', { spec: { hat: 'none', beard: 'full', hair: 'hairBlack', build: 'stout', outfit: { top: '#5a4a3a', bottom: '#3a3640', accent: 'brown', style: 'vest', shirt: 'cream' }, gear: { apron: '#6a4428', boots: 'black', gloves: 'brown' } }, fx: 56, fz: 53 });
  v('marta', 'Old Marta', 'innkeeper', 28.8, 53.4, '#d9776a', 'panic', 'dance', { spec: { hair: 'hairWhite', build: 'elder' }, fx: 36.4, fz: 47.6 });
  v('pell', 'Pell', 'child', 35.6, 66.2, '#e27aa8', 'panic', 'dance', { fx: 46.2, fz: 44.2 });
  v('sefa', 'Sefa', 'dancer', 53.8, 66.6, '#c9a45c', 'panic', 'dance', { fx: 42.4, fz: 42.6 });
  v('joss', 'Old Joss', 'elder', 25.4, 66.6, '#a58ad8', 'panic', 'cheer', { fx: 33.6, fz: 45.4 });
  v('rina', 'Rina', 'villager', 46.4, 50.4, '#7fd6a8', 'panic', 'dance', { spec: { female: true, hairStyle: 'bun', hair: 'hairBlack' }, fx: 53.6, fz: 48.4 });
  v('corwin', 'Corwin', 'farmer', 60.2, 26.8, '#8fb3d9', 'panic', 'cheer', { fx: 54.6, fz: 50.6 });
  v('vil_1', 'Villager', 'villager', 60.2, 52.6, '#c9a45c', 'panic', 'cheer', { fx: 33.2, fz: 55.6 });
  v('vil_2', 'Villager', 'farmer', 20.4, 29.2, '#c9a45c', 'panic', 'dance', { fx: 30.6, fz: 51.6 });
  v('vil_3', 'Villager', 'innkeeper', 40.2, 84.2, '#c9a45c', 'panic', 'cheer', { fx: 30.6, fz: 48.4 });
  v('vil_4', 'Villager', 'child', 63.6, 29.6, '#c9a45c', 'panic', 'dance', { fx: 51.4, fz: 43.6 });
  v('vil_5', 'Villager', 'villager', 20.4, 83.6, '#c9a45c', 'panic', 'cheer', { fx: 25.4, fz: 66.6, spec: { female: true, hair: 'hairBrown', hairStyle: 'long' } });
  v('vil_6', 'Villager', 'dancer', 66.4, 83.2, '#c9a45c', 'panic', 'dance', { fx: 62.4, fz: 66.4 });
  for (const p of villagers) {
    const { actor, title, spec, fx, fz, facing } = p.o;
    const named = p.name !== 'Villager';
    const x = festival ? fx : p.x;
    const z = festival ? fz : p.z;
    const behaviour = festival ? p.fest : p.siege;
    const wander = festival ? (behaviour === 'dance' ? 0.8 : 0.4) : behaviour === 'panic' ? 4.5 : 0;
    // (the siege's panicking villagers are there until the victory calms the village: `sunhallow-calm`)
    const panic = !festival && behaviour === 'panic';
    P.npc(p.id, p.name, p.preset, x, z, p.color, actor ? [] : villagerLines(p.id, festival), {
      facing: festival ? 'down' : facing ?? 'up', wander, speed: behaviour === 'panic' ? 1.4 : 1, behaviour,
      ...(actor ? { actor } : {}), ...(title ? { title } : {}), ...(spec ? { spec: structuredClone(spec) } : {}),
      ...(named && !actor ? { talk: villagerTalk(p.id, festival) } : {}),
      ...(panic ? { unless: 'sunhallow-calm' } : {}),
    });
    if (panic) {
      // after the victory: the same villager, calm — cheering or standing at a spot clear of the
      // victory's staging in the square, with its after-the-siege line
      const [cx, cz, how] = CALM[p.id];
      P.npc(`${p.id}_calm`, p.name, p.preset, cx, cz, p.color, named ? [] : ['We\'re alive… thanks to you. All of us, thanks to you.'], {
        facing: 'down', wander: 0, speed: 1, behaviour: how, ...(spec ? { spec: structuredClone(spec) } : {}),
        ...(named ? { talk: calmTalk(p.id) } : {}), when: 'sunhallow-calm',
      });
    }
  }
  if (festival) {
    // the musicians by the bonfire
    P.npc('bard_ana', 'Ana the Fiddler', 'bard', 49.6, 54.2, '#e2a85c', ['A song for the dragon-slayers? I have been saving one all day.'], {
      facing: 'left', wander: 0, behaviour: 'perform', action: 'music', spec: { female: true, hairStyle: 'ponytail', hair: 'hairRed' },
    });
    P.npc('bard_teo', 'Teo the Drummer', 'bard', 36.8, 46.2, '#8fb3d9', ['Faster? Faster! Sunhallow dances till the fire is ash!'], {
      facing: 'right', wander: 0, behaviour: 'perform', spec: { hat: 'none', hair: 'hairBlack', skin: 'skinTan' },
    });
  }
  P.critters('goats', 'dog', festival ? 58 : 70.6, festival ? 54 : 86.4, 1, 1.6);

  // ---- combat (the siege) ----
  if (!festival) {
    for (const [id, kind, count, level, [x, z], radius, target, ring] of SUN_PACKS) {
      const h = SUN_HOUSES.find((e) => e[0] === target);
      P.enemy(id, kind, count, level, x, z, radius, { besiege: [h[2], h[3], ring] });
    }
    P.add('skyDragon', { id: 'sky_vorthrax', minX: 12, maxX: 76, minZ: 12, maxZ: 90, interval: [6, 10], volley: 2, radius: 2.4, power: 1.4, leave: 'N', ambient: true, unless: 'village-saved' });
    P.chest('chest_cellar', 63.4, 56.4, { rotation: S_, gold: 80, potions: 1 });
  }

  // ---- story: markers, events ----
  marker(P, 'road-start', 44, 91.6, 'up');
  marker(P, 'road-halt', 44, 81.6, 'up');
  // (the party's marks behind Aldric when they halt: from the north the camera sees all four)
  for (const [name, x, z] of /** @type {[string, number, number][]} */ ([['halt-brannoc', 42.2, 81.5], ['halt-lyra', 45.8, 81.9], ['halt-seraphine', 47.4, 82.5]])) marker(P, name, x, z, 'up');
  marker(P, 'mira-meet', 44.8, 79.2, 'down');
  marker(P, 'mira-refuge', 37.6, 90.6, 'up');
  marker(P, 'vista', 44, 58, 'up');
  marker(P, 'pass-view', 44, 4, 'up');
  marker(P, 'fireball-cooper', 31.6, 78.6);
  marker(P, 'fireball-street', 48, 63.5);
  // (the opening: the front shot's look between the four at the halt; the fire answering Mira's warning)
  marker(P, 'road-group', 44.9, 81.9, 'down');
  marker(P, 'fireball-road', 46, 71.5);
  if (!festival) {
    // the victory, staged in the square
    for (const [name, x, z, f] of /** @type {[string, number, number, string][]} */ ([
      ['stage-aldric', 44, 52.2, 'up'], ['stage-seraphine', 42.2, 53.6, 'up'], ['stage-lyra', 45.8, 53.8, 'up'], ['stage-brannoc', 40.4, 53.2, 'up'],
      ['stage-row', 43.1, 53.2, 'down'], ['escape-north', 44, 30, 'down'],
      ['stage-mira', ...STAGE.mira, 'down'], ['stage-hesk', ...STAGE.hesk, 'down'], ['stage-centre', 44, 51, 'down'],
    ])) marker(P, name, x, z, f);
    event(P, 'ev_opening', [0, 0, 2, 2], { on: 'arrive', once: true, run: ['call opening'] });
    event(P, 'ev_victory', [0, 2, 2, 4], { on: 'change', if: 'routed >= 7', once: true, run: ['call victory'] });
    // each pack slain: the count, a toast, a villager's thanks (beside play)
    const cheers = {
      pell: 'They ran! They ran!', sefa: 'The baker\'s house still stands!', joss: 'Bless you — the grain is saved!', tobin: 'My forge! Off with you, beasts!',
      marta: 'Out of my inn, you devils!', rina: 'The temple! They saved the temple!', corwin: 'The upper town is clear!',
    };
    for (const [id, , , , [x, z], , target, , who] of SUN_PACKS) {
      const name = SUN_HOUSES.find((e) => e[0] === target)[1];
      const house = name.startsWith('The ') ? `the ${name.slice(4)}` : `the ${name}`;
      event(P, `ev_routed_${target}`, [x - 3, z - 3, x + 3, z + 3], {
        on: 'cleared', group: id, once: true, background: true,
        run: ['var routed + 1', 'sfx confirm', `toast The pack at ${house} has fallen · \${routed} of 7`, `bark ${who} ${cheers[who]}`],
      });
    }
    // the villagers cry out as the party passes (beside play)
    event(P, 'ev_cries_square', [30, 44, 58, 57], {
      on: 'enter', background: true, if: 'routed < 7',
      run: ['cycle square-cries', '  * bark marta The temple! They are at the temple!', '  * bark rina Help us, please!', '  * bark marta My inn — oh, my poor inn!'],
    });
    event(P, 'ev_cries_lower', [30, 63, 58, 70], {
      on: 'enter', background: true, if: 'routed < 7',
      run: ['cycle lower-cries', '  * bark pell Mama! Where are you?', '  * bark sefa Water! Bring water!', '  * bark tobin They\'re in the forge!'],
    });
    event(P, 'ev_hesk_calls', [24, 22, 40, 29], {
      on: 'enter', background: true, once: true, if: 'routed < 7',
      run: ['emote hesk !', 'bark hesk Strangers! The vintner\'s house — they\'re breaking in!'],
    });
    // north: the pass road (seam to the Wyrmspine) opens once the village is saved
    P.add('exit', {
      id: 'exit_pass', minX: 33, maxX: 56, minZ: 0, maxZ: 1.4, to: 'wyrmspine', mode: 'walk', requires: 'village-saved',
      locked: ['Not while Sunhallow burns.', 'The pass road can wait — the packs cannot.'],
    });
  } else {
    marker(P, 'bonfire-view', 44, 48.2, 'down');
    for (const [name, x, z, f] of /** @type {[string, number, number, string][]} */ ([
      ['fest-aldric', 43.2, 51.6, 'down'], ['fest-seraphine', 41.4, 52, 'down'], ['fest-lyra', 45, 51.6, 'down'], ['fest-brannoc', 46.8, 52, 'down'], ['fest-row', 44.1, 51.8, 'down'],
      ['fireworks-1', 38, 40, 'down'], ['fireworks-2', 50, 40, 'down'], ['fireworks-3', 44, 34, 'down'],
    ])) marker(P, name, x, z, f);
    event(P, 'ev_festival', [0, 0, 2, 2], { on: 'arrive', once: true, run: ['call festival'] });
    P.add('exit', {
      id: 'exit_pass', minX: 33, maxX: 56, minZ: 0, maxZ: 1.4, to: 'wyrmspine', mode: 'walk', requires: 'village-saved',
      locked: ['Not tonight. Tonight, Sunhallow dances.'],
    });
  }
  P.add('entrance', { id: 'south_road', x: 44, z: 91.6, name: 'south-road', facing: 'up' });
  P.add('entrance', { id: 'festival_entrance', x: 44, z: 53.2, name: 'festival', facing: 'up' });
  region(P, 'region_gate', 'The Pass Gate', 'Sunhallow', [0, 0, W, 14.5], festival ? '' : 'The road to the Wyrmspine');
  region(P, 'region_upper', 'Upper Sunhallow', 'Sunhallow', [0, 14.5, W, 36]);
  region(P, 'region_square', 'Sunhallow Square', 'Sunhallow', [0, 36, W, 58], festival ? 'The bonfire of the dragon-slayers' : '');
  region(P, 'region_lower', 'Lower Sunhallow', 'Sunhallow', [0, 58, W, 78]);
  region(P, 'region_valley', 'The South Road', 'Sunhallow', [0, 78, W, D]);

  // ---- the level ----
  const rows = g.rows(levelToChar);
  /** @type {any} */
  const raw = {
    format: LEVEL_FORMAT,
    version: LEVEL_VERSION,
    name: 'Sunhallow',
    subtitle: festival ? 'The Night of the Bonfire' : 'Fire over Sunhallow',
    author: 'Luminati',
    description: festival
      ? 'Chapter three of Vanquish the Evil Dragon: Sunhallow at night, the fires out, the houses hung with bunting and lanterns, the great bonfire in the square. Generated by tools/make-vanquish-the-evil-dragon.mjs.'
      : 'The start of Vanquish the Evil Dragon: a village of adobe and sandstone at the foot of the Wyrmspine, at noon, burning — seven monster packs at its houses, a dragon\'s shadow in the sky. Generated by tools/make-vanquish-the-evil-dragon.mjs.',
    width: W,
    depth: D,
    waterLevel: 0.4,
    water: { flow: [0, 0.2], reflect: 0.18, neutral: 0.4, glint: 0.5 },
    environment: {
      timeOfDay: festival ? 21 : 12,
      clock: false,
      weather: 'clear',
      border: 'forest',
      outerScenery: true,
      godRays: !festival,
      dust: true,
      music: true,
      camera: { distance: 30, pitch: 34 },
      highGround: null,
      titleCamera: { x: 44, z: 56, y: 2.5, driftX: 5, driftZ: 3, distance: 36 },
      fogScale: 0.8,
      scenery: { southGap: 8 },
      godRayAreas: festival ? [] : [{ minX: 20, maxX: 68, minZ: 36, maxZ: 76, y: 2, count: 4, seed: 11 }],
      climate: 'arid',
      ...(festival ? {} : { respawn: false }),
      soundtrack: festival ? { explore: 'festival' } : { explore: 'siege', battle: 'siege', boss: 'dragon' },
      // the night's lanterns, braziers and the bonfire streaked across the close-ups at the look's
      // 2.2 (KNOWN_ISSUES VQ-10): the festival lowers the cinematic look's lens streaks
      ...(festival ? { cinematic: { streaks: 0.27 } } : {}),
    },
    spawn: { x: 44, z: 91.6, facing: 'up' },
    legend: LEGEND,
    tiles: rows.tiles,
    heights: rows.heights,
    objects: P.objects.map(canonicalObject),
  };
  return { raw, g };
}

/** What a house's door says (Space). */
function houseText(id, festival) {
  const T = {
    granary: ['The granary door is split down the middle. Sacks of grain spill into the street.'],
    temple: festival ? ['Candles burn on every step of the temple tonight.'] : ['The temple doors are barred from within. Someone inside is praying, loudly.'],
    inn: festival ? ['The Sun & Sickle: the roof leaks, the cellar is full. Drinks are free tonight.'] : ['The Sun & Sickle. The shutters are torn off and the sign is smoking.'],
    smithy: festival ? ['The forge is lit again. Tobin swears it burns brighter than before.'] : ['Heat pours out of the smithy. The forge fire has spread to the rafters.'],
    elder: festival ? ['The elder\'s door stands open. Nobody is home: everyone is at the bonfire.'] : ['Elder Hesk\'s house. The door is shut tight; the roof has held.'],
    hall: ['The merchant hall is locked. Through a crack: bolts of cloth, untouched.'],
  };
  return T[id] ?? [];
}

/**
 * Where each panicking villager of the siege stands once the victory calms the village (its calm
 * copy, `when: sunhallow-calm`): x, z and the behaviour (cheering or standing, never cowering) — clear of the staging in the square
 * (x 38–50, z 44–56) and of the cameras' lines there.
 * @type {Record<string, [number, number, string]>}
 */
const CALM = {
  marta: [32.2, 49.2, 'cheer'], pell: [35.6, 66.2, 'cheer'], sefa: [53.8, 66.6, 'cheer'], joss: [25.4, 66.6, 'post'],
  rina: [55.4, 50.4, 'post'], corwin: [60.2, 26.8, 'cheer'], vil_1: [60.2, 52.6, 'post'], vil_2: [20.4, 29.2, 'post'],
  vil_3: [40.2, 84.2, 'cheer'], vil_4: [63.6, 29.6, 'cheer'], vil_5: [20.4, 83.6, 'post'], vil_6: [66.4, 83.2, 'cheer'],
};

/** What the named villagers say once the siege is over (their calm copies). */
function calmTalk(id) {
  const T = {
    marta: ['Old Marta: Seventy years in this village. Never seen the like. Thank you, dear.'],
    pell: ['Pell: Are they really all gone? Even the big horned ones?'],
    sefa: ['Sefa: The baker\'s oven held. Bread tomorrow — I swear it!'],
    joss: ['Old Joss: The granary held. A whole winter\'s grain, saved by strangers.'],
    rina: ['Rina: The sisters are safe. The temple bell will ring for you tonight.'],
    corwin: ['Corwin: I watched its shadow fly north. Toward the Throne.'],
  };
  return T[id] ?? [];
}

/** The lines a plain villager says. */
function villagerLines(id, festival) {
  if (festival) {
    return ['Dance with us! The dragon is dead and the night is young!'];
  }
  return ['Help! They\'re everywhere — run!'];
}

/** The talk scripts of Sunhallow's named villagers (not actors). */
function villagerTalk(id, festival) {
  const T = festival ? {
    tobin: ['Tobin: I\'ll forge you a blade from one of its teeth. Two blades. A whole rack of them!'],
    marta: ['Old Marta: Seventy years I\'ve danced at this bonfire, and never once for a dragon-slayer. Go on, pick up your feet!'],
    pell: ['Pell: When I grow up I\'m going to slay a dragon too. A small one, to start.'],
    sefa: ['Sefa: Saved you a honey cake. Well — I saved you half a honey cake.'],
    joss: ['Old Joss: Tonight the granary is open to all. Eat, eat! You\'ve earned it ten times over.'],
    rina: ['Rina: They rang the temple bell for you. Did you hear it? The whole valley heard it.'],
    corwin: ['Corwin: I watched it fall from the upper town. A star coming down backwards, it was.'],
  } : {
    tobin: [
      'if routed >= 7',
      '  Tobin: They\'re gone. And my forge still stands. I owe you a sword, friend.',
      '  stop',
      'Tobin: Hounds in my forge! Burning hounds! Get them out — I\'ve only a hammer!',
    ],
    marta: [
      'if routed >= 7',
      '  Old Marta: Seventy years in this village. Never seen the like. Thank you, dear.',
      '  stop',
      'Old Marta: Robed devils, throwing fire at my inn! Don\'t just stand there — go!',
    ],
    pell: ['Pell: My mama said hide. I\'m hiding! Is this good hiding?'],
    sefa: ['Sefa: The water\'s all ash! We can\'t put anything out!'],
    joss: ['Old Joss: The granary — a whole winter\'s grain in there. Please!'],
    rina: ['Rina: The temple — the sisters are still inside!'],
    corwin: ['Corwin: Those horned brutes came down the pass road. The pass road!'],
  };
  return T[id] ?? [];
}

// =============================================================================================
// The Wyrmspine: 96 × 128 (the format's largest depth), the climb at golden hour
// =============================================================================================

const WYRM = { W: 96, D: 128 };
/** The boss (Vorthrax's group home) and its arena, relative to it (COMBAT.md §14: `arena`, `gate`). */
const THRONE = { x: 48, z: 14 };
const ARENA_REL = { minX: -14, maxX: 14, minZ: -11, maxZ: 11 };
const GATE_REL = [-3, 11, 3, 11];
/** Terrain level of row j (the climb: 9 at the seam, 25 on the Ashen Throne). */
function wyrmBand(j) {
  if (j >= 122) return 9;
  if (j >= 116) return 10;
  if (j >= 110) return 11;
  if (j >= 104) return 12;
  if (j >= 98) return 13;
  if (j >= 94) return 14; // the south bank
  if (j >= 90) return 7; // the chasm's bed
  if (j >= 78) return 14; // the north bank, the first switchback
  if (j >= 66) return 16; // the second switchback
  if (j >= 50) return 18; // the watchtower plateau
  if (j >= 44) return 19;
  if (j >= 34) return 20; // the Field of Bones
  if (j >= 30) return 21;
  if (j >= 26) return 22; // the Cinder Vents
  return 25; // the Ashen Throne
}
/** The walkable columns of row j: [first, last]. */
function wyrmSpan(j) {
  if (j >= 124) return [38, 58]; // the seam with Sunhallow's pass road (plane x 42–58)
  if (j >= 116) return [Math.round(32 + wob(j, 41, 1.2)), Math.round(64 + wob(j, 42, 1.2))];
  if (j >= 98) return [Math.round(35 + wob(j, 43, 1.6)), Math.round(61 + wob(j, 44, 1.6))];
  if (j >= 94) return [Math.round(18 + wob(j, 45, 1)), Math.round(78 + wob(j, 46, 1))];
  if (j >= 90) return [16, 80]; // (the chasm: water)
  if (j >= 78) return [Math.round(14 + wob(j, 47, 1)), Math.round(82 + wob(j, 48, 1))];
  if (j >= 66) return [Math.round(16 + wob(j, 49, 1)), Math.round(80 + wob(j, 50, 1))];
  if (j >= 50) return [Math.round(18 + wob(j, 51, 1.2)), Math.round(78 + wob(j, 52, 1.2))];
  if (j >= 34) return [Math.round(16 + wob(j, 53, 1.4)), Math.round(80 + wob(j, 54, 1.4))];
  if (j >= 26) return [Math.round(24 + wob(j, 55, 1)), Math.round(72 + wob(j, 56, 1))];
  if (j >= 3) return [34, 61]; // the arena
  return [99, -1];
}
/**
 * The six waves: [wave, group id, kind, count, level, x, z, radius].
 * @type {[wave: number, id: string, kind: string, count: number, level: number, x: number, z: number, radius: number][]}
 */
const WAVES = [
  [1, 'wave1_kobolds_w', 'kobold', 6, 8, 41.5, 101.5, 2.4],
  [1, 'wave1_kobolds_e', 'kobold', 6, 8, 54.5, 100.5, 2.4],
  [2, 'wave2_whelps', 'whelp', 5, 9, 31.5, 83.5, 2.4],
  [2, 'wave2_kobolds', 'kobold', 7, 9, 64.5, 82.5, 2.8],
  [2, 'wave2_imps', 'emberimp', 4, 9, 44.5, 80.5, 2.2],
  [3, 'wave3_kobolds', 'kobold', 8, 9, 46.5, 70.5, 3],
  [3, 'wave3_whelps', 'whelp', 5, 9, 60.5, 72, 2.4],
  [4, 'wave4_kobolds', 'kobold', 7, 10, 37.5, 42.5, 2.8],
  [4, 'wave4_imps', 'emberimp', 6, 10, 58.5, 41.5, 2.8],
  [4, 'wave4_whelps', 'whelp', 5, 10, 48.5, 37.5, 2.4],
  [5, 'wave5_west', 'whelp', 6, 10, 22.5, 37.5, 2.6],
  [5, 'wave5_east', 'kobold', 8, 10, 73.5, 40.5, 3],
  [5, 'wave5_behind', 'emberimp', 5, 10, 48.5, 53.5, 2.4],
  [6, 'wave6_imps', 'emberimp', 7, 10, 34.5, 29.5, 2.8],
  [6, 'wave6_whelps', 'whelp', 7, 10, 62.5, 29.5, 2.8],
  [6, 'wave6_kobolds', 'kobold', 6, 10, 48.5, 36.5, 2.6],
];

function wyrmspine() {
  const { W, D } = WYRM;
  const g = createGrid({ width: W, depth: D, fill: 'a', level: 9, zone: 'mountain' });
  const P = placer(g);

  // ---- terrain: the bands, the walls of red rock, sandstone and basalt ----
  for (let j = 0; j < D; j++) {
    const lv = wyrmBand(j);
    const [left, right] = wyrmSpan(j);
    for (let i = 0; i < W; i++) {
      const n = fbm2(i * 0.19, j * 0.19, { seed: 61, octaves: 3 });
      let ch;
      if (j >= 98) ch = n > 0.6 ? 'r' : n < 0.38 ? 'z' : 'a';
      else if (j >= 66) ch = n > 0.57 ? 'n' : n < 0.4 ? 'y' : 'a';
      else if (j >= 50) ch = n > 0.6 ? 'y' : n < 0.4 ? 'n' : 'a';
      else if (j >= 34) ch = n > 0.66 ? 'q' : n < 0.36 ? 'A' : 'z';
      else if (j >= 26) ch = n > 0.62 ? 'A' : 'B';
      else ch = n > 0.62 ? 'B' : 'A';
      let h = lv;
      if (j >= 90 && j <= 93 && i >= left && i <= right) {
        ch = 'e';
      } else if (i < left || i > right) {
        const d = i < left ? left - i : i - right;
        const m = fbm2(i * 0.12, j * 0.12, { seed: 67, octaves: 2 });
        const base = j >= 90 && j <= 93 ? 14 : lv;
        // (the low sun of golden hour stands in the west: the west walls are lower, so the light reaches the road)
        const west = i < left;
        const rise = (j >= 116 ? 4 : west ? 4 : 7) + (d > 2 ? 2 : 0) + (d > 5 ? (west ? 1 : 2) : 0) + (m > 0.5 ? (west ? 2 : 3) : 0) + (m > 0.64 ? 2 : 0);
        ch = j >= 90 ? 'K' : j >= 44 ? 'R' : 'X';
        h = Math.min(35, base + rise);
      }
      if (j < 3 || (j <= 25 && (i < 34 || i > 61))) {
        // the caldera's rim
        const m = fbm2(i * 0.18, j * 0.18, { seed: 71, octaves: 2 });
        ch = 'X';
        // (the golden-hour sun stands low in the north-west, LightingSystem's -125°: the west and north
        // rims are a low broken lip of basalt near the arena, rising only farther out, so the sun rakes
        // across the floor; the east rim — in the arena's own shadow side — stands high as the backdrop)
        const dw = 34 - i;
        if (i < 34) h = (dw <= 8 ? 26 : dw <= 15 ? 28 : 31) + (m > 0.55 ? 1 : 0);
        else if (i <= 61) h = 26 + (m > 0.6 ? 1 : 0);
        else h = Math.min(35, 31 + (m > 0.45 ? 2 : 0) + (m > 0.6 ? 2 : 0));
      }
      g.set(i, j, ch, h);
    }
  }
  // talus shelves along the walls: one level up, two to three tiles wide (never on the chasm, the arena or the seam)
  for (let j = 26; j < 124; j++) {
    if (j >= 88 && j <= 95) continue;
    const [left, right] = wyrmSpan(j);
    const wl = 2 + Math.round(fbm2(j * 0.21, 3.1, { seed: 75, octaves: 2 }) * 2);
    const wr = 2 + Math.round(fbm2(j * 0.21, 7.3, { seed: 76, octaves: 2 }) * 2);
    const shelf = j >= 98 ? 'u' : j >= 44 ? 'n' : 'q';
    for (let i = left; i < left + wl; i++) if (!ROCK.has(g.T(i, j))) g.set(i, j, shelf, wyrmBand(j) + 1);
    for (let i = right - wr + 1; i <= right; i++) if (!ROCK.has(g.T(i, j))) g.set(i, j, shelf, wyrmBand(j) + 1);
  }
  // rock outcrops in the wide places (blocked: red rock low, sandstone mid, basalt high)
  for (const [cx, cz, rx, rz, up, seed] of /** @type {[number, number, number, number, number, number][]} */ ([
    [38.5, 108.5, 1.8, 1.4, 4, 81], [58.5, 113.5, 1.6, 1.3, 3, 82], [77.5, 80.5, 1.8, 1.5, 4, 83], [17.5, 70.5, 1.5, 1.2, 3, 84],
    [23.5, 57.5, 2, 1.6, 5, 85], [73.5, 57.5, 1.8, 1.5, 4, 86], [63.5, 37.5, 1.6, 1.3, 4, 87], [27.5, 30.5, 1.5, 1.2, 3, 88], [67.5, 30.5, 1.6, 1.2, 3, 89],
  ])) {
    g.blob(cx, cz, rx, rz, (i, j) => {
      if (ROCK.has(g.T(i, j)) || g.isWater(i, j) || STAIRS.has(g.T(i, j))) return;
      g.set(i, j, j >= 90 ? 'K' : j >= 44 ? 'R' : 'X', wyrmBand(j) + up + (fbm2(i * 0.5, j * 0.5, { seed, octaves: 1 }) > 0.5 ? 1 : 0));
    }, { seed, wobble: 0.25 });
  }
  // the canyon walls step down to scrub toward the south border (the camera looks north from beyond it)
  for (let j = 124; j < D; j++) for (let i = 0; i < W; i++) if (g.T(i, j) === 'K') g.set(i, j, 'T', 9);
  // the chasm's water is locked (no road or pad touches it)
  g.rect(0, 90, W - 1, 93, (i, j) => { if (g.T(i, j) === 'e') g.set(i, j, null, null, { lock: true }); });

  // ---- the road ----
  g.path_('Trail', [[48, 127.9], [48, 95]], 4, 'a');
  g.path_('First switchback', [[48, 89.4], [47, 84.5], [36, 82.5], [23.5, 81.5], [23.5, 80]], 3, 'n');
  g.flight('West switchback', 22, 79, 'N', 14, 2, 4);
  g.path_('Second switchback', [[23.5, 77.9], [26, 73], [44, 71], [66, 70.5], [69.5, 69], [69.5, 68]], 3, 'n');
  g.flight('East switchback', 68, 67, 'N', 16, 2, 4);
  g.path_('Watchtower road', [[69.5, 65.9], [68, 60], [58, 55], [50, 51.5], [48, 49]], 3, 'a');
  g.path_('Bone road', [[48, 49], [48, 34]], 4, 'a');
  g.path_('Ash road', [[48, 33.9], [48, 28]], 4, 'A');
  g.flight('Throne steps', 45, 27, 'N', 22, 3, 6);
  // the arena floor: scree and pale sandstone slabs (the sun and the fires read on them), ash in
  // drifts and basalt round the throne; a low basalt parapet along its south edge beside the steps
  g.rect(34, 3, 61, 25, (i, j) => {
    if (i >= 45 && i <= 50 && j >= 25) return;
    if (j === 25) { g.set(i, j, 'X', 26, { lock: true }); return; }
    const n = fbm2(i * 0.17, j * 0.17, { seed: 73, octaves: 2 });
    const throne = Math.hypot(i + 0.5 - 48, (j + 0.5 - 5) * 1.4) < 5;
    g.set(i, j, throne ? 'B' : n > 0.64 ? 'A' : n < 0.36 ? 'n' : 'q', 25, { lock: true });
  });

  // the trailhead's plaza: worn flagstones round the wayshrine, where the party arrives
  g.rect(43, 118, 53, 124, (i, j) => { if (!ROCK.has(g.T(i, j))) { g.set(i, j, 'l', null, { lock: true }); g.pathMask[g.I(i, j)] = 1; } });

  // ---- the bridge over the chasm ----
  P.bridge('chasm_bridge', 48, 94.45, 48, 89.55, 3, 14 * 0.5, 0.12, { name: 'chasm bridge' });

  // ---- landmarks ----
  // the trailhead: sentinel rocks, a wayshrine, a broken wagon
  // the Gate Stones: two standing stones over the road where the climb begins
  crag(P, 'gate_stone_w', 44.6, 114.6, 'pillar', 'sandstone', 3.4, 1.1, 0.3);
  crag(P, 'gate_stone_e', 51.4, 114.6, 'pillar', 'sandstone', 3, 1.1, 1.1);
  crag(P, 'crag_trail_w', 35.5, 119.5, 'hoodoo', 'redrock', 6, 3, 0.3);
  crag(P, 'crag_trail_e', 61.5, 118.5, 'spire', 'sandstone', 8, 3.2, 1.2);
  fire(P, 'shrine_brazier', 52.6, 117.4, 'brazier', 0.9, { smoke: false });
  P.sign(43.4, 119.6, ['↑ {The Wyrmspine} · {the Ashen Throne}', '↓ {Sunhallow}'], { rotation: 0.1, boards: 2 });
  debris(P, 56.6, 121.6, 'cart', 1, true, 2.6);
  debris(P, 55.4, 116.2, 'bones', 0.6, false, 0.8);
  // the red canyon: the Dragon's Fangs
  crag(P, 'fang_west', 40.2, 105.5, 'spire', 'redrock', 12, 3.6, 0.6);
  crag(P, 'fang_east', 56, 104.5, 'spire', 'redrock', 13, 3.8, 2.2);
  crag(P, 'crag_canyon', 38.2, 112.2, 'boulders', 'redrock', 2.2, 2.4, 0.9);
  debris(P, 53.6, 110.8, 'rubble', 1.1, false);
  // the chasm's south bank: an old toll post, fallen timbers
  debris(P, 41.8, 95.6, 'timbers', 1, false, 0.3);
  debris(P, 54.6, 95.8, 'wall', 0.9, false, 0.1);
  P.sign(51.6, 95.5, ['The bridge holds. Mostly.', '— the Sunhallow watch'], { rotation: -0.1, boards: 1 });
  // the switchbacks: cairns
  crag(P, 'cairn_s1', 18.5, 84.5, 'boulders', 'sandstone', 2, 2, 0.2);
  crag(P, 'crag_s2', 78.4, 72.4, 'pillar', 'sandstone', 6, 2.2, 1.7);
  // the alcove east of the first switchback: a natural arch of red rock framing the far peaks
  crag(P, 'arch_east', 75.5, 84.2, 'arch', 'redrock', 6.5, 7, 0.15);
  // the ruined watchtower and its camp
  house(P, 'watchtower', 'The Old Watchtower', 28.5, 55, { width: 5, depth: 5, stories: 2, wall: 'sandstone_brick', upperWall: 'sandstone_brick', flatRoof: true, ruin: 2, shutters: false }, { text: ['The tower\'s stair has fallen in. Old arrows still stand in the walls.'] });
  P.fire(38.5, 54.2, { seat: true, id: 'camp_fire' });
  debris(P, 33.6, 60.2, 'tent', 1, false, 0.2);
  P.crates(41.6, 59.8, 2, 0.3, 0.8);
  P.waystone('waystone_tower', 'Watchtower Waystone', 53.2, 56.4);
  P.chest('chest_tower', 35.2, 62.2, { rotation: S_, gold: 60, potions: 2 });
  // the Field of Bones: a dragon's ribcage, a skull
  debris(P, 27.5, 40.5, 'bones', 2, false, 0.35);
  debris(P, 68.5, 46.5, 'bones', 1.1, false, 2.6);
  debris(P, 38.6, 47.4, 'bones', 0.7, false, 1.2);
  debris(P, 60.4, 36.2, 'bones', 0.8, true, 4.1);
  P.chest('chest_bones', 22.8, 46.6, { rotation: E_, gold: 120, potions: 1, upgrade: 'attack' });
  // the Cinder Vents
  for (const [x, z, s] of [[30.5, 31.5, 1], [40.5, 28.5, 0.8], [56.2, 32.6, 0.9], [66.5, 28.5, 1.1], [27.5, 27.5, 0.7], [69.4, 32.2, 0.8]]) fire(P, null, x, z, 'embers', s);
  P.waystone('waystone_vents', 'Cinder Waystone', 53.6, 30.4);
  // the Ashen Throne: blazes at the corners, braziers flanking the throne (rim light behind the
  // boss), glowing fissures of coals across the floor, bones, the throne rock
  for (const [x, z] of [[37.5, 6.5], [58.5, 6.5], [37.5, 21.5], [58.5, 21.5]]) fire(P, null, x, z, 'blaze', 1.3);
  for (const [x, z] of [[43.2, 4.4], [52.8, 4.4]]) fire(P, null, x, z, 'brazier', 1.3, { smoke: false });
  for (const [x, z, sz] of [[40.6, 9.4, 0.7], [41.8, 10.6, 0.6], [55.2, 9.2, 0.7], [56.2, 10.4, 0.55], [42.2, 18.8, 0.6], [53.8, 19.2, 0.65], [36.4, 17.2, 0.6], [59.8, 11.6, 0.6]]) fire(P, null, x, z, 'embers', sz, { smoke: false });
  crag(P, 'throne_rock', 48, 4.6, 'mesa', 'basalt', 3, 5.2, 0);
  for (const [x, z, s, r] of [[38.5, 14.5, 0.7, 1.6], [58.5, 15.5, 0.6, 1.2], [42.5, 6.2, 0.45, 0.2], [54.2, 6.0, 0.5, 3.1]]) debris(P, x, z, 'bones', s, true, r);
  debris(P, 57.2, 22.6, 'rubble', 1, true);
  P.emit('dust', 48, 110, [30, 4, 24], 40, 1.8);
  P.emit('smoke', 48, 30, [44, 6, 8], 30, 2.4);
  P.emit('embers', 48, 30, [44, 4, 8], 40, 1.4);
  P.emit('embers', 48, 14, [26, 5, 20], 50, 2.4);

  // ---- the climb's dressing: braziers at the bridge heads, prayer flags on the switchbacks, the camp ----
  for (const [x, z] of [[45.2, 95.4], [50.8, 95.4], [45.2, 88.3], [50.8, 88.3]]) fire(P, null, x, z, 'brazier', 0.8, { smoke: false });
  P.add('garland', { x0: 29.5, z0: 79.3, x1: 44.5, z1: 79.1, opts: { kind: 'pennants', sag: 0.7, posts: true, seed: P.nextSeed() } });
  P.add('garland', { x0: 31.5, z0: 67.3, x1: 47.5, z1: 67.4, opts: { kind: 'pennants', sag: 0.8, posts: true, seed: P.nextSeed() } });
  P.add('garland', { x0: 31.6, z0: 51.6, x1: 40.4, z1: 51.2, opts: { kind: 'pennants', sag: 0.5, posts: true, seed: P.nextSeed() } });
  for (const [x, z] of [[24.6, 60.6], [32.6, 49.4]]) debris(P, x, z, 'wall', 1, false, 0.1);
  debris(P, 36.4, 61.2, 'tent', 0.9, false, -0.4);
  for (const [x, z] of [[40.4, 57.8], [33.4, 57.2]]) P.barrel(x, z);
  for (const [x, z, sz, r] of [[42.6, 44.6, 0.6, 2.1], [56.6, 47.6, 0.5, 0.9], [33.2, 44.8, 0.6, 3.3], [44.2, 35.8, 0.5, 5.1]]) debris(P, x, z, 'bones', sz, false, r);
  for (const [x, z] of [[40.4, 125.6], [56.4, 125.4]]) tree(P, 'juniper', x, z, 3.4);

  // ---- trees, rocks ----
  for (const [x, z, h] of [[33.4, 123.4, 3.8], [62.6, 122.6, 4], [36.4, 108.4, 3.6], [59.8, 99.4, 3.8], [20.4, 95.4, 3.6], [76.4, 95.6, 3.8], [17.6, 80.6, 3.8], [79.4, 82.6, 4], [19.6, 68.4, 3.6], [76.6, 74.6, 3.8], [21.4, 61.6, 4], [74.6, 53.6, 3.6]]) tree(P, 'juniper', x, z, h);
  for (const [x, z, h, charred] of [[41.4, 112.6, 4.6, false], [30.6, 96.6, 4.4, false], [62.6, 80.6, 4.4, false], [56.6, 68.6, 4.2, false], [64.4, 60.6, 4.6, false], [19.6, 49.6, 4.8, true], [76.2, 44.6, 4.4, true]]) tree(P, 'deadwood', x, z, h, charred ? { charred: true } : {});
  for (const [x, z, s, st] of /** @type {[number, number, number, string][]} */ ([[52.6, 125.6, 0.9, 'redrock'], [40.6, 115.4, 1, 'redrock'], [58.6, 108.6, 1.1, 'redrock'], [43.6, 98.6, 0.8, 'sandstone'], [26.6, 86.6, 1, 'sandstone'], [74.4, 86.2, 0.9, 'sandstone'], [34.6, 68.4, 0.9, 'sandstone'], [58.6, 75.6, 1, 'sandstone'], [64.6, 62.6, 1.1, 'sandstone'], [52.6, 60.6, 0.8, 'redrock'], [30.6, 34.4, 1, 'basalt'], [60.4, 48.6, 0.9, 'basalt'], [26.6, 33.6, 1.2, 'basalt'], [70.6, 29.6, 1, 'basalt']])) rock(P, x, z, s, st);

  // ---- people: the companions (for the start presets), the wounded watchman ----
  companions(P, [48, 119.6]);
  P.npc('garrick', 'Garrick', 'guard', 41.5, 61.4, '#8fb3d9', [], {
    facing: 'down', wander: 0, behaviour: 'cower',
    spec: { hat: 'helmet', beard: 'mustache', hair: 'hairWhite', outfit: { top: '#5a6b82', bottom: '#4a4450', accent: 'metal', style: 'tabard', shirt: 'metal' } },
    talk: [
      'if dragon-descends',
      '  Garrick: I heard it land. The whole mountain heard it land.',
      '  stop',
      'Garrick: You\'re Sunhallow\'s heroes, then. I held this tower as long as I could.',
      '- The brood came down off the Throne like a rockslide. Little ones — but so many.',
      '- Rest by the stone if you need it. It still remembers how to heal.',
    ],
  });

  // ---- combat ----
  for (const [wave, id, kind, count, level, x, z, radius] of WAVES) P.enemy(id, kind, count, level, x, z, radius, { swarm: true, when: `wave-${wave}` });
  P.enemy('vorthrax', 'dragon', 1, 10, THRONE.x, THRONE.z, 1, { name: 'Vorthrax', arena: { ...ARENA_REL }, gate: [...GATE_REL], when: 'dragon-descends' });
  P.add('skyDragon', { id: 'sky_vorthrax', minX: 16, maxX: 80, minZ: 30, maxZ: 120, interval: [7, 11], volley: 2, radius: 2.4, power: 1.2, leave: 'N', ambient: true, unless: 'dragon-descends' });

  // ---- story ----
  marker(P, 'trail-vista', 48, 70, 'down');
  marker(P, 'trail-halt', 48, 116.5, 'up');
  for (const [name, x, z] of /** @type {[string, number, number][]} */ ([['trail-seraphine', 46.2, 121.6], ['trail-lyra', 49.8, 121.6], ['trail-brannoc', 51.4, 122.2]])) marker(P, name, x, z, 'up');
  marker(P, 'fangs', 48, 105, 'down');
  // (the cutscenes' looks: the four at the trailhead, the canyon floor of wave 1, the vents of wave 6)
  marker(P, 'trail-row', 48.9, 121.7, 'down');
  marker(P, 'canyon-floor', 48, 103, 'down');
  marker(P, 'canyon-line', 48, 110.6, 'down');
  marker(P, 'vents-floor', 48, 32, 'down');
  marker(P, 'vents-view', 48, 29, 'down');
  marker(P, 'throne-centre', THRONE.x, THRONE.z, 'down');
  marker(P, 'throne-sky', THRONE.x, 2, 'down');
  marker(P, 'throne-halt', 48, 19.8, 'up');
  // (the descent's look, low behind the four; the boss card's look, 11.5 u west of the throne: the landed dragon right of the card in every language — VQ-11;
  // where Aldric steps forward for the last battle cry)
  marker(P, 'throne-fall', 48, 16, 'down');
  marker(P, 'throne-card', 35.5, 14, 'down');
  marker(P, 'throne-rally', 48, 18.4, 'up');
  for (const [name, x, z] of [['throne-seraphine', 46.2, 20.6], ['throne-lyra', 49.8, 20.6], ['throne-brannoc', 51.6, 18.4]]) marker(P, name, x, z, 'up');
  event(P, 'ev_arrival', [0, 0, 2, 2], { on: 'arrive', once: true, if: 'stage:slay < climb', run: ['call ascent'] });
  event(P, 'ev_wave_1', [30, 112, 66, 114], { on: 'enter', once: true, run: ['call wave-1'] });
  event(P, 'ev_wave_2', [40, 84, 56, 87.5], { on: 'enter', once: true, background: true, run: ['set wave-2', 'var waves + 1', 'bark lyra Wings — and teeth! Off the bridge, quickly!', 'wait 2.4', 'bark brannoc Both ends of the ledge! Back to back!'] });
  event(P, 'ev_wave_3', [20, 73, 28, 76.5], { on: 'enter', once: true, background: true, run: ['set wave-3', 'var waves + 1', 'bark brannoc Up the ledge — more of them!'] });
  event(P, 'ev_wave_4', [30, 48, 66, 50], { on: 'enter', once: true, background: true, run: ['set wave-4', 'var waves + 1', 'bark seraphine Among the bones — they were waiting for us!'] });
  event(P, 'ev_wave_5', [36, 37.6, 60, 39.6], { on: 'enter', once: true, background: true, run: ['set wave-5', 'var waves + 1', 'bark brannoc Flanks! Left and right — and behind!', 'wait 2', 'bark lyra Oh, wonderful. All of them at once.'] });
  event(P, 'ev_wave_6', [36, 32, 60, 34], { on: 'enter', once: true, run: ['call wave-6'] });
  event(P, 'ev_watchtower', [26, 50, 50, 64], { on: 'enter', once: true, background: true, run: ['emote garrick !', 'bark garrick Over here! By the stone — it still works!'] });
  event(P, 'ev_lair', [42, 20, 54, 24.9], { on: 'enter', once: true, if: 'not dragon-descends', run: ['call lair'] });
  event(P, 'ev_slain', [44, 10, 52, 18], { on: 'cleared', group: 'vorthrax', once: true, run: ['call death'] });
  P.add('exit', { id: 'exit_south', minX: 36, maxX: 61, minZ: 126.6, maxZ: 128, to: 'sunhallow', mode: 'walk' });
  P.add('entrance', { id: 'trailhead', x: 48, z: 121.4, name: 'trailhead', facing: 'up' });
  P.add('entrance', { id: 'throne_steps', x: 48, z: 29.4, name: 'throne-steps', facing: 'up' });
  region(P, 'region_throne', 'The Ashen Throne', 'The Wyrmspine', [0, 0, W, 26], 'The lair of Vorthrax');
  region(P, 'region_vents', 'The Cinder Vents', 'The Wyrmspine', [0, 26, W, 34]);
  region(P, 'region_bones', 'The Field of Bones', 'The Wyrmspine', [0, 34, W, 50], 'Here a dragon fell, long ago');
  region(P, 'region_tower', 'The Old Watchtower', 'The Wyrmspine', [0, 50, W, 66], 'A waystone still glows');
  region(P, 'region_switchbacks', 'The Switchbacks', 'The Wyrmspine', [0, 66, W, 89]);
  region(P, 'region_chasm', 'The Chasm Bridge', 'The Wyrmspine', [0, 89, W, 98]);
  region(P, 'region_canyon', 'The Red Canyon', 'The Wyrmspine', [0, 98, W, 116], 'Beneath the Dragon\'s Fangs');
  region(P, 'region_trailhead', 'The Trailhead', 'The Wyrmspine', [0, 116, W, D]);

  const rows = g.rows(levelToChar);
  /** @type {any} */
  const raw = {
    format: LEVEL_FORMAT,
    version: LEVEL_VERSION,
    name: 'The Wyrmspine',
    subtitle: 'The Climb at Golden Hour',
    author: 'Luminati',
    description: 'Chapter two of Vanquish the Evil Dragon: the long climb from Sunhallow to the Ashen Throne at golden hour — the red canyon, the chasm bridge, the switchbacks, the old watchtower, the Field of Bones and the Cinder Vents — through six waves of the dragon\'s brood, to Vorthrax himself. Generated by tools/make-vanquish-the-evil-dragon.mjs.',
    width: W,
    depth: D,
    waterLevel: 0.4,
    water: { flow: [0.6, 0], reflect: 0.16, neutral: 0.5, glint: 0.4 },
    environment: {
      timeOfDay: 17.3,
      clock: false,
      weather: 'clear',
      border: 'forest',
      outerScenery: true,
      godRays: true,
      dust: true,
      music: true,
      camera: { distance: 30, pitch: 34 },
      highGround: null,
      titleCamera: { x: 48, z: 60, y: 9, driftX: 5, driftZ: 4, distance: 40 },
      fogScale: 0.7,
      scenery: { southGap: 8 },
      godRayAreas: [{ minX: 30, maxX: 66, minZ: 96, maxZ: 120, y: 5.5, count: 3, seed: 17 }, { minX: 20, maxX: 76, minZ: 34, maxZ: 64, y: 9.5, count: 4, seed: 19 }],
      climate: 'arid',
      respawn: false,
      soundtrack: { explore: 'ascent', battle: 'ascent', boss: 'dragon' },
      // the low sun streaked two to four full-width lines through the heroes, the caldera and the
      // boss card at the look's 2.2 (promo CR-08): the climb and the lair halve the lens streaks
      cinematic: { streaks: 1.1 },
    },
    spawn: { x: 48, z: 121.4, facing: 'up' },
    legend: LEGEND,
    tiles: rows.tiles,
    heights: rows.heights,
    objects: P.objects.map(canonicalObject),
  };
  return { raw, g };
}

// =============================================================================================
// The campaign
// =============================================================================================

const campaignRaw = {
  format: CAMPAIGN_FORMAT,
  version: 1,
  name: 'Vanquish the Evil Dragon',
  subtitle: 'A Luminati campaign',
  title: { title: 'VANQUISH THE EVIL DRAGON', subtitle: 'Fire over Sunhallow', credit: 'Luminati 2.5D Pixel-Art Engine · three.js' },
  look: 'cinematic',
  player: structuredClone(PLAYER),
  progress: { level: 10, potions: 5 },
  controls: { time: false, weather: false },
  start: { level: 'sunhallow', entrance: 'south-road' },
  // (the Wyrmspine north of Sunhallow: the pass road crosses the seam at plane x 46–49)
  levels: [
    { id: 'sunhallow', at: [4, 128] },
    { id: 'wyrmspine', at: [0, 0] },
  ],
  chapters: [
    { id: 'siege', title: 'Chapter One', subtitle: 'Fire over Sunhallow' },
    { id: 'ascent', title: 'Chapter Two', subtitle: 'Into the Wyrmspine', when: 'village-saved' },
    { id: 'festival', title: 'Chapter Three', subtitle: 'The Bonfire', when: 'dragon-slain', levels: { sunhallow: 'sunhallow-festival' } },
  ],
  story: ['main.json', 'dialogue.story'],
};

// =============================================================================================
// The story files
// =============================================================================================

/** story/main.json: what the whole story shares. */
const STORY_MAIN = {
  vars: { routed: 0, waves: 0 },
  quests: {
    defend: {
      title: 'Fire over Sunhallow',
      text: 'Monsters came down from the Wyrmspine at dawn and are tearing Sunhallow apart, while a dragon circles overhead and hurls fire at the ground.',
      stages: [
        { id: 'routing', text: 'Mira begged us to save Sunhallow: seven packs of monsters besiege its houses. Destroy every one of them.' },
      ],
      goals: [{ text: 'Monster packs destroyed (${routed} of 7)', done: 'routed >= 7' }],
    },
    slay: {
      title: 'Slay the Ashen Tyrant',
      text: 'Vorthrax, the Ashen Tyrant, nests on the Ashen Throne high in the Wyrmspine. End him before nightfall.',
      stages: [
        { id: 'hunt', text: 'Elder Hesk named the dragon: Vorthrax, the Ashen Tyrant. The pass road north of Sunhallow climbs to his lair.' },
        { id: 'climb', text: 'The road up the Wyrmspine swarms with the dragon\'s brood. Climb to the Ashen Throne.' },
        { id: 'throne', text: 'The Ashen Throne. Vorthrax came down out of the sky to meet us.' },
        { id: 'slain', text: 'Vorthrax is slain. Tonight Sunhallow lights its bonfire.' },
      ],
      goals: [
        { text: 'Waves of the brood weathered (${waves} of 6)', done: 'waves >= 6' },
        { text: 'Reach the Ashen Throne', done: 'dragon-descends' },
        { text: 'Slay Vorthrax, the Ashen Tyrant', done: 'dragon-slain' },
      ],
    },
  },
  actors: {
    seraphine: { name: 'Sister Seraphine', preset: 'cleric', portraitColor: COMPANIONS.seraphine.portraitColor, talk: 'seraphine' },
    lyra: { name: 'Lyra', preset: 'scholar', portraitColor: COMPANIONS.lyra.portraitColor, talk: 'lyra' },
    brannoc: { name: 'Brannoc', preset: 'guard', portraitColor: COMPANIONS.brannoc.portraitColor, talk: 'brannoc' },
    mira: { name: 'Mira', preset: 'villager', portraitColor: MIRA.portraitColor, talk: 'mira' },
    hesk: { name: 'Elder Hesk', preset: 'elder', portraitColor: HESK.portraitColor, talk: 'hesk' },
  },
  events: [
    // the party: whoever is not a member yet joins on arrival — a new journey (the opening calls it
    // first), a start preset (&story=wyrmspine / lair / festival) — so every start has all four
    { id: 'rally', on: 'arrive', if: 'party < 3', run: 'rally' },
  ],
  starts: {
    wyrmspine: { level: 'wyrmspine', entrance: 'trailhead', vars: { 'village-saved': 1, routed: 7 }, quests: { defend: 'done', slay: 'hunt' } },
    lair: { level: 'wyrmspine', entrance: 'throne-steps', vars: { 'village-saved': 1, routed: 7, waves: 6 }, quests: { defend: 'done', slay: 'climb' } },
    festival: { level: 'sunhallow', entrance: 'festival', vars: { 'village-saved': 1, 'dragon-descends': 1, 'dragon-slain': 1, routed: 7, waves: 6 }, quests: { defend: 'done', slay: 'done' } },
  },
};

/**
 * The shot sizes (`shot on <who>` looks at an actor's chest; `lift` raises the look): a close-up
 * (`cu`, the face — a speaker's line), a medium shot (`ms`), a low angle (`low`, a hero's line or
 * stance: the camera at chest height, the look raised). `yaw` 0 looks from the south (an actor
 * facing up shows its back), 180 from the north (its face). Each waits until the camera is there.
 * @param {string} who @param {number} yaw @param {number} [s] the move's length (0: a cut)
 */
const cu = (who, yaw, s = 0.6) => `shot on ${who} yaw ${yaw} pitch 12 dist 9.5 fov 28 lift 0.6 ${s}`;
/** @param {string} who @param {number} yaw @param {number} [s] */
const ms = (who, yaw, s = 0.8) => `shot on ${who} yaw ${yaw} pitch 16 dist 13 fov 30 lift 0.5 ${s}`;
/** @param {string} who @param {number} yaw @param {number} [s] */
const low = (who, yaw, s = 0.8) => `shot on ${who} yaw ${yaw} pitch 6 dist 10 fov 30 lift 0.2 ${s}`;

/**
 * story/dialogue.story: the cutscenes and the talk (`== <script id>` sections). Direction (the
 * director's runtime): a `shot` with a length waits until the camera is there unless `nowait`; an
 * orbit goes on through later shots until `orbit 0`; an arrival cutscene whose first top-level
 * `fade` is `fade in` opens on black (no frame of play, no level banner), and a run that ends on
 * black keeps the screen covered into the next level's opening; `title` waits ≈ 4.5 s; `flash`,
 * `effect`, `pose` do not wait; the story's clocks run in real time under `slowmo`. Shot and
 * reverse shot: the heroes face north (where they are going), so their faces are framed from the
 * north (yaw 160–200) and the people they talk to from the south over their shoulders. Every held
 * shot moves (a cut, then a `… <s> nowait` push of 1–1.5 u under the line); a member's `face <m> down`
 * turns it toward the camera as it is now (re-faced after every cut that turns the camera; villagers
 * keep world facings), and a zero-length `walk <m> <its mark>` pins a member after a `teleport` so the
 * follow does not pull it out of the row. On the peaceful festival the villagers, the player and the
 * members pose on their festival sheets (`PartyMember.posedBy`, chosen at build).
 */
const STORY_TEXT = {
  // ---- the party (DRAGON_CAMPAIGN.md §5.4): the three join as their classes ----
  rally: [
    'if not party:seraphine',
    '  party join seraphine as cleric support',
    'if not party:lyra',
    '  party join lyra as icemage balanced',
    'if not party:brannoc',
    '  party join brannoc as greatshield balanced',
  ],

  // ---- 1–2. The opening: the road into a burning village (Sunhallow, a new journey; ≈ 58 s read) ----
  opening: [
    'cutscene',
    '# (a new journey: nobody is in the party yet — plain joins, no block before the fade in, so the game opens on black)',
    'party join seraphine as cleric support',
    'party join lyra as icemage balanced',
    'party join brannoc as greatshield balanced',
    'music dread',
    'teleport player road-start up',
    '# on black: low behind the party on the south road; the walk and the crane start under the fade in, so the first image moves (promo CR-07)',
    'shot on player yaw 0 pitch 6 dist 9 fov 32 lift 1.4',
    'walk player road-halt nowait',
    'shot on player pitch 26 dist 24 fov 36 lift 2 5.6 nowait',
    'fade in 2.5',
    'wait 0.9',
    'effect fireball fireball-cooper',
    'pose vil_3 cower 3',
    'wait 1.1',
    'shake 0.35',
    'effect flames fireball-cooper 1.2',
    'effect smoke fireball-cooper 1.6',
    'wait 1.1',
    'wait player',
    '# establishing: the whole village under smoke from high, a slow push in that runs under the title (promo S05); the party falls in line abreast meanwhile',
    'shot on vista yaw 0 pitch 46 dist 50 fov 40 lift 0',
    'walk seraphine halt-seraphine nowait',
    'walk lyra halt-lyra nowait',
    'walk brannoc halt-brannoc nowait',
    'shot on vista pitch 40 dist 40 7 nowait',
    'wait 0.4',
    'sfx roarFar',
    'wait 0.4',
    'effect fireball fireball-street 1.2',
    'wait 1.4',
    '# the title hit: the blast, a gold flash, a shake and the card on one instant (promo S05)',
    'effect explosion fireball-street 1.3',
    'flash gold 0.35',
    'shake 0.4',
    'title Vanquish the Evil Dragon',
    '# the four from the front, high enough for the road and the window (promo S02 v4); the members show the row they are given (down: toward the camera); Mira runs down the main street while Brannoc speaks',
    'shot on road-group yaw 165 pitch 28 dist 17 fov 32 lift 0.3',
    'face seraphine down',
    'face lyra down',
    'face brannoc down',
    'pose player ready',
    'walk mira mira-meet run nowait',
    'shot on road-group yaw 170 pitch 26 dist 15 4.5 nowait',
    'Brannoc: Smoke on the road, smoke in the sky. And that was no thunder.',
    'wait mira',
    '# Mira from the front through the gap between Aldric and Lyra (nothing white on the axis), kneeling, a slow push; every reverse is a cut',
    'shot on mira yaw 2 pitch 22 dist 8.5 fov 28 lift 0.4',
    '# (a villager\'s facing is taken against the camera\'s yaw: face her again after every turn of the camera)',
    'face mira player',
    'pose mira kneel',
    'shot on mira dist 7.5 6 nowait',
    'Mira: Please — you have swords! Monsters came down from the mountain at first light. They\'re tearing Sunhallow apart!',
    'shot on brannoc yaw 200 pitch 12 dist 9 fov 28 lift 0.6',
    'face brannoc mira',
    'face mira player',
    'shot on brannoc dist 8 3 nowait',
    'Brannoc: Breathe, lass. How many, and where?',
    'pose mira none',
    '# her warning from the other side, closer (not the same angle twice)',
    'shot on mira yaw 330 pitch 20 dist 7.5 fov 26 lift 0.5',
    'face mira player',
    'shot on mira dist 6.5 8 nowait',
    'Mira: Seven packs — the granary, the smithy, the temple… And above it all, a dragon. No arrow can reach it. You see its shadow, then the fire falls.',
    '# the line answered: the fire falls on the road ahead of them (promo S02 -> S03)',
    'sfx roarFar',
    'shot on fireball-road yaw 6 pitch 14 dist 20 fov 34 lift 1.5',
    'shot on fireball-road dist 17 2.6 nowait',
    'wait 0.6',
    'effect fireball fireball-road 1.3',
    'wait 1.2',
    'shake 0.4',
    'effect flames fireball-road 1.2',
    'wait 0.6',
    'shot on lyra yaw 160 pitch 12 dist 9 fov 28 lift 0.6',
    'emote mira !',
    'face lyra mira',
    'face brannoc mira',
    'face mira player',
    'shot on lyra dist 8 3.5 nowait',
    'Lyra: A dragon, then. And here I thought this would be a quiet errand.',
    'shot on seraphine yaw 185 pitch 12 dist 9 fov 28 lift 0.6',
    'face seraphine mira',
    'face lyra mira',
    'face mira player',
    'shot on seraphine dist 8 4 nowait',
    'Seraphine: Peace, child. You ran through fire to find us. It will not be for nothing.',
    'shot on player yaw 200 pitch 12 dist 8.5 fov 30 lift 0.5',
    'face mira player',
    'shot on player yaw 196 dist 7.5 6 nowait',
    'player: Brannoc, the front. Lyra, Seraphine, the flanks. Mira — get clear. We\'ll give you your village back.',
    'bark mira Go — and may the sun go with you!',
    'walk mira mira-refuge run nowait',
    'home mira 37.6 90.6',
    'quest defend start',
    'quest defend stage routing',
    'pose player none',
    'music siege',
    'shot reset 1.2',
  ],

  // ---- 4. Victory: the last pack falls, the dragon flees north ----
  victory: [
    'cutscene',
    'wait 0.6',
    'music off',
    'sfx roar',
    'shake 0.7',
    '# Lyra hears it: high in front of her, her face turned up (clear of the roofs wherever the last pack fell); a zero-length walk directs her',
    'walk lyra lyra',
    'shot on lyra yaw 0 pitch 48 dist 13 fov 32 lift 0.8 1.2',
    'face lyra down',
    'shot on lyra dist 11 4 nowait',
    'Lyra: That was the last of them. Listen — the beast knows it, too.',
    '# the dragon leaves (the chapter banner held until play): its shadow sweeps low over the square, then away north to the pass (promo S11; the escape enters behind the look point)',
    'shot on stage-centre yaw 0 pitch 34 dist 34 fov 36 lift 1',
    'set village-saved',
    'sfx wingbeat',
    'shot on escape-north pitch 30 dist 40 5 nowait',
    'wait 4.6',
    'shot on pass-view yaw 0 pitch 30 dist 40 fov 38 lift 0 2.5',
    '# from the pass, back over the smoking village',
    'shot on vista yaw 180 pitch 30 dist 42 fov 34 lift 2',
    'shot on vista yaw 186 dist 38 2.4 nowait',
    'wait 1.6',
    'fade out 0.8',
    'teleport player stage-aldric up',
    'teleport seraphine stage-seraphine up',
    'teleport lyra stage-lyra up',
    'teleport brannoc stage-brannoc up',
    '# (each member pinned on its mark: a zero-length walk directs it, so the follow does not pull it out of the row)',
    'walk seraphine stage-seraphine nowait',
    'walk lyra stage-lyra nowait',
    'walk brannoc stage-brannoc nowait',
    'teleport mira stage-mira down',
    'teleport hesk stage-hesk down',
    '# (the village is calm now: the panicking villagers are replaced by their calm copies, out of the shots)',
    'set sunhallow-calm',
    '# (they live here now: nobody walks home mid-speech, and the festival finds them in the square)',
    `home mira ${STAGE.mira.join(' ')}`,
    `home hesk ${STAGE.hesk.join(' ')}`,
    'effect dust stage-centre 0.6',
    '# the square over the heroes\' shoulders, a slow push through the fade in (each villager faced again after every turn of the camera)',
    'shot on stage-centre yaw 0 pitch 22 dist 16 fov 34 lift 0.4',
    'face mira player',
    'face hesk player',
    'music ascent',
    'shot on stage-centre yaw 6 pitch 20 dist 13 6 nowait',
    'fade in 1.2',
    'pose mira cheer 2.5',
    'wait 0.6',
    '# Mira alone under her awning (nobody on the axis)',
    'shot on mira yaw 345 pitch 14 dist 8.5 fov 28 lift 0.5',
    'shot on mira dist 7.5 4 nowait',
    'Mira: You did it! Not one of them left standing!',
    '# the elder, from the side he faces (the player\'s), clear of the heroes',
    'shot on hesk yaw 310 pitch 15 dist 9 fov 28 lift 0.6',
    'pose hesk bow 2',
    'shot on hesk dist 8 5 nowait',
    'Hesk: Sunhallow will not forget this day, strangers. Nor the names of those who saved it.',
    '# the reverse: the four abreast, their faces from the north',
    'shot on stage-row yaw 180 pitch 16 dist 13 fov 32 lift 0.4',
    'face seraphine down',
    'face lyra down',
    'face brannoc down',
    'shot on stage-row yaw 176 dist 11.5 5 nowait',
    'Brannoc: Save the thanks, Elder. That beast will be back — and hungrier.',
    '# the elder names the dragon and the north: his face, a slow push through both lines',
    'shot on hesk yaw 320 pitch 16 dist 8.5 fov 28 lift 0.6',
    'face hesk player',
    'shot on hesk yaw 326 dist 7.2 12 nowait',
    'Hesk: Aye. Vorthrax, the Ashen Tyrant. My grandfather\'s grandfather saw him last, and lived to wish he hadn\'t.',
    'Hesk: He nests on the Ashen Throne, in the Wyrmspine — the mountains to the north. The old pass road climbs straight to it.',
    'shot on mira yaw 330 pitch 16 dist 8 fov 28 lift 0.5',
    'face mira player',
    'shot on mira dist 7 3.5 nowait',
    'Mira: Half a day\'s walk. If nothing stops you.',
    'shot on stage-aldric yaw 175 pitch 14 dist 10 fov 30 lift 0.4',
    'face seraphine down',
    'face lyra down',
    'face brannoc down',
    'shot on stage-aldric yaw 182 dist 8.8 7 nowait',
    'Lyra: Something will. Something always does.',
    'Seraphine: Then we go now, while the light holds. No other village will burn.',
    'shot on player yaw 205 pitch 14 dist 9 fov 30 lift 0.6 0.8',
    'face mira player',
    'face hesk player',
    'pose player victory 2',
    'shot on player yaw 200 dist 8 4 nowait',
    'player: Before nightfall, then. We end this on the Ashen Throne.',
    '# on black into the Wyrmspine (its arrival opens with a fade in); the quests move on under the black (their toasts stacked over the resolve and the fade: the arrival\'s own tells the player), the title card over it',
    'fade out 1.5',
    'quest defend done',
    'quest slay start',
    'quest slay stage hunt',
    'title Golden Hour | The road to the Ashen Throne',
    'travel wyrmspine trailhead',
  ],

  // ---- 5. The Wyrmspine at golden hour (opens on black: a travel from the victory, or a start) ----
  ascent: [
    'cutscene',
    'music ascent',
    '# on black: high over the Dragon\'s Fangs, the long road climbing to the peaks',
    'shot on fangs yaw 0 pitch 30 dist 46 fov 34 lift 4',
    'shot on fangs pitch 28 dist 42 2.6 nowait',
    'fade in 2',
    '# (a start preset: the companions waiting at the trailhead join while the camera is far; all fall in beside Aldric)',
    'call rally',
    'teleport seraphine trail-seraphine up',
    'teleport lyra trail-lyra up',
    'teleport brannoc trail-brannoc up',
    '# (pinned on their marks: zero-length walks direct them)',
    'walk seraphine trail-seraphine nowait',
    'walk lyra trail-lyra nowait',
    'walk brannoc trail-brannoc nowait',
    'wait 0.6',
    '# the crane comes down the road to the party at the trailhead',
    'shot on player yaw 0 pitch 16 dist 15 fov 32 lift 1.8 4.5',
    'sfx roarFar',
    '# their faces in the low sun, the road behind them: one slow push through the three lines (promo S13)',
    'shot on trail-row yaw 178 pitch 14 dist 12 fov 30 lift 0.4',
    'face seraphine down',
    'face lyra down',
    'face brannoc down',
    'shot on trail-row yaw 182 dist 9.5 12 nowait',
    'Lyra: Golden hour. Of course it is golden hour. Every legend ends at golden hour.',
    'Brannoc: Then let\'s not make it ours. Shields up from here on.',
    'pose brannoc ready',
    'Seraphine: Look at the ridges — the brood is everywhere. He knows we are coming.',
    'shot on player yaw 195 pitch 12 dist 8.5 fov 28 lift 0.5',
    'pose player ready',
    'shot on player dist 7.5 3 nowait',
    'player: Let him know. Up, and quickly.',
    'quest slay stage climb',
    'shot reset 1',
  ],

  // ---- 6. The first and the last wave (the others are barks beside play); each shot frames the foes ----
  'wave-1': [
    'cutscene',
    'set wave-1',
    'var waves + 1',
    '# Brannoc steps out in front of the others to hold the line while the camera finds the brood on the canyon floor',
    'walk brannoc canyon-line run nowait',
    'shot on canyon-floor yaw 0 pitch 26 dist 18 fov 36 lift 1 0.8',
    'sfx yip',
    'shot on canyon-floor yaw 4 dist 15.5 2.5 nowait',
    'wait 0.9',
    'wait brannoc',
    '# Brannoc, out in front, turns to the others: nobody between him and the camera',
    'shot on brannoc yaw 190 pitch 12 dist 8.5 fov 30 lift 0.5',
    'face brannoc down',
    'pose brannoc ready 1.5',
    'shot on brannoc dist 7.5 3 nowait',
    'Brannoc: Scalekin, down the canyon! Hold the line!',
    'shot reset 0.8',
  ],
  'wave-6': [
    'cutscene',
    'set wave-6',
    'var waves + 1',
    '# high over the vents, then down into the brood (promo S15); the imps in the vents',
    'shot on vents-floor yaw 0 pitch 40 dist 30 fov 38 lift 0 0.8',
    'sfx screech',
    'shot on vents-floor yaw 10 pitch 20 dist 17 fov 34 lift 1.2 2.5',
    'shot on wave6_imps yaw 20 pitch 18 dist 14 fov 34 lift 1',
    'shot on wave6_imps yaw 26 dist 12.5 2.5 nowait',
    'wait 1',
    '# the speakers, each turned to the others (zero-length walks direct them)',
    'walk seraphine seraphine',
    'shot on seraphine yaw 165 pitch 14 dist 8.5 fov 30 lift 0.5',
    'face seraphine down',
    'shot on seraphine dist 7.5 3 nowait',
    'Seraphine: The ground itself is burning. The Throne must be close.',
    'walk brannoc brannoc',
    'shot on brannoc yaw 330 pitch 18 dist 9 fov 32 lift 0.6',
    'face brannoc down',
    'pose brannoc ready',
    'shot on brannoc dist 8 3 nowait',
    'Brannoc: Then they\'ll make their stand here. Hold together!',
    'shot reset 0.8',
  ],

  // ---- 7. The Ashen Throne: Vorthrax descends ----
  lair: [
    'cutscene',
    '# (no music from the walk to the touchdown: the silence is meant — the dragon theme comes in with him)',
    'music off',
    'walk player throne-halt',
    'face player up',
    'walk brannoc throne-brannoc nowait',
    'walk seraphine throne-seraphine nowait',
    'walk lyra throne-lyra nowait',
    '# the empty caldera, a slow push in, wordless',
    'shot on throne-centre yaw 0 pitch 26 dist 34 fov 34 lift 2',
    'shot on throne-centre dist 28 4 nowait',
    'wait 2.5',
    '# the four seen from the empty throne: their faces, a slow push (promo S13)',
    'shot on throne-halt yaw 180 pitch 14 dist 10.5 fov 30 lift 0.4',
    'face seraphine down',
    'face lyra down',
    'face brannoc down',
    'shot on throne-halt yaw 180 dist 9 6 nowait',
    'Seraphine: The Ashen Throne…',
    'Lyra: Bones. Old gold. More bones. Charming.',
    '# low behind the heroes, the caldera before them: a roar from above, then he drops in (promo S22); the look low enough that the four backs stand above the bottom bar',
    'shot on throne-fall yaw 8 pitch 10 dist 13 fov 46 lift 1.6',
    'shot on throne-fall yaw 7 dist 12.5 1.9 nowait',
    'face seraphine up',
    'face lyra up',
    'face brannoc up',
    'wait 0.5',
    'sfx roar',
    'shake 0.6',
    'effect roar throne-sky 1.4',
    'wait 1.4',
    '# the shadow is gone — Vorthrax drops out of the sky (the boss\'s intro plays during the scene)',
    'set dragon-descends',
    'shot on throne-fall yaw -4 pitch 11 dist 15 6 nowait',
    'wait 2.4',
    'effect shockwave throne-centre 2',
    'effect dust throne-centre 2.5',
    'flash red 0.3',
    'shake 0.9',
    'music dragon',
    '# (the card once the intro\'s raised wing is down, 2 s after the touchdown: the wing touched the Japanese and Chinese titles\' last glyphs)',
    'wait 2',
    '# the name card beside him: the dragon right of the card in all three languages (VQ-11, promo CR-01); a push under it',
    'shot on throne-card yaw 0 pitch 24 dist 29 fov 36 lift 2.5',
    'shot on throne-card dist 26 4.5 nowait',
    'title Vorthrax | The Ashen Tyrant',
    '# each hero turns to the others, the dragon behind them; a push under every line (the landed dragon is still while the scene holds him)',
    '# (Brannoc on the line from the dragon to the camera: the dragon over him, not at the frame\'s edge)',
    'shot on brannoc yaw 38 pitch 20 dist 8.5 fov 34 lift 1.2',
    'face brannoc down',
    'pose brannoc ready',
    'shot on brannoc yaw 41 pitch 20 dist 7 3 nowait',
    'Brannoc: Behind my shield, all of you!',
    'shot on lyra yaw 37 pitch 26 dist 7.5 fov 32 lift 0.8',
    'face lyra down',
    'shot on lyra yaw 40 dist 6.5 3 nowait',
    'Lyra: Big. Why are they always so big?',
    'shot on seraphine yaw 325 pitch 24 dist 7 fov 34 lift 0.8',
    'face seraphine down',
    'shot on seraphine dist 6 3 nowait',
    'walk player throne-rally nowait',
    'Seraphine: Light keep us. Light keep us all.',
    'pose seraphine cast 1.2',
    'wait player',
    '# Aldric has stepped forward and turns to them: the dragon towers behind him (the camera at the rig\'s closest, ahead of Seraphine and Lyra: nobody between him and the lens; the push a slow zoom)',
    'face player down',
    'face seraphine up',
    'face lyra up',
    'shot on player yaw 0 pitch 4 dist 4 fov 40 lift 0.7',
    'pose player ready',
    'shot on player pitch 5 fov 36 3 nowait',
    'player: For Sunhallow! Bring him down!',
    'quest slay stage throne',
    'shot reset 0.8',
  ],

  // ---- 9. Vorthrax falls (ends on white: the festival opens from it) ----
  death: [
    'cutscene',
    'music off',
    '# the throes at half speed, low across the floor, then a slow push in on the collapse (promo research A3_death_push_in): the camera follows the fallen boss (E6)',
    'slowmo 0.5 0.4',
    'shot on throne-centre yaw 0 pitch 9 dist 30 fov 38 lift 3 1.2',
    'sfx roar',
    'shake 0.5',
    'shot on vorthrax yaw -10 pitch 7 dist 17 fov 34 lift 2.5 6 nowait',
    'wait 4',
    '# the body hits the ground (a short dust: the fallen body and the heroes stay readable through the stillness)',
    'shake 0.9',
    'effect dust throne-centre 1.4',
    'wait 0.6',
    'effect embers throne-centre 2.5',
    'wait 0.8',
    '# the fallen tyrant; a breath of stillness',
    'slowmo 0.3 0.6',
    'wait 1.2',
    'flash white 0.4',
    'fade out 2.5 white',
    'slowmo 1',
    'set dragon-slain',
    'quest slay stage slain',
    'quest slay done',
    'travel sunhallow festival',
  ],

  // ---- 10. The bonfire festival, the credits, the end (the heroes face the crowd, the fire behind them) ----
  festival: [
    'cutscene',
    'music festival',
    '# (the opening sent Mira down the road and the victory homed her and the elder in the square: tonight they dance by the fire)',
    `home mira ${FEST.mira.join(' ')}`,
    `home hesk ${FEST.hesk.join(' ')}`,
    'teleport player fest-aldric down',
    'teleport seraphine fest-seraphine down',
    'teleport lyra fest-lyra down',
    'teleport brannoc fest-brannoc down',
    '# (the members pinned in one row: zero-length walks direct them — promo S33)',
    'walk seraphine fest-seraphine nowait',
    'walk lyra fest-lyra nowait',
    'walk brannoc fest-brannoc nowait',
    '# the camera circles the great bonfire, then rises so the card sits over the fire, not on it',
    'shot on bonfire-view yaw 0 pitch 20 dist 26 fov 34 lift 1.5 orbit 6',
    '# (a breath of white: the death\'s quest toasts run out before the picture comes, the promo\'s silence under the white)',
    'wait 1.5',
    'fade in 2.5',
    '# (a start preset: the companions, put at their marks above, join where they stand)',
    'call rally',
    'walk seraphine fest-seraphine nowait',
    'walk lyra fest-lyra nowait',
    'walk brannoc fest-brannoc nowait',
    'shot on bonfire-view lift 5 2 nowait',
    'title The Bonfire | That night, in Sunhallow',
    '# Lyra casts her frost fireworks (the orbit stops)…',
    'shot on lyra yaw 25 pitch 10 dist 8 fov 30 lift 0.8 orbit 0',
    'face lyra down',
    'effect frost lyra',
    'pose lyra cheer 1.5',
    'wait 1.4',
    '# …and they burst over the upper town, the look on the bursts (sharp, not bokeh)',
    'shot on 44 40 yaw 0 pitch 10 dist 28 fov 44 lift 7',
    'effect fireworks fireworks-1 1.4',
    'sfx firework',
    'wait 0.6',
    'effect fireworks fireworks-2 1.2',
    'flash gold 0.25',
    'wait 0.8',
    'effect fireworks fireworks-3 1.6',
    'wait 1.4',
    '# the last words, one by one: every change of speaker a cut (a swing would pass through the bonfire\'s glare), a push under each line',
    'shot on mira yaw 15 pitch 24 dist 9 fov 30 lift 0.6',
    'face mira down',
    'pose mira dance',
    'shot on mira dist 8 4 nowait',
    'Mira: Look at it! The whole village came out — even Old Marta is dancing!',
    'shot on hesk yaw 340 pitch 12 dist 9 fov 30 lift 0.6',
    'face hesk down',
    'pose hesk cheer 2',
    'shot on hesk dist 8 6 nowait',
    'Hesk: Sunhallow has burned before, and always been built again. But never, I think, with such a fire as this one.',
    'shot on brannoc yaw 10 pitch 12 dist 9.5 fov 28 lift 0.6',
    'face brannoc down',
    'shot on brannoc dist 8.5 5 nowait',
    'Brannoc: Best fire I\'ve seen all year. And the only one I didn\'t have to put out.',
    'shot on lyra yaw -10 pitch 12 dist 9.5 fov 28 lift 0.6',
    'face lyra down',
    'shot on lyra dist 8.5 4 nowait',
    'Lyra: A toast — to the dragon. May his bones make a very fine fence.',
    'shot on seraphine yaw 15 pitch 10 dist 8 fov 28 lift 0.6',
    'face seraphine down',
    'shot on seraphine dist 7 4 nowait',
    'Seraphine: To Sunhallow. And to those who did not live to see tonight.',
    'effect holy seraphine 0.6',
    '# the toast: Aldric on his own single, his face lit and the fire beside him (on the row\'s axis he stood against the bonfire, a silhouette)…',
    'shot on player yaw 25 pitch 10 dist 8 fov 28 lift 0.5',
    'face player down',
    'face seraphine down',
    'face lyra down',
    'face brannoc down',
    'shot on player yaw 22 dist 7 4 nowait',
    'effect sparkle player 0.6',
    'pose player cheer 2.5',
    'player: To all of you. Rest now. The night is yours.',
    '# …then the four in one row by the fire (promo S33), and all four cheer',
    'shot on fest-row yaw 0 pitch 8 dist 11 fov 32 lift 0.3',
    'face player down',
    'face seraphine down',
    'face lyra down',
    'face brannoc down',
    'shot on fest-row dist 9.5 4 nowait',
    'pose seraphine cheer 2.5',
    'pose lyra cheer 2.5',
    'pose brannoc cheer 2.5',
    'pose player cheer 2.5',
    'wait 1.6',
    'music triumph',
    '# the credits: the square turning slowly, closer and lower, the fire under the cards',
    'shot on bonfire-view yaw 0 pitch 24 dist 30 fov 34 lift 6 orbit 4 3',
    'effect sparkle bonfire-view 1.5',
    'title Vanquish the Evil Dragon | A Luminati campaign',
    'title Aldric · Seraphine · Lyra · Brannoc | The heroes of Sunhallow',
    'title The people of Sunhallow | Mira · Elder Hesk · and every voice that cried for help',
    'title Vorthrax, the Ashen Tyrant | Slain on the Ashen Throne',
    'title Made with Luminati | A 2.5D pixel-art engine on three.js',
    'ending victory The End',
  ],

  // ---- the companions' talk (as members: tactics; before they join: a line) ----
  seraphine: [
    'if party:seraphine',
    '  cycle seraphine-words',
    '    * Seraphine: The light is with us. Lead, and I will mend what breaks.',
    '    * Seraphine: Breathe. Steady hands make steady blades.',
    '    * Seraphine: I am here, Aldric. I will not fall behind.',
    '  choice How shall I serve?',
    '    > Tactics…',
    '      party menu seraphine',
    '    > Lead on',
    '      Seraphine: Then let us go, and quickly.',
    '  stop',
    'Seraphine: The road is long and the light is short. Shall we?',
  ],
  lyra: [
    'if party:lyra',
    '  cycle lyra-words',
    '    * Lyra: My hands are cold, my temper is colder. Point me at something.',
    '    * Lyra: If you are about to say "be careful", I will freeze your boots to the road.',
    '    * Lyra: Still alive? Good. I hate breaking in new swordsmen.',
    '  choice What now, fearless leader?',
    '    > Tactics…',
    '      party menu lyra',
    '    > Lead on',
    '      Lyra: Lead on. I\'ll be the one behind you, saving your life.',
    '  stop',
    'Lyra: Dragons, brood, a burning village. And they said this errand would be dull.',
  ],
  brannoc: [
    'if party:brannoc',
    '  cycle brannoc-words',
    '    * Brannoc: Shield\'s up, mace is heavy. We\'re ready.',
    '    * Brannoc: Stay behind the steel. That\'s what it\'s for.',
    '    * Brannoc: Easy breaths. One fight at a time.',
    '  choice Orders?',
    '    > Tactics…',
    '      party menu brannoc',
    '    > Lead on',
    '      Brannoc: Lead on. I\'ve got your back.',
    '  stop',
    'Brannoc: Whatever comes, it comes through me first.',
  ],
  mira: [
    'if dragon-slain',
    '  Mira: Dance with me! Come on — heroes are allowed to dance.',
    '  stop',
    'if village-saved',
    '  Mira: The Wyrmspine is north, up the pass road. Come back to us. Promise?',
    '  stop',
    'Mira: I\'ll keep down the road, like you said. Please — hurry!',
  ],
  hesk: [
    'if dragon-slain',
    '  Hesk: Sit, sit. The fire burns till dawn, and so will the dancing.',
    '  stop',
    'if village-saved',
    '  Hesk: The Ashen Throne lies at the top of the pass road. May the dawn light your way.',
    '  stop',
    'Hesk: My house holds, for now. Never mind an old man — save the others!',
  ],
};

// =============================================================================================
// Coverage: the campaign uses every set-piece name of DRAGON_CAMPAIGN.md §5
// =============================================================================================

/** The walls, roofs and tree kinds the dragon campaign added (§5.3). */
const SET_WALLS = ['adobe', 'sandstone_brick', 'whitewash', 'charred_wall'];
const SET_ROOFS = ['roof_terracotta', 'roof_charred'];
const SET_TREES = ['juniper', 'deadwood', 'palm', 'cypress'];
const ARID_TEXTURES = ['arid_dirt', 'cracked_earth', 'dry_grass', 'red_sand', 'sandstone', 'redrock', 'scree', 'flagstone', 'scorched', 'basalt', 'ash',
  'sandstone_cliff', 'redrock_cliff', 'basalt_cliff', 'dry_grass_side', 'arid_dirt_side'];
const SET_CLASSES = ['cleric', 'icemage', 'greatshield'];

/**
 * @param {Level[]} levels
 * @param {string[]} scriptLines every script line of the campaign (levels and story files)
 * @param {any} campaign
 * @returns {string[]} what the campaign does not use
 */
function coverage(levels, scriptLines, campaign) {
  const miss = [];
  const all = levels.flatMap((l) => l.objects);
  const need = (what, ok) => { if (!ok) miss.push(what); };
  for (const type of Object.keys(OBJECT_TYPES).filter(isSetpieceType)) need(`a "${type}" object`, all.some((o) => o.type === type));
  const optsOf = (type, key) => new Set(all.filter((o) => o.type === type).map((o) => o.opts?.[key]));
  for (const [type, list] of [['fire', FIRE_KINDS], ['debris', DEBRIS_KINDS], ['crag', CRAG_KINDS], ['garland', GARLAND_KINDS]]) {
    const used = optsOf(type, 'kind');
    for (const k of list) need(`${type} kind "${k}"`, used.has(k));
  }
  // (names another campaign owns — src/engine/level/Owners.js — are its generator's to cover)
  for (const s of CRAG_STONES.filter((x) => !ownerOf('stones', x))) {
    need(`crag stone "${s}"`, optsOf('crag', 'stone').has(s));
    need(`rock stone "${s}"`, optsOf('rock', 'stone').has(s));
  }
  need('a charred debris', all.some((o) => o.type === 'debris' && o.opts?.charred === true));
  for (const k of ENEMY_KINDS.filter((x) => ENEMY_INFO[x].setpiece && !ownerOf('kinds', x))) need(`enemy kind "${k}"`, all.some((o) => o.type === 'enemy' && o.kind === k));
  need('an enemy `besiege`', all.some((o) => o.type === 'enemy' && Array.isArray(o.besiege)));
  need('an enemy `swarm`', all.some((o) => o.type === 'enemy' && o.swarm === true));
  for (const b of SETPIECE_BEHAVIOURS) need(`villager behaviour "${b}"`, all.some((o) => o.type === 'npc' && o.behaviour === b));
  for (const w of SET_WALLS) need(`house wall "${w}"`, WALL_TEXTURES.includes(w) && all.some((o) => o.type === 'house' && (o.opts.wall === w || o.opts.upperWall === w)));
  for (const r of SET_ROOFS) need(`house roof "${r}"`, ROOF_TEXTURES.includes(r) && optsOf('house', 'roof').has(r));
  for (const t of SET_TREES) need(`tree kind "${t}"`, TREE_KINDS.includes(t) && optsOf('tree', 'kind').has(t));
  need('a charred tree', all.some((o) => o.type === 'tree' && o.opts?.charred === true));
  for (const r of [1, 2]) need(`a house with ruin ${r}`, optsOf('house', 'ruin').has(r));
  need('a burning house', all.some((o) => o.type === 'house' && o.opts.burning > 0));
  need('a flat-roofed house', optsOf('house', 'flatRoof').has(true));
  for (const k of ['climate', 'respawn', 'soundtrack', 'cinematic']) need(`environment.${k}`, levels.some((l) => l.environment[k] !== undefined));
  const tops = new Set(levels.flatMap((l) => Object.values(l.legend).flatMap((d) => [d.top, d.side, d.lip, d.riser])));
  for (const t of ARID_TEXTURES) need(`arid texture "${t}"`, tops.has(t));
  for (const k of ['look', 'player', 'progress', 'controls']) need(`campaign.json ${k}`, campaign[k] !== undefined);
  need('the swordmaster kit', campaign.player?.kit === 'swordmaster');
  // the story's set-piece commands, with every pose, effect and flash colour, and the classes
  const words = scriptLines.map((l) => l.trim().replace(/\s+#line:[0-9A-F]+$/, '').split(/\s+/));
  const cmd = (op) => words.filter((w) => w[0] === op);
  for (const op of ['shot', 'slowmo', 'flash', 'title', 'pose', 'effect']) need(`a "${op}" line`, cmd(op).length > 0);
  for (const w of ['on', 'yaw', 'pitch', 'dist', 'fov', 'lift', 'orbit', 'reset']) need(`a "shot … ${w}"`, cmd('shot').some((l) => l.includes(w)));
  need('a "fade out … white"', cmd('fade').some((l) => l[1] === 'out' && l.includes('white')));
  for (const p of POSE_NAMES) need(`pose "${p}"`, cmd('pose').some((l) => l[2] === p));
  for (const e of EFFECT_NAMES.filter((x) => !ownerOf('effects', x))) need(`effect "${e}"`, cmd('effect').some((l) => l[1] === e));
  for (const c of FLASH_COLORS) need(`flash "${c}"`, cmd('flash').some((l) => l[1] === c));
  for (const c of SET_CLASSES) need(`party class "${c}"`, Object.hasOwn(PARTY_CLASSES, c) && cmd('party').some((l) => l[1] === 'join' && l.includes(c)));
  return miss;
}

// =============================================================================================
// Build: normalise, key, check, serialise, write
// =============================================================================================

/** @type {[id: string, built: { raw: any, g: ReturnType<typeof createGrid> }][]} */
const built = [
  ['sunhallow', sunhallow(false)],
  ['sunhallow-festival', sunhallow(true)],
  ['wyrmspine', wyrmspine()],
];
const problems = [];
/** @type {Map<string, string>} file → text */
const texts = new Map();
/** @type {Map<string, Level>} */
const levels = new Map();
/** @type {Map<string, string>} chapter variant → its base level */
const baseOf = new Map(campaignRaw.chapters.flatMap((ch) => Object.entries(ch.levels ?? {}).map(([b, v]) => [v, b])));
/** @type {Map<string, string[]>} base level → its chapter variants */
const variantsOf = new Map();
for (const [variant, base] of baseOf) variantsOf.set(base, [...(variantsOf.get(base) ?? []), variant]);
/** @type {Map<string, { level: Level, warnings: string[], previous: any, g: any }>} */
const keyed = new Map();
for (const [id, { raw, g }] of built) {
  const { level, warnings } = normalizeLevel(raw);
  level.objects = level.objects.map((o) => /** @type {LevelObject} */ (canonicalObject(o)));
  for (const p of normalizedChanges(raw, level)) problems.push(`${id}: normalizeLevel changed ${p}`);
  const base = baseOf.has(id) ? keyed.get(baseOf.get(id))?.level ?? null : null;
  const shared = variantsOf.has(id) ? copyKeys(variantsOf.get(id).map((v) => previousOutput(root, `${DIR}/${levelFile(v)}`))) : null;
  const { previous } = keyLevel(level, { root, file: `${DIR}/${levelFile(id)}`, base, shared });
  keyed.set(id, { level, warnings, previous, g });
}
for (const [variant, base] of baseOf) {
  const copies = [base, variant].map((id) => ({ file: `${DIR}/${levelFile(id)}`, ...keyed.get(id) }));
  const split = splitSharedKeys(copies);
  if (split) log(`  · text keys: ${split} text(s) of ${variant} and ${base} got a key of their own (their English differs now)`);
}
for (const [id, { level, warnings, g }] of keyed) {
  const errs = [...validateLevel(level), ...keyIssueLines(level)];
  const text = serializeLevel(level);
  if (serializeLevel(parseLevel(text).level) !== text) errs.push('does not re-serialise byte-identically');
  for (const m of [...warnings, ...errs]) problems.push(`${id}: ${m}`);
  texts.set(levelFile(id), text);
  const lv = parseLevel(text).level;
  levels.set(id, lv);
  // this generator's own level checks: its path tiles, the set-piece colliders, strict
  const cg = gridFromLevel(lv);
  for (let k = 0; k < cg.pathMask.length; k++) if (g.pathMask[k]) cg.pathMask[k] = 1;
  cg.PATHS.push(...g.PATHS.filter((p) => p.ch !== '^'));
  const t0 = Date.now();
  const rep = checkLevel(lv, { g: cg, P: placerOfLevel(cg, lv) }, { strict: true, storyStates: true, story: false });
  log(`${id}: own checks ${Date.now() - t0} ms`);
  for (const m of rep.info) log(`  ${id}: · ${m}`);
  for (const m of rep.warnings) log(`  ${id}: ! ${m}`);
  for (const m of rep.errors) problems.push(`${id}: ✗ ${m}`);
  // every enemy start spot stands on walkable ground (a swarm appears there)
  for (const o of lv.objects) {
    if (o.type !== 'enemy') continue;
    const walk = (x, z) => {
      const i = Math.floor(x); const jj = Math.floor(z);
      const d = lv.legend[lv.tiles[jj]?.[i]];
      return !!d && !d.water && d.walkable !== false;
    };
    const bad = enemyStartPoints(/** @type {any} */ (o), walk).filter(([x, z]) => !walk(x, z));
    if (bad.length && !ENEMY_INFO[o.kind].flier) problems.push(`${id}: enemy ${o.id}: ${bad.length} start spot(s) off walkable ground`);
  }
}

// campaign.json and the story files: keyed as the levels are (carried from the current files)
const campaignKeyed = structuredClone(campaignRaw);
carryCampaignText(previousOutput(root, `${DIR}/campaign.json`), campaignKeyed, seededMint(`${DIR}/campaign.json`));
const storyMain = structuredClone(STORY_MAIN);
carryStoryFile(previousOutput(root, `${DIR}/${storyFile('main.json')}`), storyMain, seededMint(`${DIR}/${storyFile('main.json')}`));
const storyText = retagStoryText(previousOutput(root, `${DIR}/${storyFile('dialogue.story')}`, { text: true }) ?? '', serializeStoryText(STORY_TEXT), seededMint(`${DIR}/${storyFile('dialogue.story')}`));
for (const [file, issues] of /** @type {[string, ReturnType<typeof fileKeyIssues>][]} */ ([
  ['campaign.json', fileKeyIssues('campaign', campaignKeyed)], [storyFile('main.json'), fileKeyIssues('story', storyMain)],
  [storyFile('dialogue.story'), fileKeyIssues('storyText', storyText)],
])) for (const i of issues) problems.push(`${file}: text keys: ${i.where}: ${i.msg}`);

const { campaign, warnings: cw, errors: ce } = normalizeCampaign(campaignKeyed);
problems.push(...cw.map((m) => `campaign.json: ${m}`), ...ce.map((m) => `campaign.json: ${m}`));
texts.set('campaign.json', serializeCampaign(campaign));
texts.set(storyFile('main.json'), serializeStory(storyMain));
texts.set(storyFile('dialogue.story'), storyText);
const { story, warnings: sw } = buildStory(campaign.story.map((f) => ({ name: f, text: texts.get(storyFile(f)) })));
problems.push(...sw.map((m) => `story: ${m}`));
for (const [sid, sc] of Object.entries(story.scripts)) for (const e of parseScript(sc.lines).errors) problems.push(`${sc.file} › ${sid}:${e.line}: ${e.msg}`);

// coverage of every set-piece name
const scriptLines = [
  ...Object.values(STORY_TEXT).flat(),
  ...[...levels.values()].flatMap((l) => l.objects.flatMap((o) => [...(Array.isArray(o.run) ? o.run : []), ...(Array.isArray(o.talk) ? o.talk : [])])),
];
for (const m of coverage([...levels.values()], scriptLines, campaign)) problems.push(`coverage: no ${m} in the campaign`);

const report = checkCampaign(campaign, (id) => (levels.has(id) ? { level: levels.get(id), warnings: [] } : null), {
  strict: false, readStory: (f) => texts.get(storyFile(f)) ?? null,
});
let nErr = problems.length + report.errors.length;
for (const [id, r] of report.levels) {
  nErr += r.report.errors.length;
  for (const m of r.report.errors) problems.push(`${id}: ✗ ${m}`);
  for (const m of r.report.warnings) log(`  ${id}: ! ${m}`);
}
for (const m of report.info) log(`  · ${m}`);
for (const m of report.warnings) log(`  ! ${m}`);
for (const m of [...problems, ...report.errors]) console.error(`  ✗ ${m}`);
log(`check: ${nErr} error(s), ${report.warnings.length + [...report.levels.values()].reduce((n, r) => n + r.report.warnings.length, 0)} warning(s)`);
if (typeof args.ascii === 'string' && levels.has(args.ascii)) {
  const lv = levels.get(args.ascii);
  for (let jj = 0; jj < lv.depth; jj++) console.log(`${String(jj).padStart(3)} ${lv.tiles[jj]}  ${lv.heights[jj]}`);
}

const rel = path.relative(root, OUT) || '.';
if (args.check) {
  let differ = 0;
  for (const [file, text] of texts) {
    const f = path.join(OUT, file);
    const old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') : null;
    if (old !== text) { differ++; console.error(`${path.join(rel, file)} ${old == null ? 'does not exist' : 'differs from the generator output'}`); }
  }
  if (differ || nErr) process.exit(1);
  console.log(`${rel}: all ${texts.size} files are up to date (byte-identical).`);
  process.exit(0);
}
if (nErr && !args.force) {
  console.error(`not written: ${nErr} error(s) (--force writes anyway)`);
  process.exit(1);
}
for (const [file, text] of texts) {
  const f = path.join(OUT, file);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
}
console.log(`Vanquish the Evil Dragon → ${rel}: ${texts.size} files (${[...levels.entries()].map(([id, l]) => `${id} ${l.width}×${l.depth}`).join(', ')})`);
if (nErr) process.exitCode = 1;
