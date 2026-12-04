import { required } from "./assert.ts";
import { camera, canvas, ctx, seededRandom } from "./canvas.ts";
import { levelWidth } from "./chunks.ts";
import { clock } from "./clock.ts";
import { color, type Role } from "./palette.ts";
import { skyRate } from "./scenery.ts";

// The sun, the moon and the stars, drawn over the sky's gradient every frame so they can move as
// night falls (clock.nightfall: 0 the evening, 0.5 dusk, 1 night). Their colours come from the
// scene's keys for the hour.

// The sun keeps its evening place in the sky and sinks straight down, behind the far hills by dusk.
const sunX = 280;
const sunTop = 55;
const sunDown = 210;
// The far hills, where the sun's glow lingers once the sun is down.
const skyline = 150;
// The moon is further off than anything else in view, so it keeps its place on screen across the
// whole chapter, on the side away from the evening sun. It rises once the sun is down.
const moonX = 110;
const moonUp = 44;
const moonRise = 0.35;

const bayer = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
];

/** How far the sun has sunk toward dusk, 0 to 1. */
function sinking(): number
{
    return Math.min(1, clock.nightfall / 0.5);
}

function sunY(): number
{
    return sunTop + Math.round(sinking() ** 2 * (sunDown - sunTop));
}

/** How far the moon has risen, 0 to 1. */
function rising(): number
{
    return Math.max(0, Math.min(1, (clock.nightfall - moonRise) / (1 - moonRise)));
}

/** Where the moon is on screen, for the light it casts on the clouds. */
export function moonPosition(): { x: number; y: number }
{
    return { x: moonX, y: moonY() };
}

function moonY(): number
{
    return sunDown - Math.round((1 - (1 - rising()) ** 2) * (sunDown - moonUp));
}

// A disc and its dithered halo as two paths of single pixels around the origin. The dither keeps
// to sky pixels (phase is the centre's position), so it does not crawl while the body moves.
interface Disc {
    core: Path2D;
    halo: Path2D;
}
const discs = new Map<string, Disc>();
function disc(inner: number, outer: number, fuzz: number, phaseX: number, phaseY: number): Disc
{
    const key = [inner, outer, fuzz, phaseX % 4, phaseY % 4].join();
    let made = discs.get(key);
    if (!made)
    {
        made = { core: new Path2D(), halo: new Path2D() };
        for (let y = -outer; y <= outer; y++)
        {
            for (let x = -outer; x <= outer; x++)
            {
                const radius = Math.hypot(x, y);
                const step = required(bayer[(phaseY + y + 4 * outer) % 4]?.[(phaseX + x + 4 * outer) % 4], "a dither step");
                if (radius > outer - ((step + 0.5) / 16) * fuzz) {continue;}
                (radius <= inner ? made.core : made.halo).rect(x, y, 1, 1);
            }
        }
        discs.set(key, made);
    }
    return made;
}

function glow(x: number, y: number, inner: number, outer: number, from: Role, to: Role): void
{
    const gradient = ctx.createRadialGradient(x, y, inner, x, y, outer);
    gradient.addColorStop(0, color(from));
    gradient.addColorStop(1, color(to));
    ctx.fillStyle = gradient;
    ctx.fillRect(x - outer, y - outer, 2 * outer, 2 * outer);
}

function drawDisc(shape: Disc, x: number, y: number, core: Role, halo: Role): void
{
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color(core);
    ctx.fill(shape.core);
    ctx.fillStyle = color(halo);
    ctx.fill(shape.halo);
    ctx.restore();
}

function drawSun(): void
{
    const x = sunX - Math.round(camera.x * skyRate);
    if (x < -80 || x > canvas.width + 80) {return;}
    const y = sunY();
    // The glow deepens and spreads as the sun goes down, and stays on the hills after it has set.
    const s = sinking();
    glow(x, Math.min(y, skyline), 14 + Math.round(10 * s), 40 + Math.round(40 * s), "sunGlow", "sunGlowEdge");
    drawDisc(disc(16, 23, 7, sunX, y), x, y, "sunDisc", "sunHalo");
}

// A few darker seas on the moon's face.
const seas = [
    [-4, -3, 3, 2],
    [1, -1, 3, 3],
    [-2, 3, 2, 2],
] as const;

function drawMoon(): void
{
    if (rising() <= 0) {return;}
    const y = moonY();
    glow(moonX, y, 9, 36, "moonGlow", "moonGlowEdge");
    drawDisc(disc(8, 12, 4, moonX, y), moonX, y, "moonDisc", "moonHalo");
    ctx.fillStyle = color("moonShade");
    for (const [x, dy, width, height] of seas) {ctx.fillRect(moonX + x, y + dy, width, height);}
}

// A sparse, seeded field over the whole sky, thinning toward the glow above the hills.
const stars = (() =>
{
    const random = seededRandom(5309);
    const width = levelWidth(skyRate);
    return Array.from({ length: Math.round(width / 11) }, () => ({
        x: Math.floor(random() * width),
        y: 3 + Math.floor(random() ** 1.4 * 130),
        brightness: 0.35 + 0.65 * random(),
        twinkle: random() < 0.25 ? random() * Math.PI * 2 : null,
    }));
})();

function drawStars(): void
{
    const offset = Math.round(camera.x * skyRate);
    ctx.save();
    ctx.fillStyle = color("star");
    for (const star of stars)
    {
        const x = star.x - offset;
        if (x < 0 || x >= canvas.width) {continue;}
        const twinkle = star.twinkle === null ? 1 : 0.7 + 0.3 * Math.sin(clock.play * 2.3 + star.twinkle);
        ctx.globalAlpha = star.brightness * twinkle * Math.min(1, (skyline - star.y) / 40);
        ctx.fillRect(x, star.y, 1, 1);
    }
    ctx.restore();
}

/** Draws the stars, the moon and the sun over the sky's gradient, behind the clouds. */
export function drawHeavens(): void
{
    if (clock.nightfall > 0)
    {
        drawStars();
        drawMoon();
    }
    drawSun();
}

/** Where light falls on the river: x on screen, how wide the streak is at the surface and how it spreads with depth, and its colour. */
export interface RiverLight {
    x: number;
    reach: number;
    spread: number;
    lit: Role;
}

/** The streaks on the river: the sun's while it is above the hills, then the moon's as it rises. */
export function riverLights(): RiverLight[]
{
    const lights: RiverLight[] = [];
    const s = sinking();
    if (s < 1) {lights.push({ x: sunX - Math.round(camera.x * skyRate), reach: 14 * (1 - s), spread: 0.8 * (1 - s), lit: "rippleSun" });}
    const t = rising();
    if (t > 0) {lights.push({ x: moonX, reach: 6 * t, spread: 0.5 * t, lit: "rippleMoon" });}
    return lights;
}
