# Contracts — what is binding, what is descriptive, and how to change it

> **Purpose.** Luminati was built contract-first: before a module was written, a written
> contract fixed the exported names, signatures, units and conventions. This page explains which
> documents are *binding* contracts, how they relate to the code and to the rest of `docs/`, and
> the rules for changing a contract without breaking the modules and level files that depend on it.
>
> **Audience:** anyone (human or AI agent) about to change a public engine API, the level format,
> the editor's internal interfaces, or one of the contract documents themselves.
>
> **Source of truth:** [`ARCHITECTURE.md`](../../ARCHITECTURE.md),
> [`LEVEL_EDITOR.md`](LEVEL_EDITOR.md), [`COMBAT.md`](COMBAT.md), and the code they
> describe: [`src/engine/`](../../src/engine/), [`src/engine/level/`](../../src/engine/level/),
> [`src/editor/`](../../src/editor/), [`tools/vite-level-api.js`](../../tools/vite-level-api.js).
>
> **Related:** [CONVENTIONS.md](../development/CONVENTIONS.md) (the code rules the contracts imply) ·
> [DEVELOPMENT_WORKFLOW.md](../development/DEVELOPMENT_WORKFLOW.md) (how a change is made and
> verified) · [architecture/modules/](../architecture/modules/README.md) (current module
> reference) · [specs/LEVEL_FORMAT.md](../specs/LEVEL_FORMAT.md) (readable level-format spec)

---

## 1. The three documents

| Document | Status | Scope | Written by | Read it when… |
| --- | --- | --- | --- | --- |
| [`ARCHITECTURE.md`](../../ARCHITECTURE.md) (repository root) | **Binding** | The visual target (§1), engine conventions (§2: units, axes, colour management, materials, pixel textures, shared uniforms, seeded randomness, disposal, no side effects on import), the shared foundation files, directory ownership (§3), the public contract of every engine module (§4.1 core … §4.8 UI), the demo integration brief (§5) and the sandbox rule (§6). | Written before the engine build (commit `f778242`); one additive edit since (`ef71917`, the `map` action and gamepad bindings — the gamepad was removed on 2026-10-14, §3.2) until the type-check pass added, on 2026-09-30, the note that the JSDoc is type-checked (§2) and the missing `PropResult` members (§4 Props.js); on 2026-10-07 the known-issues pass added marked corrections and notes that follow the code (§2 `EffectComposer`, §3 the newer files, §4.1 the shadow-map type, the `Input` options and the game's camera defaults, §4.3 the texture sizes and sheet columns, §4.8 the stats overlay, §5 `window.__game`; KNOWN_ISSUES DOC-01, -02, -03, -06, -12). | You change anything under `src/engine/` that another module, the demo or the editor calls. |
| [`docs/contracts/LEVEL_EDITOR.md`](LEVEL_EDITOR.md) | **Binding** | The `luminati-level` v1 JSON format (§1), the object catalog (§2), the level builder (§3), saving and loading incl. the dev-server API (§4), how the game loads levels and every optional field (§5), the editor architecture incl. the `Viewport3D` and `Map2DView` contracts (§6), the tool interface (§7), UX and visual spec (§8) and the performance design with measurements (§9). | Written before the editor build (`8ec4849`); extended additively in four later changes (`30290d0`, `1643b2c`, `ef71917`, `db41c62`; `dadfcd6` left it unchanged), and on 2026-09-30 with what its typed copies showed (`combat?` in §2; `PointerEv`, `ToolPreview`, `cursorFor`, `RotatableTool` in §7); on 2026-10-07 with marked clarifications (§2 the npc `spec` field and the emitter `params.rate`, §3 the `LIGHT_PRIORITY` order, §8 the Level settings *Camera* tab and the `?local=` / `?open=<campaign>/<level>` starts; KNOWN_ISSUES DOC-05, DOC-13, GAME-17); on 2026-10-10 with the text keys (§1 the `textKeys` fields and `#line:` tags, §2, §6 *Text keys*, §8 the inspector's key lines, Find by text key, Assign text keys, the play-test's `&i18n=<origin>`, `seedTextKeys`). | You touch `src/engine/level/`, `src/editor/`, the game's level loading (`src/main.js`, `src/game/World.js`, `src/game/Game.js`), a level generator, or a level file's schema. |
| [`docs/contracts/COMBAT.md`](COMBAT.md) | **Binding** | The ARPG combat (2026-09-28): per-level enabling (§3), architecture and frame order (§4), controls and combat-only rebinding (§5), player rules (§6), enemies (§7), the Cinderheart boss (§8), the runtime interfaces between the combat core and the enemies (§9), sprites (§10), VFX (§11), audio (§12), UI (§13), the three combat catalog types (§14), the demo level Cinderwatch Pass (§15), budgets, warm-up, automation and tests (§18–§21), and the **deviations recorded at integration and after the review** (§27; revisions 4 and 5 amend the changed values in place). | Written before the combat's seven work packages started; amended additively at integration with every deviation that was kept, then with the three review fix passes and the final verification (§27.9–§27.12), and with the known-issues pass (revision 5, §27.13–§27.20: paths and zones, the chunk split, the fixed-step bot, the shop, the audio QA …) and the type-check pass (revision 6, §27.21: where the §9 interfaces differ from the code). | You touch `src/game/combat/`, a combat engine piece (`FxQuads`, `GroundMarkers`, the combat UI components, `MonsterSprites`, `FxSprites`, the `Sprite3D` `combatFx` variant), `tools/make-cinderwatch-pass.mjs`, or anything a peaceful level must not notice (§2). |

All three are *binding*: their names, signatures and meanings must keep working. How a module
behaves beyond its contract (extras, interpretations, caveats) is described, against the code, by
its page in [`docs/architecture/modules/`](../architecture/modules/README.md). Both contract files
in this folder open with a short reading-aid box (status, audience, links to the readable
references); it is not part of the contract text.

A **build contract** sits beside them: [`DRAGON_CAMPAIGN.md`](DRAGON_CAMPAIGN.md) (2026-10-15),
written before the packages of *Vanquish the Evil Dragon* were built and updated to *as built*
after their review. The names it introduced — object types and fields, enemy kinds, party classes,
story commands, campaign and environment fields, tracks and sounds — are contract members of the
documents that own them now (COMBAT.md §29, the specs) and change only additively; the rest
(the plan, the package map, the deviations) is a record. Its §11 says which document describes
each part today. A second one, [`EVERMERE_CAMPAIGN.md`](EVERMERE_CAMPAIGN.md) (2026-10-22), did the
same for *The Bells of Evermere*: its names (the frozen year's level fields, the four object types
and the owners of `Owners.js`, the enemy kinds, the bellwarden kit, the story commands `thaw` and
`toll`, the tracks and sounds) now belong to COMBAT.md §30 and the specs; its §13 records the
departures as built and its §14 where each part is documented. A third, [`SKY_CITY.md`](SKY_CITY.md)
(2026-10-28), was written for the proof of concept of the sky city, the level *Aurelis* (its design
page: [design/levels/aurelis.md](../design/levels/aurelis.md)), built in one pass without a review
round and updated to *as built* after the integration. The names it introduced — the 14 object
types of `OWNED.skycity` (the `vista` camera marker among them), `environment.sky`, the bridge,
fence, waterfall and market-stall extensions, the sky texture set, the sky kit's door and parts
table, the camera rig's `distanceScale` / `yawOffset` — are contract members and change only
additively; the rest (the plan, the package map, the deviations) is a record. Its §7 holds the
measured numbers and its §11 every departure as built.

> **Note on paths.** `LEVEL_EDITOR.md` once lived directly in `docs/`. Commit `8ae4ad8` moved it
> to `docs/contracts/` (content unchanged) and updated every code comment that cites it to
> `docs/contracts/LEVEL_EDITOR.md`. Older commit messages (for example `8ec4849`) still use the old
> path.

---

## 2. Precedence: which document wins?

There are two different questions, and they have different answers.

**"What does the code do today?"** — the **code** wins, then the reference docs in
[`docs/architecture/`](../architecture/OVERVIEW.md) and [`docs/specs/`](../specs/LEVEL_FORMAT.md)
(written against the code), then the contracts. `CLAUDE.md` states the same rule for the engine:
the module pages in `docs/architecture/modules/` say what each engine module *actually*
implements, and the code is the truth where either differs from `ARCHITECTURE.md`.

**"What am I allowed to change?"** — the **contracts** win. A member, field or behaviour named in
`ARCHITECTURE.md` or `LEVEL_EDITOR.md` must not be renamed or given a different meaning, even if
nothing in the repository calls it today: level files written by users, the editor, generators
and test scripts depend on it.

```mermaid
flowchart LR
  C["Binding contracts<br/>ARCHITECTURE.md<br/>contracts/LEVEL_EDITOR.md"] -->|constrain| CODE["Code<br/>src/, tools/"]
  CODE -->|described by| REF["Reference docs<br/>docs/architecture/ · docs/specs/"]
  REF --> USER["User docs<br/>docs/user/"]
  REF --> AI["AI onboarding<br/>docs/ai/"]
```

When you find a disagreement:

1. The code differs from a **binding contract** in a way that renames or changes the meaning of a
   member → treat it as a bug unless [§4](#4-known-differences-between-the-contracts-and-the-code)
   below lists it as a deliberate deviation.
2. The code has **more** than the contract (extra options, extra members) → normal; additions are
   allowed and are documented in the reference docs.
3. A **reference doc** differs from the code → fix the doc.

**Typed copies.** Since 2026-09-30 the contracts' interfaces are also declared as types the code is
checked against (`npm run typecheck`): the level document in
[`src/engine/level/types.d.ts`](../../src/engine/level/types.d.ts) (LEVEL_EDITOR.md §1–§2), the
`PropResult` typedef in [`Props.js`](../../src/engine/world/Props.js) (ARCHITECTURE.md §4), the
combat interfaces in [`src/game/combat/types.d.ts`](../../src/game/combat/types.d.ts) (COMBAT.md §9,
§20), the tool interface in [`src/editor/tools/index.js`](../../src/editor/tools/index.js)
(LEVEL_EDITOR.md §7) and the automation hooks (`GameHooks`, `EditorHooks`, `LuminatiHooks`,
[`src/globals.d.ts`](../../src/globals.d.ts)) — the full list is in
[CONVENTIONS.md §3.1](../development/CONVENTIONS.md#31-the-type-check). They were written from the
code and say where the contract text differs, so for "what does the code do" they rank with the
code. The additive rule applies to them as well: a member renamed in a type fails the check
everywhere it is used, which is how the check guards the contracts.

---

## 3. How to change a contract (the additive rule)

Every change in this project follows one rule, repeated in `ARCHITECTURE.md` and `CLAUDE.md`:
**changes to contracts must be additive — never rename or change the meaning
of a contract member; update the docs when adding behaviour.**

### 3.1 Allowed without discussion

| Kind of change | Rule | Examples from the history |
| --- | --- | --- |
| New optional option, member, method or export | Give it a default that reproduces the old behaviour exactly. | `TileMap.rebuildRect` (`dadfcd6`), `Engine.resizeThrottleMs` (`1643b2c`), `LightingSystem.retargetPointLight` / `setShadowDepthRange` (`ef71917`), `BlobBatch` export (`db41c62`). |
| New input action or binding | Add it; keep existing bindings unless the change is documented. | `map` action on `KeyN` / `Tab` / gamepad Back (`ef71917`; it *moved* photo mode from gamepad Back to the right-stick click, recorded in `ARCHITECTURE.md` §4.1); `choose` on `Enter` / `KeyF` for a dialog's answers (`1dd2d1e`, 2026-10-14). The gamepad itself was removed on 2026-10-14 (§3.2). |
| New optional level field | `normalizeLevel` / `normalizeObject` must give it a default that means "as before"; the editor must not write the default into files that lacked the field; unknown fields are preserved on save. | `environment.minimap`, `environment.forest.areas`, `environment.fogScale`, `water.glint`, npc `talkOffset` / `area` / `behaviour`, critters `spotOffsets`, the text keys (`textKeys` on the level and its objects, absent when there is nothing to key). |
| New event payload field | Add fields; never remove or retype existing ones. | `EditorState` `'change'` events gained `ids` (`30290d0`); `null` still means "unknown, diff everything". |
| A behaviour that only applies past a threshold | Gate it so existing content is bit-identical. | Big-level batching only for levels wider or deeper than 64 tiles (`World.isBigLevel`, budgets in the exported `BIG_LEVEL_BATCHING` of `src/game/World.js`); Emberfall, Willowmere and Brightwater Crossing were verified to build identical meshes, lights, draw calls and triangles. (The same change's god-ray culling was *not* gated and took one shaft off Emberfall, 203 → 202 draw calls — an accepted, documented change.) |

### 3.2 Needs a documented decision

- **Changing a default value** that affects existing content (for example `LightPool`
  `priorityWeight` 4 → 1.5 in `db41c62`, which only affects pooled levels) — record the reason and
  the measurement in the module reference.
- **Removing** anything, or changing a unit, axis or colour space — do not do this inside a
  feature change. The one precedent is the gamepad's removal
  (2026-10-14), decided so that the game is played with the keyboard and the mouse and no input
  change has to be designed and tested for a pad layout as well: every pad member of the
  contracts (`DEFAULT_PAD_BINDINGS`, `GAMEPAD_BUTTON_CODES`, `Input.update` / `getLookVector`,
  the pad argument of `addBindings`, `CameraRig.stickZoom`, the combat pad layout) went with no
  stand-in, recorded in `ARCHITECTURE.md` §4.1 and COMBAT.md §27.25; no pad binding was ever saved,
  so no stored data changed. If it is ever unavoidable for the level
  format, bump `LEVEL_VERSION` in [`LevelFormat.js`](../../src/engine/level/LevelFormat.js), migrate old
  files inside `normalizeLevel`, and regenerate / re-save the shipped levels (see
  [DEVELOPMENT_WORKFLOW.md](../development/DEVELOPMENT_WORKFLOW.md) for the byte-stability checks).
  This procedure is a recommendation, not something the project has done.
- **Renaming** contract members and identifiers was done once, for the engine's rename to Luminati
  (2026-10-10; the former name was already used by another open-source engine): every name — format ids, browser keys, the page hook, DOM ids,
  program keys — was replaced outright with no alias, and files and browser data written under the
  former name are not read. Whether a further rename keeps anything readable is decided with that
  rename.

### 3.3 Checklist for a contract change

1. Make the change additive (defaults reproduce the old behaviour).
2. Update the binding document in the same change (`ARCHITECTURE.md` §4.x or `LEVEL_EDITOR.md` §n)
   and its typed copy (§2), and run `npm run typecheck`.
3. Update the reference doc under [`docs/architecture/modules/`](../architecture/modules/README.md) or
   [`docs/specs/`](../specs/LEVEL_FORMAT.md).
4. If players or level authors can see it, update [`docs/user/`](../user/GETTING_STARTED.md) and
   `README.md`.
5. Run the regression checks for the area you touched
   ([TESTING_AND_VERIFICATION.md §12](../development/TESTING_AND_VERIFICATION.md#12-pre-commit-verification-checklist)):
   Emberfall fingerprint, level round-trip byte-stability, generator determinism, shader-program
   count.

---

## 4. Known differences between the contracts and the code

Verified against the code on 2026-09-27 at commit `8ae4ad8`. None of these is a bug; they are
documented deviations or stale contract text. The differences the type-check pass found on
2026-09-30 were written into the contracts additively (KNOWN_ISSUES DOC-15, COMBAT.md §27.21).

| Contract text | Code | Where it is recorded |
| --- | --- | --- |
| `ARCHITECTURE.md` §4.1: the renderer uses `PCFSoftShadowMap`. | three r186 removed `PCFSoftShadowMap` for WebGL (it logs a warning and falls back). `Engine` defaults to `THREE.PCFShadowMap` (which is soft and radius-aware in r186) and maps an explicit `PCFSoftShadowMap` to it; `LightingSystem` does the same. | [architecture/modules/core.md](../architecture/modules/core.md), [lighting.md](../architecture/modules/lighting.md); `Engine.js` constructor comment; since 2026-10-07 a correction note under the `Engine` contract in `ARCHITECTURE.md` §4.1. |
| `ARCHITECTURE.md` §3 directory layout. | Incomplete: it predates `src/engine/level/`, `LightPool.js`, `SpatialSplit.js`, `ShadowCasters.js`, `WaterShore.js`, `shoreWorker.js`, `BlobBatch.js`, `Minimap.js` and `src/editor/` (it does allow the optional `world/props/*.js` split that exists). | [architecture/OVERVIEW.md](../architecture/OVERVIEW.md) has the current layout; since 2026-10-07 `ARCHITECTURE.md` §3 lists the newer files below its original sketch. |
| `ARCHITECTURE.md` §2: addons such as `three/addons/postprocessing/EffectComposer.js`. | Only an example: `PostFX` drives its passes by hand (`UnrealBloomPass`, `OutputPass`, `FullScreenQuad`) and uses no `EffectComposer`; only the lighting sandbox (`sandbox/lighting.js`) builds a stand-in bloom chain with one. | [architecture/RENDER_PIPELINE.md](../architecture/RENDER_PIPELINE.md); since 2026-10-07 a note in `ARCHITECTURE.md` §2. |
| `ARCHITECTURE.md` §5: `window.__game` exposes `{ engine, setTime(h), teleport(x, z), player, postfx, lighting, ui }`. | A superset: also `rig, audio, tileMap, textures, particles, godRays, npcs, world, weather, game, level, levelSource, talkTo, setWeather, cycleTime, cycleWeather, setMusic, photo, map, state`. | [specs/AUTOMATION_API.md](../specs/AUTOMATION_API.md); since 2026-10-07 a note in `ARCHITECTURE.md` §5. |
| `ARCHITECTURE.md` §4.2: `PostFX` options `{ samples, dofScale }`. | Adds the option `maxTaps` (48 / 64 / 96, default 96; the game passes 64) and the members `enableTimings()`, `timings`, `timingsMin`, `sceneInfo`, `sceneTarget`, `warmup()`. | [architecture/modules/render.md](../architecture/modules/render.md). |
| `ARCHITECTURE.md` §1 budget "≤ 12 active point lights". | Still true for the GPU, but a level may have any number of light *descriptors*; `LightPool` shares the 12 lights. | [architecture/modules/lighting.md §4](../architecture/modules/lighting.md#4-lightpool-sharing-12-lights). |

---

## 5. Map of the contract sections to the current reference

| Contract section | What it fixes | Current reference |
| --- | --- | --- |
| `ARCHITECTURE.md` §1 | The 2.5D pixel-art look and the performance target (60 fps at 1600×900 on [the reference hardware](../architecture/PERFORMANCE.md#reference-hardware); ≤ 300 draw calls, ≤ 12 point lights, one 2048² shadow map, DOF at half resolution). | [design/VISUAL_DESIGN.md](../design/VISUAL_DESIGN.md), [architecture/PERFORMANCE.md](../architecture/PERFORMANCE.md) |
| `ARCHITECTURE.md` §2 | Conventions. | [CONVENTIONS.md](../development/CONVENTIONS.md) |
| `ARCHITECTURE.md` §4.1–§4.8 | Module APIs. | [architecture/modules/](../architecture/modules/README.md) (`core`, `audio`, `render`, `pixel`, `sprite`, `fx`, `lighting`, `world`, `ui`) |
| `ARCHITECTURE.md` §5 | Game integration. | [architecture/GAME.md](../architecture/GAME.md) |
| `ARCHITECTURE.md` §6 | Sandbox-first module testing. | [TESTING_AND_VERIFICATION.md](../development/TESTING_AND_VERIFICATION.md) |
| `LEVEL_EDITOR.md` §1–§2 | Level format and object catalog. | [specs/LEVEL_FORMAT.md](../specs/LEVEL_FORMAT.md), [specs/OBJECT_CATALOG.md](../specs/OBJECT_CATALOG.md) |
| `LEVEL_EDITOR.md` §3, §5 | Building levels; game integration. | [architecture/modules/level.md](../architecture/modules/level.md), [architecture/GAME.md](../architecture/GAME.md) |
| `LEVEL_EDITOR.md` §4 | Storage and the dev-server API. | [specs/LEVEL_STORAGE_API.md](../specs/LEVEL_STORAGE_API.md) |
| `LEVEL_EDITOR.md` §6–§9 | Editor architecture, tools, UX, performance design. | [architecture/EDITOR.md](../architecture/EDITOR.md), [user/LEVEL_EDITOR_GUIDE.md](../user/LEVEL_EDITOR_GUIDE.md) |
| `COMBAT.md` §4–§9, §20 | Combat wiring, rules and interfaces, the automation hooks. | [architecture/GAME.md §15](../architecture/GAME.md#15-combat-combat-levels-only), [specs/AUTOMATION_API.md](../specs/AUTOMATION_API.md) |
| `COMBAT.md` §10–§13 | Combat sprites, VFX, audio, UI. | [pixel.md](../architecture/modules/pixel.md), [sprite.md](../architecture/modules/sprite.md), [fx.md](../architecture/modules/fx.md), [audio.md](../architecture/modules/audio.md), [ui.md](../architecture/modules/ui.md) |
| `COMBAT.md` §14–§17 | Combat catalog types, Cinderwatch Pass, the editor. | [specs/OBJECT_CATALOG.md](../specs/OBJECT_CATALOG.md), [design/levels/cinderwatch-pass.md](../design/levels/cinderwatch-pass.md), [architecture/EDITOR.md](../architecture/EDITOR.md) |
