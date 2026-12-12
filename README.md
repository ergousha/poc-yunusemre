# Luminati — a 2.5D pixel-art engine for three.js

An open-source engine combining pixel-art sprites with lit 3D environments, dynamic shadows and
depth of field. Inspired by Square Enix's HD-2D games.

**Luminati** places hand-drawn pixel-art sprites in a lit, shadowed, tilt-shift-blurred 3D
diorama. It is built on three.js r186 with plain JavaScript ES modules (type-checked through their
JSDoc), and **every asset is generated procedurally at runtime** — textures, character sheets,
particles, sound effects and music. The engine and the game ship no image or audio files (the only
images in the repository are the documentation screenshots in `docs/assets/`, three of them the
backdrops the UI sandboxes draw over). The UI is pixel art too —
gilded frames, gem studs and pixel type after the mockup *G · Gilded Today* — and the game plays in
**English, Japanese and Simplified Chinese**.

![Starfall Vale — the Three Sisters falls on Mount Lumen at 17:24, golden hour: terraced pixel-art meadows, cascading falls with spray, wooden bridges and the tilt-shift blur of a roof in the foreground; the location plate top left, the clock and the minimap top right](docs/assets/screenshots/starfall-three-sisters-falls.jpg)

| | | |
| --- | --- | --- |
| ![Emberfall: the village square at golden hour](docs/assets/screenshots/emberfall-golden-hour.jpg) | ![Cinderwatch Pass: a fight round a campfire in the Bramble Ruins, enemy health bars, a damage number and the skill bar](docs/assets/screenshots/cinderwatch-ruins-fight.jpg) | ![Gildhaven: the Market Square at golden hour, the Gild Well and the stalls](docs/assets/screenshots/gildhaven-market-square.jpg) |
| ![The Ferryman's Lantern: Hollis at the Wolf Ford bridge he has just rebuilt, in a letterboxed cutscene](docs/assets/screenshots/ferrymans-lantern-bridge-built.jpg) | ![The level editor: the 3D preview and the 2D map side by side](docs/assets/screenshots/editor-split-view.jpg) | ![Starfall Vale: Lake Mirrormere at 22:00, blue lights rising off the Long Pier](docs/assets/screenshots/starfall-lake-night.jpg) |

## Quick start

You need [Node.js](https://nodejs.org/) (`^20.19` or `>= 22.12`; developed with Node 24) and a
browser with WebGL 2 (developed and verified in Chrome; Edge works the same). Then:

```bash
npm install          # once
npm run dev          # http://127.0.0.1:5173/ (launcher) · /game.html (demo) · /editor.html (editor) · /sandbox/
npm run build        # production build → dist/ (launcher, game and editor; relative URLs: works at any path)
npm run preview      # serve dist/
npm run check -- --page=game.html --query=autostart=1 --out=demo --wait=6000    # headless check
npm run typecheck    # tsc over the JavaScript and its JSDoc (no .ts files, nothing emitted)
```

The front page (`index.html`) is the **launcher**: a plain list of every campaign and level, each
with *Play* (into the game) and *Edit* (into the editor), and the editor itself. It has no script:
the Vite plugin `tools/vite-launcher.js` writes the list from `public/campaigns/` and
`public/levels/` — on the dev server on every request, so a level saved in the editor shows on the
next reload; in a build once, into `dist/index.html`. The game itself is `game.html`, and the
parameters below are its own.

`?autostart=1` skips the title screen and starts in gameplay (used by the headless harness). Audio
unlocks on the first key press or click. The game plays any level file: `?level=<name>` loads
`public/levels/<name>.json`, `?level=local:<slot>` a level kept in the browser (the editor's
play-test uses `local:__playtest__`); no query plays Emberfall (`public/levels/emberfall.json`).
`?campaign=<name>` plays a campaign from `public/campaigns/<name>/` (continuing the saved game in
this browser; `&new=1` starts over). `?lang=ja` or `?lang=zh` plays in Japanese or Chinese for that
load ([languages](#languages)); `?look=cinematic` plays it with a film look instead of the diorama
look ([the cinematic look](docs/design/CINEMATIC_LOOK.md)) — a campaign may choose it (Vanquish the
Evil Dragon and The Bells of Evermere do; `?look=diorama` turns it off). Levels are made with the [visual level editor](#level-editor).

More on installing, building and troubleshooting:
[docs/user/GETTING_STARTED.md](docs/user/GETTING_STARTED.md). To work on the code, read
[docs/development/DEVELOPMENT_WORKFLOW.md](docs/development/DEVELOPMENT_WORKFLOW.md).

## The demos

**Emberfall — Riverside Village** is the playable demo: a small, dense village at golden hour, with
a windmill on the hill, a waterfall, a river and bridge, a farm, an autumn grove with a pond and a
campfire meadow. Eight villagers have something to say.

**Starfall Vale — Where the Stars Come Home** is the flagship 128 × 128 showcase level
(`game.html?level=starfall-vale`): the night of the Starfall Festival in a whole vale — the
market town of Hearthwick on the Silverrun, Mount Lumen with its observatory and the three
waterfalls of the Three Sisters, Goldenfield Farms, Lake Mirrormere and its fishing hamlet, the
Meadowlands with a travelling troupe, the autumn Emberwood with a hidden glade, and the Old
Quarry. 29 villagers, 27 buildings, ~870 objects; every tile type, object type, NPC action and
behaviour, critter kind and particle-area preset of the level format (all but the two weather
presets, rain and snow, which follow the camera). After dusk the sleeping stars glimmer up
through the lake off the end of the Long Pier. It is generated and validated by
`tools/make-starfall-vale.mjs` (`node tools/make-starfall-vale.mjs`).

**Cinderwatch Pass — Where the Old Fires Wake** is the combat demo (`game.html?level=cinderwatch-pass`,
96 × 120): real-time action combat in the same diorama — a sword combo with hit-stop, a dodge roll,
skills, telegraphed enemy attacks drawn on the ground, loot, levels, waystones and a three-phase boss,
Cinderheart, in the caldera at the top of the pass. Three villagers join your party when you ask —
Sister Ilse, a healer, and Rook, a bowman, at the Waystone Camp; Sela, a warden of the watch, at the
Crossroads Waystone: they follow you and fight by the rule you pick in the tactics panel (G), and
the story changes it on the way up. The pass is balanced for that party of four; alone it is hard.
Combat exists only on levels with enemies; the other levels stay peaceful. It is generated and
validated by `tools/make-cinderwatch-pass.mjs`.

**Gildhaven — Market Day on the River Gild** is a bustling 128 × 128 walled town on fair day
(`game.html?level=gildhaven`): High Town and Sunspire Abbey on a terrace, the Gildfall dropping off
its edge into the river, a Market Square on the water with eight stalls round the Gild Well, quays,
three bridges and a harbour with piers, two rows of homes and shops, the town wall and the South
Gate, and outside it Fairfield with the players' stage and a windmill. 68 villagers, 53 buildings,
13 shops. It is generated and validated by `tools/make-gildhaven.mjs`.

**The Ferryman's Lantern** is a short **campaign** — a story of several levels played without a
reload (`game.html?campaign=ferrymans-lantern`): the mill village of Millbrook, the Mill Road down
to the Wolf Ford, the Old Quarry with its slimes and the cellar under the mill, joined by seams
and doors. Its story is written in Luminati's **story language** — conversations that follow the
story and branch, a quest and items in a journal, events and cutscenes (Hollis builds the ford
bridge while you watch), a second chapter in which Millbrook celebrates at dusk, an ending — with a
saved game and a world map that lays the levels side by side. It is generated by
`tools/make-ferrymans-lantern.mjs` ([campaign format](docs/specs/CAMPAIGN_FORMAT.md),
[story scripts](docs/specs/STORY_SCRIPT.md), [design page](docs/design/campaigns/ferrymans-lantern.md)).

**Emberfall — Open Doors** is the second campaign (`game.html?campaign=emberfall-interiors`):
Emberfall exactly as you know it, but every door opens — walk up to a house and press Space at
*Enter*. Behind the doors are ten furnished **rooms**: the Ember & Oak's taproom (the bar and its
keeper, the cook at the hearth, patrons at the tables) and its guest rooms upstairs, the windmill's
millstone floor and cap floor, Tobin's barn (chickens in a pen) and its hayloft, the elder's
cottage, the riverside house, the thatched cottage and the woodcutter's lodge, with new villagers
to talk to. Rooms are light to walk in and out of: the town is kept while you are inside and the
last room after you leave, so a door or a stair takes about the length of the fade. It is
generated by `tools/make-emberfall-interiors.mjs` ([design page](docs/design/campaigns/emberfall-interiors.md)).

**Vanquish the Evil Dragon** is the third campaign, a cinematic high-fantasy adventure
(`game.html?campaign=vanquish-the-evil-dragon`, played in the cinematic look) in an arid mountain
range. A party of four level-10 heroes — Aldric the swordmaster (you), Sister Seraphine the cleric,
Lyra the ice mage and Brannoc the greatshield — defends the burning village of Sunhallow at noon
from seven monster packs hacking at its houses, while villagers flee and cry for help and a
dragon's shadow sweeps over the roofs and rains fire; climbs the Wyrmspine at golden hour through
six waves of the dragon's brood; brings down **Vorthrax, the Ashen Tyrant**, on his caldera throne
in a three-phase fight on the ground and in the air; and ends the night at the village's bonfire
festival. Every cutscene is directed in the story language — shots, cranes and orbits, slow
motion, flashes, title cards, poses and effects — over six scored tracks. It is generated by
`tools/make-vanquish-the-evil-dragon.mjs` ([design page](docs/design/campaigns/vanquish-the-evil-dragon.md),
[build contract](docs/contracts/DRAGON_CAMPAIGN.md)).

**The Bells of Evermere — a tale of the year that stopped** is the fourth campaign
(`game.html?campaign=bells-of-evermere`, played in the cinematic look). Seven winters ago the bells
of the valley of Evermere fell silent and the year stopped turning: snow lies over blossoms about
to open, ships sit in sea ice, a harvest stands frozen in the fields. You are **Linnet Halloway**, a
bell-founder's apprentice of seventeen, with her grandfather's hammer. From the forge and the
frozen town of Evermere at the blue hour of that last night you set out to ring the Season Bells
again: in the Blossomwood (spring, with Corin the poacher), at Saltcombe on the iced coast (summer,
with Captain Wenna Gale and her harbour office's door for a shield) and in Amberfield's frozen
fields (autumn, with Tin, the silent knight who stood at your door for seven years). Each region
is frozen — snow on every roof and branch, ice on the water, the colour drained — until its bell
rings: then a **thaw front rolls out from the belfry across the whole level, live**, melting the
snow, breaking the ice, starting the windmills and bringing the season's colour back while you walk
down through it. Four bosses guard the bells — Rimehart the frost stag, Old Gullet under the bay
ice, the Harvest Mawkin, and in the ice citadel of Rimeholt, under the aurora, the **Hushed King**
who stopped the year — and the end is a spring morning in the town you know. It is generated by
`tools/make-bells-of-evermere.mjs`, one module per level in `tools/evermere/`
([design page](docs/design/campaigns/bells-of-evermere.md),
[build contract](docs/contracts/EVERMERE_CAMPAIGN.md)).

**Aurelis — The City Above the Clouds** is the sky city, a 128 × 128 proof of concept
(`game.html?level=aurelis`): a city of white marble and gold on eight islands floating over a sea
of clouds. The Cathedral of the Dawn Halo stands on the main island, a forest of needles over a
low body, ringed by its halo, the Lumen — a white column of light — rising from its apex; two
rills run past the Court of Radiance and fall off the island's rim into the void; the Grand
Viaduct crosses from the Arrival Terrace; the Gardens of Aster, the Athenaeum with its
observatory, two crystal islets, the Terraces of Dawn and the Lantern Quay lie round it, joined by
nine viaducts, with slender needle spires, eighteen falls, floating islets, crystals and rune
circles in the voids, and islands, cumulus and snowy peaks stacked above and below the city. The
title opens on the panorama and glides into play; where a grand view opens the camera lowers to
the islands' height (camera vistas: the Grand Viaduct, the cathedral's front, the Court, the
spans and landings, lookouts looking back at the city across the void or down at the clouds), and
everywhere else it is the HD-2D diorama. Its gold is polished amber metal and its marble polished
stone (a sheen that reflects the live sky) — since its gilding pass about twice the gold, where the
painting has it: bold gold outlines round the cathedral's windows, arches and gables, gold
handrails over white balusters, gold window and door surrounds, gold planter rims and pale gold
ribs up the needles, with a cream glow on the marble beside the gold and a crease in its carved
junctions —, its floors and pools mirror the city (screen-space reflections in the post chain),
its light is the painting's soft, bounce-lit daylight with a lavender distance, and its cypresses
and lawns are the painting's olive. 46 citizens; peaceful, in
English only, the clock standing at 10:00. It is generated and validated by `tools/make-aurelis.mjs`
([design page](docs/design/levels/aurelis.md), [build contract](docs/contracts/SKY_CITY.md)).

## Documentation

The complete documentation is in [`docs/`](docs/README.md):

- **[docs/README.md](docs/README.md)** — the index: every document with a one-line summary,
  reading paths for players, level designers, engine developers and AI agents, and which document
  is the source of truth for what.
- **[docs/INTRODUCTION.md](docs/INTRODUCTION.md)** — the illustrated tour: reading paths, how the
  parts fit together, features, every level and campaign, a gallery.
- **[docs/ai/AGENT_ONBOARDING.md](docs/ai/AGENT_ONBOARDING.md)** — start here when you work with an
  AI coding assistant (golden rules, verification loop, where to find things); the assistant's
  short guide is [`CLAUDE.md`](CLAUDE.md).

Most used: [getting started](docs/user/GETTING_STARTED.md) ·
[playing the game](docs/user/PLAYING_THE_GAME.md) ·
[level editor guide](docs/user/LEVEL_EDITOR_GUIDE.md) ·
[level format](docs/specs/LEVEL_FORMAT.md) ·
[architecture overview](docs/architecture/OVERVIEW.md) ·
[known issues](docs/ai/KNOWN_ISSUES.md). `npm run docs:check` validates every link in the docs.

---

## Features

**Rendering — the 2.5D pixel-art look**
- Pixel art everywhere at a constant 16 px per world unit, NEAREST-magnified, with normal maps so
  the pixels react to light: 46 procedural world textures, 14 character presets, 4 creatures and
  23 prop and particle sprites.
- Diorama camera: narrow FOV (28°), 32° pitch, smooth follow with look-ahead, Q/E orbit, zoom,
  focus bounds, screen shake; a level's camera vistas change the framing by place (Aurelis).
- Post-processing: tilt-shift depth of field with a half-resolution bokeh gather and highlight
  scatter (bright specks turn into bokeh discs), soft-knee bloom, ACES tone mapping (Neutral, and a
  cleaner grade, on the sky city) and a display grade (contrast, saturation, warm or cool balance,
  teal-lifted shadows, vignette, grain, chromatic aberration, sharpen). Everything is
  live-tunable. `?look=cinematic` adds a film look: anamorphic streaks, oval bokeh, an orange &
  teal grade with lifted blacks, film grain ([CINEMATIC_LOOK.md](docs/design/CINEMATIC_LOOK.md)).
- Lighting: a 24-hour keyframed palette (pink dawn → noon → golden hour → purple dusk → blue
  night) drives the sun and moon (soft, texel-snapped shadows), hemisphere fill, FogExp2, exposure
  and the sky. Lantern point lights flicker with smooth noise, windows glow at night, and god
  rays fall through the canopy. A level may have any number of lights: a `LightPool` shares the
  12 real point lights among the lanterns around the camera, crossfading as you walk.
- Sprites: lit, shadow-casting billboards with bent normals and wrap lighting, so backlit
  characters stay warm. Shadows come from sun-facing silhouette proxies, plus blob contact
  shadows. The player shows as a pale x-ray silhouette when a house or canopy hides them; it
  writes its own depth, so the depth of field keeps it sharp instead of blurring it with the roof.
  The villager you can talk to shows the same way (a keeper behind a market stall's awning).
- Instanced foliage (one draw call per field) sways with the wind. Tree canopies are
  camera-facing leaf clumps that cast dappled, swaying shadows.
- GPU particles, one draw call per emitter: dust motes, fireflies, embers, chimney and campfire
  smoke, falling leaves and petals, waterfall mist, rain, snow, splashes and sparkles.
- Water: flow-mapped pixel ripples, shore foam, depth tint, sun and moon glints, and waterfalls
  with churning pools.

**World building**
- `TileMap`: blocky multi-level terrain from an ASCII legend. It supports cliffs with hanging grass
  lips, four-step stairs, baked ambient occlusion, organic grass fringes, walk surfaces for bridges,
  and circle-vs-grid movement with sliding.
- `PropFactory`: houses (timber, plaster, brick, log, stone; one or two storeys; hanging sign,
  flower boxes, chimney), trees (oak, autumn, birch, pine), lampposts, torches, a campfire, well,
  market stall, bridge, windmill, fences, benches, barrels, crates, haystacks and rocks.
  `mergeStatic()` batches a whole village into a few dozen draw calls.
- Big levels (up to 128 × 128): batches are cut into spatially compact pieces the camera and the
  shadow pass can cull (`SpatialSplit`), shadows of opaque props and cliffs are drawn by a few
  merged shadow-only proxies (`ShadowCasters`), collision queries use a spatial grid, and the
  water's shore texture bakes in a worker while the rest of the world loads.

**Game layer**
- A procedural WebAudio `AudioSystem`: a harp, pad and flute folk loop, eight sound effects, and
  wind, birds, crickets, fire and water ambience with crossfades (combat levels add 35 combat
  sounds, a battle and a boss track and two stingers; Vanquish the Evil Dragon six scored tracks,
  31 sounds rendered offline and a crowd and a blaze ambience, in a module loaded on first use;
  The Bells of Evermere nine scored tracks with rendered bells, 36 sounds and surf, winter-wind and
  ice ambience, in a module of its own that shares Vanquish's score kit).
- A **pixel-art DOM UI** after mockup G · Gilded Today ([PIXEL_UI.md](docs/specs/PIXEL_UI.md)):
  every frame, gem stud, cartouche, bar and keycap painted on canvases at a whole number of device
  pixels per art pixel (2 up to 1919 px wide, 3 at 1920 × 1080, 4 at 2560 × 1440; small screens
  keep crisp pixels and reflow), text in pixel faces (Jersey 10 / 15, Tiny5), motion in whole art
  pixels. The title screen with a gilded logo and the language row, the dialogue window with the
  speaker's portrait and name cartouche, typewriter text and choices, area banners, the place plate
  and clock, the controls legend, toasts, the interaction prompt, fades, and a debug panel with a
  stats overlay.
- Maps: a pixel-art HUD minimap under the clock (north up; the level's tiles and buildings, the
  player arrow, the camera's view, villagers, signs, doors, wells and campfires) and a world map
  (N / Tab) in a gilded window with the level's region names and a legend, drawn from the level's
  map rendered once at load (`LevelMap`).
- **Three languages** ([I18N.md](docs/specs/I18N.md)): English, Japanese and Simplified Chinese — the
  whole UI, and every shipped level's, campaign's and story's text, translated at display from
  tables in `public/i18n/` (each text carries its key in the level file; the translations stay in
  the tables). See [Languages](#languages).

**Combat — Cinderwatch Pass** (only on levels with enemies; [COMBAT.md](docs/contracts/COMBAT.md))
- Real-time action combat in the 2.5D pixel-art look: a 3-hit sword combo with hit-stop, a dodge roll with
  invulnerability and a perfect-dodge slow motion, three skills (Whirl Slash, Ember Bolt, Radiant
  Nova), stamina, healing draughts, soft targeting and lock-on.
- Eight enemy kinds — slime, goblin, archer, shaman, bat, boar, a training dummy and the
  three-phase boss **Cinderheart** — with telegraphed attacks (a wind-up flash and red ground
  markers draped over the terrain), attack tokens, leashes and a height model for arrows and bolts
  across ledges; enemies find their way up stairs and onto ledges on a walk grid, walk home by
  path, and each pack stays in its own part of the level (its region).
- XP and levels, loot (coins, hearts, mana motes, draughts, upgrades), chests, waystones
  (checkpoint and rest), death and respawn at the last waystone, a boss arena with an ember wall,
  battle and boss music, a combat HUD (vitals, skill bar, loot feed, boss bar, damage numbers,
  enemy bars, off-screen arrows — all kept clear of the HUD panels) and a results card; two
  shopkeepers sell draughts and three one-time upgrades for the gold you collect.
- **Cinderwatch Pass** (`?level=cinderwatch-pass`, 96 × 120, generated by
  `tools/make-cinderwatch-pass.mjs`): a camp with training dummies and a drillmaster, a glade, two
  branches (the Bramble Ruins or the Hollow Mire), the Cinder Quarry and Cinderheart's caldera.
  Every other level stays peaceful and unchanged.
- **Companions** ([PARTY.md](docs/specs/PARTY.md)): three villagers of Cinderwatch Pass join the
  party from their talk scripts — at the Waystone Camp Sister Ilse, its healer (`party join ilse as
  mystic support`), and Rook, its bowman (`party join rook as ranger balanced`); at the Crossroads
  Waystone Sela, a spear-carrying warden (`party join sela as warden balanced`). They walk in your
  footsteps and fight beside you by their rule — six presets (Balanced, All-Out, Guard Me, Support,
  Hunt Casters, Hold Back) or a custom mix of seven fields, set in the tactics panel (G, or
  *Tactics…* when you talk to one) — and the story sets it too: Rook turns to *Hunt Casters* in the
  Bramble Ruins (the archers on the walls), Sela to *Guard Me* on the quarry lip and to *Support*
  before Cinderheart when Ilse is not there to heal. *Part ways* leaves a companion where you stand.
- **Balanced for a party of four**:
  the pass's own data is tuned for the player and the three companions — 55 foes, the glade Lv 2,
  the Bramble Ruins Lv 7–8, the Hollow Mire Lv 6–7, the quarry Lv 8, Cinderheart 5200 HP. No enemy
  number changes with the party's size, so alone the pass is hard.

**Campaigns — stories of several levels** ([CAMPAIGN_FORMAT.md](docs/specs/CAMPAIGN_FORMAT.md))
- A campaign folder (`public/campaigns/<name>/`) lists its levels and where they sit; `exit`
  objects lead from level to level — walking off the map at a road (levels placed side by side
  join at a seam) or through a door with Space — and `entrance` objects mark where the player
  arrives.
- Levels switch without a reload, behind a short fade: the engine, the UI, the music and the
  weather stay, the next level is built and warmed up so nothing compiles during play.
- Story flags open exits, make objects appear or vanish (`when` / `unless`, live for villagers,
  critters and every prop — houses, windmills, wells and waterfalls too) and begin chapters that swap a level for a variant; the game saves the
  story, place, time, weather, combat progress and opened chests in the browser, and the title
  offers Continue / New journey.
- The world map lays every placed level of the campaign side by side; the editor opens, saves and
  play-tests a campaign's levels; `npm run level:check -- --campaign=<name>` checks the links.
- **The Ferryman's Lantern** (`?campaign=ferrymans-lantern`): Millbrook, the Mill Road and the Wolf
  Ford, the Old Quarry (combat) and the mill cellar, in two chapters.
- **Emberfall — Open Doors** (`?campaign=emberfall-interiors`): Emberfall with a furnished room
  behind every door (Space at *Enter*; *Go out* inside the door, *Go upstairs* / *Go downstairs*
  at the stairs) — seven buildings, ten rooms, the inn, the windmill and the barn on two floors.
- **Vanquish the Evil Dragon** (`?campaign=vanquish-the-evil-dragon`): Sunhallow burning at noon,
  the Wyrmspine at golden hour and the dragon's lair, the bonfire festival at night, in three
  chapters (start presets for testing: `&new=1&story=wyrmspine`, `&story=lair`, `&story=festival`).
- **The Bells of Evermere** (`?campaign=bells-of-evermere`): the Halloway Forge and the frozen hub
  Evermere, the Blossomwood, Saltcombe and Amberfield (each frozen until its bell), the ice citadel
  Rimeholt and the Bell Court, then Evermere in spring — a prologue, four chapters and an epilogue
  (start presets for testing: `&new=1&story=waking`, `&story=tides`, `&story=harvest`,
  `&story=rest`, `&story=court`, `&story=spring`, and the hub between the chapters `&story=hub-tides`,
  `hub-harvest`, `hub-rest`).
  A `campaign.json` may choose the page's look, the player's name, look and combat kit, a new
  journey's level and draughts, and turn T / R off.

**Vanquish the Evil Dragon — set pieces** ([DRAGON_CAMPAIGN.md](docs/contracts/DRAGON_CAMPAIGN.md); any level may use them)
- **An arid world** (`environment.climate: "arid"`, [ARID_LOOK.md](docs/design/ARID_LOOK.md)): a
  hazy noon, a molten golden hour with violet shade, a deep blue night; dust in the air; arid ground
  textures (dirt, cracked earth, dry grass, red sand, sandstone, scree, flagstones, scorched earth,
  basalt, ash) and cliffs; junipers, dead trees, date palms and cypresses; dry grass, agave and
  prickly pear; sandstone, red-rock and basalt **crags** (spires, mesas, arches, pillars, hoodoos).
- **A burning village and a festival** ([SIEGE_AND_FESTIVAL.md](docs/design/SIEGE_AND_FESTIVAL.md)):
  adobe, sandstone and whitewashed houses with flat roofs, damaged or gutted (`ruin`) and burning
  (flames, smoke columns, a fire light); blazes, a bonfire, braziers and embers drawn in one
  instanced flame batch (3 draw calls for every fire of a level); rubble, carts, timbers, a dragon's
  bones; bunting and lantern garlands. Villagers panic, cower and cry for help while foes are near,
  calm down and cheer when they are gone, dance and cheer at the festival.
- **Monsters** ([COMBAT.md §29](docs/contracts/COMBAT.md#29-vanquish-the-evil-dragon)): Drakeborn
  Ravagers, Ashen Hellhounds and Wyrmcult Pyromancers besiege houses in packs; Scalekin
  Skirmishers, Ashwing Whelps and Ember Imps rush the party in swarms; nothing respawns, not even
  across a reload (`environment.respawn: false`).
- **The dragon**: a shadow in the sky that cannot be attacked, hurling telegraphed fireballs in a
  fight and setting the village ablaze between fights; then **Vorthrax** on the ground — claws,
  bite, tail sweep, a sweeping fire breath, wing gusts, stomps with shockwave rings, flights with a
  fireball barrage and a diving strike that leaves him stunned, lava cracking the arena when
  enraged.
- **Heroes**: the player's **swordmaster** kit (Tempest Edge, Dragonfang Wave, Skyfall Judgement)
  and three companion classes ([PARTY.md §12](docs/specs/PARTY.md#12-the-heroes-of-vanquish-the-evil-dragon-party-package)):
  the **cleric** (holy bolts, Judgement, Sanctuary, Mend, a raise of the fallen), the **ice mage**
  (frost lances, Blizzard, Glacial Tomb) and the **greatshield** (shield bash, Bulwark's taunt and
  ward, Earthshatter). Each of the four has its own combat look, lit by the combat VFX lights and loaded only
  where that hero can fight — steel and gold 3D swords, pillars of light and a green sanctuary ring,
  3D ice crystals and ground frost, stone spikes and a lattice ward dome
  ([COMBAT_VFX.md](docs/design/COMBAT_VFX.md)).
- **Directed cutscenes**: the story commands `shot` (camera framing, cranes, orbits),
  `slowmo`, `flash`, `fade out … white`, `title` (cinematic title cards), `pose` and `effect`
  (explosions, falling fireballs, holy light, frost, fireworks …); while a scene plays, the village
  goes on — foes besieging, villagers fleeing, the dragon's shadow passing (combat's ambient step).

**The Bells of Evermere — the frozen year** ([EVERMERE_CAMPAIGN.md](docs/contracts/EVERMERE_CAMPAIGN.md); any level may use it)
- **The frozen year** (`environment.frost`): until a story condition holds, snow lies on everything
  that faces up, every colour is drained toward a cool grey, the water is ice (walkable, if the level
  says so), waterfalls hang frozen and windmills, ships and icicles stand still; small thaw patches
  open locally (a wayside chime struck, a mill's hub hit). `environment.states` change the hour,
  weather, music, aurora and the snow kept while a condition holds; the `frost` weather is a clear,
  cold sky over settled snow.
- **The Thaw**: the story's `toll` rings a belfry's bell and `thaw` sends a melt front from it across
  the whole level, live — a dithered white edge, a wet dark band, then the season's colour flooding
  back, the water breaking free, falls bursting, snow sliding off roofs and branches with petals or
  leaves, mills starting, frozen foes shattering, objects of the story appearing as the front
  reaches them; it takes about 13 s across a 120-tile level and compiles nothing.
- **Seasons** ([SEASONS_LOOK.md](docs/design/SEASONS_LOOK.md), `environment.season`): spring grass
  and blossom, a summer coast of limestone cliffs and turquoise water, autumn wheat, stubble and
  fallen leaves, winter snow and ice; blossom, maple, gold birch, snowy pine and bare trees; flowers,
  dune grass and shells, crops of wheat; and an **aurora** that tints the snow and the ice at night.
- **Belfries, ships and monuments**: six belfries whose bells swing when rung (a town tower with its
  progress lanterns, a shrine, a lighthouse, an abbey, the ice citadel, the black Hush Bell), cogs,
  sloops and rowboats locked in the sea ice, graves, statues, cairns, wayside chimes, braziers (warm,
  cold or out), bell-lanterns, a bell-founder's forge, icicles on the eaves and painted ice crags.
- **Monsters** ([COMBAT.md §30](docs/contracts/COMBAT.md#30-the-bells-of-evermere); a lazy pack no
  other level downloads): the Hushguard (empty armour full of frost — break its poise to bare its
  core), frost wolves, rime crows and Hush Cantors who re-seal the knights; four bosses that are
  released, not killed — Rimehart, Old Gullet under the ice, the Harvest Mawkin, and the Hushed King,
  whose Hush Bell tolls a dark ring that knocks down everyone outside a brazier's warmth.
- **The bellwarden**: the player's hammer kit — a heavy three-blow combo that leaves resonance
  marks, **Peal** (a cone of sound that cashes the marks in), **Toll** (a spectral bell planted on the
  ground that tolls, pulls foes in and counts as warmth) and **Carillon** (four bells and a chord that
  detonates every mark) — with gold cut-out rings and 3D spectral bells.
- **Its own music**: nine scored tracks with rendered bells, each region's playing frozen until its
  thaw and then in its season, the four-note bell motif made whole only in the epilogue.

**The sky city — Aurelis** ([SKY_CITY.md](docs/contracts/SKY_CITY.md); any level may use it)
- **Floating islands** (`environment.sky`): every island of the map hangs over the void on a
  faceted inverted cone of rock — big shard planes of rose-beige stone continuing the rims' cliffs,
  lit warm with a lavender shade, buttresses, long downward spikes and stalactites, moss and roots
  under the lawns, crystals glowing in the rock; no forest border and no outer ground.
- **A sea of clouds and a distant world**: a high-key white sea far below, lit by the sun and
  shadowed softly by the islands, with collars of cloud round the island tips and the feet of the
  falls, cumulus towering beyond the map into the top of the opened views and wisps drifting
  through the voids; distant islands with white terraces, gold-tipped spires and falls, and snowy
  peaks rising out of it.
- **The painting's light**: a high-altitude palette (a deep azure zenith over a pale horizon, a
  white-gold sun, gold motes) under its own post look — the Neutral tone curve, a faint vignette,
  no grain, near-neutral shadows, a cool highlight lift that spares the gold, an exposure and a sky
  fill that open with the view, rain with its own veil; every other level keeps the diorama's.
- **White-and-gold architecture**: a cathedral (portal, stained-glass lancets, a rose window, twin
  towers, a crossing lantern, a central needle spire and up to 32 secondary spires — a forest of
  needles over a low body, each needle gold-banded and gilded at its tip; slate, marble or gold
  roofs), slender needle spires, bell towers, an observatory and obelisks, rotundas, gazebos and
  shrines, colonnades, arcades and gates, tower, hall and domed villas, robed statues, banners with
  a gold compass star, planters and fountains; glass glows in pale backlit panes, windows at night.
  Its gold is bold where the painting has it — outlines round the lancets, arches and gables, rail
  tops, window and door surrounds, rims, the needles' ribs — every trim a rounded moulding
  (`GoldTrim.js`) that the sheen polishes: two highlight lobes, a crown and a lip, rims whose
  hottest pixels may bloom.
- **The marble beside the gold**: a crease that darkens its carved junctions and a warm glow beside
  every sunlit gold line, both in the floor reflections' post stage — the glow found by a mark the
  gold writes into the scene's alpha, so the gold keeps its own colour.
- **Magic**: halos of white-gold light turning round the spires (rings, armillary gyres, crowns),
  floating crystal obelisks, pendants and clusters, rune circles whose rings counter-rotate on a
  floor or under an island, beams of light (the white one a column of light), floating islets that
  bob (some with a fall of their own); light rather than paint — white-hot by day, warm at night;
  with `spin` 0 a prop stands still and costs no draw call of its own.
- **Viaducts and falls into the void**: `bridge` with `opts.style: 'viaduct'` (a white-and-gold
  multi-arch viaduct whose piers end in pendants over the void; it walks exactly like the wooden
  bridge), `fence` with `'balustrade'` (a gold handrail over marble balusters on a white base),
  `waterfall` with a `drop` (a white curtain that pours whole for most of its way down to the
  clouds, then dissolves into mist).
- **Camera vistas** (`vista`, any level): rectangles where the play camera takes another pitch,
  distance, look-at height, field of view, yaw and depth of field, eased in and out as the player
  walks.
- **A title panorama** (`environment.titleCamera`'s `pitch`, `fov`, `lift`, `yaw` and `dof`, any
  level): the title frames its own view, at any distance, and play glides out of it into the
  camera at the spawn.
- The builders, the textures, the undersides and the cloud sea are one lazily loaded kit: a level
  that uses none of them downloads none of it.

**The story — events and behaviours as data** ([STORY_SCRIPT.md](docs/specs/STORY_SCRIPT.md))
- A small line-based story language: dialogue with speakers, choices that branch, conditions
  (`not refused and item:plank >= 3`), variables, items, gold, quests with stages and goals, lines
  that vary from visit to visit, one-time lines, an ending.
- Villagers' talk scripts and actors (one character across levels); `event` objects that run on
  Space, walking in or out, arriving, a condition, the clock or a defeated enemy group; a campaign's
  story files (`story/*.json`, `*.story`).
- Cutscenes: the camera directed, villagers and the player walking on the walk grid, emotes,
  fades, a letterbox, hold Esc to skip; objects that come and go while the player watches; the
  journal (B). Set-piece direction: camera shots and orbits, slow motion, flashes, title cards,
  poses and effects; a story that opens on black.
- The editor writes and checks it (a script editor with line numbers and the command reference,
  condition fields that say what *Check for problems* says about them, a story preview);
  `level:check` and `npm run story:test` check it; only levels with a story load it.

**The Emberfall demo**
- A 48 × 40 tile level plus a fogged outer world, so no view looks like a floating island. The
  map is ringed by a non-walkable forest border and continues into a heightfield. Tree clusters,
  northern hills and mountain ridges fade into atmospheric fog, which starts a few units in front
  of the player so the diorama itself stays crisp.
- A diorama camera pulled back to 30 units (fov 28°, pitch 32°) so the player stands inside a
  readable slice of the village. Its focus bounds widen as you zoom in, so the player stays in
  frame (and in the depth-of-field band, which follows the player) right up to the map edges; on
  Windmill Hill it tilts down a little, and near the east / west edges it won't swing out over
  the border forest. At golden hour the sun sits about 25° up, behind and to the left, so shadows
  rake long toward the lower right without swallowing the plaza; the moon keys the night from the
  front-right. Characters share a sprite look (an upward-leaning shading normal, wrap lighting and
  a small warm fill that fades at night), so they read clearly against the light.
- The clock runs (one game hour ≈ 90 s): the day drifts from golden hour into dusk and night on
  its own; T jumps to the next preset.
- The traveler walks and runs with camera-relative movement. Facing uses 4 directions. Height
  follows stairs and bridges smoothly. Footsteps play on the contact frames, and running kicks up
  dust.
- Eight villagers, each with their own dialogue:
  - The elder shares the village's lore.
  - The innkeeper lets you rest until morning, with a fade-out and the time set to 8:00.
  - The merchant hands out apples.
  - The guard watches the bridge.
  - The farmer tends his fields.
  - A child chases the chickens.
  - The bard tells you about his song, and plays on or rests at your request.
  - A scholar on Windmill Hill explains the controls in character.

  Villagers wander, turn to face you and then carry on. A cat, chickens that scatter and plaza
  birds that take flight bring the place to life. Signposts, the well and house doors can be read.
- T cycles the time of day through dawn, midday, golden hour, dusk and night, with a 2-second
  glide. R cycles the weather clear → rain → snow. Weather changes blend the sun, fog, wind,
  grade and particles. Rain and snow also grey the light, fog and sky tint toward overcast; on
  grey days the lanterns and windows glow, and snow settles on the ground, grass and roofs.
- Ambience follows the world: birds by day, crickets at night, a fire that crackles louder near
  the campfire, and water that grows louder near the river and the falls.

## Controls

The game is played with the keyboard and the mouse (gamepad support was removed on 2026-10-14).

| Key | Action |
| --- | --- |
| WASD / arrows | Move (camera-relative) |
| Shift | Run |
| Space / Enter / F | Talk / examine / advance dialog (Space never answers a question) |
| ↑ ↓ | Move between a dialog's answers |
| F / Enter | Answer: pick the dialog answer under the gem — once the answers have shown their gold band and F key for a moment (after a short pause), or right after ↑ ↓; or click an answer |
| Q / E | Rotate the camera |
| Z / X or = / − · mouse wheel | Zoom in / out |
| N / Tab | World map (N, Tab, Esc or Backspace closes it; you stand still while it is open — the clock and the villagers carry on) |
| T | Next time of day (dawn → midday → golden hour → dusk → night); off in a campaign that fixes its hours (Vanquish the Evil Dragon, The Bells of Evermere) |
| R | Weather (clear → rain → snow); off where a campaign says so |
| P (Esc / Backspace to leave) | Photo mode (hides the UI) |
| M | Music on / off |
| H | Controls legend |
| L (title screen) | The language row: ← / → choose EN · 日本語 · 中文, Enter switches (the page reloads in that language), Esc goes back; or click a language |
| B | Journal (levels and campaigns with a story) |
| G | Party: the tactics panel (once someone joined you; G or Esc closes it) |
| Esc / Backspace | Cancel: finish the typing line, close the world map, leave photo mode |
| ` (backquote) / F1 | Debug panel (Time & Weather, Post FX, Lighting, Camera, Atmosphere, Render) |

**Combat controls** (Cinderwatch Pass and other levels with enemies only — on every other level
these keys do nothing):

| Key · mouse | Action |
| --- | --- |
| J · left button | Attack (press again as the blade returns: a 3-hit combo) |
| K · right button | Dodge roll (with a direction; a backstep without one) |
| U / I / O or 1 / 2 / 3 | Skills: Whirl Slash (Lv 1), Ember Bolt (Lv 2), Radiant Nova (Lv 4); the swordmaster of Vanquish the Evil Dragon: Tempest Edge, Dragonfang Wave, Skyfall Judgement (from Lv 10); the bellwarden of The Bells of Evermere: Peal (Lv 3), Toll (Lv 5), Carillon (Lv 8) |
| C or 4 | Healing Draught |
| L · middle button | Lock on / next target (hold to release) |
| Space / Enter / F | Talk, open a chest, rest at a waystone |
| F / Enter · click | Buy from a shop's list, answer a companion's offer |
| Z / X, wheel | Zoom |
| P | Photo mode (refused while foes are near) |

**The bellwarden's kit** (Linnet in The Bells of Evermere; the other keys as above):

| Key · mouse | Skill | What it does |
| --- | --- | --- |
| J · left button | Hammer combo | Three heavy blows (the third an overhead slam that rings round where it lands); each blow leaves a resonance mark on the foe (up to 3) and breaks armour twice as fast as a sword |
| U or 1 | Peal (Lv 3; 8 MP, 3 s) | A cone of sound ahead (5 units): every foe in it struck and pushed away, each of its marks consumed for +50 %; the way to crack a Hushguard's armour |
| I or 2 | Toll (Lv 5; 16 MP, 9 s) | A spectral bell planted up to 6 units away for 6 s: it tolls every 1.5 s (a ring that pulls foes in and marks them), tolls at once when your hammer strikes it, and its ring is warmth against the Hush Bell |
| O or 3 | Carillon (Lv 8; 30 MP, 18 s) | Unshakeable for the cast: four bells drop round you on the four notes of the bell song, and the chord detonates every mark within 8 units and stuns every foe that is not a boss; a boss carrying 3 marks takes a crushing blow to its poise |

MP comes back by itself (1 a second) besides what your blows give.

The full reference is [INPUT_AND_CONTROLS.md](docs/specs/INPUT_AND_CONTROLS.md).

## Languages

The game runs in **English**, **Japanese** and **Simplified Chinese**
([I18N.md](docs/specs/I18N.md); the names and terms: [I18N_GLOSSARY.md](docs/specs/I18N_GLOSSARY.md)).

- **Switch on the title screen:** press **L** to reach the language row in the bottom-right
  corner, **← / →** to choose, **Enter** to switch — the
  page reloads in that language and remembers it in this browser. A click on a language switches
  at once.
- **Or in the address:** `?lang=ja` / `?lang=zh` / `?lang=en` for one load (not saved). Without
  either the game is English; it never follows the browser's locale.
- **Fonts:** the UI's pixel faces — Jersey 10, Jersey 15 and Tiny5, plus DotGothic16 and Noto Sans
  JP in Japanese or Noto Sans SC in Chinese — load **from Google Fonts first; if that fails, from
  the copies built into `dist/`** (the `@fontsource` packages), so the game also plays offline. A
  failed Google is remembered for a day. `?fonts=local` / `?fonts=google` force one source.
- **What is translated:** the UI's own words (string tables per component), and everything the
  levels, campaigns and stories show — names, signs, dialogue, quests, banners, title screens —
  from the tables in `public/i18n/<lang>/`, looked up at display by the **text key** each text
  carries in the data: a GUID made when the text is made and kept through every edit, so inserting
  a page, reordering lines or renaming an object never moves a translation (names are looked up by
  the name itself). The level files hold keys, never translations; saves and the editor stay
  English. A line edited since it was translated shows English until it is reviewed; a level of
  your own has no table and stays English (the editor's play-test of a copy saved under another
  name uses the table of the file it came from). `npm run i18n:keys` checks the keys,
  `npm run i18n:check` lists what is untranslated, changed or broken; translators work with
  `node tools/i18n-worklist.mjs` (JSON or gettext PO, [I18N.md §4](docs/specs/I18N.md)).

| 日本語 | 中文 |
| --- | --- |
| ![Emberfall's title screen in Japanese: エンバーフォール in gilded pixel type over the English wordmark, the language row with 日本語 lit](docs/assets/screenshots/emberfall-title-ja.jpg) | ![Elder Maren in Chinese: the dialogue window with 玛伦长老's portrait and name cartouche](docs/assets/screenshots/emberfall-dialogue-zh.jpg) |
| ![Elder Maren in Japanese: マレン長老 in the dialogue window over the village square](docs/assets/screenshots/emberfall-dialogue-ja.jpg) | ![Cinderheart in Chinese: the boss bar 烬心, the combat HUD and the skill bar in the caldera](docs/assets/screenshots/cinderwatch-boss-zh.jpg) |
| ![Sela's tactics panel in Japanese: 作戦, the presets and the rules](docs/assets/screenshots/cinderwatch-party-tactics-ja.jpg) | ![The Ferryman's Lantern's journal in Chinese: 日志, the quest 失踪的摆渡人](docs/assets/screenshots/ferrymans-lantern-journal-zh.jpg) |

## Level editor

`npm run dev`, then open **http://127.0.0.1:5173/editor.html** — a visual editor for Luminati level
files with a live 3D diorama preview (the real engine: terrain, water, props, lights, sprites, sky)
next to a textured top-down 2D map. `editor.html?open=<name>` opens `public/levels/<name>.json`
(e.g. `?open=emberfall`), `?local=<slot>` opens a level kept in the browser, `?new` starts an
empty level (`?new=room` a room); otherwise the last layout is restored and an autosaved working copy is offered.

**Workflow**
1. **Terrain** — pick a tile in the palette and **paint** (B) with a square or round brush
   (`[` / `]` sizes it), **fill** (G) or drag a **rectangle** (U). Sculpt with **Height** (H: raise,
   lower, set, flatten, smooth; Shift inverts raise / lower) and add **stairs** (T; they face the
   higher neighbour). Water tiles (river, pond, fast stream, plunge pool) fill to the level's
   water level.
2. **Objects** — **Place** (O) buildings, trees, lights, props, fences and bridges (click the two
   ends or drag), waterfalls, villagers, critter groups, particle areas (a click places a default
   8 × 2.4 × 8 box; resize it with its handles) and regions (drag a rectangle). The ghost shows
   exactly what a click places (R / Shift+R rotate it). Set the **player start** with P.
   The **Combat** section places enemy groups (a kind, a count, a home radius, a level, elite),
   treasure chests and waystones; one enemy group turns the level into a combat level (*Level
   settings › Environment › Combat*: Auto / On / Off). A boss group gets its arena and gate from
   the inspector's *Boss arena* section, with handles to drag.
   The **Sky** section places the sky city's buildings, magic and floating islets (the islands'
   undersides and the cloud sea come with the file's `environment.sky`, which *Level settings*
   does not offer); a *Camera vista* (Markers, dragged as a rectangle) is where the play camera
   takes another framing — in the game and the play-test, not in the editor's views.
3. **Select & inspect** — **Select / Move** (V): click, Shift+click, Ctrl+click, drag a box over
   empty ground; drag to move (snaps to 0.5; Alt = free); drag the handles of fences, bridges,
   regions and particle areas. The **inspector** edits every field of the selection (dialogue,
   shop items, behaviours, texts, lights…), the whole level when nothing is selected; the
   **outliner** lists, filters and hides object types, and works from the keyboard too (Tab to it;
   ↑ / ↓, ← / →, Enter selects, F focuses). What the views hide (a hidden type, *Show objects* /
   *Show markers* off, the story preview) is never selected — Ctrl+A takes only what the 2D map
   shows: its outliner row is dimmed, a click on it says why in the status bar, a double-click
   (or F) shows it again and selects it. **Eyedropper** (I) picks tiles, **Erase** (X) removes
   objects. Under each translatable field the inspector shows the texts' **text keys** read-only,
   with a Copy button (a field of several texts behind a *Text keys (n)* toggle): the editor gives
   every new text a key and keeps it through every edit, so nobody types one. **Edit › Find by text
   key…** finds the text that holds a key; **Level › Assign text keys** keys the texts of an older
   level that have none.
4. **Save** — Ctrl+S saves where the level came from; **Save as** (Ctrl+Shift+S) chooses the
   **project folder** (`public/levels/<name>.json`, only under `npm run dev` — the game then loads
   it with `?level=<name>`, also in production builds), the **browser** (localStorage) or a
   **download**. Ctrl+O opens from any of them or from a file (drag a `.json` onto the window). The
   working copy is autosaved every ~20 s; an autosave the editor could not offer (another tab, a
   dismissed restore prompt, a start through `?open=` / `?new`) is kept under File › Open › This
   browser › Recovered unsaved work. Save as asks for the level's display name while it is still
   "Untitled". A Save As copy keeps the keys, so it shares the original's translations; a text
   edited in the copy afterwards gets a new key (copy-on-write), and the original keeps its
   translation. Opening and saving never change a key.
5. **Play-test** — **Play ▶** / F5 validates the level, stores it in the browser slot
   `__playtest__` and opens `game.html?level=local:__playtest__&autostart=1` in a new tab (with
   `&i18n=<table>`, the table of the file the level was opened from, so it plays translated).

**Rooms** — a house's floor or a cellar is its own small level flagged *Interior (room)* (*Level
settings › Environment*): the game shows no forest border, outer scenery, god rays or weather
inside, and neither does the 3D preview. Switching it on offers the room look in one step (no
border, outer scenery or god rays, a dark *Backdrop* instead of the sky, no minimap, the clock
stopped, a closer camera); the fields a room ignores are dimmed. **File › New › Room (interior)**
(or `editor.html?new=room`) starts one: a stone floor inside rock walls with a low south wall and a
door, the flag and the look set — place an exit over the door to lead out.

**Views** — layouts 3D + 2D (1), 3D only (2), 2D only (3). 3D: right-drag orbits, middle-drag or
Shift+right-drag pans, the wheel zooms toward the cursor, F / double-click focuses, WASD / QE fly
while the right button is held; the View menu switches the gameplay camera (Q / E rotate it), the
diorama post effects and the atmosphere (particles, god rays, ground foliage, rain / snow and snow
cover) on; the level's weather always shows its grey light, wind and glowing lanterns. 2D:
the wheel zooms, right-drag or Space+drag pans, double-click focuses. Space+drag pans in the 3D
view too, and the 3D bar's sun slider previews the time of day (linked to the level's start time
until you drag it; the ? button lists the camera controls). Right-click opens a context menu in
both.

**Shortcuts**

| Keys | Action |
| --- | --- |
| V · B · G · U · H · T · O · P · I · X | Tools: select / move, paint, fill, rectangle, height, stairs, place object, player start, eyedropper, erase |
| Ctrl+N (Alt+N) · Ctrl+O · Ctrl+S · Ctrl+Shift+S · Ctrl+E | New · open · save · save as · download .json |
| F5 | Play-test |
| Ctrl+Z · Ctrl+Y / Ctrl+Shift+Z | Undo · redo (one stroke or drag = one step) |
| Ctrl+C · Ctrl+X · Ctrl+V · Ctrl+D | Copy · cut · paste at the pointer · duplicate |
| Delete / Backspace · Ctrl+A · Esc | Delete selection · select all objects the 2D map shows · deselect / cancel the current gesture |
| R / Shift+R · Ctrl+R / Ctrl+Shift+R | Rotate the selection (or the Place ghost) ±15° · ±90° |
| Arrows (Shift ×4; Alt ×0.2) | Nudge the selection 0.5 |
| Alt (while placing / moving) · Alt+click (terrain tools) | No snapping · pick the tile / height under the pointer |
| Shift+click (paint) · Shift (height) | Straight line from the last stroke · invert raise / lower |
| [ / ] | Brush size |
| 1 / 2 / 3 · F · Home · Ctrl+G | Layout split / 3D / 2D · frame selection · frame level · grid |
| ? | Keyboard shortcut list |
| Tab / Shift+Tab · Ctrl+Enter (in a script field) | Indent / outdent at a line's start or on selected lines (elsewhere: next / previous field) · done |
| ↑ / ↓ · ← / → · Enter (Shift / Ctrl) · F (in the outliner) | Move through the list · collapse / expand a group · select (add / toggle) · focus — on a dimmed row: show it again and select it |

Keys are never taken while a text field has focus. Chrome reserves Ctrl+N in normal tabs — use
Alt+N or File ▸ New.

**Where levels live** — `public/levels/*.json` (the project: `emberfall.json` is the demo,
`sample-hamlet.json` a small example, `brightwater-crossing.json` a 36 × 28 hamlet built entirely
in the editor — play it with `game.html?level=brightwater-crossing`; `starfall-vale.json` the
128 × 128 showcase, generated by `tools/make-starfall-vale.mjs`; `cinderwatch-pass.json` the
96 × 120 combat level, generated by `tools/make-cinderwatch-pass.mjs`; `gildhaven.json` the 128 × 128
town, generated by `tools/make-gildhaven.mjs`; `aurelis.json` the 128 × 128 sky city, generated by
`tools/make-aurelis.mjs`; all editable), a campaign's folder
(`public/campaigns/<c>/levels/*.json`: listed in File › Open under the campaign, saved back there,
play-tested inside the campaign), browser storage (`luminati.level.<slot>`), or any file. To check a level made in the editor with the generators' rules (reachability, stairs,
bridges, overlaps, what the camera cannot see past roofs and trees), run
`npm run level:check -- <name>` after saving it (`--campaign=<c>` checks a whole campaign and
the links between its levels). The format is plain JSON (`"format": "luminati-level"`) described in
[`docs/contracts/LEVEL_EDITOR.md`](docs/contracts/LEVEL_EDITOR.md) with the object catalog, the editor's architecture
and its contracts.

## Architecture

```
index.html   the launcher: every campaign and level, listed by tools/vite-launcher.js (no script)

game.html ─ src/main.js ─ src/game/Game.js ───────────────────────────────────────────────────────
                               │  frame: Input → LightingSystem.update → Game.update (player, NPCs,
                               │  critters, CameraRig, SpriteManager, weather, world, particles, HUD,
                               │  audio director) → AudioSystem.update → LightingSystem.lateUpdate
                               │  (shadow frustum) → UI.update → PostFX.render → DebugStats
                               ▼
src/engine/index.js  (public API barrel)
├─ core/       Engine (loop, systems, resize) · Input (keys, mouse, pointer, actions)
│              CameraRig (diorama follow camera) · EventEmitter
├─ audio/      AudioSystem (procedural sfx, ambience layers, music) · VanquishAudio + vanquish/ (the
│              campaign's sounds, crowd / blaze layers and scores; one chunk imported on first use)
├─ render/     PostFX (MSAA HDR → DOF → bloom → output → grade; opt-in cinematic stage) · GlobalUniforms · shaders/
├─ pixel/      PixelCanvas · Palette · TextureLibrary · CharacterSprites · PropSprites
│              · MonsterSprites (enemy sheets) + monsters/<kind> · FxSprites (the combat FX atlas) + fx/*Fx
│              · textures/ (the arid and building sets, on demand) · FestivalPoses (the festival sheet)
├─ sprite/     Sprite3D (lit billboard) · SpriteManager · BlobBatch (instanced contact shadows) · Foliage (instanced)
├─ fx/         Particles (GPU emitters + bursts; presets/* per package) · GodRays · FxQuads (instanced atlas quads)
│              · GroundMarkers (terrain-draped telegraphs) — the last two on combat levels only
├─ lighting/   LightingSystem (24 h palette, sun/moon, fog, point lights) · LightPool · Sky
├─ world/      TileMap · Water + createWaterfall · WaterShore (shore bake) + shoreWorker · Props
│              (PropFactory) + props/* (Crags, SetPieces, FlameBatch: one instanced batch for a level's fire)
│              · SpatialSplit (k-d batching, box culling) · ShadowCasters
│              · SkyKit (the sky city's door) + SkyKitParts and sky/* (its kit: lazy chunks, loaded on demand)
├─ level/      LevelFormat (luminati-level JSON) · ObjectCatalog · ObjectBuilder · LevelStorage · LevelMap
├─ i18n/       I18n (language, t(), string tables) · ContentText (loc() by text key, term() for names:
│              level / story text at display) · ContentKeys (text keys: readers, #line: tags, minting)
│              · TextKeys (keys carried through edits: editor, generators, tools) · ContentStrings (the extractor, tools)
└─ ui/         UI · DialogBox · Banner · TitleScreen · HUD · Minimap + WorldMap · InteractPrompt · Fader
               · DebugPanel · combat: CombatHUD · BossBar · WorldLabels · Announcer · DeathScreen
               · story: TitleCard · ScreenFlash · EndCard (with the story UI)
               · the pixel UI kit: UiScale · FontLoader · GlyphFont · art/ · layout/

src/game/combat/  (combat levels only; CombatSystem is loaded on demand)
               CombatSystem (sub-stepped combat clock, hits, loot, boss arena, shop, hooks; the ambient
               step on set-piece levels) · PlayerCombat (the traveller and swordmaster kits) · SkyDragon
               · Enemy + ai/* (fifteen brains) · Nav (the enemies' walk grid) · defs + defs/* (enemy stats)
               · rules (player numbers, shop wares) · Feel

editor.html ─ src/editor/main.js ─ EditorApp (menus, dialogs, shortcuts, save / play-test)
               ├─ EditorState (level document, selection, tools, undo / redo) · tools/*
               │  · textKeys (text keys kept through edits, copy-on-write, Check for problems lines)
               ├─ map2d/Map2DView (textured top-down map) · viewport3d/Viewport3D (live diorama preview)
               └─ ui/* (toolbar, tool options, inspector, outliner, status bar)
```

The barrel also re-exports the lower-level building blocks for games that extend the engine:
`MeshBuilder`, the wind and flame shaders and `PropTextureSet` for custom props, and the
full-screen shaders PostFX is assembled from.

Modules share a small set of global uniforms: time, night factor, wind, camera yaw and position,
and sun direction and colour. That is how billboards, foliage, water, particles and flames stay in
sync without talking to each other. [`ARCHITECTURE.md`](ARCHITECTURE.md) is the contract for every
module. [`docs/architecture/modules/`](docs/architecture/modules/README.md) records what each module actually implements.

The code is plain JavaScript with JSDoc, checked by the TypeScript compiler without a build step:
`npm run typecheck` runs `tsc` (`checkJs`, `noEmit`) over `src/` and `sandbox/` and, under Node
types, over `tools/`, and fails on any error. The contracts have typed copies — the level document
([`src/engine/level/types.d.ts`](src/engine/level/types.d.ts)), the combat interfaces
([`src/game/combat/types.d.ts`](src/game/combat/types.d.ts)), the editor's tool interface and
the automation hooks ([`src/globals.d.ts`](src/globals.d.ts)) — so renaming a member fails
everywhere it is used. Conventions: [docs/development/CONVENTIONS.md §3.1](docs/development/CONVENTIONS.md#31-the-type-check);
JSDoc instead of TypeScript files because a conversion would touch nearly every file and the docs'
path mentions and break the Node generators, which import `src/` modules directly, while `tsc` over
the JSDoc catches the same renamed members and wrong shapes.

### Game code (`src/game/`)

| File | Role |
| --- | --- |
| `Game.js` | Boots the engine and wires every module. It runs the title → gameplay flow, input shortcuts, interactions and dialogs, and exposes `window.__game`. |
| `World.js` | Builds the diorama from a level object: terrain via `buildLevelTerrain`, every object via `LevelObjectBuilder`, then lights → a `LightPool` of 12 (≤ 12 descriptors: one permanent light each, by `LIGHT_PRIORITY`; more: shared around the camera), emissives → `registerEmissive`, emitters → `createEmitter`, colliders and walk rects → `TileMap`. Static props and trees are merged; levels bigger than 64 tiles get the spatial batching of `BIG_LEVEL_BATCHING`. `stats.phases` holds the build time per step. |
| `public/levels/emberfall.json` | The Emberfall level (tiles, heights, every house, prop, tree, light, villager, critter group, particle area, region and camera tuning) — the single source of truth, editable in the level editor. `tools/make-sample-hamlet.mjs` builds `sample-hamlet.json`. |
| `Scenery.js` | Continues the world past the map: `mergeTrees` batches wind-swayed trees into one mesh per material, a fogged outer heightfield, and deterministic forest scatter. |
| `GroundDetail.js` | Foliage fields: grass, tall grass, flowers, reeds, bushes, ferns, mushrooms and pebbles, packed into sprite strips. |
| `Player.js` / `Npc.js` / `Critters.js` | Traveler controller · villager AI (wander, post, perform, chase; the set pieces' `panic`, `cower`, `dance`, `cheer` with barks and a world facing) · cat, chickens, birds. |
| `dialogue.js` | Villager definitions and their conversations; signpost and object text. |
| `Weather.js` | Time-of-day glides, weather blending and the debug "tuning" base values. |
| `WeatherLook.js` | The weather look shared with the editor preview: the per-weather table (`WEATHER_PARAMS`), the rain / snow emitter configs and the functions that apply a weather state (lighting, overcast tint, grade, wind, lamps and windows by day, particle areas). |
| `SnowCover.js` | The settled-snow patch for terrain, roofs and foliage (one shared uniform; the editor preview installs it too). |
| `AudioDirector.js` | Ambience mix from time of day, weather and distance to the fire and water (and the crowd / blaze beds from panicking villagers and big fires near the camera's focus). |
| `Climate.js` | A level's `environment.climate` (`arid`): the lighting's keyframes and the camera dust ([ARID_LOOK.md](docs/design/ARID_LOOK.md)); on a sky level the sky city's palette, gold dust, the dome's sea of clouds and look, and its post look — the Neutral tone curve and the grade (`sky/SkyLook.js`), the page's own given back exactly on any other level. |
| `CameraVistas.js` | The level's camera vistas (`vista` rectangles): the framing the play camera eases into where the player walks — pitch, distance, look-at lift, field of view, yaw, depth of field ([SKY_CITY.md §4.7](docs/contracts/SKY_CITY.md#47-vista--camera-vistas-the-dynamic-camera)). |
| `DebugControls.js` | The debug panel's folders. |
| `AtmosphereFog.js` | Fog start offset (keeps the diorama centre crisp). |
| `config.js` | Shared tunables: gameplay camera framing, the sun's arc and the character sprite look. |
| `levels.js` | The shipped levels offered by the title screen's destination row. |
| `campaign/` | Campaigns ([CAMPAIGN_FORMAT.md](docs/specs/CAMPAIGN_FORMAT.md)): `CampaignFormat.js` (the campaign file; Node-safe), `CampaignStorage.js` (loading it and its levels), `CampaignState.js` (story flags and the saved game), `CampaignRuntime.js` (exits, travel through `Game.swapLevel`, chapters, the campaign world map, `window.__game.campaign`). |
| `combat/` | The combat system, created only on levels with enemies ([COMBAT.md](docs/contracts/COMBAT.md)): `CombatSystem` (orchestration, sub-stepped clock, hit resolution, loot, the boss arena, `window.__game.combat`), `PlayerCombat` (combo, roll, skills, draught), `Enemy` and `ai/*` (the state machine and the eight brains), `defs.js` / `rules.js` / `Feel.js` (every number), `bindings.js` (the combat keys, registered at runtime); `SkyDragon` (the dragon's shadow in the sky) and the set-piece kinds' `defs/*` and brains (fifteen in all; [COMBAT.md §29](docs/contracts/COMBAT.md#29-vanquish-the-evil-dragon)); `SwordmasterFx.js`, the swordmaster's combat look (3D swords; a lazy chunk, made only where the player's kit is the swordmaster's). |
| `party/` | The party ([PARTY.md](docs/specs/PARTY.md)), created on the first join: `Party`, `PartyMember` (the follow), `MemberCombat` (a companion in combat), `rules.js` (the classes' stats and kits); the companions' combat looks `IceSpellFx.js`, `HolySpellFx.js`, `EarthSpellFx.js` (lazy chunks, made only where their hero can fight: `mayFight.js`; [COMBAT_VFX.md](docs/design/COMBAT_VFX.md)). |
| `story/` | The story runtime ([STORY_SCRIPT.md](docs/specs/STORY_SCRIPT.md)), loaded only with a story: `StoryRunner` (runs, staging, the set-piece commands), `Effects.js` (the `effect` names), the story UI. |
| `siege/strings.js` | The villagers' barks (the `siege` string table, en / ja / zh). |

### Automation hooks

`window.__game` exposes (typed by `GameHooks` in `src/game/Game.js`):

- Engine handles: `engine, rig, postfx, lighting, ui, audio, tileMap, textures, particles, godRays, player, npcs, world, weather`.
- Actions: `setTime(h)`, `teleport(x, z)`, `talkTo(id)` (returns false while another conversation is running), `setWeather(name)`, `cycleTime()`, `cycleWeather()`, `photo(on)`, `map(open)` (the world map), `setLanguage(code)` (saves the language and reloads the page).
- `game.loadStats` (loading milliseconds by phase), `world.stats` (with `phases`), `window.__luminati.loadMs` (navigation start → first gameplay frame).
- NPC ids: `elder`, `innkeeper`, `merchant`, `guard`, `farmer`, `child`, `bard`, `scholar`.
- `state()`: a JSON-able summary with the player's position, tile, facing and animation, the time and phase, weather, dialog / world-map state, nearest interactable, draw calls, triangles, point lights (and how many are lit), fps, the page's language and its UI fonts.
- `window.__luminati.fonts` (where each font set came from) and `window.__luminati.content` (the translation tables installed); the harness runs any page in another language with `--lang=ja|zh` and with `--fonts=local|google|google-fail`.
- On combat levels `__game.combat` (seed, reset, step, stepUntil, press, hold, move, aim, place, wake, kill, damage, setPlayer, god, freezeAI, bossPhase, setBossHp, boss.force / info / hazards, path, checkpoint, rest, respawn, showcase, enemies, stats; for set pieces ward, statusOf, status, taunt, strike) and `state().combat` (see [AUTOMATION_API.md](docs/specs/AUTOMATION_API.md)).

## Sandboxes

`/sandbox/` (dev server) is a gallery of standalone pages. Each one tests a single module against
raw three.js:

| Page | Modules |
| --- | --- |
| `sandbox/core.html` | Engine, Input, CameraRig, AudioSystem |
| `sandbox/textures.html` | TextureLibrary (`?view=atlas`, `gallery0..3`, `diorama`, `&night=1`) |
| `sandbox/sprite_art.html` | CharacterSprites, PropSprites (`?mode=gallery`, `focus`, `creatures`, `props`); combat sheets and the FX atlas (`?mode=combat`), the sheet-hash baseline (`?mode=hashes`) |
| `sandbox/sprite_runtime.html` | Sprite3D, SpriteManager, Foliage, Particles |
| `sandbox/terrain.html` | TileMap, Water, createWaterfall (`?view=overview`, `diorama`, `cliffs`, `waterfall`, `pond`; `&time=`) |
| `sandbox/props.html` | PropFactory (`?night=1`, `?merge=1`, `?mode=gallery`) |
| `sandbox/lighting.html` | LightingSystem, Sky, GodRays (`?t=`, `?speed=`) |
| `sandbox/lighting_engine.html` | Lighting through the real Engine + PostFX pipeline |
| `sandbox/postfx.html` | PostFX (`?gui`, `?label`, `?freeze`) |
| `sandbox/ui.html` | UI components (`?combat=1`: the combat UI); `ui.choice.json` checks the dialog's mash-proof answers |
| `sandbox/ui_art.html` | The pixel UI kit (`?page=frames`, `pieces`, `type`, `logo`, `titles`; `&lang=ja`); every painter hashed against the baseline `sandbox/ui_art.hashes.json` |
| `sandbox/title_ui.html` | The title screen in every state (`?state=menu`, `chooser`, `changed`, `plain`; `&langs=1` the language row) |
| `sandbox/map_ui.html` | The minimap and the world map fed from a shipped level (`?case=emberfall`, `cinderwatch`, `campaign`, `painted`; `&map=1`) |
| `sandbox/story_ui.html`, `sandbox/party_ui.html` | The story UI (journal, emotes and barks, letterbox, end card) · the party UI (tactics panel, party frames; `?combat=1`) |
| `sandbox/combat_fx.html` | FxQuads, GroundMarkers, the combat bursts, combat SFX and music, mouse buttons (`?view=gallery`, `stepped`, `probe`, `bursts`; `&t=21.5`) |
| `sandbox/combat_audio.html` | Combat audio QA and listening page: every combat sound, stinger, music section and dense mix rendered offline and measured (loudness, true peak, clicks, spectrum), with waveforms, spectrograms and live playback |
| `sandbox/enemy_ai.html` | Enemy and all eight AI brains against a scripted player, with the real walk grid (143 checks) |
| `sandbox/level_builder.html` | LevelFormat, ObjectCatalog, ObjectBuilder (every object type on a small level) |
| `sandbox/game_levels.html` | Game level loading edge cases (`?case=tiny`, `bare`, `wetspawn`, `stormnight`, `everything`, `hamlet`, `moved`, `hostile` — `Object.prototype` names in the level data, checked by `game_levels.hostile.json`) |
| `sandbox/editor3d.html` | The editor's Viewport3D on a generated 64 × 64 test valley (`?level=emberfall`, `&realtools`, `?postfx`, `?atmosphere`) |
| `sandbox/arid.html` | The arid textures and ground sprites (`arid.js`: a 56 × 44 arid valley played in the game, `arid.valley.json`) |
| `sandbox/siege.html` | Houses, fire, set pieces and villagers in a test village played in the game (`?case=burning`, `siege`, `festival`, `intact`, `big`, `gallery`; `?mode=sheets`: the festival sheets) |
| `sandbox/dragon.html` | Vorthrax's sheet (`?view=sheet`, `poses`); its scripts also build a fight fixture with the sky dragon |
| `sandbox/vq_audio.html` | Vanquish the Evil Dragon's tracks, sounds and ambience rendered offline and measured (`vq_audio.json`; `vq_audio.compare.json` against another commit's audio; `npm run vq:test` checks the scores in Node) |
| `sandbox/thaw.html` | The Thaw on a frozen test valley played in the game (`?case=valley`, `small`: a belfry to toll, a river and falls, iced water, a village with icicles, every tree kind and stone, a wayside chime) |
| `sandbox/seasons.html` | The season textures, tree textures and ground sprites; `?case=spring`, `summer`, `autumn`, `winter`, `aurora`, `winterday` plays a season's test plot in the game |
| `sandbox/props_ev.html` | The Bells of Evermere's prop textures, and links that play the props gallery (every belfry, ship, monument and smithy piece, icicles, ice crags) at four hours |
| `sandbox/guardians.html`, `sandbox/gullet.html`, `sandbox/king.html` | The bosses' sheets and effects: Rimehart and the Harvest Mawkin (`?kind=`, `view=sheet` / `poses`, `bg=`), Old Gullet (`?view=sheets`, `head`, `arm`, `fx`), the Hushed King (`?view=poses`, `fx`; `bg=snow,ice`) |
| `sandbox/ev_audio.html` | The Bells of Evermere's tracks, bells, sounds and ambience rendered offline and measured (`ev_audio.json`; `?only=cost`, `music`, `sfx`, `amb`; `npm run ev:test` checks the scores in Node) |
| `sandbox/sky_props.html` | The sky city's props in the game's own World on a marble platform over the void, under the sky look as an opened view shows it: every type and kind in a grid, or one (`?type=`, `kind=`, `opts=`, `view=front` / `high` / `low` / `top` / `under` / `far` / `game`, `hour=`, `style=viaduct` / `balustrade`, `fall=1`; `window.SKY`) |
| `sandbox/sky_world.html` | A 72 × 60 sky level built in the page (three islands, two viaducts, every sky type and kind, two vistas) and played in the game from the browser slot `skytest` |
| `sandbox/sky_textures.html` | The sky city's 26 textures (`?view=atlas`, `&group=marble` / `islands` / `glow` / `plants`), its materials lit under the sky sheen (`view=lit`) and a terrace at the game's framing (`view=scene`; `&time=day` / `night` / `<h>`), both under the sky look as the plain camera sees it; `sky_textures.json` shoots them all |
| `sandbox/smoke.html` | three.js / WebGL2 smoke test |

Scripted checks for the editor live next to them: `sandbox/editor_shell.*.json` (menus, tools,
io, inspector, 2D map…), `sandbox/editor3d.*.actions.json` (3D viewport) and
`sandbox/editor_perf*.json` (stroke frame times with real mouse drags + an exactness check), e.g.
`npm run check -- --page=editor.html --query=new --out=perf --fps=0 --script=sandbox/editor_perf.json`.
Combat is checked by `sandbox/combat.*.json` (stepped checks on the in-page fixture level of
`sandbox/combat_fixture.js` and on Cinderwatch Pass) and `sandbox/combat.play.json`, a bot that plays
the whole level with real key events — in fixed step, so the same code gives the same run (and the
same digest) every time: `npm run check -- --page=sandbox/index.html --query= --out=play --wait=0 --fps=0 --script=sandbox/combat.play.json`.
Every page also runs in Japanese or Chinese with the harness's `--lang=ja|zh` (and `--fonts=local|google|google-fail`
for the font sources), e.g. `npm run check -- --page=sandbox/title_ui.html --query=state=plain --out=title_ja --fps=0 --lang=ja --script=sandbox/title_ui.json`.
Two tours show every text a level, the campaigns, the story and the party have through the game's
own windows and fail on any that was not translated: `sandbox/i18n.tour.json` (one level, e.g.
`npm run check -- --page=game.html "--query=level=emberfall&autostart=1" --out=tour_ja --fps=0 --lang=ja --script=sandbox/i18n.tour.json`)
and `sandbox/i18n.campaign.json`. *Vanquish the Evil Dragon* has its own suites — the campaign's
`sandbox/vanquish.*.json` (the opening, the siege, the waves, the boss, the festival, a whole journey),
the monsters', the dragon's, the heroes', the world's, the direction's and the audio's
([TESTING_AND_VERIFICATION.md](docs/development/TESTING_AND_VERIFICATION.md)); so has *The Bells of
Evermere* — the campaign's `sandbox/evermere.*.json` (the opening, the hub, each region, Rimeholt,
the finale, the spring epilogue, a whole journey, a smoke run and a tour), the Thaw's `thaw.*`, the
seasons' `seasons.*`, the props' `props_ev.*`, the combat core's `combat.ev.*`, the bellwarden's
`bellwarden.*`, the foes' and bosses' `foes_ev.*`, `guardians.*`, `gullet.*`, `king.*` and the audio's
`ev_audio.json` / `ev_lazy.json` (their queries in [`CLAUDE.md`](CLAUDE.md)). The sky city's camera
vistas are checked on Aurelis by `sandbox/vista.json` (every vista's framing against the level's
data, a walk with real keys into the Grand Viaduct's, Emberfall without any):
`npm run check -- --page=game.html "--query=level=aurelis&autostart=1" --out=vista --wait=6000 --fps=0 --strict --script=sandbox/vista.json`;
its gold by `sandbox/sky_gold.json` (the gold's shares and widths against the painting's, measured
with the same gold mask — the gilding pass's accepted trade-offs reported, failing only past a
regression bound round their measured values —; programs, draw calls, lights and the canvas's alpha;
≈ 2 min):
`npm run check -- --page=game.html "--query=level=aurelis&autostart=1" --out=sky-gold --wait=0 --fps=0 --width=1600 --height=900 --strict --script=sandbox/sky_gold.json`.
The launcher is checked by `sandbox/launcher.json` (its links
against the level API's lists, then a *Play* and an *Edit* clicked through):
`npm run check -- --page=index.html --query= --out=launcher --fps=0 --script=sandbox/launcher.json`.

## Performance

Measured on [the reference hardware](docs/architecture/PERFORMANCE.md#reference-hardware) (a GTX 1060 3 GB at 1600 × 900, pixel ratio 1):

- **Frame rate:** 60 fps (vsync-capped). The headless harness runs at the host compositor's
  cadence (about 57 Hz here, the same as a blank page), at every location, time and weather.
- **GPU time:** about 8–9 ms per frame on average with other apps sharing the GPU; best-case
  minimums about 3.6–4.6 ms for the scene (shadow pass included), 1.3–1.5 ms for DOF (64 taps),
  0.3 ms for bloom and 0.25 ms for output and grade.
- **Draw calls:** about 170–245 per frame for the scene, including the shadow pass. The budget is
  300. The debug overlay shows more, because it also counts the ~20 post-processing passes.
- **Triangles:** about 0.34 M. The outer forest is merged into a handful of meshes.
- **Loading:** every shader program (57) is compiled against the real HDR render target during
  loading, and a few frames with every effect on (rain, snow) are drawn behind the loading screen,
  so nothing compiles during play: no hitch on the first rain or snow.
- **Point lights:** at most 12 (one per light descriptor up to 12; Emberfall has exactly 12), all
  created before the first frame. A level with more light descriptors shares 12 through a
  `LightPool` (re-ranked every 0.2 s around the camera focus: nearest first, weighted by priority,
  only lights whose range touches the view; a light that changes lantern fades out, moves and
  fades in).

**Big levels (128 × 128)** — an earlier build of Starfall Vale (892 objects, 84 light descriptors,
29 villagers) at seven spots, golden hour and night (before → after the scalability work):

- **Draw calls** (scene pass incl. shadows): 182–353 → 159–283. The shadow pass draws opaque
  props and cliffs through a few merged shadow-only proxies, so the finer culling costs no calls.
- **Triangles:** 1.08–1.53 M → 0.81–1.17 M (a clustered 128 × 128 stress level: 0.88–1.35 M →
  0.59–0.89 M). Terrain, props, trees and foliage are batched into compact pieces culled by their
  bounding boxes, in the camera and in the shadow pass.
- **Loading** to the first gameplay frame (dev server, interleaved runs on a busy machine):
  9.6–10.3 s → 7.1–8.5 s (6.1–7.0 s on a quiet machine); `World.build` 4.4–5.2 s → 3.1–3.6 s.
  Collision queries go through a spatial grid (the foliage scatter used to test every collider
  for every tuft), the shore texture is baked once, in a worker, testing only the colliders of
  each wet tile, and the world's shader programs start compiling while the villagers and the UI
  are set up.
- **CPU per frame:** update ≈ 0.5 ms, render submission ≈ 3.5–5 ms. Villagers and critters more
  than 42 units from the camera focus (more when zoomed out: 1.15 × the camera distance + 4) update
  every 4th frame (with the accumulated time).
- **Lights:** at night all 12 point lights sit on the lanterns, torches and campfires around you
  (before: on the first 12 campfires and torches of the file; every other lamp was dark).
- **The shipped level** (874 objects, 95 light descriptors; god-ray shafts culled by a sphere
  round their base), render scale 1, 26 spots incl. the square at night, in rain and snow and
  zoomed out, the hamlet, the falls and the Emberwood: **135–283 draw calls** (the busiest: the
  square fully zoomed out; at the default camera distance every view in town, turned −60…60° and
  in rain, stays ≤ 283 — the budget of 300 is kept there; fully zoomed out the busiest views reach
  ~300); 0.73–1.21 M triangles; best-case GPU 5.0–7.2 ms per frame; CPU update 0.3–0.4 ms, render
  submission 1.9–2.7 ms. The blob contact shadows of all villagers and critters draw in one
  instanced call (`BlobBatch`). Loading to the first gameplay frame 2.7–2.8 s on a warm dev
  server (the final verification measured 2.40–2.46 s; 4.0–4.4 s with a cold shader cache;
  World.build ≈ 1.7 s, shader compile ≈ 0.3 s warm): the shore
  texture baked in the worker is final — villagers, whose colliders move, never shape it — so no
  bake runs in the first frame, and the waterfall-spray bursts compile at load (58–59 programs, none
  compiled on the way into town). Measured on a quieter machine than the rows above.

**Combat (Cinderwatch Pass, 96 × 120, 58 enemies):** 63 shader programs at load and exactly 63
after a scripted tour of every zone with woken enemies, every skill, both boss phases, the kill, a
level-up, death and respawn; at most 240 draw calls in the busiest zones at zoom 30 / 42 and yaw
−60 / 0 / +60 (budget 300; 121–231 with the 53 enemies before the party-of-four rebalance); the
combat update ≈ 0.2 ms p50 / 0.3 ms p95 per frame (p95 0.4 ms after the rebalance); no frame over
45 ms after warm-up (max 18 ms); load to the first gameplay frame 3.6–3.7 s from a production
build (≈ 4.5 s cold on the dev server). Peaceful levels keep their numbers (Emberfall 57 programs,
2.7–2.8 s production load, as before combat) and fetch no combat code chunk (the combat rules, FX
and UI load with Cinderwatch only; ≈ 24 kB gzip of combat code still sits in shared modules).

**Vanquish the Evil Dragon** (the cinematic look, measured by the technical review): the worst views — the burning
square in a fight 215 draw calls and 5.55 ms GPU (CPU p95 6.8 ms), a wave of the Wyrmspine 153 /
4.52 ms, the boss with its breath, the lava and every spell 93 / 4.05 ms, the festival's bonfire
185 / 4.94 ms; programs at load equal programs after play on every level (Sunhallow 70, the
Wyrmspine 66, the festival 66 then; Sunhallow 79 and the Wyrmspine 75 since the heroes' combat
looks of 2026-10-21/22); 12 lamp lights (+ the 4 combat VFX lights every level has since
2026-10-21); every fire of a level in 3 draw calls (the instanced
flame batch); the campaign's audio in its own 119 kB chunk (42 kB gzip) that no other level fetches,
its percussion rendered once per track before the track starts.

**The Bells of Evermere** (the cinematic look, measured during the build, 2026-10-22, on a GPU
shared with other runs — so draw calls and programs, not GPU times): programs at load equal programs
after play on every level, the Thaw included (the Blossomwood 74, Saltcombe 70, Amberfield 73 at load
and after the toll; Rimeholt 67; the Bell Court 63 after the fight); at most 99–143 draw calls in the
frozen hub's views, 123–145 / 80–112 / 139–171 in the thawed Blossomwood, Saltcombe and Amberfield,
up to 129 in Rimeholt and 77–91 in the court (budget 300); its season kit, thaw, enemy pack, hero
kit and audio in lazy chunks no other level fetches (the game chunk 358.77 kB of its 382.31 kB
budget, game.html's static JavaScript 1694.35 of 1696.39 kB: `node tools/check-chunks.mjs`). Its
GPU and CPU times, the thaw front's on the 112 × 88 Saltcombe among them, are still to be measured
on an idle machine.

**Aurelis** (the sky city, measured after its materials-and-light pass's third round, 2026-10-29,
and again after its gilding pass, 2026-11-05, at 1600 × 900 on the dev server): 68 programs at load
and 68 after the title, its glide into play and the QA tour — 72 = 72 under `?look=cinematic`; 66
after the materials-and-light pass, 59 after the look pass, 63 before it —; the 12
lamp lights (+ the 4 combat VFX lights, parked) shared by its light sources — 18 lampposts, the
cathedral's portal lamps, the longer viaducts' lamps, the two islets' great crystals; 81–297 scene
draw calls with the shadow pass, every vista and the title within the budget of 300 — the
south-west establishing view 297, the title 296, the Arrival Terrace (the spawn) 292, the Pendant
Lookout 288, Captain Ewan's lookout 283, the Morning Span 280, the Grand Viaduct's vista 266–278,
the Court of Radiance 207, the cathedral's front 174; the viaduct 275–276 at golden hour, the views
at night and dawn 178–293 —, and after the gilding pass −2 to +2 a view (the title 296 as
before); ≈ 0.8–1.6 M triangles. On the GTX 1060 at its boost clock the frame took 4.65–5.30 ms of
GPU after the materials-and-light pass (the gold and marble's sheen 0.30–0.38 ms, the floor
reflections 0.32–0.65 ms, the plain camera the dearest) and 4.76–5.56 ms after the gilding pass,
+0.25 to +0.35 ms a view (three alternations against `523da2d`, back to back on a quiet GPU: the floor
reflections' crease and warm bounce most of it) and at most +0.70 ms at matched harness clocks — a
tenth to a quarter of the 2–3 ms budget allowed for it —; at 1920 × 1080 every window ≤ 9.36 ms (each
view's fastest 7.18–8.84).
`__luminati.loadMs` ≈ 5.4 s after the gilding pass (5.38–5.44 s in 4 cold loads, a mean of 5.41 s
against 5.43 s for `523da2d`). Its kit is lazy (`SkyKitParts`, 254.50 kB, 96.55 kB gzip since its street furniture — 249.13 / 94.56 kB after the gilding pass —, and the `Sheen` chunk it
shares with the floor reflections, 42.32 kB; the reflections' own `FloorReflections`, 33.97 kB —
since the gilding pass, which added 7.78, 4.97 and 10.84 kB to them) and a level without the sky
city never fetches it. The game chunk measures 372.14 kB of its 382.31 kB budget; game.html's
static JavaScript 1737.34 kB (since the merge with master, 2026-11-05; 1737.32 kB after the street furniture, 1736.65 kB after the gilding pass), 40.95 kB over the 1696.39 kB that `node tools/check-chunks.mjs`
allows (1694.32 kB before the sky city, 1731.04 kB after its look pass, 1735.18 kB after its
materials-and-light pass, 1735.82 kB after the resolution governor's fix; the gilding pass added
0.83 kB) —
accepted for the proof of concept (KNOWN_ISSUES SKY-02), so that check fails
for now. Emberfall's fingerprint is unchanged by it (57 programs; 231 draw calls and 336,592
triangles in both trees in a first load at the gilding pass's QA, 230–231 calls in a second with the
villagers; 233 draw calls at the earlier passes).

**Big screens:** the drawing buffer is capped at about 2.1 MP (a 2560 × 1440 window renders at
~1930 × 1086 and is scaled up), MSAA drops to 2× on large buffers, and a dynamic-resolution
governor lowers the render scale (down to 0.7) when the frames are late because the GPU is busy
and its time stays above 13.5 ms. Its GPU time is each post-processing stage's shortest frame over
half a second, summed: under a 60 fps cap the driver lowers a quiet GPU's clock until it is about
half busy, so a long reading with the frames on time is no overload, and on a quiet GPU every level
renders at full resolution. A step reallocates the drawing buffer and the post-processing targets —
a one-off hitch of a few ms, up to ~0.2 s when other apps load the GPU — so it judges the median of
the last few seconds and steps rarely: down after 2 s above 13.5 ms with the frames late (their
mean interval over 18.3 ms) and the GPU busy across them (its time at least 85 % of that interval),
up after 10 s of a GPU time that, scaled to the next step's pixels, stays under 13.5 ms — so after
an overload it climbs back to full resolution even where the driver's lower clock holds a lower
scale's time over the old 8.5 ms bar (KNOWN_ISSUES REN-16) —, never twice within 3 s. It reacts to
late frames only: a GPU-bound 54.5–60 fps stays at full resolution. Late frames that leave the GPU
idle — a 30 Hz display or frame cap, a CPU-bound frame — do not lower it; a CPU wait inside the
GPU's timed passes still reads as GPU time and can (KNOWN_ISSUES REN-17). The Render folder in the
debug panel can switch it off and set the render scale by hand.

Chimney smoke, particles and god rays each cost one draw call per emitter or shaft in view. On big
levels particle areas, waterfall mist and chimney smoke more than 34 units from the camera focus are
switched off (only a zoomed-out view reaches them, where they are specks in the tilt-shift blur).

**Level editor:** on a 64 × 64 level with ~200 objects in the split layout, paint, height, water
and move strokes and 60-object drags run at the display rate (frame p95 ≈ 18 ms at the headless
compositor's ~56 Hz, worst frame ≤ 36 ms): edits update the level data at once and the 3D meshes
follow in time slices (terrain chunks, water in place with the shore bake in a worker, props
translated during a drag and rebuilt after it). The preview batches props per 16 × 16-tile chunk
(~720 draw calls instead of ~1370) and ends every stroke identical to a fresh build. On levels
bigger than 64 tiles it batches props per 32 × 32 tiles, merges the terrain chunks per 48-tile cell
and draws the opaque casters into the shadow map through a few proxies once editing pauses:
Starfall Vale (128 × 128, 874 objects) opens with ~915 draw calls instead of ~2870, idles at the
display rate (render ≈ 13 ms of CPU instead of 24) and strokes run at frame p95 18–36 ms, worst frame
36–54 ms (were p95 33–50 ms, worst 50–117 ms). Details in
[`docs/contracts/LEVEL_EDITOR.md`](docs/contracts/LEVEL_EDITOR.md) §9.

## License

Luminati — the engine, the editor, the tools, the shipped levels and campaigns — is released under
the [MIT License](LICENSE). Its dependencies keep their own licenses: three.js is MIT, and the UI
fonts installed from `@fontsource/*` (and copied into `dist/` by the build) are under the SIL Open
Font License 1.1.
