import assert from "node:assert/strict";
import { openGame } from "./baseline/browser.mjs";

// Checks that playing makes no new canvases once the scene in view is painted. The traveler runs,
// jumps and falls with the cape flowing, which makes nearly every frame a new pose, dry at evening,
// and mid-clearing while the hour turns between dusk and night (both hours, both weathers). The
// camera holds still, so no scenery tile is due. Canvases the page keeps making pile up in the
// browser's graphics memory faster than it lets go of them; a long run then exhausts it and the
// scenery comes out blank.

const { browser, page } = await openGame();
try {
    const phases = await page.evaluate(() => {
        const game = window.mosslight;
        game.setDemonstrating(false);
        game.camera.x = 0;
        let made = 0;
        const create = document.createElement.bind(document);
        document.createElement = (tag, options) => {
            if (String(tag).toLowerCase() === "canvas") made++;
            return create(tag, options);
        };
        const results = [];
        for (const [name, clock] of [
            ["evening, dry", { play: 0, weather: 0, nightfall: 0 }],
            ["dusk to night, clearing", { play: 20, weather: 20, nightfall: 0.75 }]
        ]) {
            game.setClock(clock);
            game.setTraveler({ ...game.traveler, x: 74, y: 180, vy: 0, grounded: true, climbing: false,
                walking: true, stride: 0, facing: 1, swing: 0, netHold: 0, airTime: 0 });
            const t = game.traveler;
            const frame = i => {
                // Runs for a second and a half, then leaps and falls back over the next.
                const air = i % 180 >= 90;
                t.grounded = !air;
                t.walking = !air;
                t.vy = air ? -160 + ((i % 90) / 90) * 300 : 0;
                t.airTime = air ? (i % 90) / 60 : 0;
                t.stride += 1.8;
                t.x = 74 + (i % 40);
                game.setClock({ play: clock.play + i / 60 });
                game.draw();
            };
            // Warm up: paints the tiles in view and anything else the scene makes once.
            for (let i = 0; i < 60; i++) frame(i);
            made = 0;
            for (let i = 60; i < 660; i++) frame(i);
            results.push({ name, frames: 600, made });
        }
        return results;
    });
    for (const p of phases) console.log(`${p.name.padEnd(24)} ${p.frames} frames · ${p.made} canvases made`);
    for (const p of phases) assert.equal(p.made, 0, `${p.name}: playing made ${p.made} canvases`);
} finally {
    await browser.close();
}
