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

// Spike: ?fit=integer (whole CSS pixels, the old behaviour), crisp (whole device pixels), fill
// (exactly fits the window), or auto (crisp unless that leaves more than 15% of the fit unused).
const fitMode = new URLSearchParams(location.search).get("fit") ?? "auto";

function scaleFor(fit: number): number
{
    const crisp = fit * devicePixelRatio >= 1 ? Math.floor(fit * devicePixelRatio) / devicePixelRatio : fit;
    if (fitMode === "integer") {return fit >= 1 ? Math.floor(fit) : fit;}
    if (fitMode === "crisp") {return crisp;}
    if (fitMode === "fill") {return fit;}
    return crisp >= fit * 0.85 ? crisp : fit;
}

// The controls bar, in game pixels: under the scene when the margin below it is tall enough, else
// over the scene's bottom edge. ?ui= sizes the UI pixel against a game pixel.
const barHeight = 17;
const uiSize = Number(new URLSearchParams(location.search).get("ui") ?? 1);

/** Scales the canvas to fit the window and places the controls bar; publishes the game pixel as --px and the UI pixel, snapped to device pixels, as --ui. */
export function resize(): void
{
    const fit = Math.min(innerWidth / canvas.width, innerHeight / canvas.height);
    const scale = scaleFor(fit);
    canvas.style.width = canvas.width * scale + "px";
    canvas.style.height = canvas.height * scale + "px";
    const ui = Math.max(1, Math.round(scale * uiSize * devicePixelRatio)) / devicePixelRatio;
    document.documentElement.style.setProperty("--px", String(scale));
    document.documentElement.style.setProperty("--ui", String(ui));
    const margin = (innerHeight - canvas.height * scale) / 2;
    document.documentElement.dataset.bar = margin >= barHeight * scale ? "below" : "over";
    window.dispatchEvent(new Event("pixelscale"));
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
