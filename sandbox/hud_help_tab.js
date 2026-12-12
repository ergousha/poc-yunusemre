/**
 * The folded controls legend's tab (HUD.js `_renderHelpTab`, `.lu-help-tab`): [H] Show controls at
 * the bottom left while the legend is hidden. Helpers for `sandbox/hud.help-tab.json`, an `eval`
 * step imports this module on the game page (`window.HT`):
 * - `watchStart()`: from the page's first frames until 2.5 s into play (at most 30 s), samples every
 *   frame whether the legend and the tab are on screen — the tab must never flash up while the game
 *   opens the legend;
 * - `state()`: both elements' on-screen state, the tab's text and box (CSS px, and in art px from
 *   the root's bottom left), the root's state classes;
 * - `expect(ok, msg, detail)`: an assertion that throws (so `--strict` fails the run).
 */

/** @param {Element|null} el */
function shown(el) {
  if (!el) return false;
  const cs = getComputedStyle(el);
  return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.02;
}

/** @param {boolean} ok @param {string} msg @param {unknown} [detail] */
function expect(ok, msg, detail) {
  if (!ok) throw new Error(`[hud.help-tab] ${msg}${detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`);
  return true;
}

function state() {
  const help = document.querySelector('.lu-hud .lu-help');
  const tab = document.querySelector('.lu-hud .lu-help-tab');
  const root = document.querySelector('.lu-root');
  const r = tab?.getBoundingClientRect();
  const rr = root?.getBoundingClientRect();
  const px = root ? parseFloat(getComputedStyle(root).getPropertyValue('--px')) || 0 : 0;
  const g = /** @type {any} */ (window).__game;
  return {
    mode: g?.game?.mode ?? null,
    legend: shown(help),
    tab: shown(tab),
    tabClasses: tab ? [...tab.classList] : null,
    label: tab?.querySelector('.lu-help-tab__label')?.textContent ?? null,
    keys: tab?.querySelector('.lu-help-tab__keys')?.textContent ?? null,
    box: r ? { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) } : null,
    viewport: { w: innerWidth, h: innerHeight },
    art: r && rr && px ? { left: +((r.left - rr.left) / px).toFixed(2), bottomGap: +((rr.bottom - r.bottom) / px).toFixed(2), px } : null,
    root: root ? [...root.classList].filter((c) => c.startsWith('lu-root--')) : [],
  };
}

/** Sample every frame from now until `after` ms into play (at most 30 s): the start must show no tab. */
function watchStart(after = 2500) {
  const samples = [];
  const t0 = performance.now();
  let play = -1;
  const tick = () => {
    const s = state();
    const t = Math.round(performance.now() - t0);
    if (play < 0 && s.mode === 'play') play = t;
    samples.push({ t, mode: s.mode, legend: s.legend, tab: s.tab });
    if ((play < 0 || t - play < after) && t < 30000) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  /** @type {any} */ (window).HT.samples = samples;
  return 'watching';
}

/** The start's samples: was the tab ever on screen, and did the legend come? */
function startReport() {
  const s = /** @type {any} */ (window).HT.samples ?? [];
  const tabSeen = s.filter((x) => x.tab);
  const legendAt = s.find((x) => x.legend)?.t ?? null;
  const playAt = s.find((x) => x.mode === 'play')?.t ?? null;
  const last = s[s.length - 1] ?? null;
  return { samples: s.length, tabSeen: tabSeen.length, firstTab: tabSeen[0] ?? null, playAt, legendAt, lastT: last?.t ?? null };
}

/** Run until `pred` holds (real time, polled every 50 ms), at most `ms`. @param {() => boolean} pred @param {number} ms */
async function until(pred, ms) {
  const t0 = performance.now();
  while (performance.now() - t0 < ms) {
    if (pred()) return true;
    await new Promise((r) => setTimeout(r, 50));
  }
  return pred();
}

/** @type {any} */ (window).HT = { shown, expect, state, watchStart, startReport, until, samples: [] };
export default /** @type {any} */ (window).HT;
