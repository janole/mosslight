import { required } from "./assert.ts";
import { camera, canvas, context2d, ctx, offscreen, seededRandom } from "./canvas.ts";
import { clock } from "./clock.ts";
import { level } from "./level.ts";
import { color, type Role } from "./palette.ts";
import { sky } from "./scenery.ts";
import { spatial, spatialRects } from "./spatial.ts";
import type { Point, Rect } from "./types.ts";

// Motes fill the air in stretches as wide as the original crossing, 42 to a stretch, and only the
// stretches in view are drawn. The first keeps the original seed, so its motes stay put.
interface Mote extends Point {
    phase: number;
    near: boolean;
}
const moteStretch = 1040;
const moteStretches = new Map<number, Mote[]>();
function motesIn(stretch: number): Mote[]
{
    let motes = moteStretches.get(stretch);
    if (!motes)
    {
        const airRandom = seededRandom(stretch === 0 ? 7632 : 7632 + stretch * 7919);
        motes = Array.from({ length: 42 }, (_, i) => ({
            x: stretch * moteStretch + airRandom() * moteStretch,
            y: 112 + airRandom() * 105,
            phase: airRandom() * Math.PI * 2,
            near: i % 3 === 0,
        }));
        moteStretches.set(stretch, motes);
    }
    return motes;
}

/** Near motes drift in front of the traveler, far ones behind the river. */
export function drawMotes(near: boolean): void
{
    const rate = near ? 0.94 : 0.57;
    // A mote sways up to 7 px and is 2 px wide at most.
    const from = Math.max(0, Math.floor((camera.x * rate - 9) / moteStretch));
    const to = Math.floor((camera.x * rate + canvas.width + 9) / moteStretch);
    for (let stretch = from; stretch <= to && stretch * moteStretch < level.width; stretch++)
    {
        for (const mote of motesIn(stretch))
        {
            if (mote.near !== near || mote.phase / (Math.PI * 2) < weather() * 0.85) {continue;}
            const phase = mote.phase + clock.play * (near ? 0.6 : 0.35);
            const x = mote.x - camera.x * rate + Math.sin(phase) * 7;
            const y = mote.y + Math.cos(phase * 0.8) * 4;
            ctx.fillStyle = near ? color("moteNear") : color("moteFar");
            ctx.fillRect(Math.round(x), Math.round(y), near && Math.sin(phase) > 0.8 ? 2 : 1, 1);
        }
    }
}

const waters = level.rivers.map(water =>
{
    const waterRandom = seededRandom(water.seed);
    const ripples = Array.from({ length: 85 }, () => ({
        x: waterRandom() * water.width,
        y: Math.floor(waterRandom() * water.height),
        length: 2 + waterRandom() * 15,
        phase: waterRandom() * Math.PI * 2,
    }));
    return { water, ripples };
});
const watersNear = spatial(waters, ({ water }) => [water.x, water.x + water.width]);
// One scratch for every river's compressed skyline, tall enough for the deepest.
const riverMirror = offscreen(canvas.width, Math.max(1, ...level.rivers.map(w => w.height)));
const mirrorContext = context2d(riverMirror);
mirrorContext.imageSmoothingEnabled = false;

/** Draws the rivers in view with their mirrored reflections and ripples. */
export function drawRiver(): void
{
    for (const { water, ripples } of watersNear.near(camera.x, camera.x + canvas.width))
    {
        const left = water.x - Math.round(camera.x);
        if (left + water.width <= 0 || left >= canvas.width) {continue;}
        ctx.save();
        ctx.beginPath();
        ctx.rect(left, water.y, water.width, water.height);
        ctx.clip();
        ctx.fillStyle = color("water");
        ctx.fillRect(left, water.y, water.width, water.height);
        // Compress the skyline once, then displace pairs of reflected scanlines.
        mirrorContext.drawImage(
            canvas,
            0,
            water.y - 25 - 2 * water.height,
            canvas.width,
            2 * water.height,
            0,
            0,
            canvas.width,
            water.height,
        );
        ctx.globalAlpha = 0.27;
        for (let row = 0; row < water.height; row += 2)
        {
            const shift = Math.round(Math.sin(row * 1.7 + clock.play) * 2);
            ctx.drawImage(
                riverMirror,
                0,
                Math.max(0, water.height - row - 2),
                canvas.width,
                2,
                shift,
                water.y + row,
                canvas.width,
                2,
            );
        }
        ctx.globalAlpha = 1;
        const sunX = 280 - Math.round(camera.x * sky.rate);
        for (const ripple of ripples)
        {
            const phase = ripple.phase + clock.play * 0.8;
            const x = left + ripple.x + Math.sin(phase) * 3;
            const lit = Math.abs(x - sunX) < 14 + ripple.y * 0.8;
            ctx.fillStyle = lit ? color("rippleSun") : color("ripple");
            ctx.fillRect(
                Math.round(x),
                water.y + ripple.y,
                Math.round((lit ? 1.65 : 1) * ripple.length * (0.65 + 0.35 * Math.cos(phase))),
                1,
            );
        }
        ctx.restore();
    }
}

// A shower repeats every 50 s of weather time: dry opening, build, full rain, clearing, dry. Paced to
// the stage: at the demo's running pace it builds over the ruins, rains hardest at the aqueduct and
// the brook, and clears over the climb to the finish. Weather time runs on across a chapter's joins,
// so the second stage stays dry and the shower returns over the third.
const weatherCycle = { period: 50, onset: 5, full: 11, clearing: 16, dry: 24 };

/** How hard it rains, from 0 (dry) to 1 (full shower). */
export function weather(time = clock.weather): number
{
    const t = time % weatherCycle.period;
    const ease = (x: number): number => x * x * (3 - 2 * x);
    if (t < weatherCycle.onset || t >= weatherCycle.dry) {return 0;}
    if (t < weatherCycle.full)
    {return ease((t - weatherCycle.onset) / (weatherCycle.full - weatherCycle.onset));}
    if (t < weatherCycle.clearing) {return 1;}
    return ease(1 - (t - weatherCycle.clearing) / (weatherCycle.dry - weatherCycle.clearing));
}

// Drops are a pure function of time and camera, so no shower can leave particles behind.
interface RainDrop {
    x: number;
    y: number;
    speed: number;
    // The drop falls once the shower is at least this strong.
    threshold: number;
}
interface RainDepth {
    count: number;
    rate: number;
    speed: number;
    length: number;
    color: Role;
    alpha: number;
    drops: RainDrop[];
}
/** Depth 0 falls behind the ruins, 1 in front of the forest floor, 2 in front of the traveler. */
export type RainLayer = 0 | 1 | 2;
const rainRandom = seededRandom(5170);
const depthStyles: Omit<RainDepth, "drops">[] = [
    { count: 150, rate: 0.3, speed: 190, length: 4, color: "rainFar", alpha: 0.5 },
    { count: 100, rate: 0.75, speed: 260, length: 7, color: "rainMid", alpha: 0.55 },
    { count: 34, rate: 1.2, speed: 340, length: 11, color: "rainNear", alpha: 0.6 },
];
const rainDepths: RainDepth[] = depthStyles.map(depth => ({
    ...depth,
    drops: Array.from({ length: depth.count }, () => ({
        x: rainRandom() * (canvas.width + 60),
        y: rainRandom() * (canvas.height + 40),
        speed: 0.85 + rainRandom() * 0.3,
        threshold: rainRandom(),
    })),
}));

/** Draws one depth of falling rain at the current shower strength. */
export function drawRain(layer: RainLayer): void
{
    const amount = weather();
    if (amount <= 0) {return;}
    const depth = required(rainDepths[layer], "a rain depth");
    const span = canvas.width + 60;
    const fall = canvas.height + 40;
    ctx.save();
    ctx.globalAlpha = depth.alpha;
    ctx.fillStyle = color(depth.color);
    for (const drop of depth.drops)
    {
        if (drop.threshold > amount) {continue;}
        const travel = clock.play * depth.speed * drop.speed;
        const y = ((drop.y + travel) % fall) - 20;
        // Wind slants every streak one pixel west for each four it falls.
        const x = ((((drop.x - camera.x * depth.rate - travel / 4) % span) + span) % span) - 30;
        for (let k = 0; k < depth.length; k += 4)
        {
            ctx.fillRect(Math.round(x + k / 4), Math.round(y - k), 1, Math.min(4, depth.length - k));
        }
    }
    ctx.restore();
}

const groundTops = spatialRects(level.solids.filter(s => s.kind === "bank" || s.kind === "landing"));
const rivers = spatialRects(level.rivers);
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
    let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return (h ^ (h >>> 16)) / 4294967296;
}

// Each slot replays a short impact at a fresh spot every cycle of its own.
const splashSlots = 70;
const splashPeriod = 0.55;
const splashLife = 0.22;
/** Draws rain splashes on the rivers and ground in view at the current shower strength. */
export function drawSplashes(): void
{
    const amount = weather();
    if (amount <= 0) {return;}
    // Splashes land in view, so only the rivers and ground there are looked at.
    const nearRivers = rivers.near(camera.x, camera.x + canvas.width);
    const nearTops = groundTops.near(camera.x, camera.x + canvas.width);
    for (let i = 0; i < splashSlots; i++)
    {
        if (i / splashSlots >= amount) {continue;}
        const splashClock = clock.play / splashPeriod + hash(i, 0);
        const cycle = Math.floor(splashClock);
        const age = (splashClock - cycle) * splashPeriod;
        if (age > splashLife) {continue;}
        const x = Math.floor(camera.x + hash(i, cycle) * canvas.width);
        const sx = Math.round(x - camera.x);
        const progress = age / splashLife;
        const water = nearRivers.find(w => x >= w.x && x < w.x + w.width);
        if (water)
        {
            const y = water.y + 1 + Math.floor(hash(cycle, i) ** 1.6 * (water.height - 2));
            const reach = 1 + Math.round(progress * 3);
            ctx.fillStyle = progress < 0.5 ? color("splash") : color("splashFade");
            ctx.fillRect(sx - reach - 1, y, 2, 1);
            ctx.fillRect(sx + reach, y, 2, 1);
            if (progress < 0.35) {ctx.fillRect(sx, y - 1, 1, 2);}
            continue;
        }
        const top = groundAt(x, nearTops);
        if (top === null) {continue;}
        const lift = Math.round(Math.sin(progress * Math.PI) * 2);
        ctx.fillStyle = color("splashGround");
        if (progress < 0.3) {ctx.fillRect(sx, top - 2, 1, 2);}
        ctx.fillRect(sx - 1 - Math.round(progress), top - 1 - lift, 1, 1);
        ctx.fillRect(sx + 1 + Math.round(progress), top - 1 - lift, 1, 1);
    }
}
