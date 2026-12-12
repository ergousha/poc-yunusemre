/**
 * The siege's villagers in the game on Sunhallow (Vanquish the Evil Dragon; docs/design/
 * SIEGE_AND_FESTIVAL.md §6, §10): the helpers of
 *
 *   sandbox/fix_siege.determinism.json  fixed step: a fresh Sunhallow played for a fixed number of
 *                                       frames → a hash of the villagers, the foes, the party and
 *                                       the player (equal between runs and languages)
 *   sandbox/fix_siege.calm.json         real time: barks silent while a story run or a talk holds
 *                                       the player and back after; every pack killed → nobody
 *                                       panics, no panic bark through the victory cutscene
 *   sandbox/fix_siege.relief.json       the test village (sandbox/siege.html?case=siege): every
 *                                       foe killed → calm, relief barks; the foes back → panic
 *   sandbox/fix_siege.facing.json       a villager's world facing: Mira faced to the hero keeps
 *                                       facing the hero through shots at yaw 180 and 90 (and her
 *                                       `pose … cheer` row); Emberfall's rows follow a Q turn
 *
 * `window.FS` (installed by `import('/sandbox/fix_siege.js')`; `window.__game` is replaced at every
 * travel, so every helper reads it again). A failed check is a console error and a page error.
 */

const FRAME = 1 / 60;
const realSleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** @returns {any} */
const game = () => /** @type {any} */ (window).__game;

const failed = [];
/** @param {boolean} ok @param {string} msg */
function check(ok, msg) {
  if (!ok) {
    failed.push(msg);
    console.error(`fix_siege: ${msg}`);
    setTimeout(() => { throw new Error(`fix_siege: ${msg}`); });
  }
  return ok;
}

/** Let promise continuations run (a fixed number of microtask turns). */
async function settle() {
  for (let i = 0; i < 16; i++) await null;
}

/** Wait (real time) until `fn()` holds. */
async function until(fn, ms = 20000) {
  const t0 = performance.now();
  while (performance.now() - t0 < ms) {
    try { if (fn()) return true; } catch { /* not yet */ }
    await realSleep(50);
  }
  return false;
}

/** FNV-1a of a string, as 8 hex digits. @param {string} s */
function fnv(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

// ---------------------------------------------------------------------------------------------
// Barks heard: every `emotes.bark` call recorded (the villagers' own from the siege table, the
// story's `bark` lines), with the frame and whether a story run or a talk held the player
// ---------------------------------------------------------------------------------------------

/** @type {{ frame: number, t: number, who: string, text: string, held: boolean, dialog: boolean }[]} */
const barks = [];
/** The siege table's lines in the page's language, by kind (filled by `watchBarks`). */
const lines = { panic: new Set(), cower: new Set(), cheer: new Set(), relief: new Set() };

/** Record the barks of the current level's emotes (again after a travel). */
async function watchBarks() {
  const G = game();
  const emotes = G.game.ui.emotes;
  if (!emotes) return false;
  // (the table's lines in the page's language — read from the table: the villagers register the
  // 'siege' strings only at their first bark)
  const { SIEGE_BARKS, SIEGE_STRINGS } = await import('../src/game/siege/strings.js');
  const { getLang } = await import('../src/engine/i18n/I18n.js');
  const table = SIEGE_STRINGS[getLang()] ?? SIEGE_STRINGS.en;
  for (const kind of Object.keys(lines)) {
    lines[kind].clear();
    for (const k of SIEGE_BARKS[kind] ?? []) lines[kind].add(table[k]);
  }
  if (!emotes.__fsWatched) {
    const bark = emotes.bark.bind(emotes);
    emotes.bark = (sprite, text, ...rest) => {
      const g = game();
      barks.push({ frame: g.engine.time.frame, t: +g.engine.time.elapsed.toFixed(3), who: String(sprite?.name ?? ''), text: String(text), held: !!(g.game.busy || g.game.ui.dialog.isOpen), dialog: !!g.game.ui.dialog.isOpen });
      return bark(sprite, text, ...rest);
    };
    emotes.__fsWatched = true;
  }
  return true;
}

/** The kind of a bark's text in the siege table ('' for a story line). @param {string} text */
function kindOf(text) {
  for (const [k, set] of Object.entries(lines)) if (set.has(text)) return k;
  return '';
}

/** The villagers' own barks (the siege table's) since index `from`. */
function siegeBarks(from = 0) {
  return barks.slice(from).filter((b) => b.who.startsWith('NPC:') && kindOf(b.text)).map((b) => ({ ...b, kind: kindOf(b.text) }));
}

// ---------------------------------------------------------------------------------------------
// Fixed step
// ---------------------------------------------------------------------------------------------

/**
 * Fixed step: step whole frames until `stop()` holds or `max` frames ran; a real task every
 * `yieldEvery` frames lets the page's own async work (fonts, fetches) land in between, as it may.
 */
async function stepUntil(stop, { max = 3000, render = true, yieldEvery = 10 } = {}) {
  let n = 0;
  while (n < max && !stop()) {
    game().engine.step(FRAME, { render });
    await settle();
    n++;
    if (n % yieldEvery === 0) await realSleep(0);
  }
  return n;
}

/** Fixed step: the page loaded, the opening skipped, the player free. */
async function boot() {
  const w = /** @type {any} */ (window);
  const ok = await until(() => w.__engine && w.__game, 120000);
  if (!check(ok, 'the game did not start')) return 'no game';
  // (the loading screen and the warm-up: frames as asked for)
  let n = 0;
  const t0 = performance.now();
  while (!(w.__luminati?.loadMs && game().state().mode === 'play') && performance.now() - t0 < 120000) {
    if (w.__engine.manualStep) w.__engine.step(FRAME);
    await realSleep(10);
    n++;
  }
  check(game().state().mode === 'play', 'the game is not in play');
  game().game.resolution.enabled = false;
  game().engine.renderScale = 1;
  // the opening: skipped (as holding Esc) — first without a frame (no villager has run, barked or
  // asked for its glyphs yet), then with frames should it still run
  let skipped = 0;
  const idle = () => {
    const s = game().story.info();
    return !s.running && !s.queued.length && !game().game.busy && game().game.mode === 'play';
  };
  const t1 = performance.now();
  while (!idle() && performance.now() - t1 < 15000) {
    if (game().story.info().running) game().story.skip();
    await realSleep(50);
  }
  while (!idle() && performance.now() - t1 < 120000) {
    if (game().story.info().running) game().story.skip();
    skipped += await stepUntil(idle, { max: 20 });
    await realSleep(20);
  }
  check(idle(), 'the opening did not end');
  return JSON.stringify({ manual: w.__engine.manualStep, loadFrames: n, skipFrames: skipped, frame: game().engine.time.frame, party: game().state().party?.members?.length ?? 0 });
}

/**
 * Fixed step: Sunhallow built afresh (a travel to it at the south road). Frames are stepped only
 * while the level is being swapped (mode 'travel': the game's frame does nothing) — so nothing of
 * the new level has run when this returns: its frame 0.
 */
async function fresh() {
  const G = game();
  let done = false;
  let result = null;
  G.campaign.travel('sunhallow', 'south-road').then((r) => { done = true; result = r; });
  let n = 0;
  const t0 = performance.now();
  while (!done && performance.now() - t0 < 120000) {
    if (game().game.mode === 'travel') {
      game().engine.step(FRAME);
      n++;
    }
    await realSleep(10);
  }
  check(result === true, `the travel to Sunhallow failed (${result})`);
  await watchBarks();
  barks.length = 0;
  return JSON.stringify({ travelFrames: n, frame: game().engine.time.frame, mode: game().game.mode, busy: game().game.busy });
}

/** The groups' living foes in play. @param {string[]} ids */
function foesOf(ids) {
  const sys = game().combat?.system;
  return (sys?.enemies ?? []).filter((e) => ids.includes(e.groupId) && e.alive && !e.isAdd && !sys._absent?.has(e));
}

const r4 = (v) => Math.round(v * 1e4);

/**
 * The state of the level now as text: every villager (position, state, animation, facing, bark
 * timer), foe (alive, HP, state, position), party member and the player; with `draws`, also the
 * next value of every villager's movement and bark RNG (their draw counts; it draws them, so only
 * at the end).
 */
function stateText({ draws = false } = {}) {
  const G = game();
  const g = G.game;
  const out = [];
  for (const n of g.npcs) {
    out.push(['npc', n.id, r4(n.position.x), r4(n.position.z), n.state, n.sprite.animation, n.sprite.direction, n.present,
      n._barkT === undefined ? '-' : r4(n._barkT), n.panicking, n._calm ?? '-',
      draws ? r4(n.rng.next()) : '', draws && n.barkRng ? r4(n.barkRng.next()) : ''].join(','));
  }
  for (const e of g.combat?.enemies ?? []) out.push(['foe', e.uid, e.alive, Math.round(e.hp * 100), e.state, r4(e.position.x), r4(e.position.z)].join(','));
  for (const m of g.party?.members ?? []) out.push(['member', m.id, r4(m.position.x), r4(m.position.z)].join(','));
  const p = g.player.position;
  out.push(['player', r4(p.x), r4(p.z)].join(','));
  return out.join('\n');
}

/**
 * Fixed step: the scenario from a fresh Sunhallow's frame 0 — the player (no damage taken) in the
 * lower town among panicking villagers, between two packs, `frames` frames, the granary's pack
 * killed at frame `killAt` (-1: none; a kill is kept by the campaign, so the scenario after it is
 * another); a hash every 150 frames and at the end (with the RNG draws). Kept in `FS.runs`.
 */
async function scenario({ frames = 900, killAt = -1 } = {}) {
  const G = game();
  const f0 = G.engine.time.frame;
  G.combat.god(true);
  G.teleport(44, 70);
  const marks = [];
  /** @type {string[]} the state every 30 frames (for `diff`) */
  const texts = [];
  /** @type {string[]} the frames where what holds the player changed */
  const holds = [];
  let lastHold = '';
  let killed = 0;
  for (let f = 1; f <= frames; f++) {
    if (f === killAt) for (const e of foesOf(['pack_granary'])) { G.combat.kill(e.uid); killed++; }
    G.engine.step(FRAME);
    await settle();
    const hold = `${G.game.mode}${G.game.busy ? ' busy' : ''}${G.game.ui.dialog.isOpen ? ' dialog' : ''}${G.story?.info().running ? ` run:${G.story.info().running}` : ''}`;
    if (hold !== lastHold) holds.push(`${f}:${(lastHold = hold)}`);
    if (f % 10 === 0) await realSleep(0);
    if (f % 30 === 0) texts.push(stateText());
    if (f % 150 === 0) marks.push(fnv(texts[texts.length - 1]));
  }
  const text = stateText({ draws: true });
  const own = siegeBarks();
  const r = {
    hash: fnv(text), marks, holds, frames: G.engine.time.frame - f0, killed,
    dead: (G.game.combat?.enemies ?? []).filter((e) => !e.alive).length,
    panicking: G.game.npcs.filter((n) => n.panicking).length,
    barks: own.length, barksHeld: own.filter((b) => b.held).length,
    barkLog: own.map((b) => `${b.frame - f0}:${b.who.slice(4)}:${b.kind}`).join(' '),
    lang: G.state().lang,
    sample: text.split('\n').filter((l) => l.startsWith('npc,marta') || l.startsWith('npc,pell') || l.startsWith('player')),
  };
  runs.push(r);
  Object.defineProperty(r, 'texts', { value: texts, enumerable: false });
  return r;
}

/**
 * Where two scenarios first part (`FS.runs[i]`, `[j]`): the frame and the differing lines.
 * @param {number} i @param {number} j
 */
function diff(i = 0, j = 1) {
  const a = runs[i].texts;
  const b = runs[j].texts;
  for (let k = 0; k < Math.min(a.length, b.length); k++) {
    if (a[k] === b[k]) continue;
    const la = a[k].split('\n');
    const lb = b[k].split('\n');
    const lines = [];
    for (let n = 0; n < Math.max(la.length, lb.length) && lines.length < 12; n++) if (la[n] !== lb[n]) lines.push([la[n], lb[n]]);
    return { frame: (k + 1) * 30, lines };
  }
  return null;
}

/** @type {any[]} the scenarios run on this page */
const runs = [];

// ---------------------------------------------------------------------------------------------
// Real time: barks held, the calm after the victory
// ---------------------------------------------------------------------------------------------

/** The set piece's villagers now (panic, cower): id, behaviour, state, animation, calm … */
function setPiece() {
  return game().game.npcs.filter((n) => n.behaviour === 'panic' || n.behaviour === 'cower').map((n) => ({
    id: n.id, b: n.behaviour, state: n.state, anim: n.sprite.animation, calm: n._calm, panicking: n.panicking,
    directed: n.directed, present: n.present, home: +Math.hypot(n.position.x - n.home.x, n.position.z - n.home.z).toFixed(2),
  }));
}

/** Count of a list by key. @param {any[]} list @param {(x: any) => string} key */
function tally(list, key) {
  /** @type {Record<string, number>} */
  const out = {};
  for (const x of list) out[key(x)] = (out[key(x)] ?? 0) + 1;
  return out;
}

/** What holds the player now ('' for nothing). */
function holding() {
  const g = game().game;
  return `${g.mode !== 'play' ? g.mode : ''}${g.busy ? ' busy' : ''}${g.ui.dialog.isOpen ? ' dialog' : ''}`.trim();
}

/**
 * Real time: the villagers' barks over `seconds` of free play (the control), or until `count`
 * came; what held the player meanwhile (sampled every 100 ms).
 */
async function freeBarks(seconds = 12, count = Infinity) {
  const from = barks.length;
  const t0 = performance.now();
  /** @type {Record<string, number>} */
  const held = {};
  while (performance.now() - t0 < seconds * 1000 && siegeBarks(from).length < count) {
    const h = holding() || 'free';
    held[h] = (held[h] ?? 0) + 1;
    await realSleep(100);
  }
  const own = siegeBarks(from);
  return { seconds: +((performance.now() - t0) / 1000).toFixed(1), barks: own.length, held, kinds: tally(own, (b) => b.kind), lines: own.map((b) => b.text) };
}

/**
 * Real time: a story run holding the player for `seconds` (`__game.story.run`, no dialog window):
 * the villagers' barks meanwhile (the village keeps crying between a cutscene's lines — none while a
 * dialog window is open), then how soon one comes after (within `after` s).
 */
async function heldRun(seconds = 12, after = 30) {
  const G = game();
  const from = barks.length;
  const done = G.story.run([`wait ${seconds}`]);
  await realSleep(300);
  const busy = G.game.busy;
  const ok = await done;
  const during = siegeBarks(from);
  const from2 = barks.length;
  const t0 = performance.now();
  const resumed = await until(() => siegeBarks(from2).length > 0, after * 1000);
  const t1 = performance.now();
  return {
    ran: ok, busy, during: during.length, duringHeld: during.filter((b) => b.held).length, duringDialog: during.filter((b) => b.dialog).length,
    resumed, resumedAfter: resumed ? +((t1 - t0) / 1000).toFixed(1) : null, holdingAfter: holding(), first: siegeBarks(from2)[0]?.text ?? null,
  };
}

/**
 * Real time: a talk with villager `id` held open `seconds` (`__game.talkTo`): the villagers'
 * barks meanwhile (none); then closed (Space).
 */
async function heldTalk(id, seconds = 10) {
  const G = game();
  const from = barks.length;
  const ok = G.talkTo(id);
  await realSleep(seconds * 1000);
  const open = G.game.ui.dialog.isOpen;
  const during = siegeBarks(from);
  for (let k = 0; k < 20 && (G.game.ui.dialog.isOpen || G.game.busy); k++) {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' }));
    await realSleep(70);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ' }));
    await realSleep(400);
  }
  return { talked: ok, open, during: during.length, duringHeld: during.filter((b) => b.held).length, closed: !G.game.ui.dialog.isOpen };
}

/** @type {any} */ (window).FS = {
  game, check, failed, until, settle, realSleep, fnv, barks, lines, watchBarks, kindOf, siegeBarks, stepUntil, boot, fresh,
  foesOf, stateText, scenario, runs, diff, setPiece, tally, holding, freeBarks, heldRun, heldTalk,
};

export {};
