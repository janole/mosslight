import { context2d, offscreen } from "./canvas.ts";
import type { Color } from "./types.ts";

// Every colour the scene is drawn in, by role. A key is one complete look; the scene blends
// between keys. Drawing code asks for a role, never for a literal colour.

/** The dry evening the crossing opens in. */
export const sunset = {
    // Sky and sun.
    skyTop: "#978899",
    skyHigh: "#c29da0",
    skyLow: "#ecb48f",
    horizon: "#f5d399",
    sunGlow: "rgba(255,230,169,0.52)",
    sunGlowEdge: "rgba(255,230,169,0)",
    sunDisc: "#fff0b7",
    sunHalo: "rgba(255,230,174,0.42)",
    // Cloud bands and the storm shadow behind them.
    cloudHigh: "#ab909e",
    cloudHighLit: "#c8a4a4",
    cloudLow: "#dfaaa0",
    cloudLowLit: "#f1c19d",
    stormTop: "#6d6679",
    stormBase: "#8a7f8c",
    // Far ridge, aqueduct and foothill.
    ridge: "#bc9f98",
    ridgeLit: "#c5a79a",
    aqueduct: "#ac9291",
    aqueductLit: "#c5a79a",
    aqueductEdge: "#c4a398",
    aqueductSlit: "#927f82",
    aqueductSill: "#bfa196",
    foothill: "#ab9893",
    foothillLit: "#bc9f98",
    foothillStone: "#b99b94",
    // Conifer woods, far and near.
    farConifer: "#808a83",
    farConiferLit: "#989b8d",
    nearConifer: "#52686a",
    nearConiferLit: "#667977",
    // Big trees.
    bark: "#382e35",
    barkMid: "#614746",
    barkLit: "#8c6754",
    foliageDeep: "#283638",
    foliageShadow: "#364542",
    foliage: "#495744",
    foliageMid: "#58634a",
    foliageLit: "#65704e",
    foliageSun: "#98915d",
    // Banks: earth, buried rock, turf and the plants on it.
    bankFace: "#54444b",
    earth: "#342c34",
    earthWarm: "#504042",
    earthMid: "#45373c",
    earthCool: "#302e35",
    earthDusk: "#3e333a",
    rockLit: "#675454",
    rockShadow: "#51454a",
    rockEdgeLit: "#98806a",
    rockEdge: "#746260",
    turf: "#50513d",
    turfTop: "#777b50",
    turfSun: "#b3a367",
    tuft: "#68744e",
    tuftLit: "#929663",
    vine: "#586045",
    vineLeafLit: "#88905c",
    vineLeaf: "#657650",
    root: "#715849",
    fernDark: "#535f47",
    fernMid: "#788559",
    fernLit: "#99a168",
    ravineHigh: "#2e262e",
    ravineMid: "#272128",
    ravineDeep: "#201b22",
    // Timber bridge.
    deckShadow: "#49363b",
    post: "#483a3a",
    postLit: "#7b6153",
    brace: "#584443",
    postCap: "#91775c",
    plank: "#88614d",
    plankDark: "#795642",
    plankLit: "#b28a62",
    plankSeam: "#5f443d",
    // Stonework, moss and hanging vines.
    mortar: "#383e40",
    stoneA: "#686c60",
    stoneB: "#5c655c",
    stoneC: "#747465",
    stoneD: "#606763",
    stoneEdge: "#828471",
    stoneLit: "#999882",
    stonePit: "#525950",
    moss: "#515c46",
    mossLit: "#83905b",
    mossSun: "#a8a06a",
    hangVine: "#505c46",
    hangLeafLit: "#849064",
    hangLeaf: "#677a55",
    // Hemp ropes and the iron rings they hang from.
    rope: "#8a6a4c",
    ropeLit: "#b8915f",
    ropeIron: "#3b3438",
    // River, waterfall, motes, gnats, fireflies and rain.
    water: "#486768",
    ripple: "#799596",
    rippleSun: "#c4ae8f",
    fall: "#8aa5a3",
    fallLit: "#cbd9d3",
    fallShade: "#62807f",
    foam: "#e4e8de",
    splash: "#b8cbca",
    splashFade: "#8fa8a7",
    splashGround: "#d3d7da",
    moteFar: "#b5b69d",
    moteNear: "#efd59a",
    gnat: "#2b2529",
    gnatLit: "#e3c991",
    firefly: "#f4f7b0",
    fireflyGlow: "rgba(207,232,122,0.45)",
    rainFar: "#b4b2c0",
    rainMid: "#c3c6cf",
    rainNear: "#dde3e8",
    // Foreground undergrowth and the finish mark.
    undergrowth: "#19292b",
    undergrowthLit: "#30413b",
    finish: "#efc994",
    // The dusk the scene fades through between stages.
    veil: "#19171d",
    // The traveler.
    hoodLit: "#ffa273",
    cloak: "#c7583b",
    cloakMid: "#9b4036",
    cloakShadow: "#75363a",
    clothDark: "#43303b",
    kit: "#302c33",
    skin: "#f6c18a",
    leather: "#a16d50",
    tan: "#d09261",
} as const satisfies Record<string, Color>;

/** A colour role: what a colour is for, such as the sky top, a conifer or the hood. */
export type Role = keyof typeof sunset;
/** A colour for every role. */
export type Palette = Readonly<Record<Role, Color>>;

/** The full shower: everything behind the traveler cooled and darkened, the sky and clouds a little more. */
export const rain: Palette = {
    // The near rain and motes, splashes, the foreground, the finish mark, the veil and the traveler keep their
    // dry colours, so the hood stays saturated and the route stays readable.

    // Sky and sun.
    skyTop: "#666075",
    skyHigh: "#7b6b79",
    skyLow: "#907770",
    horizon: "#958675",
    sunGlow: "rgba(154,144,126,0.52)",
    sunGlowEdge: "rgba(154,144,126,0)",
    sunDisc: "#9a9586",
    sunHalo: "rgba(154,144,129,0.42)",
    // Cloud bands and the storm shadow behind them.
    cloudHigh: "#5e5870",
    cloudHighLit: "#6a6176",
    cloudLow: "#6e6474",
    cloudLowLit: "#7a6e76",
    stormTop: "#514f64",
    stormBase: "#5f5b6e",
    // Far ridge, aqueduct and foothill.
    ridge: "#8e7b7d",
    ridgeLit: "#95827f",
    aqueduct: "#827177",
    aqueductLit: "#95827f",
    aqueductEdge: "#947e7d",
    aqueductSlit: "#6e636b",
    aqueductSill: "#907d7b",
    foothill: "#817679",
    foothillLit: "#8e7b7d",
    foothillStone: "#8c787a",
    // Conifer woods, far and near.
    farConifer: "#616b6c",
    farConiferLit: "#737874",
    nearConifer: "#3e5157",
    nearConiferLit: "#4d5e62",
    // Big trees.
    bark: "#2a242c",
    barkMid: "#49373a",
    barkLit: "#6a5045",
    foliageDeep: "#1e2a2e",
    foliageShadow: "#293636",
    foliage: "#374338",
    foliageMid: "#424d3d",
    foliageLit: "#4c5740",
    foliageSun: "#73704d",
    // Banks: earth, buried rock, turf and the plants on it.
    bankFace: "#3f353e",
    earth: "#27222b",
    earthWarm: "#3c3236",
    earthMid: "#342b31",
    earthCool: "#24242c",
    earthDusk: "#2f2830",
    rockLit: "#4e4145",
    rockShadow: "#3d363d",
    rockEdgeLit: "#736357",
    rockEdge: "#574c4f",
    turf: "#3c3f32",
    turfTop: "#5a5f42",
    turfSun: "#877e55",
    tuft: "#4e5a40",
    tuftLit: "#6e7451",
    vine: "#424a39",
    vineLeafLit: "#67704c",
    vineLeaf: "#4c5c42",
    root: "#55443c",
    fernDark: "#3f4a3a",
    fernMid: "#5a6749",
    fernLit: "#737d56",
    ravineHigh: "#241e26",
    ravineMid: "#1f1a21",
    ravineDeep: "#19161c",
    // Timber bridge.
    deckShadow: "#372a31",
    post: "#362d30",
    postLit: "#5d4b44",
    brace: "#423537",
    postCap: "#6d5c4c",
    plank: "#674b3f",
    plankDark: "#5b4336",
    plankLit: "#866b51",
    plankSeam: "#483532",
    // Stonework, moss and hanging vines.
    mortar: "#2a3035",
    stoneA: "#4e544f",
    stoneB: "#454e4c",
    stoneC: "#575a53",
    stoneD: "#485051",
    stoneEdge: "#62665d",
    stoneLit: "#73766b",
    stonePit: "#3e4542",
    moss: "#3d473a",
    mossLit: "#63704b",
    mossSun: "#7f7c57",
    hangVine: "#3c473a",
    hangLeafLit: "#647052",
    hangLeaf: "#4e5f46",
    rope: "#66513f",
    ropeLit: "#87704f",
    ropeIron: "#2c282c",
    // River, waterfall, motes, gnats, fireflies and rain.
    water: "#365056",
    ripple: "#5b747b",
    rippleSun: "#948776",
    fall: "#5f797c",
    fallLit: "#95a8a9",
    fallShade: "#465f67",
    foam: "#bac6c5",
    splash: "#b8cbca",
    splashFade: "#8fa8a7",
    splashGround: "#d3d7da",
    moteFar: "#888d81",
    moteNear: "#efd59a",
    gnat: "#242226",
    gnatLit: "#a39886",
    firefly: "#f4f7b0",
    fireflyGlow: "rgba(207,232,122,0.45)",
    rainFar: "#888a9e",
    rainMid: "#c3c6cf",
    rainNear: "#dde3e8",
    // Foreground undergrowth and the finish mark.
    undergrowth: "#19292b",
    undergrowthLit: "#30413b",
    finish: "#efc994",
    // The dusk the scene fades through between stages.
    veil: "#19171d",
    // The traveler.
    hoodLit: "#ffa273",
    cloak: "#c7583b",
    cloakMid: "#9b4036",
    cloakShadow: "#75363a",
    clothDark: "#43303b",
    kit: "#302c33",
    skin: "#f6c18a",
    leather: "#a16d50",
    tan: "#d09261",
};

/** A scene's two looks: clear weather and the full shower it blends toward. */
export interface PalettePair {
    clear: Palette;
    wet: Palette;
}
/** The forest's dry evening and its shower. */
export const forestPalettes: PalettePair = { clear: sunset, wet: rain };

type Rgba = [red: number, green: number, blue: number, alpha: number];

// Reads the two forms the keys use: "#rrggbb" and "rgba(r,g,b,a)".
function parse(color: Color): Rgba
{
    if (color.startsWith("#"))
    {
        return [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)).concat(1) as Rgba;
    }
    const channels = color.match(/[\d.]+/g)?.map(Number);
    if (channels?.length !== 4) {throw new Error(`Unreadable palette colour ${color}.`);}
    return channels as Rgba;
}

function format([red, green, blue, alpha]: Rgba): Color
{
    if (alpha === 1) {return "#" + [red, green, blue].map(v => v.toString(16).padStart(2, "0")).join("");}
    return `rgba(${[red, green, blue, Math.round(alpha * 1000) / 1000].join(",")})`;
}

const parsed = new Map<Palette, Record<Role, Rgba>>();
function channels(palette: Palette): Record<Role, Rgba>
{
    let table = parsed.get(palette);
    if (!table)
    {
        table = {} as Record<Role, Rgba>;
        for (const role of Object.keys(palette) as Role[]) {table[role] = parse(palette[role]);}
        parsed.set(palette, table);
    }
    return table;
}

/** Interpolates every role from one key to another; t runs from 0 (from) to 1 (to). */
export function mixPalettes(from: Palette, to: Palette, t: number): Palette
{
    if (t <= 0) {return from;}
    if (t >= 1) {return to;}
    const a = channels(from);
    const b = channels(to);
    const mixed = {} as Record<Role, Color>;
    for (const role of Object.keys(from) as Role[])
    {
        const [p, q] = [a[role], b[role]];
        mixed[role] = format([
            Math.round(p[0] + (q[0] - p[0]) * t),
            Math.round(p[1] + (q[1] - p[1]) * t),
            Math.round(p[2] + (q[2] - p[2]) * t),
            p[3] + (q[3] - p[3]) * t,
        ]);
    }
    return mixed;
}

// The palette the current frame is drawn in: the scene's clear key, blended toward wet by the shower.
const scene = { pair: forestPalettes, rain: 0, colors: sunset as Palette };

/** Called once per frame, before drawing, with the scene in view and how hard it rains (0 to 1). */
export function setScenePalette(pair: PalettePair, rainAmount: number): void
{
    if (pair === scene.pair && rainAmount === scene.rain) {return;}
    scene.pair = pair;
    scene.rain = rainAmount;
    scene.colors = mixPalettes(pair.clear, pair.wet, rainAmount);
}

/** A role in the current frame's colours, for what is drawn fresh every frame. */
export function color(role: Role): Color
{
    return scene.colors[role];
}

/** Looks a role up while painting a cached picture in one key. */
export type Paint = (role: Role) => Color;

/** A cached picture painted once per key of a palette pair; keys that look the same on it share one canvas. */
export interface KeyedImage {
    width: number;
    height: number;
    images: Record<keyof PalettePair, HTMLCanvasElement>;
    // A scratch canvas holding the last blend, for pictures drawn translucent.
    blend?: { image: HTMLCanvasElement; rain: number };
}

/** Paints a picture per key of a pair; the painter must be pure in its key so only the colours change. */
export function paintKeyed(
    pair: PalettePair,
    width: number,
    height: number,
    paint: (g: CanvasRenderingContext2D, paint: Paint) => void,
): KeyedImage
{
    const used = new Set<Role>();
    const dry = offscreen(width, height);
    paint(context2d(dry), role =>
    {
        used.add(role);
        return pair.clear[role];
    });
    let wet = dry;
    if ([...used].some(role => pair.wet[role] !== pair.clear[role]))
    {
        wet = offscreen(width, height);
        paint(context2d(wet), role => pair.wet[role]);
    }
    return { width, height, images: { clear: dry, wet } };
}

/** Draws a keyed picture in the current frame's palette by laying wet over clear at the shower's strength. */
export function drawKeyed(g: CanvasRenderingContext2D, picture: KeyedImage, x: number, y: number): void
{
    // Both keys share every opaque pixel's shape, so laying wet over clear at the shower's
    // strength equals painting the mixed colours, without repainting while the weather turns.
    const { clear: dry, wet } = picture.images;
    if (scene.rain <= 0 || wet === dry)
    {
        g.drawImage(dry, x, y);
    }
    else if (scene.rain >= 1)
    {
        g.drawImage(wet, x, y);
    }
    else
    {
        g.drawImage(dry, x, y);
        const alpha = g.globalAlpha;
        g.globalAlpha = alpha * scene.rain;
        g.drawImage(wet, x, y);
        g.globalAlpha = alpha;
    }
}

/** The keyed picture blended into one canvas, for drawing it translucent or many times a frame. */
export function blendedImage(picture: KeyedImage): HTMLCanvasElement
{
    const { clear: dry, wet } = picture.images;
    if (scene.rain <= 0 || wet === dry) {return dry;}
    if (scene.rain >= 1) {return wet;}
    picture.blend ??= { image: offscreen(picture.width, picture.height), rain: -1 };
    const { blend } = picture;
    if (blend.rain !== scene.rain)
    {
        const g = context2d(blend.image);
        g.clearRect(0, 0, picture.width, picture.height);
        drawKeyed(g, picture, 0, 0);
        blend.rain = scene.rain;
    }
    return blend.image;
}
