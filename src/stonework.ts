import { required } from "./assert.ts";
import { type Brush, type Random,seededRandom } from "./canvas.ts";
import { measured, type Pass, pieces } from "./chunks.ts";
import { level } from "./level.ts";
import type { Paint } from "./palette.ts";
import type { Deck, Landing, Ruin, SeededRect } from "./types.ts";

// Structures every scene can use, cut stone by stone: bridges and landings, arches, ruins, the
// aqueduct's channel and the ruined tower, with the handholds that make walls climbable.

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

/** One chipped stone; each column has a top and bottom, so the same face can taper into a wedge. */
export function stone(g: Brush, x: number, width: number, bounds: StoneBounds, random: Random, paint: Paint): void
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

/** A wall of stones in courses, each course high. */
export function wall(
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

/** Handholds jutting from the west face of a climbable wall, one at every course. */
export function handholds(g: Brush, landing: Landing, random: Random, paint: Paint): void
{
    for (const zone of landing.holds)
    {
        for (let y = landing.y + 2; y < zone.y + zone.height; y += 8)
        {
            const reach = 4 + Math.floor(random() * 4);
            stone(g, zone.x + zone.width - reach, reach + 4, () => [y, y + 4], random, paint);
            // The moon's rim on the hold's top and outer end, transparent until night falls.
            g.fillStyle = paint("moonEdge");
            g.fillRect(zone.x + zone.width - reach, y, reach, 1);
            g.fillRect(zone.x + zone.width - reach, y + 1, 1, 2);
        }
    }
}

// A tower's walls broken down to the walking floor, an arrow slit in its face and ivy hanging from
// the break. Only the east corner still stands, in a jagged stub above the top.
function ruinedTower(g: Brush, tower: Landing, paint: Paint): void
{
    const random = seededRandom(tower.seed);
    const { x, y, width, height } = tower;
    wall(g, x, y, width, height, 8, random, paint);
    handholds(g, tower, random, paint);
    brokenPier(g, x + width - 15, y, 15, 6, 7, random, paint);
    // A couple of fallen merlons still sit on the west half of the break.
    stone(g, x + 18, 6, () => [y - 4, y], random, paint);
    stone(g, x + 31, 8, i => [y - 6 + Math.floor(i / 3), y], random, paint);
    // The slit is dark inside, its sill catching the light.
    const slit = { x: x + Math.floor(width * 0.55), y: y + 13, height: 16 };
    g.fillStyle = paint("stonePit");
    g.fillRect(slit.x - 1, slit.y - 1, 5, slit.height + 2);
    g.fillStyle = paint("mortar");
    g.fillRect(slit.x, slit.y, 3, slit.height);
    g.fillStyle = paint("ravineDeep");
    g.fillRect(slit.x + 1, slit.y + 2, 1, slit.height - 4);
    g.fillStyle = paint("stoneLit");
    g.fillRect(slit.x - 1, slit.y + slit.height + 1, 5, 1);
    for (const along of [0.2, 0.42, 0.7, 0.92]) {hangVine(g, x + Math.round(width * along), y, random, paint);}
    hangVine(g, x + width - 6, y - 38, random, paint);
}

// What is left of an aqueduct's channel on the crown of its arch, where a waterfall leaves it: a
// trough whose front wall is filled down to the ring, broken off in steps at both ends, with water
// glinting along its top. The fall itself is drawn over the front in src/atmosphere.ts.
function channel(g: Brush, fall: SeededRect, paint: Paint): void
{
    const a = level.arches.find(arch => arch.x < fall.x && fall.x + fall.width < arch.x + arch.width);
    if (!a) {return;}
    const random = seededRandom(fall.seed + 1);
    const radius = a.width / 2;
    const rise = Math.round(a.height * 0.7);
    const spring = a.y + rise;
    // The ring's outer edge under a column, where the filling stops.
    const ringTop = (x: number): number =>
        Math.round(spring - rise * Math.sqrt(Math.max(0, 1 - ((x + 0.5 - a.x - radius) / radius) ** 2)));
    const lip = fall.y - 2;
    const left = fall.x - 30 - Math.floor(random() * 6);
    const right = fall.x + fall.width + 30 + Math.floor(random() * 6);
    // Toward each end the courses break off lower, a few pixels a column.
    const top = (x: number): number =>
        lip + Math.max(0, 9 - (x - left)) + Math.max(0, 9 - (right - 1 - x)) + (x - left < 9 || right - 1 - x < 9 ? Math.floor(random() * 3) : 0);
    const tops = Array.from({ length: right - left }, (_, i) => top(left + i));
    const course = 6;
    for (let row = lip; row < spring; row += course)
    {
        for (let i = 0; i < right - left;)
        {
            const w = Math.min(right - left - i, 8 + Math.floor(random() * 7));
            const from = i;
            stone(
                g,
                left + i,
                w,
                c => [Math.max(row, required(tops[from + c], "a channel top")), Math.min(row + course, ringTop(left + from + c) + 1)],
                random,
                paint,
            );
            i += w;
        }
    }
    // Water glints along the channel's top wherever the courses still hold it.
    for (const [i, t] of tops.entries())
    {
        if (t > lip) {continue;}
        g.fillStyle = (left + i) % 5 ? paint("fall") : paint("fallLit");
        g.fillRect(left + i, lip, 1, 2);
    }
    hangVine(g, left + 4, lip + 8, random, paint);
    hangVine(g, right - 6, lip + 7, random, paint);
}

/** Bridges, then landings with their handholds, then arches with any channel they carry, and towers, each from its own seed. */
export const structures = (): Pass[] => [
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
                handholds(g, landing, random, paint);
            }),
        ),
        ...level.arches.map(a =>
            measured((g, paint) =>
            {
                arch(g, a, paint);
            }),
        ),
        ...level.falls.map(fall =>
            measured((g, paint) =>
            {
                channel(g, fall, paint);
            }),
        ),
        ...level.towers.map(tower =>
            measured((g, paint) =>
            {
                ruinedTower(g, tower, paint);
            }),
        ),
    ]),
];
/** Ruins sit between the far woods and the big trees, so trunks and crowns always pass in front. */
export const ruins = (): Pass[] => [
    pieces(
        level.ruins.map(r =>
            measured((g, paint) =>
            {
                drawRuin(g, r, paint);
            }),
        ),
    ),
];
