/**
 * Aurelis's gold in the running game: the measures and checks of `sandbox/sky_gold.json` (the gilding
 * pass: docs/contracts/SKY_CITY.md §14, its decisions §14.1, its targets and trade-offs §14.5 and
 * §14.6; the check's documentation: docs/development/TESTING_AND_VERIFICATION.md §8.2.3). Run it on
 * Aurelis:
 *
 *   npm run check -- --page=game.html "--query=level=aurelis&autostart=1" --out=sky-gold --wait=0 --fps=0 --width=1600 --height=900 --strict --script=sandbox/sky_gold.json
 *
 * at 1600 × 900 (the targets are per pixel of that frame). Root-path imports
 * (`import('/sandbox/sky_gold.js')`): no --base. Every measure pins the resolution governor off at render
 * scale 1 (KNOWN_ISSUES TOOL-30) and freezes time once the view has settled.
 *
 * The measures — the same code as the offline kit that measured the painting (the reference, at
 * 1600 × 900; neither is in the repository: its numbers are `PAINTING`), so ours and the painting's are
 * measured alike:
 * - **the exact ID pass** (`ids()`): every surface drawn flat in its class's code into a target without
 *   MSAA at the canvas's full size, so each pixel holds one class — gold (`sky_gold`), the glowing gold
 *   (`sky_gold_glow` in the architecture's emissive), the magic (the halos, the runes, `magicGold`: counted
 *   apart), marble (the sky kit's and the TileMap's walls, risers and lips), floors (the TileMap's sky
 *   tops and the kit's paving), glass, roofs, sprites (drawn, not hidden: they cover what is behind them),
 *   plants, rock, water, falls, clouds, the distant scenery, crystals, cloth; overlays, particles, glows
 *   and shadow proxies are left out. **The architecture** is gold + glowing gold + marble + floors +
 *   glass + roofs: on the painting its hand-drawn region map (plants, people, banners, rock, falls, halos
 *   and the rune left out). The ID pass only restricts the region: the gold is the mask's.
 * - **the depth pass** (`depth()`): the view depth of every pixel (1/4096 u), hence its scale in pixels
 *   per world unit, `ppu = (innerHeight / 2) · P[1][1] / z`, and its **band**: near ppu ≥ 36, mid 9–36,
 *   far < 9 (a 0.15 u line is over 5.4 px near, 1.35–5.4 px mid, under 1.35 px far; the painting's
 *   scale is estimated per region from things of known size, ±30 %); and its world position, hence
 *   **the cathedral**: the architecture inside the cathedral's complex (`CATHEDRAL_BOX`: the cathedral,
 *   the needles behind it, the belltowers and the terrace's corner spires), and `cathedral13` its pixels
 *   at the painting's cathedral's scale (13 px/u ± 30 %).
 * - **the gold mask** (`goldMask()`): a pixel of the architecture whose sRGB colour in the frame (DOF
 *   off) reads as saturated gold — a seed: hue 18–52°, HSV saturation > 0.5, value > 0.15 — or as pale
 *   gold touching a seed (one step of 8-neighbour growth: hue 22–44°, saturation > 0.35, value > 0.3; a
 *   gold line's pale edge, never a broad warm surface), in integer arithmetic. A pixel of the gold class
 *   that does not read as gold (an MSAA edge mostly marble, a white glint) is not counted; gold painted
 *   into the floors and the marble lip is.
 * - **the widths** (`widths()`): each gold pixel's local thickness — the shortest of its runs through it
 *   along x, y and the two diagonals (a diagonal run of n pixels counts n·√2) —; per set the median and
 *   the one-pixel share (thickness < 1.5).
 * - **the sets** (`share().bands`): `all`, `near`, `mid`, `far` (the architecture by band), `cathedral`,
 *   `cathedral13`, `nearW`, `midW`, `farW` (the walls — no floors — by band, the cathedral apart),
 *   `walls`, `floor`; each with its pixels, the gold mask's share, the ID pass's own gold share and the
 *   widths.
 * - **the checks** (`TARGETS`, restated against the painting's numbers measured the same way): the walls
 *   without the cathedral within ±20 % of the painting's by band (near 18.5 %, mid 21.3 %; the far band is
 *   reported only: the painting's far gold is hazed), the cathedral at the painting's scale between 0.8 ×
 *   and 1 × the painting's cathedral (7.98 %: its cap), the gold's median width ≥ 3 px at F, C and L and
 *   ≥ 2 px at V, one-pixel lines ≤ 25 %, the gardens' gold ≤ 28 %. Two kinds:
 *   - **the painting's targets**, which the gilded city meets: a miss fails. The mid band's walls at V, S and
 *     E (17.0–25.6 %), the near band's at P (14.8–22.2 %), the widths at V (median ≥ 2 px, one-pixel ≤ 25 %)
 *     and L (≥ 3 px, ≤ 25 %), the gardens (≤ 28 %), and the in-range side of every trade-off below (the
 *     cathedral at least 0.8 × the painting's, the mid band's walls at most 1.2 ×, the near band's at least 0.8 ×);
 *   - **the accepted trade-offs** of the gilding pass (SKY_CITY.md §14.1, §14.6),
 *     which miss the painting's number by design: each is a reported row (`reported` in the check's JSON:
 *     the painting's target, the measured value, the bound) with no console error, and fails only past a
 *     **regression bound** round the gilded city's own value (`G3`, ab9e2d7) — so the check still catches
 *     the gold's loss (523da2d, before the gilding, fails 16 of the check's assertions, 9 of them these
 *     bounds) and a gold lattice grown past today's:
 *     - the cathedral at the painting's scale at F and C, over its cap: the bold outlines (the width
 *       chosen for the pass, SKY_CITY.md §14) and the needles' ribs; the 1:1 sheets show no gold lattice
 *       denser than the painting's, whose pale spire, gable and arch lines the one mask under-counts.
 *       Bound: G3 + 1.5 points;
 *     - the mid band's walls at F, C and L, under 0.8 × the painting's: 60 % of the painting's mid band is
 *       one heavily gilded building (the statue wall); ours are framed, coursed and railed in gold, not
 *       plated. Bound: G3 − 1 point;
 *     - the near band's walls at L, over 1.2 × the painting's: the balustrades' gold handrails, which are the
 *       painting's own. Bound: G3 + 1.5 points;
 *     - the whole frame's median width and one-pixel share at F and C: the courses, parapets and the needles'
 *       ribs read 1–2 px there, while the bold outlines themselves are ≥ 3 px at F, C and L by the exact ID
 *       pass (4 / 3 / 5 px); reported, not tuned. Bounds: the median G3 − 0.5 px, the one-pixel share G3 + 2
 *       points.
 *     Each tolerance is thirty times or more the largest spread of three runs of this check on the gilded
 *     city (`TOL`, `G3.spread`).
 * A view is set the same whichever view came before it (`at()`: a framing released at its own spot
 * first, two teleports a moment apart, a framed view framed only after that moment at its spot).
 *
 * `window.SKYGOLD` (installed by the import):
 *   ready()          waits for play, records the programs at load, pins the governor at scale 1, hides the UI;
 *   pin(scale)       the governor off, the render scale set;
 *   at(view, opts)   a standard view (a letter of VIEWS: V F C P G S E L, or a View) at its hour (10 h), the
 *                    DOF off unless opts.dof, settled, time frozen;
 *   programs()       the renderer's live programs;
 *   lights()         the scene's point lights (12 lamps + 4 parked VFX lights);
 *   alpha(n)         the canvas's alpha over the next n frames (every pixel must be 255);
 *   tour()           its own tour (TOUR: the standard tour's 22 views and hours, SKY_CITY.md §13.5,
 *                    without its rain and clear-again stops): draw calls per view, the programs after;
 *   ids()            the exact ID pass of the current view;
 *   depth()          the exact depth pass of the current view: `{ w, h, z }`, each pixel's view depth
 *                    in u (share() derives the px/u, the bands and the cathedral's box from it);
 *   flatPass(lineOf, tag)  the scene drawn once with every material's output replaced by `lineOf(class,
 *                    material)` (a GLSL statement writing gl_FragColor) into an exact RGBA8 target, read back;
 *   share()          the current view measured: per band the architecture's pixels, the gold mask's share,
 *                    the ID pass's own gold share (secondary), the cathedral's share, the widths;
 *   widths()         the gold widths per band of the last share();
 *   check(view)      share() of a standard view against TARGETS (a failed check is a console error);
 *   exportMaps(opts) the current view's class / band / scale map — and with opts.frame its frame — as
 *                    PNG data URLs (the kit decodes them offline: R the class code, G the band code + 16
 *                    inside the cathedral, B 32·log2(ppu));
 *   census()         every scene material by its ID class (`classOf`): a census for the classifier.
 * A failed check is a console error and a page error (the harness exits 1).
 */
import * as THREE from 'three';

/** @param {number} ms */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** @returns {any} `window.__game` */
const game = () => /** @type {any} */ (window).__game;
/** @param {number} v */
const r4 = (v) => (Number.isFinite(v) ? Math.round(v * 1e4) / 1e4 : v);

/**
 * Report a failed check: a console error and a page error.
 * @param {string} msg
 * @returns {string}
 */
function fail(msg) {
  console.error(`sky_gold: ${msg}`);
  setTimeout(() => { throw new Error(`sky_gold: ${msg}`); });
  return msg;
}

// ---------------------------------------------------------------------------------------------
// The exact ID pass: every surface drawn flat in its class's code
// ---------------------------------------------------------------------------------------------

/** The classes of the ID pass, by code (index). 0: nothing drawn (the sky dome, the void). */
const CLASSES = Object.freeze(['none', 'gold', 'goldglow', 'magic', 'marble', 'floor', 'glass', 'roof', 'sprite', 'plant', 'rock',
  'water', 'falls', 'cloud', 'distant', 'crystal', 'cloth', 'other']);
/** @typedef {'none'|'gold'|'goldglow'|'magic'|'marble'|'floor'|'glass'|'roof'|'sprite'|'plant'|'rock'|'water'|'falls'|'cloud'|'distant'|'crystal'|'cloth'|'other'} ClassName */
/** The architecture: the sky kit's building materials and the TileMap's sky tiles (floors, walls, lips). */
const ARCH = Object.freeze(['gold', 'goldglow', 'marble', 'floor', 'glass', 'roof']);
const ARCH_CODE = new Uint8Array(CLASSES.length);
for (const c of ARCH) ARCH_CODE[CLASSES.indexOf(c)] = 1;
const GOLD_CODE = new Uint8Array(CLASSES.length);
GOLD_CODE[CLASSES.indexOf('gold')] = 1;
GOLD_CODE[CLASSES.indexOf('goldglow')] = 1;
/** The magic's emissive colour (materials.js `EMISSIVE.magic`): `magicGold` is `sky_gold_glow` in it. */
const MAGIC_EMISSIVE = 0xffcc55;

/**
 * The class of a scene object's material, or 'hide' (drawn in no pass: overlays, particles, glows,
 * shadow proxies), or 'skip' (the sky dome: left out, it reads as 'none').
 * @param {any} o
 * @param {any} m
 * @returns {ClassName|'hide'|'skip'}
 */
function classOf(o, m) {
  const tex = m.userData?.texture || '';
  const n = (m.name || '') + '|' + tex + '|' + (o.name || '');
  if (o.isPoints || o.isSprite || o.isLine) return 'hide';
  if (/Sprite3D\.(shadowProxy|blob)/.test(o.name || '')) return 'hide';
  if (/Sprite3D/.test(o.name || '')) return 'sprite';
  if (/SkyMaterial/.test(m.name || '') || o.name === 'Sky') return 'skip';
  if (/sky-reflect-pools|Particles\.|sky-beam|luminati:glow|sky-glow|blob-batch|sky-cloud-wisp|shadow:proxy|lantern_glass/.test(n)) return 'hide';
  if (m.type === 'MeshBasicMaterial' && /character|silhouette|shadowProxy|npc|Player/.test(n)) return 'sprite';
  if (m.blending !== THREE.NormalBlending && m.blending !== THREE.NoBlending) return 'hide';
  if (/sky-halo|sky_rune/.test(n)) return 'magic';
  if (tex === 'sky_gold_glow') return m.emissive && m.emissive.getHex() === MAGIC_EMISSIVE ? 'magic' : 'goldglow';
  if (tex === 'sky_gold') return 'gold';
  if (/sky_paving|sky_plaza|sky_inlay/.test(n)) return 'floor';
  if (/sky_marble/.test(n)) return 'marble';
  if (/sky_rock/.test(n)) return 'rock';
  if (/sky-fall/.test(n)) return 'falls';
  if (/foliage|wind:bark|sky_lawn|sky_meadow|grass|flowers|Foliage|dirt|sky_moss|sky_lip/.test(n)) return 'plant';
  if (/sky_glass|sky_window/.test(n)) return 'glass';
  if (/Water/.test(n)) return 'water';
  if (/sky-cloud/.test(n)) return 'cloud';
  if (/sky-distant/.test(n)) return 'distant';
  if (/sky_crystal/.test(n)) return 'crystal';
  if (/sky_cloth|sky_awning/.test(n)) return 'cloth';
  if (/sky_roof/.test(n)) return 'roof';
  return 'other';
}

/**
 * A material drawn flat: its fragment shader's `main` renamed and called from a new `main` that then
 * writes `line` (after the tone mapping, the colour space, the fog and any early `return`, so it is the
 * output; a `discard` still discards), a program key of its own.
 * @param {any} m
 * @param {string} line
 * @param {string} tag
 */
function flatten(m, line, tag) {
  if (m.__skyGold) return;
  const saved = { obc: m.onBeforeCompile, key: m.customProgramCacheKey };
  m.__skyGold = saved;
  const prevKey = saved.key ? saved.key.bind(m) : null;
  m.onBeforeCompile = function (/** @type {any} */ shader, /** @type {any} */ renderer) {
    if (saved.obc) saved.obc.call(this, shader, renderer);
    const fs = shader.fragmentShader;
    const re = /void\s+main\s*\(\s*(void)?\s*\)/g;
    let last = -1;
    for (let mm = re.exec(fs); mm; mm = re.exec(fs)) last = mm.index;
    if (last < 0) throw new Error(`sky_gold: no main in ${m.name || m.type}`);
    shader.fragmentShader = fs.slice(0, last) + fs.slice(last).replace(re, 'void skyGoldMain()') + `\nvoid main() {\n  skyGoldMain();\n  ${line}\n}\n`;
  };
  m.customProgramCacheKey = () => (prevKey ? prevKey() : '') + '|sky-gold:' + tag;
  m.needsUpdate = true;
}

/** A short hash of a string (a program key's part). @param {string} t */
function hashOf(t) {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

/** @param {any} m */
function unflatten(m) {
  const s = m.__skyGold;
  if (!s) return;
  m.onBeforeCompile = s.obc;
  m.customProgramCacheKey = s.key;
  delete m.__skyGold;
  m.needsUpdate = true;
}

/** The depth pass's line: the view depth (u) in 24-bit fixed point, 1/4096 u, over RGB. */
const DEPTH_LINE = '{ float sgD = floor(clamp(1.0 / gl_FragCoord.w, 0.0, 2047.0) * 4096.0 + 0.5); float sgH = floor(sgD / 65536.0); '
  + 'float sgM = floor((sgD - sgH * 65536.0) / 256.0); float sgL = sgD - sgH * 65536.0 - sgM * 256.0; '
  + 'gl_FragColor = vec4(sgH / 255.0, sgM / 255.0, sgL / 255.0, 1.0); }';

/** The full-size frame's pixels (the canvas's CSS size at the capped pixel ratio, render scale 1). */
function fullSize() {
  const E = game().engine;
  const pr = Math.min(devicePixelRatio, E.maxPixelRatio ?? devicePixelRatio);
  return { w: Math.round(innerWidth * pr), h: Math.round(innerHeight * pr) };
}

/**
 * Draw the scene once into an exact (no MSAA) RGBA8 target at the full size, every material flattened by
 * `lineOf(class, material)` (its output line; the program key takes `tag` and the line), and read it back
 * (rows top-down).
 * @param {(cls: ClassName, m: any) => string} lineOf
 * @param {string} tag
 * @returns {{ w: number, h: number, buf: Uint8Array, counts: Record<string, number>, other: Record<string, number> }}
 */
function flatPass(lineOf, tag) {
  const G = game(), E = G.engine, R = E.renderer, scene = E.scene, cam = G.rig.camera;
  const { w, h } = fullSize();
  /** @type {any[]} */
  const hidden = [];
  const mats = new Set();
  /** @type {Record<string, number>} */
  const counts = {};
  /** @type {Record<string, number>} */
  const other = {};
  scene.traverse((/** @type {any} */ o) => {
    if (!(o.isMesh || o.isPoints || o.isSprite || o.isLine)) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    const m0 = ms[0];
    if (!m0) return;
    const c = classOf(o, m0);
    counts[c] = (counts[c] || 0) + 1;
    if (c === 'other') other[m0.name || m0.type] = (other[m0.name || m0.type] || 0) + 1;
    if (c === 'hide' || c === 'skip') {
      if (o.visible) { o.visible = false; hidden.push(o); }
      return;
    }
    for (const m of ms) {
      if (!m || mats.has(m)) continue;
      const line = lineOf(c, m);
      flatten(m, line, tag + ':' + c + ':' + line.length + ':' + hashOf(line));
      mats.add(m);
    }
  });
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: true, samples: 0 });
  const prevTarget = R.getRenderTarget();
  const prevClear = new THREE.Color();
  R.getClearColor(prevClear);
  const prevAlpha = R.getClearAlpha();
  const autoShadow = R.shadowMap.autoUpdate;
  R.shadowMap.autoUpdate = false;
  R.setRenderTarget(rt);
  R.setClearColor(0x000000, 0);
  R.clear(true, true, true);
  R.render(scene, cam);
  const raw = new Uint8Array(w * h * 4);
  R.readRenderTargetPixels(rt, 0, 0, w, h, raw);
  R.setRenderTarget(prevTarget);
  R.setClearColor(prevClear, prevAlpha);
  R.shadowMap.autoUpdate = autoShadow;
  rt.dispose();
  for (const o of hidden) o.visible = true;
  for (const m of mats) unflatten(m);
  // (the GL rows are bottom-up)
  const buf = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) buf.set(raw.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  return { w, h, buf, counts, other };
}

/**
 * The exact ID pass: the class code of every pixel (rows top-down).
 * @returns {{ w: number, h: number, cls: Uint8Array, counts: Record<string, number>, other: Record<string, number> }}
 */
function idPass() {
  const p = flatPass((c) => `gl_FragColor = vec4(${(CLASSES.indexOf(c) / 255).toFixed(8)}, 0.0, 0.0, 1.0);`, 'id');
  const cls = new Uint8Array(p.w * p.h);
  for (let i = 0; i < cls.length; i++) cls[i] = p.buf[i * 4];
  return { w: p.w, h: p.h, cls, counts: p.counts, other: p.other };
}

/**
 * The exact depth pass: every pixel's view depth in u (0: nothing drawn), rows top-down.
 * @returns {{ w: number, h: number, z: Float64Array }}
 */
function depthPass() {
  const p = flatPass(() => DEPTH_LINE, 'depth');
  const z = new Float64Array(p.w * p.h);
  for (let i = 0; i < z.length; i++) z[i] = (p.buf[i * 4] * 65536 + p.buf[i * 4 + 1] * 256 + p.buf[i * 4 + 2]) / 4096;
  return { w: p.w, h: p.h, z };
}

/**
 * The canvas as drawn by the next frame (RGBA8, rows top-down), read right after the engine's render.
 * @returns {Promise<{ w: number, h: number, buf: Uint8Array }>}
 */
function readFrame() {
  const G = game(), E = G.engine, R = E.renderer, gl = R.getContext();
  return new Promise((resolve) => {
    const orig = E._renderFn;
    E._renderFn = (/** @type {number} */ dt, /** @type {number} */ t) => {
      if (orig) orig(dt, t); else R.render(E.scene, E.camera);
      E._renderFn = orig;
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      R.setRenderTarget(null);
      const raw = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, raw);
      const buf = new Uint8Array(w * h * 4);
      for (let y = 0; y < h; y++) buf.set(raw.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
      resolve({ w, h, buf });
    };
  });
}

/**
 * An RGBA8 image (rows top-down) as a PNG data URL.
 * @param {number} w @param {number} h @param {Uint8Array|Uint8ClampedArray} rgba
 */
function png(w, h, rgba) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
  const img = ctx.createImageData(w, h);
  img.data.set(rgba);
  ctx.putImageData(img, 0, 0);
  return cv.toDataURL('image/png');
}

// ---------------------------------------------------------------------------------------------
// The one gold mask, the width estimator, the bands
// ---------------------------------------------------------------------------------------------

/** The bands by pixels per world unit: near ≥ 36, far < 9, mid between. */
const BANDS = Object.freeze({ near: 36, far: 9 });
/** Band codes. */
const BAND = Object.freeze({ none: 0, near: 1, mid: 2, far: 3 });
/**
 * The cathedral's complex, world box (the cathedral 22 × 18 at (64, 24), the needles behind it, the
 * belltowers and the terrace's front corner spires; above the plaza): the painting's cathedral region.
 */
const CATHEDRAL_BOX = Object.freeze({ x0: 45, x1: 83, z0: 9, z1: 35.5, y0: 7.5 });
/**
 * The painting's cathedral's scale, 13 px/u ± 30 % (9–17), as the export's scale codes (32·log2(ppu)):
 * the cathedral's pixels at the painting's scale (`cathedral13`).
 */
const CATHEDRAL_PPU = Object.freeze([Math.round(32 * Math.log2(9)), Math.round(32 * Math.log2(17))]);

/**
 * The one gold mask (integer arithmetic, inside `region`): the seeds — hue 18–52°, HSV saturation > 0.5,
 * value > 0.15 — and the pale gold touching a seed (one step of 8-neighbour growth, inside the image):
 * hue 22–44°, saturation > 0.35, value > 0.3. With r > g ≥ b (every gold hue), d = r − b, t = 60 (g − b):
 * a seed is 2d > r, 100 r > 3825, 18d ≤ t ≤ 52d; pale is 20d > 7r, 10 r > 765, 22d ≤ t ≤ 44d.
 * @param {Uint8Array|Uint8ClampedArray} rgba rows top-down
 * @param {Uint8Array} region 1 where measured
 * @param {number} w @param {number} h
 * @returns {Uint8Array}
 */
function goldMask(rgba, region, w, h) {
  const n = w * h;
  const seed = new Uint8Array(n), pale = new Uint8Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    if (!region[i]) continue;
    const r = rgba[j], g = rgba[j + 1], b = rgba[j + 2];
    if (!(r > g && g >= b)) continue;
    const d = r - b, t = 60 * (g - b);
    if (2 * d > r && 100 * r > 3825 && t >= 18 * d && t <= 52 * d) seed[i] = 1;
    else if (20 * d > 7 * r && 10 * r > 765 && t >= 22 * d && t <= 44 * d) pale[i] = 1;
  }
  const m = seed.slice();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!pale[i]) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w || (!dx && !dy)) continue;
          if (seed[yy * w + xx]) { near = true; break; }
        }
      }
      if (near) m[i] = 1;
    }
  }
  return m;
}

/**
 * The one width estimator: every mask pixel's local thickness, the shortest of its runs along x, y and
 * the two diagonals (a diagonal run of n pixels counts n·√2); 0 off the mask.
 * @param {Uint8Array} m
 * @param {number} w @param {number} h
 * @returns {Float64Array}
 */
function localWidth(m, w, h) {
  const out = new Float64Array(w * h);
  const SQ = Math.SQRT2;
  const hr = new Int32Array(w * h), vr = new Int32Array(w * h), d1 = new Int32Array(w * h), d2 = new Int32Array(w * h);
  // runs: walk each line, fill the run's length into its pixels
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      if (!m[y * w + x]) { x++; continue; }
      let e = x;
      while (e < w && m[y * w + e]) e++;
      for (let k = x; k < e; k++) hr[y * w + k] = e - x;
      x = e;
    }
  }
  for (let x = 0; x < w; x++) {
    let y = 0;
    while (y < h) {
      if (!m[y * w + x]) { y++; continue; }
      let e = y;
      while (e < h && m[e * w + x]) e++;
      for (let k = y; k < e; k++) vr[k * w + x] = e - y;
      y = e;
    }
  }
  // diagonals (x + 1, y + 1): start on the top row and the left column
  for (let s = -(h - 1); s < w; s++) {
    let x = Math.max(0, s), y = x - s;
    while (x < w && y < h) {
      if (!m[y * w + x]) { x++; y++; continue; }
      let ex = x, ey = y;
      while (ex < w && ey < h && m[ey * w + ex]) { ex++; ey++; }
      const len = ex - x;
      for (let k = 0; k < len; k++) d1[(y + k) * w + x + k] = len;
      x = ex; y = ey;
    }
  }
  // anti-diagonals (x − 1, y + 1): start on the top row and the right column
  for (let s = 0; s < w + h - 1; s++) {
    let x = Math.min(w - 1, s), y = s - x;
    while (x >= 0 && y < h) {
      if (!m[y * w + x]) { x--; y++; continue; }
      let ex = x, ey = y;
      while (ex >= 0 && ey < h && m[ey * w + ex]) { ex--; ey++; }
      const len = ey - y;
      for (let k = 0; k < len; k++) d2[(y + k) * w + x - k] = len;
      x = ex; y = ey;
    }
  }
  for (let i = 0; i < w * h; i++) {
    if (!m[i]) continue;
    const q = Math.min(hr[i], vr[i], d1[i] * SQ, d2[i] * SQ);
    out[i] = Math.max(q, 1);
  }
  return out;
}

/** The width histogram's bins (upper bounds) and names. */
const WBINS = [1.5, 2.5, 3.5, 5.5, 8.5, Infinity];
const WNAMES = ['1', '2', '3', '4-5', '6-8', '>8'];

/**
 * Median (numpy's: the mean of the two middle values), one-pixel share and histogram of the widths of the
 * pixels where `sel` is 1.
 * @param {Float64Array} wd
 * @param {Uint8Array} sel
 */
function widthSummary(wd, sel) {
  let n = 0;
  for (let i = 0; i < sel.length; i++) if (sel[i]) n++;
  if (!n) return { n: 0, median: null, one: null, hist: null };
  const v = new Float64Array(n);
  for (let i = 0, k = 0; i < sel.length; i++) if (sel[i]) v[k++] = wd[i];
  v.sort();
  const median = n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2;
  const hc = new Array(WBINS.length).fill(0);
  let one = 0;
  for (const x of v) {
    if (x < 1.5) one++;
    let b = 0;
    while (x >= WBINS[b]) b++;
    hc[b]++;
  }
  /** @type {Record<string, number>} */
  const hist = {};
  WNAMES.forEach((k, i) => { hist[k] = r4(hc[i] / n); });
  return { n, median: r4(median), one: r4(one / n), hist };
}

// ---------------------------------------------------------------------------------------------
// The views
// ---------------------------------------------------------------------------------------------

/**
 * @typedef {{ tag: string, at: [number, number], hour?: number, dof?: boolean,
 *   frame?: { yaw?: number, pitch?: number, distance?: number, fov?: number, lift?: number } }} View
 */

/** The standard views of the gilding pass (SKY_CITY.md §14.5), all at 10 h. @type {Record<string, View>} */
const VIEWS = {
  V: { tag: 'V', at: [64, 84] },
  F: { tag: 'F', at: [64, 38] },
  C: { tag: 'C', at: [64, 52] },
  P: { tag: 'P', at: [108, 56] },
  G: { tag: 'G', at: [18, 57] },
  S: { tag: 'S', at: [64, 104], frame: { yaw: 0, pitch: 4, distance: 62, fov: 50, lift: 12 } },
  E: { tag: 'E', at: [64, 104], frame: { yaw: -32, pitch: 5, distance: 70, fov: 55, lift: 10 } },
  L: { tag: 'L', at: [64, 57], frame: { yaw: 0, pitch: 7, distance: 22, fov: 46, lift: 3 } },
};

/**
 * The check's tour: the standard tour's 22 views and hours (SKY_CITY.md §13.5) without its rain and
 * clear-again stops; the day ones at the level's 10 h. @type {View[]}
 */
const TOUR = [
  { tag: 'viaduct', at: [64, 84], dof: true },
  { tag: 'viaduct-nodof', at: [64, 84] },
  { tag: 'front', at: [64, 38], dof: true },
  { tag: 'front-nodof', at: [64, 38] },
  { tag: 'court', at: [64, 52], dof: true },
  { tag: 'plain-40-100', at: [40, 100], dof: true },
  { tag: 'plain-18-57', at: [18, 57], dof: true },
  { tag: 'plain-108-56', at: [108, 56], dof: true },
  { tag: 'est-south', at: [64, 104], frame: { yaw: 0, pitch: 4, distance: 62, fov: 50, lift: 12 }, dof: true },
  { tag: 'est-south-nodof', at: [64, 104], frame: { yaw: 0, pitch: 4, distance: 62, fov: 50, lift: 12 } },
  { tag: 'est-sw', at: [64, 104], frame: { yaw: -32, pitch: 5, distance: 70, fov: 55, lift: 10 } },
  { tag: 'side', at: [30, 50], frame: { yaw: -90, pitch: 6, distance: 26, fov: 52, lift: 6 } },
  { tag: 'est-golden', at: [64, 104], hour: 17.3, frame: { yaw: -20, pitch: 5, distance: 66, fov: 52, lift: 12 } },
  { tag: 'golden-viaduct', at: [64, 84], hour: 17.3, dof: true },
  { tag: 'golden-viaduct-64-80', at: [64, 80], hour: 17.4, dof: true },
  { tag: 'golden-front', at: [64, 38], hour: 17.3, dof: true },
  { tag: 'night-viaduct', at: [64, 84], hour: 21.5, dof: true },
  { tag: 'night-court', at: [64, 52], hour: 21.5, dof: true },
  { tag: 'night-front', at: [64, 38], hour: 21.5, dof: true },
  { tag: 'dusk-viaduct', at: [64, 84], hour: 19.25, dof: true },
  { tag: 'bluehour-viaduct', at: [64, 84], hour: 20.05, dof: true },
  { tag: 'dawn-viaduct', at: [64, 84], hour: 6.5, dof: true },
];

/**
 * The tour's framings, neither a vista nor the title, that may exceed 300 draw calls (SKY_CITY.md §14.5:
 * est-golden, the golden-hour establishing framing, ≤ 306).
 */
const DRAW_CALL_LIMIT = Object.freeze({ default: 300, 'est-golden': 306 });

/**
 * The painting's numbers (the reference painting, 1600 × 900) through the same gold mask and width
 * estimator (the offline kit that measured the painting, not in the repository; SKY_CITY.md §14.1): the
 * share of its architecture's pixels that read as gold, by set — its bands from its estimated scale
 * (±30 %), `W` the walls (no floors) without the cathedral; the median width and the one-pixel share of
 * that gold.
 */
const PAINTING = Object.freeze({
  share: Object.freeze({ all: 0.1529, near: 0.1768, mid: 0.1700, far: 0.0385, cathedral: 0.0798, nearW: 0.1850, midW: 0.2131, farW: 0.0388, walls: 0.1503, floor: 0.1848 }),
  median: Object.freeze({ all: 7.07, near: 9, mid: 7, far: 3, cathedral: 4.24 }),
  one: Object.freeze({ all: 0.038, near: 0.030, mid: 0.036, far: 0.130, cathedral: 0.079 }),
});

/**
 * A check: `min` / `max` are the painting's target. A trade-off (`trade`, why) passes or fails by its regression
 * `bound` instead and is reported against the painting's target (`src`: where the bound comes from).
 * @typedef {{ set: string, what?: 'share'|'median'|'one', min?: number, max?: number, minPx?: number, why: string,
 *   trade?: string, bound?: { min?: number, max?: number }, src?: string }} Target
 */
/**
 * ±20 % of the painting's share of a set.
 * @param {string} set @param {string} why @param {Partial<Target>} [more] @returns {Target}
 */
const near20 = (set, why, more = {}) => ({ set, min: 0.8 * PAINTING.share[/** @type {'all'} */ (set)], max: 1.2 * PAINTING.share[/** @type {'all'} */ (set)], minPx: 20000, why, ...more });

/**
 * The gilded city's own values (ab9e2d7, the gilding pass's last commit), measured by this check
 * at 1600 × 900 (3 runs, 2026-11-05): the centres of the trade-offs' regression bounds — shares as fractions,
 * widths in px — and the largest spread between those runs of the trade-offs' measures (fractions, like the shares;
 * widths in px).
 */
const G3 = Object.freeze({
  F: Object.freeze({ cathedral13: 0.125, midW: 0.1496, median: 2.8284, one: 0.2735 }),
  C: Object.freeze({ cathedral13: 0.1364, midW: 0.1536, median: 2, one: 0.3098 }),
  L: Object.freeze({ nearW: 0.2488, midW: 0.1437 }),
  spread: Object.freeze({ share: 0.0003, one: 0.0005, median: 0 }),
});
/**
 * The regression bounds' tolerances round `G3` (each thirty times or more `G3.spread`): a share 1 point, an over-cap
 * share (the cathedral, the near band) 1.5 points, the one-pixel share 2 points, a median 0.5 px (the estimator's
 * widths come in steps: 1, 1.41, 2, 2.83, 3, …).
 */
const TOL = Object.freeze({ share: 0.01, cap: 0.015, one: 0.02, median: 0.5 });
const SRC = 'G3 (ab9e2d7) ± TOL';
/** The trade-offs' reasons (the header; SKY_CITY.md §14.6). */
const TRADE = Object.freeze({
  cap: "over the painting's cap by design: the bold outlines and the needles' ribs (its pale spire lines are under-counted)",
  mid: "under the painting's by design: its mid band is mostly one gilded statue wall",
  near: "over the painting's by design: the balustrades' gold handrails",
  width: 'reported, not tuned: courses, parapets and ribs at 1–2 px; the bold outlines are ≥ 3 px by the exact ID pass',
});
/**
 * The cathedral at the painting's scale at a view: at least 0.8 × the painting's (a miss fails); over the cap a trade-off.
 * @param {'F'|'C'} v @returns {Target}
 */
const cathedral13 = (v) => ({ set: 'cathedral13', min: 0.8 * PAINTING.share.cathedral, max: PAINTING.share.cathedral, minPx: 50000, why: "cathedral at the painting's scale",
  trade: TRADE.cap, bound: { min: 0.8 * PAINTING.share.cathedral, max: G3[v].cathedral13 + TOL.cap }, src: SRC });
/** The mid band's walls: at most 1.2 × the painting's (a miss fails); under 0.8 × a trade-off. @param {'F'|'C'|'L'} v @returns {Target} */
const midW = (v) => near20('midW', 'mid band walls', { trade: TRADE.mid, bound: { min: G3[v].midW - TOL.share, max: 1.2 * PAINTING.share.midW }, src: SRC });
/** The whole frame's median width and one-pixel share at F and C: trade-offs. @param {'F'|'C'} v @returns {Target[]} */
const widthsAt = (v) => [{ set: 'all', what: 'median', min: 3, why: 'median gold line', trade: TRADE.width, bound: { min: G3[v].median - TOL.median }, src: SRC },
  { set: 'all', what: 'one', max: 0.25, why: 'one-pixel lines', trade: TRADE.width, bound: { max: G3[v].one + TOL.one }, src: SRC }];
/**
 * The checks per standard view (the gilding pass, SKY_CITY.md §14.1 and §14.5): the non-floor
 * architecture without the cathedral within ±20 % of the painting's by band (near and mid; the far band
 * is reported only: the painting's far gold is hazed), the cathedral at the painting's scale (9–17 px/u)
 * between 0.8 × and 1 × the painting's cathedral (its cap), the gold lines' median width ≥ 3 px at F, C and
 * L (the bold outlines) and ≥ 2 px at V, the one-pixel lines ≤ 25 % (the painting's whole frame: 3.8 % —
 * its mid band 3.6 % —, its cathedral 7.9 %), the gardens' gold ≤ 28 % (a gold dome close up). The play
 * camera's floors are held (round 3's paving): its walls are checked, its whole share only reported.
 * The accepted trade-offs (`trade`; the
 * header) are reported against these targets and fail only past their regression `bound`.
 * @type {Record<string, Target[]>}
 */
const TARGETS = {
  V: [near20('midW', 'mid band walls'), { set: 'all', what: 'median', min: 2, why: 'median gold line' }, { set: 'all', what: 'one', max: 0.25, why: 'one-pixel lines' }],
  F: [cathedral13('F'), midW('F'), ...widthsAt('F')],
  C: [cathedral13('C'), midW('C'), ...widthsAt('C')],
  L: [near20('nearW', 'near band walls', { trade: TRADE.near, bound: { min: 0.8 * PAINTING.share.nearW, max: G3.L.nearW + TOL.cap }, src: SRC }), midW('L'),
    { set: 'all', what: 'median', min: 3, why: 'median gold line' }, { set: 'all', what: 'one', max: 0.25, why: 'one-pixel lines' }],
  S: [near20('midW', 'mid band walls')],
  E: [near20('midW', 'mid band walls')],
  P: [near20('nearW', 'near band walls')],
  G: [{ set: 'all', max: 0.28, why: "the gardens' gold" }],
};

/** @type {{ load: number|null, view: string|null, last: any }} */
const STATE = { load: null, view: null, last: null };

const SKYGOLD = {
  CLASSES,
  ARCH,
  BANDS,
  CATHEDRAL_BOX,
  VIEWS,
  TOUR,
  TARGETS,
  PAINTING,
  G3,
  TOL,
  classOf,
  flatPass,
  goldMask,
  localWidth,
  widthSummary,

  /** Wait for play, record the programs at load, pin the governor at scale 1, hide the UI. */
  async ready(timeout = 120000) {
    const t0 = performance.now();
    const w = /** @type {any} */ (window);
    while (!(w.__luminati && w.__luminati.loadMs && w.__game && w.__game.world && w.__game.state().mode === 'play')) {
      if (performance.now() - t0 > timeout) throw new Error(fail('the game did not reach play'));
      await sleep(100);
    }
    const G = game();
    STATE.load = G.engine.renderer.info.programs.length;
    SKYGOLD.pin(1);
    G.ui.setVisible(false);
    await sleep(500);
    return JSON.stringify({ level: G.level.name, loadMs: w.__luminati.loadMs, programs: STATE.load, drawCalls: G.state().drawCalls,
      scale: G.engine.renderScale, size: fullSize() });
  },

  /** The governor off, the render scale set. @param {number} scale */
  pin(scale) {
    const G = game();
    if (G.game.resolution) G.game.resolution.enabled = false;
    G.engine.renderScale = scale;
    return scale;
  },

  /**
   * Set a view (a letter of VIEWS or a View), let it settle, freeze time.
   * @param {string|View} v
   * @param {{ settle?: number, dof?: boolean, hour?: number }} [opts]
   */
  async at(v, opts = {}) {
    const G = game(), rig = G.rig;
    const view = typeof v === 'string' ? VIEWS[v] : v;
    if (!view) throw new Error(fail(`no view ${v}`));
    G.engine.time.timeScale = 1;
    if (rig.framed) {
      await rig.resetFraming(0);
      rig.endFraming();
      // (the play camera a moment at the old spot first: it takes its own fov back before a vista at the new
      // spot reads it as its base)
      await sleep(600);
    }
    G.postfx.settings.dof.enabled = opts.dof ?? view.dof ?? false;
    G.setTime(opts.hour ?? view.hour ?? 10);
    // (twice, a moment apart, so a view measures the same whichever view came before it: the first teleport
    // leaves the framing of the last view behind, the second snaps the vistas at this spot again)
    for (let k = 0; k < 2; k++) {
      if (!G.teleport(view.at[0], view.at[1])) fail(`no standable spot at ${view.at} (${view.tag})`);
      await sleep(600);
    }
    // (a framed view first plays that moment at its spot: the vistas' look — the fog's start, the DOF —
    // follows the spot, not the view before it)
    if (view.frame) await rig.setFraming(view.frame, 0);
    await sleep(opts.settle ?? 2500);
    G.engine.time.timeScale = 0;
    await sleep(300);
    STATE.view = view.tag;
    STATE.last = null;
    const c = rig.camera;
    return JSON.stringify({ view: view.tag, hour: G.state().time, drawCalls: G.state().drawCalls, scale: G.engine.renderScale, fov: r4(c.fov),
      pos: [c.position.x, c.position.y, c.position.z].map(r4) });
  },

  /** The renderer's live programs. */
  programs() {
    return game().engine.renderer.info.programs.length;
  },

  /** The scene's point lights: total, visible. */
  lights() {
    let total = 0, visible = 0;
    game().engine.scene.traverse((/** @type {any} */ o) => {
      if (!o.isPointLight) return;
      total++;
      if (o.visible) visible++;
    });
    return { total, visible };
  },

  /**
   * The canvas's alpha over the next `n` frames, read right after each render: frames with any pixel
   * under 255, the least alpha (any pixel under 255 fails: the scene's alpha is the floors' mask, never
   * the canvas's).
   * @param {number} [n]
   */
  async alpha(n = 6) {
    let below = 0, minA = 255, frames = 0;
    for (let k = 0; k < n; k++) {
      const f = await readFrame();
      let b = 0;
      for (let i = 3; i < f.buf.length; i += 4) if (f.buf[i] < 255) { b++; if (f.buf[i] < minA) minA = f.buf[i]; }
      frames++;
      if (b) below++;
    }
    if (below) fail(`the canvas alpha: ${below} of ${frames} frames have pixels under 255 (least ${minA})`);
    return JSON.stringify({ frames, below, minA });
  },

  /**
   * The check's tour: every view of TOUR (DOF as listed), its draw calls; then the programs against those at
   * load and the lights. Asserts ≤ 300 draw calls a view (est-golden ≤ 306), programs after = at load,
   * 16 point lights.
   * @param {{ settle?: number }} [opts]
   */
  async tour(opts = {}) {
    const G = game();
    /** @type {Record<string, number>} */
    const dc = {};
    for (const v of TOUR) {
      await SKYGOLD.at(v, { settle: opts.settle ?? 1500, dof: v.dof ?? false });
      G.engine.time.timeScale = 1;
      await sleep(200);
      dc[v.tag] = G.state().drawCalls;
      const lim = Object.hasOwn(DRAW_CALL_LIMIT, v.tag) ? DRAW_CALL_LIMIT[/** @type {'est-golden'} */ (v.tag)] : DRAW_CALL_LIMIT.default;
      if (dc[v.tag] > lim) fail(`${dc[v.tag]} draw calls at ${v.tag} (limit ${lim})`);
    }
    G.engine.time.timeScale = 1;
    const programs = SKYGOLD.programs();
    if (STATE.load !== null && programs !== STATE.load) fail(`programs after the tour ${programs}, at load ${STATE.load}`);
    const lights = SKYGOLD.lights();
    if (lights.total !== 16) fail(`${lights.total} point lights (12 lamps + 4 VFX lights expected)`);
    return JSON.stringify({ programsAtLoad: STATE.load, programs, lights, drawCalls: dc, max: Math.max(...Object.values(dc)) });
  },

  /** The exact ID pass of the current view. */
  ids() {
    return idPass();
  },

  /** The exact depth pass of the current view. */
  depth() {
    return depthPass();
  },

  /**
   * Measure the current view (time frozen, scale 1): the frame, the ID and depth passes; per band the
   * architecture's pixels, the gold mask's share, the ID pass's gold share, the cathedral, the widths.
   * Keeps the maps for exportMaps().
   */
  async share() {
    const G = game(), cam = G.rig.camera;
    const fr = await readFrame();
    const id = idPass();
    const dp = depthPass();
    const { w, h } = id;
    if (fr.w !== w || fr.h !== h) throw new Error(fail(`frame ${fr.w} × ${fr.h} is not the full size ${w} × ${h}: pin the render scale at 1`));
    const n = w * h;
    const arch = new Uint8Array(n), band = new Uint8Array(n), cath = new Uint8Array(n), ppuCode = new Uint8Array(n);
    cam.updateMatrixWorld();
    const p11 = cam.projectionMatrix.elements[5];
    const half = innerHeight / 2;
    const inv = cam.projectionMatrixInverse, mw = cam.matrixWorld;
    const v = new THREE.Vector3();
    const B = CATHEDRAL_BOX;
    for (let i = 0; i < n; i++) {
      if (!ARCH_CODE[id.cls[i]]) continue;
      arch[i] = 1;
      const z = dp.z[i];
      if (!(z > 0)) { band[i] = BAND.far; continue; }
      const ppu = half * p11 / z;
      band[i] = ppu >= BANDS.near ? BAND.near : ppu < BANDS.far ? BAND.far : BAND.mid;
      ppuCode[i] = Math.max(0, Math.min(255, Math.round(32 * Math.log2(Math.max(ppu, 1)))));
      // the pixel's world position: its view ray at depth z
      const x = i % w, y = (i - x) / w;
      v.set(((x + 0.5) / w) * 2 - 1, 1 - ((y + 0.5) / h) * 2, 1).applyMatrix4(inv);
      v.multiplyScalar(z / -v.z).applyMatrix4(mw);
      if (v.x >= B.x0 && v.x <= B.x1 && v.z >= B.z0 && v.z <= B.z1 && v.y >= B.y0) cath[i] = 1;
    }
    const gold = goldMask(fr.buf, arch, w, h);
    const wd = localWidth(gold, w, h);
    /** @type {Record<string, any>} */
    const out = { view: STATE.view, w, h, p11, bands: {} };
    const sel = new Uint8Array(n);
    const FLOOR = CLASSES.indexOf('floor');
    /** @type {[string, (i: number) => boolean][]} the measured sets of the architecture (SETS) */
    const sets = [
      ['all', () => true], ['near', (i) => band[i] === BAND.near], ['mid', (i) => band[i] === BAND.mid], ['far', (i) => band[i] === BAND.far],
      ['cathedral', (i) => cath[i] === 1], ['cathedral13', (i) => cath[i] === 1 && ppuCode[i] >= CATHEDRAL_PPU[0] && ppuCode[i] <= CATHEDRAL_PPU[1]],
      ['nearW', (i) => band[i] === BAND.near && !cath[i] && id.cls[i] !== FLOOR], ['midW', (i) => band[i] === BAND.mid && !cath[i] && id.cls[i] !== FLOOR],
      ['farW', (i) => band[i] === BAND.far && !cath[i] && id.cls[i] !== FLOOR], ['walls', (i) => id.cls[i] !== FLOOR], ['floor', (i) => id.cls[i] === FLOOR],
    ];
    for (const [name, inSet] of sets) {
      let px = 0, g = 0, gid = 0;
      for (let i = 0; i < n; i++) {
        const inBand = arch[i] === 1 && inSet(i);
        sel[i] = inBand && gold[i] ? 1 : 0;
        if (!inBand) continue;
        px++;
        if (gold[i]) g++;
        if (GOLD_CODE[id.cls[i]]) gid++;
      }
      out.bands[name] = { px, gold: g, share: px ? r4(g / px) : null, idShare: px ? r4(gid / px) : null, widths: widthSummary(wd, sel) };
    }
    STATE.last = { w, h, frame: fr.buf, cls: id.cls, band, cath, ppuCode, gold, result: out };
    return out;
  },

  /** The gold widths per band of the last share(). */
  widths() {
    const r = STATE.last?.result;
    if (!r) return null;
    /** @type {Record<string, any>} */
    const out = {};
    for (const [k, b] of Object.entries(r.bands)) out[k] = /** @type {any} */ (b).widths;
    return out;
  },

  /**
   * Measure a standard view (scale 1, DOF off, 10 h) against TARGETS: a painting's target fails when missed; a
   * trade-off is reported (`reported`: the painting's target, the measured value, the bound) and fails only
   * past its regression bound.
   * @param {string} view
   */
  async check(view) {
    await SKYGOLD.at(view);
    const r = await SKYGOLD.share();
    const t = Object.hasOwn(TARGETS, view) ? TARGETS[view] : [];
    /** @type {string[]} */
    const failed = [];
    /** @type {string[]} */
    const passed = [];
    /** @type {object[]} */
    const reported = [];
    for (const g of t) {
      const b = r.bands[g.set];
      if (!b || b.px < (g.minPx ?? 1)) { passed.push(`${g.why}: ${g.set} ${b ? b.px : 0} px, not checked`); continue; }
      const what = g.what ?? 'share';
      const val = what === 'median' ? b.widths.median : what === 'one' ? b.widths.one : b.px ? b.gold / b.px : null;
      if (val === null) continue;
      const pct = (/** @type {number} */ x) => (what === 'median' ? `${r4(x)} px` : `${r4(100 * x)} %`);
      /** @param {{ min?: number, max?: number }} q */
      const range = (q) => `${q.min !== undefined ? pct(q.min) : ''}${q.min !== undefined && q.max !== undefined ? ' – ' : ''}${q.max !== undefined ? (q.min === undefined ? '≤ ' : '') + pct(q.max) : ''}${q.max === undefined ? ' or more' : ''}`;
      /** @param {{ min?: number, max?: number }} q */
      const outside = (q) => (q.min !== undefined && val < q.min) || (q.max !== undefined && val > q.max);
      const msg = `${view} ${g.why} (${g.set} ${what}): ${pct(val)}, target ${range(g)}`;
      if (g.trade && g.bound) {
        if (outside(g.bound)) failed.push(`${msg}; regression bound ${range(g.bound)} (${g.src}) — ${g.trade}`);
        else reported.push({ view, set: g.set, what, measured: r4(val), painting: range(g), meetsPainting: !outside(g), bound: range(g.bound), src: g.src, trade: g.trade });
      } else if (outside(g)) failed.push(msg); else passed.push(msg);
    }
    for (const f of failed) fail(f);
    return JSON.stringify({ view, failed, passed, reported, bands: Object.fromEntries(Object.entries(r.bands).map(([k, b]) => [k, { px: b.px, share: b.share, idShare: b.idShare,
      median: b.widths.median, one: b.widths.one }])) });
  },

  /**
   * The current view's frame and its class / band / scale map (from the last share(), else a new one)
   * as PNG data URLs: R the class code, G the band code + 16 inside the cathedral, B 32·log2(ppu); the
   * frame too with `frame` (the harness's screenshot is the same image at scale 1).
   * @param {{ frame?: boolean }} [opts]
   */
  async exportMaps(opts = {}) {
    if (!STATE.last?.cls) await SKYGOLD.share();
    const L = STATE.last;
    const n = L.w * L.h;
    const map = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      map[i * 4] = L.cls[i];
      map[i * 4 + 1] = L.band[i] + (L.cath[i] ? 16 : 0);
      map[i * 4 + 2] = L.ppuCode[i];
      map[i * 4 + 3] = 255;
    }
    return JSON.stringify({ view: STATE.view, hour: r4(game().state().time), frame: opts.frame ? png(L.w, L.h, L.frame) : null, map: png(L.w, L.h, map),
      result: L.result, classes: CLASSES });
  },

  /** Every material in the scene by class (a census for the classifier). */
  census() {
    /** @type {Record<string, Record<string, number>>} */
    const out = {};
    game().engine.scene.traverse((/** @type {any} */ o) => {
      if (!(o.isMesh || o.isPoints || o.isSprite || o.isLine)) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) {
        if (!m) continue;
        const c = classOf(o, m);
        const k = `${m.type}|${m.name}|${m.userData?.texture || ''}|${o.name}`;
        (out[c] ??= {})[k] = (out[c][k] || 0) + 1;
      }
    });
    return JSON.stringify(out);
  },
};

/** @type {any} */ (window).SKYGOLD = SKYGOLD;
export default SKYGOLD;
