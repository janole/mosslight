// Seconds of play since the page loaded. Weather, clouds, water and motes all read it.
export let atmosphereTime = 0;

export function advanceClock(dt: number): void {
    atmosphereTime += dt;
}

export function setClock(time: number): void {
    atmosphereTime = time;
}
