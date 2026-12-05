import { required } from "./assert.ts";
import { type Brush, canvas, type Random, seededRandom } from "./canvas.ts";
import { type Columns, measured, type Pass, type Piece, pieces, streamPiece } from "./chunks.ts";
import { level } from "./level.ts";
import type { Paint, Role } from "./palette.ts";
import { bankEarth, bankLips, bankRocks, type OpenSides, tower } from "./scenery.ts";
import { handholds, stone, wall } from "./stonework.ts";
import type { House, Landing, Point, Rect, SeededPoint, SeededRect, Tree } from "./types.ts";

// The walled town's art: the far city wall with its towers, two bands of roofs and spires, the
// half-timbered fronts that stand behind the street where the forest has big trees, the cobbled
// ground, and the town's pieces (the houses whose roofs are walked on, the city gate, market
// stalls, pennants, lanterns and the bell tower) and its foreground. Everything but the ground
// draws with fillRect only, so its extent can be measured like any piece.

// The far wall runs along a hill, crenellated, with a tower every so often; the upper town's hill
// shows behind it and a foothill buries its foot.
const upperTownAt = (x: number): number => 104 + 12 * Math.sin(x / 170 + 1) + 5 * Math.sin(x / 61);
const wallTopAt = (x: number): number => 109 + Math.round(2 * Math.sin(x / 120));
const wallFootAt = (x: number): number => Math.round(139 + 5 * Math.sin(x / 39) + 4 * Math.cos(x / 19));

function cityWall(width: number): Pass[]
{
    const hill: Columns = (g, left, right, paint) =>
    {
        for (let x = left; x < right; x++)
        {
            const y = Math.round(upperTownAt(x));
            g.fillStyle = paint("ridge");
            g.fillRect(x, y, 1, canvas.height - y);
            if (upperTownAt(x - 2) - upperTownAt(x + 2) > 0.5)
            {
                g.fillStyle = paint("ridgeLit");
                g.fillRect(x, y, 1, 1);
            }
        }
    };
    const curtain: Columns = (g, left, right, paint) =>
    {
        for (let x = left; x < right; x++)
        {
            const walk = wallTopAt(x);
            const merlon = ((x % 6) + 6) % 6 < 3;
            const top = merlon ? walk - 3 : walk;
            g.fillStyle = paint("aqueduct");
            g.fillRect(x, top, 1, canvas.height - top);
            g.fillStyle = paint("aqueductLit");
            g.fillRect(x, top, 1, 1);
            g.fillStyle = paint("aqueductEdge");
            g.fillRect(x, walk + 4, 1, 1);
            if (((x % 14) + 14) % 14 === 4)
            {
                g.fillStyle = paint("aqueductSlit");
                g.fillRect(x, walk + 8, 1, 4);
            }
        }
    };
    const foot: Columns = (g, left, right, paint) =>
    {
        for (let x = left; x < right; x++)
        {
            const y = wallFootAt(x);
            g.fillStyle = paint("foothill");
            g.fillRect(x, y, 1, canvas.height - y);
            if (wallFootAt(x - 2) - wallFootAt(x + 2) >= 1)
            {
                g.fillStyle = paint("foothillLit");
                g.fillRect(x, y, 1, 1);
            }
        }
    };
    const random = seededRandom(12001);
    const towers: Piece[] = [];
    for (let x = 30; x < width; x += 60 + Math.floor(random() * 90))
    {
        const at = x;
        const top = 74 + Math.floor(random() * 24);
        const w = 8 + Math.floor(random() * 9);
        towers.push(measured((g, paint) => { tower(g, at, top, w, paint); }));
    }
    return [hill, curtain, pieces(towers), foot];
}

// The wall, lit and roof roles of a band of the town across the roofs.
type BandRoles = readonly [wall: Role, lit: Role, roof: Role];
const farBand: BandRoles = ["townFar", "townFarLit", "townFarRoof"];
const nearBand: BandRoles = ["townNear", "townNearLit", "townNearRoof"];

// A gable end over a band house: the roof's two slopes meet over the middle of the wall.
function bandGable(g: Brush, x: number, eave: number, w: number, edge: number, [wallRole, , roofRole]: BandRoles, paint: Paint): void
{
    const rise = Math.round(w * 0.55);
    for (let r = 0; r < rise; r++)
    {
        const half = Math.round(((w / 2 + 1) * (r + 1)) / rise);
        const left = x + Math.floor(w / 2) - half;
        g.fillStyle = paint(wallRole);
        g.fillRect(left, eave - rise + r, 2 * half, 1);
        g.fillStyle = paint(roofRole);
        g.fillRect(left, eave - rise + r, edge, 1);
        g.fillRect(left + 2 * half - edge, eave - rise + r, edge, 1);
    }
}

// A roof seen side on over a band house, its ridge lit toward the west, and often a chimney.
function bandRoof(g: Brush, x: number, eave: number, w: number, near: boolean, [wallRole, litRole, roofRole]: BandRoles, random: Random, paint: Paint): void
{
    const rise = (near ? 6 : 4) + Math.floor(random() * (near ? 6 : 3));
    for (let r = 0; r < rise; r++)
    {
        const inset = Math.floor((rise - 1 - r) / 2);
        g.fillStyle = paint(roofRole);
        g.fillRect(x - 1 + inset, eave - rise + r, w + 2 - 2 * inset, 1);
    }
    g.fillStyle = paint(litRole);
    g.fillRect(x - 1 + Math.floor((rise - 1) / 2), eave - rise, Math.ceil(w / 3), 1);
    if (random() < 0.6)
    {
        const cx = x + 2 + Math.floor(random() * Math.max(1, w - 6));
        g.fillStyle = paint(wallRole);
        g.fillRect(cx, eave - rise - (near ? 4 : 2), near ? 3 : 2, near ? 5 : 3);
    }
}

// One house of a far band, seen across the roofs: a wall lit down its west side under a gable or a
// roof seen side on, with a window or two, some of them lit. The far band shows only its lit windows.
function bandHouse(g: Brush, x: number, eave: number, w: number, near: boolean, random: Random, paint: Paint): void
{
    const roles = near ? nearBand : farBand;
    const size = near ? 2 : 1;
    g.fillStyle = paint(roles[0]);
    g.fillRect(x, eave, w, canvas.height - eave);
    g.fillStyle = paint(roles[1]);
    g.fillRect(x, eave, size, canvas.height - eave);
    if (random() < 0.5) {bandGable(g, x, eave, w, size, roles, paint);}
    else {bandRoof(g, x, eave, w, near, roles, random, paint);}
    for (let wx = x + 3; wx < x + w - 2 - size; wx += 4 + size + Math.floor(random() * 4))
    {
        const lit = random() < 0.45;
        if (!near && !lit) {continue;}
        g.fillStyle = lit ? paint("windowLit") : paint("windowDark");
        g.fillRect(wx, eave + 3 + Math.floor(random() * 3), size, size + 1);
    }
}

// A church tower rising out of a far band: a slim shaft under a tall spire, a lit louvre near its top.
function bandSpire(g: Brush, x: number, top: number, w: number, near: boolean, paint: Paint): void
{
    g.fillStyle = near ? paint("townNear") : paint("townFar");
    g.fillRect(x, top, w, canvas.height - top);
    g.fillStyle = near ? paint("townNearLit") : paint("townFarLit");
    g.fillRect(x, top, 1, canvas.height - top);
    const rise = w * 2 + 4;
    for (let r = 0; r < rise; r++)
    {
        const half = Math.max(1, Math.round(((w / 2 + 1) * (r + 1)) / rise));
        g.fillStyle = near ? paint("townNearRoof") : paint("townFarRoof");
        g.fillRect(x + Math.floor(w / 2) - half, top - rise + r, 2 * half, 1);
    }
    g.fillStyle = paint("windowLit");
    g.fillRect(x + Math.floor(w / 2) - 1, top + 4, 2, 3);
}

// A band of the town across the roofs: houses side by side from one stream, a spire among them now and then.
function roofBand(width: number, near: boolean): Pass[]
{
    const random = seededRandom(near ? 12434 : 12289);
    const houses: Piece[] = [];
    for (let x = -30; x < width + 30;)
    {
        const at = x;
        const w = (near ? 16 : 9) + Math.floor(random() * (near ? 19 : 12));
        const ground = Math.round((near ? 174 : 152) + 6 * Math.sin(x / 53) + 5 * Math.cos(x / 31));
        const eave = ground - (near ? 12 : 6) - Math.floor(random() * (near ? 16 : 10));
        const spire = !near && random() < 0.08;
        houses.push(
            streamPiece(random, (g, r, paint) =>
            {
                if (spire) {bandSpire(g, at, eave - 26, Math.min(w, 9), near, paint);}
                else {bandHouse(g, at, eave, w, near, r, paint);}
            }),
        );
        x += (spire ? Math.min(w, 9) : w) + Math.floor(random() * 3);
    }
    return [pieces(houses)];
}

/** The far city wall with its towers, then two bands of roofs and spires, back to front, with their scroll rates. */
export const townBackdrop: { rate: number; build: (width: number) => Pass[] }[] = [
    { rate: 0.16, build: cityWall },
    { rate: 0.29, build: width => roofBand(width, false) },
    { rate: 0.48, build: width => roofBand(width, true) },
];

// A window: a dark frame round panes that are lit or dark, crossed by a mullion and a transom.
function casement(g: Brush, x: number, y: number, w: number, h: number, lit: boolean, frame: Role, paint: Paint): void
{
    g.fillStyle = paint(frame);
    g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = lit ? paint("windowLit") : paint("windowDark");
    g.fillRect(x, y, w, h);
    g.fillStyle = paint(frame);
    g.fillRect(x + Math.floor(w / 2), y, 1, h);
    g.fillRect(x, y + Math.floor(h / 3), w, 1);
}

// A diagonal brace across a panel, rising toward the side `lean` points to.
function brace(g: Brush, x: number, bottom: number, run: number, rise: number, lean: number): void
{
    for (let k = 0; k < rise; k++)
    {
        const dx = Math.round((k * run) / rise);
        g.fillRect(lean > 0 ? x + dx : x - dx - 1, bottom - 1 - k, 2, 1);
    }
}

// How wide a front is and how high its wall and its roof stand, from its scale.
function frontSize(front: Tree): { left: number; width: number; eave: number; rise: number }
{
    const width = Math.round(70 * front.scale);
    const gable = front.facing > 0;
    return {
        left: front.x - (width >> 1),
        width,
        eave: front.y - Math.round(84 * front.scale),
        rise: gable ? Math.round(width * 0.5) : Math.round(22 * front.scale),
    };
}

// Where a front's chimney stands and how high it reaches.
function frontChimney(front: Tree): Point
{
    const { left, width, eave, rise } = frontSize(front);
    return { x: left + Math.round(width * (front.facing > 0 ? 0.76 : 0.3)), y: eave - Math.round(rise * 0.6) - 10 };
}

// The measured box of a front.
type FrontSize = ReturnType<typeof frontSize>;

// A front's gable end: wall framed by the barge boards along the roof's two slopes, with an attic window.
function frontGable(g: Brush, front: Tree, { width, eave, rise }: FrontSize, random: Random, paint: Paint): void
{
    for (let r = 0; r < rise; r++)
    {
        const half = Math.round(((width / 2 + 3) * (r + 1)) / rise);
        const from = front.x - half;
        g.fillStyle = paint("frontWall");
        g.fillRect(from, eave - rise + r, 2 * half, 1);
        g.fillStyle = paint("frontRoofLit");
        g.fillRect(from, eave - rise + r, 3, 1);
        g.fillStyle = paint("frontRoof");
        g.fillRect(from + 2 * half - 3, eave - rise + r, 3, 1);
        if (r % 9 === 8)
        {
            g.fillStyle = paint("frontTimber");
            g.fillRect(from + 3, eave - rise + r, 2 * half - 6, 1);
        }
    }
    g.fillStyle = paint("frontTimber");
    g.fillRect(front.x - 1, eave - rise + 4, 2, rise - 4);
    casement(g, front.x - 8, eave - Math.round(rise * 0.42), 5, 6, random() < 0.5, "frontTimber", paint);
}

// A front's roof seen side on: courses of tiles, the ridge lit toward the west, and a dormer with a window of its own.
function frontRoof(g: Brush, { left, width, eave, rise }: FrontSize, random: Random, paint: Paint): void
{
    for (let r = 0; r < rise; r++)
    {
        const inset = Math.floor((rise - 1 - r) / 3);
        g.fillStyle = r % 4 === 3 ? paint("frontTimber") : paint("frontRoof");
        g.fillRect(left - 3 + inset, eave - rise + r, width + 6 - 2 * inset, 1);
    }
    g.fillStyle = paint("frontRoofLit");
    g.fillRect(left - 3 + Math.floor((rise - 1) / 3), eave - rise, Math.round(width * 0.45), 1);
    const dx = left + Math.round(width * 0.58);
    g.fillStyle = paint("frontWall");
    g.fillRect(dx, eave - rise + 5, 11, rise - 7);
    g.fillStyle = paint("frontRoof");
    g.fillRect(dx - 1, eave - rise + 3, 13, 2);
    g.fillRect(dx + 2, eave - rise + 1, 7, 2);
    casement(g, dx + 3, eave - rise + 7, 5, Math.max(4, rise - 12), random() < 0.6, "frontTimber", paint);
}

// One storey of a front between top and bottom: plaster lit down its west bays, in a frame of
// posts. An upper storey has braces in its corners and windows; the ground floor, which stands
// back under the jetty, has the door and a shop window (the door east of it under a gable).
function frontStorey(g: Brush, { left, width }: FrontSize, top: number, bottom: number, ground: boolean, doorEast: boolean, random: Random, paint: Paint): void
{
    const inset = ground ? 3 : 0;
    const from = left + inset;
    const span = width - 2 * inset;
    const bays = Math.max(3, Math.round(span / 15));
    const bay = span / bays;
    g.fillStyle = paint("frontWall");
    g.fillRect(from, top, span, bottom - top);
    g.fillStyle = paint("frontWallLit");
    g.fillRect(from, top, Math.round(span * 0.36), bottom - top);
    g.fillStyle = paint("frontTimber");
    g.fillRect(left, top, width, 2);
    for (let b = 0; b <= bays; b++) {g.fillRect(Math.min(from + span - 2, Math.round(from + b * bay)), top, 2, bottom - top);}
    if (ground)
    {
        const door = Math.round(from + bay * (doorEast ? bays - 2 : 1)) + 3;
        g.fillRect(door, bottom - 17, 9, 17);
        g.fillStyle = paint("frontRoofLit");
        g.fillRect(door + 1, bottom - 16, 1, 16);
        const shop = Math.round(from + bay * (doorEast ? 1 : bays - 2)) + 2;
        casement(g, shop, top + 6, Math.max(8, Math.round(bay) - 3), 8, random() < 0.7, "frontTimber", paint);
        return;
    }
    const reach = Math.min(bottom - top - 3, Math.round(bay));
    brace(g, from + 2, bottom, Math.round(bay) - 3, reach, 1);
    brace(g, from + span - 2, bottom, Math.round(bay) - 3, reach, -1);
    for (let b = 1; b < bays - 1; b++)
    {
        if (random() < 0.3) {continue;}
        const wx = Math.round(from + b * bay + (bay - 6) / 2) + 1;
        casement(g, wx, top + Math.round((bottom - top - 9) / 2) + 1, 6, 8, random() < 0.55, "frontTimber", paint);
    }
}

// A half-timbered house front behind the street: storeys of dusky plaster in a dark frame, the
// upper ones jettied out over the ground floor, windows lit here and there, a door, a chimney, and
// a gable end or a roof seen side on with a dormer. Muted, so it reads as standing behind the
// houses walked on.
function houseFront(g: Brush, front: Tree, paint: Paint): void
{
    const random = seededRandom(front.seed);
    const size = frontSize(front);
    const { eave } = size;
    const gable = front.facing > 0;
    const storeys = Math.max(2, Math.round((front.y - eave) / 28));
    const storey = (front.y - eave) / storeys;
    const chimney = frontChimney(front);
    g.fillStyle = paint("frontWall");
    g.fillRect(chimney.x, chimney.y, 6, eave - chimney.y);
    g.fillStyle = paint("frontWallLit");
    g.fillRect(chimney.x, chimney.y, 1, eave - chimney.y);
    g.fillStyle = paint("frontTimber");
    g.fillRect(chimney.x - 1, chimney.y, 8, 2);
    if (gable) {frontGable(g, front, size, random, paint);}
    else {frontRoof(g, size, random, paint);}
    for (let s = 0; s < storeys; s++)
    {
        frontStorey(g, size, Math.round(eave + s * storey), Math.round(eave + (s + 1) * storey), s === storeys - 1, !gable, random, paint);
    }
}

/** The big trees drawn as half-timbered house fronts standing behind the street. */
export function houseFronts(): Pass[]
{
    return [pieces(level.trees.map(front => measured((g, paint) => { houseFront(g, front, paint); })))];
}

// A house whose roof is deep enough to carry a chimney.
const chimneyed = (house: House): boolean => house.height >= 44;

// Where a house's chimney stands on its ridge.
function houseChimney(house: House): Point
{
    return { x: house.x + Math.round(house.width * 0.68), y: house.y - 12 };
}

const inTown = (x: number): boolean => level.stages.filter(stage => stage.left <= x).at(-1)?.scene === "city";

/** Where smoke leaves the town's chimneys: those of the houses walked on and of every other front behind the street. */
export const townChimneys: Point[] = [
    ...level.houses.filter(chimneyed).map(house => ({ x: houseChimney(house).x + 3, y: houseChimney(house).y - 2 })),
    ...level.trees.filter(front => inTown(front.x) && front.seed % 2 === 1).map(front => ({ x: frontChimney(front).x + 3, y: frontChimney(front).y - 2 })),
];

// A roof of clay tiles seen from the street: the ridge on top, which is walked on, then courses of
// tiles down to the eave, each lit along its top and shadowed under its lip, and moss in places.
function tiledRoof(g: Brush, house: House, depth: number, random: Random, paint: Paint): void
{
    const { x, y, width } = house;
    for (let r = 0; r < depth; r++)
    {
        const over = r >= depth - 3 ? 2 : r > 0 ? 1 : 0;
        const course = Math.floor((r - 1) / 3);
        const part = (r - 1) % 3;
        g.fillStyle = r === 0 ? paint("roofTileLit") : part === 2 ? paint("roofTileShade") : paint("roofTile");
        g.fillRect(x - over, y + r, width + 2 * over, 1);
        if (r === 0 || part === 2) {continue;}
        for (let c = -over + ((course * 3) % 6); c < width + over; c += 6)
        {
            g.fillStyle = paint("roofTileShade");
            g.fillRect(x + c, y + r, 1, 1);
            if (part === 0 && c + 1 < width * 0.45)
            {
                g.fillStyle = paint("roofTileLit");
                g.fillRect(x + c + 1, y + r, 3, 1);
            }
        }
    }
    for (let k = 0; k < width / 30; k++)
    {
        const mx = x + 4 + Math.floor(random() * (width - 14));
        const mw = 4 + Math.floor(random() * 6);
        g.fillStyle = paint("moss");
        g.fillRect(mx, y + 1, mw, 2);
        g.fillStyle = paint("mossLit");
        g.fillRect(mx + 1, y, mw - 2, 1);
    }
}

// A ladder standing in a climb zone: two rails and a rung every six pixels, the moon on the rungs.
function ladder(g: Brush, zone: Rect, paint: Paint): void
{
    const railLeft = zone.x + 3;
    const railRight = zone.x + zone.width - 2;
    g.fillStyle = paint("post");
    g.fillRect(railLeft, zone.y, 2, zone.height);
    g.fillRect(railRight, zone.y, 2, zone.height);
    for (let ry = zone.y + 5; ry < zone.y + zone.height - 2; ry += 6)
    {
        g.fillStyle = paint("postLit");
        g.fillRect(railLeft, ry, railRight - railLeft + 2, 2);
        g.fillStyle = paint("moonEdge");
        g.fillRect(railLeft, ry, railRight - railLeft + 2, 1);
    }
}

// A copper drainpipe down a house's west wall, from the gutter's hopper to a shoe at the foot, held
// by iron brackets; the moon runs down it after dark.
function drainpipe(g: Brush, house: House, eave: number, paint: Paint): void
{
    const x = house.x - 4;
    const bottom = house.y + house.height;
    g.fillStyle = paint("pipe");
    g.fillRect(x, eave, 3, bottom - eave - 2);
    g.fillRect(x - 3, bottom - 4, 5, 3);
    g.fillRect(x - 1, eave - 1, 5, 4);
    g.fillStyle = paint("pipeLit");
    g.fillRect(x, eave + 3, 1, bottom - eave - 7);
    g.fillRect(x - 1, eave - 1, 5, 1);
    for (let by = eave + 9; by < bottom - 8; by += 12)
    {
        g.fillStyle = paint("ropeIron");
        g.fillRect(x - 1, by, 5, 2);
    }
    g.fillStyle = paint("moonEdge");
    g.fillRect(x, eave + 3, 1, bottom - eave - 7);
}

// A house's chimney, standing behind its roof.
function chimneyStack(g: Brush, top: Point, paint: Paint): void
{
    g.fillStyle = paint("plasterShade");
    g.fillRect(top.x, top.y, 7, 13);
    g.fillStyle = paint("plasterLit");
    g.fillRect(top.x, top.y, 2, 13);
    g.fillStyle = paint("post");
    g.fillRect(top.x - 1, top.y - 1, 9, 2);
    g.fillRect(top.x + 2, top.y - 3, 3, 2);
}

// A house's front from top down to bottom: bays of plaster, lit in the west and shaded in the last,
// in a frame of posts on a sill, with a rail across at rail (none when rail is bottom).
function timberFrame(g: Brush, { x, width }: House, top: number, rail: number, bottom: number, bays: number, paint: Paint): void
{
    const bay = width / bays;
    for (let b = 0; b < bays; b++)
    {
        const from = Math.round(x + b * bay);
        g.fillStyle = b < bays * 0.4 ? paint("plasterLit") : b === bays - 1 ? paint("plasterShade") : paint("plaster");
        g.fillRect(from, top, Math.round(x + (b + 1) * bay) - from, bottom - top);
    }
    g.fillStyle = paint("plasterShade");
    g.fillRect(x, top, width, 2);
    g.fillStyle = paint("post");
    g.fillRect(x, top + 2, width, 2);
    if (rail < bottom) {g.fillRect(x, rail, width, 2);}
    for (let b = 0; b <= bays; b++) {g.fillRect(Math.min(x + width - 2, Math.round(x + b * bay)), top + 2, 2, bottom - top - 2);}
    g.fillStyle = paint("postLit");
    g.fillRect(x, top + 4, 1, bottom - top - 6);
    g.fillStyle = paint("brace");
    g.fillRect(x, bottom - 2, width, 2);
}

// A boathouse's front: wide plank doors and a small window over the water.
function boathouseDoors(g: Brush, { x, width }: House, top: number, bottom: number, random: Random, paint: Paint): void
{
    const dw = Math.min(26, Math.round(width * 0.4));
    const dx = x + Math.round((width - dw) / 2);
    for (let c = 0; c < dw; c += 4)
    {
        g.fillStyle = c % 8 ? paint("plankDark") : paint("plank");
        g.fillRect(dx + c, top + 5, Math.min(4, dw - c), bottom - top - 7);
        g.fillStyle = paint("plankSeam");
        g.fillRect(dx + c, top + 5, 1, bottom - top - 7);
    }
    g.fillStyle = paint("post");
    g.fillRect(dx - 1, top + 4, dw + 2, 1);
    g.fillRect(dx + (dw >> 1), top + 5, 1, bottom - top - 7);
    casement(g, x + 6, top + 6, 5, 5, random() < 0.5, "post", paint);
}

// A house's braces, windows and door: a window in each inner bay above the rail, and below it the
// door in the middle bay with windows in some of the others.
function houseOpenings(g: Brush, { x, width }: House, top: number, rail: number, bottom: number, bays: number, random: Random, paint: Paint): void
{
    const bay = width / bays;
    const reach = Math.min(rail - top - 5, Math.round(bay));
    g.fillStyle = paint("post");
    brace(g, x + 2, rail, Math.round(bay) - 3, reach, 1);
    brace(g, x + width - 2, rail, Math.round(bay) - 3, reach, -1);
    for (let b = 0; b < bays; b++)
    {
        const mid = Math.round(x + (b + 0.5) * bay);
        if (bays > 2 ? b > 0 && b < bays - 1 : b === 1)
        {
            casement(g, mid - 3, top + 4 + Math.round((rail - top - 13) / 2), 7, 9, random() < 0.6, "post", paint);
        }
        if (rail === bottom) {continue;}
        if (b === Math.floor(bays / 2))
        {
            g.fillStyle = paint("deckShadow");
            g.fillRect(mid - 4, bottom - 19, 9, 17);
            g.fillStyle = paint("postLit");
            g.fillRect(mid - 4, bottom - 19, 1, 17);
            g.fillStyle = paint("windowLit");
            g.fillRect(mid + 2, bottom - 10, 1, 1);
        }
        else if (random() < 0.6) {casement(g, mid - 3, rail + 5, 7, 8, random() < 0.5, "post", paint);}
    }
}

// A town house walked on along its ridge: a tiled roof with a chimney behind it and a copper gutter
// along its eave, over a front of pale plaster in a dark timber frame, with windows and a door (or
// a boathouse's wide doors under a low roof), and its ladder or drainpipe.
function house(g: Brush, home: House, paint: Paint): void
{
    const random = seededRandom(home.seed);
    const { x, y, width, height } = home;
    const bottom = y + height;
    const low = height < 40;
    const eave = y + (low ? 10 : 14);
    const top = eave + 2;
    const bays = Math.max(2, Math.round(width / 22));
    const rail = low || bottom - top < 34 ? bottom : top + Math.round((bottom - top) / 2);
    if (chimneyed(home)) {chimneyStack(g, houseChimney(home), paint);}
    tiledRoof(g, home, eave - y, random, paint);
    g.fillStyle = paint("pipe");
    g.fillRect(x - 3, eave, width + 6, 2);
    g.fillStyle = paint("pipeLit");
    g.fillRect(x - 3, eave, Math.round(width * 0.5), 1);
    timberFrame(g, home, top, rail, bottom, bays, paint);
    if (low) {boathouseDoors(g, home, top, bottom, random, paint);}
    else {houseOpenings(g, home, top, rail, bottom, bays, random, paint);}
    if (home.climb === "pipe") {drainpipe(g, home, eave, paint);}
    if (home.climb === "ladder") {for (const zone of home.holds) {ladder(g, zone, paint);}}
}

// A banner hung from a bar: cloth with a trimmed head, a band across it and a swallow tail.
function banner(g: Brush, x: number, top: number, w: number, length: number, cloth: Role, paint: Paint): void
{
    g.fillStyle = paint("post");
    g.fillRect(x - 1, top - 1, w + 2, 1);
    g.fillStyle = paint(cloth);
    g.fillRect(x, top, w, length);
    g.fillStyle = paint("bannerTrim");
    g.fillRect(x, top, w, 2);
    g.fillRect(x, top + Math.round(length * 0.45), w, 2);
    const tail = Math.floor(w / 2) - 1;
    g.fillStyle = paint(cloth);
    g.fillRect(x, top + length, tail, 4);
    g.fillRect(x + w - tail, top + length, tail, 4);
    g.fillRect(x, top + length + 4, 1, 2);
    g.fillRect(x + w - 1, top + length + 4, 1, 2);
}

// The city gate: two towers under battlements either side of a lower wall, an archway through it
// with a raised portcullis showing under its head, arrow slits, a banner down each tower's face, a
// shield over the arch and a pennant on the east tower.
function gate(g: Brush, at: SeededRect, paint: Paint): void
{
    const random = seededRandom(at.seed);
    const { x, y, width, height } = at;
    const bottom = y + height;
    const tw = 28;
    const curtain = y + 16;
    const mid = x + width / 2;
    const radius = 22;
    const spring = bottom - 34;
    // The top of the archway over a column, or the ground where the wall is whole.
    const opening = (column: number): number =>
    {
        const d = Math.abs(column + 0.5 - mid);
        return d >= radius ? bottom : Math.round(spring - Math.sqrt(radius * radius - d * d));
    };
    const from = x + tw;
    const span = width - 2 * tw;
    for (let row = curtain; row < bottom; row += 7)
    {
        for (let i = 0; i < span;)
        {
            const w = Math.min(span - i, 9 + Math.floor(random() * 6));
            const start = from + i;
            stone(g, start, w, c => [row, Math.min(row + 7, opening(start + c))], random, paint);
            i += w;
        }
    }
    for (let m = from + 2; m + 5 <= from + span; m += 9) {stone(g, m, 5, () => [curtain - 5, curtain], random, paint);}
    // The passage's depth: its shadowed head and west jamb, and the portcullis drawn up into it.
    for (let column = Math.ceil(mid - radius); column < mid + radius; column++)
    {
        const head = opening(column);
        g.fillStyle = paint("stonePit");
        g.fillRect(column, head, 1, 3);
        if ((column - Math.ceil(mid - radius)) % 5 === 2 && head < spring - 8)
        {
            g.fillStyle = paint("ropeIron");
            g.fillRect(column, head + 3, 1, Math.max(2, spring - 16 - head));
            g.fillRect(column, spring - 13, 1, 2);
        }
    }
    g.fillStyle = paint("ropeIron");
    g.fillRect(Math.ceil(mid - radius) + 6, spring - 22, 2 * radius - 12, 1);
    g.fillStyle = paint("stonePit");
    g.fillRect(Math.ceil(mid - radius), spring, 3, bottom - spring);
    g.fillStyle = paint("mortar");
    g.fillRect(Math.floor(mid + radius) - 2, spring, 2, bottom - spring);
    // The shield over the arch.
    g.fillStyle = paint("bannerTrim");
    g.fillRect(mid - 4, curtain + 5, 8, 6);
    g.fillRect(mid - 3, curtain + 11, 6, 2);
    g.fillRect(mid - 1, curtain + 13, 2, 1);
    g.fillStyle = paint("banner");
    g.fillRect(mid - 4, curtain + 5, 8, 2);
    for (const [n, tx] of [x, x + width - tw].entries())
    {
        wall(g, tx, y, tw, height, 8, random, paint);
        g.fillStyle = paint("stoneEdge");
        g.fillRect(tx - 1, y + 7, tw + 2, 2);
        for (let m = tx - 1; m + 6 <= tx + tw + 1; m += 8) {stone(g, m, 6, () => [y - 6, y], random, paint);}
        for (const sy of [y + 44, y + 78])
        {
            g.fillStyle = paint("stonePit");
            g.fillRect(tx + tw / 2 - 2, sy - 1, 4, 11);
            g.fillStyle = paint("ravineDeep");
            g.fillRect(tx + tw / 2 - 1, sy, 2, 9);
        }
        banner(g, tx + tw / 2 - 5, y + 13, 10, 20, n ? "bannerAlt" : "banner", paint);
    }
    const pole = x + width - 8;
    g.fillStyle = paint("post");
    g.fillRect(pole, y - 24, 1, 18);
    g.fillStyle = paint("banner");
    g.fillRect(pole + 1, y - 24, 9, 5);
    g.fillRect(pole + 10, y - 23, 3, 3);
    g.fillStyle = paint("bannerTrim");
    g.fillRect(pole + 1, y - 22, 9, 1);
}

// A market stall: two posts and a counter of planks heaped with goods, under a striped awning
// with a scalloped valance, strings of wares hanging from it, and a barrel beside some.
function stall(g: Brush, at: SeededRect, paint: Paint): void
{
    const random = seededRandom(at.seed);
    const { x, y, width, height } = at;
    const bottom = y + height;
    const cloth: Role = at.seed % 2 ? "banner" : "bannerAlt";
    const goods: Role[] = ["carrot", "banner", "fernLit", "bannerTrim", "linen", "rosyWing"];
    for (const px of [x + 2, x + width - 4])
    {
        g.fillStyle = paint("post");
        g.fillRect(px, y + 6, 2, height - 6);
        g.fillStyle = paint("postLit");
        g.fillRect(px, y + 9, 1, height - 9);
    }
    for (let hx = x + 8; hx < x + width - 8; hx += 5 + Math.floor(random() * 6))
    {
        const drop = 2 + Math.floor(random() * 4);
        g.fillStyle = paint("rope");
        g.fillRect(hx, y + 9, 1, drop);
        g.fillStyle = paint(required(goods[Math.floor(random() * goods.length)], "a ware"));
        g.fillRect(hx - 1, y + 9 + drop, 3, 3);
    }
    const counter = bottom - 13;
    g.fillStyle = paint("plank");
    g.fillRect(x + 3, counter + 2, width - 6, 11);
    for (let c = x + 3; c < x + width - 3; c += 6)
    {
        g.fillStyle = paint("plankSeam");
        g.fillRect(c, counter + 3, 1, 10);
    }
    g.fillStyle = paint("plankDark");
    g.fillRect(x + 3, counter + 2, width - 6, 1);
    g.fillStyle = paint("plankLit");
    g.fillRect(x + 1, counter, width - 2, 2);
    for (let hx = x + 5; hx < x + width - 9; hx += 7 + Math.floor(random() * 4))
    {
        g.fillStyle = paint(required(goods[Math.floor(random() * goods.length)], "a ware"));
        g.fillRect(hx + 1, counter - 3, 4, 1);
        g.fillRect(hx, counter - 2, 6, 2);
    }
    for (let c = -4; c < width + 4; c += 5)
    {
        const stripe = Math.floor((c + 4) / 5) % 2 === 0;
        const w = Math.min(5, width + 4 - c);
        g.fillStyle = stripe ? paint(cloth) : paint("linen");
        g.fillRect(x + c, y, w, 7);
        g.fillRect(x + c, y + 7, w, 2);
        g.fillRect(x + c + 1, y + 9, Math.max(1, w - 2), 1);
    }
    g.fillStyle = paint("deckShadow");
    g.fillRect(x - 4, y + 6, width + 8, 1);
    if (random() < 0.6)
    {
        const bx = x + width + 5;
        g.fillStyle = paint("plankDark");
        g.fillRect(bx, bottom - 13, 9, 13);
        g.fillRect(bx - 1, bottom - 10, 11, 7);
        g.fillStyle = paint("plankLit");
        g.fillRect(bx, bottom - 12, 1, 11);
        g.fillStyle = paint("ropeIron");
        g.fillRect(bx - 1, bottom - 10, 11, 1);
        g.fillRect(bx - 1, bottom - 4, 11, 1);
    }
}

// A string of pennants sagging between its ends, their colours taking turns.
function pennants(g: Brush, at: SeededRect, paint: Paint): void
{
    const cloths: Role[] = ["banner", "bannerTrim", "bannerAlt", "linen"];
    const sag = (u: number): number => at.y + Math.round((at.height - 6) * 4 * u * (1 - u));
    for (let i = 0; i <= at.width; i++)
    {
        g.fillStyle = paint("rope");
        g.fillRect(at.x + i, sag(i / at.width), 1, 1);
    }
    for (let i = 5, n = at.seed; i + 5 < at.width; i += 9, n++)
    {
        const top = sag((i + 2) / at.width) + 1;
        g.fillStyle = paint(required(cloths[n % cloths.length], "a pennant's cloth"));
        g.fillRect(at.x + i, top, 5, 2);
        g.fillRect(at.x + i + 1, top + 2, 3, 2);
        g.fillRect(at.x + i + 2, top + 4, 1, 2);
    }
}

// Where a lantern's lamp hangs, off the arm of its post.
function lampOf(lantern: Point): Point
{
    return { x: lantern.x + 5, y: lantern.y - 31 };
}

// A street lantern: an iron post with an arm, the lamp hanging from it in a soft glow.
function lantern(g: Brush, at: SeededPoint, paint: Paint): void
{
    const { x, y } = at;
    const lamp = lampOf(at);
    g.fillStyle = paint("lanternGlow");
    g.fillRect(lamp.x - 9, lamp.y - 4, 19, 9);
    g.fillRect(lamp.x - 6, lamp.y - 7, 13, 15);
    g.fillRect(lamp.x - 3, lamp.y - 10, 7, 21);
    g.fillStyle = paint("ropeIron");
    g.fillRect(x, y - 38, 2, 38);
    g.fillRect(x - 1, y - 3, 4, 3);
    g.fillRect(x, y - 39, 7, 1);
    g.fillRect(lamp.x, y - 38, 1, 3);
    g.fillRect(lamp.x - 3, lamp.y - 4, 7, 1);
    g.fillRect(lamp.x - 2, lamp.y + 3, 5, 1);
    g.fillStyle = paint("windowLit");
    g.fillRect(lamp.x - 2, lamp.y - 3, 5, 6);
    g.fillStyle = paint("ropeIron");
    g.fillRect(lamp.x - 3, lamp.y - 3, 1, 6);
    g.fillRect(lamp.x + 3, lamp.y - 3, 1, 6);
}

// The bell tower: a stone shaft with handholds up its west face and a clock on its front, the
// belfry open between two piers on the floor at its top, the bell hung in it from a yoke, and a
// tiled spire with a finial over all.
function bellTower(g: Brush, at: Landing, paint: Paint): void
{
    const random = seededRandom(at.seed);
    const { x, y, width, height } = at;
    const mid = x + (width >> 1);
    wall(g, x, y, width, height, 8, random, paint);
    handholds(g, at, random, paint);
    g.fillStyle = paint("stoneEdge");
    g.fillRect(x - 1, y, width + 2, 2);
    // The clock: a pale dial in a dark ring, its hands at a quarter to eight.
    const dial = y + 34;
    for (let dy = -10; dy <= 10; dy++)
    {
        const outer = Math.round(Math.sqrt(100 - dy * dy));
        g.fillStyle = paint("post");
        g.fillRect(mid - outer, dial + dy, 2 * outer + 1, 1);
        if (Math.abs(dy) > 8) {continue;}
        const inner = Math.round(Math.sqrt(64 - dy * dy));
        g.fillStyle = paint("linen");
        g.fillRect(mid - inner, dial + dy, 2 * inner + 1, 1);
    }
    g.fillStyle = paint("bell");
    for (const [dx, dy] of [[0, -7], [7, 0], [0, 7], [-7, 0]] as const) {g.fillRect(mid + dx, dial + dy, 1, 1);}
    g.fillStyle = paint("post");
    g.fillRect(mid - 6, dial, 7, 1);
    for (let k = 0; k < 5; k++) {g.fillRect(mid - Math.round(k * 0.6), dial + k, 1, 1);}
    // The belfry's two piers and the lintel across them.
    const head = y - 44;
    for (const px of [x, x + width - 8]) {wall(g, px, head, 8, 44, 6, random, paint);}
    wall(g, x - 2, head - 8, width + 4, 8, 8, random, paint);
    g.fillStyle = paint("stoneLit");
    g.fillRect(x - 3, head - 9, width + 6, 1);
    // The bell, hung from its yoke, and its clapper.
    g.fillStyle = paint("post");
    g.fillRect(mid - 7, head, 14, 2);
    g.fillRect(mid - 1, head + 2, 2, 2);
    for (const [row, w] of [6, 8, 8, 10, 10, 10, 12, 14, 16].entries())
    {
        g.fillStyle = paint("bell");
        g.fillRect(mid - w / 2, head + 4 + row, w, 1);
        g.fillStyle = paint("bellLit");
        g.fillRect(mid - w / 2, head + 4 + row, row === 8 ? w : 2, 1);
    }
    g.fillStyle = paint("ropeIron");
    g.fillRect(mid - 1, head + 13, 2, 3);
    // The spire.
    const eave = head - 9;
    const rise = 24;
    for (let r = 0; r < rise; r++)
    {
        const half = Math.max(1, Math.round((width / 2 + 5) * (1 - r / rise)));
        const row = eave - 1 - r;
        g.fillStyle = r % 4 === 3 ? paint("roofTileShade") : paint("roofTile");
        g.fillRect(mid - half, row, 2 * half, 1);
        g.fillStyle = paint("roofTileLit");
        g.fillRect(mid - half, row, Math.max(1, Math.round(half * 0.45)), 1);
        g.fillStyle = paint("roofTileShade");
        g.fillRect(mid + half - 2, row, 2, 1);
    }
    g.fillStyle = paint("bell");
    g.fillRect(mid - 1, eave - rise - 2, 2, 2);
}

// The far side of a canal, in shadow behind the water: a quay wall from the street down to the
// waterline, its courses just showing, a mooring ring and a weedy foot.
function farQuay(g: Brush, water: SeededRect, paint: Paint): void
{
    const street = level.banks.find(bank => bank.x + bank.width === water.x)?.y ?? water.y;
    g.fillStyle = paint("ravineHigh");
    g.fillRect(water.x, street + 2, water.width, water.y - street);
    g.fillStyle = paint("stonePit");
    g.fillRect(water.x, street + 2, water.width, 2);
    for (let row = street + 9, n = 0; row < water.y; row += 6, n++)
    {
        g.fillStyle = paint("ravineMid");
        g.fillRect(water.x, row, water.width, 1);
        for (let c = water.x + (n % 2 ? 4 : 10); c < water.x + water.width; c += 13) {g.fillRect(c, row - 5, 1, 5);}
    }
    g.fillStyle = paint("ropeIron");
    g.fillRect(water.x + (water.width >> 1) - 1, street + 12, 3, 1);
    g.fillRect(water.x + (water.width >> 1) - 2, street + 13, 1, 3);
    g.fillRect(water.x + (water.width >> 1) + 2, street + 13, 1, 3);
    g.fillRect(water.x + (water.width >> 1) - 1, street + 16, 3, 1);
    g.fillStyle = paint("moss");
    g.fillRect(water.x, water.y - 3, water.width, 5);
}

/** Canals' far quays, then houses, city gates, stalls, pennants, lanterns and bell towers, each from its own seed. */
export const town = (): Pass[] => [
    pieces([
        ...level.rivers.filter(water => inTown(water.x)).map(water => measured((g, paint) => { farQuay(g, water, paint); })),
        ...level.gates.map(at => measured((g, paint) => { gate(g, at, paint); })),
        ...level.bunting.map(at => measured((g, paint) => { pennants(g, at, paint); })),
        ...level.houses.map(home => measured((g, paint) => { house(g, home, paint); })),
        ...level.bellTowers.map(at => measured((g, paint) => { bellTower(g, at, paint); })),
        ...level.lanterns.map(at => measured((g, paint) => { lantern(g, at, paint); })),
        ...level.stalls.map(at => measured((g, paint) => { stall(g, at, paint); })),
    ]),
];

/** The town's ground: setts in staggered rows over packed earth, weeds in the joints, a quay wall down each open end and the moon on its lips. */
export function cobbles(g: CanvasRenderingContext2D, bank: SeededRect, open: OpenSides, paint: Paint): void
{
    const random = seededRandom(bank.seed);
    const faces: Role[] = ["stoneA", "stoneB", "stoneC", "stoneD"];
    g.save();
    g.translate(bank.x, bank.y);
    g.beginPath();
    g.rect(0, -12, bank.width, bank.height + 12);
    g.clip();
    g.fillStyle = paint("earth");
    g.fillRect(0, 0, bank.width, bank.height);
    bankEarth(g, bank, random, paint);
    bankRocks(g, bank, random, paint);
    g.fillStyle = paint("mortar");
    g.fillRect(0, 0, bank.width, 10);
    for (let row = 0; row < 3; row++)
    {
        for (let x = -Math.floor(random() * 4) - (row % 2 ? 3 : 0); x < bank.width;)
        {
            const w = 4 + Math.floor(random() * 4);
            g.fillStyle = paint(required(faces[Math.floor(random() * faces.length)], "a sett's face"));
            g.fillRect(x, row * 3, w - 1, row === 2 ? 3 : 2 + Number(random() < 0.5));
            if (row === 0)
            {
                g.fillStyle = random() < 0.7 ? paint("stoneLit") : paint("stoneEdge");
                g.fillRect(x, 0, w - 1, 1);
            }
            x += w;
        }
    }
    g.fillStyle = paint("stonePit");
    g.fillRect(0, 9, bank.width, 1);
    for (let x = 8 + Math.floor(random() * 30); x < bank.width - 6; x += 26 + Math.floor(random() * 50))
    {
        const blades = 2 + Math.floor(random() * 3);
        for (let b = 0; b < blades; b++)
        {
            const h = 1 + Math.floor(random() * 3);
            g.fillStyle = b % 2 ? paint("tuftLit") : paint("tuft");
            g.fillRect(x + b * 2 - (b % 2), -h, 1, h + 1);
        }
    }
    if (open.west) {wall(g, 0, 10, 10, bank.height - 10, 6, random, paint);}
    if (open.east) {wall(g, bank.width - 10, 10, 10, bank.height - 10, 6, random, paint);}
    bankLips(g, bank, open, paint);
    g.restore();
}

// A barrel standing on the bottom edge, in silhouette, its hoops and west side catching a little light.
function foregroundBarrel(g: Brush, x: number, root: number, h: number, paint: Paint): void
{
    for (let row = 0; row < h; row++)
    {
        const half = 5 + Number(row > 2 && row < h - 3);
        g.fillStyle = row === 3 || row === h - 5 ? paint("undergrowthLit") : paint("undergrowth");
        g.fillRect(x - half, root - h + row, 2 * half + 1, 1);
    }
    g.fillStyle = paint("undergrowthLit");
    g.fillRect(x - 5, root - h + 1, 1, h - 1);
}

// Two crates stacked on the bottom edge.
function foregroundCrates(g: Brush, x: number, root: number, random: Random, paint: Paint): void
{
    const w = 13 + Math.floor(random() * 5);
    const h = 10 + Math.floor(random() * 4);
    g.fillStyle = paint("undergrowth");
    g.fillRect(x - (w >> 1), root - h, w, h);
    g.fillRect(x - (w >> 1) + 3, root - h - 8, w - 6, 8);
    g.fillStyle = paint("undergrowthLit");
    g.fillRect(x - (w >> 1), root - h, w, 1);
    g.fillRect(x - (w >> 1) + 3, root - h - 8, w - 6, 1);
    g.fillRect(x - (w >> 1), root - h, 1, h);
    g.fillRect(x - (w >> 1) + 4, root - h + 4, w - 8, 1);
}

// A run of pointed fence pales on a rail.
function foregroundFence(g: Brush, x: number, root: number, random: Random, paint: Paint): void
{
    const pales = 4 + Math.floor(random() * 6);
    g.fillStyle = paint("undergrowth");
    g.fillRect(x, root - 9, pales * 6 - 3, 2);
    for (let i = 0; i < pales; i++)
    {
        const top = root - 14 - Math.floor(random() * 3);
        g.fillStyle = paint("undergrowth");
        g.fillRect(x + i * 6, top, 3, canvas.height - top);
        g.fillRect(x + i * 6 + 1, top - 1, 1, 1);
        g.fillStyle = paint("undergrowthLit");
        g.fillRect(x + i * 6, top, 1, 6);
    }
}

/** The town's foreground: barrels, stacked crates and runs of fence in silhouette along the bottom edge, from one stream. */
export function streetForeground(width: number): Pass[]
{
    const random = seededRandom(3407);
    const root = canvas.height;
    const clusters: Piece[] = [];
    for (let center = 24; center < width + 40;)
    {
        const at = Math.round(center);
        const kind = random();
        clusters.push(
            streamPiece(random, (g, r, paint) =>
            {
                if (kind < 0.35)
                {
                    foregroundBarrel(g, at, root, 15 + Math.floor(r() * 4), paint);
                    if (r() < 0.5) {foregroundBarrel(g, at + 14, root, 12 + Math.floor(r() * 3), paint);}
                }
                else if (kind < 0.7) {foregroundCrates(g, at, root, r, paint);}
                else {foregroundFence(g, at, root, r, paint);}
            }),
        );
        center += 80 + random() * 170;
    }
    return [pieces(clusters)];
}
