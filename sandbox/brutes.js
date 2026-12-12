/**
 * The brutes of Vanquish the Evil Dragon (docs/contracts/DRAGON_CAMPAIGN.md §5.3, §6.7) — the
 * Drakeborn Ravager, the Ashen Hellhound and the Wyrmcult Pyromancer: their sheets for art review,
 * a fixture level with a group of each besieging a house, and the scripted checks of
 * `sandbox/brutes.*.json`.
 *
 * Nothing here is part of the game; it is a verification tool.
 */
import { createEnemySheet } from '../src/engine/pixel/MonsterSprites.js';
import { createFxAtlas } from '../src/engine/pixel/FxSprites.js';
import { FRAMES as BRUTE_FRAMES } from '../src/engine/pixel/fx/bruteFx.js';
import { createEmptyLevel, addObject, setTile, normalizeLevel } from '../src/engine/level/LevelFormat.js';
import { saveLocalLevel } from '../src/engine/level/LevelStorage.js';

/**
 * @import { Enemy } from '../src/game/combat/Enemy.js'
 * @import { Level } from '../src/engine/level/types.js'
 */

/** The brutes' kinds. */
export const KINDS = /** @type {const} */ (['drakeborn', 'ashhound', 'wyrmcaller']);

// =============================================================================================
// Art review: every sheet × pose × direction, zoomed (any page of the dev server)
// =============================================================================================

/**
 * Replace the page with the brutes' sheets (the columns `cols`, or all), zoomed `z` times.
 * @param {{ kinds?: string[], z?: number, bg?: string, cols?: string[] }} [o]
 * @returns {Record<string, { fw: number, fh: number, columns: number, width: number, poses: string[] }>}
 */
export function sheets({ kinds = [...KINDS], z = 4, bg = '#5b6a62', cols = null } = {}) {
  document.body.innerHTML = '';
  document.body.style.cssText = `margin:0;padding:12px;background:${bg};color:#e8dcc0;font:12px/1.3 monospace;`;
  /** @type {Record<string, any>} */
  const out = {};
  for (const k of kinds) {
    const s = createEnemySheet(/** @type {any} */ (k));
    const names = Object.entries(s.poses).filter(([n, c]) => n === Object.keys(s.poses).find((m) => s.poses[m] === c)).map(([n]) => n);
    const pick = cols ? names.filter((n) => cols.includes(n)) : names;
    const title = document.createElement('div');
    title.textContent = `${k} ${s.frameWidth}×${s.frameHeight} · ${s.columns} columns (${s.canvas.width} px) · ${pick.join(' ')}`;
    title.style.margin = '6px 0';
    document.body.append(title);
    const cv = document.createElement('canvas');
    cv.width = pick.length * s.frameWidth * z;
    cv.height = s.rows * s.frameHeight * z;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    pick.forEach((n, i) => {
      const col = s.poses[n];
      for (let r = 0; r < s.rows; r++) {
        // a checker behind each frame shows the transparent margin
        g.fillStyle = (i + r) % 2 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';
        g.fillRect(i * s.frameWidth * z, r * s.frameHeight * z, s.frameWidth * z, s.frameHeight * z);
        g.drawImage(s.canvas, col * s.frameWidth, r * s.frameHeight, s.frameWidth, s.frameHeight,
          i * s.frameWidth * z, r * s.frameHeight * z, s.frameWidth * z, s.frameHeight * z);
      }
    });
    document.body.append(cv);
    out[k] = { fw: s.frameWidth, fh: s.frameHeight, columns: s.columns, width: s.canvas.width, poses: pick };
    s.dispose();
  }
  return out;
}

/**
 * The brutes' FX frames (src/engine/pixel/fx/bruteFx.js) as the game tints them (an HDR colour
 * clamped to the screen's range: a preview, not the bloom), every animation frame, zoomed `z`.
 * @param {{ z?: number }} [o]
 * @returns {Record<string, string>} frame → its size and count
 */
export function fxFrames({ z = 4 } = {}) {
  const TINT = {
    bruteCleave: [1.9, 1.7, 1.45], bruteQuake: [2.3, 0.95, 0.32], bruteBreath: [2.4, 1.05, 0.32], bruteFireball: [3.0, 1.35, 0.42],
    brutePillar: [2.4, 1.05, 0.32], bruteSigil: [2.2, 0.9, 0.28], bruteFlames: [2.3, 1.0, 0.3], bruteBite: [2.1, 1.45, 0.75],
    bruteClaw: [1.9, 1.25, 0.6],
  };
  document.body.innerHTML = '';
  document.body.style.cssText = 'margin:0;padding:12px;background:#2a2630;color:#e8dcc0;font:12px/1.3 monospace;';
  const atlas = createFxAtlas();
  const src = atlas.canvas.getContext('2d').getImageData(0, 0, atlas.canvas.width, atlas.canvas.height);
  /** @type {Record<string, string>} */
  const out = {};
  for (const [name, spec] of Object.entries(BRUTE_FRAMES)) {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;align-items:flex-end;margin:6px 0;';
    const label = document.createElement('div');
    label.textContent = `${name} ${spec.w}×${spec.h}×${spec.n}`;
    label.style.width = '190px';
    row.append(label);
    const f = atlas.frames[name];
    const tint = TINT[name] ?? [1, 1, 1];
    for (let i = 0; i < spec.n; i++) {
      const [u0, , , v1] = f.rects[i];
      const x0 = Math.round(u0 * atlas.canvas.width);
      const y0 = Math.round((1 - v1) * atlas.canvas.height);
      const cv = document.createElement('canvas');
      cv.width = spec.w * z;
      cv.height = spec.h * z;
      const g = cv.getContext('2d');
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
    document.body.append(row);
    out[name] = `${spec.w}×${spec.h}×${spec.n}`;
  }
  atlas.texture.dispose();
  return out;
}

/**
 * Frames whose art reaches the sheet's clip margin (the kit clears a 2 px border at the top and
 * sides: anything painted there is cut flat): per kind, `pose/row: n` for each frame with more than
 * `max` opaque pixels on its outermost kept row or columns (the outline of art cut at the margin).
 * @param {number} [max]
 * @returns {Record<string, string[]>}
 */
export function edges(max = 2) {
  /** @type {Record<string, string[]>} */
  const out = {};
  for (const k of KINDS) {
    const s = createEnemySheet(k);
    const g = s.canvas.getContext('2d');
    const d = g.getImageData(0, 0, s.canvas.width, s.canvas.height).data;
    const W = s.canvas.width;
    const names = Object.keys(s.poses).filter((n, i, a) => a.findIndex((m) => s.poses[m] === s.poses[n]) === i);
    const list = [];
    for (const n of names) {
      for (let r = 0; r < s.rows; r++) {
        const x0 = s.poses[n] * s.frameWidth;
        const y0 = r * s.frameHeight;
        let c = 0;
        const a = (x, y) => d[((y0 + y) * W + x0 + x) * 4 + 3];
        for (let x = 0; x < s.frameWidth; x++) if (a(x, 1)) c++;
        for (let y = 0; y < s.frameHeight; y++) { if (a(1, y)) c++; if (a(s.frameWidth - 2, y)) c++; }
        if (c > max) list.push(`${n}/${r}: ${c}`);
      }
    }
    out[k] = list;
    s.dispose();
  }
  return out;
}

/** The poses each brain shows (a pose a sheet lacks would show `idle0`). */
const BRAIN_POSES = Object.freeze({
  drakeborn: ['windup', 'attack', 'follow', 'cleave2', 'slamWind', 'slam', 'goreWind', 'gore0', 'gore1', 'roar', 'hurt', 'dead'],
  ashhound: ['windup', 'attack', 'crouch', 'leap', 'land', 'breathWind', 'breath0', 'breath1', 'claw0', 'claw1', 'howl', 'hurt', 'dead'],
  wyrmcaller: ['windup', 'attack', 'throw', 'channel', 'blink', 'hurt', 'dead'],
});

/**
 * The sheets' checks (throws on a failure): every pose a brain shows exists, no frame's art reaches
 * the clip margin (`edges`), the width stays within 4096 px, glow texels (alpha 204) exist.
 */
export function checkArt() {
  const cut = edges();
  /** @type {Record<string, object>} */
  const out = {};
  for (const k of KINDS) {
    check(cut[k].length === 0, `${k}: art cut at the clip margin`, cut[k]);
    const s = createEnemySheet(k);
    for (const n of BRAIN_POSES[k]) check(Object.hasOwn(s.poses, n), `${k}: no pose "${n}"`);
    check(s.canvas.width <= 4096, `${k}: ${s.canvas.width} px wide`);
    const d = s.canvas.getContext('2d').getImageData(0, 0, s.canvas.width, s.canvas.height).data;
    let glow = 0;
    let opaque = 0;
    for (let i = 3; i < d.length; i += 4) { if (d[i] === 204) glow++; else if (d[i] === 255) opaque++; }
    check(glow > 0, `${k}: no glow texels`);
    out[k] = { frame: `${s.frameWidth}×${s.frameHeight}`, columns: s.columns, width: s.canvas.width, glow, opaque };
    s.dispose();
  }
  return out;
}

// =============================================================================================
// The fixture: three houses on open ground, a group besieging each, three villagers who join as
// the party (cleric, ice mage, greatshield). Built in-page (no file in public/levels/):
//   import('/sandbox/brutes.js').then((m) => m.saveFixture())  →  game.html?level=local:brutes-fixture&autostart=1
// =============================================================================================

export const SLOT = 'brutes-fixture';

/** Named points (world units) and the groups. */
export const FIX = Object.freeze({
  spawn: Object.freeze({ x: 32.5, z: 46.5 }),
  groups: Object.freeze({
    // (each pack comes from another side: the east, the west, the south-east)
    drakes: Object.freeze({ kind: 'drakeborn', house: [14, 17], at: [20, 16.5], n: 4 }),
    hounds: Object.freeze({ kind: 'ashhound', house: [32, 17], at: [26.5, 17.5], n: 5 }),
    callers: Object.freeze({ kind: 'wyrmcaller', house: [50, 17], at: [55.5, 22], n: 3 }),
  }),
  /** Villagers who join: id, class, look. */
  party: Object.freeze([['seraphine', 'cleric', 'cleric'], ['lyra', 'icemage', 'scholar'], ['brannoc', 'greatshield', 'guard']]),
});

/** @returns {Level} a raw luminati-level (normalise before use: `saveFixture` does) */
export function makeFixture() {
  const L = createEmptyLevel({ name: 'Brutes Fixture', width: 64, depth: 52, fill: 'd', level: 2, border: 2 });
  L.subtitle = 'Houses under Siege';
  Object.assign(L.environment, { timeOfDay: 12, clock: false, weather: 'clear', music: false, dust: false });
  L.spawn = { x: FIX.spawn.x, z: FIX.spawn.z, facing: 'up' };
  const rect = (i0, i1, j0, j1, ch) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) setTile(L, i, j, ch); };
  // a road from the spawn north, a street along the houses' fronts
  rect(31, 33, 26, 49, '.');
  rect(6, 58, 22, 23, '.');
  // tufts of grass at the edges, sand drifts
  rect(3, 9, 30, 48, 'g');
  rect(55, 60, 28, 48, 'g');
  rect(20, 27, 34, 40, 's');
  for (const [gid, g] of Object.entries(FIX.groups)) {
    const [hx, hz] = g.house;
    const house = addObject(L, 'house', hx, hz, { opts: { width: 5, depth: 4, seed: hx } });
    house.id = `house_${gid}`;
    const o = addObject(L, 'enemy', g.at[0], g.at[1], { kind: g.kind, count: g.n, radius: 2.2, level: 10, elite: false, name: '' });
    o.id = gid;
    o.besiege = [hx, hz, 3.4];
  }
  // a story (one event: the level needs one for a story scene, so the besiegers' idle runs in the
  // combat's ambient step — `scene()`)
  const ev = addObject(L, 'event', 60, 48, { on: 'use', run: ['toast The road is quiet.'] });
  Object.assign(ev, { minX: 59, maxX: 61, minZ: 47, maxZ: 49 });
  ev.id = 'ev_road';
  FIX.party.forEach(([id, , preset], i) => {
    const n = addObject(L, 'npc', FIX.spawn.x - 2 + i * 2, FIX.spawn.z + 1.5, { name: id[0].toUpperCase() + id.slice(1), preset, behaviour: 'post', facing: 'up' });
    n.id = id;
  });
  return L;
}

/** Save the fixture (normalised) into this browser's level storage. @returns {string} the slot */
export function saveFixture() {
  const { level, warnings } = normalizeLevel(makeFixture());
  if (warnings.length) console.warn('[brutes]', warnings.join('; '));
  return saveLocalLevel(SLOT, level);
}

// =============================================================================================
// Scripted checks (sandbox/brutes.*.json). The engine steps by hand (`engine.manualStep`) from
// `ready()` on, 1/60 s a frame, so every check repeats frame for frame. A failed check throws
// (a page error: the harness exits 1); each returns its numbers for the report.
// =============================================================================================

const G = () => window.__game;
const C = () => window.__game.combat;
const SYS = () => window.__game.game.combat;
const tick = () => new Promise((r) => setTimeout(r, 0));

/** @param {boolean} ok @param {string} msg @param {unknown} [detail] */
function check(ok, msg, detail) {
  if (!ok) throw new Error(`[brutes] ${msg}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ''}`);
}

let _programs0 = 0;

/** Wait for the level, switch to manual stepping; the program count after the warm-up. */
export async function ready(ms = 90000) {
  const t0 = performance.now();
  while (!(window.__game?.game?.combat && window.__luminati?.loadMs && !document.getElementById('loading'))) {
    if (performance.now() - t0 > ms) throw new Error('[brutes] the fixture did not load');
    await new Promise((r) => setTimeout(r, 100));
  }
  const g = G();
  g.engine.manualStep = true;
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  for (let i = 0; i < 10; i++) g.engine.step(1 / 60);
  _programs0 = g.engine.renderer.info.programs.length;
  return { programs: _programs0, atLoad: C().stats().programsAtLoad, loadMs: window.__luminati.loadMs };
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
function foes(gid) {
  return SYS().enemies.filter((e) => e.uid.startsWith(`${gid}#`));
}

/**
 * A fresh, seeded state: the reset hook, the player at (x, z) at level 10, god mode as asked.
 * @param {{ x?: number, z?: number, god?: boolean, calm?: boolean }} [o] calm: no foe notices the
 *   player by sight (for the besieging shots; within 3 u they still do)
 */
export function fresh({ x = FIX.spawn.x, z = FIX.spawn.z, god = true, calm = false } = {}) {
  const c = C();
  c.seed(1);
  c.reset();
  c.freezeAI(false);
  c.god(god);
  c.allyGod(false);
  c.move(null);
  c.aim(null);
  c.setPlayer({ level: 10, potions: 3 });
  G().game.player.facing.set(0, 0, -1);
  SYS()._checkT = 0;
  G().teleport(x, z);
  for (const e of SYS().enemies) e._calmT = calm ? 1e9 : 0;
  return C().state().player;
}

/** The siege state of a brute's brain (null for other kinds). @param {Enemy} e */
const siegeOf = (e) => e.ai?.siege ?? null;

/**
 * Besieging: every brute walks to its own spot round its house (standable, ≥ 1.3 u from the
 * others'), faces it and strikes in turn; nobody aggroes, nobody is hurt. Runs 7 s.
 */
export async function besiege() {
  fresh({ calm: true });
  const hp0 = C().state().player.hp;
  const out = {};
  for (const gid of Object.keys(FIX.groups)) {
    // (the player near the house: groups farther than 32 u sleep)
    const g = FIX.groups[gid];
    G().teleport(g.house[0], g.house[1] + 8);
    await run(420);
    const list = foes(gid);
    const spots = [];
    for (const e of list) {
      const s = siegeOf(e);
      check(!!s && s.planned && s.there, `${e.uid}: not at its spot after 7 s`, { s, pos: [e.position.x, e.position.z] });
      check(!e.aggro && e.state === 'idle', `${e.uid}: left its siege (${e.state}, aggro ${e.aggro})`);
      const d = Math.hypot(e.position.x - s.sx, e.position.z - s.sz);
      check(d < 0.6, `${e.uid}: ${d.toFixed(2)} u from its spot`);
      check(SYS().standable(s.sx, s.sz), `${e.uid}: its spot is not standable`, [s.sx, s.sz]);
      check(s.n >= 1 || s.hit, `${e.uid}: never struck the house`, s);
      spots.push([+s.sx.toFixed(2), +s.sz.toFixed(2), +Math.hypot(s.sx - e.besiege.x, s.sz - e.besiege.z).toFixed(2), +Math.hypot(s.wx - s.sx, s.wz - s.sz).toFixed(2), s.n]);
    }
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
      const d = Math.hypot(spots[i][0] - spots[j][0], spots[i][1] - spots[j][1]);
      check(d >= 1.3, `${gid}: two spots ${d.toFixed(2)} u apart`, [spots[i], spots[j]]);
    }
    out[gid] = spots;
  }
  check(C().state().player.hp === hp0, 'the besiegers hurt the player', [hp0, C().state().player.hp]);
  check(!SYS().engaged, 'the combat is engaged by besieging');
  check(SYS().markerCount === 0, 'a besieger shows a ground marker', SYS().markerCount);
  check(SYS().enemies.every((e) => !e.aggro && !e.token), 'a besieger aggroed or holds a token');
  return out;
}

/**
 * The besieging idle in a story scene (the combat's ambient step, `ctx.ambient`): the player stands
 * 2.5 u from a pack (well within its aggro) while a scene holds it; for `n` frames the packs must
 * strike their houses (cycles counted) and the pyromancers fling their bolts, nobody notices the
 * player, nobody is hurt, no marker or token is taken; after the scene the pack near the player
 * turns on it. Stops after `shotAt` frames for a screenshot when given (the scene still holding).
 * @param {{ gid?: string, n?: number, shotAt?: number }} [o]
 */
export async function scene({ gid = 'drakes', n = 240, shotAt = 0 } = {}) {
  const sys = SYS();
  check(!!G().story, 'the fixture has no story (the event)');
  fresh();
  const g = FIX.groups[gid];
  // the packs settle at their spots first
  G().teleport(g.house[0], g.house[1] + 8);
  for (const e of sys.enemies) e._calmT = 1e9;
  await run(360);
  for (const e of sys.enemies) e._calmT = 0;
  const pack = foes(gid);
  const near = pack[0];
  // (a scene a little longer than the frames watched)
  G().story.run([`wait ${((shotAt || n) + 40) / 60}`]);
  let held = -1;
  await run(30, (i) => { if (G().game.story?.run) { held = i; return true; } });
  check(held >= 0, 'the scene did not start');
  G().teleport(near.position.x + 2.5, near.position.z);
  const hp0 = C().state().player.hp;
  const n0 = new Map(sys.enemies.map((e) => [e, e.ai?.siege?.n ?? 0]));
  const seen = { ambient: 0, aggro: 0, markers: 0, tokens: 0, shots: 0 };
  let hurts = 0;
  const onHurt = () => { hurts++; };
  sys.events.on('playerHurt', onHurt);
  const frames = shotAt || n;
  try {
    await run(frames, () => {
      const st = C().state();
      if (st.ambient) seen.ambient++;
      if (sys.enemies.some((e) => e.aggro)) seen.aggro++;
      seen.markers = Math.max(seen.markers, sys.markerCount);
      if (sys.enemies.some((e) => e.token)) seen.tokens++;
      seen.shots = Math.max(seen.shots, sys.projectiles.count);
    });
  } finally {
    sys.events.off('playerHurt', onHurt);
  }
  const cycles = {};
  for (const [id] of Object.entries(FIX.groups)) {
    const list = foes(id).filter((e) => e.ai?.siege?.there);
    cycles[id] = list.reduce((k, e) => k + (e.ai.siege.n - n0.get(e)), 0);
  }
  const out = { frames, seen, cycles, hurts, hp: C().state().player.hp, hp0 };
  if (shotAt) return out;
  check(seen.ambient === frames, 'the scene did not run the ambient step every frame', seen);
  check(seen.aggro === 0 && seen.tokens === 0 && seen.markers === 0, 'a besieger noticed the player, took a token or showed a marker', seen);
  check(hurts === 0 && out.hp === hp0, 'someone was hurt in the scene', out);
  // (the pack in view: the ambient step runs the idle foes near the camera; far ones may sleep)
  check(cycles[gid] >= 3, `the ${gid} did not strike their house in the scene`, cycles);
  if (gid === 'callers') check(seen.shots > 0, 'no pyromancer flung its fire in the scene', seen);
  // the scene over: the pack beside the player turns on it
  let ended = -1;
  await run(240, (i) => { if (!G().game.story?.run && !G().game.busy) { ended = i; return true; } });
  check(ended >= 0, 'the scene did not end');
  await run(60);
  check(pack.some((e) => e.aggro), 'after the scene the pack beside the player did not notice it', pack.map((e) => e.state));
  return out;
}

/**
 * Stand the player `d` u south of a group's house (the brutes calm: a shot of the siege).
 * @param {string} gid @param {number} [d] @param {number} [frames] @param {number} [zoom] camera distance (0: the game's)
 */
export async function lookAt(gid, d = 7.5, frames = 90, zoom = 0) {
  const g = FIX.groups[gid];
  for (const e of SYS().enemies) e._calmT = 1e9;
  G().teleport(g.house[0], g.house[1] + d);
  if (zoom) G().game.rig.distanceTarget = zoom;
  await run(frames);
  return foes(gid).map((e) => `${e.uid} ${e.state} ${siegeOf(e)?.n ?? '-'}`);
}

/** Show or hide the UI overlay (HUD, labels: clean screenshots of the 3D view). @param {boolean} on */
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

/**
 * One brute against the player: the others killed, `uid` woken with the player `d` u in front of
 * it, its next move forced; runs until the move reaches `phase` ('windup' | 'active' | 'recover')
 * and frame `at` of it, then stops for a screenshot.
 * @param {string} uid @param {string} move @param {{ phase?: string, at?: number, d?: number, god?: boolean }} [o]
 */
export async function attack(uid, move, { phase = 'windup', at = 18, d = 3, god = true } = {}) {
  const e0 = SYS().enemies.find((x) => x.uid === uid);
  check(!!e0, `no enemy ${uid}`);
  fresh({ god });
  for (const e of SYS().enemies) if (e !== e0) e.vanish();
  await run(50);
  const p = e0.position;
  G().teleport(p.x, p.z + d);
  G().game.player.facing.set(0, 0, -1);
  C().wake(uid);
  // past the notice and the roar, then the forced move
  let frames = 0;
  frames += await run(120, () => e0.state === 'engage' && !e0.ai.roar && !e0.ai.snarl);
  e0.ai.force = move;
  let seen = false;
  frames += await run(400, () => {
    if (e0.state === 'windup') seen = true;
    return seen && e0.state === phase && e0.fr >= at;
  });
  check(seen, `${uid}: ${move} never wound up`, { state: e0.state, ai: e0.ai.move });
  return { uid, move: e0.ai.move, state: e0.state, fr: e0.fr, frames, hp: C().state().player.hp, markers: SYS().markerCount };
}

/**
 * The pyromancer's blink: the player 2.5 u from `uid`, the blink forced; stops `at` frames into it
 * (it then reappears 14 f in: the fire circle left behind erupts 30 f later).
 * @param {string} uid @param {number} [at]
 */
export async function blink(uid, at = 6) {
  const e0 = SYS().enemies.find((x) => x.uid === uid);
  check(!!e0, `no enemy ${uid}`);
  fresh();
  for (const e of SYS().enemies) if (e !== e0) e.vanish();
  await run(50);
  // (in the open south of the houses: the camera looks over no roof)
  C().place(uid, 40, 34);
  G().teleport(42.5, 34);
  C().wake(uid);
  await run(120, () => e0.state === 'engage');
  const x0 = e0.position.x;
  const z0 = e0.position.z;
  e0.ai.force = 'blink';
  const n = await run(120, () => e0.ai.blinking && e0.ai.blinkT >= at / 60 - 1e-6);
  check(e0.ai.blinking, `${uid}: no blink`, { state: e0.state });
  return { uid, frames: n, from: [+x0.toFixed(2), +z0.toFixed(2)] };
}

/**
 * A still lineup for art review: the group's foes in a row in the open south of the houses, AI
 * frozen, each in a pose and facing (`down` | `left` | `right` | `up`), the player beside them.
 * @param {string} gid @param {string[]} poses @param {string[]} dirs @param {number} [gap]
 */
export async function lineup(gid, poses, dirs, gap = 3.6) {
  fresh();
  const list = foes(gid);
  for (const e of SYS().enemies) if (!list.includes(e)) e.vanish();
  C().freezeAI(true);
  const n = Math.min(list.length, poses.length);
  const x0 = 32 - (gap * (n - 1)) / 2;
  const vec = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (i >= n) { e.vanish(); continue; }
    C().place(e.uid, x0 + i * gap, 34);
    const [fx, fz] = vec[dirs[i % dirs.length]] ?? vec.down;
    e.faceDir(fx, fz);
    e.pose(poses[i]);
  }
  G().teleport(32, 38.5);
  await run(40);
  for (let i = 0; i < n; i++) list[i].pose(poses[i]);
  await run(2);
  return list.slice(0, n).map((e) => `${e.uid} ${e.sprite.direction} ${poses[list.indexOf(e)]}`);
}

/** Let the current move run on `frames` frames (a later phase for the next screenshot). @param {number} frames */
export async function more(frames) {
  await run(frames);
  return C().enemies().filter((x) => x.hp > 0).map((x) => `${x.uid} ${x.state}`);
}

/** Kill one brute and stop early in its fade (the death pose). @param {string} uid */
export async function death(uid) {
  fresh();
  const e = SYS().enemies.find((x) => x.uid === uid);
  for (const o of SYS().enemies) if (o !== e) o.vanish();
  G().teleport(e.position.x, e.position.z + 3.5);
  await run(30);
  C().kill(uid);
  await run(8);
  return { uid, state: e.state, opacity: +e.sprite.opacity.toFixed(2) };
}

// ---- the fights: a level-10 player and party against each group ----

/** The party: the three villagers join (once) as their classes. */
export async function party() {
  const g = G();
  for (const [id, cls] of FIX.party) {
    const info = g.party.info();
    if (info?.members.some((m) => m.id === id)) continue;
    const m = await g.party.join(id, { cls, preset: 'balanced' });
    check(!!m, `${id} did not join as ${cls}`);
  }
  await run(5);
  return SYS().allies.map((a) => a.id);
}

/**
 * The player's fight bot: aims at the nearest live foe, closes to 1.9 u and attacks (Whirl Slash
 * among two or more, Ember Bolt at range), drinks a draught under 35 % HP. No dodging.
 * @param {number} frame
 */
function botStep(frame) {
  const sys = SYS();
  const c = C();
  const P = sys.player.position;
  let best = null;
  let bd = Infinity;
  let near = 0;
  for (const e of sys.enemies) {
    if (!e.alive || e.passive || !e.sprite.visible) continue;
    const d = Math.hypot(e.position.x - P.x, e.position.z - P.z);
    if (d < 3) near++;
    if (d < bd) { bd = d; best = e; }
  }
  if (!best || bd > 30) { c.move(null); return; }
  c.aim(best.position.x, best.position.z);
  const pl = c.state().player;
  if (pl.hp < pl.hpMax * 0.35 && pl.potions > 0 && frame % 30 === 0) c.press('draught');
  if (bd > 1.9) {
    c.move((best.position.x - P.x) / bd, (best.position.z - P.z) / bd);
    if (bd > 5 && bd < 11 && frame % 40 === 0) c.press('skill2');
  } else {
    c.move(null);
    if (near >= 2 && frame % 90 === 0) c.press('skill1');
    else if (frame % 8 === 0) c.press('attack');
  }
}

/**
 * Fight one group: a fresh state (the party full), the player 9 u south of its house, the group
 * woken; the bot fights until the group is dead (or `max` frames). Without god mode the player can
 * fall: the fight then stops. Returns the time, the damage the player and the party took, the
 * draw calls and the programs.
 * @param {string} gid @param {{ god?: boolean, max?: number, bot?: boolean }} [o]
 */
export async function fight(gid, { god = true, max = 60 * 150, bot = true } = {}) {
  const sys = SYS();
  const g = FIX.groups[gid];
  fresh({ god, x: g.house[0], z: g.house[1] + 9 });
  C().healAllies();
  const group = foes(gid);
  for (const e of group) C().wake(e.uid);
  let taken = 0;
  let allyTaken = 0;
  const onHurt = (n) => { taken += n; };
  const onAlly = (id, n) => { allyTaken += n; };
  sys.events.on('playerHurt', onHurt);
  sys.events.on('allyHurt', onAlly);
  let drawMax = 0;
  let fell = false;
  const n = await run(max, (i) => {
    if (bot) botStep(i);
    if (i % 30 === 0) drawMax = Math.max(drawMax, G().state().drawCalls ?? 0);
    if (!sys.pc.alive) { fell = true; return true; }
    return group.every((e) => !e.alive);
  }, 4);
  sys.events.off('playerHurt', onHurt);
  sys.events.off('allyHurt', onAlly);
  C().move(null);
  C().aim(null);
  const pl = C().state().player;
  return {
    gid, kind: g.kind, n: group.length, level: group[0]?.level, hpEach: group[0]?.hpMax, god,
    seconds: +(n / 60).toFixed(1), cleared: group.every((e) => !e.alive), fell,
    left: group.filter((e) => e.alive).map((e) => `${e.uid} ${Math.ceil(e.hp)}`),
    playerTaken: taken, playerHp: `${pl.hp}/${pl.hpMax}`, potionsLeft: pl.potions, allyTaken,
    allies: sys.allies.map((a) => { const i = a.info(); return `${a.id} ${Math.ceil(i.hp)}/${i.hpMax}${i.down ? ' down' : ''}`; }),
    drawMax, programs: G().engine.renderer.info.programs.length,
  };
}

/**
 * The worst view: all three groups woken at once round the player and the party (god mode), the
 * bot fighting for `warm` frames; then the GPU stage timings (minimum ms) and the most draw calls
 * over `frames` more frames of the brawl.
 * @param {{ warm?: number, frames?: number }} [o]
 */
export async function brawl({ warm = 240, frames = 180 } = {}) {
  const sys = SYS();
  fresh({ x: 32, z: 25 });
  C().healAllies();
  for (const e of sys.enemies) C().wake(e.uid);
  await run(warm, (i) => { botStep(i); });
  const g = G();
  g.postfx.enableTimings(true);
  let draw = 0;
  let fx = 0;
  let markers = 0;
  let parts = 0;
  await run(frames, (i) => {
    botStep(i);
    const s = g.state();
    draw = Math.max(draw, s.drawCalls ?? 0);
    const st = C().stats();
    fx = Math.max(fx, st.pools.fx);
    markers = Math.max(markers, st.pools.markers);
    parts = Math.max(parts, sys.enemies.filter((e) => e.alive && e.aggro).length);
  });
  C().move(null);
  C().aim(null);
  const r2 = (v) => Math.round(v * 100) / 100;
  /** @type {Record<string, number>} */
  const min = {};
  for (const [k, v] of Object.entries(g.postfx.timingsMin ?? {})) min[k] = r2(Number(v));
  const s = C().stats();
  return { drawCallsMax: draw, gpuMin: min, fxMax: fx, markersMax: markers, foesFighting: parts, tickMs: [s.tickMsP50, s.tickMsP95] };
}

/** The program count now against the one after load (`ready`): nothing may have been compiled in play. */
export function programs() {
  const now = G().engine.renderer.info.programs.length;
  const s = C().stats();
  check(now === _programs0, `programs grew in play: ${_programs0} → ${now}`);
  return { atReady: _programs0, now, atLoad: s.programsAtLoad, pools: s.pools };
}

/** GPU timings (minimum ms per stage) and the most draw calls over `frames` frames of the current view. */
export async function perf(frames = 120) {
  const g = G();
  g.postfx.enableTimings(true);
  let draw = 0;
  await run(frames, () => { draw = Math.max(draw, g.state().drawCalls ?? 0); });
  const r2 = (v) => Math.round(v * 100) / 100;
  /** @type {Record<string, number>} */
  const min = {};
  for (const [k, v] of Object.entries(g.postfx.timingsMin ?? {})) min[k] = r2(Number(v));
  return { drawCalls: draw, gpuMin: min };
}
