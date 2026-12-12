/**
 * The foundation's smoke level of The Bells of Evermere's world names (docs/contracts/
 * EVERMERE_CAMPAIGN.md §5.2, §5.3, §5.6, §11): every new object type and kind of it, every new tree
 * kind and stone, every new environment field and the season textures, on one small level played
 * on its own (it has a story: an event), stored in a browser slot and opened by
 * `sandbox/frozen_year.smoke.json`. The helpers check what the game made of it.
 *
 *   npm run check -- --page=game.html --query= --out=fw_smoke --wait=0 --fps=0 --strict --script=sandbox/frozen_year.smoke.json
 */
import { createEmptyLevel, addObject, setTile, setHeightLevel, normalizeLevel } from '../src/engine/level/LevelFormat.js';
import { saveLocalLevel, deleteLocalLevel } from '../src/engine/level/LevelStorage.js';
import { SEASON_TEXTURE_NAMES } from '../src/engine/pixel/textures/names.js';
import { BELFRY_KINDS, SHIP_KINDS, MONUMENT_KINDS, SMITHY_KINDS } from '../src/engine/level/ObjectCatalog.js';
import { OWNED } from '../src/engine/level/Owners.js';

/** The browser slot the smoke level is stored in (removed by `cleanup`). */
export const SLOT = 'zz-frozen-year-smoke';

/** The smoke level (normalised; `warnings` must be empty). */
export function smokeLevel() {
  const W = 48;
  const D = 40;
  const level = createEmptyLevel({ name: 'Frozen Year Smoke', width: W, depth: D, fill: 'g', level: 2, border: 2 });
  // a legend character per season texture top (sides: the banks), a strip of each in the south
  const chars = 'ABCDEFGHIJKLMNOPQ';
  SEASON_TEXTURE_NAMES.forEach((name, k) => {
    level.legend[chars[k]] = { top: name, side: name.endsWith('_side') || name.endsWith('_cliff') ? name : 'cliff', walkable: true };
  });
  for (let k = 0; k < SEASON_TEXTURE_NAMES.length; k++) for (let j = 30; j < 36; j++) setTile(level, 4 + k * 2, j, chars[k]), setTile(level, 5 + k * 2, j, chars[k]);
  // a pond in the east for the ships (still water, a fall into it from the north)
  for (let i = 30; i < 44; i++) for (let j = 14; j < 26; j++) { setTile(level, i, j, 'o'); setHeightLevel(level, i, j, 1); }
  for (let i = 36; i < 39; i++) for (let j = 10; j < 14; j++) { setTile(level, i, j, '~'); setHeightLevel(level, i, j, 3); }
  level.spawn = { x: 20.5, z: 26.5, facing: 'up' };
  // (addObject names its objects <type>_<n>: the ones the checks name get their own ids)
  const add = (type, x, z, over = {}) => {
    const { id, ...rest } = /** @type {any} */ (over);
    const o = addObject(level, type, x, z, rest);
    if (id) o.id = id;
    return o;
  };
  const env = /** @type {any} */ (level.environment);
  Object.assign(env, {
    timeOfDay: 7.5, clock: false, weather: 'frost', season: 'spring', aurora: 0.5,
    frost: { until: 'smoke-bell', cover: 0.85, at: [10, 6], ice: true, falls: true, patches: [{ when: 'smoke-chime', at: [16, 14], r: 6 }] },
    states: [{ when: 'smoke-bell', time: 9, weather: 'clear', soundtrack: { explore: 'waking' }, aurora: 0, streaks: 1 }],
    cinematic: { streakThreshold: 2 },
    foliage: { cropAreas: [{ x: 4, z: 20, w: 6, h: 4, kind: 'wheat' }, { x: 11, z: 20, w: 4, h: 4, kind: 'stubble' }] },
  });
  // the belfries along the north, one of each kind
  BELFRY_KINDS.forEach((kind, k) => add('belfry', 5 + k * 4, 6, { id: `belfry_${kind}`, opts: { kind, height: 7 + k, bell: kind === 'hush' ? 'black' : 'bronze', lantern: kind === 'town' } }));
  // the ships on the pond (frozen and afloat)
  SHIP_KINDS.forEach((kind, k) => add('ship', 33 + k * 4, 18 + k * 2, { rotation: 0.3 * k, opts: { kind, frozen: k !== 1, sails: k === 1 ? 'set' : 'furled' } }));
  // the monuments: each kind; the braziers warm, cold and out; a lantern lit and one not; the warm
  // brazier gone (and a cold one there) once the bell rang — a live group
  MONUMENT_KINDS.forEach((kind, k) => add('monument', 4 + k * 2.5, 13, { id: `monument_${kind}`, opts: { kind } }));
  add('monument', 20, 16, { id: 'brazier_warm', unless: 'smoke-bell', opts: { kind: 'brazier', fire: 'warm' } });
  add('monument', 20, 16, { id: 'brazier_cold', when: 'smoke-bell', opts: { kind: 'brazier', fire: 'cold' } });
  add('monument', 22.5, 16, { id: 'brazier_out', opts: { kind: 'brazier', fire: 'out' } });
  add('monument', 25, 16, { id: 'lantern_lit', opts: { kind: 'lantern', lit: true } });
  // the smithy's furniture
  SMITHY_KINDS.forEach((kind, k) => add('smithy', 6 + k * 2.6, 24.5, { id: `smithy_${kind}`, rotation: k === 2 ? Math.PI / 2 : 0, opts: { kind } }));
  // the tree kinds, the stones, a house with icicles, a crag of ice
  OWNED.evermere.treeKinds.forEach((kind, k) => add('tree', 26 + k * 2.5, 30, { opts: { kind, height: 4.5, seed: k + 1 } }));
  add('rock', 26, 34, { opts: { size: 1.2, stone: 'ice', seed: 1 } });
  add('rock', 28.5, 34, { opts: { size: 1.4, stone: 'snow', seed: 2 } });
  add('crag', 41, 33, { opts: { kind: 'spire', stone: 'ice', height: 5, width: 2, seed: 1 } });
  add('house', 14, 19, { opts: { width: 4, depth: 3, icicles: true, roof: 'roof_slate', wall: 'stone_brick' } });
  add('waterfall', 37.5, 14, { width: 2, facing: 'S' });
  // a story of its own (an event): the bell rings, the frost releases
  add('event', 20, 26, { id: 'ev_ring', on: 'use', label: 'Ring', run: ['toll belfry_town', 'set smoke-bell', 'thaw belfry_town 2', 'wait thaw'] });
  const { level: out, warnings } = normalizeLevel(JSON.parse(JSON.stringify(level)));
  return { level: out, warnings };
}

/** Store the smoke level in its slot. @returns {string[]} the normaliser's warnings (none expected) */
export function store() {
  const { level, warnings } = smokeLevel();
  saveLocalLevel(SLOT, level);
  return warnings;
}

/** Remove the smoke level's slot. */
export function cleanup() {
  deleteLocalLevel(SLOT);
}

/** The programs the renderer holds now. */
export const programs = () => window.__game.engine.renderer.info.programs?.length ?? -1;

/**
 * What the game made of the smoke level: built objects by type, bells, warmth, the frost, envNow.
 * @returns {Record<string, any>}
 */
export function report() {
  const g = window.__game;
  const G = g.game;
  const built = {};
  for (const b of g.world.built) built[b.source.type] = (built[b.source.type] ?? 0) + 1;
  return {
    built,
    bells: [...g.world.bells.keys()].sort(),
    warmth: g.world.warmth.map((w) => [w.at, w.r]),
    frozen: G.levelStates?.frozen ?? null,
    snowHold: g.weather.snowHold,
    snowCover: +g.weather.snowCover.toFixed(3),
    weather: g.weather.weather,
    hour: +g.lighting.timeOfDay.toFixed(2),
    env: { weather: G.envNow.weather, time: G.envNow.timeOfDay, soundtrack: G.envNow.soundtrack ?? null },
    programs: programs(),
    lights: g.state().pointLights,
    drawCalls: g.state().drawCalls,
  };
}
