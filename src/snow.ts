import { chimneyTop } from "./alpine.ts";
import { required } from "./assert.ts";
import { type RainLayer, weather } from "./atmosphere.ts";
import { camera, canvas, ctx, seededRandom } from "./canvas.ts";
import { clock } from "./clock.ts";
import { level } from "./level.ts";
import { color, type Role } from "./palette.ts";
import { spatialRects } from "./spatial.ts";
import { townChimneys } from "./town.ts";
import type { Rect } from "./types.ts";

// The mountains' weather and their huts' chimney smoke. The shower's cycle brings snow instead of rain. Flakes drift slowly down
// in the rain's three depths, swaying, and leaning with the wind as it gusts; where they land on
// the ground they lie a moment before they settle in. Like the rain, everything is a pure function
// of time and camera.

interface Flake {
    x: number;
    y: number;
    speed: number;
    phase: number;
    // The flake falls once the snowfall is at least this strong.
    threshold: number;
}
interface FlakeDepth {
    rate: number;
    speed: number;
    size: number;
    wind: number;
    color: Role;
    alpha: number;
    flakes: Flake[];
}
const flakeRandom = seededRandom(5281);
const depthStyles: (Omit<FlakeDepth, "flakes"> & { count: number })[] = [
    { count: 170, rate: 0.3, speed: 16, size: 1, wind: 0.5, color: "showerFar", alpha: 0.75 },
    { count: 110, rate: 0.75, speed: 26, size: 1, wind: 0.8, color: "showerMid", alpha: 0.9 },
    { count: 40, rate: 1.2, speed: 38, size: 2, wind: 1.1, color: "showerNear", alpha: 0.95 },
];
const depths: FlakeDepth[] = depthStyles.map(({ count, ...depth }) => ({
    ...depth,
    flakes: Array.from({ length: count }, () => ({
        x: flakeRandom() * (canvas.width + 60),
        y: flakeRandom() * (canvas.height + 40),
        speed: 0.8 + flakeRandom() * 0.4,
        phase: flakeRandom() * Math.PI * 2,
        threshold: flakeRandom(),
    })),
}));

// How far the wind has carried the flakes by time t: a steady breeze with gusts every 20 s or so.
function windDrift(t: number): number
{
    return 12 * t - (12 / 0.31) * Math.cos(0.31 * t);
}

/** The mountain wind at the traveler's depth at time t, in px/s (negative blows west): the rate the flakes' drift grows at, so the scarf and cape follow the snow. */
export function mountainWind(t: number): number
{
    return -(12 + 12 * Math.sin(0.31 * t));
}

/** Draws one depth of falling snow at the current snowfall strength. */
export function drawSnow(layer: RainLayer): void
{
    const amount = weather();
    if (amount <= 0) {return;}
    const depth = required(depths[layer], "a snow depth");
    const span = canvas.width + 60;
    const fall = canvas.height + 40;
    const t = clock.play;
    const drift = windDrift(t) * depth.wind;
    ctx.save();
    ctx.globalAlpha = depth.alpha;
    ctx.fillStyle = color(depth.color);
    for (const flake of depth.flakes)
    {
        if (flake.threshold > amount) {continue;}
        const y = ((flake.y + t * depth.speed * flake.speed) % fall) - 20;
        const sway = 2 * Math.sin(t * 1.4 + flake.phase);
        const x = ((((flake.x - camera.x * depth.rate - drift + sway) % span) + span) % span) - 30;
        ctx.fillRect(Math.round(x), Math.round(y), depth.size, depth.size);
    }
    ctx.restore();
}

const groundTops = spatialRects(level.solids);
function groundAt(x: number, tops: readonly Rect[]): number | null
{
    let top: number | null = null;
    for (const s of tops)
    {
        if (x >= s.x && x < s.x + s.width && (top === null || s.y < top)) {top = s.y;}
    }
    return top;
}

function hash(a: number, b: number): number
{
    let h = (Math.imul(a, 2246822519) + Math.imul(b, 3266489917)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 668265263) >>> 0;
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

// Each slot lands a flake at a fresh spot every cycle of its own, where it lies and fades.
const settleSlots = 60;
const settlePeriod = 1.6;
const settleLife = 1.2;
/** Draws the flakes settling on the ground in view at the current snowfall strength. */
export function drawSettling(): void
{
    const amount = weather();
    if (amount <= 0) {return;}
    const nearTops = groundTops.near(camera.x, camera.x + canvas.width);
    ctx.save();
    ctx.fillStyle = color("snowLit");
    for (let i = 0; i < settleSlots; i++)
    {
        if (i / settleSlots >= amount) {continue;}
        const settleClock = clock.play / settlePeriod + hash(i, 0);
        const cycle = Math.floor(settleClock);
        const age = (settleClock - cycle) * settlePeriod;
        if (age > settleLife) {continue;}
        const x = Math.floor(camera.x + hash(i, cycle) * canvas.width);
        const top = groundAt(x, nearTops);
        if (top === null) {continue;}
        ctx.globalAlpha = 1 - age / settleLife;
        ctx.fillRect(Math.round(x - camera.x), top - 1, hash(cycle, i) < 0.3 ? 2 : 1, 1);
    }
    ctx.restore();
}

const chimneys = [...level.huts.map(chimneyTop), ...townChimneys];

/** Draws the smoke rising from the chimney of each hut and town house in view, puffs swelling and fading as the wind carries them west. */
export function drawChimneySmoke(): void
{
    const puffs = 12;
    ctx.save();
    ctx.fillStyle = color("smoke");
    for (const top of chimneys)
    {
        if (top.x < camera.x - 20 || top.x > camera.x + canvas.width + 80) {continue;}
        for (let i = 0; i < puffs; i++)
        {
            const age = (clock.play * 0.2 + i / puffs) % 1;
            const r = 1.5 + age * 5;
            const x = top.x - camera.x - age * 30 - 3 * age * Math.sin(clock.play * 0.9 + i * 1.7);
            const y = top.y - age * 66;
            ctx.globalAlpha = Math.min(1, age * 12) * (1 - age);
            ctx.fillRect(Math.round(x - r), Math.round(y - r * 0.6), Math.round(2 * r), Math.round(1.2 * r));
            ctx.fillRect(Math.round(x - r * 0.6), Math.round(y - r), Math.round(1.2 * r), Math.round(2 * r));
        }
    }
    ctx.restore();
}
