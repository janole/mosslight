import { weather } from "./atmosphere.ts";
import { camera, canvas, ctx } from "./canvas.ts";
import { clock } from "./clock.ts";
import { level, ropeReach } from "./level.ts";
import { color, type Role } from "./palette.ts";
import { spatial } from "./spatial.ts";
import type { Rope, Traveler } from "./types.ts";

// Ropes sway as a picture only: collision and the climb keep to the straight rope in level.ts.
// The anchor stays put and the offset grows toward the knot.
const ropesNear = spatial(level.ropes, rope => [rope.x - 8, rope.x + 8]);
// When each rope was last grabbed or let go, by anchor x, and which way the kick threw it.
const kicks = new Map<number, { time: number; direction: number }>();

/** A grab or leap swings the rope with its anchor at x harder for a moment; direction is -1 or 1. */
export function kickRope(x: number, direction: number): void
{
    kicks.set(x, { time: clock.play, direction });
}

// How far the knot sits off the rope's straight line right now.
function swing(rope: Rope): number
{
    // At rest the knot drifts a pixel either way, two in full rain.
    let offset = (1 + weather()) * Math.sin(clock.play * 1.3 + rope.x * 0.7);
    const kick = kicks.get(rope.x);
    const age = kick ? clock.play - kick.time : Infinity;
    // A kick starts from the rope's resting line and dies out within about two seconds.
    if (kick && age >= 0 && age < 3) {offset += kick.direction * 5 * Math.exp(-age * 2) * Math.sin(age * 7);}
    return offset;
}

// The offset of row n below the anchor, in whole pixels, for a knot swung that far.
function rowSway(rope: Rope, knot: number, n: number): number
{
    return Math.round(knot * Math.min(1, Math.max(0, n / rope.length)));
}

function dot(x: number, y: number, width: number, height: number, role: Role): void
{
    ctx.fillStyle = color(role);
    ctx.fillRect(x - Math.round(camera.x), y, width, height);
}

// A twisted hemp rope on an iron ring, frayed into a knot at its end.
function hangingRope(rope: Rope): void
{
    const { x, y, length } = rope;
    const knot = swing(rope);
    dot(x - 1, y - 1, 3, 1, "ropeIron");
    dot(x - 1, y, 1, 2, "ropeIron");
    dot(x + 1, y, 1, 2, "ropeIron");
    dot(x - 1, y + 2, 3, 1, "ropeIron");
    for (let n = 3; n < length; n++)
    {
        const s = x + rowSway(rope, knot, n);
        dot(s, y + n, 1, 1, "rope");
        dot(s + 1, y + n, 1, 1, n % 3 === 0 ? "ropeLit" : "rope");
    }
    const k = x + Math.round(knot);
    dot(k - 1, y + length - 3, 4, 3, "rope");
    dot(k, y + length - 3, 2, 1, "ropeLit");
    dot(k - 1, y + length, 1, 2, "rope");
    dot(k + 2, y + length, 1, 1, "rope");
}

/** Draws the ropes in view at this frame's sway. */
export function drawRopes(): void
{
    for (const rope of ropesNear.near(camera.x, camera.x + canvas.width)) {hangingRope(rope);}
}

/** How far to draw the traveler aside so a hanging traveler's hands stay on the swaying rope. */
export function hangingSway(t: Traveler): number
{
    if (!t.climbing) {return 0;}
    // A hanging traveler's hands close on the rope 3 px ahead of the soles.
    const hands = Math.round(t.x + 3 * t.facing);
    const rope = ropesNear
        .near(hands, hands)
        .find(r => r.x === hands && t.y >= r.y && t.y <= r.y + r.length + ropeReach);
    return rope ? rowSway(rope, swing(rope), Math.round(t.y) - ropeReach - rope.y) : 0;
}
