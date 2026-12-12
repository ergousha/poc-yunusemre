# The party

> **Status.** **Binding contract** for the party system: villagers who join the player, follow
> them, and fight beside them by a combat rule the player and the story set. Like the other
> contracts it may only be changed additively ([contracts/README.md](../contracts/README.md));
> a package that finds the text impossible to implement as written records the deviation in its
> report and the lead amends this file. Sections are owned by one package each (§10): a package
> edits only its own sections and appends its deviations to §11.
>
> **Relation to the other contracts.** [COMBAT.md](../contracts/COMBAT.md) (the combat rules, the
> enemies' `CombatContext`), [STORY_SCRIPT.md](STORY_SCRIPT.md) (the script language),
> [CAMPAIGN_FORMAT.md](CAMPAIGN_FORMAT.md) (travel, rooms, saves) and
> [AUTOMATION_API.md](AUTOMATION_API.md) stay binding; this document adds to them.

## Contents

1. [Summary and decisions](#1-summary-and-decisions)
2. [Records and saves](#2-records-and-saves)
3. [Rules, presets, classes](#3-rules-presets-classes)
4. [The party in the game (party core)](#4-the-party-in-the-game-party-core)
5. [Companions in combat (party combat)](#5-companions-in-combat-party-combat)
6. [The party UI](#6-the-party-ui)
7. [The story's party commands](#7-the-storys-party-commands)
8. [Test hooks and state](#8-test-hooks-and-state)
9. [The demo: the companions of Cinderwatch Pass](#9-the-demo-the-companions-of-cinderwatch-pass)
10. [Must not change, packages, verification](#10-must-not-change-packages-verification)
11. [Deviations](#11-deviations)
12. [The heroes of Vanquish the Evil Dragon (party package)](#12-the-heroes-of-vanquish-the-evil-dragon-party-package)
13. [The companions of The Bells of Evermere](#13-the-companions-of-the-bells-of-evermere)

---

## 1. Summary and decisions

A villager can **join the player's party** (at most `MAX_PARTY` = 3 members). Out of a fight a
member **follows the player's footsteps** — it walks the path the player walked, a step or two
behind, at the player's pace (the follow of classic console RPGs such as Earthbound). In a fight on a combat
level it **leaves the trail and fights on its own**, by its **combat rule**: which foe to go for,
how far from the player it ranges, when it attacks, uses skills, heals, dodges and falls back. The
rule is one of six **presets** or a custom mix; the **player** changes it in the tactics panel (G,
or by talking to the member) and the **story** changes it with `party rule` / `party set`. Foes
fight back: an enemy can turn on a companion that hits it.

| # | Decision | Chosen | Rejected (why) |
| --- | --- | --- | --- |
| P1 | Who joins | The story decides: `party join <who>` in a script (a talk script's choice, an event). Test hooks join any villager. | An NPC `action: 'join'` (a new NPC action is a catalog change: Starfall's `coverage()` would have to place a joining villager). |
| P2 | The member as an actor | A `PartyMember` of its own (sprite, follow, combat), made per level by the party; the level's `Npc` with that id is **hidden** while it is in the party (on every level and in every chapter variant). | Driving the level's `Npc` (it exists only on its own level: a campaign's travel would lose the member). |
| P3 | Lifetime | The **party** belongs to the game's persistent half (`game.party`, made on demand), the **records** to the story's state (saved with a campaign), the **actors** to the level (made at `attachLevel`, released at `detachLevel`). | Members kept as level objects (a room set aside would keep a stale member). |
| P4 | Follow | The player's **trail** (positions sampled as they walk), each member at its own distance along it; catch-up and a snap behind the player when it falls far behind (§4.2). No collider: a member never blocks the player or a villager. | Steering toward a point behind the player (cuts corners into walls and water, bunches up). |
| P5 | Combat targeting by enemies | Per enemy: core sets `ctx.player` to the view of the enemy's **target** (the player's view, or a companion's) before that enemy's update — the brains are unchanged. With no companion every enemy reads the player's view exactly as before. | Brains made multi-target (every `ai/*.js` rewritten; the boss framing). |
| P6 | Rules as names | The vocabulary (fields, values, presets, classes) is import-free data in `src/engine/level/PartyRules.js` (the story's checks read it in Node); what the names mean in numbers is the game's (`src/game/party/rules.js`). | Numbers in scripts (`party set sela leash 6.5`: unreadable, untestable). |
| P7 | Levels nobody joins on | Nothing changes: no party chunk, CSS, binding, DOM node, program or per-frame work until the first join (`game.party === null`). | — |
| P8 | Programs | A member's sprite uses the player's material kind of the level (lit; `combatFx` on combat levels); its effects reuse the combat's FX batch, markers and bursts. No new program, no light. *(Vanquish's heroes are the exception: their look packages add programs and take the combat VFX lights, made and compiled at load only on a level where their class can fight — §12.5, [COMBAT.md §28 A13–A16](../contracts/COMBAT.md#28-party-allies).)* | A member material of its own (a program compiled mid-game at the first join). |

---

## 2. Records and saves

*(owner: party core; the story package owns `StoryState`'s side.)*

A member is remembered as a `PartyRecord` (`src/game/party/types.d.ts`): `id` (the villager's
id, the key everywhere), `name`, `actor` (its story actor or ''), `preset` / `spec` / `color` (its
look and name-plate colour, from its level object), `cls` (a class, §3), `rule` (its combat rule,
§3) and `level` (the base level id it joined in, '' on a single level).

- `StoryState.party: PartyRecord[]` holds them (join order). The Party writes them after every
  change (`state.setParty(records)`); `toJSON` / `fromJSON` save and read them (untrusted: a record
  whose `id` is no story name, an unknown class or preset, a bad rule field is repaired or dropped;
  at most `MAX_PARTY`). A campaign's save therefore holds the party; a single level's story lives
  for the session (STORY_SCRIPT.md §9.3) and so does its party.
- Runs are atomic (STORY_SCRIPT.md §9.3): a save during a run writes the party as it was when the
  run began, like every other value.
- **Continue / a new journey**: `Game.syncParty()` makes the party when the state holds members and
  brings the actors in line with the records (`Party.syncFromState`). Init calls it after
  `campaign.onStart()`; the story calls it whenever its state is replaced (a new journey, a loaded
  save); the title's *New journey* calls it once more after `campaign.newGame()`. It is idempotent
  and safe at any time: a party made before the level is built attaches its members when the level
  is (`attachLevel`), one made while a level is played attaches them at once.
- `syncFromState` reads the records as untrusted (`sanitizeRecords`, exported by `Party.js`): an id
  that is no story name (`isStoryName`) or a second record of an id is dropped, at most `MAX_PARTY`
  are kept; a bad actor becomes none, a bad preset `villager`, a bad colour the default, a bad class
  the one its weapon makes, a bad rule field the default preset's (`normalizeRule`). Members the
  records no longer hold go (their villagers here come back, at home); new ones arrive behind the
  player; no member is ever made twice (by id). Records that needed repair are written back
  (`state.setParty`), so the next save holds only checked ones. (A save is checked by the story's
  `StoryState.fromJSON` first, §7.6; this is the party's own guard.)
- Records are written (`state.setParty`) after every join, leave and rule change; `level` is the
  campaign's base level id at the join (`campaign.levelId`, '' on a single level).
- Without a story (a test hook's join on a level without one) the party keeps its records itself.

---

## 3. Rules, presets, classes

*(owner: lead; the vocabulary is frozen for this change. The combat package owns the numbers in
`src/game/party/rules.js`.)*

The vocabulary is [`src/engine/level/PartyRules.js`](../../src/engine/level/PartyRules.js):

| Field | Values | Meaning (numbers: `src/game/party/rules.js`) |
| --- | --- | --- |
| `target` | `leader` · `nearest` · `weakest` · `strongest` · `ranged` | the player's lock-on target, else the foe nearest the player · nearest the member · lowest HP fraction · boss, elites, then highest max HP · archers and shamans first, then nearest |
| `distance` | `close` · `mid` · `far` | how far from the player it ranges in a fight (`DISTANCE[v].leash`: 4 / 8 / 13 u — it does not chase past it) and a ranged member's distance to its target (`standoff`) |
| `attack` | `free` · `assist` · `never` | any foe in range · only foes that fight the player or the party (aggroed on one of them, hit by the player in the last 4 s, or the player's lock-on) · no attacks |
| `skills` | `free` · `save` · `never` | combat skills whenever ready · only with mana to spare for a heal (MP after the skill ≥ the heal's cost) · basic attacks only. Heals are not skills: `heal` alone decides them |
| `heal` | `never` · `low` · `half` · `often` | heal the player or a member whose HP fraction is below `HEAL_AT[v]` (0 / 0.3 / 0.5 / 0.75), the lowest first |
| `evade` | `on` · `off` | roll out of an enemy ground marker (a telegraphed attack) it stands in |
| `retreat` | `never` · `low` · `half` | below `RETREAT_AT[v]` of its own HP (0 / 0.25 / 0.5) it falls back behind the player and only heals and evades |

**Presets** (`PARTY_PRESETS`, the panel's order): `balanced` *Balanced* (the default),
`aggressive` *All-Out*, `guardian` *Guard Me*, `support` *Support*, `hunter` *Hunt Casters*,
`passive` *Hold Back* — each a full rule. A rule that matches no preset field for field is
*Custom* (`presetOf`, `ruleLabel`).

**Classes** (`PARTY_CLASSES`): `warden` (spear, melee), `ranger` (bow, ranged), `mystic` (staff,
caster), and the heroes' `cleric` (holy staff, caster), `icemage` (ice staff, caster) and
`greatshield` (tower shield and mace, melee; §12). A villager joins as the class the story names
(`party join sela as warden`), else by the weapon it carries (`classForWeapon`: bow → ranger, staff →
mystic, holy staff → cleric, ice staff → ice mage, tower shield → greatshield, else warden). On a
combat level its sheet is the combat sheet with the class weapon (`memberSpec`); elsewhere its own
look — on a peaceful level whose story poses it (`Game.posed`: its id, actor or name) its
**festival sheet** (`PartyMember.festivalSheet`, FestivalPoses.js: the plain sheet's pixels and
cheer / dance / cower / kneel / bow; `cast` plays `cheer0`, `wind` — `ready`, `victory` — `dance2`),
made once per look and freed with the member.

`normalizeRule(rule, base)` makes any input a full valid rule (unknown keys dropped, bad values from
`base`); every writer of a rule goes through it.

---

## 4. The party in the game (party core)

*(owner: party core — `src/game/party/Party.js`, `PartyMember.js`, `src/game/Game.js`,
`src/game/Npc.js`, `src/game/types.d.ts`.)*

### 4.1 Lifecycle

- `Game.ensureParty()` → the party (once: the party chunk and its UI chunk, `ui.usePartyUI`, the
  G binding). `game.party` is null until then.
- `Party.join(who, { cls, preset, rule })`: a villager of the level being played (id, actor or
  name; or the `Npc`) becomes a member — refused (null) when the party is full, it is a member
  already, or it is not here. Its `Npc` is hidden (`setPresent(false)`); the member appears where
  the villager stood and walks to the player. On a combat level `combat.addAlly(member)`.
- `Party.leave(who)`: the member goes; its villager appears where the member stood (on its own
  level: there as the story has it; on another level it is back at home on its own level).
- `Party.setRule(who, presetOrRule, { source, quiet })` / `setField(who, field, value)`: through
  `normalizeRule`; `source: 'story'` shows a toast `<name>: <rule label>` unless `quiet`. Events
  `join`, `leave`, `rule` on `party.events`.
- `attachLevel()` at the end of `Game._buildLevel` (a built, prepared or kept level alike): the
  members' actors arrive behind the player (§4.2 placement), are registered like the level's actors
  (scene, sprite manager, warm fill `SPRITE_FILL`, the contact-shadow batch on batched / combat
  levels with `makeShadowOnly`), become allies of the level's combat, and hide their villagers.
  `detachLevel()` in `Game._detachLevel` releases the actors (their records stay). A level set
  aside (rooms) keeps no member.
- Hidden villagers: `Party.holds(objOrNpc)` (by id or actor) — every place that shows villagers
  asks it (the story's presence, §7.4; `attachLevel`; `refreshActors` and the maps).

**As built.** `join` refuses a villager the story has away (`npc.present` false) and any join during
a travel (`Party.canTake(npc)`: there, not held, a place free, no travel); the member's sprite starts
at the villager's spot, facing its way, and walks (or, farther than CATCH_UP from its trail point,
runs) to the player; the villager's speech bubble is cleared; the party's walk grid is built ahead
in idle time from the first join on (`_prepareNav`). The first member of a party starts the trail
at the player (`_seedTrail`). **A refused join makes no party**: the join hook (and the story's
`party join` may) asks `Game.canJoin(who)` first — the villager by id, actor or name
(`Game.findVillager`, names and ids coerced to text: level data is untrusted), there as the story
stands, not held, no travel; when a party exists also not a member and a place free — and only
then `ensureParty()`. `leave` on the member's own level (its record's `level`, or a single level)
puts the villager where the member stood, facing the player, shown as the story has it
(`story.present` is asked after the record is gone), and **makes that spot its home**
(`npc.setHome`; with a story also the story's memory of the level, as the script command `home`
writes it — `state.levelMemory(story.levelId).homes[id]`, read back when the level is attached, saved
with a campaign): a `post` / `wander` villager left away from home stays there instead of walking
straight back home through the player. Elsewhere the member goes with a puff of dust (the
`footstep` burst) and the villager is back at its home — at once when it stands on this level, else
when its level (set aside meanwhile) is attached again (`_applyVillagers`: a villager the party hid
and holds no more is put home and shown). The
party remembers the villagers it hid (`_hid`, a WeakSet) and, on the level played, re-hides one that
something shows again (`_hidHere`, checked every frame). A member's speech bubble goes with its
sprite (`PartyMember.detach`: `ui.emotes.clear(sprite, true)`). What `attach` registers it keeps in
`member._reg` (the warm-fill entry, the blob batch that adopted it, the sprite manager) and `detach`
releases exactly those, so a level that failed to build or is set aside keeps nothing of a member.
The sheet's texture is uploaded at `attach` (`renderer.initTexture`): a member arriving with a level
is drawn behind the fader. Programs: a join on Emberfall leaves `renderer.info.programs` at 57, on
Cinderwatch Pass at 63 (`party.follow.json`, `party.follow.combat.json`). Joins, leaves and syncs
call `Game.refreshActors` (map dots, chicken threats) and `Game.refreshPartyLegend`, and refresh an
open tactics panel (`openMenu` again; closed when nobody is left).

### 4.2 The follow

- **Trail.** The party records the player's ground positions as they move (a point every
  ~0.12 u; with the player's height and whether they ran) in a ring buffer long enough for the
  last member. Member *k* (0-based) stands at arc length `spacing · (k + 1)` behind the player along
  it (`spacing` ≈ 1.1 u). It walks there at the speed it needs (at most the player's run × 1.3),
  animates walk / run by that speed, faces where it moves; when the player stops it stops on its
  point, and after a moment turns to face the way the player faces. It never stands on the
  player: the trail point is where the player *was*.
- **Catch-up.** A member more than ~4 u from its trail point (after a fight, a story walk, a talk)
  runs to it — straight while the way is clear, else along the level's walk grid (`combat/Nav.js`;
  the combat's when there is one) — and takes the trail again when close.
- **Snap.** Farther than ~20 u, or stuck 2 s, it is put behind the player (a standable spot near
  the trail, preferably off-screen) with a small dust burst.
- **Teleports** (`Game.teleport`, `talkTo`, a respawn, a travel's arrival, `party.onTeleport`):
  the trail starts again at the player; members are placed behind the player on standable spots
  (fanned out, facing the player's way).
- No collider. Ground height as a villager (damped). A member does not follow while the map, the
  journal or the tactics panel is open (play pauses), nor while a story directs it.
- On big levels a member is never throttled (it is always near the player).

**As built** (`Party.js`: `Trail`, `Party.update` / `_follow`; `PartyMember.js`: `stepToward`,
`stand`, `_gait`). A party, not a train: each member reacts a beat after the one before it, eases
in and out, keeps a spacing of its own, steps aside where it would hide the player and makes way
when the player walks into it. The numbers are constants at the top of `Party.js`:

| Constant | Value | Use |
| --- | --- | --- |
| `SPACING` | 1.1 u | member k's arc length behind the player: `SPACING · (k + 1)` (plus its jitter, sway, reaction and hang) |
| `SAMPLE` / `TRAIL_CAP` | 0.12 u / 400 points | the trail (≈ 48 u; `x, y, z, run` per point, a ring buffer, nothing allocated per frame) |
| `MAX_SPEED` | 5.6 × 1.3 u/s | the player's run × 1.3 |
| `TAU` / `MIN_PACE` | 0.16 s / 1.2 u/s | follow pace `min(MAX_SPEED, pace + gap / TAU)` (feed-forward: the pace of the trail point it follows); a member finishing its approach walks at least `MIN_PACE` |
| `REACT` | 0.06 s | member k follows the trail point of `REACT · (k + 1)` s ago: it sets off and stops a beat after the one before it (`_lagged`: a 48-frame history of the player's way, pace and whether it walked) |
| `ACCEL` / `BRAKE` / `SLOW` / `STOP_PACE` | 16 u/s² / 22 u/s² / 60 u/s² / 0.6 u/s | it speeds up over ≈ 0.2 s; it brakes into a goal that stands along `√(2 · BRAKE · gap)` (from a walk in ≈ 0.15 s — so it trails its goal by that braking distance, ≈ 0.23 u at a walk, ≈ 0.7 u at a run); it slows down at most `SLOW` otherwise (a goal that comes toward it: a few frames, never one); the last centimetres at least `STOP_PACE` |
| `STAND_AFTER` | 0.1 s | the player stands once it made no step this long (a frame held up by a wall or a turn is no stop) |
| `JITTER` / `SWAY` / `SWAY_LEN` | ± 0.08 u / ± 0.1 u / 6.5 u | spacing: each member's own offset and a slow sway along the way, phase and offset seeded by its id (`hashString`: no randomness) |
| `LATERAL` / `SHARE_ON` … `SHARE_FULL` / `DEPTH_ON` … `DEPTH_OFF` | 0.8 u / 0.35 … 0.75 / 2.6 … 3.6 u | the trail runs toward the camera: the member walks `LATERAL` to the side (below) |
| `LATERAL_TAU` / `LATERAL_BACK` / `SIDE_SWITCH` | 0.12 s / 0.2 s / 0.3 u | the side offset eased out / back; a side kept until the trail point lies this far on the other side of the player's column |
| `HANG` / `HANG_TAU` | 1.6 u / 0.25 s | walled in where it would step aside: it hangs back (below) |
| `CLEAR_SIDE` / `CLEAR_FAR` / `CLEAR_BEHIND` | 1.05 u / 2.8 u / 0.1 u | screen-clear rest spots and placements (below) |
| `REST_YAW` / `YAW_SETTLE` | 0.15 rad / 0.25 s | the camera turned this far while the player stands and is still again: the rest spots are worked out again |
| `REST_PACE` / `REST_RUN` | 3.4 u/s / 3 u | to a rest spot (or out of the way) it walks; it runs only from farther |
| `WAY_AHEAD` / `WAY_SIDE` / `WAY_CLEAR` | 2.2 u / 0.75 u / 1.05 u | make way (below) |
| `COVER` | 0.03 | the silhouette fade: a member nearer the camera covers this share of the player's body on screen |
| `ARRIVE` | 0.05 u | standing on its spot |
| `CATCH_UP` / `REJOIN` | 4 u / 0.9 u | catch-up from / back to the trail |
| `SNAP_DIST` / `STUCK` | 20 u / 2 s | the snap |
| `GAP` / `APART` | 0.8 u / 0.6 u | the player stands: no member rests nearer the player / another member |
| `JUMP` | 2.5 u | the player moved farther in one frame: handled as a teleport (a script's `teleport`, an arrival not through `Game.teleport`) |
| `TURN_AFTER` | 0.6 s | standing this long, a member faces the player's way (re-applied every frame: a camera turn keeps it); it shows the player's own sprite direction (a diagonal facing picks one by the sprite's hysteresis) |
| `PLACE_MOVE` | 0.3 u | members put behind the player wait there until the trail grew this much |

- **Gait**: walk / run / idle by the speed it really made (smoothed; run above 4.4 u/s, back to the
  walk below 3.8; idle after 0.08 s still), the animation speed by its pace; on a run's contact
  frames a small `footstep` burst as the player's.
- **Following**: while the member "sees" the player walk (a beat late: `REACT · (k + 1)` s) it
  steers to the trail point at its spacing plus the player's way since then (and the hang of the
  members before it and its own); while it does not (the player stands, or set off a moment ago) to
  its rest spot. Its pace is eased (`follow.v`): `ACCEL` up, the braking curve down.
- **The side** (`_lateral`, `follow.lat`): where the way from the player to the member's trail point
  runs down the screen (its screen-down share between `SHARE_ON` and `SHARE_FULL`, faded out again
  between `DEPTH_ON` and `DEPTH_OFF` u down the screen, where it hides nothing) the member would
  stand in front of the player: it walks up to `LATERAL` u to the side, out of the player's column
  on screen — the side its trail point is on, else the side it stands on, else by its place (0
  right, 1 left, 2 right; kept with a `SIDE_SWITCH` hysteresis). Only where it can stand and walk to
  from its trail point (else half, else none), and never into a corner: a goal it cannot walk to
  straight, or a member held up by a wall (stuck 0.2 s), goes back onto the player's way at once.
  Setting off from a rest spot it starts from the side it stands on (no cut across behind the
  player). **Hang back** (`follow.hang`): for the share of the offset it could not take (a passage,
  a bridge, stairs) it falls back up to `HANG` u more trail, it and the members after it — far
  enough down the screen not to hide the player.
- **Resting**: when the player stops the rest spots are worked out once (`_computeRest`), again
  after a camera turn of `REST_YAW` once the camera is still: a member that was not following the
  trail (it stood, or stepped out of the way) keeps its spot when that is a good one near the
  player; else its natural spot — its trail point, to the side it walked on —, unless that lies
  within `GAP` of the player (a trail that folds back on itself), within `APART` of an earlier
  member, or **in front of the player on the screen** (`_screenClear`: below the player, within
  `CLEAR_SIDE` of its column and `CLEAR_FAR` down the screen; up the screen is always clear); then
  the spot around the player (rings of 1.1 – 2.8 u, 24 ways) nearest to the natural one — beside or
  behind the player — that keeps all three, standable and reachable in a straight line from its
  trail point or where it stands; without one, the nearest that keeps the first two; else where it
  stands. It walks there (`REST_PACE`). While the player stands, a member whose straight way would
  pass within 0.6 u of them goes round them (a waypoint 0.85 u beside the player on its side:
  `_roundPlayer`) — a villager who joined in front of the player walks round them to its place.
- **Make way** (`_makeWay`, `follow.way`): a member (not in catch-up) ahead of the walking player's
  step, nearer than `WAY_AHEAD` u and within `WAY_SIDE` u of its line, steps aside to `WAY_CLEAR`
  u from that line — up the screen when that step runs up / down it, else the side it stands on
  (else the other; standable and reachable) — and waits until the player has passed it (it rests
  there when the player stops meanwhile: `wayHold`). With no room to step aside the player walks
  through it (no collider).
- **The silhouette fade**: every frame of the follow the party works out whether a member nearer
  the camera covers more than `COVER` of the player's body on screen (`coversPlayer`: the sprites'
  quads projected, their bodies — the middle 44 % of the width, the lower 80 % of the height); the
  game fades the player's x-ray silhouette out meanwhile (`Player.fadeSilhouette`: opacity over
  0.15 s, no colour or depth write when faded out; a material value, no program) — its 1.3 u pull
  is about one member's spacing along the view ray: it painted a pale ghost of the player over a
  member in front of it. Never called on a game without a party.
- **Catch-up** runs straight while `Nav.lineClear` (or, without a grid yet, a sampled standable
  line) says the way is clear, else along a path on the walk grid — `combat.nav` on a combat level,
  else the party's own `Nav`, built ahead in idle slices from the first join and when a level is
  attached with members (as the story's) and dropped when live story objects change the level
  (`Game.repaintLevelMap`). A path is asked again every 0.5 s at most. With **no path on the grid**
  (closed where the player squeezed through — Emberfall's lamppost beside the brick house — or the
  ends in parts it does not join) it runs back **along the trail** (`_trailStart` / `_trailWay`,
  `follow.crumb`): from the nearest trail point it can walk to straight, on toward the player — to
  the farthest point a few metres ahead it can walk to, else the next one. With no way at all (none
  on the grid, no trail point within reach) it is put behind the player at once (the snap) rather
  than running into a wall for `STUCK` s. It rejoins the trail within `REJOIN`.
- **Snap**: the first standable trail point behind its own (up to 30 u of trail, within 16 u of the
  player) that the camera does not see — it runs in from there (catch-up) —, else the first
  standable one, else a spot around the player; a `footstep` burst where it lands. A member stuck
  `STUCK` s (wanting to move, making < 25 % of it) snaps too.
- **Placement** (`placeBehind`, teleports, `attachLevel`, a sync's new members): the trail is seeded
  with a straight line of standable points behind the player (the way they face; else the most open
  of a fan of ways ±30° … 180°, as long as the ground allows up to the last member's place). Member
  0's first choice is on it at `SPACING`, members 1 and 2 fanned out (1.6 u back, 0.85 u to either
  side), then the trail at their own distance, then the spots around the player (1.1 – 2.8 u, from
  behind round to the front) — **screen-clear ones first** (facing up the screen, "behind" is in
  front of the player on the screen: they stand beside it), then any; then a wider and finer search
  (0.8 – 4 u, 16 ways) — always standable, reachable in a straight line from the player and apart
  from each other; they face the player's way and wait (`follow.mode` 'placed') until the player
  walks on. The wide search also takes a spot round one corner (reachable straight from a
  standable spot the player reaches straight). With no such spot anywhere (a pocket too small for
  three) the member is put on the player's own spot, in catch-up (`stats.unplaced`). A teleport moves every member but one a script
  directs or one talking.
- **Held** (`follow.held`: 'combat' while `member.combat.active`, 'script' while directed, 'talk'):
  the follow only keeps it on the ground; a member put behind the player that is held follows the
  trail from then on ('placed' → 'trail': its rest spot was where it stood); let go, it takes the
  trail again (catch-up when far) and the rest spots are worked out again. A member a finished
  story run left directed is released after 0.5 s without a run, walk or background run holding it
  (`_scriptDone`; StoryRunner releases members itself at a run's end).
- **Pause**: `Game.update` runs `party.update` only while playing with no map, journal or tactics
  panel open.

Measured (Emberfall, real key presses, the review's scripts; before → after): the player's body
covered by the members in front of it walking north 56 % → 2.5 % on average (one member) and
65 % → 2.6 % (three; largest frame 3 %), at rest after it 56 % / 66 % → 0, after a camera turn at
rest 1 % → 0; running north 60 % → 5 % (largest frame 62 % → 8 %);
members set off 4 / 7 / 11 frames after the player and stand still 8 / 10 / 14 frames after it
(before: all three in the player's frame, from a walk).

### 4.3 Talk

A member offers **Talk** like a villager (`_findInteractable`; not while it fights or is down).
Talking runs, in this order: its talk script (the story's: the villager's `talk`, else its
actor's — `StoryRunner.talkFor(member)`, §7.5), else the **party conversation**: the member's
line and a choice — *Tactics…* (opens the panel on it), *Part ways* (asks again, then `leave`),
*Carry on*.

**As built.** `_findInteractable` also skips a member a script directs, one talking, and one on the
move (smoothed speed > 0.5 u/s: a party walking behind the player flashes no prompts). `_interact`
calls `Party.talk(member)`: `story.talkFor(member)` → `story.talk(member)` when it returns a script,
else the conversation (`Party._converse`): one of four lines (by the member's id and the
conversations so far this session), the three choices; *Part ways* asks *You want me to stay
behind?* (*No — stay with me* / *Yes, part ways*), says goodbye and leaves; *Tactics…* opens the
panel (`Game.togglePartyMenu(true, id, { force: true })`) once the window has closed.
`Game.talkTo(id)` falls back to the member with that id when the villager is hidden: the member
steps up to the player (`Party.standBeside`: 1.15 u in front, else beside, else behind, standable
and reachable) — the player is not moved. `talkTo` refuses (false) while the tactics panel is open:
the panel holds play and the story (StoryRunner waits while `partyMenuOpen`). "While it fights" is
`member.combat.active` (§5.5): a fight on — not the combat's 3 s linger after its last foe — so a
companion is talked to at once when a fight ends (`talkTo` on the next frame; Space once the follow
has it standing), unless an action of its is still running, it is down, or a Mend of its is due
(§11 PC27, KNOWN_ISSUES PARTY-17).

### 4.4 Input, HUD, maps

- **G** (`party` action; bound by `ensureParty`) opens / closes the tactics panel while playing
  (not in a dialog, the map, the journal, photo mode, a cutscene or while the combat locks the
  player). Open, it pauses play like the journal (combat inactive). Esc closes it. The controls
  legend gains *G — Party* (the combat legend too) once someone joined.
- The party HUD (`ui.party.frames.update(party.frames())`) every frame while playing; hidden in
  photo mode, cutscenes and on the title screen.
- Minimap and world map: one dot per member (`map.party`, live positions; drawn by the UI, §6.3).

**As built.** `Party.wireUI()` (called by `ensureParty` after `usePartyUI`, again by `openMenu`) sets
the panel's `onSound` (`menuOpen` / `menuClose` / `menuMove` / `menuSelect` → the SFX `open` /
`close` / `blip` / `confirm`, volume 0.5) and `onClose` (notes the frame it closed in); `openMenu`
sets `onRule` (`setRule(id, rule, { source: 'player' })`) and opens it with every member (focus:
`who`); `setRule` from the story or a test calls `panel.setRule` while it is open.
`Game.togglePartyMenu(open, who, { force })` is the one way in (G, *Tactics…*, the
test hook; the story's `party menu` may use it too): it refuses outside play, in a dialog, over the
map or the journal, in photo mode, a cutscene (`ui.cutscene`), while the combat locks the player and
in the engine frame the panel last closed in (`party.closedFrame`, set by `closeMenu` and the
panel's `onClose`) — `force` skips all but the mode; with nobody in the party it toasts *No one
travels with you.* Opening hides the prompt and calls `combat.onMapOpen()`. `Game.update` folds
`partyMenuOpen` into its `mapOpen` gate (player frozen, combat inactive, no follow); G or Esc close
it there (the `party` press is consumed). The map, the journal and photo mode do not open over it.
The legend line comes from `Game._controls()` / `_legendExtra()` while `party.count > 0`; a change
re-sets the peaceful legend, or on a combat level `combat.legendExtra` and `combat.refreshLegend()`.
The binding is G (`Game._bindParty`); a member's talk (*Tactics…*) opens the panel too. The line
is `PARTY_CONTROL` (`{ keys: 'G', label: 'Party', id: 'party' }`). *(Since 2026-10-14 the game is
keyboard and mouse only: the pad notes that stood here and the
line's `pad: false` mark went with the gamepad; §11 C14 is moot.)* `_bindParty` runs
again in every `_buildLevel` while a party exists: a combat level's CombatSystem puts back, when
it goes, the bindings it saved at its load — from before a party made on that level, which lost G
on the next level. The HUD frames are fed every frame while
playing and shown only then (`_updatePartyHud`: hidden in photo mode, a cutscene, on the title and
with nobody in the party; `update([])` when hidden). `refreshActors` keeps held villagers off the
maps and the chickens' threats, and sets `map.party` (and adds the members to the chickens'
threats) only once a party exists.

### 4.5 The story's staging

A member has the members `StoryRunner` uses on an `Npc` (`id`, `name`, `position`, `sprite`,
`present`, `talking`, `directed`, `storyObj`, `storyTalk`, `def`, `interactPoint`, `talkRadius`,
`beginTalk`, `endTalk`, `direct`, `release`, `walkStep`, `stopWalk`, `placeAt`, `setHome` (no-op),
`teleportHome` (behind the player)). A script's `<who>` that names a member finds the member
(§7.4). A directed member neither follows nor fights; `release` (the run's end) gives it back to
the follow (catch-up).

**As built.** `walkStep(dt, x, z, running)` walks it at 2.6 u/s (running 5.2) through the terrain
and colliders (`moveBy`, radius 0.3), facing and animating as it goes; `stopWalk` stands it idle;
`placeAt` puts it on the ground at once; `teleportHome` puts it behind the player
(`placeBehind([member])`); `storyObj` is the villager's level object while the member is on that
villager's level, else `{ id, actor }`; `talkRadius` 1.6. The follow keeps a directed member on the
ground (`followGround`).

**Its text.** A member's texts are translated by the keys the data holds for them
([I18N.md §4.8](I18N.md#48-call-sites)). On its villager's level they are the villager's level
object's (`storyObj`: its title, its talk script's `#line:` tags, its dialogue pages); on any other
level the member talks with its story actor's talk script, whose lines carry their own tags. A
stand-in made from the record (`{ id, actor }`) holds no title and no pages. Its name is shown as a
term (`memberName` in Party.js: a villager named `Villager`
shows the UI string `game.default.villager`), in the frames, the tactics panel, the rule toasts and
the party's conversation.

---

## 5. Companions in combat (party combat)

*(owner: party combat — `src/game/party/MemberCombat.js` (new), `src/game/party/rules.js`,
`src/game/combat/CombatSystem.js`, `Enemy.js`, `Projectiles.js`, `Hitboxes.js`, `hooks.js`,
`src/game/combat/types.d.ts`, the COMBAT.md section it adds.)*

### 5.1 Allies

- `CombatSystem.addAlly(member)` → a `MemberCombat` (implements `AllyCombatView`), stored in
  `combat.allies` and as `member.combat`; `removeAlly(member)` drops it (its target, tokens, hit
  tags and markers released). Combat's `dispose` drops all.
- The member's stats: its class's `CLASS_STATS` at the **player's level** (the party levels with
  the player): HP, MP, ATK, DEF. Kills by a member give the player XP and loot as the player's
  kills do; the combat's kill count counts them.
- **When it fights** (`active`): while the combat is `engaged`, or a foe has it as its target, or
  it is down. Otherwise the follow drives it (§4.2; it catches up). *(As built, §11 PC1 and PC27:
  while a fight is on — `combat.fightOn()`: the boss fight, a foe still aggroed, a hit-stop or slow
  motion —, not in the combat's linger after its last foe, where only a Mend due keeps it.)* A member that has been out of
  a fight for 2 s regains HP and MP quickly (≈ 10 % / s) and a downed member gets up with 30 %.
- **Frame order.** Each combat sub-step: the player's kit, then the allies (`MemberCombat.step`),
  then the enemies (with `ctx.player` per target, §5.3), projectiles, `_resolve`. `afterPlayer`
  separates allies too and writes their sprite speeds. Nothing advances while combat is inactive
  (dialog, map, tactics panel, photo).

### 5.2 The kit (per class; numbers in `rules.js`, tuned by the combat package)

| Class | Basic attack | Skill (`skills`) | Heal (`heal`) |
| --- | --- | --- | --- |
| warden | spear thrust combo (2 hits, sector ≈ 1.7 u) | *Sweep*: a spin around it (r ≈ 2.2 u), knockback | *Mend*: heals the lowest ally below the threshold |
| ranger | arrow (a player-side projectile, range ≈ 12 u) | *Volley*: three arrows fanned | *Mend* |
| mystic | ember bolt (the player's bolt projectile, smaller splash) | *Flare*: a delayed burst on its target's spot | *Mend* (stronger) |

The heroes' kits — cleric, ice mage, greatshield, each with a second skill (and the cleric's raise) —
are [§12.2](#122-the-kits-kit-frames-at-60-hz-every-hero-also-rolls-as-55).

Poses from the combat sheet (`sheet.poses`: `wind`, `slash`, `follow`, `thrust`, `spin`, `cast`,
`aim`, `hurt`, `tuck`, `roll`, `down`) with `sprite.setFrame`; locomotion with `play`. Effects
through the combat's `fx` / bursts / projectiles (already warmed). Allies' attacks show **no**
ground markers (only enemy attacks are telegraphed). Hit numbers in the ally colour.

### 5.3 Enemies against allies

- Each enemy has a **target**: the player (default) or an ally. Before an enemy's update core sets
  `ctx.player` to its target's view (a `PlayerView` per ally: position, radius 0.3, body
  [0, 1.8], facing, velocity, alive (not down), invulnerable, dodging, action, swing, sealed) and
  back to the player's after the loop. With no ally nothing changes (P5).
- Switching: an enemy hit by an ally switches to it when the ally is nearer to it than the player
  (and holds it ≥ 2.5 s); every 0.5 s an enemy whose target is an ally goes back to the player
  when the ally is down or gone, or the player is clearly nearer (< 0.6 × the distance). The boss
  and its adds always target the player (their area attacks still hit allies).
- Enemy hitboxes and projectiles resolve against allies too (after the player; one hit per tag per
  target), with the player's damage formula against the ally's DEF; hitstun / knockback / down.
  Allies have i-frames while rolling. No friendly fire.
- `engaged` stays the player's (an aggroed foe within 16 u of the player).
- Separation: allies are pushed by enemies (ally mass 3) and by each other; an ally never pushes
  the player (it yields entirely).
- Boss arena: when it closes, allies within 12 u are placed inside behind the player; while it is
  closed they are held inside like the player; outside ones wait at the gate (they follow again
  when it opens).
- The player's death: allies stop (invulnerable, idle); the respawn puts them behind the player
  (`game.teleport` → `party.onTeleport`) at full HP. A waystone's rest and the story's `heal`
  refill them.

### 5.4 The AI (per sub-step decision, re-planned ≈ every 0.25 s)

In order: down → nothing; retreat (`retreat`) → move behind the player away from foes; evade
(`evade: on`, standing in an enemy marker whose fill is ≥ 0.3 and < 1) → roll out; heal (§3) →
*Mend* when MP allows (cooldown); skill (`skills`) → when ready and a cluster / target suits it;
attack (`attack`, `target`) → pick the target (only foes within `leash` of the player plus reach;
not dummies; not the boss's arena from outside), approach (melee: to reach; ranged / caster: to
`standoff` with line of sight) along the walk grid when the straight way is blocked; else hold a
spot beside the player (≈ 1.8 u, the side away from the nearest foe). Seeded (no `Math.random`);
deterministic with `&fixedstep=1`.

A boss may steer them in its own fight: its brain state's `allyHints` (`MemberCombat._hints`,
read while it is the fight's boss and alive) names ground to keep off (`unsafe`: every spot a member
chooses — to strike, shoot, step aside, hold, fall back or roll to — goes through `_enterable`), telegraph
styles to roll out of as out of the `enemy` one (`evade`), and where it comes up next (`focus`: a
member with nothing to strike waits there, `_focusStep`). Only Old Gullet gives hints (§13); every other
fight is unchanged.

### 5.5 As built (party combat)

The code: [`src/game/party/MemberCombat.js`](../../src/game/party/MemberCombat.js) (a member's
fight), [`src/game/party/rules.js`](../../src/game/party/rules.js) (`DISTANCE`, `HEAL_AT`,
`RETREAT_AT`, `CLASS_STATS`, `ALLY`, `KIT`), the combat side in
[`CombatSystem.js`](../../src/game/combat/CombatSystem.js); the combat contract's view of it is
[COMBAT.md §28](../contracts/COMBAT.md#28-party-allies). Deviations from §5.1–5.4: §11 rows PC1–PC27
(PC15–PC26: the fixes and the balance pass after the play-test review; PC27: talk after a fight).

- **API.** `combat.addAlly(member)` → the `MemberCombat` (null before the combat's `load`; again
  for the same member: the one it has); `combat.removeAlly(member)`; `combat.allies`;
  **`combat.healAllies()`** → every companion full HP / MP and up again (the story's `heal` calls
  it, falling back to each `member.combat.refill()`; also the `healAllies` hook) — the count.
  **`combat.fightOn()`** (PC27) → is a fight on for the companions: `engaged`, and the boss fight
  runs, the combat clock is held or slowed (hit-stop, slow motion), or an awake foe is still aggroed
  anywhere — false the moment the last foe of the fight dies, walks home or is taken away, where
  `engaged` lingers `ENGAGE.linger` (3 s) of free play for the music, the look and the HUD; read
  live (a hook's kill or the story taking a foe away between frames counts at once; a teleport
  does not end it: a foe still aggroed anywhere holds the companions until it gives up or the
  linger ends — the `far` case of `talkAfterFight`); only `MemberCombat` reads it.
  `MemberCombat` implements `AllyCombatView` (`active`, `down`, `hp`, `hpMax`, `mp`, `mpMax`,
  `refill()`, `onTeleport()`) and adds `info()` (the state row of §8), `id`, `cls`, `kills`,
  `target`, `mode`, `action`, `counts`.
- **Stats** at the player's level `L`: `CLASS_STATS[cls]` + `perLevel × (L − 1)` (HP, MP rounded).
  At L 3: warden 98 HP / 36 MP / ATK 8.8 / DEF 4.9, ranger 75 / 36 / 10.4 / 3, mystic 70 / 72 /
  9.7 / 3 (the player: 124 HP, ATK 18, DEF 6). ATK × `ALLY.partyAtk` by the members in the fight:
  1 / 0.85 / 0.72 for one / two / three. A member that heals `often` (Support) waits twice as long
  after a basic attack and for its skill (`ALLY.healerPace` 2). The player's level-up fills the
  members up too; any change of the player's level keeps their HP / MP fractions (PC20). *(Before the balance pass,
  PC25: warden 115 / 36 / 15 / 7, ranger 91 / 36 / 13.4 / 4.4, mystic 84 / 72 / 12 / 4.4, no
  party factor.)*
- **Regeneration.** In a fight 0.8 MP / s; out of one (no fight on — `fightOn()` off, PC27 — and
  no foe after it) for 2 s: 10 % of max HP and MP per second, and a downed member gets up (24 f,
  pose `tuck`) with 30 %.
- **When it fights** (PC1, PC27). `active`: not while a script directs it or it talks; then down,
  an action running, a foe after it, the player fallen, or a boss arena closed; else while a fight
  is on (`fightOn()`) and it is within 18 u of the player. In the combat's linger after the last
  foe (`engaged` for 3 s more: the music, the look, the HUD, the rest and shop refusals) a member
  is the follow's again — and can be talked to — unless a Mend of its is due (`_mendDue()`: its
  rule heals, off cooldown, the MP, someone up below the threshold): a healer stays for that one
  Mend, or comes back from the follow for it when its cooldown or MP comes round before the linger
  ends — one Mend at most (heal cooldowns are longer than the linger).
- **The kit** (`KIT`; frames at 60 Hz; each class also has the dodge `roll`: 20 f, i-frames f1–13,
  3 u, cooldown 1.1 s):

  | Class | Basic | Skill (MP, cooldown) | Mend (MP, cooldown, heal, range) |
  | --- | --- | --- | --- |
  | warden | thrust 20 f (sector r 1.7 / 35°, mv 1.0, kb 0.5) then at once while in reach a second 26 f (r 1.8, mv 1.3, kb 1.2); 0.75 s pause; starts within 1.35 u + the foe's radius | *Sweep* (10, 7 s): spin 32 f, circle r 2.2 at f10–13, mv 1.3, kb 2.2, super armour to f16; ≥ 2 foes within 2.5 u, or an elite / the boss in reach | 10, 6 s, 25 % + 6, 8 u |
  | ranger | arrow 26 f (release f14; 16 u/s, range 12, mv 1.0), 0.5 s | *Volley* (9, 7 s): three arrows ±12° (mv 0.9 each); ≥ 2 foes within 3 u of the target, or an elite / the boss | 10, 6 s, 25 % + 6, 8 u |
  | mystic | ember bolt 26 f (release f14; 12 u/s, range 11, mv 1.15, splash r 0.8 mv 0.45), 0.75 s | *Flare* (12, 8 s): cast 30 f, a burst on the target's spot 0.7 s later (circle r 1.9, mv 2.2, kb 1.5) — no marker; ≥ 2 foes within 2.3 u of the target, or an elite / the boss | 12, 4.5 s, 35 % + 10, 9 u |

  Poses: wind / thrust / follow (thrusts), spin, aim / follow (arrows), cast / follow (bolt,
  Flare, Mend), tuck / roll (roll), hurt, down / tuck (knockdown), down (down). Effects: `thrust`,
  `spin`, `impact`, bursts `healGlow`, `magicBurst`, `emberBurst`, `sparkle`, `hitSpark`,
  `footstep`; sounds `swing`, `swingHeavy`, `whirl`, `arrow`, `bolt`, `hexBurst`, `pickup`, `dodge`,
  `hurt`, `playerDown`. Mend heals the lowest HP fraction below the threshold among the player and
  the members up (itself included); a downed member is not raised by it.
- **Getting hit.** Hit stun 14 f (slide 10 f) then 0.5 s i-frames (blink); knockdown (`knockdown`
  or kb ≥ 2.5) 36 + 18 f then 0.6 s; a hit without knockback does not interrupt Mend or Flare;
  Sweep has super armour. Flat damage (magma) only takes HP. At 0 HP it is down: the foes after it
  turn to the player at once, it lies (pose `down`, invulnerable) until the fight is over.
- **Separation.** Only a member the combat drives (a follower has no collider, P4), up and not
  rolling: against ground enemies by inverse mass (3 against the enemy's; an armoured one plows
  through), against another member evenly, and it gives way to the player entirely.
- **Where it stands and how it aims** (the review fixes; rows PC15–PC24, PC26). A warden strikes from a
  spot round its foe that is not in front of the player on screen while another is free, and
  steps to one between thrusts; it gives up a foe it cannot reach in height after 1 s. A shooter
  shoots only from within its leash + 0.75 u of the player (and from on screen when a spot there
  sees its target) and leads a moving target. Mends are reserved (one healer per target and
  threshold) and checked again at the heal frame; a Support member keeps its hands free for them
  (PC25). A member holding beside the player sets off only
  beyond 1 u and faces one foe steadily. A member goes round the player in its way. The party level
  is kept through any change of the player's level (HP and MP fractions). A foe not yet in the fight
  is a target only within 6 u of the player, never an elite or the boss.

---

## 6. The party UI

*(owner: party UI — `src/engine/ui/PartyPanel.js`, `PartyFrames.js`, `party.css` (new),
`src/engine/ui/UI.js`, `Minimap.js`, `src/engine/ui/types.d.ts`, `src/game/party/partyUI.js`,
the ui module page.)*

### 6.1 The tactics panel (`PartyPanelLike`)

A modal parchment panel in the journal's style (`story.css` look; its own `party.css`): a tab per
member (name in its colour, class); the six presets as cards (label, help; the current one marked,
*Custom* when none); below, the seven fields as rows with ◀ value ▶ (label, the value's hint).
Input as the Journal's (it binds no key, UI-01): `update(dt, input)` — called by `UI.update`
while it is open — reads the game's actions with `input.consumeAction?.(name) ??
actionPressed(name)`: `up` / `down` (W S, ↑ ↓) between rows, `left` / `right` change a value
or move between preset cards, `confirm` (Space / Enter / F) picks, `camLeft` / `camRight`
(Q / E) switch member, `cancel` (Esc) closes — `update` then returns true and
`onClose` runs. The game opens and closes it with its `party` action (G); while it is open the
game pauses play like the journal, so the consumed actions reach nothing else. Mouse: click
anything; a click outside closes (reported by the next `update`). Every change calls
`onRule(id, rule)` at once and shows the new rule; `setRule` updates what it shows. Sounds through
`onSound`. Opens and closes with the journal's motion.

**As built** ([`PartyPanel.js`](../../src/engine/ui/PartyPanel.js), `.lu-party`, a root child at
z 7 — the journal's and the world map's layer; the game never opens two of them):

- **Layout** (the pixel UI after mockup G since 2026-10-09; sizes in
  [PIXEL_UI.md §5](PIXEL_UI.md#5-component-recipes)). A centred L window, 608 × 328 art px (up to
  342 tall), on G's stepped veil; the HUD and the minimap hide under it. Header *PARTY ◆ TACTICS*
  with the member pips (Q / E) and the key hints (↑↓ Choose · ←→ Change · Space Pick · Esc /
  `closeKey` Close). The left column (140 art px): the member's 68-px portrait from its character
  sheet (`PartyPanelMember.portrait`), the name, the class icon (`clsId`), role · weapon, the
  class's help, PARTY n/3 with three 40-px slots, and the note box — the focused row's help, and a
  rule's hint whole where its row cuts it (on a narrow window every hint). The right column:
  *Presets* (its heading ends with the member's tactic now, *Custom* when the rule matches none)
  as a 2 × 3 grid of cards (icon, label, help; the member's preset gilt with a check mark), then
  *Rules*: seven 19-px rows `LABEL  ◀ value ▶  hint` with pips under the value. It reflows to the
  screen rather than being scaled (480 wide at 1024 × 768); the body scrolls only when the window
  is too short — then every focus move scrolls the focused card or row into view. Texts arrive
  translated (`party` strings, `partyUIClasses()` registers them).
- **Focus.** The rows are the grid's two rows, then the seven fields. `up` / `down` move between
  them (wrapping; on the grid the column is kept). On the grid `left` / `right` move between the
  six cards in reading order (wrapping) and `confirm` picks the focused card (its whole rule; the
  card flashes; picking the member's current preset again changes nothing). On a field row `left`
  / `right` change the value and `confirm` takes the next one (both wrap). The focus is the
  gilt selection band and the nudging gem cursor on a row, a gold ring and the cursor on a card.
  `open()` puts it on the member's current preset card (the first card when *Custom*); another
  member keeps the row.
- **Data.** Everything comes from `open(opts)`: names and texts set with `textContent` only,
  looked up by own keys (`"constructor"` is no value), a member without an id or a duplicate id
  dropped, its rule made full against `opts.fields` (a bad value: the first preset's), its colour
  parsed by a canvas into `#rrggbb` (anything else: the gold default; no `url()` or `;` reaches a
  style) and, for its name, mixed toward cream where it is too dark to read on the panel.
  `open()` while open shows the new data — the focus row kept, and the member shown kept when
  `opts.focus` names no member that is there (the first member if the one shown left; a focus that
  names one wins); with no member nothing opens.
- **Changes.** Every change calls `onRule(id, rule)` with a copy of the member's **full** rule (all
  seven fields; `normalizeRule(rule)` returns it unchanged). `setRule(id, rule)` (the story changed
  it) shows it without calling `onRule`; an unknown id is ignored.
- **Closing.** `close()` — by the panel itself (`cancel`, a click outside, reported by the next
  `update`, which returns true) or by the game — calls `onClose` once (`isOpen` is false by then).
- **Sounds** (`onSound(name)`, `PartySound` in `src/engine/ui/types.d.ts`): `menuOpen`,
  `menuClose`, `menuMove` (the focus moved: a row, a card), `menuSelect` (a change: a value, a
  preset picked, another member). Suggested SFX (AudioSystem): `open`, `close`, `blip`, `confirm`.
- **Extras for tests** (not on `PartyPanelLike`): `memberId`, `focus` (`'presets'` or a field's
  key), `focusedPreset`, `rule` (a copy of the shown member's).

### 6.2 The party frames (`PartyFramesLike`)

Under the player's vitals (combat) or the location plate (peaceful): one compact frame per
member — a colour chip, name, class · tactic; on combat levels thin HP and MP bars, *Down* when
down, a subtle pulse while fighting. `update(list)` diffs and touches the DOM only on change.

*(Pixel UI, 2026-10-09: each frame is G's `partyFrame` — a band with a hairline, the member-colour
gem, the NAME in small capitals (cut with an ellipsis when long), Lv and level, class · tactic; HP
48 × 4 over MP 48 × 3 art px, canvases repainted in place, the numbers beside them; 22 art px tall
(24 in CJK), 13 without bars, 16 compact; a `tl` group 4 art px under the vitals or the place
plate at their left edge, shrinking with the corner groups. Down shows DOWN in red, low HP blinks
the empty bar red, fighting blinks a bright gem, lost HP leaves a pale chip for 0.35 s — all
stepped. The placement and update rules below hold; the look is
[PIXEL_UI.md §5](PIXEL_UI.md#5-component-recipes)'s.)*

**As built** ([`PartyFrames.js`](../../src/engine/ui/PartyFrames.js), `.lu-pframes`): the
constructor takes the UI root and puts the frames into its HUD (`.lu-hud`; or the element itself
when it has no HUD), so they hide with it — the title, `setHudVisible(false)`, cutscenes, photo
mode — and dim to 0.55 during a dialog like the vitals. Placement: on a combat level (the root has
`lu-root--combat`) under the vitals' bottom edge, else where the vitals would be (the location
plate's two-line height: a name change never moves them); measured when the frames first show,
when the combat comes or goes, on a window resize and when the anchor's size changes (a
ResizeObserver). A frame: chip, name (in the member's colour), *class · tactic*; with `hp` and
`hpMax` in the entry, an HP bar (a pale lag fill like the vitals') and an MP bar; `down`: the
chip grey, the name dim, *DOWN* instead of the tactic, the bars faded; HP ≤ 25 % (not down): a
deep red pulses through the bar's empty track (1.1 s); `fighting` (not down): the chip's glow
pulses (1.4 s).
`update(list)` compares with what it shows: frames are made / removed / reordered only when the
ids change, texts only when they change, a bar's transform only when its value rounded to 1/1000
changes — calling it every frame with the same list writes nothing (a few µs). `[]` hides it;
`setVisible(false)` fades it out. On short or wide windows (`max-height: 680px` or an aspect ratio
of 2 : 1 and wider), where the controls legend (bottom-left, growing up) reaches them on a combat
level — 1280 × 600, 1024 × 600, 1366 × 640 —, the frames tighten and show the HP bar alone (no MP
bar): three members end above the legend there. Extras: `visible` (members shown and not
hidden), `element`, and the exports `safeColor(c)` / `readableColor(hex)` (the panel uses them too). On a combat level the
world labels keep out of the frames (`UI` adds them to `labels.setPanels`).

### 6.3 Maps

`Minimap` and the world map draw `map.party` (`{ x, z }[]`, live) as small teal dots with a light
rim, above villagers, below the player's arrow.

**As built:** a teal core `#3fcfae` in a light rim `#e6fff7` and the maps' dark outline, drawn after
the villagers and enemies and before the view wedge and the player's arrow (indexed loop, no
allocation). The world map's legend gains a *Companion* row (after *Villager*) while it draws a
party, and loses it again without one. Without `map.party`, or with an empty one, both maps draw
exactly what they drew before (checked by canvas hashes in `sandbox/party_ui.json`).

### 6.4 Loading

`UI.usePartyUI(classes)` (once) makes `ui.party = { panel, frames }`; `partyUIClasses()` (the
party chunk) imports the classes and `party.css`. A game nobody joins loads neither.

**As built:** `usePartyUI(null)` (or a class missing) makes nothing and returns null; a second call
returns the first `ui.party`. `vite.config.js` marks `PartyPanel.js` and `PartyFrames.js` side-effect
free (`PARTY_PURE`, like the story UI). Production build: the classes are in the `partyUI` chunk
(≈ 20 kB, 6.3 kB gzip) with `party.css` in its own stylesheet (≈ 16 kB, 3.8 kB gzip); the main
chunk holds only the dynamic import and `usePartyUI`. Emberfall: no party DOM, CSS rule, module
request, binding or `state().party`; 231 draw calls, 57 programs, the same fingerprint.

### 6.5 Wiring (what the party core does)

- After `ui.usePartyUI(…)` (in `ensureParty`): `panel.onSound = (n) => audio.playSfx(SFX[n], {
  volume: 0.5 })` with `SFX = { menuOpen: 'open', menuClose: 'close', menuMove: 'blip',
  menuSelect: 'confirm' }`, and `panel.onClose` (play resumes; a story's `party menu` waits for
  it). `Party.openMenu` sets `onRule` (`setRule(id, rule, { source: 'player' })`).
- While `panel.isOpen`: pause play as for the journal (player frozen, combat inactive —
  `combat.onMapOpen()` —, the prompt hidden, no talk); refuse to open it while the map, the
  journal, a dialog, photo mode, a cutscene or a combat lock is on. Close it on the `party` action
  (G) in `Game.update`; `cancel` (Esc) may be left to the panel (it consumes it in `UI.update`,
  which runs after `Game.update`) or handled like the journal's (`actionPressed('cancel')`, then
  `closeMenu()`). Either way `onClose` runs once.
- A rule changed by the story while the panel is open: `ui.party.panel.setRule(id, rule)`. A member
  joining or leaving while it is open: `openMenu()` again (the open panel shows the new data).
- Every frame while playing: `ui.party.frames.update(party.frames())` (it writes only on change);
  `[]` when the party is empty. The HUD's own rules hide the frames on the title, in cutscenes and
  with `setHudVisible(false)`; photo mode hides the whole overlay.
- Maps: `this._map.party = party.members.map((m) => m.position)` (live vectors, read on every
  draw) after `_setupMaps` and whenever the members change; the members' villagers leave
  `_map.npcs`.

### 6.6 Tests

[`sandbox/party_ui.html`](../../sandbox/party_ui.html) (`?combat=1`: the combat UI too) with
[`party_ui.json`](../../sandbox/party_ui.json): three fake members (warden / ranger / mystic, three
colours, one custom rule) driven by key presses and clicks — rows, values, wrapping (the focused
row scrolled into view where the body scrolls), members, presets, every `onRule` a full valid
rule (`normalizeRule` round trip), `setRule`, `open()` while open (the member and the row kept),
Esc / a click outside / the game closing it and `onClose`, the four sounds, hostile member data,
no member; frames in both variants (placement, clear of the controls legend — compact, without
MP bars, on short or wide windows —, the diff writing nothing, a member leaving, reordering, `[]`,
`setVisible`, `setHudVisible`, the dialog dim; low HP, down, fighting); the maps with no, an empty
and a party; `dispose`. Run at 1600 × 900, 1280 × 720, 1024 × 768 and 1920 × 1080, and the short
windows 1366 × 640, 1280 × 600 and 1024 × 600:
`npm run check -- --page=sandbox/party_ui.html --query= --out=party_ui --fps=0
--script=sandbox/party_ui.json` (and `--query=combat=1`).

---

## 7. The story's party commands

*(owner: story — `StoryScript.js`, `StoryCondition.js`, `StoryChecks.js`, `StoryStates.js`,
`StoryRunner.js`, `StoryState.js`, `tools/test-story*.mjs`, `tools/lib/campaigncheck.mjs`, the
editor's `src/editor/story.js`, STORY_SCRIPT.md.)*

### 7.1 Commands

One command, `party`, with five forms (`SCRIPT_COMMANDS.party`; the editor's command reference
lists it). `<who>` is a villager's id, story actor or name, in any case, quoted when it has spaces
(`party join "Sela of the Watch"`) — never `player` (a parse error: the player leads the party).

| Command | Does |
| --- | --- |
| `party join <who> [as <class>] [<preset>]` | a villager of this level joins (`Party.join(npc, { cls, preset })`) — as a class (§3: `warden`, `ranger`, `mystic`, `cleric`, `icemage`, `greatshield`; else by its weapon) and with a preset rule (else `balanced`); `as <class>` and the preset in either order. Only this form makes the party (`Game.ensureParty`) — and only a join that happens: what refuses it is checked first, so a refused join makes none. Refused — a warning, the run goes on — when it is a member already (of the party, or of the story's records before the party is made), no villager here, not there as the story stands (`when` / `unless`), or the party is full (`MAX_PARTY`). A walk the villager was on ends where it stands, a bubble over it goes |
| `party leave <who>` | a member leaves (`Party.leave`); its walk ends where it stands, a bubble over it goes |
| `party rule <who> <preset>` | its rule becomes the preset's (`Party.setRule(id, preset, { source: 'story', quiet })` — the party toasts `<name>: <rule label>`) |
| `party set <who> <field> <value>` | one field of its rule (`Party.setField(id, field, value, { source: 'story', quiet })`): `party set sela heal often` |
| `party menu [<who>]` | the tactics panel (`Party.openMenu(id)`, on that member, else the first) — the run waits, polled every frame, until `party.menuOpen` is false; a held dialog window closes first |

- **Never a stop.** A `leave`, `rule`, `set` or `menu` with no party, or naming no member, is a
  warning (`[Luminati] story: <run>: line n: party <verb>: …` in the console) and the run goes on; none
  of them makes the party.
- **Parse errors** (the line is left out; *Check for problems* and `level:check` list them with
  the line): a missing or extra word (`party rule sela` → `party rule <who> <preset>: the preset is
  missing (balanced, aggressive, guardian, support, hunter, passive)`), an unknown verb, class,
  preset, field or value — each lists the names and offers the closest when it is near
  (`closestName`: one edit for a word of up to 4 letters, two for a longer one, two neighbours
  swapped count as one; `party set sela hael often` → `"hael" is not a field of the rule (target,
  distance, attack, skills, heal, evade, retreat) — did you mean "heal"?`), or the value a word
  means (`RULE_SYNONYMS`: `distance near` → `close`, `evade no` → `off`, `heal always` → `often`
  …) —, a name of the list in quotes (`as "warden"` → `"warden" is quoted — a class is written
  without quotes: warden`), a class without `as` (`"warden" is a class — write "as warden"`), a
  preset after `as` (`"balanced" is a preset, not a class … — a preset is written without "as"`), a
  class given to `rule` (`… a member's class is chosen when it joins: party join sela as warden`),
  a field given to `rule` or a preset to `set` (the fix is said).
- **Background runs** (STORY_SCRIPT.md §6): `party` is in `BACKGROUND_OPS`; `backgroundIssue`
  refuses `party menu` ("the tactics panel needs the player").
- **Skipping.** In a skipped cutscene the changes still happen, quietly (`quiet: true`: no toast);
  `party menu` opens nothing then, nor while tests answer for the player (`__game.story.auto`).
- **Checks** (`StoryChecks.storyIssues`, `level:check`, `--campaign`): `party join` of no villager
  of the level the script runs in — a warning (an actor of the story files when the script travels:
  none); a member (`party leave / rule / set / menu <who>`, `party:<who>`) that is no villager of
  this level, no actor of the story files and — in a campaign — no villager of any of its levels
  (`StoryContext.villagers`): a warning (`memberProblem`; a campaign level whose other levels are
  not known — the editor before it read them — is not doubted); `party:player`: a warning. A
  villager of another level of the campaign that a script stages (`walk`, `bark`, `face`, `camera`
  …) or names as a speaker is no warning when the script tests `party:<it>` — in its lines, its
  event's `if` or the object's `when` (`partyTests`; on a campaign level whose other levels are not
  known: not doubted) —: the member came along and the runtime finds it first (§7.4). The campaign
  check does the same for the story files' scripts. References: `ScriptRefs.joins` (`party join`)
  and `ScriptRefs.members`.
- **The panel holds the story.** While the tactics panel is open (`game.partyMenuOpen`) no queued
  run starts and background runs wait, their walks and waits standing still (`StoryRunner._idle`,
  `_bgPaused`) — as for the journal; they go on once it closed.

### 7.2 Conditions

`party` is a game value — how many members (`party >= 2`, `${party}`; 0 to `MAX_PARTY`) — and
`party:<who>` a reference kind — 1 while that villager is a member (by id, actor or name, in any
case), else 0 (`if party:sela`, `when: party:sela` on any object). `GAME_REFS` and `REF_KINDS`
hold them; `party` stays a reserved word (it is a game value: `set party` is an error; alone in a
`when` / `unless` — the flag rule — it is a flag that can never be set: an error with the hint
`party > 0` / `party:<who>`). The reader (`StoryState.storyReader`, also the boot-time
`basicReader`) reads `StoryState.party` (`partyHas`); the story-state checks (`StoryStates`) give
`party:` 0 / 1 and `party` 0 to `MAX_PARTY`, read together: no more `party:<who>` hold than `party`
counts (never more than `MAX_PARTY`), a name in any case is one test (`party:Sela` is
`party:sela`), two names are two members (`partyPatterns`; past 24 names each is free of the
count). The editor's story preview takes `party = 2` and
`party:sela` as values.

### 7.3 `heal`

The story's `heal` also refills the members: `combat.healAllies()` when the combat has it, else
`member.combat.refill()` for each member.

### 7.4 Presence and `<who>`

- `StoryRunner.present(obj)` is false for an `npc` object the party holds (`partyHolds`:
  `game.party.holds(obj)`, else — no party made yet — the state's records by id or actor): its `Npc`
  stays hidden (`applyPresence` never shows a held villager, whatever its `when` / `unless`), the
  maps skip it; it comes back when it leaves (`Party.leave` asks `present`).
- `_npc(s)` / `_actor(s)` find a party member first (`game.party.find(s)`, one with a sprite in this
  level), else the level's villager (`_villager`): `bark`, `emote`, `face`, `walk`, `teleport`,
  `camera`, `wait` and a speaker's name plate direct and name the member; the run's end releases
  the members it directed (`release` → the follow). `home <member>` is a warning and changes
  nothing.

### 7.5 Talk

`StoryRunner.talkFor(member)` → the parsed talk script (`ScriptNode[]`) of the member's villager —
its `Npc`'s talk script when the villager's object is on this level (by id: its own `talk`, else its
actor's), else the talk script of its story actor (`record.actor`) — or null (the party's own
conversation then, §4.3). `story.talk(member)` runs it like a villager's (`talkFor` first, then
`member.storyTalk`); visits count under the actor, else `<record.level>/<id>` in a campaign (the id
on a single level). `StoryRunner.setState` (a new journey) calls `Game.syncParty()`; Continue is
`Game.init`'s (§2).

### 7.6 Saves

`StoryState.toJSON` writes `party` only while it holds members (a save of a game nobody joined is
byte for byte as before); `fromJSON` reads it untrusted (`readPartyRecords`): a record whose `id` is
no story name, or a second one with the same id or actor, is dropped; `name` loses control
characters and is cut at 60 (else the id); `actor` and `level` are story names or ''; `preset` a
story name (else `villager`); `color` `#rgb…` (else the default); `spec` a plain object of plain
values (text ≤ 80, finite numbers, booleans, null) with one level of plain objects, ≤ 32 keys a
level and 4 KB of JSON (else null); `cls` a class (else `classForWeapon(spec.weapon)`); `rule`
through `normalizeRule`; at most `MAX_PARTY`. Runs are atomic: a save taken during a run holds the
party as it was when the run began.

---

## 8. Test hooks and state

- `window.__game.party` (every level, `PartyHooks` in `src/game/party/types.d.ts`): `join(who,
  { cls, preset })` → Promise of `info()` or null, `leave(who)`, `rule(who, presetOrRule)`,
  `set(who, field, value)`, `menu(open, who)`, `info()`. The party core may add members (documented
  in AUTOMATION_API.md).
- `state().party` once a party exists: `PartyInfo` (members with position, mode, distance to the
  player, rule, preset; HP on combat levels; `menuOpen`).
- `__game.combat` (combat package): `allies()` (each ally's state: hp, mp, action, target, down,
  kills), `allyHurt(id, n)`, `allyTarget(enemyUid)` … and `state().combat.allies`.

Harness scripts (one per package, named in its brief): `sandbox/party.follow.json`,
`sandbox/party.combat.json`, `sandbox/party.story.json` (or Node tests), `sandbox/party_ui.json`,
`sandbox/party.cinderwatch.json`.

---

## 9. The demo: the companions of Cinderwatch Pass

*(owner: demo — `tools/make-cinderwatch-pass.mjs`, `public/levels/cinderwatch-pass.json`,
`docs/design/levels/cinderwatch-pass.md`, the harness script.)*

Three villagers of Cinderwatch Pass join the party when asked, and together they fill it
(`MAX_PARTY` = 3): **Sister Ilse**, the keeper of the waystones (a mystic, her staff; the party's
healer), and **Rook**, a scout of the watch (a ranger, his bow), at the Waystone Camp; **Sela**, a
warden of the Cinderwatch (her spear), by the Crossroads Waystone — the level's second. Talking to one: who they are and why they wait; a choice to take them along (`party join
<id> as <class> <preset>`) or not yet. As a member, talking to one offers *Tactics…* (`party menu
<id>`), *Part ways* and *Lead on*. A full party hears a line instead of the offer. Background
events as the player climbs with them: on the quarry lip Sela barks a line and switches to *Guard
Me* (`party rule sela guardian`) — the story changing a rule; the player can change it back —; in
the Bramble Ruins Rook switches to *Hunt Casters*; on the caldera stair Ilse speaks, and Sela
switches to *Support* there only when Ilse is not in the party to heal. Cinderwatch thereby has a
story (`levelHasStory`): the journal key B appears. `validate()` keeps every rule (the talk spots
reachable, seen past the roofs); the combat bot recruits all three, and its digest is recorded
with them (§10, must-not-change 2).

**Balanced for the party of four.**
The enemies are set for the player with all three companions: the Mossy Glade for three (Ilse and
Rook join at the camp), the rest of the pass for four (Sela joins at the crossroads). The balance
is in the level's own data — the enemy table's counts and levels (55 hostile foes, was 50; the
glade Lv 2, the Bramble Ruins Lv 7–8, the Hollow Mire Lv 6–7, the quarry Lv 8) and the region
banners that name them ([cinderwatch-pass.md](../design/levels/cinderwatch-pass.md)) — and in
Cinderheart's HP (`ENEMY_DEFS.golem.hp` 1800 → 5200; this level is the golem's only one). Nothing
scales with the party: `ENEMY_DEFS`, `scaledDef`, the token budgets and the companions' numbers
(`ALLY.partyAtk` …, §5.5) are unchanged, so a player alone meets the same foes, and the pass is
hard alone by design. Measured with the fixed-step play-through bot
([`sandbox/combat_play.js`](../../sandbox/combat_play.js), its human model at ≈ 30 % damage uptime
beside the party it recruits): the Ruins 65–99 s, the Mire 61 s, the quarry 77–98 s, Cinderheart
85–153 s, the player's own kills 46–51 %; alone the human model needs 4 draughts in the Ruins and 5
for Cinderheart and wins barely, and the expert alone falls once to Cinderheart before it wins.

| The offer at the Crossroads Waystone | The story sets her rule on the quarry lip |
| --- | --- |
| ![Sela, silver-haired in an ember tabard, beside the Crossroads Waystone; the dialog asks "Shall my spear walk with you?" with Walk with me / Not yet](../assets/screenshots/cinderwatch-sela-offer.jpg) | ![On the quarry lip Sela barks "Boars on the lip — they charge in straight lines. I'll stay at your shoulder." and the toast reads "Sela: Guard Me"](../assets/screenshots/cinderwatch-sela-guard-me.jpg) |
| **The tactics panel over Cinderwatch (*Tactics…*)** | **Sela fighting in the Mossy Glade** |
| ![The tactics panel on Sela, Warden: the six presets with Balanced picked, the seven rules](../assets/screenshots/cinderwatch-party-tactics.jpg) | ![Sela thrusts her spear at a goblin in the Mossy Glade while the player stands by; the party frame shows her HP and MP](../assets/screenshots/cinderwatch-sela-fight.jpg) |

*Captured with `sandbox/party.cinderwatch.json` at 1280 × 720 (2026-10-08: Sela alone, before
Ilse and Rook joined the demo and the enemies were balanced for four).*

**As built** (generator: `people()`, `story()` and the constants `SELA`, `SELA_LOOK`, `SELA_TALK`,
`ILSE_TALK`, `ROOK`, `ROOK_LOOK`, `ROOK_TALK`, `SELA_LIP`, `SELA_CALDERA`, `ROOK_RUINS` in
[`tools/make-cinderwatch-pass.mjs`](../../tools/make-cinderwatch-pass.mjs); level design:
[cinderwatch-pass.md](../design/levels/cinderwatch-pass.md#the-companions-and-the-story)):

- **Who and where.** Three `post` villagers, each with a `title` and a talk script (`talk`); their
  plain `dialogue` pages stay as the catalog's fallback.

  | Villager | Post | Joins as | Look | Name plate |
  | --- | --- | --- | --- | --- |
  | `ilse` Sister Ilse, *Keeper of the Waystones* | (50.5, 111.5), by the campfire square of the Waystone Camp; `facing: 'down'`, wander 1.0, speed 0.7 | mystic, *Support* (`party join ilse as mystic support`) | the `cleric` preset as it is: long blonde hair, a white robe with blue accents and a gold sash, a circlet, the staff with its blue gem (her class weapon) | `#a7c7e7` |
  | `rook` Rook, *Scout of the Cinderwatch* | (40.5, 112.5), south of the sparring yard (the dummies), west of the campfire square; `facing: 'right'`, wander 0.3, speed 0.8 | ranger, *Balanced* (`party join rook as ranger balanced`) | the `hunter` preset (its bow — his class weapon — and quiver) with `spec` overrides in the watch's colours: `skinDark`, short black hair, brown eyes, an ember-red hood (`#8f3b28`) with a gold feather tuft, a leather tunic (`#6b4a32`) over `#3a3640`, a red accent, a cream shirt, Sela's short charcoal cape (`#2f2a30`, lining `#7a2a20`), bracers, black boots, a brown belt | `#a58ad8` |
  | `sela` Sela, *Warden of the Cinderwatch* | (50.8, 78.1), east of the Crossroads Waystone (48.5, 77.5), between it and the bench, Pip at her back (51.5, 75.5); `facing: 'down'`, wander 0.3, speed 0.8 | warden, *Balanced* (`party join sela as warden balanced`) | the `guard` preset with `spec` overrides: `hat: 'none'`, `female`, a silver ponytail (`hairWhite`), gold eyes, an ember-red tabard (`#a8452c`) over mail, a short charcoal cape (`#2f2a30`, lining `#7a2a20`), pauldrons, black boots, brown gloves — and the guard's spear, her class weapon | `#e8873a` |

  The `spec` overrides have no inspector field; the game and the editor preview draw them. Ilse
  was a wandering villager with three pages; she keeps her wander (1.0) and speed (0.7) as a
  `post` villager — her keep-clear disc, and so the scatter, is as it was — and her pages, now
  the fallback, lost their translation units (a talk script hides the pages from the extractor).
  Rook is new (two fallback pages). Sela stands 2.4 u from the waystone's rest spot (talk radius
  1.6: a player resting at the stone never talks to her by mistake) and 12.8 u from the nearest
  pack's home (`glade_goblins`, rule 5 ≥ 12). No tree, rock or other object moved for them: Sela
  and her two events made the level 280 objects (2026-10-08; off the bot's way then, its digest
  stayed `1d81f069`), Rook and two more events 283 (7 villagers, 4 events).
- **Talk.** Sela's (her offer and her join line read the party, below):

  ```
  if party:sela
    cycle sela-orders
      * Sela: Still on your feet? Good.
      * Sela: Every step up, the pass gets louder.
      * Sela: Your lead, traveller.
    choice How do you want this spear?
      > Tactics…
        party menu sela
      > Part ways
        Sela: Here? You're sure?
        choice
          > No — stay with me
            Sela: Good. I'd have followed you anyway.
          > Yes, part ways
            party leave sela
            home sela
            Sela: Then this is where I keep watch. Come back for me if the pass gets too loud.
      > Lead on
        Sela: Lead on, then.
    stop
  if visits = 0
    Sela: Easy, traveller. Sela, of the Cinderwatch — the watch keeps this stone, and today the watch is me.
    - Since the old fire went out, the pass has been waking one hollow at a time. Slimes in the glade, goblins in the keep, and something up in the {Caldera} that breathes like a forge.
    - A stone can keep itself. If you mean to climb to the {Caldera}, I'd rather be climbing with you.
  else
    Sela: Back again. The {Caldera} hasn't come any closer.
  if party >= 3
    Sela: Your company's full, traveller. If one of them heads home, the stone and I will still be here.
    stop
  choice Shall my spear walk with you?
    > Walk with me
      party join sela as warden balanced
      sfx chime
      if party = 1
        Sela: Then it's the two of us. I'll keep to your heels — tell me how you want me fighting, and that's how I'll fight.
      else
        Sela: Then the watch marches with you. I'll keep to your heels — tell me how you want me fighting, and that's how I'll fight.
      toast Sela joined your party · G: Tactics
    > Not yet
      Sela: Then I'll keep the stone warm. You know where to find me.
  ```

  The first talk tells who she is (four pages with the question), every later one is two
  (`visits`). `home sela` after `party leave` makes the spot she left from her post (D2). Ilse's
  and Rook's have the same shape:

  ```
  if party:ilse
    cycle ilse-orders
      * Ilse: The stones are listening. Walk on.
      * Ilse: Bruised? Stay where my light can reach you.
      * Ilse: I am with you, traveller.
    choice How shall I serve?
      > Tactics…
        party menu ilse
      > Part ways
        Ilse: Here? Are you certain?
        choice
          > No — stay with me
            Ilse: Then I stay.
          > Yes, part ways
            party leave ilse
            home ilse
            Ilse: The nearest stone will know where I am. Go gently.
      > Lead on
        Ilse: Lead on.
    stop
  if visits = 0
    Ilse: The waystones remember the last traveller who came near. Walk close, and the crystal will know you.
    - Should you fall, the stone you last woke calls you back to it — lighter in the purse, but whole.
    - Rest at a stone and your wounds close. The creatures of the pass return to their haunts as well, mind. Nothing is free up here — not even sleep.
    - The pass has grown too loud for one blade. Let me walk with you, and I will mend what it breaks.
  else
    Ilse: Back from the road? The pass will not wait for you to heal — but I can heal you as you go.
  if party >= 3
    Ilse: Three already walk at your back. Go with the stones' blessing, and come for me if one of them turns home.
    stop
  choice Shall I walk with you?
    > Walk with me
      party join ilse as mystic support
      sfx chime
      Ilse: Then I come. Keep close, and I will keep you whole.
      toast Sister Ilse joined your party · G: Tactics
    > Not yet
      Ilse: The stones will keep me. Come back when you need mending.
  ```

  ```
  if party:rook
    cycle rook-orders
      * Rook: Quiver's full. Point me at something.
      * Rook: Anything with a bow is mine. Anything bigger is yours.
      * Rook: Your call, traveller.
    choice What's the plan?
      > Tactics…
        party menu rook
      > Part ways
        Rook: Here? You sure?
        choice
          > No — stay with me
            Rook: Good. I was just getting my eye in.
          > Yes, part ways
            party leave rook
            home rook
            Rook: Fair enough. I'll watch the road from here.
      > Lead on
        Rook: Lead on.
    stop
  if visits = 0
    Rook: Rook, scout of the Cinderwatch. The captain has me minding the camp while the whole pass goes mad.
    - Goblins on the ruin walls, bats over the mire, archers on every ledge — and me down here, shooting straw.
    - Take me up the pass and I'll pick off whatever's shooting at you. Keep the big ones busy; I'll do the rest.
  else
    Rook: Still here. Still shooting straw.
  if party >= 3
    Rook: Your company's full. Come back for me if one of them heads home.
    stop
  choice Want a bow at your back?
    > Walk with me
      party join rook as ranger balanced
      sfx chime
      Rook: About time! Keep them off me and I'll keep them off you.
      toast Rook joined your party · G: Tactics
    > Not yet
      Rook: Suit yourself. I'll be here, shooting straw.
  ```

  Ilse's first talk is her three pages on the waystones and her reason to come along (four pages),
  Rook's three; a later talk is one line before the offer. Ilse joins as the party's healer
  (*Support*), Rook and Sela on *Balanced*.
- **The full party.** Ilse, Rook and Sela fill the party exactly. Each talk script asks `if party
  >= 3` after its greeting and before its offer: a full party hears a line and no offer, and the
  talk stops — instead of an offer whose `party join` would be refused (a warning, §7.1). With the
  three in the party none of them makes an offer, so the line is heard only when another villager
  holds a place (the harness's Pip, joined by the hook). Sela's join line reads the party:
  `if party = 1` (she is the first) "Then it's the two of us. …", else "Then the watch marches
  with you. …" — Ilse and Rook usually joined at the camp first.
- **Events** (`event`, `on: enter`, `once`, `background: true` — the player walks on while they
  play):

  | id | Rect (x; z) | `if` | Script |
  | --- | --- | --- | --- |
  | `ev_sela_lip` | 3–93; 37–44 (the quarry lip, where the Ruins east lane and the Mire stair come up) | `party:sela` | `emote sela !` · `bark sela Boars on the lip — they charge in straight lines. I'll stay at your shoulder.` · `party rule sela guardian` |
  | `ev_sela_caldera` | 45.5–51.5; 23.2–27 (the caldera stair and its pad below the gate) | `party:sela and not party:ilse` | `bark sela That's Cinderheart up there. You break the rock — I'll keep you standing.` · `party rule sela support` |
  | `ev_rook_ruins` | 4–41; 44–71.5 (the Bramble Ruins inside their outer wall; the road from the crossroads comes in at x 34) | `party:rook` | `emote rook !` · `bark rook Archers on the walls. The ones with bows are mine.` · `party rule rook hunter` |
  | `ev_ilse_caldera` | 45.5–51.5; 23.2–27 (the rect of `ev_sela_caldera`) | `party:ilse` | `bark ilse Cinderheart… Stay within my reach, and I will keep you whole.` |

  The rule changes show the party's toast (`Sela: Guard Me`, `Sela: Support`, `Rook: Hunt
  Casters`). An event whose guard does not hold does not run and stays unspent (it runs the first
  time the player enters its rect with the guard holding): without its companion in the party,
  and Sela's caldera event while Ilse is in it — Ilse heals already, so Sela stays on her rule and
  Ilse speaks instead. The player can change a rule back at once (G, or *Tactics…*: no toast for
  the player's own change).
- **Checks.** The generator runs the story's checks (`StoryChecks.storyIssues`, the `story:` lines
  of `level:check`) and refuses to write on an error. `coverage()` asks for a villager whose talk
  script holds `party join` and `party menu` (`ilse sela rook`), for a background event with
  `party rule` (`ev_sela_lip ev_sela_caldera ev_rook_ruins`; COMBAT.md §15.6) and — the full party
  the enemies are balanced for — for a villager who joins as each class: a warden (`sela`), a
  ranger (`rook`), a mystic (`ilse`) (`party join … as <class>`). `validate()` rule 16 also checks
  each region banner's "Lv a–b" against the levels of the packs at home in its zone (the first
  region holding a home, as in the game): the banners ("Slimes and goblins · Lv 2", "Goblins,
  archers and a shaman · Lv 7–8", "Bats, slimes and a shaman · Lv 6–7", "Ironhide boars and
  archers · Lv 8") can no longer drift from the enemy table. `npm run level:check --
  cinderwatch-pass`: 283 objects, 0 errors, no story line (the one warning — a cliff by the lip
  road — is the level's old one).
- **Numbers.** The fingerprint at the spawn (`sandbox/fingerprint.json`): 175 draw calls (166 with
  Sela alone, 165 before her; now Rook and the glade's extra foes are in view), 611 932 triangles,
  12 lights, 63 programs, 283 objects, 373 colliders; `story` and the journal binding on. No
  program is compiled by the joins, the panel, the four events or the fights (63 throughout
  `party.cinderwatch.json`); `combat.perf.json`: worst 240 draw calls (≤ 300), 63 programs;
  `combat.programs.json` 63 = 63.
- **Text.** Every line, title and bark carries its key (`#line:` tags, `textKeys`) and is
  translated in `public/i18n/{ja,zh}/levels/cinderwatch-pass.json` (Rook is a term: ルーク / 鲁克;
  the titles 道標石の守り手 / 路标石守护者 and シンダーウォッチの斥候 / 烬望斥候 —
  [I18N_GLOSSARY.md](I18N_GLOSSARY.md)). `sandbox/i18n.campaign.json` reads Ilse's and Rook's
  offers, *Not yet*, joins, member options and *Part ways*, the full-party lines, both new barks
  and Sela's "watch marches" line in ja and zh (0 misses).
- **Test.** [`sandbox/party.cinderwatch.json`](../../sandbox/party.cinderwatch.json) (helpers
  [`party_cinderwatch.js`](../../sandbox/party_cinderwatch.js), `window.PC`): real input throughout,
  the party hooks only where a player could not (a fourth join, Pip as a member). s01–s14, Sela:
  the offer and *Not yet* (no party made), the short second talk and the join (her villager hidden,
  the toast, *G — Party* in the legend), a walk up the glade road (on her trail point, no snap),
  *Tactics…* (the panel on her; Esc; the talk ends), both of her events (bark, toast, rule, nobody
  held, `done:`), the player picking Balanced back with G ← ← ← Space Esc, *Part ways* twice (stay;
  leave: her villager where the member stood, keeping that post), the join again, a fight with the
  glade goblins (Balanced: her own kills and hits; the player in god mode never attacks) and with
  the terrace goblins after `party rule sela guardian` (never past the Guard Me leash + reach of the
  player). The fights run with `allyGod(true)` (timeouts 30 / 120 s): alone against a pack balanced
  for four a companion can go down, and a downed Sela left the god-mode player, who never attacks,
  in a fight that never ended — they check her fighting, not her survival; each ends with her
  talkable within 0.5 s of the last foe's death (or on the frame her thrust ends; PC27), and no
  talk to a member may wait for the combat's linger alone. s15–s18 Ilse and s19–s22
  Rook, each with Sela in the party: the first talk at the post (preset, name plate and title, the
  pages, the question), *Not yet* (no join, one visit), the short second talk and the join (class
  and preset, the toast, an ally of the combat, the villager hidden), *Tactics…* (the panel on the
  member, the run waiting; Esc), *Part ways* twice (stay; leave — the villager where the member
  stood, keeping that post; the others stay). s23 the full party: Sela leaves (the hook), then Ilse,
  Rook and Sela join by their talks — Sela as the third with "Then the watch marches with you." —,
  `party = 3`, mystic *Support* / ranger *Balanced* / warden *Balanced*, all three allies, a walk
  across the camp on their trail points and the rest after it. s24 the panel's Q / E through the
  three members (wrapping, each shown with its preset marked). s25 a fourth join refused
  (`__game.party.join('pip')` → null); with Pip in Ilse's place (the hook) Ilse's full-party line
  and no offer; Pip leaves. s26 `ev_rook_ruins` (emote, bark, *Hunt Casters* and its toast, nobody
  held; it had not run in s01 / s08 without him). s27 Ilse joins again; at the caldera stair her
  bark (`ev_ilse_caldera`) while `ev_sela_caldera` — un-spent for the check — does not run with her
  there (no bark, no *Support*). No story error, no program compiled. `press()` holds a key two
  drawn frames; `PC.settle(ms)` waits on the game clock. Shots `01`–`17`; English only (it compares
  the English lines, KNOWN_ISSUES I18N-10).

---

## 10. Must not change, packages, verification

**Must not change**

1. Levels nobody joins on behave byte for byte as before: no party chunk / CSS / binding / DOM /
   program / per-frame work (`game.party === null`); Emberfall 57 programs, every fingerprint;
   `state()` has no `party` key.
2. Combat with no ally: every enemy update reads the player's view as before; the bot's digest
   (`combat.play.fast.json`) is unchanged by the code (a level change may change it: documented).
   Since the pass was balanced for a party of four (2026-10-11)
   the bot plays Cinderwatch Pass with the party: it recruits Rook and Ilse at the camp and Sela at
   the crossroads by their talks (§9, §11 D6), and its digest is `978c16d7` since the mash-proof
   answers of 2026-10-14 (§11 D7; `combat.play.json` = `combat.play.fast.json`; `30e63b5f` after
   PC27, `cf165213` before it, `1d81f069` alone on the old table; the human model's
   `combat.play.human.json` `fe4f3190`, was `8295fcc7`, before that `8c4ef71b`).
   `start({ party: false })` plays alone, with no ally: `d8d773df` since D7 (`cc3395ac` before
   and after PC27).
3. ≤ 12 lamp lights + the 4 combat VFX lights, fixed from the first frame; no program compiled after warm-up by a join, a
   fight with allies, a member's skill or heal (`combat.programs.json` stays equal).
4. Determinism: no `Math.random()`; the follow and the AI are seeded / deterministic.
5. Contracts additive: no export, hook, event or state key renamed.

**Packages** (file ownership; a package reports what it needs from another instead of editing it)

| Package | Owns |
| --- | --- |
| party core | `src/game/party/Party.js`, `PartyMember.js`, `src/game/Game.js`, `src/game/Npc.js`, `src/game/types.d.ts`, `sandbox/party.follow.json` (+ helpers `sandbox/party_follow.js`), PARTY.md §2 / §4, AUTOMATION_API.md (`__game.party`) |
| party combat | `src/game/party/MemberCombat.js`, `src/game/party/rules.js`, `src/game/combat/*` (`CombatSystem`, `Enemy`, `Projectiles`, `Hitboxes`, `hooks`, `types.d.ts`), `sandbox/party.combat.json` (+ `sandbox/party_combat.js`), PARTY.md §5, COMBAT.md (a new section) |
| story | `src/engine/level/StoryScript.js`, `StoryCondition.js`, `StoryChecks.js`, `src/game/story/*`, `tools/test-story.mjs`, `tools/test-story-runtime.mjs`, the editor's story reference if it needs a change, PARTY.md §7, STORY_SCRIPT.md |
| party UI | `src/engine/ui/PartyPanel.js`, `PartyFrames.js`, `party.css`, `UI.js`, `Minimap.js`, `src/engine/ui/types.d.ts`, `src/game/party/partyUI.js`, `sandbox/party_ui.{html,js,json}`, PARTY.md §6, the ui module page |
| demo (after the four merge) | §9's files |

**Verification** (each package before it reports): `npm run typecheck` (0 / 0), its own harness
script(s) and Node tests, the shipped levels' fingerprints unchanged (TASK_PLAYBOOKS §16) where its
files can touch rendering, `npm run build`, `npm run docs:check`.

---

## 11. Deviations

*(Each package appends its rows; the lead resolves them at integration.)*

| # | Package | Text | Code | Why |
| --- | --- | --- | --- | --- |
| S1 | story | §7.1 `<who>`: id, actor or name | `player` is a parse error in every form (`party join player` …) | the player leads the party: a line that can never work is caught by the checks |
| S2 | story | §7.1 the checks report a `<who>` that is no villager of the level / actor of the story files | `party join`: so (this level; an actor when the script travels); `party leave / rule / set / menu <who>` and `party:<who>`: no villager of **the campaign's levels** (new `StoryContext.villagers`) and no actor; a campaign level whose other levels are not known (the editor before it read them) is not doubted | a member joined in one level follows the player to the others |
| S3 | story | §7.1 "a villager not here: a warning" | also a villager the story has away (`when` / `unless`) is refused; a member already is found first (by id, actor or name) | an absent villager would join out of nowhere |
| S4 | story | §7.1 `party menu` waits until the panel closes | in a skipped cutscene and while `__game.story.auto` answers it opens nothing | skip means skip; tests answer for the player |
| S5 | story | §7.3 `member.combat.refill()` | `combat.healAllies()` when the combat has it (the combat package adds it), else each member's `combat.refill()` | the lead's brief; both refill |
| S6 | story | §4.5 a member's `setHome` is a no-op | `home <member>` is a warning; no home is saved under the member's id | a home kept for its id would move the villager when it leaves |
| S7 | story | — | additive: `ScriptRefs.joins` / `members`, `StoryContext.villagers`, `LocalStory.villagers`, `OwnStory.villagers`, `memberProblem` (StoryChecks); `PARTY_VERBS`, `closestName` (StoryScript); `readPartyRecords`, `partyHas` (StoryState); `StoryRunner.partyHolds`, `talkFor`; `story.party` absent from a save without members | — |
| S8 | story | §7.1 join / leave | the story's `party join` / `leave` end the actor's walk and clear its bubble (`emotes.clear(sprite, true)`); the party's other paths (*Part ways*, `__game.party.leave`) do not — for party core: `PartyMember.detach` (and `join` for the villager) could clear it | a bark bubble stayed on the departed member's disposed sprite |
| S9 | story | §7.1 `party join` "only this form makes the party" | A refused join makes none: the villager, its presence, the story's records (no party yet) and a full party are checked before `Game.ensureParty`; the party just made is asked again (a member of its records, full) | §10 must-not-change #1: `party join nobody` made the party, its chunk, CSS, G binding and `state().party` |
| S10 | story | §7.1 the checks | Additive: `partyTests(o, nodes)` (StoryChecks): a campaign villager staged or speaking in a script that tests `party:<it>` (lines, event `if`, object `when`) is no warning | A level of the campaign staging a member that joined elsewhere warned "no villager / names no object / speaker is no villager" though the game finds the member |
| S11 | story | STORY_SCRIPT.md §4 "a `choice` after lines shows its options on the last line" (answers D1) | Across a block too: a `choice` with no question and no lines of its own while the window holds a line (`if` / `else`, `cycle` … ended with one) shows its options on that line — its speaker and text, shown whole (`dialog.skip()`), not typed again. Additive: `DialogBox.heldLine` (a copy of the held line as shown, else null). The player still dismisses the line once before the options come (as before, when they came on an empty page) | The runner cannot see past the block it is in |
| S12 | story | §7.1 parse errors "offers the closest" | `closestName` is stricter (one edit for a word of up to 4 letters; two neighbours swapped count as one); `RULE_SYNONYMS` (StoryScript, not exported) maps words to a field's values for the hint only; a quoted name of the list, a preset after `as` and a class given to `rule` have messages of their own | `distance near` suggested `far`, `as "warden"` suggested `warden` back |
| S13 | story | §7.2 the story-state checks | `party` and `party:<who>` are one reference group (`partyPatterns`): names in lower case, no more members than the count, at most `MAX_PARTY` (StoryStates keeps a local 3, checked equal by `story:test`); two names of one member (`party:sela`, `party:sela-actor`) count as two | `level:check` printed a false overlap for `when: party:sela` beside `unless: party > 0` |
| S14 | story | §6.5 / §7.1 `party menu` | `StoryRunner._idle` / `_bgPaused` read `game.partyMenuOpen`: no queued run starts and background runs wait while the panel is open (G or a member's *Tactics…*, not only the story's `party menu`) | A queued event ran under the panel (its window behind it, Space taken by the panel); background barks, walks and joins went on |
| UI-1 | party UI | §6.1 "`confirm` … picks" | On a preset card `confirm` picks it; on a field row it takes the next value (wrapping), like `right`. | A field row has nothing to pick; a value changes with `confirm` alone (the pad's A, which this was for, is gone since 2026-10-14). |
| UI-2 | party UI | §6.1 "`up` / `down` … between rows" | The 3 × 2 preset grid counts as two rows (the column is kept); `left` / `right` there move through all six cards in order. Values and cards wrap at both ends. | A grid that `up` / `down` skipped half of read as broken; wrapping answers every press. |
| UI-3 | party UI | §6.1 "*Custom* when none" | *Custom* is a label (the Presets heading's end, the tab's *class · tactic*), not a card: no card is marked then. | A Custom card could not be picked to any effect. |
| UI-4 | party UI | `PartyPanelLike.onClose` "(any way)" vs the Journal | `close()` called by the game runs `onClose` too (the Journal's runs it only when it closes itself). | The contract's words; the story's `party menu` can wait for one callback whoever closes it. |
| UI-5 | party UI | `PartyUIClasses.PartyFrames: new (root)` | Given the UI root, the frames go into its `.lu-hud` child (else into the element itself). | They must hide with the HUD (title, cutscene, `setHudVisible`) like the vitals. |
| UI-6 | party UI | — (additive) | `PartyPanel` getters `memberId`, `focus`, `focusedPreset`, `rule`; `PartyFrames` `visible`, `element`; exports `safeColor` / `readableColor` (PartyFrames.js); `PartySound` / `MapPartyDots` (src/engine/ui/types.d.ts); the world map's *Companion* legend row; the frames among the world labels' keep-out panels (`UI._setLabelPanels`); `PARTY_PURE` in vite.config.js; `partyUIClasses()` returns the classes (never null). | Tests, safety and the bundle split; nothing renamed. |
| UI-7 | party UI | §6.1 / §6.2 | The panel scrolls the focused card or row into view (`_scrollToFocus`; `.lu-party__body` is `position: relative`, the cards' and rows' offset parent); `open()` while open keeps the member shown when `opts.focus` names none that is there; the frames' compact rule on short or wide windows (`max-height: 680px`, `min-aspect-ratio: 2/1`: no MP bar) | The focused *Fall back* row stayed hidden at 1366 × 640; a member joining or leaving while the panel was open showed the first member; the frames overlapped the controls legend at 1280 × 600 on combat levels |
| C1 | party core *(in part superseded by C11: a member makes way)* | §4.2 "It never stands on the player: the trail point is where the player *was*" | The trail point alone cannot promise it (a trail folds back on itself when the player turns round); the rest spots do (`GAP` 0.8 u from the player, `APART` 0.6 u between members, worked out once per stop), and a member rounds the standing player. While the player walks back through the party a member may pass through them. | No collider (P4); a member pushed off its trail point while walking would lose the trail. |
| C2 | party core | §4.2 the follow's numbers | The constants of `Party.js` (§4.2 *As built*): `TAU` 0.16 s feed-forward follow, `REJOIN` 0.9 u, `JUMP` 2.5 u (a jump of the player is a teleport), `PLACE_MOVE` 0.3 u (members placed behind the player wait until it walks on), the snap's search (trail points within 16 u, the first off-screen one: it runs in). | Measured on Emberfall: members within 0.003 u of their trail points on a bridge, stairs and a running reversal. |
| C3 | party core | §4.3 "Talk like a villager (not while it fights or is down)" | Also not while a script directs it, while talking, or on the move (smoothed speed > 0.5 u/s). | A party walking behind the player flashed *Talk* prompts. |
| C4 | party core | §4.1 `leave` "on another level it is back at home on its own level" | The member goes with a puff of dust; its villager on this level (the same id or actor) is shown at its home; on its own level set aside, when that level is attached again (`_applyVillagers`). | The text is silent on what the player sees. |
| C5 | party core | §4.4 the legend line | Shown while `party.count > 0` (not merely once a party was made); on a combat level by `combat.legendExtra` and `combat._device = null` (a private member: the combat legend is set again on its next frame). | For the combat package: a public `refreshLegend()` would be cleaner. |
| C6 | party core | §8 hooks, `state().party` | Additive: `__game.party.trail(who, max)` and `sync()`; `state().party.members[]` gain `follow` ('placed' / 'trail' / 'catchup') and `attached`. `Party`: `trail` (`Trail`), `attached`, `stats`, `closedFrame`, `placeBehind`, `standBeside`, `talk`, `wireUI`, `mapPositions`, `trailInfo`, `dropNav`, event `sync`; exports `Trail`, `SPACING`, `sanitizeRecords`. `PartyMember`: `follow`, `followMode`, `stepToward`, `stand`, `followGround`. `Game`: `togglePartyMenu`, `partyMenuOpen`, `refreshPartyLegend`. Types: `PartyHooks.trail` / `sync` and `Window.PF` by augmentation in `src/game/types.d.ts`. | Tests and the other packages' wiring; nothing renamed. |
| C7 | party core | §4.1 a member's speech bubble | `PartyMember.detach` clears it (`ui.emotes.clear(sprite, true)`: *Part ways*, `leave`, the level going), `join` the villager's (answers S8). | — |
| C8 | party core | §2 a new journey | The title's *New journey* also calls `syncParty()` after `campaign.newGame()` (the story's `setState` does too; idempotent). | It ran before the story package's `setState` hook existed. |
| C9 | party core (review) | §4.2 member k "stands at arc length `spacing · (k + 1)` … walks there at the speed it needs … when the player stops it stops on its point" | A beat late (`REACT · (k + 1)` s: it follows the trail point of then, with the player's pace of then as its feed-forward), eased (`ACCEL` up, the braking curve `√(2 · BRAKE · gap)` down: it trails its point by that braking distance, ≈ 0.23 u at a walk, ≈ 0.7 u at a run), its own spacing (seeded jitter and a sway along the way); where the trail runs toward the camera `LATERAL` u to the side (§4.2 *The side*), where that is walled up to `HANG` u further back; the player stands only after `STAND_AFTER` s without a step | The review: walking north the first member covered 53 – 58 % of the player's sprite (100 % at rest, three members left only the head), and the follow moved like a train (every member starting and stopping in the player's frame, fixed 1.10 / 2.20 / 3.30 u) |
| C10 | party core (review) | §4.2 resting on the trail point | Rest spots are screen-clear (`_screenClear`: never in front of the player on the screen within `CLEAR_SIDE` of its column and `CLEAR_FAR` down it), worked out again after a camera turn once the camera is still; a member that was not following (it stood, or made way) keeps a good spot near the player; to its spot it walks (`REST_PACE`), running only from farther than `REST_RUN` | As C9; a member walking 2 – 3 u back to a trail point at a run looked frantic |
| C11 | party core (review) | §4.2 "No collider"; C1 "a member may pass through the player" | A member ahead of the walking player's step makes way (`_makeWay`: a step aside to `WAY_CLEAR` u from the player's line — up the screen when that step runs up / down it — until the player passed; resting there if the player stops); with no room the player still walks through it (no collider) | The reaction delay and the easing kept members standing in the player's way for longer; walking into the party covered the player (C1 stays for a member with no room) |
| C12 | party core (review) | §4.2 teleports: "members are placed behind the player on standable spots" | Screen-clear spots first (facing up the screen "behind" is in front of the player on the screen: they stand beside it), then any; then a wider, finer search (0.8 – 4 u, 16 ways); no spot anywhere (a pocket too small for three): the member on the player's own spot, in catch-up (`stats.unplaced`); the wide search also takes a spot round one corner (straight from a standable spot the player reaches straight) — never the old unchecked fallback (`P − facing · SPACING`: 114 / 12 132 placements off the map or inside walls on Emberfall, 33 inside the inn's counter) | The review's sweep (three members, every standable spot, four facings: Emberfall ≈ 4 000 placements, its five rooms ≈ 5 500): none on a spot a member cannot stand on or reach (before: 114 on Emberfall, 33 in the inn, 28 in the barn); 20 round a corner (the wide search, C12); 72 on the player's own spot, all in the 1-tile pockets at Emberfall's north edge (no reachable room for three) |
| C13 | party core (review) | §4.2 catch-up "else along the level's walk grid" | With no path on the grid (closed where the player squeezed through — the lamppost beside Emberfall's brick house — or apart parts) back along the trail (`_trailStart` / `_trailWay`, `follow.crumb`); with no way at all the snap at once (it ran into the inn's wall for 2 s first) | The review |
| C14 | party core (review) | §4.4 *G — Party* in "the combat legend too" | G has no pad button: every pad button is taken on a combat level (LT and LS are free only on peaceful ones); a pad opens the panel through a member's talk (A, *Tactics…*). The legend line is `{ keys: 'G', label: 'Party', pad: false }`. **For the combat package**: the pad variant of the combat legend should leave out `legendExtra` lines with `pad === false` (`CombatSystem` legend: `...this.legendExtra.filter((c) => dev !== 'gamepad' \|\| c.pad !== false)`, `legendExtra`'s type gains `pad?: boolean`) — the journal's *B* line has no pad button either | The pad legend promised a G the pad does not have. *(Moot since 2026-10-14: no gamepad, no pad legend; `PARTY_CONTROL` lost `pad` and `legendExtra` rows are `{ keys, label }`.)* |
| C15 | party core (review) | — (additive) | The player's x-ray silhouette fades out while a member nearer the camera covers more than `COVER` of the player's body on screen (`Party.coversPlayer`, `Player.fadeSilhouette(hidden, dt)`: opacity over 0.15 s, no colour / depth write when out — material values, no program; called only once a party exists) | The silhouette's 1.3 u pull is about one member's spacing along the view ray (pitch 32°): it painted a pale ghost of the player over a member in front of it (and one at 2.2 u) |
| C16 | party core (review) | §4.1 `leave`: "its villager appears where the member stood" | …and that spot is its home (`npc.setHome`; with a story `levelMemory(story.levelId).homes[id]`, as the script command `home`: read back at the level's attach, saved with a campaign). Answers D2 (the demo's `home sela` after `party leave sela` is now redundant, harmless) | A `post` / `wander` villager left away from home walked straight home through the player and into a cliff |
| C17 | party core (review) | §4.3 / §4.4 | `Game.talkTo` refuses while the tactics panel is open (the story package's fix makes StoryRunner wait while `partyMenuOpen`); a party change while the panel is open reopens it on the member it showed (`panel.memberId`, UI-6; typed by augmentation of `PartyPanelLike` in `src/game/types.d.ts`); G is bound again by every level built while a party exists (`Game._bindParty`: a combat level's CombatSystem put back its saved bindings — from before a party made there — when it went) | The review: a talk started under the panel; the panel jumped to the first member; G was dead after leaving the combat level the party was made on |
| C18 | party core (review) | — (additive) | `Game.findVillager(who)`, `Game.canJoin(who)` (the join hook asks it first: a refused join makes no party; offered to the story's `party join`), `Game._bindParty`; `Party.canTake`, `coversPlayer`, `stats.unplaced`; `trail()` members gain `goal`, `gap`, `v`, `lat`, `side`, `hang`, `spacing` and the result `covers`; `follow` gains `v`, `lat`, `need`, `side`, `hang`, `jit`, `phase`, `gx` / `gz`, `walking`, `way`, `wayHold`, `crumb`; `PartyMember.stand(dt, face, turnAfter, dir)` shows the player's own sprite direction once turned; a member that a fight (or a script, a talk) takes over while 'placed' follows the trail from then on, and the rest spots are worked out again when one is let go; names coerced to text (`npcDef`: a number or boolean name is its text; the party's lookups); `Party.js` `findVillager(g, who)` delegates to `g.findVillager`; the first join builds the party's walk grid ahead (`_prepareNav`). Tests: `PF.coverage`, `PF.stopStart`, `PF.sweep`, `sandbox/party.follow.review.json`; `PF.checkDrive` checks the gap to the member's own goal (`maxGap`), jumps, halts and the player's coverage instead of the distance from the trail point at `SPACING · (k + 1)`; `PF.checkRest` waits 2.2 s and checks the coverage | Tests and the other packages' wiring; nothing renamed |
| PC1 | party combat | §5.1 `active`: engaged, targeted or down | Also while one of its actions runs (it finishes), while the player is down (it stands still, `mode` `stop`) and while a boss arena is closed (held inside, or waiting at the gate); and *not* while it is more than 18 u from the player with no foe after it (left behind by a teleport or a fall: the follow catches it up or puts it behind the player) | A half-done thrust cut by the follow; a member walking to a dead player; a member stuck far away in "combat" that the follow would have fetched |
| PC2 | party combat | §3 `attack: free`: any foe in range | Foes already in the fight (aggroed) first; a foe not yet in it only while an aggroed foe is within 16 u of the player — never in the 3 s linger after a fight | A free hand pulled the next pack (the quarry's elite boar after Cinderheart fell) and so started a new fight every time one ended |
| PC3 | party combat | §5.2 hit numbers in the ally colour | *Resolved at integration:* `ALLY_NUMBER` (CombatSystem.js) is `'ally'` — WorldLabels' `ally` kind, the party's teal (`.lu-num--ally`, combat.css), a little smaller than the player's numbers | (the package had `'dmg'`: WorldLabels / combat.css belonged to the UI package) |
| PC4 | party combat | — | A member's hits have no hit-stop and no camera shake, a smaller hit star (scale 0.55) and quieter sounds; its damage rolls and crits come from its own RNG (`ally:<id>` ^ the combat seed), so the player's rolls keep their sequence | Hit-stop is combat-wide: three companions' hits froze the whole fight several times a second |
| PC5 | party combat | §5.1 stats at the player's level | Also: the player's level-up fills the members' HP and MP | The player's own level-up refills the player |
| PC6 | party combat | §5.4 approach to `standoff` | A ranged / caster member that stands in line with the player on screen (< 0.9 u apart across the screen and < 2.4 u along it) steps aside before it shoots: 1.8 u from the player across the screen (the side it leans to, the other, then each a little toward the camera), unless the step is blocked. Without a line of sight (or out of range) it goes to a spot at the standoff (≥ 2 u) that sees its target — 8 directions round the target from its own way first, standable, within the leash, chosen on the plan's beat — else to the standoff point on the line to it | Behind or before the player on the camera axis one sprite hid the other; walking straight at a foe behind a bank's lip left a ranger stuck there |
| PC7 | party combat | §5.4 evade: a marker with fill in [0.3, 1) | Also a magma pool (always: it has no fill); ring waves (fill 1) are not rolled out of. The roll's landing must be standable within a step, outside the marker and by the arena rules (±30°, ±60° tried) | Magma is the one telegraph that stays |
| PC8 | party combat | §5.3 one hit per tag per target | Enemy hitboxes and shots hit a member that is up and attached; down or with i-frames they pass through (a shot is marked for it, as for a rolling player); `allyGod` (test hook) makes every member untouchable | — |
| PC9 | party combat | §8 `allyTarget(enemyUid)` | `allyTarget(uid, who?)`: returns the member id the enemy fights or `'player'` (null: no such enemy); `who` sets it first. Added: `allySet(id, { hp, mp })`, `allyGod(on)`, `healAllies()`. `state().combat.allies` only once a member was added (as `state().party`) | Tests force a shaman onto a member; a level without a party keeps its state shape |
| PC10 | party combat | §5.3 boss arena placement | Members within 12 u — down ones too — are placed 0.3–1.4 u behind the player (fanned, clamped 0.8 u inside the rect, on standable ground); the others wait 1.6 u outside the gate's middle (`mode` `wait`) and are kept out of the closed rect | — |
| PC11 | party combat | §5.4 movement | `MemberCombat` moves the member with `member.moveBy` (x / z; the party keeps it on the ground, fights included), cutting a move to the closed arena it stands in, refusing one into a closed arena from outside, and keeping the facing for slides and pushes (moveBy turns it); it uses `member.placeAt` for the arena and writes `member.facing` (x / z) to aim | The arena rules on every displacement; a knockback must not turn the member round |
| PC12 | party combat | §5.4 skills "when a cluster / target suits it" | Sweep: ≥ 2 foes within 2.5 u (or an elite / the boss in reach); Volley: ≥ 2 foes within 3 u of the target; Flare: ≥ 2 within 2.3 u — or an elite / the boss | — |
| PC13 | party combat | §5.4 heal | Mend can heal the member itself; a hit without knockback does not interrupt it (nor Flare); a downed member is not raised by it (it gets up after the fight) | — |
| PC14 | party combat | §5.1 sprite speeds | Written only while the combat drives the member (0 in hit-stop, the player's time scale), set back to 1 when the follow takes over; separation only for a member the combat drives (a follower has no collider, P4) | The follow plays its own animations and speeds |
| PC15 | party combat | §5.4 heal: the lowest below the threshold | Mends are reserved: a member leaves a target that the Mends other members are casting at it (begun, heal frame not reached) lift to its threshold or above. At the heal frame the target is checked again: no longer below the threshold → the lowest other one below it within the Mend's range + 1 u, else the target still if it lacks at least half the Mend, else the cast fizzles (MP back, the next Mend after 1 s) | Three Support healers all began a Mend on the same player in the same frame, 5 times of 5 (53 + 3 + 0 HP for 32 MP) |
| PC16 | party combat | §5.4 approach (melee): to reach | A melee member goes to a spot round its target — 0.7 × its reach from it, its own side first, then ±45° steps — standable at the foe's height (± 0.6 u), within the leash + 0.5 u, by the arena rules, in a clear line to the foe and not in front of the player on screen (< 0.8 u across, −0.1 … 2.2 u toward the camera: its sprite over the player's body) while another spot is free; chosen on the plan's beat, moving with the foe. In reach but in front of the player it steps to a free spot (≤ 2.2 u away, at most every 1.5 s, facing the foe) before its next thrusts | The warden stepped between the camera and the player and covered more than a quarter of the player's body in 19–35 % of a fight's frames |
| PC17 | party combat | §5.4 hold a spot beside the player | The spot is planned anew only when the player moved 1 u from where it was planned or the nearest foe came within 60° of the spot's side (and on the plan's beat while none was found); a member sets off only beyond 1 u, then walks to within 0.35 u — facing its foe on a short step. Standing, it faces one foe (kept while that one is at most 2 u farther from the player than the nearest) and turns only when the foe is more than 35° off its facing | Hold Back members shuffled walk ↔ idle 34–42 times in 10 s with the player still, half of it undone within 0.3 s, and flipped their facing |
| PC18 | party combat | §3 `distance` (leash), §5.4 standoff | A ranged or caster member farther than its leash + 0.75 u from the player — or off screen (beyond ± 0.95 NDC) while a spot on screen sees its target — goes to its shot spot before it shoots or casts a skill; shot spots on screen (± 0.85) first, then any; a kept spot that the player left outside the leash is chosen anew | Guard Me (leash 4) rangers attacked from a median 5.4–5.7 u (up to 9.9 u); Hunt Casters shot from off screen a quarter of the fight |
| PC19 | party combat | §5.2 shots | Arrows and bolts lead a moving target: its velocity (smoothed over 0.1 s while the member aims) × the time of flight, at most 3 u | Half the arrows missed moving foes (13 of 26) |
| PC20 | party combat | §5.1 stats at the player's level | Every change of the player's level — a level-up, `importProgress` on a campaign's arrival (the members were added at the fresh combat's level 1), the `setPlayer` hook — keeps a member's HP and MP fractions of the new maxima (`MemberCombat.syncLevel`; a level-up then fills it, PC5) | Members arrived at a campaign's combat level with their level-1 HP and MP (70 / 105) |
| PC21 | party combat | §3 `target`; PC2 | A foe in the fight (aggroed, or the player's lock-on) always comes before one that is not — above every rule's bonus (boss 1e6, elite 1e5) —, and a foe not in the fight is a target only within 6 u of the player, never an elite or the boss | `target: strongest` took the quarry's sleeping elite boar (not aggroed, 12.7 u away) over the archers fighting the party and woke it |
| PC22 | party combat | §5.4 approach (melee) | A melee member at its spot, or across from its target, but out of its reach in height (> 0.6 u) for 1 s gives that foe up for 3 s | A warden stood under an archer on a 1 u ledge for the whole fight |
| PC23 | party combat | §5.4 movement | A member turns aside round the player when the player stands in its way (ahead within 1.6 u and nearer than the goal, less than both radii + 0.15 u across); being stuck is judged by the net progress of its last move after the frame's separation, not by the move alone | A member right behind the player on the line to its foe ran on the spot for good (the separation gives way to the player) |
| PC24 | party combat | §5.3 switching | A foe a member hits turns on it when the member is nearer to it than 1.25 × the player's distance (was: nearer than the player); an archer or a shaman also when the member's shot came from within 10 u (its own reach). A member falling back behind the player (`retreat`) is let go at the next check (0.5 s) as soon as the player is the nearer, its hold or not | Ranged members took no damage in most fights; foes turned on a member only 2–6 times a fight. (With more threat a member that fell back stayed hunted until it went down: the fall-back hands its foes to the player.) |
| PC25 | party combat | §5.1 stats; §5.5 numbers | The balance pass (measured with the fixed-step bot of `sandbox/combat_play.js` playing as a careful human beside the companions, the same seeded fights before and after): lower `CLASS_STATS` (ATK −41 % for the warden, −20 % for the others at L 3; less HP and DEF — §5.5 *Stats*), the warden's pause after its combo 0.75 s (was 0.55), a party factor on ATK (`ALLY.partyAtk`: × 0.85 with two members, × 0.72 with three), and a member that heals `often` (Support) twice as long between basic attacks and skills (`ALLY.healerPace`). Measured over 8 fights per companion (glade, Ruins, quarry, the quarry at Lv 2; 2 seeds of the bot): kills by one companion on Balanced 28–48 % (were 35–65 %; damage 31–40 %, were 40–57 %), on Support 14 % (mystic) / 35 % (warden) (were 32 % / 60 %), by three on Balanced 65 % (81 %); All-Out wardens went down 10 times (2), the full party twice (0); a lone mystic took 233 damage (29) | One companion on Balanced took up to 65 % of the kills, three 81 %; Support no fewer than Balanced; the ranged ones hardly took damage; none went down on Balanced |
| PC26 | party combat | §3 `attack: assist` "aggroed on one of them" | A foe that fights the player or the party *now*: the lock-on, one the player hit in the last 4 s, one whose target is a member, or an aggroed one within 3 u of the player (`ALLY.assistNear`) — not every aggroed foe | Every foe of a fight is aggroed, so `assist` was `free`: Guard Me and Support chased foes like Balanced |
| PC27 | party combat (2026-10-14, KNOWN_ISSUES PARTY-17) | §5.1 `active`: "while the combat is `engaged`"; §5.5 regeneration "`engaged` off" | A member fights while a fight is on — `combat.fightOn()`: `engaged` and the boss fight, a hit-stop or slow motion, or an awake foe still aggroed anywhere — not in the combat's linger after its last foe, where only a Mend due keeps it (`_mendDue`); the regeneration and the get-up count from the end of the fight too (a downed member is up 2 s after it, not 5 s). `engaged` itself and all its readers are unchanged (the solo bot keeps its digest) | `engaged` lingers 3 s of free play after the last foe within 16 u (paused by a dialog, kept by a teleport): a member was held in combat mode `hold` for those seconds, so `talkTo` refused it and Space skipped it — a companion recruited right after a fight, or talked to again at once, answered only after ≈ 3 s of play |
| D1 | demo *(resolved by S11: a choice after a block shows its options on the held line; her questions stay)* | §9 "a choice to take her along"; STORY_SCRIPT.md §4 "a `choice` after lines shows its options on the last line" | Both of Sela's choices ask a question of their own (*Shall my spear walk with you?*, *How do you want this spear?*). | A `choice` that follows an `if` / `else` or a `cycle` block opens a page of its own with an empty text: `StoryRunner._say` puts the options on the lines just before it in the same block only. For the story package: carry the last line shown across the block, or say so in STORY_SCRIPT.md §4. |
| D2 | demo *(resolved by C16: a villager who leaves keeps the spot as its home; her `home sela` stays, harmless)* | §9 *Part ways* (`party leave sela` with a line) | `party leave sela` is followed by `home sela`: the spot she left from becomes her post. | A `post` (or `wander`) villager put back away from home walks straight home (`Npc._updatePost` → `_walkTowards(home)`: no path, the player not yielded to) — from the caldera stair through the player and into the first cliff, walking on the spot there. For the party core: `Party.leave` (also *Part ways* of the party conversation and `__game.party.leave`) could make the leave spot the villager's home, walk it home on the walk grid, or put it home out of view. |
| D3 | demo | §9 one background event (the quarry lip, Guard Me) | Additive: a second one, `ev_sela_caldera` on the caldera stair, sets *Support* before Cinderheart. `coverage()` asks for the join and a background `party rule` (COMBAT.md §15.6); the generator refuses to write on a story error. | Shows the story changing a rule twice; keeps the demo from being dropped silently. |
| D4 | demo | — (the fixed-step bot) | `sandbox/combat_play.js` (`_visits`) reads a villager's visits from the story's state on a level with a story (`story.state.visitsOf(story.visitKey(npc))`), else `game.visits` as before. Its digest is unchanged (`1d81f069`). | With a story the game counts conversations in the story (`Game._interact`), so `game.visits` stayed 0: the bot talked to Maren again and again for 240 s and failed four goals. Outside the demo's files: the smallest fix that keeps the bot's route. |
| D5 | demo | §9 one companion, Sela, and her two events (`ev_sela_caldera`: `if: party:sela`) | Additive: Sister Ilse (`party join ilse as mystic support`, the party's healer) and Rook (`party join rook as ranger balanced`) join at the Waystone Camp, with talk scripts of Sela's shape; the three fill the party. Every offer is guarded by `if party >= 3` (a full party hears a line and no offer; on this level only a villager joined otherwise — the harness's Pip, by the hook — can fill the party without the one talking); Sela's join line reads `if party = 1` "Then it's the two of us. …" `else` "Then the watch marches with you. …"; `ev_sela_caldera` runs only `if: party:sela and not party:ilse`; two events more, `ev_rook_ruins` (*Hunt Casters* in the Bramble Ruins) and `ev_ilse_caldera` (her bark on the caldera stair); `coverage()` asks for a join as each class, rule 16 checks the banners' levels against the enemy table | The level is balanced for the party of four (a static table: nothing scales with the party's size; alone the pass is hard by design). An offer to a full party would end in a refused join (a warning, §7.1); with Ilse in the party the healer is there already, so Sela keeps her rule |
| D6 | demo | — (the fixed-step bot; D4) | `sandbox/combat_play.js` plays with the party: a `join` task (talk to the villager — every page, its offer's *Walk with me* — and fail unless it is a member then) recruits Rook and Ilse at the camp after the drill reward and Sela at the Crossroads after the rest (`party: true` tasks; `start({ party: false })` plays alone, the hard way); `verify()` wants the party of three; `summary().line` adds `party 3 kills <n> downs <n>`, `report()` a `party` entry (`members`, `kills`, `dmg`, `hurt`, `downs`, `healed`, `playerDmg`, `playerKills`) and per zone `allyKills` / `allyDowns`. The planned fall beside Old Ironhide: the members hold back (`__game.party.rule(id, 'passive')`, the test hook — a player would pick *Hold Back*) while the player falls, and the respawn gives them their rules back; with no Old Ironhide left (a fight woke and killed him first — the expert alone does) the fall and its respawn check are skipped (a note, not a failure). Fixed step: a chunk the game loads mid-run (the party's at the first join: `Game.ensureParty` → `_partyLoad`) is awaited between two frames (`chunkLoads`). Digest `cf165213` (`combat.play.json` = `.fast`; human `8c4ef71b`) | The level is balanced for four: the bot plays it as meant. Beside the party the companions killed Old Ironhide before the planned fall. The chunk arrived in real time, so the run depended on how fast frames went: `combat.play.json` and `.fast` gave two digests (`f0646668`, `60e442e4`) |
| D7 | demo (2026-10-14) | — (the fixed-step bot; D6) | A dialog's answers take F / Enter only once armed and Space never answers (INPUT_AND_CONTROLS.md §4): the bot presses no confirm key while answers show, waits for `ui.dialog.isChoiceReady` and taps F — after ArrowDown to *Walk with me* when its `join` task needs another answer (an ArrowDown arms the list at once). Its planned fall holds the party back **and** heals no one: `__game.party.rule(id, 'passive')` plus `__game.party.set(id, 'heal', 'never')` (a player would pick *Hold Back* and *Heal: Never*); the respawn gives the rules back. Digests (with the review's fixes) `978c16d7` (`combat.play.json` = `.fast`; 301.117 s, Cinderheart 61.300 s, companions 12 kills), human `fe4f3190` (338.583 s, Cinderheart 88.200 s, companions 17 kills, none down) and alone `d8d773df` (607.550 s) | With the answers' new timing Sister Ilse, held back on *Hold Back* (which still mends at half HP), kept the human model standing beside Old Ironhide until its planned fall timed out (120 s) |

---

## 12. The heroes of Vanquish the Evil Dragon (party package)

*(owner: the party package of [DRAGON_CAMPAIGN.md](../contracts/DRAGON_CAMPAIGN.md) §4 —
`src/game/party/MemberCombat.js`, `rules.js`, `strings.js`, `types.d.ts`, the weapons' drawing in
`src/engine/pixel/CharacterSprites.js`, `src/engine/pixel/fx/partyFx.js`,
`src/engine/fx/presets/party.js`, `src/engine/ui/art/icons/party.js`, the three classes' labels and
help in `PartyRules.js`, `sandbox/party.vq.*.json`, `sandbox/party_vq.js`. The campaign's contract
§5.4 / §6.8 is binding; this section is what was built.)*

Three classes join §3's (`PARTY_CLASSES`): **`cleric`** (*Cleric*, weapon `holystaff`, caster —
Sister Seraphine), **`icemage`** (*Ice Mage*, `icestaff`, caster — Lyra), **`greatshield`**
(*Greatshield*, `greatshield`, melee — Brannoc). A villager joins as one with `party join <who> as
<class> [<preset>]` (or `__game.party.join(id, { cls })`); one whose sprite carries the weapon joins
as its class without `as` (`classForWeapon`). The warden, the ranger and the mystic are untouched:
their code paths never read the heroes' state (`MemberCombat.vq` false), and the fixed-step bot keeps
its digest (`combat.play.fast.json` `978c16d7`).

### 12.1 Stats (`CLASS_STATS`; the player's level is the party's — the campaign starts at 10)

| Class | Level 1 (HP / MP / ATK / DEF) | Per level | Level 10 | Speed (walk / run) |
| --- | --- | --- | --- | --- |
| cleric | 64 / 72 / 6 / 2.6 | 7 / 7 / 1.5 / 0.6 | 127 / 135 / 19.5 / 8 | 3.2 / 5.8 |
| icemage | 56 / 74 / 7 / 2 | 6.2 / 7.5 / 1.9 / 0.5 | 112 / 142 / 24.1 / 6.5 | 3.2 / 5.8 |
| greatshield | 108 / 32 / 6 / 6 | 12 / 3 / 1.4 / 1.2 | 216 / 59 / 18.6 / 16.8 | 3.0 / 5.6 |

ATK is × `ALLY.partyAtk` by the members fighting (three: × 0.72) as for every class. The player at
level 10: 208 HP, ATK 39, DEF 13.

### 12.2 The kits (`KIT`; frames at 60 Hz; every hero also rolls as §5.5)

| Class | Basic | Skill | Second skill | Heal |
| --- | --- | --- | --- | --- |
| cleric | *Holy Bolt* 26 f (release f14): an orb of light, 11 u/s, homing 5 rad/s, range 11, mv 1.15, splash r 1.0 / mv 0.45; 0.7 s | *Judgement* (18 MP, 12 s): 40 f; at f18 a sun glyph (r 3.5) on the foes' spot; 0.45 s later six pillars of light come down round it (a ring of 2.3 u, 0.06 s apart; each a circle r 1.3, mv 0.95, kb 0.5), 0.16 s after the last the great pillar (circle r 3.5, mv 1.5, kb 1.6, hit-stop 4 frames) | *Sanctuary* (26 MP, 24 s) — a heal, ruled by `heal`: 48 f; at f26 a great circle (r 4) for 4 s on the middle of the hurt; 8 ticks heal the player and the members up inside 40 % of max HP + 16 in all; `sys.ward(0.3, 6)` | *Mend* (14 MP, 4 s, 45 % + 16, 10 u); the raise (§12.3) |
| icemage | *Frost Lance* 24 f (release f12): a spear of ice, 17 u/s straight with the shot's lead, range 12, mv 1.25, chill 2.5 s (slow 0.3; never a boss, not again on a foe still chilled > 0.5 s); 0.65 s | *Blizzard* (20 MP, 12 s): 40 f; at f20 a storm (r 4) for 4 s on the foes' spot: 5 ticks every 0.8 s (circle r 4, mv 0.55, kb 0.15, chill 1.2 s, slow 0.5) | *Glacial Tomb* (24 MP, 16 s): 44 f; at f22 a frost glyph grows for 0.5 s, then ice spikes erupt in two rings and the middle (circle r 3.5, mv 2.4, kb 0.3, freeze 2.5 s — a boss is only chilled: the core's `Enemy.freeze` —, hit-stop 4 frames); they shatter 0.9 s later | — (`mend: null`) |
| greatshield | *Shield bash* 22 f (sector r 1.6 / 50°, mv 0.9, kb 1.4, stun 0.5 s), then at once while in reach the *mace* 28 f (sector r 1.8 / 65°, mv 1.5, kb 1.1); 0.6 s pause; reach 1.4 u | *Bulwark* (16 MP, 16 s): 40 f; at f16 a war cry — `sys.taunt(self, x, z, 6, 5)` — and a ward dome over the party — `sys.ward(0.25, 6)`; armour to f40 | *Earthshatter* (18 MP, 12 s): 46 f; at f22 the mace slammed down 0.9 u ahead: a shockwave (circle r 3.5, mv 2.0, kb 2.6, knockdown, hit-stop 5 frames), 0.14 s later a ring of stone spikes (ring 1.0–3.8, mv 0.9, kb 1.4); armour to f46 | — (`mend: null`) |

The action a hero runs keeps §5's kinds for the combat core and the enemies (`AllyAction`): its
missile is `bolt`, its combo `a1` / `a2`, a caster's skill `flare`, Sanctuary and the raise `mend`,
the greatshield's skills `sweep`; `MemberCombat.move` names the hero's move (`holyBolt`,
`judgement`, `sanctuary`, `mend`, `revive`, `frostLance`, `blizzard`, `glacialTomb`, `bash`,
`mace`, `bulwark`, `earthshatter`; null between moves and for the other classes). A hero's missiles
and spells on the ground are its own (`_missiles`, `_fields`), stepped on the combat clock with its
sub-steps (they hold through a hit-stop and in a cutscene) and hitting through `addAllyHit` — the
missiles as `projectile` hits (a shot's threat rules), the spells as `skill` hits. A missile ends on
the first foe it touches (the hurt radius and the body band, as the combat's shots), on the ground,
in a wall or at its range.

**Getting hit.** The greatshield has **super armour**: a blow without a knockdown (and kb < 2.5)
never staggers it — it rings off the shield (sparks, `guard`) — and a push does not move it; a
knockdown fells it except through its skills' armour frames. A caster's cast (a skill, Sanctuary,
Mend, the raise) is not broken by a hit without knockback (as the mystic's Mend and Flare).

### 12.3 Healing: Mend, Sanctuary, the raise

The cleric heals by her rule's `heal` like every healer (§3): first a **raise**, then
**Sanctuary**, then **Mend** (the lowest below the threshold, §5.5's reservations).

- **Sanctuary** is due when two of the party (the player and the members up, within its range + its
  radius) are below the heal threshold + 0.2 (at most 0.9), or one is and four foes in the fight
  press the player (within 5 u); it lands on the middle of the hurt (she walks to within 9 u). It is
  a heal, not a skill: `skills` does not hold it back, and *Support*'s pace does not lengthen its
  cooldown; each tick emits `allyHeal` (her id, `player` or the member's id, the HP) per
  one it healed.
- **The raise** (24 MP, 10 s; `KIT.cleric.revive`): a fallen member within 9 u of the player (in a
  closed arena: anywhere in it) with no foe of the fight within 2.5 u of it (1.25 u once it has been
  down `brave` 6 s). She walks to it and kneels (pose `tuck`, 35 f), lifts her staff
  (`cast`), and at f50 it rises with 40 % of its max HP and 1.5 s of i-frames
  (`MemberCombat.revive(frac, iframes)`; events `allyRevive` (her id, its id) and `allyUp`) under a
  pillar of light. A blow with knockback breaks the cast (the MP and the cooldown are spent); a member
  who left meanwhile, or rose by itself, gives half the MP back. A fallen member still gets up by
  itself 2 s after the fight (§5.5); a fallen **hero** also mid-fight, after `VQ_AI.rally` (25 s, combat
  time) down — with `ALLY.getUp` of its HP — so a long fight never keeps one down for good (the
  cleric herself included).
- **Her MP economy** (a long fight; rv-play #5): `KIT.cleric.mpRegen` 2.5 MP/s in a fight (the others
  keep `ALLY.mpRegen` 0.8); Mend and Sanctuary always leave the raise's 24 MP — unless the player is
  below `critical` (25 %) of its HP, when a Mend on the player may spend it —; Judgement (cooldown
  12 s) leaves the raise's and a Mend's MP or `skill.keep` (35 %) of her max, the more. Measured on
  Vorthrax (`sandbox/fix_party.boss.json`, a careless player kept alive, the companions not): her MP
  in phases 2–3 stays at 24 or more but for the player's emergencies (it ran at 0–18 before), the
  raises happen, and no member stays down longer than the rally (≈ 31 s; 74 s before).

### 12.4 The AI (`_thinkHero`; `VQ_AI` in rules.js)

In order: a closed arena from outside → wait at its gate; evade (as §5.4); the cleric's raise,
Sanctuary, Mend; retreat; fight — the target as §5.4, its skills by `_heroSkill` —; hold.

- A hero's skills count only **foes in the fight** (alive, awake, aggroed, or the player's lock-on;
  no dummy, none walking home): a pack asleep nearby is never pulled in by an area spell.
- A caster's spell lands on its target's spot pulled halfway to the middle of the fighters within
  2.5 u of it; it needs a line of sight to the target and the spell's range.
- **Cleric**: Judgement on 2 fighters within 3.2 u of the spot, or an elite or the boss (her MP
  reserve, §12.3).
- **Ice mage**: Glacial Tomb on 4 fighters within 3.2 u (or a tough target); else Blizzard on 3 within
  3.6 u — never with a boss as its target (it would keep the boss chilled: Blizzard is for the adds);
  else the Tomb on 3. Her Frost Lance chills no boss and does not chill again a foe still chilled
  more than `refresh` 0.5 s (rv-play #4: the lances kept Vorthrax at half speed for good).
- **A caster hero and a boss**: it shoots from at least its standoff's 1.6 u plus the boss's radius
  plus `VQ_AI.bossBerth` 2 u from the boss's centre, and steps back when nearer — out of its claws
  and stomp.
- **Greatshield**: Bulwark when 2 fighters within 6 u are after someone else (the player, a member),
  or 4 are within 6 u at all, or the player is below half with a foe on it; else Earthshatter on 2
  fighters within 3.2 u at its height, or a tough target in reach.
- After one of its skills a hero waits 1.6 s before the other (`VQ_AI.skillGap`): two big spells of
  one hero never land together. `skills: save` keeps a Mend's MP (the cleric's; the others have none
  to keep); a class without Mend has no *Support* pace.

### 12.5 The look

- **Weapons** (CharacterSprites, combat and plain sheets): `holystaff` — a gilded staff with a gold
  sun, its core glowing (glow texels: emissive under the combat's `combatFx`) and rays; `icestaff` — a
  silver staff with a long glowing ice crystal in a claw; `greatshield` — a tower shield (7 × 11 px:
  a steel rim, the field in `gear.shield`, default `#2c4f86`, a gold wyvern crest) on the left arm —
  its back in the back view, edge-on in the side views —, a flanged mace in the right hand. Combat
  poses: the staves take the mystic's `STAFF_ACTS`; the greatshield's `SHIELD_ACTS` thrust the
  shield at the foe (`thrust`, the bash), raise the mace behind the head (`backhand`, the wind-up of
  the mace and of Earthshatter) and both arms in the war cry (`cast`). New label materials `GILT`,
  `HOLY`, `ICE`, `SHIELD` (ids 40–43, used by no other sheet): every existing sheet is
  pixel-identical (`sandbox/party.vq.hashes.json`: every preset's plain sheet and its combat sheet
  with each older weapon; `sprite_art.combat.json`).
- **Effects**: quads of the combat's FX batch (`SpellFx`, one per hero; ≈ 20 at a hero's busiest)
  with the atlas frames of `partyFx.js`: the ground glyphs `partyGlyphHoly`, `partyGlyphFrost`,
  `partyGlyphWard`, `partyWardRing` (under each warded member for the ward's 6 s), `partyCrack`, the
  shockwave `partyRing`, the vortex `partySwirl`; upright `partyPillar`, `partySunburst`,
  `partyHolyOrb`, `partyRockSpike`, `partyDome`. Ground glyphs lie flat 0.3 u above the ground (over
  the short grass; a field of tall grass still hides them) — allies' spells show glyphs, never an
  enemy-style marker. Bursts: `partyFrostShards`, `partyFrostGlint`, `partyFrostTrail`,
  `partySnowfall`, `partyIceChunks`, `partySnowStreak`, `partyIcePuff`, `partyDust`, `partyRubble`
  (and the cleric's `holy*` / `life*`, the greatshield's `earth*` in `presets/holy.js`, `earth.js`) —
  each copies the pool-key fields of a warmed combat burst (the streaks of `hitSpark`, the stars of
  `healGlow`, the smoke of `deathPoof`, the bits of `splash`): for the cleric and the greatshield
  **no material, burst pool, program or light is added** (the program count after every spell
  equals the count after load). Shakes at the big moments (Judgement's last pillar 0.16, the Tomb
  0.18, the slam 0.32, the war cry 0.14). *(2026-10-21: each hero's effects are now its look
  package's — the ice mage's, the cleric's and the greatshield's below —, every one with a `SpellFx`
  of its own; no burst pool is added, but the packages add programs (compiled at load) and take the
  combat VFX lights. `partyRockSpike` and `partyDome` are no longer drawn: the greatshield's spikes
  and dome are 3D.)*
- **The ice mage's look** *(2026-10-19; [COMBAT.md §28 A13](../contracts/COMBAT.md#28-party-allies))*
  is [`src/game/party/IceSpellFx.js`](../../src/game/party/IceSpellFx.js), on a level where an ice
  mage can fight: two-layer ice quads (`partyIceLance` / `…Lit`, `partyIceShard` / `…Lit`,
  `partyIceShell` / `…Lit`, a body under the halo's threshold and its lit facets above it), flakes,
  bokeh, `soft` mist and a glow disc, the bright ones (lit layers, flakes, bursts, stars) with the
  FX batch's halo, all dimmed after dark; the
  Tomb's 3D crystals (`IceCrystals`) rising ring by ring to the hit, cracks racing from her staff
  with a star and a spell light riding them, frost and frozen tufts on the ground (`GroundFrost`),
  ice shells on the foes it froze (`Enemy.iceShell`), the shatter into bouncing shards; the
  Blizzard's far streaks, circling flakes, hail, mist banks, frost and a gust (`Weather.gust`);
  spell lights from the game's 4 combat VFX lights (`World.acquireSpellLight`, `VfxLights.js`: point
  lights beside the lamps, made on every level before the first frame, never a lamp; one field
  light at a time per ice mage, a lance's spark only from a free one; by day they and the frost's and crystals' glow are dimmer); her staff crystal's glow
  (`setGlow` on her `combatFx` sprite) building through each wind-up, flashing at the release. Its
  programs (the crystals, their shadow, the frost, the halo) compile at load; the moves themselves —
  timing, hits, statuses, hit-stop, shake and their own sounds — are unchanged (the look adds one
  sound: the crystals breaking the ground, `iceSpike`). Her old spikes, frost floor and
  blended frost mist are gone.
- **The cleric's look** *(2026-10-21, review fixes 2026-10-22; [COMBAT.md §28 A15](../contracts/COMBAT.md#28-party-allies))*
  is [`src/game/party/HolySpellFx.js`](../../src/game/party/HolySpellFx.js), on a level where a
  cleric can fight (`classMayFight('cleric', …)`): a pale champagne gold for her light — bodies under
  the halo's threshold, cores, stars and bursts above it with the halo — and a deep life green for
  the heals, × (1 − 0.35 uNight). The Holy Bolt's orb and haloed core riding a small light, its
  burst behind the foe and a splash ring; Judgement staged — the staff's sun charging, the glyph over
  a filling disc, sigils, each pillar a bright core then its body (lower on the camera's side, at
  half alpha where it would hide a foe or a hero), the inhale, the great pillar just beyond the
  centre, burn marks, the glyph burning out —; Sanctuary's one continuous green ward ring over a
  faint glyph, a pulse per heal tick, the ward rings and a shimmer on the warded; Mend's three stars
  arriving with the heal; the raise's glyph, warming sprite and pillar. Her lights: one `field`
  (Judgement, the raise) and one `minor` (the bolt, Mend, Sanctuary's fill) of the combat VFX
  lights, ≥ 2 u up, dimmer by day, flashes on the frame's own time (Judgement's payoff flashes after
  its hit-stop). Her staff sun's glow texels (`setGlow`). The heroes' highlights (`setHighlight` on
  the player and the members: the ward shimmer, the heal pulses, the raised one's) are written by
  her stage alone (`HolyStage.highlight` / `forget` / `clearHighlights`) and cleared in a scene, a
  rest, a death and a travel; a ward's look ends when its member leaves. Her presets are
  `presets/holy.js` (`holySpark`, `holyMotes`, `holyTrail`, `holyAscend`, `lifeRise`, `lifeMotes`,
  `lifeAscend`).
- **The greatshield's look** *(2026-10-21, review fixes 2026-10-22; [COMBAT.md §28 A16](../contracts/COMBAT.md#28-party-allies))*
  is [`src/game/party/EarthSpellFx.js`](../../src/game/party/EarthSpellFx.js), on a level where a
  greatshield can fight: matte stone and dust, a brief warm clang off the shield, the azure ward,
  amber cues under the bloom. Earthshatter's grit and low charge light, the slam's crack flashing
  gold and dark within ≈ 0.45 s, a matte shock ring and a low dust ring, then 3D stone spikes
  (`RockSpikes`: lit by the sun, casting shadows) bursting up in a sweep at the ring hit's own
  angles and radii — never inside a character's clearance, lower on the camera's side —, cracking
  and sinking; Bulwark's ward glyph, the cry's clang at the shield's crest, an amber roar ring and a
  warm flash sliding into the ward's azure light, the 3D hex-lattice dome (`WardDome`, cut-out, open
  in the middle) rising over the party and dissolving into motes, glints on the warded, an amber
  snap ring at each foe drawn, the ward rings pulsing for 6 s (a member's ring goes when it leaves);
  the bash's clang, the mace's steel smear, a block's glint. His lights: one field light
  re-targeted from skill to skill, at most one spark from a free light; peaks ≈ 6 at night. His
  crest's glow texels (`gear.crestGlow`, `setGlow`). His presets are `presets/earth.js`
  (`earthDustRing`, `earthGrit`, `earthChips`, `earthChipPuff`, `earthShieldSpark`,
  `earthCrySpark`, `earthWardMote`).
- **The scene settle** *(2026-10-22)*: on a set-piece level a story scene that starts while the
  heroes' spells are up (a kill may start one) fades every hero's look — the three companions' and
  the player's — out over 0.25 s of frames: the lights dark at once, the one-shot effects gone, the
  3D pieces sinking or dissolving; what still stands (a ward and its rings, Sanctuary, the ice
  shells, the Fang wave) comes back over 0.25 s when the fight runs again. A talk or the map only
  holds the looks, their lights dark. A cleric or a greatshield joined by the `__game.party.join` /
  `story.run` hooks on a level `classMayFight` did not foresee (the in-page fixtures
  `combat_vq.js`, `brutes.js`, `dragon.js`) has no look, only a `console.info` — as the ice mage.
- **Sounds** (`VQ_SFX_NAMES`): `holyBolt`, `holyPillar`, `sanctuary`, `iceShard`, `blizzard`,
  `iceSpike`, `freeze`, `shieldBash`, `taunt`, `earthshatter`, `ward`; with the combat's `boltHit`,
  `guard`, `crash`.
- **Class icons** (`CLASS_ICONS`, the tactics panel): `holystaff`, `icestaff`, `towershield`.

**Quieter on the ground** (rv-play #7: glyphs, ice spikes and Sanctuary's circle buried the small
foes of a wave): `SpellFx` takes an opacity cap (`alpha`, through the batch's dither, so the foes
standing on an effect show through it) — ground glyphs 0.5, floors 0.35, rings 0.6, Sanctuary's
circle 0.42 (one glyph, no inner one), the ward rings 0.5, the dome 0.55, spikes 0.85; the ground
colours stay under the bloom (no white glare), the pillars and spikes less white; the Tomb's spikes
were made smaller (×0.7; since 2026-10-19 they are IceSpellFx's crystals, lower where they stand
before a foe — the look above) and stand 0.9 s, the stone spikes ×0.75 for 0.7 s, the crack 1.4 s;
the Blizzard was kept to one swirl, 2 u up, over the small foes' heads (now IceSpellFx's flakes and
mist); fewer particles everywhere, the presets' colours
softer (pool keys unchanged). *(Since 2026-10-21 the dome and the stone spikes are the
greatshield's 3D `WardDome` and `RockSpikes` — the dome cut-out and open in the middle, the spikes
kept out of the characters' clearance — and the cleric's and the greatshield's ground marks keep
the same caps, `GLYPH_A` 0.5 and `RING_A` 0.6.)*

### 12.6 The combat core's side

The heroes' hits carry the statuses and the feel of DRAGON_CAMPAIGN.md §6.4 on their `HitSpec`
(the core's `HitStatus` / `HitFeel`, COMBAT.md §29): Frost Lance `chill` / `slow`, Blizzard's ticks `chill` / `slow`,
Glacial Tomb `freeze` (a boss: chilled, by the core) and `feel.stop`, the bash `stun`, Judgement's
great pillar and Earthshatter's slam `feel.stop`; unset on every other hit. The core applies them
(`Enemy.chill` / `freeze` / `stun`, its hit-stop; `feel.stop` in frames). Bulwark calls `sys.taunt(ally, x, z, r, seconds)` and
`sys.ward(frac, seconds)`, Sanctuary `sys.ward`.

### 12.7 State and tests

`info()` of a hero adds `hero` (`HeroState`: its move, the second skill's, the raise's and the gap's
cooldowns, what it cast, its missiles, spells and quads, whom it goes to raise; the ice mage's look,
`ice`: `IceLookState` — its effects, the staff's glow, lances, fields, crystals, frost patches,
shells, the gust, the VFX lights `acquired`, `refused` and `held` now); `heroInfo()` alone. The ice mage's look in the
campaign: `sandbox/party.ice.json` / `party.ice.lair.json` (helpers `sandbox/party_ice.js`;
[TESTING_AND_VERIFICATION.md §8.2.1](../development/TESTING_AND_VERIFICATION.md#821-vanquish-the-evil-dragon)).
*(2026-10-21)* The cleric's look adds **`holy`** — `effects`, `glow` (the staff sun's), `star`,
`bolts`, `fields` (the kinds of her spells up as they look), `motes`, `wards`, `tether` (Mend's
stars in flight), `raise` (its phase or null), `pulses`, `settling`, `show` (the share shown: < 1
while a scene settles it or it comes back), `oneShots`, `lights` { `acquired`, `refused`, `field`,
`fieldRefused`, `minor`, `minorRefused`, `held`, `lit`, `lowest` (the lowest height a light of hers
stood at over the ground, or null) } —, the greatshield's **`earth`** — `effects`, `quakes`,
`spikes`, `bulwark`, `dome`, `wardRings`, `taunts` (the amber snap rings up), `glow` (the crest's),
`crest` (his sheet has the crest's glow texels), `settling`, `settled`, `back` (the ward rings'
share shown: it falls in a scene and comes back after it), `lights` { `acquired`, `refused`, `held`, `field`, `spark` } —; `quads` counts
the look's quads too. Both are typed `object` in `types.d.ts` for now (the ice mage's is
`IceLookState`). Their stages report `combat.system.holy.info()` (`directors`, `lights`,
`halo`, `highlights`) and `combat.system.earth.info()` (`directors`, `spikes`, `dome`, `halo`). The
checks: `sandbox/party.holy.json`, `party.holy.lair.json`, `party.holy.none.json` (helpers
`sandbox/party_holy.js`), `sandbox/party.earth.json`, `party.earth.lair.json`,
`party.earth.none.json` (helpers `sandbox/party_earth.js`); the four heroes casting together,
`sandbox/vq_vfx.stack.json` / `vq_vfx.stack.lair.json` (helpers `sandbox/vq_vfx_stack.js`) —
queries in [COMBAT.md §28 A14–A16](../contracts/COMBAT.md#28-party-allies) and
TESTING_AND_VERIFICATION.md.
Tests — the fixture of `sandbox/party_vq.js` (a proving ground with the three as villagers and packs of
goblins, slimes, drakeborn, boars and archers; slot `party-vq`):

```bash
npm run check -- --page=sandbox/index.html --query= --out=party_vq --wait=500 --fps=0 --script=sandbox/party.vq.fight.json    # joins, a fight per pack with the AI's choices, the raise, ward / taunt, statuses, determinism, perf, programs
npm run check -- --page=sandbox/index.html --query= --out=party_vq_spells --wait=500 --fps=0 --script=sandbox/party.vq.spells.json   # a screenshot of every move
npm run check -- --page=sandbox/index.html --query= --out=party_vq_sheets --wait=500 --fps=0 --width=1920 --height=2000 --script=sandbox/party.vq.sheets.json   # the 218 sheet hashes, the heroes' sheets
npm run check -- --page=sandbox/party_ui.html --query=combat=1 --out=party_vq_ui --fps=0 --script=sandbox/party.vq.ui.json   # the tactics panel with the three (also --lang=ja|zh, three sizes)
```

The campaign's fights, played in fixed steps by a careless player (no roll, no draught; `waveProbe`,
`bossProbe`, `carry` in `sandbox/party_vq.js`, with `sandbox/vanquish_story.js`):

```bash
npm run check -- "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&story=wyrmspine" --wait=0 --fps=0 --script=sandbox/fix_party.waves.json --out=<name>   # each wave: seconds, the player's worst HP, the companions' downs, who killed what
npm run check -- "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&story=lair" --wait=0 --fps=0 --script=sandbox/fix_party.boss.json --out=<name>        # Vorthrax: the cleric's MP per phase, the boss chilled %, downs, raises, who hurt whom
npm run check -- "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&story=wyrmspine" --wait=0 --fps=0 --script=sandbox/fix_party.look.json --out=<name>    # waves 2 and 4 held mid-fight for screenshots (the effects over the foes)
```

### 12.8 The heroes' looks (proposed villager specs; the author places them)

`sandbox/party_vq.js` `HEROES`: **Sister Seraphine** — preset `cleric`, white veil (`hat: 'hood'`,
`hatColor: '#fbf8f0'`), a cream habit (`robe`, top / bottom `#eadcb8`, accent and sash `#c8942a`),
a short gold mantle (`cape: { color: '#d4a23a', style: 'short', lining: '#8a5a1a' }`), `weapon:
'holystaff'`, gold eyes; rule *Support*. **Lyra** — preset `scholar` with silver hair (`#c9d3e2`,
long), a circlet, deep-blue robes (`#2a4486` / `#1d2d62`, accent `#9ad8ff`) and cloak (`#1f3066`,
lining `#78b4e6`), `weapon: 'icestaff'`, no glasses or book; rule *All-Out* proposed — the
campaign has her join *Balanced* (dodging on; on All-Out she took most of the dragon's barrage and
claws, 2026-10-15). **Brannoc** — preset
`guard`, stout, full beard, helmet, a crimson tabard (`#7c1f24`) over mail (`shirt: 'metal'`),
pauldrons, bracers, gloves, `weapon: 'greatshield'`, `gear.shield: '#7c1f24'`; rule *Balanced*.

### 12.9 Deviations

| # | Text | Code | Why |
| --- | --- | --- | --- |
| V1 | DRAGON_CAMPAIGN.md §6.8 the cleric's "strong single heal" | It is her Mend (`KIT.cleric.mend`, 45 % + 16); the raise is a fourth move of hers | The kit keeps §5's three slots (basic, skill, heal) and adds the second skill and the raise |
| V2 | — | The heroes' missiles are their own (`MemberCombat._missiles`), not the combat's projectiles | The combat's projectile kinds are core's (`Projectiles.js` LOOKS); the heroes' bolts home or chill and draw their own frames |
| V3 | §5.2 "Allies' attacks show **no** ground markers" | The heroes' spells show **ground glyphs** — FX quads, never the enemies' GroundMarkers telegraphs | DRAGON_CAMPAIGN.md §6.8 asks for them |

## 13. The companions of The Bells of Evermere

*(owner: the campaign's authors — `tools/evermere/common.mjs` `COMPANIONS`, the joins in
`story/blossomwood.story`, `saltcombe.story`, `amberfield.story`, the rallies in `story/shared.story`
and `story/main.json`; the build contract is
[EVERMERE_CAMPAIGN.md](../contracts/EVERMERE_CAMPAIGN.md) §1, §2.4, §2.6. Nothing of the party
changed for them: they use §3's classes and §12's greatshield — only Old Gullet steers them in its fight
through §5.4's boss hints.)*

The fourth demo grows the party **one companion a chapter**, not a party from the first frame; the
level's foes are tuned for the party each region offers (nothing scales with the party), the King for all four.

| Companion | Class (`party join … as`) | Joins | The villager's look (`spec`) |
| --- | --- | --- | --- |
| **Corin Ashby**, poacher and guide | `ranger` (his bow) | the Blossomwood, in `bw-snare` (Linnet steps into his snare): `corin-joined` | preset `hunter`, a moss hood with a pale fur rim (`hat: 'hood'`, `hoodTrim`), a short cape, a quiver |
| **Captain Morwenna "Wenna" Gale**, harbour master | `greatshield` (the harbour office's door: §12's kit and look) | Saltcombe, in `sc-wenna`: `wenna-joined` | preset `guard`, stout, white hair in a bun, a navy cap, `weapon: 'greatshield'` with `gear.crest: 'anchor'` |
| **Tin**, the door knight — a silent Hushguard | `warden` (a spear: the belfry halberd) | Amberfield, in `af-toll` after the third bell: `tin-joined`; **leaves** in the Bell Court's `bc-crown` (`party leave tin`, at the crown's breaking: the empty armour, villager `tin_empty`, behaviour `still`, stands where it fell) | preset `guard`, `hat: 'greathelm'` (the Hushguard's helm, the eyes `#7fe0ff` through its slit), iron tabard and pauldrons; it never speaks (`bark tin ♪`) |

Each joins with the default rule (*Balanced*); the story changes no rule. The joins are plain
`party join <who> as <class>` lines in those scenes; three campaign events (`rally-corin`,
`rally-wenna`, `rally-tin`: `on: arrive`, `if: <who>-joined and not party:<who>` — Tin's also
`not crown-broken`) join a companion whose flag is set but who is not in the party, so a debug
start preset (`&story=`) or a level reached another way finds its party. A member's villager is
hidden on every level while it is in the party (§4.1). Because the campaign's story files join Wenna `as
greatshield` (`sc-wenna`, `rally-wenna`) and `classMayFight` reads every story file's scripts, the
greatshield's look (§12.5, `EarthSpellFx.js`) is loaded on every combat level of the campaign, the
Blossomwood's before she joins too; the cleric's and the ice mage's never are. Tests: the campaign's
suites (`sandbox/evermere.{blossomwood,saltcombe,amberfield,finale}.json`: the joins, Tin's
departure) and the King's balance probes with the party of four (`sandbox/king.probe.json`).

At Old Gullet (Saltcombe) Corin and Wenna follow the boss's hints (§5.4; `ALLY_HINTS` in
`src/game/combat/packs/evermere/gullet.js`): no spot of theirs in a hole that hurts, a roll out of its
warm (`gulletWarm`) and crack telegraphs, and a wait at the gold-glinting hole so they are at the head
when it comes up. Before them Wenna spent its punish windows stepping aside — into a hole, pushed out,
again — and dealt as little as 27 of its 2000 HP in a flawless fight; with them the companions deal
24–35 % of the head's damage (11–29 % before, on the bay fixture), are hurt a third as much and no longer
fall in the careless runs, and its HP went from 2000 to 2200 to keep the fight at ≈ 80 s (EVM-06;
`sandbox/gullet.probe*.json`, `gullet.trace.json`, `gullet.arena.json`).
