import "./hints.ts";
import "./pixeltext.ts";
import "./sign.ts";

import { required } from "./assert.ts";
import { drawFalls, drawFireflies, drawMotes, drawRiver, drawRiverSurface, drawSwarms, weather } from "./atmosphere.ts";
import { audioState, duckMusic } from "./audio.ts";
import { camera, canvas, ctx, fillWorldRect, resize } from "./canvas.ts";
import { fade, joining } from "./chapter.ts";
import { drawLayer, prepareTiles, setTileWidth, tileStats } from "./chunks.ts";
import type { SceneClock } from "./clock.ts";
import { clock, setClock } from "./clock.ts";
import { creatureAt, drawCreatures, lastCatch, tally } from "./creatures.ts";
import { drawGlowworms, drawJar, jarCount, lastGlowworm, setJar } from "./glowworms.ts";
import { updateHud } from "./hud.ts";
import { journalOpen } from "./journal.ts";
import { level } from "./level.ts";
import { clearInput, currentStage, setDemonstrating, setTraveler, traveler, update } from "./movement.ts";
import { followScene, musicState, scheduleMusic } from "./music.ts";
import { color, setScenePalette } from "./palette.ts";
import { drawRopes, hangingSway } from "./ropes.ts";
import { lookInView } from "./scenes.ts";
import { drawChimneySmoke } from "./snow.ts";
import { spatialRects } from "./spatial.ts";
import { drawTraveler } from "./traveler.ts";
import type { Level, Point, Traveler } from "./types.ts";

// Boot and the frame loop: steps the simulation at a fixed 60 Hz (the open journal pauses it), then
// draws the scene back to front, sky to foreground, and prepares the next scenery tile. Modules share
// nothing through globals; window.mosslight, below, exists only for the scripts in tools/
// and for looking at the built game by hand.

const banks = spatialRects(level.banks);

function draw(): void
{
    const look = lookInView();
    // The shower blends the scene's whole palette toward wet and nightfall toward night; nothing is overlaid afterwards.
    setScenePalette(look.scene.palettes, weather(), clock.nightfall);
    drawLayer(look.sky);
    look.scene.overSky();
    for (const layer of look.backdrop) {drawLayer(layer);}
    look.scene.weather.fall(0);
    drawLayer(look.ruins);
    drawLayer(look.trees);

    drawRiver(look.structures);
    drawMotes(false);

    for (const bank of banks.near(camera.x, camera.x + canvas.width))
    {
        fillWorldRect(bank.x, bank.y, bank.width, bank.height, color("bankFace"));
    }
    drawLayer(look.structures);
    drawChimneySmoke();
    // Whatever stands in a river sinks below its surface, under the ripples.
    drawRiverSurface();
    // The fall pours over the front of the aqueduct's channel and arch, behind the ropes.
    drawFalls();
    drawRopes();
    drawLayer(look.floor);
    drawSwarms();
    drawFireflies();
    drawGlowworms();
    drawCreatures(traveler);
    look.scene.weather.settle();
    look.scene.weather.fall(1);

    drawMotes(true);
    for (const { finish } of level.stages) {fillWorldRect(finish.x - 3, finish.y - 2, 6, 2, color("finish"));}
    // The net flashes for a moment after a catch.
    const sway = hangingSway(traveler);
    drawTraveler(traveler, sway, clock.play - Math.max(lastCatch(), lastGlowworm()) < 0.12, look.scene);
    drawJar(traveler, sway);
    look.scene.weather.fall(2);
    for (const layer of look.foreground) {drawLayer(layer);}
    const veil = fade();
    if (veil > 0)
    {
        ctx.globalAlpha = veil;
        ctx.fillStyle = color("veil");
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1;
    }
}

const step = 1 / 60;
let previous: number | null = null;
let accumulator = 0;
let frameId = 0;

function frame(now: number): void
{
    if (previous !== null)
    {
        accumulator += Math.min((now - previous) / 1000, 0.1);
    }
    previous = now;
    // The open journal pauses play: the clock, the traveler and the demo all wait.
    if (journalOpen()) {accumulator = 0;}
    duckMusic(journalOpen());
    while (accumulator >= step)
    {
        update(step);
        followScene(step);
        accumulator -= step;
    }
    scheduleMusic(required(level.stages[currentStage()], "the stage").scene, joining());
    draw();
    updateHud(currentStage());
    prepareTiles();
    frameId = requestAnimationFrame(frame);
}

function syncLoop(): void
{
    clearInput();
    cancelAnimationFrame(frameId);
    previous = null;
    accumulator = 0;
    if (!document.hidden) {frameId = requestAnimationFrame(frame);}
}

// The one deliberate global: the pixel baseline harness sets the clock, traveler and camera
// through it and draws single frames (tools/baseline/browser.mjs); the chunk check also resizes
// and counts the scenery tiles.
interface MosslightHandle {
    canvas: HTMLCanvasElement;
    camera: Point;
    level: Level;
    draw(): void;
    readonly clock: Readonly<SceneClock>;
    setClock(time: Partial<SceneClock>): void;
    setDemonstrating(on: boolean): void;
    setTraveler(next: Traveler): void;
    readonly traveler: Traveler;
    // For the route check (tools/check-route.mjs): the stage being played, the moths caught this
    // run in the whole chapter, and the glowworms in the jar.
    readonly stage: number;
    readonly moths: number;
    readonly glowworms: number;
    // For the baseline: puts the glowworms at these indices in the jar.
    setJar(indices: number[]): void;
    creatureAt(i: number): Point;
    // For the chunk check (tools/check-chunks.mjs).
    prepareTiles(): void;
    setTileWidth(width: number): void;
    tileStats(): ReturnType<typeof tileStats>;
    // The audio context's state and whether audio is muted.
    audioState(): ReturnType<typeof audioState>;
    // The soundtrack's tune, bar, step and stem levels.
    musicState(): ReturnType<typeof musicState>;
}
declare global
{
    interface Window {
        mosslight: MosslightHandle;
    }
}
window.mosslight = {
    canvas,
    camera,
    level,
    draw,
    clock,
    setClock,
    setDemonstrating,
    setTraveler,
    creatureAt: i => creatureAt(i, traveler),
    setJar,
    prepareTiles,
    setTileWidth,
    tileStats,
    audioState,
    musicState,
    get traveler()
    {
        return traveler;
    },
    get stage()
    {
        return currentStage();
    },
    get moths()
    {
        return tally().caught;
    },
    get glowworms()
    {
        return jarCount(traveler.x);
    },
};

resize();
draw();
syncLoop();
window.addEventListener("resize", resize);
document.addEventListener("visibilitychange", syncLoop);
