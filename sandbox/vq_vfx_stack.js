/**
 * Vanquish the Evil Dragon's four heroes casting together (docs/design/COMBAT_VFX.md §8; the
 * stacked-payoff finding T-05 of the hero-effects review): Aldric the player swordmaster
 * (src/game/combat/SwordmasterFx.js), Sister Seraphine the cleric (src/game/party/HolySpellFx.js),
 * Lyra the ice mage (IceSpellFx.js) and Brannoc the greatshield (EarthSpellFx.js) in one fight on a
 * staged pack — every companion's AI on, plus forced casts of every hero move timed in volleys so
 * the four heroes' payoffs land within a few frames — with the checks that matter for the stack
 * and the white-clip numbers that judge it:
 *
 *   sandbox/vq_vfx.stack.json       Sunhallow at noon, `pack_smithy`
 *                                   "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1"
 *   sandbox/vq_vfx.stack.lair.json  the lair beside Vorthrax (held: no move of its own)
 *                                   "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&story=lair"
 *   (the Wyrmspine's wave 4: `stageWave(4)` after `&story=wyrmspine`; no suite of its own)
 *
 *   npm run check -- --page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1" --wait=0 --fps=0 --strict --width=1280 --height=720 --script=sandbox/vq_vfx.stack.json --out=<name>
 *
 * Asserted (a failed check throws: a page error, the harness exits 1): no field light of any hero
 * refused (`fieldRefused` 0 per hero, the caller told by its package in the stack of
 * `VfxLights.acquire`), the scene's point lights the lamps (12) + 4 at every check (each 30th
 * frame, each moment, after settling), every VFX light held 0 / lit 0 once the fight has settled,
 * the FX batch's peak under 450 quads (of 512), the scene's draw calls ≤ 300 on every frame, the
 * programs after the fight = at load, no story run holding the player during the fight, every
 * forced cast started.
 *
 * Reported, never asserted: white235 / white215 — the share of pixels whose **smallest** channel
 * is ≥ 235 / ≥ 215 (COMBAT_VFX §8.3) in the fight box (0.44 × 0.5 of the canvas round the pack's
 * middle 0.9 u over the ground, the render scale locked at 1) — on the stacked frames (≥ 3 VFX
 * lights lit, every 2nd such frame) and at each volley's payoff (the game camera as the game has
 * it, and zoom 15: the camera 15 u from a focus 0.35 of the way from the player to the pack, the
 * world labels hidden), the same frame redrawn per layer: all, the VFX lights off, the foes' hit
 * flash off (each flashing foe drawn as it would be without it: its ice shell or chill stays),
 * both off. Also the peaks of the quads (per hero), draw calls, the 3D swords / spikes / crystals,
 * the lights each hero held at once, and per volley each hero's field light at the payoff frame and
 * its peak within ±6 frames (the payoffs' spread).
 *
 * The fight (`PLAN`): three volleys whose four payoff moves (`PAYOFF`: cast → its light's peak)
 * land on one frame — Judgement + Glacial Tomb + Earthshatter + Skyfall, then Judgement + Blizzard
 * + Earthshatter + Tempest, then Judgement + Glacial Tomb + Bulwark + Dragonfang —, each followed by
 * forced fillers (the combo, Fang, Skyfall, Tempest; lances, a Blizzard, a Tomb; bolts, Mend,
 * Sanctuary; bash, mace, Bulwark, Earthshatter); the companions' AI free throughout (rules
 * all-out), but their own skills held from a volley's start to 36 frames after its payoff (else the
 * AI's next spell takes the volley spell's light over); the staged foes' AI on.
 *
 * Deterministic from the staging on (two runs give the same gameplay numbers, and the same white
 * numbers to ± 0.01): manual stepping at 1/60 s; a clean slate — the staged foes reset to their
 * homes (`Enemy.reset`, their own clock zeroed, HP 50000 kept topped up), the companions reset
 * (`MemberCombat.reset`: full, cooldowns, their looks and RNGs), the player's action, looks and
 * cooldowns cleared, the combat's transient state and clocks zeroed as the `reset` hook does (but
 * the player's level, the boss fight and the level's progress kept), the combat seeded (`SEED`);
 * the villagers and critters back home with fixed seeds, the foes outside the staged pack asleep at
 * their homes; the engine clock set to `T0` (the shaders' `uTime`: fires, wind, bursts), the
 * lamps' flicker clock, the film grain's clock, the camera shake, the particles' RNG and every
 * looping sprite animation reset; the sky dragons paused and sent away; Vorthrax held at its home
 * (`holdBoss`: a phase jump cancels its move, no move after, its brain's clocks as at its
 * awakening).
 *
 * The calls (each resolves to a small JSON-able report): `setup()` (after VQ.ready / VQ.skip, or
 * the lair's fight started); `stagePack(group)` / `stageWave(n)` / `stageLair()`; `fight({ to })`
 * — to volley `to`'s payoff (held there for screenshots; `zoom(15)` then measures and frames the
 * zoomed shot, the next `fight()` puts the game camera back) or to the plan's end; `settle()`;
 * `report()` (everything, its invariants asserted again) and `whiteBrief()` (the white numbers in
 * one line per layer); `release()`. `calibrate()` (instead of `fight`, a run of its own) measures
 * `PAYOFF` again when a hero's timing changes. Load `sandbox/vanquish_story.js` first (`window.VQ`).
 */

const G = () => /** @type {any} */ (window).__game;
const SYS = () => G().game.combat;
const C = () => G().combat;
const VQ = () => /** @type {any} */ (window).VQ;
const tick = () => new Promise((r) => setTimeout(r, 0));

/** @param {string} msg */
function fail(msg) {
  const e = new Error(`[vq_vfx.stack] ${msg}`);
  setTimeout(() => { throw e; });
  throw e;
}
/** @param {unknown} ok @param {string} msg */
function check(ok, msg) {
  if (!ok) fail(msg);
}

// ------------------------------------------------------------------------------------------------
// Constants
// ------------------------------------------------------------------------------------------------

/** The combat VFX lights every game has (Game `vfxLights`, VFX_LIGHT_COUNT). */
const VFX = 4;
/** The lamps' point lights (the campaign's fixed pool). */
const LAMPS = 12;
/** The engine clock at the clean slate (s; the shaders' `uTime`) — after any start's own. */
const T0 = 240;
/** The combat seed at the clean slate (`__game.combat.seed`). */
const SEED = 0x5ac4;
/** The particles' own seed (Particles: `new RNG(0x51a7)`). */
const PARTICLE_SEED = 0x51a7;
/** The staged foes' HP (topped up when below `low`: Vorthrax's phase 2 starts at 70 % of it). */
const FEED = { hp: 50000, low: 40000 };
/** The fight box: its share of the canvas, centred on the pack's middle `dy` u over the ground. */
const BOX = { w: 0.44, h: 0.5, dy: 0.9 };
/** The asserted budgets. */
const LIMIT = { quads: 450, draws: 300 };
/** The heroes, and the companions' classes. */
const HEROES = /** @type {const} */ (['aldric', 'lyra', 'seraphine', 'brannoc']);
/** @type {Record<string, string>} */
const CLS = { lyra: 'icemage', seraphine: 'cleric', brannoc: 'greatshield' };
/** The light-asking packages (file names in a stack) → the hero. */
const PKG = /(IceSpellFx|HolySpellFx|EarthSpellFx|SwordmasterFx)\.js/;
/** @type {Record<string, string>} */
const PKG_WHO = { IceSpellFx: 'lyra', HolySpellFx: 'seraphine', EarthSpellFx: 'brannoc', SwordmasterFx: 'aldric' };
/** A companion's rules while the fight runs (the AI free) and while it holds back. */
const FREE = { target: 'nearest', distance: 'mid', attack: 'free', skills: 'free', heal: 'often', evade: 'off', retreat: 'never' };
const NEVER = { attack: 'never', skills: 'never', heal: 'never', evade: 'off', retreat: 'never' };
/** Aldric's skills' actions. @type {Record<string, string>} */
const ACT = { tempest: 'skill1', fang: 'skill2', skyfall: 'skill3' };

/**
 * Frames on the combat clock (the player's and the companions', hit-stop excluded) from a move's
 * cast to its payoff — a peak of its caster's field light, measured on master with `calibrate()`
 * (the kits' numbers, src/game/party/rules.js and src/game/combat/rules.js, give the beats): the
 * great pillar (Judgement: the field at f18, the final pillar ≈ 0.97 s on: f77, 4.8), the tomb's
 * eruption (f22 + 0.5 s: f53, 5.8; its shatter, f106 at 6.6, comes later), the storm's first
 * strike at full strength (f41, 5.7; again every 0.8 s), the slam's spikes (f22 + 0.14 s: f31,
 * 2.9), the Bulwark's cry (f16, 2.8), the sword's landing (Skyfall f28: f29, 3.4), the Tempest's
 * third hit (f36–39: f37, 3.0), the Fang's release (f10: f11, 2.4).
 * @type {Record<string, number>}
 */
export const PAYOFF = { judgement: 77, tomb: 53, blizzard: 41, earthshatter: 31, bulwark: 16, skyfall: 29, tempest: 37, fang: 11 };

/**
 * The fight's plan, frames on the combat clock from its start: each volley's four payoff moves
 * cast so that they land together at `at + LEAD` (its payoff frame), then — `HOLD` frames on — the
 * fillers, one every `GAP` frames per hero (forced: the hero's own move ended first), so every
 * hero move is cast; the AI fights in between. The fight ends at `END`.
 */
export const PLAN = Object.freeze({
  volleys: Object.freeze([
    Object.freeze({ at: 0, aldric: 'skyfall', lyra: 'tomb', seraphine: 'judgement', brannoc: 'earthshatter' }),
    Object.freeze({ at: 240, aldric: 'tempest', lyra: 'blizzard', seraphine: 'judgement', brannoc: 'earthshatter' }),
    Object.freeze({ at: 480, aldric: 'fang', lyra: 'tomb', seraphine: 'judgement', brannoc: 'bulwark' }),
  ]),
  fillers: Object.freeze([
    Object.freeze({ aldric: ['combo', 'fang'], lyra: ['lance', 'lance'], seraphine: ['bolt', 'mend'], brannoc: ['bash', 'mace'] }),
    Object.freeze({ aldric: ['combo', 'skyfall'], lyra: ['lance', 'tomb'], seraphine: ['sanctuary', 'bolt'], brannoc: ['bulwark', 'bash'] }),
    Object.freeze({ aldric: ['tempest', 'combo'], lyra: ['blizzard', 'lance'], seraphine: ['mend', 'bolt'], brannoc: ['mace', 'earthshatter'] }),
  ]),
  LEAD: 80,
  HOLD: 36,
  GAP: 52,
  /** Per hero, the fillers' offset (frames; the four not on the same frame). @type {Record<string, number>} */
  STAGGER: Object.freeze({ aldric: 0, lyra: 7, seraphine: 14, brannoc: 21 }),
  END: 760,
});

// ------------------------------------------------------------------------------------------------
// State
// ------------------------------------------------------------------------------------------------

/**
 * The run's records (module state; the module is imported once per page).
 * @type {any}
 */
const R = {
  level: '', lamps: 0, atLoad: 0, programsSetup: 0,
  /** VfxLights asks by hero: field / minor, given / refused; a field taking a minor's light. */
  asks: {},
  /** The owner of each VFX light slot ({ who, minor }, null: free). */
  owner: [null, null, null, null],
  /** The most field / minor lights each hero held at once. */
  maxField: {}, maxMinor: {},
  /** Point-light checks: how many, and the failures [frame, scene, lamps]. */
  pl: { checks: 0, bad: [] },
  /** Peaks over the fight. */
  peak: { quads: 0, quadsAt: -1, quadsParts: null, draws: 0, drawsAt: -1, held: 0, lit: 0, blades: 0, spikes: 0, crystals: 0, dome: false },
  idle: { min: Infinity, max: 0 },
  /** White samples on the stacked frames (≥ 3 lit). */
  samples: [],
  /** The volleys' payoff moments. */
  moments: [],
  volleys: [],
  /** Forced casts: planned, started (by hero and move), missed. */
  casts: { planned: 0, started: 0, by: {}, missed: [] },
  busyFrames: 0,
  settled: null,
  stage: null,
};

/** The staged fight: foes, the others kept asleep, the boss held, the plan's progress. */
const S = {
  /** @type {any[]} */ foes: [],
  /** @type {any[]} */ others: [],
  /** @type {any} */ boss: null,
  cx: 0, cz: 0, px: 0, pz: 0,
  /** Frames run and the combat clock (s) since the fight's start. */
  frame: 0, clock: 0,
  /** @type {{ ft: number, who: string, move: string, volley: number, payoff: boolean, done: boolean }[]} */
  queue: [],
  /** The combo being pressed through (A1 → A3). @type {{ k: number } | null} */
  combo: null,
  /** The camera as the game had it (before a zoom). @type {any} */
  saved: null,
  started: false,
  litN: 0,
  /** The companions' own skills held (a volley landing). */
  skillsHeld: false,
};

/** Frames either side of a volley's payoff frame in which each hero's field-light peak is read. */
const PEAK_WINDOW = 6;

// ------------------------------------------------------------------------------------------------
// Small helpers
// ------------------------------------------------------------------------------------------------

/** A companion's fight by hero name. @param {string} who */
function mem(who) {
  return SYS().allies.find((/** @type {any} */ a) => a.cls === CLS[who]) ?? null;
}

/** The THREE point lights in the scene (the lamps' and the VFX lights' groups). */
function scenePointLights() {
  let n = 0;
  G().engine.scene.traverse((/** @type {any} */ o) => { if (o.isPointLight) n++; });
  return n;
}

/**
 * The point lights now: the lamps (`R.lamps`) + 4 VFX lights, in the scene too.
 * @param {string|number} at where (a frame or a tag), for the failure
 */
function lightsNow(at) {
  const g = G();
  const lamps = g.game.world.lights.length;
  const vfx = g.game.vfxLights?.count ?? 0;
  const scene = scenePointLights();
  R.pl.checks++;
  const ok = lamps === R.lamps && vfx === VFX && scene === R.lamps + VFX;
  if (!ok) R.pl.bad.push([at, scene, lamps, vfx]);
  check(ok, `point lights at ${at}: scene ${scene}, lamps ${lamps}, VFX ${vfx} (not ${R.lamps} + ${VFX})`);
  return { lamps, vfx, scene };
}

/** The staged foes alive. */
const alive = () => S.foes.filter((e) => e.alive);

/** The pack's middle now (the boss's spot in the lair). */
function middle() {
  if (S.boss) return { x: S.boss.position.x, z: S.boss.position.z };
  const list = alive();
  if (!list.length) return { x: S.cx, z: S.cz };
  let x = 0;
  let z = 0;
  for (const e of list) {
    x += e.position.x;
    z += e.position.z;
  }
  return { x: x / list.length, z: z / list.length };
}

/** The staged foe nearest (x, z). @param {number} x @param {number} z */
function nearest(x, z) {
  let best = null;
  let bd = Infinity;
  for (const e of alive()) {
    const d = Math.hypot(e.position.x - x, e.position.z - z);
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  return best;
}

/** Run `frames` frames (1/60 s, each drawn); `each(i)` may return true to stop. @param {number} frames @param {(i: number) => boolean|void} [each] */
async function run(frames, each) {
  const eng = G().engine;
  for (let i = 0; i < frames; i++) {
    keepAsleep();
    eng.step(1 / 60);
    if (each && each(i) === true) return i + 1;
    if (i % 30 === 29) await tick();
  }
  return frames;
}

/** The foes outside the staged pack stay asleep (dormant: no AI, no aggro). */
function keepAsleep() {
  const sys = SYS();
  for (const e of S.others) {
    if (!e.alive || e.dormant) continue;
    sys._releaseToken(e);
    e.sleep();
  }
}

// ------------------------------------------------------------------------------------------------
// The VFX lights' watch
// ------------------------------------------------------------------------------------------------

/**
 * Wrap `VfxLights.acquire` (its own flag: the hero suites wrap it too): each ask counted by the
 * asking hero (its package's file in the stack: `PKG`), given or refused, and a field ask that
 * took a minor's light; the slot's owner recorded.
 */
function watch() {
  const vfx = G().game.vfxLights;
  check(!!vfx, 'no combat VFX lights (Game.vfxLights)');
  if (vfx.__vqStackWatch) return;
  vfx.__vqStackWatch = true;
  const acquire = vfx.acquire.bind(vfx);
  // (V8's stack depth, raised while the stack is taken: the package's frame is never cut off)
  const E = /** @type {any} */ (Error);
  vfx.acquire = (/** @type {any} */ o) => {
    const limit = E.stackTraceLimit;
    E.stackTraceLimit = 30;
    const st = new Error().stack || '';
    E.stackTraceLimit = limit;
    const m = st.match(PKG);
    const who = m ? PKG_WHO[m[1]] : 'other';
    const minor = !!o?.minor;
    const before = vfx._slots.map((/** @type {any} */ s) => s.loan);
    const free = before.filter((/** @type {any} */ l) => !l).length;
    const l = acquire(o);
    const a = (R.asks[who] ??= { field: 0, fieldRefused: 0, minor: 0, minorRefused: 0, tookMinor: 0 });
    a[minor ? 'minor' : 'field']++;
    if (!l) a[minor ? 'minorRefused' : 'fieldRefused']++;
    if (l) {
      const k = vfx._slots.findIndex((/** @type {any} */ s, /** @type {number} */ i) => s.loan && s.loan !== before[i]);
      if (k >= 0) {
        if (!minor && free === 0) a.tookMinor++;
        R.owner[k] = { who, minor };
      }
    }
    return l;
  };
}

/** Per frame: the lights each hero holds now (peaks) and the field lights' intensities. */
function sampleLights() {
  const vfx = G().game.vfxLights;
  /** @type {Record<string, number>} */ const f = {};
  /** @type {Record<string, number>} */ const mi = {};
  let held = 0;
  let lit = 0;
  /** @type {{ who: string, minor: boolean, I: number }[]} */
  const on = [];
  vfx._slots.forEach((/** @type {any} */ s, /** @type {number} */ k) => {
    if (!s.loan) return;
    held++;
    const o = R.owner[k] ?? { who: '?', minor: !!s.loan.minor };
    (o.minor ? mi : f)[o.who] = ((o.minor ? mi : f)[o.who] ?? 0) + 1;
    const I = s.handle.light.intensity;
    if (I > 0) {
      lit++;
      on.push({ who: o.who, minor: o.minor, I });
    }
  });
  for (const k in f) R.maxField[k] = Math.max(R.maxField[k] ?? 0, f[k]);
  for (const k in mi) R.maxMinor[k] = Math.max(R.maxMinor[k] ?? 0, mi[k]);
  R.peak.held = Math.max(R.peak.held, held);
  R.peak.lit = Math.max(R.peak.lit, lit);
  return { held, lit, on };
}

// ------------------------------------------------------------------------------------------------
// Setup and staging
// ------------------------------------------------------------------------------------------------

/**
 * After VQ.ready / VQ.skip (or the lair's fight started): the four looks exist (the stages, the
 * halo, each hero's director), the programs and the point lights at load; the watch; manual
 * stepping, the render scale locked, banner / help / emotes out of the way, the sky dragons
 * paused and sent away.
 */
export async function setup() {
  const g = G();
  const sys = SYS();
  check(!!VQ(), 'load sandbox/vanquish_story.js first (window.VQ)');
  check(!!sys, 'no combat on this level');
  check(sys.pc.kit.id === 'swordmaster', `the player's kit is ${sys.pc.kit.id}, not the swordmaster's`);
  check(!!sys.sword && !!sys.holy && !!sys.ice && !!sys.earth, `a hero look is missing: sword ${!!sys.sword}, holy ${!!sys.holy}, ice ${!!sys.ice}, earth ${!!sys.earth}`);
  check(!!sys.quads.halo, 'the FX batch has no halo here');
  for (const who of ['lyra', 'seraphine', 'brannoc']) check(!!mem(who), `${who} does not fight here`);
  check(!!mem('lyra')._ice && !!mem('seraphine')._holy && !!mem('brannoc')._earth && !!sys.pc.look, 'a hero has no director');
  R.level = g.state().campaign?.level ?? g.state().level;
  R.lamps = g.state().pointLights;
  check(R.lamps === LAMPS, `the lamps' lights are ${R.lamps}, not the campaign's ${LAMPS}`);
  R.atLoad = sys.programsAtLoad;
  R.programsSetup = g.engine.renderer.info.programs.length;
  check(R.programsSetup === R.atLoad, `programs: ${R.programsSetup} at setup, ${R.atLoad} after the warm-up`);
  lightsNow('setup');
  watch();
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  g.engine.manualStep = true;
  g.game.ui.banner.hide();
  g.game.ui.hud.showHelp(false, { tab: false });
  if (!document.getElementById('vq-stack-css')) {
    const st = document.createElement('style');
    st.id = 'vq-stack-css';
    st.textContent = '.lu-emote { display: none !important; }';
    document.head.append(st);
  }
  for (const d of sys.skyDragons) {
    if (!d.__vqStackPaused) {
      d.__vqStackPaused = d.update;
      d.update = () => {};
    }
    d._clearAll?.();
    d.applyPresence?.(false, true);
  }
  const gl = g.engine.renderer.getContext();
  return {
    level: R.level, hour: +g.state().time.toFixed(2), look: g.state().look, lamps: R.lamps, programs: R.programsSetup, atLoad: R.atLoad,
    vfx: g.state().vfxLights, allies: sys.allies.map((/** @type {any} */ a) => a.cls), buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
  };
}

/**
 * Stage a pack of Sunhallow (its foes back at their homes; the player `d` u south of their
 * middle) and clean the slate.
 * @param {string} [group]
 * @param {{ d?: number }} [o]
 */
export async function stagePack(group = 'pack_smithy', { d = 4.5 } = {}) {
  const foes = VQ().foesOf([group]);
  check(foes.length > 0, `no foe of ${group} in play`);
  return stage(foes, { d, tag: group });
}

/**
 * Stage a wave of the Wyrmspine (`&story=wyrmspine`): VQ.wave walks its trigger, then its foes
 * (every group of it) back at their homes, the player `d` u south of their middle.
 * @param {number} [n]
 * @param {{ d?: number }} [o]
 */
export async function stageWave(n = 4, { d = 4.5 } = {}) {
  const g = G();
  g.engine.manualStep = false;
  const w = await VQ().wave(n);
  g.engine.manualStep = true;
  const foes = VQ().foesOf(VQ().WAVES[n]);
  check(foes.length > 0, `wave ${n}: no foe in play`);
  return { wave: w, ...(await stage(foes, { d, tag: `wave${n}` })) };
}

/**
 * Stage the lair (`&story=lair`, the fight started): Vorthrax held at its home — a phase jump to
 * 1 cancels its move, then no move at all (`boss.force(null)`) —, the player `d` u south of its edge.
 * @param {{ d?: number }} [o]
 */
export async function stageLair({ d = 3 } = {}) {
  const sys = SYS();
  const boss = sys.enemies.find((/** @type {any} */ e) => e.boss && e.alive);
  check(!!boss, 'no Vorthrax');
  return stage([boss], { d: boss.radius + d, tag: 'lair', boss });
}

/**
 * The clean slate (see the module comment) round `foes`: everyone held while it is made, 60
 * frames for the leftovers of the real-time start to end, then the slate made again at the engine
 * clock `T0` with the seeds; 30 frames with nobody acting (the idle draw calls); the staged foes
 * woken, the companions' rules free, the AI on.
 * @param {any[]} foes
 * @param {{ d: number, tag: string, boss?: any }} o
 */
async function stage(foes, { d, tag, boss = null }) {
  const g = G();
  const c = C();
  const sys = SYS();
  S.foes = foes;
  S.boss = boss;
  S.others = sys.enemies.filter((/** @type {any} */ e) => !foes.includes(e) && !e.boss && !sys._hidden.has(e));
  let cx = 0;
  let cz = 0;
  for (const e of foes) {
    cx += e.home.x;
    cz += e.home.z;
  }
  S.cx = cx / foes.length;
  S.cz = cz / foes.length;
  S.px = S.cx;
  S.pz = S.cz + d;
  c.freezeAI(true);
  c.god(true);
  c.allyGod(true);
  c.aim(null);
  c.move(null);
  slate();
  for (const m of sys.allies) g.party.rule(m.id, NEVER);
  // (the leftovers of the real-time start end: the AI's spells, bursts, the sky dragon's fire)
  await run(60);
  const v0 = g.state().vfxLights;
  check(v0.held === 0 && v0.lit === 0, `VFX lights still held / lit before the fight: ${JSON.stringify(v0)}`);
  // the clean slate: the engine clock, the bystanders, the look's clocks, the seeds, everybody on
  // their marks
  const eng = g.engine;
  check(eng.time.elapsed < T0 - 1, `the engine clock is ${eng.time.elapsed.toFixed(1)} s, past the slate's ${T0}`);
  eng.time.elapsed = T0;
  bystanders();
  clocks();
  c.seed(SEED);
  slate();
  sys.look.reset();
  sys.setEngaged(false);
  // the scene's draw calls with nobody acting (the foes held, the heroes waiting)
  await run(30, () => {
    const dc = g.postfx.sceneInfo.calls;
    R.idle.min = Math.min(R.idle.min, dc);
    R.idle.max = Math.max(R.idle.max, dc);
  });
  for (const e of foes) if (!e.boss) c.wake(e.uid);
  for (const m of sys.allies) g.party.rule(m.id, FREE);
  c.freezeAI(false);
  // the plan
  S.frame = 0;
  S.clock = 0;
  S.combo = null;
  S.litN = 0;
  S.skillsHeld = false;
  S.started = true;
  S.queue = plan();
  R.casts.planned = S.queue.length;
  R.stage = { tag, foes: foes.length, kinds: [...new Set(foes.map((e) => e.kind))], at: [+S.cx.toFixed(2), +S.cz.toFixed(2)], player: [+sys.player.position.x.toFixed(2), +sys.player.position.z.toFixed(2)], others: S.others.length, hour: +g.state().time.toFixed(2), camera: cameraNow(), idle: { ...R.idle } };
  return R.stage;
}

/**
 * The villagers and critters back at home, idle, their RNGs from fixed seeds (the siege's panic
 * and cower behaviours run on from there), the far actors' update phase from 0: a villager a
 * story script holds, or one talking, is left as it is.
 */
function bystanders() {
  const g = G();
  for (const n of g.game.npcs ?? []) {
    if (!n.present || n.directed || n.talking) continue;
    n.rng = new n.rng.constructor(`vq-stack:${n.id}`);
    if (n.barkRng) n.barkRng = new n.barkRng.constructor(`vq-stack:bark:${n.id}`);
    n.teleportHome();
    n.target.copy(n.home);
    n.state = 'idle';
    n.timer = 1;
    n._stuck = 0;
    n._lookTimer = 0;
    n._prey = null;
    if (n.festival) {
      n._threatT = 0;
      n._barkT = 5;
      n._spokeT = 0;
    }
    n.facing.set(0, 0, 1);
    n._faceYaw = null;
    n._idle();
  }
  (g.game.critters?.all ?? []).forEach((/** @type {any} */ c, /** @type {number} */ k) => {
    if (c.absent) return;
    c.rng = new c.rng.constructor(`vq-stack:critter:${k}`);
    c.reset();
  });
  // (a big level updates far actors every 4th frame: the phase and the time owed from the slate)
  const th = g.game._throttle;
  if (th) {
    th.frame = 0;
    th.npcDt.fill(0);
  }
  const cr = g.game.critters;
  if (cr) {
    cr._frame = 0;
    cr._acc?.fill(0);
  }
}

/**
 * The look's own clocks and seeds as at the slate, whatever the real-time start ran (each read
 * by a pixel of the measurements): the lamps' flicker (`LightingSystem._clock`), the film grain's
 * seed (`PostFX._time`), the camera shake's noise, the particles' RNG and ring buffers, every
 * looping sprite animation from its first frame.
 */
function clocks() {
  const g = G();
  g.game.lighting._clock = T0;
  g.postfx._time = T0;
  const rig = g.game.rig;
  rig._shakeClock = 0;
  rig._shake.intensity = 0;
  rig._shake.time = rig._shake.duration;
  rig._shake.seed = 0;
  const P = g.game.particles;
  P._rng = new P._rng.constructor(PARTICLE_SEED);
  for (const pool of P._poolList) pool.head = 0;
  for (const s of g.game.spriteManager._sprites) {
    if (s.playing && s._anim && s._anim.loop !== false) s.play(s.animation, { restart: true, speed: s.speed });
  }
}

/**
 * Everyone back on their marks, nothing of a fight left (the `reset` hook's transient state, but
 * the player's level, the boss fight and the level's progress kept).
 */
function slate() {
  const g = G();
  const c = C();
  const sys = SYS();
  const pc = sys.pc;
  if (S.boss) holdBoss(S.boss);
  // the combat's transient state and clocks
  for (const e of sys.enemies) sys._releaseToken(e);
  sys._tokens.melee = 0;
  sys._tokens.ranged = 0;
  sys.projectiles.clear();
  sys._freeMarkersOf(null);
  sys.pickups.clear();
  sys.fx.clear();
  sys.tags.clear();
  sys.playerHits.clear();
  sys.enemyHits.clear();
  sys.allyHits.clear();
  sys._contactN = 0;
  // (no lock; the boss framing of a boss fight kept, its focus on the player again)
  sys.targeting.release();
  sys.targeting.snap();
  sys.stop = 0;
  sys._slow = 0;
  sys.playerScale = 1;
  sys.enemyScale = 1;
  sys._stopVictims.length = 0;
  sys._timers.length = 0;
  sys._wards.length = 0;
  sys.cin.reset();
  sys.clock = 0;
  sys.frame = 0;
  sys.enemyTime = 0;
  sys.stepNo = 1;
  sys.ctx.time = 0;
  sys.ctx.frame = 0;
  // the staged foes at home, fed (their own clock too: a chill's breathing reads it); the others
  // asleep at home
  for (const e of S.foes) {
    if (!e.boss) e.reset(sys.ctx);
    e.hpMax = e.hp = FEED.hp;
    e._barT = -Infinity;
    e._clock = 0;
  }
  for (const e of S.others) {
    if (!e.alive) continue;
    e.reset(sys.ctx);
    e.sleep();
  }
  // the player: no action, no look, cooldowns clear, full, on the mark facing the pack
  pc._endAction();
  pc._clearHeroFx();
  pc.cooldowns.fill(0);
  pc.combo = 0;
  pc.iframes = 0;
  pc.invulnT = 0;
  pc.flashT = 0;
  pc.blink = false;
  pc.winded = false;
  pc.spDelay = 0;
  pc.draughtCd = 0;
  pc.perfectCd = 0;
  c.setPlayer({ hp: 1e6, mp: 1e6, sp: 1e6 });
  g.teleport(S.px, S.pz);
  sys.player.facing.set(0, 0, -1);
  // the companions: reset (their looks, cooldowns, RNGs from the seed), on their marks
  for (const a of sys.allies) a.reset();
  place();
  // the camera: the game's
  const rig = g.game.rig;
  rig.setAngles(0, g.game.camera.pitch);
  rig.distanceTarget = g.game.camera.distance;
  rig.snap();
  g.engine.camera.updateMatrixWorld(true);
  g.postfx.setFocus(g.game._playerFocusDistance(), true);
}

/**
 * Vorthrax held for the stack: back at its home, a phase jump to 1 (its move cancelled, engaged),
 * no move at all (`boss.force(null)`), its brain's clocks, odometer and shadow as at its
 * awakening, its own clock, hit flash, poise and lift zeroed, facing the party (its fight, its bar
 * and the boss framing stay).
 * @param {any} e
 */
function holdBoss(e) {
  const c = C();
  c.place(e.uid, e.home.x, e.home.z);
  c.bossPhase(1);
  c.boss.force(null);
  e.hitFlash = 0;
  e._clock = 0;
  e.t = 0;
  e.poise = e.poiseMax;
  e.lift = 0;
  e.facing.x = 0;
  e.facing.z = 1;
  const ai = e.ai;
  if (ai) {
    const fresh = { own: false, col: -1, row: -1, side: 'left', clock: 0, phaseT: 0, walk: 0, stepFr: -1, stall: 0, offT: 0, beatT: 0, awayT: 0, lobT: 0, ascend: 0, lavaT: 0, spitT: 0, trans: 0, sh: 0, sa: 0, sscale: 1 };
    for (const [k, v] of Object.entries(fresh)) if (k in ai) ai[k] = v;
    if ('sx' in ai) {
      ai.sx = e.position.x;
      ai.sz = e.position.z;
    }
  }
  e._writeFlash();
}

/** The companions' marks round the player: Lyra right, Seraphine left, Brannoc in front. */
function place() {
  const P = SYS().player.position;
  mem('lyra').placeAt(P.x + 1.8, P.z + 0.4);
  mem('seraphine').placeAt(P.x - 1.8, P.z + 0.6);
  mem('brannoc').placeAt(P.x - 0.6, P.z - 1.6);
}

/** The forced casts of `PLAN`, by their frame on the fight's combat clock. */
function plan() {
  /** @type {{ ft: number, who: string, move: string, volley: number, payoff: boolean, done: boolean }[]} */
  const q = [];
  PLAN.volleys.forEach((v, k) => {
    const P = v.at + PLAN.LEAD;
    for (const who of HEROES) q.push({ ft: P - PAYOFF[v[who]], who, move: v[who], volley: k, payoff: true, done: false });
    const next = PLAN.volleys[k + 1]?.at ?? PLAN.END;
    const fill = PLAN.fillers[k];
    for (const who of HEROES) {
      fill[who].forEach((move, i) => {
        const ft = P + PLAN.HOLD + PLAN.STAGGER[who] + i * PLAN.GAP;
        if (ft < next - 4) q.push({ ft, who, move, volley: k, payoff: false, done: false });
      });
    }
  });
  // (stable: a volley's casts on one frame in the heroes' order)
  return q.sort((a, b) => a.ft - b.ft);
}

// ------------------------------------------------------------------------------------------------
// Casting
// ------------------------------------------------------------------------------------------------

/** A companion's MP topped up, its cooldowns cleared. @param {any} a */
function topUp(a) {
  a.mp = a.mpMax;
  a.skillCd = a.skill2Cd = a.gapCd = a.atkCd = a.healCd = a.reviveCd = 0;
}

/**
 * A companion's move now (its running move ended first). Area spells aim at the staged foe
 * nearest the pack's middle; a caster farther than 8 u from it, or Brannoc farther than 2.2 u from
 * his, is put back on the mark first.
 * @param {string} who @param {string} move
 */
function castMember(who, move) {
  const g = G();
  const c = C();
  const sys = SYS();
  const a = mem(who);
  if (!a || a.down || a.gone) return false;
  const M = middle();
  const t = nearest(M.x, M.z);
  if (!t) return false;
  if (a.action) a._endAction();
  topUp(a);
  const P = sys.player.position;
  if (who !== 'brannoc' && Math.hypot(a.position.x - t.position.x, a.position.z - t.position.z) > 8) {
    if (who === 'lyra') a.placeAt(P.x + 1.8, P.z + 0.4);
    else a.placeAt(P.x - 1.8, P.z + 0.6);
  }
  if (who === 'seraphine') {
    if (move === 'bolt') a._startShot(t);
    else if (move === 'judgement') a._startHeroSkill(t, 'skill');
    else if (move === 'sanctuary') {
      a._spellAt.x = (P.x + M.x) / 2;
      a._spellAt.z = (P.z + M.z) / 2;
      a._startHeroSkill(null, 'skill2');
    } else if (move === 'mend') {
      c.setPlayer({ hp: 60 });
      a._healWho = 'player';
      a._startMend();
    } else fail(`unknown move seraphine:${move}`);
  } else if (who === 'lyra') {
    if (move === 'lance') a._startShot(t);
    else if (move === 'blizzard') a._startHeroSkill(t, 'skill');
    else if (move === 'tomb') a._startHeroSkill(t, 'skill2');
    else fail(`unknown move lyra:${move}`);
  } else if (who === 'brannoc') {
    let n = nearest(a.position.x, a.position.z);
    const reach = n.boss ? n.radius + 1.4 : 2.2;
    if (Math.hypot(a.position.x - n.position.x, a.position.z - n.position.z) > reach) {
      const dx = P.x - n.position.x;
      const dz = P.z - n.position.z;
      const l = Math.hypot(dx, dz) || 1;
      const r = n.boss ? n.radius + 1.2 : 1.6;
      a.placeAt(n.position.x + (dx / l) * r, n.position.z + (dz / l) * r);
      n = nearest(a.position.x, a.position.z);
    }
    a._face(n.position.x, n.position.z);
    if (move === 'bash' || move === 'mace') a._startMelee(n, move === 'bash' ? 0 : 1);
    else if (move === 'bulwark') a._startHeroSkill(n, 'skill');
    else if (move === 'earthshatter') a._startHeroSkill(n, 'skill2');
    else fail(`unknown move brannoc:${move}`);
  }
  g.game.ui.banner.hide();
  return !!a.action;
}

/** Aldric's move now (his running action ended first; aimed at the pack's middle). @param {string} move */
function castAldric(move) {
  const c = C();
  const sys = SYS();
  const pc = sys.pc;
  if (!pc.alive) return false;
  if (pc.action) pc._endAction();
  pc.cooldowns.fill(0);
  c.setPlayer({ mp: 1e6 });
  const M = middle();
  c.aim(M.x, M.z);
  const P = sys.player.position;
  const dx = M.x - P.x;
  const dz = M.z - P.z;
  const l = Math.hypot(dx, dz) || 1;
  sys.player.facing.set(dx / l, 0, dz / l);
  S.combo = null;
  if (move === 'combo') {
    c.press('attack');
    S.combo = { k: 1 };
  } else if (ACT[move]) c.press(ACT[move]);
  else fail(`unknown move aldric:${move}`);
  return true;
}

/** The combo pressed through: A2 at A1's f14, A3 at A2's f14. */
function comboStep() {
  const cb = S.combo;
  if (!cb) return;
  const pc = SYS().pc;
  if (pc.action !== 'attack') {
    if (pc.action !== null) S.combo = null;
    return;
  }
  if (pc.combo === cb.k && pc.frame >= 14 && cb.k < 3) {
    C().press('attack');
    cb.k++;
  }
  if (cb.k >= 3 && pc.combo === 3) S.combo = null;
}

/** The forced casts due now. */
function castDue() {
  const ft = Math.floor(S.clock * 60 + 1e-6);
  for (const q of S.queue) {
    if (q.done || q.ft > ft) continue;
    q.done = true;
    const ok = q.who === 'aldric' ? castAldric(q.move) : castMember(q.who, q.move);
    const by = (R.casts.by[q.who] ??= {});
    if (ok) {
      R.casts.started++;
      by[q.move] = (by[q.move] ?? 0) + 1;
    } else R.casts.missed.push(`${q.who}:${q.move}@${q.ft}`);
    if (q.payoff) volleyRec(q.volley).cast[q.who] = ft;
  }
}

/** The record of volley `k` (its payoff frame, casts, each hero's field-light peak). @param {number} k */
function volleyRec(k) {
  return (R.volleys[k] ??= { volley: k + 1, moves: { ...PLAN.volleys[k] }, P: PLAN.volleys[k].at + PLAN.LEAD, cast: {}, atP: {}, peaks: {}, spread: null });
}

// ------------------------------------------------------------------------------------------------
// The fight
// ------------------------------------------------------------------------------------------------

/**
 * Run the staged fight on (the game camera back first, after a zoom): the AI on, the forced casts
 * as planned, per frame the peaks (quads, draw calls, lights held / lit), the point lights every
 * 30th frame, white per layer on every 2nd frame with ≥ 3 VFX lights lit; stops at volley `to`'s
 * payoff frame (1, 2, 3: the moment measured, held for the screenshots) or at the plan's end.
 * @param {{ to?: number|'end' }} [o]
 */
export async function fight({ to = 'end' } = {}) {
  check(S.started, 'stage first');
  restoreCamera();
  const g = G();
  const sys = SYS();
  const eng = g.engine;
  check(to === 'end' || (to >= 1 && to <= PLAN.volleys.length && to > R.moments.length), `fight: no volley ${to} ahead`);
  const t0 = performance.now();
  let stopped = false;
  for (let i = 0; ; i++) {
    check(S.frame < PLAN.END * 3, `the fight's combat clock stalled: ${S.clock.toFixed(2)} s after ${S.frame} frames`);
    // the staged foes fed; the others asleep; the companions' own skills held while a volley
    // lands (else the AI's next spell takes over a volley spell's light); the casts due; the combo
    // pressed through
    for (const e of S.foes) if (e.alive && e.hp < FEED.low) e.hp = FEED.hp;
    keepAsleep();
    const ft0 = Math.floor(S.clock * 60 + 1e-6);
    const hold = PLAN.volleys.some((v) => ft0 >= v.at && ft0 < v.at + PLAN.LEAD + PLAN.HOLD);
    if (hold !== S.skillsHeld) {
      for (const m of sys.allies) g.party.rule(m.id, { skills: hold ? 'never' : 'free' });
      S.skillsHeld = hold;
    }
    castDue();
    comboStep();
    eng.step(1 / 60);
    S.frame++;
    S.clock += sys._advanced;
    const ft = Math.floor(S.clock * 60 + 1e-6);
    if (g.game.busy) R.busyFrames++;
    // peaks
    const n = sys.quads.count;
    if (n > R.peak.quads) {
      R.peak.quads = n;
      R.peak.quadsAt = ft;
      R.peak.quadsParts = {
        aldric: sys.pc.hfx?.count ?? 0,
        lyra: mem('lyra').heroInfo().quads, seraphine: mem('seraphine').heroInfo().quads, brannoc: mem('brannoc').heroInfo().quads,
        free: sys.quads.capacity - n,
      };
    }
    const dc = g.postfx.sceneInfo.calls;
    if (dc > R.peak.draws) {
      R.peak.draws = dc;
      R.peak.drawsAt = ft;
    }
    R.peak.blades = Math.max(R.peak.blades, sys.sword.blades.count);
    R.peak.spikes = Math.max(R.peak.spikes, sys.earth.spikes.count);
    R.peak.crystals = Math.max(R.peak.crystals, sys.ice.info().crystals);
    R.peak.dome = R.peak.dome || !!sys.earth.dome.shown;
    const L = sampleLights();
    // each volley's field-light peaks round its payoff frame (the payoffs' spread)
    PLAN.volleys.forEach((v, k) => {
      const P = v.at + PLAN.LEAD;
      if (ft < P - PEAK_WINDOW || ft > P + PEAK_WINDOW) return;
      const V = volleyRec(k);
      for (const o of L.on) {
        if (o.minor) continue;
        const p = V.peaks[o.who];
        if (!p || o.I > p.I) V.peaks[o.who] = { ft, I: +o.I.toFixed(2) };
        if (ft === P) V.atP[o.who] = Math.max(V.atP[o.who] ?? 0, +o.I.toFixed(2));
      }
    });
    if (S.frame % 30 === 0) lightsNow(`frame ${S.frame}`);
    // the stacked frames: white per layer
    if (L.lit >= 3 && S.litN++ % 2 === 0) R.samples.push({ ft, frame: S.frame, volley: volleyOf(ft), lit: L.on.map((o) => `${o.who}${o.minor ? ':m' : ''} ${o.I.toFixed(2)}`), ...layers() });
    // the next volley's payoff frame: the moment
    const k = R.moments.length;
    if (k < PLAN.volleys.length && ft >= PLAN.volleys[k].at + PLAN.LEAD) {
      lightsNow(`volley ${k + 1}`);
      R.moments.push({ volley: k + 1, ft, frame: S.frame, lit: L.on.map((o) => `${o.who}${o.minor ? ':m' : ''} ${o.I.toFixed(2)}`), state: stateNow(), game: layers() });
      if (to === k + 1) {
        stopped = true;
        break;
      }
    }
    if (ft >= PLAN.END) break;
    if (i % 30 === 29) await tick();
  }
  if (!stopped) {
    for (const V of R.volleys) if (V) spreadOf(V);
    checkFight();
  }
  const ms = Math.round(performance.now() - t0);
  const m = R.moments[R.moments.length - 1];
  return {
    to, frame: S.frame, ft: Math.floor(S.clock * 60 + 1e-6), ms, moment: stopped ? m : null,
    peak: summaryPeak(), lights: { held: R.peak.held, lit: R.peak.lit }, casts: { planned: R.casts.planned, started: R.casts.started, missed: R.casts.missed },
  };
}

/**
 * Measure `PAYOFF` (a run of its own, after a staging, instead of `fight`; re-run it when a hero's
 * timing changes): the foes' AI frozen, the companions holding back, each move cast alone once
 * all is quiet; the frames on the combat clock from its cast to the peak of its caster's field
 * light, and that peak.
 * @param {string[]} [moves]
 */
export async function calibrate(moves = ['judgement', 'tomb', 'blizzard', 'earthshatter', 'bulwark', 'skyfall', 'tempest', 'fang']) {
  check(S.started, 'stage first');
  const g = G();
  const sys = SYS();
  C().freezeAI(true);
  for (const m of sys.allies) g.party.rule(m.id, NEVER);
  /** @type {Record<string, string>} */
  const WHO = { judgement: 'seraphine', tomb: 'lyra', blizzard: 'lyra', earthshatter: 'brannoc', bulwark: 'brannoc', skyfall: 'aldric', tempest: 'aldric', fang: 'aldric' };
  /** @type {Record<string, any>} */
  const out = {};
  for (const move of moves) {
    await run(400, () => g.game.vfxLights.held === 0 && !sys.pc.action && sys.allies.every((/** @type {any} */ a) => !a.action));
    await run(20);
    const who = WHO[move];
    let clock = 0;
    /** @type {number[]} its field light by combat frame */
    const I = [];
    if (who === 'aldric') castAldric(move);
    else castMember(who, move);
    for (let i = 0; i < 200; i++) {
      keepAsleep();
      comboStep();
      g.engine.step(1 / 60);
      clock += sys._advanced;
      const f = Math.floor(clock * 60 + 1e-6);
      for (const o of sampleLights().on) if (o.who === who && !o.minor) I[f] = Math.max(I[f] ?? 0, o.I);
      if (i % 30 === 29) await tick();
    }
    // (the light's beats: its local maxima, the brightest first)
    const at = (/** @type {number} */ f) => I[f] ?? 0;
    const beats = [];
    for (let f = 0; f < I.length; f++) if (at(f) > 0.05 && at(f) >= at(f - 1) && at(f) > at(f + 1)) beats.push({ f, I: +at(f).toFixed(2) });
    beats.sort((a, b) => b.I - a.I);
    out[move] = { who, plan: PAYOFF[move], atPlan: +at(PAYOFF[move]).toFixed(2), beats: beats.slice(0, 4) };
  }
  return out;
}

/** Which volley a frame belongs to (1-based; 0 before the first payoff window). @param {number} ft */
function volleyOf(ft) {
  let k = 0;
  PLAN.volleys.forEach((v, i) => { if (ft >= v.at) k = i + 1; });
  return k;
}

/** A volley's payoff spread: the frames of the four heroes' field-light peaks. @param {any} V */
function spreadOf(V) {
  const f = HEROES.map((w) => V.peaks[w]?.ft).filter((x) => x !== undefined);
  V.spread = f.length ? Math.max(...f) - Math.min(...f) : null;
  V.lit = f.length;
}

/** The fight's asserted invariants (after its last frame). */
function checkFight() {
  for (const who of Object.keys(R.asks)) check(R.asks[who].fieldRefused === 0, `${who}: a field light was refused: ${JSON.stringify(R.asks[who])}`);
  check(R.pl.bad.length === 0, `point lights off the lamps + ${VFX}: ${JSON.stringify(R.pl.bad)}`);
  check(R.peak.quads < LIMIT.quads, `the FX batch peaked at ${R.peak.quads} quads (≥ ${LIMIT.quads}): ${JSON.stringify(R.peak.quadsParts)}`);
  check(R.peak.draws <= LIMIT.draws, `draw calls peaked at ${R.peak.draws} (> ${LIMIT.draws})`);
  check(R.busyFrames === 0, `a story run held the player for ${R.busyFrames} frames of the fight`);
  check(R.casts.missed.length === 0, `forced casts that did not start: ${R.casts.missed.join(', ')}`);
  for (const who of HEROES) check((R.asks[who]?.field ?? 0) > 0, `${who} never asked for a field light`);
}

/** The peaks, rounded for the report. */
function summaryPeak() {
  return { ...R.peak, capacity: SYS().quads.capacity, idle: { min: R.idle.min, max: R.idle.max } };
}

/** The look now (counts) for a moment's record. */
function stateNow() {
  const sys = SYS();
  return {
    quads: sys.quads.count, blades: sys.sword.blades.count, spikes: sys.earth.spikes.count, dome: !!sys.earth.dome.shown, crystals: sys.ice.info().crystals,
    frost: sys.ice.info().frost, flashing: sys.enemies.filter((/** @type {any} */ e) => e.alive && e.hitFlash > 0).length,
    vfx: G().state().vfxLights, draws: G().postfx.sceneInfo.calls, camera: cameraNow(),
    members: sys.allies.map((/** @type {any} */ a) => `${a.id}:${a.move ?? a.action ?? '-'}:${a.heroInfo().quads}q`), aldric: `${sys.pc.action ?? '-'}:${sys.pc.frame}`,
  };
}

// ------------------------------------------------------------------------------------------------
// White by layer
// ------------------------------------------------------------------------------------------------

/** The fight box (top-left origin, clipped to the drawing buffer) round the pack's middle now. */
function box() {
  const g = G();
  const gl = g.engine.renderer.getContext();
  const W = gl.drawingBufferWidth;
  const H = gl.drawingBufferHeight;
  const cam = g.engine.camera;
  cam.updateMatrixWorld(true);
  const M = middle();
  const v = cam.position.clone().set(M.x, SYS().groundAt(M.x, M.z) + BOX.dy, M.z).project(cam);
  const px = (v.x * 0.5 + 0.5) * W;
  const py = (1 - (v.y * 0.5 + 0.5)) * H;
  const bw = Math.round(W * BOX.w);
  const bh = Math.round(H * BOX.h);
  const x0 = Math.max(0, Math.round(px - bw / 2));
  const y0 = Math.max(0, Math.round(py - bh / 2));
  const x1 = Math.min(W, Math.round(px - bw / 2) + bw);
  const y1 = Math.min(H, Math.round(py - bh / 2) + bh);
  return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0), W, H };
}

/** @type {Uint8Array|null} */
let _buf = null;
/**
 * The frame drawn again and the box read: [white235, white215] in % of the box.
 * @param {{ x: number, y: number, w: number, h: number, H: number }} b
 */
function white(b) {
  const g = G();
  g.engine.redraw();
  const gl = g.engine.renderer.getContext();
  const n = b.w * b.h;
  if (!n) return [0, 0];
  if (!_buf || _buf.length < n * 4) _buf = new Uint8Array(n * 4);
  gl.readPixels(b.x, b.H - b.y - b.h, b.w, b.h, gl.RGBA, gl.UNSIGNED_BYTE, _buf);
  let w235 = 0;
  let w215 = 0;
  for (let i = 0; i < n * 4; i += 4) {
    const lo = Math.min(_buf[i], _buf[i + 1], _buf[i + 2]);
    if (lo >= 235) w235++;
    if (lo >= 215) w215++;
  }
  return [+(100 * w235 / n).toFixed(2), +(100 * w215 / n).toFixed(2)];
}

/**
 * White in the fight box by layer, the frame held (redrawn four times, then as it was): `all`,
 * `lightsOff` (the 4 VFX lights at 0), `hitFlashOff` (each foe with a hit flash drawn without it:
 * `_writeFlash` with its `hitFlash` at 0 — an ice shell, a chill, a wind-up stay), `bothOff`; each
 * [white235, white215]. `flashing`: the foes with a hit flash.
 */
export function layers() {
  const g = G();
  const sys = SYS();
  const b = box();
  const hs = g.game.vfxLights.handles;
  const I = hs.map((/** @type {any} */ h) => h.light.intensity);
  const lights = (/** @type {boolean} */ off) => hs.forEach((/** @type {any} */ h, /** @type {number} */ k) => { h.light.intensity = off ? 0 : I[k]; });
  const flashed = sys.enemies.filter((/** @type {any} */ e) => e.alive && e.hitFlash > 0);
  const hf = flashed.map((/** @type {any} */ e) => e.hitFlash);
  const flash = (/** @type {boolean} */ off) => flashed.forEach((/** @type {any} */ e, /** @type {number} */ k) => {
    e.hitFlash = off ? 0 : hf[k];
    e._writeFlash();
  });
  const all = white(b);
  lights(true);
  const lightsOff = white(b);
  lights(false);
  flash(true);
  const hitFlashOff = white(b);
  lights(true);
  const bothOff = white(b);
  lights(false);
  flash(false);
  g.engine.redraw();
  return { all, lightsOff, hitFlashOff, bothOff, flashing: flashed.length, box: [b.x, b.y, b.w, b.h] };
}

// ------------------------------------------------------------------------------------------------
// Cameras
// ------------------------------------------------------------------------------------------------

function cameraNow() {
  const rig = G().game.rig;
  return { distance: +rig.distance.toFixed(2), pitch: +(rig.pitch * 180 / Math.PI).toFixed(1), yaw: +(rig.yaw * 180 / Math.PI).toFixed(1) };
}

/**
 * The held moment at camera distance `dist`, the camera's focus `share` of the way from the
 * player to the pack's middle (the lock-on's framing: the stack in the frame; the style review's
 * stills), the DOF on the player: white by layer there. The camera stays (for the screenshot)
 * until `fight()` or `gameCamera()` puts the game's back exactly as it was.
 * @param {number} [dist]
 * @param {number} [share]
 */
export function zoom(dist = 15, share = 0.35) {
  check(R.moments.length > 0, 'zoom: no moment held');
  const g = G();
  const rig = g.game.rig;
  if (!S.saved) {
    S.saved = {
      target: rig.target, hasPrev: rig._hasPrev, prev: rig._prevTarget.clone(), focus: rig.focusPoint.clone(), look: rig.lookOffset.clone(), vel: rig.velocity.clone(),
      distance: rig.distance, distanceTarget: rig.distanceTarget, minDistance: rig.minDistance, dof: g.postfx.settings.dof.focusDistance, dofTarget: g.postfx._focusTarget,
    };
  }
  const P = SYS().player.position;
  const M = middle();
  const f = rig.focusPoint.clone();
  f.x = P.x + (M.x - P.x) * share;
  f.z = P.z + (M.z - P.z) * share;
  f.y = SYS().groundAt(f.x, f.z) + 0.9;
  rig.setTarget(f);
  rig.minDistance = Math.min(S.saved.minDistance, dist);
  rig.distanceTarget = dist;
  rig.snap();
  // (the world labels — bars, numbers — are placed by the frame's update, so they would stand
  // where the game camera put them: hidden while zoomed)
  if (!document.getElementById('vq-stack-zoom')) {
    const st = document.createElement('style');
    st.id = 'vq-stack-zoom';
    st.textContent = '.lu-worldfx, .lu-ebar, .lu-edge { display: none !important; }';
    document.head.append(st);
  }
  g.engine.camera.updateMatrixWorld(true);
  g.postfx.setFocus(g.game._playerFocusDistance(), true);
  const m = R.moments[R.moments.length - 1];
  const key = `z${dist}`;
  m[key] = { ...layers(), camera: cameraNow() };
  return { volley: m.volley, ft: m.ft, [key]: m[key] };
}

/** Back to the game's camera after a zoom, exactly as it was. */
export function gameCamera() {
  restoreCamera();
  G().engine.redraw();
  return cameraNow();
}

function restoreCamera() {
  const s = S.saved;
  if (!s) return;
  const g = G();
  const rig = g.game.rig;
  rig.setTarget(s.target);
  rig._hasPrev = s.hasPrev;
  rig._prevTarget.copy(s.prev);
  rig.focusPoint.copy(s.focus);
  rig.lookOffset.copy(s.look);
  rig.velocity.copy(s.vel);
  rig.minDistance = s.minDistance;
  rig.distanceTarget = s.distanceTarget;
  rig.distance = s.distance;
  rig._apply(0);
  g.postfx.settings.dof.focusDistance = s.dof;
  g.postfx._focusTarget = s.dofTarget;
  document.getElementById('vq-stack-zoom')?.remove();
  S.saved = null;
}

// ------------------------------------------------------------------------------------------------
// After the fight
// ------------------------------------------------------------------------------------------------

/**
 * After the fight: no forced cast, the companions' rules 'never', the foes' AI frozen, `frames`
 * frames to let every effect end; then the checks — every VFX light held 0 / lit 0, the point
 * lights the lamps + 4, the programs = at load. The looks' leftovers are reported (an ice shell
 * holds on a foe whose AI, and so its freeze, is frozen: the hero suites check the looks' ends).
 * @param {number} [frames]
 */
export async function settle(frames = 600) {
  const g = G();
  const c = C();
  const sys = SYS();
  restoreCamera();
  S.queue = [];
  S.combo = null;
  for (const m of sys.allies) g.party.rule(m.id, NEVER);
  c.freezeAI(true);
  c.aim(null);
  await run(frames);
  const v = g.state().vfxLights;
  const lights = lightsNow('settled');
  const looks = {
    sword: sys.sword.info(), blades: sys.sword.blades.count, holy: sys.holy.info(), earth: sys.earth.info(), ice: sys.ice.info(),
    hfx: sys.pc.hfx?.count ?? 0, quads: sys.quads.count, members: sys.allies.map((/** @type {any} */ a) => ({ id: a.id, quads: a.heroInfo().quads, fields: a.heroInfo().fields })),
  };
  const programs = g.engine.renderer.info.programs.length;
  R.settled = { vfx: v, lights, looks, programs, atLoad: R.atLoad };
  check(v.held === 0 && v.lit === 0, `VFX lights still held / lit after settling: ${JSON.stringify(v)}`);
  check(programs === R.atLoad, `programs: ${programs} after the fight, ${R.atLoad} at load`);
  return R.settled;
}

/**
 * The run's report, its invariants asserted again: per hero the light asks (field / minor, given
 * / refused, a minor's light taken over) and the most lights held at once; the peaks; the point
 * lights' checks; the payoffs' spread per volley; white by layer on the stacked frames (means,
 * maxima, the top 5 by `all`) and at each volley's payoff (game camera, zoom 15).
 */
export function report() {
  check(!!R.settled, 'settle first');
  checkFight();
  for (const V of R.volleys) if (V) spreadOf(V);
  const n = R.samples.length;
  const keys = ['all', 'lightsOff', 'hitFlashOff', 'bothOff'];
  /** @param {(s: any) => number} f */
  const mean = (f) => +(R.samples.reduce((s, x) => s + f(x), 0) / Math.max(1, n)).toFixed(3);
  /** @param {(s: any) => number} f */
  const max = (f) => +Math.max(0, ...R.samples.map(f)).toFixed(2);
  const stacked = {
    samples: n,
    mean: Object.fromEntries(keys.map((k) => [k, [mean((s) => s[k][0]), mean((s) => s[k][1])]])),
    max: Object.fromEntries(keys.map((k) => [k, [max((s) => s[k][0]), max((s) => s[k][1])]])),
    share: {
      lights: mean((s) => s.all[0] - s.lightsOff[0]),
      lightsFlashOff: mean((s) => s.hitFlashOff[0] - s.bothOff[0]),
      hitFlash: mean((s) => s.all[0] - s.hitFlashOff[0]),
    },
    top: [...R.samples].sort((a, b) => b.all[0] - a.all[0]).slice(0, 5),
  };
  return {
    level: R.level, stage: R.stage, seed: SEED, t0: T0,
    asks: R.asks, maxField: R.maxField, maxMinor: R.maxMinor,
    pointLights: { checks: R.pl.checks, bad: R.pl.bad, expected: R.lamps + VFX },
    peak: summaryPeak(), settled: R.settled, busyFrames: R.busyFrames,
    casts: R.casts, volleys: R.volleys,
    white: { stacked, moments: R.moments.map((m) => ({ volley: m.volley, ft: m.ft, lit: m.lit, game: m.game, z15: m.z15 ?? null, state: m.state })) },
  };
}

/** The white numbers alone, compact (one line per layer and moment, for comparing runs). */
export function whiteBrief() {
  const r = report();
  const L = (/** @type {any} */ x) => (x ? `all ${x.all.join('/')} · lights off ${x.lightsOff.join('/')} · hit flash off ${x.hitFlashOff.join('/')} · both off ${x.bothOff.join('/')} (flashing ${x.flashing})` : '-');
  return {
    stacked: { samples: r.white.stacked.samples, mean: r.white.stacked.mean, max: r.white.stacked.max, share: r.white.stacked.share },
    moments: r.white.moments.map((m) => ({ volley: m.volley, ft: m.ft, game: L(m.game), z15: L(m.z15) })),
    spread: r.volleys.map((v) => ({ volley: v.volley, P: v.P, spread: v.spread, atP: v.atP, peaks: v.peaks })),
  };
}

/** Back to real-time stepping, the AI, the god modes off, the sky dragons flying again. */
export function release() {
  const g = G();
  const c = C();
  restoreCamera();
  g.engine.manualStep = false;
  c.freezeAI(false);
  c.god(false);
  c.allyGod(false);
  c.aim(null);
  for (const d of SYS()?.skyDragons ?? []) {
    if (!d.__vqStackPaused) continue;
    d.update = d.__vqStackPaused;
    d.__vqStackPaused = null;
  }
  return true;
}
