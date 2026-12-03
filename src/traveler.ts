import { required } from "./assert.ts";
import { forestPalettes, type Paint, paintKeyed, type Role } from "./palette.ts";
import type { Pose, Traveler } from "./types.ts";

// Pattern letters for the palette's cloth roles: hood, red, mid, shadow, dark, kit (boots and
// belt), face, brown and tan.
type ClothRole = "h" | "r" | "m" | "s" | "d" | "k" | "f" | "b" | "t";
const cloth: Record<ClothRole, Role> = {
    h: "hoodLit",
    r: "cloak",
    m: "cloakMid",
    s: "cloakShadow",
    d: "clothDark",
    k: "kit",
    f: "skin",
    b: "leather",
    t: "tan",
};

// Coordinates are relative to the soles. Each contour gives the upper corner,
// outer tip and lower corner of the cape, from the shoulder down to the hem.
// Patterns are rows of cloth roles, with "." left transparent.
type Pattern = string[];
type Vertex = [x: number, y: number];
type Contour = [upper: Vertex, tip: Vertex, lower: Vertex];
// An arm is an x offset and the rows drawn from the shoulder.
type Arm = [x: number, rows: Pattern];

function pose(
    headY: number,
    legs: Pattern,
    contour: Contour,
    reaching = false,
    lean = 0,
    arm: Arm = hanging,
): Pose
{
    const origin = 26;
    const height = -headY + Number(reaching);
    // Every palette key paints the same pixels in its own cloth colours.
    function drawPose(brush: CanvasRenderingContext2D, paint: Paint): void
    {
        brush.translate(origin, height);
        function rows(x: number, y: number, pattern: Pattern): void
        {
            pattern.forEach((row, i) =>
            {
                Array.from(row).forEach((pixel, j) =>
                {
                    if (pixel === ".") {return;}
                    brush.fillStyle = paint(cloth[pixel as ClothRole]);
                    brush.fillRect(x + j, y + i, 1, 1);
                });
            });
        }
        function wedge(a: Vertex, b: Vertex, c: Vertex, color: ClothRole): void
        {
            brush.fillStyle = paint(cloth[color]);
            const edges: [Vertex, Vertex][] = [
                [a, b],
                [b, c],
                [c, a],
            ];
            for (let y = Math.min(a[1], b[1], c[1]); y < Math.max(a[1], b[1], c[1]); y++)
            {
                const cuts: number[] = [];
                for (const [p, q] of edges)
                {
                    if (y < Math.min(p[1], q[1]) || y >= Math.max(p[1], q[1])) {continue;}
                    cuts.push(p[0] + ((q[0] - p[0]) * (y + 0.5 - p[1])) / (q[1] - p[1]));
                }
                const left = Math.round(Math.min(...cuts));
                brush.fillRect(left, y, Math.round(Math.max(...cuts)) - left, 1);
            }
        }

        rows(-7, -legs.length, legs);
        const neck: Vertex = [lean, headY + 8];
        const chest: Vertex = [3, Math.max(headY + 17, -legs.length + 1)];
        const [upper, tip, lower] = contour.map(([x, y]): Vertex => [x, Math.round(y)]) as Contour;
        wedge(neck, upper, tip, "r");
        wedge(neck, tip, lower, "m");
        wedge(neck, lower, chest, "s");
        wedge(neck, [lower[0] + 2, lower[1] - 1], [1, chest[1]], "m");
        wedge(neck, chest, [3 + lean, headY + 10], "r");
        rows(-5 + lean, headY, [
            "...hhh",
            "..hrrrh",
            ".hrrrrrh",
            ".rrrmddd",
            "srrmdkff",
            "ssrmdkbf",
            ".ssmdkft",
            "..srrmdd",
            ".rhhrms",
            "..msssd",
        ]);
        if (reaching)
        {
            rows(1, headY - 1, ["..ff", "..fb", "..dk", ".sk", ".sk", "ss"]);
        }
        else
        {
            rows(Math.ceil(lean / 2) + arm[0], headY + 12, arm[1]);
        }
    }
    // The traveler keeps the forest's cloth colours in every scene.
    return { image: paintKeyed(forestPalettes, 33, height, drawPose), origin };
}

const hanging: Arm = [0, [".ms", ".sd", "..tf", "..bb"]];
// A running arm at swing s, from -1 (back) to 1 (forward): the sleeve hangs
// from a fixed shoulder, the elbow trails and the hand reaches furthest,
// rising a pixel at the front of the swing.
function swungArm(s: number): Arm
{
    const pixels: [x: number, y: number, color: ClothRole][] = [
        [1, 0, "m"],
        [2, 0, "s"],
    ];
    const elbow = 1 + Math.round(s > 0 ? 1.2 * s : 1.5 * s);
    pixels.push([elbow, 1, "s"], [elbow + 1, 1, "d"]);
    const hand = 2 + Math.round(s > 0 ? 2 * s : 3 * s);
    const lift = Math.round(0.6 * Math.max(0, s));
    pixels.push(
        [hand, 2 - lift, "t"],
        [hand + 1, 2 - lift, "f"],
        [hand, 3 - lift, "b"],
        [hand + 1, 3 - lift, "b"],
    );
    const left = Math.min(...pixels.map(([x]) => x));
    const grid = Array.from({ length: 4 }, (): (ClothRole | undefined)[] => []);
    for (const [x, y, color] of pixels) {required(grid[y], "an arm row")[x - left] = color;}
    return [left, grid.map(row => Array.from(row, color => color ?? ".").join(""))];
}
const planted: Pattern = [
    "....dddbbb",
    "....kb..tb",
    "....kb..bb",
    "....bb..bd",
    "....dk..dk",
    "...bkk..bkk",
    "...kkk..kkk",
];
const extended: Pattern = [
    "....dddbbb",
    "...dd...tb",
    "..bb....bb",
    ".bd......b",
    "dk.......d",
    "kk.......bkk",
    ".........kkk",
];
const gathered: Pattern = [
    ".....ddbb",
    "......dbb",
    ".....kbd",
    ".....kkb",
    ".......b",
    ".......dk",
    ".......kkk",
];
const tucked: Pattern = ["...dddbbbb", "...dbb..tb", "..dk...bb", ".kk...bd", "......kkk"];
const idlePeriod = 2.4;
const idlePoses = Array.from({ length: 48 }, (_, frame) =>
{
    const phase = (frame * 2 * Math.PI) / 48;
    const shoulder = Math.sin(phase);
    const fold = Math.sin(phase - 0.8);
    const hem = Math.sin(phase - 1.6);
    return pose(-25, planted, [
        [-7.5 + 0.8 * shoulder, -14],
        [-12 + 1.6 * fold, -5],
        [-6 + 1.4 * hem, -3],
    ]);
});
// While running the cape streams behind on its own slow ripple, decoupled
// from the four-step leg cycle so it trails the stride instead of flapping.
// The hood, neck and arm shift ahead of the hips to lean into the run.
const runLegs: [headY: number, legs: Pattern][] = [
    [-23, extended],
    [-24, gathered],
    [-23, [".....ddbbb", ".....db..b", "....tb..bd", "...bb...kk", "..bd", "..dk", ".kkk"]],
    [-24, gathered],
];
const runLean = 2;
const rippleLength = 60;
const rippleFrames = 20;
const armFrames = 12;
const runPoses = new Map<string, Pose>();
// The arm swings on a smooth curve over the 28 px leg cycle, forward at the
// first stride pose and back at the third.
function runPose(stride: number): Pose
{
    const leg = Math.floor(stride / 7) % runLegs.length;
    const ripple = Math.floor((stride / rippleLength) * rippleFrames) % rippleFrames;
    const arm = Math.floor((stride / 28) * armFrames) % armFrames;
    const key = leg + "," + ripple + "," + arm;
    let cached = runPoses.get(key);
    if (!cached)
    {
        const [headY, legs] = required(runLegs[leg], "a run leg");
        const phase = (ripple * 2 * Math.PI) / rippleFrames;
        const swing = Math.cos(((arm - 1) * 2 * Math.PI) / armFrames);
        cached = pose(
            headY,
            legs,
            [
                [-10.5 + 0.4 * Math.sin(phase), -12.5],
                [-19 + 0.8 * Math.sin(phase - 1), -12 + 1.2 * Math.sin(phase - 1)],
                [-9 + 0.8 * Math.sin(phase - 2), -5 + 0.5 * Math.sin(phase - 2)],
            ],
            false,
            runLean,
            swungArm(swing),
        );
        runPoses.set(key, cached);
    }
    return cached;
}
const pushOff = pose(-24, extended, [
    [-8, -13],
    [-14, -3],
    [-6, -2],
]);
const apex = pose(-21, tucked, [
    [-12, -12],
    [-20, -13],
    [-10, -5],
]);
const falling = pose(-23, planted, [
    [-10, -19],
    [-18, -22],
    [-10, -9],
]);
const landing = pose(-21, planted, [
    [-9, -14],
    [-17, -18],
    [-11, -6],
]);
const dashPose = pose(-19, extended, [
    [-14, -12],
    [-26, -14],
    [-17, -6],
]);
const climbPoses = [
    pose(
        -23,
        tucked,
        [
            [-6, -12],
            [-9, -3],
            [-4, -3],
        ],
        true,
    ),
    pose(
        -24,
        gathered,
        [
            [-7, -13],
            [-10, -5],
            [-4, -3],
        ],
        true,
    ),
];

/** Picks the pre-drawn frame for the traveler's current state. */
export function travelerPose(t: Traveler): Pose
{
    if (t.climbing) {return required(climbPoses[Math.floor(t.y / 5) % 2], "a climb pose");}
    if (t.dashTime > 0) {return dashPose;}
    if (!t.grounded)
    {
        if (t.vy < -55) {return pushOff;}
        if (t.vy > 55) {return falling;}
        return apex;
    }
    if (t.landingTime > 0) {return landing;}
    if (t.walking) {return runPose(t.stride);}
    return required(
        idlePoses[Math.floor((t.idleTime / idlePeriod) * idlePoses.length) % idlePoses.length],
        "an idle pose",
    );
}
