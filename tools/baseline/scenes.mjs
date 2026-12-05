// Fixed points the baseline captures. Each scene sets the scene clock (play and weather time in
// src/clock.ts), the traveler and the camera directly, so no capture depends on how long the page
// has run.
// Camera x is world pixels. Places lie in the chapter's first stage unless they name a test layout
// (a ?stage= query): the newer forest segments are captured in ?stage=grove, the second stage
// alone, and the third stage's pieces (the low ravine, the rising brook, the aqueduct's waterfall,
// the deadfall and the ruined tower) in ?stage=fallen, and the snowy mountains (the rope bridge,
// the frozen stream, the pinewood's snowman, the cliff face and the hut by the pass) in
// ?stage=mountains, and the walled town (the city gate, the rooftops by the canal, the market
// street, the eaves and the bell tower) in ?stage=city.

// Weather is a function of the clock's weather time; the harness sets play time to match. 0 s is
// the dry opening, 13 s full rain, 20 s half way through the clearing (see weatherCycle in
// src/atmosphere.ts).
export const weathers = { dry: 0, rain: 13, clearing: 20 };

// Nightfall (clock.nightfall in src/clock.ts): the sun going down, dusk with the sun just set,
// and night with the moon up. Captured dry at places across all three stages, the mountains and the
// town, plus a shower at night on the bridge, at the waterfall and in the market, and snow at night
// at the hut.
export const nightfalls = { sinking: 0.25, dusk: 0.5, night: 1 };
const nightPlaces = ["opening", "bridge", "ruins", "aqueduct", "overlook", "pond", "falls", "tower", "ropeBridge", "hut", "market", "belfry"];
const nightShowers = ["bridge", "falls", "hut", "market"];

const standing = { vy: 0, grounded: true, climbing: false, dashTime: 0, landingTime: 0,
    walking: false, stride: 0, idleTime: 0.6, facing: 1, swing: 0, stroke: "forehand", netHold: 0,
    swingCool: 0, airTime: 0 };

export const places = {
    opening: { camera: 0, traveler: { x: 74, y: 180 } },
    bridge: { camera: 23, traveler: { x: 225, y: 180 } },
    gap: { camera: 420, traveler: { x: 612, y: 180 } },
    ruins: { camera: 330, traveler: { x: 560, y: 180 } },
    landing: { camera: 560, traveler: { x: 930, y: 130 } },
    aqueduct: { camera: 1240, traveler: { x: 1380, y: 170 } },
    brook: { camera: 1700, traveler: { x: 1790, y: 170 } },
    overlook: { camera: 1990, traveler: { x: 2400, y: 120 } },
    meadow: { query: "?stage=grove", camera: 0, traveler: { x: 150, y: 170 } },
    ravine: { query: "?stage=grove", camera: 330, traveler: { x: 470, y: 170 } },
    pond: { query: "?stage=grove", camera: 900, traveler: { x: 1040, y: 156 } },
    hollow: { query: "?stage=grove", camera: 1300, traveler: { x: 1470, y: 100 } },
    lowRavine: { query: "?stage=fallen", camera: 330, traveler: { x: 470, y: 170 } },
    risingBrook: { query: "?stage=fallen", camera: 640, traveler: { x: 770, y: 172 } },
    falls: { query: "?stage=fallen", camera: 1290, traveler: { x: 1523, y: 140, grounded: false, climbing: true, vy: -72, idleTime: 0 } },
    deadfall: { query: "?stage=fallen", camera: 1700, traveler: { x: 1890, y: 156 } },
    tower: { query: "?stage=fallen", camera: 1960, traveler: { x: 2290, y: 74 } },
    ropeBridge: { query: "?stage=mountains", camera: 380, traveler: { x: 480, y: 170 } },
    frozenStream: { query: "?stage=mountains", camera: 760, traveler: { x: 880, y: 184 } },
    cliff: { query: "?stage=mountains", camera: 1400, traveler: { x: 1600, y: 98 } },
    pinewood: { query: "?stage=mountains", camera: 1120, traveler: { x: 1180, y: 170 } },
    hut: { query: "?stage=mountains", camera: 1660, traveler: { x: 1972, y: 112 } },
    cityGate: { query: "?stage=city", camera: 0, traveler: { x: 100, y: 170 } },
    rooftops: { query: "?stage=city", camera: 330, traveler: { x: 590, y: 114 } },
    market: { query: "?stage=city", camera: 800, traveler: { x: 900, y: 170 } },
    eaves: { query: "?stage=city", camera: 1180, traveler: { x: 1410, y: 116 } },
    belfry: { query: "?stage=city", camera: 1550, traveler: { x: 1876, y: 84 } }
};

// Poses are captured dry with the camera following the traveler as the game does.
export const poses = {
    idle: { x: 300, y: 180, idleTime: 1.3 },
    run: { x: 300, y: 180, walking: true, stride: 23, idleTime: 0 },
    jump: { x: 628, y: 150, grounded: false, vy: -150, idleTime: 0 },
    climb: { x: 846, y: 152, grounded: false, climbing: true, vy: -72, idleTime: 0 },
    rope: { x: 1482, y: 120, grounded: false, climbing: true, vy: -72, idleTime: 0 },
    // The net half way through a forehand while running, a serve over the head in the air, and a
    // low sweep skimming the ground ahead.
    swing: { x: 300, y: 180, walking: true, stride: 23, idleTime: 0, swing: 0.1 },
    serve: { x: 628, y: 150, grounded: false, vy: -40, idleTime: 0, swing: 0.12, stroke: "serve" },
    low: { x: 300, y: 180, walking: true, stride: 23, idleTime: 0, swing: 0.1, stroke: "low" }
};

// The dusk moths of the glade (the first stage's quiet walk, which no other capture shows): in
// flight on a dry evening, and resting on the trunks they shelter on at full rain. Then a moth of
// each other species, dry: the rosy maple moth over the sanctuary's landing, the hawk moth between
// the aqueduct's ropes, the owlet perched on the thicket's big tree, an owlet keeping its distance
// above the traveler on the deadfall's far bank, and the luna moth circling the waterfall's lip.
const hanging = { grounded: false, climbing: true, vy: -72, idleTime: 0 };
export const moths = {
    flight: { time: 3, camera: 1040, traveler: { x: 1070, y: 170 } },
    shelter: { time: weathers.rain, camera: 1040, traveler: { x: 1070, y: 170 } },
    rosy: { time: 4.5, camera: 560, traveler: { x: 850, y: 130 } },
    hawk: { time: 3, camera: 1300, traveler: { x: 1470, y: 110, ...hanging } },
    perch: { query: "?stage=fallen", time: 3, camera: 0, traveler: { x: 40, y: 170 } },
    flee: { query: "?stage=fallen", time: 3, camera: 1850, traveler: { x: 2036, y: 170, facing: -1 } },
    luna: { query: "?stage=fallen", time: 3.2, camera: 1290, traveler: { x: 1460, y: 110, ...hanging } },
    // The Grove's hawk moth with the traveler on the hollow stump's top: shy of them with an empty
    // jar, and drawn in around them by the stump's glowworm (the Grove's fourth) in the jar.
    shy: { query: "?stage=grove", time: 3, camera: 1300, traveler: { x: 1495, y: 112 } },
    lured: { query: "?stage=grove", time: 3, camera: 1300, traveler: { x: 1495, y: 112 }, jar: [3] }
};

// Glowworms on the Grove's far pond bank: glowing on the bank at dusk, and at night with the bank's
// glowworm (the Grove's third) caught and glowing in the jar on the traveler's belt.
export const glowworms = {
    bank: { time: 2, nightfall: nightfalls.dusk, camera: 1100, traveler: { x: 1262, y: 170, facing: -1 } },
    jar: { time: 2, nightfall: nightfalls.night, camera: 1100, traveler: { x: 1225, y: 170 }, jar: [2] }
};

// The traveler's scarf in the mountains, which trails behind like the cape whichever way the
// traveler faces: lifted almost level by a kept-up run either way, hanging down the back while
// standing facing west, and rising on a fall.
const pinewood = { query: "?stage=mountains", time: weathers.dry, camera: 1120 };
export const scarves = {
    runEast: { ...pinewood, traveler: { x: 1180, y: 170, walking: true, stride: 23, idleTime: 0 } },
    runWest: { ...pinewood, traveler: { x: 1180, y: 170, walking: true, stride: 23, idleTime: 0, facing: -1 } },
    standWest: { ...pinewood, traveler: { x: 1180, y: 170, facing: -1 } },
    fall: { ...pinewood, traveler: { x: 1300, y: 150, grounded: false, vy: 120, idleTime: 0 } }
};

export function scenes() {
    const list = [];
    for (const [place, { query = "", camera, traveler }] of Object.entries(places)) {
        for (const [name, time] of Object.entries(weathers)) {
            list.push({ name: `${place}-${name}`, query, time, camera, traveler: { ...standing, ...traveler } });
        }
    }
    for (const place of nightPlaces) {
        const { query = "", camera, traveler } = places[place];
        for (const [name, nightfall] of Object.entries(nightfalls)) {
            list.push({ name: `${place}-${name}`, query, time: weathers.dry, nightfall, camera, traveler: { ...standing, ...traveler } });
        }
    }
    for (const place of nightShowers) {
        const { query = "", camera, traveler } = places[place];
        list.push({ name: `${place}-night-rain`, query, time: weathers.rain, nightfall: nightfalls.night, camera, traveler: { ...standing, ...traveler } });
    }
    for (const [name, traveler] of Object.entries(poses)) {
        list.push({ name: `pose-${name}`, query: "", time: weathers.dry, camera: null, traveler: { ...standing, ...traveler } });
    }
    for (const [name, { query = "", time, camera, traveler, jar }] of Object.entries(moths)) {
        list.push({ name: `moth-${name}`, query, time, camera, jar, traveler: { ...standing, ...traveler } });
    }
    for (const [name, { query, time, camera, traveler }] of Object.entries(scarves)) {
        list.push({ name: `scarf-${name}`, query, time, camera, traveler: { ...standing, ...traveler } });
    }
    for (const [name, { time, nightfall, camera, traveler, jar }] of Object.entries(glowworms)) {
        list.push({ name: `glowworm-${name}`, query: "?stage=grove", time, nightfall, camera, jar, traveler: { ...standing, ...traveler } });
    }
    return list;
}

// The scenes grouped by the layout they open, so each layout is loaded once.
export function scenesByQuery() {
    const groups = new Map();
    for (const scene of scenes()) {
        if (!groups.has(scene.query)) groups.set(scene.query, []);
        groups.get(scene.query).push(scene);
    }
    return groups;
}
