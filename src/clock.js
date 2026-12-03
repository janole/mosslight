// Seconds of play since the page loaded. Weather, clouds, water and motes all read it.
export let atmosphereTime = 0;

export function advanceClock(dt) {
    atmosphereTime += dt;
}

export function setClock(time) {
    atmosphereTime = time;
}
