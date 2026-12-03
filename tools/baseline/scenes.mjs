// Fixed points the baseline captures. Each scene sets the scene clock (play and weather time in
// src/clock.ts), the traveler and the camera directly, so no capture depends on how long the page
// has run.
// Camera x is world pixels; it ranges from 0 to level.width - canvas.width (2010).

// Weather is a function of the clock's weather time; the harness sets play time to match. 0 s is
// the dry opening, 13 s full rain, 20 s half way through the clearing (see weatherCycle in
// src/atmosphere.ts).
export const weathers = { dry: 0, rain: 13, clearing: 20 };

const standing = { vy: 0, grounded: true, climbing: false, dashTime: 0, landingTime: 0,
    walking: false, stride: 0, idleTime: 0.6, facing: 1 };

export const places = {
    opening: { camera: 0, traveler: { x: 74, y: 180 } },
    bridge: { camera: 23, traveler: { x: 225, y: 180 } },
    gap: { camera: 420, traveler: { x: 612, y: 180 } },
    ruins: { camera: 330, traveler: { x: 560, y: 180 } },
    landing: { camera: 560, traveler: { x: 930, y: 130 } },
    aqueduct: { camera: 1240, traveler: { x: 1380, y: 170 } },
    brook: { camera: 1700, traveler: { x: 1790, y: 170 } },
    overlook: { camera: 1990, traveler: { x: 2400, y: 120 } }
};

// Poses are captured dry with the camera following the traveler as the game does.
export const poses = {
    idle: { x: 300, y: 180, idleTime: 1.3 },
    run: { x: 300, y: 180, walking: true, stride: 23, idleTime: 0 },
    jump: { x: 628, y: 150, grounded: false, vy: -150, idleTime: 0 },
    climb: { x: 846, y: 152, grounded: false, climbing: true, vy: -72, idleTime: 0 },
    rope: { x: 1482, y: 120, grounded: false, climbing: true, vy: -72, idleTime: 0 }
};

export function scenes() {
    const list = [];
    for (const [place, { camera, traveler }] of Object.entries(places)) {
        for (const [name, time] of Object.entries(weathers)) {
            list.push({ name: `${place}-${name}`, time, camera, traveler: { ...standing, ...traveler } });
        }
    }
    for (const [name, traveler] of Object.entries(poses)) {
        list.push({ name: `pose-${name}`, time: weathers.dry, camera: null, traveler: { ...standing, ...traveler } });
    }
    return list;
}
