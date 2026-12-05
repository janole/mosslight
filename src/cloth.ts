import { required } from "./assert.ts";
import type { Traveler } from "./types.ts";

// The traveler's cloth (the cape, the scarf) eases toward the shape its pose asks for: each
// coordinate follows its target on a damped spring, the ones nearer the body quicker, so turns,
// landings, starts and stops blend and a change travels down the cloth. A traveler set afresh (a
// respawn, the baseline harness) or a jump in time snaps it in place.
const damping = 0.8;
// A drawn coordinate holds still until the eased one has moved this far, so no edge pixel
// flickers; it then moves on a quarter-pixel grid.
const hold = 0.5;
const grid = 4;

/** One piece of cloth's eased state; stiffness gives each coordinate's spring rate, in pairs (x, y). */
export interface Cloth {
    stiffness: number[];
    traveler: Traveler | null;
    time: number;
    facing: number;
    at: number[];
    speed: number[];
    drawn: number[];
}

/** A piece of cloth at rest, its springs from the body outward at these rates (one per point). */
export function restingCloth(stiffness: number[]): Cloth
{
    return { stiffness, traveler: null, time: 0, facing: 1, at: [], speed: [], drawn: [] };
}

/** Eases the cloth toward goal (x, y pairs relative to the traveler, facing east) by time, and returns the coordinates to draw. */
export function easeCloth(c: Cloth, t: Traveler, goal: number[], time: number): number[]
{
    const dt = time - c.time;
    if (c.traveler !== t || dt < 0 || dt > 0.25 || c.at.length !== goal.length)
    {
        c.at = [...goal];
        c.speed = goal.map(() => 0);
        c.drawn = [...goal];
    }
    else
    {
        // A turn flips the cloth to the new back, still close to the body, to swing out from there.
        if (t.facing !== c.facing)
        {
            c.at = c.at.map((v, i) => (i % 2 === 0 ? v * 0.3 : v));
            c.speed = c.speed.map(() => 0);
        }
        const steps = Math.ceil(dt * 120);
        for (let s = 0; s < steps; s++)
        {
            const h = dt / steps;
            goal.forEach((g, i) =>
            {
                const w = required(c.stiffness[Math.floor(i / 2)], "a cloth stiffness");
                const at = required(c.at[i], "a cloth coordinate");
                const speed = required(c.speed[i], "a cloth speed");
                const v = speed + (w * w * (g - at) - 2 * damping * w * speed) * h;
                c.speed[i] = v;
                c.at[i] = at + v * h;
            });
        }
        c.drawn = c.drawn.map((d, i) =>
        {
            const at = required(c.at[i], "a cloth coordinate");
            return Math.abs(at - d) < hold ? d : Math.round(at * grid) / grid;
        });
    }
    c.traveler = t;
    c.time = time;
    c.facing = t.facing;
    return c.drawn;
}
