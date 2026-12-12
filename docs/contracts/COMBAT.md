# Luminati Combat — Design & Contracts

> **Status.** **Binding contract** for the ARPG combat system, its engine additions, the combat
> catalog types and the demo level *Cinderwatch Pass*. Like the other contracts it may only be
> changed additively ([contracts/README.md](README.md)); where an implementation finds this text
> impossible to follow as written, the deviation is recorded (§27) and this file amended — nobody
> silently diverges.
>
> **Audience.** Anyone changing the combat system, its engine additions, its art, audio or UI, or
> Cinderwatch Pass (the work packages of §22 divide it by file ownership).
>
> **Revision 2** (after the design review): the review findings and how each was resolved —
> including the ones rejected, with the reason — are listed in §26.
>
> **Revision 3** (integration, 2026-09-28): every deviation of the seven packages that was kept,
> and the integrator's own changes after playing the level end to end, are recorded in **§27**.
> Where a row of §27 and the text above disagree, §27 describes the code.
>
> **Revision 4** (review fix passes and final verification, 2026-09-28): three fix passes after the
> code review (game, art-level, editor) and the final regression pass are recorded in
> **§27.9–§27.12**. The values those passes changed are also amended in place in the sections
> above, each marked *(rev. 4, §27.x Nn)*, so the text describes the shipped code; the §27 row
> keeps the old value and the reason.
>
> **Revision 5** (the known-issues pass, 2026-09-28): the fixes of the open combat rows of
> KNOWN_ISSUES — enemy paths and zones, numeric tags, test hooks, `Sprite3D.bodyOpacity`, the chunk
> split, the sliced marker bake, the boss-death bursts and magma crust, the labels' HUD keep-out,
> the primed death screen, art, the crag ridge and moved buildings, the editor's enemy batch, the
> audio QA, the fixed-step play-through bot, balance numbers and the shop — are recorded in
> **§27.13–§27.20** and amended in place above, marked *(rev. 5, §27.x Nn)*.
>
> **Revision 6** (the type-check pass, 2026-09-30): the §9 and §20 interfaces now have a
> type-checked copy, [`src/game/combat/types.d.ts`](../../src/game/combat/types.d.ts) (and the
> enemy data types in [`defs.js`](../../src/game/combat/defs.js)), written from the code;
> where it differs from the text below is recorded in **§27.21** and marked *(rev. 6, §27.21 Jn)*.
>
> **Revision 9** (the party, 2026-10-08, [PARTY.md](../specs/PARTY.md)): companions — party
> members who fight beside the player — are part of the combat: `addAlly` / `removeAlly` /
> `healAllies`, a per-enemy target (`ctx.player` is the target's view), their hits and the enemies'
> hits on them, separation, the boss arena, hooks and state. Recorded in **§28**; with no
> companion every rule above is unchanged (the fixed-step bot's digest stays `1d81f069`).
>
> **Revision 12** (a party of four, 2026-10-11):
> Cinderwatch Pass gains two companions who join at the Waystone Camp — Sister Ilse (a mystic, the
> healer) and Rook (a ranger) — beside Sela (a warden) at the Crossroads Waystone, and its enemy
> groups and Cinderheart's HP are balanced for the player with that full party. Nothing scales
> with the party's size; alone the pass is hard by design. No rule of the combat code changes
> (only the golem's `hp`, data). Recorded in **§27.24** and amended in place in §7.1, §8.3, §9.4,
> §15, §21, §23 and §28, marked *(rev. 12, …)*. The fixed-step bot now recruits the party: its
> digest is `cf165213` (`combat.play.human.json`: `8c4ef71b`).
>
> **Revision 13** (companions after a fight, 2026-10-14, KNOWN_ISSUES PARTY-17,
> [PARTY.md §11 PC27](../specs/PARTY.md#11-deviations)): a companion fights while a fight is on —
> the new `fightOn()` —, not in `engaged`'s 3 s linger after the last foe, so it can be talked to
> as soon as a fight ends. `engaged` and every rule above are unchanged; recorded in §28 A12. The
> party bot's digests are now `30e63b5f` (`combat.play.human.json`: `8295fcc7`); alone
> (`start({ party: false })`) it gives `cc3395ac` before and after.
>
> **Revision 14** (keyboard and mouse only; mash-proof answers, 2026-10-14): the game reads no gamepad, so no
> input change has to be designed and tested for a pad layout as well. The pad
> bindings and their legend, the skill slots' pad keycaps, the one-time pad hint, the actions
> `skillMod` and `photoPad`, `Input`'s pad half and `CameraRig.stickZoom` are gone — a removal,
> like the engine's rename, not an addition. The sections below are amended
> in place, marked *(rev. 14, §27.25 Rn)*, and describe the keyboard and the mouse only. A
> dialog's answers (the shop's menu, a companion's offer, every talk with answers) are picked with
> the new `choose` action (F / Enter) once they are ready (a quiet moment, then 0.2 s of the armed
> look); Space never answers. Recorded in **§27.25**.
> The fixed-step bot answers with F once the answers are armed and holds the companions back with
> *Heal: Never* in its planned fall: `combat.play.json` = `combat.play.fast.json` `978c16d7`,
> `combat.play.human.json` `fe4f3190`, alone `d8d773df`.
>
> **Revision 15** (the cinematic look, 2026-10-15): with
> `game.html?look=cinematic` the combat look's baseline vignette is 0.85, so the hurt and low-HP
> pulses now go at least 0.3 / 0.15 above the baseline (§11.4); the diorama's values are unchanged.
> Recorded in **§27.26**.
>
> **Revision 16** (Vanquish the Evil Dragon, 2026-10-15,
> [DRAGON_CAMPAIGN.md §6.4](DRAGON_CAMPAIGN.md#64-combat-core-core)): the combat core of the set
> pieces — the **ambient step** while a story scene holds the player on a set-piece level, bosses
> by their def (several boss groups, an intro on appearing), swarms, `environment.respawn: false`,
> status effects (chill, freeze, stun), big hits' feel, a companion's taunt, the party's ward, the
> sky dragons' `strike`, packages' frames as effects and projectile looks. Recorded in **§29**;
> every level without set-piece content plays as before (the fixed-step bot's digest stays
> `978c16d7`). The content built on it is recorded there too: Vorthrax, the second boss kind
> (§29.1), the sky dragon (§29.2), the player's `swordmaster` kit (§29.3), the brutes (§29.4) and
> the swarm (§29.5) — seven new enemy kinds in all — and the FX atlas grown to 1024 × 1024 (§10.4).
> The sections above are amended in place, marked *(rev. 16, …)*, where the feature made them
> stale.
>
> **Revision 17** (The Bells of Evermere, 2026-10-22,
> [EVERMERE_CAMPAIGN.md §6.4, §7.5](EVERMERE_CAMPAIGN.md#64-combat-core)): the combat core of the
> fourth campaign — a pack's level systems, a boss arena's look by its def, adds as a list,
> resonance marks, the submerged state, a hazard pulse with safe zones, two marker styles, a
> boss's victory by its def and **released** bosses. Recorded in **§30**; what only that campaign
> uses lives in its pack's chunk, and every other level plays as before (the bot `978c16d7`).
> The integration and the review fix round added E13–E16 (a waiting arena engages only near its
> boss — on every campaign —, a defeat a cutscene carries on, a player kit's own frames, a pack's
> own marker style) and the campaign's content: the pack's foes and bosses (§30.17, §30.18), the
> Hush Bell's toll (§30.19) and the third player kit, the bellwarden (§30.20).
>
> **Revision 18** (world labels, 2026-10-28, KNOWN_ISSUES UI-35): the party hitting a guarded boss
> fused the words Guard / Perfect! with the numbers beside them. `WorldLabels.number` now places a
> word clear of every live label and merges the same word at one anchor, and each label's motion
> counts from its spawn. Recorded in **§27.27**; visuals only, no combat rule changes.
>
> **Relation to the other contracts.** [`ARCHITECTURE.md`](../../ARCHITECTURE.md) (engine
> conventions, §4 module contracts) and [`LEVEL_EDITOR.md`](LEVEL_EDITOR.md) (level format,
> catalog, editor) stay binding; this document only adds to them. Known traps referenced below by
> id (SPR-01, LVL-02, REN-11 …) are in [KNOWN_ISSUES.md](../ai/KNOWN_ISSUES.md); recipes and
> fingerprints (§16) are in [TASK_PLAYBOOKS.md](../ai/TASK_PLAYBOOKS.md).

**Conventions used in this document**

| Unit | Meaning |
| --- | --- |
| `f` | one frame at 60 Hz = 1/60 s. "f5–7" means frames 5, 6 and 7 of an action (the first frame of an action is f0). Implementations store seconds (`f / 60`) and compare with `EPS = 1e-6`. |
| `u` | world units (1 tile = 1 u, 16 texels per u, one height level = 0.5 u). |
| `mv` | motion value — the damage multiplier of a hit. |
| `kb` | knockback distance in u (before the victim's mass). |
| angles | degrees unless the name says `rad`. Directions in XZ are unit vectors `(dirX, dirZ)`; yaw 0 camera looks −Z, so "north" = −Z = up-screen, "south" = +Z. |
| colours | linear HDR multipliers `(r, g, b)`; a max channel above ~1.4 blooms (bloom threshold 1.05, Game `_tunePost`). |

---

## 1. Summary and decisions

Real-time action combat (Secret of Mana / Ys lineage, in the 2.5D pixel-art look) that exists **only on
levels that enable it**. The player gets a 3-hit sword combo, a dodge roll with invulnerability,
three MP skills with cooldowns, stamina, a healing draught, soft targeting and lock-on. Six
hostile kinds (slime, goblin, archer, shaman, bat, boar) plus a training dummy and a three-phase
boss use telegraphed attacks (wind-up flash, terrain-draped ground markers), attack tokens and
leashes. Hits have hit-stop, knockback, stagger, crits, damage numbers, sparks and shake. Enemies
drop coins, hearts, mana motes and draughts; the player gains XP and levels; death returns the
player to the last attuned Waystone. The new demo level **Cinderwatch Pass** (`cinderwatch-pass`,
96 × 120) showcases all of it. Every shipped level — Starfall Vale included — stays peaceful and
byte-identical; Starfall's coverage check skips the combat-only types, which Cinderwatch covers.
*(rev. 16, §29: the campaign Vanquish the Evil Dragon adds seven hostile kinds — the brutes
`drakeborn`, `ashhound`, `wyrmcaller` and the swarm `kobold`, `whelp`, `emberimp` — and a second
three-phase boss, Vorthrax (`dragon`), plus a second player kit, the `swordmaster`.)*

| # | Decision | Chosen | Rejected (why) |
| --- | --- | --- | --- |
| D1 | Per-level enabling | `levelHasCombat(level)`: `environment.combat === true`, or the key is not `false` and the level has an `enemy` object. Peaceful levels create **nothing** combat-related (`game.combat === null`). | Always-on combat (changes every level's programs, sheets, bindings). |
| D2 | Layering | Generic rendering / input / audio / UI pieces in `src/engine/` (opt-in, additive), game rules in `src/game/combat/`. | Everything in `src/game` (no sandbox-testable parts, ARCHITECTURE §6). |
| D3 | Clock | Variable `dt`, **sub-stepped** into `n = ceil(dt·60 − EPS)` equal steps `h = dt/n` (≤ 1/60 s). All windows are specified in frames and stored in seconds. Bit-exact when driven by `engine.step(1/60)`. | A fixed 60 Hz accumulator (visible judder on 120/144 Hz displays because `Player.position === sprite.position` cannot be render-interpolated). |
| D4 | Hit-stop / slow motion | **Combat-local**: a global combat freeze timer plus per-side time scales. `engine.time.timeScale` is never touched. | `timeScale` (freezes shake decay, `uTime`, particles, clock, typewriter — measured). |
| D5 | Enemy collision | Enemies have **no TileMap colliders**; they move with `tileMap.move` against the static world and combat separates actors itself. | Dynamic colliders (block the dodge roll, every query tests them, count changes re-sign the water shore). |
| D6 | Combat poses | Frames driven by the combat state machine with `sprite.setFrame(col, row)` (frame = hitbox frame). Locomotion keeps `play('idle')` / `play('walk')` / `play('run')`. | fps-driven `play()` (hitbox/frame desync, approximate hit-stop). |
| D7 | Hit flash & selective glow | One opt-in Sprite3D program variant `luminati-sprite3d-lit-fx-v1` with per-sprite `uFlash` and `uGlow` uniforms, used only on combat levels. | Per-enemy materials / emissive writes (rewritten by `LightingSystem` every frame). |
| D8 | VFX | One instanced atlas-quad batch (`FxQuads`) + one instanced, terrain-draped ground-marker batch (`GroundMarkers`) + 6 new override-free burst presets that add **one** burst pool (§11.3). **No new point lights** (the combat makes none; the game's 4 combat VFX lights, 2026-10-21, exist on every level — §28 A13). | A Sprite3D per effect (1–4 draws each); runtime lights (count frozen after the first frame); flat markers (float / sink on steps). |
| D9 | World-anchored UI | DOM pools under `#luminati-ui` (0 draw calls, crisp, not DOF-blurred). Not depth-occluded — accepted. | WebGL bars (draw calls, blurred, tone-mapped). |
| D10 | Space | Stay **confirm only** (talk / read / rest / open). Dodge has its own keys. *(rev. 14, §27.25 R1: no pad A any more; and Space never picks a dialog's answer — F / Enter do.)* | Context-sensitive Space dodge (rolls when trying to talk; fights `DialogBox` over the key). |
| D11 | Stamina | Dodge costs 25 SP (needs ≥ 12). Attacks cost a little SP but are never refused: at 0 SP the player is *winded* (slower recovery). Sprinting stays free. | Attacks refused at 0 SP (least fun failure). |
| D12 | Catalog | Three new types, all flagged `combat: true`, category `Combat`: `enemy` (actor spawn group), `chest` (prop), `waystone` (prop, checkpoint). No gate type — the boss object carries relative `arena` and `gate` fields. | A gate / trigger type (one more type to cover everywhere for one use). |
| D13 | Starfall coupling | Starfall's `coverage()` line "every OBJECT_TYPES type" checks only the types **without** `combat: true`; `starfall-vale.json` stays **byte-identical** and Starfall stays peaceful. Cinderwatch's `coverage()` requires every `combat: true` type, every `ENEMY_KINDS` kind and every `CHEST_UPGRADES` value (§15.6). | A camp appended to Starfall (revision 1): auto-enable would turn the festival village into a combat level for 5 enemies — sword sheet, combat HUD, pad X/Y no longer zoom, RS no longer photographs (pad parts moot since rev. 14) — and Bramble Hollow (a stargazing picnic corner ~35–45 u from the spawn) does not fit hostile goblins. A later opt-in is sketched in §16.2. |
| D14 | Demo level | `cinderwatch-pass`, 96 × 120 (> 64 → big-level batching path), generated by `tools/make-cinderwatch-pass.mjs` with its own `validate()` / `coverage()`, 12 static light descriptors, clock stopped at golden hour, reachable from `?level=` and a new title-screen destination row. | Hand-built level (no validation, no byte-stable reproduction). |

---

## 2. Must not change

Every package is responsible for keeping these true for the files it owns; the lead verifies them
at integration (§23).

1. **Shipped files.** `public/levels/emberfall.json`, `sample-hamlet.json`,
   `brightwater-crossing.json` and `starfall-vale.json` stay byte-identical.
   `node tools/make-sample-hamlet.mjs --check` passes; `node tools/make-starfall-vale.mjs
   --out=<scratch>.json` writes a file identical to the committed one (`cmp`). Opening any shipped
   level in the editor and saving it unchanged still leaves `git diff` empty.
2. **Format defaults.** `DEFAULT_ENVIRONMENT`, `DEFAULT_WATER`, `TILE_TYPES`, the default legend
   and the `defaults` of every existing `OBJECT_TYPES` entry are unchanged. `environment.combat`
   is optional and never written by default.
3. **Peaceful-level fingerprints** (TASK_PLAYBOOKS §16, autostart, photo mode, frozen clock):
   Emberfall 229–231 scene draw calls / 12 lights / **57 programs**, Willowmere (sample-hamlet)
   ≈ 165 / 6 / **54**, Brightwater ≈ 210 / 10 / **57**, Starfall Vale (spawn) ≈ 176 / 12 /
   **59**; screenshots pixel-identical. On these
   levels no combat module, sheet, material, pool, burst, DOM node, binding or legend row is
   created, and the player sheet is the 6-column `character:traveler` sheet.
4. **Existing bindings keep their meaning everywhere**: WASD / arrows move, Shift run,
   Space / Enter / F confirm (talk / knock / read), Esc / Backspace cancel, Q / E camera,
   Z / X / = / − and the wheel zoom, T time, R weather, P photo, H help, M music, N / Tab map,
   `` ` `` / F1 debug. *(rev. 14, §27.25 R1: the pad bindings once listed here are gone with the
   gamepad; F / Enter also `choose` a dialog's answer, which Space never does.)* The only binding
   changes are on **combat levels only** and are listed in §5.2.
   On peaceful levels J, K, L, U, I, O, C, digits and mouse clicks do nothing and are not
   `preventDefault`ed.
5. **Engine APIs.** No existing export, option, method, event or program key is renamed or given
   a new meaning. New options default to the old behaviour. `luminati-sprite3d-lit-v1`,
   `-unlit-v1`, `-depth-v1` shader sources are untouched.
6. **Determinism.** No `Math.random()` in any new code (including visual jitter). The existing
   song's scheduled note list and the Particles burst RNG sequence on peaceful levels are
   unchanged. `randomizeSpec` pick lists, `EYE_COLORS`, `RANDOM_CLOTH`, `RANDOM_HAIR` and the RNG
   call order in `resolveSpec` / `buildRamps` are untouched (seeded villagers stay identical).
   Every existing sprite sheet (all `CHARACTER_PRESETS`, randomised villagers, every
   `createCreatureSheet` kind, prop sprites) stays **pixel-identical** — checked by canvas hashes
   against a baseline recorded before the first edit (§10, `sandbox/sprite_art.hashes.json`).
   `SFX_NAMES` is unchanged (combat sounds are listed in a separate `COMBAT_SFX_NAMES`, §12.1).
7. **`window.__game` / `state()`** stay backward compatible: new members only; `state()` gains a
   `combat` key **only on combat levels** (absent otherwise).
8. **Invariants from `CLAUDE.md`**: ≤ 12 lamp lights + the 4 combat VFX lights, fixed from the
   first frame, no runtime lights (an effect takes a VFX light, never a lamp); shader warm-up against `postfx.sceneTarget`; tone mapping only in PostFX's OutputPass;
   Weather keeps rewriting grade temperature / saturation (combat applies offsets after it).

---

## 3. Enabling combat per level

```js
// src/engine/level/ObjectCatalog.js (node-safe)
export function isCombatType(type)      // → !!OBJECT_TYPES[type]?.combat
export function levelHasCombat(level)   // → env.combat === true
                                        //   || (env.combat !== false && level.objects.some(o => o.type === 'enemy'))
```

- `environment.combat`: optional boolean. Absent = **auto** (on iff the level has an `enemy`
  object). `false` forces peaceful (enemies, chests and waystones then behave as props / nothing:
  enemies are not spawned, chests and waystones show their examine text under the prompt label
  **Examine**). `true` forces combat on a level without enemies (chests, waystones and the player
  kit still work).
- `Game` evaluates it once in the constructor: `this.combatEnabled = levelHasCombat(level)`.
- Chests and waystones on a peaceful level are ordinary props with examine text (§9.8, §14.3).
- **What the combat inputs do on a peaceful level:** nothing. The combat bindings are never
  registered, so J, K, L, U, I, O, C, 1–4 and mouse buttons are unbound (not `preventDefault`ed).
- Older builds that do not know the new types drop them with a `normalizeLevel` warning — accepted
  and documented.

---

## 4. Architecture

### 4.1 Files

| Layer | File (new unless marked *edit*) | Role | Package |
| --- | --- | --- | --- |
| level | `src/engine/level/ObjectCatalog.js` *edit* | enums, `ENEMY_INFO`, 3 types, `enemyStartPoints`, `isCombatType`, `levelHasCombat` (§14) | foundation |
| engine | `src/engine/index.js` *edit* | exports of the new engine modules | foundation |
| pixel | `src/engine/pixel/CharacterSprites.js` *edit* | opt-in combat poses, `ears`, `_painterKit` export (§10.2) | sprites |
| pixel | `src/engine/pixel/MonsterSprites.js` | `createEnemySheet(kind)` (§10.3) | sprites |
| pixel | `src/engine/pixel/FxSprites.js` | `createFxAtlas()` (§10.4) | sprites |
| sprite | `src/engine/sprite/Sprite3D.js` *edit* | option `combatFx`, `setFlash`, `setGlow` (§10.1) | sprites |
| fx | `src/engine/fx/FxQuads.js` | instanced atlas quads (§11.1) | fx-audio-input |
| fx | `src/engine/fx/GroundMarkers.js` | instanced telegraph decals (§11.2) | fx-audio-input |
| fx | `src/engine/fx/Particles.js` *edit* | new presets (§11.3) | fx-audio-input |
| audio | `src/engine/audio/AudioSystem.js` *edit* | combat SFX, music tracks, stingers (§12) | fx-audio-input |
| core | `src/engine/core/Input.js` *edit* | `addBindings`, mouse-button edges, `lastDevice` (§5.3) | fx-audio-input |
| core | `src/engine/core/CameraRig.js` *edit* | `stickZoom` (§5.3) *(rev. 14, §27.25 R3: removed)* | fx-audio-input |
| ui | `src/engine/ui/{CombatHUD,BossBar,WorldLabels,Announcer,DeathScreen}.js` | combat UI components (§13) | ui |
| ui | `src/engine/ui/{UI,HUD,Minimap,TitleScreen}.js`, `ui.css` *edit* | `enableCombat`, key labels, enemy dots, destinations (§13) | ui |
| world | `src/engine/world/props/CombatProps.js`, `Props.js` *edit* | chest and waystone props (§14.3) | level |
| level | `src/engine/level/ObjectBuilder.js`, `LevelMap.js` *edit* | build cases, map marks | level |
| game | `src/game/World.js` *edit* | chest / waystone interactables (§9.8) | level |
| game | `src/game/combat/CombatSystem.js` … (§9.1, full list in §22) | orchestration, player kit, hits, loot, feel, music, hooks | combat-core |
| game | `src/game/combat/{Enemy,defs}.js`, `src/game/combat/ai/*.js` | enemy actor, stats, 8 brains (§7–§9) | enemies |
| game | `src/game/{Game,Player,dialogue,levels}.js`, `src/main.js` *edit* | integration (§4.2–§4.5) | combat-core |
| game | `src/game/AudioDirector.js` *edit* | `combatIntensity` bird duck | fx-audio-input |
| tools | `tools/lib/levelgen.mjs`, `tools/make-cinderwatch-pass.mjs`, `tools/make-starfall-vale.mjs` *edit* (coverage line only) | generators (§15, §16) | level |
| sandbox | `sandbox/combat_fixture.js` | small flat test level (built in-page, played through `__luminati.playLocal`) so combat-core can verify before Cinderwatch lands (§21) | combat-core |
| game | `src/game/combat/Nav.js` *(rev. 5, §27.13 R1)* | the enemies' walk grid and bounded path search | known-issues pass |
| ui | `src/engine/ui/combat.css` *(rev. 5, §27.14 X8)* | the combat UI's rules, split out of `ui.css` (loaded only with the combat chunk) | known-issues pass |
| editor | `src/editor/viewport3d/SpriteBatch.js` *(rev. 5, §27.16 D7)* | the instanced batch of the editor's enemy previews | known-issues pass |
| sandbox | `sandbox/combat_audio.{html,js,actions.json}`, `sandbox/combat.play.{fast,human,realtime}.json` *(rev. 5, §27.17 M3, §27.18 T3)* | the combat audio QA page; the play-through bot's variants | known-issues pass |
| editor | `src/editor/…` *edit* | enemy preview, 2D glyphs, inspector stats, settings (§17) | editor |
| game | `src/game/combat/defs/{brutes,swarm,dragon}.js`, `src/game/combat/ai/{drakeborn,ashhound,wyrmcaller,kobold,whelp,emberimp,dragon}.js` *(rev. 16, §29.1, §29.4, §29.5)* | the seven kinds of Vanquish the Evil Dragon: stats spread into `ENEMY_DEFS`, brains in `BRAINS` (15 in all) | brutes, swarm, dragon |
| game | `src/game/combat/SkyDragon.js` *(rev. 16, §29.2)* | the sky dragon and the draped `DragonShadow` | dragon |
| game | `src/game/combat/PlayerCombat.js`, `rules.js` *edit* *(rev. 16, §29.3)* | the `swordmaster` kit (`PLAYER_KIT_RULES`, `SWORD_SKILLS`, `HeroFx`) | player |
| pixel | `src/engine/pixel/monsters/*.js`, `src/engine/pixel/fx/*Fx.js` *(rev. 16, §10.3, §10.4)* | the new kinds' sheets; the packages' FX atlas frames | brutes, swarm, dragon, player, party |
| fx | `src/engine/fx/presets/*.js` *(rev. 16, §11.3)* | the packages' particle presets (in the combat's pools) | the packages |
| game | `src/game/combat/packs/{index,api,editorApi}.js`, `packs/evermere/core.js` *(rev. 17, §30 E1–E16)* | the lazy enemy packs' registry and APIs; the core's part of the Evermere pack (the ice gate, the marker styles, the pulse rings, the marks' look, the release's words) | core |
| game | `src/game/combat/packs/evermere/*.js` *(rev. 17, §30.17–§30.19)* | The Bells of Evermere's kinds (defs, brains, the arms, the ice holes, the Hush Bell's toll) — one lazy chunk; their sheets `src/engine/pixel/monsters/{hushguard,frostwolf,rimecrow,cantor,rimehart,mawkin,gullet,tentacle,hushedking}.js`, frames `src/engine/pixel/fx/ev*Fx.js`, presets `src/engine/fx/presets/ev*.js` | foes, guardians, gullet, king |
| game | `src/game/combat/kits/bellwarden.js`, `BellwardenFx.js`, `src/engine/fx/SpectralBells.js`, `PlayerCombat.js` / `rules.js` *edit* *(rev. 17, §30.20)* | the `bellwarden` kit (lazy) and its look | hero |

### 4.2 Frame order (Game.update, `src/game/Game.js`)

Existing order is kept; new lines are marked. Line numbers refer to the file before the change.

```js
// 1. shortcuts (828-847) — unchanged, plus: togglePhotoMode refused while combat?.engaged (§6.12)
const active = playing && !talking && !this.mapOpen && !this.photoMode;          // NEW
player.frozen = !playing || talking || this.mapOpen
  || (!!this.combat && (this.photoMode || this.combat.locksPlayer));              // CHANGED (850, additive:
                                                                                   // identical on peaceful levels)
this.combat?.update(dt, active);        // NEW: input → player action, enemies, projectiles, hits (sub-stepped)
player.update(dt, input);               // (851) locomotion only while player.action === null
this.combat?.afterPlayer(dt, active);   // NEW: separation, arena clamp, pickups, waystone attune,
                                        //      lock-on focus, engaged state, HUD values, minimap list
// 2. interaction prompt / confirm (855-865) — unchanged; _findInteractable skips `it.disabled`
// 3. NPCs, critters (868-887) — unchanged
// 4. camera: rig.update (893) → spriteManager.update (894) → blobs.update (895)
//    (shake requests and the lock-on focus vector were issued above)
this.weather.update(dt);                // (902)
this.combat?.applyLook(dt);             // NEW: grade / DOF offsets from a stored baseline (§11.4)
// warm frames (903-908): when _warmFrames reaches 0 → this.combat?.endWarmup() before _resolveWarm()
// 5. world, godRays, waterfall fx, particles.update (913), resolution, HUD, maps, audioDirector — unchanged
```

`engine.events 'lateUpdate'` → `ui.update(dt, {camera, input})` — `UI.update` additionally calls
`this.combat?.labels.update(dt, camera)` after `prompt.update` (§13). Combat writes no DOM from its
own update except through the component APIs.

On the title screen `playing` is false, so combat is inactive: enemies stand in idle animation,
nothing attacks.

### 4.3 Combat clock, hit-stop and time scales

- `CombatSystem.update(dt, active)`: if `!active` nothing advances (timers, AI, projectiles,
  markers, cooldowns, regen all freeze; UI keeps animating). Otherwise
  `n = max(1, ceil(dt·60 − EPS))`, `h = dt / n`, and `n` sub-steps run (≤ 3 per frame because
  `Engine` clamps `dt` to 1/20 s).
- **Hit-stop** is one combat-wide timer `stop` (seconds). While `stop > 0` a sub-step advances
  `stop` by `h` and nothing else (player action, enemies, projectiles, markers, pickups, cooldowns
  all hold). A new hit-stop sets `stop = max(stop, new)`. During hit-stop the victim's
  `mesh.position.x` jitters ±1/16 u on alternate frames (Sprite3D never writes `mesh.position`).
  Camera shake, particles, water, the clock and the UI keep running (by design).
- **Time scales** (combat-local, multiply `h`): `playerScale` and `enemyScale` (enemies,
  projectiles, enemy markers). Defaults 1.

  | Effect | playerScale | enemyScale | Duration (combat real time) |
  | --- | --- | --- | --- |
  | Perfect dodge | 1 | 0.35 | 0.6 s |
  | Player death | 0.3 | 0.3 | 1.0 s |
  | Boss death | 0.4 | 0.4 | 1.5 s |

- Player **locomotion** is not sub-stepped: `Player.update` moves with the frame `dt` exactly as
  today while `player.action === null`.
- Durations of effect timers (slow motion, flash decay, look pulses) are counted in real combat
  seconds (sum of `h` before scaling); gameplay windows are counted in scaled time.
- **Sprite animation clock.** `SpriteManager.update(dt)` advances `play()` animations with the
  engine `dt`, so combat writes `sprite.speed` of every enemy, boss and add sprite once per frame
  in `afterPlayer` (after the enemies' updates, before `spriteManager.update`):
  `speed = !playing ? 1 : (!active || stop > 0 ? 0 : enemyScale)`. Enemies therefore freeze their
  walk cycles during hit-stop, map / dialog / photo / death-screen pauses and slow down in slow
  motion, while the title screen keeps idling. (`play()` resets `speed` to 1 when it starts a new
  animation; the per-frame write comes after it.) The player sprite is unaffected: its actions
  use `setFrame`, and locomotion runs on the frame `dt` as today.

### 4.4 Gating and input guards

- `active = playing && !talking && !mapOpen && !photoMode` (`talking` = `busy || dialog.isOpen`).
  The world map therefore **pauses** combat (allowed while engaged). Photo mode is **refused**
  while `engaged` (toast "Not while foes are near") and pauses combat otherwise.
- **Photo mode freezes the player on combat levels** (the freeze line in §4.2). Otherwise the
  player could open photo mode, walk through frozen packs and the boss-intro trigger, and close it
  behind them. On peaceful levels the player keeps walking in photo mode exactly as today.
- **Resume guard (symmetric, no dead time):** when `active` turns from false to true, combat
  (a) drops every combat action edge that arrives in the resume frame, and (b) ignores an action
  whose binding was **held** at the resume frame until that binding is released (a key pressed as
  the map closes must not also act; a held J does not auto-attack). Both sides resume at once —
  no enemy advantage.
- **Respawn guard:** after a respawn, combat ignores player action edges for **0.25 s** (the key
  that dismissed the death screen must not attack); the player has 2.0 s of i-frames anyway.
- Virtual `press()` edges from the test hooks obey both guards like real input; `reset()` clears
  them (§20.1).
- `locksPlayer` is true while the player is dead / respawning and during the boss intro (1.8 s).

### 4.5 Construction and disposal (`Game.init`)

```js
// constructor
this.combatEnabled = levelHasCombat(level);
this.combat = null;
// init — Player (≈295)
this.player = new Player({ tileMap, rig, particles, audio, spawn, combat: this.combatEnabled });
// init — after `new Critters(...)` (316-319), BEFORE the sprite loop (329-337)
if (this.combatEnabled) {
  onProgress?.('Sharpening blades');
  this.combat = new CombatSystem({ game: this });
  await this.combat.load();            // sheets, enemies (added to scene + spriteManager), FxQuads,
                                       // GroundMarkers, pools, ui.enableCombat(), bindings
}
// sprite loop (329-337): same body, two changes
this.blobs = (this.world.batching || this.combat) ? new BlobBatch() : null;
//   iterate also this.combat?.actorSprites; the makeShadowOnly condition becomes (world.batching || combat)
// after ui.hud.setControls(CONTROLS) (347)
this.combat?.setupUI();               // setControls(COMBAT_CONTROLS + legendExtra), vitals, skill slots
// _setupMaps() (359 → 422-441), which creates this._map, gains at its end:
if (this.combat) this.combat.attachMaps(this._map);
//   sets map.enemies = combat.minimapEnemies; removes the `chest` interactable markers (a chest's
//   marker is pushed into map.markers when discovered, §13.3); pushes { x, z, kind: 'boss' } at the
//   arena centre of each undefeated golem group (spliced out on defeat). Peaceful: untouched.
// warm-up, next to the burst priming (387-395), BEFORE `await this._compileScene()` (397)
this.combat?.warmup(far);             // far = new THREE.Vector3(0, -1000, 0)
// dispose (1106): this.combat?.dispose() BEFORE player, world, spriteManager and particles disposal
```

`Game.init` imports `CombatSystem.js` **dynamically** (`await import('./combat/CombatSystem.js')`,
its own chunk), so a peaceful level never fetches the combat rules; `combat/bindings.js` stays a
static import *(rev. 4, §27.9 G14)*. `CombatSystem` imports the engine's combat modules (FX
batches, sheet painters, combat UI) from their own files, never through the barrel, and
`load()` registers the combat UI with `UI.useCombatUI(…)` before `ui.enableCombat()`; it also
builds the walk grid (`Nav`, then `nav.warm()`) and the zones *(rev. 5, §27.13 R1 / R5 / R10,
§27.14 X8)*.

Everything combat needs is created in `load()`; **nothing is created or disposed mid-game**
(pools, hidden objects, parked handles). Sprites are hidden with `opacity = 0`, never disposed
while the game runs (BlobBatch shares the blob texture refcount).

---

## 5. Controls

### 5.1 Combat actions (combat levels only)

| Action name | Keyboard | Mouse (on the canvas) |
| --- | --- | --- |
| `attack` (combo) | J | LMB (`Mouse0`) |
| `dodge` | K | RMB (`Mouse2`) |
| `skill1` / `skill2` / `skill3` | U / I / O and 1 / 2 / 3 | — |
| `draught` | C and 4 | — |
| `lock` (tap: lock / next, hold 0.35 s: release) | L | MMB (`Mouse1`) |
| confirm (talk / read / rest / open) | Space / Enter / F (unchanged) | — |
| choose (a dialog's answer: the shop's menu, a companion's offer) | F / Enter, once the answers arm *(rev. 14, §27.25 R4)* | a click on the answer |
| run | Shift (unchanged) | — |
| photo | P (unchanged) | — |
| zoom | Z / X (unchanged) | wheel |

*(rev. 14, §27.25 R2: the Gamepad column — X attack, B dodge, LT + X / Y / B skills, Y draught, RS
lock, LS-click photo, right-stick zoom — went with the gamepad.)*

- Action priority when several edges arrive in one sub-step: `dodge` > `skill*` > `attack` >
  `draught`. `lock` is independent.
- Input buffer: a pressed action is remembered for **10 f** and fires as soon as the current
  action's cancel window for it opens (§6.4).

### 5.2 Rebinding on combat levels (and only there)

Keyboard bindings are only **added** (J K L U I O C 1–4 were unbound); nothing is moved.
*(rev. 14, §27.25 R2: the pad's rebinding table that stood here — X / Y attack and draught, the
right-stick zoom, RS lock, LS photo, B dodge — went with the gamepad; nothing is rebound now.)*
Combat registers them at runtime with `input.addBindings(COMBAT_BINDINGS)`:

```js
// src/game/combat/bindings.js
export const COMBAT_BINDINGS = {
  attack: ['KeyJ', 'Mouse0'], dodge: ['KeyK', 'Mouse2'],
  skill1: ['KeyU', 'Digit1'], skill2: ['KeyI', 'Digit2'], skill3: ['KeyO', 'Digit3'],
  draught: ['KeyC', 'Digit4'], lock: ['KeyL', 'Mouse1'],
};
export const COMBAT_CONTROLS = [            // HUD legend (ui.hud.setControls), 13 rows
  { keys: 'WASD', label: 'Move', id: 'move' },
  { keys: 'Shift', label: 'Run', id: 'run' },
  { keys: 'J/Mouse0', label: 'Attack (combo)', id: 'attack' },
  { keys: 'K/Mouse2', label: 'Dodge roll', id: 'dodge' },
  { keys: 'U/I/O', label: 'Skills (or 1-3)', id: 'skills' },
  { keys: 'C', label: 'Healing Draught', id: 'draught' },
  { keys: 'L/Mouse1', label: 'Lock on / next', id: 'lock' },
  { keys: 'Space', label: 'Talk / Rest / Open', id: 'interact' },
  { keys: 'F/Enter', label: 'Choose an answer', id: 'choose' },
  { keys: 'Q/E', label: 'Rotate camera', id: 'rotate' },
  { keys: 'Z/X', label: 'Zoom (or wheel)', id: 'zoom' },
  { keys: 'N/Tab', label: 'World map', id: 'map' },
  { keys: 'T/R/P/M', label: 'Time / Weather / Photo / Music', id: 'toggles' },
];
```

`HUD` `KEY_LABELS` gains `Mouse0 → 'LMB'`, `Mouse1 → 'MMB'`, `Mouse2 → 'RMB'`.

**The legend (combat levels only).** `setupUI` shows `COMBAT_CONTROLS` (each label translated by
id, `t('combat.controls.<id>')`) followed by the game's own lines (`legendExtra`: *B — Journal*
with a story, *G — Party* once someone has joined); `refreshLegend()` builds it again when the game
changes `legendExtra`. Nothing switches it per frame, whatever device was used last. Peaceful
levels keep the single legend of `Game`'s `CONTROLS`. *(rev. 11, §27.23 P2: rows with an `id` and
translated labels. rev. 14, §27.25 R2: the device-aware switch to a pad legend, the skill slots'
pad keycaps and the one-time pad hint toast are gone; the `choose` row was added — 13 rows.)*

### 5.3 Engine input / camera additions (`fx-audio-input` package)

```js
// src/engine/core/Input.js — all additive, defaults reproduce today's behaviour
input.addBindings(keyboard = {})
//   For every action key: bindings[action] = [...codes] (replaces that action's array; other
//   actions untouched; new action names such as `attack` and `lock` are allowed). Invalidates the
//   `_isBound` / preventDefault cache so the new keys are preventDefault'ed (unless Ctrl/Alt/Meta).
input.enableMouseButtons(target)
//   target: the renderer canvas. pointerdown whose e.target === target adds 'Mouse' + e.button
//   to _down and _pressed; pointerup anywhere (and blur / visibility reset) removes it from
//   _down and adds it to _released. contextmenu on target is preventDefault'ed.
//   Clicks on UI panels (dialog, choices, title, lil-gui, death screen) never reach the codes
//   because their target is not the canvas. Not called on peaceful levels.
input.lastDevice  // 'keyboard' | 'mouse' — updated on every pressed edge (default 'keyboard')
```

*(rev. 14, §27.25 R3: the pad argument of `addBindings`, `'gamepad'` in `lastDevice` and
`CameraRig.stickZoom` — the right-stick zoom — are gone.)*

Mouse aim: when an attack, skill or dodge was triggered by a `Mouse*` code, the aim point is the
intersection of the camera ray through `input.pointer` with the plane `y = player.y + 0.8`
(computed by combat with the engine camera).

---

## 6. Player rules

All numbers live in `src/game/combat/rules.js` (combat-core). Constants named here are exported
under these names.

### 6.1 Stats and progression

| Stat | Formula (level `L`, cap 10) | Lv 1 | Lv 5 |
| --- | --- | --- | --- |
| HP max | `100 + 12(L−1) + upgrades` | 100 | 148 |
| MP max | `40 + 5(L−1) + upgrades` | 40 | 60 |
| SP max | 100 | 100 | 100 |
| ATK | `12 + 3(L−1) + upgrades` | 12 | 24 |
| DEF | `4 + (L−1) + upgrades` *(rev. 5, §27.19 W2)* | 4 | 8 |

XP to the next level: `xpToNext(L) = round(30 · L^1.6)`.

| L → L+1 | 1→2 | 2→3 | 3→4 | 4→5 | 5→6 | 6→7 | 7→8 | 8→9 | 9→10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| XP needed | 30 | 91 | 174 | 276 | 394 | 527 | 675 | 836 | 1009 |
| cumulative | 30 | 121 | 295 | 571 | 965 | 1492 | 2167 | 3003 | 4012 |

Upgrades (chests, boss): `maxHp` +20, `maxMp` +10, `attack` +3, Cinderheart Core +20 max HP.
*(rev. 5, §27.19 W2 / W3: `upgrades` also holds `def`; the shop's one-time wares add ATK +2, max HP
+15 and DEF +3.)*
Skills unlock at Lv 1 (Whirl Slash), Lv 2 (Ember Bolt), Lv 4 (Radiant Nova).
*(rev. 16, §29.3: the swordmaster's three skills unlock at Lv 10; its campaign starts there.)*

### 6.2 Resources

| Resource | Regeneration | Gains | Costs |
| --- | --- | --- | --- |
| SP | 45/s after 0.5 s without spending; after reaching 0 the delay is 1.2 s | perfect dodge +15 | A1 5, A2 5, A3 8, roll 25 (needs SP ≥ 12), backstep 15 (needs ≥ 12) |
| MP | 0.8/s | +2 per melee hit landed (max +4 per swing, dummies count), mana mote +8, perfect dodge +5 | skills (§6.6) |
| HP | none | heart +12 % max, draught 40 % max, level-up / rest full | — |

*(rev. 16, §29.3: the MP regeneration is the kit's — `PLAYER_KIT_RULES[kit].mpRegen`: the
traveler 0.8/s (`MP_REGEN`), the swordmaster 1.5/s.)*

**Winded:** when SP hits 0 the player is winded until SP ≥ 30: attack recovery frames (after the
active frames) last ×1.35 and the SP bar flashes. Attacks are never refused for SP.

### 6.3 Damage

```
roll   = 0.92 + 0.16 · rng()                       // combat RNG, draw #1
mit    = 40 / (40 + 2 · DEF_target)
crit   = rng() < critChance                        // draw #2 (player hits only; always drawn)
critChance = 0.08 + 0.12·rear + 0.30·exposed + 0.10·finisher
             rear:     1 if dot(hitDir, target.facing) > 0.3 (hit from behind), else 0
             exposed:  1 if the target is staggered, stunned or Broken (boss), else 0
             finisher: 1 for A3
damage = max(1, round(ATK · mv · roll · mit · (crit ? 1.75 : 1) · vuln))
vuln   = 1.5 while stunned (boar, boss after a wall charge); 1.3 while Broken (boss); else 1
```

- The boss "exposed core" kneel (§8.3) forces `crit = true` (draw #2 still consumed).
- Enemy → player uses the same formula without crit (`crit` not drawn): `damage = max(1,
  round(ATK_e · mv · roll · 40/(40 + 2·DEF_p)))`. `god(true)` makes it 0.
- **Flat damage** (`HitSpec.flat`, the magma pool): `damage = flat` — no RNG draw, no DEF, no
  crit, no knockback, no hitstun, no hit-stop, grants no i-frames; respects existing i-frames and
  `god`; shows a red `hurt` number and the player-hurt flash only.
- **RNG discipline:** one combat RNG (`new RNG(seed)`, `seed` default `hashString(level.name)`,
  reseeded by the `seed(n)` hook) is used only for damage, in resolution order (§9.1); AI uses
  per-enemy RNGs; loot uses per-death RNGs (§7.8).

### 6.4 Melee combo

Chain A1 → A2 → A3 → A1. A buffered `attack` fires at the "next attack from" frame; if no attack
arrives by the action's last frame the combo resets to A1.

| Step | Total | Poses (column names, §10.2) | Active | Next attack from | Dodge from | Lunge | Hit | SP | Poise dmg | Extras |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A1 slash | 22 f | wind f0–4, slash f5–9, follow f10–21 | f5–7 | f14 | f8 | 0.4 u over f3–7 | sector r 1.6, ±60°, mv 1.0, kb 0.5 | 5 | 10 | FX `slash`, SFX `swing` at f5 |
| A2 backhand | 24 f | follow f0–4, backhand f5–9, wind f10–23 | f5–7 | f15 | f8 | 0.4 u | sector r 1.6, ±60°, mv 1.1, kb 0.6 | 5 | 12 | FX `slash` mirrored |
| A3 thrust | 39 f | wind f0–9, thrust f10–16, follow f17–38 | f10–14 | f32 (→ A1) | f15 | 0.8 u over f8–12 | lane len 2.2 × width 1.0 **or** sector r 2.0 ±35° (union), mv 1.8, kb 2.0 | 8 | 30 | finisher: crit +0.10, shake 0.08/0.15, FX `thrust` + `slashBig`, SFX `swingHeavy` |

- **Magnet:** at f0 (re-evaluated at f1 and f2) the soft target (§6.9) is chosen; if it is within
  3.0 u the facing snaps toward it (max 60° change) and the lunge becomes
  `clamp(dist − (target.radius + 0.6), 0, lunge + 0.5)`.
- Facing can be corrected by move input during f0–2.
- One hit per enemy per swing (per-swing tag registry). **Height rule for melee** (both sides):
  the attacker's ground and the target's ground differ by ≤ 0.6 u (`HitSpec.dy`, one height step
  plus slack; fliers are tested at the ground point below them). A target on a ledge two levels
  up (1.0 u) cannot be hit across the cliff — use the stairs or Ember Bolt.
- Lunge and every other player displacement go through `player.moveBy(dx, dz)` (`tm.move`,
  radius 0.3, max step 0.55).

### 6.5 Dodge roll, backstep, perfect dodge

| Move | Total | Poses | I-frames | Motion | Cancels |
| --- | --- | --- | --- | --- | --- |
| Roll (move input held) | 22 f | tuck f0–2, roll f3–12, tuck f13–17, wind f18–21 | f1–13 | 3.2 u along the input direction, ease-out over f0–15 | attack from f16 → A1 with +0.3 u lunge ("roll slash"); dodge from f18 |
| Backstep (no input) | 16 f | tuck f0–15 | f1–8 | 1.8 u opposite the facing | attack from f10; dodge from f12 |

- Mouse-triggered dodge without move input rolls toward the cursor aim point.
- During a roll the player–enemy separation is skipped (roll through enemies); terrain and props
  still block.
- **Perfect dodge:** an enemy hitbox or enemy projectile overlaps the player during f1–8 of a roll
  or backstep → once per 3.0 s: enemy time scale 0.35 for 0.6 s, SP +15, MP +5, label
  `Perfect!`, SFX `perfect`, look pulse (§11.4). The hit is ignored (i-frames).
- Dust: `footstep` burst (count 6) at f0.

### 6.6 Skills

| Skill | Slot / keys | Unlock | MP | Cooldown | Total | Timeline | Hit | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Whirl Slash | skill1 — U / 1 | Lv 1 | 10 | 4.0 s | 32 f | pose `spin` f0–31; hits f6–8 and f14–16 (two tags) | circle r 2.2 around the player, mv 1.2 each, kb 1.4 radial, poise 15 each | super armour f0–24 (damage taken, no hitstun); dodge from f24; FX `spin`, SFX `whirl` |
| Ember Bolt | skill2 — I / 2 | Lv 2 | 8 | 1.5 s | 20 f | pose `cast` f0–19; projectile at f8 released at player ground + 0.9, aimed (with `vy`, §7.6) at the target's body middle, else level | projectile `emberBolt`: 14 u/s, range 12, radius 0.35, mv 2.0, kb 0.8, poise 20; splash r 1.0 at mv 0.6 (not on the primary target) | auto-aim cone ±45° up to 12 u; dodge from f12, attack from f14; SFX `bolt` / `boltHit` |
| Radiant Nova | skill3 — O / 3 | Lv 4 | 18 | 12.0 s | 40 f | pose `cast` f0–19, `spin` f20–27, `follow` f28–39; player gold marker ring grows r 0 → 3.2 over f0–20 | at f20: circle r 3.2, mv 2.6, kb 2.2 radial, poise 60, knockdown (non-boss) | i-frames f4–20; dodge from f30; `magicBurst` 24, shake 0.2/0.3, SFX `nova` |

A skill press is refused (slot shakes, SFX `cancel`) when locked, on cooldown or MP too low.

*(rev. 16, §29.3: these are the `traveler` kit's slots, `SKILLS` in `rules.js`. A campaign's
`player.kit: 'swordmaster'` puts Tempest Edge, Dragonfang Wave and Skyfall Judgement
(`SWORD_SKILLS`) on the same actions and keys.)*

### 6.7 Healing Draught

`draught` (C / 4): 30 f, pose `aim` (raising the flask), no movement; heals 40 % max HP
at f18 (green number, `healGlow` 12, SFX `drink`). The draught is consumed at f18 — a hit before
f18 interrupts it without consuming. 1.0 s cooldown after it ends. Carry max 5, start with 3.
Refused at full HP (toast "Already at full health").

### 6.8 Getting hit

| Reaction | Trigger | Duration | Movement | Afterwards |
| --- | --- | --- | --- | --- |
| Hitstun | any damaging hit without knockdown | 18 f, pose `hurt` | slide `kb` u over 10 f, ease-out | 48 f i-frames (mesh blinks at 15 Hz via `mesh.visible`; the shadow stays) |
| Knockdown | `hit.knockdown` or `kb ≥ 2.5` | 36 f `down` + 18 f get-up (`tuck`) | slide `kb` u over 14 f | i-frames for the whole state + 30 f; a `dodge` from f24 rolls out ("tech roll") |
| Super armour | Whirl Slash f0–24 | — | none | damage and flash only |

Player hurt: hit-stop 6 f, shake 0.15/0.25 (knockdown 0.25/0.35), flash red, vignette pulse, SFX
`hurt`, red damage number.

### 6.9 Targeting and lock-on (`Targeting.js`)

- **Aim direction** at action start, first match wins: (1) the lock target; (2) the mouse aim
  point if the action was mouse-triggered and the point is > 0.8 u away; (3) the move input if
  |move| > 0.2; (4) the facing.
- **Soft target:** alive, targetable (not returning, not dormant) enemies within 5 u (Ember Bolt:
  12 u) and within ±75° (bolt ±45°) of the aim direction; score `dist + 2.5·(1 − dot)`; lowest wins.
- **Lock-on** (`lock`): candidates are targetable enemies within 14 u **inside the view frustum**
  (NDC |x| ≤ 1 and |y| ≤ 1 at the body middle); a tap when unlocked locks the candidate
  minimising `dist + 6·|ndcX|` (when no candidate is on screen: the nearest within 14 u); a tap
  when locked moves to the next on-screen candidate in increasing screen-x order (wrapping to
  "none" after the last); holding ≥ 0.35 s releases. On the target's death the lock moves to the
  nearest on-screen target within 8 u, else releases; beyond 16 u it releases.
- While locked: the player faces the target (`player.faceOverride`), strafes with the walk
  animation, attacks aim at it; its HP bar is forced visible; a DOM reticle and a `lock`-style
  ground ring (GroundMarkers) mark it.
- **Camera:** on lock, `rig.setTarget(lockFocus)` with `lockFocus` (a Vector3 owned by combat)
  updated in `afterPlayer`: `player.position + 0.3·clampLen(target − player, 4)`, damped with
  λ = 6/s. On release `rig.setTarget(player.sprite)`. Yaw is never rotated automatically. The
  per-frame jump is < 1 u (well below `autoSnapDistance` 8). Teleport, death and map-open
  release the lock.
- **Boss framing** (overrides the lock focus while the boss fight is active, from the intro roar
  to defeat / reset): `bossFocus = player + 0.45·clampLen(boss − player, 6)`, damped λ = 4/s,
  through the same `rig.setTarget(vector)`; `rig.minDistance` is raised to `max(saved, 30)` and
  `rig.distanceTarget` to at least 30 for the fight, both restored afterwards. Player and boss
  then stay framed for every move including Rock Toss at range.

### 6.10 Level-up

Full HP / MP / SP, 60 f invulnerable, Announcer `Level N` with the gains line
(e.g. `Max HP +12 · ATK +3 · Radiant Nova learned`), FX `pillar` for 60 f, `sparkle` 24,
SFX `levelup`. Excess XP carries over; several levels in one kill announce the final level only.
*(rev. 5, §27.13 R9, §27.14 X5: the pillar is gold (1.05, 0.82, 0.32), the sparkles are 14
`levelSparkle` at y + 1.9, and a level-up granted by the boss's kill plays with the results card.)*

### 6.11 Death and respawn (the `restUntilMorning` pattern, `Game.js:686-699`)

1. HP 0 → action `dead` (pose `down`), death slow motion (§4.3), look saturation → −1 over 1 s,
   SFX `playerDown`, enemies release tokens and switch to `return`, music fades out (1.5 s).
2. 1.2 s later (real time, counted by combat): `game.busy = true`;
   `ui.combat.death.show({ title: 'You Have Fallen', subtitle: '', prompt: 'Press any key to rise at the <checkpoint name>' })`
   (armDelay 1.0 s) → await. *(revision 11: `t('combat.death.title')` and
   `t('combat.death.prompt', { place: placeName(checkpoint) })`, translated, §27.23.)*
3. `await ui.fader.fadeOut(0.8)`, `death.hide()`, `combat.resetEncounter()`:
   - alive non-boss enemies return to home at full HP (**killed enemies stay dead**);
   - an undefeated boss resets (full HP, phase 1, dormant kneel, adds hidden, arena open);
   - projectiles, markers, pickups, burst-free FX are cleared; lock released; tokens reset;
   - player: gold −10 % (floor), HP / MP / SP full, draughts ≥ 2, cooldowns 0, action null.
4. `game.teleport(checkpoint.x, checkpoint.z)` (snaps rig, light pool, DOF), 2.0 s i-frames,
   respawn guard 0.25 s (§4.4), `await ui.fader.fadeIn(1.0)`, `busy = false`, toast
   `You rise at <name>`.

The initial checkpoint is the level spawn (`{ id: 'spawn', name: 'the camp' }` — generic name
`'the start'` when the level has no waystone near the spawn).

### 6.12 Waystones, chests, shop, engagement

- **Engaged** = an aggroed non-dummy enemy within 16 u of the player, or the boss fight is active;
  it ends 3.0 s after the last such condition. Effects: battle music (§12.2), combat look (§11.4),
  vitals un-dim, photo mode refused, waystone rest refused.
- **Waystone:** walking within 2.0 u **attunes** it (checkpoint = the stand point 1.2 u south of the
  stone; toast `<name> attuned`, SFX `waystone`, crystal brightens via `prop.setAttuned(true)`;
  the previous one dims). Confirm → prompt label **Rest**: refused while engaged (toast
  "The stone is silent while foes are near"); otherwise `busy`, fadeOut 0.6, full HP / MP / SP,
  draughts ≥ 3, **all** non-boss enemy groups respawn at home (killed ones too), fadeIn 0.8,
  toast `Rested at <name>`.
- **Chest:** confirm → prompt **Open**: `prop.open()` (0.4 s lid animation), SFX `chestOpen`,
  contents pop out as pickups (gold as coins, `potions` as draught pickups, `upgrade` as one
  `upgrade` pickup). The chest's interactable becomes `disabled`. Opened state is session-only
  (not reset by death or rest; reset by reload).
- **Shop:** an NPC with `action: 'shop'` and `item: 'Healing Draught'` on a combat level sells it
  for **25 gold**: the prompt reads `Would you like the Healing Draught? (25 gold)`; "Yes" calls
  `game.combat.buy('Healing Draught')` → `{ ok, reason }` (toast `Obtained: Healing Draught` or
  `Not enough gold` / `You cannot carry more`). Other items and peaceful levels keep today's
  inventory behaviour. *(rev. 5, §27.19 W3: the gold sink — the NPC script `shopkeeper` (Bram, Odo)
  offers a menu of `SHOP_WARES` in `rules.js`: the Healing Draught (25) and the one-time Whetstone
  ATK +2 (120), Ironbark Tonic max HP +15 (90) and Warding Charm DEF +3 (150); *Nothing more* first
  (*rev. 14, §27.25 R4:* a ware is bought with F / Enter once the menu's answers arm — Space never
  picks one),
  refused while engaged, bought wares kept through death and rest. `buy(item)` also returns
  `reason: 'sold'`; `priceOf` covers the wares; new `shopOffers()`, event `purchase`,
  `state().combat.shop`.)*
- **Waystone / chest prompt labels:** `World` creates both interactables with the label
  **Examine** (§9.8); combat overwrites `it.label` at load — `Rest` for waystones, `Open` for
  chests (an opened chest's item is `disabled`).
- **Drillmaster** (`script: 'drillmaster'`, `dialogue.js`): first visit explains the controls,
  naming the keyboard and mouse keys *(rev. 14: no pad variant)*, and asks for a full 3-hit combo on a dummy
  and one dodge; `combat.tutorial = { combo, dodge }` tracks them. When both are done the next
  visit rewards 2 draughts once (toast). After the boss is defeated (`combat.bossDefeated`) the
  script plays 2 post-victory pages instead. On a peaceful level the script falls back to the
  NPC's `dialogue` pages.
- **Victory results card:** 1.5 s after the victory stinger, `ui.combat.announcer.announce(
  '<level name> — Cleared', '<m:ss> · <kills> foes · <deaths> falls · <perfectDodges> perfect dodges · Lv <L>',
  { duration: 7, kind: 'results' })` — time is the combat clock since load (real combat seconds
  while `active`).

---

## 7. Enemies

### 7.1 Roster (base stats at enemy level 1; `src/game/combat/defs.js` → `ENEMY_DEFS`)

| kind | Display name | Role | HP | ATK | DEF | Poise | Mass | Speed | Aggro | Leash | Hurt r | Move r | XP | Gold | Token | Sheet |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `slime` | Moss Slime | swarm chaser | 26 | 8 | 0 | 0 | 0.8 | 2.2 (hops) | 6 | 8 | 0.40 | 0.30 | 6 | 1–3 | melee 1 | monster 20×16 |
| `goblin` | Bramble Goblin | melee flanker | 48 | 11 | 2 | 15 | 1.0 | 3.0 / strafe 2.5 | 8 | 12 | 0.35 | 0.30 | 12 | 3–8 | melee 1 | humanoid 32×32 |
| `archer` | Thorn Archer | ranged kiter | 34 | 10 | 1 | 10 | 1.0 | 3.0 | 11 | 14 | 0.35 | 0.30 | 12 | 3–8 | ranged 1 | humanoid 32×32 |
| `shaman` | Hex Shaman | caster / support | 40 | 14 | 2 | 10 | 1.0 | 2.6 | 10 | 14 | 0.35 | 0.30 | 18 | 5–12 | ranged 1 | humanoid 32×32 |
| `bat` | Cinder Bat | flier swarm | 18 | 7 | 0 | 0 | 0.6 | 4.5 (flying) | 9 | 12 | 0.35 | 0.30 (flier separation only) | 8 | 1–4 | melee 1 | monster 20×20, hover 1.3 |
| `boar` | Ironhide Boar | heavy charger | 120 | 20 | 6 | 60 | 3.0 | 2.4 / charge 10 | 9 | 12 | 0.60 | 0.45 | 30 | 10–20 | melee 2 | monster 32×24 |
| `dummy` | Straw Dummy | tutorial target | 9999 | 0 | 0 | ∞ | ∞ | 0 | — | — | 0.40 | 0.35 | 0 | 0 | none | monster 16×24 |
| `golem` | Cinderheart | boss (§8) | 1800 | 24 | 8 | 250 / phase | ∞ | 1.6 → 2.0 → 2.4 | arena | arena | 1.20 | 0.60 | 400 | 150 | own | monster 64×64 |

*(rev. 5, §27.19 W1: `bat` HP 24, ATK 8; `golem` ATK 22.)*
*(rev. 12, §27.24 Q2: `golem` HP 5200 — Cinderwatch Pass, the golem's one level, is balanced for a
party of four; phases at 70 % / 35 % = 3640 / 1820 HP.)*
*(rev. 16, §29: `ENEMY_DEFS` also holds the seven kinds of Vanquish the Evil Dragon, spread in from
one module per package — `defs/brutes.js` (§29.4), `defs/swarm.js` (§29.5), `defs/dragon.js`
(§29.1); their rosters are in those sections.)*

- **Radii:** the *hurt* radius is used by every hit test (hitboxes, projectiles); the *move*
  radius by `moveGround`, separation and the stuck test. The player's hurt and move radius is 0.3.
- **Body bands** (`def.body = [y0, y1]`, u above the group origin at the feet; used by the
  projectile height test and as the aim point `(y0 + y1) / 2`): slime [0, 0.9] · goblin, archer,
  shaman [0, 1.7] · bat [hover − 0.45, hover + 0.45] (live hover) · boar [0, 1.3] · dummy
  [0, 1.5] · golem [0, 3.6] · player [0, 1.8] (`PLAYER_BODY` in `rules.js`).

The dummy refills to full HP 120 f after the last hit, never aggroes, never attacks, is excluded
from `engaged` and battle music, gives no XP or loot, and wobbles (`hurt` / `hurt2` poses) when hit.

### 7.2 Level scaling and elites

- The object's `level` L (1–10) scales **non-boss** enemies: HP ×(1 + 0.2(L−1)),
  ATK ×(1 + 0.12(L−1)), XP ×(1 + 0.25(L−1)), gold ×(1 + 0.2(L−1)); DEF, poise, speeds unscaled.
  The boss's `level` is display-only.
- `elite: true`: HP ×1.8, ATK ×1.25, poise ×1.5, XP ×2.5, gold ×3, a guaranteed heart; its HP bar
  is always visible (gold frame, name plate from the group's `name` or `Elite <display name>`);
  a slow gold rim pulse (`uFlash` (1.6, 1.3, 0.5), alpha 0.08 ↔ 0.16 at 1 Hz) when not flashing.
  *(rev. 4, §27.10 P2: the shimmer is a Sprite3D **highlight** (1.6, 1.3, 0.5), strength
  0.12 ↔ 0.24 at 1 Hz, not a `uFlash` mix.)*
- Round scaled integers with `Math.round`; `scaledDef(kind, level, elite)` in `defs.js` is the
  single implementation.

### 7.3 Telegraph grammar (binding for every enemy attack)

- Every enemy attack — including a follow-up in a string — has a wind-up of **≥ 18 f** with the
  wind-up flash: `uFlash` (1.6, 0.7, 0.3), alpha oscillating 0.35 ↔ 0.6 at 8 Hz (restarted from
  0.35 for each wind-up, so a follow-up re-pulses), plus SFX `windup` (heavy attacks) or the
  kind's own cue. *(rev. 4, §27.10 P2: the pulse is a Sprite3D **highlight** (1.6, 0.7, 0.3),
  strength 0.45 ↔ 0.9 at 8 Hz, restarted per wind-up — it brightens and tints the sprite's own
  shading, so the wind-up pose keeps its detail; the golem's cracks also flare, §27.9 G17.)*
- Every attack covering an area of radius ≥ 1.5 u, and every ranged attack, also shows a
  **ground marker** (`style: 'enemy'`) during its **telegraph period**, whose fill `progress`
  goes 0 → 1 over that period and reaches 1 at the moment the attack resolves (rim white for
  5 f):
  - melee / area attacks: the telegraph period is the wind-up; the hit lands at progress 1;
  - projectiles (arrows): the lane tracks, then **locks** for the last 12–15 f of the wind-up;
    the projectile is **released** at progress 1 and the lane fades over the flight time;
  - delayed circles (Hex Flame, Rock Toss, Ember Rain): the caster's wind-up comes first; the
    telegraph period is the circle's own fill, and the circle resolves at progress 1.
- Lanes (charges, arrows) track their target for the first part of the telegraph and **lock**
  (rim flashes white, stops following) for the last 12–15 f: the player's cue to move or roll.
- **On-screen rule (non-boss enemies):** a wind-up may start only while `ctx.onScreen` holds for
  the enemy's body middle (NDC |x| ≤ 0.92 and |y| ≤ 0.92 with the current camera). An aggroed
  enemy that wants to attack while off-screen moves toward the player with its approach movement
  (archers and shamans ignore their kite ring's outer bound meanwhile) until it is on screen.
  Aggroed off-screen enemies get a DOM edge arrow (§13.2). The boss is exempt (boss framing,
  §6.9).
- Colour language: red-orange = enemy damage; gold = player attacks / lock-on / loot; green =
  healing; blue = MP.

### 7.4 Shared state machine (`Enemy.js`)

```
dormant ─(within 32 u or woken)→ idle ─(sees player)→ notice ─→ engage ⇄ windup → active → recover
   ↑                                  │                                  ↘ (interrupt) hitstun / stagger / stun
   └──────────── (> 32 u, not aggro) ─┘   engage ─(leash broken)→ return ─(home)→ idle        any → dead
```

| State | Behaviour |
| --- | --- |
| `dormant` | No update (core skips it); sprite plays `idle`. Entered when not aggro and > 32 u from the player (checked every 0.25 s). |
| `idle` | Wanders (seeded) inside the home radius; bats flap-hover; the dummy stands. |
| `notice` | 21 f: faces the player, DOM `!` above it, SFX `enemyAlert`; wakes its group and any enemy within 6 u with LOS. |
| `engage` | Archetype movement (§7.7) while waiting for a token and a trigger. |
| `windup` / `active` / `recover` | Archetype attack; token held from windup start to recover end. |
| `hitstun` | Kinds with poise 0: every hit → 13 f, cancels windup / active, releases the token. |
| `stagger` | Poise ≤ 0: 36 f (boar 60 f), cancels the attack, releases the token, poise refills at its end. |
| `stun` | Boar / boss wall stun (§7.7, §8). |
| `return` | Leash broken: walks home at 1.5 × speed, **guarded** (hits show `Guard`, no damage), regenerates 20 % max HP/s; at home → `idle`, full HP. |
| `dead` | Pose `dead`, 30 f dither fade (`opacity` 1 → 0), then hidden; core drops loot and grants XP at the moment of death. |

- **Aggro trigger:** distance < `aggro` with LOS and |dy| < 1.5, or distance < 3 u, or damage
  taken, or a group-mate / nearby enemy noticed.
- **Poise:** each player hit subtracts its poise damage (unless armoured); at ≤ 0 → `stagger`.
  Poise regenerates to full 120 f after the last hit. Hits on poise > 0 still deal damage,
  flash and knock back (unless armoured) but do not interrupt.
- **Knockback:** `kb / mass`, capped at 3 u, applied over 11 f with ease-out through
  `ctx.moveGround` (walls stop it). Armoured states ignore knockback and poise damage.
- **Leash:** return when |position − home| > `leash + radius`, or the player has been farther than
  `leash + radius + 6` from home for 3 s. The boss never returns; boss adds never return.
- *(rev. 5, §27.13 R2 / R4 / R5)* **Paths and zones.** `engage` chases along a path on the walk
  grid when the straight way is not clear; no path within reach (`unreachable`) gives up at once
  (home, calm 6 s); `return` walks home along a path (the snap of G7 is a last resort). Each group
  has a **zone** (the first `region` containing its centre, grown to hold its home disc): the
  notice wakes other enemies within 6 u only in the same zone, sight aggro ignores a player outside
  the zone + 3 u, and the leash also breaks when the enemy leaves the zone + 3 u, or 1 s after the
  player did. Levels without regions have no zone rules.

### 7.5 Attack tokens, activation, engagement

- Budgets: **melee 3**, **ranged 2** (costs in §7.1). `ctx.requestToken(e)` succeeds if the budget
  allows; enemies without a token keep their engage movement (circle, orbit, kite) — nobody stands
  still waiting. A failed request retries after 18 f. The boss and the dummy do not use tokens.
  *(rev. 16, §29.5: a cost may be fractional — a kobold or a whelp takes 0.75 of a melee token,
  so four of them strike at once; the budget test is the sum of the costs held.)*
- Dormancy is recomputed every 0.25 s; aggroed enemies are never dormant and never throttled
  (the big-level far-actor throttle does not apply to enemies).

### 7.6 Movement, separation, line of sight, projectiles

- Ground enemies move with `ctx.moveGround(e, dx, dz)` = `tileMap.move(e.position, dx, dz,
  def.moveRadius, 0.55)`; returns the fraction of the requested distance achieved (0..1) and sets
  `e.blockedBy` to `null | 'terrain' | 'collider' | 'arena'` (what stopped the move). The group Y
  follows `getHeight` with the NPC damping (λ 18).
- **Arena exclusion:** for every enemy that is neither the boss nor one of its adds, `moveGround`
  and `moveFly` also refuse positions inside any boss arena rect grown by 0.5 u (`blockedBy =
  'arena'`), at all times — nothing follows the player into the arena. Free-run lanes (boar
  charge) end at that boundary like at a wall, but hitting it is a skid, never a stun.
- **Stuck:** moved < 25 % of the intended distance for 30 f → try the best of 5 probe directions
  (±45°, ±90°, back; `ctx.walkable`); still stuck after 90 f → `return`. *(rev. 5, §27.13 R1–R4:
  chase and return follow paths on the walk grid `ctx.nav` — stairs, ledges, around obstacles —
  replacing E2's footstep trail; ≤ 2 path searches per combat sub-step; melee kinds wind up only
  when `canMelee` holds.)*
- Fliers (`bat`) ignore terrain and colliders: `ctx.moveFly(e, dx, dz)` clamps to the rect
  `home ± (radius + 8)` and to the map; group Y = ground height (damped), `mesh.position.y` and
  `shadowProxy.position.y` = hover + bob (the blob stays on the ground as the depth cue). Bats are
  created with `castShadow: false`.
- **Separation** (core, in `afterPlayer`, skipped for dormant and dead enemies): pairs closer
  than the sum of their **move radii** are pushed apart by the overlap, split in inverse
  proportion to mass: `share_i = (1/m_i) / (1/m_i + 1/m_j)`, with `1/∞ = 0` (the dummy and the
  boss never move; the other side takes 100 %). The player counts with `PLAYER_SEP_MASS = 4`
  (goblin vs player: 80 / 20; boar: 57 / 43; slime: 83 / 17), is moved by `player.moveBy`, and is
  skipped while rolling or backstepping. Enemies move through `ctx.moveGround`. Fliers separate
  among themselves only. *(§27.1 I6: an `armored` enemy counts as infinite mass against the
  player. Rev. 4, §27.9 G3: the player–boss pair separates by the boss's **hurt** radius, 1.2 u,
  and the boss sprite dithers to opacity 0.45 while the player stands behind it on screen.)*
- **Height model** (one model for LOS, projectiles and validation rule 8): a straight shot runs
  from the shooter's release height `ground + 0.9` to the aim height (the target's body middle —
  the player's `ground + 0.9`); the path is blocked where `getHeight(x, z) > y − 0.1` at a sample
  (every 0.25 u) or where a sample lies inside a static collider (`queryColliders` on the path's
  bounds, point tests).
- **Line of sight** `ctx.los(ax, az, bx, bz)`: true when that straight path from
  `groundAt(a) + 0.9` to `groundAt(b) + 0.9` is not blocked. (A ledge archer 1 u above the
  courtyard sees down into it; an actor at the foot of a two-level cliff does not see over it.)
- **Projectiles** (core, pool 64): swept circles sub-stepped ≤ 0.25 u horizontally. Straight
  projectiles carry a vertical speed `vy` (`ProjectileSpec`, §9.5) computed by the spawner:
  `vy = clamp((aimY − y) · speed / max(0.5, horizontalDist), −0.6·speed, 0.6·speed)` and keep
  that slope past the aim point until `range`. Blocked by the height model at the moving `y`.
  A projectile hits a target when the horizontal distance < `radius + hurtRadius` **and** its
  vertical span `[y − radius, y + radius]` overlaps the target's body band `[base + y0, base + y1]`
  (§7.1; `base` = the target's ground, fliers use the band around their live hover). Arc
  projectiles (`boulder`) do not collide in flight; they land on their target point
  (`groundAt(tx, tz)`) after `time` and resolve a circle hit there (melee height rule).

### 7.7 Archetypes

Timings are in frames; all wind-ups follow §7.3. "Hit" gives shape, mv, kb.

**Slime (swarm chaser).**
- Moves in hops: every 42 f, airborne 27 f (arc 0.25 u on `mesh.position.y`, pose `move1`/`move2`),
  landing squash 6 f (pose `land`). Average chase speed 2.2 u/s. *(rev. 4, §27.9 G5: the
  airborne speed is fixed when a hop is aimed — hop length / 27 f — and a seek detour ends with
  its hop.)*
- Attack at d ≤ 2.2 with a token: windup 30 f (pose `windup`, squash), leap 2.4 u over 12 f
  (active: circle r 0.6 around itself each sub-step, mv 1.0, kb 0.8), recover 42 f (pose `land`),
  cooldown 84 f. No marker (radius < 1.5).
- Poise 0 → every hit interrupts. Death: `gooPoof` 12.

**Goblin (melee flanker).**
- Approaches to 3.0 u at 3.0 u/s, then circle-strafes at radius 2.5–3.5 u at 2.5 u/s; strafe
  direction flips on a seeded coin every 90–180 f.
- Attack at d ≤ 3.2 with a token: windup 27 f (pose `windup`), lunge 0.8 u over 6 f with a slash
  (active f0–5 of the lunge: sector r 1.3 ±60°, mv 1.0, kb 0.6); 30 % (seeded) a follow-up: its
  own **18 f wind-up** (pose `windup`, flash re-pulse, §7.3) then a second slash (pose `attack2`,
  same hit, token kept); recover 36 f; cooldown 60 f.
- When the player starts a melee attack within 2.0 u and the goblin is not attacking: 20 %
  (seeded) back-hop 1.2 u over 10 f (cooldown 90 f). *(A melee attack: a combo step or the roll
  slash — action `attack` — or Whirl Slash, `skill1`; §27.21 J10.)*

**Archer (ranged kiter).**
- Keeps 5–9 u: d < 4.5 → retreats along the best of 8 directions (distance gained, walkable
  probes) at 3.0 u/s; d > 10 → approaches; otherwise strafes 60–120 f.
- Shot (ranged token, LOS, on screen, 4.5 ≤ d ≤ 11): windup 48 f (pose `windup` = bow drawn)
  with a lane marker (width 0.5, length `min(d + 2, 14)`, draped over the terrain) tracking the
  predicted point `P = player + velocity · 0.25 s` for 33 f, then locked for 15 f; release at
  progress 1: `arrow` from the archer's ground + 0.9 toward `P` with
  `aimY = groundAt(P) + 0.9` (§7.6), 14 u/s, range 14, radius 0.2, mv 1.0, kb 0.4; recover 18 f
  (pose `attack`); cooldown 108–144 f (seeded). Every 3rd shot is a volley of 3 arrows at −12°,
  0°, +12° (three lanes, same `vy`).
- Shove when the player stays within 1.6 u for 60 f: windup 18 f, sector r 1.2 ±50°, mv 0.6,
  kb 1.5, then retreat.

**Shaman (caster / support).**
- Keeps 5–8 u (like the archer, speed 2.6).
- **Hex Flame** (ranged token, LOS, d ≤ 10): windup 24 f (pose `windup` = staff raised), then a
  circle marker r 1.6 at the player's position predicted 0.3 s ahead, filling over 66 f; eruption:
  circle r 1.6, mv 1.3, kb 1.0, `emberBurst` 10, SFX `hexBurst`; cooldown 150 f.
- **Mend:** every 480 f, if an ally within 6 u is below 60 % HP: 30 f cast (pose `attack`), then
  `ctx.heal(ally, round(0.3 · ally.hpMax))` (core applies HP, the green number and `healGlow` 8).
- **Blink:** player within 2.5 u for 60 f → pose `tuck` 12 f, `deathPoof` 8, reappears 4 u away
  (best walkable of 8 directions away from the player), cooldown 300 f.
- Staff gem glows (`uGlow` (0.5, 1.0, 0.6) × 2.0).

**Bat (flier swarm).**
- Orbits the player at radius 3–4 u, 1.4 rad/s ± seeded noise, seeded direction; hover 1.3 + 0.15
  sin(4t); eyes glow (`uGlow` (1.0, 0.3, 0.1) × 2.5).
- **Swoop** (token, on screen, every 90–180 f): windup 18 f (pose `windup`, SFX `batScreech`,
  circle marker r 0.6 at the dive point = the player's position at windup start), dive at 9 u/s
  straight through the dive point for `ceil((dist + 1.5) / 9 · 60)` f, where `dist` is the
  horizontal distance from the bat to the dive point at dive start (hover drops to 0.6; active:
  circle r 0.5 around the bat's ground point, mv 1.0, kb 0.4), climb back over 36 f.
- Poise 0; knockback ×1.5. Death: pose `dead`, falls to the ground over 12 f, fades.

**Boar (heavy charger).**
- Walks toward the player at 2.4 u/s, turn rate 90°/s.
- **Charge** (melee token cost 2, LOS, on screen, 4 ≤ d ≤ 10): paw windup 60 f (pose `windup`,
  `footstep` dust 4 every 12 f, SFX `boarSnort`); a lane marker width 1.4 whose length is the
  **free run** (≤ 12 u: sampled every 0.25 u with the boar's move radius, stops at the first
  unwalkable sample, a height step > 0.55, a static collider or the grown arena rect of §7.6)
  tracks the player for 45 f and locks for 15 f. Charge at 10 u/s along the locked lane up to its
  length (poses `charge0`/`charge1` every 4 f), **armoured** (no poise damage, no knockback);
  hit: circle r 0.8 ahead each sub-step, mv 1.4, kb 3.0, knockdown.
  - **Wall** (a sub-step's `moveGround` fraction < 0.4 with `blockedBy` `'terrain'` or
    `'collider'`): **stunned** 120 f (pose `stun`, FX `stun` stars, vuln 1.5, exposed crits),
    shake 0.3/0.4, SFX `stun`.
  - Otherwise (open ground, lane end, or `blockedBy === 'arena'`): skid 30 f, recover 72 f
    (open). An elite boar follows a non-wall charge with a second charge (windup 30 f).
- **Gore** at d ≤ 2.0: windup 27 f with a **sector marker** (r 1.6, ±45°, fills over the
  wind-up), lunge 0.9 u, sector r 1.6 ±45°, mv 1.0, kb 1.5; recover 45 f.

**Dummy.** See §7.1. Wobble: pose `hurt` 8 f then `hurt2` 8 f per hit.

### 7.8 Loot

Rolled at death with `new RNG((hashString(uid) ^ Math.imul(deathCount + 1, 0x9E3779B1) ^ seed) >>> 0)`,
draws in the order gold, heart, mana, draught.

| kind | Gold | Heart | Mana mote | Draught |
| --- | --- | --- | --- | --- |
| slime | 1–3 | 10 % | 8 % | 0 |
| goblin | 3–8 | 12 % | 6 % | 2 % |
| archer | 3–8 | 10 % | 10 % | 2 % |
| shaman | 5–12 | 8 % | 30 % | 3 % |
| bat | 1–4 | 6 % | 8 % | 0 |
| boar | 10–20 | 30 % | 10 % | 5 % |
| golem | 150 + `core` pickup | — | — | — |
| dummy, boss adds | — | — | — | — |

- Scaled gold (§7.2) is split into coin pickups of 25 / 5 / 1 (at most 6 pickups per death; the
  remainder goes into the last coin). Heart chance ×2 while the player is below 30 % HP.
- **Pickups** (core pool 64; kinds `coin1`, `coin5`, `coin25`, `heart`, `mana`, `draught`,
  `upgrade`, `core`): pop out on a ballistic arc (0.4 s, 0.6–1.4 u, seeded); after 0.3 s they are
  magnetised within 2.2 u (coins 3.0 u), accelerating to 8 u/s; collected within 0.5 u; lifetime
  40 s, blinking for the last 6 s. A full pool recycles the oldest coin. A draught pickup at the
  carry cap stays on the ground. Loot feed row per pickup; SFX `coin` / `pickup`. *(rev. 4,
  §27.9 G10: a heart at full HP and a mana mote at full MP stay on the ground too
  (`CombatSystem.wantsPickup`); a magnetised pickup that becomes useless rests where it is.)*
- **Reachable landing:** every landing point must be standable (`ctx.walkable` and not water).
  When the seeded point is not, step from the death point toward the player in 0.25 u increments
  and land on the first standable sample (fallback: the player's position). When the death point
  itself is not standable (a bat over a pond, anything over the plunge pool), the pickups are
  magnetised from the moment they spawn (no 0.3 s delay) with the magnet radius doubled.
- `deathCount` (per enemy, input of the loot seed) counts that enemy's deaths this session; it is
  reset by the `reset()` hook only (§20.1).

---

## 8. Boss: Cinderheart (`ai/golem.js`, arena from `BossArena.js`)

*(rev. 16, §29 V3: core no longer tests for the `golem` kind. Every boss kind
(`ENEMY_INFO[kind].boss`) gets an arena, a fight, the bar's phase gems
(`def.phases.length + 1`) and its adds pool (`def.adds`); "the golem" below reads "a boss" for
those rules. The second boss kind is Vorthrax, `dragon` (§29.1); this section stays Cinderheart's.)*

### 8.1 Arena and intro

- The golem group's relative `arena` rect and `gate` segment (§14.1) define the arena. Core
  creates one `BossArena` per golem group and passes it to the brain as `init.arena` (read by the
  brain as `e.arena`: `{ rect, gate, y, contains(x, z), active }`; `close()` / `open()` are
  core-only). The boss kneels dormant (pose `kneel`, `uGlow` (1.0, 0.45, 0.15) × 0.4) until the
  player is inside `e.arena.rect` with |y − `e.arena.y`| < 1.0.
- **Division of work (binding).** The brain owns the boss's own behaviour: state, poses, glow,
  markers, hitboxes, projectiles, adds (`ctx.spawnAdd`), its move shakes / SFX / FX, `guarded`,
  `armored`, `exposed`, `vuln`. It **signals** global moments with `ctx.emit(event, e, …)`:
  `'bossIntro'` (f0 of the intro), `'bossAwake'` (f60), `'bossPhase'` (at the start of each
  transition, with the new phase). Core applies every global consequence of those signals and
  of the boss's death: arena close / open, `locksPlayer`, sending other enemies home, banner,
  boss bar (show / set / gems / hide), music track and section, the caldera ember emitter,
  hit-stop, slow motion, look pulses, stinger, results card, loot, the `bossDefeated` event.
- **Intro, 108 f**, `locksPlayer`, boss invulnerable:
  f0 brain → `ctx.emit('bossIntro', e)`; core: `arena.close()` — ember wall (FxQuads `wallFlame`
  every 0.6 u along the gate, HDR (2.6, 1.2, 0.4)), `barrier` rect-outline marker around the
  arena, SFX `gateClose`; the player is clamped inside the arena rect (inset 0.35) until
  `open()`; **every other enemy** that is not one of this boss's adds and is aggroed or inside the
  arena rect switches to `return` (tokens released, its markers freed, its projectiles removed);
  any of them inside the rect is placed at its home at once *(rev. 4, §27.9 G2 / G4: the ember
  wall is HDR (1.5, 0.75, 0.25) with a per-flame variation, the barrier rim (1.3, 0.45, 0.15) ×
  pulse; while any arena is closed `PlayerView.sealed` is true and no outsider may aggro or take
  an attack token)*;
  f0–60 the boss rises (`kneel` → `idle`); f60 roar (pose `roar`, SFX `bossRoar`, shake
  0.25/0.6) and brain → `ctx.emit('bossAwake', e)`; core: `ui.banner.show('Cinderheart',
  'The Last Fire of the Pass', {duration: 3})`, boss bar shown (3 phase gems), music → `boss`,
  boss framing on (§6.9).
- Move selection when idle: seeded, weighted by distance and per-move cooldowns, never the same
  move 3 times in a row; 54–84 f between attacks (phase 3: 36–60 f). Wind-ups in phase 3 × 0.75,
  rounded up (every one stays ≥ 18 f). *(rev. 4, §27.9 G1: when no move is legal the boss walks
  in to 2.2 u, and after 90 f without a legal move the no-three-in-a-row rule is waived for the
  next pick — it never idles in place.)*

### 8.2 Moves

| Move | Phases | Condition | Wind-up / telegraph | Hit | Punish window |
| --- | --- | --- | --- | --- | --- |
| Hammer Slam | 1–3 | d ≤ 4.5 (approaches to ≤ 3.0) | 60 f, pose `slamWind`; circle r 2.6 centred 1.6 u ahead | active 6 f: circle r 2.6, mv 1.5, kb 2.5, knockdown; shake 0.45/0.5; `dust` FX | 60 f (pose `slam`) |
| Sweep | 1–3 | player > 70° off the facing within 3.2 u for 60 f cumulative, or 20 % when d ≤ 3 | 48 f, pose `sweepWind`; circle r 2.6 around the boss | active 6 f: circle r 2.6, mv 1.0, kb 3.0 | 36 f |
| Rock Toss | 1–3 | d > 7 | 36 f, pose `throw`; 3 landing circles r 1.4 (player predicted 0.5 s, ±2.5 u lateral) filling 72 f | 3 `boulder` arc projectiles, landing circle r 1.4, mv 1.1, kb 1.5 | 48 f |
| Magma pool | 2–3 | after every Hammer Slam | marker `magma` r 2.0 for 240 f | `HitSpec.flat` 6 every 30 f while inside (tag per tick; §6.3) | — |
| Ember Rain | 2–3 | any distance | 30 f, pose `roar`; 6 circles (phase 3: 10) r 1.2, the first on the player, the others seeded within 4 u of the player (inside the arena), staggered 15 f, each filling 66 f | each: circle r 1.2, mv 1.2, kb 1.0, `emberBurst` 10 | 90 f (channel, hittable) |
| Charge | 2–3 | d ≥ 5 | 54 f, pose `slamWind`; lane width 1.8 whose length is the boss's **free run** (the boar model of §7.7 with the boss's move radius: stops at static colliders — the four braziers — or the arena rect inset 1), tracking 42 f, locked 12 f | 12 u/s along the lane, circle r 1.4 ahead, mv 1.5, kb 3.0, knockdown | ends against a **brazier** (`blockedBy === 'collider'`) → **stunned** 120 f (pose `kneel`, vuln 1.5, exposed), shake 0.35/0.45; ends at the arena edge → skid 45 f (open, no vuln) |
| Shockwave Slam | 3 | replaces Hammer Slam | as Hammer Slam | slam, then 3 rings spawned 18 f apart, expanding at 6 u/s to r 10, ring width 0.6 (`ring` marker + a `ring` hit with `thin: true`: tested against the player's **centre**, so a ring overlaps a standing player for 6 f and a roll's 13 i-frames leave an 8 f window; rolling inward through the ring is the intended answer), mv 1.2, kb 1.5 each | 60 f |

### 8.3 Phases

| Phase | HP range | Speed | Glow `uGlow` (1.0, 0.45, 0.15) × a | Moves |
| --- | --- | --- | --- | --- |
| 1 Stone | 100 – 70 % | 1.6 | a = 0.6 | Slam, Sweep, Rock Toss |
| 2 Molten | 70 – 35 % | 2.0 | a = 2.0, tint (1.0, 0.9, 0.85) | + Magma pool, Ember Rain, Charge |
| 3 Heartfire | 35 – 0 % | 2.4 | a = 2.4 ↔ 3.4 pulsing at 2 Hz | Shockwave Slam, Sweep, Rock Toss, Ember Rain (10), Charge |

- **Threshold clamp:** when damage would take the boss's HP below the next phase threshold, HP is
  clamped **at** the threshold (overkill is lost) and the transition starts; while a transition
  is pending or running, HP cannot drop below that threshold. Every phase therefore costs its
  full HP share (540 / 630 / 630). *(rev. 12, §27.24 Q2: at 5200 HP the thresholds are 3640 and
  1820 HP, the shares 1560 / 1820 / 1820.)*
- **→ Phase 2 (at 70 %)**, once: interrupts the current move; brain → `ctx.emit('bossPhase', e, 2)`;
  roar 120 f, **guarded** (hits show `Guard`, SFX `guard`), shake 0.45/1.2; at f60 a shockwave
  ring r 0.5 → 5 (kb 3.0, mv 0 — no damage); glow ramps over 60 f; `ctx.spawnAdd` 3 bats at arena
  corners. Core on `bossPhase`: hit-stop 12 f, chromatic-aberration pulse (§11.4), phase gem 2,
  the combat-owned caldera ember emitter (created disabled at load) enabled,
  `audio.setMusicSection('B')`. At ≤ 52 % HP, if fewer than 2 adds are alive, 3 more adds (once).
- **→ Phase 3 (at 35 %)**, once: brain → `ctx.emit('bossPhase', e, 3)` (core: hit-stop 12 f,
  look pulse, gem 3); collapse kneel **90 f** — the core is **exposed** (every hit is a forced
  crit, no attacks, not guarded), but the damage taken during the kneel is **capped at 8 % of max
  HP** (144; further hits show numbers of 0 as `Guard`; *rev. 12:* 416 of 5200); then a guarded
  roar 60 f.
- **Poise 250 per phase** (accumulated player poise damage; resets at each phase change): at 0 →
  **Broken** 180 f (pose `kneel`, vuln 1.3, exposed crits), then poise refills.
- Every boss hit landed by the player: hit-stop 5 f.
- **Adds pool:** 6 bats (level 5, no XP, no loot, never return) created at load per golem group,
  uid `<bossUid>:add#<i>`, hidden and dormant until `spawnAdd`.
- **Death** (core, on the boss's kill): hit-stop 12 f, boss-death slow motion (§4.3), white flash
  (`uFlash` (1, 1, 1) a 1.0 for 6 f — written by the brain in `die()`), `emberBurst` 24 ×3 +
  `sparkle` 24, shake 0.5/0.8, pose `dead`, 90 f dither fade; 150 gold + `core` pickup
  *(rev. 5, §27.14 X4: the flash is a warm ember tint (1, 0.5, 0.2) at 0.55; the bursts are
  `BossArena.deathBursts` — 3 × 12 `victoryEmbers` + 12 `victorySparkle` beyond the boss; the loot
  drops 1.2 u beyond the boss from the player)*;
  `audio.playStinger('victory')` then the level track; banner `The fires of the pass are quiet`;
  `arena.open()`; `combat.bossDefeated = true`, event `bossDefeated`; results card (§6.12);
  remaining adds die without loot; defeated for the session.
- **Player death during the fight:** boss reset (§6.11); arena opens; boss framing off.
- **Intended counters** (Odo's pages and Cinderwatch's signpost say so): bait the Charge into a
  brazier for the long stun; roll *inward* through Shockwave rings; step out of the magma.
- **Length check:** at Lv 5 (ATK 24–27) a "greedy" scripted player (god mode, always moving into
  range and attacking, skills on cooldown) defines the lower bound of the fight. `combat.boss.json`
  asserts greedy combat time ≥ 30 s for the whole fight and ≥ 7 s for phase 3 (a real player at
  ~30–35 % uptime then needs ≈ 90–120 s and ≈ 25 s). If the greedy run is shorter, raise the
  golem's HP in `defs.js` (pure data) — the thresholds are fractions. *(rev. 5, §27.19 W5: greedy
  39.9 s / phase 3 14.0 s at Lv 5, 34.7 / 11.4 s with every chest and shop ware; measured with the
  fixed-step bot's seeded human model at 30–35 % uptime: 83–114 s, mean 95.5 s.)*
  *(rev. 12, §27.24 Q2 / Q5: the golem has 5200 HP, for the player with three companions, who add
  their damage — the boss never targets them (§28 A3). Greedy runs, alone at Lv 5: the fixture's
  golem 99.8 s (phases 29.4 / 37.1 / 33.4 s), Cinderwatch's 96.6 s (29.5 / 33.3 / 33.8 s), with
  every chest and shop ware 83.5 s (24.8 / 30.1 / 28.6 s) — the floor holds (was 38.9 / 39.9 /
  34.7 s). The human model beside the party: 85–153 s; alone it wins, barely, in 164.5 s with 5
  draughts. A greedy run now steps ≈ 5 900 frames in one evaluate: run `combat.boss.json` and
  `combat.boss.cw.json` alone — under a loaded GPU one could pass the harness's 180 s protocol
  timeout; since 2026-10-22 that timeout is 30 min, KNOWN_ISSUES TOOL-23.)*

---

## 9. Runtime interfaces (code contracts)

*(rev. 6, §27.21)* The types of this section — `CombatContext`, `PlayerView`, `EnemyInit`,
`Brain`, `HitSpec`, `ProjectileSpec`, `MarkerSpec`, `HitInfo` and the rest — are declared as the
code implements them in [`src/game/combat/types.d.ts`](../../src/game/combat/types.d.ts);
`EnemyKind`, `EnemyDef` and `ScaledEnemyDef` in [`defs.js`](../../src/game/combat/defs.js) (JSDoc,
so the Node generator that imports it stays free of the combat code). `npm run typecheck` checks
the core, every brain (`/** @satisfies {Brain} */`), the enemies sandbox's mock context and the
hooks against them, so they are the checked copy of this section: a renamed member fails at every
use. Where the text below and the code differ, the member's comment says so and §27.21 lists it.

### 9.1 `CombatSystem` (`src/game/combat/CombatSystem.js`, combat-core)

```js
export class CombatSystem {
  constructor({ game })                 // reads game.engine, scene, tileMap, level, world, player, rig,
                                        // ui, audio, particles, lighting, spriteManager
  async load()                          // everything of §4.5; no DOM before ui.enableCombat()
  setupUI()                             // legend (COMBAT_CONTROLS + legendExtra), vitals, skill slots
  attachMaps(map)                       // called at the end of Game._setupMaps (§4.5): enemies list,
                                        // chest markers on discovery, boss marker
  warmup(far)                           // §19; keeps warm instances until endWarmup()
  endWarmup()                           // frees warm instances, records programsAtLoad
  update(dt, active)                    // §4.2/§4.3 sub-steps
  afterPlayer(dt, active)
  applyLook(dt)
  resetEncounter({ full = false })      // death reset; full=true: rest / hook reset
  buy(item) → { ok: boolean, reason?: 'gold'|'full'|'item'|'sold' }   // 'sold': rev. 5, §27.19 W3
  priceOf(item) → number | null         // 25 for 'Healing Draught'; rev. 5: the wares of SHOP_WARES too
  shopOffers() → [{ id, name, price, gain, once, upgrade, sold, available, reason }]   // rev. 5, W3
  zoneAt(x, z, y?) → number             // rev. 5, §27.13 R5: the index of the first region holding (x, z), −1
  state() → CombatState                 // §20.2
  hooks                                 // object exposed as window.__game.combat (§20.1)
  dispose()

  // read-only for Game / dialogue / tests
  actorSprites: Sprite3D[]              // all enemy + boss + add sprites (for the Game sprite loop)
  enemies: Enemy[]                      // stable order: level object order, then index; adds last
  engaged: boolean
  locksPlayer: boolean
  bossDefeated: boolean                 // any golem defeated this session (dialogue, results card)
  musicTrack: 'emberfall'|'battle'|'boss'
  minimapEnemies: {x:number, z:number}[]  // aggroed enemies' live positions, refilled in place
  tutorial: { combo: boolean, dodge: boolean, rewarded: boolean }
  events: EventEmitter                  // §9.6
  // rev. 5: nav (the walk grid, §27.13 R1), zones (the region objects, R5), purchased (Set of ware ids, W3)
  // rev. 7 (§27.22): exportProgress / importProgress, openedChests / markChestsOpened (K2),
  // rebuildNav(rect?) (K4); rev. 8: applyPresence(present) (K6), defeatedGroups() /
  // markGroupsCleared(ids) (K5)
  // rev. 16 (§29): bossDefeated is any boss's; setpiece, ambientFrame, respawn, skyDragons,
  // strike / marker / setMarker / freeMarker, taunt, ward / wardFrac, legendSkip, releaseLock,
  // fallenFoes / markFoesFallen (V1–V23)
}
```

Sub-step order inside `update` (per step `h`):

1. `CombatInput` collects edges (real input + virtual queue) into the 10 f buffer.
2. `PlayerCombat.step(h · playerScale)` — starts / advances the action, registers player hitboxes
   and projectiles for this step.
3. For each non-dormant enemy in `enemies` order: `e.update(h · enemyScale, ctx)`.
4. `Projectiles.step(h · enemyScale)` (player projectiles use `playerScale`); `GroundMarkers`
   progress of enemy telegraphs is advanced by the owning enemy.
5. Resolve hits in this order: player hitboxes vs enemies (enemy order), player projectiles vs
   enemies, enemy hitboxes vs player, enemy projectiles vs player. Damage draws the combat RNG
   (§6.3). Apply HP, reactions (`e.receiveHit` / player hurt), hit-stop, shake, FX, numbers,
   XP / loot on kills, events.
6. Timers: cooldowns, regen, perfect-dodge cooldown, dummies' refill.

`afterPlayer`: separation (§7.6), arena clamp, pickups (magnet / collect), waystone attune checks
(every 0.25 s), chest discovery (every 0.25 s), dormancy (every 0.25 s), lock-on / boss focus,
`engaged`, music (via `CombatMusic`), enemy sprite animation speeds (§4.3), HUD values (`ui.combat.hud.setVitals` …), enemy bars / pips / edge arrows (§13.2),
`minimapEnemies`. *(rev. 14, §27.25 R2: the device-aware legend that was switched here is gone; the
legend is built once, §5.2.)*

At the start of each `update` the camera's view-projection matrix is cached for `ctx.onScreen`
(one multiply per frame; the matrix is the one rendered last frame, identical in stepped mode).

### 9.2 `CombatContext` (core → enemies; created by `CombatSystem`)

One context object is shared by all enemies; every member is always present on combat levels.

```js
/** @typedef {object} CombatContext
 * @property {number} time                 combat time (s, scaled for enemies)
 * @property {number} frame                combat sub-step counter (hash input for visual jitter)
 * @property {PlayerView} player           { position: Vector3 (live; y = ground), radius: 0.3,
 *                                           body: [0, 1.8], facing: {x,z}, velocity: {x,z},
 *                                           alive, invulnerable, dodging, action,
 *                                           swing /* swings started, §27.1 I7 */,
 *                                           sealed /* a boss arena is closed, rev. 4 §27.9 G4 */ }
 * @property {TileMap} tileMap
 * @property {(e, dx, dz) => number} moveGround      fraction moved (0..1); sets e.blockedBy (§7.6)
 * @property {(e, dx, dz) => void} moveFly           map / leash rect / arena exclusion clamp
 * @property {(x, z) => number} groundAt
 * @property {(x, z) => boolean} walkable            standable: walkable and not water
 * @property {(ax, az, bx, bz) => boolean} los       height model of §7.6
 * @property {(x, y, z) => boolean} onScreen         NDC |x|, |y| ≤ 0.92 with the cached camera (§7.3)
 * @property {(e) => boolean} requestToken           uses ENEMY_DEFS[kind].token
 * @property {(e) => void} releaseToken
 * @property {(e, spec: HitSpec) => void} hitbox     active for this sub-step only
 * @property {(e, spec: ProjectileSpec) => number} projectile   handle or -1
 * @property {(spec: MarkerSpec) => number} marker   handle or -1 (draped, §11.2)
 * @property {(h, spec: Partial<MarkerSpec>) => void} setMarker
 * @property {(h) => void} freeMarker
 * @property {(name, x, y, z, opts?) => void} fx     named effects, §11.5
 * @property {(preset, x, y, z, count) => void} burst
 * @property {(name, x, z, opts?) => void} sfx      panned / attenuated
 * @property {(amp, dur) => void} shake
 * @property {(target: Enemy, amount: number) => void} heal   HP (capped), green number, healGlow 8, bar refresh
 * @property {(e) => void} alert                     DOM '!' above e
 * @property {(e) => void} wakeGroup                 aggro e's group + enemies within 6 u with LOS
 * @property {(x, z, r, out: Enemy[]) => Enemy[]} enemiesNear   alive, non-dormant
 * @property {(kind, x, z, level) => Enemy|null} spawnAdd       boss adds pool (golem only)
 * @property {(event: 'bossIntro'|'bossAwake'|'bossPhase', e: Enemy, ...args) => void} emit
 *           brain → core signals; core applies the global consequences (§8.1, §8.3)
 * @property {Nav} nav                     rev. 5 (§27.13 R1): the walk grid — findPath, lineClear,
 *                                           beginStep / spend; a context without it (an old mock):
 *                                           straight chase and return
 */
```

Not on the context, by design (single owner): hit-stop, slow motion, look pulses, music, banner,
boss bar, emitters, stinger and the arena's `close()` / `open()` — core applies them from damage
resolution and from the `emit` signals. The boss arena reaches the golem through `EnemyInit.arena`
(§9.3). A mock context (the enemies sandbox) implements exactly this list. *(rev. 6, §27.21 J1–J3:
`spawnAdd` ignores its `level` — adds are pooled at level 5 —, `emit` forwards only one extra
argument — the `bossPhase` phase —, `marker` takes a partial spec, and a mock may leave out
`PlayerView.swing` / `sealed`.)* *(rev. 16, §29 V2 / V3: `spawnAdd` serves every boss with a
`def.adds` kind (the dragon's whelps), not only the golem; `ctx.ambient` is true during the
ambient step; `fx` also takes the packages' atlas frames with `FxOptions` (V9).)*

### 9.3 `Enemy` (`src/game/combat/Enemy.js`, enemies)

```js
export function createEnemy(init: EnemyInit) → Enemy   // picks the brain from ai/index.js
/** EnemyInit = { uid, group /* level object */, index, kind, level, elite, name,
 *                home: {x, z}, def /* scaledDef result */, sheet /* EnemySheet */,
 *                sprite /* Sprite3D, combatFx */, rng /* RNG */, isAdd: boolean,
 *                arena /* golem: { rect: {minX,maxX,minZ,maxZ} (world), gate: [x0,z0,x1,z1] (world),
 *                          y, active, contains(x, z) }; null for every other kind */ } */
export class Enemy {
  // identity / data (read by core)
  uid; groupId; index; kind; level; elite; name; def; sheet; sprite; rng;
  boss; flier; passive; isAdd; arena;
  blockedBy;           // set by ctx.moveGround / moveFly: null | 'terrain' | 'collider' | 'arena'
  deathCount;          // core-owned (loot seed, §7.8)
  // live state (read by core; written by Enemy except where noted)
  position;            // === sprite.position (group origin at the feet)
  home; facing;        // {x,z} unit
  hp; hpMax;           // hp written by core (damage) and Enemy (regen, reset)
  poise; poiseMax;
  alive; state; aggro; dormant;
  guarded;             // hits → 'Guard', no damage (return, boss roar / intro)
  armored;             // no poise damage, no knockback (charge, super armour)
  exposed;             // crits +0.30 or forced (boss core)
  vuln;                // damage multiplier (1, 1.3, 1.5)
  hitFlash;            // seconds; set by core on damage; Enemy composes uFlash each update
  token;               // set by ctx.requestToken
  barSlot = -1;        // core-owned
  radius; mass; hover;
  phase;               // boss only: 1..3
  update(h, ctx)             // one sub-step (h already scaled; 0 never passed)
  receiveHit(info: HitInfo, ctx)   // after core reduced hp (> 0): reactions only
  die(ctx)                   // hp ≤ 0: state 'dead', fade; core already granted XP / loot
  reset(ctx)                 // home, full hp, poise, idle, visible, flash 0
  wake(ctx)                  // force aggro (notice)
  sleep()                    // → dormant, play('idle')
  get targetable()           // alive && !dormant && state !== 'return' && opacity visible
  pose(name)                 // sprite.setFrame(sheet.poses[name], DIRECTIONS row of the facing)
  anim(name)                 // sprite.play(name) for idle / walk / run
  face(x, z)                 // facing + direction row with Sprite3D.directionFromVector hysteresis
  // additive (§27.5 E7, rev. 4 §27.9 G6): sendHome, setPhase, hpFloor, broken, homeRadius, lift,
  // t / fr / after(f) / entered / serial, lockFlash, the marker / hazard helpers,
  // resetSeek(), endDetour(), decayFlash(h)
  // additive (rev. 5, §27.13 R2 / R3 / R5 / R6 / R7): unreachable, zone / zoneRect (core-assigned),
  // canMelee(ctx), hazardList(type), newTag() → number (EnemyInit.tagSlot)
}
```

The Enemy writes `uFlash` every update in this priority: `hitFlash > 0` → hit flash (§11.4);
else wind-up pulse; else elite rim; else (0, 0, 0, 0). It writes `uGlow` for its kind (§7.7, §8).
Core never calls `sprite.setFlash` on enemies. *(rev. 4, §27.10 P2: the wind-up pulse, the elite
shimmer and the boss's hit flash are written with `setHighlight`, §10.1; `uFlash` carries the
non-boss hit flash and the boss's death flash. With `freezeAI` core calls `decayFlash(h)` so a
frozen enemy's hit flash still fades.)*

*(rev. 6, §27.21 J4: `EnemyInit` also takes `tagSlot`; `group` may be null for the boss's adds; `arena`
is the `BossArena`, typed `EnemyArena` with the members core reaches through it. §27.21 J9: the
`Brain` members are all optional in the type, but `Enemy` calls `engage` and `attack` unguarded for
every kind but the boss, and `update` for the boss.)*
*(rev. 16, §29 V3 / V8: `arena` is set for every boss kind — the golem and the dragon; a brain may
also have `dead(e, h, ctx)`, its death throes.)*

### 9.4 `ENEMY_DEFS` (`src/game/combat/defs.js`, enemies; stub written by foundation)

```js
export const ENEMY_DEFS = {
  slime: { name: 'Moss Slime', hp: 26, atk: 8, def: 0, poise: 0, mass: 0.8, speed: 2.2,
           aggro: 6, leash: 8, radius: 0.40, moveRadius: 0.30, body: [0, 0.9], xp: 6, gold: [1, 3],
           drops: { heart: 0.10, mana: 0.08, draught: 0 }, token: { type: 'melee', cost: 1 },
           flier: false, hover: 0, passive: false, boss: false, labelY: 1.3 },
  // goblin, archer, shaman, bat, boar, dummy, golem — every number from §7.1 / §7.8 (golem hp 1800,
  // phases: [0.70, 0.35]), body bands of §7.1 (bat: body relative to its hover, [-0.45, 0.45]),
  // labelY: goblin/archer/shaman 2.3, bat 2.5 (above the hover), boar 1.9, dummy 1.9, golem 4.4
};
// mass: Infinity for dummy and golem (JSON-free module, so Infinity is fine)
export function scaledDef(kind, level = 1, elite = false)   // §7.2; returns a new frozen object
```

*(rev. 6, §27.21 J5: the data also has goblin `strafeSpeed`, boar `chargeSpeed` (both unused by
the brains), golem `epithet` and `phaseSpeeds`; `scaledDef` adds `kind`, `level`, `elite` and
`guaranteedHeart` — typedefs `EnemyDef` / `ScaledEnemyDef` in `defs.js`.)*
*(rev. 12, §27.24 Q2: golem `hp` 5200.)*
*(rev. 16, §29: `ENEMY_DEFS` spreads in `BRUTE_DEFS`, `SWARM_DEFS` and `DRAGON_DEFS` from
`defs/brutes.js`, `defs/swarm.js` and `defs/dragon.js` — pure data, Node-safe like `defs.js`; the
optional `EnemyDef` fields `adds` (a boss's add kind) and `introOnSpawn` (V3); `token.cost` may be
fractional (0.75).)*

### 9.5 Shapes

```js
/** HitSpec (enemy and player hitboxes; Hitboxes.js implements the tests)
 * { shape: 'circle'|'sector'|'lane'|'ring', x, y /* attacker ground */, z, r = 1, rInner = 0,
 *   dirX = 0, dirZ = 1, halfAngle = 60 (deg), len = 1, width = 1, dy = 0.6, mv, kb, poise = 0,
 *   knockdown = false, flat = 0 /* > 0: flat damage, §6.3 */, thin = false /* target radius
 *   treated as 0 (ring waves) */, tag: string /* one hit per target per tag; rev. 5 (§27.13 R6): a
 *   number, 0 = untagged */,
 *   fromX?, fromZ? /* knockback origin, default x,z */ }
 * Overlap vs a target circle (tx, tz, tr = thin ? 0 : hurt radius): circle d < r + tr; sector
 * d < r + tr and the angle to the target within halfAngle + asin(min(1, tr / d)); lane
 * 0 ≤ t ≤ len and |perp| < width/2 + tr (t, perp along dir from x,z); ring rInner − tr < d < r + tr;
 * plus |ty − y| ≤ dy where ty is the target's ground (fliers: the ground below them).
 *
 * ProjectileSpec
 * { kind: 'arrow'|'emberBolt'|'boulder', x, y /* release height, absolute */, z, dirX, dirZ,
 *   vy = 0 /* u/s, from the aim formula of §7.6 */, speed, range, radius, mv, kb,
 *   poise = 0, pierce = false, splash = null | { r, mv },
 *   arc = null | { tx, tz, time /* s */, apex /* u */ } }      // arc: lands at (tx, groundAt, tz)
 *
 * MarkerSpec (GroundMarkers.set, §11.2)
 * { shape: 'circle'|'ring'|'sector'|'lane'|'rect', x, y = 0.03 /* lift above the draped ground */,
 *   z, r, rInner, dirX, dirZ, halfAngle, len, width, w, d, progress: 0..1,
 *   style: 'enemy'|'player'|'lock'|'barrier'|'magma', alpha = 1 }
 *
 * HitInfo (core → Enemy.receiveHit / player hurt)
 * { damage, crit, mv, kb, kbDirX, kbDirZ, poise, knockdown, source: 'melee'|'skill'|'projectile'|'enemy',
 *   tag, guarded /* true: no damage was dealt */ }
 */
```

*(rev. 6, §27.21 J6–J7: `HitSpec.tag` is a number, 0 = untagged (rev. 5, §27.13 R6);
`ProjectileSpec.arc.apex` is optional (2) and `speed` / `range` / `radius` default to 10 / 12 / 0.2 in
`Projectiles.spawn` — the type keeps them required, as above; no hit carries `source: 'enemy'` — the
player is hurt through `PlayerCombat.hurt` with its own record.)*

### 9.6 Events (`combat.events`, an engine `EventEmitter`)

| Event | Payload (≤ 4 args) |
| --- | --- |
| `hit` | `(target /* Enemy or 'player' */, damage, crit, source)` — for the player *(rev. 4, §27.9 G11)* `('player', damage, false, 'melee' \| 'projectile' \| 'hazard')`, before `playerHurt` |
| `kill` | `(enemy)` |
| `levelup` | `(level)` |
| `playerHurt` | `(damage)` |
| `playerDeath` | `()` |
| `respawn` | `(checkpointId)` |
| `engaged` | `(on)` — `engaged(false)` also fires when a death reset, a rest or the `reset()` hook ends an engagement *(rev. 4, §27.9 G11)* |
| `pickup` | `(kind, amount)` |
| `bossPhase` | `(phase)` (re-emitted by core after it applied the consequences of the brain's signal) |
| `bossDefeated` | `(enemy)` |
| `attuned` | `(waystoneId)` |
| `chestFound` | `(chestId)` (discovered: minimap marker added) |
| `purchase` | `(item, price)` — a shop purchase *(rev. 5, §27.19 W3)* |

### 9.7 `Player.js` additions (combat-core)

```js
new Player({ ..., combat = false })
//  combat: sheet = createCharacterSheet({ ...CHARACTER_PRESETS.traveler, preset: 'traveler', weapon: 'sword' },
//          { combat: true }); sprite option combatFx: true. false: exactly today's sheet and sprite.
player.action = null        // string while combat owns the sprite (§6); update() then only follows the
                            // ground height and returns BEFORE any play()/faceVector()/speed write,
                            // including the frozen 'idle' branch
player.faceOverride = null  // {x,z} unit: sprite faces it while walking (lock-on strafe)
player.moveOverride = null  // {x,z} world-space move vector (tests); replaces input.getMoveVector()
player.speedMul = 1         // multiplies walk/run speed (1 exactly on peaceful levels)
player.moveBy(dx, dz) → number   // tm.move(position, dx, dz, RADIUS, 0.55); fraction moved
```

The footstep `onFrameChange` stays keyed to `walk*` / `run*` frames; `setFrame` does not trigger it.

### 9.8 World interactables (level package) and `Game._interact` (combat-core)

`World._buildProps` adds, for `chest` and `waystone` objects:

```js
this._interact(obj.id, built.interact.position, {
  kind: obj.type,                                  // 'chest' | 'waystone'
  label: 'Examine',                                // combat overwrites: 'Open' / 'Rest' (§6.12)
  radius: obj.type === 'chest' ? 1.2 : 1.5,
  prompt: <anchor: chest y + 1.2, waystone y + 2.4>,
  text: obj.type === 'chest' ? { speaker: '', lines: ['The chest is locked tight.'], linesDefault: 'chest' }
                             : { ...(obj.name ? { speaker: String(obj.name) } : { speaker: 'Waystone', speakerDefault: 'waystone' }),
                                 lines: ['An old waystone hums quietly.'], linesDefault: 'waystoneText' },
});
// the pushed item additionally carries: object: obj (the level object), prop: built.propResult.controls
```

The text stays English in the interactable (§27.23 P12): `linesDefault` and `speakerDefault` name
the UI strings the game shows for these code defaults (`t('game.default.<id>')`), and a named
waystone's speaker is shown as a term ([I18N.md §4.8](../specs/I18N.md#48-call-sites)).

`World._interact` accepts the two extra optional fields (`object`, `prop`) and copies them onto the
item. Combat sets `it.onInteract = async (game, it) => …` and `it.label` at load. `Game._interact`
gains, before the text branch: `else if (it.onInteract) await it.onInteract(this, it);`.
`Game._findInteractable` skips items with `it.disabled`. `Game._setupMaps` already turns every
interactable into a marker of its `kind` (`waystone`, `chest`); on combat levels
`combat.attachMaps` removes the chest markers again and re-adds each one on discovery (§13.3).

---

## 10. Sprites

**Protecting existing sheets.** Before its first edit the sprites package adds a
`sprite_art.html?mode=hashes` view that paints every `CHARACTER_PRESETS` sheet, the randomised
villagers for seeds 1–8, every `createCreatureSheet` kind and every prop sprite sheet, and prints
an FNV-1a hash of each canvas's pixels; that output, taken on the **unmodified** code, is committed
as `sandbox/sprite_art.hashes.json`. `sprite_art.combat.json` recomputes the hashes after the edits
and fails on any difference (shared draw paths — `armSwingFront`, the `drawSide` arm block,
`lagOf`, the hurt face, `p.ox` / `p.oy` — are the risk).

### 10.1 `Sprite3D` option `combatFx` (sprites)

```js
new Sprite3D(sheet, { ..., combatFx: false })
sprite.setFlash(r, g, b, a)   // mix toward (r,g,b) by a after opaque_fragment; no-op without combatFx
sprite.setGlow(r, g, b, a)    // additive emissive on glow texels; no-op without combatFx
sprite.setHighlight(r, g, b, a) // rev. 4 (§27.10 P1): brightens and tints the sprite's own shading;
                                // no-op without combatFx; getter `highlight` ([r, g, b, a]); clone() copies it
sprite.bodyOpacity = 0.45       // rev. 5 (§27.13 R8): any sprite, 0..1 (default 1) — dithers the visible quad
                                // only; the shadow and blob follow `opacity` (uniform uShadowDither, same program)
```

- With `combatFx: true` the lit material uses `customProgramCacheKey`
  **`luminati-sprite3d-lit-fx-v1`** and adds `uFlash` and `uGlow` (both `THREE.Vector4`, default 0)
  to `this._uniforms` **before** `_createLitMaterial` runs. Fragment additions (on top of the
  existing lit patch, unchanged):
  - after the existing emissive patch: `if (diffuseColor.a < 0.98) totalEmissiveRadiance += uGlow.rgb * uGlow.a * diffuseColor.rgb;`
  - after `#include <opaque_fragment>`: `gl_FragColor.rgb = mix(gl_FragColor.rgb, uFlash.rgb, uFlash.a);`
  - *(rev. 4, §27.10 P1)* a third uniform `uHighlight` (Vector4, default 0) in the **same** program
    key, applied after `opaque_fragment` and **before** the `uFlash` mix:
    `c += (c · uHighlight.rgb · (1 − smoothstep(0.45, 1.2, lum(c))) + uHighlight.rgb · 0.035) · uHighlight.a`
    (the `smoothstep` keeps glow texels from blooming). The program count is unchanged.
- **Glow texels** are painted with alpha exactly **204** (0.8) — they pass the 0.5 alpha test and
  mark "emissive" pixels (eyes, golem cracks, staff gem). Everything else stays alpha 255 or 0.
  The depth / shadow material and its key are unchanged.
- Without the option the source, key and uniforms are byte-for-byte today's.

### 10.2 Character combat sheet (`CharacterSprites.js`, sprites)

```js
createCharacterSheet(spec = {}, opts = {})       // opts.combat: boolean (default false)
export const COMBAT_POSE_NAMES = ['wind', 'slash', 'follow', 'backhand', 'thrust', 'spin',
                                  'cast', 'aim', 'hurt', 'tuck', 'roll', 'down'];   // columns 6–17
export const _painterKit = { Painter, resolvePainter, T, M, CRE_L, blob, quadGait, quadLeg,
                             tailChain, rampForKind, finishTexture, buildAnimations, POSES, lagOf };
```

- With `combat: true`: columns = `POSES` (0–5, **pixel-identical** to the plain sheet) +
  `COMBAT_POSES` (6–17) → 18 × 32 = **576 × 128**. Texture name `character:<preset>:combat`. The
  result gains `poses: { idle0: 0, idle1: 1, walk0: 2, walk1: 3, walk2: 4, walk3: 5, wind: 6, …, down: 17 }`.
  Without the option nothing changes (6 columns, same texture name, no `poses`).
- Combat poses carry `{ key, bob, br, walk: -1, act, phase, lag? }`; **new drawing branches key
  only on `pose.act`** (existing poses have none): `armSwingFront`, the `armSwing` block of
  `drawSide`, a new `drawWeaponDrawn` (called where the sheathed weapon is drawn; uses the pole's
  far / near hand swap so the mirrored `right` row holds the weapon in the correct hand), `lagOf`
  (`if (pose.lag) return pose.lag`), the hurt face, `p.ox` / `p.oy` lean (reset after the frame).
- Pose intent: `wind` weapon back; `slash` forward swing; `follow` follow-through; `backhand`
  reverse swing; `thrust` lunge stance, weapon forward; `spin` arms out, weapon horizontal;
  `cast` both arms up (bow: aim drawn up, staff: raised); `aim` arm forward (bow drawn, staff
  pointed, flask raised); `hurt` recoil, eyes shut; `tuck` crouched ball; `roll` ball mid-roll;
  `down` lying. *(rev. 5, §27.15 K1: `roll` is a curled figure — head leading, cloaked back arched,
  boots underneath — in every view; the child build draws its bow at chest height.)*
- Drawn weapons ≤ 8 px, 1 px transparent margin in every combat column (SPR-04). Big arcs are FX.
- Animations added per direction (loop false, 12 fps; for sandboxes — the game uses `setFrame`):
  `attack1 [6,7,8]`, `attack2 [9,8]`, `attack3 [6,10]`, `spin [11]`, `cast [12]`, `aim [13]`,
  `hurt [14]`, `dodge [15,16,15]`, `down [17]`.
- Optional spec field `ears: 'pointed'` (goblins): absent = unchanged drawing for every existing
  spec.

### 10.3 Enemy sheets (`MonsterSprites.js`, sprites)

```js
export const ENEMY_SHEET_KINDS = ['slime', 'goblin', 'archer', 'shaman', 'bat', 'boar', 'dummy', 'golem'];
export function createEnemySheet(kind) → EnemySheet     // throws on an unknown kind; callers cache
/** EnemySheet = the SpriteSheet shape (texture, canvas, frameWidth, frameHeight, columns, rows: 4,
 *  pixelsPerUnit: 16, anchor: [0.5, 0], animations, name, dispose()) plus
 *  { kind, poses: Record<string, number>, spriteOptions: object } */
```

- Rows are `DIRECTIONS` (down, left, right, up) with a real `right` row (mirror painted by
  `resolvePainter`), so `setFrame(col, row)` never needs a flip.
- Every sheet has animations `idle_<d>` (2.5 fps loop), `walk_<d>` (8 fps loop), `run_<d>`
  (13 fps loop) and `poses` with **at least**: `idle0, idle1, move0, move1, move2, move3, windup,
  attack, hurt, dead`.
- `spriteOptions` is spread into the Sprite3D options by core
  (`{ ...CHARACTER_SPRITE_OPTS, ...sheet.spriteOptions, combatFx: true }`); it contains only
  Sprite3D option keys (`blobSize`, `castShadow`, `normalUp`, `wrap`, `roundness`).

| kind | Frame | Columns (poses) | spriteOptions | Look |
| --- | --- | --- | --- | --- |
| slime | 20×16 | 0 idle0, 1 idle1, 2–5 move0–3 (hop squash / stretch), 6 windup (squash), 7 attack (stretched leap), 8 hurt, 9 dead (splat), 10 land | `blobSize [0.9, 0.45]` | translucent-looking **teal** gel (GEL ramp, mid-tone ≈ `#3fb6a8`, bright rim highlight), dark eyes, a moss tuft and leaf on top — must read against grass (value-contrast check below) |
| goblin | 32×32 | character combat sheet; aliases `move0–3 = walk0–3`, `windup = wind`, `attack = slash`, `attack2 = backhand`, `dead = down` | character defaults | `build: 'child'`, skin `#7aa84a`, `ears: 'pointed'`, bald, dark leather tunic, `weapon: 'sword'` |
| archer | 32×32 | aliases `windup = aim`, `attack = follow`, `shove = thrust`, `dead = down` | character defaults | `build: 'child'`, green skin, hood (`hat: 'hood'`), `weapon: 'bow'`, quiver |
| shaman | 32×32 | aliases `windup = cast`, `attack = aim`, `blink = tuck`, `dead = down`; staff gem painted as glow texels | character defaults | `build: 'child'`, green skin, feathered hood, bone beads, `weapon: 'staff'` |
| bat | 20×20 | 0–1 idle (= flap), 2–5 move0–3 (4 wing positions), 6 windup (wings up, eyes wide), 7 attack (wings swept back), 8 hurt, 9 dead | `castShadow: false`, `blobSize [0.7, 0.35]` | charcoal wings with ember-orange membranes, glowing eyes (glow texels); `idle_<d>` uses move0–3 at 10 fps |
| boar | 32×24 | 0–9 common, 10 charge0, 11 charge1, 12 stun | `blobSize [1.6, 0.7]` | bristled iron-grey hide, bone tusks, plated forehead; `quadGait` legs |
| dummy | 16×24 | common (move = idle), 8 hurt (tilt left), 10 hurt2 (tilt right), 9 dead (= hurt) | `blobSize [0.7, 0.35]` | straw dummy on a post with a painted target |
| golem | 64×64 | 0 idle0, 1 idle1, 2–5 move0–3, 6 windup (= slamWind), 7 attack (= slam), 8 hurt, 9 dead, 10 slamWind, 11 slam, 12 sweepWind, 13 sweep, 14 throw, 15 roar, 16 kneel | `blobSize [2.6, 1.2]` | basalt golem, magma cracks and core as glow texels, cinder crown; 1088 × 256 sheet (17 columns) |

- New material ids 35–39 (free): `GEL`, `BONE`, `GLOW`, `STONE`, `WING`, each with a 5-tone ramp.
  `CREATURE_DEFS`, `CRITTER_KINDS` and the critter code are untouched.
- **Value contrast:** `sprite_art.html?mode=combat` reports, for slime, goblin and bat, the
  contrast ratio `(L1 + 0.05) / (L2 + 0.05)` (sRGB relative luminance) between the sheet's opaque
  mid-tone average and the average of the `g` and `G` grass top textures; each must be ≥ 1.6
  (the combat script asserts it).
- Painting is RNG-free per frame (or seeded with `hashString('enemy:' + kind)`), done once at load
  (budget: all 8 sheets + player ≤ 120 ms CPU).

*(rev. 16, §29: `ENEMY_SHEET_KINDS` holds 15 kinds. Each of the seven new ones is painted by its
package's module, `src/engine/pixel/monsters/<kind>.js` — a factory of its `KINDS` entry built from
`MONSTER_KIT` (the material ids, the column lists, the ramp makers, the shape painters) — with
`DIRECTIONS` rows, the `COMMON` columns and its own. Frames: `drakeborn` 76×72, `ashhound` 64×48,
`wyrmcaller` 56×56, `kobold` 24×24, `whelp` 32×24, `emberimp` 24×24 (§29.4, §29.5). The `dragon`
paints 192×176 frames laid out in strips instead of rows (a kind's optional `layout`,
`MonsterLayout`: the side view facing left, the same mirrored for right, a front view), and its sheet
gains `cells` and `cell(name, dir)` (§29.1). `sprite_art.combat.json` still hashes the 8 kinds
above; the new sheets are checked by their packages' scripts.)*

### 10.4 FX atlas (`FxSprites.js`, sprites)

```js
export const FX_FRAMES = { /* name → { w, h, n, fps } */ };
export function createFxAtlas() → { texture, canvas, frames: Record<name, { w, h, n, fps, rects: [u0,v0,u1,v1][] }> }
// rev. 16: BASE_FX_FRAMES — the frames of the table below; FX_FRAMES = them + the packages' frames
```

Atlas **1024 × 1024** *(rev. 16, §29; it was ≤ 512 × 512)*, NEAREST, sRGB, ClampToEdge, 1 px
transparent gutter around every frame. White / near-white cores so instance colours tint them;
alpha is binary (0 / 255).
*(rev. 16: the frames of the table below (`BASE_FX_FRAMES`) fill the top-left 512 × 512 exactly
as the 512 × 512 atlas had them — the same layout, byte for byte: `sprite_art.combat.json` checks
that the atlas is 1024² and that region's FNV-1a hash `58faf4d5`, taken on the old atlas. The rest
holds the packages' frames, after the table.)*

| Frame | Size × n | fps | Use |
| --- | --- | --- | --- |
| `slash` | 48×24 × 4 | 30 | A1 / A2 arc (flat, hip height) |
| `slashBig` | 64×32 × 4 | 30 | A3 sweep |
| `spin` | 64×64 × 4 | 30 | Whirl Slash ring |
| `thrust` | 48×12 × 3 | 30 | A3 streak |
| `impact` | 16×16 × 4 | 30 | hit star |
| `crit` | 24×24 × 4 | 30 | crit star |
| `dust` | 16×16 × 3 | 20 | slam / landing puff |
| `arrow` | 16×4 × 1 | — | arrow |
| `emberBolt` | 16×16 × 2 | 12 | player bolt |
| `boulder` | 16×16 × 2 | 8 | boss rock |
| `coin` | 8×8 × 4 | 12 | coins (tinted copper / silver / gold) |
| `heart`, `mana` | 10×10 × 2 | 4 | pickups |
| `draught` | 10×12 × 1 | — | pickup |
| `upgrade`, `core` | 12×12 × 2, 14×14 × 2 | 4 | pickups |
| `stun` | 16×8 × 4 | 10 | dizzy stars |
| `pillar` | 24×64 × 4 | 12 | level-up column |
| `wallFlame` | 16×24 × 4 | 10 | boss ember wall |

*(rev. 16, §29)* **The packages' frames.** The rest of the atlas holds the frames of Vanquish the Evil
Dragon's packages, merged from one module each under `src/engine/pixel/fx/`: each exports `FRAMES`
(`{ w, h, n, fps }`; names prefixed by the package and unique across the atlas — a repeated name
throws) and `paint(name, pen, i, kit)` (a pen clipped to the frame, grey levels 0–255 at alpha 255;
the kit `FX_KIT`). `createFxAtlas` shelf-packs them, tallest first, then by name, into the right half
of the top 512 rows, then the bottom 512 rows, and throws when they do not fit. The rules above hold:
grey levels the instance colour tints, binary alpha, the gutter. *(2026-10-21)* Frames added to a
layout in use say which batch they came in, `late: <generation>` (`true` = 1): a generation packs
after every frame of a lower one, so no older frame moves; a retired frame keeps its cells, with its
`late`, in its module's `RESERVED` ([pixel.md §5.6](../architecture/modules/pixel.md#56-fx-atlas-createfxatlas)).
Generation 1 is the ice mage's ten `partyIce*` frames (2026-10-19), generation 2 the swordmaster's
eight (2026-10-21, frozen); the next batch says `late: 3`.

| Module (package) | Frames (w×h × n) | Used by |
| --- | --- | --- |
| `heroFx.js` (player) | `heroGale` 64×32 × 4, `heroBlade` 40×12 × 2, `heroCyclone` 96×96 × 4, `heroWave` 64×32 × 4, `heroSword` 40×128 × 2, `heroSigil` 160×160 × 1, `heroCrack` 96×96 × 1; *2026-10-21*, `late: 2`: `heroGaleLit` 64×32 × 4, `heroThrustLit` 48×12 × 3, `heroWaveLit` 64×32 × 4 (the lit layers of `heroGale`, `thrust`, `heroWave`), `heroFangCrest` / `heroFangCrestLit` 48×40 × 4, `heroCut` 24×12 × 3, `heroBite` 32×32 × 3, `heroRunes` 48×16 × 2. `heroBlade` and `heroSword` are no longer drawn (the 3D swords of the swordmaster's look replaced them) but keep their cells | the swordmaster's `HeroFx`, drawn by its look `SwordmasterFx` (§29.3) |
| `partyFx.js` (party) | 22 frames: `partyGlyphHoly`, `partyGlyphFrost`, `partyGlyphWard`, `partyRing`, `partyWardRing`, `partyCrack`, `partySwirl`, `partyPillar`, `partyDome`, `partySunburst`, `partyRockSpike`, `partyHolyOrb`; the ice mage's two-layer ice (a body and its lit layer: `partyIceLance` / `…Lit` 24×8 × 2, `partyIceShard` / `…Lit` 10×10 × 4, `partyIceShell` / `…Lit` 30×38 × 2) and `partyIceFlake` 9×9 × 2, `partyIceMist` 40×16 × 3, `partyIceGlow` 56×56, `partyIceBokeh` 10×10 (*2026-10-19*: `partyFrostFloor`, `partyIceSpike` and `partyFrostLance` went with the ice mage's old look, §28 A13; *2026-10-21*: `partyDome` and `partyRockSpike` are no longer drawn — the greatshield's look draws a 3D dome and stone spikes, §28 A16 — but keep their cells) | the heroes' spells ([PARTY.md §12](../specs/PARTY.md#12-the-heroes-of-vanquish-the-evil-dragon-party-package)) |
| `dragonFx.js` (dragon) | `dragonFireball` 24×24 × 4, `dragonBlast` 48×48 × 6, `dragonRing` 64×64 × 4, `dragonScorch` 48×48 × 2, `dragonEmbers` 48×48 × 2 | Vorthrax and the sky dragon (§29.1, §29.2) |
| `bruteFx.js` (brutes) | `bruteCleave` 80×44 × 4, `bruteQuake` 64×64 × 3, `bruteBreath` 56×56 × 3, `bruteFireball` 16×16 × 4, `brutePillar` 24×56 × 4, `bruteSigil` 48×48 × 2, `bruteFlames` 24×24 × 4, `bruteBite` 24×20 × 3, `bruteClaw` 24×24 × 3 | the brutes (§29.4) |
| `swarmFx.js` (swarm) | `swarmOrb` 12×12 × 4, `swarmSpit` 10×10 × 3, `swarmBurst` 32×32 × 4 | the swarm (§29.5) |

---

## 11. VFX rendering and feedback

### 11.1 `FxQuads` (`src/engine/fx/FxQuads.js`, fx-audio-input)

```js
export class FxQuads {
  constructor({ atlas, capacity = 256, name = 'fx:quads' })
  object            // THREE.InstancedMesh — add to the scene; frustumCulled = false, castShadow = false
  alloc() → number  // handle, or -1 when full
  set(h, p)         // p = { x, y, z, frame: string, index = 0, scale = 1, rot = 0 (rad, in-plane),
                    //       mode: 'billboard'|'flat'|'screen', dirX = 0, dirZ = 1 (flat mode orientation),
                    //       r = 1, g = 1, b = 1, a = 1 }  — caller reuses p (no allocation)
  free(h); clear(); update()   // update(): once per frame, uploads dirty ranges, sets count and visible
  get count
  dispose()
}
```

- World size of a quad = frame pixels / 16 × `scale`, centred on `(x, y, z)`. `billboard` = upright,
  facing the camera yaw (`globalUniforms.uCameraYaw`); `flat` = horizontal at `y`, its +V axis
  along `(dirX, dirZ)`; `screen` = faces the camera fully.
- Unlit: colour = texel × `(r, g, b)` (HDR, may exceed 1); alpha test 0.5, `a < 1` is a 4×4 Bayer
  dither fade (depth-writing, sharp in the DOF); fog applied. One draw call, `visible = count > 0`.
  `customProgramCacheKey` **`luminati-fxquads-v1`**. Renders into the HDR scene target like every
  material (no tone mapping in the shader).
- *Additions (2026-10-19, the ice mage's look, §28 A13; additive — every existing effect draws as
  before):* `set` also takes `soft` (0 … 1, default 0: a radial dither falloff from the quad's
  centre, still cut-out and depth-writing — mist, a soft rim) and `halo` (0 … 1, default 0: the
  weight of an additive glow round the quad's bright texels). The halo exists only after
  **`enableHalo(strength = 0.7)`**: a second instanced mesh (a child of `object`, sharing its
  geometry and instance data; additive, depth-tested, no fog; `luminati-fxquads-halo-v1`) drawn
  only while a live quad has a weight; a quad without one is collapsed in its vertex shader. Only
  the heroes' look stages call it (§28 A14; the ice mage's `IceStage` first, since 2026-10-21 also
  the cleric's, the greatshield's and the swordmaster's, each with no argument: one shared
  `HALO_STRENGTH`, 0.7, so the order does not matter), so a combat level without one of those
  heroes has neither its program nor its draw call. The instance attribute `iMode` is a vec3
  (mode, soft, halo).

### 11.2 `GroundMarkers` (`src/engine/fx/GroundMarkers.js`, fx-audio-input)

```js
export class GroundMarkers {
  constructor({ capacity = 48, name = 'fx:markers',
                heightField = null /* { sample: (x, z) => number, minX, minZ, maxX, maxZ, res = 4 } */ })
  object            // InstancedMesh: renderOrder RENDER_ORDER.DECALS + 1, polygonOffset (-2, -4),
                    // depthWrite false, transparent, fog, castShadow false, frustumCulled false
  alloc() → number; set(h, p /* MarkerSpec, §9.5 */); free(h); clear(); update(); get count; dispose()
}
```

- **Draped on the terrain (binding).** Each instance is one shared **24 × 24-segment grid**
  (1 152 triangles; 48 instances ≈ 55 k triangles, still one draw call) spanning the shape's
  bounding rectangle. The vertex shader samples a height texture at every vertex:
  `y = height(x, z) + spec.y`. With `heightField`, the constructor samples
  `heightField.sample` on a grid of `res` texels per u over the bounds once (Cinderwatch:
  384 × 480 samples, budget ≤ 40 ms; fall back to `res = 2` above that — *rev. 5, §27.14 X1:
  always `res` 4, baked in ≤ 6 ms row slices with one upload, no fallback*) into an R16F
  `DataTexture` (HalfFloat, linear filtering, clamp); without it a 1 × 1 zero texture is bound, so
  `spec.y` is the absolute height (sandboxes). Same program either way. Markers therefore follow
  steps, stairs, ledges and cliffs (a cliff becomes a steep sliver of ≤ one grid cell) — a
  boar lane across a one-level step, a ledge archer's lane down into the courtyard and a Hex Flame
  circle on stairs all stay on the visible ground. Combat always passes
  `{ sample: (x, z) => tileMap.getHeight(x, z), …level bounds }` and `y = 0.03`.

- Shapes: `circle` (fill disc r), `ring` (annulus rInner–r), `sector` (apex x,z, radius r,
  halfAngle deg, axis dir), `lane` (from x,z along dir, `len` × `width`), `rect` (centre x,z,
  `w` × `d`, outline only, axis-aligned to dir). The fill grows from the centre / origin with
  `progress`; the rim pulses on `uTime`; the pattern is quantised to 16 px per u.
- Styles (linear HDR): `enemy` rim (2.4, 0.55, 0.18), fill (0.9, 0.2, 0.08) alpha 0.18 → 0.42 with
  progress, rim white (3, 3, 3) for the last 5 f at progress 1; `player` rim (2.2, 1.6, 0.6);
  `lock` thin rotating gold dashes (1.8, 1.4, 0.5); `barrier` (2.6, 0.9, 0.3) pulsing outline;
  `magma` fill (1.6, 0.5, 0.1) alpha 0.5 with animated noise.
  *Shipped values (§27.3 F1, rev. 4 §27.9 G8):* `enemy` rim (2.6, 0.34, 0.12) × (0.85 + 0.25 ·
  progress + 0.1 · pulse), fill (1.3, 0.13, 0.05) alpha 0.22 → 0.5; resolve white
  (0.95, 0.88, 0.78), with progress ≥ 0.9995 counted as 1; `barrier` rim (1.3, 0.45, 0.15) ×
  pulse with a 3-texel inner band at alpha 0.1; `magma` fill (1.0, 0.27, 0.05) × 0.55–0.9, rim
  (1.5, 0.36, 0.07) × (0.8 + 0.3 · pulse). A fragment whose draped height differs by more than
  0.12 u from the height texel under it is dropped (no spikes where a grid cell spans a cliff).
  *(rev. 5, §27.14 X2: `magma` is a cellular crust — dark basalt plates split by glowing cracks,
  one plate in six molten — every colour under luminance 1.05.)*
- Key **`luminati-groundmarkers-v1`**. `combat_fx.html` includes a stepped-terrain case (a lane
  across a one-level step and down a two-level ledge, a circle on a stair) built with a sampled
  height function.

### 11.3 Particle presets (`Particles.js` `PARTICLE_PRESETS`, fx-audio-input)

Added to `PARTICLE_PRESETS` only (**not** to the catalog's `EMITTER_PRESETS`). All
`mode: 'burst'`, `motion: 'emit'`, `variants: 1`, `tumble: 0`, `twinkle: 0`, `blink: 0`,
`nightVisibility: 0`. The **pool-key fields** (`Particles._pool`: texture, variants, blending,
lit, pulse, tumble, aspect, streak, fade, twinkle, blink, nightVisibility) are fixed so that the
six presets add exactly **one** new pool:

| Preset | Pool-key fields (texture · blending · lit · pulse · aspect · streak · fade) | Shares the pool of | Look (per-particle fields) |
| --- | --- | --- | --- |
| `hitSpark` | `streak` · additive · 0 · 0 · 4 · 0.04 · [0, 0.3] | — (**the one new pool**) | colour `#fff2c0` → `#ff9a3c`, hdr 4, life 0.12–0.25 s, size 0.05–0.08, burstSpeed 3–7, burstUp 0.5–2, gravity −8, drag 4 |
| `emberBurst` | `streak` · additive · 0 · 0 · 4 · 0.04 · [0, 0.3] | `hitSpark` | colours `#ff8a2a` / `#ff3a12` / `#ffd27a`, hdr 3, life 0.4–0.9 s, size 0.05–0.09, burstSpeed 1–3, burstUp 1–3, gravity +1.5, drag 1 |
| `deathPoof` | `smoke` · normal · 1 · 0 · 1 · 0 · [0.05, 0.6] | `footstep` | `#d8d0c0`, alpha 0.7, life 0.4–0.8 s, size 0.5 → ×2.2, burstSpeed 0.6–1.4, burstUp 0.3–0.8, drag 4 |
| `gooPoof` | `smoke` · normal · 1 · 0 · 1 · 0 · [0.05, 0.6] | `footstep` | `#5fc7b0` (the slime's teal), otherwise as `deathPoof` |
| `healGlow` | `star` · additive · 0 · 1 · 1 · 0 · [0.05, 0.3] | `sparkle` | `#bfe58f`, hdr 3, life 0.5–1.0 s, size 0.2–0.35, velocity (0, 1.2, 0), burstSpeed 0.2–0.6 |
| `magicBurst` | `star` · additive · 0 · 1 · 1 · 0 · [0.05, 0.3] | `sparkle` | colours `#8fd0ff` / `#f3cf7a`, hdr 3.5, life 0.4–0.8 s, size 0.25–0.45, burstSpeed 2–5 radial |

*(rev. 5, §27.14 X3: three more presets in the existing pools — `victoryEmbers` (streak),
`victorySparkle` and `levelSparkle` (sparkle) — for the boss's death and the level-up, at the bloom
threshold.)*

Active burst pools on a combat level: `footstep`, `splash`, `sparkle` (existing) + the streak pool
= **4**. `combat_fx.html` prints `particles._poolList.length` after firing every preset and
asserts the growth is exactly 1. Rules: always call `burst(preset, pos, count)` with an explicit
count and **no overrides** on hot paths; ≤ 12 particles per hit, ≤ 24 per death / level-up; reuse
`footstep`, `sparkle`, `splash`.

*(rev. 16, §29: `PARTICLE_PRESETS` spreads in the packages' presets, one module each under
`src/engine/fx/presets/` — `hero.js`, `party.js`, `dragon.js`, `brutes.js`, `swarm.js` (bursts) and
`siege.js` (three emitter presets of the burning village and the festival, no burst). Every burst
copies the pool-key fields of one of the four pools above and sets only per-particle fields, so the
count stays 4: no new pool, no new program. Status bursts and `ctx.burst(…, opts)` overrides are
per-particle too (V5, V9).)*

### 11.4 Feedback tables (`Feel.js`, combat-core)

**Hit-stop** (combat freeze, §4.3):

| Event | Frames |
| --- | --- |
| player melee hit landed | 4 (A3: 7) |
| crit | +2 |
| kill | +4 |
| Whirl Slash hit / Ember Bolt hit | 3 (+ crit / kill bonuses) |
| player hurt | 6 |
| boss hit landed | 5 (+ crit bonus; no kill bonus) |
| boss phase change / boss death | 12 (applied by core, §8) |

A player hit's hit-stop is `min(10, base + crit + kill)` frames (A3 crit kill: 7 + 2 + 4 → 10).
Several hits in one sub-step take the maximum, not the sum. Flat damage causes none.

**Camera shake** `rig.shake(amp, dur)`: hit 0.05/0.12 · crit 0.12/0.2 · finisher 0.08/0.15 ·
player hurt 0.15/0.25 · knockdown 0.25/0.35 · Radiant Nova 0.2/0.3 · boar wall stun 0.3/0.4 · boss
slam 0.45/0.5 · boss roar 0.45/1.2 · boss intro roar 0.25/0.6 · boss death 0.5/0.8. Dodge: none.

**Flash** (`uFlash`): enemy hit (2.2, 2.2, 2.2) a 0.85 for 2 f then a 0.4 for 2 f; wind-up and elite
rim per §7.3 / §7.2; player hurt (2.0, 0.35, 0.3) a 0.7 for 3 f. Player i-frames: `mesh.visible`
blink at 15 Hz. *(rev. 4, §27.10 P2: the boss's hit flash is a white highlight (2.2) of strength
0.6 then 0.3, not a mix — the mix whited the 4 u sprite out; other enemies keep the mix.)*

**Look** — `applyLook(dt)` runs after `weather.update`. At `load()` it stores a baseline copy of
the `postfx.settings` values it touches (`dof.focusRange`, `dof.tiltShift`, `dof.tiltWidth`,
`grade.vignette`, `grade.vignetteColor`, `grade.chromaticAberration`, `grade.exposure`) and each
frame writes `baseline + offsets` (never accumulating). `grade.saturation` is rewritten by
Weather every frame, so its offset is added after `weather.update`.

| State | Offsets |
| --- | --- |
| engaged (eased over 0.8 s) | `dof.focusRange` 6 → 8.5, `dof.tiltShift` 0.42 → 0.30, `dof.tiltWidth` 0.30 → 0.40 |
| player hurt (0.35 s pulse) | `grade.vignette` → 0.85 (at least the baseline + 0.3 *(rev. 15, §27.26 L1)*), `vignetteColor` toward red `#ff3020` |
| HP < 25 % | saturation −0.25, vignette 0.7 (at least the baseline + 0.15 *(rev. 15, §27.26 L1)*) pulsing at 1 Hz, SFX `heartbeat` every 0.9 s |
| perfect dodge (0.6 s) | saturation −0.35, `chromaticAberration` 0.004 |
| boss phase change (1 s) | `chromaticAberration` 0.004 pulse |
| player death | saturation → −1 over 1 s (reset on respawn) |

`renderer.toneMappingExposure` and `lighting.settings.*Mul` are never written by combat.

### 11.5 Named effects (`CombatFx.js`, combat-core; `ctx.fx(name, x, y, z, opts)`)

| Name | Frames / mode | Colour (HDR) | Lifetime |
| --- | --- | --- | --- |
| `slash` | `slash`, flat at y + 0.8 along the facing (`opts.flip` mirrors) | (3.0, 3.0, 2.6) | 4 frames @ 30 fps |
| `slashBig` | `slashBig`, flat | (3.2, 2.8, 2.0) | 4 @ 30 |
| `thrust` | `thrust`, flat | (3.0, 3.0, 2.8) | 3 @ 30 |
| `spin` | `spin`, flat centred on the player | (2.8, 2.6, 2.0) | 4 @ 30, twice |
| `impact` / `crit` | billboard at the hit point (y + 1.0) | (3.5, 3.2, 2.4) / (4.0, 3.2, 1.2) | 4 @ 30 |
| `dust` | billboard at the ground | (1.0, 0.95, 0.85) | 3 @ 20 |
| `stun` | billboard above the head, looping | (3.0, 2.6, 0.8) | while stunned |
| `pillar` | billboard on the player, looping | (2.4, 2.0, 0.9) | 60 f |

Pickups, projectiles and the ember wall use FxQuads handles owned by their modules. The DOM `!`
alert is WorldLabels, not FxQuads.

*Shipped values (§27.1 I1, rev. 4 §27.9 G9):* the arcs and stars are ~40 % dimmer (I1); the
`pillar` is (1.2, 1.05, 0.5) at scale 0.85 with the new option `back: 0.5` (pushed 0.5 u away from
the camera, so it stands behind the player instead of hiding them); level-up sparkles 14; an
`impact` / `crit` star on a target that stands behind the player on screen moves to the target's
head top + 0.4 u, 0.6 u aside, at scale 0.8. *(rev. 5, §27.14 X5: the pillar is (1.05, 0.82,
0.32); the level-up sparkles are `levelSparkle` at y + 1.9.)*

---

## 12. Audio (`AudioSystem.js`, `AudioDirector.js` — fx-audio-input; `CombatMusic.js` — combat-core)

### 12.1 SFX

Listed in a **new** export `COMBAT_SFX_NAMES` (frozen array; `SFX_NAMES` stays exactly today's 8
names, so `sandbox/core.js` and its audio scripts are unaffected), added to `SFX_MIN_INTERVAL`
(30–60 ms each; `hit`, `coin` 30 ms) and the `playSfx` switch, each a seeded synth of ≤ 6 nodes:

`swing, swingHeavy, hit, crit, hurt, dodge, perfect, whirl, bolt, boltHit, nova, drink, guard,
enemyAlert, windup, arrow, arrowHit, hexBurst, slimeHop, batScreech, boarSnort, boarCharge, stun,
enemyDie, bossRoar, slam, rockToss, gateClose, pickup, coin, chestOpen, waystone, levelup,
playerDown, heartbeat`.

Combat plays them through `ctx.sfx(name, x, z, opts)`: pan = clamp(NDC x of the event, −0.8, 0.8),
volume = 1 at ≤ 6 u from the player → 0 at 30 u; pitch jitter ±4 % from `hash2` of the event position and the combat frame counter (not the combat RNG,
never `Math.random`).

### 12.2 Music

```js
export const MUSIC_TRACKS = ['emberfall', 'battle', 'boss'];
audio.startMusic({ fade, track = 'emberfall' })   // additive option; the default reproduces today exactly
audio.musicTrack → string | null
audio.setMusicSection(name)                        // 'A' | 'B'; switches at the next bar; ignored by tracks without it
audio.playStinger(name)                            // 'victory' (4 bars) | 'levelup' (short arpeggio)
audio.playStinger(name, { volume, duck = 0.3 })    // rev. 5 (§27.17 M2): duck 0 ends the playing track
```

- `emberfall` is the existing song; its construction and scheduled event list are unchanged
  (verify by comparing the scheduled notes before / after).
- `battle` "Ashes on the Wind": 132 bpm, D minor, noise taiko in 8ths, staccato low saw bass
  ostinato, harp arpeggio; sections A (8 bars) + B (8 bars) looped.
- `boss` "Heart of Cinders": 140 bpm, C phrygian, sections A (phase 1) and B (phases 2–3).
- New tracks are built lazily on first use, each with its own seeded RNG, after the default song —
  the default song's RNG sequence is untouched.
- **Per-track tempo:** the music instance (`this._music`) carries its own `bpm`; `_scheduleMusic`
  reads `m.bpm` instead of `this.bpm`. The `emberfall` instance gets `m.bpm = this.bpm` (72 by
  default), so its schedule is unchanged; `battle` 132, `boss` 140.
- **Track switch:** `startMusic({ track })` while a *different* track plays no longer returns
  early: it calls the stop path on the current instance (fade = the requested fade) and starts
  the new instance with the same fade-in, so the two overlap (crossfade). Requesting the track
  that already plays is a no-op (today's behaviour). The last requested track is remembered
  (`_musicTrackWanted`) so the unlock / visibility resume (`startMusic()` without arguments) and
  `toggleMusic()` restart that track, not `emberfall`.
- `CombatMusic` rules: engaged ≥ 0.8 s → `battle` (fade 1.2 s); calm for 4 s → `emberfall`
  (fade 2.0 s); boss intro → `boss`; boss phase ≥ 2 → section B; victory → stinger then
  `emberfall` *(rev. 5, §27.17 M2: the stinger with `duck: 0` — the boss track fades out under it —
  and the level track after its last chord, 10 s)*. Nothing starts when the player turned music off (M) or `env.music === false`.
  `Game.setMusic(on)` restarts `this.combat?.musicTrack ?? 'emberfall'`.
- `AudioDirector.combatIntensity` (0..1, default 0 → unchanged): birds × (1 − 0.8·i). Combat sets
  1 while engaged, easing back over 3 s.

*(rev. 16, §29: the sounds of the new kinds, the sky dragon and the swordmaster are
`VQ_SFX_NAMES`, rendered by the lazily imported `VanquishAudio.js`
([audio.md §4.2](../architecture/modules/audio.md#42-vanquish-the-evil-dragons-sound-effects-vq_sfx_names)).
A level's `environment.soundtrack` names the tracks `CombatMusic` plays for exploring, a fight and
a boss (`CombatMusic.tracks`, `soundtrackOf`; the defaults are the three above); a boss phase picks
its section on the boss track — `MUSIC_ROLE_SECTIONS` where the track has them (the `dragon` track
A / B / C by phase), else B from phase 2 (`CombatMusic.setPhase`;
[audio.md §6.2](../architecture/modules/audio.md#62-vanquish-the-evil-dragons-tracks-score_tracks)).)*

---

## 13. UI (`src/engine/ui/`, ui package)

### 13.1 Enabling and layering

```js
ui.enableCombat() → ui.combat   // idempotent; creates the components below; adds root class lu-root--combat
ui.combat = { hud: CombatHUD, boss: BossBar, labels: WorldLabels, announcer: Announcer, death: DeathScreen } | null
UI.useCombatUI({ CombatHUD, BossBar, WorldLabels, Announcer, DeathScreen })   // rev. 5 (§27.14 X8): register the
                                // classes once (UI.js no longer imports them); enableCombat(classes?) also takes them
```

`UI.update` calls `this.combat?.labels.update(dt, camera)` after `prompt.update(camera)`;
`UI.dispose` disposes the combat components. Nothing is created on peaceful levels.

| Component | DOM parent / z | Placement (1600 × 900) | Hidden by |
| --- | --- | --- | --- |
| `CombatHUD` vitals `.lu-vitals` | inside `.lu-hud` (z 2) | top-left under the location plate at a **fixed** place — *(rev. 11)* a `tl` group at (10, 36) art px (42–43 in CJK) under the pixel UI's place plate, whose box always has the two-line height — never moved by region name / subtitle changes or the plate's `is-empty` state, never animated | title, photo; dimmed 55 % under `lu-root--dialog`; dims to 35 % after 5 s calm at full HP / MP |
| `CombatHUD` skill bar `.lu-skills` | `.lu-hud` | bottom-right: 3 skill slots + draught slot, gold counter above (*rev. 11:* a `br` group, [PIXEL_UI.md §5](../specs/PIXEL_UI.md#5-component-recipes)) | title, photo; *(rev. 11)* dimmed to 0.55 in a dialog, hidden (`is-tight`) where the dialogue window would overlap it |
| `CombatHUD` loot feed `.lu-loot` | `.lu-hud` | right edge above the skill bar, pooled rows (8) | title, photo |
| `BossBar` `.lu-bossbar` | `.lu-hud` | bottom-centre; *(rev. 11)* a `bc` group, the bar 334 × 11 art px (narrower on a small screen), the name on a ruby-cornered cartouche, the epithet on its baseline, ember phase gems, a pale chip; while it shows the root has `lu-root--boss` (the legend steps aside) | title, photo, dialog |
| `WorldLabels` `.lu-worldfx` | root child, z 1, inserted **before** the prompt | world-anchored | title, photo, dialog |
| `Announcer` `.lu-announce` | root child, z 3 | *(rev. 11)* a `tc` group: the level card from y 48 (compact) or 78 art px, under a showing area banner (`announce(…, { y })`); own element (never replaces the Banner) | photo |
| `DeathScreen` `.lu-death` | root child, z 7 (shares the world map's slot; the map is force-closed on death) | full screen | — |

### 13.2 APIs

```js
class CombatHUD {
  constructor(hudElement, { anchor /* .lu-loc element */ })
  setVitals({ hp, hpMax, mp, mpMax, sp, spMax, level, xp, xpNext, winded })  // every frame; writes on change
  configureSkills([{ id, label, keys /* createKeycaps input, e.g. 'U/1' */,
                     icon: 'whirl'|'bolt'|'nova'|'draught', unlock? }])
                     // rev. 14 (§27.25 R5): no padKeys, no setDevice / device
  setSkill(i, { cooldown /* 0..1 remaining */, seconds /* int */, locked, affordable })
  setPotions(n, max); setGold(n); setCalm(on)
  loot(text, kind /* 'gold'|'heart'|'mana'|'draught'|'upgrade'|'core' */)
  dispose()
}
class BossBar { show({ name, epithet, phases }); set(hpFrac, phase); hide(); dispose() }
class WorldLabels {
  constructor(root)
  number(x, y, z, text, kind /* 'dmg'|'crit'|'hurt'|'heal'|'mp'|'guard'|'perfect' */)
  bar(slot /* 0..31 */) → { anchor(vec3, offsetY), set(frac, { elite, level, name, pip }), show(), hide() }
                          // pip: true draws only a 4×4 px red diamond (aggroed, undamaged)
  edge(slot /* 0..7 */) → { anchor(vec3, offsetY), set({ windup }), show(), hide() }
                          // off-screen arrow clamped to the viewport border (inset 24 px), pointing at
                          // the anchor; telegraph colour, pulsing while windup is true
  alert(vec3, offsetY)          // '!' for 0.8 s following the anchor (pool 8)
  reticle(vec3 | null, offsetY)
  update(dt, camera)            // one camera.updateMatrixWorld(); cached viewport (ResizeObserver)
  clear(); dispose()
}
class Announcer { announce(title, sub = '', { duration = 2.4, kind = 'level' /* | 'results' */ } = {}) → Promise }  // queued
                // 'results': the M-window results card (rev. 11), stays for `duration`
class DeathScreen {
  show({ title, subtitle = '', prompt, armDelay = 1.0 }) → Promise<'key'|'pointer'|undefined>
  hide(); get visible
}
// additive: CombatHUD.refuse(i), Announcer.clear() (§27.1 I8); rev. 4 (§27.9 G13):
// CombatHUD.onSlotPress = (i) => …   // skill slots catch the pointer; combat presses the slot's action
// Announcer.announce(title, sub, { …, compact: true })   // the card higher on the screen (a level-up mid-fight)
// WorldLabels.number(…) stacks numbers spawned at the same anchor within 0.52 s
//   (one line up, alternating 18 px left / right)
// rev. 18 (§27.27 W1–W4): a word (Guard, Perfect!) never overlaps another label — a stacked word
//   one line up over the middle, every word at the nearest clear height; a number moves off a word
//   in its way; the same word at the same anchor within 0.52 s of a live one is merged (no label,
//   no pool slot); each label's motion counts from its spawn (a late frame shows it at its age)
// rev. 5 (§27.14 X6 / X7): WorldLabels.setPanels(list) — the HUD panels labels keep out of;
// DeathScreen.prime({ title, subtitle, prompt }) + getter primed; HUD.locationElement / helpElement,
// CombatHUD.skillsElement
// rev. 11 (§27.23, the pixel UI and languages; all additive):
// CombatHUD.configureSkills([{ …, unlock }])   // the level a locked slot opens at ("Lv N" plate)
// CombatHUD.setSkill(i, { …, left })           // exact seconds left: one decimal under a second
// anchorGroup(el, at, x, y, w, h, sc)          // CombatHUD.js export: anchor a kept element as a pixel-UI group, then fit it
// Announcer.announce(title, sub, { …, y })     // the card's top in art px, a number or a function read when it shows
// WorldLabels.setPanels([{ el, shown, box }])  // PanelSpec.box: a keep-out box of its own (the area banner's card)
// BossBar: the root class lu-root--boss from show() until 600 ms after hide()
// WorldLabels.setPanels([{ el, shown, merge: false }])  // PanelSpec.merge false: a keep-out zone never merged (the boss bar)
// Announcer: the root class lu-root--results while a 'results' card shows (the legend stays aside)
// CombatSystem: shopOffers() rows gain label, gainLabel (the shown words; name / gain stay English);
//   wareLabel(item), displayName(enemy), upgradeText(what) — the shown name / sentence in the page's language
//   (a ware of SHOP_WARES by its id; any other ware and a named group's name as a term: term(name))
// Waystones.js: Checkpoint.place ('camp' | 'start' for the spawn point), Checkpoint.unnamed (a waystone with
//   no name), placeName(cp) — the shown place name: term(name), t('game.default.waystone') when unnamed
// the combat legend rows ({ keys, label, id }) carry a stable id; their labels arrive translated
```

- **Performance rules:** pooled elements only (numbers 40, bars 32, alerts 8, loot rows 8); write
  `translate3d` only when the rounded pixel changes; bars fill with `transform: scaleX(...)` and a
  lagging second fill; no layout reads in the frame loop; no `void offsetWidth` per hit; CSS
  animations restarted by toggling between two identical keyframe names; `will-change` set up
  front; no `filter` / `backdrop-filter` on animated layers.
*(Revision 11, §27.23: the look of the bullets below is superseded by the pixel UI after mockup G —
the sizes, faces and recipes are in [PIXEL_UI.md §5](../specs/PIXEL_UI.md#5-component-recipes), the
components in [ui.md §10](../architecture/modules/ui.md#10-combat-ui-combat-levels-only). Numbers
are set in the type roles (`big`, a crit in Jersey 10 at twice the half-size font pixel, the words
Guard / Perfect! translated in `name`) with G's eight-way outline and move in whole art pixels;
the bars, pips, alert, reticle and edge arrows are pixel art at the UI root's `--px`; the vitals,
slots, boss bar and death screen are G's. The performance rules, the behaviour and the data stay as
written.)*

- **Damage numbers:** Pixelify Sans 400 (no new font weight), 4-way 1 px dark text-shadow outline,
  rise ~24 px and fade over 0.8 s (CSS, wall clock); seeded ±12 px scatter (own `RNG(0x6d6e)`).
  Colours: `dmg` cream `#f3ead7`; `crit` gold `#f3cf7a`, ×1.5 size with a pop; `hurt` `#f08a6a`;
  `heal` `#bfe58f`; `mp` `#8fd0ff`; `guard` `#b8b2a6` (text `Guard`); `perfect` gold (text `Perfect!`).
  *(rev. 4, §27.9 G13: a 2 px 8-way outline plus a drop shadow; combat spawns enemy numbers at
  `labelY` + 0.4 u, elites + 0.3, above the bar.)*
- **Enemy bars:** pixel-art 34 × 4 px scaled by `--lu-px`; shown when damaged (4 s after the last
  hit, then fade), locked, or elite (within 20 u); gold frame + name for elites.
- **Aggro pips (occlusion cue):** every aggroed enemy within 16 u that is not showing a bar shows
  its bar slot in `pip` mode. DOM labels are not depth-occluded, so enemies behind roofs, crowns
  or the ridge stay locatable. Bars and pips share the 32-slot pool, nearest first.
- **Edge arrows:** core assigns the 8 `edge` slots to the nearest aggroed enemies within 20 u that
  are off-screen (`ctx.onScreen` false), `windup: true` while that enemy telegraphs.
- **Vitals:** `Lv N` in Cinzel; HP bar `#f08a6a` → crimson, MP `#8fd0ff` → `#4f7fd8`, thin SP bar
  `--lu-gold-hi` (flashes when winded), thin gold XP track; numbers in Pixelify.
- **Skill slots:** `.lu-panel--simple`, keycaps from `createKeycaps`, cooldown veil with `scaleY`,
  integer seconds via `nodeValue` only when the integer changes; greyed when locked / unaffordable.
- **Reticle:** pixel-art SVG (char-map like the prompt bubble), gold diamond corners,
  `shape-rendering: crispEdges`.
- **DeathScreen:** TitleScreen-like (vignette gradient, Cinzel gold title, divider, blinking
  prompt); input via a window capture-phase keydown with `stopPropagation` and a pointer press
  (*rev. 14:* no gamepad polling); `armDelay` before accepting.

### 13.3 Other UI additions

- `HUD` `KEY_LABELS`: `Mouse0 → 'LMB'`, `Mouse1 → 'MMB'`, `Mouse2 → 'RMB'`.
- `Minimap` / `WorldMap` state: optional `enemies: {x, z}[]` drawn as red `#e0674f` dots (no
  allocation per frame); `MARKER_COLORS` gains `waystone` `#7fe3ff`, `chest` `#e8cf8a`, `boss`
  `#e0674f`. `WorldMap.setMap(map, { ..., combat: true })` shows extra legend rows (Enemy,
  Waystone, Chest) — without the flag the legend is today's. Markers are read from
  `state.markers` every draw, so combat may push into that array at runtime.
- **Chest discovery (combat-core):** a chest's minimap marker appears only once it is discovered
  — the player within 8 u, or within 12 u with `los` — or opened (checked every 0.25 s; event
  `chestFound`). Waystone and boss markers are always shown. Secret and branch-reward chests are
  not spoiled by the map.
- `TitleScreen.show({ ..., destinations, current })`: optional `destinations: [{ value, label }]`
  draws a `◂ label ▸` row under the prompt (*rev. 11:* the pixel title's chooser — a plate with ◀ ▶
  and the key hint; [ui.md §5](../architecture/modules/ui.md#5-titlescreen)).
  - **Cycling:** only ArrowLeft / ArrowRight and clicks on the `◂` / `▸`
    glyphs (which stop propagation) change the selection. **A / D do not cycle** (they are the
    first keys many players press).
  - While the selection differs from `current`, the prompt reads `Enter — Travel to <label>`
    (*rev. 11:* the keycaps and `t('title.travelTo', { label })`; *rev. 14:* the Enter keycap
    alone).
    Only confirm (Enter, Space, or a click on the label) resolves with the new destination.
    Any other key or click first resets the selection to `current` and dismisses as today.
  - Getter `title.destination` → the selected `value` at resolve time. Without `destinations`
    the title is unchanged (no row, no new key handling).

### 13.4 Level selection wiring (combat-core)

- `src/game/levels.js`: `export const SHIPPED_LEVELS = [{ value: 'emberfall', label: 'Emberfall' },
  { value: 'cinderwatch-pass', label: 'Cinderwatch Pass' }, { value: 'starfall-vale', label: 'Starfall Vale' },
  { value: 'gildhaven', label: 'Gildhaven' }, { value: 'brightwater-crossing', label: 'Brightwater Crossing' },
  { value: 'sample-hamlet', label: 'Willowmere' }]` (Gildhaven added 2026-10-02).
- `Game.showTitle` passes `destinations: SHIPPED_LEVELS, current: <slug>` only when `source`
  is `levels/<slug>.json` and the slug is in the list (not for `local:` levels). When the title
  resolves with `destination !== current` (which only a confirm on a changed selection can
  produce, §13.3), the page navigates to `?level=<destination>` (keeping other query parameters
  except `autostart`).
- `src/main.js` error screen: a third link "Play Cinderwatch Pass".

---

## 14. Level data

### 14.1 Catalog (`src/engine/level/ObjectCatalog.js`, foundation)

```js
export const ENEMY_KINDS = ['slime', 'goblin', 'archer', 'shaman', 'bat', 'boar', 'dummy', 'golem'];
export const ENEMY_INFO = Object.freeze({   // node-safe traits for editor + generators
  slime:  { label: 'Moss Slime',     flier: false, boss: false, passive: false, humanoid: false },
  goblin: { label: 'Bramble Goblin', flier: false, boss: false, passive: false, humanoid: true },
  archer: { label: 'Thorn Archer',   flier: false, boss: false, passive: false, humanoid: true },
  shaman: { label: 'Hex Shaman',     flier: false, boss: false, passive: false, humanoid: true },
  bat:    { label: 'Cinder Bat',     flier: true,  boss: false, passive: false, humanoid: false },
  boar:   { label: 'Ironhide Boar',  flier: false, boss: false, passive: false, humanoid: false },
  dummy:  { label: 'Straw Dummy',    flier: false, boss: false, passive: true,  humanoid: false },
  golem:  { label: 'Cinderheart (boss)', flier: false, boss: true, passive: false, humanoid: false },
});
export const CHEST_UPGRADES = ['none', 'maxHp', 'maxMp', 'attack'];
// OBJECT_CATEGORIES gains 'Combat' (appended last)
// NPC_SCRIPTS gains 'drillmaster' (appended)
```

Appended at the **end** of `OBJECT_TYPES` (after `region`), in this order:

```js
enemy: {
  label: 'Enemy group', category: 'Combat', placement: 'point', kind: 'actor', combat: true,
  glyph: '⚔', color: '#e0674f', radius: 0.45,
  help: 'A group of hostile creatures that turns combat on for the level. The boss (Cinderheart) needs an arena and a gate.',
  defaults: { kind: 'slime', count: 3, radius: 3, level: 1, elite: false, name: '' },
  fields: [
    { key: 'kind', label: 'Kind', type: 'select', options: ENEMY_KINDS.map((k) => ({ value: k, label: ENEMY_INFO[k].label })) },
    { key: 'count', label: 'Count', type: 'int', min: 1, max: 8 },
    { key: 'radius', label: 'Home radius', type: 'number', min: 0.5, max: 12, step: 0.1 },
    { key: 'level', label: 'Level', type: 'int', min: 1, max: 10 },
    { key: 'elite', label: 'Elite', type: 'bool' },
    { key: 'name', label: 'Name plate (optional)', type: 'text' },
  ],
},
chest: {
  label: 'Treasure chest', category: 'Combat', placement: 'point', kind: 'prop', combat: true,
  glyph: '▣', color: '#e8cf8a', radius: 0.5, rotatable: true,
  help: 'Opened with Space on a combat level; its contents pop out as pickups. On a peaceful level it is only examined.',
  defaults: { rotation: 0, gold: 20, potions: 0, upgrade: 'none' },
  fields: [ROT,
    { key: 'gold', label: 'Gold', type: 'int', min: 0, max: 500 },
    { key: 'potions', label: 'Healing Draughts', type: 'int', min: 0, max: 5 },
    { key: 'upgrade', label: 'Upgrade', type: 'select', options: CHEST_UPGRADES }],
    // rev. 4 (§27.10 P3): options are { value, label } — None / Max HP +20 / Max MP +10 / Attack +3;
    // the stored values stay the CHEST_UPGRADES strings
},
waystone: {
  label: 'Waystone (checkpoint)', category: 'Combat', placement: 'point', kind: 'prop', combat: true,
  glyph: '◆', color: '#7fe3ff', radius: 0.6,
  help: 'Walk close to attune (respawn point); Space to rest (heal, enemies return).',
  defaults: { name: 'Waystone' },
  fields: [{ key: 'name', label: 'Name', type: 'text' }],
},
```

**Optional `enemy` fields** — never in `defaults`, never written unless set, all **relative** to
the object's `x, z` (so `shiftLevelContent` and editor moves need no change):

| Field | Shape | Meaning |
| --- | --- | --- |
| `spotOffsets` | `[[dx, dz], …]` | exact start spots (first ones), like critters |
| `area` | `{ minX, maxX, minZ, maxZ }` | scatter rect instead of the radius square |
| `seed` | int | scatter seed (default `hashString('enemy:' + id)`) |
| `arena` | `{ minX, maxX, minZ, maxZ }` | boss arena rect (required for `golem`) |
| `gate` | `[dx0, dz0, dx1, dz1]` | boss gate segment on the arena boundary (required for `golem`) |

**Helpers:**

```js
export function enemyStartPoints(g, isWalkable = null) → [number, number][]
//   The critterStartPoints algorithm, copied (not refactored): count clamped 0–8 (golem: 1),
//   spotOffsets first, then a seeded scatter over area or the radius square with 6 tries onto
//   isWalkable; RNG = new RNG((Number.isFinite(g.seed) ? g.seed : hashString('enemy:' + (g.id ?? g.kind))) >>> 0).
//   Used by the game, the editor's 2D / 3D previews and both generators (fliers: callers pass an
//   isWalkable that also accepts water).
export function isCombatType(type); export function levelHasCombat(level);   // §3
// objectBounds: case 'enemy' → half extents = radius (like critters)
```

Byte stability: no existing default changes; new objects follow `createObject`'s key order (id,
type, x, z, defaults, overrides); generators pin it with `canonicalObject`.

*(rev. 16, §29: `ENEMY_KINDS` holds 15 kinds — the 8 above, then `drakeborn`, `ashhound`,
`wyrmcaller`, `kobold`, `whelp`, `emberimp`, `dragon` — and `ENEMY_INFO` gains the flag
`setpiece: true` on those seven (`dragon`: `label: 'Vorthrax (boss)'`, `boss: true`; `emberimp`:
`flier: true`). `arena` and `gate` are required for every boss kind (`golem`, `dragon`), and
`enemyStartPoints` clamps any boss group's count to 1. Two more optional `enemy` fields, absent by
default: `besiege` — `[x, z]` or `[x, z, r]`, **world** coordinates, the house an idle group
attacks (no inspector field; V4) — and `swarm` (bool, an inspector field: the group wakes and
rushes the party, V4). The `skyDragon` type (`combat: true`, `setpiece: true`, a rect) places a
sky dragon (§29.2). Field details: [OBJECT_CATALOG.md](../specs/OBJECT_CATALOG.md).)*

### 14.2 Why exactly these three types

- `enemy` — without it there is no content; one object is a whole pack (count, radius, level).
- `waystone` — the checkpoint must be a visible, placed, interactable landmark with a collider.
- `chest` — authored rewards (gold, draughts, upgrades) drive exploration and progression.
- No gate / trigger / spawner types: the boss's `arena` + `gate` fields cover the only use.

### 14.3 Props (`CombatProps.js`, `Props.js`, `ObjectBuilder.js`, `LevelMap.js` — level)

| Prop | `PropFactory` method | Look | Collider | Interact | Dynamic parts / controls |
| --- | --- | --- | --- | --- | --- |
| chest | `f.chest(x, y, z, { rotation, id })` | ~0.9 × 0.6 × 0.6 u iron-banded wooden chest; rotation 0 = front facing +Z | circle r 0.45 | `{ position: front 0.8 u, radius 1.2, id }` | lid (`userData.dynamic`), `controls = { open(), opened }` (0.4 s lid animation in `update`) |
| waystone | `f.waystone(x, y, z, { id })` | ~2.2 u rune pillar on a stepped base; floating crystal above | circle r 0.5 | `{ position: stone, radius 1.5, id }` | crystal bobs and turns (`userData.dynamic`, `update`); emissive cyan crystal with a **per-instance** material (never shared, so attuning one stone does not light the others), registered through `emissives` as `{ material, day: 0.9, night: 1.6 }` — `World._registerEmissive` defaults `day` to 0, which would make the crystal dark at Cinderwatch's 16.8 h; additive glow card (`createGlowMaterial`) that reads in daylight; `controls = { setAttuned(on) }` (changes that material's `emissive` colour `#3a8fb0` → `#7fe3ff`, not `emissiveIntensity`) |

- **No light descriptors** (bloom only). Both use existing texture / material programs where
  possible (Lambert props, the flame glow card). The tour script screenshots an attuned and an
  unattuned waystone at 16.8 h to confirm the difference is visible by day.
- `ObjectBuilder.build` gains `case 'chest'` and `case 'waystone'` returning the usual
  `BuiltObject` with `interact` and `propResult` (holding `controls`), and an explicit
  `case 'enemy'` that builds nothing (enemies are spawned by combat; the case documents it).
- `LevelMap` draws a gold square for chests and a cyan diamond for waystones.
- Emberfall / Hamlet / Brightwater contain neither, so their builds are unchanged.

---

## 15. Demo level: Cinderwatch Pass

### 15.1 Identity

| Field | Value |
| --- | --- |
| file / slug | `public/levels/cinderwatch-pass.json`, `cinderwatch-pass` |
| `name` (frozen — seeds the terrain noise) | `Cinderwatch Pass` |
| `subtitle` | `Where the Old Fires Wake` |
| size | 96 × 120 (x 0–96, z 0–120; z = 0 is north / up-screen) |
| spawn | `{ x: 48.5, z: 113.5, facing: 'up' }` |
| generator | `tools/make-cinderwatch-pass.mjs` (+ `tools/lib/levelgen.mjs`) |
| environment | `timeOfDay 16.8`, **`clock: false`** (a 20-minute run would otherwise reach night after ~5.5 min; T still cycles the hour by hand), weather clear, border forest, outerScenery, godRays, dust, music; `camera { distance: 28, pitch: 34 }`; `highGround { minY: 3.4, pitch: 38 }`; `title { title: 'CINDERWATCH PASS', subtitle: 'Where the Old Fires Wake', prompt: 'Press any key', credit: 'A Luminati 2.5D action demo · three.js' }`; `titleCamera { x: 48, z: 64, y: 0.6, driftX: 4, driftZ: 3, distance: 44 }` *(rev. 4, §27.10
P4: `{ x: 78, z: 52, y: 1, driftX: 4, driftZ: 2, distance: 34 }`, over the Hollow Mire; §27.7 L4
adds `fogScale: 0.7` and `scenery.southGap: 8`)*; `godRayAreas` (glade, caldera); `foliage` flower areas (camp, glade) and shrub areas (ruins, mire edges); `forest.areas` (pine north of z 44, oak / birch south); `scenery.southGap`; **no `combat` key** (auto) |

Progress runs south → north (up-screen), so the camera always looks ahead of the player.

### 15.2 Zones

| Zone | Rect (x; z) | Ground level | Terrain and features |
| --- | --- | --- | --- |
| Waystone Camp (safe) | 30–66; 99–117 | 2 | grass `g`, dirt paths `.`, cobble square `c` around the campfire; lodge (house) at (47.5, 102.5); market stall (58.5, 104.5); 3 training dummies; palisade fence along z 98.5 from x 31 to 45 and 52 to 65 (gate x 45–52); hedge / fence corner hiding the secret chest (NE) |
| Mossy Glade | 8–88; 82–98 | 2–3 | `f` / `g` / `G` meadow; a brook (`w` / `~`, z 93–94, x 10–86) crossed by 2 bridges (x ≈ 28.5 and 48.5); flowers, petals, birds, god rays |
| The Crossroads | 38–58; 72–82 | 3 | `.` / `c` junction; waystone, signpost, lamppost, Pip |
| Bramble Ruins (west branch) | 4–42; 44–72 | base 4; archer ledges 6 (x 8–24, z 44–58) | `m` / `d` / `k` ruin floors; ruined keep (stone house) at (30.5, 50.5); goblin campfire; stairs (2 levels) from the base to the ledges; leaves |
| Cinder Ridge | 42–54; 44–72 | 9–10 (blocked `x` / `T` top) | impassable spine separating the branches; a pocket at level 6 on its west flank (x 40–44, z 57–63) reached by a stair flight from the Ruins, holding `chest_ridge` |
| Hollow Mire (east branch) | 54–92; 44–72 | 1–2 | `G` / `m` banks, still ponds `o`, ≥ 3 bridges as boardwalks, an islet (x 74–81, z 55–62) reachable only by a bridge; waterfall from the quarry lip at (79.5, 44.5) into a plunge pool `p` (the east Mire is an optional loop off the main route); mist, fireflies, teal light |
| Cinder Quarry | 4–92; 26–44 | lip 5 (z 37–44), upper terrace 6 (z 26–37) | `m` / `d` / `s` quarry floor, flat E–W runs ≥ 12 u, rock pillars (`rock` objects) as boar stun targets; the Ruins open onto the lip (1-level step); a 3-level stair flight (level 2 → 5, facing north) from the Mire at **x 56–59, z 44–47**, at the foot of Cinder Ridge's east flank; waystone, Odo, campfire; dust |
| The Caldera (boss) | 30–66; 4–26 | arena 8 (flat, x 36.5–60.5, z 8–23); rim 11 (N / E / W, blocked) | `k` / `c` stone floor with dark `m` patches; a 2-level stair flight from the upper terrace (6) to the arena at the gate (x 46–51, z 23–25); 4 brazier campfires; embers, smoke, god rays; **nothing tall south of the arena** |
| Border | outside the zones | — | `T` ring with deep-forest blobs (like Starfall), open meadow south of the camp (`scenery.southGap`) |

*Shipped zones (§27.7 L2, rev. 4 §27.10 P5):* the glade brook uses the custom char `e` and
meanders ±1.5 u (straight on rows 93–94 only under its two bridges) between sand and reed banks;
the Ruins gain a **north rampart** (row z 44, x 3–31, blocked, level 8–9), so the archer ledge is
z 45–57 and the ledge archers and the quarry's west pack cannot see each other; Cinder Ridge is
blocked rock 4–11 — one wandering shelf per flank (Ruins side 6, Mire side 4, lip end 7,
crossroads end 5) under a broken crest of 9–11, no pines north of z 51; the Mire → quarry stair is
x 56–58 on rows z 44–46; the quarry has the dressed-stone char `q` (cut faces at x 4–21 and 74–91
on rows 26–28, stacked blocks on the lip), a spoil heap one level up and no scatter under the
caldera's south cliff; the caldera keeps embers only (the brazier campfires make their own smoke).

### 15.3 Combat objects (explicit ids)

**Enemy groups** (54 hostile + boss + 3 dummies; *rev. 12, §27.24 Q2:* counts and levels for the
player with three companions):

| id | kind | count | level | x, z | radius | extra |
| --- | --- | --- | --- | --- | --- | --- |
| `dummies` | dummy | 3 | 1 | 40.5, 106.5 | 2 | `spotOffsets [[-2.5,0],[0,0],[2.5,0]]` |
| `glade_slimes_w` | slime | 4 | 2 | 26.5, 90.5 | 3 | |
| `glade_slimes_n` | slime | 5 | 2 | 40.5, 87.5 | 3.5 | |
| `glade_slimes_e` | slime | 4 | 2 | 70.5, 90.5 | 3 | |
| `glade_goblins` | goblin | 3 | 2 | 60.5, 86.5 | 2.5 | |
| `ruins_gate_goblins` | goblin | 3 | 7 | 30.5, 69.5 | 2.5 | |
| `ruins_slimes` | slime | 2 | 7 | 36.5, 62.5 | 2 | |
| `ruins_court` | goblin | 3 | 8 | 25.5, 58.5 | 2.5 | |
| `ruins_shaman` | shaman | 1 | 8 | 21.5, 60.5 | 1.5 | |
| `ruins_archers_w` | archer | 2 | 7 | 12.5, 54.5 | 2 | on the level-6 ledge |
| `ruins_archers_n` | archer | 2 | 8 | 19.5, 47.5 | 2 | on the level-6 ledge |
| `mire_bats_s` | bat | 3 | 6 | 66.5, 69.5 | 3 | |
| `mire_slimes` | slime | 3 | 6 | 61.5, 61.5 | 2.5 | |
| `mire_bats_islet` | bat | 3 | 7 | 77.5, 58.5 | 3 | |
| `mire_bats_n` | bat | 3 | 7 | 69.5, 50.5 | 3 | |
| `mire_shaman` | shaman | 1 | 7 | 84.5, 65.5 | 1.5 | |
| `mire_goblins` | goblin | 2 | 7 | 60.5, 53.5 | 2.5 | guards the foot of the Mire → quarry stair |
| `quarry_boar_w` | boar | 1 | 8 | 20.5, 40.5 | 1.5 | |
| `quarry_boar_e` | boar | 1 | 8 | 76.5, 40.5 | 1.5 | |
| `quarry_boar_elite` | boar | 1 | 8 | 55.5, 32.5 | 1.5 | `elite: true`, `name: 'Old Ironhide'`; on the terrace east of the arena stair, ≥ 6 u clear of the arena (rule 17) |
| `quarry_goblins` | goblin | 3 | 8 | 28.5, 31.5 | 2.5 | |
| `quarry_archers` | archer | 2 | 8 | 68.5, 30.5 | 2 | on the terrace (level 6) above the lip (level 5) |
| `quarry_bats` | bat | 2 | 8 | 34.5, 34.5 | 2.5 | |
| `cinderheart` | golem | 1 | 6 | 48.5, 14.5 | 1 | `name: 'Cinderheart'`, `arena { minX: -12, maxX: 12, minZ: -6.5, maxZ: 8.5 }`, `gate [-2.5, 8.5, 2.5, 8.5]` |

*(rev. 12, §27.24 Q2: the solo table before it had 49 hostile foes — the glade's slimes 3 / 4 / 3
and goblins 2 at Lv 1, the Ruins at Lv 2–3 with two court goblins, the Mire at Lv 2–3, the quarry
at Lv 4. The glade is fought by three (Rook and Ilse join at the camp), the rest by four (Sela at
the Crossroads); the Ruins stay the harder branch (Lv 7–8), the Mire the gentler (Lv 6–7). Ids,
kinds, positions and radii are unchanged; Cinderheart's level stays 6 (display only), its HP is
5200, §7.1.)*

**Waystones:** `waystone_camp` (53.5, 107.5) `Camp Waystone`; `waystone_crossroads` (48.5, 77.5)
`Crossroads Waystone`; `waystone_quarry` (48.5, 42.5) `Quarry Waystone`.

**Chests:** `chest_camp_secret` (63.5, 101.5) gold 40 · `chest_glade` (15.5, 86.5) gold 20,
potions 1 · `chest_ruins_ledge` (10.5, 50.5) upgrade `attack` · `chest_ridge` (42.5, 60.5)
gold 30, potions 1 · `chest_mire_islet` (78.5, 60.5) upgrade `maxHp` · `chest_quarry` (84.5, 30.5)
gold 30, potions 1, upgrade `maxMp`.

Branch balance: the Ruins give ATK +3 (ledge chest) + the ridge pocket's gold and draught, ≈ 189
XP; the Mire gives max HP +20 (islet chest), ≈ 189 XP (with `mire_goblins`); both reach the
quarry chest's max MP +10. *(rev. 12, §27.24 Q2: the Ruins give 395 XP, the Mire 321 — the
Ruins are the harder branch.)*

**NPCs:** `maren` "Captain Maren" (swordsman, post, `script: 'drillmaster'`, (43.5, 109.5), 2
fallback pages; post-victory pages from the script, §6.12) · `bram` "Bram" (merchant, post,
`action: 'shop'`, `item: 'Healing Draught'`, at the stall) · `ilse` "Sister Ilse" (cleric,
wander, (50.5, 111.5), 3 pages on waystones) · `pip` "Pip" (hunter, post, (51.5, 75.5), 3 pages
naming what each branch offers: "west, the ruins — archers on the walls, and a blade-smith's
cache on the ledge; east, the mire — bats over the water, and something that hardens the heart
on the islet") · `odo` "Odo" (guard, post, (44.5, 42.5), 3 pages: bait the charge into a
brazier; roll *through* the rings, toward it; the magma burns while you stand in it).
*(additive, 2026-10-08 — the party demo, [PARTY.md §9](../specs/PARTY.md#9-the-demo-the-companions-of-cinderwatch-pass):)*
`sela` "Sela" (guard with `spec` overrides — bare-headed, the spear —, post, (50.8, 78.1) by the
Crossroads Waystone, a `talk` script: she joins the party, `party join sela as warden balanced`)
and two background story events, `ev_sela_lip` (the quarry lip, x 3–93, z 37–44: *Guard Me*) and
`ev_sela_caldera` (the caldera stair, x 45.5–51.5, z 23.2–27: *Support*), both `if: party:sela`,
`once`. The level thereby has a story (`levelHasStory`: the story runtime, the journal key B);
the fixed-step bot's digest is unchanged.
*(rev. 12, §27.24 Q1 — three companions, the party the enemies are balanced for:)* `ilse` "Sister
Ilse" is now `post`, facing down, `title: 'Keeper of the Waystones'`, with a `talk` script: her
three pages on waystones, then an offer, `party join ilse as mystic support` (the party's healer:
the cleric's staff makes her a mystic); her 3 `dialogue` pages stay as the plain fallback. `rook`
"Rook" is new (hunter with `spec` overrides — an ember-red hood with a gold feather tuft, a
leather tunic, Sela's short charcoal cape —, post, facing right, (40.5, 112.5) south of the
sparring yard, `title: 'Scout of the Cinderwatch'`, 2 fallback pages, a `talk` script:
`party join rook as ranger balanced` — his bow makes him a ranger). Both talk scripts follow
Sela's: as a member *Tactics…* (`party menu`), *Part ways* (asked twice: `party leave`, `home`)
and *Lead on*; a full party (`if party >= 3`) hears no offer — Sela's included. Sela's join line
has two forms (`if party = 1`: "Then it's the two of us…", else "Then the watch marches with
you…"). Two more background events: `ev_rook_ruins` (the Bramble Ruins inside their outer wall,
x 4–41, z 44–71.5, `if: party:rook`: a bark and `party rule rook hunter`, *Hunt Casters*) and
`ev_ilse_caldera` (the caldera stair, `if: party:ilse`: a bark); `ev_sela_caldera` now runs
`if: party:sela and not party:ilse` (Sela turns to *Support* only when Ilse is not there to heal).
The level has 7 villagers, 4 events and 283 objects; Ilse, Rook and Sela fill the party (at most 3
companions, PARTY.md).

**Light descriptors — exactly 12 (static mode):** `campfire_camp` (47.5, 109.5),
`lamppost_camp_w` (43.5, 103.5), `lamppost_camp_e` (55.5, 112.5), `lamppost_crossroads`
(45.5, 75.5), `campfire_ruins` (28.5, 63.5), `torch_keep` (wallTorch on the keep's south wall),
`light_mire` (71.5, 63.5, colour `#6fe0d0`, nightOnly false), `campfire_quarry` (52.5, 41.5),
`brazier_nw` (38.5, 9.5), `brazier_ne` (58.5, 9.5), `brazier_sw` (38.5, 21.5), `brazier_se`
(58.5, 21.5) (campfires).

**Other:** emitters — petals and leaves (glade), fireflies (camp), leaves (ruins), mist + fireflies
(mire), dust (quarry), embers + smoke (caldera); critters — chickens ×4 and a cat in the camp,
birds ×3 in the glade; signposts at the camp gate, the crossroads and the quarry stair; the
waterfall `fall_mire`; bridges (2 brook, ≥ 3 mire).

**Regions** (explicit ids, smallest first — first match wins): `region_caldera` "The Caldera"
(x 30–66, z 4–27, no banner) · `region_camp` "Waystone Camp" · `region_crossroads` "The
Crossroads" · `region_ridge` "Cinder Ridge" · `region_glade` "Mossy Glade" · `region_ruins`
"Bramble Ruins" · `region_mire` "Hollow Mire" · `region_quarry` "Cinder Quarry" · `region_pass`
"Cinderwatch Pass" (whole map). Banners on camp, glade, ruins, mire and quarry, each naming the
danger (e.g. `Slimes and goblins · Lv 1`). *(rev. 12, §27.24 Q2 / Q3: `Slimes and goblins · Lv 2`,
`Goblins, archers and a shaman · Lv 7–8`, `Bats, slimes and a shaman · Lv 6–7`,
`Ironhide boars and archers · Lv 8`; the camp's `Straw dummies and a warm fire · Safe` is
unchanged. Rule 16 checks each level range against the packs.)*

XP pacing (§6.1, per-enemy XP rounded): the glade gives 84 XP (→ Lv 2), either branch 189
(273 cumulative → Lv 3), the quarry 370 (643 → Lv 5, Radiant Nova learned on the way at 295);
doing both branches gives 832, still Lv 5. The player meets Cinderheart at Lv 5 either way. The
fight's length is checked by the greedy run of §8.3 (target ≈ 90–120 s for a real player).
*(rev. 12, §27.24 Q2: the whole glade gives 149 XP (→ Lv 3), the Ruins 395 (544 → Lv 4) or the
Mire 321 (470 → Lv 4), the quarry 581 (1125 / 1051 → Lv 6); both branches 1446, still Lv 6;
Cinderheart 400. The player meets Cinderheart at Lv 6 either way. The play-through bot on the
Ruins route — the glade's north and west packs only — is Lv 2 after the glade, Lv 4 after the
branch, Lv 6 after the quarry, and ends at Lv 6 with 483 XP into it.)*

**Positions** are the design; the generator may move a combat object, NPC or chest by **≤ 3 u**
only when a validation rule requires it (and prints the move). Anything larger goes back to the
lead.

*Shipped moves (§27.7 L1, rev. 4 §27.10 P6):* `glade_slimes_n` (38.5, 88.5) and
`quarry_boar_elite` (56.5, 32.5), radius 1, `spotOffsets [[0, 0]]` (rule 5, the waystone-rest
test); `ruins_archers_n` (19.5, 48.5) (rule 14); the braziers z 10.5 / 20.5 (rule 9); `fall_mire`
(79.5, 44) (rule 13). `light_mire` stands at (72.3, 63.6), colour `#4fc4dc`, intensity 4.5, range
9, 2.4 u up, flicker 0.35, `nightOnly: false`, over a mossy standing stone with a small teal
`fireflies` wisp emitter shown day and night; the caldera's emitters are embers only.
*(rev. 5, §27.15 K4 / K6, §27.19 W4: `ruins_archers_n` (19.5, 49.5) (rule 20); the lodge (46.5,
104.75), 4 × 3 without a chimney, `lamppost_camp_w` (43, 105.5), `campfire_camp` (47.5, 110), the
keep (30.5, 53) 5 × 3.5 with `torch_keep` (29, 54.87) (rule 13); two more teal `fireflies` emitters
on the marsh light; Bram and Odo run the `shopkeeper` script.)*

### 15.4 Generator structure (`tools/make-cinderwatch-pass.mjs`)

- Arguments: `--out=<file>`, `--check` (write nothing; exit 1 unless the output matches the file
  byte for byte), `--force` (write even if validation fails, still exit 1), `--ascii`, `--quiet`.
- `tools/lib/levelgen.mjs` holds **copies** of Starfall's helpers, parametrised by a grid object:
  grid arrays (tiles, levels, zone, locked, pathMask), `set / rect / blob / polyline / smoothSteps /
  wob`, `path_`, `flight`, `pad`, `border`, `add / reserve / collidersOf / blockedAt / keepClear`,
  the quarter-unit walk BFS and route Dijkstra, the crown / roof occlusion model,
  `normalizedChanges`, `canonicalObject`. `collidersOf` has `chest` (circle r 0.45) and
  `waystone` (circle r 0.5) cases. **Starfall is not refactored onto it** in this change.
- Passes: relief → water → paths → stairs → ground → border → zones (camp, glade, crossroads,
  ruins, ridge, mire, quarry, caldera) → people → combat objects → sightlines →
  `scatterTrees` / `scatterRocks` with `RNG('cinderwatch:trees')` / `RNG('cinderwatch:rocks')` →
  `clearCrowns` → regions → environment → normalise → validate → coverage → round trip → write.
  *(rev. 5, §27.15 K3: `ridgeRock()` between `clearCrowns` and regions puts the crag legend char
  `r` on the ridge's rock tiles.)*
- Only `RNG` / `hash2` / `fbm2` / `hashString`; no `Math.random`, no Date.

### 15.5 `validate()` (all must pass; failures list the offending ids)

1. `normalizeLevel` zero warnings; `validateLevel` no errors; `normalizedChanges` empty;
   `serializeLevel(normalizeLevel(parse(out)))` byte-identical to `out`.
2. Walk BFS from the spawn with the game's rules (Starfall's model): no unreachable walkable
   pocket (the ridge top is blocked tiles).
3. Routes (≤ 1.5 × straight line + 3 each): spawn → `waystone_crossroads`; crossroads →
   `waystone_quarry` with the Mire region forbidden (via the Ruins) **and** with the Ruins region
   forbidden (via the Mire); `waystone_quarry` → the arena centre through the gate. (Crossroads →
   quarry is 35 u straight, limit 55.5 u; design estimates: via the Ruins ≈ 47 u, via the Mire
   ≈ 48 u using the ridge-flank stair at x 56–59 — which is why the stair sits there and not in
   the east Mire.)
4. Every `enemyStartPoints` spot of a ground kind is standable and reachable; flier spots lie in
   the map on walkable or water tiles, each within 8 u of reachable ground.
5. Every non-dummy enemy home is ≥ 20 u from the spawn, ≥ 12 u from every waystone and ≥ 12 u
   from every NPC.
6. Each ground group's home disc (radius + 2) is ≥ 70 % walkable.
7. Each boar home has ≥ 2 of 8 directions with ≥ 8 u of straight, walkable, same-level ground.
8. Each archer home has LOS by the **projectile height model of §7.6** (release at its ground +
   0.9, aim at the target ground + 0.9, blocked where the ground exceeds the path − 0.1) to
   reachable ground 5–9 u away in ≥ 3 of 8 directions; for ledge archers at least one of those
   targets lies on the floor below the ledge.
9. Arena: one height level over the arena rect, ≥ 95 % walkable; every walkable boundary tile
   either lies within 1 u of the gate segment or differs by ≥ 2 levels from its outside
   neighbour; no other enemy group inside it; the boss home lies inside it. **Visibility:** at
   camera yaws −60°, 0° and +60° (the level's camera pitch), every point of the arena rect inset
   1 u on a 1 u grid is visible — a 2-u figure there is covered ≤ 25 % by tree crowns, roofs or
   terrain (the rim) along the view ray. In practice: nothing tall inside the ±60° wedge south of
   the arena, and the E / W rims step up through a 1-tile level-9 ledge before the level-11 rim.
   The four braziers stand ≥ 2 u inside the arena edges (charge-stun targets, §8.2).
10. Chests: the point 0.8 u in front (by rotation) is standable and reachable; chest and waystone
    tiles flat and dry.
11. ≥ 3 waystones, all reachable; `waystone_camp` within 10 u of the spawn.
12. Light descriptors (the Inspector's `countLights` rule) ≤ 12.
13. Starfall's prop rules: props on flat dry ground, no collider overlaps, doors clear, stairs
    directions, waterfall drop, bridges bank to bank. *(rev. 5, §27.15 K5: also no walker behind a
    roof above the knee on a path tile, and no wall or cliff hiding one to the waist at a path
    tile's centre — an error, not a printed share.)*
14. **Occlusion at every camera yaw:** for every non-dummy group, sample its home disc
    (radius + 3) on a 1 u grid; at yaws −60°, 0° and +60° a 2-u figure at a sample may be covered
    > 25 % by crowns, roofs or terrain (the `clearCrowns` crown / roof model plus the height grid)
    at no more than 15 % of the samples. (The DOM aggro pips of §13.2 cover the rest of the leash
    area.)
15. Density: ≤ 30 non-dummy enemy start points inside any disc of radius 28 u (centres on a
    2 u grid). *(rev. 12, §27.24 Q2: the peak is now exactly 30, at (56, 70) by the Crossroads —
    why the party-of-four table adds foes only to the glade and the Ruins court and carries the
    rest in levels.)*
16. Regions: all 9 exist with their ids; banners as listed. *(rev. 12, §27.24 Q3: a banner's
    `· Lv a–b` (or `· Lv a`) must be the level range of the hostile groups — not the dummies or
    the boss — at home in its zone, the first region holding the home, as in the game.)*
17. **Arena buffer:** every non-boss group's home disc (radius + 2) is ≥ 6 u from every boss arena
    rect, and every flier group's clamp rect (home ± (radius + 8)) does not intersect it. (The
    runtime exclusion of §7.6 keeps chasers out; this rule keeps them from pressing against it.)
18. **Readability of slimes:** no `foliage.flowerAreas` rect overlaps a slime group's home disc
    (radius + 1).
19. *(rev. 4, §27.10 P7)* **Zone separation:** for two hostile groups whose homes lie in different
    regions (first match, `region_pass` excluded), a player standing on reachable ground within
    1.5 u of one group's start spots (3 u for fliers) must not wake the other group — its spots
    and 8 points at 0.7 × its radius round each — by the rule-5 sight test (within 3 u, or within
    the aggro range with line of sight by the projectile model, at a height difference < 1.5).
    The generator imports `ENEMY_DEFS` from `src/game/combat/defs.js` (pure data) for it.
20. *(rev. 5, §27.15 K5)* **Chase and group-wake margins:** (a) no roaming member of a pack of
    another region within 6 u in line of sight of a roaming member (the group wake); (b) the
    fight ring of rule 19 plus a walked 3 u drift (walls and cliffs stop it) stays out of another
    region pack's sight aggro. Accepted conflicts (`RULE20_ACCEPTED`) are printed as warnings.

*Rev. 4 amendments (§27.7 L3, §27.10 P7):* rule 2 flags unreachable pockets from **1 u²** (16
quarter-unit nodes); rule 4 also requires each group's spots to be identical under a plain tile
test and the standable test; rule 5 also requires that a player **resting at a waystone**
(reachable ground within 2.5 u of it) wakes no pack — no member at its spot or anywhere in its
home radius is within 3 u, or within its aggro range with line of sight, at a height difference
< 1.5; rules 9 and 14 use the pitch the game uses at the spot and model the border forest; rule
13 and `clearCrowns` test chests and waystones at yaw −60 / 0 / +60 (roofs and crowns) and keep a
walker on the two roads along the ridge ≤ 50 % covered at yaw ±60.

### 15.6 `coverage()`

Every `OBJECT_TYPES` type with `combat: true` placed at least once; every `ENEMY_KINDS` kind in
≥ 1 group; exactly one `golem` group with `arena` and `gate`; ≥ 1 elite; every `CHEST_UPGRADES`
value except `none` on some chest plus ≥ 1 gold-only chest; ≥ 3 waystones; an NPC with
`script: 'drillmaster'` and one with `action: 'shop'`, `item: 'Healing Draught'` *(rev. 5: and a
`shopkeeper` NPC at the camp and at the Quarry Waystone)*; emitters
include mist, fireflies, embers, smoke, dust, leaves, petals; ≥ 1 waterfall, ≥ 3 bridges; the
environment keys of §15.1 present, `environment.clock === false` and `environment.combat` absent.
*(additive, 2026-10-08:)* a villager whose talk script holds `party join` and `party menu`, and a
background event with `party rule` (the party demo, PARTY.md §9); the story's checks
(`StoryChecks.storyIssues`) pass before the level is written. *(rev. 12, §27.24 Q3:)* the full
party of four the enemies are balanced for — a villager who joins as a warden, one as a ranger
and one as a mystic (`party join … as <class>` in its talk script; Sela, Rook, Ilse).

**Coupling rule (goes into `CLAUDE.md` and TASK_PLAYBOOKS §0):** a new `OBJECT_TYPES` type with
`combat: true`, a new `ENEMY_KINDS` value or a new `CHEST_UPGRADES` value makes
`make-cinderwatch-pass.mjs` fail its `coverage()` until placed there; every other new
`OBJECT_TYPES` type must still be placed in Starfall as today.
*(rev. 16, §29: except set-piece content — a type flagged `setpiece: true` (`isSetpieceType`, e.g.
`skyDragon`) and a kind with `ENEMY_INFO[k].setpiece` are skipped here ("every ENEMY_KINDS kind but
the set-piece ones") and covered by `tools/make-vanquish-the-evil-dragon.mjs` instead.)*

### 15.7 Reachability

`game.html?level=cinderwatch-pass`, the title-screen destination row (§13.4), the error-screen
link, `editor.html?open=cinderwatch-pass`, the launcher's Play and Edit links (`index.html`).

---

## 16. Starfall Vale coverage change

### 16.1 What the generator does

- `tools/make-starfall-vale.mjs` changes **one line** of `coverage()`: the check
  `'every OBJECT_TYPES type'` becomes `'every non-combat OBJECT_TYPES type'` and tests
  `Object.keys(OBJECT_TYPES).filter((t) => !OBJECT_TYPES[t].combat)` (the KNOWN_ISSUES LVL-01
  remedy). Nothing else in the generator changes; `NPC_SCRIPTS` is not checked by Starfall, so the
  new `'drillmaster'` script needs nothing.
- Cinderwatch's `coverage()` owns the combat types (§15.6).

### 16.2 Effect

- `public/levels/starfall-vale.json` is **byte-identical** (verify:
  `node tools/make-starfall-vale.mjs --out=<scratch>.json` and `cmp` against the committed file;
  `git diff public/levels` empty). Starfall stays peaceful: no combat HUD, traveler sheet
  unchanged, no combat binding, 59 programs.
- Docs: `docs/design/levels/starfall-vale.md` ("keep coverage green" now says "every non-combat
  object type") and TASK_PLAYBOOKS §0 / §1 (the coupling rule of §15.6).
- **Not planned — a later opt-in** (the lead's call, a separate change): if Starfall should one day
  carry a camp, it must sit ≥ 60 u from the spawn (70.5, 121.5) and outside every `view()`
  sightline (e.g. deep Emberwood or the Old Quarry — not Bramble Hollow, which is only ~35–45 u
  away and a stargazing picnic spot), every spot must have crown cover < 0.25, it needs a guard
  NPC with the `drillmaster` script (Starfall has no tutorial), and it re-baselines Starfall's
  fingerprint (≈ +4 programs; the traveler gains a sword).

---

## 17. Editor support (editor package)

Free from the catalog: palette section `Combat`, inspector fields, undo, copy / paste, outliner,
serialisation, prop 3D preview and ghost for `chest` / `waystone`, 2D default boxes.

| File | Change |
| --- | --- |
| `viewport3d/ActorPreview.js` | `_create` case `enemy` → `_createEnemy`: one Sprite3D per `enemyStartPoints` spot (sheet from `createEnemySheet(kind)` cached via `_sheet('enemy:' + kind, …)`, `_makeSprite` path: shadow-only + `registerEmissive`), bats hovered (`mesh.position.y`), a red home ring (`drapedCircle`, radius), the boss `arena` as a dashed `drapedRect` and the gate as a line; `_place` case; `enemy` treated like `npc` / `critters` in `_shown`, `_applyVisibility` and `update` (idle animation). Sprites use the plain lit program (no `combatFx` in the editor). |
| `viewport3d/Ghost.js` | `case 'enemy'`: translucent enemy sprite; sheet via a new `enemySheet(kind)` callback |
| `viewport3d/Viewport3D.js` | pass `enemySheet` to Ghost / ActorPreview |
| `viewport3d/Overlays.js` | selected enemy: home ring + name / kind label; boss arena + gate outline |
| `map2d/Map2DView.js` | `LAYER.enemy = 7`; `enemy` in `AREA_TYPES` and `_visible` (markers toggle); `_drawObject` case: red ring (radius), `⚔` glyph, label `slime ×3 · Lv1` (elite gold, boss arena rect + gate line); `_outline` branch |
| `tools/SelectTool.js` | `enemy` in the `idsInBox` area list |
| `tools/common.js` | nothing (enemies have no facing) — listed so nobody else edits it. *(rev. 4, §27.11 D6: `shownOnMap`; `rotateSelection` turns an enemy group's relative `arena`, `gate`, `area` and `spotOffsets` in exact quarter turns.)* |
| `ui/Inspector.js` | level stats: `Enemies n (groups g) · Waystones n · Chests n` when any exist |
| `ui/dialogs.js` | level settings: `Combat: Auto / On / Off`; writes `environment.combat` only when not Auto and removes it when set back to Auto (the minimap pattern) |
| `EditorApp.js` | `_softWarnings`: combat level without a waystone; enemy start spot not walkable; non-dummy enemy home within 12 u of the spawn; `golem` without `arena` / `gate`; more than one `golem`; a non-boss enemy home disc (radius + 2) within 6 u of a boss arena; `combat: false` with enemies placed. The existing "no villagers" warning is unchanged. |

*Rev. 4 (§27.11 D5 / D6):* the shared enemy-group helpers live in a new module
`src/editor/enemyGroups.js`; start spots in the 3D preview and — while the 3D view is shown — the
2D dots use the game's exact start test (bridge decks over water, prop and villager colliders);
only the boss kind's `arena` / `gate` are drawn and handled; two more soft warnings (a gate end
more than 0.5 u off the arena boundary, an arena left on a non-boss group).

Play-test needs no change (it runs the real game path; the `__playtest__` level auto-enables
combat). Editor draw cost: enemy previews ≈ 2–3 calls each (accepted; the Objects visibility
toggle hides them). *(rev. 5, §27.16 D7–D10: ≈ 0.3 calls per sprite through an instanced batch; a
boss group's Count capped at 1 in the Inspector; exact start dots in every layout; graded 2D hits.)*
*(rev. 16, §29: "the boss" in these warnings is every kind with `ENEMY_INFO[k].boss` — `golem` and
`dragon`; the "more than one boss group" warning stays, though core runs several boss groups (V3).
`swarm` has an inspector field, `besiege` none.)* The user-facing text for the `Combat: Auto / On / Off` setting in
`docs/contracts/LEVEL_EDITOR.md` is written by the level package from this section (it owns that
file); the editor package documents the dialog in `EDITOR.md` and `LEVEL_EDITOR_GUIDE.md`.

---

## 18. Performance budgets

**Draw calls** (scene incl. shadow pass, 1600 × 900, busiest Cinderwatch view, zoom 42, yaw ±60°):

| Item | Calls | Cap / rule |
| --- | --- | --- |
| level baseline at a combat spot (enemies hidden) | ≤ 200 | verified per zone by the tour script |
| visible enemies (shadow-only proxy + mesh; bats 1) | ≤ 60 | ≤ 30 visible |
| boss | 2 | caldera only |
| player (mesh, shadow, silhouette) | 3 | — |
| BlobBatch (all blobs) | 1 | capacity 256 |
| FxQuads | 1 | 256 instances; invisible at 0 |
| GroundMarkers | 1 | 48 instances × 1 152 triangles (draped grid); invisible at 0 |
| active burst pools | ≤ 4 | `footstep`, `splash`, `sparkle` + the one streak pool (§11.3); ≤ 200 live particles per pool |
| DOM (numbers, bars, pips, edge arrows, HUD) | 0 | pools of §13.2 |
| **worst case** | **≈ 272** | **≤ 300** |

- **Programs:** combat levels add ≈ 3–5 (`lit-fx-v1`, `fxquads-v1`, `groundmarkers-v1`, the
  additive-streak burst pool if its program is new). The count after `endWarmup()` must
  equal the count after a full scripted fight (every attack, skill, enemy, projectile, marker,
  pickup, boss phase, death and respawn, level-up).
- **CPU:** `combat.update + afterPlayer` ≤ 1.0 ms p95 with 30 active enemies (30 `tm.move` ≈
  0.15 ms measured); DOM writes ≤ 0.3 ms; no per-frame allocation in steady state (reused
  vectors, preallocated hit queues, pooled DOM, override-free bursts).
- **Lights:** no runtime lights; Cinderwatch has 12 static descriptors; Starfall is unchanged.
  *(2026-10-21: every level also has the 4 combat VFX lights, parked while free; the heroes' looks
  take them, at most one field light and one spark per hero, the ice mage two short ones —
  §28 A13–A16, §29.3.)*
- **Colliders:** none added or removed at runtime (enemies have none; chests / waystones are
  static props built at load).
- **Load:** sheets + atlas ≤ 150 ms; marker height texture ≤ 40 ms; Cinderwatch total load ≤ 6 s
  on [the reference hardware](../architecture/PERFORMANCE.md#reference-hardware). *(rev. 5, §27.14 X1: the height texture bakes in ≤ 6 ms slices, never
  a long task; §27.13 R1: the walk grid ≈ 20 ms at load.)*
- *(rev. 5, §27.13 R1)* **Path searches:** ≤ 2 per combat sub-step (`NAV_SEARCHES`), each ≤ 6000
  expanded cells (≈ 1.5 ms warm for the longest), allocation-free; ≤ 3 sub-steps after a hitch give
  a theoretical worst case of ≈ 9 ms in that frame. Measured on Cinderwatch: 0.01–0.4 ms per search.
- *(rev. 5, §27.13 R10)* **Download:** peaceful levels fetch no combat chunk (the combat UI, FX
  batches and sheet painters load with `CombatSystem`).

---

## 19. Warm-up list (`combat.warmup(far)` before `await this._compileScene()`)

1. `load()` already painted every enemy sheet, the player combat sheet and the FX atlas and built
   the markers' height texture; call `renderer.initTexture(texture)` for each.
2. Every enemy, boss and add sprite is in the scene (adds hidden with `opacity = 0`; three r186
   `compile` traverses hidden meshes; the sprite depth key is the existing one).
3. `FxQuads` and `GroundMarkers`: one instance each at `far` (y −1000), objects in the scene,
   `frustumCulled = false`, kept through the 5 `WARM_FRAMES`, freed in `endWarmup()`.
4. `particles.burst(p, far, 1)` once for each of `hitSpark, emberBurst, deathPoof, gooPoof,
   healGlow, magicBurst, sparkle, splash, footstep` (prime even where the level has no waterfall)
   *(rev. 5, §27.14 X3: and `victoryEmbers, victorySparkle, levelSparkle`)*.
5. `ui.enableCombat()` done in `load()` (DOM pools exist before the first hit).
6. `endWarmup()` records `programsAtLoad = renderer.info.programs.length`; in dev builds
   (`import.meta.env.DEV`) a growth during play logs one `console.warn('[combat] program compiled
   mid-game: …')`.
7. *(2026-10-19 / 21, §28 A13–A14)* Each look stage of `looks`: `warmup(far)` after the bursts
   (and the sky dragons) draws one of every 3D piece it owns — the ice mage's crystal and frost
   patch, the swordmaster's steel and gold sword, the greatshield's spike and dome — and one
   halo-weighted quad far below the world; `endWarmup()` frees them before `programsAtLoad` is read.

---

## 20. Automation

### 20.1 `window.__game.combat` (combat levels only; `hooks` of §9.1)

| Hook | Effect |
| --- | --- |
| `state()` | `CombatState` (§20.2) |
| `seed(n)` | combat RNG = `new RNG(n >>> 0)`; every enemy's `e.rng = new RNG((hashString(uid) ^ n) >>> 0)`; the loot seed input (§7.8) becomes `n`; the WorldLabels scatter RNG is untouched (visual only) |
| `reset()` | full reset to a reproducible state: player Lv 1 defaults at full HP / MP / SP, gold 0, draughts 3, action null, combo 0, cooldowns 0, lock released; all enemies home / full HP / full poise / alive / idle / not aggro, no detour and the next detour's side back to the first (KNOWN_ISSUES COMBAT-26), `deathCount` 0, tokens returned (budgets full), boss reset (phase 1, dormant, adds hidden, arena open, not defeated); projectiles, markers, pickups, FX handles and edge arrows cleared; hit-stop, time scales, slow motion, look offsets, perfect-dodge cooldown, winded state, input buffer, virtual queue, resume and respawn guards cleared; counters `kills`, `deaths`, `perfectDodges` 0; tutorial flags false; combat time and frame 0; `engaged` false, music back to the level track; every RNG re-created from the current seed (the last `seed(n)`, default `hashString(level.name)`), so `seed(n); reset()` and `reset(); seed(n)` give the same state. Chests stay as they are. |
| `step(n = 1, dt = 1/60)` | `engine.stop()`, `n × engine.step(dt)`, restart the loop if it was running; returns `state()` |
| `stepUntil(pred, maxFrames = 600, dt = 1/60)` *(rev. 5, §27.13 R7)* | steps until `pred(hooks)` holds; returns the frames stepped, −1 if it never did |
| `press(action, frames = 1)` / `hold(action, frames)` | virtual edge / held action in `CombatInput` (`attack, dodge, skill1–3, draught, lock`); obeys the resume / respawn guards like real input |
| `move(x, z)` / `move(null)` | `player.moveOverride` (world-space vector) |
| `aim(x, z)` / `aim(null)` | aim-point override (like the mouse) |
| `place(uid, x, z)`, `wake(uid \| 'all')`, `kill(uid \| 'all')`, `damage(uid, n)` | test control of enemies |
| `damagePlayer(n)`, `setPlayer({ hp, mp, sp, level, xp, gold, potions })`, `god(on)`, `freezeAI(on)` | test control of the player / AI *(rev. 5, §27.19 W2: `setPlayer({ upgrades })`)* |
| `bossPhase(n)`, `setBossHp(frac)` | jump the boss |
| `boss.force(move \| null)`, `boss.info()`, `boss.hazards(type?)` *(rev. 5, §27.13 R7)* | force the boss's next move; its state; its live delayed hazards |
| `path(x0, z0, x1, z1, maxU = 80)` *(rev. 5, §27.13 R7)* | a path on the walk grid (`[[x, z], …]` or `null`) |
| `checkpoint(id)`, `rest(id?)`, `respawn()` | attune / rest / run the death reset instantly (no screen) |
| `showcase()` | fire every named effect, marker shape / style, projectile kind, pickup kind, burst preset and combat SFX once near the player |
| `enemies()` | `[{ uid, kind, hp, hpMax, state, x, z, aggro, dormant }]` *(rev. 5: `zone`)* |
| `stats()` | `{ programs, programsAtLoad, drawCalls, tickMsP50, tickMsP95, pools: { fx, markers, projectiles, pickups } }` *(rev. 5: `nav` — the walk grid's search counters and build time)* |

### 20.2 `state().combat` (added to `Game.state()` only when combat is on and loaded)

```js
{
  player: { hp, hpMax, mp, mpMax, sp, spMax, level, xp, xpNext, gold, potions, atk, def,
            action, actionFrame, invulnerable, combo, winded, lock /* uid|null */,
            checkpoint /* id */, cooldowns: [s1, s2, s3], deaths, perfectDodges },
  engaged, time, frame, seed, kills, bossDefeated, device /* input.lastDevice: 'keyboard'|'mouse' */,
  enemies: { total, alive, active, aggro, absent },   // rev. 8 (§27.22 K6): absent = foes of groups the story has away (not in the others)
  boss: { uid, hp, hpMax, phase, state, broken, defeated, fightTime, phaseTimes: [t1, t2, t3] } /* or null */,
  projectiles, markers, pickups, fx, edgeArrows,
  tokens: { melee, ranged },
  guards: { resume, respawn },   // booleans: a guard is active
  tutorial: { combo, dodge, rewarded },
  shop: { purchased },           // rev. 5 (§27.19 W3): ids of the one-time wares bought
}
```

Documented in `docs/specs/AUTOMATION_API.md` §3 by combat-core.

---

## 21. Test recipes and scripts

All assertions throw asynchronously (`setTimeout(() => { throw … })`) so the harness exits 1
(TOOL-01). Every game script first polls `window.__luminati.loadMs`, then locks the resolution
governor (`__game.game.resolution.enabled = false; __game.engine.renderScale = 1`).

**Combat fixture (combat-core, `sandbox/combat_fixture.js`).** Combat-core must be able to verify
from day one, before Cinderwatch exists. The module exports `makeCombatFixture()` → a level object
built with `createEmptyLevel` / `addObject` (48 × 40, name `Combat Fixture`, flat grass at
level 2) and `FIXTURE` (named coordinates for scripts). It contains: 3 dummies; a slime, a goblin,
a bat, a boar and a shaman group on open ground; a 2-level ledge (level 4, with a stair) holding a
2-archer group; a chest and two waystones; a golem group whose arena (≥ 22 × 14 u, rim 2 levels
up, gate with stairs) holds two campfires as braziers. Scripts load it with
`__luminati.playLocal(makeCombatFixture(), 'combat-fixture')` (then wait for the new page's
`loadMs`); nothing is written to `public/levels/`. Until the level package lands, chests and
waystones build nothing (no `ObjectBuilder` case yet) — use the `checkpoint` / `rest` hooks.

**Deterministic stepped recipe (combo on a dummy, fixture):**

```js
const g = __game, c = g.combat, F = FIXTURE;
c.seed(1); c.reset(); c.freezeAI(true);
g.teleport(F.dummyFront.x, F.dummyFront.z);   // 1.7 u south of the middle dummy
c.aim(F.dummyMid.x, F.dummyMid.z);
c.press('attack'); c.step(14);
c.press('attack'); c.step(15);
c.press('attack'); const s = c.step(60);   // 60, not 45: hit-stop freezes whole sub-steps (§27.1 I12)
// assert: 3 hits on the middle dummy; totals equal the golden values recorded by the first run
// and each hit within [ATK·mv·0.92·mit, ATK·mv·1.08·mit·1.75]; s.player.combo === 0 afterwards
```

Run twice in the same page (`seed(1); reset()` again) and compare the two `state()` JSON strings —
they must be identical. The state after `seed(n); reset()` must not depend on what the page did before either (the
seconds of real-time play before a test takes over vary with the load): a field the brains read
that `reset()` leaves is a digest that flips between page loads.

| Script (all under `sandbox/`) | Owner | Page | Checks |
| --- | --- | --- | --- |
| `sprite_art.combat.json` | sprites | `sprite_art.html?mode=combat` | every enemy sheet × every pose and direction, player combat sheet, FX atlas; flash / glow sprites; **existing-sheet hashes equal `sprite_art.hashes.json`**; value-contrast ratios ≥ 1.6 (§10.3) |
| `combat_fx.actions.json` | fx-audio-input | `combat_fx.html` | FxQuads modes; every marker shape / style with progress on flat **and stepped** ground (draped); every new burst and `_poolList` growth exactly 1; `COMBAT_SFX_NAMES` (no warnings) and `SFX_NAMES` unchanged; `battle` / `boss` tracks at their tempo and a crossfade; mouse edges on / off the canvas *(rev. 14: the `stickZoom` check is gone; 11 checks)* |
| `ui.combat.actions.json` | ui | `ui.html?combat=1` | vitals (fixed position while the plate text changes), skills and their keycaps (`__sandbox.combat.keycaps()`: one group per slot, `U1 | I2 | O3 | C4`; *rev. 14:* the `setDevice` swap is gone), loot feed, boss bar, 40 numbers, 30 bars incl. pips, 8 edge arrows, reticle, announcer queue incl. a `results` card, death screen, title destinations: **D then W leaves the destination unchanged**, ArrowRight + Enter selects the next level, ArrowRight + W resets and dismisses |
| `enemy_ai.actions.json` | enemies | `enemy_ai.html` | each brain against a scripted fake player with a mock `CombatContext` (§9.2); telegraph shots; a **ledge case** (an archer on a 1 u ledge hits a fake player on the floor below); off-screen rule (mock `onScreen` false → no wind-up); a state-dump determinism check (run twice) *(rev. 5: 141 checks with the real walk grid — the chase up the stair, the walled-off give-up and its calm, the path home, zones)* |
| `combat.fight.json` | combat-core | fixture | stepped combo (above); SP / MP costs; cooldown refusal; level-up (`setPlayer({ xp: xpNext − 1 })` + `damage(uid, 9999)` → level +1 and `.lu-announce` visible); **ledge shots** (ledge archer hits the player on the floor; the player's Ember Bolt from the floor hits the ledge archer; melee from below does not); photo mode on a combat level freezes the player (P, `move(1, 0)`, step 30 → position unchanged); resume guard (open map, close with a held dodge → no dodge until released); *(rev. 14, §27.25 R6:)* `tests.legend` — the 13 combat rows and the game's own lines, the same legend with `lastDevice = 'mouse'`, one keycap group per skill slot (was the pad legend, swapped keycaps and the toast, `tests.padLegend`) *(rev. 5: also `tests.zones()`, `tests.shop()` and a shop-menu shot; the combo and costs tests wait with `stepUntil`)* |
| `combat.iframes.json` | combat-core | fixture | slime lunge: dodge pressed when its windup has ≤ 4 f left → HP unchanged and `perfectDodges` +1; control run without dodge → HP lower |
| `combat.death.json` | combat-core | fixture | `damagePlayer(9999)` → wait 2.5 s → `press` a key → wait 3 s → player within 1.5 u of the checkpoint, HP full, gold −10 %, killed enemies still dead |
| `combat.boss.json` | combat-core | fixture (then Cinderwatch at integration) | `setPlayer({ level: 6 })`, teleport into the arena → intro, barrier, a goblin woken beforehand is sent home and never enters the arena; `setBossHp(0.69)` → phase 2 adds; `setBossHp(0.34)` → phase 3 kneel damage cap; charge into a brazier → stun, into the rim → 45 f skid; Shockwave ring: standing still → hit, roll inward timed in the 8 f window → no damage (stepped); kill → arena open, victory, results card; **greedy run** (Lv 5, `god(true)`, move toward the boss + attack + skills every step): greedy fight time ≥ 30 s and phase 3 ≥ 7 s (§8.3), times logged *(rev. 12, §27.24 Q5: at 5200 HP the greedy run steps ≈ 5 900 frames in one evaluate — run it, and `combat.boss.cw.json`, alone)* |
| `combat.programs.json` | combat-core | Cinderwatch | `stats().programs` after load == after `showcase()` + a scripted tour of every zone + boss fight + death + respawn; rAF gap recorder: no frame > 45 ms after warm-up |
| `combat.perf.json` | combat-core | Cinderwatch | `wake('all')` in the busiest zones; `drawCalls` at zoom 30 / 42, yaw ±60°; `postfx.enableTimings(true)`; `stats().tickMsP95` ≤ 1.0 |
| `combat.peaceful.json` | combat-core | `game.html?autostart=1` (Emberfall), then `?level=starfall-vale&autostart=1` | `state().combat === undefined`, `__game.combat === undefined`; J / K / L / 1 / C and a canvas click change nothing; programs 57 (Starfall 59) |
| `cinderwatch.tour.json` | level | `game.html?level=cinderwatch-pass&autostart=1` | teleport to each zone (yaw 0 and ±60°, zoom 42), screenshots, baseline `drawCalls` with enemies hidden ≤ 200; yaw ±60° shots of the Ruins' east edge and the arena edges; a boar charge lane across the z 37 step and a ledge-archer lane (draped markers) screenshotted; an attuned and an unattuned waystone by day; **night readability** shots after `setTime(21.5)` in the camp, the Ruins and the arena (T lets players choose night) |
| `editor_shell.combat.json` | editor | `editor.html?open=cinderwatch-pass` | 2D glyphs, 3D enemy previews, inspector stats, settings dialog, place / move / delete an enemy group, save under a temporary name and delete it *(rev. 5, §27.16: the enemy batch's draw cost and look, the boss Count cap, the 2D-only dots, the graded 2D hits)* |
| `combat.play.json` (§27.1) | lead | `game.html?level=cinderwatch-pass&autostart=1` | a bot (`sandbox/combat_play.js`) plays the whole level in real time with real key events: the drill and its reward, 5 chests, a rest, the Ruins branch, the quarry, a death and the respawn, Cinderheart, the results card; `verify()` fails the run on a missed goal *(rev. 5, §27.18: in **fixed step** — its first step loads `…&fixedstep=1` — deterministic, compared by its `summary` / `digest`; also `combat.play.fast.json`, `combat.play.human.json`, `combat.play.realtime.json`)* *(rev. 12, §27.24 Q4: it recruits the party — Rook and Sister Ilse at the camp after the drill reward, Sela at the Crossroads after the rest — and `verify()` wants the party of three at the end; `start({ party: false })` plays alone; digests `cf165213` (= `.fast`), human `8c4ef71b`)* *(rev. 14, §27.25 R7: it answers a talk's answers with F once they are ready, and holds the companions back with *Heal: Never* in its planned fall; digests `978c16d7` (= `.fast`), human `fe4f3190`, alone `d8d773df`)* |
| `combat_audio.actions.json` *(rev. 5, §27.17 M3)* | known-issues pass | `combat_audio.html` | the combat audio QA: 12 checks over offline renders of every combat SFX, the stingers, the music sections, dense scenes and the victory sequence; `identity()` of the peaceful audio |

Combat-core also writes `combat.fight.cw.json` and `combat.boss.cw.json`: the same steps against
`game.html?level=cinderwatch-pass&autostart=1` with Cinderwatch coordinates (the camp dummies,
the Ruins ledge archers, Cinderheart). They are run at integration, once the level has landed.

---

## 22. Work breakdown

### 22.1 Foundation (written by the lead before the packages start)

The stubs are **shape-complete placeholders**, not inert shells: every dependent package must be
able to run its sandbox or the game against them on day one.

1. This document.
2. `src/engine/level/ObjectCatalog.js` — **complete** implementation of §14.1 (enums,
   `ENEMY_INFO`, the three types, `objectBounds` case, `enemyStartPoints`, `isCombatType`,
   `levelHasCombat`, `'Combat'` category, `'drillmaster'` script).
3. `src/engine/index.js` — exports: `FxQuads`, `GroundMarkers`, `createFxAtlas`, `FX_FRAMES`,
   `createEnemySheet`, `ENEMY_SHEET_KINDS`, `CombatHUD`, `BossBar`, `WorldLabels`, `Announcer`,
   `DeathScreen`.
4. `tools/make-starfall-vale.mjs` — the one-line coverage change of §16.1 (so the generator stays
   green from the moment the catalog gains the combat types); verify with `--out=<scratch>.json`
   and `cmp` that the output equals the committed `starfall-vale.json`.
5. **Placeholders** (final export names, signatures and return shapes):
   - `src/engine/pixel/MonsterSprites.js`: `ENEMY_SHEET_KINDS`; `createEnemySheet(kind)` returns a
     real `SpriteSheet` with the §10.3 frame size, column count and 4 direction rows, painted as
     flat-colour silhouettes (one colour per kind, dark outline, a 1 px facing mark per row), the
     `idle_` / `walk_` / `run_` animations, the **full** `poses` map (with every alias) and valid
     `spriteOptions`; throws on an unknown kind.
   - `src/engine/pixel/CharacterSprites.js` (additive only, inside `if (opts.combat)` after the
     plain sheet is built): `COMBAT_POSE_NAMES` export; `createCharacterSheet(spec, { combat: true })`
     returns a separate sheet (own canvas copy) named `character:<preset>:combat` with the plain
     6 columns and a `poses` map in which `idle0…walk3` are 0–5 and every combat pose is 0.
     Without the option nothing changes.
   - `src/engine/sprite/Sprite3D.js`: option `combatFx` accepted and ignored; `setFlash()` /
     `setGlow()` no-op methods (no shader change).
   - `src/engine/pixel/FxSprites.js`: `FX_FRAMES` (the §10.4 table) and `createFxAtlas()` returning
     a real 512² texture with packed rects (white placeholder frames) and `frames`.
   - `src/engine/fx/FxQuads.js`, `src/engine/fx/GroundMarkers.js`: constructors accept the final
     options; `object` is a real, empty `THREE.Group`; `alloc()` returns −1; `set / free / clear /
     update / dispose` are no-ops; `count` is 0.
   - `src/engine/fx/Particles.js`: the six presets of §11.3 as data (final values).
   - `src/engine/audio/AudioSystem.js`: `COMBAT_SFX_NAMES`; `playSfx` returns `null` for those
     names without a warning; `startMusic({ track })` with a non-default track is a no-op;
     `musicTrack` getter; `setMusicSection` / `playStinger` no-ops. The default song is untouched.
   - `src/engine/core/Input.js`: a working `addBindings` (it is ~10 lines, including the
     preventDefault-cache invalidation); `enableMouseButtons` no-op; `lastDevice = 'keyboard'`.
   - `src/engine/core/CameraRig.js`: the `stickZoom = 0` field (no behaviour yet; *rev. 14:*
     removed with the gamepad).
   - `src/engine/ui/UI.js`: `enableCombat()` creating the placeholder components as `ui.combat`;
     `src/engine/ui/{CombatHUD,BossBar,WorldLabels,Announcer,DeathScreen}.js` with every §13.2
     method (no-ops; `bar()` / `edge()` return a shared no-op handle; `announce` resolves after
     `duration`; `DeathScreen.show` resolves `'key'` on the next keydown after `armDelay`).
   - `src/game/combat/defs.js`: the **full** `ENEMY_DEFS` data of §7.1 / §7.8 / §9.4 and `scaledDef`.
   - `src/game/combat/Enemy.js`: `createEnemy` returns a minimal but functional `Enemy` — every
     §9.3 field, `pose / anim / face` working through the sheet, `update` idles in place facing the
     player, `receiveHit` without reaction, `die` fades out over 30 f, `reset / wake / sleep`,
     `targetable`.

   After the foundation each placeholder belongs to the package listed in §22.2.
6. Verify: `npm run build`; Emberfall, Willowmere, Brightwater and Starfall fingerprints unchanged
   (the placeholders only add code paths peaceful levels never take). The sprites package records
   its hash baseline (§10) at its start — valid because the foundation's CharacterSprites edit is
   confined to the `opts.combat` branch.

### 22.2 Packages (disjoint file ownership)

| Key | Title | Owns | Depends on |
| --- | --- | --- | --- |
| `sprites` | Combat sprite art and Sprite3D fx variant | `src/engine/pixel/CharacterSprites.js`, `src/engine/pixel/MonsterSprites.js`, `src/engine/pixel/FxSprites.js`, `src/engine/sprite/Sprite3D.js`, `sandbox/sprite_art.js`, `sandbox/sprite_art.html`, `sandbox/sprite_art.combat.json`, `sandbox/sprite_art.hashes.json`, `docs/architecture/modules/pixel.md`, `docs/architecture/modules/sprite.md` | — |
| `fx-audio-input` | FX batches, particles, audio, input, camera | `src/engine/fx/FxQuads.js`, `src/engine/fx/GroundMarkers.js`, `src/engine/fx/Particles.js`, `src/engine/audio/AudioSystem.js`, `src/game/AudioDirector.js`, `src/engine/core/Input.js`, `src/engine/core/CameraRig.js`, `sandbox/combat_fx.html`, `sandbox/combat_fx.js`, `sandbox/combat_fx.actions.json`, `docs/architecture/modules/fx.md`, `docs/architecture/modules/audio.md`, `docs/architecture/modules/core.md`, `docs/specs/INPUT_AND_CONTROLS.md` | — |
| `ui` | Combat UI components | `src/engine/ui/UI.js`, `src/engine/ui/HUD.js`, `src/engine/ui/Minimap.js`, `src/engine/ui/TitleScreen.js`, `src/engine/ui/ui.css`, `src/engine/ui/CombatHUD.js`, `src/engine/ui/BossBar.js`, `src/engine/ui/WorldLabels.js`, `src/engine/ui/Announcer.js`, `src/engine/ui/DeathScreen.js`, `sandbox/ui.html`, `sandbox/ui.js`, `sandbox/ui.combat.actions.json`, `docs/architecture/modules/ui.md` | — |
| `enemies` | Enemy actor, stats and AI brains | `src/game/combat/Enemy.js`, `src/game/combat/defs.js`, `src/game/combat/ai/index.js`, `src/game/combat/ai/slime.js`, `…/goblin.js`, `…/archer.js`, `…/shaman.js`, `…/bat.js`, `…/boar.js`, `…/dummy.js`, `…/golem.js`, `sandbox/enemy_ai.html`, `sandbox/enemy_ai.js`, `sandbox/enemy_ai.actions.json` | sprites (sheets), fx-audio-input (markers in the sandbox) — placeholders suffice to start |
| `combat-core` | Combat system, player kit and game integration | `src/game/combat/CombatSystem.js`, `CombatInput.js`, `PlayerCombat.js`, `Targeting.js`, `Hitboxes.js`, `Projectiles.js`, `Pickups.js`, `Loot.js`, `Waystones.js`, `BossArena.js`, `CombatFx.js`, `Feel.js`, `CombatMusic.js`, `rules.js`, `bindings.js`, `hooks.js` (all under `src/game/combat/`), `src/game/Game.js`, `src/game/Player.js`, `src/game/dialogue.js`, `src/game/levels.js`, `src/main.js`, `sandbox/combat_fixture.js`, `sandbox/combat.fight.json`, `sandbox/combat.fight.cw.json`, `sandbox/combat.iframes.json`, `sandbox/combat.death.json`, `sandbox/combat.boss.json`, `sandbox/combat.boss.cw.json`, `sandbox/combat.programs.json`, `sandbox/combat.perf.json`, `sandbox/combat.peaceful.json`, `docs/specs/AUTOMATION_API.md`, `docs/architecture/GAME.md` | all others at integration; works against the placeholders and the fixture level from day one |
| `level` | Chest / waystone props, Cinderwatch Pass generator and level | `src/engine/world/props/CombatProps.js`, `src/engine/world/Props.js`, `src/engine/level/ObjectBuilder.js`, `src/engine/level/LevelMap.js`, `src/game/World.js`, `tools/lib/levelgen.mjs`, `tools/make-cinderwatch-pass.mjs`, `public/levels/cinderwatch-pass.json`, `sandbox/props.js`, `sandbox/cinderwatch.tour.json`, `docs/design/levels/cinderwatch-pass.md`, `docs/design/levels/starfall-vale.md`, `docs/architecture/modules/world.md`, `docs/architecture/modules/level.md`, `docs/specs/OBJECT_CATALOG.md`, `docs/specs/LEVEL_FORMAT.md`, `docs/contracts/LEVEL_EDITOR.md` | — (catalog from the foundation) |
| `editor` | Editor support for combat types | `src/editor/viewport3d/ActorPreview.js`, `src/editor/viewport3d/Ghost.js`, `src/editor/viewport3d/Viewport3D.js`, `src/editor/viewport3d/Overlays.js`, `src/editor/map2d/Map2DView.js`, `src/editor/tools/SelectTool.js`, `src/editor/tools/common.js`, `src/editor/ui/Inspector.js`, `src/editor/ui/dialogs.js`, `src/editor/EditorApp.js`, `sandbox/editor_shell.combat.json`, `docs/architecture/EDITOR.md`, `docs/user/LEVEL_EDITOR_GUIDE.md` | sprites (`createEnemySheet`) — placeholder suffices to start |

Lead-owned (foundation and integration; nobody else edits them): `README.md`, `CLAUDE.md`,
`ARCHITECTURE.md`, `docs/README.md`, `docs/index.html`, `docs/contracts/README.md`,
`docs/contracts/COMBAT.md`, `docs/ai/*.md`, `docs/architecture/PERFORMANCE.md`,
`docs/architecture/modules/README.md`, `docs/features/FEATURES.md`,
`docs/user/PLAYING_THE_GAME.md`, `docs/user/shortcuts.html`,
`docs/development/TESTING_AND_VERIFICATION.md`, `sandbox/index.html` (links to `combat_fx.html`
and `enemy_ai.html`, the `mode=combat` / `mode=hashes` sprite views and `ui.html?combat=1`),
`src/engine/level/ObjectCatalog.js`, `src/engine/index.js`, `tools/make-starfall-vale.mjs`.
`public/levels/starfall-vale.json` and the other shipped levels are owned by nobody in this change
(they must not change).

A package that needs a change in a file it does not own writes the exact request in its report;
the lead applies it.

---

## 23. Integration and verification sequence (lead)

1. Land the foundation (§22.1); start all packages.
2. Merge in dependency order: sprites, fx-audio-input, ui, level, editor, enemies, combat-core.
   After each merge: `npm run build`; Emberfall fingerprint (57 programs, 229–231 calls, 12
   lights, identical photo-mode screenshot).
3. Regenerate: `node tools/make-cinderwatch-pass.mjs`, then `--check` for Cinderwatch and
   sample-hamlet; `node tools/make-starfall-vale.mjs --out=<scratch>.json` and `cmp` with the
   committed Starfall file (identical).
4. Run every script of §21 (including the `*.cw.json` variants) and read the PNGs; zero page
   errors, console errors, warnings and failed requests. *(rev. 12, §27.24 Q4: the play-through
   bot (`sandbox/combat_play.js`) recruits the party by talking — a `join` task each for Rook
   and Ilse at the camp and Sela at the Crossroads — and plays beside it; compare its digests:
   `combat.play.json` = `combat.play.fast.json` `cf165213`, `combat.play.human.json` `8c4ef71b`
   — *rev. 13, §28 A12:* `30e63b5f` and `8295fcc7`; *rev. 14, §27.25 R7:* `978c16d7` and
   `fe4f3190`.
   A chunk the game loads mid-run (the party's, at the first join) is awaited between two frames
   (`chunkLoads`), so the two expert scripts agree. In the planned fall beside Old Ironhide the
   members hold back (*rev. 14:* and heal no one, *Heal: Never*); with no Old Ironhide left the
   fall is skipped.)*
5. Fingerprints (TASK_PLAYBOOKS §16): Emberfall / Willowmere / Brightwater / Starfall unchanged;
   record Cinderwatch's values. Editor open / save round trip of every shipped level leaves
   `git diff` empty.
6. Docs (§24), `npm run build`, `npm run docs:check`; check `git status public/levels` (no stray
   test levels); commit.

---

## 24. Docs to update

| Doc | Owner | Change |
| --- | --- | --- |
| `docs/architecture/modules/{pixel,sprite,fx,audio,core,ui,world,level}.md` | module packages | new APIs, options, presets, program keys |
| `docs/specs/{INPUT_AND_CONTROLS,AUTOMATION_API,OBJECT_CATALOG,LEVEL_FORMAT}.md` | fx-audio-input / combat-core / level | bindings, hooks, types, optional fields |
| `docs/contracts/LEVEL_EDITOR.md` §1–§2, §5 | level | `environment.combat`, the 3 types and their optional fields, the editor's `Combat: Auto / On / Off` setting (text from §17) |
| `docs/architecture/{GAME,EDITOR}.md` | combat-core / editor | frame order, combat wiring; editor enemy preview |
| `docs/design/levels/{cinderwatch-pass,starfall-vale}.md` | level | new level page; Starfall's coverage now "every non-combat object type" |
| `docs/user/LEVEL_EDITOR_GUIDE.md` | editor | placing enemies, chests, waystones; Combat setting |
| `ARCHITECTURE.md` §4.1 / §4.3 / §4.8, `README.md`, `CLAUDE.md` (coupling rule, levels on disk), `docs/README.md`, `docs/index.html`, `docs/contracts/README.md` (this contract), `docs/ai/{AGENT_ONBOARDING,TASK_PLAYBOOKS,KNOWN_ISSUES}.md` (level table, §0 / §1 / §16 fingerprints, COMBAT-xx traps), `docs/architecture/PERFORMANCE.md`, `docs/features/FEATURES.md`, `docs/user/{PLAYING_THE_GAME.md,shortcuts.html}`, `sandbox/index.html` | lead | integration pass |

---

## 25. Risks and open points

| Risk | Mitigation |
| --- | --- |
| `Player.update` stomps combat poses | `player.action` returns early before any `play` / `faceVector` / `speed` write (including the frozen idle branch); combat sets the next action in the same sub-step. |
| Program-key collision | The fx variant only under `luminati-sprite3d-lit-fx-v1`; the peaceful fingerprint (exact program count) catches a leak. |
| Glow texels (alpha 204) not surviving upload | Verified in the sprite sandbox; fallback: a second glow-mask texture under a new key `luminati-sprite3d-lit-fx-v2` (lead decision). |
| Mid-fight shader compiles | Warm-up list (§19), `combat.programs.json`, dev warning. |
| Readability (DOF tilt-shift, occlusion, off-screen attackers) | Engaged DOF offsets; validation rules 9 and 14 at yaws −60 / 0 / +60; DOM aggro pips and edge arrows (not depth-occluded, by design); the on-screen rule for wind-ups; boss framing. |
| Markers on stepped terrain | Markers are draped over a height texture (§11.2); the tour screenshots a lane across a step and down a ledge. |
| Projectiles across height differences | One height model for LOS, projectiles and validation (§7.6); ledge cases in `enemy_ai` and `combat.fight`. |
| Real-time non-determinism | All assertions in stepped mode; real-time scripts only check coarse outcomes. *(rev. 5, §27.18: the play-through bot runs in fixed step — deterministic, with a digest.)* |
| Title destination row on every shipped level | The only visible change on peaceful levels (title screen only; fingerprints use `autostart`); A / D never cycle, only a confirm travels. |
| Two copies of generator helpers | `tools/lib/levelgen.mjs` vs Starfall's inline helpers until a later, byte-verified migration. |
| Pad rebinding on combat levels | Device-aware legend and skill keycaps, a one-time pad hint toast, the drillmaster's pad text; every moved function keeps a pad button (zoom on the right stick, photo on LS with a deflection guard). *(rev. 14: moot — the gamepad is gone, §27.25.)* |
| Balance | First-pass numbers; `defs.js` and `rules.js` are pure data; the boss length has a measurable greedy-run floor (§8.3). *(rev. 5, §27.19: tuned against the bot's expert and human settings; a human play-test remains.)* |
| Combat-core on the critical path | Shape-complete placeholders and the fixture level let it verify from day one (§21, §22.1). |


---

## 26. Review decisions (revision 2)

Two reviews checked revision 1: **A** (feasibility, checked against the code) and **B** (player
experience). Every finding is listed with its resolution. "Accepted" means the fix is now binding
in the section named; the **Decisions** column explains every rejection or change of approach.

| # | Finding | Resolution | Decision / reason |
| --- | --- | --- | --- |
| A1 | Rule 3 fails: the Mire route via the east stair (x 84–86) is ≈ 87 u against a 55.5 u limit | Accepted — the Mire → lip stair moves to the ridge's east flank, x 56–59, z 44–47 (§15.2); rule 3 lists the route estimates (§15.5) | The east Mire (islet, waterfall) becomes an optional loop, which suits a reward (the max HP chest). |
| A2 | `CombatContext` cannot express magma flat damage, Mend, boss phase side effects; `arena` / `bossUI` "golem only" on a shared object | Accepted in part — `HitSpec.flat`, `ctx.heal`, `ctx.emit` (brain → core signals), `ctx.onScreen`, `EnemyInit.arena` (§9.2, §9.3, §9.5); the brain / core split is written down in §8.1 | **Rejected:** `hitStop`, `look`, `emitter`, `stinger`, `banner`, `music` on the context. Each global effect gets one owner: core applies them on the `bossIntro` / `bossAwake` / `bossPhase` signals and on the boss's death, so a brain and core can never both apply a phase-change hit-stop. |
| A3 / B1 | Projectiles fly flat; ledge archers can never hit; the player's bolt is blocked by the ledge; melee reaches across a cliff | Accepted — one height model for LOS, projectiles and rule 8 (§7.6); `ProjectileSpec.vy`, release at ground + 0.9, aim at the body middle, body bands (§7.1, §9.5); melee needs grounds within 0.6 u (§6.4, `HitSpec.dy`); ledge cases in `enemy_ai`, `combat.fight` (§21) | — |
| A4 / B3 | Markers at one sampled height float or sink on steps; "flat by validation" was not enforced | Accepted, option (a) — markers are draped over a height texture in the vertex shader, one draw call (§11.2); §25 corrected; stepped cases in `combat_fx` and the tour | Draping also covers editor-authored levels, which no generator rule could keep flat. |
| A5 | Photo mode freezes AI but not the player, so encounters and the boss trigger can be skipped | Accepted — on combat levels photo mode freezes the player (§4.2, §4.4); tested in `combat.fight` | Keeping combat live in photo mode was the alternative; freezing is simpler and keeps photo mode a pure pause. |
| A6 | Stubs too inert for dependants; combat-core cannot verify until Cinderwatch exists | Accepted — shape-complete placeholders (§22.1) and the in-page fixture level via `__luminati.playLocal` (§21) | **Rejected:** splitting combat-core into "integration" and "player kit". PlayerCombat, Hitboxes, Projectiles and CombatSystem share the sub-step order, hit resolution, i-frames and hit-stop; a split needs a second internal contract and leaves both halves unverifiable until they merge. The placeholders and the fixture remove the blocking instead. |
| A7 | Separation: fixed 80 / 20 lets the player shove dummies; hurt vs move radius unspecified | Accepted — inverse-mass split for every pair, `PLAYER_SEP_MASS = 4`, ∞ never moves; move radius for movement / separation, hurt radius for hits (§7.1, §7.6) | — |
| A8 | `reset()` / `seed()` leave state that breaks "run twice, identical" | Accepted — full `reset()` list, RNG re-creation rule, hook presses obey the guards (§20.1, §4.4, §7.8) | — |
| A9 | `play()` animations keep running during hit-stop and pauses | Accepted — combat writes `sprite.speed` per frame (§4.3) | — |
| A10 | `setupUI()` runs before `_setupMaps()` creates the map state; boss marker unowned | Accepted — `combat.attachMaps(map)` at the end of `_setupMaps` owns enemies, chest and boss markers (§4.5, §9.1) | — |
| A11 | Starfall camp: wrong distance, crowns ignored, pad / look changes unmentioned | Moot — the camp is dropped (D13, §16); the corrected distance, the crown-cover rule and the pad / look consequences are recorded in the opt-in note of §16.2 | — |
| A12 | New burst presets create extra pools; preset count inconsistent | Accepted — full pool-key fields; six presets add exactly one pool (§11.3, D8) | — |
| A13 | Waystone crystal dark by day (`day ?? 0`), shared material; World's hard-coded labels | Accepted — per-instance crystal material with `day: 0.9` (§14.3); World uses `Examine`, combat overwrites the label (§9.8, §6.12) | — |
| A14 | `startMusic` returns early and uses one global bpm; appending to `SFX_NAMES` changes `sandbox/core.js` | Accepted — per-instance `m.bpm`, a real switch path, remembered track (§12.2); `COMBAT_SFX_NAMES` export, `SFX_NAMES` unchanged (§12.1, §2.6) | — |
| A15 | Shared draw-path edits could change NPC / creature sheets unseen by the fingerprint | Accepted — committed canvas-hash baseline checked by `sprite_art.combat.json` (§10, §2.6) | — |
| A16 | Counts and wording inconsistent; orphan files | Accepted — six hostile kinds (§1), six presets (D8), "telegraph period" (§7.3), hit-stop cap 10 (§11.4); `sandbox/index.html` and `docs/index.html` are lead-owned, the Combat-setting text in `LEVEL_EDITOR.md` is written by the level package (§17, §22.2) | — |
| B2 | Non-boss enemies can follow the player into the arena and hit a locked player during the intro | Accepted — runtime arena exclusion for every non-boss, non-add enemy (§7.6); the intro sends every other aggroed / inside enemy home and clears its markers and projectiles (§8.1); rule 17; `quarry_boar_elite`, `quarry_goblins`, `quarry_archers` moved (§15.3) | **Changed:** rule 17 checks the home disc (radius + 2) ≥ 6 u from the arena instead of the full leash disc (radius + leash + 2 = 15.5 u for a boar would push every quarry group onto the lip); the runtime exclusion is what guarantees correctness. "Freeze every other enemy during the intro" is replaced by "send them home", which has the same effect without a second pause mechanism. |
| B4 | Attacks from off-screen; lock-on picks unseen targets | Accepted — on-screen rule for wind-ups (§7.3), frustum-only lock-on (§6.9), 8 DOM edge arrows (§13.2), boss framing with the proposed focus and a 30 u minimum distance (§6.9) | The alternative "or the marker is fully on screen" is not used: testing the enemy's own position is simpler and equally deterministic. |
| B5 | Hidden enemies have no cue; rules 9 / 14 only consider yaw 0 | Accepted — DOM aggro pips (§13.2); rule 14 at yaws −60 / 0 / +60 with crowns, roofs and terrain; rule 9 arena visibility at three yaws; tour shots (§15.5, §21) | **Rejected:** GreaterDepth x-ray silhouettes for aggroed enemies — up to 30 extra draw calls and a material per sprite against a ≈ 272 / 300 worst case; the pip gives the location for 0 calls. |
| B6 | With the clock on, most of a 20-minute run happens at night | Accepted — `clock: false` (§15.1), required by coverage (§15.6); night readability shots in the tour because T still sets night | — |
| B7 | Boss phase 3 too short; every charge gives a free stun | Accepted — HP 1800, thresholds 70 / 35 %, threshold clamp, 90 f kneel with an 8 % damage cap, stun only on a brazier (rim: 45 f skid), counters in Odo's pages (§7.1, §8.2, §8.3, §15.3) | **Changed:** the "optimal player ≥ 25 s / ≥ 90 s" assertion becomes a greedy-player floor (god mode, always attacking: fight ≥ 30 s, phase 3 ≥ 7 s). An optimal human cannot be scripted; the greedy run is reproducible and a strict lower bound. |
| B8 | The Starfall camp turns a peaceful flagship level into a combat level | Accepted — Starfall stays byte-identical and peaceful (D13, §16) | — |
| B9 | A / D on the title cycle the level; D then W travels to another level | Accepted — only arrows / d-pad / glyph clicks cycle (*rev. 14:* arrows and glyph clicks), only a confirm travels, any other key resets and dismisses (§13.3); tested in `ui.combat.actions.json` | Stick flicks are not used for cycling either (a resting thumb would change the selection). |
| B10 | Pad layout undiscoverable; LS click fires while running | *(rev. 14: moot, the gamepad is gone, §27.25.)* Accepted — `COMBAT_PAD_CONTROLS`, `CombatHUD.setDevice`, a one-time pad hint (§5.2, §13.2); LS photo ignored while the stick is deflected (§5.1, §5.2) | **Rejected:** photo on a Back hold — Back opens the map on its press edge, so a hold would need the map to wait for the release, a behaviour change on the pad for every level. |
| B11 | Shockwave rings leave a 2 f dodge window | Accepted — `HitSpec.thin`: rings test the player's centre, an 8 f window; roll inward is the stated answer (§8.2, §9.5, Odo) | — |
| B12 | Input guard is one-sided | Accepted — symmetric resume guard with no dead time; the 0.25 s guard stays only after respawn (§4.4) | — |
| B13 | Loot can land in water | Accepted — standable landing search and instant magnet over water (§7.8) | — |
| B14 | Telegraph grammar gaps (goblin follow-up, Gore, boss lane, bat dive) | Accepted (§7.3, §7.7, §8.2) | — |
| B15 | Chest markers spoil secrets | Accepted — markers appear on discovery (§13.3) | — |
| B16 | Branch rewards uneven | Accepted — Mire islet gets max HP, ridge pocket gold + draught, quarry chest max MP; `mire_goblins` added so both branches give 189 XP (§15.3) | — |
| B17 | Vitals jump when the location plate changes height | Accepted — fixed offset, measured once (§13.1) | — |
| B18 | Green slimes on green grass | Accepted — teal gel, contrast ratio ≥ 1.6 check, no flower areas over slime homes (§10.3, rule 18) | — |
| B19 | Beating the boss has no closure | Accepted in part — `bossDefeated` state, Maren's post-victory pages, a results card (§6.12, §8.3, §20.2) | **Rejected:** post-victory pages for Odo — he is a plain dialogue NPC; branching his pages needs a second `NPC_SCRIPTS` id (one more catalog value to cover) for two pages of flavour. |

---

## 27. Deviations (integration)

Recorded by the integrator on 2026-09-28 after merging the seven packages, running every script of
§21 and playing Cinderwatch Pass end to end with real key events (§27.1, `combat.play.json`). Every
row is additive to the sections above; where a row and the text above disagree, the row describes
the code. The package rows summarise each package's deviations. §27.9–§27.12 (revision 4) record the
three fix passes after the code and play review and the final regression pass; §27.13–§27.20
(revision 5) the known-issues pass; §27.21 (revision 6) what the typed copy of §9 records where the
text and the code differ; §27.22 the campaigns (revisions 7 and 8); §27.23 (revision 11) the pixel UI
and the languages; §27.24 (revision 12) Cinderwatch Pass balanced for a party of four.

### 27.1 Integration pass (lead)

| # | Section | Change | Why |
| --- | --- | --- | --- |
| I1 | §11.5 | Named-effect colours lowered by ~40 %: `slash` (1.8, 1.8, 1.55), `slashBig` (1.95, 1.7, 1.2), `thrust` (1.8, 1.8, 1.7), `spin` (1.7, 1.6, 1.2), `impact` (2.2, 2.0, 1.5), `crit` (2.6, 2.1, 0.8). | With the real atlas the contract values bloomed the arcs and stars into a white glare that hid the target (close-up shots of A1–A3 on a dummy). |
| I2 | §11.5, §10.4 | `opts.flip` mirrors the frame along U (FxQuads `flipX`) instead of playing the frames in reverse; `thrust` (CombatFx) and the `arrow` projectile (Projectiles) pass `rot = π/2`. | The atlas draws `arrow` / `thrust` along +U and a flat quad's +V runs along its direction, so both were drawn sideways; a mirrored back-hand arc must also mirror its shape. |
| I3 | §7.3, §7.2, §11.4 | `uFlash` alphas: wind-up pulse 0.18 ↔ 0.36 (was 0.35 ↔ 0.6), elite rim 0.04 ↔ 0.08 (was 0.08 ↔ 0.16), the **boss's** hit flash 0.55 / 0.25 (others keep 0.85 / 0.4). Colours unchanged. | The mix happens in linear HDR where sprite colours are 0.05–0.3: the contract alphas turned wind-ups into a flat peach silhouette and the 4 u boss into a white bloom blob on every hit (KNOWN_ISSUES COMBAT-03). *Superseded for the wind-up, the elite rim and the boss hit flash by §27.10 P2 (highlight).* |
| I4 | §7.3, §9.5, §11.2 | Lane lock flash implemented: `MarkerSpec.flash` is 1 for the first 5 f after a lane locks, then 0.35 until it resolves — archer lanes, the boar charge and the boss charge (`Enemy.lockFlash(sinceLock)`); core's `MARKER_DEFAULTS` carries `flash: 0`. | §7.3 asks the rim to flash white at the lock; the enemies package had no way to express it before `flash` existed. |
| I5 | §8.3 | A hit with `mv ≤ 0` and no `flat` (the phase-2 push ring) applies only the knockback: `PlayerCombat.shove(kb, dirX, dirZ)` — the hit-stun slide, no HP, no flash, no number, no hit-stop, a light shake. | The contract says "kb 3.0, mv 0 — no damage"; `max(1, …)` dealt 1 damage and a full hurt reaction. |
| I6 | §7.6 | Separation treats an `armored` enemy (a charging boar, the boss's charge) as infinite mass against the player. | A charge plows through instead of being slowed by the player. |
| I7 | §9.2 | `PlayerView.swing` (additive): the number of swings started (every combo step); the goblin's back-hop cue reacts to a new swing as well as to a new action name. | Core uses one action name `attack` for A1–A3, so only the first swing of a combo was a cue. |
| I8 | §13.2 | `CombatHUD.refuse(i)` (a refused press shakes the slot with a red rim; core already called it) and `Announcer.clear()` (drops queued cards; the `reset()` hook calls it). | Requested by combat-core. |
| I9 | §6.12 | The results card pluralises: `1 foe`, `1 fall`, `1 perfect dodge`. `foes` counts every enemy the player killed, boss adds included; the time is the combat clock since load. | Played: "1 falls". |
| I10 | §4.1 | The engine barrel also exports `MUSIC_STINGERS` and `MARKER_GRID`. | fx-audio-input request. |
| I11 | §21 | New `combat.play.json` + `sandbox/combat_play.js`: a real-time bot that plays the level with real `KeyboardEvent`s (an engine system at order −100 dispatches them before the Game reads its input; A* on a 0.5 u grid probed with the player's own `tileMap.move`; it reads the telegraphs to roll). The bot uses a 0.4 u clearance on its grid (8-way key chords cannot thread a 0.6 u gap between a prop and a cliff). Measured (final run, alone on the GPU): drill + reward, 5 chests, a rest at the Crossroads, the Ruins (an unplanned death to the ledge archers at Lv 3, respawn at the Crossroads Waystone), the quarry, the planned death beside Old Ironhide (respawn at the Quarry Waystone within 0.25 u, full HP, gold 223 → 200, killed enemies stay dead), Cinderheart at Lv 5 in 70.8 s (phases 11.7 / 35.6 / 23.4 s), 36 kills, 5 level-ups, 700 key taps, results card `5:26 · 36 foes · 2 falls · 5 perfect dodges · Lv 6`; 0 page / console errors, warnings, failed requests. An earlier run: boss in ≈ 50 s, `4:53 · 36 foes · 1 fall · 2 perfect dodges · Lv 6`. | §23 step 3 asks for a played run; the stepped scripts never press real keys. |
| I12 | §21 | The stepped combo recipe steps `step(14) / step(15) / step(60)` (hit-stop freezes whole sub-steps; `step(45)` ends inside A3). Golden values at `seed(1)`: 21 (crit) · 13 · 23 = 57, on the fixture and on Cinderwatch. | combat-core deviation 1. |
| I13 | §8.3 | Greedy boss runs measured at integration: fixture 38.9 s (phases 12.4 / 13.6 / 12.9 s), Cinderwatch 39.1 s (12.5 / 13.0 / 13.6 s) — both above the 30 s / 7 s floors, so the golem keeps 1800 HP. | §23 asks to adjust HP only when too short. |

### 27.2 sprites

| # | Section | Change |
| --- | --- | --- |
| S1 | §10.3 | Value contrast = the mean colour of the 40th–60th luminance percentile of the sheet's opaque, non-outline texels against the mean of the `grass` + `grass_dark` textures (L 0.142). Measured: slime 2.11, goblin 1.71, bat 2.71. |
| S2 | §10.3 | The goblin wears an open dark-leather vest over a bare green chest and arms, a skin-coloured scalp, bare feet and a tan loincloth (skin stays `#7aa84a`): a dark tunic measured 1.24 < 1.6. |
| S3 | §10.2 | Optional spec fields, absent on every existing spec (hashes unchanged): `face: 'fierce'`, `gear.beads`, `gear.gemGlow` (the shaman's glowing gem), and `feather` with `hat: 'hood'` draws a tuft. |
| S4 | §10.2 | `_painterKit` also exports `glowTexel`, `GLOW_ALPHA` (204), `OUTLINE`, `ERASE`; material ids 35–39 `GEL`, `BONE`, `GLOW`, `STONE`, `WING`. |
| S5 | §10.1 | `Sprite3D` read-only getters `flash` / `glow` (`[r, g, b, a]`); `combatFx` is ignored with `lit: false`; `clone()` copies flash and glow. |
| S6 | §10.2 | Pose `phase`: 0 wind-up, 1 strike, 2 follow-through, −1 otherwise. `roll` is a hand-built ball; `down` is the standing layout rotated 90° clockwise. |
| S7 | §10.2 | Weapons: sword ≤ 8 px pommel to tip (5 px blade, 4 on the child build), staff 8 px; the bow is ≈ 11 px (child) / 13 px (adult) — the one exception to "≤ 8 px" (a smaller bow does not read). |
| S8 | §10.3 | Humanoid enemy sheets are combat character sheets renamed `enemy:<kind>` (no `plain` reference); monster sheets keep a 1 px transparent margin in every frame. |
| S9 | §10.4 | Orientation: `arrow` and `thrust` point along +U; `slash` / `slashBig` bulge toward +V and sweep from texture-right to texture-left over their frames. |
| S10 | §21 | The paint-budget assertion passes when the better of a cold and a warm paint is ≤ 120 ms (shared machine); cold 64–86 ms, warm 47–59 ms. `sprite_art.hashes.json` is `{ comment, hashes }` with 86 sheets (the gallery's spec overrides and every prop sprite at seed 7 included). |

### 27.3 fx-audio-input

| # | Section | Change |
| --- | --- | --- |
| F1 | §11.2 | Colours tuned for golden hour through ACES: enemy rim (2.6, 0.34, 0.12), fill (1.3, 0.13, 0.05) alpha 0.22 → 0.5 (0.12 ahead of the front); player fill (1.25, 0.95, 0.35) alpha 0.14 → 0.34; magma fill (1.6, 0.42, 0.08), brightness 0.55–1.25. |
| F2 | §11.2 | The vertex shader reads the centre of the height texel that contains the vertex (nearest): at res 4 a texel is one stair step, so treads are exact (a linear blend sank markers under a quarter of every tread). |
| F3 | §11.2 | Bake budget: projected after ~25 % of the rows (time so far + remaining rows at the fastest of 5 row groups); above 40 ms it restarts at res 2. New members `heightTexture`, `heightRes`, `bakeMs`; export `MARKER_GRID` (24). |
| F4 | §9.5, §11.1 | Additive: MarkerSpec `flash` (0..1, whitens the rim; used by I4); FxQuads `flipX`; FxQuads `rot` is counter-clockwise in the quad's plane — `rot = π/2` lays a +U frame along the direction. |
| F5 | §11.3 | `healGlow` hdr 2.4 (was 3), keeping `#bfe58f` green through ACES; pool-key fields unchanged. |
| F6 | §12.1 | `playSfx` returns `true` for combat names; combat voices end in a shared 9-position panner bank (dry + wet, reverb send 0.35) created on the first combat sound. |
| F7 | §12.2 | `startMusic()` without `track` plays the remembered track (initially `emberfall`); the emberfall instance's `m.bpm` is a getter on `this.bpm`; `setMusicSection` is remembered per track (survives a restart of that track, cleared by another); `playStinger(name, { volume })` returns a boolean, ducks the playing track to 30 % and swells it back, silent while music is off or before unlock; getter `musicSection`, export `MUSIC_STINGERS`; an unknown track or stinger warns once. |
| F8 | §5.3 | Mouse buttons are read by window capture-phase pointer listeners (a press counts only when `e.target === canvas`); chorded presses (`pointermove` with `button ≥ 0`) are handled; middle-click autoscroll is suppressed on the canvas. |

### 27.4 ui

| # | Section | Change |
| --- | --- | --- |
| U1 | §13.2 | `offsetY` of `bar().anchor`, `edge().anchor`, `alert` and `reticle` is in **world units** (like `InteractPrompt`); anchors are read live. |
| U2 | §13.2 | Pixel-art scale `--lu-px = max(1, round(viewport height / 450))` (2 at 900 px, 3 at 1440 px). |
| U3 | §13.2 | `bar()` / `edge()` handles persist per slot and chain; an out-of-range slot returns a no-op handle; an edge arrow hides itself while its anchor is inside the 24 px inset rectangle; a re-anchored or re-shown bar snaps its lag fill. |
| U4 | §13.2 | `guard` numbers always read `Guard`, `perfect` always `Perfect!` (with the crit pop); getter `liveNumbers`. |
| U5 | §13.2 | Announcer `duration` is the whole time on screen, fades included (in 0.45 s, out 0.55 s, minimum 1.2 s); getter `visible`; `clear()` (I8). |
| U6 | §13.2 | DeathScreen: a new `show()` or `hide()` resolves a pending promise with `undefined`; keys before `armDelay` are not captured; the title's ignored keys are ignored; while shown the root gets `.lu-root--death` (world labels, prompt, announcer and banner step aside); photo mode does not hide it. |
| U7 | §13.2 | BossBar draws gems only when `phases > 1` (lit up to `phase`, the current one breathes); getter `visible`. |
| U8 | §13.2 | CombatHUD: `padKeys` defaults to `keys`; `setDevice('mouse')` counts as keyboard; getters `device`, `vitalsElement` (*rev. 14:* `padKeys`, `setDevice` and `device` removed); an HP ≤ 25 % pulse, a gold flash when a skill is ready again, a coin pop when gold rises; loot rows live 3.4 s; `refuse(i)` (I8). The two-line plate height is measured with a hidden copy of the plate. |
| U9 | §13.3 | TitleScreen: Space and NumpadEnter also confirm; key repeats never cycle; a "← → Choose a level" hint under the row; a `current` not in the list stays the result unless the player picks an entry; `SVG_DIVIDER` exported. |
| U10 | §13.3 | WorldMap: the combat legend rows go after "Campfire"; the boss marker is a larger diamond. Helper exports `pixelSvg`, `svgUrl` in `WorldLabels.js` (not in the barrel). |

### 27.5 enemies

| # | Section | Change |
| --- | --- | --- |
| E1 | §7.4 | Aggro at < 3 u also requires `abs(dy) < 1.5` (nothing aggroes through a cliff of 3+ levels). |
| E2 | §7.6 | Stuck handling beyond the probes: a watchdog (< 1 u net movement in 4 s while > 1.5 u from the target); `chase` follows the player's recorded footsteps when the player is on another level (how enemies take stairs); after giving up, sight aggro is suppressed for 6 s; a return blocked for 150 f snaps home. |
| E3 | §7.7 | Goblin: during its first wind-up it steps in to ≈ 1.5 u (facing locked for the last 6 f; a 3.2 u trigger with a 0.8 u lunge could not connect); its strafe holds 3.0 u. The back-hop cue is a new melee action or a new swing (I7). |
| E4 | §7.7 | Shaman holds its token through the 66 f Hex Flame fill (a hittable channel in `active`); the placed circle survives interrupts and is freed on death / return. The archer's shove requests the ranged token like any attack. |
| E5 | §7.7 | Boar: a lane that ends at an obstacle is run 1 u further so the boar meets the wall (otherwise it always skidded); the free run does not see arena rects for non-bosses — `moveGround`'s `'arena'` block makes a skid. Values chosen: gore active 6 f, cooldowns charge 90 f / gore 60 f, skid ≈ 1 u. |
| E6 | §8 | Boss states `intro`, `phase` (transition roar), `kneel`; Broken is state `stagger` with a `broken` getter; the pre-fight kneel is state `dormant`, guarded (the `dormant` flag stays core's); `hpFloor` states the threshold and kneel floors (core reads it); the phase-3 Shockwave Slam also leaves a magma pool; the second add wave never spawns during a roar, the kneel, Broken or a stun. Values chosen: cooldowns sweep 120 / toss 180 / rain 420 / charge 300 f, weights slam 3–4 / toss 3 / rain 1.5 / charge 2.5, turn rates 150 / 170 / 190 °/s, push ring 9 u/s × 0.8 u. |
| E7 | §9.3 | Additive `Enemy` members: `sendHome(ctx)`, `setPhase(n, ctx)`, `hpFloor`, `broken`, `homeRadius`, `lift`, `t` / `fr` / `after(f)` / `entered` / `serial`, `lockFlash(sinceLock)` (I4) and the marker / hazard helpers (`mark`, `markProgress`, `unmark`, `markToFade`, `markerSpec`, `hazardCircle`, `hazardRing`, `hazardMagma` …). The golem brain has `jumpPhase(e, n, ctx)` (the `bossPhase(n)` hook). |
| E8 | §7.4, §8.3 | `die()` fires the death bursts (slime `gooPoof` 12 at once; others `deathPoof` 8 when the fade ends; the boss none); `reset(ctx)` frees its own markers; a hitstun or stagger entered during hit resolution runs its frames 0..n−1 on the next n sub-steps; stun stars use `ctx.fx('stun', …, { duration, follow })` (boss at ground + 2.6). |

### 27.6 combat-core

| # | Section | Change |
| --- | --- | --- |
| C1 | §5.1 | The input buffer counts down after the player's decision, so a press lives 10 full frames. |
| C2 | §6.5 | A perfect dodge keeps the player invulnerable while the enemy slow motion lasts (0.6 s); the slowed attack otherwise caught the player after the roll's own i-frames. Magma ticks (flat damage) never count as a perfect dodge. |
| C3 | §20.1 | `god(true)` ignores enemy hits entirely (the greedy run is a strict lower bound); `bossPhase(n)` calls the golem brain's `jumpPhase` and lowers HP to that phase's threshold (`setBossHp` still runs the real transition); `hold` defaults to 30 frames; `place` also moves the enemy's home; `reset()` also returns the checkpoint to the spawn and clears the tag registry (god, freezeAI, move and aim stay as set); `rest(id)` skips the "not while engaged" refusal; `damagePlayer` ignores i-frames and god; extra member `system` (the CombatSystem). |
| C4 | §6.12, §8.3 | Victory: at +0.4 s the banner shows "Victory" with "The fires of the pass are quiet" as its subtitle (as a title it overlapped the vitals); the results card at +1.5 s after the stinger starts; the boss bar hides at +2 s. |
| C5 | §8.3 | Core uses the Enemy's `hpFloor` when present (else its own threshold and 90 f kneel window); forced crits key on `state === 'kneel'`. |
| C6 | §4.4, §7.5 | Enemies walking home are not put to sleep by dormancy; faded corpses get `sprite.visible = false`; photo mode and the map are also refused while dead or during the boss intro (the prompt hides then too); a lock press when nothing is locked locks at once and its release does not also cycle; with `freezeAI` enemies still let their hit flash decay. |
| C7 | §21 | The fixture scripts start on `sandbox/index.html`, call `saveCombatFixture()` and `goto` the game (as `playLocal` without loading Emberfall first); the fixture also holds Maren and Bram. `combat.programs.json` does not time the death-screen / faded-respawn transition. |
| C8 | §9.1 | `CombatSystem.rewardTutorial()`; `conversationFor` passes the NPC object to scripts as `(ctx, obj)`; refused skills call `ui.combat.hud.refuse(i)`; chest contents use `RNG(hashString('chest:' + id) ^ seed)`. |

### 27.7 level

| # | Section | Change |
| --- | --- | --- |
| L1 | §15.3 | The four braziers moved 1 u toward the arena centre (z 10.5 / 20.5) so they stand ≥ 2 u inside it (rule 9); `fall_mire` at (79.5, 44), the tile edge between the spring pool and the plunge pool (rule 13). |
| L2 | §15.2 | The glade brook uses the custom legend char `e` (flowing east); the Mire → quarry stair is 3 tiles (x 56–58) on rows z 44–46; the E / W level-9 caldera ledge is blocked rock. |
| L3 | §15.5 | Rule 9: an arena boundary tile whose outside neighbour is not walkable counts as sealed. Rule 4 also requires each group's spots to be identical under a plain tile test and the standable test (two optional relative `area` fields: `glade_slimes_w`, `mire_slimes`). Rules 9 and 14 use the pitch the game uses at the spot (high ground 38° above y 3.4, else 34°) and model the border-forest trees; rule 13 also keeps chests and waystones clear of roofs. |
| L4 | §15.1 | `environment.fogScale: 0.7`, `scenery.southGap: 8`; the waystone's examine speaker falls back to `'Waystone'` when `name` is blank. |
| L5 | §14.3 | `PropFactory.result(group, { materials })` owns per-instance materials (freed by the prop's `dispose()`); the chest lid is one material with vertex tints (never merged, one draw call); `controls.open(instant = false)` returns false when already open; the waystone's crystal and runes cast no shadow and clone the library `plaster` material (same program); `WAYSTONE_COLORS` is exported from `CombatProps.js`, not the barrel. |

### 27.8 editor

| # | Section | Change |
| --- | --- | --- |
| D1 | §17 | Additive, so a boss can be authored at all: an Inspector "Boss arena" section (Add arena and gate: `arena { minX: −9, maxX: 9, minZ: −9, maxZ: 9 }`, `gate [−1.5, 9, 1.5, 9]`; Remove), SelectTool drag handles for the arena corners and gate ends (snap 0.5), `focusIds` framing the arena. A boss with an arena draws the arena and gate instead of its home ring (2D and 3D). |
| D2 | §17 | The level card shows `Enemies n (groups g) · Waystones n · Chests n` as a status line (also when combat is forced On with no combat objects). Chests and waystones have their own 2D drawings. Returning the Combat setting to Auto removes `environment.combat` (never written for Auto). |
| D3 | §17 | The editor imports `ENEMY_DEFS` (for the fliers' `hover`); bats' origin is at `groundAt` like the game's; previews idle facing a seeded direction (bosses and dummies +Z); exports `ENEMY_COLORS`, `enemyKind`, `enemyHover`, `enemyArena`, `enemyGate` from `ActorPreview.js`. |
| D4 | §21 | `editor_shell.combat.json` saves to the browser slot `tmp-editor-combat` (deleted in the same run), not to `public/levels/__tmp_*` — the level API accepts only `[a-z0-9-]` names. The project save's byte identity is checked in the page (`serializeLevel` of the opened level equals the fetched file). |

### 27.9 Review fix pass: game (revision 4)

A code and play review after integration reported 28 findings in the game code (6 major); all were
fixed. Rows that change contract text:

| # | Section | Change | Why |
| --- | --- | --- | --- |
| G1 | §8.1 | Move selection: when no move is legal the boss walks in to 2.2 u (`STALL_NEAR`, within reach of Sweep); after 90 f without a legal move (`STALL_F`) the no-three-in-a-row rule is waived for the next pick. | With the rule strict, the boss idled forever 3–7 u from the player after two slams. |
| G2 | §8.1 | Ember wall HDR (2.6, 1.2, 0.4) → (1.5, 0.75, 0.25), each flame × (0.88–1.12 red, 0.8–1.14 green); barrier rim (2.6, 0.9, 0.3) × pulse → (1.3, 0.45, 0.15) × pulse, plus a 3-texel inner band at alpha 0.1. | The closed arena sat in an orange bloom haze (mean frame luminance +50 %; now +9 %). |
| G3 | §7.6, §8.1 | The player–boss pair separates by the boss's hurt radius (1.2 u) instead of its move radius; `CombatSystem._seeThrough` dithers the boss sprite to opacity 0.45 while the player is behind it within its screen footprint; the boss's death fade starts from its current opacity. | The player disappeared inside / behind the 4 u sprite. |
| G4 | §9.2, §7.5, §8.1 | Additive `PlayerView.sealed`: true while any boss arena is closed. While sealed `_shouldAggro` refuses for non-adds, `_requestToken` refuses for non-boss non-adds, and an engaged outsider walks home and stays calm for 6 s. | Quarry archers aggroed on and shot into the closed arena (4 of 10 hits in the review probe). A first "player inside the rect" test leaked while knockback slid the player across the edge for a sub-step. |
| G5 | §7.7 | Slime: the airborne speed is fixed when the hop is aimed (hop length / 27 f); a seek detour ends with its hop. | The speed was "distance left ÷ time left" and grew without bound during a detour: slimes were flung up to ~11 u in one frame. |
| G6 | §9.3 | Additive `Enemy` members `resetSeek()` (the idle pause, instead of `seek(p, 0)`), `endDetour()`, `decayFlash(h)` (core calls it under `freezeAI`; core never writes an enemy's flash itself). | G5; the frozen-AI flash went through `sprite.setFlash` from core. |
| G7 | §7.6 / E2 | A blocked return's snap home fades the sprite out over 18 f, snaps and fades it in, while the enemy or its home is on screen; off screen it still snaps at once. | A visible teleport. (It still walks home in a straight line — KNOWN_ISSUES COMBAT-18.) |
| G8 | §11.2 / F1 | Marker resolve white (3, 3, 3) → (0.95, 0.88, 0.78); progress ≥ 0.9995 counts as 1; enemy rim × (0.85 + 0.25 · p + 0.1 · pulse) (was 0.3 / 0.15); magma fill (1.0, 0.27, 0.05) × 0.55–0.9, rim (1.5, 0.36, 0.07) × (0.8 + 0.3 · pulse); a fragment whose draped height is more than 0.12 u off the height texel under it is dropped. Program key unchanged. | Phase-3 rings bloomed into a red smear over the player: an instance progress of exactly 1 interpolates to 0.99999994, so `step(1.0, p)` dropped the white on parts of a rim. Spikes where a grid cell spans a cliff. |
| G9 | §11.5 / I1 | `pillar` (1.2, 1.05, 0.5), scale 0.85, new effect option `back: 0.5` (pushed away from the camera; `CombatFx` gets the camera's forward every frame); level-up sparkles 24 → 14; an `impact` / `crit` star on a target behind the player on screen goes to the target's head top + 0.4 u, 0.6 u aside, scale 0.8; the Nova marker fades as it grows and becomes a ring (inner r − 0.45) at the burst. | The pillar and stars covered the player. |
| G10 | §7.8 | A heart at full HP and a mana mote at full MP stay on the ground like a draught at the cap (`CombatSystem.wantsPickup`); a magnetised pickup that becomes useless rests where it is; `collectPickup` returns a boolean. | A draught was lost at the cap; "+0 HP" feed rows. |
| G11 | §9.6 | `hit` fires for the player as the target — `('player', damage, false, 'melee' \| 'projectile' \| 'hazard')` — before `playerHurt`; `engaged(false)` fires on every reset (`setEngaged()`). | Listeners never saw player hits or the end of an engagement by a reset. |
| G12 | §6.9 | While locked on, Shift is ignored: the strafe walks (3.2 u/s with the walk animation). | A running strafe slid sideways in the walk cycle. |
| G13 | §13.2, §6.12 | `CombatHUD.onSlotPress` (skill slots catch the pointer and cast their skill; a click on a slot no longer swings); `Announcer.announce(…, { compact })` (a smaller card at 21vh, used for a level-up while engaged); a level-up granted by the boss kill is announced after the results card; `WorldLabels.number` stacks numbers spawned at the same anchor within 0.52 s; enemy numbers spawn at `labelY` + 0.4 u (elites + 0.3); numbers get a 2 px 8-way outline plus a drop shadow; the elite name plate uses `--lu-fs-sm`; skill labels wrap to two lines; keycap letters in skill slots use the serif face (C no longer reads as O); HP-bar slots are stable (a pack's bars no longer swap slots). | Readability findings. |
| G14 | §4.5 | `Game.init` imports `CombatSystem.js` dynamically: its own ≈ 151 kB chunk, never fetched on a peaceful level (the game entry chunk 236 → 90 kB). `bindings.js` stays static. | Peaceful levels downloaded the combat rules. The engine barrel still exports the combat UI, FX and sheet painters (+≈ 44 kB gzip in the shared chunk, KNOWN_ISSUES COMBAT-17). |
| G15 | §11.4 | `CombatLook` adopts a value someone else changed (the debug sliders) as its new baseline. | Debug edits were overwritten every frame. |
| G16 | §20.1, §21 | The `respawn()` hook during the death screen stops that screen (`_deathGen`), so gold is cut once; `combat.perf.json` resets GPU timings per zone and records `{ min, max }` per zone. | Hook / script accuracy. |
| G17 | §7.3, §8 | The golem's cracks flare during every wind-up (`uGlow` alpha + 0.5–1.0 at 8 Hz). (The pass's per-kind `WINDUP_FLASH` scale was replaced by §27.10 P2.) | The wind-up tint alone was faint on the dark stone sheet. |

### 27.10 Review fix pass: art and level (revision 4)

| # | Section | Change | Why |
| --- | --- | --- | --- |
| P1 | §10.1 | `Sprite3D.setHighlight(r, g, b, a)`, getter `highlight`, uniform `uHighlight` (Vector4) in the **same** program `luminati-sprite3d-lit-fx-v1` (63 programs, unchanged): after `opaque_fragment`, before the `uFlash` mix, `c += (c · rgb · (1 − smoothstep(0.45, 1.2, lum(c))) + rgb · 0.035) · a`; `clone()` copies it. | A mix toward an HDR colour flattens a sprite into a silhouette (COMBAT-03); a highlight keeps the pose — the tell — readable. |
| P2 | §7.2, §7.3, §11.4, I3 | The wind-up pulse is a highlight (1.6, 0.7, 0.3), strength 0.45 ↔ 0.9 at 8 Hz, restarted per wind-up; the elite shimmer (1.6, 1.3, 0.5), 0.12 ↔ 0.24 at 1 Hz; the **boss's** hit flash a white highlight (2.2), 0.6 then 0.3. Other enemies keep the hit-flash mix (0.85 / 0.4, 2 + 2 f); the boss's death flash and the player's hurt flash stay `uFlash`. | Wind-up poses kept outlines, tusks, bows and eyes on every sheet; the boss hit reads as a blanched stone golem instead of a bloom blob. |
| P3 | §14.1 | The chest's `upgrade` field options are `{ value, label }`: None / Max HP +20 / Max MP +10 / Attack +3. Stored values are unchanged. | The editor showed raw ids. |
| P4 | §15.1 | `titleCamera { x: 78, z: 52, y: 1, driftX: 4, driftZ: 2, distance: 34 }` — over the Hollow Mire's falls, ponds, boardwalks and reeds. | Caldera framings were dark, flat stone. |
| P5 | §15.2 | Ruins north rampart (row z 44, x 3–31, blocked, level 8–9; the ledge is z 45–57); Cinder Ridge rebuilt (`ridgeLevel`: one noise-wandering shelf per flank — Ruins 6, Mire 4, lip end 7, crossroads end 5 — then a crest of 9–11 in clumps, up to 30 boulders, no pines north of z 51); the brook meanders (`BROOK`, ±1.5 u, straight only under the bridges, sand and reed banks, stones at the bends); quarry: legend char `q` (dressed stone), cut faces `QUARRY_FACES` (x 4–21 and 74–91, rows 26–28), stacked blocks on the lip, a spoil heap one level up at ≈ (40.4, 29.6), no scatter on the terrace strip x 29–67, z < 27.5; the caldera's sourceless smoke area is removed (the brazier campfires smoke). | Zone bleed (the ledge archers and the quarry's west pack woke each other); the ridge read as stacked planks; a straight brook; a bare quarry; a 3 u² nook sealed by a scattered rock. |
| P6 | §15.3 | Moves ≤ 3 u (printed by the generator's `MOVES`): `glade_slimes_n` (40.5, 87.5) → (38.5, 88.5) and `quarry_boar_elite` (55.5, 32.5) r 1.5 → (56.5, 32.5) r 1 with `spotOffsets [[0, 0]]` (rule 5); `ruins_archers_n` (19.5, 47.5) → (19.5, 48.5) (rule 14). `light_mire` → (72.3, 63.6), `#4fc4dc`, intensity 4.5, range 9, dy 2.4, flicker 0.35, `nightOnly: false`, over a mossy standing stone (a `rock` of size 1.25) with a teal `fireflies` wisp emitter (8 particles, `nightVisibility 0`); four stones on the brook banks. | A light with no visible source that blew out by day; rule findings. |
| P7 | §15.5 | Rule 2 flags pockets from 1 u²; rule 5 adds the waystone-rest test; new rule 19 (zone separation); rule 13 and `clearCrowns` test chests and waystones at yaw −60 / 0 / +60 and keep a walker on 'Ruins east lane' and 'Ridge-foot road' ≤ 50 % covered at yaw ±60. | The review's aggro probes: a player resting at the Crossroads / Quarry Waystone woke a pack, and a pine hid the ridge-pocket chest at yaw +60. |

Not followed as the review suggested (with the reason): the caldera smoke was removed rather than
moved onto the braziers (campfires already smoke); `quarry_boar_w` kept its position (the rampart
separates the zones without the 10 u move the review's numbers needed); no crane or scaffold in the
quarry (the catalog has no fitting prop); the non-boss hit-flash mix keeps 0.85 (it lasts 2 frames).

### 27.11 Review fix pass: editor (revision 4)

| # | Section | Change |
| --- | --- | --- |
| D5 | §17 | **Start spots are exact.** The 3D preview places enemies with the combat spawn's test: `ActorPreview.enemyTest` plus `Viewport3D._isStandable` (= `CombatSystem.standable`: bridge decks over water count, open water does not), prop colliders and villager colliders (r 0.34, as `Npc` adds them before enemies spawn). While the 3D view is shown, the 2D dots and *Check for problems* use that test through `view2d.startTestSource` / `view3d.onPlacementChange`; otherwise the data-only `levelStartTest` of `src/editor/enemyGroups.js` (tiles, decks, water, villager / chest / waystone circles). Enemy and critter groups re-scatter when the ground, a prop with colliders or a villager changes inside their scatter area (`ObjectPreview.takePlacementChanges`, `ActorPreview.rescatter`); the critter preview avoids villager colliders too. `Viewport3D._isWalkable` reads a 4 u grid of the built colliders. |
| D6 | §17 | Only the **boss kind's** `arena` / `gate` are drawn, handled and framed. Dragging an arena corner carries the gate ends lying on the dragged edges; `rotateSelection` turns an enemy group's relative `arena`, `gate`, `area` and `spotOffsets` in exact quarter turns (any other angle keeps them and shows a notice); box select counts only what the 2D map shows (`common.shownOnMap`); two more soft warnings — a gate end more than 0.5 u off the arena boundary (`gateEdgeGap`), an arena left on a non-boss group. New module `src/editor/enemyGroups.js` (`enemyKind`, `isBossGroup`, `arenaOf` / `gateOf`, `enemyArena` / `enemyGate`, `bossArena` / `bossGate`, `strayArena`, `gateEdgeGap`, `dataColliders`, `levelStartTest`); `ActorPreview.js` re-exports the old names. |

Rejected: counting `enemyStartPoints(o)` with a predicate in the Inspector (the count never depends
on it) and sharing one predicate object with `CombatSystem` (the game tests its own TileMap, which
holds every collider; the editor keeps prop colliders outside its TileMap, so it mirrors the rule —
listed in EDITOR.md §10 as duplicated logic and checked on all 24 Cinderwatch groups).

### 27.12 Final verification (revision 4)

| # | Section | Change / result |
| --- | --- | --- |
| V1 | §18 | `vite.config.js` sets `server.watch.ignored: ['**/.check/**', '**/dist/**']`: Vite's watcher walked `.check/` (≈ 19 GB of harness output) at every dev-server start and served the first module ≈ 3.8 s late (KNOWN_ISSUES TOOL-16). Measured load to the first gameplay frame: production build Emberfall 2.7–2.8 s (as before combat), Cinderwatch 3.6–3.7 s; cold dev server 3.4 s / 4.5 s — inside the 6 s budget. |
| V2 | §21 | `greedy()` in `sandbox/combat_fixture.js` clears the announcer after its setup kills (their "Level 2" card showed over the victory shot). Greedy runs unchanged: fixture 38.933 s, Cinderwatch 39.083 s (12.5 / 12.983 / 13.6 s). |
| V3 | §2, §23 | Regression results: the 4 shipped levels byte-identical to the baseline hashes; `make-cinderwatch-pass --check` and `make-sample-hamlet --check` byte-identical, Starfall `--out` `cmp`-identical; round trip byte-stable for all 5 levels; Willowmere, Brightwater and Starfall fingerprints identical, Emberfall 230 calls (inside 229–231), 57 programs, 12 lights; every §21 script clean (combo goldens 21 · 13 · 23 = 57; 63 programs at load and after the full tour, max frame gap 16.9 ms; worst 230 draw calls, tick p95 0.4 ms); Cinderwatch fingerprint 165–166 calls, ≈ 617 600 triangles, 12 lights for 12 descriptors, 63 programs, 278 objects; the play-through bot beat Cinderheart in 64.3 s, results card `5:54 · 36 foes · 1 fall · 3 perfect dodges · Lv 6`. |

### 27.13 Runtime (revision 5)

Revision 5 records the known-issues pass of 2026-09-28 (KNOWN_ISSUES, the COMBAT rows and ED-25):
seven work packages on disjoint files — runtime, FX and UI, art and level, editor, audio, tooling,
balance — then a code / play / visual / regression review, three fix passes (game, art-level,
editor) and a final verification (§27.20). The rows give the **final** state after the fix
passes; where a fix pass changed a package's first version, the *Why* column says so. Values the
pass changed are also amended in place above, marked *(rev. 5, §27.x Nn)*.

| # | Section | Change | Why |
| --- | --- | --- | --- |
| R1 | §7.6, §9.2 | **Walk grid** `Nav` ([`src/game/combat/Nav.js`](../../src/game/combat/Nav.js)), built once by `CombatSystem.load()` and on the context as `ctx.nav`: 0.5 u cells (`CELL`, two per tile) holding the ground height at the cell centre; a cell is **open** when it is a walkable tile or walk surface, not open water, ≥ 0.2 u (`CLEAR`) from every static collider (villagers are dynamic and ignored), ≥ 0.3 u (`EDGE`) from the map edge and outside every boss arena grown by 0.5 u. Neighbours connect when their heights differ by ≤ 0.55 (`STEP`, `tileMap.move`'s step: one level or a stair, never a cliff); a diagonal needs both orthogonal cells open; a **tight** cell (an enemy body of r 0.3 does not fit on its centre) is passable but costs +20 and is never cut through. `findPath` is a bounded A* (costs 10 / 14, +6 next to a wall or cliff, ≤ 6000 cells expanded, a path longer than the caller's `maxCostU` counts as unreachable) string-pulled with a body-width line test (`LOOK` 32 cells) into ≤ 24 waypoints; a start or goal in a closed cell snaps to an open one within 1.5 u. Every array is allocated at build time (a search allocates nothing); integer costs and a fixed heap order make it deterministic. `beginStep(n)` / `spend()` ration the searches: `NAV_SEARCHES` = 2 per combat sub-step (a refused enemy keeps its old path or walks straight and asks again); `warm()` runs one throw-away search at load. Cinderwatch: 192 × 240 = 46 080 cells, ≈ 24 250 open, built in ≈ 20 ms (16–48 ms on a shared machine); searches 0.01–0.4 ms, ≤ 868 cells. A context without `nav` (an old mock) chases and returns in straight lines. When the story brings or takes away colliders or walk surfaces, only the cells that change can reach are rebuilt (`buildRect`, [§27.22 K4](#2722-campaigns-revision-7)). | Chasers followed the player's recorded footsteps across level changes (§27.5 E2) and gave up on a player already standing on a ledge (KNOWN_ISSUES COMBAT-06). |
| R2 | §7.4, §7.6 (E2) | **Chase:** straight at the player while \|dy\| ≤ 0.3 and the grid line is clear (checked every 6 f, `NAV_EVERY`), otherwise along a path; the path is renewed after 60 f (`REPLAN_F`), when the player moved 1.5 u from its goal (`REPLAN_D`) or when the walk is stuck, never within 20 f of the last search (`REPLAN_MIN_F`). A waypoint counts as passed within 0.4 u (`WP_REACH`) only when the next waypoint is in a clear straight line for the body, or the enemy stands in the waypoint's own cell; a walk blocked 6 f (`CUT_BACK_F`) right after such a pass goes back and passes that waypoint exactly; every 6 f a way to the current waypoint that is no longer clear forces a new search (`_pathBad`, chase and return alike). The seek anchor restarts when the quarry moves 1.5 u (`ANCHOR_GOAL`), so kiting on a stair does not make enemies give up; a cornered archer strafes 60 f instead of pushing into a wall. **Unreachable:** no path within max(24, 2.5 × (leash + home radius)) u (`CHASE_COST`) sets `Enemy.unreachable`; the engage state gives up at once (home, calm 6 s), and touch aggro (< 3 u) respects that calm until the player is back within melee height. The footstep trail is removed. | COMBAT-06. The fix pass added the waypoint rules and `_pathBad` after the review saw a Ruins ledge archer stuck at the stair foot (its path cut a corner along the cliff), and the touch-aggro rule after a notice → give-up → return loop. |
| R3 | §7.7 | `Enemy.canMelee(ctx)`: the player within `MELEE_DY` (0.6 u) of the enemy's ground and a clear straight way on the grid (re-tested every 6 f). Goblin, slime and boar wind up or strafe only while it holds, and otherwise chase along a path. | The review saw melee enemies wind up below a ledge edge they could not reach. |
| R4 | §7.4, §7.6 (E2, G7) | **Return:** along a path home within max(40, 4 × (leash + home radius)) u (`HOME_COST`), searched again when stuck (60 f) or at the end of a truncated path. The fade-and-snap of §27.9 G7 stays only as a last resort: no path home, or `stuck` (90 f blocked / the 4 s watchdog) after 150 f, or 30 s. | Enemies walked home in a straight line; an archer stuck under a ledge visibly faded away (COMBAT-18). Probes: `ruins_archers_n#0` walks home from four spots at the Ruins stair foot in 129–162 f with no snap and opacity 1 (`tests.nav()`). |
| R5 | §7.4, §7.5 | **Zones.** `CombatSystem.zones` = the level's `region` objects with finite rects, in level order; `zoneAt(x, z, y)` = the first containing the point (a region's `minY` applies, as on the location plate). A group's zone is `zoneAt` of its centre at its ground height, the rect grown to hold its home disc (`Enemy.zone`: index or −1, `Enemy.zoneRect`; core-assigned). (1) `_wakeGroup` still wakes the whole group, but other enemies within 6 u with line of sight only when they share the zone; (2) no **sight** aggro on a player outside `zoneRect` + 3 u (`ZONE_MARGIN`; touch < 3 u and damage still aggro); (3) the leash breaks at once when the enemy is outside `zoneRect` + 3 u, and after 1 s (`ZONE_LEAVE_S`) with the player outside it — besides the 3 s far rule of §7.4. A level without regions has no zone rules; a group centred only in a map-wide region (Cinderwatch's `region_pass`) has none either. | Pack separation was proven for sight only; a chase, a fleeing player or the group wake joined two zones' packs (COMBAT-19). Flee probes (Ruins → quarry lip): two zones engaged 121 / 115 f instead of 198 / 691; chasers never passed their zone + 3 u; the three waystones stay calm (900 stepped frames each). The fix pass added the `minY` rule. |
| R6 | §9.5, §9.3 | **Numeric tags** (a deviation: §9.5 says `tag: string`). Enemy k (its creation slot, `EnemyInit.tagSlot` = index + 1) draws `newTag()` from k · 4096 + 0…4095 (cycling); player attacks and projectiles draw from `TagRegistry.next()` in [2²⁸, 2²⁹), reset by `reset()`; magma ticks use `newTag()`; splash tags are numbers; the player swing's MP record alternates between two reused objects; boulder `arc` objects are pooled. `HitSpec.tag` 0 = untagged. | One string per attack and one per magma tick (COMBAT-21). Tags never leave combat; the stepped goldens did not change. |
| R7 | §20.1, §9.3 | Hooks `stepUntil(pred, maxFrames = 600, dt = 1/60)` (frames stepped, −1 if the predicate never held), `boss.force(move \| null)`, `boss.info()`, `boss.hazards(type?)`, `path(x0, z0, x1, z1, maxU = 80)`; `enemies()` rows gain `zone`, `stats()` gains `nav`. Additive `Enemy` members `unreachable`, `zone`, `zoneRect`, `canMelee(ctx)`, `hazardList(type)`; golem brain members `force(e, move)` / `info(e)`. The fixture's combo, costs and boss tests wait for states; the boss results-card check steps 100 frames of game time; the play bot reads the boss's move through `boss.info()`. | Scripts counted frames through hit-stop and read the golem brain's internals (COMBAT-04, COMBAT-05); the 2.2 s real-time wait for the card timed out on a busy GPU. |
| R8 | §10.1, §7.6 (G3) | `Sprite3D.bodyOpacity` (0..1, default 1): an extra dither fade of the visible quad only; the shadow (proxy or billboard caster) and the blob follow `opacity`. The depth material reads its own uniform `uShadowDither` (= `opacity`): same GLSL and program key, uniform writes only. `CombatSystem._seeThrough` dithers the boss's body to 0.45 through it. | The boss's shadow and blob dithered away with its sprite (COMBAT-16). Programs unchanged (63). |
| R9 | §6.10, §8.3 (G13) | A level-up granted by the boss kill keeps its card, pillar, sparkles and chime for the results card (`_levelUpFlare`, ≈ 1.5 s after the kill). | Part of the white glare over the player at the kill (COMBAT-16). |
| R10 | §4.5, §22.1 | `CombatSystem` imports `FxQuads`, `GroundMarkers`, `FxSprites`, `MonsterSprites` and the combat UI from their own files; `vite.config.js` marks those 9 modules side-effect free (`build.rollupOptions.treeshake.moduleSideEffects`), so the engine barrel's re-exports (all kept, §22.1) put nothing into a chunk that does not use them. See X8. | Peaceful levels downloaded ≈ 44 kB gzip of combat code through the barrel (COMBAT-17). |

### 27.14 FX and UI (revision 5)

| # | Section | Change | Why |
| --- | --- | --- | --- |
| X1 | §11.2, §18 (F3) | The marker height texture always bakes at `res` 4, in row slices of ≤ 6 ms (the constructor, then a `setTimeout(0)` pump, plus ≤ 2 ms per `update()`, at least one row per slice), uploaded once at the end; `object.onBeforeRender` finishes the bake if the batch is drawn earlier. New read-only members `heightReady`, `bakeSlices`, `bakeLongestMs`; `bakeMs` is now the CPU time summed over the slices. The 40 ms budget and the `res = 2` fallback are gone. Cinderwatch: 384 × 480 texels, ≈ 18 ms in 4 slices, the longest ≈ 6 ms. | A slow bake fell back to half resolution and stairs lost their tread accuracy (COMBAT-09). |
| X2 | §11.2 (G8) | Magma is a cellular crust (F2 − F1 of a jittered grid of 1.75 cells per unit, in world texels): basalt plates (0.105, 0.034, 0.018) × (0.8 + 0.6 · cellH) alpha 0.95, a cooling band (0.5, 0.085, 0.02) × 0.7–1.1 alpha 0.86 where F2 − F1 < 0.17, cracks (1.3, 0.5, 0.09) × 0.45–1.05 alpha 0.92 where < 0.08, one plate in six molten (0.9, 0.2, 0.035) × 0.55–0.95 alpha 0.85; a slowly flowing noise on cracks and molten plates; the rim (1.5, 0.36, 0.07) × (0.8 + 0.3 · pulse) at alpha 0.8. Every colour under luminance 1.05. Program key unchanged. | The noise fill read as a smooth orange disc at game zoom (COMBAT-16); the fix pass warmed the plates and raised their alpha from 0.88 (they read purple-grey at night). |
| X3 | §11.3, §19 | Three more override-free burst presets in the existing pools: `victoryEmbers` (streak pool; the `emberBurst` colours at hdr 1.5, peak luminance ≈ 1.03; slow and rising), `victorySparkle` and `levelSparkle` (sparkle pool; `#fff0c8` at hdr 1.15, ≈ 1.01). The active burst pools stay 4. They are primed in `warmup()` and fired by `showcase()`. | At the boss's kill, 3 × 24 `emberBurst` + 24 hdr-6 `sparkle` + the 14 level-up sparkles whited the player out (COMBAT-16). The fix pass lowered the two star presets from hdr 1.3 (they still bloomed at head height). |
| X4 | §8.1, §8.3 | `BossArena.deathBursts(boss)` — 3 × 12 `victoryEmbers` across the screen at the boss's top − 1.4 (the middle one + 0.5) and 12 `victorySparkle` at top + 0.2, centred 1 u beyond the boss from the player and 0.5 u away from the camera — replaces the 3 × 24 `emberBurst` + 24 `sparkle` of §8.3 (`_bossDefeated` calls it; the old bursts remain as a fallback for an arena without it). The boss's death flash is a warm ember tint (1, 0.5, 0.2) at 0.55 for 6 f (`BOSS_DEATH_FLASH`, was white at 1.0); its 150 gold and core drop 1.2 u beyond it from the player. | COMBAT-16. Kill-frame probe: 1 200–1 300 near-white pixels round the player's head in the flash frames (mostly the player's own slash arc), 2 100–4 950 before; the collapsing boss reads briefly as a flat warm silhouette behind the player (the short `uFlash` of KNOWN_ISSUES COMBAT-03). |
| X5 | §11.5 (G9), §6.10 | The `pillar` is gold (1.05, 0.82, 0.32) (was (1.2, 1.05, 0.5), whose base read as white wings at the player's shoulders); the level-up plays 14 `levelSparkle` at y + 1.9 (was `sparkle` at y + 1); core and upgrade pickups play 12 `levelSparkle` at y + 1.9 (was 16 hdr-6 `sparkle` on the chest). | COMBAT-16. |
| X6 | §13.2, D9 | `WorldLabels.setPanels(list)` (each an `HTMLElement` or `{ el, shown() }`), called by `UI.enableCombat()` with the location plate, clock, minimap, controls legend (while shown), vitals, skill bar and boss bar (while visible): numbers, bars, pips, alerts and the reticle move to the nearest spot on screen clear of every shown panel (6 px gap); edge arrows slide inward along their ray and keep pointing at their enemy. Panels < 48 px apart merge into one zone only when their union is ≤ 1.5 × their summed areas (`ZONE_MERGE_AREA`) and neither is given `merge: false` (rev. 11, P10: the boss bar). Panel rects are read only in a `ResizeObserver` callback (re-armed by class / style changes, transition / animation ends, resizes) — never in the frame loop. New getters `HUD.locationElement`, `HUD.helpElement`, `CombatHUD.skillsElement`. `WorldLabels.update` 0.14 ms mean in the sandbox (was 0.04–0.06). Depth occlusion stays declined (D9). | Labels sat under the HUD panels (COMBAT-07). The fix pass added the area rule: merging every near pair made one legend + boss-bar box that pushed numbers in the open lower middle next to the player during the boss fight. |
| X7 | §13.2 | `DeathScreen.prime({ title, subtitle, prompt })` (getter `primed`): draws the hidden screen for 3 frames at opacity 0.004 (`.lu-death.is-prime`), then back to `display: none`; a `show()` during priming takes over. `UI.enableCombat()` calls it with `'You Have Fallen'` / `'Press any key to rise at the camp'`. | The first show cost one long frame (≈ 36 ms alone, 54–90 ms in the death sequence; COMBAT-02). Primed, every frame of it stays at 16–18.7 ms. |
| X8 | §13.1 | Additive **`UI.useCombatUI({ CombatHUD, BossBar, WorldLabels, Announcer, DeathScreen })`** (a static registry); `enableCombat(classes = registered)` builds the components from it (or from `classes`; it throws when neither holds them). `UI.js` no longer imports the combat UI; it and the barrel re-export the five classes from their own files. The combat UI's CSS moved from `ui.css` to `src/engine/ui/combat.css`, imported by those five modules. `CombatSystem.load()` calls `UI.useCombatUI(COMBAT_UI)`, then `ui.enableCombat()`. | COMBAT-17: with R10 the combat UI, its CSS and the FX modules load only with the `CombatSystem` chunk. A first version required `enableCombat(classes)` (a contract change); the review restored the argument-free call through the registry. |

### 27.15 Art and level (revision 5)

| # | Section | Change | Why |
| --- | --- | --- | --- |
| K1 | §10.2 (S6) | The `roll` pose is redrawn (`drawRoll`): side view — the big head leading with the face down, the cloaked back arched, shins and boots underneath with the hands on the shins, the hem flaring with its lining, the weapon along the back; front — the ducked crown with the boots over the top; back — the hair cap drawn after the cloak, outlined and one shade darker, with ears when bare-headed. The child build's bow is drawn at chest height (`BOW_ACTS.aim` `hc` / `b`). Humanoid combat sheets only (traveller, goblin, archer, shaman); the 86 plain-sheet hashes are unchanged. | The roll was a plain ball; the archer's string crossed its face (COMBAT-08). The fix pass redrew the back view (a brown ball in review). |
| K2 | §10.3 | The bat's side view: both wings behind a bigger, whole body (the far wing darker), a tall ear, an outlined head and a 2-px glowing eye. Contrast 2.69 (≥ 1.6). | Small and busy (COMBAT-08). |
| K3 | §15.2 | An on-demand texture `crag` (`Textures.js`, 32 × 32 px = 2 × 2 u, `normalScale` 0.7: upright Voronoi rock pieces, fissures on half the near-vertical borders, soft horizontal ledges, blue-grey stone), outside `TEXTURE_NAMES` and `preload()` (the 46 listed textures byte-identical); the generator's custom legend char **`r`** = `{ top: 'moss_stone', side: 'crag', walkable: false }` on the ridge's 324 rock tiles, set by a last pass `ridgeRock()` after all seeded scattering. No new `TILE_TYPES` char. | Cinder Ridge's `cliff` strata read as a zigzag of layered rock (COMBAT-20). |
| K4 | §15.3 | Moves (printed by the generator): the lodge (47.5, 102.5) → (46.5, 104.75), 4 × 3 without a chimney, with `lamppost_camp_w` → (43, 105.5), the lodge's flower box → (44.7, 106.6) and the camp cat → (45.1, 108.2); `campfire_camp` (47.5, 109.5) → (47.5, 110); the keep (30.5, 50.5) → (30.5, 53), 3.5 u deep, with `torch_keep` → (29, 54.87); `ruins_archers_n` (19.5, 48.5) → (19.5, 49.5) (rule 20). A tree-only avoid (`treeAvoid`) for the keep's back yard keeps the seeded scatter identical. | Roof-hidden path tiles (COMBAT-13): the keep over the lip road, the lodge over the brook walk. The fix pass moved both again against a stricter roof model (knee height, the chimney's every possible spot) and moved the campfire to keep the square open. |
| K5 | §15.5 | **Rule 13** fails (an error, no longer a printed share) when a walker's knee (0.25 u) is behind a roof at yaw 0 at any of six points of a path tile (the centre, the south edge, near both sides; points where a walker cannot stand skipped); the roof model has a 45° pitch, a 0.35 u slab pad, a 0.5 u ridge cap, 0.45 u eaves and barge boards and a chimney box at every spot the house RNG can put it. Its terrain part fails a wall or cliff ≥ 1 u above the feet that hides a walker to the waist at a tile centre, and lists where one hides only the legs (today 10 tiles of the lip road behind the rampart's merlons, KNOWN_ISSUES COMBAT-22). **New rule 20** (chase and group-wake margins): (a) no roaming member of a pack of another region within 6 u in line of sight of a roaming member; (b) the rule-19 fight ring plus a *walked* 3 u drift (`walkBall()` in `levelgen.mjs`, stopped by walls and cliffs) stays out of another region pack's sight aggro. `RULE20_ACCEPTED` (conflicts too large for a ≤ 3 u move, printed as warnings; a stale entry fails) is empty. | COMBAT-13; COMBAT-19 (the generator's part: 97 cross-region pairs checked, one conflict fixed by K4). |
| K6 | §15.3 (P6) | The marsh light gains two `fireflies` emitters over its standing stone: a steady teal core (2 particles at dy 2.2, size 0.75–0.95, hdr 3, `blink: 0`) and 6 rising motes (dy 1.3), `#8af2ff` → `#3cc6ea`, `nightVisibility: 0`. One more particle pool, no new program. | The wisps were subtle by day (COMBAT-16). |
| K7 | §15.1, §15.3 | The level now has 277 objects (57 trees: 6 hand-placed + 51 scattered, was 60; 14 emitters, was 12; 95 rocks); pass order `… ridgeWoods → clearCrowns → ridgeRock → regions`. Bram and Odo carry `script: 'shopkeeper'` (W4). | — |

### 27.16 Editor (revision 5)

| # | Section | Change | Why |
| --- | --- | --- | --- |
| D7 | §17 | Enemy previews go through an editor-only instanced batch, [`SpriteBatch.js`](../../src/editor/viewport3d/SpriteBatch.js) (`ActorPreview.enemyBatch`): per sheet and look one colour draw and one shadow-pass draw (none for bats), one engine `BlobBatch` draw (capacity 512) for all blobs; the instance buffers are filled per render pass from `intersectsFrustum` with the sprites in that pass's frustum, so a kind with nothing in view draws nothing. The sprites stay Sprite3D objects (animation, billboarding, picking, visibility, the selection outline). New groups compile in the background (the view's `compile` hook) and draw themselves until ready; `ActorPreview.primeEnemies()` spends the driver's one-time 40–110 ms first draw when the *Enemy group* tool is picked. The batch mirrors Sprite3D's lit material (keys `luminati-editor-sprite-batch-v1` / `-depth-v1`) and skips sprites with `opacity` or `bodyOpacity` < 1, `combatFx` or `lit: false`. Cinderwatch: 53 enemy sprites 145 → 15 calls, the level 580 → 455, programs 62 → 66; peaceful levels create no batch until an enemy is placed or the tool is picked. | "Enemy previews ≈ 2–3 calls each" (COMBAT-10). The fix pass added the per-pass culling (the first batch was never frustum-culled) and `editor_shell.combat.json` step 5 (look and far-view cost). |
| D8 | §17, §14.1 | A boss group's *Count* stops at 1 in the Inspector (a number field without a slider, a hint); Kind → golem or a Count edit clamps it to 1 in the same undo step (`clampBossCount`); a count above 1 from a file shows a warning and a *Check for problems* line (`bossExtraCount`). The catalog's Count (1–8), `normalizeLevel` and the files are unchanged. | COMBAT-10. |
| D9 | §17 (D5) | `Viewport3D.enemyStartTest(flier, { lazy })` answers in every layout: the built test while the 3D view is shown; while it is hidden (or before a new document's first build) `levelStartTest` — now with box colliders — plus the real TileMap colliders of the props within 4 u of each group's scatter rect (from the view's builds, or a colliders-only build, cached). With `lazy` (the 2D map's source) it returns `null` while a build of the document is due, and the dots are placed again when it is done. The D5 rule "otherwise the data-only `levelStartTest`" now applies only without a 3D view (no WebGL). | 2D-only dots could sit in a rock (COMBAT-10). The fix pass added `lazy`: the first version built ≈ 60 props for their colliders at every open, the default split layout included. |
| D10 | §17 | `Map2DView.hitTest` grades enemy hits: a click only near a group (its ring, arena edge, the 6 px round a start dot, its centre below zoom 7) yields to a **point** prop right under the click or to another group's drawn dot / badge; never to a canopy, an area marker or a bridge / boardwalk / fence the ring crosses. | Zoomed-out clicks preferred enemy groups over props (KNOWN_ISSUES ED-25). The fix pass limited the yield to point props (a ring over a bridge selected the bridge). |

### 27.17 Audio (revision 5)

| # | Section | Change | Why |
| --- | --- | --- | --- |
| M1 | §12.1 | Combat SFX envelopes start at gain 0 (`env()` left a delayed envelope's gain at the default 1.0: `swingHeavy` played a 20 ms full-gain blip, `arrow` 20 ms of raw noise); a `bump()` re-trigger first releases a still-ringing bump over ≈ 6 ms (τ 1.2 ms); stop times lengthened so every voice is ≥ 60 dB down first (decays: `stun` 0.25 → 0.18, `bossRoar` 0.35 → 0.3, `waystone` 0.6 → 0.45, its shimmer 0.5 → 0.4; `gateClose`'s thud ends at 45 Hz, was 36). Levels: `perfect` 0.16 → 0.113; `nova` boom 0.55 → 0.28, air 0.35 → 0.18; `bossRoar` 0.5 → 0.26; `slam` 0.7 → 0.49, noise 0.5 → 0.35; `gateClose` 0.5 → 0.44; `levelup` bumps 0.12 / 0.16 → 0.085 / 0.113, sparkle 0.08 → 0.056; `playerDown` 0.2 / 0.4 → 0.17 / 0.34; `stun` 0.12 → 0.1; `enemyDie` 0.3 / 0.14 → 0.4 / 0.19. `boarCharge`, `bossRoar` and `gateClose` rumble on `_combatBrown()` (a 2 s seeded brown-noise buffer high-passed at ≈ 35 Hz, built on first use). `SFX_NAMES`, `_brown`, the ambience, the song, the buses, compressor and reverb are unchanged; no combat-bus limiter (the worst stress scene peaks at −3.7 dBTP). | The objective QA of `sandbox/combat_audio.html` (COMBAT-11): leaks, −13 … −31 dB gain steps, 16 tails cut 32–50 dB under their peak, big moments 1–4 LU too loud, a harsh `perfect` / `levelup` (their 2–6 kHz band 5 dB above the brightest peaceful sound), 30.5 % of `boarCharge` below 40 Hz and DC flags. Six of its twelve checks failed on the combat commit; all pass now. |
| M2 | §12.2 | `playStinger(name, { volume = 1, duck = 0.3 })`: the additive `duck` option (the default is the old behaviour); `duck: 0` fades the playing track out over 0.35 s and ends it while the music stays on (`musicPlaying` / `musicTrack` unchanged; nothing plays until the next `startMusic({ track })`). `CombatMusic.victory()` passes `duck: 0`; `VICTORY_STINGER` is 18 beats at 108 bpm = 10 s (was 4 bars at 140 bpm = 6.86 s), so the level track starts after the stinger's last chord. | The C-phrygian boss track sounded at −10.5 dB under the D-major fanfare (minor-second clashes throughout), and the level track came in before the stinger ended. |
| M3 | §21 | New QA and listening page [`sandbox/combat_audio.html`](../../sandbox/combat_audio.html) (`combat_audio.actions.json`, `window.__caudio`): every combat SFX at its in-game volume, both stingers, the five music sections, four dense scenes and the victory sequence through the real `CombatMusic`, rendered offline and measured (true peak, BS.1770 loudness, crest, DC, attack, truncation, gain steps, leaks, 2–6 kHz, < 40 Hz, the compressor's gain reduction), with waveform, spectrogram and live playback per row; 12 checks; `identity()` pins the peaceful audio (`PEACEFUL_GOLDEN`), `compare(url)` A/Bs another module. | COMBAT-11 asked for a listening pass; this is the objective half. A human listening pass is still open. |

### 27.18 Fixed-step bot (revision 5)

| # | Section | Change | Why |
| --- | --- | --- | --- |
| T1 | §21 (I11) | Engine additions, opt-in: `Engine#manualStep` (getter / setter; `opts.manualStep`; the URL flag `?fixedstep` — any value but `0` — honoured only with `?autostart` or `?debug`): no animation loop is installed, `start()` / `stop()` only mark the state, frames advance only through `step()`; `step(realDt, { render = true })` (`render: false` runs a frame without drawing it) and `redraw()` (the render step alone, dt 0). Without the flag the engine behaves exactly as before. | The real-time bot's path and fights changed with frame pacing; it had to run alone (COMBAT-14). The fix pass restricted the URL flag (a stray `?fixedstep` froze any page). |
| T2 | §21 (I11) | The bot (`sandbox/combat_play.js`) runs in **fixed step** when the page has the flag: it steps the engine at dt = 1/60 from the level's first frame, 30 frames per real task, with a virtual page clock (`FixedClock`: `setTimeout`, `setInterval`, `requestAnimationFrame` and `performance.now()` from a fixed origin of 1e6 ms follow the stepped frames; 16 microtask turns per frame let promises settle), so the death screen's arm delay, the fades, the dialog close and the results card land on the same frame every run. The game stays on the frame that asked for a screenshot. `verify()` returns `{ summary, verdict, result, … }`: one line of exact numbers with a `digest` (the float bits of the player's and every enemy's state, every frame), `trace` (the digest every 10 s of game time) and `pace` (real ms per 10 s). `until()` stops a loop left over from an eval the harness gave up on; budgets 120 s (`until`) / 150 s (`verify`). | The same tree now gives the same digest on any GPU load (proved on frozen copies of the tree, with and without a concurrent run). |
| T3 | §21 | Scripts: `combat.play.json` starts with a `goto` to `game.html?level=cinderwatch-pass&autostart=1&fixedstep=1` (any `--page` / `--query` works); `combat.play.fast.json` = `start({ renderEvery: 4 })` (the same digest, about twice as fast; keep the program check on the full script); `combat.play.human.json` (W6); `combat.play.realtime.json` = `start({ fixed: false })`, the old real-time run for feel checks (run it alone). | — |
| T4 | §21 | Caveats: in fixed step the combat tick timings read 0 and `__luminati.loadMs` is meaningless (eval steps measure real time with `Date.now()`); CSS transitions still run on the wall clock; a fixed-step run is not the same run as a real-time one. | KNOWN_ISSUES TOOL-17. |

### 27.19 Balance and shop (revision 5)

| # | Section | Change | Why |
| --- | --- | --- | --- |
| W1 | §7.1 | Cinder Bat HP 18 → 24, ATK 7 → 8 (boss adds at Lv 5: 32 → 43 HP); Cinderheart ATK 24 → 22. The golem's HP (1800), phases, moves and brain constants are unchanged. | The Hollow Mire was barely a step up from the glade, and the boss's bat adds were trivial; a human-like player at ≈ 30 % uptime fell in phase 3 in most runs (COMBAT-12). |
| W2 | §6.1 | `upgrades` = `{ maxHp, maxMp, attack, def }`; DEF = `4 + (L − 1) + upgrades.def` (`defFor(L, up = 0)`); `PlayerCombat.upgrade(kind, amount = null)` gains the optional amount (default the chest's `UPGRADES`) and the kind `def`. `setPlayer({ upgrades })` replaces those totals and refills HP / MP. | The shop's wares (W3). |
| W3 | §6.12, §9.1, §9.6, §20.2 | **The gold sink.** `SHOP_WARES` in `rules.js`: the Healing Draught (25, repeatable, up to the carry cap), Whetstone (ATK +2, 120), Ironbark Tonic (max HP +15, 90), Warding Charm (DEF +3, 150) — the last three once per session. The NPC script **`shopkeeper`** (`dialogue.js`; `NPC_SCRIPTS` gains `'shopkeeper'`): the NPC's `dialogue` pages (all on the first visit; later the last page, with *Tell me again* last in the menu to replay the others), then a dialogue-choice menu — *Nothing more* first (mashing confirm never buys), then every ware not sold out with its gain and price, marked *(not enough)* when the gold does not reach — repeated after each purchase; the menu line shows the gold, ATK and DEF; a bought upgrade's toast shows the change (`Obtained: Whetstone — ATK 20 → 22`); refused while engaged (like resting). On a peaceful level it plays the NPC's own dialogue and action. `buy(item)` → `{ ok, reason: 'gold' \| 'full' \| 'item' \| 'sold' }`; `priceOf(item)` covers the wares; new `shopOffers()` → `[{ id, name, price, gain, once, upgrade, sold, available, reason }]`; event `purchase(item, price)`; `state().combat.shop = { purchased: [ids] }`. Bought wares stay bought through death and rest (like opened chests); `reset()` restocks them. A plain `action: 'shop'` NPC still asks for its one item, and on a combat level may now sell a ware by name. | Gold piled up (454–634 by the end) with only draughts to buy (COMBAT-12). The fix pass added *Tell me again* (Odo's boss hints were unreachable after the first visit), the stat line, *(not enough)*, the engaged refusal, and raised the Warding Charm to DEF +3 (+2 took ≈ 6.7 % off the damage at Lv 5 for 150 gold; +3 ≈ 9.7 %). |
| W4 | §15.3, §15.6 | Bram and Odo run `script: 'shopkeeper'` (Odo also `action: 'shop'`, `item: 'Healing Draught'`); Bram's second page and Odo's fourth introduce the wares. Coverage requires a `shopkeeper` NPC at the camp and at the Quarry Waystone. | — |
| W5 | §8.3 | Measured (fixed-step bot: expert and a seeded human model, full routes and boss-only probes; the stepped greedy runs): greedy 39.9 s whole / 14.0 s phase 3 at Lv 5 (34.7 / 11.4 s with every chest and ware — Lv 5, ATK +5, max HP +35, max MP +10, DEF +3); the human model at 30–35 % uptime 83–114 s (mean 95.5 s), all 18 human probes 72–114 s; an expert 45–87 s without a fall in 8 runs. The human model still falls in phase 3 in 7 of 18 probes (0.72 falls per run, was 1.28); zones: glade 0 damage, the Ruins 94–110 s / 0.24–0.74 of max HP, the Mire 50–70 s / 0–0.29, the quarry 74–181 s / 0.14–0.96 (the hardest normal zone in 6 of 8 runs); gold left at the end 158–286. Levels unchanged (Lv 2 after the glade, 3 after a branch, 5 at the boss). | A human play-test of phase 3 remains (KNOWN_ISSUES COMBAT-12); the next data levers are Cinderheart ATK 21 or phases [0.70, 0.30]. |
| W6 | §21 | The bot's balance settings: `start({ route: 'ruins' \| 'mire' \| 'full' \| 'boss', skill: 'expert' \| 'human' \| { reaction, miss, burst, pause, healAt, skillDelay, drinkBusy, seed }, shop, at, kill, player, delay })` — the human preset reacts 0.25 s late, misses 20 % of telegraphs, attacks in bursts at ≈ 30 % uptime, uses skills 2 s late and drinks below 30 % HP even mid-combo; `report()` adds `zones`, `bossAttempts`, `damageBy`, `bought`, `goldSpent`, `draughtsDrunk`, `bossUptime`, `segments`; after a fall at the boss the bot restocks draughts from Odo; `verify()` also requires the Whetstone bought at Odo's. New `combat.play.human.json`. The fixture gains `tests.shop()` (and a menu screenshot) and `tests.zones()`; `combat.boss.cw.json` the equipped greedy run (`greedy({ level, upgrades })`). | — |

### 27.20 Final verification (revision 5)

| # | Section | Change / result |
| --- | --- | --- |
| V4 | §2, §23 | The four peaceful level files byte-identical; `make-cinderwatch-pass --check` and `make-sample-hamlet --check` byte-identical, Starfall `--out` `cmp`-identical; the round trip (and an editor save round trip after *Level settings › Apply*) byte-stable for all 5 levels. §16 fingerprints: Emberfall 231 calls / 57 programs / 12 lights, Willowmere, Brightwater and Starfall identical to the baseline (triangle counts wobble by ≤ 30 between runs); editor stats of Emberfall (576 / 60) and Starfall (915 / 62) unchanged; `combat.peaceful.json` 57 / 59 programs; the 86 sheet hashes unchanged; `identity()` of the peaceful audio true. |
| V5 | §21 | `enemy_ai` 141 / 141 (0.054 ms per sub-step); combo goldens 21 · 13 · 23 = 57; the fixture's greedy run 38.933 s; `combat.boss.cw.json` greedy 39.883 s, equipped greedy 34.733 s, boss labels within 0.6 px of their anchors; `tests.nav()`: home in 129 / 141 / 147 / 161 f, climbs 148 / 127 f, no give-up while kiting; every other §21 script clean. Stepped goldens against the combat commit moved only for intended reasons: the standing ring hit 20 → 18 (golem ATK 22), the greedy run 39.083 → 39.883 s (the bat adds' 43 HP), the stairs test's engage frame 143 → 146 (paths), bat HP 18 → 24 / adds 32 → 43, and unasserted pool counts (fx 35 → 33, pickups 35 → 32 in `combat.boss.json`: the deferred level-up flare and the new death bursts). |
| V6 | §18 | Cinderwatch: ≈ 163–164 calls / ≈ 611 900 triangles / 12 lights / 63 programs at the spawn, 277 objects; ≤ 188 calls per zone with the enemies hidden; worst 229–231 of 300 with woken enemies; tick p50 / p95 0.2 / 0.3 ms; `combat.programs.json` 63 = 63 with a max frame gap of 18.5 ms — run alone (on a shared GPU its gap assertion fails even on the combat commit's code, KNOWN_ISSUES TOOL-18). Editor on Cinderwatch 455 calls / 66 programs. |
| V7 | §21 | Bots: `combat.play.json` and `combat.play.fast.json` identical — `ok \| fixed done \| f 18261 (304.350 s) \| Lv 6 xp 37 gold 163 potions 4 hp 195 \| kills 36 deaths 1 chests 5 pickups 104 \| boss down 44.483 s [11.133 19.567 13.783] \| … \| digest 54c13fa2` (all three wares bought); `combat.play.human.json` digest `171d83e6` (390.7 s, the boss won first try in 75.0 s with 2 draughts); `combat.play.realtime.json` ok (316.7 s, the boss in 57.1 s, one planned fall; it bought two wares). Every run: 0 page errors, console errors, warnings and failed requests. |
| V8 | §18 | Production build: a peaceful level fetches `main` (72.6 kB gzip), `LevelStorage` (99.0) and the shared `WeatherLook` chunk (225.8) — never `CombatSystem` (77.9, with the combat UI), `defs` (11.5) or `CombatSystem.css` (5.8); `main.css` 13.9 kB gzip (was 18.8); the editor links only `editor.css`. Peaceful JS gzip 372.9 kB before combat → 422.5 on the combat commit → ≈ 397 now (the rest: KNOWN_ISSUES COMBAT-23). |

### 27.21 Type-check pass (revision 6)

The type-check pass (2026-09-30)
wrote the §9 and §20 interfaces as types from the code — [`src/game/combat/types.d.ts`](../../src/game/combat/types.d.ts)
and the typedefs of [`defs.js`](../../src/game/combat/defs.js) — and checked the core, the brains,
the hooks and the enemies sandbox's mock against them. It changed no runtime code; these rows
record where the text above and the code differ (each is also noted on the member in
`types.d.ts`).

| # | Section | Change | Why |
| --- | --- | --- | --- |
| J1 | §9.2 | `ctx.spawnAdd(kind, x, z, level)` drops `level`: core's `_spawnAdd(boss, kind, x, z)` has no level parameter, and adds are pooled at `ADD_LEVEL` 5 — the value `golem.js` passes — so nothing changes at run time. The type keeps `level`. | Found when typing `CombatSystem._makeContext` (a parenthesised cast forwards the argument there now). |
| J2 | §9.2 | `ctx.emit(event, e, …args)` forwards one extra argument: core's `_onSignal(event, e, a)` reads only the `bossPhase` phase; no brain passes more. Typed `emit(event: BossSignal, e, phase?, b?)`. | As J1. |
| J3 | §9.2 | "Every member is always present" and "a mock implements exactly this list": the enemies sandbox's mock `PlayerView` has no `swing` (§27.1 I7) or `sealed` (§27.9 G4), and its `action` is `'a1'` where core uses `'attack'`; the brains tolerate both (`P.swing ?? 0`, a truthiness test on `sealed`), so the type marks `swing` and `sealed` optional. `marker(spec)` accepts a partial spec, like `setMarker` (core fills in `MARKER_DEFAULTS`); `fx()` returns core's boolean (false when the pool is full), typed `void`; `enemiesNear`'s `out` stays required although core defaults it. | The mock is checked against `CombatContext` too. |
| J4 | §9.3 | `EnemyInit` also takes `tagSlot` (§27.13 R6); `group` may be null or undefined (the boss's adds; the Enemy reads it with `?.`); `arena` is the `BossArena`, through which core also reaches `center`, `close?.()`, `open?.()` and `deathBursts` (and the fixture `containsGrown`) — typed `EnemyArena` with those optional members. | The old `EnemyInit` typedef in `Enemy.js` typed `group`, `def`, `sheet` and `arena` as `object` and lacked `tagSlot`. |
| J5 | §9.4 | `ENEMY_DEFS` has fields §9.4 does not list: goblin `strafeSpeed` and boar `chargeSpeed` (data only — the brains use their own constants), golem `epithet` and `phaseSpeeds`. `scaledDef` adds `kind`, `level`, `elite` and `guaranteedHeart`. Typed as `EnemyDef` / `ScaledEnemyDef` (JSDoc in `defs.js`, re-exported by `types.d.ts`). | — |
| J6 | §9.5 | `HitSpec.tag` is a number, 0 = untagged (rev. 5, §27.13 R6; the `tag: string` of the text is the older form). `ProjectileSpec`: `arc.apex` is optional (default 2) and `speed` / `range` / `radius` default to 10 / 12 / 0.2 in `Projectiles.spawn`; `vy`, `poise`, `pierce`, `splash`, `arc` are optional. The type keeps `HitSpec` `mv` / `kb` / `tag` and `ProjectileSpec` `dirX` / `dirZ` / `speed` / `range` / `radius` required, as the contract does (KNOWN_ISSUES TC-04). | — |
| J7 | §9.5 | `HitInfo.source` lists `'enemy'`, but no hit produces it: sources are `'melee'`, `'skill'`, `'projectile'` (`PLAYER_HIT_META`), and the player is hurt through `PlayerCombat.hurt` with its own record `{ damage, kb, kbDirX, kbDirZ, knockdown }`. `'enemy'` stays in the union (additive). | — |
| J8 | §20.1 | `boss.info()` also returns `alive` (AUTOMATION_API.md §3.4 lists it; the `hooks.js` comment did not); `press()` / `hold()` accept any string and return false for a name that is not a `CombatAction`. `window.__game.combat` is checked against `CombatHooks`. | — |
| J9 | §7.4, §9.3 | The `Brain` type has every member optional (the golem has no `engage` / `attack`, the other kinds no `update`), but `Enemy` calls `engage` and `attack` unguarded for every kind except the boss, and `update` for the boss: a new non-boss brain must have `engage` and `attack`. Each brain is `/** @satisfies {Brain} */`, its methods typed `@type {Brain['…']}`. | — |
| J10 | §7.7 | Not a type error, found by the contract review and confirmed: the goblin's back-hop pattern `MELEE_ACTION` never matches Whirl Slash (action `skill1`), and there is no `rollslash` action (the roll slash runs as `attack`). So goblins do not back-hop from Whirl Slash. Not fixed by the pass (it changed no runtime code) — KNOWN_ISSUES COMBAT-24. **Fixed 2026-10-01:** `MELEE_ACTION` is `/^(attack\|skill1\|a[123])$/` (combo steps and the roll slash, Whirl Slash, the sandbox mock's swings). | — |

### 27.22 Campaigns (revision 7)

Additive (2026-10-07, [CAMPAIGN_FORMAT.md](../specs/CAMPAIGN_FORMAT.md)): a
campaign switches between combat and peaceful levels inside one page, so the combat system can now
be created and disposed more than once per page.

| # | Section | Change | Why |
| --- | --- | --- | --- |
| K1 | §4.5, §9.1 | `CombatSystem.dispose()` undoes what `load()` installed on the shared objects: the key bindings it replaced (`input.saveBindings()` before `addBindings`, `restoreBindings` on dispose), the mouse buttons (`input.disableMouseButtons()`) and the combat UI (`ui.disableCombat()`) *(rev. 14: the pad bindings and `rig.stickZoom` are gone)*. `Game.swapLevel` disposes combat before the next level is built, so a next combat level installs its own. | A peaceful level after a combat level must not notice combat: no combat HUD, bindings or `window.__game.combat` (the campaign tour checks it). |
| K2 | §6.1 | `exportProgress()` → `{ level, xp, gold, potions, upgrades, wares }` and `importProgress(p)` (clamped; full HP / MP / SP): the campaign carries the player's progress from one combat level to the next. `openedChests()` / `markChestsOpened(ids)`: chests opened on an earlier visit stay open and empty. Enemies are back on every visit *(revision 8, K5: a defeated group stays defeated until a waystone rest)*. | — |
| K3 | §19 | A combat level reached by travel gets the warm-up `init` gives the first level (`combat.warmup`, both compiles, five frames, `endWarmup`), behind the fader: the quarry of the demo campaign keeps 63 programs through `showcase()`. | No program may compile during play. |
| K4 | §7.6 | **Partial walk-grid rebuild** (2026-10-07, KNOWN_ISSUES STORY-04). `Nav.build(blocked)` remembers `blocked` (`nav.blocked`); `Nav.buildRect(minX, maxX, minZ, maxZ)` (world units; returns the cells whose flags it recomputed) recomputes the heights and open bits of the cells whose centre lies within `CLEAR` (0.2 u) of the rect, plus one cell, and the wall / tight bits one cell further (the wall test reads the 8 neighbours, the tight test the ground 0.3 u from the centre) — 2 cells (1 u) beyond the rect grown by 0.2 u — and keeps `stats.open` / `stats.tight` by difference: `h`, `flags` and the counts end byte-identical to a full `build` of the TileMap as it is (a rect that is not one — NaN, min > max — rebuilds everything). The search state needs nothing (each search starts a new generation of `_seen` / `_closed`). `CombatSystem.rebuildNav(rect = null)`: with `{ minX, maxX, minZ, maxZ }` — the union of the changed colliders and walk surfaces, as `World.applyStory` returns it — `buildRect` on it; without, the full build as before. Measured (`sandbox/combat.navrect.json`): 0 mismatches against a fresh full build in 300 random changes on Cinderwatch and 150 each on Gildhaven and Starfall Vale (colliders and walk surfaces added and removed, bridges with posts, at cliffs, stairs, water, the boss arena and the map edge); a 10 × 3 u bridge with four posts (275 cells) 0.05–0.1 ms against a full build of 5 ms on Cinderwatch (warm; ≈ 20 ms cold at load) and 14–20 ms on the 128 × 128 levels. The fixed-step bot's digest is unchanged (no story there). | A presence change on a combat level rebuilt the whole grid at once: 14–42 ms on a big level, one hitch per change. |
| K5 | §6.12, §9.1 | **Defeated groups stay defeated** (revision 8, 2026-10-07, KNOWN_ISSUES CMP-03). `defeatedGroups()` → the ids of the level's enemy groups whose every foe has fallen (a boss's adds do not count; present or not); `markGroupsCleared(ids)` → those foes are simply not there: `Enemy.vanish()` (hp 0, state `dead`, not drawn — no brain call, burst or fade), no XP, loot, `kill` event (so no story `cleared` event) or kill count; a boss among them sets `bossDefeated`, leaves the map and its arena stays open. The campaign saves the list per base level (`CampaignState.cleared`, [CAMPAIGN_FORMAT.md §7](../specs/CAMPAIGN_FORMAT.md#7-saved-games)) whenever it saves in the level or leaves it, and gives it back as the level is entered (`CampaignRuntime._restoreCombat`, after the chests). A waystone rest (`resetEncounter({ full: true })`) brings the fallen back in place as before, so their groups leave the list; a defeated boss stays on it. Checked by [`sandbox/campaign.cleared.json`](../../sandbox/campaign.cleared.json): the quarry's floor pack killed, gone after a travel out and back (no kill, drop, XP or story run), back after a rest, gone again after a reload and Continue. | A place started over on every visit (KNOWN_ISSUES CMP-03). |
| K6 | §4.5, §7.6, §9.1, §20.2 | **Live enemy groups, chests and waystones** (revision 8, KNOWN_ISSUES CMP-04). `enemy`, `chest` and `waystone` are `LIVE_STORY_TYPES` (`Travel.js`): a campaign keeps every one in the level it builds, so `load()` creates every group (all kinds' sheets, every sprite, warmed by §19) and the World builds conditioned chests and waystones as story groups. `applyPresence(present)` (StoryRunner.applyPresence, after `World.applyStory`; only objects with a `when` / `unless` are read: 0.1 ms median, ≤ 1 ms in the check) keeps the absent ones out of play: an absent group's foes are hidden and dormant (`_absent`, in `_hidden` like the unspawned adds: no AI, hits, minimap dot, `state().combat.enemies` count — `absent` counts them —, `enemies()` / `wake` / `kill` / `damage` hooks skip them); one taken mid-fight drops the lock-on, aggro, tokens, markers and projectiles, the living are put back home at full HP, and its boss's fight ends (`_resetBoss`: gate open, adds hidden, bar off); a boss's arena of an absent group closes nothing (`BossArena.present`: no exclusion in `_moveGround` / `_moveFly`, the walk grid's `blocked` test opens it — `nav.buildRect` on its rect —, its map marker `hidden`). A group that comes back spawns at home (`reset`, no reward); its fallen stay fallen. `resetEncounter` and the `reset` hook keep absent groups hidden. Chests: `absent` (not discovered, opened or on the maps — the marker's `hidden` getter —; an opened chest that comes back stays `disabled`, which `World.applyStory` would otherwise clear); waystones: `Waystones.setAbsent` (not attuned or rested at; the checkpoint it held falls back to the spawn). Checked by [`sandbox/combat.presence.json`](../../sandbox/combat.presence.json) on the combat fixture with conditions (54 programs at load = after every change). | Enemy groups, chests and waystones followed their conditions only on entering. |
| K7 | §4.5, §19 | **Combat's burst pools released** (revision 8, KNOWN_ISSUES CMP-05). `warmup(far)` records the burst pools its bursts created (`Particles.burstPools()` before and after: the `hitSpark` streak pool and the `healGlow` star pool, plus `splash` / `sparkle` on a level without waterfalls) and `dispose()` releases them (`Particles.releaseBurstPools`: meshes out of the scene, geometry and material disposed, the cached configs forgotten), so their programs go: the demo's Mill Road keeps 58 programs after the quarry (60 before the fix). A combat level reached again re-creates them in its travel warm-up (`showcase()` compiles nothing). The fixed-step bot's digest is unchanged (`1d81f069`). | Leaving a combat level for a peaceful one kept the combat bursts' pools. |

### 27.23 The pixel UI and languages (revision 11)

Additive (2026-10-09 / 10, [PIXEL_UI.md](../specs/PIXEL_UI.md), [I18N.md](../specs/I18N.md)): the
combat UI redrawn after mockup G · Gilded Today in English, Japanese and Simplified Chinese, then
re-fitted after the review. Every class name, getter, test hook and pool of §13 is kept; the
look described in §13.2's bullets is superseded by PIXEL_UI.md §5 and
[ui.md §10](../architecture/modules/ui.md#10-combat-ui-combat-levels-only). The fixed-step bot's
digest is unchanged (`1d81f069`) and the program count after warm-up equals the count after a full
fight (63 = 63).

| # | Section | Change | Why |
| --- | --- | --- | --- |
| P1 | §13.1, §13.2, U2 | The five components are pixel art at the UI root's scale (`--px`, `--fpx` = ⌈px / 2⌉; U2's private `--lu-px` is gone), placed as groups in art px of G's 640 × 360 frame: the vitals a `tl` group under the place plate (36 art px down, 42–43 in CJK), the skill bar a `br` group, the boss bar a `bc` group, the cards `tc`, the death screen `mc`. `CombatHUD.js` exports `anchorGroup(el, at, x, y, w, h, sc)` for elements the components keep. | The mockup. |
| P2 | §5.2, §13.2 | Every combat string is in `src/game/combat/strings.js` (the `combat` namespace, registered by the `CombatSystem` constructor before `ui.enableCombat()`): the legend rows (`{ keys, label, id }`), the pad hint (`t('combat.padHint')`; `PAD_HINT` stays as its English source — *rev. 14:* both removed), toasts, the death screen, cards, the shop's menu. Enemy, ware and place names are translated by id; identities stay English (`buy(name)`, `state().combat`). Additive: `shopOffers()` rows gain `label` and `gainLabel`; `wareLabel(item)`, `displayName(e)` (an elite's bar), `upgradeText(what)` (`upgraded.*` sentences per language), `Checkpoint.place` and `placeName(cp)`. Chinese loot gold reads `+{n} G`. `pixelSvg` / `svgUrl` (U10) stay exported, unused. | Three languages. |
| P3 | §6.11, X7 | `UI.enableCombat()` primes the death screen once `fontsReady` has resolved, with the translated title and prompt; the stepped vignette costs ≈ 18 ms per screen size (KNOWN_ISSUES COMBAT-02). | The prime must render the texts and faces the screen will show. |
| P4 | §13.1 | `BossBar` sets the root class `lu-root--boss` from `show()` until 600 ms after `hide()` (at once on `dispose()`); the controls legend steps aside under it and under the death screen; `WorldLabels` stops counting a panel CSS hides. | G's combat screen has no legend; it ran under the boss's cartouche and bar. |
| P5 | §13.2 | `Announcer.announce(…, { y })`: the card's top in art px (a number, or a function read when the card shows). Combat puts a level card at 108 while the area banner shows and the results card at 104 (`CombatSystem._announceAt`). | Cards covered the area banner. |
| P6 | §13.1 | The skill bar and the purse dim to 0.55 in a dialogue (no clicks); `is-tight` hides them only where the dialogue window would overlap (below 632 art px wide: 1024 × 768). The dialogue window narrows clear of a shown skill bar (`DIALOG_RIGHT` follows it). | The dialogue and the skill bar shared a corner on small screens. |
| P7 | §13.2 | At an odd px (1920 × 1080) the English slot names and keycap digits take G's 5-art-px cap in Jersey 15 at one device px a font pixel (`slotNameFace`, `keyDigitFace`); the slots stay 30 art px apart unless their names need more. A crit is Jersey 10 at twice the half-size font pixel, a 4 : 3 step over a hit. A Japanese or Chinese gains line has the numbers' `ol8` outline. | At px 3 names ran into each other, a digit outgrew its keycap and a crit was the size of a hit. |
| P8 | §13.1 | The boss bar is max(220, min(334, artW − 260)) art px wide; a long boss name is cut to keep room for the epithet and the gems. | It ran under the skill bar at 1024 × 768. |
| P9 | §13.2, X6 | Edge arrows stay at least 19 art px apart along the border; the area banner's card is a keep-out zone while it shows (`PanelSpec.box`); the labels' boxes are their drawn art and line boxes at every step of the motion, so `panelOverlaps()` passes at px 2 and 3. | Two arrows read as one; labels ran over 'MOSSY GLADE'. |
| P10 | §13.2, X6 | `PanelSpec.merge` (additive): `false` keeps a panel's keep-out zone apart from every near panel's; `UI` passes it for the boss bar. | The skill bar + boss bar union measured 1.39–1.50 × their areas (1024 × 768 in every language: the boxes overlap by 20 px; Chinese at 1280 × 720: the CJK cartouche is 12 px taller), under the 1.5 rule, and the merged zone covered the open lower middle in boss fights (numbers, bars and the reticle there pushed 16–49 px off their anchors: COMBAT-07 again). Kept apart: drift ≤ 0.42 px at 1024 × 768, 1280 × 720 (zh), 1600 × 900 and 1920 × 1080. |
| P11 | §13.1, P4 | `Announcer` sets the root class `lu-root--results` while a results card shows; the controls legend steps aside under it as under `lu-root--boss`. | The boss bar hides 2 s after the kill but the results card stays 7 s: the legend came back in the middle of the results, and at 1024 × 768 the card's lower left corner covered its top right. |
| P12 | §9.8, §13.2, P2 | **Names by identity** (content text keys, [I18N.md §4](../specs/I18N.md#4-content-text)). `displayName(e)` shows a named group's name as a term (`term`; a group named as its kind, Cinderwatch's *Cinderheart*, reads as the kind's name where no table has the term), else the kind's name; `wareLabel(item)` a ware of `SHOP_WARES` by its id, any other item as a term; the results card's level name is a term. `Checkpoint.unnamed` (additive): a waystone whose object has no name (`name` keeps the English `Waystone`); `placeName(cp)` shows it as `t('game.default.waystone')`, a named one as a term. The chest's and an unnamed waystone's examine texts are the UI strings `game.default.chest` / `waystoneText` (`InteractText.linesDefault`, `speakerDefault`). Identities stay English (`state().combat`, `buy(name)`, the save). The fixed-step bot's digest is unchanged (`1d81f069`). | Names are identities: translated by the name, not by where it is written; code defaults are UI vocabulary. |

Checked by `sandbox/combat.hud.tour.json` (in the game, en / ja / zh at 1024 × 768, 1280 × 720 and
1920 × 1080: the legend beside the boss bar, the results card and under the death screen, cards vs the banner, the
banner keep-out, skill-name gaps, edge spacing) and `ui.combat.actions.json` (the open-lower-middle
probe expects 6 panels: the legend steps aside under the boss bar).

### 27.24 A party of four (revision 12)

Additive (2026-10-11):
Cinderwatch Pass gains two companions, and its data is balanced for the player with all three —
a static table, no scaling by the party's size; alone the pass is hard by design. No rule of the
combat code changes: the level's enemy groups and banners (`tools/make-cinderwatch-pass.mjs`)
and the golem's HP (`defs.js`) are data. The companions' side of the fight is §28.

| # | Section | Change | Why |
| --- | --- | --- | --- |
| Q1 | §15.3 | **Two more companions** ([PARTY.md §9](../specs/PARTY.md#9-the-demo-the-companions-of-cinderwatch-pass), [cinderwatch-pass.md](../design/levels/cinderwatch-pass.md#the-companions-and-the-story)). Sister Ilse (`ilse`, cleric preset — her staff makes her a mystic) stays at (50.5, 111.5) as a `post` villager facing down (her wander 1.0 and speed 0.7 kept: her keep-clear disc, so the scatter, is unchanged), `title: 'Keeper of the Waystones'`, with a talk script (`ILSE_TALK`): her three pages on waystones and an offer, `party join ilse as mystic support` (the party's healer). Rook (`rook`, new; `hunter` preset with the `spec` `ROOK_LOOK` — his bow makes him a ranger) stands at (40.5, 112.5), south of the sparring yard, `post`, facing right, name plate `#a58ad8`, `title: 'Scout of the Cinderwatch'`, two fallback pages and `ROOK_TALK`: `party join rook as ranger balanced`. Both scripts have Sela's shape: as a member *Tactics…* (`party menu`), *Part ways* (asked twice: `party leave`, `home`), *Lead on*; a full party (`if party >= 3`) hears no offer. Sela's offer gains that full-party line, and her join line an `if party = 1` / `else` pair ("Then the watch marches with you…" when Ilse and Rook joined first). Story events: `ev_rook_ruins` (the Bramble Ruins inside their outer wall, x 4–41, z 44–71.5, `if: party:rook`: `emote rook !`, a bark, `party rule rook hunter` — *Hunt Casters*), `ev_ilse_caldera` (the caldera stair, `if: party:ilse`: a bark); `ev_sela_caldera` runs `if: party:sela and not party:ilse` (Sela turns to *Support* only when Ilse is not there to heal). 283 objects (was 280: Rook and the two events); nothing of the scatter moved. | The camp's sister should join, with an archer beside her; with Sela the party is full (at most 3 companions) and holds one member of each class. |
| Q2 | §7.1, §8.3, §15.3, §15.5 | **Balanced for a party of four.** The glade is fought by three (Rook and Ilse join at the camp), the rest by four (Sela at the Crossroads). Groups (count × level), before → after: the glade's slimes 3 / 4 / 3 → 4 / 5 / 4 and goblins 2 → 3, Lv 1 → 2; the Ruins' gate goblins and slimes Lv 2 → 7, the court 2 goblins Lv 3 → 3 goblins Lv 8, the shaman Lv 3 → 8, the archers Lv 2 → 7 (west) and 3 → 8 (north); the Mire's south bats and slimes Lv 2 → 6, the islet and north bats, the shaman and the goblins Lv 3 → 7; the quarry Lv 4 → 8 (Old Ironhide too); Cinderheart Lv 6 (display only), **HP 1800 → 5200** (`ENEMY_DEFS.golem.hp` — Cinderwatch is the golem's only level). Hostile foes 50 → 55 with the boss; more would break rule 15 (its peak is now exactly 30, at (56, 70)), so the levels carry the rest (`scaledDef` unchanged: HP +20 %, ATK +12 %, XP +25 % a level). The Ruins stay the harder branch (Lv 7–8), the Mire the gentler (Lv 6–7). XP: the whole glade 149 (was 84), the Ruins 395 (189), the Mire 321 (189), the quarry 581 (370), Cinderheart 400; the player meets Cinderheart at Lv 6 (was 5). **Nothing scales with the party:** `ENEMY_DEFS` (but the golem's HP), `scaledDef`, the token budgets (melee 3 / ranged 2) and the companions' numbers (`ALLY` — its `partyAtk` included —, `CLASS_STATS`) are unchanged. Ferryman's Lantern's two slimes are unaffected (the slime's data is unchanged). | The solo table was too easy for the full party. Measured beside it (the bot's human model, §27.19 W6): the Ruins 59.6 s / 0.27 of max HP (the companions took 11 of 12 kills), the Mire 52.3 s / 0.20, the quarry no damage taken on either route, Cinderheart 42–45 s — about half the solo targets of KNOWN_ISSUES COMBAT-12 — and the companions killed Old Ironhide before the bot's planned fall. Balanced for four, not scaled by the party's size: solo play is meant to be hard. |
| Q3 | §15.5, §15.6 | `validate()` rule 16 also checks each banner's `· Lv a–b` against the level range of the hostile packs at home in its zone (the first region holding the home). The four banners: `Slimes and goblins · Lv 2`, `Goblins, archers and a shaman · Lv 7–8`, `Bats, slimes and a shaman · Lv 6–7`, `Ironhide boars and archers · Lv 8` (translated anew in ja / zh). `coverage()` gains three rows: a villager who joins as a warden, a ranger and a mystic (`party join … as <class>`) — Sela, Rook, Ilse. The level's `description` says it is balanced for a party of four. | The banners name the danger and can no longer drift from the table; the coverage rows keep the party the balance assumes. |
| Q4 | §21, §23 | **The play-through bot plays beside the party** (`sandbox/combat_play.js`). New task `join`: talk to the villager (every page, its offer's *Walk with me*); it fails unless the villager is a member then. The plan recruits Rook and Ilse at the camp after the drill reward and Sela at the Crossroads after the rest (tasks marked `party: true`). Start option `party` (default true; `false`: alone, no `join` task, `/solo` in the summary). `verify()` wants the party of three at the end (with `party`). `summary().line` adds `\| party 3 kills <n> downs <n>`; `report()` gains `party` (`members`, `kills`, `dmg`, `hurt`, `downs`, `healed`, `playerDmg`, `playerKills`) and per zone `allyKills` / `allyDowns`. The planned fall beside Old Ironhide: with a party its members hold back (`__game.party.rule(id, 'passive')`, the test hook — a player would pick *Hold Back*) while the player falls, and the respawn task gives them their rules back; with no Old Ironhide left (a fight woke and killed him first — the expert alone does) the fall and its respawn check are skipped, a note, not a failure (`verify()` still wants a death and a respawn on the Ruins route). Fixed step: a chunk the game loads mid-run (the party's, at the first join: `Game.ensureParty` → `_partyLoad`) arrives in real time; `runFixed` now waits for it between two frames (`chunkLoads`), so the run no longer depends on how fast frames go. | The level is balanced for the party, so its play-through recruits it. Before `chunkLoads`, `combat.play.json` and `combat.play.fast.json` gave different digests (`f0646668` vs `60e442e4`). |
| Q5 | §8.3, §18, §21 | **Measured** (fixed step). The human model beside the party, three runs (seed 1 and 2 on the Ruins route, seed 1 on the Mire; per zone time / damage taken in shares of max HP): the glade 28–35 s / 0–0.06, the Ruins 65 s / 0.46 and 99 s / 0.32, the Mire 61 s / 0.18, the quarry 77–98 s / 0.19–0.32, Cinderheart 87 s (1 draught), 95 s and 153 s (5 draughts; all three companions down in phase 3; won); companions down 0–3 per run in the boss fight, never elsewhere; the player's own kills 46–51 % (18–20 of 39–41). `combat.play.human.json`: 477.1 s, Lv 6, 39 kills, Cinderheart in 85.1 s, no companion down, digest `8c4ef71b` (was `920a4269`). `combat.play.json` = `combat.play.fast.json`: `ok`, f 21924 (365.400 s), Lv 6 xp 483, kills 39 (companions 9), deaths 1 (the planned fall), chests 5, pickups 133, Cinderheart down in 57.917 s [16.083 22.000 19.833], digest `cf165213` (was `1d81f069`, alone). Alone (`start({ party: false })`, report only): the human model on the Ruins route drinks 4 draughts in the Ruins (219 s, 3.0 max HP of damage) and 5 for Cinderheart (164.5 s, 2.82) and wins, barely; the expert drinks 2 in the Ruins (1.89) and falls once to Cinderheart (phase 2) before winning (153.8 s). Greedy runs (§8.3, alone at Lv 5): the fixture 99.8 s (29.4 / 37.1 / 33.4 s), Cinderwatch 96.6 s (29.5 / 33.3 / 33.8 s), with every chest and shop ware 83.5 s (24.8 / 30.1 / 28.6 s); was 38.9 / 39.9 / 34.7 s. A greedy run steps ≈ 5 900 frames in one evaluate: run `combat.boss.json` / `combat.boss.cw.json` alone (under a loaded GPU it can pass the harness's 180 s protocol timeout). At the spawn (`sandbox/fingerprint.json`): 175 draw calls (was 166: Rook and the glade's extra foes in view), 611 932 triangles, 12 lights, 63 programs, 283 objects, 373 colliders, story on; `combat.perf.json` worst 240 draw calls (≤ 300), tick p95 0.4 ms, 63 programs; `combat.programs.json` 63 = 63. `combat.fight.cw`, `combat.navrect`, `cinderwatch.tour`, `editor_shell.combat` (the round trip) and the other Cinderwatch suites pass unchanged. | Solo is hard by design; a human play-test remains (KNOWN_ISSUES COMBAT-12). |

### 27.25 Keyboard and mouse only; mash-proof answers (revision 14)

2026-10-14. Not additive: the gamepad's
part of this contract is **removed** — the game is played with the keyboard and the mouse, so no
input change has to be designed and tested for a pad layout as well — and nothing reads a pad any more — no
binding, legend, keycap, hint or stored value stands in for it (no pad binding was ever saved, so
no player data stops loading). Keyboard and mouse behaviour is unchanged: the fixed-step bot gave
the same digest before and after the removal alone (`30e63b5f`; alone `cc3395ac`). The second
change — a dialog's answers taken only with F / Enter after a quiet moment — is
[ui.md §3](../architecture/modules/ui.md#3-dialogbox) and
[INPUT_AND_CONTROLS.md §4](../specs/INPUT_AND_CONTROLS.md#4-what-the-game-does-with-each-action);
here it touches the shop's menu, the companions' offers and the bot.

| # | Section | Change | Why |
| --- | --- | --- | --- |
| R1 | §1 D10, §2 | The pad bindings of §2 item 4 (A confirm, B cancel, LB / RB camera, RT run, d-pad move, Start help, Back map) are gone. Space stays confirm-only and no longer picks a dialog's answer; the new default action `choose` (Enter, F) does. | The user: keyboard and mouse only; answers that a mashed Space cannot pick. |
| R2 | §5.1, §5.2 | `bindings.js` keeps `COMBAT_BINDINGS`, `COMBAT_ACTIONS` and `COMBAT_CONTROLS` (13 rows: the `choose` row *F/Enter · Choose an answer* came with the action); `COMBAT_PAD_BINDINGS`, `PAD_SKILL_CODES`, `COMBAT_PAD_CONTROLS`, `PAD_HINT`, `PHOTO_PAD_DEFLECT` / `PHOTO_PAD_QUIET` and `STICK_ZOOM` are removed, with the actions `skillMod` and `photoPad`. `CombatSystem` registers `addBindings(COMBAT_BINDINGS)` only; the legend is built once by `setupUI` / `refreshLegend` (`_showLegend`) — `_device`, `_padHinted`, `_syncDevice` and the one-time pad hint toast are gone, and `legendExtra` rows lost `pad`. Strings removed (en / ja / zh): `combat.padHint`, `combat.controls.skillsPad`, `zoomPad`, `photo`. | No pad. |
| R3 | §5.3 | `Input`: `addBindings(keyboard)` (no pad argument), `saveBindings()` → `{ keyboard }`, `lastDevice` `'keyboard' \| 'mouse'` (kept: `state().combat.device`); `DEFAULT_PAD_BINDINGS`, `GAMEPAD_BUTTON_CODES`, `padBindings`, `gamepad`, `deadzone`, `triggerThreshold`, `update()` and `getLookVector()` removed ([core.md §3](../architecture/modules/core.md#3-input)). `CameraRig.stickZoom` and the right-stick orbit removed. `CombatInput` has no LT skills (and no `lastEdgeDevice`: nothing read it). | No pad. |
| R4 | §6.12 | A dialog's answers — the shop's menu (*Nothing more* first), a companion's offer, every talk with answers — come up locked; a Space / Enter / F press restarts a 0.4 s quiet (`DialogBox.choiceQuiet`); then they arm, and F / Enter (`choose`) picks once the armed look has shown for 0.2 s (`choiceReact`; a press sooner locks them again and restarts the quiet); ↑ / ↓ arm them and make them ready at once; a click on an answer picks. Space never picks a ware: mashing through Bram's lines leaves the menu up. | Mashing Space picked the pre-selected first answer once the 0.25 s `choiceGuard` had passed (KNOWN_ISSUES UI-29); `choiceReact` came with the review the same day — a mash with one gap of 0.40–0.52 s still picked, before the armed look had faded in (UI-31). |
| R5 | §13.2, §13.3 | `CombatHUD`: `setDevice`, `device`, `padKeys` (also `SKILLS[].padKeys` in `rules.js`), the pad keycap set and the combo keycap (`comboPlus`, `.lu-skill__plus`, `.lu-skills.is-pad`) removed — one keycap group per slot. `DeathScreen` and `TitleScreen` poll no pad and resolve `'key' \| 'pointer'`; the title's changed-destination prompt shows the Enter keycap alone (was Enter / A). The drillmaster speaks only the keyboard lines (`drillLines()`; the 14 ja / zh units `dlg.drillmaster.*.pad` pruned). | No pad. |
| R6 | §21 | `combat.fight.json`: `tests.padLegend` → `tests.legend` (13 combat rows plus Journal / Party, the same legend with `lastDevice = 'mouse'`, one keycap group per slot; shot `04_legend`); the shop test picks with F once the menu is ready (`isChoiceReady`) and checks that a Space on the locked and on the armed menu picks nothing (`05_shop_menu`: the armed menu with its F keycap). `combat_fx` lost its `stickZoom` check (11 checks); `ui.combat.actions.json` its pad title / death cases and `c18_pad_keycaps` (`__sandbox.combat.keycaps()` instead); `combat.peaceful.json` its pad steps; the core sandbox's simulated pad became `tests.moveVector`. | — |
| R7 | §21, §23 | **The bot** (`sandbox/combat_play.js`) presses no confirm key while answers show: it waits for `ui.dialog.isChoiceReady` and taps F (after its ArrowDown to the answer it wants). Its planned fall beside Old Ironhide holds the companions back **and** sets *Heal: Never* (`__game.party.set(id, 'heal', 'never')`; their rules come back at the respawn) — with the new timing Sister Ilse's healing kept the human model standing until its fall timed out. Digests, with the review's fixes (`choiceReact`, the talk quiet, R8): `combat.play.json` = `combat.play.fast.json` **`978c16d7`** (301.117 s, 18 067 frames, Lv 6 with 483 XP, 39 kills — companions 12, downs 0 —, one death, 5 chests, 131 pickups, Cinderheart down in 61.300 s: 16.367 / 23.683 / 21.250 s); `combat.play.human.json` **`fe4f3190`** (338.583 s, 20 315 frames, Lv 6, 39 kills — companions 17 —, one death, 139 pickups, Cinderheart 88.200 s: 21.133 / 34.567 / 32.500 s, no companion down); alone (`party: false`) **`d8d773df`** (607.550 s, 57 kills, 4 deaths, Cinderheart 107.683 s at the fourth try; its verdict is now ok — Old Ironhide lives long enough for the planned fall). Before: `30e63b5f` / `8295fcc7` / `cc3395ac` (solo: FAIL "no death / respawn"); between, without the review's fixes, `43c735fc` / `e6a8b315`. | Only the talks with answers moved (each answer ≈ 0.4 s later than before: the quiet, the reaction time, the bot's F tick). The party runs are shorter because of the planned fall: 109.6 s on `30e63b5f` (*Hold Back* alone: Ilse mended ≈ 970 HP into the standing player), ≈ 19 s with *Heal: Never*; the play outside it stayed ≈ 294 s. |
| R8 | §21, §23 | The bot's `collect()` skips every pickup the game would refuse (`CombatSystem.wantsPickup`, [§27.9](#279-review-fix-pass-game-revision-4) G10: a heart at full HP, a mana mote at full MP, a draught at the cap), as a player would; a planned fall (`die`, planned) that times out also skips its planned `respawn` check, as `_do_die` does when no foe is left to fall beside. | The review (2026-10-14): the human model stood on such a pickup until its 40 s lifetime ran out (a 25.6 s stall), and a timed-out fall's respawn check added three failures of its own (KNOWN_ISSUES COMBAT-25). |

### 27.26 The cinematic look (revision 15)

2026-10-15:
`game.html?look=cinematic` gives any page a film look whose vignette (0.85) is heavier than the
diorama's (0.55); `CombatLook` takes it as its baseline. Combat data and rules are unchanged; the
fixed-step bot's digest too (`978c16d7`).

| # | Section | Change | Why |
| --- | --- | --- | --- |
| L1 | §11.4 | The hurt pulse's vignette target is `max(0.85, baseline + 0.3)`, the low-HP heartbeat's `max(0.7, baseline + 0.15)` (`LOOK.hurtLift`, `lowLift` in `Feel.js`): the diorama's 0.55 gives the contract's 0.85 / 0.7, the cinematic look's 0.85 gives 1.15 / 1.0. | With the fixed targets a baseline of 0.85 left the hit and the low-HP beat nothing to deepen: only the red tint showed. |

### 27.27 World labels: words apart (revision 18)

2026-10-28 (`9906757`, [KNOWN_ISSUES UI-35](../ai/KNOWN_ISSUES.md#resolved-2026-10-28)): the
fix round of *The Bells of Evermere*. The party hitting the guarded Hushed King, and Vanquish's
dragon after an air kill, drew the words over the numbers beside them ("Gu8rd10d", "Guardiard").
`WorldLabels.number` keeps its signature. These are visuals only: no combat rule, timing or RNG
changes, because the labels' scatter has its own RNG. The whole behaviour is in
[ui.md §10](../architecture/modules/ui.md#10-combat-ui-combat-levels-only), `WorldLabels`.

| # | Section | Change | Why |
| --- | --- | --- | --- |
| W1 | §13.2 | **A word never overlaps another label.** A word (Guard, Perfect!, any text in the `name` role) stacked on earlier labels starts a full line up over the middle, not 18 px sideways. Every word takes the nearest clear height (up on a tie): 1 art px clear of every live label at every step of both motions for as long as both are seen, where the keep-out draws them, out of the keep-out zones and on screen (`_avoid`, `_forbid`, `_nearest`, at the spawn; anchors as the camera sees them then). | The side step (9 art px) is narrower than a word. |
| W2 | §13.2, X6 | A number keeps its stacking, scatter and keep-out place unless a live word is in its way, or the keep-out moves it; then it takes the nearest height clear of every live label. | The boss's title card's keep-out pushed a stack's rows down onto one line at its edge. |
| W3 | §13.2 | **Merge.** The same word (its shown text, whatever the kind) again at the same anchor (±0.8 u across, ±1.2 u up) within 0.52 s of a live one draws nothing and takes no pool slot: two quick guarded hits, the player's and a companion's, show one `Guard`. The pool reuses the oldest label only for a label actually spawned. | A second word would need a line of its own over the same hit. |
| W4 | §13.2, X6 | **Motion from the spawn.** `update` sets the start time of the CSS animations of the numbers spawned since the last frame to their spawn time (`_pin`: one `getAnimations({ subtree: true })` style update, no layout read). A frame that comes late (a long task, a stepped test's stretch of play) shows each label at its age, and a label more than 0.8 s old by then is never seen. Over 120 sandbox frames, `update` takes 0.16–0.21 ms mean and 7–11 ms max in the first frame after 40 numbers spawn at once. With 2 numbers it takes 0.12–0.15 ms mean and 4–6 ms max; with none, 0.08 ms mean. The max is the frame's own style recalc, moved from its render. | The placement predicts both motions from the spawn times. A motion that started fresh in a late frame broke those predictions. |

Checked by `ui.combat.actions.json` (no label under a panel, drift ≤ 0.56 px in the open, 0 layout
reads, the pools unchanged), `king.look.json`, `dragon.fix.json` and `campaign.travel.json --strict`,
plus probes on `sandbox/ui.html?combat=1` (en, ja, zh) and in the King's court: 0 overlaps of a
word with any label.

## 28. Party allies

Revision 9 (2026-10-08); revision 10 (2026-10-08) after the play-test review: heal reservation,
the warden's approach off the player's screen spot, holding still, the shooters' leash and lead, the
party level on arrival, sleeping elites, ledges, the player in the way, more threat and lower
companion stats (PARTY.md §11 PC15–PC26). The party's members (the villagers who joined the player,
[PARTY.md](../specs/PARTY.md)) fight beside the player on a combat level: the binding text is
PARTY.md §5 (with its as-built §5.5 and the deviation rows PC1–PC26 of its §11); this section is the
combat's side of it. Code: [`src/game/party/MemberCombat.js`](../../src/game/party/MemberCombat.js)
(one member's fight), [`src/game/party/rules.js`](../../src/game/party/rules.js) (`ALLY`, `KIT`,
`CLASS_STATS`, `DISTANCE`, `HEAL_AT`, `RETREAT_AT`), `CombatSystem.js`, `Enemy.js`,
`Projectiles.js`, `Hitboxes.js`, `hooks.js`; types `AllyState`, `AllyAction` and the widened
records in [`types.d.ts`](../../src/game/combat/types.d.ts).

**Nothing changes without a companion.** Every addition below is a loop over `allies` (empty), a
field that is never read without one (`Enemy.target` stays null, `allyHits` stays empty,
`LiveProjectile.ally` / `ProjectileContact.ally` stay null) or an early return. The fixed-step bot
(`combat.play.fast.json`) keeps its digest `1d81f069`; Cinderwatch keeps 165 draw calls, 12 lights,
63 programs; `combat.programs.json` is unchanged. MemberCombat is imported by CombatSystem (the
combat chunk; a peaceful level loads neither). *(rev. 12, §27.24: the rule still holds, but those
numbers were measured at revision 9 — since then Cinderwatch's data changed and the bot recruits
the party: its digest is `cf165213`, the spawn shows 175 draw calls with Rook in view.)* *(rev. 13,
A12: `fightOn()` is called only by `MemberCombat`; the solo bot gives `cc3395ac` before and after
it, the party bot `30e63b5f`.)* *(rev. 14, §27.25 R7: the party bot `978c16d7`, alone `d8d773df`,
its answers taken with F once ready.)*

**Cinderwatch Pass is tuned for a full party** *(rev. 12, §27.24 Q2)*: its
enemy groups' counts and levels and Cinderheart's HP (5200) assume the player with three
companions — Rook and Sister Ilse from the camp, Sela from the Crossroads
([PARTY.md §9](../specs/PARTY.md#9-the-demo-the-companions-of-cinderwatch-pass)). Nothing scales
with the party's size: no enemy number reads how many companions there are, and the rules below,
`ALLY` and `CLASS_STATS` are unchanged — with fewer companions the same foes stand, and alone the
pass is hard by design.

| # | Section | Addition |
| --- | --- | --- |
| A1 | §9.1 | **Allies.** `addAlly(member)` → a `MemberCombat` (also `member.combat`; null before `load`; the same one again for the same member; its sheet texture uploaded at once), kept in `allies` (join order); `removeAlly(member)` → the foes after it turn to the player, its shots in flight go, its sprite's flash / blink / speed are plain again; **`healAllies()`** → every companion full HP / MP and up again (the story's `heal`, PARTY.md §7.3), returns how many; `dispose()` releases every companion (`member.combat = null`). Also `sealedArena()` (the closed arena or null), `bossFight` (the running boss fight), `isTargeted(a)`, `targetedBy(a)`, `hurtAlly(a, n)`, `addAllyHit(a, spec, source)`, `spawnAllyProjectile(a, spec)`, `allyNumber(x, y, z, text)`, `onAllyDown(a)`; `refreshLegend()` builds the combat legend again at once (after the game changed `legendExtra`, e.g. the party's *G — Party* line; it replaces setting the private `_device = null`). `legendExtra` lines are `{ keys, label }` (*rev. 14:* the `pad: false` flag, which the pad legend read, is gone). |
| A2 | §4.2 | **Frame order.** In `_substep`, after the player's kit (`pc.step`, `cin.tick`, the player's view): `allies[i].step(hp)` (player-scaled; one walk-grid search per sub-step for all of them, `allySearches`), then the enemies, projectiles, `_resolve`. Hit-stop and inactive frames stop the companions with everything else. `afterPlayer`: `_allySeparation()` after `_separation()`, the closed arena clamps the companions inside it (`_arenaClamp`), then `allies[i].afterFrame(dt, active, playing, realAdvanced)` (velocity for its view, the pose row after camera turns, hurt flash, i-frame blink, sprite speed). |
| A3 | §9.2 | **Targets.** `Enemy.target` (null: the player; else a companion), `targetHold`, `targetCheck`, `playerHitAt` — core-owned, cleared by `reset`, `sendHome`, `die`, `vanish`. Before an enemy's update core sets `ctx.player = target.view` (the companion's `PlayerView`: live position, radius 0.3, body [0, 1.8], facing, velocity, alive = not down, invulnerable, dodging, action in the player's names, swing, sealed = the player's) and back to `_pv` after it — in a `finally`, so a throwing brain cannot leave the next enemies seeing the companion; brains are unchanged. A companion's hit switches a foe to it when the companion is nearer to it than `ALLY.threat` (1.25) × the player's distance — an archer or a shaman (token `ranged`) also when the companion's shot came from within `ALLY.rangedAggro` (10 u) — (held 2.5 s, renewed by its hits; not a foe held on another companion); `_retarget` turns it back to the player at once when the companion is down or gone, the player fell or the foe walks home, else every 0.5 s once the hold is over when the player is nearer than 0.6 × the companion's distance — and a companion falling back behind the player (`mode` 'retreat') is let go at that check as soon as the player is the nearer, hold or not. The boss and its adds never switch. `engaged` stays the player's (§6.12). Events `allyTargeted` (enemy, id), `allyDown` (id). |
| A4 | §6.3, §9.1 | **Their hits.** `allyHits` (a HitQueue, owner the MemberCombat) resolved after the player's hitboxes (`_resolve` step 1b); a companion's shots are player shots owned by it (`Projectiles.spawn('player', spec, ally)`: `LiveProjectile.owner` / `.ally`, `ProjectileContact.ally`) resolved in the player-shot loop (step 2) — both through `_allyHitEnemy`: the player's formula with the companion's ATK, the roll and crit (base, rear, exposed) from its own RNG, the boss's floors (`_bossClamp`), the kill through `_kill` (XP and loot for the player, the kill counted; event `allyKill`), `receiveHit` and the switch of A3; the number in `ALLY_NUMBER` (`'ally'`: WorldLabels' teal kind, `.lu-num--ally`), a star at scale 0.55, quieter sounds, **no hit-stop and no shake**; event `allyHit` (id, enemy, damage, crit). Splashes: `_allySplash`. No friendly fire (they test enemies only). A companion's attacks show no ground marker. `_hitEnemy` records `e.playerHitAt` (the `assist` rule). |
| A5 | §6.3 | **Hits on them.** `_resolveAllies` after the player's steps 3 and 4: every enemy hitbox against each companion that is up and attached (`present`), one hit per tag per companion (`TagRegistry` targets may be a MemberCombat), passed while it is invulnerable (down, i-frames, rolling f1–13, knocked down, the player fallen, `allyGod`); enemy shots test the companions after the player (`Projectiles._contactAllies`: a shot passes through one with i-frames, marked for it). `_hitAlly`: flat damage → `hurtFlat` (HP only); mv 0 → a shove; else `atk · mv · roll · mitigation(def)` (its own RNG) → `takeHit` (hit stun, knockdown at kb ≥ 2.5 or `knockdown`, down at 0 HP); a number in `hurt`, sparks, a sound — no hit-stop, shake or vignette. Event `allyHurt` (id, damage). |
| A6 | §7.6 | **Separation** (`_allySeparation`): companions the combat drives, up and not rolling — against ground enemies by inverse mass (`ALLY.mass` 3; armoured enemies infinite), against each other evenly; they yield to the player entirely (a companion never pushes the player). |
| A7 | §8.1 | **The boss arena.** On `bossIntro` (`_alliesIntoArena`) every companion within 12 u of the player is placed inside, behind the player; while the arena is closed those are clamped inside (also by their own moves) and fight the boss (a candidate only during its fight) and its adds; the others wait at the gate and never enter (`MemberCombat._move`, `_enterable`). Tokens and the sealed rule (§27.9 G4) are unchanged. |
| A8 | §6.11, §6.12 | **Death, respawn, rest.** `onPlayerDeath`: every foe's target back to the player, every companion stops (idle, invulnerable). `resetEncounter` (respawn and rest): targets cleared, `healAllies()`; the respawn's `game.teleport` moves them (`party.onTeleport` → `member.combat.onTeleport()`). The player's level-up fills their HP and MP. Any change of the player's level — a level-up, `importProgress` on a campaign's arrival (the companions were added at the fresh combat's level 1), the `setPlayer` hook — scales their HP and MP to the new maxima keeping the fractions (`MemberCombat.syncLevel`, also run each sub-step and by `info()`). |
| A9 | §20.1, §20.2 | **Hooks and state.** `allies()`, `allyHurt(id, n)`, `allyTarget(uid, who?)`, `allySet(id, { hp, mp })`, `allyGod(on)`, `healAllies()`; `seed(n)` reseeds the companions' RNGs, `reset()` resets them (`MemberCombat.reset`: full, counters, cooldowns, plans, facing +z, RNG). `state().combat.allies` (`AllyState[]`, only once a companion was added). [AUTOMATION_API.md §3.4](../specs/AUTOMATION_API.md#34-window__gamecombat-combat-levels-only). |
| A10 | §18, §19 | **Budgets.** Per companion and sub-step: a 48-slot marker scan (evade), one walk-grid line test per move, a target pick every 0.25 s (each at its own phase; between those beats only when the target it has stops being valid — none while it has none), the 8 spots of a shooter's or a warden's approach on the same beat (a stand test, a line test, a projection each), at most one path search per sub-step for all of them (≤ 36 u). Its sprite is the member's (the player's lit `combatFx` material: no new program — 63 before a join = after every fight of `party.combat.json`), its effects the combat's warmed FX, bursts and projectiles; no light, no marker. `warmup()` uploads the sheets of the companions already there. |
| A11 | §21 | **Tests.** [`sandbox/party.combat.json`](../../sandbox/party.combat.json) (helpers [`sandbox/party_combat.js`](../../sandbox/party_combat.js)) on Cinderwatch, manual stepping: each class fights a glade pack alone (the player in god mode never attacks: every kill is the companion's, XP and kill count credited; the warden's foes turn on it and hit back), presets `passive` (no attack in 10 s) and `guardian` (≤ leash + reach from the player), heals by threshold (the player at 25 %, then itself), evade (a filling circle and lane under it; no roll with `evade: off`), the shaman's hex forced onto it (it rolls; less damage than with evade off), down → foes back to the player → up with 30 % → full, rest / `healAllies` / the player's death and respawn, the boss arena inside and at the gate, determinism (one fight twice: one digest), programs; and the review fixes (PARTY.md §11 PC15–PC26): one Mend at a time from three Support healers, Hold Back members holding still, Guard Me shooters within the leash while the player walks off, the lead on a crossing foe, the party level kept through `setPlayer` / `importProgress`, a sleeping elite never targeted, a ledge given up and the player gone round. The balance probe [`sandbox/party.combat.balance.json`](../../sandbox/party.combat.balance.json) (report only) has the fixed-step bot of `combat_play.js` play as a careful human beside one companion of each class and preset, and the full party, in the Ruins and the quarry: kills, damage dealt and taken, downs, foes turned, HP healed, screen cover. |
| A12 | §6.12, §9.1 | **A fight on** *(rev. 13, 2026-10-14, KNOWN_ISSUES PARTY-17, PARTY.md §11 PC27)*. `fightOn()` (pure, read live): `engaged`, and the boss fight runs, the combat clock is held or slowed (`stop`, `_slow`), or an awake foe is still aggroed — `_engagement`'s filter without its range. A companion fights (`MemberCombat.active`) and counts its regeneration / get-up from it instead of `engaged`, which lingers `ENGAGE.linger` (3 s of free play, paused by a dialog, kept by a teleport) after the last foe within `ENGAGE.range` for the music, the look, the HUD, the rest and shop refusals and photo mode — all unchanged, as is everything without a companion (only `MemberCombat` calls `fightOn`; the solo bot keeps its digest). In the linger only a Mend due keeps a healer. A companion is talked to on the frame after the last foe dies (or when its running action ends); `sandbox/party_combat.js` `talkAfterFight`. |
| A13 | §11, §19 | **The ice mage's look** *(2026-10-19; [DRAGON_CAMPAIGN.md §6.8](DRAGON_CAMPAIGN.md#68-heroes-party-player))*. Lyra's Frost Lance, Blizzard and Glacial Tomb are drawn by [`src/game/party/IceSpellFx.js`](../../src/game/party/IceSpellFx.js) (visuals only: `MemberCombat` keeps the moves' timing, aim, hits, statuses, hit-stop, shake and sounds, and calls its hooks — `gather`, `released`, `launch`, `lanceEnd`, `open`, `step`, `visuals`; its own RNG `ice:<id>`, so the fights repeat exactly: `party.vq.fight.json`'s digest `c690fe24` before and after). `CombatSystem.load` imports the module (its own chunk) and makes **`ice`** (`IceStage`) only where an ice mage can fight — `classMayFight('icemage', …)` ([`mayFight.js`](../../src/game/party/mayFight.js)): a party record of class `icemage`, a villager of the level carrying an ice staff, or a script line of the level or the campaign's story files joining someone `as icemage` (Vanquish's levels, the `party-vq` fixture); elsewhere `ice` is null and nothing of it exists (Cinderwatch 63 programs, the bot's digest `978c16d7`). The stage owns the Tomb's 3D crystals (`IceCrystals`, lit and shadow-casting), the ground frost and racing cracks (`GroundFrost`), the FX batch's halo (`enableHalo`; her bright quads ask with `halo` 1, every other effect draws as before — the atlas's ten new `partyIce*` frames pack `late`, after the older frames, which keep their cells, and `partyFx.RESERVED` holds her three retired frames' cells), the storms' gust (`Weather.gust`; capped at 0.5 on a level with set-piece fire, eased out while a scene holds the fight); an ice-mage member gets an `IceSpellFx` (`stage.director`). Spell lights are the game's **combat VFX lights** *(2026-10-21)* (`World.acquireSpellLight`; [`VfxLights.js`](../../src/engine/lighting/VfxLights.js): 4 point lights beside the lamps, made by `Game.init` on every level, peaceful ones included, parked at intensity 0 while free; the lamps are never touched, so every spell of hers is lit — the lair's too): one at a time per ice mage (a new spell takes the older one's light over), a lance's spark only from a free light (`minor`: a spell may take it over, and the spark ends at once); dimmer by day, as is the frost's and the crystals' own glow (Sunhallow at noon stays readable), dark while a scene holds the fight. The ground frost paints over six frames (no frame pays the ≈ 10–15 ms paint of a cold JIT); the Tomb's cracks run from then. `warmup` / `endWarmup` draw one crystal, one frost patch and one halo quad far below (programs after load = after every spell: 70 on the Wyrmspine, 53 on the fixture — 75 and 56 since the other heroes' looks, A14); `dispose` (a travel included) frees the crystals, the frost and the gust and gives every VFX light back (a death or a rest too: `IceStage.dropLights`); `MemberCombat.release` / `reset` clear her look. A villager without an ice staff made an ice mage by the `__game.party.join` / `story.run` hooks on a level `classMayFight` did not foresee (the sandbox fixtures `combat_vq.js`, `brutes.js`, `dragon.js` do) has no look: her spells are unseen but for the lance's launch shards, its trail and the sounds; `MemberCombat` says so in the console (`console.info`). Her old billboard spikes, frost floor, frost-lance frame and blended frost mist are gone. `heroInfo().ice` (HeroState) reports it; checks `sandbox/party.ice.json` / `party.ice.lair.json` / `party.ice.none.json`. *(2026-10-21: `IceStage` is one of the combat's look stages, A14; since 2026-10-22 her look also settles out in a story scene as the other heroes' do — the quads, crystals, frost, drifts, lances and sparks fade over 0.25 s of frames, the ice shells fade and come back after the scene.)* |
| A14 | §4.2, §11, §19 | **The heroes' look stages** *(2026-10-21; [design/COMBAT_VFX.md](../design/COMBAT_VFX.md))*. `CombatSystem` has a field per hero look — **`ice`**, **`holy`**, **`earth`**, **`sword`** (null where the look is not made) — and **`looks`**, the stages made, in that order; their common type is `LookStage` ([`types.d.ts`](../../src/game/combat/types.d.ts): `warmup(far)`, `endWarmup()`, `update(dt, active, frameDt, ambient)`, `dropLights()`, `dispose()`, `info()`). `load` imports them in parallel, each its own lazy chunk, **before** `PlayerCombat` and any ally (they take their directors from the stages): [`IceSpellFx.js`](../../src/game/party/IceSpellFx.js) / [`HolySpellFx.js`](../../src/game/party/HolySpellFx.js) / [`EarthSpellFx.js`](../../src/game/party/EarthSpellFx.js) where `classMayFight('icemage' \| 'cleric' \| 'greatshield', level, story, records)` holds ([`mayFight.js`](../../src/game/party/mayFight.js), which replaced `iceMage.js` / `iceMageMayFight`: a party record of the class, a villager of the level carrying its weapon — `classForWeapon` —, or a script line of the level's events and talk or of the campaign's story files joining someone `as <class>`; all three hold on Vanquish's Sunhallow, the Wyrmspine and the lair and on the `party-vq` fixture, none on Cinderwatch Pass or Emberfall), [`SwordmasterFx.js`](../../src/game/combat/SwordmasterFx.js) where `game.playerKit === 'swordmaster'` (§29.3). The chunks (`b4926bf`): Ice 64.52 kB, Holy 31.42 kB, Earth 45.28 kB, Sword 44.83 kB and a shared `glowSpots` (0.83 kB; [`glowSpots.js`](../../src/game/combat/glowSpots.js), the glow-texel locator moved out of IceSpellFx); the game chunk is unchanged (371.31 kB), and Cinderwatch and Emberfall fetch none of them (dev, `--dist`, `--dist --base=project`). **Lifecycle**: `warmup` / `endWarmup` in the combat's warm-up (before `programsAtLoad`); `update` once a frame in `afterPlayer`, after the allies' `afterFrame` and before `quads.update()` — `dt` the combat seconds advanced (0 while it does not run and in a hit-stop), `frameDt` the frame's own seconds, `ambient` a story run holds the player on a set-piece level (V2) —; `dropLights` in `resetEncounter` (a death's respawn, a rest); `dispose` in `dispose` (a travel). A member gets its director in `MemberCombat`'s constructor (`_ice`, `_holy`, `_earth` by class), the player's kit in `PlayerCombat`'s (`pc.look`). **Rules every look keeps**: visuals only — `MemberCombat` / `PlayerCombat` keep every gameplay line (hits, tags, RNG draws, heals, wards, taunts, hit-stop, shake, sounds, MP) and call the look's hooks at the moves' moments; a look reads state, never draws from `sys.rng` / `mc.rng` / `sys.tags`, never shakes, never writes an enemy sprite, and has its own seeded RNG (`<package>:<id>` ^ the combat seed); a stage that draws a `halo: 1` quad enables the FX batch's halo (§11.1) and warms one; at most **one field light** per hero (re-targeted across its own moves) and `minor` sparks only from a free light (one at a time; the ice mage a short one per lance, at most two), through `World.acquireSpellLight` — with four heroes at most four fields, so a field request is never refused; the swordmaster's, the cleric's and the greatshield's lights: warm × dayK(0.4), cool × dayK(0.55), a flash's part above its hold × dayK(0.25), every flash aging on the frame's own time (a hit-stop holds a lit frame, not a glare), none above 6 (the night's peak), the swordmaster's and the cleric's none lower than 2 u over the ground (the ice mage's look predates this hit-frame rule — her Tomb's flash of 12 on the field clock × dayK(0.55), her charge and lance sparks 0.6 u up —, and the greatshield's short charge (1.2 u) and swing and block sparks (0.9 u) stayed low: [COMBAT_VFX.md §4.8](../design/COMBAT_VFX.md#48-spell-lights--the-combat-vfx-lights), §7.4); dark while hushed (`!active` and not photo mode: a talk, the map); the **scene settle** — in the ambient step every look darkens its lights at once (the swordmaster's and the greatshield's give them back) and fades its effects out over 0.25 s of frames (3D pieces sink or dissolve), the marks of something still standing (ward rings, Sanctuary, ice shells, the Fang wave) fade and come back after the scene, nothing new starts; fire, embers, lingering glowing cracks and red-orange ground rings stay the foes' language (the palette registry of COMBAT_VFX.md). `setGlow` writes only its own caster's sprite; the heroes' highlights (`setHighlight` on the player and the members) only the cleric's look (A15). **Measured** (2026-10-22, master `b4926bf`): programs at load = after a full fight — Sunhallow 79, the Wyrmspine and the lair 75 (82 after arriving by travel: the known stale programs), the `party-vq` fixture 56, the `combat.hero` fixture the traveler kit's + 3, Emberfall 57 and Cinderwatch 63 unchanged; the four heroes casting together ([`sandbox/vq_vfx.stack.json`](../../sandbox/vq_vfx.stack.json), `vq_vfx.stack.lair.json`, helpers [`vq_vfx_stack.js`](../../sandbox/vq_vfx_stack.js)): `fieldRefused` 0 per hero, at most 1 field and 1 minor light held per hero, the point lights lamps + 4 throughout, FX quads at most ≈ 185–257 of 512, ≤ 179 draw calls; digests `c690fe24` (`party.vq.fight.json`), `f63d48d7` (`party.combat.json`), `978c16d7` (the bot), `combat.hero.json`'s determinism the same. A cleric or a greatshield made by the `__game.party.join` / `story.run` hooks on a level `classMayFight` did not foresee (the in-page fixtures `combat_vq.js`, `brutes.js`, `dragon.js`) has no look, only a `console.info`, as the ice mage (A13). **Open** ([COMBAT_VFX.md §9.2](../design/COMBAT_VFX.md#92-open-items)): the foes' own hit flash is now the main white at hit frames and the point lights amplify it (proposed as a core change, not made); the foes' hit flash stays frozen white through a story scene (before this work too); an ally's ground glyph can cover an enemy telegraph (draw order). |
| A15 | §11, §19 | **The cleric's look** *(2026-10-21, review fixes 2026-10-22; [DRAGON_CAMPAIGN.md §6.8](DRAGON_CAMPAIGN.md#68-heroes-party-player))*. Seraphine's Holy Bolt, Judgement, Sanctuary, Mend and the raise are drawn by [`HolySpellFx.js`](../../src/game/party/HolySpellFx.js) (the cleric's old visuals moved out of `MemberCombat` behind hooks, then rebuilt). `MemberCombat` calls (`mc._holy`): `gather(id)` (Holy Bolt frame 4; Judgement / Sanctuary every 6th wind-up frame), `launch(ms)`, `trail(ms)` (every 0.05 s of a bolt's flight), `boltEnd(ms, hit)`, `open(fl)` (Judgement, Sanctuary), `pillar(fl, n, x, y, z)`, `payoff(fl)` (the great pillar's hit), `healed(fl, q, n)` and `tick(fl)` (Sanctuary's heal ticks), `mended(q)`, `fizzled()`, `raiseStart(who)`, `raiseMote(who)`, `raised(who)`, `raiseFailed()`, `closed(fl)`, and `step`, `visuals`, `clear`, `dispose`, `count`, `info`. Stage **`holy`** (`HolyStage`: the halo, one warm quad; a `HolySpellFx` per cleric, `stage.director(mc)`) draws her quads in a `SpellFx` of her own (a record she keeps has `life: Infinity`). The look: a pale champagne gold for her light (on screen at noon the pillar's spine G/R 0.91–0.93, B/R 0.63–0.70, fire ≈ 0.72 / 0.42: light, not the burning world's orange) and a deep life green (0.06, 0.62, 0.1) for Sanctuary's ring, glyph and pulses and the ward rings — red near none, or ACES and the noon grade turn it yellow on the sand —; × (1 − 0.35 uNight). **Lights**: one `field` light (Judgement, the raise) and one `minor` (the bolt riding its orb, Mend, Sanctuary's dim fill), each handed back to an older spell of hers when a newer one ends; never lower than 2 u; standing lights × dayK(0.4), flashes and pulses × dayK(0.25) on the frame's own time; Judgement's payoff light stays at its inhale level through the move's hit-stop and flashes after it; none above 6. **Highlights**: the only writer of the heroes' highlights (ward shimmer, heal pulses, the raised hero's) — `HolyStage.highlight(sprite, rgb, a, owner)` (the strongest ask per sprite and frame is written once), `forget(director)` (a director's own, at its reset or release), `clearHighlights()` (a rest, a death, a travel); off while hushed and in a scene. A ward's look ends when its member leaves the party. **Scene settle** (A14): one-shot effects fade out over 0.25 s of frames and are removed; Sanctuary's ring and glyph, the ward rings and their stars and Judgement's glyph fade to nothing and come back over 0.25 s when the fight runs again; the map or a talk only holds her look. No program of her own (the halo's is shared with the other stages: on Vanquish's levels the ice mage's has made it too); one draw call more while a haloed quad lives; quads at most ≈ 46–54. `heroInfo().holy` (PARTY.md §12.7), `sys.holy.info()` (`directors`, `lights` { held, asks, refused }, `halo`, `highlights`); checks [`sandbox/party.holy.json`](../../sandbox/party.holy.json) (Sunhallow at noon, golden hour and night: every move held at its moments, lights, programs, the scene settle mid-Judgement, the map, a fizzled and a switched Mend, a failed raise, a stagger, her fall in Sanctuary, a warded member leaving, the death reset, a travel), `party.holy.lair.json`, `party.holy.none.json` (Cinderwatch and Emberfall: no look, nothing fetched; self-contained, so it runs on `--dist` too); helpers [`party_holy.js`](../../sandbox/party_holy.js). Her old `partyHoly*` bursts went (`presets/holy.js` instead). |
| A16 | §11, §19 | **The greatshield's look** *(2026-10-21, review fixes 2026-10-22; [DRAGON_CAMPAIGN.md §6.8](DRAGON_CAMPAIGN.md#68-heroes-party-player))*. Brannoc's combo, block, Bulwark and Earthshatter are drawn by [`EarthSpellFx.js`](../../src/game/party/EarthSpellFx.js). `MemberCombat` calls (`mc._earth`): `melee(k, H)` (at the swing's `fxAt`; k 0 the bash, 1 the mace — the warden's path is untouched), `block(dirX, dirZ)` (his super armour holds), `windup(S, f)` (every 6th wind-up frame), `bulwark(S, cx, cz)` (after the taunt and the ward), `slam(fl, S)`, `erupt(fl, K)` (after the spikes' ring hit), `closed(fl)`, and `step`, `visuals`, `clear`, `dispose`, `count`, `info`. Stage **`earth`** (`EarthStage`): the 3D stone spikes ([`RockSpikes`](../../src/engine/fx/RockSpikes.js), capacity 24: one draw call and one in the shadow pass while any stands), the 3D ward dome ([`WardDome`](../../src/engine/fx/WardDome.js): one draw call while shown, one dome at a time — `domeOwner`), the halo; a `GreatshieldFx` per greatshield, drawing in three `SpellFx` of its own (magic, matter, metal glints: one night dim each). The look — matte stone and dust, a brief warm metal clang, the azure ward, amber cues under the bloom: *Earthshatter* — grit lifting where the mace will fall (f8, f14, f20), a low warm charge light from f14; at the slam a light flash, the crack bursting gold and cooling to dark earth within ≈ 0.45 s, a matte shock ring, a low dust ring (no veil); the spikes at the ring hit's own angles and radii in a sweep from his side round to the far side, the median's overshoot on the ring hit, small ones on the far half; a spike never rises inside a character's clearance (it moves along its radial line within the ring hit's band, 1.2–3.6 u, else a stub or none) nor tall between the camera and a character; fractures, then they sink spitting chips. *Bulwark* — a ward glyph seeding under him; the cry: a clang at the shield's crest (left out when the cell he shows has no crest texels), an amber roar ring, dust, sparks, a warm flash sliding into the azure ward light over the dome; the dome rises (a cut-out hex lattice, open in the middle), two bands sweep up it, it dissolves top-down into motes; a glint on each warded hero, a one-shot amber snap ring at each foe the cry drew; the ward rings pulse azure for its 6 s and breathe out over the last 1.2 s (a member's ring goes with it when it leaves). *Combo and block* — a ring-of-rays clang and warm sparks on the bash, a steel smear under the bloom on the mace, a spark light per landed swing; a block's glint at most every 0.15 s, its light every 0.3 s. Night: magic quads × (1 − 0.6 uNight), matter × (1 − 0.72), metal glints × (1 − 0.35). **Lights**: one field light per greatshield re-targeted from skill to skill (never released and asked again between them) and at most one `minor` spark, only from a free light; warm × dayK(0.4), the ward × dayK(0.55), a flash's part above its hold × dayK(0.25) on the frame's own time (through the slam's hit-stop); peaks at night ≈ 6 (the slam 6 — 12 in the design —, the ring hit's kick 3, the cry 6). The crest's glow texels (`gear.crestGlow`, `setGlow`) charge through a skill's wind-up and flash at its moment. **Scene settle** (A14): lights given back at once, his quads fading from the opacity they had over 0.25 s of frames, the spikes sinking, the dome dissolving, then every one-shot ended; the ward rings only fade (the ward still holds) and come back over 0.25 s after the scene; a move a scene interrupted resumes without its wind-up effects. **Programs** +3 (`luminati-rockspikes-v1`, `luminati-rockspikes-depth-v1`, `luminati-warddome-v1`, warmed by the stage: a spike, the dome, a halo quad); quads at most 16. `heroInfo().earth` (PARTY.md §12.7), `sys.earth.info()` (`directors`, `spikes`, `dome`, `halo`); checks [`sandbox/party.earth.json`](../../sandbox/party.earth.json) (Sunhallow at noon and 21:00, a travel during Bulwark, the Wyrmspine at golden hour: clearance, no pop, the map, the scene settle frame by frame, a member leaving), `party.earth.lair.json` (beside Vorthrax and the magma), `party.earth.none.json` (self-contained, also `--dist`; in dev it fails at ≥ 250 resource-timing entries); helpers [`party_earth.js`](../../sandbox/party_earth.js). His old `partyRoarSpark` / `partyWardSpark` bursts went (`presets/earth.js` instead). |

## 29. Vanquish the Evil Dragon

Revision 16 (2026-10-15). The combat core of the campaign *Vanquish the Evil Dragon* — its build
contract is [DRAGON_CAMPAIGN.md](DRAGON_CAMPAIGN.md) (§6.4 the core's part, §6.5 the sky dragon,
§6.6 the dragon boss, §6.7 the monsters, §6.8 the heroes). Code: `CombatSystem.js`, `Enemy.js`,
`Projectiles.js`, `CombatFx.js`, `Hitboxes.js`, `hooks.js`; types in
[`types.d.ts`](../../src/game/combat/types.d.ts) (`HitStatus`, `HitFeel`, `ProjectileLook`,
`EnemyStatusState`, the widened `HitSpec`, `ProjectileSpec`, `FxOptions`, `CombatContext`, `Brain`,
`CombatState`, `CombatHooks`).

**Nothing changes on a level without set-piece content.** The ambient step runs only on a
set-piece level (V1); every other addition is a field that defaults to none (the status fields of
a hitbox, a projectile's look, an empty ward list, `def.introOnSpawn` and `swarm` absent), a loop
over nothing, or a multiplication by 1 (the ward). The fixed-step bot keeps `978c16d7`, the party
combat's determinism digest `beacde39` (the same before and after; `f63d48d7` since the detour fix
of 2026-10-21, KNOWN_ISSUES COMBAT-26), Cinderwatch Pass and the
combat fixture their checks and programs. One visual change reaches every level: a hitbox that hits
three or more foes in a sub-step shows only the soft half of their hit flashes (V6).

| # | Section | Addition |
| --- | --- | --- |
| V1 | §3, §9.1 | **Set-piece levels.** `CombatSystem.setpiece` (at `load`): the level has a `skyDragon`, an enemy group of a set-piece kind (`ENEMY_INFO[k].setpiece`), a besieging (`besiege`) or a swarming (`swarm`) group. `state().combat.setpiece`. |
| V2 | §4.2, §9.1 | **The ambient step** (`_ambientStep`). `Game.update` passes `ambient` — combat is inactive only because a story run holds the player (a cutscene, a talk) — and on a set-piece level `update` then runs it, in sub-steps like an active frame: an **idle** foe (awake, not aggroed, state `idle` / `dormant`) runs its idle — wander, a brain's besieging — with `ctx.ambient` true (no aggro check: `Enemy._idle`); a **boss in its intro** plays it; the **dying** fade (a boss's death throes, V8); foes near the camera's look-at point or the player (≤ 32 u) wake from dormancy first (`_ambientWake`, every 0.25 s); shots fly on and touch no one (`Projectiles._contact` → none), every hitbox, landing and contact of the step is dropped unresolved, `strike` hurts no one, the sky dragons fly (`update(dt, true)`); `afterPlayer` runs the effects, the arena's flames and the engagement's linger, and the foes it updated play their sprites at speed 1 (`Enemy.ambientRun`). The sub-step counter, `enemyTime`, the wards and the boss intro's player lock run; the combat clock, the player's kit, the companions' fights, foes in a fight, pickups, waystones and timers stay frozen as in any inactive frame. The combat look eases on those frames (a hit's red pulse fades in a scene). A fight never starts in it. `state().combat.ambient` (the last frame ran it), `CombatSystem.ambientFrame`. |
| V3 | §8 | **Bosses by their def.** Every boss group (`ENEMY_INFO[k].boss`, `def.boss`) gets an arena; `_bosses` lists them (level order), `_boss` is the one whose fight runs or ran last (the first until a fight starts; `state().boss`); the see-through works for each. A boss's adds: `def.adds` (kind) → 6 foes at level 5 (`bossAdds`); the bar's phases and the phase-time slots: `def.phases.length + 1`. **`def.introOnSpawn`**: a boss whose group appears through the story — or is there at the level's first step — enters its `intro` at the next step, the ambient step's too (`_introPending`, `_startIntros`; its brain plays it: the dragon's descent). Its `bossIntro` closes the arena on a player inside it (the companions pulled in at the next active frame when it closed in a scene); a player outside: the arena waits (`_closePending`) and closes when the player stands 0.6 u inside it (`_closeCheck`), the companions near the player come in (companions already inside stay where they are). A `bossAwake` in the ambient step shows nothing: the bar and the boss framing come at the next active frame (`_awakePending`), with **no name banner** (the story's title card names it). After a death reset such a boss waits in its dormant state as any boss (its brain's rule). |
| V4 | §7.4, §7.5 | **Swarms and besiegers.** A `swarm` group's foes (`e.swarm`) wake — `notice`, then rush — at the first active step after the group appears or at the level's first active step when it is there (`_swarmPending`, `_wakeSwarms`; never in the ambient step: a scene's foes stand idle until it ends); each takes the player, or the companion that is nearer (`target`, held as after a companion's hit). A swarm foe has no leash, no zone (`zone` −1, also for `_wakeGroup`), aggroes at any distance (after a give-up's calm), accepts chase paths up to 80 u, never gives up when stuck or unreachable (it paths again), and a swarm flier is held to the map only. `e.besiege` (the group's `besiege` [x, z] or [x, z, r], level data clamped) is read by the brutes' idle. |
| V5 | §7.4, §10.1 | **Status effects** on enemies, from a player-side hit — a player or companion hitbox, a player-side shot — carrying `HitStatus` (`chill`, `slow`, `freeze`, `stun`, seconds ≤ 30; enemy-side records carry none: the party takes no status), applied after the hit's reaction to a living foe it hurt (`_applyStatus`; not a guarded hit), and through `e.chill(s, slow)` / `e.freeze(s)` / `e.stun(s)` directly. **Chill**: the foe's whole step — moves, attack timelines — and (core) its sprite's animation × (1 − slow) (slow 0 → 0.35, ≤ 0.9; the longer time and the stronger slow win), a frost look (a cold colour ratio through the highlight — red × ≈0.74, blue × ≈1.65, breathing — and a faint rime mix that stays under the wind-up pulse), frost motes (the healGlow pool). **Freeze**: held — at its next update the attack is cancelled (brain `cancel`, markers, token) and it enters the shared `stun` state with no brain call (its timers paused), no knockback, its animation stopped (sprite speed 0), an ice look (a mix 0.3 toward pale glacier ice under a strong cold ratio), ice glints; it thaws with a shatter (ice chips, streaks, a high `guard`) back to `engage` (or `idle`). A boss is only chilled (slow 0.5); a passive kind only tinted. **Stun**: held in the hurt pose, core's dizzy stars over it (the `stun` effect, 0.35 u over the head); not a boss or a passive kind. A held foe that is woken (its group noticed the player, a taunt) keeps its hold and fights when it ends. Status timers run on the foe's unscaled time; `statusOn`, `frozen`, `held`, `timeScale`, `statusInfo()`. Every burst is an override of a warmed combat preset (per-particle fields only): no pool, no program. |
| V6 | §6.3, §11.4 | **Big hits.** `HitSpec.feel` / `ProjectileSpec.feel` = `HitFeel { stop (hit-stop frames, ≤ HIT_STOP.cap), shake [amplitude ≤ 0.6, seconds ≤ 1.5] }`: applied once per hitbox per sub-step (the first foe it hit jitters) — a companion's big spell may stop and shake (their hits have none otherwise). **Crowds**: a player or companion hitbox that hits ≥ 3 foes in a sub-step gives each only the soft half of its hit flash (`Enemy.softenFlash`: 0.4, not 0.85), so a crowd frozen in a hit-stop does not turn into white blobs. |
| V7 | §6.3, §28 A3 | **Taunt and ward.** `sys.taunt(ally, x, z, r, seconds)` → the foes drawn: every foe within `r` (+ its radius) of (x, z) — idle ones woken; not a boss, an add, a passive kind, a foe walking home or one the story took away — targets the companion (`target`, `tauntT`: `_retarget` keeps it on the companion until the taunt ends, the companion falls or leaves; event `allyTargeted`). `sys.ward(frac, seconds)` (frac ≤ 0.9, ≤ 60 s; up to 8 wards, the strongest counts, each runs out in its time, hit-stop included): every hit on the player and the companions — mv, flat ticks, shots, `strike` — × (1 − frac) (flat ≥ 1), a gold glint on the one spared; a death reset or a rest clears them. `wardFrac` (getter), `state().combat.wardFrac`. |
| V8 | §9.3 | **A brain's death throes.** `Brain.dead(e, h, ctx) → boolean`: every sub-step while dead and not faded (the ambient step too: a death cutscene); returning true keeps the default fade off — the brain fades `e.sprite.opacity` itself (core stops updating the dead at opacity ≤ 0.001). |
| V9 | §11.5 | **Effects from the packages' frames.** `CombatFx.play` / `ctx.fx` take any atlas frame (FxSprites `FX_FRAMES`, the packages' `./fx/*Fx.js`) besides the named effects; its look comes from `FxOptions` — `mode` (billboard / flat / screen), `lift`, `color`, `loops` or `loop` + `duration`, `rot`, `spin` (rad/s), `grow` (scale/s), `back`, `fps` — in the same quad batch (no program, no draw call). Named effect `swarmBurst` (the ember imp's diving burst, flat). Capacity: 128 live effects; the FxQuads batch 512 quads. `ctx.burst(…, opts)` overrides per-particle fields of a preset. |
| V10 | §7.6 | **Projectile looks.** `ProjectileSpec.look` = `ProjectileLook` (kept by reference: a package's constant): its atlas frame, mode, colour, scale, rot, spin, fps instead of the kind's; a particle `trail` along the flight (`trailEvery`, `trailCount`); at a target, a wall or an arc's landing its `hitBurst` / `hitCount`, `hitFx` (a named effect or a frame) / `hitFxScale`, `hitSfx` / `hitVolume` / `hitPitch` instead of the kind's impact; at the end of its range `fadeBurst` / `fadeCount`. The kind keeps the flight rules (straight or arc). Kinds `swarmOrb` (the imp's orb) and `swarmSpit` (the whelp's spit): the swarm frames, sparks (`swarmSpark`) at a wall (5, a soft high `boltHit`) or at the end of their range (3). Player-side shots carry `HitStatus` and `feel`, copied into their contact. |
| V11 | §6.12 | **`environment.respawn: false`** (`CombatSystem.respawn`): a rest heals the player (and the companions) but brings no fallen foe back; the death reset leaves the dead dead as always. |
| V12 | §20.1, §20.2 | **Hooks and state.** `ward(frac?, seconds?)` (a new ward first; → `{ frac, wards: [{ frac, t }] }`), `statusOf(uid)` (`EnemyStatusState`: chill, slow, freeze, stun, held, timeScale, taunt, tauntT, target, aggro, swarm, besiege), `status(uid or 'all', HitStatus)`, `taunt(id, x, z, r, s)`, `strike(spec)`; `reset()` clears the wards, arms the intros on appearing and the swarms again (`_armSetPieces`), makes the first boss the focus one and restarts the level's own track (`CombatMusic.tracks.emberfall`: its `environment.soundtrack`). `state().combat`: `wardFrac`, `setpiece`, `ambient`, `player.kit` (the player's kit: `traveler` / `swordmaster`); `sky` (the sky dragons, DRAGON_CAMPAIGN.md §6.5). |
| V13 | §19 | **Warm-up and budgets.** Nothing new to warm: the status bursts override warmed presets, frame effects and looks are FxQuads instances, no marker style or material is added (programs after every check of `combat.vq.json` = at load, 56 on its fixture). The ambient step updates the idle foes near the camera (about the cost of their idle in play); no allocation per frame (the burst overrides are frozen constants). |
| V14 | §21 | **Tests.** [`sandbox/combat.vq.json`](../../sandbox/combat.vq.json) (helpers [`sandbox/combat_vq.js`](../../sandbox/combat_vq.js): a 64 × 56 fixture built in-page — three besieging packs at three houses, two ember imps, two swarms (`wave0` there at load, `wave1` on a flag), a sky dragon, the dragon boss with an arena on a flag, a second boss group, `respawn: false`, three heroes to join), `--page=game.html --query= --wait=0 --fps=0`, stepped and repeatable (a scene's script goes on between frames: `frames()` yields a macrotask per frame). It checks the load (a set piece; the swarm present at load rushed; the absent groups hidden; two bosses), the ambient step (a scene beside an idle pack: 200 ambient frames, no aggro, the pack moving at sprite speed 1, the sky dragon updated with `ambient`, its strikes and an arrow through the player harmless, the combat clock still, a woken foe frozen; after the scene the pack notices the player), the besiegers in a scene (they keep at their houses, no damage, no fight), the swarm (all five rush on the flag, the nearer companion drawn, no leash 50 u away), the status effects (chill halves a chaser's ground and its sprite speed; freeze holds with no slide and thaws; stun about 1 s with stars; a boss only chilled; a player hitbox with `freeze` and `feel`, a player shot with `chill`), the taunt, the ward (a flat 40 → 20, a companion too, the wards running out), `respawn: false` (A/B with `respawn` on), the dragon's intro on appearing in a scene with the player outside and inside the arena (no bar or banner in the scene; the bar after; the arena closing as the player walks in, the companions in), `Brain.dead`, a frame effect and a projectile look, programs. [`sandbox/combat.vq.looks.json`](../../sandbox/combat.vq.looks.json): screenshots — plain / chilled / frozen / stunned foes side by side on the combat fixture's arena floor, and an ambient scene over a besieged house. |
| V15 | — | **Deviations from DRAGON_CAMPAIGN.md §6.4.** (1) The ambient step runs only on set-piece levels (V1): on any level a story run holds the player for a talk script too, and Cinderwatch Pass's companions join through talk scripts — its foes wandering in those talks would change its play and the bot's digest. (2) A boss's adds keep the pool of 6 at level 5 (`def.adds` names the kind only; a count or a level would need `EnemyDef` fields in `defs.js`). (3) Status effects ride on the player side's hits only (the party takes no chill, freeze or stun). (4) A boss that wakes in a scene shows no name banner (V3). (5) The taunt also wakes idle foes in reach (a roar is heard). |
| V16 | §9.1 | **The foundation's API (DRAGON_CAMPAIGN.md §8).** `strike(spec)` → `StrikeResult { player, allies }`: one enemy-side area hit from no enemy (a sky dragon's fireball) resolved at once against the player and every companion — `HitSpec` shapes, `y` the ground when absent, ATK `atk` with `mv` or a `flat` hit, i-frames (a perfect dodge unless flat), god mode, knockdown, knockback from (`fromX`, `fromZ`), a `tag` hits each target once while it lives, the ward (V7); none in the ambient step. `marker(spec)` / `setMarker(id, spec)` / `freeMarker(id)`: ground markers owned by core for a combat actor that is no enemy (a death reset leaves them: their owner frees them). `skyDragons` (one `SkyDragon` per `skyDragon` object, present or not, made at `load`, warmed, updated every frame combat runs and in the ambient step, disposed). `applyPresence(present, { instant })`: `instant` on entering a level (a sky dragon is simply there or gone). `legendSkip`: combat legend rows the game leaves out by id (a campaign's `controls`). |
| V17 | §4.2 | *(review round, 2026-10-15)* **Nothing lands in the ambient step** (rv-tech M2): `_hitEnemy`, `_allyHitEnemy`, `_hitPlayer`, `_hitAlly`, `queueSplash`, `_splash` and `_allySplash` return at once while `_ambient` (a bolt that hits a wall in a scene bursts and splashes no one: before, its splash hurt and woke a pack). **The enemy clock and the wards stand** in a scene like the combat clock (rv-tech minor 5: `enemyTime` / `ctx.time` and the wards' time no longer run in `_ambientSubstep`; the sub-step counter and the boss intro's player lock still do). |
| V18 | §6.12 | *(review round)* **Nothing respawns, across a reload** (rv-play #8): on a level with `environment.respawn: false`, `fallenFoes()` lists the foes fallen in groups not yet defeated (uids) and `markFoesFallen(uids)` takes them out as the level is entered (as `markGroupsCleared` does for whole groups: not drawn, no event, XP or drop); the campaign keeps them in its save (`CampaignState.fallen`, base level id → uids; written only when a level has some, version 2 unchanged; `CampaignRuntime._leaveLevel` / `_restoreCombat`). A level whose foes come back keeps none. |
| V19 | §6.11, §7.4 | *(review round)* **The player does not rise into a swarm** (rv-play #10): the death reset `settle`s every surviving swarm foe (home again: calm `RESPAWN_CALM` 6 s — no sight aggro —, and its rush spent, `Enemy.rushed`: it aggroes like any foe until its group comes back or a reset). Other foes are unchanged (their sight range and zone keep them home). |
| V20 | §7.4 | *(review round)* **A boss resists the cold** (rv-play #4: an ice mage's lances kept Vorthrax at half speed and frost-blue for a whole fight): on a boss a chill's slow is at most 0.2 (`BOSS_SLOW_MAX`), one chill lasts at most 3 s however often it is renewed (`BOSS_CHILL_MAX`), then the boss rests 6 s when no chill takes (`BOSS_CHILL_REST`; `statusOf(uid).chillRest`); a freeze on a boss is that chill; its frost look is half a common foe's (`BOSS_TINT`). At most a third of a fight chilled, at 0.8 speed. |
| V21 | §11.4 | *(review round)* **The cinematic look's streaks in a fight** (rv-play #6: full-width lens streaks from every brazier, blaze, vent and the arena's fire wall crossed the party frames, the boss bar and the telegraphs): while `engaged`, `CombatLook` eases `postfx.settings.cinematic.streaks` to 0.35 × its baseline (2.2 → 0.77) with the engaged DOF's easing, and back when the fight ends — only while the cinematic stage is on (`cinematic.enabled`); the diorama's settings are never touched. |
| V22 | §13 | *(review round)* **One gold line for a pack's coins** (rv-play #7): coins collected in a row add up into one loot-feed line ("+9 gold") — shown 0.45 s after the last coin or 1.6 s after the first (`GOLD_FEED`, `_goldFeedStep`); the gold is counted at once, each coin still chimes. |
| V23 | §9.1 | *(review round)* **The sky dragons are capped** (rv-tech minor 13): at most 2 a level (`MAX_SKY_DRAGONS`, `skyDragonObjects(objects)` → `{ kept, left }`, a warning names how many are left out). **`releaseLock()`**: the player's lock-on released (for the director at a cutscene's start; the boss framing stays). **A companion's talk yields to an object** (rv-play #11, `Game._findInteractable`): with a waystone, a chest, a door — any interactable object — the best in reach, the party's members offer no talk (they follow the player everywhere and stood round the stone). |
| V24 | §21 | *(review round)* **Tests**: `combat.vq.json` adds `ambientSplash` (a splash bolt into a pack in a scene: 1950 → 1950 HP, no aggro; the A/B in play: 1950 → 1886, 3 aggroed), `ambientClocks`, `skyCap`, `bossChill` (3 s at 0.2, the rest, a common foe's full chill), `fallen`, `respawnCalm` (the swarm rushing at the start; none for 10 s after the fall), `goldFeed` (nine coins: one "+9 gold"), `interactPriority` (the waystone wins; the A/B: the companion's talk alone); `fresh()` puts joined heroes on *Hold Back*. [`sandbox/fix_core.fallen.json`](../../sandbox/fix_core.fallen.json): Vanquish the Evil Dragon's Sunhallow, three of a pack of five killed, saved, reloaded with Continue (`--page=game.html --query= --wait=0 --fps=0 --strict`): three fallen, two alive. [`sandbox/fix_core.streaks.json`](../../sandbox/fix_core.streaks.json): the lair (Cinder Vents wave 6, then Vorthrax) calm / fight with the old streaks / fight with the eased ones (screenshots; `--page=game.html --query= --wait=0 --fps=0`). |
| V25 | §8 | *(review round)* **A boss that climbs back to the sky ends its fight**: while its arena waits open for the player (`_closePending`, the intro played with the player outside), a boss whose brain turns `dormant` again (Vorthrax out of reach for 10 s, `ai/dragon.js` `outside`) ends the fight in `_closeCheck` → `_resetBoss()`: the bar hidden, the arena open, the boss framing off, the music back to section A, `engaged` settles; the boss stays as its brain left it, and the brain's dormant rule starts the next intro when the player comes in. Test: `tests.outside` in [`sandbox/dragon.js`](../../sandbox/dragon.js) (`dragon.fix.json`). |
| V26 | §6.3, §28 A4 | *(the party, 2026-10-15)* **The heroes' hits carry `HitStatus` and `feel`.** A companion's hitboxes and shots set them as the player's do — Frost Lance and Blizzard `chill` / `slow`, Glacial Tomb `freeze`, the shield bash `stun`, the big spells' `feel.stop` — and core applies them by V5 / V6; every other hit leaves them unset. Which hit carries what: [PARTY.md §12.6](../specs/PARTY.md#126-the-combat-cores-side). The party itself takes no status (V15 (3)). |
| V27 | §10.4, §11.3 | **The packages' art rides on the combat's batches.** The FX atlas is 1024 × 1024: the frames of §10.4 unchanged in its top-left 512 × 512 (hash `58faf4d5`), the packages' frames (`src/engine/pixel/fx/*Fx.js`) in the rest. Their burst presets (`src/engine/fx/presets/*.js`) share the four warmed pools (§11.3). No new program, pool or draw call. |
| V28 | §29.2 | *(the cutscene revision after the promo, 2026-10-17)* **The escape crosses the shot from wherever the dragon is.** `SkyDragon.applyPresence(false)` without a landing boss also starts the escape 20 u behind the camera's look point (`ESCAPE.from` along −`leave`, ≤ 3 u to a side, alpha 1, then `_aim`) when the dragon is level with the look point or past it along `leave` — its offset from the look point along `leave` > −`ESCAPE.ahead` (−5) — not only when it is farther than `ESCAPE.far` (30 u): before, a dragon north-west of the look point at `village-saved` flew straight off north, never over the shot (the victory's escape out of view). The sweep, the leave, the hold and the fade are unchanged; a story cut on the same frame as the `set` hides the move. Tests: `tests.escape` (`dragon.sky.json`), `dragon.escape.json` (the first sample behind the look point, ≥ 16 samples — 4 s — in view). |
| V29 | §20.2 | *(the cutscene revision, 2026-10-17; the story runtime's side)* **A fallen boss stays a look target while its body is seen.** `shot on <group>` / `camera <group>` (StoryRunner `_groupFoe`) skip foes out of play (their sprite hidden: a boss's pooled adds not spawned — alive, at home — and a group the story has away) and, with none of the group alive, return its fallen boss while its sprite is visible with opacity > 0 (the death's heap, until its fade: a dragon's 6 s + 2 s of game time); after that the group's home as before. A look already following the boss when it falls stays on its body (no re-focus). The death scene's push then centres on the body wherever the fight left it in the 28 × 22 u arena; before, a shot asked after the kill looked at a pooled add at the group's home. Tests: `tools/test-story-runtime.mjs` (the director section), [`sandbox/story.fallen-boss.json`](../../sandbox/story.fallen-boss.json) (VQ+`lair`). |

The content of the campaign built on the rows above follows: the boss (§29.1), the sky dragon
(§29.2), the player's second kit (§29.3) and the six new foes (§29.4, §29.5). Their scripted checks
and queries are listed in
[TESTING_AND_VERIFICATION.md](../development/TESTING_AND_VERIFICATION.md) and on the campaign's
design page ([vanquish-the-evil-dragon.md](../design/campaigns/vanquish-the-evil-dragon.md)).

### 29.1 Vorthrax, the dragon boss

The `dragon` kind — Vorthrax, the Ashen Tyrant, the boss of the Wyrmspine's lair
([DRAGON_CAMPAIGN.md §6.6](DRAGON_CAMPAIGN.md#66-the-dragon-boss-dragon)): data
[`defs/dragon.js`](../../src/game/combat/defs/dragon.js), brain
[`ai/dragon.js`](../../src/game/combat/ai/dragon.js) (its header lists the moves), sheet
[`monsters/dragon.js`](../../src/engine/pixel/monsters/dragon.js), frames
[`fx/dragonFx.js`](../../src/engine/pixel/fx/dragonFx.js), bursts
[`presets/dragon.js`](../../src/engine/fx/presets/dragon.js). Like the golem's (§8) its brain drives
every state (`update`); the Enemy supplies timers, markers, hazards and movement; core owns the
arena, the bar, the hit-stop, the music and the HP clamps (`e.hpFloor`), as for any boss by its def
(V3). Its randomness is `e.rng` only.

**The def** (a boss: `scaledDef` leaves its numbers unscaled; its `level` is display-only), tuned
for a level-10 party of four — the hero with 208 HP, ATK 39, DEF 13, and three companions — and a
1.5–2 minute fight (8000 HP since 2026-10-18, halved for a shorter fight; 16000 before, a 3–5
minute fight):

| Field | Value | Notes |
| --- | --- | --- |
| `name`, `epithet` | Vorthrax, The Ashen Tyrant | the boss bar's name; woken in a scene it shows no banner (V3): the story's title card names it |
| `hp` | 8000 | `phases` [0.65, 0.30]: thresholds 5200 / 2400 HP, shares 2800 / 2800 / 2400 (the threshold clamp of §8.3) |
| `atk` / `def` | 34 / 12 | against DEF 13 (× 40 / 66): a claw ≈ 29 (14 % of 208), the bite ≈ 39, the stomp's slam ≈ 33 and a ring ≈ 21, a barrage fireball ≈ 27, the dive ≈ 35, a breath tick ≈ 10, the burning ground 10 HP/s; the hero's hits × 0.63 |
| `poise` | 1800 per phase | Broken 150 f (vuln 1.3, exposed): a focused party breaks it about once a phase (at 420 it broke every ~10 s, a stun lock) |
| `speed`, `phaseSpeeds` | 2.2 → 2.6 → 3.0 u/s | it turns 90 / 110 / 140 °/s by phase |
| `radius`, `moveRadius`, `body`, `labelY` | 2.6, 1.6, [0, 5], 7.5 | the hurt radius covers the body and chest (the claws and the snout reach past it); `mass` ∞, `aggro` 0, `leash` ∞, `token` null |
| `adds` | `'whelp'` | three Ashwing Whelps at the phase-2 roar, three more at phase 3 when fewer than two live: core's pool of 6 at level 5 (V15 (2)), placed at the arena corners farthest from the player |
| `introOnSpawn` | true | its group appears through the story (the lair's `when: dragon-descends`): the descent starts at the next step, in a scene too (V3) |
| `xp`, `gold`, `drops` | 1200, [500, 500], none | like every boss's, its kill drops its gold and the `core` pickup (+20 max HP) |

**Balance** (the def's notes): `sandbox/dragon.lair.balance.json` — 120 s of the lair fight in god
mode, the swordmaster's combo without pause and its skills on cooldown, Seraphine, Lyra and Brannoc
on their presets — took 11534 HP (measured at 16000 HP), ≈ 112 DPS while it stands, ≈ 17 s of the
120 in the air (guarded); the traveller kit on the fixture (`dragon.balance.json`) 11307 HP,
103 DPS. At 8000 HP the probe kills it in 77.6 s (phase 3 reached; it stops at the kill) and the
careless-player probe (`fix_party.boss.json`) in 109.7 s: a human party ≈ 1.5–2 minutes (at 16000:
≈ 3 and 4–5); a hero alone far longer (the lair is
meant for four: a level is tuned for the party it offers, and nothing scales with the party).

**States.** `dormant` (in the sky: not drawn, guarded) until the player stands in its arena
(|dy| < 1; without an arena, within 12 u) → `intro` (270 f, guarded: the descent out of the sky
with its shadow under it, darkening, f0–140; the flare; touchdown at f150 with a harmless
shockwave, dust and a shake; the impact crouch; the roar from f215 — `bossIntro` at f0,
`bossAwake` at the roar) → `engage` (it turns toward the player, walks in, picks a move) ⇄
`windup` / `active` / `recover`; interrupts `phase` (the transition roar, guarded), `stagger`
(Broken) and `stun` (after the dive's crash). With `introOnSpawn` the intro starts when the group
appears, wherever the player is (V3). `die` / `dead`: the death below.

**Moves.** Seeded and weighted by distance (the weights in brackets), each with a cooldown from its
start; never the same move three times in a row (waived after 90 f with nothing legal); 45–75 f
between moves (phase 2: 36–60, phase 3: 24–45). Wind-ups × 0.8 in phase 3, never below 18 f; every
area is telegraphed by an enemy marker that fills over its wind-up. `boss.force(move)` takes
`claw | bite | tail | breath | gust | stomp | flight` (`DragonMove`; `rise` is the get-up).

| Move | Phases | Condition (weight), cooldown | Wind-up / telegraph | Hit | After |
| --- | --- | --- | --- | --- | --- |
| Claw | 1–3 | d ≤ 5.8, in front (3) | 32 f; sector r 5.6 ±55° ahead | 8 f: mv 1.4, kb 2.6 | 34 f |
| Bite | 1–3 | 3 ≤ d ≤ 7, in front (2.4); 60 f | 26 f; circle r 1.9 at the snout, 4.6 u ahead, tracking | 6 f: mv 1.9, kb 1.6 | 40 f: the punish window |
| Tail sweep | 1–3 | the player behind or beside it for 36 f, or d ≤ 6 (0.8); 360 f | 40 f; sector r 6.6 ±115° behind | 10 f: mv 1.25, kb 3.6, knockdown | 40 f |
| Fire breath | 1–3 | d ≤ 11, in front (2); 600 f | 54 f inhale (throat and cracks kindling); the whole sweep marked | 96 f of flame sweeping ±35° across the locked aim: a sector r 9.5 ±16° every 10 f (mv 0.5, kb 0.8); four burning patches along it (magma hazards r 1.4, 5 s, flat 5 per 0.5 s) | 40 f |
| Wing gust | 2–3 | d ≤ 8, in front (1.4); 540 f | 36 f; sector r 10 ±38° | 18 f: mv 0.3, kb 5.5 (a dust storm) | 30 f |
| Stomp | 1–3 | d ≤ 4.2 (2.2); 420 f | 42 f reared up; circle r 3.4 | the slam: mv 1.6, kb 2.8, knockdown; then 1 / 2 / 3 rings by phase, 16 f apart, to r 11 at 7.5 u/s, 0.8 wide (mv 1.0, kb 1.8) | 44 f |
| Flight | 2–3 | at once after the phase-2 roar, then by weight (1.5 at d > 7, else 0.8); 32 s | the take-off (50 f, a downbeat push), the climb out of sight (60 f; guarded, not drawn — only its shadow on the ground) | circling the arena while the barrage falls — 6 circles (phase 3: 10) r 1.7, each filling 66 f under a falling fireball (mv 1.3, kb 1.5); the dive's lane from the arena's far side through the player, 3.2 wide, tracking 54 f, locked 18 f; the swoop along it at 22 u/s (armoured, mv 1.7, kb 3, knockdown); the crash at its end (a ring, mv 0.8) | **stunned** 180 f (vuln 1.5, exposed), then it rises (`rise`, 40 f) |

**Phases** (`uGlow` (1.0, 0.42, 0.12) × a on the eyes and the cracks; + 2.6 × the breath's charge;
halved while stunned or Broken):

| Phase | HP | Walk | Glow a | Moves and events |
| --- | --- | --- | --- | --- |
| 1 | 100–65 % | 2.2 | 0.8 | claw, bite, tail sweep, fire breath, stomp |
| 2 | 65–30 % | 2.6 | 0.8 → 1.3 over 1 s | + wing gust, flight. The transition: a roar of 120 f, guarded, a push ring at f50 (r 0.5 → 7 at 10 u/s, no damage, kb 3.0), three whelps; the first flight right after it; the boss track's section B |
| 3 | 30–0 % | 3.0 | 1.8 ↔ 2.4 pulsing at 2 Hz | wind-ups × 0.8, three rings to the stomp, ten fireballs to the barrage; the roar cracks the arena open — 6 lava pools (magma hazards r 1.6–2.2, 12 s, flat 6 per 0.5 s, spitting), 3 new ones 3 s after the last has closed; three more whelps when fewer than two live; tint (1.0, 0.9, 0.86); section C |

The boss track is the level's `environment.soundtrack.boss` (the Wyrmspine's `dragon`, whose
`MUSIC_ROLE_SECTIONS` phases are A / B / C; §12.2).

**The player outside its open arena** (`outside`, `OUTSIDE`; the dragon fix round, 2026-10-15).
After an intro played with the player outside, while core keeps the arena open (`_closePending`,
V3), it walks to the point of its ground nearest the player and, while the player is within 24 u,
lobs a telegraphed volley of 3 barrage fireballs (2.5 u apart, landing outside the arena) every
4.5 s — it never just waits. A player out of that reach for 10 s is given up on: a roar, a 90 f
climb back into the sky (guarded, fading, its shadow under it) to `dormant`; core then ends the
fight (V25), and the dormant rule starts the next intro when the player walks in.

**On core's interfaces.**

- **Death throes** (`Brain.dead`, V8). `die` shows the throes' first frame (a roar at pitch 0.72, a
  shake 0.45 / 1.2) and hides its ground shadow, so a kill in the air leaves none behind; `dead`
  plays the throes (rearing 0–0.7 s, the sway, the collapse with a quake and dust at 1.5 s, the
  heap from 2.8 s), an ember storm (`dragonDeath` bursts) until 5 s, and fades the heap itself from
  6 s over 2 s (it returns true).
- **The barrage** (`ProjectileSpec.look`, V10). Each fireball is an enemy hazard circle r 1.7 that
  fills 66 f and hits (mv 1.3, kb 1.5, `dragonFireBurst`, `explosion`), and, 0.75 s before it
  resolves, a `boulder` arc shot from the shadow's head with the look `BALL_LOOK` (frame
  `dragonFireball`, trail `dragonTrail`, `dragonSmoke` at its end) — harmless itself: the circle
  hits.
- **Frame effects** (`ctx.fx` with the frames of `dragonFx.js` under constant `FxOptions`, V9):
  `dragonBlast` for a fireball's blast and the dive's crash, `dragonRing` for the fire ring, the
  quake of a landing, a slam or the crash and the push of a roar or a take-off, `dragonEmbers` on
  the ground where a fireball fell. Quads of the combat batch: no draw call.
- **Its shadow** is a `DragonShadow` (§29.2): a child of its sprite, made once per enemy, freed when
  the sprite leaves the scene, drawn under it in the descent, the air phase and the climb back.

**The sheet** ([`monsters/dragon.js`](../../src/engine/pixel/monsters/dragon.js)): **192 × 176**
frames (≈ 12 × 11 u: room for the raised wings), a parametric 3D rig rasterised per pose (a z-buffer
with normals, 5-tone ramps, scales, belly plates with magma between them, ember cracks, a
golden-hour rim and the lava's bounce), RNG-free. The 54 poses (`DRAGON_COLUMNS`: idle, walk,
hover, land, roar, bite, claw, tail, breath, take-off, dive, hurt, stagger, death, gust, stomp) come
in three strips — the side view facing left, the same mirrored for right, and a **front strip**
(`DRAGON_FRONT`, every pose turned to the camera) — wrapped into 9 rows of 21 cells, a 4032 × 1584
sheet, through the kind's `layout` (§10.3). The brain shows every frame itself
(`sheet.cell(name, dir)` → `sprite.setFrame`): the front view while the sprite faces the camera
(direction `down`), else the side its facing points to on screen; idle breathes at 3.5 fps, the walk
follows the distance walked, the wings beat at 9 fps. Glow texels: the eyes, the ember cracks, the
maw and the throat in the breath poses.

Tests: [`sandbox/dragon.html`](../../sandbox/dragon.html) with
[`sandbox/dragon.js`](../../sandbox/dragon.js) — `dragon.sheet.json`, `dragon.fight.json`,
`dragon.sky.json`, `dragon.balance.json`, `dragon.fix.json` (`tests.outside`)
(`--page=sandbox/dragon.html "--query=view=poses&set=idle0" --fps=0 --wait=500`; the sheet
`--query=view=sheet --wait=800`); the lair in the campaign: `dragon.lair.json`,
`dragon.lair.balance.json`
(`--page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1&story=lair" --wait=0 --fps=0`).

### 29.2 The sky dragon

The evil dragon as a shadow in the sky: a `skyDragon` level object (a rect; `combat: true`,
`setpiece: true`) flies loops over its rect and hurls fireballs; it cannot be attacked. The design
is [DRAGON_CAMPAIGN.md §6.5](DRAGON_CAMPAIGN.md#65-the-sky-dragon-dragon); the code is
[`SkyDragon.js`](../../src/game/combat/SkyDragon.js), made, warmed, updated and disposed by
`CombatSystem` (V16), its state a row of `state().combat.sky` (V12). As built:

| Rule | As built |
| --- | --- |
| Object fields | the rect `minX` … `maxZ` (world; the map when absent), `interval` [least, most] s ([5, 9], 1–60), `volley` 0–10 (2), `radius` 0.5–6 u (2.4), `power` 0–6 (1.6: the motion value of `SKY_ATK` 26), `leave` N / S / E / W (N), `ambient` (true: it flies in the ambient step) |
| Flight | ≈ 9 u/s, turning ≤ 50°/s toward a seeded point of its rect or (one target in three) a low pass over the player; wing-beats at 1.4 Hz, a glide of 1.5–3 s one beat cycle in five; a `wingbeat` whoosh on a downstroke within 11 u of the player, a distant `roarFar` every 14–28 s |
| Volleys | every `interval` s, only while the player is within its rect grown by 6 u: `volley` fireballs 0.22 s apart, each falling 1.3 s from 15 u above along a slanted line out of the shadow's head (a quad turned along its flight, sparks and smoke shed behind) |
| In a fight (`sys.engaged`, not in a scene) | **armed** fireballs: at a point ≤ 2.5 u from the player, at a companion (a roll below 0.25), or at a house within 24 u (a roll above 0.85). **Each ball has its own marker spec** (a circle of `radius`, core's `marker` API) filling over its fall; **the `armed` flag is apart from the marker**: an armed ball hurts whether or not its circle got a marker slot. At the impact `sys.strike` (one shared tag): within 60 % of the radius ATK 26 × `power`, kb 2.5, knockdown; the rest of the circle × 0.7, kb 1.5 |
| Outside a fight and in a scene | a **harmless spectacle** (`SPECTACLE`): no circle, no strike; on a house in the camera's view (7 times in 10 when one is there) or on open ground in view — from 4 u behind its look point to 18 u ahead (open ground from 7 u), 12 u either side — never within **5.5 u** of the player or a present companion; no ball when nothing qualifies. The village burns round the party; the party is not worn down between fights. A ball that starts to fall in a scene, or is falling when one begins, is disarmed (its circle freed) |
| The impact | a flash, the blast's frames (`dragonBlast`), a fire ring, flames, smoke, debris, a scorch with glowing embers fading over 9 s, a shake by distance (≤ 0.55 within 16 u), `explosion` |
| The escape (`ESCAPE`: absent through presence, no boss coming down) | at **12 u/s** it first sweeps over what the camera looks at (the story's shot, else the player): it aims 5 u past the look point along `leave`, turning × 2.6, live — following a shot that moves the camera and **keeping pace with a look point moving up to 26 u/s**; a look point farther than 30 u — or the dragon **already level with it or past it along `leave`, or less than 5 u behind it** (its offset along `leave` > −5: V28) —: it starts 20 u behind the look point (along −`leave`, ≤ 3 u to a side), out of view and dark at once; the sweep ends past the point or after 8 s. Then it flies off toward `leave` at 12 u/s, its shadow **dark 2.5 s more, then fading over 5 s** |
| The dive (absent with a boss coming down) | when the same story change brought a boss whose intro starts on appearing (`introOnSpawn`, V3), it banks hard (turn × 4.8) and dives at 22 u/s **to the boss's landing point**, fading within 7 u of it as the boss's own descent shadow darkens there — at the latest 2.6–3.8 s into the dive; no level data needed |
| The shadow (`DragonShadow`, exported; Vorthrax flies with one too) | a top-down silhouette in 4 wing-beat frames of 112 × 96 texels at 8 per u (a 14 × 12 u footprint, two neighbouring frames cross-faded), soft-edged, draped on a 29 × 25 grid the CPU fits to the ground each frame, the head ahead along the heading (the grid's leading row samples the mask's first rows; KNOWN_ISSUES VQ-18); drawn as a **multiply** — the colour written is what the shadow takes away, the blending keeps `dst × (1 − src)` at `uAlpha` 0.45, so the ground darkens as it is, fog and all (a shadow colour blended over fogged ground washed out); one `ShaderMaterial`, `luminati-dragonshadow-v1`, compiled with the level's warm-up |
| Caps and budget | at most **2** a level (`MAX_SKY_DRAGONS`, V23); 12 live fireballs, 48 impact effects (FX quads of the combat batch); bursts from the warmed pools; no light |
| Randomness | its own `RNG(hashString(obj.id))`, never the combat's (the bot's digest is unchanged on levels without one) |

Tests: `dragon.sky.json` on the dragon fixture (`tests.escape`: from the north-west past the look
point, level with it, 4 u and 8 u behind it); `dragon.escape.json` (the escape starting behind the
look point and in the camera's view window ≥ 4 s) and `dragon.village.json` in the campaign
(`--page=game.html "--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1" --wait=0 --fps=0`).

### 29.3 The swordmaster kit

A campaign's `player.kit: 'swordmaster'` (campaign.json `player`, `PLAYER_KITS` in
`CampaignFormat.js`; `Game.playerKit`;
[DRAGON_CAMPAIGN.md §6.8](DRAGON_CAMPAIGN.md#68-heroes-party-player)) gives `PlayerCombat` the kit
`PLAYER_KIT_RULES.swordmaster` of [`rules.js`](../../src/game/combat/rules.js): the skill slots
`SWORD_SKILLS` and an MP regeneration of **1.5/s** (the traveler's 0.8, §6.2: a hero who lives on
skills, MP 85 at level 10). Everything else is the traveler's (§6): stats, the combo's frames and
hits, the roll, the draught, the actions and the keys — the three skills sit on `skill1`–`skill3`,
**U / I / O and 1 / 2 / 3** (§5.1). The `traveler` stays the default; its code paths, tags and
numbers are unchanged (the bot's digest stays `978c16d7`). `pc.kit`, `pc.skills`, `pc.hfx`;
`state().combat.player.kit` (V12). Tuned for a level-10 hero (ATK 39); the campaign starts at level
10 (campaign.json `progress`), where all three open.

| Skill | Slot / keys | Unlock | MP | Cooldown | Total | Timeline | Hit | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Tempest Edge (`TEMPEST`) | skill1 — U / 1 | Lv 10 | 16 | 6.0 s | 50 f | wind f0–5, spin f6–41 (a quarter turn every 3 f), follow f42–49; hits f12–14, f24–26, f36–39 (three tags) | circle r 3.6 round the player: mv 1.2 / 1.2 / 1.7, kb 0.8 / 0.8 / 2.4 radial, poise 16 / 16 / 32 | super armour f0–40; a drift of 1.6 u/s with move input; dodge from f40; hit-stop 3 (the third hit 5); four spectral blades orbit from f4, open to r 3.0 by f14 and fly outward at f40, inside a storm ring (3D steel swords since 2026-10-21: the look below); SFX `bladeStorm` |
| Dragonfang Wave (`DRAGONFANG`) | skill2 — I / 2 | Lv 10 | 12 | 3.5 s | 30 f | wind f0–9, slash f10–15, follow f16–29; a lunge of 0.5 u over f5–10; the wave released at f10 | a crescent 3.0 u wide running 10 u along the aim at 24 u/s, piercing: every foe it passes is hit once, mv 3.2, kb 2.2 along the lane, poise 45 | aims like Ember Bolt (a soft target within ±45° and 12 u); breaks where the ground rises more than 0.9 u or drops more than 2.6 u (a cliff, a wall); dodge from f16, attack from f20; hit-stop 5 |
| Skyfall Judgement (`SKYFALL`) | skill3 — O / 3 | Lv 10 | 30 | 15.0 s | 66 f | tuck f0–7, cast f8–19, slash f20–27, thrust f28–35, follow f36–57, wind f58–65; airborne f8–28 on an arc 2.4 u high; the giant spectral sword falls from f12 (10 u up) | at f28: circle r 5.5 round the landing point, mv 5.0, kb 3.0, poise 120, knockdown (not a boss) | the leap carries toward a soft target within 7 u (landing 0.8 u short of it, at most 5.5 u), else 2.5 u ahead; i-frames f3–34; dodge from f46; hit-stop 8, shake 0.42 / 0.6; a ground glyph, a light pillar, the sword, cracks, two shock rings (core-owned ground markers) — since 2026-10-21 an engraved sigil and its rune plates, a giant 3D sword, a crack, the two rings; no pillar (the look below) |

- **The combo** keeps the traveler's frames, hits and numbers; A1 / A2 leave a pale wind-blade
  crescent (`heroGale`) where the traveler's slash is, A3 flings one forward along the facing — FX
  only. Hit metadata: `PLAYER_HIT_META` `tempest`, `tempestEnd`, `fang`, `skyfall` (source `skill`).
- **The HUD** reads the kit's slots (`pc.skills`): names `combat.skill.<str>` (`tempest`,
  `dragonfang`, `skyfall`; en / ja / zh in `strings.js`), the icons `tempest`, `dragonfang`,
  `skyfall` (`icons/combat.js` `SKILL_ICONS`, the `SkillDef.icon` type), a locked slot's *Lv N*
  plate from `unlock`.
- **`HeroFx`** (`PlayerCombat.js`; made for the swordmaster only, `pc.hfx`): 32 pooled effects in the
  combat FxQuads batch — one draw call with every other combat effect — playing the frames of
  `heroFx.js` (§10.4: `heroGale`, `heroBlade`, `heroCyclone`, `heroWave`, `heroSword`, `heroSigil`,
  `heroCrack`, ≈ 104 k texels) tinted by `HERO_TINT` (a pale steel blue for the wind and Tempest
  Edge, crimson-gold for the fang, holy gold for Skyfall); they hold in hit-stop. Seven burst
  presets ([`presets/hero.js`](../../src/engine/fx/presets/hero.js): `heroWindSpark`,
  `heroFangEmber`, `heroHoly`, `heroGlint`, `heroGust`, `heroDustRing`, `heroDebris`) share the
  warmed pools: no pool, no program. *(2026-10-21: the pool holds 96 effects — measured peaks: the
  combo 8, Tempest Edge 8, Dragonfang Wave 11–12, Skyfall 12, a wave chained into a Skyfall 17 —,
  which the look below spawns; `HERO_TINT` is gone, the tints are the look's. Every `set` writes
  `soft` and `halo` (§11.1); `pair(spec, frame, color, halo = 1)` spawns a body under the halo's
  gate and its lit layer over it (a hair above a flat body, toward the camera for an upright one);
  every tint × (1 − 0.6 uNight); `settle(dt, seconds)` fades them out on the frame's own time (a
  story scene), the Fang wave's quads only veiled; `fadeTag`, `countTag`, `endWave`,
  `alive(rec, id)` (a record is recycled once it dies). An eighth preset, `heroMote`, and retuned
  colours: steel, crimson and burnished gold, `hdr` ≤ 1.6; [fx.md §9.4](../architecture/modules/fx.md#94-the-packages-presets-fxpresetsjs).)*
- **The look** *(2026-10-21, review fixes 2026-10-22; [DRAGON_CAMPAIGN.md §6.8](DRAGON_CAMPAIGN.md#68-heroes-party-player),
  [design/COMBAT_VFX.md](../design/COMBAT_VFX.md))*. [`SwordmasterFx.js`](../../src/game/combat/SwordmasterFx.js),
  a chunk of its own (44.83 kB) that `CombatSystem.load` imports only when the player's kit is the
  swordmaster's (§28 A14): **`sys.sword`** (`SwordStage`: the 3D swords —
  [`SpectralBlades`](../../src/engine/fx/SpectralBlades.js), capacity 16 —, the FX batch's halo,
  one warm sword of each palette and a halo quad at the warm-up) and its `director(pc)`, the
  player's **`pc.look`** (`SwordmasterFx`; null for the traveler). The moves' timings reach it at
  run time through **`pc.moves`** (`{ F, TEMPEST, DRAGONFANG, SKYFALL }` of `rules.js`): a lazy chunk
  importing `rules.js` itself made the bundler split `rules.js` out of the combat chunk. Visuals
  only: `PlayerCombat` keeps every frame, hit, tag, hit-stop, shake and sound and calls the look's
  hooks — `windup(S)` / `swing(S)` (a combo step), `draught()`, `tempest(beat, i)` (`'start'`,
  `'wind'`, `'blades'`, `'spin'`, `'hit'`, `'release'`), `fang('windup' | 'release')`,
  `waveBeat(W)` / `waveEnd(W, wall)`, `skyfall('crouch' | 'leap' | 'sword' | 'impact')`,
  `skyfallEnd(frame)` (the action cleared: run out or cut short), `visuals(dt)` (in
  `_applyVisuals`, before `HeroFx` writes), `clear()` (`_clearHeroFx`: a reset, a revive). The
  stage listens to the combat's `'hit'` event **read only**: `onHit(e)` tells which move struck `e`
  by the hit's tag (`sys.tags.has(tag, e)` with Tempest Edge's three tags in their hit windows, the
  wave's tag) and marks it — a cut (`heroCut`) or a bite (`heroBite`), at most 8 live —; it never
  registers a tag or draws from the fight's RNG (its own: `sword:player` ^ the combat seed), so the
  bot keeps `978c16d7` and `combat.hero.json`'s determinism is the same (the swordmaster's A/B
  trace `78e36589` too). The moves: *the combo* — a slate gale crescent with its silver lit edge
  (`heroGale` / `heroGaleLit`; A3 the thrust streak and a blade flung on with two after-images,
  a spark of light); *Tempest Edge* — a gathering ring and light, four 3D steel swords on their
  orbit (two motion ghosts each), their runes filling hit by hit, a cut on each foe struck, flying
  out and dissolving at the release, a dithered storm ring at knee height, a dim steel light orbiting
  over the storm (a death mid-skill flies the swords out and gives the light back); *Dragonfang
  Wave* — three gathering stars, a crimson crescent skimming the ground with after-images and a
  crest of fangs at its front, a bite on each foe it passes, a crimson light riding the front;
  *Skyfall Judgement* — a crouch star, a dark engraved sigil whose eight rune plates ignite in turn,
  a giant 3D sword (6.4 u, its point sunk 0.8 u: blackened steel, gold edge bevels and fittings,
  pale-gold runes) falling point first from f12 with its shadow converging on the landing point,
  biting at the slam, standing through the hold, dissolving point to pommel; a crack that flashes
  gold and is dark within 0.45 s, a low dark dust ring (the old white copy, crit star, light pillar
  and cream veil are gone). A foe the camera sees behind the sword's upper part (from 1.5 u up),
  standing at least 1 u past it and not the one struck, makes it a cut-out ghost (0.45 of its texels
  cut); the boss only while the blade overlaps it on screen (0.25). **Lights**: one move light at a
  time (`World.acquireSpellLight`; a new skill takes its predecessor's over) and a `minor` spark
  for A3 and the draught (a free light only); steel × dayK(0.55), crimson and gold × dayK(0.4), a
  flash's part above its hold × dayK(0.25) on the frame's own time, no pulse at a hit (the foe
  struck is in its core flash), none above 6, every one ≥ 2 u up; the gold lit layers and
  Skyfall's light also dim under a low sun (× (1 − 0.35 · low), low = 1 − smoothstep(0.3, 0.65,
  the sun's height): 0.73 at the Wyrmspine's 17.3); dark while hushed, given back after every move,
  at a reset (`dropLights`) and a travel. **Skyfall's two rings** stay the core's gold
  `GroundMarkers` (`player` style) but dim × (1 − 0.5 uNight) after dark and × (1 − 0.6 · low)
  under a low sun (`RING_NIGHT_DIM`, `RING_LOW_SUN` in `PlayerCombat.js`: 0.54 at 17.3; their
  colour is GroundMarkers'). **Scene settle** (§28 A14): the lights given back at once, every
  effect fading out over 0.25 s of frames, the swords dissolving, the wave's quads only veiled
  (the wave hits on after the scene) and shown again; a move resumes without its ornaments (a slam
  after a settle lands without crack, star or sigil pulse); the map or a talk only holds the look.
  The blade's glow texels (`gear.bladeGlow`, Aldric's spec; `setGlow` steel, crimson or gold)
  charge through each move and flash at its release (≤ 2.5). Programs: the swords' two
  (`luminati-spectralblades-v1`, `-depth-v1`) and the halo's where no other stage made it — the
  `combat.hero` fixture + 3 over the traveler kit; Sunhallow 79 and the Wyrmspine 75 with every
  hero's look; draw calls + 3 while the swords stand (the swords, their shadow, the halo of the
  lit quads beside them). **Open**: at golden hour Skyfall's slam frame (f28) is still ≈ 3 points
  over master in the fire band (one frame); at noon its slam frame's
  brightest white is 1.04–1.35 against master's 0.7–0.84 (not his lights); the rings stay gold
  (recolouring them needs a GroundMarkers style).

Tests: `sandbox/combat.hero.json` ([`combat_hero.js`](../../sandbox/combat_hero.js): the kit on the
combat fixture through `Game.swapLevel` at level 10 — the kit, each skill, determinism, programs,
peak-frame screenshots) and `combat.hero.ui.json` (the HUD); `--page=game.html --query= --fps=0`.
`combat_hero.js` `gpuAt` reads the GPU in a busy mode (several redraws per task, the minimum): the
frame-paced reading swung ±30 % with the GPU's clock. The look *(2026-10-21)*:
[`sandbox/combat.sword.json`](../../sandbox/combat.sword.json) (helpers
[`combat_sword.js`](../../sandbox/combat_sword.js); `"--query=campaign=vanquish-the-evil-dragon&autostart=1&new=1" --wait=0 --fps=0 --strict`:
every move on a held pack at noon, at night and on the Wyrmspine at golden hour, at most one move
light and one spark held and none refused, programs at load = after, the scene settle and a slam
after it, the wave veiled in a scene, the map, the ghost — never over the foe struck —, a death
mid-Tempest, a travel) and `combat.sword.none.json` (Cinderwatch and Emberfall: no look, nothing
fetched; inline, so it runs on `--dist` too).

### 29.4 The brutes

The Drakeborn Ravager, the Ashen Hellhound and the Wyrmcult Pyromancer
([DRAGON_CAMPAIGN.md §6.7](DRAGON_CAMPAIGN.md#67-monsters-brutes-swarm)): medium, strong foes that
besiege houses in groups of 3–5, placed at level 8–10. Data
[`defs/brutes.js`](../../src/game/combat/defs/brutes.js); brains
[`ai/drakeborn.js`](../../src/game/combat/ai/drakeborn.js),
[`ashhound.js`](../../src/game/combat/ai/ashhound.js),
[`wyrmcaller.js`](../../src/game/combat/ai/wyrmcaller.js); sheets `monsters/<kind>.js`; frames
`fx/bruteFx.js`; bursts `presets/brutes.js`.

Base stats at enemy level 1, scaled by §7.2 (the level-10 HP and ATK in brackets):

| kind | Display name | Role | HP | ATK | DEF | Poise | Mass | Speed | Aggro / leash | Hurt r / move r | Body | XP | Gold | Heart / mana / draught | Token | Frame |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `drakeborn` | Drakeborn Ravager | heavy brute | 250 (700) | 16 (33) | 7 | 110 | 3.5 | 2.5 / gore 9.5 | 9 / 14 | 0.7 / 0.5 | [0, 2.9] | 40 | 12–24 | 22 / 12 / 5 % | melee 1 | 76×72 |
| `ashhound` | Ashen Hellhound | fast pack hunter | 290 (812) | 16 (33) | 4 | 40 | 1.8 | 4.4 | 10 / 14 | 0.55 / 0.4 | [0, 1.4] | 26 | 6–14 | 16 / 8 / 3 % | melee 1 | 64×48 |
| `wyrmcaller` | Wyrmcult Pyromancer | fire caster | 125 (350) | 18 (37) | 2 | 25 | 1.0 | 2.5 | 11 / 14 | 0.4 / 0.3 | [0, 2.3] | 30 | 8–16 | 12 / 30 / 4 % | ranged 1 | 56×56 |

At level 10 against the hero (208 HP, DEF 13): a cleave ≈ 26, the slam ≈ 32, the gore ≈ 30; a bite
≈ 17 (a combo of two or three), the pounce ≈ 25, a breath tick ≈ 6; a fireball ≈ 28, a pillar ≈ 25.
`labelY` 3.8 / 2.4 / 3.0 (over the horns, the mane's flames, the staff's fire). Measured with
`sandbox/brutes.fight.json`: each group falls in 17–32 s to a fight bot that never dodges, the player
losing 80–290 of its 208 HP.

**Besieging** (the idle; `besiegeStep` in `ai/drakeborn.js`, shared by the three). With
`e.besiege` (the group's house, V4) each brute takes a spot on the house's ring — from its home's
side, spread by its index, clear of the other besiegers' spots, standable —, walks there, faces the
house and attacks the wall on a cycle staggered by its index: the ravager chops (2.6 s; every
third swing an overhead chop; `wallHit`, `crash`), the hound rears and rakes (2.2 s; every third
cycle a howl), the pyromancer, from 1.5 u beyond the ring, flings a fireball at the roof (3.6 s:
`bruteFireball` bursting high on the wall, flames on the roof's edge, motion value 0). No hitbox, no
aggro side effects: the combat core decides aggro, and the same idle plays in a story scene's
ambient step (V2). Without a house they wander.

**Moves** (§7.3: every wind-up ≥ 18 f, a marker for every area). A target out of reach is chased
along the walk grid.

| Kind | Move | Condition, cooldown | Wind-up / telegraph | Hit | After |
| --- | --- | --- | --- | --- | --- |
| drakeborn | (engage) | a slow, relentless advance at 2.5 u/s; the first engage after a notice opens with a roar (24 f) | — | — | — |
| drakeborn | Cleave | d ≤ 3.0; 54 f | 30 f; sector r 2.6 ±70° (the facing locks for the last 8 f; it steps in while > 1.8 u) | 6 f: a 0.6 u lunge, mv 1.3, kb 2.0 (`bruteCleave` on the ground); 35 % a backhand with its own 20 f wind-up and marker (mv 1.1, kb 2.4) | 36 f |
| drakeborn | Ground slam | d ≤ 3.6, 30 %; 6 s | 42 f; circle r 3.0, 1.1 u ahead (locked for the last 12 f) | 4 f: mv 1.6, kb 2.8, knockdown (`bruteQuake` cracks); then a shockwave ring r 1.2 → 5.4 at 10 u/s, 0.9 wide (mv 0.5, kb 1.6) | 50 f |
| drakeborn | Charging gore | 4 ≤ d ≤ 9, line of sight, 55 %; 7 s | 44 f; a lane 1.6 wide as long as its free run (≤ 10 u), tracking 32 f, locked 12 f | a charge at 9.5 u/s, armoured: a circle r 1.0 ahead each sub-step, mv 1.5, kb 3.2, knockdown | into a wall or a collider: a crash, it reels 70 f (× 1.3 damage taken); else a 20 f skid and 40 f |
| ashhound | (engage) | fast (4.4 u/s) and never still: it circles the target at 2.8–4.6 u (the pack split to both sides by index) and darts in; a 12 f snarl opens | — | — | — |
| ashhound | Bite combo | d ≤ 2.4; 40 f | 20 f; sector r 1.7 ±45° (locked for the last 6 f) | 5 f: a 1.0 u lunge, mv 0.85, kb 0.6 (`bruteBite`); a second bite always, a third at 45 %, each with its own 18 f wind-up and marker | 26 f |
| ashhound | Pounce | 3.5 ≤ d ≤ 7.5, line of sight, 50 %; 5 s | 30 f; a landing circle r 1.6 at the target 0.25 s ahead (locked for the last 8 f), filling over the wind-up and the 22 f leap | the landing: mv 1.25, kb 2.2, knockdown | 34 f |
| ashhound | Fire breath | 1.5 ≤ d ≤ 5.5, line of sight, 40 %; 8 s | 36 f; a cone r 5 ±28° (locked for the last 10 f) | 54 f of fire (`bruteBreath`): a fresh tag every 9 f, mv 0.32, kb 0.25 — six ticks for one who stays | 28 f |
| wyrmcaller | (engage) | keeps 5.5–9 u from its target at 2.5 u/s, circling slowly, backing off along the best clear way when pressed | — | — | — |
| wyrmcaller | Fireball | d ≤ 11, line of sight; 2.6 s | 28 f; then a lob to the target's position 0.35 s ahead, landing after 0.8 s in a circle r 1.8 that fills over the flight | mv 1.25, kb 1.8 — **a delayed hazard plus a visual projectile**: the circle hits; the lobbed `bruteFireball` (a `ProjectileSpec.look` with an ember trail) is motion value 0. An interrupted cast still lands; the fireball of a caster that died lands harmless | 16 f |
| wyrmcaller | Flame pillars | d ≤ 10, line of sight, 45 %; 9 s | 34 f channel (the cult's sigil `bruteSigil` under it); then three circles r 1.5 under the target, 0.45 s apart, each filling 0.8 s over a sigil | each a pillar of fire (`brutePillar`): mv 1.1, kb 1.4 | it channels (token held) until the last erupts |
| wyrmcaller | Blink | the target within 3 u for 30 f, or two melee hits within 1.5 s; 5 s | 14 f in a swirl of fire | it reappears up to 5 u away; a fire circle r 1.6 where it stood erupts after 0.5 s (mv 0.6, kb 1.4) | — |

Deaths ride on `Brain.dead` (V8): the ravager crashes down and lies 30 f, an ember gasp rising,
then fades over 40 f; the hound's mane gutters out over 20 f, then a 30 f fade; the pyromancer burns
up for 16 f, then a 34 f fade. Glow (`uGlow`): the ravager's ember eyes, the hound's mane and cracks
(brighter as it winds up and breathes), the pyromancer's staff flame (brighter while it casts).
Test hook: `enemies[i].ai.force` = a move name (`cleave` | `slam` | `gore`, `bite` | `pounce` |
`breath`, `fireball` | `pillars` | `blink`) makes it the next one picked as soon as its range allows.

**Sheets** (`DIRECTIONS` rows, the `COMMON` columns and their own): 76 × 72, 64 × 48 and 56 × 56
frames — the contract's 48 × 48, 48 × 32 and 40 × 40 had no room for the cleaver raised over the
horns, the hound's length and tail, the staff and its flame. Heights: the ravager ≈ 3 u to its crown
(3.6 with the horns), the hound 1.3 u at the shoulder, the pyromancer 2.3 u to its hood.

Tests: `sandbox/brutes.art.json`, `brutes.besiege.json`, `brutes.attacks.json`, `brutes.scene.json`,
`brutes.fight.json`, `brutes.perf.json`, `brutes.lineup.json` ([`brutes.js`](../../sandbox/brutes.js);
`--page=sandbox/index.html --query= --fps=0 --wait=500`).

### 29.5 The swarm

The Scalekin Skirmisher, the Ashwing Whelp and the Ember Imp
([DRAGON_CAMPAIGN.md §6.7](DRAGON_CAMPAIGN.md#67-monsters-brutes-swarm)): small foes that rush the
party in packs of up to 8 (`swarm` groups, V4: no leash, no zone, aggro at any distance, no
give-up), waves of 12–24 on screen, placed at level 8–10. Data
[`defs/swarm.js`](../../src/game/combat/defs/swarm.js); brains
[`ai/kobold.js`](../../src/game/combat/ai/kobold.js) (also the pack helpers),
[`whelp.js`](../../src/game/combat/ai/whelp.js),
[`emberimp.js`](../../src/game/combat/ai/emberimp.js); sheets `monsters/<kind>.js`; frames
`fx/swarmFx.js`; bursts `presets/swarm.js`. The whelp is also Vorthrax's add (§29.1).

Base stats at enemy level 1, scaled by §7.2 (the level-10 HP and ATK in brackets), after the fix
round:

| kind | Display name | Role | HP | ATK | DEF | Poise | Mass | Speed | Aggro / leash | Hurt r / move r | Body | XP | Gold | Heart / mana / draught | Token | Frame |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `kobold` | Scalekin Skirmisher | spear | 150 (420) | 14 (29) | 2 | 14 | 0.7 | 3.8 / rush 4.8 | 10 / 14 | 0.32 / 0.26 | [0, 1.0] | 9 | 1–4 | 6 / 6 / 0 % | melee **0.75** | 24×24 |
| `whelp` | Ashwing Whelp | dragonling | 160 (448) | 14 (29) | 3 | 0 | 0.9 | 3.5 (hops) / rush 4.4 | 10 / 14 | 0.42 / 0.32 | [0, 0.95] | 10 | 1–5 | 7 / 5 / 0 % | melee **0.75** | 32×24 |
| `emberimp` | Ember Imp | flier | 100 (280) | 12 (25) | 0 | 0 | 0.5 | 4.6 (flying, hover 1.6) | 11 / 14 | 0.32 / 0.28 | [−0.4, 0.45] round its hover | 9 | 1–4 | 5 / 9 / 0 % | ranged 1 | 24×24 |

- **The fix round** (rv-play #7, 2026-10-15: 98 foes fell to the party in the Wyrmspine with the
  player never below 164 / 208 HP, a wave gone in 10–20 s): HP × 5 (the kobold 28 → 150, the whelp
  32 → 160, the imp 20 → 100) and ATK × 1.5–1.75 (8 → 14, 9 → 14, 8 → 12). Measured with
  `sandbox/fix_party.waves.json` (a careless player in fixed steps — no roll, no draught — and the
  three companions on each of the six waves, from full HP; two runs): a wave takes 17–44 s (≈ 30 s)
  and costs that player 6–81 % of its HP (≈ 40 % on average); nobody dies. At level 10 against the
  hero (DEF 13): a jab ≈ 15, the lunge ≈ 22; a bite ≈ 17, a fire spit ≈ 14; a fire orb ≈ 13, the
  diving burst ≈ 19.
- **Tokens.** A kobold or a whelp takes three quarters of a melee token (`cost: 0.75`, §7.5): the
  budget of 3 lets four small foes strike at once — a pack is dangerous because it presses from
  every side; six at once buried the hero under sprites. An imp takes a whole ranged token: two cast
  at a time.
- **Poise.** The kobold's hide shield takes one swing (14 > A1's 10; the combo's second breaks it);
  whelps and imps flinch from every hit. The imp's knockback × 1.5 (a flier).

**The pack** (`packInit`, `packMove`, `packHold`, `flanking` in `ai/kobold.js`, shared). Every swarm
foe has a place round its target (the player, or the companion that drew it: `ctx.player` is the
target's view): an angle `base + off` on a ring — `base` the bearing from the target to the foe's
home when it first engages (a group shares it: a pack that appears ahead arrives from ahead), `off`
spread by index round the full circle (0, ±45°, ±90°, ±135°, 180°, a seeded jitter), the outer half
of the group a ring further out. From afar it runs toward a point that turns a few u per step toward
its place, so a pack fans out as it closes in and spirals into its places (no conga line); a rock in
the way parts the pack round its sides, and only where that is blocked too it follows a walk-grid
path. Near its place it holds — shuffles round the ring facing the target, guard up, now and then a
feint. Only a foe holding a token strikes; the rest keep their places until one comes free, so the
pack takes turns. Foes behind the target (`flanking`) strike sooner (cooldowns × 0.6).

| Kind | Move | Condition, cooldown | Wind-up / telegraph | Hit | After |
| --- | --- | --- | --- | --- | --- |
| kobold | (pack) | ring 3.3 u (the outer half 4.4); approach 3.8 u/s, rush 4.8 u/s | — | — | after every strike a 1.1 u hop back; a player swing starting within 2 u: 15 % the same hop (100 f) |
| kobold | Jab | a token within 4.4 u, `canMelee`, on screen (it runs in to 2.4 u first, giving the token back after 1.2 s); 70–150 f | 20 f darting in at 5 u/s to 1.3 u (the facing locked for the last 6 f); no marker (r < 1.5) | 5 f: a lane 1.75 × 0.55 along the spear, mv 0.85, kb 0.4; 35 % a second jab with its own 18 f wind-up | 22 f |
| kobold | Lunge | 3.4 ≤ d ≤ 5, the same conditions; 300–480 f | 32 f; a lane marker 0.8 wide (the free run ≤ 3.4 u + 0.9), tracking 20 f, locked 12 f | a 12 f dash along it: a circle r 0.55 at the spear tip each sub-step, mv 1.25, kb 1.0 | 30 f |
| whelp | (pack) | short hops (a 24 f cycle, most of it airborne); ring 3.7 u (the outer half 4.8); 3.5 u/s, rushing 4.4 | — | — | — |
| whelp | Bite | a token within 4.8 u, `canMelee`, on screen (it hops in to 2.6 u first); 80–160 f | 22 f stepping in at 4 u/s to 1.6 u (the facing locked for the last 6 f) | a 1.3 u hop-bite over 9 f: sector r 1.05 ±55°, mv 1.0, kb 0.5 | 26 f; 75 % a 1.4 u hop back |
| whelp | Fire spit | 4 ≤ d ≤ 8, line of sight, on screen, a token; 300–450 f | 34 f (the throat glowing brighter); a lane marker 0.5 wide to the predicted point + 1.5 u (≤ 8.5), tracking the target 0.3 s ahead for 22 f, locked 12 f | a `swarmSpit` glob: 9 u/s, radius 0.25, mv 0.85, kb 0.3, aimed at the body's middle | 20 f |
| emberimp | (pack) | flies (`ctx.moveFly`, hover 1.6 + 0.15 sin 4t) on a high ring of 5.0 u (the outer half 5.9) that it circles at ≈ 20°/s: a cloud of imps wheeling over the fight | — | — | — |
| emberimp | Fire orb | 2.5 ≤ d ≤ 9, line of sight, on screen, a ranged token; 150–260 f | 30 f (the orb growing between its hands; `cackle`); a lane marker 0.45 wide to the predicted point + 2 u (≤ 10), tracking 0.3 s ahead for 18 f, locked 12 f | a `swarmOrb`: 8.5 u/s, radius 0.25, mv 0.85, kb 0.3; every third cast two orbs at ±9° | 16 f |
| emberimp | Diving burst | 2.5 ≤ d ≤ 6.5, on screen, a token; 360–540 f (the first after 5–10 s) | 30 f flaring up to 2.2 (`screech`); a circle marker r 1.5 at the target 0.2 s ahead, filling to 0.7 | the dive at ≈ 11 u/s to 0.3 u above the ground fills it: a burst there, circle r 1.5, mv 1.2, kb 1.2, the named effect `swarmBurst` (V9) | it hangs low 14 f (open to a riposte), then climbs back over 36 f |

The spit and the orb are the projectile kinds `swarmSpit` / `swarmOrb` (V10: the swarm frames,
`swarmSpark` sparks at a wall or the end of their range). Glow (`uGlow` (1.0, 0.45, 0.12)): the
whelp's eyes and throat smoulder and flare at the spit, the imp burns up over a cast and its dive.
Deaths: a puff of embers (the imp falls first).

**Sheets** (`DIRECTIONS` rows, the `COMMON` columns and their own): the kobold 24 × 24 (≈ 0.9 u),
the whelp 32 × 24 (≈ 1 u), the imp 24 × 24 (≈ 0.8 u).

Tests: `sandbox/swarm.fight.json`, `swarm.look.json`, `swarm.gallery.json`
([`swarm.js`](../../sandbox/swarm.js); `--page=game.html --query=autostart=1 --wait=3000 --fps=0`);
the waves with the party: `fix_party.waves.json`
([PARTY.md §12.7](../specs/PARTY.md#127-state-and-tests)).

## 30. The Bells of Evermere

Revision 17 (2026-10-22). The combat core of the campaign *The Bells of Evermere* — its build
contract is [EVERMERE_CAMPAIGN.md](EVERMERE_CAMPAIGN.md) (§6.4 the core's part, §6.7 the bosses it
serves, §7.5 the interfaces). Code: `CombatSystem.js`, `Enemy.js`, `BossArena.js`, `Hitboxes.js`,
`Projectiles.js`, `hooks.js`, `src/engine/fx/GroundMarkers.js`, the pack registry
`src/game/combat/packs/index.js` and the core's part of the pack,
[`packs/evermere/core.js`](../../src/game/combat/packs/evermere/core.js) (with
`src/engine/pixel/fx/evCoreFx.js`); types in [`types.d.ts`](../../src/game/combat/types.d.ts)
(`HitStatus.mark` / `consume`, `MarkerStyle`, `CombatContext`, `BossAddSpec`, `BossArenaLook`,
`EnemyVictory` (the fields themselves typed on `EnemyDef` in defs.js), `WarmthZone`, `PulseSpec`, `PulseResult`, `MarksLook`,
`CombatPackSystem`, `EnemyStatusState`, `CombatHooks`).

**Nothing changes elsewhere.** Every addition is a def field that is absent (today's look, adds,
victory and death), a status field that is 0, or a loop over no system; what only this campaign
uses — the pulse and its rings, the marks' look, the submerged fade, the two marker styles, the ice
gate's frames, the release's words — lives in the core's part of the pack, a chunk only a level
with the pack's kinds downloads (E1). The fixed-step bot keeps `978c16d7`; the CombatSystem chunk
grew 5.25 kB (521.19 → 526.44 kB), the game chunk not at all (374.14 kB); the core's part of the
pack is 8.4 kB beside the pack's 7.1 kB. GroundMarkers' shader source is byte for byte today's on
every page without the pack.

| # | Section | Addition |
| --- | --- | --- |
| E1 | §4.5, §9.1 | **Lazy packs and their level systems.** `ENEMY_PACKS` (owner → loader; `registerEnemyPack(owner, loader)` adds one) — `CombatSystem.load` loads the packs of the level's kinds (`packsFor`) before the presets, sheets, FX atlas, markers and enemies; Cinderwatch Pass and Vanquish fetch none of it (`sandbox/combat.ev.pack.json` `notHere`, a resource log). A pack's `register(api)` gets an `EnemyPackRegistrar`: the API's registries plus `registerSystem(name, make)` — `make(sys)` → a `CombatPackSystem` (or null: not on this level), made after the enemies, the arenas' emitters and before the hooks; each one's `update(h, ctx)` runs every active sub-step after the enemies (and every ambient sub-step, `ctx.ambient` set), `frame(dt, active, ambient)` every frame before the batches upload, `warmup` / `endWarmup` with the combat's, `reset` on every encounter reset and the reset hook, `dispose` with the combat — and `registerMarkerStyles(ids, glsl)` (E6). `sys.systems` lists them. The Evermere loader loads `./evermere/core.js` beside the pack's `./evermere/index.js` and registers it first: the core's part (`EvCore`, system `core`, `sys.ev`). |
| E2 | §8.1 | **The arena's look by its def.** `def.arena` = `BossArenaLook { wall?: { color?, frames? } \| null, emitter?: preset \| { preset, …overrides } \| null, outline?: MarkerStyle }`; each field absent: Cinderheart's — the `wallFlame` quads at (1.5, 0.75, 0.25), the `embers` emitter (90) switched on at phase 2, the `barrier` outline. A wall of another frame stands still (each quad of the gate one of the frame's variants by its place in the row, its foot on the ground: y = ground + h / 32 − 0.03), a flame wall flickers and breathes as before. Evermere's (`EV_ARENA` in core.js): `evIceWall` (20 × 32 × 4, generation 3: clusters of faceted ice shards with a dark crack and a 1-texel dark rim) at (0.3, 0.68, 1.0), rime motes (the `embers` preset: `#9fe6ff` → `#3f7fc0`, hdr 1.25, rising 0.55 u/s, 70) and the `frost` outline. |
| E3 | §8 | **Adds as a list.** `def.adds` = one kind (six at level 5, uids `<boss>:add#0…5`, as before) or `BossAddSpec[]` — `[{ kind, count = 6, level = 5 }]`: each entry's foes pooled in order (uids counting on through the entries), a kind not in `ENEMY_DEFS` or a boss skipped, 12 in all at most (`MAX_ADDS`); `ctx.spawnAdd(kind, x, z)` takes a hidden one of that kind (its `level` argument is ignored as before). |
| E4 | §6.3, §9.5 | **Resonance marks.** `HitStatus.mark` (+n on the foe a player-side hit or shot hurts and leaves alive; not on a guarded hit) and `HitStatus.consume` (> 0: the hit first takes the foe's marks, n, and lands with its motion value × (1 + consume × n) — the Peal's +50 % a mark is 0.5); `e.marks` (0–3, `MARK_CAP`, a boss too; all fade `MARK_DECAY` 6 s of enemy time after the last one came; cleared on death, reset, `sendHome`, `vanish`); `Enemy.addMarks(n)`; `sys.consumeMarks(e)` / `ctx.consumeMarks(e)` → n, event `marksConsumed (e, n)`; the `status` hook takes `mark`. Nothing on the party. **The look**: `sys.marksLook` = `MarksLook { frame, color, scale, lift, spacing }` (default `partyWardRing`, (1.25, 0.85, 0.3) — gold, cut-out, below bloom —, 0.3, 0.45 u over the body, 0.42 u apart): `EvCore` draws `e.marks` quads in a row over each marked foe (24 at most); a hero's look may restyle it or set it to null and draw its own. Marks count on any level; they are drawn only where the pack is. |
| E5 | §7.4, §9.3 | **Submerged.** `ctx.submerge(e)` / `sys.submerge(e)`: `e.submerged` — out of the lock-on (released at once; `targetable` false), out of every hit loop (the player's and the companions' hitboxes, the splashes, shots, `enemiesNear`), guarded; its sprite fades out over 12 f (enemy time; the pack's part owns `sprite.opacity` meanwhile), then is not drawn — so the companions' targeting, which reads the sprite, passes it by. `ctx.surface(e, x?, z?)`: up at (x, z) when given (the ground there), drawn, hittable at once, faded in over 12 f. A reset, a death or `vanish` clears it (a released body keeps the opacity its brain left). The dragon's flight keeps its own path. Without the pack both are no-ops. |
| E6 | §11.2 | **Marker styles `frost` and `crack`.** Registered by the pack's core part (`registerMarkerStyles({ frost: 5, crack: 6 }, glsl)`; CombatSystem hands them to GroundMarkers before it makes its batch — still one program, its source today's without them). `frost`: an ice telegraph that reads on snow — a dark ink texel (0.03, 0.08, 0.16) outside a cyan line (0.22, 0.7, 1.05) that turns pale ice (0.62, 0.92, 1.05) at progress 1 (never white), a cyan fill (0.14, 0.5, 0.9) with a dark diagonal hatch every 4th world texel, alpha 0.24 → 0.5; a `rect` is the ice barrier (the dark texel outside a pulsing blue one). `crack`: a lane of cracking ice — a jagged dark fissure down the lane (spokes from the centre for a round shape) with short branches and cyan-lit edges, grown with the progress, a dashed dark rim, a pale ice fill 0.12 → 0.3; at progress 1 the fissure glows cyan (0.45, 1.1, 1.35). All below the bloom threshold. |
| E7 | §8.3, §8.4 | **A boss's victory by its def, and releases.** `def.victory` = `EnemyVictory { title?, line?, drop? }`: the banner's title and line as string keys (default `combat.victory.title` / `combat.victory.sub`; `line: null`: no banner) and the drop — `'core'` (the Cinderheart Core, the default), `'maxHp'` \| `'maxMp'` \| `'attack'` (an upgrade pickup of that kind) or null — beside the gold. **Released, not killed**: `def.release: true` makes the foe's 0 HP a release, and a brain may release it any time with `ctx.release(e)` (asked during its update, run after the enemy updates of the sub-step; never in the ambient step — it waits for the next active one). A release is a kill in every account — XP, loot, `kills`, the `kill` event (so a story's `cleared` trigger), a boss's defeat (the arena opens, the adds of the pool die, the bar leaves, the music's victory, `bossDefeated`, the results card, `defeatedGroups()`: a campaign remembers the group; a rest never brings it back) — but no death: no `enemyDie` sound and no core death bursts; `e.released`, `alive` false, untargetable, hit by nothing; its brain's `die` gives the body its pose (the `dead` pose otherwise), its `dead(e, h, ctx)` holds it while it returns true (moving it, posing it — in the ambient step too) and lets it go by returning false: then it fades in 90 f without the ember flash and stops drawing. The story taking the released group away afterwards (`unless: crown-broken`) hides the body and changes nothing else: still defeated, the arena closes nothing, no bar, no fight. The pack's words: `combatEv.victory.title` "Freed" and `combatEv.victory.<rimehart\|gullet\|mawkin\|hushedking>` (en / ja / zh, core.js). |
| E8 | §9.1, §9.2 | **A hazard pulse with safe zones.** `ctx.pulse(spec)` / `sys.pulse(spec)` = `PulseSpec { at?: [x, z] \| { x, z } (the player), radius? (absent: the whole level), power (flat damage: no ATK, no DEF; a ward takes its share), knock? (knockback away from `at`; > 0 knocks down), safe?: WarmthZone[], look?: { style = 'frost', speed = 24 u/s, width = 0.7, max = radius or 30, alpha = 1 } \| null }` → `PulseResult { harmful, player, allies, spared }`: the player and every companion within reach and in no safe disc are hit — only while the combat is `engaged` in an active frame; never in the ambient step or a scene, in god mode or a dodge's i-frames (a dodge through it slips it). Its ring (a ground `ring` marker growing from `at`, fading over its last fifth; 4 at once) is drawn either way: outside a fight a pulse is only a beat. Event `pulse` (the result). **Warmth and bells**: `ctx.warmthZones()` / `sys.warmthZones()` → `WarmthZone { x, z, r }[]` — the lit braziers there now (`world.warmth`) and the combat's own (`sys.addWarmth(zone)` → a remover: the bellwarden's Toll bell, read live); `ctx.bells` = `world.bells` (read-only; ring them with `ring(power)`). Without the pack a pulse does nothing (`harmful` false). |
| E9 | §9.2 | **A story variable from a brain or a system.** `ctx.setFlag(name, value = 1)` / `sys.setFlag`: 1 / true sets a flag, 0 / false clears it, another number is the value (`game.story.state`; presence follows at the story's next frame) → whether it changed; a no-op without a story. Allowed in the ambient step (it only changes presence): the Hush Bell's toll puts braziers out with it. |
| E10 | §20.1, §20.2 | **Hooks.** `marks(uid, n?)`, `submerge(uid, on, x?, z?)`, `pulse(spec)`, `release(uid)` (at once); `statusOf(uid)` adds `marks`, `submerged`, `released`. |
| E11 | §21 | **Tests.** [`sandbox/combat.ev.core.json`](../../sandbox/combat.ev.core.json) (helpers `core` in [`sandbox/combat_ev.js`](../../sandbox/combat_ev.js); `--page=game.html --query= --wait=0 --fps=0 --strict`): the fixture's core variant (the Hush Bell, a warm and a cold brazier, a `cleared` event on Rimehart's group, `unless: crown-broken` on it) with test defs set on the page; the ice gate (six quads, the frost barrier) beside the King's Cinderheart look; the Mawkin's list pool and the King's single kind; marks (two consumed at 0.5: 54 → 107 damage; +1 by a hit, capped at 3, a boss too, three quads drawn, gone after 6 s); submerged (half faded at 6 f, hidden and untouchable at 16 f, the lock dropped; up where asked, hit at once); the pulse (a ring and no harm out of a fight; spared in a safe disc and by the warm brazier; a flat 40 and a knock-down outside; out of reach beyond `radius`); a pulse and a `ctx.release` in a story scene (no harm; the release after the scene); Rimehart released (its words "Freed · The frost lets the stag go", a Max HP upgrade, the `cleared` flag, the body held 200 frames then faded, still defeated when the story takes it away, a rest leaves it); programs at load = after. [`sandbox/combat.ev.core.look.json`](../../sandbox/combat.ev.core.look.json) (`"--query=campaign=bells-of-evermere&autostart=1&new=1&story=rest" --wait=0 --fps=0 --strict`): the marker styles on Rimeholt's snow at night and the King's arena closed with the ice gate in the Bell Court (programs as at load). |
| E12 | — | **Deviations from EVERMERE_CAMPAIGN.md.** (1) `def.arena.outline` is a marker style, not a colour (one program: the styles are the colours). (2) The pulse hits at once; its ring is the look (the Hush Bell's three-beat warning is the king package's). (3) The Evermere-only parts (E1) live in the pack's chunk: without the pack `pulse` and `submerge` do nothing and marks are not drawn (the CombatSystem chunk's 6 kB). (4) The core's part of the pack is loaded by the registry's `evermere` loader beside the pack's `index.js` (no line in it). (5) A release keeps the boss kill's hit-stop, slow motion and shake (the moment of the win); its bursts are the brain's. |
| E13 | §6.12, §8 | *(the review fix round, 2026-10-22)* **A waiting arena engages only near its boss** (EV-17·b): while a boss fight's arena waits for the player (an intro on appearing with the player outside, `_closePending`), the fight holds `engaged` only while its boss is alive within `ENGAGE.range` (16 u) — before, it held it (and so refused the rests) until the player walked in. **A release ends its arena's look** (EV-51): the phase-2 emitter of a released boss's arena stops (a killed boss's — Cinderheart's embers — stays as before). **A released boss's adds are released** (EV-78): the living adds of its pool go with `release` (no `enemyDie`; their brains' own `die`). **A released body comes back for its replayed scene** (EV-52): `markGroupsCleared(ids, { released })` — a boss with `def.release` of a group in `released` (CampaignRuntime passes the groups whose `cleared` event run a save kept, `story.pending`) is restored as a released body (`e.released`, `hp` 0, its brain's `die` / `dead`; no XP, drop or event; `bossDefeated`, off the maps); any other cleared group vanishes as before, so a later visit does not show the body. Checks: `combat.ev.core.json` `engagedPending`, `restoreReleased` and `release` (each fails on the code before); [`sandbox/combat.ev.continue.json`](../../sandbox/combat.ev.continue.json) (`"--query=campaign=bells-of-evermere&autostart=1&new=1&story=waking" --wait=0 --fps=0 --strict`: Rimehart released, a save inside `bw-stag-down`, Continue: the scene replays on his body at opacity 1). The `EnemyDefExtras` view is gone: `EnemyDef` types `adds`, `arena`, `victory` (with `results`) and `release`. **The engagement rule reaches every campaign** (decision D4 of the review): it is core's, not the pack's. On *Vanquish the Evil Dragon* it changes one thing — while Vorthrax's arena waits for the player (his intro fired with the party outside), the fight engages only within 16 u of him, so the sky dragon's volleys there harm the party only within that reach (they land only while a fight is engaged, §29.2), where before they harmed it anywhere because engagement stayed stuck (the rests refused and the battle music on with it). The fixed-step bot's `978c16d7` and the party digests are unchanged; `dragon.lair.json`'s "dive at the throne" check and `vanquish.boss.json`'s music render-block timing fail under GPU load on master before and after the change. |
| E14 | §8.3, §8.4 | *(wave 2 and the fix round)* **A defeat a cutscene carries on**: `def.victory.results: false` — no results card (a `cleared` scene starts on the next frame); the boss bar is hidden at once (a combat-clock timer would show it again after the scene, which holds that clock); a level-up the kill granted, which waits for the results card otherwise (`_levelAfterResults`), is announced on its own 1.5 s of active combat time later (`combat.level.title` and its gains, the level-up flare) — so after the scene. Every boss of the pack sets it, with `line: null` (no banner) and `release: true`. Checks (both `--page=game.html --query= --wait=0 --fps=0 --strict`: each saves its fixture and navigates itself): `sandbox/gullet.levelup.json` (level 6 → 7: the card after the scene), `king.release.json` (the bar gone when the scene ends). |
| E15 | §5, §11.5 | **A player kit's own frames and chunk** (the bellwarden, §30.20): `CombatSystem.load` imports the kit's module (`kits/bellwarden.js`, kept as `sys.kitModule`) and its look (`BellwardenFx.js`, `sys.bell`, a `LookStage` of `sys.looks`) only where `game.playerKit === 'bellwarden'`, and **before the FX atlas is built** registers the look's frames through the pack API (`registerBellFrames(COMBAT_PACK_API)` → `registerFxModule`, generation `late: 3`; once a page), so only atlases on her levels hold them and nothing is painted into a built atlas (`sprite_art.combat.json` keeps its 86 hashes). Without that kit the traveler's and the swordmaster's paths are byte for byte as before. |
| E16 | §11.2 | **A pack's own marker styles beyond core's** (E6's `registerMarkerStyles`, ids ≥ 5, the names in the `MarkerStyle` union): Old Gullet's `gulletWarm` (id 9, `packs/evermere/gulletIce.js`, registered by `gullet.js`; decision D15): the `enemy` rim — red-orange, white at progress 1 — with a dark ember texel outside it and a bright leading edge, over a deep ember fill (0.24, 0.028, 0.012) at alpha 0.46 → 0.76 that darkens the pale ice under it (core's cyan `frost` fill vanished on Saltcombe's cyan ice, and the stock `enemy` fill tone-maps to the ice's own brightness). Still one GroundMarkers program; its source without the pack is today's. |

The code's comments cite row E*n* as §30.*n* (§30.1 the packs and their systems … §30.9
`setFlag`). The content of the campaign built on the rows above follows: the pack's foes (§30.17),
its bosses (§30.18), the Hush Bell's toll (§30.19) and the player's third kit (§30.20). Their
scripted checks and queries are listed in
[TESTING_AND_VERIFICATION.md](../development/TESTING_AND_VERIFICATION.md) and on the campaign's
design page ([bells-of-evermere.md](../design/campaigns/bells-of-evermere.md)).

### 30.17 The pack and its foes

`ENEMY_PACKS.evermere` loads the core's part (`packs/evermere/core.js`) and the pack
(`packs/evermere/index.js`), which registers, in order, every package's stats (`defsFoes.js`,
`defsGuardians.js`, `defsGullet.js`, `defsKing.js` — an add's def before a boss's pool), then each
kind's brain, sheet painter (`src/engine/pixel/monsters/<kind>.js`), FX frames
(`src/engine/pixel/fx/ev*Fx.js`, generation `late: 3`) and particle presets
(`src/engine/fx/presets/ev*.js`, on the pools the warm-up already makes: no pool, no program), and
the toll's system (`HushToll.js`). One chunk, fetched only by a level whose `enemy` groups use one
of its kinds (`packsFor`): Cinderwatch Pass and Vanquish fetch none of it; the editor loads it at
start for its preview (`EDITOR_PACK_API`, which ignores brains, frames and presets). Every kind is a
set-piece kind (`ENEMY_INFO[k].setpiece`: the ambient step, V1) owned by the campaign
(`owner: 'evermere'`), and the campaign's combat levels set `respawn: false`. **Nothing is
killed**: the bosses are released (E7).

Base stats at enemy level 1 (`scaledDef` scales HP, ATK, XP and gold by the level, §7.2; the packs
stand at levels 2–10):

| Kind | HP | ATK | DEF | Poise | Speed | XP | Token | Its own rules (brain) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `hushguard` Hushguard (2.2 u; a painted knight in 72 × 60 frames) | 165 | 10 | 6 | 60 | 2.6 | 22 | melee 1.5 | **Armour**: damage × 0.35 (`ARMOUR`) until a hit empties its poise (one Peal, one hammer combo, two traveler combos); then the frost core shows for 3 s (`CORE_S`): × 1.6 (`CORE_VULN`), crits more, no attack — then it **seals** (`hushSeal`, poise refilled). A stun or freeze opens the core while it lasts. A two-cut combo (26 f / 18 f), a heavy (a shield bash 24 f; a halberd's ± 110° sweep 30 f), a tracked lunge (28 f). Two in five are halberdiers (`armsOf`, by group and index: a view of the sheet on its `h_` columns). Idle, it turns its head toward Linnet within 12 u (16 u in a scene). `sealHushguard`, `breakCore`. |
| `frostwolf` Frost Wolf (1.1 u) | 240 | 6 | 3 | 20 | 4.2 | 12 | melee 1.5 | The kobold's pack brain through a view of the context with the wolf's sounds and effects (circling, the bite, the pounce with a 0.55 u leap); its own frost breath (30 f, a cone r 3.6 ± 28°, three ticks of mv 0.4, no status) and a howl once a fight (every wolf within 14 u wakes and tightens its ring by 30 % for 6 s). |
| `rimecrow` Rime Crow (0.8 u, a flier at 1.4 u) | 160 | 8 | 0 | 0 | 4.8 | 9 | melee 1 | The bat's flight and diving peck (its screech `crowCaw`) and an ice-shard spit (22 f, a lane marker, a shot at 11 u/s). The Mawkin's adds. |
| `cantor` Hush Cantor (2 u) | 170 | 10 | 2 | 12 | 2.4 | 20 | ranged 1 | Keeps 6–8 u off and leans toward its Hushguard; every 6 s (`CALL_S`) it raises its handbell 30 f and rings: every broken Hushguard within 7 u seals and is warded — damage × 0.6 for 4 s (`WARD`, `WARD_S`: the Hushguard's own `e.vuln`; core has no enemy-side ward). A stagger breaks the call off. The party's *Archers & casters* go for it first. |
| `tentacle` Tentacle (Old Gullet's arm) | 100 | 15 | 6 | ∞ | 0 | 0 | — | **Add-only**: not in `ENEMY_KINDS` (no level places it, no owner entry, no coverage), typed in `PackEnemyKind`. Anchored (infinite mass and poise); its brain `tentacle.js` (`orderArm`, `armFree`, `breakThrough`). |

Checks (helpers `sandbox/foes_ev.js`, `foes_ev_field.js`): `sandbox/foes_ev.art.json`
(`--page=sandbox/index.html --query= --wait=300 --fps=0 --strict`), `foes_ev.fight.json` (the same
with `--wait=0`: it saves its fixture and navigates itself), `foes_ev.night.json` and
`foes_ev.probe.json` (as the fight suite; the probe reports only), and the regions' real packs
`foes_ev.field.{bw,sc,af,rh}.json` (report only; `"--query=campaign=bells-of-evermere&autostart=1&new=1&story=<preset>"
--wait=0 --fps=0` with the presets `waking-chimes`, `tides-gullet`, `harvest` and `rest`).

### 30.18 The bosses

Each is a boss group with an arena and a gate and a brain that drives every state itself (as the
golem's, §8.1; core owns the arena, the bar, the hit-stop, the music and the HP floors), every
attack wound up ≥ 18 f with a marker in the pack's ice styles (`frost`, `crack`; Old Gullet's
`gulletWarm`, E16); `arena` the ice gate (`EV_ARENA`, E2), `release: true` and `victory: { line:
null, results: false }` with its drop (E7, E14): its death is a release that the authors' `cleared`
scene carries on. The moves' frames and numbers are in each brain's header.

| Kind | HP · ATK · poise | Phases | Adds | Drop | Fight |
| --- | --- | --- | --- | --- | --- |
| `rimehart` Rimehart, the Stag of the Waking Wood (`rimehart.js`; 128 × 128 frames) | 3900 · 12 · 520 | [0.55] | — | `maxHp` | Antler Charge (a lane tracked 30 f, locked 12 f; into a tree trunk — a static collider — it is stunned 150 f at vulnerability 1.5: bait and punish), Antler Sweep (± 70°, r 4), Rear & Stomp (r 3 and a frost ring); phase 2, its antlers crystalled: Frost Leap (three landing circles marching at the player), Blizzard Bellow (a cone r 7 leaving three ice patches for 6 s), the charge twice. Released: it kneels in a frost shell until the thaw front reaches it (`thawField.reached`), then rises and walks north out of the glade, fading. |
| `mawkin` the Harvest Mawkin (`mawkin.js`; 128 × 128 frames) | 7300 · 19 · 640 | [0.60, 0.25] | `rimecrow` × 6 at level 8 | `attack` | Reap (± 100°, r 5), Crow Volley (three diving lanes), Furrow Swap (it sinks — `ctx.submerge` — and rises at the gold one of three marks, the false two erupting as frost stalks); phase 2: the North Wind (gust lanes west to east, knockback 4, crows riding them); phase 3: the Reaping (frost-stalk rows along the furrows 2.3 u apart, north to south, a seeded gap in each) and the full 360° reap (60 f). Released: it collapses into straw under the coat; the heap stays until the thaw reaches it. |
| `gullet` Old Gullet, the Thing under the Bay (`gullet.js`, `tentacle.js`, `gulletIce.js`) | 2200 · 24 · 320 | [0.65, 0.30] | `tentacle` × 6 at level 5 | `maxHp` | **Under the ice** between moves (`ctx.submerge`: untargetable, guarded, its dark shape moving below): Crack Slam (an arm flung down a 2 × 8.5 u lane, knockdown; it lies 90 f to be cut), Ice Burst (three — in phase 3 four — circles r 1.5, each leaving a hole for 8 s), Tentacle Sweep (± 120°, r 4.6; phase 2 on), Shard Barrage (six circles; phase 3), Frost-Ink (a cone r 7 inside the punish window). After three **pains** (slams or arms cut; two in phase 3) or 14 s under (`LONELY_S`) it rises at a gold-glinting hole for 6 s (5 s in phase 3): the punish window. Phase 2 bursts four lasting holes and raises two arms in them. **Holes**: 4 flat every 0.5 s and a push out of the water for the party (skipped while the player rolls through it), other foes pushed out and chilled — only while the fight runs; drawn by the level system `gulletIce` on the FX quads (no program, no marker; holes the frost held fade when the thaw breaks the bay). Released: it sinks back into the deep; its arms slide under. **The companions** read its hints (`ALLY_HINTS` in its brain state, [PARTY.md §5.4](../specs/PARTY.md#54-the-ai-per-sub-step-decision-re-planned--every-025-s)): they keep out of the holes that hurt, roll out of its warm and crack telegraphs and wait at the glinting hole — a quarter to a third of its damage (EVM-06; 2000 HP, and 11–29 % from them, until then). |
| `hushedking` the Hushed King (`hushedking.js`; 64 × 64 frames) | 12400 · 26 · 520 | [0.65, 0.30] | `hushguard` × 2 and `cantor` × 1 at level 10 (E3) | none | *P1, the Bellkeeper* — Linnet's kit from the other side: Black Peal (a cone r 5.4 ± 35°), Black Toll (a black bell planted toward the player, four rings r 3.5: stand outside them), Leap Slam (a tracked landing circle, knockdown), Hammer Sweep (r 2.9: the punish for his side or back). *P2, the Court*: the adds come; the Hush Bell tolls every 15 s and a brazier dies at each (§30.19); the slam's refreeze wave; Rime Lane (`crack`). *P3, the Crown*: `ctx.setFlag` of `bc-crown-phase` (the authors' scene; he stands still in it); every brazier out; he rings the Hush Bell himself; Black Carillon (four black bells 12 f apart, the motif backwards, a chord ring r 8.5), then he kneels 4 s with the crown exposed (vulnerability 1.5, every hit a critical). Wind-ups × 0.75 in P3. Released: the crown shatters on the kill frame and he kneels uncrowned (`dead` holds the body, never faded) until the story's `unless: crown-broken` takes him away and the villager `osmund` stands there. |

Checks: the fixtures' suites `sandbox/guardians.{rimehart,mawkin,probe}.json`,
`gullet.{fight,levelup,probe,probe.careless,look}.json`, `king.{fight,toll,release,review,probe,probe.careless,look}.json`
(`--page=game.html --query= --wait=0 --fps=0 --strict`: each saves its fixture — `guardians`,
`zz-gullet-bay`, `king-court`, `king-rime` — and navigates itself; the probes report only),
`guardians.sheet.json` (`--page=sandbox/guardians.html --query=kind=rimehart --wait=800 --fps=0
--strict`), and on the campaign `guardians.look.json` and `gullet.arena.json`
(`"--query=campaign=bells-of-evermere&autostart=1&new=1&story=waking"`, resp. `…&story=tides-gullet`,
`--wait=0 --fps=0 --strict`).

### 30.19 The Hush Bell's toll

`registerSystem('hushToll', createHushToll)` (`packs/evermere/HushToll.js`, E1): a level system made
where a `belfry` of kind `hush` stands (Rimeholt and the Bell Court). A toll is three beats 54 f
apart (`hushToll` played once at the first; the black bell swings, every warm zone flashes its gold
ring), then a dark ring rolls out of the bell's mouth at 22 u/s (flat FX quads along the arc the
camera sees); when it reaches the player one level-wide `ctx.pulse` lands (E8, its own ring off): a
flat 30, a knock of 1.2 away from the bell and a knockdown on the player and every companion **outside warmth** — the lit braziers
(`monument` `brazier`, fire `warm`, r 3.5: `world.warmth`) and Linnet's Toll bell (`sys.addWarmth`,
§30.20) —, harmful only while a fight is engaged in an active frame (outside a fight a toll is only a
beat that shows the safe zones; never in a story scene). The period counts from a toll's end to the
next first beat (`TOLL_TUNING`; the first toll waits 6 s after a start or a reset). Its mode follows
the King where he stands: `base` outside his fight (every 20 s, harmless there), `held` in his intro
and phase 1, `court` in phase 2 (every 15 s; 0.5 s after each landing the lit brazier nearest the
player dies — the toll sets the flag of its `unless` through `ctx.setFlag`, E9), `crown` in phase 3
(he rings it himself, 8 s after each toll; every brazier out, relit ones again at each first beat —
the only warmth is Linnet's Toll bell), `silent` once he is released and on any level once the
story holds `crown-broken`. A lost fight (a wipe, a rest) relights the braziers, and so does the
combat's first active frame while he stands. No randomness, no program, no light.
`sys.systems` holds it (E1; `stats()` has no `systems`): its `info()` (mode, stage, wait, period,
tolls, lands, lit, doused …) is what the king suites read through `__game.combat.system.systems`.
Checks: `sandbox/king.toll.json` (`--page=game.html --query= --wait=0 --fps=0 --strict`: it saves
the `king-court` and `king-rime` fixtures and navigates itself).

### 30.20 The bellwarden kit

A campaign's `player.kit: 'bellwarden'` (campaign.json `player`, `PLAYER_KITS`;
[CAMPAIGN_FORMAT.md §2](../specs/CAMPAIGN_FORMAT.md#2-campaignjson);
[EVERMERE_CAMPAIGN.md §5.5, §6.5](EVERMERE_CAMPAIGN.md#55-the-heros-kit-kit-bellwarden)) — Linnet
Halloway and her grandfather's bell-founder's hammer: a heavy, poise-breaking fighter who **marks,
plants and detonates**. `PLAYER_KIT_RULES.bellwarden` ([`rules.js`](../../src/game/combat/rules.js))
gives her slots (`BELL_SKILLS`, on `skill1`–`skill3`: U / I / O and 1 / 2 / 3, §5.1) and an MP
regeneration of 1.0/s; the rest of her kit — the hammer combo, the skills' tables, the marks' rules
(`BELL_RULES`) — is the lazy module [`kits/bellwarden.js`](../../src/game/combat/kits/bellwarden.js)
(`sys.kitModule`; `PlayerCombat` makes its `BellKit`, `pc.bell`, and calls it at the kit's seams:
`begin`, `frame`, `can`, `actionEnd`, `swing`, `step`, `clear`; its combo through `comboSteps` /
`comboMeta`), fetched with her look only where she fights (E15). Stats, the roll, the draught, the
actions and the keys are the traveler's (§6); the traveler's and the swordmaster's paths are
unchanged (the bot keeps `978c16d7`). On combat levels she carries the `hammer` (`playerSpec`).
Nothing of the kit runs in the ambient step, and it draws no randomness.

| Move | Unlock · MP · cooldown | Frames (60 Hz) | Hit |
| --- | --- | --- | --- |
| Hammer combo H1 / H2 / H3 | — | 28 / 30 / 48 f, the blows at f6 / f6 / f13 (the traveler's f5 / f5 / f10: wind-ups ≈ 25 % longer); H3 an overhead slam | sectors r 1.8 ± 65° (H3: a lane 2.4 × 1.3 and a sector r 2.2 ± 40°, and a ring r 1.6 round the point 1.4 u ahead where the head lands); mv 1.1 / 1.25 / 2.05, poise 20 / 24 / 60 (double the traveler's), hit-stop 5 / 5 / 8; every blow adds a **resonance mark** (E4) |
| **Peal** (skill1) | Lv 3 · 8 · 3 s | 32 f, the sound at f9 | a forward cone r 5 ± 35°: mv 1.4, kb 1.6, poise 60 (it cracks a Hushguard's armour), `consume: 0.5` (+ 50 % for each mark consumed) |
| **Toll** (skill2) | Lv 5 · 16 · 9 s | 34 f, the bell lands at f12 | a spectral bell planted at a soft target within 6 u (else 3 u ahead) for 6 s: it tolls at once and every 1.5 s — a ring r 3.5 (mv 0.8, poise 15) that pulls the foes 0.6 u in and adds a mark; a hammer blow (or Peal) that reaches it (0.9 u) tolls it at once (once a swing, at most every 0.9 s). While it stands its ring is **warmth** (`sys.addWarmth`: the Hush Bell's safe zone, §30.19) |
| **Carillon** (skill3) | Lv 8 · 30 · 18 s | 72 f; super armour; four bells drop 2.4 u round her (before, right, behind, left) at f6 / 18 / 30 / 42 — the motif's four notes, 0.2 s apart — and the chord at f54 | each bell a ring r 2.0 (mv 0.9, a mark); the chord detonates every mark within 8 u: mv 1.6 × (1 + 0.375 for each mark consumed), a stun of 2.5 s on every foe that is no boss, a poise blow of 300 on a boss carrying 3 marks |

**Her look** ([`BellwardenFx.js`](../../src/game/combat/BellwardenFx.js), a `LookStage` of
`combat.looks`, `sys.bell`; [`SpectralBells.js`](../../src/engine/fx/SpectralBells.js), the 3D bells,
warmed at load): gold cut-out rings with dark amber cores and dark outlines — never additive white
on snow —; eight frames (`bellArc`, `bellRingS`, `bellPeal`, `hammerArc`, `hammerCrack`, `bellMark`,
`bellNote`, `bellWave`; `late: 3`, ≈ 36 k texels) registered before the atlas is built (E15); she
draws her marks herself (`sys.marksLook` null: `bellMark`, one to three rings); one field light and
at most one minor (the combat VFX lights, `World.acquireSpellLight`) under the hit-frame rule of
[COMBAT_VFX.md §4.8](../design/COMBAT_VFX.md); it settles in 0.25 s in a scene. The HUD's slots read
`pc.skills`: names `combat.skill.peal` / `toll` / `carillon` (en / ja / zh), icons `peal`, `toll`,
`carillon`. Checks (helpers `sandbox/bellwarden.js`): `sandbox/bellwarden.json` (the kit, the
combo, the skills, the settle, determinism; programs at load = after every skill), `.look`,
`.frost` (the frozen fixture, slot `bell-frost`), `.dps` (report only), `.art`, `.ui` (also
`--lang=ja` / `zh` and the three sizes) — all `--page=game.html --query= --wait=0 --fps=0 --strict`
(each saves its fixture and navigates itself) —; `.cast` (`--query=autostart=1 --fps=0 --strict`,
Emberfall: the cast's sprite parts only in `CharacterKit.js`, never fetched there) and `.none`
(`"--query=level=cinderwatch-pass&autostart=1" --wait=3000 --fps=0 --strict`, also
`--query=autostart=1` for Emberfall: no bell frame in the atlas, no kit chunk).
