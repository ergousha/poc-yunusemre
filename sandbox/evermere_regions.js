/**
 * The Bells of Evermere — the regions' scripted checks (author-regions: the Blossomwood, Saltcombe,
 * Amberfield; docs/contracts/EVERMERE_CAMPAIGN.md §2.6.3–5, §3): the helpers of
 *
 *   sandbox/evermere.blossomwood.json   the Blossomwood: arrival, the snare and Corin's join, the chimes out
 *                                       of order and in order, the gate, the tall tale, the packs reachable,
 *                                       Rimehart (the card beside the stag), the toll and the thaw (staged,
 *                                       persisting through a Continue), the memory, the walk home, the exit
 *   sandbox/evermere.saltcombe.json     Saltcombe
 *   sandbox/evermere.amberfield.json    Amberfield
 *
 *   npm run check -- --page=game.html "--query=campaign=bells-of-evermere&autostart=1&new=1&story=<preset>" --wait=0 --fps=0 --strict --width=1280 --height=720 --script=sandbox/evermere.<region>.json --out=<name>
 *
 * `window.RG` (installed by `import('/sandbox/evermere_regions.js')`, which imports only
 * `ThawField.js`: its helpers call the foundation's `window.EV` — sandbox/evermere_story.js —, which
 * each region suite imports itself, first; `window.__game` is replaced at every travel, so every
 * helper reads it again):
 *
 *   reader(on, pace)  a reader in the page: presses Space when a line has been shown its reading time
 *                     (0.06 s a character + 0.6 s a line, × pace) — scenes then play at reading pace
 *                     while the action script takes a frame every ≈ 0.5 s; a choice is answered once
 *                     it is ready, 0.9 s later, with the next of `answers(list)` (none left: the first)
 *   film(name)        starts recording the scene: the camera every frame (held shots move?), the
 *                     lines and their speakers, the title cards with the subject's place on screen
 *                     (`subject`: an object id, a villager id or an enemy group — its foe, not an add);
 *                     `filmReport()` ends it (`cardOnSubject`: frames with the subject inside the card's
 *                     logo or subtitle; `cardSubjectOpacity`: the subject foe's lowest opacity under the card)
 *   filmWait(ms)      waits up to `ms` (wall clock) for the filmed scene's run to start and the story
 *                     to be idle again: 'done' or 'waiting …' — a suite repeats it in slices of ≤ 150 s
 *                     (each eval far under the harness's protocol limit, 30 min since `0a4cd0d`:
 *                     KNOWN_ISSUES TOOL-23; once done, a repeat returns at once);
 *                     `filmOver()` whether it is done
 *   until / sleep / idle / skip / info / check / fail   as EV's; gameSleep(ms) waits on the game's clock
 *   flag(name)        the story value
 *   at(x, z)          the player put there (a look; the foes frozen by `calm()` first)
 *   calm(on)          god mode and the foes' AI frozen (a look is a look, not a fight)
 *   fire(id)          a level event fired as if triggered (the story answers its choices: `auto`)
 *   stageTrack(flag) / stageReport()   the objects the bell's flag brings or takes: when the front reaches
 *                     each and when its story group switches (early / late: the worst switch − reach, s)
 *   use(id)           the player walked north into a `use` event's rect (from 0.8 u south of it) and
 *                     Space pressed once
 *   packs(prefix)     the enemy groups of the level (ids starting with prefix) and where their foes are
 *   kill(ids)         every foe of those groups killed through the normal path (their `cleared` events run)
 *   present(id)       a level object there as the story stands (World's live groups / villagers)
 *
 * Every length here is on the game's clock (`engine.time.elapsed`: frames of at most 1/20 s), not the
 * wall's: on a busy GPU the page draws a few frames a second and the game runs slow, and a scene's
 * length, its reading pace and its storyboard keep the times a player at full speed would see (the
 * wall-clock length is reported beside it).
 *
 * A failed check is a console error and a page error (the harness exits 1 with --strict).
 */

import { thawField } from '../src/engine/world/ThawField.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** @returns {any} `window.__game` (replaced after every campaign travel) */
const game = () => /** @type {any} */ (window).__game;
/** @returns {any} */
const EV = () => /** @type {any} */ (window).EV;

/** The game's clock in ms (the engine outlives every travel; the wall's before the game is there). */
function gameNow() {
  const t = game()?.engine?.time?.elapsed;
  return typeof t === 'number' ? t * 1000 : performance.now();
}
/** Wait `ms` of the game's clock. @param {number} ms */
async function gameSleep(ms) {
  const t0 = gameNow();
  while (gameNow() - t0 < ms) await sleep(20);
}

/** @param {string} msg */
function fail(msg) {
  console.error(`regions: ${msg}`);
  setTimeout(() => { throw new Error(`regions: ${msg}`); });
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
    await sleep(50);
  }
  return false;
}

/** The dialog window now: its speaker and whether it is still typing (null when closed). */
function dialog() {
  const d = game().game.ui.dialog;
  return d.isOpen ? { speaker: d._currentSpeaker, text: d._lines?.[d._index]?.text ?? '', typing: d.isTyping } : null;
}
/** One press of Space (the dialog's confirm). */
async function press() {
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' }));
  await sleep(70);
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ' }));
}

// ---------------------------------------------------------------------------------------------
// The reader: presses on at reading pace (0.06 s a character + 0.6 s a line), choices answered by
// the story's `auto` (the first offered)
// ---------------------------------------------------------------------------------------------
let readerOn = false;
let readerPace = 1;
/** The options the reader picks at the next choices (an index each; none left: the first). @type {number[]} */
let answerQueue = [];
/** @type {{ speaker: string, text: string, t: number, read: number, flashSum?: number, flashN?: number, flashMax?: number }[]} */
let readLines = [];
/** The options to pick at the next choices, in order. @param {number[]} list */
function answers(list) {
  answerQueue = [...list];
  return answerQueue;
}
/** @param {boolean} [on] @param {number} [pace] */
function reader(on = true, pace = 1) {
  readerPace = pace;
  if (on && !readerOn) {
    readerOn = true;
    game().story.auto(false);
    (async () => {
      let key = null;
      let since = 0;
      while (readerOn) {
        const box = game()?.game?.ui?.dialog;
        // a choice: once it is ready (its quiet moment over), the next queued answer — as a player
        // would pick it after reading the options
        if (box?.isChoosing) {
          if (box.isChoiceReady) {
            await gameSleep(900 * readerPace);
            const i = answerQueue.length ? answerQueue.shift() : 0;
            readLines.push({ speaker: '(choice)', text: `option ${i}`, t: gameNow(), read: 1 });
            box._setChoice(i, true);
            box._selectChoice(i);
            await sleep(200);
          }
          await sleep(40);
          continue;
        }
        const d = dialog();
        if (d) {
          // (the reading clock starts when the line appears: its typing is part of the reading time)
          const k = `${d.speaker}|${d.text}`;
          if (k !== key) {
            key = k;
            since = gameNow();
            readLines.push({ speaker: d.speaker, text: d.text, t: since, read: 0.06 * d.text.length + 0.6 });
          }
          if (!d.typing && gameNow() - since >= (0.06 * d.text.length + 0.6) * 1000 * readerPace) {
            key = null;
            await press();
            await sleep(120);
          }
        } else key = null;
        await sleep(40);
      }
    })();
  } else if (!on) readerOn = false;
  return { reader: readerOn, pace };
}

// ---------------------------------------------------------------------------------------------
// The film: the camera every frame, the cards and where their subject stands on screen
// ---------------------------------------------------------------------------------------------
/** @type {any} */
let filmRec = null;
/**
 * Start recording a scene.
 * @param {string} name
 * @param {{ subject?: string|[number, number], watch?: { group: string, text: string } }} [o] the card's
 *   subject (an object or group id, or x z); `watch`: a foe group whose opacity and place on screen are
 *   recorded while a line holding `text` shows
 */
function film(name, { subject, watch } = {}) {
  readLines = [];
  const rec = { name, t0: gameNow(), wall0: performance.now(), wallEnd: 0, frames: 0, held: 0, cam: [], cards: [], subject: subject ?? null, ran: false, runEnd: 0, flashes: 0, flashUp: false, watch: watch ?? null, watched: [], front: [] };
  filmRec = rec;
  let last = null;
  const step = () => {
    if (filmRec !== rec) return;
    const g = game();
    // (the run's own length: from the film's start to the first frame with no run after one)
    const running = !!g?.story?.info?.().running;
    if (running) rec.ran = true;
    else if (rec.ran && !rec.runEnd) { rec.runEnd = gameNow(); rec.wallEnd = performance.now(); }
    const rig = g?.rig;
    if (rig) {
      const f = rig.focusPoint;
      const key = `${f.x.toFixed(2)},${f.y.toFixed(2)},${f.z.toFixed(2)},${rig.yaw.toFixed(3)},${rig.pitch.toFixed(3)},${rig.distance.toFixed(2)}`;
      rec.frames++;
      if (key === last && dialog()) rec.held++;
      last = key;
    }
    // (the flash under each line read: its mean and peak opacity while the line shows — a memory over white)
    if (dialog() && readLines.length) {
      const l = readLines[readLines.length - 1];
      const op = flashNow()?.op ?? 0;
      l.flashSum = (l.flashSum ?? 0) + op;
      l.flashN = (l.flashN ?? 0) + 1;
      l.flashMax = Math.max(l.flashMax ?? 0, op);
    }
    // (the white flashes of the scene: each onset — the flash above 0.6 after it fell below 0.3)
    {
      const op = flashNow()?.op ?? 0;
      if (!rec.flashUp && op > 0.6) { rec.flashes++; rec.flashUp = true; } else if (op < 0.3) rec.flashUp = false;
    }
    // (the toll's landmark shot: where the front's arc crosses the landmark's x on screen, every frame
    // the camera looks at the landmark)
    trackFront(g, rec);
    // (a watched foe under its line: its opacity and whether it is in the frame)
    if (rec.watch && dialog()?.text?.includes(rec.watch.text)) {
      const e = (g.combat?.system?.enemies ?? []).find((x) => x.groupId === rec.watch.group && !x.isAdd);
      const p = e ? subjectOnScreen(rec.watch.group) : null;
      rec.watched.push({ op: e ? (e.sprite?.visible === false ? 0 : (e.sprite?.opacity ?? 1)) : 0, in: !!p && p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1 });
    }
    const card = document.querySelector('.lu-titlecard.is-in, .lu-titlecard.is-held');
    // (the subject under the card: its screen point inside the card's logo or subtitle, 3 % around)
    if (card && rec.subject) {
      const p = subjectOnScreen(rec.subject);
      if (p) {
        const boxes = [...document.querySelectorAll('.lu-titlecard__logo, .lu-titlecard__sub')].map((el) => el.getBoundingClientRect()).filter((b) => b.width && b.height);
        p.onCard = boxes.some((b) => p.x > b.left / innerWidth - 0.03 && p.x < b.right / innerWidth + 0.03 && p.y > b.top / innerHeight - 0.03 && p.y < b.bottom / innerHeight + 0.03);
      }
      rec.cards.push(p);
    }
    // the storyboard: a frame every 0.5 s of the game's clock (this callback runs after the engine's
    // own in the same frame, so the drawing buffer still holds the frame), the UI's boxes drawn over it
    const now = gameNow();
    if (now - rec.lastFrame >= 500 && rec.board.length < 200) {
      rec.lastFrame = now;
      rec.board.push(thumb(g, (now - rec.t0) / 1000));
    }
    requestAnimationFrame(step);
  };
  rec.board = [];
  rec.lastFrame = -1e9;
  requestAnimationFrame(step);
  return name;
}

/**
 * The front in the toll's landmark shot (the camera's look within 2.5 u of the level's `toll-landmark`
 * marker): the screen y (NDC, +1 the top) where its arc crosses the landmark's x, per frame.
 * @param {any} g @param {any} rec
 */
function trackFront(g, rec) {
  const f = thawField.front;
  const rig = g?.rig;
  if (!f || !rig) return;
  const m = (g.level?.objects ?? []).find((o) => o.type === 'marker' && o.name === 'toll-landmark');
  if (!m || Math.hypot(rig.focusPoint.x - m.x, rig.focusPoint.z - m.z) > 2.5) return;
  const dx = m.x - f.x;
  if (f.r <= Math.abs(dx)) return;
  const z = f.z + Math.sqrt(f.r * f.r - dx * dx);
  const cam = g.engine.camera;
  const v = cam.position.clone().set(m.x, g.tileMap.getHeight(m.x, z), z).project(cam);
  rec.front.push({ t: gameNow(), y: v.y, in: v.z < 1 && Math.abs(v.y) <= 1 && Math.abs(v.x) <= 1 });
}
/** The story's screen flash now: its colour and opacity (null when none shows). */
function flashNow() {
  const el = document.querySelector('.lu-flash');
  if (!el) return null;
  const cs = getComputedStyle(el);
  const op = +cs.opacity;
  return cs.display === 'none' || cs.visibility === 'hidden' || !(op > 0.01) ? null : { op, color: cs.backgroundColor };
}
/** A storyboard frame: the scene at 320 × 180, the letterbox, the dialog (its speaker), the title card. */
function thumb(g, t) {
  const W = 320; const H = 180;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  try { ctx.drawImage(g.engine.renderer.domElement, 0, 0, W, H); } catch { /* lost context */ }
  const sx = W / innerWidth; const sy = H / innerHeight;
  /** Every visible element of `sel` drawn as a box; the first one's rect. */
  const box = (sel, fill, stroke) => {
    let first = null;
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05) continue;
      if (fill) { ctx.fillStyle = fill; ctx.fillRect(r.left * sx, r.top * sy, r.width * sx, r.height * sy); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.strokeRect(r.left * sx + 0.5, r.top * sy + 0.5, r.width * sx - 1, r.height * sy - 1); }
      first ??= r;
    }
    return first;
  };
  // the story's screen flash (a DOM overlay under the dialog): its colour at its opacity now
  const fl = flashNow();
  if (fl) { ctx.globalAlpha = fl.op; ctx.fillStyle = fl.color; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  box('.lu-letterbox__bar', '#05060c', null);
  const d = dialog();
  ctx.font = '9px monospace';
  if (d) {
    const r = box('.lu-dialog__panel', 'rgba(10,12,30,0.72)', '#c9a45c');
    ctx.fillStyle = '#f2dc96';
    ctx.fillText(`${d.speaker}: ${d.text.slice(0, 46)}`, 6, r ? r.top * sy + 12 : H - 30);
  }
  const card = document.querySelector('.lu-titlecard.is-in, .lu-titlecard.is-held');
  if (card) {
    box('.lu-titlecard__logo, .lu-titlecard__sub', 'rgba(242,220,150,0.25)', '#f2dc96');
    ctx.fillStyle = '#f2dc96';
    ctx.fillText(`CARD: ${(card.textContent ?? '').trim().slice(0, 40)}`, 6, 22);
  }
  ctx.fillStyle = '#ff0';
  ctx.fillText(`${t.toFixed(1)} s`, W - 40, 12);
  return c;
}

/**
 * Show storyboard sheet `k` (36 frames, 6 × 6) of the film running or just reported, over the page,
 * for one harness screenshot; `sheet(-1)` takes it away. Returns how many sheets the film has.
 * @param {number} k
 */
function sheet(k) {
  document.getElementById('rg-sheet')?.remove();
  const board = (filmRec ?? lastFilm)?.board ?? [];
  const n = Math.ceil(board.length / 36);
  if (k < 0) return n;
  const c = document.createElement('canvas');
  c.id = 'rg-sheet';
  c.width = innerWidth; c.height = innerHeight;
  Object.assign(c.style, { position: 'fixed', inset: '0', zIndex: '100000', background: '#111' });
  const ctx = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, c.width, c.height);
  const tw = c.width / 6; const th = c.height / 6;
  board.slice(k * 36, k * 36 + 36).forEach((f, i) => ctx.drawImage(f, (i % 6) * tw, Math.floor(i / 6) * th, tw - 2, th - 2));
  document.body.appendChild(c);
  return n;
}
/** The film last reported (its storyboard stays for the sheets). @type {any} */
let lastFilm = null;
/**
 * Wait (up to `ms` of the wall clock) for the filmed scene's run to start (an `enter` or `use` event
 * queues it for the next frame), then for the story to be idle again. 'done' once it is.
 * @param {number} [ms]
 */
async function filmWait(ms = 150000) {
  const r = filmRec;
  if (!r) return 'no film';
  if (r.done) return 'done';
  const t0 = performance.now();
  if (!r.ran) await until(() => r.ran, Math.min(ms, 20000));
  if (await EV().idle(Math.max(1000, ms - (performance.now() - t0)))) r.done = true;
  return r.done ? 'done' : `waiting (${((gameNow() - r.t0) / 1000).toFixed(1)} s of the game's clock)`;
}
/** Whether the filmed scene is over (`filmWait` saw the story idle after it). */
const filmOver = () => !!filmRec?.done;
/** Where a subject stands on screen (0–1; null when unknown). @param {string|[number, number]} s */
function subjectOnScreen(s) {
  const g = game();
  let p = null;
  if (Array.isArray(s)) p = { x: s[0], y: g.tileMap.getHeight(s[0], s[1]) + 1.5, z: s[1] };
  else {
    const e = (g.combat?.system?.enemies ?? []).find((x) => x.groupId === s && !x.isAdd);
    if (e) p = { x: e.position.x, y: e.position.y + 2, z: e.position.z, op: e.sprite?.visible === false ? 0 : (e.sprite?.opacity ?? 1) };
    const o = g.level?.objects?.find?.((x) => x.id === s);
    const n = (g.npcs ?? []).find((x) => x.id === s);
    if (!p && n) p = { x: n.position.x, y: n.position.y + 1.2, z: n.position.z };
    if (!p && o) p = { x: o.x, y: g.tileMap.getHeight(o.x, o.z) + 1.5, z: o.z };
  }
  if (!p) return null;
  const cam = g.engine.camera;
  // (the camera's own Vector3 class: no three.js import in a sandbox helper)
  const v = cam.position.clone().set(p.x, p.y, p.z).project(cam);
  return { x: +((v.x + 1) / 2).toFixed(3), y: +((1 - v.y) / 2).toFixed(3), op: p.op ?? 1 };
}
/** The landmark shot's front: seconds on screen, its y at the first and the last frame in view. @param {{ t: number, y: number, in: boolean }[]} rows */
function frontSummary(rows) {
  const vis = rows.filter((r) => r.in);
  if (!vis.length) return rows.length ? { seconds: 0, frames: rows.length } : null;
  return { seconds: +((vis[vis.length - 1].t - vis[0].t) / 1000).toFixed(2), yFirst: +vis[0].y.toFixed(2), yLast: +vis[vis.length - 1].y.toFixed(2), frames: rows.length };
}

// ---------------------------------------------------------------------------------------------
// The toll's staging: every object the bell's flag brings or takes, its switch against the front
// ---------------------------------------------------------------------------------------------
/** @type {any} */
let stageRec = null;
/**
 * Start watching the objects whose `when` / `unless` reads `flag`: the game time the front's ring
 * reaches each and the time its live story group switches (`stageReport()` ends it).
 * @param {string} flag
 */
function stageTrack(flag) {
  const g = game();
  const W = g.game.world;
  const keyOf = (o) => `${String(o.when ?? '').trim()}\u0000${String(o.unless ?? '').trim()}${W._frostCell ? W._frostCell(o) : ''}`;
  const staged = g.level.objects.filter((o) => Number.isFinite(o.x) && [o.when, o.unless].some((c) => c && String(c).split(/[^A-Za-z0-9_:.\-]+/).includes(flag)) && W.storyGroups.has(keyOf(o)));
  const rec = { staged, p0: new Map(staged.map((o) => [o.id ?? o, W.storyGroups.get(keyOf(o)).present])), reach: new Map(), flip: new Map(), t0: gameNow(), on: true };
  stageRec = rec;
  const tick = () => {
    if (!rec.on) return;
    const t = (gameNow() - rec.t0) / 1000;
    for (const o of staged) {
      const k = o.id ?? o;
      // (reached by the toll's front itself — not a patch thawed before it — at the object's nearest
      // point: an emitter's box, else its spot)
      const f = thawField.front;
      if (!rec.reach.has(k) && f) {
        const hx = Array.isArray(o.size) ? o.size[0] / 2 : 0;
        const hz = Array.isArray(o.size) ? o.size[2] / 2 : 0;
        const nx = Math.max(o.x - hx, Math.min(o.x + hx, f.x));
        const nz = Math.max(o.z - hz, Math.min(o.z + hz, f.z));
        if (Math.hypot(nx - f.x, nz - f.z) <= f.r) rec.reach.set(k, t);
      }
      const grp = W.storyGroups.get(keyOf(o));
      if (!rec.flip.has(k) && grp && grp.present !== rec.p0.get(k)) rec.flip.set(k, t);
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return staged.length;
}
/** The staging: objects, how many switched, the worst early and late switch of a prop against the front (s), the emitters' range. */
function stageReport() {
  const r = stageRec;
  if (!r) return 'no staging';
  r.on = false;
  // (the props against the front; an emitter's volume starts or stops somewhere over its box: apart)
  const dOf = (o) => { const k = o.id ?? o; return r.flip.has(k) && r.reach.has(k) ? r.flip.get(k) - r.reach.get(k) : null; };
  const d = r.staged.filter((o) => o.type !== 'emitter').map(dOf).filter((x) => x !== null);
  const de = r.staged.filter((o) => o.type === 'emitter').map(dOf).filter((x) => x !== null);
  const flips = [...r.flip.values()];
  const worst = r.staged.map((o) => { const k = o.id ?? o; return r.flip.has(k) && r.reach.has(k) ? { id: o.id ?? o.type, type: o.type, d: +(r.flip.get(k) - r.reach.get(k)).toFixed(2) } : null; }).filter(Boolean).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 4);
  return JSON.stringify({ worst, objects: r.staged.length, switched: r.flip.size, reached: r.reach.size, early: d.length ? +Math.min(...d).toFixed(2) : null, late: d.length ? +Math.max(...d).toFixed(2) : null, emitters: de.length ? [+Math.min(...de).toFixed(2), +Math.max(...de).toFixed(2)] : null, spread: flips.length ? [+Math.min(...flips).toFixed(2), +Math.max(...flips).toFixed(2)] : null });
}

/** End the film: frames, held frames under a line, the cards' subject places, the lines read. */
function filmReport() {
  const r = filmRec;
  filmRec = null;
  lastFilm = r;
  if (!r) return 'no film';
  const secs = (gameNow() - r.t0) / 1000;
  const cards = r.cards.filter(Boolean);
  const onCard = cards.filter((c) => c.onCard).length;
  return JSON.stringify({
    film: r.name, seconds: +secs.toFixed(1), runSeconds: r.runEnd ? +((r.runEnd - r.t0) / 1000).toFixed(1) : null,
    wallSeconds: r.wallEnd ? +((r.wallEnd - r.wall0) / 1000).toFixed(1) : null,
    frames: r.frames, heldUnderLine: r.held, cardFrames: cards.length, cardOnSubject: onCard,
    cardSubjectOpacity: cards.length ? +Math.min(...cards.map((c) => c.op ?? 1)).toFixed(2) : null,
    cardX: cards.length ? [Math.min(...cards.map((c) => c.x)), Math.max(...cards.map((c) => c.x))] : null,
    lines: readLines.map((l) => `${l.speaker}: ${l.text.slice(0, 40)}`),
    flashes: r.flashes,
    landmarkFront: frontSummary(r.front),
    watched: r.watch ? { frames: r.watched.length, minOpacity: r.watched.length ? +Math.min(...r.watched.map((w) => w.op)).toFixed(2) : null, inFrame: r.watched.filter((w) => w.in).length } : null,
    flashUnder: Object.fromEntries(readLines.filter((l) => (l.flashSum ?? 0) > 0).map((l) => [l.text.slice(0, 24), { mean: +(l.flashSum / l.flashN).toFixed(2), max: +(l.flashMax ?? 0).toFixed(2) }])), readSeconds: +readLines.reduce((n, l) => n + l.read, 0).toFixed(1),
  });
}

// ---------------------------------------------------------------------------------------------
// The level: flags, places, groups, events
// ---------------------------------------------------------------------------------------------
/** @param {string} name */
const flag = (name) => game().story.get(name);
/** God mode and the foes' AI frozen (on), or back (off). @param {boolean} [on] */
function calm(on = true) {
  const c = game().combat;
  if (c) { c.god(on); c.freezeAI(on); }
  return on;
}
/** The player put at (x, z). @param {number} x @param {number} z */
async function at(x, z, ms = 1200) {
  game().teleport(x, z);
  await sleep(ms);
  return { x, z, drawCalls: game().state().drawCalls };
}
/** A level object by id (the level as the game holds it). @param {string} id */
const obj = (id) => game().level?.objects?.find?.((o) => o.id === id) ?? null;
/**
 * A `use` event: the player put in its rect (its centre's south edge) and Space pressed.
 * @param {string} id
 */
async function use(id) {
  const o = obj(id);
  if (!check(!!o, `use: no event ${id}`)) return null;
  // as a player comes to it: from the south, walking north into its rect, so the prompt is the one in
  // front (the interactable is picked by facing; a teleport onto the prompt — inside a chime's or a
  // mill's collider — leaves the facing to chance). One press only: a second would strike twice.
  const frames = async (n) => {
    const f0 = game().engine.time.frame;
    await until(() => game().engine.time.frame >= f0 + n, 30000);
  };
  game().teleport((o.minX + o.maxX) / 2, o.maxZ + 0.8);
  await frames(3);
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
  await until(() => game().state().player.z < o.maxZ - 0.5, 20000);
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
  await frames(3);
  await press();
  return until(() => game().story.info().running !== '', 8000);
}
/** Fire a level event (its trigger and condition aside). @param {string} id */
function fire(id) {
  return game().story.fire(id);
}
/** The enemy groups whose ids start with `prefix`: alive foes and their homes. @param {string} prefix */
function packs(prefix) {
  const sys = game().combat?.system;
  const out = {};
  for (const e of sys?.enemies ?? []) {
    if (!e.groupId?.startsWith(prefix) || e.isAdd) continue;
    out[e.groupId] ??= { kind: e.kind, alive: 0, absent: !!sys._absent?.has(e), level: e.level, home: [+e.home?.x?.toFixed?.(1), +e.home?.z?.toFixed?.(1)] };
    if (e.alive) out[e.groupId].alive++;
  }
  return out;
}
/** Kill every foe of the groups through the normal path. @param {string[]} ids */
async function kill(ids) {
  const sys = game().combat?.system;
  const foes = (sys?.enemies ?? []).filter((e) => ids.includes(e.groupId) && e.alive && !e.isAdd && !sys._absent?.has(e));
  for (const e of foes) game().combat.kill(e.uid);
  await sleep(700);
  return foes.length;
}
/** The player's level and XP. */
function xp() {
  const p = game().state().combat?.player;
  return p ? { level: p.level, xp: p.xp, xpNext: p.xpNext } : null;
}
/**
 * A level object there as the story stands: its `when` holds and its `unless` does not (both read
 * by the flag rule — a bare name is a flag —, which `holds` agrees with for a name or a condition).
 * @param {string} id
 */
function present(id) {
  const o = obj(id);
  if (!o) return null;
  const s = game().story;
  return (!o.when || s.holds(o.when)) && (!o.unless || !s.holds(o.unless));
}

/** @type {any} */ (window).RG = {
  sleep, gameSleep, until, check, fail, dialog, press, reader, answers, film, filmReport, filmWait, filmOver, stageTrack, stageReport, sheet, flag, calm, at, obj, use, fire, packs, kill, xp, present, game,
  /** EV's idle / skip / info / ready / arrived (the foundation's helpers). */
  idle: (...a) => EV().idle(...a), skip: (...a) => EV().skip(...a), info: (...a) => EV().info(...a), ready: (...a) => EV().ready(...a),
  arrived: (...a) => EV().arrived(...a), samePrograms: () => EV().samePrograms(), travelTo: (...a) => EV().travelTo(...a),
};

export {};
