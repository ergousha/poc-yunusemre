import { OWNED, ownerOf } from '../level/Owners.js';
import { DERGAH_TEXTURE_NAMES } from '../pixel/textures/names.js';

/**
 * DergahKit — lazy-loaded prop & texture kit for the Yunus Emre Anatolian Dergâh demo:
 * sheepskin (`koyun postu`), carved wooden lectern (`rahle`), hand-woven Anatolian kilims,
 * wooden dergâh door & ceiling beams, hemp rope coil (`urgan`), woodcutter's axe (`balta`),
 * straight/crooked firewood logs (`wood_log`), and courtyard firewood drop rack.
 *
 * Node-safe: no three.js imports here; the parts live in ./DergahKitParts.js.
 */

export const DERGAH_OWNER = 'dergah';
export const DERGAH_TYPES = Object.freeze([...OWNED.dergah.types]);

/**
 * @typedef {(f: any, x: number, y: number, z: number, opts?: Record<string, any>) => any} DergahPointBuilder
 * @typedef {{
 *   buildSheepskin: DergahPointBuilder,
 *   buildRahle: DergahPointBuilder,
 *   buildKilim: DergahPointBuilder,
 *   buildDergahDoor: DergahPointBuilder,
 *   buildCeilingBeam: DergahPointBuilder,
 *   buildRopeCoil: DergahPointBuilder,
 *   buildWoodAxe: DergahPointBuilder,
 *   buildWoodLog: DergahPointBuilder,
 *   buildWoodpileDrop: DergahPointBuilder,
 * } & Record<string, any>} DergahKitParts
 */

/** @type {DergahKitParts|null} */
let parts = null;
/** @type {Promise<DergahKitParts>|null} */
let job = null;

const TEXTURES = new Set(DERGAH_TEXTURE_NAMES);
const TILE_TEXTURE_KEYS = ['top', 'side', 'lip', 'riser'];
/** @param {unknown} v @returns {v is Record<string, any>} */
const isPlain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * Does a level need the dergâh kit?
 * @param {{ legend?: unknown, objects?: unknown, environment?: unknown }|null|undefined} level
 * @returns {boolean}
 */
export function levelNeedsDergahKit(level) {
  if (!level || typeof level !== 'object') return false;
  const env = isPlain(level.environment) ? level.environment : null;
  if (env && (env.dergah || env.soundtrack?.explore === 'ney_autumn')) return true;
  if (isPlain(level.legend)) {
    for (const def of Object.values(level.legend)) {
      if (!isPlain(def)) continue;
      for (const k of TILE_TEXTURE_KEYS) if (typeof def[k] === 'string' && TEXTURES.has(def[k])) return true;
    }
  }
  if (Array.isArray(level.objects)) {
    for (const o of level.objects) {
      if (isPlain(o) && typeof o.type === 'string' && ownerOf('types', o.type) === DERGAH_OWNER) return true;
    }
  }
  return false;
}

/** @returns {DergahKitParts|null} */
export const dergahKit = () => parts;

/** @param {DergahKitParts} p */
export function installDergahKit(p) { parts = p; return p; }

/**
 * Load the dergâh kit chunk once.
 * @returns {Promise<DergahKitParts>}
 */
export function loadDergahKit() {
  if (parts) return Promise.resolve(parts);
  if (!job) job = import('./DergahKitParts.js').then((m) => installDergahKit(m.assembleDergahKit()));
  return job;
}

/**
 * @param {string} what
 * @returns {DergahKitParts}
 */
export function needDergahKit(what) {
  if (!parts) throw new Error(`DergahKit not loaded (needed for ${what})`);
  return parts;
}
