# The Bells of Evermere — build contract

> **Purpose.** The binding contract for building the campaign *The Bells of Evermere* and the
> engine and game features it needs: the experience, the story, the levels, every new name (object
> types, enemy kinds, the hero's kit, story commands, level fields, tracks, sounds, textures), the
> interfaces between the packages, file ownership, invariants, limits, numeric targets and the
> verification each package owes.
>
> **Audience.** Whoever builds, reviews or fixes one of its packages (§4); later maintainers.
> After the build the code and the per-feature docs are the truth; this file
> keeps the decisions and the package map, like [DRAGON_CAMPAIGN.md](DRAGON_CAMPAIGN.md).
>
> **Status.** Revision 1, 2026-10-22 — the plan, written before the foundation. Where a package
> departs from it, the departure is recorded in §13 at merge time. Revision 2, 2026-10-22 (the
> documentation pass after the review's fix round and the translations): §13 lists every departure
> as built, §14 the document that now describes each part; the names this contract introduced are
> members of those documents and change only additively.
>
> **Sources.** The campaign's brief (§1), seven surveys of the engine and three concept reviews
> (narrative, game design, visual direction), the lessons in
> [../ai/CINEMATIC_CAMPAIGNS.md](../ai/CINEMATIC_CAMPAIGNS.md). **Where this contract and a binding
> contract (COMBAT.md, PARTY.md, STORY_SCRIPT.md, CLAUDE.md's invariants) disagree, the binding
> contract wins — report it.**

---

## 1. The experience

The brief: a new campaign of 5 to 10 levels, very fancy and of high quality, built at full
potential and free to go beyond the existing rules and limits.

**The Bells of Evermere — a tale of the year that stopped.** Seven winters ago the bells of the
valley of Evermere fell silent and the year stopped turning: snow lies over blossoms that were about
to open, ships sit in sea ice, a harvest stands frozen in the fields, and in every corner of the
valley the light has not moved since that night. Linnet Halloway, a bell-founder's apprentice of
seventeen, takes up her grandfather's hammer to ring the four Season Bells again — and finds out who
stopped them, and why.

**The signature: the Thaw.** Each region is frozen — snow on every roof, branch and stone, ice on the
water, the colour drained from everything — until its bell rings. Ringing it is a directed moment: the
bell swings, a toll, and a melt front rolls out from the belfry across the **whole level, live**,
toward the camera: snow melting off roofs and canopies, a wet dark band behind the white edge, the
season's colour flooding in, the water breaking free and flowing, waterfalls bursting, windmills
starting, petals or leaves released, the weather clearing, the light warming. Control comes back
while the front is still rolling; the player walks down through the thawed land. It persists
(Continue, travel). The region was always its season underneath: the year froze mid-turn.

**Quality bar: the best thing this engine has shipped.** Every new asset is procedural pixel art at
`PPU` 16 that holds up next to Emberfall, Cinderwatch Pass and Vanquish (screenshots in
`docs/assets/screenshots/`): rich ramps, clean silhouettes, readable at 1600 × 900, lit and shadowed
in the diorama, judged under the campaign's own look (cinematic) at its own hours. Every cutscene is
directed (shot, slowmo, flash, title, pose, effect, toll, thaw). The story is written, not
summarised: every line earns its place; every character has a voice.

| Fixed | Value |
| --- | --- |
| Campaign | `bells-of-evermere` (folder `public/campaigns/bells-of-evermere/`), name **The Bells of Evermere**, subtitle *A tale of the year that stopped* |
| Generator | `tools/make-bells-of-evermere.mjs` + per-level modules in `tools/evermere/` (deterministic, `--check`, `--out=`, `--force`, keys every text) |
| Look | cinematic by default (`campaign.json` `look: "cinematic"`); `controls: { time: false, weather: false }` |
| Hours | fixed per level (§3); the hour moves only through the story (`time … <seconds>`, `environment.states`) |
| Hero | **Linnet Halloway**, kit **`bellwarden`** (a bell-founder's hammer, §6.5), from level 3 (`progress`) |
| Companions | **Corin Ashby** (ranger, joins in the Blossomwood), **Captain Morwenna "Wenna" Gale** (greatshield, Saltcombe), **Tin** (warden, a silent Hushguard knight, Amberfield) — at most 3 |
| Antagonist | **the Hushed King** — Osmund Halloway, Linnet's grandfather, the Bellkeeper |
| Foes | the Hushguard (empty belfry armour full of frost), frost wolves, rime crows, Hush cantors; four bosses — Rimehart, Old Gullet, the Harvest Mawkin, the Hushed King. **Nothing respawns** (`respawn: false`). No creature is killed: the frost is. |
| Length | ≈ 60–90 min for a first play; cutscenes ≤ 14 min in total |

## 2. The story (the author packages write it; everything else makes it possible)

### 2.1 Premise and rule

Seven winters ago, on the last night of winter, Elin Halloway lay dying of a winter fever. Her
daughter Linnet, ten, begged her grandfather Osmund, the Bellkeeper: *don't let it be morning.* That
night Osmund cast a fifth bell — the black **Hush Bell** — and rang it from Rimeholt. The year
stopped. Elin died before dawn anyway. The promise turned to frost on Osmund: he became **the Hushed
King** (folk name *Old Hush*), and the crown of frost *is* that promise. Linnet, in shock, forgot the
night — and the fourth line of the song her mother sang her.

**The rule (said once, in the prologue, by Linnet):** the year turns in order — Waking, Tides,
Harvest, Rest — and each bell frees its edge of the valley into the season it was holding. Evermere,
in the middle, thaws only when the Bell of Rest closes the stopped year. So the hub stays frozen at
the blue hour of that last night until the very end, and the last payoff is the place the player
knows best, thawing. People still age; only the seasons and the light stopped. Children under seven
have never seen a flower.

### 2.2 The reveal, foreshadowed fairly

| Chapter | The clue, on screen | What the player may now think |
| --- | --- | --- |
| Prologue | One Hushguard has stood at the forge door every night for seven years and never harmed anyone; Linnet says goodnight to it ("Night, Tin."). No Hushguard crosses the forge threshold. Osmund's tuning fork is missing from its hook. Linnet cannot remember the song's fourth line. | Someone is protecting her. |
| 1 | Corin's "tall tale": on the storm night he saw a man walk north into the snow striking a fork, and the Hushguard followed the note like hounds. After the toll, memory flash 1: Elin's voice. | Someone commands the knights with sound. |
| 2 | Jory wakes: the last thing he saw was "old Halloway on the north road, ringing a bell black as a kettle". | Victim — or the one who did it? |
| 3 | The Mawkin wears Osmund's coat; in its pocket, Linnet's childhood drawing: four bells and a fifth, black, captioned *so Mam can stay*. The memory comes back whole. | It's him — and I asked him to. |
| 4 | The King hums the song and stops at the fourth line. | Confirmed. |

### 2.3 The motif: the bell-song

Four lines, one per bell; each line carries one note of the four-note **bell motif** in the music.
The lyrics are original to this campaign:

> Wake, little blossom, the frost's letting go;
> Turn, little tide, bring the boats back to shore;
> Gold, little field, for the reapers are home;
> Rest, little year — and begin it once more.

Prologue: Linnet hums at the anvil and stops at "Rest, little year—". Each toll: the bell's line is
the subtitle of its title card. Rimeholt: the Hush Bell plays the motif **backwards** (composer: the
retrograde); Osmund sings "Rest, little year—" and cannot go on; Linnet finishes it. Epilogue: Dilly
sings the whole song, one word wrong. Translators: one unit per line, keep the four lines and the
dash, keep the metre; rhyme optional.

### 2.4 Cast

| Who | Role | Voice | Wants | Arc | Defining line |
| --- | --- | --- | --- | --- | --- |
| **Linnet Halloway**, 17 | the player (`bellwarden`) | practical, blunt, dry; talks in craft terms; never says "destiny" | to fix what she thinks is her grandfather's broken work; underneath, to hear her mother again | blames him → owns her wish → lets spring come → becomes Bellkeeper | "A cracked bell can be recast. It's still the same bronze." |
| **Corin Ashby**, 24 | poacher and guide (ranger) | quick, cheerful, embroiders everything, never apologises | to be believed: the one true thing he ever said (the man in the storm) was laughed at | proved at Rimeholt; says the first plain sentence of his life | "Every word of it's true. Most of the words, anyway." |
| **Captain Morwenna "Wenna" Gale**, late 40s | harbour master of a harbour locked in ice (greatshield: she fights with the harbour office's door) | tallies, fees, receipts; warmth hidden in arithmetic | her brother Jory's boat home | gets him back seven years younger than her, then leaves the harbour she kept | "Two thousand five hundred and fifty-seven lamps. Somebody owes me for the oil." |
| **Tin** | the door knight, a Hushguard (warden: a belfry halberd) | never speaks; strikes a tuning fork on its gauntlet — one note, Rest's (`bark tin ♪`) — and emotes | to keep Linnet safe | the part of Osmund that wanted to be stopped; when the crown breaks it falls empty | its note. Osmund, later: "Every knight carried a piece of my winter. That one carried the piece that was sorry." |
| **Osmund Halloway** / **the Hushed King** | the Bellkeeper; the final boss | gentle, tired; never threatens; talks about craft, not power | one more night | lives; learns to live in a year that turns; hands his office to Linnet | "You asked me for one more night, Linnet. I am a bell-founder. I made it last." |
| **Elin Halloway** | heard only in memory (a story actor, no villager) | warm, worn out | for Linnet to be all right | three fragments over white | "Sing her the end of it, Da." |

Villagers worth talking to: **Dilly**, 7 (Evermere; never seen a season — each chapter she asks for
one: a blossom, a seashell, a red leaf; in the epilogue a crown of all four, the fourth a snowdrop "so
winter doesn't feel left out"); **Agathe**, the baker (bakes a Waking Cake every morning "in case
today's the day"; her count grows); **Old Nettle** (each chapter a new impossible claim; epilogue:
"Told you it'd turn."); **Brother Fallow** (Amberfield; the abbey's last monk; has rung a handbell at
the Hushguard for seven years to keep them still — the game's lesson that sound stills them);
**Jory Gale** (Saltcombe, then the epilogue; seven years behind the news). Pronouns: the King is
"he"; Tin is "it" until Osmund says "I" of it. Glossary notes: *mawkin* = scarecrow; *sparrow* is
Osmund's pet name for Linnet; *Old Hush* a folk name.

### 2.5 Chapters and flags

| Chapter id | Title · subtitle | `when` | Variants |
| --- | --- | --- | --- |
| `prologue` | Prologue · The Year That Stopped | (start) | — |
| `waking` | Chapter One · The Bell of Waking | `set-out` | — |
| `tides` | Chapter Two · The Bell of Tides | `bell-waking` | — |
| `harvest` | Chapter Three · The Bell of Harvest | `bell-tides` | — |
| `rest` | Chapter Four · The Bell of Rest | `bell-harvest` | — |
| `first-spring` | Epilogue · Day One | `bell-rest` | `evermere` → `evermere-spring` |

Flags every package may rely on: `set-out`, `bell-waking`, `bell-tides`, `bell-harvest`,
`bell-rest`, `crown-broken`, `spring-came`; joins `corin-joined`, `wenna-joined`, `tin-joined`.
The authors add their own (prefix per level: `bw-`, `sc-`, `af-`, `rh-`, `ev-`).

### 2.6 Beats per level (the authors write them; ≥ these, in this spirit)

**The toll shot** — the signature direction, a shared script (`call toll-shot` with the belfry, the
card's text as arguments where the language allows, or per level): close on the hammer → cut to the
bell from below → `toll` + `flash gold` (≤ 0.35 alpha, 0.15 s) + `effect toll` → `thaw` from the
belfry while the camera cranes high (pitch ≈ 60) and then cuts to a landmark south of the belfry to
let the front roll top-to-bottom of the frame → the title card (the bell's name | its line of the
song) → control returns while the front still rolls. The fourth toll breaks the pattern (no card
until the dawn); the fifth (epilogue) moves it to Evermere.

1. **The Halloway Forge** (room; blue hour; *opens on black, no music*). One hammer strike on a bell
   blank; the motif rings once; the title card *The Bells of Evermere | A tale of the year that
   stopped* as the toll fades — no boom, no flash. Linnet hums and stops at line four; only the fire
   (a silence written on purpose — say so in a data comment). `use` clues: the empty fork hook, the
   missing bell mould, Elin's shawl. Dilly bursts in: are flowers real? Out to Evermere.
2. **Evermere** (hub; blue hour; snow falling). "Night, Tin." The day board: *EVERMERE — Day 2,557 of
   Winter.* Villagers. Linnet strikes the square's frozen bell (a `use`): every Hushguard turns its
   head; three march in — the tutorial fight on the frozen lake; Tin takes one step toward her, then
   stops. Linnet decides to go (no elder sends her); quest *The Year That Stopped*; `set-out`; the
   west road opens. Between chapters: a chalk line on the board, a bell lantern lit on the town
   belfry (one per bell), Dilly's souvenir, Agathe's cake count; leaving for Amberfield sets
   `ev-knight-left` (villagers: "Your knight's gone from the door.").
3. **The Blossomwood** (morning; Bell of Waking). Crane down from snow-laden branches, buds under
   ice. Linnet steps into Corin's snare and hits him with the hammer by reflex ("I set it for a bear.
   A small bear."); Corin joins "for a bell's worth of bronze". The **wayside chimes** (§3): local
   thaws open the way. His tall tale at the frozen falls. Rimehart on the shrine hill (card *Rimehart
   | the Stag of the Waking Wood*). First toll: card *The Bell of Waking | Wake, little blossom, the
   frost's letting go*; the stag thaws, rises and walks away into the blossom ("It wasn't dead. It
   was waiting."). Memory flash 1 (Elin: "Sing her the end of it, Da."). Home: a blossom for Dilly.
4. **Saltcombe** (mid-morning; Bell of Tides). Ships locked in the sea ice; the lighthouse belfry on
   the north-east headland. Wenna fines the gulls; her lamp count; she joins by wrenching the harbour
   office door off its hinges ("I'll want that back."). Across the bay ice, ship to ship. **Old
   Gullet** bursts through the ice (card *Old Gullet | the Thing under the Bay*). A receipt: *One
   kraken, removed. Paid: no.* Second toll: the sea ice breaks, turquoise water. Jory's boat, the
   *Patience*, sails in ("You've gone grey, Wenna." / "And you've gone nowhere, you great lump.");
   Jory's clue; memory flash 2 (Elin: "Tell her it's only one night.").
5. **Amberfield** (golden hour; Bell of Harvest). Frozen wheat, stopped windmills, the abbey belfry.
   The harvest supper laid seven years under snow ("We sat down to eat, and the light never moved.").
   Brother Fallow's handbell. **The windmills**: striking a mill's frozen hub starts its sails and
   blows away a rime-fog bank (§3). **The Harvest Mawkin** rises among crows. The coat, the drawing,
   the wish (the full memory over white: "Don't let it be morning, Grandda. Please." / "I'll see what
   I can do, sparrow." — then Linnet, now: "I asked him. I was ten, and Mam was cold, and I asked him
   not to let it be morning."). A choice: *Ring it* / *…I can't* (the second gets a line from each
   companion, then the choice again). Third toll. Tin walks out of the falling leaves, lays the coat
   around her shoulders, kneels, and joins; the farmers take it for the new scarecrow.
6. **Rimeholt** (night under the aurora). The citadel at the valley's head; the Hush Bell's backwards
   motif rolls down the mountain. Corin: "Last chance for anyone to confess they've been lying this
   whole time… No? Just me, then." The climb: the Hush Bell **tolls** — warmth from lit braziers
   (§3). Wenna at the last waystone: "Whatever he is up there, he's your family. I'll bill him gently."
7. **The Bell Court** (night → dawn). "You've grown, sparrow." Card *The Hushed King*. Three phases;
   in the third Tin steps between the Hush Bell and Linnet and strikes its fork; the bell cracks.
   `slowmo` on the crown breaking; Tin falls empty; Osmund kneels, old. Line 9 (§2.8). "Mam's gone,
   Grandda. She was gone before morning." He sings "Rest, little year—"; she answers "—and begin it
   once more." Together they ring the Bell of Rest. The hour glides from night to dawn; the aurora
   fades; the citadel's ice turns rose-gold and sublimates; only then the card *The Bell of Rest |
   Rest, little year — and begin it once more*. Corin, plainly: "I told you. I told everyone."
   `fade out 2 white` → Evermere in spring.
8. **Evermere in Spring** (`evermere-spring`, a chapter variant; dawn → morning). Opens from white
   on the frozen hub at dawn; the great Thaw rolls in from the north over the town the player knows;
   the lake breaks; villagers step out; the board: *Day 1 of Spring* (card *Day One*). Payoffs (Agathe's
   cake, Dilly's crown, Old Nettle, Jory). Tin's empty armour at Elin's grave, flowers in its helm;
   Linnet and Osmund kneel. At the square's bell Osmund gives Linnet the fork: "Go on, Bellkeeper.
   Wake them." The fifth toll — petals, no fireworks — while Dilly sings. One last single per
   companion (Corin: "I'm staying. That's the whole story."; Wenna tears up the receipt). `ending`
   with its end card over a slow orbit of the belfry in morning light. **Osmund lives.**

### 2.7 Not repeating Vanquish

No title card on a boom; no bonfire, no fireworks, no night festival — a walkable spring morning that
ends on one bell. Two-shots and over-the-shoulder shots, not a row of four abreast by default. Slow
motion on the crown and the thaw, not on a death. Exploration-led regions with a verb each, not
sieges; two swarms in the whole campaign at most. A companion per chapter, not a party from frame one.

### 2.8 Ten lines that must be in the game

1. The day board: "EVERMERE — Day 2,557 of Winter."
2. Dilly: "Gran says flowers are like snow, only they come up instead of down."
3. Linnet: "A cracked bell can be recast. It's still the same bronze."
4. Corin: "Every word of it's true. Most of the words, anyway."
5. Linnet: "It wasn't dead. It was waiting."
6. Wenna: "Two thousand five hundred and fifty-seven lamps. Somebody owes me for the oil."
7. Jory: "You've gone grey, Wenna." Wenna: "And you've gone nowhere, you great lump."
8. Linnet: "I asked him. I was ten, and Mam was cold, and I asked him not to let it be morning."
9. Osmund: "You asked me for one more night, Linnet. I am a bell-founder. I made it last."
10. Osmund: "Rest, little year—" Linnet: "—and begin it once more."

## 3. Levels

The camera looks north in every level. **Each belfry stands at the north end of its level; each
region's entry is at the south.** The goal is "up the screen", a tall tower never hides a route, the
Thaw front rolls south *toward the camera*, and the walk back crosses the thawed land. Buildings stand
north of the streets they face; fight grounds have low cover (VQ-08). Sizes are targets within
`MAX_SIZE` 128 — **density over size**: a smaller level full of composed places beats a big empty one.

| # | Level id | Size (target) | Hour | Weather (frozen → thawed) | Season under the frost | Party | Foe levels | Role |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `halloway-forge` | ≈ 20 × 14 (`interior`) | 19.9 | — | — | 1 | — | the prologue opens here; the forge marks progress |
| 2 | `evermere` | ≈ 96 × 88 | 19.9 blue hour | `snow` (falling) all game | spring (shown only in the epilogue) | 1–4 | 2–3 (the prologue raid only) | the hub on a frozen lake |
| 3 | `blossomwood` | ≈ 88 × 112 | 7.5 | `frost` → `clear` (hour glides to ≈ 9) | spring (blossom) | 2 | 3–5 | Bell of Waking |
| 4 | `saltcombe` | ≈ 112 × 88 | 10.5 | `frost` (wind) → `clear` | summer (coast) | 3 | 5–7 | Bell of Tides |
| 5 | `amberfield` | ≈ 112 × 96 | 16.6 | `frost` → `clear` | autumn | 3 → 4 | 7–9 | Bell of Harvest |
| 6 | `rimeholt` | ≈ 72 × 120 | 22.5 + aurora | `frost` (frozen in play; a morning state once the crown breaks — 7.6 h, clear, no foes) | winter | 4 | 9–10, elites | the citadel climb |
| 7 | `bell-court` | ≈ 56 × 56 | 22.5 → glide to 6.7 | `frost` → `clear` | winter (soft snow ≈ 0.35 remains at dawn) | 4 | boss | the finale |
| 8 | `evermere-spring` | = `evermere` (variant) | 6.7 → glide to ≈ 9 | frozen at arrival → `clear` | spring | 4 | — | the epilogue |

Travel: forge ⇄ Evermere (the forge door); Evermere's exits — west → Blossomwood (after
`set-out`), south → Saltcombe (after `bell-waking`; a drift on the gorge road dug out), east →
Amberfield (after `bell-tides`; across the frozen lake to the east shore), north → Rimeholt (after
`bell-harvest`; the Frost Gate shatters in a cutscene as the three bells toll from the edges);
Rimeholt's great doors → the Bell Court; the Bell Court → `evermere-spring` by script. Each region's
entry is its south edge; after its bell a shortcut home is welcome (a mill sluice, the lighthouse
lift, the abbey's rope — the authors' choice).

**Region verbs** (each teaches the Thaw's grammar on a small scale; built from data + the frost
patches of §5.2):
- **Blossomwood — wayside chimes.** Linnet strikes a chime (`use`): it thaws a patch (r ≈ 6) — a
  stream flows and floats a log across a gap, the frozen falls run and open a cave, a root bridge
  sheds its snow. The three chimes in the motif's order open the shrine gate (Corin hums the motif
  if the player stalls ≈ 60 s).
- **Saltcombe — the bay ice.** The route runs ship to ship over decks and gangplanks (walk rects) and
  across the walkable bay ice; Wenna's keys open the holds; the region's one swarm boards from the
  locked hulls. Old Gullet's holes are the boss's grammar.
- **Amberfield — wind.** Striking a frozen windmill's hub (`use`) thaws a patch around it: its sails
  start and its gust blows away one rime-fog bank (a live group of mist and walls) that hides a lane
  and an ambush.
- **Rimeholt — the toll.** Every ≈ 20 s the Hush Bell tolls three beats (heard; seen as a dark ring
  from the north). While a fight is engaged, anyone outside a lit brazier's warmth (r ≈ 3.5) takes a
  heavy flat hit and is knocked down; outside a fight the toll is only a beat that shows the safe
  zones (harm only while engaged, CINEMATIC_CAMPAIGNS §7.2). Linnet relights cold braziers (`use`);
  each lit one is a checkpoint of warmth. Linnet's own Toll bell counts as warmth.

Each region: 6–8 packs (Rimeholt 8 + one swarm down the long stair), a waystone mid-level and one
before the boss, 3 chests + one thaw-only cache, a mechanic check (a mixed pack on the region's
grammar) before the boss. The thawed region is peaceful (frost foes still standing shatter as the
front passes — `unless: <bell flag>` groups, staged by the front), and its people come back (a rest,
a shop, draughts).

## 4. Packages and file ownership

Wave 1 builds in parallel, each package on its own branch from the foundation commit; the lead
merges each branch as it is done. **A package edits only the files it owns** (and
creates the new files under its prefix). A change it needs in a file it does not own is reported as
exact code (report section 2) and applied by the lead. Shared registries are split into
per-owner modules by the foundation.

| Package | Owns (edits) | Creates (prefix) |
| --- | --- | --- |
| **foundation** (then the lead) | `src/engine/level/ObjectCatalog.js`, `LevelFormat.js`, `types.d.ts`, `ObjectBuilder.js`, `Travel.js`, `StoryScript.js` (parsing of the new commands and names), `src/engine/level/Owners.js` (new), `src/engine/world/Props.js` (dispatch lines), `src/engine/world/SeasonKit.js` + `SeasonKitParts.js` (loader and the per-owner import lines), `src/engine/world/ThawField.js` (new, the shared thaw state, §7.1), `src/engine/pixel/textures/names.js`, `src/game/Game.js` (hooks only: the call sites of §7), `src/game/World.js` (the kit gate and the `bells` collection only), `src/game/LevelLook.js`, `src/game/campaign/*` (the kit name, the hooks of §7.3), `src/game/combat/packs/index.js` + `packs/evermere/index.js` (the lazy pack registry and the pack's per-owner import lines), the registries `src/engine/pixel/MonsterSprites.js`, `FxSprites.js`, `src/game/combat/defs.js`, `ai/index.js`, `src/engine/fx/presets/combat.js` (runtime registration from a pack), `src/engine/audio/AudioSystem.js` (the names and the stub routing only), `vite.config.js`, the other generators' coverage filters, `tools/i18n-keys.mjs`, `tools/check-chunks.mjs`, `tools/test-story*.mjs` (new names), editor colour tables | stubs listed in §11; `sandbox/evermere_story.js`, `sandbox/evermere.smoke.json` |
| **thaw** (the frozen year) | `src/game/SnowCover.js`, `src/game/Weather.js`, `src/game/WeatherLook.js`, `src/engine/world/Water.js`, `src/engine/world/ThawField.js` (after the foundation), in `World.js` **only** `applyStory` and the snow-cover chain (the lines that patch materials), in `StoryRunner.js` **only** the cases `thaw`, `time`, `toll`, `weather` and `wait thaw`, in `src/game/story/Effects.js` **only** the new recipes (`toll`, `thaw`, `petals`, `leaves`, `memory`, `crows`), in `CampaignRuntime.js` **only** `setStoryTime` and the env application inside `_enterLevel`, `src/editor/viewport3d/Viewport3D.js` (snow / frost / ice hooks), `docs/specs/STORY_SCRIPT.md` (thaw / time / toll rows) | `src/game/thaw/*` (Frost, ThawFront, LevelStates, ice, front FX), `sandbox/thaw*.{html,js,json}` |
| **seasons** (the look) | `src/engine/pixel/textures/seasons.js` (new), `src/engine/pixel/Textures.js` (only the kit additions to `TEXTURE_KIT`, e.g. `genFoliage`), `src/engine/world/props/Trees.js` (new kinds; existing kinds byte-identical), `src/game/GroundDetail.js`, `src/game/Scenery.js`, `src/game/Climate.js`, `src/engine/lighting/Sky.js` (aurora), `src/engine/lighting/LightingSystem.js` (only what the aurora or a keyframe blend needs), `src/game/CinematicLook.js` (`streakThreshold`), `src/engine/world/TileMap.js` (only the top sets `ORGANIC_TOPS` …), `src/engine/level/LevelMap.js` + `src/engine/ui/art/minimap.js` (colours of new tops), `src/editor/viewport3d/SceneryPreview.js`, `docs/design/SEASONS_LOOK.md` (new) | `src/engine/world/props/SeasonTrees.js`, `src/engine/pixel/SeasonSprites.js`, `src/game/season/*`, `sandbox/seasons*.{html,js,json}` |
| **architecture** (props) | `src/engine/world/props/House.js` (only the `icicles` option), `Structures.js` (only the windmill's frozen factor), `Crags.js` (only the `ice` stone), `src/engine/world/props/PropTextures.js` (only additions) | `src/engine/world/props/{Belfry,Ships,Monuments,Smithy}.js`, `src/engine/pixel/textures/evermereProps.js`, `sandbox/props_ev*.{html,js,json}` |
| **core** (combat core) | `src/game/combat/CombatSystem.js`, `Enemy.js`, `BossArena.js`, `hooks.js`, `Feel.js`, `Targeting.js`, `Projectiles.js`, `CombatFx.js`, `Hitboxes.js`, `combat/types.d.ts` (additive), `src/engine/fx/GroundMarkers.js`, `FxQuads.js`, `src/game/combat/packs/index.js` (after the foundation), `docs/contracts/COMBAT.md` (a new §30) | `sandbox/combat.ev*.json`, `sandbox/combat_ev.js` |
| **hero** (Linnet's kit and the cast's art) | `src/game/combat/PlayerCombat.js`, `combat/rules.js` (player tables), `combat/strings.js` (skill names), `combat/CombatInput.js`, `src/engine/ui/CombatHUD.js` + skill icons (`src/engine/ui/art/icons/combat.js`), `src/engine/pixel/CharacterSprites.js` (**only** new, gated branches: the `hammer` weapon, the `crown` hat, a fur-trimmed hood, `gear.crest`), `src/game/Player.js` (the weapon by kit), `src/engine/pixel/fx/heroFx.js` (frames `late: 3`), `src/engine/fx/presets/hero.js` | `src/game/combat/kits/bellwarden.js`, `src/game/combat/BellwardenFx.js`, `src/engine/fx/SpectralBells.js`, `sandbox/bellwarden*.{js,json}` |
| **foes** | `src/game/combat/packs/evermere/{hushguard,frostwolf,rimecrow,cantor}.js`, their painters `src/engine/pixel/monsters/{hushguard,frostwolf,rimecrow,cantor}.js`, `src/engine/pixel/fx/evFoesFx.js`, `src/engine/fx/presets/evFoes.js`, `src/game/combat/packs/evermere/defsFoes.js` | `sandbox/foes_ev*.{js,json}` |
| **guardians** (Rimehart, the Mawkin) | `packs/evermere/{rimehart,mawkin}.js`, `monsters/{rimehart,mawkin}.js`, `pixel/fx/evGuardFx.js`, `fx/presets/evGuard.js`, `packs/evermere/defsGuardians.js` | `sandbox/guardians*.{js,json}` |
| **gullet** (Old Gullet) | `packs/evermere/gullet.js` (+ `tentacle.js` if a kind), `monsters/gullet.js`, `pixel/fx/evGulletFx.js`, `fx/presets/evGullet.js`, `packs/evermere/defsGullet.js` | `sandbox/gullet*.{js,json}` |
| **king** (the Hushed King, the Hush Bell's toll) | `packs/evermere/{hushedking}.js`, `monsters/hushedking.js`, `pixel/fx/evKingFx.js`, `fx/presets/evKing.js`, `packs/evermere/defsKing.js`, `packs/evermere/HushToll.js` (the toll hazard and warmth) | `sandbox/king*.{js,json}` |
| **composer** | `src/engine/audio/AudioSystem.js`, `audio/types.d.ts`, `src/game/AudioDirector.js`, `src/game/combat/CombatMusic.js`, `tools/test-vq-scores.mjs` (only what a shared kit needs), `docs/architecture/modules/audio.md` | `src/engine/audio/EvermereAudio.js`, `src/engine/audio/evermere/*`, `sandbox/ev_audio.{html,js,json}`, `sandbox/ev_lazy.json`, `tools/test-ev-scores.mjs` |
| **author-lead** | `tools/make-bells-of-evermere.mjs`, `tools/evermere/{common,forge,evermere,spring}.mjs`, the campaign's `campaign.json`, `story/main.json`, `story/{shared,forge,evermere,spring}.story`, `docs/design/campaigns/bells-of-evermere.md` | `sandbox/evermere.{opening,hub,spring,journey,tour}.json`, `sandbox/evermere_*.js` (own helpers) |
| **author-regions** | `tools/evermere/{blossomwood,saltcombe,amberfield}.mjs`, `story/{blossomwood,saltcombe,amberfield}.story` | `sandbox/evermere.{blossomwood,saltcombe,amberfield}.json` |
| **author-finale** | `tools/evermere/{rimeholt,bellcourt}.mjs`, `story/{rimeholt,bellcourt}.story` | `sandbox/evermere.{rimeholt,finale}.json` |

The generated campaign files (`public/campaigns/bells-of-evermere/**`) are written **only by the
generator**; each author runs it and commits its own modules plus the regenerated files of its
levels (the lead resolves the shared files at merge: `campaign.json`, `main.json`).

Docs no package owns (CLAUDE.md, AGENT_ONBOARDING, FEATURES, AUTOMATION_API, OBJECT_CATALOG,
LEVEL_FORMAT, CAMPAIGN_FORMAT, KNOWN_ISSUES, TESTING_AND_VERIFICATION,
I18N_GLOSSARY …): **report** the rows; the lead writes them once.

## 5. Formats (foundation; all additive, absent by default, validated — a bad value is dropped with a warning)

### 5.1 `campaign.json`

`look: "cinematic"`, `controls: { time: false, weather: false }`, `player: { name: "Linnet", preset,
spec, kit: "bellwarden" }`, `progress: { level: 3, potions: 3 }`, `start: { level: "evermere" }` (the
title's backdrop is Evermere in snow; a new journey's opening travels to the forge on black — the
lead's choice), the chapters of §2.5, `story` — `main.json`, `shared.story` and one `.story` per
level. `PLAYER_KITS` gains `bellwarden`.

### 5.2 Level `environment`

| Field | Type | Meaning | Owner |
| --- | --- | --- | --- |
| `season` | `"spring"` \| `"summer"` \| `"autumn"` \| `"winter"` | the look under the frost: the outer scenery's tree kinds and ground, the ground growth, optional sky keyframes, the default particle tints; loads the season kit. Absent: today's temperate look. Orthogonal to `climate` (`arid` is untouched). | seasons |
| `frost` | `{ until, cover?, at?, ice?, falls?, patches? }` | the level is **frozen** while the condition `until` does not hold (a level without a story: always): snow cover `cover` (0.2–1, default 1) on every surface the thaw patch reaches (§6.1), the colour drained outside the thawed area, water tiles iced (`ice: true`: walkable while frozen), waterfalls frozen (`falls: true`), animated props stopped. `at: [x, z]`: where a live thaw starts by default (the belfry). `patches: [{ when, at: [x, z], r }]` (≤ 3): local thaws in force while `when` holds (the chimes, the mills). When `until` comes to hold, the level thaws — staged by a running `thaw` front, else uniformly in ≈ 8 s. | thaw |
| `states` | `[{ when, time?, weather?, soundtrack?, aurora?, streaks? }]` (≤ 8) | overrides of the level's environment while `when` holds (in order; the last holding wins per field): the hour (on a fixed-hour level too), the weather, the tracks, the aurora, the lens streaks. Applied at every arrival and Continue; on a live story change they blend (weather ≈ 3 s, tracks cross-fade, the hour **glides only through `time … <s>`**, else it is set at the end of the run). Evaluated only where a story runs (campaign or `levelHasStory`). | thaw |
| `aurora` | number 0–1 | the aurora's strength at night: light on the snow (hemisphere fill and fog colour drift green ↔ violet, ≈ 40–90 s) and a band in the sky shader (seen only in low, lifted shots). | seasons |
| `cinematic.streakThreshold` | number 1.2–3 | the cinematic look's lens-streak threshold on this level (sunlit snow must not streak). | seasons |
| `foliage.cropAreas` | `[{ x, z, w, h, kind }]` | instanced crops on farmland (`kind`: `wheat`, `stubble`) — one draw call a field. | seasons |

`weather` gains **`frost`**: a clear, cold sky, settled snow, no flakes (sun × 0.8, ambient 1.1, fog
1.4, exposure 0.92, temp −0.22, sat −0.25, rays 0.7, overcast 0.15 — tune under the look). It is not
in the R cycle and only data or the story sets it. `SCRIPT_WEATHERS` gains `frost`.

### 5.3 Object types (catalog `owner: 'evermere'` — covered by this campaign's generator only)

| Type | Placement | Defaults (`opts`) | Built by | Notes |
| --- | --- | --- | --- | --- |
| `belfry` | point | `{ kind: 'town', height: 9, bell: 'bronze', lantern: false, seed: 1 }` | architecture (`Belfry.js`) | kinds `town` (Evermere's square: four bell lanterns as live groups), `shrine` (Blossomwood: timber, vermilion roof), `lighthouse` (Saltcombe: a lantern room, one light descriptor), `abbey` (Amberfield: stone, slate), `citadel` (Rimeholt / the court: the Bell of Rest's ice-bound tower), `hush` (the black Hush Bell on an ice arch). `bell`: `bronze` \| `black`. The bell is a dynamic child that swings when rung (§7.2). Colliders; live. |
| `ship` | point + `rotation` | `{ kind: 'cog', frozen: true, sails: 'furled', seed: 1 }` | architecture (`Ships.js`) | kinds `cog`, `sloop`, `rowboat`; `frozen`: listing in an ice collar while the level is frozen, bobbing after the thaw (reads the thaw field). Decks are walk surfaces at deck height (`walk` rects in the result). Live. |
| `monument` | point | `{ kind: 'grave', text: '', seed: 1 }` | architecture (`Monuments.js`) | kinds `grave`, `statue`, `cairn`, `chime` (a wayside chime: a post and a small bell that rings — §7.2), `brazier` (`opts.fire`: `warm` — a fire, a light descriptor and warmth r 3.5 read by the king's toll; `cold` — cyan cold fire, a light, no warmth; `out` — dark), `lantern` (a hanging bell-lantern, emissive when `opts.lit`, no light: the town belfry's four progress lanterns). Live; relighting is a pair of objects with `when` / `unless`. |
| `smithy` | point + `rotation` | `{ kind: 'forge', seed: 1 }` | architecture (`Smithy.js`) | interior furniture (`interior: true` **and** `owner`): kinds `forge` (brick forge, fire through the flame batch, one light), `anvil`, `bellows`, `mould` (a bell mould), `rack` (tools, the empty fork hook), `bellblank` (a bell on a beam). Live. |

Additions to existing types (optional, never in `defaults`; named values owned in `Owners.js`):

| Type | Field | Values | Owner |
| --- | --- | --- | --- |
| `house` | `opts.icicles` | `true`: cut-out icicles on the eaves (own RNG stream `house:icicles`), shown while frozen (the thaw field) | architecture |
| `crag` / `rock` | `opts.stone` | `ice` (painted ice: vertical fracture planes, internal light streaks, deep teal → pale cyan, a lit rim); `snow` on `rock` only (drifts) | architecture |
| `windmill` | — | sails stopped where the thaw field is frozen; they spin up when it thaws (no data field) | architecture |
| `tree` | `opts.kind` | `blossom` (≈ 70 % white/cream, pinks on the lilac side, §6.2), `maple` (red-orange), `goldbirch` (the birch shape, gold), `snowpine`, `bare` | seasons |
| `npc` | `spec` | `weapon: 'hammer'`; `hat: 'crown'` (+ `hatColor`); `hat: 'hood'` with `hoodTrim` (a fur rim colour); `gear.crest` (`'anchor'` \| `'plain'` \| absent = the wyvern) | hero |

### 5.4 Enemy kinds (`ENEMY_INFO[k]`: `owner: 'evermere'`, `setpiece: true` — the ambient step on these levels)

| Kind | Label | Size | Package | Notes |
| --- | --- | --- | --- | --- |
| `hushguard` | Hushguard | ≈ 2.2 u (humanoid sheet) | foes | the signature foe: iron `#2a3040`, cyan eye slits (emissive); hits on the armour do little until its poise breaks, then the frost core shows for 3 s (vulnerability 1.6) — kill it then or it seals again. Sword-and-shield or halberd. |
| `frostwolf` | Frost Wolf | ≈ 1.1 u tall | foes | slate `#3b4a6b`, dark dorsal stripe; pack circling, pounce, a frost-breath cone. |
| `rimecrow` | Rime Crow | ≈ 0.8 u, flier | foes | wheeling flier, ice-shard spit, a diving peck; the King's eyes (one flies north after every bell — a story beat). |
| `cantor` | Hush Cantor | ≈ 2 u (humanoid) | foes | support: rings a handbell every ≈ 6 s (a 30-frame raise): broken Hushguard within 7 u seal again and take a 4 s ward of −40 %. Fragile; a priority target. |
| `rimehart` | Rimehart, the Stag of the Waking Wood (boss) | ≈ 4 u at the shoulder | guardians | 2 phases (§6.7). |
| `mawkin` | the Harvest Mawkin (boss) | ≈ 5 u | guardians | 3 phases; adds `rimecrow`. |
| `gullet` | Old Gullet, the Thing under the Bay (boss) | a head ≈ 4 u + tentacles | gullet | 3 phases; submerged and guarded between surfacings. |
| `hushedking` | the Hushed King (boss) | ≈ 2.6 u + the Hush Bell | king | 3 phases; adds `hushguard` / `cantor`. |

### 5.5 The hero's kit (`kit: 'bellwarden'`)

Identity: a heavy, poise-breaking fighter who **marks, plants and detonates** — against the
swordmaster's speed, lines and spins. The hammer combo (3 hits, ≈ 25 % longer wind-ups, higher motion
values, double poise damage) leaves a **resonance mark** on the foe (up to 3, small gold rings).

| Skill | Unlock | MP / cooldown | Does |
| --- | --- | --- | --- |
| **Peal** | Lv 3 | 8 / 3 s | a forward cone of sound (r 5, ±35°, poise 60); consumes marks for +50 % each; the tool for cracking the Hushguard's armour |
| **Toll** | Lv 5 | 16 / 9 s | plants a spectral bell ≤ 6 u away for 6 s; it tolls every 1.5 s (a ring r 3.5, mv 0.8, pulls foes 0.6 u in, adds a mark); striking it with the combo tolls it at once; its ring counts as warmth against the Hush Bell (§3) |
| **Carillon** | Lv 8 | 30 / 18 s | super armour; four bells drop around Linnet 12 frames apart on the motif's four notes; the last chord detonates every mark within 8 u and stuns foes that are not bosses; a boss carrying 3 marks takes a poise blow of 300 |

Kit rules live in `PLAYER_KIT_RULES` (`rules.js`) with a per-kit combo; the kit's code is a lazy
module (§6.5); the traveler's and the swordmaster's paths stay byte-identical.

### 5.6 Story commands and names (`SCRIPT_COMMANDS`; foundation parses, owners run)

| Command | Arguments | Does | Waits | Background |
| --- | --- | --- | --- | --- |
| `thaw` | `[<who\|place\|x z>] [<seconds>]` | starts the Thaw front at that point (default: the level's `frost.at`) and runs it over the level in about the seconds given (default by the level's size, ≈ 10–13 s); presence changes made by the story while it runs are staged by the front (a group switches when the front reaches it); on its end — or at once on a skip — the level is in its thawed state if `frost.until` holds, else the front recedes in 1 s (a frost that the story did not release comes back). | no (`wait thaw` waits for the front) | no |
| `time` | `<hour> [<seconds>]` | as before; with seconds the shown hour **glides** there — on fixed-hour levels too (the visible light moves); the level's `states` keep it on arrival / Continue | yes, while gliding | no |
| `toll` | `<belfry or chime id> [<strength>]` | rings that bell: its swing, its toll sound (pitch by kind), an `effect toll` ring at its mouth | no | no |
| `wait` | `thaw` | waits for the running front's end | — | — |

New `EFFECT_NAMES` (owned): `toll` (a gold sound-ring with dark amber core, never additive white),
`thaw` (steam puffs, glints ≤ 1.4 HDR, falling snow clumps), `petals`, `leaves`, `memory` (a soft
white veil of drifting motes for the memory flashes), `crows` (a burst of crows taking flight). New
weather name `frost`. No new pose; no new flash colour.

### 5.7 Names, music and sounds (composer; names synchronous in `AudioSystem.js`, everything else lazy)

Tracks (`MUSIC_TRACKS` + their sections): `hush` (Evermere's frozen night: music box / celesta,
bells; the motif incomplete), `waking` (the Blossomwood), `tides` (Saltcombe), `harvest` (Amberfield),
`rimeholt` (the climb), `hushfight` (battle, with a section per region), `guardian` (the three
guardians, phases), `hushedking` (the final boss, phases, the reconciliation), `firstspring` (the
epilogue: the whole motif, the song). Each region track has a **`frozen`** section (its frozen
arrangement) and its season section, chosen by the level's frost (§7.4). Sounds (`EV_SFX_NAMES`, the
composer may rename before the foundation's stubs are used by content — then never): `bellToll`,
`bellTollBlack`, `chime`-like wayside ring (`waysideChime`), `thawSweep`, `iceCrack`, `iceBreak`,
`drip`, `fallsBreak`, `millStart`, `wolfHowl`, `crowCaw`, `crowFlock`, `gulletRoar`, `tentacleSlam`,
`hammerHit`, `hammerSlam`, `peal`, `tollBell`, `carillon`, `markPop`, `reap`, `hushToll`,
`crownShatter`, `tuningFork`, `memoryChime`, `gullCry`, `windGust`, `braziersLit`; added in the
integration round: `stagBellow` (Rimehart), `motif` (the forge's opening), `bellTollFar` (a Season
Bell far off: the Frost Gate — call it at `BELL_PITCH` and a pan), `hushSeal`, `wolfSnarl`,
`frostBreath`, `shardSpit`, `cantorHush` (the foes). Ambience layers:
`surf` (with gulls), `howl` (a winter wind), `icebed` (crackle and creak). `festival` and `chime`
(Vanquish's / the core's) are taken.

### 5.8 Owners (`src/engine/level/Owners.js`, import-free)

`OWNED.evermere = { types, kinds, effects, weathers, stones, … }` and `ownerOf(family, name)`.
Starfall's, Cinderwatch's, the interiors', the Ferryman's and Vanquish's `coverage()` skip every name
owned by another campaign (code only; their outputs stay byte-identical); the Evermere generator
requires every name it owns. `setpiece` keeps meaning "runs the ambient step"; `owner` decides which
generator covers a name.

## 6. Features per package

### 6.1 The frozen year (thaw)

- **The thaw patch.** A thaw variant of the snow-cover patch with its own program cache key, chained
  **only on levels with `environment.frost`** onto terrain, outer ground, ground-detail fields, roofs,
  **tree canopies and bark, rocks, crags, house walls and props** (snow only on up-facing surfaces;
  elsewhere frost tint and desaturation). Up to 4 thaw rings (the front + ≤ 3 patches) as shared
  uniforms (centre, radius, width). Outside the thawed area: snow `cover` on up-facing surfaces and
  every surface desaturated ≈ 35 % toward a cool luminance — the colour wave is what sells it. The
  front has three zones: a 0.75 u melt edge dithered 4 × 4 at the texel grid (pixel art, like the
  ground frost's newest band), a ≈ 4 u **wet band** (albedo × 0.78, a faint blue sheen), then the
  season fading in over the next 4 u; the radius wobbles ± 1.2 u by angle (fbm); water and streams
  lead by + 3 u.
- **Speed.** ≈ 26 u/s for the first 0.6 s (the shock), then 10 u/s easing to 7 u/s at the far edge
  (≈ 13 s across 120 tiles); the `thaw` seconds scale it.
- **Water.** While frozen, water tiles show **ice** (pale teal `#cfe8f0 → #1e4a66`, crack lines, snow
  specks from world-position noise, no motion, `reflect` ≤ 0.25) through uniforms of the one water
  program (no program added; identical output at ice 0); `ice: true` makes them walkable (walk
  surfaces added at build, removed at the thaw). The front dissolves the ice with the dither and
  fades the flow in. Waterfalls: frozen sheets (private time, ice colours; mist, spray and roar
  gated) that break with a mist burst when the front reaches them.
- **Front life.** Three emitters moved along the visible arc of the front (steam `#eef4f8` alpha ≤
  0.18, glints ≤ 1.4 HDR, falling snow clumps), all warmed at load; one-shot events as it passes:
  a tree's sway pulse with a petal or leaf burst by season, roof snow slides, windmills spinning up,
  ships settling, falls breaking.
- **Weather and light.** `frost` weather (§5.2); the weather blends `frost` → `clear` while the front
  crosses the camera's view (≈ 3 s); Weather owns the snow cover and holds it while a front runs.
- **The level's state.** `environment.frost` and `environment.states` applied at every arrival,
  Continue, travel and build-ahead (the presence key includes them); live story changes blend; the
  `time … <seconds>` glide on fixed-hour levels; the effective environment exposed for the other
  packages (§7.4).
- **Staged presence.** While a front runs, a story change's live-group switches are applied when the
  front reaches each group's bounds (nearest point); colliders and walk rects follow; nav rebuilds by
  rect. No light is added or removed (fades only).
- **Commands**: `thaw`, `time` (glide), `toll` (calls the bell of §7.2 and the composer's sound),
  `wait thaw`.
- **Proofs**: programs at load = after a thaw; no frame gap > 50 ms at the toll or while the front
  runs (alone on the GPU); a Continue after a thaw builds thawed; Emberfall's 57 programs and
  fingerprint and every other shipped level's image identical (no `frost` field → the old path).

### 6.2 Seasons (the look)

- `environment.season` and a lazy **season kit** (`SeasonKit.js` / `SeasonKitParts.js`, loaded by
  `levelNeedsSeasonKit` like the set-piece kit — never the arid kit): textures (`textures/seasons.js`,
  names in `SEASON_TEXTURE_NAMES`): spring young grass and blossom-strewn ground, autumn grass,
  stubble and fallen leaves, warm limestone cliffs and sand for the cove, slate and frosted cobbles,
  snow and ice tops for Rimeholt; trees (§5.3); ground growth (spring flowers incl. pink, wheat and
  stubble crops, autumn litter; new sprite kinds kept out of the hashed baseline); the outer scenery
  per season (forest kinds, ground texture and tints); optional keyframes per season under the
  cinematic look (applied before the level's first frame); the particle presets' tints by season.
- Palettes (paint ramps; shade toward violet, light toward warm): spring sky `#5b8fd8` / horizon
  `#e6eef2`, young grass `#3f7a3a` `#6fae48` `#b4d86a`, blossom `#fff6f2` `#fbe2ea` `#f2bcd6`
  `#d98ab4` shade `#8e4a72`, shrine vermilion `#d2452c`, patina `#4f9c8a`; summer sea `#8ee0d0 →
  #0e4a6e`, cliffs `#d8ccb0 #a89878 #6e6050` (never above `#d8ccb0`), terracotta `#c4573a`; autumn
  wheat `#f2dc96 #d8b456 #a8822e #6a4c22`, canopy `#f6c860 #ec9234 #c8502a #8a2a22 #4a1a22`, cool
  counterweights (abbey stone `#8a94aa`, slate `#3e4a66`); Rimeholt ice `#0e2236 #1c4a68 #3a86a8
  #8fd6ea #e2fbff`, stone `#3a3e50`, aurora `#3fe0a8 #8affd0 #7a5cff` (rose `#c86aff` fringe only),
  cold fire `#7fe0ff`; frozen base snow `#dfe8f4 #b4c4dc #7d8fbe #4b5788`. **Pink rule**: blossom
  ≈ 70 % white/cream; pinks on the lilac side so the grade's orange turn lands on sakura, not salmon.
- **The aurora**: `uAurora` in the sky shader behind a uniform at 0 (other levels bit-identical) and
  a light modulation (hemisphere fill and fog colour) while `aurora` > 0 at night; cold-fire braziers
  as front fill (the moon backlights from the north all night).
- `cinematic.streakThreshold`; `foliage.cropAreas`.
- **Proofs**: every shipped level's image and programs identical; each season under the cinematic
  look at its level's hour, frozen and thawed (the thaw package's patch over the season's art);
  snow's 95th-percentile scene value ≤ 1.5 while lamps stay > 2.5 (no streaks off sunlit snow);
  draw calls at the densest views ≤ 300 with shadows.

### 6.3 Architecture (props)

Belfries (six kinds; each bell a dynamic child that swings, its mouth's position exposed for the
toll ring), ships (frozen / afloat), monuments (graves, statues, cairns, wayside chimes, cold-fire
braziers), the smithy furniture (the forge through the flame batch), icicles, the `ice` stone (crags
— spires and walls of the citadel — and snow drifts on rocks), the windmill's frozen factor. All
builders in the season kit chunk (never the main chunk); no new program at play (Lambert with library
textures; emissive ≤ 0.15 except a lantern's heart); new randomness on new streams; existing
houses, crags, rocks and windmills byte-identical unless the new option is set.

### 6.4 Combat core

- **Lazy enemy packs**: `src/game/combat/packs/index.js` maps an owner to `() => import(...)`;
  `CombatSystem.load` imports the packs whose kinds the level uses, **before** building sheets,
  the FX atlas and brains; a pack registers defs, brains, sheet painters, FX frames (`late: 3`),
  particle presets and its strings. Cinderwatch and Vanquish download none of Evermere's code.
- `def.arena` (the gate's wall colour and frames, the phase emitter — default: today's embers, so
  Cinderwatch and Vanquish are unchanged), `def.adds` as a list `[{ kind, count, level }]` (the old
  single form kept as is), resonance **marks** (enemy status: `HitStatus.mark`, a cap, `e.marks`,
  consumed by the kit; bosses capped), a generic **submerged** state (untargetable, guarded, sprite
  faded — the dragon's flight generalised; the dragon's own path unchanged), a hazard pulse with
  **safe zones** (`ctx.pulse({ at, radius, power, safe: [{x, z, r}] })`, harmful only while engaged,
  nothing in the ambient step), frost marker styles (a cyan / ice telegraph look, a cracking-ice
  lane).
- Every addition default-off: the bot digest `978c16d7`, `party.combat` `f63d48d7`, `party.vq.fight`
  `c690fe24`, `combat.vq.json` unchanged.

### 6.5 The hero (Linnet's kit and the cast's art)

- `bellwarden` per §5.5: `PlayerCombat` gets a kit interface; the bellwarden's skills live in the
  lazy module `combat/kits/bellwarden.js` (loaded with the combat chunk only where
  `playerKit === 'bellwarden'`); `BellwardenFx.js` is a `LookStage` (gold cut-out rings with dark
  amber cores — never additive white on snow; the spectral bells `SpectralBells.js`, 3D, warmed at
  load; one field light + at most one minor, the hit-frame rule of COMBAT_VFX.md §4.8); new FX
  frames `late: 3`; HUD icons and the skill names in en / ja / zh.
- The **hammer**: a new `weapon: 'hammer'` (front, side, back, the drawn weapon in the 12 combat pose
  columns, the rest pose, a glow option), chosen by the kit on combat levels; posed on the festival
  sheet on peaceful levels.
- The cast's art: `hat: 'crown'` (the Hushed King's tall frost crown, `hatColor`), a fur-trimmed hood
  (`hoodTrim`), `gear.crest` (Wenna's door-shield: `anchor` or `plain`). All gated: the 86
  `sprite_art` hashes and the 218 party-sheet hashes unchanged.

### 6.6 The foes

The four kinds of §5.4 as one pack: sheets (dark values against snow: iron, slate, black; warm
telegraphs), brains (reuse neutral brains where it fits — kobold's pack logic for wolves, bat's
flight for crows — with their own looks; the Hushguard's armour/core mechanic and the cantor's
support are new), defs, FX frames, presets, sounds by name, strings.

### 6.7 The guardians, Old Gullet, the King

Every attack ≥ 18 frames of wind-up with a marker; HP from the measured flawless DPS of the party they
face × the target length (§10). Bosses take no control spells beyond COMBAT.md's caps; status caps.

- **Rimehart** (2 phases; Linnet + Corin; 60 s flawless / 90 s careless). Glade with four cherry
  trunks. P1: Antler Charge (a lane tracking 30 f, locked 12 f; into a trunk → stunned 150 f,
  vulnerability 1.5: bait and punish), Antler Sweep (± 70°, r 4), Rear & Stomp (r 3 + a ring). P2
  (55 %): ice crystals on the antlers; Frost Leap (3 circles marching at the player), Blizzard
  Bellow (a cone leaving 3 ice patches for 6 s), the charge twice. At 0: it kneels and thaws free
  (the death is a release — the author's toll cutscene follows).
- **Old Gullet** (3 phases; + Wenna; 80 / 120 s). The body submerged and guarded (core's submerged
  state). P1: a crack line grows and a tentacle slams along it (a lane 2 wide, knockdown); Ice Burst
  circles leave holes for 8 s; after three slams the head surfaces at a gold-glinting hole for 6 s —
  the punish window. P2 (65 %): 4 lasting holes shrink the arena; tentacles sweep (± 120°) from the
  holes; a frost-ink cone (r 7). P3 (30 %): a 6-circle barrage of ice shards; surfacings 5 s (as built: knockdowns ≈ 10 at L7; its telegraphs in the warm `gulletWarm` style on the ice). At 0:
  it sinks back into the deep, freed.
- **The Harvest Mawkin** (3 phases; Linnet, Corin, Wenna; 90 / 140 s). P1: Reap (± 100°, r 5, 40 f);
  Crow Volley (3 lane dives); Furrow Swap (sinks and rises at one of three marks — the gold one real,
  the other two erupt as frost stalks). P2 (60 %): the North Wind — gust lanes west to east (50 f of
  streaming leaves, knockback 4, light damage), crow adds riding the gusts. P3 (25 %): the Reaping —
  frost stalks erupting row by row along the field's furrows; the reap a full 360° (60 f wind-up). At
  0: it collapses into straw and a coat.
- **The Hushed King** (3 phases; the party of four; 120 / 180 s). P1 *the Bellkeeper*: a mirror of
  Linnet's kit in black (Peal cone, a planted black bell whose rings you stand outside, a leap slam).
  P2 (65 %) *the Court*: 2 Hushguard and a cantor join; the Hush Bell tolls every 15 s and a brazier
  dies at each toll (relight them). P3 (30 %) *the Crown*: he rings the Hush Bell himself every 8 s,
  every brazier out — **the only warmth is Linnet's own Toll bell**; after his own Carillon he kneels,
  stunned 4 s, the crown exposed. At 0 the crown shatters; the villager `osmund` takes his place
  (`when: crown-broken`). The King's sheet shows Osmund under the crown (the cast's `crown` hat on
  Osmund's face) so the cutscene reads as one man.
- **The Hush Bell's toll** (king, `HushToll.js`): Rimeholt's and the court's periodic toll through the
  core's pulse with safe zones = lit braziers (`monument kind: brazier`) and Linnet's Toll bell;
  harmless outside a fight; its ring visible (a dark ring from the north) and audible (`hushToll`).

### 6.8 Audio (composer)

- The pack: `EvermereAudio.js` + `src/engine/audio/evermere/` loaded on first use of an Evermere name;
  the shared score kit (ScoreKit, ScoreVoices, RenderKit, MusicRenders) may become a chunk of its own
  shared by both packs (update `tools/check-chunks.mjs` and CLAUDE.md's chunk line); **Vanquish
  downloads none of Evermere's code and Evermere none of Vanquish's scores or recipes**; Vanquish's
  render hashes and `npm run vq:test` unchanged; priming per pack (never render the other's sounds).
- **Bells**: rendered, never live — a long toll family (≈ 20–25 s hum, a **major-tierce** variant for
  the spring/summer bells and the minor for the Hush Bell, a clapper strike, a slight swing
  modulation), handbells (the cantor, Brother Fallow), tubular bells, a melodic `chime` kind that
  counts as a lead for the four-note **motif** (the retrograde in the Hush Bell; the motif complete
  only in `firstspring`). Never retune `toll@<midi>:<decay>` (Vanquish's).
- Tracks (§5.7) under ≤ 16 MiB each and the 32 MiB resident cap (retain only the level's set);
  sounds (§5.7) rendered lazily; ambience layers `surf`, `howl`, `icebed` delegated to the pack (0
  on every other level), the `water` layer scaled down while the water is iced.
- The thaw's sound: the toll; at + 0.25 s a sub-bass swell; a crackle-and-drip bed panned to the
  nearest point of the front; the season's bed (birdsong / surf and gulls / wind in wheat and crows /
  a dawn chorus) fading in over 4 s as the front passes the camera; the music resolving its `frozen`
  section into the season's arrangement with the new bell's note added to the motif.
- Mood as numbers, a critic pass, the QA page alone on the GPU; **say that nobody listened.**

### 6.9 The campaign (authors)

The levels of §3, the story of §2, the cutscenes of §2.6, villagers, chests and waystones, the
region verbs as data, the balance with the probes. One generator (`tools/make-bells-of-evermere.mjs`):
the build tail copied from Vanquish's (normalise → `keyLevel` → strict `checkLevel` with the
generator's own path mask and set-piece colliders → `coverage()` → `checkCampaign` → `--check` or
write); per-level modules export `build(variant) → { raw, … }` and their story text; shot helpers
shared in `common.mjs` (`cu` / `ms` / `low` and a `crane`). Text keys by `keyLevel` / `retagStoryText`
with each file's own seeded mint. The design page `docs/design/campaigns/bells-of-evermere.md` (story,
levels, how it was made, measurements, writing notes for the translators).

## 7. Interfaces between packages

### 7.1 The thaw field (`src/engine/world/ThawField.js`, engine, main chunk, tiny)

```js
thawField.frozen        // boolean: the level is frozen (frost.until does not hold)
thawField.at(x, z)      // 0 = frozen here … 1 = thawed here (the front, the patches)
thawField.version       // bumps whenever the field changes (cheap polling)
thawField.onPass(fn)    // fn(x, z, kind?) when the front crosses a registered point; returns an unsubscribe
thawField.register(x, z, kind) // props that react to the front (trees, roofs, mills, ships, falls); returns an id
```
Written only by the thaw package; read by the props (windmill sails, ships, icicles), the composer
(ambience, `frozen` sections), the seasons package (none expected). On a level without `frost`:
`frozen` false, `at` → 1.

### 7.2 Bells (`PropResult.bell`, collected by World)

A prop result may carry `bell: { ring(power = 1): void, mouth: [x, y, z], kind: string }`; `World`
collects them in `world.bells: Map<objectId, Bell>`. The story's `toll <id>` and the king's toll call
`ring`; the sound is played by the caller (`toll`: by belfry kind — `bellToll`, `bellTollBlack`,
`waysideChime`). Likewise a lit brazier's result may carry `warmth: { at: [x, z], r }`, collected in
`world.warmth` (present groups only) — the Hush Bell's safe zones; combat reads both through the core's
context (`ctx.bells`, `ctx.warmthZones()`).

### 7.3 Hooks in Game / CampaignRuntime (foundation places them, owners fill them)

- `Game._applyLevel` / `CampaignRuntime._enterLevel` / Continue / build-ahead → `applyLevelStates(game,
  level)` (thaw, `src/game/thaw/LevelStates.js`): frost, states, effective environment.
- `StoryRunner` story change → `levelStatesChanged(game)` (thaw) before `World.applyStory`.
- `Game.update` after `weather.update` → `game.season?.update(dt)` (seasons: the aurora's light) —
  created only where `season` or `aurora` is set.
- `World.buildSteps` → the season kit gate (`levelNeedsSeasonKit`).
- `CombatSystem.load` → the enemy packs (core).

### 7.4 The effective environment (thaw → composer, seasons)

`game.envNow` — the level's `environment` with the holding `states` applied (a frozen copy, replaced
on every change; the level data is never mutated); `game.on('env', fn)` when it changes. The music
reads `soundtrackOf(game.envNow, part)` at its five call sites (composer); the `frozen` role section
is chosen while `thawField.frozen` (composer). The aurora and the streak threshold read `envNow`
(seasons).

### 7.5 The combat core (core → hero, foes, guardians, gullet, king)

`registerEnemyPack(owner, loader)`; `def.arena`; `def.adds` list; `HitStatus.mark` + `e.marks` +
`ctx.consumeMarks(e)`; `e.submerged` (+ `ctx.surface(e, at)` / `ctx.submerge(e)`); `ctx.pulse(spec)`
with safe zones; marker styles `frost`, `crack`. The core's brief lists the exact signatures; until
it merges, the foundation's stubs answer with the same names.

### 7.6 Sounds by name

Every package plays sounds by the §5.7 names through the existing calls (`ctx.sfx`, `sfxAt`,
`audio.playSfx`, the story's `sfx`); until the composer merges, the foundation's stubs map each to an
existing sound (no warning). A package that needs a sound not listed sends its name and character to
the composer (report section 2).

## 8. Invariants (every package)

- CLAUDE.md's "Invariants that are easy to break", all of them; and in particular:
- **No shipped level, campaign or generator output changes**; every generator's `--check` passes
  (Vanquish's included), byte for byte.
- **Peaceful levels and the other campaigns do not notice Evermere**: no Evermere chunk, sound,
  sheet, program, DOM node or per-frame work on Emberfall, the Ferryman's Lantern, Open Doors,
  Vanquish, Cinderwatch (Emberfall 57 programs, Cinderwatch 63, Sunhallow 79, the Wyrmspine 75).
- **The game chunk** stays within its budget (`node tools/check-chunks.mjs`; 371.31 of 382.31 kB at
  the start): names synchronous, content lazy. Per-package allowance: foundation ≤ 5 kB, thaw ≤ 3 kB,
  seasons ≤ 1.5 kB, composer ≤ 1.5 kB, everyone else 0.
- **Programs at load = after play** on every Evermere level (the thaw included); no material made after
  the warm-up; lights fixed (12 lamps + 4 VFX lights) — fade, never add; never toggle `light.visible`.
- **Determinism**: new randomness on new seeded streams (`new RNG(hashString('<feature>:' + id))`);
  never `Math.random()`; never draw from an existing stream.
- **Nothing lands in the ambient step**; hazards harm only while engaged; no damage depends on a free
  visual slot.
- **Text**: every word on screen a string key (`t()`) or content translated at display (`loc` /
  `term`); new display names in en / ja / zh at merge (or sent to the lead).
- **Types**: `npm run typecheck` 0 errors in both programs.
- **No fallback or backward compatibility** (CLAUDE.md): new names only, no aliases.

## 9. Limits checked

| Limit | Value | Where |
| --- | --- | --- |
| Level size | 8–128 tiles a side; heights ≤ 35 (17.5 u) | `LevelFormat.js` `MAX_SIZE`, `MAX_LEVEL` |
| Lamps | 12 (fixed pool in campaigns) + 4 combat VFX lights | `World.js`, `VfxLights.js` |
| Draw calls | ≤ ~300 incl. the shadow pass; one 2048² sun shadow map | CLAUDE.md budgets |
| GPU / CPU | ≤ 16 ms / ≤ 8 ms ([the reference hardware](../architecture/PERFORMANCE.md#reference-hardware), 1600 × 900) | CLAUDE.md |
| Big levels | > 64 tiles: batching, 4000 foliage instances a field piece | `LevelLook.js` |
| Sheets | ≤ 4096 px (`MAX_SHEET_PX`); 12 combat pose columns (no 13th) | `MonsterSprites.js`, `CharacterSprites.js` |
| FX | 512 quads, 128 effects, 48 ground markers, 64 projectiles; atlas 1024², next generation `late: 3` | `CombatSystem.js`, `FxSprites.js` |
| Boss adds | today one kind × 6 at level 5 (core widens, §6.4); a boss group 1 | `CombatSystem.js` |
| Party | ≤ 3 members | `PartyRules.js` |
| Story | ≤ 64 story files, 4000 lines a script, `call` depth 8, story-state sampling above 64 states | `StoryFormat.js`, `StoryScript.js`, `StoryStates.js` |
| Sky dragons | ≤ 2 a level (unused here) | COMBAT.md V23 |
| Music | ≤ 16 MiB a track, ≤ 32 MiB resident | `MusicRenders.js` |
| Thaw rings | 1 front + ≤ 3 patches | this contract |
| Level states | ≤ 8 a level | this contract |

## 10. Numeric targets

| What | Target |
| --- | --- |
| Play time | ≈ 60–90 min first play; ≈ 14 min of cutscenes in all |
| Cutscene lengths (reading pace: 0.06 s a character + 0.6 s a line) | opening ≤ 45 s; a region's arrival ≤ 45 s; each toll ≤ 40 s before control returns; a boss intro ≤ 30 s; `the-wish` ≤ 70 s; the crown and the great thaw ≤ 120 s; the epilogue ≤ 120 s (two written silences: the forge's opening and the moment after the crown breaks) |
| Player level | 3 at the start → 5 before Rimehart → 8 in Amberfield → 10 at the King (fixed XP: nothing respawns) |
| Boss fights (flawless / careless) | Rimehart 60 / 90 s; Gullet 80 / 120; the Mawkin 90 / 140; the King 120 / 180 |
| Packs | a pack fight 15–40 s for the party offered; HP lost per region ≈ 1–2 draughts' worth for a careful player |
| Thaw | the front crosses a 120-tile level in ≈ 13 s; 0 programs compiled and no frame gap > 50 ms from the toll to its end |
| Performance | ≤ 300 draw calls at every level's densest view with shadows; GPU ≤ 8 ms aimed (≤ 16 ms hard) |
| Bundle | §8: game chunk within budget; Evermere's own chunks lazy |

## 11. The foundation's stubs (what exists when wave 1 starts)

Every new name runs: the catalog types build placeholders (a tall box with a bell-shaped cone for a
belfry, a hull box for a ship, a slab for a monument, a block for a smithy piece) from the season kit
chunk; `season` / `aurora` / `streakThreshold` / `cropAreas` parse and do nothing; `frost` sets the
snow cover to `cover` while frozen and lets Weather melt it uniformly on release (no rings, no ice);
`states` apply `time` and `weather` at arrival; `thaw` waits its seconds and releases; `time … <s>`
jumps; `toll` plays a sound; the effects reuse existing pools; `frost` weather = snow without flakes;
the enemy pack loads lazily and its kinds borrow existing brains and tinted existing sheets
(`hushguard` → goblin, `frostwolf` → kobold, `rimecrow` → bat, `cantor` → shaman, the bosses → boar /
golem with boss defs); `bellwarden` plays the swordmaster's skills under its own id; the hammer draws
the sword; the new hats and the crest draw the existing ones; the tracks play `emberfall` / `battle`
/ `boss` and the sounds existing ones. The generator writes all eight levels (small, but every exit,
entrance, belfry, chapter, join and boss in place) and a smoke story per level; every level loads
with 0 errors (`sandbox/evermere.smoke.json`). Each stub-era shim is listed with its owner in the
foundation's report and removed when the owner merges.

## 12. Verification each package owes (in its report)

- `npm run typecheck` 0; its own fixture suites `--strict`; the regression list below with numbers;
  programs at load = after play and draw calls / GPU minima at its worst view under the campaign's
  look; the game chunk before / after (`npx vite build --outDir .check/<pkg>-build --emptyOutDir --manifest`,
  never `dist/`; `node tools/check-chunks.mjs --dist=.check/<pkg>-build`); new display names with
  en / ja / zh; doc rows; deviations.
- **Must not change** (each with its command, from TESTING_AND_VERIFICATION.md): every generator's
  `--check` (7 + Evermere's); Emberfall 57 programs and its fingerprint (TASK_PLAYBOOKS §16);
  `combat.peaceful.json`; the bot digest `978c16d7` (`combat.play.fast.json`); `party.combat.json`
  `f63d48d7`; `party.vq.fight.json` `c690fe24`; `sprite_art.combat.json` (86 hashes);
  `party.vq.sheets.json` (218 hashes); `combat.programs.json` (alone; Cinderwatch 63);
  Vanquish's suites (`vanquish.{opening,siege,boss,festival,journey}.json`, `story.cine*.json`,
  `combat.vq.json`, the looks' `.none` suites, `vq_vfx.stack.json`); `fix_siege.determinism.json`
  against a run on master; `npm run vq:test`, `vq_lazy.json`; `npm run story:test`,
  `npm run level:test`, `npm run keys:test`, `npm run i18n:test`, `npm run api:test`;
  `npm run i18n:keys`, `npm run i18n:check -- --strict --complete`; `npm run build`;
  `npm run docs:check`.
- Report: the five sections of CINEMATIC_CAMPAIGNS §3.3, ≤ 1,500 words.

## 13. Deviations

Recorded from the packages' reports, the integration round, the review's triage and its fix round
(the review's decisions D1–D20 and its findings EV-01 – EV-81 — the review itself is not kept
in the repository, so each row below states the decision it records) and the documentation pass, each checked against the code
on master. The combat core's own list is [COMBAT.md §30 E12](COMBAT.md#30-the-bells-of-evermere);
what is still open is in [KNOWN_ISSUES](../ai/KNOWN_ISSUES.md#the-bells-of-evermere) (EVM-nn).

| # | Contract | As built | Why |
| --- | --- | --- | --- |
| 1 | §3 sizes: Evermere ≈ 96 × 88, Amberfield ≈ 112 × 96 | Evermere 92 × 80 (its spring variant the same), Amberfield 104 × 92; the others at their targets (the Blossomwood 88 × 112, Saltcombe 112 × 88, Rimeholt 72 × 120, the Bell Court 56 × 56, the forge 20 × 14) | Density over size (§3): the composed places fit; the dressing pass (row 41) then filled the stretches that read empty |
| 2 | §3 hours: the regions fixed, the epilogue gliding to ≈ 9, Rimeholt's morning "once the crown breaks" | Each region's `states` move the hour a little at its bell — the Blossomwood 7.5 → 9, Saltcombe 10.5 → 11, Amberfield 16.6 → 16.9; the epilogue 6.7 → 7.6; Rimeholt's morning (7.6 h, clear, no aurora, a soft snow 0.35, `firstspring`) holds on `spring-came`, while its packs and scenes go with `crown-broken` (EV-59) | The thawed light reads as the same day moving on; Rimeholt is seen again only in the epilogue (spring's north exit), where the review found it at midnight under the aurora with live Hushguard |
| 3 | §2.6 the toll shot: a crane at pitch ≈ 60, then a landmark south of the belfry | `crane` in `tools/evermere/common.mjs`: pitch 46, distance 50, fov 40 (the court's 48 / 56 through its fog); the landmark at the front's radius at the cut + 27 u — 61–74 u south of the belfries (KNOWN_ISSUES EVM-20) | The foundation's shot helpers set the crane and every framing pass kept it; the first round's landmarks, 45–53 u away, showed the front for 0.7 s of the 3.4 s shot (EV-04) |
| 4 | §2.6 beat 5: the wish "over white" | *Resolved 2026-10-28:* `af-wish` holds the white under both lines (`flash white 0.8 hold` … `flash white 2`), and `memory-in` / `memory-out` hold it under Elin's lines | The story's `flash` had no hold until the polish round added `flash … hold` (EV-32; KNOWN_ISSUES EVM-07, resolved) |
| 5 | §2.6 beat 2: every Hushguard turns its head at the square's bell; Tin never moves | The statue knights, Tin at the door and the grave's armour are villagers of the new behaviour `still` (they stand at home, keep the facing a script gives them, never glance or turn to the player), turned by the scene's script; the pack's Hushguard turn their heads toward Linnet within 12 u (16 u in a scene) — no bell event reaches a brain | `post` villagers glanced about and reverted the turn (the lead's request, `bc5a754`); the beat is the scene's |
| 6 | §2.6 beat 4: Wenna wrenches the harbour office's door off its hinges | Off screen: the two watch from the door's side, then she comes back across the quay with it on her arm (her greatshield); no door prop (D11) | Restaged in data (the review found 9 s parked on Linnet, EV-29); a detachable door piece was left optional |
| 7 | §2.4 Tin "a Hushguard (warden: a belfry halberd)" | A villager drawn by CharacterSprites (≈ 1.75 u) in the new `greathelm` (iron, a T-slit, its eyes glowing `#7fe0ff`) with a spear; the pack's Hushguard is a painted 2.2 u monster sheet (sword and shield, or halberd) | A villager cannot wear a monster sheet; the greathelm gives Tin the Hushguard's empty helm; CharacterSprites has no halberd |
| 8 | §3 one Hush Bell | Two `hush` belfries: Rimeholt's vestibule and the court's north edge | The toll (`HushToll`) runs where a `hush` belfry stands, and Rimeholt's climb needs it |
| 9 | §4 the file map | Beyond it: `packs/evermere/core.js` + `pixel/fx/evCoreFx.js` (the core's part of the pack, loaded by `ENEMY_PACKS.evermere` beside `index.js` and registered first), `packs/evermere/gulletIce.js` (Old Gullet's level system), `src/engine/pixel/CharacterKit.js` (the cast's parts, D2), `tools/evermere/regionDress.mjs` (the regions' dressing, D14); `Water.js` is unchanged — the ice is `ThawKit.patchWater` | The chunk budgets (the CombatSystem chunk's 6 kB, the static download) and one owner for each new file |
| 10 | §4, §6.5 the hero's files | Her eight FX frames are `BellwardenFx.js` `FRAMES`, registered before the atlas by `registerBellFrames` (generation 3), her three presets `BELL_PRESETS` there, her hammer combo and skill tables `kits/bellwarden.js` (`BELL_RULES`) — not `heroFx.js`, `presets/hero.js`, `rules.js`; her three HUD icons stay in the combat chunk (+1.08 kB) | Painted in the combat chunk they broke its budget; painted lazily into a built atlas they broke `sprite_art`'s 86 hashes (COMBAT.md §30 E15, KNOWN_ISSUES EVM-19) |
| 11 | §5.2 `season` gives "the default particle tints"; §6.2 "the particle presets' tints by season" | Not built: the presets keep their colours; the season's petals and leaves come from the front's one-shots and the `petals` / `leaves` effects | Left out by the seasons package |
| 12 | §5.2 `states` fields | `states[].cover` (0–1) added: the snow a thawed level keeps (the court and Rimeholt 0.35 at dawn); the frozen cover set per level (Rimeholt 0.65, the court 0.75) | "Winter put to rest" at the court's dawn (the integration round); the ice and cobbles read under less snow |
| 13 | §5.2 `states[].streaks`; §7.4 "the streak threshold reads `envNow`" | A state's `streaks` is applied by `applyStateLook` (`CinematicLook.js`, on `game.on('env')`) at an arrival and on a live change, and the combat look's baseline follows (2026-10-28; Rimeholt's epilogue morning sets 0.6); states set no threshold — it stays the level's | The per-level threshold was enough for every view; the live path was wired in the polish round (KNOWN_ISSUES EVM-24, resolved) |
| 14 | §5.2 "the hour glides only through `time … <s>`, else it is set at the end of the run" | A state's hour glides over a running front's remaining run (≥ 3 s), else over 1.5 s after the run that held it, or over 2 s at once when no run holds the player; `time <h> <s>` glides on its own and waits | A jump at a run's end read as a cut; the light moves with the front (the thaw package) |
| 15 | §5.2 geometry fields (no limits given) | `frost.at` and patch centres within [0, `MAX_SIZE`]; `cropAreas` ≤ 32, inside the map, clipped, ≤ 24,000 plants a level; `cropAreas` alone loads the season kit (EV-15, EV-25) | A hostile `frost.at` or crop area could hang the page; a level with crops and no season failed to start |
| 16 | §5.3 `monument` defaults `{ kind: 'grave', text: '', seed: 1 }` | No `text`: a monument's words come from an event | The foundation dropped it: text lives where it is keyed |
| 17 | §5.3 the town belfry's four lanterns "as live groups"; `chime` "a post and a small bell"; `lantern` "a hanging bell-lantern" | `belfry` and `monument` take no rotation: the four progress lanterns are `monument` `lantern`s at `TOWN_LANTERN_SOCKETS` — (−3.4, +2.4), (−2.0, +3.4), (+2.0, +3.4), (+3.4, +2.4) from the belfry; a chime is a symmetric lacquered gate with a hand-bell, a lantern an iron gate with its lantern; their count read by framing (D20) | Symmetric pieces read from every side without a rotation; a lantern in each chamber arch was left optional |
| 18 | §5.3 ship decks "`walk` rects in the result" | `walkRects` that follow the hull's pose every frame (heave, list, the bob after the thaw) and a gangplank down the +X side; the level checks take the decks unposed (`shipWalkRects`, KNOWN_ISSUES EVM-22) | The decks move with the ship |
| 19 | §5.3, §6.3 the belfries | No lighthouse beam card (optional); icicles on eaves only. Since 2026-10-28 the Hush Bell's ice arch sublimates too on a frozen level (its black bell settles on the ground) and a `black` bell tolls black on any kind (KNOWN_ISSUES EVM-26, resolved) | The architecture package's scope |
| 20 | §5.3 npc `spec`; §6.7 "the King's sheet shows Osmund under the crown (the cast's `crown` hat)" | Also `hat: 'greathelm'` and `gear.hammerGlow`; `crown` is drawn but no shipped data uses it: the King has his own painted rig (64 × 64 frames, a 3D rig projected into three views) with its crown, its breaking and his uncrowned kneel | Painted, the crown reads at the boss's size and shatters on the kill frame |
| 21 | §5.4 `frostwolf` slate `#3b4a6b`, a dark dorsal stripe | A pale frost wolf (`#dfe8f4` / `#b4c4dc` / `#7d8fbe`, a dark muzzle and brows) | The slate wolf went near black at night (EV-46) |
| 22 | §5.4 (not listed) | `tentacle`, Old Gullet's add-only kind (100 HP, anchored, no XP), in no catalog list: no `Owners.js` entry, no coverage | The arms are foes the party cuts |
| 23 | §5.6 `toll` "its toll sound (pitch by kind)"; §5.7 `bellTollFar` "at `BELL_PITCH` and a pan" | *Resolved 2026-10-28:* `toll` plays a belfry at its kind's `BELL_PITCH` and a chime at `CHIME_PITCH` by its order among the level's chimes, and the story's `sfx … pitch … pan` places the Frost Gate's three far tolls (west, south, east) | Not wired between the story and the audio pack until the polish round (KNOWN_ISSUES EVM-09, EVM-10, resolved) |
| 24 | §5.7 the tracks join `MUSIC_TRACKS`; the sounds | Their own list `EV_MUSIC_TRACKS` (`MUSIC_TRACKS` unchanged); 36 `EV_SFX_NAMES` (the 28 and the integration round's 8); no handbell sound (the cantor rings `waysideChime` × 0.75); `hushedking` starts in its `rest` section; two titles changed ('Grief of the Bell-Founder', 'The First Morning of the Year'); the shared kit (`vanquish/*`) gained additive options | `vq_audio` asserts that `MUSIC_TRACKS.slice(3)` is Vanquish's six; the reconciliation's cue lands on `rest`; the titles clashed with the boss's label; Vanquish's 13 section hashes are unchanged |
| 25 | §5.8 `OWNED.evermere = { types, kinds, effects, weathers, stones, … }`; the Ferryman's coverage skips owned names | Also `treeKinds` (the five season kinds) and `behaviours` (`still`); Starfall's, Cinderwatch's, the interiors' and Vanquish's skip through `ownerOf`; the Ferryman's `coverage()` has no filter | It covers only campaign and story names, none owned |
| 26 | §6.1 the front's look and life | The edge wobbles by world-position noise (its fingers stay on the ground as the ring passes), not by angle; its life is bursts at fixed rates into primed pools along the visible arc, not three moving emitters; one-shots only within 34 u of the camera | Cheaper, and the ground pattern does not swim |
| 27 | §6.1 staged presence "when the front reaches each group's bounds" | On a level with `frost` a story group whose `when` / `unless` reads a name of `frost.until` is keyed by an 8-u cell too, so the front switches it cell by cell (D1; no draw call added); villagers and foes go through `game.thaw.gate`; a release set during a cutscene waits until a `thaw` starts or the run ends (the order of `set` and `thaw` does not matter) | A group's whole box switched at once (EV-04) |
| 28 | §6.2 the aurora; the summer coast | The aurora's light also tints the moonlight (0.3); its band shows only in low, lifted shots (pitch ≈ 4, fov 50–56, lift 22–24); summer headlands rise only where the map's north, east or west edge is water | The seasons package's tuning ([SEASONS_LOOK.md §8](../design/SEASONS_LOOK.md#8-the-aurora)) |
| 29 | §6.4, §7.5 the combat core | COMBAT.md §30 E12's five (an arena's `outline` is a marker style; the pulse hits at once, its warning the caller's; without the pack `pulse` and `submerge` do nothing and marks are not drawn; the core's part loads beside the pack's index; a release keeps the kill's hit-stop, slow motion and shake); `ctx.surface(e, x, z)`, not `(e, at)`; added: `registerSystem`, `registerMarkerStyles`, `def.victory` (with `results: false`, E14), `def.release` / `ctx.release`, `ctx.setFlag` | One GroundMarkers program; the CombatSystem chunk's 6 kB; the bosses are released, their falls carried on by scenes |
| 30 | §6.4 "every addition default-off"; §8 the other campaigns do not notice Evermere | One core rule reaches every campaign (D4): a boss whose arena waits for the player counts toward engagement only within `ENGAGE.range` (16 u) — on Vanquish, while Vorthrax's arena waits, the sky dragon's volleys harm the party only within 16 u of him (before: anywhere) | An intro fired with the player outside kept combat engaged for ever: waystones silent, battle music (EV-17); the bot's `978c16d7` and the party digests unchanged ([COMBAT.md §30 E13](COMBAT.md#30-the-bells-of-evermere), [KNOWN_ISSUES VQ-36](../ai/KNOWN_ISSUES.md#set-pieces--vanquish-the-evil-dragon)) |
| 31 | §6.4 frost marker styles; §6.6 warm telegraphs | The four foes keep the warm `enemy` style; Old Gullet draws its own `gulletWarm` on the bay ice (D15, E16); Rimehart, the Mawkin and the King use `frost` / `crack` | On pale ice the cyan fill vanished (EV-22) |
| 32 | §6.7 Rimehart "at 0 it kneels and thaws free"; the Mawkin's coat | Rimehart rises when the front's melt edge reaches it (`thawField.reached`), not at a field value; the Mawkin's straw heap stays until the thaw reaches it; drops `maxHp` and `attack`; the Mawkin's crows at level 8 | The release reads as the Thaw's |
| 33 | §6.7 Old Gullet "after three slams the head surfaces" | After three pains — slams or arms cut (two in phase 3) — or 14 s under; a slammed arm lies 90 f to be cut; foes in a hole are pushed out and chilled, not hurt; HP 2200 (2000 until the companions pressed its windows, 2026-10-28) | The party can force the surfacing; a knocked-down player can still punish; a brain cannot hurt foes |
| 34 | §6.7 the King's moves; the toll's rhythm | Added Hammer Sweep (P1) and Rime Lane (P2); the toll's period counts from a toll's end (in P3 landing to landing ≈ 10–10.5 s, longer than the Toll's 9 s cooldown); held in P1; in P2 the lit brazier nearest the player dies 0.5 s after a landing; his black bells are cut-out quads, not `SpectralBells` | A punish for his side and a lane for the court; Linnet's own bell can cover every phase-3 toll |
| 35 | §7.1 props `register` with the thaw field and listen with `onPass` | No prop registers: the props poll `at`; the thaw runtime registers its own points (trees, roofs, frozen falls, ice) for its one-shots, and nothing subscribes through `onPass`; more members (`active`, `rings`, `melt`, `ice`, `front`, `inside`, `reached`, `nearest`, `pass`, `reset`) | Polling a number is cheaper than a callback per prop |
| 36 | §7.2 `world.bells` / `world.warmth` "collected"; `ctx.warmthZones()` the braziers | Getters that build a fresh Map / list on each read, from the present groups only; the warmth zones also hold the combat's own discs (`sys.addWarmth`: the Toll bell) | A relit or doused brazier counts at once |
| 37 | §8 the game chunk's allowances; §10 the bundle | The game chunk is 358.77 kB (≤ 382.31; −8.54 vs `5f1528d`; 358.74 after the polish round, 358.34 before it), and game.html's whole static JavaScript is budgeted too: 1,694.35 kB in 12 files (1,694.32 after the polish round, 1,693.92 before it; 2026-10-28) against 1,671.39 (`1ca3898`) + 25 (D2, `node tools/check-chunks.mjs`); the seasons' gated code and the cast's parts (`CharacterKit.js`) moved behind lazy loaders | Shared modules moving between chunks shrank the game chunk while the static download grew 28.4 kB (EV-24; KNOWN_ISSUES EVM-18) |
| 38 | §8 "new display names in en / ja / zh at merge" | The UI strings at merge; the content — 630 units and 90 terms a language — translated after the fix round (D3, `f3efc18`; the names in [I18N_GLOSSARY §3.15](../specs/I18N_GLOSSARY.md#315-the-bells-of-evermere) / [§4.15](../specs/I18N_GLOSSARY.md#415-the-bells-of-evermere)); `i18n:check --complete` now fails on a shipped campaign without a table in a language (EV-55) | The fix round still changed lines; one translation pass after it |
| 39 | §5.1, §2.4 the formats (none planned) | A story actor takes `spec`, sheet fields over its preset (young Linnet, D5); a start preset takes `progress: { level, potions? }` (D6) | Young Linnet spoke the wish with Dilly's face (EV-31); the debug presets started at level 3 (EV-42) |
| 40 | — (the overlays) | No chapter banner within 20 s of a story title card — it waits, it is not dropped (`CHAPTER_AFTER_CARD_MS`); the same story sound asked twice within 50 ms plays once (D17); the optional journey probe (no toast or banner over a main-lane line) was not added | Banners and stacked sounds over the tolls' cards and lines (EV-41) |
| 41 | §2.6, §3 framing and density | Only the shots the review named were reframed (D13: its other close-ups under 3.6 u stand); a dressing pass brought every level to ≥ 3 props per 100 walkable tiles — the hub 3.11, spring 3.02, the regions ≥ 3.2, Rimeholt 3.08, the court 3.17 — under the north-camera rule (D14); the shared tilt-shift kept (D16); the lanterns read by framing (D20). The fix round of 2026-10-28 reframed what a fresh-eyes review and a lens-to-head raycast probe found hidden or out of frame — the epilogue's handover and grave, the end card, the knights' turns, the Bell of Rest and Tin's fall, Rimeholt's last waystone and Long Stair, the Blossomwood's stag scene — and moved what broke a read: the Door Wardens apart, an aisle through the Reeve's Farm orchard, the Harbour Basin over Old Gullet's whole arena, the gate yard's melt edge (KNOWN_ISSUES EVM-35 – EVM-37; left open: EVM-38, EVM-39; the design page's [regions and finale](../design/campaigns/bells-of-evermere.md#the-regions-and-the-finale)) | The triage's decisions (D13, D14, D16); the fix round's review of the screenshots |
| 42 | §3 the Frost Gate "shatters in a cutscene" | Its arch goes with the third toll (ice rubble beside the road, EV-10); its ice and spires stand until the epilogue's front melts them (`unless: spring-came`, D18) | The gate stood whole in spring (EV-10) |
| 43 | §10 a pack fight 15–40 s (the review measured wolf packs at 40–144 s) | Wolf packs' medians 13–38 s with no stat change: a wolf whose target is cut off comes round by the walk grid or gives up (D19); the other packs 15–19 s with her skills, ≤ 38 % HP lost | The slog was a stalemate at cliff feet and streams, not the stats |
| 44 | §10 Lv 10 at the King | The path's fights reach Lv 10 in Rimeholt, before the King (`sandbox/king.xp.json`, 2026-10-28; no reward changed); the journey suite reaches only Lv 9, its hooks skipping Rimehart, Amberfield's mills and the Mawkin; the presets put the court at 10 (D6) | No human measured (KNOWN_ISSUES EVM-03) |
| 45 | §10 boss fights (flawless / careless): Rimehart 60 / 90 s, Old Gullet 80 / 120, the Mawkin 90 / 140, the King 120 / 180 | On the real kit, fixed step: Rimehart 58–61 / 75 s; Old Gullet (2200 HP, the companions pressing its windows, on its arena; exact replays since 2026-10-28, each fight Old Gullet's alone) 74.2 / 74.1 / 82.6 (mean 77.0; seeds 1–10 74.1–89.7, mean 79.4, sd 4.7; the bay's probe 80.7–84.0) / 81.5–93.0 s, 3 of 3 careless runs won (seeds 4–6 too, 72.0–83.3 s); the Mawkin 86.1–93.9 / 103.1–114.4 s; the King 102.2–108.8 (mean 105.8) / 116–146 s | The careless bot never dodges but drinks its draughts, and wins sooner than the targets assumed; no human measured (EVM-03) |
| 46 | §1, §10 play time 60–90 min, cutscenes ≈ 14 min, each toll ≤ 40 s | Not measured whole: the lead's scenes ≈ 4.7 min, the epilogue 98 s, the crown and the great thaw 75 s, every arrival and boss intro within its budget; Amberfield's toll with its choice 48 s (wave 1: the choice can repeat) | No human play-through (EVM-03) |
| 47 | §6.1, §10 the thaw's timing and the performance | The front crosses the 104-deep fixture in 12.6 s; "no frame gap > 50 ms" holds for its first run alone (max 20.7 ms); no GPU ms on any level; at most 171 draw calls at the densest views (Amberfield thawed, wave 1); programs at load = after on every level | The GPU was shared in every run (KNOWN_ISSUES EVM-02) |
| 48 | §6.7 Old Gullet (nothing on the companions) | The companions read its arena through the boss's hints (`allyHints`: the holes that hurt, its telegraphs, the glinting hole), which `MemberCombat` reads only in that boss's own fight (2026-10-28) | Wenna spent its punish windows stepping into holes; no other fight changes (KNOWN_ISSUES EVM-06, resolved; PARTY-19) |
| 49 | §5.4 the foes' colours: the Hushguard's dark iron `#2a3040`, a near-black crow, the cantor's robe `#2e2a44` | The Hushguard's iron `#505c7a`, the crow slate-violet `#584e72`, the cantor's robe `#5e5688`, the wolf's stripe a value lighter (2026-10-28) | They read near black at night (KNOWN_ISSUES EVM-05, resolved) |

## 14. Where each part is documented now

| Part | Document |
| --- | --- |
| The campaign: story, levels, scenes, rewards, checks, measurements, writing and the translators' notes, how to change it | [design/campaigns/bells-of-evermere.md](../design/campaigns/bells-of-evermere.md) |
| `campaign.json` `player.kit: 'bellwarden'`, a preset's `progress`, actors' `spec`, the chapter banner after a card, the frost and states at every arrival, the generator as a template | [specs/CAMPAIGN_FORMAT.md §2](../specs/CAMPAIGN_FORMAT.md#2-campaignjson), [§5](../specs/CAMPAIGN_FORMAT.md#5-story-flags-conditions-chapters), [§6.4](../specs/CAMPAIGN_FORMAT.md#64-entering-a-level), [§10](../specs/CAMPAIGN_FORMAT.md#10-making-a-campaign) |
| The level fields `season`, `frost`, `states`, `aurora`, `cinematic.streakThreshold`, `foliage.cropAreas`; the weather `frost` | [specs/LEVEL_FORMAT.md §9.1, §9.2](../specs/LEVEL_FORMAT.md#92-optional-fields); the editor: [contracts/LEVEL_EDITOR.md §1](LEVEL_EDITOR.md#1-level-format-v1--srcenginelevellevelformatjs-written-use-it), [§6](LEVEL_EDITOR.md#6-editor-architecture--editorhtml-srceditor), [architecture/EDITOR.md §10](../architecture/EDITOR.md#10-how-the-editor-stays-in-sync-with-the-game) |
| The object types (`belfry`, `ship`, `monument`, `smithy`), the additions (icicles, the `ice` / `snow` stones, the season tree kinds, the npc `spec` parts), the behaviour `still`, the light priorities, `Owners.js` | [specs/OBJECT_CATALOG.md](../specs/OBJECT_CATALOG.md#the-bells-of-evermere) (and [§14](../specs/OBJECT_CATALOG.md#14-npc-actions-behaviours-and-scripts), [§15](../specs/OBJECT_CATALOG.md#15-extending-the-catalog)); [contracts/LEVEL_EDITOR.md §2](LEVEL_EDITOR.md#2-object-catalog--srcenginelevelobjectcatalogjs-written-use-it); [architecture/modules/level.md](../architecture/modules/level.md) |
| The Thaw (the thaw field, the patch, the front, the ice, the falls, the level states, staging by cells) | [architecture/GAME.md §3.14](../architecture/GAME.md#314-the-frozen-year-the-seasons-and-the-bells), [§4.9](../architecture/GAME.md#49-live-story-groups-in-the-levels-batches); [architecture/modules/world.md §4.6](../architecture/modules/world.md#46-bells-the-thaw-field-and-the-season-kit-the-bells-of-evermere); [RENDER_PIPELINE.md §4](../architecture/RENDER_PIPELINE.md#4-materials-and-shader-patches); recipe [TASK_PLAYBOOKS §32](../ai/TASK_PLAYBOOKS.md#32-add-a-frost-level-and-a-toll) |
| The seasons' look (textures, trees, ground growth, crops, scenery, keyframes, the aurora) | [design/SEASONS_LOOK.md](../design/SEASONS_LOOK.md); [modules/lighting.md §3.4, §5](../architecture/modules/lighting.md#5-sky); [modules/pixel.md §6.2](../architecture/modules/pixel.md#62-season-ground-sprites-season_sprites); recipe [TASK_PLAYBOOKS §33](../ai/TASK_PLAYBOOKS.md#33-add-a-season-look) |
| The props (belfries and their bells, ships, monuments, the smithy) and the season kit | [modules/world.md §4.2, §4.6](../architecture/modules/world.md#42-factory-methods); [ARCHITECTURE.md §4.10](../../ARCHITECTURE.md#410-the-bells-of-evermere-additions-2026-10-22-additive) |
| The combat core (lazy packs, level systems, arenas, adds, marks, submerged, the pulse, warmth, victory and release) | [COMBAT.md §30 E1–E16](COMBAT.md#30-the-bells-of-evermere) |
| The enemy pack, the four foes, the four bosses, the Hush Bell's toll | [COMBAT.md §30.17](COMBAT.md#3017-the-pack-and-its-foes), [§30.18](COMBAT.md#3018-the-bosses), [§30.19](COMBAT.md#3019-the-hush-bells-toll); their sheets and frames [modules/pixel.md §5.5, §5.6](../architecture/modules/pixel.md#56-fx-atlas-createfxatlas); presets and markers [modules/fx.md §9.2, §9.4](../architecture/modules/fx.md#94-the-packages-presets-fxpresetsjs); recipe [TASK_PLAYBOOKS §34](../ai/TASK_PLAYBOOKS.md#34-add-an-enemy-pack) |
| The bellwarden (the kit, its look, the spectral bells, the hammer and the cast's parts, the controls) | [COMBAT.md §30.20](COMBAT.md#3020-the-bellwarden-kit); [modules/fx.md §9.10](../architecture/modules/fx.md#910-spectralbells); [design/COMBAT_VFX.md §10.8](../design/COMBAT_VFX.md#108-linnet-the-bellwarden-the-bells-of-evermere); [modules/pixel.md §5.1](../architecture/modules/pixel.md#51-createcharactersheetspec---opts----spritesheet); [specs/INPUT_AND_CONTROLS.md §9.1, §9.2](../specs/INPUT_AND_CONTROLS.md#91-combat-actions); recipe [TASK_PLAYBOOKS §35](../ai/TASK_PLAYBOOKS.md#35-add-a-player-kit-module) |
| The companions (Corin, Wenna, Tin) | [specs/PARTY.md §13](../specs/PARTY.md#13-the-companions-of-the-bells-of-evermere) |
| The audio (the pack, the shared score kit, the tracks and bells, the sounds, the ambience and the frozen-year director, its QA) | [modules/audio.md §4.3](../architecture/modules/audio.md#43-the-bells-of-evermeres-sound-effects-ev_sfx_names), [§6.6](../architecture/modules/audio.md#66-the-bells-of-evermeres-tracks-and-bells-evermerescoresjs-evermerebellsjs), [§7](../architecture/modules/audio.md#7-testing-and-offline-rendering) |
| The story commands (`thaw`, `toll`, the `time` glide, `wait thaw`, the six effects, `weather frost`) and the checks of the thaw and the toll | [specs/STORY_SCRIPT.md §5](../specs/STORY_SCRIPT.md#5-commands), [§9.5](../specs/STORY_SCRIPT.md#95-objects-that-come-and-go), [§9.6](../specs/STORY_SCRIPT.md#96-the-day-time-and-rest), [§10](../specs/STORY_SCRIPT.md#10-checks-the-editor-tests) |
| The generator (`tools/make-bells-of-evermere.mjs`, `tools/evermere/*.mjs`) | [specs/CAMPAIGN_FORMAT.md §10](../specs/CAMPAIGN_FORMAT.md#10-making-a-campaign); [modules/level.md §11](../architecture/modules/level.md#11-sandbox-pages-and-checks); [TASK_PLAYBOOKS §32](../ai/TASK_PLAYBOOKS.md#32-add-a-frost-level-and-a-toll); the commands in [CLAUDE.md](../../CLAUDE.md#commands) |
| Every scripted check and its query; the checks outside the browser; the checklist | [development/TESTING_AND_VERIFICATION.md §8.2.2](../development/TESTING_AND_VERIFICATION.md#822-the-bells-of-evermere), [§8.3](../development/TESTING_AND_VERIFICATION.md#83-checks-outside-the-browser), [§12](../development/TESTING_AND_VERIFICATION.md#12-pre-commit-verification-checklist) |
| Hooks for scripts (`envNow`, `thaw`, `levelStates`, `season`, `world.bells`, the combat members, the sandbox helpers) | [specs/AUTOMATION_API.md §3.9](../specs/AUTOMATION_API.md#39-the-frozen-year-and-the-bells-the-bells-of-evermere), [§3.4](../specs/AUTOMATION_API.md#34-window__gamecombat-combat-levels-only), [§7](../specs/AUTOMATION_API.md#7-sandbox-hooks) |
| The performance and the bundle | [architecture/PERFORMANCE.md §2.9](../architecture/PERFORMANCE.md#29-the-bells-of-evermere); the invariants in [CLAUDE.md](../../CLAUDE.md#invariants-that-are-easy-to-break) |
| What is still open, and the traps the build hit | [ai/KNOWN_ISSUES.md](../ai/KNOWN_ISSUES.md#the-bells-of-evermere) (EVM-01 –), VQ-36, VQ-37 |
| The decisions (and the review's D1–D20) | This contract: §4 – §8 and §13, each departure with its reason |
| The lessons for the next campaign | [ai/CINEMATIC_CAMPAIGNS.md §3.11](../ai/CINEMATIC_CAMPAIGNS.md#311-a-second-campaign-on-the-same-plan-the-bells-of-evermere) |
| The translations: the names in Japanese and Chinese, the tables | [specs/I18N_GLOSSARY.md §3.15](../specs/I18N_GLOSSARY.md#315-the-bells-of-evermere), [§4.15](../specs/I18N_GLOSSARY.md#415-the-bells-of-evermere); [specs/I18N.md](../specs/I18N.md) |
| For players | [README.md](../../README.md#features) (features, [controls](../../README.md#controls)); [features/FEATURES.md](../features/FEATURES.md#the-frozen-year--the-bells-of-evermere); [user/PLAYING_THE_GAME.md §16.7](../user/PLAYING_THE_GAME.md#167-the-bells-of-evermere) |
| For agents | [CLAUDE.md](../../CLAUDE.md#architecture) (the campaign, its systems, its invariants); [ai/AGENT_ONBOARDING.md §1](../ai/AGENT_ONBOARDING.md#1-what-luminati-is); the terms in [GLOSSARY.md](../GLOSSARY.md) |
