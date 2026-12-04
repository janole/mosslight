import { type Brush, camera, canvas, ctx, type Random,seededRandom } from "./canvas.ts";
import { level } from "./level.ts";
import { drawKeyed, heldCanvases, type KeyedImage, type Paint, paintKeyed, type ScenePalettes, sunset } from "./palette.ts";
import { type Spatial,spatial } from "./spatial.ts";

// Scenery is drawn in fixed-width tiles, painted on demand around the camera and dropped once
// they scroll out of reach, so memory and frame time do not grow with the stage.

/** One self-contained piece of a layer's art, such as a tree; left and right bound its pixels, right excluded. */
export interface Piece {
    left: number;
    right: number;
    draw(g: CanvasRenderingContext2D, paint: Paint): void;
}

/** Art that is a pure function of x, painted for the columns [left, right) of a tile. */
export type Columns = (g: CanvasRenderingContext2D, left: number, right: number, paint: Paint) => void;

/** A layer paints its passes in order; a pass is either columns or a set of pieces. */
export type Pass = Columns | Spatial<Piece>;

/** A scrolling layer over [left, right) of its own pixels; rate 1 moves with the world, less is further away, more passes in front. */
export interface Layer {
    rate: number;
    left: number;
    right: number;
    passes: Pass[];
    palettes: ScenePalettes;
    // Painted tiles by index; null marks a tile with nothing in it.
    tiles: Map<number, KeyedImage | null>;
}

// Every colour lookup during measuring; pieces paint the same shapes in every key.
const measurePaint: Paint = role => sunset[role];

function measuringBrush(): Brush & { left: number; right: number }
{
    return {
        fillStyle: "",
        left: Infinity,
        right: -Infinity,
        fillRect(x, _y, width, height)
        {
            if (width === 0 || height === 0) {return;}
            this.left = Math.min(this.left, x, x + width);
            this.right = Math.max(this.right, x, x + width);
        },
    };
}

/** A piece with its own seed: drawn once without painting to find its extent. */
export function measured(draw: (g: Brush, paint: Paint) => void): Piece
{
    const brush = measuringBrush();
    draw(brush, measurePaint);
    return { left: Math.floor(brush.left), right: Math.ceil(brush.right), draw };
}

/** A piece cut from a shared stream: measuring advances the stream past it, drawing replays its share. */
export function streamPiece(random: Random, draw: (g: Brush, random: Random, paint: Paint) => void): Piece
{
    const start = random.state;
    const brush = measuringBrush();
    draw(brush, random, measurePaint);
    return {
        left: Math.floor(brush.left),
        right: Math.ceil(brush.right),
        draw: (g, paint) =>
        {
            draw(g, seededRandom(start), paint);
        },
    };
}

/** Indexes pieces by their extent so a tile paints only the pieces it meets. */
export function pieces(list: readonly Piece[]): Spatial<Piece>
{
    return spatial(list, p => [p.left, p.right]);
}

let tileWidth = 256;
const layers: Layer[] = [];
// The layers of the stage in view: the only ones drawn, prepared and holding tiles.
let active: readonly Layer[] = [];

/** How wide a layer at this scroll rate must be to cover the whole level. */
export function levelWidth(rate: number): number
{
    return canvas.width + Math.ceil((level.width - canvas.width) * rate);
}

/** A layer showing only the stretch [left, right) of passes built across the whole level; pieces outside it are dropped. */
export function layer(rate: number, passes: readonly Pass[], left: number, right: number, palettes: ScenePalettes): Layer
{
    const kept = passes.map(pass =>
        typeof pass === "function"
            ? pass
            : pieces(pass.near(left, right).filter(p => p.left < right && p.right > left)),
    );
    const made: Layer = { rate, left, right, passes: kept, palettes, tiles: new Map() };
    layers.push(made);
    return made;
}

/** Makes these the layers in use; every other layer lets go of its tiles. */
export function useLayers(next: readonly Layer[]): void
{
    if (next === active) {return;}
    for (const layer of active) {if (!next.includes(layer)) {layer.tiles.clear();}}
    active = next;
}

function paintTile(layer: Layer, index: number): KeyedImage | null
{
    const left = index * tileWidth;
    const right = Math.min(layer.right, left + tileWidth);
    const passes = layer.passes.map(pass =>
        typeof pass === "function"
            ? pass
            : pass.near(left, right).filter(p => p.left < right && p.right > left),
    );
    if (passes.every(pass => typeof pass !== "function" && pass.length === 0)) {return null;}
    return paintKeyed(layer.palettes, right - left, canvas.height, (g, paint) =>
    {
        g.translate(-left, 0);
        for (const pass of passes)
        {
            if (typeof pass === "function") {pass(g, left, right, paint);}
            else {for (const piece of pass) {piece.draw(g, paint);}}
        }
    });
}

function tile(layer: Layer, index: number): KeyedImage | null
{
    let image = layer.tiles.get(index);
    if (image === undefined)
    {
        image = paintTile(layer, index);
        layer.tiles.set(index, image);
    }
    return image;
}

// The tiles in view, and one either side kept ready; tiles from lowest to highest exist.
function reach(layer: Layer): { offset: number; first: number; last: number; lowest: number; highest: number }
{
    const offset = Math.round(camera.x * layer.rate);
    return {
        offset,
        first: Math.floor(offset / tileWidth),
        last: Math.floor((offset + canvas.width - 1) / tileWidth),
        lowest: Math.floor(layer.left / tileWidth),
        highest: Math.ceil(layer.right / tileWidth) - 1,
    };
}

/** Draws a layer's tiles in view (into g, the game canvas by default), painting missing ones and dropping those far out of view. */
export function drawLayer(layer: Layer, g: CanvasRenderingContext2D = ctx): void
{
    const { offset, first, last, lowest, highest } = reach(layer);
    for (let index = Math.max(lowest, first); index <= Math.min(highest, last); index++)
    {
        const image = tile(layer, index);
        if (image) {drawKeyed(g, image, index * tileWidth - offset, 0);}
    }
    for (const index of layer.tiles.keys())
    {
        if (index < first - 1 || index > last + 1) {layer.tiles.delete(index);}
    }
}

/** Paints one tile just outside the view ahead of time; call after each frame is drawn. */
export function prepareTiles(): void
{
    for (const layer of active)
    {
        const { first, last, lowest, highest } = reach(layer);
        for (const index of [last + 1, first - 1])
        {
            if (index >= lowest && index <= highest && !layer.tiles.has(index))
            {
                tile(layer, index);
                return;
            }
        }
    }
}

/** For the chunk check: a different tile width repaints every layer. */
export function setTileWidth(width: number): void
{
    tileWidth = width;
    for (const layer of layers) {layer.tiles.clear();}
}

/** Painted tile pictures held right now, counting each key's canvas and each scratch blend once. */
export function tileStats(): { tiles: number; canvases: number; pixels: number }
{
    const canvases = new Set<HTMLCanvasElement>();
    let tiles = 0;
    for (const layer of layers)
    {
        for (const image of layer.tiles.values())
        {
            if (!image) {continue;}
            tiles++;
            for (const surface of heldCanvases(image)) {canvases.add(surface);}
        }
    }
    let pixels = 0;
    for (const surface of canvases) {pixels += surface.width * surface.height;}
    return { tiles, canvases: canvases.size, pixels };
}
