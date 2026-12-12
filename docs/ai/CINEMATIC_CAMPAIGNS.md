# Building a cinematic campaign — lessons from *Vanquish the Evil Dragon*

> **Purpose.** The best-practice guide for the next developer or AI agent who builds a cinematic
> campaign on Luminati — or any large feature split over many packages and agents. Each rule comes
> with the defect it prevents and how to check it. It was distilled from the build of *Vanquish the
> Evil Dragon* (2026-10-15: the orchestrator's and every agent's reports, about 350 raw lessons,
> merged) and the requests that followed it (the festival's lens streaks, the somber battle music,
> the music overhaul, the heroes' combat looks); the second cinematic campaign, *The Bells of
> Evermere* (2026-10-22), built on this plan, added [§3.11](#311-a-second-campaign-on-the-same-plan-the-bells-of-evermere)
> and the rows that name it.
>
> **Source of truth.** The code, and the as-built documents each section links. This guide does
> not repeat them: [DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md) is what was built (the
> plan and its deviations D1–D31), [STORY_SCRIPT.md §5, §9.2](../specs/STORY_SCRIPT.md#92-staging)
> the commands and how the game stages them, [COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon)
> the combat additions (V1–V27), [KNOWN_ISSUES.md](KNOWN_ISSUES.md#set-pieces--vanquish-the-evil-dragon)
> what is still open (VQ-xx). Where a number here and the code disagree, **the code wins**. A few
> conclusions are marked *(inferred)*; items nobody closed are marked **open**.
>
> **Related.** [TASK_PLAYBOOKS.md §29](TASK_PLAYBOOKS.md#29-make-a-cinematic-campaign) (the short
> recipe) · [AGENT_ONBOARDING.md §6](AGENT_ONBOARDING.md#6-how-earlier-work-was-organised) (how
> earlier builds were run) · [the campaign's page](../design/campaigns/vanquish-the-evil-dragon.md)
> (its story, levels and measurements) ·
> [TESTING_AND_VERIFICATION.md §8.2.1](../development/TESTING_AND_VERIFICATION.md#821-vanquish-the-evil-dragon)
> (every check and its query).

**Reading paths** — read §1, then the part for your job:

| You are | Read |
| --- | --- |
| Planning a cinematic campaign | [§2](#2-from-the-brief-to-a-plan) (start with [§2.0](#20-what-the-next-campaign-gets-by-data)), [§3.1](#31-the-phases), [§13.4](#134-registration-points) |
| Running any multi-agent build | [§2.2](#22-survey-the-engine-first), [§2.4](#24-the-contract), [§2.5](#25-the-foundation), [§3](#3-running-the-build-with-agents) (the second campaign's run: [§3.11](#311-a-second-campaign-on-the-same-plan-the-bells-of-evermere)), [§12.4](#124-proofs-that-mean-something), [§12.5](#125-harness-pitfalls), [§13.2](#132-per-package-before-merge) |
| Polishing finished work across several owners (effects, looks) | [§3.10](#310-a-polish-pass-over-finished-work-the-heroes-combat-looks), [§3.6](#36-reviewers), [§3.7](#37-fixers) |
| Writing or directing cutscenes | [§4](#4-directing-cutscenes), [§5](#5-writing-the-story), [§6.0](#60-lay-out-for-the-camera-that-looks-north), [§13.1](#131-per-cutscene) |
| Building combat set pieces, a boss, waves | [§7](#7-combat-set-pieces), [§12.3](#123-determinism-and-probes) |
| Scoring music or sounds | [§9](#9-audio-and-music) |
| Finishing | [§13.3](#133-before-calling-it-done), [§14](#14-pitfalls) |

## Contents

0. [The build at a glance](#0-the-build-at-a-glance)
1. [The short version](#1-the-short-version)
2. [From the brief to a plan](#2-from-the-brief-to-a-plan)
3. [Running the build with agents](#3-running-the-build-with-agents)
4. [Directing cutscenes](#4-directing-cutscenes)
5. [Writing the story](#5-writing-the-story)
6. [World, look and light](#6-world-look-and-light)
7. [Combat set pieces](#7-combat-set-pieces)
8. [Villagers and the crowd](#8-villagers-and-the-crowd)
9. [Audio and music](#9-audio-and-music)
10. [Performance and the bundle](#10-performance-and-the-bundle)
11. [Languages](#11-languages)
12. [Verification](#12-verification)
13. [Checklists](#13-checklists)
14. [Pitfalls](#14-pitfalls)

---

## 0. The build at a glance

The brief: a AAA-bar cinematic campaign in the engine's HD-2D style — an arid mountain village
burning at noon while a dragon's shadow hurls fire, a climb at golden hour through swarm waves to
the dragon's lair, a boss fight, a bonfire festival at night; a party of four (a swordsman, a
cleric, an ice mage, a greatshield); nothing respawns; the cinematic look by default. One
orchestrating agent built it in a day with 32 agents (the six fixers were builders resumed) and
two follow-up workflows: 114 commits from the foundation to the last fix (`dda80f7^..51847dd`: 282
files, +54,472 / −1,169) — two levels and a festival variant, seven enemy kinds, three companion
classes and a hero kit, five set-piece object types, six set-piece story commands, six scored
tracks, 31 rendered sounds. The shape that worked — **contract and foundation → parallel builders →
the author's second round → reviewers by lens → fixers who wrote the code → bundle, translators,
docs** — is the backbone of this guide; the phases and their times are in [§3.1](#31-the-phases).

## 1. The short version

1. **Start from what exists**: the features a campaign gets by data ([§2.0](#20-what-the-next-campaign-gets-by-data))
   and the open issues it inherits ([§2.2](#22-survey-the-engine-first)); survey and build only the
   gaps, with a pipeline sized to them ([§3.1](#31-the-phases)).
2. Turn the requester's words into a numbered beat list; check every brief, review and fix against it —
   a fix that silences a beat is wrong ([§2.1](#21-the-beats-in-the-requesters-words), [§3.7](#37-fixers)).
3. Survey the engine with parallel read-only scouts (file:line, "not found", hard limits) before
   writing the contract, and check every size and count in it against those limits
   ([§2.2](#22-survey-the-engine-first), [§2.4](#24-the-contract)).
4. Land a foundation in which every new name runs as a cheap stub, every shared registry is split
   by owner and every new name has one generator that covers it; builders branch from it
   ([§2.3](#23-engine-or-data), [§2.5](#25-the-foundation)).
5. A package edits only its own files; other edits travel as exact code, applied with an
   exact-match guard and followed by the owner's checks ([§3.4](#34-merging-as-they-report)).
6. Give every brief numbers — seconds per wave, HP lost, fight length, cutscene length, draw calls,
   game-chunk growth (campaign-only code loads with `import()`); adjectives produced trivial fights
   and a fat bundle ([§3.2](#32-briefs), [§10.2](#102-lazy-chunks)).
7. Plan the author's second round after the art merges, and screenshot the merged campaign
   yourself before the reviewers ([§3.1](#31-the-phases)).
8. Review by lens — play feel with real keys, cinematography at real speed, technical invariants,
   code in Node; save every report; route each fix once ([§3.6](#36-reviewers)).
9. A cinematic opens on black: the run queued first has `fade in` as its first top-level `fade`
   ([§4.2](#42-the-opening-on-black)).
10. Stage speakers abreast with nothing on the camera axis; cut to each speaker; shoot
    establishing shots high ([§4.3](#43-staging-and-framing)).
11. Every blocking command sets the clock: sounds before a `title`, a move no longer than the wait
    that ends it, slow-motion beats in real seconds ([§4.4](#44-timing)).
12. While a story owns the camera, every gameplay overlay is off or held
    ([§4.5](#45-gameplay-ui-and-systems-in-a-cutscene)).
13. Keep one check that plays the real journey — no presets ([§5.2](#52-the-real-path)).
14. Judge every effect, climate and boss under the campaign's own look at its hours
    ([§6.1](#61-judge-under-the-shipped-look)).
15. On a set-piece level the combat world may move in a cutscene but nothing lands (on every other
    level foes stand still — D20): gate every sink and test with shots already in flight
    ([§7.1](#71-the-ambient-step)).
16. An unkillable hazard hurts only in a fight, and damage never depends on a free visual slot
    ([§7.2](#72-hazards-from-the-sky)).
17. Bosses need status caps and HP from measured party DPS; balance with the shipped companions,
    repeated probes and a real-key bot ([§7.4](#74-the-boss), [§7.5](#75-companions-and-balance)).
18. "Nothing respawns" must hold through rest, death, travel and Continue ([§7.6](#76-nothing-respawns)).
19. Cosmetic randomness gets its own seeded stream and never waits on asset loading
    ([§8.3](#83-determinism)).
20. Write a music mood as numbers and have a critic check clashes, pulse, small speakers and
    section overhang; say that nobody listened ([§9](#9-audio-and-music)).
21. Create the campaign's ja / zh tables as soon as its text exists; tour the real path
    ([§11](#11-languages)).

## 2. From the brief to a plan

### 2.0 What the next campaign gets by data

Vanquish built most of its machinery as data a level or `campaign.json` switches on. Pick from it
before surveying; the formats are [DRAGON_CAMPAIGN.md §5](../contracts/DRAGON_CAMPAIGN.md#5-formats-foundation-all-additive-absent-by-default),
[CAMPAIGN_FORMAT.md §2](../specs/CAMPAIGN_FORMAT.md#2-campaignjson) and
[LEVEL_FORMAT.md §9.2](../specs/LEVEL_FORMAT.md#92-optional-fields).

| You want | Write | Reference |
| --- | --- | --- |
| The cinematic look by default | campaign.json `look: "cinematic"` (`?look=` still wins) | [CINEMATIC_LOOK.md](../design/CINEMATIC_LOOK.md) |
| A fixed hour, no T / R | level `timeOfDay` + `clock: false`; campaign.json `controls: { time: false, weather: false }` | [§2.1](#21-the-beats-in-the-requesters-words) |
| A desert sky, dust, border and palette | `environment.climate: "arid"` + the arid legend recipes in the generator | [ARID_LOOK.md §3.1, §7](../design/ARID_LOOK.md#31-legend-recipes) |
| A named hero with the swordmaster kit; a start level | campaign.json `player` (`name`, `preset`, `spec`, `kit: 'swordmaster'`), `progress` | [COMBAT.md §29.3](../contracts/COMBAT.md#293-the-swordmaster-kit) |
| No respawns | `environment.respawn: false`, a waystone before each boss | [§7.6](#76-nothing-respawns) |
| Companions from the first frame | an idempotent `rally` arrive event; classes in `PARTY_CLASSES`: warden, ranger, mystic, cleric, icemage, greatshield | [§5.1](#51-structure), [PARTY.md §12](../specs/PARTY.md#12-the-heroes-of-vanquish-the-evil-dragon-party-package) |
| Directed cutscenes | `shot`, `slowmo`, `flash` (white, gold, red), `title`, `pose` (`POSE_NAMES`: cheer, dance, cower, kneel, bow, victory, ready, cast), `effect` (12 `EFFECT_NAMES`), `fade out … white`, `ending` with its end card | [STORY_SCRIPT.md §5](../specs/STORY_SCRIPT.md#5-commands), [§4](#4-directing-cutscenes) |
| Foes that act in cutscenes; waves; a siege | the set-piece kinds, `swarm: true` and `besiege` groups with `when: <flag>` | [COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) |
| A phased boss with adds | `ENEMY_INFO[k].boss`, `def.phases`, `def.adds`; model `combat/defs/dragon.js` and `combat/ai/dragon.js` | [COMBAT.md §29.1](../contracts/COMBAT.md#291-vorthrax-the-dragon-boss), [TASK_PLAYBOOKS §19](TASK_PLAYBOOKS.md#19-add-an-enemy-kind) |
| A hazard from the sky | a `skyDragon` object (at most 2 a level) | [§7.2](#72-hazards-from-the-sky) |
| Fire, rubble, rock spires, garlands; burning or ruined houses | the set-piece types `fire`, `debris`, `crag`, `garland`; house `burning`, `ruin`, `flatRoof` | [SIEGE_AND_FESTIVAL.md §3–§5](../design/SIEGE_AND_FESTIVAL.md#5-set-pieces) |
| A crowd in panic or celebrating | villager behaviours `panic`, `cower`, `cheer`, `dance` | [SIEGE_AND_FESTIVAL.md §6](../design/SIEGE_AND_FESTIVAL.md#6-villagers) |
| A level's own tracks; its lens-streak strength | `environment.soundtrack`, `environment.cinematic.streaks` | [§9.5](#95-sections-on-the-bar-line), [§6.1](#61-judge-under-the-shipped-look) |
| Terrain, placement and strict checks | `createGrid` / `createPlacer` / `keyLevel` / `checkLevel` / `setpieceColliders` ([`levelgen.mjs`](../../tools/lib/levelgen.mjs)); copy the build tail of [`make-vanquish-the-evil-dragon.mjs`](../../tools/make-vanquish-the-evil-dragon.mjs) — normalise → key → strict `checkLevel` → `coverage()` → `checkCampaign` → write — and its shot helpers `cu` / `ms` / `low` | [the page's "How it was made"](../design/campaigns/vanquish-the-evil-dragon.md#how-it-was-made) |
| A level frozen until a bell rings, thawing live; its state after the bell kept | `environment.frost` (`until`, `cover`, `at`, `ice`, `falls`, `patches`), `environment.states`, the story's `thaw`, `toll`, `wait thaw`, `time <h> <s>`, the weather `frost` (*The Bells of Evermere*) | [TASK_PLAYBOOKS §32](TASK_PLAYBOOKS.md#32-add-a-frost-level-and-a-toll), [STORY_SCRIPT.md §5](../specs/STORY_SCRIPT.md#5-commands) |
| A season's look; an aurora; crops | `environment.season`, the season textures in the legend, `tree` kinds `blossom` / `maple` / `goldbirch` / `snowpine` / `bare`, `environment.aurora`, `foliage.cropAreas`, `cinematic.streakThreshold` | [SEASONS_LOOK.md](../design/SEASONS_LOOK.md), [TASK_PLAYBOOKS §33](TASK_PLAYBOOKS.md#33-add-a-season-look) |
| Belfries that swing and toll, ships in ice, graves, chimes, braziers (warmth), a forge | the types `belfry`, `ship`, `monument`, `smithy`; house `icicles`; crag / rock stone `ice`, rock `snow` | [OBJECT_CATALOG.md](../specs/OBJECT_CATALOG.md), [EVERMERE_CAMPAIGN.md §5.3](../contracts/EVERMERE_CAMPAIGN.md#53-object-types-catalog-owner-evermere--covered-by-this-campaigns-generator-only) |
| A campaign's own foes and bosses without touching the shipped kinds; a hazard with safe zones | an enemy pack (`ENEMY_PACKS`, one module per owner), `def.arena`, `def.adds` as a list, `def.victory`, `def.release`, marks, `ctx.submerge`, `ctx.pulse` with warmth zones | [COMBAT.md §30](../contracts/COMBAT.md#30-the-bells-of-evermere), [TASK_PLAYBOOKS §34](TASK_PLAYBOOKS.md#34-add-an-enemy-pack) |
| A hero kit of its own; statues that never turn; a preset at the journey's level; an actor's own face | `player.kit: 'bellwarden'` (a kit module); the villager behaviour `still`; a start's `progress`; a story actor's `spec` | [TASK_PLAYBOOKS §35](TASK_PLAYBOOKS.md#35-add-a-player-kit-module) |

**Not there yet** — survey these first: a villager or cart the foes attack (foes target only the
player and the companions; a `besiege` group's swings at a house are cosmetic); a status a foe puts
on the heroes (VQ-02); a dusk tuned under the arid climate (VQ-09). (An untargetable boss phase
other than the dragon's flight exists since 2026-10-22: `ctx.submerge`, the enemy-pack row above.)

### 2.1 The beats, in the requester's words

- **A numbered beat list, verbatim where possible** — contract §1–§2 held it ("villagers running in
  panic and crying for help", the dragon "a shadow", "nothing respawns"). After every scripted check
  had passed, the cinematography review still found five beats missing or contradicted: the
  dragon's flight not on screen, "it cannot be attacked" and "the lair is north" never said, a line
  calling the monsters "running" where the request said all are dead, an opaque end card hiding the
  celebration. Scripted checks assert state, not what the player sees or hears.
- Each beat needs evidence: a frame or a line. Paste the list into every reviewer brief (ask for a
  "fidelity to the beats" section) and every fix brief ("beats to keep").
- **Turn each rule of the brief into the engine path that would break it, then into a field, and
  design for the field's consequence**: a fixed hour — T and R still changed the hour and the
  weather with `clock: false` → campaign.json `controls`; level-10 heroes → `progress`; no
  respawns — a waystone rest revived every foe → `respawn: false`, so a boss death would send the
  party a third of the mountain back → three waystones (D3), later the per-foe save (D26); the
  cinematic look → campaign.json `look`, so every review must use it; a party from the start → the
  `rally` event ([§5.1](#51-structure)); the dragon a shadow → `skyDragon`, and when it may hurt
  ([§7.2](#72-hazards-from-the-sky)).
- **Scope out loud.** When a request reads more than one way, take the reading that changes the
  least shipped data, say what is in and out before building, and repeat it in the final report:
  "fixed time" = no hour moves within a level (noon / 17.3 / 21.0); "battle music" = the three
  Vanquish battle sections with every track name kept (Cinderwatch Pass's battle and boss tracks
  untouched — said so); "streaks at the night festival" = a per-level field, since the variant is
  the night.
- **Mood is a beat too.** The contract described the battle tracks as "urgent", "heroic,
  driving"; a later request asked for somber and oppressive ([§9.3](#93-scoring-for-a-mood)). Derive
  each scene's emotion from the requester's words or ask *(inferred: a village burning under an evil
  dragon implied dread, not heroics)*.

### 2.2 Survey the engine first

- **Read the open issues you inherit before the survey** ([KNOWN_ISSUES VQ rows](KNOWN_ISSUES.md#set-pieces--vanquish-the-evil-dragon)):
  VQ-01 (the ambient step only on set-piece levels), VQ-02 (the party takes no status), VQ-04 (the
  boss framing ends at the killing blow), VQ-05 (homes carry into variants), VQ-06 (nobody
  listened), VQ-08 (glyphs in tall grass), VQ-09 (arid low sun reads as murk), VQ-14 (noisy probes).
- Launch 4–6 read-only scouts in parallel, one per subsystem the gap list touches, within minutes
  of the request. Each prompt: 6–8 numbered questions derived from the requirements ("what exists
  today / what would X need"), file:line references and exact names, **"not found" instead of a
  guess**, a word cap (≈ 2,500), and a closing "extension points" section. Then post one gap list
  and write the contract.
- **Every "not found" and hard-coded assumption becomes a named contract item.** The five found a
  temperate border, ground, foliage and sky hard-coded (→ `environment.climate`); boss code wired
  to `kind === 'golem'` (→ `ENEMY_INFO[kind].boss`, `def.adds`, `def.phases`); no respawn switch;
  unknown classes fighting as wardens (→ the class registry, [§2.3](#23-engine-or-data)); a story
  that could only move the camera's focus (→ `shot`, `CameraRig.setFraming`); "never touch
  `engine.time.timeScale`", a rule written for combat (→ `slowmo` may; story clocks stay real
  time); an `arrive` cutscene showing a frame of play and the banner (→ the opening on black); and
  silent overrides — `ObjectBuilder` dropping a house's lights and re-setting `priority`, `World`
  restyling every `smoke` emitter (→ a `fire: true` light flag, `LIGHT_PRIORITY.fire`, own preset
  names).

- **Ask for hard limits explicitly.** Nobody asked for `MAX_SIZE`, so the contract planned a
  96 × 160 level the format clamps to 128 (D2).
- **Ask for the reason and scope of every invariant the request collides with**, then write into
  the brief whether and how the new feature may cross it.

### 2.3 Engine or data

Mechanics: [TASK_PLAYBOOKS §1](TASK_PLAYBOOKS.md#1-add-a-placeable-object-type) (an object type),
[§11](TASK_PLAYBOOKS.md#11-add-a-level-field) (a level field),
[§12](TASK_PLAYBOOKS.md#12-create-a-new-level-with-a-generator-script) (a generator).

- **New fields are optional, absent by default and validated** (a bad value dropped with a
  warning), never written when absent: no shipped file changes (every tracked level file still
  round-trips byte for byte; every generator's `--check` stayed byte-identical). A new *default*
  rewrites every level on its next save (CLAUDE.md).
- **New catalog types carry a flag** that moves their coverage to the one generator that uses
  them: `setpiece: true` (`isSetpieceType`), `ENEMY_INFO[k].setpiece`, `SETPIECE_BEHAVIOURS` —
  Starfall's and Cinderwatch's `coverage()` skip them, the campaign's generator requires them.
- **A second campaign shares these flags — decide who covers each new name.** Vanquish's
  `coverage()` wants every `setpiece` type and kind, set-piece behaviour, pose, effect and flash
  colour; Starfall (`PEACEFUL_TYPES`) and Cinderwatch (`passKinds`) skip only the flags they know.
  A new kind flagged `setpiece` (also what turns the ambient step on, [§7.1](#71-the-ambient-step))
  or a new pose fails Vanquish's `--check`; a name under a flag of your own fails Starfall's or
  Cinderwatch's. Either Vanquish's generator places it too (its shipped files change: say so
  in the report), or the new names carry an owner field Vanquish's coverage filters on and the others skip
  (not `campaign`: `isCampaignType` means that), keeping "runs the ambient step" apart from "which
  generator covers it". Run every generator's `--check` on the foundation.
- **A regional look is a level switch plus textures, never a new tile type.** A new `TILE_TYPES`
  character changes every generator's output and every saved level; custom legend characters in
  the campaign's own generator point at the new textures ([ARID_LOOK.md §3.1](../design/ARID_LOOK.md#31-legend-recipes)),
  drawn with the existing materials (no new program at play). The switch restores the defaults on a
  level without it (a campaign travels between climates) and has the same hook in the editor
  preview.
- **Campaign-wide choices live in `campaign.json`** (look, hero, start level, keys), not in levels.
- **Never draw new randomness from an existing seeded stream.** Fork one —
  `new RNG(hashString('<feature>:' + id))` — and keep new sprite kinds out of hashed baseline
  lists. Intact houses, mossy rocks and plain villager sheets stayed byte-identical this way.
- **Generalise from data so the old case yields the old constants**: the boss's see-through box
  became `radius + 0.4` and `body[1] + 0.3`, exactly the golem's 1.6 / 3.9; the bot's digest
  proved it.
- **Widen a clamp before adding ids**: new classes first borrowed an existing kit while keeping
  their real id in data, saves and UI, so the real kits replaced the stubs without a data change.
- **Key rules on data, not names**: the "Hunt Casters" rule chose `archer` / `shaman` by name and
  ignored the new casters; it now reads `e.def.token?.type === 'ranged'`.

### 2.4 The contract

The structure that worked ([DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md), committed with
the foundation): the experience and quality bar, the beats, the level briefs, an ownership table
(package | owns | creates), every new name and format, features per package, numbered invariants,
the foundation's stubs, the verification each report owes, a deviations table (contract | as built
| why), and — added at the end — where each part is documented now. Add what this build lacked,
each of which cost a fix round:

- **A "limits checked" table**: `MAX_SIZE` 128 and `MAX_LEVEL` 35 (`LevelFormat.js`), 12 point
  lights, sheet width ≤ 4096 px (`MAX_SHEET_PX`: 21 columns at 192 px), FX quads 512 and live
  effects 128, ground markers 48, an enemy group ≤ 8 (a boss group 1), the projectile pool 64, at
  most 2 sky dragons; budgets ≤ ~300 draw calls with shadows, GPU ≤ 16 ms, CPU ≤ 8 ms. Give frame
  sizes as minimums with margin, checked against every pose (the brutes grew from
  48 × 48 / 48 × 32 / 40 × 40 to 76 × 72 / 64 × 48 / 56 × 56: the planned frames cut off the
  cleaver, the mane and the staff, D1).
- **A cutscene mode for every existing overlay** ([§4.5](#45-gameplay-ui-and-systems-in-a-cutscene))
  and **the stacking order of every full-screen layer** ([§4.6](#46-layers-title-fader-end-card)).
- **Each new command's semantics**: does it wait, does it close a dialog window, may it run in a
  background run (D15, D19 had to be decided during the build).
- **Per-status boss rules** (strength, duration, immunity, tint) and **hazard rules** (engaged /
  not engaged) — two packages each did what their brief said and together broke the boss
  ([§7.4](#74-the-boss)) and the village ([§7.2](#72-hazards-from-the-sky)).
- **Numeric targets per encounter, a length budget per cutscene** and **a bundle budget with the
  lazy entry points** ([§3.2](#32-briefs), [§4.4](#44-timing), [§10.2](#102-lazy-chunks)).
- **Who covers each new name** ([§2.3](#23-engine-or-data)) and the registration points
  ([§13.4](#134-registration-points)).
- **Cross-package seams** (who builds the sheet that another package's `pose` needs).
- **Ownership down to functions** in shared hot files (the director owned only
  `_updatePlayCamera`, `_updateCinematic` and `enterGameplay` in `Game.js`), and **leave to create
  helper files** under the package's prefix — without it the swarm hid its shared pack helpers in
  `ai/kobold.js` and the brutes their besieging code in `ai/drakeborn.js`.
- **"Where a brief and a binding contract disagree, the contract wins — report it."** The swarm
  brief allowed 12-frame wind-ups; COMBAT.md §7.3 says ≥ 18; the builder kept 18 and said so.
  Grep the briefs' numbers against the contracts they cite before launching.
- **Record every departure as a D-row at merge time**, with its reason.

### 2.5 The foundation

- **One or two agents on disjoint file lists**, in the main checkout, no commits. Each brief names
  "your files" and "their files"; a shared test file is split by named lines; each declares any
  edit outside its list; each tolerates the other's half-done errors; the final checks run after
  both. The orchestrator applies the reported leftovers and commits (`dda80f7`, ≈ 1 h after the
  request).
- **Every name runs as a cheap stub**: placeholder flame / box / rock builders, brains delegating
  to existing ones, simple sheets, story commands parsing and running as no-ops (`shot on` →
  `camera`, `title` → `banner`), new tracks playing old ones, new classes fighting like a warden or
  a mystic. All eleven builders ran the real game from their first minute; the author wrote the
  whole campaign, strict-passing, before most of the art existed. A smoke level holding every new
  type and kind loaded with 0 errors. **Note each stub-era shim** (a warning, a no-op, a borrowed
  track) with its owner and the merge that removes it ([§3.4](#34-merging-as-they-report)).
- **Split every shared registry per owner**: `combat/defs/{brutes,swarm,dragon}.js`,
  `ai/<kind>.js`, `pixel/monsters/<kind>.js`, `pixel/fx/<pkg>Fx.js`, `fx/presets/<pkg>.js`,
  `pixel/textures/{arid,buildings}.js`; names prefixed, a duplicate throws. **Make them register at
  run time from the chunk that uses them** (`registerPresets`, `registerTextureSet`,
  `registerPropSprites`, `registerPropTextures`) — the first, static spreads put every package's
  art into the JavaScript every peaceful level downloads ([§10.2](#102-lazy-chunks)).
- **With each art registry, ship a call that plays any entry by name.** The brutes painted no FX
  frames in round one: an enemy brain could only reach core's nine fixed effects. Core then added
  frame playback through `ctx.fx` and `ProjectileSpec.look`, and the brutes painted nine frames.
- **Make hardware limits throw** (`MonsterSprites` refuses a sheet over 4096 px) and grow shared
  atlases with the old region byte-identical and hashed (the FX atlas went 512² → 1024², base
  region `58faf4d5`).
- **Grep for literal copies of a registry before extending it**: `'(warden, ranger, mystic)'` in
  the story tests, `MUSIC_TRACKS.join() === 'emberfall,battle,boss'` in `sandbox/combat_fx.js`
  (now `.slice(0, 3)`), help texts, comments. Pin only the prefix that must not change.
- **Constants Node tools need live in import-free modules**: `CampaignState` cannot import
  `combat/rules.js` (its types pull the whole combat graph into the Node tools that import
  CampaignState), so `START_POTIONS` duplicates `POTION_START`.
- **End the foundation's report with "decisions to confirm"** (does a stub `shot`
  wait, does `pose … 0` hold, where `slowmo` lives). Copy them into the brief of whoever directs the
  build with a proposed default; they decide and the decision is documented (spec + contract); the
  content author gets the rules at merge.
- **Prove the foundation green on the whole regression set** — typecheck, every generator's
  `--check`, the story / keys / i18n / level / API self-tests, `i18n:check --strict --complete`,
  Emberfall's 57 programs and fingerprint, `sprite_art`'s 86 sheet hashes, `combat.fight.json`,
  `combat.programs.json` (alone), the bot digest `978c16d7`, the build, `docs:check` — so every later
  regression points at one package.

## 3. Running the build with agents

### 3.1 The phases

survey → contract → foundation → wave 1 (merged as reports arrive) → **the author's second round**
→ **the orchestrator's own screenshot pass** → reviewers (main checkout frozen) → fixers → bundle
pass → translators → docs → a reconciliation pass.

| Phase | Vanquish's agents | Wall time |
| --- | --- | --- |
| Survey | 5 read-only scouts (terrain / biome, combat / boss, story camera, party classes, fire / houses / villagers) | ≈ 13 min |
| Contract | the orchestrator | ≈ 6 min |
| Foundation | 2 on disjoint files in the main checkout | ≈ 40 min |
| Wave 1 | 11 builders in worktrees (core, dragon, brutes, swarm, party, player, arid, siege, director, composer, author) | 1–2.3 h each, second rounds included |
| Integration | the orchestrator: a polish list from its own screenshots, wiring commits | — |
| Review | 5 read-only: 3 in the game (technical invariants, play feel, cinematography + writing), 2 code reviewers in Node (combat, story / world) | 30–50 min |
| Fix | 6 builders resumed (author, core, director, dragon, party, siege) | 38–94 min |
| Bundle, translation, docs | 1; 2 (ja, zh); 6 (a lead and five helpers, by file) | —; 37–47 min; ≈ 28 min |
| Follow-ups | workflows: streaks (3 agents), somber music (4) | 34 min; 2.2 h |

- **Size the pipeline to the gap list, not to this build.** Vanquish needed eleven builders because
  nearly every subsystem was new. One builder per independent engine gap or art family that owns
  its own files; the story and levels always one author; a foundation when two or more builders
  share new names (otherwise the first builder lands them); reviewers always — at least play feel
  with real keys and cinematography at real speed, plus one code review in Node; alone, run those
  lenses yourself one after another. A campaign built from [§2.0](#20-what-the-next-campaign-gets-by-data)
  alone may need an author and one or two builders.
- **How the agents ran**: builders and fixers as sub-agents with worktree isolation, each on a
  `worktree-agent-<id>` branch merged into master; reviewers read-only. Keep each agent's id in the
  notes file — resuming it (or messaging a running one) is how a fixer keeps its context; if one
  cannot be resumed, start a fresh agent with its brief, its report, the findings and its branch.
- **Pipeline your own work.** Write the next phase's briefs while the current one runs: the eleven
  builders launched within 90 s of the foundation commit.
- **Keep a running notes file**: agent ids, merge order, pending orchestrator items (cross-owner
  edits, doc rows, stub-era shims to remove).
- **The author's second round is real work.** Content written against stubs — shots, lighting,
  blocking, timings — had to be redone once the real silhouettes, fires, colliders and command
  semantics landed (re-timed cutscenes, the set pieces' exact colliders failing the generator,
  the lair relit). Schedule it after the art merges and before the reviewers.
- **Integration defects live between packages.** Every package looked fine alone; the
  orchestrator's own screenshots of the merged campaign under its default look found the muddy
  grain on arid ground, the dark golden hour, dust motes streaking, tilt-shift blurring most of the
  frame at the big levels' pitch, the generator failing on the new colliders, and the player
  needing the festival sheet. Write a polish list with a suspected owner per item.
- Read [AGENT_ONBOARDING.md §5–§6](AGENT_ONBOARDING.md#5-the-standard-verification-loop) and
  [TESTING_AND_VERIFICATION.md](../development/TESTING_AND_VERIFICATION.md) before planning, and
  say which lessons of this guide the plan applies.

### 3.2 Briefs

A brief is a common part (shared by every package) plus a package part, kept as files in the
scratchpad (machine-local: never linked from the docs); the launch prompt points at them and adds
"notes from the foundation for your package". Together they hold:

```text
# <package> brief — read docs/contracts/<CONTRACT>.md first
## The beats you serve, in the requester's words (+ film grammar for the author, getters for the composer)
## Your files and functions; you may create files under <prefix>
## Others' files: never edit — send exact edits in report section 2
## Where this brief and a contract disagree, the contract wins: report it
## Numeric targets (seconds per wave, HP lost, fight / cutscene length, draw calls)
## Must not change: each a number and the command that checks it
## Chunk budget: the game chunk before / after, built to a scratch folder
## Environment: npm ci; loops in node runner scripts; --out=<package>_…; never dist/; timing alone
## Merge only master (say so before merging another branch); report: the five sections of §3.3
```

- **The "must not change" list**: Emberfall 57 programs, the bot digest `978c16d7`,
  `party.combat.json` `f63d48d7`, `sprite_art` hashes, every generator's `--check`, programs at
  load = after play on each new level — and when a change is allowed (a fix in shared combat code
  the bot exercises: explain it and give the new digest). For the next campaign add Vanquish's own:
  `make-vanquish-the-evil-dragon.mjs --check`, `vanquish.journey.json`, `story.cine*.json`,
  `combat.vq.json`, `fix_siege.determinism.json` (`ba6ddf71`).
- **The chunk budget in words**: "nothing used only by this campaign is imported statically from a
  module of the game's main chunk".
- **The environment's traps**: a worktree has no `node_modules` (`npm ci`, ≈ 1 min); a worktree
  agent's shell refused compound npm / git lines with variables or loops; delete temporary levels
  and campaigns.

### 3.3 Reports

Five sections, under 1,500 words (fixers ≤ 1,200, docs writers ≤ 400):

1. what was built and its interfaces;
2. **edits needed in files I don't own** — exact code or a patch path, the merge order they need,
   and the check that fails without them;
3. verification — every command and result, the screenshots judged, GPU stage minima, draw calls,
   programs, chunk sizes;
4. doc rows (which document, what);
5. deviations and open issues — literal readings, sizes, provisional numbers, sounds used and
   missing, decisions to confirm.

With this template a merge took the orchestrator about two minutes.

### 3.4 Merging as they report

- **Dependency order**: the API-providing package (the combat core) before its users. Before
  merging a branch, `git log master..<branch> --merges` shows a foreign branch merged into it.
- **Apply section 2 at once**, with an exact-match guard (assert the old text occurs exactly once,
  keep LF) or `git apply --check` then `git apply`; then `npm run typecheck` and **the owning
  package's checks** — core's correct `_closeCheck` fix broke the dragon's `tests.outside`, which
  ended the fight by hand. Commit it as a wiring commit. One guard fired on a drifted anchor; the
  edit was redone by hand after reading the lines, never patched blind.
- **A feature is silently incomplete until its foreign edits land**: an arid level kept a temperate
  border until the `World.js` / `TileMap.js` edits; the swordmaster's HUD showed the traveller's
  skills until `CombatSystem.setupUI` read `pc.skills`; the crowd and blaze stayed silent and the
  dragon's phase 3 music never played until the composer's wiring landed. Keep a checklist and tick
  each edit with its named check on master.
- **Relay new interfaces the same minute** to every package that can use them, with the constraint
  ("no strike in the ambient step"). A merge notice holds: what merged (commit), `git merge master`,
  the rules, the interface, the command to verify, the warnings that should disappear.
- **Send a needed change to the running owner** as numbered edits or a patch file, not to whoever
  is free.
- **Shared types have one owner.** Builders cast temporarily and report the members; the integrator
  adds them to `types.d.ts`; the builder drops its casts next round.
- **Forward builders' data proposals** (the hero's `player` block, the companions' looks) to the
  content owner with "use it unless …", and check them in the next output.
- **Remove stub-era shims when their package lands**: a "`pose player …` does nothing" warning
  outlived the festival sheet. Each dependent package needed a "move onto the core" commit and
  deleted its stand-in types (the party's `HeroHitExtras` → core's `HitStatus` / `HitFeel`).

### 3.5 One checkout, many worktrees, one GPU

- While reviewers run the game from the main checkout, **change nothing under `src/`, `sandbox/`
  or `public/` there** (Vite serves the live files); queue the merges.
- **A shared GPU invalidates timing.** The swarm fixture fell from 56 to 37 fps; `combat.programs.json`
  saw 219 frame gaps with ≈ 52 Chrome processes, none alone (KNOWN_ISSUES TOOL-18, VQ-15). Judge
  parallel runs by program counts, draw calls, `postfx.enableTimings` minima and digests; re-run
  timing checks alone, or against a baseline worktree under the same load (4 gaps against the
  baseline's 10 was no regression).
- **A baseline worktree** for before / after runs: `git worktree add --detach <scratch>/base
  <commit-before>`, then `npm ci` there (≈ 1 min) or, in Git Bash, a junction to the main
  checkout's modules (`cmd //c mklink //J <scratch>\base\node_modules <checkout>\node_modules`); run
  the same check from it (`(cd <scratch>/base && npm run check -- … --out=<name>_base)`); remove the
  junction with `cmd //c rmdir` **before** removing the worktree.
- **Take every check's page and query from
  [TESTING_AND_VERIFICATION.md](../development/TESTING_AND_VERIFICATION.md)**, never from memory:
  `combat.programs.json` from `sandbox/index.html` fails with `__game is not defined`;
  `swarm.fight.json` needs `game.html?autostart=1`.
- An orchestrated run's result can arrive truncated: read each agent's full verdict from its own
  log before deciding anything.
- **Removing worktrees**: prove the branch merged (`git merge-base --is-ancestor <branch> master`)
  and the tree clean (`git status --porcelain --untracked-files=no`), list directory junctions
  first (`cmd //c dir /AL /S /B`) — a forced removal through a `node_modules` junction can delete
  the main checkout's — then `git worktree remove --force`, `git branch -d`, `git worktree prune`.
  Never touch worktrees you did not create; finish with `git worktree list` and a look at
  `node_modules`.

### 3.6 Reviewers

Five read-only reviewers on the merged master, each with a distinct lens, a numbered question
list and its own output folder:

| Lens | How | Found what nothing else did |
| --- | --- | --- |
| Play feel | a real-key fight bot (walk, combos, skills, dodges on telegraphs, draughts) on a persistent page driver; an event log tagging each damage and heal with *engaged* and *story running*; hooks only for setup | the sky dragon wearing the party down between fights, the boss chilled the whole fight, the cleric out of mana, waves too easy, Continue reviving packs, respawning into a swarm, companions stealing the waystone's prompt, toast spam |
| Cinematography + writing | its own Vite server and GPU Chrome; real Space presses at reading pace; a frame every 0.5 s; the story trace and the sfx / music / camera logs; contact sheets; fixes tried with `__game.story.run` and marked *verified* | missing beats, the title card under the fader, hidden speakers, shots through grass, stalls and flames, the crane cut short, the roar after the title, a 70 s opening |
| Technical invariants | programs at load = after play per level, draw calls, GPU / CPU per worst view, memory across travels, saves, hostile data, chunk sizes | splash leaking out of the ambient step, the shared telegraph spec, bark non-determinism, +215 KiB of static JS, no translation tables |
| Combat code (Node) | reading with file:line, Node repros | the same splash path and marker sharing, by reading |
| Story / world code (Node) | one scenario per exit path of each stateful command | skip not clearing effects, an orbit dropped in the ease back, a framing restoring the boss's zoom limits, scans missing `* ` lines |

- **Rank findings several lenses share first** (the title card: three; the splash leak and the
  marker jump: two — one in the game, one in Node). Keep code reviewers off the GPU.
- **Persist each report to a file the moment it arrives** — a reviewer's final message lives only
  in the orchestrator's conversation. Wait for all, de-duplicate by root cause, route each finding
  once to the owner of the file that holds the fix.
- A finding carries severity, evidence (frame path, numbers), the owner's file:line, a repro, and a
  fix tried in the game where possible, written as exact lines.
- **Each report also lists what works** (the opening on black, readable siege fights, the skills'
  feel, charming barks at 22 a minute with 16 lines). Hand it to the fixers as do-not-break.
- **Budget for the tail only a real-key player finds**: interaction priority, safety after a
  respawn, toast spam, first-time help.
- Say what the lenses could not measure (the bot never reached melee on the dragon: [§12.6](#126-what-nobody-verified)).

### 3.7 Fixers

- **Resume the builders who wrote the code**, each in its own worktree: `git merge master` first;
  the files and named functions it may edit and those another fixer edits meanwhile; the report
  paths and finding ids.
- **A proof per finding**: a scripted check that fails on the old code (`sandbox/fix_<owner>.<topic>.json`),
  before / after numbers, the regression suites with `--strict`; a reply table finding | status |
  proof. Route late findings to the file's owner while the round runs.
- **Pre-assign cross-owner APIs, and check the consumer calls them**: the director needed to
  release the lock-on, so core's brief asked for it and core shipped `CombatSystem.releaseLock()` in
  parallel — but the director's `cutscene` command reached into `combat.targeting.release()` instead,
  and `releaseLock()` is called by nothing in the game.
- **Check every fix brief against the beats.** The reviewers asked for silence over the lines; the
  brief said "barks are silent while a story run holds the player" — which silenced the opening's
  cries for help and the festival's cheers. It was narrowed to "silent only while a dialog window
  is open" (D27) — and later to that or a title card or the end card being up (the credits, 2026-10-17,
  [§4.5](#45-gameplay-ui-and-systems-in-a-cutscene)). Phrase a suppression by the observed conflict, not by a broad state, and list the
  scenes that rely on the thing suppressed so the fixer films them before and after.
- **When an engine fix makes a data workaround unnecessary, sweep for it.** World facings
  ([§4.7](#47-actors-facing-homes-poses)) made the author's "face again after every camera turn"
  unnecessary; the opening still carries those extra `face` lines and a comment that says the
  facing is taken against the camera's yaw (harmless, **open**).

### 3.8 Bundle, translators, docs

- A **bundle pass** after the fixes moved the set-piece kit, the festival kit and the combat presets
  out of the static JavaScript ([§10.2](#102-lazy-chunks)).
- **Translators** after the content freeze, in parallel ([§11](#11-languages)).
- **Docs**: collect each report's doc rows into one list as packages merge; run one docs pass (a
  lead and helpers, by file) that checks every name and number with grep — the orchestrator's own
  brief was wrong twice ("10 packages"; `applyClimate` "from `_applyLevel`"), and the code won. The
  contract becomes *as built*: the plan kept, D-rows, a where-documented-now table.
- **Run the docs pass last**, or plan a reconciliation: started while the bundle fixer and the
  translators still worked, it left "being worked on" phrases, counts that included uncommitted
  tables, anchors not yet written, and a merge conflict in `CLAUDE.md`. Afterwards grep for
  "being worked on" / "being added" — also across line breaks (a line break hid one in
  PERFORMANCE.md from a one-line grep) — recount, re-run `npm run docs:check`.
- **Docs writers record the stale code comments they find** (KNOWN_ISSUES CMT rows); a short code
  pass then fixes them with the one-line bugs found on the way (CMT-21–28, VQ-16, VQ-17 in
  `51847dd`); re-run the type check — sandbox stubs are type-checked too.
- **After changing a measured number or moving code, grep the docs, README.md and CLAUDE.md for
  the old value or path**: the audio chunk's "59 kB" survived in two places until a verifier caught
  it, and the audio split into `vanquish/` (`8eae8ff`) changed no doc at first.

### 3.9 Small follow-ups as workflows

- **A bounded change**: one implementer (in the main checkout, or a worktree when another workflow
  runs there) → two verifiers in parallel with different lenses — regression (hostile values,
  round trips, every generator, every path that applies the value) and visual (frozen before /
  after pairs) — each returning a structured verdict `{ ok, problems: [{ severity, what, evidence,
  fix, file }] }` → a fixer only if a verdict fails. The streaks change passed first time (3 agents,
  34 min).
- **One shared context block** for every agent: exact code sites, couplings ("the combat look takes
  the look's streaks as its baseline"), data rules, the requester's words; ask the implementer what it
  was unsure of.
- **Creative work**: composer → critic + regression verifier → reviser. The critic found nine
  problems (and the regression verifier one more) while the composer's 18 checks were green; the
  reviser fixed all ten ([§9.4](#94-the-critic)).
- Re-run the shared checks on master and look at one before / after pair yourself before
  committing.

### 3.10 A polish pass over finished work: the heroes' combat looks

*Added 2026-10-22.* The task was to use the findings of the ice mage's effects
([COMBAT_VFX.md](../design/COMBAT_VFX.md)) to improve the other three heroes' combat effects. The
work itself is in that guide; this is how it was run (2026-10-21/22, about seven hours from the
designs to the last merge): one engine scout, a surveyor and an adversarial critic per hero, a synthesizer, a
foundation, three builders in worktrees, five review lenses and a triage, the three builders
resumed as fixers, then a docs pass.

- **Survey against master, then attack the design.** Each surveyor took baselines on master first —
  probes at fixed spots, moments and foes, kept read-only for every later claim — and proposed a
  design; a critic per hero then rewrote it. The critics changed what mattered: the gust dropped
  (the ice mage stays its only writer), the Fang's orange and the molten scorch out (fire and embers
  are the foes' language), the payoff lights measured and dimmed further by day.
- **A synthesis settles what the heroes share before anyone builds**: one rule for the 4 VFX lights
  (a field light per hero + at most one minor — four heroes never refuse a field), day factors by
  warmth, one halo strength, one writer of the heroes' highlights, one atlas generation, the palette
  registry, cross-hero budgets (quads, lights, programs). The contract then records the foundation
  *as built* and wins over the synthesis where they differ.
- **The foundation moves visuals behind hooks, verbatim.** The cleric's and the greatshield's
  effects left `MemberCombat` for stub packages unchanged (the digests proved it); every gameplay
  line stayed and became a hook call site. Each builder then owned whole files — its package, its
  3D module, its presets — and touched no shared one; the one change that crossed owners (the glow
  texels of Aldric's blade and Brannoc's crest) ran after the three merges, with one owner.
- **Five review lenses on the merged result**: code (Node, file:line), engine invariants and
  lifecycle, a cross-style visual critic (the registry, stacked crops), play feel (real time, every
  AI on) and performance. Between them: the Skyfall sword ghosted on every cast (style and play), a
  death leaving Tempest's blades behind (code), the CPU and GPU recipes measuring the GPU's state
  rather than the effect (performance).
- **A triage turned five reports into one routed list**: 27 findings by owner (the three heroes, the
  foundation, the docs), each with evidence, a repro and a fix; the core changes no builder could
  make (C-1 – C-3) set aside for a later core change; seven decisions with options and a recommendation; the
  rejected claims with their reasons (pre-existing, a method artifact); and what passed, handed to
  the fixers as do-not-break. The orchestrator took every recommendation and wrote the decisions
  down before the fixers started.
- **Decide scope from the data.** The style lens's two majors rested mostly on night; the campaign's
  files showed no fight can happen at night (fixed hours, T / R off), so night became polish (D-2) and was fixed
  only through the shared light rule. One interaction no builder owned — hero lights on foes in
  their white hit flash — got one rule for all three (D-1) instead of three patches.
- **One hero's improvement is the others' regression.** Once Aldric's look settled in story scenes,
  the frozen quads of the others read as bugs: the settle became a rule for all four (D-3), Lyra's
  included (the greatshield's fixer, the same code shape).
- **Builders resumed as fixers** kept their context: each merged master first, got its T-rows and
  the decisions, and named a check per finding (`screenStruck`, `skyScene`, `sceneMidJudgement`,
  `memberLeaves` …); the fixes took 25–50 min. The stacked four-hero probe the plan called for
  became a suite (`vq_vfx.stack.json`) so the shared numbers stay measured.
- **Measure what moves, in the same page.** The surveys' master numbers did not reproduce (up to
  3.6 points between runs at a hit frame): stabilise the staging (foes idle, settle frames), compare
  against a base of the same day, and attribute within one frame by turning a layer off (the lights,
  the foes' hit flash). A frozen frame's GPU cost needs the GPU kept busy, a stepped frame's CPU a GPU
  sync first ([TESTING_AND_VERIFICATION.md §9.2](../development/TESTING_AND_VERIFICATION.md#92-gpu-timings)).
- **Worktrees with a `node_modules` junction** served the fonts with 403s: their harness runs needed
  `--fonts=google`.
- **Every report ends with a docs delta**; one docs pass then writes them by file, with the triage's
  list of stale lines.

### 3.11 A second campaign on the same plan: *The Bells of Evermere*

*Added 2026-10-22.* The request was a new campaign of 5 to 10 levels at full potential;
*The Bells of Evermere* was built in one day on this guide's plan — ten read-only surveyors and
critics, a contract ([EVERMERE_CAMPAIGN.md](../contracts/EVERMERE_CAMPAIGN.md)), three foundation
agents, thirteen builders in worktrees, an integration round, seven review lenses and a triage, the
builders resumed as fixers, a translation workflow for both languages, a docs pass (the
deviations and the decisions they cite: the contract's §13).
What it confirmed, what it added, and what still went wrong:

- **The stub-everything foundation scales.** With every new name a stub — placeholder belfries,
  ships and monuments from the season kit's chunk, the pack's kinds on borrowed brains and tinted
  sheets, `thaw` waiting its seconds, the bellwarden playing the swordmaster's skills under its own
  id, the tracks playing old ones — and the generator writing all eight levels with every exit,
  belfry, chapter, join and boss in place, the finale's and the regions' first rounds were
  committed at 04:46 and 04:51, two hours before the first art merged. **The stubs also lied**:
  Rimehart was invisible in his reveal shot, Old Gullet's HP was measured on the swordmaster's
  moves, the King's stub could not be seen while dormant, the `post` knights glanced about. Every
  number and frame taken on a stub went on a re-probe list for the integration round
  ([§3.1](#31-the-phases)).
- **Per-owner modules from day one kept thirteen builders apart.** The pack's index
  (`packs/evermere/index.js`) holds only import lines and their order; each package replaced its own
  modules (defs, brain, painter, FX frames, presets) and registered them at run time from the pack's
  chunk; the season kit's parts and the kit module did the same. One shared line still needed the
  orchestrator (the pack's registrar type at the King's merge). **Budget the static closure, not the
  game chunk**: the contract gave each package a game-chunk allowance, and the game chunk stayed
  within its budget (it ends 8.97 kB under `5f1528d`'s) while what game.html downloads grew 28.4 kB
  by the review (22.53 kB after the fix round) — gated code inside shared modules (the seasons'
  growth and forests in `GroundDetail` / `Scenery`, the cast's painters in `CharacterSprites`) is
  downloaded all the same. D2 moved them into the kits and made `check-chunks` budget the closure.
- **Decide who covers each name before the first line**: `Owners.js` ([§2.3](#23-engine-or-data))
  let thirteen packages add types, kinds, effects, a weather, stones, tree kinds and a behaviour
  while every other generator stayed byte-identical; a name added mid-build (`still`, `bc5a754`) took
  one entry.
- **The merge order follows the reports, not the plan.** The plan put the API provider (core)
  first; the seasons reported first and merged first (06:52), core and architecture came together
  with one wiring commit and a merge notice carrying the whole API (marks, submerge, pulse, warmth,
  release, `registerSystem`). The bosses' packages had built on the foundation's stubs of the same
  names and moved onto the real API in one commit each. Write the dependency order into the plan,
  but keep every package runnable on stubs so the order can bend.
- **A merge notice is how an API reaches the builders still running**: what merged, `git merge
  master`, the interface, the rules it brings ("the order of `set <bell>` and `thaw` no longer
  matters"; "put `toll-landmark` ≥ 45 u south of the belfry" — later found too near, KNOWN_ISSUES EVM-20; "fronts run in game time"), the check
  to re-run. Six notices and nine wiring commits (each applying a merged package's edits in others'
  files, then the owners' checks) carried the wave.
- **The integration round needs a brief of its own.** Wave 1 ended with a list of asks between
  packages (a stag's bellow, a far toll, the forge's motif, the court's kept snow, `still` knights,
  no victory banner where a cutscene follows, the bosses' and foes' balance on the real kit, the
  guardians' arena layouts for the author). One brief listed them per agent with the exact ask and
  its check; every one landed in about an hour ([§3.1](#31-the-phases): "the author's second round").
- **The main checkout stays frozen while reviewers run the game from it** — about three hours
  here (10:33 → 13:52), every merge queued ([§3.5](#35-one-checkout-many-worktrees-one-gpu)). The
  orchestrator's own screenshot tour went into the reviewers' common brief as *leads to verify or
  refute*, not as findings; the triage then threw out the part of one that was a tour artefact (a
  frozen backdrop behind a "thawed" stop: a flag set by hook while a scene held the player).
- **Triage by root cause into owner fix lists.** One triage agent read every cited file:line,
  merged 7 reports into 81 findings (ranked by severity, then by how many lenses hit the cause), gave each finding one
  owner — the part of a fix in someone else's file a sub-item (`EV-04·a`, `·b`) for that owner —,
  wrote per owner *where / evidence / fix / check / do not break*, listed what it rejected and why,
  the decisions with options and a recommendation, the sequencing between owners ("·b only after ·a
  has merged: alone it is worse") and what nobody measured. The orchestrator decided D1–D20 in one
  page (taking the recommendation but for one, a modest dressing pass now) before any fixer
  started. **The two blockers no scripted check could find**: Corin's and Wenna's joins could be
  walked around (a trigger rect narrower than the level) — the story lens found them with a
  cross-section of the walk model and proved them with real keys; every scripted check had
  teleported in.
  Make a must-see trigger a band across the level and walk into it with real keys in the suite.
- **Resume, never restart.** A usage limit stopped twelve builders mid-work; with every agent's id in
  the notes file, each resumed with its context, its worktree and its partial commits.
- **Generated files conflict.** Two authors' branches both regenerated `story/main.json` (each
  module contributes its part); taking either side loses the other's quests and presets. The fix: a
  JSON union of each side's changed keys against the merge base, then the generator on master (the
  text keys carried), the lead resolving `campaign.json` and `main.json` at every author merge
  (KNOWN_ISSUES EVM-16).
- **GPU contention, again, and worse with game-time features**: a front and a scene advance with
  the frames, so on a saturated GPU toll scenes stretched 6–10 × and suites timed out. What
  helped: judge logic by states, programs and digests; wait on the game's clock, never a
  `performance.now()` window; raise the harness's protocol timeout (30 min now); step long probes in
  short `eval`s through a polling wrapper, or draw every 30th frame of a fixed-step fight; re-run
  timing alone (KNOWN_ISSUES EVM-13).
- **The rule of [§11](#11-languages) was known and still missed**: the campaign's ja / zh tables did
  not exist at review time and `i18n:check --complete` passed (EV-55); the checker now fails a
  tracked campaign without a table in a language. The translation then ran as a workflow of its own
  after the fix round: the names first, the content split into
  three chunks per language (the campaign's, the levels' and `main.json`'s texts; the shared, the
  forge's and the hub's scripts; the regions', the finale's and the epilogue's), a consistency review across the chunks,
  then a native-voice review per language.
- **Record deviations at merge time — it did not happen.** The reports' section 5 listed them, but
  the contract's §13 stayed empty until the docs pass; collect each package's deviations as it
  merges ([§2.4](#24-the-contract)).

## 4. Directing cutscenes

The command reference is [STORY_SCRIPT.md §5](../specs/STORY_SCRIPT.md#5-commands) and how the game
stages them [§9.2](../specs/STORY_SCRIPT.md#92-staging); recipes:
[TASK_PLAYBOOKS §24](TASK_PLAYBOOKS.md#24-write-a-story-talk-scripts-events-quests-cutscenes),
[§25](TASK_PLAYBOOKS.md#25-add-a-story-command-or-condition) (a new pose or effect). This section
is the practice.

### 4.1 The commands in practice

`shot … <seconds>` (unless `nowait`), `title` and `fade` wait; a cut (`shot` without seconds) does
not; `shot` and `title` close a dialog window held open; `slowmo`, `flash`, `pose` and `effect` take
no time and leave it up.

| Command | In practice |
| --- | --- |
| `shot` | write moves as a sequence; a crane beside a walk: `nowait` on both, then `wait <who>`; a held shot is a cut and a push under it (`shot on mira dist 7.5 6 nowait`): a new move starts from zero speed, so never stack two |
| `title` | the sound and shake it marks go *before* it — it holds the script ≈ 4.5 s (in 0.9, held 2.8, out 0.8) |
| `slowmo` | the world slows; the script's waits, moves, cards and the skip hold keep real time — convert each beat ([§4.4](#44-timing)) |
| `flash` | under the letterbox |
| `pose` | hold it with no duration; `pose <who> none` after the line |
| `effect` | frame its whole height; its pools are primed when the level attaches |
| `fade out … white` | the colour survives a travel ([§4.6](#46-layers-title-fader-end-card)) |

The generator's shot helpers (`cu`, `ms`, `low` in
[`make-vanquish-the-evil-dragon.mjs`](../../tools/make-vanquish-the-evil-dragon.mjs)) keep shot
sizes consistent; reuse the idea.

### 4.2 The opening on black

- **The rule** (D17; STORY_SCRIPT §9.2 "The opening on black"): when the run queued first — an
  event of any trigger, or a story file's — has `fade in` as its first top-level `fade` (followed
  through `call`s, before any block, `travel`, `ending`, `rest`, `shop`, `builtin` or `stop`),
  play opens on a covered screen: no frame of play, no level banner, the controls legend folded on
  a campaign. It holds for a new journey, a Continue and a travel's arrival
  (`StoryRunner.openingRun`, `CampaignRuntime.travel`).
- **The shape**: `cutscene` · party joins · `music` · `teleport` / `shot` set-up · `fade in <s>` · …
  Everything before the fade in is unseen. A block (`if …`) before it ends the black opening, so the
  idempotent `rally` joins run after the fade in while the camera is far away; a new journey's
  opening joins with plain lines before it.
- **Verify every frame**, not the end state: `story.cine.open.json` records from the title screen
  (6 frames of play, all black, before the fade in); `fix_director.travel.json` samples the fader
  through a white travel.

### 4.3 Staging and framing

The level-layout side of this is [§6.0](#60-lay-out-for-the-camera-that-looks-north).

- **Speakers abreast, facing the listener, ≥ ≈ 1.5 u apart.** The party first halted in a column
  behind the hero, so every reverse shot looked over a blurred head and two companions spoke
  hidden. Halt marks side by side fixed it.
- **One shot per speaker.** A close-up is `shot on <who> yaw <front ± 40> pitch 10–14 dist 8–9.5
  fov 28–30 lift 0.6`; three lines on one static shot from behind is a bug. Lines spoken among a
  row may share one shot of their faces with one long push (the ascent: a 12 s push through three
  lines, after the promo's S13).
- **Every held shot moves** (the promo, 2026-10-17): after each cut a `shot … <s> nowait` push of
  1–1.5 u, at least as long as the line's reading time. Before the revision 27 of the 36 lines were
  spoken over a parked camera (Hesk's two lines over one for 13.9 s); after it none. Judge holds by the
  camera's samples (`state().camera` per frame), not by luma motion: fire flicker and particles
  move a parked close-up more than a push moves a face.
- **Under HD-2D depth of field, anything between the camera and the subject is a big blur.** Grass
  tufts at pitch 6–8, a market stall's awning, a bunting pole, a rock pillar, the arena gate's wall
  of flames all covered faces. Turn the yaw 15–30°, move the mark, or clear the ground (the Wyrmspine
  got a flagstone plaza at the trailhead); a low shot only on cleared ground.
- **Facing changes the right yaw**: re-check a close-up's yaw after any `face` (a companion facing
  her listener showed in profile until the yaw moved 35°). A reframing is proposed, then tried in
  the game, then handed over.
- **Establishing shots high**: pitch 40–48, distance 44–52, fov 40. At pitch 22 / distance 52 the
  burning houses were out of focus; at 46 / 50 roofs, packs and square were sharp. Raise `lift` to
  frame tall things instead of lowering the pitch.
- **Frame an effect with its whole height**: the fireworks burst above the frame until a wider shot
  with `lift 6` (and `orbit 0`, stopping the bonfire orbit first).
- **`shot on <enemy group>` follows the live boss or first living foe** (D29): check the foes are in
  frame — wave 6's announcement once framed the stair.
- **Light the subject**: the camera looks north, so a low sun in the north-west is behind the boss
  and backlights its landing — lower the rims on the sun's side and add rim and bounce lights
  ([§6.4](#64-the-boss-arena-and-the-bosss-art)).
- **A speaker on the axis to a bonfire is a silhouette** (the review after the revision): Aldric's
  festival toast on the row shot stood between the camera and the fire, the only line of 47 whose
  face did not read. Give the line its own single with the fire beside the speaker (`yaw 25`), and
  cut to the row for the reaction.
- **Measure heads against the bars, not the frame**: a low shot behind a row (`lift 3` over the
  lair's descent) put four heads at y 0.82–0.96 under a bottom bar from 0.889 — an empty caldera
  with helmets at its edge. Project each head (`Vector3.project`) under the letterbox; `lift` moves
  the look, so lower it (1.6) before the pitch.
- **Look from the line through what the subject faces**: for "Behind my shield!" with the dragon
  behind Brannoc, the camera on the dragon-to-Brannoc line (`yaw 38`) puts the dragon over him; at
  `yaw 315` it was 33° off the lens axis, outside fov 34's half-width — an edge of the frame.
- **Companions in front of the speaker are foreground blur**: the rig's closest distance (4 u,
  `FRAMING_LIMITS`) lets the camera stand ahead of a row 2 u in front of the speaker; a push below 4
  is clamped, so push with `fov` instead.
- **A cut is a `shot` with no seconds**: a move length on a close-up chain swings the camera through
  whatever lies between the speakers — at the festival 0.6–1.2 s through the blown-out bonfire,
  4 s of mush over five changes — and misses the focus snap on a cut (`focusCut`).

### 4.4 Timing

- **Every blocking command sets the clock for what follows**; align each with the event it frames —
  the end of a walk, a body hitting the ground, a line being read.
- **A move no longer than the wait that ends it**: a 5 s crane was cut at 3.1 s when `wait player`
  ended (3.2 s at the fix round; since the revision after the promo 5.6 s, started under the fade
  in so the first image moves, with the waits after it as long).
- **A title's sound goes before the title**: the roar written after the card landed after it.
- **Hold poses instead of timing them**: `pose mira kneel 2.2` was over before her close-up; a held
  `pose mira kneel` and `pose mira none` after her line fixed it.
- **Toasts after the beat, one per moment**: four quest toasts at once covered the victory; one
  covered the dragon's landing.
- **Slow motion: script waits are real time, the animation is game time.** Convert each beat:
  real = game ÷ scale, with the key times from the brain's header. At `slowmo 0.3` the white flash
  came before the death animation's collapse and the fallen dragon never showed; `slowmo 0.5`, a
  low wide shot, waits re-timed so shake and dust land with the `crash`, and `music off` through the
  slow motion fixed it.
- **A length budget per cutscene, set in the contract**, measured at reading pace (0.06 s a
  character + 0.6 s a line). Vanquish set only the opening's (≤ ≈ 60 s): 70 s with 13.4 s of
  direction before the first line became ≈ 47 s once Mira's run moved under a line (`walk … run
  nowait` … `wait mira`), her farewell became a `bark` and lines were trimmed; the victory and the
  festival ran ≈ 70 s with no budget. Report each total, the direction before the first line and
  the silences: one you did not write is a bug (the victory had ≈ 58 s without music after
  `music off`: start the next track at the fade in); one you wrote (a funeral) says so in a comment.

### 4.5 Gameplay UI and systems in a cutscene

Every one of these was found in frames, not by a check:

| What | In a cutscene, as built | Where |
| --- | --- | --- |
| The player's x-ray and talk silhouettes | off while the story owns the camera, the 0.6 s ease back included | `Game.update` (STORY_SCRIPT §9.2) |
| A region's arrival banner | held until the run ends; shown then if the player is still there; one raised ≤ 1.5 s before `cutscene` (the step into the region started the scene) is taken down at once and shown after the run | `Game._updateRegion`, `StoryRunner._retractRegionBanner` (STORY_SCRIPT §9.2) |
| A chapter's banner | the chapter is in force at once; the banner of one a run began waits until no run goes on or is queued, no travel, the player free, the fader clear 0.5 s, no other banner up; never shown when the run ends the story (`ending`) | `CampaignRuntime._showChapterBanner` (CAMPAIGN_FORMAT §5) |
| The level banner, the controls legend | not shown / folded when play opens on black | [§4.2](#42-the-opening-on-black) |
| The depth of field on a cut | in focus on the frame after a `shot` without seconds (`shot reset 0` too); moves keep the easing | `StoryRunner.focusCut` → Game's render (`postfx.setFocus(…, true)`) |
| The combat lock-on | released at `cutscene` | `StoryRunner._cmd` → `combat.targeting.release()` (core's `releaseLock()` exists, unused) |
| Quest toasts | the author's `quest … stage` lines after the key shot | data |
| Gold toasts | one line for a run of coins (0.45 s after the last, ≤ 1.6 s) | `GOLD_FEED` in `CombatSystem.js` |
| Villager barks | silent while a dialog window, a title card or the end card is up; a card coming up pops a villager's own bubble (the story's `bark` lines still show) | `Npc._bark`, `StoryRunner.cardUp` / `_hush` → `Npc.hush` |
| `shot on <boss group>` after the kill | the fallen boss's body while it is seen (foes out of play — pooled adds — skipped), the group's home once it has faded | `StoryRunner._groupFoe` (COMBAT §29 V29) |
| Effects still to come | dropped by a skip | `Effects.js` `clear` |
| Combat | the ambient step on set-piece levels only; nothing lands | [§7.1](#71-the-ambient-step) |

When you add an overlay or a system that reacts to the player, decide its behaviour while the story
owns the camera (`game.busy`, `story.ownsCamera`) and add one assertion for it.

### 4.6 Layers: title, fader, end card

- **The title card sits above the fader** (z 8, right after it in the DOM): a title after
  `fade out` reads on black, as in a film. At z 3 under the fader the "Golden Hour" card gave
  4.5–6 s of pure black while every check passed — three reviewers found it. Test `fade out` →
  `title` with a screenshot and both elements' computed z (`fix_director.green.json`): a check must
  prove the card visible, not only created.
- **A fade's colour survives a travel** (`Fader.color`): sampled every 40 ms from
  `fade out 1 white` through `travel` into the next `fade in`, 76 covered samples were none dark
  with the fix, 73 dark with the line reverted.
- **An end card frames the scene, it does not replace it**: an ink veil in hard steps (0.2 in the
  middle, 0.62 at the edges), the HUD stepping aside (`lu-root--endcard`), the orbit (4°/s) and the
  music going on (D30). Check readability over the brightest frame behind it, in three languages and
  three sizes.
- **No card on its subject.** The card cannot be placed; its text band is y 0.34–0.65 of the screen
  in every language (x up to 0.09–0.92 for the long credits; *Vorthrax* is widest in Japanese, to
  0.78). The lair's card covered the dragon (VQ-11) until the shot looked 12.5 u west of the throne
  (`throne-card`): the landed dragon stands at 0.88–0.92 of the width, beside the card in en, ja
  and zh — at 11.5 u the Japanese title's last kana (and the Chinese title's last glyph) still
  touched the intro's raised wing, so the card also comes 2 s after the touchdown —, and `vanquish.boss.json` asserts ≥ 0.82 while the
  card shows; the Bonfire and the credits
  rise the camera so the fire sits below the card.
- The layer table lives in the header of `src/engine/ui/story.css` and in
  [PIXEL_UI.md](../specs/PIXEL_UI.md); keep both current.

### 4.7 Actors: facing, homes, poses

- **Facing is world state** (D28; STORY_SCRIPT §9.2 "Facings through the shots"): a `face` and a
  `pose` survive a `shot` that turns the camera. Before, a `face` broke at the next camera turn and
  a pose played in the object's original facing. Test: face an actor at yaw 0, `shot … yaw 180`,
  check the row and a pose's row (`fix_siege.facing.json`). Any new directable actor type needs the
  same.
- **Pin a villager after staging it**: `home <id> x z` at its mark and `face <id> <listener>` — an
  ambient behaviour resumes as soon as the script stops holding it (Hesk walked home and turned his
  back while naming the dragon).
- **Homes carry into the chapter variants of the same base level** (VQ-05): re-home every actor a
  variant frames, in its arrival script.
- **Who is posed is decided at build** from every script (`Game.posed`): a villager posed only by
  lines run later has no frames.
- **Members are not villagers**: a member's `face` sets its row *as seen now*, so re-face the members
  after every cut that turns the camera (`face lyra down`: toward the camera); a `teleport` does not
  direct a member — the follow pulls it out of the row (the promo found Lyra walking 2.5 u into the
  frame) — so pin it with a zero-length `walk lyra lyra` or `walk lyra <its mark>`. A `face` does
  not direct a member either: pin it before facing it, or the follow turns it back the next frame;
  `face lyra up` is its back whatever the camera; and `face lyra <place>` right after a `shot` cut
  reads the camera of the frame before ([KNOWN_ISSUES EVM-30](KNOWN_ISSUES.md#the-bells-of-evermere),
  2026-10-28).

### 4.8 Exit paths

Write one scenario per exit path for each command that holds state (framing, time scale, poses,
flash, effects): the normal end, a skip, a travel inside the run, a script error, `ending`, a level
detached, a background run. The story-code review found a skip that left a queued `effect fireball`
to land in play, an `orbit` dropped during the 0.6 s ease back, and a framing whose end restored the
zoom limits over the boss fight's. **A framing is a layer**: it clamps to `FRAMING_LIMITS` and never
writes the rig's own limits ([core.md](../architecture/modules/core.md)).

### 4.9 Reviewing a cutscene

- At real speed, with real key presses at reading pace, a frame every 0.5 s, the story trace and the
  sound / music / camera logs beside the frames, and contact sheets.
- One frame per line: **a speaker whose face is hidden is a major finding**.
- Try each proposed fix in the page (`__game.story.run([...])`) and hand the fixer exact lines
  (`line N: shot on <who> yaw … pitch … dist … fov … lift … <s>`), marked *verified* with frame
  paths; the author re-checks the unverified ones.
- Film every changed shot in a check (`sandbox/fix_author.frames*.json`).
- **Probe a fix without editing the project**: the review after the revision wrapped the runner's
  `_cmd` in the page to rewrite a command's arguments as the generator line would
  (a page-side wrapper outside the project, nothing served or saved), filmed it, and handed over
  only lines it had seen; the fixer then filmed the regenerated campaign once more. A fix not probed (a `wait`, a
  marker in another language) is filmed in every language it can touch.

## 5. Writing the story

### 5.1 Structure

- Chapters with `when` flags; a chapter variant file for a changed level (`sunhallow-festival`),
  sharing the base's text keys where its English is the same.
- **State a preset cannot set goes into an idempotent arrive event** that runs on every entry:
  `rally` (`if: party < 3`; `if not party:<id>` → `party join …`), with the companions placed as
  villagers on every level, so each chapter preset starts with the full party.
- **With `respawn: false`, map every death to where it returns the party** and put a waystone right
  before every boss gate (three waystones, D3).
- **A crowd whose mood changes at a beat**: swap it in data behind a fade — each panicking villager
  `unless: sunhallow-calm` with a calm copy `when: sunhallow-calm`, the flag set at the victory's
  fade, out of the shots — and keep the engine's own calm for free play ([§8.2](#82-calm-after-the-victory)).
- **Bring a boss with the cutscene's flag** (`when: dragon-descends`) so its descent plays in the
  shot that frames it; a boss present at load waits paused while the player is beyond 32 u (VQ-03).

### 5.2 The real path

- Presets (`&story=wyrmspine|lair|festival`) set only variables, items, quests and gold — no homes,
  facings, party or fallen foes. The opening's `home mira` carried into the festival, her close-up
  framed dark grass, and every preset-based check passed.
- **Keep one check that plays from a new journey to the ending** (`sandbox/vanquish.journey.json`)
  and asserts the carried state and the framing at the key close-ups (the camera's focus within
  1.5 u of the subject). Read expected positions from the level files at run time, never as
  literals — the journey check failed once on a hard-coded position after a mark moved.

### 5.3 The words

- **The requested beats are spoken**: "No arrow can reach it. You see its shadow, then the fire
  falls."; "the mountains to the north"; "Not one of them left standing!".
- **Lines agree with the world**: who is alive, which way is north, where the lair is.
- **One pronoun policy per character** (Vorthrax is "he" once named; Chinese keeps 它 throughout),
  **one stated temperament per companion** (Brannoc steady, Lyra wry, Seraphine kind) written in
  the design page.
- **Unique quest names** (not the game's title: "Slay the Ashen Tyrant"), **articles in generated
  names** ("the Granary"), no phrase repeated within a scene, one toast per moment, no
  fourth-wall words in a line.
- **An idiom list with the intended meaning** for the translators
  ([the design page's notes](../design/campaigns/vanquish-the-evil-dragon.md#writing-notes-for-the-translators)).
- **Finish the English writing pass before translation starts.**
- Edit text in the generator (`STORY_MAIN`, `STORY_TEXT`) so the `#line:` tags and keys carry;
  then `npm run i18n:keys` and `npm run i18n:check`.

## 6. World, look and light

Mechanics: [TASK_PLAYBOOKS §5](TASK_PLAYBOOKS.md#5-add-a-texture) (a texture),
[§3](TASK_PLAYBOOKS.md#3-add-a-particle-preset) (a particle preset),
[§1](TASK_PLAYBOOKS.md#1-add-a-placeable-object-type) (a prop type).

### 6.0 Lay out for the camera that looks north

The play camera sits south of what it shows and looks north; cutscenes can turn it, but players
read every level from the south. Check the layout with `checkLevel` strict and with screenshots at
the scene's hour under the campaign's look ([§6.1](#61-judge-under-the-shipped-look)).

- **Routes, marks and arenas where a camera south of them sees them**: buildings north of the
  streets they face, nothing tall (roofs, crowns, cliffs) just south of a mark.
- **The sky is never in frame** — a tilt-up showed 2.4 s of blurred cliff. What the story says
  happens in the sky must come down to the camera ([§7.2](#72-hazards-from-the-sky)).
- **Place the sun on purpose**: with a fixed hour, check its azimuth against the key marks; a low
  sun in the north backlights whatever faces the camera — plan rims and fill
  ([§6.4](#64-the-boss-arena-and-the-bosss-art)).

### 6.1 Judge under the shipped look

- **Screenshot every level at every hour it uses with the campaign's own query** (its `look`), read
  the PNGs at full size, and write the polish list from them. Each package had looked right under
  the default look.
- **HDR against the thresholds** ([CINEMATIC_LOOK.md §3.1](../design/CINEMATIC_LOOK.md#31-anamorphic-streaks)):
  bloom starts at 0.95 and the streaks about 1.0 above it. The climate's dust motes at `hdr` 2.3
  drew blue streaks everywhere (now 1.1); the dragon's breath blew half the screen white (1.5 →
  0.72, impact flash 1.15 → 0.7); large additive effects stay at ≈ 1 or below; a pixel frame scaled
  huge breaks into white blocks — use a short flash. Status tints are judged on the real sprite: the
  chill tint turned the dark boss into a pale ghost (halved for bosses).
- **Very bright small sources stay above any usable streak threshold** (lanterns, braziers, the
  bonfire) — lower the strength instead: eased × 0.35 while a fight is engaged (`streaksEngaged` in
  `Feel.js`), per level `environment.cinematic.streaks` (the festival 0.27, the golden-hour Wyrmspine 1.1). An open look finding
  anyone can see in play comes back as a request: VQ-10 became the per-level field the same evening.
- **A per-level look field** (the model: `environment.cinematic.streaks`) is optional and validated
  (`normalizeCinematicEnv`, bounded by `MAX_LEVEL_STREAKS` 4 in `LevelFormat.js`) and applied by
  `applyLevelLook(S, env)` (`src/game/CinematicLook.js`), only on a page with the cinematic look,
  wherever a level is applied — `Game.init` and `swapLevel` right after `applyClimate`, before
  `_buildLevel`, so the combat look takes it as its baseline — and reset to the look's own 2.2 when
  absent; checked by `vanquish.streaks.json` with a travel there and back.
- **Compare a look change on frozen pairs**: `engine.time.timeScale = 0`, shoot, change one setting,
  shoot, restore; read back every other look value; wait out CSS reveals before blaming the change
  (a dimmer end-card subtitle was the card still fading in).

### 6.2 Climate and golden hour

- **Tune a new climate early, in the campaign's look, from fixed views** (the trail, the square,
  the lair approach). Shade that is merely dark in the default look reads black under the grade —
  aim for coloured shadows. The polish pass raised the arid golden-hour fill ("the shade reads
  violet, not black"); the upper climb and the lair still read as red-brown murk (VQ-09, **open**).
- `applyClimate` runs on every level applied and restores the defaults; the world-owned dust goes
  through `World`; the editor preview has the hook; the temperate levels were fingerprinted
  unchanged at noon, golden hour and night ([ARID_LOOK.md §7](../design/ARID_LOOK.md#7-the-climate-environmentclimate-arid)).

### 6.3 Textures, props and fire

- **Paint to the geometry**: one terrain step is 8 texels, so the cliff strata repeat every 8 px and
  the crags are stacked slabs in step multiples; directional textures (ripples) stay out of random
  rotation (`ORGANIC_TOPS`).
- **All of a level's fire in one instanced batch** (`FlameSet` → `mergeFlames`, `World.flames`):
  flames, glow and sparks in 3 draw calls, the materials made at build so the warm-up compiles them
  ([SIEGE_AND_FESTIVAL.md §4](../design/SIEGE_AND_FESTIVAL.md#4-fire-the-instanced-flame-batch)).
  Replacing ember emitters with batch sparks alone took the test village from 219 to 188–193 calls.
- **Look for silent overrides before adding a prop variant** (lights filtered, priorities
  reassigned, emitter looks rewritten — [§2.2](#22-survey-the-engine-first)); use explicit flags
  and unique preset names.
- **No new point light for a spell**: the light count is fixed from the first frame; brighten with
  HDR quads and bloom, or take one of the game's 4 combat VFX lights (`World.acquireSpellLight`,
  [COMBAT_VFX.md §4.8](../design/COMBAT_VFX.md#48-spell-lights--the-combat-vfx-lights)) — never a
  lamp; persistent fires use pooled light descriptors with a priority.
- **A ground shadow that must survive fog and grade multiplies the ground** (the sky dragon's,
  D10).
- **Fuzz every option combination with hostile numbers** (`siege.combos.json`: 2,296 houses — no
  throw, finite geometry, exactly one fire light per burning house).
- **One copy of the builders' colliders for the checks and the generators** (`setpieceColliders` in
  [`tools/lib/levelgen.mjs`](../../tools/lib/levelgen.mjs), written from `props/Crags.js` and
  `props/SetPieces.js`; the runtime builders keep their own, so change both together), and new
  street tops in the checker's `PATH_TOPS` (flagstone was added). The first per-generator copy
  disagreed with the builders (a skeleton as one circle, boxes as circles, blazes with none).
- **The generator checks strictly before it writes**: `checkLevel` with its own path tiles (the
  first drafts failed with 34 errors → 0) and a `coverage()` that fails until every new name is
  used ([§2.3](#23-engine-or-data)).
- Flat ground glyphs vanish in tall grass: lift them above the tallest foliage, or keep fights on
  open ground (VQ-08, **open**).

### 6.4 The boss arena and the boss's art

- **Check the sun's azimuth against the camera and the landing point** ([§6.0](#60-lay-out-for-the-camera-that-looks-north)).
  The lair's west and north rims were lowered so the low north-west sun rakes the arena; the floor
  became pale scree and sandstone with ash only in drifts; braziers behind the throne give rim
  light; ember fissures glow. The boss's front stays somewhat backlit.
- **Paint the boss for the view the player gets**: the party comes from the south and the boss
  faces it, so the front view dominates. Seen from 28° above, a level-held head shows its snout as
  a column — the front frames tip the head ≈ 14° toward the camera and enlarge it × 1.6; rim and
  lava-bounce passes keep it off the dark ground. Review front idle, roar and walk at 1× in the lair
  under the look (`dragon.look.json`, `still(pose, dir)`).
- More poses than fit 4096 px: a multi-row sheet `layout` with `sheet.cell(name, dir)` (Vorthrax:
  54 poses in three strips).

## 7. Combat set pieces

The rules and numbers as built: [COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon).
New behaviour is opt-in by data, so the bot's `978c16d7` and `party.combat.json`'s `beacde39`
(`f63d48d7` since 2026-10-21, [KNOWN_ISSUES COMBAT-26](KNOWN_ISSUES.md#resolved-2026-10-21)) stay;
a digest that legitimately moves is explained in the report and updated in the docs.
Mechanics: [TASK_PLAYBOOKS §19](TASK_PLAYBOOKS.md#19-add-an-enemy-kind) (an enemy kind),
[§20](TASK_PLAYBOOKS.md#20-tune-combat-balance-feel-look) (balance, feel, look).

### 7.1 The ambient step

- While a story run holds the player, a set-piece level (`CombatSystem.setpiece`: a `skyDragon`, a
  set-piece kind, a `besiege` or `swarm` group) steps idle foes, a boss's intro, the sky dragons,
  shots and FX — and **nothing lands**. Every other level keeps its foes still, so Cinderwatch Pass's
  talk-script joins and its bot digest do not change (D20, VQ-01).
- **Gate every sink, not the sources**: `_hitEnemy`, `_allyHitEnemy`, `_hitPlayer`, `_hitAlly`,
  `queueSplash`, `_splash`, `_allySplash` and `strike` return at once while `_ambient`; the enemy
  clock, `ctx.time` and the wards stand. A companion's bolt still in flight when a cutscene started
  burst on a wall and took a pack from 325 to 119 HP, aggroed.
- **Prove it with the same action in both modes** (`combat.vq.json` `ambientSplash`: 1950 → 1950 HP
  in a scene, 1950 → 1886 with three aggroed in play; `ambientClocks`; `brutes.scene.json`: 240
  ambient frames, no notice, token, marker or hurt).
- Write spectacle idles without hit side effects from the start (the brutes' besieging swings).

### 7.2 Hazards from the sky

- **Harm only in a fight** (`sys.engaged`). Out of one the sky dragon's volleys wore the party from
  193 to 0 HP in 80 s with nothing to heal them (the cleric heals in fights; the player has no
  regeneration). Now they fall harmless on a house or open ground in the camera's view, ≥ 5.5 u from
  the party: no HP lost in an idle minute of 16 fireballs (D21; `dragon.village.json`). Test idle
  survival for a few minutes.
- **One telegraph spec per projectile.** Every fireball of a volley shared one mutable spec that core
  copied each frame, so the first circle jumped to the last target 0.2 s after launch and the first
  fireball hurt outside any circle (reproduced in Node and in the game).
- **Harm decided at launch, an `armed` flag apart from the marker handle**: with all 48 marker slots
  taken a fireball still hits; one that starts falling in a scene is disarmed.
- **A non-enemy hazard hits through the core's resolution** — `CombatSystem.strike(StrikeSpec)`
  (god mode, i-frames, knockdown as for an enemy), inert in the ambient step.
- **Cap costly set pieces per level at load**: `MAX_SKY_DRAGONS` 2 (each a draw call, ≈ 725 height
  lookups a frame, up to 60 of the 512 FX quads).
- **Exits pass through the camera**: the escape first sweeps over the camera's look point at 12 u/s
  (keeping pace with a moving shot up to 26 u/s), stays dark 2.5 s more and fades over 5 s — in view
  5 s instead of 2.75 s; when the same change brings the boss down it dives to the landing point
  (D11). Prove it with time-in-view (`dragon.escape.json`), not a state change.

### 7.3 Packs and waves

- **Besiegers**: the group's home at the house, each brute on its own standable spot ≥ 1.3 u from
  the others, strikes staggered, hits cosmetic only.
- **Swarms are not camp packs**: no leash, no zone, never give up, a stuck foe re-paths (up to
  80 u). A group holds at most 8, so a wave is several groups (`when: wave-<n>`, `swarm: true`).
- **Limit simultaneous attackers with fractional token costs** (0.75 for kobolds and whelps: four
  strike at once, not six), keep the fairness rules (wind-ups ≥ 18 frames for every enemy, markers
  for wide and ranged attacks), and assert the surround (≥ 6 of 8 sectors), token and marker peaks.
- **Splash damage on a telegraphed ground circle; the projectile is a look** with no hit of its own
  (D6) — the hit always matches what the player was shown.
- **Readability beats spectacle**: the companions' ground FX capped in opacity (0.35–0.6) with
  colours under the bloom threshold, short ice spikes, one Sanctuary circle; a hitbox hitting three
  or more foes gives each only a soft flash (`softenFlash`); bursts repeating per sub-step count
  frames, so a chilled foe never fires one twice.
- **Targets, then measure**: the play-feel bot first cleared waves in 10–20 s and never fell below
  164 / 208 HP (the careless probe: 2.6–15 s). With the target 25–45 s and ≈ 30–60 % HP lost by a
  careless player, swarm HP went × 5 and ATK × 1.5–1.75: the careless probe now takes 17–44 s and
  ≈ 40 % HP a wave, the real-key bot 12–37 s and 9–35 %. Wave 1 still clears in ≈ 20 s; stragglers
  can idle off the route (VQ-13, **open**) — assert every wave foe is reachable.

### 7.4 The boss

- **HP from measured DPS × target length**: the bot party in god mode dealt 11,534 HP in 120 s (112
  DPS on the ground, 16.7 s airborne), so 16,000 HP ≈ 3 minutes for that flawless party and 4–5 for
  players (`dragon.lair.balance.json`); a later decision halved it to 8,000 (measured: 78 s for the
  flawless party, 110 s for the careless probe). Re-measure after any party or status change.
- **Poise so a break is an event**: at 420 the party broke it every ≈ 10 s, a stun-lock; 1800 per
  phase (D12).
- **Status caps for bosses** (`BOSS_SLOW_MAX` 0.2, `BOSS_CHILL_MAX` 3 s, `BOSS_CHILL_REST` 6 s in
  `Enemy.js`, half the tint), and companion AI that spends no control spell on a boss. The ice
  mage kept Vorthrax chilled 97 % of phase 1; now 12 %.
- **Every boss state has an exit**: with the player outside its open arena it lobs fire, gives up
  after 10 s out of reach and climbs back, and core's `_closeCheck` ends the fight (V25); a kill in
  the air hides its shadow. Test it (`sandbox/dragon.js` `tests.outside`).
- **The death on camera**: the boss framing ends at the killing blow (VQ-04); the death cutscene's
  `shot on <group>` follows the body, timed from the death timeline ([§4.4](#44-timing)).

### 7.5 Companions and balance

- **Stub-era balance is provisional**: the brutes were tuned against companions that still fought
  as a warden and a mystic; re-measure after the real kits merge.
- **A healer's economy over the longest fight**: the cleric's MP ran at 0–18 of 135 in phases 2–3
  and a fallen hero stayed down more than a minute. Now 2.5 MP/s in a fight, heals always leave the
  raise's 24 MP, a fallen hero rallies alone after 25 s, casters keep their standoff plus 2 u
  (`VQ_AI.bossBerth`) beyond the boss's edge — the longest time down 73.7 → 30.8 s
  ([PARTY.md §12](../specs/PARTY.md#12-the-heroes-of-vanquish-the-evil-dragon-party-package)).
- **Read what a preset switches off**: All-Out turns dodging off and the ice mage took most of the
  barrage; she joins Balanced (D31).
- **World objects win the prompt over followers** (V23): companions stacked on the player stole the
  waystone's Space.
- **Two players**: a fixed-step careless probe (`waveProbe`, `bossProbe`, `carry` in
  `sandbox/party_vq.js`: no roll, no draught) run 2–4 times and reported as ranges (±20 % per wave,
  VQ-14), and a real-key bot that rolls and drinks. A human play-test is still owed (**open**).
- **No enemy stat scales with the party**: tune the level for the party it offers.

### 7.6 Nothing respawns

- Test the promise through rest, death, travel out and back, and save + Continue. The save first
  kept defeated groups only, so a Continue revived a half-killed pack; now `CampaignState.fallen`
  keeps the fallen uids per base level (save version 2 unchanged; D26, `fix_core.fallen.json`: kill
  3 of 5, save, Continue → 3 stay dead).
- After the player's death the survivors settle (`RESPAWN_CALM` 6 s, rush spent): the player rose
  with kobolds 3–5 u away.

## 8. Villagers and the crowd

Mechanics: [TASK_PLAYBOOKS §7](TASK_PLAYBOOKS.md#7-add-an-npc-action-or-behaviour) (a behaviour).

### 8.1 Behaviours and barks

- `panic`, `cower`, `dance`, `cheer` ([SIEGE_AND_FESTIVAL.md §6](../design/SIEGE_AND_FESTIVAL.md#6-villagers)).
  Barks are rate-limited per village (≤ 1 per 1.8 s, within 15 u, no recent repeat), come from a
  string namespace registered on first use (`siege`, listed in `UI_FEATURE_FILES`), and need the
  story UI.
- **Expose cheap getters** (`npc.panicking`, `npc.cowering`) for the ambience; audio never scans
  villagers itself. Villagers still read core's private marker table (`combat._mk`) to flee
  telegraphs — a public danger getter was proposed and not built (**open**).

### 8.2 Calm after the victory

- Every crisis behaviour needs an authored end tied to the resolution, and every system that reads
  it must follow it. Panic barks talked over the victory's lines; now the engine calms panic and
  cower villagers once every foe of the level has fallen (a cheer of relief, idle near home, relief
  barks for 45 s; foes back send them back to panic) and the data swaps in calm copies
  ([§5.1](#51-structure)). The crowd ambience still counted calmed cowering villagers until
  `Npc.cowering` (VQ-17). When adding a state, grep every consumer of the old classification.

### 8.3 Determinism

- **Cosmetic randomness gets its own seeded stream and never waits on assets.** Fixed-step runs of
  Sunhallow parted at frame 750: barks drew from the movement RNG, how many draws depended on
  whether the language's glyphs had loaded, the last-bark state was a module global that survived a
  travel, and a 1.8 s gap was compared on accumulated float time. Now
  `barkRng = new RNG(hashString('bark:' + id))`, the decision is made the same way with or without
  glyphs (only the drawing waits), the state is per level, the gap is read a hair under 1.8 s:
  `ba6ddf71` twice per page in en, ja and zh (`fix_siege.determinism.json`).

## 9. Audio and music

As built: [audio.md §4.2, §6.2 – 6.5](../architecture/modules/audio.md#62-vanquish-the-evil-dragons-tracks-score_tracks).
Mechanics: [TASK_PLAYBOOKS §17](TASK_PLAYBOOKS.md#17-add-a-sound-effect) (a sound),
[§30](TASK_PLAYBOOKS.md#30-change-a-vanquish-score-or-instrument) (a score or an instrument).

### 9.1 Names first

The foundation registered the six track names and `VQ_SFX_NAMES` with stand-ins, so every package
called the final names from day one; each report listed the sounds it used and what it improvised
(the hound's howl played `growl` at pitch 1.35), and the composer worked from that list. Grep for
hard-coded track names when a level gains its own soundtrack (`combat/hooks.js` restarted
`emberfall` by name).

### 9.2 Lazy and pre-rendered

- **Campaign audio loads on first use**: the scores, the 31 recipes and the crowd / blaze layers
  are one chunk (`VanquishAudio.js` with `src/engine/audio/vanquish/`) imported by `loadVq()`; the
  names stay synchronous in `AudioSystem.js` (`MUSIC_TRACKS`, `VQ_SFX_NAMES`, `MUSIC_ROLE_SECTIONS`
  and a small `SCORE_SECTIONS` table, so `setMusicSection` validates before the module arrives).
  Inline, it had grown the chunk every level downloads by 60 kB. Whether a next campaign extends
  that chunk or adds its own: [§10.2](#102-lazy-chunks).
- **Never synthesise on the main thread in long blocks**: the first version took 1.35 s of main
  thread for all sounds (230 ms in one block for the crowd's babble). Each sound now renders once in
  an `OfflineAudioContext` into a shared buffer, the main thread's share yielding every ≈ 3 ms
  (blocks ≤ 5 ms; 54 buffers, ≈ 8.5 MB, 175–210 ms in all), two nodes a play; a sound asked for
  before its buffer plays within 0.4 s or is dropped (VQ-07); a layer starts when its buffers
  arrive.
- **The music's struck instruments are pre-rendered too** (since the overhaul, [§9.8](#98-overhauling-the-music)):
  the drums, timpani, bells, metals and lute of a track render once on a music lane of their own
  before the track starts — the game primes what a level and a story run will play while they
  load, and a score track's start waits for its renders (a missing note is skipped, never late);
  sustained instruments stay live (rendered note for note they would have been ≈ 151 MB).
- **Ambience from the camera's focus** (`rig.focusPoint`), so a cutscene hears what it shows.

### 9.3 Scoring for a mood

- Write the intended mood per scene from the campaign's story, with forbidden traits (bright major or
  mixolydian modes, a gallop in a grim scene). The first score was heroic (siege 152 bpm in E
  minor, the ascent's fight 128 bpm); a later request asked for somber and oppressive: siege 92 bpm E
  phrygian, the ascent's fight 96 bpm G phrygian, the dragon 76 / 84 bpm C locrian.
- **Give the direction as numbers** (tempo ranges, modes, register) and **measure character old
  against new** per section: `sandbox/vq_audio.json` prints tempo, the melody's mean MIDI pitch,
  the minor / diminished share, notes ≥ C5, centroid, energy below 250 Hz and percussion hits per
  bar (siege B: minor + diminished 39 → 88 %, notes ≥ C5 17 → 0 %). `?old=<module URL>` adds the
  rows for another version's scores through its `scoreTrack` alone: since the audio split
  (`8eae8ff`) a copy of that version's `vanquish/Scores.js` and `ScoreKit.js` with Scores.js's two
  utils imports re-pointed ([audio.md §7](../architecture/modules/audio.md#7-testing-and-offline-rendering)).

### 9.4 The critic

A separate critic with its own scratch tools found what the loudness checks could not:

- **Clashes against held harmony**: an A natural in G phrygian in the ascent's cadences; the
  dragon's G♭ motif over G naturals (wrong, not locrian).
- **Small speakers**: through a 4th-order 200 Hz highpass the dark fights lost 3.4–5.8 LU and got
  quieter than the exploration they interrupt. A new `cuivre` voice (a lowpass that never closes
  below ≈ 1 kHz; since the overhaul a field of the horn family, `cuivre: true`, on its own sub-bus) and louder leads gained the fights up to 3 LU through the highpass (siege B,
  already bright, + 0.1) and unmasked the melody (0.95–0.97 against 0.80–0.95).
- **Pulse**: the dragon's phase 1 had 1.2–2.2 onsets a second, sparser than the explore dirge; siege
  B went 3.7 → 6.5. A fight section's onset density is at least its explore section's.
- **Overhang at a switch**: the scheduler never cuts a scheduled note, so 32-beat pedals rang up to
  22 s into the next phase. Hold nothing longer than two bars; re-speak pedals; leave the last bars
  before a likely switch free of holds (now ≤ 3.3 s).
- **Low crowding**: semitones below ≈ A2 are heard as beating, not pitch; and a loop needs an arc,
  not a static wall.

### 9.5 Sections on the bar line

When a level's explore and battle roles name the same track, a fight moves to section B at the next
bar instead of crossfading (`MUSIC_ROLE_SECTIONS`), and boss phases play A / B / C through
`CombatMusic.setPhase(n)` — without the `CombatSystem` wiring phase 3 stayed on B. Keep sections
tempo-compatible and measure the switch in the game (every switch landed within a bar plus the
0.35 s lookahead). Headless pages need a key press before WebAudio plays: press one before any audio
assertion (music read `null` after Continue without a gesture).

### 9.6 Proving the rest unchanged

- **Add voices, never retune shared ones** (`cuivre` beside `horn`; the overhaul replaced every
  Vanquish voice and left AudioSystem's shared `_pluck`, `_harpBuffer`, `_flute` … as they were).
- Prove identity mechanically: section event hashes in Node, the WebAudio call trace, buffers
  sample by sample within the run-to-run floor, `combat_audio.actions.json` `identity()`. The audio
  split (`8eae8ff`) was proven the same way, with a closed, type-checked list of score event kinds:
  `scoreTrack` throws on an unknown kind, and a kind no voice plays is logged once, never dropped
  silently.

### 9.7 Judging without ears

Headless Chrome has no speakers. Define the intent as numbers — loudness windows (sections within
±3 LU of the song at −18.5 LUFS; true peak ≤ −1 dBTP, shipped ≤ −4.4), sub-bass ≤ 20 %, harshness ≤
the brightest existing sound + 3 dB, ≤ 6 nodes a play, and since the overhaul the low end, the
centroid, the lead's clarity and the cost per section — run `vq_audio.json` with `--strict` alone on
the GPU (38 checks, ≈ 2.5 min) and `npm run vq:test`, and **say in every report that nobody listened**. Ask early for a human
listening pass at named spots (the opening, the siege fight, the boss phases, the festival); VQ-06
stays **open** until someone listens.

### 9.8 Overhauling the music

The second music request ("improve all 6 music", toward Emberfall Evening's quality; 2026-10-15 –
16) rebuilt the scores and every Vanquish instrument
([audio.md §6.2 – 6.5](../architecture/modules/audio.md#62-vanquish-the-evil-dragons-tracks-score_tracks)).
What it taught:

- **Measure the fault before designing the fix.** Nothing had measured the "mud": a survey found
  the dark sections at 38–65 % below 250 Hz (Emberfall 3 %) and leads buried under the chords. The
  QA builder wrote the gates first — the low end, the centroid, the lead's clarity against the rest
  — and set their thresholds against the reference and the known-buried leads: the design's 0 /
  −6 dB would have passed every section but one, 6 / 2 dB catches them.
- **Write the rules as code, then the scores by them** (`ScoreKit.js`: the low-interval rule, voice
  leading, the melody's lane, splits, modes) and assert them in Node (`npm run vq:test`, ≈ 1 s),
  with a guard on the requested character (the dark sections' minor and dissonant shares
  within 5 points of before) — so a cleaner mix cannot quietly turn the dragon major.
- **Measure cost the way the game plays.** An offline render of a loop scheduled whole put every
  voice of the loop in the graph from the first sample: it read 3.2 × Emberfall's cost and grew as
  the page aged; rendered paced like the game's 0.35 s lookahead the same code read 1.6 ×. Never
  attribute cost from the whole-loop figure; run timing gates alone on the machine (beside the
  parallel builders Emberfall's own reference drifted by up to 55 %).
- **A gate must fail on the fault it names.** Three gates passed broken audio: the stop probe failed
  on the hall's natural tail but would have missed a leak (now a unit-impulse reverb, ≤ −90 dB, plus
  a slope for the tail), the metal-tail gate measured the recipes and not the event as played, the
  roll gate checked timing but not the arrival it was for. Each new gate was run against the old code
  or an injected fault (`?only=stop&leak=trim` must exit 1) before it was trusted.
- **Two copies of one sound at one moment cancel by phase.** A slur crossfading two oscillators on
  the same pitch dipped 25–27 dB at the join; a timpani roll and the hit it landed on — two renders of one
  drum struck together — came out weaker than the roll alone at five climaxes: hand the oscillators on (one tone through both notes) and let the hit take the
  roll over — coherent by construction, not by tuning. These came from an audible review, not from
  any loudness check: give a reviewer probes for what an ear hears (joins, cuts, tails, arrivals).
- **Prove "the sound did not move" mechanically**: the compare mode renders a full copy of the old
  audio code beside the new, and `&diff=1` compares call traces and the best of K sample matches
  against each code's own run-to-run drift (offline renders are not reproducible to 1e-6).
- **First starts and hidden tabs.** A track's first start compiled its instruments' code and made
  its waves in one call (up to 14 ms): warm it at prime time on a throwaway context, in pieces.
  Yield through a MessageChannel, never a timer — a hidden tab holds timers to about one a second.
- **Budget the game chunk per package, with headroom.** The music-render API and its gate spent the
  +2 kB allowed; the fix round then needed 21 bytes for a one-line fix and had 5
  (KNOWN_ISSUES VQ-20). `tools/check-chunks.mjs` now checks it on every build.
- **A rendered instrument is not a drop-in level match**: the rendered drums came in 4.4–4.8 dB above
  the voices they replaced, and the great drum's 52 Hz fundamental held most of the low end — a
  70 Hz shelf (`eq.drums`) kept its weight for the same share where a lower level alone failed.

## 10. Performance and the bundle

### 10.1 Budgets and measurements

Measure each level's worst views — the densest fire, the biggest wave, the boss with every effect,
the night with every lantern — under the shipped look: `state().drawCalls`, `postfx.enableTimings`
stage minima, CPU p95, programs after the warm-up and after a full play, memory across travels
(geometries, textures and objects the same on every visit). Never headless fps. Vanquish's numbers
are on [its page](../design/campaigns/vanquish-the-evil-dragon.md#measurements) and in
[PERFORMANCE.md §2.8](../architecture/PERFORMANCE.md#28-vanquish-the-evil-dragon); all stayed inside
≤ ~300 draw calls, GPU ≤ 16 ms, CPU ≤ 8 ms and 12 lights.

### 10.2 Lazy chunks

- **No builder brief mentioned bundle size**, and the composer owned the module every level loads.
  The review measured game.html's static JavaScript at 1576.6 → 1791.8 KiB (+215 KiB: the set-piece
  props and textures, the scores and sounds, the combat presets, poses and barks). Two extra rounds
  fixed it: the lazy audio (`c35c654`, game chunk 426.56 → 368.49 kB) and the bundle pass
  (`e154ba1`: `SetPieceKitParts.js`, `FestivalKit.js`, combat presets registered by
  `CombatSystem.load` — static JS 1732.8 → 1622.2 KiB, the editor 791.5 → 764.7 KiB). About 50 KiB
  stayed woven into shared code (house siege flags, villager behaviours, the climate and scenery).
  Build lazy from the start; retrofitting leaves residue.
- **The lazy chunks are named after Vanquish**: `loadVq()` imports `VanquishAudio.js` +
  `vanquish/`, `levelNeedsSetPieceKit` loads one `SetPieceKitParts.js`, the probes live in
  `sandbox/party_vq.js`. A next campaign either extends them (each campaign then downloads the
  other's art and scores) or adds a sibling loader and kit — additively: never rename `loadVq`,
  `VQ_SFX_NAMES` or the kit unless a rename is explicitly requested (CLAUDE.md). Decide it in the contract's bundle
  budget; measure both campaigns' downloads (`--dist --base=project`).
- **Names synchronous, the rest lazy**; side-effect-free modules listed in `COMBAT_PURE` /
  `STORY_PURE` (`vite.config.js`).
- **Gate every path that builds the content**: `World.buildSteps` (`levelNeedsSetPieceKit`: game
  start, travels, the build-ahead of `LevelPreparation`), both branches of `Game._buildLevel`
  (`needsFestival`, the kept level included), the editor at start, the sandboxes. A builder without
  its kit throws (`needSetPieceKit`) instead of falling back. Prove the shipped levels unchanged
  with fingerprints against a baseline worktree ([§3.5](#35-one-checkout-many-worktrees-one-gpu)).
- **Measure per package**: `npx vite build --outDir .check/<name> --emptyOutDir` (never `dist/`) at
  the commit before the package and at the branch; compare the game chunk and the editor's; grep
  them for the new identifiers (expect none); `npm run check -- --dist --base=project` shows which
  chunks a page fetches. For Vanquish's audio `node tools/check-chunks.mjs` asserts it on every build
  (the chunk dynamic-only and alone, the game chunk within its budget) and `sandbox/vq_lazy.json`
  that a peaceful level fetches none of it.

### 10.3 Programs, pools, lights

- **Programs at load = after a full play**, per level and per package. New effects ride on warmed
  pools and the existing batches (FX quads, the flame batch); the twelve story effects added at
  most six burst pools, primed when the level attaches (`StoryRunner.attachLevel`).
- **A load-time scan must see every place a command can stand.** The pose and effect scans missed
  `* pose` / `* effect` alternatives of `cycle` / `seq` / `pick`, so a posed villager would have
  had no frames and an effect's pool would have compiled mid-cutscene. `StoryRunner._effectNames`
  walks the parsed nodes of events and talk and reads the story files' scripts by their text
  (`EFFECT_LINE`: they are parsed only when they run); `Game`'s `posedNames` reads every script by
  its text (`POSE_LINE`, so the parser stays out of the game chunk). Both regexes now accept the
  `* ` prefix. Prefer parsed nodes where the parser is loaded; test a command in every block kind.
- **Recompute what is derived from a level on every path that makes it current** — `Game.posed`
  was computed only when a level was built, so a room attached again kept the last room's set.
- **Create optional DOM and pools on first use** (the title card and the flash were built on every
  story level until the fix).
- **Lights**: 12 lamps + the 4 combat VFX lights, fixed from the first frame; fade, never add; an
  effect borrows a VFX light (`World.acquireSpellLight`: one field light per hero,
  [COMBAT_VFX.md §4.8](../design/COMBAT_VFX.md#48-spell-lights--the-combat-vfx-lights)).

## 11. Languages

- **Names when they merge**: every new display name — the hero, the kinds, the epithet, classes,
  skills, barks — gets a string key or a term in en / ja / zh at merge. A builder that does not own
  the table sends the translations; the integrator adds them. The hero's name is a term (`player.name`,
  the speaker `player`); a feature's string file is listed in `UI_FEATURE_FILES`.
- **Create the campaign's tables as soon as its text exists**: with no ja / zh table,
  `i18n:check --strict --complete` exited 0 for 240 keyed texts and the campaign played in English.
  `node tools/i18n-worklist.mjs --init` writes the tables and the index — it has no dry run (`--dry-run`
  applies to `--merge` and `--prune`). Add the table to the pinned list in `tools/test-i18n.mjs` in the
  same change ([TASK_PLAYBOOKS §26](TASK_PLAYBOOKS.md#26-translate-or-fix-content-text-with-the-worklist)).
- **Translators in parallel, files split**: each owns its table and merges only through the worklist
  tool; one named owner for shared tour or test files; the integrator fixes what neither owns. The
  prompt pins the names already in the UI tables, gives each character's register per language
  (pronoun, politeness, sentence endings) and the idiom list, and asks for a returned name table
  for [I18N_GLOSSARY.md](../specs/I18N_GLOSSARY.md).
- **Tour the real path**: `sandbox/i18n.campaign.json` plays the campaign without presets from the
  title to the end card and asserts no Latin word in name plates, party frames, barks and cards
  (`CT.names`), not only zero misses. A new campaign needs a page of its own there
  ([§13.4](#134-registration-points)).
- **Read every title and credit card in three languages**: a Chinese credit line started with "·"
  and broke inside a name until `、` and a break hint between names.
- **List text no player can reach** (the festival's own villager talk: its arrival ends the game):
  only `i18n:check` covers it.
- **Measure UI text in the page before changing a layout**: "GREATSHIELD" overflowed into the
  presets' marker; narrowing the column made it worse; measuring each type role with `measure()`
  showed the tracking was the problem. Fit against the nearest drawn neighbour, then screenshot at
  1280 × 720, 1920 × 1080 and 1024 × 768 in en / ja / zh.

## 12. Verification

### 12.1 What Vanquish runs, and what yours needs

Every query is in
[TESTING_AND_VERIFICATION.md §8.2.1](../development/TESTING_AND_VERIFICATION.md#821-vanquish-the-evil-dragon)
(VQ = `--page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1" --wait=0 --fps=0`).

| After touching | Run |
| --- | --- |
| Cutscenes, framing, cards | `story.cine.json`, `story.cine.open.json`, `fix_director.*.json`, `npm run story:test`, `story.play.json` (the other campaign unchanged) |
| The story or a level of the campaign | the generator, `--check`, `npm run level:check -- --campaign=<name>`, every `vanquish.*.json` including `journey` |
| Combat | `combat.vq.json`, `combat.programs.json` alone, the bot digest (`combat.play.fast.json`), `party.combat.json` |
| Balance | `dragon.lair.balance.json`, `fix_party.waves.json`, `fix_party.boss.json`, compared with the last run |
| A hero's combat look | that hero's `combat.sword` / `party.holy` / `party.ice` / `party.earth` suites (the companions' `.lair`; `.none` also with `--dist` but `party.ice.none`), `vq_vfx.stack.json`, the digests `c690fe24` / `f63d48d7` / `978c16d7`, `node tools/check-chunks.mjs` ([TASK_PLAYBOOKS §31](TASK_PLAYBOOKS.md#31-improve-or-add-a-combat-effect)) |
| Villagers | `fix_siege.determinism.json` in en, ja and zh; `fix_siege.calm.json`; `fix_siege.relief.json` |
| Audio | `npm run vq:test`; `vq_audio.json --strict` alone (and `only=cost`, the compare mode for a score or instrument change); the campaign's suites (their music watch); `vq_lazy.json`; `node tools/check-chunks.mjs`; `combat_audio.actions.json --strict` |
| Text | `npm run i18n:keys`; `npm run i18n:check -- --strict --complete`; `i18n.campaign.json` in ja and zh |
| Rendering or level building | the Emberfall fingerprint ([TASK_PLAYBOOKS §16](TASK_PLAYBOOKS.md#16-regression-check-before-you-finish)), the level round trip |

A new campaign writes its own counterparts — a real-journey check (model `vanquish.journey.json`),
an opening-on-black frame check (`story.cine.open.json`), a film of each cutscene
(`fix_author.frames*.json`), fixed-step balance probes (`sandbox/party_vq.js` `waveProbe` /
`bossProbe`), a fixed-step determinism hash in en / ja / zh (`fix_siege.determinism.json`), a page
in the i18n campaign tour — and keeps Vanquish's passing ([§3.2](#32-briefs)).

### 12.2 Fixtures, hooks and soft notes

- **No package merges without a self-contained fixture** that runs its feature in the real game
  (`sandbox/<pkg>.js` + `<pkg>.*.json`) with assertions that throw, so `--strict` fails.
- **Hooks to force rare branches** (`e.ai.force = 'slam'`; `__game.combat.boss.force`).
- **Checks of pending dependencies are soft notes** listed in the report and turned into assertions
  when the dependency lands. The boss check's "the fight starts with music `dragon`" became an
  assertion with the cutscenes' revision (2026-10-17), and that revision's own notes — no chapter
  banner over a scene, no villager bark under a card (`VQ.watchScreen()`) — became assertions when
  the engine's banner hold and quiet barks were merged beside it.
- **Assert simulation time, not frames** (the swarm checks wait for combat time: a shared GPU slows
  frames, not checks).

### 12.3 Determinism and probes

`&fixedstep=1` runs reproduce: hash the actors' state over N steps, twice per page and in every
language (glyph loading differs by language). Balance probes in fixed step are still noisy (±20 % per
wave): read several runs as ranges.

### 12.4 Proofs that mean something

- **A check must fail on the old code**: revert the fix once and watch it fail (the fader: 0 dark
  samples with the fix, 73 without).
- **Assert what the receiver shows**, not what the sender asked: the party's check read the foes'
  status timers (`statusOf(uid)`) instead of its own hit specs and found a duplicated chill and a
  heal sent to a made-up target.
- **"Renders as before" means frozen frames**: Emberfall's draw calls wobbled 230–238 between runs;
  hide the moving sprites, stop the clock at 12, 17.2 and 22 h, and compare draw lists, triangles and
  programs; add the geometry / light / emitter / sheet / collider hashes of the shipped levels.
- Identity proofs for everything that must not change: the bot digest, `party.combat`, sprite-sheet
  hashes (86 in `sprite_art`, 218 in `party.vq.hashes.json`), the FX atlas's base region, generator
  `--check`, audio event hashes.

### 12.5 Harness pitfalls

- `eval` strings in action scripts are not type-checked: an apostrophe inside an assertion message
  broke a JSON eval under `--strict`. Read the failing step's error in the run's `report.json`.
- `sandbox/*.js` *is* type-checked: a new field on a record or a widened typedef breaks a sandbox
  stub (`npm run typecheck` after every helper edit).
- Press a key before audio assertions; take queries from the testing doc; timing checks alone.

### 12.6 What nobody verified

- **Listening** — no one heard the six tracks, 31 sounds or the ambience (VQ-06).
- **A human play-test** of the balance (VQ-14, COMBAT-12) and the boss fight's length with real input.
- The festival's own villager lines in play (unreachable).
- The design page's "What the screenshots show" was written from the stub-era captures.

## 13. Checklists

Before starting: [TASK_PLAYBOOKS §29](TASK_PLAYBOOKS.md#29-make-a-cinematic-campaign) steps 1–5.

### 13.1 Per cutscene

- [ ] Opens on black if it opens play; nothing before `fade in` needs to be seen.
- [ ] Every speaker framed alone, face visible, nothing blurred on the axis; marks abreast; nothing
      solid between the lens and a face — a lamp, a waystone, a wall's edge, a crown (a ray from the
      lens to each head every few framed frames finds them: KNOWN_ISSUES EVM-35).
- [ ] Every held shot moves: a cut, then a push at least as long as the line's reading time; no line
      over a parked camera (judged by the camera's samples); no two consecutive cuts from one angle.
- [ ] Members re-faced after every cut that turns the camera; members pinned after a `teleport`
      (a zero-length `walk`) and before a `face`, which alone does not hold (KNOWN_ISSUES EVM-30).
- [ ] No title card over its subject: the subject outside y 0.34–0.65 or beside the card's text for
      its whole hold, in en, ja and zh; a framing borrowed from a promo or a probe re-checked under
      the letterbox and the dialog window.
- [ ] Each blocking command aligned with what it frames; sounds before titles; poses held and ended.
- [ ] Slow-motion beats converted to real seconds and screenshotted.
- [ ] Every requested beat it carries is on screen or in a line.
- [ ] No gameplay overlay, toast or bark over a line; villagers homed and faced.
- [ ] Length at reading pace within the contract's budget for it; no silence you did not write on
      purpose.
- [ ] Filmed at real speed in a check; skip mid-shot leaves nothing running.

### 13.2 Per package, before merge

- [ ] `npm run typecheck` 0; its own fixture `--strict`; the regression list with its numbers.
- [ ] Programs at load = after play; draw calls and GPU minima at its worst view, under the
      campaign's look.
- [ ] Game chunk size before / after; nothing campaign-only in the static closure.
- [ ] Edits needed elsewhere as exact code, with their merge order; doc rows; deviations.
- [ ] New display names with keys or terms in en / ja / zh.

### 13.3 Before calling it done

- [ ] The real journey check passes; every chapter preset passes.
- [ ] Reviewers' findings closed or recorded as VQ-style open rows; every beat verified on screen.
- [ ] `npm run i18n:keys`, `npm run i18n:check -- --strict --complete`, both i18n tours 0 misses.
- [ ] Bot digest, sprite hashes, Emberfall fingerprint, every generator's `--check` (Vanquish's
      included), Vanquish's suites ([§3.2](#32-briefs)), the round trip.
- [ ] `npm run build`, `npm run docs:check`; the contract *as built*; stale comments fixed; old
      numbers and paths grepped out of the docs.
- [ ] The final report says what nobody verified (listening, a human play-test) and the scope
      choices.

### 13.4 Registration points

Places that list campaigns or generators by hand (the launcher lists a campaign by itself):

- [ ] `GENERATED` in `tools/i18n-keys.mjs`, so `i18n:keys` treats the files as generated
      (Vanquish's entry was added only after its build: `--assign` would have written into its
      generated files).
- [ ] The shipped-table list pinned in `tools/test-i18n.mjs`; a page of its own in
      `sandbox/i18n_campaign.js` and `sandbox/i18n.campaign.json`.
- [ ] A [TESTING_AND_VERIFICATION.md §8.2](../development/TESTING_AND_VERIFICATION.md#82-scripted-suites)
      subsection with every query; a KNOWN_ISSUES area; a design page in `docs/design/campaigns/`.
- [ ] A campaign with names of its own: its owner in `src/engine/level/Owners.js` (every family it
      adds to), its enemy pack in `ENEMY_PACKS` (`src/game/combat/packs/index.js`), its audio pack in
      `PACKS` of `tools/check-chunks.mjs`, a player kit in `PLAYER_KITS` (`CampaignFormat.js`) and
      `PLAYER_KIT_RULES` (`rules.js`), new lazy modules in `COMBAT_PURE` (`vite.config.js`)
      (*The Bells of Evermere*; [TASK_PLAYBOOKS §34 – §35](TASK_PLAYBOOKS.md#34-add-an-enemy-pack)).
- [ ] CLAUDE.md (the generator list, "All N generators", the demo campaigns),
      [OVERVIEW.md §1](../architecture/OVERVIEW.md#1-system-context),
      [LEVEL_DESIGN_GUIDE.md §15](../design/LEVEL_DESIGN_GUIDE.md#15-generator-vs-editor-workflows),
      [FEATURES.md](../features/FEATURES.md), [docs/README.md](../README.md).

## 14. Pitfalls

| Symptom | Cause | Fix | Where |
| --- | --- | --- | --- |
| Seconds of pure black where a title card should be | the card under the fader | the card at z 8 after the fader | D18, [§4.6](#46-layers-title-fader-end-card) |
| White turns black during a travel | the travel always faded in black | `Fader.color` kept | [§4.6](#46-layers-title-fader-end-card) |
| A frame of play and a banner before the opening | the run starts after the travel's fade in | the opening on black | D17 |
| The festival's close-up frames grass | a `home` from an earlier chapter carried into the variant | re-home in every variant; the journey check | VQ-05 |
| A villager shows its back after a reverse shot | facing stored as a sprite row | world facing (`faceWorld`) | D28 |
| A speaker walks off mid-line | its ambient behaviour resumed | `home` + `face` after staging | [§4.7](#47-actors-facing-homes-poses) |
| Close-ups full of blur | props or grass on the camera axis under DOF | turn the yaw, move the mark, clear the ground | [§4.3](#43-staging-and-framing) |
| A crane cut short; a roar after the card | a blocking line ended the move; the sound after `title` | moves ≤ the wait; sounds first | [§4.4](#44-timing) |
| The flash before the collapse in slow motion | script clocks real, animation game time | real = game ÷ scale | [§4.4](#44-timing) |
| A skipped cutscene's fireball lands in play | skip did not clear queued effects | skip clears them | [§4.8](#48-exit-paths) |
| Boss zoom lost after a cutscene | the framing restored the rig's limits | framing as a clamped layer | [§4.8](#48-exit-paths) |
| A pack hurt and aggroed during a cutscene | splash path not gated in the ambient step | gate every sink | V17, [§7.1](#71-the-ambient-step) |
| A fireball hurts outside its circle | one telegraph spec shared by a volley | a spec per projectile | D21 |
| A hazard deals no damage under load | harm tied to a free marker slot | `armed` apart from the marker | D21 |
| The party worn down between fights | an unkillable hazard armed out of combat | harmful only while engaged | D21 |
| The boss at half speed and pale all fight | companions re-chilling every few seconds | boss status caps, no control spells on bosses | V20 |
| The healer dry, heroes down for a minute | no MP reserve for the raise | reserve, regen, self-rally | [§7.5](#75-companions-and-balance) |
| Waves gone in seconds | tuned without targets, before the real party | targets + probes + bot | [§7.3](#73-packs-and-waves) |
| A Continue revives a half-killed pack | only whole groups saved | `CampaignState.fallen` | D26 |
| Panic shouts over the victory | crisis behaviour without an end | engine calm + data swap | D25 |
| The opening's cries for help gone | a fix muted barks for every story run | mute only under a dialog window | D27 |
| Fixed-step runs disagree | barks on the movement RNG, gated by glyph loading | own seeded stream, decide before drawing | D27, [§8.3](#83-determinism) |
| Blue streaks everywhere | particles above the streak threshold | `hdr` under ≈ 1; damp in fights; per-level strength | [§6.1](#61-judge-under-the-shipped-look) |
| Golden hour reads as murk | keyframes tuned in the default look | tune under the campaign's look | VQ-09 |
| Every level downloads the campaign | static registries and imports | `import()` from the chunk that uses it | [§10.2](#102-lazy-chunks) |
| Another generator's `--check` fails after adding a kind or pose | coverage owned by flag, shared across campaigns | decide the covering generator in the contract | [§2.3](#23-engine-or-data) |
| An art registry nobody can draw | no generic play call | ship `fx.play` / `ProjectileSpec.look` with it | [§2.5](#25-the-foundation) |
| A 96 × 160 level built as 96 × 128 | `MAX_SIZE` 128 not checked | a limits table in the contract | D2 |
| A pose does nothing | the actor not built with the pose sheet | `Game.posed` from every script, recomputed on attach | [§4.7](#47-actors-facing-homes-poses) |
| An effect compiles mid-cutscene | a load-time scan missed `* effect` lines | scans accept every syntactic position; test them | [§10.3](#103-programs-pools-lights) |
| The campaign plays in English in ja / zh | no content tables, so nothing was untranslated | `--init` early | [§11](#11-languages) |
| A fight is quieter than exploration on a laptop | dark leads with no upper harmonics | a 200 Hz highpass check; a brighter low lead | [§9.4](#94-the-critic) |
| The last phase's music never plays | the boss-phase wiring edit not applied | apply section-2 edits at merge | [§3.4](#34-merging-as-they-report) |
| Timing checks fail at random | many agents on one GPU | re-run alone or against a baseline | TOOL-18, VQ-15 |
| A companion's join walked around | a trigger rect narrower than the level; every check teleported in | a band across the level; a real-key walk-in in the suite | [§3.11](#311-a-second-campaign-on-the-same-plan-the-bells-of-evermere) |
| A toll switches every prop at once | one story group spanning the level | 8-u cells for frost-staged groups (D1) | EVM-14 |
| Rests refused for good after a boss intro | an arena waiting for the player held `engaged` | a waiting boss engages only within `ENGAGE.range` (D4) | VQ-36 |
| A generated story file conflicts between authors | each branch regenerated it | union of the changed keys, regenerate on master | EVM-16 |
| The static download grows while the game chunk shrinks | gated code in shared modules; chunks re-split | budget the static closure (`check-chunks`) | EVM-18 |
| Toll scenes and suites time out | fronts and scenes advance in game time on a busy GPU | game-clock waits, the long protocol timeout, timing alone | EVM-13 |
