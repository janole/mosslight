import type { Color, Point } from "./types.ts";

/** A 2D context the drawing code can rely on; every browser the game targets provides one. */
export function context2d(
    surface: HTMLCanvasElement,
    options?: CanvasRenderingContext2DSettings,
): CanvasRenderingContext2D
{
    const context = surface.getContext("2d", options);
    if (!context) {throw new Error("Mosslight requires Canvas 2D.");}
    return context;
}

/** Creates an offscreen picture to paint a layer, pose or strip into. */
export function offscreen(width: number, height: number): HTMLCanvasElement
{
    const surface = document.createElement("canvas");
    surface.width = width;
    surface.height = height;
    return surface;
}

const view = document.querySelector("canvas");
if (!view) {throw new Error("Mosslight needs its <canvas> in the page.");}
/** The page's game canvas, 480 × 270 pixels. */
export const canvas: HTMLCanvasElement = view;
/** The game canvas's opaque 2D context, which every frame draws into. */
export const ctx = context2d(canvas, { alpha: false });
ctx.imageSmoothingEnabled = false;

/** Scales the canvas to fit the window, by whole pixels when it fits at least once. */
export function resize(): void
{
    const fit = Math.min(innerWidth / canvas.width, innerHeight / canvas.height);
    const scale = fit >= 1 ? Math.floor(fit) : fit;
    canvas.style.width = canvas.width * scale + "px";
    canvas.style.height = canvas.height * scale + "px";
}

/** A seeded random stream; seededRandom(random.state) resumes it exactly where it stands, so art can replay its share. */
export interface Random {
    (): number;
    readonly state: number;
}

/** Starts a seeded random stream that returns numbers in [0, 1). */
export function seededRandom(seed: number): Random
{
    let state = seed >>> 0;
    const random = (() =>
    {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
    }) as Random;
    Object.defineProperty(random, "state", { get: () => state });
    return random;
}

/** The part of a 2D context the pixel art paints with: solid rectangles in one fill colour. */
export interface Brush {
    fillStyle: string | CanvasGradient | CanvasPattern;
    fillRect(x: number, y: number, width: number, height: number): void;
}

/** The world position of the view's top-left corner. */
export const camera: Point = { x: 0, y: 0 };
/** Fills a rectangle given in world pixels, offset by the camera. */
export function fillWorldRect(x: number, y: number, width: number, height: number, color: Color): void
{
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x - camera.x), Math.round(y - camera.y), width, height);
}
