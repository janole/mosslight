# Contributing to Mosslight

Contributions are welcome: bug reports, ideas and pull requests. This file takes you from a fresh
clone to a change merged on `main`.

## Setup

You need Node 22 or newer and [pnpm](https://pnpm.io). The pnpm version is pinned in
`package.json`, and Corepack picks it up:

```bash
git clone https://github.com/janole/mosslight.git
cd mosslight
corepack enable
pnpm install
pnpm run ok
```

A green `pnpm run ok` means your setup works. For the docs media, install Chromium once:

```bash
pnpm exec playwright install chromium
```

`pnpm run dev` starts a dev server; open the address it prints, and saving a file reloads the page.
`pnpm run build` writes the whole game to one self-contained `dist/index.html` that opens from a
file with networking off: browsers refuse module scripts opened from a file, so the build inlines
every script and the stylesheet into that page. The root `index.html` is only the source page and
runs through Vite. `dist/` isn't committed: every push to `main` builds it and publishes it to
GitHub Pages.

## Scripts

| Script | What it does |
| --- | --- |
| `dev` | Dev server with reload on save. |
| `build` | Builds the single-file game into `dist/index.html`. |
| `preview` | Serves the built `dist/` locally. |
| `ok` | The quality gate: build, type check, lint with fixes. Run it before every PR. |
| `qa` | Same as `ok`, but lint doesn't fix anything. CI runs it as `qa:ci`. |
| `typecheck`, `lint`, `lint:fix` | One step of the gate on its own. |
| `route:check` | Plays the chapter and each stage alone offline: the demo through every stage and its loop, then keyboard play with a deliberate miss, jumps, ropes, a catch, the journal, a glowworm, rare moths, weather across joins and respawns, and the soundtrack. |
| `chunks:check` | Pans every stage in dry weather, rain and the clearing, at evening and between dusk and night: the 256 px scenery tiles must paint the same pixels as whole pictures, and frame time and tile memory must not grow with the stage's length. |
| `canvases:check` | Runs, jumps and falls through both hours and weathers: playing must make no new canvases once the scene in view is painted. |
| `test:browser` | The three browser checks in a row. Like each of them, it runs only in CI. |
| `media` | Documentation media, see below. |
| `baseline:compare`, `baseline:update` | The pixel baseline, parked (see below). |

Each check's header comment in `tools/` lists exactly what it fails on.

## Checks

`pnpm run ok` runs no browser, so it's quick and safe to run on every change. It is the build, the
type check (`tsc` in strict mode with `noUncheckedIndexedAccess`) and ESLint with typescript-eslint's
strict type-checked rules and the house formatting.

The browser checks open the built game in headless Chromium, which draws on the CPU and takes every
core for minutes. So they run only in CI, on every pull request, and refuse to start anywhere else:

- `route:check`: movement, jumps, the level's geometry, the demo, creatures, the catch, joins and
  audio.
- `chunks:check`: scenery tiles, layers and how pictures are cached.
- `canvases:check`: what is painted or cached per frame.

If you work on a check itself, try it in your pull request's CI run.

CI runs two jobs side by side on every pull request and every push to `main`: `qa` (`qa:ci`) and
`browser` (`test:browser`, all three browser checks). To see your change, open the built
`dist/index.html` in your normal browser: the checks don't judge pixels. `window.mosslight` in the
console has the hooks the checks use, to move the traveler or set the hour and the weather.

### Test stages

Besides the chapter and the `?stage=` links for each stage, two layouts exist only for testing:

- `?stage=double` - one stage made of two copies of the first, for joins, checkpoints and the demo.
- `?stage=long` - a chapter of six copies of the first stage, for chunked drawing on a long level.

Add them to the URL of the dev server or the built `dist/index.html`.

### Pixel baseline (parked)

`baseline:compare` captures fixed scenes from the built game and diffs them against
`baseline/reference/`; `baseline:update` rewrites the references. It is parked until after a real
release: nothing is released yet and the look changes with nearly every change. Don't run or update
it for now; like the checks, both scripts refuse to start outside CI. The scenes are listed in `tools/baseline/scenes.mjs`.

## Code style

- TypeScript in strict mode, ESLint with the house formatting: Allman braces, 4-space indent,
  double quotes, semicolons, trailing commas on multiline, sorted single-line imports and separate
  type imports. `pnpm run ok` fixes most of it for you.
- Keep the explicit `.ts` import paths.
- Small, explicit modules and functions, no speculative abstractions. Don't restyle code your change
  doesn't need, and leave no dead code.
- A one-line JSDoc on every export. Comments explain intent the code can't show.
- No game engine and no runtime dependencies. Art, font and music are made in code: no image or
  font files in the game, and no network requests. The 480 × 270 canvas and the keyboard controls
  stay.
- Drawing asks the palette for a role, never a literal colour. Modules share nothing through
  globals; `window.mosslight` exists only for the scripts in `tools/` and for looking at the
  built game by hand.

`docs/ARCHITECTURE.md` has the module map and the invariants.

## Pull requests

1. Branch from a fresh `origin/main`, with a prefix: `feat/…`, `fix/…`, `refactor/…`, `chore/…` or
   `docs/…`. One branch per change.
2. Make the change, check it in the built game and run `pnpm run ok`.
3. Update the docs it touches: a control gets a row in the README's controls table, a command or
   check goes here, a new module gets its line in `docs/ARCHITECTURE.md`, and a new stage, scene,
   moth or glowworm rule goes in `docs/STAGES.md`.
4. Open a pull request against `main` and fill in the template. Name what the change covers in the
   title, and say what you looked at in the game.
5. Pull requests are squash-merged, so the title and body become the commit on `main`. If your
   branch falls behind, merge `main` into it rather than rebasing.

Keep pure reformatting in a pull request of its own.

## Documentation media

`pnpm run media` builds the game and captures the media for the docs into `docs/media/`:

- `bridge.png`, `meadow.png`, `falls.png`, `hut.png`, `market.png`, `night-rain.png` - posed
  stills, the 480 × 270 canvas scaled 3× by whole pixels (1440 × 810).
- `journal.png` - the moth journal open over a paused run of the demo.
- `hero.avif` - an 8 s silent loop of the demo at 960 × 540, through the aqueduct in the shower.
- `gameplay.mp4` - the demo's first 50 s at 960 × 540 with the game's sound. Git ignores it:
  upload it to GitHub by hand (drop it into a PR or issue comment) and link the URL GitHub gives
  it.

The script steps the game's own frame loop one 60 Hz step at a time, so every run gives the same
frames on any machine. The clip's sound is recorded in a second run in real time. Add `stills`,
`hero` or `gameplay` to capture one part. The picks (places, hours, weather and clip times) are
at the top of `tools/capture-media.mjs`.

It needs `ffmpeg` with `libx264` and `libsvtav1`, and Chromium for Playwright, which it opens
in a visible window: leave that window alone until it closes. The script is run by hand, on your
machine, and is not part of `pnpm run ok`. It takes about five minutes.

`docs/media/` is documentation, not game art: nothing in `src/` or `index.html` imports it, so it
never reaches `dist/index.html`.

## License

Mosslight is under the [Functional Source License, Version 1.1, ALv2 Future License](LICENSE)
(FSL-1.1-ALv2). You can read, run, change and share the code for any purpose except building a
competing product. It isn't OSI open source yet: each release becomes available under Apache 2.0
two years after it is published.
