import { registerTextureSet } from '../pixel/Textures.js';
import { DERGAH_TEXTURE_NAMES } from '../pixel/textures/names.js';
import { dergahTextures } from '../pixel/textures/dergah.js';

/**
 * DergahKitParts — procedural 3D builders and textures for the Yunus Emre Anatolian Dergâh demo.
 *
 * @import { PropFactory, PropResult } from './Props.js'
 * @import { DergahKitParts } from './DergahKit.js'
 */

const num = (v, def, min, max) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : def;
};

/**
 * Hand-woven Anatolian kilim with cream tassels; registers a `'carpet'` walkSurface so footsteps
 * over the kilim play softly and muffled.
 * @param {PropFactory} f
 * @param {number} x @param {number} y @param {number} z
 * @param {{ width?: number, length?: number, style?: string, fringe?: boolean, rotation?: number, seed?: number }} [opts]
 * @returns {PropResult}
 */
export function buildKilim(f, x, y, z, opts = {}) {
  const rng = f.rng('kilim', x, z, opts.seed);
  const W = num(opts.width, 2.6, 1, 8);
  const L = num(opts.length, 3.8, 1, 10);
  const rot = opts.rotation ?? 0;
  const flat = { userData: { castShadow: false } };
  const b = f.builder();
  const tex = opts.style === 'runner' ? 'kilim_runner' : 'kilim_anatolian';
  const mat = b.mat(tex, flat);
  const T = 0.026;
  const hw = W / 2;
  const hl = L / 2;
  b.box(mat, [W, T, L], { at: [0, T / 2, 0], faces: { ny: false } });
  if (opts.fringe !== false) {
    const lin = b.mat('linen', flat);
    for (const sz of [-1, 1]) {
      for (let px = -hw + 0.06; px < hw - 0.06; px += 0.13) {
        const len = 0.11 + rng.range(0, 0.05);
        const z0 = sz * hl;
        const z1 = sz * (hl + len);
        const pts = sz > 0
          ? [[px, 0.009, z1], [px + 0.06, 0.009, z1], [px + 0.06, 0.009, z0], [px, 0.009, z0]]
          : [[px, 0.009, z0], [px + 0.06, 0.009, z0], [px + 0.06, 0.009, z1], [px, 0.009, z1]];
        b.quad(lin, pts, [[0, 0], [0.06, 0], [0.06, len], [0, len]], { color: [0.95, 0.9, 0.8] });
      }
    }
  }
  const group = f.finish(b, 'kilim', x, y, z, rot);
  const c = Math.abs(Math.cos(rot));
  const s = Math.abs(Math.sin(rot));
  const rx = hw * c + hl * s;
  const rz = hw * s + hl * c;
  return f.result(group, {
    colliders: [],
    walkRects: [{
      minX: x - rx, maxX: x + rx, minZ: z - rz, maxZ: z + rz,
      y: y + 0.01,
      ground: 'carpet',
    }],
  });
}

/**
 * White sheepskin fleece (`beyaz koyun postu`) where Taptuk Emre sits cross-legged.
 * Layered organic rounded slabs so it reads unmistakably as soft wool fleece.
 * @param {PropFactory} f
 * @param {number} x @param {number} y @param {number} z
 * @param {{ width?: number, length?: number, rotation?: number }} [opts]
 * @returns {PropResult}
 */
export function buildSheepskin(f, x, y, z, opts = {}) {
  const W = num(opts.width, 1.35, 0.8, 2.6);
  const L = num(opts.length, 1.65, 0.9, 3.0);
  const flat = { userData: { castShadow: false } };
  const b = f.builder();
  const wool = b.mat('sheepskin_wool', flat);
  // main organic fleece body + four corner hide lobes + fluffy center cushion
  b.box(wool, [W * 0.88, 0.055, L * 0.82], { at: [0, 0.028, 0], faces: { ny: false } });
  b.box(wool, [W * 0.66, 0.075, L * 0.64], { at: [0, 0.042, 0], faces: { ny: false } });
  for (const [ox, oz] of [[-0.42, -0.36], [0.42, -0.36], [-0.44, 0.36], [0.44, 0.36]]) {
    b.box(wool, [W * 0.28, 0.04, L * 0.26], { at: [ox * W, 0.02, oz * L], faces: { ny: false } });
  }
  b.box(wool, [W * 0.36, 0.04, L * 0.22], { at: [0, 0.02, -L * 0.46], faces: { ny: false } });
  const group = f.finish(b, 'sheepskin', x, y, z, opts.rotation ?? 0);
  return f.result(group, { colliders: [] });
}

/**
 * Carved Anatolian wooden folding lectern (`ahşap rahle`).
 * When `opts.tasbih` is true, renders the dark wooden tasbih loop laid respectfully on the surface.
 * @param {PropFactory} f
 * @param {number} x @param {number} y @param {number} z
 * @param {{ rotation?: number, tasbih?: boolean }} [opts]
 * @returns {PropResult}
 */
export function buildRahle(f, x, y, z, opts = {}) {
  const b = f.builder();
  const wood = b.mat('dergah_beam');
  const trim = b.mat('furniture_wood');
  // X-frame folding legs (slanted boards meeting in the middle)
  b.box(wood, [0.46, 0.045, 0.56], { at: [0, 0.22, 0], rot: [0.68, 0, 0] });
  b.box(wood, [0.46, 0.045, 0.56], { at: [0, 0.22, 0], rot: [-0.68, 0, 0] });
  // side decorative rails
  b.box(trim, [0.5, 0.04, 0.06], { at: [0, 0.04, -0.18] });
  b.box(trim, [0.5, 0.04, 0.06], { at: [0, 0.04, 0.18] });
  // upper V-cradle planks
  b.box(trim, [0.48, 0.032, 0.28], { at: [0, 0.39, -0.09], rot: [-0.42, 0, 0] });
  b.box(trim, [0.48, 0.032, 0.28], { at: [0, 0.39, 0.09], rot: [0.42, 0, 0] });
  if (opts.tasbih) {
    const bead = b.mat('wood_crooked');
    const tassel = b.mat('kilim_anatolian');
    // dark wooden tasbih beads resting neatly in a gentle oval on the rahle
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const bx = Math.cos(a) * 0.085;
      const bz = Math.sin(a) * 0.065;
      const by = 0.43 + Math.abs(bz) * 0.28;
      b.box(bead, [0.032, 0.032, 0.032], { at: [bx, by, bz] });
    }
    // imame & short tassel
    b.box(tassel, [0.035, 0.028, 0.09], { at: [0.11, 0.44, 0.02], rot: [0, 0.3, 0] });
  }
  const group = f.finish(b, 'rahle', x, y, z, opts.rotation ?? 0);
  return f.result(group, { colliders: [{ type: 'circle', x, z, r: 0.28 }] });
}

/**
 * Modest Anatolian wooden dergâh door frame & paneled door with iron studs and ring handle.
 * @param {PropFactory} f
 * @param {number} x @param {number} y @param {number} z
 * @param {{ width?: number, height?: number, rotation?: number }} [opts]
 * @returns {PropResult}
 */
export function buildDergahDoor(f, x, y, z, opts = {}) {
  const W = num(opts.width, 1.5, 1.0, 2.4);
  const H = num(opts.height, 2.35, 1.8, 3.2);
  const b = f.builder();
  const frame = b.mat('dergah_beam');
  const door = b.mat('wood_planks_dark');
  const iron = b.mat('stone_wall');
  // side jambs and top lintel
  b.box(frame, [0.18, H, 0.28], { at: [-W / 2 - 0.07, H / 2, 0] });
  b.box(frame, [0.18, H, 0.28], { at: [W / 2 + 0.07, H / 2, 0] });
  b.box(frame, [W + 0.36, 0.22, 0.34], { at: [0, H + 0.09, 0] });
  // heavy wooden plank leaf (slightly recessed)
  b.box(door, [W, H, 0.14], { at: [0, H / 2, 0] });
  // horizontal iron/wood cross-braces
  b.box(frame, [W - 0.06, 0.12, 0.18], { at: [0, 0.45, 0] });
  b.box(frame, [W - 0.06, 0.12, 0.18], { at: [0, H - 0.48, 0] });
  // forged ring handle on interior/exterior faces
  b.box(iron, [0.12, 0.14, 0.22], { at: [W * 0.28, H * 0.48, 0] });
  const group = f.finish(b, 'dergah_door', x, y, z, opts.rotation ?? 0);
  return f.result(group, { colliders: [] });
}

/**
 * Exposed dark walnut ceiling beam spanning high across the dergâh walls (no collider).
 * @param {PropFactory} f
 * @param {number} x @param {number} y @param {number} z
 * @param {{ length?: number, height?: number, thickness?: number, rotation?: number }} [opts]
 * @returns {PropResult}
 */
export function buildCeilingBeam(f, x, y, z, opts = {}) {
  const L = num(opts.length, 12, 2, 24);
  const H = num(opts.height, 4.3, 2.2, 8);
  const T = num(opts.thickness, 0.28, 0.14, 0.5);
  const b = f.builder();
  const beam = b.mat('dergah_beam');
  b.box(beam, [L, T, T], { at: [0, H, 0] });
  // wooden corbel brackets at both ends
  b.box(beam, [0.55, 0.22, T * 0.9], { at: [-L / 2 + 0.28, H - T * 0.85, 0] });
  b.box(beam, [0.55, 0.22, T * 0.9], { at: [L / 2 - 0.28, H - T * 0.85, 0] });
  const group = f.finish(b, 'ceiling_beam', x, y, z, opts.rotation ?? 0);
  return f.result(group, { colliders: [] });
}

/**
 * Coiled hemp rope (`hasır ip / urgan`) resting by the wall.
 * @param {PropFactory} f
 * @param {number} x @param {number} y @param {number} z
 * @param {{ rotation?: number }} [opts]
 * @returns {PropResult}
 */
export function buildRopeCoil(f, x, y, z, opts = {}) {
  const b = f.builder();
  const hemp = b.mat('burlap');
  const dark = b.mat('wood_straight');
  // 3 stacked concentric rope rings
  for (let layer = 0; layer < 3; layer++) {
    const ly = 0.06 + layer * 0.095;
    const rad = 0.26 - layer * 0.015;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.box(hemp, [0.16, 0.085, 0.1], {
        at: [Math.cos(a) * rad, ly, Math.sin(a) * rad],
        rot: [0, -a + Math.PI / 2, 0],
      });
    }
  }
  // loose tail of rope
  b.box(dark, [0.07, 0.06, 0.34], { at: [0.22, 0.035, 0.16], rot: [0, 0.45, 0] });
  const group = f.finish(b, 'rope_coil', x, y, z, opts.rotation ?? 0);
  return f.result(group, { colliders: [] });
}

/**
 * Anatolian woodcutter's axe (`balta`) leaning neatly against the wall beside the rope.
 * @param {PropFactory} f
 * @param {number} x @param {number} y @param {number} z
 * @param {{ rotation?: number }} [opts]
 * @returns {PropResult}
 */
export function buildWoodAxe(f, x, y, z, opts = {}) {
  const b = f.builder();
  const handle = b.mat('furniture_wood');
  const iron = b.mat('stone_wall');
  const edge = b.mat('stone_tiles');
  // wooden haft leaning slightly against wall
  b.box(handle, [0.065, 0.92, 0.07], { at: [0, 0.45, 0], rot: [-0.22, 0, 0.06] });
  // forged iron axe head + brighter sharpened bit
  b.box(iron, [0.11, 0.18, 0.26], { at: [0.02, 0.78, 0.04], rot: [-0.22, 0, 0.06] });
  b.box(edge, [0.05, 0.21, 0.11], { at: [0.03, 0.78, 0.18], rot: [-0.22, 0, 0.06] });
  const group = f.finish(b, 'wood_axe', x, y, z, opts.rotation ?? 0);
  return f.result(group, { colliders: [] });
}

/**
 * Firewood log bundle in the forest:
 * - `kind: 'straight'` (`düz odun`): clean, straight, true oak timber logs
 * - `kind: 'crooked'` (`eğri odun`): gnarled, bent, twisted multi-segment branches
 * @param {PropFactory} f
 * @param {number} x @param {number} y @param {number} z
 * @param {{ kind?: 'straight'|'crooked'|string, rotation?: number, seed?: number }} [opts]
 * @returns {PropResult}
 */
export function buildWoodLog(f, x, y, z, opts = {}) {
  const b = f.builder();
  const crooked = opts.kind === 'crooked';
  if (crooked) {
    const bark = b.mat('wood_crooked');
    // clearly bent, zig-zagging gnarly crooked branches
    b.box(bark, [0.72, 0.17, 0.17], { at: [-0.36, 0.11, -0.1], rot: [0.12, 0.42, 0.08] });
    b.box(bark, [0.68, 0.16, 0.16], { at: [0.22, 0.18, 0.16], rot: [-0.15, -0.62, 0.22] });
    b.box(bark, [0.52, 0.13, 0.13], { at: [0.58, 0.24, -0.14], rot: [0.2, 0.75, -0.18] });
    // jutting side knot & crooked twig sticking up
    b.box(bark, [0.45, 0.11, 0.11], { at: [-0.08, 0.34, 0.02], rot: [0.3, -0.25, 0.72] });
    b.box(bark, [0.36, 0.09, 0.09], { at: [0.28, 0.38, 0.22], rot: [-0.4, 0.5, -0.65] });
  } else {
    const bark = b.mat('wood_straight');
    const heart = b.mat('wood_planks');
    // three clean, perfectly straight, parallel oak logs
    for (const [oz, oy, w] of [[-0.14, 0.11, 1.32], [0.14, 0.11, 1.28], [0, 0.27, 1.24]]) {
      b.box(bark, [w, 0.18, 0.18], { at: [0, oy, oz] });
      // clean light-colored cut end caps
      b.box(heart, [0.03, 0.14, 0.14], { at: [-w / 2 - 0.01, oy, oz] });
      b.box(heart, [0.03, 0.14, 0.14], { at: [w / 2 + 0.01, oy, oz] });
    }
  }
  const group = f.finish(b, 'wood_log', x, y, z, opts.rotation ?? 0);
  return f.result(group, { colliders: [] });
}

/**
 * Courtyard firewood rack (`avlu odunluğu`) where Yunus places the gathered wood.
 * `opts.filled`: 'none' | 'straight' | 'crooked'
 * @param {PropFactory} f
 * @param {number} x @param {number} y @param {number} z
 * @param {{ filled?: string, rotation?: number }} [opts]
 * @returns {PropResult}
 */
export function buildWoodpileDrop(f, x, y, z, opts = {}) {
  const b = f.builder();
  const post = b.mat('dergah_beam');
  const stone = b.mat('dergah_stone');
  // low stone hearth-pad + four timber posts
  b.box(stone, [2.1, 0.1, 1.15], { at: [0, 0.05, 0] });
  for (const sx of [-0.92, 0.92]) {
    for (const sz of [-0.42, 0.42]) {
      b.box(post, [0.12, 0.95, 0.12], { at: [sx, 0.52, sz] });
    }
    b.box(post, [0.12, 0.1, 0.96], { at: [sx, 0.92, 0] });
  }
  const filled = opts.filled ?? 'none';
  if (filled === 'straight') {
    const bark = b.mat('wood_straight');
    const heart = b.mat('wood_planks');
    for (let row = 0; row < 3; row++) {
      for (let col = -2; col <= 2; col++) {
        const y0 = 0.2 + row * 0.18;
        const z0 = col * 0.16;
        b.box(bark, [1.58, 0.16, 0.15], { at: [0, y0, z0] });
        b.box(heart, [0.03, 0.12, 0.12], { at: [-0.8, y0, z0] });
        b.box(heart, [0.03, 0.12, 0.12], { at: [0.8, y0, z0] });
      }
    }
  } else if (filled === 'crooked') {
    const bark = b.mat('wood_crooked');
    const straight = b.mat('wood_straight');
    b.box(straight, [1.45, 0.16, 0.16], { at: [0, 0.2, -0.15] });
    b.box(bark, [1.3, 0.16, 0.16], { at: [-0.1, 0.28, 0.12], rot: [0.1, 0.35, 0.18] });
    b.box(bark, [1.1, 0.15, 0.15], { at: [0.15, 0.46, -0.05], rot: [-0.15, -0.45, -0.22] });
    b.box(bark, [0.95, 0.13, 0.13], { at: [-0.08, 0.62, 0.18], rot: [0.22, 0.55, 0.28] });
  }
  const group = f.finish(b, 'woodpile_drop', x, y, z, opts.rotation ?? 0);
  return f.result(group, { colliders: f.boxColliders(group, -1.05, 1.05, -0.58, 0.58) });
}

/** @type {DergahKitParts|null} */
let parts = null;

/** @returns {DergahKitParts} */
export function assembleDergahKit() {
  if (parts) return parts;
  registerTextureSet(dergahTextures, DERGAH_TEXTURE_NAMES);
  parts = Object.freeze({
    buildSheepskin,
    buildRahle,
    buildKilim,
    buildDergahDoor,
    buildCeilingBeam,
    buildRopeCoil,
    buildWoodAxe,
    buildWoodLog,
    buildWoodpileDrop,
  });
  return parts;
}
