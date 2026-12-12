/**
 * Field probes of the foes of The Bells of Evermere (review EV-23): the regions' **real** packs on
 * the campaign's own levels — started from a story preset (`?campaign=bells-of-evermere&autostart=1
 * &new=1&story=<preset>`), the party the preset gives, the player at the curve's level (D6) — fought
 * by a fixed-step bot that plays like the review's real-key player (`.check/rv-play/ev/play.mjs`
 * `fight`): it locks on (so it walks, as a locked-on player does), closes to 1.7 u of its target
 * (round by the walk grid when the target stands on another level: a ledge, the stair's foot),
 * swings every 14 frames in reach, decides every 6 frames (a player's tenth of a second), uses Peal /
 * Toll / Carillon by the same rules and drinks under 35 %; **careful** dodges 60 % of the wind-ups it
 * sees within 5.5 u (seeded), **careless** never does. Scripts: `sandbox/foes_ev.field.*.json`.
 *
 *   npm run check -- --page=game.html "--query=campaign=bells-of-evermere&autostart=1&new=1&story=waking-chimes" --out=foes_field_bw --fps=0 --wait=0 --strict --script=sandbox/foes_ev.field.bw.json
 *   npm run check -- --page=game.html "--query=campaign=bells-of-evermere&autostart=1&new=1&story=tides-gullet" --out=foes_field_sc --fps=0 --wait=0 --strict --script=sandbox/foes_ev.field.sc.json
 *   npm run check -- --page=game.html "--query=campaign=bells-of-evermere&autostart=1&new=1&story=harvest" --out=foes_field_af --fps=0 --wait=0 --strict --script=sandbox/foes_ev.field.af.json
 *   npm run check -- --page=game.html "--query=campaign=bells-of-evermere&autostart=1&new=1&story=rest" --out=foes_field_rh --fps=0 --wait=0 --strict --script=sandbox/foes_ev.field.rh.json
 *
 * Each pack is fought three times a bot (seeds 1–3); the Blossomwood script also runs `fieldCut`
 * (the roots' wolves cut off from the player on a ledge and across the stream).
 *
 * The engine steps by hand from `fieldReady()` on (1/60 s a frame), so a probe repeats frame for
 * frame. A failed check throws (a page error). Nothing here is part of the game.
 */
import { run, foes } from './foes_ev.js';

/** @import { Enemy } from '../src/game/combat/Enemy.js' */

const G = () => window.__game;
const C = () => window.__game.combat;
const SYS = () => window.__game.game.combat;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** @param {boolean} ok @param {string} msg @param {unknown} [detail] */
function check(ok, msg, detail) {
  if (!ok) throw new Error(`[foes_ev_field] ${msg}${detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`);
}

/**
 * The packs: the story preset whose level holds them, the player's level there (the curve,
 * EVERMERE_CAMPAIGN.md §3 and D6), the groups that fight together, where the player comes from.
 * `ref`: a Hushguard pack measured beside the wolves (the review's 13–24 s).
 * @type {Readonly<Record<string, { preset: string, level: number, groups: string[], from: [number, number], note: string, ref?: boolean }>>}
 */
export const FIELD = Object.freeze({
  camp: { preset: 'waking-chimes', level: 3, groups: ['bw_wolves_camp'], from: [33.6, 93], note: 'the Blossomwood camp: three wolves (Lv 3)' },
  valley: { preset: 'waking-chimes', level: 4, groups: ['bw_wolves_valley'], from: [36.6, 69], note: 'the Blossomwood valley: four wolves (Lv 4)' },
  roots: { preset: 'waking-chimes', level: 4, groups: ['bw_wolves_roots', 'bw_guards_roots'], from: [9, 55.5], note: 'the Blossomwood roots: two wolves and two Hushguard (Lv 4), down the stair' },
  ravine: { preset: 'waking-chimes', level: 3, groups: ['bw_guards_ravine'], from: [54.4, 88], note: 'the Blossomwood ravine: two Hushguard (Lv 3)', ref: true },
  beach: { preset: 'tides-gullet', level: 6, groups: ['sc_wolves_beach'], from: [91, 37.5], note: 'the Saltcombe beach: three wolves (Lv 6)' },
  check: { preset: 'tides-gullet', level: 7, groups: ['sc_check_wolves', 'sc_check_guards'], from: [91, 32], note: 'the Saltcombe check: two wolves and two Hushguard (Lv 7)' },
  quay: { preset: 'tides-gullet', level: 6, groups: ['sc_guards_quay'], from: [36.6, 22], note: 'the Saltcombe quay: two Hushguard (Lv 5)', ref: true },
  farm: { preset: 'harvest', level: 8, groups: ['af_wolves_farm'], from: [24, 77], note: 'the Amberfield farm: three wolves (Lv 7)' },
  shore: { preset: 'rest', level: 10, groups: ['rh_shore_wolves'], from: [35, 98.5], note: 'the Rimeholt shore: four wolves (Lv 9)' },
});

/**
 * Wait for the campaign's level and its arrival scene (answered and skipped), then step by hand.
 * @param {number} [ms]
 */
export async function fieldReady(ms = 120000) {
  const t0 = performance.now();
  while (!(window.__game?.game?.combat && window.__luminati?.loadMs && !document.getElementById('loading'))) {
    check(performance.now() - t0 < ms, 'the level did not load');
    await sleep(100);
  }
  const g = G();
  g.story?.auto(true);
  // the arrival's scenes: skipped until the player has the screen
  for (let quiet = 0; quiet < 10;) {
    check(performance.now() - t0 < ms, 'a scene kept the player');
    if (g.game.busy) {
      quiet = 0;
      g.story?.skip();
    } else quiet++;
    await sleep(100);
  }
  g.engine.manualStep = true;
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  for (let i = 0; i < 10; i++) g.engine.step(1 / 60);
  return {
    level: g.game.level.name, kit: SYS().pc.kit.id, party: SYS().allies.map((a) => `${a.id}:${a.cls}`),
    enemies: SYS().enemies.length, programs: C().stats().programs,
  };
}

/**
 * The cut-off check (review EV-23: the Blossomwood roots' wolves "fought from across the stream and
 * on the stair"): the player stands still (god mode) where the roots' wolves cannot fight it from
 * their ring — `ledge`: on the plateau's edge right above them (the stair 1–3 u west); `bank`: across
 * the stream (no crossing while the drift is not there) — and the pack is woken. A wolf **stalls**
 * while it is engaged within 5.5 u of the player, cut off from it (more than a step up or down, or
 * the walk grid's straight way shut) and has moved less than 0.5 u in the last second. Before the
 * fix the pack stood at the cliff's foot / on the far bank the whole time; now every wolf comes round
 * by the walk grid or gives up and goes home: no stall over 1 s.
 * @param {'ledge'|'bank'} where @param {{ seconds?: number }} [o]
 */
export async function fieldCut(where, { seconds = 10 } = {}) {
  const at = where === 'ledge' ? [11.5, 56.4] : [22.8, 61.4];
  const c = C();
  const sys = SYS();
  const g = G();
  const list = foes('bw_wolves_roots');
  check(list.length === 2, 'the roots\' two wolves', list.length);
  c.seed(1);
  c.reset();
  c.freezeAI(false);
  c.god(true);
  c.move(null);
  c.aim(null);
  await run(32);
  for (const e of sys.enemies) if (!list.includes(e) && e.alive) e.vanish();
  c.setPlayer({ level: 4, potions: 3 });
  check(!!g.teleport(at[0], at[1]), `no standable spot at ${at}`);
  // (the party stays out of it: off by the far end of the plateau)
  for (const a of sys.allies) a.down || c.allySet(a.id, { hp: a.hpMax });
  await run(10);
  for (const e of list) c.wake(e.uid);
  const P = sys.player.position;
  const nav = sys.ctx.nav;
  /** @type {Record<string, { stall: number, worst: number, last: [number, number][], states: Set<string>, sameLevel: boolean }>} */
  const W = {};
  for (const e of list) W[e.uid] = { stall: 0, worst: 0, last: [], states: new Set(), sameLevel: false };
  await run(Math.round(seconds * 60), (i) => {
    c.move(0, 0);
    for (const e of list) {
      const w = W[e.uid];
      const p = e.position;
      w.states.add(e.state);
      w.last.push([p.x, p.z]);
      if (w.last.length > 60) w.last.shift();
      const d = Math.hypot(p.x - P.x, p.z - P.z);
      const dy = Math.abs(P.y - p.y);
      if (dy <= 0.6 && d < 3) w.sameLevel = true;
      const cut = dy > 0.6 || !nav.lineClear(p.x, p.z, P.x, P.z, 0.3);
      const [x0, z0] = w.last[0];
      const moved = Math.hypot(p.x - x0, p.z - z0);
      if (e.alive && e.state === 'engage' && d < 5.5 && cut && w.last.length >= 60 && moved < 0.5) w.stall += 1 / 60;
      else w.stall = 0;
      if (w.stall > w.worst) w.worst = w.stall;
    }
    return i < 0;
  }, 30);
  c.god(false);
  const out = list.map((e) => ({ uid: e.uid, worstStall: +W[e.uid].worst.toFixed(2), cameRound: W[e.uid].sameLevel, state: e.state, states: [...W[e.uid].states].join(' ') }));
  const worstStall = Math.max(...out.map((o) => o.worstStall));
  check(worstStall < 1, `${where}: a wolf stood cut off from the player`, out);
  if (where === 'ledge') check(out.every((o) => o.cameRound), 'ledge: every wolf came round by the stair', out);
  else check(out.every((o) => /return/.test(o.states)), 'bank: every wolf gave up across the water', out);
  return { where, seconds, wolves: out, worstStall };
}

/**
 * The review's player, frame by frame (decisions every 6 frames). `S` is the bot's state.
 * @param {{ rnd: () => number, k: number, lastAtk: number, lastLock: number, seen: Set<string>, skills: boolean,
 *   path: number[][]|null, pathAt: number, pathFor: string, stats: Record<string, number> }} S
 * @param {Enemy[]} list @param {number} dodgeP
 */
function playerFrame(S, list, dodgeP) {
  const k = S.k++;
  if (k % 6 !== 0) return;
  const c = C();
  const sys = SYS();
  const P = sys.player.position;
  const pl = c.state().player;
  const d = (/** @type {Enemy} */ e) => Math.hypot(e.position.x - P.x, e.position.z - P.z);
  const live = list.filter((e) => e.alive);
  if (!live.length) {
    c.move(0, 0);
    return;
  }
  // the target: the locked foe, else the nearest
  let tgt = live.find((e) => e.uid === pl.lock) ?? null;
  if (!tgt) {
    tgt = live.reduce((a, b) => (d(b) < d(a) ? b : a));
    if (k - S.lastLock >= 90 && d(tgt) < 12) {
      c.press('lock');
      S.lastLock = k;
      S.stats.locks++;
    }
  }
  const td = d(tgt);
  // a wind-up seen within 5.5 u: a dodge away from it (careful only)
  const wind = live.filter((e) => e.state === 'windup' && d(e) < 5.5);
  for (const w of wind) {
    if (S.seen.has(w.uid)) continue;
    S.seen.add(w.uid);
    if (S.rnd() < dodgeP && pl.sp > 20 && pl.action == null) {
      const l = d(w) || 1;
      c.move((P.x - w.position.x) / l, (P.z - w.position.z) / l);
      c.press('dodge');
      S.stats.dodges++;
      return;
    }
  }
  for (const e of live) if (e.state !== 'windup') S.seen.delete(e.uid);
  // a draught
  if (pl.hp < pl.hpMax * 0.35 && pl.potions > 0 && !wind.length && pl.action !== 'draught') {
    c.move(0, 0);
    c.press('draught');
    S.stats.draughts++;
    return;
  }
  // the skills (the review's rules)
  const near = live.filter((e) => d(e) < 5.5).length;
  const cd = pl.cooldowns;
  if (S.skills && pl.action == null) {
    if (pl.level >= 8 && pl.mp >= 30 && cd[2] <= 0 && near >= 3) {
      c.press('skill3');
      S.stats.carillon++;
      return;
    }
    if (pl.level >= 5 && pl.mp >= 16 && cd[1] <= 0 && near >= 2 && td < 5) {
      c.press('skill2');
      S.stats.toll++;
      return;
    }
    if (pl.mp >= 8 && cd[0] <= 0 && td < 4.2 && (tgt.marks >= 2 || (tgt.kind === 'hushguard' && !tgt.exposed))) {
      c.aim(tgt.position.x, tgt.position.z);
      c.press('skill1');
      S.stats.peal++;
      return;
    }
  }
  c.aim(null);
  // a target on another level (a ledge, the stair's foot): the way round, as a player walks it
  const dy = Math.abs(tgt.position.y - P.y);
  if (td > 1.7 || dy > 0.6) {
    let wx = tgt.position.x;
    let wz = tgt.position.z;
    if (dy > 0.6) {
      if (k - S.pathAt >= 30 || S.pathFor !== tgt.uid) {
        S.path = c.path(P.x, P.z, tgt.position.x, tgt.position.z, 40);
        S.pathAt = k;
        S.pathFor = tgt.uid;
      }
      const next = S.path?.find(([x, z]) => Math.hypot(x - P.x, z - P.z) > 0.6);
      if (next) [wx, wz] = next;
    }
    const l = Math.hypot(wx - P.x, wz - P.z) || 1;
    c.move((wx - P.x) / l, (wz - P.z) / l);
  } else {
    c.move(0, 0);
    if (k - S.lastAtk >= 14) {
      c.press('attack');
      S.lastAtk = k;
      S.stats.swings++;
    }
  }
}

/**
 * One field probe: a fresh, seeded state, every foe but the pack's taken off the field, the player
 * at the pack's level (3 draughts, full) where it comes from, the party with it; the pack woken and
 * fought until it is down, the player falls or `seconds` pass. The seconds, the % HP lost (worst),
 * the draughts, the bot's swings and how many landed, its dodges, the damage by source, the
 * companions' share, how often the fight let go (`disengaged`).
 * `trace` (frames): every so many frames a line of where the player and the pack stand (and what
 * each foe is doing), for reading a slow fight.
 * @param {string} name @param {{ bot?: 'careful'|'careless', seconds?: number, seed?: number, skills?: boolean, trace?: number }} [o]
 */
export async function fieldProbe(name, { bot = 'careful', seconds = 180, seed = 1, skills = true, trace = 0 } = {}) {
  const F = FIELD[name];
  check(!!F, `no field probe ${name}`);
  const g = G();
  const c = C();
  const sys = SYS();
  const list = F.groups.flatMap(foes);
  check(list.length > 0, `${name}: no foes of ${F.groups.join(', ')} on ${g.game.level.name}`);
  c.seed(seed);
  c.reset();
  c.freezeAI(false);
  c.god(false);
  c.allyGod(false);
  c.move(null);
  c.aim(null);
  if (sys.targeting.lock) c.hold('lock', 30);
  await run(32);
  for (const e of sys.enemies) if (!F.groups.some((gid) => e.uid.startsWith(`${gid}#`)) && e.alive) e.vanish();
  c.setPlayer({ level: F.level, potions: 3 });
  check(!!g.teleport(F.from[0], F.from[1]), `${name}: no standable spot at ${F.from}`);
  c.healAllies();
  await run(20);
  for (const e of list) c.wake(e.uid);
  const pc = sys.pc;
  const hpMax = pc.hpMax;
  let minHp = pc.hp;
  const potions0 = pc.potions;
  /** @type {Record<string, number>} */
  const dealt = { melee: 0, skill: 0, allies: 0 };
  let landed = 0;
  let lastSwingHit = -1;
  const onHit = (/** @type {any} */ e, dmg, _crit, source) => {
    if (e === 'player' || !list.includes(e)) return;
    const s = source === 'melee' ? 'melee' : 'skill';
    dealt[s] += dmg;
    if (s === 'melee' && lastSwingHit !== S.lastAtk) {
      landed++;
      lastSwingHit = S.lastAtk;
    }
  };
  const onAlly = (/** @type {any} */ _a, e, dmg) => {
    if (list.includes(e)) dealt.allies += Number(dmg) || 0;
  };
  let disengaged = 0;
  let wasEngaged = false;
  const onEngaged = (/** @type {boolean} */ on) => {
    if (wasEngaged && !on) disengaged++;
    wasEngaged = !!on;
  };
  sys.events.on('hit', onHit);
  sys.events.on('allyHit', onAlly);
  sys.events.on('engaged', onEngaged);
  let rnd = (seed * 2654435761) >>> 0 || 1;
  const S = {
    rnd: () => ((rnd = (rnd * 1664525 + 1013904223) >>> 0) / 4294967296),
    k: 0, lastAtk: -100, lastLock: -100, seen: new Set(), skills, path: /** @type {number[][]|null} */ (null), pathAt: -100, pathFor: '',
    stats: { swings: 0, dodges: 0, draughts: 0, locks: 0, peal: 0, toll: 0, carillon: 0 },
  };
  const dodgeP = bot === 'careful' ? 0.6 : 0;
  let died = false;
  let busy = 0;
  let frames = 0;
  /** @type {string[]} */
  const samples = [];
  const r1 = (/** @type {number} */ v) => Math.round(v * 10) / 10;
  try {
    frames = await run(Math.round(seconds * 60), () => {
      if (!pc.alive) {
        died = true;
        return true;
      }
      if (g.game.busy) {
        busy++;
        g.story?.skip();
        return false;
      }
      playerFrame(S, list, dodgeP);
      if (trace && S.k % trace === 1) {
        const P = sys.player.position;
        samples.push(`t${r1(S.k / 60)} P ${r1(P.x)},${r1(P.z)},${r1(P.y)} hp ${Math.round(pc.hp)} ${pc.action ?? '-'} | ${list.filter((e) => e.alive)
          .map((e) => `${e.kind[0]}${e.uid.split('#')[1]} ${e.state.slice(0, 4)} ${r1(e.position.x)},${r1(e.position.z)},${r1(e.position.y)} d${r1(Math.hypot(e.position.x - P.x, e.position.z - P.z))}`).join(' | ')}`);
      }
      if (pc.hp < minHp) minHp = pc.hp;
      return list.every((e) => !e.alive);
    }, 30);
  } finally {
    sys.events.off('hit', onHit);
    sys.events.off('allyHit', onAlly);
    sys.events.off('engaged', onEngaged);
    c.move(null);
    c.aim(null);
  }
  const total = dealt.melee + dealt.skill + dealt.allies || 1;
  return {
    probe: name, bot: bot + (skills ? '' : ' (combo only)'), note: F.note, level: g.game.level.name, playerLevel: F.level,
    party: sys.allies.map((a) => a.id), foes: list.map((e) => `${e.kind}@${e.level}`).join(' '),
    seconds: +(frames / 60).toFixed(1), cleared: list.every((e) => !e.alive), died, busySeconds: +(busy / 60).toFixed(1),
    lostPct: Math.round((100 * (hpMax - Math.max(0, minHp))) / hpMax), draughts: potions0 - pc.potions,
    swings: S.stats.swings, landed, dodges: S.stats.dodges, skills: `${S.stats.peal}/${S.stats.toll}/${S.stats.carillon}`,
    share: { melee: Math.round((100 * dealt.melee) / total), skill: Math.round((100 * dealt.skill) / total), allies: Math.round((100 * dealt.allies) / total) },
    disengaged,
    ...(trace ? { samples } : {}),
  };
}
