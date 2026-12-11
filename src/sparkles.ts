import { camera, ctx } from "./canvas.ts";
import { color, type Role } from "./palette.ts";
import type { Point } from "./types.ts";

// The sparkles a catch bursts into, shared by moths and glowworms.

function pixel(x: number, y: number, role: Role): void
{
    ctx.fillStyle = color(role);
    ctx.fillRect(Math.round(x - camera.x), Math.round(y), 1, 1);
}

/** Bursts a catch at into eight sparkles that turn as they spread, age seconds after it: little crosses for a quarter second, then twinkling points, gone after 0.6 s. */
export function drawSparkles(at: Point, age: number): void
{
    const f = Math.min(1, age / 0.45);
    const r = 3 + 11 * (1 - (1 - f) * (1 - f));
    for (let k = 0; k < 8; k++)
    {
        const a = (k * Math.PI) / 4 + age * 2.5;
        const reach = r * (k % 2 ? 0.7 : 1);
        const x = at.x + Math.cos(a) * reach;
        const y = at.y + Math.sin(a) * reach;
        if (age < 0.25)
        {
            pixel(x, y, "firefly");
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {pixel(x + dx, y + dy, "fireflyGlow");}
        }
        else if ((Math.floor(age * 30) + k) % 3 !== 0) {pixel(x, y, k % 2 ? "fireflyGlow" : "firefly");}
    }
}
