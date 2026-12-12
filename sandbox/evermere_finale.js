/**
 * The Bells of Evermere — the finale's checks (Rimeholt and the Bell Court; author-finale,
 * docs/contracts/EVERMERE_CAMPAIGN.md): the helpers of
 *
 *   sandbox/evermere.rimeholt.json  &story=rest: the arrival filmed at real speed and measured at
 *                                   reading pace (the gate and its fires in the opening shot —
 *                                   `rh_r1.png` for its luminance —, its music from the fade-in,
 *                                   Corin never drawn from behind); the preset's level (10); every
 *                                   pack reachable; the lens streaks at the causeway and the gate
 *                                   (≤ ¼ of the look's default threshold's); the toll's braziers
 *                                   (dark at load, relit by their `use` events beside play, warmth
 *                                   in `world.warmth`); the barracks scene, the Long Stair's swarm,
 *                                   the last waystone's scene (not while the player is away from
 *                                   the stone), each measured; the great doors → the Bell Court;
 *                                   programs at load = after play
 *   sandbox/evermere.finale.json    &story=court: the King's intro (filmed, measured, the card
 *                                   beside him, his feet above the dialog while he hums, no fire
 *                                   on a face, the music on after it); the preset's level; the
 *                                   braziers put out and relit by flag; the fight's theme; the third
 *                                   phase's scene (the Hush Bell in frame as it cracks, no fire on
 *                                   Tin's helm); the kill → the crown and the great thaw (its
 *                                   moments shot; measured: the crown and Tin's fall clear of the
 *                                   party, the two in the Bell of Rest's shot, Osmund on his marks,
 *                                   no fire on a face, the written silence until the song, the
 *                                   dawn, the card after the thaw) → white → Evermere in spring →
 *                                   the court kept at dawn → Rimeholt in spring (morning, no foe)
 *
 *   npm run check -- --page=game.html "--query=campaign=bells-of-evermere&autostart=1&new=1&story=rest" --wait=0 --fps=0 --strict --width=1280 --height=720 --script=sandbox/evermere.rimeholt.json --out=<name>
 *   npm run check -- --page=game.html "--query=campaign=bells-of-evermere&autostart=1&new=1&story=court" --wait=0 --fps=0 --strict --width=1280 --height=720 --script=sandbox/evermere.finale.json --out=<name>
 *
 * `window.FIN` (installed by `import('/sandbox/evermere_finale.js')`, which installs `window.EV`
 * first — sandbox/evermere_story.js): `dialog()`; `press()`; `next(name)` (press on to the next
 * line a speaker says, for filming each speaker); `scene(eventId?, o)` (a cutscene played at
 * reading pace — Space pressed 0.06 s a character + 0.6 s a line after each line is shown — while
 * the camera, the title cards and the music are sampled every frame: its length, the direction
 * before its first line, each line's speaker and whether the camera moved under it, the cards and
 * their subject's place on the screen, samples of the speakers and of named things at moments of
 * the trace); `faults(m, rules)`, `crowded(mark, …)`, `framed(sample)` (the staging rules over a
 * measure); `measures` (the last measures, by name); `thing` / `whereIs` / `onScreen` / `sample`
 * (a named thing, its screen box, head, feet, facing row, nearest fire); `atTrace(match)` (a
 * moment of a scene, for a screenshot); `streakRatio()`; `screenX(group)` (an enemy group's live
 * foe projected on the screen); `warmth()` (the world's warmth zones); `brazier(prefix, n)` (a
 * pair's two objects present now); `enterArena()`; `kill(group)`.
 * A failed check is a console error and a page error (the harness exits 1).
 */
import './evermere_story.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** @returns {any} */
const EV = () => /** @type {any} */ (window).EV;
/** @returns {any} `window.__game` (replaced after every campaign travel) */
const game = () => /** @type {any} */ (window).__game;
const fail = (msg) => EV().fail(`finale: ${msg}`);
/** @param {boolean} ok @param {string} msg */
const check = (ok, msg) => { if (!ok) fail(msg); return ok; };

/** The dialog window now: `{ speaker, typing, line }`, or null. */
function dialog() {
  const d = game().game.ui.dialog;
  return d.isOpen ? { speaker: d._currentSpeaker, typing: d.isTyping, line: d._lines?.[d._index] ?? null } : null;
}

/** One press of Space (the dialog's confirm). */
async function press() {
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' }));
  await sleep(70);
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ' }));
}

const seenLines = new WeakSet();
/**
 * Press on through the running cutscene to the next line `name` speaks (not returned at before),
 * then let the shot before it settle — for filming each speaker.
 * @param {string} name the speaker's name plate
 * @param {number} [ms]
 */
async function next(name, ms = 90000) {
  const t0 = performance.now();
  while (performance.now() - t0 < ms) {
    const d = dialog();
    if (d?.line && !seenLines.has(d.line) && d.speaker === name) {
      seenLines.add(d.line);
      await sleep(900);
      return name;
    }
    const s = game().story.info();
    if (!s.running && !s.queued.length) return fail(`next: the run ended before a line of ${name}`);
    if (d?.line) {
      if (!d.typing) await sleep(150);
      await press();
    }
    await sleep(150);
  }
  return fail(`next: no line of ${name} within ${ms} ms`);
}

/** A title card fading in or held. */
const cardUp = () => !!document.querySelector('.lu-titlecard.is-in, .lu-titlecard.is-held');

/**
 * A world point on the screen: `[x, y]` in 0–1 (y down), or null behind the camera.
 * @param {{ x: number, y: number, z: number }} p
 */
function project(p) {
  const g = game();
  const cam = g.engine.camera;
  const v = cam.position.clone().set(p.x, p.y, p.z);
  v.project(cam);
  if (v.z > 1) return null;
  return [+(0.5 + v.x / 2).toFixed(3), +(0.5 - v.y / 2).toFixed(3)];
}

/** An enemy group's live (or fallen, still seen) foe on the screen, its body's middle. @param {string} group */
function screenX(group) {
  const e = (game().combat?.system?.enemies ?? []).find((x) => x.groupId === group && x.sprite?.visible);
  if (!e) return null;
  const p = e.sprite.position ?? e.position;
  return project({ x: p.x, y: p.y + 1.2, z: p.z });
}

/**
 * What a name stands for now: `player` or the player's name, an enemy group (its live or fallen foe
 * still seen), a bell (`world.bells`), a party member or villager (the story's own lookup), a level
 * object by id — `{ p, sprite }` (`p` the world point at its feet; a bell's mouth), or null.
 * @param {string} name
 * @returns {{ p: { x: number, y: number, z: number }, sprite: any }|null}
 */
function thing(name) {
  const g = game();
  if (name === 'player' || name === g.game.playerName) return { p: g.player.position, sprite: g.player.sprite };
  const e = (g.combat?.system?.enemies ?? []).find((x) => x.groupId === name && x.sprite?.visible);
  if (e) return { p: e.sprite.position ?? e.position, sprite: e.sprite };
  const bell = g.world?.bells?.get?.(name);
  if (bell) return { p: { x: bell.mouth[0], y: bell.mouth[1], z: bell.mouth[2] }, sprite: null };
  const a = g.game.story?._actor?.(name);
  if (a?.position) return { p: a.position, sprite: a.sprite ?? null };
  const o = g.level.objects.find((x) => x.id === name && Number.isFinite(x.x));
  if (o) return { p: { x: o.x, y: g.tileMap.getHeight(o.x, o.z), z: o.z }, sprite: null };
  return null;
}

/** Where a named thing stands now (`thing`), or null. @param {string} name */
const whereIs = (name) => thing(name)?.p ?? null;

/** A speaker's name plate → the thing to look up (`The Hushed King` is the boss group). @param {string} plate */
const speakerThing = (plate) => (plate === 'The Hushed King' ? 'hushedking' : plate);

/**
 * A named thing on the screen now: its body's box `[x0, y0, x1, y1]` (the frame's middle half
 * across, feet to 0.9 of its height — the figure, not the frame's empty margin), its head (0.82 of
 * its height), its feet, its facing row as drawn (`dir`: 'up' is its back), its world `pos` — or
 * null (unknown, or behind the camera). A thing without a sprite is 1.8 u tall, 1.2 u wide.
 * @param {string} name
 */
function onScreen(name) {
  const t = thing(name);
  if (!t) return null;
  const { p, sprite } = t;
  const h = sprite?._size ? sprite._size.y * (sprite.scale?.y ?? 1) : 1.8;
  const w = sprite?._size ? sprite._size.x * (sprite.scale?.x ?? 1) : 1.2;
  const cam = game().engine.camera;
  const right = cam.position.clone().setFromMatrixColumn(cam.matrixWorld, 0).normalize();
  const feet = project(p);
  const head = project({ x: p.x, y: p.y + h * 0.82, z: p.z });
  const top = project({ x: p.x, y: p.y + h * 0.9, z: p.z });
  const side = project({ x: p.x + right.x * w * 0.25, y: p.y, z: p.z + right.z * w * 0.25 });
  if (!feet || !head || !top || !side) return null;
  const hw = Math.abs(side[0] - feet[0]);
  const r3 = (v) => +v.toFixed(3);
  return {
    pos: [r3(p.x), r3(p.z)], feet, head, dir: sprite?.direction ?? null,
    box: [r3(feet[0] - hw), r3(top[1]), r3(feet[0] + hw), r3(feet[1])],
  };
}

/**
 * How much of the smaller of two screen boxes the other covers (0–1), counting only what lies on
 * the frame. @param {number[]} a [x0, y0, x1, y1] @param {number[]} b
 */
function overlap(a, b) {
  const clip = (r) => [Math.max(0, r[0]), Math.max(0, r[1]), Math.min(1, r[2]), Math.min(1, r[3])];
  const A = clip(a);
  const B = clip(b);
  const area = (r) => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]);
  const i = area([Math.max(A[0], B[0]), Math.max(A[1], B[1]), Math.min(A[2], B[2]), Math.min(A[3], B[3])]);
  const m = Math.min(area(A), area(B));
  return m > 0 ? +(i / m).toFixed(3) : 0;
}

/** Every fire burning now (a present brazier, warm or cold): its flame's world point. */
function fires() {
  const g = game();
  const out = [];
  for (const o of g.level.objects) {
    if (o.type !== 'monument' || o.opts?.kind !== 'brazier' || o.opts?.fire === 'out' || !g.game.story.present(o)) continue;
    out.push({ id: o.id, x: o.x, y: g.tileMap.getHeight(o.x, o.z) + 1.1, z: o.z });
  }
  return out;
}

/**
 * The nearest burning fire to a screen point, in screen widths (fires behind the camera or off the
 * frame ignored), or null with none in frame.
 * @param {number[]} p [x, y] in 0–1
 */
function nearestFire(p) {
  const aspect = window.innerHeight / window.innerWidth;
  let best = null;
  for (const f of fires()) {
    const q = project(f);
    if (!q || q[0] < 0 || q[0] > 1 || q[1] < 0 || q[1] > 1) continue;
    const d = Math.hypot(q[0] - p[0], (q[1] - p[1]) * aspect);
    if (best === null || d < best.d) best = { id: f.id, d: +d.toFixed(3) };
  }
  return best;
}

/** IEEE half float → number. @param {number} v */
const f16 = (v) => {
  const s = v & 0x8000 ? -1 : 1;
  const e = (v >> 10) & 0x1f;
  const m = v & 0x3ff;
  return e === 0 ? s * 2 ** -14 * (m / 1024) : e === 31 ? (m ? NaN : s * Infinity) : s * 2 ** (e - 15) * (1 + m / 1024);
};

/**
 * The hot texels of the last frame (the scene target: linear HDR, before the lens — a lamp, a
 * flame, the source of a bokeh orb or a streak) within `r` screen widths of a screen point: how
 * many have a channel above `min`. Null for a point off the frame.
 * @param {number[]} p [x, y] in 0–1 @param {number} [r] @param {number} [min]
 */
function hotNear(p, r = 0.1, min = 4) {
  if (!p || p[0] < 0 || p[0] > 1 || p[1] < 0 || p[1] > 1) return null;
  const g = game();
  const rt = g.postfx.sceneTarget;
  const W = rt.width;
  const H = rt.height;
  const rx = r * W;
  const x0 = Math.max(0, Math.floor(p[0] * W - rx));
  const x1 = Math.min(W, Math.ceil(p[0] * W + rx));
  // (GL rows run up the screen)
  const cy = (1 - p[1]) * H;
  const y0 = Math.max(0, Math.floor(cy - rx));
  const y1 = Math.min(H, Math.ceil(cy + rx));
  const w = x1 - x0;
  const h = y1 - y0;
  if (w <= 0 || h <= 0) return 0;
  const half = rt.texture.type !== 1015; // (THREE.FloatType)
  const px = half ? new Uint16Array(w * h * 4) : new Float32Array(w * h * 4);
  g.engine.renderer.readRenderTargetPixels(rt, x0, y0, w, h, px);
  let n = 0;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      if (Math.hypot(x0 + i - p[0] * W, y0 + j - cy) > rx) continue;
      const k = (j * w + i) * 4;
      const v = half ? Math.max(f16(px[k]), f16(px[k + 1]), f16(px[k + 2])) : Math.max(px[k], px[k + 1], px[k + 2]);
      if (v > min) n++;
    }
  }
  return n;
}

/**
 * A named thing's sample: `onScreen`, the nearest burning fire to its head, and the hot texels
 * round its head (`hotNear`). @param {string} name
 */
function sample(name) {
  const s = onScreen(name);
  return s ? { ...s, fire: nearestFire(s.head), hot: hotNear(s.head) } : null;
}

/**
 * Wait until the dialog shows a line containing `text` (one shown after this call), then `delay`
 * ms more — a screenshot at a line of a scene. Resolves to the text ('' on time-out).
 * @param {string} text @param {number} [ms] @param {number} [delay]
 */
async function atLine(text, ms = 120000, delay = 300) {
  const end = performance.now() + ms;
  while (performance.now() < end) {
    try {
      const d = dialog();
      if (d?.line && String(d.line.text ?? '').includes(text)) { await sleep(delay); return text; }
    } catch { /* between levels */ }
    await sleep(30);
  }
  return '';
}

/**
 * A reader of the story trace's new entries since its last call (the trace keeps its last 60: the
 * overlap of the two windows is found, so a frame that runs many lines loses none).
 * @returns {() => string[]}
 */
function traceReader() {
  let prev = game().story.trace();
  return () => {
    const cur = game().story.trace();
    let o = Math.min(prev.length, cur.length);
    for (; o > 0; o--) {
      let same = true;
      for (let k = 0; k < o && same; k++) same = prev[prev.length - o + k] === cur[k];
      if (same) break;
    }
    prev = cur;
    return cur.slice(o);
  };
}

/**
 * Wait until the story's trace runs an entry containing `match` (one run after this call), then
 * `delay` ms more — a screenshot at a moment of a scene. Resolves to the entry ('' on time-out).
 * @param {string} match @param {number} [ms] @param {number} [delay]
 */
async function atTrace(match, ms = 120000, delay = 300) {
  let read = null;
  const end = performance.now() + ms;
  while (performance.now() < end) {
    let hit = '';
    try {
      read ??= traceReader();
      hit = read().find((t) => t.includes(match)) ?? '';
    } catch { read = null; /* between levels */ }
    if (hit) { await sleep(delay); return hit; }
    await sleep(30);
  }
  return '';
}

/** The last measures, by name. */
const measures = /** @type {Record<string, any>} */ ({});

/**
 * Play a cutscene at reading pace and measure it. With `eventId` the level event is fired first
 * (`story.fire`); without, the run going on now (or the next one to start within 15 s) is taken.
 * Space is pressed (0.06 s a character + 0.6 s) after each line shows. Returns (and keeps under
 * `name`) the run's length in seconds, the direction before its first line, the lines (speaker,
 * its first characters, characters, start, whether the camera moved while it showed), the title
 * cards (when, how long, where `subject` — an enemy group — stood on the screen meanwhile), the
 * music heard and when it first played (`musicAt`: the story clock of the first frame with a track
 * not stopped, null without). Each line also samples its speaker (`sample`: box, head, feet,
 * facing row, the nearest fire to its head and the hot texels round it) 3 frames after it shows
 * (`s`) and as it is answered (`e`), and the music then (`track`, `stopped`). `marks`: a sample of
 * the named things (`what`) taken 3 frames after the story's trace first runs an entry containing
 * `match` from this call on (the trace holds no dialog lines outside tests), after the dialog
 * first shows a line containing `line`, or after `when()` first holds —
 * `out.marks[name ?? match ?? line]`: thing → sample, and the camera.
 * @param {string|null} eventId
 * @param {{ name?: string, subject?: string, until?: () => boolean, ms?: number,
 *   marks?: { match?: string, line?: string, when?: () => boolean, name?: string, what: string[] }[] }} [o]
 *   until: stop measuring when it holds (a run that travels: the arrival elsewhere)
 */
async function scene(eventId, { name = eventId ?? 'scene', subject = '', until = null, ms = 240000, marks = [] } = {}) {
  // (the player reads the windows: no test answering — EV.ring leaves it on)
  game().story.auto(false);
  // (the trace is read from this call on: a run fired below runs its first lines in its first frame)
  let read = marks.some((m) => m.match) ? traceReader() : null;
  if (eventId) {
    check(await EV().idle(), `scene(${eventId}): the story is not idle (${JSON.stringify(EV().brief())})`);
    check(game().story.fire(eventId) !== false, `scene: no event ${eventId}`);
  }
  const began = await EV().until(() => !!game().story.info().running, 15000);
  if (!check(began, `scene(${name}): no run started`)) return null;
  const run = game().story.info().running;
  // the story's own clock (StoryRunner.update: real time, each frame clamped to the engine's
  // MAX_DELTA 1/20 s): a busy GPU slows the frames, not the measure
  let clock = 0;
  let frame = -1;
  const at = () => +clock.toFixed(2);
  /** @type {any[]} */
  const lines = [];
  /** @type {any[]} */
  const cards = [];
  /** @type {Set<string>} */
  const music = new Set();
  /** @type {number|null} */
  let musicAt = null;
  let cam = null;
  let line = null;
  let card = null;
  let alive = true;
  /** @type {Record<string, Record<string, any>>} */
  const marked = {};
  /** @type {Map<any, number>} a mark → the frame it is sampled on */
  const due = new Map();
  /** A sample of the speaker and the music now. @param {string} speaker */
  const lineSample = (speaker) => {
    const g = game();
    return { ...(sample(speakerThing(speaker)) ?? {}), track: g.audio?.musicTrack ?? null, stopped: !!g.audio?.musicStopped };
  };
  // the samples, every frame
  const tick = () => {
    if (!alive) return;
    try {
      const g = game();
      const time = g.engine.time;
      if (time.frame !== frame) {
        if (frame >= 0) clock += Math.min(time.realDelta, 1 / 20);
        frame = time.frame;
      }
      const c = g.state().camera;
      const key = [c.yaw, c.pitch, c.distance, ...c.focus].map((v) => +(+v).toFixed(3)).join(',');
      if (line) { if (cam !== null && key !== cam) line.moved = true; }
      cam = key;
      const tr = g.audio?.musicTrack;
      if (tr) music.add(String(tr));
      if (tr && !g.audio.musicStopped && musicAt === null) musicAt = at();
      // (a line's speaker sampled 3 frames after it shows: the cut before it has rendered)
      if (line && !line.s && frame >= line.due) line.s = lineSample(line.speaker);
      if (marks.length) {
        let fresh = [];
        try { read ??= traceReader(); fresh = read(); } catch { read = null; }
        for (const m of marks) {
          const id = m.name ?? m.match ?? m.line;
          if (marked[id] || due.has(m) || m.line) continue;
          if ((m.match && fresh.some((t) => t.includes(m.match))) || (m.when && m.when())) due.set(m, frame + 3);
        }
        for (const [m, f] of due) {
          if (frame < f) continue;
          due.delete(m);
          marked[m.name ?? m.match ?? m.line] = { at: at(), camera: c, ...Object.fromEntries(m.what.map((w) => [w, sample(w)])) };
        }
      }
      const up = cardUp();
      if (up && !card) { card = { at: at(), text: document.querySelector('.lu-titlecard')?.textContent?.trim() ?? '', subject: [] }; cards.push(card); }
      if (card && up) {
        // (its title's glyphs arrive after the card: keep the longest text it showed)
        const text = document.querySelector('.lu-titlecard')?.textContent?.trim() ?? '';
        if (text.length > card.text.length) card.text = text;
        if (subject) { const s = screenX(subject); if (s) card.subject.push(s); }
      }
      if (!up && card) { card.seconds = +(at() - card.at).toFixed(2); card = null; }
    } catch { /* between levels */ }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  const end = performance.now() + ms;
  while (performance.now() < end) {
    if (until?.()) break;
    let s;
    try { s = game().story.info(); } catch { await sleep(100); continue; }
    if (!until && !s.running && !s.queued.length) break;
    const d = dialog();
    if (d?.line && (!line || line.obj !== d.line)) {
      const text = String(d.line.text ?? '');
      line = { obj: d.line, speaker: d.speaker ?? '', text: text.slice(0, 48), chars: text.length, at: at(), moved: false };
      line.due = frame + 3;
      lines.push(line);
      for (const m of marks) if (m.line && text.includes(m.line) && !marked[m.name ?? m.line] && !due.has(m)) due.set(m, frame + 3);
    }
    if (d?.line && line && !d.typing && at() - line.at >= 0.06 * line.chars + 0.6) {
      line.read = +(at() - line.at).toFixed(2);
      try {
        line.s ??= lineSample(line.speaker);
        line.e = lineSample(line.speaker);
      } catch { /* between levels */ }
      await press();
      await sleep(120);
      continue;
    }
    if (!d) line = null;
    await sleep(50);
  }
  alive = false;
  const out = {
    name, run, seconds: at(),
    firstLine: lines.length ? lines[0].at : null,
    lines: lines.map(({ speaker, text, chars, at: t, read: r, moved, s, e }) => ({ speaker, text, chars, at: t, read: r, moved, s, e })),
    marks: marked,
    parked: lines.filter((l) => !l.moved).map((l) => `${l.speaker}@${l.at}`),
    cards: cards.map((c) => ({ text: c.text, at: c.at, seconds: c.seconds, subjectX: c.subject.length ? [Math.min(...c.subject.map((p) => p[0])), Math.max(...c.subject.map((p) => p[0]))] : null })),
    music: [...music],
    musicAt,
    errors: (() => { try { return game().story.info().errors; } catch { return null; } })(),
  };
  measures[name] = out;
  return JSON.stringify(out);
}

/**
 * Faults of a scene's measure (`scene`'s result) against the staging rules, for `check`:
 * `fire` (a speaker's head nearer than that to a burning fire, in screen widths, as the line shows
 * or ends), `feetAbove` (the speakers whose feet must stand above that screen height — the dialog's
 * top — as the line shows and ends: `{ who, y }`), `front` (speakers never drawn from behind), `hot`
 * (a speaker's head with more hot texels round it than that — a lamp or a flame beside the face).
 * @param {any} m @param {{ fire?: number, feetAbove?: { who: string, y: number, lines?: number }, front?: string[], hot?: number }} rules
 * @returns {string[]}
 */
function faults(m, { fire = 0, feetAbove = null, front = [], hot = -1 }) {
  const out = [];
  for (const l of m.lines) {
    for (const k of ['s', 'e']) {
      const x = l[k];
      if (!x) continue;
      if (fire && x.fire && x.head && x.head[0] >= 0 && x.head[0] <= 1 && x.fire.d < fire) out.push(`${l.speaker} "${l.text}" (${k}): ${x.fire.id} ${x.fire.d} from the face`);
      if (hot >= 0 && x.hot > hot) out.push(`${l.speaker} "${l.text}" (${k}): ${x.hot} hot texels round the face`);
      if (front.includes(l.speaker) && x.dir === 'up') out.push(`${l.speaker} "${l.text}" (${k}): drawn from behind`);
    }
  }
  if (feetAbove) {
    const ls = m.lines.filter((l) => l.speaker === feetAbove.who).slice(0, feetAbove.lines ?? Infinity);
    for (const l of ls) for (const k of ['s', 'e']) if (!l[k]?.feet || l[k].feet[1] >= feetAbove.y) out.push(`${l.speaker} "${l.text}" (${k}): feet at ${JSON.stringify(l[k]?.feet)}`);
  }
  return out;
}

/**
 * The pairs of a mark's samples whose boxes cover each other more than `max` (of the smaller box).
 * @param {Record<string, any>} mark @param {string[]} subjects @param {string[]} others @param {number} [max]
 */
function crowded(mark, subjects, others, max = 0.05) {
  const out = [];
  for (const a of subjects) {
    for (const b of others) {
      if (a === b || !mark?.[a]?.box || !mark?.[b]?.box) continue;
      const o = overlap(mark[a].box, mark[b].box);
      if (o > max) out.push(`${b} over ${a}: ${o}`);
    }
  }
  return out;
}

/**
 * A sample's points inside the picture (between the letterbox bars: y 0.11–0.89; by default its
 * head and its feet — a bell's feet are its mouth). @param {any} s @param {string[]} [parts]
 */
const framed = (s, parts = ['head', 'feet']) => !!s && parts.every((k) => { const p = s[k]; return !!p && p[0] >= 0.03 && p[0] <= 0.97 && p[1] >= 0.11 && p[1] <= 0.89; });

/**
 * What the cinematic streak pass took in its last frame (its first target, ¼ res: the bright pass
 * above the threshold, before the blurs and the strength): `{ n }` the texels with any, `sum` their
 * energy (r + g + b) — or null off the look.
 */
function streakTexels() {
  const g = game();
  const c = g.postfx._cine;
  if (!c) return null;
  const st = c.targets[0];
  const px = new Uint16Array(st.width * st.height * 4);
  g.engine.renderer.readRenderTargetPixels(st, 0, 0, st.width, st.height, px);
  let n = 0;
  let sum = 0;
  for (let i = 0; i < px.length; i += 4) {
    if (!(px[i] || px[i + 1] || px[i + 2])) continue;
    n++;
    sum += f16(px[i]) + f16(px[i + 1]) + f16(px[i + 2]);
  }
  return { n, sum: Math.round(sum) };
}

/**
 * The streaks of the view now under the level's settings against `base` (the threshold set back
 * after): the energy the pass takes times the strength it is drawn at — `{ threshold, streaks,
 * level, base, ratio }`. The default base is the look's own threshold (1.0) at strength 0.6.
 * @param {{ threshold: number, streaks: number }} [base]
 */
async function streakRatio(base = { threshold: 1, streaks: 0.6 }) {
  const c = game().postfx.settings.cinematic;
  const threshold = c.streakThreshold;
  const streaks = c.streaks;
  await sleep(700);
  const level = streakTexels();
  c.streakThreshold = base.threshold;
  await sleep(700);
  const was = streakTexels();
  c.streakThreshold = threshold;
  await sleep(300);
  const a = level ? level.sum * streaks : 0;
  const b = was ? was.sum * base.streaks : 0;
  return { threshold, streaks, level, base: { ...base, ...was }, ratio: b ? +(a / b).toFixed(3) : null };
}

/** The world's warmth zones now (lit braziers; the Toll bell's when the hero adds it). */
function warmth() {
  return (game().world?.warmth ?? []).map((w) => ({ at: w.at.map((v) => +v.toFixed(1)), r: w.r }));
}

/**
 * A brazier pair's objects present as the story stands: `{ lit, dark }`.
 * @param {string} prefix `rh_brazier` | `bc_brazier` @param {number} n
 */
function brazier(prefix, n) {
  const g = game();
  const obj = (id) => g.level.objects.find((o) => o.id === id);
  const present = (o) => !!o && g.game.story.present(o);
  if (prefix === 'rh_brazier') return { lit: present(obj(`rh_brazier_${n}_lit`)), dark: present(obj(`rh_brazier_${n}`)) };
  return { lit: present(obj(`bc_brazier_${n}`)), dark: present(obj(`bc_brazier_${n}_out`)) };
}

/** The player walked (teleported) into the court: the King's fight starts. */
async function enterArena() {
  const g = game();
  g.teleport(28, 34);
  await EV().until(() => g.state().combat?.boss?.fight || g.combat.boss.info()?.state !== 'dormant', 8000);
  await sleep(600);
  return JSON.stringify({ boss: g.combat.boss.info(), combat: g.state().combat?.boss ?? null });
}

/** Kill an enemy group's foes through the normal path. @param {string} group */
async function kill(group) {
  const foes = EV().foesOf([group]);
  for (const e of foes) game().combat.kill(e.uid);
  await sleep(300);
  return foes.length;
}

/** @type {any} */ (window).FIN = { sleep, dialog, press, next, scene, atLine, hotNear, faults, crowded, framed, overlap, streakTexels, streakRatio, measures, screenX, project, thing, whereIs, onScreen, sample, fires, nearestFire, atTrace, warmth, brazier, enterArena, kill, check, fail, cardUp };

export {};
