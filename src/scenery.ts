import { required } from "./assert.ts";
import { weather } from "./atmosphere.ts";
import { type Brush, camera, canvas, ctx, type Random,seededRandom } from "./canvas.ts";
import { measured, type Pass, type Piece, pieces, streamPiece } from "./chunks.ts";
import { clock } from "./clock.ts";
import { level } from "./level.ts";
import { blendedImage, type KeyedImage, type Paint, paintKeyed, type PalettePair } from "./palette.ts";
import type { Color, Facing, SeededRect } from "./types.ts";

/** How fast the sky and its clouds scroll with the camera. */
export const skyRate = 0.04;

function sunset(g: CanvasRenderingContext2D, left: number, right: number, paint: Paint): void
{
    const gradient = g.createLinearGradient(0, 0, 0, 160);
    gradient.addColorStop(0, paint("skyTop"));
    gradient.addColorStop(0.35, paint("skyHigh"));
    gradient.addColorStop(0.7, paint("skyLow"));
    gradient.addColorStop(1, paint("horizon"));
    g.fillStyle = gradient;
    g.fillRect(left, 0, right - left, canvas.height);
    if (right <= 240 || left >= 320) {return;}
    const glow = g.createRadialGradient(280, 55, 14, 280, 55, 40);
    glow.addColorStop(0, paint("sunGlow"));
    glow.addColorStop(1, paint("sunGlowEdge"));
    g.fillStyle = glow;
    g.fillRect(240, 15, 80, 80);
    const bayer = [
        [0, 8, 2, 10],
        [12, 4, 14, 6],
        [3, 11, 1, 9],
        [15, 7, 13, 5],
    ];
    for (let y = -23; y <= 23; y++)
    {
        for (let x = -23; x <= 23; x++)
        {
            const radius = Math.hypot(x, y);
            const threshold = (required(bayer[(55 + y) % 4]?.[(280 + x) % 4], "a dither step") + 0.5) / 16;
            if (radius > 23 - threshold * 7) {continue;}
            g.fillStyle = radius <= 16 ? paint("sunDisc") : paint("sunHalo");
            g.fillRect(280 + x, 55 + y, 1, 1);
        }
    }
}

// The cloud bands and their storm shadow, painted once per palette pair.
function cloudStrips(pair: PalettePair): [storm: KeyedImage, clouds: KeyedImage]
{
    const cloudStrip = paintKeyed(pair, 768, 113, (g, paint) =>
    {
        const strip = g.canvas;
        const random = seededRandom(782);
        for (let i = 0; i < 80; i++)
        {
            const start = Math.floor(random() * strip.width);
            const y = 2 + Math.floor(random() * 107);
            const span = 8 + Math.floor(random() * 53);
            const crest = Math.floor((random() * span) / 3);
            // Paint overhanging ends into the opposite edge of the tile.
            for (const x of [start - strip.width, start, start + strip.width])
            {
                g.fillStyle = y < 59 ? paint("cloudHigh") : paint("cloudLow");
                g.fillRect(x, y, span, 2);
                g.fillRect(x + crest, y - 2, Math.floor(span * 0.58), 2);
                g.fillStyle = y < 59 ? paint("cloudHighLit") : paint("cloudLowLit");
                g.fillRect(x - 3, y + 2, Math.ceil(span * 0.7), 1);
            }
        }
    });

    // The same bands, spread a few pixels downward and filled with a rain-grey shadow, so a shower
    // gives them a heavy underside rather than an outline. Only the bands' shape is used, so either
    // key of the cloud strip will do.
    const stormStrip = paintKeyed(pair, cloudStrip.width, cloudStrip.height, (g, paint) =>
    {
        const strip = g.canvas;
        for (const [dx, dy] of [
            [0, 0],
            [0, 1],
            [0, 2],
            [-1, 1],
            [1, 2],
            [0, 3],
        ] as const)
        {
            for (const wrap of [-strip.width, 0, strip.width])
            {g.drawImage(cloudStrip.images.clear, dx + wrap, dy);}
        }
        g.globalCompositeOperation = "source-in";
        const shade = g.createLinearGradient(0, 0, 0, strip.height);
        shade.addColorStop(0, paint("stormTop"));
        shade.addColorStop(1, paint("stormBase"));
        g.fillStyle = shade;
        g.fillRect(0, 0, strip.width, strip.height);
    });
    return [stormStrip, cloudStrip];
}

/** Draws the drifting cloud bands in a palette pair, darkening into the storm bank as the shower builds. */
export function clouds(pair: PalettePair): () => void
{
    const [stormStrip, cloudStrip] = cloudStrips(pair);
    return () =>
    {
        const shift = Math.round(clock.play * 1.6 - camera.x * skyRate) % cloudStrip.width;
        const storm = weather();
        ctx.save();
        for (const [keyed, alpha] of [
            [stormStrip, 0.88 * storm],
            [cloudStrip, 0.56 + 0.2 * storm],
        ] as const)
        {
            if (alpha <= 0) {continue;}
            const strip = blendedImage(keyed);
            ctx.globalAlpha = alpha;
            for (let x = shift > 0 ? shift - strip.width : shift; x < canvas.width; x += strip.width)
            {
                ctx.drawImage(strip, x, 0);
            }
        }
        ctx.restore();
    };
}

// Only the slopes rising toward the east catch the light; the rest keep the flat fill.
function ridgeShoulders(
    g: CanvasRenderingContext2D,
    left: number,
    right: number,
    ridge: (x: number) => number,
    color: Color,
): void
{
    g.fillStyle = color;
    for (let x = left; x < right; x++)
    {
        const rise = ridge(x - 2) - ridge(x + 2);
        if (rise < 0.6) {continue;}
        g.fillRect(x, Math.round(ridge(x)), 1, rise > 2 ? 2 : 1);
    }
}

const ridgeAt = (x: number): number =>
    141 + 11 * Math.sin(x / 68) + 8 * Math.sin(x / 26) + 2 * Math.cos(x / 7);
const foothillAt = (x: number): number => 139 + 5 * Math.sin(x / 39) + 4 * Math.cos(x / 19);

// One opening of the arcade: the underside steps up over it, down to the shared pier.
function bay(g: Brush, x: number, random: Random, paint: Paint): void
{
    g.fillStyle = paint("aqueduct");
    for (let u = 0; u < 23; u++)
    {
        const d = Math.abs(u - 11);
        const depth = d >= 9 ? 51 : 16 - Math.floor(Math.sqrt(81 - d * d));
        g.fillRect(x + u, 115, 1, depth);
    }
    g.fillStyle = paint("aqueductLit");
    g.fillRect(x, 114, 22, 1);
    g.fillRect(x + 20, 130, 1, 25);
    if (random() < 0.5) {g.fillRect(x + 2, 112, 3 + Math.floor(random() * 6), 2);}
}

function tower(g: Brush, x: number, top: number, w: number, paint: Paint): void
{
    g.fillStyle = paint("aqueduct");
    g.fillRect(x, top, w, 115 - top);
    g.fillRect(x - 1, top + 5, w + 2, 2);
    for (let u = 0; u < w; u++)
    {
        const h = Math.floor((1 - Math.abs((2 * u) / w - 1)) * w * 0.85);
        g.fillRect(x + u, top - h, 1, h);
    }
    g.fillStyle = paint("aqueductEdge");
    g.fillRect(x + 1, top + 8, 1, 113 - top);
    for (let u = 3; u < w - 1; u += 4)
    {
        g.fillStyle = paint("aqueductSlit");
        g.fillRect(x + u, top + 4, 2, Math.floor(w / 2));
        g.fillStyle = paint("aqueductSill");
        g.fillRect(x + u, top + 16, 2, 3);
    }
}

// A ridge with an arcade and towers, and a foothill that partly buries the piers, leaving
// openings of uneven heights. Bays and stones share one stream, in that order.
function aqueduct(width: number): Pass[]
{
    const random = seededRandom(1349);
    const bays: Piece[] = [];
    for (let x = 98; x < width - 18; x += 23)
    {
        if (x > 278 && x < 355) {continue;}
        const at = x;
        bays.push(
            streamPiece(random, (g, r, paint) =>
            {
                bay(g, at, r, paint);
            }),
        );
    }
    const towers = (
        [
            [144, 95, 5],
            [162, 84, 8],
            [174, 91, 16],
            [194, 65, 9],
            [239, 102, 5],
            [391, 89, 6],
            [442, 96, 12],
            [486, 77, 8],
        ] as const
    ).map(([x, top, w]) =>
        measured((g, paint) =>
        {
            tower(g, x, top, w, paint);
        }),
    );
    const stones: Piece[] = [];
    for (let i = 0; i < 90; i++)
    {
        const x = 102 + Math.floor(random() * (width - 125));
        if (x >= 282 && x < 374) {continue;}
        stones.push(
            streamPiece(random, (g, r, paint) =>
            {
                g.fillStyle = paint("foothillStone");
                g.fillRect(x, 116 + Math.floor(r() * 4), 2, 1);
            }),
        );
    }
    return [
        (g, left, right, paint) =>
        {
            g.fillStyle = paint("ridge");
            for (let x = left; x < right; x++)
            {
                const y = Math.round(ridgeAt(x));
                g.fillRect(x, y, 1, canvas.height - y);
            }
            ridgeShoulders(g, left, right, ridgeAt, paint("ridgeLit"));
        },
        pieces(bays),
        pieces(towers),
        (g, left, right, paint) =>
        {
            g.fillStyle = paint("foothill");
            for (let x = left; x < right; x++)
            {
                const y = Math.round(foothillAt(x));
                g.fillRect(x, y, 1, canvas.height - y);
            }
            ridgeShoulders(g, left, right, foothillAt, paint("foothillLit"));
        },
        pieces(stones),
    ];
}

function conifer(
    g: Brush,
    x: number,
    base: number,
    h: number,
    radius: number,
    shade: Color,
    light: Color,
): void
{
    g.fillStyle = shade;
    g.fillRect(x - 4, base, 9, canvas.height - base);
    for (let y = 0; y <= h; y++)
    {
        const r = Math.floor(((radius * y) / h) * (y % 5 === 0 ? 0.72 : 1));
        g.fillStyle = shade;
        g.fillRect(x - r, base - h + y, 2 * r + 1, 1);
        if (r > 0 && y % 5 === 1)
        {
            g.fillStyle = light;
            g.fillRect(x - r, base - h + y, 1, 1);
        }
    }
}

function woods(width: number, near: boolean): Pass[]
{
    const random = seededRandom(near ? 434 : 289);
    // A separate stream picks the taller trees, so every existing tree keeps its place and shape.
    const tall = seededRandom(near ? 9434 : 9289);
    const trees: Piece[] = [];
    for (let x = -8; x < width + 8; x += 2 + Math.floor(random() * 4))
    {
        const at = x;
        const base = Math.round((near ? 182 : 157) + 6 * Math.sin(x / 49) + 6 * Math.cos(x / 33));
        let h = 5 + Math.floor(random() * (near ? 23 : 17));
        const radius = 2 + Math.floor(h / 6);
        if (tall() < 0.07) {h += 5 + Math.floor(tall() * (near ? 6 : 4));}
        const height = h;
        trees.push(
            measured((g, paint) =>
            {
                const shade = near ? paint("nearConifer") : paint("farConifer");
                const light = near ? paint("nearConiferLit") : paint("farConiferLit");
                conifer(g, at, base, height, radius, shade, light);
            }),
        );
    }
    return [pieces(trees)];
}

// Knots give the trunk and each fork its own changing width in world pixels.
function growTree(
    g: Brush,
    baseX: number,
    baseY: number,
    scale: number,
    facing: Facing,
    seed: number,
    paint: Paint,
): void
{
    const random = seededRandom(seed);
    const px = (x: number): number => Math.round(baseX + x * scale * facing);
    const py = (y: number): number => Math.round(baseY + y * scale);
    function span(x: number, y: number, w: number, color: Color): void
    {
        const a = px(x),
            b = px(x + w);
        g.fillStyle = color;
        g.fillRect(Math.min(a, b), py(y), Math.max(1, Math.abs(b - a)), Math.max(1, py(y + 1) - py(y)));
    }
    // Each knot is [x, y, width] in tree units.
    function limb(knots: [x: number, y: number, width: number][]): void
    {
        for (let i = 1; i < knots.length; i++)
        {
            const [x, y, w] = required(knots[i - 1], "a limb knot");
            const [endX, endY, endW] = required(knots[i], "a limb knot");
            for (let row = y; row > endY; row--)
            {
                const t = (row - y) / (endY - y);
                const width = w + (endW - w) * t;
                const left = x + (endX - x) * t - width / 2;
                span(left, row, width, paint("bark"));
                if (width > 3) {span(left + width * 0.13, row, width * 0.34, paint("barkMid"));}
                if (width > 7 && Math.sin(row / 6 + i) > -0.5)
                {span(left + width * 0.22, row, width * 0.11, paint("barkLit"));}
            }
        }
    }
    limb([
        [0, 1, 29],
        [-4, -13, 17],
        [-2, -60, 14],
        [-9, -112, 11],
        [1, -154, 9],
        [-6, -197, 5],
    ]);
    const crowns: [x: number, y: number, radius: number][] = [
        [-6, -194, 45],
        [-33, -161, 46],
        [14, -146, 37],
    ];
    for (const [side, joint, reach] of [
        [-1, -40, 77],
        [1, -57, 46],
        [-1, -94, 106],
        [1, -106, 66],
        [-1, -133, 75],
        [1, -149, 49],
    ] as const)
    {
        const tip = side * (reach + Math.floor(random() * 9));
        const top = joint - 38 - Math.floor(random() * 18);
        const elbow = tip * 0.43;
        const middle = Math.floor((joint + top) / 2);
        limb([
            [-5, joint, 9],
            [elbow, middle, 5],
            [tip, top, 2],
        ]);
        limb([
            [elbow, middle, 4],
            [tip * 0.64, top - 12, 1],
        ]);
        crowns.push([tip, top - 2, 28 + random() * 11], [tip * 0.64, top - 14, 18]);
    }
    function leaves(cx: number, cy: number, radius: number): void
    {
        for (let i = 0; i < 54; i++)
        {
            const angle = random() * Math.PI * 2;
            const r = Math.sqrt(random());
            const x = cx + Math.cos(angle) * r * radius;
            const y = cy + Math.sin(angle) * r * radius * 0.4 - i / 12;
            const w = 4 + random() * 6;
            const shade =
                i < 20
                    ? paint("foliageDeep")
                    : i < 38
                        ? paint("foliageShadow")
                        : random() < 0.45
                            ? paint("foliageMid")
                            : paint("foliage");
            for (let dy = -3; dy <= 3; dy++)
            {
                const edge = w * (1 - 0.13 * Math.abs(dy));
                span(x - edge, y + dy, edge * 2, shade);
            }
            if (i > 38)
            {
                span(x - w + 2, y - 3, 3 + random() * 5, paint("foliageLit"));
                if (random() < 0.4) {span(x - w + 3, y - 4, 3, paint("foliageSun"));}
            }
        }
    }
    for (const crown of crowns) {leaves(...crown);}
}

function bankEarth(g: CanvasRenderingContext2D, bank: SeededRect, random: Random, paint: Paint): void
{
    // Overlapping pockets thin out into cool shadow below the root zone.
    for (let i = 0; i < bank.width * 0.6; i++)
    {
        const x = Math.floor(random() * bank.width);
        const y = Math.floor(random() ** 1.5 * bank.height);
        const w = 3 + random() * 18;
        const h = 2 + Math.floor(random() * 5);
        g.fillStyle =
            y < 30
                ? random() < 0.6
                    ? paint("earthWarm")
                    : paint("earthMid")
                : random() < 0.5
                    ? paint("earthCool")
                    : paint("earthDusk");
        for (let row = -h; row <= h; row++)
        {
            const span = Math.ceil(w * (1 - (row / (h + 1)) ** 2));
            g.fillRect(x - span + row, y + row, 2 * span, 1);
        }
    }
}

function bankRocks(g: CanvasRenderingContext2D, bank: SeededRect, random: Random, paint: Paint): void
{
    for (let i = 0; i < bank.width / 5; i++)
    {
        const x = Math.floor(random() * bank.width);
        const y = 8 + Math.floor(random() ** 1.4 * bank.height);
        const w = 3 + Math.floor(random() * 9);
        const h = Math.ceil(w * (0.25 + random() * 0.35));
        for (let row = 0; row < h; row++)
        {
            const inset = Math.abs(row - Math.floor(h / 2));
            g.fillStyle = row < h / 2 ? paint("rockLit") : paint("rockShadow");
            g.fillRect(x + inset, y + row, w - inset, 1);
        }
        g.fillStyle = y < 36 ? paint("rockEdgeLit") : paint("rockEdge");
        g.fillRect(x + Math.floor(h / 2), y, Math.ceil(w * 0.5), 1);
    }
}

function bankTurf(g: CanvasRenderingContext2D, bank: SeededRect, random: Random, paint: Paint): void
{
    for (let x = 0; x < bank.width; x++)
    {
        const depth = Math.round(5 + 2 * Math.sin(x / 8) + Math.cos(x / 3));
        g.fillStyle = paint("turf");
        g.fillRect(x, 0, 1, depth);
        g.fillStyle = paint("turfTop");
        g.fillRect(x, 0, 1, 2);
        if (Math.sin(x / 11) + random() > 0.2 || x < 5 || x >= bank.width - 5)
        {
            g.fillStyle = paint("turfSun");
            g.fillRect(x, 0, 1, 1);
        }
    }
}

function bankTufts(g: CanvasRenderingContext2D, bank: SeededRect, random: Random, paint: Paint): void
{
    for (let x = 5; x < bank.width - 6; x += 2 + Math.floor(random() * 5))
    {
        const rise = 1 + Math.round(1.5 + 1.5 * Math.sin(x / 8));
        const width = 2 + Math.floor(random() * 4);
        g.fillStyle = paint("tuft");
        g.fillRect(x, -rise + 1, width, rise + 1);
        g.fillStyle = paint("tuftLit");
        g.fillRect(x + 1, -rise, width - 1, 1);
    }
}

function bankRoots(g: CanvasRenderingContext2D, bank: SeededRect, random: Random, paint: Paint): void
{
    for (let base = 9; base < bank.width - 7; base += 14 + Math.floor(random() * 29))
    {
        const vine = random() < 0.36;
        const length = 11 + Math.floor(random() * 22);
        const bend = random() * 1.4 - 0.7;
        for (let row = 2; row < length; row++)
        {
            const x = base + Math.round(bend * row + Math.sin(row / 4) * 2);
            g.fillStyle = vine ? paint("vine") : paint("root");
            g.fillRect(x, row, row < 8 ? 2 : 1, 1);
            const side = row % 8 < 4 ? -1 : 1;
            if (vine && row % 4 === 0)
            {
                g.fillStyle = side < 0 ? paint("vineLeafLit") : paint("vineLeaf");
                g.fillRect(x + side * 2 - 1, row - 1, 3, 2);
                g.fillRect(x + side, row + 1, 1, 1);
            }
            else if (!vine && row % 9 === 0)
            {
                for (let n = 0; n < 5; n++) {g.fillRect(x + side * n, row + n, 1, 1);}
            }
        }
    }
}

function bankFerns(g: CanvasRenderingContext2D, bank: SeededRect, random: Random, paint: Paint): void
{
    for (let base = 15; base < bank.width - 12; base += 21 + Math.floor(random() * 24))
    {
        const fern = random() < 0.55;
        for (let stem = 0; stem < 7; stem++)
        {
            const lean = (stem - 3) * (1 + random() * 2);
            const h = 4 + Math.floor(random() * 7);
            g.fillStyle = required([paint("fernDark"), paint("fernMid"), paint("fernLit")][stem % 3], "a fern shade");
            for (let n = 0; n <= h; n++)
            {
                const x = base + Math.round(lean * (n / h) ** 1.5);
                g.fillRect(x, -n, 1, 1);
                if (fern && n > 1 && n < h && n % 2 === 0)
                {
                    const leaf = Math.ceil(3 * (1 - n / h));
                    g.fillRect(x - leaf, -n - 1, leaf * 2 + 1, 1);
                }
            }
        }
    }
}

/** The forest's bank: earth, buried rocks, turf, tufts, roots and ferns, from the bank's seed. */
export function bankside(g: CanvasRenderingContext2D, bank: SeededRect, paint: Paint): void
{
    const random = seededRandom(bank.seed);
    g.save();
    g.translate(bank.x, bank.y);
    g.beginPath();
    g.rect(0, -12, bank.width, bank.height + 12);
    g.clip();
    g.fillStyle = paint("earth");
    g.fillRect(0, 0, bank.width, bank.height);
    bankEarth(g, bank, random, paint);
    bankRocks(g, bank, random, paint);
    bankTurf(g, bank, random, paint);
    bankTufts(g, bank, random, paint);
    bankRoots(g, bank, random, paint);
    bankFerns(g, bank, random, paint);
    g.restore();
}

/** The sunset sky with its sun, the furthest layer. */
export function sky(): Pass[]
{
    return [sunset];
}
/** The aqueduct and the two bands of far woods, back to front, with their scroll rates. */
export const backdrop: { rate: number; build: (width: number) => Pass[] }[] = [
    { rate: 0.16, build: aqueduct },
    { rate: 0.29, build: width => woods(width, false) },
    { rate: 0.48, build: width => woods(width, true) },
];
/** The big trees, moving with the world. */
export function bigTrees(): Pass[]
{
    return [
        pieces(
            level.trees.map(tree =>
                measured((g, paint) =>
                {
                    growTree(g, tree.x, tree.y, tree.scale, tree.facing, tree.seed, paint);
                }),
            ),
        ),
    ];
}

function plantCluster(g: Brush, center: number, spread: number, random: Random, paint: Paint): void
{
    const rootY = canvas.height + 2;
    const height = 13 + random() * 35;
    for (let i = 0; i < spread; i++)
    {
        const offset = (random() * 2 - 1) * spread;
        const rootX = center + offset;
        const h = Math.ceil(5 + height * (1 - Math.abs(offset) / spread) * random());
        const bend = offset * 0.4 + (random() - 0.5) * 19;
        const leafy = random() < 0.36;
        const shade = random() < 0.7 ? paint("undergrowth") : paint("undergrowthLit");
        let nextLeaf = 5;
        let side = random() < 0.5 ? -1 : 1;
        for (let row = 0; row < h; row++)
        {
            const t = row / h;
            const x = Math.round(rootX + bend * t * t);
            const y = rootY - row;
            g.fillStyle = shade;
            g.fillRect(x, y, t < 0.55 ? 2 : 1, 1);
            if (leafy && row === nextLeaf)
            {
                const length = Math.ceil((6 + random() * 6) * (1 - 0.55 * t));
                for (let n = 0; n < length; n++)
                {
                    const thickness = 1 + Math.round(3 * Math.sin((Math.PI * n) / length));
                    g.fillRect(x + side * n, y - Math.floor(n * 0.6), 1, thickness);
                }
                side = -side;
                nextLeaf += 4 + Math.floor(random() * 3);
            }
        }
    }
}

/** Clusters of stalks share one stream: each cluster's spread and the gap after it come from it too. */
export function foreground(width: number): Pass[]
{
    const random = seededRandom(3107);
    const clusters: Piece[] = [];
    for (let center = -8; center < width + 35;)
    {
        const at = center;
        const spread = 14 + random() * 25;
        clusters.push(
            streamPiece(random, (g, r, paint) =>
            {
                plantCluster(g, at, spread, r, paint);
            }),
        );
        center += spread * 2 + 11 + random() * 50;
    }
    return [pieces(clusters)];
}
