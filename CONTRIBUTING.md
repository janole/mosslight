# Contributing to Mosslight

## Documentation media

`pnpm run media` builds the game and captures the media for the docs into `docs/media/`:

- `bridge.png`, `meadow.png`, `falls.png`, `hut.png`, `market.png`, `night-rain.png` - posed
  stills, the 480 × 270 canvas scaled 3× by whole pixels (1440 × 810).
- `journal.png` - the moth journal open over a paused run of the demo.
- `hero.avif` - an 8 s silent loop of the demo at 960 × 540, through the aqueduct in the shower.
- `gameplay.mp4` - the demo's first 50 s at 960 × 540 with the game's sound. Git ignores it:
  upload it to GitHub by hand.

The script steps the game's own frame loop one 60 Hz step at a time, so every run gives the same
frames on any machine. The clip's sound is recorded in a second run in real time. Add `stills`,
`hero` or `gameplay` to capture one part. The picks (places, hours, weather and clip times) are
at the top of `tools/capture-media.mjs`.

It needs `ffmpeg` with `libx264` and `libsvtav1`, and Chromium for Playwright
(`pnpm exec playwright install chromium`). Like the browser checks, it is run by hand and is not
part of `pnpm run ok`. It takes about five minutes.
