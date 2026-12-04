import { camera, canvas, ctx } from "./canvas.ts";
import { clock } from "./clock.ts";
import { level } from "./level.ts";
import { color, type Role } from "./palette.ts";
import { drawSparkles } from "./sparkles.ts";
import type { Point, Rect, Traveler } from "./types.ts";

// Glowworms: light kin that sit still on a bank, a log or a stump and glow, and are caught by
// sweeping the net low over them. They are not moths: the stage and chapter tallies leave them out.
// A caught one goes into the jar on the traveler's belt and its spot goes dark. The jar holds one,
// and lights only the stage its glowworm was caught in: going on to the next stage lets it go, so
// every stage's rare moth needs a glowworm of its own. The pulse is a pure function of play time and the seed, so the baseline can pose it.

// When and where each glowworm was caught this run; a catch lasts until a fresh run.
const caught = new Map<number, { time: number; at: Point }>();

// How bright a glowworm's halo is, from 0 to 1, breathing slowly about every 3 s.
function pulse(seed: number, time: number): number
{
    return 0.5 + 0.5 * Math.sin(2.1 * time + seed * 2.9);
}

// The glowing tail sits on the surface at the glowworm's spot, 2 px wide.
function inRect({ x, y }: Point, box: Rect): boolean
{
    return x + 2 > box.x && x < box.x + box.width && y > box.y && y - 2 < box.y + box.height;
}

// The stage at world x, an index into level.stages.
function stageAt(x: number): number
{
    let stage = 0;
    level.stages.forEach((s, i) =>
    {
        if (s.left <= x) {stage = i;}
    });
    return stage;
}

/** How many glowworms the jar holds with the traveler at world x: the one caught in that stage, if any. */
export function jarCount(x: number): number
{
    const stage = stageAt(x);
    return [...caught.keys()].filter(i => stageAt(level.glowworms[i]?.x ?? -Infinity) === stage).length;
}

/** Whether a glowworm not yet caught sits inside the rect while the jar is empty: a swing started then is a low sweep. */
export function glowwormIn(box: Rect): boolean
{
    return !jarCount(box.x) && level.glowworms.some((g, i) => !caught.has(i) && inRect(g, box));
}

/** Catches one glowworm not yet caught inside the net's rect, if the jar is empty; returns how many it caught. */
export function catchGlowworms(box: Rect): number
{
    if (jarCount(box.x)) {return 0;}
    const i = level.glowworms.findIndex((g, j) => !caught.has(j) && inRect(g, box));
    const g = level.glowworms[i];
    if (!g) {return 0;}
    caught.set(i, { time: clock.play, at: { x: g.x + 1, y: g.y - 1 } });
    return 1;
}

/** Lets every glowworm go, for a fresh run. */
export function clearGlowworms(): void
{
    caught.clear();
}

/** Play time of the latest glowworm caught this run, for the net's flash. */
export function lastGlowworm(): number
{
    return Math.max(-Infinity, ...[...caught.values()].map(c => c.time));
}

/** The baseline harness puts glowworms in the jar directly, by their index in the level. */
export function setJar(indices: number[]): void
{
    caught.clear();
    for (const i of indices)
    {
        const g = level.glowworms[i];
        if (g) {caught.set(i, { time: -Infinity, at: g });}
    }
}

function pixel(x: number, y: number, role: Role): void
{
    ctx.fillStyle = color(role);
    ctx.fillRect(Math.round(x - camera.x), Math.round(y), 1, 1);
}

// A soft halo: a ring 1 px out with its corners cut, at half strength or more, and a wider, fainter
// one at the peak.
function drawHalo(x: number, y: number, width: number, height: number, glow: number): void
{
    ctx.globalAlpha = 0.45 + 0.55 * glow;
    for (let dx = 0; dx < width; dx++)
    {
        pixel(x + dx, y - 1, "glowwormGlow");
        pixel(x + dx, y + height, "glowwormGlow");
    }
    for (let dy = 0; dy < height; dy++)
    {
        pixel(x - 1, y + dy, "glowwormGlow");
        pixel(x + width, y + dy, "glowwormGlow");
    }
    ctx.globalAlpha = Math.max(0, glow - 0.4);
    for (let dx = 0; dx < width; dx++)
    {
        pixel(x + dx, y - 2, "glowwormGlow");
        pixel(x + dx, y + height + 1, "glowwormGlow");
    }
    for (let dy = 0; dy < height; dy++)
    {
        pixel(x - 2, y + dy, "glowwormGlow");
        pixel(x + width + 1, y + dy, "glowwormGlow");
    }
    ctx.globalAlpha = 1;
}

/** Draws the glowworms in view still on their spots, and the sparkles of fresh catches. */
export function drawGlowworms(): void
{
    level.glowworms.forEach((g, i) =>
    {
        const taken = caught.get(i);
        if (taken)
        {
            const age = clock.play - taken.time;
            if (age >= 0 && age < 0.6) {drawSparkles(taken.at, age);}
            return;
        }
        if (g.x < camera.x - 8 || g.x > camera.x + canvas.width + 8) {return;}
        drawHalo(g.x, g.y - 2, 2, 2, pulse(g.seed, clock.play));
        pixel(g.x, g.y - 1, "glowworm");
        pixel(g.x + 1, g.y - 1, "glowworm");
        pixel(g.x + 1, g.y - 2, "glowworm");
        pixel(g.x - 1, g.y - 1, "kit");
    });
}

// The jar, 3 × 4 px: a dark lid, glass sides and the glowworm's light inside.
const jar = ["kkk", "fgf", "fgf", ".f."];
const jarRoles: Record<string, Role> = { k: "kit", f: "foam", g: "glowworm" };

/** Draws the jar on the traveler's belt, behind the hip, while it holds a glowworm. */
export function drawJar(t: Traveler, sway: number): void
{
    if (!jarCount(t.x)) {return;}
    const x = Math.round(t.x + sway - (t.facing > 0 ? 6 : -4));
    const y = Math.round(t.y) - 8;
    drawHalo(x, y + 1, 3, 3, pulse(7.3, clock.play));
    jar.forEach((row, r) =>
    {
        Array.from(row).forEach((c, j) =>
        {
            const role = jarRoles[c];
            if (role) {pixel(x + j, y + r, role);}
        });
    });
}
