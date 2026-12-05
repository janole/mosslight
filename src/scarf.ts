import { ctx } from "./canvas.ts";
import { easeCloth, restingCloth } from "./cloth.ts";
import { color } from "./palette.ts";
import type { Point, Traveler } from "./types.ts";

// The scarf the traveler wears in the mountains: a wrap round the collar, knotted at the back,
// and a loose end that trails behind like the cape, whichever way the traveler faces. Its shape
// comes from the air the traveler moves through: standing it hangs down the back, at a run it
// lifts and streams behind on the cape, on a fall it rises and on a rise it trails low. A breeze
// fills it out a little more behind. A slow wave runs from the knot to the tip, and the points
// ease toward that shape with the cape's springs, so it moves as calmly as the cape.
const links = 6;
const linkLength = 2.2;
const runSpeed = 110;
const runWave = 112;
const idlePeriod = 2.4;
const scarf = restingCloth([18, 15, 13, 11, 10, 9]);

// How fast the traveler moves ahead, eased so a step or a stop doesn't jolt the scarf, and how
// long they have kept up a run: that builds over about a second and lifts the scarf higher.
const momentumTime = 0.8;
const pace = { traveler: null as Traveler | null, time: 0, x: 0, speed: 0, momentum: 0 };
function paceOf(t: Traveler, time: number): void
{
    const dt = time - pace.time;
    if (pace.traveler !== t || dt < 0 || dt > 0.25)
    {
        pace.speed = t.dashTime > 0 ? 290 : t.walking ? runSpeed : 0;
        pace.momentum = pace.speed > 0 ? 1 : 0;
    }
    else if (dt > 0)
    {
        const measured = Math.abs(t.x - pace.x) / dt;
        pace.speed += (measured - pace.speed) * Math.min(1, dt / 0.12);
        const going = Math.max(0, Math.min(1, (pace.speed - 60) / 40));
        pace.momentum += (going - pace.momentum) * Math.min(1, dt / momentumTime);
    }
    pace.traveler = t;
    pace.time = time;
    pace.x = t.x;
}

// The loose end's points from the knot, facing east: each link turns by an angle from straight
// down toward the back (a quarter turn is straight behind), lifted by speed, a kept-up run and a fall.
function scarfShape(t: Traveler, time: number, breeze: number): number[]
{
    paceOf(t, time);
    const run = Math.min(1.3, pace.speed / runSpeed);
    const fall = t.grounded || t.climbing ? 0 : t.vy > 0 ? Math.min(1, t.vy / 120) : -0.4 * Math.min(1, -t.vy / 150);
    // A kept-up run lifts it almost level behind.
    const lift = 0.4 + 0.95 * Math.min(1.1, run + breeze / 60) + 0.45 * fall + 0.3 * pace.momentum;
    // The end droops toward the tip, slow and still the most, at a run just enough to lie on the
    // cape, and less once the run is kept up.
    const sag = 0.25 + 0.25 * (1 - Math.min(1, run)) - 0.12 * pace.momentum;
    const phase = t.walking
        ? (t.stride / runWave) * 2 * Math.PI
        : t.grounded ? (t.idleTime / idlePeriod) * 2 * Math.PI : time * 4.5;
    const swell = 0.12 + 0.1 * Math.min(1, run);
    const points: number[] = [];
    let x = 0;
    let y = 0;
    for (let k = 1; k <= links; k++)
    {
        const u = k / links;
        const angle = Math.max(0.05, lift - sag * u + swell * u * Math.sin(phase - k * 0.7));
        x -= linkLength * Math.sin(angle);
        y += linkLength * Math.cos(angle);
        points.push(x, y);
    }
    return points;
}

/** Draws the scarf on a traveler drawn facing east from its soles: the wrap on the collar row at neck, then the loose end over the cape, in a breeze of this strength (px/s). */
export function drawScarf(t: Traveler, neck: Point, time: number, breeze: number): void
{
    const lit = color("neckScarf");
    const shade = color("neckScarfShade");
    ctx.fillStyle = shade;
    ctx.fillRect(neck.x - 3, neck.y, 1, 2);
    ctx.fillRect(neck.x + 1, neck.y, 1, 1);
    ctx.fillStyle = lit;
    ctx.fillRect(neck.x - 2, neck.y, 3, 1);

    const end = easeCloth(scarf, t, scarfShape(t, time, breeze), time);
    const knot = { x: neck.x - 2.5, y: neck.y + 0.5 };
    let ax = knot.x;
    let ay = knot.y;
    for (let i = 0; i < links; i++)
    {
        const bx = knot.x + (end[2 * i] ?? 0);
        const by = knot.y + (end[2 * i + 1] ?? 0);
        const dx = bx - ax;
        const dy = by - ay;
        const flat = Math.abs(dx) >= Math.abs(dy);
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
        for (let k = i === 0 ? 0 : 1; k <= n; k++)
        {
            const px = Math.floor(ax + (dx * k) / n);
            const py = Math.floor(ay + (dy * k) / n);
            // Two pixels wide near the knot, one toward the tip.
            if (i < links / 2)
            {
                ctx.fillStyle = shade;
                ctx.fillRect(flat ? px : px - 1, flat ? py + 1 : py, 1, 1);
            }
            ctx.fillStyle = lit;
            ctx.fillRect(px, py, 1, 1);
        }
        ax = bx;
        ay = by;
    }
}
