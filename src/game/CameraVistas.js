/**
 * CameraVistas — the dynamic camera (docs/contracts/SKY_CITY.md §4.7, §6.8): a level's `vista`
 * markers, rectangles where the play camera takes another framing — a lower pitch, a look-at
 * point raised above the player, a wider field of view, a yaw offset, a longer or shorter
 * distance, a crisper depth of field — so a grand view opens where the level is grand (a viaduct
 * toward a cathedral, the cathedral's front) or the camera tips steeply down at a lookout over the
 * void. Any level may use them; a level without one gets none of this (`createCameraVistas` →
 * null: Game calls nothing).
 *
 * **Weights.** A vista weighs 1 inside its rectangle and falls off to 0 across `blend` units
 * outside it (smoothstep over the distance to the rectangle: round corners; `blend` 0 — a hard
 * edge), times 0 while the player stands at or below its `minY` (when given) or, on a level with a
 * story, while its `when` / `unless` say it is not there. Weights summing above 1 are normalised;
 * the level's own framing fills the rest. So between two vistas whose bands do not meet the level's
 * framing comes back for a moment (the pitch rises and falls again); two vistas whose facing edges
 * are `b` apart, each with `blend` `b`, cross-fade exactly — their weights sum to 1 all across the
 * gap (smoothstep(t) + smoothstep(1 − t) = 1).
 *
 * **The blended framing.** The base is the level's framing as Game sets it this frame — the pitch
 * target (`environment.camera` / `highGround`), `game.camera.distance`, lift 0, the camera's fov
 * (28), yaw offset 0, the depth of field's `maxBlur` — and each vista pulls its own values in by
 * its weight (a field left null is the base's). Every vista's weight is eased (two first-order
 * stages of 0.55 s: a smooth start and stop, ≈ 1.2 s to 63 %, frame-rate independent), so the
 * camera glides between framings and back to the base exactly. A teleport between two frames (the
 * rig snaps then too) snaps the weights, and so does `snap()` (Game's glide out of a title camera's
 * look: the rig is left to ease).
 *
 * **What it writes** (every play frame from `Game._updatePlayCamera`, after the base pitch target,
 * only while some vista has weight — never in photo mode or while a story framing owns the camera:
 * Game does not call it then): the rig's `pitchTarget`, `distanceScale` (the blended distance over
 * the level's: the player's zoom still scales it), `lift`, `yawOffset` (Q / E still turn), the
 * camera's fov; the fog start (the blended distance − 7, as Game's own); the depth of field's
 * `maxBlur` (its base × the blended `dof`) and `tiltCenter` (the tilt-shift's sharp band follows the
 * player down the screen when the look-at point is lifted). When no vista has weight any more it
 * writes the base values back once, exactly, and touches nothing until one has weight again (the
 * base fov, lift, blur and tilt centre are read when a vista takes hold). `dispose()` gives
 * everything back the same way.
 *
 * Level data is untrusted: rectangles and numbers are read as finite numbers, clamped to the
 * catalog's ranges (ObjectCatalog `vista`), at most `MAX_VISTAS` of them.
 *
 * @import { Game } from './Game.js'
 * @import { Level, LevelObject } from '../engine/level/types.js'
 */
import { clamp, damp, DEG2RAD } from '../engine/utils/math.js';
import { setFogStart } from './AtmosphereFog.js';

/** One easing stage's time constant (s); two in a row give the vistas' glide. */
const EASE = 0.55;
/** A weight this small (both stages) with nothing pulling it is 0: the vista lets go. */
const EPS = 5e-4;
/** At most this many vistas are read from a level (the rest are ignored, with a warning). */
export const MAX_VISTAS = 128;
/** The tilt-shift's sharp band is never moved past these (uv). */
const TILT_RANGE = Object.freeze([0.14, 0.86]);

/**
 * One vista as read from the level: its rectangle (world units), the band it fades over, and the
 * framing it pulls toward — null where it leaves the base's (angles in radians).
 * @typedef {object} Vista
 * @property {string} name   the editor's label
 * @property {number} minX
 * @property {number} maxX
 * @property {number} minZ
 * @property {number} maxZ
 * @property {number} blend  0–30
 * @property {number} minY   −Infinity: any height
 * @property {number|null} pitch     8–80°, radians
 * @property {number|null} distance  8–90
 * @property {number|null} lift      −5…30
 * @property {number|null} fov       16–70°
 * @property {number|null} yaw       −60…60°, radians
 * @property {number|null} dof       0–1.5
 * @property {LevelObject|null} cond  the object, when it carries a `when` / `unless` (a story level tests it)
 */

/** @param {unknown} v @returns {number|null} */
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
/** @param {unknown} v @param {number} lo @param {number} hi @param {number} [k] a factor after the clamp */
const opt = (v, lo, hi, k = 1) => {
  const n = num(v);
  return n === null ? null : clamp(n, lo, hi) * k;
};

/**
 * A level object read as a vista, or null when its rectangle is not four finite numbers.
 * @param {any} o
 * @returns {Vista|null}
 */
function readVista(o) {
  const x0 = num(o.minX);
  const x1 = num(o.maxX);
  const z0 = num(o.minZ);
  const z1 = num(o.maxZ);
  if (x0 === null || x1 === null || z0 === null || z1 === null) return null;
  const minY = num(o.minY);
  const hasCond = (typeof o.when === 'string' && o.when.trim() !== '') || (typeof o.unless === 'string' && o.unless.trim() !== '');
  return {
    name: typeof o.name === 'string' ? o.name.slice(0, 80) : '',
    minX: Math.min(x0, x1),
    maxX: Math.max(x0, x1),
    minZ: Math.min(z0, z1),
    maxZ: Math.max(z0, z1),
    blend: opt(o.blend, 0, 30) ?? 4,
    minY: minY === null ? -Infinity : minY,
    pitch: opt(o.pitch, 8, 80, DEG2RAD),
    distance: opt(o.distance, 8, 90),
    lift: opt(o.lift, -5, 30),
    fov: opt(o.fov, 16, 70),
    yaw: opt(o.yaw, -60, 60, DEG2RAD),
    dof: opt(o.dof, 0, 1.5),
    cond: hasCond ? o : null,
  };
}

/**
 * The weight of one vista at (x, y, z) before normalising: 1 inside, a smoothstep fall-off over
 * `blend` outside, 0 at or below `minY`.
 * @param {Vista} v
 * @param {number} x
 * @param {number} y
 * @param {number} z
 */
function weightAt(v, x, y, z) {
  if (!(y > v.minY)) return 0;
  const dx = Math.max(v.minX - x, 0, x - v.maxX);
  const dz = Math.max(v.minZ - z, 0, z - v.maxZ);
  if (dx === 0 && dz === 0) return 1;
  const b = v.blend;
  if (!(b > 0) || dx >= b || dz >= b) return 0;
  const d = Math.sqrt(dx * dx + dz * dz);
  if (d >= b) return 0;
  const t = d / b;
  return 1 - t * t * (3 - 2 * t);
}

/** The camera's fov (degrees), its projection updated only when it changes. @param {import('three').PerspectiveCamera} cam @param {number} v */
function setFov(cam, v) {
  if (!Number.isFinite(v) || Math.abs(cam.fov - v) < 1e-9) return;
  cam.fov = v;
  cam.updateProjectionMatrix();
}

/**
 * A level's camera vistas (see the module comment). Made by `createCameraVistas`; Game calls
 * `apply` every play frame and `dispose` when the level is left.
 */
export class CameraVistas {
  /**
   * @param {Game} game read lazily: the rig and the post stack may not exist yet
   * @param {Vista[]} list
   */
  constructor(game, list) {
    this.game = game;
    /** @type {readonly Vista[]} */
    this.list = Object.freeze(list.slice());
    const n = list.length;
    /** The weights the vistas are pulled toward this frame (normalised). */
    this._target = new Float64Array(n);
    /** The first easing stage. */
    this._stage = new Float64Array(n);
    /** The weights in use (the second stage). */
    this._weight = new Float64Array(n);
    /**
     * The base values while a vista has weight (read when one takes hold), else null.
     * @type {null | { fov: number, lift: number, blur: number|null, tilt: number|null }}
     */
    this._held = null;
    /** The engine frame and the player's position of the last `apply` (a teleport snaps). */
    this._lastFrame = -2;
    this._lastX = 0;
    this._lastZ = 0;
    /** The next `apply` takes the weights to their targets at once (`snap`). */
    this._snapNext = false;
    /** How much of the view is the vistas' now (Σ of the weights in use, 0–1). */
    this.weight = 0;
  }

  /**
   * The next `apply` puts every vista's weight at its target at once — where the player stands
   * then — as a teleport does, but leaves the rig's pitch to ease (the camera did not jump): the
   * glide out of a title camera's look (Game `_beginTitleGlide`) blends the title's view over the
   * spawn vista's final framing, never over its ease-in.
   */
  snap() {
    this._snapNext = true;
  }

  /**
   * One play frame: ease the vistas' weights toward where the player stands and write the blended
   * framing (or, once no vista has weight, the base values back once).
   * @param {number} dt the frame's seconds
   * @param {{ x: number, y: number, z: number }} playerPos
   */
  apply(dt, playerPos) {
    const g = this.game;
    const rig = g.rig;
    if (!rig || !playerPos) return;
    const x = playerPos.x;
    const y = playerPos.y;
    const z = playerPos.z;
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    const h = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 1) : 0;
    const list = this.list;
    const n = list.length;
    const T = this._target;
    const A = this._stage;
    const E = this._weight;

    // ---- where the player stands: each vista's weight, normalised above 1
    const story = g.story ?? null;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const v = list[i];
      let w = weightAt(v, x, y, z);
      // (a story level: a vista whose `when` / `unless` says it is not there weighs nothing)
      if (w > 0 && v.cond && story && !story.present(v.cond)) w = 0;
      T[i] = w;
      sum += w;
    }
    if (sum > 1) for (let i = 0; i < n; i++) T[i] /= sum;

    // ---- a teleport between two frames snaps the weights (the rig snaps its own values then), and
    // so does `snap` (the rig's left to ease)
    const frame = g.engine?.time?.frame ?? -1;
    const snapDist = Number.isFinite(rig.autoSnapDistance) ? rig.autoSnapDistance : 8;
    const jump = frame === this._lastFrame + 1 && Math.hypot(x - this._lastX, z - this._lastZ) > snapDist;
    const snap = jump || this._snapNext;
    this._snapNext = false;
    this._lastFrame = frame;
    this._lastX = x;
    this._lastZ = z;

    // ---- ease: two first-order stages (a smooth start and stop)
    const k = damp(1 / EASE, h);
    let total = 0;
    for (let i = 0; i < n; i++) {
      const t = T[i];
      if (snap) {
        A[i] = t;
        E[i] = t;
      } else {
        A[i] += (t - A[i]) * k;
        E[i] += (A[i] - E[i]) * k;
        if (t === 0 && A[i] < EPS && E[i] < EPS) {
          A[i] = 0;
          E[i] = 0;
        }
      }
      total += E[i];
    }
    this.weight = Math.min(1, total);
    if (total <= 0) {
      if (this._held) {
        this._release();
        // (a teleport out of a vista: the rig's snap took the vista's pitch — the base's at once)
        if (jump) rig.pitch = clamp(rig.pitchTarget, rig.minPitch, rig.maxPitch);
      }
      return;
    }
    const B = this._held ?? this._hold();

    // ---- the blended framing: the base, each vista pulling its own values in by its weight
    const D = g.camera.distance;
    const basePitch = rig.pitchTarget;
    let pitch = basePitch;
    let dist = D;
    let lift = B.lift;
    let fov = B.fov;
    let yaw = 0;
    let dof = 1;
    for (let i = 0; i < n; i++) {
      const e = E[i];
      if (e === 0) continue;
      const v = list[i];
      if (v.pitch !== null) pitch += e * (v.pitch - basePitch);
      if (v.distance !== null) dist += e * (v.distance - D);
      if (v.lift !== null) lift += e * (v.lift - B.lift);
      if (v.fov !== null) fov += e * (v.fov - B.fov);
      if (v.yaw !== null) yaw += e * v.yaw;
      if (v.dof !== null) dof += e * (v.dof - 1);
    }

    // ---- write it
    const scale = dist / D;
    rig.pitchTarget = pitch;
    rig.distanceScale = scale;
    rig.lift = lift;
    rig.yawOffset = yaw;
    setFov(rig.camera, fov);
    // (a teleport: the pitch there at once too — the rig's own snap took the pitch target it had)
    if (jump) rig.pitch = clamp(pitch, rig.minPitch, rig.maxPitch);
    // the fog starts short of the framing distance, as Game's (the player's zoom: Weather's zoomFog)
    setFogStart(dist - 7);
    const S = g.postfx?.settings?.dof;
    if (S) {
      if (B.blur !== null) S.maxBlur = B.blur * Math.max(0, dof);
      if (B.tilt !== null) {
        // the look-at point lifted: the player sits lower on the screen — the tilt-shift's sharp
        // band follows it there (uv.y from the bottom; the chest's offset from the screen centre)
        const p = rig.pitch;
        const dEff = Math.max(1, rig.distance * scale + lift * Math.sin(p));
        const half = Math.tan(clamp(fov, 1, 170) * DEG2RAD * 0.5);
        const off = (0.5 * (lift - B.lift) * Math.cos(p)) / (dEff * half);
        S.tiltCenter = clamp(B.tilt - off, TILT_RANGE[0], TILT_RANGE[1]);
      }
    }
  }

  /**
   * A vista takes hold: the base values it eases from (and gives back) — the camera's fov, the
   * rig's lift, the depth of field's blur and tilt centre as they are now.
   * @returns {NonNullable<CameraVistas['_held']>}
   */
  _hold() {
    const g = this.game;
    const S = g.postfx?.settings?.dof;
    this._held = {
      fov: g.rig.camera.fov,
      lift: Number.isFinite(g.rig.lift) ? g.rig.lift : 0,
      blur: S && Number.isFinite(S.maxBlur) ? S.maxBlur : null,
      tilt: S && Number.isFinite(S.tiltCenter) ? S.tiltCenter : null,
    };
    return this._held;
  }

  /** No vista has weight (or the level is left): the base values back, exactly. */
  _release() {
    const g = this.game;
    const B = this._held;
    this._held = null;
    this.weight = 0;
    const rig = g.rig;
    if (!B || !rig) return;
    rig.distanceScale = 1;
    rig.yawOffset = 0;
    if (rig.framed) {
      // (defensive: a framing going on gives back what the camera had when it began — this
      // vista's lift and fov; it gives the base back instead)
      const saved = rig._fr?.saved;
      if (saved) {
        saved.lift = B.lift;
        saved.fov = B.fov;
      }
    } else {
      rig.lift = B.lift;
      setFov(rig.camera, B.fov);
    }
    if (g.camera) setFogStart(g.camera.distance - 7);
    const S = g.postfx?.settings?.dof;
    if (S) {
      if (B.blur !== null) S.maxBlur = B.blur;
      if (B.tilt !== null) S.tiltCenter = B.tilt;
    }
  }

  /**
   * For scripts and tests (`__game.game.vistas.info()`): the vistas, their weights now and the
   * weights they are pulled toward, whether they hold the camera.
   * @returns {{ count: number, held: boolean, weight: number,
   *   vistas: { name: string, weight: number, target: number }[] }}
   */
  info() {
    return {
      count: this.list.length,
      held: !!this._held,
      weight: this.weight,
      vistas: this.list.map((v, i) => ({ name: v.name, weight: this._weight[i], target: this._target[i] })),
    };
  }

  /** The level is left: everything the vistas changed back to the base (nothing when none held). */
  dispose() {
    if (this._held) this._release();
    this._target.fill(0);
    this._stage.fill(0);
    this._weight.fill(0);
    this._lastFrame = -2;
    this._snapNext = false;
  }
}

/**
 * The level's camera vistas (its `vista` markers, SKY_CITY.md §4.7), or null when it has none —
 * Game then calls nothing and the camera is the level's as before. Reads nothing of the game yet
 * (`Game._applyLevel` makes it before the rig exists on the first level).
 * @param {Game} game
 * @param {Level} level
 * @returns {CameraVistas|null}
 */
export function createCameraVistas(game, level) {
  const objects = Array.isArray(level?.objects) ? level.objects : [];
  /** @type {Vista[]} */
  const list = [];
  let skipped = 0;
  for (const o of objects) {
    if (!o || typeof o !== 'object' || o.type !== 'vista') continue;
    const v = readVista(o);
    if (!v) skipped++;
    else if (list.length < MAX_VISTAS) list.push(v);
    else skipped++;
  }
  if (skipped) console.warn(`[Luminati] camera vistas: ${skipped} vista marker(s) ignored (no rectangle, or more than ${MAX_VISTAS})`);
  return list.length ? new CameraVistas(game, list) : null;
}
