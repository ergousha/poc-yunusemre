/**
 * The foes of The Bells of Evermere (docs/contracts/EVERMERE_CAMPAIGN.md §5.4, §6.6: the Hushguard,
 * the Frost Wolf, the Rime Crow, the Hush Cantor) — the foes package's verification tool: their
 * sheets and FX frames for art review, a fixture level on snow, every move forced, the Hushguard's
 * break → core → seal cycle, the cantor's re-seal and ward, the program count, and fixed-step pack
 * probes for the parties the regions offer. Scripts: `sandbox/foes_ev.*.json`.
 *
 *   npm run check -- --page=sandbox/index.html --query= --out=foes_art --fps=0 --wait=300 --script=sandbox/foes_ev.art.json
 *   npm run check -- --page=sandbox/index.html --query= --out=foes_fight --fps=0 --wait=0 --strict --script=sandbox/foes_ev.fight.json
 *   npm run check -- --page=sandbox/index.html --query= --out=foes_night --fps=0 --wait=0 --strict --script=sandbox/foes_ev.night.json
 *   npm run check -- --page=sandbox/index.html --query= --out=foes_probe --fps=0 --wait=0 --strict --script=sandbox/foes_ev.probe.json
 *
 * The fixture is built in-page and saved in this browser's level storage (no file under public/).
 * The engine steps by hand from `ready()` on (1/60 s a frame), so every check repeats frame for
 * frame. A failed check throws (a page error: the harness exits 1); each returns its numbers.
 * Nothing here is part of the game.
 */
import { createEnemySheet } from '../src/engine/pixel/MonsterSprites.js';
import { createEmptyLevel, addObject, setTile, normalizeLevel } from '../src/engine/level/LevelFormat.js';
import { saveLocalLevel } from '../src/engine/level/LevelStorage.js';

/**
 * @import { Enemy } from '../src/game/combat/Enemy.js'
 * @import { Level } from '../src/engine/level/types.js'
 */

/** The foes' kinds. */
export const KINDS = /** @type {const} */ (['hushguard', 'frostwolf', 'rimecrow', 'cantor']);

/** @param {boolean} ok @param {string} msg @param {unknown} [detail] */
function check(ok, msg, detail) {
  if (!ok) throw new Error(`[foes_ev] ${msg}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ''}`);
}

/** Register the Evermere pack's sheets on this page (the editor's API: sheets and stats only). */
export async function registerSheets() {
  const { loadEnemyPacks } = await import('../src/game/combat/packs/index.js');
  const { EDITOR_PACK_API } = await import('../src/game/combat/packs/editorApi.js');
  await loadEnemyPacks(['evermere'], EDITOR_PACK_API);
}

// =============================================================================================
// Art review (any page of the dev server)
// =============================================================================================

/**
 * The foes' sheets pinned (FNV-1a over each sheet's RGBA texels): a change to a painter shows here
 * and is re-pinned on purpose. Pinned 2026-10-28 with KNOWN_ISSUES EVM-05 (a value step in the body
 * ramps — the Hushguard's iron, darker plates, tabard and shield field, the wolf's dorsal stripe,
 * the crow's black and sheen, the cantor's robe, lining and gloves — so the bodies read at night;
 * before it: 84aa296d, 068ddcd2, 0d26a51a, d8f5840b, pinned with review EV-46 — the rime band two
 * texels deep, the pale frost wolf, the cantor's pale bronze bell and hood rim, the crow's rime
 * band; before that: b3debee7, 89b2e672, fa0a6239, 235ec67e).
 */
export const SHEET_HASHES = Object.freeze({
  hushguard: 'ae3333b0',
  frostwolf: '9ae15c45',
  rimecrow: '78a3b669',
  cantor: '00351189',
});

/**
 * Each foe's sheet hash beside its pin; `check`: every one equal.
 * @param {{ check?: boolean }} [o]
 */
export async function sheetHashes({ check: assert = false } = {}) {
  await registerSheets();
  /** @type {Record<string, { hash: string, pinned: string }>} */
  const out = {};
  for (const k of KINDS) {
    const s = createEnemySheet(/** @type {any} */ (k));
    const cv = /** @type {HTMLCanvasElement} */ (s.canvas);
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    let h = 0x811c9dc5;
    for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 0x01000193) >>> 0;
    const hash = h.toString(16).padStart(8, '0');
    out[k] = { hash, pinned: SHEET_HASHES[k] };
    if (assert) check(hash === SHEET_HASHES[k], `${k}: the sheet changed (${hash}, pinned ${SHEET_HASHES[k]})`);
  }
  return out;
}

/**
 * Replace the page with the foes' sheets (the columns `cols`, or all), zoomed `z` times.
 * @param {{ kinds?: string[], z?: number, bg?: string, cols?: string[]|null }} [o]
 */
export async function sheets({ kinds = [...KINDS], z = 3, bg = '#c9d6e6', cols = null } = {}) {
  await registerSheets();
  document.body.innerHTML = '';
  document.body.style.cssText = `margin:0;padding:8px;background:${bg};color:#1a2030;font:12px/1.3 monospace;`;
  /** @type {Record<string, any>} */
  const out = {};
  for (const k of kinds) {
    const s = createEnemySheet(/** @type {any} */ (k));
    const names = Object.entries(s.poses).filter(([n, c]) => n === Object.keys(s.poses).find((m) => s.poses[m] === c)).map(([n]) => n);
    const pick = cols ? cols.filter((n) => names.includes(n)) : names;
    const title = document.createElement('div');
    title.textContent = `${k} ${s.frameWidth}×${s.frameHeight} · ${s.columns} columns (${s.canvas.width} × ${s.canvas.height} px) · ${pick.join(' ')}`;
    title.style.margin = '4px 0';
    document.body.append(title);
    const cv = document.createElement('canvas');
    cv.width = pick.length * s.frameWidth * z;
    cv.height = s.rows * s.frameHeight * z;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    pick.forEach((n, i) => {
      const col = s.poses[n];
      for (let r = 0; r < s.rows; r++) {
        g.fillStyle = (i + r) % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.10)';
        g.fillRect(i * s.frameWidth * z, r * s.frameHeight * z, s.frameWidth * z, s.frameHeight * z);
        g.drawImage(s.canvas, col * s.frameWidth, r * s.frameHeight, s.frameWidth, s.frameHeight,
          i * s.frameWidth * z, r * s.frameHeight * z, s.frameWidth * z, s.frameHeight * z);
      }
    });
    document.body.append(cv);
    out[k] = { fw: s.frameWidth, fh: s.frameHeight, columns: s.columns, width: s.canvas.width, height: s.canvas.height, poses: pick.length };
    s.dispose();
  }
  return out;
}

/** The tint each FX frame plays with (the brains' looks), for the preview. */
const FX_TINT = Object.freeze({
  evArc: [0.75, 1.15, 1.5], evCore: [0.6, 1.7, 2.2], evSeal: [0.7, 1.2, 1.6], evWard: [0.45, 1.1, 1.5], evShard: [0.6, 1.2, 1.6],
  evBreath: [0.6, 0.95, 1.25], evRing: [0.7, 1.15, 1.5], evBite: [0.8, 1.2, 1.5],
});

/**
 * The foes' FX frames as the game tints them (an HDR colour clamped to the screen's range: a
 * preview, not the bloom), every animation frame, zoomed `z`, over snow and over dark ground.
 * @param {{ z?: number }} [o]
 */
export async function fxFrames({ z = 4 } = {}) {
  await registerSheets();
  const FX = await import('../src/engine/pixel/FxSprites.js');
  const mod = await import('../src/engine/pixel/fx/evFoesFx.js');
  if (!Object.hasOwn(FX.FX_FRAMES, 'evArc')) FX.registerFxModule(mod);
  document.body.innerHTML = '';
  document.body.style.cssText = 'margin:0;padding:8px;background:#dfe8f4;color:#1a2030;font:12px/1.3 monospace;';
  const atlas = FX.createFxAtlas();
  const src = atlas.canvas.getContext('2d').getImageData(0, 0, atlas.canvas.width, atlas.canvas.height);
  /** @type {Record<string, string>} */
  const out = {};
  for (const [name, spec] of Object.entries(mod.FRAMES)) {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:6px;align-items:flex-end;margin:4px 0;';
    const label = document.createElement('div');
    label.textContent = `${name} ${spec.w}×${spec.h}×${spec.n}`;
    label.style.width = '150px';
    row.append(label);
    const f = atlas.frames[name];
    const tint = FX_TINT[name] ?? [1, 1, 1];
    for (const bg of ['#dfe8f4', '#3a4458']) {
      for (let i = 0; i < spec.n; i++) {
        const [u0, , , v1] = f.rects[i];
        const x0 = Math.round(u0 * atlas.canvas.width);
        const y0 = Math.round((1 - v1) * atlas.canvas.height);
        const cv = document.createElement('canvas');
        cv.width = spec.w * z;
        cv.height = spec.h * z;
        const g = cv.getContext('2d');
        g.fillStyle = bg;
        g.fillRect(0, 0, cv.width, cv.height);
        for (let y = 0; y < spec.h; y++) {
          for (let x = 0; x < spec.w; x++) {
            const k = ((y0 + y) * atlas.canvas.width + x0 + x) * 4;
            if (!src.data[k + 3]) continue;
            const v = src.data[k] / 255;
            const c = tint.map((t) => Math.min(255, Math.round(255 * Math.pow(Math.min(1, Math.pow(v, 2.2) * t), 1 / 2.2))));
            g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
            g.fillRect(x * z, y * z, z, z);
          }
        }
        row.append(cv);
      }
    }
    document.body.append(row);
    out[name] = `${spec.w}×${spec.h}×${spec.n} late ${spec.late}`;
  }
  atlas.texture.dispose();
  return out;
}

/** The poses each brain shows (a pose a sheet lacks would show `idle0`). */
const BRAIN_POSES = Object.freeze({
  hushguard: ['idle0', 'windup', 'attack', 'swing2Wind', 'attack2', 'heavyWind', 'heavy', 'lungeWind', 'lunge', 'guard', 'gmove0', 'gmove1', 'look', 'lookB', 'hurt', 'reel0', 'reel1', 'seal', 'dead',
    'h_idle0', 'h_windup', 'h_attack', 'h_heavyWind', 'h_heavy', 'h_lunge', 'h_hurt', 'h_reel0', 'h_seal', 'h_dead'],
  frostwolf: ['windup', 'attack', 'guard', 'guard2', 'lungeWind', 'lunge', 'breathWind', 'breath', 'howl', 'hurt', 'dead'],
  rimecrow: ['windup', 'attack', 'spitWind', 'spit', 'hurt', 'dead'],
  cantor: ['windup', 'attack', 'raise', 'ring0', 'ring1', 'step', 'hurt', 'dead'],
});

/**
 * The sheets' checks (throws on a failure): every pose a brain shows exists, no art at the clip
 * margin (more than `max` opaque texels on a frame's outermost kept row / columns), the sheet within
 * 4096 px, glow texels (alpha 204) there, the Hushguard's core glow only in its core columns.
 * @param {number} [max]
 */
export async function checkArt(max = 2) {
  await registerSheets();
  /** @type {Record<string, object>} */
  const out = {};
  for (const k of KINDS) {
    const s = createEnemySheet(/** @type {any} */ (k));
    for (const n of BRAIN_POSES[k]) check(Object.hasOwn(s.poses, n), `${k}: no pose "${n}"`);
    check(s.canvas.width <= 4096 && s.canvas.height <= 4096, `${k}: ${s.canvas.width} × ${s.canvas.height} px`);
    const W = s.canvas.width;
    const d = s.canvas.getContext('2d').getImageData(0, 0, W, s.canvas.height).data;
    let glow = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] === 204) glow++;
    check(glow > 0, `${k}: no glow texels`);
    const cut = [];
    const names = Object.keys(s.poses).filter((n, i, a) => a.findIndex((m) => s.poses[m] === s.poses[n]) === i);
    /** @type {Record<string, number>} glow texels per column (the down row) */
    const glowBy = {};
    for (const n of names) {
      for (let r = 0; r < s.rows; r++) {
        const x0 = s.poses[n] * s.frameWidth;
        const y0 = r * s.frameHeight;
        const a = (x, y) => d[((y0 + y) * W + x0 + x) * 4 + 3];
        let c = 0;
        for (let x = 0; x < s.frameWidth; x++) if (a(x, 1)) c++;
        for (let y = 0; y < s.frameHeight; y++) { if (a(1, y)) c++; if (a(s.frameWidth - 2, y)) c++; }
        if (c > max) cut.push(`${n}/${r}: ${c}`);
        if (r === 0) {
          let gl = 0;
          for (let y = 0; y < s.frameHeight; y++) for (let x = 0; x < s.frameWidth; x++) if (a(x, y) === 204) gl++;
          glowBy[n] = gl;
        }
      }
    }
    check(cut.length === 0, `${k}: art cut at the clip margin`, cut);
    if (k === 'hushguard') {
      // the core shows only while it is open: the eyes alone elsewhere (≤ 6 texels a frame)
      for (const n of names) {
        const core = /(^|_)(hurt|reel0|reel1|seal)$/.test(n);
        if (!core && n !== 'dead' && n !== 'h_dead') check(glowBy[n] <= 6, `hushguard ${n}: glow beyond the eyes`, glowBy[n]);
        if (core && !/seal$/.test(n)) check(glowBy[n] >= 10, `hushguard ${n}: the core does not glow`, glowBy[n]);
      }
    }
    out[k] = { frame: `${s.frameWidth}×${s.frameHeight}`, columns: s.columns, sheet: `${s.canvas.width}×${s.canvas.height}`, glow };
    s.dispose();
  }
  return out;
}

// =============================================================================================
// The fixture: open snow (the frost's cover), four demo packs west, the probes' packs east, the
// three companions of the campaign as villagers by the spawn. Built in-page:
//   import('/sandbox/foes_ev.js').then((m) => m.saveFixture())  →  game.html?level=local:foes-ev&autostart=1&look=cinematic
// =============================================================================================

export const SLOT = 'foes-ev';

/**
 * A group: kind, centre, level, spots (offsets), elite.
 * @typedef {{ kind: string, at: [number, number], level: number, spots: number[][], elite?: boolean }} FixGroup
 */

/** Named points and the groups (world units). */
export const FIX = Object.freeze({
  spawn: Object.freeze({ x: 24.5, z: 58.5 }),
  /** @type {Readonly<Record<string, FixGroup>>} */
  groups: Object.freeze({
    // the demo packs (art, moves, the mechanics)
    guards: { kind: 'hushguard', at: [12, 26], level: 3, spots: [[-1.8, 0], [0, 1.4], [1.8, 0]] },
    wolves: { kind: 'frostwolf', at: [28, 22], level: 4, spots: [[-1.4, 0], [1.4, 0], [0, 1.4], [0, -1.4]] },
    crows: { kind: 'rimecrow', at: [44, 26], level: 6, spots: [[-1.4, 0], [1.4, 0], [0, 1.4]] },
    choir: { kind: 'cantor', at: [28, 42], level: 8, spots: [[0, 0]] },
    choirguards: { kind: 'hushguard', at: [28, 38], level: 8, spots: [[-1.8, 0], [1.8, 0]] },
    // the probes' packs (EVERMERE_CAMPAIGN.md §3: the regions' foe levels)
    p_prologue: { kind: 'hushguard', at: [62, 12], level: 3, spots: [[-1.8, 0], [0, 1.4], [1.8, 0]] },
    p_wood3: { kind: 'frostwolf', at: [90, 21], level: 3, spots: [[-1.4, 0], [1.4, 0], [0, 1.4]] },
    p_wood: { kind: 'frostwolf', at: [82, 12], level: 4, spots: [[-1.4, 0], [1.4, 0], [0, 1.4], [0, -1.4]] },
    p_wood5: { kind: 'frostwolf', at: [62, 28], level: 5, spots: [[-1.4, 0], [1.4, 0], [0, 1.4], [0, -1.4], [0, 2.8]] },
    p_salt: { kind: 'hushguard', at: [82, 30], level: 6, spots: [[-1.8, 0], [1.8, 0]] },
    p_salt_c: { kind: 'rimecrow', at: [82, 27], level: 6, spots: [[-1.4, 0], [1.4, 0], [0, -1.2]] },
    p_amber: { kind: 'hushguard', at: [62, 46], level: 8, spots: [[-1.8, 0], [1.8, 0]] },
    p_amber_c: { kind: 'cantor', at: [62, 50], level: 8, spots: [[0, 0]] },
    p_amber_r: { kind: 'rimecrow', at: [62, 43], level: 8, spots: [[-1.4, 0], [1.4, 0]] },
    p_rime: { kind: 'frostwolf', at: [82, 46], level: 10, spots: [[-1.4, 0], [1.4, 0], [0, 1.4], [0, -1.4]] },
    p_rime_h: { kind: 'hushguard', at: [82, 50], level: 10, spots: [[-1.8, 0], [1.8, 0]], elite: true },
    // the regions' swarms (Saltcombe's boarding, Rimeholt's stair; plain groups here, all woken at once)
    p_salt_sw: { kind: 'hushguard', at: [72, 14], level: 6, spots: [[-2.4, 0], [0, 0], [2.4, 0], [-1.2, 1.6], [1.2, 1.6]] },
    p_rime_sw: { kind: 'hushguard', at: [14, 14], level: 10, spots: [[-2.4, 0], [0, 0], [2.4, 0], [-1.2, 1.6], [1.2, 1.6], [-1.2, -1.6], [1.2, -1.6]] },
    p_rime_swc: { kind: 'cantor', at: [14, 6], level: 10, spots: [[-1.4, 0], [1.4, 0]] },
  }),
  /** The companions (EVERMERE_CAMPAIGN.md §2.4; the looks of tools/evermere/common.mjs; Tin's the Hushguard's). */
  party: Object.freeze([
    { id: 'corin', cls: 'ranger', preset: 'hunter', spec: { hair: 'hairBrown', hairStyle: 'short', hat: 'hood', hatColor: '#4f6a3a', hoodTrim: '#e8dcc8', weapon: 'bow', eyes: 'brown', outfit: { top: '#6a5a3a', bottom: '#3f4a36', accent: 'brown', style: 'tunic', shirt: 'cream' }, cape: { color: '#4f6a3a', style: 'short', lining: '#2e4428' }, gear: { quiver: true, boots: 'brown', gloves: 'brown' } } },
    { id: 'wenna', cls: 'greatshield', preset: 'guard', spec: { female: true, skin: 'skinTan', hair: 'hairWhite', hairStyle: 'bun', hat: 'cap', hatColor: '#24324a', weapon: 'greatshield', build: 'stout' } },
    { id: 'tin', cls: 'warden', preset: 'guard', spec: { skin: '#0b0e16', hair: '#0b0e16', hairStyle: 'bald', hat: 'helmet', hatColor: '#2a3040', weapon: 'spear', eyes: '#7fe0ff', beard: false, blush: false, outfit: { top: '#2a3040', bottom: '#1b2130', accent: '#7a5c28', style: 'tabard', shirt: '#2a3040' }, gear: { pauldrons: true, bracers: true, boots: '#181d2a', gloves: '#1b2130', belt: '#4e3818' } } },
  ]),
});

/**
 * The fixture level (raw; `saveFixture` normalises it).
 * @param {{ hour?: number, aurora?: number }} [o]
 * @returns {Level}
 */
export function makeFixture({ hour = 7.5, aurora = 0 } = {}) {
  const L = createEmptyLevel({ name: 'Foes Proving Ground', width: 96, depth: 64, fill: 'g', level: 2, border: 2 });
  // the campaign's winter tiles (tools/evermere/common.mjs): snow, a trodden snow path, ice
  Object.assign(L.legend, {
    n: { top: 'snow_top', side: 'snow_side', walkable: true },
    h: { top: 'snow_path', side: 'snow_side', walkable: true },
    i: { top: 'ice_top', side: 'ice_cliff', walkable: true },
  });
  L.subtitle = 'The Hush on the Snow';
  Object.assign(L.environment, {
    timeOfDay: hour, clock: false, weather: 'frost', music: false, dust: false, respawn: false, season: 'winter',
    frost: { until: 'foes-ev-thaw', cover: 1 },
    ...(aurora > 0 ? { aurora } : {}),
  });
  L.spawn = { x: FIX.spawn.x, z: FIX.spawn.z, facing: 'up' };
  const rect = (i0, i1, j0, j1, ch) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) setTile(L, i, j, ch); };
  // snow everywhere, a trodden path north from the spawn, a frozen stream to the east
  rect(2, 93, 2, 61, 'n');
  rect(23, 25, 30, 61, 'h');
  rect(52, 53, 4, 60, 'i');
  for (const [gid, g] of Object.entries(FIX.groups)) {
    const o = addObject(L, 'enemy', g.at[0], g.at[1], { kind: g.kind, count: g.spots.length, radius: 2, level: g.level, elite: !!g.elite, name: '' });
    o.id = gid;
    o.spotOffsets = /** @type {[number, number][]} */ (g.spots);
  }
  // pines and rocks round the edges (the snow on them is the frost's)
  for (const [x, z] of [[5, 8], [9, 50], [40, 6], [46, 52], [4, 36], [36, 58], [56, 58], [90, 58], [70, 4], [92, 30]]) {
    addObject(L, 'tree', x, z, { opts: { kind: 'pine', seed: x * 7 + z } });
  }
  for (const [x, z] of [[18, 48], [38, 14], [6, 20], [48, 40], [72, 22], [90, 40]]) addObject(L, 'rock', x, z, { opts: { seed: x + z } });
  FIX.party.forEach((m, i) => {
    const n = addObject(L, 'npc', FIX.spawn.x - 3 + i * 3, FIX.spawn.z + 1.5, { name: m.id[0].toUpperCase() + m.id.slice(1), preset: m.preset, behaviour: 'post', facing: 'up' });
    n.id = m.id;
    n.spec = m.spec;
  });
  return L;
}

/**
 * Save the fixture (normalised) into this browser's level storage.
 * @param {{ hour?: number, aurora?: number, slot?: string }} [o]
 * @returns {string} the slot
 */
export function saveFixture({ hour = 7.5, aurora = 0, slot = SLOT } = {}) {
  const { level, warnings } = normalizeLevel(makeFixture({ hour, aurora }));
  if (warnings.length) console.warn('[foes_ev]', warnings.join('; '));
  return saveLocalLevel(slot, level);
}

// =============================================================================================
// Helpers
// =============================================================================================

const G = () => window.__game;
const C = () => window.__game.combat;
const SYS = () => window.__game.game.combat;
const tick = () => new Promise((r) => setTimeout(r, 0));

let _programs0 = 0;

/** Wait for the level, switch to manual stepping; the program count after the warm-up. */
export async function ready(ms = 90000) {
  const t0 = performance.now();
  while (!(window.__game?.game?.combat && window.__luminati?.loadMs && !document.getElementById('loading'))) {
    if (performance.now() - t0 > ms) throw new Error('[foes_ev] the fixture did not load');
    await new Promise((r) => setTimeout(r, 100));
  }
  const g = G();
  g.engine.manualStep = true;
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  for (let i = 0; i < 10; i++) g.engine.step(1 / 60);
  _programs0 = g.engine.renderer.info.programs.length;
  return { programs: _programs0, atLoad: C().stats().programsAtLoad, loadMs: window.__luminati.loadMs, drawCalls: g.state().drawCalls };
}

/**
 * Run `frames` frames of 1/60 s, drawing every `draw`-th; `each(i)` may return true to stop.
 * @param {number} frames @param {(i: number) => boolean|void} [each] @param {number} [draw]
 * @returns {Promise<number>} the frames run
 */
export async function run(frames, each, draw = 1) {
  const eng = G().engine;
  for (let i = 0; i < frames; i++) {
    eng.step(1 / 60, { render: i % draw === draw - 1 || i === frames - 1 });
    if (each && each(i) === true) return i + 1;
    if (i % 60 === 59) await tick();
  }
  return frames;
}

/** The foes of a group. @param {string} gid @returns {Enemy[]} */
export function foes(gid) {
  return SYS().enemies.filter((e) => e.uid.startsWith(`${gid}#`));
}

/** An enemy by uid. @param {string} uid @returns {Enemy} */
function foe(uid) {
  const e = SYS().enemies.find((x) => x.uid === uid);
  check(!!e, `no enemy ${uid}`);
  return e;
}

/**
 * A fresh, seeded state: the reset hook, the player at (x, z) at `level`, god mode as asked, every
 * foe not in `keep` taken off the field.
 * @param {{ x?: number, z?: number, god?: boolean, level?: number, keep?: string[]|null }} [o]
 */
export function fresh({ x = FIX.spawn.x, z = FIX.spawn.z, god = true, level = 10, keep = null } = {}) {
  const c = C();
  c.seed(1);
  c.reset();
  c.freezeAI(false);
  c.god(god);
  c.allyGod(false);
  c.move(null);
  c.aim(null);
  c.setPlayer({ level, potions: 3 });
  G().game.player.facing.set(0, 0, -1);
  G().teleport(x, z);
  if (keep) for (const e of SYS().enemies) if (!keep.some((g) => e.uid.startsWith(`${g}#`))) e.vanish();
  return C().state().player;
}

/** Show / hide the UI overlay. @param {boolean} on */
export function ui(on) {
  const root = document.getElementById('luminati-ui');
  if (root) root.style.display = on ? '' : 'none';
  return on;
}

/** The camera distance (the game's default: `zoom(0)`). @param {number} d */
export function zoom(d) {
  const g = G().game;
  g.rig.distanceTarget = d || g.camera.distance;
  return g.rig.distanceTarget;
}

// =============================================================================================
// Checks
// =============================================================================================

export const tests = {
  /**
   * The level as loaded: the pack registered, each foe kind with its sheet (≤ 4096 px), its own brain
   * and def; the foes' FX frames in the atlas at generation 3; their presets; the Hushguard's arms
   * mixed (both seen) and a halberdier showing its own columns; programs after the warm-up.
   */
  async load() {
    const sys = SYS();
    const { BRAINS } = await import('../src/game/combat/ai/index.js');
    const { ENEMY_DEFS } = await import('../src/game/combat/defs.js');
    const { PARTICLE_PRESETS } = await import('../src/engine/fx/Particles.js');
    const { hushguardBrain } = await import('../src/game/combat/packs/evermere/hushguard.js');
    const { cantorBrain } = await import('../src/game/combat/packs/evermere/cantor.js');
    /** @type {Record<string, object>} */
    const kinds = {};
    for (const k of KINDS) {
      const sheet = sys.sheets.get(k);
      check(!!sheet, `${k}: no sheet`);
      check(sheet.canvas.width <= 4096 && sheet.canvas.height <= 4096, `${k}: the sheet is too big`, [sheet.canvas.width, sheet.canvas.height]);
      const list = sys.enemies.filter((e) => e.kind === k);
      check(list.length > 0 && list.every((e) => e.brain === BRAINS[k] && e.def.kind === k), `${k}: spawned with its brain and def`);
      kinds[k] = { sheet: `${sheet.canvas.width}×${sheet.canvas.height}`, enemies: list.length, def: !!ENEMY_DEFS[k] };
    }
    check(BRAINS.hushguard === hushguardBrain && BRAINS.cantor === cantorBrain, 'the Hushguard and the cantor run their own brains');
    check(BRAINS.frostwolf !== BRAINS.kobold && BRAINS.rimecrow !== BRAINS.bat, 'the wolf and the crow wrap their borrowed brains');
    const frames = ['evArc', 'evCore', 'evSeal', 'evWard', 'evShard', 'evBreath', 'evRing', 'evBite'];
    for (const f of frames) check(!!sys.atlasFrames[f], `the FX frame ${f} is in the atlas`);
    for (const p of ['evFrostBurst', 'evMotes', 'evRimePuff', 'evFeathers', 'evIceChips', 'evSnowKick', 'evBreathMist']) check(Object.hasOwn(PARTICLE_PRESETS, p), `the preset ${p} is registered`);
    const guards = sys.enemies.filter((e) => e.kind === 'hushguard');
    const arms = { sword: 0, halberd: 0 };
    for (const e of guards) arms[e.ai.arms]++;
    check(arms.sword > 0 && arms.halberd > 0, 'the Hushguard come with both arms', arms);
    const hal = guards.find((e) => e.ai.arms === 'halberd');
    const base = sys.sheets.get('hushguard');
    check(hal.sheet !== base && hal.sheet.poses.hurt === base.poses.h_hurt && hal.sprite.sheet === hal.sheet, 'a halberdier shows the halberd columns (its own hurt)');
    return { kinds, arms, programsAtLoad: C().stats().programsAtLoad, programs: G().engine.renderer.info.programs.length };
  },

  /**
   * The Hushguard's armour: a level-5 Hushguard and the player (level 3, god mode) in front of it;
   * the player's hits on the closed armour (× 0.35), the break (the poise emptied by the combo:
   * stagger, the core open, × 1.6, exposed, the core's FX), the core's 3 s, the seal (closed, poise
   * full, × 0.35 again). Then a break that kills inside the window.
   */
  /**
   * A status hold on a Hushguard (review EV-80): `glow` is read-only (before the fix it wrote × 1.6
   * every sub-step of a hold); the hold itself shows the core — × 1.6 from its first frame (set as it
   * begins, the brain's `cancel`), not a break (no window, nothing for a cantor to seal) — and the
   * armour is back (× 0.35) at the brain's first call after it.
   */
  async held() {
    const uid = 'guards#1';
    fresh({ level: 3, keep: ['guards'] });
    for (const e of foes('guards')) if (e.uid !== uid) e.vanish();
    const e = foe(uid);
    const ai = e.ai;
    G().teleport(e.position.x, e.position.z + 3.5);
    C().wake(uid);
    await run(30);
    check(Math.abs(e.vuln - 0.35) < 1e-6 && !ai.coreOpen, 'the armour is closed: × 0.35', { vuln: e.vuln });
    const breaks0 = ai.breaks;
    C().status(uid, { stun: 2 });
    await run(2);
    const heldVuln = e.vuln;
    check(e.held && Math.abs(heldVuln - 1.6) < 1e-6 && e.exposed && !ai.coreOpen && ai.breaks === breaks0, 'held: the core shows (× 1.6), not a break', { held: e.held, vuln: heldVuln, open: ai.coreOpen });
    // glow writes nothing but its output
    e.vuln = 0.5;
    e.brain.glow(e, [0, 0, 0, 0]);
    const afterGlow = e.vuln;
    e.vuln = heldVuln;
    check(afterGlow === 0.5, 'glow is read-only (it left the multiplier alone)', { afterGlow });
    await run(60);
    check(e.held && Math.abs(e.vuln - 1.6) < 1e-6, 'held: × 1.6 for the whole hold', { vuln: e.vuln });
    const n = await run(60 * 3, () => !e.held && Math.abs(e.vuln - 0.35) < 1e-6);
    check(!e.held && Math.abs(e.vuln - 0.35) < 1e-6 && !e.exposed, 'after the hold: the armour again (× 0.35)', { vuln: e.vuln, frames: n });
    return { heldVuln, afterGlow, closedAfter: +(n / 60).toFixed(2) };
  },

  async core() {
    const uid = 'guards#1';
    fresh({ level: 3, keep: ['guards'] });
    for (const e of foes('guards')) if (e.uid !== uid) e.vanish();
    const e = foe(uid);
    const ai = e.ai;
    G().teleport(e.position.x, e.position.z + 2.1);
    C().wake(uid);
    await run(30);
    check(Math.abs(e.vuln - 0.35) < 1e-6 && !ai.coreOpen, 'the armour is closed: × 0.35', { vuln: e.vuln });
    // hit until the core opens (the traveler / bellwarden combo: 52 poise a full combo; poise 60)
    const hits = [];
    let breaksSeen = 0;
    const onHit = (t, d) => {
      if (t !== e) return;
      // (the hit that broke it was dealt on the closed armour)
      const broke = ai.breaks > breaksSeen;
      breaksSeen = ai.breaks;
      hits.push({ d, core: ai.coreOpen && !broke });
    };
    SYS().events.on('hit', onHit);
    let frames = 0;
    let opened = -1;
    frames += await run(600, (i) => {
      C().aim(e.position.x, e.position.z);
      if (i % 8 === 0) C().press('attack');
      if (ai.coreOpen && opened < 0) opened = i;
      return ai.coreOpen && i > opened + 2;
    });
    check(ai.coreOpen && ai.breaks === 1, 'the combo broke the armour: the core is open', { breaks: ai.breaks, state: e.state, poise: e.poise });
    check(Math.abs(e.vuln - 1.6) < 1e-6 && e.exposed, 'the open core: × 1.6, exposed', { vuln: e.vuln, exposed: e.exposed });
    check(e.state === 'stagger', 'staggered by the break', e.state);
    const closedHits = hits.filter((h) => !h.core).map((h) => h.d);
    // the window: no attack while it is open; it seals after 3 s
    C().move(null);
    G().teleport(e.position.x, e.position.z + 4);
    let attacked = false;
    const t0 = SYS().ctx.time;
    frames += await run(400, () => {
      if (e.state === 'windup' || e.state === 'active') attacked = true;
      return !ai.coreOpen;
    });
    const openFor = +(SYS().ctx.time - t0).toFixed(2);
    check(!attacked, 'no attack while the core is open');
    check(!ai.coreOpen && ai.seals === 1, 'the core sealed again', { seals: ai.seals });
    check(Math.abs(e.vuln - 0.35) < 1e-6 && !e.exposed && e.poise === e.poiseMax, 'sealed: × 0.35, poise full', { vuln: e.vuln, poise: e.poise });
    // a second break, then the kill inside the window (open-core hits)
    G().teleport(e.position.x, e.position.z + 2.1);
    let killed = false;
    frames += await run(900, (i) => {
      C().aim(e.position.x, e.position.z);
      if (i % 8 === 0) C().press('attack');
      killed = !e.alive;
      return killed;
    });
    SYS().events.off('hit', onHit);
    const openHits = hits.filter((h) => h.core).map((h) => h.d);
    check(killed, 'the Hushguard fell', { hp: e.hp, breaks: ai.breaks });
    const mean = (a) => (a.length ? +(a.reduce((s, v) => s + v, 0) / a.length).toFixed(1) : 0);
    check(mean(openHits) > mean(closedHits) * 3, 'an open-core hit does far more than one on the armour', { open: mean(openHits), closed: mean(closedHits) });
    C().aim(null);
    return { closedHits: closedHits.slice(0, 6), openHits: openHits.slice(0, 6), meanClosed: mean(closedHits), meanOpen: mean(openHits), openFor, breaks: ai.breaks, seals: ai.seals, frames };
  },

  /**
   * The cantor: a choir Hushguard broken (`breakCore`), the cantor's call forced — the guard sealed
   * at once and warded (× 0.35 × 0.6 for 4 s, the ward's FX following it), the call's count.
   */
  async cantor() {
    fresh({ level: 8, keep: ['choir', 'choirguards'], x: 28, z: 48 });
    const { breakCore } = await import('../src/game/combat/packs/evermere/hushguard.js');
    const c = foe('choir#0');
    const g = foe('choirguards#0');
    for (const e of [c, g, foe('choirguards#1')]) C().wake(e.uid);
    await run(40);
    breakCore(g, SYS().ctx);
    check(g.ai.coreOpen, 'the guard is broken');
    c.ai.force = 'call';
    let rung = false;
    await run(240, () => {
      rung = c.ai.calls > 0;
      return rung;
    });
    check(rung, 'the cantor rang its call', { state: c.state, callT: c.ai.callT });
    check(!g.ai.coreOpen && g.ai.sealsByCantor === 1, 'the broken guard was sealed by the ring');
    check(Math.abs(g.vuln - 0.35 * 0.6) < 1e-6, 'warded: × 0.35 × 0.6', g.vuln);
    const fxWard = SYS().fx._live.some((x) => x.name === 'evWard' && x.follow === g.position);
    check(fxWard, 'the ward ring follows the guard');
    await run(4 * 60 + 10);
    check(Math.abs(g.vuln - 0.35) < 1e-6, 'the ward ended after 4 s', g.vuln);
    // a stagger breaks the call off
    c.ai.force = 'call';
    await run(60, () => c.state === 'windup' && c.fr >= 10);
    const calls0 = c.ai.calls;
    C().damage(c.uid, 1);
    c.poise = 0;
    c.receiveHit({ damage: 1, crit: false, mv: 1, kb: 0, kbDirX: 0, kbDirZ: 1, poise: 20, knockdown: false, source: 'melee', tag: 0, guarded: false }, SYS().ctx);
    await run(40);
    check(c.ai.calls === calls0, 'a stagger broke the call off');
    return { sealed: c.ai.sealed, calls: c.ai.calls, wardVuln: +(0.35 * 0.6).toFixed(3), cantorToken: c.def.token };
  },

  /**
   * The idle head-turn: a Hushguard on its post, the player walking past it at 6 u — `look` /
   * `lookB` toward her side, its body's facing kept; far away, its plain stance.
   */
  async head() {
    fresh({ keep: ['guards'], x: 4, z: 40 });
    const e = foe('guards#0');
    SYS().enemies.forEach((x) => { x._calmT = 1e9; });
    const seen = new Set();
    const f0 = { x: e.facing.x, z: e.facing.z };
    for (const x of [6, 12, 18]) {
      G().teleport(x, e.position.z + 6);
      await run(6);
      seen.add(e._poseName ?? e.sprite.animation);
    }
    check(seen.has('look') && seen.has('lookB'), 'it turned its head both ways', [...seen]);
    check(e.facing.x === f0.x && e.facing.z === f0.z, 'the body kept its facing');
    G().teleport(4, 60);
    await run(6);
    return { poses: [...seen], far: e._poseName ?? e.sprite.animation };
  },

  /**
   * One foe against the player: the others off the field, `uid` woken with the player `d` u in
   * front of it, its next move forced; runs until the move reaches `phase` and frame `at` of it.
   * @param {string} uid @param {string} move @param {{ phase?: string, at?: number, d?: number, side?: number }} [o]
   */
  async move(uid, move, { phase = 'windup', at = 18, d = 3, side = 0.9 } = {}) {
    const e0 = foe(uid);
    fresh({ keep: [uid.split('#')[0]] });
    for (const e of SYS().enemies) if (e !== e0 && e.alive) e.vanish();
    await run(10);
    const p = e0.position;
    G().teleport(p.x + side, p.z + d);
    G().game.player.facing.set(0, 0, -1);
    C().wake(uid);
    await run(30, () => e0.state === 'engage');
    e0.ai.force = move;
    let seen = false;
    const n = await run(480, () => {
      if (e0.state === 'windup') seen = true;
      return seen && e0.state === phase && e0.fr >= at;
    });
    check(seen, `${uid}: ${move} never wound up`, { state: e0.state, ai: e0.ai.move });
    return { uid, move: e0.ai.move, state: e0.state, fr: e0.fr, frames: n, markers: SYS().markerCount };
  },

  /** Run on `frames` frames (after `move`, for the strike's shot). @param {number} frames */
  async more(frames) {
    await run(frames);
    return SYS().enemies.filter((x) => x.alive && x.sprite.visible).map((x) => `${x.uid} ${x.state} ${x.fr}`);
  },

  /**
   * The wolves' howl: the pack woken round the player, the leader's howl forced — every wolf within
   * 14 u pressed in (its ring × 0.7) and ready (its cooldown cut).
   */
  async howl() {
    fresh({ keep: ['wolves'], x: 28, z: 30 });
    const pack = foes('wolves');
    for (const e of pack) C().wake(e.uid);
    await run(40);
    const lead = pack[0];
    lead.ai.force = 'howl';
    await run(60, () => lead.ai.howlF >= 0);
    await run(50, () => lead.ai.howlF < 0);
    const t = SYS().ctx.time;
    const pressed = pack.filter((e) => e.ai.pressEnd > t);
    check(pressed.length === pack.length, 'the howl pressed the whole pack in', pressed.length);
    await run(4);
    check(pack.slice(1).every((e) => Math.abs(e.ai.ring - e.ai.ring0 * 0.7) < 1e-6), 'their rings closer');
    return { pressed: pressed.length, ring: +pack[1].ai.ring.toFixed(2), ring0: +pack[1].ai.ring0.toFixed(2) };
  },

  /** Kill a foe and stop early in its fade (the death pose and its burst). @param {string} uid @param {number} [after] */
  async death(uid, after = 8) {
    const e = foe(uid);
    fresh({ keep: [uid.split('#')[0]] });
    for (const o of SYS().enemies) if (o !== e && o.alive) o.vanish();
    G().teleport(e.position.x, e.position.z + 3.5);
    await run(30);
    C().kill(uid);
    await run(after);
    return { uid, state: e.state, opacity: +e.sprite.opacity.toFixed(2) };
  },

  /**
   * A still line-up for art review: the given groups' foes in a row in front of the camera, AI
   * frozen, each in a pose and a facing.
   * @param {string[]} uids @param {string[]} poses @param {string[]} dirs @param {{ x?: number, z?: number, gap?: number }} [o]
   */
  async lineup(uids, poses, dirs, { x = 24, z = 44, gap = 2.6 } = {}) {
    fresh({ x: x + 1.2, z: z + 2.6 });
    const list = uids.map(foe);
    for (const e of SYS().enemies) if (!list.includes(e) && e.alive) e.vanish();
    C().freezeAI(true);
    const vec = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
    const x0 = x - (gap * (list.length - 1)) / 2;
    list.forEach((e, i) => {
      const px = x0 + i * gap;
      e.position.set(px, SYS().groundAt(px, z), z);
      const v = vec[dirs[i % dirs.length]] ?? vec.down;
      e.faceDir(v[0], v[1]);
      e.pose(poses[i % poses.length]);
    });
    await run(20);
    return list.map((e) => `${e.uid} ${e._poseName}`);
  },

  /**
   * The value steps of each foe's body as the screen shows it (review EV-46: the foes went
   * near-black at night). After `lineup`: the frame drawn with every foe, then once with each foe
   * hidden — the pixels that change are its body; their luminance (sRGB, 0–1) at the 10th, 50th and
   * 90th percentiles, beside the snow around it (the bounding box's unchanged pixels). Film grain,
   * dither and cast shadows are off for the draws (the same frame twice; a shadow is not a body);
   * the frame is drawn once more as it was after. The body's shares: `dark` (within 0.02 of its
   * darkest: the black floor, the outline), `light` (at least 0.6 × the snow's: reads on the snow at
   * night) and `mid` (between). `check`: three value steps per body — each share at least its
   * minimum (`min`; measured before the fix: the sword Hushguard's light 0.069 / 0.061 front / side,
   * the wolf's side 0.030, the cantor's mid 0.106 / 0.098; after: ≥ 0.105, ≥ 0.143, ≥ 0.145).
   * @param {string[]} uids @param {{ check?: boolean, min?: { dark: number, mid: number, light: number } }} [o]
   */
  async nightValues(uids, { check: assert = false, min = { dark: 0.1, mid: 0.14, light: 0.1 } } = {}) {
    const g = G();
    const eng = g.engine;
    const renderer = eng.renderer;
    const gl = renderer.getContext();
    const grade = g.game.postfx.settings.grade;
    const lighting = g.game.lighting.settings;
    const keep = { grain: grade.grain, dither: grade.dither, shadows: lighting.shadows };
    grade.grain = 0;
    grade.dither = 0;
    // (no cast shadows for the measure: a foe's shadow on the snow is not its body)
    lighting.shadows = false;
    const w = gl.drawingBufferWidth;
    const h = gl.drawingBufferHeight;
    const draw = () => {
      eng.step(1e-5, { render: true });
      renderer.setRenderTarget(null);
      const px = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return px;
    };
    const lum = (px, i) => (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
    const q = (a, f) => a[Math.min(a.length - 1, Math.floor(f * a.length))];
    const r3 = (v) => Math.round(v * 1000) / 1000;
    try {
      draw();
      const all = draw();
      const out = [];
      for (const uid of uids) {
        const e = foe(uid);
        const mesh = e.sprite.mesh;
        mesh.visible = false;
        const without = draw();
        mesh.visible = true;
        const body = [];
        let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let i = 0, p = 0; i < w * h; i++, p += 4) {
          const d = Math.abs(all[p] - without[p]) + Math.abs(all[p + 1] - without[p + 1]) + Math.abs(all[p + 2] - without[p + 2]);
          if (d < 24) continue;
          body.push(lum(all, p));
          const x = i % w;
          const y = (i / w) | 0;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
        const snow = [];
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const p = (y * w + x) * 4;
          const d = Math.abs(all[p] - without[p]) + Math.abs(all[p + 1] - without[p + 1]) + Math.abs(all[p + 2] - without[p + 2]);
          if (d < 6) snow.push(lum(all, p));
        }
        body.sort((a, b) => a - b);
        snow.sort((a, b) => a - b);
        const sn = q(snow, 0.5);
        const floor = body[0] ?? 0;
        const r = {
          uid, kind: e.kind, pose: e._poseName, px: body.length, q10: r3(q(body, 0.1)), q50: r3(q(body, 0.5)), q75: r3(q(body, 0.75)),
          q90: r3(q(body, 0.9)), q95: r3(q(body, 0.95)), q98: r3(q(body, 0.98)), snow: r3(sn),
          // the share of the body at the black floor, between, and light enough to read on the snow
          dark: r3(body.filter((v) => v <= floor + 0.02).length / (body.length || 1)),
          mid: r3(body.filter((v) => v > floor + 0.02 && v < 0.6 * sn).length / (body.length || 1)),
          light: r3(body.filter((v) => v >= 0.6 * sn).length / (body.length || 1)),
        };
        out.push(r);
        if (assert) {
          check(r.px > 200, `${uid}: no body found on screen`, r);
          check(r.dark >= min.dark && r.mid >= min.mid && r.light >= min.light, `${uid}: three value steps at night`, r);
        }
      }
      return out;
    } finally {
      grade.grain = keep.grain;
      grade.dither = keep.dither;
      lighting.shadows = keep.shadows;
      draw();
    }
  },

  /**
   * Tin beside its kin: the villager Tin (the companion's proposed look, `FIX.party`) between a
   * sword Hushguard and a halberdier, the AI frozen, all facing the camera.
   */
  async tin() {
    const tin = FIX.party.find((m) => m.id === 'tin');
    const x = FIX.spawn.x - 3 + FIX.party.indexOf(tin) * 3;
    const z = FIX.spawn.z + 1.5;
    fresh({ x: x + 0.6, z: z + 2.6 });
    const sword = SYS().enemies.find((e) => e.kind === 'hushguard' && e.ai.arms === 'sword');
    const hal = SYS().enemies.find((e) => e.kind === 'hushguard' && e.ai.arms === 'halberd');
    for (const e of SYS().enemies) if (e !== sword && e !== hal && e.alive) e.vanish();
    C().freezeAI(true);
    sword.position.set(x - 1.9, SYS().groundAt(x - 1.9, z), z);
    hal.position.set(x + 1.9, SYS().groundAt(x + 1.9, z), z);
    for (const e of [sword, hal]) {
      e.faceDir(0, 1);
      e.pose('idle0');
    }
    await run(20);
    return { tin: tin.spec, sword: sword.uid, halberd: hal.uid };
  },

  /** No program compiled since `ready` (the fights, the deaths, every effect). */
  programs() {
    const now = G().engine.renderer.info.programs.length;
    const s = C().stats();
    check(now === _programs0, `programs grew in play: ${_programs0} → ${now}`);
    return { atReady: _programs0, now, atLoad: s.programsAtLoad, drawCalls: G().state().drawCalls };
  },

  /**
   * The worst view: the four demo packs and the choir woken round the player (god mode, the AI
   * fighting) — the most draw calls, live effects and markers over `frames` frames, then the GPU
   * stage timings (minimum ms).
   * @param {{ warm?: number, frames?: number }} [o]
   */
  async brawl({ warm = 180, frames = 180 } = {}) {
    fresh({ x: 28, z: 31 });
    const groups = ['guards', 'wolves', 'crows', 'choir', 'choirguards'];
    for (const gid of groups) for (const e of foes(gid)) C().wake(e.uid);
    await run(warm);
    const g = G();
    g.postfx.enableTimings(true);
    let draw = 0;
    let fx = 0;
    let markers = 0;
    let fighting = 0;
    await run(frames, () => {
      draw = Math.max(draw, g.state().drawCalls ?? 0);
      const st = C().stats();
      fx = Math.max(fx, st.pools.fx);
      markers = Math.max(markers, st.pools.markers);
      fighting = Math.max(fighting, SYS().enemies.filter((e) => e.alive && e.aggro).length);
    });
    const r2 = (v) => Math.round(v * 100) / 100;
    /** @type {Record<string, number>} */
    const min = {};
    for (const [k, v] of Object.entries(g.postfx.timingsMin ?? {})) min[k] = r2(Number(v));
    return { drawCallsMax: draw, fxMax: fx, markersMax: markers, foesFighting: fighting, gpuMin: min };
  },

  /** GPU timings (minimum ms per stage) and the most draw calls over `frames` frames of the current view. */
  async perf(frames = 120) {
    const g = G();
    g.postfx.enableTimings(true);
    let draw = 0;
    await run(frames, () => { draw = Math.max(draw, g.state().drawCalls ?? 0); });
    const r2 = (v) => Math.round(v * 100) / 100;
    /** @type {Record<string, number>} */
    const min = {};
    for (const [k, v] of Object.entries(g.postfx.timingsMin ?? {})) min[k] = r2(Number(v));
    return { drawCalls: draw, gpuMin: min };
  },
};

// =============================================================================================
// The probes: a careless player (no dodging, the skills when they come up) and the party of the
// region against a pack, in fixed steps, god mode off. EVERMERE_CAMPAIGN.md §10: a pack fight
// 15–40 s for the party offered.
// =============================================================================================

/**
 * The scenarios: the groups, the player's level, the companions in the party.
 * @type {Readonly<Record<string, { groups: string[], level: number, party: string[], note: string }>>}
 */
export const PROBES = Object.freeze({
  prologue: { groups: ['p_prologue'], level: 3, party: [], note: 'Evermere: Linnet alone, three Hushguard (Lv 3)' },
  wood3: { groups: ['p_wood3'], level: 3, party: ['corin'], note: 'the Blossomwood: + Corin, three wolves (Lv 3)' },
  wood: { groups: ['p_wood'], level: 4, party: ['corin'], note: 'the Blossomwood: + Corin, four wolves (Lv 4)' },
  wood5: { groups: ['p_wood5'], level: 5, party: ['corin'], note: 'the Blossomwood: + Corin, five wolves (Lv 5)' },
  salt: { groups: ['p_salt', 'p_salt_c'], level: 6, party: ['corin', 'wenna'], note: 'Saltcombe: + Wenna, two Hushguard and three crows (Lv 6)' },
  amber: { groups: ['p_amber', 'p_amber_c', 'p_amber_r'], level: 8, party: ['corin', 'wenna', 'tin'], note: 'Amberfield: + Tin, two Hushguard, a cantor, two crows (Lv 8)' },
  rime: { groups: ['p_rime', 'p_rime_h'], level: 10, party: ['corin', 'wenna', 'tin'], note: 'Rimeholt: four wolves and two elite Hushguard (Lv 10)' },
  saltswarm: { groups: ['p_salt_sw'], level: 6, party: ['corin', 'wenna'], note: 'Saltcombe, the boarding swarm: five Hushguard (Lv 6)' },
  rimeswarm: { groups: ['p_rime_sw', 'p_rime_swc'], level: 10, party: ['corin', 'wenna', 'tin'], note: 'Rimeholt, the stair swarm: seven Hushguard and two cantors (Lv 10)' },
});

/**
 * The party of a probe: the companions it lists join (as their classes), the others leave.
 * @param {string[]} ids
 */
async function partyOf(ids) {
  const g = G();
  const now = g.party.info()?.members.map((m) => m.id) ?? [];
  for (const id of now) if (!ids.includes(id)) g.party.leave(id);
  for (const id of ids) {
    if (now.includes(id)) continue;
    const m = FIX.party.find((x) => x.id === id);
    const r = await g.party.join(id, { cls: m.cls, preset: 'balanced' });
    check(!!r, `${id} did not join as ${m.cls}`);
  }
  // (the members walk in: a few frames on their trail)
  await run(10);
  return SYS().allies.map((a) => a.id);
}

/**
 * The careless player's frame (as party_vq.js `carelessFrame`): the nearest live foe aimed at, closed
 * to 1.9 u, attacked; the skills when they are up (the third among three foes, the first among two,
 * the second at range); a draught under 30 % HP. No dodging.
 * @param {Enemy[]} list @param {number} k @param {boolean} skills the skills too (else the combo and the draughts only)
 */
function carelessFrame(list, k, skills) {
  const c = C();
  const P = SYS().player.position;
  let best = null;
  let bd = Infinity;
  for (const e of list) {
    if (!e.alive) continue;
    const d = Math.hypot(e.position.x - P.x, e.position.z - P.z);
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  if (!best) {
    c.move(0, 0);
    return;
  }
  c.aim(best.position.x, best.position.z);
  const pl = c.state().player;
  if (k % 6 === 0 && pl.action == null) {
    const near = (r) => list.filter((e) => e.alive && Math.hypot(e.position.x - P.x, e.position.z - P.z) < r).length;
    const cd = pl.cooldowns;
    if (pl.hp < pl.hpMax * 0.3 && pl.potions > 0) c.press('draught');
    else if (!skills) { /* the combo only */ } else if (pl.level >= 8 && pl.mp >= 30 && cd[2] <= 0 && near(5.2) >= 3) c.press('skill3');
    else if (pl.mp >= 8 && cd[0] <= 0 && near(3.4) >= 1) c.press('skill1');
    else if (pl.level >= 5 && pl.mp >= 16 && cd[1] <= 0 && bd > 2.4 && bd < 7) c.press('skill2');
  }
  if (bd > 1.9 + best.radius) {
    const l = bd || 1;
    c.move((best.position.x - P.x) / l, (best.position.z - P.z) / l);
  } else {
    c.move(0, 0);
    if (k % 10 === 0) c.press('attack');
  }
}

/**
 * One probe: the party of the region joined, a fresh state (god mode off, the player at the
 * region's level with 3 draughts), the pack woken; the careless player and the companions fight
 * until it is down, the player falls or `seconds` pass. The seconds, the player's worst HP (the %
 * lost), draughts drunk, the companions' downs, who killed what, breaks and seals.
 * @param {string} name @param {{ seconds?: number, skills?: boolean }} [o]
 */
export async function probe(name, { seconds = 120, skills = true } = {}) {
  const P = PROBES[name];
  check(!!P, `no probe ${name}`);
  const g0 = FIX.groups[P.groups[0]];
  fresh({ level: P.level, god: false, keep: P.groups, x: g0.at[0], z: g0.at[1] + 9 });
  await partyOf(P.party);
  fresh({ level: P.level, god: false, keep: P.groups, x: g0.at[0], z: g0.at[1] + 9 });
  C().healAllies();
  const sys = SYS();
  const list = P.groups.flatMap(foes);
  for (const e of list) C().wake(e.uid);
  const pc = sys.pc;
  const hpMax = pc.hpMax;
  let minHp = pc.hp;
  const potions0 = pc.potions;
  const kills0 = sys.kills;
  const allyKills0 = sys.allies.reduce((s, a) => s + a.kills, 0);
  let downs = 0;
  const onDown = () => { downs++; };
  sys.events.on('allyDown', onDown);
  let died = false;
  const N = Math.round(seconds * 60);
  let frames = 0;
  try {
    frames = await run(N, (k) => {
      if (!pc.alive) {
        died = true;
        return true;
      }
      carelessFrame(list, k, skills);
      if (pc.hp < minHp) minHp = pc.hp;
      return list.every((e) => !e.alive);
    }, 30); // (drawn every 30th frame: the fight is the same — fixed steps — and a busy GPU does not time it out)
  } finally {
    sys.events.off('allyDown', onDown);
    C().move(null);
    C().aim(null);
  }
  const guards = list.filter((e) => e.kind === 'hushguard');
  const cantors = list.filter((e) => e.kind === 'cantor');
  const allyKills = sys.allies.reduce((s, a) => s + a.kills, 0) - allyKills0;
  return {
    probe: name, kit: pc.kit.id + (skills ? '' : ' (combo only)'), note: P.note, party: sys.allies.map((a) => `${a.id}:${a.cls}`), playerLevel: P.level,
    foes: list.map((e) => `${e.kind}${e.elite ? '*' : ''}@${e.level}`).join(' '), seconds: +(frames / 60).toFixed(1),
    cleared: list.every((e) => !e.alive), died, lostPct: Math.round((100 * (hpMax - Math.max(0, minHp))) / hpMax),
    draughts: potions0 - pc.potions, allyDowns: downs, kills: sys.kills - kills0, byAllies: allyKills,
    breaks: guards.reduce((s, e) => s + e.ai.breaks, 0), seals: guards.reduce((s, e) => s + e.ai.seals, 0),
    sealsByCantor: guards.reduce((s, e) => s + e.ai.sealsByCantor, 0), calls: cantors.reduce((s, e) => s + e.ai.calls, 0),
  };
}

/**
 * Make the player the campaign's bellwarden (its kit: Peal, Toll, Carillon at 3 / 5 / 8) — the
 * level swapped in again (as sandbox/combat_ev.js `bellwarden`).
 */
export async function bellwarden() {
  const g = G().game;
  g.engine.manualStep = false;
  g.playerKit = 'bellwarden';
  await g.swapLevel(g.level, { source: g.source });
  const r = await ready();
  return { kit: SYS().pc.kit.id, ...r };
}
