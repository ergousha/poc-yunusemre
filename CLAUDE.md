# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**Luminati** — a 2.5D pixel-art engine on three.js r186, inspired by Square Enix's HD-2D games:
pixel-art sprites in a lit, shadowed, depth-of-field-blurred 3D diorama. Everything the game shows
or plays (textures, sprites, sounds, music) is generated procedurally at runtime; the engine and game ship no image or
audio files (UI fonts load from Google Fonts first, else from the `@fontsource/*` copies built into `dist/`; the only images in the repo are the documentation
screenshots in `docs/assets/screenshots/`, three of them — `ui-backdrop-*.jpg` — the backdrops the UI
sandboxes draw over). The front page is the **launcher** (`index.html`: a plain English list of
every campaign and level, with links into the game and the editor; no script — the Vite plugin
`tools/vite-launcher.js` writes the list from `public/`, on every request in dev, once in a
build). Three front ends share the engine:
the game (`game.html` → `src/main.js` → `src/game/`), the level editor (`editor.html` →
`src/editor/`) and standalone module test pages (`sandbox/`). Plain JavaScript ES modules,
type-checked through their JSDoc by `tsc` (`checkJs`, `npm run typecheck`; no `.ts` files, no
emit), no framework, no test runner or linter. Levels with `enemy` objects (the shipped one:
Cinderwatch Pass) get real-time ARPG combat (`src/game/combat/`, contract
`docs/contracts/COMBAT.md`); every other level stays peaceful and creates nothing combat-related.
A **campaign** (`public/campaigns/<name>/`, `game.html?campaign=<name>`, spec
`docs/specs/CAMPAIGN_FORMAT.md`) joins levels into one story: `exit` / `entrance` objects, story
flags, chapters, saved games; the game switches levels without a reload (`Game.swapLevel`); around **rooms** (`environment.interior: true`: no
weather, border, outer scenery or god rays inside) it keeps the level the player came from and the
last room set aside (`World.detach` / `attach`), so a door is a light switch, not a level build.
Four demo campaigns ship: *The Ferryman's Lantern* (`ferrymans-lantern`: seams, a story, chapters,
combat), *Emberfall — Open Doors* (`emberfall-interiors`: Emberfall's map with a furnished room
behind every door and the floors above the inn, the windmill and the barn), the cinematic
*Vanquish the Evil Dragon* (`vanquish-the-evil-dragon`, contract `docs/contracts/DRAGON_CAMPAIGN.md`):
arid mountains (`environment.climate: "arid"`), the burning village Sunhallow at noon
besieged by monster packs while a dragon's shadow (`skyDragon`) hurls fire, the Wyrmspine climbed
at golden hour through six swarm waves to the boss Vorthrax, the bonfire festival at night (a
chapter variant); the cinematic look by default (campaign.json `look`), the hero Aldric
(`player.kit: 'swordmaster'`) with a level-10 party of three companions (a cleric, an ice mage, a
greatshield), every cutscene directed with the **set-piece commands** (`shot`, `slowmo`, `flash`,
`title`, `pose`, `effect`) — and the cinematic *The Bells of Evermere* (`bells-of-evermere`,
contract `docs/contracts/EVERMERE_CAMPAIGN.md`, design `docs/design/campaigns/bells-of-evermere.md`):
the year that stopped seven winters ago — the hub Evermere on its iced lake held at the
blue hour of that night (snow falling, `environment.frost`), three regions frozen over their seasons (the
Blossomwood's spring, Saltcombe's summer coast, Amberfield's autumn fields: `environment.season`),
each woken by its bell's toll, whose **Thaw** front rolls over the whole level live toward the camera
(the story's `toll` / `thaw`, `environment.states`), the ice citadel Rimeholt under the aurora and
the Bell Court, where the Hushed King (the hero's grandfather) is released and the hour glides to
dawn, then the spring epilogue (`evermere-spring`, a chapter variant); the hero Linnet
(`player.kit: 'bellwarden'`: a bell-founder's hammer, resonance marks, Peal, Toll, Carillon) from
level 3, a companion joining per chapter (Corin a ranger, Wenna a greatshield, Tin — a silent
Hushguard knight — a warden), four bosses, nothing respawning. The **sky city** — a proof of
concept, the peaceful 128 × 128 level *Aurelis — The City Above the Clouds* (`?level=aurelis`,
contract `docs/contracts/SKY_CITY.md`, design `docs/design/levels/aurelis.md`) — brought floating
islands with faceted shard-rock undersides over a void, a cloud sea with distant islands and peaks
(`environment.sky`), 14 object types owned by `skycity` (a lazily loaded sky kit builds the
white-and-gold cathedral, spires, pavilions, arcades, villas, halos, floating crystals, rune
circles, light beams, statues, banners, planters and floating islets; `vista` is a camera marker),
marble viaducts and balustrades (`bridge` / `fence` `opts.style`), falls into the void
(`waterfall` `drop`), the sky palette and its post look (a look pass against the painting it
answers: the Neutral tone curve, a sky grade, the dome's look — `SKY_POST` / `SKY_DOME` in
`src/game/sky/SkyLook.js`), the dynamic camera (`vista` rectangles: another pitch, distance, lift,
fov, yaw or blur where a grand view opens) and a title camera's own framing that play glides out
of (`environment.titleCamera` `pitch`, `fov`, `lift`, `yaw`, `dof`); and a materials-and-light pass
(contract §13): the gold and marble polished by a patched-Lambert sheen reflecting the live sky
(`src/engine/world/sky/Sheen.js`), the floors and pools mirroring the city through a PostFX scene
stage of screen-space reflections (`FloorReflections.js`, `PostFX.setSceneStage`; the floors'
reflectivity in the HDR scene target's alpha), a bounce-dominant daylight with a lavender haze
(`SKY_LIGHT`, `Climate.showSkyLight`, `LightingSystem.setHaze`) and the sky city's own olive plants
(the tree kind `skycypress`, the lawns `sky_lawn` / `sky_lawn_flowers`: `sky/Plants.js`); and a
gilding pass (contract §14): about twice the gold where the painting has it, in bold
rim-normalled trims (`src/engine/world/sky/GoldTrim.js`: `goldStrip`, `goldPath`, `goldBar`,
`goldBand` at the width classes `GOLD_EDGE`, 0.2 u outlines round the cathedral's lancets, arches and
gables), gold window and door surrounds (`PANE_OPENINGS`), gold handrails over white balusters and
the needles' pale gold ribs (`NEEDLE_RIB`); the gold polished amber by the sheen's two GGX lobes,
whose rims' glints may bloom; in the floor reflections' stage the marble's crease and a warm bounce
beside the gold (`GoldBounce.js`), keyed on the gold's own mark in the scene alpha (`GOLD_MARK`); and
its own street furniture (contract §15): `lamppost` / `signpost` `opts.style: 'gilded'` (`sky/Street.js`:
a marble column under a glowing gold lantern; a marble post with gold-framed blue enamel plaques under
the compass star — the catalog types' colliders, light and text, the kit's materials). The
**story** is data (spec `docs/specs/STORY_SCRIPT.md`): conditions, a line-based script language
(villagers' `talk`, `event` objects with triggers, a campaign's `story/*.json` / `*.story` files:
items, quests, actors, scripts), cutscenes, objects that come and go live, the journal (B); a
campaign or a level with a story gets the lazily loaded `StoryRunner` (`src/game/story/`).
A villager can join the player's **party** (spec `docs/specs/PARTY.md`, `src/game/party/`; at most
3): the story's `party join` (or `__game.party.join`) makes it on demand; members follow the
player's trail and, on combat levels, fight beside them (`MemberCombat`, COMBAT.md §28) by a
combat rule — presets and fields in `src/engine/level/PartyRules.js` — that the player sets in the
tactics panel (G) and the story with `party rule` / `party set`. Demo: Cinderwatch Pass's three —
Sister Ilse (a mystic) and Rook (a ranger) at the Waystone Camp, Sela (a warden) at the Crossroads
Waystone; the level's enemies (its data, nothing scales with the party) and Cinderheart's HP are
balanced for that party of four, so the pass is hard alone.
The **UI** is pixel art after mockup *G · Gilded Today* (reference: the contract
`docs/specs/PIXEL_UI.md` and the code; the mockups were removed 2026-10-10, retrievable with
`git show e55df3e:docs/design/ui-mockups/<file>`) and the game plays in **English, Japanese and
Simplified Chinese** (spec `docs/specs/I18N.md`, names `docs/specs/I18N_GLOSSARY.md`): UI words in
string tables (`t()`), level / campaign / story text translated at display from
`public/i18n/<lang>/` — prose by the **text key** the data holds beside it (`loc(key, english)`: a
GUID made when the text is made and kept through every edit — `textKeys` on objects, level roots,
campaign and story files, a `#line:<GUID>` tag on each script line with text; the code's own lines
have `dlg.*` code keys; a unit records the English it translates, so an edited line shows English
until reviewed), names as terms (`term(name)`); the data holds keys, never translations; the
language is chosen on the title (L) or with `?lang=ja|zh`.

## Commands

```bash
npm run dev        # Vite dev server on 127.0.0.1:5173: / the launcher, /game.html the game, /editor.html (also the level-save API, see below)
npm run build      # multi-page build (index.html launcher + game.html + editor.html) into dist/; public/levels/ is copied; relative (base './'): dist/ works at any path
npm run preview    # serve dist/ (rebuild first; no level-save API there)
npm run check -- --page=<page.html> --query=<query> --out=<name> [--wait=ms] [--script=actions.json] [--width= --height=] [--fps=0] [--strict] [--lang=ja|zh] [--fonts=local|google|auto|google-fail|gstatic-fail] [--base=project] [--dist]
npm run typecheck  # tsc over the JSDoc: tsconfig.json (src/, sandbox/) + tools/tsconfig.json (tools/); exit 1 on error
npm run docs:check # validate every relative link, image and anchor in docs/, README.md, CLAUDE.md
npm run level:check -- <name|file.json> [--strict] [--routes=<file>]   # the generators' level checks on any level file (e.g. one made in the editor); read-only
npm run level:check -- --campaign=<name>   # a whole campaign: every level file (chapter variants too), its story files and the links between them
npm run story:test # Node self-tests: the story language, files and checks (tools/test-story.mjs), then the runtime on a stub game (tools/test-story-runtime.mjs)
npm run api:test   # Node self-test of the dev-server level API on a throwaway server + temp folder (tools/test-level-api.mjs)
npm run level:test # Node self-test of the level checks' story states: overlaps, reachability per state (tools/test-levelcheck.mjs)
npm run i18n:check # content translations per table in public/i18n: untranslated / changed / orphan / no key / broken; one key with two Englishes and a table that is not version 3 are errors (tools/check-i18n.mjs; [--lang=ja] [--table=…] [--strict] [--complete] [--json]); the shipped tables pass --strict --complete
npm run i18n:test  # Node self-test of the tables, lookup chain, extractor, checker, worklist and PO (tools/test-i18n.mjs)
npm run i18n:keys -- [<file|campaign> …] [--shipped] [--check|--assign|--fix]   # the text keys of level / campaign / story files (tools/i18n-keys.mjs): --check (default; nothing named: the shipped tree) missing / stray / repeated keys, one key with two Englishes per table; --assign keys keyless texts; --fix splits copies edited apart (and moves their table units); never writes a generated file
npm run keys:test  # Node self-test of the key library (TextKeys.js), the cleaners, the extractor and i18n:keys on a temp tree (tools/test-text-keys.mjs)
npm run vq:test    # Node: Vanquish's six scores built twice and checked against the orchestration rules — kinds, holds, ranges, LOW_LIMIT, the lane rule, modes, the character guard (tools/test-vq-scores.mjs)
npm run ev:test    # Node: The Bells of Evermere's nine scores built twice on the shared kit — kinds (the bells too), ranges, switchable sections, LOW_LIMIT, the lane rule, the moods as numbers, the motif (complete only in firstspring A) and the Hush Bell's retrograde (tools/test-ev-scores.mjs)
npm run governor:test # Node: the resolution governor's decision on synthetic frames (tools/test-governor.mjs, 48 scenarios) — the documented defaults asserted as literals (13.5 / 8.5 / 0.85 / 1.1 × 1000/60 / 0.7 / 2.1e6) and the constructor's options honoured; frames keeping 60 fps never step (a downclocked GPU, spikes, a reading over slowMs; the window's mean interval, not its last frame), nor a GPU-bound 55 fps whose windows alternate around lateMs; an overload whose late frames keep the GPU busy (busyShare) steps down after 2 s of slow medians (not on a shorter burst; six windows apart) until the frames keep time — or holds still at the floor, nothing settled — and climbs back to 1 in exactly 20 counted windows a step on the median (a burst window in six does not restart it; the samples sort as numbers), also out of a deep downclock (the projection, REN-16) and right at its bar at 0.9 (10.88 ms climbs, 10.965 does not), fastMs alone under a scale of ≈ 0.38, never into an overload or a load that keeps coming back, without ping-pong; windows without timer data read 0 and neither count nor reset; late frames the GPU is not busy across (CPU-bound outside its queries, also under a deep downclock; a 30 Hz cadence, REN-18; another app) do not step, a 30 Hz display whose GPU fills the interval does; the gate's boundary, and slowMs as the down-step's own bar (busyShare 0.7: 13.4 ms holds, 13.62 steps); a hand-back from manual / disabled starts afresh (the window's timer and frames, the counts, the samples, the PostFX window), and from the slider's off-grid scales steps to the floor and to 1, never past them; three known limitations pinned (REN-17, REN-19, REN-20); the pixel budget, manual / disabled / no timer
node tools/check-chunks.mjs [--dist=<dir>] [--keep]   # the build's chunks: each campaign's audio pack a dynamic chunk of its own (VanquishAudio.js, EvermereAudio.js; no module of vanquish/ or evermere/ split out), the score kit they share a third (imported by the two packs only), each pack's track titles in its chunk alone; the game chunk ≤ 382.31 kB (5f1528d's 367.31 + 15), game.html's static JavaScript ≤ 1696.39 kB (1ca3898's 1671.39 + 25; over since the sky city PoC — 1735.18 kB after its materials-and-light pass, 1735.82 kB after the resolution governor's fix, 1736.65 kB after the gilding pass, 1737.32 kB after its street furniture, 1737.34 kB since the merge with master, 40.95 kB over, accepted for the proof of concept, KNOWN_ISSUES SKY-02 — so it exits 1)
node tools/i18n-worklist.mjs --lang=ja --table=<id> [--format=po]   # a translator's worklist into .check/i18n-worklist/ (version 3; PO msgctxt = the GUID); then --merge=<file|dir>; --prune (orphans), --init (new tables / language); --dry-run, --force=<kind>
```

`npm run typecheck` (`tools/typecheck.mjs`) only checks — nothing is emitted, and Vite never
type-checks, so dev and build succeed with type errors. It runs with `strict: false` (no
`noImplicitAny` / `strictNullChecks`): it catches renamed or misspelled members, wrong shapes,
literal unions and call arities wherever the code is typed. Both programs report 0 errors; keep it
so. Rules (JSDoc on new public APIs, `/** @type {X} */ (expr)` casts only where the checker cannot
follow, `@ts-expect-error` only with a reason, lazily created fields declared by module
augmentation in the folder's `types.d.ts`, never a `Foo.d.ts` beside `Foo.js`):
`docs/development/CONVENTIONS.md` §3.1. Why JSDoc and not `.ts`: a conversion would touch
nearly every file and thousands of path mentions in the docs and break the Node generators, which
import `src/` modules directly, while `tsc` over the JSDoc catches the same renames and shape
errors (types guard none of the invariants below; the harness and the generators do).

`npm run check` (`tools/check.mjs`) is the verification tool — the equivalent of running a test. It
starts its own Vite server, drives headless Chrome on the real GPU, reports page errors / console
errors / warnings / failed requests / fps, and writes screenshots + `report.json` to
`.check/<out>/` (gitignored; read the PNGs to judge visuals). Exit code 1 on page errors (2 if
no Chrome/Edge is found or an option is invalid) — by default console errors, warnings, failed requests and throwing `eval`
steps do not fail the run, so read the summary and aim for zero of each; `--strict` makes any of them
exit 1 too (listed on a `Strict:` line). `--page` defaults to `game.html`, `--wait` to 4000 ms and
`--query` to `autostart=1` (`--query=` for none); `--lang=ja|zh` runs the page in Japanese /
Chinese and `--fonts` picks the font source (default `local`: the copies in `dist/`, so screenshots
never depend on the network; both are seeded into the page's `localStorage` once per run, so `goto`
steps and pop-ups inherit them); `--base=project` serves the project under `/project/` (the harness
adds the slashes: Git Bash would turn an argument `/project/` into a Windows path) — the check that
nothing loads from the site root; action scripts whose `eval`s write root paths such as
`import('/sandbox/…')` run without it — and `--dist` checks the build in `dist/` through
`vite preview` instead of the sources (rebuild first). Use a fresh `--out` per run (the harness clears
that folder first); `.check/` exists only locally (gitignored), so never link to it from docs. The action
script format (wait, key, press, eval, shot, fps, click, dblclick, move, mouse, drag, wheel, type,
combo, goto, tab) is documented in the file header: mouse coordinates may be a JS expression string
evaluated in the page (`"drag": "P.path('2d', [[x, z], …])"` aims at world points); `{ "tab": "last" }`
waits for a new tab when the newest is the current one, so right after the editor's F5 it follows
the `luminati-playtest` pop-up (`sandbox/editor_shell.playtest.json`; `goto
game.html?level=local:__playtest__&autostart=1` in the same tab works too). Typical runs:

```bash
npm run check -- --page=game.html --query=autostart=1 --out=game           # Emberfall, skip title
npm run check -- --page=game.html --query="level=starfall-vale&autostart=1" --out=sv --wait=9000
npm run check -- --page=index.html --query= --out=launcher --fps=0 --script=sandbox/launcher.json   # the launcher's list, clicked through
npm run check -- --page=editor.html --query=open=emberfall --out=ed --fps=0
npm run check -- --page=sandbox/terrain.html --out=terrain                  # one module in isolation
npm run check -- --page=game.html --out=game_ja --lang=ja --width=1920 --height=1080    # the game in Japanese at px 3
npm run check -- --page=sandbox/title_ui.html --query=state=plain --out=title --fps=0 --script=sandbox/title_ui.json   # a UI component (also --lang=zh)
npm run check -- --page=editor.html --query=new --out=perf --fps=0 --script=sandbox/editor_perf.json
npm run check -- --page=sandbox/index.html --query= --out=fight --fps=0 --script=sandbox/combat.fight.json   # combat fixture
npm run check -- --page=sandbox/index.html --query= --out=play --wait=0 --fps=0 --script=sandbox/combat.play.json   # fixed-step bot (it loads the level itself)
```

Scripted checks live next to the sandboxes as `sandbox/*.json` (`<module>.actions.json`, variants
such as `terrain.perf.json` / `postfx.nan.json`, `editor_shell.*.json`, `editor_perf*.json`; the
combat set `combat.*.json` — stepped checks on the in-page fixture level of `sandbox/combat_fixture.js`
and on Cinderwatch Pass — and `combat.play.json`, a bot that plays the whole level with real key
events, recruiting the party by talking (`start({ party: false })`: alone), `sandbox/combat_play.js`:
deterministic in fixed step (`&fixedstep=1` with `autostart`; a chunk loaded mid-run lands between two frames;
compare its `summary` line / `digest` between runs; `combat.play.fast.json` draws every 4th frame,
same digest; `combat.play.realtime.json` is the real-time feel check — run that one, and
`combat.programs.json`, alone on the GPU). Page hooks for scripts: `window.__game` (`teleport(x,z)`,
`setTime(h)`, `setWeather(name)`, `talkTo(id)`, `map(open)`, `state()` …; on combat levels also
`__game.combat`: `seed, reset, step, stepUntil, press, move, aim, wake, kill, setPlayer, god,
boss.force/info, path, stats` …) and
`window.__editor` (`app, state, tools, view3d, view2d, textures, ready3d`); on campaigns also
`__game.campaign` (`travel(to, entrance)`, `exit(id)`, `setFlag`, `has`, `save`, `newGame`,
`info()`) — `window.__game` is replaced after every travel, so read it again; with a story also
`__game.story` (`info`, `get`, `set`, `holds`, `give`, `run(lines)`, `fire(id)`, `auto(answers)`,
`skip`, `trace`, `journal`; `auto(true)` answers choices without windows in tests); the full list
(incl. `window.__luminati.loadMs`) is in `docs/specs/AUTOMATION_API.md`. Campaign and story checks:
`sandbox/campaign.travel.json` / `campaign.title.json` / `story.play.json` (the demo story played
through), `campaign.prepare.json` / `campaign.prepare.big.json` / `campaign.prepare.checks.json`
(the next level built ahead, KNOWN_ISSUES CMP-01: travel times, the frames of the walk toward an
exit, the built worlds' hashes; a story change and failed builds before a travel),
`campaign.interior.json` / `campaign.interior.big.json` (rooms: the levels set aside and attached
again — times, hashes, memory, programs, the weather indoors, failure rollbacks; Millbrook and a
128 × 128 town; helpers `sandbox/campaign_interior.js`)
(`--query="campaign=ferrymans-lantern&autostart=1&new=1"`), `campaign.open-doors.json` (the Open
Doors tour: every door and staircase there and back with real key presses and `__game.campaign`
exits — arrivals at the entrances, lights ≤ 12 (+ the 4 VFX lights, parked), no program after an arrival, the town attached
again and the last room kept, travel times, the same memory / scene / programs after a second
tour, a screenshot per room; helpers
`sandbox/campaign_open_doors.js`; `--query="campaign=emberfall-interiors&autostart=1&new=1"`; `campaign.exit-prompt.json`, same
query: a room's *Go out* prompt at the far end of its exit),
`game.look.json` (the page's post look: `?look=cinematic`, the film look of
`src/game/CinematicLook.js` — settings, the stage's programs at load, streaks, a campaign travel;
helpers `sandbox/game_look.js`), `ui.cursor.json` (the gilt mouse cursors, `art/cursors.js`: set on the page by `UI.js`, the
gauntlet on click targets; `--query=autostart=1 --fps=0`), `hud.help-tab.json` / `hud.help-tab.campaign.json` (the folded
controls legend's tab, *[H] Show controls*: no flash at the start, H folds and opens, it steps aside
with the legend; queries in TESTING_AND_VERIFICATION.md), `story.presence.json` (live
story groups on a small level it builds; `--query=autostart=1`), `editor_shell.campaign.json`,
`editor_shell.travel.json`, `editor_shell.story.json` … `story4.json` (editor: scripts, conditions,
the story preview, hidden objects never selected), `editor_shell.textkeys.json` (the editor's text
keys: carried through edits, the read-only key lines, Find, Assign, copy-on-write;
`--query=open=emberfall --fps=0`; it writes and deletes `zz-textkeys-rt`, `-a` and `-b`; helpers
`sandbox/editor_textkeys.js`), `sandbox/story_ui.json` (the
story UI on `sandbox/story_ui.html`), `sandbox/ui.choice.json` (a dialog's mash-proof answers on
`sandbox/ui.html`: Space never answers, F / Enter only once ready — a quiet moment, then 0.2 s of the
armed look; helpers `sandbox/dialog_choice.js`;
also `--lang=ja|zh` and the three sizes); the party: `party.follow.json` / `party.follow.combat.json` /
`party.follow.campaign.json` (the follow, travel, saves; helpers `sandbox/party_follow.js`),
`party.combat.json` (companions in combat; `party_combat.js`), `party.story.json` (the `party`
commands), `party.answers.json` (Space mashed through Sister Ilse's offer never takes it, F after a
pause does; Space mashed on past Captain Maren's talk starts no new one; `"--query=level=cinderwatch-pass&autostart=1" --wait=3000 --fps=0`), `party_ui.json` (the tactics panel and frames on `sandbox/party_ui.html`),
`party.cinderwatch.json` (the companions demo: Sela, Ilse, Rook, a full party; English only; queries in TESTING_AND_VERIFICATION.md).
*Vanquish the Evil Dragon* (all `--strict`; every query and assertion in TESTING_AND_VERIFICATION.md;
the root-path imports in their `eval`s mean no `--base`): the campaign
`vanquish.{opening,siege,waves,boss,festival,journey,tour}.json`
(`"--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1[&story=wyrmspine|lair|festival]" --wait=0 --fps=0`;
`journey` plays a new journey through to the festival's close-ups; helpers `vanquish_story.js`);
combat `combat.vq(.looks).json` (an in-page fixture, `--query= --wait=0 --fps=0`), `fix_core.*`,
`brutes.*.json` (`--page=sandbox/index.html --query= --wait=500 --fps=0`), `swarm.*.json`
(`--query=autostart=1 --wait=3000 --fps=0`), `dragon.{sheet,sky,fight,balance,fix}.json` from
`sandbox/dragon.html` (`"--query=view=poses&set=idle0" --wait=500 --fps=0`; all but the sheet save an
in-page fixture and go to the game), `dragon.{lair,lair.balance,look,escape,village}.json` (the campaign query); heroes `combat.hero(.ui).json`, `party.vq.*.json`,
`fix_party.*` (fixed-step wave and boss probes); the heroes' combat looks — Aldric's `combat.sword.json`,
Seraphine's `party.holy(.lair).json`, Lyra's `party.ice(.lair).json`, Brannoc's `party.earth(.lair).json`
(the campaign query, `--width=1280 --height=720`; `party.ice` with `&story=wyrmspine`, every `.lair`
with `&story=lair`; helpers `combat_sword.js`,
`party_holy.js`, `party_ice.js`, `party_earth.js`), each with a `.none.json` on Cinderwatch / Emberfall
(`"--query=level=cinderwatch-pass&autostart=1" --wait=3000 --fps=0`: no look there; the sword's, holy's and
earth's are inline and run with `--dist` too), the four together `vq_vfx.stack(.lair).json` (three volleys of
payoffs on one frame; lights, quads, draw calls and programs asserted, the white per layer reported; helpers
`vq_vfx_stack.js`), Lyra's pieces alone on `sandbox/ice_crystals.html` / `ground_frost.html` with their
`.json`; the world `arid.valley.json`, `arid.editor.json`,
`siege.*.json` on `sandbox/siege.html?case=burning|siege|festival|…`, `fix_siege.*` (the villagers on
Sunhallow, fixed-step determinism); direction `story.cine(.title,.open).json` (`--query= --wait=500
--fps=0`), `fix_director.*`; audio `vq_audio.json` (`--page=sandbox/vq_audio.html --query= --wait=500
--fps=0`, 38 checks, ≈ 2.5 min, alone on the GPU; `only=cost` the timing gates, `stems=1`, `sec=52`;
`old=<copy>` + `vq_audio.compare.json` the compare mode, `sandbox/vq_compare.js`), `vq_lazy.json`
(no Vanquish audio fetched on Emberfall, Ferryman's Lantern, Cinderwatch; `--query=autostart=1 --wait=0
--fps=0`); the campaign's suites assert the music too (`missed` 0, a line's track within 0.5 s).
*The Bells of Evermere* (all `--strict`; every query and assertion in TESTING_AND_VERIFICATION.md
§8.2.2; the campaign query
`"--query=campaign=bells-of-evermere&autostart=1&new=1[&story=<preset>]" --wait=0 --fps=0` — presets
`waking`, `waking-chimes`, `waking-stag`, `tides`, `tides-gullet`, `harvest`, `harvest-mawkin`,
`harvest-toll`, `rest`, `court`, `spring`, `hub-tides`, `hub-harvest`, `hub-rest`; helpers
`sandbox/evermere_story.js`, `window.EV`): the campaign `evermere.{smoke,hub,tour}.json` (`hub` and
`tour` go on to the presets themselves), `evermere.spring.json` (`&story=spring`; also `--lang=ja|zh`) and
`evermere.{opening,journey}.json` and `king.xp.json` (the journey's XP with the path's fights) (without `autostart`: from the title), the regions
`evermere.{blossomwood,saltcombe,amberfield}.json` (`&story=waking|tides|harvest`) and the finale
`evermere.{rimeholt,finale}.json` (`&story=rest|court`), all at `--width=1280 --height=720` (helpers
`evermere_lead.js`, `evermere_regions.js`, `evermere_finale.js`); the thaw `thaw.{valley,melt,timing,hostile}.json`
(`--page=sandbox/thaw.html --query=case=valley|small`; `melt`, `timing` alone on the GPU),
`thaw.{campaign,stage,tour}.json` (the campaign query, `&story=waking|waking-stag|tides`),
`thaw.editor.json` (`--page=editor.html --query=new --fps=0`) and `frozen_year.smoke.json` (`--query=`); the seasons
`seasons.{spring,summer,autumn,winter,winterday,aurora,frozen}.json` (`--query= --wait=0 --fps=0`),
`seasons.{campaign,hub,bluehour}.json` (`&story=waking`), `seasons.streaks.json` (`&story=rest`), `seasons.editor.json` (`--page=editor.html --query=new
--wait=2500`; every query in SEASONS_LOOK.md §9.1); the props `props_ev.{gallery,gpu}.json`
(`--query=[evhour=<h>] --wait=0 --fps=0`), `props_ev.textures.json` (`--page=sandbox/props_ev.html`),
`props_ev.kits.json` (`--query= --wait=0 --fps=0`: it goes to `&story=rest`, then `court`), `props_ev.scene.json` (any level: meshes, vertices, a
position hash); the combat core `combat.ev.{pack,core}.json` (`--query= --wait=0 --fps=0`; fixtures
`sandbox/combat_ev.js`), `combat.ev.core.look.json` (`&story=rest`), `combat.ev.continue.json`
(`&story=waking`), `combat.ev.editor.json` (`--page=editor.html --query=open=emberfall --fps=0`);
the hero `bellwarden.json` and `bellwarden.{look,frost,dps,art,ui}.json` (`--query= --wait=0 --fps=0`; helpers
`sandbox/bellwarden.js`), `bellwarden.none.json` (Cinderwatch / Emberfall, `--wait=3000`: no kit
fetched) and `bellwarden.cast.json` (on Emberfall: no CharacterKit fetched; 96 sheets against
`bellwarden.cast.hashes.json`); the foes `foes_ev.{art,fight,night,probe}.json`
(`--page=sandbox/index.html --query= --wait=0 --fps=0`, `art` `--wait=300`) and
`foes_ev.field.{bw,sc,af,rh}.json` (`&story=waking-chimes|tides-gullet|harvest|rest`); the bosses
`guardians.{rimehart,mawkin,probe}.json`, `gullet.{fight,probe,probe.careless,look,levelup,trace}.json` and
`king.{fight,toll,release,probe,probe.careless,look,review}.json` (`--query= --wait=0 --fps=0`: each
saves its in-page fixture and goes to the game; the probes several minutes each),
`guardians.sheet.json` (`--page=sandbox/guardians.html --query=kind=rimehart --wait=800`),
`guardians.look.json` (`&story=waking`; it goes on to `harvest`), `gullet.arena.json`
(`&story=tides-gullet`), the viewers `sandbox/gullet.html` / `king.html`; the audio `ev_audio.json`
(`--page=sandbox/ev_audio.html --query= --wait=500 --fps=0`, alone on the GPU; `only=cost|music|sfx|amb`)
and `ev_lazy.json` (`--query=autostart=1 --wait=0 --fps=0`: no Evermere audio on Emberfall, the
Ferryman's Lantern, Cinderwatch, Vanquish, none of Vanquish's on Evermere); in Node `npm run ev:test`.
*Aurelis*, the sky city: `sandbox/vista.json` (every vista's weights and framing against the
level's data, a real-key walk into the Grand Viaduct's, a framing round trip and photo mode inside
one, Emberfall without any; root-path imports in its `eval`s: no `--base`;
`npm run check -- --page=game.html "--query=level=aurelis&autostart=1" --out=vista --wait=6000 --fps=0 --strict --script=sandbox/vista.json`);
the pages `sandbox/sky_props.html` (the props gallery in the game's World:
`?type=&kind=&opts=&view=&yaw=&dist=&pitch=&hour=&dof=&style=&fall=&clean=`, `window.SKY`),
`sky_world.html` (a 72 × 60 sky level stored as `local:skytest` and played) and
`sky_textures.html` (the 26 sky textures, the materials lit under the sheen; `sky_textures.json`); `game_levels.html?case=everything`
places every sky type too. `sandbox/sky_gold.json` (+ `sky_gold.js`, `window.SKYGOLD`; the gilding
pass's check: programs at load = after its own 22-view tour (`SKYGOLD.TOUR`: the standard tour's
views and hours without its rain and clear-again stops), ≤ 300 draw calls a view (its golden-hour
establishing framing ≤ 306), 16 lights, the canvas's alpha 255, then at the standard views V F C L S
E P G the gold's shares and widths by the one gold mask — the painting's targets where the gilded
city meets them fail when missed; the accepted trade-offs (SKY_CITY.md §14.5: the cathedral at the painting's
scale at F and C, the mid band's walls at F, C and L, L's near band, the median line and one-pixel
share at F and C) are reported in each check's JSON (`reported`) and fail only past a regression
bound round `ab9e2d7`'s own value (`SKYGOLD.G3` ± `TOL`) — passes on `ab9e2d7`, fails 16 assertions
on `523da2d`; ≈ 2 min; root-path imports: no `--base`; the governor pinned at 1; targets and bounds
in TESTING_AND_VERIFICATION §8.2.3):
`npm run check -- --page=game.html "--query=level=aurelis&autostart=1" --out=sky-gold --wait=0 --fps=0 --width=1600 --height=900 --strict --script=sandbox/sky_gold.json`.
`sandbox/fingerprint.json` is the TASK_PLAYBOOKS §16 fingerprint script. The launcher: `sandbox/launcher.json`
(its links against the level API's lists, a Play and an Edit clicked through; `--page=index.html --query= --fps=0`,
also with `--base=project`); the sandbox gallery: `sandbox/gallery.json` (`--page=sandbox/index.html --query= --fps=0`:
every page linked, every link resolving). Content text on screen
(run in `--lang=ja` and `zh`; both fail on any `window.__luminati.content.misses`):
`sandbox/i18n.tour.json` (`i18n_tour.js`: one level's villagers, signs, regions, map;
`--query="level=<name>&autostart=1" --fps=0`, without `autostart` the title too) and
`i18n.campaign.json` (`i18n_campaign.js`: the four campaigns, the story, the party;
`--query= --wait=0 --fps=0`, it navigates itself; asserts no English, unlike `party.cinderwatch` /
`campaign.open-doors`, which run in English).
Headless fps is capped by the compositor (~57–60); use `postfx.enableTimings(true)` GPU timings,
CPU timings and `state().drawCalls` for performance work (`renderer.info` reads 0 in the game — the
debug stats reset it every frame). The game's resolution governor (`src/game/ResolutionGovernor.js`,
`docs/architecture/GAME.md` §11.2) steps `engine.renderScale` by 0.1 between 0.7 and 1 on the median of its last five 0.5 s
windows' GPU time — each PostFX stage's minimum in the window, summed (`postfx.takeTimingsWindow()`;
`state().gpuMs`) —: down only while the frames are late too (the window's mean real frame interval
over `lateMs`, 1.1 × 1/60 s) **and the GPU is busy across them** (the median at least `busyShare`,
0.85, of that interval), up when the median, projected to the next step's pixels, stays under the
down-step's bar (`slowMs`; or under `fastMs` as it is). On a quiet GPU every level holds scale 1;
late frames that leave the GPU idle much of their interval — another run sharing the GPU (its
reading is a minimum, which another client's work does not lift), the CPU's work outside the GPU's
queries, a 30 Hz cadence — do not step it, while an overload of the page's own or a CPU wait inside
a timed stage (it reads as GPU time: KNOWN_ISSUES REN-17, an accepted limitation) can — so pin it for
per-pixel looks and A/Bs (`__game.game.resolution.enabled = false; __game.engine.renderScale = 1`,
TOOL-30). It is reactive only: a GPU-bound 54.5–60 fps stays at 1 (+12 ms at 1600 × 900:
17.7–18.2 ms on average, its windows at or under `lateMs`, never 4 late in a row).
`sandbox/governor.json` (+ `governor_check.js`, `window.GOV`; alone on the GPU, no `--base`) checks
it in the game, judging every window by the documented thresholds written into the check (never the
governor's own fields; `ready()` fails when those differ): every standard view holds 1 with +0 and
+3 ms of an extra pass; +20 ms steps it down at both sizes on every page (asserted: a first step
within 6 s of the load) and no overload is left standing above the floor (the last 6 windows late,
slow and busy without a step fail) — +12 ms is held to that rule only (at 1080p it stepped in every
run; at 1600 × 900 it may not: reactive only); a window reads each stage's cheapest frame (`GOV.api`:
a pass alternating ≈ +0 / +6 ms frame by frame); once the load goes it is back to 1 within 50 s at
both sizes, also where the driver's downclock holds a lower scale over `fastMs` (REN-16; a stall
fails); 25 ms of CPU work a frame outside the GPU's queries (`GOV.cpu`) and a 30 Hz cadence
(`GOV.cadence`) leave it at 1.

Level generators (deterministic; re-run after editing, never hand-edit their output):

```bash
node tools/make-starfall-vale.mjs      # → public/levels/starfall-vale.json (128×128); refuses to write if validation fails (--force to inspect; --out=<scratch>.json for a dry run; --check)
node tools/make-sample-hamlet.mjs      # → public/levels/sample-hamlet.json (--out=<scratch>.json to write elsewhere; --check: write nothing, exit 1 unless the file matches byte for byte)
node tools/make-cinderwatch-pass.mjs   # → public/levels/cinderwatch-pass.json (96×120, combat); validate() (20 rules) + coverage(); --check / --out= / --force / --ascii
node tools/make-gildhaven.mjs          # → public/levels/gildhaven.json (128×128 town, 68 villagers); validate() (routes, roofs ≤ 3 % of path tiles); --check / --out= / --force / --ascii
node tools/make-ferrymans-lantern.mjs  # → public/campaigns/ferrymans-lantern/ (the demo campaign: campaign.json, 5 level files, story/main.json + story/dialogue.story); checkCampaign before writing; --check / --out=<dir> / --force
node tools/make-emberfall-interiors.mjs # → public/campaigns/emberfall-interiors/ (Emberfall — Open Doors: the town read from public/levels/emberfall.json + 10 rooms); coverage of every interior type; checkCampaign; --check / --out=<dir> / --force / --verbose
node tools/make-vanquish-the-evil-dragon.mjs # → public/campaigns/vanquish-the-evil-dragon/ (Sunhallow 88×96, the Wyrmspine 96×128, the festival variant, story files); strict checkLevel with its own paths and set-piece colliders + coverage of every set-piece name; checkCampaign; --check / --out=<dir> / --force / --ascii=<level>
node tools/make-bells-of-evermere.mjs  # → public/campaigns/bells-of-evermere/ (19 files: campaign.json, 8 level files — the forge room, Evermere 92×80 and its spring variant, the Blossomwood, Saltcombe, Amberfield, Rimeholt, the Bell Court — story/main.json + 9 .story files; one module per level in tools/evermere/, the shared parts in common.mjs, the regions' dressing pass in regionDress.mjs); Vanquish's build tail: strict checkLevel in its story states + coverage() of every name Owners.js gives `evermere` and every new field, command, kit and class; checkCampaign; --check / --out=<dir> / --force / --quiet / --notes / --ascii=<level>
node tools/make-aurelis.mjs            # → public/levels/aurelis.json (128×128 sky city, peaceful); checkLevel with its 14 routes and the sky rules + planIssues + coverage() of every type Owners.js gives `skycity`, each kind / colour, the bridge / fence / waterfall extensions, opts.y and the sky fields; refuses to write if a check fails; --check / --out= / --force / --ascii / --quiet / --strict
```

All nine generators reproduce their committed files byte for byte (sample-hamlet pins each
object's key order itself, so a change to `createObject`'s key order does not touch its file).
`make-emberfall-interiors.mjs` reads `public/levels/emberfall.json` (it never writes it): an edit
to Emberfall changes the campaign's town on the next run (`--check` then fails until it is re-run).
Each generator keys its output (`keyLevel` in `tools/lib/levelgen.mjs` → `assignTextKeys`: the keys
of its previous output — the file at its default path — carried over, a chapter variant sharing its
base's, new ones seeded by the file, so `--check` stays byte for byte) and fails on any text-key
issue; the interiors generator copies Emberfall's keys and fails on a town text without one (key it
with `npm run i18n:keys -- --assign public/levels/emberfall.json`). Keys travel with their texts:
an inserted, reordered or renamed text keeps its translation, an edited one keeps its key and
shows English until reviewed — run `npm run i18n:check` after regenerating (TASK_PLAYBOOKS §26).
Gildhaven's checks live in `tools/lib/levelcheck.mjs` (`checkLevel`), shared with
`tools/check-level.mjs` (`npm run level:check`): reachability, stairs, bridges, waterfalls,
overlaps, what the north-looking camera cannot see past roofs and crowns — errors for a broken
level, warnings for the composition rules (`--strict`: errors too); on a sky level
(`environment.sky`) a bridge may span the void, a fall with a `drop` pours into it, floating props
(and anything at an `opts.y`) hang anywhere, the sky city's buildings collide and stop view rays
as their builders do (`skycityColliders` / `skycityVolumes` in levelgen.mjs: copies of the
builders' formulas — update them with the builders). Run it after editing a level
in the editor (the shipped levels report 0 errors); a level's
story problems (`src/engine/level/StoryChecks.js`: script parse errors with line numbers, unknown
villagers / places / speakers, events missing what their trigger needs) are listed as `story:`
lines. Where objects' `when` / `unless` apply (a campaign's levels, a level with a story) the
checks run once per **story state** (`src/engine/level/StoryStates.js`: every combination of what
the conditions test, by independent groups — up to 64 states on a 128 × 128 level, else a sample
that the report names): objects never there together do not overlap, and what is reached only in
some states is a warning naming them ("reached only with `bridge-mended`: …").
`--campaign` adds `tools/lib/campaigncheck.mjs` (`checkCampaign`): exits that lead to
existing levels and entrances (an entrance missing in one chapter variant is a warning), seams that
agree (variants too), the story files (undeclared items / quests / scripts / actors, stages, flags
read but never set), and a flag fixpoint from the start level (exits that can never open).

## Contracts and docs (read before changing a module)

- **`docs/ai/AGENT_ONBOARDING.md` — read first in a fresh session** (golden rules, verification
  loop, where to find things); `docs/ai/TASK_PLAYBOOKS.md` has step-by-step recipes and
  `docs/ai/KNOWN_ISSUES.md` the known traps. `docs/README.md` indexes all documentation and says
  which document is the source of truth for what.
- `docs/ai/CINEMATIC_CAMPAIGNS.md` — before building a cinematic campaign or any feature split over
  many agents, read its §1 and the reading path for your part: the lessons of *Vanquish the Evil
  Dragon* (what a campaign gets by data, beats, contract and stubs, reviewers by lens, cutscene
  direction, set pieces, balance, audio, bundle, languages, checklists).
- `docs/contracts/EVERMERE_CAMPAIGN.md` — before touching *The Bells of Evermere* or what it brought
  (the thaw, seasons and the aurora, its props, enemy pack, bosses, the bellwarden, its audio): the
  build contract — formats §5, features §6, interfaces §7, invariants §8, deviations §13; the look
  `docs/design/SEASONS_LOOK.md`, the combat core COMBAT.md §30, the campaign's design page and checks
  `docs/design/campaigns/bells-of-evermere.md`.
- `docs/contracts/SKY_CITY.md` — before touching the sky city or what it brought (floating islands
  and their undersides, `environment.sky`, the sky kit and its 14 types, viaducts, balustrades and
  falls into the void, the sky palette, camera vistas, the sheen, the floor reflections and the
  gilding): the build contract — names and formats §4, file ownership §5, interfaces §6, invariants
  §7, the level plan §8, deviations §11, the materials-and-light pass §13, the gilding pass §14 (the
  gold trims, the polished gold, the stage's crease and warm bounce, the scene alpha's rule), the
  street furniture §15 (the gilded lamppost and signpost); the level's design page `docs/design/levels/aurelis.md`.
- `docs/design/COMBAT_VFX.md` — before improving or adding a combat effect: why effects are cut-out,
  the tools in the code (FX quads, `soft`, the opt-in halo, glow texels, 3D crystals, ground frost,
  spell lights, the gust), the numbers that worked, the measured pitfalls and a checklist.
- `ARCHITECTURE.md` — engine conventions, the visual target (§1) and the binding module contracts.
- `docs/contracts/LEVEL_EDITOR.md` — the `luminati-level` JSON format, object catalog, optional level fields,
  editor architecture, tool interface, storage and performance design.
- `docs/contracts/COMBAT.md` — the combat contract: enabling, controls, rules, enemies, boss, the
  core ↔ enemy interfaces, combat sprites / VFX / audio / UI, Cinderwatch Pass, budgets, tests;
  its last section (§27) lists the deviations kept at integration and after the review.
- `docs/specs/PIXEL_UI.md` — the UI's contract: the art scale and small screens, the art kit and
  type roles (API), every component's recipe in art px, the interfaces between components and
  callers, and (§9) where the code departed from mockup G; it supersedes ARCHITECTURE.md §4.8's look.
  `docs/specs/I18N.md` — languages, string tables, content text (keys, `loc()` / `term()`,
  `public/i18n/`, the checker, worklist and tours) and the fonts; `docs/specs/I18N_GLOSSARY.md` —
  the names and terms.
- `docs/architecture/modules/*.md` — what each engine module actually implements today (verified
  against the code). The code is the truth where a page differs from ARCHITECTURE.md.
- `README.md` — features, controls, editor workflow and shortcuts, performance numbers.
- **Contract types** (the type-checked copies of the contracts' interfaces; where the contract text
  and the code differ they follow the code): `src/engine/level/types.d.ts` (`Level`,
  `LevelEnvironment`, `LevelSpawn`, `TileDef`, `ObjectType`, `LevelObject` — a union derived from
  `OBJECT_TYPES` through `@satisfies`, so a new catalog type or default is typed automatically;
  optional fields without a default go into `ObjectExtras`), `PropResult` (`src/engine/world/Props.js`),
  `src/game/combat/types.d.ts` (`CombatContext`, `Brain`, `HitSpec`, `ProjectileSpec`,
  `MarkerSpec`, `CombatHooks` …; `EnemyKind` / `EnemyDef` in `combat/defs.js`), `Tool` /
  `PointerEv` / `ToolPreview` (`src/editor/tools/index.js`), `GameHooks` (`src/game/Game.js`),
  `EditorHooks` (`src/editor/EditorApp.js`), `LuminatiHooks` (`src/main.js`) and the `window.__*`
  members (`src/globals.d.ts`). The full list: `docs/development/CONVENTIONS.md` §3.1.

Changes to contracts must be additive (never rename or change the meaning of a contract member;
the two deliberate exceptions were the engine's rename to Luminati — every format id, browser key
and hook renamed, the former names no longer read — and the removal of gamepad support);
update the docs — and the contract's typed copy — when adding behaviour.

**No fallback or backward compatibility unless it is explicitly asked for.** A feature change
or upgrade supports only the new names, formats and behaviour: no readers of old format ids or
file versions, no migration of old saves or browser storage, no fallback to old keys or settings,
no alias for a renamed member. Rewrite the shipped data to the new form instead, delete a
migration tool once its migration is done (git history keeps it), and say in the report (and the
commit message) what data players or level authors may hold that no longer loads.

## Architecture

**Engine (`src/engine/`, public API re-exported by `src/engine/index.js`)** — `constants.js` (PPU,
LEVEL_HEIGHT …) and `utils/math.js` (seeded RNG, hash2, fbm2), `core/` (Engine loop with ordered
systems, keyboard and mouse Input actions — no gamepad —, CameraRig, EventEmitter), `audio/` (AudioSystem: procedural
SFX, ambience, music), `render/` (GlobalUniforms; PostFX: MSAA HDR scene target → DOF → bloom →
OutputPass tone map → grade), `pixel/` (PixelCanvas drawing primitives, Palette, TextureLibrary,
character/prop sprite generators), `sprite/` (Sprite3D billboards, SpriteManager, BlobBatch contact
shadows, instanced Foliage), `fx/` (Particles, GodRays),
`lighting/` (LightingSystem 24 h palette, LightPool, Sky), `world/` (TileMap, Water, PropFactory +
`props/*`, SpatialSplit, ShadowCasters), `level/` (format, catalog, builder, storage, LevelMap),
`ui/` (DOM overlay: dialog, banner, title, HUD, minimap/world map, debug panel; combat HUD, boss
bar, world labels, announcer, death screen — all pixel art on the kit below), `i18n/` (`I18n.js`:
the language, `t()`, `registerStrings`; `ContentText.js`: `loc()` / `term()`, the content tables,
the misses; `ContentKeys.js`: the text keys — readers, cleaners, `#line:` tags, minting;
`TextKeys.js`: keys carried through edits, for the editor, the generators and the tools, never in
the game's chunks; `ContentStrings.js`: the extractor, tools only; `strings/*.js`: the core UI
string tables).
Combat additions are opt-in: `fx/FxQuads` (one instanced atlas-quad batch), `fx/GroundMarkers`
(terrain-draped telegraph decals), `pixel/MonsterSprites` + `pixel/FxSprites`, the `Sprite3D`
option `combatFx`, `Input.addBindings` / `enableMouseButtons`, combat SFX and music tracks. Combat code imports these from their own files and `vite.config.js` marks them
side-effect free, so peaceful levels fetch no combat chunk (the combat UI reaches `UI` through
`UI.useCombatUI(classes)`; its CSS is `ui/combat.css`). `Engine#manualStep` (`?fixedstep`) is an
opt-in manual-stepping mode for bots.

**The pixel UI and languages (`src/engine/ui/`, `src/engine/i18n/`; PIXEL_UI.md, I18N.md)** — the UI
root carries the art scale (`UiScale.js`: `--px`, one art pixel = whole device pixels, 2 up to 1919
px wide, 3 at 1920 × 1080, 4 at 2560 × 1440; `--fpx` = ⌈px / 2⌉ for half-size type; small screens
keep px 2 — the corner groups shrink only below 1024 × 600, centred groups only when they do not
fit, the big windows reflow) and G's palette (`--g-<token>`). Components draw with the kit: `art/`
(painters, frames, gems, bars, keycaps, the logo, portraits from character sheets, icons, the map
art, the mouse cursors — the root sets them on the page), `layout/type.js` (ten type roles per language and scale, `txt()`, `measure()` — canvas,
CJK paired punctuation in the DOM) and `layout/layout.js` (`group()` and friends: placement in art
px of G's 640 × 360 frame), and follow the scale with `onScale(parent, fn)`. `FontLoader.js` loads
the fonts — Jersey 10 / 15 and Tiny5, DotGothic16 + Noto Sans JP or Noto Sans SC — **from Google
Fonts first, else from the `@fontsource` copies Vite emits into `dist/`** (a failure remembered a
day), builds the CJK lines' size-adjusted Jersey aliases per scale and, with `GlyphFont.js`, the
pixel glyphs for arrows and ♪; `ensure(text)` loads a string's glyph slices, `fontsIn` asks.
`src/main.js` boots the language (`?lang=`, the saved choice, English), the core strings, the fonts
and the content tables (`loadContentTables`, before `new Game`; a play-test's `&i18n=<table>` adds
the table its `local:` level's keys come from; every display site reads the key from the object it
shows); `Game`
awaits `ui.fontsReady` in `_buildLevel` after the villagers. A feature registers its own string namespace when it starts
(combat, party, story, campaign, `worldfx`, `story-ui`), so a page without it loads none. The
title's language row calls `Game.setLanguage` (save + reload; no hot switch). Hooks:
`__game.setLanguage`, `state().lang` / `fonts`, `__luminati.fonts` / `content`.

**Combat (`src/game/combat/`)** — `CombatSystem` (imported and created by `Game` only when `levelHasCombat(level)`)
owns a sub-stepped combat clock with a combat-local hit-stop (`engine.time.timeScale` is never
touched), the player kit (`PlayerCombat`), enemies (`Enemy` + `ai/*` brains, which see only the
`CombatContext`; they chase and walk home on the `Nav` walk grid and stay in their `region`
zone), hits, projectiles, pickups, waystones / chests, the shop wares, the boss arena, feedback
and `window.__game.combat`. Game frame order: `combat.update` → `player.update` → `combat.afterPlayer`
… `weather.update` → `combat.applyLook`. Its per-kind data are split by owner (`defs/*.js`,
`ai/<kind>.js`, `src/engine/pixel/monsters/<kind>.js`, `pixel/fx/*Fx.js`, `fx/presets/*.js`); the
set-piece additions (COMBAT.md §29) — the ambient step, a `SkyDragon` per `skyDragon` object (at
most 2), `besiege` / `swarm` groups, status effects, taunt and ward, the swordmaster kit — exist
only where a level uses them, and so do the heroes' combat looks (`combat.looks`: the ice mage's,
cleric's, greatshield's and swordmaster's look stages, lazy chunks; see the invariant below).
(Only the story's `slowmo` scales `engine.time.timeScale`.)

Modules don't talk to each other for per-frame sync; they share `render/GlobalUniforms.js`
(`uTime`, `uNight`, wind, camera yaw/position, sun direction/colour, fog colour). Custom shaders
reference those uniform objects directly.

**Level pipeline** — a level is plain data (`src/engine/level/LevelFormat.js`: legend + one string
per row for `tiles` and `heights`, `environment`, `spawn`, `objects`). `serializeLevel` output must
round-trip byte-identically (opening a level in the editor and saving it unchanged leaves `git diff`
empty). `normalizeLevel` writes defaults into files, so a new default (catalog `defaults`,
`DEFAULT_ENVIRONMENT`, a default-legend tile) changes every level on its next save — prefer optional
fields that are absent by default, or re-save/regenerate all shipped levels in the same change. The game (`src/game/World.js`) builds a level by `buildLevelTerrain` + `LevelObjectBuilder`
(one PropFactory call per object), then wires each result: lights → `LightPool`, emissives →
`LightingSystem.registerEmissive`, emitters → `Particles`, colliders / walk rects → `TileMap`.
Levels wider or deeper than 64 tiles take the `BIG_LEVEL_BATCHING` path (k-d split merges, box
culling, shadow-only proxy casters); small levels keep the original single-merge path and must
render identically. `src/main.js` resolves `?level=<name>` (`public/levels/<name>.json`) or
`?level=local:<slot>` (browser storage); the default is `emberfall`.

**Campaigns** — `src/game/campaign/`: `CampaignFormat.js` (the `campaign.json` file; node-safe:
levels by id, `at` positions on the campaign plane, start, chapters, flags), `CampaignStorage.js`
(fetching it and its levels, preloading), `CampaignState.js` (flags and the saved game,
`localStorage` `luminati.campaign.<name>`), `CampaignRuntime.js` (exits — walk-in or Space —,
arrival at an entrance / across a seam / at the spawn, `travel` behind the fader, chapters,
combat progress between levels, the campaign world map, `__game.campaign`), `LevelPreparation.js`
(the level behind the nearest open exit built ahead in idle-time slices: a `World` made with
`defer` — nothing in the running game until `attach()` — used by the travel while its file and
story presence key still match). `Game` has a
persistent half (`init`) and a level half (`_applyLevel` + `_buildLevel`); `swapLevel` detaches
the level (combat disposed first: it undoes its UI, bindings and stick zoom), builds the next one
(or finishes and attaches the one built ahead),
**then** disposes the old world (shared programs stay compiled) and runs init's warm-up behind the
fader. Around rooms (`environment.interior`) the campaign keeps levels set aside instead
(`CampaignRuntime._aside`: the parent and the last room, never a combat level; `swapLevel` with
`keep` returns the level left detached — `World.detach`, actors out of the scene —, with `kept`
attaches one again: no build, no warm-up; spec: CAMPAIGN_FORMAT.md §6.3). Exits, entrances and story conditions (`when` / `unless`, villagers' `flag`) are level
objects read through `src/engine/level/Travel.js`. Saves (`CampaignState`, version 2) hold the
story's `StoryState` (and `fallen`: the foes fallen in packs not yet defeated on `respawn: false`
levels); play-tests save under `….test`; no save before `onStart`. A `campaign.json` may set the
page's `look` (`?look=` wins), the `player` (`name` — the speaker `player` —, `preset`, `spec`,
`kit: 'swordmaster'`), a new journey's combat `progress` and `controls` (`time` / `weather: false`:
T / R off, out of the legend).

**Story (`src/game/story/`, spec `docs/specs/STORY_SCRIPT.md`)** — the language is Node-safe:
`src/engine/level/StoryCondition.js` (conditions and names, import-free — what every level loads:
code outside the story runtime and the editor imports conditions from it, never from the parser),
`StoryScript.js` (scripts: a line's kind from its first characters, blocks by indentation,
`parseScript` → nodes with line numbers; re-exports StoryCondition) and `StoryChecks.js`; story
files `src/game/campaign/StoryFormat.js`. Two condition rules: `when` / `unless` / `requires` /
a chapter's `when` read one bare name as a flag (`cachedCondition`), an event's `if`, a goal's
`done` and scripts as scripts do (`cachedScriptCondition`: `if: gold` is the purse). `StoryRunner` (created by `Game._createStory` only when
`campaign || levelHasStory(level)`, imported lazily with its UI — `ui.useStoryUI`, `STORY_PURE` in
`vite.config.js`) belongs to the persistent half: `attachLevel` / `detachLevel` follow
`_buildLevel` / `_detachLevel`; it runs one script at a time holding the player (`game.busy`),
queues triggered events, directs the camera (`ownsCamera`: `_updatePlayCamera` skipped, DOF on its
focus), walks actors on the walk grid (`combat/Nav.js`, built lazily), and decides presence
(`present(obj)`): `World.applyStory` toggles the live story groups (props with one `when` /
`unless` pair, `LIVE_STORY_TYPES` in Travel.js), villagers `setPresent`. `StoryState` holds the
values (flags are variables = 1, items, gold, quests, once keys, visits, homes, the day, the
event runs pending at a save); `storyReader` there is the one resolver conditions read through —
the runtime's and the campaign's at boot. The story clock is the campaign's hour; the game setting
it (Continue, a new journey) calls `story.resyncClock()` — no day, no `time` events. Events with
`background: true` run in a second lane beside play (`bgRuns`: `bark` lines, emotes, villagers
walking; they hold no one, wait while the player is held, and yield villagers to the main lane;
`StoryScript.backgroundIssue` refuses what needs the player). The set-piece commands (STORY_SCRIPT.md
§5, §9.2): `shot` frames the camera through `CameraRig.setFraming` / `orbit` / `resetFraming`
(clamped to `FRAMING_LIMITS`, the rig's own limits never written; waits unless `nowait`), `slowmo`
scales `engine.time.timeScale` while the script's clocks keep real time, `flash` / `title` are the
story UI's `ScreenFlash` / `TitleCard` (the card above the fader), `pose` plays sheet frames,
`effect` plays `src/game/story/Effects.js` (its pools primed when the level is attached). A run
queued first whose top-level first `fade` is `fade in` opens the game on black.

**Party (`src/game/party/`, spec `docs/specs/PARTY.md`)** — `Game.ensureParty()` makes the party
(its chunk, `ui.usePartyUI`, the G binding) on the first join or a save holding members;
`game.party` belongs to the persistent half, the records (`PartyRecord`) to `StoryState.party`
(saved with a campaign), the members' actors (`PartyMember`) to the level (`attachLevel` at the end
of `_buildLevel`, `detachLevel` in `_detachLevel`; never kept with a room set aside). A member's
villager is hidden on every level while it is a member (`Party.holds`, `StoryRunner.present`).
On a combat level `CombatSystem.addAlly(member)` gives it a `MemberCombat`; each enemy's update
reads its **target's** view as `ctx.player` (the player's unless a companion drew it).

**The Bells of Evermere's systems** (contract `docs/contracts/EVERMERE_CAMPAIGN.md`; each one lazy,
loaded only by a level that uses it) — **the frozen year**: `environment.frost` (`until` a condition;
`cover`, `at`, `ice` — walkable water ice —, `falls`, ≤ 3 local `patches`) and `environment.states`
(≤ 8 `{ when, time, weather, soundtrack, aurora, streaks, cover }`, the last holding wins per field);
weather `frost` (not in R's cycle: data and the story only). `src/engine/world/ThawField.js` (game
chunk, tiny, no three.js) is the state everyone reads (`thawField.frozen`, `at(x, z)` 0 frozen … 1
thawed, `version`, `onPass`); `src/game/thaw/` writes it: `LevelStates.js` (a chunk Game loads for a
level with a frost or states: `game.thaw`; `applyLevelStates` at every arrival, Continue and
build-ahead, `levelStatesChanged` on a story change before `World.applyStory`, `game.envNow` +
`game.on('env')`), `ThawKit.js` (`SnowCover.loadThawKit`, a frozen level's world only: the thaw
patch — the snow-cover patch's variant with its own program key, chained onto every lit surface —,
the water's ice through the one water program's uniforms, frozen falls), `ThawFront.js` / `ThawFx.js`
(the front: 4 rings at most — the front and ≤ 3 patches —, ≈ 13 s across 120 tiles, its steam,
glints and snow and the one-shots as it passes, into pools primed at load), `Frost.js` (fetched at a
story's first `thaw` / `wait thaw`). Story commands: `toll <bell id> [strength]` (`world.bells` from
`PropResult.bell`), `thaw [<who|place|x z>] [<seconds>]` (presence changed meanwhile is staged: a
group switches as the front reaches it), `time <h> <seconds>` (glides, fixed-hour levels too),
`wait thaw`. **Seasons**: `environment.season` (spring, summer, autumn, winter; beside `climate`),
`aurora`, `cinematic.streakThreshold`, `foliage.cropAreas`; the **season kit** — `SeasonKit.js`
(`levelNeedsSeasonKit`, `loadSeasonKit`, `needSeasonKit`) loads the chunk `SeasonKitParts.js` (the
season textures, `props/SeasonTrees.js` — `blossom`, `maple`, `goldbirch`, `snowpine`, `bare` — and the
builders of `belfry`, `ship`, `monument`, `smithy`, `props/Belfry.js`, `Ships.js`, `Monuments.js`,
`Smithy.js` with `textures/evermereProps.js`) in `World.buildSteps` (the editor at start), never the
set-piece kit; `src/game/season/SeasonLook.js` (`Climate.loadSeasonLook`, a level with a season or
an aurora: the season keyframes and `game.season`, the aurora's light updated after the weather, the
Sky's `uAurora`). **The enemy pack**: `src/game/combat/packs/index.js` (`ENEMY_PACKS`,
`registerEnemyPack`, `packsFor`) — `CombatSystem.load` imports the packs of the level's kinds before
the presets, sheets, FX atlas and enemies; `ENEMY_PACKS.evermere` imports `packs/evermere/core.js` —
the core's part, registered first: the ice gate's frames, marker styles `frost` / `crack`, the
release's words, the pulse with safe zones, the marks' look, the submerged fade; COMBAT.md §30 —
beside `packs/evermere/index.js`, which lists the owners' modules in order (`defs*.js` first, then
the kinds' modules and `HushToll.js`, the Hush Bell's toll — a level system), each `register(api)`
through `packs/api.js` `COMBAT_PACK_API` (`registerEnemyDefs`, `registerBrain`, `registerMonsterKind`,
`registerFxModule` — frames `late` ≥ 3 —, `registerPresets`; `packs/index.js` adds the owner's
`registerSystem` and `registerMarkerStyles`) or the editor's `packs/editorApi.js` (`EDITOR_PACK_API`). **The bellwarden**: `combat/kits/bellwarden.js`
(her hammer combo, the marks, Peal / Toll / Carillon; her slots `BELL_SKILLS` stay in rules.js) and
`BellwardenFx.js` (a `LookStage`: gold cut-out rings, the 3D bells of `fx/SpectralBells.js`), lazy
chunks `CombatSystem.load` imports where `game.playerKit === 'bellwarden'`. **The cast's sprite
parts** (`weapon: 'hammer'` with `gear.hammerGlow`, `hat: 'crown' | 'greathelm'`, `hoodTrim`,
`gear.crest: 'anchor' | 'plain'`) are `src/engine/pixel/CharacterKit.js`, a chunk `loadCharacterKit`
installs before a level whose villagers, player or party use one (`Player.js` `characterKitFor`,
awaited by `Game._buildLevel`; the editor at start; `usesCharacterKit`; drawing one before throws). **Owners**:
`src/engine/level/Owners.js` (`OWNED.evermere`: types, kinds, effects, weathers, stones, tree kinds,
behaviours; `ownerOf`, `ownedElsewhere`, `ownedBy`) decides which generator's `coverage()` covers a
name; `setpiece` keeps meaning "runs the ambient step".

**The sky city** (contract `docs/contracts/SKY_CITY.md`; lazy, loaded only by a level that uses
it) — `src/engine/world/SkyKit.js` is the door (static, Node-safe: `skyOf(env)`, the one reader of
`environment.sky`, re-exported by `LevelLook.js`; `levelNeedsSkyKit`, `loadSkyKit`, `skyKit`,
`needSkyKit`); it imports the chunk `SkyKitParts.js` in `World.buildSteps` (the editor at start):
`assembleSkyKit()` registers the 26 textures of `pixel/textures/sky.js` (`SKY_TEXTURE_NAMES` in
`textures/names.js`) and the sky tops' map colours and returns the frozen parts table — the
builders of `src/engine/world/sky/*.js` (`Cathedral`, `Spires` and their `Gothic` helpers, `Civic`,
`Decor`, `Magic`, `FloatingIsles`, `Viaduct`, `SkyFall`, `Plants`' `buildSkyTree`; every material
from `materials.js` `skyMaterials`, whose gold, marble and floors wear the sky sheen), the world
steps `undersideSteps` (`Islands.js`) and `skySurroundingSteps` (`SkyScenery.js` + `CloudSea.js`)
and the hook `addSkySheen` (`Sheen.js`: the TileMap's sky floors and marble, after the undersides,
before the snow patch); `Plants.js` registers the sky lawns as organic and grass tops and the sky
ground sprites (GroundDetail grows their olive meadow on a sky lawn). PropFactory's methods of the
13 built types, `PropFactory.tree` for a sky kind (`SKY_TREE_KINDS`), `bridge` / `fence`
with `opts.style` `'viaduct'` / `'balustrade'` (exactly the wooden bridge's walk rects and rail
colliders, the fence's colliders; a viaduct's deck walks as `ground: 'stone'`), `lamppost` / `signpost`
with `opts.style` `'gilded'` (the catalog types' colliders, one night light, text and interaction) and ObjectBuilder's
`waterfall` with a `drop` (no pool, no splash; `World._skyFall`: its roar at the lip) call
`needSkyKit`. On a sky level (`environment.sky`, even `{}`) `World` builds the islands' undersides
after the terrain (a faceted heightfield of shard rock, 3 meshes — rock, moss, crystal —, no shadow:
`world.undersides`) and the surroundings instead of the forest and outer ground (the cloud sea,
banks, wisps, the distant islands and peaks: 4 draw calls, `world.skyScene`; `stats.sky`), the
TileMap takes `edgeAO` (0.62), and `Climate.js` shows `SKY_KEYFRAMES` / `SKY_DUST`
(`src/game/sky/SkyLook.js`, data, static) and the dome's `lowerClouds` (0.8; 0.25 elsewhere) and,
before the level builds, its post look — `SKY_POST`: Neutral tone mapping (`showSkyToneMapping`,
the keyframes' `exp` are tuned for it) and, on the diorama look, the sky grade (`showSkyGrade`:
exposure 1, vignette 0.1, no grain or chromatic aberration, a cool highlight lift that spares the
gold — `highlightsWarm` 1, GradeShader's `uHighlightsWarm`, 0 elsewhere: the grade bit for bit —,
near-neutral shadows); `SKY_DOME`: the dome's `horizonExponent` 0.28 and `cloudBand` 0.7
(`showSkyDome`; `Sky.HORIZON_EXPONENT` 0.5 and 0 elsewhere: the old shader bit for bit); `SKY_LIGHT`:
the day shadows' radius 4 and the fog's lavender haze tint (`showSkyLight` → `LightingSystem.setHaze`;
the lighting's own back elsewhere) — and gives the page's own back, exactly, on any other
level; the editor's `SceneryPreview` builds both too, and its preview shows the curve, the dome and
the light (`showLevelSky`). **The floor reflections** (`src/engine/world/sky/FloorReflections.js`, a
chunk of its own): on a sky level `Game._buildLevel` makes `game.reflections` (one per page) and sets
it as PostFX's scene stage (`setSceneStage`: between the scene pass and the DOF, its own target read
in place of the scene target; timer label `reflect`) with the level's water for the pools; the sky
sheen's floors write their reflectivity into the HDR scene target's alpha only while the stage
holds `SHEEN_MASK` on (its scene pass), the gold its mark `GOLD_MARK` (5), the pools' mask 32 over
the water's alpha (a pool from 9; 1 … 9 nothing reflects, so an additive glow is never a pool); the
far floor — a texel under 3 px on screen — reflects per pixel, a nearer texel one snapped ray; its
composite also darkens the marble's concave junctions (the crease) and warms the marble beside the
gold (the bounce: `GoldBounce.js`, a ½-res key on the gold's mark and a blur, by day), both only
inside the city's box (`reflections.setCity`, which `_buildLevel` sets beside `setWater`), five
programs; `strip({ crease, bounce })` is a measurement hook (recompiled programs); `_detachLevel`
takes it off (`release()`).
**The title camera's own look** (any level): `environment.titleCamera`'s optional `pitch`, `fov`,
`lift`, `yaw` (the drift's centre), `dof` — and with any of them a `distance` outside the zoom range
(alone it stays clamped: no other level's title changes) — show while the title is up
(`Game._showTitleLook`); play glides out of it over 2.6 s into the play
view and its vistas (`_beginTitleGlide` / `_blendTitleGlide`, `CameraVistas.snap()`; Q / E and the
zoom wait; a story camera or a travel ends it). **Camera vistas** (`src/game/CameraVistas.js`, any
level): `vista` rectangles (`pitch`, `distance`, `lift`, `fov`, `yaw`, `dof`, `minY`) weigh 1
inside and fade out over `blend`, blend by weight with the level's framing and ease in two 0.55 s
stages (a teleport snaps); `Game._applyLevel` makes them (`game.vistas`, null without any) and
`_updatePlayCamera` applies them — never in photo mode or under a story framing — through
`CameraRig.distanceScale` / `yawOffset` (`viewDistance` / `viewYaw`: where the camera is placed;
the move basis and `uCameraYaw` follow; at 1 / 0 the rig computes exactly what it did), `rig.lift`,
the fov, the fog start and the DOF's `maxBlur` / `tiltCenter`; `state().camera` adds `view` and
`yawOffset`. `OWNED.skycity` holds the 14 types.

**Levels on disk** — `public/levels/*.json`. `emberfall.json` is the single source of truth for the
demo village (edit the JSON or use the editor);
`starfall-vale.json` is generated — change it only through `tools/make-starfall-vale.mjs`;
`cinderwatch-pass.json` is generated — change it only through `tools/make-cinderwatch-pass.mjs`
(helpers in `tools/lib/levelgen.mjs`); `gildhaven.json` (a 128 × 128 town) is generated — change it
only through `tools/make-gildhaven.mjs` (same helpers; tour: `sandbox/gildhaven.tour.json`);
`aurelis.json` (the 128 × 128 sky city) is generated — change it only through
`tools/make-aurelis.mjs` (same helpers; in neither the title's `SHIPPED_LEVELS` nor the
translation tables: English only); `brightwater-crossing.json` was built by hand in the editor. NPC `script` ids refer to hand-written
conversations in `src/game/dialogue.js`; otherwise NPCs use their data `dialogue` + built-in
`action` (rest / shop / music); their own lines are code keys (`loc('dlg.<conversation>.<name>',
'English')`). The content tables (`public/i18n/<lang>/`, version 3: `{ terms, units }`, units
keyed by the data's GUIDs) change only through `tools/i18n-worklist.mjs` (and `i18n:keys --fix`,
which moves a split key's units).

**Editor (`src/editor/`)** — `EditorState` is the single source of truth: every mutation runs in a
transaction (`begin/commit`, auto-wrapped otherwise) so one stroke = one undo step; `change` events
carry dirty object ids and tile rects. Tools (`tools/*`, registry in `tools/index.js`) are
view-agnostic; `map2d/Map2DView` and `viewport3d/Viewport3D` only translate pointer input into
`PointerEv` map coordinates, forward left-button strokes to the active tool and render the level +
tool preview. The 3D view uses the real engine with incremental work: `TileMap.updateTiles` /
`rebuildChunkSteps`, a one-job-per-frame queue during strokes, per-chunk prop batching, a shore bake
in a worker. `tools/vite-level-api.js` (dev server only) implements `GET/PUT/DELETE /api/levels` (under the server's base),
writing `public/levels/<name>.json`; play-test stores the level in the `__playtest__` browser slot
(a level outside a campaign plays with the table of the file it was opened from: `&i18n=<origin>`).
Text keys (`src/editor/textKeys.js`): `addObject` / `insertObjects` / `updateObject` /
`setLevelProps` carry them inside the edit's transaction, with copy-on-write against the
campaign's other files and the file a *Save As* left (`state.sharedTexts`); the inspector shows
them read-only with Copy (`ui/keyView.js`); Edit › *Find by text key…*, Level › *Assign text
keys*; opening and saving never touch them.

## Invariants that are easy to break

- **The point-light count is fixed from the first frame — the level's lamps (at most 12) + 4
  combat VFX lights.** The lamps: one per light descriptor up to 12, else 12 shared; the editor
  preview and campaigns always have 12 — the engine `LightPool` with `fixed: true`, a campaign's
  handed to every `World` it builds. The combat VFX lights (`src/engine/lighting/VfxLights.js`,
  `VFX_LIGHT_COUNT` = 4, a small chunk of its own): `Game.init` makes them on every page and every
  level — peaceful or combat, a single level, a campaign and its rooms — before the first level is
  built, parked at intensity 0 far below the world while free, handed to effects by
  `World.acquireSpellLight`; an effect never takes a lamp, and no level file is read to decide
  them (the editor preview builds no `Game`: lamps only). Adding/removing lights or toggling
  `light.visible` recompiles every shader. Fade intensities instead; big levels share the 12
  through `LightPool` (retarget + crossfade). Likewise switch shadows with
  `lighting.settings.shadows` (sets `shadow.intensity` to 0), never by flipping `castShadow`.
- **Shader warm-up compiles against `postfx.sceneTarget`** (the linear HDR target), not the canvas;
  new materials/effects that appear mid-game must be warmed at load or they hitch.
- **Determinism:** procedural content uses the seeded `RNG` / `hash2` / `fbm2` from
  `src/engine/utils/math.js`, never `Math.random()`.
- **Nothing loads from the site root:** the project may be served under a sub-path
  (`npm run dev -- --base=/project/`; the build is relative — `base: './'` — so one `dist/` works at
  any path). Page code builds every URL from `import.meta.env.BASE_URL` (`<base>levels/…`,
  `<base>i18n/…`, the level API `<base>api/levels` — LevelStorage's `levelsApi()`; `./` in the build,
  resolved against the page) or relative to the page or module (`./src/main.js`,
  `import('../src/…')`, `new URL(…, import.meta.url)`), never `/levels/…` or `/api/…`; the level
  API's routes live under the base. Check with `npm run check -- --base=project` and, after
  `npm run build`, `npm run check -- --dist --base=project`.
- **Level data is untrusted:** look a name read from a level up with `isOwnKey` / `ownValue`
  (`src/engine/utils/own.js`), never `TABLE[name]`, which lets `"constructor"` / `"__proto__"`
  pass (KNOWN_ISSUES LVL-17); check with `sandbox/game_levels.html?case=hostile` and its script
  `sandbox/game_levels.hostile.json`.
- **Only the new names exist:** format ids are `luminati-*` and browser keys
  `luminati.*`; nothing reads a file or save written under the engine's former name. A seed never
  hashes a literal holding the engine's name (the TileMap's nameless-map seed is the numeric
  `NAMELESS_MAP_SEED`).
- **Conventions:** Y up; tile `(i, j)` covers `x∈[i,i+1], z∈[j,j+1]`; rows run toward +Z; world height
  = level × 0.5 (`LEVEL_HEIGHT`); 16 texels per world unit (`PPU`); camera yaw 0 sits on +Z looking
  −Z (screen-down = +Z). Pixel textures go through `makePixelTexture` / `PixelCanvas#toTexture`
  (NEAREST mag). Tone mapping happens once in PostFX's OutputPass; `LightingSystem` owns
  `renderer.toneMappingExposure`. The curve is ACES, on a sky level Neutral (set by
  `Climate.showSkyToneMapping` before the level builds, the renderer's own back on any other).
- **Live look settings are rewritten every frame:** `Weather.update` sets `postfx.settings.grade`
  temperature/saturation and `lighting.settings.*Mul` (the editor preview does too). Tune
  `weather.tuning`, `Game._tunePost` (the diorama; `?look=cinematic` adds `CINEMATIC_LOOK` from
  `src/game/CinematicLook.js`) or `KEYFRAME_OVERRIDES` (`src/game/config.js`) instead; the
  per-weather look itself lives in `src/game/WeatherLook.js`, shared by the game and the editor. A
  level's `environment.climate` swaps the lighting's 24 h keyframes (`src/game/Climate.js`
  `applyClimate` on every level applied — `ARID_KEYFRAMES`; a level without one gets the defaults
  back) and the camera dust; tune the arid palette there (ARID_LOOK.md §7). A sky level
  (`environment.sky`) shows the sky palette whatever its climate or season — tune it in
  `src/game/sky/SkyLook.js` (`SKY_KEYFRAMES`, `SKY_DUST`; the post look `SKY_POST`, the dome
  `SKY_DOME`, the light beyond the keyframes `SKY_LIGHT` — the day shadows' radius, the fog's haze —;
  the materials' sheen in `sky/Sheen.js` `SHEEN_KINDS`, the floor reflections in
  `FloorReflections.js` `REFLECT_DEFAULTS`). There `Climate.applyClimate` writes `SKY_POST`'s
  grade over `_tunePost`'s (diorama look only) and `Weather` takes per-level bases like `levelFog`:
  `levelGrade` (the grade's
  temperature / saturation), `levelExposure` (the day exposure) and `levelFill` (the sky fill,
  `hemi.color`), eased by how open the view is (`weather.vistaWeight` = `Game._viewOpenness()`: the
  vistas' weight, 1 on a title with its own look) and by the sun's height, `levelRain` (the
  rain's fog and exposure), `levelShade` (the opened view's trims taken back as the camera faces
  the sun) and `levelLift` (the highlight lift by the view, written into PostFX's
  `grade.highlightsLift`) — change them in `SKY_POST`, never by poking `weather.tuning`.
- **Catalog coupling:** a new `TILE_TYPES` char, `OBJECT_TYPES` type, NPC action/behaviour, critter
  kind or emitter preset makes `make-starfall-vale.mjs` fail its `coverage()` check (writing
  nothing) until the generator places it; a new object type also needs a `case` in
  `LevelObjectBuilder.build` or it silently builds nothing at run time (`npm run typecheck` fails on
  a prop type without one, and on a prop type without a `PropFactory` method;
  `docs/ai/TASK_PLAYBOOKS.md` §0–1). Types flagged `combat: true` (`enemy`, `chest`, `waystone`),
  every `ENEMY_KINDS` kind and every `CHEST_UPGRADES` value are covered by
  `make-cinderwatch-pass.mjs` instead; types flagged `campaign: true` (`exit`, `entrance`) and
  `story: true` (`event`, `marker`), every `EVENT_TRIGGERS` value, talk scripts and actors by the
  demo campaign's `make-ferrymans-lantern.mjs`; types flagged `interior: true` (the furniture of
  rooms — `bed`, `table`, `chair`, `shelf`, `hearth`, `counter`, `rug`, `staircase`, `wardrobe`,
  `wallWindow`, `sacks`, `src/engine/world/props/Furniture.js`) by the interiors demo's
  `make-emberfall-interiors.mjs` (Starfall skips them all and stays peaceful; recipes:
  TASK_PLAYBOOKS §19 add an enemy kind, §20 tune combat). The set pieces of Vanquish the Evil
  Dragon — types flagged `setpiece: true` (`fire`, `debris`, `crag`, `garland`, `skyDragon`;
  `isSetpieceType`), kinds with `ENEMY_INFO[k].setpiece` (`drakeborn`, `ashhound`, `wyrmcaller`,
  `kobold`, `whelp`, `emberimp`, `dragon`), the villager behaviours `SETPIECE_BEHAVIOURS` (`panic`,
  `dance`, `cheer`, `cower`), their kinds, stones, walls, roofs, tree kinds, party classes and
  set-piece story commands — are covered by `make-vanquish-the-evil-dragon.mjs`'s `coverage()`;
  Starfall's and Cinderwatch's coverage skip them. A name a campaign **owns** in
  `src/engine/level/Owners.js` (`OWNED.evermere`: the types `belfry`, `ship`, `monument`, `smithy`,
  the eight Evermere kinds, the effects `toll` `thaw` `petals` `leaves` `memory` `crows`, the weather
  `frost`, the stones `ice` / `snow`, the five season tree kinds, the behaviour `still`) is covered by
  that campaign's generator alone (`make-bells-of-evermere.mjs` requires every one) and skipped by
  the other generators' `coverage()` (Starfall's, Cinderwatch's, the interiors' and Vanquish's filter
  their lists with `ownerOf`), so their outputs stay byte for byte; a
  new name of the campaign goes into `OWNED` as well as into its catalog list. Likewise
  `OWNED.skycity` — the sky city's 14 types, `vista` included, and its tree kind `skycypress` — is
  covered by `make-aurelis.mjs` alone (its `coverage()` requires every one, every kind and colour of
  them; its `planIssues()` refuses a tree of any other kind).
- **Per-level state lives in the level half.** Anything created from the level (meshes, sprites,
  emissive registrations, colliders, listeners) must be created in `Game._applyLevel` /
  `_buildLevel` (or by `World`) and released in `_disposeDetached` / `World.dispose`, and a module
  that holds the world, the tile map or the player must be re-pointed on `swapLevel` (Weather,
  the debug panel and `window.__game` are), or a campaign's travel leaks or reads a dead level.
- **Levels without a story must not notice it:** no `StoryRunner`, story UI / CSS, `journal`
  binding or per-frame story work unless `campaign || levelHasStory(level)` (`game.story === null`;
  Emberfall 57 programs, same fingerprints); `World` with `story: null` takes the old path.
  `when` / `unless` on a single level apply only when it has a story. A live story group is merged
  into the level's batches and hides by collapsing its vertex ranges (`World.storyRanges`; never
  recompute those batches' bounds while one is hidden), and its lamps fade through
  `LightPool.setHidden` (never add or remove a light). New script commands go into
  `SCRIPT_COMMANDS` (parser), `StoryRunner._cmd`, `scriptRefs` / the checks, the editor's
  reference (automatic) and `tools/test-story.mjs` (runtime behaviour: `tools/test-story-runtime.mjs`);
  a command that shows text also into `scriptTextSlots` (its line then holds text and carries a
  `#line:` tag, `holdsText`; TASK_PLAYBOOKS §25).
- **Levels nobody joins on must not notice the party:** no party chunk, CSS, binding, DOM, program
  or per-frame work until the first join (`game.party === null`, no `state().party`); a member's
  sprite uses the player's material kind of the level (no program at a join); with no companion
  every enemy reads the player's view (the combat bot alone, `party: false`, is unchanged by party
  code); no enemy stat scales with the party (a level is tuned for the party it offers).
- **Peaceful levels must not notice combat:** on a level without enemies no combat module, sheet,
  material, pool, DOM node or binding is created (`game.combat === null`; the 4 combat VFX lights
  are the one exception: every level has them, parked — the point-light invariant); Emberfall keeps 57
  programs. Combat-only bindings (J/K/L/U/I/O/C/1–4, mouse buttons) are registered
  at runtime by `CombatSystem`. The combat program count after warm-up must equal the count after a
  full fight (`sandbox/combat.programs.json`); existing sprite sheets stay pixel-identical
  (`sandbox/sprite_art.hashes.json`, checked by `sprite_art.combat.json`). A new combat-only engine
  module is imported from its file (not the barrel) and listed in `COMBAT_PURE` (`vite.config.js`),
  or it lands in the chunk every peaceful level downloads.
- **The ambient step is for set-piece levels only:** while a story run holds the player,
  `Game.update` passes `ambient` and `CombatSystem` runs its idle foes, a boss's intro, the sky
  dragons, shots, FX and sprites — but only when `CombatSystem.setpiece` (a `skyDragon`, a set-piece
  kind, a `besiege` or `swarm` group). Nothing lands in it (no hit, splash, strike or aggro; the
  combat clock, the enemy clock and the wards stand) and a fight never starts in it; on any other
  level (Cinderwatch Pass's talk-script joins) foes stand still in a scene and the bot's digest
  (`978c16d7`) stays (COMBAT.md §29 V1, V2, V17). The Bells of Evermere's hazards — the Hush Bell's
  toll (`ctx.pulse` with safe zones: lit braziers' `world.warmth`, Linnet's Toll bell), Old Gullet's
  holes — harm only while a fight is engaged, never in a scene, and no damage depends on a free
  visual slot; a boss whose arena waits for the player (its intro fired) keeps the fight engaged only
  within `ENGAGE.range` of the player (COMBAT.md §30 E13, D4 — Vanquish's lair approach too).
- **Poses need the festival sheet, chosen at build:** `Game.posed` (`posedNames`: every `pose <who>`
  of the level's events, talk and the story files' scripts, `* pose` alternatives too) makes those
  villagers — and, on a level without enemies, the player and the members (`PartyMember.posedBy`) —
  with `FestivalPoses.js`'s sheet (the plain sheet byte for byte plus the pose columns); everybody
  else keeps the plain sheet (`sprite_art` hashes unchanged). A villager posed only by lines run
  later (`__game.story.run`) has no frames: it stands, with a warning.
- **The heroes' looks exist only where their hero can fight:** `CombatSystem.load` imports, in
  parallel and before the player and the allies, `src/game/party/IceSpellFx.js` (`combat.ice`: 3D
  crystals, ground frost), `HolySpellFx.js` (`combat.holy`) and `EarthSpellFx.js` (`combat.earth`: 3D
  rock spikes, the ward dome) only where `classMayFight('icemage' | 'cleric' | 'greatshield', …)` holds
  (`src/game/party/mayFight.js`: a party record of the class, a villager carrying its weapon — `icestaff`,
  `holystaff`, `greatshield` —, a `party join … as <cls>` line), and `src/game/combat/SwordmasterFx.js`
  (`combat.sword`: the 3D swords, the player's director `pc.look`) only where `game.playerKit` is
  `'swordmaster'` — each its own lazy chunk (`glowSpots.js` a shared one); none is fetched on
  Cinderwatch Pass or Emberfall (the `.none` suites). Likewise the bellwarden's kit
  (`src/game/combat/kits/bellwarden.js`) and look (`BellwardenFx.js`, `fx/SpectralBells.js`, her three
  particle presets registered by the stage) only where `game.playerKit` is `'bellwarden'`
  (`bellwarden.none.json`); her look follows the same rules (one field light + at most one minor,
  gold cut-out — never additive white on snow —, visuals only). Each is a `LookStage` (`combat.looks`; types in
  `src/game/combat/types.d.ts`): warmed at load (`warmup` / `endWarmup`, so programs at load = after a
  full fight: Sunhallow 79, the Wyrmspine and the lair 75, the `party-vq` fixture 56; Emberfall 57 and
  Cinderwatch 63 unchanged), updated once a frame after the allies, lights dropped on a reset,
  disposed on travel. They are visuals only — the cleric's and the greatshield's driven by hook calls
  from `MemberCombat`, the swordmaster's by `PlayerCombat` through `pc.look`; never touch timing, hits,
  hit-stop, `sys.rng`, `shake` or an enemy sprite's flash from them; the cleric's stage is the only
  writer of the heroes' highlights. Their lights are the game's combat VFX lights
  (`World.acquireSpellLight`: one field light per hero, re-targeted across its moves, plus minor
  sparks — at most one, the ice mage's two —, released on every exit, dark while hushed), never a lamp and never one added; every hero's
  flashes age on the frame's own time (not held through a hit-stop), their part above the hold ×
  dayK(0.25), and a combat sprite in its hit flash takes the point lights only × (1 − the flash)
  ([COMBAT_VFX.md](docs/design/COMBAT_VFX.md) §4.8, KNOWN_ISSUES COMBAT-27). In a story scene on a set-piece level (the ambient step)
  every look settles out in 0.25 s of frames (lights dark at once; held marks come back after it); the
  map or a talk only holds it. A stage drawing a `halo: 1` quad calls `quads.enableHalo()` with no
  argument (`HALO_STRENGTH`); a new FxQuads effect keeps `halo` 0; a new FX atlas frame names its
  generation (`late: true` = 1; the swordmaster's eight are `late: 2`; The Bells of Evermere's
  frames — the pack's through `registerFxModule`, which refuses one below 3, and the bellwarden's —
  are `late: 3`; a later batch takes the next) and a retired one stays in its module's `RESERVED`, so no frame moves (COMBAT.md §28, pixel.md
  §5.6). Recipe: TASK_PLAYBOOKS §31.
- **Fire goes through the flame batch:** a set piece's or a burning house's flames, glow and sparks
  are collected in a `FlameSet` and merged per level by `mergeFlames` (`World.flames`,
  `src/engine/world/props/FlameBatch.js`: 3 draw calls for every fire of a level, its three
  materials made at build so the warm-up compiles them); never a `createFlame` mesh per fire
  (SIEGE_AND_FESTIVAL.md §4).
- **Vanquish's audio loads on first use:** the six tracks' scores, voices and rendered percussion
  (`src/engine/audio/vanquish/`: ScoreKit, Scores, ScoreVoices, RenderKit, MusicRenders — imported
  only from `VanquishAudio.js`), the 31 `VQ_SFX_NAMES` recipes and the crowd / blaze layers
  (`src/engine/audio/VanquishAudio.js`, the one door to them) are one chunk, which `AudioSystem`
  imports (`import()`) the first time one is asked for; only the names stay in `AudioSystem.js`.
  Never import either statically (it would put ≈ 119 kB into the game chunk every level downloads;
  the game chunk's budget is `5f1528d`'s 367.31 kB + 15 kB: `node tools/check-chunks.mjs`); a sound asked for
  before it arrives plays within 0.4 s or is dropped, a score track starts once its renders are
  there (`primeMusic`; audio.md §4.2, §6.4). **Each campaign's audio is a pack of its own**: The Bells
  of Evermere's nine tracks, 36 `EV_SFX_NAMES` sounds, its bells and the `surf` / `howl` / `icebed`
  layers are `src/engine/audio/EvermereAudio.js` + `evermere/` (Scores, Bells, Sounds), imported on
  the first Evermere name asked for; the score kit (`vanquish/ScoreKit`, `ScoreVoices`, `RenderKit`,
  `MusicRenders`) is a third chunk the two packs share, so Vanquish fetches none of Evermere's code and
  Evermere none of Vanquish's scores or recipes (`ev_lazy.json`, `check-chunks`); only the names
  (`EV_MUSIC_TRACKS`, `EV_SFX_NAMES`, `EV_AMBIENCE_LAYERS`) stay in `AudioSystem.js` (the tracks'
  sections are the pack's, their role sections CombatMusic's `EV_ROLE_SECTIONS`, in the combat chunk);
  priming is per pack; never retune Vanquish's `toll@<midi>:<decay>`.
- **Levels without set pieces must not download them:** Vanquish the Evil Dragon's set-piece
  builders and art (`fire` / `debris` / `crag` / `garland`, the instanced flames, a house's
  `ruin` / `burning` / `flatRoof` parts, the arid trees, sprites and texture sets, the siege's
  presets) are one chunk, `src/engine/world/SetPieceKitParts.js`, loaded by `SetPieceKit.js`
  (`World.buildSteps` for a level that `levelNeedsSetPieceKit`; the editor at start) and registered
  into the engine's tables; the festival sheets and barks are `src/game/siege/FestivalKit.js`
  (`Game._buildLevel`, `needsFestival`); the combat packages' presets register from the combat
  chunk. Never import those modules statically from a module of the game's main chunk; a new
  texture of the arid / building sets also goes into `src/engine/pixel/textures/names.js`.
- **Levels without the frozen year must not download it** (EVERMERE_CAMPAIGN.md §8, D2): the season
  kit (`SeasonKitParts.js`: the season textures and trees, the belfries, ships, monuments, the
  smithy, icicles, the crags and rocks of an owned stone — `Crags.js` and `FlameBatch.js` are shared
  with the set-piece kit), the thaw (`thaw/LevelStates.js`, `ThawKit.js`, `Frost.js`),
  `season/SeasonLook.js`, `pixel/CharacterKit.js`, the Evermere enemy pack (`packs/evermere/*`), the
  bellwarden's chunks and the audio pack are dynamic chunks, never imported statically from a module
  of the game's static graph (on any other level `game.thaw` and `game.season` stay null, `uAurora` 0,
  `thawField.frozen` false and `at` → 1; Emberfall 57 programs, Cinderwatch 63, Sunhallow 79, the
  Wyrmspine 75, every other level's image unchanged). Only names, formats and hooks are synchronous:
  `check-chunks` budgets game.html's whole static JavaScript (1ca3898's 1671.39 kB + 25 kB;
  1694.32 kB on 2026-10-28 before the sky city (1694.35 kB after The Bells of Evermere's fix round,
  ≈ 2.0 kB left), 1735.18 kB after the sky city's materials-and-light pass,
  1735.82 kB after the resolution governor's fix, 1736.65 kB after the gilding pass, 1737.32 kB after
  its street furniture, 1737.34 kB since the merge with master — 40.95 kB over, accepted for the proof of concept, KNOWN_ISSUES SKY-02: the line still fails) besides the game
  chunk (372.14 kB of 382.31). A new
  season texture also goes into `textures/names.js` (`SEASON_TEXTURE_NAMES`); `levelNeedsSeasonKit`
  reads the owned types, tree kinds and stones from `Owners.js` itself, so only another new reason
  (a field, an option such as `icicles`) goes into its checks.
- **The Thaw adds no program, light or draw call at play:** a frozen level's programs at load equal
  those after the toll and the whole front (the thaw patch, the iced water and the front's pools are
  warmed at load; the regions measured 76 / 72 / 75 at load and after (2026-10-28)); the patch is chained only on
  levels with `environment.frost` (none → the old path, byte for byte); lamps fade, never come or go.
  On such a level `World` keys a live story group whose `when` / `unless` reads a name of
  `frost.until` by its 8-u cell too (`_frostCell`, D1), so the front switches each cell as it reaches
  it — cells add vertex ranges, never draw calls; every other level keys its groups by the condition
  pair alone. Frost and states are applied at every arrival, Continue, travel and build-ahead (the
  presence key holds them) and blend on a live change; on these levels (`clock: false`) the hour
  moves only through the story (`time … <s>`, `states`). Fronts run in game time, so a saturated GPU
  stretches the toll scenes.
- **`still` villagers** (a behaviour Evermere owns: the hub's statue knights, Tin at the forge door,
  the grave's empty armour) stand at home, keep the facing a script gives them and never glance or
  turn to the player, not even to talk.
- **Levels without the sky city must not download it** (SKY_CITY.md §7): the sky kit
  (`SkyKitParts.js`, `src/engine/world/sky/*.js` — `GoldTrim.js` among them —, `pixel/textures/sky.js`;
  254.50 kB, 96.55 kB gzip since the street furniture — `Street.js` —, 249.13 / 94.56 after the gilding pass, and the chunk it shares with the floor
  reflections, `Sheen` — `Sheen.js` + `CloudSea.js`, 42.32 kB —) is
  imported only by `loadSkyKit()` — `World.buildSteps` where
  `levelNeedsSkyKit(level)` holds (an `environment.sky`, a type `skycity` owns other than `vista`, a
  sky texture in the legend or a market stall's `opts.cloth`, a `viaduct` / `balustrade` style, a
  `gilded` lamppost or signpost, a `waterfall` `drop`, a tree of a sky kind), the editor at start —, and the floor reflections
  (`FloorReflections.js` with `GoldBounce.js`, 33.97 kB) only by
  `Game._buildLevel` on a sky level; never statically: the
  static graph holds only the door `SkyKit.js`, the data `sky/SkyLook.js`, `CameraVistas.js` and
  hooks (PostFX's `setSceneStage`, `LightingSystem.setHaze`, `Climate.showSkyLight`, the sky
  meadow's names in `GroundDetail.js`). Every new path is gated on
  `skyOf(env)`, those optional fields or `vista` objects, so on any other level `world.undersides` /
  `skyScene` stay null, the TileMap's `edgeAO` 0.24, the dome's `lowerClouds` 0.25, its horizon
  exponent 0.5 and cloud band 0, the renderer's ACES and the page's grade (its `highlightsWarm` 0),
  `weather.levelGrade` / `levelExposure` / `levelFill` / `levelRain` / `levelShade` / `levelLift`
  null, PostFX's `grade.highlightsLift` 1, `game.vistas` null, the rig's extras 1 / 0, `postfx.sceneStage` and
  `game.reflections` null, `lighting.haze` null and `shadowRadius.day` 2.5 (Emberfall 57 programs,
  Cinderwatch 63; Aurelis 68 at load = after a tour — the sky sheen's 4, the floor reflections' 5
  (the march, the composite, the warm bounce's key and blur, the pools' mask) —, every vista and the
  title ≤ 300 draw calls). **On a sky level the HDR scene target's alpha is a mask** during the
  stage's scene pass (`SHEEN_MASK`: a floor writes `1 − k` (≤ 1), the gold its mark `GOLD_MARK`, 5 —
  the metal programs and the stone's gold texels off the floors' up-facing faces, opaque materials
  only; the warm bounce keys on it —, the pools' mask adds 32 — a pool from 9, 1 … 9 nothing
  reflects, where an additive glow's alpha² lands —; every path to the screen writes 1): a new
  effect drawn over a floor or the gold keeps the destination's alpha (`CustomBlending`, alpha Zero
  / One, as `Magic.js` `screenBlendSwitch`) or it fades the mirror (and the gold's mark with the
  bounce beside it), and nothing but the pools' mask may reach 9 (KNOWN_ISSUES SKY-25); the mask's k stays exactly the factor on the floors' environment (`shFloorEnv`), and the
  marble and floor ramps stay under the sheen's hue mask (SKY-31). Sky builders
  take every sky material from `skyMaterials(f)` (one `extra` per name: one batch per material
  across the city) and emit every flat gold trim through `GoldTrim.js`, its width picked per call
  site (the `GOLD_EDGE` classes, never a multiplier; ≤ 0.04 u proud, no collider; a planter's rim
  inside the level checks' collider copies). A kit's owner test compares by value —
  `ownerOf(…) === 'evermere'` (SeasonKit, SetPieceKit, `PropFactory.rock` / `crag`),
  `=== SKY_OWNER` (SkyKit) —, never `ownerOf`'s truthiness: `OWNED` has two owners, and a truthy
  test sends one owner's names to the other's kit (coverage filters, which skip every owned name,
  may stay truthy). A new sky texture also goes into `textures/names.js` (`SKY_TEXTURE_NAMES`).
- **Your own levels:** a `public/levels/*.json` — or anything under `public/campaigns/` — that is
  not tracked in git is a level or campaign someone made locally — never edit, regenerate, delete or
  commit it by accident. `npm run dev` and every `npm run check` server expose the level
  API, so scripted editor saves really write `public/levels/<name>.json`: use your own temporary
  names, delete them afterwards, and never save as "Untitled" (that writes `untitled.json`).
- **The UI is whole art pixels in three languages:** size and place UI in art px of G's frame
  (`calc(var(--px) * n)`, `group()` / `txt()`), never `vw` / `clamp()` or a fractional scale of
  your own; colours only from G's palette; no `@fontsource` import in the game UI (fonts come from
  `FontLoader`). Every word the player reads in the game is a string-table key (`t()`, en / ja / zh; also the
  code defaults for blank data and the prompt's built-in verbs) or data translated **at display** —
  prose by the key the data holds (`loc(key, english)` with `textKeyOf` / `pageKeyOf` /
  `dialogueKeyOf` / `choiceKeyOf` / a node's `tk`, which the extractor `ContentStrings.js` reads the
  same way), a name as a term (`term(name)`) — never write a translation into a
  level, campaign, story or save (identities such as `level.name`, villager and region names, item
  names and exit labels stay English: they are looked up, saved or hashed). Load CJK glyphs with
  `fonts.ensure(text)` before measuring and ask with `fontsIn` — never `document.fonts.check`
  (wrong for an installed Noto Sans SC). Check a UI change at 1280 × 720, 1920 × 1080 and
  1024 × 768 and with `--lang=ja` / `--lang=zh`; `npm run i18n:check -- --strict --complete`
  stays clean, and after touching text or a display site both i18n tours report 0 misses in ja
  and zh.
- **Text keys live in the data and nobody types them:** every translatable text carries a GUID
  (`textKeys`, `#line:` tags; I18N.md §4.2), made by the editor, the generators (`keyLevel`) or
  `npm run i18n:keys -- --assign` and carried through edits by `TextKeys.js`. Never hand-edit a key
  or tag, and never copy one to another text (after a hand edit of a level's text:
  `npm run i18n:keys -- --check`, `--fix` for copies edited apart). `TextKeys.js` stays out of the
  game's chunks (the game reads keys with ContentKeys' readers). A new translatable field goes into
  `TEXT_KEY_FIELDS` (`npm run keys:test` fails until it does) and its display site reads its key
  from the data (TASK_PLAYBOOKS §27); `npm run i18n:keys` stays at 0 problems.
- **Budgets** (the reference hardware — a GTX 1060-class GPU at 1600×900, 60 fps; `docs/architecture/PERFORMANCE.md` §1): ≤ ~300 scene draw calls incl. the shadow pass, one
  2048² sun shadow map, DOF at half resolution.
- **Types:** `npm run typecheck` stays at 0 errors in both programs. A typed contract member
  renamed in one place fails everywhere it is used; that is the point — fix the uses, never cast
  the error away. Modules the Node generators import (`LevelFormat`, `ObjectCatalog`, `math`,
  `combat/defs`) must not pull browser modules in through their types.
  Action-script `eval` strings in `sandbox/*.json` are not type-checked (only a harness run sees
  them).
- **Before finishing:** run `npm run typecheck`; run the harness on the pages you touched and read
  the PNGs (UI: also in ja / zh and at the three sizes; text: `npm run i18n:keys`,
  `npm run i18n:check` and the i18n tours); if rendering or level building can be affected, fingerprint Emberfall and the other
  small levels before/after (`docs/ai/TASK_PLAYBOOKS.md` §16) and check the level round trip; then
  `npm run build` and `npm run docs:check`, and update the docs you made stale. Don't rename a
  shipped level — its `name` seeds the terrain noise.

## Environment notes

Developed on Windows; the Bash tool is Git Bash (POSIX syntax). `.gitattributes` normalises line
endings to LF. `.claude/launch.json` defines the `emberfall` preview server (`npm run dev`, port 5173).
Git: commit only finished, verified changes, one topic per commit (new commits rather than amends;
never skip hooks). Never commit `.check/`, `dist/`, untracked local levels or temporary test levels —
check `git status public/levels public/campaigns` first.
