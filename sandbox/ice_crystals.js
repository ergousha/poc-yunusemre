/**
 * Sandbox: the Glacial Tomb's 3D ice crystals (src/engine/fx/IceCrystals.js) in the engine's own
 * light and post — a ring of 14 crystals round Lyra (the companion's 32 × 32 combat sheet) for scale on grass, the
 * LightingSystem with the default keyframes (Cinderwatch Pass), the game's shadow extent, PostFX
 * tuned as `Game._tunePost` (the diorama), a cold point light beside them on request.
 *
 * Query: `cam=game|close|near|top` (game: Cinderwatch's framing, distance 28, pitch 34, fov 28),
 * `time=golden|afternoon|noon|night|dusk` (or hours), `light=0|1` (the cold point light), `t=<s>`
 * (the Tomb's timeline at t seconds after the eruption; default 0.9: standing), `anim=1` (loop the
 * timeline), `ground=grass|dirt|grass_dark|cobblestone`, `look=diorama|cinematic`, `hud=0`.
 * Hooks: `window.__ice` — `set({ cam, time, light, t, anim, ground, look })`, `frames(n)` (render n
 * frames now), `info()`, `glStatus()`, `crystals` (the IceCrystals), `timeline` (TOMB numbers).
 */
import * as THREE from 'three';
import { Sprite3D } from '../src/engine/sprite/Sprite3D.js';
import { PostFX } from '../src/engine/render/PostFX.js';
import { LightingSystem } from '../src/engine/lighting/LightingSystem.js';
import { globalUniforms } from '../src/engine/render/GlobalUniforms.js';
import { TextureLibrary } from '../src/engine/pixel/Textures.js';
import { RNG, clamp } from '../src/engine/utils/math.js';
import { CAMERA, SUN_PATH, MOON_PATH, CHARACTER_SPRITE_OPTS, SPRITE_FILL } from '../src/game/config.js';
import { applyCinematicLook } from '../src/game/CinematicLook.js';
import { installFogStart } from '../src/game/AtmosphereFog.js';
import { IceCrystals } from '../src/engine/fx/IceCrystals.js';
import { createCharacterSheet, CHARACTER_PRESETS } from '../src/engine/pixel/CharacterSprites.js';
import { HEROES } from './party_vq.js';

const errEl = /** @type {HTMLElement} */ (document.getElementById('err'));
const hudEl = /** @type {HTMLElement} */ (document.getElementById('hud'));
window.addEventListener('error', (e) => { errEl.textContent += `${e.message}\n`; });

const Q = new URLSearchParams(location.search);
/** Cinderwatch Pass's framing and fog (environment.camera, fogScale). */
const LEVEL = Object.freeze({ distance: 28, pitch: 34, fogScale: 0.7 });
const CAMS = Object.freeze({
  game: { distance: LEVEL.distance, pitch: LEVEL.pitch, fov: CAMERA.fov, lookY: 1.0, yaw: 0 },
  near: { distance: CAMERA.minDistance, pitch: LEVEL.pitch, fov: CAMERA.fov, lookY: 1.0, yaw: 0 },
  close: { distance: 9, pitch: 14, fov: 30, lookY: 1.1, yaw: 0.35 },
  low: { distance: 6.5, pitch: 8, fov: 34, lookY: 1.2, yaw: -0.5 },
  top: { distance: 16, pitch: 62, fov: 28, lookY: 0.5, yaw: 0 },
});
const TIMES = Object.freeze({ noon: 12.6, afternoon: 15.3, golden: 16.8, dusk: 18.6, night: 22.5 });

/**
 * The Tomb's choreography as the sandbox plays it (the kit's numbers to copy): t = 0 at the
 * eruption; the outer ring rises first, one after another round the ring, then the inner ring;
 * each crystal shoots up to 1.15 in `up` s, settles through 0.97 to 1, its glint slides down, the
 * glow flashes and settles; at `hold` − `crackLead` the cracks spread; at `hold` they shatter.
 */
const TOMB = Object.freeze({
  outerStep: 0.022, innerFrom: 0.11, innerStep: 0.03, up: 0.075, settle: 0.09, settle2: 0.08, over: 1.15, under: 0.97,
  glintFrom: 0.16, glintFor: 0.42, flash: 1.9, flashFor: 0.35, hold: 0.9, crackLead: 0.42, r: 3.5,
});

installFogStart(LEVEL.distance - 7);

const W = 1280, H = 720;
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x0b0e1a, 1);
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
/** @type {string[]} */
const shaderErrors = [];
renderer.debug.onShaderError = (gl, program, vs, fs) => {
  const log = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)].filter(Boolean).join(' | ');
  shaderErrors.push(log.slice(0, 1200) || 'shader error');
  console.error(`ice crystals: shader error ${log.slice(0, 1200)}`);
};
document.body.prepend(renderer.domElement);
renderer.domElement.style.width = `${W / (window.devicePixelRatio || 1)}px`;
renderer.domElement.style.height = `${H / (window.devicePixelRatio || 1)}px`;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(CAMERA.fov, W / H, 0.5, 400);
const state = {
  cam: /** @type {keyof typeof CAMS} */ (Object.hasOwn(CAMS, Q.get('cam') ?? '') ? Q.get('cam') : 'game'),
  time: Q.get('time') ?? 'golden',
  /** The Tomb light on (a number: on at that intensity). @type {boolean | number} */
  light: Q.get('light') === '1',
  t: Q.has('t') ? Number(Q.get('t')) : 0.9,
  anim: Q.get('anim') === '1',
  ground: Q.get('ground') ?? 'grass',
  look: Q.get('look') === 'cinematic' ? 'cinematic' : 'diorama',
  hud: Q.get('hud') !== '0',
  /** Parameters forced on every crystal after the timeline (null: the timeline's). @type {null | { rise?: number, crack?: number, glint?: number, glow?: number }} */
  fx: null,
};
const hours = (/** @type {string} */ t) => (Object.hasOwn(TIMES, t) ? TIMES[/** @type {keyof typeof TIMES} */ (t)] : clamp(Number(t) || 16.8, 0, 24));

const lighting = new LightingSystem({ renderer, scene, camera }, { timeOfDay: hours(state.time), shadowExtent: 26, sunPath: SUN_PATH, moonPath: MOON_PATH });
lighting.settings.fogMul = 2 * LEVEL.fogScale;
const focus = new THREE.Object3D();
scene.add(focus);
lighting.followTarget(focus);

// ground
const lib = new TextureLibrary({ seed: 1337, anisotropy: 4 });
const GROUND = 160;
const groundGeo = new THREE.PlaneGeometry(GROUND, GROUND);
{
  const uv = groundGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (GROUND / 4), uv.getY(i) * (GROUND / 4));
  uv.needsUpdate = true;
}
const ground = new THREE.Mesh(groundGeo, lib.material(state.ground));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// a few stones for the light to fall on beside the ring (scale, shadows)
{
  const rng = new RNG(77);
  const mat = lib.material('cobblestone');
  for (let i = 0; i < 5; i++) {
    const g = new THREE.DodecahedronGeometry(rng.range(0.25, 0.5), 0);
    const m = new THREE.Mesh(g, mat);
    const a = rng.range(0, Math.PI * 2), r = rng.range(5, 7);
    m.position.set(Math.cos(a) * r, 0.1, Math.sin(a) * r);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }
}

// the cold point light (a stand-in for the spell light)
// (like the Tomb's light of src/game/party/IceSpellFx.js: LIGHT.tombColor, hold 4.5, at the centre)
let SPELL_I = 4.5;
const spell = lighting.addPointLight({ position: new THREE.Vector3(0, 1.5, 0), color: 0x74bcff, intensity: SPELL_I, distance: 9, flicker: 0, nightOnly: false, dayIntensity: 1 });

// the crystals
const crystals = new IceCrystals({ capacity: 32 });
scene.add(crystals.object);
/** @type {Array<{ h: number, at: number }>} */
const ring = [];
/** Lyra stands outside the ring (south of it) when a centre crystal takes her place. */
let lyraAside = false;
if (Q.get('layout') === 'kit') {
  // the ice kit's `_planTomb` sizes (outer 1.15–1.6 with a small one beside each, inner 1.5–1.9,
  // the centre 2.4), leaning outward
  const rng = new RNG(0x70b);
  const outer = 9, inner = 5;
  /** @param {number} a @param {number} rr @param {number} height @param {number} radius @param {number} lean @param {number} at */
  const put = (a, rr, height, radius, lean, at) => {
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    const h = crystals.spawn({ x, y: -0.06, z, height, radius, yaw: rng.range(0, Math.PI * 2), tiltX: Math.cos(a) * lean, tiltZ: Math.sin(a) * lean, seed: rng.int(0, 8191) });
    ring.push({ h, at });
  };
  for (let i = 0; i < outer; i++) {
    const a = 0.3 + (i * Math.PI * 2) / outer, rr = TOMB.r * (0.78 + 0.08 * rng.next());
    put(a, rr, 1.15 + 0.45 * rng.next(), 0.23 + 0.07 * rng.next(), 0.3 + 0.2 * rng.next(), i * TOMB.outerStep);
    put(a + 0.18, rr * 0.95, 0.5 + 0.3 * rng.next(), 0.13 + 0.05 * rng.next(), 0.35 + 0.25 * rng.next(), i * TOMB.outerStep + 0.03);
  }
  for (let i = 0; i < inner; i++) put(0.3 + ((i + 0.5) * Math.PI * 2) / inner, TOMB.r * 0.42, 1.5 + 0.4 * rng.next(), 0.27 + 0.07 * rng.next(), 0.16 + 0.12 * rng.next(), TOMB.innerFrom + i * TOMB.innerStep);
  put(0, 0.05, 2.4, 0.42, 0.06, 0.3);
  lyraAside = true;
} else {
  const rng = new RNG(0x70b);
  const n = 14, outer = Math.ceil(n * 0.6);
  for (let i = 0; i < n; i++) {
    const inOuter = i < outer;
    const rr = inOuter ? TOMB.r * 0.82 : TOMB.r * 0.42;
    const m = inOuter ? outer : n - outer;
    const a = 0.3 + ((inOuter ? i : i - outer + 0.5) * Math.PI * 2) / m + rng.range(-0.08, 0.08);
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    const height = inOuter ? rng.range(1.5, 2.1) : rng.range(1.9, 2.5);
    const radius = inOuter ? rng.range(0.24, 0.32) : rng.range(0.28, 0.36);
    // the outer ring leans in over the foes (a cage), the inner one out
    const lean = inOuter ? -rng.range(0.25, 0.5) : rng.range(0.1, 0.3);
    const h = crystals.spawn({ x, y: 0, z, height, radius, yaw: rng.range(0, Math.PI * 2), tiltX: Math.cos(a) * lean, tiltZ: Math.sin(a) * lean, seed: rng.int(0, 8191) });
    ring.push({ h, at: inOuter ? i * TOMB.outerStep : TOMB.innerFrom + (i - outer) * TOMB.innerStep });
  }
}

/**
 * One crystal's parameters at τ s after its own start.
 * @param {number} tau @param {number} hold the time left until the shatter, from its start
 */
function crystalAt(tau, hold) {
  const T = TOMB;
  let rise = 0;
  if (tau > 0) {
    if (tau < T.up) { const u = tau / T.up; rise = T.over * (1 - (1 - u) ** 3); }
    else if (tau < T.up + T.settle) { const u = (tau - T.up) / T.settle; rise = T.over + (T.under - T.over) * (u * u * (3 - 2 * u)); }
    else if (tau < T.up + T.settle + T.settle2) { const u = (tau - T.up - T.settle) / T.settle2; rise = T.under + (1 - T.under) * (u * u * (3 - 2 * u)); }
    else rise = 1;
  }
  const glint = clamp((tau - T.glintFrom) / T.glintFor, 0, 1);
  const crack = clamp((tau - (hold - T.crackLead)) / (T.crackLead - 0.05), 0, 1);
  const flash = clamp(1 - tau / T.flashFor, 0, 1);
  const glow = (1 + (T.flash - 1) * flash * flash) * (1 - 0.35 * crack);
  return { rise, glint, crack, glow };
}

function applyTimeline(/** @type {number} */ t) {
  for (const c of ring) {
    const p = crystalAt(t - c.at, TOMB.hold + 0.12 - c.at * 0.3);
    crystals.set(c.h, p);
  }
}

// Lyra in the middle, casting: the companion's combat sheet (32 × 32, her ice staff; the look of
// tools/make-vanquish-the-evil-dragon.mjs COMPANIONS.lyra, as sandbox/party_vq.js HEROES has it)
const sheet = createCharacterSheet({ ...CHARACTER_PRESETS.scholar, preset: 'scholar', ...HEROES.lyra.spec, weapon: 'icestaff' }, { combat: true });
const lyra = new Sprite3D(sheet, { ...CHARACTER_SPRITE_OPTS, combatFx: true });
scene.add(lyra);
lighting.registerEmissive(/** @type {THREE.MeshLambertMaterial} */ (lyra.material), SPRITE_FILL);
const poses = /** @type {Record<string, number>} */ (sheet.poses);
lyra.setFrame(poses.follow ?? poses.idle ?? 0, 0);
lyra.position.set(0, 0, lyraAside ? 4.6 : 0.4);
if (lyraAside) lyra.setFrame(poses.follow ?? poses.idle ?? 0, 3);

/** @type {PostFX | null} */
let postfx = null;
const makePost = () => {
  if (postfx) postfx.dispose();
  postfx = new PostFX(renderer, scene, camera, { maxTaps: 64, samples: 4 });
  const S = postfx.settings;
  Object.assign(S.dof, { focusRange: 6, maxBlur: 13, nearScale: 1.5, farScale: 1.15, tiltShift: 0.42, tiltCenter: 0.5, tiltWidth: 0.3, bokehBoost: 1.6 });
  Object.assign(S.bloom, { strength: 0.5, radius: 0.58, threshold: 1.05 });
  Object.assign(S.grade, { exposure: 1.03, contrast: 1.04, saturation: 1.3, temperature: 0.04, vignette: 0.55, grain: 0.03, shadowsTint: [-0.04, 0.05, 0.15] });
  if (state.look === 'cinematic') applyCinematicLook(S);
  postfx.setSize(W, H, 1);
};

const placeCamera = () => {
  const p = CAMS[state.cam];
  const pitch = THREE.MathUtils.degToRad(p.pitch);
  camera.fov = p.fov;
  const hd = Math.cos(pitch) * p.distance;
  camera.position.set(Math.sin(p.yaw) * hd, p.lookY + Math.sin(pitch) * p.distance, Math.cos(p.yaw) * hd);
  camera.lookAt(0, p.lookY, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  globalUniforms.uCameraYaw.value = p.yaw;
  globalUniforms.uCameraPosition.value.copy(camera.position);
  const zf = clamp(((LEVEL.distance - 7) / Math.max(1, p.distance - 7)) ** 2, 0.4, 1);
  lighting.settings.fogMul = 2 * LEVEL.fogScale * zf;
};

let clock = 0, frames = 0, last = performance.now();
const render = (/** @type {number} */ dt) => {
  if (!postfx) makePost();
  clock += dt;
  const t = state.anim ? clock % 2.0 - 0.15 : state.t;
  applyTimeline(t);
  if (state.fx) for (const c of ring) crystals.set(c.h, state.fx);
  crystals.update(dt);
  placeCamera();
  spell.intensity = state.light ? SPELL_I : 0;
  spell.fade = state.light ? 1 : 0;
  globalUniforms.uTime.value += dt;
  lighting.update(dt);
  lyra.update(dt, camera);
  lighting.lateUpdate();
  const p = /** @type {PostFX} */ (postfx);
  p.setFocus(camera.position.distanceTo(new THREE.Vector3(0, CAMS[state.cam].lookY, 0)), true);
  p.render(dt);
  frames++;
  if (state.hud) hudEl.textContent = `ice crystals · cam ${state.cam} · ${state.time} · light ${state.light ? 'on' : 'off'} · t ${t.toFixed(2)} s · live ${crystals.count} · programs ${renderer.info.programs?.length ?? 0}`;
  else hudEl.textContent = '';
};
const loop = () => {
  const now = performance.now();
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  render(dt);
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);

const gl = renderer.getContext();
/** @type {any} */ (window).__ice = {
  crystals, timeline: TOMB, renderer, scene, lighting,
  /** @param {Partial<typeof state>} o */
  set(o) {
    if (o.cam && Object.hasOwn(CAMS, o.cam)) state.cam = o.cam;
    if (o.time !== undefined) { state.time = String(o.time); lighting.setTime(hours(state.time)); }
    if (o.light !== undefined) { state.light = !!o.light; if (typeof o.light === 'number') SPELL_I = o.light; }
    if (o.t !== undefined) state.t = Number(o.t);
    if (o.anim !== undefined) state.anim = !!o.anim;
    if (o.hud !== undefined) state.hud = !!o.hud;
    if (o.fx !== undefined) state.fx = o.fx;
    if (o.ground) { state.ground = o.ground; ground.material = lib.material(o.ground); }
    if (o.look && o.look !== state.look) { state.look = o.look === 'cinematic' ? 'cinematic' : 'diorama'; makePost(); }
    return { ...state };
  },
  /** @param {number} n */
  frames(n = 3) { for (let i = 0; i < n; i++) render(1 / 60); return frames; },
  info() { return { ...state, frames, live: crystals.count, drawn: crystals.object.count, programs: renderer.info.programs?.length ?? 0, calls: renderer.info.render.calls }; },
  glStatus() {
    const codes = [];
    for (let k = 0; k < 16; k++) { const e = gl.getError(); if (e === gl.NO_ERROR) break; codes.push(`0x${e.toString(16)}`); }
    return { codes, shaderErrors: shaderErrors.slice(), lost: gl.isContextLost() };
  },
};
