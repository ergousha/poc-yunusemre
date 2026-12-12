/**
 * The Bells of Evermere — the lead author's scripted checks (the forge, Evermere, the epilogue, the
 * real journey, the tour): helpers over `window.EV` (sandbox/evermere_story.js, the foundation's),
 * installed as `window.EVL` by `import('/sandbox/evermere_lead.js')`.
 *
 *   sandbox/evermere.opening.json   the opening on black from the title (no frame of play before
 *                                   the fade in, no banner), the cold open, the forge's card, the
 *                                   song, Dilly, the clues; the first step out (H1, "Night, Tin.")
 *   sandbox/evermere.hub.json       the square's bell, the knights' heads, the raid, the set-out;
 *                                   the lanterns, the roads opening per chapter, the ice shove, the
 *                                   Frost Gate
 *   sandbox/evermere.spring.json    the great Thaw over the hub, the card, the payoffs, the grave, the
 *                                   fifth toll, the ending and its end card (run in en / ja / zh)
 *   sandbox/evermere.journey.json   the real path, no presets: a new journey from the title through
 *                                   every level to the end card
 *   sandbox/evermere.tour.json      every level frozen and thawed at its hour, a screenshot per
 *                                   region (`stop(k, want)`: a scene a stop sets off skipped, the
 *                                   state there asserted; `thawBy(flag)`: the region thawed by
 *                                   its bell's flag, asserted)
 *
 * Queries and options: docs/design/campaigns/bells-of-evermere.md ("Checks"). `EVL` holds:
 * `record()` / `stopRecord()` (a sample per rendered frame: mode, fader, banner, run, camera, the
 * dialog's line, the title card), `checkOpening(o)`, `dialog()`, `press()`, `next(name)`,
 * `readThrough(stop)` (presses each line once it has been up for its reading time — 0.06 s a
 * character + 0.6 s —, so the run's length is its length at reading pace), `cardClear(id)` (the
 * subject outside the card's band while a title card shows), `parked()` (lines spoken over a camera
 * that does not move), `present(id)`, `npc(id)`, `faceOf(id)`, `region(id)` (a region played to its
 * bell by the hooks, every travel through the real commands), `lengths` (each run's measured
 * seconds at reading pace), `says(script, part)` (the dialog shows the line of a story script whose
 * English holds `part` — the line as the page's language shows it, by its key: the same check in
 * en, ja and zh), `itemToasts(id)` (the toasts that gave or took that item, by its id). A failed
 * check is a console error and a page error.
 */
import { loc, term, quietly } from '../src/engine/i18n/ContentText.js';
import { walkNodes } from '../src/engine/level/StoryScript.js';
import { thawField } from '../src/engine/world/ThawField.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** @returns {any} */
const hooks = () => /** @type {any} */ (window).__game;
/** @returns {any} */
const EV = () => /** @type {any} */ (window).EV;

/** @param {string} msg */
function fail(msg) {
  console.error(`evermere-lead: ${msg}`);
  setTimeout(() => { throw new Error(`evermere-lead: ${msg}`); });
  return msg;
}
/** @param {boolean} ok @param {string} msg */
function check(ok, msg) {
  if (!ok) fail(msg);
  return ok;
}
/** @param {() => any} fn @param {number} [ms] */
async function until(fn, ms = 20000) {
  const t0 = performance.now();
  while (performance.now() - t0 < ms) {
    try { if (fn()) return true; } catch { /* not yet */ }
    await sleep(80);
  }
  return false;
}

// ---- the dialog --------------------------------------------------------------------------------

/** The dialog window now: `{ speaker, text, typing }`, or null. */
function dialog() {
  const d = hooks().game.ui.dialog;
  if (!d.isOpen) return null;
  const line = d._lines?.[d._index];
  return { speaker: d._currentSpeaker ?? '', text: String(line?.text ?? ''), typing: d.isTyping };
}
/** The lines `lineText` looked up (`script\u0000part` → the text shown, null none). @type {Map<string, string|null>} */
const LINES = new Map();
/**
 * The text a line of story script `script` shows in the page's language: the one `say` line of it
 * whose English (as written in the story file) holds `part`, through `loc` by its key (quietly:
 * no miss recorded) — so a check names a line by its English and means the same in every language.
 * Null, and a failed check once, when no line or more than one holds `part`.
 * @param {string} script a story script's id (`== <id>` in a .story file)
 * @param {string} part
 */
function lineText(script, part) {
  const k = `${script}\u0000${part}`;
  if (LINES.has(k)) return LINES.get(k);
  const sc = hooks().game.story?._script?.(script);
  /** @type {any[]} */
  const found = [];
  walkNodes(sc?.nodes ?? [], (/** @type {any} */ n) => {
    if (n.t === 'say' && String(n.text).includes(part)) found.push(n);
  });
  const n = found.length === 1 ? found[0] : null;
  if (!n) fail(`lineText: ${found.length} lines of script ${script} hold "${part}"`);
  const text = n ? quietly(() => loc(n.tk ?? '', String(n.text))) : null;
  LINES.set(k, text);
  return text;
}
/**
 * Is the dialog showing (typing or typed out) the line of story script `script` whose English holds
 * `part` (`lineText`)?
 * @param {string} script @param {string} part
 */
function says(script, part) {
  const d = dialog();
  const want = d ? lineText(script, part) : null;
  return !!d && want !== null && d.text === want;
}
/** One press of Space (the dialog's confirm). */
async function press() {
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' }));
  await sleep(70);
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ' }));
}
/** Seconds a line takes to read (contract §10). @param {string} text */
const readSeconds = (text) => 0.6 + 0.06 * text.length;

/** The measured length of each run read through: run key → { seconds, lines, chars }. */
const lengths = /** @type {Record<string, { seconds: number, lines: number, chars: number }>} */ ({});

/**
 * Press through the running scene at reading pace (each line pressed once it has been fully shown
 * for its reading time) until `stop()` holds or no run goes on; the run's wall-clock length is its
 * length at reading pace (`lengths`).
 * @param {() => boolean} [stop]
 * @param {number} [ms]
 */
async function readThrough(stop = () => false, ms = 120000) {
  const t0 = performance.now();
  const key = hooks().story.info().running || 'none';
  let lines = 0;
  let chars = 0;
  let last = '';
  let shownAt = 0;
  while (performance.now() - t0 < ms) {
    if (stop()) break;
    const s = hooks().story.info();
    if (!s.running && !s.queued.length) break;
    const d = dialog();
    if (d && !d.typing) {
      const id = `${d.speaker}|${d.text}`;
      if (id !== last) { last = id; shownAt = performance.now(); lines++; chars += d.text.length; }
      if (performance.now() - shownAt >= readSeconds(d.text) * 1000) { await press(); last = ''; }
    }
    await sleep(60);
  }
  const seconds = +((performance.now() - t0) / 1000).toFixed(1);
  lengths[key] = { seconds, lines, chars };
  return JSON.stringify({ key, seconds, lines, chars });
}

/** The lines `next` stopped at (each once). */
const seenLines = new WeakSet();
/**
 * Press on at reading pace to the next line `name` speaks, then a moment for its shot to settle.
 * @param {string} name the speaker's name plate
 * @param {number} [ms]
 */
async function next(name, ms = 90000) {
  const d = () => hooks().game.ui.dialog;
  const cur = () => (d().isOpen ? d()._lines?.[d()._index] ?? null : null);
  const t0 = performance.now();
  while (performance.now() - t0 < ms) {
    const c = cur();
    if (c && !seenLines.has(c) && d()._currentSpeaker === name) {
      seenLines.add(c);
      await sleep(900);
      return name;
    }
    const s = hooks().story.info();
    if (!s.running && !s.queued.length) return fail(`next: the run ended before a line of ${name}`);
    if (c && !d().isTyping) { await sleep(Math.min(2400, readSeconds(String(c.text ?? '')) * 1000)); await press(); }
    await sleep(120);
  }
  return fail(`next: no line of ${name} within ${ms} ms`);
}

// ---- frames ------------------------------------------------------------------------------------

/**
 * @typedef {object} Frame
 * @property {number} t seconds since `record()`
 * @property {string} mode
 * @property {number} fader its opacity
 * @property {boolean} banner
 * @property {string} run
 * @property {string} file
 * @property {number[]} cam the camera's position
 * @property {string} line the dialog's speaker | text ('' none)
 * @property {string} card the title card's phase
 */
const REC = { /** @type {Frame[]} */ frames: [], off: /** @type {null | (() => void)} */ (null), t0: 0, engine: /** @type {any} */ (null) };

/** Record a sample per rendered frame (again after a travel: the engine stays, the hooks do not). */
function record() {
  stopRecord();
  REC.frames = [];
  REC.t0 = performance.now();
  const engine = hooks().game.engine;
  REC.engine = engine;
  const fader = /** @type {HTMLElement} */ (document.querySelector('.lu-fader'));
  REC.off = engine.events.on('afterRender', () => {
    const h = hooks();
    const g = h?.game;
    if (!g) return;
    const d = g.ui.dialog;
    const line = d.isOpen ? `${d._currentSpeaker ?? ''}|${d._lines?.[d._index]?.text ?? ''}` : '';
    const p = g.engine.camera.position;
    REC.frames.push({
      t: +((performance.now() - REC.t0) / 1000).toFixed(3),
      mode: g.mode,
      fader: +parseFloat(getComputedStyle(fader).opacity).toFixed(3),
      banner: !!g.ui.banner.visible,
      run: g.story?.run?.key ?? '',
      file: g.campaign?.fileId ?? '',
      cam: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)],
      line,
      card: g.story?._cine?.title?.phase ?? 'gone',
    });
  });
  return true;
}
function stopRecord() {
  REC.off?.();
  REC.off = null;
  return REC.frames.length;
}

/**
 * The opening on black (CINEMATIC_CAMPAIGNS §4.2), read from the recorded frames: from the first
 * frame of play the screen stays covered until the cold open fades in; no level banner; and across
 * the travel to the forge it stays covered until the forge's own fade in (no frame of play
 * uncovered between the two). `forgeFile`: the room's file id.
 */
function checkOpening({ forgeFile = 'halloway-forge' } = {}) {
  const F = REC.frames;
  const failed = [];
  const play = F.findIndex((f) => f.mode === 'play');
  if (play < 0) failed.push('the game never entered play');
  const firstClear = F.findIndex((f, i) => i >= play && f.fader < 0.99);
  if (firstClear >= 0 && !/ev_cold_open/.test(F[firstClear].run)) failed.push(`the screen cleared first under "${F[firstClear].run}"`);
  if (F.some((f, i) => i >= play && f.banner && f.file !== forgeFile)) failed.push('a level banner showed during the opening');
  // the gap between Evermere's fade out and the forge's fade in: covered
  const leave = F.findIndex((f, i) => i > firstClear && f.fader >= 0.99);
  const forgeClear = F.findIndex((f, i) => i > leave && f.file === forgeFile && f.fader < 0.99);
  if (leave < 0 || forgeClear < 0) failed.push('no cover between the cold open and the forge');
  else if (F.slice(leave, forgeClear).some((f) => f.fader < 0.99)) failed.push('an uncovered frame between the cold open and the forge');
  if (forgeClear >= 0 && !/ev_forge_opening/.test(F[forgeClear].run)) failed.push(`the forge cleared under "${F[forgeClear].run}"`);
  for (const f of failed) fail(`opening: ${f}`);
  return JSON.stringify({ failed, frames: F.length, firstPlay: play, coldOpenClear: firstClear, covered: leave, forgeClear, firstClearT: F[firstClear]?.t, forgeClearT: F[forgeClear]?.t });
}

/**
 * Lines spoken over a parked camera (CINEMATIC_CAMPAIGNS §4.3): for every dialog line recorded,
 * how far the camera moved while it was up; a line whose camera moved < 0.04 u is listed.
 * @param {{ min?: number }} [o]
 */
function parked({ min = 0.04 } = {}) {
  const F = REC.frames;
  /** @type {Map<string, { a: number[], b: number[], n: number, t0: number, t1: number }>} */
  const byLine = new Map();
  for (const f of F) {
    // (a conversation's lines are no scene's: talk windows do not frame the camera)
    if (!f.line || !/^(event|story):/.test(f.run)) continue;
    const r = byLine.get(f.line);
    if (!r) byLine.set(f.line, { a: f.cam, b: f.cam, n: 1, t0: f.t, t1: f.t });
    else { r.b = f.cam; r.n++; r.t1 = f.t; }
  }
  const out = [];
  for (const [line, r] of byLine) {
    const moved = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1], r.b[2] - r.a[2]);
    // (judged only where the page ran at ≥ 15 fps: on a GPU shared with other runs the game's
    // clock crawls behind the wall clock, and a push eased over game seconds barely starts)
    const fps = r.n / Math.max(1e-3, r.t1 - r.t0);
    if (moved < min && r.n > 6 && fps >= 15) out.push({ line: line.slice(0, 60), moved: +moved.toFixed(3), frames: r.n, fps: +fps.toFixed(1) });
  }
  return out;
}

/**
 * The subject (a world object or an actor, by id) beside the title card while it shows: projected,
 * its y outside the card's band (0.34–0.65 of the screen) — CINEMATIC_CAMPAIGNS §4.6. Polled until
 * the card is gone.
 * @param {string} id an object id of the level, or `player`
 * @param {{ lift?: number, wait?: number }} [o] lift: world units above the object's foot to project (its middle); wait: ms to wait for the card
 */
async function cardClear(id, { lift = 1, wait = 20000 } = {}) {
  const ok = await until(() => ['in', 'hold'].includes(hooks().story.info().cine?.title ?? 'gone'), wait);
  if (!check(ok, `cardClear(${id}): no title card`)) return 'no card';
  const g = hooks().game;
  const THREE_V = g.engine.camera.position.clone();
  const where = () => {
    if (id === 'player') return g.player.position.clone();
    const o = g.level.objects.find((x) => x.id === id);
    const npc = g.npcById?.get(id);
    if (npc) return npc.position.clone();
    if (!o) return null;
    const v = THREE_V.clone().set(o.x, 0, o.z);
    v.y = g.tileMap?.getHeight?.(o.x, o.z) ?? 0;
    return v;
  };
  const ys = [];
  while (['in', 'hold', 'wait'].includes(hooks().story.info().cine?.title ?? 'gone')) {
    const w = where();
    if (w) {
      w.y += lift;
      const p = w.project(g.engine.camera);
      ys.push(+((1 - (p.y + 1) / 2)).toFixed(3));
    }
    await sleep(100);
  }
  const inBand = ys.filter((y) => y > 0.34 && y < 0.65).length;
  check(inBand === 0, `the title card over its subject ${id}: ${inBand} of ${ys.length} samples in the band (${JSON.stringify(ys.slice(0, 8))})`);
  return JSON.stringify({ id, samples: ys.length, inBand, min: Math.min(...ys), max: Math.max(...ys) });
}

/** The card watches started (`watchCard`), by subject. @type {Record<string, Promise<string>>} */
const cardWatches = {};
/**
 * Start `cardClear` in the background (a scene that shows its card later while the check films
 * other beats); `cardReport(id)` awaits it.
 * @param {string} id @param {{ lift?: number }} [o]
 */
function watchCard(id, o = {}) {
  cardWatches[id] = cardClear(id, { ...o, wait: 60000 });
  return true;
}
/** @param {string} id */
const cardReport = (id) => cardWatches[id] ?? Promise.resolve(fail(`cardReport(${id}): no watch`));

// ---- the world ---------------------------------------------------------------------------------

/** Is the level object `id` there as the story stands? */
function present(id) {
  const g = hooks().game;
  const o = g.level.objects.find((x) => x.id === id);
  return !!o && !!g.story?.present?.(o);
}
/** A villager of the level. @param {string} id */
const npc = (id) => hooks().game.npcById?.get(id) ?? null;
/** A villager's world facing as one of the four (the largest component). @param {string} id */
function faceOf(id) {
  const n = npc(id);
  if (!n) return '';
  const f = n.facing;
  return Math.abs(f.x) > Math.abs(f.z) ? (f.x > 0 ? 'right' : 'left') : (f.z > 0 ? 'down' : 'up');
}

/** A level object's (or villager's, or the player's) position as [x, z], or null. @param {string} id */
function posOf(id) {
  const g = hooks().game;
  if (id === 'player') return [g.player.position.x, g.player.position.z];
  // (a party member first, as the story finds it: its villager is hidden while it is a member)
  const m = g.party?.find?.(id);
  if (m) return [m.position.x, m.position.z];
  const n = npc(id);
  if (n) return [n.position.x, n.position.z];
  const o = g.level.objects.find((x) => x.id === id || (x.type === 'marker' && x.name === id));
  return o ? [o.x, o.z] : null;
}
/** Is the camera's focus within `r` (x / z) of `id` now? @param {string} id @param {number} [r] */
function framed(id, r = 1.6) {
  const p = posOf(id);
  const f = hooks().state().camera.focus;
  return !!p && Math.hypot(f[0] - p[0], f[2] - p[1]) <= r;
}
/**
 * Wait until the camera's focus is within `r` (x / z) of `id` (the framing reached), then `settle`
 * ms — for filming a shot and asserting the framing at once.
 * @param {string} id @param {{ r?: number, ms?: number, settle?: number }} [o]
 */
async function focusNear(id, { r = 1.6, ms = 45000, settle = 700 } = {}) {
  const ok = await until(() => {
    const p = posOf(id);
    const f = hooks().state().camera.focus;
    return !!p && Math.hypot(f[0] - p[0], f[2] - p[1]) <= r;
  }, ms);
  check(ok, `the camera never framed ${id} (focus ${JSON.stringify(hooks().state().camera.focus)}, ${id} at ${JSON.stringify(posOf(id))})`);
  await sleep(settle);
  return JSON.stringify({ id, ok, camera: hooks().state().camera });
}
/** Record the programs after the warm-up for the level file played now (EV.samePrograms compares). */
function atLoadNow() {
  const file = hooks().state().campaign?.file ?? '';
  EV().atLoad[file] = hooks().game.engine.renderer.info.programs.length;
  return { file, programs: EV().atLoad[file] };
}

/**
 * Talk to a villager (`talkTo`, tried again while the game is still closing the last talk) and read
 * the conversation through at reading pace.
 * @param {string} id
 */
async function talk(id) {
  const ok = await until(() => hooks().talkTo(id) === true, 8000);
  check(ok, `talk(${id}): no conversation`);
  await until(() => dialog(), 6000);
  const r = await readThrough();
  await EV().idle();
  await sleep(500);
  return r;
}

/** Every enemy group of the level present now (their objects' ids). */
function groupsHere() {
  const g = hooks().game;
  return g.level.objects.filter((o) => o.type === 'enemy' && g.story?.present?.(o)).map((o) => o.id);
}

/**
 * A region played to its bell by the hooks (the real journey, CINEMATIC_CAMPAIGNS §5.2): the
 * arrival's scene read through, every living group killed through the normal path (its `cleared`
 * events run; the scenes they start read through), the event that rings the bell fired (the event
 * whose script — or a script it calls — sets the bell's flag) and read through. Returns the bell's
 * flag.
 * @param {string} flag the region's bell flag
 */
async function region(flag) {
  check(await EV().idle(90000) || (await readThrough(), true), `region ${flag}: the arrival did not settle`);
  await readThrough();
  const story = hooks().story;
  for (let pass = 0; pass < 4 && !(story.get(flag) > 0); pass++) {
    // the scenes the player walks into on the way (a companion's join, a region's beats): every
    // `enter` event offered now — present, its `if` holding, not run yet if `once` — in file order
    {
      const g = hooks().game;
      const walked = g.level.objects.filter((o) => o.type === 'event' && o.on === 'enter' && o.background !== true && g.story?.present?.(o)
        && (!o.if || story.holds(o.if)) && !(o.once && (story.info().done ?? []).some((d) => d.endsWith(`.${o.id}`))));
      for (const o of walked) {
        story.auto(true);
        story.fire(o.id);
        await sleep(300);
        await readThrough();
        story.auto(false);
        await EV().idle(60000);
      }
    }
    for (const id of groupsHere()) {
      const foes = EV().foesOf([id]);
      if (!foes.length) continue;
      await EV().killGroups([id]);
      await sleep(400);
      await readThrough();
    }
    // the bell's event: a `use` event whose run reaches `set <flag>` (one call deep)
    const g = hooks().game;
    const scripts = g.story?.story?.scripts ?? {};
    const reaches = (lines, depth = 0) => (lines ?? []).some((l) => {
      const s = String(l).trim();
      if (new RegExp(`^set ${flag}(\\s|$)`).test(s)) return true;
      const m = /^call (\S+)/.exec(s);
      return !!m && depth < 3 && reaches(scripts[m[1]]?.lines, depth + 1);
    });
    const bell = g.level.objects.find((o) => o.type === 'event' && o.on === 'use' && reaches(o.run));
    if (bell && !(story.get(flag) > 0)) {
      story.auto(true);
      story.fire(bell.id);
      await until(() => story.info().running, 5000);
      await readThrough();
      story.auto(false);
    }
    await EV().idle(60000);
  }
  check(story.get(flag) > 0, `region: ${flag} not set (${JSON.stringify(EV().brief())})`);
  return flag;
}

/**
 * A level with no bell of its own played through by the hooks (Rimeholt): its scenes read through,
 * its foes killed, every `use` event offered now fired once (braziers relit …).
 */
async function clearLevel() {
  await readThrough();
  await EV().idle(60000);
  const story = hooks().story;
  for (let pass = 0; pass < 3; pass++) {
    for (const id of groupsHere()) {
      if (!EV().foesOf([id]).length) continue;
      await EV().killGroups([id]);
      await sleep(400);
      await readThrough();
      await EV().idle(60000);
    }
    const g = hooks().game;
    const uses = g.level.objects.filter((o) => o.type === 'event' && o.on === 'use' && g.story?.present?.(o) && (!o.if || story.holds(o.if)));
    for (const o of uses) {
      story.auto(true);
      story.fire(o.id);
      await sleep(300);
      await readThrough();
      story.auto(false);
      await EV().idle(60000);
    }
  }
  return JSON.stringify(EV().brief());
}

/**
 * Leave the level through its exit to `to` the way the player would (`__game.campaign.exit`: the
 * exit's `requires` and `locked` honoured), then wait for the arrival there.
 * @param {string} to the base level id
 */
async function leaveTo(to) {
  await EV().idle(60000);
  const g = hooks().game;
  const ex = g.level.objects.find((o) => o.type === 'exit' && o.to === to && g.story?.present?.(o));
  if (!check(!!ex, `leaveTo(${to}): no exit to ${to} here`)) return 'no exit';
  const ok = await hooks().campaign.exit(ex.id);
  check(ok === true, `leaveTo(${to}): exit ${ex.id} refused (requires "${ex.requires}")`);
  return EV().arrived(to, 90000);
}

/**
 * The tour's views of the level played now: the spawn, the centre of each named region (a walkable
 * spot near it), each a screenshot step taken by the harness after `stop(k)` teleports there.
 */
function tourStops() {
  const g = hooks().game;
  const seen = new Set();
  const out = [];
  for (const o of g.level.objects) {
    if (o.type !== 'region' || seen.has(o.name)) continue;
    seen.add(o.name);
    out.push({ name: o.name, x: +((o.minX + o.maxX) / 2).toFixed(1), z: +((o.minZ + o.maxZ) / 2).toFixed(1) });
  }
  return out;
}
/** A story run holds the player (a scene, not a background lane), or one waits to. */
const held = () => {
  const s = hooks().story.info();
  return !!s.running || s.queued.length > 0 || !!hooks().game.busy;
};
/**
 * Go to the k-th tour stop (the nearest walkable spot), let the view settle. A scene the teleport
 * sets off (an `enter` event of the place: Amberfield's Reeve's Farm starts Brother Fallow's
 * meeting) is skipped and the player put back at the stop, so the shot is of the stop and no run
 * holds the player afterwards (one would defer a frost's release, LevelStates `release`). With
 * `want`, the level must be in that state there (the thaw field's `frozen`, the weather's frost
 * hold): a failed check otherwise — as is a k past the level's stops (its shot would repeat the
 * last view).
 * @param {number} k @param {'frozen'|'thawed'} [want]
 */
async function stop(k, want) {
  const stops = tourStops();
  const s = stops[k];
  if (!check(!!s, `stop(${k}): ${EV().info().level} has ${stops.length} tour stops`)) return 'none';
  const level = EV().info().level;
  hooks().teleport(s.x, s.z);
  const postfx = hooks().game.postfx;
  postfx.enableTimings(false);
  postfx.enableTimings(true);
  await sleep(2200);
  /** @type {string[]} */
  const skipped = [];
  if (held()) {
    const st = hooks().story.info();
    skipped.push(st.running || st.queued.join(', '));
    check(await EV().skip(30000), `stop(${k}) ${s.name}: the scene it set off did not end (${JSON.stringify(EV().brief())})`);
    check(EV().info().level === level, `stop(${k}) ${s.name}: the scene skipped left ${level} (now ${EV().info().level})`);
    hooks().teleport(s.x, s.z);
    postfx.enableTimings(false);
    postfx.enableTimings(true);
    await sleep(2200);
    check(!held(), `stop(${k}) ${s.name}: a story run holds the player at the shot (${JSON.stringify(EV().brief())})`);
  }
  const w = hooks().weather;
  const state = { frozen: thawField.frozen, weather: w.weather, snowHold: w.snowHold != null };
  if (want) {
    const frozen = want === 'frozen';
    check(state.frozen === frozen && state.snowHold === frozen && (frozen || state.weather !== 'frost'),
      `stop(${k}) ${s.name}: the level is not ${want} (${JSON.stringify(state)})`);
  }
  return JSON.stringify({ ...s, skipped, ...state, drawCalls: hooks().state().drawCalls, programs: hooks().game.engine.renderer.info.programs.length, gpuMin: postfx.timingsMin });
}

/**
 * The tour's thaw: the region's bell flag set by the hook (no scene: the level's frost released as
 * a whole, its melt ≈ 8 s), `ms` waited — then the level must be thawed within `extraMs` more: no
 * story run holding the player (it would defer the release to its end), the field thawed and
 * melted, the frost's hold gone, the weather off `frost`. A failed check otherwise.
 * @param {string} flag @param {number} [ms] @param {number} [extraMs]
 */
async function thawBy(flag, ms = 10000, extraMs = 20000) {
  check(!held(), `thawBy(${flag}): a story run holds the player before the flag (${JSON.stringify(EV().brief())}) — the release would wait for it`);
  hooks().story.set(flag, 1);
  await sleep(ms);
  const w = hooks().weather;
  const read = () => ({
    weather: w.weather, frozen: thawField.frozen, melt: +thawField.melt.toFixed(3), snowHold: w.snowHold != null,
    frostAmount: +(w.frostAmount ?? 0).toFixed(3), levelStates: hooks().game.levelStates?.frozen ?? null, running: hooks().story.info().running,
  });
  const thawed = () => { const r = read(); return r.weather !== 'frost' && !r.frozen && !r.snowHold && r.frostAmount <= 0.02 && !r.running; };
  const late = !thawed() && await until(thawed, extraMs);
  const out = { flag, ...read(), late };
  check(thawed(), `thawBy(${flag}): the level is not thawed ${((ms + extraMs) / 1000).toFixed(0)} s after the flag (${JSON.stringify(out)})`);
  return JSON.stringify(out);
}

/** The player's level and XP noted along a journey (`xp(label)`). */
const xpLog = /** @type {{ label: string, level: number, xp: number, xpNext: number }[]} */ ([]);
/** Note the player's level and XP now (a combat level's). @param {string} label */
function xp(label) {
  const p = hooks().state().combat?.player;
  if (p) xpLog.push({ label, level: p.level, xp: p.xp, xpNext: p.xpNext });
  return JSON.stringify(xpLog.at(-1) ?? null);
}

// ---- the screen: projections, the dialog's and the end card's boxes, the lens streaks ------------

/** @param {number} v */
const r3 = (v) => Math.round(v * 1000) / 1000;
/**
 * Where `id` (an actor's feet, or a level object's ground point) raised by `dy` lands on the
 * screen: [x, y] in 0–1 of the canvas, y down; null when it is behind the camera or unknown.
 * @param {string} id @param {number} [dy]
 */
function proj(id, dy = 0) {
  const g = hooks().game;
  const p = posOf(id);
  if (!p) return null;
  const n = id === 'player' ? g.player : (g.party?.find?.(id) ?? npc(id));
  const v = g.player.position.clone();
  v.set(p[0], n ? n.position.y : g.world.tileMap.getHeight(p[0], p[1]), p[1]);
  v.y += dy;
  const cam = g.engine.camera;
  cam.updateMatrixWorld();
  v.project(cam);
  return v.z > 1 ? null : [r3((v.x + 1) / 2), r3((1 - v.y) / 2)];
}
/** @param {string} sel @returns {number[]|null} the element's box [x0, y0, x1, y1] in 0–1 of the canvas */
function boxOf(sel) {
  const el = document.querySelector(sel);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  const c = hooks().game.engine.renderer.domElement.getBoundingClientRect();
  return r.height ? [r3((r.left - c.left) / c.width), r3((r.top - c.top) / c.height), r3((r.right - c.left) / c.width), r3((r.bottom - c.top) / c.height)] : null;
}
/** The dialog panel's top (0–1 of the canvas) while a line shows, else null. */
const dialogTop = () => (hooks().game.ui.dialog.isOpen ? boxOf('.lu-dialog__panel')?.[1] ?? null : null);
/** The end card's words (their box in 0–1 of the canvas), or null. */
const endBox = () => boxOf('.lu-endcard__inner');
/** A villager's sprite row as drawn now ('down' a front view, 'left' / 'right' a profile). @param {string} id */
const rowOf = (id) => npc(id)?.sprite?.direction ?? '';

/**
 * The cinematic look's lens streaks on this frame (the streak pass's output, which the grade adds):
 * the light it adds (`energy`, the sum over its texels), the texels brighter than `vis` (linear),
 * and those of them inside `box` (0–1, y down).
 * @param {number[]|null} [box] @param {number} [vis]
 */
function streakTexels(box = null, vis = 0.02) {
  const g = hooks().game;
  const c = g.postfx._cine;
  if (!c) return { energy: 0, visible: 0, inBox: 0 };
  const st = c.targets[0];
  const W = st.width, Hh = st.height;
  const sp = new Uint16Array(W * Hh * 4);
  g.engine.renderer.readRenderTargetPixels(st, 0, 0, W, Hh, sp);
  /** @param {number} v */
  const f16 = (v) => {
    const e = (v >> 10) & 0x1f, m = v & 0x3ff;
    return e === 0 ? 2 ** -14 * (m / 1024) : e === 31 ? 0 : 2 ** (e - 15) * (1 + m / 1024);
  };
  let energy = 0, visible = 0, inBox = 0;
  for (let k = 0; k < W * Hh; k++) {
    const i = k * 4;
    const v = Math.max(f16(sp[i] & 0x7fff), f16(sp[i + 1] & 0x7fff), f16(sp[i + 2] & 0x7fff));
    energy += v;
    if (v <= vis) continue;
    visible++;
    const sx = (k % W) / W, sy = 1 - Math.floor(k / W) / Hh;
    if (box && sx >= box[0] && sx <= box[2] && sy >= box[1] && sy <= box[3]) inBox++;
  }
  return { energy: r3(energy), visible, inBox };
}
/** @param {number} n */
const frames = (n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res(true) : requestAnimationFrame(f)); requestAnimationFrame(f); });
/**
 * The lens streaks on this view now and with the look's own streaks (strength 1, threshold 1 — the
 * hub as first shipped), and those crossing `who`'s head: { now, shipped, ratio } (ratio: of the
 * light the streaks add).
 * @param {string|null} [who]
 */
async function streaks(who = null) {
  const S = hooks().game.postfx.settings.cinematic;
  const p = who ? proj(who, 1.3) : null;
  const box = p ? [p[0] - 0.05, p[1] - 0.08, p[0] + 0.05, p[1] + 0.06] : null;
  await frames(2);
  const now = streakTexels(box);
  const keep = { streaks: S.streaks, streakThreshold: S.streakThreshold };
  Object.assign(S, { streaks: 1, streakThreshold: 1 });
  await frames(3);
  const shipped = streakTexels(box);
  Object.assign(S, keep);
  await frames(2);
  return { now, shipped, ratio: shipped.energy ? r3(now.energy / shipped.energy) : 0 };
}

/** The toasts shown since `toasts(true)` (its call clears them): { t, text, kind }[]. */
const TOASTS = /** @type {{ t: number, text: string, kind: string }[]} */ ([]);
/** @param {boolean} [clear] */
function toasts(clear = false) {
  const hud = hooks().game.ui.hud;
  if (!hud.__evl) {
    const show = hud.toast.bind(hud);
    hud.toast = (/** @type {any} */ text, /** @type {any[]} */ ...a) => { TOASTS.push({ t: r3(performance.now() / 1000), text: String(text), kind: String(a[1]?.kind ?? '') }); return show(text, ...a); };
    hud.__evl = true;
  }
  const out = TOASTS.slice();
  if (clear) TOASTS.length = 0;
  return out;
}
/**
 * The toasts since `toasts(true)` that gave or took the story item `id`: the item toasts naming
 * it as the page's language shows its name (its English name from the story files, as a term) —
 * found by the item's id in every language.
 * @param {string} id
 */
function itemToasts(id) {
  const name = quietly(() => term(hooks().game.story.itemName(id)));
  return toasts().filter((x) => x.kind === 'item' && !!name && x.text.includes(name));
}

// ---- the Thaw taking a level's pieces: each staged by its cell as the front passes ----------------

const MELT = { /** @type {Record<string, { reach: number|null, flip: number|null }>} */ rows: {}, on: false };
/**
 * Watch the level objects `ids` (props whose `when` / `unless` read the frost's `until`) from now
 * on: for each, when the front reaches its spot and when its story group switches (seconds of
 * real time). Read with `meltReport()`.
 * @param {string[]} ids
 */
async function meltWatch(ids) {
  const g = hooks().game;
  const W = g.world;
  const { thawField } = await import('../src/engine/world/ThawField.js');
  /** @param {any} o */
  const keyOf = (o) => `${String(o.when ?? '').trim()}\u0000${String(o.unless ?? '').trim()}${W._frostCell ? W._frostCell(o) : ''}`;
  const objs = ids.map((id) => g.level.objects.find((/** @type {any} */ o) => o.id === id)).filter(Boolean);
  const groups = objs.map((o) => W.storyGroups.get(keyOf(o)));
  const p0 = groups.map((x) => x?.present);
  MELT.rows = Object.fromEntries(objs.map((o) => [o.id, { reach: null, flip: null }]));
  MELT.on = true;
  const t0 = performance.now();
  const tick = () => {
    if (!MELT.on) return;
    const t = r3((performance.now() - t0) / 1000);
    objs.forEach((o, k) => {
      const row = MELT.rows[o.id];
      if (row.reach === null && thawField.reached(o.x, o.z)) row.reach = t;
      if (row.flip === null && groups[k] && groups[k].present !== p0[k]) row.flip = t;
    });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return JSON.stringify({ watched: objs.length, staged: groups.filter(Boolean).length });
}
/** The watch's rows (and it stops): id → { reach, flip }. */
function meltReport() {
  MELT.on = false;
  return MELT.rows;
}

/** @type {any} */ (window).EVL = {
  clearLevel, leaveTo, tourStops, stop, thawBy, xp, xpLog,
  sleep, until, fail, check, dialog, press, readThrough, next, record, stopRecord, checkOpening, parked, cardClear, watchCard, cardReport, present, talk,
  npc, faceOf, posOf, framed, focusNear, atLoadNow, groupsHere, region, lengths, frames: () => REC.frames,
  proj, dialogTop, endBox, rowOf, streaks, toasts, itemToasts, says, lineText, meltWatch, meltReport,
};

// (a module: its names stay its own)
export {};
