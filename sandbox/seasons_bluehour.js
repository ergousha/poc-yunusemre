/**
 * The hub's blue hour (The Bells of Evermere, KNOWN_ISSUES EVM-04, docs/design/SEASONS_LOOK.md §7,
 * §10): how much warm lamplight the frame keeps. Imported by `sandbox/seasons.bluehour.json` on
 * game.html (it travels to Evermere at 19.9 under snow, like `seasons.hub.json`).
 *
 * - `warmStats({ near })`: one frame drawn and read back from the canvas (the WebGL frame only — the
 *   DOM UI is not in it): the share of **warm** pixels over the whole frame and within `near` u of
 *   the lamps in view (the lampposts, the braziers, the lit lanterns, the belfry's lantern: discs on
 *   the ground, projected), the frame's luminance percentiles, and the share of cold (blue) pixels.
 *   A pixel is warm when its hue lies between 12° and 62° (amber to straw), its HSV saturation is
 *   ≥ 0.2 and its value ≥ 0.2 (sRGB, after the grade); cold when its hue is 190°–260° at the same
 *   saturation.
 *
 * Read-only: it changes nothing of the game (one frame stepped by 1e-5 s).
 */

/** @returns {any} */
const G = () => /** @type {any} */ (window).__game;
const r3 = (v) => Math.round(v * 1000) / 1000;

/** Hue (deg), HSV saturation and value of an sRGB byte triple. */
function hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d > 0) {
    if (mx === r) h = 60 * (((g - b) / d) % 6);
    else if (mx === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  if (h < 0) h += 360;
  return [h, mx ? d / mx : 0, mx / 255];
}

/** The lamps of the level in the running world: [x, z] of every light-giving object (present). */
function lamps() {
  const g = G().game;
  const out = [];
  for (const o of g.level.objects ?? []) {
    const op = o.opts ?? {};
    const lit = o.type === 'lamppost' || o.type === 'light' || o.type === 'campfire' || o.type === 'torch'
      || (o.type === 'monument' && (op.kind === 'brazier' || (op.kind === 'lantern' && op.lit)))
      || (o.type === 'belfry' && op.lantern);
    if (!lit) continue;
    if (g.story && !g.story.present(o)) continue;
    out.push([o.x, o.z]);
  }
  return out;
}

/**
 * One frame's warm and cold shares (see the header).
 * @param {{ near?: number }} [opts] near: the radius (u) of each lamp's disc on the ground
 */
export function warmStats({ near = 5 } = {}) {
  const w0 = G();
  const g = w0.game;
  const eng = w0.engine;
  const renderer = eng.renderer;
  const gl = renderer.getContext();
  const W = gl.drawingBufferWidth;
  const H = gl.drawingBufferHeight;
  eng.step(1e-5, { render: true });
  renderer.setRenderTarget(null);
  const px = new Uint8Array(W * H * 4);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
  // the lamps' discs on screen: each lamp's ground disc projected (a polygon of 16 points → its
  // screen box and centre; a pixel is "near" when it lies inside the ellipse of that box)
  const cam = eng.camera;
  cam.updateMatrixWorld();
  const tm = g.world.tileMap;
  const v = g.player.position.clone();
  const discs = [];
  for (const [x, z] of lamps()) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, behind = false;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const px_ = x + Math.cos(a) * near, pz = z + Math.sin(a) * near;
      v.set(px_, tm.getHeight(px_, pz), pz).project(cam);
      if (v.z > 1) behind = true;
      const sx = ((v.x + 1) / 2) * W, sy = ((v.y + 1) / 2) * H;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    if (behind || x1 < 0 || y1 < 0 || x0 > W || y0 > H) continue;
    discs.push({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, rx: Math.max(1, (x1 - x0) / 2), ry: Math.max(1, (y1 - y0) / 2), at: [x, z] });
  }
  let warm = 0, cold = 0, nearPx = 0, warmNear = 0;
  const lum = new Float32Array(W * H);
  for (let i = 0, p = 0; i < W * H; i++, p += 4) {
    const r = px[p], gg = px[p + 1], b = px[p + 2];
    lum[i] = (0.2126 * r + 0.7152 * gg + 0.0722 * b) / 255;
    const [h, s, val] = hsv(r, gg, b);
    const isWarm = s >= 0.2 && val >= 0.2 && h >= 12 && h <= 62;
    if (isWarm) warm++;
    else if (s >= 0.2 && val >= 0.2 && h >= 190 && h <= 260) cold++;
    if (discs.length) {
      const x = i % W, y = (i / W) | 0;
      for (const d of discs) {
        const dx = (x - d.cx) / d.rx, dy = (y - d.cy) / d.ry;
        if (dx * dx + dy * dy <= 1) {
          nearPx++;
          if (isWarm) warmNear++;
          break;
        }
      }
    }
  }
  const sorted = Float32Array.from(lum).sort();
  const q = (f) => r3(sorted[Math.min(sorted.length - 1, Math.floor(f * sorted.length))]);
  const pct = (n, d) => Math.round((n / Math.max(1, d)) * 10000) / 100;
  const S = g.postfx.settings;
  return {
    size: [W, H], lampsInView: discs.length, warm: pct(warm, W * H), warmNear: pct(warmNear, nearPx), nearShare: pct(nearPx, W * H), cold: pct(cold, W * H),
    luma: { p2: q(0.02), p50: q(0.5), p98: q(0.98) },
    grade: { saturation: r3(S.grade.saturation), temperature: r3(S.grade.temperature) }, night: r3(g.lighting.nightFactor),
    pointLightMul: r3(g.lighting.settings.pointLightMul), hour: r3(g.lighting.timeOfDay), weather: g.weather.weather,
  };
}
