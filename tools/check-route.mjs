import assert from "node:assert/strict";
import { chromium } from "playwright";
import { gamePage } from "./baseline/browser.mjs";

// Plays the built game offline on the chapter (three different stages), on ?stage=double, and on
// ?stage=grove and ?stage=fallen (the second and third stages alone), stepping frames by hand. On each: the demo reaches every stage's finish, is
// carried to the next stage's start and loops to a fresh run, then keyboard play crosses again
// with a deliberate miss at the first stage's second gap (the aqueduct's water, the grove's
// pond or the fallen wood's rising brook), which must respawn at the checkpoint before it.
// Weather time must run on across joins and respawns and restart with a fresh run. Up is held
// throughout, so ropes and handholds are climbed on the way past; Space leaps off each rope near
// its top.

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
    // The first stage has three rivers, two ropes and two handholds; ?stage=double is two copies.
    // The grove has one river (the pond), two climbs (the hollow stump and the terrace) and no
    // ropes. The third stage has two rivers (the rising brook and the aqueduct's), the aqueduct's
    // two ropes and two handholds (the ruined tower's plinth, then the tower).
    const crossing = { rivers: 3, climbZones: 4, ropes: 2 };
    const grove = { rivers: 1, climbZones: 2, ropes: 0 };
    const fallen = { rivers: 2, climbZones: 4, ropes: 2 };
    for (const [query, expected] of [
        ["", { rivers: 3 + 1 + 2, climbZones: 4 + 2 + 4, ropes: 2 + 0 + 2 }],
        ["?stage=double", { rivers: 2 * crossing.rivers, climbZones: 2 * crossing.climbZones, ropes: 2 * crossing.ropes }],
        ["?stage=grove", grove],
        ["?stage=fallen", fallen]
    ]) {
        await page.goto(gamePage + query);
        const level = await page.evaluate(() => window.mosslight.level);
        assert.equal(level.rivers.length, expected.rivers);
        assert.equal(level.climbZones.length, expected.climbZones);
        const ropes = level.climbZones.filter(zone => !zone.ledge);
        assert.equal(ropes.length, expected.ropes);
        const stages = level.stages;
        const weatherNow = () => page.evaluate(() => window.mosslight.clock.weather);
        const reachFinish = index =>
            page.evaluate(
                ([index, finish]) =>
                    window.advanceUntil(
                        ({ stage, traveler: t }) => stage === index && t.grounded && t.x >= finish.x
                    ),
                [index, stages[index].finish]
            );
        // A stage is entered at its start, behind the fade; the weather runs on unless it is a fresh run.
        const enter = async index => {
            const before = await weatherNow();
            await page.evaluate(
                ([index, start]) =>
                    window.advanceUntil(
                        ({ stage, traveler: t }) => stage === index && t.x === start.x && t.y === start.y
                    ),
                [index, stages[index].start]
            );
            const after = await weatherNow();
            if (index === 0) assert.ok(after < 1, "a fresh run restarts the weather");
            else assert.ok(after > before, "the weather runs on across a join");
        };
        // The demo plays every stage and loops to a fresh run.
        for (const index of stages.keys()) {
            await reachFinish(index);
            await enter((index + 1) % stages.length);
        }
        await page.keyboard.down("ArrowRight");
        await page.keyboard.down("ArrowUp");
        assert.equal(await page.evaluate(() => window.mosslight.stage), 0);
        const leapOff = async rope => {
            await page.evaluate(
                z => window.advanceUntil(({ traveler: t }) =>
                    t.climbing && Math.abs(t.x - z.x - 1) <= 3 && t.y <= z.y + 12),
                rope
            );
            await page.keyboard.press("Space");
        };
        for (const [index, { start, finish }] of stages.entries()) {
            const inStage = x => x > start.x && x < finish.x;
            const edges = level.jumpEdges.filter(edge => inStage(edge.x));
            const stageRopes = ropes.filter(rope => inStage(rope.x));
            for (const [n, edge] of edges.entries()) {
                const before = edges[n - 1]?.x ?? -Infinity;
                for (const rope of stageRopes.filter(z => z.x > before && z.x < edge.x)) await leapOff(rope);
                const approach = () =>
                    page.evaluate(
                        x => window.advanceUntil(({ traveler: t }) => t.grounded && t.x >= x - 5),
                        edge.x
                    );
                await approach();
                // A deliberate miss at the first stage's second gap returns to the checkpoint
                // before it, and the weather carries on through the respawn.
                if (index === 0 && n === 1) {
                    const checkpoint = level.checkpoints.findLast(p => p.x < edge.x);
                    const before = await weatherNow();
                    await page.evaluate(
                        p => window.advanceUntil(({ traveler: t }) => t.x === p.x && t.y === p.y),
                        checkpoint
                    );
                    assert.ok((await weatherNow()) > before, "a respawn keeps the weather");
                    await approach();
                }
                await page.keyboard.press("Space");
            }
            const last = edges.at(-1).x;
            for (const rope of stageRopes.filter(z => z.x > last)) await leapOff(rope);
            await reachFinish(index);
            await enter((index + 1) % stages.length);
        }
        assert.equal(await page.locator("#prompt").isHidden(), true);
        await page.keyboard.up("ArrowRight");
        await page.keyboard.up("ArrowUp");
        console.log(
            `${query || "chapter"}: ${stages.length} stage(s), demo loop and keyboard reached every finish at ` +
                stages.map(stage => stage.finish.x).join(", ")
        );
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
