import { required } from "./assert.ts";
import { type Brush, type Random, seededRandom } from "./canvas.ts";
import { measured, type Pass, pieces } from "./chunks.ts";
import { level } from "./level.ts";
import type { Paint } from "./palette.ts";
import type { Landing, SeededRect } from "./types.ts";

// The newer forest pieces: fallen logs, mossy stepping stones, hollow stumps and tall grass. Each
// draws from its own seed, with fillRect only, so its extent can be measured like any piece.

// A strip of moss along a top edge, dripping a pixel or two down the side.
function mossCap(g: Brush, x: number, y: number, width: number, random: Random, paint: Paint): void
{
    for (let i = 0; i < width; i++)
    {
        const drip = random() < 0.2 ? 2 + Math.floor(random() * 2) : 1;
        g.fillStyle = paint("moss");
        g.fillRect(x + i, y, 1, 1 + drip);
        g.fillStyle = random() < 0.3 ? paint("mossSun") : paint("mossLit");
        g.fillRect(x + i, y, 1, 1);
    }
}

function fernSprig(g: Brush, x: number, y: number, random: Random, paint: Paint): void
{
    for (let stem = 0; stem < 4; stem++)
    {
        const lean = (stem - 1.5) * (1 + random());
        const h = 3 + Math.floor(random() * 5);
        g.fillStyle = required([paint("fernDark"), paint("fernMid"), paint("fernLit")][stem % 3], "a fern shade");
        for (let n = 1; n <= h; n++) {g.fillRect(x + Math.round(lean * (n / h) ** 1.5), y - n, 1, 1);}
    }
}

// The trunk tapers east to a splintered crown end; the root plate stands on edge at the west end.
function fallenLog(g: Brush, log: SeededRect, paint: Paint): void
{
    const random = seededRandom(log.seed);
    const { x, y, width, height } = log;
    // The plate is a narrow ellipse of earth threaded with roots, mostly above the path.
    for (let dy = -19; dy <= 12; dy++)
    {
        const half = Math.round(Math.sqrt(Math.max(0, 1 - (dy / 19) ** 2)) * 8);
        g.fillStyle = Math.abs(dy) < 12 ? paint("earthWarm") : paint("earthMid");
        g.fillRect(x - half, y + 5 + dy, 2 * half + 1, 1);
    }
    for (let n = 0; n < 9; n++)
    {
        const angle = (n / 8) * Math.PI * 1.4 - Math.PI * 1.2;
        const reach = 10 + Math.floor(random() * 11);
        g.fillStyle = paint("root");
        for (let r = 4; r < reach; r++)
        {
            g.fillRect(Math.round(x + Math.cos(angle) * r * 0.6), Math.round(y + 5 + Math.sin(angle) * r), 1, 1);
        }
    }
    for (let i = 0; i < width; i++)
    {
        const thick = height - Math.round((2 * i) / width);
        g.fillStyle = paint("bark");
        g.fillRect(x + i, y, 1, thick);
        g.fillStyle = paint("barkMid");
        g.fillRect(x + i, y + 1, 1, thick - 3);
        g.fillStyle = paint("barkLit");
        g.fillRect(x + i, y, 1, 1);
    }
    // Furrows run along the grain.
    for (let k = 0; k < width / 4; k++)
    {
        const at = Math.floor(random() * (width - 8));
        const row = 2 + Math.floor(random() * (height - 4));
        g.fillStyle = random() < 0.75 ? paint("bark") : paint("barkLit");
        g.fillRect(x + at, y + row, 3 + Math.floor(random() * 10), 1);
    }
    // Stubs of the lost branches reach up and forward.
    for (const along of [0.32, 0.61, 0.83])
    {
        const base = x + Math.floor(width * along + (random() - 0.5) * 10);
        const length = 4 + Math.floor(random() * 6);
        for (let n = 0; n < length; n++)
        {
            g.fillStyle = paint("barkMid");
            g.fillRect(base + Math.floor(n * 0.7), y - 1 - n, 2, 1);
            g.fillStyle = paint("barkLit");
            g.fillRect(base + Math.floor(n * 0.7), y - 1 - n, 1, 1);
        }
    }
    for (let k = 0; k < 4; k++)
    {
        const at = 6 + Math.floor(random() * (width - 24));
        const run = 6 + Math.floor(random() * 14);
        mossCap(g, x + at, y, run, random, paint);
    }
    // A vine hangs from the underside over the ravine.
    const vineX = x + Math.floor(width * 0.55);
    const vineLength = 8 + Math.floor(random() * 10);
    for (let n = 0; n < vineLength; n++)
    {
        g.fillStyle = paint("hangVine");
        g.fillRect(vineX + Math.round(Math.sin(n / 3)), y + height - 1 + n, 1, 1);
        if (n % 3 === 1)
        {
            g.fillStyle = paint("hangLeafLit");
            g.fillRect(vineX + Math.round(Math.sin(n / 3)) - 1, y + height - 1 + n, 3, 1);
        }
    }
    // The crown end snapped off: pale splinters of heartwood stick out past the bark.
    const end = x + width;
    for (let row = 0; row < height - 2; row++)
    {
        const reach = 1 + Math.floor(random() * 5);
        g.fillStyle = row % 2 ? paint("plank") : paint("plankLit");
        g.fillRect(end - 1, y + row, reach, 1);
    }
}

// One side of a gorge: earth sloping down and in from the bank above, so the gorge narrows with
// depth. The east side faces the low sun and is lit; the west side stays in shadow.
function gorgeSide(g: Brush, gorge: SeededRect, side: -1 | 1, random: Random, paint: Paint): void
{
    const { x, y, width, height } = gorge;
    const widest = Math.floor(width * 0.3);
    const lit = side > 0;
    let jag = 0;
    for (let depth = 0; depth < height; depth++)
    {
        jag = Math.max(-2, Math.min(2, jag + Math.floor(random() * 3) - 1));
        const reach = Math.max(2, Math.min(widest, Math.round(3 + depth * 0.34 + jag)));
        const from = side < 0 ? x : x + width - reach;
        const deep = depth > 34;
        g.fillStyle = lit ? (deep ? paint("earthDusk") : paint("earthMid")) : deep ? paint("earthCool") : paint("earthDusk");
        g.fillRect(from, y + depth, reach, 1);
        // The face's edge toward the gorge catches the light on the lit side and darkens on the other.
        g.fillStyle = lit ? (deep ? paint("rockEdge") : paint("rockEdgeLit")) : paint("ravineDeep");
        g.fillRect(side < 0 ? x + reach - 1 : from, y + depth, 1, 1);
    }
    for (let k = 0; k < height / 10; k++)
    {
        const depth = 4 + Math.floor(random() * (height - 8));
        const reach = Math.min(widest, 3 + depth * 0.34);
        const w = 2 + Math.floor(random() * Math.max(1, reach - 4));
        const rx = side < 0 ? x + Math.floor(random() * Math.max(1, reach - w - 1)) : x + width - Math.ceil(reach) + 1 + Math.floor(random() * Math.max(1, reach - w - 1));
        g.fillStyle = lit ? paint("rockLit") : paint("rockShadow");
        g.fillRect(rx, y + depth, w, 2);
        g.fillStyle = lit ? paint("rockEdgeLit") : paint("rockEdge");
        g.fillRect(rx, y + depth, Math.ceil(w / 2), 1);
    }
}

// A gorge: its far wall in earth darkening with depth in dithered bands, crossed by strata, buried
// rocks and roots hanging from its lip, between sloping sides.
function ravineWall(g: Brush, gorge: SeededRect, paint: Paint): void
{
    const random = seededRandom(gorge.seed);
    const { x, y, width, height } = gorge;
    const bands = [paint("ravineHigh"), paint("ravineMid"), paint("ravineDeep")];
    const bandHeight = 16;
    for (let i = 0; i < width; i++)
    {
        const lip = y + Math.round(2 * Math.sin((x + i) / 9) + random());
        for (let row = lip; row < y + height; row++)
        {
            const depth = Math.max(0, row - y);
            // Each band frays into the next on a checkerboard over its last rows.
            const fray = depth % bandHeight >= bandHeight - 3 && (row + i) % 2 === 0 ? 1 : 0;
            const band = Math.min(bands.length - 1, Math.floor(depth / bandHeight) + fray);
            g.fillStyle = required(bands[band], "a ravine band");
            g.fillRect(x + i, row, 1, 1);
        }
        // The lip itself is a line of lit earth where the far bank breaks off.
        g.fillStyle = paint("earthMid");
        g.fillRect(x + i, lip, 1, 1);
    }
    // Strata run across the far wall in broken lines.
    for (let row = y + 9; row < y + height - 6; row += 9 + Math.floor(random() * 6))
    {
        for (let i = 0; i < width;)
        {
            const run = 6 + Math.floor(random() * 22);
            if (random() < 0.65)
            {
                g.fillStyle = row - y < 30 ? paint("earthDusk") : paint("earthCool");
                g.fillRect(x + i, row + Math.round(Math.sin((x + i) / 13)), Math.min(run, width - i), 1);
            }
            i += run + 2 + Math.floor(random() * 8);
        }
    }
    for (let k = 0; k < width / 6; k++)
    {
        const rx = x + Math.floor(random() * (width - 8));
        const ry = y + 6 + Math.floor(random() ** 1.3 * (height - 20));
        const w = 3 + Math.floor(random() * 6);
        g.fillStyle = paint("earthCool");
        g.fillRect(rx, ry, w, 2);
        g.fillStyle = ry - y < 40 ? paint("earthMid") : paint("earthDusk");
        g.fillRect(rx + 1, ry, w - 2, 1);
    }
    for (let k = 0; k < width / 14; k++)
    {
        const rx = x + 3 + Math.floor(random() * (width - 6));
        const length = 5 + Math.floor(random() * 14);
        g.fillStyle = paint("root");
        for (let n = 0; n < length; n++) {g.fillRect(rx + Math.round(Math.sin(n / 4 + k) * 1.5), y + n, 1, 1);}
    }
    gorgeSide(g, gorge, -1, random, paint);
    gorgeSide(g, gorge, 1, random, paint);
}

// A boulder standing in the water: rounded shoulders, lit from the west, shaded and wet toward the
// waterline, under a moss cap.
function steppingStone(g: Brush, rock: SeededRect, paint: Paint): void
{
    const random = seededRandom(rock.seed);
    const { x, y, width, height } = rock;
    const bottom = y + height;
    // The shoulders drop away from the flat middle the traveler stands on; the foot spreads a little.
    const top = (column: number): number =>
    {
        const d = Math.abs((2 * column) / (width - 1) - 1);
        return y + Math.round(7 * (1 - Math.sqrt(1 - d ** 4)));
    };
    const face = random() < 0.5 ? paint("stoneB") : paint("stoneD");
    for (let i = -2; i < width + 2; i++)
    {
        const column = Math.max(0, Math.min(width - 1, i));
        const from = i < 0 || i >= width ? bottom - 6 : top(column);
        const h = bottom - from;
        g.fillStyle = paint("mortar");
        g.fillRect(x + i, from, 1, h);
        if (i < 0 || i >= width) {continue;}
        g.fillStyle = i < 3 ? paint("stoneEdge") : i > width - 4 ? paint("stonePit") : face;
        g.fillRect(x + i, from + 1, 1, h - 5);
        g.fillStyle = i < width / 2 ? paint("stoneLit") : paint("stoneC");
        g.fillRect(x + i, from, 1, 1);
    }
    // Cracks and pits.
    for (let k = 0; k < width / 6; k++)
    {
        const cx = x + 3 + Math.floor(random() * (width - 6));
        const cy = y + 4 + Math.floor(random() * Math.max(1, height - 10));
        g.fillStyle = paint("stonePit");
        g.fillRect(cx, cy, 1 + Math.floor(random() * 3), 1);
    }
    for (let i = 1; i < width - 1; i++)
    {
        if (random() < 0.15) {continue;}
        mossCap(g, x + i, top(i), 1, random, paint);
    }
    // The waterline rings the foot of the stone.
    g.fillStyle = paint("ripple");
    g.fillRect(x - 5, bottom - 3, 5, 1);
    g.fillRect(x + width, bottom - 3, 6, 1);
    g.fillRect(x + 1, bottom - 1, width - 2, 1);
}

function rootFlares(g: Brush, stump: Landing, random: Random, paint: Paint): void
{
    const bottom = stump.y + stump.height;
    for (const side of [-1, 1] as const)
    {
        const flare = 9 + Math.floor(random() * 4);
        for (let n = 1; n <= flare; n++)
        {
            const h = Math.round(((flare - n + 1) / flare) ** 1.6 * 16);
            const column = side < 0 ? stump.x - n : stump.x + stump.width - 1 + n;
            g.fillStyle = paint("bark");
            g.fillRect(column, bottom - h, 1, h);
            if (n < flare - 2)
            {
                g.fillStyle = paint("barkMid");
                g.fillRect(column, bottom - h + 1, 1, Math.max(1, h - 3));
            }
        }
    }
}

// The hollow at the foot, dark inside, its lip catching the light.
function hollowMouth(g: Brush, stump: Landing, paint: Paint): void
{
    const bottom = stump.y + stump.height;
    const mouth = stump.x + Math.floor(stump.width * 0.42);
    const mouthWidth = 15;
    const mouthHeight = 21;
    for (let u = 0; u < mouthWidth; u++)
    {
        const d = Math.abs((2 * u) / (mouthWidth - 1) - 1);
        const h = Math.round(mouthHeight * Math.sqrt(1 - d * d * 0.85));
        g.fillStyle = paint("earth");
        g.fillRect(mouth + u, bottom - h, 1, h);
        g.fillStyle = u < mouthWidth / 2 ? paint("plankLit") : paint("plank");
        g.fillRect(mouth + u, bottom - h - 1, 1, 1);
        if (u > 2 && u < mouthWidth - 3)
        {
            g.fillStyle = paint("earthCool");
            g.fillRect(mouth + u, bottom - h + 4, 1, h - 4);
        }
    }
}

// The rim stands up in jagged teeth on either side of the top.
function brokenRim(g: Brush, stump: Landing, random: Random, paint: Paint): void
{
    const { x, y, width } = stump;
    for (const [from, to] of [
        [0, 9],
        [width - 11, width],
    ] as const)
    {
        let tooth = 2 + Math.floor(random() * 4);
        for (let i = from; i < to; i++)
        {
            tooth = Math.max(1, Math.min(10, tooth + Math.floor(random() * 5) - 2));
            g.fillStyle = paint("barkMid");
            g.fillRect(x + i, y - tooth, 1, tooth);
            g.fillStyle = i < width / 2 ? paint("plankLit") : paint("plank");
            g.fillRect(x + i, y - tooth, 1, 1);
        }
    }
}

// A broken trunk, hollow at its foot, with root flares, knots for handholds, shelf fungus and a
// mossy top inside a jagged rim.
function hollowStump(g: Brush, stump: Landing, paint: Paint): void
{
    const random = seededRandom(stump.seed);
    const { x, y, width, height } = stump;
    const bottom = y + height;
    rootFlares(g, stump, random, paint);
    g.fillStyle = paint("bark");
    g.fillRect(x, y, width, height);
    for (let i = 1; i < width - 2; i++)
    {
        // Light comes from the west: a lit band near that edge, the far side left in shadow.
        const lit = i > 3 && i < width * 0.3;
        const grain = Math.sin(i * 1.7) + random() * 0.8;
        if (grain < 0.2) {continue;}
        g.fillStyle = lit && grain > 0.9 ? paint("barkLit") : paint("barkMid");
        const from = y + Math.floor(random() * 4);
        g.fillRect(x + i, from, 1, bottom - from - Math.floor(random() * 3));
    }
    hollowMouth(g, stump, paint);
    // Knots and broken twigs climb the west face, one at every course of the handholds.
    for (const zone of stump.holds)
    {
        for (let row = y + 3; row < zone.y + zone.height - 2; row += 8)
        {
            const reach = 3 + Math.floor(random() * 4);
            g.fillStyle = paint("barkMid");
            g.fillRect(x - reach, row, reach + 2, 2);
            g.fillStyle = paint("barkLit");
            g.fillRect(x - reach, row, reach, 1);
            g.fillStyle = paint("moonEdge");
            g.fillRect(x - reach, row, reach, 1);
        }
    }
    for (let k = 0; k < 3; k++)
    {
        const fx = x + width - 4 - Math.floor(random() * 10);
        const fy = y + 10 + Math.floor(random() * (height - 26));
        const span = 5 + Math.floor(random() * 4);
        g.fillStyle = paint("postCap");
        g.fillRect(fx, fy, span, 2);
        g.fillStyle = paint("plankLit");
        g.fillRect(fx + 1, fy, span - 2, 1);
    }
    brokenRim(g, stump, random, paint);
    mossCap(g, x + 9, y, width - 20, random, paint);
    for (let at = x + 14; at < x + width - 14; at += 9 + Math.floor(random() * 9)) {fernSprig(g, at, y, random, paint);}
}

// Blades lean and taper toward the edges of the field; some carry seed heads that catch the sun.
function tallGrass(g: Brush, field: SeededRect, paint: Paint): void
{
    const random = seededRandom(field.seed);
    const shades = [paint("tuft"), paint("fernMid"), paint("turf"), paint("fernDark")];
    for (let i = 0; i < field.width; i += random() < 0.7 ? 1 : 0)
    {
        const taper = Math.sqrt(Math.sin((Math.PI * (i + 0.5)) / field.width));
        const h = 3 + Math.round((0.45 + 0.55 * random()) * field.height * taper);
        const lean = (random() * 2 - 1) * 4;
        g.fillStyle = required(shades[Math.floor(random() * shades.length)], "a grass shade");
        let tipX = 0;
        for (let n = 0; n < h; n++)
        {
            tipX = field.x + i + Math.round(lean * (n / h) ** 2);
            g.fillRect(tipX, field.y + 2 - n, 1, 1);
        }
        const tip = field.y + 2 - h;
        if (random() < 0.14)
        {
            g.fillStyle = random() < 0.5 ? paint("turfSun") : paint("foliageSun");
            g.fillRect(tipX, tip - 1, 1, 3);
        }
        else
        {
            g.fillStyle = paint("tuftLit");
            g.fillRect(tipX, tip, 1, 1);
        }
    }
}

/** Fallen logs, stepping stones, hollow stumps and tall grass, each from its own seed. */
export const woodland = (): Pass[] => [
    pieces([
        ...level.meadows.map(field => measured((g, paint) => { tallGrass(g, field, paint); })),
        ...level.ravines.map(gorge => measured((g, paint) => { ravineWall(g, gorge, paint); })),
        ...level.logs.map(log => measured((g, paint) => { fallenLog(g, log, paint); })),
        ...level.stones.map(rock => measured((g, paint) => { steppingStone(g, rock, paint); })),
        ...level.stumps.map(stump => measured((g, paint) => { hollowStump(g, stump, paint); })),
    ]),
];
