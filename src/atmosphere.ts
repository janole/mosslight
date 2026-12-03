import { camera, canvas, context2d, ctx, offscreen, seededRandom } from "./canvas.ts";
import { atmosphereTime } from "./clock.ts";
import { level } from "./level.ts";
import { sky } from "./scenery.ts";
import type { Color } from "./types.ts";

const airRandom = seededRandom(7632);
const motes = Array.from({ length: 42 }, (_, i) => ({
    x: airRandom() * level.width,
    y: 112 + airRandom() * 105,
    phase: airRandom() * Math.PI * 2,
    near: i % 3 === 0
}));

// Near motes drift in front of the traveler, far ones behind the river.
export function drawMotes(near: boolean): void {
    for (const mote of motes) {
        if (mote.near !== near || mote.phase / (Math.PI * 2) < weather() * 0.85) continue;
        const phase = mote.phase + atmosphereTime * (near ? 0.6 : 0.35);
        const x = mote.x - camera.x * (near ? 0.94 : 0.57) + Math.sin(phase) * 7;
        const y = mote.y + Math.cos(phase * 0.8) * 4;
        ctx.fillStyle = near ? "#efd59a" : "#b5b69d";
        ctx.fillRect(Math.round(x), Math.round(y), near && Math.sin(phase) > 0.8 ? 2 : 1, 1);
    }
}

const waterRandom = seededRandom(842);
const ripples = Array.from({ length: 85 }, () => ({
    x: waterRandom() * level.river.width,
    y: Math.floor(waterRandom() * level.river.height),
    length: 2 + waterRandom() * 15,
    phase: waterRandom() * Math.PI * 2
}));

const riverMirror = offscreen(canvas.width, level.river.height);
const mirrorContext = context2d(riverMirror);
mirrorContext.imageSmoothingEnabled = false;

export function drawRiver(): void {
    const water = level.river;
    const left = water.x - Math.round(camera.x);
    if (left + water.width <= 0 || left >= canvas.width) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, water.y, water.width, water.height);
    ctx.clip();
    ctx.fillStyle = "#486768";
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
        water.height
    );
    ctx.globalAlpha = 0.27;
    for (let row = 0; row < water.height; row += 2) {
        const shift = Math.round(Math.sin(row * 1.7 + atmosphereTime) * 2);
        ctx.drawImage(
            riverMirror,
            0,
            Math.max(0, water.height - row - 2),
            canvas.width,
            2,
            shift,
            water.y + row,
            canvas.width,
            2
        );
    }
    ctx.globalAlpha = 1;
    const sunX = 280 - Math.round(camera.x * sky.rate);
    for (const ripple of ripples) {
        const phase = ripple.phase + atmosphereTime * 0.8;
        const x = left + ripple.x + Math.sin(phase) * 3;
        const lit = Math.abs(x - sunX) < 14 + ripple.y * 0.8;
        ctx.fillStyle = lit ? "#c4ae8f" : "#799596";
        ctx.fillRect(
            Math.round(x),
            water.y + ripple.y,
            Math.round((lit ? 1.65 : 1) * ripple.length * (0.65 + 0.35 * Math.cos(phase))),
            1
        );
    }
    ctx.restore();
}

// A shower repeats every 80 s of play: dry opening, build, full rain, clearing, dry.
const weatherCycle = { period: 80, onset: 20, full: 30, clearing: 45, dry: 57 };

// How hard it rains, from 0 (dry) to 1 (full shower).
export function weather(time = atmosphereTime): number {
    const t = time % weatherCycle.period;
    const ease = (x: number): number => x * x * (3 - 2 * x);
    if (t < weatherCycle.onset || t >= weatherCycle.dry) return 0;
    if (t < weatherCycle.full)
        return ease((t - weatherCycle.onset) / (weatherCycle.full - weatherCycle.onset));
    if (t < weatherCycle.clearing) return 1;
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
    color: Color;
    alpha: number;
    drops: RainDrop[];
}
// Depth 0 falls behind the ruins, 1 in front of the forest floor, 2 in front of the traveler.
export type RainLayer = 0 | 1 | 2;
const rainRandom = seededRandom(5170);
const rainDepths: RainDepth[] = [
    { count: 150, rate: 0.3, speed: 190, length: 4, color: "#b4b2c0", alpha: 0.5 },
    { count: 100, rate: 0.75, speed: 260, length: 7, color: "#c3c6cf", alpha: 0.55 },
    { count: 34, rate: 1.2, speed: 340, length: 11, color: "#dde3e8", alpha: 0.6 }
].map(depth => ({
    ...depth,
    drops: Array.from({ length: depth.count }, () => ({
        x: rainRandom() * (canvas.width + 60),
        y: rainRandom() * (canvas.height + 40),
        speed: 0.85 + rainRandom() * 0.3,
        threshold: rainRandom()
    }))
}));

export function drawRain(layer: RainLayer): void {
    const amount = weather();
    if (amount <= 0) return;
    const depth = rainDepths[layer];
    const span = canvas.width + 60;
    const fall = canvas.height + 40;
    ctx.save();
    ctx.globalAlpha = depth.alpha;
    ctx.fillStyle = depth.color;
    for (const drop of depth.drops) {
        if (drop.threshold > amount) continue;
        const travel = atmosphereTime * depth.speed * drop.speed;
        const y = ((drop.y + travel) % fall) - 20;
        // Wind slants every streak one pixel west for each four it falls.
        const x = ((((drop.x - camera.x * depth.rate - travel / 4) % span) + span) % span) - 30;
        for (let k = 0; k < depth.length; k += 4) {
            ctx.fillRect(Math.round(x + k / 4), Math.round(y - k), 1, Math.min(4, depth.length - k));
        }
    }
    ctx.restore();
}

const groundTops = level.solids.filter(s => s.kind === "bank" || s.kind === "landing");
function groundAt(x: number): number | null {
    let top: number | null = null;
    for (const s of groundTops) {
        if (x >= s.x && x < s.x + s.width && (top === null || s.y < top)) top = s.y;
    }
    return top;
}

function hash(a: number, b: number): number {
    let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return (h ^ (h >>> 16)) / 4294967296;
}

// Each slot replays a short impact at a fresh spot every cycle of its own.
const splashSlots = 70;
const splashPeriod = 0.55;
const splashLife = 0.22;
export function drawSplashes(): void {
    const amount = weather();
    if (amount <= 0) return;
    for (let i = 0; i < splashSlots; i++) {
        if (i / splashSlots >= amount) continue;
        const clock = atmosphereTime / splashPeriod + hash(i, 0);
        const cycle = Math.floor(clock);
        const age = (clock - cycle) * splashPeriod;
        if (age > splashLife) continue;
        const x = Math.floor(camera.x + hash(i, cycle) * canvas.width);
        const sx = Math.round(x - camera.x);
        const progress = age / splashLife;
        const water = level.river;
        if (x >= water.x && x < water.x + water.width) {
            const y = water.y + 1 + Math.floor(hash(cycle, i) ** 1.6 * (water.height - 2));
            const reach = 1 + Math.round(progress * 3);
            ctx.fillStyle = progress < 0.5 ? "#b8cbca" : "#8fa8a7";
            ctx.fillRect(sx - reach - 1, y, 2, 1);
            ctx.fillRect(sx + reach, y, 2, 1);
            if (progress < 0.35) ctx.fillRect(sx, y - 1, 1, 2);
            continue;
        }
        const top = groundAt(x);
        if (top === null) continue;
        const lift = Math.round(Math.sin(progress * Math.PI) * 2);
        ctx.fillStyle = "#d3d7da";
        if (progress < 0.3) ctx.fillRect(sx, top - 2, 1, 2);
        ctx.fillRect(sx - 1 - Math.round(progress), top - 1 - lift, 1, 1);
        ctx.fillRect(sx + 1 + Math.round(progress), top - 1 - lift, 1, 1);
    }
}

// Cool the sky and the wet scene; the traveler is drawn afterwards and keeps the red hood.
export function drawSkyVeil(): void {
    const amount = weather();
    if (amount <= 0) return;
    ctx.fillStyle = `rgba(104,100,122,${(0.34 * amount).toFixed(3)})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

export function drawWetScene(): void {
    const amount = weather();
    if (amount <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = 0.55 * amount;
    ctx.fillStyle = "#8d97ad";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
}
