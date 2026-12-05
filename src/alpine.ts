import { type Brush, canvas, type Random, seededRandom } from "./canvas.ts";
import { type Columns, measured, type Pass, type Piece, pieces, streamPiece } from "./chunks.ts";
import { level } from "./level.ts";
import type { Paint, Role } from "./palette.ts";
import { bankEarth, bankLips, bankRocks, conifer, type OpenSides } from "./scenery.ts";
import type { Landing, Point, SeededPoint, SeededRect } from "./types.ts";

// The snowy mountains' art: far peaks with their snowfields and a pass, snowy woods, big pines,
// rock banks under snow caps and icicles, and the mountain pieces (rope bridges, ice floes, crags
// and the hut by the pass), the snowmen and the snowy foreground. Everything but the banks draws with fillRect only, so its extent can be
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

// A point of a shape's outline, in world pixels.
type Spot = [number, number];

// Fills a closed outline with one-pixel rows, so a slanted or curved mass still goes through fillRect.
function fillShape(g: Brush, outline: Spot[], dy = 0): void
{
    let low = Infinity;
    let high = -Infinity;
    for (const [, py] of outline)
    {
        low = Math.min(low, py);
        high = Math.max(high, py);
    }
    for (let row = Math.round(low); row <= Math.round(high); row++)
    {
        const cuts: number[] = [];
        let [ax, ay] = outline.at(-1) ?? [0, 0];
        for (const [bx, by] of outline)
        {
            if ((ay <= row) !== (by <= row)) {cuts.push(ax + ((row - ay) / (by - ay)) * (bx - ax));}
            [ax, ay] = [bx, by];
        }
        cuts.sort((a, b) => a - b);
        for (let i = 0; i + 1 < cuts.length; i += 2)
        {
            const from = Math.round(cuts[i] ?? 0);
            g.fillRect(from, row + dy, Math.max(1, Math.round(cuts[i + 1] ?? 0) - from + 1), 1);
        }
    }
}

// One bough fan of a big pine: it grows from the root at the trunk to its tip, half as thick as
// `width` at its fullest. `side` is -1 for a fan lying west, 1 for east; `tone` is 0 on the lit
// side, 1 in half light and 2 in shade, 3 for a fan on the far side of the trunk.
interface Fan {
    rootX: number;
    rootY: number;
    tipX: number;
    tipY: number;
    width: number;
    side: number;
    tone: 0 | 1 | 2 | 3;
    // How far along the fan its snow load reaches; 0 for a fan that has shed it.
    snow: number;
    // How deep the needle tufts hang below the fan.
    tuft: number;
}

// The point f of the way along a fan, `off` pixels off its drooping midline toward its upper side.
function fanSpot(fan: Fan, f: number, off: number): Spot
{
    const dx = fan.tipX - fan.rootX;
    const dy = fan.tipY - fan.rootY;
    const length = Math.hypot(dx, dy) || 1;
    // The upper side is the one facing the sky; on a fan hanging straight down it is the outer one.
    let nx = dy / length;
    let ny = -dx / length;
    if (ny > 0 || (ny === 0 && nx * fan.side < 0))
    {
        nx = -nx;
        ny = -ny;
    }
    return [fan.rootX + dx * f + nx * off, fan.rootY + dy * f ** 1.5 + ny * off];
}

// How far a fan's upper edge stands off its midline: fullest a third of the way out, closing at the tip.
function fanSwell(fan: Fan, f: number): number
{
    return fan.width * Math.sin(Math.PI * (0.2 + 0.8 * f)) ** 0.8;
}

// The outline of a fan: a smooth upper edge, and a lower edge of chunky needle tufts.
function fanOutline(fan: Fan): Spot[]
{
    const outline: Spot[] = [];
    const steps = 8;
    for (let i = 0; i <= steps; i++)
    {
        outline.push(fanSpot(fan, i / steps, fanSwell(fan, i / steps)));
    }
    const tufts = 2 * Math.max(1, Math.round(Math.hypot(fan.tipX - fan.rootX, fan.tipY - fan.rootY) / 11));
    for (let i = tufts - 1; i >= 0; i--)
    {
        const f = i / tufts;
        outline.push(fanSpot(fan, f, -fanSwell(fan, f) * 1.1 - (i % 2 ? fan.tuft * Math.sin(Math.PI * f) ** 0.5 : 0)));
    }
    return outline;
}

// A band along a fan from f = from to f = to, between two offsets from its upper edge; it rounds
// off toward the tip.
function fanBand(fan: Fan, from: number, to: number, above: number, below: number): Spot[]
{
    const upper: Spot[] = [];
    const lower: Spot[] = [];
    const steps = 8;
    for (let i = 0; i <= steps; i++)
    {
        const m = i / steps;
        const f = from + (to - from) * m;
        const round = m < 0.5 ? 1 : Math.sin(Math.PI * m) ** 0.6;
        const edge = fanSwell(fan, f);
        upper.push(fanSpot(fan, f, edge + above * round));
        lower.push(fanSpot(fan, f, edge - below * round));
    }
    return [...upper, ...lower.reverse()];
}

// The snow on a fan: a thick pillow on its upper side, sunlit on top in the west and blue beneath.
// A fan seen end-on carries it right across; one seen from the side shows it as a ridge.
function boughSnow(g: Brush, fan: Fan, sideways: number, scale: number, random: Random, paint: Paint): void
{
    const pile = (1.2 + 1.6 * random()) * scale;
    const depth = fan.width * (1.7 - 0.9 * sideways);
    const from = fan.snow < 0.5 ? 0.15 * random() : 0;
    g.fillStyle = paint("snowShade");
    fillShape(g, fanBand(fan, from, fan.snow, pile, depth + 1));
    g.fillStyle = paint(fan.tone === 2 ? "snowShade" : "snow");
    fillShape(g, fanBand(fan, from, fan.snow, pile, depth));
    g.fillStyle = paint(fan.tone === 0 ? "snowLit" : "snow");
    fillShape(g, fanBand(fan, from, fan.snow - 0.04, pile, Math.max(1, depth * (fan.tone === 2 ? 0.3 : 0.45))));
}

const fanBody: [Role, Role, Role, Role] = ["foliageMid", "foliage", "foliageShadow", "foliageDeep"];
const fanUnder: [Role, Role, Role, Role] = ["foliage", "foliageShadow", "foliageDeep", "foliageDeep"];

// Paints one fan: its shadow on whatever hangs below, the needles, and the snow lying on it.
function pineBough(g: Brush, fan: Fan, scale: number, random: Random, paint: Paint): void
{
    const outline = fanOutline(fan);
    const sideways = Math.abs(fan.tipX - fan.rootX) / (Math.hypot(fan.tipX - fan.rootX, fan.tipY - fan.rootY) || 1);
    g.fillStyle = paint("foliageDeep");
    fillShape(g, outline, Math.max(1, Math.round(2 * scale)));
    g.fillStyle = paint(fanUnder[fan.tone]);
    fillShape(g, outline);
    if (fan.tone === 3) {return;}
    g.fillStyle = paint(fanBody[fan.tone]);
    fillShape(g, fanBand(fan, 0, 0.94, 0, fan.width * (1.1 + 0.5 * (1 - sideways))));
    if (fan.tone === 0)
    {
        g.fillStyle = paint("foliageLit");
        fillShape(g, fanBand(fan, 0.3, 0.97, 0, Math.max(1, fan.width * 0.4)));
    }
    if (fan.snow > 0) {boughSnow(g, fan, sideways, scale, random, paint);}
}

// The shape of a big pine's crown, settled once per tree.
interface Crown {
    x: number;
    scale: number;
    // The crown's widest reach, the side that grew fuller, and the side turned toward the trail.
    reach: number;
    fuller: number;
    facing: number;
}

// One whorl of a big pine at height y, `reach` wide and `drop` above the next whorl down: fans
// all round the trunk, the ones in profile long and drooping, the ones toward the viewer short
// tongues. `back` draws the far side's fans instead, dark and bare, to close the gaps.
function pineWhorl(g: Brush, crown: Crown, y: number, reach: number, drop: number, back: boolean, random: Random, paint: Paint): void
{
    const { x, scale } = crown;
    const count = Math.min(7, Math.max(3, Math.round(reach / (7 * scale)) + 1));
    const fans: Fan[] = [];
    for (let i = 0; i < count; i++)
    {
        // Where round the trunk the fan grows: -1 due west, 0 toward the viewer, 1 due east.
        const turn = Math.max(-1, Math.min(1, -1 + ((i + (back ? 0.5 : 0)) * 2) / (count - 1) + (random() - 0.5) * 0.5 / count));
        const out = Math.abs(turn);
        const side = turn < 0 ? -1 : 1;
        const lean = (side === crown.fuller ? 1.08 : 0.94) + (side === crown.facing ? 0.04 : 0);
        // Now and then a bough has snapped off short.
        const long = (random() < 0.08 ? 0.6 : 0.86 + random() * 0.28) * lean * (back ? 0.9 : 1);
        fans.push({
            rootX: x + turn * 2 * scale,
            rootY: y - drop * 0.25,
            tipX: Math.round(x + turn * reach * long),
            tipY: Math.round(y + drop * (0.85 + random() * 0.3) * (1 - out) + Math.min(reach * (0.38 + random() * 0.2), drop * 1.15) * out),
            width: Math.max(1.5, (drop * 0.3) * out + ((reach / count) * 1.15) * (1 - out)),
            side,
            tone: back ? 3 : turn < -0.45 ? 0 : turn < 0.3 ? 1 : 2,
            snow: random() < 0.1 ? 0 : 0.58 + 0.26 * out - (random() < 0.2 ? 0.2 : 0),
            tuft: (1.5 + 2 * random()) * scale * out,
        });
    }
    // The fans in profile lie behind the ones that come forward.
    fans.sort((a, b) => Math.abs(b.tipX - x) - Math.abs(a.tipX - x));
    for (const fan of fans) {pineBough(g, fan, scale, random, paint);}
}

// The bare trunk of a big pine below its crown, with its root flare and two dead stubs.
function pineTrunk(g: Brush, x: number, top: number, base: number, scale: number, random: Random, paint: Paint): void
{
    const trunk = Math.max(3, Math.round(7 * scale));
    const left = x - (trunk >> 1);
    g.fillStyle = paint("bark");
    g.fillRect(left, top, trunk, base - top);
    g.fillRect(left - 1, base - 4, trunk + 2, 4);
    g.fillRect(left - 2, base - 2, trunk + 4, 2);
    g.fillStyle = paint("barkMid");
    g.fillRect(left + 1, top, Math.max(1, trunk >> 1), base - top);
    g.fillStyle = paint("barkLit");
    g.fillRect(left, top, 1, base - top);
    for (const side of [-1, 1])
    {
        const sy = base - Math.round((10 + random() * 14) * scale);
        const reach = 3 + Math.floor(random() * 4);
        g.fillStyle = paint("barkMid");
        g.fillRect(side < 0 ? left - reach : left + trunk, sy, reach, 1);
    }
}

// The leader of a big pine: a thin straight spire above the top whorl, its tip white with snow.
function pineLeader(g: Brush, x: number, top: number, length: number, paint: Paint): void
{
    g.fillStyle = paint("foliageShadow");
    g.fillRect(x, top, 1, length);
    g.fillStyle = paint("foliageMid");
    g.fillRect(x - 1, top + length - 2, 1, 2);
    g.fillStyle = paint("snowLit");
    g.fillRect(x, top, 1, 2);
    g.fillStyle = paint("snow");
    g.fillRect(x, top + 2, 1, 1);
}

// A big pine: a snow-laden spruce. Whorls of drooping bough fans widen down a straight trunk, each
// overlapping the one below and shading it; the west side catches the low sun, and every fan
// carries a pillow of snow.
function bigPine(g: Brush, x: number, base: number, scale: number, facing: number, seed: number, paint: Paint): void
{
    const random = seededRandom(seed);
    const top = base - Math.round(176 * scale);
    const crownBottom = base - Math.round((30 + random() * 8) * scale);
    const leader = Math.round((6 + random() * 3) * scale);
    pineTrunk(g, x, top + leader + Math.round(20 * scale), base, scale, random, paint);
    const crown: Crown = { x, scale, reach: (36 + random() * 6) * scale, fuller: random() < 0.5 ? -1 : 1, facing };
    const whorls = Math.round(8 + 3 * scale + random());
    const taper = 0.85 + random() * 0.2;
    // The whorls stand closer together toward the top.
    const height = (k: number): number => top + leader + (crownBottom - top - leader) * (k / whorls) ** 1.25;
    // The far side first, then the near side from the bottom whorl up, so each overlaps the one below.
    for (const back of [true, false])
    {
        for (let k = whorls; k >= 1; k--)
        {
            const y = Math.round(height(k) + (random() - 0.5) * 2);
            const reach = crown.reach * (k / whorls) ** taper;
            pineWhorl(g, crown, y, reach, height(k) - height(k - 1), back, random, paint);
        }
    }
    pineLeader(g, x, top, leader + 3, paint);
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

// A hut's pitched roof: how far its slopes run out from the ridge and how far they fall to the eaves.
const roofRun = 30;
const roofRise = 28;

/** Where the smoke leaves a hut's chimney, which stands on the east slope of its roof. */
export function chimneyTop(hutRidge: Landing): Point
{
    return { x: hutRidge.x + hutRidge.width + 12, y: hutRidge.y - 14 };
}

// A hut's roof: courses of shingles on both slopes and the ridge, overhanging the walls, then snow
// lying deep over its upper part, a lumpy edge where it thins, and a lit crest.
function hutRoof(g: Brush, ridge: Landing, wallLeft: number, wallRight: number, random: Random, paint: Paint): void
{
    const { x, y, width } = ridge;
    const eave = y + roofRise;
    const snowline = (c: number): number => y + 9 + Math.round(2 * Math.sin(c / 3) + random() * 2);
    for (let c = wallLeft - 7; c < wallRight + 7; c++)
    {
        const out = c < x ? x - c : c >= x + width ? c - (x + width - 1) : 0;
        const roofTop = y + Math.round((out * roofRise) / roofRun);
        const roofBottom = Math.max(eave + 3, roofTop + 4);
        for (let row = roofTop; row < roofBottom; row++)
        {
            const course = Math.floor((row - y) / 3);
            const seam = (row - y) % 3 === 2 || (c + course * 2) % 6 === 0;
            g.fillStyle = seam ? paint("plankSeam") : course % 2 ? paint("plankDark") : paint("plank");
            g.fillRect(c, row, 1, 1);
        }
        const snowBottom = Math.min(roofBottom - 2, Math.max(roofTop + 3, snowline(c)));
        g.fillStyle = paint("snowShade");
        g.fillRect(c, roofTop - 1, 1, snowBottom - roofTop + 2);
        g.fillStyle = c < x + width / 2 ? paint("snowLit") : paint("snow");
        g.fillRect(c, roofTop - 1, 1, snowBottom - roofTop);
        g.fillStyle = paint("snowLit");
        g.fillRect(c, roofTop - 1, 1, 1);
        g.fillStyle = paint("post");
        g.fillRect(c, roofBottom - 1, 1, 1);
    }
}

// The ladder propped against a hut's west slope: two rails and a rung every six pixels.
function hutLadder(g: Brush, ridge: Landing, random: Random, paint: Paint): void
{
    const { y } = ridge;
    for (const zone of ridge.holds)
    {
        const railLeft = zone.x + 3;
        const railRight = zone.x + zone.width - 2;
        g.fillStyle = paint("post");
        g.fillRect(railLeft, zone.y, 2, zone.height);
        g.fillRect(railRight, zone.y, 2, zone.height);
        for (let ry = y + 3; ry < zone.y + zone.height; ry += 6)
        {
            g.fillStyle = paint("postLit");
            g.fillRect(railLeft, ry, railRight - railLeft + 2, 2);
            g.fillStyle = paint("moonEdge");
            g.fillRect(railLeft, ry, railRight - railLeft + 2, 1);
            if (random() < 0.5)
            {
                g.fillStyle = paint("snow");
                g.fillRect(railLeft + 2, ry - 1, 4, 1);
            }
        }
    }
}

// A cairn standing at x on the ground at bottom: stones stacked in narrowing courses, a pole with a
// tattered pennant on top.
function cairn(g: Brush, x: number, bottom: number, paint: Paint): void
{
    let course = bottom;
    for (const [n, w] of [14, 11, 9, 6, 4].entries())
    {
        g.fillStyle = n % 2 ? paint("stoneB") : paint("stoneD");
        g.fillRect(x - (w >> 1), course - 4, w, 4);
        g.fillStyle = paint("stoneLit");
        g.fillRect(x - (w >> 1), course - 4, Math.ceil(w / 2), 1);
        course -= 4;
    }
    g.fillStyle = paint("snow");
    g.fillRect(x - 2, course - 1, 4, 1);
    g.fillStyle = paint("post");
    g.fillRect(x, course - 18, 1, 18);
    g.fillStyle = paint("ropeLit");
    g.fillRect(x + 1, course - 18, 6, 2);
    g.fillRect(x + 1, course - 16, 4, 1);
}

// A log hut by the pass: walls of stacked logs with a lit window and a door, under a pitched roof of
// shingles deep in snow whose flat ridge is the walking surface, a stone chimney on the east slope,
// a ladder propped against the west slope, and a cairn east of it marking the pass.
function hut(g: Brush, ridge: Landing, paint: Paint): void
{
    const random = seededRandom(ridge.seed);
    const { x, y, width, height } = ridge;
    const wallLeft = x - roofRun + 3;
    const wallRight = x + width + roofRun - 3;
    const eave = y + roofRise;
    const bottom = y + height;
    for (let row = eave + 2; row < bottom; row += 4)
    {
        g.fillStyle = (row - eave) % 8 < 4 ? paint("plankDark") : paint("plank");
        g.fillRect(wallLeft, row, wallRight - wallLeft, 4);
        g.fillStyle = paint("plankLit");
        g.fillRect(wallLeft, row, wallRight - wallLeft, 1);
        g.fillStyle = paint("plankSeam");
        g.fillRect(wallLeft, row + 3, wallRight - wallLeft, 1);
        // Log ends stand out at the corners.
        g.fillStyle = paint("postCap");
        g.fillRect(wallLeft - 2, row, 3, 3);
        g.fillRect(wallRight - 1, row, 3, 3);
    }
    // The window, lit from within, with its cross of mullions and a ledge of snow.
    const wx = wallLeft + 14;
    const wy = eave + 8;
    g.fillStyle = paint("post");
    g.fillRect(wx - 1, wy - 1, 13, 10);
    g.fillStyle = paint("windowLit");
    g.fillRect(wx, wy, 11, 8);
    g.fillStyle = paint("post");
    g.fillRect(wx + 5, wy, 1, 8);
    g.fillRect(wx, wy + 3, 11, 1);
    g.fillStyle = paint("snow");
    g.fillRect(wx - 2, wy + 9, 15, 1);
    // The door, east of the window.
    g.fillStyle = paint("deckShadow");
    g.fillRect(wallRight - 22, bottom - 20, 10, 20);
    g.fillStyle = paint("postLit");
    g.fillRect(wallRight - 22, bottom - 20, 1, 20);
    g.fillStyle = paint("windowLit");
    g.fillRect(wallRight - 14, bottom - 11, 1, 1);
    // The chimney rises from the east slope, behind the roof's snow.
    const cx = x + width + 8;
    for (let row = y - 12; row < y + 12; row += 3)
    {
        g.fillStyle = Math.floor(row / 3) % 2 ? paint("stoneA") : paint("stoneC");
        g.fillRect(cx, row, 8, 3);
        g.fillStyle = paint("mortar");
        g.fillRect(cx, row + 2, 8, 1);
    }
    g.fillStyle = paint("stoneLit");
    g.fillRect(cx, y - 12, 1, 24);
    g.fillStyle = paint("stonePit");
    g.fillRect(cx + 1, y - 12, 6, 1);
    snowCap(g, cx - 1, y - 13, 10, random, paint);
    hutRoof(g, ridge, wallLeft, wallRight, random, paint);
    icicles(g, wallLeft - 6, eave + 3, wallRight - wallLeft + 12, random, paint);
    hutLadder(g, ridge, random, paint);
    cairn(g, x + width + 78, bottom, paint);
}

// One ball of a snowman: lit on the west, shaded on the east and underneath.
function snowball(g: Brush, cx: number, cy: number, r: number, paint: Paint): void
{
    for (let dy = -r; dy <= r; dy++)
    {
        const half = Math.round(Math.sqrt(r * r - dy * dy));
        g.fillStyle = paint("snow");
        g.fillRect(cx - half, cy + dy, 2 * half + 1, 1);
        const shade = Math.ceil(half * (dy > r / 3 ? 1.2 : 0.6));
        g.fillStyle = paint("snowShade");
        g.fillRect(cx + half - shade + 1, cy + dy, shade, 1);
        if (dy < 0)
        {
            g.fillStyle = paint("snowLit");
            g.fillRect(cx - half, cy + dy, Math.max(1, Math.floor(half * 0.6)), 1);
        }
    }
}

// A snowman of three balls, with coal eyes and buttons, a carrot nose, a red scarf and stick arms.
function snowman(g: Brush, at: SeededPoint, paint: Paint): void
{
    const random = seededRandom(at.seed);
    const { x, y } = at;
    g.fillStyle = paint("snowShade");
    g.fillRect(x - 10, y - 1, 21, 1);
    snowball(g, x, y - 7, 7, paint);
    snowball(g, x, y - 18, 5, paint);
    snowball(g, x, y - 26, 4, paint);
    g.fillStyle = paint("bark");
    g.fillRect(x - 2, y - 28, 1, 1);
    g.fillRect(x + 1, y - 28, 1, 1);
    g.fillRect(x, y - 19, 1, 1);
    g.fillRect(x, y - 16, 1, 1);
    g.fillRect(x, y - 9, 1, 1);
    g.fillStyle = paint("carrot");
    g.fillRect(x - 3, y - 26, 3, 1);
    g.fillRect(x - 5, y - 26, 2, 1);
    g.fillStyle = paint("scarf");
    g.fillRect(x - 4, y - 23, 9, 2);
    g.fillRect(x + 2, y - 21, 2, 5);
    g.fillStyle = paint("barkMid");
    for (const side of [-1, 1])
    {
        const lift = 4 + Math.floor(random() * 3);
        for (let n = 0; n < 7; n++) {g.fillRect(x + side * (5 + n), y - 18 - Math.round((n * lift) / 7), 1, 1);}
        g.fillRect(x + side * 10, y - 22 - Math.floor(lift / 2), 1, 2);
    }
}

/** Rope bridges, ice floes, crags, huts and snowmen, each from its own seed. */
export const alpine = (): Pass[] => [
    pieces([
        ...level.ropeBridges.map(span => measured((g, paint) => { ropeBridge(g, span, paint); })),
        ...level.floes.map(floe => measured((g, paint) => { iceFloe(g, floe, paint); })),
        ...level.crags.map(ledge => measured((g, paint) => { crag(g, ledge, paint); })),
        ...level.huts.map(h => measured((g, paint) => { hut(g, h, paint); })),
        ...level.snowmen.map(at => measured((g, paint) => { snowman(g, at, paint); })),
    ]),
];

// A young fir in the foreground, rooted below the bottom edge: dark tiers, each with snow on it.
function foregroundFir(g: Brush, x: number, root: number, h: number, random: Random, paint: Paint): void
{
    const radius = h / 2.3;
    const period = Math.max(4, Math.round(h / 6));
    for (let row = 0; row < h; row++)
    {
        const tier = row % period;
        // Each tier flares out to a ragged hem, a little wider on one side or the other.
        const r = (radius * row) / h * (0.45 + (tier * 0.6) / period);
        const west = Math.max(0, Math.round(r + (tier === period - 1 ? random() * 2 - 1 : 0)));
        const east = Math.max(0, Math.round(r + (tier === period - 1 ? random() * 2 - 1 : 0)));
        const y = root - h + row;
        g.fillStyle = paint("undergrowth");
        g.fillRect(x - west, y, west + east + 1, 1);
        if (west > 0)
        {
            g.fillStyle = paint("undergrowthLit");
            g.fillRect(x - west, y, 1, 1);
        }
        // Snow lies in clumps on top of each tier, heaviest on the western, lit side.
        if (tier === 0 && west + east > 2)
        {
            for (let dx = -west + 1; dx < east; dx++)
            {
                if (random() < (dx < 0 ? 0.85 : 0.6))
                {
                    g.fillStyle = paint("undergrowthSnow");
                    g.fillRect(x + dx, y - 1, 1, random() < 0.4 ? 2 : 1);
                }
            }
            g.fillStyle = paint("undergrowthSnowShade");
            g.fillRect(x + 1, y + 1, Math.max(1, east - 1), 1);
        }
    }
    g.fillStyle = paint("undergrowthSnow");
    g.fillRect(x, root - h - 1, 1, 2);
}

// A snowed-under shrub: a low dark mound under a blanket of snow that hangs down in lobes, with a
// few bare twig tips poking through.
function foregroundShrub(g: Brush, center: number, root: number, spread: number, tall: number, random: Random, paint: Paint): void
{
    const half = Math.round(spread * 0.9);
    const height = tall * (0.5 + random() * 0.3);
    const lobe = 3 + random() * 3;
    const phase = random() * 6;
    for (let dx = -half; dx <= half; dx++)
    {
        const f = dx / half;
        const h = Math.round(height * Math.sqrt(1 - f * f) * (0.9 + 0.1 * Math.sin(dx * 0.7 + phase)));
        if (h <= 0) {continue;}
        const x = center + dx;
        // The body runs down to the bottom edge, so the drift in front of it hides where it meets the ground.
        g.fillStyle = paint("undergrowth");
        g.fillRect(x, root - h, 1, canvas.height - root + h);
        // The snow blanket covers the top and hangs lower in rounded lobes, deepest on the lit west.
        const cover = Math.max(2, Math.round(h * (0.3 + 0.12 * Math.sin(dx / lobe + phase)) - f * 2));
        g.fillStyle = paint("undergrowthSnowShade");
        g.fillRect(x, root - h, 1, cover);
        g.fillStyle = paint("undergrowthSnow");
        g.fillRect(x, root - h - 1, 1, Math.max(1, cover - 1 - (f > 0.3 ? 1 : 0)));
        // Leaves catch the light in flecks below the snow, most on the west.
        if (random() < (dx < 0 ? 0.4 : 0.15))
        {
            g.fillStyle = paint("undergrowthLit");
            g.fillRect(x, root - h + cover + Math.floor(random() * Math.max(1, h - cover)), 1, 1);
        }
    }
    g.fillStyle = paint("undergrowth");
    for (let i = 0; i < 3 + Math.floor(random() * 4); i++)
    {
        const dx = Math.round((random() * 2 - 1) * half * 0.7);
        const h = Math.round(height * Math.sqrt(1 - (dx / half) ** 2));
        const stick = 2 + Math.floor(random() * 4);
        g.fillRect(center + dx, root - h - stick, 1, stick);
        if (random() < 0.5) {g.fillRect(center + dx + (random() < 0.5 ? -1 : 1), root - h - stick, 1, 1);}
    }
}

// A drift of snow heaped along the bottom edge, shaded toward its foot.
function foregroundDrift(g: Brush, center: number, root: number, reach: number, high: number, paint: Paint): void
{
    for (let dx = -reach; dx <= reach; dx++)
    {
        const h = Math.max(1, Math.round(high * (1 - (dx / reach) ** 2) + Math.sin((center + dx) / 3)));
        g.fillStyle = paint("undergrowthSnowShade");
        g.fillRect(center + dx, root - h, 1, canvas.height - root + h);
        g.fillStyle = paint("undergrowthSnow");
        g.fillRect(center + dx, root - h, 1, Math.max(1, Math.ceil(h * 0.55)));
    }
}

// One of the mountains' two foreground layers, sharing one stream like the forest's plants. The
// back one is a thicket of small snowy firs and shrubs over low drifts; the near one, sweeping past
// faster, carries deep drifts with a few shrubs and the odd tiny fir.
function snowyForeground(width: number, near: boolean): Pass[]
{
    const random = seededRandom(near ? 3311 : 3307);
    // The back layer stands on a snowy rise a little above the bottom edge.
    const root = near ? canvas.height - 5 : canvas.height - 14;
    const clusters: Piece[] = [];
    for (let center = near ? 40 : -8; center < width + 60;)
    {
        // Whole pixels, so a cluster split across tiles paints the same as in one picture.
        const at = Math.round(center);
        const fir = random() < (near ? 0.2 : 0.55);
        const spread = (near ? 14 : 10) + random() * (near ? 22 : 14);
        clusters.push(
            streamPiece(random, (g, r, paint) =>
            {
                // Firs and shrubs stand sunk in their drift.
                const high = (near ? 6 : 5) + Math.floor(r() * (near ? 10 : 6));
                if (fir) {foregroundFir(g, at, root + 4, (near ? 18 : 26) + Math.floor(r() * (near ? 12 : 20)), r, paint);}
                else {foregroundShrub(g, at, root - high + 4, spread, near ? 26 : 22, r, paint);}
                foregroundDrift(g, at, root, Math.round(spread * (near ? 1.8 : 1.6)), high, paint);
            }),
        );
        // The back layer's drifts always overlap, so its rise runs unbroken.
        center += near ? spread * 2 + 60 + random() * 140 : spread * (1.4 + random() * 0.9);
    }
    return [pieces(clusters)];
}

/** The mountains' two foreground layers, back to front, with their scroll rates. */
export const snowyForegrounds: { rate: number; build: (width: number) => Pass[] }[] = [
    { rate: 1.2, build: width => snowyForeground(width, false) },
    { rate: 1.5, build: width => snowyForeground(width, true) },
];
