import { camera, canvas, context2d, ctx, offscreen, seededRandom } from "./canvas.ts";
import { atmosphereTime } from "./clock.ts";
import { level } from "./level.ts";
import { weather } from "./atmosphere.ts";
import type { Color, Facing, Layer, Painter } from "./types.ts";

// Paints a layer once, wide enough to cover the whole level at its scroll rate.
export function scenery(rate: number, paint: Painter): Layer {
    const image = offscreen(canvas.width + Math.ceil((level.width - canvas.width) * rate), canvas.height);
    paint(context2d(image), image.width);
    return { image, rate };
}

function sunset(g: CanvasRenderingContext2D, width: number): void {
    const gradient = g.createLinearGradient(0, 0, 0, 160);
    gradient.addColorStop(0, "#978899");
    gradient.addColorStop(0.35, "#c29da0");
    gradient.addColorStop(0.7, "#ecb48f");
    gradient.addColorStop(1, "#f5d399");
    g.fillStyle = gradient;
    g.fillRect(0, 0, width, canvas.height);
    const glow = g.createRadialGradient(280, 55, 14, 280, 55, 40);
    glow.addColorStop(0, "rgba(255,230,169,0.52)");
    glow.addColorStop(1, "rgba(255,230,169,0)");
    g.fillStyle = glow;
    g.fillRect(240, 15, 80, 80);
    const bayer = [
        [0, 8, 2, 10],
        [12, 4, 14, 6],
        [3, 11, 1, 9],
        [15, 7, 13, 5]
    ];
    for (let y = -23; y <= 23; y++) {
        for (let x = -23; x <= 23; x++) {
            const radius = Math.hypot(x, y);
            const threshold = (bayer[(55 + y) % 4][(280 + x) % 4] + 0.5) / 16;
            if (radius > 23 - threshold * 7) continue;
            g.fillStyle = radius <= 16 ? "#fff0b7" : "rgba(255,230,174,0.42)";
            g.fillRect(280 + x, 55 + y, 1, 1);
        }
    }
}

function makeCloudStrip(): HTMLCanvasElement {
    const strip = offscreen(768, 113);
    const g = context2d(strip);
    const random = seededRandom(782);
    for (let i = 0; i < 80; i++) {
        const start = Math.floor(random() * strip.width);
        const y = 2 + Math.floor(random() * 107);
        const span = 8 + Math.floor(random() * 53);
        const crest = Math.floor((random() * span) / 3);
        // Paint overhanging ends into the opposite edge of the tile.
        for (const x of [start - strip.width, start, start + strip.width]) {
            g.fillStyle = y < 59 ? "#ab909e" : "#dfaaa0";
            g.fillRect(x, y, span, 2);
            g.fillRect(x + crest, y - 2, Math.floor(span * 0.58), 2);
            g.fillStyle = y < 59 ? "#c8a4a4" : "#f1c19d";
            g.fillRect(x - 3, y + 2, Math.ceil(span * 0.7), 1);
        }
    }
    return strip;
}

const cloudStrip = makeCloudStrip();

// The same bands, spread a few pixels each way and filled with a rain-grey shadow.
function makeStormStrip(): HTMLCanvasElement {
    const strip = offscreen(cloudStrip.width, cloudStrip.height);
    const g = context2d(strip);
    for (const [dx, dy] of [
        [0, 0],
        [-3, 0],
        [3, 0],
        [0, -2],
        [0, 2],
        [-2, 1],
        [2, -1]
    ]) {
        for (const wrap of [-strip.width, 0, strip.width]) g.drawImage(cloudStrip, dx + wrap, dy);
    }
    g.globalCompositeOperation = "source-in";
    const shade = g.createLinearGradient(0, 0, 0, strip.height);
    shade.addColorStop(0, "#6d6679");
    shade.addColorStop(1, "#8a7f8c");
    g.fillStyle = shade;
    g.fillRect(0, 0, strip.width, strip.height);
    return strip;
}

const stormStrip = makeStormStrip();

export function drawClouds(): void {
    const shift = Math.round(atmosphereTime * 1.6 - camera.x * sky.rate) % cloudStrip.width;
    const storm = weather();
    ctx.save();
    const strips: [HTMLCanvasElement, number][] = [
        [stormStrip, 0.88 * storm],
        [cloudStrip, 0.56 + 0.2 * storm]
    ];
    for (const [strip, alpha] of strips) {
        if (alpha <= 0) continue;
        ctx.globalAlpha = alpha;
        for (let x = shift > 0 ? shift - strip.width : shift; x < canvas.width; x += strip.width) {
            ctx.drawImage(strip, x, 0);
        }
    }
    ctx.restore();
}

// Only the slopes rising toward the east catch the light; the rest keep the flat fill.
function ridgeShoulders(
    g: CanvasRenderingContext2D,
    width: number,
    ridge: (x: number) => number,
    color: Color
): void {
    g.fillStyle = color;
    for (let x = 0; x < width; x++) {
        const rise = ridge(x - 2) - ridge(x + 2);
        if (rise < 0.6) continue;
        g.fillRect(x, Math.round(ridge(x)), 1, rise > 2 ? 2 : 1);
    }
}

function aqueduct(g: CanvasRenderingContext2D, width: number): void {
    const random = seededRandom(1349);
    for (let x = 0; x < width; x++) {
        const y = Math.round(141 + 11 * Math.sin(x / 68) + 8 * Math.sin(x / 26) + 2 * Math.cos(x / 7));
        g.fillStyle = "#bc9f98";
        g.fillRect(x, y, 1, canvas.height - y);
    }
    ridgeShoulders(
        g,
        width,
        x => 141 + 11 * Math.sin(x / 68) + 8 * Math.sin(x / 26) + 2 * Math.cos(x / 7),
        "#c5a79a"
    );
    const face = "#ac9291";
    g.fillStyle = face;
    for (let x = 98; x < width - 18; x += 23) {
        if (x > 278 && x < 355) continue;
        // The underside steps up over each opening, down to the shared pier.
        for (let u = 0; u < 23; u++) {
            const d = Math.abs(u - 11);
            const depth = d >= 9 ? 51 : 16 - Math.floor(Math.sqrt(81 - d * d));
            g.fillRect(x + u, 115, 1, depth);
        }
        g.fillStyle = "#c5a79a";
        g.fillRect(x, 114, 22, 1);
        g.fillRect(x + 20, 130, 1, 25);
        if (random() < 0.5) g.fillRect(x + 2, 112, 3 + Math.floor(random() * 6), 2);
        g.fillStyle = face;
    }
    for (const [x, top, w] of [
        [144, 95, 5],
        [162, 84, 8],
        [174, 91, 16],
        [194, 65, 9],
        [239, 102, 5],
        [391, 89, 6],
        [442, 96, 12],
        [486, 77, 8]
    ]) {
        g.fillStyle = face;
        g.fillRect(x, top, w, 115 - top);
        g.fillRect(x - 1, top + 5, w + 2, 2);
        for (let u = 0; u < w; u++) {
            const h = Math.floor((1 - Math.abs((2 * u) / w - 1)) * w * 0.85);
            g.fillRect(x + u, top - h, 1, h);
        }
        g.fillStyle = "#c4a398";
        g.fillRect(x + 1, top + 8, 1, 113 - top);
        for (let u = 3; u < w - 1; u += 4) {
            g.fillStyle = "#927f82";
            g.fillRect(x + u, top + 4, 2, Math.floor(w / 2));
            g.fillStyle = "#bfa196";
            g.fillRect(x + u, top + 16, 2, 3);
        }
    }
    // A foothill partly buries the piers, leaving openings of uneven heights.
    for (let x = 0; x < width; x++) {
        const y = Math.round(139 + 5 * Math.sin(x / 39) + 4 * Math.cos(x / 19));
        g.fillStyle = "#ab9893";
        g.fillRect(x, y, 1, canvas.height - y);
    }
    ridgeShoulders(g, width, x => 139 + 5 * Math.sin(x / 39) + 4 * Math.cos(x / 19), "#bc9f98");
    for (let i = 0; i < 90; i++) {
        const x = 102 + Math.floor(random() * (width - 125));
        if (x >= 282 && x < 374) continue;
        g.fillStyle = "#b99b94";
        g.fillRect(x, 116 + Math.floor(random() * 4), 2, 1);
    }
}

function woods(g: CanvasRenderingContext2D, width: number, near: boolean): void {
    const random = seededRandom(near ? 434 : 289);
    // A separate stream picks the taller trees, so every existing tree keeps its place and shape.
    const tall = seededRandom(near ? 9434 : 9289);
    const shade = near ? "#52686a" : "#808a83";
    const light = near ? "#667977" : "#989b8d";
    for (let x = -8; x < width + 8; x += 2 + Math.floor(random() * 4)) {
        const base = Math.round((near ? 182 : 157) + 6 * Math.sin(x / 49) + 6 * Math.cos(x / 33));
        let h = 5 + Math.floor(random() * (near ? 23 : 17));
        const radius = 2 + Math.floor(h / 6);
        if (tall() < 0.07) h += 5 + Math.floor(tall() * (near ? 6 : 4));
        g.fillStyle = shade;
        g.fillRect(x - 4, base, 9, canvas.height - base);
        for (let y = 0; y <= h; y++) {
            const r = Math.floor(((radius * y) / h) * (y % 5 === 0 ? 0.72 : 1));
            g.fillStyle = shade;
            g.fillRect(x - r, base - h + y, 2 * r + 1, 1);
            if (r > 0 && y % 5 === 1) {
                g.fillStyle = light;
                g.fillRect(x - r, base - h + y, 1, 1);
            }
        }
    }
}

// Knots give the trunk and each fork its own changing width in world pixels.
function growTree(
    g: CanvasRenderingContext2D,
    baseX: number,
    baseY: number,
    scale: number,
    facing: Facing,
    seed: number
): void {
    const random = seededRandom(seed);
    const px = (x: number): number => Math.round(baseX + x * scale * facing);
    const py = (y: number): number => Math.round(baseY + y * scale);
    function span(x: number, y: number, w: number, color: Color): void {
        const a = px(x),
            b = px(x + w);
        g.fillStyle = color;
        g.fillRect(Math.min(a, b), py(y), Math.max(1, Math.abs(b - a)), Math.max(1, py(y + 1) - py(y)));
    }
    // Each knot is [x, y, width] in tree units.
    function limb(knots: [x: number, y: number, width: number][]): void {
        for (let i = 1; i < knots.length; i++) {
            const [x, y, w] = knots[i - 1];
            const [endX, endY, endW] = knots[i];
            for (let row = y; row > endY; row--) {
                const t = (row - y) / (endY - y);
                const width = w + (endW - w) * t;
                const left = x + (endX - x) * t - width / 2;
                span(left, row, width, "#382e35");
                if (width > 3) span(left + width * 0.13, row, width * 0.34, "#614746");
                if (width > 7 && Math.sin(row / 6 + i) > -0.5)
                    span(left + width * 0.22, row, width * 0.11, "#8c6754");
            }
        }
    }
    limb([
        [0, 1, 29],
        [-4, -13, 17],
        [-2, -60, 14],
        [-9, -112, 11],
        [1, -154, 9],
        [-6, -197, 5]
    ]);
    const crowns: [x: number, y: number, radius: number][] = [
        [-6, -194, 45],
        [-33, -161, 46],
        [14, -146, 37]
    ];
    for (const [side, joint, reach] of [
        [-1, -40, 77],
        [1, -57, 46],
        [-1, -94, 106],
        [1, -106, 66],
        [-1, -133, 75],
        [1, -149, 49]
    ]) {
        const tip = side * (reach + Math.floor(random() * 9));
        const top = joint - 38 - Math.floor(random() * 18);
        const elbow = tip * 0.43;
        const middle = Math.floor((joint + top) / 2);
        limb([
            [-5, joint, 9],
            [elbow, middle, 5],
            [tip, top, 2]
        ]);
        limb([
            [elbow, middle, 4],
            [tip * 0.64, top - 12, 1]
        ]);
        crowns.push([tip, top - 2, 28 + random() * 11], [tip * 0.64, top - 14, 18]);
    }
    function leaves(cx: number, cy: number, radius: number): void {
        for (let i = 0; i < 54; i++) {
            const angle = random() * Math.PI * 2;
            const r = Math.sqrt(random());
            const x = cx + Math.cos(angle) * r * radius;
            const y = cy + Math.sin(angle) * r * radius * 0.4 - i / 12;
            const w = 4 + random() * 6;
            const shade = i < 20 ? "#283638" : i < 38 ? "#364542" : random() < 0.45 ? "#58634a" : "#495744";
            for (let dy = -3; dy <= 3; dy++) {
                const edge = w * (1 - 0.13 * Math.abs(dy));
                span(x - edge, y + dy, edge * 2, shade);
            }
            if (i > 38) {
                span(x - w + 2, y - 3, 3 + random() * 5, "#65704e");
                if (random() < 0.4) span(x - w + 3, y - 4, 3, "#98915d");
            }
        }
    }
    for (const crown of crowns) leaves(...crown);
}

function bankside(g: CanvasRenderingContext2D): void {
    const random = seededRandom(6724);
    for (const bank of level.solids.filter(s => s.kind === "bank")) {
        g.save();
        g.translate(bank.x, bank.y);
        g.beginPath();
        g.rect(0, -12, bank.width, bank.height + 12);
        g.clip();
        g.fillStyle = "#342c34";
        g.fillRect(0, 0, bank.width, bank.height);

        // Overlapping pockets thin out into cool shadow below the root zone.
        for (let i = 0; i < bank.width * 0.6; i++) {
            const x = Math.floor(random() * bank.width);
            const y = Math.floor(random() ** 1.5 * bank.height);
            const w = 3 + random() * 18;
            const h = 2 + Math.floor(random() * 5);
            g.fillStyle =
                y < 30 ? (random() < 0.6 ? "#504042" : "#45373c") : random() < 0.5 ? "#302e35" : "#3e333a";
            for (let row = -h; row <= h; row++) {
                const span = Math.ceil(w * (1 - (row / (h + 1)) ** 2));
                g.fillRect(x - span + row, y + row, 2 * span, 1);
            }
        }
        for (let i = 0; i < bank.width / 5; i++) {
            const x = Math.floor(random() * bank.width);
            const y = 8 + Math.floor(random() ** 1.4 * bank.height);
            const w = 3 + Math.floor(random() * 9);
            const h = Math.ceil(w * (0.25 + random() * 0.35));
            for (let row = 0; row < h; row++) {
                const inset = Math.abs(row - Math.floor(h / 2));
                g.fillStyle = row < h / 2 ? "#675454" : "#51454a";
                g.fillRect(x + inset, y + row, w - inset, 1);
            }
            g.fillStyle = y < 36 ? "#98806a" : "#746260";
            g.fillRect(x + Math.floor(h / 2), y, Math.ceil(w * 0.5), 1);
        }

        for (let x = 0; x < bank.width; x++) {
            const depth = Math.round(5 + 2 * Math.sin(x / 8) + Math.cos(x / 3));
            g.fillStyle = "#50513d";
            g.fillRect(x, 0, 1, depth);
            g.fillStyle = "#777b50";
            g.fillRect(x, 0, 1, 2);
            if (Math.sin(x / 11) + random() > 0.2 || x < 5 || x >= bank.width - 5) {
                g.fillStyle = "#b3a367";
                g.fillRect(x, 0, 1, 1);
            }
        }

        for (let x = 5; x < bank.width - 6; x += 2 + Math.floor(random() * 5)) {
            const rise = 1 + Math.round(1.5 + 1.5 * Math.sin(x / 8));
            const width = 2 + Math.floor(random() * 4);
            g.fillStyle = "#68744e";
            g.fillRect(x, -rise + 1, width, rise + 1);
            g.fillStyle = "#929663";
            g.fillRect(x + 1, -rise, width - 1, 1);
        }

        for (let base = 9; base < bank.width - 7; base += 14 + Math.floor(random() * 29)) {
            const vine = random() < 0.36;
            const length = 11 + Math.floor(random() * 22);
            const bend = random() * 1.4 - 0.7;
            for (let row = 2; row < length; row++) {
                const x = base + Math.round(bend * row + Math.sin(row / 4) * 2);
                g.fillStyle = vine ? "#586045" : "#715849";
                g.fillRect(x, row, row < 8 ? 2 : 1, 1);
                const side = row % 8 < 4 ? -1 : 1;
                if (vine && row % 4 === 0) {
                    g.fillStyle = side < 0 ? "#88905c" : "#657650";
                    g.fillRect(x + side * 2 - 1, row - 1, 3, 2);
                    g.fillRect(x + side, row + 1, 1, 1);
                } else if (!vine && row % 9 === 0) {
                    for (let n = 0; n < 5; n++) g.fillRect(x + side * n, row + n, 1, 1);
                }
            }
        }

        for (let base = 15; base < bank.width - 12; base += 21 + Math.floor(random() * 24)) {
            const fern = random() < 0.55;
            for (let stem = 0; stem < 7; stem++) {
                const lean = (stem - 3) * (1 + random() * 2);
                const h = 4 + Math.floor(random() * 7);
                g.fillStyle = ["#535f47", "#788559", "#99a168"][stem % 3];
                for (let n = 0; n <= h; n++) {
                    const x = base + Math.round(lean * (n / h) ** 1.5);
                    g.fillRect(x, -n, 1, 1);
                    if (fern && n > 1 && n < h && n % 2 === 0) {
                        const leaf = Math.ceil(3 * (1 - n / h));
                        g.fillRect(x - leaf, -n - 1, leaf * 2 + 1, 1);
                    }
                }
            }
        }
        g.restore();
    }
}

export const sky = scenery(0.04, sunset);
export const backdrop: Layer[] = [
    scenery(0.16, aqueduct),
    scenery(0.29, (g, w) => {
        woods(g, w, false);
    }),
    scenery(0.48, (g, w) => {
        woods(g, w, true);
    })
];
export const bigTrees = scenery(1, g => {
    growTree(g, -16, 180, 0.8, -1, 438);
    growTree(g, 451, 180, 1.05, 1, 811);
    growTree(g, 734, 170, 0.76, -1, 362);
    growTree(g, 1031, 170, 0.96, 1, 995);
});

export const forestFloor = scenery(1, bankside);

function foregroundPlants(g: CanvasRenderingContext2D, width: number): void {
    const random = seededRandom(3107);
    const rootY = canvas.height + 2;
    for (let center = -8; center < width + 35;) {
        const spread = 14 + random() * 25;
        const height = 13 + random() * 35;
        for (let i = 0; i < spread; i++) {
            const offset = (random() * 2 - 1) * spread;
            const rootX = center + offset;
            const h = Math.ceil(5 + height * (1 - Math.abs(offset) / spread) * random());
            const bend = offset * 0.4 + (random() - 0.5) * 19;
            const leafy = random() < 0.36;
            const shade = random() < 0.7 ? "#19292b" : "#30413b";
            let nextLeaf = 5;
            let side = random() < 0.5 ? -1 : 1;
            for (let row = 0; row < h; row++) {
                const t = row / h;
                const x = Math.round(rootX + bend * t * t);
                const y = rootY - row;
                g.fillStyle = shade;
                g.fillRect(x, y, t < 0.55 ? 2 : 1, 1);
                if (leafy && row === nextLeaf) {
                    const length = Math.ceil((6 + random() * 6) * (1 - 0.55 * t));
                    for (let n = 0; n < length; n++) {
                        const thickness = 1 + Math.round(3 * Math.sin((Math.PI * n) / length));
                        g.fillRect(x + side * n, y - Math.floor(n * 0.6), 1, thickness);
                    }
                    side = -side;
                    nextLeaf += 4 + Math.floor(random() * 3);
                }
            }
        }
        center += spread * 2 + 11 + random() * 50;
    }
}

export const foreground = scenery(1.4, foregroundPlants);
