import type { Paint } from "./palette.ts";

// Shared shapes. Positions and sizes are world pixels unless a comment says otherwise.

/** A position in world pixels. */
export interface Point {
    x: number;
    y: number;
}

/** An axis-aligned rectangle whose x and y are its top-left corner. */
export interface Rect extends Point {
    width: number;
    height: number;
}

/** Banks are earth the forest floor grows on, the deck is a bridge's planks, the landing is a ledge climbed by its handholds; logs, stepping stones and hollow stumps are the newer forest pieces, ice is the mountains' floes, and in the town a roof is a house walked on along its ridge and cobble the paved street. */
export type SolidKind = "bank" | "deck" | "landing" | "log" | "stone" | "stump" | "ice" | "roof" | "cobble";

/** A rectangle the traveler stands on and cannot pass through. */
export interface Solid extends Rect {
    kind: SolidKind;
}

/** A rectangle whose art comes from its own random seed. */
export interface SeededRect extends Rect {
    seed: number;
}
/** A point whose art comes from its own random seed. */
export interface SeededPoint extends Point {
    seed: number;
}
/** A bridge deck; postBase is the y its posts reach down to. */
export interface Deck extends SeededRect {
    postBase: number;
}
/** A stone ledge with the handholds that climb to it. */
export interface Landing extends SeededRect {
    holds: Rect[];
}
/** A town house walked on along its roof's ridge and climbed by a ladder or a drainpipe on its west wall. */
export interface House extends Landing {
    climb?: "ladder" | "pipe";
}
/** Where holding up climbs: a wall ends on the ledge at its top, a rope (no ledge) hangs from its top. */
export interface ClimbZone extends Rect {
    ledge?: Point;
}
/** A rope hanging from its anchor point, length pixels down. */
export interface Rope extends Point {
    length: number;
}
/** A big tree rooted at its point. */
export interface Tree extends Point {
    scale: number;
    facing: Facing;
    seed: number;
}
/** A ruin standing between the far woods and the big trees. */
export interface Ruin extends Point {
    kind: "brokenArch" | "pier" | "wall" | "rubble";
    seed: number;
}

/** Everything placed along a stage, in world pixels. */
export interface Features {
    banks: SeededRect[];
    decks: Deck[];
    rivers: SeededRect[];
    landings: Landing[];
    arches: SeededRect[];
    ruins: Ruin[];
    trees: Tree[];
    ropes: Rope[];
    // A fallen trunk lying across a ravine; its top is the walking surface.
    logs: SeededRect[];
    // The shadowed far wall of a ravine, from just below the path down to the floor.
    ravines: SeededRect[];
    // Mossy boulders standing out of water, from their tops down to just below the surface.
    stones: SeededRect[];
    // Hollow tree stumps, climbed by their handholds like a landing.
    stumps: Landing[];
    // Fields of tall grass that fireflies rise from; y is the ground they grow on.
    meadows: SeededRect[];
    // Falling water from its lip (y) down to the river surface it pours into.
    falls: SeededRect[];
    // Ruined towers, climbed by their handholds like a landing.
    towers: Landing[];
    // The mountains' rope bridges: a stretch of planks hung between posts, its top the walking surface.
    ropeBridges: SeededRect[];
    // Ice floes on a frozen stream, from their tops down to just below the water.
    floes: SeededRect[];
    // Rock ledges on a cliff face, climbed by their handholds like a landing.
    crags: Landing[];
    // Huts by the pass: the landing is the flat ridge of a pitched roof, climbed by a ladder propped
    // against the roof's west slope.
    huts: Landing[];
    // Snowmen standing on the ground at their point, for decoration.
    snowmen: SeededPoint[];
    // Town houses: the top is the ridge of the roof, the walking surface, and the rest the front below it.
    houses: House[];
    // City gates: a gatehouse of two towers and an archway the street runs through, from its
    // battlements down to the ground. Art behind the traveler, not a solid.
    gates: SeededRect[];
    // Market stalls under striped awnings, from the awning's top down to the ground, for decoration.
    stalls: SeededRect[];
    // Strings of pennants hung across the street: from its west end (x, y), width px east.
    bunting: SeededRect[];
    // Street lanterns standing on the ground at their point; moths circle their light.
    lanterns: SeededPoint[];
    // Bell towers: the landing is the belfry's floor, climbed by the handholds on the shaft's west face.
    bellTowers: Landing[];
    // Creatures the net catches, each at its home point.
    creatures: Creature[];
    // Glowworms glowing where they sit on a bank, log or stump, swept up by a low swing.
    glowworms: Glowworm[];
    checkpoints: Point[];
    jumpEdges: Point[];
}

/** A kind of creature the net catches: the forest's dusk moth, rosy maple moth and hawk moth, and the deep forest's owlet and luna moth. */
export type CreatureKind = "duskMoth" | "rosyMaple" | "hawkMoth" | "owlet" | "luna";

/** How a creature moves about its home point: wander drifts around it, dart hovers and bolts, perch sits there until disturbed, flee keeps away from the traveler, light spirals around a light there. */
export type Behaviour = "wander" | "dart" | "perch" | "flee" | "light";

/** A creature's home point, kind, behaviour and the seed its path is drawn from. */
export interface Creature extends Point {
    kind: CreatureKind;
    behaviour: Behaviour;
    seed: number;
}

/** A glowworm at the spot it sits on, with the seed its pulse is drawn from. */
export interface Glowworm extends Point {
    seed: number;
}

/** A swing of the net: a forehand ahead of the chest, a serve over the head (started in the air), or a low sweep over the ground ahead. */
export type Stroke = "forehand" | "serve" | "low";

/** A stretch of stage in its own coordinates, joined to its neighbours at entryY and exitY; a stage's last segment holds its finish. */
export interface Segment extends Partial<Features> {
    width: number;
    entryY: number;
    exitY: number;
    finish?: Point;
}

/** The look a stage is drawn in (src/scenes.ts): the evening forest, the darker, mossier deep forest, the snowy mountains, or the walled town. */
export type SceneName = "forest" | "deepForest" | "mountains" | "city";

/** A stage to assemble: its name (shown on its card), its scene and its segments in order. */
export interface StagePlan {
    name: string;
    scene: SceneName;
    segments: Segment[];
}

/** Where a stage of a chapter begins (its first segment's left edge), starts (its first checkpoint) and is finished, with its scene and name. */
export interface Stage {
    left: number;
    start: Point;
    finish: Point;
    scene: SceneName;
    name: string;
}

/** A whole assembled chapter, its stages in order, with its collision shapes. */
export interface Level extends Features {
    width: number;
    height: number;
    stages: Stage[];
    solids: Solid[];
    climbZones: ClimbZone[];
}

/** Facing is 1 for east and -1 for west. */
export type Facing = 1 | -1;

/** The traveler's motion and animation state; x and y are the middle of the soles. */
export interface Traveler extends Point {
    vy: number;
    facing: Facing;
    grounded: boolean;
    climbing: boolean;
    dashTime: number;
    dashReady: boolean;
    landingTime: number;
    walking: boolean;
    stride: number;
    idleTime: number;
    // The net: seconds left of a swing, which stroke it is, how long the net stays out after it,
    // the cooldown before the next and the time since leaving the ground.
    swing: number;
    stroke: Stroke;
    netHold: number;
    swingCool: number;
    airTime: number;
}

/** A pre-drawn traveler frame. Origin is the x of the soles inside the image; the soles sit on its bottom edge. */
export interface Pose {
    // Paints the pose in one palette key, its soles on the bottom row of the traveler's picture.
    draw(g: CanvasRenderingContext2D, paint: Paint): void;
    origin: number;
    // Where the arm hangs from, relative to the soles of a traveler facing east.
    shoulder: Point;
    // The collar row under the hood, where a scarf wraps, at the neck's x.
    neck: Point;
}

/** A CSS colour string: "#rrggbb" or rgba(...). Palette roles name them (src/palette.ts). */
export type Color = string;
