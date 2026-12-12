# Audio module: AudioSystem

> **Purpose.** This is the reference for Luminati's fully procedural WebAudio engine. It
> synthesises every sound at runtime, with no audio files: eight UI and gameplay sound effects,
> five crossfading ambience layers (wind, birds, crickets, fire, water) and "Emberfall Evening",
> a looping harp, string-pad and flute folk tune. Combat levels add 35 combat sound effects, two
> combat music tracks ("Ashes on the Wind", "Heart of Cinders") with crossfades and sections, and
> two stingers (§4.1, §6.1). Vanquish the Evil Dragon adds six scored tracks, 31 sound effects
> rendered off the main thread and the `crowd` / `blaze` ambience (§4.2, §5, §6.2;
> [DRAGON_CAMPAIGN.md §6.9](../../contracts/DRAGON_CAMPAIGN.md#69-audio-composer)). The Bells of
> Evermere adds its bells (great, tubular, hand, a celesta), nine scored tracks on one four-note
> motif, 36 sound effects, the `surf` / `howl` / `icebed` ambience and the frozen year's director
> (§4.3, §5, §6.6; [EVERMERE_CAMPAIGN.md §6.8](../../contracts/EVERMERE_CAMPAIGN.md#68-audio-composer)).
> The page covers the API, the audio graph, how each sound is built and how to schedule, mix and
> test it.
>
> **Audience:** game programmers wiring sound, anyone extending the sound set, and AI agents.
>
> **Source of truth:** [`src/engine/audio/AudioSystem.js`](../../../src/engine/audio/AudioSystem.js);
> Vanquish the Evil Dragon's audio is one chunk imported on first use (§1): its sound recipes and
> crowd / blaze layers in [`src/engine/audio/VanquishAudio.js`](../../../src/engine/audio/VanquishAudio.js)
> (the chunk's one door), its scores and their instruments under `src/engine/audio/vanquish/`
> ([`ScoreKit.js`](../../../src/engine/audio/vanquish/ScoreKit.js) — the event contract —,
> [`Scores.js`](../../../src/engine/audio/vanquish/Scores.js), `ScoreVoices.js`, `RenderKit.js`,
> `MusicRenders.js`); The Bells of Evermere's is a second pack beside it (§1):
> [`src/engine/audio/EvermereAudio.js`](../../../src/engine/audio/EvermereAudio.js) and
> `src/engine/audio/evermere/` ([`Scores.js`](../../../src/engine/audio/evermere/Scores.js),
> `Bells.js`, `Sounds.js`) on the same score kit. Game-side mixing lives in
> [`src/game/AudioDirector.js`](../../../src/game/AudioDirector.js).
> Contract: [ARCHITECTURE.md §4.1 (audio)](../../../ARCHITECTURE.md).
>
> **Related:** [modules index](README.md) · [core.md](core.md) (Engine systems) · [GAME.md](../GAME.md)
> (AudioDirector, music toggle) · [PLAYING_THE_GAME.md](../../user/PLAYING_THE_GAME.md) (M = music) ·
> [KNOWN_ISSUES.md](../../ai/KNOWN_ISSUES.md)

---

## 1. At a glance

```js
import { AudioSystem, SFX_NAMES, AMBIENCE_LAYERS } from './engine/index.js';

const audio = new AudioSystem({ volume: 0.6 });
engine.addSystem(audio, 20);                      // update(dt) runs the scheduler
ui.title.onDismiss = () => audio.unlock();        // MUST be inside a user gesture
audio.startMusic();                               // allowed before unlock: remembered
audio.setAmbience({ wind: 0.5, birds: 0.6 });     // remembered too
audio.playSfx('confirm');                         // silent no-op (returns false) until unlocked
```

- `SFX_NAMES` = `['step', 'blip', 'confirm', 'cancel', 'open', 'close', 'chime', 'splash']`
- `AMBIENCE_LAYERS` = `['wind', 'birds', 'crickets', 'fire', 'water', 'crowd', 'blaze']` (the last two:
  Vanquish the Evil Dragon, §5)
- `COMBAT_SFX_NAMES` (35 names, §4.1), `MUSIC_TRACKS` = `['emberfall', 'battle', 'boss', 'dread', 'siege',
  'ascent', 'dragon', 'festival', 'triumph']` and `MUSIC_STINGERS` = `['victory', 'levelup']` (combat
  levels, [COMBAT.md §12](../../contracts/COMBAT.md); the last six tracks §6.2). All four are also
  exported by the engine barrel (`src/engine/index.js`).
- `VQ_SFX_NAMES` (31 names, §4.2) and `MUSIC_ROLE_SECTIONS` (§6.2): Vanquish the Evil Dragon's,
  exported by `AudioSystem.js` only. The names stay there, synchronous for the story parser and the
  checks; what they name lives in Vanquish's chunk (below).
- `EV_SFX_NAMES` (36 names, §4.3), `EV_MUSIC_TRACKS` (`hush`, `waking`, `tides`, `harvest`,
  `rimeholt`, `hushfight`, `guardian`, `hushedking`, `firstspring`; §6.6) and `EV_AMBIENCE_LAYERS`
  (`surf`, `howl`, `icebed`; §5): The Bells of Evermere's, lists of their own (so `MUSIC_TRACKS`,
  `AMBIENCE_LAYERS` and Vanquish's QA keep theirs), exported by `AudioSystem.js` only; what they
  name lives in Evermere's pack.

**The campaigns' packs and the score kit they share.** Since The Bells of Evermere the build has
three lazy audio chunks: Vanquish's pack (`VanquishAudio.js` and `vanquish/Scores.js`, 45.3 kB),
Evermere's pack (`EvermereAudio.js` and `evermere/`, ≈ 48 kB) and the score kit both import —
`vanquish/ScoreKit.js`, `ScoreVoices.js`, `RenderKit.js`, `MusicRenders.js` (74.6 kB, named
`ScoreVoices-*.js` by the bundler). A Vanquish level downloads its pack and the kit (119.9 kB, the
old single chunk's 119.15 kB and the kit's registry); an Evermere level its pack and the kit; a
level of neither downloads none of the three. AudioSystem's door is per pack: `loadVq()` /
`loadEv()`, `packOf(track)`, `_packPrime(pack)` (each pack renders its own sounds only —
`primeSfx()` of one never renders the other's), `PENDING` keeps per pack what an owner wants kept
while its module is on its way. The kit stays Vanquish's code, unchanged in what it renders
(`npm run vq:test`'s section hashes, `toll@<midi>:<decay>`); a pack adds its instruments through
`MusicRenders.registerRendered(kind, { keys, job, play })` (§6.6) and builds its scores with
`buildScoreSections(def, rng, kinds)` (its own kinds table). `node tools/check-chunks.mjs` asserts
the layout (§7).

**Vanquish's module.** The six tracks' scores and instruments, their rendered percussion, the 31
sounds' recipes with their offline renders and the `crowd` / `blaze` layers are one chunk of their
own (119.15 kB, 41.90 kB gzip, since the music overhaul of 2026-10-16; 72.70 kB at the split,
`8eae8ff`), which AudioSystem fetches with a dynamic `import()` of
`src/engine/audio/VanquishAudio.js` the first time a Vanquish track, sound or layer is asked for
(`loadVq`, one for every AudioSystem): a level that uses none of them never fetches it. What stays
in the game chunk every page loads — the names, the loader, the AudioDirector's crowd / blaze
measure, the music-render API and its gate — kept it at 369.31 kB, the +2 kB budget over its size
before the overhaul (367.31 kB at `5f1528d`) with 5 bytes left; with the folded legend's tab it is
370.20 kB; the budget was +5 kB (372.31 kB) from then and is +15 kB, 382.31 kB, since 2026-10-21
(`node tools/check-chunks.mjs`, §7).
`VanquishAudio.js` is the chunk's one door: it holds the sound recipes (`VQ_SOUNDS`), plays them,
builds the layers, wraps `MusicRenders.js`'s music renders (and warms a primed track,
`warmMusic`) and re-exports what AudioSystem and the sandboxes use of the music, which lives under
`vanquish/`:

| Module | Holds |
| --- | --- |
| `vanquish/ScoreKit.js` | the scoring kit and its rules (§6.2): note and chord parsing (`noteNum`, `chordOf`, `mtof`, `pcOf`), the low-interval rule (`LOW_LIMIT`, `clearPair`, `spread`), voice leading (`voice`), `Score` (melodies with their legato, voiced chords, basses, ostinati in a mode, brass clusters by register, rolls, arpeggios, strums), the performance stamped at build (`rr`, `jitter`), `buildScoreSections`; and the contract between the scores and the instruments: the `ScoreEvent` union, `SCORE_KINDS` (18), `ScoreBusName`, `ScoreEqName`, `ScoreFilter`, `ScoreTrackDef`, with QA's helpers (`isHeld`, `scoreLine`, `pitchesOf`, `PERCUSSION_KINDS`, `ROUND_ROBINS`). It imports nothing and touches no browser global, so it runs in Node |
| `vanquish/Scores.js` | the six tracks, their themes, mixes, mix EQs and register plans (`SCORE_TRACKS`) and `scoreTrack(name)`, which builds a track from its seed (AudioSystem's `_combatTrack` builds each when it is primed and keeps it) and throws on an event kind outside `SCORE_KINDS` |
| `vanquish/ScoreVoices.js` | a track instance's buses (`scoreBuses`: the families' sub-buses, the trim, the reverb sends' fader, the percussion's and the distance buses, the LFO bank, the waves) and the score's live instruments (`scoreVoice`: the string section, the solo cello, the fiddle, the brass families with the cuivré horn, the choir, the organ, the drone; §6.3); `warmVoices` (a track warmed before its first start, §6.4); `SCORE_VOICE_QA` |
| `vanquish/RenderKit.js` | the offline render kit of the sounds, the crowd / blaze voices and the music (`Sketch`, `renderMusic`, `VQ_SR`, `VQ_CR`, the seeded noise loops, `hashName`, `rbjInto`), the sounds' render cache and queue (`VQ_CACHE`, `loadRender`) and the page turns every render yields to (`nextTurn`: a MessageChannel) |
| `vanquish/MusicRenders.js` | the rendered instruments (`playRendered`: drums, timpani strokes and rolls, the toll, the tam-tam, the cymbal, the snare, jingles, claps, the lute; their recipes `jobOf`, their keys `eventKeys` / `musicKeys`) and the music lane (`primeMusic`, `musicReady`, `retainMusic`, `musicRenders`, `noteBlock`, `MUSIC_CAP`; §6.4) |

Imports run one way: `Scores.js` imports `ScoreKit.js`; `ScoreVoices.js` imports `ScoreKit.js`
and `MusicRenders.js`; `MusicRenders.js` imports `ScoreKit.js` and `RenderKit.js`; `VanquishAudio.js`
imports them all. Nothing under `vanquish/` imports `VanquishAudio.js` or `AudioSystem.js`, not even
a type (the voices see the AudioSystem through the structural `VoiceHost` / `ScoreHost` types), and
`MusicRenders.js` gets a track's score handed in (`VanquishAudio.js` passes `Scores.js`'s
`scoreTrack`); `tools/check-chunks.mjs` fails a build where a module of `vanquish/` lands in a chunk
of its own (a static import from the game's side). A request before the chunk arrives waits like a
buffer not yet rendered: the playing track goes on until the new one and its renders are there, a
sound plays if the module and its buffer arrive within 0.4 s of its time, a layer is built when the
module is there; `setMusicSection` checks the Vanquish tracks' sections against a table in
AudioSystem (`SCORE_SECTIONS`), so it works before. Tests wait for it (`_vqModule()`).

**Sandbox:** [`sandbox/core.html`](../../../sandbox/core.html). Its gold-bordered panel has sfx
buttons, ambience sliders, a music toggle and an oscilloscope on the master output.
`window.__core.exerciseAudio()` plays everything, and `window.__core.analyzeAudio()` renders
offline and draws a spectrogram. The combat sounds and tracks have buttons in
[`sandbox/combat_fx.html`](../../../sandbox/combat_fx.html) (§7); Vanquish's tracks, sounds and
layers in [`sandbox/vq_audio.html`](../../../sandbox/vq_audio.html) (§7).

```bash
npm run check -- --page=sandbox/core.html --query= --out=core_audio --script=sandbox/core.audio.actions.json
```

> Headless Chrome produces no audible output. The module was verified by offline renders (levels,
> NaN checks, spectrograms), not by ear. See §8.

---

## 2. API

### 2.1 Constructor

```js
new AudioSystem({ volume = 0.6, musicVolume = 0.5, sfxVolume = 0.85, ambienceVolume = 0.7,
                  reverb = 0.32, suspendWhenHidden = true, bpm = 72, context = null } = {})
```

| Option | Default | Meaning |
| --- | --- | --- |
| `volume` | `0.6` | Master volume 0..1. |
| `musicVolume` / `sfxVolume` / `ambienceVolume` | `0.5` / `0.85` / `0.7` | Bus volumes 0..1. Internally multiplied by a make-up trim (music ×2.4, sfx ×1.9, ambience ×1.5). |
| `reverb` | `0.32` | Return level of the global convolution reverb. |
| `suspendWhenHidden` | `true` | Suspends the `AudioContext` while the tab is hidden and resumes it when visible. |
| `bpm` | `72` | Tempo of "Emberfall Evening". Public field, read by the scheduler each tick (the song instance's `bpm` is a getter on it; the combat tracks carry their own fixed tempo, §6.1). |
| `context` | `null` | Use this (`Offline`)`AudioContext` instead of creating one in `unlock()`, for example to render the soundtrack offline in tests (see `prescheduleOffline`). |

Nothing touches WebAudio in the constructor. Everything is created lazily in `unlock()`.

### 2.2 Members

| Member | Kind | Description |
| --- | --- | --- |
| `unlock()` | → `Promise<boolean>` | The first call creates the context (`latencyHint: 'interactive'`) and builds the graph. Every call resumes a suspended context. It resolves to `ready`, or to `false` if there is no WebAudio or creation failed. **Call it from a user gesture** (click or key). Otherwise Chrome logs "AudioContext was not allowed to start". Safe to call repeatedly. |
| `ready` | getter | Context exists, not disposed, and `state === 'running'` (always true for offline contexts). |
| `masterVolume` | get/set | 0..1, smoothed (τ 30 ms). |
| `muted` | get/set | Mutes the master, which keeps playing silently. |
| `musicVolume`, `sfxVolume`, `ambienceVolume` | get/set | Bus levels 0..1 (τ 50 ms). |
| `ambience` | getter | Copy of the current ambience targets `{ wind, birds, crickets, fire, water, crowd, blaze }`. |
| `playSfx(name, { volume = 1, pitch = 1, pan = 0, delay = 0 } = {})` | → boolean | Plays a one-shot from `SFX_NAMES`, `COMBAT_SFX_NAMES`, `VQ_SFX_NAMES` or `EV_SFX_NAMES` (an Evermere sound also drops a re-trigger within its recipe's `gap`, §4.3). `volume` is a multiplier, `pitch` a frequency ratio (min 0.05), `pan` is −1..1 and `delay` is in seconds. Returns `false` when not ready, rate-limited, over the voice cap, or for an unknown name (which also logs one `console.warn` per name). A VQ sound whose buffer is still rendering plays when it arrives if that is within 0.4 s of its time (§4.2). |
| `primeSfx(names?)` | → `Promise<number>` | Renders Vanquish's buffers now (default: every `VQ_SFX_NAMES` sound and the crowd / blaze voices) instead of on first use; resolves with the milliseconds it took. Works before `unlock()`; the buffers are shared by every AudioSystem (§4.2). |
| `vqRenders` | getter | `{ buffers, bytes, mainMs, maxBlockMs, slow, music }` of the VQ sound renders (shared by every AudioSystem): buffers made, sample bytes, the main thread's time building their graphs and finishing them, its longest block, the blocks over 6 ms; `music` the score's renders (MusicRenders.js `musicRenders`, §6.4): `{ buffers, bytes, mainMs, maxBlockMs, missed, waitMs, primed }` — buffers and sample bytes resident now, the main thread's time and longest block (renders and the warm), notes skipped for a missing buffer, the milliseconds this system's last score-track start waited for its renders, the tracks whose sets are all resident — and, diagnostics, `renderMs`, `slow` (blocks over 6 ms, each label ending in "N ms"), `retained` (each owner's tracks) and `tracks` (per track primed: `{ keys, bytes, ms, ok }`). Before Vanquish's module has arrived `music` holds only those seven fields, all zero or empty (`renderMs`, `slow`, `retained` and `tracks` absent). |
| `primeMusic(track)` | → `Promise<{ ok, failed }>` | Renders every buffer a campaign's score track (Vanquish's, Evermere's: its pack imported first; a name may carry a section, `'hushedking.rest'`) plays (every key of every section, read with each section's tempo), ahead of its first note; works before `unlock()`, and the buffers belong to no context. Any other track resolves at once without fetching Vanquish's module; a score track imports it first (once). Then it builds the track's score (`_combatTrack`) and — this system playing live — warms the track for its context (§6.4), so the first `startMusic` does not compile the instruments or make their waves in one call. Never rejects: `failed` names the keys that could not be rendered (the track itself when the module or its score could not be loaded). The same track asked again while it primes gets the same promise. |
| `musicReady(track)` | → boolean | Whether a track can start at once: true for every track that renders nothing (all but Vanquish's score tracks); for a score track false until Vanquish's module has arrived (it asks, it never fetches), then whether every buffer of the track is resident. |
| `retainMusic(owner, tracks)` | | Keeps the rendered music of `tracks` for `owner` (per pack: what an owner keeps of one campaign's tracks is left to that pack's calls — MusicRenders.js `retainMusic` replaces only its own source's) (`'level'`: the level played, `Game._buildLevel`; `'next'`: the level a campaign builds ahead; `'story'`: a story run's music lines) instead of what that owner kept before; a set no owner keeps is freed once nothing plays it and it has not been used for 10 s, and above 32 MiB resident the least recently used sets nobody plays go first (§6.4). Tracks that render nothing are left out; with none left and the module not loaded it returns at once (while the module is on its way, each owner's latest wish is handed over when it arrives). |
| `setAmbience(levels, { replace = false, fade = 2.5 } = {})` | | Sets layer levels 0..1. **Only the layers you pass change**; `replace: true` fades the others to 0. `fade` is the approximate crossfade time in seconds (min 0.05). Remembered before unlock. |
| `startMusic({ fade = 2.5, track, section } = {})` | | Starts music with a fade-in. A section — `section`, or a track name's own (`'hushedking.rest'`: the story's one-word `music` line) — starts the new track there, or moves the playing one there at the next bar; without one an Evermere region track starts where its level stands (`frozen` while the thaw field is frozen, §6.6). Before unlock it only records the wish, and playback starts on unlock. `track` is one of `MUSIC_TRACKS`; **without it the last requested track plays** (initially `'emberfall'`), so the unlock / resume path and `toggleMusic()` restart what was playing. The track that already plays is a no-op; a **different** track crossfades: the playing one takes the stop path with `fade` while the new one fades in over the same time. A Vanquish score track **waits for its renders** (`primeMusic`, asked for here if nobody did): the playing track goes on until they are there (the wait: `vqRenders.music.waitMs`); after a failed prime it starts anyway, logs once, and the notes without a buffer are skipped and counted. An unknown track logs one warning and changes nothing. |
| `stopMusic({ fade = 2.5 } = {})` | | Fades out and stops scheduling — every fader of the instance (a score track's reverb sends too: `m.faders`), its modulators (`m.sources`) stopped at the fade's end. Nodes are disconnected `fade + 4` s later. The requested track is remembered. |
| `musicPlaying` | getter | Reports **intent**: already `true` after `startMusic()` before unlock. |
| `musicStopped` | getter | `true` from a `stopMusic()` (a story's `music off`, the player's toggle) until the next `startMusic()`: a written silence. The game's own start of the level's track at the first gesture (`Game._armAudioUnlock`) leaves it alone; a start still waiting for its renders when the stop comes is cancelled (it checks the wish when they arrive). |
| `musicTrack` | getter | The requested track while music is wanted, else `null`. |
| `musicSection` | getter | `'A'` / `'B'` (`'C'` on `'dragon'`) of a playing combat or score track, else `null` (diagnostics). |
| `evPack` | getter | Evermere's pack (EvermereAudio.js) once it has arrived, else null — asking for it (once): the AudioDirector's `direct` on an Evermere level, tests. |
| `setMusicSection(name)` | | (An Evermere track takes any name before it plays — it starts in it if it has it —, a playing one only a section it has.) A section of the current track (`'A'`, `'B'`; `'dragon'` also `'C'`): it switches at the next bar line (§6.1, §6.2); ignored by `'emberfall'` and by names the track lacks. Remembered for that track until another track starts. |
| `playStinger(name, { volume = 1 } = {})` | → boolean | `'victory'` (4-bar D-major fanfare) or `'levelup'` (a harp arpeggio and bells) over the music, which is ducked to 30 % underneath and swells back. Silent (`false`) before unlock and while the music is off. |
| `toggleMusic()` | → boolean | Start (the remembered track) or stop, returns the new state. |
| `update(dt)` | | Runs the music and ambience scheduler (engine-system compatible). |
| `prescheduleOffline(seconds)` | | Offline contexts only: runs the schedulers over `[0, seconds)` before `startRendering()`. |
| `dispose()` | | Stops the timer, removes the visibility listener, tears down layers and closes the context unless it was provided or is offline. Idempotent. |

---

## 3. Audio graph

```mermaid
flowchart LR
  subgraph voices
    S[sfx voices] --> SP[per-voice StereoPanner]
    A[ambience layers] --> LG[layer gain]
    M[music: harp · pad · flute buses<br/>+ taiko · bass on combat tracks<br/>score tracks: family sub-buses → trim → 32 Hz low cut] --> MO[music out gain]
    C[combat sfx voices] --> CP[shared panner bank<br/>9 positions, dry / wet]
  end
  SP --> SFX[sfx bus<br/>0.85×1.9]
  CP --> SFX
  CP -. wet bank, send 0.35 .-> RIN
  M -. a score track's family sends, via wetFade .-> RIN
  SP -. optional send .-> RIN
  LG --> AMB[ambience bus<br/>0.7×1.5]
  MO --> MUS[music bus<br/>0.5×2.4]
  MO -- send 0.55, a combat or score track 0.4 --> RIN
  SFX --> MIX[mix]
  AMB --> MIX
  MUS --> MIX
  SFX -- send 0.22 --> RIN[reverb in]
  AMB -- send 0.12 --> RIN
  RIN --> HP[highpass 160 Hz] --> CONV[Convolver<br/>generated IR 2.8 s] --> ROUT[reverb out 0.32] --> MIX
  MIX --> COMP[Compressor<br/>−14 dB, knee 12, ratio 3,<br/>attack 6 ms, release 250 ms] --> MASTER[master gain] --> OUT((destination))
```

- **Impulse response** (`_makeImpulse(2.8, 2.3)`): stereo, 14 ms pre-delay, 10 sparse early
  reflections, and an exponentially decaying noise tail that gets darker over time (the lowpass
  coefficient drops with time), with a 100 ms fade at the end. Each channel is seeded differently.
- **Noise sources** built once at unlock: 2 s of white noise, and 6 s of brown noise made
  seamless by removing the end-to-end drift and the DC offset. Both are seeded, so the sound is
  deterministic.
- All randomness uses `mulberry32` seeds, never `Math.random()`.

---

## 4. Sound effects

| Name | Synthesis | Min re-trigger (s) |
| --- | --- | --- |
| `step` | Bandpassed white-noise tick (≈1050 Hz × random rate 0.82–1.18) plus a sine thump sweeping 125 → 58 Hz. The pan alternates left and right each step. | 0.045 |
| `blip` | Soft triangle (≈1150 Hz) plus a square an octave below through a 2.6 kHz lowpass, ~70 ms. Dialog typewriter tick. | 0.018 |
| `confirm` | Two inharmonic bell notes (MIDI 81 then 88, 75 ms apart). | 0.05 |
| `cancel` | Two descending triangle notes (MIDI 76 → 69) through a lowpass. | 0.05 |
| `open` / `close` | Karplus-Strong harp glissando up / down a D-scale (9 notes, 34 ms apart, pan sweep). `pitch` becomes a semitone transpose. | 0.08 |
| `chime` | Bell arpeggio (MIDI 86, 90, 93, 98) plus five high sine sparkles. | 0.1 |
| `splash` | White noise with a lowpass sweeping 6.5 kHz → 380 Hz, plus six rising sine "droplets". | 0.08 |

- **Bells** (`_bell`): four decaying sine partials at ratios 1, 2.0, 2.76 and 5.4.
- **Voice cap:** `playSfx` refuses when more than 96 tracked voices are alive. Each helper
  node group counts, so the cap is approximate. Music notes are dropped above 1.5 × 96.
- **Cleanup:** sources disconnect `onended`. Panners with reverb sends disconnect by
  `setTimeout` relative to the voice's scheduled start, so a `delay`ed sfx is not cut off.

How the demo uses them (see [GAME.md](../GAME.md)):

- `step` from the player's footsteps ([`src/game/Player.js`](../../../src/game/Player.js)).
- `blip` from the dialog typewriter (`ui.dialog.onChar`, every other character).
- The dialog's own sounds through `ui.dialog.onSound`.
- `open` / `close` when the world map opens or closes.
- `chime` when resting at the inn.

Scripted conversations can also play sounds (`sfx('chime')` in
[`src/game/dialogue.js`](../../../src/game/dialogue.js)), and so can examinable level objects
through their `sfx` field. Emberfall's well has `"sfx": "splash"`.

### 4.1 Combat sound effects (`COMBAT_SFX_NAMES`, combat levels)

A separate list, so `SFX_NAMES` keeps its 8 names. Each is a small synth of **at most 6 nodes
per play** (noise bursts through swept filters, pitch-dropping sine thumps, triangle rings, a
few FM / LFO voices; no raw square waves), seeded by its own RNG (`_crng`, never the shared
`_rng` the song and ambience use). The voices end in a **shared bank of stereo panners**
(9 fixed positions −0.8 … 0.8, a dry bank and a wet bank with a 0.35 reverb send) that is built
on the first combat sound, so peaceful levels never create it. Min re-trigger 30–60 ms (`hit`,
`coin` 30 ms). Combat plays them through `ctx.sfx(name, x, z)`: pan from the event's screen x,
volume by distance, ±4 % seeded pitch jitter (COMBAT.md §12.1).

| Group | Names (synthesis) |
| --- | --- |
| Player | `swing` (bandpass-swept whoosh + a faint steel zing), `swingHeavy` (lower, slower whoosh + sub), `hit` (170 → 52 Hz thump + filtered crack), `crit` (heavier thump, crack and a short metallic ring), `hurt` (dull blow + falling "oof" tones), `dodge` (airy roll whoosh + landing scuff), `perfect` (G6 / D7 bell dyad over a descending swish, wet), `whirl` (whoosh whose band spins at 11 Hz), `bolt` (rising fiery whoosh + tone), `boltHit` (small fire burst), `nova` (deep boom, falling air, D6 shimmer, wet), `drink` (three gulps + a sparkle, wet), `guard` (metallic clank + click) |
| Enemies | `enemyAlert` ("!": two rising blips), `windup` (charging whoosh + rising rumble), `arrow` (bow twang + whistle), `arrowHit` (thunk), `hexBurst` (flame eruption + boom, wet), `slimeHop` (squishy boing + squelch), `batScreech` (thin band-limited FM chirp), `boarSnort` (two nasal snorts), `boarCharge` (ground rumble + squeal), `stun` (dizzy warble), `enemyDie` (poof + falling blip) |
| Boss | `bossRoar` (1.3 s saw + brown-noise growl through a wobbling lowpass, wet), `slam` (huge thud + falling debris air, wet), `rockToss` (heave swoosh), `gateClose` (ember wall roar, then a stone thud, wet) |
| Loot / progress | `pickup` (two harp plucks from the song's Karplus-Strong cache), `coin` (bright two-step ding), `chestOpen` (lid creak, then a rising sparkle arpeggio, wet), `waystone` (D5 + A5 crystal with an airy shimmer, wet), `levelup` (rising D-major arpeggio + sparkle tail, wet), `playerDown` (a falling, softened sigh + thud, wet), `heartbeat` (low "lub-dub" with a quiet octave for small speakers) |

**Envelopes and tails** (the combat audio QA of 2026-09-28, KNOWN_ISSUES COMBAT-11): every
`env()` gain starts at 0 (with an attack delay it used to sit at the default 1.0 until the
envelope began — `swingHeavy` played a 20 ms full-gain 110 Hz blip, `arrow` 20 ms of raw noise);
a `bump()` re-trigger first releases a still-ringing bump over ≈ 6 ms (τ 1.2 ms) instead of
jumping to 0; every voice decays ≥ 60 dB before its `stop()` (16 sounds were cut 32–50 dB under
their peak). `boarCharge`, `bossRoar` and `gateClose` rumble on `_combatBrown()`: a 2 s seeded
brown-noise buffer high-passed at ≈ 35 Hz (two one-pole stages, a seamless loop), built on the
first of them (≈ 1–3 ms, ≈ 350 kB); `_brown`, the ambience, `SFX_NAMES`, the buses, compressor
and reverb are unchanged. `boarCharge`'s share below 40 Hz fell from 30.5 % to 2.8 %.

**Levels** — BS.1770 momentary loudness max (LUFS M) at the in-game call volumes, measured by
[`sandbox/combat_audio.html`](../../../sandbox/combat_audio.html); the song is −19.5 LUFS integrated:

| Role | Sounds (LUFS M) |
| --- | --- |
| Feedback | `hit` −23.0, `crit` −19.1, `hurt` −20.2, `boltHit` −24.3, `enemyDie` −27.2 |
| Actions | `swing` −31.8, `swingHeavy` −27.8, `dodge` −34.5, `whirl` −24.3 |
| Big moments | `nova` −18.3, `bossRoar` −17.4, `slam` −17.5, `gateClose` −17.6, `waystone` −17.9, `perfect` −19.2, `levelup` −19.3, `playerDown` −17.9 |
| Loot | `coin` −29.4, `pickup` −35.3, `chestOpen` −21.5 |

The big sounds were brought down 1–4 LU (`nova` −14.2, `bossRoar` −13.9, `slam` −15.4 before) and
`perfect` / `levelup` 3 dB softer: their 2–6 kHz band was 5 dB above the brightest peaceful sound
(now −30.3 / −30.5 dBFS against `splash`'s −32.9). Offline peaks (`sandbox/combat_fx.html`, sfx
volume 0.85, reverb 0) stay 0.096–0.545, no NaNs, no clipping.


### 4.2 Vanquish the Evil Dragon's sound effects (`VQ_SFX_NAMES`)

A third list, so `SFX_NAMES` and `COMBAT_SFX_NAMES` keep their names; `playSfx` takes all three.
Each sound is a seeded synth **rendered once into an AudioBuffer** (one to three variants, one
picked per play) and played through the combat panner banks: **two nodes per play** (a buffer
source and its gain), ±2 % seeded pitch on top of the caller's.

**Rendering, off the main thread.** A recipe (`VQ_SOUNDS`) builds a graph in an
`OfflineAudioContext` (`Sketch`: band-limited oscillators, two seeded noise loops, biquads, formant
banks, modal partials, pitch thumps, noise bursts) at 24 kHz (16 kHz for the dull ones, 12 kHz for
the crowd's babble); the audio rendering thread renders it. JavaScript only draws the control
curves and finishes the result: a mono render's second channel is a saturation bus (normalised,
`tanh`, an optional lowpass and an envelope after it, so a roar keeps its swell), then DC is
blocked, a raised-cosine fade closes the last 12 % (60–350 ms) and the level is normalised (in
slices of 8 192 samples).
Point curves and envelopes become native automation events; only computed curves are sampled
(200 Hz) — Chrome hands a sampled curve over at ≈ 0.5 µs a point. Graph building and finishing
yield to the page every ≈ 3 ms (`Sketch.pace`, when one is due: `Sketch.due()`); a yield is a
message through a MessageChannel (`RenderKit.nextTurn`), never a timer — Chrome holds a hidden
tab's timers to about one wake-up a second, which would stall a render for minutes. The noise loops
are made the same way. The buffers belong to no context: `VQ_CACHE` shares them between every
AudioSystem, renders run one after another, a sound's `deps` first (the far roar plays the
roar's buffer). All 31 sounds and the 3 voices (54 buffers): ≈ 1.6 s of background rendering
offline, ≈ 5 s beside live audio; ≈ 175–210 ms of main thread in blocks of ≤ 5 ms; ≈ 8.5 MB of buffers.

**When.** The first Vanquish track, sound or `crowd` / `blaze` level imports the module and asks
for every render (`_vqPrime`), so the next sound plays at once; `primeSfx()` does it on demand. A
sound asked for before its buffer exists plays when it arrives if that is within 0.4 s of its time,
else it is dropped (a crowd cry or a timber crack is skipped). On a campaign level the AudioDirector's
first crowd / blaze levels, set during the level's build, start it before the first frame.

| Group | Names (synthesis) |
| --- | --- |
| The dragon | `roar` (a rattling 44–60 Hz growl through an "oar" throat, a scream at 3.9× through an opening "aar", breath, a chest thump; saturated, then its swell; 3.4 s, wet), `roarFar` (the roar's buffer dulled by two lowpasses with two echoes, played at 0.92), `wingbeat` (a leathery downstroke whoosh 200 → 540 → 150 Hz, the pushed air, the membrane's snap; 2 variants), `fireballFall` (a falling whistle 2.3 kHz → 640 Hz and a roaring crackling crescendo; **its end, at 1.3 s, is the impact** — play `explosion` there), `explosion` (crack, a 95 → 30 Hz boom and its octave, the blast, a wavering rumble, the fire's whoosh, debris; 3 variants, wet), `fireRoar` (a flame eruption: the ignition's whoomph and thump, a turbulent roar, crackles), `breath` (fire breath: a turbulent jet over a low roar and a growl), `quake` (a wavering 42–120 Hz rumble, grinding rock, cracks, pebbles) |
| The swordmaster | `swordWave` (Dragonfang Wave: a ringing shing, a long resonant rush, a whistle, a thrum), `bladeStorm` (Tempest Edge: three storms of swishes and glints over a spinning wind), `skyfall` (Skyfall Judgement: a rising charge, then a boom, a crack, a ringing clang, a D-major shimmer, debris) |
| The cleric | `holyBolt` (a bright bell-like ting, an airy rise, sparkles), `holyPillar` (Judgement: a great sweet bell, a rising pillar of air, a G-major shimmer, a soft boom), `sanctuary` (a warm D-major swell, a harp-like arpeggio, sparkles, the circle's hum) |
| The ice mage | `iceShard` (a crystalline tsing with a beating partial, an icy whoosh, frost hiss), `blizzard` (two howling winds whose pitch swirls, gusts, hiss, tinkling ice), `iceSpike` (Glacial Tomb: a crack and thump, six spikes, a shattering tail, a crunch), `freeze` (ice crackling faster and faster, a rising glassy shimmer, a final tink) |
| The greatshield | `shieldBash` (a thump, a steel clang, a crack; 2 variants), `taunt` (a war cry "HAAH!" — a rough formant voice — with a clang), `earthshatter` (a slam, five stone spikes in turn, rumble, pebbles), `ward` (a shimmering, beating A-major hum, a glassy sweep, a bell) |
| The village | `cheer` (a crowd's "aah" swelling under fourteen voices' shouts, whistles, claps; stereo), `firework` (the rising whistle, the burst, a long crackling glitter; 2 variants), `scream` (a woman, a man, a child: rough formant voices with an irregular vibrato; also the crowd's cries), `crash` (a building giving way: timber cracks, a splintering creak, three thuds, debris, dust), `wallHit` (a monster striking a house wall: a thud, a wooden knock, splinters, grit; 3 variants) |
| The monsters | `growl` (a brute: a rattling low voice through an "oh"; 3 sizes), `yip` (a kobold; 3), `screech` (a whelp: a raspy, wavering high cry; 2), `cackle` (an ember imp: six falling "hee"s; 2) |

**Levels** (`sandbox/vq_audio.html`, volume 1, the game's mix; momentary max against the song's
integrated loudness, the combat sounds' role windows): big moments +0.3 … +1.6 LU (`roar` +1.6, as
`bossRoar` +1.1; `explosion` +0.8, `skyfall` +0.9, `firework` −1.9), the heroes' actions −3.7 …
−5.5 LU (`whirl` −4.9), `shieldBash` −2.3 LU (feedback), cues −2.5 … −6.0 LU. True peak ≤ −6.6 dBTP,
the share below 40 Hz ≤ 13 % (`earthshatter`), 2–6 kHz ≤ the brightest peaceful sound + 3 dB.

### 4.3 The Bells of Evermere's sound effects (`EV_SFX_NAMES`)

A fourth list, rendered and played like Vanquish's (§4.2) by Evermere's pack: each a seeded synth
(`evermere/Sounds.js` `EV_SOUNDS`, drawn into RenderKit.js's `Sketch`) rendered once into shared
buffers (`VQ_CACHE`, the kit's), one to three variants, two nodes a play through the combat panner
banks, ±1 % seeded pitch on its own RNG (`a._evrng`: Vanquish's `_vrng` is never drawn) — except
the `tuned` ones, the sounds on the motif's pitches (the bells, the fork, the memory, the motif),
which play at the caller's pitch exactly. A recipe's `gap` is its shortest re-trigger
(AudioSystem's default for these names is 0.02 s). The pack primes only its own sounds and voices
(`primeSfx()`: 56 buffers, 12.9 MiB). The bells share their drawing
with the music's (`evermere/Bells.js`, §6.6): the Season Bells' toll strikes D3 with the major tierce
and the Hush Bell's the same pitch with the minor — the same bronze, recast.

| Group | Names (synthesis) |
| --- | --- |
| The bells | `bellToll` (a Season Bell tolled: D3, the major tierce, the hum ringing ≈ 20 s, the clapper's thump and clank, the swing — the pitch ± 0.2 % and the brightness ± 24 % at a 2.6 s period; 16 kHz; the other Season Bells play it at their note of the motif: `BELL_PITCH` — the shrine's A3 × 2^(7/12), the lighthouse's F♯3 × 2^(4/12), the abbey's B3 × 2^(9/12), the citadel's and the town's D3 × 1), `bellTollBlack` (the Hush Bell: the minor tierce, more hum, the prime and tierce beating roughly, the crack's rattle buzzing at 27 Hz), `hushToll` (the Hush Bell's three strokes 0.9 s apart, far — low-passed at 1.4 kHz — for Rimeholt's and the court's toll: play it once a toll), `waysideChime` (a small bell on a post, A5, struck and swinging back; the three chimes in the motif's order at `CHIME_PITCH`: × 1, × 2^(−3/12), × 2^(2/12)), `tuningFork` (Tin's fork: Rest's note D5 — measured 587.4 Hz —, pure, a clang at the strike), `memoryChime` (the motif's three notes on the celesta and a halo of air — and no fourth), `motif` (the forge's opening, after a `hammerHit` on the blank: three handbells on A5 F♯5 B5 — measured 880 / 740 / 987.7 Hz — with a celesta's ghost an octave above, the last ringing on unanswered), `bellTollFar` (a Season Bell far off: D3 low-passed at 1.1 kHz, softer, 12 s — the Frost Gate's three tolls: call it at the bell's `BELL_PITCH` and its side's `pan`) |
| The bellwarden | `peal` (three handbells on the motif's notes in a breath and a rush thrown forward), `tollBell` (the spectral bell, every 1.5 s: a small great bell on D4 and a ghost's tubular shimmer), `carillon` (four bells 0.2 s apart on the motif's four notes — A F♯ B D —, then at 0.8 s the last chord: the four an octave up, a boom, a shimmer), `markPop` (a resonance mark consumed: a bright ding and a pop), `hammerHit` (a thump, the bronze head's ring, a tick of frost; 3 variants), `hammerSlam` (a heavy thud, the anvil-deep ring, a crack of ice, debris) |
| The thaw | `thawSweep` (the front starting: a sub-bass swell from 0.25 s, a glassy shimmer rising, the air opening, tinkles of melting ice), `iceCrack` (a snap, the ice's singing chirp 3.4 kHz → 520 Hz, a knock; 3 variants), `iceBreak` (a great crack and its boom, a shattering, chunks, the water under it), `drip` (a meltwater "plip"; 3 variants), `fallsBreak` (a frozen fall breaking: a crack, the water bursting through, ice), `millStart` (a windmill's creak, its gears quickening, the sails' first sweeps), `windGust` (a gust through a moving band, a whistle on it), `braziersLit` (the ignition's whoomph, the fire catching, a warm D–A shimmer) |
| The foes and the bosses | `wolfHowl` (a frost wolf: a rising, then long falling breathy "oo"; 2 voices), `crowCaw` (a rime crow's harsh nasal "kraa", once or twice; 3 variants), `crowFlock` (wings flurrying off, caws among them), `gulletRoar` (a deep bubbling roar from under the ice), `tentacleSlam` (a wet slap, a heavy thud, the ice cracking, a splash), `reap` (the Mawkin's scythe: a great sweep, straw, a cold shing), `crownShatter` (the frost crown: a crack, glass and ice bursting, a low boom and a D-major ring left in the air), `gullCry` (a gull's "kee-ow" or its laughing call), `stagBellow` (Rimehart: a deep, hollow, breathy stag's roar through an "o-a-u" throat, ≈ 1.4 s, the frost in its breath crackling as it dies), `wolfSnarl` (a low rattling growl and a snap of breath; 2 voices), `frostBreath` (a cold blast: a hiss sweeping down, ice tinkling in it), `shardSpit` (a throat's hard "tchk", the shard whistling off; 2 variants), `hushSeal` (a hushguard re-sealing: crackles quickening and rising, a glassy shimmer drawing in, a clink on F6), `cantorHush` (a breathed "shhh" over two hummed voices, D3 and F3, a handbell touched and damped) |

**Levels** (`sandbox/ev_audio.html`, the game's mix, momentary max against the song's integrated
loudness, COMBAT.md's role windows and a `quiet` one of this page's, −28 … −8 LU, for the drip and
the mark): see §6.6's measured table for the numbers of the last run.

---

## 5. Ambience layers

`setAmbience` sets a target per layer. Each change calls `setTargetAtTime(level × LAYER_GAIN,
now, fade / 3)`, so the fade reaches about 95 % in `fade` seconds. A layer's nodes are created
the first time its level rises above 0.001. After it fades to 0 and has been silent for
`fade × 2 + 1` s, it is torn down.

| Layer | Gain at level 1 | Built from |
| --- | --- | --- |
| `wind` | 0.62 | Brown noise through a bandpass (380 Hz, swept ±210 Hz by a 0.071 Hz LFO). A 0.13 Hz gust LFO on gain and a 0.043 Hz pan drift, plus an airy whistle (white noise, narrow 1.3 kHz bandpass, swept). |
| `birds` | 1.5 | Scheduled calls through a 1.4 kHz highpass. Three species: a descending trill, a two-tone "tee-yoo" whistle and an FM warble. Random pan and distance. The mean interval shrinks as the level rises. |
| `crickets` | 0.95 | Three sine voices (4420, 4780, 3960 Hz) gated into pulse trains (3, 4, 2 pulses every 0.64, 0.83, 1.07 s), plus a distant chorus of bandpassed noise at 5.2 kHz. |
| `fire` | 0.29 | A lowpassed brown-noise rumble (170 Hz, two slow LFOs), a bandpassed hiss (2.6 kHz) and Poisson crackles (rate `4 + 10·level` /s, 25 % arrive in clusters of 2–4). |
| `water` | 0.62 | Two bandpassed flows (brown at 520 Hz and white at 1.65 kHz, each LFO-swept) plus Poisson bubbles (rate `2.5 + 6·level` /s). |
| `crowd` | 0.3 | A frightened crowd (Vanquish): two looped stereo babble beds (`walla`: four synthetic voices of quick raised syllables each, 12 kHz, the loop's end crossfaded into its start; one at rate 0.97 so the loops drift) under a 0.11 Hz swell, and scheduled cries — screams, a cry for help, a child's sobbing wail (VQ buffers, rate `0.3 + 1.6·level` /s, random pan and pitch). |
| `blaze` | 0.38 | A big fire (Vanquish): a deep turbulent roar (brown noise at rate 0.7 through a 300 Hz lowpass and a 45 Hz highpass, three LFOs), a breathing mid band (750 Hz, swept), a hiss; scheduled crackles (rate `10 + 22·level` /s, clustered), knot pops (a low thump with a crack) and cracking timber (VQ buffers). |

The Bells of Evermere's layers (`EV_AMBIENCE_LAYERS`, built by its pack, `EvermereAudio.js`
`buildLayer` / `scheduleLayers`, on its own RNG `_evrng`; `LAYER_GAIN` its own):

| Layer | Gain at level 1 | Built from |
| --- | --- | --- |
| `surf` | 0.5 | A rendered 12 s stereo loop of two waves (the swell's roar opening, the crash, the foam, the backwash's pebbles; its end crossfaded into its start) played twice, apart in time and rate (× 0.94), under a 0.05 Hz swell; the gulls scheduled into it (`gullCry`'s buffers, more with the level) |
| `howl` | 0.5 | A winter wind, live: two resonant bands of brown noise moaning slowly (≈ 280 and 430 Hz, Q 9–11, swept ± 70–110 Hz), a whistle sweeping around 1.7 kHz, slow gusts |
| `icebed` | 0.6 | A faint hiss of wind over the ice; scheduled creaks (a strained low groan with a ping), the ice's singing pings, bright crackles — and with `PARAMS.melt` the thaw's drips (`drip`'s buffers) and quick crackles, panned around `PARAMS.pan` |

The pack's `PARAMS` (`melt`, `pan`, `crows`: the crows calling over thawed fields, `crowCaw`'s
buffers into the ambience bus) are set by its `direct` — **the frozen year's director**, which the
game's AudioDirector calls after its own mix on a level with a `frost` or a `season` (its `env`:
the game's `envNow`; the pack is fetched on such a level only, `audio.evPack`): from the camera's
focus and the thaw field (`thawField.at`, `frozen`) it silences the birds and the crickets where the
year is frozen, the water where it is iced (`1 − at(nearest water)`) or the level's water has not
broken yet (`thawField.ice`, the thaw's clock of it: the larger of the two) and the falls a
`frost.falls` level froze; it raises the `howl` (0.34 cold, + 0.2 high up, + 0.3 in snow; at least 0.55 × in
winter) and the `icebed` (0.15 everywhere frozen, up to 0.8 by the ice); it finds the front's band
in the field on three rings around the focus — its `melt` (0..1, the bed's drips) and its `pan`
(−1..1 on the screen's right, CameraRig's basis from `uCameraYaw`: toward the running front's
nearest point, `thawField.nearest`, else the band's side) —; it eases the season's beds in over 4 s as the front passes (`thawEase`):
the birds (spring — a dawn chorus before nine), the `surf` (summer: the level's water is the sea, the
river layer × 0.35), the wind in the wheat and the crows (autumn); and it moves a region's track from
its `frozen` section to its season's at the next bar when the front has reached the camera (§6.6).
A level without `frost` or `season` never calls it: its mix and its levels' keys are as before.

`crowd` and `blaze` draw from their own seeded RNG (`_vrng`), so the shared `_rng` sequence of the
song and the old layers is unchanged; their voices are rendered with the VQ sounds (§4.2) — a layer
created before its babble buffers arrive starts them when they do, and skips cries meanwhile.

The demo's `AudioDirector` recomputes the mix from time of day, weather and the distance to
fires and water, and calls `setAmbience(levels, { fade: 0.6 })` (see [GAME.md](../GAME.md)). It
also sets `crowd` and `blaze`, measured from the camera's focus (a cutscene hears what it shows):
each panicking villager (`Npc#panicking`: the `panic` behaviour, there, not talking, not held by a
script; a cowering one at 0.45) adds a voice that fades out by 34 u and the level saturates (`1 − e^(−voices / 3.4)`: ≈ 0.6 at
three near voices); the big fires' roars (`blazeOf`: a `fire` object by its kind and size — a
brazier and embers only crackle —, a house by `opts.burning`) add up the same way and fade by
30 u, and the nearest within 12 u raises the `fire` layer's crackle. A level without villagers in
panic or big fires gets 0 for both and creates nothing.

---

## 6. Music: "Emberfall Evening"

- **Form:** 72 bpm (`bpm`), 4/4. A 2-bar intro on Dm (harp and pad only), then a looping
  16-bar main section:
  - **A** (bars 1–8, D dorian): Dm · C · G · Dm · F · C · G · Am, with add9 / maj7 colours.
  - **B** (bars 9–16, D mixolydian): D · C · G · D · Em · G · C · D.
- **Harp:** rolling triplet-eighth arpeggios (12 notes per bar from three patterns), with the
  bass on beat 1 and a softer fifth or octave on beat 3. Velocity and timing are slightly
  humanised (seeded jitter ±6 ms). Pan follows pitch. Harp bus: lowpass 4.2 kHz.
- **Pad:** per note, two detuned saws with a stereo spread through a "breathing" lowpass
  (650 → 1350 → 800 Hz). Slow attack (≤ 1.2 s), release τ 0.45 s.
- **Flute melody** (47 notes over the 16 bars, the `MELODY` table): a sine plus 16 % triangle, vibrato (~5.1–5.5 Hz)
  that fades in after the attack, and bandpassed breath noise. Flute bus: lowpass 3.4 kHz.
- **Harp voice:** `_harpBuffer(midi)` pre-renders a Karplus-Strong plucked string at **32 kHz**:
  - The excitation is a two-pole lowpassed noise burst (brighter for high notes), with a
    pluck-position comb at 14 % and DC removal.
  - The feedback loop uses a linear-interpolated fractional delay and two-point averaging, with
    decay tuned to t60 = 75 % of the duration.
  - The result is normalised, with a 56-sample fade-in and a 25 % fade-out tail.
  - Buffers are mono, `clamp(3.4 − (midi − 38) × 0.045, 1.1, 3.2)` s long (1.6–3.2 s for the
    notes actually played) and cached per MIDI note. The
    song uses 23 distinct notes (MIDI 36–72), about 7.7 MB of Float32 samples once all are
    rendered; the `open` / `close` glissandi add up to 4 more (74, 76, 77, 79). Each buffer is
    rendered synchronously on first use (the builder measured about 0.5–1 ms per note), so the
    cost is spread over the first bars, not paid at unlock.
- **Scheduler:** a 40 ms `setInterval` plus every `update()` schedule events up to **0.35 s**
  ahead of `currentTime`. Events that fell more than 30 ms behind (a throttled background tab)
  are **skipped rather than played in a burst**.

Offline measurements at master 0.6: music ≈ −21 dB RMS (peak −9 dB), sfx peaks −8 to −10 dB,
ambience layers −25 to −41 dB RMS at level 1. No NaNs.

### 6.1 Combat tracks, sections and stingers (combat levels)

Built **lazily on first use** (`_combatTrack`), each from its own seeded RNG, after the song;
"Emberfall Evening", its scheduled note list and the shared `_rng` sequence are unchanged
(verified: the default song's scheduled events and the RNG position after 240 s are identical to
the pre-combat code). Same instruments as the song (the Karplus-Strong harp, the string pads,
the flute) plus two combat voices: a **taiko** (a pitch-dropping sine body with a filtered-noise
skin; the big drum on beats 1 and 3) and a **staccato saw bass** (a sawtooth through a plucked
resonant lowpass). Pads and flute of a combat track draw their detune / vibrato from the track's
own play RNG.

| Track | Title | Tempo, key | Form |
| --- | --- | --- | --- |
| `emberfall` | Emberfall Evening | 72 bpm (`bpm`), D dorian / mixolydian | 2-bar intro, then the 16-bar main section looped (§6) |
| `battle` | Ashes on the Wind | 132 bpm, D minor | **A** (8 bars: Dm Dm B♭ C Dm Dm Gm A; taiko in 8ths, saw-bass ostinato, 8th-note harp, a short flute motif) and **B** (8 bars: B♭ C Dm Dm Gm B♭ A A; busier drums, 16th-note harp, the flute melody, a 16th drum fill into the next A), played **A, B, A, B …** |
| `boss` | Heart of Cinders | 140 bpm, C phrygian | **A** (phase 1: Cm D♭ Cm D♭ A♭ B♭m D♭ Cm, low flute line) and **B** (phases 2–3: Cm Cm D♭ D♭ Fm A♭ D♭ C5, higher melody, 16th harp, drum fill); **each section loops** until `setMusicSection` changes it |

- **Per-instance tempo:** every music instance carries its own `bpm`; `_scheduleMusic` reads
  `m.bpm`.
- **Crossfade:** `startMusic({ track })` with a different track calls the stop path on the old
  instance (its out gain ramps to 0 over `fade`, scheduling stops) and starts the new instance
  with the same fade-in, so both overlap. Requesting the playing track changes nothing.
- **Remembered track:** `_musicTrackWanted`; the unlock path, `toggleMusic()` and
  `startMusic()` without a track restart it.
- **Sections:** `setMusicSection('B')` sets a pending section; the scheduler switches at the
  first bar line it has not scheduled yet (at most a bar away), and `battle` then keeps
  alternating from there.
- **Stingers** are scheduled at once on their own short-lived bus (harp, pad, flute, bells) into
  the music bus; `victory` is 4 bars at 108 bpm plus the held last chord (18 beats, 10 s),
  `levelup` ≈ 2 s. `playStinger(name, { volume = 1, duck = 0.3 })` ducks the playing track to
  `duck` underneath and swells it back. The `duck` option is additive (the default is the old
  behaviour); `duck: 0` hands the stage to the stinger — the playing track fades out over 0.35 s
  and ends, while the music stays *on* (`musicPlaying`, `musicTrack` unchanged) and nothing plays
  until the next `startMusic({ track })`. `CombatMusic.victory()` uses `duck: 0`: the C-phrygian
  boss track sounded at −10.5 dB under the D-major fanfare (minor-second clashes throughout), and
  its `VICTORY_STINGER` (18 beats at 108 bpm = 10 s; it assumed 140 bpm before, 6.86 s) now
  starts the level track after the last chord.
- **Levels** (offline, 24 s, master 0.6): Emberfall's main section ≈ −21 dB RMS, battle A ≈ −21 /
  B ≈ −19 dB, boss ≈ −19 dB (peaks ≈ 0.5): the fight music sits 0–2 dB above the song. Integrated
  loudness: battle A −18.2 / B −17.1, boss A −17.1 / B −16.7 LUFS against the song's −19.5; true
  peak ≤ −5.6 dBTP. **Dense mixes** (no combat-bus limiter was needed): the pack fight (10 hits plus
  swings, deaths and cues over battle B) peaks at −4.7 dBTP and pushes the music down 1.7 dB mean /
  2.0 dB max through the master compressor; the boss scene −4.4 dBTP, 1.5 / 2.4 dB; a stress scene
  (the 12 loudest sounds within 0.6 s) −3.7 dBTP; the peaceful reference scene 0.4 / 1.0 dB.

The game's `AudioDirector` has one combat input: `combatIntensity` (0..1, default 0 = no change)
scales the birds by `1 − 0.8·i`; combat sets 1 while engaged and eases it back over 3 s.

### 6.2 Vanquish the Evil Dragon's tracks (`SCORE_TRACKS`)

Six tracks scored in `vanquish/Scores.js` with the kit of `vanquish/ScoreKit.js`, rebuilt by the
music overhaul of 2026-10-15 – 16 (§9) with their music kept — themes, progressions, modes, tempi,
bars, form, the sections' roles. Each is built from its seed like the combat tracks (`scoreTrack`,
AudioSystem `_combatTrack`, 0.8–2.3 ms a track, when the track is primed) and played by the same
scheduler: `_scheduleMusic` plays `harp` and `flute` itself (Emberfall's instruments, unchanged:
the ascent's and the credits' harp arpeggios, the flutes from C4 up) and hands every other event
to `scoreVoice` (the live instruments, §6.3), which hands the struck and plucked ones to
`playRendered` (the rendered instruments, §6.4).

| Track | Title | Tempo, key | Form | Character (minor + diminished of the triads / harmony with a minor second or tritone / the melody's mean MIDI pitch, per moment: `npm run vq:test`) |
| --- | --- | --- | --- | --- |
| `dread` | Shadow over Sunhallow | 64 bpm, D minor / phrygian | **A** (8 bars, 30 s) · **B** (8 bars); A, B, A … | the opening's dread: a drone, war drums and a toll far off, then the choir, the horn's grim theme, closer drums (A 72 / 13 % / 72.0; B 38 / 2 % / 64.2) |
| `siege` | Sunhallow Burns | 92 bpm, E phrygian | **A** (16 bars, 41.7 s, a dirge) · **B** (16 bars, the fight); each loops | the village battle under the dragon's shadow — a dirge, not a charge: a pedal E, the lament (a ♭2 sigh, a chromatic fall), war drums in a lurching 3 + 3 + 2, a funeral bell (A 77 / 49 % / 56.9; B 77 / 52 % / 62.0) |
| `ascent` | The Wyrmspine at Golden Hour | 128 bpm, G mixolydian (B 96 bpm, G phrygian) | **A** (16 bars, 30 s) · **B** (16 bars, 40 s, the fight); each loops | A heroic and driving (17 / 2 % / 73.9); B A's theme sunk an octave into G phrygian and turned downward, no A natural anywhere (96 / 56 % / 57.5) |
| `dragon` | Vorthrax, the Ashen Tyrant | 76 bpm (C 84), C locrian | **A** (16 bars, 50.5 s, phase 1) · **B** (16 bars, phase 2) · **C** (16 bars, 45.7 s, phase 3); each loops | the tritone and the ♭2 everywhere, an organ under it all, never a major lift — its only major triad the Neapolitan D♭, G♭ never over a G (A 85 / 74 % / 53.1; B 77 / 70 % / 62.8; C 92 / 88 % / 60.7) |
| `festival` | Bonfire Jig | 6/8, dotted quarter = 116 (`bpb` 3 at 174), D major | **A** (16 bars, 16.6 s) · **B** (16 bars); A, B, A … | a jig: the fiddle, then the flute, a bodhrán, jingles, claps, a strummed lute and a chanter drone (A 7 / 8 % / 77.6; B — / 0 % / 74.6) |
| `triumph` | Embers of Dawn | 80 bpm, E♭ major | **A** (16 bars, 48 s) · **B** (16 bars); A, B, A … | the credits: a broad, noble theme over harp triplets, then the whole orchestra in one chorale to a full cadence on its root (A 38 / 4 % / 73.7; B 30 / 3 % / 75.7) |

**Register plans** (each section's plan stands above it in `Scores.js`: B the basses, L the celli,
H the harmony, M the melody, C a counter-line or colour):

- **`dread` A** — B the drone D2 A2 (re-spoken in phase at bar 4), holding the slash basses; H violas
  and a cello sul tasto, D3–E♭4, three notes; M the flute's motif an octave up, G4–E♭5 (bars 4–7);
  far war drums, a far toll on D3 every other bar, timpani rolls on D2, a cymbal swell into B.
  **B** — B the basses on beats 1 and 3, the line by its nearest octave (D2 B♭1 G1 A1 …); L the
  celli's marcato ostinato on it; H a male "oh" choir, A2–A3 — in bars 3 and 7 it rests and the low
  brass swell the dominant (A1 / C♯3 E3) under the horn's C♯4; M the horn's grim theme, A3–B♭4;
  closer drums, timpani on the root of bars 0, 3, 4 and 7, a cymbal swell into A.
- **`siege` A** (level 0.85) — B E1 on every other downbeat and the drone E2 B2, re-spoken in phase
  every 2 bars, a beat into the next (E alone under bars 6–7, where B2 would grind against the
  lament's D3); L the celli's E2 in 3 + 3 + 2; H none in bars 0–7 (the lament outlines the harmony),
  in bars 8–15 an "oh" choir around the horn and the solo cello's fall, mostly above them (A4–F5),
  its lower half resting in a swell bar; M the solo cello's lament, E3–C4 (0–7), the horn's answer,
  E3–F4 (8–15); C the solo cello's chromatic fall A3 → A♭3 (12–13), the low brass's cluster swells
  (bars 2, 6, 10, 13, 15) placed clear of the pedal and out of the melody's lane, tremolo E3 F3
  (12–13) and F4 B4 (14–15); war drums far (0–7) then near, the funeral toll on E3 far then near,
  timpani rolls on E2. **B** — B the basses in 3 + 3 + 2 on the bass line (an E chord always on E1);
  L the celli's spiccato 16ths an octave above, accented 3 + 3 + 2, the last two a semitone off; H
  no choir in bars 0–7 (the stabs carry the harmony; a soft violin halo sul tasto above the horn,
  E5–E6), an "ah" choir around the horn and the lament in 8–15; M the theme on the horn an octave up
  (E4–C5) with the trombones at pitch (E3–C4), then the horn's second strain, A3–B♭4; C the solo
  cello's chromatic lament C4 → E3 (8–15), grinding stabs (the ♭9 over an open fifth, tops off the
  melody) on the odd bars and swells into bars 8, 12 and the loop (tops under G4), tremolo B4 C5
  (12–13) and E5 F5 (14–15); half-time war drums, timpani on the bass, the toll every 4 bars, rolls
  into 8 and the loop, cymbal swells.
- **`ascent` A** (level 1.15) — B the basses in half notes (G1–D2); L the celli's spiccato gallop,
  D2–C3; H violas sul tasto, D3–E4, three notes, and the harp's arpeggios G3–D5; M the horn's
  theme, D4–F5; C the flute's descant (8–15) a sixth or a third off the horn; taiko and great drum,
  a cymbal swell into the loop. **B** (96 bpm) — B the basses in half notes (F1–E♭2); L the celli's
  grind an octave up, a semitone's grind at the end of beats 2 and 4; H tremolo sul ponticello
  above the theme in bars 0–7 (violas, violins; F4–E♭5), an "oh" choir just above it in 8–15
  (D4–C5); M A's theme on the cuivré horn, D3–E♭4, the trombones an octave below in 8–15 — in
  unison where the octave below would be muddy over the basses (`fold`), so the basses keep every
  downbeat; C stabs (bars 1, 5, 9, 13) and swells (3, 7, 11, 15) of the low brass kept in the mode
  (`NO_A`: the C♯ and F♯ of the grinds, never an A natural), tremolo G4 A♭4 (12–13), A♭4 D5
  (14–15); half-time war drums, timpani on the bass, the bell near and far, rolls into 8 and the
  loop, the tam-tam at the top, a cymbal swell into the loop.
- **`dragon` A** — B the organ's pedal C2 alone (its ranks fused into one note, re-spoken in phase
  every 2 bars; resting in bars 0–1 and 8–9, where the tubas' motif is the bass); L the celli's
  unbroken quarters on C2 (the timpani take its downbeat in bars 0, 4, 8, 12); H the organ's chords
  a soft halo above the theme, E♭4–E♭5 (C minor without its fifth: no G natural against the swells'
  G♭); M the motif and the theme on the cuivré horn, C3–C4, the tubas doubling the motif an octave
  down; C cluster swells (bars 3, 7, 11, 15), tremolo two octaves up (C6 C♯6, then C6 F♯6); the
  heartbeat on the great drum (once a bar, then twice), the bell far then near, rolls into 8 and
  the loop, a cymbal swell into the loop. **B** (level 0.95) — B / L the grind in octaves: 8ths on
  the bass and its minor second, the tritone before the bar line, kept in C locrian (`modeNote`: no
  G, D, B, E or A natural), the organ's pedal C3 alone in bars 0–1 and 4–7; H the choir alone, "oh"
  A2–A3 (0–7), "ah" B♭4–A5 above the theme (8–15; bar 1's C minor sung in the mode, C E♭ G♭); M the
  theme on the cuivré horn, C4–B♭4, the trombones an octave below (8–15); C the low brass's grind
  (stabs on the odd bars, swells into 4, 8, 12 and the loop, in the mode), tremolo C6 F♯6 (12–15);
  war drums with taiko ghosts, timpani on the bass, the bell every other bar, rolls, cymbal swells.
  **C** (84 bpm, level 0.95) — B the plunge: the basses fall by semitones C2 → F1 in half notes
  under the organ's held C5 (an inverted pedal, re-spoken every 2 bars); L the celli an octave above
  them, 16ths with the minor second's grind and a tritone (8ths in the breath, bars 8–11); H an
  "oh" choir between the theme and its doubling and an "ah" choir a halo above the theme (E4–B4,
  never on an "oh" note; bars 8–11 "oh" alone); M the theme's long notes on the cuivré horn,
  G3–F♯4, the trombones an octave below; C cluster stabs on the drums' double 3 + 3 + 2 (beats 0,
  1.5, 3.5) on a chord's first bar, a swell on its second (none in the breath), tremolo F5 F♯5
  (12–15); the great drum's double 3 + 3 + 2, taiko ghosts, tom runs as it rebuilds (12–15),
  timpani (E♭2 in E♭m/G♭'s second bar: the theme's D♭ and B♭ over G♭ would be a G♭ major chord),
  the bell every bar (far and shorter on the odd bars), the tam-tam at the top, cymbal swells into
  the rebuild and the loop.
- **`festival` A** — B the lute's roots and fifths, D2–A2 (damped), and the chanter's reed drone D2
  A2, soft; H the lute's strums on the two dotted-quarter beats, open (four strings, D3–A4), damped
  after 1.3 beats; M the fiddle's tune (a new ending in bars 12–15); C the flute's harmony (8–11 as
  written, 12–15 an octave up); the bodhrán (boom and tips), jingles. **B** — the same band; M the
  flute's tune; C the fiddle's counter-line (8–15), its unisons with the flute moved; the villagers'
  claps, a crowd of them.
- **`triumph` A** (level 1.22) — L the celli in half notes, E♭2–C3; H violas and a cello sul tasto
  (D3–E♭4) under the horn, the harp's triplet arpeggios G2–F4 beneath them (bar 15's from B♭2); M
  the horn's noble theme, B♭3–E♭5; C the flute's counter-line (8–9 at pitch, 10–15 an octave up);
  timpani rolls into 8 and the loop, a cymbal swell into B. **B** — B the basses in quarters on the
  bass line (E♭2 B♭1 C2 A♭1 …), L the celli an octave above; H one six-note chain in root position
  — the tuba on the bass and a trombone above it, sustained, tied over a repeated chord, swelling
  into bars 4, 8, 12 and 13, and an "ah" choir above them in four parts (E♭3–E♭4) —, the harp's
  triplets under the horn; M the horn's theme, the flute an octave above it; timpani on the root
  and the fifth in half notes (one stroke on the cadence's downbeat), the field snare, cymbals, the
  roll into the cadence.

**The mix** (`ScoreTrackDef` `mix`: linear gains per bus, played in the voices' own gains; `eq`:
static filters [type, Hz, Q, dB] — `EQ.boom`, a 70 Hz low shelf of −5 dB, takes the great drum's
52 Hz fundamental down, most of its power and little of its loudness, its stroke kept):

| Track | `gain` | `mix` | `eq` |
| --- | --- | --- | --- |
| `dread` | 1.05 | hn 1.55, choir 1.05, vc 1.05, flute 1.1, va 1, drone 1, tbn 1, tba 1, cb 0.9, far 0.85, timp 0.7, drums 0.56, bells 1, metal 1 | drums `boom`; hn +3 dB at 2 kHz |
| `siege` | 1 | solo 1.9, hn 1.7, vc 1.5, tbn 1.2, tba 1.2, cb 1.05, vn 1, drone 1, choir 0.75, far 0.7, timp 0.6, drums 0.55, bells 1, metal 0.8 | drums `boom`; solo +3 dB at 2.5 kHz |
| `ascent` | 0.95 | hn 1.5, vc 1.3, tbn 1.1, tba 1.1, vn 1, choir 1, flute 1, cb 0.95, va 0.8, harp 0.75, timp 0.85, drums 0.65, bells 1, metal 0.85 | drums `boom`; hnc (the cuivré horn) −2.5 dB at 3 kHz |
| `dragon` | 0.85 | vc 1.8, cb 1.6, hn 1.5, far 1.2, tbn 1.1, tba 1.1, organ 1.1, vn 1, choir 0.9, drums 0.8, timp 0.8, bells 1, metal 0.75 | drums `boom`; hnc −2.5 dB at 3 kHz |
| `festival` | 1 | fiddle 2.3, flute 1.15, drone 0.8, lute 0.75, drums 0.75, metal 0.95 | drums −3 dB at 80 Hz; lute −5 dB at 1.3 kHz (carved where the fiddle sings) |
| `triumph` | 1.1 | hn 1.6, vc 1, cb 1, flute 1, tbn 0.9, tba 0.9, drums 0.9, metal 0.9, va 0.8, timp 0.8, choir 0.75, harp 0.65 | — |

**The scoring kit** (`ScoreKit.js`). The orchestration rules are code, so a score is written by
them rather than against them:

- **Notes and chords**: `noteNum('Bb3')`, `chordOf('Eb/G')` (root, slash bass, pitch classes,
  third, diminished fifth), `mtof`, `pcOf`, `voicing` (close position, the harp's arpeggios).
- **The low-interval rule**: `LOW_LIMIT = { 1: 52, 2: 51, 3: 48, 4: 46, 5: 45, 6: 47, 7: 34 }`, the
  lowest MIDI note at which an interval of n semitones still sounds clear (a minor second from E3, a
  major second from E♭3, a minor third from C3, a major third from B♭2, a fourth from A2, a tritone
  from B2, a fifth from B♭1; none from a minor sixth up); `clearPair(a, b)`; `spread(notes)` moves
  the upper note of the lowest muddy pair up an octave, one move a pass, and sorts again. A
  deliberate colour cluster is written `exact` (`Score.chord`) and exempt.
- **Voice leading** (`voice(chord, prev, { lo, hi, n, bass, mid, avoid, gap, ok })`): up to `n`
  notes in [`lo`, `hi`], every adjacent pair clear, the root, the third and a diminished fifth kept
  (with `bass` the chord's bass at the bottom, a slash bass too), never a doubled third, the least
  motion from the line's last voicing (common tones stay) or the middle of the range; it thins to
  n − 1 notes before it drops a root or a third.
- **A `Score` knows what it has written** — every melody note (`lead` events), every held note of
  a beat or longer, the exact clusters — and places the rest against it (`fits`): clear of the
  other lines' held notes (`LOW_LIMIT`) and out of the melodies' **lane** — more than `gap` (2)
  semitones from every melody note sounding with it (`upper`: the tune only, not its doubling an
  octave below), never on or a semitone from an exact cluster's note, never on a sounding melody
  note's pitch class above it (`octave`: a held top never doubles the tune). A section is written
  melody first, then the bass and the pedals, then the harmony and the colours.
- **`mel(kind, bar, text, opts)`**, the melody shorthand: 'E4:1.5' (a note of 1.5 beats; '!' after
  it accents, '~' softens, a final '_' slurs it into the next), 'r:1' (a rest), '|' (a bar line,
  checked to fall on one). **Legato**: strings, the solo cello and the choir slur adjacent notes of
  a different pitch by themselves; the brass, the flute and the fiddle articulate each note unless
  its token ends in '_'; a repeated pitch is always played again. A slurred note carries `tied`
  (from the one before) and `next` (the MIDI note it glides into). `lead` marks a melody (`line`
  'lead'; a counter-melody its own: 'lament', 'descant', 'counter' …); `fold` (a doubling `oct`
  octaves away): a note muddy there against the held notes plays at its written pitch.
- **`voiced(kind, bar, beat, beats, chord, opts)`**: one voicing a bar, led from its `chain`'s last
  (`voicing`), clear and out of the lane (`avoid: 'lead'` every melody note, `'tune'` the tunes
  only, `false` none; `gap`), `not` notes it may not take; `split: [['brass/tba', 1], ['brass/tbn',
  1], ['choir', 4, { vowel: 'a' }]]` deals one voicing out bottom-up to several families (one chain,
  one line, no shared notes; a trombone note below E2 goes to the tuba), each event stamped with a
  `chordSize` — the whole voicing's count when every part is of one kind (string desks), else the
  part's own (so a chorale's brass keeps its weight beside the choir); `tie`: the same chord straight
  after its last is `tied` (held on, and on the last one's timing).
- **Basses, ostinati, clusters**: `bass` / `bassNote` (the chord's bass in the octave nearest the
  line's last, the basses in E1–A2; `vcOf`: the celli an octave above, or on the basses' note at
  half level where that would pass E3); `ost` (a pitched ostinato on the bass; `mode`: `modeNote`
  maps an out-of-mode minor second to the root's lower neighbour in the mode and an out-of-mode
  tritone to the fifth — the dragon's grind has no G, D, B, E or A natural); `stack` (a brass
  cluster by register — the tuba below E2, the trombones to G4, the horns above, only ever above the
  theme —, each note placed clear of what is held and out of the lane, under `top`, a note that
  fits nowhere left out and `alt` tried in its place; `grind` builds the ♭9 over an open fifth on a
  chord's bass, `grindAlt` its other colour); `roll` (a timpani roll: one event, `{ roll: [v0, v1],
  dur }`); `chord` (explicit notes, spread unless `exact`); `arp`, `strum` (the lute: an open voicing
  from its chain, the strings 22 ms apart), `root`, `steps` (drum step strings), `each`.
- **Performance, stamped at build** from the track's build RNG (`stampPerformance`): `rr` on every
  rendered stroke (`ROUND_ROBINS`: drum 3, timp 2, snare / jingle / clap 3, lute 2, toll and tam-tam
  1 — cycling per kind and pitch or drum type; a roll has none) and `jitter` by articulation —
  short strings +4 ms ± 3 (the 3 + 3 + 2 grind stays with the drums), held strings +10 ± 8, brass
  ± 6, the choir ± 15, the solo cello ± 10, the fiddle and the flute ± 5, struck and plucked ± 3,
  the organ, the drone and a cymbal swell none (it peaks on the bar line); a `tied` note takes the
  jitter of the note it slurs or holds on from, so the join stays on its beat. Velocities are
  humanised ± 6 % at the section's `level` and never exceed 1 (`hum`).

**The event contract** (`ScoreKit.js`). A score emits `ScoreEvent`s, a union discriminated by
`kind`; `SCORE_KINDS` (frozen, 18 kinds) is kept equal to it by a type-checked table, and
`scoreTrack` throws on a kind outside it:

- live (§6.3): `strings` { `notes` | `midi`, `dur`, `vel`, `sec`: 'vn' | 'va' | 'vc' | 'cb', `art`:
  'sus' | 'marc' | 'spic' | 'trem' | 'swell', `pont`, `tasto` }; `solo` (the solo cello) and
  `fiddle` { `midi`, `dur`, `vel` }; `brass` { `notes` | `midi`, `dur`, `vel`, `fam`: 'hn' | 'tbn' |
  'tba', `art`: 'sus' | 'stab' | 'swell', `cuivre`, `players` }; `choir` { `notes`, `dur`, `vel`,
  `vowel`: 'a' | 'o' | 'u' }; `organ` { `notes`, `dur`, `vel`, `swell`, `pedal`, `respeak` }; `drone`
  { `notes`, `dur`, `vel`, `reed`, `respeak` } — the legato kinds with `tied` / `next`; `harp` and
  `flute`, AudioSystem's own;
- rendered (§6.4): `drum` { `type`: 'great' | 'taiko' | 'tom' | 'frame' | 'frameTip', `vel`, `rr` };
  `timp`, a stroke { `midi`, `vel`, `rr` } or a roll { `midi`, `roll`: [v0, v1], `dur` }; `toll` {
  `midi`, `vel`, `decay` }; `tamtam`; `cymbal` { `vel`, `dur`, `swell` }; `snare`, `jingle`, `clap`;
  `lute` { `midi`, `vel`, `dur`, `rr` };
- every event: `beat` (from its section's start; the engine converts beats to seconds) and
  optionally `jitter`, `lead` (a melody note: QA's lead stem), `pan`, `far` (the distance bus) and
  `chordSize`; QA only, read by no instrument: `line`, `exact`.

**The velocity is dynamics 0–1** (pp 0.25 … mf 0.6 … ff 1.0) and brightness follows it; the
loudness balance lives in the track's `mix` (`ScoreBusName`: the families `strings`, `vn`, `va`,
`vc`, `cb`, `solo`, `fiddle`, `brass`, `hn`, `tbn`, `tba`, `choir`, `organ`, `drone`, AudioSystem's
`harp` and `flute`, the rendered `drums`, `timp`, `bells`, `metal`, `lute`, and `far`) and its `eq`
(`ScoreEqName` → `ScoreFilter[]`: after an instrument's sub-bus filters — outside its per-note level,
so a cut takes energy out —, on a whole family — `strings`, `brass`, `choir` — or in front of a
rendered bus; `hnc` is the cuivré horn's sub-bus, `reed` the chanter's). A brass family, a string
desk or a kind no instrument plays is logged once (`console.error`), never dropped in silence. The
kinds of the scores before the overhaul — `horn`, `cuivre`, `lowbrass`, `cello`, `trem`, `wardrum`,
`frame`, `bell`, and Vanquish's `pad` and `taiko` — are gone, with no alias.

**Role sections** (`MUSIC_ROLE_SECTIONS`, read by CombatMusic): on `siege` and `ascent` the level
track plays A and a fight B — a level whose `environment.soundtrack` names the same track for
`explore` and `battle` moves between them at the next bar instead of crossfading; on `dragon` the
boss fight's phases 1 / 2 / 3 play A / B / C (`CombatMusic.setPhase`). `dread`, `festival` and
`triumph` play whole (A, B, A …). Tracks without an entry keep CombatMusic's old behaviour.

**Switching sections:** the scheduler never cuts a note it has already scheduled, so whatever the
old section holds sounds on under the new one. In `siege`, `ascent` and `dragon` — the tracks that
switch at any bar line — no held note outlasts a bar and no pedal or drone 2 bars and a beat (a
pedal is re-spoken in phase every 2 bars, a beat into the next); `npm run vq:test` asserts it, and
every event ends inside its section. A switch also takes care of what was about to cross it: a slur
into a note past a pending switch plays unslurred (`unslur`), a timpani roll whose landing stroke
the switch takes away rings on, and the organ's and the drone's held notes (`m.held`) are
forgotten at a section change but kept when a section loops into itself (its first bar re-speaks
its last bar's pedal).

### 6.3 Vanquish's live instruments (`ScoreVoices.js`)

The string section (violins, violas, celli, basses), the solo cello, the fiddle, the brass (horns,
the cuivré horn among them, trombones, tubas), the choir, the organ and the drone — shaped for the
real-time budget:

- **The instance's buses** (`scoreBuses`, at the instance's start): every family's sub-bus → the
  track's trim (`gain`) → a 32 Hz low cut → `m.out`; every reverb send (the choir 0.45, the organ
  0.5, the bells 0.5, the far buses 0.9) into `m.wetFade` → the reverb; `m.faders = [m.out,
  m.wetFade]`, so the stop path, the stinger's duck and `dispose` fade the dry mix and the sends
  together (Emberfall and the combat tracks keep `[out]`, unchanged); `m.sources` (the LFO bank,
  stopped with the fade); `m.held`. A bus's `mix` level is played in its voices' own gains
  (`busGain`; no gain node a bus); the sub-buses are built on first use. The percussion's buses for
  MusicRenders (`m.bus`): `drums`, `timp`, `metal`, `lute` (the trim, through their `eq`), `bells`
  (a gain with its send, when a near toll plays), `far` and `farDrums`.
- **The distance buses**: `far` — dull, quiet, mostly reverb: dry 0.5 × `mix.far` through a 700 Hz
  lowpass, its 0.9 send taken before the lowpass, so the reverb keeps the body; `farDrums`, built
  only when a drum plays far — dry 0.3 and through the drums' `eq` too, so a far great drum is never
  boomier than a near one (6.6–8.3 dB under it), while far tolls keep `far`.
- **Source-only wavetables** (`SPECTRA`): pitch-independent PeriodicWaves — a bowed string's saw
  with a soft top, the brass families' soft and loud layers (their phases shared, so the dynamics
  blend is a spectrum between them), the cuivré horn's flat metallic series, the glottal source soft
  and loud, the organ's pedal and manual ranks (in tune: principal and octave fused into one note),
  the chanter's reed —, not normalised (`disableNormalization`), Schroeder phases rotated to a zero
  crossing; 13 sources and the drift and tremolo LFO shapes, at most 16 a context, made once per
  context: the start section's first ones when the instance starts (≤ 3), the rest one at a time as
  it plays (`drainWaves`), or all of them when the track is warmed (§6.4).
- **Everything fixed in Hz is a static biquad on a sub-bus** (`SUB_FILTERS`): the string bodies
  (violins HP 170 Hz, peaks 290 / 520 / 2800; violas HP 120, 240 / 440 / 2100; celli HP 55, 120,
  −1.5 dB at 260, 1500; basses 65 / 120, −2 dB at 400, LP 2600; the solo cello 115 / 280 / 1600; the
  fiddle's air 280, wood 520, bridge 2.5 kHz), the brass's formants and bells (horns 500 Hz, LP
  1.9 kHz; the cuivré horn's nasal 1.2 kHz and brassy 2.8 kHz peaks, LP 5.2 kHz — its energy above
  1 kHz kept for small speakers; trombones 550 / 1250, LP 3 kHz; tuba 250, LP 900), the organ's
  3.2 kHz lowpass, the drone's 420 Hz, the reed's 1.1 / 2.6 kHz; the choir's vowels — F1 and F2 per
  part × vowel at the head of a sub-bus, F3–F5 per part (the Csound formant tables; the part by
  pitch: bass below D3, tenor below B♭3, alto below F♯4, soprano), a breath of air through the vowel.
- **Every pitch sits level**: a note's level is its instrument's (`LEVEL_DB`, calibrated so the
  scores before the overhaul kept their loudness stem by stem) × its dynamics (`dyn(vel)` = 0.08 +
  0.92 vel^1.3, 1 at ff) over the root of its wave's power through the sub-bus's filters and its
  event's lowpass (`harmonicPower`: Σ (a_k |H(k f0)|)² / 2 from the filters' RBJ responses, cached
  per sample rate, bus, wave and note); a chord event plays its share of the chord, √(n /
  `chordSize`).
- **Ensembles without an LFO a player**: one LFO bank per instance — 8 vibrato (4.6–6.2 Hz), 4 drift
  (0.09–0.37 Hz, ± 5 cents) and, on first use, 8 bowed-tremolo LFOs (12.5–16.5 Hz), random rates and
  phases; a player picks its LFOs by hashing (note, player) and has its own tuning (a desk spread
  over ± 6.5 cents) and onset. Players: violins 4, violas 3, celli 3, basses 2 on a sustained note, 2 on a spiccato or
  marcato note under 0.3 s (≤ 6 ms apart), at least 2 a note in a chord (divisi); horns 3 (the
  cuivré horn too), trombones 2, the tuba 1; the choir 3 singers a note, 4 in a chord of ≤ 3. An
  event has at most 2 groups — an envelope and a seat each (a desk's halves, a chord's lower and
  upper notes, the choir's parts) —, one brightness lowpass following envelope × dynamics (darker
  sul tasto, glassy sul ponticello; on the brass the soft / loud blend too) and at most 4 vibrato
  depth gains; the brass plays straight (drift, no vibrato), with a lip scoop on an attack that is
  not a slur. Seats: violins −0.5, violas −0.1, celli +0.3, basses +0.5, horns −0.3, trombones
  +0.25, tuba +0.4, the solo cello +0.12, the fiddle −0.15, the choir's parts ± 0.12 / ± 0.35; a
  voice that ends in one mono line shares its bus's panner at its seat (`seatBus`).
- **k-rate**: every voice filter's frequency, Q and gain and every oscillator's frequency and detune
  run at k-rate (the vibrato depth gains too: they feed only detunes); gains stay a-rate.
- **Legato, a slur handed on**: a note slurring on (`next`) holds to its notated end and hands its
  players' oscillators to the tied note after it (`handOn` / `takeSlur`): one tone per player through
  both notes, the envelopes crossing linearly past the end (45 ms on the strings and the solo cello,
  35 ms on the brass), the line's brightness held through the join (`brightOf`) — no phase can
  cancel (a join dips about as a held note does: −0.7 / −1.0 / −1.5 dB on the solo cello, the horn,
  the violins). The glide to the new pitch is played by the tied note on the handed oscillators,
  over the last `g` of the note slurring on (`slurGlide`: a lip's flick on the brass, 6 ms over
  more than a whole tone, else 15 ms; a finger's slide on the strings and the leads, 30 ms up to a
  major third, 15 ms beyond; at most a quarter of the note) — so a note whose successor never plays
  (a switch asked for while it sounds, a note skipped) ends on its own pitch. A tied note that finds no hand-off slurs in
  on its own tones (equal power). A tied chord — the same chord held on — attacks in a third of the
  last one's release with its players already sounding (`tieIn`).
- **Low accents locked**: a marcato or spiccato note below 250 Hz (`LOCK_HZ`) has its players start
  whole periods apart, in phase, on one drift, at the level they had on average (`lockedPower`), so
  every such note sounds alike (40 identical notes vary 0.0–0.4 dB peak to peak; 3.5–8.1 dB before).
- **Organ and drone re-spoken in phase** (`respeak` pairs within a section, and a tied organ chord):
  the new note starts on the first sample frame a whole number of periods after the old one (Chrome
  starts an oscillator at phase 0, so the partials line up) and the two cross over complementary
  linear ramps of at least 0.25 s; the old note holds its level when the new one starts within a
  period after its notated end (no sag); no drift on a pedal. The notes sounding are `m.held` (by
  '<kind>:<midi>'). The drone's `reed` is the festival's chanter, bright and nasal (D2 A2).
- **One `_cleanup` per event**: every gain starts at 0, every envelope is piecewise linear and ends
  at 0, and all of an event's sources stop together once it has.

### 6.4 Vanquish's rendered instruments and the music lane (`MusicRenders.js`)

- **The recipes** (`jobOf(key)`, rendered by RenderKit's `renderMusic`: an OfflineAudioContext graph
  of modal partials, seeded noise and biquads; the lute's Karplus–Strong in JS): the drums — the
  great drum (≈ 52 Hz), a taiko (≈ 150 Hz), a low tom, the festival's frame drum (boom and tip):
  membrane modes 1 … 3.5, a pitch drop of under 3 semitones, the mallet's, stick's or hand's strike,
  the shell —; the timpani (modes 0.62 … 3.42, a felt strike), and a **roll as one membrane**: one
  sine a mode, re-excited 12 times a second, the energies adding, so it builds like a real roll and
  is coherent by construction; the toll (12 partials, each a beating doublet; 1.3 × its decay +
  0.6 s); the tam-tam (16.4 s at 24 kHz, its modes ending at 6.5 kHz); the suspended cymbal — a crash,
  or a swell: a looped roll body (crossfaded in `post`) swelling to the bar line, where the ring
  takes over and rings on, never cut —; the field snare, the tambourine's jingles (three shakes), the
  villagers' claps (a crowd of 7–9), the lute's double course (damped at play). The crash and the
  swell's ring are each a head (4.5 s at 32 kHz, faded over its last 0.4 s) and a tail of the same
  seed rendered to 12.4 s at 16 kHz, faded in as the head fades out: every struck metal rings to
  ≤ −40 dB under its loudest before its buffer's end fade (12.0 s for a cymbal).
- **Keys** name what a render differs by and seed it (`hashName(key)`: adding a pitch never
  re-seeds another): `drum:great:h#2`, `timp@43:h#1`, `timpRoll@40:1.90:0.10-0.70` (the roll's length
  on a 0.05 s grid, its velocities on a 0.1 grid), `toll@48:7`, `tamtam`, `cymbalCrash` /
  `cymbalCrashTail`, `cymbalSwell` / `cymbalRing` / `cymbalRingTail`, `snare#1`, `jingle#0`,
  `clap#2`, `lute@62#1`. `eventKeys(ev, beat)` gives an event's keys and `musicKeys(track)` every key
  a track's sections can play, each event read with its section's tempo — the set `primeMusic`
  renders (memoised per track; `vq_audio` asserts the keys played are the keys primed).
- **Rates and level**: drums, timpani, bells, the tam-tam, claps and the lute at 24 kHz; the cymbal,
  the snare's wires and the jingles at 32 kHz; each finished with an anti-imaging lowpass at 0.42 ×
  its rate. One shared scale per instrument (`SCALE`), never a buffer normalised on its own, so
  pitches, round-robins and rolls keep their level relation; a stroke below velocity 0.7 is the soft
  layer, the hard buffer through a static k-rate lowpass at play (brightness follows dynamics).
- **Playing one** (`playRendered`): BufferSource → Gain (the velocity × the bus's `mix`) → [the soft
  lowpass] → [a panner; a mono buffer shares the instance's panner at its pan] → its family's bus
  (`drums`, `timp`, `bells`, `metal`, `lute`; a far event `far`, a far drum `farDrums`): 2–4 nodes (a
  cymbal's tail one more), one `_cleanup` on the source that ends last. A timpani roll starts so its
  last stroke lands on the stroke it ends on — the timpani's hit at its notated end, with that hit's
  own jitter, looked up in the section playing, a requested one or the next (`rollStart`, `endHit`)
  —, and a stroke of the roll's pitch landing there within 30 ms takes it over: the roll is damped
  (τ 6 ms) and the stroke carries the roll's ring in its own level (the energies added, √(a² + b²)),
  accented to at least the roll's top + 0.25 — two renders of one drum struck together would ring
  at whatever phase they met. The arrival stands 1.7–2.7 dB over the roll alone.
- **The music lane** — beside the sounds' queue, with its own cache and statistics. `primeMusic(track)`
  renders every key of the track, one key at a time per track (two tracks primed together render
  side by side; a key two tracks share renders once) and resolves `{ ok, failed }`: it never
  rejects, a key that fails is logged once and forgotten (a later prime tries again), and the same
  track asked again while it primes gets the same promise. `musicReady(track)` says whether every key
  is resident. **A note whose buffer is missing when it is scheduled is skipped and counted
  (`missed`), never played late**, and its render asked for (once: a recipe that fails is not
  rendered again note by note).
- **Kept and freed** (`retainMusic(owner, tracks)`, each call replacing what that owner kept): the
  level played (`'level'`), the level a campaign builds ahead (`'next'`: released when its
  preparation is dropped and when the travel that took it is over) and a story run's `music` lines
  (`'story'`). A key several tracks share is kept while one of them is. A set no owner keeps is freed
  once no instance plays it and it was not primed or played in the last 10 s (`GRACE_MS`) — by a
  sweep at every lane call and a timer for what could not go yet —; above `MUSIC_CAP` (32 MiB
  resident) the least recently used sets nobody plays go first ('next' before 'story', never the
  level's). A set primed and never kept is never freed (QA pages).
- **Warmed at prime time**: for a live AudioSystem, `primeMusic` resolves once `VanquishAudio.warmMusic`
  has warmed the track for its context (once per context and track): `ScoreVoices.warmVoices`, in
  pieces between page turns, computes its waves' coefficients, then builds an instance of the track
  on a throwaway OfflineAudioContext (never rendered; its own RNG, so the track's random numbers are
  never drawn) and plays into it each section's first 0.6 s and the first note of every kind, family,
  desk and articulation (the instruments' code compiled, their level caches filled), then makes on
  the real context every wave the track plays and the harp's first pitches. Each piece counts as the
  music's main-thread work (`noteBlock`); offline renders skip the warm, so QA's renders are as
  before. A track's first start then costs 1.4–3.9 ms (KNOWN_ISSUES VQ-19 for the case that does not).
- **Page turns**: every render and every piece of a warm yields through a MessageChannel
  (`RenderKit.nextTurn`), never a timer (KNOWN_ISSUES VQ-22).
- **The start gated on renders** (AudioSystem `startMusic`, §2.2): a score track waits for its
  module and its renders; the playing track goes on meanwhile.
- **Who primes what**: `Game.primeLevelMusic(level, owner)` — in `_buildLevel` (`'level'`) and from
  `CampaignRuntime`'s preparation of the next level (`'next'`, `LevelPreparation`'s `host.music`) —
  keeps and primes the level's tracks (`environment.soundtrack`: the explore track; on a combat level
  the fight's; the boss's only when an enemy group of the level is a boss); at the game's first load
  only the first renders at once and the others at `warmedUp` (a travel's build and the preparation
  prime them all at once: VQ-21). The story keeps (`'story'`) and primes the tracks of a run's
  `music` lines when the run starts (`StoryRunner._exec`, through the scripts it `call`s); at a
  level's arrival `primeMusicAhead()` primes the arrival opening's tracks at once — the rest of the
  build and the title are their lead — and, while the game loads or a travel builds, leaves the
  others for the first frame of play. An opening on black waits for its `music` line's renders
  before it starts the music and fades in (at most 12 s): the music starts with the line.
- **Budgets**: ≤ 16 MiB of renders a track, ≤ 32 MiB resident, the longest main-thread block < 8 ms.

Measured (`vq_audio`, 2026-10-16; MiB of 1 048 576 bytes):

| Track | Keys | Bytes | Prime, in series |
| --- | --- | --- | --- |
| `dread` | 16 | 6.09 MiB | 0.41 s |
| `siege` | 24 | 8.52 MiB | 0.16 s |
| `ascent` | 25 | 10.92 MiB | 0.46 s |
| `dragon` | 41 | 15.76 MiB | 0.20 s |
| `festival` | 48 | 3.79 MiB | 0.08 s |
| `triumph` | 28 | 10.09 MiB | 0.33 s |

All six resident: 30.9 MiB in 119 buffers (keys the tracks share counted once); primed in that
order, a track's prime renders only the keys not there yet — the six take ≈ 1.7 s of rendering and
340–400 ms of main thread, in blocks of at most 4.1–4.8 ms. In the game (the `vanquish.*` suites,
`fix_director.travel`): every `music` line plays within 0–9 ms (dread on the opening in 3 ms), no
note missed, the renders' longest block 4.1–5.9 ms and none of 8 ms or more outside a level load,
the bytes resident no more than the sets kept, playing or in their grace (equal to them but in the
boss suite: 13.88 MiB under a 26.69 MiB bound).

### 6.5 Vanquish's music measured

One full loop per section (`sandbox/vq_audio.html`, §7; the game's mix, master 0.6), 2026-10-16.
Loudness is integrated, against Emberfall Evening's −18.5 LUFS measured the same way; the lead's
clarity is the `lead` events' 200 Hz–4 kHz energy over the rest's, frame by frame where the lead
plays (median / 10th percentile); voices and voice nodes are the most alive at once over two loops,
instance nodes the buses and LFOs; RTF is the render's cost against Emberfall's in the same run,
rendered paced as in play (`?only=cost`, alone on the GPU). ◆ dark sections.

| Section | Loop | LU | True peak | < 250 Hz | Centroid | Lead (dB) | Voices / voice nodes / instance nodes | RTF × Emberfall | Longest `_scheduleMusic` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `dread` A ◆ | 30 s | −2.5 | −7.9 dBTP | 26.9 % | 397 Hz | 10.6 / 7.8 | 18 / 124 / 68 | 0.94 | 1.1 ms |
| `dread` B ◆ | 30 s | −0.9 | −6.8 | 41.2 % | 344 | 8.4 / 3.5 | 18 / 123 / 68 | 1.18 | 1.1 |
| `siege` A ◆ | 41.7 s | −2.4 | −8.1 | 43.5 % | 349 | 11.4 / 3.4 | 20 / 151 / 93 | 1.07 | 1.4 |
| `siege` B ◆ | 41.7 s | +0.6 | −5.4 | 41.5 % | 376 | 9.4 / 4.6 | 25 / 166 / 92 | 1.38 | 1.3 |
| `ascent` A | 30 s | −0.3 | −7.0 | 24.5 % | 544 | 9.5 / 4.9 | 26 / 155 / 42 | 1.38 | 1.4 |
| `ascent` B ◆ | 40 s | +1.4 | −4.9 | 35.1 % | 683 | 8.9 / 3.9 | 26 / 172 / 80 | 1.32 | 1.5 |
| `dragon` A ◆ | 50.5 s | −0.1 | −5.3 | 41.1 % | 612 | 12.4 / 7.1 | 18 / 99 / 58 | 1.01 | 1.0 |
| `dragon` B ◆ | 50.5 s | +0.2 | −4.4 | 43.0 % | 659 | 9.4 / 3.6 | 29 / 181 / 83 | 1.38 | 1.4 |
| `dragon` C ◆ | 45.7 s | +0.7 | −5.3 | 44.9 % | 584 | 6.6 / 2.9 | 37 / 246 / 93 | 1.63 | 1.5 |
| `festival` A | 16.6 s | −0.9 | −6.5 | 25.7 % | 906 | 9.7 / 2.3 | 25 / 105 / 37 | 1.06 | 0.8 |
| `festival` B | 16.6 s | −0.1 | −8.1 | 22.0 % | 631 | 11.9 / 2.8 | 25 / 105 / 37 | 1.22 | 0.8 |
| `triumph` A | 48 s | +0.7 | −5.9 | 15.6 % | 604 | 8.5 / 4.1 | 33 / 204 / 57 | 1.23 | 1.5 |
| `triumph` B | 48 s | +1.3 | −5.3 | 20.3 % | 603 | 9.1 / 4.9 | 33 / 204 / 57 | 1.66 | 1.4 |

- **The limits** (`vq_audio`'s checks): ±3 LU of Emberfall; true peak ≤ −1 dBTP; below 250 Hz
  ≤ 45 % in a dark section, ≤ 30 % in the others; the centroid ≥ 330 Hz dark, ≥ 480 Hz bright; the
  lead's median ≥ 6 dB and 10th percentile ≥ 2 dB; ≤ 48 voices, ≤ 300 voice nodes, ≤ 100 instance
  nodes (the crossfades' two instances included: ascent B → dragon 24 / 172 / 80, 125 for both;
  dread B → siege 20 / 123 / 61, 111); RTF ≤ 2.75 × Emberfall's, the longest `_scheduleMusic` call
  ≤ 3 ms (best of 2, call by call).
- **The references**: Emberfall Evening −18.5 LUFS, −8.7 dBTP, 3.2 % below 250 Hz, 621 Hz, its
  flute 7.8 / 3.9 dB over the rest, 17 / 99 / 5, paced RTF 0.061; `battle` A / B −18.4 / −17.0 LUFS,
  51 / 42 %, 304 / 365 Hz, lead 4.8 / 0.1 and 4.5 / 0.7 dB; `boss` A / B −17.1 / −16.7 LUFS, 43 /
  44 %, 330 / 408 Hz, lead 5.2 / 0.9 and 4.2 / 0.5 dB.
- **Stems** (`?stems=1`, 12 s from the lead's first note, against the mix there): the melody 0.5–
  2.0 dB under the mix, the harmony ≈ 9–15 dB under it, as in Emberfall.
- **The crossfades** cost 1.10 × (ascent B → dragon over 1.5 s) and 1.09 × (dread B → siege over
  2 s); the loop scheduled whole before an offline render (ungated: every voice of the loop in the
  graph from its first sample) costs up to 2.44 ×.
- **The stop probe**: with the reverb a unit impulse, nothing is left after `stopMusic({ fade:
  0.3 })` (−216 … −220 dB in dread B, siege A / B, dragon C, triumph B); with the hall's reverb its
  tail falls 24.8–27.1 dB in a second.
- **Dense scenes**: the village battle (`siege` B, the crowd and the blaze, 27 sounds in 10 s) peaks
  at −4.5 dBTP, the master compressor's gain reduction 2.2 dB on average (5.6 at most; 1.4 with the
  music alone); the dragon (`dragon` C and 17 sounds) −4.9 dBTP, 2.7 dB (4.6; 2.0): the sounds push
  the music down 0.8 dB in both.

**Small speakers.** Dark is a register, not a missing midrange: a laptop or phone speaker plays
little below 150–200 Hz, so a fight whose melody and accompaniment live there sounds quieter than
the exploration it interrupts. The review of the first somber pass (2026-10-15) measured each
section through a 4th-order 200 Hz highpass (a scratch script; no committed check reproduces it) —
the fights lost 3.4–5.8 LU there — and gave the dark scores their cuivré lead: a horn forced brassy
whose energy above 1 kHz survives a small speaker. Since the overhaul it is a `brass` event with
`cuivre: true` on its own sub-bus (`hnc`: its brightness never under 1.3 kHz, a nasal 1.2 kHz peak),
eased by 2.5 dB at 3 kHz in `ascent` and `dragon` (`eq.hnc`); the share below 250 Hz, the centroid
and the lead's clarity (above) are what `vq_audio` measures of it now.

### 6.6 The Bells of Evermere's tracks and bells (`evermere/Scores.js`, `evermere/Bells.js`)

Nine tracks written with the same kit (§6.2) on the same instruments (§6.3, §6.4) and the campaign's
bells, built from their seeds by `scoreTrack` (EvermereAudio.js wraps Scores.js's: a region's track
gets a live `start`, below) with `buildScoreSections(def, rng, EV_KINDS)` — the kit's kinds and the
bells'. Evermere's code is a pack of its own: Vanquish downloads none of it.

**The motif.** Four notes, one per bell and one per line of the bell-song (EVERMERE_CAMPAIGN.md
§2.3): the song's line endings, 5̂ 3̂ 6̂ 1̂ of D major — A F♯ B · D (`MOTIF`). The bell-song itself is
a 3/4 lullaby in D, four lines of four bars, each ending on its bell's note (`SONG_1` … `SONG_4`).
Every track carries the motif's first three notes (transposed to its key, as consecutive notes of a
melody or a bell's line); the fourth — Rest's, the tonic, the line Linnet cannot remember — sounds
only in `firstspring` A, where the four Season Bells (great bells A3 F♯3 B3 D3) ring it at the song's
line endings. Over the relative minor the incomplete motif lands on the minor tonic (B: Evermere
frozen); the missing D would have made it major. The Hush Bell plays it backwards in the parallel
minor (`RETRO`: D B♭ F A — on the far minor great bells in `rimeholt` A, the tubular bells in B, the
trombones in `hushedking` B, the great bells against Linnet's motif forward on the tubular bells in
`hushedking` C). The Hush Bell and the Bell of Rest are one pitch, D3, minor and major tierce. A
region's `frozen` section plays the motif cold (the celesta, the solo cello); its season's section
rings the region's own bell on the motif's note it carries — Waking the first (D5 in G), Tides the
second (C♯5 in A), Harvest the third (C5 in E♭) — and resolving from one to the other at the thaw is
the music's part of it.

**The moods as numbers** (`MOOD`, asserted by `npm run ev:test`: the tempo and meter, the lead's
register, the mode — every pitched note in it but the chromatic notes listed —, the onsets a second;
the lead's instrument; the bell's role):

| Section | Tempo, meter | Key, mode | Lead (MIDI) | Onsets/s | The bell | Mood |
| --- | --- | --- | --- | --- | --- | --- |
| `hush` A | 66, 3/4 | B aeolian | celesta 74–88 | 1.6 | the motif far off on the tubular bells (A4 F♯4 B4, bars 3, 7, 11) | Evermere frozen at the blue hour: a music box plays the lullaby in B minor and stops where Linnet stops; the harp holds its breath with it |
| `hush` B | 66, 3/4 | D major / B minor | flute 62–74 | 2.2 | the tubular bells far off; the celesta's motif over D (bars 8–10), its D missing (bar 11) | warmth: the flute low over the harp |
| `waking` frozen | 76, 4/4 | E aeolian, C lydian lift | celesta 69–78 | 0.8 | none: the bell is frozen | buds under ice: the motif (D B E), an icy shimmer, a low drone |
| `waking` A | 76, 4/4 | G major, A-major lift | flute 67–81 | 2.5 | the Bell of Waking (tubular D5) every 4 bars; its motif far off (bar 7) | wonder to a first triumph: flute, harp, strings, the horn's counter |
| `tides` frozen | 78 (6/8: ♩. 52) | F♯ minor | flute 68–78 | 1.3 | none | comedy and heartbreak: a ledger's spiccato tick under the flute's lament |
| `tides` A | 78 (6/8) | A major | flute 66–81 | 2.6 | the Bell of Tides (tubular C♯5) bars 0 and 8; the motif's peal into the loop | hope: a lilting tune on the flute in slurred pairs, the horn rising |
| `harvest` frozen | 69, 4/4 | C minor | flute 60–72 | 1.0 | Brother Fallow's handbell (G5) alone | dread to the low point: a slow heartbeat, a low "oo" choir, the flute low and breathy |
| `harvest` A | 69, 4/4 | E♭ major | flute 63–79 | 3.5 | the Bell of Harvest (tubular C5); the handbells' peal; the motif's peal | grace at the golden hour: an air on the flute (the old horn chorale an octave up), the choir, the harp |
| `rimeholt` A / B | 60, 4/4 | D minor | cuivré horn 49–62 | 1.0 / 2.1 | the Hush Bell's retrograde far off (A), near on the tubular bells (B) | night under the aurora: ominous, the climb |
| `hushfight` hush · waking · tides · harvest · rimeholt | 120, 4/4 | B · E · F♯ · C · D minor | horn 52–77 | 5.2 | the music box frantic (hush), Brother Fallow's handbells (harvest), the Hush Bell (rimeholt) | a fight of the region: the motif's three notes as a motto, a 3 + 3 + 2 ostinato |
| `guardian` A · B · C | 132, 4/4 | A · D · A minor | horn 60–77 | 5.8 | the held season's bell on the motif (C) | the three guardians' phases; a release, not a victory |
| `hushedking` A · B · C | 108, 4/4 | D minor | horn 61–77 | 3.3–3.7 | the Hush Bell; the cantor's handbells (B); the two bells fighting (C) | a bell-founder's grief — the lullaby in minor, tragic, not evil |
| `hushedking` rest | 60, 3/4 | D major | solo cello 50–64 | 0.8 | the celesta's motif, then silence | the reconciliation: the cello sings the song and stops at "Rest, little year—" |
| `firstspring` frozen | 66, 3/4 | B minor | celesta 66–83 | 0.4 | the music box's motif in octaves, a bar of silence where its D would be | the frozen hub at dawn |
| `firstspring` A | 66, 3/4 | D major | flute 74–88 | 2.2 | the four Season Bells at the line endings: the motif complete | the first spring: the whole song |

**Sections and roles.** A region's track (`waking`, `tides`, `harvest`, `firstspring`) has a `frozen`
and an `A` section, one tempo and meter, every held note ≤ a bar and every pedal re-spoken each bar
(a beat into the next): it switches at any bar line with at most a beat of overhang. EvermereAudio.js
gives its built track a live `start` — `frozen` while the thaw field is frozen, else `A` — so it
starts where the level stands whoever starts it (CombatMusic, a story's `music` line, a level's
arrival); the pack's `direct` moves the playing one between the two at the next bar when the front
has reached the camera (`thawField.frozen || at(focus) < 0.5` for `frozen`). `hushfight`'s sections
are named after the region tracks: CombatMusic plays the one of the level's exploring track
(`EV_ROLE_SECTIONS` `regional`, CombatMusic.js — the combat chunk's table, not the game chunk's);
`guardian`'s and `hushedking`'s A / B / C are the boss's phases, and their fall is a release: no
victory stinger, the level's track back over 4 s (`release`). `hushedking`'s `rest` section (3/4,
60 bpm: a section's own `bpb`, ScoreKit.js) is the reconciliation and the track's start: a story's
`music hushedking` (no fight runs) lands on it — the boss fight asks for its phase (CombatMusic
passes `section: 'A'`, then B, C) —, and `music hushedking.rest` names it. `hush` and `rimeholt`
alternate A, B as Vanquish's played-whole tracks do. The finale's cues (bc-crown) fit them: `music
off` at the crown breaking is a written silence, `music hushedking` at "Rest, little year—" the
reconciliation, `music firstspring` on the fourth toll the motif whole (its `A` once the thaw field
has thawed — `firstspring.A` names it).

**The bells as instruments** (`evermere/Bells.js`, registered with the kit's renders —
MusicRenders.js `registerRendered` — when the pack arrives; keys seeded by `hashName`):

| Kind | Event | Key | Render | Plays on |
| --- | --- | --- | --- | --- |
| `bell` | `{ midi, vel, minor?, decay? }` | `bell@50:maj:7` | the great bell (12 partials, each a beating doublet; the major or the minor tierce; the clapper), 1.3 × decay + 0.8 s ≤ 24 s, 16 kHz | `bells` (the score's bells bus, its reverb send built for it), level 0.6 |
| `tubular` | `{ midi, vel }` | `tubular@69` | a free-free tube's modes 0.62 … 7.14 of the strike note, a rawhide mallet, 8.6 s, 16 kHz | `bells`, 0.5, soft layer |
| `handbell` | `{ midi, vel }` | `handbell@81` | the fundamental and the twelfth, the clapper's tick, 4.9 s, 24 kHz | `metal`, 0.42 |
| `chime` | `{ midi, vel }` | `chime@76` | the celesta / music box: a pure fundamental, a whisper of the octave, the tine's ping (6.27 ×), a felt hammer, 3.4 s, 24 kHz — a melodic kind (its `lead` events count) | `lute` (the celesta's level is a track's `mix.lute`, its `eq.lute` a 600 Hz warmth and an eased 6 kHz) |

Every bell rings to ≤ −40 dB under its peak before its buffer's end fade (`ev_audio`'s tails).

**Measured** (`sandbox/ev_audio.html`, 2026-10-22, all 29 checks; loudness integrated against the
song's −19.3 LUFS measured the same way, HP200 the same through a 200 Hz high-pass — small speakers —,
the lead's clarity its 200 Hz–4 kHz energy over the rest's, median / 10th percentile):

| Section | LU | TP dBTP | < 250 Hz | Centroid Hz | HP200 | Clarity dB |
| --- | --- | --- | --- | --- | --- | --- |
| `hush` A / B | +1.1 / +0.6 | −8.3 / −9.2 | 2 % / 5 % | 820 / 426 | +1.2 / +0.6 | 15.0 / 2.4 · 14.4 / 11.3 |
| `waking` frozen / A | +0.9 / +0.9 | −9.8 / −8.4 | 1 % / 9 % | 581 / 548 | +1.1 / +0.7 | 20.8 / 6.0 · 11.6 / 8.3 |
| `tides` frozen / A | −1.8 / −0.6 | −15.2 / −9.7 | 2 % / 11 % | 561 / 550 | −1.7 / −0.9 | 13.8 / 11.2 · 10.3 / 6.4 |
| `harvest` frozen / A | −1.5 / −2.8 | −13.5 / −8.8 | 9 % / 19 % | 376 / 457 | −1.5 / −3.5 | 14.8 / 8.8 · 8.9 / 3.5 |
| `rimeholt` A / B | −2.7 / +0.3 | −6.5 / −5.7 | 25 % / 32 % | 736 / 669 | −3.3 / −0.4 | 12.2 / 8.2 · 10.6 / 7.0 |
| `hushfight` (five) | +1.2 … +1.5 | −6.4 … −5.4 | 29–34 % | 383–488 | +0.3 … +0.6 | ≥ 9.1 / ≥ 4.0 |
| `guardian` A / B / C | +1.5 / +2.4 / +2.6 | −5.9 / −5.2 / −5.9 | 33 / 29 / 30 % | 449 / 492 / 541 | +0.6 / +1.6 / +1.7 | ≥ 10.0 / ≥ 4.2 |
| `hushedking` A / B / C / rest | −0.9 / −0.1 / +0.9 / −2.6 | −5.8 … −10.3 | 41 / 39 / 37 / 26 % | 388 / 410 / 482 / 529 | −2.1 … −3.5 | ≥ 9.8 / ≥ 3.5 |
| `firstspring` frozen / A | +2.2 / +1.4 | −6.1 / −8.4 | 1 % / 9 % | 679 / 761 | +2.3 / +1.3 | 15.2 / 3.5 · 12.4 / 9.0 |

(`tides` A and `harvest` A as of 2026-10-29, after a listener found their leads jarring: the fiddle
measured alone had 15 % of its energy at 2–6 kHz — every other lead ≤ 6 % — and its centroid at
1.2 kHz; the horn chorale attacked every note hard, 6.5 LU over its bed. Softened (slurs, a softer
bow, EQ) they still did not please, so the listener chose new leads from level-matched previews —
for each, a cello, a string section and the flute (each ≈ 5 LU over the rest, as the leads not
flagged): the flute for both, Saltcombe's tune at its pitch in slurred pairs, Amberfield's chorale an
octave up — and then, from the same kind of previews, for both frozen sections too (the solo cello's
laments an octave up; Amberfield's B2 held as D, under the flute's C4). Measured with the lead, the rest and the whole rendered apart, the method in
KNOWN_ISSUES EVM-01.)

Renders: 3.05 (`tides`) … 10.5 MiB (`hushedking`) a track, a level's set ≤ 25.7 MiB (the Bell
Court: `rimeholt` + `hushfight` + `hushedking`); the longest main-thread block 6.8 ms; a stop leaves
≈ −220 dB. The 36 sounds (§4.3): every one inside its role's window (the big ones −3.9 … +2.2 LU over
the song, the drip and the mark −13.8 / −13.7), true peak ≤ −8.8 dBTP, ≤ 2 nodes a play, 56 buffers,
12.9 MiB. The ambience: the surf −24.2, the howl −28.8, the ice's bed −30.4 (melting −24.0), the
crows −28.7 LUFS against the old layers' −30.1 … −25.1. The timing gates (`only=cost`), measured
only on a machine shared with a dozen harness runs: the paced RTF ≤ 1.09 × Emberfall's; the longest
`_scheduleMusic` call 1.0–2.6 ms a section, with single spikes to 3.6 ms in another section each run
(over the 3 ms gate) — to be measured again alone on the GPU.

---

## 7. Testing and offline rendering

```js
const ctx = new OfflineAudioContext(2, 44100 * 20, 44100);
const audio = new AudioSystem({ context: ctx });
await audio.unlock();                       // builds the graph on the offline context
audio.startMusic({ fade: 0.1 });
audio.setAmbience({ wind: 1 });
audio.prescheduleOffline(20);               // offline contexts have no running clock
const buffer = await ctx.startRendering();  // analyse RMS / peaks / NaNs
```

`window.__core.analyzeAudio()` in the core sandbox does this and draws a spectrogram overlay.
The action scripts `sandbox/core.audio.actions.json` and `core.audio2.actions.json` run the
audio checks through the headless harness. [`sandbox/combat_fx.html`](../../../sandbox/combat_fx.html)
(`sandbox/combat_fx.actions.json`) renders every combat SFX offline (started, ≤ 6 nodes, finite,
audible, no clipping) and an Emberfall → battle crossfade → boss section B → stinger sequence
(tempo per track, no gap), and checks the remembered track; `window.__cfx.renderTrack(track,
seconds, mute)` measures a track's level per second (optionally with voices muted, e.g.
`['_taiko']`). When scheduling offline by hand, reset `audio._voices = 0` before each
`_scheduleMusic(now)`: no voice ends before rendering starts, so the voice cap would otherwise
drop notes after a few seconds of dense music. See
[TESTING_AND_VERIFICATION.md](../../development/TESTING_AND_VERIFICATION.md).

[`sandbox/combat_audio.html`](../../../sandbox/combat_audio.html) (`combat_audio.actions.json`,
`window.__caudio`) is the combat **audio QA and listening page**: it renders every combat SFX (at
its in-game call volume), both stingers, the five music sections, four dense scenes and the victory
sequence through the real `CombatMusic` offline at 44.1 kHz and measures sample peak and 4×
true peak, BS.1770 loudness (M / S / I), crest, DC, attack, the *cut* (what `stop()` removes, from
a second render with every stop delayed), gain steps (the logged gain automation), *leaks* (sound
before an envelope begins, from a render where new gains start at 0), the 2–6 kHz level and the
share below 40 Hz, and — in the dense scenes — the master compressor's gain reduction every 100 ms
with and without the SFX. Each row has a waveform with a dB envelope, a spectrogram and a ▶ button
(live playback); 12 checks (`results.allOk`: no NaN, true peak ≤ −1 dBTP, cuts ≤ −50 dB, no steps
or leaks, role loudness windows, 2–6 kHz ≤ the brightest peaceful sound + 3 dB, < 40 Hz ≤ 20 %,
tracks within ±3 LU of the song, the scenes, the victory sequence). `identity()` compares the
peaceful audio with recorded numbers (`PEACEFUL_GOLDEN`, song event hash `6e15567a`) and
`compare(url)` sample-by-sample with another `AudioSystem` module (an A/B against a copy of the
old file). Offline renders repeat only to ≈ 1e-7 (the song's reverb ≈ 1e-5: `onended` disconnect
timing), so identity is a sample difference, not a hash. The analysis takes 35–80 s. A new combat
sound belongs in its `GAME_VOL` and `ROLE` tables ([TASK_PLAYBOOKS §17](../../ai/TASK_PLAYBOOKS.md#17-add-a-sound-effect)).

[`sandbox/vq_audio.html`](../../../sandbox/vq_audio.html) (`vq_audio.json`, `window.__vqa`; the
analysis ≈ 2.5 min, run it alone on the GPU) is Vanquish's QA and listening page. Every track is
primed (`primeMusic`) before any music is rendered, then every section of the six tracks (one full
loop each), the 31 sounds, the seven layers and two dense scenes (the village battle over `siege` B
with the crowd and the blaze; the dragon over `dragon` C) are rendered offline with the game's
settings against the references rendered the same way — the song, `battle` / `boss`, the combat
sounds of each role and the peaceful sounds — and measured: BS.1770 loudness, peak and true peak,
RMS, length, the spectral centroid, the shares below 40 and 250 Hz, the 2–6 kHz level; per music
section the lead's clarity (the `lead` events and the rest as two stems — each voice routed by the
event it plays, so both draw the same random numbers as the mix —, the master compressor
neutralised: the lead's 200 Hz–4 kHz energy over the rest's in 2048-sample frames where the lead
plays) and the cost (voices alive at once, the nodes they hold, the instance's bus and LFO nodes,
every node created accounted for — a node in no voice and no instance is a leak — and the
crossfades' two instances); the rendered music (prime time, bytes, keys per track, the main
thread's longest block, `missed`, the keys played against the keys primed); the stop probe (what
`stopMusic({ fade: 0.3 })` leaves, with the reverb a unit impulse and with the hall); the
instruments' regression probes — a slurred join's dip against a held note (solo cello, horn,
violins; siege A's lament as scored, reported), a slur whose tied note a section switch takes away
(it must end on its own pitch), a far great drum against a near one, the metals' buffers and a
crash and a swell as played ringing into their end fades, the timpani rolls' last strokes on their
notated ends and the stroke of the roll's pitch that takes one over —; per sound the nodes a play
creates and the main thread its renders take; the score's structure (bar lines, events inside
their sections); CombatMusic's role sections and phases (and the old behaviour on a level without a
soundtrack); the AudioDirector's crowd / blaze; the Vanquish sections AudioSystem accepts before its
module arrives; and a live smoke test (a running AudioContext: siege, its section switch, the
layers, the renders' main-thread blocks). **38 checks** (`results.allOk`; their limits in
[§6.5](#65-vanquishs-music-measured)), each failure a console error (`--strict` exits 1). Buttons
play everything on a live AudioSystem; a row shows its waveform and spectrogram.

Modes (the header of `sandbox/vq_audio.js` lists every parameter):

- `?only=cost` — the timing gates alone (12 checks, ≈ 4 min, alone on the machine): each section's
  RTF against Emberfall's in the same run (≤ 2.75 ×, best of 2), **rendered paced as in play** — the
  render suspended every 0.04 s and the scheduler run there with its 0.35 s lookahead, only render
  time counted (`renderPaced`; Emberfall measured before and after, its drift printed) —, the
  crossfades over the 10 s after their switch, and the longest single `_scheduleMusic` call (≤ 3 ms,
  best of 2 call by call: a call preempted in one run only is not the code's); beside them, ungated,
  the RTF of the loop scheduled whole before the render.
- `?stems=1` — each section's stems (melody, harmony, bass, drums; 12 s from the lead's first note)
  against the mix there. `?only=music|sfx|amb|stop|probes` one part (`sfx` alone gives real
  per-sound main-thread times: in a full run the music's renders came first); `&sec=<s>` seconds per
  music section instead of one loop (`only=music&sec=52`); `?only=stop&leak=<bus>` the stop
  probe's own test (a bus sent past the faders into the reverb: it must fail).
- **The compare mode** — `?old=<dir>` with [`vq_audio.compare.json`](../../../sandbox/vq_audio.compare.json):
  a full copy of `src/engine/audio` taken at another commit, with its own AudioSystem (old scores
  through old instruments), measured side by side with the current code; `&diff=1` adds the identity
  proof (the WebAudio call trace of every render hashed, and the best of `k` old / new sample matches
  against the code's own run-to-run drift). Making the copy (the header of `sandbox/vq_compare.js`):

  ```bash
  mkdir -p .check/vq_old/<sha>
  git archive <sha> src/engine/audio | tar -x -C .check/vq_old/<sha>
  cp -r src/engine/utils .check/vq_old/<sha>/src/engine/
  npm run check -- --page=sandbox/vq_audio.html "--query=old=../.check/vq_old/<sha>/src/engine/audio" --out=<name> --fps=0 --wait=500 --script=sandbox/vq_audio.compare.json
  ```

  Any commit works — `5f1528d` (one `VanquishAudio.js`), `8eae8ff` (the split) and later; the old
  scores' kinds have stem groups and a lead classifier of their own there (`OLD_STEM_KINDS`,
  `LEAD_KINDS`).

**The character report** (no check; `summary().character`) says what each section is made of — from
its score: the tempo, the duration-weighted mean MIDI pitch and range of its melody (its `lead`
events; in a score without them the melodic kinds), the harmony events' classes by their beats (the
root that explains the most pitch classes: minor, diminished, major, augmented; open — no third, no
dissonance —; cluster) with the share of minor + diminished among the triads and the share holding
a minor second or a tritone, the pitched notes at C5 or above, percussion hits per bar (of which
low: timpani, the great drum, the taiko) — and from its render: the centroid, the energy below
250 Hz, the loudness against the song and the most voices it keeps alive at once. Every score kind
has a stem group (`STEM_KINDS`): a kind without one fails a check, never dropping out of the stems
in silence.

**Outside the page:**

- [`tools/test-vq-scores.mjs`](../../../tools/test-vq-scores.mjs) (`npm run vq:test`, Node, ≈ 1 s;
  169 checks on the 13 sections) builds every track twice and asserts the orchestration rules: the
  kinds (`SCORE_KINDS` exactly the new instruments' and the harp and flute), two builds identical,
  no `Math.random` under `src/engine/audio/`; events inside their sections, the holds and pedals of
  the switching tracks; the instruments' ranges and velocities in (0, 1]; `LOW_LIMIT` on every pair
  of held notes sounding together; the lane rule on ≥ 90 % of melody onsets; at most 7 lines at once;
  the modes (no A natural in `ascent` B, the dragon's grind in C locrian, no G natural in `dragon` A
  and B, no root-position major chord but D♭ in any half bar of the dragon); no instrument struck
  twice at once; no held brass note doubling the tune above it; the full cadences on their root;
  every melody marked `lead`; `rr` and `jitter` stamped, a slur's tied note on its predecessor's
  jitter; and the character guard — in the dark sections the minor + diminished and minor-second /
  tritone shares within 5 points of the scores before the overhaul (`8eae8ff`, measured per moment),
  the melody's mean pitch within 3 semitones. It prints a table per section with its event hash.
- [`sandbox/vq_lazy.json`](../../../sandbox/vq_lazy.json) (`--page=game.html --query=autostart=1
  --fps=0 --wait=0 --strict`): on Emberfall, *The Ferryman's Lantern* and Cinderwatch Pass nothing of
  Vanquish's audio is fetched (no `VanquishAudio` or `vanquish/` resource), with the level's and the
  combat tracks primed, kept and played.
- [`tools/check-chunks.mjs`](../../../tools/check-chunks.mjs) (`node tools/check-chunks.mjs
  [--dist=<dir>] [--keep]`): builds with a manifest into a scratch folder and asserts that each pack
  (`VanquishAudio.js`, `EvermereAudio.js`) is a dynamic entry of its own chunk imported statically
  by none, that no module of `vanquish/` or `evermere/` is a manifest key and one chunk at most is
  named after a `vanquish/` module — the shared score kit's, imported by the two packs alone —, that
  each pack's track titles are in its chunk and no other, and that the game chunk stays ≤ 382.31 kB
  (`5f1528d`'s 367.31 kB + 15 kB); it prints the packs' and the kit's sizes and what is left of the
  budget.
- [`sandbox/ev_audio.html`](../../../sandbox/ev_audio.html) (`ev_audio.json`, `window.__eva`;
  `--page=sandbox/ev_audio.html --query= --fps=0 --wait=500 --strict`, ≈ 2 min, alone on the GPU) is
  The Bells of Evermere's QA and listening page, `vq_audio`'s measures on Evermere's pack: every
  track primed first (≤ 16 MiB a track, a level's set ≤ 32 MiB, the longest render block < 8 ms);
  every section over one loop — ± 3 LU of the song, true peak ≤ −1 dBTP, below 250 Hz ≤ 45 % dark /
  30 % bright, the centroid ≥ 330 / 480 Hz, the lead's clarity (median ≥ 6 dB, 10th percentile ≥
  2 dB), ≤ 48 voices / 300 voice nodes / 100 instance nodes with every node accounted for, no note
  missed, and through a 200 Hz highpass each fight at least its region's exploring section − 1 LU
  (small speakers); the stop probe; the bells' tails (≤ −40 dB before their end fades); the flow (a
  region's track starting frozen or thawed with the thaw field, the switch at the next bar, a
  section in a name, sections asked for before the pack arrives), CombatMusic on Evermere's
  soundtrack (the regional fight, the phases, the release, a soundtrack the story changed), the
  frozen year's director; the race (a start waiting for its renders gives way to a stop or a later
  track, `musicStopped`); the 36 sounds (start, ≤ 6 nodes, true peak, role windows, tails — ≤ −60 dB
  dry, the long bells ≤ −40 —, < 40 Hz, 2–6 kHz; the tuned notes: the fork D5 ± 3 cents, the motif A5
  F♯5 B5 ± 10 cents); the layers; and that the page fetched none of
  Vanquish's audio. `?only=cost`: the timing gates (paced RTF ≤ 2.75 × Emberfall's, the longest
  `_scheduleMusic` call ≤ 3 ms; best of 2) alone; `?only=music|sfx|amb` one part (`?only=flow`: the
  flow, CombatMusic and the director only, ≈ 10 s). For tuning, `__eva.clarityMap(track, section)`
  lists a section's least clear windows (time, bar, ratio, the lead under its peak) and the lead's
  clarity against each part of the rest alone (harp, basses, strings, the others).
- [`tools/test-ev-scores.mjs`](../../../tools/test-ev-scores.mjs) (`npm run ev:test`, Node, ≈ 1 s): the
  nine tracks built twice; the kit's rules (ranges with the bells', `LOW_LIMIT`, the lane on ≥ 90 %
  of melody onsets, ≤ 7 lines, no doubled onset, slurs on their jitter, no held brass doubling the
  tune above it), holds ≤ a bar and pedals re-spoken every bar where a section switches at a bar
  line, no held melody note a semitone (or a major seventh, a minor ninth) from held harmony on more
  than 8 % of onsets (the critic's clash, CINEMATIC_CAMPAIGNS §9.4); `MOOD` (tempo, meter, the lead's
  register, the mode, onsets a second, and each fight at least as dense as its region's exploring
  section); the motif — every track carries its first three notes or the retrograde, the four only in
  `firstspring` A —; the full cadence on D. It prints a table per section with its event hash.
- [`sandbox/ev_lazy.json`](../../../sandbox/ev_lazy.json) (`--page=game.html --query=autostart=1
  --fps=0 --wait=0 --strict`, ≈ 2 min): on Emberfall, *The Ferryman's Lantern*, Cinderwatch Pass and
  Vanquish nothing of Evermere's audio is fetched (no `EvermereAudio` or `audio/evermere/`
  resource; its sounds never primed); on The Bells of Evermere's Blossomwood nothing of Vanquish's
  scores or recipes (`VanquishAudio`, `vanquish/Scores.js`), its tracks primed and played — then, in
  the game (`ev_audio.js` `evGameCheck`), the region's track in its frozen section with the howl and
  the ice's bed up and no birds, and after the toll's scene its season's section, the birds back,
  every note rendered in time.
- **In the game** the campaign's scripts (`vanquish.{opening,siege,boss,festival,journey}.json`,
  `fix_director.travel.json`) arm a music watch as their first step and report at their end
  (`vq_compare.js` `armMusicWatch` / `musicReport`): the track a `music` line names plays within
  0.5 s of the line (dread within 0.2 s on the opening), no note missed (`vqRenders.music.missed`),
  the rendered music resident no more than the sets kept, playing or released within their grace,
  and no render block of 8 ms or more outside a level load.
- `combat_audio.actions.json` logs a console error when `identity()` is not ok, so `--strict`
  fails on any change to the peaceful audio, the song or the combat tracks.

The scripts, their queries and every assertion:
[TESTING_AND_VERIFICATION.md §8.2.1](../../development/TESTING_AND_VERIFICATION.md#821-vanquish-the-evil-dragon);
the recipe for changing a score or an instrument:
[TASK_PLAYBOOKS §30](../../ai/TASK_PLAYBOOKS.md#30-change-a-vanquish-score-or-instrument).

---

## 8. Extension points and gotchas

- **A campaign's audio pack** (Vanquish's, Evermere's; a third the same way): its names in
  `AudioSystem.js` (a list of their own; the tracks in `packOf`), its door (`load*`, `packMod`,
  `PENDING`), its module exporting what AudioSystem calls (`playSfx`, `primeSfx`, `primeMusic`,
  `musicReady`, `retainMusic`, `musicRenders`, `renders`, `scoreTrack`, `scoreBuses`, `scoreVoice`,
  and `buildLayer` / `scheduleLayers` / `LAYER_GAIN` for its layers); its instruments as rendered
  kinds of the shared kit (MusicRenders.js `registerRendered`) and its scores built with its own
  kinds table (`buildScoreSections(def, rng, kinds)`). Never import a pack statically
  (`node tools/check-chunks.mjs`), never retune what the kit renders for another pack.
- **Adding an Evermere sound:** the name to `EV_SFX_NAMES` (one string, split: the game chunk carries
  it), its recipe to `evermere/Sounds.js` `EV_SOUNDS` (`gap` its shortest re-trigger), its role in
  `sandbox/ev_audio.js` `ROLE`, then its `gain` into the window.
- **Adding a Vanquish sound:** add the name to `VQ_SFX_NAMES` and `SFX_MIN_INTERVAL` and its recipe
  to `VQ_SOUNDS` (a `Sketch` graph; `await s.pace()` between big parts), then set its `gain` so
  `sandbox/vq_audio.html` puts it inside its role window (add it to `ROLE` there).
- **Changing a Vanquish score or instrument:** the recipe is
  [TASK_PLAYBOOKS §30](../../ai/TASK_PLAYBOOKS.md#30-change-a-vanquish-score-or-instrument) —
  `npm run vq:test`, `vq_audio.json` (default, `only=cost`, `stems=1`), the compare mode against the
  commit before, the in-game suites, `node tools/check-chunks.mjs`.
- **Adding a kind of score event** (a new instrument for Vanquish's scores): its type in the
  `ScoreEvent` union and its entry in `KINDS` (`vanquish/ScoreKit.js`; the type check keeps
  `SCORE_KINDS` equal to the union), its voice in `ScoreVoices.js` `scoreVoice` (a live voice: its
  waves in `SPECTRA`, its static filters in `SUB_FILTERS`, its level in `LEVEL_DB`, what it needs in
  `needsOf`) or in `MusicRenders.js` `playRendered` (a rendered one: its recipe in `jobOf`, its keys
  in `eventKeys`, its `PLAY` row, its `ROUND_ROBINS` if it varies), its jitter in `jitterOf`, its
  stem group in `sandbox/vq_audio.js` `STEM_KINDS` (a kind without one fails a check), its kind in
  `tools/test-vq-scores.mjs` `NEW_KINDS`, and — if it needs a bus of its own — its name in
  `ScoreBusName` (and `ScoreEqName`) and the bus built in `scoreBuses`. Never retune what another
  track or AudioSystem's shared instruments use (`_pluck`, `_harpBuffer`, `_pad`, `_flute`,
  `_taiko`, `_sawBass`, `_bell`): Emberfall, `battle` and `boss` must sound the same
  (`combat_audio.actions.json` `identity()`). Nothing under `vanquish/` may import `VanquishAudio.js`
  or `AudioSystem.js`, and in `src/` only `VanquishAudio.js` imports a `vanquish/` module (the QA
  pages and the Node tools may; `node tools/check-chunks.mjs` fails a build that splits one out).
- **Adding a sound effect:** add the name to `SFX_NAMES` and `SFX_MIN_INTERVAL`, write a
  `_sfxX(t, vol, pitch, pan)` that routes through `this._panner(pan, this._buses.sfx, send)`,
  and register cleanup with `_cleanup` / `_later`. Then add a case in `playSfx`. Keep the
  existing names; contract changes must be additive. `playSfx` (and the combat `sfxAt` /
  `ctx.sfx`) take an `SfxName` — the union of `SFX_NAMES` and `COMBAT_SFX_NAMES` — so the type
  check (`npm run typecheck`) rejects a name that is in neither list; the lists are the only place
  to add one.
- **Adding an ambience layer:** add it to `AMBIENCE_LAYERS`, `LAYER_GAIN` and `_ambTargets`, and
  build it in `_createLayer`. Scheduled events (like birds) go in `_scheduleAmbience`.
- **Unlock from a gesture.** The demo calls `unlock()` in `ui.title.onDismiss`, which runs
  synchronously inside the key or click that dismisses the title. With `?autostart=1` (headless
  runs, editor play-tests) there is no title, so `Game._armAudioUnlock` unlocks on the first
  `keydown` / `pointerdown` (capture phase) and starts the level's music.
- **`setAmbience` is partial by default.** Pass `{ replace: true }` to silence the unlisted layers.
- **Timers are wall-clock.** Panner and music-bus disconnects use `setTimeout`. If the tab is
  hidden while a tail rings (the context suspends), that tail can be cut short on return. Minor.
- **No listener position.** Sounds are stereo-panned only. Distance attenuation (fires, water)
  is done by the game through ambience levels.
- **Not heard by the harness.** Anyone changing timbres should do a listening pass in a real
  browser (`npm run dev`, open the core sandbox, press the sfx buttons, M for music; combat sounds
  in `sandbox/combat_audio.html`). Since 2026-10-07 `step` and `blip` stop only after their tails
  have decayed 60 dB (they were cut 45 / 50 dB under the peak, KNOWN_ISSUES AUD-06); what they sound
  like is unchanged (the recorded peaceful numbers still match).

## 9. History and decisions

- **Phase 1** (built together with core; see [core.md §10](core.md#10-history-and-decisions)).
  Verified by offline renders (levels, NaN checks, spectrograms) and a live oscilloscope, not
  by ear.
- **Audit fix:** a `playSfx(…, { delay })` voice was cut off before it sounded, because
  `_later()` scheduled the panner disconnect relative to *now* instead of the voice's start.
  Measured: `playSfx('splash', { delay: 1.9 })` peaked at 0.0000; it now peaks at 0.3885. The
  core sandbox has an `sfxDelay()` regression test.
- **Harp attack:** the pluck excitation was softened (two-pole lowpass plus a pluck-position
  comb) after spectrograms showed broadband click-like onsets.
- **Open items:**
  - Nobody has done a listening pass for taste (mix balance, the harp attack, the melody).
  - Wall-clock disconnect timers.
  - Harp buffers are rendered synchronously on first use (0.5–1 ms each). The builder's notes
    say "about 18 notes, roughly 5 MB"; counting the song's events gives 23 notes and about
    7.7 MB.
- **Later (Phase 4 review):** the demo's `AudioDirector` keeps its water sample points in a
  `Float32Array` (no per-call garbage).
- **Combat (fx-audio-input package, COMBAT.md §12):** `COMBAT_SFX_NAMES` synths, the `battle` /
  `boss` tracks with per-instance tempo, crossfading `startMusic({ track })`, the remembered
  track, `setMusicSection`, `playStinger` and `AudioDirector.combatIntensity`. All additive; the
  default song's construction and scheduled events are unchanged. The combat tracks were balanced
  with offline renders (taiko lowered by about 4 dB after the first pass); still no listening
  pass by ear.
- **Vanquish the Evil Dragon (composer package, 2026-10-15, DRAGON_CAMPAIGN.md §6.9):** the six
  scored tracks and their instruments, `MUSIC_ROLE_SECTIONS` and CombatMusic's role sections /
  `setPhase`, the 31 `VQ_SFX_NAMES` sounds and the `crowd` / `blaze` layers replaced the
  foundation's stand-ins. The sounds were first synthesised in JavaScript on the main thread
  (1.35 s for all, 230 ms for the crowd's babble in one block) and moved to OfflineAudioContext
  graphs: Chrome hands a sampled `setValueCurveAtTime` curve over at ≈ 0.5 µs a point (3 ms for a
  5 500-point curve), so point curves and envelopes became automation events and the computed
  curves are sampled at 200 Hz; graph building and finishing yield every ≈ 3 ms (the longest block
  ≤ 5 ms; the JIT-cold first finishing passes had been 8–14 ms in one block). The defaults, the song, the
  combat tracks and sounds and the peaceful mix are unchanged (`combat_audio.html` `identity()` and
  its 12 checks pass). Judged by numbers and spectrograms only: a listening pass by ear is open.
  Then the scores, the recipes and the layers moved into `VanquishAudio.js`, imported on first use:
  they had added 60.8 kB (18.6 kB gzip) to the game chunk every page loads (365.8 → 426.6 kB); now
  368.5 kB.
- **The battle music made somber and oppressive (2026-10-15):** `siege` (both
  sections), `ascent` B and `dragon` (A, B, C) rewritten: slower (92 / 96 / 76 – 84 bpm against 128 –
  156), dark modes (E and G phrygian, C locrian), the melodies 4–17 semitones lower on average, pedals,
  grinding ostinati, war drums, a funeral bell, low brass clusters, an organ and a low choir; six
  instruments added (`wardrum`, `toll`, `trem`, `organ`, `lowbrass`, `solo`, §6.2) beside the old
  ones, which are unchanged — `dread`, `ascent` A, `festival` and `triumph` build the same events
  and sound the same, and the default song and the combat audio pass `combat_audio.html`'s
  `identity()`. `vq_audio.html` gained the character report and `?old=` / `?sec=` (§7). Judged by
  numbers and spectrograms; the listening pass (KNOWN_ISSUES VQ-06) is still open.
- **The somber scores reviewed (2026-10-15):** a review of that pass found an A natural in G
  phrygian (`ascent` B's D5 cadences, now D°), the dragon's G♭ motif over G naturals (its bars now
  C°), a phase 1 without a pulse (now the low strings' quarters and the heartbeat twice a bar from
  the fifth bar), `ascent` B still heroic in contour (its climbs now fall back, its phrases end on the
  tritone and on A♭ → G), long pedals sounding on under the next section (every hold now ≤ 2
  bars), `dragon` C's buried melody and flat level (choirs moved under the horn, bars 8–11 thinned),
  `siege` B's mild drive (16ths now) and a crowded bass (`dragon` B's organ an octave up, C's "oh"
  choir up). Its biggest finding was the small speaker (§6.2): the fights lost 3.4–5.8 LU through a
  200 Hz highpass; the new `cuivre` voice keeps the low lead's rasp above 1 kHz.
- **The audio split (2026-10-15, `8eae8ff`):** `VanquishAudio.js` (3,064 lines; 967 stay) was split by
  owner into `vanquish/` (§1) with the code moved verbatim, and the contract between the scores
  and the instruments written down: the `ScoreEvent` union and `SCORE_KINDS`, four kinds for
  instruments to come played by adapters through the old voices, and the music-render API as
  stubs (`primeMusic`, `musicReady`, `retainMusic`, `vqRenders.music`) — both replaced by the
  music overhaul (below). Behaviour-identical:
  every section's event hash equal to `5f1528d`'s (Node), the WebAudio call trace of every Vanquish
  section, Emberfall and the combat tracks identical, the 54 sound and voice buffers within 3.6e-7,
  `vq_audio.json` 18 / 18 and `combat_audio` `identity()`; the game chunk 367.31 → 367.83 kB, the
  Vanquish chunk ≈ 73 kB.
- **The music overhaul (2026-10-15 – 16: all six tracks improved toward Emberfall
  Evening's quality, keeping the music and the characters):** the six scores were re-orchestrated on
  a rules-aware kit — `LOW_LIMIT`, voice leading, the melodies first and the lane rule, one voicing a
  bar split across families, legato, a mode kept by the ostinati and the grinds, performance stamped
  at build (§6.2) — and checked in Node (`npm run vq:test`); the live instruments were rebuilt for
  the real-time budget (source-only wavetables, static filters on sub-buses, per-note level
  normalisation, LFO banks, seated ensembles, k-rate parameters, slurs handed on, re-speak in phase,
  §6.3); the percussion, bells and lute became renders on a music lane of their own with the music's
  start gated on them (§6.4);
  every section was retuned with a mix EQ. Built in parallel packages from a design, integrated,
  tuned for cost and mix, reviewed (audible, orchestration, engine, QA runner), fixed, re-reviewed
  and fixed again. Against the scores
  before it (`8eae8ff`, one loop): the share below 250 Hz from 38–65 % to 27–45 % in the dark
  sections (`dread` A 65 → 27 %, `siege` A / B 54 → 44 / 42 %), the centroid from 172–324 Hz to
  344–683 Hz there, the leads from as low as −2.7 / −9.1 dB over the rest (`dread` B) to 6.6–12.4 /
  2.3–7.8 dB everywhere; the cost from 48 voices and 413 voice nodes (`siege` A) to ≤ 37 and ≤ 246;
  what a stop leaves from −30 … −37 dB to nothing past the faders. Proofs that the rest did not move:
  `combat_audio` `identity()` (the song, its events, the sounds, the ambience), the 54 sound and voice
  buffers within 3e-7 of the code before, Emberfall's fingerprint and 57 programs. The character of
  the somber rewrite before it (its per-section table) is in this page's history:
  `git show 5f1528d:docs/architecture/modules/audio.md`. Judged by numbers: nobody has listened
  (KNOWN_ISSUES VQ-06).
- **The Bells of Evermere (composer package, 2026-10-22, EVERMERE_CAMPAIGN.md §6.8):** a second
  campaign pack beside Vanquish's — `EvermereAudio.js` and `evermere/` (its scores, bells and
  sounds) — on Vanquish's score kit, which the build now splits into a chunk of its own shared by the
  two packs (§1); neither campaign downloads the other's scores or recipes, a level of neither
  downloads none of the three chunks. The kit's changes are additive and Vanquish-identical (its 13
  sections' event hashes as before, `toll@` untouched): `buildScoreSections`' kinds table and a
  section's own `bpb` (ScoreKit.js), `registerRendered` / `renderedBus` (MusicRenders.js: a pack's
  rendered kinds), `retainMusic` replacing only its own source's tracks (MusicRenders.js), the bells'
  bus built for a pack's bells (ScoreVoices.js). AudioSystem's door became per pack, a track name may
  carry a section (`'hushedking.rest'`), `startMusic` takes a `section`; the frozen-section logic
  lives in the pack (a region track's live `start`, `direct`'s switch) and Evermere's role sections in
  CombatMusic (`EV_ROLE_SECTIONS`), so the game chunk grew 1.46 kB for the names, the door and the
  director's hook (the composer's allowance, 1.5 kB). The four bells, the nine tracks and the 28 sounds
  replaced the foundation's stand-ins (`EV_SFX_STUB`, `evTrack`; removed). Each mood was written as
  numbers before its notes (`MOOD`); a critic pass of the package's own (the clash rule, the pulse,
  the small speaker, the overhang at a switch — pedals re-spoken every bar —, the low crowding) is in
  `npm run ev:test` and `ev_audio`. Judged by numbers only: **nobody has listened** (as VQ-06).
- **Evermere, the integration round (2026-10-22):** the cold open's `music off` held — on a new
  journey (`?autostart`) the level's track started at the first key, after the story's stop
  (`Game._armAudioUnlock`); the AudioSystem now remembers a stop until a start (`musicStopped`) and
  the game's own start respects it (a start waiting for its renders already gave way: `ev_audio`'s
  race). Eight sounds (`stagBellow`, `motif`, `bellTollFar`, `hushSeal`, `wolfSnarl`, `frostBreath`,
  `shardSpit`, `cantorHush`), each in its role's window; the sounds on the motif's pitches play
  `tuned` (no seeded detune: ± 17 cents was audible against the score).
- **Combat audio QA (2026-09-28, KNOWN_ISSUES COMBAT-11):** `sandbox/combat_audio.html` measured
  what the offline level checks had missed and six of its twelve checks failed on the combat
  commit: envelope leaks (`env()` gains started at 1), clicking `bump()` re-triggers, 16 truncated
  tails, over-loud big moments, a harsh `perfect` / `levelup`, sub-bass and DC in the brown-noise
  rumbles (now `_combatBrown()`), and the victory stinger ducking — instead of ending — the
  clashing boss track (`playStinger`'s additive `duck` option). All twelve pass since; the
  peaceful audio is identical to before (`identity()`, and an A/B `compare()` against the old
  module: the 8 SFX within 1.2e-7, the song within the run-to-run floor). A human listening pass
  is still open.
