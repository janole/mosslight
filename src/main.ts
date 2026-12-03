import { drawFalls, drawFireflies, drawMotes, drawRiver, drawSwarms, weather } from "./atmosphere.ts";
import { camera, canvas, ctx, fillWorldRect, resize } from "./canvas.ts";
import { fade } from "./chapter.ts";
import { drawLayer, prepareTiles, setTileWidth, tileStats } from "./chunks.ts";
import type { SceneClock } from "./clock.ts";
import { clock, setClock } from "./clock.ts";
import { level } from "./level.ts";
import { clearInput, currentStage, setDemonstrating, setTraveler, traveler, update } from "./movement.ts";
import { color, drawKeyed, setScenePalette } from "./palette.ts";
import { drawRopes, hangingSway } from "./ropes.ts";
import { lookInView } from "./scenes.ts";
import { spatialRects } from "./spatial.ts";
import { travelerPose } from "./traveler.ts";
import type { Level, Point, Traveler } from "./types.ts";

const banks = spatialRects(level.banks);

function draw(): void
{
    const look = lookInView();
    // The shower blends the scene's whole palette toward wet; nothing is overlaid afterwards.
    setScenePalette(look.scene.palettes, weather());
    drawLayer(look.sky);
    look.scene.overSky();
    look.backdrop.forEach(drawLayer);
    look.scene.weather.fall(0);
    drawLayer(look.ruins);
    drawLayer(look.trees);

    drawRiver();
    drawMotes(false);

    for (const bank of banks.near(camera.x, camera.x + canvas.width))
    {
        fillWorldRect(bank.x, bank.y, bank.width, bank.height, color("bankFace"));
    }
    drawLayer(look.structures);
    // The fall pours over the front of the aqueduct's channel and arch, behind the ropes.
    drawFalls();
    drawRopes();
    drawLayer(look.floor);
    drawSwarms();
    drawFireflies();
    look.scene.weather.settle();
    look.scene.weather.fall(1);

    drawMotes(true);
    for (const { finish } of level.stages) {fillWorldRect(finish.x - 3, finish.y - 2, 6, 2, color("finish"));}
    const { image, origin } = travelerPose(traveler);
    ctx.save();
    ctx.translate(Math.round(traveler.x - camera.x) + hangingSway(traveler), Math.round(traveler.y));
    ctx.scale(traveler.facing, 1);
    drawKeyed(ctx, image, -origin, -image.height);
    ctx.restore();
    look.scene.weather.fall(2);
    drawLayer(look.foreground);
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
    while (accumulator >= step)
    {
        update(step);
        accumulator -= step;
    }
    draw();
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
    // For the route check (tools/check-route.mjs): the stage being played.
    readonly stage: number;
    // For the chunk check (tools/check-chunks.mjs).
    prepareTiles(): void;
    setTileWidth(width: number): void;
    tileStats(): ReturnType<typeof tileStats>;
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
    prepareTiles,
    setTileWidth,
    tileStats,
    get traveler()
    {
        return traveler;
    },
    get stage()
    {
        return currentStage();
    },
};

resize();
draw();
syncLoop();
window.addEventListener("resize", resize);
document.addEventListener("visibilitychange", syncLoop);
