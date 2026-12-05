import assert from "node:assert/strict";
import { openGame } from "./baseline/browser.mjs";

// Checks the chunked scenery on the built game, on the chapter, ?stage=double, the
// six-stage ?stage=long, ?stage=grove, the newer forest segments, ?stage=mountains and ?stage=city:
// - Seams: a full pan east then west, dry, in full rain and mid-clearing, and mid-clearing again
//   between dusk and night, must give the same pixels in 256 px tiles as with each layer painted
//   as one picture.
// - Cost: a second pan at running pace times each frame (drawing plus preparing the next tile)
//   and tracks the tile pixels held, then a pan mid-shower between dusk and night tracks them where
//   tiles hold the most. Neither may grow with the stage's length.

const tileWidth = 256;
const results = [];
for (const stage of ["", "double", "long", "grove", "mountains", "city"]) {
    const { browser, page } = await openGame(stage ? "?stage=" + stage : "");
    try {
        const outcome = await page.evaluate(
            ({ tileWidth }) => {
                const game = window.mosslight;
                const { camera, canvas, level } = game;
                const g = canvas.getContext("2d");
                const end = level.width - canvas.width;
                const hash = () => {
                    const pixels = new Uint32Array(
                        g.getImageData(0, 0, canvas.width, canvas.height).data.buffer
                    );
                    let h = 2166136261;
                    for (const p of pixels) h = Math.imul(h ^ p, 16777619) >>> 0;
                    return h;
                };
                const pan = step => {
                    const stops = [];
                    for (let x = 0; x < end; x += step) stops.push(x);
                    stops.push(end);
                    return [...stops, ...stops.slice(0, -1).reverse()];
                };
                game.setDemonstrating(false);
                game.setTraveler({ ...game.traveler, x: 74, y: 180 });

                // Cost, at about running pace (110 px/s, under 2 px a frame), dry.
                // Timed first, before the seam pass reads pixels back: repeated reads change how the
                // browser backs the canvas and skew later timings.
                game.setClock({ play: 0, weather: 0 });
                // The first frame paints every tile in view at once, like the opening frame.
                game.setTileWidth(tileWidth);
                camera.x = 0;
                let start = performance.now();
                game.draw();
                const cold = performance.now() - start;
                const frames = [];
                const slow = [];
                let pixels = 0;
                for (const x of pan(2)) {
                    camera.x = x;
                    start = performance.now();
                    game.draw();
                    game.prepareTiles();
                    frames.push(performance.now() - start);
                    if (frames.at(-1) > 10) slow.push([x, frames.at(-1)]);
                    pixels = Math.max(pixels, game.tileStats().pixels);
                }
                // The most a tile holds: mid-clearing between dusk and night, both hours in both
                // weathers, plus the next hour's shower blend. Untimed, so it pans in 16 px steps:
                // the most held matches the 2 px pan on every stage at an eighth of the frames.
                game.setClock({ play: 20, weather: 20, nightfall: 0.75 });
                let turning = 0;
                for (const x of pan(16)) {
                    camera.x = x;
                    game.draw();
                    game.prepareTiles();
                    turning = Math.max(turning, game.tileStats().pixels);
                }
                const heap = performance.memory?.usedJSHeapSize ?? 0;
                // Seams. A long stage is sampled more sparsely to keep the single-picture pass short.
                const seamStops = pan(level.width > 3000 ? 263 : 29);
                const mismatches = [];
                for (const [time, nightfall] of [[0, 0], [13, 0], [20, 0], [20, 0.75]]) {
                    game.setClock({ play: time, weather: time, nightfall });
                    const tiled = [];
                    game.setTileWidth(tileWidth);
                    for (const x of seamStops) {
                        camera.x = x;
                        game.draw();
                        tiled.push(hash());
                    }
                    // Wider than any layer: every layer becomes one picture, as before chunking.
                    game.setTileWidth(1 << 15);
                    seamStops.forEach((x, i) => {
                        camera.x = x;
                        game.draw();
                        if (hash() !== tiled[i]) mismatches.push({ time, nightfall, x });
                    });
                }
                // What one picture per layer, as before chunking, holds.
                const whole = game.tileStats().pixels;
                game.setTileWidth(tileWidth);

                frames.sort((a, b) => a - b);
                const at = q => frames[Math.min(frames.length - 1, Math.floor(q * frames.length))];
                return {
                    width: level.width,
                    seamStops: seamStops.length * 3,
                    mismatches,
                    frames: frames.length,
                    cold,
                    median: at(0.5),
                    p95: at(0.95),
                    p99: at(0.99),
                    max: frames.at(-1),
                    tilePixels: pixels,
                    turningPixels: turning,
                    whole,
                    slow,
                    heap
                };
            },
            { tileWidth }
        );
        results.push({ stage: stage || "chapter", ...outcome });
    } finally {
        await browser.close();
    }
}

const ms = v => v.toFixed(2).padStart(6) + " ms";
for (const r of results) {
    console.log(
        `${r.stage.padEnd(9)} ${String(r.width).padStart(6)} px wide · seams ${r.mismatches.length ? "DIFFER" : "identical"} ` +
            `at ${r.seamStops} stops · ${r.frames} frames: median ${ms(r.median)}, p95 ${ms(r.p95)}, ` +
            `p99 ${ms(r.p99)}, max ${ms(r.max)} (first ${ms(r.cold)}) · tiles hold ${(r.tilePixels / 1e6).toFixed(2)} Mpx ` +
            `(one picture per layer: ${(r.whole / 1e6).toFixed(2)} Mpx; mid-shower at dusk-night ${(r.turningPixels / 1e6).toFixed(2)} Mpx) · ` +
            `heap ${(r.heap / 1e6).toFixed(1)} MB`
    );
    // Headless Chromium flushes its canvas work about once per 1000 px panned, at the same
    // spots as before chunking (one ~45 ms frame at x=430 on the opening crossing either way).
    console.log(
        `  ${r.slow.length} frames over 10 ms (${(r.slow.length / (r.width / 1000)).toFixed(1)} per 1000 px of stage)`
    );
    if (r.mismatches.length) console.log("  differing stops:", JSON.stringify(r.mismatches.slice(0, 10)));
}

for (const r of results)
    assert.equal(r.mismatches.length, 0, `${r.stage}: tiles differ from single pictures`);
// What a pan can keep at once: nine layers, each holding the tiles in view and one either side,
// in two palette keys; while the hour turns in a shower, in four keys and a blend.
const tile = 9 * 5 * tileWidth * 270;
for (const r of results) assert.ok(r.tilePixels <= tile * 2, `${r.stage}: tiles hold ${r.tilePixels} px`);
for (const r of results) assert.ok(r.turningPixels <= tile * 5, `${r.stage}: tiles hold ${r.turningPixels} px while the hour turns`);
// Frame time must not grow with the level: the long chapter's typical frames stay with the chapter's.
const [chapter, , long] = results;
assert.ok(long.median <= chapter.median * 2 + 0.5, "median frame time grew with the stage");
assert.ok(long.p95 <= chapter.p95 * 2 + 0.5, "p95 frame time grew with the stage");
