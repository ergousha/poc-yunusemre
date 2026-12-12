# The Bells of Evermere — a tale of the year that stopped

The design document of **The Bells of Evermere**, the second cinematic campaign: seven winters ago the
bells of the valley of Evermere fell silent and the year stopped turning; Linnet Halloway, a
bell-founder's apprentice of seventeen, takes up her grandfather's hammer to ring the four Season
Bells again — and finds out who stopped them, and why. Its signature is **the Thaw**: each region is
frozen until its bell rings, and then a melt front rolls out from the belfry across the whole level,
live, toward the camera. Eight level files (one a room, one a chapter variant), six chapters, four
bosses, a companion per chapter, every cutscene directed. It is **generated** by a deterministic
script, one module per level, that checks every level strictly and the whole campaign before it
writes.

| | |
| --- | --- |
| **Audience** | Designers and AI agents working on the campaign; the packages that build its art, foes, bosses, hero, music and the Thaw; translators; anyone testing the story. |
| **Source of truth** | [`tools/make-bells-of-evermere.mjs`](../../../tools/make-bells-of-evermere.mjs) (the build tail, `coverage()`) and its modules in [`tools/evermere/`](../../../tools/evermere/common.mjs) (`common.mjs`: the legend, helpers, shots, the cast, flags, chapters, `campaign.json`, `story/main.json`'s common part, `story/shared.story`; one module per level with its own story file) — edit these; [`public/campaigns/bells-of-evermere/`](../../../public/campaigns/bells-of-evermere/campaign.json) is their output — never hand-edit |
| **Related docs** | [The build contract](../../contracts/EVERMERE_CAMPAIGN.md) (§2 is the story bible) · [Campaign format](../../specs/CAMPAIGN_FORMAT.md) · [Story scripts](../../specs/STORY_SCRIPT.md) · [Party](../../specs/PARTY.md) · [Building a cinematic campaign](../../ai/CINEMATIC_CAMPAIGNS.md) · the first cinematic campaign: [Vanquish the Evil Dragon](vanquish-the-evil-dragon.md) |

```bash
node tools/make-bells-of-evermere.mjs                 # regenerate (≈ 7 s); refuses to write on any error
node tools/make-bells-of-evermere.mjs --check         # write nothing; exit 1 unless all 19 files match byte for byte
node tools/make-bells-of-evermere.mjs --out=<dir>     # write the campaign elsewhere (a dry run)
node tools/make-bells-of-evermere.mjs --notes         # what each level module leaves to its author
node tools/make-bells-of-evermere.mjs --ascii=evermere --out=.check/ev   # print a level's tiles and heights
npm run level:check -- --campaign=bells-of-evermere
```

Play it: `game.html?campaign=bells-of-evermere` (`&new=1` starts over, `&autostart=1` skips the
title). Start presets (`&new=1&story=<preset>`): `waking` (the Blossomwood's entry), `tides`
(Saltcombe), `harvest` (Amberfield), `rest` (Rimeholt), `court` (the Bell Court), `spring` (the
epilogue), and the hub between the chapters — `hub-tides` (back from the Blossomwood), `hub-harvest`
(back from Saltcombe), `hub-rest` (back from Amberfield: the Frost Gate). A preset sets flags,
items, quests and the combat level the real journey reaches there (`progress`: `waking` 3, `tides`
and `hub-tides` 6, `harvest` and `hub-harvest` 8, `rest`, `court`, `spring` and `hub-rest` 10 — the
shared presets' from `PRESET_PROGRESS` in `common.mjs`, set by the generator; the regions' finer
presets carry their own); the `rally-*` events join the companions on arrival.

## Checks

Each passes `--strict` (`--wait=0 --fps=0 --width=1280 --height=720`); helpers in
[`sandbox/evermere_story.js`](../../../sandbox/evermere_story.js) (`window.EV`, the foundation's) and
[`sandbox/evermere_lead.js`](../../../sandbox/evermere_lead.js) (`window.EVL`: frames recorded per
rendered frame, reading pace, framing, the opening on black, lines over a parked camera, the card
beside its subject, screen projections against the dialog and the end card, a villager's sprite row,
the lens streaks' added light against the look's own, the toasts shown).

| Script | Query | What it asserts |
| --- | --- | --- |
| [`evermere.smoke.json`](../../../sandbox/evermere.smoke.json) | `campaign=bells-of-evermere&autostart=1&new=1` | every level visited (a new journey, then each preset), 0 story errors, the companions the rallies owe, programs at load = after a second look |
| [`evermere.opening.json`](../../../sandbox/evermere.opening.json) | `campaign=bells-of-evermere&new=1` (the title) | the opening on black from the title: no frame of play uncovered before the cold open fades in, none between the cold open and the forge's fade in, no banner; no music through the cold open and the forge (a written silence); the strike framed close; the title card beside the bell blank (below its band the whole time it shows); the song, Dilly, Linnet's answer; no line over a parked camera; the clues; the first step out (H1, "Night, Tin." with the lens streaks at most a tenth of the look's own and none across her head, Tin not turning); the hub's music after it; programs |
| [`evermere.hub.json`](../../../sandbox/evermere.hub.json) | `campaign=bells-of-evermere&autostart=1&new=1`, then `…&story=hub-tides`, `hub-harvest`, `hub-rest` | the square's bell: the bell from below at its toll (0.4 s after it rings), each knight seen still from its side, then turning its head to the lens (the sprite row a profile, then a front view), Tin's one step, the raid of three and its keys hinted once (J / K / L); the set-out (every speaker filmed, the townsfolk pinned to their marks; `set-out`, the quests with one toast each, chapter `waking`); the grave (Linnet kneeling in frame above the dialog); the first lantern lit and in frame and the drift gone (`hub-tides`), Dilly's souvenir, the south road through the real exit; the second lantern, Wenna breaking the ice shove, the knight gone from the door, the east road; the Frost Gate on black (no frame before its fade in, no banner), standing until the third toll, the three tolls framed on the roads' signposts, the arch gone and its rubble there after, the party's lines with no lens streak across a face, Tin's note, the north road; programs at every stop |
| [`evermere.spring.json`](../../../sandbox/evermere.spring.json) | `…&story=spring` (run also with `--lang=ja` and `--lang=zh`, and at 1920 × 1080 and 1024 × 768; language-neutral since 2026-10-28: each line found by its English and compared as the page shows it, the fork by its item id) | the epilogue on black at dawn (6.7); the great Thaw (`spring-came`), the hour gliding to 7.6, the sky clear, the card *Day One* clear of the belfry, the town out of doors, the board turned over; the gate's ice standing at the frozen dawn and gone with the front as it reaches each piece; the companions at their marks for Osmund's two-shot; the payoffs (Dilly's crown closes her quest); the grave (the helm above the dialog for its whole line; Linnet and Osmund kneeling, both in frame at "…Morning, Tin."); the fifth toll: the fork given after Osmund's last line (no toast over it), the bell, Dilly's song sung to the lens, Corin, Wenna's receipt torn up, the year's quest done, the ending `first-spring` and its end card clear of the tower, at once and turning (screenshots for readability in three languages) |
| [`evermere.journey.json`](../../../sandbox/evermere.journey.json) | `campaign=bells-of-evermere&new=1` | the real path, no presets: from the title through the forge, the hub, every region (scenes read through, foes killed by hooks, each bell's own event fired), every travel through the real exits, the court, to the end card |
| [`evermere.tour.json`](../../../sandbox/evermere.tour.json) | `campaign=bells-of-evermere&autostart=1&new=1` (it `goto`s each preset) | every level at its hour, frozen and thawed, with its draw calls — the screenshots to judge the levels by; since 2026-10-28 each stop's state (`EVL.stop(k, want)`: a scene its teleport sets off skipped and the player put back, no run holding the player at the shot, the level `frozen` or `thawed` there, no stop past the level's count) and each region's thaw by its bell's flag (`EVL.thawBy`: the weather off `frost`, the field thawed and melted within 30 s) |

---

## The story

The bible is the contract's §2; this is the campaign as built. Lengths are at reading pace (0.06 s
a character + 0.6 s a line), measured by the checks.

### Prologue — The Year That Stopped

1. **The cold open** (Evermere; a new journey; ≈ 7 s; on black, no music). The first image is the
   knight at the forge door in the falling snow, the forge's windows lit behind it — nothing else, a
   silence written on purpose. Black.
2. **The Halloway Forge** (≈ 37 s; on black, no music). The bell blank on its beam with the forge's
   fire behind it; one hammer strike, a cut to the bell as it rings, the motif once; the title card
   *The Bells of Evermere | A tale of the year that stopped* as the ring fades, over the dark rafters
   with the bell below its band. Linnet turns from the bell to the door and hums the song — three
   lines and "Rest, little year—", where it always stops. Only the fire answers (a written silence).
   Dilly bursts in out of the snow: "Gran says flowers are like snow, only they come up instead of
   down! Have you ever seen one?" — "Every spring, till I was ten. …I can't remember the colour."
   The clues, one line each: the empty hook where Grandda's tuning fork hung ("It went where he
   went"), the great mould he broke open the night he left, Mam's shawl and the song's missing line.
   The bell blank rings a little truer for every Season Bell rung.
3. **The first step out** (≈ 13 s): the silent tower from high in the snow (H1), a crane down to the
   forge door; "Night, Tin." The knight does not answer. "Chatty as ever."
4. **The square's bell** (≈ 30 s): "Seven winters, and nobody's dared touch it. Grandda used to say a
   bell's only a question you can hear across a valley. So. Let's ask one." The first bell rung in
   seven years; every Hushguard in the town turns its head toward her — the square's, the quay's,
   the gate's, Tin at the door, each seen still from its side and then turning to the lens, the
   frost cracking in its joints (each filmed low against lit walls, windows or lamp-lit snow, a small
   burst of frost off the armour as it turns); three come up out of the dark onto the quay.
   "…Well. That's an answer." Tin takes one step toward her, and stops (it stays there). The
   tutorial fight: "Iron's
   iron. Hit it till it rings — then hit what's underneath." — and, once, the toast *J — strike ·
   K — roll clear · L — lock on* (a new journey opens on a cutscene, so the controls' legend stays
   folded).
5. **The set-out** (≈ 44 s): the town comes out; Linnet at the quay's edge looking out over the ice,
   the folk behind her. She says the rule once, plainly ("The year turns in order. Waking, Tides,
   Harvest, Rest — four bells, one at each edge of the valley, and each one frees its own edge into
   the season it was holding. We're in the middle. We go last."). Old Nettle: "The bells are broken,
   girl." — "Then they'll be wanting a founder." (Her defining line is kept for the Bell Court.)
   Dilly asks for a flower. Nobody sends her: she goes. Quest *The Year That Stopped*, quest
   *Something for Dilly*, `set-out`; the west road opens.

### Between the chapters (the hub)

Evermere stays frozen at the blue hour of the last night until the epilogue (contract §2.1);
progress shows in the town. The day board counts the days and gains a chalk line per bell (a
child's, the lamplighter's, then very large, the chalk snapped halfway). The town hears every bell
and lights a lantern for it on the belfry (Dilly the first, held on the ladder by Gran; Cobb the
second, "a professional"). The roads open by the town and the party, not by magic: the town digs
the gorge road out the day the west bell rings (Saltcombe); Wenna breaks the ice shove that has
walled the east landing for seven winters (Amberfield: "Ice shove. Seen one put a wall across
Saltcombe harbour in a night. Stand back." … "One ridge, removed. I'll put it on the account."); the
three bells break the Frost Gate (Rimeholt). Leaving for Amberfield, Linnet passes the cleft where
the knight's post is out of sight — Tin is gone from the door (it follows her: it walks out of the
falling leaves at the Bell of Harvest), and Agathe says so ("Your knight's gone from the door, love.
…Oh. There it is. Hello, dear. Does it eat cake?").

**The Frost Gate** (≈ 34 s; on black, no music until the road lies open): the three bells toll from
the three edges of the valley (`sfx bellTollFar pitch … pan …`: each Season Bell on its note of the
motif — A, F♯, B — from its side: the west, the south behind the camera, the east) — a cut to each
road's signpost at the town's edge (the Blossomwood, the gorge, Amberfield), each with its ring — and the gate answers each with
a crack until the third breaks it: the arch goes (`unless: ev-gate-open`), its ice rubble lies
beside the road. Corin: "Every bell in the
valley just rang at once, and you look like somebody stood on your foot." Linnet, looking up the road past the broken gate: "He's up there.
Grandda. He's been up there the whole time." Wenna: "Then we'll go up and have a word with him.
I've brought the ledger." Tin, looking out over the town as it did at the door, strikes its fork:
one note. "…That's the Rest note."

### The regions and the finale

The Blossomwood (Chapter One), Saltcombe (Two), Amberfield (Three), Rimeholt and the Bell Court
(Four) are written by their authors in their modules (contract §2.6.3–§2.6.7); each toll uses the
shared toll shot (below).

The fix round of 2026-10-28 changed there (KNOWN_ISSUES EVM-35 – EVM-37): the Blossomwood's stag
scene films Corin's "…That's not a bear." from yaw 184 → 182, Corin facing the glade, clear of the
east cherry's crown; Saltcombe's Harbour Basin covers Old Gullet's whole arena with a 2 u margin (x
64–112, z 36–58, listed before the Lighthouse Head and the Frozen Bay), so its plate holds through the
fight; the Reeve's Farm orchard in Amberfield parts 2 u either side of a north–south aisle at x 84
(20 trees); Rimeholt's two Door Wardens stand either side of the doorway, 5.1 u apart, and the last
waystone's and the Long Stair's singles look from the north; at the Bell Court the Bell of Rest is
filmed wide from the south-east — the two in profile at the tower's foot, the lit chamber in the top
third, the bell at 0.16 of the screen — and Tin's fall low from the south, its helm against the snow
in a burst of frost.

### Epilogue — Day One

1. **The great Thaw** (≈ 33 s): from white (the Bell Court's run ends on a white fade) the frozen town
   at dawn from high over the lake; the frost is let go and the Thaw rolls in from the north edge
   over the town the player knows, toward the camera — the lake breaks, the townsfolk step out
   behind the front, the board turns over to *Day 1 of Spring*, the hour glides from 6.7 to 7.6.
   The card *Day One*. Osmund: "I should go and sit with your mother. Seven years, and I never once
   went." — "Go on. I'll find you."
2. **The town is the player's to walk**: Agathe's cake ("All those mornings of practice. It's
   perfect. Somebody eat it before I cry."), Dilly's crown of four seasons, the fourth a snowdrop "so winter
   doesn't feel left out", Old Nettle ("Told you it'd turn."), Jory still asking after girls who
   married coopers, Gran Maud, Cobb with nothing to light, Osric with nothing to watch.
3. **Elin's grave** (≈ 26 s): Tin's armour stands beside it, empty, blossom drifting down into its
   open helm. Linnet and Osmund kneel at the stone, side by side. "It stood at our door every night. Seven years." — "It stood where I should have
   stood." — "…Morning, Tin." (the bookend of "Night, Tin."). A quiet beat, written on purpose.
   The two-shots aim at the point between their marks, from the north, so both are in frame at 4 : 3
   too (2026-10-28).
4. **The fifth toll** (≈ 48 s): at the square's bell Osmund gives her the fork ("My hands shake now.
   A Bellkeeper wants steady hands. … Go on, Bellkeeper. Wake them." — Osmund filmed over her
   shoulder, the belfry's lanterns behind him); the bell, petals and no fireworks; Dilly sings the
   whole song over the square, one word wrong ("the frog's letting go");
   Corin: "I'm staying. That's the whole story."; Wenna tears up the receipt ("Call it settled.");
   the end card *The Year Turns* over H1's framing — the first image of the town — in spring,
   turning slowly, the camera aimed high enough that the belfry's spire and vane stay below the card.
   Osmund lives.

### The toll shot

`tollShot()` in `common.mjs` (and the shared script `toll-shot` with its defaults): close on the
hammer from the east, her whole figure above the letterbox with the hammer raised, the bell's frame
soft beside her (the wind-up slowed, `slowmo 0.5`); on the
strike a cut to the bell from below as it swings — `toll belfry`, a 0.15 s gold flash, the Thaw from
the belfry; a crane to pitch 60 over the belfry, where the front reads as a ring; a cut to the
landmark south of it (`toll-landmark`), the front rolling from the top of the frame to the bottom.
The level shows its card after it (the bell's name | its line of the song). ≈ 11 s + the card.
`tollShot({ landmarkShot: false })` ends on the crane (the same 1.3 s and 2.4 s before it): a level
that films what the front passes first (the Blossomwood's stag) adds its landmark shot itself.

## The levels

| Level | Size | Hour | Weather | Notes |
| --- | --- | --- | --- | --- |
| `halloway-forge` | 20 × 14 (a room) | 19.9 | — | the forge on the north wall (the key light), the bell blank before it, the anvil, the mould and coal west, the tool rack with the empty hook, Linnet's cot and Mam's chair, the table and candle; snow blowing in at the door; the backdrop past the door the blue of the night outside; lens streaks 0.15 |
| `evermere` | 92 × 80 | 19.9 | `snow` | the hub, frozen (`frost.until: spring-came`, `ice: true`), season `spring` under the frost; lens streaks 0.1 from the hottest sources only (threshold 3), fog × 0.6, no outer forest within 10 u south of the map |
| `evermere-spring` | 92 × 80 (variant) | 6.7 → 7.6 | `frost` → `clear` | the epilogue: frozen on arrival, thawed from the north edge; fog × 0.45 |

**Evermere**, north to south (the camera looks north):

- **The Frost Gate**: the north road climbs a five-wide stair from the square to the gate yard (level
  6), where Osric watches between two warm braziers; an ice arch over the road, walled shut with ice
  until the three bells break it (then its rubble beside the road); ice spires either side — the
  valley's head, Rimeholt beyond. In the spring file the spires and the rubble melt with the great
  front (`unless: spring-came`: the World stages them by their 8-u cell, each gone within 0.2 s of
  the front reaching it). There the yard's ground ends in a ragged edge of mud and young grass where
  its snow melted back from the town side (rows 4–8, x 46–70, the road excepted; 2026-10-28).
- **The Square**: the town belfry at its north end with its four progress lanterns; the Silent Bell
  (the inn) and the Moot Hall facing it from the north; stalls shut for the winter, the frozen well
  (a face carved in it), the day board by the spawn, benches (Gran Maud), Dilly, a knight.
- **Bell Street**: west to east under the square — Agathe's bakery, the weaver's, the Halloway Forge
  (Tin at its door), Old Nettle's, the cooper's; the west road out through the forest, a signpost at
  its mouth (each road out has one: the edge tolls of the Frost Gate scene are filmed on them).
- **Evermere Water**: the lake south of the town, walkable ice while frozen; the quay along its
  north shore (the raid, the set-out), rowboats locked in the ice, two ice-fishing spots, an island
  with a lime.
- **The Mill Pond**: west, the windmill on its knoll by the pond, the stream to the lake under the
  mill bridge.
- **The Churchyard**: the small Chapel of the Bells (low, so it stays out of the mill pond's play
  camera), the fenced graves, Elin's grave under a cherry; open ground south of the fence.
- **The Gorge Road**: south between cliffs to Saltcombe, drifted shut until the west bell.
- **The East Shore**: across the ice (or round by the south shore path); the east road leaves
  through a cleft behind the ice shove.

The story states the level checks see: Evermere 128 (every combination of the bells, the gate, the
shove, the knight and `spring-came` — the ice-fishing spots go with the ice), the spring file 4. The drift, the gate's ice wall and the shove are absent
from the spring file (every bell has rung); the companions' villagers there for a start preset's
rally stand from the bell of the region they join in (`bell-waking`, `bell-tides`, `bell-harvest`).

**Rewards across the campaign** (the lead keeps the list; each region's author places its chests):
three chests and one thaw-only cache a region, the four upgrades of `CHEST_UPGRADES` spread one per
level of danger — the Blossomwood's cache `maxHp` (before Saltcombe's boss), Saltcombe's captain's
chest in a hold `attack`, Amberfield's cache `maxMp` (Carillon's 30 MP arrives there at level 8),
Rimeholt's chest before the court `maxHp`; every other chest gold and draughts. The hub has none.

## Measurements

The lead's levels, measured 2026-10-22 on the merged art (seasons, architecture; the Thaw after),
GTX 1060, 1280 × 720, cinematic look, on a GPU shared with other runs (timings are minima):

| | Draw calls (most) | Programs | GPU scene pass (min) |
| --- | --- | --- | --- |
| The forge | 50 | 44 | — |
| Evermere (frozen, nine views) | 99–143 | 71 | 1.5–2.6 ms |
| Evermere in spring (nine views) | 110–132 | 61 | (unreliable on the shared GPU) |

On 2026-10-28, after the fix round, the presets load Evermere in spring with 63 programs (the
regions 76 / 72 / 75, Rimeholt 69, the court 65).

Cutscenes at reading pace (static: 0.06 s a character + 0.6 s a line, the scripted waits, moves,
fades and cards): the cold open 7 s + the forge's opening 35 s (the opening ≤ 45 s with the
travel); the first step out 12 s; the square's bell 25 s; the set-out 48 s; a lantern 8 s; the ice
shove 13 s; the Frost Gate 32 s; Mam's grave 6–9 s (one branch); the epilogue: the arrival 31 s,
the grave 25 s, the fifth toll 42 s (98 s ≤ 120 s). The lead's scenes ≈ 4.7 min of the ≈ 14.
Written silences: the cold open, the forge before Dilly, the grave in the epilogue.

## Writing

**Voices** (contract §2.4): Linnet practical, blunt, dry, in craft terms, never "destiny"; Corin
quick, embroidering, never apologising; Wenna in tallies, fees and receipts, the warmth hidden in
the arithmetic; Tin never speaks — `bark tin ♪` and the narrator's eye; Osmund gentle and tired,
craft not power; Elin only in memory. The townsfolk each have a tic that grows across the visits:
Dilly asks for a season every chapter; Agathe counts her Waking Cakes by the board's day (2,557 →
2,563 → 2,570 → 2,578, iced from the second bell); Old Nettle makes a new impossible claim every
chapter and is right at the end; Gran Maud is where Dilly's sayings come from.

**Where the ten lines are** (contract §2.8): 1 the day board (Evermere, prologue); 2 Dilly (the
forge's opening, and her talk in the prologue); 3 the Bell Court (finale); 4 Corin (the
Blossomwood, and his talk); 5 the Blossomwood's toll; 6 Wenna (Saltcombe); 7 Saltcombe's toll; 8
Amberfield; 9 and 10 the Bell Court.

## Writing notes for the translators

- **The song** (one unit per line; keep the four lines, the dash and the metre — two lilting
  half-lines of six or seven syllables, the imperative first; the rhyme is optional):
  *Wake, little blossom, the frost's letting go; / Turn, little tide, bring the boats back to shore;
  / Gold, little field, for the reapers are home; / Rest, little year — and begin it once more.*
  Linnet's hum in the forge joins the first two lines in one window and breaks off at "Rest, little
  year—". **Dilly's mistake** in the epilogue ("the frog's letting go" for "the frost's") is a
  child's mishearing: translate it as a near-homophone a child would sing in that language (ja: a
  kana slip of one mora; zh: a near-sounding character), not literally.
- **Registers**: Linnet plain and clipped (ja: plain form, few particles of softening; zh: short
  sentences, no 啊/呀); Corin chatty and theatrical; Wenna brisk, numbers spelled out where she
  counts aloud ("Two thousand five hundred and fifty-seven lamps"); Osmund soft, old-fashioned
  (ja: gentle plain form of an old man, no 〜じゃ caricature); Dilly a child of seven; Old Nettle a
  boastful old woman; Agathe warm and fussing.
- **Glossary**: *Bellkeeper* (the office: the keeper of the valley's bells — a title, capitalised);
  *Hushguard* (the empty belfry armour; a name, not a description); *Old Hush* (the folk name of the
  Hushed King); *sparrow* (Osmund's pet name for Linnet: a small brown bird, affectionate — keep a
  bird); *mawkin* (a dialect word for a scarecrow); *Waking Cake* (Agathe's cake, named for the Bell
  of Waking: a cake for the day spring wakes); *the day board* (the town's notice board counting the
  days of winter); *ice shove* (lake ice pushed up onto a shore in walls); *founder* (a bell-founder:
  one who casts bells).
- **Idioms** that want a free translation: "Chatty as ever" (dry irony at a silent knight); "a
  bell's only a question you can hear across a valley"; "That's an answer"; "Iron's iron. Hit it till
  it rings"; "coat-stands" (statues nobody notices); "Then they'll be wanting a founder" (if the
  bells are broken, someone who casts bells is needed — an oblique echo of Linnet's defining line);
  "you look like somebody stood on your foot" (hurt and trying not to show it); "I'll put it on the
  account"; "Call it settled" (the debt forgiven).
- **Pronouns**: the King is "he"; Tin is "it" until Osmund says "I" of it (the court); the knights
  "it".

**Names in Japanese and Chinese.** Translated 2026-10-22 (names first, then the lines, then a
consistency review and a native reader's review per language): every name's rendering and why is
in [I18N_GLOSSARY.md §3.15](../../specs/I18N_GLOSSARY.md#315-the-bells-of-evermere) (ja) and
[§4.15](../../specs/I18N_GLOSSARY.md#415-the-bells-of-evermere) (zh), with the song and Dilly's
mishearing; those sections replace the proposals this page made. Where they differ: the Hushguard
takes the combat UI's name (静寂の鎧兵 / 寂静卫士), Evermere is 永湖镇 in Chinese (by meaning, like
the valley's other places), Tin is ブリキ / 阿锡, and Jory is read as Wenna's younger brother.

## How to modify it safely

- Change a module, run the generator (it refuses to write on any error), then `--check`. A level's
  author commits its module with the regenerated files of its own levels; `campaign.json` and
  `main.json` are the lead's (`common.mjs`).
- Keep the shared names stable (`common.mjs` header): the flags, the entrances, `belfry`,
  `toll-landmark`, `ev-vista`, the presets' flags.
- Direct by [CINEMATIC_CAMPAIGNS.md §13.1](../../ai/CINEMATIC_CAMPAIGNS.md#131-per-cutscene): a cut,
  then a push under every line (`single()`), speakers apart with nothing on the axis, the card
  beside its subject, sounds before titles, members pinned with a zero-length `walk`
  before a `face` (alone it does not hold, KNOWN_ISSUES EVM-30), re-faced after a cut and pinned after
  a teleport. The lift of a single is the look's height above the actor's chest: 0.3–0.4 frames a
  face above the dialog window, 0 for a child.
- The hub's statue knights, Tin at the door and the grave's armour are `still` villagers: they
  stand at home, keep the facing a script gives them and never glance or turn to the player.
- Check every close-up for something solid between the lens and a face. The fix round of 2026-10-28
  cast a ray from the lens to each actor's head in frame (y + 1.2) and to the rig's focus every 4th
  framed frame, skipping billboards, foliage, particles and FX (a scratch probe, not in the tree): it
  found a belfry lantern, a waystone, a stair's side block and a cherry crown before faces
  (KNOWN_ISSUES EVM-35).

## Known limits

- The gate yard's braziers are warm out-of-focus glows behind some close-ups (no streak crosses a
  face: the hub's streaks are a tenth of the look's own light).
- The hub's blue hour is the seasons package's keyframe plus the level's fog (× 0.6, here): the
  warm accents are its lamps brightened under falling snow (`SNOW_NIGHT_LAMPS`, since 2026-10-28,
  KNOWN_ISSUES EVM-04), which the editor's preview does not show (EVM-25).
- Osmund's single at Elin's grave keeps a daisy over his chin: the foliage clears only round a
  villager's home (KNOWN_ISSUES EVM-39). Rimehart's fight opens with the stag in the tilt-shift's soft
  top band (EVM-38).
