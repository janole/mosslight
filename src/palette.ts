import { required } from "./assert.ts";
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
    // The stars and the moon, which only nightfall brings up, and the moon's light.
    star: "rgba(236,240,255,0)",
    moonDisc: "#eef0e4",
    moonShade: "#c9cec9",
    moonHalo: "rgba(214,226,240,0.4)",
    moonGlow: "rgba(170,195,230,0.3)",
    moonGlowEdge: "rgba(170,195,230,0)",
    // The moon's rim on the lips of drops and on handholds, which keep the route legible after dark.
    moonEdge: "rgba(200,216,244,0)",
    // Cloud bands and the storm shadow behind them.
    cloudHigh: "#ab909e",
    cloudHighLit: "#c8a4a4",
    cloudLow: "#dfaaa0",
    cloudLowLit: "#f1c19d",
    cloudRim: "rgba(178,196,226,0)",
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
    rippleMoon: "#aebfd0",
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
    // Moths keep their dry colours too, so each species stays readable.
    rosyWing: "#e58aa6",
    rosyBand: "#f3d672",
    hawkWing: "#7f8350",
    hawkEdge: "#3f3f2e",
    owletWing: "#c2bab0",
    owletEdge: "#7d7470",
    lunaWing: "#cdeab4",
    lunaEdge: "#6f9a6a",
    // Glowworms and the jar they are carried in glow alike everywhere, like the fireflies.
    glowworm: "#e2f58c",
    glowwormGlow: "rgba(196,236,112,0.4)",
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
    star: "rgba(236,240,255,0)",
    moonDisc: "rgba(206,210,212,0.3)",
    moonShade: "rgba(180,186,188,0.3)",
    moonHalo: "rgba(190,200,212,0.14)",
    moonGlow: "rgba(150,165,190,0.1)",
    moonGlowEdge: "rgba(150,165,190,0)",
    moonEdge: "rgba(200,216,244,0)",
    // Cloud bands and the storm shadow behind them.
    cloudHigh: "#5e5870",
    cloudHighLit: "#6a6176",
    cloudLow: "#6e6474",
    cloudLowLit: "#7a6e76",
    cloudRim: "rgba(178,196,226,0)",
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
    rippleMoon: "#7d8a96",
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
    // Moths keep their dry colours too, so each species stays readable.
    rosyWing: "#e58aa6",
    rosyBand: "#f3d672",
    hawkWing: "#7f8350",
    hawkEdge: "#3f3f2e",
    owletWing: "#c2bab0",
    owletEdge: "#7d7470",
    lunaWing: "#cdeab4",
    lunaEdge: "#6f9a6a",
    // Glowworms and the jar they are carried in glow alike everywhere, like the fireflies.
    glowworm: "#e2f58c",
    glowwormGlow: "rgba(196,236,112,0.4)",
};

/** A scene's two looks: clear weather and the full shower it blends toward. */
export interface PalettePair {
    clear: Palette;
    wet: Palette;
}
/** The deep forest's dry evening: the same hour under a denser canopy, cooler, greener and mossier, the sun muted. */
export const deepWood: Palette = {
    skyTop: "#6b807e",
    skyHigh: "#788680",
    skyLow: "#848c7b",
    horizon: "#86957e",
    sunGlow: "rgba(194,190,148,0.32)",
    sunGlowEdge: "rgba(194,190,148,0)",
    sunDisc: "#c2c29a",
    sunHalo: "rgba(194,190,150,0.26)",
    // The stars and the moon, which only nightfall brings up, and the moon's light.
    star: "rgba(236,240,255,0)",
    moonDisc: "#eef0e4",
    moonShade: "#c9cec9",
    moonHalo: "rgba(214,226,240,0.4)",
    moonGlow: "rgba(170,195,230,0.3)",
    moonGlowEdge: "rgba(170,195,230,0)",
    moonEdge: "rgba(200,216,244,0)",
    cloudHigh: "#5f6b6a",
    cloudHighLit: "#67706c",
    cloudLow: "#6e726b",
    cloudLowLit: "#73796a",
    cloudRim: "rgba(178,196,226,0)",
    stormTop: "#4d5e5f",
    stormBase: "#556665",
    ridge: "#687068",
    ridgeLit: "#6b7369",
    aqueduct: "#636c66",
    aqueductLit: "#6b7369",
    aqueductEdge: "#6b7268",
    aqueductSlit: "#5b6661",
    aqueductSill: "#697167",
    foothill: "#636e66",
    foothillLit: "#687068",
    foothillStone: "#676f67",
    farConifer: "#43534b",
    farConiferLit: "#4d5a4f",
    nearConifer: "#2f4440",
    nearConiferLit: "#384b46",
    bark: "#242224",
    barkMid: "#3a2f2d",
    barkLit: "#504034",
    foliageDeep: "#1a2f27",
    foliageShadow: "#20352b",
    foliage: "#283d2c",
    foliageMid: "#2f422f",
    foliageLit: "#344831",
    foliageSun: "#4a5637",
    bankFace: "#3a3336",
    earth: "#272528",
    earthWarm: "#373131",
    earthMid: "#312c2d",
    earthCool: "#242629",
    earthDusk: "#2d292c",
    rockLit: "#453d3c",
    rockShadow: "#383436",
    rockEdgeLit: "#635849",
    rockEdge: "#4d4643",
    turf: "#3c5435",
    turfTop: "#4d673d",
    turfSun: "#687948",
    tuft: "#47643c",
    tuftLit: "#597346",
    vine: "#3f5b38",
    vineLeafLit: "#557043",
    vineLeaf: "#45643d",
    root: "#4b4035",
    fernDark: "#3d5a39",
    fernMid: "#4e6b41",
    fernLit: "#5d7848",
    ravineHigh: "#232125",
    ravineMid: "#1f1e21",
    ravineDeep: "#1a1b1e",
    deckShadow: "#322a2a",
    post: "#312c2a",
    postLit: "#4f4338",
    brace: "#3b322f",
    postCap: "#5c503e",
    plank: "#574335",
    plankDark: "#4e3c2e",
    plankLit: "#6f5b41",
    plankSeam: "#3f322b",
    mortar: "#2c3833",
    stoneA: "#434e42",
    stoneB: "#3d4a40",
    stoneC: "#485145",
    stoneD: "#3f4b44",
    stoneEdge: "#4f594a",
    stoneLit: "#596252",
    stonePit: "#38453b",
    moss: "#3c5939",
    mossLit: "#537042",
    mossSun: "#637749",
    hangVine: "#3c5939",
    hangLeafLit: "#537046",
    hangLeaf: "#46663f",
    rope: "#64513a",
    ropeLit: "#836b47",
    ropeIron: "#312e2d",
    water: "#355552",
    ripple: "#4f6d6a",
    rippleSun: "#777b67",
    rippleMoon: "#a3b8b4",
    fall: "#587671",
    fallLit: "#7b928b",
    fallShade: "#43625e",
    foam: "#889a91",
    splash: "#708a86",
    splashFade: "#5b7773",
    splashGround: "#7f908f",
    moteFar: "#96a180",
    moteNear: "#b4b17e",
    gnat: "#2b2529",
    gnatLit: "#aeab7a",
    firefly: "#f4f7b0",
    fireflyGlow: "rgba(207,232,122,0.45)",
    rainFar: "#969da3",
    rainMid: "#a0a9ac",
    rainNear: "#b0bbbc",
    undergrowth: "#0f1c1c",
    undergrowthLit: "#1b2924",
    finish: "#efc994",
    veil: "#19171d",
    hoodLit: "#ffa273",
    cloak: "#c7583b",
    cloakMid: "#9b4036",
    cloakShadow: "#75363a",
    clothDark: "#43303b",
    kit: "#302c33",
    skin: "#f6c18a",
    leather: "#a16d50",
    tan: "#d09261",
    // Moths keep their dry colours too, so each species stays readable.
    rosyWing: "#e58aa6",
    rosyBand: "#f3d672",
    hawkWing: "#7f8350",
    hawkEdge: "#3f3f2e",
    owletWing: "#c2bab0",
    owletEdge: "#7d7470",
    lunaWing: "#cdeab4",
    lunaEdge: "#6f9a6a",
    // Glowworms and the jar they are carried in glow alike everywhere, like the fireflies.
    glowworm: "#e2f58c",
    glowwormGlow: "rgba(196,236,112,0.4)",
};

/** The deep forest's shower. */
export const deepRain: Palette = {
    skyTop: "#5d7473",
    skyHigh: "#637775",
    skyLow: "#697b72",
    horizon: "#6b7f73",
    sunGlow: "rgba(151,154,130,0.32)",
    sunGlowEdge: "rgba(151,154,130,0)",
    sunDisc: "#979c86",
    sunHalo: "rgba(151,154,131,0.26)",
    star: "rgba(236,240,255,0)",
    moonDisc: "rgba(206,210,212,0.3)",
    moonShade: "rgba(180,186,188,0.3)",
    moonHalo: "rgba(190,200,212,0.14)",
    moonGlow: "rgba(150,165,190,0.1)",
    moonGlowEdge: "rgba(150,165,190,0)",
    moonEdge: "rgba(200,216,244,0)",
    cloudHigh: "#485a5d",
    cloudHighLit: "#4c5d5e",
    cloudLow: "#4d5e5e",
    cloudLowLit: "#50615e",
    cloudRim: "rgba(178,196,226,0)",
    stormTop: "#455859",
    stormBase: "#495b5c",
    ridge: "#59655f",
    ridgeLit: "#5c6760",
    aqueduct: "#56625e",
    aqueductLit: "#5c6760",
    aqueductEdge: "#5b665f",
    aqueductSlit: "#4f5d5a",
    aqueductSill: "#5a665f",
    foothill: "#55635e",
    foothillLit: "#59655f",
    foothillStone: "#59645e",
    farConifer: "#354541",
    farConiferLit: "#3d4b45",
    nearConifer: "#263a38",
    nearConiferLit: "#2d403d",
    bark: "#1d1d1f",
    barkMid: "#2d2727",
    barkLit: "#3e342c",
    foliageDeep: "#162a23",
    foliageShadow: "#1a2f26",
    foliage: "#203527",
    foliageMid: "#253929",
    foliageLit: "#293d2b",
    foliageSun: "#3a4830",
    bankFace: "#2d2a2e",
    earth: "#1f1f23",
    earthWarm: "#2b292a",
    earthMid: "#272427",
    earthCool: "#1d2024",
    earthDusk: "#232326",
    rockLit: "#363233",
    rockShadow: "#2c2b2e",
    rockEdgeLit: "#4d463e",
    rockEdge: "#3c3839",
    turf: "#334c30",
    turfTop: "#405a37",
    turfSun: "#55683f",
    tuft: "#3b5836",
    tuftLit: "#49643e",
    vine: "#355133",
    vineLeafLit: "#46623b",
    vineLeaf: "#3a5937",
    root: "#3a332d",
    fernDark: "#345133",
    fernMid: "#405e3a",
    fernLit: "#4b6840",
    ravineHigh: "#1d1c20",
    ravineMid: "#1a1a1d",
    ravineDeep: "#16181a",
    deckShadow: "#272324",
    post: "#272424",
    postLit: "#3d3630",
    brace: "#2e2928",
    postCap: "#474034",
    plank: "#43362d",
    plankDark: "#3c3127",
    plankLit: "#554937",
    plankSeam: "#312925",
    mortar: "#26322e",
    stoneA: "#37423a",
    stoneB: "#324039",
    stoneC: "#3b453c",
    stoneD: "#34413b",
    stoneEdge: "#404b41",
    stoneLit: "#485247",
    stonePit: "#2f3b34",
    moss: "#334f33",
    mossLit: "#44623b",
    mossSun: "#516740",
    hangVine: "#334f33",
    hangLeafLit: "#45623e",
    hangLeaf: "#3b5a39",
    rope: "#4d4132",
    ropeLit: "#62553c",
    ropeIron: "#272625",
    water: "#2b4848",
    ripple: "#3f5c5c",
    rippleSun: "#5d6659",
    rippleMoon: "#71837f",
    fall: "#415e5c",
    fallLit: "#5e7774",
    fallShade: "#345051",
    foam: "#718783",
    splash: "#708a86",
    splashFade: "#5b7773",
    splashGround: "#7f908f",
    moteFar: "#7f8c71",
    moteNear: "#b4b17e",
    gnat: "#242226",
    gnatLit: "#8d9274",
    firefly: "#f4f7b0",
    fireflyGlow: "rgba(207,232,122,0.45)",
    rainFar: "#7b848e",
    rainMid: "#a0a9ac",
    rainNear: "#b0bbbc",
    undergrowth: "#0f1c1c",
    undergrowthLit: "#1b2924",
    finish: "#efc994",
    veil: "#19171d",
    hoodLit: "#ffa273",
    cloak: "#c7583b",
    cloakMid: "#9b4036",
    cloakShadow: "#75363a",
    clothDark: "#43303b",
    kit: "#302c33",
    skin: "#f6c18a",
    leather: "#a16d50",
    tan: "#d09261",
    // Moths keep their dry colours too, so each species stays readable.
    rosyWing: "#e58aa6",
    rosyBand: "#f3d672",
    hawkWing: "#7f8350",
    hawkEdge: "#3f3f2e",
    owletWing: "#c2bab0",
    owletEdge: "#7d7470",
    lunaWing: "#cdeab4",
    lunaEdge: "#6f9a6a",
    // Glowworms and the jar they are carried in glow alike everywhere, like the fireflies.
    glowworm: "#e2f58c",
    glowwormGlow: "rgba(196,236,112,0.4)",
};

// Nightfall's keys. Each sets its sky by hand and relights the rest of the scene from the evening
// key of its weather, depth by depth, so distance and the moon's light stay legible as it darkens.

// The roles of each depth nightfall relights. Roles in none of them (the sky, the moon's edge,
// fireflies, the finish mark, the veil and the moths) keep their own colours.
const depths = {
    // The far ridge, aqueduct and foothill go to a flat blue silhouette against the sky.
    far: ["ridge", "ridgeLit", "aqueduct", "aqueductLit", "aqueductEdge", "aqueductSlit", "aqueductSill", "foothill", "foothillLit", "foothillStone"],
    farWoods: ["farConifer", "farConiferLit"],
    nearWoods: ["nearConifer", "nearConiferLit"],
    // The shaded body of near things: bark, leaves, earth, stone, timber and rope.
    body: [
        "bark", "barkMid", "foliageDeep", "foliageShadow", "foliage", "foliageMid",
        "bankFace", "earth", "earthWarm", "earthMid", "earthCool", "earthDusk", "rockLit", "rockShadow",
        "turf", "tuft", "vine", "vineLeaf", "root", "fernDark", "fernMid", "ravineHigh", "ravineMid", "ravineDeep",
        "deckShadow", "post", "brace", "plank", "plankDark", "plankSeam",
        "mortar", "stoneA", "stoneB", "stoneC", "stoneD", "stonePit", "moss", "hangVine", "hangLeaf", "rope", "ropeIron",
    ],
    // The near edges the evening sun lit, which keep a little of the moon's.
    edge: [
        "barkLit", "foliageLit", "foliageSun", "rockEdgeLit", "rockEdge", "turfTop", "turfSun", "tuftLit",
        "vineLeafLit", "fernLit", "postLit", "postCap", "plankLit", "stoneEdge", "stoneLit", "mossLit", "mossSun",
        "hangLeafLit", "ropeLit",
    ],
    water: ["water", "ripple", "fall", "fallLit", "fallShade", "foam", "splash", "splashFade", "splashGround"],
    air: ["moteFar", "moteNear", "gnat", "gnatLit", "rainFar", "rainMid", "rainNear"],
    foreground: ["undergrowth", "undergrowthLit"],
    traveler: ["hoodLit", "cloak", "cloakMid", "cloakShadow", "clothDark", "kit", "skin", "leather", "tan"],
} as const satisfies Record<string, readonly Role[]>;

/** How one depth is relit: its evening colours scaled by scale, then pulled amount of the way toward toward. */
interface Grade {
    toward: Color;
    amount: number;
    scale: number;
}

/** A grade for every depth: the light of one hour in one scene. */
type Lighting = Readonly<Record<keyof typeof depths, Grade>>;

/** The roles of every depth relit from an evening key; the sky roles are left for each key to set. */
function relight(evening: Palette, lighting: Lighting): Partial<Palette>
{
    const relit: Partial<Record<Role, Color>> = {};
    for (const [depth, roles] of Object.entries(depths) as [keyof typeof depths, readonly Role[]][])
    {
        const { toward, amount, scale } = lighting[depth];
        const target = parse(toward);
        for (const role of roles)
        {
            const [red, green, blue, alpha] = parse(evening[role]);
            const lit = (value: number, goal: number): number => Math.round(value * scale * (1 - amount) + goal * amount);
            relit[role] = format([lit(red, target[0]), lit(green, target[1]), lit(blue, target[2]), alpha]);
        }
    }
    return relit;
}

// The traveler is relit alike in every scene: the cloth darkens and cools a little, the hood stays warm.
const travelerAtDusk: Grade = { toward: "#4a4466", amount: 0.12, scale: 0.92 };
const travelerAtNight: Grade = { toward: "#2c3456", amount: 0.22, scale: 0.8 };

/** The forest after sunset: violet haze on the distance, the warm light gone from the near edges. */
const forestDusk: Lighting = {
    far: { toward: "#7d6886", amount: 0.5, scale: 0.88 },
    farWoods: { toward: "#4e4a68", amount: 0.45, scale: 0.82 },
    nearWoods: { toward: "#2e3150", amount: 0.38, scale: 0.78 },
    body: { toward: "#272840", amount: 0.25, scale: 0.8 },
    edge: { toward: "#8a88aa", amount: 0.33, scale: 0.78 },
    water: { toward: "#3e4868", amount: 0.3, scale: 0.84 },
    air: { toward: "#6a6684", amount: 0.3, scale: 0.85 },
    foreground: { toward: "#141526", amount: 0.3, scale: 0.85 },
    traveler: travelerAtDusk,
};

/** The forest by moonlight: blue silhouettes in the distance, near shapes dark with cool lit edges. */
const forestNight: Lighting = {
    far: { toward: "#28354f", amount: 0.84, scale: 0.6 },
    farWoods: { toward: "#1a2540", amount: 0.76, scale: 0.5 },
    nearWoods: { toward: "#121b30", amount: 0.68, scale: 0.42 },
    body: { toward: "#151c2e", amount: 0.44, scale: 0.54 },
    edge: { toward: "#7f93b8", amount: 0.36, scale: 0.5 },
    water: { toward: "#1e2c44", amount: 0.55, scale: 0.55 },
    air: { toward: "#5a6886", amount: 0.5, scale: 0.6 },
    foreground: { toward: "#060a14", amount: 0.55, scale: 0.5 },
    traveler: travelerAtNight,
};

/** The forest's night under the shower: the distance sinks into the overcast instead of standing out against it. */
const forestNightWet: Lighting = {
    ...forestNight,
    far: { toward: "#1d2433", amount: 0.84, scale: 0.6 },
    farWoods: { toward: "#151c2b", amount: 0.78, scale: 0.5 },
    nearWoods: { toward: "#0f1522", amount: 0.7, scale: 0.42 },
};

/** The deep forest after sunset: teal haze and an amber afterglow gone from the moss. */
const deepForestDusk: Lighting = {
    far: { toward: "#4d5c66", amount: 0.45, scale: 0.86 },
    farWoods: { toward: "#2f4048", amount: 0.4, scale: 0.82 },
    nearWoods: { toward: "#1f2e38", amount: 0.36, scale: 0.78 },
    body: { toward: "#1b2430", amount: 0.22, scale: 0.8 },
    edge: { toward: "#7a8e98", amount: 0.26, scale: 0.8 },
    water: { toward: "#2e4450", amount: 0.3, scale: 0.84 },
    air: { toward: "#5c6c74", amount: 0.3, scale: 0.85 },
    foreground: { toward: "#0b1418", amount: 0.3, scale: 0.85 },
    traveler: travelerAtDusk,
};

/** The deep forest by moonlight: green-blue silhouettes, the moss catching a cool rim. */
const deepForestNight: Lighting = {
    far: { toward: "#1f3338", amount: 0.82, scale: 0.6 },
    farWoods: { toward: "#14252a", amount: 0.74, scale: 0.5 },
    nearWoods: { toward: "#0e1b20", amount: 0.66, scale: 0.42 },
    body: { toward: "#0f1a1e", amount: 0.44, scale: 0.54 },
    edge: { toward: "#7898a0", amount: 0.34, scale: 0.52 },
    water: { toward: "#17292e", amount: 0.55, scale: 0.55 },
    air: { toward: "#536c70", amount: 0.5, scale: 0.6 },
    foreground: { toward: "#040b0d", amount: 0.55, scale: 0.5 },
    traveler: travelerAtNight,
};

/** The deep forest's night under the shower. */
const deepForestNightWet: Lighting = {
    ...deepForestNight,
    far: { toward: "#172426", amount: 0.82, scale: 0.6 },
    farWoods: { toward: "#101b1d", amount: 0.76, scale: 0.5 },
    nearWoods: { toward: "#0b1416", amount: 0.68, scale: 0.42 },
};

/** The forest's dusk: the sun just down, its glow deep and warm on the horizon, the first stars out. */
const dusk: Palette = {
    ...sunset,
    ...relight(sunset, forestDusk),
    skyTop: "#4f4a6c",
    skyHigh: "#83607e",
    skyLow: "#c97668",
    horizon: "#ef9a5e",
    sunGlow: "rgba(255,148,84,0.62)",
    sunGlowEdge: "rgba(255,148,84,0)",
    sunDisc: "#ffc27a",
    sunHalo: "rgba(255,170,104,0.46)",
    star: "rgba(236,240,255,0.4)",
    cloudHigh: "#6c5b7a",
    cloudHighLit: "#c4767a",
    cloudLow: "#93637a",
    cloudLowLit: "#ec8f6c",
    cloudRim: "rgba(178,196,226,0.15)",
    stormTop: "#4b4560",
    stormBase: "#5f5068",
    moonEdge: "rgba(200,216,244,0.2)",
};

/** The forest's night: a deep blue sky full of stars, the clouds dark with moonlit tops. */
const night: Palette = {
    ...dusk,
    ...relight(sunset, forestNight),
    skyTop: "#0f1729",
    skyHigh: "#18243d",
    skyLow: "#233351",
    horizon: "#2f405c",
    sunGlow: "rgba(255,148,84,0)",
    sunHalo: "rgba(255,170,104,0)",
    star: "rgba(236,240,255,0.92)",
    cloudHigh: "#283049",
    cloudHighLit: "#2f3854",
    cloudLow: "#2e3753",
    cloudLowLit: "#36405e",
    cloudRim: "rgba(178,196,226,0.85)",
    stormTop: "#151a28",
    stormBase: "#1e2434",
    moonEdge: "rgba(200,216,244,0.62)",
};

/** The forest's shower at dusk: an overcast sky barely warmed by the sun gone down. */
const duskRain: Palette = {
    ...rain,
    ...relight(rain, forestDusk),
    skyTop: "#4b475c",
    skyHigh: "#5d5268",
    skyLow: "#77606a",
    horizon: "#86685e",
    sunGlow: "rgba(170,120,96,0.4)",
    sunGlowEdge: "rgba(170,120,96,0)",
    sunDisc: "#a8907a",
    sunHalo: "rgba(170,130,104,0.35)",
    cloudHigh: "#4c4658",
    cloudHighLit: "#5c5060",
    cloudLow: "#5a4e5c",
    cloudLowLit: "#6c5a62",
    stormTop: "#3a3748",
    stormBase: "#4a4454",
    moonEdge: "rgba(176,190,214,0.14)",
};

/** The forest's shower at night: no stars, the moon a smudge behind the clouds. */
const nightRain: Palette = {
    ...duskRain,
    ...relight(rain, forestNightWet),
    skyTop: "#121620",
    skyHigh: "#1a1f2c",
    skyLow: "#222937",
    horizon: "#2a3240",
    sunGlow: "rgba(170,120,96,0)",
    sunHalo: "rgba(170,130,104,0)",
    cloudHigh: "#20242f",
    cloudHighLit: "#262b37",
    cloudLow: "#242936",
    cloudLowLit: "#2b313e",
    cloudRim: "rgba(150,165,190,0.25)",
    stormTop: "#0f121a",
    stormBase: "#171b25",
    moonEdge: "rgba(176,190,214,0.36)",
};

/** The deep forest's dusk: a muted amber horizon under a teal sky. */
const deepDusk: Palette = {
    ...deepWood,
    ...relight(deepWood, deepForestDusk),
    skyTop: "#3f4f5c",
    skyHigh: "#5d6168",
    skyLow: "#8f7a66",
    horizon: "#b08c62",
    sunGlow: "rgba(222,160,100,0.42)",
    sunGlowEdge: "rgba(222,160,100,0)",
    sunDisc: "#dcb27c",
    sunHalo: "rgba(222,170,110,0.32)",
    star: "rgba(230,240,240,0.35)",
    cloudHigh: "#4c5a5e",
    cloudHighLit: "#8a7a6e",
    cloudLow: "#62645e",
    cloudLowLit: "#a8866a",
    cloudRim: "rgba(170,196,200,0.12)",
    stormTop: "#3a474c",
    stormBase: "#4b5656",
    moonEdge: "rgba(196,226,226,0.18)",
};

/** The deep forest's night: green-black sky, stars and moonlit cloud tops. */
const deepNight: Palette = {
    ...deepDusk,
    ...relight(deepWood, deepForestNight),
    skyTop: "#0d1a1e",
    skyHigh: "#14262a",
    skyLow: "#1d3236",
    horizon: "#273e40",
    sunGlow: "rgba(222,160,100,0)",
    sunHalo: "rgba(222,170,110,0)",
    star: "rgba(226,240,236,0.85)",
    cloudHigh: "#22323a",
    cloudHighLit: "#283a40",
    cloudLow: "#283a3e",
    cloudLowLit: "#2e4246",
    cloudRim: "rgba(170,200,204,0.8)",
    stormTop: "#121c20",
    stormBase: "#1a2629",
    moonEdge: "rgba(196,226,226,0.56)",
};

/** The deep forest's shower at dusk. */
const deepDuskRain: Palette = {
    ...deepRain,
    ...relight(deepRain, deepForestDusk),
    skyTop: "#3e4c50",
    skyHigh: "#4c5856",
    skyLow: "#5d6258",
    horizon: "#6c6a58",
    sunGlow: "rgba(150,132,104,0.26)",
    sunGlowEdge: "rgba(150,132,104,0)",
    sunDisc: "#8a8470",
    sunHalo: "rgba(150,140,110,0.2)",
    cloudHigh: "#3e4a4c",
    cloudHighLit: "#4a5250",
    cloudLow: "#4a5250",
    cloudLowLit: "#585c54",
    stormTop: "#33403f",
    stormBase: "#3e4a49",
    moonEdge: "rgba(170,196,196,0.12)",
};

/** The deep forest's shower at night. */
const deepNightRain: Palette = {
    ...deepDuskRain,
    ...relight(deepRain, deepForestNightWet),
    skyTop: "#0f1719",
    skyHigh: "#152022",
    skyLow: "#1b292b",
    horizon: "#223234",
    sunGlow: "rgba(150,132,104,0)",
    sunHalo: "rgba(150,140,110,0)",
    cloudHigh: "#1c2729",
    cloudHighLit: "#212d2f",
    cloudLow: "#202c2e",
    cloudLowLit: "#263234",
    cloudRim: "rgba(150,175,178,0.22)",
    stormTop: "#0d1416",
    stormBase: "#141d1f",
    moonEdge: "rgba(170,196,196,0.32)",
};

/** The hours a scene passes through as night falls: the evening it opens in, dusk once the sun is down, and night. */
export type Hour = "evening" | "dusk" | "night";

/** A scene's keys: a clear and a wet look for each hour. */
export type ScenePalettes = Readonly<Record<Hour, PalettePair>>;

/** The forest through nightfall, dry and in its shower. */
export const forestPalettes: ScenePalettes = {
    evening: { clear: sunset, wet: rain },
    dusk: { clear: dusk, wet: duskRain },
    night: { clear: night, wet: nightRain },
};

/** The deep forest through nightfall, dry and in its shower. */
export const deepForestPalettes: ScenePalettes = {
    evening: { clear: deepWood, wet: deepRain },
    dusk: { clear: deepDusk, wet: deepDuskRain },
    night: { clear: deepNight, wet: deepNightRain },
};

/** The two hours a moment of nightfall lies between, and how far it is from the first to the second. */
export function hoursAt(nightfall: number): [from: Hour, to: Hour, toward: number]
{
    return nightfall <= 0.5 ? ["evening", "dusk", Math.max(0, nightfall * 2)] : ["dusk", "night", Math.min(1, nightfall * 2 - 1)];
}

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

// Weak, so the blends made while the hour turns do not pile up.
const parsed = new WeakMap<Palette, Record<Role, Rgba>>();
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

// The palette the current frame is drawn in: the scene's keys for the two hours nightfall lies
// between, blended toward wet by the shower.
const scene = {
    palettes: forestPalettes,
    rain: 0,
    nightfall: 0,
    hours: hoursAt(0),
    colors: sunset as Palette,
};

/** Called once per frame, before drawing, with the scene in view, how hard it rains (0 to 1) and how far night has fallen (0 to 1). */
export function setScenePalette(palettes: ScenePalettes, rainAmount: number, nightfall: number): void
{
    if (palettes === scene.palettes && rainAmount === scene.rain && nightfall === scene.nightfall) {return;}
    scene.palettes = palettes;
    scene.rain = rainAmount;
    scene.nightfall = nightfall;
    scene.hours = hoursAt(nightfall);
    const [from, to, toward] = scene.hours;
    const clear = mixPalettes(palettes[from].clear, palettes[to].clear, toward);
    const wet = mixPalettes(palettes[from].wet, palettes[to].wet, toward);
    scene.colors = mixPalettes(clear, wet, rainAmount);
}

/** A role in the current frame's colours, for what is drawn fresh every frame. */
export function color(role: Role): Color
{
    return scene.colors[role];
}

/** Looks a role up while painting a cached picture in one key. */
export type Paint = (role: Role) => Color;

/** Which of an hour's two looks: clear weather or the full shower. */
type Weather = keyof PalettePair;

const keyOrder: readonly (readonly [Hour, Weather])[] = (["evening", "dusk", "night"] as const).flatMap(hour =>
    (["clear", "wet"] as const).map(weather => [hour, weather] as const),
);

/** A cached picture painted per key of a scene when first drawn in it; keys that look the same on it share one canvas. */
export interface KeyedImage {
    width: number;
    height: number;
    palettes: ScenePalettes;
    paint: (g: CanvasRenderingContext2D, paint: Paint) => void;
    // The roles the picture asks for, known once it is first painted.
    used?: ReadonlySet<Role>;
    // Per key in keyOrder, the first key that looks the same on this picture, and the canvases painted so far.
    slots?: number[];
    canvases: (HTMLCanvasElement | undefined)[];
    // Scratch canvases: an hour's pair blended by the shower, and the whole blend for pictures drawn translucent.
    wet?: Partial<Record<Hour, { image: HTMLCanvasElement; rain: number }>>;
    blend?: { image: HTMLCanvasElement; rain: number; nightfall: number };
}

/** A picture per key of a scene, painted on demand; the painter must be pure in its key so only the colours change. */
export function paintKeyed(
    palettes: ScenePalettes,
    width: number,
    height: number,
    paint: (g: CanvasRenderingContext2D, paint: Paint) => void,
): KeyedImage
{
    return { width, height, palettes, paint, canvases: [] };
}

function keyIndex(hour: Hour, weather: Weather): number
{
    return keyOrder.findIndex(([h, w]) => h === hour && w === weather);
}

// The slot a key paints into. The first paint, in whichever key is asked for first, records the
// roles the picture uses; keys that agree on all of them share the first such key's canvas.
function slot(picture: KeyedImage, hour: Hour, weather: Weather): number
{
    if (!picture.slots)
    {
        const used = new Set<Role>();
        const asked = picture.palettes[hour][weather];
        const image = offscreen(picture.width, picture.height);
        picture.paint(context2d(image), role =>
        {
            used.add(role);
            return asked[role];
        });
        const keys = keyOrder.map(([h, w]) => picture.palettes[h][w]);
        picture.slots = keys.map((key, k) => keys.findIndex((other, j) => j <= k && [...used].every(role => other[role] === key[role])));
        picture.used = used;
        picture.canvases[required(picture.slots[keyIndex(hour, weather)], "a slot")] = image;
    }
    return required(picture.slots[keyIndex(hour, weather)], "a slot");
}

/** The picture in one key, painted the first time it is asked for. */
export function keyedCanvas(picture: KeyedImage, hour: Hour, weather: Weather): HTMLCanvasElement
{
    const index = slot(picture, hour, weather);
    let image = picture.canvases[index];
    if (!image)
    {
        const key = picture.palettes[hour][weather];
        image = offscreen(picture.width, picture.height);
        picture.paint(context2d(image), role => key[role]);
        picture.canvases[index] = image;
    }
    return image;
}

/** The canvases a picture holds right now: one per distinct key painted, and its scratch blends. */
export function heldCanvases(picture: KeyedImage): HTMLCanvasElement[]
{
    const scratch = [...Object.values(picture.wet ?? {}).map(({ image }) => image), ...(picture.blend ? [picture.blend.image] : [])];
    return [...picture.canvases.filter(image => image !== undefined), ...scratch];
}

function plainPair(picture: KeyedImage, hour: Hour): boolean
{
    return slot(picture, hour, "clear") === slot(picture, hour, "wet");
}

// Both keys share every opaque pixel's shape, so laying one over the other at a strength equals
// painting the mixed colours, without repainting while the weather or the hour turns.
function drawPair(g: CanvasRenderingContext2D, picture: KeyedImage, hour: Hour, x: number, y: number): void
{
    if (scene.rain <= 0 || plainPair(picture, hour))
    {
        g.drawImage(keyedCanvas(picture, hour, "clear"), x, y);
    }
    else if (scene.rain >= 1)
    {
        g.drawImage(keyedCanvas(picture, hour, "wet"), x, y);
    }
    else
    {
        g.drawImage(keyedCanvas(picture, hour, "clear"), x, y);
        const alpha = g.globalAlpha;
        g.globalAlpha = alpha * scene.rain;
        g.drawImage(keyedCanvas(picture, hour, "wet"), x, y);
        g.globalAlpha = alpha;
    }
}

// One hour's pair as a single canvas, blended by the shower into a scratch canvas when it must be.
function hourImage(picture: KeyedImage, hour: Hour): HTMLCanvasElement
{
    if (scene.rain <= 0 || plainPair(picture, hour)) {return keyedCanvas(picture, hour, "clear");}
    if (scene.rain >= 1) {return keyedCanvas(picture, hour, "wet");}
    picture.wet ??= {};
    const scratch = (picture.wet[hour] ??= { image: offscreen(picture.width, picture.height), rain: -1 });
    if (scratch.rain !== scene.rain)
    {
        const g = context2d(scratch.image);
        g.clearRect(0, 0, picture.width, picture.height);
        drawPair(g, picture, hour, 0, 0);
        scratch.rain = scene.rain;
    }
    return scratch.image;
}

// Whether two hours look the same on a picture in the current weather.
function sameHours(picture: KeyedImage, a: Hour, b: Hour): boolean
{
    if (slot(picture, a, "clear") !== slot(picture, b, "clear")) {return false;}
    return scene.rain <= 0 || slot(picture, a, "wet") === slot(picture, b, "wet");
}

/** Draws a keyed picture in the current frame's palette: the shower lays wet over clear, and the next hour over this one. */
export function drawKeyed(g: CanvasRenderingContext2D, picture: KeyedImage, x: number, y: number): void
{
    const [from, to, toward] = scene.hours;
    if (toward <= 0 || sameHours(picture, from, to))
    {
        drawPair(g, picture, from, x, y);
        return;
    }
    if (toward >= 1)
    {
        drawPair(g, picture, to, x, y);
        return;
    }
    drawPair(g, picture, from, x, y);
    const alpha = g.globalAlpha;
    g.globalAlpha = alpha * toward;
    g.drawImage(hourImage(picture, to), x, y);
    g.globalAlpha = alpha;
}

/** The keyed picture blended into one canvas, for drawing it translucent or many times a frame. */
export function blendedImage(picture: KeyedImage): HTMLCanvasElement
{
    const [from, to, toward] = scene.hours;
    if (toward <= 0 || sameHours(picture, from, to)) {return hourImage(picture, from);}
    if (toward >= 1) {return hourImage(picture, to);}
    picture.blend ??= { image: offscreen(picture.width, picture.height), rain: -1, nightfall: -1 };
    const { blend } = picture;
    if (blend.rain !== scene.rain || blend.nightfall !== scene.nightfall)
    {
        const g = context2d(blend.image);
        g.clearRect(0, 0, picture.width, picture.height);
        drawKeyed(g, picture, 0, 0);
        blend.rain = scene.rain;
        blend.nightfall = scene.nightfall;
    }
    return blend.image;
}
