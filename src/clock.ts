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

// A day repeats every 200 s of play time, whatever the route or the runs: the evening sun, night
// falling, full night and dawn bringing the evening back. At the demo's pace the first chapter opens
// in the evening and reaches dusk on its last stage, and the next plays at night. The 50 s showers
// keep their own schedule, so they fall at every hour.
const dayCycle = { period: 200, falling: 45, night: 100, rising: 145 };

/** How far night has fallen at a moment of play time; dawn runs nightfall back the way it came. */
export function nightfallAt(play: number): number
{
    const t = play % dayCycle.period;
    const ease = (x: number): number => x * x * (3 - 2 * x);
    if (t < dayCycle.falling) {return 0;}
    if (t < dayCycle.night) {return ease((t - dayCycle.falling) / (dayCycle.night - dayCycle.falling));}
    if (t < dayCycle.rising) {return 1;}
    return ease(1 - (t - dayCycle.rising) / (dayCycle.period - dayCycle.rising));
}

/** Advances both clock times by dt seconds and sets the hour from play time. */
export function advanceClock(dt: number): void
{
    clock.play += dt;
    clock.weather += dt;
    clock.nightfall = nightfallAt(clock.play);
}

/** A fresh run (page load, keyboard takeover, the demo loop or the end of a chapter) starts dry; the hour runs on. */
export function startRun(): void
{
    clock.weather = 0;
}

/** The baseline harness poses the clock directly; fields left out keep their value. */
export function setClock(time: Partial<SceneClock>): void
{
    Object.assign(clock, time);
}
