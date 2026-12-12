/**
 * Sandbox: the sky city's textures and materials (docs/contracts/SKY_CITY.md §2, §4.6, §6.3; package
 * A — src/engine/pixel/textures/sky.js, src/engine/world/sky/materials.js).
 *
 * Views (`?view=`):
 *  - `atlas` (default): every texture of SKY_TEXTURE_NAMES — 2 × 2 tiles at 4× (the 64² ones at 2×,
 *    with one tile at 4× beside them), 3 × 3 tiles at 1:1, the emissive mask and the normal map;
 *    `&group=marble|islands|glow|plants` one group per screen (all four by default).
 *  - `lit`: every material of `skyMaterials` (a box, a cylinder and a sphere each; the fit-UV ones
 *    as windows) on a paving floor under the game's light: the sky keyframes (src/game/sky/SkyLook.js;
 *    the game's own if that cannot load), SUN_PATH / MOON_PATH, the shadow extent, PostFX tuned as
 *    `Game._tunePost` (bloom 1.05 / 0.5) under a sky level's post and dome look (SkyLook `SKY_POST`:
 *    the Neutral curve, its grade, the plain diorama camera's day exposure and grade base;
 *    `SKY_DOME`), the glows registered at `SKY_GLOW`. `&time=day|night|<h>` (day = 10 h, Aurelis's
 *    hour; night = 22.5 h).
 *  - `scene`: a small terrace at the game's framing (pitch 32°, distance 30, fov 28): paving, plaza and
 *    an inlay walk, the island's rim (grassy and marble lips over strata, hanging moss) above the
 *    void, an ashlar wall with its cornice, two lancets, a villa window and a banner, a tower with a
 *    gold band and dome and a halo, a slender tower with a slate cone, a floating crystal, an orb on
 *    its plinth, a rune circle on the plaza, a planter of flowers, clouds below; `&time=`.
 *
 * Hooks: `window.__skytex` — `view`, `ready` (true once the first frame is drawn); in the `lit` and
 * `scene` views also `info()` (the view, hour, frames, programs, meshes, triangles, shader errors,
 * the painting time), `frames(n)`, `setTime(h)`.
 */
import * as THREE from 'three';
import { TextureLibrary, registerTextureSet } from '../src/engine/pixel/Textures.js';
import { skyTextures } from '../src/engine/pixel/textures/sky.js';
import { SKY_TEXTURE_NAMES } from '../src/engine/pixel/textures/names.js';
import { skyMaterials, glow, SKY_GLOW, FLOWER_TINTS, FLOWER_SPLIT } from '../src/engine/world/sky/materials.js';
import { bindSheenDome } from '../src/engine/world/sky/Sheen.js';
import { MeshBuilder } from '../src/engine/world/props/MeshBuilder.js';
import { PostFX } from '../src/engine/render/PostFX.js';
import { LightingSystem, DEFAULT_KEYFRAMES } from '../src/engine/lighting/LightingSystem.js';
import { globalUniforms } from '../src/engine/render/GlobalUniforms.js';
import { CAMERA, SUN_PATH, MOON_PATH, KEYFRAME_OVERRIDES } from '../src/game/config.js';
import { installFogStart } from '../src/game/AtmosphereFog.js';

/** @import { SkyMaterials } from '../src/engine/world/sky/materials.js' */

const errEl = /** @type {HTMLElement} */ (document.getElementById('err'));
const hudEl = /** @type {HTMLElement} */ (document.getElementById('hud'));
window.addEventListener('error', (e) => { errEl.textContent += `${e.message}\n`; });

const Q = new URLSearchParams(location.search);
const VIEW = ['atlas', 'lit', 'scene'].includes(Q.get('view') ?? '') ? Q.get('view') : 'atlas';
const TIMES = Object.freeze({ day: 10, night: 22.5, noon: 12.2, golden: 17.2, dusk: 19.25, morning: 8 });
/** @param {string} t */
const hours = (t) => (Object.hasOwn(TIMES, t) ? TIMES[/** @type {keyof typeof TIMES} */ (t)] : Number.isFinite(Number(t)) ? Number(t) : 10);

registerTextureSet(skyTextures, SKY_TEXTURE_NAMES);
const lib = new TextureLibrary({ seed: 1337, anisotropy: 4 });
const t0 = performance.now();
for (const n of SKY_TEXTURE_NAMES) lib.pixels(n);
const paintMs = performance.now() - t0;
console.log(`[sky textures] painted ${SKY_TEXTURE_NAMES.length} textures in ${paintMs.toFixed(1)} ms`);

/** @type {any} */
const hooks = { view: VIEW, ready: false, paintMs };
/** @type {any} */ (window).__skytex = hooks;

// ---------------------------------------------------------------------------------------------
// The atlas
// ---------------------------------------------------------------------------------------------

const GROUPS = {
  marble: ['sky_marble', 'sky_marble_smooth', 'sky_marble_lip', 'sky_paving', 'sky_plaza', 'sky_inlay'],
  islands: ['sky_rock', 'sky_lip', 'sky_moss', 'sky_flowers', 'sky_roof', 'sky_cloud'],
  glow: ['sky_gold', 'sky_gold_glow', 'sky_glass', 'sky_window', 'sky_crystal', 'sky_crystal_facet', 'sky_cloth', 'sky_awning', 'sky_rune'],
  plants: ['sky_cypress', 'sky_cypress_leaves', 'sky_lawn', 'sky_lawn_flowers', 'sky_meadow'],
};

/**
 * @param {HTMLCanvasElement} src @param {number} tiles @param {number} scale @param {boolean} alpha
 */
function tiled(src, tiles, scale, alpha) {
  const c = document.createElement('canvas');
  c.width = src.width * tiles * scale;
  c.height = src.height * tiles * scale;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  g.imageSmoothingEnabled = false;
  for (let ty = 0; ty < tiles; ty++) for (let tx = 0; tx < tiles; tx++) g.drawImage(src, tx * src.width * scale, ty * src.height * scale, src.width * scale, src.height * scale);
  if (alpha) c.classList.add('checker');
  return c;
}

function buildAtlas() {
  const root = /** @type {HTMLElement} */ (document.getElementById('atlas'));
  const g = Q.get('group');
  const only = Q.get('only')?.split(',').filter((n) => SKY_TEXTURE_NAMES.includes(n));
  const zoom = Number(Q.get('scale')) || 0;
  const sections = only?.length ? { selection: only } : g && Object.hasOwn(GROUPS, g) ? { [g]: GROUPS[/** @type {keyof typeof GROUPS} */ (g)] } : GROUPS;
  const listed = new Set(Object.values(GROUPS).flat());
  const missing = SKY_TEXTURE_NAMES.filter((n) => !listed.has(n));
  if (missing.length) console.error(`[sky textures] not in a group: ${missing.join(', ')}`);
  for (const [title, names] of Object.entries(sections)) {
    const h = document.createElement('h2');
    h.textContent = title;
    root.appendChild(h);
    const grid = document.createElement('div');
    grid.className = 'grid';
    for (const name of names) {
      const meta = lib.meta(name);
      const px = /** @type {NonNullable<ReturnType<TextureLibrary['pixels']>>} */ (lib.pixels(name));
      const big = meta.px[0] >= 64;
      const card = document.createElement('div');
      card.className = 'card';
      const row = document.createElement('div');
      row.className = 'row';
      const color = px.color.toCanvas();
      row.appendChild(tiled(color, 2, zoom ? Math.max(1, Math.round(zoom / (big ? 2 : 1))) : big ? 2 : 4, meta.alpha));
      if (big || zoom) row.appendChild(tiled(color, 1, zoom || 4, meta.alpha));
      const aux = document.createElement('div');
      aux.className = 'aux';
      aux.appendChild(tiled(color, 3, 1, meta.alpha));
      if (px.emissive) aux.appendChild(tiled(px.emissive.toCanvas(), 1, big ? 2 : 4, false));
      if (px.normal) aux.appendChild(tiled(px.normal.toCanvas(), 1, big ? 1 : 2, false));
      row.appendChild(aux);
      card.appendChild(row);
      const lbl = document.createElement('div');
      lbl.className = 'lbl';
      lbl.innerHTML = `${name} <span>${meta.px[0]}×${meta.px[1]} px · ${meta.units[0]}×${meta.units[1]} u${meta.alpha ? ' · alpha' : ''}${meta.emissive ? ' · emissive' : ''} · n ${px.normalScale}</span>`;
      card.appendChild(lbl);
      grid.appendChild(card);
    }
    root.appendChild(grid);
  }
  hooks.ready = true;
}

// ---------------------------------------------------------------------------------------------
// The lit views
// ---------------------------------------------------------------------------------------------

/** The materials shown in `lit`, in order; the fit-UV ones are shown as windows. */
const MATS = /** @type {const} */ (['marble', 'smooth', 'paving', 'plaza', 'inlay', 'gold', 'goldGlow', 'glass', 'window', 'crystal', 'orb', 'roof', 'rock', 'lip', 'marbleLip', 'cloth', 'rune', 'moss', 'flowers', 'cloud']);
const FIT = new Set(['glass', 'window', 'cloth', 'cloud']);
/** @type {Record<string, keyof typeof SKY_GLOW>} */
const GLOWS = { goldGlow: 'gold', glass: 'glass', window: 'window', crystal: 'crystal', orb: 'orb', rune: 'rune' };

/** A sphere's rings (a lathe of a circle profile), bottom → top. @param {number} r @param {number} y0 */
const sphereRings = (r, y0, n = 10) => Array.from({ length: n + 1 }, (_, i) => {
  const a = -Math.PI / 2 + (i / n) * Math.PI;
  return { y: y0 + r + Math.sin(a) * r, r: Math.max(0.001, Math.cos(a) * r) };
});

/** A flat quad lying on y with UVs 0..1 (+Z at v 0). @param {number} x @param {number} y @param {number} z @param {number} hw @param {number} hd */
const flatQuad = (x, y, z, hw, hd) => [[[x - hw, y, z + hd], [x + hw, y, z + hd], [x + hw, y, z - hd], [x - hw, y, z - hd]], [[0, 0], [1, 0], [1, 1], [0, 1]]];
/** A vertical quad facing +Z with UVs 0..1. @param {number} x0 @param {number} x1 @param {number} y0 @param {number} y1 @param {number} z */
const frontQuad = (x0, x1, y0, y1, z) => [[[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [[0, 0], [1, 0], [1, 1], [0, 1]]];

/**
 * The material samples: a box, a cylinder, a sphere per material on a 7 × 3 grid.
 * @param {MeshBuilder} b @param {SkyMaterials} M @returns {{ name: string, at: THREE.Vector3 }[]}
 */
function buildSamples(b, M) {
  const labels = [];
  b.box(M.paving, [28, 0.2, 14], { at: [0, -0.1, 0] });
  MATS.forEach((name, n) => {
    const m = /** @type {THREE.MeshLambertMaterial} */ (M[name]);
    const col = n % 7;
    const row = Math.floor(n / 7);
    const x = (col - 3) * 3.7;
    const z = (row - 1) * 4.2;
    if (name === 'rune') {
      const [p, uv] = flatQuad(x, 0.03, z, 1.5, 1.5);
      b.quad(m, p, uv);
      const [p2, uv2] = frontQuad(x + 0.4, x + 1.8, 0.3, 1.7, z - 1.2);
      b.quad(m, p2, uv2);
    } else if (FIT.has(name)) {
      const H = name === 'cloud' ? 1 : 2;
      const W = name === 'cloud' ? 2 : 1;
      b.box(M.marble, [W + 0.3, H + 0.3, 0.4], { at: [x - 0.9, (H + 0.3) / 2, z - 0.3] });
      const [p, uv] = frontQuad(x - 0.9 - W / 2, x - 0.9 + W / 2, 0.15, 0.15 + H, z - 0.09);
      b.quad(m, p, uv);
      b.lathe(m, [{ y: 0, r: 0.45 }, { y: 1.4, r: 0.45 }], { segments: 16, at: [x + 0.6, 0, z], uRepeat: 2, vScale: 1.4 });
      b.lathe(m, sphereRings(0.45, 0), { segments: 16, at: [x + 1.6, 0, z + 0.6], uRepeat: 2, vScale: Math.PI * 0.45 });
    } else {
      b.box(m, [1, 1, 1], { at: [x - 1.2, 0.5, z] });
      b.lathe(m, [{ y: 0, r: 0.5 }, { y: 1.5, r: 0.5 }], { segments: 16, at: [x + 0.2, 0, z], capTop: true });
      b.lathe(m, sphereRings(0.55, 0), { segments: 16, at: [x + 1.5, 0, z + 0.3] });
    }
    labels.push({ name, at: new THREE.Vector3(x, 0, z + 1.1) });
  });
  return labels;
}

/**
 * The terrace (see the header).
 * @param {MeshBuilder} b @param {SkyMaterials} M @param {TextureLibrary} textures
 */
function buildScene(b, M, textures) {
  const VC = { vertexColors: true };
  const grass = textures.material('grass', VC);
  // the floor strips (y 0), the grass by the rim on the left
  b.box(M.paving, [10, 1, 20], { at: [-9, -0.5, -4], faces: { pz: false } });
  b.box(M.plaza, [10, 1, 20], { at: [1, -0.5, -4], faces: { pz: false } });
  b.box(M.inlay, [4, 1, 20], { at: [8, -0.5, -4], faces: { pz: false } });
  b.box(M.paving, [4, 1, 20], { at: [12, -0.5, -4], faces: { pz: false } });
  b.box(grass, [10, 0.02, 3], { at: [-9, 0.01, 4.5] });
  // the rim at z 6: the lips (1 u, v = 1 at the top), the strata below, stepping in as they go down
  b.box(M.lip, [10, 1, 0.01], { at: [-9, -0.5, 6], faces: { nz: false, py: false, ny: false, px: false, nx: false } });
  b.box(M.marbleLip, [18, 1, 0.01], { at: [5, -0.5, 6], faces: { nz: false, py: false, ny: false, px: false, nx: false } });
  const steps = [[-1, -5, 28, 0], [-5, -8, 24, 1.2], [-8, -11, 18, 2.6], [-11, -13.5, 11, 4.2], [-13.5, -15.5, 5, 5.6]];
  for (const [y1, y0, wd, back] of steps) {
    b.box(M.rock, [wd, y1 - y0, 3], { at: [1 - back * 0.3, (y0 + y1) / 2, 6 - back - 1.5], faces: { nz: false } });
    if (back > 0) b.box(M.rock, [wd, 0.02, back + 0.02], { at: [1 - back * 0.3, y1 - 0.01, 6 - back / 2], faces: { py: true } });
  }
  // hanging moss under the grassy lip
  for (const [x0, x1, d] of [[-13.5, -11, 1.1], [-10, -8.5, 1.4], [-7.4, -5.2, 0.9], [-3.5, -2.4, 1.2]]) {
    b.quad(M.moss, [[x0, -1 - d, 6.04], [x1, -1 - d, 6.04], [x1, -1, 6.04], [x0, -1, 6.04]], [[x0, 1 - d], [x1, 1 - d], [x1, 1], [x0, 1]]);
  }
  // the back wall (z −10 … −9): ashlar, its cornice (the marble lip) and a coping
  b.box(M.marble, [15, 4, 1], { at: [-5.5, 2, -9.5] });
  b.box(M.marbleLip, [15.2, 1, 1.2], { at: [-5.5, 4.5, -9.5], faces: { py: false } });
  b.box(M.smooth, [15.4, 0.2, 1.4], { at: [-5.5, 5.1, -9.5] });
  b.box(M.gold, [15.4, 0.06, 1.42], { at: [-5.5, 5.0, -9.5] });
  // in it: two lancets, a villa window, a banner
  for (const x of [-10.5, -7.5]) {
    const [p, uv] = frontQuad(x - 0.65, x + 0.65, 0.6, 3.2, -8.97);
    b.quad(M.glass, p, uv);
  }
  {
    const [p, uv] = frontQuad(-4.6, -3.4, 0.9, 3.3, -8.97);
    b.quad(M.window, p, uv);
    const [p2, uv2] = frontQuad(-1.65, -0.35, 1.2, 3.8, -8.94);
    b.quad(M.cloth, p2, uv2);
    b.box(M.gold, [1.6, 0.08, 0.08], { at: [-1, 3.84, -8.92] });
  }
  // a tower: ashlar to 8, a gold band, smooth marble, a gold dome and finial, a halo round its top
  {
    const at = [5, 0, -12];
    b.lathe(M.marble, [{ y: 0, r: 1.8 }, { y: 7.6, r: 1.8 }], { segments: 16, at });
    b.lathe(M.gold, [{ y: 7.6, r: 1.86 }, { y: 7.9, r: 1.86 }], { segments: 16, at });
    b.lathe(M.smooth, [{ y: 7.9, r: 1.86 }, { y: 7.9, r: 1.7 }, { y: 8.6, r: 1.7 }], { segments: 16, at });
    const dome = sphereRings(1.7, 7.0, 12).filter((r0) => r0.y >= 8.6);
    b.lathe(M.gold, [{ y: 8.6, r: 1.7 }, ...dome], { segments: 16, at });
    b.lathe(M.gold, [{ y: 10.4, r: 0.12 }, { y: 11.4, r: 0.04 }], { segments: 6, at, smooth: false });
    // the halo: a thin torus of glowing gold
    const ring = [];
    for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI * 2; ring.push({ y: 9.6 + Math.sin(a) * 0.07, r: 2.6 + Math.cos(a) * 0.07 }); }
    b.lathe(M.goldGlow, ring, { segments: 32, at });
  }
  // a slender tower with a slate cone
  {
    const at = [11, 0, -7.5];
    b.lathe(M.smooth, [{ y: 0, r: 1.1 }, { y: 0.5, r: 1.1 }], { segments: 12, at });
    b.lathe(M.marble, [{ y: 0.5, r: 1 }, { y: 6.4, r: 1 }], { segments: 12, at });
    b.lathe(M.gold, [{ y: 6.4, r: 1.12 }, { y: 6.6, r: 1.12 }], { segments: 12, at });
    b.lathe(M.roof, [{ y: 6.6, r: 1.3 }, { y: 10.6, r: 0.05 }], { segments: 12, at, smooth: false });
    b.lathe(M.gold, [{ y: 10.5, r: 0.1 }, { y: 11.2, r: 0.02 }], { segments: 6, at, smooth: false });
  }
  // a floating crystal with glowing gold bands
  {
    const at = [-1.5, 2.8, 0.5];
    b.lathe(M.crystal, [{ y: -1.1, r: 0.02 }, { y: 0, r: 0.42 }, { y: 1.9, r: 0.34 }, { y: 2.6, r: 0.02 }], { segments: 6, at, smooth: false });
    b.lathe(M.goldGlow, [{ y: 0.05, r: 0.47 }, { y: 0.2, r: 0.46 }], { segments: 6, at, smooth: false });
    b.lathe(M.goldGlow, [{ y: 1.55, r: 0.39 }, { y: 1.68, r: 0.38 }], { segments: 6, at, smooth: false });
  }
  // an orb on a plinth
  b.box(M.smooth, [0.9, 0.2, 0.9], { at: [3.2, 0.1, -2.5] });
  b.box(M.marble, [0.7, 1.1, 0.7], { at: [3.2, 0.75, -2.5] });
  b.box(M.gold, [0.8, 0.06, 0.8], { at: [3.2, 1.33, -2.5] });
  b.lathe(M.goldGlow, [{ y: 1.36, r: 0.08 }, { y: 1.46, r: 0.26 }, { y: 1.5, r: 0.22 }], { segments: 8, at: [3.2, 0, -2.5] });
  b.lathe(M.orb, sphereRings(0.3, 1.46), { segments: 14, at: [3.2, 0, -2.5] });
  // a rune circle on the plaza
  {
    const [p, uv] = flatQuad(0.5, 0.03, -4.5, 2.8, 2.8);
    b.quad(M.rune, p, uv);
  }
  // a planter: smooth marble, a gold band, soil, flowers (the leaves as they are, the blooms tinted red)
  {
    const x = -6.5;
    const z = -3;
    b.box(M.smooth, [2.2, 0.8, 1.1], { at: [x, 0.4, z] });
    b.box(M.gold, [2.24, 0.06, 1.14], { at: [x, 0.66, z] });
    b.box(textures.material('dirt', VC), [2, 0.02, 0.9], { at: [x, 0.78, z] });
    for (let k = 0; k < 5; k++) {
      const cx = x - 0.8 + k * 0.4;
      for (const dz of [-0.2, 0.2]) {
        const zz = z + dz;
        // (a card split at FLOWER_SPLIT: the leaves untinted, the blooms tinted; 16 px/u)
        const ys = 0.76 + FLOWER_SPLIT;
        b.quad(M.flowers, [[cx - 0.35, 0.76, zz], [cx + 0.35, 0.76, zz], [cx + 0.35, ys, zz], [cx - 0.35, ys, zz]], [[k * 0.3, 0], [k * 0.3 + 0.7, 0], [k * 0.3 + 0.7, FLOWER_SPLIT], [k * 0.3, FLOWER_SPLIT]]);
        b.quad(M.flowers, [[cx - 0.35, ys, zz], [cx + 0.35, ys, zz], [cx + 0.35, 0.76 + 0.75, zz], [cx - 0.35, 0.76 + 0.75, zz]], [[k * 0.3, FLOWER_SPLIT], [k * 0.3 + 0.7, FLOWER_SPLIT], [k * 0.3 + 0.7, 0.75], [k * 0.3, 0.75]], { color: [...FLOWER_TINTS.red] });
      }
    }
  }
  // clouds below the rim
  for (const [x, y, z, s] of [[-4, -17, 14, 9], [9, -19, 10, 7], [-14, -20, 8, 6]]) {
    b.quad(M.cloud, [[x - s, y, z], [x + s, y, z], [x + s, y + s, z - s * 0.3], [x - s, y + s, z - s * 0.3]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
}

async function buildLit() {
  document.body.classList.add('gl');
  /** @type {HTMLElement} */ (document.getElementById('atlas')).style.display = 'none';
  /** @type {any} */
  let keyframes = null;
  /** The sky city's look (its keyframes are tuned for its post and dome look), or null. @type {typeof import('../src/game/sky/SkyLook.js')|null} */
  let skyLook = null;
  try {
    skyLook = await import('../src/game/sky/SkyLook.js');
    keyframes = skyLook.SKY_KEYFRAMES;
  } catch (e) {
    console.warn(`[sky textures] the sky keyframes did not load (${e?.message ?? e}): the game's own`);
  }
  if (!keyframes) keyframes = DEFAULT_KEYFRAMES.map((k) => ({ ...k, ...(KEYFRAME_OVERRIDES[k.name] ?? {}) }));
  const W = window.innerWidth;
  const H = window.innerHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // (the sky level's tone curve: SkyLook `SKY_POST`, as the game's Climate.showSkyToneMapping)
  renderer.toneMapping = skyLook ? skyLook.SKY_POST.toneMapping : THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  /** @type {string[]} */
  const shaderErrors = [];
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    const log = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)].filter(Boolean).join(' | ');
    shaderErrors.push(log.slice(0, 600));
    console.error(`sky textures: shader error ${log.slice(0, 600)}`);
  };
  /** @type {HTMLElement} */ (document.getElementById('gl')).appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA.fov, W / H, 0.5, 400);
  const scene0 = VIEW === 'scene';
  const frame = scene0
    ? { x: 0, y: 0, z: 0, pitch: CAMERA.pitch, distance: CAMERA.distance, fov: CAMERA.fov }
    : { x: 0, y: 0.6, z: 0.4, pitch: 38, distance: 30, fov: 28 };
  installFogStart(frame.distance - 7);
  const time = hours(Q.get('time') ?? 'day');
  const lighting = new LightingSystem({ renderer, scene, camera }, { timeOfDay: time, shadowExtent: 26, sunPath: SUN_PATH, moonPath: MOON_PATH, keyframes });
  lighting.sky.lowerClouds = 0.8;
  // (the polished materials' environment reads this dome, as the game's World binds its own)
  bindSheenDome(lighting.sky);
  // (the sky level's dome look: SkyLook `SKY_DOME`, as the game's Climate.showSkyDome)
  if (skyLook) {
    lighting.sky.horizonExponent = skyLook.SKY_DOME.horizonExponent;
    lighting.sky.cloudBand = skyLook.SKY_DOME.cloudBand;
  }
  lighting.settings.fogMul = 2 * 0.55;
  const focus = new THREE.Object3D();
  focus.position.set(frame.x, frame.y, frame.z);
  scene.add(focus);
  lighting.followTarget(focus);

  const M = skyMaterials(lib);
  const b = new MeshBuilder(lib, { ao: (x, y) => 0.72 + 0.28 * THREE.MathUtils.smoothstep(y, -0.05, 1.2) });
  const labels = scene0 ? [] : buildSamples(b, M);
  if (scene0) buildScene(b, M, lib);
  const { group } = b.build('sky-samples');
  scene.add(group);
  for (const [name, kind] of Object.entries(GLOWS)) {
    const g = glow(/** @type {THREE.Material} */ (M[/** @type {keyof SkyMaterials} */ (name)]), kind);
    lighting.registerEmissive(/** @type {THREE.MeshLambertMaterial} */ (g.material), { day: g.day, night: g.night });
  }

  const postfx = new PostFX(renderer, scene, camera, { maxTaps: 64, samples: 4 });
  const S = postfx.settings;
  Object.assign(S.dof, { focusRange: 6, maxBlur: 13, nearScale: 1.5, farScale: 1.15, tiltShift: 0.42, tiltCenter: 0.5, tiltWidth: 0.3, bokehBoost: 1.6 });
  Object.assign(S.bloom, { strength: 0.5, radius: 0.58, threshold: 1.05 });
  Object.assign(S.grade, { exposure: 1.03, contrast: 1.04, saturation: 1.3, temperature: 0.04, vignette: 0.55, grain: 0.03, shadowsTint: [-0.04, 0.05, 0.15] });
  // (a sky level's grade over it, as the game's Climate.showSkyGrade and Weather's levelGrade for
  // the plain diorama camera — these views' framing)
  if (skyLook) {
    const P = skyLook.SKY_POST;
    Object.assign(S.grade, {
      exposure: P.grade.exposure, vignette: P.grade.vignette, grain: P.grade.grain, chromaticAberration: P.grade.chromaticAberration,
      saturation: P.plainGrade.saturation, temperature: P.plainGrade.temperature, highlightsTint: [...P.grade.highlightsTint], shadowsTint: [...P.grade.shadowsTint],
    });
  }
  if (!scene0) Object.assign(S.dof, { maxBlur: 0 });
  postfx.setSize(W, H, 1);

  const pitch = THREE.MathUtils.degToRad(frame.pitch);
  camera.fov = frame.fov;
  camera.position.set(frame.x, frame.y + Math.sin(pitch) * frame.distance, frame.z + Math.cos(pitch) * frame.distance);
  camera.lookAt(frame.x, frame.y, frame.z);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  globalUniforms.uCameraYaw.value = 0;
  globalUniforms.uCameraPosition.value.copy(camera.position);

  // the labels (static camera)
  const labelRoot = /** @type {HTMLElement} */ (document.getElementById('labels'));
  for (const l of labels) {
    const p = l.at.clone().project(camera);
    const d = document.createElement('div');
    d.textContent = l.name;
    d.style.left = `${((p.x + 1) / 2) * W}px`;
    d.style.top = `${((1 - p.y) / 2) * H}px`;
    labelRoot.appendChild(d);
  }

  let frames = 0;
  const render = (/** @type {number} */ dt) => {
    globalUniforms.uTime.value += dt;
    // (the game's plain diorama camera's day exposure on a sky level: SKY_POST.viewExposure, Weather's levelExposure)
    if (skyLook) lighting.settings.exposureMul = 1 + (skyLook.SKY_POST.viewExposure.plain - 1) * (1 - lighting.nightFactor);
    lighting.update(dt);
    lighting.lateUpdate();
    postfx.setFocus(camera.position.distanceTo(focus.position), true);
    postfx.render(dt);
    frames++;
    hudEl.textContent = `sky textures · ${VIEW} · ${time} h (${lighting.phaseName ?? ''}) · programs ${renderer.info.programs?.length ?? 0} · paint ${paintMs.toFixed(0)} ms`;
  };
  let last = performance.now();
  const loop = () => {
    const now = performance.now();
    render(Math.min(0.05, (now - last) / 1000));
    last = now;
    if (frames === 3) hooks.ready = true;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  Object.assign(hooks, {
    renderer, scene, lighting, postfx, materials: M,
    /** @param {number} n */
    frames(n = 3) { for (let i = 0; i < n; i++) render(1 / 60); return frames; },
    /** @param {number} h */
    setTime(h) { lighting.setTime(h); render(1 / 60); return h; },
    info() {
      let tris = 0;
      group.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index?.count ?? 0) / 3; });
      return { view: VIEW, time, frames, programs: renderer.info.programs?.length ?? 0, meshes: group.children.length, tris, shaderErrors, paintMs };
    },
  });
}

if (VIEW === 'atlas') buildAtlas();
else buildLit().catch((e) => { errEl.textContent += `${e?.stack ?? e}\n`; console.error(e); });
