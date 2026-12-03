import assert from "node:assert/strict";
import { chromium } from "playwright";
import { gamePage } from "./baseline/browser.mjs";

// Plays the built game offline on the full stage and on ?stage=double, stepping frames by hand.
// On each: the demo reaches the finish and loops, then keyboard play crosses again with a
// deliberate miss at the second gap (the aqueduct's water), which must respawn at the checkpoint
// before it. Up is held throughout, so ropes and handholds are climbed on the way past; Space
// leaps off each rope near its top.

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
            for (let frame = 0; frame < 3600; frame++) {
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
        assert.equal(level.rivers.length, 3 * copies);
        assert.equal(level.climbZones.length, 4 * copies);
        const ropes = level.climbZones.filter(zone => !zone.ledge);
        assert.equal(ropes.length, 2 * copies);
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
        const leapOff = async rope => {
            await page.evaluate(
                z => window.advanceUntil(({ traveler: t }) =>
                    t.climbing && Math.abs(t.x - z.x - 1) <= 3 && t.y <= z.y + 12),
                rope
            );
            await page.keyboard.press("Space");
        };
        for (const [index, edge] of level.jumpEdges.entries()) {
            const before = level.jumpEdges[index - 1]?.x ?? -Infinity;
            for (const rope of ropes.filter(z => z.x > before && z.x < edge.x)) await leapOff(rope);
            const approach = () =>
                page.evaluate(
                    x => window.advanceUntil(({ traveler: t }) => t.grounded && t.x >= x - 5),
                    edge.x
                );
            await approach();
            if (index === 1) {
                const checkpoint = level.checkpoints.findLast(p => p.x < edge.x);
                await page.evaluate(
                    p => window.advanceUntil(({ traveler: t }) => t.x === p.x && t.y === p.y),
                    checkpoint
                );
                await approach();
            }
            await page.keyboard.press("Space");
        }
        const last = level.jumpEdges.at(-1).x;
        for (const rope of ropes.filter(z => z.x > last)) await leapOff(rope);
        await reachFinish();
        assert.equal(await page.locator("#prompt").isHidden(), true);
        await page.keyboard.up("ArrowRight");
        await page.keyboard.up("ArrowUp");
        console.log(copies + " stage(s): demo loop and keyboard reached the finish at " + level.finish.x);
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
