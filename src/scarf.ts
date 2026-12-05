import { required } from "./assert.ts";
import { camera, ctx } from "./canvas.ts";
import { color } from "./palette.ts";
import type { Point, Traveler } from "./types.ts";

// The scarf's loose end: a short chain of points hung from the back of the neck, moved by verlet
// steps in the world. Each point is dragged toward the wind's speed and pulled down a little, so
// standing it hangs and sways, running it streams flat behind and on a fall it lifts. The cloth
// flutters across the air it trails in, harder the faster that air goes and toward the tip.
const links = 6;
const linkLength = 2.2;
const gravity = 110;
const drag = 9;
const flutter = 1.6;
const stepRate = 120;
// A traveler set afresh (a respawn, the baseline harness) or a jump in time settles the scarf
// over this long at the traveler's present speed, so a single frame shows it already trailing.
const settleTime = 1.5;
const runSpeed = 110;
const dashSpeed = 290;

interface Scarf {
    traveler: Traveler | null;
    time: number;
    anchor: Point;
    points: Point[];
    previous: Point[];
}
const scarf: Scarf = { traveler: null, time: 0, anchor: { x: 0, y: 0 }, points: [], previous: [] };

function step(anchor: Point, h: number, time: number, wind: number): void
{
    const { points, previous } = scarf;
    points[0] = { ...anchor };
    previous[0] = { ...anchor };
    for (let i = 1; i <= links; i++)
    {
        const p = required(points[i], "a scarf point");
        const q = required(previous[i], "a scarf point");
        const vx = (p.x - q.x) / h;
        const vy = (p.y - q.y) / h;
        const airX = wind - vx;
        const airY = -vy;
        const air = Math.hypot(airX, airY);
        let ax = drag * airX;
        let ay = gravity + drag * airY;
        if (air > 0.01)
        {
            const wave = flutter * air * (i / links) * Math.sin(time * 13 - i * 0.9);
            ax += (-airY / air) * wave;
            ay += (airX / air) * wave;
        }
        previous[i] = p;
        points[i] = { x: 2 * p.x - q.x + ax * h * h, y: 2 * p.y - q.y + ay * h * h };
    }
    // Each link keeps its length, the point nearer the neck leading.
    for (let i = 1; i <= links; i++)
    {
        const a = required(points[i - 1], "a scarf point");
        const b = required(points[i], "a scarf point");
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        points[i] = { x: a.x + ((b.x - a.x) * linkLength) / d, y: a.y + ((b.y - a.y) * linkLength) / d };
    }
}

// Hangs the scarf straight down and lets it trail for settleTime with the neck moving at the
// traveler's present speed, then brings it to the neck.
function settle(t: Traveler, anchor: Point, time: number, wind: (time: number) => number): void
{
    const vx = t.dashTime > 0 ? t.facing * dashSpeed : t.walking ? t.facing * runSpeed : 0;
    const vy = t.grounded ? 0 : t.vy;
    const start = { x: anchor.x - vx * settleTime, y: anchor.y - vy * settleTime };
    scarf.points = Array.from({ length: links + 1 }, (_, i) => ({ x: start.x, y: start.y + i * linkLength }));
    scarf.previous = scarf.points.map(p => ({ ...p }));
    const steps = settleTime * stepRate;
    const h = 1 / stepRate;
    for (let s = 1; s <= steps; s++)
    {
        const at = time - settleTime + s * h;
        step({ x: start.x + vx * s * h, y: start.y + vy * s * h }, h, at, wind(at));
    }
    const dx = anchor.x - start.x - vx * settleTime;
    const dy = anchor.y - start.y - vy * settleTime;
    for (const list of [scarf.points, scarf.previous])
    {
        for (const p of list)
        {
            p.x += dx;
            p.y += dy;
        }
    }
}

/** Moves the scarf on to time with its knot at anchor (world pixels), in the given wind (px/s, negative blowing west). */
export function moveScarf(t: Traveler, anchor: Point, time: number, wind: (time: number) => number): void
{
    const dt = time - scarf.time;
    if (scarf.traveler !== t || dt < 0 || dt > 0.25)
    {
        settle(t, anchor, time, wind);
    }
    else
    {
        // The neck moves in a straight line from where it was over the steps of this frame.
        const steps = Math.ceil(dt * stepRate);
        const from = scarf.anchor;
        for (let s = 1; s <= steps; s++)
        {
            const u = s / steps;
            const at = scarf.time + dt * u;
            step({ x: from.x + (anchor.x - from.x) * u, y: from.y + (anchor.y - from.y) * u }, dt / steps, at, wind(at));
        }
    }
    scarf.traveler = t;
    scarf.time = time;
    scarf.anchor = { ...anchor };
}

/** Draws the scarf's loose end, a ribbon two pixels wide near the neck and one toward the tip. */
export function drawScarfEnd(): void
{
    const lit = color("neckScarf");
    const shade = color("neckScarfShade");
    for (let i = 1; i <= links; i++)
    {
        const a = required(scarf.points[i - 1], "a scarf point");
        const b = required(scarf.points[i], "a scarf point");
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const flat = Math.abs(dx) >= Math.abs(dy);
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
        for (let k = i === 1 ? 0 : 1; k <= n; k++)
        {
            const x = Math.floor(a.x + (dx * k) / n - camera.x);
            const y = Math.floor(a.y + (dy * k) / n);
            if (i <= links / 2)
            {
                ctx.fillStyle = shade;
                ctx.fillRect(flat ? x : x + 1, flat ? y + 1 : y, 1, 1);
            }
            ctx.fillStyle = lit;
            ctx.fillRect(x, y, 1, 1);
        }
    }
}
