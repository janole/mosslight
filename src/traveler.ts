import { required } from "./assert.ts";
import { camera, ctx } from "./canvas.ts";
import { clock } from "./clock.ts";
import { color, drawKeyed, forestPalettes, type KeyedImage, type Paint, paintKeyed, repaintKeyed, type Role } from "./palette.ts";
import { drawScarfEnd, moveScarf } from "./scarf.ts";
import type { Point, Pose, Stroke, Traveler } from "./types.ts";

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

// Every pose fits this many rows above the soles (the idle head, or a climbing hand raised over
// the head), so one picture of this height holds any of them, standing on its bottom row.
const bodyHeight = 25;

function pose(
    headY: number,
    legs: Pattern,
    contour: Contour,
    reaching = false,
    lean = 0,
    arm: Arm | null = hanging,
): Pose
{
    const origin = 26;
    const height = -headY + Number(reaching);
    if (height > bodyHeight) {throw new Error(`A pose ${String(height)} px tall does not fit the traveler's picture.`);}
    // Every palette key paints the same pixels in its own cloth colours, clipped to the pose's own
    // rows as when each pose had a picture of its height.
    function drawPose(brush: CanvasRenderingContext2D, paint: Paint): void
    {
        brush.beginPath();
        brush.rect(0, bodyHeight - height, 33, height);
        brush.clip();
        brush.translate(origin, bodyHeight);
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
        else if (arm)
        {
            rows(Math.ceil(lean / 2) + arm[0], headY + 12, arm[1]);
        }
    }
    // The traveler keeps the forest's cloth colours in every scene.
    return {
        draw: drawPose,
        origin,
        shoulder: { x: Math.ceil(lean / 2) + 1, y: headY + 12 },
        neck: { x: lean, y: headY + 7 },
    };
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
// A body frame: everything of a pose but the cape, which the traveler eases toward the contour
// the frame asks for. Body names its frame in the pose cache.
interface Frame {
    body: string;
    headY: number;
    legs: Pattern;
    cape: Contour;
    reaching?: boolean;
    lean?: number;
    arm?: Arm | null;
}

const idlePeriod = 2.4;
// Standing, the cape breathes on one slow wave from the shoulder down to the hem.
function idleCape(idleTime: number): Contour
{
    const phase = (idleTime / idlePeriod) * 2 * Math.PI;
    return [
        [-7.5 + 0.8 * Math.sin(phase), -14],
        [-12 + 1.6 * Math.sin(phase - 0.8), -5],
        [-6 + 1.4 * Math.sin(phase - 1.6), -3],
    ];
}
// While running the cape streams behind on one long, slow wave that travels from the shoulder to
// the hem, decoupled from the four-step leg cycle so it trails the stride instead of flapping.
// The hood, neck and arm shift ahead of the hips to lean into the run.
const runLegs: [headY: number, legs: Pattern][] = [
    [-23, extended],
    [-24, gathered],
    [-23, [".....ddbbb", ".....db..b", "....tb..bd", "...bb...kk", "..bd", "..dk", ".kkk"]],
    [-24, gathered],
];
const runLean = 2;
const runWave = 112;
const armFrames = 12;
function runCape(stride: number): Contour
{
    const phase = (stride / runWave) * 2 * Math.PI;
    return [
        [-10.5 + 0.5 * Math.sin(phase), -12.5],
        [-19 + 1.2 * Math.sin(phase - 1.2), -11.5 + 1.8 * Math.sin(phase - 1.2)],
        [-9 + 1 * Math.sin(phase - 2.4), -5 + 0.8 * Math.sin(phase - 2.4)],
    ];
}
// The arm swings on a smooth curve over the 28 px leg cycle, forward at the first stride pose and
// back at the third.
function runFrame(stride: number, armless: boolean): Frame
{
    const leg = Math.floor(stride / 7) % runLegs.length;
    const arm = Math.floor((stride / 28) * armFrames) % armFrames;
    const [headY, legs] = required(runLegs[leg], "a run leg");
    return {
        body: "run" + leg + "," + (armless ? "net" : arm),
        headY,
        legs,
        cape: runCape(stride),
        lean: runLean,
        arm: armless ? null : swungArm(Math.cos(((arm - 1) * 2 * Math.PI) / armFrames)),
    };
}

// In the air the cape follows the vertical speed: it trails low on the rise, floats behind at the
// top and lifts and spreads on the way down, a little behind and above the shoulders, like a
// parachute.
const riseCape: Contour = [[-8, -13], [-14, -3], [-6, -2]];
const apexCape: Contour = [[-11, -12], [-19, -9], [-10, -4]];
const fallCape: Contour = [[-10, -15], [-19, -16], [-11, -6]];
const riseSpeed = 150;
const fallSpeed = 120;
function blend(a: Contour, b: Contour, u: number): Contour
{
    const e = u * u * (3 - 2 * u);
    return a.map(([x, y], i) =>
    {
        const [bx, by] = required(b[i], "a contour vertex");
        return [x + (bx - x) * e, y + (by - y) * e];
    }) as Contour;
}
function airCape(vy: number, time: number): Contour
{
    if (vy <= 0) {return blend(riseCape, apexCape, Math.max(0, 1 + vy / riseSpeed));}
    const fall = Math.min(1, vy / fallSpeed);
    const [upper, [tx, ty], [lx, ly]] = blend(apexCape, fallCape, fall);
    // A falling cape catches the air and ripples gently along its hem.
    const flutter = fall * Math.sin(time * 4.5);
    return [upper, [tx, ty + 0.8 * flutter], [lx + 0.6 * Math.sin(time * 4.5 - 1), ly]];
}

// Picks the body frame and target cape for the traveler's current state; armless while the net is out.
function travelerFrame(t: Traveler, armless: boolean, time: number): Frame
{
    const arm = armless ? null : hanging;
    const net = armless ? "net" : "";
    if (t.climbing)
    {
        const high = Math.floor(t.y / 5) % 2 === 1;
        return high
            ? { body: "climb1", headY: -24, legs: gathered, cape: [[-7, -13], [-10, -5], [-4, -3]], reaching: true }
            : { body: "climb0", headY: -23, legs: tucked, cape: [[-6, -12], [-9, -3], [-4, -3]], reaching: true };
    }
    if (t.dashTime > 0)
    {
        return { body: "dash" + net, headY: -19, legs: extended, cape: [[-14, -12], [-26, -14], [-17, -6]], arm };
    }
    if (!t.grounded)
    {
        const cape = airCape(t.vy, time);
        if (t.vy < -55) {return { body: "rise" + net, headY: -24, legs: extended, cape, arm };}
        if (t.vy > 55) {return { body: "fall" + net, headY: -23, legs: planted, cape, arm };}
        return { body: "apex" + net, headY: -21, legs: tucked, cape, arm };
    }
    if (t.landingTime > 0)
    {
        return { body: "land" + net, headY: -21, legs: planted, cape: [[-9, -13], [-16, -10], [-10, -5]], arm };
    }
    if (t.walking) {return runFrame(t.stride, armless);}
    return { body: "idle" + net, headY: -25, legs: planted, cape: idleCape(t.idleTime), arm };
}

// The cape's vertices each follow their target on a damped spring, the shoulder quickest and the
// hem slowest, so turns, landings, starts and stops blend and a change travels down the cloth.
// A traveler set afresh (a respawn, the baseline harness) or a jump in time snaps it in place.
const stiffness = [20, 12, 10];
const damping = 0.8;
// A drawn vertex holds still until the eased one has moved this far, so no hem pixel flickers;
// it then moves on a quarter-pixel grid.
const hold = 0.5;
const grid = 4;
interface Cape {
    traveler: Traveler | null;
    time: number;
    facing: number;
    at: number[];
    speed: number[];
    drawn: number[];
}
const cape: Cape = { traveler: null, time: 0, facing: 1, at: [], speed: [], drawn: [] };

function easeCape(t: Traveler, target: Contour, time: number): Contour
{
    const goal = target.flat();
    const dt = time - cape.time;
    if (cape.traveler !== t || dt < 0 || dt > 0.25)
    {
        cape.at = [...goal];
        cape.speed = goal.map(() => 0);
        cape.drawn = [...goal];
    }
    else
    {
        // A turn flips the cloth to the new back, still close to the body, to swing out from there.
        if (t.facing !== cape.facing)
        {
            cape.at = cape.at.map((v, i) => (i % 2 === 0 ? v * 0.3 : v));
            cape.speed = cape.speed.map(() => 0);
        }
        const steps = Math.ceil(dt * 120);
        for (let s = 0; s < steps; s++)
        {
            const h = dt / steps;
            goal.forEach((g, i) =>
            {
                const w = required(stiffness[Math.floor(i / 2)], "a cape stiffness");
                const at = required(cape.at[i], "a cape vertex");
                const speed = required(cape.speed[i], "a cape speed");
                const v = speed + (w * w * (g - at) - 2 * damping * w * speed) * h;
                cape.speed[i] = v;
                cape.at[i] = at + v * h;
            });
        }
        cape.drawn = cape.drawn.map((d, i) =>
        {
            const at = required(cape.at[i], "a cape vertex");
            return Math.abs(at - d) < hold ? d : Math.round(at * grid) / grid;
        });
    }
    cape.traveler = t;
    cape.time = time;
    cape.facing = t.facing;
    const d = cape.drawn;
    return [
        [required(d[0], "x"), required(d[1], "y")],
        [required(d[2], "x"), required(d[3], "y")],
        [required(d[4], "x"), required(d[5], "y")],
    ];
}

// The traveler's one picture, repainted in place whenever the body frame or the drawn cape
// changes. The flowing cape makes nearly every frame a new pose, so a picture per pose would make
// canvases faster than the browser lets go of them; a long run then exhausts its graphics memory.
let current: Pose | null = null;
let currentKey = "";
const body: KeyedImage = paintKeyed(forestPalettes, 33, bodyHeight, (g, paint) =>
{
    required(current, "a pose").draw(g, paint);
});
// The cape leans with the wind: blowing at the traveler's back it streams further out behind and
// a little higher, blowing from behind it folds in. Wind is in px/s, negative blowing west.
function windblown([upper, tip, lower]: Contour, wind: number, facing: number): Contour
{
    const ahead = wind * facing;
    const lean = (x: number, gain: number): number => x + Math.max(-2.5, Math.min(2.5, gain * ahead));
    return [
        [lean(upper[0], 0.03), upper[1]],
        [lean(tip[0], 0.08), tip[1] - Math.min(1.5, 0.05 * Math.max(0, -ahead))],
        [lean(lower[0], 0.05), lower[1]],
    ];
}

function travelerPose(t: Traveler, armless: boolean, time: number, wind: number): Pose
{
    const frame = travelerFrame(t, armless, time);
    const contour = easeCape(t, wind === 0 ? frame.cape : windblown(frame.cape, wind, t.facing), time);
    const key = frame.body + ":" + contour.flat().join(",");
    if (!current || key !== currentKey)
    {
        current = pose(frame.headY, frame.legs, contour, frame.reaching, frame.lean, frame.arm === undefined ? hanging : frame.arm);
        currentKey = key;
        repaintKeyed(body, body.paint);
    }
    return current;
}

/** How long a swing of the net takes, in seconds. */
export const swingDuration = 0.24;

// The swing's angle around the shoulder, in radians (0 ahead, a quarter turn up), u from 0 at the
// start of the swing to 1 at its end. Both start behind the back. The forehand dips to the waist
// as it comes through, reaches chest height in front and follows through upward; the serve goes
// up and over the head and down forward; the low sweep goes down past the feet and skims the
// ground ahead.
const sweeps: Record<Stroke, number> = { forehand: 205, serve: -235, low: 150 };
function swingAngle(stroke: Stroke, u: number): number
{
    const v = Math.min(1, Math.max(0, u));
    const e = v * v * (3 - 2 * v);
    return ((200 + sweeps[stroke] * e) * Math.PI) / 180;
}

function swingProgress(t: Traveler, ago = 0): number
{
    return t.swing > 0 ? 1 - (t.swing + ago) / swingDuration : 1;
}

// The forehand sweeps an ellipse around the shoulder, 14 px across and 7 deep, so the handle
// foreshortens as it passes the body; the serve a 14 px circle; the low sweep an ellipse 9 deep,
// which brings the hoop down to the ground. Relative to the shoulder, facing east.
const depths: Record<Stroke, number> = { forehand: 7, serve: 14, low: 9 };
function hoopOffset(stroke: Stroke, u: number): Point
{
    const a = swingAngle(stroke, u);
    return { x: Math.cos(a) * 14, y: -Math.sin(a) * depths[stroke] };
}

/** Whether the net has come round in front far enough to catch: the forehand and the low sweep once it is ahead, the serve once it is overhead. */
export function netInFront(t: Traveler): boolean
{
    return t.swing > 0 && Math.cos(swingAngle(t.stroke, swingProgress(t))) >= (t.stroke === "serve" ? -0.3 : -0.1);
}

// The net arm in 16 directions: the sleeve from the shoulder and the hand 2 px out, where the
// handle starts. Each frame is 7 × 7 with the shoulder in its middle.
const netArms = Array.from({ length: 16 }, (_, k): KeyedImage =>
    paintKeyed(forestPalettes, 7, 7, (g, paint) =>
    {
        const a = (k * Math.PI) / 8;
        const parts: [distance: number, role: Role][] = [
            [0, "cloakMid"],
            [1, "cloakShadow"],
            [2, "skin"],
        ];
        for (const [d, role] of parts)
        {
            g.fillStyle = paint(role);
            g.fillRect(3 + Math.round(d * Math.cos(a)), 3 + Math.round(d * Math.sin(a)), 1, 1);
        }
    }),
);

function worldPixel(x: number, y: number, role: Role): void
{
    ctx.fillStyle = color(role);
    ctx.fillRect(Math.round(x - camera.x), Math.round(y), 1, 1);
}

// The rim, 7 px round, as offsets from the hoop's middle.
const rim: [number, number][] = [
    [-1, -3], [0, -3], [1, -3], [-2, -2], [2, -2], [-3, -1], [3, -1], [-3, 0],
    [3, 0], [-3, 1], [3, 1], [-2, 2], [2, 2], [-1, 3], [0, 3], [1, 3],
];

// The handle from the hand to the rim, a checkered mesh across the hoop and a short tapering bag
// that trails against the motion while swinging and hangs down once the net stops.
function drawNet(t: Traveler, shoulder: Point, flash: boolean): void
{
    const u = swingProgress(t);
    const offset = hoopOffset(t.stroke, u);
    const hx = shoulder.x + offset.x * t.facing;
    const hy = shoulder.y + offset.y;
    const length = Math.hypot(offset.x, offset.y);
    for (let d = 3; d < length - 2.5; d += 0.7)
    {
        worldPixel(shoulder.x + (offset.x * t.facing * d) / length, shoulder.y + (offset.y * d) / length, "leather");
    }
    let bx = 0;
    let by = 1;
    if (t.swing > 0)
    {
        const before = hoopOffset(t.stroke, swingProgress(t, 1 / 60));
        const vx = (offset.x - before.x) * t.facing;
        const vy = offset.y - before.y;
        const v = Math.hypot(vx, vy);
        if (v > 0.3)
        {
            const n = Math.hypot(-vx / v, -vy / v + 0.4);
            bx = -vx / v / n;
            by = (-vy / v + 0.4) / n;
        }
    }
    const mesh: Role = flash ? "firefly" : "foam";
    for (let k = 1; k <= 5; k++)
    {
        const half = Math.max(0, 2.5 - k * 0.5);
        const cx = hx + bx * (2 + k);
        const cy = hy + by * (2 + k);
        for (let w = -half; w <= half; w += 1)
        {
            const qx = cx - by * w;
            const qy = cy + bx * w;
            if ((Math.round(qx) + Math.round(qy)) % 2 === 0) {worldPixel(qx, qy, mesh);}
        }
    }
    for (const [dx, dy] of rim) {worldPixel(hx + dx, hy + dy, flash ? "firefly" : "tan");}
    for (let dy = -2; dy <= 2; dy++)
    {
        for (let dx = -2; dx <= 2; dx++)
        {
            if (Math.abs(dx) + Math.abs(dy) <= 3 && (dx + dy) % 2 === 0) {worldPixel(hx + dx, hy + dy, mesh);}
        }
    }
}

/** The air a scene gives the traveler: its wind (px/s at a time, negative blowing west, null for still air) and whether a scarf is worn. */
export interface Air {
    wind: ((time: number) => number) | null;
    scarf: boolean;
}

// The scarf wraps the collar row from the back of the neck to under the chin, its knot at the back.
function drawScarfWrap(neck: Point): void
{
    ctx.fillStyle = color("neckScarfShade");
    ctx.fillRect(neck.x - 3, neck.y, 1, 2);
    ctx.fillRect(neck.x + 1, neck.y, 1, 1);
    ctx.fillStyle = color("neckScarf");
    ctx.fillRect(neck.x - 2, neck.y, 3, 1);
}

/** Draws the traveler at its soles, shifted by sway, in the scene's air; while the net is out, the net and the arm holding it too, lit by flash after a catch. */
export function drawTraveler(t: Traveler, sway: number, flash: boolean, air: Air): void
{
    const netOut = !t.climbing && (t.swing > 0 || t.netHold > 0);
    const time = clock.play;
    const { origin, shoulder, neck } = travelerPose(t, netOut, time, air.wind ? air.wind(time) : 0);
    const x = Math.round(t.x - camera.x) + sway;
    const y = Math.round(t.y);
    if (air.scarf)
    {
        // The loose end hangs from the knot; its pixel centre in the world.
        const knot = { x: x + camera.x + t.facing * (neck.x - 2.5), y: y + neck.y + 0.5 };
        moveScarf(t, knot, time, air.wind ?? ((): number => 0));
    }
    // The shoulder pixel's left edge in the world; a traveler facing west is drawn mirrored.
    const at = { x: t.x + sway + (t.facing > 0 ? shoulder.x : -shoulder.x - 1), y: t.y + shoulder.y };
    const offset = hoopOffset(t.stroke, swingProgress(t));
    // The net and its arm pass behind the body while they are behind the back.
    const behind = netOut && offset.x < -1;
    const arm = netArms[(Math.round(Math.atan2(offset.y, offset.x) / (Math.PI / 8)) + 16) % 16];
    function drawArm(): void
    {
        if (!arm) {return;}
        drawNet(t, at, flash);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(t.facing, 1);
        drawKeyed(ctx, arm, shoulder.x - 3, shoulder.y - 3);
        ctx.restore();
    }
    if (behind) {drawArm();}
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(t.facing, 1);
    drawKeyed(ctx, body, -origin, -bodyHeight);
    if (air.scarf) {drawScarfWrap(neck);}
    ctx.restore();
    // The loose end lies over the cape it streams across.
    if (air.scarf) {drawScarfEnd();}
    if (netOut && !behind) {drawArm();}
}
