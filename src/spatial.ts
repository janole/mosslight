import { required } from "./assert.ts";
import type { Rect } from "./types.ts";

// A coarse index along x, so drawing, splashes, collision and the demo only look at what is near.

/** Finds the items overlapping a stretch of x without scanning the whole level. */
export interface Spatial<T> {
    // Items whose extent meets [left, right], both ends included, in their original order.
    near(left: number, right: number): T[];
}

const cellWidth = 256;

/** Extent is the closed span [left, right] an item covers along x. */
export function spatial<T>(items: readonly T[], extent: (item: T) => readonly [number, number]): Spatial<T>
{
    const bounds = items.map(extent);
    const cells = new Map<number, number[]>();
    bounds.forEach(([left, right], index) =>
    {
        for (let cell = Math.floor(left / cellWidth); cell <= Math.floor(right / cellWidth); cell++)
        {
            const list = cells.get(cell);
            if (list) {list.push(index);}
            else {cells.set(cell, [index]);}
        }
    });
    return {
        near(left, right)
        {
            const found = new Set<number>();
            for (let cell = Math.floor(left / cellWidth); cell <= Math.floor(right / cellWidth); cell++)
            {
                for (const index of cells.get(cell) ?? [])
                {
                    const [from, to] = required(bounds[index], "an item extent");
                    if (from <= right && to >= left) {found.add(index);}
                }
            }
            return [...found].sort((a, b) => a - b).map(index => required(items[index], "a spatial item"));
        },
    };
}

/** Indexes rectangles by their horizontal extent. */
export function spatialRects<T extends Rect>(items: readonly T[]): Spatial<T>
{
    return spatial(items, r => [r.x, r.x + r.width]);
}
