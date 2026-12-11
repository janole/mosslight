import { required } from "./assert.ts";
import { camera, canvas, context2d, ctx, offscreen, seededRandom } from "./canvas.ts";
import { drawLayer, type Layer } from "./chunks.ts";
import { clock } from "./clock.ts";
import { level } from "./level.ts";
import { color, type Role } from "./palette.ts";
import { riverLights } from "./sky.ts";
import { spatial, spatialRects } from "./spatial.ts";
import type { Point, Rect, SceneName, Solid } from "./types.ts";

// Water and waterfalls, motes, gnat swarms, fireflies and the passing shower: when it falls, its
// rain in three depths and the splashes where it lands.
//
// Motes fill the air in stretches as wide as the original crossing, 42 to a stretch, and only the
// stretches in view are drawn. The first keeps the original seed, so its motes stay put.
interface Mote extends Point {
    phase: number;
    near: boolean;
}
const moteStretch = 1040;
const moteStretches = new Map<number, Mote[]>();
function motesIn(stretch: number): Mote[]
{
    let motes = moteStretches.get(stretch);
    if (!motes)
    {
        const airRandom = seededRandom(stretch === 0 ? 7632 : 7632 + stretch * 7919);
        motes = Array.from({ length: 42 }, (_, i) => ({
            x: stretch * moteStretch + airRandom() * moteStretch,
            y: 112 + airRandom() * 105,
            phase: airRandom() * Math.PI * 2,
            near: i % 3 === 0,
        }));
        moteStretches.set(stretch, motes);
    }
    return motes;
}

/** Near motes drift in front of the traveler, far ones behind the river. */
export function drawMotes(near: boolean): void
{
    const rate = near ? 0.94 : 0.57;
    // A mote sways up to 7 px and is 2 px wide at most.
    const from = Math.max(0, Math.floor((camera.x * rate - 9) / moteStretch));
    const to = Math.floor((camera.x * rate + canvas.width + 9) / moteStretch);
    for (let stretch = from; stretch <= to && stretch * moteStretch < level.width; stretch++)
    {
        for (const mote of motesIn(stretch))
        {
            if (mote.near !== near || mote.phase / (Math.PI * 2) < weather() * 0.85) {continue;}
            const phase = mote.phase + clock.play * (near ? 0.6 : 0.35);
            const x = mote.x - camera.x * rate + Math.sin(phase) * 7;
            const y = mote.y + Math.cos(phase * 0.8) * 4;
            ctx.fillStyle = near ? color("moteNear") : color("moteFar");
            ctx.fillRect(Math.round(x), Math.round(y), near && Math.sin(phase) > 0.8 ? 2 : 1, 1);
        }
    }
}

const waters = level.rivers.map(water =>
{
    const waterRandom = seededRandom(water.seed);
    const ripples = Array.from({ length: 85 }, () => ({
        x: waterRandom() * water.width,
        y: Math.floor(waterRandom() * water.height),
        length: 2 + waterRandom() * 15,
        phase: waterRandom() * Math.PI * 2,
    }));
    // A bridge's posts stand down into this river, so its surface is finished over them.
    const standing = level.decks.some(d => d.x < water.x + water.width && d.x + d.width > water.x && d.postBase > water.y);
    return { water, ripples, standing };
});
const watersNear = spatial(waters, ({ water }) => [water.x, water.x + water.width]);
// One scratch for every river's compressed skyline, tall enough for the deepest.
const riverMirror = offscreen(canvas.width, Math.max(1, ...level.rivers.map(w => w.height)));
const mirrorContext = context2d(riverMirror);
mirrorContext.imageSmoothingEnabled = false;
// The structures alone, drawn before they reach the canvas so the river can mirror them; then, for
// the rivers they stand in, the surface as it was before them, and a row of it for the waterline.
const structureScratch = offscreen(canvas.width, canvas.height);
const structureContext = context2d(structureScratch);
const surfaceScratch = offscreen(canvas.width, canvas.height);
const surfaceContext = context2d(surfaceScratch);
const lineScratch = offscreen(canvas.width, 1);
const lineContext = context2d(lineScratch);

function drawRipples(water: Rect, ripples: (typeof waters)[number]["ripples"], left: number): void
{
    const lights = riverLights();
    for (const ripple of ripples)
    {
        const phase = ripple.phase + clock.play * 0.8;
        const x = left + ripple.x + Math.sin(phase) * 3;
        const light = lights.find(l => Math.abs(x - l.x) < l.reach + ripple.y * l.spread);
        const lit = light !== undefined;
        ctx.fillStyle = color(light?.lit ?? "ripple");
        ctx.fillRect(
            Math.round(x),
            water.y + ripple.y,
            Math.round((lit ? 1.65 : 1) * ripple.length * (0.65 + 0.35 * Math.cos(phase))),
            1,
        );
    }
}

/** Draws the rivers in view with their mirrored reflections, the structures layer's among them, and ripples. */
export function drawRiver(structures: Layer): void
{
    const inView = watersNear.near(camera.x, camera.x + canvas.width);
    if (inView.length > 0)
    {
        structureContext.clearRect(0, 0, canvas.width, canvas.height);
        drawLayer(structures, structureContext);
    }
    surfaceContext.clearRect(0, 0, canvas.width, canvas.height);
    for (const { water, ripples, standing } of inView)
    {
        const left = water.x - Math.round(camera.x);
        if (left + water.width <= 0 || left >= canvas.width) {continue;}
        ctx.save();
        ctx.beginPath();
        ctx.rect(left, water.y, water.width, water.height);
        ctx.clip();
        ctx.fillStyle = color("water");
        ctx.fillRect(left, water.y, water.width, water.height);
        // Compress the skyline once, structures in front, then displace pairs of reflected scanlines.
        const band = [0, water.y - 25 - 2 * water.height, canvas.width, 2 * water.height, 0, 0, canvas.width, water.height] as const;
        mirrorContext.clearRect(0, 0, canvas.width, water.height);
        mirrorContext.drawImage(canvas, ...band);
        mirrorContext.drawImage(structureScratch, ...band);
        ctx.globalAlpha = 0.27;
        for (let row = 0; row < water.height; row += 2)
        {
            const shift = Math.round(Math.sin(row * 1.7 + clock.play) * 2);
            ctx.drawImage(
                riverMirror,
                0,
                Math.max(0, water.height - row - 2),
                canvas.width,
                2,
                shift,
                water.y + row,
                canvas.width,
                2,
            );
        }
        ctx.globalAlpha = 1;
        if (standing)
        {
            // The ripples wait for drawRiverSurface, to pass in front of what stands in the water.
            surfaceContext.drawImage(canvas, left, water.y, water.width, water.height, left, water.y, water.width, water.height);
        }
        else
        {
            drawRipples(water, ripples, left);
        }
        ctx.restore();
    }
}

/**
 * Sinks the structures standing in a river, drawn since drawRiver: below the waterline they fade
 * into the surface (its colour and reflections) and the ripples pass in front of them.
 */
export function drawRiverSurface(): void
{
    const standingInView = watersNear.near(camera.x, camera.x + canvas.width).filter(w => w.standing);
    if (standingInView.length === 0) {return;}
    for (const { water } of standingInView)
    {
        const left = water.x - Math.round(camera.x);
        lineContext.clearRect(0, 0, canvas.width, 1);
        lineContext.drawImage(structureScratch, 0, water.y, canvas.width, 1, 0, 0, canvas.width, 1);
        lineContext.globalCompositeOperation = "source-in";
        lineContext.fillStyle = color("ripple");
        lineContext.fillRect(0, 0, canvas.width, 1);
        lineContext.globalCompositeOperation = "source-over";
        ctx.save();
        ctx.beginPath();
        ctx.rect(left, water.y, water.width, water.height);
        ctx.clip();
        ctx.drawImage(lineScratch, 0, water.y);
        ctx.restore();
    }
    // Keep only the surface's pixels where a structure stands: the rest of the canvas is untouched.
    structureContext.globalCompositeOperation = "source-in";
    structureContext.drawImage(surfaceScratch, 0, 0);
    structureContext.globalCompositeOperation = "source-over";
    for (const { water, ripples } of standingInView)
    {
        const left = water.x - Math.round(camera.x);
        ctx.save();
        ctx.beginPath();
        ctx.rect(left, water.y, water.width, water.height);
        ctx.clip();
        // Just under the light line a post still shows through; a dozen rows down it is gone.
        for (let row = 1; row < water.height; row++)
        {
            ctx.globalAlpha = Math.min(1, 0.3 + row * 0.06);
            ctx.drawImage(structureScratch, 0, water.y + row, canvas.width, 1, 0, water.y + row, canvas.width, 1);
        }
        ctx.globalAlpha = 1;
        drawRipples(water, ripples, left);
        ctx.restore();
    }
}

// Each column of a waterfall carries a few lit streaks falling at its own speed.
const falls = level.falls.map(fall =>
{
    const random = seededRandom(fall.seed);
    const columns = Array.from({ length: fall.width }, () => ({
        speed: 70 + random() * 40,
        streaks: Array.from({ length: 3 }, () => ({ at: random() * fall.height, length: 4 + Math.floor(random() * 12) })),
    }));
    return { fall, columns };
});
const fallsNear = spatial(falls, ({ fall }) => [fall.x - 8, fall.x + fall.width + 8]);

/** Draws the waterfalls in view, falling in streaks and churning foam where they meet the river. */
export function drawFalls(): void
{
    for (const { fall, columns } of fallsNear.near(camera.x, camera.x + canvas.width))
    {
        const left = fall.x - Math.round(camera.x);
        const bottom = fall.y + fall.height;
        for (const [i, column] of columns.entries())
        {
            const edge = i === 0 || i === fall.width - 1;
            ctx.fillStyle = edge ? color("fallShade") : color("fall");
            ctx.fillRect(left + i, fall.y, 1, fall.height);
            if (edge) {continue;}
            ctx.fillStyle = i % 4 === 1 ? color("fallShade") : color("fallLit");
            for (const streak of column.streaks)
            {
                const top = (streak.at + clock.play * column.speed) % fall.height;
                const length = Math.min(streak.length, fall.height - top);
                ctx.fillRect(left + i, fall.y + Math.floor(top), 1, length);
            }
        }
        // The lip where the water leaves the channel catches the light, and the breach's broken
        // stone shows dark either side of the water as it crosses the channel wall and the ring.
        ctx.fillStyle = color("fallLit");
        ctx.fillRect(left + 1, fall.y, fall.width - 2, 1);
        ctx.fillStyle = color("mortar");
        for (let row = 0; row < 28; row++)
        {
            const ragged = (row * 7) % 3 === 0 ? 1 : 0;
            ctx.fillRect(left - 1 - ragged, fall.y + row, 1 + ragged, 1);
            ctx.fillRect(left + fall.width, fall.y + row, 1 + ragged, 1);
        }
        // Foam churns across the foot of the fall and a little beyond.
        for (let i = -6; i < fall.width + 6; i++)
        {
            const swell = Math.sin(i * 1.3 + clock.play * 7) + Math.sin(i * 0.6 - clock.play * 4);
            const reach = Math.max(0, Math.round(2.5 + swell - Math.max(0, Math.abs(i - fall.width / 2) - fall.width / 2) / 2));
            if (!reach) {continue;}
            ctx.fillStyle = color("foam");
            ctx.fillRect(left + i, bottom - reach, 1, reach);
            ctx.fillStyle = color("fallLit");
            ctx.fillRect(left + i, bottom, 1, 1 + (reach >> 1));
        }
    }
}

// A shower repeats every 50 s of weather time: dry opening, build, full rain, clearing, dry. Paced to
// the stage: at the demo's running pace it builds over the ruins, rains hardest at the aqueduct and
// the brook, and clears over the climb to the finish. Weather time runs on across a chapter's joins,
// so the second stage stays dry and the shower returns over the third.
const weatherCycle = { period: 50, onset: 5, full: 11, clearing: 16, dry: 24 };

/** How hard it rains, from 0 (dry) to 1 (full shower). */
export function weather(time = clock.weather): number
{
    const t = time % weatherCycle.period;
    const ease = (x: number): number => x * x * (3 - 2 * x);
    if (t < weatherCycle.onset || t >= weatherCycle.dry) {return 0;}
    if (t < weatherCycle.full)
    {return ease((t - weatherCycle.onset) / (weatherCycle.full - weatherCycle.onset));}
    if (t < weatherCycle.clearing) {return 1;}
    return ease(1 - (t - weatherCycle.clearing) / (weatherCycle.dry - weatherCycle.clearing));
}

// Drops are a pure function of time and camera, so no shower can leave particles behind.
interface RainDrop {
    x: number;
    y: number;
    speed: number;
    // The drop falls once the shower is at least this strong.
    threshold: number;
}
interface RainDepth {
    count: number;
    rate: number;
    speed: number;
    length: number;
    color: Role;
    alpha: number;
    drops: RainDrop[];
}
/** Depth 0 falls behind the ruins, 1 in front of the forest floor, 2 in front of the traveler. */
export type RainLayer = 0 | 1 | 2;
const rainRandom = seededRandom(5170);
const depthStyles: Omit<RainDepth, "drops">[] = [
    { count: 150, rate: 0.3, speed: 190, length: 4, color: "showerFar", alpha: 0.5 },
    { count: 100, rate: 0.75, speed: 260, length: 7, color: "showerMid", alpha: 0.55 },
    { count: 34, rate: 1.2, speed: 340, length: 11, color: "showerNear", alpha: 0.6 },
];
const rainDepths: RainDepth[] = depthStyles.map(depth => ({
    ...depth,
    drops: Array.from({ length: depth.count }, () => ({
        x: rainRandom() * (canvas.width + 60),
        y: rainRandom() * (canvas.height + 40),
        speed: 0.85 + rainRandom() * 0.3,
        threshold: rainRandom(),
    })),
}));

/** Draws one depth of falling rain at the current shower strength. */
export function drawRain(layer: RainLayer): void
{
    const amount = weather();
    if (amount <= 0) {return;}
    const depth = required(rainDepths[layer], "a rain depth");
    const span = canvas.width + 60;
    const fall = canvas.height + 40;
    ctx.save();
    ctx.globalAlpha = depth.alpha;
    ctx.fillStyle = color(depth.color);
    for (const drop of depth.drops)
    {
        if (drop.threshold > amount) {continue;}
        const travel = clock.play * depth.speed * drop.speed;
        const y = ((drop.y + travel) % fall) - 20;
        // Wind slants every streak one pixel west for each four it falls.
        const x = ((((drop.x - camera.x * depth.rate - travel / 4) % span) + span) % span) - 30;
        for (let k = 0; k < depth.length; k += 4)
        {
            ctx.fillRect(Math.round(x + k / 4), Math.round(y - k), 1, Math.min(4, depth.length - k));
        }
    }
    ctx.restore();
}

const groundTops = spatialRects(level.solids.filter(s => s.kind !== "deck"));
const rivers = spatialRects(level.rivers);
// The topmost solid under a column, which is what the rain lands on.
function groundAt(x: number, tops: readonly Solid[]): Solid | null
{
    let top: Solid | null = null;
    for (const s of tops)
    {
        if (x >= s.x && x < s.x + s.width && (top === null || s.y < top.y)) {top = s;}
    }
    return top;
}

function hash(a: number, b: number): number
{
    let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return (h ^ (h >>> 16)) / 4294967296;
}

// Each slot replays a short impact at a fresh spot every cycle of its own.
const splashSlots = 70;
const splashPeriod = 0.55;
const splashLife = 0.22;
/** Draws rain splashes on the rivers and ground in view at the current shower strength. */
export function drawSplashes(): void
{
    const amount = weather();
    if (amount <= 0) {return;}
    // Splashes land in view, so only the rivers and ground there are looked at.
    const nearRivers = rivers.near(camera.x, camera.x + canvas.width);
    const nearTops = groundTops.near(camera.x, camera.x + canvas.width);
    for (let i = 0; i < splashSlots; i++)
    {
        if (i / splashSlots >= amount) {continue;}
        const splashClock = clock.play / splashPeriod + hash(i, 0);
        const cycle = Math.floor(splashClock);
        const age = (splashClock - cycle) * splashPeriod;
        if (age > splashLife) {continue;}
        const x = Math.floor(camera.x + hash(i, cycle) * canvas.width);
        const sx = Math.round(x - camera.x);
        const progress = age / splashLife;
        const water = nearRivers.find(w => x >= w.x && x < w.x + w.width);
        if (water)
        {
            const y = water.y + 1 + Math.floor(hash(cycle, i) ** 1.6 * (water.height - 2));
            const reach = 1 + Math.round(progress * 3);
            ctx.fillStyle = progress < 0.5 ? color("splash") : color("splashFade");
            ctx.fillRect(sx - reach - 1, y, 2, 1);
            ctx.fillRect(sx + reach, y, 2, 1);
            if (progress < 0.35) {ctx.fillRect(sx, y - 1, 1, 2);}
            continue;
        }
        const ground = groundAt(x, nearTops);
        if (ground === null) {continue;}
        const top = ground.y;
        // Tiles and cobbles are hard: the drops bounce higher off them and scatter wider.
        const hard = ground.kind === "roof" || ground.kind === "cobble";
        const lift = Math.round(Math.sin(progress * Math.PI) * (hard ? 3 : 2));
        const reach = Math.round(progress * (hard ? 2 : 1));
        ctx.fillStyle = color("splashGround");
        if (progress < 0.3) {ctx.fillRect(sx, top - 2, 1, 2);}
        ctx.fillRect(sx - 1 - reach, top - 1 - lift, 1, 1);
        ctx.fillRect(sx + 1 + reach, top - 1 - lift, 1, 1);
    }
}

// hash() spans [-0.5, 0.5); the swarms want [0, 1).
function unit(a: number, b: number): number
{
    return (hash(a, b) + 1) % 1;
}

// Mosquito swarms gather in sheltered pockets: low over the water against a bank's face, or just over
// the grass on the wider banks. Each pocket has its own repeating sighting on play time: a swarm
// gathers, hovers, disperses, then the pocket stays quiet for most of its cycle.
interface SwarmSite extends Point {
    seed: number;
    period: number;
    offset: number;
    life: number;
    count: number;
    radius: number;
}
const swarmGather = 1.6;
const swarmDisperse = 2.4;
const swarmSites: SwarmSite[] = [];
function addSwarmSite(x: number, y: number, radius: number): void
{
    const seed = swarmSites.length + 1;
    const period = 24 + unit(seed, 1) * 20;
    swarmSites.push({
        x,
        y,
        seed,
        period,
        offset: unit(seed, 2) * period,
        life: 7 + unit(seed, 3) * 4,
        count: 8 + Math.floor(unit(seed, 4) * 7),
        radius,
    });
}
// Gnats keep out of the cold: no pocket shelters them in the mountains. In the town they gather
// over the canal but not over the cobbles.
const sceneAt = (x: number): SceneName | undefined => level.stages.filter(stage => stage.left <= x).at(-1)?.scene;
for (const water of level.rivers.filter(w => sceneAt(w.x) !== "mountains"))
{
    // A bank meeting the water's end shelters the air above it.
    for (const [edge, inward] of [[water.x, 1], [water.x + water.width, -1]] as const)
    {
        if (level.banks.some(b => b.x + b.width === edge || b.x === edge))
        {
            addSwarmSite(edge + inward * (9 + unit(edge, 5) * 6), water.y - 7 - unit(edge, 6) * 4, 5);
        }
    }
}
for (const bank of level.banks.filter(b => sceneAt(b.x) !== "mountains" && sceneAt(b.x) !== "city"))
{
    for (let at = 0; at + 100 <= bank.width; at += 260)
    {
        const room = Math.min(260, bank.width - at);
        addSwarmSite(bank.x + at + room * (0.25 + unit(bank.x, at) * 0.5), bank.y - 9 - unit(at, bank.x) * 3, 6);
    }
}
// A gnat strays up to four radii plus its dispersal flight from its pocket.
const swarmsNear = spatial(swarmSites, site => [site.x - site.radius * 4 - 26, site.x + site.radius * 4 + 26]);

/** Draws the mosquito swarms in view; they keep to shelter while it rains. */
export function drawSwarms(): void
{
    const shelter = Math.min(1, Math.max(0, 1 - weather() * 2.5));
    if (shelter <= 0) {return;}
    for (const site of swarmsNear.near(camera.x, camera.x + canvas.width))
    {
        const sighting = (clock.play + site.offset) % site.period;
        if (sighting >= site.life) {continue;}
        // Gnats arrive one by one from wide around, then leave the same way once the swarm breaks up.
        const spread = Math.max(1 - sighting / swarmGather, (sighting - site.life + swarmDisperse) / swarmDisperse, 0);
        const cx = site.x + Math.sin(clock.play * 0.7 + site.seed) * 3;
        const cy = site.y + Math.sin(clock.play * 1.1 + site.seed * 2) * 1.5;
        for (let i = 0; i < site.count; i++)
        {
            const r = (k: number): number => unit(site.seed * 31 + i, k);
            if (spread > r(0) * 0.9 + 0.1 || r(1) > shelter) {continue;}
            const t = clock.play;
            const wobbleX = 0.55 * Math.sin(t * (4 + r(2) * 3) + r(3) * 6.3) + 0.45 * Math.sin(t * (11 + r(4) * 6) + r(5) * 6.3);
            const wobbleY = 0.6 * Math.sin(t * (5 + r(6) * 3) + r(7) * 6.3) + 0.4 * Math.sin(t * (13 + r(8) * 5) + r(9) * 6.3);
            const away = r(10) * Math.PI * 2;
            const flight = spread * 26;
            const x = cx + wobbleX * site.radius * (1 + spread) + Math.cos(away) * flight;
            const y = cy + wobbleY * site.radius * 0.6 * (1 + spread) + Math.sin(away) * flight * 0.5 - spread * 6;
            // Wings catch the low sun in brief glints.
            ctx.fillStyle = Math.sin(t * (17 + r(11) * 9) + r(12) * 6.3) > 0.7 ? color("gnatLit") : color("gnat");
            ctx.fillRect(Math.round(x - camera.x), Math.round(y), 1, 1);
        }
    }
}

// Fireflies rise from the tall grass of a meadow, each wandering about its own spot and glowing for
// a moment of its own blink cycle. Like the motes, they keep out of the rain.
interface Firefly extends Point {
    period: number;
    offset: number;
    phase: number;
    threshold: number;
}
const fireflies = level.meadows.flatMap(field =>
    Array.from({ length: Math.floor(field.width / 6) }, (_, i): Firefly =>
    {
        const r = (k: number): number => unit(field.seed * 53 + i, k);
        return {
            x: field.x + 6 + r(0) * (field.width - 12),
            y: field.y - 6 - r(1) ** 1.5 * (field.height + 16),
            period: 2.4 + r(2) * 2.6,
            offset: r(3) * 5,
            phase: r(4) * Math.PI * 2,
            threshold: r(5),
        };
    }),
);
// A firefly wanders up to 9 px and its glow reaches 1 px further.
const firefliesNear = spatial(fireflies, fly => [fly.x - 10, fly.x + 10]);

/** Draws the fireflies over the meadows in view; they hide as the rain comes. */
export function drawFireflies(): void
{
    const shown = 1 - weather() * 1.5;
    if (shown <= 0) {return;}
    for (const fly of firefliesNear.near(camera.x, camera.x + canvas.width))
    {
        if (fly.threshold > shown) {continue;}
        const blink = ((clock.play + fly.offset) % fly.period) / fly.period;
        // Lit for the first third of the cycle, brightest in its middle.
        if (blink >= 0.34) {continue;}
        const glow = Math.sin((blink / 0.34) * Math.PI);
        const t = clock.play * 0.5 + fly.phase;
        const x = Math.round(fly.x + Math.sin(t) * 7 + Math.sin(t * 2.3) * 2 - camera.x);
        const y = Math.round(fly.y + Math.cos(t * 0.8) * 4);
        if (glow > 0.45)
        {
            ctx.fillStyle = color("fireflyGlow");
            ctx.fillRect(x - 1, y, 3, 1);
            ctx.fillRect(x, y - 1, 1, 3);
        }
        ctx.fillStyle = glow > 0.3 ? color("firefly") : color("fireflyGlow");
        ctx.fillRect(x, y, 1, 1);
    }
}
