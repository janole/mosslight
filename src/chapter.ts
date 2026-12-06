import { required } from "./assert.ts";
import { tally } from "./creatures.ts";
import { chapterTitle, level } from "./level.ts";
import { playTurnaround } from "./music.ts";
import type { SceneName } from "./types.ts";

// Finishing a stage: a moment's rest on the finish, a fade to dusk, then the next stage (or a fresh
// run after the last) fades in under its card. Times are seconds of play; the scene clock runs on.
const rest = 1;
const fadeOut = 0.6;
const fadeIn = 0.6;
const cardTime = 3;

let join: { time: number; entered: boolean } | null = null;
let cardLeft = 0;

const card = document.getElementById("card");
const cardTitle = card?.querySelector("strong");
const cardLine = card?.querySelector("span");

/** Shows the chapter card for a stage (an index into level.stages), or "complete" at the end with the chapter's moths. */
export function showCard(stage: number | "complete"): void
{
    if (!card || !cardTitle || !cardLine) {return;}
    const chapter = tally();
    const total = `${String(chapter.caught)}/${String(chapter.total)}`;
    cardTitle.textContent = chapterTitle;
    if (stage === "complete") {cardLine.textContent = `Chapter complete · Moths ${total}`;}
    else
    {
        const name = required(level.stages[stage], "the stage").name;
        // The moths are counted in the corner (hud.ts); the card only names the stage.
        cardLine.textContent = `Stage ${String(stage + 1)} of ${String(level.stages.length)} · ${name}`;
    }
    card.hidden = false;
    cardLeft = cardTime;
}

/** Begins the join after a stage's finish (the chapter's last or not); the music turns round to land as the next stage opens, in the tune of that stage's scene. */
export function beginJoin(last: boolean, next: SceneName): void
{
    join = { time: 0, entered: false };
    playTurnaround(rest + fadeOut, last, next);
}

/** Drops any join under way, as when a fresh run starts by keyboard. */
export function cancelJoin(): void
{
    join = null;
}

/** Whether a join is under way. */
export function joining(): boolean
{
    return join !== null;
}

/** Whether the traveler waits: from reaching the finish until the next stage is entered. */
export function waiting(): boolean
{
    return join !== null && !join.entered;
}

/** Advances the join and the card; returns true on the one step where the next stage begins. */
export function advanceJoin(dt: number): boolean
{
    cardLeft -= dt;
    if (card && cardLeft <= 0) {card.hidden = true;}
    if (!join) {return false;}
    join.time += dt;
    if (join.time >= rest + fadeOut + fadeIn) {join = null;}
    else if (!join.entered && join.time >= rest + fadeOut)
    {
        join.entered = true;
        return true;
    }
    return false;
}

/** How far the scene is faded to the veil, from 0 (clear) to 1 (dusk). */
export function fade(): number
{
    const t = join ? join.time - rest : -1;
    if (t < 0) {return 0;}
    return t < fadeOut ? t / fadeOut : Math.max(0, 1 - (t - fadeOut) / fadeIn);
}
