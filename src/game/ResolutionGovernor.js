/**
 * @import { Engine } from '../engine/core/Engine.js'
 * @import { PostFX } from '../engine/render/PostFX.js'
 */

/**
 * Keeps the frame inside the GPU budget on big / high-DPI screens.
 *
 * 1. Pixel budget: the drawing buffer is capped at ~2.1 MP (about 1920×1080) by lowering the
 *    engine's maxPixelRatio when the window is larger — a 2560×1440 canvas renders at ~1930×1086
 *    and is scaled up by the browser. Screens at or below 1080p are untouched.
 * 2. Dynamic resolution: when EXT_disjoint_timer_query is available, every 0.5 s (real time) the
 *    governor reads the window's GPU time — the minimum of each PostFX stage over the window, summed
 *    (`postfx.takeTimingsWindow()`) — and the window's mean frame interval. A step reallocates the
 *    drawing buffer and the post targets — a one-off hitch (a few ms on an idle GPU, up to ~0.2 s on
 *    a busy one) — so the governor decides on the median of the last 5 windows and steps rarely, by
 *    0.1 and never twice within 3 s:
 *    - down (not below `minScale`) after 2 s of windows whose median is above `slowMs` **while the
 *      frames are late** (the window's mean interval above `lateMs`, 1.1 × 1/60 s) **and the GPU is
 *      busy across that interval** (the median at least `busyShare` of it): only then can a lower
 *      resolution bring the frame back. Under a 60 Hz frame cap the driver lowers a quiet GPU's
 *      clock until it is about half busy, so a long reading alone proves nothing, and frames that
 *      keep 60 fps are never stepped down (nor a GPU-bound 54.5 fps and more: reactive only); a frame
 *      late for another reason — the CPU's work outside the GPU's queries, a 30 Hz display or frame
 *      cap — leaves the GPU idle much of its interval and is not stepped down either
 *      (docs/ai/KNOWN_ISSUES.md REN-17, REN-18);
 *    - up after 10 s of windows whose median reads under `fastMs` or, projected to the next step's
 *      pixels (× ((s + 0.1) / s)²), under `slowMs`: a step up that would not cross the down-step's
 *      own bar. After an overload a quiet GPU settles into the same downclock, where a lower scale
 *      reads 8.4–10.77 ms — over `fastMs` — and the projection still climbs out while the reading
 *      stays under 13.5 ms / ((s + 0.1) / s)², 10.34 ms at 0.7, 10.67 at 0.8, 10.93 at 0.9
 *      (KNOWN_ISSUES REN-16); it never climbs into an overload. A step down needs a median of at
 *      least `busyShare` × `lateMs` (≈ 15.6 ms), so a step up, whose next scale projects under
 *      13.5 ms, cannot bring one back unless the clock falls on a busy GPU: the two do not
 *      ping-pong.
 *    The reading is a minimum, not a mean: a frame whose query spans another client's GPU work or
 *    an occasional wait for the CPU's commands reads long, the window's cheapest frame does not, and
 *    a stage no longer drawn drops out (KNOWN_ISSUES REN-14). A wait for the CPU inside a timed
 *    stage in every frame stays in the reading and counts as GPU time, busy share and all (a frame
 *    bound by its draw submission, REN-17); a frame the display holds for a whole extra vsync leaves
 *    the GPU idle part of its interval and reads under `busyShare` (REN-20); and a load on only some
 *    frames hides under the minimum (REN-19). The windows run on `engine.time.realDelta`, so a
 *    story's slow motion or a frozen game clock does not stretch them.
 *
 * Setting `manual = true` (the debug panel's render-scale slider does) hands renderScale back to
 * the user; the pixel budget keeps applying. When `manual` or `enabled` gives the scale back, the
 * governor starts afresh: a new window, the samples and counts cleared, 3 s before its first step.
 */
export class ResolutionGovernor {
  /**
   * @param {{ engine: Engine, postfx: PostFX, maxPixelRatio?: number, pixelBudget?: number,
   *           slowMs?: number, fastMs?: number, minScale?: number, lateMs?: number,
   *           busyShare?: number }} opts
   */
  constructor({ engine, postfx, maxPixelRatio = engine.maxPixelRatio, pixelBudget = 2.1e6, slowMs = 13.5, fastMs = 8.5, minScale = 0.7, lateMs = (1000 / 60) * 1.1, busyShare = 0.85 }) {
    this.engine = engine;
    this.postfx = postfx;
    this.maxPixelRatio = maxPixelRatio;
    this.pixelBudget = pixelBudget;
    this.slowMs = slowMs;
    this.fastMs = fastMs;
    this.minScale = minScale;
    /** A window's mean frame interval (ms) above which its frames count as late (default 1.1 × 1/60 s). */
    this.lateMs = lateMs;
    /**
     * The share of a late window's mean frame interval the median GPU time must reach for the window to
     * count toward a step down: the GPU busy across the interval, so a lower resolution can shorten the
     * frame (default 0.85; measured on the GTX 1060: a GPU overload's late slow windows 0.89–1.3 with a
     * synthetic test pass, median 0.97 — above 1 just after a step: the median of 5 over the last window's
     * mean —, 99 % of them in every batch at least 0.89, and 0.82–1.07 on real content with the pixel
     * budget lifted at 3840 × 2160; late frames a lower resolution cannot help — the CPU's work outside
     * the GPU's queries, a 30 Hz cadence on a quiet GPU — 0.17–0.56). One window under it restarts the
     * count of 4, so it sits low.
     */
    this.busyShare = busyShare;
    this.enabled = true;
    this.manual = false;
    /** Last window's GPU time (ms): each stage's minimum over the window, summed (0 = no timer data). */
    this.gpuMs = 0;
    /** Median of the recent windows' GPU times (ms) the decisions are based on. */
    this.medianMs = 0;
    /** Last window's mean frame interval (ms, real time). */
    this.frameMs = 0;
    this._w = -1;
    this._h = -1;
    this._timer = 0;
    this._frames = 0;
    this._cooldown = 2;
    this._slow = 0;
    this._fast = 0;
    this._samples = [];
    this._sorted = [];
    /** Whether the last update ran the dynamic scale (false while `manual` or not `enabled`). */
    this._active = true;
    this._timings = postfx.enableTimings(true);
  }

  /** @param {number} [_dt] unused: the windows run in real time (`engine.time.realDelta`) */
  update(_dt) {
    const e = this.engine;
    // ---- pixel budget ----
    if (e.width !== this._w || e.height !== this._h) {
      this._w = e.width;
      this._h = e.height;
      const cap = Math.min(this.maxPixelRatio, Math.sqrt(this.pixelBudget / Math.max(1, this._w * this._h)));
      if (Math.abs(e.maxPixelRatio - cap) > 1e-3) {
        e.maxPixelRatio = cap;
        e.resize();
      }
    }
    // ---- dynamic render scale ----
    if (!this._timings) return;
    if (!this.enabled || this.manual) {
      this._active = false;
      return;
    }
    if (!this._active) {
      // handed back (the debug panel, a script): nothing from before the pause counts
      this._active = true;
      this._timer = 0;
      this._frames = 0;
      this._settle();
    }
    const rd = e.time.realDelta;
    this._cooldown -= rd;
    this._timer += rd;
    this._frames++;
    if (this._timer < 0.5) return;
    this.frameMs = (this._timer / this._frames) * 1000;
    this._timer = 0;
    this._frames = 0;
    const ms = this.postfx.takeTimingsWindow();
    this.gpuMs = ms;
    if (ms <= 0) return;
    // median of the last 5 windows (2.5 s): one slow window (another app's burst) is no trend
    const S = this._samples;
    S.push(ms);
    if (S.length > 5) S.shift();
    if (S.length < 3) return;
    const sorted = this._sorted;
    sorted.length = 0;
    for (let i = 0; i < S.length; i++) sorted.push(S[i]);
    sorted.sort((a, b) => a - b);
    const med = sorted[sorted.length >> 1];
    this.medianMs = med;
    const s = e.renderScale;
    // the next step up's pixels: its projected reading must stay under the down-step's bar
    const grow = s > 0 ? (Math.min(1, s + 0.1) / s) ** 2 : 1;
    // a step down needs a slow median and late frames the GPU is busy across (not the CPU's, not the display's)
    const gpuLate = this.frameMs > this.lateMs && med >= this.busyShare * this.frameMs;
    this._slow = med > this.slowMs && gpuLate ? this._slow + 1 : 0;
    this._fast = med < this.fastMs || med * grow < this.slowMs ? this._fast + 1 : 0;
    if (this._cooldown > 0) return;
    if (this._slow >= 4 && s > this.minScale + 1e-3) {
      e.renderScale = Math.max(this.minScale, Math.round((s - 0.1) * 100) / 100);
      this._settle();
    } else if (this._fast >= 20 && s < 1 - 1e-3) {
      e.renderScale = Math.min(1, Math.round((s + 0.1) * 100) / 100);
      this._settle();
    }
  }

  /**
   * After a step (or a hand-back): at least 3 s before the next, the samples and counts cleared, a
   * new PostFX window begun (on a step the window was just taken; a query in flight at the step may
   * still land in the next one).
   */
  _settle() {
    this._cooldown = 3;
    this._slow = 0;
    this._fast = 0;
    this._samples.length = 0;
    this.postfx.takeTimingsWindow();
  }

  dispose() {
    if (this._timings) this.postfx.enableTimings(false);
  }
}
