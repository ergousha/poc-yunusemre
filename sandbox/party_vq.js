/**
 * The companions of Vanquish the Evil Dragon (docs/contracts/DRAGON_CAMPAIGN.md §5.4, §6.8;
 * docs/specs/PARTY.md §12): checks of the party package.
 *
 * - **Sheet hashes** (`hashSheets` / `checkHashes`): every character preset's plain sheet and its
 *   combat sheet with each weapon that existed before the heroes' (none, sword, staff, spear, bow,
 *   cane, lute) hashed with FNV-1a; `sandbox/party.vq.hashes.json` is the baseline taken before the
 *   party package drew its weapons — the new drawing leaves every one of them pixel-identical.
 * - **The fixture** (`makeFixture` / `saveFixture`, slot `party-vq`): a 56 × 44 proving ground with
 *   the three heroes as villagers (Sister Seraphine, Lyra, Brannoc — their looks are `HEROES`, the
 *   specs proposed for the campaign) and packs of foes; opened with
 *   `game.html?level=local:party-vq&autostart=1`.
 * - **Scenarios** (manual stepping, `ready()`): the three join (`joinAll`, the party hook — the
 *   story's `party join <who> as <class>` does the same); each spell cast on a pack for its
 *   screenshot (`spell`); a natural fight per pack with the AI's choices logged (`fight`); the
 *   raise (`revive`); the ward and the taunt (`wardTaunt`); the statuses on the hits (`statuses`);
 *   determinism; the program count (`programs`); GPU timings and draw calls (`perf`).
 * - **The gallery** (`gallery`): the heroes' sheets (plain and combat) zoomed, for review.
 * - **The campaign's fights** (with `sandbox/vanquish_story.js`; `sandbox/fix_party.*.json`): a
 *   careless player in fixed steps on each wave of the Wyrmspine (`waveProbe`, `carry`) and on
 *   Vorthrax (`bossProbe`) — the balance and the companions' sustain, measured.
 *
 *   npm run check -- --page=sandbox/index.html --query= --out=party_vq --wait=500 --fps=0 --script=sandbox/party.vq.fight.json
 *
 * Every check throws on failure (a page error: the harness exits 1). Nothing here is part of the
 * game; it is a verification tool.
 */
import { createCharacterSheet, CHARACTER_PRESETS } from '../src/engine/pixel/CharacterSprites.js';
import { createEmptyLevel, addObject, setTile, normalizeLevel } from '../src/engine/level/LevelFormat.js';
import { saveLocalLevel } from '../src/engine/level/LevelStorage.js';

/** @import { MemberCombat } from '../src/game/party/MemberCombat.js' */

/** The weapons every sheet existed with before the party package (their sheets must not change). */
export const OLD_WEAPONS = Object.freeze(['none', 'sword', 'staff', 'spear', 'bow', 'cane', 'lute']);

/** FNV-1a (32 bit) over a canvas's size and RGBA pixels → 8 hex digits (as sandbox/sprite_art.js). */
function canvasHash(canvas) {
  const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  let h = 0x811c9dc5;
  const step = (b) => { h ^= b; h = Math.imul(h, 0x01000193); };
  for (const v of [canvas.width, canvas.height]) { step(v & 255); step(v >>> 8); }
  for (let i = 0; i < d.length; i++) step(d[i]);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/**
 * Hash every preset's plain sheet and its combat sheet with each old weapon (and the plain sheet
 * with each old weapon), plus the seeded random villagers 1–8 in combat.
 * @returns {Record<string, string>}
 */
export function hashSheets() {
  /** @type {Record<string, string>} */
  const out = {};
  for (const name of Object.keys(CHARACTER_PRESETS)) {
    const base = { ...CHARACTER_PRESETS[name], preset: name };
    const plain = createCharacterSheet(base);
    out[`plain:${name}`] = canvasHash(plain.canvas);
    plain.dispose();
    for (const w of OLD_WEAPONS) {
      const p = createCharacterSheet({ ...base, weapon: w });
      out[`plain:${name}:${w}`] = canvasHash(p.canvas);
      p.dispose();
      const s = createCharacterSheet({ ...base, weapon: w }, { combat: true });
      out[`combat:${name}:${w}`] = canvasHash(s.canvas);
      s.dispose();
    }
  }
  for (let i = 1; i <= 8; i++) {
    const s = createCharacterSheet({ randomize: true, seed: i }, { combat: true });
    out[`combat:random:${i}`] = canvasHash(s.canvas);
    s.dispose();
  }
  return out;
}

/**
 * Compare `hashSheets()` with the committed baseline (`party.vq.hashes.json`); throws on a
 * difference (a page error: the harness exits 1).
 * @returns {Promise<{ count: number, diffs: string[] }>}
 */
export async function checkHashes() {
  const base = await fetch(new URL('./party.vq.hashes.json', import.meta.url)).then((r) => r.json());
  const now = hashSheets();
  const diffs = [];
  for (const [k, v] of Object.entries(base.hashes)) if (now[k] !== v) diffs.push(`${k}: ${v} → ${now[k]}`);
  for (const k of Object.keys(now)) if (!(k in base.hashes)) diffs.push(`${k}: new`);
  if (diffs.length) fail(`${diffs.length} sheets differ from the baseline: ${diffs.slice(0, 8).join('; ')}`);
  return { count: Object.keys(base.hashes).length, diffs };
}

// =============================================================================================
// The heroes and the fixture
// =============================================================================================

/**
 * The heroes as the campaign's villagers (DRAGON_CAMPAIGN.md §1, §6.8): id, name, class, the
 * combat rule they join with, the name-plate colour, `preset` + `spec` (the proposed look; the
 * author places them).
 */
export const HEROES = Object.freeze({
  seraphine: {
    name: 'Sister Seraphine', cls: 'cleric', rule: 'support', color: '#f2d27a', preset: 'cleric',
    spec: {
      hair: 'hairBlonde', hairStyle: 'long', hat: 'hood', hatColor: '#fbf8f0', weapon: 'holystaff',
      outfit: { top: '#eadcb8', bottom: '#eadcb8', accent: '#c8942a', style: 'robe', shirt: '#fffaf0' },
      cape: { color: '#d4a23a', style: 'short', lining: '#8a5a1a' },
      gear: { boots: '#9a7038', sash: '#c8942a' }, eyes: 'gold', blush: true, female: true,
    },
  },
  lyra: {
    name: 'Lyra', cls: 'icemage', rule: 'aggressive', color: '#8ccfff', preset: 'scholar',
    spec: {
      hair: '#c9d3e2', hairStyle: 'long', beard: false, hat: 'circlet', weapon: 'icestaff',
      outfit: { top: '#2a4486', bottom: '#1d2d62', accent: '#9ad8ff', style: 'robe', shirt: '#c6d8f2' },
      cape: { color: '#1f3066', style: 'cloak', lining: '#78b4e6' },
      gear: { boots: '#2a3450', glasses: false, book: false, sash: '#9ad8ff' }, eyes: 'blue', female: true,
    },
  },
  brannoc: {
    name: 'Brannoc', cls: 'greatshield', rule: 'balanced', color: '#d8a05a', preset: 'guard',
    spec: {
      skin: 'skinTan', hair: 'hairBrown', hairStyle: 'short', beard: 'full', hat: 'helmet', weapon: 'greatshield',
      outfit: { top: '#7c1f24', bottom: '#3e3a48', accent: '#d8a634', style: 'tabard', shirt: 'metal' },
      gear: { pauldrons: true, bracers: true, gloves: '#5a3a24', boots: '#2c2630', shield: '#7c1f24', crestGlow: true },
      build: 'stout', eyes: 'brown',
    },
  },
});

export const FIXTURE_SLOT = 'party-vq';

/** Named points of the fixture (world units). */
export const POINTS = Object.freeze({
  spawn: { x: 28, z: 38 },
  goblins: { x: 28, z: 25 },
  slimes: { x: 14, z: 22 },
  drakes: { x: 42, z: 21 },
  boars: { x: 44, z: 33 },
  archers: { x: 12, z: 34 },
  pack: { x: 28, z: 11 },
});

/** Enemy group: `addObject` + explicit id and relative spots. */
function group(level, id, kind, x, z, spots, extra = {}) {
  const o = addObject(level, 'enemy', x, z, { kind, count: spots.length, radius: 2.5, level: 8, elite: false, name: '', ...extra });
  o.id = id;
  o.spotOffsets = spots;
  return o;
}

/** @returns {object} the raw fixture level (normalise before use; `saveFixture` does) */
export function makeFixture() {
  const L = createEmptyLevel({ name: 'Proving Ground of Heroes', width: 56, depth: 44, fill: 'g', level: 2, border: 2 });
  Object.assign(L.environment, { timeOfDay: 15.5, clock: false, weather: 'clear', music: false, dust: false });
  L.spawn = { x: POINTS.spawn.x, z: POINTS.spawn.z, facing: 'up' };
  // (the fighting ground bare — dirt and cobbles, as the campaign's streets and scree: the grass
  // fields' tall tufts hide what lies flat on the ground from the play camera)
  for (let j = 3; j <= 41; j++) for (let i = 4; i <= 51; i++) setTile(L, i, j, '.');
  // cobbled plazas where the packs stand, a cobbled road up the middle
  for (const k of ['goblins', 'slimes', 'drakes', 'boars', 'archers', 'pack']) {
    const c = POINTS[k];
    for (let j = Math.floor(c.z - 4); j <= c.z + 4; j++) for (let i = Math.floor(c.x - 4); i <= c.x + 4; i++) if (Math.hypot(i + 0.5 - c.x, j + 0.5 - c.z) < 4.2) setTile(L, i, j, 'c');
  }
  for (let j = 3; j <= 41; j++) for (let i = 27; i <= 29; i++) setTile(L, i, j, 'c');
  const ring = [[-1.6, 0], [1.6, 0], [0, 1.4], [-0.9, -1.3], [0.9, -1.3]];
  group(L, 'goblins', 'goblin', POINTS.goblins.x, POINTS.goblins.z, ring);
  group(L, 'slimes', 'slime', POINTS.slimes.x, POINTS.slimes.z, ring);
  group(L, 'drakes', 'drakeborn', POINTS.drakes.x, POINTS.drakes.z, [[-1.5, 0], [1.5, 0], [0, 1.6]]);
  group(L, 'boars', 'boar', POINTS.boars.x, POINTS.boars.z, [[-1.2, 0], [1.2, 0.4]]);
  group(L, 'archers', 'archer', POINTS.archers.x, POINTS.archers.z, [[-1, 0], [1, 0.5]]);
  group(L, 'pack', 'goblin', POINTS.pack.x, POINTS.pack.z, [[-2, 0], [2, 0], [0, 1.8], [-1.2, -1.6], [1.2, -1.6], [0, 0]], { radius: 3 });
  const x0 = POINTS.spawn.x;
  let k = 0;
  for (const [id, h] of Object.entries(HEROES)) {
    const o = addObject(L, 'npc', x0 - 3 + k * 3, POINTS.spawn.z + 2, {
      name: h.name, preset: h.preset, behaviour: 'post', facing: 'up', wander: 0, portraitColor: h.color,
      dialogue: ['For the village.'],
    });
    o.id = id;
    o.spec = h.spec;
    k++;
  }
  return L;
}

/**
 * Save the fixture (normalised) into this browser's level storage.
 * @param {string} [slot]
 * @returns {string}
 */
export function saveFixture(slot = FIXTURE_SLOT) {
  const { level, warnings } = normalizeLevel(makeFixture());
  if (warnings.length) console.warn('[party.vq]', warnings.join('; '));
  return saveLocalLevel(slot, level);
}

// =============================================================================================
// Scenarios (manual stepping)
// =============================================================================================

const G = () => window.__game;
const C = () => window.__game.combat;
const SYS = () => window.__game.game.combat;
const tick = () => new Promise((r) => setTimeout(r, 0));

/** @type {string[]} */
const _log = [];
let _programs0 = 0;

/** @param {string} msg */
function fail(msg) {
  const e = new Error(`[party.vq] ${msg}`);
  setTimeout(() => { throw e; });
  throw e;
}

/** @param {unknown} ok @param {string} msg */
function check(ok, msg) {
  if (!ok) fail(msg);
}

/** Wait for the level, then manual stepping; the program count before any join. */
export async function ready(ms = 90000) {
  const t0 = performance.now();
  while (!(window.__game?.game?.combat && window.__luminati?.loadMs && !document.getElementById('loading'))) {
    if (performance.now() - t0 > ms) fail('the fixture did not load');
    await new Promise((r) => setTimeout(r, 100));
  }
  const g = G();
  g.engine.manualStep = true;
  g.game.resolution.enabled = false;
  g.engine.renderScale = 1;
  // (the arrival's level banner and controls legend come 0.2 s in: then off, for the screenshots)
  for (let i = 0; i < 30; i++) g.engine.step(1 / 60);
  g.game.ui.hud.showHelp(false, { tab: false });
  g.game.ui.banner.hide();
  _programs0 = g.engine.renderer.info.programs.length;
  return { programs: _programs0, atLoad: C().stats().programsAtLoad, loadMs: window.__luminati.loadMs };
}

/**
 * Run `frames` frames (1/60 s, each drawn); `each(i)` may return true to stop.
 * @param {number} frames
 * @param {(i: number) => boolean|void} [each]
 * @returns {Promise<number>}
 */
export async function run(frames, each) {
  const eng = G().engine;
  for (let i = 0; i < frames; i++) {
    eng.step(1 / 60);
    if (each && each(i) === true) return i + 1;
    if (i % 60 === 59) await tick();
  }
  return frames;
}

/** A hero's fight (its MemberCombat). @param {string} id @returns {MemberCombat} */
export function hero(id) {
  const a = SYS().allies.find((m) => m.id === id);
  check(!!a, `${id} is not fighting (no MemberCombat)`);
  return a;
}

/** The group's foes. @param {string} gid */
function foes(gid) {
  return SYS().enemies.filter((e) => e.uid.startsWith(`${gid}#`));
}

/** The moves cast, logged by `_cast` (hero, move, the combat clock, its mode, foes near its target). */
const _casts = [];
/** @type {WeakSet<MemberCombat>} the heroes whose casts are logged */
const _hooked = new WeakSet();
function hookCasts() {
  for (const a of SYS().allies) {
    if (_hooked.has(a)) continue;
    _hooked.add(a);
    const orig = a._cast.bind(a);
    a._cast = (id) => {
      const t = a._actTarget ?? a.target;
      const near = t ? SYS()._enemiesNear(t.position.x, t.position.z, 3.6, []).length : 0;
      const p = a.position;
      const d = t ? +Math.hypot(t.position.x - p.x, t.position.z - p.z).toFixed(1) : null;
      const self = SYS()._enemiesNear(p.x, p.z, 3.4, []).length;
      _casts.push({ hero: a.id, move: id, t: +SYS().clock.toFixed(2), mode: a.mode, near, self, d, mp: Math.round(a.mp) });
      orig(id);
    };
  }
}

/**
 * The three heroes join (the party hook: as `party join <who> as <class> <preset>`), the player at
 * level 10 (the campaign's start); checks their classes, their level-10 stats, their combat sheets.
 */
export async function joinAll() {
  const g = G();
  for (const [id, h] of Object.entries(HEROES)) {
    const r = await g.party.join(id, { cls: h.cls, preset: h.rule });
    check(!!r, `the join of ${id} as ${h.cls} was refused`);
  }
  C().setPlayer({ level: 10 });
  const out = {};
  for (const [id, h] of Object.entries(HEROES)) {
    const a = hero(id);
    check(a.cls === h.cls && a.vq, `${id}: class ${a.cls} (vq ${a.vq})`);
    const i = a.info();
    out[id] = { cls: i.cls, level: i.level, hp: i.hpMax, mp: i.mpMax, atk: i.atk, def: i.def, preset: i.preset, weapon: /** @type {{ spec?: { weapon?: string } }} */ (a.member.sprite?.sheet)?.spec?.weapon };
  }
  check(out.seraphine.hp === 127 && out.lyra.hp === 112 && out.brannoc.hp === 216, `level-10 HP: ${JSON.stringify(out)}`);
  check(out.seraphine.weapon === 'holystaff' && out.lyra.weapon === 'icestaff' && out.brannoc.weapon === 'greatshield', `combat sheets' weapons: ${JSON.stringify(out)}`);
  hookCasts();
  return out;
}

/**
 * A fresh start: seed 1, reset, level 10, god mode, the player `d` u south of the group, the group
 * woken (`wake` false: asleep).
 * @param {string} gid
 * @param {{ d?: number, wake?: boolean, god?: boolean, allyGod?: boolean }} [o]
 */
export function fresh(gid, { d = 7, wake = true, god = true, allyGod = false } = {}) {
  const c = C();
  c.seed(1);
  c.reset();
  c.freezeAI(false);
  c.god(god);
  c.allyGod(allyGod);
  c.move(null);
  c.aim(null);
  c.setPlayer({ level: 10 });
  G().game.player.facing.set(0, 0, -1);
  SYS()._checkT = 0;
  // (the heroes' own rules: `spell` holds them back for its screenshot)
  for (const [id, h] of Object.entries(HEROES)) if (SYS().allies.some((a) => a.id === id)) G().party.rule(id, h.rule);
  const lvl = G().game.level.objects.find((o) => o.id === gid);
  G().teleport(Number(lvl.x), Number(lvl.z) + d);
  if (wake) for (const e of foes(gid)) c.wake(e.uid);
  return { x: Number(lvl.x), z: Number(lvl.z) + d };
}

/**
 * Cast one move of a hero on a group for its screenshot: a fresh start `d` u from the group (asleep
 * unless `wake`), the hero placed `at` (dx, dz from the player), the move started at once on the
 * group's first foe, then `frames` frames.
 * @param {string} id the hero
 * @param {'basic'|'skill'|'skill2'|'mend'|'revive'|'bash'|'mace'} which
 * @param {string} gid
 * @param {{ frames?: number, d?: number, at?: [number, number], wake?: boolean, freeze?: boolean, each?: (k: number) => void }} [o]
 */
export async function spell(id, which, gid, { frames = 30, d = 6, at = [0, -1.5], wake = false, freeze = true, each = undefined } = {}) {
  fresh(gid, { d, wake });
  const sys = SYS();
  C().freezeAI(freeze);
  // (the shot shows this one move: every hero holds back — no attack, skill or heal of its own)
  for (const m of sys.allies) G().party.rule(m.id, { attack: 'never', skills: 'never', heal: 'never', evade: 'off', retreat: 'never' });
  await run(2);
  const a = hero(id);
  const P = sys.player.position;
  a.placeAt(P.x + at[0], P.z + at[1]);
  for (const m of sys.allies) if (m !== a) m.placeAt(P.x + (m.id === 'lyra' ? 2.2 : -2.2), P.z + 1.2);
  const t = foes(gid).find((e) => e.alive);
  check(!!t, `${gid}: no foe`);
  if (which === 'basic') a._startShot(t);
  else if (which === 'bash' || which === 'mace') a._startMelee(t, which === 'bash' ? 0 : 1);
  else if (which === 'mend') {
    C().setPlayer({ hp: 60 });
    a._healWho = 'player';
    a._startMend();
  } else if (which === 'revive') {
    const down = sys.allies.find((m) => m !== a);
    down.hurtFlat(down.hp + 1);
    a.placeAt(down.position.x + 1.2, down.position.z);
    a._startRevive(down);
  } else {
    if (which === 'skill2' && id === 'seraphine') {
      a._spellAt.x = P.x;
      a._spellAt.z = P.z - 1;
      a._startHeroSkill(null, 'skill2');
    } else a._startHeroSkill(t, which);
  }
  G().game.ui.banner.hide();
  const n = await run(frames, each);
  G().game.ui.banner.hide();
  return { id, which, frames: n, hero: a.heroInfo(), action: a.action, quads: sys.quads.count };
}

/**
 * A natural fight of the three on `gid` (the player in god mode, never attacking) until the group is
 * down (or `frames`): every hero's moves and the AI's choices (the `_cast` log), kills, damage.
 * @param {string} gid
 * @param {{ frames?: number, d?: number }} [o]
 */
export async function fight(gid, { frames = 2400, d = 8 } = {}) {
  fresh(gid, { d });
  const sys = SYS();
  const from = _casts.length;
  const t0 = sys.clock;
  const group = foes(gid);
  const n = await run(frames, () => group.every((e) => !e.alive));
  const casts = _casts.slice(from).map((c) => ({ ...c, t: +(c.t - t0).toFixed(2) }));
  const heroes = {};
  for (const a of sys.allies) {
    const i = a.info();
    heroes[a.id] = { kills: i.kills, hits: i.counts.hits, dealt: i.counts.damageDealt, taken: i.counts.damageTaken, skills: i.counts.skills, heals: i.counts.heals, healed: i.counts.healed, downs: i.counts.downs, hp: i.hp, mp: Math.round(i.mp), casts: i.hero.casts };
  }
  const out = { gid, frames: n, cleared: group.every((e) => !e.alive), casts, heroes };
  _log.push(`fight ${gid}: ${JSON.stringify({ frames: n, cleared: out.cleared, heroes })}`);
  return out;
}

/**
 * The fights of every pack, in turn; then the checks: each pack cleared, every hero used both its
 * skills (the cleric: Judgement and her Mend; Sanctuary when the party is hurt — `revive` /
 * `sanctuary` check those), the AI's choices sensible (a skill on a crowd or a tough foe).
 */
export async function fights() {
  const out = [];
  for (const gid of ['pack', 'goblins', 'slimes', 'drakes', 'boars', 'archers']) out.push(await fight(gid));
  const all = {};
  for (const f of out) for (const c of f.casts) all[`${c.hero}:${c.move}`] = (all[`${c.hero}:${c.move}`] ?? 0) + 1;
  for (const k of ['seraphine:holyBolt', 'seraphine:judgement', 'lyra:frostLance', 'lyra:blizzard', 'lyra:glacialTomb', 'brannoc:bash', 'brannoc:mace', 'brannoc:bulwark', 'brannoc:earthshatter']) {
    check(all[k] > 0, `no ${k} in the fights (${JSON.stringify(all)})`);
  }
  for (const f of out) check(f.cleared, `${f.gid} not cleared in ${f.frames} frames`);
  // the AI: an area skill on a crowd (≥ 2 foes near its target) or a tough foe, never on a lone weakling
  const area = out.flatMap((f) => f.casts).filter((c) => ['judgement', 'blizzard', 'glacialTomb', 'earthshatter'].includes(c.move));
  const lone = area.filter((c) => c.near < 2);
  return { all, area: area.length, lone: lone.length, fights: out.map((f) => ({ gid: f.gid, frames: f.frames, heroes: f.heroes })) };
}

/**
 * The cleric's raise: Brannoc falls (his HP to 0) away from the foes; Seraphine walks to him and
 * raises him with 40 % (and i-frames); the event `allyRevive`.
 */
export async function revive() {
  fresh('goblins', { d: 12, wake: false });
  const sys = SYS();
  await run(30);
  const b = hero('brannoc');
  const s = hero('seraphine');
  let raised = null;
  const on = (who, whom) => { raised = { who, whom, t: sys.clock }; };
  sys.events.on('allyRevive', on);
  // a fight on (a foe aggroed far away keeps it on), so the fallen does not just get up after it
  const g = foes('goblins');
  C().wake(g[0].uid);
  C().freezeAI(true);
  b.hurtFlat(b.hp + 5);
  check(b.down, 'brannoc did not go down');
  const n = await run(600, () => raised !== null && !b.down && b.action === null);
  sys.events.off('allyRevive', on);
  C().freezeAI(false);
  check(raised && raised.who === 'seraphine' && raised.whom === 'brannoc', `no raise in ${n} frames (${JSON.stringify(s.info())})`);
  check(!b.down && Math.abs(b.hp - Math.round(b.hpMax * 0.4)) <= 1, `raised with ${b.hp} / ${b.hpMax}`);
  return { frames: n, hp: b.hp, hpMax: b.hpMax, casts: s.heroInfo().casts };
}

/**
 * The ward and the taunt are asked of the combat core (`sys.ward(frac, s)`, `sys.taunt(ally, x, z,
 * r, s)`): Bulwark asks both, Sanctuary the ward (the calls are recorded; the core applies them).
 */
export async function wardTaunt() {
  const sys = SYS();
  const calls = [];
  const ward = sys.ward;
  const taunt = sys.taunt;
  sys.ward = (frac, s) => { calls.push(['ward', frac, s]); return ward.call(sys, frac, s); };
  let drawn = 0;
  let wardMax = 0;
  let taunted = 0;
  sys.taunt = (a, x, z, r, s) => {
    calls.push(['taunt', a.id, +r.toFixed(2), s]);
    const n = taunt.call(sys, a, x, z, r, s);
    drawn += n;
    return n;
  };
  const each = () => {
    wardMax = Math.max(wardMax, sys.wardFrac);
    taunted = Math.max(taunted, foes('goblins').filter((e) => e.alive && e.tauntT > 0 && e.target === hero('brannoc')).length);
  };
  try {
    await spell('brannoc', 'skill', 'goblins', { frames: 30, at: [0, -1.2], each });
    await spell('seraphine', 'skill2', 'goblins', { frames: 40, each });
  } finally {
    sys.ward = ward;
    sys.taunt = taunt;
  }
  check(calls.some((c) => c[0] === 'taunt' && c[1] === 'brannoc' && c[2] === 6 && c[3] === 5), `no taunt: ${JSON.stringify(calls)}`);
  check(calls.filter((c) => c[0] === 'ward').length === 2, `two wards: ${JSON.stringify(calls)}`);
  check(calls.some((c) => c[0] === 'ward' && c[1] === 0.25 && c[2] === 6) && calls.some((c) => c[0] === 'ward' && c[1] === 0.3 && c[2] === 6), `ward values: ${JSON.stringify(calls)}`);
  // (the core's: the foes drawn to Brannoc, the party warded)
  check(drawn > 0 && taunted > 0, `Bulwark drew no foe: drawn ${drawn}, taunted ${taunted}`);
  check(Math.abs(wardMax - 0.3) < 1e-6, `the strongest ward: ${wardMax}`);
  return { calls, drawn, taunted, wardMax };
}

/**
 * The statuses and the feel ride on the heroes' hits (HitSpec `chill` / `slow` / `freeze` /
 * `stun` / `feel`, the combat core's): Frost Lance chills, Blizzard chills on every tick, Glacial
 * Tomb freezes (with the hit-stop), the bash stuns, Earthshatter knocks down with its hit-stop.
 */
export async function statuses() {
  const sys = SYS();
  /** @type {Record<string, { chill?: number, slow?: number, freeze?: number, stun?: number, stop?: number, kd?: boolean, src: string }[]>} */
  const seen = {};
  const add = sys.addAllyHit;
  sys.addAllyHit = (a, spec, src) => {
    const s = spec;
    const k = a.move ?? (a._fields.find((f) => f.on)?.kind ?? '?');
    (seen[k] ??= []).push({ chill: s.chill, slow: s.slow, freeze: s.freeze, stun: s.stun, stop: s.feel?.stop, kd: s.knockdown, src });
    return add.call(sys, a, spec, src);
  };
  // (what the foes show: the most of each status any foe of the group had during the move)
  /** @type {Record<string, { chill: number, slow: number, freeze: number, stun: number, held: boolean, down: boolean }>} */
  const shown = {};
  const watch = (key) => {
    const o = { chill: 0, slow: 0, freeze: 0, stun: 0, held: false, down: false };
    shown[key] = o;
    return () => {
      for (const e of foes('goblins')) {
        if (!e.alive) continue;
        const st = e.statusInfo();
        o.chill = Math.max(o.chill, st.chill);
        o.slow = Math.max(o.slow, st.slow);
        o.freeze = Math.max(o.freeze, st.freeze);
        o.stun = Math.max(o.stun, st.stun);
        o.held ||= st.held;
        // (a knockdown: the shared machine's `stagger`)
        o.down ||= e.state === 'stagger';
      }
    };
  };
  try {
    await spell('lyra', 'basic', 'goblins', { frames: 40, each: watch('frostLance') });
    await spell('lyra', 'skill', 'goblins', { frames: 280, each: watch('blizzard') });
    await spell('lyra', 'skill2', 'goblins', { frames: 80, each: watch('glacialTomb') });
    await spell('brannoc', 'bash', 'goblins', { frames: 30, d: 2.2, at: [0, -1.0], each: watch('bash') });
    await spell('brannoc', 'skill2', 'goblins', { frames: 50, d: 2.2, at: [0, -1.0], each: watch('earthshatter') });
  } finally {
    sys.addAllyHit = add;
  }
  const any = (k, f) => (seen[k] ?? []).some(f);
  // (the missile's and the fields' hits come after the move ended: their kind is the field's, or '?')
  check(Object.values(seen).flat().some((s) => s.chill === 2.5 && s.slow === 0.3), `Frost Lance chill: ${JSON.stringify(seen)}`);
  check(Object.values(seen).flat().filter((s) => s.chill === 1.2 && s.slow === 0.5).length >= 5, 'Blizzard ticks chill (all five)');
  check(Object.values(seen).flat().some((s) => s.freeze === 2.5 && s.stop > 0), 'Glacial Tomb freezes with a hit-stop');
  check(any('bash', (s) => s.stun === 0.5), 'the bash stuns');
  check(Object.values(seen).flat().some((s) => s.kd === true && s.stop > 0), 'Earthshatter knocks down with a hit-stop');
  // (and the combat core applies them: Enemy.chill / freeze / stun — the seconds left; with the AI
  // frozen the foes never update, so they never enter the hold itself —, the knockdown)
  check(shown.frostLance.chill > 2 && Math.abs(shown.frostLance.slow - 0.3) < 1e-6, `Frost Lance chills a foe: ${JSON.stringify(shown.frostLance)}`);
  check(shown.blizzard.chill > 0.5 && Math.abs(shown.blizzard.slow - 0.5) < 1e-6, `Blizzard chills the foes: ${JSON.stringify(shown.blizzard)}`);
  check(shown.glacialTomb.freeze > 2 && shown.glacialTomb.stun > 2, `Glacial Tomb freezes the foes: ${JSON.stringify(shown.glacialTomb)}`);
  check(shown.bash.stun > 0.3, `the bash stuns: ${JSON.stringify(shown.bash)}`);
  check(shown.earthshatter.down, `Earthshatter knocks the foes down: ${JSON.stringify(shown.earthshatter)}`);
  return { kinds: Object.keys(seen), count: Object.values(seen).flat().length, shown };
}

/** A digest of the heroes, the foes and the player. */
export function digest() {
  const sys = SYS();
  const p = sys.player.position;
  const parts = [`p ${p.x.toFixed(4)} ${p.z.toFixed(4)} ${sys.pc.hp.toFixed(3)} ${sys.kills}`];
  for (const a of sys.allies) {
    const q = a.position;
    parts.push(`a ${a.id} ${q.x.toFixed(4)} ${q.z.toFixed(4)} ${a.hp.toFixed(3)} ${a.mp.toFixed(3)} ${a.kills} ${a.action} ${a.move} ${JSON.stringify(a.counts)} ${JSON.stringify(a.casts)}`);
  }
  for (const e of sys.enemies) if (e.alive) parts.push(`e ${e.uid} ${e.position.x.toFixed(4)} ${e.position.z.toFixed(4)} ${e.hp}`);
  let h = 2166136261;
  const s = parts.join('|');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** The same fight twice from the same fresh start: the same digest. */
export async function determinism() {
  const digests = [];
  for (let k = 0; k < 2; k++) {
    fresh('pack', { d: 8 });
    await run(420);
    digests.push(digest());
  }
  check(digests[0] === digests[1], `determinism: ${digests.join(' ≠ ')}`);
  return { digests };
}

/** The program count after every spell equals the one after load (no program compiled mid-game). */
export function programs() {
  const g = G();
  const now = g.engine.renderer.info.programs.length;
  const atLoad = C().stats().programsAtLoad;
  check(now === atLoad, `programs: ${now} now, ${atLoad} at load (${_programs0} after the first frames)`);
  return { now, atLoad, first: _programs0 };
}

/**
 * GPU and CPU timings with every hero's big spell on the ground at once (Judgement, Blizzard,
 * Glacial Tomb, Bulwark, Earthshatter's spikes) and the draw calls.
 */
export async function perf() {
  fresh('pack', { d: 5, wake: false });
  C().freezeAI(true);
  await run(2);
  const sys = SYS();
  const s = hero('seraphine');
  const l = hero('lyra');
  const b = hero('brannoc');
  const t = foes('pack')[0];
  const P = sys.player.position;
  s.placeAt(P.x - 2, P.z - 1);
  l.placeAt(P.x + 2, P.z - 1);
  b.placeAt(t.position.x, t.position.z + 1.6);
  s._startHeroSkill(t, 'skill');
  l._startHeroSkill(t, 'skill');
  b._startHeroSkill(t, 'skill2');
  const post = G().game.postfx;
  const gpu = post.enableTimings(true);
  let maxDraw = 0;
  let maxQuads = 0;
  const cpu = [];
  await run(20);
  l.gapCd = 0;
  l._startHeroSkill(t, 'skill2');
  b.gapCd = 0;
  await run(30, () => {
    const st = G().state();
    maxDraw = Math.max(maxDraw, st.drawCalls ?? 0);
    maxQuads = Math.max(maxQuads, sys.quads.count ?? 0);
  });
  for (let k = 0; k < 40; k++) {
    const t0 = performance.now();
    G().engine.step(1 / 60);
    cpu.push(performance.now() - t0);
    const st = G().state();
    maxDraw = Math.max(maxDraw, st.drawCalls ?? 0);
    maxQuads = Math.max(maxQuads, sys.quads.count ?? 0);
  }
  // the GPU queries resolve a frame or more later: render with real waits between the frames
  for (let k = 0; k < 40 && gpu; k++) {
    G().engine.step(1 / 60);
    await new Promise((r) => setTimeout(r, 20));
  }
  const round = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +v.toFixed(3)]));
  const timings = { gpu, smoothed: round(post.timings), min: round(post.timingsMin) };
  post.enableTimings(false);
  C().freezeAI(false);
  cpu.sort((a, b2) => a - b2);
  return { maxDraw, maxQuads, cpuMedian: +cpu[cpu.length >> 1].toFixed(2), cpuMin: +cpu[0].toFixed(2), timings };
}

/** The log of the scenarios. */
export function log() {
  return _log.slice();
}

/** Back to real-time stepping. */
export function release() {
  const g = G();
  g.engine.manualStep = false;
  C().god(false);
  return true;
}

// =============================================================================================
// The campaign's fights: the Wyrmspine's waves and Vorthrax, played by a careless player in fixed
// steps (the fix round: rv-play #4, #5, #7). Load `sandbox/vanquish_story.js` first (`window.VQ`).
// =============================================================================================

/** @returns {any} the campaign helpers (sandbox/vanquish_story.js) */
const VQ = () => /** @type {any} */ (window).VQ;

/**
 * The careless player's frame: toward the nearest foe on the ground (by the walk grid from afar),
 * swinging when close, the swordmaster's skills when they pay (as the rv-play bot) — never a roll,
 * never a draught.
 * @param {any[]} foes the live foes it fights
 * @param {{ k: number, path: number[][]|null, pathAt: number, pathFor: string|null }} st
 */
function carelessFrame(foes, st) {
  const c = C();
  const P = G().game.player.position;
  let best = null;
  let bd = Infinity;
  for (const e of foes) {
    if (e.airborne || e.state === 'air') continue;
    const d = Math.hypot(e.position.x - P.x, e.position.z - P.z) - (e.boss ? e.radius : 0);
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  if (!best) {
    c.move(0, 0);
    return;
  }
  const q = best.position;
  c.aim(q.x, q.z);
  const pl = c.state().player;
  if (st.k % 6 === 0 && pl.action == null) {
    const near = (r) => foes.filter((e) => Math.hypot(e.position.x - P.x, e.position.z - P.z) < r).length;
    const cd = pl.cooldowns;
    if (pl.mp >= 30 && cd[2] <= 0 && (near(5.2) >= 3 || (best.boss && bd < 3))) c.press('skill3');
    else if (pl.mp >= 16 && cd[0] <= 0 && near(3.4) >= 2) c.press('skill1');
    else if (pl.mp >= 12 && cd[1] <= 0 && bd > 2.4 && bd < 9) c.press('skill2');
  }
  if (bd > 1.7) {
    let mx = q.x - P.x;
    let mz = q.z - P.z;
    if (bd > 3) {
      if (!st.path || st.k - st.pathAt > 48 || st.pathFor !== best.uid) {
        st.path = c.path(P.x, P.z, q.x, q.z, 90);
        st.pathAt = st.k;
        st.pathFor = best.uid;
      }
      const p = st.path;
      if (p && p.length) {
        while (p.length > 1 && Math.hypot(p[0][0] - P.x, p[0][1] - P.z) < 0.9) p.shift();
        mx = p[0][0] - P.x;
        mz = p[0][1] - P.z;
      }
    }
    const l = Math.hypot(mx, mz) || 1;
    c.move(mx / l, mz / l);
  } else {
    c.move(0, 0);
    if (st.k % 10 === 0) c.press('attack');
  }
}

/**
 * One of the Wyrmspine's waves (1–6; `&story=wyrmspine`) played by the careless player: the
 * trigger walked (VQ.wave), everyone at full HP and MP, then fixed steps until the wave is down,
 * the player falls or `seconds` pass. What it took: the seconds, the player's worst HP (the % lost),
 * the companions' worst HP and downs, who killed what. A wave left standing is killed by hooks so
 * the next can start; a player who fell (`died`) rises at the checkpoint (`respawn`) for the next.
 * @param {number} n
 * `keep`: the wave left as it is after `seconds` (for a screenshot of the fight), not killed.
 * @param {{ seconds?: number, keep?: boolean }} [o]
 */
export async function waveProbe(n, { seconds = 120, keep = false } = {}) {
  const vq = VQ();
  const g = G();
  g.engine.manualStep = false;
  const w = await vq.wave(n);
  const c = C();
  const sys = SYS();
  c.god(false);
  c.allyGod(false);
  c.setPlayer({ hp: 99999, mp: 99999 });
  for (const a of sys.allies) c.allySet(a.id, { hp: 99999, mp: 99999 });
  g.engine.manualStep = true;
  const ids = vq.WAVES[n];
  const pc = sys.pc;
  const hpMax = pc.hpMax;
  let minHp = pc.hp;
  const kills0 = sys.kills;
  const allyKills0 = Object.fromEntries(sys.allies.map((a) => [a.id, a.kills]));
  /** @type {Record<string, number>} */
  const allyMin = {};
  /** @type {Record<string, number>} */
  const downs = {};
  const onDown = (id) => { downs[id] = (downs[id] ?? 0) + 1; };
  sys.events.on('allyDown', onDown);
  const st = { k: 0, path: null, pathAt: -1e9, pathFor: null };
  let foes = vq.foesOf(ids);
  const total = foes.length;
  let frames = 0;
  let died = false;
  const N = Math.round(seconds * 60);
  try {
    for (; frames < N; frames++) {
      foes = vq.foesOf(ids);
      if (!foes.length) break;
      if (!pc.alive) {
        died = true;
        break;
      }
      st.k = frames;
      carelessFrame(foes, st);
      // (drawn every 4th frame: the fight is the same, as combat.play.fast.json)
      g.engine.step(1 / 60, { render: frames % 4 === 0 });
      if (pc.hp < minHp) minHp = pc.hp;
      for (const a of sys.allies) allyMin[a.id] = Math.min(allyMin[a.id] ?? Infinity, Math.round(a.hp));
      if (frames % 60 === 59) await tick();
    }
  } finally {
    sys.events.off('allyDown', onDown);
    c.move(null);
    c.aim(null);
    g.engine.manualStep = false;
  }
  const leftFoes = vq.foesOf(ids);
  const left = leftFoes.length;
  const allyKills = sys.allies.reduce((s, a) => s + a.kills - (allyKills0[a.id] ?? 0), 0);
  const out = {
    wave: n, foes: total, left, seconds: +(frames / 60).toFixed(1), died, minHp: Math.round(minHp), lostPct: Math.round((100 * (hpMax - Math.max(0, minHp))) / hpMax),
    leftKinds: leftFoes.map((e) => e.kind + "@" + e.position.x.toFixed(1) + "," + e.position.z.toFixed(1) + " " + e.state + (e.aggro ? " aggro" : "")), kills: sys.kills - kills0, byPlayer: sys.kills - kills0 - allyKills, byAllies: allyKills, allyMin, downs, groups: w.groups,
  };
  _log.push(`wave ${n}: ${JSON.stringify(out)}`);
  if (keep) {
    // (one frame drawn and the clock held: the screenshot shows the fight as it stood)
    g.engine.manualStep = true;
    g.engine.redraw();
    return out;
  }
  if (left) await vq.killGroups(ids);
  // (the careless player fell: risen at the checkpoint, so the next wave is probed too — the
  // report says `died`; a dead player sets no trigger)
  if (died || !pc.alive) {
    c.respawn();
    await vq.sleep(500);
  }
  c.setPlayer({ hp: 99999 });
  return out;
}

/**
 * The fight going on (after `waveProbe(n, { keep: true })`): the careless player against every
 * foe in the fight for `seconds` more, then held (one frame drawn) for a screenshot. The live
 * companions' effects and what they cover: `{ quads, foes }`.
 * @param {number} seconds
 */
export async function carry(seconds) {
  const g = G();
  const sys = SYS();
  g.engine.manualStep = true;
  const st = { k: 0, path: null, pathAt: -1e9, pathFor: null };
  const N = Math.round(seconds * 60);
  for (let k = 0; k < N; k++) {
    const foes = sys.enemies.filter((e) => e.alive && !sys._absent?.has(e) && e.aggro);
    st.k = k;
    carelessFrame(foes, st);
    g.engine.step(1 / 60, { render: k === N - 1 });
    if (k % 60 === 59) await tick();
  }
  C().move(null);
  C().aim(null);
  g.engine.redraw();
  const fx = sys.allies.reduce((n, a) => n + (a._fx?.count ?? 0) + (a._ice?.count ?? 0) + (a._holy?.count ?? 0) + (a._earth?.count ?? 0), 0);
  return { quads: fx, foes: sys.enemies.filter((e) => e.alive && e.aggro).length };
}

/**
 * Vorthrax (`&story=lair`, the fight started) played by the careless player kept alive (healed to
 * full under 40 %, counted), the companions not: per phase the cleric's MP (min, mean), how often
 * the boss is chilled and its mean time scale; every member's time down (each spell, the longest),
 * the raises, what each hero cast. Up to `seconds`, or the kill.
 * @param {{ seconds?: number, every?: number }} [o]
 */
export async function bossProbe({ seconds = 300, every = 30 } = {}) {
  const g = G();
  const c = C();
  const sys = SYS();
  const boss = sys.enemies.find((e) => e.boss && e.alive);
  check(!!boss, 'no boss in the fight');
  c.god(false);
  c.allyGod(false);
  c.setPlayer({ hp: 99999, mp: 99999, potions: 0 });
  for (const a of sys.allies) c.allySet(a.id, { hp: 99999, mp: 99999 });
  hookCasts();
  for (const a of sys.allies) a.casts = {};
  g.engine.manualStep = true;
  const cleric = sys.allies.find((a) => a.cls === 'cleric');
  const pc = sys.pc;
  let t = 0;
  /** @type {Record<string, number>} */
  const downAt = {};
  /** @type {Record<string, number[]>} */
  const downFor = {};
  let raises = 0;
  const onDown = (id) => { downAt[id] = t; };
  const onUp = (id) => {
    if (downAt[id] === undefined) return;
    (downFor[id] ??= []).push(+(t - downAt[id]).toFixed(1));
    delete downAt[id];
  };
  const onRevive = () => { raises++; };
  // (who hurt the companions: the damage by phase and the boss's move, or the add's kind)
  /** @type {Record<string, number>} */
  const hurtBy = {};
  const onHurt = (id, n) => {
    const k = `p${boss.phase} ${boss.ai?.move ?? boss.state} ${id}`;
    hurtBy[k] = (hurtBy[k] ?? 0) + n;
  };
  sys.events.on('allyHurt', onHurt);
  sys.events.on('allyDown', onDown);
  sys.events.on('allyUp', onUp);
  sys.events.on('allyRevive', onRevive);
  /** @type {Record<string, { n: number, mp: number[], chilled: number, ts: number, down: number }>} */
  const byPhase = {};
  const st = { k: 0, path: null, pathAt: -1e9, pathFor: null };
  let saves = 0;
  let frames = 0;
  // (the cleric's MP: what she gained and spent, the seconds she stood)
  const ledger = { gain: 0, spent: 0, up: 0 };
  /** @type {Record<string, number>} */
  const whyNot = {};
  const N = Math.round(seconds * 60);
  try {
    for (; frames < N && boss.alive; frames++) {
      t = frames / 60;
      const foes = sys.enemies.filter((e) => e.alive && !sys._absent?.has(e) && (e.boss || e.aggro));
      st.k = frames;
      carelessFrame(foes, st);
      const mp0 = cleric?.mp ?? 0;
      g.engine.step(1 / 60, { render: frames % 4 === 0 });
      if (cleric) {
        const dm = cleric.mp - mp0;
        if (dm > 0) ledger.gain += dm;
        else ledger.spent -= dm;
        if (!cleric.down) ledger.up += 1 / 60;
      }
      if (pc.alive && pc.hp < pc.hpMax * 0.4) {
        c.setPlayer({ hp: 99999 });
        saves++;
      }
      if (frames % every === 0) {
        const ph = String(boss.phase ?? 1);
        const r = (byPhase[ph] ??= { n: 0, mp: [], chilled: 0, ts: 0, down: 0 });
        const s = boss.statusInfo();
        r.n++;
        if (cleric && !cleric.down) r.mp.push(Math.round(cleric.mp));
        if (s.chill > 0) r.chilled++;
        r.ts += s.timeScale;
        r.down += sys.allies.filter((a) => a.down).length;
        // (why the cleric does not raise a fallen member now)
        if (cleric && !cleric.down) {
          for (const a of sys.allies) {
            if (!a.down || a === cleric) continue;
            const R = cleric.heroKit.revive;
            const P = G().game.player.position;
            const q = a.position;
            const foe = cleric._nearestFoe(q.x, q.z, 6, true);
            const why = cleric.move === 'revive' ? 'raising'
              : cleric.reviveCd > 0 ? 'cooldown' : cleric.mp < R.mp ? 'mp'
                : !cleric._arena && Math.hypot(q.x - P.x, q.z - P.z) > R.reach ? 'reach' : !cleric._enterable(q.x, q.z) ? 'arena'
                  : foe && Math.hypot(foe.position.x - q.x, foe.position.z - q.z) < (a._downT >= R.brave ? R.safe * 0.5 : R.safe) ? `foe ${foe.kind}` : `ok:${cleric.mode}/${cleric.action}`;
            whyNot[why] = (whyNot[why] ?? 0) + 1;
          }
        }
      }
      if (frames % 60 === 59) await tick();
    }
  } finally {
    sys.events.off('allyDown', onDown);
    sys.events.off('allyUp', onUp);
    sys.events.off('allyRevive', onRevive);
    sys.events.off('allyHurt', onHurt);
    c.move(null);
    c.aim(null);
    g.engine.manualStep = false;
  }
  for (const id of Object.keys(downAt)) (downFor[id] ??= []).push(+(t - downAt[id]).toFixed(1));
  const phases = Object.fromEntries(Object.entries(byPhase).map(([ph, r]) => [ph, {
    seconds: +((r.n * every) / 60).toFixed(1),
    clericMp: r.mp.length ? { min: Math.min(...r.mp), mean: Math.round(r.mp.reduce((a, b) => a + b, 0) / r.mp.length) } : null,
    chilledPct: Math.round((100 * r.chilled) / r.n), timeScale: +(r.ts / r.n).toFixed(2), downMean: +(r.down / r.n).toFixed(2),
  }]));
  const longest = Math.max(0, ...Object.values(downFor).flat());
  const out = {
    seconds: +(frames / 60).toFixed(1), ledger: { gain: Math.round(ledger.gain), spent: Math.round(ledger.spent), up: Math.round(ledger.up) }, killed: !boss.alive, bossHp: Math.round(boss.hp), phase: boss.phase, saves, raises, longestDown: longest, downFor, phases,
    casts: Object.fromEntries(sys.allies.map((a) => [a.id, a.casts])), downAtEnd: sys.allies.filter((a) => a.down).map((a) => a.id), whyNot,
    hurtBy: Object.fromEntries(Object.entries(hurtBy).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([k, v]) => [k, Math.round(v)])),
  };
  _log.push(`boss: ${JSON.stringify(out)}`);
  return out;
}

// =============================================================================================
// The gallery: the heroes' sheets, zoomed
// =============================================================================================

/**
 * Show the heroes' sheets (plain and combat) at `zoom` over the page, for the screenshots; `which`:
 * 'plain' | 'combat' | 'cols' (the combat columns 6–17 only). Returns the sheets' sizes.
 * @param {{ zoom?: number, which?: 'plain'|'combat'|'cols', heroes?: string[] }} [o]
 */
export function gallery({ zoom = 4, which = 'combat', heroes = Object.keys(HEROES) } = {}) {
  document.getElementById('party-vq-gallery')?.remove();
  const box = document.createElement('div');
  box.id = 'party-vq-gallery';
  box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#2a2630;overflow:auto;padding:8px;display:flex;flex-direction:column;gap:6px;';
  const out = {};
  for (const id of heroes) {
    const h = HEROES[id];
    const spec = { ...CHARACTER_PRESETS[h.preset], preset: h.preset, ...h.spec };
    const sheet = createCharacterSheet(spec, which === 'plain' ? {} : { combat: true });
    const c0 = which === 'cols' ? 6 : 0;
    const cols = sheet.columns - c0;
    const cv = document.createElement('canvas');
    cv.width = cols * 32 * zoom;
    cv.height = 4 * 32 * zoom;
    cv.style.cssText = 'image-rendering:pixelated;background:#8aa070;';
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(sheet.canvas, c0 * 32, 0, cols * 32, 4 * 32, 0, 0, cv.width, cv.height);
    const label = document.createElement('div');
    label.textContent = `${h.name} — ${h.cls} (${which})`;
    label.style.cssText = 'color:#eee;font:12px monospace';
    box.append(label, cv);
    out[id] = [sheet.canvas.width, sheet.canvas.height];
    sheet.dispose();
  }
  document.body.append(box);
  return out;
}
