# The cinematic look

`game.html?look=cinematic` plays any level or campaign with a **film look** instead of the HD-2D
diorama look, and a campaign can make it its own default (campaign.json `look: "cinematic"` —
*Vanquish the Evil Dragon* does): anamorphic streaks from lamps, fires and glows, oval bokeh, a
warm, halation-like glow, an orange & teal grade with a film print's lifted blacks, a heavier
vignette and real film grain. This page is the design of that look — what it is made of and why, how a page gets it, how
the post stack produces it, what it costs, and how to tune or extend it. Every number was read from
the code; change it there and here together.

| | |
| --- | --- |
| **Status** | A launch option since 2026-10-15, and the default of a campaign that sets `look: "cinematic"` (*Vanquish the Evil Dragon*, the same day); the diorama look stays the default of every other page. |
| **Audience** | Artists tuning the look; engineers touching PostFX, the grade shader or the game's post tuning; AI agents. |
| **Source of truth** | `CINEMATIC_LOOK` / `applyCinematicLook` / `applyLevelLook` / `postLookFrom` in [`src/game/CinematicLook.js`](../../src/game/CinematicLook.js); the choice in [`src/main.js`](../../src/main.js) (`lookParam ?? campaign.look`) and `CAMPAIGN_LOOKS` in [`CampaignFormat.js`](../../src/game/campaign/CampaignFormat.js); `Game._tunePost` in [`src/game/Game.js`](../../src/game/Game.js) (the diorama under it); `streaksEngaged` in [`src/game/combat/Feel.js`](../../src/game/combat/Feel.js) (the streaks in a fight); `settings.cinematic`, `_cinematic()`, `_renderStreaks()` in [`src/engine/render/PostFX.js`](../../src/engine/render/PostFX.js); the `CINEMATIC` variant of [`shaders/GradeShader.js`](../../src/engine/render/shaders/GradeShader.js); [`shaders/CinematicShaders.js`](../../src/engine/render/shaders/CinematicShaders.js); `uSquash` in [`shaders/DofShaders.js`](../../src/engine/render/shaders/DofShaders.js). |
| **Related docs** | [Visual design](VISUAL_DESIGN.md) (the diorama look) · [Render pipeline](../architecture/RENDER_PIPELINE.md) · [render module](../architecture/modules/render.md) · [GAME.md §3.12](../architecture/GAME.md#312-the-cinematic-look) |

![Waystone Camp on Cinderwatch Pass at golden hour, the diorama look on the left, the cinematic look on the right: a blue anamorphic streak through the campfire, a darker, less saturated, warmer frame with a heavier vignette and film grain](../assets/screenshots/cinematic-look-camp.jpg)

*Waystone Camp at 16:47. Left: the diorama look (no query). Right: `?look=cinematic`.*

![Emberfall's village square at night, diorama left, cinematic right: blue-white streaks across the lamps and lit windows, steel-blue shade instead of saturated violet, visible grain](../assets/screenshots/cinematic-look-night.jpg)

*Emberfall at 21:34. The streaks mark the light sources; the night reads steel blue, not violet.*

---

## 1. Goals and constraints

- **Movie-like at a glance**, in play, without changing how the game plays: the camera, the DOF
  band around the player, the HUD and every gameplay read stay as they are.
- **Chosen when the page is launched**, for any level or campaign; no level file chooses it, a
  campaign may (its `look`, which the URL still overrides), and a page without the option or a
  campaign look is untouched — same programs, same pixels (§6). A level may only tune the look's
  lens streaks for itself (`environment.cinematic`, §2).
- **Pixel art survives.** Nothing may smear the sprites' texels: no gate weave, no sub-pixel
  shift of the frame, grain kept at the scale of a texel.
- **Opt-in cost.** A page without the look compiles, allocates and draws nothing more; with it,
  the look stays a small slice of the budget (§5).

## 2. How a page gets it

| Way | What it does |
| --- | --- |
| `game.html?look=cinematic` | The page plays with the cinematic look, with any other option: `?level=cinderwatch-pass&look=cinematic`, `?campaign=emberfall-interiors&look=cinematic`, `&autostart=1` … Any other value of `look` (`?look=diorama`) is the diorama look. |
| A campaign's `look` (campaign.json) | `"cinematic"` or `"diorama"` (`CAMPAIGN_LOOKS`; any other value is dropped with a warning). Used when the URL names no look: `game.html?campaign=vanquish-the-evil-dragon` plays cinematic, `…&look=diorama` turns it off for that page. A single level has no such field. |
| A level's `environment.cinematic` | Not a way to get the look — a level's own setting of it: `{ "streaks": 0.27 }` is the lens streaks' strength on that level (0–4, the debug slider's range; absent: the look's 2.2), on a page with the cinematic look only — the diorama never reads it. `applyLevelLook` writes it for every level the page plays, and the look's 2.2 again for a level without it, so a travel or a room attached again brings the right value (§4.4). A level's `states` may set `streaks` too (*The Bells of Evermere*: Rimeholt's morning 0.6 over its night's 0.25): `applyStateLook`, the game's `'env'` listener, writes the effective environment's value at an arrival and when the story changes it. *Vanquish*'s night festival (`sunhallow-festival`) uses 0.27: at 2.2 its lanterns, braziers and the bonfire streaked across every close-up (KNOWN_ISSUES VQ-10). No Level settings field (the editor keeps it on save); a value that is no object, or a `streaks` out of range, is dropped with a `normalizeLevel` warning ([LEVEL_FORMAT.md §9.2](../specs/LEVEL_FORMAT.md#92-optional-fields)). |
| Debug panel (` or F1) › Post FX › *Cinematic* | Live sliders for the stage's fields (streaks, threshold, tint, oval bokeh, orange & teal, print curve, grain colour) and its switch; the look's DOF, bloom and grade values are in the other Post FX folders. Switched on there on a page launched without the option, the stage's programs compile at its first frame (a hitch). |

The look belongs to the page: `src/main.js` decides it once — `?look=` if the URL has one, else
the campaign's `look`, else the diorama — and hands it to the game. A campaign's travels and rooms
keep it (no reload). The title's level chooser, the language switch and a story's return to the
title reload the page with its query, so they keep it too. The editor's play-test and the
launcher's links open the game without `look` — a campaign with its own `look` still gets it; for
any other, add `&look=cinematic` to the address. `state().look` reports it (`"diorama"` or
`"cinematic"`).

**Where it is used.** *Vanquish the Evil Dragon* plays with it by default (its campaign.json; its
arid dust and its dragon's breath are tuned under the streak threshold, §3.1, and its fights ease the
streaks, §3.9). The checks that run it: `sandbox/game.look.json` (Emberfall with and without
`?look=cinematic`, a travel into an *Emberfall — Open Doors* room), `sandbox/combat.programs.json`
with `&look=cinematic` (Cinderwatch Pass), `sandbox/vanquish.opening.json` (asserts the campaign's
own look), `sandbox/fix_core.streaks.json` (the lair's fights with the old and the eased streaks),
`sandbox/dragon.look.json` (Vorthrax's stills in the campaign's look) and
`sandbox/vanquish.streaks.json` (the festival's own streaks, 0.27, the Wyrmspine's 1.1 on a
travel there and back, and Sunhallow, which sets none, at the look's 2.2).

## 3. The ingredients

Each ingredient, the setting that makes it (the game's value, `CINEMATIC_LOOK` in
`CinematicLook.js`) and why it is there. The diorama's value is in brackets where the look changes
an existing setting.

### 3.1 Anamorphic streaks

`cinematic.streaks` 2.2, `streakThreshold` 1.0, `streakTint` [0.25, 0.5, 1.0], `streakTintMix` 0.85.

The horizontal blue flare an anamorphic lens draws through a bright light is the single strongest
"cinema" cue. Only energy above a **second** threshold streaks — measured on the bloom's
bright-pass output, i.e. about 1.0 above the bloom threshold of 0.95 — so only lamps, fires, lit
windows, the waystones' and Cinderheart's glow, spell impacts and the odd strong glint streak. At
0.35 (an early trial) sunlit white robes and sparkles in the grass streaked by day; at 1.0 the
lines are rare and mark the lights. The streak keeps the light's energy but is drawn 85 % toward
the lens coating's blue.

Content made for a page with the look keeps what should not streak below that threshold. Particles
that overlap by the dozen add up: the arid climate's dust motes (`climateDust` in
[`src/game/Climate.js`](../../src/game/Climate.js)) were turned down from `hdr` 2.3 / alpha 0.85 to
`hdr` 1.1 / alpha 0.75 (2026-10-15, `d781f57`) so an arid level's drifting dust draws no streaks, and
Vorthrax's breath jets are `hdr` 0.72 per particle (`dragonBreath` in
[`fx/presets/dragon.js`](../../src/engine/fx/presets/dragon.js)): at 1.5 they turned into a white
glare over half the screen.

A level whose lights crowd the frame can lower the streaks for itself instead
(`environment.cinematic.streaks`, §2): *Vanquish*'s night festival plays at **0.27** — its
lantern garlands, braziers and the great bonfire are all above the threshold, and at 2.2 their
lines crossed the faces in the festival's close-ups (KNOWN_ISSUES VQ-10); at 0.27 the braziers
nearest the camera still draw a short blue line. The Wyrmspine (the climb and the lair) plays at
**1.1** since 2026-10-17: at golden hour the low sun drew two to four full-width lines through the
heroes, the caldera and the boss card at 2.2 (the promo film's CR-08); a fight eases that × 0.35.

### 3.2 Oval bokeh

`cinematic.bokehSquash` 1.6; DOF `maxBlur` 15 [13], `tiltShift` 0.5 [0.42], `tiltWidth` 0.26 [0.3],
`bokehBoost` 2.0 [1.6].

Anamorphic glass squeezes out-of-focus highlights into upright ovals. The DOF's highlight sprites
are evaluated against `length(d × (squash, 1))` and scaled by `squash`, so an oval carries the
energy of the disc it replaces. A slightly stronger, narrower tilt-shift gives them somewhere to
show.

### 3.3 Halation-like glow

Bloom `strength` 0.6 [0.5], `radius` 0.7 [0.58], `threshold` 0.95 [1.05], `warmth` 0.6 [0.25].

Film glows warm-red around bright edges (halation) and a diffusion filter softens highlights. A
wider, warmer bloom with a lower threshold gets both from the existing pass; no new pass.

### 3.4 Orange & teal

`cinematic.tealOrange` 0.3; grade `saturation` 1.02 [1.3], `temperature` 0.06 [0.04],
`shadowsTint` [−0.05, 0.035, 0.11] [[−0.04, 0.05, 0.15]], `highlightsTint` [0.07, 0.025, −0.05]
[[0.06, 0.03, −0.02]].

In the (Cb, Cr) plane each hue is turned 30 % of the way toward the nearer end of the axis through
orange (≈ rgb(1, 0.55, 0.2)) and its complement, a steel teal; chroma along the axis is kept (skin,
fire, sky) and chroma across it thinned (greens and magentas lose up to 28 %); luminance is kept.
The turn fades out toward right angles to the axis (`smoothstep(0, 0.35, |s|)` of the hue's cosine
`s` to it), where the nearer end flips from orange to teal: there a hue is only thinned. (The
reference branch turned every hue fully, so greens with red ≈ blue — shaded grass — jumped 46° between
olive and teal for one step of input: hard contours in smooth DOF-blurred grass.)
Together with the lower saturation this trades the diorama's candy colour for the blockbuster
grade: warm subjects against cool shade. Warm browns move toward orange too — hair and skin read
closer than in the diorama.

### 3.5 Film print curve and lifted blacks

`cinematic.filmCurve` 0.25, `black` [0.025, 0.035, 0.045], `white` [0.97, 0.955, 0.92]; grade
`contrast` 1.12 [1.04], `exposure` 1.0 [1.03].

A 25 % mix toward a smoothstep S around mid-grey (a toe and a shoulder), then the print's black and
white points: blacks lifted and slightly teal, whites a little warm and below 1. Shadows read as a
print's, not as digital black.

### 3.6 Vignette

Grade `vignette` 0.85 [0.55], `vignetteSoftness` 0.6 [0.55], `vignetteRoundness` 0.85 [0.65],
`vignetteColor` [0.02, 0.025, 0.035] [[0.05, 0.025, 0.04]].

A heavier, rounder lens vignette falling to a cool near-black instead of the diorama's warm brown.

### 3.7 Film grain

Grade `grain` 0.06 [0.03], `grainSize` 1.6 [1]; `cinematic.grainChroma` 0.3.

The diorama's grain is pixel noise (two hashes per pixel, blocks of `grainSize` px); at 0.03 it is
nearly invisible. The cinematic grain is **film grain**:

- **Clumps, not pixels:** value noise on a lattice of `grainSize` = 1.6 px, smoothly interpolated —
  soft dye clouds about a texel and a half across. A second luma octave at 2.17 × the frequency,
  weighted 1 : 2, gives the clumps finer structure. The weighted mean is centred and scaled × 3.2,
  because interpolated noise spreads less than pixel noise (its spread then matches the pixel
  grain's, before `grain`).
- **Moving at 24 fps:** a new pattern 24 times a second whatever the display rate (the seed is
  `floor(time × 24)`), like film.
- **Strongest in the mid-tones:** weight 0.5 + 2.4 · L(1 − L) of the luminance L (the diorama's is
  0.35 + 2.6 · L(1 − L): a little more grain in the shadows here).
- **A little colour:** red and blue have clumps of their own, green moves opposite them so that
  the colour adds no luminance (`(cr, −(0.2126 cr + 0.0722 cb) / 0.7152, cb)`) × `grainChroma` — a
  colour stock's three dye layers, in miniature.

One vec3 value noise gives the luma clumps and both colour layers at once (four `vec2 → vec3`
hashes), plus four hashes for the second octave: eight hash evaluations per pixel.

![1:1 crops of Waystone Camp's campfire: the diorama's nearly invisible pixel grain on the left, the cinematic look's soft, slightly coloured film grain and the streak through the fire on the right](../assets/screenshots/cinematic-look-grain.jpg)

*1:1 crops at 1600 × 900. Left: the diorama's grain. Right: the film grain.*

### 3.8 Chromatic aberration

Grade `chromaticAberration` 0.002 [0.0015]: a touch more radial lens fringing toward the edges.

### 3.9 What it leaves alone

The camera, FOV, framing and DOF focus (still on the player), the 24-hour lighting palette, the
weather (which still rewrites the grade's temperature and saturation every frame, from the look's
values: §4.4), sharpening, dither, and the UI. No letterbox bars: tried on the reference branch
(2 : 1 in play, 2.39 : 1 in scenes), they read as cinema but took 6–13 % of the screen's height
from play.

The combat look (`CombatLook`, [COMBAT.md §11.4](../contracts/COMBAT.md#114-feedback-tables-feeljs-combat-core))
takes the look's values as its baseline (the streaks: the level's own, §2, when it has them). In a fight its engaged DOF still eases to the combat
targets (tilt-shift 0.30, width 0.40), so the cinematic tilt-shift gives way to combat's while
enemies are near. Its hurt and low-HP vignette pulses go at least 0.3 / 0.15 above the baseline
(1.15 / 1.0 from the look's 0.85): with the contract's fixed targets (0.85 / 0.7) they had nothing
left to deepen, and only the red tint showed. **The streaks give way in a fight**: while engaged it
eases `cinematic.streaks` to 0.35 × the baseline (2.2 → 0.77; `streaksEngaged` in `Feel.js`) with
the engaged DOF's easing, and back when the fight ends — only while the stage is on, the diorama's
settings untouched. Full-width streaks from every brazier, blaze, lava vent and the boss arena's
fire wall had crossed the party frames, the boss bar and the telegraphs
([COMBAT.md §29](../contracts/COMBAT.md#29-vanquish-the-evil-dragon) V21;
`sandbox/fix_core.streaks.json` shows the lair's fights before and after).

## 4. How it is built

### 4.1 The post stack

```
scene ─► HDR MSAA target
      ─► DOF (½ res)                    bokeh sprites: ovals (uSquash = bokehSquash)
      ─► UnrealBloomPass                its bright pass (½ res) also feeds:
           └► streaks (¼ res): prefilter ─► 4 horizontal blurs ─► composite ─┐
      ─► OutputPass (ACES + sRGB)                                            │
      ─► grade, CINEMATIC variant ─► screen  ◄── adds the streaks ───────────┘
```

PostFX's **cinematic stage** (`settings.cinematic`, off by default) is engine-level and generic;
the game's `CINEMATIC_LOOK` is one use of it.

- **Lazy.** The variant grade material, the three streak materials and the five streak targets
  are made by `_cinematic()` on the stage's first use, so a page without it compiles and
  allocates nothing more. `warmup()` compiles the stage's programs only while
  `settings.cinematic.enabled` is true, and the game applies the look in `init`, before the
  warm-up — so the look's programs compile at load, never in play.
- **Streaks need bloom** (they start from its bright pass); the whole stage needs `grade.enabled`
  (it is a variant of the grade pass: with the grade off, nothing of the stage runs but the oval
  bokeh). GPU timer label: `streaks` (the grade is inside `output`).

### 4.2 The streaks

All at ¼ of the frame (400 × 225 at 1600 × 900), in [`CinematicShaders.js`](../../src/engine/render/shaders/CinematicShaders.js):

1. **Prefilter** — one bilinear tap of the bright pass at the shared corner of its 2 × 2 texels,
   placed from `gl_FragCoord` and the bright target's own texel size, so it is their exact mean at
   any frame size (the bright target is `round(w / 2)` wide, the streak targets `ceil(w / 4)`: not
   exactly half of it at odd sizes, where a tap at the target's own UV drifted across the bright
   texels and a small lamp streaked at 0–2× its energy as the camera moved); then a soft-knee
   threshold (`streakThreshold`, knee half of it) → target 0.
2. **Four horizontal blurs** — 7 taps (weights 0.25 / 0.2 / 0.12 / 0.055), `step` texels apart:
   1, 3, 9, 27 → targets 1–4. Each widens the streak about four-fold; all four outputs are kept.
3. **Composite** — targets 1–4 weighted 0.25 / 0.6 / 1.2 / 2.4 (the long blurs weighted *up*: a
   thin line reaching far beyond its light rather than a fat glow), drawn toward the tint, ×
   `streaks` × `renderer.toneMappingExposure` → target 0 (the prefilter's, free again).
4. **The grade adds it** right after its sampling: `col = (col^2.2 + streak)^(1/2.2)` — light added
   to light in (approximately) linear space. Three's ACES pre-scales by 1 / 0.6 before its curve,
   which this add skips; `streaks` 2.2 makes up for it. A frame whose streaks did not run (bloom
   off, `streaks` 0) adds none (`uStreaks` 0), so no stale streak is ever shown.

There is **no full-resolution streak pass.** A first version on the reference branch added the
composite into the HDR target before tone mapping with a full-resolution additive pass: 0.36 ms at
1600 × 900. Folding the add into the grade the frame already draws costs 0.06 ms.

### 4.3 The cinematic grade variant

`makePostMaterial(GradeShader, null, { CINEMATIC: 1 })` — its own program; without the define the
grade computes exactly what it did before. The order of operations (new steps in **bold**):

1. Sampling: radial chromatic aberration + unsharp sharpen; **the streaks added (§4.2)**.
2. Exposure → white balance → contrast → saturation → split toning (as the diorama).
3. **Orange & teal (§3.4).**
4. **Print curve and black / white points (§3.5).**
5. Vignette (as the diorama, with the look's values).
6. **Film grain (§3.7)** instead of the pixel grain.
7. Ordered dither.

### 4.4 The game side

[`src/game/CinematicLook.js`](../../src/game/CinematicLook.js) holds the look: `postLookFrom(params)`
(`'cinematic'` for `look=cinematic`, `'diorama'` for any other value of `look`, and **null** when
the query has no `look`), `CINEMATIC_LOOK` (the DOF, bloom and grade values it changes and the
stage's fields) and `applyCinematicLook(S)`, which writes them over the settings (arrays copied:
the debug panel edits them in place).

`src/main.js` reads the query once at the top of the page (`lookParam = postLookFrom(params)`),
and once the campaign — if any — is loaded passes `look = lookParam ?? campaign.look ?? 'diorama'`
to `new Game` (`Game` keeps `'cinematic'` or `'diorama'` in `game.look`; campaign.json's `look` is
read by `CampaignFormat`, `CAMPAIGN_LOOKS`). In `init`, right after
`new PostFX`, `_tunePost` writes the diorama values and then, for `'cinematic'`,
`applyCinematicLook` — before `Weather` is made, which captures the grade's temperature (0.06) and
saturation (1.02) into its tuning and rewrites both from there every frame (KNOWN_ISSUES GAME-10),
and before `CombatLook`, which takes the look's DOF and grade values as its baseline. Nothing
applies it again: the look is the page's, and a campaign's `swapLevel` keeps PostFX and its stage.

Only the level's own streaks follow the level: `applyLevelLook(S, env)` sets `cinematic.streaks`
to `env.cinematic.streaks`, or to the look's 2.2 for a level without it. `Game` calls it for
`'cinematic'` only — in `init` right after `applyClimate` (after `_tunePost`), and in `swapLevel`
after `_detachLevel` (where a combat level's `CombatLook.restore()` puts its baseline back) and
`applyClimate`, on every travel and for a room attached again — always before `_buildLevel`, so a
combat level's `CombatLook` takes the level's value as its baseline. The value changes no program
(the stage's passes run for any streaks above 0).

## 5. Cost

GTX 1060, 1600 × 900, Cinderwatch Pass at Waystone Camp by night (the campfire, lamps), GPU timer
minima over 4 s, the stage switched on and off in one page run, three rounds (2026-10-15):

| Stage | Stage off | Stage on | Δ |
| --- | --- | --- | --- |
| DOF (incl. oval bokeh) | 1.32 ms | 1.25–1.32 ms | 0 |
| Bloom | 0.29 ms | 0.29 ms | 0 |
| Streaks | — | 0.059 ms | +0.06 |
| Output (OutputPass + grade) | 0.24–0.25 ms | 0.39–0.40 ms | +0.15 |
| **Total** | | | **≈ 0.21 ms** |

Draw calls are unchanged — the stage adds full-screen passes only. Memory: five half-float targets
at ¼ res (≈ 3.6 MB at 1600 × 900), only on a page with the look.

## 6. What stays the same — and how it was checked

- **The diorama look renders exactly as before.** The grade and bokeh-sprite shaders changed source
  (the default path only gained `#ifdef` blocks; the sprites multiply by `uSquash` = 1). Proof: on
  Emberfall at day, noon, dusk and night, one scene render frozen, the post chain run with the
  working tree's shaders and with HEAD's sources (from git) swapped into the same materials, warmed,
  in interleaved pairs — **0 of 5,760,000 bytes** differ in the frame, and every intermediate
  half-float stage (DOF blur, near bokeh, HDR, LDR) is bit-identical, also at night with 6,034
  near-bokeh texels exercising `uSquash`. Recipe:
  [TESTING_AND_VERIFICATION §11.5](../development/TESTING_AND_VERIFICATION.md#115-old-and-new-post-shaders-on-one-scene-render).
- **A page without the option** (and without a campaign look): no cinematic object is made;
  Emberfall keeps 57 programs (`sandbox/game.look.json`, `sandbox/combat.peaceful.json`).
- **A campaign's look** is the same stage, applied the same way at `init`: *Vanquish the Evil
  Dragon*'s programs after the warm-up equal those after play on every level (Sunhallow 79, the
  Wyrmspine 75 with the four heroes' combat looks since 2026-10-22, the festival 66 — no combat;
  [PERFORMANCE.md §2.8](../architecture/PERFORMANCE.md#28-vanquish-the-evil-dragon)).
- **With the option:** Emberfall compiles 61 programs at load (+ the stage's grade, streak
  prefilter, blur and composite) and still has 61 after a night by its lamps; Cinderwatch Pass 67
  at load and exactly 67 after the full tour and fight, no frame over 45 ms
  (`sandbox/combat.programs.json` with `&look=cinematic`); a campaign's travel into a room keeps
  the same stage (`game.look.json`).
- **Gameplay:** render-only; nothing the game decides reads the post settings.

## 7. Tuning and extending

| To … | Change |
| --- | --- |
| Tune the cinematic look | `CINEMATIC_LOOK` in `src/game/CinematicLook.js` (its `dof`, `bloom`, `grade` changes and the `cinematic` stage's fields). Try values live in the debug panel first (`?look=cinematic`, then Post FX › Grade for grain and grain size, › Cinematic for the stage). |
| Change the diorama under it | `Game._tunePost` — the cinematic look keeps every diorama value it does not list. |
| Change the engine stage | `settings.cinematic` and `_cinematic()` / `_renderStreaks()` in PostFX; the `CINEMATIC` blocks of `GradeShader`; `CinematicShaders.js`. A new program must be compiled by `warmup()` while the stage is on, or `game.look.json` and the combat program check fail. |
| Add another look | A value for `postLookFrom` (and `CAMPAIGN_LOOKS`, if a campaign may choose it), its values, and where `_tunePost` applies them — applied once at init, before the warm-up, like this one. |
| Give a campaign the look | `look: "cinematic"` in its campaign.json (a generator: in the object it serialises, as `tools/make-vanquish-the-evil-dragon.mjs` does). Keep its bright particles under the streak threshold (§3.1). |
| Tune the streaks in a fight | `streaksEngaged` in `LOOK` of `src/game/combat/Feel.js` (0.35). |
| Tune the streaks on one level | `environment.cinematic.streaks` in its file (0–4; §2) — for a generated level in its generator, as `tools/make-vanquish-the-evil-dragon.mjs` does for the festival. Try the value with the debug panel's *streaks* slider first. |
| Compare | The same page with and without `&look=cinematic`; the PostFX sandbox shots `cinematic` and `cinematic_no_streaks` (`sandbox/postfx.actions.json`). |

## 8. Known limits

- **The editor's 3D preview and play-test do not show the look**: the preview keeps its own edit
  look (`Viewport3D._setPostFX`, the stage off), and the play-test opens the game without the
  option — add `&look=cinematic` to the play-test tab's address.
- **The streak add is approximate:** a gamma-2.2 round trip in display space after ACES, not a
  linear add before it; strength and threshold are tuned by eye for that.
- **Grain strength is a taste call on pixel art.** First set at 0.09 on the reference branch and
  lowered to 0.06: still visible in the grass and stone at 1 : 1, quieter against the texels; lower
  it further if it competes with the art.
- **Warm browns drift toward orange** (§3.4): a brown-haired sprite's hair and face read closer
  than in the diorama.
