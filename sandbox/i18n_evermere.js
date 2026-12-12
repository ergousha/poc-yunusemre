/**
 * The fifth part of the content-text check of the campaigns (sandbox/i18n_campaign.js, `window.CT`;
 * `sandbox/i18n.campaign.json`; docs/specs/I18N.md §4.8): *The Bells of Evermere*
 * (`?campaign=bells-of-evermere&new=1`, public/campaigns/bells-of-evermere; the build contract
 * docs/contracts/EVERMERE_CAMPAIGN.md, the design page docs/design/campaigns/bells-of-evermere.md),
 * played from its title screen to its end card on the real path (no `&story=` preset), through the
 * game's own display — real dialog windows paged with real key presses, never the story's `auto`:
 *
 * - the title screen; a confirm key: the cold open, the forge's title card *The Bells of Evermere*,
 *   Linnet's hummed song, Dilly; the forge toured (Dilly three times), its four clues;
 * - Evermere at the blue hour, the prologue: the first step out ("Night, Tin."), the forge door's
 *   barks, the hub toured (every villager three times — the knights at their posts, Tin at the
 *   door —, the houses, the well, the signposts and the day board, the regions, the world map), the
 *   four roads' locked pages, the gate's, the ice shove's and the grave's lines; the square's bell
 *   (the knights turn, the raid, its toast), the raid killed by the hook, the set-out (held at
 *   Linnet's rule for the shot), the chapter's banner, the villagers' and the knights' lines after
 *   it, the bell rung three times (its barks), the journal;
 * - the Blossomwood: its arrival, the frozen lodge, the snare (held at Corin's first line), Corin's
 *   join, the wayside chimes out of order and in order (the song, the hums, the gate), the tall
 *   tale, the glade to the title card *Rimehart*, the stag felled by the hook, the toll to the card
 *   *The Bell of Waking*, the memory, the journal, the tour (Mother Yarrow, Corin as a member, the
 *   thawed wood's barks);
 * - Evermere between the chapters, three times (the Bell of Waking rung, then Tides, then Harvest):
 *   the lantern lit, Dilly's souvenir, the ice shove broken by Wenna and the knight gone from the
 *   door, the Frost Gate breaking; each time the bell blank in the forge (and, the last time, the
 *   forge toured with the whole party: their forge lines, Mam's shawl), the hub toured again, the
 *   grave's line of the chapter;
 * - Saltcombe: its arrival, Wenna (held at her lamps for the shot), the boarding, Old Gullet's card,
 *   Gullet killed by the hook, the receipt, the toll to the card *The Bell of Tides*, Jory and the
 *   memory, the journal, the tour (Jory, Bessa's shop);
 * - Amberfield: its arrival, Brother Fallow and Old Mabry before the bell, the three mills (their
 *   ambushes killed by the hook, a mill struck twice), the Harvest Mawkin's card, the Mawkin killed
 *   by the hook, the wish (held at "I asked him" for the shot), the toll's choice answered *…I
 *   can't* and then *Ring it*, the card *The Bell of Harvest*, Tin's join, the scarecrow, the
 *   journal, the tour (Ebba's shop, Cob and Saffy);
 * - Rimeholt: its arrival (held at Corin's confession), the gate's bark, the barracks, the seven
 *   braziers relit (their barks; the last four after the Long Stair, whose box holds two), the Long
 *   Stair's swarm killed by the hook, the last waystone, the tour; the great doors to the Bell Court: the King's intro to his card *The Hushed King*, the
 *   fight entered, a brazier snuffed (Corin's bark) and relit, the third phase (Tin's step), the
 *   King beaten by the hook, the crown to the card *The Bell of Rest*;
 * - Evermere in spring: the great Thaw to the card *Day One*, the tour (the payoffs, Dilly's crown,
 *   Osmund, Tin's armour at the grave), the journal; the Bell Court at dawn again (Osmund, the empty
 *   armour), then home through the real exits — down to Rimeholt, its causeway to Evermere — and
 *   the Blossomwood, Saltcombe and Amberfield there and back (every first arrival was a cutscene:
 *   now each level's banner shows its name and subtitle); the grave, the fifth toll, Dilly's song,
 *   the receipt torn up, to the end card *The Year Turns* (left up for the shot); then the title
 *   again with its Continue line, and Continue: the journal after the ending (the fork);
 * - the other paths (`evPaths`, `?campaign=bells-of-evermere&new=1&autostart=1&story=waking`): the
 *   chimes struck before Corin joins, the song as the Turn and then the Gold chime brings it, the
 *   ice shove broken without Wenna — the branches the real path never takes.
 *
 * Measured 2026-10-28 with the campaign's table left out of the chain (every Evermere text a miss):
 * the run shows 618 of the 630 units and 87 of the 90 terms. Not shown anywhere on any path: the
 * campaign's own subtitle (the title screen shows `title.subtitle`), the Prologue's chapter title
 * and subtitle (a new journey's first chapter gets no banner), Tin's six villager titles and the
 * name "Hushguard" (Tin and the statue knights speak only as the narrator: no name plate) and the
 * spring file's winter day board (gone before the player has control). The terms Rimehart and Old
 * Gullet are shown on their boss bars (asked quietly while untranslated, so that measure cannot
 * count them).
 *
 * The foes are frozen and the player and the companions unhurt while it runs (`god`, `allyGod`,
 * `freezeAI`); every fight is won by the hook (the normal path: the `cleared` events run). Lines are
 * picked out for the shots by their English source (the script's parsed line, shown through `loc`),
 * cards by the story's trace, so every check means the same in every language. Besides the misses
 * it checks the names and barks shown (`evNames`, as the Vanquish part's `names`): every speaker's
 * name plate is its term, the party frames show the three companions, and in Japanese or Chinese no
 * name plate, party frame, bark, title card or end card shows a Latin word. The misses are gathered
 * past the page's list of 500 (`gather`: copied and cleared), so `evCheck` counts every text shown
 * untranslated.
 *
 * Its methods are spread into `CT` (sandbox/i18n_campaign.js): `CT.go('evTitle')` … as the other
 * parts, each polled by `CT.wait()` steps.
 */
import { IT, press, until, sleep } from './i18n_tour.js';
import { loc, term, quietly } from '../src/engine/i18n/ContentText.js';
import { walkNodes } from '../src/engine/level/StoryScript.js';

/** @returns {any} `window.CT` (sandbox/i18n_campaign.js) */
const C = () => /** @type {any} */ (window).CT;
/** @returns {any} `window.__game` (replaced after every travel) */
const G = () => /** @type {any} */ (window).__game;
/** @returns {any} the Game */
const game = () => /** @type {any} */ (window).__game?.game;

/** The speakers whose name plates the run must show (English identities: each shown as its term). */
const EV_SPEAKERS = ['Linnet', 'Dilly', 'Agathe', 'Old Nettle', 'Gran Maud', 'Cobb', 'Gilly', 'Bryn', 'Osric', 'Corin', 'Wenna', 'Osmund',
  'Elin', 'Young Linnet', 'Jory', 'Bessa', 'Old Mabry', 'Brother Fallow', 'Cob', 'Saffy', 'Ebba', 'Mother Yarrow', 'The Hushed King'];
/** Words that may stay Latin on a translated screen (the engine's name, its credit, stats, key names). */
const LATIN_OK = new Set(['Luminati', 'three', 'HP', 'MP', 'SP', 'XP', 'Lv', 'ATK', 'DEF', 'Space', 'Enter', 'Esc', 'Shift', 'Tab', 'WASD', 'Ctrl', 'Alt']);
/** The Latin words of `s` not allowed on a translated screen. @param {string} s */
const latinWords = (s) => [...s.matchAll(/[A-Za-z][A-Za-z'’-]{2,}/g)].map((m) => m[0].replace(/[-'’]+$/, '')).filter((w) => w.length >= 3 && !LATIN_OK.has(w));

/** Evermere's four roads out, locked in the prologue: [exit, x, z outside it, x, z inside it]. */
const HUB_ROADS = /** @type {[string, number, number, number, number][]} */ ([
  ['exit_west', 3.4, 30.5, 0.6, 30.5],
  ['exit_south', 32, 76.4, 32, 79.3],
  ['exit_east', 88.4, 49.6, 91.3, 49.6],
  ['exit_north', 58.5, 3.4, 58.5, 0.7],
]);

// ---------------------------------------------------------------------------------------------
// The misses past the page's list of 500
// ---------------------------------------------------------------------------------------------

/** Every miss seen on this page (by key, name or keyless English). @type {Map<string, any>} */
const MISSES = new Map();
let gathering = 0;
/** What else the run showed, each text once (for the report: the kinds of text reached). */
const SEEN = { banners: new Set(), toasts: new Set(), prompts: new Set() };
/** Is the element shown? @param {Element} el */
const shown = (el) => {
  const cs = getComputedStyle(el);
  return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0;
};
/**
 * Copy the page's misses into `MISSES` (and clear the page's list before it fills); note the
 * banners, toasts and prompts up now.
 */
function gather() {
  const c = /** @type {any} */ (window).__luminati?.content;
  if (!c) return;
  for (const m of c.misses ?? []) MISSES.set(m.key ? `k:${m.key}` : m.why === 'term' ? `t:${m.name}` : `n:${m.source}`, m);
  if ((c.missCount ?? 0) >= 300) c.clearMisses?.();
  for (const [set, sel] of /** @type {[Set<string>, string][]} */ ([[SEEN.banners, '.lu-banner'], [SEEN.toasts, '.lu-toast'], [SEEN.prompts, '.lu-prompt.is-on']])) {
    for (const el of document.querySelectorAll(sel)) {
      const s = (/** @type {HTMLElement} */ (el).innerText ?? '').trim().replace(/\s+/g, ' ');
      if (s && set.size < 300 && shown(el)) set.add(s);
    }
  }
}

/** The campaign's state now (null between levels: `state()` may throw while a travel tears the level down). */
function camp() {
  try {
    return G()?.state?.().campaign ?? null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------

/** The foes held still, the player and the companions unhurt (a level with foes). */
function calm() {
  const c = G()?.combat;
  if (!c) return false;
  c.god(true);
  c.allyGod?.(true);
  c.freezeAI(true);
  return true;
}

/** The living foes of the groups (not adds, not away). @param {string[]} groups */
function foes(groups) {
  const sys = G()?.combat?.system;
  return (sys?.enemies ?? []).filter((e) => groups.includes(e.groupId) && e.alive && !e.isAdd && !sys._absent?.has(e));
}

/** Kill the foes of the groups by the hook (their `cleared` events run). @param {string[]} groups */
function kill(groups) {
  const list = foes(groups);
  for (const e of list) G().combat.kill(e.uid);
  C().note(`killed ${list.length} of ${groups.join(', ')}`);
  return list.length;
}

/** Until no fight goes on (a member in a fight cannot be talked to). */
const peace = () => until(() => !G()?.combat?.system?.engaged, 15000);

/** Did the story's trace (its source text: the same in every language) record `s` lately? @param {string} s */
const traced = (s) => (G()?.story?.trace?.() ?? []).some((/** @type {string} */ l) => l.includes(s));

/** Is a story title card held now whose source title starts `title` (the trace)? @param {string} title */
const card = (title) => C().cardHeld() && traced(`[title: ${title}`);

/**
 * The text a script's line shows in the page's language: the line of story script `script` whose
 * English starts with `start`, through `loc` by its key (quietly: nothing recorded).
 * @param {string} script @param {string} start
 */
function shownLine(script, start) {
  const sc = game()?.story?._script?.(script);
  /** @type {any} */
  let found = null;
  walkNodes(sc?.nodes ?? [], (/** @type {any} */ n) => {
    if (!found && n.t === 'say' && String(n.text).startsWith(start)) found = n;
  });
  return found ? quietly(() => loc(found.tk ?? '', found.text)) : null;
}

/**
 * Is the dialog showing, typed out, the line of `script` whose English starts with `start`?
 * @param {string} script @param {string} start
 */
function says(script, start) {
  const d = game()?.ui?.dialog;
  if (!d?.isOpen || d.isTyping) return false;
  const want = shownLine(script, start);
  return want !== null && String(d._lines?.[d._index]?.text ?? '') === want;
}

/**
 * Page through what the story shows (confirm presses while a dialog is open, a choice answered
 * `picks` in order — then its first option —, nothing pressed otherwise: a card is never cut short)
 * until `stop()` holds; the screen is left as it is for the script's `shot` step.
 * @param {() => boolean} stop @param {string} what @param {number} [ms] @param {number[]} [picks]
 */
async function pageTo(stop, what, ms = 120000, picks = []) {
  const left = [...picks];
  const t0 = performance.now();
  while (performance.now() - t0 < ms) {
    let done = false;
    try { done = stop(); } catch { /* between levels */ }
    if (done) {
      await sleep(250);
      IT.scan();
      C().note(`held at ${what}`);
      return true;
    }
    const g = game();
    const d = g?.ui?.dialog;
    if (IT.ending()) break;
    if (d?.isOpen && d.isChoosing) {
      await sleep(300);
      IT.scan();
      const n = d._choiceEls?.length ?? 0;
      const want = Math.min(n - 1, Math.max(0, left.shift() ?? 0));
      for (let k = 0; k < 2 * n && d._choiceIndex !== want; k++) await press(d._choiceIndex < want ? 'ArrowDown' : 'ArrowUp');
      // (the answers arm after a quiet moment, or at an arrow: only then does Enter pick)
      await until(() => d.isChoiceReady || !d.isChoosing, 3000);
      IT.log.choices++;
      await press('Enter');
      await until(() => !d.isChoosing, 3000);
      await sleep(120);
      continue;
    }
    if (d?.isOpen) {
      IT.scan();
      await press('Enter');
      await sleep(d.isTyping ? 60 : 150);
      continue;
    }
    await sleep(100);
  }
  C().expect(false, `${what} shows (${C().name}; ${JSON.stringify(G()?.story?.info?.().running)})`);
  return false;
}

/**
 * Until the campaign has arrived at `level` (in play, the travel over); the foes calmed; then (with
 * `drain`) what the arrival runs paged through.
 * @param {string} level a base id @param {boolean} [drain]
 */
async function arrive(level, drain = true) {
  const ok = await until(() => {
    const s = camp();
    return s?.level === level && game()?.mode === 'play' && !s?.traveling;
  }, 90000);
  C().expect(ok, `the campaign arrives at ${level} (at ${camp()?.level})`);
  calm();
  C().note(`arrived at ${level} (${game()?.source})`);
  if (!drain) return ok;
  await sleep(700);
  const r = await IT.drain('first', 90000);
  IT.log.startPages += r.pages;
  await C().idle(60000);
  calm();
  return ok;
}

/** Put the player outside a walk-in box at (ax, az), then into it at (bx, bz). */
async function walkIn(ax, az, bx, bz) {
  await C().idle();
  await C().put(ax, az);
  await C().put(bx, bz);
}

/**
 * Walk into an `enter` event's box (from outside it) and page through its run.
 * @param {string} id the event @param {number[]} at [ax, az, bx, bz]
 */
async function enter(id, [ax, az, bx, bz]) {
  C().expect(!C().eventDone(id), `${id} has not run yet`);
  await walkIn(ax, az, bx, bz);
  const ran = await until(() => C().running(id) || C().eventDone(id), 10000);
  C().expect(ran, `walking into ${id}'s box runs it`);
  const r = await IT.drain('first', 120000);
  await C().idle(60000);
  C().note(`entered ${id}: ${r.pages} page(s)`);
  return r;
}

/** A walk-in exit that is still locked: its pages, no travel. @param {[string, number, number, number, number]} road */
async function lockedRoad([id, ax, az, bx, bz]) {
  const level = camp()?.level;
  await walkIn(ax, az, bx, bz);
  const r = await IT.drain('first', 20000);
  C().expect(r.pages > 0 && camp()?.level === level && !camp()?.traveling, `${id} is locked: its pages, no travel (${r.pages})`);
  await C().put(ax, az);
  return r.pages;
}

/** Leave through a walk-in exit (outside it, then in it) and arrive at `level`. */
async function road(level, ax, az, bx, bz, drain = true) {
  await walkIn(ax, az, bx, bz);
  return arrive(level, drain);
}

/**
 * Use an interactable as the player does (in front of it, a confirm press — or the game's
 * `_interact` when another is nearer) without paging through what it starts.
 * @param {string} id
 */
async function useStart(id) {
  const g = game();
  await C().idle();
  const it = C().it(id);
  C().expect(it && !it.disabled, `${id} is there to use`);
  if (!it || it.disabled) return false;
  await until(() => !(g._talkCooldown > 0), 3000);
  if (await IT.faceUp(it)) {
    IT.log.prompts++;
    IT.scan();
    await press('Enter');
  } else {
    IT.log.forced++;
    g._interact({ kind: 'object', npc: null, it });
  }
  return until(() => !!G().story.info().running || g.busy, 8000);
}

/** Use a background event (a brazier relit): its bark shown, its run over. @param {string} id */
async function useBark(id) {
  await C().use(`event:${id}`);
  await sleep(1800);
  IT.scan();
  await until(() => !G().story.info().background.length && !G().story.info().backgroundQueued?.length, 15000);
  await until(() => !C().barkUp(), 8000);
}

/** Through a use exit (a door) to `level`. @param {string} exit @param {string} level */
async function door(exit, level) {
  await C().use(`exit:${exit}`);
  return arrive(level);
}

/** The bell blank struck in the forge (its line of the chapter): in and out through its door. */
async function forgeBlank() {
  await door('exit_forge', 'halloway-forge');
  await C().use('event:ev_bellblank');
  await door('exit_out', 'evermere');
}

/**
 * Walk up to every waystone of the level in turn (each attuned: its name on the toast); the tour
 * only passes them by.
 */
async function waystones() {
  const names = [];
  for (const it of game().world.interactables.filter((/** @type {any} */ i) => i.object?.type === 'waystone' && !i.disabled)) {
    await C().idle();
    await IT.faceUp(it);
    await sleep(900);
    IT.scan();
    names.push(it.object.id);
  }
  C().note(`waystones: ${names.join(', ')}`);
  return names;
}

/** Wait out a chapter's banner (shown once the player has the screen again). */
async function banner() {
  await sleep(1200);
  await until(() => !(/** @type {any} */ (game().ui).banner?.box), 8000);
  IT.scan();
}

// ---------------------------------------------------------------------------------------------
// The parts
// ---------------------------------------------------------------------------------------------

export const EVERMERE = {
  /**
   * The misses of this page so far (every one since it loaded, past the page's list of 500): none.
   * `full`: the whole list in the result (else the counts).
   * @param {string} label @param {boolean} [full]
   */
  evCheck(label, full = false) {
    gather();
    const list = [...MISSES.values()];
    /** @type {Record<string, number>} */
    const why = {};
    for (const m of list) why[m.why] = (why[m.why] ?? 0) + 1;
    C().expect(list.length === 0, `${label}: every text shown was translated (${list.length} misses: ${JSON.stringify(why)}): ${JSON.stringify(list.slice(0, 12))}${list.length > 12 ? ' …' : ''}`);
    const seen = full ? Object.fromEntries(Object.entries(SEEN).map(([k, v]) => [k, [...v]])) : Object.fromEntries(Object.entries(SEEN).map(([k, v]) => [k, v.size]));
    return { label, missCount: list.length, why, ...(full ? { misses: list } : {}), seen, failed: IT.failed, leaks: Object.fromEntries([...IT.leaks].map(([k, v]) => [k, [...v]])) };
  },

  /**
   * The names and barks the run showed: every speaker of `EV_SPEAKERS` on a name plate as its term
   * (translated, in Japanese and Chinese), barks, the three companions on the party frames; in
   * Japanese and Chinese no Latin word on any of them, nor on a title card or the end card.
   * @param {string} label
   */
  evNames(label) {
    const lang = IT.log.lang;
    const seen = C().seen;
    const plates = [...seen.plates];
    const missing = [];
    const untranslated = [];
    for (const name of EV_SPEAKERS) {
      const shownAs = quietly(() => term(name));
      if (!plates.includes(shownAs)) missing.push(`${name} → ${shownAs}`);
      if (lang !== 'en' && shownAs === name) untranslated.push(name);
    }
    C().expect(missing.length === 0, `${label}: every speaker's name plate was shown as its term — not ${JSON.stringify(missing)} (plates: ${JSON.stringify(plates)})`);
    C().expect(untranslated.length === 0, `${label}: every speaker's name is translated — not ${JSON.stringify(untranslated)}`);
    C().expect(seen.barks.size > 0, `${label}: barks were shown`);
    const frames = ['Corin', 'Wenna', 'Tin'].map((n) => quietly(() => term(n)));
    C().expect(frames.every((n) => seen.frames.has(n)), `${label}: the party frames showed the three companions (${JSON.stringify([...seen.frames])})`);
    C().expect(seen.cards.size >= 8, `${label}: the title cards were shown (${seen.cards.size})`);
    /** @type {Record<string, string[]>} */
    const latin = {};
    if (lang !== 'en') {
      for (const [k, set] of Object.entries(seen)) {
        const bad = [.../** @type {Set<string>} */ (set)].filter((s) => latinWords(s).length);
        if (bad.length) latin[k] = bad;
      }
    }
    C().expect(Object.keys(latin).length === 0, `${label}: no Latin word in the names, barks and cards shown (${lang}): ${JSON.stringify(latin)}`);
    return { plates, frames: [...seen.frames], barks: seen.barks.size, cards: [...seen.cards], endCard: [...seen.endCard], latin };
  },

  /** The title screen of a new journey (the names watched, the misses gathered from here). */
  async evTitle() {
    IT.suite = C().suite;
    C().watch();
    if (!gathering) gathering = window.setInterval(gather, 200);
    const r = /** @type {any} */ (await IT.ready());
    C().expect(r.mode === 'title', `the campaign opens on its title screen (${r.mode})`);
    return { title: IT.log.title, lang: IT.log.lang };
  },

  /** A confirm key into play: the cold open, the forge's opening to its title card (held for the shot). */
  async evOpening() {
    const g = game();
    for (let k = 0; k < 6 && g.mode === 'title'; k++) {
      await press('Enter');
      await until(() => g.mode === 'play', 3000);
    }
    C().expect(g.mode === 'play', 'a confirm key on the title starts the journey');
    C().expect(await until(() => C().running('ev_cold_open'), 15000), 'the cold open runs');
    const forge = await until(() => camp()?.level === 'halloway-forge' && C().running('ev_forge_opening'), 60000);
    C().expect(forge, 'the cold open travels to the forge: its opening runs');
    return pageTo(() => card('The Bells of Evermere'), 'the title card The Bells of Evermere', 60000);
  },

  /**
   * The forge's opening on (the song, Dilly), the forge toured, its four clues; out to Evermere: the
   * first step out, the forge door's barks (a cycle of four).
   */
  async evForge() {
    await IT.drain('first', 90000);
    await C().idle(30000);
    C().expect(C().flag('ev-woke'), 'the forge opening ran to its end (ev-woke)');
    const tour = await C().tour('halloway-forge (the prologue)');
    for (const id of ['ev_fork_hook', 'ev_mould', 'ev_shawl', 'ev_bellblank']) await C().use(`event:${id}`);
    await door('exit_out', 'evermere');
    C().expect(C().eventDone('ev_first_out'), 'the first step out ran (ev_first_out)');
    for (let k = 0; k < 4; k++) await C().fire('ev_night_tin', 2600);
    return { tour };
  },

  /** Evermere in the prologue toured; the four roads' locked pages; the gate, the shove, the grave. */
  async evHub() {
    const tour = await C().tour('evermere (the prologue)');
    /** @type {Record<string, number>} */
    const locked = {};
    for (const r of HUB_ROADS) locked[r[0]] = await lockedRoad(r);
    for (const id of ['ev_gate_look', 'ev_ridge_look', 'ev_grave']) await C().use(`event:${id}`);
    return { tour, locked };
  },

  /** The square's bell: the knights turn, the raid (killed by the hook); the set-out held at Linnet's rule. */
  async evBell() {
    calm();
    await C().use('event:ev_square_bell');
    await C().idle(30000);
    C().expect(C().flag('ev-raid') && await until(() => foes(['ev_raid']).length === 3, 10000), 'the bell brought the raid of three');
    // (the hint's toast read)
    await sleep(1500);
    IT.scan();
    kill(['ev_raid']);
    C().expect(await until(() => C().running('ev_set_out'), 15000), 'the raid down: the set-out runs');
    return pageTo(() => says('ev-set-out', 'The year turns in order'), 'Linnet\'s rule at the set-out', 90000);
  },

  /**
   * The set-out to its end (the chapter's banner); the villagers' and the knights' lines after it;
   * the bell rung three times; the journal; the west road to the Blossomwood: its arrival, the
   * frozen lodge, the snare held at Corin's first line.
   */
  async evSetOut() {
    await IT.drain('first', 90000);
    await C().idle(30000);
    C().expect(C().flag('set-out') && G().state().campaign.chapter === 'waking', `the set-out: chapter waking (${G().state().campaign.chapter})`);
    await banner();
    for (const id of ['dilly', 'agathe', 'nettle', 'gilly', 'hg_square', 'hg_quay', 'hg_gate', 'hg_church', 'tin_door']) await C().talk(id);
    for (let k = 0; k < 3; k++) await C().use('event:ev_ring');
    const journal = await C().journal();
    await road('blossomwood', 3.4, 30.5, 0.6, 30.5);
    C().expect(C().flag('bw-arrived'), 'the Blossomwood\'s arrival ran');
    // (Corin before the snare: his line to a stranger)
    await C().talk('corin');
    await C().use('door:keepers_lodge');
    await walkIn(50.2, 102.4, 50.2, 99.6);
    C().expect(await until(() => C().running('bw_snare'), 10000), 'the snare runs');
    const held = await pageTo(() => says('bw-snare', 'Ow! I set it for a bear'), 'Corin\'s snare', 60000);
    return { journal, held };
  },

  /**
   * Corin joins; the chimes out of order (Turn, Gold, Wake: the song), a hum, then in order (Turn,
   * Gold: the gate); the tall tale; the glade to the title card *Rimehart* (held for the shot).
   */
  async evWood() {
    await IT.drain('first', 90000);
    await C().idle(30000);
    C().expect(C().member('corin'), `Corin joins (${C().members()})`);
    await C().use('event:bw_chime_turn');
    await C().use('event:bw_chime_gold');
    await C().use('event:bw_chime_wake');
    C().expect(C().flag('bw-song-heard') && !C().flag('bw-gate-open'), 'three chimes out of order: the song, the gate shut');
    // (Corin hums while the gate is shut: into the Wake chime's box again)
    await walkIn(25.5, 73, 25.5, 66.5);
    await sleep(2600);
    IT.scan();
    await until(() => !G().story.info().background.length, 10000);
    await C().use('event:bw_chime_turn');
    await C().use('event:bw_chime_gold');
    C().expect(C().flag('bw-gate-open'), 'Wake, Turn, Gold: the gate opens');
    await enter('bw_tale', [63, 71.5, 63, 64.6]);
    await walkIn(44, 31, 44, 28);
    C().expect(await until(() => C().running('bw_glade'), 10000), 'the glade runs');
    return pageTo(() => card('Rimehart'), 'the title card Rimehart', 60000);
  },

  /** The stag felled by the hook; its scene; the toll to the title card *The Bell of Waking* (held). */
  async evWaking() {
    await IT.drain('first', 60000);
    await C().idle(30000);
    calm();
    C().expect(await until(() => foes(['rimehart']).length === 1, 10000), 'Rimehart stands in the glade');
    await sleep(800);
    kill(['rimehart']);
    C().expect(await until(() => C().running('bw_stag_down') || C().eventDone('bw_stag_down'), 15000), 'the stag down: its scene runs');
    await IT.drain('first', 60000);
    await C().idle(30000);
    await peace();
    C().expect(await useStart('event:bw_toll'), 'the Bell of Waking is rung');
    return pageTo(() => card('The Bell of Waking'), 'the title card The Bell of Waking', 90000);
  },

  /** The toll to its end (the chapter's banner); the memory; the journal; the Blossomwood toured; home. */
  async evWoodTour() {
    await IT.drain('first', 60000);
    await C().idle(60000);
    C().expect(C().flag('bell-waking') && G().state().campaign.chapter === 'tides', `the Bell of Waking rung: chapter tides (${G().state().campaign.chapter})`);
    await banner();
    await enter('bw_memory', [44, 35.5, 44, 32.4]);
    C().expect((G().story.info().items.blossom ?? 0) > 0, 'the memory gave the blossom');
    const journal = await C().journal();
    const tour = await C().tour('blossomwood (thawed)');
    await waystones();
    await road('evermere', 44, 108.8, 44, 111.3);
    return { journal, tour, check: C().evCheck('Evermere: the prologue and the Blossomwood') };
  },

  /**
   * Evermere after the Bell of Waking: the first lantern, the forge's bell blank, the hub toured, the
   * grave; the gorge road to Saltcombe: its arrival, Wenna held at her lamps.
   */
  async evHubTides() {
    await walkIn(47, 31, 47, 25);
    await IT.drain('first', 60000);
    await C().idle(30000);
    C().expect(C().eventDone('ev_lantern_1'), 'the first lantern lit (ev_lantern_1)');
    await forgeBlank();
    const tour = await C().tour('evermere (chapter two)');
    await C().use('event:ev_grave');
    await road('saltcombe', 32, 76.4, 32, 79.3);
    C().expect(C().flag('sc-arrived'), 'Saltcombe\'s arrival ran');
    // (Wenna before her scene: her line to a stranger)
    await C().talk('wenna');
    await walkIn(16.2, 38.6, 16.2, 35.4);
    C().expect(await until(() => C().running('sc_wenna'), 10000), 'Wenna\'s scene runs');
    const held = await pageTo(() => says('sc-wenna', 'I\'ve lit the harbour lamp'), 'Wenna\'s lamps', 60000);
    return { tour, held };
  },

  /** Wenna joins; the boarding (its swarm killed); Old Gullet's card, Gullet killed; the receipt; the toll to its card. */
  async evTides() {
    await IT.drain('first', 90000);
    await C().idle(30000);
    C().expect(C().member('wenna'), `Wenna joins (${C().members()})`);
    calm();
    await enter('sc_hold', [57, 39, 57, 35.4]);
    C().expect(await until(() => foes(['sc_swarm']).length > 0, 8000), 'the boarding: the swarm');
    kill(['sc_swarm']);
    await peace();
    await enter('sc_basin', [64, 53.5, 64, 47.6]);
    C().expect(await until(() => foes(['gullet']).length === 1, 10000), 'Old Gullet rises');
    await sleep(800);
    kill(['gullet']);
    C().expect(await until(() => C().running('sc_gullet_down') || C().eventDone('sc_gullet_down'), 15000), 'Gullet down: the receipt\'s scene runs');
    await IT.drain('first', 60000);
    await C().idle(30000);
    C().expect((G().story.info().items.receipt ?? 0) > 0, 'Wenna wrote the receipt');
    await peace();
    C().expect(await useStart('event:sc_toll'), 'the Bell of Tides is rung');
    return pageTo(() => card('The Bell of Tides'), 'the title card The Bell of Tides', 90000);
  },

  /** The toll to its end (the banner); Jory and the memory; the journal; Saltcombe toured; home. */
  async evSaltTour() {
    await IT.drain('first', 60000);
    await C().idle(60000);
    C().expect(C().flag('bell-tides') && G().state().campaign.chapter === 'harvest', `the Bell of Tides rung: chapter harvest (${G().state().campaign.chapter})`);
    await banner();
    await enter('sc_jory', [30, 33.5, 30, 27.2]);
    C().expect((G().story.info().items.seashell ?? 0) > 0, 'Jory gave the seashell');
    // (Wenna's bark on the Gull Steps)
    await walkIn(76, 14, 76, 9.5);
    await sleep(2400);
    IT.scan();
    await until(() => C().eventDone('sc_gull_steps') && !G().story.info().background.length, 10000);
    C().expect(C().eventDone('sc_gull_steps'), 'Wenna\'s bark on the Gull Steps ran');
    const journal = await C().journal();
    const tour = await C().tour('saltcombe (thawed)');
    await waystones();
    await road('evermere', 6.6, 85.4, 6.6, 87.3);
    return { journal, tour, check: C().evCheck('Evermere: Saltcombe') };
  },

  /**
   * Evermere after the Bell of Tides: the second lantern, Wenna breaks the ice shove, the knight
   * gone from the door, the forge's bell blank, the hub toured, the grave; the east road to
   * Amberfield and its arrival.
   */
  async evHubHarvest() {
    await walkIn(47, 31, 47, 25);
    await IT.drain('first', 60000);
    await C().idle(30000);
    C().expect(C().eventDone('ev_lantern_2'), 'the second lantern lit (ev_lantern_2)');
    await C().use('event:ev_ridge');
    C().expect(C().flag('ev-east-open'), 'Wenna broke the ice shove');
    await C().put(87.5, 49.6);
    C().expect(await until(() => C().flag('ev-knight-left'), 8000), 'the knight left the door (ev-knight-left)');
    await forgeBlank();
    const tour = await C().tour('evermere (chapter three)');
    await C().use('event:ev_grave');
    await road('amberfield', 88.4, 49.6, 91.3, 49.6);
    C().expect(C().flag('af-arrived'), 'Amberfield\'s arrival ran');
    return { tour };
  },

  /**
   * Brother Fallow (his scene, his talks), Old Mabry's before the bell; the three mills (their
   * ambushes killed by the hook), one struck twice; the Harvest Mawkin's card, the Mawkin killed;
   * the wish held at "I asked him".
   */
  async evHarvest() {
    calm();
    await enter('af_fallow', [56, 84.6, 56, 78.6]);
    for (let k = 0; k < 3; k++) await C().talk('fallow');
    for (let k = 0; k < 3; k++) await C().talk('mabry');
    for (const [mill, groups] of /** @type {[string, string[]][]} */ ([
      ['af_mill_w', ['af_ambush1_guards', 'af_ambush1_cantor']],
      ['af_mill_c', ['af_ambush2_guards', 'af_ambush2_wolves']],
      ['af_mill_e', ['af_check_cantor', 'af_check_guards', 'af_check_wolves']],
    ])) {
      await C().use(`event:${mill}`);
      await C().idle(30000);
      await sleep(600);
      kill(groups);
      await peace();
    }
    // (each mill struck again: its sails turn, that is all)
    for (const mill of ['af_mill_w', 'af_mill_c', 'af_mill_e']) {
      await C().use(`event:${mill}`);
      await sleep(1500);
      IT.scan();
      await until(() => !C().barkUp(), 8000);
    }
    await enter('af_close', [69, 37.5, 69, 30]);
    C().expect(await until(() => foes(['mawkin']).length === 1, 10000), 'the Harvest Mawkin rises');
    await sleep(800);
    kill(['mawkin']);
    C().expect(await until(() => C().running('af_mawkin_down'), 15000), 'the Mawkin down: the wish runs');
    return pageTo(() => says('af-wish', 'I asked him.'), 'Linnet\'s wish', 90000);
  },

  /** The wish to its end; the toll's choice (*…I can't*, then *Ring it*) to the card *The Bell of Harvest*. */
  async evHarvestToll() {
    await IT.drain('first', 90000);
    await C().idle(30000);
    C().expect(C().flag('af-wish-done') && (G().story.info().items.drawing ?? 0) > 0, 'the wish ran: the coat, the drawing');
    await peace();
    C().expect(await useStart('event:af_toll'), 'the Bell of Harvest is asked for');
    return pageTo(() => card('The Bell of Harvest'), 'the title card The Bell of Harvest', 120000, [1, 0]);
  },

  /** The toll to its end (Tin joins, the banner); the scarecrow; the journal; Amberfield toured; home: the Frost Gate. */
  async evAmberTour() {
    await IT.drain('first', 90000);
    await C().idle(60000);
    C().expect(C().flag('bell-harvest') && C().member('tin') && G().state().campaign.chapter === 'rest', `the Bell of Harvest rung, Tin joins: chapter rest (${G().state().campaign.chapter}, ${C().members()})`);
    await banner();
    await enter('af_scarecrow', [30, 86.5, 30, 80]);
    const journal = await C().journal();
    const tour = await C().tour('amberfield (thawed)');
    await waystones();
    await road('evermere', 19.6, 89.4, 19.6, 91.3);
    C().expect(C().flag('ev-gate-open'), 'home: the Frost Gate broke (ev-gate-open)');
    return { journal, tour, check: C().evCheck('Evermere: Amberfield and the Frost Gate') };
  },

  /**
   * Evermere after the Bell of Harvest toured, the grave; the forge with the whole party (toured:
   * their forge lines; the bell blank, Mam's shawl); the north road to Rimeholt: its arrival held at
   * Corin's confession.
   */
  async evHubRest() {
    const tour = await C().tour('evermere (chapter four)');
    await C().use('event:ev_grave');
    await door('exit_forge', 'halloway-forge');
    const forge = await C().tour('halloway-forge (the party)');
    // (the companions have no villager in the room: their forge lines asked for each)
    for (const id of ['corin', 'wenna', 'tin']) await C().talk(id);
    for (const id of ['ev_bellblank', 'ev_shawl']) await C().use(`event:${id}`);
    await door('exit_out', 'evermere');
    await road('rimeholt', 58.5, 3.4, 58.5, 0.7, false);
    C().expect(await until(() => C().running('rh_arrival'), 15000), 'Rimeholt\'s arrival runs');
    const held = await pageTo(() => says('rh-arrival', 'Last chance for anyone'), 'Corin\'s confession', 90000);
    return { tour, forge, held };
  },

  /**
   * Rimeholt: the gate's bark, the barracks, the seven braziers relit, the Long Stair (its swarm
   * killed), the last waystone, every foe killed, the tour; the great doors to the Bell Court: the
   * King's intro to his card (held).
   */
  async evClimb() {
    await IT.drain('first', 60000);
    await C().idle(30000);
    calm();
    await walkIn(36, 95.5, 36, 91.5);
    await sleep(2400);
    IT.scan();
    await until(() => !G().story.info().background.length, 10000);
    await enter('rh_barracks', [48, 75.6, 48, 70.5]);
    // (the braziers of the barracks ward; the fourth and fifth stand in the Long Stair's box: after it)
    for (let n = 1; n <= 3; n++) await useBark(`rh_light_${n}`);
    await enter('rh_long_stair', [36, 51.5, 36, 47]);
    C().expect(await until(() => foes(['rh_swarm']).length > 0, 8000), 'the Long Stair: the swarm');
    kill(['rh_swarm', 'rh_swarm_cantors']);
    await peace();
    for (let n = 4; n <= 7; n++) await useBark(`rh_light_${n}`);
    kill(['rh_check_guard', 'rh_check_cantors']);
    await until(() => C().flag('rh-check-guard') && C().flag('rh-check-cantors'), 8000);
    await peace();
    await enter('rh_last_waystone', [47.5, 25.5, 47.5, 20]);
    const groups = [...new Set((G().combat?.system?.enemies ?? []).filter((/** @type {any} */ e) => e.alive).map((/** @type {any} */ e) => e.groupId))];
    kill(/** @type {string[]} */ (groups));
    await peace();
    const tour = await C().tour('rimeholt');
    await waystones();
    await road('bell-court', 36, 3.4, 36, 0.7, false);
    C().expect(await until(() => C().running('bc_arrival'), 15000), 'the Bell Court\'s arrival runs');
    const held = await pageTo(() => card('The Hushed King'), 'the title card The Hushed King', 90000);
    return { tour, held };
  },

  /**
   * The fight entered; a brazier snuffed (Corin's bark) and relit; the third phase (Tin's step); the
   * King beaten by the hook: the crown to the card *The Bell of Rest* (held).
   */
  async evCourt() {
    await IT.drain('first', 60000);
    await C().idle(30000);
    calm();
    G().teleport(28, 34);
    await until(() => G().combat?.boss?.info?.()?.state !== 'dormant' || G().state().combat?.boss?.fight, 8000);
    await sleep(800);
    for (let n = 1; n <= 6; n++) G().story.set(`bc-brazier-${n}-out`, 1);
    await sleep(1200);
    await until(() => C().eventDone('bc_fires_out') && !G().story.info().background.length, 10000);
    IT.scan();
    for (let n = 1; n <= 6; n++) await useBark(`bc_light_${n}`);
    G().story.set('bc-crown-phase', 1);
    C().expect(await until(() => C().running('bc_tin_step') || C().eventDone('bc_tin_step'), 10000), 'the third phase: Tin\'s step runs');
    await IT.drain('first', 60000);
    await C().idle(30000);
    C().expect(await until(() => foes(['hushedking']).length === 1, 5000), 'the Hushed King stands');
    kill(['hushedking']);
    C().expect(await until(() => C().running('bc_crown'), 15000), 'the King beaten: the crown runs');
    return pageTo(() => card('The Bell of Rest'), 'the title card The Bell of Rest', 150000);
  },

  /** The crown on to the travel; Evermere in spring: the great Thaw to the card *Day One* (held). */
  async evSpring() {
    return pageTo(() => camp()?.level === 'evermere' && /evermere-spring\.json$/.test(game()?.source ?? '') && card('Day One'),
      'the title card Day One', 150000);
  },

  /**
   * The arrival to its end (the banner); Evermere in spring toured, the journal; the Bell Court at
   * dawn toured; then home through the real exits — the court's stair down to Rimeholt, Rimeholt's
   * causeway to Evermere — and the three regions there and back (every first arrival was a
   * cutscene: now each level's banner, its name and subtitle, shows).
   */
  async evSpringTour() {
    await IT.drain('first', 60000);
    await C().idle(60000);
    C().expect(C().flag('spring-came') && G().state().campaign.chapter === 'first-spring', `spring came: chapter first-spring (${G().state().campaign.chapter})`);
    await banner();
    // (Dilly's crown, called across the square: before her talk)
    await walkIn(47, 31, 47, 25);
    await sleep(2400);
    IT.scan();
    await until(() => C().eventDone('sp_crown') && !G().story.info().background.length, 10000);
    C().expect(C().eventDone('sp_crown'), 'Dilly called across the square (sp_crown)');
    const tour = await C().tour('evermere-spring');
    const journal = await C().journal();
    C().note('travel to bell-court');
    C().expect(await G().campaign.travel('bell-court', 'entry'), 'the travel back to the Bell Court');
    await arrive('bell-court');
    const court = await C().tour('bell-court (at dawn)');
    /** @type {[string, number, number, number, number][]} [level, x, z outside its exit, x, z in it] */
    const route = [
      ['rimeholt', 28, 53.2, 28, 55.3], ['evermere', 36, 117.2, 36, 119.3],
      ['blossomwood', 3.4, 30.5, 0.6, 30.5], ['evermere', 44, 108.8, 44, 111.3],
      ['saltcombe', 32, 76.4, 32, 79.3], ['evermere', 6.6, 85.4, 6.6, 87.3],
      ['amberfield', 88.4, 49.6, 91.3, 49.6], ['evermere', 19.6, 89.4, 19.6, 91.3],
    ];
    for (const [level, ax, az, bx, bz] of route) {
      await road(level, ax, az, bx, bz);
      // (the level's banner read)
      await sleep(1500);
      IT.scan();
    }
    C().expect(/evermere-spring\.json$/.test(game().source), `home in spring (${game().source})`);
    return { tour, journal, court, banners: [...SEEN.banners] };
  },

  /** The grave; the fifth toll to the end card (left up for the shot); the names and the misses. */
  async evEnding() {
    await C().use('event:sp_grave');
    // (after the grave: Osmund's other line, the journal's last stage)
    await C().talk('osmund');
    const journal = await C().journal();
    C().expect(C().flag('ev-sp-grave'), 'the grave\'s scene ran');
    C().expect(await useStart('event:sp_fifth_toll'), 'the fifth toll is rung');
    const r = await IT.drain('first', 150000);
    C().expect(r.ended, `the fifth toll ran to the end card (${JSON.stringify(r)})`);
    await sleep(1200);
    return { journal, ...r, ending: G().story.info().ending, names: C().evNames('The Bells of Evermere'), ...C().evCheck('The Bells of Evermere, to its end card', true) };
  },

  /** After the end card: the title with its Continue line (held for the shot). */
  async evTitleAgain() {
    IT.suite = C().suite;
    if (!gathering) gathering = window.setInterval(gather, 200);
    const r = /** @type {any} */ (await IT.ready());
    C().expect(r.mode === 'title', `the ending returned to the title screen (${r.mode})`);
    for (const code of ['ArrowDown', 'ArrowUp']) { await press(code); await sleep(400); IT.scan(); }
    return { title: IT.log.title };
  },

  /**
   * Continue (a confirm on the title's first entry): the journey saved after the ending, in spring;
   * its journal (the fork the fifth toll gave, every quest done); the misses of this page.
   */
  async evContinue() {
    const g = game();
    for (let k = 0; k < 6 && g.mode === 'title'; k++) {
      await press('Enter');
      await until(() => g.mode === 'play', 3000);
    }
    C().expect(g.mode === 'play', 'Continue starts the saved journey');
    await IT.drain('first', 60000);
    await C().idle(60000);
    C().expect(camp()?.level === 'evermere' && /evermere-spring\.json$/.test(g.source), `Continue: Evermere in spring (${camp()?.level}, ${g.source})`);
    const journal = await C().journal();
    return { journal, ...C().evCheck('The Bells of Evermere\'s title and Continue after the ending', true) };
  },

  /**
   * The other paths (`?campaign=bells-of-evermere&new=1&autostart=1&story=waking`, a page of its
   * own): what the real path never shows, because the story took the other branch — the wayside
   * chimes struck before Corin joins (Linnet's own lines, past the snare by the hook), the song
   * scene as the Turn chime and then the Gold chime bring it (the hook sets the chimes back
   * between), the ice shove broken without Wenna (Evermere, the bells set by the hook).
   */
  async evPaths() {
    IT.suite = C().suite;
    C().watch();
    if (!gathering) gathering = window.setInterval(gather, 200);
    await IT.ready();
    await arrive('blossomwood');
    C().expect(!C().member('corin') && !C().flag('corin-joined'), 'the Blossomwood before the snare: no Corin');
    // (Wake, Gold, then Turn — the third, out of order: the song as the Turn chime brings it)
    for (const id of ['bw_chime_wake', 'bw_chime_gold', 'bw_chime_turn']) await C().use(`event:${id}`);
    C().expect(C().flag('bw-song-heard'), 'three chimes out of order: the song (bw-song-turn)');
    // (the song again, as the Gold chime brings it: the third chime struck anew)
    for (const [k, v] of /** @type {[string, number][]} */ ([['bw-song-heard', 0], ['bw-chime-gold', 0], ['bw-chimes', 2], ['bw-song', 0]])) G().story.set(k, v);
    await C().use('event:bw_chime_gold');
    C().expect(C().flag('bw-song-heard'), 'the Gold chime third: the song (bw-song-gold)');
    // (Evermere with the Bell of Tides rung and no Wenna: Linnet breaks the shove herself)
    await C().idle();
    C().note('travel to evermere');
    C().expect(await G().campaign.travel('evermere', 'east-road'), 'the travel to Evermere');
    await arrive('evermere');
    for (const f of ['bell-waking', 'bell-tides']) G().story.set(f, 1);
    await sleep(600);
    await IT.drain('first', 60000);
    await C().idle(60000);
    C().expect(!C().member('wenna'), 'no Wenna in the party');
    await C().use('event:ev_ridge');
    await sleep(1500);
    IT.scan();
    C().expect(C().flag('ev-east-open'), 'Linnet broke the shove');
    return C().evCheck('The Bells of Evermere: the other paths', true);
  },
};
