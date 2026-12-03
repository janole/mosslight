import type { Level, Point, Rect, Segment } from "./types.ts";

// Coordinates in a segment are relative to its left edge. Entry and exit are ground heights there.
//
// Each piece of art draws from its own seed. The crossing was once painted from one random stream
// per kind (banks 6724, bridge and landing 32814, ruins 5521), so the large seeds below are where
// that stream stood when the piece began: they keep the art pixel-identical. New pieces can use
// any seed.
const bridge: Segment = {
    width: 432,
    entryY: 180,
    exitY: 180,
    checkpoints: [{ x: 74, y: 180 }],
    banks: [{ x: 0, y: 180, width: 98, height: 90, seed: 6724 }],
    rivers: [{ x: 98, y: 227, width: 334, height: 43, seed: 842 }],
    decks: [{ x: 98, y: 180, width: 334, height: 7, postBase: 230, seed: 32814 }],
    trees: [{ x: -16, y: 180, scale: 0.8, facing: -1, seed: 438 }],
};
const gap: Segment = {
    width: 220,
    entryY: 180,
    exitY: 170,
    banks: [{ x: 0, y: 180, width: 188, height: 90, seed: 2679794783 }],
    jumpEdges: [{ x: 188, y: 180 }],
    trees: [{ x: 19, y: 180, scale: 1.05, facing: 1, seed: 811 }],
    // Ruins sit in gaps of the big trees: the arch under open sky on this bank, and on the next
    // the pier and stump either side of the east trunk and below its lowest limbs.
    ruins: [{ kind: "brokenArch", x: 108, y: 180, seed: 5521 }],
};
const sanctuary: Segment = {
    width: 388,
    entryY: 170,
    exitY: 170,
    banks: [{ x: 0, y: 170, width: 388, height: 100, seed: 2843846676 }],
    landings: [
        {
            x: 202,
            y: 130,
            width: 150,
            height: 40,
            seed: 4214308772,
            holds: [{ x: 188, y: 127, width: 14, height: 43 }],
        },
    ],
    arches: [{ x: 202, y: 81, width: 150, height: 49, seed: 46295374 }],
    trees: [
        { x: 82, y: 170, scale: 0.76, facing: -1, seed: 362 },
        { x: 379, y: 170, scale: 0.96, facing: 1, seed: 995 },
    ],
    ruins: [
        { kind: "pier", x: 28, y: 170, seed: 1383962893 },
        { kind: "wall", x: 106, y: 170, seed: 1059918501 },
        { kind: "rubble", x: 179, y: 170, seed: 3706619604 },
    ],
};
// The aqueduct carries the path over water too wide to jump. Two ropes hang from the soffit of its
// arch: grab one with Up on the way past, climb, and leap on to the next.
const aqueduct: Segment = {
    width: 400,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 16, y: 170 }],
    banks: [
        { x: 0, y: 170, width: 120, height: 100, seed: 7101 },
        { x: 270, y: 170, width: 130, height: 100, seed: 7102 },
    ],
    rivers: [{ x: 120, y: 227, width: 150, height: 43, seed: 7103 }],
    jumpEdges: [{ x: 120, y: 170 }],
    // Rope anchors sit on the arch's soffit, 30 px either side of its crown.
    arches: [{ x: 105, y: 50, width: 180, height: 120, seed: 7104 }],
    ropes: [
        { x: 165, y: 74, length: 124 },
        { x: 225, y: 74, length: 124 },
    ],
    trees: [{ x: 388, y: 170, scale: 0.9, facing: -1, seed: 7105 }],
    ruins: [{ kind: "pier", x: 318, y: 170, seed: 7106 }],
};

/** How far above the soles a hanging traveler's hands are. */
export const ropeReach = 22;

/** The finish is local to the last segment. Align each entry with the preceding exit. */
export function assemble(segments: Segment[], finish: Point): Level
{
    const stage: Level = {
        width: 0,
        height: 270,
        finish,
        banks: [],
        decks: [],
        rivers: [],
        landings: [],
        arches: [],
        ruins: [],
        trees: [],
        ropes: [],
        checkpoints: [],
        jumpEdges: [],
        climbZones: [],
        solids: [],
    };
    let ground = segments[0]?.entryY ?? 0;
    for (const segment of segments)
    {
        const dx = stage.width,
            dy = ground - segment.entryY;
        function place<T extends Point>(p: T): T
        {
            return { ...p, x: p.x + dx, y: p.y + dy };
        }
        // Banks and rivers stand on the floor of the stage, so a raised segment keeps them reaching it.
        function grounded<T extends Rect>(r: T): T
        {
            const placed = place(r);
            return { ...placed, height: Math.max(r.height, stage.height - placed.y) };
        }
        stage.banks.push(...(segment.banks ?? []).map(grounded));
        stage.rivers.push(...(segment.rivers ?? []).map(grounded));
        stage.arches.push(...(segment.arches ?? []).map(place));
        stage.decks.push(...(segment.decks ?? []).map(d => ({ ...place(d), postBase: d.postBase + dy })));
        for (const local of segment.landings ?? [])
        {
            const landing = { ...place(local), holds: local.holds.map(place) };
            stage.landings.push(landing);
            stage.climbZones.push(
                ...landing.holds.map(z => ({ ...z, ledge: { x: landing.x, y: landing.y } })),
            );
        }
        for (const rope of (segment.ropes ?? []).map(place))
        {
            stage.ropes.push(rope);
            // Soles may range from where the hands reach the anchor to just past the rope's end.
            stage.climbZones.push({ x: rope.x - 1, y: rope.y + ropeReach, width: 3, height: rope.length - 14 });
        }
        stage.ruins.push(...(segment.ruins ?? []).map(place));
        stage.trees.push(...(segment.trees ?? []).map(place));
        stage.checkpoints.push(...(segment.checkpoints ?? []).map(place));
        stage.jumpEdges.push(...(segment.jumpEdges ?? []).map(place));
        stage.finish = place(finish);
        ground = segment.exitY + dy;
        stage.width += segment.width;
    }
    for (const [kind, pieces] of [
        ["bank", stage.banks],
        ["deck", stage.decks],
        ["landing", stage.landings],
    ] as const)
    {
        stage.solids.push(...pieces.map(p => ({ ...p, kind })));
    }
    return stage;
}

// A short step back down to the bridge's ground height, so crossings can repeat without climbing
// off the top of the screen. Only the long test stage uses it.
const step: Segment = {
    width: 60,
    entryY: 170,
    exitY: 180,
    banks: [
        { x: 0, y: 170, width: 30, height: 100, seed: 61 },
        { x: 30, y: 180, width: 30, height: 90, seed: 62 },
    ],
};

const crossing = [bridge, gap, sanctuary, aqueduct];
// Test stages: ?stage=double chains the crossing twice, for joins, checkpoints and the demo.
// ?stage=long repeats it ten times with a step down between, for chunked drawing on a stage about
// ten times today's width.
const stages: Partial<Record<string, Segment[]>> = {
    double: [...crossing, ...crossing],
    long: [...Array.from({ length: 9 }, () => [...crossing, step]).flat(), ...crossing],
};
const segments = stages[new URLSearchParams(location.search).get("stage") ?? ""] ?? crossing;
/** The stage being played, chosen by ?stage= and the crossing by default. */
export const level = assemble(segments, { x: 352, y: 170 });
