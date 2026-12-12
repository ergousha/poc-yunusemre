/**
 * story_cine.js — the set-piece direction's scripted checks (docs/specs/STORY_SCRIPT.md: `shot`,
 * `slowmo`, `flash`, `title`, `pose`, `effect`, `fade out … white`, the opening on black): a small
 * story level built in the page and the helpers the action scripts call.
 *
 * The level ("Cine Green", 40 × 30): a village green at golden hour — a dirt road from the spawn
 * (south) to a gate marker (north), a well with a lamppost, four houses, trees, Mira and Pip, a
 * goblin pack far off in the north-east (so it is a combat level: the player poses on its combat
 * sheet) and a Space event no one fires whose script names every effect (the story primes their
 * burst pools at load). `opening: true` adds an `arrive` cutscene that opens the game on black.
 *
 * Used by sandbox/story.cine.json (the commands, the camera values, restore, skip, effects and
 * programs, poses, screenshots), sandbox/story.cine.title.json (a title card for the screenshots in
 * en / ja / zh at the three sizes) and sandbox/story.cine.open.json (the opening). The evals import
 * it by a root path: run them without `--base`.
 */
import { createEmptyLevel, addObject, setTile } from '../src/engine/level/LevelFormat.js';

/** Every effect, named by the never-fired event (their pools primed at load). */
export const EFFECTS = ['explosion', 'fireball', 'flames', 'smoke', 'holy', 'frost', 'shockwave', 'dust', 'sparkle', 'fireworks', 'embers', 'roar'];

/** Named spots of the level. */
export const SPOTS = Object.freeze({ spawn: [20, 25], well: [20, 14], gate: [20, 5], east: [27, 16], west: [13, 16], pack: [35, 3] });

/**
 * The level.
 * @param {{ opening?: boolean, regions?: boolean }} [o] opening: an `arrive` cutscene that opens on
 *   black; regions: two regions with an arrival banner — "The Green" round the well, "The Fields"
 *   west of the road (sandbox/fix_director.js: banners held through a cutscene)
 */
export function makeCineLevel({ opening = false, regions = false } = {}) {
  const L = createEmptyLevel({ name: 'Cine Green', width: 40, depth: 30 });
  L.subtitle = 'A green for the director';
  L.environment.timeOfDay = 16.6;
  L.environment.clock = false;
  L.spawn = { x: SPOTS.spawn[0], z: SPOTS.spawn[1], facing: 'up' };
  // the road and the green round the well
  for (let j = 3; j < 28; j++) for (let i = 19; i <= 21; i++) setTile(L, i, j, '.');
  for (let j = 11; j <= 17; j++) for (let i = 16; i <= 24; i++) setTile(L, i, j, j === 11 || j === 17 || i === 16 || i === 24 ? 'c' : 'k');
  for (let j = 18; j < 27; j += 2) for (let i = 6; i < 14; i++) setTile(L, i, j, 'f');
  const well = addObject(L, 'well', SPOTS.well[0], SPOTS.well[1]);
  well.id = 'well';
  addObject(L, 'lamppost', 22.5, 12.5);
  addObject(L, 'lamppost', 17.5, 16.5);
  addObject(L, 'house', 12, 8, { light: true, opts: { width: 5, depth: 3.5, stories: 2, roof: 'roof_red', seed: 2 } });
  addObject(L, 'house', 28, 8, { light: true, opts: { width: 5, depth: 3.5, stories: 1, roof: 'roof_blue', seed: 3 } });
  addObject(L, 'house', 9, 15, { light: true, rotation: Math.PI / 2, opts: { width: 4, depth: 3, stories: 1, seed: 4 } });
  addObject(L, 'house', 31, 15, { light: true, rotation: -Math.PI / 2, opts: { width: 4, depth: 3, stories: 2, seed: 5 } });
  for (const [x, z] of [[5, 5], [7, 23], [33, 22], [35, 10], [4, 12], [26, 24], [14, 25], [30, 27]]) addObject(L, 'tree', x, z);
  const gate = addObject(L, 'marker', SPOTS.gate[0], SPOTS.gate[1], { name: 'gate', facing: 'up' });
  gate.id = 'gate';
  const east = addObject(L, 'marker', SPOTS.east[0], SPOTS.east[1], { name: 'east-green', facing: 'down' });
  east.id = 'east-green';
  const west = addObject(L, 'marker', SPOTS.west[0], SPOTS.west[1], { name: 'west-green', facing: 'down' });
  west.id = 'west-green';
  const mira = addObject(L, 'npc', 17.5, 14.5, { name: 'Mira', preset: 'villager', behaviour: 'post', wander: 0, facing: 'down', dialogue: ['The fires! Have you seen the fires?'] });
  mira.id = 'mira';
  const pip = addObject(L, 'npc', 23, 15, { name: 'Pip', preset: 'child', behaviour: 'post', wander: 0, facing: 'down', dialogue: ['Fireworks tonight!'] });
  pip.id = 'pip';
  // a goblin pack far off: a combat level (the player's combat sheet), never near the green
  const pack = addObject(L, 'enemy', SPOTS.pack[0], SPOTS.pack[1], { kind: 'goblin', count: 2, radius: 1.2 });
  pack.id = 'pack';
  // a Space event no one fires: its script names every effect (their pools are primed at load)
  addObject(L, 'event', 2.5, 27.5, { minX: 2, maxX: 3, minZ: 27, maxZ: 28, on: 'use', run: EFFECTS.map((e) => `effect ${e} well`) });
  if (regions) {
    addObject(L, 'region', 20, 14, { minX: 16, maxX: 25, minZ: 11, maxZ: 18, name: 'The Green', banner: 'Where the well is' });
    addObject(L, 'region', 9, 22, { minX: 5, maxX: 15, minZ: 18, maxZ: 27, name: 'The Fields', banner: 'Furrows and fences' });
    // (Pip posed only as an alternative of a `cycle`: the game still makes Pip on the festival sheet)
    addObject(L, 'event', 3.5, 27.5, { minX: 3, maxX: 4, minZ: 27, maxZ: 28, on: 'use', run: ['cycle fix-pose', '  * pose pip dance', '  * effect sparkle pip'] });
  }
  if (opening) {
    addObject(L, 'event', 1.5, 27.5, {
      minX: 1, maxX: 2, minZ: 27, maxZ: 28, on: 'arrive', once: true,
      run: [
        'cutscene', 'shot on player yaw 0 pitch 9 dist 9 fov 32 lift 1.2', 'walk player gate nowait', 'fade in 1.5',
        'shot pitch 24 dist 20 3', 'title Vanquish the Evil Dragon | Chapter One', 'shot reset 1', 'set opened',
      ],
    });
  }
  return L;
}

/**
 * Save the level and open it (`?level=local:<slot>`); the page navigates 50 ms later.
 * @param {{ opening?: boolean, regions?: boolean, query?: string }} [o] query: the page's query after the level (autostart=1)
 */
export function playCineLevel({ opening = false, regions = false, query = 'autostart=1' } = {}) {
  return window.__luminati.playLocal(makeCineLevel({ opening, regions }), opening ? 'story-cine-open' : regions ? 'story-cine-regions' : 'story-cine', query);
}

/** @param {number} ms */
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * The checks' helpers on the loaded level: the game, run a script (queued like a test run; it
 * resolves when the run is over), wait for a flag, the camera's values, programs, a failure list
 * (each failure throws asynchronously: the harness reports it as a page error).
 */
export async function setup(timeoutMs = 60000) {
  const t0 = performance.now();
  while (!(window.__luminati?.loadMs && window.__game?.story)) {
    if (performance.now() - t0 > timeoutMs) throw new Error('story_cine: the level did not load');
    await sleep(100);
  }
  const G = window.__game;
  const g = G.game;
  g.resolution.enabled = false;
  g.engine.renderScale = 1;
  /** @type {string[]} */
  const failed = [];
  const C = {
    G, g, failed,
    sleep,
    /** @param {unknown} cond @param {string} label @param {unknown} [got] */
    expect(cond, label, got) {
      if (cond) return true;
      const text = `story.cine: ${label}${got !== undefined ? ` — got ${JSON.stringify(got)}` : ''}`;
      failed.push(text);
      setTimeout(() => { throw new Error(text); });
      return false;
    },
    /** @param {string[]} lines */
    run: (lines) => G.story.run(lines),
    /** Wait until a story flag is set (or ms passed); → the ms it took (-1: never). @param {string} flag @param {number} [ms] */
    async until(flag, ms = 15000) {
      const s = performance.now();
      while (!G.story.get(flag)) {
        if (performance.now() - s > ms) return -1;
        await sleep(16);
      }
      return Math.round(performance.now() - s);
    },
    /** The camera now (degrees, units). */
    cam() {
      const r = g.rig;
      const d = 180 / Math.PI;
      return {
        yaw: +(r.yaw * d).toFixed(2), pitch: +(r.pitch * d).toFixed(2), dist: +r.distance.toFixed(2), fov: +g.engine.camera.fov.toFixed(2),
        lift: +r.lift.toFixed(2), framed: r.framed, owns: g.story.ownsCamera, rate: +r.framingRate.toFixed(3), ts: +g.engine.time.timeScale.toFixed(3),
      };
    },
    programs: () => g.engine.renderer.info.programs.length,
    cine: () => g.story.cineInfo(),
    idle: () => g.story.whenIdle(20000),
    near: (a, b, eps) => Math.abs(a - b) <= eps,
    /** The play camera's own framing (the level's camera settings). */
    home: () => ({ pitch: g.camera.pitch, dist: g.camera.distance, fov: g.engine.camera.fov }),
  };
  /** @type {any} */ (window).CINE = C;
  return C;
}

/** @typedef {Awaited<ReturnType<typeof setup>>} Cine */

/** The window's CINE (made by `setup`). @returns {Cine} */
const cineOf = () => /** @type {any} */ (window).CINE;

/**
 * `shot`: a framed move reaches its values and the script waits for it; `shot reset` gives the
 * camera back; a cut cuts; an orbit turns; the run's end eases the framing back (the rig's own
 * limits again). → what was measured.
 */
export async function checkShot() {
  const C = cineOf();
  const home = C.cam();
  const rig = C.g.rig;
  const limits = { minPitch: rig.minPitch, maxPitch: rig.maxPitch, minDistance: rig.minDistance, maxDistance: rig.maxDistance, freeYaw: rig.freeYaw };
  const t0 = performance.now();
  void C.run(['cutscene', 'shot on well yaw 90 pitch 40 dist 26 fov 34 lift 1.5 2', 'set s1', 'wait 1', 'set s2', 'shot reset 1', 'set s3', 'wait 0.3']);
  await C.until('s1');
  const waited = Math.round(performance.now() - t0);
  const at = C.cam();
  C.expect(waited > 1700, 'shot … 2: the script waits for the move', waited);
  C.expect(C.near(at.yaw, 90, 0.5) && C.near(at.pitch, 40, 0.5) && C.near(at.dist, 26, 0.1) && C.near(at.fov, 34, 0.2) && C.near(at.lift, 1.5, 0.02), 'shot: the framing reached', at);
  C.expect(at.framed && at.owns, 'shot: the story owns the camera, framed', at);
  await C.until('s2');
  const target = /** @type {any} */ (C.g.rig.target);
  C.expect(target && target !== C.g.player.sprite && C.near(target.position.x, 20, 0.05) && C.near(target.position.z, 14, 0.05), 'shot on well: the look on the well', target?.position);
  await C.until('s3');
  const back = C.cam();
  C.expect(!back.framed && !back.owns && C.near(back.yaw, home.yaw, 0.01) && C.near(back.pitch, home.pitch, 0.01) && C.near(back.fov, home.fov, 0.01) && back.lift === 0, 'shot reset: the game\'s camera again', back);
  await C.idle();
  // a cut, an orbit; the run's end eases back
  void C.run(['cutscene', 'shot on player yaw 180 pitch 12 dist 10 fov 30', 'set c1', 'wait 0.5', 'shot orbit 60', 'wait 1.5', 'set c2', 'wait 0.2']);
  await C.until('c1');
  const cut = C.cam();
  C.expect(C.near(cut.yaw, 180, 0.01) && C.near(cut.pitch, 12, 0.01) && C.near(cut.dist, 10, 0.01), 'a cut: there at once', cut);
  const y0 = C.g.rig.yaw;
  await C.until('c2');
  const turned = ((C.g.rig.yaw - y0) * 180) / Math.PI;
  C.expect(turned > 60 && turned < 120, 'orbit 60: about 90° in 1.5 s', turned);
  await C.idle();
  await sleep(800);
  const end = C.cam();
  const wrap = (/** @type {number} */ a) => ((a % 360) + 360) % 360;
  C.expect(!end.framed && !end.owns && C.near(wrap(end.yaw), wrap(home.yaw), 0.01) && C.near(end.pitch, home.pitch, 0.01), 'the run\'s end: the framing eased back', end);
  const now = { minPitch: rig.minPitch, maxPitch: rig.maxPitch, minDistance: rig.minDistance, maxDistance: rig.maxDistance, freeYaw: rig.freeYaw };
  C.expect(JSON.stringify(now) === JSON.stringify(limits), 'the rig\'s own limits again', { before: limits, now });
  return { waited, at, back, cut, turned: Math.round(turned), end };
}

/** `slowmo`: the engine's time scale eased, the story's wait in real time, restored at the end. */
export async function checkSlowmo() {
  const C = cineOf();
  void C.run(['cutscene', 'slowmo 0.25 0.3', 'set m1', 'wait 1.5', 'set m2', 'wait 0.2']);
  await C.until('m1');
  const t1 = performance.now();
  await sleep(600);
  const mid = C.cam();
  C.expect(C.near(mid.ts, 0.25, 0.01) && C.near(mid.rate, 4, 0.05), 'slowmo 0.25: the time scale, the framing in real time', mid);
  await C.until('m2');
  const real = Math.round(performance.now() - t1);
  C.expect(real > 1200 && real < 2600, 'a 1.5 s wait in slow motion takes 1.5 s of real time', real);
  await C.idle();
  const after = C.cam();
  C.expect(after.ts === 1 && after.rate === 1, 'the run\'s end: the time scale 1', after);
  return { mid, real, after };
}

/** `flash`, `fade out … white`. */
export async function checkFlashFade() {
  const C = cineOf();
  void C.run(['flash gold 0.6', 'set f1', 'wait 1', 'fade out 0.3 white', 'set f2', 'wait 0.2', 'fade in 0.3', 'set f3']);
  await C.until('f1');
  const el = document.querySelector('.lu-flash');
  const on = C.cine().flash === 'gold' && !!el?.classList.contains('is-on');
  C.expect(on, 'flash gold: on screen', C.cine().flash);
  await sleep(900);
  C.expect(C.cine().flash === '', 'flash: gone after its time', C.cine().flash);
  await C.until('f2');
  await sleep(150);
  const fader = /** @type {HTMLElement} */ (document.querySelector('.lu-fader'));
  const st = getComputedStyle(fader);
  C.expect(st.backgroundColor === 'rgb(255, 250, 240)' && parseFloat(st.opacity) > 0.95, 'fade out … white: G\'s white (kf0)', { bg: st.backgroundColor, opacity: st.opacity });
  await C.until('f3');
  await C.idle();
  return { flash: on, white: st.backgroundColor };
}

/** The line of a title card in the page's language (an ad-hoc line: shown as written). */
export function titleText() {
  const lang = cineOf().g.ui.lang;
  if (lang === 'ja') return 'title 邪竜を討て | 燃えるサンハロウ';
  if (lang === 'zh') return 'title 讨伐邪龙 | 烈焰中的桑哈洛';
  return 'title Vanquish the Evil Dragon | Fire over Sunhallow';
}

/**
 * `title`: the card comes in, is held, goes; the run waits for it (≈ 4.5 s). With `hold` it returns
 * while the card is held (a screenshot).
 * @param {{ hold?: boolean }} [o]
 */
export async function checkTitle({ hold = false } = {}) {
  const C = cineOf();
  const t0 = performance.now();
  const flag = `t-${Math.round(t0)}`;
  void C.run(['cutscene', titleText(), `set ${flag}`]);
  await sleep(1700);
  const card = /** @type {HTMLElement|null} */ (document.querySelector('.lu-titlecard'));
  const shown = C.cine().title;
  C.expect(shown === 'hold' && !!card && !card.classList.contains('is-gone') && !!card.querySelector('canvas.lu-titlecard__logo'), 'title: the card held, its logo drawn', shown);
  if (hold) return { shown };
  await C.until(flag);
  const took = Math.round(performance.now() - t0);
  C.expect(took > 3800 && took < 6500, 'title: the run waits for the card (about 4.5 s)', took);
  C.expect(C.cine().title === 'gone' && !!card?.classList.contains('is-gone'), 'title: gone', C.cine().title);
  await C.idle();
  return { shown, took };
}

/** Start a cutscene to skip with Esc held. @param {'shot'|'slowmo'|'title'} kind */
export async function startSkip(kind) {
  const C = cineOf();
  const lines = {
    shot: ['cutscene', 'shot pitch 70 dist 60 orbit 20 8', 'set k-shot'],
    slowmo: ['cutscene', 'slowmo 0.2 0.5', 'wait 8', 'set k-slowmo'],
    title: ['cutscene', 'title Golden Hour', 'wait 6', 'set k-title'],
  }[kind];
  void C.run(lines);
  await sleep(kind === 'title' ? 1500 : 700);
  return { cam: C.cam(), cine: C.cine() };
}

/** After Esc was held: the run skipped to its end, everything given back. @param {'shot'|'slowmo'|'title'} kind */
export async function checkSkip(kind) {
  const C = cineOf();
  const ms = await C.until(`k-${kind}`, 4000);
  await C.idle();
  await sleep(100);
  const cam = C.cam();
  C.expect(ms >= 0, `skip mid-${kind}: the run went to its end`, ms);
  C.expect(!cam.framed && !cam.owns && cam.ts === 1, `skip mid-${kind}: the camera and the time given back at once`, cam);
  C.expect(C.cine().title === 'gone', `skip mid-${kind}: no card`, C.cine().title);
  return { ms, cam };
}

/**
 * Every effect, one after another on the green (a framed shot each), the programs before and after
 * (the effects' pools were primed at load: none compiles), the draw calls at the busiest moment and
 * the GPU stage minima. → what was measured.
 */
export async function checkEffects() {
  const C = cineOf();
  const before = C.programs();
  const postfx = C.g.postfx;
  postfx.enableTimings(true);
  /** @type {Record<string, number>} */
  const calls = {};
  for (const name of EFFECTS) {
    const where = name === 'fireworks' ? '20 11' : '20.5 16.5';
    void C.run(['cutscene', 'shot on 20.5 16.5 yaw 20 pitch 24 dist 18 fov 30 lift 1.5', 'wait 0.2', `effect ${name} ${where}`, 'wait 1.2', `set e-${name}`]);
    let peak = 0;
    for (let k = 0; k < 12; k++) {
      await sleep(100);
      peak = Math.max(peak, C.G.state().drawCalls);
    }
    calls[name] = peak;
    await C.until(`e-${name}`);
    await C.idle();
  }
  await sleep(4000);
  const after = C.programs();
  C.expect(after === before, 'effects: no program compiled by an effect (their pools primed at load)', { before, after });
  const gpuMin = postfx.timingsMin;
  postfx.enableTimings(false);
  return { before, after, calls, gpuMin };
}

/** Poses on the player (its combat sheet): victory raises the weapon (cast), ready the wind-up, kneel the crouch; its own animation again after the run. */
export async function checkPoses() {
  const C = cineOf();
  const s = /** @type {any} */ (C.g.player.sprite);
  const poses = s.sheet.poses;
  void C.run(['cutscene', 'pose player victory', 'wait 0.5', 'set q1', 'wait 0.3', 'pose player ready', 'wait 0.3', 'set q2', 'wait 0.3', 'pose player kneel 0.5', 'wait 0.2', 'set q3', 'wait 0.8', 'set q4', 'wait 0.2']);
  await C.until('q1');
  const v = s._col;
  await C.until('q2');
  const r = s._col;
  await C.until('q3');
  const k = s._col;
  await C.until('q4');
  const timed = C.cine().poses;
  await C.idle();
  await sleep(200);
  const idle = s.animation;
  C.expect(v === poses.cast && r === poses.wind && k === poses.tuck, 'poses: victory = cast, ready = wind, kneel = tuck', { v, r, k });
  C.expect(timed.length === 0, 'pose … 0.5: over after its time', timed);
  C.expect(typeof idle === 'string' && idle.startsWith('idle'), 'the run\'s end: the player plays its own animation again', idle);
  return { v, r, k, idle };
}

/**
 * The opening (the level made with `opening: true`, opened without autostart): call on the title
 * screen — every frame is recorded (mode, the fader's opacity, the banner, the run) until the
 * opening's flag (`checkOpening`).
 */
export function recordOpening() {
  const g = window.__game.game;
  /** @type {{ mode: string, fader: number, banner: boolean, run: string }[]} */
  const frames = [];
  const fader = /** @type {HTMLElement} */ (document.querySelector('.lu-fader'));
  const off = g.engine.events.on('afterRender', () => {
    frames.push({ mode: g.mode, fader: +parseFloat(getComputedStyle(fader).opacity).toFixed(3), banner: !!g.ui.banner.visible, run: g.story?.run?.key ?? '' });
  });
  /** @type {any} */ (window).OPENING = { frames, off };
  return true;
}

/** After the opening ran: no frame of play before its fade in, no level banner. */
export async function checkOpening() {
  const O = /** @type {any} */ (window).OPENING;
  const story = window.__game.story;
  for (let k = 0; k < 300 && !story.get('opened'); k++) await sleep(100);
  O.off();
  /** @type {{ mode: string, fader: number, banner: boolean, run: string }[]} */
  const frames = O.frames;
  const failed = [];
  const play = frames.findIndex((f) => f.mode === 'play');
  const clear = frames.findIndex((f, i) => i >= play && f.fader < 0.99);
  const black = play >= 0 ? frames.slice(play, clear < 0 ? undefined : clear) : [];
  if (play < 0) failed.push('the game never entered play');
  if (!black.length || black.some((f) => f.fader < 0.99)) failed.push('a frame of play before the opening faded in');
  if (clear >= 0 && !frames[clear].run) failed.push('the screen cleared before the opening run');
  if (frames.some((f, i) => i >= play && f.banner)) failed.push('the level banner showed during the opening');
  if (!story.get('opened')) failed.push('the opening did not finish');
  for (const f of failed) setTimeout(() => { throw new Error(`story.cine.open: ${f}`); });
  return { failed, frames: frames.length, black: black.length, firstPlay: play, firstClear: clear, opened: story.get('opened') };
}
