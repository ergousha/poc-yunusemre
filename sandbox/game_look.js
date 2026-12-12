/**
 * The page's post look, `game.html?look=cinematic` (src/game/CinematicLook.js, PostFX's cinematic
 * stage; docs/design/CINEMATIC_LOOK.md): checks in the game for `sandbox/game.look.json`.
 *
 *   npm run check -- --page=game.html --query=autostart=1 --out=look --wait=0 --fps=0 --strict --script=sandbox/game.look.json
 *
 * `window.LK` (installed by `import('/sandbox/game_look.js')`, again after every `goto`):
 * `ready()` waits for the game's warm-up; `diorama()` asserts the default look made nothing of the
 * stage; `cinematic()` asserts the look's settings, the stage made with its programs at load (the
 * warm-up frames draw it, so `postfx.actions.json` checks that `warmup()` alone compiles them) and
 * none added by a night with lamps, the grade reading the streak target and streak energy in it;
 * `travelled(before, level)` asserts a campaign's travel arrived and kept the look. A failed check
 * is a console error and a page error (the harness exits 1).
 */
import { CINEMATIC_LOOK } from '../src/game/CinematicLook.js';

/** Emberfall's shader programs after its warm-up (the default look; CLAUDE.md). */
const EMBERFALL_PROGRAMS = 57;
/** The stage's programs: the grade's CINEMATIC variant, the streak prefilter, blur and composite. */
const STAGE_PROGRAMS = 4;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** @returns {any} `window.__game` (replaced after every campaign travel) */
const game = () => /** @type {any} */ (window).__game;
/** @returns {number} the renderer's compiled programs */
const programs = () => game().engine.renderer.info.programs.length;

/**
 * Report a failed check: a console error and a page error.
 * @param {string} msg
 * @returns {string}
 */
function fail(msg) {
  console.error(`game.look: ${msg}`);
  setTimeout(() => { throw new Error(`game.look: ${msg}`); });
  return msg;
}

/** Wait for the warm-up (`__luminati.loadMs`); the resolution governor off, full resolution. */
async function ready(timeout = 90000) {
  const t0 = performance.now();
  const w = /** @type {any} */ (window);
  while (!(w.__luminati && w.__luminati.loadMs)) {
    if (performance.now() - t0 > timeout) throw new Error('game.look: the game did not load');
    await sleep(100);
  }
  const g = game();
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  return JSON.stringify({ loadMs: w.__luminati.loadMs, look: g.state().look, programs: programs() });
}

/** Texels of the streak target (the composite's output) holding any light; null without the stage. */
function streakTexels() {
  const g = game();
  const c = g.postfx._cine;
  if (!c) return null;
  const rt = c.targets[0];
  const px = new Uint16Array(rt.width * rt.height * 4);
  g.engine.renderer.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, px);
  let n = 0;
  for (let i = 0; i < px.length; i += 4) if (px[i] || px[i + 1] || px[i + 2]) n++;
  return n;
}

/** The default look (no `?look=`): Emberfall as before — no stage object, 57 programs. */
function diorama() {
  const g = game();
  const S = g.postfx.settings;
  const look = g.state().look;
  if (look !== 'diorama') fail(`state().look is ${look}, not diorama`);
  if (S.cinematic.enabled) fail('the default look switched the cinematic stage on');
  if (g.postfx._cine !== null) fail('the default look made the cinematic stage');
  if (programs() !== EMBERFALL_PROGRAMS) fail(`Emberfall has ${programs()} programs (expected ${EMBERFALL_PROGRAMS})`);
  return JSON.stringify({ look, programs: programs(), bloomThreshold: S.bloom.threshold });
}

/**
 * The same values (arrays element by element).
 * @param {unknown} a
 * @param {unknown} b
 */
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * `?look=cinematic` on Emberfall: the look's values in the settings (the grade's temperature and
 * saturation through Weather's tuning, which rewrites both every frame), the stage made at load with
 * its programs, then a night with lamps: no program more, streaks drawn.
 * @param {{ night?: boolean }} [opts]
 */
async function cinematic({ night = true } = {}) {
  const g = game();
  const S = g.postfx.settings;
  const look = g.state().look;
  if (look !== 'cinematic') fail(`state().look is ${look}, not cinematic`);
  if (!g.postfx._cine) fail('the cinematic look has no stage');
  const off = [];
  for (const [group, values] of Object.entries(CINEMATIC_LOOK)) {
    for (const [k, v] of Object.entries(values)) {
      if (group === 'grade' && (k === 'temperature' || k === 'saturation')) continue;
      if (!same(S[group][k], v)) off.push(`${group}.${k} ${JSON.stringify(S[group][k])} (want ${JSON.stringify(v)})`);
    }
  }
  const T = g.weather.tuning;
  if (T.gradeTemperature !== CINEMATIC_LOOK.grade.temperature) off.push(`weather.tuning.gradeTemperature ${T.gradeTemperature}`);
  if (T.gradeSaturation !== CINEMATIC_LOOK.grade.saturation) off.push(`weather.tuning.gradeSaturation ${T.gradeSaturation}`);
  if (off.length) fail(`settings off the look: ${off.join('; ')}`);
  const atLoad = programs();
  if (atLoad !== EMBERFALL_PROGRAMS + STAGE_PROGRAMS) fail(`Emberfall with the look has ${atLoad} programs (expected ${EMBERFALL_PROGRAMS + STAGE_PROGRAMS})`);
  if (!night) return JSON.stringify({ look, programs: atLoad });
  g.setTime(21.5);
  await sleep(2500);
  const atNight = programs();
  if (atNight !== atLoad) fail(`programs ${atLoad} at load, ${atNight} after a night by the lamps: something compiled in play`);
  const c = g.postfx._cine;
  if (c?.grade.uniforms.tStreak.value !== c?.targets[0].texture) fail('the cinematic grade does not read the streak target');
  const uStreaks = c?.grade.uniforms.uStreaks.value;
  if (uStreaks !== 1) fail(`the grade adds no streaks (uStreaks ${uStreaks})`);
  const texels = streakTexels();
  if (!(texels > 0)) fail(`no streak energy at night by the lamps (${texels} texels)`);
  return JSON.stringify({ look, programs: atLoad, atNight, uStreaks, streakTexels: texels });
}

/**
 * Before a campaign travel: what `travelled` compares.
 * @returns {{ stage: object, postfx: object }}
 */
function before() {
  const g = game();
  return { stage: g.postfx._cine, postfx: g.postfx };
}

/**
 * After a campaign travel (a new `__game`): arrived in `level`, the same PostFX and stage, still on,
 * the same look.
 * @param {{ stage: object, postfx: object }} was
 * @param {string} level the campaign level the travel went to
 */
function travelled(was, level) {
  const g = game();
  const S = g.postfx.settings;
  const at = g.state().campaign?.level;
  if (at !== level) fail(`the travel did not arrive in ${level} (at ${at})`);
  const look = g.state().look;
  if (look !== 'cinematic') fail(`after the travel state().look is ${look}`);
  if (g.postfx !== was.postfx) fail('the travel made another PostFX');
  if (g.postfx._cine !== was.stage) fail('the travel made the cinematic stage again');
  if (!S.cinematic.enabled || S.bloom.threshold !== CINEMATIC_LOOK.bloom.threshold) fail('the travel reset the look');
  return JSON.stringify({ level: at, look, programs: programs() });
}

/** @type {any} */ (window).LK = { ready, diorama, cinematic, before, travelled, streakTexels, fail };
