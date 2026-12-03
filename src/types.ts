import type { KeyedImage } from "./palette.ts";

// Shared shapes. Positions and sizes are world pixels unless a comment says otherwise.

export interface Point {
    x: number;
    y: number;
}

export interface Rect extends Point {
    width: number;
    height: number;
}

// Banks are earth the forest floor grows on, the deck is the bridge, the landing is the stone ledge.
export type SolidKind = "bank" | "deck" | "landing";

export interface Solid extends Rect {
    kind: SolidKind;
}

export interface SeededRect extends Rect {
    seed: number;
}
export interface Deck extends SeededRect {
    postBase: number;
}
export interface Landing extends SeededRect {
    holds: Rect[];
}
export interface ClimbZone extends Rect {
    ledge: Point;
}
export interface Tree extends Point {
    scale: number;
    facing: Facing;
    seed: number;
}
export interface Ruin extends Point {
    kind: "brokenArch" | "pier" | "wall" | "rubble";
    seed: number;
}

export interface Features {
    banks: SeededRect[];
    decks: Deck[];
    rivers: SeededRect[];
    landings: Landing[];
    arches: SeededRect[];
    ruins: Ruin[];
    trees: Tree[];
    checkpoints: Point[];
    jumpEdges: Point[];
}

export interface Segment extends Partial<Features> {
    width: number;
    entryY: number;
    exitY: number;
}

export interface Level extends Features {
    width: number;
    height: number;
    finish: Point;
    solids: Solid[];
    climbZones: ClimbZone[];
}

// Facing is 1 for east and -1 for west.
export type Facing = 1 | -1;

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
}

// A pre-drawn traveler frame. Origin is the x of the soles inside the image; the soles sit on its bottom edge.
export interface Pose {
    image: KeyedImage;
    origin: number;
}

// A CSS colour string: "#rrggbb" or rgba(...). Palette roles name them (src/palette.ts).
export type Color = string;
