# Architecture

## Bird's eye

Mosslight draws into one 480 × 270 canvas, scaled to the window by whole pixels. A fixed-step
simulation (60 Hz) moves the traveler, and each frame is drawn from the scene clock: play time,
weather time and nightfall. Stages are assembled from hand-placed segments laid end to end.
Scenery is painted in 256 px tiles from pure column functions and seeded pieces. Colours come
from a palette by role and key, blended with the weather and the hour. Sound is synthesized with
Web Audio, and the build inlines everything into one self-contained `dist/index.html`.

## Module map

Rationale and detail live in each module's header comment.

**Level and play**

- `types.ts`: shared shapes (level, solids, stages, creatures, traveler, poses).
- `level.ts`: the segments and stages, assembled into the level that `?stage=` picks.
- `spatial.ts`: an index along x, so code only looks at what is near.
- `movement.ts`: input, the traveler's physics, climbing, the net's strokes, respawns, joins and the demo.
- `ropes.ts`: how ropes sway when grabbed and let go (a picture only).
- `chapter.ts`: the join between stages: rest, fade and the chapter card.
- `clock.ts`: the scene clock: play time, weather time and nightfall.
- `creatures.ts`: the five moth kinds, their behaviours and the catch.
- `glowworms.ts`: glowworms, their pulse and the jar on the traveler's belt.
- `sparkles.ts`: the sparkles a catch bursts into.
- `journal.ts`: the moth journal, one page per species in the level.

**Drawing**

- `canvas.ts`: the game canvas, camera, scaling, offscreen pictures and seeded randomness.
- `chunks.ts`: layers of columns and pieces, painted in 256 px tiles around the camera.
- `scenes.ts`: what each scene draws: palettes, sky, layers, bank art, weather and wind.
- `palette.ts`: every colour by role, in keys per scene, weather and hour.
- `scenery.ts`: the forest's sky, clouds, ridges, woods, trees, banks and foreground.
- `stonework.ts`: bridges, landings, arches, ruins, the aqueduct and the ruined tower.
- `woodland.ts`: fallen logs, stepping stones, hollow stumps and tall grass.
- `alpine.ts`: the snowy mountains' peaks, pines, snowy banks, rope bridges, crags and hut.
- `town.ts`: the walled town's wall, roofs, house fronts, gate, market and bell tower.
- `sky.ts`: the sun, moon and stars as night falls.
- `atmosphere.ts`: water, waterfalls, motes, swarms, fireflies and the rain shower.
- `snow.ts`: the mountains' snowfall and wind, and chimney smoke.
- `traveler.ts`: the traveler's poses, cape, net and arm.
- `scarf.ts`: the scarf worn in the mountains.
- `cloth.ts`: the damped springs the cape and scarf ease on.

**UI**

- `pixelfont.ts`: the hand-drawn pixel font, regular and bold.
- `pixeltext.ts`: mirrors `data-pixel` page text into canvases in the pixel font.
- `sign.ts`: pixel-art signs behind `data-sign` elements, coloured from CSS.
- `hud.ts`: the status in the corner: moths caught and the stage.
- `hints.ts`: dims and fades the controls bar as its keys are learned.

**Sound**

- `audio.ts`: the audio context, master, music and SFX buses, mute and ducking.
- `music.ts`: the two tunes as note data and their look-ahead scheduler.
- `voices.ts`: the instruments, one node graph per note.

**Boot**

- `main.ts`: the frame loop, the draw order and `window.mosslight`.
- `assert.ts`: `required()`, which fails loudly on a missing value.

The page itself (status, controls bar, chapter card, journal) is `index.html` and `style.css`.

## Frame loop

```mermaid
flowchart LR
    keys[Keyboard] --> movement
    raf[requestAnimationFrame] --> step{"fixed 1/60 s steps<br/>(paused by the journal)"}
    step --> movement["movement.update<br/>traveler, catches, joins"]
    movement --> clock[clock]
    step --> follow[music.followScene]
    raf --> schedule[music.scheduleMusic]
    raf --> draw[main.draw]
    clock --> draw
    draw --> palette["palette: blend keys<br/>by weather and hour"]
    draw --> layers["chunks: sky, backdrop,<br/>trees, structures, floor"]
    draw --> live["creatures, glowworms,<br/>weather, traveler"]
    draw --> fg[foreground and fade]
    raf --> hud[hud]
    raf --> prepare[chunks.prepareTiles]
```

Each frame adds the elapsed time (capped at 0.1 s) to an accumulator and runs whole simulation
steps from it, then draws once, back to front: sky, backdrop, weather far, trees, river,
structures, ropes, floor, live things, the traveler, nearer weather, foreground layers and the
fade between stages. Finally it prepares one more scenery tile ahead of the camera.

## Invariants

- Drawing asks the palette for a role, never a literal colour.
- Tiles paint the same pixels as one big picture: pieces cut from a shared random stream record
  and replay their share.
- Creatures and glowworms are pure functions of time and inputs (the traveler, the weather, the
  jar); the only state is what this run caught and disturbed.
- Nothing is repainted while the weather or hour turns: cached pictures are painted once per key
  and crossfaded.
- Modules share nothing through globals; `window.mosslight` exists only for the scripts in
  `tools/` and for looking at the built game by hand.
- One self-contained `dist/index.html` that runs offline from a file.
- No image or audio assets in the game: art, font and music are made in code. `docs/media/` is
  documentation and never imported.

## Checks

Headless-Chromium checks against the built game, run only in CI; their full lists are in each
tool's header comment.

- `tools/check-route.mjs`: the demo and keyboard play cross every stage, respawn, join, catch,
  open the journal, and start the music.
- `tools/check-chunks.mjs`: tiles match single full-width pictures, and tile memory and frame time
  don't grow with the level.
- `tools/check-canvases.mjs`: playing makes no new canvases once the view is painted.
- `tools/launch-browser.mjs`: starts the browser for all of these, and refuses to outside CI.
- `tools/baseline/`: the pixel baseline, parked until after a release.
