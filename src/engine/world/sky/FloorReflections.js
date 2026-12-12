import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { FULLSCREEN_VERTEX, POST_COMMON_GLSL } from '../../render/shaders/PostCommon.js';
import { globalUniforms } from '../../render/GlobalUniforms.js';
import { GOLD_MARK, SHEEN_ENV_GLSL, SHEEN_ENV_UNIFORMS, SHEEN_MASK } from './Sheen.js';
import { BOUNCE_BLOCK, GOLD_KEY_GLSL, GoldBounce } from './GoldBounce.js';

/**
 * FloorReflections — the sky city's mirror floors: a PostFX scene stage (`PostFX.setSceneStage`,
 * docs/contracts/SKY_CITY.md §13.3; the gilding pass's crease and the gold's warm bounce §14.3) that
 * runs between the scene pass and the depth of field and
 * puts the city, its people, its lamps and its magic into the polished marble, as the painting's
 * terraces show them, and the city into its pools. Two full-screen passes after the scene, and one
 * draw of the level's water in it (the pools' mask).
 *
 * The mask. The floors' sheen (./Sheen.js) writes `1 − reflectivity` into the HDR scene target's
 * alpha — per texel: the polish of the marble, none on the gold seams —, only while this stage
 * holds the sheen's mask uniform on (`beforeScene` … `render`), so no other pass, page or level
 * ever sees an alpha other than 1. The pools' mask (`setWater`: a second draw of the water's surface,
 * colour kept, alpha added, shown only in that scene pass) lifts the water's alpha by
 * `POOL_FLAG` (32), far above anything else: an additive glow or mote adds its alpha² over what it
 * covers (an orb ≈ 1, the frame's most ≈ 1.06 measured), and the gold writes its mark, `GOLD_MARK`
 * (5: the sheen's metal programs and the stone's gold texels off the floors; a glow over it 6.06 at
 * most), so alpha 1 … 9 is "nothing reflects", never a pool — read exactly as alpha 1 by every test
 * here (`frFloorK`, `frPool`, the march's `under`) — and the gold's warm bounce keys on the mark
 * (./GoldBounce.js `bnGold`). The pool's reflectivity is the share of the sky Water.js mixes in (its
 * `reflect` × Fresnel × opacity), computed here from the water's own numbers. So a floor reads `1 − k`,
 * the gold 5, a pool `1 + 32`; a normal transparent layer over any pulls its alpha toward 1 and fades
 * the reflection under it (falls, the actors' contact shadows: over a pool it is gone at 3/4 of its
 * opacity), an additive one over a floor fades it by its alpha² and over a pool leaves it whole
 * (a glow over the water is light in front of the mirror). A pixel the MSAA resolve blends of the gold
 * and a floor reads over 1: it reflects nothing (its floor's sliver of reflection goes with the gold's
 * edge).
 *
 * 1. The march (½ resolution): for each floor pixel the point on the floor under the pixel's centre
 *    (the resolved depth, on the level plane through it), the view ray mirrored about world up (the
 *    floors are level: no normal buffer), one ray per floor texel where a texel is at least
 *    `farTexel` px on screen (1/16 u: the ray leaves the texel's centre, so the reflection is one
 *    value per texel and stays put in the world as the camera moves — pixel art); on the far floor,
 *    where a texel is smaller (its smaller side: at the play camera and the vistas nearly every
 *    floor), from the pixel's own point (a texel there is less than a ½-res pixel high: a ray per
 *    texel would leave texels without one, comb the mirrored edges row by row and step a texel at a
 *    time as the camera moves). Up to where it leaves the screen or `maxDistance`, on as many steps
 *    as the ray is long on screen (the longest `farStep` ½-res px, at most `steps`), even in the
 *    square of its way across (fine at the contact, where a villager's reflection is, coarse far
 *    out) and the same fractions for every ray — no jitter, so neighbouring texels find the same
 *    things —, against the resolved depth. Where the ray passes behind what the screen shows it is
 *    bisected to the crossing, a hit if the ray is just behind that surface there (within
 *    `thickness`, or as thick as the step: a ray passing behind a thin thing ends on its outline,
 *    far behind it, and goes on — and hits the next surface it is just behind: the wall behind a
 *    villager). A surface at or under the ray's start is no hit — the floor seen again (the
 *    resolved depth is one MSAA sample's, off the plane at grazing angles) or what lies on it —, nor
 *    one facing up within 0.3 u over it (a rune circle's lift, a step's top: the floor beside a flat
 *    thing would mirror only its edge, a thin bright outline round every glyph). A hit takes the
 *    scene's colour there averaged over what the texel sees of it (four bilinear taps as far apart
 *    as the texel is large on screen — at least this ½-res pixel's 2 px —, × `footprint`, or as the
 *    ray's blur, `soft`), fading toward the screen's edges and the march's end. Out: the hit's
 *    colour and its weight (alpha −1: no floor here).
 * 2. The composite (full resolution, into a target of its own that the DOF and the bloom read
 *    instead of the scene's). On the far floor each pixel reads the march smoothly at its own
 *    place (bilinear over the floor's ½-res pixels): the reflection glides as the camera moves. A
 *    larger texel reads the reflection of its own texel (where the texel's centre is on screen) and
 *    those of its four neighbours, a texel along the ray's way across the floor and across it (at
 *    least a ½-res pixel): a hit none of them shares is dropped as noise, a miss between two hits
 *    — across, or along the ray within two texels each way — is filled with them, and a tent over
 *    the five (`along`, `across`: the neighbours' weights) fades a hit's edge over a texel. It puts
 *    the reflection in the sheen environment's place, `colour + k · w · strength · (hit − env(R))`,
 *    k = 1 − alpha — the sheen added `k · env(R)`, the very environment its shared GLSL gives
 *    (./Sheen.js `shFloorEnv`), so a miss (w 0) leaves the floor as the sheen made it: a miss and a
 *    hit-less sheen look alike. A pool puts it in the place of the sky it mixed in (the fog colour),
 *    `colour + k · w · poolStrength · (hit − sky)`. Under the steep play camera (its pitch past
 *    `steepFrom`), where Fresnel leaves a floor little reflectivity, the darker reflections take
 *    `steep` × that, as far as the reflection `steepWidth` (2) texels along the ray and across it,
 *    both ways, is darker too (on the far floor read through the march target's own bilinear filter:
 *    one fetch each, SKY-36) — a cypress's, a doorway's, a robe's
 *    mirror image at least five texels wide; not a pole's line or a small figure's edge, which would
 *    flicker as the camera moves. The floor's own fog (FogExp2 from the game's fog start) dims it as
 *    it dimmed the sheen; a darker reflection takes at most `darken` of the floor's light, the
 *    change scaled back as a whole (a blue robe's reflection stays blue).
 * 3. The crease (in the composite, full resolution; `crease`): the carved marble's dark junction
 *    lines, the painting's crisp crevices. 1/z is linear in screen space on a plane, so its second
 *    difference taken on the outer taps (±r and ±2r px along x, y and both diagonals: 16 reads of the
 *    resolved depth) is 0 on a plane and on a step (a decal's, a rune stroke's: the same slope either
 *    side) and positive in a concave junction: the change of slope × z², over `to` × r × a pixel's
 *    world size, darkens the colour by up to `strength` (smoothstep). Not on the floors (alpha < 1:
 *    their decals, the rune) or the pools, nor on a surface facing up (`upFacing`, the normal from the
 *    depth: the rune circles' discs, steps and cornice tops — their glyphs' and steps' edges
 *    flickered); a direction whose taps leave the frame counts for nothing, one whose taps jump more
 *    than half of `jump` (u: a silhouette) fades out by `jump`, and a direction that reads a convex
 *    arris sharper than `coherence` drops the crease (foliage, thin posts: depth noise, not a
 *    junction); faded out where a pixel covers `far` u (far, sub-pixel detail would flicker) and with
 *    the floor's fog; only inside the city's box (`setCity`: never on the cloud sea, its banks or the
 *    distant islands).
 * 4. The gold's bounce (./GoldBounce.js; `bounce`): the gold keyed from its mark in the scene's alpha
 *    at ½ resolution, blurred; the composite warms a pixel that is not gold itself (by its own mark's
 *    share: one half gold or more, the gold's MSAA edge, none; a quarter half) by mix(1, `tint`,
 *    `strength` × clamp(`gain` × the blurred key)), with the floor's fog, inside the city's box, not on
 *    a floor, a pool or a surface facing up — the painting's cream glow on the marble beside the gold.
 *    By day only: × the sun's brightness and whiteness and (1 − the night).
 *
 * Programs: five — the march and the composite, the bounce's key and blur, compiled by `warmup`
 * (PostFX.warmup while the stage is set), and the pools' mask, compiled with the scene (Game's
 * warm-up). Targets: one ½-res RGBA16F (linear filtering: texelFetch reads it exactly), one full-res
 * RGBA16F (≈ 14 MB at 1600 × 900) and the bounce's two ½-res R8 (≈ 0.7 MB), made at their first use
 * and freed by `release()` when the game leaves a sky level. Deterministic (no random number
 * anywhere) and spatial only (nothing is carried from one frame to the next). The scene target's
 * alpha (the floors' mask) is read, never written; the stage's output alpha is 1. Every look number
 * is in `settings`, read every frame; `strip` (a measurement hook) compiles the composite without
 * the crease's or the bounce's code for a cost A/B.
 *
 * @import { PostFX } from '../../render/PostFX.js'
 */

/**
 * The stage's look (`FloorReflections#settings`, read every frame).
 * - steps: the most march steps per floor texel (at most 48); bisections are 5
 * - farStep: the longest step (½-res px): a ray takes as many steps as its length on screen asks
 *   (8 at least, `steps` at most); 0: always `steps`
 * - maxDistance: the longest reflected ray (u); a ray ends sooner where it leaves the screen
 * - thickness: the thinnest a surface is taken to be (u); thicknessStep: × the step's length (a
 *   surface is at least as thick as the step that found it)
 * - edgeFade: hits within this share of the screen's edges fade to the sheen; endFade: hits beyond
 *   this share of `maxDistance` likewise
 * - strength: the reflected image's weight over the sheen's environment (1: the floor's own
 *   reflectivity; more: the mirror the painting's terraces show — a dark robe's reflection takes a
 *   third of the floor's light there)
 * - steep: the darker reflections' strength × under the steep play camera (1: as at the vistas),
 *   eased in as the camera's pitch goes from `steepFrom` to `steepTo` (degrees down; the vistas and
 *   the title look down 8–10°, the play camera 32°), where the reflection `steepWidth` texels along
 *   the ray and across it, both ways, is darker too (2: a mirror image five texels wide)
 * - darken: the most a reflection darker than the environment takes of the floor's light (0 … 1)
 * - snap: one reflection per floor texel (1/16 u) where a texel is at least `farTexel` px on screen
 *   (its smaller side; smaller: the far floor, read smoothly per pixel); false: per pixel everywhere
 * - along, across: the tent over a snapped texel's reflection — its neighbours' weights a texel along
 *   the ray's way across the floor and across it (the texel's own 1; 0: none)
 * - debug: 0 off; 1 the reflections alone (a miss shows the frame dimmed); 2 false colour (red the
 *   reflectivity, green the hits' weight); 3 the mask (the reflective pixels magenta, the rest black);
 *   4 false colour (red the far floor, green the steep boost's weight); 5 the crease (the colour's
 *   factor, grey: white none); 6 the bounce (red the pixel's own gold — its mark's share — in the
 *   city's box, green the blurred key, blue the bounce's weight)
 * - crease: the carved junction lines — strength (the most a colour darkens), r (the taps' distance,
 *   full-res px: ±r and ±2r), to (the change of slope for the full crease, × r × a pixel's world size),
 *   jump (u: a depth step from half of it to it is a silhouette, its direction fading out), far ([from,
 *   to]: a pixel's world size in u over which the crease fades out), coherence (a direction measuring a
 *   convex arris sharper than this drops the crease: depth noise)
 * - upFacing: a surface whose normal (from the depth, 2 px apart) has |y| over this share of its length
 *   faces up: neither the crease nor the bounce (its decals' and steps' edges flicker)
 * - bounce: the gold's warm bounce — strength (the most a pixel takes of the tint), tint (linear RGB
 *   factor at full strength), gain (× the blurred key: the gold's mark, ./GoldBounce.js), sigma (the
 *   blur's σ, full-res px); the sun it needs: sun ([from, to]: the sun's brightness, its largest linear
 *   channel, over which the bounce fades in), white ([from, to]: its blue over its red — 1 a white sun,
 *   ≈ 0.25 at golden hour and dawn — over which it fades in); × (1 − the night)
 * - footprint: the hit's colour averaged over this share of the texel's own size on screen (at least
 *   the march's 2 px; the reflected image held steady as the camera moves); soft: at least this many
 *   px per u of the reflected ray (sharp at the contact); softMax: that blur's most (px)
 * - poolStrength: the pools' reflected image over the sky Water.js mixes in (1: the water's own
 *   reflectivity, `reflect` × its Fresnel × its opacity; 0: the water keeps its own sky)
 */
export const REFLECT_DEFAULTS = Object.freeze({
  steps: 48,
  farStep: 16,
  maxDistance: 72,
  thickness: 0.45,
  thicknessStep: 1.6,
  edgeFade: 0.06,
  endFade: 0.7,
  strength: 2,
  steep: 2.5,
  steepFrom: 14,
  steepTo: 26,
  darken: 0.4,
  snap: true,
  debug: 0,
  footprint: 1,
  soft: 0.12,
  softMax: 2.5,
  poolStrength: 1,
  along: 0.5,
  across: 0.5,
  farTexel: 3,
  steepWidth: 2,
  crease: Object.freeze({ strength: 0.2, r: 2, to: 1.5, jump: 0.4, far: Object.freeze([0.05, 0.1]), coherence: 0.5 }),
  upFacing: 0.7,
  bounce: Object.freeze({
    strength: 0.9, tint: Object.freeze([1.0, 0.78, 0.68]), gain: 5, sigma: 0.75,
    sun: Object.freeze([0.35, 0.75]), white: Object.freeze([0.55, 0.85]),
  }),
});

/** A fresh, writable copy of the look (`settings`): the crease's and the bounce's own objects too. */
function freshSettings() {
  const D = REFLECT_DEFAULTS;
  return {
    ...D,
    crease: { ...D.crease, far: [...D.crease.far] },
    bounce: { ...D.bounce, tint: [...D.bounce.tint], sun: [...D.bounce.sun], white: [...D.bounce.white] },
  };
}

/** Degrees per radian. */
const RAD = 180 / Math.PI;

/** GLSL's smoothstep. @param {number} a @param {number} b @param {number} x */
function smooth(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / Math.max(1e-6, b - a)));
  return t * t * (3 - 2 * t);
}

/** The most march steps the shader runs (the loop's constant bound). */
const MAX_STEPS = 48;

/**
 * What the pools' mask adds to the water's alpha (≈ 1): a pool reads 1 + 32. Anything else over 1 is an
 * additive effect's alpha² (an orb ≈ 1, a mote less; at most ≈ 1.06 measured over the frame) or the gold's
 * mark (`GOLD_MARK`, + a glow's alpha²), never near.
 */
const POOL_FLAG = 32;
/** A pixel is a pool from alpha 1 + 8 (a normal transparent layer over a pool fades it out toward this). */
const POOL_FROM = 8;

const COMMON = /* glsl */ `
${POST_COMMON_GLSL}
uniform highp sampler2D tColor;
uniform highp sampler2D tDepth;
uniform mat4 uViewProj;
uniform mat4 uInvViewProj;
uniform vec3 uCamPos;
uniform vec2 uRes;
uniform vec2 uClip;
varying vec2 vUv;

// the view depth (positive, in u) of a depth-buffer value
float frLinZ(float d) {
  float z = d * 2.0 - 1.0;
  return 2.0 * uClip.x * uClip.y / (uClip.y + uClip.x - z * (uClip.y - uClip.x));
}
// the world point of a screen position and depth-buffer value
vec3 frWorld(vec2 uv, float d) {
  vec4 w = uInvViewProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  return w.xyz / w.w;
}
ivec2 frPixel(vec2 uv) {
  return clamp(ivec2(uv * uRes), ivec2(0), ivec2(uRes) - 1);
}
// a floor's reflectivity, from the alpha it wrote (1 − k; 0 at 1 and over it: nothing, a glow, the gold's mark)
float frFloorK(float a) {
  return clamp(1.0 - a, 0.0, 1.0);
}
// how much of a pool a pixel is (the pools' mask lifts the water's alpha by ${POOL_FLAG}; 0: none — a
// glow's alpha, the gold's mark (${GOLD_MARK.toFixed(0)}) and a glow over it never reach ${1 + POOL_FROM}; less than
// 1: a transparent layer over the pool, or its edge)
float frPool(float a) {
  return clamp((a - ${(1 + POOL_FROM).toFixed(1)}) / ${(POOL_FLAG - POOL_FROM).toFixed(1)}, 0.0, 1.0);
}
`;

const MARCH_FRAGMENT = /* glsl */ `
${COMMON}
uniform vec4 uMarch;   // steps (most), max distance (u), thickness (u), thickness per step length
uniform vec4 uFade;    // edge fade (share of the screen), end fade (share of the max distance), snap, the far step (½-res px; 0: always uMarch.x steps)
uniform vec4 uSoft;    // the hit's footprint: px per u of the ray, its most (px), × the texel's own size on screen; w the far floor's texel size (px)

// the largest t (≤ tMax) at which o + R·t is still inside the screen's four sides: clip space is
// linear along the ray, so each side is one inequality a + b·t ≤ 0 (a ≤ 0 at the start)
float frExit(vec4 c0, vec4 cd, float tMax) {
  float t = tMax;
  float b = cd.x - cd.w;
  if (b > 1e-6) t = min(t, (c0.w - c0.x) / b);
  b = -cd.x - cd.w;
  if (b > 1e-6) t = min(t, (c0.w + c0.x) / b);
  b = cd.y - cd.w;
  if (b > 1e-6) t = min(t, (c0.w - c0.y) / b);
  b = -cd.y - cd.w;
  if (b > 1e-6) t = min(t, (c0.w + c0.y) / b);
  return max(t, 0.0);
}

void main() {
  ivec2 hp = ivec2(gl_FragCoord.xy);
  ivec2 fp = min(hp * 2, ivec2(uRes) - 1);
  float a0 = texelFetch(tColor, fp, 0).a;
  float k = max(frFloorK(a0), frPool(a0));
  float d = texelFetch(tDepth, fp, 0).x;
  if (k < 0.004 || d >= 1.0) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, -1.0);
    return;
  }
  vec3 P = frWorld((vec2(fp) + 0.5) / uRes, d);
  // the floor under this ½-res pixel's centre (on the level plane through P): its texel is the one
  // whose centre the composite finds in this pixel
  vec2 uc = vec2(hp * 2 + 1) / uRes;
  vec3 n0 = frWorld(uc, 0.0);
  vec3 dv = frWorld(uc, 1.0) - n0;
  if (abs(dv.y) > 1e-4) {
    float s = (P.y - n0.y) / dv.y;
    if (s > 0.0 && s < 1.0) P.xz = n0.xz + dv.xz * s;
  }
  // one ray per floor texel (1/16 u), from its centre: the reflection holds still in the world — where
  // the texel is at least uSoft.w px on screen (its smaller side). A smaller one's ray leaves this
  // pixel's own point (the far floor, which the composite reads smoothly: a texel there is less than a
  // ½-res pixel high, so a ray per texel would leave texels without one and step as the camera moves)
  vec2 cell = floor(P.xz * 16.0);
  vec3 o = P;
  if (uFade.z > 0.5) {
    vec4 p0 = uViewProj * vec4(P, 1.0);
    vec4 p1 = uViewProj * vec4(P + vec3(0.0625, 0.0, 0.0), 1.0);
    vec4 p2 = uViewProj * vec4(P + vec3(0.0, 0.0, 0.0625), 1.0);
    vec2 q = p0.xy / p0.w;
    vec2 ts = max(abs(p1.xy / p1.w - q), abs(p2.xy / p2.w - q)) * uRes * 0.5;
    if (min(ts.x, ts.y) >= uSoft.w) o = vec3((cell.x + 0.5) / 16.0, P.y, (cell.y + 0.5) / 16.0);
  }
  vec3 V = normalize(o - uCamPos);
  vec3 R = vec3(V.x, -V.y, V.z);
  o.y += 0.02;
  vec4 c0 = uViewProj * vec4(o, 1.0);
  vec4 cd = uViewProj * vec4(R, 0.0);
  float tEnd = frExit(c0, cd, uMarch.y);
  float wEnd = c0.w + cd.w * tEnd;
  // the texel's size on screen (full-res px): its reflection is the average over as much of the hit
  vec4 cx = uViewProj * vec4(o + vec3(0.0625, 0.0, 0.0), 1.0);
  vec4 cz = uViewProj * vec4(o + vec3(0.0, 0.0, 0.0625), 1.0);
  vec2 q0 = c0.xy / c0.w;
  vec2 tpx = max(abs(cx.xy / cx.w - q0), abs(cz.xy / cz.w - q0)) * uRes * 0.5;
  // as many steps as the ray is long on screen: the last (the longest) about uFade.w ½-res px
  vec4 c1 = c0 + cd * tEnd;
  float len = length((c1.xy / c1.w - c0.xy / c0.w) * uRes) * 0.25;
  int steps = uFade.w > 0.0 ? int(clamp(ceil(2.0 * len / uFade.w), 8.0, uMarch.x)) : int(uMarch.x);
  float prevT = 0.0;
  bool front = true;
  float hitT = -1.0;
  vec2 hitUv = vec2(0.0);
  for (int i = 0; i < ${MAX_STEPS}; i++) {
    if (i >= steps) break;
    // the steps are even in the square of the way across the screen (fine at the contact, where a
    // villager's reflection is, coarse far out): f, that share, as the ray's own t (perspective);
    // the same for every ray, so neighbouring texels find the same things (no jitter: no speckle)
    float f = (float(i) + 0.5) / float(steps);
    f *= f;
    float t = f * tEnd * c0.w / ((1.0 - f) * wEnd + f * c0.w) + 0.03;
    vec4 cq = c0 + cd * t;
    if (cq.w <= uClip.x) break;
    vec2 suv = cq.xy / cq.w * 0.5 + 0.5;
    ivec2 sp = frPixel(suv);
    float sd = texelFetch(tDepth, sp, 0).x;
    float sz = frLinZ(sd);
    float thick = max(uMarch.z, uMarch.w * (t - prevT));
    if (sd < 1.0 && cq.w - sz > 0.02) {
      // behind what the screen shows here. A surface at or under the ray's start is the floor seen
      // again (the resolved depth is one MSAA sample's, off the plane at grazing angles) or what lies
      // on it (the rune's lines): a rising ray never meets it
      vec3 S = frWorld(suv, sd);
      bool under = S.y < o.y + 0.04 || (texelFetch(tColor, sp, 0).a < 0.999 && abs(S.y - o.y) < 0.3);
      if (!under && S.y < o.y + 0.3) {
        // nor a flat thing lying on the floor (a rune circle's lift, a slab, a step's top): it faces up,
        // so the floor beside it would mirror only its edge — a thin bright outline round every glyph
        vec3 S0 = frWorld((vec2(sp) + 0.5) / uRes, sd);
        vec3 Sx = frWorld((vec2(sp) + vec2(1.5, 0.5)) / uRes, texelFetch(tDepth, frPixel((vec2(sp) + vec2(1.5, 0.5)) / uRes), 0).x);
        vec3 Sy = frWorld((vec2(sp) + vec2(0.5, 1.5)) / uRes, texelFetch(tDepth, frPixel((vec2(sp) + vec2(0.5, 1.5)) / uRes), 0).x);
        vec3 nrm = cross(Sx - S0, Sy - S0);
        under = abs(nrm.y) > 0.9 * length(nrm);
      }
      if (!under) {
        if (front) {
          // the ray crossed a surface since the last step: bisect to it; it is the surface's if the
          // ray is just behind it there (a ray passing behind a thin thing ends on its outline, far
          // behind it: no hit, the ray goes on)
          float a = prevT;
          float b = t;
          for (int r = 0; r < 5; r++) {
            float m = 0.5 * (a + b);
            vec4 cm = c0 + cd * m;
            float mz = frLinZ(texelFetch(tDepth, frPixel(cm.xy / cm.w * 0.5 + 0.5), 0).x);
            if (cm.w - mz > 0.02) b = m;
            else a = m;
          }
          vec4 cb = c0 + cd * b;
          vec2 bu = cb.xy / cb.w * 0.5 + 0.5;
          if (cb.w - frLinZ(texelFetch(tDepth, frPixel(bu), 0).x) < thick) {
            hitUv = bu;
            hitT = b;
            break;
          }
        } else if (cq.w - sz < thick) {
          // behind a thin thing at the last step and now just behind another surface: the ray met
          // that one since (the wall behind a villager it passed)
          hitUv = suv;
          hitT = t;
          break;
        }
        front = false;
      }
    } else front = true;
    prevT = t;
  }
  vec3 hit = vec3(0.0);
  float w = 0.0;
  if (hitT >= 0.0) {
    // the hit's colour, averaged over what the texel sees of it: four bilinear taps round the hit,
    // as far apart as the texel is large on screen — at least this ½-res pixel's 2 px, on the far
    // floor — (× uSoft.z) or as the ray's own blur (uSoft.x px per u of the ray, at most uSoft.y):
    // the floor texel stays one crisp block, and its colour no longer flickers between the reflected
    // image's pixels as the camera moves
    vec2 fr = max(max(tpx, vec2(2.0)) * uSoft.z, vec2(min(hitT * uSoft.x, uSoft.y))) * 0.5 / uRes;
    hit = pfxSafe(texture2D(tColor, hitUv + vec2(-fr.x, -fr.y)).rgb)
      + pfxSafe(texture2D(tColor, hitUv + vec2(fr.x, -fr.y)).rgb)
      + pfxSafe(texture2D(tColor, hitUv + vec2(-fr.x, fr.y)).rgb)
      + pfxSafe(texture2D(tColor, hitUv + vec2(fr.x, fr.y)).rgb);
    hit = min(hit * 0.25, vec3(4.0));
    vec2 e = min(hitUv, 1.0 - hitUv);
    w = smoothstep(0.0, uFade.x, min(e.x, e.y)) * (1.0 - smoothstep(uFade.y * uMarch.y, uMarch.y, hitT));
  }
  gl_FragColor = vec4(hit, w);
}
`;

/** The city's box (GLSL, the composite's): `uCity` x0, x1, z0, z1 and `uCityY` yMin, its fade (u). */
const CITY_BOX_GLSL = /* glsl */ `
uniform vec4 uCity;
uniform vec2 uCityY;
// 1 inside the city's box, fading out over 2 u past its sides and uCityY.y under its floor
float frCity(vec3 w) {
  vec2 lo = smoothstep(uCity.xz - 2.0, uCity.xz, w.xz);
  vec2 hi = 1.0 - smoothstep(uCity.yw, uCity.yw + 2.0, w.xz);
  return lo.x * lo.y * hi.x * hi.y * smoothstep(uCityY.x - uCityY.y, uCityY.x, w.y);
}
`;

const COMPOSITE_FRAGMENT = /* glsl */ `
${COMMON}
${SHEEN_ENV_GLSL}
${CITY_BOX_GLSL}
#if FR_BOUNCE
${GOLD_KEY_GLSL}
uniform sampler2D tBounce;
uniform vec2 uBnSize;   // the bounce key's size
uniform vec2 uBounce;   // strength, gain (× the blurred key)
uniform vec3 uBnTint;   // the warm factor at full strength
#endif
#if FR_CREASE
uniform vec4 uCrease;    // strength, r (full-res px), the change of slope for the full crease (× r × a pixel's world size), the silhouette jump (u)
uniform vec3 uCreaseFar; // a pixel's world size (u) where the crease starts to fade, and where it is gone; the coherence
uniform float uP00;      // the projection's x scale: a pixel's world size at a depth
// the crease at a pixel of view depth z (0 … 1): 1/z is linear in screen space on a plane, so its second
// difference across the pixel, taken on the OUTER taps (±r … ±2r: each on its own face), is 0 on a plane and
// on a step (a decal, the rune's strokes: the same slope either side), > 0 in a concave junction (a ∨ in
// depth), < 0 on a convex arris. A direction whose taps leave the frame counts for nothing, one whose taps
// jump over half the silhouette's step fades out by it, and one reading a convex arris sharper than the
// coherence drops the crease (depth noise: foliage, thin posts). (No early return: HLSL's X4000.)
float frCrease(ivec2 fp, float z) {
  int r = int(uCrease.y);
  ivec2 lim = ivec2(uRes) - 1;
  float pxu = 2.0 * z / (uP00 * uRes.x);
  float nrm = max(uCrease.z * pxu * float(r), 1e-4);
  float cs = 0.0, cn = 0.0, qmin = 1e9;
  for (int t = 0; t < 4; t++) {
    ivec2 o = t == 0 ? ivec2(r, 0) : t == 1 ? ivec2(0, r) : t == 2 ? ivec2(r, r) : ivec2(r, -r);
    ivec2 a2 = fp - 2 * o, b2 = fp + 2 * o;
    float inside = all(greaterThanEqual(min(a2, b2), ivec2(0))) && all(lessThanEqual(max(a2, b2), lim)) ? 1.0 : 0.0;
    float zl = frLinZ(texelFetch(tDepth, clamp(fp - o, ivec2(0), lim), 0).x), zl2 = frLinZ(texelFetch(tDepth, clamp(a2, ivec2(0), lim), 0).x);
    float zr = frLinZ(texelFetch(tDepth, clamp(fp + o, ivec2(0), lim), 0).x), zr2 = frLinZ(texelFetch(tDepth, clamp(b2, ivec2(0), lim), 0).x);
    float dmax = max(max(abs(zl - z), abs(zr - z)), max(abs(zl2 - z), abs(zr2 - z)));
    float wt = inside * (1.0 - smoothstep(0.5 * uCrease.w, uCrease.w, dmax));
    float qi = ((1.0 / zr2 - 1.0 / zr) - (1.0 / zl - 1.0 / zl2)) * z * z / nrm;
    cs += qi * wt;
    cn += wt;
    qmin = wt > 0.0 ? min(qmin, qi) : qmin;
  }
  float keep = (cn > 0.05 ? 1.0 : 0.0) * (qmin < -uCreaseFar.z ? 0.0 : 1.0);
  return keep * min(1.0, cn) * smoothstep(0.0, 1.0, cs / max(cn, 1e-4)) * (1.0 - smoothstep(uCreaseFar.x, uCreaseFar.y, pxu));
}
#endif
uniform sampler2D tRefl;
uniform vec2 uHalf;   // the march's size
uniform vec4 uMix;    // strength, darken, snap, debug
uniform float uSteep; // the darker reflections' strength × (the steep play camera's; 1 at the vistas)
uniform vec3 uFogColor; // the pools' own sky (Water.js reflects the fog colour)
uniform float uPools;   // the pools' strength (1: the water's own reflectivity)
uniform vec2 uPoolK;    // the water's reflect and its (deep) opacity: its sky share, as Water.js mixes it in
uniform float uFogDensity;
uniform vec2 uFogStart;
uniform vec4 uFilt;     // the filter's weights a texel along the ray and across it (the texel's own 1), the far floor's texel size (px), the steep boost's width test (texels)
uniform float uUpFacing; // a normal's |y| over this share of its length faces up: neither the crease nor the bounce

// where a world point falls in the march's target (½-res px)
vec2 frHalf(vec3 w) {
  vec4 cc = uViewProj * vec4(w, 1.0);
  return (cc.xy / cc.w * 0.5 + 0.5) * uHalf;
}
vec4 frRefl(vec2 h) {
  return texelFetch(tRefl, clamp(ivec2(floor(h)), ivec2(0), ivec2(uHalf) - 1), 0);
}
// a march result: a hit (1 / 0); a floor's at all (1; 0: no floor there, alpha −1); weighted (w · hit, w)
float frHit(vec4 r) { return r.a > 1e-4 ? 1.0 : 0.0; }
float frIsFloor(vec4 r) { return r.a >= 0.0 ? 1.0 : 0.0; }
vec4 frPre(vec4 r) { return vec4(r.rgb, 1.0) * max(r.a, 0.0); }
// the march read smoothly at a ½-res position: bilinear over the floor's ½-res pixels around it (alpha
// −1: no floor there)
vec4 frSmooth(vec2 h) {
  vec2 hq = h - 0.5;
  vec2 hf = fract(hq);
  ivec2 hi = ivec2(floor(hq));
  ivec2 hm = ivec2(uHalf) - 1;
  vec4 q00 = texelFetch(tRefl, clamp(hi, ivec2(0), hm), 0);
  vec4 q10 = texelFetch(tRefl, clamp(hi + ivec2(1, 0), ivec2(0), hm), 0);
  vec4 q01 = texelFetch(tRefl, clamp(hi + ivec2(0, 1), ivec2(0), hm), 0);
  vec4 q11 = texelFetch(tRefl, clamp(hi + ivec2(1, 1), ivec2(0), hm), 0);
  vec4 wq = vec4((1.0 - hf.x) * (1.0 - hf.y), hf.x * (1.0 - hf.y), (1.0 - hf.x) * hf.y, hf.x * hf.y)
    * vec4(frIsFloor(q00), frIsFloor(q10), frIsFloor(q01), frIsFloor(q11));
  float ws = dot(wq, vec4(1.0));
  if (ws < 1e-4) return vec4(0.0, 0.0, 0.0, -1.0);
  vec4 acc = wq.x * frPre(q00) + wq.y * frPre(q10) + wq.z * frPre(q01) + wq.w * frPre(q11);
  return acc.w > 1e-5 ? vec4(acc.rgb / acc.w, acc.w / ws) : vec4(0.0);
}
// the march read through its target's own bilinear filter at a ½-res position: one fetch where frSmooth takes four
// (the steep boost's width test on the far floor, KNOWN_ISSUES SKY-36). A miss reads dark there and a non-floor
// pixel's −1 pulls the weight down: the test only ever weighs the boost less
vec4 frLin(vec2 h) {
  return texture2D(tRefl, h / uHalf);
}

void main() {
  ivec2 fp = ivec2(gl_FragCoord.xy);
  vec4 c = texelFetch(tColor, fp, 0);
  vec3 col = pfxSafe(c.rgb);
  float k = frFloorK(c.a);
  float pw = frPool(c.a);
  bool pool = pw > 0.0;
  float d = texelFetch(tDepth, fp, 0).x;
  if (k > 0.004 || pool) {
    ivec2 hsz = ivec2(uHalf);
    vec3 P = frWorld((vec2(fp) + 0.5) / uRes, d);
    if (pool) {
      // a pool's reflectivity: the sky share Water.js mixes in (reflect × its Fresnel, at most 0.6, ×
      // its opacity) at the water's surface (it writes depth), × how much of a pool the pixel is
      float x = 1.0 - clamp(normalize(uCamPos - P).y, 0.0, 1.0);
      k = clamp(uPoolK.x * (0.35 + 1.2 * x * x * x), 0.0, 0.6) * uPoolK.y * pw;
    }
    vec4 r = texelFetch(tRefl, min(fp / 2, hsz - 1), 0);
    // (the neighbours a texel along the ray and across it, and where they are read from)
    vec4 a1 = vec4(0.0, 0.0, 0.0, -1.0), b1 = a1, cl = a1, cr = a1;
    vec2 hc = vec2(0.0), da = vec2(0.0), dc = vec2(0.0);
    bool nb = false;
    bool far = false;
    if (uMix.z > 0.5) {
      // this pixel's floor texel: its reflection is read where the texel's centre is on screen
      vec3 T = vec3((floor(P.x * 16.0) + 0.5) / 16.0, P.y, (floor(P.z * 16.0) + 0.5) / 16.0);
      vec2 h0 = frHalf(T);
      vec4 rt = frRefl(h0);
      if (rt.a >= 0.0) {
        r = rt;
        nb = true;
        // a texel along the ray's way across the floor (the view's, mirrored) and across it, on
        // screen (½-res px); the texel's smaller side decides the far floor (no texel snap there: the
        // march's rays leave the pixels' own points)
        vec2 dv = (T - uCamPos).xz;
        dv /= max(length(dv), 1e-4);
        da = frHalf(T + vec3(dv.x, 0.0, dv.y) * 0.0625) - h0;
        dc = frHalf(T + vec3(-dv.y, 0.0, dv.x) * 0.0625) - h0;
        far = 2.0 * min(length(da), length(dc)) < uFilt.z;
        // (a neighbour at least a ½-res px away: another ray)
        da *= max(1.0, 1.0 / max(length(da), 1e-3));
        dc *= max(1.0, 1.0 / max(length(dc), 1e-3));
        if (far) {
          // the far floor: the march read smoothly at this pixel, so its reflection glides as the
          // camera moves instead of stepping a texel at a time
          hc = (vec2(fp) + 0.5) * 0.5;
          r = frSmooth(hc);
          T = P;
        } else {
          hc = h0;
          a1 = frRefl(h0 - da);
          b1 = frRefl(h0 + da);
          cl = frRefl(h0 - dc);
          cr = frRefl(h0 + dc);
          // the coherence filter: a hit none of the four neighbours shares is noise (dropped); a miss
          // between two hits — across, or along the ray within two texels each way (a gap of two) —
          // a hole (filled with them)
          float hA = frHit(a1), hB = frHit(b1), hL = frHit(cl), hR = frHit(cr);
          if (r.a > 1e-4) {
            if (hA + hB + hL + hR < 0.5 && frIsFloor(a1) + frIsFloor(b1) + frIsFloor(cl) + frIsFloor(cr) > 0.5) r = vec4(0.0);
          } else {
            vec4 fill = vec4(0.0);
            float nf = 0.0;
            if (hL * hR > 0.5) { fill += cl + cr; nf += 2.0; }
            vec4 s1 = a1, s2 = b1;
            if (hA < 0.5) s1 = frRefl(h0 - 2.0 * da);
            if (hB < 0.5) s2 = frRefl(h0 + 2.0 * da);
            if (frHit(s1) * frHit(s2) > 0.5) { fill += s1 + s2; nf += 2.0; }
            if (nf > 0.5) r = fill / nf;
          }
          // then a tent over the texel and its four neighbours, along the ray and across it (their
          // weighted hits: a hit's edge fades over a texel, so the comb of rows a mirrored edge leaves,
          // and a thin bright hit stepping a texel at a time as the camera moves, are halved)
          vec4 acc = frPre(r);
          float ws = 1.0;
          float f = uFilt.x * frIsFloor(a1); acc += f * frPre(a1); ws += f;
          f = uFilt.x * frIsFloor(b1); acc += f * frPre(b1); ws += f;
          f = uFilt.y * frIsFloor(cl); acc += f * frPre(cl); ws += f;
          f = uFilt.y * frIsFloor(cr); acc += f * frPre(cr); ws += f;
          r = acc.w > 1e-5 ? vec4(acc.rgb / acc.w, acc.w / ws) : vec4(0.0);
        }
      }
      P = T;
    }
    float wbs = 0.0;
    if (r.a > 0.0) {
      vec3 V = normalize(P - uCamPos);
      // (the floor's own fog, FogExp2 from the fog's start — three's, the game's start: the sheen's
      // environment was fogged with the floor)
      float fz = uFogDensity * max(0.0, frLinZ(d) - uFogStart.x);
      // (a floor's environment is the sheen's; a pool's, the sky Water.js mixes into it)
      vec3 env = pool ? uFogColor : shFloorEnv(vec3(V.x, -V.y, V.z));
      vec3 dr = r.rgb - env;
      // (the darker reflections — robes, cypresses, doorways, shaded façades — the stronger under the
      // steep play camera, where Fresnel leaves the floor little reflectivity: uSteep; only as far as
      // the reflection uFilt.w texels along the ray and across it, both ways, is dark too — a mirror
      // image five texels wide —, so a thin line's or a small figure's edge is not strengthened into a
      // flicker as the camera moves)
      float lr = dot(dr, vec3(0.2126, 0.7152, 0.0722));
      float sb = 1.0;
      if (lr < 0.0 && uSteep > 1.0) {
        float wb = 1.0;
        if (nb) {
          vec2 sa = da * uFilt.w, sc = dc * uFilt.w;
          a1 = far ? frLin(hc - sa) : frRefl(hc - sa);
          b1 = far ? frLin(hc + sa) : frRefl(hc + sa);
          cl = far ? frLin(hc - sc) : frRefl(hc - sc);
          cr = far ? frLin(hc + sc) : frRefl(hc + sc);
          vec3 Y = vec3(0.2126, 0.7152, 0.0722);
          vec4 nd = vec4(dot(a1.rgb - env, Y), dot(b1.rgb - env, Y), dot(cl.rgb - env, Y), dot(cr.rgb - env, Y));
          nd = clamp(-nd * 4.0, 0.0, 1.0) * clamp(vec4(a1.a, b1.a, cl.a, cr.a), 0.0, 1.0);
          wb = min(nd.x + nd.y, nd.z + nd.w) * 0.5;
        }
        sb = 1.0 + (uSteep - 1.0) * wb;
        wbs = wb;
      }
      vec3 o = col + dr * (k * r.a * (pool ? uPools : uMix.x) * sb * exp(-fz * fz));
      // (a darker reflection takes at most uMix.y of the floor's light: the change scaled back as a
      // whole, so a blue robe's reflection stays blue)
      float lc = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float lo = dot(o, vec3(0.2126, 0.7152, 0.0722));
      float lm = lc * (1.0 - uMix.y);
      col = max(lo < lm ? col + (o - col) * ((lc - lm) / max(lc - lo, 1e-5)) : o, vec3(0.0));
    }
    if (uMix.w > 4.5) {}
    else if (uMix.w > 3.5) col = vec3(far ? 1.0 : 0.0, wbs, 0.0);
    else if (uMix.w > 2.5) col = vec3(1.0, 0.0, 1.0);
    else if (uMix.w > 1.5) col = vec3(k, max(r.a, 0.0), 0.0);
    else if (uMix.w > 0.5) col = r.a > 0.0 ? r.rgb : col * 0.15;
  } else if (uMix.w > 2.5 && uMix.w < 4.5) col = vec3(0.0);
  // the crease and the gold's bounce: inside the city's box, off the sky
  float crz = 0.0;
  float bn = 0.0;
  float own = 0.0;
  float bk = 0.0;
#if FR_CREASE || FR_BOUNCE
  // (a floor or a pool takes neither: skipped, but for debug view 6's key)
  bool onFloor = k > 0.004 || pool;
  if (d < 1.0 && (!onFloor || uMix.w > 5.5)) {
    vec3 W0 = frWorld((vec2(fp) + 0.5) / uRes, d);
    float gate = frCity(W0);
    if (gate > 0.0) {
      float z = frLinZ(d);
      // (the fog takes them with it: the scene's colour was fogged)
      float fz = uFogDensity * max(0.0, z - uFogStart.x);
      float fog = exp(-fz * fz) * gate;
      // a wall, not a floor, a pool or a surface facing up (its normal from the depth 2 px across and down:
      // the rune circles' discs, steps, cornice tops) — the crease's and the bounce's
      float wall = 0.0;
      if (!onFloor) {
        ivec2 lim = ivec2(uRes) - 1;
        ivec2 px2 = min(fp + ivec2(2, 0), lim), py2 = min(fp + ivec2(0, 2), lim);
        vec3 nn = cross(frWorld((vec2(px2) + 0.5) / uRes, texelFetch(tDepth, px2, 0).x) - W0,
          frWorld((vec2(py2) + 0.5) / uRes, texelFetch(tDepth, py2, 0).x) - W0);
        wall = abs(nn.y) > uUpFacing * length(nn) ? 0.0 : fog;
      }
#if FR_CREASE
      if (wall > 0.0) crz = uCrease.x * wall * frCrease(fp, z);
#endif
#if FR_BOUNCE
      bk = texture2D(tBounce, (vec2(fp) + 0.5) * ${(1 / BOUNCE_BLOCK).toFixed(6)} / uBnSize).r;
      // (the gold keeps its own colour, and so does its MSAA edge — a pixel half gold or more takes none, a
      // quarter half: the glow starts on the marble beside it; tinting the edge's pixels, whose share changes
      // as the gold moves across them, flickered under the walking play camera)
      own = bnShare(c.a);
      bn = uBounce.x * wall * clamp(bk * uBounce.y, 0.0, 1.0) * (1.0 - smoothstep(0.0, 0.5, own));
#endif
    }
  }
#endif
  if (uMix.w > 5.5) col = vec3(own, bk, bn);
  else if (uMix.w > 4.5) col = vec3(1.0 - crz);
  else if (uMix.w < 0.5) {
    col *= 1.0 - crz;
#if FR_BOUNCE
    col *= mix(vec3(1.0), uBnTint, bn);
#endif
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * The pools' mask: a second draw of the water's surface (its own geometry, a child of its mesh,
 * drawn in the stage's scene pass only) that leaves the colour as it is and adds `POOL_FLAG` to the
 * scene target's alpha where the surface faces up — over the water's own (about 1), so a pool reads
 * `1 + 32`, apart from a floor's `1 − k` and from any glow's `1 + alpha²`. The composite computes the
 * pool's reflectivity itself (the sky share Water.js mixes in: the sky it puts the city in place of).
 */
const POOL_VERTEX = /* glsl */ `
varying float vUp;
void main() {
  vUp = normalize(mat3(modelMatrix) * normal).y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const POOL_FRAGMENT = /* glsl */ `
uniform float uShMask;
varying float vUp;
void main() {
  gl_FragColor = vec4(0.0, 0.0, 0.0, vUp > 0.5 ? uShMask * ${POOL_FLAG.toFixed(1)} : 0.0);
}
`;

function poolMaterial() {
  return new THREE.ShaderMaterial({
    name: 'luminati:sky-reflect-pools',
    uniforms: { uShMask: SHEEN_MASK },
    vertexShader: POOL_VERTEX,
    fragmentShader: POOL_FRAGMENT,
    transparent: true,
    depthWrite: false,
    // (the colour kept, the alpha added; a hair toward the camera, on the water's own depth)
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.OneFactor,
    blendEquationAlpha: THREE.AddEquation,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneFactor,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    toneMapped: false,
  });
}

/** @param {number} w @param {number} h @param {THREE.MagnificationTextureFilter} filter */
function target(w, h, filter) {
  return new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false,
    minFilter: filter,
    magFilter: filter,
  });
}

/** @param {string} name @param {string} fragmentShader @param {Record<string, THREE.IUniform>} uniforms */
function pass(name, fragmentShader, uniforms) {
  return new THREE.ShaderMaterial({
    name,
    uniforms,
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
    toneMapped: false,
  });
}

/** The uniforms both passes read: the scene, its depth, the camera. */
function commonUniforms() {
  return {
    tColor: { value: null },
    tDepth: { value: null },
    uViewProj: { value: new THREE.Matrix4() },
    uInvViewProj: { value: new THREE.Matrix4() },
    uCamPos: { value: new THREE.Vector3() },
    uRes: { value: new THREE.Vector2(1, 1) },
    uClip: { value: new THREE.Vector2(0.5, 400) },
  };
}

export class FloorReflections {
  constructor() {
    /** The stage's GPU timer label (PostFX). */
    this.name = 'reflect';
    /** The look, read every frame (`REFLECT_DEFAULTS`). */
    this.settings = freshSettings();
    this._march = pass('luminati:sky-reflect-march', MARCH_FRAGMENT, {
      ...commonUniforms(),
      uMarch: { value: new THREE.Vector4() },
      uFade: { value: new THREE.Vector4() },
      uSoft: { value: new THREE.Vector4() },
    });
    const common = commonUniforms();
    this._composite = pass('luminati:sky-reflect-composite', COMPOSITE_FRAGMENT, {
      ...common,
      // (the sheen's environment, by reference: the floors' own, live)
      ...SHEEN_ENV_UNIFORMS,
      uCity: { value: new THREE.Vector4(-1e5, 1e5, -1e5, 1e5) },
      uCityY: { value: new THREE.Vector2(-1e5, 4) },
      tRefl: { value: null },
      uHalf: { value: new THREE.Vector2(1, 1) },
      uMix: { value: new THREE.Vector4() },
      uSteep: { value: 1 },
      uFogColor: globalUniforms.uFogColor,
      uPools: { value: 1 },
      uPoolK: { value: new THREE.Vector2(0, 0) },
      uFilt: { value: new THREE.Vector4() },
      uFogDensity: { value: 0 },
      uFogStart: globalUniforms.uFogStart,
      uCrease: { value: new THREE.Vector4() },
      uCreaseFar: { value: new THREE.Vector3(0.05, 0.1, 0.5) },
      uUpFacing: { value: 0.7 },
      uP00: { value: 1 },
      tBounce: { value: null },
      uBnSize: { value: new THREE.Vector2(1, 1) },
      uBounce: { value: new THREE.Vector2() },
      uBnTint: { value: new THREE.Vector3(1, 1, 1) },
    });
    this._composite.defines = { FR_CREASE: 1, FR_BOUNCE: 1 };
    /** The gold's warm bounce (./GoldBounce.js): its key and blur, driven by `render`. */
    this._bounce = new GoldBounce({ uRes: common.uRes });
    /** @type {THREE.WebGLRenderTarget|null} the march's (½ res) */
    this._half = null;
    /** @type {THREE.WebGLRenderTarget|null} the composite's (full res): what the passes after read */
    this._out = null;
    this._quad = new FullScreenQuad(null);
    /** @type {THREE.ShaderMaterial|null} the pools' mask (`setWater`), made for the first water */
    this._poolMat = null;
    /** @type {THREE.Mesh|null} its draw of the level's water (a child of the water's mesh) */
    this._pool = null;
    /** @type {THREE.Mesh|null} the water's mesh */
    this._water = null;
    this._vp = new THREE.Matrix4();
    this._ivp = new THREE.Matrix4();
    this._cam = new THREE.Vector3();
  }

  /**
   * The pools mirror the city too: the level's water (World's `water`; null: none) gets the pools'
   * mask, a second draw of its surface in the scene pass (+1 draw call while it shows, +1 program,
   * compiled with the scene). Call it once the world is built; `release` takes it off.
   * @param {{ object: THREE.Mesh, uniforms: Record<string, THREE.IUniform> } | null} water
   */
  setWater(water) {
    this._pool?.removeFromParent();
    this._pool = null;
    this._water = water?.object ?? null;
    if (!water) return;
    this._poolMat ??= poolMaterial();
    // (its reflectivity, as Water.js mixes the sky in: its reflect and its deep opacity)
    this._composite.uniforms.uPoolK.value.set(water.uniforms.uReflect.value, water.uniforms.uOpacity.value);
    const m = new THREE.Mesh(water.object.geometry, this._poolMat);
    m.name = 'luminati:sky-reflect-pools';
    m.matrixAutoUpdate = false;
    m.castShadow = false;
    m.receiveShadow = false;
    m.frustumCulled = water.object.frustumCulled;
    m.renderOrder = water.object.renderOrder + 0.5;
    m.visible = false;
    water.object.add(m);
    this._pool = m;
  }

  /**
   * The city's box: the crease and the gold's bounce only inside it (x0 … x1, z0 … z1 in u, fading out over 2 u
   * past its sides; above yMin, fading out over 4 u under it) — never on the cloud sea, its banks, the distant
   * islands and peaks. Game sets it beside `setWater` (the TileMap's extent ± 6 u, yMin −8); until then the box
   * holds everything.
   * @param {{ x0: number, x1: number, z0: number, z1: number, yMin: number }} box
   */
  setCity(box) {
    const u = this._composite.uniforms;
    u.uCity.value.set(box.x0, box.x1, box.z0, box.z1);
    u.uCityY.value.set(box.yMin, 4);
  }

  /**
   * A measurement hook (as PostFX's timings are; never used in play): compile the composite without the
   * crease's or the bounce's code — recompiled programs, for a cost A/B (a uniform toggle costs as much on
   * ANGLE / D3D11: KNOWN_ISSUES TOOL-30) — and, without the bounce, skip its passes. `strip()` puts both back.
   * @param {{ crease?: boolean, bounce?: boolean }} [off] the terms left out
   */
  strip(off = {}) {
    const d = this._composite.defines;
    const c = off.crease ? 0 : 1, b = off.bounce ? 0 : 1;
    if (d.FR_CREASE !== c || d.FR_BOUNCE !== b) {
      d.FR_CREASE = c;
      d.FR_BOUNCE = b;
      this._composite.needsUpdate = true;
    }
  }

  /** Before the scene pass: the floors (and the pools) write their reflectivity into the scene target's alpha. */
  beforeScene() {
    SHEEN_MASK.value = 1;
    if (this._pool && this._water) {
      this._pool.geometry = this._water.geometry;
      this._pool.visible = true;
    }
  }

  /**
   * After the scene pass: the floors' reflections, composited into the stage's own target.
   * @param {PostFX} post
   * @returns {THREE.WebGLRenderTarget} what the DOF and the bloom read instead of the scene target
   */
  render(post) {
    // (the mask is the scene pass's alone: no other render ever writes it)
    SHEEN_MASK.value = 0;
    if (this._pool) this._pool.visible = false;
    const { width, height } = post.size;
    this._size(width, height);
    this._uniforms(post, width, height);
    const r = post.renderer;
    this._quad.material = this._march;
    r.setRenderTarget(this._half);
    this._quad.render(r);
    // the gold's bounce: its key and blur (not drawn while the bounce is off or stripped)
    const cu = this._composite.uniforms;
    if (this._composite.defines.FR_BOUNCE && cu.uBounce.value.x > 0) {
      cu.tBounce.value = this._bounce.render(r, post.sceneTarget, Math.max(0.05, this.settings.bounce.sigma));
      const q = this._bounce.size;
      cu.uBnSize.value.set(q.width, q.height);
    }
    this._quad.material = this._composite;
    r.setRenderTarget(this._out);
    this._quad.render(r);
    return this._out;
  }

  /**
   * Compile both passes (PostFX.warmup, while the stage is set): drawn once into their targets.
   * @param {PostFX} post
   */
  warmup(post) {
    // (the bounce's two programs too, whatever its strength: against PostFX's scene target)
    this._bounce.warmup(post.renderer, post);
    this.render(post);
  }

  /** Free the targets (the game left the sky level); the programs stay for the next one. */
  release() {
    this.setWater(null);
    this._half?.dispose();
    this._out?.dispose();
    this._half = null;
    this._out = null;
    this._bounce.release();
    this._composite.uniforms.tBounce.value = null;
  }

  /** Free everything (the game's end). */
  dispose() {
    this.release();
    this._march.dispose();
    this._composite.dispose();
    this._bounce.dispose();
    this._poolMat?.dispose();
  }

  /** @param {number} w @param {number} h */
  _size(w, h) {
    const hw = Math.max(1, Math.ceil(w / 2));
    const hh = Math.max(1, Math.ceil(h / 2));
    // (linear: texelFetch reads it exactly, frLin through its bilinear filter)
    if (!this._half) this._half = target(hw, hh, THREE.LinearFilter);
    else if (this._half.width !== hw || this._half.height !== hh) this._half.setSize(hw, hh);
    if (!this._out) this._out = target(w, h, THREE.LinearFilter);
    else if (this._out.width !== w || this._out.height !== h) this._out.setSize(w, h);
  }

  /** @param {PostFX} post @param {number} w @param {number} h */
  _uniforms(post, w, h) {
    const S = this.settings;
    const cam = post.camera;
    this._vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this._ivp.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    this._cam.setFromMatrixPosition(cam.matrixWorld);
    for (const m of [this._march, this._composite]) {
      const u = m.uniforms;
      u.tColor.value = post.sceneTarget.texture;
      u.tDepth.value = post.depthTexture;
      u.uViewProj.value.copy(this._vp);
      u.uInvViewProj.value.copy(this._ivp);
      u.uCamPos.value.copy(this._cam);
      u.uRes.value.set(w, h);
      u.uClip.value.set(cam.near, cam.far);
    }
    const snap = S.snap ? 1 : 0;
    const mu = this._march.uniforms;
    mu.uMarch.value.set(Math.min(MAX_STEPS, Math.max(1, Math.round(S.steps))), Math.max(1, S.maxDistance), Math.max(0.01, S.thickness), Math.max(0, S.thicknessStep));
    mu.uFade.value.set(Math.max(1e-3, S.edgeFade), Math.min(0.999, Math.max(0, S.endFade)), snap, Math.max(0, S.farStep));
    const farTexel = S.snap ? Math.max(0, S.farTexel) : 0;
    mu.uSoft.value.set(Math.max(0, S.soft), Math.max(0, S.softMax), Math.max(0, S.footprint), farTexel);
    const cu = this._composite.uniforms;
    cu.tRefl.value = this._half.texture;
    cu.uHalf.value.set(this._half.width, this._half.height);
    cu.uMix.value.set(Math.max(0, S.strength), Math.min(1, Math.max(0, S.darken)), snap, S.debug | 0);
    // the steep play camera: its pitch (down, degrees) from steepFrom to steepTo eases `steep` in
    const e = cam.matrixWorld.elements;
    const pitch = Math.asin(Math.min(1, Math.max(-1, e[9] / Math.max(1e-6, Math.hypot(e[8], e[9], e[10]))))) * RAD;
    const sw = Math.min(1, Math.max(0, (pitch - S.steepFrom) / Math.max(1e-3, S.steepTo - S.steepFrom)));
    cu.uSteep.value = 1 + (Math.max(1, S.steep) - 1) * sw * sw * (3 - 2 * sw);
    cu.uPools.value = Math.max(0, S.poolStrength);
    cu.uFilt.value.set(Math.max(0, S.along), Math.max(0, S.across), farTexel, Math.max(1, S.steepWidth));
    const fog = post.scene.fog;
    cu.uFogDensity.value = fog && /** @type {THREE.FogExp2} */ (fog).isFogExp2 ? /** @type {THREE.FogExp2} */ (fog).density : 0;
    // the crease
    const C = S.crease;
    cu.uCrease.value.set(Math.min(1, Math.max(0, C.strength)), Math.min(8, Math.max(1, Math.round(C.r))), Math.max(1e-3, C.to), Math.max(0, C.jump));
    cu.uCreaseFar.value.set(C.far[0], Math.max(C.far[0] + 1e-4, C.far[1]), Math.max(0, C.coherence));
    cu.uUpFacing.value = Math.min(1, Math.max(0, S.upFacing));
    cu.uP00.value = cam.projectionMatrix.elements[0];
    // the gold's bounce: the sunlit gold's, so as strong as the sun is bright and white, and not at night
    const B = S.bounce;
    const sun = globalUniforms.uSunColor.value;
    const day = smooth(B.sun[0], B.sun[1], Math.max(sun.r, sun.g, sun.b)) * smooth(B.white[0], B.white[1], Math.min(1, sun.b / Math.max(sun.r, 1e-4)))
      * (1 - Math.min(1, Math.max(0, globalUniforms.uNight.value)));
    cu.uBounce.value.set(Math.min(1, Math.max(0, B.strength)) * day, Math.max(0, B.gain));
    cu.uBnTint.value.set(B.tint[0], B.tint[1], B.tint[2]);
  }
}
