/**
 * SkyLook — the sky city's air (docs/contracts/SKY_CITY.md §2, §6.6, §6.7): the 24 h palette a sky
 * level (`environment.sky`) shows instead of the game's own, the look of its camera dust and its
 * post look (`SKY_POST`: the tone curve, the grade). Climate.js reads them on a sky level
 * (`showClimateSky` → `lighting.setKeyframes`, `climateDust`, `showSkyToneMapping`,
 * `showSkyGrade`; Weather.js the grade's base) and puts the page's and the level's own back on any
 * other — and the dome's own look (`SKY_DOME`: `showSkyDome`) and the light beyond the keyframes
 * (`SKY_LIGHT`, `showSkyLight`: the day shadows' radius, the fog's haze tint). Data only:
 * Climate.js imports this module statically, so it imports nothing (no three.js, never the sky kit).
 *
 * The palette is a high-altitude one: the island tops float in thin, clear air far above a sea of
 * clouds (src/engine/world/sky/CloudSea.js), so
 *  - the zenith is a deep, saturated azure and the horizon — the fog colour, which is also the light
 *    the cloud sea and the distant islands are hazed toward (by day turned lavender, `SKY_LIGHT.haze`)
 *    — a pale, part-grey blue by day (the far islands and peaks fade toward it; the band above it
 *    deepens to azure behind the spires);
 *  - the light is the painting's, bounce-dominant: by day a neutral white sun at 3.6 (white marble,
 *    albedo ≤ #eeeae2, lit by it stays about the bloom's knee) over a dim mauve sky term and a
 *    rose-lavender bounce off the marble and the clouds below (`hemiGround` over `hemiSky`, not a
 *    brown earth), so the shade sides of the white buildings stay luminous — the painting's
 *    mauve-rose shade, never a blue-grey — and the shadows soft (`shadow` < 1, `SKY_LIGHT`'s radius);
 *    the dawn, golden hour, dusk and night keyframes keep the same build at their hour (a rose, a
 *    gold, a mauve bounce; the moonlit sea's at night);
 *  - the city is brightened by `exp` (applied after the bloom) — through the Neutral tone curve
 *    (`SKY_POST`), whose shoulder runs to a true white: ≈ 1.4 × the exposure ACES needed by day (it
 *    has no 1 / 0.6 pre-scale), ≈ 1.45 × at night (its toe is darker); sunset and dawn lower
 *    (≈ 1.2–1.3 ×) so they keep their colour; by day the camera's view scales it again
 *    (`SKY_POST.viewExposure`);
 *  - golden hour is warm, but its sun is 4.6 (the game's 6.0 blows the marble out: tops at ≈ 1.5
 *    linear, a third of it in the bloom);
 *  - the nights are a deep starry blue over a moonlit sea (a brighter cool fill than the game's,
 *    the clouds' bounce), never black.
 * The sun keeps the game's arc (config.js `SUN_PATH`: the 10 h sun 50° up, front-right): a lower,
 * more frontal sun (40° at 34°) lit the walls whiter and moved the marble's tone bands away from the
 * painting's (more of it in the top band), a back-right one put most of it in the shade.
 * The 13 keyframes carry the engine's names and hours (DEFAULT_KEYFRAMES; the HUD reads the phase
 * by name) and every field (nothing falls back to the defaults). The fog densities are about a
 * third of the game's by day, and thinner than its at dawn and golden hour: the sky city is seen
 * across long distances in clear air, and the cloud sea and the distant scenery take only a share
 * of it (`environment.sky.haze`).
 *
 * @import { LightKeyframe } from '../../engine/lighting/LightingSystem.js'
 * @import { ToneMapping } from 'three'
 */

/**
 * The sky city's post look: what a sky level changes of the page's post look (`Game._tunePost`'s
 * diorama look; the cinematic look on top of it with `?look=cinematic`). The painting it answers is
 * high-key — neutral, clipped whites, white towers on a deep blue sky, bright from edge to edge —
 * where the villages' diorama look caps sunlit marble at a cream ≈ 229 (ACES's shoulder), closes
 * every frame's corners to half their brightness (the vignette) and dyes the whites cream and the
 * shade teal (the split toning).
 *  - `toneMapping` — the tone curve, on every sky level whatever the page's look (the keyframes'
 *    `exp` are tuned for it): three's NeutralToneMapping (7; the value, as this module imports
 *    nothing), near-linear up to ≈ 0.76, then a soft shoulder to a true white. The bloom still keys
 *    on the linear colour before the exposure (threshold 1.05): the display white comes from the
 *    curve and the exposure, never from brighter linear colours. One program more where a sky level
 *    is shown (the output pass's variant, compiled by the level's warm-up).
 *  - `grade` — on the diorama look (the cinematic look keeps its own film grade): a faint vignette
 *    (0.55 there), no grain over the clean marble (0.03), no chromatic aberration (0.0015 there:
 *    colour fringes on the thin white needles and the falls at the frame's edges), a cool lift of
 *    the highlights (warm there: the curve and the saturation leave the lit marble's and the floors'
 *    tops a cream, (252, 243, 231) against the painting's (253, 249, 242); the lift puts their
 *    green and blue back and lifts the near-whites over 245 — the painting's clipped whites, 12 %
 *    of its frame — while the opened views' exposure is trimmed below them: their mid-tones darker,
 *    their whites kept; the clouds, which it would cool, are warmed in CloudSea.js to match; × 1.3
 *    since the gilding's tone pass, with the marble's lit sheen — Sheen.js `MARBLE_LIT` —: the gold
 *    rails, rims and bounce beside the gold had taken the marble's whites, L ≥ 240 13 % of the play
 *    camera's marble against 18 % before the gilding, 18 % now, its tone bands ΔE 3.85 → 3.59, the
 *    Court at eye level 22 → 28 %; the plain camera keeps about the old lift, `viewLift`; the
 *    clouds' lit tops held lower to match, CloudSea.js) that
 *    spares the gold (`highlightsWarm` 1: a warm, saturated colour takes none of it, GradeShader —
 *    the lift greyed the glowing gold, the halos and the rune circles: their saturation 0.55 → 0.52
 *    at the Grand Viaduct) and near-neutral shadows, a touch rose-violet (teal
 *    there; a lavender tint, [0.03, 0, 0.07], turned the cypresses' and the gold's darks purple:
 *    olive-black and amber now, gold hue 34–36° as the painting's 35°; a warmer one, [0.025, 0.012,
 *    0.015], left the gold's darks too yellow); no exposure push after the curve
 *    (1.03 there, with the contrast, pushed every display value above ≈ 0.95 — the sunlit floors of
 *    an opened view — to a clipped 255: the keyframes' `exp` carry that push instead, so the
 *    curve's shoulder rolls the floors off at ≈ 250 and only the hottest light, magic and sunlit
 *    cloud tops, reaches white). Climate.js `showSkyGrade` writes them and gives the page's own
 *    back, exactly, on every other level.
 *  - `gradeTemperature`, `gradeSaturation` — the weather's grade base on a sky level in an opened
 *    view, on the diorama look (Weather.js `levelGrade`, in place of the page's 0.04 / 1.3: the
 *    sun's colour carries the warmth at golden hour; 1.28 keeps the azure and the gold among the
 *    white clouds and marble that fill an opened view — 1.2 greyed it, mean saturation 0.18 against
 *    the painting's 0.24 — now that the lawns are few and dark); the saturation by day — the nights
 *    keep the page's (a deep blue, never grey).
 *  - `viewExposure` — the day exposure by how open the camera's view is (Weather.js
 *    `levelExposure`, on the diorama look; the game hands it the view each frame, Game
 *    `_viewOpenness`: the camera vistas' weight, 1 on a title camera with its own look): × `plain`
 *    for the plain diorama camera (it looks down on sunlit white floors only: the keyframes' `exp`,
 *    tuned for the opened views, washed it out — the floors' whites at 245–250 over a fifth of the
 *    frame; 0.81 since the grade's stronger highlight lift: the floors' top band ≥ 240 31 % of the
 *    floor at the play camera, the painting's 26 %, 33 % at 0.82 — each 0.01 less brings a frame of
 *    white floors 0.7 nearer the painting's tones and takes the Gardens' lawns 0.2–0.3 from them) up to
 *    × `open` for an opened
 *    view (a vista at its full weight: 0.965 — the marble's sunlit sheen lifted the opened views'
 *    mid-tones, the luma distance to the painting up by 1.2–1.5, and 1.04 lifted the whole frame
 *    over the painting's, mean L 198 against 184.5, and clipped the Court's floors at midday; 0.97
 *    before the gilding's stronger lift and lit sheen, which brought the establishing views nearer
 *    the painting and the play views' mid-tones over it);
 *    eased with the vistas' weight, both under a high sun only (`plainSun`: golden hour and dawn
 *    keep their keyframes' own), faded out by the night factor (the nights as tuned).
 *  - `viewFill` — the sky's fill light (the hemisphere's sky colour, `hemiSky`) by the camera's
 *    view, as `viewExposure` (Weather.js `levelFill`): × `open` in an opened view (0.9: its shade
 *    a little deeper, the painting's mid-tones — the luma distance −0.4 to −0.6 in the play views;
 *    a deeper exposure trim instead costs the establishing views' far clouds and the gold more),
 *    × `plain` for the plain diorama camera (1.12 since the gilding's tone pass, 1 before: its
 *    shade a little lighter — the Gardens' lawns and cypresses, a frame the painting's tones are
 *    lighter than: luma distance 10.3 → 9.7 —, the gold-edged white of the play camera's rails and
 *    planters less contrasted: with `viewLift` its one-frame flicker on a deterministic
 *    frozen-frame walk (its script not kept in the repository) −4.6 %; the white-floored plain
 *    spot (108, 56) 21.9 → 22.7, still under round 2's 23.1).
 *  - `viewLift` — the grade's highlight lift (`grade.highlightsTint`) by the camera's view, as
 *    `viewExposure` (Weather.js `levelLift` → PostFX `grade.highlightsLift`): × `plain` for the
 *    plain diorama camera (0.8: there the lift stays about round 3's, × 1.04 — the gilding's × 1.3
 *    whitened its sunlit floors, 37 % of them over 240 against the painting's 26 %, and added 2.4 %
 *    to the play camera's one-frame flicker), × `open` for an opened view (1).
 *  - `shadeView` — the cosines over which the opened view's exposure and fill trims (`viewExposure`
 *    / `viewFill`'s `open`) are taken back as the camera faces into the sun (Weather.js
 *    `levelShade`: its forward against the sun's direction in the ground plane): such a view sees
 *    the city's shade sides, which the trims left darker than the painting's — the west side, wholly
 *    in shade at 10 h in a vista at 0.84 of its weight, luma distance 30.1 → 26.4 —; every vista and
 *    the title face away from the morning sun (cosines −0.92 … −0.14), so they keep their trims.
 *  - `rain` — the rain on a sky level (Weather.js `levelRain`, by the rain's own blend, faded out by
 *    the night factor): its fog × `fog` and its exposure × `exposure` over the weather's own
 *    (WeatherLook.js) — the sky city's day fog is a third of the game's, so the rain's multiple of
 *    it was a thin grey; this gives it its veil and its light back (mean L ≈ 165 at the Grand
 *    Viaduct, as before the fog thinned; the nights' fog was never thinned).
 *  - `plainGrade` — the plain diorama camera's grade base (Weather.js `levelGrade`, eased the same
 *    way): its frame is white marble and gold only, so it keeps the page's warm cream whites and
 *    saturation — neutral whites under it read as a grey wash (mean saturation ≈ 0.13).
 *  - `plainSun` — the sun's elevations (degrees) over which the views' exposure (`viewExposure`),
 *    fill (`viewFill`) and the plain camera's grade fade in: a high sun's white floors wash a frame
 *    out, a low one's do not (golden hour, at 24°, and dawn keep their keyframes' own light; the
 *    plain camera there as an opened view's).
 * @typedef {{ toneMapping: ToneMapping,
 *   grade: Readonly<{ exposure: number, vignette: number, grain: number, chromaticAberration: number,
 *     highlightsTint: readonly number[], shadowsTint: readonly number[], highlightsWarm: number }>,
 *   gradeTemperature: number, gradeSaturation: number,
 *   viewExposure: Readonly<{ plain: number, open: number }>,
 *   viewFill: Readonly<{ plain: number, open: number }>,
 *   viewLift: Readonly<{ plain: number, open: number }>,
 *   shadeView: readonly [number, number],
 *   rain: Readonly<{ fog: number, exposure: number }>,
 *   plainGrade: Readonly<{ temperature: number, saturation: number }>,
 *   plainSun: readonly [number, number] }} SkyPost
 * @type {Readonly<SkyPost>}
 */
export const SKY_POST = Object.freeze({
  toneMapping: 7,
  grade: Object.freeze({
    exposure: 1.0,
    vignette: 0.1,
    grain: 0,
    chromaticAberration: 0,
    highlightsTint: Object.freeze([0.0234, 0.0312, 0.0429]),
    shadowsTint: Object.freeze([0.022, 0.015, 0.026]),
    highlightsWarm: 1,
  }),
  gradeTemperature: 0,
  gradeSaturation: 1.28,
  viewExposure: Object.freeze({ plain: 0.81, open: 0.965 }),
  viewFill: Object.freeze({ plain: 1.12, open: 0.9 }),
  viewLift: Object.freeze({ plain: 0.8, open: 1 }),
  shadeView: /** @type {readonly [number, number]} */ (Object.freeze([0.2, 0.7])),
  rain: Object.freeze({ fog: 2.0, exposure: 1.08 }),
  plainGrade: Object.freeze({ temperature: 0.04, saturation: 1.3 }),
  plainSun: /** @type {readonly [number, number]} */ (Object.freeze([27, 46])),
});

/**
 * The sky city's light beyond its keyframes (Climate.js `showSkyLight` sets it on a sky level and
 * gives the lighting's own back, exactly, on every other — also in the editor's preview):
 *  - `shadowRadius` — the sun's shadow filter radius by day, in shadow texels (the lighting's 2.5
 *    elsewhere: one art texel, hard): ≈ 0.1 u of penumbra, the painting's soft shadows (the same
 *    five taps, no program; 5 read as a blur at the play camera's distance); the night's radius
 *    stays the lighting's own;
 *  - `haze` — the fog's haze tint (LightingSystem `setHaze`: the colour the distance fades into, so
 *    also the light of the cloud sea's shade and of the distant world, `uFogColor`): the day's
 *    grey-blue horizon turned toward a rose-lavender white at its own luminance (× 1 + `lift`),
 *    mixed by `mix` — the painting's aerial perspective, far islands ≈ (195, 190, 193), where the
 *    grey-blue left them bluer (189, 191, 202 → 197, 190, 199 at the Grand Viaduct; a stronger tint
 *    washed the islands and the cloud towers out) —, faded in with the sun's elevation over `sun`
 *    (degrees), so the low sun of dawn and golden hour and the night keep their own distance (a
 *    fixed colour turned the night's distance white). The dome keeps its horizon.
 * @typedef {{ shadowRadius: number,
 *   haze: Readonly<{ tint: string, mix: number, lift: number, sun: readonly [number, number] }> }} SkyLight
 * @type {Readonly<SkyLight>}
 */
export const SKY_LIGHT = Object.freeze({
  shadowRadius: 4,
  haze: Object.freeze({ tint: '#e2d5de', mix: 0.45, lift: 0.06, sun: /** @type {readonly [number, number]} */ (Object.freeze([18, 40])) }),
});

/**
 * The sky dome's own look on a sky level (Sky.js; Climate.js `showSkyDome` sets it on every level
 * applied, the dome's defaults on any other):
 *  - `horizonExponent` — the horizon gradient's exponent (the dome's 0.5 elsewhere): lower, the
 *    pale horizon a narrow band and the azure reaching down to ≈ 10° above it — the painting's
 *    profile in thin, clear air (white spires on a deep blue, not on a pale haze);
 *  - `cloudBand` — the dome's day clouds whiter and fuller ≈ 8–30° above the horizon (0
 *    elsewhere): white cumulus between the spires, not pale-blue streaks.
 * @typedef {{ horizonExponent: number, cloudBand: number }} SkyDome
 * @type {Readonly<SkyDome>}
 */
export const SKY_DOME = Object.freeze({
  horizonExponent: 0.28,
  cloudBand: 0.7,
});

/**
 * The sky city's 24 h palette (colours sRGB).
 * @type {readonly LightKeyframe[]}
 */
export const SKY_KEYFRAMES = Object.freeze([
  // night: a deep, starry blue; the moon silvers the cloud tops — the moonlit sea's bounce from
  // below a little brighter than the sky's fill, so the shade sides keep a soft violet light
  { t: 0.0, name: 'night',
    top: '#040a26', horizon: '#21366c', bottom: '#0c1742', sun: '#82a0ff', sunI: 1.05,
    hemiSky: '#3c5ac4', hemiGround: '#2e3a74', hemiI: 1.7, fog: 0.0085, exp: 2.0, night: 1, moon: 1, shadow: 0.6, glow: 0.4, clouds: 0.28 },
  { t: 4.3, name: 'late night',
    top: '#060c2a', horizon: '#25396e', bottom: '#0e1946', sun: '#86a2ff', sunI: 0.95,
    hemiSky: '#3c5ac4', hemiGround: '#303c76', hemiI: 1.65, fog: 0.0088, exp: 2.0, night: 1, moon: 1, shadow: 0.58, glow: 0.5, clouds: 0.3 },
  { t: 5.25, name: 'pre-dawn',
    top: '#18225a', horizon: '#6a6aaa', bottom: '#2c2e66', sun: '#a8aef0', sunI: 0.22,
    hemiSky: '#5c66b0', hemiGround: '#52507e', hemiI: 1.28, fog: 0.0095, exp: 1.86, night: 0.86, moon: 1, shadow: 0.35, glow: 0.8, clouds: 0.36 },
  // pink dawn: a rose horizon over lilac clouds; the bounce of the rose-lit clouds below; the
  // haze thinner than the night's (the cathedral washed out in it: the brightest twentieth 220,
  // 226 now), a touch more exposure
  { t: 6.1, name: 'pink dawn',
    top: '#3a58a8', horizon: '#f4b4b8', bottom: '#9a82ba', sun: '#ff9e82', sunI: 2.4,
    hemiSky: '#9c90cc', hemiGround: '#ceb2bc', hemiI: 1.2, fog: 0.0051, exp: 1.45, night: 0.3, moon: 0, shadow: 0.85, glow: 1.0, clouds: 0.4 },
  { t: 6.9, name: 'sunrise',
    top: '#3e72cc', horizon: '#f8d6bc', bottom: '#aaa4c8', sun: '#ffcaa6', sunI: 3.0,
    hemiSky: '#a8a4d0', hemiGround: '#e2d0d4', hemiI: 1.35, fog: 0.0045, exp: 1.43, night: 0.06, moon: 0, shadow: 0.88, glow: 1.0, clouds: 0.4 },
  // morning → noon: the sky city's own hours (Aurelis plays at 10 h): an azure sky over a pale,
  // part-grey horizon — the far haze the islands and peaks fade into (aerial perspective; the fog
  // turned lavender by `SKY_LIGHT.haze`) — that the dome's low horizon exponent (`SKY_DOME`) keeps to
  // a narrow band, so the band the opened views see (≈ 0–25° up) is a deep azure from ≈ 10° up
  // behind the white spires, without its blue clipping under the Neutral curve; a few more of the
  // dome's own white clouds. The light is the painting's, bounce-dominant: a neutral white sun from
  // the front-right (a warm one dyed the marble's lights cream, measured farther from the painting's
  // neutral whites), a dim mauve sky term over a rose-lavender bounce off the marble and the
  // clouds below (`hemiGround` over `hemiSky`), so the shade is the painting's luminous mauve-rose —
  // marble ≈ (179, 159, 160)–(199, 181, 185), the floors' shadows rose — not a blue-grey (the
  // marble's tone bands ΔE 8.0 → 3.3 against the painting, the floors' 8.1 → 5.2); the cast shadows
  // a little deeper (0.9) so the forms keep their edges. The tone of the whole frame (measured as
  // the painting's luma distribution, its distance — EMD — in the play views and the title): a
  // bright lavender-white bounce (#e8e8ff), the full fog and the exposure of 1.48–1.5 left the
  // frame milky — mean luma 197–199 against the painting's 185, its lower half 15–35 too light,
  // few clipped whites, the distance a pale veil. So the bounce is a rose-lavender at ≈ 72–86 % of
  // it (× (0.86, 0.72, 0.8) in linear light: the undersides and the shade deeper; the green held
  // back gives the marble's shade the painting's pink and takes the cream out of its mid-tones —
  // its tone bands ΔE 3.4 → 2.5), the horizon — the fog colour and the light of the cloud sea and
  // the distant world — a touch deeper and bluer (× (0.93, 0.96, 1)), the fog thinner (× 0.55: the
  // far islands and the city's far side crisp, as the painting's), the exposure 4 % lower (the
  // clouds' shade band follows, CloudSea `skCloudBand` c2): the luma distance to the painting at
  // the front 13.2 → 8.3, the Court 14.5 → 9.6, the Grand Viaduct 10.6 → 5.3, the title 12.2 → 8.7,
  // saturation + 0.015, the far islands still ≈ the painting's (192, 185, 191)
  { t: 8.0, name: 'morning',
    top: '#246eb2', horizon: '#a6b6c7', bottom: '#8aa6c6', sun: '#ffffff', sunI: 3.6,
    hemiSky: '#aca0b2', hemiGround: '#d9c9e7', hemiI: 1.5, fog: 0.0032, exp: 1.435, night: 0, moon: 0, shadow: 0.9, glow: 0.85, clouds: 0.4 },
  { t: 12.2, name: 'noon',
    top: '#226ab0', horizon: '#a5b6c6', bottom: '#86a4c4', sun: '#ffffff', sunI: 3.6,
    hemiSky: '#aca0b2', hemiGround: '#d9c9e7', hemiI: 1.5, fog: 0.003, exp: 1.421, night: 0, moon: 0, shadow: 0.9, glow: 0.75, clouds: 0.38 },
  { t: 15.3, name: 'afternoon',
    top: '#2670b4', horizon: '#a9bac8', bottom: '#8ca8c4', sun: '#fffaf2', sunI: 3.6,
    hemiSky: '#aca0b0', hemiGround: '#dbc9e3', hemiI: 1.48, fog: 0.0032, exp: 1.411, night: 0, moon: 0, shadow: 0.9, glow: 0.8, clouds: 0.42 },
  // golden hour: warm gold light on the marble — a pale yellow-gold sun (an orange one, with a
  // violet fill and a salmon haze, cast the whole cathedral a pink lilac; and the Neutral curve
  // keeps a saturated sun's hue, so the sunlit marble stopped at ≈ 210, where a paler one reaches
  // ≈ 225–235) — and the day's bounce-dominant shade at the hour: a gold bounce off the sunlit
  // marble and the gilded cloud sea below over a dim mauve sky term (a violet-blue fill turned the
  // long shadows lilac), an amber-gold haze — the sun at 4.6, not 6.0 (it blows the marble out);
  // the haze thinner (the lifted distant islands dissolved in it; at 0.0048, with the sky haze,
  // the sunlit marble's brightest twentieth stopped at 227 — veiled — where 0.0029 and a touch
  // more exposure give the painting's light back, 233)
  { t: 17.2, name: 'golden hour',
    top: '#3456a8', horizon: '#ffc888', bottom: '#c4a0a8', sun: '#ffd48a', sunI: 4.6,
    hemiSky: '#9a8cb8', hemiGround: '#e2d2c0', hemiI: 1.5, fog: 0.0029, exp: 1.58, night: 0, moon: 0, shadow: 0.9, glow: 1.0, clouds: 0.4 },
  { t: 18.45, name: 'sunset',
    top: '#2a3080', horizon: '#f49a82', bottom: '#7a5c96', sun: '#ff8c5c', sunI: 3.0,
    hemiSky: '#7464bc', hemiGround: '#a88894', hemiI: 1.42, fog: 0.0055, exp: 1.42, night: 0.22, moon: 0, shadow: 0.82, glow: 1.25, clouds: 0.46 },
  { t: 19.25, name: 'purple dusk',
    top: '#1a1e5a', horizon: '#8c6aa8', bottom: '#2e2a5e', sun: '#c48ab4', sunI: 0.85,
    hemiSky: '#5256aa', hemiGround: '#5a4a7c', hemiI: 1.6, fog: 0.009, exp: 1.76, night: 0.62, moon: 0, shadow: 0.5, glow: 0.9, clouds: 0.42 },
  { t: 20.05, name: 'blue hour',
    top: '#0b1446', horizon: '#2e4890', bottom: '#13204e', sun: '#7896f4', sunI: 0.45,
    hemiSky: '#3450b0', hemiGround: '#2e3674', hemiI: 1.55, fog: 0.009, exp: 1.94, night: 0.92, moon: 1, shadow: 0.5, glow: 0.5, clouds: 0.38 },
  { t: 21.4, name: 'night',
    top: '#050b28', horizon: '#22386e', bottom: '#0c1742', sun: '#82a0ff', sunI: 1.05,
    hemiSky: '#3c5ac4', hemiGround: '#2e3a74', hemiI: 1.7, fog: 0.0085, exp: 2.0, night: 1, moon: 1, shadow: 0.6, glow: 0.4, clouds: 0.28 },
].map((k) => Object.freeze(k)));

/**
 * The camera dust's overrides on a sky level (Particles `createEmitter` options over the 'dust'
 * preset — the same motion, texture and blending, so no program is added): a few gold motes of
 * magic drifting up through the thin air, still glowing at night.
 * @typedef {{ count: number, size: [number, number], color: string, hdr: number, alpha: number,
 *   windInfluence: number, velocity: [number, number, number], velocityVariance: [number, number, number],
 *   nightVisibility: number }} SkyDust
 * @type {Readonly<SkyDust>}
 */
export const SKY_DUST = Object.freeze({
  count: 96,
  size: /** @type {[number, number]} */ ([0.05, 0.11]),
  color: '#ffd27a',
  hdr: 2.1,
  alpha: 0.8,
  windInfluence: 0.18,
  velocity: /** @type {[number, number, number]} */ ([0.02, 0.12, 0]),
  velocityVariance: /** @type {[number, number, number]} */ ([0.05, 0.05, 0.05]),
  // (-0.15: a little dimmer at night, never gone — the magic shows at every hour)
  nightVisibility: -0.15,
});
