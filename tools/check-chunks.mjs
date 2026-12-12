#!/usr/bin/env node
/**
 * check-chunks.mjs — the build's chunks around the campaigns' audio (CLAUDE.md "Vanquish's audio
 * loads on first use", DRAGON_CAMPAIGN.md §6.9; EVERMERE_CAMPAIGN.md §6.8): each campaign's audio
 * pack is a chunk of its own fetched by a dynamic `import()` the first time one of its tracks,
 * sounds or layers is asked for — VanquishAudio.js (with vanquish/Scores.js) and EvermereAudio.js
 * (with evermere/) — and the score kit they share (vanquish/ScoreKit, ScoreVoices, RenderKit,
 * MusicRenders) a third, imported by the two packs only: a level without them never downloads any
 * of it, and neither campaign downloads the other's scores or recipes.
 *
 * Builds the project with a manifest into a scratch folder (.check/chunks-<pid>/, removed afterwards
 * unless --keep) — or reads a build already made (--dist=<dir> holding .vite/manifest.json, e.g. one
 * made with `npx vite build --manifest`) — and asserts:
 *   - each pack (`src/engine/audio/VanquishAudio.js`, `src/engine/audio/EvermereAudio.js`) is a
 *     dynamic entry of its own chunk, imported statically by no chunk and dynamically by at least
 *     one (the game);
 *   - no manifest key is a module of src/engine/audio/vanquish/ or evermere/ (a static import of
 *     one from the game's side splits it out — and the game chunk preloads it), and at most one
 *     chunk is named after a module of vanquish/: the shared score kit's, imported statically by the
 *     two packs and by no other chunk;
 *   - each pack's track titles (vanquish/Scores.js, evermere/Scores.js) appear in its chunk and in
 *     no other (its scores stayed inside it: the other pack and the kit hold none of them);
 *   - the game chunk (game.html's entry) is at most GAME_KB + 15 kB: the budget is 5f1528d's game chunk
 *     (367.31 kB, the last commit before the Vanquish music overhaul) and 15 kB of growth (2 kB for
 *     the overhaul, 5 kB from 2026-10-16 with the folded legend's tab, 15 kB from 2026-10-21 by
 *     decision), so the limit is 382.31 kB;
 *   - game.html's whole static JavaScript (the game chunk and every chunk it imports statically,
 *     transitively) is at most STATIC_KB + 25 kB: the budget is 1ca3898's (1 671.39 kB, before The
 *     Bells of Evermere) and 25 kB for the campaign's names, formats and hooks that every level loads
 *     (EVERMERE_CAMPAIGN.md §8, D2; review EV-24), so the limit is 1 696.39 kB;
 * and prints the packs' and the kit's sizes (the Vanquish chunk against 70.49 kB, 5f1528d — one
 * VanquishAudio.js — and 72.70 kB, 8eae8ff — the split; what each campaign downloads: its pack and
 * the kit), gzip sizes too.
 *
 * Usage:
 *   node tools/check-chunks.mjs [--dist=<dir>] [--keep]
 * Exit code: 0 all pass, 1 a check failed, 2 the build failed or no manifest was found.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)(?:=(.*))?$/);
  return m ? [m[1], m[2] ?? true] : [a, true];
}));

/**
 * The game chunk's size at 5f1528d (kB, Vite's 1000-byte kB: 367 318 bytes built, taken as 367.31) —
 * the overhaul's base — and the growth allowed.
 */
const GAME_KB = 367.31;
const GAME_BASE = '5f1528d';
const GAME_GROWTH_KB = 15;
/**
 * What game.html downloads before it runs — the game chunk and every chunk it imports statically
 * (kB of 1000 bytes) — at 1ca3898, before The Bells of Evermere, and the growth allowed: the
 * campaign's names, formats and hooks that every level loads (its content is lazy:
 * EVERMERE_CAMPAIGN.md §8, D2).
 */
const STATIC_KB = 1671.39;
const STATIC_BASE = '1ca3898';
const STATIC_GROWTH_KB = 25;
/** The Vanquish chunk at 5f1528d (one VanquishAudio.js) and at 8eae8ff (the split). */
const VQ_KB_5F1528D = 70.49;
const VQ_KB_8EAE8FF = 72.70;
/** The packs: their door, the folder of their scores, their scores' file. */
const PACKS = [
  { name: 'Vanquish', key: 'src/engine/audio/VanquishAudio.js', scores: 'src/engine/audio/vanquish/Scores.js' },
  { name: 'Evermere', key: 'src/engine/audio/EvermereAudio.js', scores: 'src/engine/audio/evermere/Scores.js' },
];
const VQ_DIR = 'src/engine/audio/vanquish';
const EV_DIR = 'src/engine/audio/evermere';

/** @typedef {{ file: string, name?: string, src?: string, isEntry?: boolean, isDynamicEntry?: boolean, imports?: string[], dynamicImports?: string[] }} ManifestChunk */

let outDir;
let scratch = false;
if (typeof args.dist === 'string') outDir = path.resolve(root, args.dist);
else {
  outDir = path.join(root, '.check', `chunks-${process.pid}`);
  scratch = true;
  const { build } = await import('vite');
  try {
    await build({
      root, configFile: path.join(root, 'vite.config.js'), logLevel: 'warn',
      build: { outDir, emptyOutDir: true, manifest: true },
    });
  } catch (err) {
    console.error('check-chunks: the build failed:', err);
    process.exit(2);
  }
}

const manifestPath = path.join(outDir, '.vite', 'manifest.json');
if (!fs.existsSync(manifestPath)) {
  console.error(`check-chunks: no ${path.relative(root, manifestPath)} (build with --manifest)`);
  process.exit(2);
}
/** @type {Record<string, ManifestChunk>} */
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const read = (file) => fs.readFileSync(path.join(outDir, file));
const kB = (bytes) => bytes / 1000;
const gzKB = (buf) => kB(zlib.gzipSync(buf, { level: 9 }).length);

/** @type {{ ok: boolean, label: string, info?: string }[]} */
const checks = [];
const check = (ok, label, info = '') => checks.push({ ok: !!ok, label, info });

// each pack: a dynamic entry, imported only dynamically
for (const p of PACKS) {
  const c = manifest[p.key];
  p.chunk = c;
  check(c?.isDynamicEntry, `${p.key} is a dynamic entry of its own chunk`, c ? c.file : 'not in the manifest');
  const staticImporters = Object.entries(manifest).filter(([, x]) => (x.imports ?? []).includes(p.key)).map(([k]) => k);
  const dynamicImporters = Object.entries(manifest).filter(([, x]) => (x.dynamicImports ?? []).includes(p.key)).map(([k]) => k);
  p.importers = dynamicImporters;
  check(staticImporters.length === 0, `no chunk imports ${p.name}'s pack statically`, staticImporters.join(', ') || 'none');
  check(dynamicImporters.length > 0, `a chunk imports ${p.name}'s pack dynamically (the game)`, dynamicImporters.join(', ') || 'none');
}

// the score kit: no module of vanquish/ or evermere/ is a manifest key; one chunk named after a
// module of vanquish/ at most — the kit's —, imported statically by the packs alone
const modules = fs.readdirSync(path.join(root, VQ_DIR)).filter((f) => f.endsWith('.js')).map((f) => f.replace(/\.js$/, ''));
const keyed = Object.keys(manifest).filter((k) => k.startsWith(`${VQ_DIR}/`) || k.startsWith(`${EV_DIR}/`));
check(keyed.length === 0, `no manifest key is a module of ${VQ_DIR}/ or ${EV_DIR}/`, keyed.join(', ') || 'none');
const kits = Object.entries(manifest).filter(([, c]) => modules.some((m) => c.name === m || new RegExp(`(^|/)${m}-[\\w-]+\\.js$`).test(c.file)));
check(kits.length <= 1, `at most one chunk named after a module of ${VQ_DIR}/ (${modules.join(', ')}): the shared score kit`, kits.map(([k, c]) => `${k} → ${c.file}`).join(', ') || 'none');
const [kitKey, kit] = kits[0] ?? [null, null];
const kitImporters = kitKey ? Object.entries(manifest).filter(([, c]) => (c.imports ?? []).includes(kitKey)).map(([k]) => k) : [];
check(kitImporters.every((k) => PACKS.some((p) => p.key === k)), 'the shared score kit is imported statically by the two packs and by no other chunk', kitImporters.join(', ') || 'none');

// each pack's scores stayed inside its chunk: its track titles there and nowhere else
const jsFiles = [...new Set(Object.values(manifest).map((c) => c.file).filter((f) => f.endsWith('.js')))];
const texts = Object.fromEntries(jsFiles.map((f) => [f, read(f).toString('utf8')]));
for (const p of PACKS) {
  const titles = [...fs.readFileSync(path.join(root, p.scores), 'utf8').matchAll(/title:\s*'([^']{6,})'/g)].map((m) => m[1]);
  const holders = {};
  for (const f of jsFiles) for (const t of titles) if (texts[f].includes(t)) (holders[t] ??= []).push(f);
  const stray = titles.filter((t) => (holders[t] ?? []).some((f) => f !== p.chunk?.file));
  check(titles.length >= 6 && titles.every((t) => (holders[t] ?? []).includes(p.chunk?.file)) && stray.length === 0,
    `${p.name}'s ${titles.length} track titles are in its chunk and in no other`, stray.map((t) => `"${t}" in ${holders[t].join(', ')}`).join('; ') || titles.join(' · '));
}

// the game chunk
const game = manifest['game.html'];
const gameBytes = game ? read(game.file) : null;
const gameKB = gameBytes ? kB(gameBytes.length) : NaN;
const gameLimit = GAME_KB + GAME_GROWTH_KB;
check(gameKB <= gameLimit, `the game chunk ≤ ${GAME_KB} kB (${GAME_BASE}) + ${GAME_GROWTH_KB} kB = ${gameLimit.toFixed(2)} kB`, game ? `${game.file} ${gameKB.toFixed(2)} kB (${(gameKB - GAME_KB >= 0 ? '+' : '')}${(gameKB - GAME_KB).toFixed(2)} kB vs ${GAME_BASE}, ${(gameLimit - gameKB).toFixed(2)} kB left), gzip ${gzKB(gameBytes).toFixed(2)} kB` : 'no game.html entry');

// what game.html downloads statically: the game chunk and the chunks it imports, transitively
if (game) {
  const seen = new Set();
  const walk = (key) => {
    if (seen.has(key)) return;
    seen.add(key);
    for (const k of manifest[key]?.imports ?? []) walk(k);
  };
  walk('game.html');
  const files = [...new Set([...seen].map((k) => manifest[k]?.file).filter((f) => f && f.endsWith('.js')))];
  const staticKB = kB(files.reduce((n, f) => n + read(f).length, 0));
  const staticLimit = STATIC_KB + STATIC_GROWTH_KB;
  check(staticKB <= staticLimit, `game.html's static JavaScript ≤ ${STATIC_KB} kB (${STATIC_BASE}) + ${STATIC_GROWTH_KB} kB = ${staticLimit.toFixed(2)} kB`, `${files.length} files, ${staticKB.toFixed(2)} kB (${(staticKB - STATIC_KB >= 0 ? '+' : '')}${(staticKB - STATIC_KB).toFixed(2)} kB vs ${STATIC_BASE}, ${(staticLimit - staticKB).toFixed(2)} kB left)`);
}

// report
console.log(`check-chunks: ${scratch ? `built into ${path.relative(root, outDir)}` : `read ${path.relative(root, outDir) || '.'}`}`);
const kitBytes = kit ? read(kit.file) : null;
const kitKB = kitBytes ? kB(kitBytes.length) : 0;
for (const p of PACKS) {
  if (!p.chunk) continue;
  const bytes = read(p.chunk.file);
  const size = kB(bytes.length);
  const vs = p.name === 'Vanquish' ? ` — vs 5f1528d ${VQ_KB_5F1528D} kB (one chunk, kit included), vs 8eae8ff ${VQ_KB_8EAE8FF} kB` : '';
  console.log(`  ${p.name} chunk ${p.chunk.file}: ${size.toFixed(2)} kB (gzip ${gzKB(bytes).toFixed(2)} kB)${vs}; with the kit ${(size + kitKB).toFixed(2)} kB`);
  console.log(`    imports ${(p.chunk.imports ?? []).join(', ') || 'none'}; imported dynamically by ${p.importers.join(', ')}`);
}
if (kit) console.log(`  the shared score kit ${kit.file}: ${kitKB.toFixed(2)} kB (gzip ${gzKB(kitBytes).toFixed(2)} kB)`);
for (const c of checks) console.log(`  ${c.ok ? '✓' : '✗'} ${c.label}${c.info ? ` — ${c.info}` : ''}`);
if (scratch && !args.keep) fs.rmSync(outDir, { recursive: true, force: true });
const ok = checks.every((c) => c.ok);
console.log(ok ? 'check-chunks: OK' : 'check-chunks: FAILED');
process.exit(ok ? 0 : 1);
