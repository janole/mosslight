import { required } from "./assert.ts";
import { type Brush, type Random,seededRandom } from "./canvas.ts";
import { layer, measured, pieces } from "./chunks.ts";
import { level } from "./level.ts";
import type { Paint } from "./palette.ts";
import type { Deck, Rope, Ruin, SeededRect } from "./types.ts";

// Top and bottom of one column of a stone, counted from its left edge.
type StoneBounds = (column: number) => [top: number, bottom: number];

function timberBridge(g: Brush, deck: Deck, random: Random, paint: Paint): void
{
    const { x, y, width, height } = deck;
    const bottom = y + height;
    g.fillStyle = paint("deckShadow");
    g.fillRect(x, y, width, height);
    for (let post = x + 24; post < x + width; post += 65 + Math.floor(random() * 22))
    {
        const end = deck.postBase;
        g.fillStyle = paint("post");
        g.fillRect(post, bottom, 5, end - bottom);
        g.fillStyle = paint("postLit");
        g.fillRect(post, bottom + 3, 1, end - bottom - 4);
        const brace = 7 + Math.floor(random() * 8);
        for (let n = 0; n < brace; n++)
        {
            g.fillStyle = paint("brace");
            g.fillRect(post - n, bottom + brace - n, 3, 3);
            g.fillRect(post + 3 + n, bottom + brace - n, 2, 3);
        }
        g.fillStyle = paint("postCap");
        g.fillRect(post - 1, bottom + 2, 7, 2);
    }
    for (let offset = 0; offset < width;)
    {
        const w = Math.min(width - offset, 9 + Math.floor(random() * 12));
        const front = 3 + Math.floor(random() * 3);
        g.fillStyle = random() < 0.5 ? paint("plank") : paint("plankDark");
        g.fillRect(x + offset, y, w - 1, front);
        g.fillStyle = paint("plankLit");
        g.fillRect(x + offset + 1, y, Math.max(0, w - 2), 1);
        g.fillStyle = paint("plankSeam");
        g.fillRect(x + offset, y + 2, Math.floor(w * random()), 1);
        offset += w;
    }
}

// Each column has a top and bottom, so the same chipped face can taper into a wedge.
function stone(g: Brush, x: number, width: number, bounds: StoneBounds, random: Random, paint: Paint): void
{
    const face = required(
        [paint("stoneA"), paint("stoneB"), paint("stoneC"), paint("stoneD")][Math.floor(random() * 4)],
        "a stone face",
    );
    const moss = Math.floor(random() * width);
    const patch = 2 + Math.floor(random() * 6);
    const chip = Math.floor(random() * width);
    for (let i = 0; i < width; i++)
    {
        const [top, base] = bounds(i);
        const y = top + Number(i === chip || i === width - 1);
        const h = base - y;
        if (h <= 0) {continue;}
        g.fillStyle = paint("mortar");
        g.fillRect(x + i, y, 1, h);
        if (i === width - 1 || h < 3) {continue;}
        g.fillStyle = i === 0 ? paint("stoneEdge") : face;
        g.fillRect(x + i, y, 1, h - 2);
        g.fillStyle = paint("stoneLit");
        g.fillRect(x + i, y, 1, 1);
        if (i >= moss && i < moss + patch)
        {
            g.fillStyle = paint("moss");
            g.fillRect(x + i, y, 1, Math.min(h, 2 + (i % 3)));
            g.fillStyle = i % 4 ? paint("mossLit") : paint("mossSun");
            g.fillRect(x + i, y, 1, 1);
        }
        else if (random() < 0.13)
        {
            g.fillStyle = paint("stonePit");
            g.fillRect(x + i, y + Math.floor(h / 2), 1, 1);
        }
    }
}

function wall(
    g: Brush,
    x: number,
    top: number,
    width: number,
    height: number,
    course: number,
    random: Random,
    paint: Paint,
): void
{
    for (let y = top, row = 0; y < top + height; y += course, row++)
    {
        for (let i = 0; i < width;)
        {
            const w = Math.min(width - i, (row % 2 && !i ? 7 : 12) + Math.floor(random() * 6));
            stone(g, x + i, w, () => [y, Math.min(top + height, y + course)], random, paint);
            i += w;
        }
    }
}

function arch(g: Brush, a: SeededRect, paint: Paint): void
{
    const random = seededRandom(a.seed);
    const radius = a.width / 2;
    const rise = Math.round(a.height * 0.7);
    const spring = a.y + rise;
    const pier = 15;
    for (const x of [a.x, a.x + a.width - pier])
    {
        wall(g, x, spring, pier, a.y + a.height - spring, 7, random, paint);
    }
    archRing(g, a.x, spring, radius, rise, pier, 17, 0, 17, random, paint);
    for (const angle of [0.35, 0.53, 2.26, 2.38, 2.87])
    {
        hangVine(
            g,
            Math.round(a.x + radius + Math.cos(angle) * radius),
            Math.round(spring - Math.sin(angle) * rise),
            random,
            paint,
        );
    }
}

// Rasterize voussoirs first to last of a ring split into count stones between concentric half ellipses.
function archRing(
    g: Brush,
    x0: number,
    spring: number,
    radius: number,
    rise: number,
    thickness: number,
    count: number,
    first: number,
    last: number,
    random: Random,
    paint: Paint,
): void
{
    for (let k = first; k < last; k++)
    {
        const start = (k * Math.PI) / count;
        const end = ((k + 1) * Math.PI) / count;
        const point = (angle: number, inset: number): [x: number, y: number] => [
            radius + Math.cos(angle) * (radius - inset),
            spring - Math.sin(angle) * (rise - inset),
        ];
        const corners = [point(start, 0), point(end, 0), point(end, thickness), point(start, thickness)];
        const left = Math.floor(Math.min(...corners.map(p => p[0])));
        const right = Math.ceil(Math.max(...corners.map(p => p[0])));
        stone(
            g,
            x0 + left,
            right - left,
            i =>
            {
                const col = left + i + 0.5;
                const hits: number[] = [];
                for (let j = 0; j < 4; j++)
                {
                    const [x, y] = required(corners[j], "an arch corner");
                    const [xx, yy] = required(corners[(j + 1) % 4], "an arch corner");
                    if (col >= Math.min(x, xx) && col < Math.max(x, xx))
                    {
                        hits.push(y + ((yy - y) * (col - x)) / (xx - x));
                    }
                }
                return hits.length ? [Math.round(Math.min(...hits)), Math.round(Math.max(...hits))] : [0, 0];
            },
            random,
            paint,
        );
    }
}

function hangVine(g: Brush, x: number, y: number, random: Random, paint: Paint): void
{
    const length = 6 + Math.floor(random() * 11);
    for (let n = 0; n < length; n++)
    {
        if (random() < 0.24) {x += random() < 0.5 ? -1 : 1;}
        g.fillStyle = paint("hangVine");
        g.fillRect(x, y + n, 1, 2);
        if (n % 3 === 0)
        {
            g.fillStyle = random() < 0.6 ? paint("hangLeafLit") : paint("hangLeaf");
            g.fillRect(x - (n % 2), y + n, 3, 1);
        }
    }
}

// Stacked drums that shift a pixel per course; the top courses break off in a sloping wedge.
function brokenPier(
    g: Brush,
    x: number,
    base: number,
    width: number,
    courses: number,
    course: number,
    random: Random,
    paint: Paint,
): void
{
    for (let row = 0; row < courses; row++)
    {
        const bottom = base - row * course;
        const shift = row % 3 === 1 ? 1 : row % 3 === 2 ? -1 : 0;
        const top = row === courses - 1;
        const w = top ? width - 3 - Math.floor(random() * 3) : width;
        const left = x + shift + (top && random() < 0.5 ? width - w : 0);
        const lean = top ? (random() < 0.5 ? -1 : 1) * (2 + Math.floor(random() * 3)) : 0;
        for (let i = 0; i < w;)
        {
            const piece = Math.min(w - i, top ? w : 6 + Math.floor(random() * 8));
            const from = i;
            stone(
                g,
                left + i,
                piece,
                c =>
                {
                    const slope = Math.round(lean * ((from + c) / w - 0.5));
                    return [bottom - course + Math.max(0, slope), bottom];
                },
                random,
                paint,
            );
            i += piece;
        }
    }
}

// A twisted hemp rope on an iron ring, frayed into a knot at its end.
function hangingRope(g: Brush, rope: Rope, paint: Paint): void
{
    const { x, y, length } = rope;
    g.fillStyle = paint("ropeIron");
    g.fillRect(x - 1, y - 1, 3, 1);
    g.fillRect(x - 1, y, 1, 2);
    g.fillRect(x + 1, y, 1, 2);
    g.fillRect(x - 1, y + 2, 3, 1);
    for (let n = 3; n < length; n++)
    {
        g.fillStyle = paint("rope");
        g.fillRect(x, y + n, 1, 1);
        g.fillStyle = n % 3 === 0 ? paint("ropeLit") : paint("rope");
        g.fillRect(x + 1, y + n, 1, 1);
    }
    g.fillStyle = paint("rope");
    g.fillRect(x - 1, y + length - 3, 4, 3);
    g.fillStyle = paint("ropeLit");
    g.fillRect(x, y + length - 3, 2, 1);
    g.fillStyle = paint("rope");
    g.fillRect(x - 1, y + length, 1, 2);
    g.fillRect(x + 2, y + length, 1, 1);
}

function drawRuin(g: Brush, ruin: Ruin, paint: Paint): void
{
    const random = seededRandom(ruin.seed);
    const { x, y: base } = ruin;
    switch (ruin.kind)
    {
        case "brokenArch": {
            const span = { x, width: 64, pier: 10 };
            const spring = base - 40;
            const radius = span.width / 2;
            const rise = 26;
            wall(g, span.x, spring, span.pier, base - spring, 7, random, paint);
            archRing(g, span.x, spring, radius, rise, 8, 11, 3, 11, random, paint);
            const stump = span.x + span.width - span.pier;
            brokenPier(g, stump, base, span.pier, 3, 7, random, paint);
            for (const angle of [2.85, 2.0, 1.45])
            {
                hangVine(
                    g,
                    Math.round(span.x + radius + Math.cos(angle) * radius),
                    Math.round(spring - Math.sin(angle) * rise),
                    random,
                    paint,
                );
            }
            stone(g, span.x - 11, 7, () => [base - 4, base], random, paint);
            break;
        }
        case "pier": {
            const pierX = x;
            brokenPier(g, pierX, base, 16, 9, 7, random, paint);
            hangVine(g, pierX + 3, base - 60, random, paint);
            hangVine(g, pierX + 13, base - 40, random, paint);
            stone(g, pierX + 18, 9, () => [base - 5, base], random, paint);
            break;
        }
        case "wall": {
            // A low run of wall steps down from a short stump, then gives way to open ground.
            const run = x;
            brokenPier(g, run, base, 11, 4, 7, random, paint);
            wall(g, run + 11, base - 14, 12, 14, 7, random, paint);
            stone(g, run + 23, 10, i => [base - 13 + Math.floor(i / 2), base - 7], random, paint);
            wall(g, run + 23, base - 7, 14, 7, 7, random, paint);
            break;
        }
        case "rubble": {
            // Fallen courses lie low and short of the handholds so only the wall reads as a climb.
            const rubble = x;
            stone(g, rubble - 38, 14, () => [base - 10, base], random, paint);
            stone(g, rubble - 24, 12, () => [base - 8, base], random, paint);
            stone(g, rubble - 12, 12, i => [base - 11 + Math.floor(i / 2), base], random, paint);
            stone(
                g,
                rubble - 33,
                14,
                i => [base - 18 + Math.floor(Math.abs(i - 5) / 3), base - 10],
                random,
                paint,
            );
            stone(g, rubble - 19, 8, i => [base - 13 + Math.floor(i / 2), base - 8], random, paint);
            break;
        }
    }
}

/** Bridges, then landings with their handholds, then arches, each from its own seed, then ropes. */
export const structures = layer(1, () => [
    pieces([
        ...level.decks.map(deck =>
            measured((g, paint) =>
            {
                timberBridge(g, deck, seededRandom(deck.seed), paint);
            }),
        ),
        ...level.landings.map(landing =>
            measured((g, paint) =>
            {
                const random = seededRandom(landing.seed);
                wall(g, landing.x, landing.y, landing.width, landing.height, 8, random, paint);
                for (const zone of landing.holds)
                {
                    for (let y = landing.y + 2; y < zone.y + zone.height; y += 8)
                    {
                        const reach = 4 + Math.floor(random() * 4);
                        stone(g, zone.x + zone.width - reach, reach + 4, () => [y, y + 4], random, paint);
                    }
                }
            }),
        ),
        ...level.arches.map(a =>
            measured((g, paint) =>
            {
                arch(g, a, paint);
            }),
        ),
        ...level.ropes.map(rope =>
            measured((g, paint) =>
            {
                hangingRope(g, rope, paint);
            }),
        ),
    ]),
]);
/** Ruins sit between the far woods and the big trees, so trunks and crowns always pass in front. */
export const ruinLayer = layer(1, () => [
    pieces(
        level.ruins.map(r =>
            measured((g, paint) =>
            {
                drawRuin(g, r, paint);
            }),
        ),
    ),
]);
