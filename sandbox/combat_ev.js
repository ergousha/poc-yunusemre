/**
 * The lazy enemy pack of The Bells of Evermere and the bellwarden's stub kit
 * (docs/contracts/EVERMERE_CAMPAIGN.md §6.4, §6.5, §11: the foundation's) — a test level built
 * in-page and the scripted checks of `sandbox/combat.ev.pack.json` (`--query= --wait=0 --fps=0
 * --strict`; it navigates itself).
 *
 * The level (80 × 64, flat, `environment.respawn: false`, a story through one `event`):
 *  - one pack of each foe in the south half: Hushguard (west), Frost Wolves, Rime Crows, Hush
 *    Cantors (east);
 *  - the four bosses in the north, each in its arena with a gate on its south edge: Rimehart, the
 *    Harvest Mawkin (`when: ev-mawkin`), Old Gullet (`when: ev-gullet`) and the Hushed King — the
 *    two that rise through the story (`introOnSpawn`) are absent at load;
 *  - the spawn south of the packs.
 *
 * The core's variant (`{ core: true }`, slot `combat-ev-core`; COMBAT.md §30, the checks of `core`
 * run by `sandbox/combat.ev.core.json`, same query) adds the Hush Bell (`belfry` kind `hush`, id
 * `hush_bell`) north of the arenas, a warm brazier (`brazier_warm`) and a cold one (`brazier_cold`)
 * by the spawn, a `cleared` event on Rimehart's group (`set hart-cleared`) and `unless: crown-broken`
 * on that group (a released boss taken away by the story afterwards).
 *
 * `notHere(label)` (on any other page: Cinderwatch Pass, the Vanquish fixture) asserts that the page
 * registered no pack and fetched none of the pack's or the bellwarden's modules. Every check of
 * `tests` is stepped (`__game.combat.step`): it reproduces exactly. A failed assertion throws
 * asynchronously (the harness exits 1) and is listed in the result's `failures`.
 */
import { createEmptyLevel, addObject, normalizeLevel } from '../src/engine/level/LevelFormat.js';
import { saveLocalLevel } from '../src/engine/level/LevelStorage.js';

/** @import { Level } from '../src/engine/level/types.js' */

export const EV_SLOT = 'combat-ev';

/** The pack's kinds (EVERMERE_CAMPAIGN.md §5.4). */
export const EV_KINDS = Object.freeze(['hushguard', 'frostwolf', 'rimecrow', 'cantor', 'rimehart', 'mawkin', 'gullet', 'hushedking']);

/** Named coordinates (world units) and ids. */
export const EV = Object.freeze({
  spawn: { x: 40.5, z: 58.5 },
  packs: [
    { id: 'guards', kind: 'hushguard', x: 12.5, z: 40.5, level: 5, spots: [[-1.5, 0], [0, 1.2], [1.5, 0]] },
    { id: 'wolves', kind: 'frostwolf', x: 30.5, z: 40.5, level: 4, spots: [[-1.2, 0], [1.2, 0], [0, 1.2], [0, -1.2]] },
    { id: 'crows', kind: 'rimecrow', x: 50.5, z: 40.5, level: 5, spots: [[-1.2, 0], [1.2, 0], [0, 1.2]] },
    { id: 'cantors', kind: 'cantor', x: 68.5, z: 40.5, level: 6, spots: [[-1.2, 0], [1.2, 0]] },
  ],
  bosses: [
    { id: 'hart', kind: 'rimehart', x: 10, z: 12, when: '' },
    { id: 'mawkin', kind: 'mawkin', x: 30, z: 12, when: 'ev-mawkin' },
    { id: 'gullet', kind: 'gullet', x: 50, z: 12, when: 'ev-gullet' },
    { id: 'king', kind: 'hushedking', x: 70, z: 12, when: '' },
  ],
  /** Each boss's arena, relative to its group: x ±7, z ±5; the gate on the south edge. */
  arena: { minX: -7, maxX: 7, minZ: -5, maxZ: 5 },
  gate: /** @type {[number, number, number, number]} */ ([-1.5, 5, 1.5, 5]),
});

/** Enemy group: `addObject` with an explicit id and its spots. */
function group(level, id, kind, x, z, spots, extra = {}) {
  const o = addObject(level, 'enemy', x, z, { kind, count: spots.length, radius: 2, level: 5, elite: false, name: '', ...extra });
  o.id = id;
  o.spotOffsets = spots;
  return o;
}

/**
 * @param {{ core?: boolean }} [opts] core: the core package's variant (see the file comment)
 * @returns {Level} a raw luminati-level object (normalise before use: `saveEvFixture` does)
 */
export function makeEvFixture({ core = false } = {}) {
  const L = createEmptyLevel({ name: 'Frost Proving Ground', width: 80, depth: 64, fill: 'g', level: 2, border: 2 });
  Object.assign(L.environment, { timeOfDay: 12, clock: false, weather: 'clear', music: true, dust: false, respawn: false });
  L.spawn = { x: EV.spawn.x, z: EV.spawn.z, facing: 'up' };
  for (const p of EV.packs) group(L, p.id, p.kind, p.x, p.z, p.spots, { level: p.level });
  for (const b of EV.bosses) {
    const o = group(L, b.id, b.kind, b.x, b.z, [[0, 0]], { radius: 1, level: 10, ...(b.when ? { when: b.when } : {}) });
    o.arena = { ...EV.arena };
    o.gate = /** @type {[number, number, number, number]} */ ([...EV.gate]);
  }
  // the story (the level needs one for `when`: an event)
  const ev = addObject(L, 'event', 4, 60, { on: 'use', run: ['toast The bell is silent.'] });
  Object.assign(ev, { minX: 3, maxX: 5, minZ: 59, maxZ: 61 });
  ev.id = 'ev_bell';
  if (core) {
    const hart = L.objects.find((o) => o.id === 'hart');
    hart.unless = 'crown-broken';
    const bell = addObject(L, 'belfry', 40, 4, { opts: { kind: 'hush', height: 9, bell: 'black', lantern: false, seed: 1 } });
    bell.id = 'hush_bell';
    const warm = addObject(L, 'monument', 36, 54, { opts: { kind: 'brazier', fire: 'warm', seed: 1 } });
    warm.id = 'brazier_warm';
    const cold = addObject(L, 'monument', 45, 54, { opts: { kind: 'brazier', fire: 'cold', seed: 2 } });
    cold.id = 'brazier_cold';
    const cl = addObject(L, 'event', 2, 2, { on: 'cleared', group: 'hart', run: ['set hart-cleared'] });
    Object.assign(cl, { minX: 1, maxX: 3, minZ: 1, maxZ: 3 });
    cl.id = 'ev_hart_cleared';
  }
  return L;
}

/**
 * Save the fixture (normalised) into this browser's level storage.
 * @param {string} [slot]
 * @param {{ core?: boolean }} [opts] the core's variant
 * @returns {string} the slot
 */
export function saveEvFixture(slot = EV_SLOT, opts = {}) {
  const { level, warnings } = normalizeLevel(makeEvFixture(opts));
  if (warnings.length) console.warn('[combat_ev]', warnings.join('; '));
  return saveLocalLevel(slot, level);
}

// =============================================================================================
// Helpers
// =============================================================================================

const G = () => window.__game;
const C = () => window.__game.combat;
const S = () => window.__game.combat.system;
const groupOf = (id) => S().enemies.filter((e) => e.groupId === id && !e.isAdd);

/** The modules a page must not fetch unless the pack / the bellwarden is there. */
const PACK_RE = /\/combat\/packs\/evermere\/|\/combat\/kits\/bellwarden|\/combat\/BellwardenFx|\/pixel\/fx\/evCoreFx/;

function checker(name) {
  const failures = [];
  const check = (ok, msg, detail) => {
    if (ok) return true;
    const text = `[${name}] ${msg}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ''}`;
    failures.push(text);
    setTimeout(() => { throw new Error(text); });
    return false;
  };
  return { failures, check };
}

/** Keep every resource entry from now on (the dev server's module graph fills the default 250). */
export function watchResources() {
  performance.setResourceTimingBufferSize(100000);
  return performance.getEntriesByType('resource').length;
}

/** Wait until the game page finished loading its combat and lock the resolution governor. */
export async function ready(timeoutMs = 90000) {
  const t0 = performance.now();
  while (!(window.__luminati && window.__luminati.loadMs && window.__game?.combat && window.__game.game.mode === 'play')) {
    if (performance.now() - t0 > timeoutMs) throw new Error('combat ev: the game did not load');
    await new Promise((r) => setTimeout(r, 100));
  }
  const g = window.__game;
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  return g;
}

/** Record combat events while `fn` runs. */
function record(fn) {
  const sys = S();
  const log = { hits: [], hurts: [], kills: [] };
  const on = {
    hit: (t, d) => log.hits.push({ uid: t?.uid ?? t, kind: t?.kind ?? null, d }),
    playerHurt: (d) => log.hurts.push(d),
    kill: (e) => log.kills.push(e.uid),
  };
  for (const k in on) sys.events.on(k, on[k]);
  try {
    return { out: fn(), log };
  } finally {
    for (const k in on) sys.events.off(k, on[k]);
  }
}

/** Run with the engine's loop stopped (stepped frames only) and started again after. */
async function stepped(fn) {
  const eng = G().engine;
  const was = eng.running;
  eng.stop();
  try {
    return await fn();
  } finally {
    if (was) eng.start();
  }
}

/** A clean, reproducible start at level 10 (god mode), the player at (x, z) facing north. */
function fresh(x = EV.spawn.x, z = EV.spawn.z) {
  const c = C();
  c.seed(1);
  c.reset();
  c.setPlayer({ level: 10 });
  c.god(true);
  c.freezeAI(false);
  c.aim(null);
  c.move(null);
  G().teleport(x, z);
  S().player.facing.set(0, 0, -1);
  S()._wasActive = true;
  c.step(2);
  return c;
}

/**
 * Fight for `frames` stepped frames: the player walks to the nearest living foe of `uids` (aimed at
 * it), presses the combo when near and the three skills in turn. Stops when they are all down.
 * @param {string[]} uids
 * @param {number} frames
 */
function brawl(uids, frames) {
  const c = C();
  const sys = S();
  const P = sys.player.position;
  for (let f = 0; f < frames; f++) {
    let best = null;
    let bd = Infinity;
    for (const uid of uids) {
      const e = sys.enemies.find((x) => x.uid === uid);
      if (!e || !e.alive) continue;
      const d = Math.hypot(e.position.x - P.x, e.position.z - P.z);
      if (d < bd) { bd = d; best = e; }
    }
    if (!best) break;
    c.aim(best.position.x, best.position.z);
    if (bd > 2.2 + best.def.radius) c.move((best.position.x - P.x) / bd, (best.position.z - P.z) / bd);
    else c.move(null);
    if (f % 90 === 30) c.press('skill1');
    else if (f % 90 === 60) c.press('skill2');
    else if (f % 180 === 89) c.press('skill3');
    else if (f % 8 === 0 && bd < 3 + best.def.radius) c.press('attack');
    c.step(1);
  }
  c.move(null);
  c.aim(null);
}

/**
 * Move an enemy (not its home: the next `fresh` puts it back) — for a frozen shot.
 * @param {any} e
 * @param {number} x
 * @param {number} z
 */
function put(e, x, z) {
  e.position.set(x, S().groundAt(x, z), z);
}

/**
 * Step up to `frames` frames with the player standing still (god mode): did a foe of `uids` begin an
 * attack (its wind-up or its active frames)?
 * @param {string[]} uids
 * @param {number} frames
 */
function swings(uids, frames) {
  const list = S().enemies.filter((e) => uids.includes(e.uid));
  return C().stepUntil(() => list.some((e) => e.state === 'windup' || e.state === 'active'), frames) >= 0;
}

// =============================================================================================
// Checks
// =============================================================================================

/**
 * On a page that is not the fixture (Cinderwatch Pass, the Vanquish fixture): no pack registered and
 * none of the pack's, the bellwarden kit's or its look's modules fetched — while the combat's own
 * chunk was seen (the resource buffer caught the lazy loads).
 * @param {string} label
 */
export async function notHere(label) {
  const { failures, check } = checker(`notHere ${label}`);
  await ready();
  const { loadedEnemyPacks } = await import('../src/game/combat/packs/index.js');
  const all = performance.getEntriesByType('resource').map((e) => e.name);
  const hits = all.filter((n) => PACK_RE.test(n));
  const combatSeen = all.some((n) => /\/combat\/CombatSystem\.js/.test(n));
  const kinds = [...new Set(S().enemies.map((e) => e.kind))];
  check(loadedEnemyPacks().length === 0, 'no enemy pack registered', loadedEnemyPacks());
  check(hits.length === 0, 'no module of the pack or the bellwarden fetched', hits);
  check(combatSeen, 'the resource buffer saw the combat chunk load (else the check saw nothing)', all.length);
  check(S().bell === null && S().kitModule === null, 'no bellwarden look or kit');
  check(kinds.every((k) => !EV_KINDS.includes(k)), 'no Evermere kind', kinds);
  return { label, resources: all.length, combatSeen, hits, kinds, failures };
}

export const tests = {
  /**
   * The level as loaded: the pack registered once; every kind of it has its def, brain (a borrowed
   * one, the same object or the boss wrapper) and a sheet, and was spawned (the absent bosses
   * hidden, the bosses' adds pooled); a set-piece level.
   */
  async load() {
    const { failures, check } = checker('load');
    const sys = S();
    const { loadedEnemyPacks } = await import('../src/game/combat/packs/index.js');
    const { BRAINS } = await import('../src/game/combat/ai/index.js');
    const { ENEMY_DEFS } = await import('../src/game/combat/defs.js');
    check(JSON.stringify(loadedEnemyPacks()) === '["evermere"]', 'the Evermere pack registered (once)', loadedEnemyPacks());
    const res = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /\/combat\/packs\//.test(n)).map((n) => n.replace(/^.*\/combat\//, '').replace(/\?.*$/, ''));
    const kinds = {};
    for (const k of EV_KINDS) {
      const sheet = sys.sheets.get(k);
      const list = sys.enemies.filter((e) => e.kind === k);
      kinds[k] = {
        sheet: sheet ? `${sheet.canvas.width}x${sheet.canvas.height}` : null,
        enemies: list.length, adds: list.filter((e) => e.isAdd).length,
        hidden: list.filter((e) => sys._hidden.has(e)).length,
        brain: !!BRAINS[k], def: !!ENEMY_DEFS[k], boss: !!ENEMY_DEFS[k]?.boss,
      };
      check(!!sheet && sheet.texture?.name === `enemy:${k}`, `${k}: a sheet`, kinds[k]);
      // (a halberd Hushguard shows the kind's sheet through a view of it)
      check(list.length > 0 && list.every((e) => (e.sheet === sheet || Object.getPrototypeOf(e.sheet) === sheet) && e.brain === BRAINS[k] && e.def.kind === k), `${k}: spawned with its sheet, brain and def`, kinds[k]);
    }
    check(kinds.rimecrow.adds === 6 && kinds.hushguard.adds === 2 && kinds.cantor.adds === 1, 'the bosses\' adds pooled: six crows (the Mawkin), two Hushguard and a cantor (the King)', { crows: kinds.rimecrow.adds, guards: kinds.hushguard.adds, cantors: kinds.cantor.adds });
    check(groupOf('mawkin').every((e) => sys._hidden.has(e)) && groupOf('gullet').every((e) => sys._hidden.has(e)), 'the bosses the story brings are hidden at load');
    check(sys.setpiece === true, 'a set-piece level (the pack\'s kinds run the ambient step)');
    check(sys._bosses.length === 4, 'four bosses', sys._bosses.map((b) => b.uid));
    const st = C().stats();
    return { kinds, resources: res, programsAtLoad: st.programsAtLoad, programs: st.programs, failures };
  },

  /**
   * The bellwarden: the game's kit set and the level swapped in again (a new CombatSystem — the pack
   * not registered twice), its slots Peal / Toll / Carillon (3 / 5 / 8), her MP regeneration
   * (1.0/s), her own moves (`bell`: the kit module's) and look (`bellLook`, the stage's director).
   */
  async bellwarden() {
    const { failures, check } = checker('bellwarden');
    const g = G().game;
    g.playerKit = 'bellwarden';
    await g.swapLevel(g.level, { source: g.source });
    await ready();
    const sys = S();
    const pc = sys.pc;
    const { loadedEnemyPacks } = await import('../src/game/combat/packs/index.js');
    const { playerSpec } = await import('../src/game/Player.js');
    const { PLAYER_KITS } = await import('../src/game/campaign/CampaignFormat.js');
    const slots = pc.skills.map((s) => `${s.str}:${s.unlock}:${s.mp}:${s.cooldown}`);
    check(pc.kit.id === 'bellwarden' && pc.sword === false && !!pc.bell && !!pc.bellLook && pc.look === null, 'the bellwarden runs her own moves and look, not the swordmaster\'s', { kit: pc.kit.id, sword: pc.sword });
    check(slots.join() === 'peal:3:8:3,toll:5:16:9,carillon:8:30:18', 'its slots: Peal, Toll, Carillon at 3 / 5 / 8', slots);
    check(pc.kit.mpRegen === 1.0, 'her MP regeneration (1.0/s)', pc.kit.mpRegen);
    check(!!sys.bell && sys.looks.includes(sys.bell) && sys.bell.info().directors === 1, 'its look stage is one of the looks, with the player\'s director', sys.looks.length);
    check(sys.kitModule?.KIT_ID === 'bellwarden', 'its kit module is loaded');
    check(sys.sword === null, 'no swordmaster look on the bellwarden');
    check(JSON.stringify(loadedEnemyPacks()) === '["evermere"]', 'the pack stayed registered once across the swap', loadedEnemyPacks());
    check(PLAYER_KITS.includes('bellwarden'), 'PLAYER_KITS holds the bellwarden');
    check(playerSpec(null, true, 'bellwarden').weapon === 'hammer' && playerSpec(null, true, 'swordmaster').weapon === 'sword' && playerSpec(null, true).weapon === 'sword' && playerSpec(null, false, 'bellwarden').weapon === 'none',
      'the combat weapon by kit: the hammer for the bellwarden, the sword otherwise', null);
    const { t } = await import('../src/engine/i18n/I18n.js');
    const skills = pc.skills.map((s) => t(`combat.skill.${s.str}`));
    check(skills.join() === 'Peal,Toll,Carillon', 'the slots\' names from the combat strings', skills);
    return { kit: pc.kit.id, slots, skills, failures };
  },

  /**
   * A few seconds of fighting each pack with the stubs (stepped, seed 1, god mode, level 10): every
   * foe kind takes hits and swings back; then each boss — the two in place by walking into their
   * arenas, the two the story brings by their flags (their intro on appearing) — fights for four
   * seconds and is killed (its death plays through).
   */
  async fight() {
    const { failures, check } = checker('fight');
    return stepped(async () => {
      const out = { packs: {}, bosses: {} };
      // (the bosses the story brings: absent again — the boss line-up showed them)
      for (const b of EV.bosses) if (b.when) G().story.set(b.when, 0);
      C().step(2);
      for (const p of EV.packs) {
        const c = fresh(p.x, p.z + 4);
        const uids = groupOf(p.id).map((e) => e.uid);
        for (const uid of uids) c.wake(uid);
        const swung = swings(uids, 240);
        const { log } = record(() => brawl(uids, 600));
        const hits = log.hits.filter((h) => uids.includes(h.uid)).length;
        const down = groupOf(p.id).filter((e) => !e.alive).length;
        out.packs[p.kind] = { swung, hits, down, of: uids.length, hpLeft: groupOf(p.id).map((e) => Math.round(e.hp)) };
        check(swung, `${p.kind}: the pack attacks the player (a wind-up within 4 s)`, out.packs[p.kind]);
        check(hits > 0 && down > 0, `${p.kind}: the bellwarden's moves land and fell some`, out.packs[p.kind]);
      }
      for (const b of EV.bosses) {
        const c = fresh(b.x, b.z + 9);
        const boss = groupOf(b.id)[0];
        if (b.when) {
          G().story.set(b.when, 1);
          c.step(2);
        }
        // the arena's gate: walk in (the intro starts when the player enters; the story's ones start on appearing)
        G().teleport(b.x, b.z + 3);
        const awake = c.stepUntil(() => S().bossFight === boss && boss.state !== 'intro' && boss.state !== 'dormant', 900);
        const swung = swings([boss.uid], 300);
        if (b.kind === 'gullet') { boss.ai.pain = 3; c.stepUntil(() => boss.ai.up && boss.state === 'active', 400); }
        const { log } = record(() => brawl([boss.uid], 300));
        const hits = log.hits.filter((h) => h.uid === boss.uid).length;
        const phase = boss.phase;
        const hp = Math.round((boss.hp / boss.hpMax) * 100);
        c.kill(boss.uid);
        c.step(120);
        out.bosses[b.kind] = { awake, swung, hits, phase, hp, state: boss.state, alive: boss.alive, fight: S().bossFight?.uid ?? null };
        check(awake >= 0, `${b.kind}: its fight began`, out.bosses[b.kind]);
        check(swung, `${b.kind}: it attacks`, out.bosses[b.kind]);
        check(hits > 0, `${b.kind}: the bellwarden's moves land on it`, out.bosses[b.kind]);
        check(!boss.alive && S().bossFight === null, `${b.kind}: killed, the fight over`, out.bosses[b.kind]);
        if (b.when) {
          G().story.set(b.when, 0);
          c.step(2);
        }
      }
      return { ...out, failures };
    });
  },

  /** No program compiled since the warm-up (the fight, the bosses, the bellwarden's moves). */
  programs() {
    const { failures, check } = checker('programs');
    const s = C().stats();
    check(s.programs === s.programsAtLoad, 'no program compiled after the warm-up', { programs: s.programs, atLoad: s.programsAtLoad });
    return { programs: s.programs, atLoad: s.programsAtLoad, drawCalls: G().state().drawCalls, failures };
  },

  /**
   * The audio names (EVERMERE_CAMPAIGN.md §5.7): every sound, track and layer accepted without a
   * warning (the run is --strict); the names lists as the contract has them.
   */
  async audio() {
    const { failures, check } = checker('audio');
    const A = await import('../src/engine/audio/AudioSystem.js');
    const a = G().audio;
    const warns = [];
    const warn = console.warn;
    console.warn = (...x) => { warns.push(x.join(' ')); warn.apply(console, x); };
    try {
      await a.unlock?.();
      for (const n of A.EV_SFX_NAMES) a.playSfx(n, { volume: 0.05 });
      for (const t of A.EV_MUSIC_TRACKS) a.startMusic({ track: t, fade: 0.1 });
      a.setAmbience({ surf: 0.5, howl: 0.5, icebed: 0.5 });
      a.setAmbience({ surf: 0, howl: 0, icebed: 0 });
      a.startMusic({ track: 'emberfall', fade: 0.1 });
    } finally {
      console.warn = warn;
    }
    check(warns.length === 0, 'no warning for an Evermere name', warns);
    check(A.EV_SFX_NAMES.length === 36 && A.EV_MUSIC_TRACKS.length === 9 && A.EV_AMBIENCE_LAYERS.join() === 'surf,howl,icebed', 'the names of §5.7', { sfx: A.EV_SFX_NAMES.length, tracks: A.EV_MUSIC_TRACKS.length });
    check(A.MUSIC_TRACKS.length === 9 && A.AMBIENCE_LAYERS.length === 7, 'MUSIC_TRACKS and AMBIENCE_LAYERS as they were');
    return { sfx: A.EV_SFX_NAMES.length, tracks: A.EV_MUSIC_TRACKS.length, ready: a.ready, warns, failures };
  },

  /**
   * The FX registry (run last: it registers a test module on this page): a later generation (the
   * test module's 4) packs after every frame there — the shipped ones and the pack's own generation
   * 3 (the core's ice gate) — so the atlas the combat built at load and one built after the
   * registration agree on every frame's cells, texel for texel; a frame below generation 3 and a
   * name defined twice throw.
   */
  async atlas() {
    const { failures, check } = checker('atlas');
    const FX = await import('../src/engine/pixel/FxSprites.js');
    const before = S().atlas;
    const names = Object.keys(before.frames);
    const throwsLow = (() => { try { FX.registerFxModule({ FRAMES: { evTestLow: { w: 8, h: 8, n: 1, fps: 0, late: 2 } }, paint() {} }); return false; } catch { return true; } })();
    const throwsTwice = (() => { try { FX.registerFxModule({ FRAMES: { slash: { w: 8, h: 8, n: 1, fps: 0, late: 3 } }, paint() {} }); return false; } catch { return true; } })();
    FX.registerFxModule({
      FRAMES: { evTestA: { w: 40, h: 40, n: 2, fps: 8, late: 4 }, evTestB: { w: 12, h: 6, n: 3, fps: 0, late: 4 } },
      paint(name, pen, i, kit) { for (let y = 1; y < pen.h - 1; y++) for (let x = 1; x < pen.w - 1; x++) if ((x + y + i) % 3) pen.set(x, y, kit.L); },
    });
    const after = FX.createFxAtlas();
    const W = 1024;
    const px = (cv) => cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, W).data;
    const A = px(before.canvas);
    const B = px(after.canvas);
    let moved = 0;
    let diff = 0;
    for (const n of names) {
      const fa = before.frames[n];
      const fb = after.frames[n];
      if (JSON.stringify(fa.rects) !== JSON.stringify(fb.rects)) { moved++; continue; }
      for (const [u0, v0, u1, v1] of fa.rects) {
        const x0 = Math.round(u0 * W), y0 = Math.round((1 - v1) * W), x1 = Math.round(u1 * W), y1 = Math.round((1 - v0) * W);
        for (let y = y0 - 1; y <= y1; y++) for (let x = x0 - 1; x <= x1; x++) {
          if (x < 0 || y < 0 || x >= W || y >= W) continue;
          const k = (y * W + x) * 4;
          if (A[k] !== B[k] || A[k + 1] !== B[k + 1] || A[k + 2] !== B[k + 2] || A[k + 3] !== B[k + 3]) diff++;
        }
      }
    }
    // the base region (the frames of COMBAT.md §10.4), texel for texel
    let baseDiff = 0;
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
      const k = (y * W + x) * 4;
      if (A[k + 3] !== B[k + 3] || A[k] !== B[k]) baseDiff++;
    }
    const added = after.frames.evTestA && after.frames.evTestB;
    check(throwsLow && throwsTwice, 'a frame below generation 3, and a name defined twice, throw', { throwsLow, throwsTwice });
    check(moved === 0 && diff === 0 && baseDiff === 0, 'every shipped frame where it was, texel for texel', { moved, diff, baseDiff });
    check(!!added && added.rects?.length === 3, 'the registered frames are in the atlas', Object.keys(after.frames).length);
    after.texture.dispose();
    return { frames: names.length, after: Object.keys(after.frames).length, moved, diff, baseDiff, failures };
  },

  /** Frame the four packs (a shot of the stub sheets; their homes stay: the next `fresh` puts them back). */
  lineup() {
    const c = fresh(40.5, 50);
    c.freezeAI(true);
    for (const [i, p] of EV.packs.entries()) {
      groupOf(p.id).forEach((e, j) => put(e, 34 + i * 2.4 + (j % 2) * 1.1, 44 + Math.floor(j / 2) * 1.2));
    }
    c.step(30);
    return 'lineup';
  },

  /** Frame the four bosses side by side (the stub sheets; the two the story brings shown by their flags). */
  bosses() {
    for (const b of EV.bosses) if (b.when) G().story.set(b.when, 1);
    C().step(2);
    const c = fresh(40.5, 42);
    c.freezeAI(true);
    EV.bosses.forEach((b, i) => put(groupOf(b.id)[0], 33 + i * 5, 35));
    c.step(30);
    return 'bosses';
  },
};

// =============================================================================================
// The combat core's APIs (COMBAT.md §30) — `sandbox/combat.ev.core.json` on the `core` variant
// =============================================================================================

export const EV_CORE_SLOT = 'combat-ev-core';

/**
 * The test defs (this page only): Rimehart and Old Gullet with Evermere's ice arena, Rimehart with
 * its victory words and an upgrade drop, both released at 0 HP; the Harvest Mawkin's adds as a list.
 * (The packages set these in their own defs; the stubs do not yet.)
 */
async function patchDefs() {
  const { ENEMY_DEFS } = await import('../src/game/combat/defs.js');
  const { EV_ARENA } = await import('../src/game/combat/packs/evermere/core.js');
  const D = /** @type {any} */ (ENEMY_DEFS);
  Object.assign(D.rimehart, {
    arena: EV_ARENA, victory: { title: 'combatEv.victory.title', line: 'combatEv.victory.rimehart', drop: 'maxHp' }, release: true,
    adds: [{ kind: 'rimecrow', count: 2, level: 5 }],
  });
  Object.assign(D.gullet, { arena: EV_ARENA, release: true });
  D.mawkin.adds = [{ kind: 'rimecrow', count: 3, level: 6 }, { kind: 'hushguard', count: 2, level: 7 }];
  // (the control: the King as a boss of today's kind — no arena look, one adds kind)
  delete D.hushedking.arena;
  D.hushedking.adds = 'hushguard';
}

/**
 * Record the combat's events of §30 (and kills, a boss's defeat) while `fn` runs.
 * @template T
 * @param {() => T} fn
 */
function recordCore(fn) {
  const sys = S();
  const log = { kills: [], consumed: [], pulses: [], defeated: [] };
  const on = {
    kill: (e) => log.kills.push(e.uid),
    marksConsumed: (e, n) => log.consumed.push([e.uid, n]),
    pulse: (r) => log.pulses.push(r),
    bossDefeated: (e) => log.defeated.push(e.uid),
  };
  for (const k in on) sys.events.on(k, on[k]);
  try {
    return { out: fn(), log };
  } finally {
    for (const k in on) sys.events.off(k, on[k]);
  }
}

/**
 * One player-side circle hit on `e` resolved in the next stepped frame (the bolt's meta) → its
 * damage. `extra`: HitSpec fields (consume, mark …).
 * @param {any} e
 * @param {object} [extra]
 */
async function hitOnce(e, extra = {}) {
  const { PLAYER_HIT_META } = await import('../src/game/combat/PlayerCombat.js');
  const sys = S();
  const before = e.hp;
  sys.addPlayerHit(/** @type {any} */ ({ shape: 'circle', x: e.position.x, y: e.position.y, z: e.position.z, r: 0.5, mv: 1, kb: 0, poise: 0, tag: sys.tags.next(), ...extra }), PLAYER_HIT_META.bolt, null);
  C().step(1);
  return before - e.hp;
}

export const core = {
  /**
   * The core's part of the pack registered with the pack, the test defs set, the level built again:
   * a CombatSystem with them.
   */
  async setup() {
    const { failures, check } = checker('core.setup');
    await ready();
    const FX = await import('../src/engine/pixel/FxSprites.js');
    const viaPack = !!FX.FX_FRAMES.evIceWall;
    check(viaPack, "the pack registered the core's part (its FX frames)");
    await patchDefs();
    const g = G().game;
    await g.swapLevel(g.level, { source: g.source });
    await ready();
    const sys = S();
    check(!!sys.atlasFrames.evIceWall, 'the ice gate\'s frames are in the atlas');
    check(sys.ctx.bells?.get('hush_bell')?.kind != null, 'ctx.bells holds the Hush Bell', [...(sys.ctx.bells?.keys() ?? [])]);
    check(!!sys.ev && sys.systems.includes(sys.ev), "the core's part of the pack is one of the level systems (sys.ev)");
    return { viaPack, frames: Object.keys(sys.atlasFrames).length, programs: C().stats().programsAtLoad, failures };
  },

  /** `def.arena` (§30.2): Rimehart's ice gate, the King's (no `arena`) Cinderheart's; the gate closed for a shot. */
  arena() {
    const { failures, check } = checker('core.arena');
    const sys = S();
    const a = /** @type {any} */ (groupOf('hart')[0].arena);
    const k = /** @type {any} */ (groupOf('king')[0].arena);
    const look = { hart: [a.wall?.frame, a.outline, typeof a.emitter], king: [k.wall?.frame, k.outline, k.emitter] };
    check(a.wall?.frame === 'evIceWall' && a.outline === 'frost' && typeof a.emitter === 'object' && a.emitter.preset === 'embers', 'Rimehart\'s arena: the ice gate, frost outline, rime motes', look);
    check(k.wall?.frame === 'wallFlame' && k.outline === 'barrier' && k.emitter === 'embers' && k.wall.color.join() === '1.5,0.75,0.25', 'the King\'s arena (no def.arena): Cinderheart\'s, as before', look);
    const emA = sys._emitters[sys.arenas.indexOf(a)];
    const emK = sys._emitters[sys.arenas.indexOf(k)];
    check(!!emA && !!emK && emA !== emK, 'each arena has its own phase-2 emitter');
    const c = fresh(10, 22.5);
    c.freezeAI(true);
    a.close();
    emA.enabled = true;
    c.step(40);
    const rect = sys._mk.find((m) => m.h >= 0 && m.owner === 'core' && m.spec.shape === 'rect');
    check(a._flames.length === 6 && rect?.spec.style === 'frost', 'closed: six ice quads along the gate, the frost barrier', { quads: a._flames.length, style: rect?.spec.style });
    return { look, quads: a._flames.length, failures };
  },

  /** Open the ice gate again (after its shot). */
  arenaOpen() {
    const sys = S();
    const a = /** @type {any} */ (groupOf('hart')[0].arena);
    a.open();
    sys._emitters[sys.arenas.indexOf(a)].enabled = false;
    return 'open';
  },

  /** `def.adds` as a list (§30.3): the Mawkin's 3 crows (Lv 6) + 2 Hushguard (Lv 7); the King's single kind as before. */
  adds() {
    const { failures, check } = checker('core.adds');
    const sys = S();
    const desc = (l) => (l ?? []).map((e) => `${e.uid.split(':')[1]}:${e.kind}:${e.level}`).join();
    const maw = desc(sys._addsOf.get(groupOf('mawkin')[0]));
    const king = desc(sys._addsOf.get(groupOf('king')[0]));
    check(maw === 'add#0:rimecrow:6,add#1:rimecrow:6,add#2:rimecrow:6,add#3:hushguard:7,add#4:hushguard:7', 'the Mawkin\'s pool from its list', maw);
    check(king === [0, 1, 2, 3, 4, 5].map((i) => `add#${i}:hushguard:5`).join(), 'the King\'s single kind: six at level 5, as before', king);
    const mb = groupOf('mawkin')[0];
    const g = sys._spawnAdd(mb, 'hushguard', 30, 14);
    const w = sys._spawnAdd(mb, 'rimecrow', 31, 14);
    check(g?.kind === 'hushguard' && w?.kind === 'rimecrow' && !sys._hidden.has(g) && !sys._hidden.has(w), 'spawnAdd takes either kind from the pool');
    C().reset();
    return { maw, king, failures };
  },

  /** Resonance marks (§30.4): put on, capped (a boss too), consumed for +50 % each, drawn, faded after 6 s. */
  async marks() {
    const { failures, check } = checker('core.marks');
    return stepped(async () => {
      const g = () => groupOf('guards')[1];
      let c = fresh(12.5, 46);
      c.freezeAI(true);
      const d0 = await hitOnce(g());
      c = fresh(12.5, 46);
      c.freezeAI(true);
      c.marks(g().uid, 2);
      const d1 = await hitOnce(g(), { consume: 0.5 });
      check(d0 > 0 && Math.abs(d1 - 2 * d0) <= 1, 'two marks consumed at +50 % each: twice the damage', [d0, d1]);
      check(g().marks === 0, 'consumed: no mark left', g().marks);
      c.marks(g().uid, 1);
      const ev = recordCore(() => S().consumeMarks(g()));
      check(ev.out === 1 && ev.log.consumed.length === 1 && ev.log.consumed[0][1] === 1, 'consumeMarks → n, event marksConsumed', ev.log.consumed);
      // put on by hits and the status hook, capped at 3 — a boss too
      c = fresh(12.5, 46);
      c.freezeAI(true);
      await hitOnce(g(), { mark: 1 });
      const afterHit = g().marks;
      c.status(g().uid, { mark: 1 });
      c.status(g().uid, { mark: 5 });
      const capped = g().marks;
      const kingUid = groupOf('king')[0].uid;
      const bossCap = c.marks(kingUid, 9);
      check(afterHit === 1 && capped === 3 && bossCap === 3, 'a hit\'s mark +1; capped at 3; a boss capped too', { afterHit, capped, bossCap });
      // drawn over it (core's default look): three quads
      c.marks(kingUid, 0);
      c.step(1);
      check(S().ev.info().markQuads === 3, 'three mark quads drawn', S().ev.info());
      // they fade 6 s (enemy time) after the last one
      c.freezeAI(false);
      c.marks(g().uid, 1);
      c.step(330);
      const at55 = g().marks;
      c.step(50);
      const at63 = g().marks;
      check(at55 === 1 && at63 === 0, 'a mark lasts 6 s', { at55, at63 });
      c.freezeAI(true);
      return { damage: [d0, d1], afterHit, capped, bossCap, at55, at63, failures };
    });
  },

  /** Frame two marked guards (three marks and two) for a shot. */
  marksShot() {
    const c = fresh(12.5, 45.5);
    c.freezeAI(true);
    c.marks(groupOf('guards')[0].uid, 3);
    c.marks(groupOf('guards')[2].uid, 2);
    c.step(20);
    return S().ev.info().markQuads;
  },

  /** The submerged state (§30.5): faded out and untouchable, then up again and hittable. */
  async submerged() {
    const { failures, check } = checker('core.submerged');
    return stepped(async () => {
      const c = fresh(12.5, 46);
      c.freezeAI(true);
      const sys = S();
      const e = groupOf('guards')[1];
      sys.targeting._set(e);
      c.submerge(e.uid, true);
      const lockGone = sys.targeting.lock !== e;
      c.freezeAI(false);
      c.step(6);
      const mid = { opacity: +e.sprite.opacity.toFixed(2), visible: e.sprite.visible, targetable: e.targetable };
      c.step(10);
      const under = { opacity: e.sprite.opacity, visible: e.sprite.visible, targetable: e.targetable, guarded: e.guarded };
      c.freezeAI(true);
      const hp0 = e.hp;
      const dUnder = await hitOnce(e);
      const near = sys._enemiesNear(e.position.x, e.position.z, 0.5, []).includes(e);
      sys.targeting.release();
      sys.targeting.onLockEvent('press');
      const locked = sys.targeting.lock === e;
      check(lockGone, 'submerging drops the lock on it');
      check(mid.opacity > 0.3 && mid.opacity < 0.7 && mid.visible && !mid.targetable, 'half way through its 12 f fade, not targetable', mid);
      check(under.opacity === 0 && !under.visible && !under.targetable && under.guarded, 'under: not drawn, not targetable, guarded', under);
      check(dUnder === 0 && e.hp === hp0 && !near && !locked, 'under: no hit lands, not near, no lock-on', { dUnder, near, locked });
      c.submerge(e.uid, false, 13.5, 43);
      const up = { x: e.position.x, z: e.position.z, visible: e.sprite.visible, submerged: e.submerged, guarded: e.guarded };
      const dUp = await hitOnce(e);
      c.freezeAI(false);
      c.step(30);
      check(up.x === 13.5 && up.z === 43 && up.visible && !up.submerged && !up.guarded && dUp > 0 && e.sprite.opacity === 1, 'surfaced where asked: drawn, hittable at once, faded in', { ...up, dUp, opacity: e.sprite.opacity });
      return { mid, under, dUnder, dUp, failures };
    });
  },

  /**
   * The pulse with safe zones (§30.8): only a ring outside a fight; in one: caught outside the safe
   * discs and the warmth (flat power, knocked down), spared inside, out of reach beyond `radius`;
   * the warmth zones, the bells, `setFlag`.
   */
  async pulse() {
    const { failures, check } = checker('core.pulse');
    return stepped(async () => {
      const c = fresh(40.5, 50);
      c.god(false);
      const sys = S();
      const pc = sys.pc;
      const P = sys.player.position;
      sys.setEngaged(false);
      const hp0 = pc.hp;
      const r0 = c.pulse({ at: [40, 4], power: 40, knock: 3 });
      const ring = sys.ev.info().rings;
      check(!r0.harmful && !r0.player && pc.hp === hp0 && ring === 1, 'out of a fight: a ring, no harm', { r0, ring });
      sys.setEngaged(true);
      const r1 = c.pulse({ at: [40, 4], power: 40, knock: 3, safe: [{ x: P.x, z: P.z, r: 1.5 }] });
      check(r1.harmful && !r1.player && r1.spared === 1 && pc.hp === hp0, 'engaged, in a safe disc: spared', r1);
      const warm = sys.warmthZones();
      const r2 = c.pulse({ at: [40, 4], power: 40, knock: 3, safe: warm });
      const hit = { hp: pc.hp, action: pc.action };
      check(r2.harmful && r2.player && hit.hp === hp0 - 40 && hit.action === 'knockdown', 'engaged, out of the warmth: a flat 40, knocked down', { r2, hit });
      const r3 = c.pulse({ at: [P.x + 20, P.z], radius: 5, power: 40 });
      check(r3.harmful && !r3.player, 'beyond its radius: not caught', r3);
      c.step(120);
      // the warmth: the warm brazier (r 3.5), not the cold one; a combat source while it is held
      check(warm.length === 1 && warm[0].x === 36 && warm[0].z === 54 && warm[0].r === 3.5, 'warmthZones: the warm brazier only', warm);
      G().teleport(36.5, 52.5);
      sys.setEngaged(true);
      const hp1 = pc.hp;
      const r4 = c.pulse({ at: [40, 4], power: 40, knock: 3, safe: sys.ctx.warmthZones() });
      check(!r4.player && r4.spared === 1 && pc.hp === hp1, 'by the warm brazier: spared', r4);
      const zone = { x: 60, z: 30, r: 2 };
      const off = sys.addWarmth(zone);
      const withSrc = sys.warmthZones().length;
      off();
      check(withSrc === 2 && sys.warmthZones().length === 1, 'addWarmth: a source while held', withSrc);
      // the bells, a flag
      const bell = sys.ctx.bells.get('hush_bell');
      let rang = true;
      try { bell.ring(1); } catch { rang = false; }
      const f1 = sys.ctx.setFlag('ev-core-test', 1) && G().story.get('ev-core-test') === 1;
      const f0 = sys.ctx.setFlag('ev-core-test', 0) && G().story.get('ev-core-test') === 0;
      check(!!bell && rang && f1 && f0, 'ctx.bells rings the Hush Bell; ctx.setFlag sets and clears', { kind: bell?.kind, rang, f1, f0 });
      c.god(true);
      return { r0, r1, r2, r3, r4, warm, failures };
    });
  },

  /**
   * In a story scene (the ambient step) a pack system's pulse harms no one, and a brain's
   * `ctx.release` waits for the next active step (the King, released after the scene).
   */
  async scene() {
    const { failures, check } = checker('core.scene');
    const c = fresh(40.5, 50);
    c.god(false);
    const sys = S();
    const king = groupOf('king')[0];
    const seen = [];
    let asked = false;
    let aliveInScene = true;
    const probe = {
      update(h, ctx) {
        if (!ctx.ambient) return;
        if (seen.length < 3) seen.push(ctx.pulse({ at: [40, 4], power: 40, knock: 3 }));
        if (!asked) asked = ctx.release(king);
        else aliveInScene = aliveInScene && king.alive;
      },
    };
    sys.systems.push(probe);
    sys.setEngaged(true);
    const hp0 = sys.pc.hp;
    await G().story.run(['wait 1']);
    sys.systems.splice(sys.systems.indexOf(probe), 1);
    const hpAfter = sys.pc.hp;
    c.step(2);
    check(seen.length > 0 && seen.every((r) => !r.harmful && !r.player) && hpAfter === hp0, 'a pulse in the ambient step harms no one', { seen: seen.length, hp0, hpAfter });
    check(asked && aliveInScene && king.released && !king.alive, 'ctx.release waits out the scene, then releases', { asked, aliveInScene, released: king.released });
    c.god(true);
    return { pulses: seen.length, released: king.released, failures };
  },

  /**
   * A released boss (§30.7): Rimehart's fight ends (gate open, bar gone, its victory words and drop,
   * the `cleared` event's flag) while its body stays as long as its brain holds it, then fades; the
   * group defeated; taken away by the story afterwards (`unless: crown-broken`) nothing breaks; a
   * rest leaves it released.
   */
  async release() {
    const { failures, check } = checker('core.release');
    const { BRAINS } = await import('../src/game/combat/ai/index.js');
    const { t } = await import('../src/engine/i18n/I18n.js');
    const brain = /** @type {any} */ (BRAINS).rimehart;
    const prevDead = brain.dead;
    let hold = true;
    brain.dead = (e) => {
      if (!hold) return false;
      e.sprite.opacity = 1;
      return true;
    };
    try {
      return await stepped(async () => {
        const c = fresh(10, 22.5);
        const sys = S();
        const hart = groupOf('hart')[0];
        G().teleport(10, 14);
        const awake = c.stepUntil(() => sys.bossFight === hart && hart.state !== 'intro' && hart.state !== 'dormant', 900);
        // phase 2 (its rime emitter on) and one of its adds up (EV-51, EV-78)
        c.bossPhase(2);
        c.step(2);
        const em = sys._emitters[sys.arenas.indexOf(/** @type {any} */ (hart.arena))];
        const emOn = !!em?.enabled;
        const add = sys._spawnAdd(hart, 'rimecrow', 12, 13);
        // (the victory banner comes 0.4 s of active combat after the release: after the bossDeath
        // hit-stop and the `cleared` event's run — a story run ends in a microtask: yield between steps)
        const { log } = recordCore(() => c.kill(hart.uid));
        const addAfter = { released: !!add?.released, alive: !!add?.alive };
        check(emOn && !em.enabled, 'a release stops its arena\'s phase-2 emitter (EV-51)', { emOn, now: em?.enabled });
        check(!!add && addAfter.released && !addAfter.alive, 'its adds up at the release are released too, not killed (EV-78)', addAfter);
        for (let i = 0; i < 6; i++) {
          c.step(15);
          await new Promise((r) => setTimeout(r, 0));
        }
        const banner = /** @type {any} */ (sys.ui.banner);
        const after = {
          released: hart.released, alive: hart.alive, fight: sys.bossFight?.uid ?? null, gate: hart.arena.active, defeated: sys.bossDefeated,
          title: banner._titleText, line: banner._subText, flag: G().story.get('hart-cleared'),
          drops: sys.pickups.items.filter((p) => p.alive && (p.kind === 'upgrade' || p.kind === 'core')).map((p) => `${p.kind}:${p.extra}`),
        };
        check(awake >= 0, 'its fight began', awake);
        check(after.released && !after.alive && log.kills.includes(hart.uid) && log.defeated.includes(hart.uid), 'released: the kill and the boss\'s defeat, no death', { after, log });
        check(after.fight === null && !after.gate && after.defeated, 'the fight over, the gate open', after);
        check(after.title === t('combatEv.victory.title') && after.line === t('combatEv.victory.rimehart'), 'its victory words', [after.title, after.line]);
        check(after.drops.join() === 'upgrade:maxHp', 'its drop: a Max HP upgrade, no Cinderheart Core', after.drops);
        check(after.flag === 1, 'the story\'s cleared event ran', after.flag);
        c.step(200);
        const held = { opacity: hart.sprite.opacity, visible: hart.sprite.visible };
        check(held.opacity === 1 && held.visible, 'its body stays while its brain holds it', held);
        check(sys.defeatedGroups().includes('hart') && !sys.fallenFoes().includes(hart.uid), 'its group defeated (a campaign remembers it)');
        hold = false;
        c.step(130);
        const gone = { opacity: hart.sprite.opacity, visible: hart.sprite.visible };
        check(gone.opacity <= 0.001 && !gone.visible, 'let go: faded out (90 f), not drawn', gone);
        // taken away by the story afterwards (the crown scene's `unless: crown-broken`)
        G().story.set('crown-broken', 1);
        c.step(3);
        const absent = {
          absent: sys._absent.has(hart), defeated: sys.defeatedGroups().includes('hart'), bossDefeated: sys.bossDefeated,
          gate: hart.arena.active, present: /** @type {any} */ (hart.arena).present, fight: sys.bossFight,
        };
        check(absent.absent && absent.defeated && absent.bossDefeated && !absent.gate && !absent.present && !absent.fight,
          'taken away afterwards: still defeated, the arena closes nothing', absent);
        sys.restAll();
        c.step(2);
        check(!hart.alive && hart.released, 'a rest leaves it released', { alive: hart.alive });
        G().story.set('crown-broken', 0);
        c.step(3);
        check(!hart.alive && !hart.sprite.visible, 'back as the story stands: still released, not drawn', { alive: hart.alive, visible: hart.sprite.visible });
        return { awake, after, held, gone, absent, failures };
      });
    } finally {
      brain.dead = prevDead;
    }
  },

  /**
   * EV-17·b: a boss whose intro began with the player outside its arena (`_closePending`) engages
   * only within ENGAGE.range (16 u) — Rimehart (an intro on appearing, there at load) 55 u away: not
   * engaged after 5 s; 9.5 u from it, outside the arena: engaged.
   */
  async engagedPending() {
    const { failures, check } = checker('core.engagedPending');
    return stepped(async () => {
      const c = fresh(40.5, 58.5);
      const sys = S();
      const hart = groupOf('hart')[0];
      const began = c.stepUntil(() => sys.bossFight === hart, 600);
      const pending = sys._closePending === hart.arena;
      c.step(300);
      const far = sys.engaged;
      G().teleport(10, 21.5);
      c.step(6);
      const near = sys.engaged;
      check(began >= 0 && pending, "Rimehart's intro began, its arena waiting for the player", { began, pending });
      check(!far, "a waiting arena's boss 55 u away does not hold the combat engaged", far);
      check(near, 'within 16 u of it, the combat is engaged', near);
      c.reset();
      return { began, pending, far, near, failures };
    });
  },

  /**
   * EV-52: a released boss whose `cleared` scene a Continue replays comes back as a released body
   * (`markGroupsCleared(ids, { released })`), held by its brain; without the set it vanishes.
   */
  async restoreReleased() {
    const { failures, check } = checker('core.restoreReleased');
    const { BRAINS } = await import('../src/game/combat/ai/index.js');
    const brain = /** @type {any} */ (BRAINS).rimehart;
    const prevDead = brain.dead;
    brain.dead = (e) => { e.sprite.opacity = 1; return true; };
    try {
      return await stepped(async () => {
        let c = fresh(40.5, 58.5);
        const sys = S();
        const hart = groupOf('hart')[0];
        sys.markGroupsCleared(['hart'], { released: new Set(['hart']) });
        c.step(30);
        const body = {
          released: hart.released, alive: hart.alive, visible: hart.sprite.visible, opacity: hart.sprite.opacity,
          defeated: sys.bossDefeated, groups: sys.defeatedGroups(), gate: /** @type {any} */ (hart.arena).active,
        };
        check(body.released && !body.alive && body.visible && body.opacity === 1 && body.defeated && body.groups.includes('hart') && !body.gate,
          'restored as a released body, held by its brain', body);
        c = fresh(40.5, 58.5);
        sys.markGroupsCleared(['hart']);
        c.step(2);
        const gone = { released: hart.released, alive: hart.alive, visible: hart.sprite.visible };
        check(!gone.released && !gone.alive && !gone.visible, 'no scene to replay: vanished as before', gone);
        c.reset();
        return { body, gone, failures };
      });
    } finally {
      brain.dead = prevDead;
    }
  },

  /**
   * The marker styles (§30.6) side by side for a shot: frost circle / lane / sector at progress
   * 0.5–1, crack lanes and a circle, the frost barrier rect.
   */
  markersShot() {
    const c = fresh(40.5, 51);
    c.freezeAI(true);
    const sys = S();
    for (const h of core._shown) sys.freeMarker(h);
    const specs = [
      { shape: 'circle', x: 34, z: 44, r: 1.6, progress: 0.6, style: 'frost' },
      { shape: 'circle', x: 38, z: 44, r: 1.6, progress: 1, style: 'frost' },
      { shape: 'lane', x: 41, z: 42.5, dirX: 0, dirZ: 1, len: 4, width: 1.6, progress: 0.7, style: 'frost' },
      { shape: 'sector', x: 46, z: 43, dirX: 0, dirZ: -1, r: 2.6, halfAngle: 40, progress: 0.5, style: 'frost' },
      { shape: 'lane', x: 33, z: 47.5, dirX: 1, dirZ: 0, len: 6, width: 2, progress: 0.65, style: 'crack' },
      { shape: 'lane', x: 40, z: 47.5, dirX: 1, dirZ: 0, len: 6, width: 2, progress: 1, style: 'crack' },
      { shape: 'circle', x: 30, z: 45, r: 1.8, progress: 1, style: 'crack' },
      { shape: 'rect', x: 50, z: 46, w: 4, d: 3, progress: 1, style: 'frost' },
    ];
    core._shown = specs.map((s) => sys.marker(/** @type {any} */ (s)));
    c.step(2);
    return core._shown.filter((h) => h >= 0).length;
  },

  /** Free the markers of `markersShot`. */
  markersClear() {
    for (const h of core._shown) S().freeMarker(h);
    core._shown = [];
    return 'cleared';
  },

  // ---- the look on the campaign's own ground (`sandbox/combat.ev.core.look.json`) ----

  /**
   * On an Evermere combat level (Rimeholt: snow at night): the marker styles around the player for a
   * shot (the player still, unhurt).
   */
  lookMarkers() {
    const c = C();
    c.god(true);
    c.freezeAI(true);
    const sys = S();
    const P = sys.player.position;
    for (const h of core._shown) sys.freeMarker(h);
    const at = (dx, dz) => ({ x: P.x + dx, z: P.z + dz });
    const specs = [
      { shape: 'circle', ...at(-5, -1.3), r: 1.1, progress: 0.6, style: 'frost' },
      { shape: 'circle', ...at(-2.2, -1.4), r: 1.1, progress: 1, style: 'frost' },
      { shape: 'sector', ...at(3.5, -1.5), dirX: 0, dirZ: -1, r: 2.4, halfAngle: 40, progress: 0.5, style: 'frost' },
      { shape: 'lane', ...at(-7, -4), dirX: 1, dirZ: 0, len: 5.5, width: 1.8, progress: 0.65, style: 'crack' },
      { shape: 'lane', ...at(0.5, -4), dirX: 1, dirZ: 0, len: 5.5, width: 1.8, progress: 1, style: 'crack' },
      { shape: 'circle', ...at(7.5, -4.5), r: 1.5, progress: 1, style: 'crack' },
      { shape: 'circle', ...at(-8, -2), r: 1.2, progress: 0.7, style: 'enemy' },
    ];
    core._shown = specs.map((s) => sys.marker(/** @type {any} */ (s)));
    return core._shown.filter((h) => h >= 0).length;
  },

  /** The King's def given the ice arena (this page only; the next level built has it). */
  async lookPrepare() {
    const coreMod = await import('../src/game/combat/packs/evermere/core.js');
    const { ENEMY_DEFS } = await import('../src/game/combat/defs.js');
    /** @type {any} */ (ENEMY_DEFS).hushedking.arena = coreMod.EV_ARENA;
    return 'prepared';
  },

  /** In the Bell Court (after `lookPrepare` and a travel): the King's arena closed with its ice gate, the rime motes on. */
  lookGate() {
    const c = C();
    c.god(true);
    c.freezeAI(true);
    const sys = S();
    const a = /** @type {any} */ (sys.arenas[0]);
    const g = a.gate;
    G().teleport((g[0] + g[2]) / 2, (g[1] + g[3]) / 2 - 3.5);
    a.close();
    const em = sys._emitters[0];
    if (em) em.enabled = true;
    return JSON.stringify({ wall: a.wall, outline: a.outline, quads: a._flames.length, emitter: !!em });
  },

  /** @type {number[]} the shot's marker handles */
  _shown: [],
};
