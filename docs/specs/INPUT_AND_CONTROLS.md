# Input and controls

> **Purpose.** The normative specification of every input the game and the editor react to: the
> engine's named input actions and their default keyboard bindings (the game is keyboard and mouse
> only), what the game does
> with each action in each situation (title, walking, talking, world map, photo mode), the editor's
> keyboard shortcuts and the order in which keys are dispatched, and the focus rules that keep
> keys from being stolen while the user types.
>
> **Audience.** Game and editor developers changing controls, testers and AI agents scripting input
> (see also [AUTOMATION_API.md](AUTOMATION_API.md)), and anyone documenting controls.
>
> **Source of truth.** [`src/engine/core/Input.js`](../../src/engine/core/Input.js)
> (`DEFAULT_BINDINGS`, focus handling),
> [`src/engine/core/CameraRig.js`](../../src/engine/core/CameraRig.js) (camera input),
> [`src/game/Game.js`](../../src/game/Game.js) (`update`, `CONTROLS`, `toggleMap`,
> `togglePhotoMode`, `_armAudioUnlock`), [`src/game/Player.js`](../../src/game/Player.js),
> [`src/engine/ui/DialogBox.js`](../../src/engine/ui/DialogBox.js),
> [`src/engine/ui/TitleScreen.js`](../../src/engine/ui/TitleScreen.js),
> [`src/game/Weather.js`](../../src/game/Weather.js) (time presets, weather cycle),
> [`src/game/campaign/CampaignFormat.js`](../../src/game/campaign/CampaignFormat.js) (a campaign's
> `controls`),
> [`src/editor/EditorApp.js`](../../src/editor/EditorApp.js) (`_buildCommands`, `_onKeyDown`,
> `_shortcutGroups`), [`src/editor/tools/`](../../src/editor/tools/) (tool keys),
> [`src/editor/viewport3d/Viewport3D.js`](../../src/editor/viewport3d/Viewport3D.js) and
> [`src/editor/map2d/Map2DView.js`](../../src/editor/map2d/Map2DView.js) (view keys). The binding
> contract for `Input` is [ARCHITECTURE.md §4.1](../../ARCHITECTURE.md); where docs disagree, the
> code wins.
>
> **Related.** [../user/PLAYING_THE_GAME.md](../user/PLAYING_THE_GAME.md) (the controls for
> players) · [../user/LEVEL_EDITOR_GUIDE.md](../user/LEVEL_EDITOR_GUIDE.md) (editor workflows and
> mouse gestures) · [../user/shortcuts.html](../user/shortcuts.html) (printable shortcut sheet) ·
> [../architecture/modules/core.md](../architecture/modules/core.md) (the `Input` and `CameraRig`
> API) · [AUTOMATION_API.md](AUTOMATION_API.md) (driving input from scripts)

---

## Contents

1. [The input model](#1-the-input-model)
2. [Actions and default bindings](#2-actions-and-default-bindings)
3. [Keyboard and mouse only](#3-keyboard-and-mouse-only)
4. [What the game does with each action](#4-what-the-game-does-with-each-action)
5. [Game focus and browser rules](#5-game-focus-and-browser-rules)
6. [Rebinding](#6-rebinding)
7. [Editor keyboard shortcuts](#7-editor-keyboard-shortcuts)
8. [Editor key dispatch and focus rules](#8-editor-key-dispatch-and-focus-rules)
9. [Combat levels](#9-combat-levels)

---

## 1. The input model

`Input` ([`Input.js`](../../src/engine/core/Input.js)) is owned by the `Engine` (`engine.input`)
and listens on `window` by default.

- **Keys are `KeyboardEvent.code` values** (layout independent: `KeyW` is the key in the W
  position on any keyboard layout, `Backquote` is the key left of `1`).
- **Actions** are names bound to lists of codes: `bindings` (keyboard; on combat levels also the
  mouse-button codes `Mouse0`–`Mouse2`, [§9](#9-combat-levels)). Game code asks for actions, never
  for keys.
- **Edges accumulate between frames.** `wasPressed` / `actionPressed` see a key tapped between two
  frames on the next frame; `endFrame()` (called by the Engine after rendering) clears the edges
  and the wheel accumulator. Key auto-repeat does not create new pressed edges.
- `consumeAction(name)` swallows an action's pressed edge for the rest of the frame: it removes the
  pressed edges of every code bound to the action, so they are gone for the other actions sharing
  those codes too. The dialog box does this with `choose` and `confirm`, so one press never both
  pages a line (or picks an answer) and starts a new talk.

| Query | Meaning |
| --- | --- |
| `isDown(code)`, `wasPressed(code)`, `wasReleased(code)` | Raw key state / edges (and `Mouse0`–`Mouse2` after `enableMouseButtons`). |
| `action(name)`, `actionPressed(name)`, `actionReleased(name)` | Any bound key held / pressed / released. |
| `anyPressed()` | Any key (or reported mouse button) pressed since the last frame. |
| `getMoveVector()` | `{x, y}`, length ≤ 1, `y > 0` = screen up: the `up`/`down`/`left`/`right` actions (diagonals normalised). |
| `lastDevice` | The device of the latest pressed edge: `'keyboard'` or `'mouse'` (mouse buttons count only after `enableMouseButtons`; the wheel does not change it). |
| `wheelDelta` | Mouse-wheel `deltaY` accumulated this frame (line / page modes converted to pixels: ×16 / ×400). |
| `pointer` | `{ x, y, down, buttons, inside }` in CSS pixels. |
| `enabled` | `false` makes every query return false / zero (including `wheelDelta`). |

## 2. Actions and default bindings

`DEFAULT_BINDINGS` (frozen; each `Input` gets an editable copy):

| Action | Keys (`bindings`) | Game meaning |
| --- | --- | --- |
| `up` | `KeyW`, `ArrowUp` | Move (camera-relative); a dialog's answers: cursor up (arms the list) |
| `down` | `KeyS`, `ArrowDown` | Move; a dialog's answers: cursor down (arms the list) |
| `left` | `KeyA`, `ArrowLeft` | Move |
| `right` | `KeyD`, `ArrowRight` | Move |
| `run` | `ShiftLeft`, `ShiftRight` | Run while held |
| `confirm` | `Space`, `Enter`, `KeyF` | Talk / examine; complete a typing line, then page the dialog on (never picks an answer) |
| `choose` | `Enter`, `KeyF` | Pick the dialog answer under the cursor (armed answers only, [§4](#4-what-the-game-does-with-each-action)) |
| `cancel` | `Escape`, `Backspace` | Close the world map; leave photo mode; complete the typing line |
| `camLeft` | `KeyQ` | Rotate the camera (hold) |
| `camRight` | `KeyE` | Rotate the camera (hold) |
| `zoomIn` | `KeyZ`, `Equal` | Zoom in (hold) |
| `zoomOut` | `KeyX`, `Minus` | Zoom out (hold) |
| `debug` | `Backquote`, `F1` | Toggle the debug panel |
| `time` | `KeyT` | Next time-of-day preset (not in a campaign that turns it off, [§4](#4-what-the-game-does-with-each-action)) |
| `photo` | `KeyP` | Toggle photo mode |
| `help` | `KeyH` | Toggle the controls legend |
| `weather` | `KeyR` | Next weather (not in a campaign that turns it off) |
| `music` | `KeyM` | Music on / off |
| `map` | `KeyN`, `Tab` | Open / close the world map |

`choose` shares Enter and F with `confirm`. The dialog box reads `choose` only while a line's
answers show, and reads it before `confirm`, so there `confirm` is left with Space; everywhere else
Enter and F act as `confirm`.

Also bound outside the action table: the **mouse wheel** zooms the camera; **clicking** the dialog
window completes a typing line and pages on like `confirm` but never picks an answer; **moving the
pointer** over an answer moves the cursor (it does not arm the list; answers that appear under a
resting pointer move nothing) and **clicking** an answer picks it. A **right click** opens no
browser menu anywhere in the game — the loading screen, the title, the world and the UI (`Game.init`
cancels `contextmenu` on the window; a text field such as the debug panel's keeps its own menu;
since 2026-10-14, `sandbox/game.contextmenu.json`). On
**combat levels only** mouse buttons on the canvas and more keys are added at runtime — see
[§9](#9-combat-levels).

## 3. Keyboard and mouse only

The game, its title and death screens and the editor read the keyboard and the mouse only:
gamepad support was removed on 2026-10-14, so that no input change has to be designed and tested
for a pad layout as well.
A connected gamepad does nothing — `Input` has no pad bindings and polls no pad, and the title and
death screens listen for keys and pointer presses only. No pad binding was ever saved, so nothing a
player holds stopped loading.

## 4. What the game does with each action

`Game.update` ([`Game.js`](../../src/game/Game.js)) reads the actions every frame. Its behaviour
depends on the mode (`loading` → `title` → `play`) and on what is open.

```mermaid
stateDiagram-v2
  [*] --> Title: normal start
  [*] --> Walking: ?autostart
  Title --> Walking: any key / click
  Walking --> Talking: confirm near a prompt
  Talking --> Walking: last page closed (+0.8 s talk cooldown)
  Walking --> WorldMap: map
  WorldMap --> Walking: map or cancel
  Walking --> PhotoMode: photo
  PhotoMode --> Walking: photo or cancel
```

| Action | Title screen | Walking | Talking (dialog open) | World map open | Photo mode |
| --- | --- | --- | --- | --- | --- |
| move (`up`/`down`/`left`/`right`) | — | walk 3.2 u/s, camera-relative | the answers' cursor (`up` / `down`; arms the list) | frozen | walk |
| `run` | — | run 5.6 u/s | — | — | run |
| `confirm` | dismisses (any key does) | talk / examine the prompted target | complete the line, then next page; never an answer (locked answers: restarts their quiet; armed less than 0.2 s ago: locks them again; ready: the F keycap hops) | — | — (no prompts in photo mode) |
| `choose` (F / Enter) | dismisses (any key does) | talk / examine (as `confirm`) | as `confirm` while the text types or pages; on answers: picks the one under the cursor once ready (locked: restarts the quiet; armed less than 0.2 s ago: locks them again) | — | — |
| `cancel` | dismisses (any key does) | — | complete the typing line (does not close) | close the map | leave photo mode |
| `camLeft` / `camRight` | — | rotate 70°/s (±60° round north; tighter near the east / west map edges) | — | — | rotate |
| `zoomIn` / `zoomOut`, wheel | — | zoom (14 u/s; wheel 0.012 u per px) within 18–42 | — | — | zoom |
| `map` (N / Tab) | — | open the world map | — | close the map | — (blocked) |
| `photo` (P) | — | enter photo mode | — (blocked) | — (blocked) | leave photo mode |
| `time` (T) | — | next preset (2 s glide) | — | — | next preset |
| `weather` (R) | — | next weather | — | — | next weather |
| `music` (M) | — | music on / off | — | — | music on / off |
| `help` (H) | — | toggle the controls legend | toggle | — | toggle (UI hidden) |
| `debug` (\` / F1) | — | toggle the debug panel | toggle | toggle | toggle |

Details:

- **Title screen** ([`TitleScreen.js`](../../src/engine/ui/TitleScreen.js)): accepts input
  0.45 s after it appears. Any key dismisses it except Shift, Ctrl, Alt, Meta, CapsLock, Tab, F5,
  F11 and F12; so does a click on it. The dismissing key is stopped before it
  reaches gameplay input. Dismissing unlocks audio and (unless `environment.music` is `false`)
  starts the music.
- **The title's language row** (added 2026-10-09; [I18N.md §1](I18N.md#1-choosing-the-language)):
  **L** gives the row (EN · 日本語 · 中文, bottom right) the focus on the current language —
  pressed again it moves on —; **← / →** choose; **Enter** / **Space** switch (the game saves the
  choice and reloads the page); **Esc** / **Backspace** (or any other key) go back without
  dismissing the title. A click on a language switches at once. On a title with the row, L no
  longer starts the game. A campaign's Continue / New journey menu takes only its own keys (↑ / ↓,
  ← / →, W / S, a confirm). The keys are handled by
  `TitleScreen` itself (capture-phase listeners), not by Input actions.
- **`?autostart`** skips the title. Audio is then unlocked by the first key press or click, which
  also starts the level's music — unless that first key is bound to `music` (M), which toggles it
  on in the same frame instead.
- **Talking** ([`DialogBox.js`](../../src/engine/ui/DialogBox.js)): text types at 55 characters
  per second. For 0.15 s after the window opens its input is ignored (`inputGuard`, so the talk
  press does not skip the first line). `confirm` (Space / Enter / F, or a click on the window)
  completes a typing line, then pages on. `cancel` only completes a typing line. The player is
  frozen and the camera input is off until the dialog closes; afterwards `confirm` is ignored for
  0.8 s (`TALK_COOLDOWN`), and a `confirm` pressed while that runs — a player still tapping through
  the talk that ended — puts it back up to at least 0.4 s (`TALK_QUIET`): a new talk needs a moment
  without a press, as the answers do, so Space mashed on past the end of a talk does not start the
  same villager's talk again.
- **A line's answers are mash-proof** (since 2026-10-14). They show 0.12 s after their line has
  finished typing, **locked**: the cursor rests on the first answer, but no selection shows (no
  gilt band, no gem cursor, no F keycap; every label alike). Every Space / Enter / F press and
  every click on the window is swallowed and restarts a quiet of 0.4 s (`choiceQuiet`). When the
  quiet runs out the list **arms** — the band, the gem cursor and G's keycap F fade in on the
  chosen row — and once that look has shown for 0.2 s (`choiceReact`, about a reaction time) the
  next **F / Enter** (`choose`) picks the answer under the cursor. A Space / Enter / F press or a
  window click within those 0.2 s cannot answer what the player saw — it is still the tapping: the
  list locks again (the look hides at once) and the quiet starts over. So the answers are ready
  about 0.6 s after they appear or after the last press. `up` / `down` move the cursor at once
  (wrapping) and arm the list straight away, ready for the next F / Enter. **Space never
  answers:** on ready answers a Space or a click on the window picks nothing and makes the F keycap
  hop. Moving the pointer over an answer moves the cursor without arming the list (rows follow
  `pointermove`, not `mouseenter`: answers that appear under a resting pointer leave the cursor on
  the first); a click on an answer picks it, locked or armed. `cancel` does nothing on the answers.
  So tapping Space through the text can never pick an answer, and a player who stops to read
  answers with the next F or Enter. (`DialogBox.isChoosing`: the answers show, locked or armed;
  `isChoiceReady`: they are armed and `choiceReact` has passed — the next F / Enter picks.)
- **Interaction prompt**: shown for the best target within reach (NPCs within their talk radius,
  doors 1.0, signs 1.35, wells 1.75; at most 1.3 units above or below, roughly in front — for a
  door, facing its leaf also counts, so the prompt stays when the player walks up to the wall; inside
  a Space exit's or a Space event's rectangle any facing counts, so a room's *Go out* stays at the
  far end of its exit). `confirm`
  starts it (the key hint reads "Space").
- **World map** (`toggleMap`): opens only while playing, not while talking, not in photo mode. The
  player stands still while it is open; the clock and the villagers carry on. Open / close play
  UI sounds.
- **Photo mode** (`togglePhotoMode`): not while talking, not with the map open. From the keyboard a
  toast "Photo mode · P or Esc to return" shows first and the UI hides 1.2 s later; the automation
  hook hides it at once. `help` still toggles the legend, but the whole UI is hidden.
- **Time presets** (`TIME_PRESETS` in [`Weather.js`](../../src/game/Weather.js)): Dawn 6.5 →
  Midday 12.5 → Golden Hour 17.2 → Dusk 18.9 → Night 22.5 → Dawn…; `T` glides forward to the next
  preset after the current hour over 2 s and shows its name.
- **Weather**: `R` cycles clear → rain → snow → clear (blended over a few seconds) with a toast
  ("Clear skies", "Rain", "Snowfall").
- **Keys a campaign turns off** (since 2026-10-15): a campaign's `campaign.json` may hold
  `controls: { time: false, weather: false }`
  ([CAMPAIGN_FORMAT.md §2](CAMPAIGN_FORMAT.md#2-campaignjson); only `false` turns a key off).
  Then **T** (`time`) and / or **R** (`weather`) do nothing on every level of the campaign — the
  keys stay bound (and `preventDefault`ed), `Game.update` skips them (`game.controls`) — and the
  controls legend leaves them out. The `cycleTime` / `cycleWeather` hooks still work. *Vanquish the
  Evil Dragon* turns both off: each of its levels keeps its own stopped hour and clear skies.
  *The Bells of Evermere* does too: its hours and weathers move only through the story (a level's
  `environment.states`, `time … <seconds>`, a bell's thaw). R never reaches `frost` anywhere: it
  is not in R's cycle.
- **Music**: `M` toggles and toasts "♪ Music on" / "Music off".
- **Debug panel**: a lil-gui panel with Time & Weather, Post FX, Lighting, Camera, Atmosphere and
  Render folders ([`DebugControls.js`](../../src/game/DebugControls.js)).
- The on-screen controls legend lists: WASD Move, Shift Run, Space Talk / Examine, F/Enter
  Choose an answer, Q/E Rotate camera, Z/X Zoom (or wheel), N/Tab World map, T Time of day,
  R Weather, P Photo mode, M Music, \` Debug panel (`CONTROLS` in `Game.js`; a story adds B Journal
  and a party G Party, both after N/Tab World map); H hides it. A campaign that turns T or R off
  leaves those rows out (`_keysOn`). The legend opens when play starts — except on a campaign that
  opens with a cutscene (on black), where it stays folded until H, so it does not come up over the
  first fight the opening leads into (since 2026-10-15).

## 5. Game focus and browser rules

- **Never while typing.** A `keydown` whose target — or the focused element — is a text-accepting
  element (`<textarea>`, `<select>`, a content-editable element, or an `<input>` other than button,
  checkbox, radio, submit, reset, image, color, file, range) is ignored entirely (typing into the
  debug panel's fields never moves the player). `keyup` always releases a held key.
- **Browser defaults.** For keys bound to any action, `preventDefault()` is called (no page
  scrolling on Space / arrows, no F1 help, no focus move on Tab) — unless Ctrl, Meta or Alt is
  held, so browser shortcuts keep working.
- **Wheel.** Wheel events over lil-gui panels, form fields, `[contenteditable]` and
  `[data-input-ignore]` elements are ignored (`wheelIgnoreSelector`).
- **Losing focus.** Window blur or the tab becoming hidden releases every held key (with release
  edges), so no key sticks.
- The canvas has `tabIndex = -1`: it is not in the Tab order (it can still be focused by a click
  or from script). Focus does not matter for the game, because `Input` listens on `window`.

## 6. Rebinding

`input.bindings` is a plain editable object; changes apply immediately (the set of keys to
`preventDefault` is rebuilt when bindings change). `input.addBindings(keyboard)` replaces whole
action lists in one call and may add new action names (combat levels use it,
[§9](#9-combat-levels)). There is no in-game rebinding UI. From code or a page console:

```js
const input = window.__game.engine.input;
input.bindings.map = ['KeyN', 'KeyJ'];   // add J for the world map (Tab removed)
input.bindings.photo = ['KeyP', 'F2'];
```

The game only asks for action names, so rebinding needs no other change. (The autostart audio
unlock reads `bindings.music` to know which key toggles the music.) Do not rename actions: they
are part of the engine contract.

## 7. Editor keyboard shortcuts

The editor ([`EditorApp.js`](../../src/editor/EditorApp.js)) uses `KeyboardEvent.key` combos
(`Ctrl` also matches ⌘ on macOS). Mouse gestures (painting, box selection, handles, orbit / pan /
zoom) are described in [../user/LEVEL_EDITOR_GUIDE.md](../user/LEVEL_EDITOR_GUIDE.md); Help ›
Keyboard shortcuts (`?`) shows the same list in the app: its File / Edit / View / Help groups are
generated from the command registry (`shortcut`, `aliases`, `keyLabel`), the tool keys from
`TOOLS`, the rest (tool gestures, view controls) is written in `_shortcutGroups`.

### 7.1 Commands

| Keys | Command | Id |
| --- | --- | --- |
| Ctrl+N, Alt+N | New level… (Chrome reserves Ctrl+N in normal tabs: use Alt+N or File › New) | `file.new` |
| Ctrl+O | Open… | `file.open` |
| Ctrl+S | Save (to where the level came from; Save as when it was never saved) | `file.save` |
| Ctrl+Shift+S | Save as… | `file.saveAs` |
| Ctrl+E | Download .json (a copy; the save location does not change) | `file.export` |
| F5 | Play-test | `file.playtest` / `level.playtest` |
| Ctrl+Z | Undo (one stroke or drag = one step) | `edit.undo` |
| Ctrl+Y, Ctrl+Shift+Z | Redo | `edit.redo` / `edit.redo2` |
| Ctrl+X / Ctrl+C / Ctrl+V | Cut / copy / paste objects (paste lands at the pointer when it is over a view) | `edit.cut` / `edit.copy` / `edit.paste` |
| Ctrl+D | Duplicate the selection | `edit.duplicate` |
| Delete, Backspace | Delete the selection | `edit.delete` |
| Ctrl+R / Ctrl+Shift+R | Rotate the selection +90° / −90° | `edit.rotateCcw` / `edit.rotateCw` |
| Ctrl+A | Select all objects (of the visible types) | `edit.selectAll` |
| Escape | Deselect (tools use Esc first to cancel a gesture) | `edit.deselect` |
| 1 / 2 / 3 | Layout: 3D + 2D map / 3D only / 2D map only | `view.split` / `view.3d` / `view.2d` |
| F | Frame the selection | `view.frameSelection` |
| Home | Frame the whole level | `view.frameLevel` |
| Ctrl+G | Toggle the grid | `view.grid` |
| ] / [ | Bigger / smaller brush (1–9) | `view.brushBigger` / `view.brushSmaller` |
| ? (Shift+/) | Keyboard shortcut list | `help.shortcuts` |

Menu-only commands (no key): Open file from disk (`file.openFile`), Find by text key… (Edit menu,
`edit.findTextKey`), Level settings (`level.settings`), Resize level (`level.resize`), Check for
problems (`level.validate`), Assign text keys (Level menu, `level.assignTextKeys`; see
[I18N.md §4.10](I18N.md#410-keys-through-edits-the-editor-the-generators-the-tools)), Open saved
level in the game (`level.openInGame`, only for a project-folder level), the View toggles
(`view.textured2d`, `view.objects`, `view.markers`, `view.showAll` "Show all hidden types",
`view.gameCamera`, `view.postfx`, `view.atmosphere`), Open the Emberfall demo (`help.game`:
`game.html`), All campaigns and levels (`help.launcher`: the launcher, `index.html`), About
(`help.about`). Scripts can run any
command with `window.__editor.app.run('<id>')` ([AUTOMATION_API.md](AUTOMATION_API.md)).

### 7.2 Tools

| Key | Tool | Tool-specific keys |
| --- | --- | --- |
| V | Select / Move | R / Shift+R rotate the selection ±15° (Ctrl: ±90°); arrows nudge 0.5 (Shift 2, Alt 0.1); Delete / Backspace delete; Ctrl+D duplicate; Esc cancels a move or handle drag (restores), else ends a box, else deselects |
| B | Paint tiles | Shift+click: straight line from the last stroke; Alt+click: pick the tile and level under the pointer |
| G | Fill | Shift+click: replace that tile everywhere on the map (not only the connected area); Alt+click: pick |
| U | Rectangle | Shift: toggles "Outline only" for this drag; Esc cancels the rectangle being dragged; Alt+click: pick |
| H | Height (raise / lower / set / flatten / smooth) | Shift inverts raise / lower; Alt+click: pick the level under the pointer |
| T | Stairs | — (click or drag on a ledge; drag from the foot to the top of a cliff for a whole flight) |
| O | Place object | R / Shift+R rotate the ghost ±15° (Ctrl: ±90°; remembered per object type; a non-rotatable type only shows a notice); Esc cancels a line or rect in progress; Alt: no snapping |
| P | Player start | R / Shift+R cycle the start's facing (down → left → right → up; Shift goes backwards); Alt: no snapping |
| I | Eyedropper | Click a tile: picks its tile and level, then returns to the previous terrain tool (Paint, Fill, Rectangle or Height; otherwise Paint). Click an object: picks its type and switches to Place. Shift: stay in the eyedropper |
| X | Erase objects | — (click an object, or drag across several) |

With a tool other than Select active, arrow keys still nudge the selection (0.5, Shift 2, Alt 0.1).

### 7.3 View keys

| Keys | Where | Effect |
| --- | --- | --- |
| Space + left drag | 2D map and 3D view (pointer over the view) | Pan |
| Right button held + W A S D | 3D view | Fly (Shift: 2.5× faster) |
| Right button held + Q / E | 3D view | Turn |
| Q / E | 3D view in gameplay-camera mode (View › 3D: gameplay camera), pointer over the view | Rotate like the game camera |
| F | anywhere (the `view.frameSelection` command) | Frame the selection in both views; with nothing selected (the command is disabled and leaves the key alone) the 3D view, pointer over it, focuses the point under the pointer |

## 8. Editor key dispatch and focus rules

`EditorApp._onKeyDown` (listening on `window`) handles a key in this order:

1. Ignored if another handler already prevented it, during IME composition, while a dialog is open
   (dialogs own the keyboard: Enter commits the focused field first, then confirms) or while a menu
   is open.
2. **Typing** (focus in a text input, textarea, select or content-editable): only **Ctrl+S**,
   **Ctrl+Shift+S** and **F5** work; the field is blurred (committing its value) first. Every other
   key belongs to the field.
3. A focused **slider** keeps its arrows, Home, End and Page keys.
4. **Mid-gesture** (a transaction is open: a stroke, a drag, an inspector slider): only the active
   tool's keys and **Esc** work. Esc cancels the gesture and restores the level as it was.
   Commands are not run, so they cannot fold into the stroke's undo step.
5. Ctrl+C / Ctrl+X / Ctrl+V go through the browser's copy / cut / paste events (the clipboard
   carries `{ "format": "luminati-objects", "objects": [...] }` as text; pasting a whole
   `luminati-level` JSON replaces the document after asking about unsaved changes).
6. **Ctrl combos and F-keys** run their command first — except Ctrl+D, Ctrl+R and Ctrl+Shift+R,
   which the active tool may handle first (the Place tool rotates its ghost by 90°).
7. The **active tool's** `keyDown` (Esc, R, Delete, arrows…).
8. Any other **command** shortcut — when the command is enabled; a disabled one does nothing and
   leaves a plain key to the views (F with nothing selected: the 3D view's focus), while a Ctrl
   combo is still kept from the browser.
9. A **tool letter** (V, B, G, U, H, T, O, P, I, X) switches tools; **arrows** nudge the selection
   (0.5, Shift 2, Alt 0.1).

The 3D view and the 2D map listen on `window` in the capture phase for their own keys: while the
right button is held in the 3D view, W A S D Q E and Shift fly the camera and never reach the
tools; Space over a view arms panning and does not scroll the page or press a focused button.
Controls outside dialogs hand the keyboard back after a mouse edit (dropdowns after a pick,
sliders, switches, toolbar buttons), so tool keys, arrows and Space+drag keep reaching the views.

## 9. Combat levels

Levels with combat ([COMBAT.md §3](../contracts/COMBAT.md#3-enabling-combat-per-level): an
`enemy` object, or `environment.combat: true`) register extra bindings at load with
`input.addBindings(COMBAT_BINDINGS)` and report mouse buttons with
`input.enableMouseButtons(canvas)`
([`src/game/combat/bindings.js`](../../src/game/combat/bindings.js), combat-core;
engine side in [core.md §3.6](../architecture/modules/core.md#36-runtime-bindings-and-mouse-buttons-combat-levels-opt-in)).
**Peaceful levels never do any of this:** there J, K, L, U, I, O, C, 1–4 and mouse clicks do
nothing and are not `preventDefault`ed. Keyboard bindings are only added (those keys were
unbound); nothing that was bound moves.

### 9.1 Combat actions

| Action | Keyboard | Mouse (on the canvas) |
| --- | --- | --- |
| `attack` (3-hit combo) | J | left button (`Mouse0`) |
| `dodge` (roll) | K | right button (`Mouse2`) |
| `skill1` / `skill2` / `skill3` | U / I / O, and 1 / 2 / 3 | — |
| `draught` (Healing Draught) | C, and 4 | — |
| `lock` (tap: lock / next target; hold 0.35 s: release) | L | middle button (`Mouse1`) |
| confirm (talk / read / rest / open) | Space / Enter / F (unchanged) | — |
| choose (a dialog's answer) | F / Enter (unchanged) | a click on the answer |
| run | Shift (unchanged) | — |
| photo | P (unchanged) | — |
| zoom | Z / X / = / − (unchanged) | wheel |

- **The skills per kit.** The three skill actions are the same keys whatever the player's kit
  ([COMBAT.md §29.3](../contracts/COMBAT.md#293-the-swordmaster-kit)): the default `traveler` has
  Whirl Slash, Ember Bolt and Radiant Nova; a campaign whose `campaign.json` sets
  `player.kit: 'swordmaster'` (*Vanquish the Evil Dragon*) has Tempest Edge, Dragonfang Wave and
  Skyfall Judgement; `player.kit: 'bellwarden'` (*The Bells of Evermere*,
  [COMBAT.md §30.20](../contracts/COMBAT.md#3020-the-bellwarden-kit)) has Peal, Toll and Carillon.

  | Action | Keys | `traveler` | `swordmaster` | `bellwarden` |
  | --- | --- | --- | --- | --- |
  | `skill1` | U, 1 | Whirl Slash (Lv 1) | Tempest Edge (Lv 10) | Peal (Lv 3) |
  | `skill2` | I, 2 | Ember Bolt (Lv 2) | Dragonfang Wave (Lv 10) | Toll (Lv 5) |
  | `skill3` | O, 3 | Radiant Nova (Lv 4) | Skyfall Judgement (Lv 10) | Carillon (Lv 8) |

  No binding changes with the kit (`COMBAT_BINDINGS` is the same); only the HUD's slot names and
  icons follow it. The bellwarden's `attack` (J / LMB) swings the hammer combo; a blow that reaches
  her planted Toll bell tolls it at once — no key of its own. Every skill first turns her toward the aim
  (with the mouse: the pointer's point, as for any kit): Peal sounds along that facing; Toll, on
  `skill2` like Ember Bolt, plants its bell at the soft target in front (within 6 u), else 3 u
  ahead; Carillon drops its bells round her.
- Several action edges in one combat sub-step resolve as `dodge` > `skill*` > `attack` >
  `draught`; `lock` is independent. A pressed action is buffered for 10 frames and fires as soon
  as the current action's cancel window allows it.
- Mouse buttons count only when pressed **on the canvas**: clicks on the dialog, choices, title,
  lil-gui panels or the death screen never attack. Releases count anywhere, and losing window
  focus releases every button. The middle-button autoscroll is suppressed on the canvas only (the
  context menu on the canvas too — and, since 2026-10-14, everywhere in the game by `Game.init`). A mouse-triggered attack, skill or dodge aims at the point where the camera ray
  through the pointer meets the plane `y = player.y + 0.8`.
- **Resume guard:** when combat becomes active again (the map, a dialog or photo mode closed),
  combat drops every combat action edge of that frame and ignores an action whose binding is
  still held until it is released — a key pressed as the map closes does not also act, a held J
  does not auto-attack. After a respawn, combat action edges are ignored for 0.25 s.
- Photo mode is refused while foes are engaged ("Not while foes are near") and freezes the player
  on combat levels.

### 9.2 The combat controls legend

On combat levels the HUD legend is `COMBAT_CONTROLS` (13 rows, translated by id:
`combat.controls.<id>`) followed by the game's own lines (`legendExtra`: B Journal with a story,
G Party once someone has joined). Combat builds it once when its UI is set up (`_showLegend`) and
again when the game changes `legendExtra` (`refreshLegend`); nothing switches it per frame.
Peaceful levels keep the single legend of §4.

| Keys (`COMBAT_CONTROLS`) | Row |
| --- | --- |
| WASD | Move |
| Shift | Run |
| J / LMB | Attack (combo) |
| K / RMB | Dodge roll |
| U/I/O | Skills (or 1-3) |
| C | Healing Draught |
| L / MMB | Lock on / next |
| Space | Talk / Rest / Open |
| F/Enter | Choose an answer |
| Q/E | Rotate camera |
| Z/X | Zoom (or wheel) |
| N/Tab | World map |
| T/R/P/M | Time / Weather / Photo / Music |

(The legend's key labels come from `HUD`'s `KEY_LABELS`: `Mouse0` → LMB, `Mouse1` → MMB,
`Mouse2` → RMB.)

A campaign that turns T or R off ([§4](#4-what-the-game-does-with-each-action)) has the
*T/R/P/M* row left out (`combat.legendSkip = ['toggles']`) and the keys still on listed one by one
in `legendExtra`, before the journal's and the party's lines — on *Vanquish the Evil Dragon*:
P Photo mode, M Music, B Journal, then G Party once someone has joined. *The Bells of Evermere*
turns both off too (`controls: { time: false, weather: false }`): the same lines, G from Corin's
join in the Blossomwood on.
