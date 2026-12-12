#!/usr/bin/env node
/**
 * Builds the campaign **The Bells of Evermere** — `public/campaigns/bells-of-evermere/`:
 * `campaign.json`, the level files and the story files (docs/contracts/EVERMERE_CAMPAIGN.md).
 *
 *   halloway-forge   (a room) the prologue: the bell-founder's forge at the blue hour
 *   evermere         (the start) the hub on its frozen lake, snow falling all game
 *   blossomwood      Chapter One, the Bell of Waking (spring under the frost)
 *   saltcombe        Chapter Two, the Bell of Tides (the coast; the bay iced)
 *   amberfield       Chapter Three, the Bell of Harvest (autumn fields, windmills)
 *   rimeholt         Chapter Four's climb: the ice citadel under the aurora
 *   bell-court       the finale: the Hushed King, the Bell of Rest, night to dawn
 *   evermere-spring  the epilogue's chapter variant of `evermere` (first-spring, `bell-rest`)
 *
 * Each level is a module of its own in tools/evermere/ (its author's; the module API is at the top
 * of tools/evermere/common.mjs), each with its own story file (`story/<name>.story`); the shared
 * pieces — the legend, the placer helpers, the shots, the cast, the chapters, campaign.json,
 * story/main.json's common part and story/shared.story — are in tools/evermere/common.mjs.
 *
 *   node tools/make-bells-of-evermere.mjs [--out=<folder>] [--check] [--force] [--quiet] [--notes] [--ascii=<level>]
 *     --out=<folder>  write the campaign elsewhere (relative to the repository root)
 *     --check         write nothing; exit 1 unless every file matches byte for byte
 *     --force         write even when a check reports errors (for inspection)
 *     --quiet         print only errors and the summary
 *     --notes         print what each level's stub leaves to its author
 *     --ascii=<id>    print a level's tile map
 *
 * The build tail is Vanquish's (tools/make-vanquish-the-evil-dragon.mjs): every level normalised
 * (`normalizeLevel`, `canonicalObject`), keyed (`keyLevel`; the chapter variant shares its base's
 * keys where its English is the same), validated and round-tripped, then checked by `checkLevel`
 * in its story states with this generator's own path tiles, strictly (the composition rules are
 * errors here); campaign.json and the story files keyed (`carryCampaignText`, `carryStoryFile`,
 * `retagStoryText` with each file's own seeded mint — an author's edit never moves another file's
 * keys), the story built and every script parsed; `coverage()` (every name this campaign owns —
 * src/engine/level/Owners.js — and every new field, command, kit and class is used); then
 * `checkCampaign`. An error stops the write unless --force.
 *
 * Every text carries its content-text key (docs/specs/I18N.md §4.10), carried from the current
 * files at the default folder (never --out). Deterministic: randomness only through RNG / hash2 /
 * fbm2 (src/engine/utils/math.js).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeLevel, parseLevel, validateLevel, serializeLevel, SEASONS, CROP_KINDS } from '../src/engine/level/LevelFormat.js';
import {
  ENEMY_INFO, CRAG_STONES, BELFRY_KINDS, SHIP_KINDS, MONUMENT_KINDS, SMITHY_KINDS, BRAZIER_FIRES, enemyStartPoints,
} from '../src/engine/level/ObjectCatalog.js';
import { ownedBy } from '../src/engine/level/Owners.js';
import { parseScript } from '../src/engine/level/StoryScript.js';
import { PARTY_CLASSES } from '../src/engine/level/PartyRules.js';
import { SEASON_TEXTURE_NAMES } from '../src/engine/pixel/textures/names.js';
import { normalizeCampaign, serializeCampaign, levelFile } from '../src/game/campaign/CampaignFormat.js';
import { buildStory, serializeStory, serializeStoryText, storyFile } from '../src/game/campaign/StoryFormat.js';
import { carryCampaignText, carryStoryFile, retagStoryText, seededMint, fileKeyIssues } from '../src/engine/i18n/TextKeys.js';
import {
  parseArgs, canonicalObject, normalizedChanges, keyLevel, keyIssueLines, splitSharedKeys, previousOutput, copyKeys,
} from './lib/levelgen.mjs';
import { checkLevel, gridFromLevel } from './lib/levelcheck.mjs';
import { checkCampaign } from './lib/campaigncheck.mjs';
import { DIR, CAMPAIGN, MAIN, SHARED_SCRIPTS, STORY_FILES, COMPANIONS, PRESET_PROGRESS, placerOfLevel } from './evermere/common.mjs';
import * as forge from './evermere/forge.mjs';
import * as evermere from './evermere/evermere.mjs';
import * as spring from './evermere/spring.mjs';
import * as blossomwood from './evermere/blossomwood.mjs';
import * as saltcombe from './evermere/saltcombe.mjs';
import * as amberfield from './evermere/amberfield.mjs';
import * as rimeholt from './evermere/rimeholt.mjs';
import * as bellcourt from './evermere/bellcourt.mjs';

/** @import { Level, LevelObject } from '../src/engine/level/types.js' */
/** @import { LevelBuild } from './evermere/common.mjs' */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = parseArgs(process.argv.slice(2));
if (args.out === true || args.out === '') {
  console.error('--out needs a folder, e.g. --out=.check/bells-of-evermere');
  process.exit(2);
}
const OUT = path.resolve(root, String(args.out ?? DIR));
const log = (...a) => { if (!args.quiet) console.log(...a); };
/** The owner of this campaign's names in src/engine/level/Owners.js. */
const OWNER = 'evermere';

// =============================================================================================
// The levels and their story files
// =============================================================================================

/** @type {LevelBuild[]} */
const built = [forge, evermere, spring, blossomwood, saltcombe, amberfield, rimeholt, bellcourt].map((m) => m.build());
const problems = [];

/** story file → its scripts (shared.story from common.mjs, one file per level module) */
/** @type {Map<string, Record<string, string[]>>} */
const scriptFiles = new Map([['shared.story', SHARED_SCRIPTS]]);
for (const b of built) {
  if (!STORY_FILES.includes(b.storyFile)) problems.push(`${b.id}: its story file ${b.storyFile} is not in STORY_FILES (common.mjs)`);
  if (scriptFiles.has(b.storyFile)) problems.push(`${b.id}: its story file ${b.storyFile} is another level's`);
  scriptFiles.set(b.storyFile, b.scripts);
}
// story/main.json: common.mjs's part, then each level's (`main`) in STORY_FILES order
const MAIN_SECTIONS = ['vars', 'items', 'quests', 'actors', 'scripts', 'events', 'starts'];
/** @type {Record<string, any>} */
const STORY_MAIN = structuredClone(MAIN);
for (const b of [...built].sort((x, y) => STORY_FILES.indexOf(x.storyFile) - STORY_FILES.indexOf(y.storyFile))) {
  for (const [k, v] of Object.entries(b.main ?? {})) {
    if (!MAIN_SECTIONS.includes(k)) { problems.push(`${b.id}: main.${k} is no section of a story file`); continue; }
    if (k === 'events') {
      STORY_MAIN.events = [...(STORY_MAIN.events ?? []), ...structuredClone(v)];
      continue;
    }
    STORY_MAIN[k] ??= {};
    for (const [name, def] of Object.entries(v)) {
      if (Object.hasOwn(STORY_MAIN[k], name)) problems.push(`${b.id}: main.${k}.${name} is declared twice`);
      else STORY_MAIN[k][name] = structuredClone(def);
    }
  }
}
// the shared start presets' combat level (common.mjs PRESET_PROGRESS: the level the journey reaches
// there), whichever level module declares the preset
for (const [name, progress] of Object.entries(PRESET_PROGRESS)) {
  const st = STORY_MAIN.starts?.[name];
  if (!st) { problems.push(`main.json: the shared start preset ${name} is declared by no level`); continue; }
  if (st.progress && st.progress.level !== progress.level) problems.push(`main.json: starts.${name}.progress.level ${st.progress.level} is not PRESET_PROGRESS's ${progress.level} (common.mjs)`);
  else st.progress ??= structuredClone(progress);
}
const eventIds = (STORY_MAIN.events ?? []).map((e) => e.id);
for (const id of new Set(eventIds.filter((e, k) => eventIds.indexOf(e) !== k))) problems.push(`main.json: event ${id} is declared twice`);

// =============================================================================================
// Coverage: the campaign uses every name it owns and every field, command, kit and class it brought
// =============================================================================================

/**
 * @param {Level[]} levels
 * @param {string[]} scriptLines every script line of the campaign (levels and story files)
 * @param {any} campaign
 * @returns {string[]} what the campaign does not use
 */
function coverage(levels, scriptLines, campaign) {
  const miss = [];
  const all = levels.flatMap((l) => l.objects);
  const envs = levels.map((l) => l.environment);
  const need = (what, ok) => { if (!ok) miss.push(what); };
  const optsOf = (type, key) => new Set(all.filter((o) => o.type === type).map((o) => o.opts?.[key]));
  const words = scriptLines.map((l) => l.trim().replace(/\s+#line:[0-9A-F]+$/, '').split(/\s+/));
  const cmd = (op) => words.filter((w) => w[0] === op);
  // every name src/engine/level/Owners.js gives this campaign
  for (const t of ownedBy(OWNER, 'types')) need(`a "${t}" object`, all.some((o) => o.type === t));
  for (const k of ownedBy(OWNER, 'kinds')) need(`enemy kind "${k}"`, all.some((o) => o.type === 'enemy' && o.kind === k));
  for (const e of ownedBy(OWNER, 'effects')) need(`effect "${e}"`, cmd('effect').some((l) => l[1] === e));
  for (const w of ownedBy(OWNER, 'weathers')) need(`weather "${w}"`, envs.some((e) => e.weather === w));
  for (const s of ownedBy(OWNER, 'stones')) {
    if (CRAG_STONES.includes(s)) need(`crag stone "${s}"`, optsOf('crag', 'stone').has(s));
    need(`rock stone "${s}"`, optsOf('rock', 'stone').has(s));
  }
  for (const k of ownedBy(OWNER, 'treeKinds')) need(`tree kind "${k}"`, optsOf('tree', 'kind').has(k));
  for (const b of ownedBy(OWNER, 'behaviours')) need(`villager behaviour "${b}"`, all.some((o) => o.type === 'npc' && o.behaviour === b));
  // the new types' kinds and options
  for (const [type, list] of /** @type {[string, string[]][]} */ ([['belfry', BELFRY_KINDS], ['ship', SHIP_KINDS], ['monument', MONUMENT_KINDS], ['smithy', SMITHY_KINDS]])) {
    const used = optsOf(type, 'kind');
    for (const k of list) need(`${type} kind "${k}"`, used.has(k));
  }
  need('a belfry with the black bell', optsOf('belfry', 'bell').has('black'));
  for (const f of BRAZIER_FIRES) need(`a brazier with fire "${f}"`, all.some((o) => o.type === 'monument' && o.opts?.kind === 'brazier' && o.opts.fire === f));
  need('a lit lantern', all.some((o) => o.type === 'monument' && o.opts?.kind === 'lantern' && o.opts.lit === true));
  need('a house with icicles', optsOf('house', 'icicles').has(true));
  // the environment fields (contract §5.2) and the season textures
  for (const s of SEASONS) need(`environment.season "${s}"`, envs.some((e) => e.season === s));
  need('environment.frost.patches', envs.some((e) => e.frost?.patches?.length > 0));
  need('environment.frost.ice', envs.some((e) => e.frost?.ice === true));
  need('environment.frost.falls', envs.some((e) => e.frost?.falls === true));
  need('environment.states', envs.some((e) => e.states?.length > 0));
  need('environment.aurora', envs.some((e) => e.aurora > 0));
  need('environment.cinematic.streakThreshold', envs.some((e) => e.cinematic?.streakThreshold !== undefined));
  for (const k of CROP_KINDS) need(`environment.foliage.cropAreas "${k}"`, envs.some((e) => (e.foliage?.cropAreas ?? []).some((a) => a.kind === k)));
  for (const k of ['respawn', 'soundtrack']) need(`environment.${k}`, envs.some((e) => e[k] !== undefined));
  const tops = new Set(levels.flatMap((l) => Object.values(l.legend).flatMap((d) => [d.top, d.side, d.lip, d.riser])));
  for (const t of SEASON_TEXTURE_NAMES) need(`season texture "${t}"`, tops.has(t));
  // campaign.json
  for (const k of ['look', 'player', 'progress', 'controls']) need(`campaign.json ${k}`, campaign[k] !== undefined);
  need('the bellwarden kit', campaign.player?.kit === 'bellwarden');
  // the story commands (contract §5.6) and the companions' classes
  for (const op of ['thaw', 'toll']) need(`a "${op}" line`, cmd(op).length > 0);
  need('a "time <hour> <seconds>" line', cmd('time').some((l) => l.length >= 3));
  need('a "wait thaw" line', cmd('wait').some((l) => l[1] === 'thaw'));
  need('a "fade out … white"', cmd('fade').some((l) => l[1] === 'out' && l.includes('white')));
  for (const c of Object.values(COMPANIONS).map((x) => x.cls)) need(`party class "${c}"`, Object.hasOwn(PARTY_CLASSES, c) && cmd('party').some((l) => l[1] === 'join' && l.includes(c)));
  return miss;
}

// =============================================================================================
// Build: normalise, key, check, serialise, write
// =============================================================================================

/** @type {Map<string, string>} file → text */
const texts = new Map();
/** @type {Map<string, Level>} */
const levels = new Map();
/** @type {Map<string, string>} chapter variant → its base level */
const baseOf = new Map(CAMPAIGN.chapters.flatMap((ch) => Object.entries(ch.levels ?? {}).map(([b, v]) => [v, b])));
/** @type {Map<string, string[]>} base level → its chapter variants */
const variantsOf = new Map();
for (const [variant, base] of baseOf) variantsOf.set(base, [...(variantsOf.get(base) ?? []), variant]);
/** @type {Map<string, { level: Level, warnings: string[], previous: any, g: any }>} */
const keyed = new Map();
// (bases before their variants: a variant shares its base's keys)
for (const { id, raw, g } of [...built].sort((a, b) => Number(baseOf.has(a.id)) - Number(baseOf.has(b.id)))) {
  const { level, warnings } = normalizeLevel(raw);
  level.objects = level.objects.map((o) => /** @type {LevelObject} */ (canonicalObject(o)));
  for (const p of normalizedChanges(raw, level)) problems.push(`${id}: normalizeLevel changed ${p}`);
  const base = baseOf.has(id) ? keyed.get(baseOf.get(id))?.level ?? null : null;
  const shared = variantsOf.has(id) ? copyKeys(variantsOf.get(id).map((v) => previousOutput(root, `${DIR}/${levelFile(v)}`))) : null;
  const { previous } = keyLevel(level, { root, file: `${DIR}/${levelFile(id)}`, base, shared });
  keyed.set(id, { level, warnings, previous, g });
}
for (const [variant, base] of baseOf) {
  const copies = [base, variant].map((id) => ({ file: `${DIR}/${levelFile(id)}`, ...keyed.get(id) }));
  const split = splitSharedKeys(copies);
  if (split) log(`  · text keys: ${split} text(s) of ${variant} and ${base} got a key of their own (their English differs now)`);
}
for (const { id } of built) {
  const { level, warnings, g } = keyed.get(id);
  const errs = [...validateLevel(level), ...keyIssueLines(level)];
  const text = serializeLevel(level);
  if (serializeLevel(parseLevel(text).level) !== text) errs.push('does not re-serialise byte-identically');
  for (const m of [...warnings, ...errs]) problems.push(`${id}: ${m}`);
  texts.set(levelFile(id), text);
  const lv = parseLevel(text).level;
  levels.set(id, lv);
  // this generator's own level checks: its path tiles and street lines, strict, in the story states
  const cg = gridFromLevel(lv);
  for (let k = 0; k < cg.pathMask.length; k++) if (g.pathMask[k]) cg.pathMask[k] = 1;
  cg.PATHS.push(...g.PATHS);
  const t0 = Date.now();
  const rep = checkLevel(lv, { g: cg, P: placerOfLevel(cg, lv) }, { strict: true, storyStates: true, story: false });
  log(`${id}: own checks ${Date.now() - t0} ms`);
  for (const m of rep.info) log(`  ${id}: · ${m}`);
  for (const m of rep.warnings) log(`  ${id}: ! ${m}`);
  for (const m of rep.errors) problems.push(`${id}: ✗ ${m}`);
  // every enemy start spot stands on walkable ground (a swarm appears there)
  const walk = (x, z) => {
    const d = lv.legend[lv.tiles[Math.floor(z)]?.[Math.floor(x)]];
    return !!d && !d.water && d.walkable !== false;
  };
  for (const o of lv.objects) {
    if (o.type !== 'enemy') continue;
    const bad = enemyStartPoints(/** @type {any} */ (o), walk).filter(([x, z]) => !walk(x, z));
    if (bad.length && !ENEMY_INFO[o.kind]?.flier) problems.push(`${id}: enemy ${o.id}: ${bad.length} start spot(s) off walkable ground`);
  }
  // a level with foes keeps them fallen (contract §1: nothing respawns)
  if (lv.objects.some((o) => o.type === 'enemy') && lv.environment.respawn !== false) problems.push(`${id}: a combat level without respawn: false`);
}
const swarms = [...levels.values()].flatMap((l) => l.objects.filter((o) => o.type === 'enemy' && o.swarm === true));
if (swarms.length > 2) problems.push(`${swarms.length} swarm groups — two in the whole campaign at most (contract §2.7)`);

// campaign.json and the story files: keyed as the levels are (carried from the current files), each
// story file with its own mint
const campaignKeyed = structuredClone(CAMPAIGN);
carryCampaignText(previousOutput(root, `${DIR}/campaign.json`), campaignKeyed, seededMint(`${DIR}/campaign.json`));
const storyMain = structuredClone(STORY_MAIN);
carryStoryFile(previousOutput(root, `${DIR}/${storyFile('main.json')}`), storyMain, seededMint(`${DIR}/${storyFile('main.json')}`));
problems.push(...fileKeyIssues('campaign', campaignKeyed).map((i) => `campaign.json: text keys: ${i.where}: ${i.msg}`));
problems.push(...fileKeyIssues('story', storyMain).map((i) => `${storyFile('main.json')}: text keys: ${i.where}: ${i.msg}`));
for (const [file, scripts] of scriptFiles) {
  const p = `${DIR}/${storyFile(file)}`;
  const text = retagStoryText(previousOutput(root, p, { text: true }) ?? '', serializeStoryText(scripts), seededMint(p));
  problems.push(...fileKeyIssues('storyText', text).map((i) => `${storyFile(file)}: text keys: ${i.where}: ${i.msg}`));
  texts.set(storyFile(file), text);
}

const { campaign, warnings: cw, errors: ce } = normalizeCampaign(campaignKeyed);
problems.push(...cw.map((m) => `campaign.json: ${m}`), ...ce.map((m) => `campaign.json: ${m}`));
texts.set('campaign.json', serializeCampaign(campaign));
texts.set(storyFile('main.json'), serializeStory(storyMain));
for (const f of campaign.story) if (!texts.has(storyFile(f))) problems.push(`campaign.json: story file ${f} is not written`);
const { story, warnings: sw } = buildStory(campaign.story.map((f) => ({ name: f, text: texts.get(storyFile(f)) ?? '' })));
problems.push(...sw.map((m) => `story: ${m}`));
for (const [sid, sc] of Object.entries(story.scripts)) for (const e of parseScript(sc.lines).errors) problems.push(`${sc.file} › ${sid}:${e.line}: ${e.msg}`);

// coverage of every name and field the campaign brought
const scriptLines = [
  ...[...scriptFiles.values()].flatMap((s) => Object.values(s).flat()),
  ...Object.values(STORY_MAIN.scripts ?? {}).flat(),
  ...[...levels.values()].flatMap((l) => l.objects.flatMap((o) => [...(Array.isArray(o.run) ? o.run : []), ...(Array.isArray(o.talk) ? o.talk : [])])),
].map(String);
for (const m of coverage([...levels.values()], scriptLines, campaign)) problems.push(`coverage: no ${m} in the campaign`);

const report = checkCampaign(campaign, (id) => (levels.has(id) ? { level: levels.get(id), warnings: [] } : null), {
  strict: false, readStory: (f) => texts.get(storyFile(f)) ?? null,
});
let nErr = problems.length + report.errors.length;
for (const [id, r] of report.levels) {
  nErr += r.report.errors.length;
  for (const m of r.report.errors) problems.push(`${id}: ✗ ${m}`);
  for (const m of r.report.warnings) log(`  ${id}: ! ${m}`);
}
for (const m of report.info) log(`  · ${m}`);
for (const m of report.warnings) log(`  ! ${m}`);
for (const m of [...problems, ...report.errors]) console.error(`  ✗ ${m}`);
console.log(`check: ${nErr} error(s), ${report.warnings.length + [...report.levels.values()].reduce((n, r) => n + r.report.warnings.length, 0)} warning(s)`);
if (args.notes) for (const b of built) for (const n of b.notes ?? []) console.log(`  note: ${n}`);
if (typeof args.ascii === 'string' && levels.has(args.ascii)) {
  const lv = levels.get(args.ascii);
  for (let jj = 0; jj < lv.depth; jj++) console.log(`${String(jj).padStart(3)} ${lv.tiles[jj]}  ${lv.heights[jj]}`);
}

const rel = path.relative(root, OUT) || '.';
if (args.check) {
  let differ = 0;
  for (const [file, text] of texts) {
    const f = path.join(OUT, file);
    const old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') : null;
    if (old !== text) { differ++; console.error(`${path.join(rel, file)} ${old == null ? 'does not exist' : 'differs from the generator output'}`); }
  }
  if (differ || nErr) process.exit(1);
  console.log(`${rel}: all ${texts.size} files are up to date (byte-identical).`);
  process.exit(0);
}
if (nErr && !args.force) {
  console.error(`not written: ${nErr} error(s) (--force writes anyway)`);
  process.exit(1);
}
for (const [file, text] of texts) {
  const f = path.join(OUT, file);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
}
console.log(`The Bells of Evermere → ${rel}: ${texts.size} files (${[...levels.entries()].map(([id, l]) => `${id} ${l.width}×${l.depth}`).join(', ')})`);
if (nErr) process.exitCode = 1;
