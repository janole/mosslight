import { weather } from "./atmosphere.ts";
import { camera, canvas, ctx } from "./canvas.ts";
import { clock } from "./clock.ts";
import { level } from "./level.ts";
import { color, type Role } from "./palette.ts";
import type { Creature, CreatureKind, Point, Rect, Tree } from "./types.ts";

// Creatures the net catches. A creature's position is a pure function of play time and the
// weather, so the baseline can pose any moment by setting the clock. The only state is which
// creatures this run has caught, and when and where.

const ease = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

// Wander: two sines per axis around the home point, up to 18 px either side and 6 px up or down.
function wanderAround({ x, y }: Point, s: number): Point
{
    return {
        x: x + 14 * Math.sin(0.7 * s) + 4 * Math.sin(1.9 * s),
        y: y + 4 * Math.sin(1.3 * s) + 2 * Math.sin(3.1 * s),
    };
}

// In the rain every creature shelters on the trunk of the nearest big tree, under its crown. Those
// sharing a tree take turns left and right of its middle and step up the trunk, so none overlap.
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
    const tree = nearestTree(creature);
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

/** Where creature i is at the given play time and rain strength, in world pixels. */
export function creatureAt(i: number, time = clock.play, rain = weather()): Point
{
    const creature = level.creatures[i];
    const shelter = shelters[i];
    if (!creature || !shelter) {return { x: 0, y: 0 };}
    const home = wanderAround(creature, time + creature.seed);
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
export function creatureIn(box: Rect): boolean
{
    return level.creatures.some((_, i) => !caught.has(i) && inRect(creatureAt(i), box));
}

/** Catches every creature not yet caught inside the net's rect; returns how many it caught. */
export function catchIn(box: Rect): number
{
    let count = 0;
    level.creatures.forEach((_, i) =>
    {
        const at = creatureAt(i);
        if (caught.has(i) || !inRect(at, box)) {return;}
        caught.set(i, { time: clock.play, at });
        count++;
    });
    return count;
}

/** Forgets every catch, for a fresh run. */
export function clearCatches(): void
{
    caught.clear();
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

// Moth frames, 9 wide: wings up, level, down. b wing, t wing edge, k body, a antennae. At rest the
// wings fold into a tent, 5 wide.
const flightFrames = [
    ["bb.....bb", "tbb.k.bbt", ".tbbkbbt.", "....k...."],
    ["..a...a..", "tbbbkbbbt", ".tbbkbbt.", "..b.k.b.."],
    ["..a.k.a..", ".bbbkbbb.", "tbb.k.bbt", "tb.....bt"],
];
const restFrame = ["..k..", ".bkb.", "tbkbt", "t...t"];
// A four-step flap, up, level, down, level, at 12 frames a second: a calm three beats a second.
const flapCycle = [0, 1, 2, 1];
const flapRate = 12;
const looks: Record<CreatureKind, Record<string, Role>> = {
    duskMoth: { b: "leather", t: "tan", k: "kit", a: "kit" },
};

function pixel(x: number, y: number, role: Role): void
{
    ctx.fillStyle = color(role);
    ctx.fillRect(Math.round(x - camera.x), Math.round(y), 1, 1);
}

function drawCreature(creature: Creature, i: number, at: Point, resting: boolean): void
{
    const frame = resting
        ? restFrame
        : (flightFrames[flapCycle[Math.floor(clock.play * flapRate + i) % flapCycle.length] ?? 0] ?? []);
    const half = Math.floor((frame[0]?.length ?? 0) / 2);
    const roles = looks[creature.kind];
    frame.forEach((row, r) =>
    {
        Array.from(row).forEach((c, j) =>
        {
            const role = roles[c];
            if (role) {pixel(Math.round(at.x) - half + j, Math.round(at.y) - 2 + r, role);}
        });
    });
}

// A catch bursts into eight sparkles that turn as they spread: little crosses for a quarter
// second, then twinkling points, gone after 0.6 s.
function drawSparkles(at: Point, age: number): void
{
    const f = Math.min(1, age / 0.45);
    const r = 3 + 11 * (1 - (1 - f) * (1 - f));
    for (let k = 0; k < 8; k++)
    {
        const a = (k * Math.PI) / 4 + age * 2.5;
        const reach = r * (k % 2 ? 0.7 : 1);
        const x = at.x + Math.cos(a) * reach;
        const y = at.y + Math.sin(a) * reach;
        if (age < 0.25)
        {
            pixel(x, y, "firefly");
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {pixel(x + dx, y + dy, "fireflyGlow");}
        }
        else if ((Math.floor(age * 30) + k) % 3 !== 0) {pixel(x, y, k % 2 ? "fireflyGlow" : "firefly");}
    }
}

/** Draws the creatures in view that are still free, and the sparkles of fresh catches. */
export function drawCreatures(): void
{
    const rain = weather();
    const resting = shelterAmount(rain) > 0.97;
    level.creatures.forEach((creature, i) =>
    {
        const taken = caught.get(i);
        if (taken)
        {
            const age = clock.play - taken.time;
            if (age >= 0 && age < 0.6) {drawSparkles(taken.at, age);}
            return;
        }
        const at = creatureAt(i, clock.play, rain);
        if (at.x < camera.x - 24 || at.x > camera.x + canvas.width + 24) {return;}
        drawCreature(creature, i, at, resting);
    });
}
