import type { KeyedImage, Paint } from "./palette.ts";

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

export interface Level {
    width: number;
    height: number;
    // Spawn and finish points sit at foot height.
    spawn: Point;
    finish: Point;
    river: Rect;
    solids: Solid[];
    climbZones: Rect[];
    arch: Rect;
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

// One cached picture of the scene, painted in every palette key. Rate is how fast it scrolls against the camera: 1 moves
// with the world, less is further away, more passes in front.
export interface Layer {
    image: KeyedImage;
    rate: number;
}

// Paints a layer picture of the given pixel width, looking colours up in one palette key.
export type Painter = (g: CanvasRenderingContext2D, width: number, paint: Paint) => void;

// A CSS colour string: "#rrggbb" or rgba(...). Palette roles name them (src/palette.ts).
export type Color = string;
