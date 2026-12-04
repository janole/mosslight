import { weather } from "./atmosphere.ts";
import { camera, canvas, ctx } from "./canvas.ts";
import { clock } from "./clock.ts";
import { jarCount } from "./glowworms.ts";
import { level } from "./level.ts";
import { color, type Role } from "./palette.ts";
import { drawSparkles } from "./sparkles.ts";
import type { Creature, CreatureKind, Facing, Point, Rect, Traveler, Tree } from "./types.ts";

// Creatures the net catches. A creature's position is a pure function of play time, the weather,
// where the traveler is, whether the jar is lit and when (and which way) the traveler last
// disturbed it, so the baseline
// can pose any moment by setting the clock and the traveler. The only state is what this run has
// caught and disturbed.

const ease = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
function hash(n: number): number
{
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
}

// Wander: two sines per axis around the home point, up to 18 px either side and 6 px up or down
// at full size.
function wanderAround({ x, y }: Point, s: number, size = 1): Point
{
    return {
        x: x + size * (14 * Math.sin(0.7 * s) + 4 * Math.sin(1.9 * s)),
        y: y + size * (4 * Math.sin(1.3 * s) + 2 * Math.sin(3.1 * s)),
    };
}

// Dart (the hawk moth): hovers with a tiny jitter, then bolts to the next seeded point, up to 26 px
// either side of home and 9 px up or down, in 0.15 s with an ease-out.
const dartPeriod = 1.5;
const dartBolt = 0.15;
function dartPoint({ x, y }: Point, k: number, seed: number): Point
{
    return { x: x + (hash(k + seed) * 2 - 1) * 26, y: y + (hash(k * 1.7 + seed) * 2 - 1) * 9 };
}
function dartAround(home: Point, s: number, seed: number): Point
{
    const k = Math.floor(s / dartPeriod);
    const f = s - k * dartPeriod;
    const a = dartPoint(home, k, seed);
    if (f < dartPeriod - dartBolt) {return { x: a.x + 0.8 * Math.sin(s * 13), y: a.y + 0.7 * Math.sin(s * 17) };}
    const b = dartPoint(home, k + 1, seed);
    const e = 1 - Math.pow(1 - (f - (dartPeriod - dartBolt)) / dartBolt, 3);
    return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e };
}

// Drawn to light: a slow, breathing spiral around the light at the home point, flattened like a
// ring seen from the side.
function orbit({ x, y }: Point, s: number): Point
{
    const r = 8 + 4 * Math.sin(0.45 * s);
    const a = 2.1 * s;
    return { x: x + r * Math.cos(a), y: y + 0.55 * r * Math.sin(a) + 1.5 * Math.sin(5 * s) };
}

// When the traveler last disturbed each creature, and which way it went: a perching owlet takes
// off, a fleeing one is startled far off by a dash.
const disturbed = new Map<number, { time: number; away: Facing }>();
const perchFlight = 4.5;
const startle = 3;

// Perch: sits still on its home spot; disturbed, it flutters up and around a point 24 px away and
// 10 px up for 4.5 s, then glides back and lands.
function perchAt(home: Point, s: number, since: number, away: Facing): Point
{
    if (since < 0 || since > perchFlight) {return home;}
    const w = wanderAround({ x: home.x + 24 * away, y: home.y - 10 }, s, 0.7);
    const out = ease(since / 0.35) * (1 - ease((since - (perchFlight - 0.8)) / 0.8));
    return { x: home.x + (w.x - home.x) * out, y: home.y + (w.y - home.y) * out };
}

// Flee: a small wander that keeps 34 px from the traveler's chest, pushed sideways and up. A dash
// startles it 70 px away and 22 px up for two seconds; it drifts back over the next.
const fleeRadius = 34;
function fleeAt(home: Point, s: number, since: number, away: Facing, near: Point): Point
{
    const w = wanderAround(home, s, 0.5);
    if (since >= 0 && since < startle)
    {
        const go = ease(since / 0.4) * (1 - ease(since - 2));
        w.x += away * 70 * go;
        w.y -= 22 * go;
    }
    const dx = w.x - near.x;
    const dy = w.y - (near.y - 14);
    const push = fleeRadius - Math.hypot(dx, dy);
    if (push > 0)
    {
        // Which side it is pushed to eases across 20 px either side of home, so a traveler walking
        // through sends it in a swoop over the head instead of snapping it to the other side.
        w.x += Math.max(-1, Math.min(1, (home.x - near.x) / 20)) * push * 1.1;
        w.y -= push * 0.5;
    }
    return w;
}

// Whether creature i sits on its perch: a percher not in flight.
function perched(i: number, time: number): boolean
{
    if (level.creatures[i]?.behaviour !== "perch") {return false;}
    const since = time - (disturbed.get(i)?.time ?? -Infinity);
    return since < 0 || since > perchFlight;
}

// Where creature i's behaviour puts it, before the rain sends it to shelter.
function behaviourAt(i: number, creature: Creature, time: number, near: Point): Point
{
    const s = time + creature.seed;
    const disturbance = disturbed.get(i);
    const since = time - (disturbance?.time ?? -Infinity);
    const away = disturbance?.away ?? 1;
    switch (creature.behaviour)
    {
        case "wander": return wanderAround(creature, s);
        case "dart": return dartAround(creature, s, creature.seed);
        case "perch": return perchAt(creature, s, since, away);
        case "flee": return fleeAt(creature, s, since, away, near);
        case "light": return orbit(creature, s);
    }
}

// The rare moths (each stage's hawk moth or luna) are shy of the traveler in the dark and drawn in
// by the jar's light. Drawn in, a moth spirals around the traveler's chest, wider than the light
// behaviour's spiral, so the forehand sweeps through it.
const rareKinds: ReadonlySet<CreatureKind> = new Set<CreatureKind>(["hawkMoth", "luna"]);
function lureOrbit(near: Point, s: number): Point
{
    const r = 11 + 3 * Math.sin(0.45 * s);
    const a = 2.1 * s;
    return { x: near.x + r * Math.cos(a), y: near.y - 15 + 0.55 * r * Math.sin(a) + 1.5 * Math.sin(5 * s) };
}

// Moves creature i from where its behaviour puts it (at) for the traveler at near. With the jar lit,
// a rare moth spirals in to the traveler from a home within 100 px of the chest (fading out by
// 170 px), and other moths in flight lean in a little within 70 px. With no light, a rare moth darts
// up and away from a traveler within 100 px of its home, out of the net's reach.
function drawnAt(i: number, creature: Creature, at: Point, near: Point, time: number): Point
{
    const chest = { x: near.x, y: near.y - 14 };
    const fromHome = Math.hypot(creature.x - chest.x, creature.y - chest.y);
    const rare = rareKinds.has(creature.kind);
    if (jarCount(near.x))
    {
        if (perched(i, time)) {return at;}
        const pull = rare
            ? 1 - ease((fromHome - 100) / 70)
            : 0.3 * (1 - ease((Math.hypot(at.x - chest.x, at.y - chest.y) - 30) / 40));
        const orbit = lureOrbit(near, time + creature.seed);
        return { x: at.x + (orbit.x - at.x) * pull, y: at.y + (orbit.y - at.y) * pull };
    }
    if (!rare) {return at;}
    const shy = 1 - ease((fromHome - 50) / 50);
    const side = Math.max(-1, Math.min(1, (creature.x - near.x) / 20));
    return { x: at.x + side * 40 * shy, y: at.y - 56 * shy };
}

// In the rain every creature shelters on the trunk of the nearest big tree, under its crown. Those
// sharing a tree take turns left and right of its middle and step up the trunk, so none overlap.
// A percher already sits on bark and stays where it is.
function nearestTree(p: Point): Tree | undefined
{
    return level.trees.reduce<Tree | undefined>(
        (best, t) => (!best || Math.abs(t.x - p.x) < Math.abs(best.x - p.x) ? t : best),
        undefined,
    );
}
const turns = new Map<Tree, number>();
const shelters = level.creatures.map((creature): Point =>
{
    const tree = creature.behaviour === "perch" ? undefined : nearestTree(creature);
    if (!tree) {return creature;}
    const turn = turns.get(tree) ?? 0;
    turns.set(tree, turn + 1);
    return {
        x: tree.x - 3 * tree.scale * tree.facing + (turn % 2 ? -3 : 2),
        y: tree.y - (28 + 7 * turn) * tree.scale,
    };
});

// How far into shelter the creatures are, from the shower's strength.
function shelterAmount(rain: number): number
{
    return ease((rain - 0.2) / 0.35);
}

/** Where creature i is with the traveler at near (soles), at the given play time and rain strength, in world pixels. */
export function creatureAt(i: number, near: Point, time = clock.play, rain = weather()): Point
{
    const creature = level.creatures[i];
    const shelter = shelters[i];
    if (!creature || !shelter) {return { x: 0, y: 0 };}
    const home = drawnAt(i, creature, behaviourAt(i, creature, time, near), near, time);
    const s = shelterAmount(rain);
    // A small arc on the way, so the trip to shelter reads as flying, not sliding.
    const lift = Math.sin(s * Math.PI) * 10;
    return { x: home.x + (shelter.x - home.x) * s, y: home.y + (shelter.y - home.y) * s - lift };
}

// When and where each creature was caught this run; a catch lasts until a fresh run.
const caught = new Map<number, { time: number; at: Point }>();

// A creature's body, 9 by 4 px around its middle, overlaps a rect.
function inRect(at: Point, box: Rect): boolean
{
    return at.x + 4.5 > box.x && at.x - 4.5 < box.x + box.width && at.y + 2.5 > box.y && at.y - 2.5 < box.y + box.height;
}

/** Whether a creature not yet caught is inside the rect, as the demo checks before swinging. */
export function creatureIn(box: Rect, near: Point): boolean
{
    return level.creatures.some((_, i) => !caught.has(i) && inRect(creatureAt(i, near), box));
}

/** Catches every creature not yet caught inside the net's rect, swung from near; returns how many it caught. */
export function catchIn(box: Rect, near: Point): number
{
    let count = 0;
    level.creatures.forEach((_, i) =>
    {
        const at = creatureAt(i, near);
        if (caught.has(i) || !inRect(at, box)) {return;}
        caught.set(i, { time: clock.play, at });
        count++;
    });
    return count;
}

/** Forgets every catch and disturbance, for a fresh run. */
export function clearCatches(): void
{
    caught.clear();
    disturbed.clear();
}

/** Lets the traveler disturb what is near: a percher takes off within 26 px, and a dash within 60 px sets off a percher or startles a fleer. */
export function disturbCreatures(t: Traveler): void
{
    const time = clock.play;
    if (shelterAmount(weather()) >= 0.5) {return;}
    level.creatures.forEach((creature, i) =>
    {
        if (caught.has(i)) {return;}
        const at = creatureAt(i, t);
        const d = Math.hypot(at.x - t.x, at.y - (t.y - 14));
        const dash = t.dashTime > 0 && d < 60;
        const away: Facing = at.x >= t.x ? 1 : -1;
        const since = time - (disturbed.get(i)?.time ?? -Infinity);
        if ((creature.behaviour === "perch" && perched(i, time) && (d < 26 || dash)) ||
            (creature.behaviour === "flee" && dash && since > startle))
        {
            disturbed.set(i, { time, away });
        }
    });
}

/** Play time of the latest catch this run, for the net's flash. */
export function lastCatch(): number
{
    return Math.max(-Infinity, ...[...caught.values()].map(c => c.time));
}

/** How many of a stage's creatures (or, without a stage, the whole chapter's) this run has caught, and how many there are. */
export function tally(stage?: number): { caught: number; total: number }
{
    const left = stage === undefined ? -Infinity : (level.stages[stage]?.left ?? 0);
    const right = stage === undefined ? Infinity : (level.stages[stage + 1]?.left ?? Infinity);
    const inStage = level.creatures.flatMap((c, i) => (c.x >= left && c.x < right ? [i] : []));
    return { caught: inStage.filter(i => caught.has(i)).length, total: inStage.length };
}

// Moth frames, 9 wide: wings up, level, down. b wing, t wing edge, k body, a antennae, l tails.
// At rest the wings fold into a tent, 5 wide.
const flightFrames = [
    ["bb.....bb", "tbb.k.bbt", ".tbbkbbt.", "....k...."],
    ["..a...a..", "tbbbkbbbt", ".tbbkbbt.", "..b.k.b.."],
    ["..a.k.a..", ".bbbkbbb.", "tbb.k.bbt", "tb.....bt"],
];
// The hawk moth's narrow, swept wings and long body.
const hawkFrames = [
    ["t.......t", ".bb.k.bb.", "..bbkbb..", "....k...."],
    ["..a...a..", "tbbbkbbbt", "...bkb...", "....k...."],
    ["..a.k.a..", "...bkb...", ".bb.k.bb.", "t.......t"],
];
// The luna moth's long tails trail under its hind wings.
const lunaFrames = flightFrames.map((frame, f) => [
    ...frame,
    ...[["...l.l...", "...l.l..."], ["..l...l..", "..l...l.."], ["..l...l..", ".l.....l."]][f] ?? [],
]);
const restFrame = ["..k..", ".bkb.", "tbkbt", "t...t"];
// A four-step flap, up, level, down, level, at 12 frames a second: a calm three beats a second.
// The hawk moth beats twice as fast, a hum.
const flapCycle = [0, 1, 2, 1];
interface Look {
    frames: string[][];
    flapRate: number;
    roles: Record<string, Role>;
}
const looks: Record<CreatureKind, Look> = {
    duskMoth: { frames: flightFrames, flapRate: 12, roles: { b: "leather", t: "tan", k: "kit", a: "kit" } },
    rosyMaple: { frames: flightFrames, flapRate: 12, roles: { b: "rosyWing", t: "rosyBand", k: "rosyBand", a: "kit" } },
    hawkMoth: { frames: hawkFrames, flapRate: 24, roles: { b: "hawkWing", t: "hawkEdge", k: "hawkEdge", a: "kit" } },
    owlet: { frames: flightFrames, flapRate: 12, roles: { b: "owletWing", t: "owletEdge", k: "kit", a: "kit" } },
    luna: {
        frames: lunaFrames,
        flapRate: 12,
        roles: { b: "lunaWing", t: "lunaEdge", k: "foam", a: "lunaEdge", l: "lunaEdge" },
    },
};
// A perching owlet wears bark colours, and is hard to spot on the trunk.
const barkRoles: Record<string, Role> = { b: "barkMid", t: "barkLit", k: "bark" };

function pixel(x: number, y: number, role: Role): void
{
    ctx.fillStyle = color(role);
    ctx.fillRect(Math.round(x - camera.x), Math.round(y), 1, 1);
}

function drawCreature(creature: Creature, i: number, at: Point, resting: boolean): void
{
    const look = looks[creature.kind];
    const frame = resting
        ? restFrame
        : (look.frames[flapCycle[Math.floor(clock.play * look.flapRate + i) % flapCycle.length] ?? 0] ?? []);
    const half = Math.floor((frame[0]?.length ?? 0) / 2);
    const roles = perched(i, clock.play) ? barkRoles : look.roles;
    frame.forEach((row, r) =>
    {
        Array.from(row).forEach((c, j) =>
        {
            const role = roles[c];
            if (role) {pixel(Math.round(at.x) - half + j, Math.round(at.y) - 2 + r, role);}
        });
    });
}

/** Draws the creatures in view that are still free, with the traveler at near, and the sparkles of fresh catches. */
export function drawCreatures(near: Point): void
{
    const rain = weather();
    const sheltering = shelterAmount(rain) > 0.97;
    level.creatures.forEach((creature, i) =>
    {
        const taken = caught.get(i);
        if (taken)
        {
            const age = clock.play - taken.time;
            if (age >= 0 && age < 0.6) {drawSparkles(taken.at, age);}
            return;
        }
        const at = creatureAt(i, near, clock.play, rain);
        if (at.x < camera.x - 24 || at.x > camera.x + canvas.width + 24) {return;}
        drawCreature(creature, i, at, sheltering || perched(i, clock.play));
    });
}

/** How many creatures of a kind this run has caught across the chapter, and how many live in it. */
export function speciesTally(kind: CreatureKind): { caught: number; total: number }
{
    const ofKind = level.creatures.flatMap((c, i) => (c.kind === kind ? [i] : []));
    return { caught: ofKind.filter(i => caught.has(i)).length, total: ofKind.length };
}

/** Paints a kind's portrait, wings level, at 1 px per pixel from the top left of a small canvas. */
export function paintPortrait(target: CanvasRenderingContext2D, kind: CreatureKind): void
{
    const look = looks[kind];
    target.clearRect(0, 0, target.canvas.width, target.canvas.height);
    (look.frames[1] ?? []).forEach((row, r) =>
    {
        Array.from(row).forEach((c, j) =>
        {
            const role = look.roles[c];
            if (!role) {return;}
            target.fillStyle = color(role);
            target.fillRect(j, r, 1, 1);
        });
    });
}
