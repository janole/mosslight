import { required } from "./assert.ts";
import { camera, canvas } from "./canvas.ts";
import { advanceJoin, beginJoin, cancelJoin, joining, showCard, waiting } from "./chapter.ts";
import { advanceClock, startRun } from "./clock.ts";
import { catchIn, clearCatches, creatureIn, disturbCreatures } from "./creatures.ts";
import { catchGlowworms, clearGlowworms, glowwormIn } from "./glowworms.ts";
import { level } from "./level.ts";
import { kickRope } from "./ropes.ts";
import { spatial, spatialRects } from "./spatial.ts";
import { netInFront, swingDuration } from "./traveler.ts";
import type { ClimbZone, Rect, Traveler } from "./types.ts";

// The traveler's play: keyboard input, running, the held jump and the cape's glide, climbing
// handholds, ladders and ropes, the dash, the net's three strokes (forehand, serve and low sweep)
// with their catch boxes, checkpoints and respawns, stage joins, and the demo that plays the
// chapter until the first key press.

// Collision, climbing and the demo only look at the level near the traveler.
const solids = spatialRects(level.solids);
const climbZones = spatialRects(level.climbZones);
const checkpoints = spatial(level.checkpoints, p => [p.x, p.x]);
const jumpEdges = spatial(level.jumpEdges, p => [p.x, p.x]);

const halfWidth = 3;
const height = 14;
// The jump launches at jumpSpeed and keeps that speed while Space is held, for up to jumpHoldTime,
// then arcs over under riseGravity: a tap rises about 9 px, a hold of 0.14 s or more reaches
// jumpApex (stepped by frame, about 26 px). The fall is slower, under fallGravity, the cape
// catching air, that air drag caps at maxFallSpeed. A full jump let go at the top carries about
// 53 px at a run, so a stepping stone is landed short of its far edge.
// Space held on into the fall opens the cape: capeGravity, and a cap of capeFallSpeed that a faster
// fall eases down to at capeBraking, for a soft, longer glide.
// A jump pressed within coyoteTime of walking off a ledge still counts, and one pressed up to
// jumpBufferTime before landing or reaching a rope leaps the moment the traveler can.
const riseGravity = 1500;
const fallGravity = 0.6 * riseGravity;
const jumpApex = 26;
const jumpSpeed = 150;
const jumpHoldTime = (jumpApex - jumpSpeed * jumpSpeed / (2 * riseGravity)) / jumpSpeed;
const maxFallSpeed = 155;
const capeGravity = 0.4 * fallGravity;
const capeFallSpeed = 85;
const capeBraking = 600;
const coyoteTime = 0.09;
const jumpBufferTime = 0.1;
// The stage being played, an index into level.stages, and the checkpoint a fall returns to.
let stage = 0;
let checkpoint = required(level.stages[0], "the first stage").start;
// The rope the traveler hangs from, and how long until a rope can be grabbed after leaping off one.
let rope: ClimbZone | null = null;
let regrabTime = 0;
// Time left to jump after walking off a ledge, and on a jump pressed before it could be taken.
let coyote = 0;
let bufferedJump = 0;
// Time left to keep rising at jumpSpeed while Space stays held, and whether the cape opens on the fall.
let jumpHold = 0;
let capeOpen = false;
function spawnTraveler(): Traveler
{
    rope = null;
    coyote = 0;
    bufferedJump = 0;
    jumpHold = 0;
    capeOpen = false;
    return {
        ...checkpoint,
        vy: 0,
        facing: 1,
        grounded: true,
        climbing: false,
        dashTime: 0,
        dashReady: true,
        landingTime: 0,
        walking: false,
        stride: 0,
        idleTime: 0,
        swing: 0,
        stroke: "forehand",
        netHold: 0,
        swingCool: 0,
        airTime: 0,
    };
}
/** The traveler as the player or the demo moves it. */
export let traveler = spawnTraveler();
let demonstrating = true;
showCard(0);

// Enters a stage at its start; stage 0 is a fresh run, which restarts the weather dry and lets
// every caught moth and glowworm go.
function enterStage(index: number): void
{
    stage = index;
    checkpoint = required(level.stages[index], "a stage").start;
    traveler = spawnTraveler();
    if (index === 0)
    {
        startRun();
        clearCatches();
        clearGlowworms();
    }
    showCard(index);
}
type Action = "left" | "right" | "climb" | "jump" | "dash" | "swing";
const bindings: Partial<Record<string, Action>> = {
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
    ArrowUp: "climb",
    KeyW: "climb",
    Space: "jump",
    ShiftLeft: "dash",
    ShiftRight: "dash",
    KeyX: "swing",
};
// Held keys are event codes; presses are actions, consumed by the next update.
const held = new Set<string>();
const pressed = new Set<Action>();
window.addEventListener("keydown", event =>
{
    const action = bindings[event.code];
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) {return;}
    if (demonstrating && !event.repeat && (action || event.key.length === 1 || event.key === "Enter"))
    {
        demonstrating = false;
        clearInput();
        cancelJoin();
        enterStage(0);
        camera.x = 0;
        const prompt = document.getElementById("prompt");
        if (prompt) {prompt.hidden = true;}
    }
    if (!action) {return;}
    event.preventDefault();
    if (event.repeat || held.has(event.code)) {return;}
    held.add(event.code);
    pressed.add(action);
});
window.addEventListener("keyup", event => held.delete(event.code));
/** Releases every held key, such as when the window loses focus. */
export function clearInput(): void
{
    held.clear();
    pressed.clear();
}
window.addEventListener("blur", clearInput);

function moveAcross(dx: number): void
{
    const t = traveler;
    let x = Math.max(halfWidth, Math.min(level.width - halfWidth, t.x + dx));
    const swept = solids.near(Math.min(t.x, x) - halfWidth - 1, Math.max(t.x, x) + halfWidth + 1);
    for (const s of swept)
    {
        if (t.y <= s.y || t.y - height >= s.y + s.height) {continue;}
        if (dx > 0 && t.x + halfWidth <= s.x) {x = Math.min(x, s.x - halfWidth);}
        if (dx < 0 && t.x - halfWidth >= s.x + s.width) {x = Math.max(x, s.x + s.width + halfWidth);}
    }
    if (Math.abs(x - t.x - dx) > 0.00001) {t.dashTime = 0;}
    t.x = x;
}

function moveVertical(dy: number): void
{
    const t = traveler;
    let y = t.y + dy;
    t.grounded = false;
    for (const s of solids.near(t.x - halfWidth, t.x + halfWidth))
    {
        if (t.x + halfWidth <= s.x || t.x - halfWidth >= s.x + s.width) {continue;}
        if (dy >= 0 && t.y <= s.y && y >= s.y)
        {
            y = s.y;
            t.vy = 0;
            t.grounded = true;
        }
        const bottom = s.y + s.height;
        if (dy < 0 && t.y - height >= bottom && y - height <= bottom)
        {
            y = bottom + height;
            t.vy = 0;
        }
    }
    t.y = y;
}

function guideTraveler(): void
{
    clearInput();
    held.add("ArrowRight");
    // Space stays held through the rise, so every demo jump is the full one, and is let go at the top.
    if (traveler.grounded || traveler.climbing || traveler.vy < 0) {held.add("Space");}

    if (
        traveler.grounded &&
        jumpEdges
            .near(traveler.x, traveler.x + 6)
            .some(edge => traveler.y === edge.y && traveler.x >= edge.x - 6 && traveler.x <= edge.x)
    )
    {
        pressed.add("jump");
    }
    if (
        climbZones
            .near(traveler.x - 8, traveler.x + 8)
            .some(z =>
                z.ledge
                    ? traveler.x >= z.x && traveler.x <= z.x + z.width && traveler.y > z.ledge.y
                    : traveler.x >= z.x - 8 && traveler.x <= z.x + z.width + 8,
            )
    )
    {
        held.add("ArrowUp");
    }
    // Leap on from a rope a little below its top, so the next rope is caught on the way down instead of flown over.
    if (rope && traveler.y <= rope.y + 30) {pressed.add("jump");}
    // Swing at a moth just ahead, for show: the demo's way never depends on a catch.
    const ahead = forehandBox(traveler);
    if (traveler.grounded && creatureIn({ ...ahead, x: ahead.x + 10 * traveler.facing }, traveler)) {pressed.add("swing");}
    const low = lowBox(traveler);
    if (traveler.grounded && glowwormIn({ ...low, x: low.x + 10 * traveler.facing })) {pressed.add("swing");}
}

/** The baseline harness poses the scene directly instead of playing up to it. */
export function setTraveler(next: Traveler): void
{
    traveler = next;
}

/** Turns the demo loop that walks the traveler across on or off. */
export function setDemonstrating(on: boolean): void
{
    demonstrating = on;
}

// Takes a pressed or buffered jump when the traveler can; returns whether it leaps this step.
// Letting go of Space ends the sustained rise and keeps the cape closed.
function jumpOnPress(t: Traveler, dt: number): boolean
{
    if (pressed.has("jump")) {bufferedJump = jumpBufferTime;}
    // Walking off a ledge leaves a moment to jump; a jump or a dash carrying off it does not.
    if (t.grounded) {coyote = coyoteTime;}
    else if (t.dashTime > 0) {coyote = 0;}
    const jumping = bufferedJump > 0 && (t.grounded || rope !== null || coyote > 0);
    if (jumping)
    {
        t.vy = -jumpSpeed;
        bufferedJump = 0;
        coyote = 0;
        jumpHold = jumpHoldTime;
        capeOpen = true;
    }
    if (!held.has("Space"))
    {
        jumpHold = 0;
        capeOpen = false;
    }
    bufferedJump = Math.max(0, bufferedJump - dt);
    coyote = Math.max(0, coyote - dt);
    return jumping;
}

// Steers from the keys and moves across; returns whether a dash is carrying the traveler.
function steer(t: Traveler, dt: number): boolean
{
    const left = held.has("ArrowLeft") || held.has("KeyA");
    const right = held.has("ArrowRight") || held.has("KeyD");
    const direction = Number(right) - Number(left);
    if (direction && t.dashTime <= 0) {t.facing = direction > 0 ? 1 : -1;}
    const jumping = jumpOnPress(t, dt);
    if (pressed.has("dash") && t.dashReady)
    {
        t.dashTime = 0.14;
        t.dashReady = false;
    }
    swingOnPress(t);
    // Hands stay on a rope until a jump or dash leaps off it.
    if (rope && (jumping || pressed.has("dash")))
    {
        rope = null;
        t.climbing = false;
        regrabTime = 0.25;
    }
    pressed.clear();
    const dashing = t.dashTime > 0;
    moveAcross((dashing ? t.facing * 290 : rope ? 0 : direction * 110) * dt);
    t.dashTime = Math.max(0, t.dashTime - dt);
    return dashing;
}

// Climbs while up is held inside a climb zone, stepping onto a wall's ledge at the top or hanging
// from the top of a rope; otherwise falls.
function climbOrFall(t: Traveler, dt: number): void
{
    regrabTime = Math.max(0, regrabTime - dt);
    const zone = climbZones
        .near(t.x - halfWidth, t.x + halfWidth)
        .find(
            z =>
                (z.ledge || regrabTime <= 0) &&
                t.x + halfWidth > z.x &&
                t.x - halfWidth < z.x + z.width &&
                t.y >= z.y &&
                t.y <= z.y + z.height,
        );
    const climbing = zone !== undefined && (held.has("KeyW") || held.has("ArrowUp"));
    t.climbing = climbing;
    rope = climbing && !zone.ledge ? zone : null;
    if (rope)
    {
        // The climb pose reaches 3 px ahead of the soles, so the hands close on the rope.
        t.x = rope.x + Math.floor(rope.width / 2) - 3 * t.facing;
        t.vy = t.y > rope.y ? -72 : 0;
        moveVertical(t.vy * dt);
        t.y = Math.max(t.y, rope.y);
    }
    else if (climbing)
    {
        t.vy = -72;
        const ledge = required(zone.ledge, "a ledge");
        moveVertical(t.vy * dt);
        if (t.y <= ledge.y)
        {
            t.x = ledge.x + halfWidth;
            t.y = ledge.y;
            t.vy = 0;
            t.climbing = false;
            t.grounded = true;
        }
    }
    else {fly(t, dt);}
    if (t.climbing) {capeOpen = false;}
}

// Moves through the air: the sustained rise, the arc over, then the fall, gliding if the cape is open.
function fly(t: Traveler, dt: number): void
{
    // A ceiling (vy set to 0) ends the sustained rise.
    if (t.vy >= 0) {jumpHold = 0;}
    const sustained = jumpHold > 0;
    jumpHold = Math.max(0, jumpHold - dt);
    const cape = capeOpen && t.vy >= 0;
    if (sustained) {t.vy = -jumpSpeed;}
    // The open cape eases a faster fall down to its own cap rather than clamping it.
    else if (cape && t.vy > capeFallSpeed) {t.vy = Math.max(capeFallSpeed, t.vy - capeBraking * dt);}
    else if (cape) {t.vy = Math.min(t.vy + capeGravity * dt, capeFallSpeed);}
    else {t.vy = Math.min(t.vy + (t.vy < 0 ? riseGravity : fallGravity) * dt, maxFallSpeed);}
    moveVertical(t.vy * dt);
    if (t.grounded) {capeOpen = false;}
}

// Advances the animation timers from how far the traveler moved this step.
function animate(t: Traveler, dt: number, airborne: boolean, dashing: boolean, distance: number): void
{
    t.landingTime = airborne && t.grounded ? 0.1 : Math.max(0, t.landingTime - dt);
    t.walking = t.grounded && !dashing && distance > 0;
    t.stride = t.walking ? t.stride + distance : 0;
    t.idleTime = t.grounded && !t.walking && !dashing ? t.idleTime + dt : 0;
    if (t.grounded && !dashing) {t.dashReady = true;}
}

// Every way past a stage's finish crosses the top it stands on (terrace or tower), so x alone tells it is reached.
function checkFinish(t: Traveler): void
{
    const finish = required(level.stages[stage], "the stage").finish;
    if (joining() || !t.grounded || t.x < finish.x) {return;}
    const last = stage === level.stages.length - 1;
    beginJoin(last, required(level.stages[(stage + 1) % level.stages.length], "the next stage").scene);
    if (last) {showCard("complete");}
}

// The net: a swing, a short cooldown after it, and the time the net stays out before it is tucked
// away. X within 4 frames of leaving the ground still swings a forehand.
const swingCooldown = 0.12;
const netHoldTime = 0.4;
const forehandWindow = 4 / 60;

// The forehand catches in 20 × 16 px ahead of the chest.
function forehandBox(t: Traveler): Rect
{
    return { x: t.facing > 0 ? t.x + 2 : t.x - 22, y: t.y - 26, width: 20, height: 16 };
}

// The low sweep catches in 22 × 18 px ahead of the shins, reaching 6 px below the soles, over the
// edge of a log or a step down.
function lowBox(t: Traveler): Rect
{
    return { x: t.facing > 0 ? t.x + 2 : t.x - 24, y: t.y - 12, width: 22, height: 18 };
}

// Where the net catches while it is in front: the forehand's box, the serve's 24 × 30 px above and
// ahead, or the low sweep's box.
function netBox(t: Traveler): Rect | null
{
    if (!netInFront(t)) {return null;}
    if (t.stroke === "forehand") {return forehandBox(t);}
    if (t.stroke === "low") {return lowBox(t);}
    return { x: t.facing > 0 ? t.x - 4 : t.x - 20, y: t.y - 42, width: 24, height: 30 };
}

// Starts a swing on X, though not on a rope or a climb. In the air it is a serve, except right at
// takeoff. On the ground with a glowworm low ahead, within the low sweep's reach by the time the
// net comes round (18 px further on at a run), it sweeps low.
function swingOnPress(t: Traveler): void
{
    if (!pressed.has("swing") || rope || t.climbing || t.swing > 0 || t.swingCool > 0) {return;}
    t.swing = swingDuration;
    const low = lowBox(t);
    const reach = { ...low, x: t.facing > 0 ? low.x : low.x - 18, width: low.width + 18 };
    t.stroke = !t.grounded && t.airTime >= forehandWindow ? "serve" : t.grounded && glowwormIn(reach) ? "low" : "forehand";
    t.netHold = 0;
}

// Runs the swing's timers and catches what the net sweeps; a moth caught shows the stage's tally.
function swingNet(t: Traveler, dt: number): void
{
    t.airTime = t.grounded || t.climbing ? 0 : t.airTime + dt;
    t.swingCool = Math.max(0, t.swingCool - dt);
    t.netHold = Math.max(0, t.netHold - dt);
    if (t.climbing)
    {
        t.swing = 0;
        t.netHold = 0;
    }
    if (t.swing <= 0) {return;}
    const box = netBox(t);
    if (box) {catchIn(box, t);}
    if (box) {catchGlowworms(box);}
    t.swing = Math.max(0, t.swing - dt);
    if (t.swing === 0)
    {
        t.swingCool = swingCooldown;
        t.netHold = netHoldTime;
    }
}

/** The stage being played, an index into level.stages. */
export function currentStage(): number
{
    return stage;
}

/** Advances the clock and the traveler by one step of dt seconds and follows with the camera. */
export function update(dt: number): void
{
    advanceClock(dt);
    // Past the last stage's finish comes a fresh run, for the demo and for keyboard play alike.
    if (advanceJoin(dt)) {enterStage((stage + 1) % level.stages.length);}
    else if (waiting())
    {
        // The traveler rests on the finish while the scene fades; keys wait for the next stage.
        pressed.clear();
        animate(traveler, dt, false, false, 0);
    }
    else {move(dt);}
    camera.x = Math.max(0, Math.min(level.width - canvas.width, traveler.x - canvas.width * 0.42));
}

// One step of the demo or the keys: steering, climbing, falling, checkpoints and the finish.
function move(dt: number): void
{
    if (demonstrating) {guideTraveler();}
    const t = traveler;
    const airborne = !t.grounded && !t.climbing;
    const lastX = t.x;
    const lastRope = rope;
    const dashing = steer(t, dt);
    climbOrFall(t, dt);
    // Grabbing swings a rope the way the traveler came from; leaping off pushes it back.
    if (rope !== lastRope)
    {
        if (lastRope) {kickRope(lastRope.x + 1, -t.facing);}
        if (rope) {kickRope(rope.x + 1, t.facing);}
    }
    animate(t, dt, airborne, dashing, Math.abs(t.x - lastX));
    disturbCreatures(t);
    swingNet(t, dt);
    for (const point of checkpoints.near(t.x - halfWidth, t.x + halfWidth))
    {
        if (Math.abs(t.x - point.x) <= halfWidth && t.grounded && t.y === point.y) {checkpoint = point;}
    }
    if (t.y - height > level.height) {traveler = spawnTraveler();}
    checkFinish(traveler);
}
