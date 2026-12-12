/**
 * Sandbox: the sky city's props gallery (docs/contracts/SKY_CITY.md §5 F2, §9) — the builders'
 * page for looking at their props in the game's own pipeline: a marble platform floating over the
 * void, built by the game's World (the sky kit loaded, the islands' undersides and the sky
 * surroundings, static batching, emissives, the light pool, particles), the game's lighting at a
 * fixed hour under the sky city's palette (Climate.showLevelSky: SKY_KEYFRAMES, the tone curve and
 * the dome's look, the dome's sea of clouds), fog as the game's on a sky level, and PostFX tuned as
 * Game._tunePost under a sky level's grade and an opened view's day exposure (SkyLook `SKY_POST`).
 *
 * URL (all optional):
 *   ?type=<type>      one sky type (cathedral, spire, pavilion, arcade, villa, halo, skyCrystal,
 *                     runeCircle, lightBeam, skyStatue, skyBanner, planter, floatingIsle) or a piece of
 *                     the sky city's street furniture (lamppost, signpost: their gilded style); without
 *                     it: one of every type and kind in a grid (each labelled in the console)
 *   &kind=<k>         its kind (`opts.kind`; the cathedral's `opts.roof`, the beam's `opts.color`)
 *   &opts=<json>      opts merged over the catalog's defaults, e.g. opts={"height":30,"spires":12}
 *   &view=front|high|low|top|under|far|game   the camera (default front; the grid: high)
 *   &yaw=<deg> &dist=<u> &pitch=<deg>          the camera's yaw, distance, pitch over the view's
 *   &hour=<h>         the time of day (default 10)
 *   &dof=<k>          the depth of field's blur × k (default 1: the game's; the grid 0.35)
 *   &style=viaduct|balustrade   a marble viaduct to a second platform / a balustrade on the rim
 *   &fall=1           a canal off the platform's south rim with a fall into the void (30 u)
 *   &clean=1          no panel
 *   npm run check -- --page=sandbox/sky_props.html --query="type=cathedral&view=front" --out=d-1 --fps=0 --wait=2000
 *
 * window.SKY: { ready (a promise: the world built and drawn), parts (the sky kit), factory (the
 *   world's PropFactory), scene, world, rig, lighting, postfx, items ([{ id, type, variant, x, z,
 *   object, box }]: `box` its world bounds as built, before the batching took its static meshes),
 *   setHour(h), frame(idOrIndex, view?, { yaw, pitch, dist }?), rebuild(params?) (a
 *   promise: the world built again — params override the URL's), stats() (draw calls, triangles,
 *   programs) }.
 */
import * as THREE from 'three';
import { Engine, CameraRig, PostFX, LightingSystem, DEFAULT_KEYFRAMES, TextureLibrary, Particles, GodRays } from '../src/engine/index.js';
import { KEYFRAME_OVERRIDES, SUN_PATH, MOON_PATH, CAMERA } from '../src/game/config.js';
import { installFogStart, setFogStart } from '../src/game/AtmosphereFog.js';
import { showLevelSky } from '../src/game/Climate.js';
import { SKY_POST } from '../src/game/sky/SkyLook.js';
import { World } from '../src/game/World.js';
import { createEmptyLevel, defaultLegend, levelToChar, normalizeLevel, addObject } from '../src/engine/level/LevelFormat.js';
import { OBJECT_TYPES } from '../src/engine/level/ObjectCatalog.js';
import { ownerOf } from '../src/engine/level/Owners.js';
import { loadSkyKit, skyKit } from '../src/engine/world/SkyKit.js';
import { bindSheenDome } from '../src/engine/world/sky/Sheen.js';

const params = new URLSearchParams(location.search);
if (params.get('clean') === '1') document.body.classList.add('clean');
const statsEl = document.getElementById('stats');

/** The fog of a sky level in the game: the keyframe's density × Weather's 2 × `fogScale`. */
const FOG_SCALE = 0.45;
/** The platform's level (y 6, the sky city's bridged surfaces). */
const LEVEL = 12;
const Y = LEVEL * 0.5;

/** The option a type's variants are (`opts.kind`, else these). */
const VARIANT_KEY = { cathedral: 'roof', lightBeam: 'color', lamppost: 'style', signpost: 'style' };
/** The grid's cell width (x spacing) and row depth by type, in units. */
const CELL = {
  cathedral: [32, 26], spire: [8, 9], pavilion: [10, 11], arcade: [15, 7], villa: [9, 10],
  halo: [8, 8], skyCrystal: [5, 6], runeCircle: [10, 10], lightBeam: [5, 6], skyStatue: [4, 5],
  skyBanner: [4, 5], planter: [4.5, 5], floatingIsle: [11, 11], lamppost: [3, 4], signpost: [4.5, 4],
};
/** The grid's rows (back → front) on the platform; the islets float in the void south of it. */
const ROWS = [['cathedral'], ['spire', 'lightBeam'], ['arcade'], ['pavilion', 'villa'], ['halo', 'skyCrystal', 'runeCircle'], ['skyStatue', 'skyBanner', 'planter'], ['lamppost', 'signpost']];
/** The camera presets: pitch (°), distance factor (× the fitting distance). */
const VIEWS = { front: [16, 1], high: [40, 1], low: [6, 1], top: [80, 1.1], under: [-25, 1], far: [26, 2.6], game: [CAMERA.pitch, 0] };

/** The sky types (props the sky city owns). */
const SKY_TYPES = Object.keys(OBJECT_TYPES).filter((t) => ownerOf('types', t) === 'skycity' && OBJECT_TYPES[t].kind === 'prop');
/** The sky city's street furniture: catalog types the kit builds in a style of its own (SKY_CITY.md §15). */
const STREET = Object.freeze({ lamppost: 'gilded', signpost: 'gilded' });
/** Every type the gallery shows. */
const GALLERY_TYPES = [...SKY_TYPES, ...Object.keys(STREET)];

/** A type's variants: its `opts.kind` select's values (the cathedral's roofs, the beam's colours). */
function variantsOf(type) {
  if (Object.hasOwn(STREET, type)) return [STREET[/** @type {keyof typeof STREET} */ (type)]];
  const key = `opts.${VARIANT_KEY[type] ?? 'kind'}`;
  const field = (OBJECT_TYPES[type]?.fields ?? []).find((f) => f.key === key);
  const opts = /** @type {any} */ (field)?.options ?? [];
  const list = opts.map((o) => (typeof o === 'string' ? o : o.value)).filter((v) => typeof v === 'string' && v);
  return list.length ? list : [''];
}

/** The legend: the sky city's characters (SKY_CITY.md §4.5). */
function legend() {
  const L = defaultLegend();
  for (const ch of ['g', 'G', 'f']) L[ch] = { ...L[ch], side: 'sky_rock', lip: 'sky_lip' };
  L['~'] = { ...L['~'], side: 'sky_marble' };
  Object.assign(L, {
    M: { top: 'sky_paving', side: 'sky_rock', lip: 'sky_marble_lip', walkable: true },
    N: { top: 'sky_paving', side: 'sky_marble', lip: 'sky_marble_lip', walkable: true },
    P: { top: 'sky_plaza', side: 'sky_marble', lip: 'sky_marble_lip', walkable: true },
    I: { top: 'sky_inlay', side: 'sky_marble', lip: 'sky_marble_lip', walkable: true },
  });
  return L;
}

/**
 * The gallery's level: a platform (rim 'M', paving 'N', a plaza and an inlay walk for show) with
 * the items, the demos asked for, an `environment.sky`.
 * @param {{ type: string|null, variant: string|null, opts: Record<string, any>, hour: number,
 *   viaduct: boolean, balustrade: boolean, fall: boolean }} p
 * @returns {{ level: any, items: { id: string, type: string, variant: string, x: number, z: number }[] }}
 */
function galleryLevel(p) {
  /** @type {{ id: string, type: string, variant: string, x: number, z: number, void?: boolean }[]} */
  const items = [];
  // ---- the layout: one item, or the grid
  let pw;
  let pd;
  if (p.type) {
    const [cw, cd] = CELL[p.type] ?? [10, 10];
    pw = Math.max(28, Math.ceil(cw + 16));
    pd = Math.max(22, Math.ceil(cd + 12));
    const isle = p.type === 'floatingIsle';
    items.push({ id: `${p.type}_1`, type: p.type, variant: p.variant ?? variantsOf(p.type)[0], x: 8 + pw / 2, z: isle ? 8 + pd + 7 : 8 + pd / 2, void: isle });
  } else {
    const rows = [...ROWS, ...SKY_TYPES.filter((t) => !ROWS.flat().includes(t) && t !== 'floatingIsle').map((t) => [t])];
    let z = 10;
    let width = 0;
    for (const row of rows) {
      let x = 10;
      let depth = 0;
      for (const type of row) {
        if (!GALLERY_TYPES.includes(type)) continue;
        const [cw, cd] = CELL[type] ?? [10, 10];
        for (const v of variantsOf(type)) {
          items.push({ id: `${type}_${v || 'only'}`, type, variant: v, x: x + cw / 2, z: z + cd / 2 });
          x += cw;
        }
        x += 2;
        depth = Math.max(depth, cd);
      }
      width = Math.max(width, x);
      z += depth;
    }
    pw = Math.ceil(width);
    pd = Math.ceil(z - 8);
    // the islets: in the void south of the platform
    if (SKY_TYPES.includes('floatingIsle')) {
      let x = 12;
      for (const v of variantsOf('floatingIsle')) {
        items.push({ id: `floatingIsle_${v}`, type: 'floatingIsle', variant: v, x: x + 5, z: 8 + pd + 8, void: true });
        x += CELL.floatingIsle[0];
      }
    }
  }
  // ---- the map: the platform at x 8 … 8 + pw, z 8 … 8 + pd; a second one east for the viaduct
  const gap = 8;
  const east = p.viaduct ? { x0: 8 + pw + gap, x1: 8 + pw + gap + 14, z0: 8 + Math.floor(pd / 2) - 6, z1: 8 + Math.floor(pd / 2) + 6 } : null;
  const W = Math.min(128, (east ? east.x1 : 8 + pw) + 8);
  const D = Math.min(128, 8 + pd + (items.some((i) => i.void) ? 22 : 10));
  const L = createEmptyLevel({ name: 'Sky Props', width: W, depth: D, fill: ' ', level: 0, border: 0 });
  L.legend = legend();
  const T = Array.from({ length: D }, () => Array(W).fill(' '));
  const H = Array.from({ length: D }, () => Array(W).fill(0));
  const fill = (x0, x1, z0, z1) => {
    for (let j = z0; j < z1 && j < D; j++) for (let i = x0; i < x1 && i < W; i++) { T[j][i] = 'N'; H[j][i] = LEVEL; }
  };
  fill(8, 8 + pw, 8, 8 + pd);
  if (east) fill(east.x0, east.x1, east.z0, east.z1);
  // the rims (a void neighbour): rock-sided marble
  const land = (i, j) => i >= 0 && j >= 0 && i < W && j < D && T[j][i] !== ' ';
  for (let j = 0; j < D; j++) {
    for (let i = 0; i < W; i++) {
      if (T[j][i] === 'N' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !land(i + a, j + b))) T[j][i] = 'M';
    }
  }
  // a canal through the south rim (a fall into the void)
  const fallAt = p.fall ? { i: 8 + 3, j0: 8 + pd - 6 } : null;
  if (fallAt) for (let j = fallAt.j0; j < 8 + pd; j++) for (const i of [fallAt.i, fallAt.i + 1]) { T[j][i] = '~'; H[j][i] = LEVEL - 1; }
  L.tiles = T.map((r) => r.join(''));
  L.heights = H.map((r) => r.map((h) => levelToChar(h)).join(''));
  L.environment = {
    ...L.environment,
    timeOfDay: p.hour, clock: false, weather: 'clear', border: 'none', outerScenery: false, godRays: false, fogScale: FOG_SCALE,
    sky: {
      clouds: { y: -26 },
      islands: [{ x: -40, z: -30, y: -10, r: 12, seed: 1, spires: 2 }, { x: W + 50, z: -40, y: -14, r: 16, seed: 2, spires: 1 }],
      peaks: [{ x: W / 2 - 60, z: -180, h: 12, r: 40, seed: 1 }, { x: W / 2 + 90, z: -210, h: 20, r: 50, seed: 2 }],
    },
  };
  L.spawn = { x: 8 + pw / 2, z: 8 + pd - 2.5, facing: 'up' };
  // ---- the objects
  for (const it of items) {
    const def = OBJECT_TYPES[it.type];
    const key = VARIANT_KEY[it.type] ?? 'kind';
    const base = /** @type {any} */ (def.defaults)?.opts ?? {};
    const opts = { ...base, ...(it.variant ? { [key]: it.variant } : {}), ...(p.type ? p.opts : {}) };
    // (an islet over the void: an absolute height, a little under the platform)
    if (it.void && !Number.isFinite(opts.y)) opts.y = Y - 3;
    const obj = addObject(L, /** @type {import('../src/engine/level/types.js').ObjectType} */ (it.type), it.x, it.z, { opts });
    obj.id = it.id;
  }
  const mid = 8 + pd / 2;
  if (east) {
    const obj = addObject(L, 'bridge', 8 + pw - 0.5, mid, { x1: east.x0 + 0.5, z1: mid, deckY: Y, opts: { width: 4, arch: 0, style: 'viaduct' } });
    obj.id = 'viaduct';
    items.push({ id: 'viaduct', type: 'bridge', variant: 'viaduct', x: (8 + pw + east.x0) / 2, z: mid });
  }
  if (p.balustrade) {
    const z = 8 + pd - 0.35;
    const obj = addObject(L, 'fence', 8 + pw / 2 - 8, z, { x1: 8 + pw / 2 + 8, z1: z, opts: { style: 'balustrade' } });
    obj.id = 'balustrade';
    items.push({ id: 'balustrade', type: 'fence', variant: 'balustrade', x: 8 + pw / 2, z });
  }
  if (fallAt) {
    const obj = addObject(L, 'waterfall', fallAt.i + 1, 8 + pd, { width: 2, facing: 'S', drop: 30 });
    obj.id = 'fall';
    items.push({ id: 'fall', type: 'waterfall', variant: 'drop', x: fallAt.i + 1, z: 8 + pd });
  }
  return { level: L, items };
}

// ---------------------------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------------------------

const engine = new Engine({ container: /** @type {HTMLElement} */ (document.getElementById('app')), maxPixelRatio: 1, exposeGlobal: false });
const { scene, camera, renderer } = engine;
installFogStart(CAMERA.distance - 7);
const textures = new TextureLibrary({ seed: 1337, anisotropy: 4 });
const keyframes = DEFAULT_KEYFRAMES.map((k) => ({ ...k, ...(KEYFRAME_OVERRIDES[k.name] ?? {}) }));
const hour0 = Number.isFinite(Number(params.get('hour'))) && params.get('hour') !== null ? Number(params.get('hour')) : 10;
const lighting = new LightingSystem(engine, { timeOfDay: hour0, shadowExtent: 26, sunPath: SUN_PATH, moonPath: MOON_PATH, keyframes });
// (the polished materials' environment reads this dome, as the game's World binds its own)
bindSheenDome(lighting.sky);
lighting.paused = true;
lighting.timeSpeed = 0;
// (the game's on a sky level: Weather's fogMul 2 × the level's fogScale)
lighting.settings.fogMul = 2 * FOG_SCALE;
const postfx = new PostFX(renderer, scene, camera, { maxTaps: 64, samples: 4 });
{
  const S = postfx.settings;
  Object.assign(S.dof, { focusRange: 6, maxBlur: 13, nearScale: 1.5, farScale: 1.15, tiltShift: 0.42, tiltCenter: 0.5, tiltWidth: 0.3, bokehBoost: 1.6 });
  Object.assign(S.bloom, { strength: 0.5, radius: 0.58, threshold: 1.05 });
  Object.assign(S.grade, { exposure: 1.03, contrast: 1.04, saturation: 1.3, temperature: 0.04, vignette: 0.55, grain: 0.03, shadowsTint: [-0.04, 0.05, 0.15] });
  // (a sky level's grade over it, as the game's Climate.showSkyGrade and Weather's levelGrade; the
  // tone curve and the dome's look follow through Climate.showLevelSky)
  Object.assign(S.grade, {
    exposure: SKY_POST.grade.exposure, vignette: SKY_POST.grade.vignette, grain: SKY_POST.grade.grain,
    chromaticAberration: SKY_POST.grade.chromaticAberration, saturation: SKY_POST.gradeSaturation,
    temperature: SKY_POST.gradeTemperature, highlightsTint: [...SKY_POST.grade.highlightsTint], shadowsTint: [...SKY_POST.grade.shadowsTint],
  });
}
engine.events.on('resize', ({ width, height, pixelRatio }) => postfx.setSize(width, height, pixelRatio));
postfx.setSize(engine.width, engine.height, engine.pixelRatio);
const particles = new Particles(scene);
const godRays = new GodRays({ gain: 0.2 });
scene.add(godRays.object);

const focus = new THREE.Object3D();
scene.add(focus);
const rig = new CameraRig(camera, { distance: 30, pitch: 16, fov: CAMERA.fov, minDistance: 3, maxDistance: 380, minPitch: -70, maxPitch: 85, freeYaw: true, lookAhead: 0, targetOffsetY: 0 });
rig.setTarget(focus);
lighting.followTarget(focus);

/**
 * The game's World, measuring each prop as built — before the static batching takes its meshes
 * into the level's batches (`boxes`: level object id → world box), so the views frame it.
 */
class GalleryWorld extends World {
  * _mergeSteps() {
    /** @type {Map<string, THREE.Box3>} */
    this.boxes = new Map();
    for (const b of this.built) {
      const box = new THREE.Box3().setFromObject(b.object);
      if (!box.isEmpty() && b.source?.id) this.boxes.set(String(b.source.id), box);
    }
    return yield* super._mergeSteps();
  }
}

/** @type {GalleryWorld|null} */
let world = null;
/** @type {{ id: string, type: string, variant: string, x: number, z: number, object: THREE.Object3D|null, box: THREE.Box3|null }[]} */
let items = [];
/** The depth of field's blur as tuned (Game._tunePost), scaled by `dof`. */
const MAX_BLUR = postfx.settings.dof.maxBlur;
let viewName = 'front';
/** The depth of field's focus distance (`frame`: the framed item's near side), or null: the look point's. */
let focusDepth = null;
let building = null;

/** The params of a build: the URL's, then `over`. */
function readParams(over = {}) {
  const get = (k) => (Object.hasOwn(over, k) ? over[k] : params.get(k));
  const type = get('type');
  let opts = {};
  const raw = get('opts');
  if (raw && typeof raw === 'object') opts = raw;
  else if (raw) {
    try { opts = JSON.parse(raw); } catch (err) { console.error('[sky props] opts is not JSON:', raw, err); }
  }
  const known = type && GALLERY_TYPES.includes(type);
  if (type && !known) console.error(`[sky props] "${type}" is not a sky type or street furniture (${GALLERY_TYPES.join(', ')}): the grid instead`);
  const style = get('style');
  const all = !known;
  return {
    type: known ? type : null,
    variant: get('kind') || null,
    opts: opts && typeof opts === 'object' ? opts : {},
    hour: Number.isFinite(Number(get('hour'))) && get('hour') !== null && get('hour') !== '' ? Number(get('hour')) : hour0,
    viaduct: all || style === 'viaduct',
    balustrade: all || style === 'balustrade',
    fall: all || get('fall') === '1' || get('fall') === true,
    view: get('view') || (all ? 'high' : 'front'),
    // the depth of field's blur (× the game's; the grid: crisper by default)
    dof: Number.isFinite(Number(get('dof'))) && get('dof') !== null && get('dof') !== '' ? Math.max(0, Number(get('dof'))) : all ? 0.35 : 1,
  };
}

/** Build the gallery (the old world released first). */
async function build(over = {}) {
  const p = readParams(over);
  await loadSkyKit();
  if (world) {
    world.dispose();
    world = null;
  }
  const made = galleryLevel(p);
  const { level, warnings } = normalizeLevel(made.level);
  for (const w of warnings) console.warn('[sky props] normalizeLevel:', w);
  showLevelSky(lighting, level.environment);
  lighting.setTime(p.hour);
  postfx.settings.dof.maxBlur = MAX_BLUR * p.dof;
  const w = new GalleryWorld({ engine, textures, lighting, particles, godRays, level });
  await w.build();
  world = w;
  items = made.items.map((it) => ({ ...it, object: w.built.find((b) => b.source?.id === it.id)?.object ?? null, box: w.boxes?.get(it.id) ?? null }));
  for (const it of items) {
    const box = it.box;
    const size = box ? box.getSize(new THREE.Vector3()) : null;
    console.info(`[sky props] ${it.type}${it.variant ? `:${it.variant}` : ''} "${it.id}" at (${it.x.toFixed(1)}, ${it.z.toFixed(1)})${size ? ` — ${size.x.toFixed(1)} × ${size.y.toFixed(1)} × ${size.z.toFixed(1)} u` : ' — built nothing'}`);
  }
  const target = p.type ? 0 : null;
  frame(target, p.view, { yaw: num(params.get('yaw')), pitch: num(params.get('pitch')), dist: num(params.get('dist')) });
  return { world: w, items };
}

const num = (v) => (v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : undefined);

/**
 * Frame an item (its id or index; null: the whole gallery) from a view preset.
 * @param {string|number|null} which
 * @param {string} [view]
 * @param {{ yaw?: number, pitch?: number, dist?: number }} [o]
 */
function frame(which, view = viewName, { yaw, pitch, dist } = {}) {
  const box = new THREE.Box3();
  const it = typeof which === 'number' ? items[which] : typeof which === 'string' ? items.find((i) => i.id === which) : null;
  if (it?.box) box.copy(it.box);
  else if (!it && world) {
    // the whole gallery: what stands on the platform and floats round it
    for (const i of items) if (i.box) box.union(i.box);
  }
  if (box.isEmpty()) box.set(new THREE.Vector3(0, 0, 0), new THREE.Vector3(40, 10, 40));
  // (a beam or a tall spire: frame its lower 40 u; a fall into the void its upper 24 u — the lip)
  if (it?.type === 'waterfall') box.min.y = Math.max(box.min.y, box.max.y - 24);
  else if (box.max.y - box.min.y > 40) box.max.y = box.min.y + 40;
  const c = box.getCenter(new THREE.Vector3());
  const r = Math.max(1.5, box.getSize(new THREE.Vector3()).length() / 2);
  const v = Object.hasOwn(VIEWS, view) ? view : 'front';
  viewName = v;
  const [p0, k] = VIEWS[v];
  const fit = (r / Math.sin(((CAMERA.fov / 2) * Math.PI) / 180)) * 0.95;
  focus.position.copy(c);
  rig.distanceTarget = Math.min(380, Math.max(4, dist ?? (k ? fit * k : CAMERA.distance)));
  rig.setAngles(yaw ?? 0, pitch ?? p0);
  rig.snap();
  setFogStart(Math.max(0, rig.distanceTarget - 7));
  // the depth of field on the item's near side (its box corners' view depths: the nearest plus a
  // sixth of their spread), as the game keeps the player's chest in focus
  camera.updateMatrixWorld();
  const depths = [];
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
    depths.push(-new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse).z);
  }
  const near = Math.max(1, Math.min(...depths));
  focusDepth = near + (Math.max(...depths) - near) / 6;
  return { view: v, focus: c.toArray(), distance: rig.distanceTarget, focusDepth };
}

engine.addSystem(lighting, -10);
engine.addSystem({
  name: 'sky-props',
  update(dt) {
    // (an opened view's day exposure on a sky level: SKY_POST.viewExposure, the game's Weather levelExposure)
    lighting.settings.exposureMul = 1 + (SKY_POST.viewExposure.open - 1) * (1 - lighting.nightFactor);
    rig.update(dt, null);
    if (world) {
      world.update(dt, { focus: rig.focusPoint, camera });
      const dust = world.emitters.dust;
      if (dust) dust.position.set(rig.focusPoint.x, rig.focusPoint.y + 1.2, rig.focusPoint.z - 2);
    }
    godRays.update(dt);
    particles.update(dt, camera);
  },
}, 0);
engine.setRenderFn((dt) => {
  postfx.setFocus(focusDepth ?? rig.focusDistance);
  postfx.render(dt);
});
engine.start();

const SKY = {
  ready: null,
  get parts() { return skyKit(); },
  get factory() { return world?.factory ?? null; },
  scene,
  get world() { return world; },
  rig, lighting, postfx, engine,
  get items() { return items; },
  setHour(h) { lighting.setTime(h); return h; },
  frame,
  rebuild(over = {}) {
    building = build(over);
    SKY.ready = building.then(() => frames(3));
    return SKY.ready;
  },
  stats() {
    // (the scene pass's own counts, the shadow pass included — as the game's `state().drawCalls`)
    const info = postfx.sceneInfo;
    return {
      drawCalls: info.calls, triangles: info.triangles,
      programs: renderer.info.programs?.length ?? 0, items: items.length, view: viewName, hour: lighting.timeOfDay,
      world: world?.stats ?? null,
    };
  },
};
/** Resolves after `n` frames are drawn. */
function frames(n) {
  return new Promise((resolve) => {
    let left = n;
    const off = engine.events.on('afterRender', () => { if (--left <= 0) { off(); resolve(undefined); } });
  });
}
/** @type {any} */ (window).SKY = SKY;
SKY.rebuild().catch((err) => {
  console.error('[sky props] the gallery could not be built:', err);
  if (statsEl) statsEl.textContent = `failed: ${err?.message ?? err}`;
});

setInterval(() => {
  if (!statsEl || !world) return;
  const s = SKY.stats();
  statsEl.textContent = `${params.get('type') ?? 'all sky types'}${params.get('kind') ? `:${params.get('kind')}` : ''}  view ${s.view}  ${s.hour.toFixed(1)} h\n${s.items} items  calls ${s.drawCalls}  tris ${s.triangles}  programs ${s.programs}`;
}, 400);
