import assert from "node:assert/strict";
import { gamePage } from "./baseline/browser.mjs";
import { launchBrowser } from "./launch-browser.mjs";

// Plays the built game offline on the chapter (three different stages), on ?stage=double, on
// ?stage=grove and ?stage=fallen (the second and third stages alone), on ?stage=mountains (the
// snowy mountains' stage) and on ?stage=city (the walled town's), stepping frames by hand. On each: the demo reaches every stage's finish, is
// carried to the next stage's start and loops to a fresh run, then keyboard play crosses again
// with a deliberate miss at the first stage's second gap (the aqueduct's water, the grove's
// pond, the fallen wood's rising brook, the mountains' frozen stream or the town's canal), which must respawn at the
// checkpoint before it. Right
// is held through every jump, stepping stones included, as the demo does.
// Weather time must run on across joins and respawns and restart with a fresh run; the hour never
// restarts. Keyboard play
// also catches the first stage's first chest-height moth with the net (X), and opens the journal
// on its page (J), which pauses play, and sweeps up the first stage's first glowworm with a low
// swing, which must not count as a moth. Catches must last through the respawn and the joins and be
// gone with the next fresh run; the jar's glowworm lasts through the respawn and is let go at the
// join. Each rare moth must keep out of reach of an unlit traveler and spiral in to a lit one. Up is held
// throughout, so ropes and handholds are climbed on the way past; Space leaps off each rope a
// little below its top. Then Space just after running off a ledge (coyote time) and just before
// landing (the jump buffer) must still jump, and later or earlier presses must not, and a tap of
// Space must hop clearly lower than a held jump. Keyboard play holds Space until each rise slows.
// The first key must start the soundtrack, whose clock then advances: the folk tune in the town and
// the music-box waltz elsewhere, with stems that follow a forced evening, night and shower.

const browser = await launchBrowser();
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
    // The mountains have one river (the frozen stream), three climbs (two crags of the cliff face
    // and the hut's ladder) and no ropes.
    const mountains = { rivers: 1, climbZones: 3, ropes: 0 };
    // The town has one river (the canal), seven climbs (a ladder and a drainpipe on the rooftops,
    // three drainpipes along the eaves, the ladder to the sexton's roof and the bell tower's
    // handholds) and no ropes.
    const city = { rivers: 1, climbZones: 7, ropes: 0 };
    for (const [query, expected] of [
        ["", { rivers: 3 + 1 + 2, climbZones: 4 + 2 + 4, ropes: 2 + 0 + 2 }],
        ["?stage=double", { rivers: 2 * crossing.rivers, climbZones: 2 * crossing.climbZones, ropes: 2 * crossing.ropes }],
        ["?stage=grove", grove],
        ["?stage=fallen", fallen],
        ["?stage=mountains", mountains],
        ["?stage=city", city]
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
            // The hour follows play time in a 200 s day, which no run restarts: after its 45 s of
            // evening, night has fallen until dawn ends.
            const { play, nightfall } = await page.evaluate(() => window.mosslight.clock);
            const day = play % 200;
            if (day > 46 && day < 199) assert.ok(nightfall > 0, "night falls with play time and runs on across a fresh run");
        };
        // The demo plays every stage and loops to a fresh run.
        for (const index of stages.keys()) {
            await reachFinish(index);
            await enter((index + 1) % stages.length);
        }
        // No audio before the first key, not even in the demo; the key that takes over starts it, and M mutes.
        const audio = () => page.evaluate(() => window.mosslight.audioState());
        assert.equal((await audio()).state, "none", "no audio before the first key");
        await page.keyboard.down("ArrowRight");
        await page.keyboard.down("ArrowUp");
        assert.notEqual((await audio()).state, "none", "the first key starts the audio");
        const { muted } = await audio();
        await page.keyboard.press("KeyM");
        assert.equal((await audio()).muted, !muted, "M toggles mute");
        await page.keyboard.press("KeyM");
        assert.equal((await audio()).muted, muted);
        // The soundtrack starts with the audio, at the next drawn frame, and its clock runs on by itself.
        const music = () => page.evaluate(() => window.mosslight.musicState());
        await page.evaluate(() => {
            let frames = 0;
            window.advanceUntil(() => ++frames > 1);
        });
        const { step } = await music();
        await page.waitForFunction(from => window.mosslight.musicState().step > from, step, { polling: 50 });
        assert.equal(await page.evaluate(() => window.mosslight.stage), 0);
        const moths = () => page.evaluate(() => window.mosslight.moths);
        const glowworms = () => page.evaluate(() => window.mosslight.glowworms);
        assert.equal(await moths(), 0, "a fresh run starts with no moths caught");
        assert.equal(await glowworms(), 0, "a fresh run starts with an empty jar");
        // Space is held until the rise slows, so each jump is the full one, and let go at the top so the
        // cape doesn't glide, as in the demo.
        const holdJump = async () => {
            await page.keyboard.down("Space");
            await page.evaluate(() => {
                window.advanceUntil(({ traveler: t }) => !t.grounded && !t.climbing);
                window.advanceUntil(({ traveler: t }) => t.vy >= 0 || t.grounded || t.climbing);
            });
            await page.keyboard.up("Space");
        };
        const leapOff = async rope => {
            await page.evaluate(
                z => window.advanceUntil(({ traveler: t }) =>
                    t.climbing && Math.abs(t.x - z.x - 1) <= 3 && t.y <= z.y + 30),
                rope
            );
            await holdJump();
        };
        // Right stays held through every jump, stepping stones included: each lands short of the
        // next jump edge.
        const land = async next => {
            const t = await page.evaluate(() => {
                window.advanceUntil(({ traveler: t }) => !t.grounded);
                window.advanceUntil(({ traveler: t }) => t.grounded || t.climbing);
                return window.mosslight.traveler;
            });
            if (next && t.grounded && t.y === next.y) {
                assert.ok(t.x < next.x - 5, `a jump lands short of the next jump edge (${t.x.toFixed(1)} < ${next.x - 5})`);
            }
        };
        for (const [index, { start, finish }] of stages.entries()) {
            const inStage = x => x > start.x && x < finish.x;
            // The stage's first moth at chest height, which the forehand reaches on the run.
            const moth = level.creatures.find(c => inStage(c.x) && level.solids.some(s =>
                c.x >= s.x && c.x <= s.x + s.width && s.y - c.y >= 12 && s.y - c.y <= 24));
            if (index === 0) assert.ok(moth, "the first stage has a moth at chest height");
            const glowworm = index === 0 ? level.glowworms.find(g => inStage(g.x)) : undefined;
            const edges = level.jumpEdges.filter(edge => inStage(edge.x));
            const stageRopes = ropes.filter(rope => inStage(rope.x));
            for (const [n, edge] of edges.entries()) {
                const before = edges[n - 1]?.x ?? -Infinity;
                // Swing when the moth is 12 to 22 px ahead: the forehand opens a few frames later,
                // with the moth inside its box ahead of the chest.
                if (index === 0 && moth.x > before && moth.x < edge.x) {
                    await page.evaluate(
                        i => window.advanceUntil(game => {
                            const at = game.creatureAt(i);
                            const t = game.traveler;
                            return t.grounded && at.x - t.x >= 12 && at.x - t.x <= 22;
                        }),
                        level.creatures.indexOf(moth)
                    );
                    await page.keyboard.press("KeyX");
                    await page.evaluate(() =>
                        window.advanceUntil(({ moths, traveler: t }) => moths > 0 || t.swingCool > 0)
                    );
                    assert.equal(await moths(), 1, "the forehand catches the moth ahead");
                    // J opens the journal on the caught species' page and pauses play; J closes it.
                    await page.keyboard.press("KeyJ");
                    assert.equal(await page.locator("#journal").isVisible(), true);
                    assert.equal(await page.locator("#journal .name").textContent(), "Dusk moth");
                    const paused = await page.evaluate(() => window.mosslight.clock.play);
                    await page.evaluate(() => {
                        let frames = 0;
                        window.advanceUntil(() => ++frames > 30);
                    });
                    assert.equal(await page.evaluate(() => window.mosslight.clock.play), paused, "the journal pauses play");
                    await page.keyboard.press("KeyJ");
                    assert.equal(await page.locator("#journal").isHidden(), true);
                }
                // Swing when the glowworm is 14 to 24 px ahead: the sweep is low, and the net comes
                // round over it.
                if (glowworm && glowworm.x > before && glowworm.x < edge.x) {
                    await page.evaluate(
                        g => window.advanceUntil(({ traveler: t }) =>
                            t.grounded && t.swingCool === 0 && t.swing === 0 && g.x - t.x >= 14 && g.x - t.x <= 24),
                        glowworm
                    );
                    const mothsBefore = await moths();
                    await page.keyboard.press("KeyX");
                    await page.evaluate(() =>
                        window.advanceUntil(({ glowworms, traveler: t }) => glowworms > 0 || t.swingCool > 0)
                    );
                    assert.equal(await glowworms(), 1, "the low sweep catches the glowworm ahead");
                    assert.equal(await moths(), mothsBefore, "a glowworm is not a moth");
                }
                for (const rope of stageRopes.filter(z => z.x > before && z.x < edge.x)) await leapOff(rope);
                const approach = () =>
                    page.evaluate(
                        x => window.advanceUntil(({ traveler: t }) => t.grounded && t.x >= x - 5),
                        edge.x
                    );
                await approach();
                // A deliberate miss at the first stage's second gap returns to the checkpoint
                // before it, and the weather carries on through the respawn. Up is let go for it:
                // the soft fall would otherwise drift onto a rope over the gap.
                if (index === 0 && n === 1) {
                    const checkpoint = level.checkpoints.findLast(p => p.x < edge.x);
                    const before = await weatherNow();
                    await page.keyboard.up("ArrowUp");
                    await page.evaluate(
                        p => window.advanceUntil(({ traveler: t }) => t.x === p.x && t.y === p.y),
                        checkpoint
                    );
                    assert.ok((await weatherNow()) > before, "a respawn keeps the weather");
                    assert.equal(await moths(), 1, "a respawn keeps the catch");
                    if (glowworm) assert.equal(await glowworms(), 1, "a respawn keeps the jar");
                    await page.keyboard.down("ArrowUp");
                    await approach();
                }
                await holdJump();
                await land(edges[n + 1]);
            }
            const last = edges.at(-1).x;
            for (const rope of stageRopes.filter(z => z.x > last)) await leapOff(rope);
            await reachFinish(index);
            await enter((index + 1) % stages.length);
            if (index + 1 < stages.length) assert.equal(await moths(), 1, "a stage join keeps the catch");
            if (index + 1 < stages.length) assert.equal(await glowworms(), 0, "a stage join lets the glowworm go");
        }
        assert.equal(await moths(), 0, "a fresh run lets the moths go");
        assert.equal(await glowworms(), 0, "a fresh run lets the glowworms go");
        assert.equal(await page.locator("#prompt").isHidden(), true);
        await page.keyboard.up("ArrowRight");
        await page.keyboard.up("ArrowUp");
        // Each rare moth shies away from a traveler just below its home with an empty jar, and
        // spirals in around their chest with a glowworm of its own stage in the jar.
        const lures = await page.evaluate(() => {
            const game = window.mosslight;
            const { level } = game;
            const stageOf = x => level.stages.findLastIndex(s => s.left <= x);
            return level.creatures.flatMap((c, i) => {
                if (c.kind !== "hawkMoth" && c.kind !== "luna") return [];
                const jar = level.glowworms.findIndex(g => stageOf(g.x) === stageOf(c.x));
                game.setTraveler({ ...game.traveler, x: c.x, y: c.y + 40, grounded: false, climbing: false });
                const reach = () => {
                    const at = game.creatureAt(i);
                    return Math.hypot(at.x - c.x, at.y - (c.y + 25));
                };
                game.setJar([]);
                const dark = reach();
                game.setJar([jar]);
                return [{ kind: c.kind, jar, dark, lit: reach() }];
            });
        });
        assert.ok(lures.length > 0, "every layout has a rare moth");
        for (const { kind, jar, dark, lit } of lures) {
            assert.ok(jar >= 0, `the ${kind}'s stage has a glowworm`);
            assert.ok(dark >= 40, `the ${kind} keeps out of reach in the dark (${dark.toFixed(1)} px)`);
            assert.ok(lit <= 18, `the jar's light draws the ${kind} in (${lit.toFixed(1)} px)`);
        }
        // Coyote time: Space 3 frames after running off a jump edge still jumps, 10 frames after
        // it is too late. The jump buffer: Space 2 frames before landing jumps on landing, 15
        // frames before is forgotten.
        const vyAfterLate = (frames, edge) =>
            page.evaluate(([frames, edge]) => {
                const game = window.mosslight;
                game.setTraveler({ ...game.traveler, x: edge.x - 2, y: edge.y, vy: 0, grounded: true, climbing: false, dashTime: 0 });
                window.advanceUntil(({ traveler: t }) => !t.grounded);
                let n = 0;
                window.advanceUntil(() => ++n > frames);
            }, [frames, edge]);
        const [edge] = level.jumpEdges;
        for (const [frames, jumps] of [[3, true], [10, false]]) {
            await page.keyboard.down("ArrowRight");
            await vyAfterLate(frames, edge);
            await page.keyboard.press("Space");
            await page.evaluate(() => { let n = 0; window.advanceUntil(() => ++n > 1); });
            await page.keyboard.up("ArrowRight");
            const { vy } = await page.evaluate(() => window.mosslight.traveler);
            assert.equal(vy < 0, jumps, `Space ${frames} frames after running off a ledge ${jumps ? "still jumps" : "is too late"}`);
        }
        // A tap (Space let go on the frame it is pressed) hops under 60 % of a held jump's height.
        const apex = hold =>
            page.evaluate(async ([start, hold]) => {
                const game = window.mosslight;
                game.setTraveler({ ...game.traveler, ...start, vy: 0, grounded: true, climbing: false, dashTime: 0 });
                window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space" }));
                if (!hold) window.dispatchEvent(new KeyboardEvent("keyup", { code: "Space" }));
                let top = start.y;
                window.advanceUntil(({ traveler: t }) => {
                    top = Math.min(top, t.y);
                    return t.vy >= 0 && !t.grounded;
                });
                window.dispatchEvent(new KeyboardEvent("keyup", { code: "Space" }));
                return start.y - top;
            }, [stages[0].start, hold]);
        const [hop, full] = [await apex(false), await apex(true)];
        assert.ok(full > 25, `a held jump rises full height (${full.toFixed(1)} px)`);
        assert.ok(hop < 0.6 * full, `a tap hops lower than a held jump (${hop.toFixed(1)} < 60 % of ${full.toFixed(1)} px)`);
        const start = stages[0].start;
        for (const [frames, jumps] of [[2, true], [15, false]]) {
            await page.evaluate(start => {
                const game = window.mosslight;
                game.setTraveler({ ...game.traveler, ...start, y: start.y - 40, vy: 0, grounded: false, climbing: false, dashTime: 0 });
            }, start);
            // Step until the traveler is the given frames from landing, found by a dry run.
            const toLanding = await page.evaluate(() => {
                const game = window.mosslight;
                const saved = { ...game.traveler };
                let n = 0;
                window.advanceUntil(({ traveler: t }) => (n++, t.grounded));
                game.setTraveler(saved);
                return n;
            });
            await page.evaluate(k => { let n = 0; window.advanceUntil(() => ++n > k); }, toLanding - frames);
            await page.keyboard.press("Space");
            const vy = await page.evaluate(() => {
                window.advanceUntil(({ traveler: t }) => t.grounded);
                let n = 0;
                window.advanceUntil(() => ++n > 1);
                return window.mosslight.traveler.vy;
            });
            assert.equal(vy < 0, jumps, `Space ${frames} frames before landing ${jumps ? "jumps on landing" : "is forgotten"}`);
        }
        // The walled town plays the folk tune and every other scene the music-box waltz. The
        // stems follow the hour and the weather, eased over a few seconds of play: night thins the
        // accompaniment under the lead, and a shower hushes the waltz's low comb and stops the
        // folk tune's tambourine.
        const stemsAt = time =>
            page.evaluate(time => {
                window.mosslight.setClock(time);
                let frames = 0;
                window.advanceUntil(() => ++frames > 300);
                return window.mosslight.musicState().stems;
            }, time);
        const evening = await stemsAt({ play: 10, weather: 30 });
        const night = await stemsAt({ play: 120, weather: 30 });
        const shower = await stemsAt({ play: 10, weather: 11 });
        const town = stages[await page.evaluate(() => window.mosslight.stage)].scene === "city";
        assert.equal((await music()).tune, town ? "logBridge" : "mothlight", "the town plays the folk tune, the rest the waltz");
        assert.ok(Object.values(evening).every(level => level > 0.99), "a dry evening plays every stem in full");
        if (town) {
            assert.ok(night.drum < 0.01 && night.tambourine < evening.tambourine, "night takes the frame drum away and softens the tambourine");
            assert.ok(night.flute > 0.5 && night.lute > 0.99 && night.drone > 0.99, "night keeps the flute, the lute and the drone");
            assert.ok(shower.tambourine < 0.1 && shower.flute > 0.99, "a shower stops the tambourine");
        } else {
            assert.ok(night.boxLow < 0.6 && night.bass < evening.bass, "night thins the low comb and the bass");
            assert.ok(night.box > 0.5 && night.pad > 0.99, "night keeps the music box and the pad");
            assert.ok(shower.boxLow < 0.7 && shower.box > 0.99, "a shower hushes the low comb");
        }
        console.log(
            `${query || "chapter"}: ${stages.length} stage(s), demo loop and keyboard reached every finish at ` +
                stages.map(stage => stage.finish.x).join(", ")
        );
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
