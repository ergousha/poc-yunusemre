/**
 * story_staging.js — the staging around a cutscene (docs/specs/STORY_SCRIPT.md §9.2; the cutscene
 * revision after Vanquish the Evil Dragon's promo, 2026-10): what the screen shows besides the
 * scene. The helpers of
 *
 *   sandbox/story.chapter.json       a chapter begun in a cutscene: its banner once the player has
 *                                    the screen again — Vanquish's *Chapter Two* after the victory,
 *                                    its travel and the ascent (not over the escape); *Chapter
 *                                    Three* never (the festival ends the story under it)
 *   sandbox/story.banners.json       an area banner raised just before a `cutscene`: taken down for
 *                                    the scene and shown after it; one up for long enough is left
 *                                    (the cine level's regions, sandbox/story_cine.js)
 *   sandbox/story.barks.json         the villagers' own barks: none starts and none stays up under
 *                                    a title card or the end card (Vanquish: the opening's card, the
 *                                    festival's Bonfire card, the credits and the end card)
 *   sandbox/story.cine.cut.json      the depth of field in focus on the frame after a cut; a move
 *                                    still eases it (the cine level)
 *   sandbox/story.fallen-boss.json   `shot on <boss group>` after the boss fell: the camera on its
 *                                    body where the fight left it (not the group's home) while it
 *                                    is seen, the home once it has faded (Vanquish: the lair)
 *
 * Vanquish's checks run on its campaign (`VQ`, sandbox/vanquish_story.js, imported first); the cine
 * level's on sandbox/story_cine.js (`window.CINE`). The evals import it by a root path: run them
 * without `--base`. A failed check is a console error and a page error (the harness exits 1).
 */

/** @param {number} ms */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** @returns {any} `window.__game` (replaced after every campaign travel) */
const G = () => /** @type {any} */ (window).__game;

/** @type {string[]} */
const failed = [];
/**
 * A check: false → a console error and a page error.
 * @param {unknown} ok @param {string} msg @param {unknown} [got]
 */
function expect(ok, msg, got) {
  if (ok) return true;
  const text = `story.staging: ${msg}${got !== undefined ? ` — got ${JSON.stringify(got)}` : ''}`;
  failed.push(text);
  console.error(text);
  setTimeout(() => { throw new Error(text); });
  return false;
}

/** Wait (real time) until `fn()` holds (errors count as false). @param {() => unknown} fn @param {number} [ms] */
async function until(fn, ms = 20000) {
  const t0 = performance.now();
  while (performance.now() - t0 < ms) {
    try { if (fn()) return true; } catch { /* not yet */ }
    await sleep(50);
  }
  return false;
}

/** A title card (the story's) or the end card is up. */
function cardUp() {
  const g = G().game;
  return !!(g.story?._cine?.title?.active || g.ui.endCard?.active);
}

// =================================================================================================
// banners (chapter, area)
// =================================================================================================

/**
 * Every banner shown from now on (the Game's banner is kept through a campaign's travels):
 * `{ ms, title, run, queued, traveling, busy }` — what was going on when it came.
 * @type {{ ms: number, title: string, run: string, queued: number, traveling: boolean, busy: boolean }[]}
 */
const banners = [];
const t0 = performance.now();

/** Record the banners shown (once per page). */
export function watchBanners() {
  const g = G().game;
  const b = g.ui.banner;
  if (!b.__staging) {
    const show = b.show.bind(b);
    b.show = (/** @type {any[]} */ ...a) => {
      const gg = G().game;
      const s = gg.story?.info();
      banners.push({ ms: Math.round(performance.now() - t0), title: String(a[0]), run: s?.running ?? '', queued: s?.queued.length ?? 0, traveling: !!G().state().campaign?.traveling, busy: !!gg.busy });
      return show(...a);
    };
    b.__staging = true;
  }
  return { watching: true, chapter: G().state().campaign?.chapter };
}

/** The banners of chapter `title` shown so far. @param {string} title */
const chapterShows = (title) => banners.filter((b) => b.title === title);

/**
 * A chapter begun in the running cutscene (`flag` just set by it): in force at once, its banner
 * waiting — none of `title` shown, for `ms` more of the scene too.
 * @param {string} chapter the chapter's id @param {string} title its banner's title (English) @param {number} [ms]
 */
export async function chapterHeld(chapter, title, ms = 2500) {
  // (the runner tells the campaign of a story change on its next frame)
  await until(() => G().state().campaign.chapterBanner === chapter, 1000);
  const c0 = G().state().campaign;
  expect(c0.chapter === chapter, `the chapter "${chapter}" is in force at once`, c0.chapter);
  expect(c0.chapterBanner === chapter, `its banner waits (chapterBanner "${chapter}")`, c0.chapterBanner);
  await sleep(ms);
  const shown = chapterShows(title);
  expect(shown.length === 0, `no "${title}" banner over the cutscene that began it`, shown);
  return { chapter: c0.chapter, pending: G().state().campaign.chapterBanner, running: G().story.info().running, banners: banners.slice() };
}

/**
 * The scene and what follows it (a travel, the next level's arrival scene) over: the banner of
 * `title` comes once (≤ `ms`), with no run going on or queued, no travel, the player free; never
 * while a run went on.
 * @param {string} title @param {number} [ms]
 */
export async function chapterShown(title, ms = 8000) {
  const came = await until(() => chapterShows(title).length > 0, ms);
  const shown = chapterShows(title);
  expect(came && shown.length === 1, `the "${title}" banner after the scenes (once)`, { shown, banners });
  const b = shown[0];
  if (b) expect(!b.run && !b.queued && !b.traveling && !b.busy, `"${title}" shown in play: no run, no travel, the player free`, b);
  expect(G().state().campaign.chapterBanner === '', 'nothing waits any more', G().state().campaign.chapterBanner);
  return { banner: b, all: banners.slice() };
}

/**
 * The story ended (`ending`) in the run that a chapter began in, or after it: that chapter's banner
 * never shown, nothing waiting.
 * @param {string} title
 */
export function chapterDropped(title) {
  const shown = chapterShows(title);
  expect(shown.length === 0, `no "${title}" banner: the story ended under it`, shown);
  expect(G().state().campaign.chapterBanner === '', 'nothing waits (the ending dropped it)', G().state().campaign.chapterBanner);
  return { banners: banners.slice(), ending: G().story.info().ending };
}

/**
 * Skip the running cutscenes until the end card is up (the festival's `ending` waits on the card,
 * so the story is never idle there).
 * @param {number} [ms]
 */
export async function skipToEndCard(ms = 90000) {
  const ok = await until(() => {
    if (G().story.info().running) G().story.skip();
    return G().game.ui.endCard?.active;
  }, ms);
  expect(ok, 'the end card came up');
  await sleep(1500);
  return { endCard: !!G().game.ui.endCard?.active, ending: G().story.info().ending };
}

/** The banner now: visible, fading out (`is-out`), its text. */
function bannerNow() {
  const b = /** @type {any} */ (window).CINE.g.ui.banner;
  return { visible: !!b.visible, out: b.element.classList.contains('is-out'), text: b.element.textContent ?? '' };
}

/**
 * On the cine level with its regions: an area banner raised 0.5 s before a `cutscene` is taken
 * down at once (gone within 0.2 s: no fade-out over the first shot) and counted as not shown; the run over
 * (the player still in the region) it comes again. One up for 2 s when a cutscene starts — read
 * already — is left up.
 */
export async function checkRegionBannerCut() {
  const C = /** @type {any} */ (window).CINE;
  const g = C.g;
  g.teleport(20, 25);
  await sleep(600);
  // into the green: its banner
  g.teleport(20, 15);
  const up = await until(() => bannerNow().visible && /green/i.test(bannerNow().text), 2000);
  expect(up, 'the green\'s banner comes up', bannerNow());
  await sleep(500);
  void C.run(['cutscene', 'wait 2.5', 'set bc1', 'wait 0.3']);
  await until(() => g.story.run, 3000);
  await sleep(200);
  const atCut = bannerNow();
  expect(!atCut.visible && !atCut.out, 'a cutscene 0.5 s after it: the banner gone within 0.2 s (no fade-out over the first shot)', atCut);
  expect(!g._bannersShown.has('The Green'), '… counted as not shown', [...g._bannersShown]);
  await sleep(1300);
  const during = bannerNow();
  expect(!during.visible, '… gone during the scene', during);
  await C.until('bc1');
  await C.idle();
  const t1 = performance.now();
  const again = await until(() => bannerNow().visible && /green/i.test(bannerNow().text) && !bannerNow().out, 2500);
  const after = Math.round(performance.now() - t1);
  expect(again, 'the scene over, the player still in the green: its banner again', { now: bannerNow(), after });
  // up for 2 s (read): a cutscene leaves it
  await sleep(2000);
  void C.run(['cutscene', 'wait 0.6', 'set bc2']);
  await until(() => g.story.run, 3000);
  await sleep(200);
  const late = bannerNow();
  expect(late.visible && !late.out, 'a cutscene 2 s after the banner: left up (it was read)', late);
  await C.until('bc2');
  await C.idle();
  g.teleport(20, 25);
  await sleep(3500);
  return { atCut, during, after, late, failed };
}

// =================================================================================================
// barks under the cards
// =================================================================================================

/**
 * The villagers' barks heard (every `emotes.bark` on a villager's sprite: the siege table's lines —
 * the villagers' own — told from the story's `bark` lines by their text) with whether a card was
 * up; and every frame (rAF) whether a card was up while a villager's own bubble stood (not
 * popping out, in view).
 */
const barkLog = /** @type {{ ms: number, who: string, text: string, own: boolean, card: boolean }[]} */ ([]);
const under = { frames: 0, cardFrames: 0, bubbleFrames: 0, samples: /** @type {string[]} */ ([]) };
/** The siege table's lines in the page's language. @type {Set<string>} */
const siegeLines = new Set();

/** Start watching (once per page; again after a travel for the new level's villagers). */
export async function watchBarks() {
  const g = G().game;
  const emotes = g.ui.emotes;
  if (!emotes) return expect(false, 'no emotes (the story UI)');
  const { SIEGE_STRINGS } = await import('../src/game/siege/strings.js');
  const { getLang } = await import('../src/engine/i18n/I18n.js');
  const table = /** @type {Record<string, string>} */ (SIEGE_STRINGS[/** @type {'en'} */ (getLang())] ?? SIEGE_STRINGS.en);
  for (const v of Object.values(table)) siegeLines.add(v);
  const villager = (/** @type {any} */ sprite) => G().game.npcs.some((/** @type {any} */ n) => n.sprite === sprite);
  if (!emotes.__staging) {
    const bark = emotes.bark.bind(emotes);
    emotes.bark = (/** @type {any} */ sprite, /** @type {string} */ text, /** @type {any[]} */ ...rest) => {
      if (villager(sprite)) barkLog.push({ ms: Math.round(performance.now() - t0), who: String(sprite?.name ?? ''), text: String(text), own: siegeLines.has(String(text)), card: cardUp() });
      return bark(sprite, text, ...rest);
    };
    emotes.__staging = true;
    const frame = () => {
      const gg = G()?.game;
      const em = gg?.ui.emotes;
      if (em) {
        under.frames++;
        if (cardUp()) {
          under.cardFrames++;
          const sprites = new Set(gg.npcs.map((/** @type {any} */ n) => n.sprite));
          const up = em._active.filter((/** @type {any} */ s) => sprites.has(s.target) && s.speech?.cls === 'lu-bark' && !s.leaving && s.inView && siegeLines.has(s.speech.text));
          if (up.length) {
            under.bubbleFrames++;
            under.samples.push(`${Math.round(performance.now() - t0)}:${up.map((/** @type {any} */ s) => s.speech.text).join('|')}`);
            if (under.samples.length > 40) under.samples.shift();
          }
        }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  return { watching: true, villagers: g.npcs.length, lines: siegeLines.size };
}

/** Frames so far with a villager's own bubble standing under a card (and the samples). */
const bubbleFrames = () => under.bubbleFrames;

/**
 * Under the cards so far: no villager's own bark started while a card was up; no frame with one of
 * their bubbles standing under a card (a cry from just before the card pops out as it comes).
 * `minCardFrames`: the cards were seen at all.
 * @param {string} label @param {number} [minCardFrames]
 */
export function checkQuietUnderCards(label, minCardFrames = 60) {
  const own = barkLog.filter((b) => b.own);
  const underCard = own.filter((b) => b.card);
  expect(under.cardFrames >= minCardFrames, `${label}: a card was up (${under.cardFrames} frames)`, under.cardFrames);
  expect(underCard.length === 0, `${label}: no villager's own bark started under a card`, underCard);
  expect(bubbleFrames() === 0, `${label}: no villager's own bubble stood under a card`, under.samples);
  return { label, barks: own.length, underCard: underCard.length, cardFrames: under.cardFrames, bubbleFrames: bubbleFrames(), samples: under.samples.slice(0, 8) };
}

/**
 * The opening of a new journey (Vanquish): played to the end of its title card — the village
 * panicking round it — without skipping; then skipped.
 */
export async function openingThroughTitle() {
  const shown = await until(() => G().story.info().cine.title !== 'gone', 40000);
  expect(shown, 'the opening\'s title card came');
  const gone = await until(() => G().story.info().cine.title === 'gone', 15000);
  expect(gone, 'the opening\'s title card went');
  const r = checkQuietUnderCards('the opening\'s card', 120);
  return r;
}

// =================================================================================================
// the depth of field on a cut
// =================================================================================================

/**
 * On the cine level: the depth of field's focus distance on every frame drawn (after the render)
 * against the camera's (the rig's look-at distance) through two cuts and a move — on the frame
 * after each cut it is the new shot's at once; during the move it eases behind it.
 */
export async function checkFocusCut() {
  const C = /** @type {any} */ (window).CINE;
  const g = C.g;
  const dof = g.postfx.settings.dof;
  expect(dof.autoFocus, 'the depth of field focuses by itself (autoFocus)', dof.autoFocus);
  /** @type {{ dof: number, rig: number, own: boolean }[]} */
  const frames = [];
  const rec = () => frames.push({ dof: +dof.focusDistance.toFixed(3), rig: +g.rig.focusDistance.toFixed(3), own: !!g.story.ownsCamera });
  g.engine.events.on('afterRender', rec);
  void C.run([
    'cutscene', 'shot on well yaw 0 pitch 40 dist 50 fov 30', 'set fc1', 'wait 1.2',
    'shot on mira yaw 10 pitch 12 dist 8 fov 30 lift 0.6', 'set fc2', 'wait 1.2',
    'shot on well dist 22 1.5', 'set fc3', 'wait 0.4', 'set fc4',
  ]);
  await C.until('fc4', 15000);
  await C.idle();
  g.engine.events.off('afterRender', rec);
  // the cuts: a jump of the camera's focus distance from one frame to the next
  const cuts = [];
  for (let i = 1; i < frames.length; i++) {
    if (frames[i].own && Math.abs(frames[i].rig - frames[i - 1].rig) > 4) cuts.push({ i, before: frames[i - 1], at: frames[i] });
  }
  expect(cuts.length >= 2, 'two cuts seen (a jump of the camera\'s distance)', cuts.length);
  const soft = cuts.filter((c) => Math.abs(c.at.dof - c.at.rig) > 0.05);
  expect(soft.length === 0, 'the frame after each cut: the depth of field on the new shot (within 0.05 u)', soft);
  // the move after the second cut: it eases (behind the camera at some frame)
  const last = cuts[cuts.length - 1]?.i ?? 0;
  const move = frames.slice(last + 5, last + 5 + 90).filter((f) => f.own);
  const lag = Math.max(0, ...move.map((f) => Math.abs(f.dof - f.rig)));
  expect(lag > 0.05, 'a move: the depth of field eases after the camera (not snapped)', lag);
  return { frames: frames.length, cuts, lag: +lag.toFixed(3), failed };
}

// =================================================================================================
// the fallen boss
// =================================================================================================

/**
 * Vanquish's lair (`&story=lair`), its cutscene skipped: Vorthrax moved off its home (48, 14) and
 * killed with its death scene marked as run (the travel would take the level away); then `shot on
 * vorthrax` — the camera on the body where it fell (followed), not on the home; once the body has
 * faded, the home.
 */
export async function checkFallenBoss() {
  const VQ = /** @type {any} */ (window).VQ;
  const g = G();
  const sys = g.combat.system;
  const boss = sys.enemies.find((/** @type {any} */ e) => e.groupId === 'vorthrax');
  expect(boss && boss.alive, 'Vorthrax is there');
  g.game.story.state.markDone('wyrmspine.ev_slain');
  g.combat.place(boss.uid, 57, 20);
  await sleep(300);
  const at = { x: +boss.position.x.toFixed(2), z: +boss.position.z.toFixed(2) };
  expect(Math.hypot(at.x - 48, at.z - 14) > 6, 'the boss off its home', at);
  g.combat.kill(boss.uid);
  await until(() => !boss.alive, 3000);
  await sleep(200);
  const story = G().story;
  void story.run(['cutscene', 'shot on vorthrax yaw 0 pitch 18 dist 20 fov 34 lift 2', 'set fb1', 'wait 2', 'set fb2', 'wait 0.2']);
  await until(() => story.get('fb1'), 8000);
  await sleep(100);
  const look = () => {
    const t = G().game.rig.target;
    const p = t?.position ?? t;
    return { x: +(p?.x ?? NaN).toFixed(2), z: +(p?.z ?? NaN).toFixed(2) };
  };
  const body = { x: +boss.position.x.toFixed(2), z: +boss.position.z.toFixed(2) };
  const l1 = look();
  const follows = story.info().cine.follows;
  expect(follows === boss.uid, 'shot on vorthrax after the kill: the camera follows the fallen boss', follows);
  expect(Math.hypot(l1.x - body.x, l1.z - body.z) < 1.5 && Math.hypot(l1.x - 48, l1.z - 14) > 5, '… its look on the body, not on the group\'s home', { look: l1, body });
  await until(() => story.get('fb2'), 6000);
  const l2 = look();
  expect(Math.hypot(l2.x - body.x, l2.z - body.z) < 1.5, '… still on it 2 s later', { look: l2, body });
  await VQ.idle();
  // the body faded out: the home
  const faded = await until(() => !boss.sprite.visible || boss.sprite.opacity <= 0, 20000);
  expect(faded, 'the body faded out');
  void story.run(['cutscene', 'shot on vorthrax yaw 0 pitch 18 dist 20', 'set fb3', 'wait 0.3']);
  await until(() => story.get('fb3'), 8000);
  await sleep(100);
  const l3 = look();
  expect(story.info().cine.follows === '' && Math.hypot(l3.x - 48, l3.z - 14) < 1.5, 'the body gone: the group\'s home', { look: l3, follows: story.info().cine.follows });
  await VQ.idle();
  return { at, body, l1, l2, l3, failed };
}

/** @type {any} */ (window).STAGING = { failed, banners, barkLog, under };
