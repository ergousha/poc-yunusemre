/**
 * Old Gullet's art at a glance (the gullet package; docs/contracts/EVERMERE_CAMPAIGN.md §6.7): the
 * head's and the arms' sheets (every pose in every view) and the FX frames, zoomed, on pale ice and
 * on dark water — `sandbox/gullet.html`, judged from the harness's PNGs:
 *
 *   npm run check -- --page=sandbox/gullet.html "--query=view=sheets" --wait=500 --fps=0 --strict --out=gullet_sheets
 *
 * Query: `view=sheets` (default) the two sheets, `view=head` / `view=arm` one of them; `view=fx` the
 * FX frames; `zoom=` (2).
 * `window.__gulletArt` holds the sizes and the paint times.
 */
import { createEnemySheet, registerMonsterKind, MONSTER_KIT } from '../src/engine/pixel/MonsterSprites.js';
import { registerFxModule, createFxAtlas } from '../src/engine/pixel/FxSprites.js';
import { gullet } from '../src/engine/pixel/monsters/gullet.js';
import { tentacle } from '../src/engine/pixel/monsters/tentacle.js';
import * as gulletFx from '../src/engine/pixel/fx/evGulletFx.js';

const q = new URLSearchParams(location.search);
const view = q.get('view') || 'sheets';
const zoom = Math.max(1, Math.min(6, Number(q.get('zoom')) || 2));
const out = /** @type {HTMLElement} */ (document.getElementById('out'));
const DIRS = ['down', 'left', 'right', 'up'];

/** @type {Record<string, any>} */
const info = {};

/**
 * Every cell of a sheet, by row (direction) and column (pose).
 * @param {string} title
 * @param {ReturnType<typeof createEnemySheet>} sheet
 * @param {string} bg
 */
function showSheet(title, sheet, bg) {
  const h = document.createElement('h2');
  h.textContent = `${title} — ${sheet.canvas.width} × ${sheet.canvas.height}, frame ${sheet.frameWidth} × ${sheet.frameHeight}`;
  out.appendChild(h);
  const only = (q.get('poses') || '').split(',').filter(Boolean);
  const names = Object.entries(sheet.poses).filter(([n, c]) => Object.keys(sheet.poses).find((k) => sheet.poses[k] === c) === n)
    .filter(([n]) => !only.length || only.includes(n)).sort((a, b) => a[1] - b[1]);
  DIRS.forEach((dir, row) => {
    const r = document.createElement('div');
    r.className = 'row';
    for (const [name, col] of names) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      const cv = document.createElement('canvas');
      cv.width = sheet.frameWidth * zoom;
      cv.height = sheet.frameHeight * zoom;
      cv.className = bg;
      const ctx = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sheet.canvas, col * sheet.frameWidth, row * sheet.frameHeight, sheet.frameWidth, sheet.frameHeight, 0, 0, cv.width, cv.height);
      // the waterline
      ctx.fillStyle = 'rgba(12, 34, 48, 0.55)';
      ctx.fillRect(0, (sheet.frameHeight - 2) * zoom, cv.width, 2 * zoom);
      const label = document.createElement('span');
      label.textContent = `${dir} ${name}`;
      cell.append(cv, label);
      r.appendChild(cell);
    }
    out.appendChild(r);
  });
}

/** The FX frames, every cell, tinted as the game tints them. */
function showFx() {
  const atlas = createFxAtlas();
  const tints = /** @type {Record<string, number[]>} */ (gulletFx.TINTS);
  for (const bg of ['bg-ice', 'bg-dark']) {
    const h = document.createElement('h2');
    h.textContent = `FX frames on ${bg === 'bg-ice' ? 'ice' : 'dark water'}`;
    out.appendChild(h);
    const r = document.createElement('div');
    r.className = 'row';
    for (const name of Object.keys(gulletFx.FRAMES)) {
      const fr = atlas.frames[name];
      fr.rects.forEach((rect, i) => {
        const cell = document.createElement('div');
        cell.className = 'cell';
        const cv = document.createElement('canvas');
        cv.width = fr.w * zoom;
        cv.height = fr.h * zoom;
        cv.className = bg;
        const ctx = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
        ctx.imageSmoothingEnabled = false;
        const sx = Math.round(rect[0] * 1024), sy = Math.round((1 - rect[3]) * 1024);
        ctx.drawImage(atlas.canvas, sx, sy, fr.w, fr.h, 0, 0, cv.width, cv.height);
        // the game's tint (linear HDR → an sRGB-ish preview, clamped)
        const t = tints[name] ?? [1, 1, 1];
        const img = ctx.getImageData(0, 0, cv.width, cv.height);
        const toS = (v) => Math.round(255 * Math.min(1, Math.pow(Math.max(0, v), 1 / 2.2)));
        for (let k = 0; k < img.data.length; k += 4) {
          if (!img.data[k + 3]) continue;
          const g = Math.pow(img.data[k] / 255, 2.2);
          img.data[k] = toS(g * t[0]);
          img.data[k + 1] = toS(g * t[1]);
          img.data[k + 2] = toS(g * t[2]);
        }
        ctx.putImageData(img, 0, 0);
        const label = document.createElement('span');
        label.textContent = `${name} ${i}`;
        cell.append(cv, label);
        r.appendChild(cell);
      });
    }
    out.appendChild(r);
  }
  info.fx = Object.fromEntries(Object.keys(gulletFx.FRAMES).map((n) => [n, atlas.frames[n].rects.length]));
}

const t0 = performance.now();
registerMonsterKind(/** @type {any} */ ('gullet'), gullet);
registerMonsterKind(/** @type {any} */ ('tentacle'), tentacle);
registerFxModule(gulletFx);
if (view === 'fx') showFx();
else {
  const head = createEnemySheet(/** @type {any} */ ('gullet'));
  const arm = createEnemySheet(/** @type {any} */ ('tentacle'));
  if (view !== 'arm') showSheet('Old Gullet', head, 'bg-ice');
  if (view !== 'head') showSheet('Tentacle', arm, 'bg-ice');
  info.head = { w: head.canvas.width, h: head.canvas.height };
  info.arm = { w: arm.canvas.width, h: arm.canvas.height };
}
info.paintMs = Math.round(performance.now() - t0);
/** @type {any} */ (window).__gulletArt = info;
/** @type {HTMLElement} */ (document.getElementById('stats')).textContent = JSON.stringify(info);
void MONSTER_KIT;
