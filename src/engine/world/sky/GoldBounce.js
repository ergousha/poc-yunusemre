import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { FULLSCREEN_VERTEX } from '../../render/shaders/PostCommon.js';
import { GOLD_MARK } from './Sheen.js';

/**
 * GoldBounce — the warm light the sky city's gold throws on the marble beside it, the painting's cream
 * glow along every gold line (the gilding pass, docs/contracts/SKY_CITY.md §14.3: the stage's new
 * terms). Part of the floor reflections' scene stage (./FloorReflections.js, its chunk): the stage
 * drives it after the scene pass and its composite applies it.
 *
 * 1. The key (½ resolution: one value per 2 × 2 pixels, their mean — `BOUNCE_BLOCK`; at ¼ resolution
 *    the glow spread past the marble beside the gold and moved the marble's bright bands). The gold
 *    marks itself: while the stage's scene pass runs, the sheen's gold (its metal programs, and the
 *    stone's gold texels off the floors — a lip's gold line) writes `GOLD_MARK` into the scene target's
 *    alpha (./Sheen.js), where marble writes 1, a floor `1 − k` and the pools `1 + 32`, and a glow adds
 *    its alpha² (2.06 at most measured over the marble). A pixel's key is the mark's share of its
 *    resolved (MSAA) alpha (`bnGold`): (a − 1) / (GOLD_MARK − 1), from an alpha of 2.05 … 2.3 (a pixel a
 *    quarter gold over the marble reads 2.0, as a statue's orb does: left out), and none from 6.5 … 8 (a
 *    pool's MSAA edge reads 8.3 and over; a glow over the gold 6.06 at most), where the pixel is warm
 *    (red over 1.25 × blue, linear: the gold's colour, its glints and edges, never a fall over a pool
 *    or additive glows piled over the sky and the clouds, whose alphas can reach the mark's). So the
 *    key is the gold the exact ID pass finds, whatever the hour, the sun's colour or the gold's own
 *    shading — no colour window (the plants' olive, the wood, the windows' painted frames, the sunlit
 *    marble at golden hour never read as gold), no sprite (it writes no mark).
 * 2. The blur (at the key's resolution, separable: across, then down, 5 taps each), σ `sigma` full-res
 *    px.
 * The composite multiplies a pixel that is not gold itself by mix(1, `tint`, `strength` × clamp(`gain`
 * × the blurred key)) — the marble within a pixel or two of the gold takes its warmth (a narrow glow:
 * the marble's bands farther out keep the painting's colour), the gold keeps its own colour and so does
 * its MSAA edge (its own `bnShare`: a pixel half gold or more takes none, a quarter half — the glow
 * starts on the marble beside it; tinted, the edge flickered as the gold moved across its pixels);
 * not a floor or a pool (their reflections) or a surface facing up (cornice tops, steps, the rune
 * circles: their thin gold lines' glow flickered as the camera moved). It is the sunlit gold's
 * bounce: the stage scales `strength` by the sun's light — its brightness and its whiteness — and by
 * the night (`uNight`), and skips both passes while that is 0 (under the golden and the red sun the
 * marble beside the gold is warm already: there the bounce only darkened it, away from the painting).
 *
 * Two programs (`luminati:sky-bounce-key`, `-blur`), compiled by the stage's `warmup`; two R8 targets
 * at ½ resolution (≈ 0.7 MB at 1600 × 900), made at their first use, freed by `release()`.
 * Deterministic and spatial only (no random number, nothing carried between frames). The key reads the
 * scene target's alpha (the mask); nothing here writes it.
 */

/** The key's block: one key value per BOUNCE_BLOCK × BOUNCE_BLOCK scene pixels (their mean); its targets' size. */
export const BOUNCE_BLOCK = 2;

/**
 * The gold's key (GLSL, shared with the stage's composite) from a pixel's resolved scene alpha `a` (the
 * mask, `GOLD_MARK` on the gold): `bnShare(a)`, the share of its samples that are gold (0 … 1; none from
 * 6.5 … 8, the pools' edges; a glow over the marble reads a little — the composite's own pixel, which
 * keeps the gold and its MSAA edge their own colour), and `bnGold(a)`, the key: that share from 2.05 …
 * 2.3 (a quarter of the samples gold over the marble reads 2.0, as a statue's orb does: left out).
 */
export const GOLD_KEY_GLSL = /* glsl */ `
float bnShare(float a) {
  return clamp((a - 1.0) * ${(1 / (GOLD_MARK - 1)).toFixed(6)}, 0.0, 1.0) * (1.0 - smoothstep(6.5, 8.0, a));
}
float bnGold(float a) {
  return bnShare(a) * smoothstep(2.05, 2.3, a);
}
`;

const KEY_FRAGMENT = /* glsl */ `
uniform highp sampler2D tColor;
uniform vec2 uRes;
varying vec2 vUv;
${GOLD_KEY_GLSL}
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy) * ${BOUNCE_BLOCK};
  ivec2 hi = ivec2(uRes) - 1;
  float k = 0.0;
  for (int j = 0; j < ${BOUNCE_BLOCK}; j++) {
    for (int i = 0; i < ${BOUNCE_BLOCK}; i++) {
      vec4 c = texelFetch(tColor, min(b + ivec2(i, j), hi), 0);
      // (a warm pixel only — red over 1.25 × blue, linear: the gold, its glints and its edges on the marble —, so
      // no other pile of alphas keys: a fall over a pool, additive glows stacked over the sky, the clouds, the rock)
      if (c.r > 1.25 * c.b) k += bnGold(c.a);
    }
  }
  gl_FragColor = vec4(k * ${(1 / (BOUNCE_BLOCK * BOUNCE_BLOCK)).toFixed(6)}, 0.0, 0.0, 1.0);
}
`;

const BLUR_FRAGMENT = /* glsl */ `
uniform sampler2D tKey;
uniform vec2 uSize;
uniform vec2 uDir;
uniform vec3 uW;   // the kernel's weights at 0, ±1, ±2 (key px), summing to 1
varying vec2 vUv;
float bnTap(ivec2 q) { return texelFetch(tKey, clamp(q, ivec2(0), ivec2(uSize) - 1), 0).r; }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 d = ivec2(uDir);
  float k = uW.x * bnTap(p) + uW.y * (bnTap(p - d) + bnTap(p + d)) + uW.z * (bnTap(p - 2 * d) + bnTap(p + 2 * d));
  gl_FragColor = vec4(k, 0.0, 0.0, 1.0);
}
`;

/** @param {number} w @param {number} h */
function keyTarget(w, h) {
  return new THREE.WebGLRenderTarget(w, h, {
    type: THREE.UnsignedByteType,
    format: THREE.RedFormat,
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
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

export class GoldBounce {
  /** @param {{ uRes: THREE.IUniform }} shared the scene's size (the stage's uniform, by reference: one place sets it each frame) */
  constructor(shared) {
    this._key = pass('luminati:sky-bounce-key', KEY_FRAGMENT, {
      tColor: { value: null },
      uRes: shared.uRes,
    });
    this._blur = pass('luminati:sky-bounce-blur', BLUR_FRAGMENT, {
      tKey: { value: null },
      uSize: { value: new THREE.Vector2(1, 1) },
      uDir: { value: new THREE.Vector2(1, 0) },
      uW: { value: new THREE.Vector3(1, 0, 0) },
    });
    /** @type {THREE.WebGLRenderTarget|null} the key, then the blur's second pass */
    this._a = null;
    /** @type {THREE.WebGLRenderTarget|null} the blur's first pass */
    this._b = null;
    this._quad = new FullScreenQuad(null);
    this._sigma = -1;
  }

  /**
   * The targets' size: the scene's over BOUNCE_BLOCK (rounded up).
   * @param {number} w the scene target's width @param {number} h its height
   */
  setSize(w, h) {
    const qw = Math.max(1, Math.ceil(w / BOUNCE_BLOCK));
    const qh = Math.max(1, Math.ceil(h / BOUNCE_BLOCK));
    for (const k of /** @type {const} */ (['_a', '_b'])) {
      const t = this[k];
      if (!t) this[k] = keyTarget(qw, qh);
      else if (t.width !== qw || t.height !== qh) t.setSize(qw, qh);
    }
    this._blur.uniforms.uSize.value.set(qw, qh);
  }

  /** The key's size the composite samples (after `setSize`). */
  get size() {
    return this._a ? { width: this._a.width, height: this._a.height } : { width: 1, height: 1 };
  }

  /**
   * The key and its blur, from this frame's scene (the shared uniforms set by the stage first).
   * @param {THREE.WebGLRenderer} renderer
   * @param {THREE.WebGLRenderTarget} sceneTarget the HDR scene target (its resolved alpha: the mask)
   * @param {number} sigma the blur's σ in full-res px
   * @returns {THREE.Texture} the blurred key (one value per BOUNCE_BLOCK² pixels, linear filtering)
   */
  render(renderer, sceneTarget, sigma) {
    const { width, height } = sceneTarget;
    this.setSize(width, height);
    if (sigma !== this._sigma) {
      // (a Gaussian of σ / BOUNCE_BLOCK key px over 5 taps, normalised)
      const s = Math.max(0.05, sigma / BOUNCE_BLOCK);
      const w1 = Math.exp(-1 / (2 * s * s)), w2 = Math.exp(-4 / (2 * s * s));
      const n = 1 + 2 * (w1 + w2);
      this._blur.uniforms.uW.value.set(1 / n, w1 / n, w2 / n);
      this._sigma = sigma;
    }
    const a = /** @type {THREE.WebGLRenderTarget} */ (this._a), b = /** @type {THREE.WebGLRenderTarget} */ (this._b);
    this._key.uniforms.tColor.value = sceneTarget.texture;
    this._quad.material = this._key;
    renderer.setRenderTarget(a);
    this._quad.render(renderer);
    const bu = this._blur.uniforms;
    this._quad.material = this._blur;
    bu.tKey.value = a.texture;
    bu.uDir.value.set(1, 0);
    renderer.setRenderTarget(b);
    this._quad.render(renderer);
    bu.tKey.value = b.texture;
    bu.uDir.value.set(0, 1);
    renderer.setRenderTarget(a);
    this._quad.render(renderer);
    return a.texture;
  }

  /**
   * Compile both programs (the stage's warmup, against PostFX's scene target): drawn once.
   * @param {THREE.WebGLRenderer} renderer
   * @param {PostFX} postfx
   */
  warmup(renderer, postfx) {
    this.render(renderer, postfx.sceneTarget, Math.max(0.05, this._sigma));
  }

  /** Free the targets (the game left the sky level); the programs stay. */
  release() {
    this._a?.dispose();
    this._b?.dispose();
    this._a = null;
    this._b = null;
  }

  /** Free everything. */
  dispose() {
    this.release();
    this._key.dispose();
    this._blur.dispose();
  }
}

/** @import { PostFX } from '../../render/PostFX.js' */
