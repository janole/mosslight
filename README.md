# Mosslight

Cross a wooden bridge at sunset, jump the break in the forest path and climb into the ruined stone arch.

Open `dist/index.html` directly in a desktop browser. It is one self-contained file: the game draws its pixel art locally and plays offline, with networking off. Build it once with `npm install` and `npm run build` (see below), then copy that single file anywhere. Watch the demonstration loop, or press a movement key to start a fresh crossing.

| Action | Keys |
| --- | --- |
| Move | Left and Right arrows or A and D |
| Jump | Space |
| Climb | Hold Up or W at the handholds on the left edge of the stone landing |
| Dash | Press Shift to burst in the direction you face |

A missed jump returns you to the bridge approach.

## Working on the game

The sources are strict TypeScript modules under `src/`, built with [Vite](https://vite.dev).

- `npm install` once.
- `npm run dev` starts a local dev server; open the address it prints. Saving a file reloads the page.
- `npm run build` writes the playable game to `dist/index.html`. Browsers refuse module scripts opened from a file, so the build (with `vite-plugin-singlefile`) inlines every script and the stylesheet into that one page. The root `index.html` is the source page and only runs through Vite.
- `dist/` is not committed. Build it when you want a copy to play or share; it always comes from the current sources.
- `npm run check` runs everything a change must pass: the type check (`tsc`, `strict` on), lint (ESLint with typescript-eslint's strict type-checked rules), the format check (Prettier), the pixel baseline comparison below, an offline traversal of the single and doubled routes, and the chunk check below. Each also runs alone as `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run baseline:compare`, `npm run route:check` and `npm run chunks:check`. `npm run format` rewrites code and CSS in the house style; markup and Markdown stay hand-formatted.

Where things live:

- Shared shapes (level, solids, traveler, poses) are typed in `src/types.ts`.
- Edit the segments in `src/level.ts`. Each holds local geometry, checkpoints and seeded art placements. Assembly aligns each entry with the previous exit. The demo reads the jump edges and climb zones. Append `?stage=double` to the game URL to play two crossings in sequence; the route check plays both. `?stage=long` repeats the crossing ten times, with a short step down between, for testing long stages.
- Every colour lives in `src/palette.ts` under a role name (sky top, ridge lit, conifer, stone, moss, water, hood and so on). A key is one complete look: `sunset` is the dry evening, `rain` the full shower, and the scene blends between them with the weather. Drawing code asks for a role, never a literal colour. Cached pictures (scenery tiles, cloud strips, poses) are painted once per key and crossfaded while the weather turns, so nothing is repainted while the weather changes.
- Draw terrain and vegetation in `src/scenery.ts`, structures in `src/stonework.ts`, character poses in `src/traveler.ts`, and water, particles and the passing rain shower in `src/atmosphere.ts`.
- Scenery is drawn in 256 px tiles (`src/chunks.ts`). Each layer is a list of passes: columns, which are pure functions of x (sky, ridges), and pieces, which are self-contained art with a measured extent (a tree, a bank, a bay of the aqueduct). Pieces cut from a shared random stream record where their share starts and replay it, so every tile paints the same pixels as one big picture would. Tiles are painted on demand around the camera, one more is prepared ahead each frame, and tiles out of reach are dropped. `src/spatial.ts` indexes the level along x, so drawing, splashes, collision and the demo only look at what is near the camera or the traveler.
- `src/canvas.ts` sets up the drawing surface and camera, `src/clock.ts` holds the scene clock: play time that clouds, water and motes follow, and weather time that restarts dry with every run, and `src/main.ts` draws each frame and runs the fixed-step simulation. Modules share nothing through globals; `src/main.ts` exposes only `window.mosslight` for the pixel baseline.
- The page and controls live in `index.html` and `style.css`.

## Chunk check

`npm run chunks:check` builds the game and opens the single crossing, `?stage=double` and `?stage=long` offline. Each stage is panned east and west, dry, in full rain and mid-clearing, and the 256 px tiles must give the same pixels as single full-width pictures. A second pan at running pace times each frame and records the tile pixels held. It fails when tiles differ, when the tile memory exceeds what nine layers can hold around the camera, or when the long stage's median or 95th-percentile frame time outgrows the crossing's.

## Pixel baseline

`baseline/reference/` holds captures of the current game: the opening, bridge, gap, ruins and landing, each dry, at full rain and mid-clearing, plus the idle, run, jump and climb poses. A headless browser opens the built `dist/index.html` from file with networking off, stops the frame loop, sets the scene clock, traveler and camera directly through `window.mosslight` and saves the canvas's own 480 × 270 pixels. The scenes are listed in `tools/baseline/scenes.mjs`.

- `npm install`, then `npx playwright install chromium` once.
- `npm run baseline:compare` builds the game, captures it into `baseline/current/` and reports differing pixels per capture. Differing captures get a diff image in `baseline/diff/` with changed pixels in magenta. It exits non-zero when anything differs.
- `npm run baseline:update` builds the game and replaces the references. Only run it after an intended visual change, and commit the new images with that change.
