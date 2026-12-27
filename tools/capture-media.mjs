// Captures the documentation media into docs/media/ from the built game: `pnpm run media`, by hand.
// `node tools/capture-media.mjs stills`, `... hero` or `... gameplay` picks one part (all by default).
//
// - <name>.png: posed stills, the 480 × 270 canvas scaled 3× by whole pixels (1440 × 810), posed
//   the way the parked pixel baseline poses its places (tools/baseline/scenes.mjs), plus the moth
//   journal open over a paused run.
// - hero.avif: a silent looping clip of the demo at 960 × 540 (2×). Animated AVIF rather than GIF
//   (256 colours band the sky and the rain) or WebP (several times the size).
// - gameplay.mp4: the demo's first ~50 s at 2× with the game's own sound: the first stage, a
//   shower, catches, and the join into the second stage under its card. Git ignores it: it is
//   uploaded to GitHub by hand.
//
// The game's frame loop is driven here one fixed 60 Hz step at a time (requestAnimationFrame is
// taken over), so every run gives the same frames whatever the machine's speed. The
// clip's sound comes from a second run in real time whose steps follow the audio clock, so the
// sound lines up with the stepped frames. Needs ffmpeg with libx264 and libsvtav1 on the PATH.
import { execFileSync, spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { gamePage } from "./baseline/browser.mjs";
import { nightfalls, places, weathers } from "./baseline/scenes.mjs";

const out = fileURLToPath(new URL("../docs/media/", import.meta.url));
const parts = process.argv.slice(2);
const wanted = part => parts.length === 0 || parts.includes(part);
const fps = 60;
const view = { width: 480, height: 270 };

const standing = { vy: 0, grounded: true, climbing: false, dashTime: 0, landingTime: 0, walking: false, stride: 0,
    idleTime: 0.6, facing: 1, swing: 0, stroke: "forehand", netHold: 0, swingCool: 0, airTime: 0 };

// One still per stage that tells it apart, plus a night shower. `time` is the scene clock (play and
// weather seconds: see weathers in tools/baseline/scenes.mjs), `nightfall` the hour.
const stills = {
    bridge: { place: "bridge", time: weathers.dry, nightfall: nightfalls.sinking },
    meadow: { place: "meadow", time: 3, nightfall: nightfalls.dusk },
    falls: { place: "falls", time: weathers.dry, nightfall: 0 },
    hut: { place: "hut", time: weathers.rain, nightfall: nightfalls.dusk },
    market: { place: "market", time: weathers.dry, nightfall: nightfalls.dusk },
    "night-rain": { place: "aqueduct", time: weathers.rain, nightfall: nightfalls.night },
};

// The journal shot: the demo plays this long (into the third stage, still in the evening), then J
// opens the journal and it turns to this page (the hawk moth, a rare one).
const journal = { seconds: 56, page: 3 };

// The hero loop: the demo from `start` seconds after load for `seconds`, through the first stage's
// aqueduct in the shower. The last `blend` seconds fade over the first, so the loop has no hard cut.
// `crf` is the AV1 quality: lower is better and bigger.
const hero = { start: 9.5, seconds: 8, blend: 0.6, crf: 30 };

// The gameplay clip: the demo from load for this long, with the HUD and the stage cards.
const gameplay = { seconds: 50 };

function ffmpeg(args)
{
    // SVT_LOG=1 keeps the AV1 encoder's banner quiet, errors only.
    execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: "inherit", env: { ...process.env, SVT_LOG: "1" } });
}

// An ffmpeg that reads PNG frames from its stdin; `write` feeds one, `done` waits for the encode.
function encoder(args)
{
    const child = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(fps), "-i", "-", ...args],
        { stdio: ["pipe", "inherit", "inherit"], env: { ...process.env, SVT_LOG: "1" } });
    const exited = new Promise((resolve, reject) =>
    {
        child.on("error", reject);
        child.on("close", code => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${String(code)}`))));
    });
    return {
        write: frame => new Promise(resolve => { if (child.stdin.write(frame)) {resolve();} else {child.stdin.once("drain", resolve);} }),
        done: () => { child.stdin.end(); return exited; },
    };
}

// Opens the built game with networking off, at `scale` × the canvas. The game's frame callback is
// kept as `window.gameFrame` instead of running, `window.advance(ms)` steps it on, and a tap on the
// speakers (`window.speakerTap`) lets the sound be recorded. The prompt and the controls bar are
// hidden; `bare` hides the HUD and the stage card too.
async function openGame(browser, { query = "", scale, bare = false })
{
    const context = await browser.newContext({ offline: true, viewport: { width: view.width * scale, height: view.height * scale }, deviceScaleFactor: 1 });
    await context.route(url => !url.href.startsWith("file:"), route => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error));
    await page.addInitScript(() =>
    {
        window.requestAnimationFrame = callback => { window.gameFrame = callback; return 1; };
        window.cancelAnimationFrame = () => {};
        // Frames go at most 100 ms apart, the most the game's loop takes in one frame.
        let now = null;
        window.advance = ms =>
        {
            if (now === null)
            {
                now = 0;
                window.gameFrame(now);
            }
            const end = now + ms;
            while (now < end - 1e-6)
            {
                now = Math.min(end, now + 100);
                window.gameFrame(now);
            }
        };
        const connect = AudioNode.prototype.connect;
        AudioNode.prototype.connect = function (target, ...rest)
        {
            if (target instanceof AudioDestinationNode)
            {
                window.speakerTap ??= this.context.createMediaStreamDestination();
                connect.call(this, window.speakerTap);
            }
            return connect.call(this, target, ...rest);
        };
    });
    await page.goto(gamePage + query);
    await page.waitForFunction(() => typeof window.mosslight?.draw === "function" && typeof window.gameFrame === "function");
    await page.addStyleTag({ content: `.instructions, .controls { display: none !important; }${bare ? " .hud, .card { display: none !important; }" : ""}` });
    if (errors.length) {throw errors[0];}
    return { page, errors, close: () => context.close() };
}

const scene = page => page.locator(".scene");

async function captureStills(browser)
{
    for (const [name, still] of Object.entries(stills))
    {
        const { query = "", camera, traveler } = places[still.place];
        const game = await openGame(browser, { query, scale: 3, bare: true });
        try
        {
            await game.page.evaluate(({ still, camera, traveler }) =>
            {
                const g = window.mosslight;
                g.setClock({ play: still.time, weather: still.time, nightfall: still.nightfall });
                g.setDemonstrating(false);
                g.setJar([]);
                g.setTraveler({ ...g.traveler, ...traveler });
                g.camera.x = camera;
                g.camera.y = 0;
                // Tiles are cached a frame at a time; draw until they are all in.
                for (let i = 0; i < 8; i++) {g.prepareTiles();}
                g.draw();
            }, { still, camera, traveler: { ...standing, ...traveler } });
            await scene(game.page).screenshot({ path: `${out}${name}.png` });
            console.log(`captured ${name}.png`);
        }
        finally
        {
            await game.close();
        }
    }
    // The journal over a paused run; the HUD stays, as in play.
    const game = await openGame(browser, { scale: 3 });
    try
    {
        await game.page.evaluate(ms => window.advance(ms), journal.seconds * 1000);
        await game.page.keyboard.press("KeyJ");
        for (let page = 1; page < journal.page; page++) {await game.page.keyboard.press("ArrowRight");}
        await game.page.evaluate(() => window.advance(1000 / 60));
        await scene(game.page).screenshot({ path: `${out}journal.png` });
        console.log("captured journal.png");
    }
    finally
    {
        await game.close();
    }
}

async function captureHero(browser)
{
    const game = await openGame(browser, { scale: 2, bare: true });
    const work = await mkdtemp(join(tmpdir(), "mosslight-hero-"));
    try
    {
        await game.page.evaluate(ms => window.advance(ms), hero.start * 1000);
        const total = Math.round((hero.seconds + hero.blend) * fps);
        for (let frame = 0; frame < total; frame++)
        {
            await game.page.evaluate(ms => window.advance(ms), 1000 / fps);
            await scene(game.page).screenshot({ path: join(work, `${String(frame).padStart(4, "0")}.png`) });
        }
        // The tail fades over the head; the loop is that blend, then the frames after the head.
        const blend = Math.round(hero.blend * fps);
        const body = total - blend;
        ffmpeg([
            "-framerate", String(fps), "-i", join(work, "%04d.png"),
            "-filter_complex",
            `[0]split[a][b];[a]trim=end_frame=${String(blend)},setpts=PTS-STARTPTS[head];` +
            `[b]trim=start_frame=${String(blend)},setpts=PTS-STARTPTS,split[c][d];` +
            `[c]trim=end_frame=${String(body - blend)},setpts=PTS-STARTPTS[rest];` +
            `[d]trim=start_frame=${String(body - blend)},setpts=PTS-STARTPTS[tail];` +
            `[tail][head]xfade=transition=fade:duration=${String(hero.blend)}:offset=0[joined];` +
            "[joined][rest]concat=n=2:v=1[v]",
            "-map", "[v]", "-c:v", "libsvtav1", "-crf", String(hero.crf), "-preset", "4", "-pix_fmt", "yuv420p",
            "-f", "avif", "-loop", "0", `${out}hero.avif`,
        ]);
        if (game.errors.length) {throw game.errors[0];}
        console.log(`captured hero.avif (${String(hero.seconds)} s)`);
    }
    finally
    {
        await rm(work, { recursive: true, force: true });
        await game.close();
    }
}

// Plays the clip's run in real time and records only its sound. Each step waits for the audio
// clock rather than the screen, so a step lands at the same moment in the sound as its frame does
// in the stepped video.
async function recordSound(browser, file)
{
    const game = await openGame(browser, { scale: 1, bare: true });
    try
    {
        // A press anywhere starts the sound engine, as a player's first click would, without
        // taking over the demo the way a key does.
        await game.page.mouse.click(10, 10);
        await game.page.waitForFunction(() => window.speakerTap?.context.state === "running", null, { polling: 100 });
        const base64 = await game.page.evaluate(async seconds =>
        {
            const audio = window.speakerTap.context;
            const recorder = new MediaRecorder(window.speakerTap.stream, { mimeType: "audio/webm;codecs=opus", audioBitsPerSecond: 256_000 });
            const chunks = [];
            recorder.ondataavailable = event => chunks.push(event.data);
            await new Promise(resolve => { recorder.onstart = resolve; recorder.start(); });
            const start = audio.currentTime;
            let played = 0;
            await new Promise(resolve =>
            {
                const tick = () =>
                {
                    const due = Math.min(seconds, audio.currentTime - start) * 1000;
                    if (due > played)
                    {
                        window.advance(due - played);
                        played = due;
                    }
                    if (played >= seconds * 1000) {resolve();}
                    else {setTimeout(tick, 4);}
                };
                tick();
            });
            await new Promise(resolve => { recorder.onstop = resolve; recorder.stop(); });
            const bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
            let text = "";
            for (let i = 0; i < bytes.length; i += 0x8000) {text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));}
            return btoa(text);
        }, gameplay.seconds);
        await writeFile(file, Buffer.from(base64, "base64"));
        if (game.errors.length) {throw game.errors[0];}
    }
    finally
    {
        await game.close();
    }
}

async function captureGameplay(browser)
{
    const work = await mkdtemp(join(tmpdir(), "mosslight-gameplay-"));
    const sound = join(work, "sound.webm");
    try
    {
        await recordSound(browser, sound);
        const game = await openGame(browser, { scale: 2 });
        try
        {
            // Frames arrive already 2×, so the encoder's colour subsampling doesn't smear single pixels.
            const video = encoder([
                "-i", sound, "-map", "0:v", "-map", "1:a",
                "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart",
                `${out}gameplay.mp4`,
            ]);
            await game.page.evaluate(() => window.advance(0));
            const total = gameplay.seconds * fps;
            for (let frame = 0; frame < total; frame++)
            {
                await video.write(await scene(game.page).screenshot());
                await game.page.evaluate(ms => window.advance(ms), 1000 / fps);
            }
            await video.done();
            if (game.errors.length) {throw game.errors[0];}
        }
        finally
        {
            await game.close();
        }
        console.log(`captured gameplay.mp4 (${String(gameplay.seconds)} s with sound)`);
    }
    finally
    {
        await rm(work, { recursive: true, force: true });
    }
}

await mkdir(out, { recursive: true });
// A visible window, which draws on the GPU; a headless one would take every core. The recorded sound
// is tapped before the speakers, so muting them keeps the run quiet without silencing the clip.
const browser = await chromium.launch({ headless: false, args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"] });
try
{
    if (wanted("stills")) {await captureStills(browser);}
    if (wanted("hero")) {await captureHero(browser);}
    if (wanted("gameplay")) {await captureGameplay(browser);}
}
finally
{
    await browser.close();
}
