/**
 * fix_director.js — the checks of the director's fix round (Vanquish the Evil Dragon's reviews):
 * on the cine level of sandbox/story_cine.js with its two banner regions — the title card above
 * the fader, the set-piece UI made on first use, no x-ray silhouette under a story's camera, region
 * banners held through a run, the lock-on let go at a cutscene, `shot on <enemy group>` following
 * its foes, a skip dropping the effects to come, the end card over the running scene and back to
 * the title; on the campaign Vanquish the Evil Dragon — a white fade kept white through a travel,
 * the controls legend folded on a campaign that opens with a cutscene.
 *
 * Used by sandbox/fix_director.green.json, fix_director.travel.json and fix_director.legend.json.
 * The evals import it by a root path: run them without `--base`.
 */
import { setup as cineSetup, playCineLevel, sleep } from './story_cine.js';

export { sleep };

/** The cine level with its regions (`?level=local:story-cine-regions`). */
export function playFixLevel() {
  return playCineLevel({ regions: true });
}

/** story_cine's helpers (window.CINE) on the loaded level. */
export async function setup() {
  const C = await cineSetup();
  /** @type {any} */ (window).FIX = C;
  return C;
}

/** @returns {any} */
const fixOf = () => /** @type {any} */ (window).FIX;

/** The UI root. @returns {HTMLElement} */
const root = () => fixOf().g.ui.root;

/**
 * The set-piece UI is made on its first use: after the load no title card and no flash in the UI
 * root; the first `flash` makes it and shows (the classes were fetched at the level's attach).
 */
export async function checkLazyDom() {
  const C = fixOf();
  const before = { titles: root().querySelectorAll('.lu-titlecard').length, flashes: root().querySelectorAll('.lu-flash').length };
  C.expect(before.titles === 0 && before.flashes === 0, 'no title card or flash in the DOM before the first use', before);
  void C.run(['flash gold 0.6', 'set f1']);
  await C.until('f1');
  await sleep(50);
  const el = root().querySelector('.lu-flash');
  const on = el?.classList.contains('is-on') ?? false;
  const after = { flashes: root().querySelectorAll('.lu-flash').length, titles: root().querySelectorAll('.lu-titlecard').length, on, color: C.cine().flash };
  C.expect(after.flashes === 1 && on && after.color === 'gold', 'the first flash makes the flash and shows it', after);
  await C.idle();
  return { before, after };
}

/**
 * A title after `fade out` (the victory's "Golden Hour"): the run is started and left in the title's
 * hold for the screenshot. → the layering.
 */
export async function startTitleOverFader() {
  const C = fixOf();
  void C.run(['cutscene', 'fade out 0.4', 'title Golden Hour | The road to the Ashen Throne', 'fade in 0.6', 'set t1']);
  const t0 = performance.now();
  while (C.cine().title !== 'hold' && performance.now() - t0 < 8000) await sleep(30);
  const card = /** @type {HTMLElement} */ (root().querySelector('.lu-titlecard'));
  const fader = /** @type {HTMLElement} */ (root().querySelector('.lu-fader'));
  const z = { card: getComputedStyle(card).zIndex, fader: getComputedStyle(fader).zIndex, after: !!(fader.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING) };
  const fade = +getComputedStyle(fader).opacity;
  C.expect(C.cine().title === 'hold', 'the title card is held', C.cine().title);
  C.expect(fade > 0.99, 'the screen is black under it', fade);
  C.expect(+z.card >= +z.fader && z.after, 'the title card above the fader (its z, after it in the DOM)', z);
  return { z, fade, phase: C.cine().title };
}

/** The title run's end. */
export async function endTitleOverFader() {
  const C = fixOf();
  const ms = await C.until('t1', 12000);
  C.expect(ms >= 0, 'the title run ends', ms);
  await C.idle();
  return { ms };
}

/** The player's x-ray silhouette: drawn, its material's opacity and states. */
function xray() {
  const p = fixOf().g.player;
  const m = p.silhouetteMaterial;
  return { opacity: +m.opacity.toFixed(3), color: m.colorWrite, depth: m.depthWrite, talk: !!p.talkSprite };
}

/**
 * No x-ray silhouette under a story's camera: a `shot` (and its ease back), a `camera` look; drawn
 * again after.
 */
export async function checkSilhouette() {
  const C = fixOf();
  const before = xray();
  C.expect(before.color && before.opacity > 0.1, 'the silhouette is drawn in play', before);
  void C.run(['cutscene', 'shot on well yaw 20 pitch 20 dist 14 fov 30 lift 1 0.8', 'set x1', 'wait 0.4', 'shot reset 0.5', 'camera well 0.4', 'set x2', 'wait 0.3', 'set x3']);
  // (the run may wait for the player to be free: from the frame the shot takes the camera)
  const t0 = performance.now();
  while (!C.g.story.ownsCamera && performance.now() - t0 < 5000) await sleep(5);
  await sleep(50);
  const shot = xray();
  C.expect(!shot.color && shot.opacity === 0, 'under a shot: no silhouette (at once)', shot);
  await C.until('x2');
  await sleep(60);
  const look = xray();
  C.expect(!look.color && look.opacity === 0, 'under a camera look: no silhouette', look);
  await C.until('x3');
  await C.idle();
  await sleep(500);
  const after = xray();
  C.expect(after.color && Math.abs(after.opacity - before.opacity) < 1e-3, 'after the run: the silhouette again', after);
  return { before, shot, look, after };
}

/** The banner now: visible and its title. */
function banner() {
  const b = fixOf().g.ui.banner;
  return { visible: !!b.visible, text: b.element?.textContent ?? '' };
}

/**
 * Region banners wait for a run to end: shown after it while the player is still in the region;
 * dropped when the player left it meanwhile (shown on a later visit).
 */
export async function checkRegionBanner() {
  const C = fixOf();
  const g = C.g;
  // the fields: in and out during a run — no banner then, none after
  void C.run(['cutscene', 'teleport player 9 22', 'wait 1', 'teleport player 20 25', 'wait 0.6', 'set r0']);
  await sleep(700);
  const inRun = banner();
  C.expect(!inRun.visible, 'a region entered in a cutscene: no banner during it', inRun);
  await C.until('r0');
  await C.idle();
  await sleep(900);
  const dropped = banner();
  C.expect(!dropped.visible && !g._bannersShown.has('The Fields'), 'left before the run ended: the banner dropped', { dropped, shown: [...g._bannersShown] });
  // the green: in during a run, still there at its end — the banner then
  void C.run(['cutscene', 'teleport player 20 15', 'wait 1.4', 'set r1', 'wait 0.2']);
  await C.until('r1');
  const held = banner();
  C.expect(!held.visible, 'still in the run: no banner', held);
  await C.idle();
  const t0 = performance.now();
  let shown = banner();
  while (!shown.visible && performance.now() - t0 < 2000) {
    await sleep(30);
    shown = banner();
  }
  const after = Math.round(performance.now() - t0);
  C.expect(shown.visible && /green/i.test(shown.text), 'the run over, the player in the region: its banner', { shown, after });
  await sleep(3200);
  g.teleport(20, 25);
  await sleep(400);
  return { inRun, dropped, held, shown, after };
}

/**
 * The lock-on lets go when a cutscene starts: the lock, the reticle, the ring. The pack's last
 * goblin woken next to the player (god mode), locked on; killed after.
 */
export async function checkLockOn() {
  const C = fixOf();
  const combat = C.g.combat;
  const foe = combat.enemies.find((e) => e.alive && e.groupId === 'pack');
  C.G.combat.god(true);
  C.G.teleport(foe.position.x - 3, foe.position.z + 2);
  await sleep(300);
  C.G.combat.wake(foe.uid);
  await sleep(300);
  combat.targeting.lock = foe;
  await sleep(250);
  const labels = C.g.ui.combat?.labels;
  const now = () => ({ lock: combat.targeting.lock?.uid ?? null, reticle: !!labels?._reticle?.on, ring: combat.targeting._ring });
  const before = now();
  C.expect(before.lock && before.reticle && before.ring >= 0, 'locked on: the reticle and the ring shown', before);
  void C.run(['cutscene', 'wait 0.4', 'set l1', 'wait 0.2']);
  await C.until('l1');
  const during = now();
  C.expect(!during.lock && !during.reticle && during.ring < 0, 'a cutscene: the lock let go, no reticle, no ring', during);
  await C.idle();
  C.G.combat.kill(foe.uid);
  await sleep(1500);
  C.G.combat.god(false);
  C.G.teleport(20, 25);
  await sleep(600);
  return { before, during };
}

/** Where the rig looks (the story's proxy) on the ground. */
function look() {
  const t = /** @type {any} */ (fixOf().g.rig.target);
  const v = t?.position ?? t;
  return { x: +(v?.x ?? NaN).toFixed(2), z: +(v?.z ?? NaN).toFixed(2) };
}

/**
 * `shot on <enemy group>` follows the group's first living foe (no boss here), the next when it
 * falls; the group's home is not where it looks. → what was measured.
 */
export async function checkGroupShot() {
  const C = fixOf();
  const combat = C.g.combat;
  const pack = combat.enemies.filter((e) => e.groupId === 'pack');
  C.expect(pack.length >= 2, 'the pack has two foes', pack.length);
  // the foes away from the group's home (35, 3): walked off a few units
  pack[0].position.x = 31; pack[0].position.z = 6;
  pack[1].position.x = 37; pack[1].position.z = 7;
  void C.run(['cutscene', 'shot on pack yaw 0 pitch 30 dist 16 fov 34 lift 1', 'set g1', 'wait 2.4', 'set g2', 'wait 0.2']);
  await C.until('g1');
  await sleep(100);
  const first = { follows: C.cine().follows, look: look(), foe: { uid: pack[0].uid, x: +pack[0].position.x.toFixed(2), z: +pack[0].position.z.toFixed(2) } };
  C.expect(first.follows === pack[0].uid && C.near(first.look.x, pack[0].position.x, 0.2) && C.near(first.look.z, pack[0].position.z, 0.2), 'shot on pack: the look on its first living foe (not its home)', first);
  C.G.combat.kill(pack[0].uid);
  await sleep(1300);
  const next = { follows: C.cine().follows, look: look(), foe: { uid: pack[1].uid, x: +pack[1].position.x.toFixed(2), z: +pack[1].position.z.toFixed(2) } };
  C.expect(next.follows === pack[1].uid && C.near(next.look.x, pack[1].position.x, 0.3) && C.near(next.look.z, pack[1].position.z, 0.3), 'its foe fallen: the look on the next', next);
  await C.until('g2');
  await C.idle();
  return { first, next };
}

/** A skipped cutscene drops the effects still to come: a fireball in its fall never lands. */
export async function checkSkipEffects() {
  const C = fixOf();
  void C.run(['cutscene', 'effect fireball well', 'effect fireworks well', 'wait 5', 'set e1']);
  await sleep(250);
  const pending = C.cine().effects;
  C.expect(pending > 0, 'the effects have jobs to come', pending);
  C.G.story.skip();
  const after = C.cine().effects;
  C.expect(after === 0, 'skipped: no effect job left', after);
  await C.idle();
  return { pending, after };
}

/**
 * A villager posed only in an alternative (`* pose pip dance` under a `cycle`): made with the
 * festival sheet all the same (Game.js POSE_LINE).
 */
export function checkStarPose() {
  const C = fixOf();
  const pip = C.g.npcById.get('pip');
  const mira = C.g.npcById.get('mira');
  const got = { pip: !!pip?.festival, mira: !!mira?.festival, sheet: pip?.sprite?.sheet?.name ?? '' };
  C.expect(got.pip && !got.mira, 'Pip (posed in `* pose`) on the festival sheet, Mira (never posed) not', got);
  return got;
}

/** The controls legend on this single level: opened at the start, as always. */
export function checkLegendSingle() {
  const C = fixOf();
  const open = !!C.g.ui.hud._helpVisible;
  C.expect(open, 'a single level: the controls legend opened', open);
  return { open };
}

/**
 * The ending over the running scene: an orbiting shot, then `ending`; → once the card is up and
 * armed, what the scene does under it.
 */
export async function startEnding() {
  const C = fixOf();
  C.G.setTime(21);
  void C.run(['cutscene', 'shot on well yaw 0 pitch 24 dist 18 fov 34 lift 1.5 orbit 24', 'effect fireworks well 1.4', 'ending victory The End']);
  const card = () => C.g.ui.endCard;
  const t0 = performance.now();
  while (!(card()?.visible && card().element.classList.contains('is-armed')) && performance.now() - t0 < 10000) await sleep(50);
  const y0 = C.g.rig.yaw;
  await sleep(500);
  const turned = ((C.g.rig.yaw - y0) * 180) / Math.PI;
  const el = card().element;
  const hud = /** @type {HTMLElement} */ (root().querySelector('.lu-hud'));
  const info = {
    visible: card().visible, armed: el.classList.contains('is-armed'), rootClass: root().classList.contains('lu-root--endcard'),
    background: getComputedStyle(el).backgroundColor, hud: getComputedStyle(hud).visibility, orbit: C.g.rig.orbitRate, turned: +turned.toFixed(2),
  };
  C.expect(info.visible && info.armed, 'the end card is up and armed', info);
  C.expect(/rgba\(0, 0, 0, 0\)|transparent/.test(info.background), 'the card has no solid background', info.background);
  C.expect(info.orbit > 0 && turned > 6, 'the shot keeps turning under the card', info);
  C.expect(info.rootClass && info.hud === 'hidden', 'the HUD steps aside under the card', info);
  return info;
}

/** After the dismissal: the title screen (the page loaded again without autostart). */
export async function checkTitleBack() {
  const t0 = performance.now();
  while (!(window.__luminati?.loadMs && window.__game) && performance.now() - t0 < 30000) await sleep(100);
  const G = /** @type {any} */ (window.__game);
  const mode = G?.state?.().mode;
  const search = window.location.search;
  if (mode !== 'title' || /autostart/.test(search)) setTimeout(() => { throw new Error(`fix_director: the ending did not return to the title — mode ${mode}, ${search}`); });
  return { mode, search };
}

// ---------------------------------------------------------------------------------------------
// The campaign (Vanquish the Evil Dragon)
// ---------------------------------------------------------------------------------------------

/**
 * The campaign's helpers: wait for the load, skip what the story runs (an arrival's cutscene) until
 * it is idle.
 */
export async function campaignSetup() {
  const t0 = performance.now();
  while (!(window.__luminati?.loadMs && window.__game?.story)) {
    if (performance.now() - t0 > 60000) throw new Error('fix_director: the campaign did not load');
    await sleep(100);
  }
  /** @type {string[]} */
  const failed = [];
  const F = {
    get G() { return /** @type {any} */ (window.__game); },
    failed,
    /** @param {unknown} cond @param {string} label @param {unknown} [got] */
    expect(cond, label, got) {
      if (cond) return true;
      const text = `fix_director: ${label}${got !== undefined ? ` — got ${JSON.stringify(got)}` : ''}`;
      failed.push(text);
      setTimeout(() => { throw new Error(text); });
      return false;
    },
    /** Skip the runs going on until the story is idle. */
    async skipAll(ms = 20000) {
      const s = performance.now();
      while (performance.now() - s < ms) {
        const st = F.G.story;
        const info = st.info();
        if (!info.running && !info.queued?.length) return true;
        st.auto(true);
        st.skip();
        await sleep(150);
      }
      return false;
    },
  };
  /** @type {any} */ (window).FIXC = F;
  return F;
}

/** @returns {any} */
const campOf = () => /** @type {any} */ (window).FIXC;

/** The fader now: its opacity and colour (r, g, b). */
function faderNow() {
  const el = /** @type {HTMLElement} */ (document.querySelector('.lu-fader'));
  const cs = getComputedStyle(el);
  const m = cs.backgroundColor.match(/\d+(\.\d+)?/g) ?? [];
  return { o: +(+cs.opacity).toFixed(3), rgb: m.slice(0, 3).map(Number) };
}

/**
 * The death scene's end: `fade out … white`, the dragon slain, `travel sunhallow festival` — the
 * fader sampled every 40 ms from the white fade to the festival's opening fade in: it stays white
 * whenever it covers anything. → the samples' summary.
 */
export async function checkWhiteTravel() {
  const F = campOf();
  await F.skipAll();
  F.G.story.auto(false);
  /** @type {{ t: number, o: number, rgb: number[] }[]} */
  const samples = [];
  const t0 = performance.now();
  let stop = false;
  const sample = async () => {
    while (!stop) {
      const f = faderNow();
      samples.push({ t: Math.round(performance.now() - t0), ...f });
      await sleep(40);
    }
  };
  void sample();
  void F.G.story.run(['cutscene', 'fade out 1 white', 'set dragon-slain', 'travel sunhallow festival']);
  // the festival's opening: in the new level, its `fade in 2.5`
  const s = performance.now();
  while (performance.now() - s < 30000) {
    await sleep(100);
    const info = F.G?.campaign?.info?.();
    if (info?.file === 'sunhallow-festival' && !info.traveling && faderNow().o < 0.02) break;
  }
  stop = true;
  const covered = samples.filter((x) => x.o > 0.05);
  const dark = covered.filter((x) => x.rgb[0] + x.rgb[1] + x.rgb[2] < 600);
  const white = covered.length ? covered[covered.length - 1].rgb : null;
  F.expect(covered.length > 20, 'the fade covered the screen for a while', covered.length);
  F.expect(dark.length === 0, 'white all through the travel into the festival\'s fade in (no black)', dark.slice(0, 5));
  const level = F.G.campaign?.info?.();
  F.expect(level?.file === 'sunhallow-festival' && F.G.story.get('dragon-slain') === 1, 'the travel arrived in Sunhallow (the festival)', level && { level: level.level, file: level.file });
  return { samples: samples.length, covered: covered.length, dark: dark.length, white, first: samples[0], last: samples[samples.length - 1], file: level?.file };
}

/**
 * The festival skipped to its end: the end card over the celebration — the credits' orbit turning
 * under it, the music (`triumph`) on, no solid background. → what was measured.
 */
export async function festivalEnding() {
  const F = campOf();
  const t0 = performance.now();
  while (!/ev_festival/.test(F.G.story.info().running) && performance.now() - t0 < 10000) await sleep(100);
  F.G.story.skip();
  const card = () => F.G.game.ui.endCard;
  while (!(card()?.visible && card().element.classList.contains('is-armed')) && performance.now() - t0 < 30000) await sleep(50);
  const g = F.G.game;
  const y0 = g.rig.yaw;
  await sleep(1000);
  const info = {
    armed: !!card()?.element.classList.contains('is-armed'), orbit: g.rig.orbitRate, turned: +(((g.rig.yaw - y0) * 180) / Math.PI).toFixed(2),
    music: g.audio.musicTrack, playing: !!g.audio.musicPlaying, background: getComputedStyle(card().element).backgroundColor, ending: F.G.story.info().ending,
  };
  F.expect(info.armed && info.ending === 'victory', 'the end card up (ending victory)', info);
  F.expect(info.orbit > 0 && info.turned > 1, 'the credits\' orbit turns under the card', info);
  F.expect(info.music === 'triumph', 'the music goes on under the card', info);
  return info;
}

/**
 * A campaign that opens with a cutscene: the controls legend stays folded at the start and after
 * the opening; H opens it. → the states.
 */
export async function checkLegendCampaign() {
  const F = campOf();
  await sleep(1500);
  const hud = F.G.game.ui.hud;
  const atStart = !!hud._helpVisible;
  const opening = !!F.G.story.info().running;
  F.expect(opening, 'the campaign opens with its cutscene', F.G.story.info());
  F.expect(!atStart, 'the legend folded at the start', atStart);
  await F.skipAll();
  await sleep(1500);
  const afterOpening = !!hud._helpVisible;
  F.expect(!afterOpening, 'the legend still folded after the opening (the first fight)', afterOpening);
  return { opening, atStart, afterOpening };
}

/** After H: the legend open. */
export function checkLegendOpened() {
  const F = campOf();
  const open = !!F.G.game.ui.hud._helpVisible;
  F.expect(open, 'H opens the legend', open);
  return { open, failed: F.failed };
}
