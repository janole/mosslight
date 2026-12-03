/** The one scene clock: play time never restarts, weather time restarts with every run so each opens dry. */
export interface SceneClock {
    /** Seconds since page load; drives clouds, water, motes and rain motion, so they never jump. */
    play: number;
    /** Seconds since the run started; drives the shower cycle. */
    weather: number;
    // Time of day joins here when nightfall needs it.
}

/** The scene clock every animation reads. */
export const clock: SceneClock = { play: 0, weather: 0 };

/** Advances both clock times by dt seconds. */
export function advanceClock(dt: number): void
{
    clock.play += dt;
    clock.weather += dt;
}

/** A fresh run, the demo loop or a keyboard takeover, starts at the dry opening. */
export function startRun(): void
{
    clock.weather = 0;
}

/** The baseline harness poses the clock directly; fields left out keep their value. */
export function setClock(time: Partial<SceneClock>): void
{
    Object.assign(clock, time);
}
