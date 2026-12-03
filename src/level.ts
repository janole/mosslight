import type { Level } from "./types.ts";

// Positions are world pixels. Spawn and finish points sit at foot height.
export const level: Level = {
    width: 1040,
    height: 270,
    spawn: { x: 74, y: 180 },
    finish: { x: 930, y: 130 },
    river: { x: 98, y: 227, width: 334, height: 43 },
    solids: [
        { kind: "bank", x: 0, y: 180, width: 98, height: 90 },
        { kind: "deck", x: 98, y: 180, width: 334, height: 7 },
        { kind: "bank", x: 432, y: 180, width: 188, height: 90 },
        { kind: "bank", x: 652, y: 170, width: 388, height: 100 },
        { kind: "landing", x: 854, y: 130, width: 150, height: 40 }
    ],
    climbZones: [{ x: 840, y: 127, width: 14, height: 43 }],
    arch: { x: 854, y: 81, width: 150, height: 49 }
};
