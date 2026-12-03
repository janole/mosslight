import { type Brush, camera, canvas, ctx, type Random,seededRandom } from "./canvas.ts";
import { level } from "./level.ts";
import { drawKeyed, type KeyedImage, type Paint,paintKeyed, sunset } from "./palette.ts";
import { type Spatial,spatial } from "./spatial.ts";

// Scenery is drawn in fixed-width tiles, painted on demand around the camera and dropped once
// they scroll out of reach, so memory and frame time do not grow with the stage.

// One self-contained piece of a layer's art, such as a tree, a bank or a run of stones. Left and
// right bound every pixel it paints, in layer pixels, right excluded.
export interface Piece {
    left: number;
    right: number;
    draw(g: CanvasRenderingContext2D, paint: Paint): void;
}

// Art that is a pure function of x, painted for the columns [left, right) of a tile.
export type Columns = (g: CanvasRenderingContext2D, left: number, right: number, paint: Paint) => void;

// A layer paints its passes in order; a pass is either columns or a set of pieces.
export type Pass = Columns | Spatial<Piece>;

// Rate is how fast a layer scrolls against the camera: 1 moves with the world, less is further
// away, more passes in front.
export interface Layer {
    rate: number;
    width: number;
    passes: Pass[];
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

// A piece with its own seed: drawn once without painting to find its extent.
export function measured(draw: (g: Brush, paint: Paint) => void): Piece 
{
    const brush = measuringBrush();
    draw(brush, measurePaint);
    return { left: Math.floor(brush.left), right: Math.ceil(brush.right), draw };
}

// A piece cut from a stream shared with the pieces before and after it. Measuring advances the
// stream past this piece; drawing replays the piece's share from where it began.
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

export function pieces(list: readonly Piece[]): Spatial<Piece> 
{
    return spatial(list, p => [p.left, p.right]);
}

let tileWidth = 256;
const layers: Layer[] = [];

// A layer wide enough to cover the whole level at its scroll rate.
export function layer(rate: number, build: (width: number) => Pass[]): Layer 
{
    const width = canvas.width + Math.ceil((level.width - canvas.width) * rate);
    const made: Layer = { rate, width, passes: build(width), tiles: new Map() };
    layers.push(made);
    return made;
}

function paintTile(layer: Layer, index: number): KeyedImage | null 
{
    const left = index * tileWidth;
    const right = Math.min(layer.width, left + tileWidth);
    const passes = layer.passes.map(pass =>
        typeof pass === "function"
            ? pass
            : pass.near(left, right).filter(p => p.left < right && p.right > left),
    );
    if (passes.every(pass => typeof pass !== "function" && pass.length === 0)) {return null;}
    return paintKeyed(right - left, canvas.height, (g, paint) => 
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

// The tiles in view, and one either side kept ready.
function reach(layer: Layer): { offset: number; first: number; last: number; count: number } 
{
    const offset = Math.round(camera.x * layer.rate);
    return {
        offset,
        first: Math.floor(offset / tileWidth),
        last: Math.floor((offset + canvas.width - 1) / tileWidth),
        count: Math.ceil(layer.width / tileWidth),
    };
}

export function drawLayer(layer: Layer): void 
{
    const { offset, first, last, count } = reach(layer);
    for (let index = Math.max(0, first); index <= Math.min(count - 1, last); index++) 
    {
        const image = tile(layer, index);
        if (image) {drawKeyed(ctx, image, index * tileWidth - offset, 0);}
    }
    for (const index of layer.tiles.keys()) 
    {
        if (index < first - 1 || index > last + 1) {layer.tiles.delete(index);}
    }
}

// Paints one tile just outside the view ahead of time, so tiles rarely need painting the frame
// they first show. Called after each frame is drawn.
export function prepareTiles(): void 
{
    for (const layer of layers) 
    {
        const { first, last, count } = reach(layer);
        for (const index of [last + 1, first - 1]) 
        {
            if (index >= 0 && index < count && !layer.tiles.has(index)) 
            {
                tile(layer, index);
                return;
            }
        }
    }
}

// For the chunk check: a different tile width repaints every layer.
export function setTileWidth(width: number): void 
{
    tileWidth = width;
    for (const layer of layers) {layer.tiles.clear();}
}

// Painted tile pictures held right now, counting each palette key's canvas once.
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
            for (const surface of Object.values(image.images)) {canvases.add(surface);}
        }
    }
    let pixels = 0;
    for (const surface of canvases) {pixels += surface.width * surface.height;}
    return { tiles, canvases: canvases.size, pixels };
}
