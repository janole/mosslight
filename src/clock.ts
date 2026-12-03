// The one scene clock. Play time runs from page load and drives clouds, water, motes and rain
// motion, so they never jump. Weather time drives the shower cycle and restarts with every run,
// so each run opens dry. Time of day joins here when nightfall needs it.
export interface SceneClock {
    play: number;
    weather: number;
}

export const clock: SceneClock = { play: 0, weather: 0 };

export function advanceClock(dt: number): void 
{
    clock.play += dt;
    clock.weather += dt;
}

// A fresh run, the demo loop or a keyboard takeover, starts at the dry opening.
export function startRun(): void 
{
    clock.weather = 0;
}

// The baseline harness poses the clock directly; fields left out keep their value.
export function setClock(time: Partial<SceneClock>): void 
{
    Object.assign(clock, time);
}
