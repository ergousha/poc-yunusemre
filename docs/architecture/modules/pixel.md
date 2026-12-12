# Pixel module: PixelCanvas, Palette, TextureLibrary, CharacterSprites, PropSprites, MonsterSprites, FxSprites

> **Purpose.** This is the reference for the procedural pixel-art generators. Luminati ships no
> image files: every world texture, character and creature sprite sheet, and prop, flame and
> particle sprite is painted at runtime, texel by texel, from one shared hue-shifted palette,
> then uploaded as a NEAREST-magnified three.js texture. The page documents the drawing API, the
> palette, the 46 world textures (sizes, UV conventions, normal and emissive maps) and the
> on-demand sets beside them (the furniture, the arid ground, the arid village's buildings), the
> character spec system with its 14 presets, the 4 creatures, the 23 prop sprites and the 9 arid
> ground sprites, the festival sheet, plus the combat art: the character combat poses, the 15 enemy
> sheets and the FX atlas — and *The Bells of Evermere*'s (2026-10-22), all of it on demand: the
> season and prop texture sets, the 28 season ground sprites, the cast's sprite parts
> (`CharacterKit.js`), the enemy pack's nine sheets and its generation-3 FX frames.
>
> **Audience:** programmers adding content, artists tweaking generators, and AI agents.
>
> **Source of truth:** [`src/engine/pixel/PixelCanvas.js`](../../../src/engine/pixel/PixelCanvas.js),
> [`src/engine/pixel/Palette.js`](../../../src/engine/pixel/Palette.js),
> [`src/engine/pixel/Textures.js`](../../../src/engine/pixel/Textures.js),
> [`src/engine/pixel/CharacterSprites.js`](../../../src/engine/pixel/CharacterSprites.js),
> [`src/engine/pixel/PropSprites.js`](../../../src/engine/pixel/PropSprites.js),
> [`src/engine/pixel/MonsterSprites.js`](../../../src/engine/pixel/MonsterSprites.js),
> [`src/engine/pixel/FxSprites.js`](../../../src/engine/pixel/FxSprites.js),
> [`src/engine/pixel/FestivalPoses.js`](../../../src/engine/pixel/FestivalPoses.js), and the
> modules of *Vanquish the Evil Dragon*'s packages:
> [`textures/arid.js`](../../../src/engine/pixel/textures/arid.js),
> [`textures/buildings.js`](../../../src/engine/pixel/textures/buildings.js),
> [`monsters/<kind>.js`](../../../src/engine/pixel/monsters/),
> [`fx/<package>Fx.js`](../../../src/engine/pixel/fx/).
> Contract: [ARCHITECTURE.md §2 and §4.3](../../../ARCHITECTURE.md); combat art:
> [COMBAT.md §10](../../contracts/COMBAT.md#10-sprites); the dragon campaign's art:
> [DRAGON_CAMPAIGN.md](../../contracts/DRAGON_CAMPAIGN.md) §6, [ARID_LOOK.md](../../design/ARID_LOOK.md),
> [SIEGE_AND_FESTIVAL.md](../../design/SIEGE_AND_FESTIVAL.md).
>
> **Related:** [modules index](README.md) · [sprite.md](sprite.md) (how sheets become lit billboards) ·
> [world.md](world.md) (TileMap / Props consume the textures; `PropTextureSet` adds a few) ·
> [VISUAL_DESIGN.md](../../design/VISUAL_DESIGN.md) (the art direction) ·
> [OBJECT_CATALOG.md](../../specs/OBJECT_CATALOG.md) (which presets and kinds levels can use)

![All character presets as 4-direction sheets (sandbox/sprite_art.html)](../../assets/screenshots/module-character-sprites.jpg)

---

## 1. At a glance

| Export | File | What it gives you |
| --- | --- | --- |
| `PixelCanvas` | `PixelCanvas.js` | RGBA pixel buffer with pixel-art primitives → canvas → texture. |
| `parseColor, toHex, toCss, toThreeColor, mixColor, rgbToHsl, hslToRgb, shadeColor, rampFrom` | `PixelCanvas.js` | Colour helpers (sRGB byte space). |
| `makePixelTexture, normalMapFromHeight` | `PixelCanvas.js` | Canvas → NEAREST texture. Height function → tangent-space normal map. |
| `PALETTE, rampAt` | `Palette.js` | The shared dark→light, hue-shifted ramps. |
| `TextureLibrary, TEXTURE_NAMES` | `Textures.js` | 46 cached, lazily painted world textures + normal / emissive maps + materials. |
| `createCharacterSheet, createCreatureSheet, CHARACTER_PRESETS, materialRamp` | `CharacterSprites.js` | 32×32, 4-direction, 6-column character sheets from a spec. Creature sheets. |
| `createPropSprite, PROP_SPRITE_KINDS` | `PropSprites.js` | 23 billboard, flame and particle sprites. |
| `ARID_SPRITE_KINDS` | `AridSprites.js` | The 9 arid ground sprites `createPropSprite` also makes once the set-piece kit registered them (§6.1); outside `PROP_SPRITE_KINDS`. |
| `COMBAT_POSE_NAMES`, `createCharacterSheet(spec, { combat: true })`, `_painterKit` | `CharacterSprites.js` | 18-column combat character sheets (§5.4); the painter building blocks for other sheet painters. |
| `createFestivalSheet, FESTIVAL_POSE_NAMES` | `FestivalPoses.js` | The 15-column festival sheet: the plain sheet plus cower, cheer, dance, kneel and bow (§5.7). |
| `createEnemySheet, ENEMY_SHEET_KINDS` | `MonsterSprites.js` | The 15 enemy sheets with pose maps and sprite options; a kind per module under `monsters/` (§5.5); a registered pack's kinds besides (Evermere's nine). |
| `createFxAtlas, FX_FRAMES, BASE_FX_FRAMES` (and `fxAtlasLayout`, from the file) | `FxSprites.js` | The 1024² combat FX atlas for `FxQuads`: the 19 base frames in its top-left 512², the packages' 54 around them, and on a page that registered them the frames of generation 3 and later (§5.6). |
| `aridTextures(kit)`, `buildingTextures(kit)` | `textures/arid.js`, `textures/buildings.js` | On-demand texture definitions registered into the `TextureLibrary` by the set-piece kit (`registerTextureSet`, §4.2); not exported by the barrel. |
| `registerTextureSet`, `registerPropSprites` | `Textures.js`, `PropSprites.js` | Run-time additions (additive, harmless to repeat): a package's texture set (`textures/arid.js`, `textures/buildings.js`, checked against `textures/names.js`; since 2026-10-22 `textures/seasons.js`' two sets and `textures/evermereProps.js`; since 2026-10-28 `textures/sky.js`) and sprite kinds (`AridSprites.js`: `ARID_SPRITE_KINDS`; `SeasonSprites.js`: `SEASON_SPRITES`) — registered by the set-piece kit, the season kit or the sky kit when it loads ([world.md](world.md) gotchas 15, 16, 19); until then their names are unknown. |
| `seasonTextures(kit)`, `seasonTreeTextures(kit)`, `SEASON_TREE_TEXTURE_NAMES`; `evermerePropTextures(kit)`, `EVERMERE_PROP_TEXTURE_NAMES`, `SHIP_BANDS` | `textures/seasons.js`, `textures/evermereProps.js` | *The Bells of Evermere*'s texture sets (§4.2), registered by the season kit; not exported by the barrel. |
| `skyTextures(kit)`; `SKY_TEXTURE_NAMES`, `SKY_LAWN_TOPS` | `textures/sky.js`; `textures/names.js` | *(2026-10-28)* The sky city's 26 textures (§4.2; `sky_crystal_facet` since the look pass, the five plant textures since the materials-and-light pass, both 2026-10-29), registered by the sky kit; not exported by the barrel. `SKY_LAWN_TOPS` (`sky_lawn`, `sky_lawn_flowers`): the sky lawns' tile tops, which GroundDetail grows the sky meadow on (§6.3). |
| `SEASON_SPRITES`, `SEASON_SPRITE_KINDS`, `SEASON_FAMILIES`, `SEASON_GROWTH`, `seasonFieldSteps`, `cropInstances`, `CROP_FIELDS`, `CROP_BUDGET` | `SeasonSprites.js` | The 28 season ground sprites (§6.2) and the tables GroundDetail grows them by; in the season kit's chunk. |
| `loadCharacterKit`, `usesCharacterKit`, `levelUsesCharacterKit` (`CharacterSprites.js`); `createCharacterKit` (`CharacterKit.js`) | `CharacterSprites.js`, `CharacterKit.js` | *The Bells of Evermere*'s sprite parts — the hammer, the crown, the greathelm, a hood's fur rim, the shield's crests — a chunk of their own installed into `CharacterSprites` at run time (§5.1). |
| `registerMonsterKind`, `monsterKind`, `MONSTER_KIT` (`MonsterSprites.js`); `registerFxModule` (`FxSprites.js`) | `MonsterSprites.js`, `FxSprites.js` | A lazy enemy pack's sheets and FX frames, registered at the start of `CombatSystem.load` before the sheets and the atlas are made (§5.5, §5.6). |

**Rule:** every pixel texture goes through `PixelCanvas#toTexture()` / `makePixelTexture()`.
Magnification is always `NearestFilter` (deliberate exceptions: the `smoke_puff` / `bokeh_soft`
prop sprites, the particle `glow` texture and the Sprite3D contact-shadow blob, which are meant to
look soft). Colour maps use `SRGBColorSpace`, and data maps (normal, height,
masks) use `NoColorSpace`. Painting into a `PixelCanvas` is plain JS (it also runs in Node), but
`toCanvas()` / `toTexture()` and the sheet builders need a DOM (`document.createElement('canvas')`),
so texture creation does not run in a Worker as written.

**Sandboxes:**

- [`sandbox/textures.html`](../../../sandbox/textures.html)
  - `?view=` `gallery0` (default; terrain slabs), `gallery1` (walls and sides), `gallery2`
    (roofs, door, window, cloth, hay, metal, rope, sign), `gallery3` (trees and props),
    `atlas` (DOM grid of every texture with normal and emissive thumbnails; `&group=`,
    `&only=`, `&scale=`, `&tiles=`, `&aux=0`) and `diorama`. Add `&night=1` for night.
  - `window.__tex`: `lib`, `setView`, `setNight`, `setLightAngle`, `frame`, and `check()`
    (validates names, sizes, colour spaces, alpha setup and material caching).
- [`sandbox/sprite_art.html`](../../../sandbox/sprite_art.html)
  - `?mode=` `gallery` (default), `focus`, `frames`, `walk`, `creatures`, `props`, with
    `&names=traveler,bard`, `&z=6` (zoom), `&dir=`.
  - `?mode=hashes`: an FNV-1a hash of every existing sheet (all presets, random villagers 1–8,
    the gallery's spec overrides, the creatures, every prop sprite at the default seed and seed 7)
    in `window.__spriteHashes`. The committed baseline is `sandbox/sprite_art.hashes.json`, taken
    before the combat art was added.
  - `?mode=combat`: the checks (hash baseline, value contrast, paint time, glow texels), a small
    diorama with the real `Sprite3D` (`combatFx`) and PostFX bloom (hit flash, wind-up highlight,
    elite shimmer, golem / bat / shaman glow), the player combat sheet, every enemy sheet × pose ×
    direction with pose labels and live walk previews, and the FX atlas with animated frames.
    `&focus=<player|slime|…|golem|atlas>&z=N` shows one sheet zoomed, `&cols=6,7,8` only
    those columns. `window.__spriteCombat`: `verify()` (every assertion; failures throw
    asynchronously), `probeGlow()`, `programs()`, `hashDiffs`, `contrast`, `paintMs`, `glow`.
  - `window.__sprites`: `sheets`, `creatures`, `props`, `buildMs`, `presets`, `pause()`.
- The dragon campaign's art has its packages' own pages (`sprite_art.html` checks the 8 kinds of
  COMBAT.md §10 and the atlas's base region only):
  - [`sandbox/arid.html`](../../../sandbox/arid.html): the sixteen arid textures (colour and normal
    map) and the arid ground sprites; `window.__arid` `{ textures, sprites, ms }`
    ([ARID_LOOK.md §9.2](../../design/ARID_LOOK.md#92-checks)).
  - [`sandbox/siege.html`](../../../sandbox/siege.html)`?mode=sheets`: every preset's festival
    sheet beside its plain sheet, the plain columns compared byte for byte (`window.__siege.sheets`;
    script `siege.sheets.json`).
  - [`sandbox/dragon.html`](../../../sandbox/dragon.html) (`?view=sheet|poses`): Vorthrax's laid-out
    sheet, `window.__dragon` `{ sheet, paintMs, stats, cell(name, dir) }` (script `dragon.sheet.json`);
    the brutes' and the swarm's sheets: `sandbox/brutes.art.json`, `sandbox/swarm.gallery.json`.
- *The Bells of Evermere*'s art (2026-10-22) likewise: [`sandbox/seasons.html`](../../../sandbox/seasons.html)
  (the season textures, tree textures and ground sprites; `window.__seasons`),
  [`sandbox/props_ev.html`](../../../sandbox/props_ev.html) (the seventeen prop textures),
  [`sandbox/guardians.html`](../../../sandbox/guardians.html) (`?kind=rimehart|mawkin&view=sheet|poses`;
  `guardians.sheet.json`), [`sandbox/gullet.html`](../../../sandbox/gullet.html)
  (`?view=sheets|head|arm|fx`), [`sandbox/king.html`](../../../sandbox/king.html) (`?view=poses|fx`),
  the foes' sheets `sandbox/foes_ev.art.json` (on `sandbox/index.html`), the cast's parts
  `sandbox/bellwarden.cast.json` (96 sheets against `bellwarden.cast.hashes.json`) and
  `bellwarden.art.json`.
- The sky city's (2026-10-28): [`sandbox/sky_textures.html`](../../../sandbox/sky_textures.html) —
  `?view=atlas` (every sky texture tiled, its emissive mask and normal map; `&group=marble|islands|glow`,
  `&only=`, `&scale=`), `lit` (the sky kit's materials under the sky palette and, since 2026-10-29,
  its post and dome look: the Neutral curve, `SKY_POST`'s grade, `SKY_DOME`), `scene` (a terrace at
  the game's framing); `window.__skytex`; script `sky_textures.json` (every texture must be in one
  of the page's groups).

```bash
npm run check -- --page=sandbox/textures.html --query=view=atlas --out=tex_atlas --fps=0
npm run check -- --page=sandbox/sprite_art.html --query= --out=sprite_art --script=sandbox/sprite_art.actions.json
npm run check -- --page=sandbox/sprite_art.html --query=mode=combat --out=spr_combat --fps=0 --script=sandbox/sprite_art.combat.json
```

---

## 2. PixelCanvas

```js
import { PixelCanvas, PALETTE, RNG } from './engine/index.js';

const pc = new PixelCanvas(16, 16, '#4a7d3a');   // width, height, optional fill
pc.wrap = true;                                   // out-of-range coords wrap (seamless tiles)
pc.fillNoise(PALETTE.grass, { scale: 4, seed: 7, period: 4, dither: 0.5 });
pc.speckle('#d6e58a', 0.04, new RNG(3));
const tex = pc.toTexture({ wrap: 'repeat', mipmaps: true });   // SRGB, NEAREST mag
```

**Fields:** `width`, `height`, `data` (`Uint8ClampedArray`, RGBA, row-major, y down), and
`wrap` (default `false`, which makes out-of-range writes no-ops and reads `[0,0,0,0]`).

| Method | Notes |
| --- | --- |
| `static fromCanvas(canvas)` | Copies an existing 2D canvas. |
| `clone()`, `crop(x, y, w, h)`, `flippedX()` | New canvases. |
| `inBounds(x, y)`, `get(x, y)` → fresh `[r,g,b,a]`, `getAlpha(x, y)` | Reads. |
| `set(x, y, color)`, `blend(x, y, color, alpha = 1)`, `scale(x, y, f)` | `blend` alpha-composites. `scale` multiplies RGB. |
| `fill(color)`, `clear()`, `rect(x, y, w, h, color)`, `strokeRect(...)`, `hline(x0, x1, y, c)`, `vline(x, y0, y1, c)` | |
| `line(x0, y0, x1, y1, c)` | Bresenham, inclusive endpoints. |
| `circle(cx, cy, r, c)`, `ring(cx, cy, r, c)`, `ellipse(cx, cy, rx, ry, c)` | Pixel-art friendly (`r + 0.5` test). |
| `polygon([[x, y], …], c)` | Even-odd scanline fill at pixel centres. |
| `map(fn(x, y, [r,g,b,a]) → color \| undefined)` | Per-pixel transform. |
| `fillNoise(ramp, { scale = 4, seed = 0, octaves = 3, period = 0, dither = 0.5, bias = 0, mask = null })` | fBm quantised onto a ramp with Bayer dithering between steps. The canvas spans `scale` noise cells. For a seamless tile, set **`period` equal to `scale`**, as every caller does. (The JSDoc's "scale = width / period" is misleading.) |
| `speckle(color, p, rng, mask = null)` | Seeded single-pixel scatter (`rng` is an `RNG`). |
| `outline(color, { diagonals = false, threshold = 128 })` | 1 px outline around opaque pixels. |
| `blit(src, dx, dy, { flipX = false, flipY = false, alpha = 1 })` | Alpha-composited copy of another `PixelCanvas`. |
| `replaceColor(from, to)`, `luminance(x, y)` | |
| `toCanvas()` | Writes into one cached `<canvas>` per PixelCanvas (re-written on each call). |
| `toDataURL()`, `toTexture(opts)` | `toTexture` = `makePixelTexture(this.toCanvas(), opts)`. |

**Colours** accepted by `PixelCanvas` / `parseColor`: `'#rgb'`, `'#rgba'`, `'#rrggbb'`,
`'#rrggbbaa'` (the `#` optional: a string of hex digits parses as hex, as it always did), a
`0xRRGGBB` number, a CSS colour name (`'red'`, `' Beige '` — trimmed, any case; an own key of
`THREE.Color.NAMES`), `[r,g,b]` / `[r,g,b,a]` (0–255), `{r,g,b,a?}`, and `null` / `'transparent'`.
**Not** palette names (CharacterSprites normalises those itself). Anything else — an unknown
name, a non-finite number, a boolean — is opaque black after a console warning
(`[PixelCanvas] unknown colour "…"; using black`, once per value; KNOWN_ISSUES PROP-11).
`parseColor` returns frozen, cached arrays for strings and numbers. Never mutate them.

| Helper | Signature → result |
| --- | --- |
| `toHex(c)` / `toCss(c)` | `'#rrggbb'` (or `#rrggbbaa`) / `'rgba(…)'` |
| `toThreeColor(c)` | `THREE.Color` (input treated as sRGB, stored linear) |
| `mixColor(a, b, t)` | `[r,g,b,a]` lerp in sRGB byte space |
| `rgbToHsl([r,g,b])` / `hslToRgb([h,s,l])` | h in degrees, s and l 0..1 |
| `shadeColor(c, amount)` | Pixel-artist shading, `amount` −1..1. Negative darkens and shifts the hue toward blue (245°), positive lightens toward yellow (55°). Lightness ±0.42·amount, saturation nudged. |
| `rampFrom(base, n = 5, spread = 0.5)` | n-step dark→light ramp around a base colour. |
| `makePixelTexture(canvas, { wrap = 'repeat', mipmaps = false, srgb = true, anisotropy = 1, name = '' })` | `CanvasTexture`. `wrap` is `'repeat' \| 'clamp' \| 'mirror'`. Mag is always NEAREST. Min is NEAREST, or `LinearMipmapLinear` with `mipmaps`. Use `mipmaps: true` for tiling world textures and `false` for sprites and UI. |
| `normalMapFromHeight(w, h, heightAt(x, y) → 0..1, { strength = 2, wrap = true })` | PixelCanvas of tangent-space normals (+Y up after three's flipY). |

---

## 3. Palette

`PALETTE` holds named ramps (arrays of hex, dark → light, hue-shifted: cool saturated shadows,
warm soft highlights) plus three single colours. Using the same ramps for textures and sprites
keeps the scene cohesive. `rampAt(ramp, i)` picks a colour with the index clamped.

| Group | Ramps (length) |
| --- | --- |
| Nature | `grass`(6), `grassDry`(5), `leaves`(6), `leavesAutumn`(6), `pine`(5), `dirt`(6), `sand`(5), `stone`(6), `stoneWarm`(6), `moss`(4), `water`(7), `bark`(5) |
| Building | `wood`(6), `woodGray`(5), `plaster`(6), `brick`(5), `roofRed`(6), `roofBlue`(5), `thatch`(6), `slate`(5), `metal`(6), `gold`(6) |
| Cloth / accents | `red`(6), `blue`(6), `green`(5), `purple`(5), `yellow`(6), `cream`(5), `brown`(5), `black`(4), `white`(5) |
| Characters | `skinLight`, `skinTan`, `skinDark`, `hairBrown`, `hairBlonde`, `hairRed`, `hairWhite` (5 each), `hairBlack`(4) |
| Light | `fire`(6), plus the single colours `glowWarm` `#ffc27a`, `glowCool` `#9fd8ff`, `outline` `#140f17` (the plum-black sprite outline, never pure black) |

---

## 4. TextureLibrary (world textures)

```js
const tex = new TextureLibrary({ seed: 1337, anisotropy: 4 });   // the game and editor use these values
const mat = tex.material('cobblestone');                         // cached MeshLambertMaterial
const [uw, uh] = tex.meta('cobblestone').units;                  // [4, 4] → uv = worldPos / units
```

### 4.1 API

| Member | Description |
| --- | --- |
| `constructor({ seed = 1337, anisotropy = 4 } = {})` | Nothing is painted until first use. |
| `get(name)` | Colour `CanvasTexture`: SRGB, `RepeatWrapping`, mipmaps (`LinearMipmapLinear` min, NEAREST mag), anisotropy. Named `luminati:<name>`. Cached and **shared**. |
| `normal(name)` | Tangent-space normal map (`NoColorSpace`, mipmapped). **Every** known texture has one. `null` for unknown names. |
| `emissive(name)` | SRGB mask (white = glows) for `window` and `lantern_glass`. `null` otherwise. |
| `meta(name)` | `{ px: [w, h], units: [w/16, h/16], alpha, emissive, normal }`. |
| `material(name, extra = {})` | Cached `MeshLambertMaterial` with `map`, `normalMap` and a per-texture `normalScale`. Emissive textures also get `emissiveMap`, `emissive #ffb870` and `emissiveIntensity = extra.emissiveIntensity ?? 1`. Alpha textures get `alphaTest 0.5`, `DoubleSide` and `userData.alpha = true`. `userData.texture = name`. `extra` is spread last (so it can override anything), and a numeric `normalScale` is shorthand. The cache key is `name + '\|' + key(extra)`, where functions such as `onBeforeCompile` are keyed by their source and objects with a `uuid` (textures) by uuid. |
| `has(name)`, `list()` | `list()` returns a copy of `TEXTURE_NAMES`. |
| `pixels(name)` | `{ color, normal, emissive, height, normalScale }`: the painted `PixelCanvas`es and the `Float32Array` height field. |
| `canvas(name)` | Colour `<canvas>` for DOM previews. |
| `preload(names = TEXTURE_NAMES)` | Paint everything up front (≈150–190 ms for all 46). |
| `seedOf(name)` | Deterministic per-texture seed from `seed` and the name. |
| `dispose()` | Disposes every texture, material and the fallback, and clears the caches. |

**Unknown names:** a name is known only when it is one of the texture table's own keys
(`has(name)`, which `meta()` and `pixels()` also check since 2026-10-01), so an `Object.prototype`
name such as `'constructor'` from a level file is unknown like a misspelt one (KNOWN_ISSUES
LVL-17). One `console.warn` per name. `get()` returns a magenta/dark 16×16 checker, `meta()` a
default `{ px: [16, 16], units: [1, 1], alpha: false, emissive: false, normal: false }`,
`normal()` / `emissive()` / `canvas()` return `null`, and `pixels()` returns `null`.

### 4.2 The 46 textures (`TEXTURE_NAMES`, contract order)

Units = world size of one repeat (px / 16). **Always scale UVs as `uv = worldPos / meta(name).units`.**
Hard-coding 1 unit per repeat squeezes the larger textures.

Contract groups (the order of `TEXTURE_NAMES`):

- **Terrain tops:** `grass, grass_dark, grass_flowers, dirt, dirt_path, cobblestone, stone_tiles, sand, farmland, moss_stone, riverbed, wood_deck`
- **Terrain sides:** `cliff, grass_side, dirt_side, stone_wall`
- **Buildings:** `plaster, timber_frame, wood_planks, wood_planks_dark, log_wall, brick, stone_brick, roof_red, roof_blue, roof_thatch, roof_slate, door, window, chimney_stone`
- **Nature and props:** `bark, leaves, leaves_autumn, pine, hay, cloth_red, cloth_stripe, metal, barrel, crate, fence_wood, rope, well_stone, lantern_glass, sign_board, flowerbox`

Sizes (\* = alpha cut-out, † = emissive mask):

| Canvas px → units | Textures |
| --- | --- |
| 64×64 → 4×4 (13) | all 12 terrain tops, `plaster` |
| 32×32 → 2×2 (19) | `stone_wall`, `timber_frame`, `wood_planks`, `wood_planks_dark`, `log_wall`, `brick`, `stone_brick`, `roof_red`, `roof_blue`, `roof_thatch`, `roof_slate`, `chimney_stone`, `leaves`\*, `leaves_autumn`\*, `pine`\*, `hay`, `cloth_red`, `cloth_stripe`, `well_stone` |
| 16×32 → 1×2 (2) | `door`, `bark` |
| 32×16 → 2×1 (1) | `sign_board` |
| 16×16 → 1×1 (11) | `cliff`, `grass_side`, `dirt_side`, `window`†, `metal`, `barrel`, `crate`, `fence_wood`\*, `rope`, `lantern_glass`†, `flowerbox`\* |

**On demand, outside the list: the furniture set** (2026-10-07, [`props/Furniture.js`](../../../src/engine/world/props/Furniture.js)):
`furniture_wood` (32 × 32, planed oak boards 8 px wide along u, no nails), `books` and `pantry`
(32 × 8: one 0.5-high shelf compartment of book spines / jars, bottles, a crock, a sack and cheese
standing on canvas row 7, tiling along u), `linen` (16 × 16), `quilt_red|blue|green|ochre|plum`
(32 × 32 patchwork of 8 px quilted squares), `rug_red|blue|green` (32 × 32, a diamond per unit) and
`rug_border` (16 × 8, the band's outer edge on row 0, rows 0–5 used), `embers` (16 × 16, glowing
cracks between coals, **emissive**), `window_inside` (16 × 24, a casement seen from inside: a dusky
sky in the colour map, the panes in the **emissive** mask), `light_beam` (16 × 32, emissive only: a
window's light shaft on rows 0–23, its floor patch on rows 24–31), `burlap` (16 × 16). Like `crag`
they are not in `TEXTURE_NAMES`: `preload()` and `list()` skip them, they are painted the first
time a furniture builder asks for them (each from its own name's seed, so no other texture
changes), and a level without furniture paints none.

**On demand, outside the list.** `crag` (32 × 32 px → 2 × 2 u, `normalScale` 0.7; added
2026-09-28, KNOWN_ISSUES COMBAT-20) is a fractured rock face for cliff sides: upright Voronoi rock
pieces, half of the near-vertical borders opened into dark fissures, the horizontal ones soft
ledges, facets split by near-vertical ridges, blue-grey stone — no strata, so stacked shelves read
as one broken crag. It is **not** in `TEXTURE_NAMES` and `preload()` does not paint it: it is
painted (≈ 9 ms) only when something asks for it by name — Cinderwatch Pass's legend char `r`
(`{ top: moss_stone, side: crag, walkable: false }`, the ridge's rock tiles). `list()` does not
include it, and a level that does not use it paints nothing new (all 46 listed textures stayed
byte-identical).

**On demand, outside the list: the sets of *Vanquish the Evil Dragon*** (2026-10-15,
[DRAGON_CAMPAIGN.md](../../contracts/DRAGON_CAMPAIGN.md) §6.2, §6.3). Two modules beside
`Textures.js` define them; `Textures.js` merges their definitions into its own (`DEFS` = the
library's `BASE_DEFS`, then each set; a name defined twice throws at import):

- [`textures/arid.js`](../../../src/engine/pixel/textures/arid.js) `aridTextures(kit)` — sixteen:
  the tops `arid_dirt`, `cracked_earth`, `dry_grass`, `red_sand`, `sandstone`, `redrock`, `scree`,
  `flagstone`, `scorched`, `basalt`, `ash` (64 × 64 → 4 × 4 u); the cliff sides `sandstone_cliff`,
  `redrock_cliff`, `basalt_cliff` (32 × 32 → 2 × 2 u, strata in whole multiples of 4 px that change at
  multiples of 8 px, so a terrace edge or a crag's ledge falls on a stratum boundary); the bank
  `arid_dirt_side` and the dry grass brim `dry_grass_side` (16 × 16 → 1 × 1 u; the brim is a `lip`
  painted on the dirt bank's own painter and seed, so it shows no seam over `arid_dirt_side`, as
  `grass_side` over `cliff`). Ramps of eight hand-picked tones, violet in the shade, gold in the
  light. What each looks like, the legend recipes and the TileMap sets that list them:
  [ARID_LOOK.md §3](../../design/ARID_LOOK.md#3-textures).
- [`textures/buildings.js`](../../../src/engine/pixel/textures/buildings.js) `buildingTextures(kit)` —
  six: the walls `adobe`, `whitewash` (64 × 64, like `plaster`), `sandstone_brick`, `charred_wall`
  (32 × 32 in 8 px courses, like `stone_brick`) and the roofs `roof_terracotta`, `roof_charred`
  (32 × 32; `roof_charred` carries an **emissive** mask: a few ember cracks). They are the catalog's
  `WALL_TEXTURES` / `ROOF_TEXTURES` additions (`level/ObjectCatalog.js`); the roofs' names start with
  `roof_`, so the snow cover treats them as roofs.
  [SIEGE_AND_FESTIVAL.md §2](../../design/SIEGE_AND_FESTIVAL.md#2-the-building-textures).

A set module imports nothing of `Textures.js` at run time (no import cycle): it gets the
`TEXTURE_KIT` — the library's painters (`genGrass`, `genDirt`, `genSand`, `genCobblestone`,
`genStoneTiles`, `genMossStone`, `genCliff`, `genGrassSide`, `genDirtSide`, `genCrag`, `genPlaster`,
`genBrick`, `genStoneBrick`, `genClayRoof`, `genRoofSlate`), the painting helpers (`field`, `stepOf`,
`extRamp`, `blendRamp`), the colour tools, `RNG` / `hash2` / `bayer4`, and `gradientMap(gen, hexes)`
(a painter re-coloured onto a ramp by luminance, its height field kept) — and returns
`{ [name]: TexDef }`. Like `crag` and the furniture, none of the 22 is in `TEXTURE_NAMES`: a level
paints only the ones its legend, its walls and roofs, or a rock's or a crag's `stone` names (≈ 130 ms
for all sixteen arid ones; each from its own name's seed), and the shipped levels fingerprint as
before ([ARID_LOOK.md §9](../../design/ARID_LOOK.md#9-cost-and-verification),
[SIEGE_AND_FESTIVAL.md §1](../../design/SIEGE_AND_FESTIVAL.md#1-goals-and-constraints)). The arid trees' bark
and foliage are `PropTextureSet` textures ([world.md §1](world.md#1-responsibilities)).

*The Bells of Evermere*'s sets (2026-10-22) work the same way, registered by the season kit
([world.md §4.6](world.md#46-bells-the-thaw-field-and-the-season-kit-the-bells-of-evermere)):

- **`textures/seasons.js` `seasonTextures(kit)`** — the 17 `SEASON_TEXTURE_NAMES` of
  `textures/names.js` that legends name ([SEASONS_LOOK.md §3](../../design/SEASONS_LOOK.md#3-textures)):
  `spring_grass`, `blossom_grass`, `spring_grass_side`, `autumn_grass`, `autumn_grass_side`,
  `stubble`, `fallen_leaves`, `limestone`, `limestone_cliff`, `cove_sand`, `slate_cobble`,
  `frost_cobble`, `snow_top`, `snow_path`, `snow_side`, `ice_top`, `ice_cliff` — tops 64², cliffs 32²
  (strata on multiples of 8 px), banks and brims 16²; 8-tone ramps shifting toward violet in shade
  and warm in light (blossom ≈ 70 % white and cream, limestone never above `#d8ccb0`, lit snow at
  most `#dfe8f4`). `seasonTreeTextures(kit)`: the six `SEASON_TREE_TEXTURE_NAMES`
  (`leaves_blossom`, `leaves_maple`, `leaves_gold`, `pine_snow` — canopies and tiers 32², alpha —,
  `bark_cherry`, `bark_frost` 16 × 32), registered by `props/SeasonTrees.js`. `TEXTURE_KIT` gained
  the library's `genFoliage` and `genBark` for them.
- **`textures/evermereProps.js` `evermerePropTextures(kit)`** — the 17 `EVERMERE_PROP_TEXTURE_NAMES`
  only the package's builders use (no legend names them): `bell_bronze` / `bell_black` (32², a
  bell's skin crown → lip; the black one's veins glow faintly), `ship_atlas` (64 × 128: eight bands
  of 1 u, `SHIP_BANDS` — hull strakes, tarred bottom, wale, deck, spar, rope, sailcloth, name board),
  `ice_crag` (64², painted ice: fracture planes deep teal → pale cyan with lit left rims, emissive ≈
  0.15 and three heart veins), `ice_crag_top`, `snow_drift`, `icicles` (32 × 16, alpha),
  `roof_vermilion` (a roof: its `roof_` name lets the snow cover take it), `lacquer_red`,
  `copper_patina`, `leather`, `abbey_stone`, `lighthouse_wall`, `lighthouse_band`, `loam`,
  `bell_lantern` (16², emissive), `clock_dial`.

None of the 40 is in `TEXTURE_NAMES`: a level without the kit paints and downloads none of them.

**The sky city's set** (2026-10-28, [SKY_CITY.md](../../contracts/SKY_CITY.md) §2, §4.6; the look
pass repainted the marble, the rock, the glass and the floors' highlights and added a crystal facet,
2026-10-29; the materials-and-light pass the same day added the plants' five, repainted the floors
as slabs of differing tones, the gold as an amber metal, the walls' marble near neutral, the glass
and the rock, [SKY_CITY.md §13](../../contracts/SKY_CITY.md#13-the-materials-and-light-pass)): the 26
`SKY_TEXTURE_NAMES` of `textures/names.js`, painted by
[`textures/sky.js`](../../../src/engine/pixel/textures/sky.js) `skyTextures(kit)` and registered by
the sky kit (`SkyKitParts.js`, [world.md §4.7](world.md#47-the-sky-kit-the-sky-city)) — warm white
marble panels with faint light joints, thin gold, royal-blue glass and cloth, cyan-white crystal,
rose-beige rock shards. The file's header documents every UV layout for the builders.

| Name | px | Role |
| --- | --- | --- |
| `sky_marble` | 64² | wall panels of polished marble (world UVs, 4 × 4 u): two 2 u courses, panels 22–42 px (1.4–2.6 u) long and one course a single 4 u panel, each a soft cloud of its own tone with a faint vein; the joints a 1 px light line over a polished bevel, no dark grout — walls read as marble, not masonry (32² ashlar in 0.5 u courses before the look pass) |
| `sky_marble_smooth` | 32² | polished marble with soft veins (columns, trims, statues) |
| `sky_paving` | 256² | a tile top, 16 × 16 u a repeat (64² before the materials-and-light pass): 64 slabs of 2 × 2 u, each of its own tone — `FLOOR_TONES` (bright, cream, warm, a rose, a greige; since the materials-and-light pass's third round, 2026-10-29, the rose a warm rose-peach and the greige `blendRamp(FLOOR_WARM, FLOOR_ROSE, 0.5)` — a grey-rose and `FLOOR`'s blend before read mauve against the cream) dealt from a 16-card deck by `dealTones` (no two side by side alike, the darker ones scattered; one seeded pass) —, a crisp 1 px darker joint (`FLOOR[3]`) with a lit arris inside and a shaded one before the next, a thin gold seam with a diamond boss every 4 u, two or three veins a slab at tint 0.7 (one or two at 0.45 before), soft clouds from one seamless 64² field read tiled — an eighth of each slab a whole step under its body since the third round —; the rng's draws change only after the deal, so the slabs lie as before |
| `sky_plaza` | 128² | a tile top, 8 × 8 u: diamonds 2 u across, cream and pale blue-grey alternating, each of its own seeded tone (stable across the wrap), fine joints (`FLOOR[4]`: a darker one measured +14–17 % one-frame flicker on a walk at the play camera), a small gold star on every crossing |
| `sky_inlay` | 128² | a tile top, 8 × 8 u: four 4 × 4 u panels in light tones, each framed by the bold gold band, its groove in its panel's tone, a thin gold line inside and a star in the middle. The floors paint from their own warm ramps (`FLOOR`, `FLOOR_WARM`, `FLOOR_ROSE`; the plaza's blue-greys `MARBLE_BLUE`); paving and plaza roll their highlights off above luma 226, so their brightest texel (a gold glint, (247, 233, 190)) is 3 % under its painted luma |
| `sky_rock` | 32 × 64 | the islands' rock: upright shards of rose-grey taupe rock (since the materials-and-light pass's third round lit a lavender-grey `#ada1a2` … `#dbd2d1` over olive brown-black darks `#26241b` … `#4d493e`, re-tinted in linear light at the same luminance against the bounce's magenta — the rock's tone bands ΔE 6.98 → 4.13 —, `ROCK_COOL` and `ROCK_WARM` likewise; after its second round lit `#b0a19e` … `#dfd2cc`, warm brown-black darks; rose-beige `#c9b4a8` … `#dccbbd` before) between jagged near-vertical cracks, broken into 1–4 u shards by short slanting fractures, each a lit left and a shaded right face; no moss; world v = y / 4 (the TileMap's sides, the undersides' facets and the islets map it so; 32² strata at world v = y / 2 before the look pass) |
| `sky_lip`, `sky_marble_lip` | 32 × 16 | lip bands (v = 1 at the top): grass and moss over the rock's shards (the same columns as `sky_rock`, so the rock below continues them; since the materials-and-light pass on the sky lawns' olive `LAWN` and `LEAF`); a cornice with dentils and a gold band (`sky_marble_lip`'s on rows 8–12 since the gilding pass — the crown, even gold, the dark lip; 9–11 before —, every new texel of it — rows 8, 11 and 12 — fully metal under the sheen's hue mask, the 13 white-gold glints of rows 9–10, `GOLD[8]`, still dielectric) |
| `sky_gold`, `sky_gold_glow`† | 16² | gold metal — since the materials-and-light pass an amber metal (`GOLD` `#3e280b` … `#fff0c4`), each 8 px band a polished rim's profile (`BAND` [7, 7, 4, 2, 1, 5, 5, 3]: a bright upper edge, a dark amber reflection, the even mid gold, a dark lower edge; rows 0–1 and 5–6 flat for `goldSpire`'s reads), polished by the sky sheen —; glowing gold with a band of rune glyphs. Since the gilding pass the trims read one even row each (GoldTrim.js: `GOLD_MID_V` 0.65625, `sky_gold`'s row 5; `GOLD_PALE_V` 0.90625, its bright row 1, `#f5ce78`, for the needles' ribs; `GOLD_GLOW_V` 0.84375, `sky_gold_glow`'s row 2), never a texel boundary or a painted glint; Civic.js's `GOLD_BRIGHT_V` is row 9's centre, 0.40625 |
| `sky_glass`†, `sky_window`†, `sky_cloth` | 16 × 32 | fit UV: a stained-glass lancet of pale diamond quarries lit from behind — deep blue toward the sides, a blue-white core —, leaded by light blue cames (its emissive mask coloured: each pane × 0.5–0.9; since the materials-and-light pass × 0.5–0.78, the panes' blue held back, `GLASS` `#567fb1` … `#a0bed2`, so they show the painting's (146, 191, 237) unclipped); a villa's lamplit window; a royal-blue banner with a gold compass star |
| `sky_crystal`† | 16² | elongated crystal facets (grey mask: the material gives the hue) — the rock's crystals and the orbs, in world units |
| `sky_crystal_facet`† | 16 × 32 | *(2026-10-29)* one facet of a floating crystal, mapped once per facet (u across it, v along the crystal): pale, low-contrast blue-white, a white core line down the middle, a lit and a deep bevel (neighbouring facets meet in a crisp ridge), two faint cleavage lines; grey mask (the core 1, the body 0.36–0.6) |
| `sky_roof`, `sky_awning` | 32² | pale blue-grey fish-scale slates; a market stall's awning (blue and white stripes, a gold hem — `CLOTH_TEXTURES`) |
| `sky_rune`\*† | 64² | fit UV: a golden magic circle in three bands, nothing painted at r 11.8–12.4 and 24.2–24.8 px, so the circle splits into counter-rotating annuli there |
| `sky_moss`\*, `sky_flowers`\* | 16² | hanging moss and roots; a flower bed (leaves on v 0–0.3125, blooms above) |
| `sky_cloud`\* | 64 × 32 | a cloud puff (unused by the shipped builders: the cloud sea has its own shader) |
| `sky_cypress`\* | 32² | *(the materials-and-light pass)* the sky cypress's foliage shell (seamless, 2 × 2 u): rows of dense upward olive flames, lit on their upper right, six gaps (`CYPRESS_SHELL`) |
| `sky_cypress_leaves`\* | 16 × 32 | one flame card of the sky cypress (fit UV, row 0 at the tip): staggered tufts on a dark olive body, lit down its right side, the 10 h sun's — the tufts' tips, shoulders and a heart texel catch the light (`CYPRESS_CARD`: neutral olive-black darks, yellow-olive tufts; since the materials-and-light pass's third round indices 3–6 `#3b3311` `#5b4f22` `#a88f46` `#dcc26a`, a little blue kept, and the sunlit edge two texels one step up — the one-texel rim two steps up before made a fifth of the cypresses' one-frame flicker) |
| `sky_lawn`, `sky_lawn_flowers` | 64² | the sky lawns (tile tops, organic): the library's grass painter on the olive `LAWN` ramp (index-aligned with `grass_dark`'s; little straw), the second with small white, yellow, pink and blue flowers |
| `sky_meadow` | 64² | the floating islets' lawn (world UVs): the same painter on `MEADOW`, a little lighter and warmer |

(\* alpha cut-out, † emissive mask.) The marble's brightest texel is `#eee9de` (the floors', `#eee9e0` before the materials-and-light pass's third round; the
walls' is `#ebeae0` since the materials-and-light pass, their marble near neutral; the floors'
highlights stay 3 % under the knee), under the contract's `#eeeae2` ceiling, so sunlit marble
stays just under the bloom knee; normal scales are low for the clean look (marble 0.25–0.35, floors
0.3, rock 0.6). The package's Node check painted its 19 twice with the same colour and mask hashes
(`sky_awning` and `sky_crystal_facet` came later); none is in `TEXTURE_NAMES`, so a level without
the kit paints none. The sky sheen reads the marble and floor textures' gold as metal by its hue
(linear blue under 0.55 × red: every marble and floor ramp entry stays under it, its linear chroma
(r − b) / r ≤ 0.31 since the third round's rose floor body — keep it under ≈ 0.4, KNOWN_ISSUES SKY-31). The 256² paving and the 128² plaza and inlay
paint in 22–29, 7.5–16 and 5.4–10 ms (Node, warm; `rampAt` memoizes the fractional ramp steps, one
64² cloud field replaces a 256² one that cost 31 ms alone; the third round's extra veins and clouds within the noise); all 26 83–87 ms in the textures sandbox.
The materials the builders share are `world/sky/materials.js` (`skyMaterials`).

Default `normalScale` in `material()`:

| normalScale | Textures |
| --- | --- |
| 0.45 | `grass`, `grass_dark`, `grass_flowers` |
| 0.5 | `sand`, `plaster`, `wood_planks`, `wood_planks_dark`, `cloth_red`, `cloth_stripe`, `lantern_glass` |
| 0.55 | `wood_deck` |
| 0.6 | `dirt`, `dirt_path`, `stone_tiles`, `farmland`, `timber_frame`, `log_wall`, `brick`, `stone_brick`, `roof_thatch`, `door`, `leaves`, `leaves_autumn`, `pine`, `metal`, `barrel`, `crate` |
| 0.65 | `stone_wall`, `roof_slate`, `chimney_stone`, `well_stone` |
| 0.7 | `cobblestone`, `moss_stone`, `riverbed`, `cliff`, `grass_side`, `dirt_side`, `roof_red`, `roof_blue`, `window`, `bark`, `hay`, `fence_wood`, `flowerbox` |
| 0.8 | `rope`, `sign_board` |

### 4.3 Painting and layout conventions (for geometry authors)

- Every texture is painted at 16 px/unit from `PALETTE` ramps, with a subtle top-left key light
  baked into the forms. A height field is painted alongside the colour and becomes the normal map.
- **Orientation.** Canvas row 0 is texture `v = 1`.
  - Terrain tops use `u = x / uw`, `v = −z / uh`, so canvas-up points toward −Z (away from the
    default camera) and grass blades stand "up" on screen.
  - Walls and sides: canvas up = world up. Roofs: canvas up = toward the ridge, two tile rows per
    unit.
- **Cliff faces.** `cliff` / `grass_side` have two rock strata per unit, so a half-unit
  (`LEVEL_HEIGHT`) phase shift shows no seam. Anchor `grass_side` per column so its `v = 1` is
  the face's top edge (it carries a 3–6 px grass lip plus hanging blades). Texture the rest of
  the face with `cliff` using world-space `v = y`.
- `stone_wall`, `stone_brick` and `well_stone` use 8 px block rows, aligned with `LEVEL_HEIGHT`.
- `timber_frame`: posts and sill/plate straddle the seams (4 px beams when tiled). Mid rail at
  1 unit.
- **Decals** (`door`, `window`, `lantern_glass`, `crate`, `barrel`, `metal`, `sign_board`) map
  0..1 across one face. Barrel hoops sit near v ≈ 0.15 and 0.85.
- **Tiling alpha textures.**
  - `leaves` / `leaves_autumn`: 5 clumps kept inside the canvas, fine on single cards.
  - `pine`: 4 drooping 8 px tiers, tiles along u, so wrap it around cones.
  - `fence_wood` and `flowerbox` tile along u.
- **Seeds.** 44 textures vary with the library seed. Only `window` and `lantern_glass` are
  seed-independent (checked by painting every texture with two seeds). `door` is hand-laid out
  but its wood grain uses the seed (it was once listed as seed-independent; it is not).
- **Shared objects.** Everything returned is shared. Never set `.repeat`, `.offset` or
  `onBeforeCompile` on a returned texture or material. Pass params through
  `material(name, { … })`, or clone.
- **Emissive textures glow by default** (`emissiveIntensity` 1, day and night). Register their
  materials with `LightingSystem.registerEmissive(mat, { day: 0, night: 1.6 })` so the glow
  follows the night factor. Props return them in `emissives` for this ([world.md](world.md)).

---

## 5. CharacterSprites

### 5.1 `createCharacterSheet(spec = {}, opts = {})` → SpriteSheet

```js
const sheet = createCharacterSheet({ preset: 'guard', seed: 12 });   // subtle crowd variation
const hero  = createCharacterSheet('traveler');                      // preset shorthand
const npc   = createCharacterSheet({ randomize: true, seed: 'baker' }); // seeded random villager
```

Result: `{ texture, canvas, frameWidth: 32, frameHeight: 32, columns: 6, rows: 4, pixelsPerUnit: 16,
anchor: [0.5, 0], animations, name, spec, dispose() }`.
`opts.combat: true` returns the 18-column combat sheet instead (§5.4).

- **Layout.** Rows follow `DIRECTIONS` (`down`, `left`, `right`, `up`). Columns are
  `[idle0, idle1, walk0 (contact), walk1 (passing), walk2 (contact), walk3 (passing)]`.
  There are no talk or wave columns.
- **Animations** for each direction `d`: `idle_d` (cols 0–1, 2.5 fps), `walk_d` (cols 2–5,
  8 fps), `run_d` (the same 4 frames at 13 fps). All loop.
- **Body.** Adults are ~27 px tall plus the outline, with feet on row 30 and the outline on
  row 31. The head is 12 px wide, about a third of the height (chibi). The child build is ~20 px.
- **Texture** (`character:<preset>`): NEAREST min and mag, no mipmaps, SRGB, ClampToEdge. It
  shares nothing, and `dispose()` frees only this texture.
- **Look.** Layered pixel parts (body, legs, clothing, arms, head and face, hair, hat, cape, gear)
  are painted into a material + shade label buffer. They resolve to per-character 5-tone ramps
  lit from the upper left, with selective inner lines and a plum `PALETTE.outline` silhouette.
  Walk frames have a 1 px body bob, opposite arm swing and lagging hair, cape and scarf.
  **`right` is `left` mirrored** (so its light comes from the upper right), but asymmetric gear
  such as the sheathed sword, satchel and pole hand is redrawn on the correct side.

**Spec fields** (all optional; missing fields come from the preset, default `villager`;
`undefined` values keep the preset's value):

| Field | Values |
| --- | --- |
| `preset` | A `CHARACTER_PRESETS` key, or `'random'` (= `randomize`). |
| `seed` | Number or string (hashed). On a preset it adds a **subtle deterministic colour variation** (top, bottom, hair hue and lightness, and eye colour, only where not overridden). Without a seed, presets render exactly as designed. |
| `randomize` | `true`: a seeded random villager that fills every field you did not set. |
| `skin`, `hair` | Colour (see below). |
| `hairStyle` | `'short' \| 'long' \| 'ponytail' \| 'bald' \| 'spiky' \| 'bun'` (unknown → `short`). |
| `outfit` | `{ top, bottom, accent, style?: 'tunic'\|'vest'\|'robe'\|'dress'\|'dancer'\|'overalls'\|'tabard', shirt? }` |
| `cape` | `false`, a colour, `true`, or `{ color, style?: 'cloak'\|'cape'\|'short', lining? }` |
| `hat` | `'none' \| 'hood' \| 'wide' \| 'cap' \| 'helmet' \| 'circlet'`, plus `hatColor`, `hatBand`, `feather` (the cap feather appears only when set). *The Bells of Evermere*'s (2026-10-22, the sprite kit, below): `'crown'` (the Hushed King's tall frost crown — three ice spikes and two nubs off a band, a gem at its front; the ice is `hatColor`, default a pale ice; its tips reach three rows over the head box) and `'greathelm'` (the Hushguard's barrel helm over the whole head, its T-slit dark with the eyes glowing in their own colour — a material of its own, `SLIT`, glow texels; iron `#2a3040` by default; it hides pointed ears). `hoodTrim` (a colour): a fur rim on a `hood`. |
| `weapon` (Evermere) | `'hammer'` (2026-10-22): the bell-founder's hammer — hanging at rest, drawn in the combat poses where the sword is, both hands on the haft with the head raised overhead in `cast` and driven down in `thrust` (`HAMMER_ACTS`) — with a bronze collar (`HCOLLAR`, glow texels with `gear.hammerGlow`). The player gets it on combat levels when the kit is `bellwarden` (`Player.js` `playerSpec`). |
| `weapon` | `'none' \| 'sword' \| 'staff' \| 'bow' \| 'lute' \| 'spear' \| 'cane'`, and the dragon campaign's party classes' (2026-10-15, [PARTY.md §12.5](../../specs/PARTY.md#125-the-look)): `'holystaff'` (the cleric: a gilded staff with a glowing sun disc), `'icestaff'` (the ice mage: a silver staff with a glowing ice crystal in a claw), `'greatshield'` (a tower shield with a dragon crest on the left arm, a flanged mace in the right hand). The two staves are poles like `staff` (`POLE_KINDS`, `isStaff`; the shaft `GILT` / `METAL` instead of wood). |
| `beard` | `false`, `true` (= `'full'`), `'full' \| 'mustache' \| 'goatee'`, or a colour (a full beard in that colour). |
| `eyes` | A colour, or `'brown' \| 'blue' \| 'green' \| 'grey' \| 'violet' \| 'gold'`. |
| `blush`, `female` | Booleans. |
| `build` | `'normal' \| 'stout' \| 'elder' \| 'child'` |
| `gear` | `{ satchel, pack, quiver, scarf, pauldrons, bracers, gloves, glasses, book, apron, sash, sashes, boots, leather, belt, staffGem, shield }`. Values are booleans or colours; `true` means the default colour. `shield` is the tower shield's field colour (default `#2c4f86`; read only with `weapon: 'greatshield'`). `crest` (2026-10-22): `'anchor'` or `'plain'` instead of the dragon crest (absent: the wyvern) — Wenna's door-shield. `hammerGlow` (2026-10-22): the hammer's collar as glow texels. |

**The sprite kit** (2026-10-22, *The Bells of Evermere*'s hero package). The parts above marked
2026-10-22 live in [`CharacterKit.js`](../../../src/engine/pixel/CharacterKit.js), a chunk of its
own: `loadCharacterKit()` imports it once, calls `createCharacterKit(_painterKit)` and installs its
hats into the hat table; `CharacterSprites.js` keeps only the names, the material ids (`HCOLLAR` 46,
`TRIM` 47, `SLIT` 48: `MAT_COUNT` 49) and the seams that call the parts. `usesCharacterKit(spec)` —
a `crown` or `greathelm` hat, the `hammer`, a `hoodTrim`, a `gear.crest` of `anchor` / `plain` — and
`levelUsesCharacterKit(level)` (any `npc` spec) say who needs it; `createCharacterSheet` throws for
such a spec while the kit is not loaded. The game loads it in `_buildLevel` before it makes the
characters, where the villagers, the player's look on that level or a party record use it
(`Player.js` `characterKitFor`); the editor at start. Every texel is the one the parts drew inside
`CharacterSprites.js` before the move (`sandbox/bellwarden.cast.json`: 96 sheets), and every other
spec draws as before (the 86 `sprite_art` hashes, the 218 party-sheet hashes).

Colours may be `PALETTE` ramp names (`'red'`, `'hairBlonde'`, `'skinTan'`), single-colour palette
entries, hex strings, `0xRRGGBB` numbers, `THREE.Color`, CSS colour names or `[r,g,b]` arrays.
Unknown values fall back to a neutral brown-grey `#8a7a6a`; palette, eye-colour and CSS names are
matched as own keys (`ownValue`), so `'constructor'` or `'__proto__'` is unknown too.

`materialRamp(spec, { base })` → five RGBA arrays `[deep, shadow, base, light, shine]` from a
ramp name, colour or explicit ramp. It is the building block of the character colours.

### 5.2 `CHARACTER_PRESETS` (14)

| Preset | Look |
| --- | --- |
| `traveler` | Brown short hair, teal tunic, brown cloak with a lining, satchel, green eyes (the player). |
| `swordsman` | Tan skin, black spiky hair, navy tunic, sword, red scarf, pauldrons, bracers. |
| `merchant` | Red hair, green vest, wide brown hat with a red band, mustache, pack, stout build. |
| `cleric` | Blonde long hair, white robe, circlet, staff with a blue gem, gold sash, blush. |
| `scholar` | White short hair, purple robe, goatee, glasses, book. |
| `dancer` | Tan skin, black ponytail, red dancer outfit, circlet, sashes, gold boots. |
| `hunter` | Blonde, brown tunic, green hood and short cape, bow, quiver, gloves. |
| `villager` | Brown short hair, cream tunic, blue-grey trousers (the default). |
| `farmer` | Tan skin, overalls, wide thatch hat with a red band. |
| `elder` | Bald, white full beard, robe, cane, red sash, elder build. |
| `child` | Blonde ponytail, coral tunic, child build, blush. |
| `guard` | Blue tabard, helmet, spear, pauldrons, gloves. |
| `innkeeper` | Brown bun, rust dress, cream apron. |
| `bard` | Blonde, blue tunic, red short cape, red cap with a gold band and white feather, lute. |

The level format lists the same 14 names as `CHARACTER_PRESET_NAMES`
([OBJECT_CATALOG.md](../../specs/OBJECT_CATALOG.md)).

### 5.3 `createCreatureSheet(kind, spec = {})`

Same row order and animation names as characters (`idle_*`, `walk_*`, `run_*`), anchor
`[0.5, 0]` with the feet 1 px above the frame bottom. Unknown kinds (an `Object.prototype` name
included) fall back to `cat`. The result has no `spec` field.

| Kind | Frame | idle / walk / run fps | Default colours (override keys) | Motion |
| --- | --- | --- | --- | --- |
| `cat` | 24×16 | 2 / 9 / 14 | `fur #d9822b`, `fur2`, `fur3`, `eyes`, `nose` | Tabby, tail sway, blink idle |
| `dog` | 28×20 | 3 / 9 / 14 | `fur #a8703e`, `fur2`, `fur3`, `eyes`, `nose` | Tail wag |
| `chicken` | 18×16 | 3 / 8 / 12 | `fur #f4efe6`, `fur2`, `fur3`, `eyes`, `beak`, `comb` | Pecking idle |
| `bird` | 16×16 | 2.5 / 8 / 12 | `fur #8a6040`, `fur2`, `fur3`, `eyes`, `beak` | Hop cycle |

**Cost:** about 3–5 ms of CPU per character sheet, once. Cache and share sheets for identical
specs. The demo keeps a `sheetCache` per level and shares one sheet per critter kind.

### 5.4 Combat sheets

`createCharacterSheet(spec, { combat: true })` (combat levels only, [COMBAT.md §10.2](../../contracts/COMBAT.md#102-character-combat-sheet-characterspritesjs-sprites))
returns a separate 18-column sheet, 576 × 128, texture `character:<preset>:combat`:

- Columns 0–5 are the plain sheet's pixels, copied byte for byte (the combat sandbox compares
  them). Columns 6–17 are `COMBAT_POSE_NAMES`: `wind, slash, follow, backhand, thrust, spin,
  cast, aim, hurt, tuck, roll, down`.
- The result also has `poses` (pose name → column: `idle0 … walk3` = 0–5, the combat poses
  6–17) and, per direction, the one-shot animations `attack1 [wind, slash, follow]`,
  `attack2 [backhand, follow]`, `attack3 [wind, thrust]`, `spin`, `cast`, `aim`, `hurt`,
  `dodge [tuck, roll, tuck]`, `down` (12 fps, `loop: false`; for sandboxes — the game shows the
  poses with `setFrame`). Without the option nothing changes (6 columns, same name, no `poses`).
- **How they are drawn.** The combat poses are ordinary `POSES`-style entries with an `act`
  (plus `phase` and their own `lag` secondary motion); every drawing branch that differs from the
  plain poses keys on `pose.act`, so the plain sheets stay unchanged (86 canvas hashes in
  `sandbox/sprite_art.hashes.json`). A table (`ACTS`, with `BOW_ACTS` / `STAFF_ACTS` overrides)
  gives, per act and view, the hand positions of the weapon (right) and off (left) arm relative
  to their shoulders, the weapon direction, the layer each arm is drawn in (`behind` the body,
  `under` the head, `over` everything), an upper-body lean (`p.ox` / `p.oy`, reset after the
  frame; the legs stay planted) and the stance. The child build scales the offsets (0.75 × /
  0.6 ×) or uses explicit `hc` child offsets: the archer draws at chest height (`BOW_ACTS.aim` —
  off to the screen right in the front view, tipped a little down from the side), so the string
  no longer crosses its face (it aimed at eye level before 2026-09-28, KNOWN_ISSUES COMBAT-08).
- **Weapons in hand.** The sheathed sword leaves its scabbard empty; the slung bow moves into the
  hand. The drawn sword (5 px blade, 4 on the child build; ≤ 8 px pommel to tip) has a pommel, a cross-guard and a
  bright blade; the staff (8 px, 6 ahead of the grip) carries its gem at the pointing end; the bow is drawn with a nocked
  arrow and the string pulled to the right hand (`aim`), relaxed after the shot (`follow`). The
  right hand holds the weapon — the far hand facing left, the near hand in the mirrored `right`
  row (the pole's far / near swap), so the mirror never moves the weapon to the wrong hand. The
  player's `aim` raises a green healing draught to the mouth.
- **Special poses.** `hurt` and `down` use shut eyes and an open mouth; `tuck` is a crouch
  (`bob` 4); `roll` (`drawRoll`, redrawn 2026-09-28, KNOWN_ISSUES COMBAT-08) is a curled
  traveller — side view: the big head leading with the face turned down, the cloaked back arched
  behind it, shins and boots underneath with the hands on the shins, the hem flaring with its
  lining, the weapon along the back; front view: the ducked crown with the boots over the top and
  the arms at the sides; back view: the hair cap drawn after the cloaked back, outlined and one
  shade darker than the cloak's lit tan, with ears when bare-headed, over the seat and the boot
  soles (it used to be a plain ball that the brown cloak and hair blended into); `down` is the
  standing layout rotated 90° clockwise onto the ground (the head points backward; light from the
  left becomes light from above).
- **Margins.** Every combat column keeps a 1 px transparent border (weapons stop 2 px from the
  frame edge, lean included).

New optional spec fields (absent on every existing spec, so existing sheets are unchanged):

| Field | Effect |
| --- | --- |
| `ears: 'pointed'` | Long goblin ears on both sides of the head (down / up views), swept back in profile. Hidden under hoods and helmets. |
| `face: 'fierce'` | Slanted brows over bright eyes, a nose shadow, a wide grin with one fang. |
| `gear.beads` | Bead necklace with a tooth pendant (`true` = bone colour, or a colour). |
| `gear.gemGlow` | The staff gem is painted as glow texels (alpha 204). |
| `gear.bladeGlow` | The drawn sword's blade (material `BLADE`, the metal's ramp) is painted as glow texels; the swordmaster's look lights it (`sprite.setGlow`). Aldric's spec in `campaign.json` sets it (2026-10-21). |
| `gear.crestGlow` | The tower shield's crest (material `CREST`, the gold's ramp; the boss stays plain gold) is painted as glow texels; the greatshield's look lights it. Brannoc's villager spec sets it (2026-10-21). |
| `feather` with `hat: 'hood'` | A tuft of three feathers tucked into the hood (the feather was ignored on hoods before). |

**The party classes' weapons in the combat poses** (2026-10-15). The holy staff and the ice staff
take the staff's grips (`STAFF_ACTS`) and draw their own heads at the pointing end (the sun disc
round a glowing core, the crystal along the staff). The greatshield has its own act table,
`SHIELD_ACTS` (merged after `STAFF_ACTS`, before `BOW_ACTS`): the tower shield on the off hand,
braced before the body (thrust at the foe in `thrust`, raised in `cast`), face on in the front view,
its back in the back view, edge-on in the side views (`shieldFace`, `shieldBack`, `shieldEdge`); the
flanged mace in the weapon hand, raised behind the head in `backhand`; no flask in the shield hand.
In the plain poses the shield hangs on the left arm and the mace from the right hand. The new
materials are drawn only for these weapons, so every other sheet keeps its pixels and hash.

`_painterKit` exports the internal building blocks for `MonsterSprites.js`: `Painter`,
`resolvePainter`, `T`, `M` (material ids, now with `GEL 35, BONE 36, GLOW 37, STONE 38,
WING 39` and, for the party classes' weapons, `GILT 40` (the holy staff's gilded shaft), `HOLY 41`
and `ICE 42` (the sun and the crystal, glow texels), `SHIELD 43` (the shield's field, `gear.shield`),
and since 2026-10-21 `BLADE 44` (the drawn sword's blade: the metal's ramp, glow texels with
`gear.bladeGlow`) and `CREST 45` (the tower shield's crest: the gold's ramp, glow texels with
`gear.crestGlow`); `MAT_COUNT` 46 — without those flags both materials paint the ramps they replaced,
so every other sheet keeps its pixels: `sprite_art` 86 hashes, `party.vq.sheets` 218), `CRE_L`, `blob`, `quadGait`, `quadLeg`, `tailChain`, `rampForKind`, `finishTexture`,
`buildAnimations`, `POSES`, `lagOf`, plus `glowTexel`, `GLOW_ALPHA` (204), `OUTLINE`, `ERASE`.
Not a stable public API. `FestivalPoses.js` builds on the combat sheet itself (§5.7).

### 5.5 Enemy sheets (`createEnemySheet`)

`createEnemySheet(kind)` in [`MonsterSprites.js`](../../../src/engine/pixel/MonsterSprites.js)
([COMBAT.md §10.3](../../contracts/COMBAT.md#103-enemy-sheets-monsterspritesjs-sprites)) returns the
SpriteSheet shape plus `{ kind, poses, spriteOptions }` for the 15 `ENEMY_SHEET_KINDS`; an unknown
kind throws (for the type check `kind` and `ENEMY_SHEET_KINDS` are `EnemySheetKind`, the union of the
fifteen names written out by hand — a new enemy kind is added to it, to `ENEMY_SHEET_KINDS` and to
`EnemyKind` in `combat/defs.js`). Callers cache one sheet per kind. Rows are `DIRECTIONS` (a laid-out sheet's: its strips, below) with a real
(mirror-painted) `right` row, so `setFrame(col, row)` never flips; every sheet has `idle_<d>`
(2.5 fps; the bat and the ember imp: move0–3 at 10 fps; a kind's `idle` may name its own poses and
rate), `walk_<d>` (8 fps) and `run_<d>` (13 fps). `spriteOptions` holds only Sprite3D option keys and
is spread into the sprite options by the game. Texture names are `enemy:<kind>`. A sheet is at most
4096 px wide (`MAX_SHEET_PX`, WebGL 2's guaranteed texture size; a wider one throws).

**The kind registry** (2026-10-15). A kind is a `KINDS` entry, a `MonsterKind`: frame size `fw` ×
`fh`, the column pose names (COMMON first: `idle0`/`idle1`, `move0`–`move3`, `windup`, `attack`,
`hurt`, `dead` — a pose a brain names that the sheet lacks shows `idle0`), `aliases` (one column
serving several names), `spriteOptions`, and either `humanoid` (a character spec painted with
`{ combat: true }`) or `draw(p, view, key, f)` with `ramps()` (`makeRamps`), an optional `idle`
animation and an optional `layout`. The eight kinds of COMBAT.md §10 are written in
`MonsterSprites.js`; each of *Vanquish the Evil Dragon*'s seven is its package's module,
[`src/engine/pixel/monsters/<kind>.js`](../../../src/engine/pixel/monsters/), exporting
`<kind>(kit) → MonsterKind`. A module imports nothing of `MonsterSprites.js` at run time: it gets
`MONSTER_KIT` — `M`, the column lists (`COMMON`, `HUMANOID`, `HUMANOID_MOVE`, `COMBAT_POSE_NAMES`),
`OUTLINE`, the ramp makers (`makeRamps`, `ramp5`, `glowRamp`, `eyeRamp`, `rampForKind`, `glowTexel`)
and the shape painters (`blob`, `fillPoly`, `inPoly`, `thickLine`, `rock`, `crack`, `shear`,
`quadGait`, `quadLeg`, `tailChain`, `hash2`). Painting stays RNG-free. The new modules, like the
sheet module itself, are in `COMBAT_PURE` (`vite.config.js`): a peaceful level's chunk holds none.

**Laid-out sheets** (`MonsterKind.layout`, the dragon). A kind with more poses than one row of
4096 px holds, or with views for only some poses, gives a `layout` `{ perRow, strips }`: each strip
(`{ dir: 'left' | 'right' | 'down' | 'up', poses? }`; `left` paints the side view, `right` the side
view mirrored, `down` the front view, `up` the back view) is wrapped into rows of at most `perRow`
cells, the strips one after the other. A pose shown in `left` and `right` is painted once. The sheet
then also has `cells` (direction → pose name, aliases included → `{ col, row }`) and
`cell(name, dir)`, which answers a direction without a strip, or a pose its strip lacks, with the
`left` strip's cell (an unknown pose: `idle0`'s); `poses` maps each name to its `left` cell's column
only, so a brain shows a laid-out sheet through `cell` and `sprite.setFrame(col, row)`. The
animations (`idle_<d>`, `walk_<d>`, `run_<d>`) are built from `cell()` per direction.

| Kind | Sheet | Columns | Look |
| --- | --- | --- | --- |
| `slime` | 20×16 × 11 | idle0/1, move0–3 (crouch, launch, airborne, fall), windup (squash), attack (stretched leap), hurt, dead (splat), land | Translucent teal gel (`GEL` mid-tone `#3fb6a8`): denser core, light through the gel above the contact row, bright upper-left rim and specular, a moss tuft and a leaf sprout. `blobSize [0.9, 0.45]`. |
| `goblin` | 32×32 × 18 | the combat character sheet; `move0–3 = walk0–3`, `windup = wind`, `attack = slash`, `attack2 = backhand`, `dead = down` | Child build, skin `#7aa84a`, pointed ears, fierce face, bald, open dark-leather vest over the bare chest and arms, tan loincloth, bare feet, sword. |
| `archer` | 32×32 × 18 | `windup = aim`, `attack = follow`, `shove = thrust`, `dead = down` | Green skin, leather hood, tunic, quiver, bow. |
| `shaman` | 32×32 × 18 | `windup = cast`, `attack = aim`, `blink = tuck`, `dead = down` | Green skin, plum hood with a feather tuft, robe, bone beads, staff with a green gem painted as glow texels. |
| `bat` | 20×20 × 10 | idle0/1, move0–3 (wings up, mid, down, mid), windup (wings high, eyes wide), attack (swept back), hurt, dead | Charcoal body and bones, ember-orange membranes lit along the bones, glow-texel eyes, fangs. The side view (redrawn 2026-09-28) has both wings behind a bigger, whole body — the far wing darker — a tall ear, an outlined head and a 2-px glowing eye. `castShadow: false`, `blobSize [0.7, 0.35]`. |
| `boar` | 32×24 × 13 | common, charge0 / charge1 (gallop extended / gathered), stun | Shoulder hump, bristle ridge and strokes, bone tusks, iron-plated forehead, red eyes, curly tail; `quadGait` legs. `blobSize [1.6, 0.7]`. |
| `dummy` | 16×24 × 11 | common (move = idle), hurt (tilt left), hurt2 (tilt right), dead (= hurt) | Straw body bound with rope on a post, a red / white target, a burlap head with stitched eyes, crossbar arms. `blobSize [0.7, 0.35]`. |
| `golem` | 64×64 × 17 (1088 × 256) | idle0/1, move0–3, windup (= slamWind), attack (= slam), hurt, dead, slamWind, slam, sweepWind, sweep, throw, roar, kneel | Basalt built from chiselled rock chunks (`rock()`: jagged star polygons with a flat face and light-facing bevels), magma cracks, core, eyes and cinder crown as glow texels, a rubble pile when dead. `blobSize [2.6, 1.2]`. |
| `drakeborn` | 76×72 × 18 | common (`cleave` = attack, `cleaveWind` = windup), cleave2, follow, goreWind, gore0/1, slamWind, slam, roar | The Drakeborn Ravager: a hunched crimson-black dragonkin, ochre belly scutes, ivory horns, ember eyes, bone armour, a sawback greatcleaver, a spined tail. ≈ 2.6 u tall. `blobSize [2.0, 0.9]`. |
| `ashhound` | 64×48 × 20 | common (`bite` = attack, `biteWind` = windup), idle2, crouch, leap, land, breathWind, breath0/1, claw0/1, howl; idle over idle0–2 at 6 fps | The Ashen Hellhound: charcoal hide split by magma cracks, a mane of flame, ember eyes, bone spurs, a flame-tipped tail (glow texels). `blobSize [1.9, 0.75]`. |
| `wyrmcaller` | 56×56 × 14 | common (`cast` = attack, `castWind` = windup), idle2, channel, blink, throw; idle over idle0–2 at 5 fps | The Wyrmcult Pyromancer: a hooded ember-crimson robe, a bone dragon-skull mask, a talisman sash, a staff whose claw grips a burning orb. ≈ 2.1 u. `blobSize [1.0, 0.5]`. |
| `kobold` | 24×24 × 14 | common, lungeWind, lunge, guard, guard2 | The Scalekin Skirmisher: a small slate-teal lizard with a red crest, a bronze-tipped spear and a hide shield. ≈ 0.9 u. `blobSize [0.75, 0.38]`. |
| `whelp` | 32×24 × 12 | common (move0–3: one hop), spitWind, spit | The Ashwing Whelp: an ash-black hatchling with ember belly plates and wings; the throat, eyes and fire are glow texels. ≈ 1 u. `blobSize [1.05, 0.5]`. |
| `emberimp` | 24×24 × 12 | common (move0–3: the wing beat; idle plays it at 10 fps), flare, dive | The Ember Imp, a flier: pot-bellied, horned, a flame for hair, bat wings; fire, eyes and belly cracks glow. `castShadow: false`, `blobSize [0.6, 0.3]`. |
| `dragon` | 192×176, laid out: 21 cells × 9 rows (4032 × 1584) | 54 poses (`DRAGON_COLUMNS`: idle0–3, walk0–5, hover0–5, land0–3, roar0–2, bite0–2, claw0–2, tail0–3, breath0–3, takeoff0–2, dive0/1, hurt, stagger0/1, death0–4, gust0/1, stomp0/1; aliases `kneel` = idle0, `dead` = death4, `move0–3` = walk0/1/3/4) in three strips — the side view facing left, mirrored for right, the front view (`DRAGON_FRONT`) | Vorthrax, the Ashen Tyrant (≈ 12 u wingspan): one parametric 3D rig (tapered tubes, an S-curved neck, a hinged jaw, IK legs, wings of finger bones and membrane) posed, projected and rasterised with per-pixel normals, a golden-hour rim and the lava's bounce from below; eyes, ember cracks, maw and throat glow. Idle over idle0–3 at 3 fps. `blobSize [7, 3]`. |

The seven new kinds' frames are larger than [DRAGON_CAMPAIGN.md](../../contracts/DRAGON_CAMPAIGN.md)
§5.3 planned (room for raised weapons, a rearing hound, the dragon's raised wings); their headers
say why. Their checks are their packages' (`sprite_art.combat.json` keeps to the first eight).

**Registered kinds** (2026-10-22, *The Bells of Evermere*'s lazy enemy pack,
[COMBAT.md §30](../../contracts/COMBAT.md#30-the-bells-of-evermere)). `registerMonsterKind(kind,
recipe)` adds a kind to `KINDS` at run time — a `MonsterKind` (a painter: `draw` + `ramps`, laid
out in strips with a `layout` or not; or a `humanoid` spec) or a factory `(kit) => MonsterKind` called with `MONSTER_KIT` (now
exported) —, checked for `fw`, `fh`, `columns`, `aliases`, `spriteOptions`; a kind defined twice
throws, so the base kinds' sheets never change. `monsterKind(kind)` hands a pack a recipe to borrow
(its painter, columns and aliases with its own ramps). The pack's modules register at the start of
`CombatSystem.load`, before the sheets are made; a page without the pack has none of these kinds
(`ENEMY_SHEET_KINDS` lists only the base fifteen, `EnemySheetKind` names all twenty-four). The
painters are under `monsters/` like the others, one per kind, owned by their packages:

| Kind | Frame (sheet) | Look |
| --- | --- | --- |
| `hushguard` | 72 × 60, 48 columns (3456 × 240) | Empty belfry armour full of frost: blued iron `#505c7a` (`#2a3040` before 2026-10-28: a value step in its iron, darker plates, tabard and shield field so the plates read at night, KNOWN_ISSUES EVM-05; Tin's greathelm is its data's `#3d4760`), rime on the upper edges, an ice crest, cyan eyes in a T-slit, a slate tabard with a brass bell; two variants on one sheet — sword and shield, and the halberd's columns (`HALBERD_PREFIX` `h_`, about 40 % of a group: the brain shows them through a view of the sheet); the frost core glows only in `hurt`, `reel` and `seal`. |
| `frostwolf` | 56 × 34 (952 × 136) | A lean winter wolf in pale frost fur (`#dfe8f4` / `#b4c4dc` / `#7d8fbe`) with a darker slate dorsal stripe (a value lighter since 2026-10-28, EVM-05), rime along the ruff, ice-blue eyes (glow texels) — pale since review EV-46 (the contract's slate `#3b4a6b` wolf went near-black at night). |
| `rimecrow` | 40 × 31 (480 × 124) | A dark slate-violet crow (`#584e72`, its darkest tone `#38324a`; near-black `#1a1620` before 2026-10-28, EVM-05; a violet sheen) with rime on its wings' leading edges and crown, pale ice eyes; a flier drawn at its hover. |
| `cantor` | 40 × 44 (560 × 176) | The Hush Cantor: a hooded slate-violet robe (`#5e5688`, its darkest tone `#383252`; `#2e2a44` before 2026-10-28, EVM-05) with a stole of rime, two cyan eyes in the hood's shadow, a pale bronze handbell; `raise`, `ring0` / `ring1`, `step`. |
| `rimehart` | 128 × 128, laid out (4096 × 896) | Rimehart, the Stag of the Waking Wood: 60 poses (66 names with the six aliases) in side, front and back strips (`RIMEHART_COLUMNS` 60, `RIMEHART_FRONT` 42, `RIMEHART_BACK` 15); phase 2's ice crystals on the antlers as `<pose>X` columns; the release's shell, rise and shake. |
| `mawkin` | 128 × 128, laid out (3712 × 512) | The Harvest Mawkin, ≈ 5 u: a straw effigy on a pole with a hessian head, stitched eyes glowing frost-cyan, a floppy felt hat and Osmund's coat (the chapter's clue); 29 poses (35 names with the six aliases; `MAWKIN_COLUMNS`, every one in front too, 18 from the back: `MAWKIN_BACK`). |
| `gullet` | 96 × 96 | Old Gullet's head (dark violet-navy, pale glowing eyes); exports `armKit` and `gulletRamps` for its arms. |
| `tentacle` | 160 × 96 | Old Gullet's arms — an add-only kind (not in `ENEMY_KINDS`: no `Owners.js` entry, no generator coverage). |
| `hushedking` | 64 × 64, 19 × 4 (1216 × 256) | The Hushed King, Osmund under a crown of frost: a rig per pose in body space projected into the front, back and side views and painted from shaded capsules, ellipses and polygons, a cold rim on the cloak; his own five-spike crown (glow texels; the sheet does not use the cast's `crown` hat), white hair and beard like the villager `osmund`, a black-ice hammer; poses `pealWind`, `peal`, `plant`, `leap*`, `slam`, `sweep*`, `raise`, `hum`, `kneel`, `crownBreak`, `kneelBare`. |

Sizes are the packages' measurements; every sheet is within `MAX_SHEET_PX` and painted RNG-free.

- **Glow texels** use alpha exactly 204 (`GLOW` material in the monster ramps, `gear.gemGlow` on
  characters; the holy staff's sun and the ice staff's crystal, `HOLY` / `ICE`; with
  `gear.bladeGlow` / `gear.crestGlow` the sword's blade and the shield's crest, `BLADE` / `CREST`);
  every other texel is 0 or 255 (checked). With a `combatFx` sprite, `setGlow`
  lights exactly them ([sprite.md §2.7](sprite.md#27-combat-flash-glow-and-highlight-combatfx)); a plain
  sprite shows them as ordinary opaque texels.
- **Value contrast.** For slime, goblin and bat the combat sandbox reports the contrast ratio
  `(L1 + 0.05) / (L2 + 0.05)` (sRGB relative luminance) between the sheet's **mid-tone average**
  and the average of the `g` / `G` grass top textures (`grass`, `grass_dark`: L 0.142). The
  mid-tone average is the mean colour of the 40th–60th luminance percentile of the sheet's opaque,
  non-outline texels (a robust median that ignores rims, eye whites and deep shadows). Current:
  slime 2.11, goblin 1.72, bat 2.69 (each must be ≥ 1.6).
- **Cost.** The 8 sheets of COMBAT.md §10 plus the player combat sheet paint in ≈ 50–90 ms (budget 120 ms; the
  golem is ≈ 25 ms of it), once at load. Painting is RNG-free.

### 5.6 FX atlas (`createFxAtlas`)

`createFxAtlas()` in [`FxSprites.js`](../../../src/engine/pixel/FxSprites.js)
([COMBAT.md §10.4](../../contracts/COMBAT.md#104-fx-atlas-fxspritesjs-sprites)) → `{ texture, canvas,
frames }`, one 1024 × 1024 NEAREST / sRGB / clamp-to-edge texture for `FxQuads` (512 × 512 until
2026-10-15). `BASE_FX_FRAMES` lists the 19 frames of COMBAT.md §10.4 (`slash, slashBig, spin,
thrust, impact, crit, dust, arrow, emberBolt, boulder, coin, heart, mana, draught, upgrade, core,
stun, pillar, wallFlame`) with `{ w, h, n, fps }`; `FX_FRAMES` is those and the 54 frames of
*Vanquish the Evil Dragon*'s packages (73 in all; 58 until the ice mage's look, 2026-10-19, 65 until
the swordmaster's, 2026-10-21). `frames[name].rects` holds one `[u0, v0, u1, v1]`
per animation frame (three's default flipY: `v0` = the frame's bottom edge, `v1` its top edge).
Frames are shelf-packed (tallest first, then by name) with a 1 px transparent gutter. The layout
holds still as packages change (an `FxQuads` dither fade is phased in atlas texels): a frame added
to a layout in use says `late: true` in its spec and packs after every other frame, and a retired
frame leaves its cells empty under its old name in its module's optional `RESERVED`
(`{ [name]: { w, h, n } }`: packed, never painted, not a frame). The ice mage's ten `partyIce*`
frames are `late`; `partyFx.RESERVED` keeps the cells of her retired `partyFrostFloor`,
`partyIceSpike` and `partyFrostLance` (2026-10-19): every older frame keeps its cell.
`fxAtlasLayout()` returns each frame's cell positions (pure, no canvas: tests compare it between
versions).

**Generations** *(2026-10-21)*. `late` is a generation, `late?: boolean | number` (`true` = 1, the
first batch; the next says 2, and so on; a frame without it is generation 0): the packer sorts by
generation, then tallest first, then by name, so a batch packs after every frame of a lower one and
none of those moves. A `RESERVED` entry keeps its frame's `late` (`{ [name]: { w, h, n, late? } }`),
so a frame retired from a later batch holds its own cells too. `fxAtlasLayout()` was byte-identical
before and after the change. Generation 1 is the ice mage's ten `partyIce*` frames; generation 2 the
swordmaster's eight (below), frozen once they landed — the next batch says `late: 3`.

**Registered modules: generation 3** *(2026-10-22, The Bells of Evermere)*. A module registered at
run time — `registerFxModule(mod)`, the same `{ FRAMES, paint, RESERVED? }` shape — packs after
every shipped frame, so the base region and generations 0–2 stay byte for byte: every frame and
reserved cell it brings must say `late` ≥ 3 (`PACK_LATE`), and a name already in the atlas (base,
module or reserved) throws. `FX_FRAMES` is no longer frozen: it gains the module's frames as it
registers. Registration happens before the combat builds its atlas (at the start of
`CombatSystem.load`: the enemy pack's modules through the pack API, the bellwarden's through
`registerBellFrames(COMBAT_PACK_API)` only where the player's kit is hers), so an atlas on a page
without them holds none of their cells, and nothing is painted into an atlas already built. All of
*The Bells of Evermere*'s are generation 3:

| Module | Registered by | Frames |
| --- | --- | --- |
| `fx/evCoreFx.js` | the pack's core part (`packs/evermere/core.js`) | `evIceWall` (the boss gate's shard clusters) |
| `fx/evFoesFx.js` | the foes (`packs/evermere/hushguard.js`) | `evArc`, `evCore`, `evSeal`, `evWard`, `evShard`, `evBreath`, `evRing`, `evBite` |
| `fx/evGuardFx.js` | the guardians (`packs/evermere/rimehart.js`) | `evgFrostBurst`, `evgIcePatch`, `evgStalk`, `evgCrow`, `evgGust`, `evgReap` |
| `fx/evGulletFx.js` | Old Gullet (`packs/evermere/gullet.js`) | `gulletPool`, `gulletPoolS`, `gulletRim`, `gulletRimS`, `gulletCrack`, `gulletShard`, `gulletBurst`, `gulletShadow`, `gulletGlint`, `gulletFoam` |
| `fx/evKingFx.js` | the Hushed King (`packs/evermere/hushedking.js`) | `evkBell`, `evkBellDrop`, `evkRing`, `evkPeal`, `evkWave`, `evkWarm`, `evkSpike`, `evkBurst` |
| `BellwardenFx.js` `FRAMES` (in `src/game/combat/`) | the bellwarden's look | `bellArc`, `bellRingS`, `bellPeal`, `hammerArc`, `hammerCrack`, `bellMark`, `bellNote`, `bellWave` |

Two modules of one generation pack together by height and name, so on a page with both the
bellwarden's frames and the pack's the bellwarden's cells differ from a page with hers alone —
harmless: each atlas is built once per page from what was registered before it.

- **The base region.** The base frames fill the atlas's top-left 512 × 512 exactly as the old
  512² atlas held them — the same layout, byte for byte. `sprite_art.combat.json` checks it: the
  FNV-1a of that region must equal `FX_ATLAS_BASE_HASH` (`58faf4d5`, in `sandbox/sprite_art.js`),
  the hash of the whole old atlas.
- **The packages' frames** are packed into the right half of the top 512 rows, then the bottom 512
  rows; `createFxAtlas` throws when they do not fit. Each package has a module under
  [`src/engine/pixel/fx/`](../../../src/engine/pixel/fx/) exporting `FRAMES` (its frames, names
  prefixed by the package and unique across the atlas: a name defined twice throws at import) and
  `paint(name, pen, i, kit)` (frame `i` with the frame pen — `set(x, y, v)` a grey level at 255
  alpha, `get`, `lum`, `max`, `rim(v)`, `w`, `h`, clipped to the frame — and `FX_KIT`: the grey
  levels `W L MID D S R`, `arc`, `stamp`):

  | Module | Frames |
  | --- | --- |
  | `heroFx.js` (the swordmaster) | `heroGale`, `heroBlade`, `heroCyclone`, `heroWave`, `heroSword`, `heroSigil`, `heroCrack`; generation 2 (`late: 2`, 2026-10-21, the swordmaster's look, src/game/combat/SwordmasterFx.js; ≈ 39 k texels): `heroGaleLit`, `heroThrustLit` (the base `thrust`'s), `heroWaveLit` (the lit layers of two-quad effects: only the texels that catch the light, drawn over the body in a brighter tint of its hue), `heroFangCrest` / `heroFangCrestLit` (Dragonfang Wave's crest of fangs, three loop frames and a collapse), `heroCut` (a slash across a foe Tempest Edge struck), `heroBite` (two fang slashes crossing on a foe the wave bit), `heroRunes` (a plate of three runes on Skyfall's sigil band: 0 engraved, 1 lit). `heroBlade` and `heroSword` are no longer drawn — the look's swords are 3D (`SpectralBlades`, fx.md §9.7) — but stay painted in their cells |
  | `partyFx.js` (cleric, ice mage, greatshield) | `partyGlyphHoly`, `partyGlyphFrost`, `partyGlyphWard`, `partyRing`, `partyCrack`, `partySwirl`, `partyPillar`, `partyDome`, `partySunburst`, `partyRockSpike`, `partyWardRing`, `partyHolyOrb`; the ice mage's look (src/game/party/IceSpellFx.js): `partyIceLance` / `partyIceLanceLit`, `partyIceShard` / `partyIceShardLit`, `partyIceShell` / `partyIceShellLit` (a body and its lit layer: the hue shifts inside one effect), `partyIceFlake`, `partyIceMist`, `partyIceGlow`, `partyIceBokeh`. Since 2026-10-21 `partyDome` and `partyRockSpike` are no longer drawn (the greatshield's look draws a 3D dome and stone spikes: fx.md §9.8, §9.9) but stay painted in their cells |
  | `dragonFx.js` (the sky dragon, Vorthrax) | `dragonFireball`, `dragonBlast`, `dragonRing`, `dragonScorch`, `dragonEmbers` |
  | `bruteFx.js` (drakeborn, ashhound, wyrmcaller) | `bruteCleave`, `bruteQuake`, `bruteBreath`, `bruteFireball`, `brutePillar`, `bruteSigil`, `bruteFlames`, `bruteBite`, `bruteClaw` |
  | `swarmFx.js` (kobold, whelp, ember imp) | `swarmOrb`, `swarmSpit`, `swarmBurst` |

  The modules are in `COMBAT_PURE` (`vite.config.js`), like `FxSprites.js`.

The 512² atlas painted in ≈ 8 ms; the 1024² one paints the 54 frames more (not re-measured for this
page).

- Painted in **grey levels** with binary alpha, white-hot cores and mid / dark greys for form, so
  the instance colour tints them. Pickups and the boulder carry a dark rim to read over any
  ground.
- **Orientation:** `arrow` and `thrust` point along **+U** (texture right); `slash` / `slashBig`
  bulge toward **+V** (texture top, the flat quad's forward axis) and sweep from the right to the
  left over their four frames (a reversed playback sweeps back); the `spin` ring's bright head
  circles once over its frames; `stun` stars orbit on an ellipse; `pillar` sparkles rise.

### 5.7 The festival sheet (`createFestivalSheet`)

[`FestivalPoses.js`](../../../src/engine/pixel/FestivalPoses.js) (2026-10-15, the siege package of
the dragon campaign; [SIEGE_AND_FESTIVAL.md §6](../../design/SIEGE_AND_FESTIVAL.md#6-villagers))
gives a character the poses of a panicking village and a festival. `createFestivalSheet(spec)` takes
`createCharacterSheet`'s spec (an object or a preset name) and returns the same sheet shape, 15
columns × 4 rows of 32 × 32 (480 × 128), texture `character:<preset>:festival`:

- Columns 0–5 are the plain sheet's pixels, copied byte for byte (idle, walk and run play as
  before); columns 6–14 are `FESTIVAL_POSE_NAMES`: `cower`, `cheer0`, `cheer1`, `dance0`–`dance3`,
  `kneel`, `bow`.
- `poses` maps every column's name to its column. The animations are the plain ones plus, per
  direction, `cheer_<d>` (2 frames, 4 fps: a jump with both arms up), `dance_<d>` (4 frames, 5 fps)
  and the held `cower_<d>`, `kneel_<d>`, `bow_<d>`.
- The poses are composed, per view, from whole frames of the character's own combat sheet
  (`RECIPES`: `cast` for the cheer, `spin` / `cast` / `wind` / `follow` for the dance, `tuck` for
  cower; a hop is the frame lifted, a bow the head and shoulders lowered, a kneel the legs folded),
  so they have the same outlines, ramps and light as every villager.
- **Opt-in.** Only a character that needs a pose gets one: a villager of the `panic`, `dance`,
  `cheer` or `cower` behaviour or one a story poses (`Npc.js`), the player and a party member a
  story poses on a peaceful level (`Player.js`, `PartyMember.js`). Every other sheet, and the
  plain sheets' hashes, are untouched; `sandbox/siege.html?mode=sheets` compares the plain columns
  for every preset.

---

## 6. PropSprites

```js
const flame = createPropSprite('torch_flame');               // animated strip
const tuft  = createPropSprite('grass_tuft', { seed: 42 });  // seed varies the layout
```

Result: `{ texture, canvas, width, height, pixelsPerUnit: 16, anchor: [0.5, 0], frames?, fps?,
frameWidth, frameHeight, sheetWidth, columns, rows: 1, animations, kind, dispose() }`.

- **`width` / `height` are ONE frame in pixels** (world size = px / 16). Animated kinds are a
  horizontal strip `width × frames` wide (`sheetWidth`). Never use `width` as the strip width.
- The result **is also a valid one-row SpriteSheet**. Animated kinds have a looping `idle` over
  all frames at the kind's fps, so `new Sprite3D(createPropSprite('campfire'))` animates by
  itself ([sprite.md](sprite.md)). Static kinds have `animations: {}`.
- **Textures** (`prop:<kind>`): NEAREST, no mipmaps, SRGB, ClampToEdge. `smoke_puff` and
  `bokeh_soft` use `LinearFilter` so they stay soft.
- **Alpha:** plants have binary alpha, which suits `alphaTest` 0.5 and `Foliage`. The particle
  kinds (`sparkle`, `ember`, `dust`, `smoke_puff`, `bokeh_soft`) have soft alpha, so draw them
  with additive or alpha blending, not alpha test.
- **Seeds:** `opts.seed` is a number or string; the default is a hash of the kind. It varies
  `grass_tuft`, `grass_tall`, the four flowers, `bush`, `fern`, `reeds`, `campfire`,
  `torch_flame` and `smoke_puff`. `mushroom`, `rock_small`, `candle_flame`, `speech_bubble`,
  `exclamation`, `sparkle`, `leaf`, `petal`, `ember`, `dust` and `bokeh_soft` are fixed pixel art
  and ignore the seed (the JSDoc's "seed varies the procedural layout" applies only to the first
  group). An unknown kind **throws**.

| Kind | Frame px | Frames @ fps | Use |
| --- | --- | --- | --- |
| `grass_tuft` / `grass_tall` | 16×12 / 16×24 | | Foliage fields |
| `flower_red` / `flower_yellow` / `flower_white` / `flower_blue` | 13×15 / 12×12 / 14×14 / 12×14 | | Foliage fields |
| `bush` / `fern` / `reeds` | 24×18 / 20×16 / 14×26 | | Foliage fields |
| `mushroom` / `rock_small` | 13×11 / 14×9 | | Ground detail |
| `campfire` | 24×26 | 8 @ 10 | Animated fire |
| `torch_flame` | 10×16 | 6 @ 12 | Animated flame |
| `candle_flame` | 5×8 | 4 @ 9 | Animated flame |
| `speech_bubble` / `exclamation` | 17×15 / 6×15 | | Interaction icons |
| `sparkle` | 11×11 | | 4-point star glint |
| `leaf` / `petal` / `ember` / `dust` | 7×6 / 5×4 / 5×5 / 4×4 | | Particle sprites |
| `smoke_puff` | 24×24 (linear filter) | | Soft particle |
| `bokeh_soft` | 32×32 (linear filter) | | Soft round glow (fireflies, halos) |

Where they are used:

- The demo's ground detail ([`src/game/GroundDetail.js`](../../../src/game/GroundDetail.js))
  packs plant sprites into strips for `Foliage`.
- World flames (lamps, torches, campfire) are shader-based (`world/props/Flame.js`), not these
  strips. `Sprite3D` accepts animated prop sprites directly if you want a sprite flame.
- `Particles` builds its own internal textures ([fx.md](fx.md)).

### 6.1 Arid ground sprites (`ARID_SPRITE_KINDS`)

Nine more kinds (2026-10-15, the arid package; [ARID_LOOK.md §5](../../design/ARID_LOOK.md#5-ground-foliage)),
made by `createPropSprite` like any other (the plants vary with the seed; pebbles, cinders and bones
flip or shift). They are kept **out of `PROP_SPRITE_KINDS`**, whose sheets are the hashed baseline
of the existing art (`sandbox/sprite_art.hashes.json`), and are painted only when a level has arid
ground (GroundDetail's arid fields, `ARID_GROWTH` in [`src/game/GroundDetail.js`](../../../src/game/GroundDetail.js)).

| Kind | Frame px | Use |
| --- | --- | --- |
| `dry_tuft` / `dry_grass_tall` | 16×12 / 16×24 | Dry grass (`Foliage:arid-grass`) |
| `scrub` / `agave` / `thornbush` / `prickly_pear` | 20×14 / 22×16 / 22×16 / 18×20 | Sagebrush, an agave rosette, a thornbush, a prickly pear (`Foliage:arid-shrubs`) |
| `pebbles` / `cinders` / `bones` | 16×8 / 16×8 / 22×11 | Sandstone pebbles, black cinders (basalt and ash ground), a bleached horned skull with a bone (`Foliage:arid-clutter`) |

### 6.2 Season ground sprites (`SEASON_SPRITES`)

Twenty-eight more kinds (2026-10-22, *The Bells of Evermere*'s seasons package;
[SEASONS_LOOK.md §5](../../design/SEASONS_LOOK.md#5-ground-growth)) in
[`SeasonSprites.js`](../../../src/engine/pixel/SeasonSprites.js), painted with the prop sprites' kit
(`_spriteKit`) and seeded the same way. Like the arid ones they stay **out of
`PROP_SPRITE_KINDS`** (the hashed baseline): `props/SeasonTrees.js` registers `SEASON_SPRITES` with
`registerPropSprites` as the season kit loads, and `createPropSprite` then makes them like any other.

| Family (`SEASON_FAMILIES`) | Kinds |
| --- | --- |
| spring | `spring_tuft`, `spring_tall`, `daisy`, `pink_flower` (lilac-pink campion), `primrose`, `bluebell`, `petal_drift` |
| autumn | `autumn_tuft`, `autumn_tall`, `autumn_bush`, `bracken`, `chicory`, `leaf_pile`, `leaf_pile_gold` |
| coast (the limestone's `headland` family mixes them with `spring_tuft` and the library's accents) | `dune_grass`, `dune_tall`, `thrift`, `campion`, `shells` |
| winter | `winter_tuft`, `winter_tall`, `snow_shrub`, `snow_rock`, `twigs` |
| crops (`CROP_FIELDS`, not a family: `foliage.cropAreas`) | `wheat`, `wheat_ripe`, `stubble_tuft`, `sheaf` |

`SEASON_GROWTH` maps each season top to its family and growth (tufts, tall share, accent odds,
clutter), `SEASON_FAMILIES` gives each family its grass, accent and clutter strips (with a few of
the library's kinds: bush, fern, mushroom, rock_small), tints, reed chance and the growth of a
blocked `T` tile; `seasonFieldSteps` makes the families' fields and the crop fields (one field a
kind; `CROP_FIELDS`: wheat casts shadows, stubble not; `cropInstances` lays rows every 0.5 u with a
plant every 0.3 u on its own stream, seed + 9157, at most `CROP_BUDGET` 24 000 plants a level).
GroundDetail grows them like the arid ground (`growTile`), on a stream of its own (seed + 7351), and
reaches them through the season kit's `SEASON_LAND`.

### 6.3 Sky ground sprites (`SKY_SPRITE_KINDS`)

Eight more kinds (2026-10-29, the sky city's materials-and-light pass;
[SKY_CITY.md §13.3](../../contracts/SKY_CITY.md#133-the-interfaces-it-added)) in
[`world/sky/Plants.js`](../../../src/engine/world/sky/Plants.js): `sky_tuft`, `sky_tall`,
`sky_flower_red`, `sky_flower_yellow`, `sky_flower_white`, `sky_flower_blue`, `sky_bush`, `sky_fern`.
Each is the library's sprite (`grass_tuft`, `grass_tall`, `flower_*`, `bush`, `fern`) painted with
the kind's own seed, its greens and a poppy's red then swapped index by index for olive ramps and a
coral (the library's `PALETTE.grass`, `leaves`, `green` and `red` ramps and the outlines its painters
mix from their darkest tones); petals, straw and stones keep their colours. Like the arid and season
kinds they stay **out of `PROP_SPRITE_KINDS`** — the base sprites are untouched, so the hashed
baseline holds —: the sky kit's chunk registers them (`registerPropSprites`) as it runs. GroundDetail
grows them on a sky lawn top (`SKY_LAWN_TOPS`) with the meadow's own places and random draws, into
the fields `Foliage:sky-grass`, `Foliage:sky-flowers` and `Foliage:sky-shrubs` (with the library's
`mushroom` and `rock_small` in the shrubs' strip; the tufts tinted `#f2ecd2` / `#c8c0a0` instead of
the meadow's lime) — on Aurelis 551 tufts, 96 flowers and 15 shrubs.

---

## 7. Extension points

- **New world texture:** write a `genX(surf, ctx)` in `Textures.js` that paints colour + height
  (+ emissive), add a `DEFS` entry `{ px, gen, normalScale, alpha?, emissive?, wrap? }` and
  append the name to `TEXTURE_NAMES` (additive only). Check it in the atlas view and run
  `window.__tex.check()`. Prop-specific textures that don't belong in the shared library go in
  `PropTextureSet` ([world.md](world.md)).
- **New preset:** add an entry to `CHARACTER_PRESETS`. For it to be placeable in levels, also add
  it to `CHARACTER_PRESET_NAMES` in `src/engine/level/ObjectCatalog.js`.
- **New prop sprite:** write a builder, register it in `BUILDERS` and `PROP_SPRITE_KINDS`, and
  return through `finish(pc, kind, { frames, fps, smooth })`.
- **New hair, hat or beard:** templates live in the `HAIR`, `HATS` and `BEARDS` tables (per
  direction, as row strings with a legend).
- **New combat pose or weapon grip:** add an entry to `ACTS` (or `BOW_ACTS` / `STAFF_ACTS`) and
  key any new drawing branch on `pose.act` only; then run `sprite_art.combat.json`, which fails
  if any existing sheet's hash changes. After an *intended* change to the plain sheets, re-take
  the baseline with `?mode=hashes` and commit it with the change.
- **New enemy kind:** write `src/engine/pixel/monsters/<kind>.js` exporting `<kind>(kit) →
  MonsterKind` (frame size, columns, aliases, `spriteOptions`, ramps, painter; a `layout` when it
  needs more than one row of 4096 px), add it to `KINDS` and `ENEMY_SHEET_KINDS` in
  `MonsterSprites.js` and to `EnemySheetKind`; give it a check of its own (the combat sandbox's
  `verify()` covers the first eight). TASK_PLAYBOOKS §19 has the whole recipe.
- **New FX frame:** a package's frame goes into a module under `pixel/fx/` (`FRAMES` + `paint`,
  listed in `FX_MODULES`); the packer places it outside the base region and throws when the
  1024² atlas is full. A frame of COMBAT.md §10.4's set goes into `BASE_FX_FRAMES` and `PAINT` — it
  changes the base region, so the base-region hash in `sandbox/sprite_art.js` must be re-taken with
  it (the base must still fit 512²).
- **New on-demand texture set:** a module under `pixel/textures/` exporting `<set>(kit) →
  { [name]: TexDef }`, added to the loop that builds `DEFS` in `Textures.js`; keep its names out of
  `TEXTURE_NAMES` so no existing level paints more. A set only one kit's levels use is registered
  by that kit at run time instead (`registerTextureSet(set, NAMES)`, its names listed in
  `textures/names.js`, as the sky kit does with `textures/sky.js`), so no other page downloads it.
- **New arid ground sprite:** a builder registered in `BUILDERS` and `ARID_SPRITE_KINDS` (never
  `PROP_SPRITE_KINDS`, whose sheets are hashed). A season one goes into `SEASON_SPRITES`
  (`SeasonSprites.js`), registered by the season kit.
- **A campaign's enemy kind in a lazy pack** (2026-10-22): its painter under `monsters/<kind>.js`
  exporting `<kind>(kit) → MonsterKind`, registered by the pack's module with
  `api.registerMonsterKind(kind, recipe)` — never added to `KINDS` or `ENEMY_SHEET_KINDS` — and its
  name in `EnemySheetKind`; its FX frames in a module under `pixel/fx/` registered with
  `api.registerFxModule(mod)`, every frame `late: 3` (the next batch of a later campaign: 4) — never
  in `FX_MODULES`. COMBAT.md §30 has the pack's API.
- **New character part for one campaign:** a part only its data uses goes into a chunk like
  `CharacterKit.js` (named in `usesCharacterKit`, loaded before the characters are made), keyed on
  its own spec value, so every other sheet keeps its hash and the static graph stays small.

## 8. Gotchas

- **Determinism:** generators use `RNG` / `hash2` / `fbm2` only. Keep it that way.
- **Alpha foliage at distance:** canvas upload drops the colour under fully transparent texels,
  so mip levels ≥ 1 darken leaf edges slightly. Invisible at the diorama zoom, where mip 0 is used.
- **1×1 side textures repeat every unit** (`cliff`, `grass_side`, `dirt_side`). The strata are
  continuous, but some regularity shows on long faces.
- **`grass_side` uses the `grass` ramp**, so it looks brighter than `grass_dark` tops above it.
- **normalScale was tuned under sandbox lighting.** Override per material if needed:
  `tex.material('brick', { normalScale: 0.4 })`.
- **Sheet frames use the full 32 px.** Tall hats and spiky hair touch row 0 in bob frames, and
  there is no transparent gutter between rows. No bleed is visible at gameplay magnification.
- **CPU and DOM work:** about 100 ms for the full 55-asset sprite gallery, and 150–190 ms for all
  textures. Paint behind a loading screen (`preload()`) and cache sheets.
- **Glow texels are alpha 204.** Don't composite combat sheets with `PixelCanvas#blit` (it blends
  partial alpha); copy rows of `data` as `createCharacterSheet` does.
- **The value-contrast check is on the whole sheet.** Darkening a goblin's skin share (dark hair,
  boots, trousers) drops its ratio toward the grass value (1.71 now, limit 1.6).

## 9. History and decisions

- **Textures (Phase 1).**
  - The builder kept every size the contract states, and made unspecified large surfaces bigger
    (4×4-unit tops and plaster, 2×2 walls and roofs) so 20×20-tile fields don't visibly repeat.
    As a result, TileMap and Props **must** scale UVs by `meta(name).units`.
  - Every texture got a normal map, not only the relief ones the contract required.
  - The auditor redesigned `cliff` (layered sedimentary strata from a flattened periodic
    Voronoi, instead of "stacked planks"), `dirt_side` and `hay`, and lifted `roof_slate` one
    ramp step.
  - The auditor made the `material()` cache key robust (functions keyed by source, textures by
    uuid) and made `fence_wood` seed-dependent.
- **Sprite art (Phase 1 audit).**
  - Prop results gained `rows: 1` + `animations`, so animated flames play in `Sprite3D`.
  - The tear in long hair on walk frames was fixed, the cleric's staff gem made visible, and the
    side-view bun redrawn.
  - Colour specs became robust: numbers, `THREE.Color`, CSS names, `true` for gear flags, and
    `undefined` fields keep preset values. String seeds are hashed.
- **Combat (COMBAT.md §10).**
  - The plain character drawing gained branches keyed only on `pose.act` (arms, legs, sheathed
    weapons, faces, lean) and a few optional spec fields; a canvas-hash baseline of 86 existing
    sheets guards them.
  - The goblin's bare arms, chest, scalp and feet are skin-coloured so its mid-tone stays lighter
    than the grass (a dark goblin failed the ≥ 1.6 contrast check at 1.24).
  - The golem's rock painter uses an allocation-free star-polygon test (the first version, with
    generic point-in-polygon tests, took 157 ms for the golem alone; now ≈ 25 ms).
  - Art pass of 2026-09-28 (KNOWN_ISSUES COMBAT-08, COMBAT-20): the roll pose, the child build's
    bow draw and the bat's side view were redrawn (the 86 plain-sheet hashes unchanged), and the
    on-demand `crag` texture was added for Cinderwatch Pass's ridge instead of a new contract
    texture — outside `TEXTURE_NAMES`, so `preload()`, the texture sandbox and every other level
    paint exactly what they did.
- **Phase 2:** a review asked for a slower idle cycle. It was done on the demo side (idle
  playback speed, `IDLE_SPEED` in `src/game/config.js`), so the engine's sheet defaults (idle
  2.5 fps) are unchanged.
- **Vanquish the Evil Dragon (2026-10-15,
  [DRAGON_CAMPAIGN.md](../../contracts/DRAGON_CAMPAIGN.md)).** Several packages painted in parallel,
  so the art was split into per-package modules the existing files merge (one owner per file): the
  texture sets (`textures/arid.js`, `textures/buildings.js` through `TEXTURE_KIT`), the monster kinds
  (`monsters/<kind>.js` through `MONSTER_KIT`), the FX frames (`fx/<package>Fx.js` through `FX_KIT`;
  the atlas grew to 1024² with the base region kept byte for byte). Everything stays opt-in: the
  textures are on demand, the arid sprites outside `PROP_SPRITE_KINDS`, the festival sheet only for
  a character that needs it, and the new weapons' branches key on the weapon, so the plain sheets
  keep their hashes (`sprite_art.hashes.json`) and the shipped levels their fingerprints. The frames grew
  past the contract's sizes where a pose needed room (the brutes 76 × 72 / 64 × 48 / 56 × 56, the
  dragon 192 × 176 with a front strip), which brought `MAX_SHEET_PX` and the laid-out sheet
  (`layout`, `cells`, `cell()`).
- **The heroes' looks (2026-10-19 → 2026-10-22,
  [COMBAT.md §28 A13–A16](../../contracts/COMBAT.md#28-party-allies), §29.3).** Frames added to the
  atlas in use came in batches that never move an older frame: `late` became a generation and
  `RESERVED` keeps it (§5.6); the swordmaster's eight frames are generation 2. The heroes' glow
  texels grew with them: the holy staff's sun and the ice staff's crystal were glow texels from the
  start; the drawn sword's blade (`BLADE`, `gear.bladeGlow`) and the tower shield's crest (`CREST`,
  `gear.crestGlow`) became two materials of their own, painted as glow texels only with those flags
  (Aldric's campaign spec, Brannoc's villager spec), so their looks light them with `setGlow`
  while every other sheet keeps its hash.
- **The Bells of Evermere (2026-10-22, [EVERMERE_CAMPAIGN.md](../../contracts/EVERMERE_CAMPAIGN.md)
  §6.2–§6.7).** The campaign's art is all registered at run time, never merged into the static
  tables: the texture sets through `registerTextureSet` (the season kit), the ground sprites through
  `registerPropSprites`, the enemy kinds through `registerMonsterKind` and the FX frames through
  `registerFxModule` (the lazy enemy pack, the bellwarden's look) — so a page without them paints,
  hashes and downloads none of it, `FX_FRAMES` holds 73 frames until a pack registers more, and
  `ENEMY_SHEET_KINDS` stays fifteen. Generation 3 was opened for them, and the bellwarden's eight
  frames moved from `heroFx.js` (the contract's place) into her look's chunk (`BellwardenFx.js`):
  painting them in the combat chunk broke its budget, painting them into a built atlas broke
  `sprite_art.combat`. The cast's parts (hammer, crown, greathelm, hood trim, crests) were first
  gated branches in `CharacterSprites.js`, then moved into `CharacterKit.js` (review EV-24, decision
  D2: game.html's static JavaScript is budgeted), every texel the same (96 sheets compared). The foes
  were painted darker than the contract's values first and lightened where they went near-black at
  night (review EV-46: the wolf's fur, the crow's rime, the cantor's bell); a value step in their
  body ramps lifted the bodies themselves (2026-10-28, KNOWN_ISSUES EVM-05).
- **The sky city (2026-10-28, [SKY_CITY.md](../../contracts/SKY_CITY.md) §4.6, a proof of
  concept).** One more set registered at run time (`textures/sky.js` through `registerTextureSet`,
  by the sky kit), so no other page paints it. The contract named 19 textures; `sky_awning` (a
  market stall's awning) joined them at integration. Painted from screenshots in rounds: the
  ashlar from grey brick to fine-jointed warm white, the rock three times (from brick courses to
  strata with leaning fractures and moss), the gold into polished bands, round blooms for the
  flowers, a hand-drawn compass star for the banner. Kept as known limits: the rock reads as
  layered stone more than the painting's shards; the floors' gold seams are terrain materials
  (no emissive), so they go dull at night.
- **The sky city's look pass (2026-10-29, [SKY_CITY.md](../../contracts/SKY_CITY.md) §11).** Measured
  against the painting: the rock repainted as upright shards (32 × 64, world v = y / 4; its
  horizontal edges in texture space 52 % → 10 %), so the first known limit above is gone; the wall
  marble as 64² polished panels with light joints (no dark grout); the glass as pale backlit panes
  with light cames (the windows' median lightness 97 → 200 in the game, the painting's 204); the
  floors' highlights rolled off 3 % (the white floors stay under the clip in the opened views);
  `sky_crystal_facet` added for the floating crystals, mapped once per facet (21 textures). Only the
  sky kit's chunk paints them; no other level's texture changed.
- **The sky city's materials-and-light pass (2026-10-29, [SKY_CITY.md §13](../../contracts/SKY_CITY.md#13-the-materials-and-light-pass)).**
  Retuned on screen against the painting's tone bands under the new light and the sky sheen: the
  gold an amber metal with a polished rim profile (the painted gold alone: L p50 170 → 123, hue 40.7°
  → 34.9°, the painting's 114 / 35°), the walls' marble near neutral and the floors on warm ramps of
  their own, the glass's blue held back (the panes (162, 196, 254), clipping, → (144, 186, 243); the
  painting (146, 191, 237)), the rock a rose-grey taupe (its tone bands ΔE 8.96 → 7.25 at the
  vistas); the floors repainted as slabs of differing tones (256² and 128²; the floors' ΔE 7.36 →
  3.97 at the vistas in a same-frame A/B); the plants' five on an olive palette (26 textures), and the
  eight sky ground sprites (§6.3). Rejected after measurement: a strong neutralisation of the
  marble (ΔE 3.82), darker floor albedos (the play camera lost its top band), a tone spread twice as
  wide (a mauve checkerboard), a darker plaza joint (flicker). Only the sky kit's chunk paints them.
  **Its third round** (the same day, on `fff2eb6`) retuned three ramps and two painters on same-frame
  A/Bs, the live textures repainted with each variant: the floors' darker slabs warm rose instead of
  mauve (`FLOOR_ROSE`'s body, the greige on `FLOOR_WARM`, `FLOOR_WARM`'s darks, `FLOOR`'s light end a
  little yellower: in same-frame A/Bs the rose slabs' 175–200 band ΔE 5.0 → 1.8 at the play camera,
  the floors' 2.95 → 2.71 at the vistas), the paving's deeper clouds and more veins (luma std + 0.3, |dx| + 0.03–0.09,
  no new flicker); the cypress card's sunlit edge (two texels one step up instead of one two steps up:
  −9 to −23 % one-frame flicker inside the cypresses on fixed-step walks); the rock ramps re-tinted
  (olive darks, lavender lights). Rejected after measurement: narrowing the darker slabs' step by half
  a ramp index (floor ΔE + 0.38–0.58), a darker shaded arris (+1.5–3.9 % flicker), stronger plaza and
  inlay veins (≤ + 0.01 |dx|), the lawns a step lighter (they are 0.7 % of the Gardens' frame). The
  sizes, formats and mip chains are as before: no program, draw call or GPU time.
- **The sky city's gilding pass (2026-11-04 – 05, [SKY_CITY.md §14](../../contracts/SKY_CITY.md#14-the-gilding-pass)).**
  Three changes in `textures/sky.js`, none to a texture's size or format: the marble lip's gold band
  grew to rows 8–12 (its crown, even gold and dark lip; every new texel fully metal under the sheen's
  hue mask, the marble rows at chroma ≤ 0.161, the 13 white-gold glint texels of rows 9–10 still
  dielectric); `PANE_OPENINGS` (typedef `PaneOpening`: `sky_window`'s round head, `sky_glass`'s
  pointed one, in canvas px) names the two painters' constants, so Civic.js's gold window surrounds
  follow the painted openings — no texel changed by it (its package painted all 26 textures byte for
  byte against part 1's); and the rock ramps (`ROCK`, `ROCK_COOL`, `ROCK_WARM`) × 1.09 in linear light (the
  rock's band mismatch .257 → .219; `sky_rock` and the rock under `sky_lip`'s grass — its painter,
  `grassLip`, starts from `sky_rock`'s `strata` —, both outside the hue mask). Only the sky kit's chunk
  paints them.
