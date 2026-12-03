# Mosslight

Cross a wooden bridge at sunset, jump the break in the forest path, climb into the ruined stone arch, cross the aqueduct's water on its hanging ropes, hop the brook's rocks and climb the terrace under the gate arch at the end of the stage. A shower passes over on the way. That is the Long Crossing, the first of the chapter's three stages. The Grove follows through a meadow of fireflies, over a fallen log across a ravine, across a pond on stepping stones and up a hollow stump, and the Fallen Wood crosses the same kinds of ground in variants of its own: a lower ravine, a brook climbed on rising rocks, the aqueduct further along its course and a stump over a brook. Reaching a stage's finish fades to dusk and opens the next under a small chapter card naming it.

Open `dist/index.html` directly in a desktop browser. It is one self-contained file: the game draws its pixel art locally and plays offline, with networking off. Build it once with `pnpm install` and `pnpm run build` (see below), then copy that single file anywhere. Watch the demonstration loop, or press a movement key to start a fresh run.

| Action | Keys |
| --- | --- |
| Move | Left and Right arrows or A and D |
| Jump | Space |
| Climb | Hold Up or W at the handholds on the left edge of a stone landing or a hollow stump, or to grab and climb a hanging rope |
| Leave a rope | Press Space to leap off in the direction you hold, or let go of Up to drop |
| Dash | Press Shift to burst in the direction you face |

A missed jump returns you to the last checkpoint, never much more than a screen back: in the first stage the bridge approach, the path before the gap, the glade past the ruins, the bank before the aqueduct, the bank before the brook, or the path to the terrace; in the others the bank before each ravine, pond, stump or crossing.

What restarts when:

- **A fresh run** (the page opening, a key taking over from the demonstration, or the end of the chapter) starts at the first stage's bridge, dry, with the stage 1 card.
- **The demonstration loop** plays the whole chapter, then starts a fresh run the same way.
- **A respawn** after a miss returns you to the checkpoint and nothing else: the shower carries on where it was.
- **Between stages** the scene clock and the weather carry on too. The shower comes about every 50 seconds, so at running pace each stage meets it at a different place.

## Working on the game

The sources are strict TypeScript modules under `src/`, built with [Vite](https://vite.dev).

- Node 22 or newer and [pnpm](https://pnpm.io) (the version is pinned in `package.json`; `corepack enable` picks it up). Run `pnpm install` once.
- `pnpm run dev` starts a local dev server; open the address it prints. Saving a file reloads the page.
- `pnpm run build` writes the playable game to `dist/index.html`. Browsers refuse module scripts opened from a file, so the build (with `vite-plugin-singlefile`) inlines every script and the stylesheet into that one page. The root `index.html` is the source page and only runs through Vite.
- `dist/` is not committed. Build it when you want a copy to play or share; it always comes from the current sources.
- `pnpm run ok` runs everything a change must pass: the build, the type check (`tsc`, `strict` with `noUncheckedIndexedAccess`), lint with fixes (ESLint with typescript-eslint's strict type-checked rules and the house formatting rules: Allman braces, double quotes, semicolons, trailing commas, sorted single-line imports), and `pnpm run test`. `test` runs the pixel baseline comparison below, an offline traversal of the chapter, the doubled first stage, the grove and the fallen wood (the demo through every stage and its loop, then keyboard play with a deliberate miss; the weather must carry across joins and respawns and restart with a fresh run), and the chunk check below against the built game. `pnpm run qa` is the same without fixing lint and is what CI runs on every push. The parts also run alone as `pnpm run typecheck`, `pnpm run lint`, `pnpm run lint:fix`, `pnpm run baseline:compare`, `pnpm run route:check` and `pnpm run chunks:check`. `AGENTS.md` sums up the rules for changes.

Where things live:

- Shared shapes (level, solids, traveler, poses) are typed in `src/types.ts`.
- Edit the segments in `src/level.ts`. Each holds local geometry, checkpoints and seeded art placements. Assembly aligns each entry with the previous exit. The demo reads the jump edges and climb zones. Ropes hang from an anchor point and become climb zones without a ledge: Up climbs them to the top, and Space leaps off. Each stage has a name, shown on its card, and a list of segments, all ending at the terrace; quiet stretches sit between the demanding ones, and a checkpoint is never more than a screen behind a fall. The Long Crossing chains the bridge, the gap, the ruins, a quiet glade, the aqueduct, the brook and the terrace, about five screens. The Grove, about four screens, is built from the newer forest segments: a meadow of tall grass with fireflies, a fallen log over a ravine, the glade as a rest, mossy stepping stones across a pond and a hollow stump to climb and leap from. The Fallen Wood, about five screens, is built from variants with their own heights, gaps and art: a thicket to start, a shorter log over a ravine whose far lip is lower, a brook climbed on two rising rocks, a glen of tall grass, the aqueduct's crossing with its own stones, trees and ruins, and a hollow stump to leap from over a brook. The chapter lays the three stages end to end with a short step between them, down or level to where the next stage starts, and records where each starts and finishes. Append `?stage=double` to the game URL to play one stage made of two copies of the first in sequence; the route check plays it and the chapter. `?stage=long` is a chapter of six copies of the first stage, for testing long levels. `?stage=crossing`, `?stage=grove` and `?stage=fallen` play the first, second or third stage alone; the route check plays the grove and the fallen wood alone too. Each segment has its checkpoint and jump edges the demo follows, and the route check, the chunk check and the baseline cover it.
- Every colour lives in `src/palette.ts` under a role name (sky top, ridge lit, conifer, stone, moss, water, hood and so on). A key is one complete look, and a scene has a pair of them: the forest's `sunset` is the dry evening, `rain` the full shower, and the scene blends between them with the weather. Drawing code asks for a role, never a literal colour. Cached pictures (scenery tiles, cloud strips, poses) are painted once per key and crossfaded while the weather turns, so nothing is repainted while the weather changes.
- Each stage names a scene, set where the stage is laid out in `src/level.ts`. Scenes live in `src/scenes.ts`: a scene bundles its palette pair, its sky (with what drifts over it each frame), its backdrop layers, its big trees, the art its banks are drawn in, its foreground and its weather (what falls in the three depths and what it does where it lands). The forest is the only scene so far. Every stage builds its own layers, in its scene's palette pair, over the stretch its views can show; stonework is shared by all scenes. The stage under the middle of the view decides which layers and palette are drawn, so in play a scene changes only while the fade between stages is dark. To add a scene, add its name to `SceneName` in `src/types.ts`, its entry in `src/scenes.ts` and its palette pair in `src/palette.ts`.
- Draw terrain and vegetation in `src/scenery.ts`, structures in `src/stonework.ts`, the newer forest pieces (fallen logs, ravine walls, stepping stones, hollow stumps and tall grass) in `src/woodland.ts`, character poses in `src/traveler.ts`, and water, particles, mosquito swarms, fireflies and the passing rain shower in `src/atmosphere.ts`. Swarms gather in sheltered pockets (low over the water against a bank, or just over the grass of a wider bank) on a repeating schedule of play time, each pocket quiet for most of its 25–44 s cycle, and keep away while it rains. Fireflies rise from a meadow's tall grass, each blinking on its own cycle, and hide as the rain comes.
- Scenery is drawn in 256 px tiles (`src/chunks.ts`). Each layer is a list of passes: columns, which are pure functions of x (sky, ridges), and pieces, which are self-contained art with a measured extent (a tree, a bank, a bay of the aqueduct). Pieces cut from a shared random stream record where their share starts and replay it, so every tile paints the same pixels as one big picture would. Tiles are painted on demand around the camera, one more is prepared ahead each frame, and tiles out of reach, or of a stage out of view, are dropped. `src/spatial.ts` indexes the level along x, so drawing, splashes, collision and the demo only look at what is near the camera or the traveler.
- `src/chapter.ts` times the join between stages (a moment's rest on the finish, the fade to dusk and back) and shows the chapter card. `src/canvas.ts` sets up the drawing surface and camera, `src/clock.ts` holds the scene clock: play time that clouds, water and motes follow, and weather time that restarts dry with every fresh run (the shower builds over the ruins, is heaviest at the aqueduct and the brook, and clears by the finish at running pace), and `src/main.ts` draws each frame and runs the fixed-step simulation. Modules share nothing through globals; `src/main.ts` exposes only `window.mosslight` for the pixel baseline.
- The page, the controls and the chapter card live in `index.html` and `style.css`.

## Chunk check

`pnpm run chunks:check` builds the game and opens the chapter, `?stage=double`, `?stage=long` and `?stage=grove` offline. Each level is panned east and west, dry, in full rain and mid-clearing, and the 256 px tiles must give the same pixels as single full-width pictures. A second pan at running pace times each frame and records the tile pixels held. It fails when tiles differ, when the tile memory exceeds what nine layers can hold around the camera, or when the long level's median or 95th-percentile frame time outgrows the chapter's.

## Pixel baseline

`baseline/reference/` holds captures of the current game: the opening, bridge, gap, ruins, landing, aqueduct, brook and terrace finish, the grove's meadow, ravine, pond and hollow stump, and the fallen wood's low ravine, rising brook and stump over a brook, each dry, at full rain and mid-clearing, plus the idle, run, jump, climb and rope poses. A headless browser opens the built `dist/index.html` from file with networking off, stops the frame loop, sets the scene clock, traveler and camera directly through `window.mosslight` and saves the canvas's own 480 × 270 pixels. The scenes are listed in `tools/baseline/scenes.mjs`.

- `pnpm install`, then `pnpm exec playwright install chromium` once.
- `pnpm run baseline:compare` builds the game, captures it into `baseline/current/` and reports differing pixels per capture. Differing captures get a diff image in `baseline/diff/` with changed pixels in magenta. It exits non-zero when anything differs.
- `pnpm run baseline:update` builds the game and replaces the references. Only run it after an intended visual change, and commit the new images with that change.

## License

Mosslight is licensed under the [Functional Source License, Version 1.1, ALv2 Future License](LICENSE) (FSL-1.1-ALv2). Each release becomes available under Apache 2.0 two years after it is published.
