# Vanquish the Evil Dragon — a tale of Sunhallow and the Wyrmspine

The design document of **Vanquish the Evil Dragon**, the cinematic high-fantasy campaign: a party
of four heroes defends the burning village of Sunhallow from a monster siege while a dragon's
shadow rains fire from the sky, climbs the Wyrmspine at golden hour through six waves of the
dragon's brood, brings down Vorthrax, the Ashen Tyrant, on his caldera throne and ends the night at
the village's bonfire. Two levels and a chapter variant, three chapters, every cutscene directed
with the set-piece commands (`shot`, `slowmo`, `flash`, `title`, `pose`, `effect`, `fade … white`).
It is **generated** by a deterministic script that checks every level strictly and the whole
campaign before it writes.

| | |
| --- | --- |
| **Audience** | Designers and AI agents working on the campaign; the packages that build its art, monsters, heroes, music and direction; anyone testing the story or the set pieces. |
| **Source of truth** | [`tools/make-vanquish-the-evil-dragon.mjs`](../../../tools/make-vanquish-the-evil-dragon.mjs) (the generator — edit this: the levels, `STORY_MAIN`, `STORY_TEXT`), [`public/campaigns/vanquish-the-evil-dragon/`](../../../public/campaigns/vanquish-the-evil-dragon/campaign.json) (its output — never hand-edit) |
| **Related docs** | [The build contract](../../contracts/DRAGON_CAMPAIGN.md) · [Campaign format](../../specs/CAMPAIGN_FORMAT.md) · [Story scripts](../../specs/STORY_SCRIPT.md) · [Party](../../specs/PARTY.md) · [The cinematic look](../CINEMATIC_LOOK.md) · the other demo campaign: [The Ferryman's Lantern](ferrymans-lantern.md) |

```bash
node tools/make-vanquish-the-evil-dragon.mjs                # regenerate (≈ 3 s); refuses to write on any error
node tools/make-vanquish-the-evil-dragon.mjs --check        # write nothing; exit 1 unless all six files match byte for byte
node tools/make-vanquish-the-evil-dragon.mjs --out=<dir>    # write the campaign elsewhere (a dry run)
node tools/make-vanquish-the-evil-dragon.mjs --ascii=wyrmspine --out=.check/vq   # print a level's tiles and heights
npm run level:check -- --campaign=vanquish-the-evil-dragon
```

Play it: `game.html?campaign=vanquish-the-evil-dragon` (`&new=1` starts over, `&autostart=1` skips
the title; `&new=1&story=wyrmspine` starts at the trailhead of the climb, `&story=lair` below the
Ashen Throne, `&story=festival` at the bonfire). Edit a level:
`editor.html?open=vanquish-the-evil-dragon/sunhallow`.

The scripted checks (each passes `--strict`; helpers in [`sandbox/vanquish_story.js`](../../../sandbox/vanquish_story.js)):

| Script | Query | What it asserts |
| --- | --- | --- |
| [`vanquish.opening.json`](../../../sandbox/vanquish.opening.json) | `campaign=vanquish-the-evil-dragon&autostart=1&new=1` | the companions joined before the first frame, the cinematic look, noon; the opening runs to its end (Space through every line), the quest `defend` at `routing`, combat with 26 foes, the music `siege`, the programs as after the warm-up |
| [`vanquish.siege.json`](../../../sandbox/vanquish.siege.json) | the same | every pack killed by hooks: `routed` 1 … 7, the victory cutscene, `village-saved` (the chapter banner), the staging in the square, the travel to the Wyrmspine at 17.3 in chapter `ascent`, the arrival cutscene, `slay` at `climb`, the music `ascent`, programs per level; no chapter banner over a scene, *Chapter Two*'s banner once play resumes after the ascent (notes until the engine's banner hold landed; failures since) |
| [`vanquish.waves.json`](../../../sandbox/vanquish.waves.json) | `…&story=wyrmspine` | 99 foes away at the start; each of the six triggers crossed sets `wave-<n>` and brings its groups (12, 16, 13, 18, 19, 20 foes), killed by hooks; `waves` 6, programs as at load |
| [`vanquish.boss.json`](../../../sandbox/vanquish.boss.json) | `…&story=lair` | the lair cutscene, the sky dragon gone and Vorthrax there after `dragon-descends`, the dragon right of the *Vorthrax* card the whole time it shows (projected x ≥ 0.82 of the width, sampled every 100 ms — VQ-11), the party lines, the fight starting with music `dragon` (playing since the touchdown), the programs; the kill → the death cutscene (screenshots of the throes, the collapse and the fallen tyrant) → the festival file at 21.0, chapter `festival`, `slay` done |
| [`vanquish.festival.json`](../../../sandbox/vanquish.festival.json) | `…&story=festival` | the festival variant, no combat, night; the bonfire orbit, the fireworks, every last line, the credits (music `triumph`), the end card, `ending: victory`, back at the title; no villager bark under a title card or the end card |
| [`vanquish.journey.json`](../../../sandbox/vanquish.journey.json) | `campaign=vanquish-the-evil-dragon&autostart=1&new=1` | the real path from a new journey to the festival (no preset): the opening homes Mira at the refuge, the victory homes Mira and Hesk in the square, the festival homes them by the fire — her close-up frames her there (the camera's focus within 1.5 u), and Hesk's; no chapter banner over a scene on the way |
| [`vanquish.streaks.json`](../../../sandbox/vanquish.streaks.json) | `…&story=festival` (it `goto`s `…&story=festival&look=diorama` and `…&story=wyrmspine`) | the festival's own lens streaks: `postfx.settings.cinematic.streaks` 0.27 and the streak composite drawing 0.27; on the diorama look the level's value not applied (the stage never made); the Wyrmspine's own 1.1 (the combat look's baseline too); a travel from the Wyrmspine to the festival file (`dragon-slain` set, its arrival event marked run) gives 0.27, the travel back 1.1; a new journey's Sunhallow (no `environment.cinematic`) the look's 2.2 |
| [`fix_author.frames.json`](../../../sandbox/fix_author.frames.json), [`frames2`](../../../sandbox/fix_author.frames2.json), [`frames3`](../../../sandbox/fix_author.frames3.json) | `campaign=vanquish-the-evil-dragon&autostart=1&new=1` · `…&story=lair` · `…&story=wyrmspine` | (English only) a screenshot of every shot that matters, speaker by speaker; they fail when a speaker's line or a beat goes missing (the title card after the establishing shot, the empty caldera, the *Vorthrax* card, the festival's card, a wave's first line within 8 s) — where a changed shot is reviewed |
| [`vanquish.tour.json`](../../../sandbox/vanquish.tour.json) | `campaign=vanquish-the-evil-dragon&autostart=1&new=1` | (no assertions) ten views of Sunhallow and nine of the Wyrmspine with their draw calls — the screenshots to judge the layout by |

---

## The story

1. **Chapter One — Fire over Sunhallow** (noon; ≈ 47 s read at an ordinary pace: 35 s through the check reading fast, load included). A new journey
   opens on black (the script's first top-level `fade` is `fade in`: no frame of play, no level
   banner): the three companions join as their classes (`party join seraphine as cleric support`,
   `lyra as icemage balanced`, `brannoc as greatshield balanced`), `music dread`. A low shot
   from behind the party on the south road; the walk north and the crane up over their heads to the
   burning village (`shot … 5.6 nowait` beside `walk player … nowait`) start under the fade in, so
   the first image moves; a fireball falls by the Cooper's house (`effect fireball`, `flames`,
   `smoke`, a villager cowering); a high establishing shot over every smoking roof pushes in for
   7 s while the party falls in line abreast across the road; a distant roar, a second fireball in
   the middle of the street (`fireball-street`, under the card's rule and in the focal plane — at
   the frame's bottom edge it read as a soft blob), and the title hit — the blast, a gold flash, a
   shake and the card *Vanquish the Evil Dragon* on one instant, over the moving camera. The four from the front, high enough for
   the road and the dialog window, the members turned to the camera (`face <member> down`), while
   Mira runs down the main street (Brannoc's line); she kneels before them. Every line is a cut and
   a slow push under it: Mira through the gap between Aldric and Lyra, her warning from the other
   side and closer — answered at once by a fireball on the road ahead of them (`fireball-road`) —,
   the heroes' faces from the north (Brannoc steady, Lyra wry, Seraphine kind), Aldric giving the
   orders; her farewell is a bark as she runs back down the road (`home`). The quest *Fire over Sunhallow* starts, `music
   siege`, the battle begins. Mira says the first beat: the dragon "No arrow can reach it".
2. **The siege.** Seven packs besiege seven houses (`besiege`); the villagers run in panic, cry out
   as the party passes (background `enter` events) and cheer when a pack is slain (each pack's
   `cleared` event, beside play: `var routed + 1`, a toast "The pack at the Granary has fallen · n of
   7", a villager's bark). The sky dragon (`skyDragon`, `unless: village-saved`) flies over the village
   the whole time.
3. **Victory** (`change`, `if: routed >= 7`, `once`). The last pack falls; a roar; Lyra, close
   and from high in front of her (over every roof wherever the last pack fell): "Listen — the beast
   knows it, too." A cut over the square on the very frame of `set village-saved`: the shadow
   sweeps in from behind the look point, low over the square (a wingbeat), and away north while the
   camera pushes after it (`escape-north`) to the pass, then looks back over the smoking village;
   the chapter banner *Chapter Two — Into the Wyrmspine* waits for play. A fade: `set
   sunhallow-calm` (the panicking villagers give way to calm copies cheering or sunk down, out of
   the shots), the party, Mira and Elder Hesk staged in the square (the members pinned on their
   marks), Mira and Hesk homed there (nobody walks off mid-speech; the festival finds them), `music
   ascent` and a push through the fade in. Each speaker in a single from a clear axis, a push under
   every line: Mira alone under her awning — "Not one of them left standing!" (the monsters are
   dead) —, Hesk bowing, the four abreast for Brannoc (`stage-row`), Hesk's face through both of
   his lines naming the dragon — Vorthrax, the Ashen Tyrant, on the Ashen Throne in the Wyrmspine,
   "the mountains to the north" (the lair is north) —, Mira's reply, the heroes close; the party
   resolves to end it before nightfall. Fade out; under the black the quest `defend` is
   done and *Slay the Ashen Tyrant* starts (their three toasts stacked over the resolve and the fade
   when they came before it; the arrival's own toast tells the player), the title card *Golden Hour*
   (over the black: the card is above the fader), `travel wyrmspine trailhead`.
4. **Chapter Two — the Wyrmspine** (17.3, `if: stage:slay < climb`). The Fangs move under the fade
   in; a crane shot from high above the far road down past the Dragon's Fangs to the party on the
   trailhead's flagstones, side by side; their faces between the Gate Stones in one moving shot, a
   12 s push through three lines (`trail-row`; Brannoc readies on "Shields up"), Aldric close;
   `slay` at `climb`. Six waves come down the mountain: the first and the last are short cutscenes
   — wave 1 the brood on the canyon floor while Brannoc runs out in front to hold the line and turns
   to the others (`canyon-floor`, `canyon-line`), wave 6 a crane down into the vents (`vents-floor`),
   the imps, then Seraphine's and Brannoc's singles —, the four between are barks beside play; each `enter` trigger sets
   `wave-<n>` and the groups `when: wave-<n>` (`swarm`) appear and rush the party. Garrick, a
   wounded watchman, calls the party to the watchtower's waystone.
5. **The Ashen Throne** (`enter`, `once`). No music from the walk to the touchdown — the silence is
   meant. The party walks to its marks in the caldera, clear of the gate's fire wall; the empty
   caldera, a wordless push in; the four seen from the empty throne for Seraphine's and Lyra's
   lines; then low behind the heroes, their faces turned up (`throne-fall`, the look low enough —
   `lift 1.6` — that the four backs stand above the bottom bar): a roar from above, `set
   dragon-descends` — the sky dragon dives to the landing point and is gone, and Vorthrax drops out of
   the sky before them (the boss's `introOnSpawn` plays during the cutscene) — a shockwave, dust, a
   red flash, and `music dragon` comes in with him; the title card *Vorthrax — The Ashen Tyrant*
   beside him, 2 s after the touchdown (once the intro's raised wing is down): the shot looks
   12.5 u west of the throne (`throne-card`), so the landed dragon stands right of the card in
   every language, Japanese's long title included (VQ-11). Each battle cry turns to the others with
   the dragon behind, a push under every line — Brannoc from the line through the dragon, so it
   towers over him (`pose brannoc ready`); Seraphine's cast after her line —; Aldric steps forward
   (`throne-rally`) and turns to them, low under the towering dragon, the camera at the rig's
   closest (4 u) so neither Seraphine nor Lyra stands between him and the lens, the push a slow
   zoom: "For Sunhallow!", then the quest's stage (its toast after the landing), the fight.
6. **Death** (`cleared`, group `vorthrax`): `music off`, `slowmo 0.5` with a low wide shot across the arena floor so
   the dragon's death plays on camera, then a slow 6 s push in on the collapse (`shot on vorthrax …
   6 nowait`: on the fallen boss's body wherever the fight left it) — the throes, the collapse in a cloud of dust (≈ 1.5 s of game
   time; a short dust, 1.4 s, so the body and the heroes stay readable, the look lowered to the
   fallen body), the fallen tyrant (≈ 2.8 s) under an ember storm —, then `slowmo 0.3` for a breath of
   stillness, `flash white`, `fade out 2.5 white`, `slowmo 1`, `set dragon-slain` (chapter three),
   `travel sunhallow festival`: the run ends on white and the festival opens from it.
7. **Chapter Three — The Bonfire** (`sunhallow-festival`, 21.0). Mira and Hesk are homed by the fire
   (a real journey carries the opening's and the victory's homes into the variant). From white —
   held 1.5 s, so the death's two quest toasts run out under it (only their last half second shows, faintly, as the picture comes up) — to the camera circling the great bonfire
   (`shot … orbit 6`), the heroes in one row in front of it (each member pinned on its mark); the
   camera rises so the title card *The Bonfire — That night, in Sunhallow* sits above the fire, not
   on it; Lyra casts, the fire to her left (held 1.4 s), and her frost fireworks burst over the upper
   town (`effect frost`, three `fireworks`, a gold flash); close-ups, each change of speaker a cut
   (a swing passed through the bonfire's glare) with a push under each last line — Mira dancing and
   Hesk cheering on their festival sheets, Brannoc, Lyra, Seraphine (`effect holy`), each member
   turned to the camera —; the toast on Aldric's own single, his face lit and the fire beside him
   (on the row's axis he stood against the bonfire, a silhouette), then a cut to the four in one row
   (`fest-row`), all four cheering on their festival sheets (`PartyMember.posedBy`) for 1.6 s;
   `music triumph`, the credits over the square turning slowly,
   closer and lower, the fire under the cards (five title cards), `ending victory The End`.

| Flag / value | Set by | Read by |
| --- | --- | --- |
| `routed` (var, 0) | each pack's `cleared` event | the victory (`if: routed >= 7`), the goal "Monster packs destroyed (n of 7)", the villagers' talk, the cries (`if: routed < 7`) |
| `sunhallow-calm` | the victory (after the fade) | the panicking villagers (`unless`) and their calm copies (`when`) |
| `village-saved` | the victory | chapter `ascent` (`when`), the sky dragon over Sunhallow (`unless`), the north exit (`requires`), Mira's and Hesk's talk |
| `wave-1` … `wave-6`, `waves` (var) | the wave triggers | the wave groups (`when: wave-<n>`), the goal "Waves of the brood weathered (n of 6)" |
| `dragon-descends` | the lair cutscene | Vorthrax (`when`), the Wyrmspine's sky dragon (`unless`), the lair event (`if: not …`), the goal "Reach the Ashen Throne", Garrick |
| `dragon-slain` | the death cutscene | chapter `festival` (`when`, swaps in `sunhallow-festival`), the goal "Slay Vorthrax", Mira's and Hesk's talk |
| quest `defend` | the opening (start, `routing`), the victory (done) | the journal |
| quest `slay` | the victory (start, `hunt`), the arrival (`climb`), the lair (`throne`), the death (`slain`, done) | the arrival's `if: stage:slay < climb` (the `lair` preset skips it), the journal |

**Actors** (story/main.json): `seraphine`, `lyra`, `brannoc` — villagers of every level (Sunhallow's
south road, the trailhead, the festival), so the story's `party join` finds them wherever a game
starts; while they walk in the party their villagers stay hidden (`Party.holds`) — and `mira`,
`hesk`. **The story event** `rally` (`on: arrive`, `if: party < 3`, the script `rally`) joins
whoever is not yet a member on any arrival: a start preset sets only vars, items, quests and gold,
so every start still has all four. The arrival cutscenes call `rally` after their `fade in` (a block
before it would end the black opening), while the camera is far away, and put the members at their
marks; the opening joins the three with plain lines before its fade in (nobody is a member yet). The companions' talk (as members): a line, then *Tactics…* (`party
menu`) or *Lead on*. The speaker `player` shows campaign.json `player.name`, Aldric.

## The levels

| Level | Size | `at` | Time | What it shows |
| --- | --- | --- | --- | --- |
| `sunhallow` | 88 × 96 | [4, 128] | 12.0 | The start. The valley road (rows 78–92, level 2, a dry wash at rows 82–87) with the spawn and the entrance `south-road`; the lower town (rows 58–77, level 3) with two rows of houses on the lower street and the valley lane and a spring with palms; the square (rows 36–57, level 5) behind a sandstone retaining wall, the grand stair (6 wide) and two side stairs; the upper town (rows 14–35, level 7); the pass gate (rows 0–13, levels 8–9) between cliffs, the seam to the Wyrmspine (the exit `exit_pass`, `requires: village-saved`). Sandstone cliffs and mesas east and west (6–13 levels up). 19 houses (adobe, sandstone, whitewash, charred; terracotta, charred and flat roofs; 16 damaged, 15 burning), 13 blazes, 3 braziers, 5 ember beds, debris, 15 villagers (12 panicking — each with a calm copy for after the victory —, 3 cowering) besides the companions, 7 packs, the Sunstone waystone, a chest, the sky dragon. |
| `wyrmspine` | 96 × 128 | [0, 0] | 17.3 | The climb, south to north, levels 9 → 25: the trailhead (rows 116–127) with the entrance `trailhead`, a wayshrine and the Gate Stones over the road; the red canyon (98–115) and the Dragon's Fangs, two red spires either side of the road; the chasm (rows 90–93, its stream seven levels down) and the chasm bridge with braziers at both heads; the switchbacks (S1 rows 78–89 at 14 west to a stair, S2 rows 66–77 at 16 east to a stair) with prayer flags and a natural arch in the east alcove; the old watchtower's plateau (50–65, 18): the ruined tower, a camp, Garrick, the Watchtower Waystone, a chest; the Field of Bones (34–49, 19–20): a dragon's ribcage and skull, a chest; the Cinder Vents (26–33, 21–22): ember vents, the Cinder Waystone, the entrance `throne-steps`; the Ashen Throne (rows 3–25, level 25): a 28 × 22 caldera floored with scree and pale sandstone slabs, ash in drifts and basalt round the throne rock — its west and north rims a low broken lip (one level) so the golden-hour sun, low in the north-west, rakes across the floor, the east rim high —, two braziers behind the throne for rim light, glowing coals in fissures, four blazes at the corners, bones, Vorthrax, its `arena` and `gate` at the top of a three-level stair. Talus shelves along every wall and rock outcrops in the wide places break up the floor; the west walls are lower than the east ones, so the low evening sun reaches the road. The cinematic look's lens streaks at 1.1 instead of 2.2 (`environment.cinematic`, 2026-10-17: at 2.2 the low sun streaked two to four full-width lines through the heroes, the caldera and the boss card — the promo's CR-08); a fight eases them × 0.35 from there. |
| `sunhallow-festival` | 88 × 96 | (as `sunhallow`) | 21.0 | Chapter three: the same terrain and houses (the same damage, no fire), smoke wisps over the worst ruins, the bunting and lanterns (13 garlands) over the streets and the square, the great bonfire, seven braziers, the stalls up again, tables and benches, villagers dancing and cheering in the square, two musicians; no enemies, no sky dragon — a peaceful level. The cinematic look's lens streaks at 0.27 instead of 2.2 (`environment.cinematic`: the lanterns, braziers and the bonfire streaked across the close-ups; [CINEMATIC_LOOK.md §3.1](../CINEMATIC_LOOK.md#31-anamorphic-streaks)). The entrance `festival` by the bonfire (also in `sunhallow`: a travel's entrance is looked up in every file of its level). |

**The seam.** Sunhallow's pass road (columns 42–45, rows 0–3, level 9) meets the Wyrmspine's
trail (columns 46–49, row 127, level 9) on the campaign plane at x 46–50; both sides' corridors are
walkable at level 9 over plane x 38–59 (21 matching edge tiles) and blocked beyond. The exits
`exit_pass` (Sunhallow, rows 0–1.4) and `exit_south` (the Wyrmspine, rows 126.6–128) name no
entrance: the player crosses the seam.

### Sunhallow's packs

| Group | Kind × count, level | Besieges (ring) | Cheers |
| --- | --- | --- | --- |
| `pack_herder` | wyrmcaller × 3, 9 | the Herder's House (4) | Pell |
| `pack_baker` | ashhound × 4, 9 | the Baker's House (4) | Sefa |
| `pack_granary` | drakeborn × 3, 9 | the Granary (4.8) | Old Joss |
| `pack_smithy` | ashhound × 5, 9 | the Smithy (4.6) | Tobin |
| `pack_inn` | wyrmcaller × 4, 10 | the Sun & Sickle (4.8) | Old Marta |
| `pack_temple` | drakeborn × 4, 10 | the Temple of the Dawn (5.4) | Rina |
| `pack_vintner` | drakeborn × 3, 10 | the Vintner's House (4.4) | Corwin |

Each pack is ≥ 10 u from the next (a pull rarely wakes two); the herder and baker packs flank the
main road where the opening ends, so the battle starts at once.

### The Wyrmspine's waves

| Wave | Trigger (enter) | Groups (`swarm`, `when: wave-<n>`) | Announced by |
| --- | --- | --- | --- |
| 1 | the canyon mouth, rows 112–114 | kobold × 6, kobold × 6 (ahead, by the Fangs) | a cutscene: Brannoc |
| 2 | the bridge's north head | whelp × 5 (west), kobold × 7 (east alcove), ember imp × 4 (ahead) | barks: Lyra, Brannoc |
| 3 | the top of the west stair | kobold × 8, whelp × 5 (along S2) | a bark: Brannoc |
| 4 | leaving the plateau north | kobold × 7, ember imp × 6, whelp × 5 (among the bones) | a bark: Seraphine |
| 5 | the middle of the Field of Bones | whelp × 6 (west flank), kobold × 8 (east flank), ember imp × 5 (behind) | barks: Brannoc, Lyra |
| 6 | the Cinder Vents | ember imp × 7, whelp × 7, kobold × 6 | a cutscene: Seraphine, Brannoc |

98 small foes in 16 groups (≤ 8 each), levels 8–10; then Vorthrax. `environment.respawn: false`:
nothing comes back; the three waystones (the Sunstone, the Watchtower, the Cinder Waystone by the
throne steps) heal and are the checkpoints.

## How it was made

Each level is stamped on the `createGrid` / `createPlacer` helpers of
[`tools/lib/levelgen.mjs`](../../../tools/lib/levelgen.mjs) — bands of height levels, cliffs by
noise, streets and stairs (`path_`, `flight`), then the objects — and normalised, keyed
(`keyLevel`; the festival shares Sunhallow's keys where its English is the same) and serialised.

- **Custom legend characters** carry the arid textures (DRAGON_CAMPAIGN.md §6.2, the recipes of
  [ARID_LOOK.md §3.1](../ARID_LOOK.md#31-legend-recipes)): `a` arid dirt, `y` dry grass (brim
  `dry_grass_side`), `z` cracked earth, `r` red sand (red rock banks), `n` sandstone and `u` red
  rock slickrock (the talus shelves), `q` scree, `l` flagstone (the streets), `h` scorched (round the
  burning houses), `B` basalt, `A` ash (the vents' road, the lair), `R` / `K` / `X` blocked sandstone /
  red rock / basalt cliffs, `j` the road beyond the south border, `e` the chasm's stream (flowing
  east). The built-in `T` (the border, which the arid climate grows with junipers, dead trees and
  spires), the stairs `^ v > <` (sandstone steps) and `o` (the spring: an oasis pond in a sandstone
  basin) are redefined.
- **Own strict checks.** `level:check` counts dirt-path, cobble, tile, deck and flagstone tops as
  streets, not the arid-dirt roads; the generator runs `checkLevel` itself with its own path tiles
  (the stamped roads, ≈ 1 300 tiles in Sunhallow, ≈ 600 on the Wyrmspine) and the set pieces' exact
  colliders (crags, fires, debris, garland posts: `setpieceColliders` in `levelgen.mjs`, which
  `createPlacer` and the checks share),
  **strict**: every composition rule is an error (roofs and crowns over the streets, villagers and
  doors hidden, sightlines, overlaps, walls hiding walkers). The first drafts failed with 34 errors
  (villagers behind the south-row houses, cypresses and palms in sightlines, two-storey roofs over
  the upper street, props overlapping) — fixed by moving them; now 0 errors, 0 warnings, and
  `level:check --campaign` reports 0 / 0 too. Every enemy start spot stands on walkable ground.
- **Coverage.** The generator fails until the campaign uses every set-piece name of
  DRAGON_CAMPAIGN.md §5: the five set-piece types and every kind of each, the three stones on crags
  and rocks, the seven enemy kinds, `besiege`, `swarm`, the four villager behaviours, the new walls,
  roofs and tree kinds, charred trees and debris, both damage levels, burning and flat roofs, the
  three environment fields, the four campaign.json fields and the swordmaster kit, the three
  classes, and every set-piece command with each pose, effect and flash colour.

## Measurements

With every package but the composer's merged (2026-10-15, the GTX 1060, the harness at 1600 × 900,
the cinematic look, `.check/author_r13_*`, `author_tour6`, `author_gpu`):

| | Sunhallow | The Wyrmspine | The festival |
| --- | --- | --- | --- |
| Draw calls, worst view | 218 (the grand stair: the lower town, the square and the burning upper town in view) | 154 (wave 6 at the vents, 20 foes); the boss fight 80–172 | 189 (the bonfire orbit) |
| GPU, worst view (`postfx.enableTimings`, average) | 6.7 ms (scene 4.2, DOF 1.4, bloom 0.4, output 0.4) | the boss fight 5.3 ms | — |
| Programs after the warm-up → after play | 70 → 70 (the opening, the siege to the travel) | 66 → 66 (six waves, the descent, the boss to his death) | 66 → 66 |

12 point lights throughout; loads 2.6–6.5 s; the opening ≈ 30 s of direction plus its 7 lines. After the review fixes (master a3eba45): the tour's worst view 216 draw calls (the grand stair), the Wyrmspine 88–128.

**The cutscenes after the revision from the promo film** (2026-10-17). At reading pace (0.06 s a
character + 0.6 s a line, plus the direction; walk waits not counted), before → after: the opening
57.7 → 55.3 s (the first line at 12.3 s; budget ≤ 60 s), the victory 68.2 → 66.0, the ascent
25.9 → 24.1, wave 1 5.1 → 5.6, wave 6 9.9 → 12.6, the lair 28.6 → 27.1 (+ the walk to the throne),
the death 10.3, the festival 70.0 → 70.7. Filmed in the game with the promo's capture tool (24 fps,
a reader's pace: a line confirmed 0.06 s a character + 0.6 s after it shows): **none of the 36
lines is spoken over a parked camera** (27 before), the longest parked camera under a run 2.8 s —
the wordless fireworks shot, its bursts moving (13.9 s before, on Hesk's two lines). Every
speaker's face reads, the *Vorthrax* card stands beside the dragon in en, ja and zh, and the first
image moves under the fade in.

## What the screenshots show

(The checks' screenshots, `.check/<out>/`, read with the stubs; to be taken again with the art.)
The opening's low shot shows the four heroes' backs on the dusty road with the village's smoke
ahead; the crane rises over the dry wash; Mira's close-up has her name plate *Mira · of Sunhallow*
with the hounds of the baker's pack hacking at the barricade behind. The square shows the stalls,
the overturned cart, the well, the Sunstone and the temple pack at the forecourt; the grand stair
is flanked by two torches on the retaining wall. On the Wyrmspine the red canyon frames the road
between the Fangs; the bridge spans the dark slot of the chasm with braziers at both heads; the
throne is a basalt caldera with blazes at its corners. The festival's orbit circles the bonfire
under strings of lanterns with the villagers round it; the credits and the end card follow.

## Deviations from the contract

- **The village calms with copies**: the panicking villagers are `unless: sunhallow-calm` and each
  has a calm copy `when: sunhallow-calm` (cheering or cowering, its after-the-siege line), set at
  the victory's fade — data, so no panic bark talks over the victory's lines.

- **The Wyrmspine is 96 × 128, not 96 × 160**: the level format's `MAX_SIZE` is 128
  (`LevelFormat.js`; `normalizeLevel` clamps the depth). The climb keeps every section of §3.2 in
  128 rows (levels 9 → 25 rather than 2 → 30: Sunhallow's pass gate is at 9).
- **Three waystones**, not one: the Sunstone in Sunhallow's square and the Cinder Waystone at the
  throne steps besides the watchtower's — a death in the boss fight would otherwise send the party
  back a third of the mountain (with `respawn: false` they only heal).
- **The chapter banners** are the chapters' (*Chapter Two — Into the Wyrmspine* begins when the
  dragon flees, and its banner waits until the story is idle and play has resumed — at the
  trailhead, after the ascent; *Chapter Three — The Bonfire* begins under the white and is never
  shown: its run ends with `ending`); the title cards are the cutscenes' own (*Golden Hour*,
  *Vorthrax*, *The Bonfire*).
- **The festival is the ending**: its arrival cutscene ends with the credits and `ending`, as §2.3
  says — the festival is not walked freely (its villagers' talk is there for a `&level=` visit).
- **The companions' rules**: Lyra and Brannoc join *Balanced* (Lyra first joined *All-Out*, whose
  dodging is off: she took most of the dragon's barrage and claws — the review fix round), Seraphine
  *Support*; their looks are the party package's (`sandbox/party_vq.js` `HEROES`).

## How to modify it safely

- Change the generator, run it (it refuses to write on any error), then `--check`. The other
  generators are unaffected.
- Keep the seam: Sunhallow's corridor (columns 34–54, level 9, rows 0–3) and the Wyrmspine's
  (columns 38–58, row 124–127) at the same plane x, and the `at` values.
- A new flag must be set somewhere (`level:check --campaign` warns about one only read); a story
  text is edited in `STORY_MAIN` / `STORY_TEXT` and keeps its key (`#line:` tags are carried).
- Houses go north of the streets they face (a roof south of a street hides it from the
  north-looking camera); trees and villagers outside each other's sightlines — the strict checks
  say which.
- Direct a cutscene by the rules the revision after the promo set (2026-10-17;
  [CINEMATIC_CAMPAIGNS.md §13.1](../../ai/CINEMATIC_CAMPAIGNS.md#131-per-cutscene)):
  every held shot moves (a cut, then a `shot … <s> nowait` push of 1–1.5 u at least as long as
  the line's reading time; several lines on one shot get one long push); a member's
  `face <member> down` turns it toward the camera as it is *now*, so re-face the members after
  every cut that turns the camera (villagers keep world facings: `face mira player`); pin members
  after a `teleport` with a zero-length walk (`walk lyra lyra`, `walk lyra <its mark>`), or the
  follow pulls them out of the row; no title card on its subject (the card's text band is y
  0.34–0.65 in every language — the subject beside it, as the lair's `throne-card`, or below it,
  as the Bonfire and the credits); every look point a marker. Moving `throne-card` or the lair's
  card shot: `vanquish.boss.json` asserts the dragon stays right of x 0.82 while the card shows.
- The victory's escape cuts to the square on the same frame as `set village-saved` (no `wait`
  between them): the leaving sky dragon is moved behind the look point then, and a frame of the
  wide shot before the cut would show it jump.
- Run the scripted checks above (the journey too) after a change to the story or a level.

## Writing notes for the translators

Idioms in the English that want a free translation, not a literal one: "lived to wish he hadn't"
(Hesk), "Something always does" (Lyra), "Save the thanks" (Brannoc), "golden hour" (Lyra's joke and
the title card), "while the light holds" (Seraphine), "make a very fine fence" (Lyra's toast),
"breaking in new swordsmen" (Lyra), and Hesk's double meaning "such a fire as this one" (the
bonfire, and the fire that burned the village).

## Known limits

- A script's `home` carries into the chapter variants of the same base level (a real journey
  brought the opening's home for Mira into the festival): the victory and the festival re-home
  Mira and Hesk; a new script that homes a villager must re-home it in a variant that needs it
  elsewhere ([CAMPAIGN_FORMAT.md](../../specs/CAMPAIGN_FORMAT.md)). `vanquish.journey.json` plays the
  real path; the `&story=festival` preset alone has no homes.
- The engine fixes the scripts were written for landed in the review's fix round (2026-10-15): the
  title card above the fader, region banners held through a run, the lock-on released at a
  cutscene, white through the travel, the end card over the running festival, villagers keeping a
  world facing (a pose plays in the faced direction). Open items: [KNOWN_ISSUES.md](../../ai/KNOWN_ISSUES.md).
