import assert from "node:assert/strict";
import { chromium } from "playwright";
import { gamePage } from "./baseline/browser.mjs";

// Plays the built game offline on the single crossing and on ?stage=double, stepping frames by
// hand. On each: the demo reaches the finish and loops, then keyboard play crosses again with a
// deliberate miss at the second gap, which must respawn at the second checkpoint.

const browser = await chromium.launch();
try {
    const page = await browser.newPage({ offline: true });
    const errors = [];
    page.on("pageerror", error => errors.push(error));
    await page.addInitScript(() => {
        let nextFrame;
        let now = 0;
        window.requestAnimationFrame = callback => {
            nextFrame = callback;
            return 1;
        };
        window.advanceUntil = condition => {
            for (let frame = 0; frame < 1800; frame++) {
                if (condition(window.mosslight)) return;
                now += 1000 / 60;
                nextFrame(now);
            }
            throw new Error("Route stalled at " + JSON.stringify(window.mosslight.traveler));
        };
    });
    for (const copies of [1, 2]) {
        await page.goto(gamePage + (copies === 2 ? "?stage=double" : ""));
        const level = await page.evaluate(() => window.mosslight.level);
        assert.equal(level.rivers.length, copies);
        assert.equal(level.climbZones.length, copies);
        const reachFinish = () =>
            page.evaluate(() =>
                window.advanceUntil(
                    ({ traveler: t, level: l }) => t.grounded && t.x >= l.finish.x && t.y === l.finish.y
                )
            );
        await reachFinish();
        await page.evaluate(() =>
            window.advanceUntil(({ traveler, level }) => traveler.x === level.checkpoints[0].x)
        );
        await page.keyboard.down("ArrowRight");
        await page.keyboard.down("ArrowUp");
        for (const [index, edge] of level.jumpEdges.entries()) {
            const approach = () =>
                page.evaluate(
                    x => window.advanceUntil(({ traveler: t }) => t.grounded && t.x >= x - 5),
                    edge.x
                );
            await approach();
            if (index === 1) {
                const checkpoint = level.checkpoints[1];
                await page.evaluate(
                    p => window.advanceUntil(({ traveler: t }) => t.x === p.x && t.y === p.y),
                    checkpoint
                );
                await approach();
            }
            await page.keyboard.press("Space");
        }
        await reachFinish();
        assert.equal(await page.locator("#prompt").isHidden(), true);
        await page.keyboard.up("ArrowRight");
        await page.keyboard.up("ArrowUp");
        console.log(copies + " crossing(s): demo loop and keyboard reached landing at " + level.finish.x);
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
