/**
 * Sandbox of GroundFrost (src/engine/fx/GroundFrost.js: cut-out frost and racing cracks draped on
 * the ground) and of FxQuads' `soft` (a radial dither falloff), on the real pipeline: TileMap
 * terrain with a one-level step and a stair through the Tomb's ring, LightingSystem (the game's
 * keyframes and sun), PostFX tuned as Game._tunePost, the game's fog start, Lyra (the companion's
 * 32 × 32 combat sheet) and a few foes for scale, stand-in crystal cones that cast shadows onto
 * the frost, and one point light — the spell light — whose count never changes (its intensity
 * does). Every quad asks for the FX batch's halo (`enableHalo`, a quad's `halo` 1), as the ice
 * mage's do in the game (src/game/party/IceSpellFx.js).
 *
 * URL: ?view=game|close|blizzard|step|soft|overview &t=<hour> (17.2 golden hour, 22.5 night,
 * 12.6 noon) &at=<s> (freeze both spells' timelines there; without it they loop) &crystals=0
 * &light=0 &fx=0 (no FxQuads) &clean=1 (no panel)
 * window.__gf: { THREE, engine, rig, postfx, lighting, frost, quads, setView(name), setTime(h),
 *   at(s|null), tomb(s), blizzard(s), info(), programs() }
 * The Tomb's timeline here (a sketch of the companion's, IceSpellFx.js): 0 – 0.5 s cracks race from the staff to the
 * ring and round it while the inside frosts to 0.45 (a small light rides the first crack's tip,
 * `GroundFrost.crackTips`); 0.5 – 0.7 the eruption spreads it to 1 (the spell light flashes); held
 * to 3.0; 3.0 – 3.6 it fades. The Blizzard: frost builds over 0 – 3.5 s (ease-out), fades over
 * 4.0 – 4.7, the light flickers dimly. (No foliage here: on a level the grass hides most of the
 * ground frost and the frozen tufts stand among it — check the campaign's levels too.)
 * The soft quads: a row south-east with soft 0, 0.35, 0.7, 1 (frost glyph, mist, glow).
 */
import * as THREE from 'three';
import {
  Engine, CameraRig, PostFX, LightingSystem, DEFAULT_KEYFRAMES, TextureLibrary, TileMap, FxQuads,
  createFxAtlas, Sprite3D, createEnemySheet,
} from '../src/engine/index.js';
import { GroundFrost } from '../src/engine/fx/GroundFrost.js';
import { KEYFRAME_OVERRIDES, SUN_PATH, MOON_PATH, CHARACTER_SPRITE_OPTS, CAMERA } from '../src/game/config.js';
import { installFogStart } from '../src/game/AtmosphereFog.js';
import { createCharacterSheet, CHARACTER_PRESETS } from '../src/engine/pixel/CharacterSprites.js';
import { HEROES } from './party_vq.js';

/** @import { TileDef } from '../src/engine/level/types.js' */

const params = new URLSearchParams(location.search);
if (params.get('clean') === '1') document.body.classList.add('clean');

// ---- engine, lighting, post (Game.init / _tunePost)
installFogStart(28 - 7);
const engine = new Engine({ container: /** @type {HTMLElement} */ (document.getElementById('app')), maxPixelRatio: 1, exposeGlobal: false });
const { scene, camera, renderer } = engine;
const keyframes = DEFAULT_KEYFRAMES.map((k) => ({ ...k, ...(KEYFRAME_OVERRIDES[k.name] ?? {}) }));
const lighting = new LightingSystem(engine, { timeOfDay: Number(params.get('t') ?? 17.2), shadowExtent: 26, sunPath: SUN_PATH, moonPath: MOON_PATH, keyframes });
lighting.sky.lowerClouds = 0.25;
lighting.paused = true;
lighting.settings.fogMul = 2 * 0.7;
const postfx = new PostFX(renderer, scene, camera, { maxTaps: 64, samples: 4 });
{
  const S = postfx.settings;
  Object.assign(S.dof, { focusRange: 6, maxBlur: 13, nearScale: 1.5, farScale: 1.15, tiltShift: 0.42, tiltCenter: 0.5, tiltWidth: 0.3, bokehBoost: 1.6 });
  Object.assign(S.bloom, { strength: 0.5, radius: 0.58, threshold: 1.05 });
  Object.assign(S.grade, { exposure: 1.03, contrast: 1.04, saturation: 1.3, temperature: 0.04, vignette: 0.55, grain: 0.03, shadowsTint: [-0.04, 0.05, 0.15] });
}
engine.events.on('resize', ({ width, height, pixelRatio }) => postfx.setSize(width, height, pixelRatio));
postfx.setSize(engine.width, engine.height, engine.pixelRatio);

// ---- terrain 44 × 34: grass / dirt at level 2; a plateau at level 3 for x ≥ 16 between z 8 and
// 16 with a stair (x 16, z 11 – 12) up to it from the west — the Tomb's ring (14, 13) r 3.5 crosses
// the step and the stair; the Blizzard (30, 22) r 4 on flat ground
/** @type {Record<string, TileDef>} */
const legend = {
  g: { top: 'grass', side: 'cliff', lip: 'grass_side', walkable: true },
  G: { top: 'grass_dark', side: 'cliff', lip: 'grass_side', walkable: true },
  d: { top: 'dirt_path', side: 'dirt_side', walkable: true },
  c: { top: 'cobblestone', side: 'stone_wall', walkable: true },
  '>': { top: 'cobblestone', side: 'stone_wall', riser: 'stone_wall', stairs: 'E', walkable: true },
};
const W = 44;
const D = 34;
const tiles = [];
const heights = [];
for (let j = 0; j < D; j++) {
  let t = '';
  let h = '';
  for (let i = 0; i < W; i++) {
    let ch = (i * 5 + j * 3) % 11 === 0 ? 'G' : 'g';
    let lv = 2;
    if (i >= 17 && i < 26 && j >= 8 && j < 16) { ch = 'c'; lv = 3; }
    if (i === 16 && (j === 11 || j === 12)) { ch = '>'; lv = 2; }
    if (j >= 17 && j <= 19 && i >= 4) ch = 'd';
    if (i >= 26 && j >= 17) ch = (i + j) % 7 === 0 ? 'G' : 'g';
    t += ch;
    h += String(lv);
  }
  tiles.push(t);
  heights.push(h);
}
const textures = new TextureLibrary({ seed: 1337, anisotropy: 4 });
const tileMap = new TileMap({ name: 'Ground Frost', legend, tiles, heights, waterLevel: 0 }, { textures });
scene.add(tileMap.object);
const groundY = (x, z) => tileMap.getHeight(x, z);

// ---- the frost
const frost = new GroundFrost({
  capacity: 4,
  heightField: { sample: groundY, surface: (x, z) => tileMap._surface(x, z), minX: 0, minZ: 0, maxX: W, maxZ: D },
});
scene.add(frost.object);
const TOMB = { x: 15.4, z: 13, r: 3.5 };
const BLIZ = { x: 30, z: 23, r: 4 };
const LYRA = { x: 14.6, z: 21.2 };
const STAFF = { x: LYRA.x + 0.35, z: LYRA.z - 0.15 };
const tombH = frost.add({ x: TOMB.x, z: TOMB.z, radius: TOMB.r + 0.4, seed: 7 });
const blizH = frost.add({ x: BLIZ.x, z: BLIZ.z, radius: BLIZ.r + 0.3, seed: 11 });
frost.set(tombH, { crackFrom: STAFF });

// ---- the spell light: one point light from the start (never added or removed)
const spell = new THREE.PointLight(new THREE.Color(0.5, 0.78, 1.0), 0, 9, 1.6);
spell.castShadow = false;
scene.add(spell);
const lightOn = params.get('light') !== '0';

// ---- stand-in crystals (cones) round the ring: they cast shadows onto the frost
const crystals = new THREE.Group();
if (params.get('crystals') !== '0') {
  const geo = new THREE.ConeGeometry(0.28, 1.6, 5, 1);
  geo.translate(0, 0.8, 0);
  const mat = new THREE.MeshLambertMaterial({ color: new THREE.Color(0.55, 0.75, 1.0), emissive: new THREE.Color(0.05, 0.12, 0.25), flatShading: true });
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2 + 0.2;
    const rr = k % 2 ? TOMB.r * 0.82 : TOMB.r * 0.45;
    const m = new THREE.Mesh(geo, mat);
    const x = TOMB.x + Math.cos(a) * rr;
    const z = TOMB.z + Math.sin(a) * rr;
    m.position.set(x, groundY(x, z), z);
    m.rotation.set(Math.sin(a) * 0.25, k * 1.3, -Math.cos(a) * 0.25);
    m.scale.setScalar(k % 2 ? 1 : 0.7);
    m.castShadow = true;
    crystals.add(m);
  }
}
scene.add(crystals);

// ---- sprites for scale
/** @type {Sprite3D[]} */
const sprites = [];
function addSprite(sheet, x, z, face) {
  const s = new Sprite3D(sheet, { ...CHARACTER_SPRITE_OPTS, ...(sheet.spriteOptions ?? {}) });
  s.position.set(x, groundY(x, z), z);
  s.play('idle');
  s.faceVector(face[0], face[1]);
  scene.add(s);
  sprites.push(s);
  return s;
}
addSprite(createEnemySheet('archer'), TOMB.x - 1.2, TOMB.z - 0.6, [0, 1]);
addSprite(createEnemySheet('boar'), TOMB.x + 1.1, TOMB.z + 0.8, [-1, 0]);
addSprite(createEnemySheet('archer'), BLIZ.x + 0.8, BLIZ.z - 0.5, [0, 1]);
addSprite(createEnemySheet('boar'), BLIZ.x - 1.4, BLIZ.z + 1.0, [1, 0]);
// Lyra: the companion's combat sheet (32 × 32, her ice staff; the look of
// tools/make-vanquish-the-evil-dragon.mjs COMPANIONS.lyra, as sandbox/party_vq.js HEROES has it)
addSprite(createCharacterSheet({ ...CHARACTER_PRESETS.scholar, preset: 'scholar', ...HEROES.lyra.spec, weapon: 'icestaff' }, { combat: true }), LYRA.x, LYRA.z, [0, -1]);

// ---- FxQuads: soft 0 / 0.35 / 0.7 / 1 (mist, glyph, glow) in a row south-east, plus the
// Tomb's and the Blizzard's glyph and mist (soft) over the frost
const atlas = createFxAtlas();
const quads = new FxQuads({ atlas, capacity: 64 });
// (the halo round the bright ones, as on a level where an ice mage fights: every quad here asks)
quads.enableHalo(0.7);
scene.add(quads.object);
const SOFT = { x: 8, z: 29 };
/** @type {{ h: number, p: import('../src/engine/fx/FxQuads.js').FxQuadParams, spin?: number, bob?: number }[]} */
const qItems = [];
const addQ = (p, extra = {}) => {
  const h = quads.alloc();
  qItems.push({ h, p: { halo: 1, ...p }, ...extra });
};
if (params.get('fx') !== '0') {
  [0, 0.35, 0.7, 1].forEach((soft, k) => {
    const x = SOFT.x + k * 3.2;
    const y = groundY(x, SOFT.z);
    addQ({ frame: 'partyGlyphFrost', mode: 'flat', x, y: y + 0.04, z: SOFT.z, scale: 0.18, r: 0.26, g: 0.54, b: 0.9, soft }, { spin: 0.4 });
    addQ({ frame: 'partyIceMist', mode: 'billboard', x, y: y + 0.6, z: SOFT.z + 1.6, scale: 1.6, r: 0.6, g: 0.75, b: 0.95, soft, index: k % 3 });
    addQ({ frame: 'partyIceGlow', mode: 'billboard', x, y: y + 1.1, z: SOFT.z - 1.6, scale: 1.0, r: 0.6, g: 1.0, b: 1.7, soft, index: 0 });
  });
  // over the spells
  addQ({ frame: 'partyGlyphFrost', mode: 'flat', x: TOMB.x, y: groundY(TOMB.x, TOMB.z) + 0.05, z: TOMB.z, scale: TOMB.r * 2 / 8, r: 0.26, g: 0.54, b: 0.9, soft: 0.45 }, { spin: 1.0 });
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05;
    const x = BLIZ.x + Math.cos(a) * 2.2;
    const z = BLIZ.z + Math.sin(a) * 1.8;
    addQ({ frame: 'partyIceMist', mode: 'billboard', x, y: groundY(x, z) + 0.5, z, scale: 1.8, r: 0.62, g: 0.76, b: 0.96, soft: 0.85, index: k % 3 }, { bob: k });
  }
}

// ---- timelines
const ease = (u) => 1 - (1 - u) * (1 - u);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
/** @param {number} s seconds since the cast */
function tomb(s) {
  let spread = 0;
  let cracks = 0;
  let fade = 0;
  if (s >= 0) {
    cracks = ease(clamp01(s / 0.5));
    spread = s < 0.5 ? 0.45 * clamp01(s / 0.5) : 0.45 + 0.55 * ease(clamp01((s - 0.5) / 0.2));
    fade = clamp01((s - 3.0) / 0.6);
  }
  frost.set(tombH, { spread, cracks, fade });
  return { spread, cracks, fade };
}
/** @param {number} s */
function blizzard(s) {
  const spread = s < 0 ? 0 : ease(clamp01(s / 3.5));
  const fade = clamp01((s - 4.0) / 0.7);
  frost.set(blizH, { spread, fade, cracks: 0 });
  return { spread, fade };
}
/** The cracks' running tips (GroundFrost.crackTips). */
const tips = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
/** The spell light at the two spells' times. */
function light(sT, sB) {
  if (!lightOn) { spell.intensity = 0; return; }
  // the Tomb's eruption: a cold flash ~0.3 s at 0.5 s
  const e = sT - 0.5;
  const flash = e >= 0 && e < 0.4 ? (e < 0.05 ? e / 0.05 : Math.exp(-(e - 0.05) / 0.09)) : 0;
  if (flash > 0.01) {
    spell.position.set(TOMB.x, groundY(TOMB.x, TOMB.z) + 1.4, TOMB.z);
    spell.distance = 10;
    spell.intensity = 22 * flash;
    return;
  }
  // the anticipation: a small cold light riding the first running crack's tip
  if (sT >= 0 && sT < 0.5 && frost.crackTips(tombH, tips) > 0) {
    spell.position.set(tips[0].x, tips[0].y + 0.5, tips[0].z);
    spell.distance = 4;
    spell.intensity = 3.5;
    return;
  }
  // the Blizzard: a dim flicker while it lasts
  if (sB >= 0 && sB < 4.4) {
    const f = 0.75 + 0.25 * Math.sin(sB * 17.0) * Math.sin(sB * 7.3 + 1.0);
    spell.position.set(BLIZ.x, groundY(BLIZ.x, BLIZ.z) + 2.2, BLIZ.z);
    spell.distance = 9;
    spell.intensity = 4.5 * f * Math.min(1, sB / 0.4) * (1 - clamp01((sB - 4.0) / 0.4));
    return;
  }
  spell.intensity = 0;
}
let frozenAt = params.has('at') ? Number(params.get('at')) : null;
const LOOP = 5.2;

// ---- camera and views
const focus = new THREE.Object3D();
scene.add(focus);
const rig = new CameraRig(camera, { distance: 28, pitch: 34, fov: CAMERA.fov, minDistance: 6, maxDistance: 60, yaw: 0, lookAhead: 0 });
rig.setTarget(focus);
lighting.followTarget(focus);
/** @type {Record<string, { f: [number, number, number], d: number, yaw: number, pitch: number }>} */
const VIEWS = {
  game: { f: [15.4, 1.5, 15], d: 28, yaw: 0, pitch: 34 },
  close: { f: [15.4, 1.3, 14], d: 13, yaw: 0, pitch: 34 },
  blizzard: { f: [30, 1.3, 23], d: 28, yaw: 0, pitch: 34 },
  step: { f: [17, 1.5, 12.5], d: 9, yaw: 25, pitch: 38 },
  soft: { f: [13, 1.4, 29], d: 16, yaw: 0, pitch: 34 },
  overview: { f: [22, 1.5, 19], d: 44, yaw: 0, pitch: 40 },
};
let viewName = 'game';
function setView(name) {
  const v = VIEWS[name] ?? VIEWS.game;
  viewName = Object.hasOwn(VIEWS, name) ? name : 'game';
  focus.position.set(...v.f);
  rig.distanceTarget = v.d;
  rig.setAngles(v.yaw, v.pitch);
  rig.snap();
  return viewName;
}
function setTime(h) { lighting.setTime(h); return h; }

frost.warm();
let warmed = 0;
let simT = 0;
engine.addSystem({
  name: 'ground-frost-sandbox',
  update(dt) {
    if (warmed++ === 2) frost.unwarm();
    simT += dt;
    const s = frozenAt ?? (simT % LOOP) - 0.3;
    tomb(s);
    blizzard(s);
    light(s, s);
    frost.update(dt);
    for (const it of qItems) {
      if (it.spin) it.p.rot = (simT * it.spin) % (Math.PI * 2);
      quads.set(it.h, it.p);
    }
    quads.update();
    for (const sp of sprites) sp.update(dt, camera);
    rig.update(dt, null);
  },
}, 0);
engine.addSystem(lighting, -10);
engine.setRenderFn((dt) => {
  if (rig.focusDistance) postfx.setFocus(rig.focusDistance);
  postfx.render(dt);
});
setView(params.get('view') ?? 'game');
engine.start();

const statsEl = document.getElementById('stats');
setInterval(() => {
  if (statsEl) statsEl.textContent = `view ${viewName}  t ${lighting.timeOfDay.toFixed(1)}  at ${frozenAt ?? 'loop'}\npaint ${frost.paintMs} ms  programs ${renderer.info.programs?.length ?? 0}  calls ${renderer.info.render.calls}`;
}, 300);

/** @type {any} */ (window).__gf = {
  THREE, engine, rig, postfx, lighting, frost, quads, spell,
  setView, setTime,
  /** @param {number|null} s */
  at(s) { frozenAt = s; return s; },
  tomb, blizzard,
  info() { return { paintMs: frost.paintMs, count: frost.count, programs: renderer.info.programs?.length ?? 0, view: viewName, at: frozenAt }; },
  programs() { return (renderer.info.programs ?? []).map((p) => p.name); },
};
