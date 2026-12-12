/**
 * The Hushed King's art on a page of its own (sandbox/king.html): his sheet — every pose in the
 * four direction rows, zoomed, on snow, dark ice and a night ground — and the king package's FX
 * frames (src/engine/pixel/fx/evKingFx.js) tinted with the colours the game draws them in.
 *
 * Query: `view=poses` (default) | `fx`; `zoom` (3); `bg` (`snow,ice,night`: the backgrounds shown);
 * `set` (a comma list of poses: only those). `window.KING_SHEET` holds the sheet's size and the
 * counts (the harness's eval reads it).
 */
import { registerMonsterKind, createEnemySheet } from '../src/engine/pixel/MonsterSprites.js';
import { registerFxModule, createFxAtlas, FX_FRAMES } from '../src/engine/pixel/FxSprites.js';
import { hushedking } from '../src/engine/pixel/monsters/hushedking.js';
import * as evKingFx from '../src/engine/pixel/fx/evKingFx.js';
import { FX_TINTS } from '../src/game/combat/packs/evermere/hushedking.js';

const q = new URLSearchParams(location.search);
const view = q.get('view') ?? 'poses';
const zoom = Math.max(1, Number(q.get('zoom')) || 3);
const bgs = (q.get('bg') ?? 'snow,ice,night').split(',');
const only = q.get('set') ? q.get('set').split(',') : null;
const out = document.getElementById('out');
const stats = document.getElementById('stats');

/** @param {string} title */
function heading(title) {
  const h = document.createElement('h2');
  h.textContent = title;
  out.appendChild(h);
}

/** A canvas showing a region of `src` at `zoom`. */
function cell(src, sx, sy, w, h, label, cls, z = zoom, tint = null) {
  const c = document.createElement('canvas');
  c.width = w * z;
  c.height = h * z;
  c.className = cls;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  if (tint) {
    // the FxQuads look: texel × instance colour (sRGB approximation for the page)
    const t = document.createElement('canvas');
    t.width = w;
    t.height = h;
    const tg = t.getContext('2d');
    tg.drawImage(src, sx, sy, w, h, 0, 0, w, h);
    const im = tg.getImageData(0, 0, w, h);
    const lin = (v) => (v / 255) ** 2.2;
    const srgb = (v) => Math.round(255 * Math.min(1, Math.max(0, v)) ** (1 / 2.2));
    for (let i = 0; i < im.data.length; i += 4) {
      im.data[i] = srgb(lin(im.data[i]) * tint[0]);
      im.data[i + 1] = srgb(lin(im.data[i + 1]) * tint[1]);
      im.data[i + 2] = srgb(lin(im.data[i + 2]) * tint[2]);
    }
    tg.putImageData(im, 0, 0);
    g.drawImage(t, 0, 0, w, h, 0, 0, w * z, h * z);
  } else g.drawImage(src, sx, sy, w, h, 0, 0, w * z, h * z);
  const box = document.createElement('div');
  box.className = 'cell';
  box.appendChild(c);
  const s = document.createElement('span');
  s.textContent = label;
  box.appendChild(s);
  return box;
}

if (view === 'poses') {
  registerMonsterKind('hushedking', hushedking);
  const t0 = performance.now();
  const sheet = createEnemySheet('hushedking');
  const ms = Math.round(performance.now() - t0);
  const cols = Object.entries(sheet.poses).filter(([n]) => !only || only.includes(n));
  const columns = [...new Set(cols.map(([, c]) => c))].sort((a, b) => a - b);
  const names = columns.map((c) => cols.find(([, k]) => k === c)[0]);
  stats.textContent = `hushedking: ${sheet.canvas.width} × ${sheet.canvas.height} px, ${sheet.columns} columns × ${sheet.rows} rows of ${sheet.frameWidth} × ${sheet.frameHeight}, painted in ${ms} ms`;
  for (const bg of bgs) {
    for (const [row, dir] of ['down', 'left', 'up'].entries()) {
      heading(`${dir} — ${bg}`);
      const r = document.createElement('div');
      r.className = 'row';
      const rowIndex = dir === 'down' ? 0 : dir === 'left' ? 1 : 3;
      columns.forEach((c, i) => r.appendChild(cell(sheet.canvas, c * 64, rowIndex * 64, 64, 64, names[i], `bg-${bg}`)));
      out.appendChild(r);
      void row;
    }
  }
  /** @type {any} */ (window).KING_SHEET = { w: sheet.canvas.width, h: sheet.canvas.height, columns: sheet.columns, rows: sheet.rows, poses: Object.keys(sheet.poses).length, ms };
} else {
  registerFxModule(evKingFx);
  const atlas = createFxAtlas();
  const names = Object.keys(evKingFx.FRAMES);
  stats.textContent = `the king's FX frames: ${names.join(', ')}`;
  for (const bg of bgs) {
    heading(`FX — ${bg}`);
    const r = document.createElement('div');
    r.className = 'row';
    for (const n of names) {
      const fr = atlas.frames[n];
      const tint = FX_TINTS[n] ?? [1, 1, 1];
      fr.rects.forEach(([u0, , u1, v1], i) => {
        const x = Math.round(u0 * 1024);
        const y = Math.round((1 - v1) * 1024);
        r.appendChild(cell(atlas.canvas, x, y, Math.round((u1 - u0) * 1024), FX_FRAMES[n].h, `${n} ${i}`, `bg-${bg}`, zoom, tint));
      });
    }
    out.appendChild(r);
  }
  /** @type {any} */ (window).KING_SHEET = { frames: names.length };
}
