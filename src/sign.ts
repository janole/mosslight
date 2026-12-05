// Pixel-art signs behind HTML: any element with data-sign="banner" | "board" | "key" gets a canvas
// painted behind it in UI pixels (--ui on the root, in CSS px), sized to the element and repainted
// when it resizes. The shape is code, the colours are CSS (--sign-rim, --sign-edge, --sign-fill,
// --sign-shade, --sign-ornament, --sign-dust), so the kit carries over to another game unchanged.
// It depends on nothing else in the game.

/** The shapes a sign can take. */
export type SignShape = "banner" | "board" | "key";

interface SignColors {
    rim: string;
    edge: string;
    fill: string;
    shade: string;
    ornament: string;
    dust: string;
}

// How far each shape's art reaches past the element's box, in UI pixels: the banner's sprigs.
const reach: Record<SignShape, number> = { banner: 15, board: 0, key: 0 };

function uiScale(): number
{
    return Number(document.documentElement.style.getPropertyValue("--ui")) || 1;
}

function colorsOf(element: HTMLElement): SignColors
{
    const style = getComputedStyle(element);
    const read = (name: string): string => style.getPropertyValue(name).trim() || "transparent";
    return {
        rim: read("--sign-rim"),
        edge: read("--sign-edge"),
        fill: read("--sign-fill"),
        shade: read("--sign-shade"),
        ornament: read("--sign-ornament"),
        dust: read("--sign-dust"),
    };
}

// A banner: a plate with pointed ends, a dark rim, a light edge line, and a sprig off each tip.
function paintBanner(ctx: CanvasRenderingContext2D, x0: number, width: number, height: number, colors: SignColors): void
{
    const middle = Math.floor((height - 1) / 2);
    const inside = (x: number, y: number, depth: number): boolean =>
    {
        if (y < depth || y > height - 1 - depth) {return false;}
        const inset = Math.abs(y - middle) + depth;
        return x >= inset && x <= width - 1 - inset;
    };
    for (let y = 0; y < height; y++)
    {
        for (let x = 0; x < width; x++)
        {
            if (!inside(x, y, 0)) {continue;}
            ctx.fillStyle = !inside(x, y, 1) ? colors.rim : !inside(x, y, 2) ? colors.edge : y === 2 ? colors.shade : colors.fill;
            ctx.fillRect(x0 + x, y, 1, 1);
        }
    }
    // Each sprig: a stem out from the tip, leaf pairs swept back toward the plate, a bud at the end.
    ctx.fillStyle = colors.ornament;
    for (const side of [-1, 1])
    {
        const tip = side < 0 ? x0 - 2 : x0 + width + 1;
        const at = (dx: number, dy: number): void =>
        {
            ctx.fillRect(tip + side * dx, middle + dy, 1, 1);
        };
        for (let dx = 0; dx < reach.banner - 3; dx++) {at(dx, 0);}
        for (const leaf of [3, 6, 9])
        {
            at(leaf, -1);
            at(leaf, 1);
            at(leaf + 1, -2);
            at(leaf + 1, 2);
        }
        at(reach.banner - 3, -1);
        at(reach.banner - 3, 1);
    }
}

// A board: a wooden frame lit from the top left with a nail in each corner, round a chalky slate.
function paintBoard(ctx: CanvasRenderingContext2D, width: number, height: number, colors: SignColors): void
{
    ctx.fillStyle = colors.rim;
    ctx.fillRect(1, 0, width - 2, height);
    ctx.fillRect(0, 1, width, height - 2);
    ctx.fillStyle = colors.edge;
    ctx.fillRect(1, 1, width - 2, 3);
    ctx.fillRect(1, 1, 3, height - 2);
    ctx.fillStyle = colors.shade;
    ctx.fillRect(1, height - 4, width - 2, 3);
    ctx.fillRect(width - 4, 1, 3, height - 2);
    ctx.fillStyle = colors.rim;
    ctx.fillRect(4, 4, width - 8, height - 8);
    ctx.fillStyle = colors.fill;
    ctx.fillRect(5, 5, width - 10, height - 10);
    // Chalk dust: a fixed scatter, so a repaint at the same size gives the same pixels.
    ctx.fillStyle = colors.dust;
    let seed = width * 31 + height;
    for (let index = 0; index < (width * height) / 90; index++)
    {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const x = 6 + (seed % Math.max(1, width - 12));
        const y = 6 + ((seed >>> 12) % Math.max(1, height - 12));
        ctx.fillRect(x, y, (seed >>> 24) % 3 === 0 ? 2 : 1, 1);
    }
    ctx.fillStyle = colors.ornament;
    for (const [x, y] of [[2, 2], [width - 3, 2], [2, height - 3], [width - 3, height - 3]] as const) {ctx.fillRect(x, y, 1, 1);}
}

// A key cap: a rounded outline in the edge colour, a fill, and a darker lip along the bottom.
function paintKey(ctx: CanvasRenderingContext2D, width: number, height: number, colors: SignColors): void
{
    ctx.fillStyle = colors.edge;
    ctx.fillRect(1, 0, width - 2, height - 1);
    ctx.fillRect(0, 1, width, height - 3);
    ctx.fillStyle = colors.shade;
    ctx.fillRect(1, height - 2, width - 2, 2);
    ctx.fillStyle = colors.fill;
    ctx.fillRect(1, 1, width - 2, height - 4);
}

/** Paints a sign of `width` × `height` UI pixels into a canvas wide enough for its reach on both sides. */
export function paintSign(surface: HTMLCanvasElement, shape: SignShape, width: number, height: number, colors: SignColors): void
{
    surface.width = width + reach[shape] * 2;
    surface.height = height;
    const ctx = surface.getContext("2d");
    if (!ctx) {return;}
    ctx.clearRect(0, 0, surface.width, surface.height);
    if (shape === "banner") {paintBanner(ctx, reach.banner, width, height, colors);}
    else if (shape === "board") {paintBoard(ctx, width, height, colors);}
    else {paintKey(ctx, width, height, colors);}
}

function isShape(value: string | undefined): value is SignShape
{
    return value === "banner" || value === "board" || value === "key";
}

const signs: (() => void)[] = [];

/** Puts a sign behind an element and keeps it fitted to the element's size. */
export function attachSign(element: HTMLElement): void
{
    const shape = element.dataset.sign;
    if (!isShape(shape)) {return;}
    const surface = document.createElement("canvas");
    surface.className = "sign-art";
    surface.setAttribute("aria-hidden", "true");
    element.prepend(surface);
    const paint = (): void =>
    {
        const ui = uiScale();
        const width = Math.round(element.offsetWidth / ui);
        const height = Math.round(element.offsetHeight / ui);
        if (width < 3 || height < 3) {return;}
        paintSign(surface, shape, width, height, colorsOf(element));
        surface.style.left = `${String(-reach[shape] * ui)}px`;
        surface.style.width = `${String(surface.width * ui)}px`;
        surface.style.height = `${String(height * ui)}px`;
    };
    signs.push(paint);
    new ResizeObserver(paint).observe(element);
}

window.addEventListener("pixelscale", () =>
{
    for (const paint of signs) {paint();}
});

for (const element of document.querySelectorAll<HTMLElement>("[data-sign]")) {attachSign(element);}
