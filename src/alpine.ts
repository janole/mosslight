import { type Brush, canvas, type Random, seededRandom } from "./canvas.ts";
import { type Columns, measured, type Pass, type Piece, pieces } from "./chunks.ts";
import { level } from "./level.ts";
import type { Paint, Role } from "./palette.ts";
import { bankEarth, bankLips, bankRocks, conifer, type OpenSides } from "./scenery.ts";
import type { Landing, SeededRect } from "./types.ts";

// The snowy mountains' art: far peaks with their snowfields and a pass, snowy woods, big pines,
// rock banks under snow caps and icicles, and the mountain pieces (rope bridges, ice floes, crags
// and the hut by the pass). Everything but the banks draws with fillRect only, so its extent can be
// measured like any piece.

// A cap of snow along a top edge, dripping a pixel or two down the side.
function snowCap(g: Brush, x: number, y: number, width: number, random: Random, paint: Paint): void
{
    for (let i = 0; i < width; i++)
    {
        const depth = 2 + (random() < 0.25 ? 1 + Math.floor(random() * 2) : 0);
        g.fillStyle = paint("snowShade");
        g.fillRect(x + i, y, 1, depth + 1);
        g.fillStyle = paint("snow");
        g.fillRect(x + i, y, 1, depth);
        g.fillStyle = i < width * 0.6 && random() < 0.7 ? paint("snowLit") : paint("snow");
        g.fillRect(x + i, y, 1, 1);
    }
}

// Icicles hanging from y across [x, x + width).
function icicles(g: Brush, x: number, y: number, width: number, random: Random, paint: Paint): void
{
    for (let i = 0; i < width; i += 2 + Math.floor(random() * 3))
    {
        const length = 2 + Math.floor(random() * 6);
        g.fillStyle = paint("ice");
        g.fillRect(x + i, y, 1, length);
        g.fillStyle = paint("iceLit");
        g.fillRect(x + i, y, 1, Math.ceil(length / 2));
    }
}

// The snow cap on a bank: deep and lumpy on top, a shaded underside, and here and there a dwarf
// shrub poking through.
function bankSnow(g: CanvasRenderingContext2D, bank: SeededRect, random: Random, paint: Paint): void
{
    for (let x = 0; x < bank.width; x++)
    {
        const depth = Math.round(4 + 1.5 * Math.sin(x / 9) + Math.cos(x / 4));
        g.fillStyle = paint("snowShade");
        g.fillRect(x, 0, 1, depth + 1);
        g.fillStyle = paint("snow");
        g.fillRect(x, 0, 1, depth);
        if (Math.sin(x / 13) + random() > 0.3)
        {
            g.fillStyle = paint("snowLit");
            g.fillRect(x, 0, 1, 1);
        }
    }
    for (let x = 6; x < bank.width - 8; x += 16 + Math.floor(random() * 30))
    {
        const stems = 2 + Math.floor(random() * 3);
        for (let s = 0; s < stems; s++)
        {
            const h = 2 + Math.floor(random() * 4);
            g.fillStyle = s % 2 ? paint("fernDark") : paint("fernMid");
            g.fillRect(x + s * 2, -h, 1, h);
            g.fillStyle = paint("snow");
            g.fillRect(x + s * 2, -h, 1, 1);
        }
    }
}

/** The mountains' bank: grey rock with buried boulders under a cap of snow, icicles at its open lips and the moon on them. */
export function snowbank(g: CanvasRenderingContext2D, bank: SeededRect, open: OpenSides, paint: Paint): void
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
    bankSnow(g, bank, random, paint);
    if (open.west) {icicles(g, 0, 4, 9, random, paint);}
    if (open.east) {icicles(g, bank.width - 9, 4, 9, random, paint);}
    bankLips(g, bank, open, paint);
    g.restore();
}

// The far range: peaks from a seeded list, the slopes facing the low western sun lit, snow on their
// upper slopes and down their gullies. Every so often two tall peaks stand either side of a low col:
// the pass.
const passEvery = 700;
interface Peak {
    x: number;
    top: number;
    slope: number;
}
function peaksAcross(width: number): Peak[]
{
    const random = seededRandom(11001);
    const list: Peak[] = [];
    for (let x = -120; x < width + 120; x += 60 + Math.floor(random() * 80))
    {
        const pass = Math.round(x / passEvery) * passEvery + passEvery / 2;
        if (Math.abs(x - pass) < 130) {continue;}
        list.push({ x, top: 58 + Math.floor(random() * 40), slope: 0.75 + random() * 0.5 });
    }
    for (let pass = passEvery / 2; pass < width + passEvery; pass += passEvery)
    {
        list.push({ x: pass - 92, top: 40, slope: 0.82 }, { x: pass + 88, top: 46, slope: 0.86 });
    }
    return list.sort((a, b) => a.x - b.x);
}

function peaks(width: number): Pass[]
{
    const list = peaksAcross(width);
    const jag = (x: number): number => 1.6 * Math.sin(x / 5) + Math.sin(x / 2.3);
    // A repeatable value in [0, 1) for an integer.
    const noise = (n: number): number => (Math.abs(Math.sin(n * 12.9898) * 43758.5453)) % 1;
    // The peak that makes the skyline at x, and the skyline's height there.
    function skyline(x: number): [Peak | undefined, number]
    {
        let best: Peak | undefined;
        let y = canvas.height;
        for (const peak of list)
        {
            const at = peak.top + peak.slope * Math.abs(x - peak.x);
            if (at < y)
            {
                y = at;
                best = peak;
            }
        }
        return [best, Math.round(y + jag(x))];
    }
    const rangeAt = (x: number): number => Math.round(132 + 7 * Math.sin(x / 41) + 5 * Math.cos(x / 17) + 2 * Math.sin(x / 6));
    const far: Columns = (g, left, right, paint) =>
    {
        for (let x = left; x < right; x++)
        {
            const [peak, y] = skyline(x);
            if (!peak) {continue;}
            const lit = x < peak.x;
            g.fillStyle = lit ? paint("peakLit") : paint("peak");
            g.fillRect(x, y, 1, canvas.height - y);
            // Snow down to a ragged snowline at one height across the range, and in places further down a gully.
            const gully = noise(Math.floor(x / 3) + peak.x) > 0.84 ? 6 + Math.floor(noise(x + peak.top) * 12) : 0;
            const snowline = 98 + Math.round(5 * Math.sin(x / 23) + 2 * Math.sin(x / 5.3)) + gully;
            if (snowline > y)
            {
                g.fillStyle = lit ? paint("peakSnowLit") : paint("peakSnow");
                g.fillRect(x, y, 1, snowline - y);
            }
        }
    };
    const near: Columns = (g, left, right, paint) =>
    {
        for (let x = left; x < right; x++)
        {
            const y = rangeAt(x);
            g.fillStyle = paint("range");
            g.fillRect(x, y, 1, canvas.height - y);
            const rising = rangeAt(x - 2) - rangeAt(x + 2);
            g.fillStyle = paint("rangeSnow");
            g.fillRect(x, y, 1, rising > 0.5 ? 3 : 1);
        }
    };
    return [far, near];
}

// A conifer with snow lying on each tier and on its tip.
function snowyConifer(g: Brush, x: number, base: number, h: number, radius: number, colors: [Role, Role, Role], paint: Paint): void
{
    const [shade, light, snow] = colors;
    conifer(g, x, base, h, radius, paint(shade), paint(light));
    g.fillStyle = paint(snow);
    g.fillRect(x, base - h, 1, 1);
    for (let y = 1; y <= h; y += 5)
    {
        const r = Math.floor((radius * y) / h);
        if (r > 1) {g.fillRect(x - r + 1, base - h + y, 2 * r - 1 - Math.floor(r / 2), 1);}
    }
}

function snowyWoods(width: number, near: boolean): Pass[]
{
    const random = seededRandom(near ? 11434 : 11289);
    const trees: Piece[] = [];
    for (let x = -8; x < width + 8; x += 2 + Math.floor(random() * 5))
    {
        const at = x;
        const base = Math.round((near ? 184 : 160) + 6 * Math.sin(x / 53) + 5 * Math.cos(x / 31));
        const h = 6 + Math.floor(random() * (near ? 24 : 16));
        const radius = 2 + Math.floor(h / 6);
        const colors: [Role, Role, Role] = near
            ? ["nearConifer", "nearConiferLit", "nearConiferSnow"]
            : ["farConifer", "farConiferLit", "farConiferSnow"];
        trees.push(measured((g, paint) => { snowyConifer(g, at, base, h, radius, colors, paint); }));
    }
    return [pieces(trees)];
}

/** The far peaks and their range, then two bands of snowy woods, back to front, with their scroll rates. */
export const alpineBackdrop: { rate: number; build: (width: number) => Pass[] }[] = [
    { rate: 0.1, build: peaks },
    { rate: 0.29, build: width => snowyWoods(width, false) },
    { rate: 0.48, build: width => snowyWoods(width, true) },
];

// A big pine: a straight trunk under tiers of drooping boughs, lit on the west, each tier carrying snow.
function bigPine(g: Brush, x: number, base: number, scale: number, facing: number, seed: number, paint: Paint): void
{
    const random = seededRandom(seed);
    const height = Math.round(168 * scale);
    const trunk = Math.max(3, Math.round(7 * scale));
    g.fillStyle = paint("bark");
    g.fillRect(x - (trunk >> 1), base - height + 10, trunk, height - 9);
    g.fillStyle = paint("barkMid");
    g.fillRect(x - (trunk >> 1) + 1, base - height + 10, Math.max(1, trunk >> 1), height - 9);
    g.fillStyle = paint("barkLit");
    g.fillRect(x - (trunk >> 1), base - Math.round(46 * scale), 1, Math.round(44 * scale));
    // Tiers from the crown's bottom up to its tip; each narrower than the one below.
    const bottom = base - Math.round(40 * scale);
    const tiers = 9;
    const tierHeight = (bottom - (base - height)) / tiers;
    for (let k = 0; k < tiers; k++)
    {
        const top = Math.round(bottom - (k + 1) * tierHeight);
        const reach = Math.round((4 + (tiers - k) * 3.6) * scale * (0.9 + random() * 0.2));
        const rows = Math.max(4, Math.round(tierHeight * 1.5));
        const lean = facing * Math.round(random() * 2);
        for (let row = 0; row < rows; row++)
        {
            const t = row / rows;
            const r = Math.max(1, Math.round(reach * (0.25 + 0.75 * t)));
            const left = x - r + lean;
            g.fillStyle = paint(row > rows * 0.7 ? "foliageDeep" : "foliageShadow");
            g.fillRect(left, top + row, 2 * r + 1, 1);
            g.fillStyle = paint("foliage");
            g.fillRect(left + 1, top + row, Math.max(1, r - 1), 1);
            g.fillStyle = paint("foliageLit");
            g.fillRect(left, top + row, 1, 1);
        }
        // The bough tips droop a pixel or two at both ends.
        g.fillStyle = paint("foliageDeep");
        g.fillRect(x - reach + lean, top + rows, 2, 2);
        g.fillRect(x + reach + lean - 1, top + rows, 2, 2);
        // Snow lies along the tier's top, thickest on the lit side, in clumps.
        for (let row = 0; row < 2; row++)
        {
            const r = Math.max(1, Math.round(reach * (0.25 + (0.75 * (row + 2)) / rows)));
            for (let u = -r; u <= r; u++)
            {
                if (random() < 0.3) {continue;}
                g.fillStyle = u < 0 ? paint("snowLit") : row ? paint("snowShade") : paint("snow");
                g.fillRect(x + u + lean, top + row + 1, 1, 1);
            }
        }
    }
    g.fillStyle = paint("snow");
    g.fillRect(x, base - height - 1, 1, 2);
}

/** The big trees drawn as pines, moving with the world. */
export function bigPines(): Pass[]
{
    return [
        pieces(level.trees.map(tree => measured((g, paint) => { bigPine(g, tree.x, tree.y, tree.scale, tree.facing, tree.seed, paint); }))),
    ];
}

// Planks hung on two support ropes, with posts where it meets a bank and handrails sagging from
// them. Where it ends in the air, its last slats hang loose and its ropes droop, frayed.
function ropeBridge(g: Brush, span: SeededRect, paint: Paint): void
{
    const random = seededRandom(span.seed);
    const { x, y, width } = span;
    const right = x + width;
    const west = level.banks.some(b => b.x + b.width === x && b.y === y);
    const east = level.banks.some(b => b.x === right && b.y === y);
    // Support ropes under the slats.
    g.fillStyle = paint("rope");
    g.fillRect(x, y + 3, width, 1);
    for (let u = 0; u < width; u += 5)
    {
        const w = Math.min(4, width - u);
        g.fillStyle = random() < 0.5 ? paint("plank") : paint("plankDark");
        g.fillRect(x + u, y, w, 3);
        g.fillStyle = paint("plankLit");
        g.fillRect(x + u, y, w, 1);
        if (random() < 0.4)
        {
            g.fillStyle = paint("snow");
            g.fillRect(x + u + Math.floor(random() * 2), y, 2, 1);
        }
        if (random() < 0.25) {icicles(g, x + u + 1, y + 4, 1, random, paint);}
    }
    // Handrails run from a post's top along the span, sagging toward its loose end.
    const railTop = y - 20;
    for (const [end, out] of [[west, -1], [east, 1]] as const)
    {
        if (!end) {continue;}
        const postX = out < 0 ? x - 4 : right;
        g.fillStyle = paint("post");
        g.fillRect(postX, railTop - 2, 4, 26);
        g.fillStyle = paint("postLit");
        g.fillRect(postX, railTop, 1, 22);
        g.fillStyle = paint("postCap");
        g.fillRect(postX, railTop - 3, 4, 1);
        g.fillStyle = paint("snow");
        g.fillRect(postX, railTop - 4, 4, 1);
    }
    const anchored = west ? x : right;
    const loose = west ? right : x;
    const rail = (u: number): number => railTop + Math.round(10 * Math.sin((Math.PI / 2) * u));
    for (let i = 0; i <= width; i++)
    {
        const u = Math.abs(x + i - anchored) / width;
        const ry = rail(u);
        g.fillStyle = paint("rope");
        g.fillRect(x + i, ry, 1, 1);
        if (i % 8 === 4)
        {
            g.fillStyle = paint("rope");
            g.fillRect(x + i, ry + 1, 1, y - ry - 1);
            g.fillStyle = paint("ropeLit");
            g.fillRect(x + i, ry, 1, 1);
        }
    }
    // The broken end: the rail hangs frayed, and two slats dangle from the support rope.
    const out = west ? 1 : -1;
    g.fillStyle = paint("rope");
    g.fillRect(loose, rail(1), 1, 8);
    g.fillRect(loose + out, y + 3, 1, 6);
    for (const [dx, length] of [[out * 2, 9], [out * 6, 6]] as const)
    {
        g.fillStyle = paint("plankDark");
        g.fillRect(loose + dx, y + 4, 3, length);
        g.fillStyle = paint("plankLit");
        g.fillRect(loose + dx, y + 4, 1, length);
    }
}

// An ice floe in open water: a snow-dusted top over a pale face, darker toward the waterline.
function iceFloe(g: Brush, floe: SeededRect, paint: Paint): void
{
    const random = seededRandom(floe.seed);
    const { x, y, width, height } = floe;
    for (let row = 0; row < height + 4; row++)
    {
        const inset = row === 0 ? 2 : row === 1 ? 1 : 0;
        g.fillStyle = row > height - 3 ? paint("iceDeep") : paint("ice");
        g.fillRect(x + inset, y + row, width - 2 * inset, 1);
        g.fillStyle = paint("iceLit");
        g.fillRect(x + inset, y + row, 1, 1);
    }
    // Cracks in the face.
    for (let k = 0; k < width / 12; k++)
    {
        const cx = x + 4 + Math.floor(random() * (width - 8));
        g.fillStyle = paint("iceDeep");
        for (let n = 0; n < height - 2; n++) {g.fillRect(cx + Math.round(Math.sin(n + k) * 1), y + 3 + n, 1, 1);}
    }
    snowCap(g, x + 2, y, width - 4, random, paint);
}

// Handholds of jutting rock up the west face of a climbable crag, each with snow on its top.
function rockHolds(g: Brush, crag: Landing, random: Random, paint: Paint): void
{
    for (const zone of crag.holds)
    {
        for (let y = crag.y + 3; y < zone.y + zone.height; y += 8)
        {
            const reach = 4 + Math.floor(random() * 4);
            const left = zone.x + zone.width - reach;
            g.fillStyle = paint("rockShadow");
            g.fillRect(left, y, reach, 4);
            g.fillStyle = paint("rockLit");
            g.fillRect(left, y, reach, 2);
            g.fillStyle = paint("snow");
            g.fillRect(left, y - 1, reach, 1);
            // The moon's rim on the hold's outer end, transparent until night falls.
            g.fillStyle = paint("moonEdge");
            g.fillRect(left, y, 1, 3);
        }
    }
}

// A brush that paints from a rectangle's corner and only inside it, the way a bank's art is clipped.
function clippedBrush(g: Brush, area: SeededRect): Brush
{
    return {
        get fillStyle() { return g.fillStyle; },
        set fillStyle(style) { g.fillStyle = style; },
        fillRect(x, y, width, height)
        {
            const left = Math.max(0, x), top = Math.max(0, y);
            const right = Math.min(area.width, x + width), bottom = Math.min(area.height, y + height);
            if (right > left && bottom > top) {g.fillRect(area.x + left, area.y + top, right - left, bottom - top);}
        },
    };
}

// A ledge of the cliff face: the banks' grey rock and boulders, lit down its west face, under a snow
// cap with icicles along its east lip.
function crag(g: Brush, ledge: Landing, paint: Paint): void
{
    const random = seededRandom(ledge.seed);
    const { x, y, width, height } = ledge;
    g.fillStyle = paint("earth");
    g.fillRect(x, y, width, height);
    const local = clippedBrush(g, ledge);
    bankEarth(local, ledge, random, paint);
    bankRocks(local, ledge, random, paint);
    g.fillStyle = paint("rockEdge");
    g.fillRect(x, y + 3, 1, height - 3);
    g.fillStyle = paint("ravineHigh");
    g.fillRect(x + width - 1, y + 3, 1, height - 3);
    snowCap(g, x, y, width, random, paint);
    icicles(g, x + width - 10, y + 3, 9, random, paint);
    rockHolds(g, ledge, random, paint);
}

// A log hut by the pass: walls of stacked logs with a lit window, a snow-laden roof whose top is the
// walking surface, a stone chimney trailing smoke, a ladder up the west wall, and a cairn east of it
// marking the pass.
function hut(g: Brush, hutRect: Landing, paint: Paint): void
{
    const random = seededRandom(hutRect.seed);
    const { x, y, width, height } = hutRect;
    const wallTop = y + 5;
    const bottom = y + height;
    for (let row = wallTop; row < bottom; row += 4)
    {
        g.fillStyle = (row - wallTop) % 8 ? paint("plankDark") : paint("plank");
        g.fillRect(x, row, width, 4);
        g.fillStyle = paint("plankLit");
        g.fillRect(x, row, width, 1);
        g.fillStyle = paint("plankSeam");
        g.fillRect(x, row + 3, width, 1);
        // Log ends stand out at the corners.
        g.fillStyle = paint("postCap");
        g.fillRect(x - 2, row, 3, 3);
        g.fillRect(x + width - 1, row, 3, 3);
    }
    // The window, lit from within, with its cross of mullions and a ledge of snow.
    const wx = x + Math.floor(width / 2) - 6;
    const wy = wallTop + 12;
    g.fillStyle = paint("post");
    g.fillRect(wx - 1, wy - 1, 14, 11);
    g.fillStyle = paint("hutWindow");
    g.fillRect(wx, wy, 12, 9);
    g.fillStyle = paint("post");
    g.fillRect(wx + 5, wy, 2, 9);
    g.fillRect(wx, wy + 4, 12, 1);
    g.fillStyle = paint("snow");
    g.fillRect(wx - 2, wy + 10, 16, 1);
    // The door on the east, under the eaves.
    g.fillStyle = paint("deckShadow");
    g.fillRect(x + width - 16, bottom - 22, 10, 22);
    g.fillStyle = paint("postLit");
    g.fillRect(x + width - 16, bottom - 22, 1, 22);
    // The chimney, then the roof's fascia and the snow on it, overhanging both walls.
    const cx = x + width - 22;
    for (let row = y - 14; row < y; row += 3)
    {
        g.fillStyle = (row / 3) % 2 ? paint("stoneA") : paint("stoneC");
        g.fillRect(cx, row, 8, 3);
        g.fillStyle = paint("mortar");
        g.fillRect(cx, row + 2, 8, 1);
    }
    g.fillStyle = paint("stoneLit");
    g.fillRect(cx, y - 14, 1, 14);
    snowCap(g, cx - 1, y - 15, 10, random, paint);
    for (let k = 0; k < 7; k++)
    {
        const r = 2 + Math.floor(k / 2);
        g.fillStyle = paint("smoke");
        g.fillRect(cx + 3 - k * 3 - Math.round(Math.sin(k) * 2), y - 20 - k * 6, r * 2, r);
    }
    g.fillStyle = paint("post");
    g.fillRect(x - 6, y + 2, width + 12, 3);
    g.fillStyle = paint("postCap");
    g.fillRect(x - 6, y + 2, width + 12, 1);
    for (let i = -7; i < width + 7; i++)
    {
        const lump = random() < 0.2 ? 1 : 0;
        g.fillStyle = paint("snow");
        g.fillRect(x + i, y - 1 - lump, 1, 3 + lump);
        g.fillStyle = i < width / 2 ? paint("snowLit") : paint("snow");
        g.fillRect(x + i, y - 1 - lump, 1, 1);
    }
    icicles(g, x - 6, y + 5, width + 12, random, paint);
    // The ladder: two rails and a rung every six pixels, snow on the rungs.
    for (const zone of hutRect.holds)
    {
        const left = zone.x + 3;
        const railRight = zone.x + zone.width - 2;
        g.fillStyle = paint("post");
        g.fillRect(left, zone.y, 2, zone.height);
        g.fillRect(railRight, zone.y, 2, zone.height);
        for (let ry = y + 3; ry < zone.y + zone.height; ry += 6)
        {
            g.fillStyle = paint("postLit");
            g.fillRect(left, ry, railRight - left + 2, 2);
            g.fillStyle = paint("moonEdge");
            g.fillRect(left, ry, railRight - left + 2, 1);
            if (random() < 0.5)
            {
                g.fillStyle = paint("snow");
                g.fillRect(left + 2, ry - 1, 4, 1);
            }
        }
    }
    // The cairn: stones stacked in narrowing courses, a pole with a tattered pennant on top.
    const cairn = x + width + 50;
    const courses = [14, 11, 9, 6, 4];
    let course = bottom;
    for (const [n, w] of courses.entries())
    {
        g.fillStyle = n % 2 ? paint("stoneB") : paint("stoneD");
        g.fillRect(cairn - (w >> 1), course - 4, w, 4);
        g.fillStyle = paint("stoneLit");
        g.fillRect(cairn - (w >> 1), course - 4, Math.ceil(w / 2), 1);
        course -= 4;
    }
    g.fillStyle = paint("snow");
    g.fillRect(cairn - 2, course - 1, 4, 1);
    g.fillStyle = paint("post");
    g.fillRect(cairn, course - 18, 1, 18);
    g.fillStyle = paint("ropeLit");
    g.fillRect(cairn + 1, course - 18, 6, 2);
    g.fillRect(cairn + 1, course - 16, 4, 1);
}

/** Rope bridges, ice floes, crags and huts, each from its own seed. */
export const alpine = (): Pass[] => [
    pieces([
        ...level.ropeBridges.map(span => measured((g, paint) => { ropeBridge(g, span, paint); })),
        ...level.floes.map(floe => measured((g, paint) => { iceFloe(g, floe, paint); })),
        ...level.crags.map(ledge => measured((g, paint) => { crag(g, ledge, paint); })),
        ...level.huts.map(h => measured((g, paint) => { hut(g, h, paint); })),
    ]),
];
