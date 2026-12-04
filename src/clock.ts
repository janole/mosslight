/** The one scene clock: play time never restarts, weather time restarts with every fresh run so each opens dry, and nightfall sets the hour. */
export interface SceneClock {
    /** Seconds since page load; drives clouds, water, motes and rain motion, so they never jump. */
    play: number;
    /** Seconds since the run started; drives the shower cycle and runs on across respawns and stage joins. */
    weather: number;
    /** How far night has fallen: 0 is the evening sun, 0.5 dusk with the sun just down, 1 full night. */
    nightfall: number;
}

/** The scene clock every animation reads. */
export const clock: SceneClock = { play: 0, weather: 0, nightfall: 0 };

/** Advances both clock times by dt seconds. */
export function advanceClock(dt: number): void
{
    clock.play += dt;
    clock.weather += dt;
}

/** A fresh run (page load, keyboard takeover, the demo loop or the end of a chapter) starts dry. */
export function startRun(): void
{
    clock.weather = 0;
}

/** The baseline harness poses the clock directly; fields left out keep their value. */
export function setClock(time: Partial<SceneClock>): void
{
    Object.assign(clock, time);
}
